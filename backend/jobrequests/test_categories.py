from uuid import uuid4
from rest_framework.test import APITestCase
from payments.test_billing import BillingFixture
from taxonomy.models import Industry, Profession
from jobrequests.models import JobRequest, JobRequestDraft
from jobrequests.matching import company_category_query

class CategoryRequestTests(BillingFixture, APITestCase):
    def setUp(self):
        super().setUp()
        self.industry = Industry.objects.create(name='Renovim', slug='renovim')
        self.profession.industry = self.industry
        self.profession.save()

    def test_category_matches_any_specialist_in_the_same_category(self):
        self.job.profession = None
        self.job.industry = self.industry
        self.job.save()
        self.assertTrue(JobRequest.objects.filter(company_category_query(self.company), pk=self.job.pk).exists())
        other = Industry.objects.create(name='Pastrim', slug='pastrim')
        self.job.industry = other
        self.job.save()
        self.assertFalse(JobRequest.objects.filter(company_category_query(self.company), pk=self.job.pk).exists())

    def test_uncertain_and_mixed_projects_are_discoverable_without_fabricated_specialty(self):
        self.job.profession = None
        for mode in ['mixed','unsure']:
            self.job.category_mode = mode
            self.job.save()
            self.assertTrue(JobRequest.objects.filter(company_category_query(self.company), pk=self.job.pk).exists())

    def test_guest_category_import_preserves_choice_and_detects_changed_retry(self):
        self.client.force_authenticate(self.customer)
        data = dict(client_draft_id=str(uuid4()), title='Renovim shtepie', description='Dua te rinovoj dhomen e ndenjes.', city=self.city.pk, profession=None, industry=self.industry.pk, category_mode='')
        url='/api/jobrequests/drafts/import-guest/'
        response=self.client.post(url,data,format='json')
        self.assertEqual(response.status_code,201,response.data)
        self.assertEqual(response.data['industry'],self.industry.pk)
        self.assertIsNone(response.data['profession'])
        self.assertEqual(self.client.post(url,data,format='json').status_code,200)
        data.update(industry=None,category_mode='unsure')
        self.assertEqual(self.client.post(url,data,format='json').status_code,409)

    def test_inactive_category_is_rejected(self):
        self.industry.is_active=False
        self.industry.save()
        self.client.force_authenticate(self.customer)
        response=self.client.post('/api/jobrequests/drafts/',dict(industry=self.industry.pk),format='json')
        self.assertEqual(response.status_code,400)

    def test_specialty_filter_also_finds_broad_category_requests(self):
        from jobrequests.matching import profession_category_query
        self.job.profession = None
        self.job.industry = self.industry
        self.job.save()
        self.assertTrue(JobRequest.objects.filter(profession_category_query(self.profession.pk), pk=self.job.pk).exists())

    def test_specific_request_matches_other_specialist_in_same_industry(self):
        other = Profession.objects.create(name='Other specialty', slug='other-specialty', industry=self.industry)
        self.job.profession = other
        self.job.industry = self.industry
        self.job.save()
        self.assertTrue(JobRequest.objects.filter(company_category_query(self.company), pk=self.job.pk).exists())

    def test_invalid_combination_rejected(self):
        other = Industry.objects.create(name='Other industry', slug='other-industry')
        self.client.force_authenticate(self.customer)
        response = self.client.post('/api/jobrequests/drafts/', dict(industry=other.pk, profession=self.profession.pk))
        self.assertEqual(response.status_code, 400)

    def test_legacy_and_missing_categories_cannot_create_new_job(self):
        from accounts.models import Customer
        self.customer.first_name = 'Test'
        self.customer.last_name = 'Customer'
        self.customer.save()
        Customer.objects.create(user=self.customer, phone='12345678', address='Test address')
        self.client.force_authenticate(self.customer)
        for mode in ('mixed', 'unsure', ''):
            with self.subTest(mode=mode):
                draft = JobRequestDraft.objects.create(customer=self.customer, title='New test project',
                    description='Test project description', city=self.city, address='Test address', category_mode=mode, current_step=5)
                response = self.client.post(f'/api/jobrequests/drafts/{draft.pk}/submit/')
                self.assertEqual(response.status_code, 400, response.data)
                self.assertEqual(response.data['code'], 'main_category_required')
                draft.refresh_from_db()
                self.assertFalse(draft.is_submitted)
                self.assertEqual(draft.category_mode, mode)
                response = self.client.post('/api/jobrequests/', dict(title='New test project',
                    description='Test project description', city=self.city.pk, address='Test address', category_mode=mode))
                self.assertEqual(response.status_code, 400, response.data)
                self.assertEqual(response.data['code'], ['main_category_required'])
                response = self.client.patch(f'/api/jobrequests/drafts/{draft.pk}/', {'industry': self.industry.pk, 'category_mode': ''})
                self.assertEqual(response.status_code, 200, response.data)
                response = self.client.post(f'/api/jobrequests/drafts/{draft.pk}/submit/')
                self.assertEqual(response.status_code, 201, response.data)
                job = JobRequest.objects.get(pk=response.data['id'])
                self.assertEqual(job.industry, self.industry)
                self.assertIsNone(job.profession)

    def test_old_specialty_only_api_client_can_still_create(self):
        from accounts.models import Customer
        Customer.objects.create(user=self.customer, phone='12345678', address='Test address')
        self.client.force_authenticate(self.customer)
        response = self.client.post('/api/jobrequests/', dict(title='New test project',
            description='Test project description', city=self.city.pk, profession=self.profession.pk, address='Test address'))
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(JobRequest.objects.get(pk=response.data['id']).industry, self.industry)

    def test_edit_preserves_old_category_but_cannot_introduce_a_new_ambiguous_value(self):
        from .serializers import JobRequestUpdateSerializer
        self.job.profession = None
        self.job.industry = None
        self.job.category_mode = 'mixed'
        self.job.save()
        edit = JobRequestUpdateSerializer(self.job, data={'title': 'Updated project', 'industry': None, 'profession': None, 'category_mode': 'mixed'}, partial=True)
        self.assertTrue(edit.is_valid(), edit.errors)
        edit.save()
        self.job.refresh_from_db()
        self.assertEqual(self.job.category_mode, 'mixed')
        edit = JobRequestUpdateSerializer(self.job, data={'industry': self.industry.pk, 'category_mode': ''}, partial=True)
        self.assertTrue(edit.is_valid(), edit.errors)
        edit.save()
        edit = JobRequestUpdateSerializer(self.job, data={'industry': None, 'profession': None, 'category_mode': 'unsure'}, partial=True)
        self.assertFalse(edit.is_valid())
        self.assertEqual(edit.errors['code'], ['main_category_required'])
