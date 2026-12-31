import importlib
from types import SimpleNamespace
from django.apps import apps
from django.db import connection
from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import Company, User
from jobrequests.models import JobRequest, JobRequestDraft
from locations.models import City
from taxonomy.models import Industry, Profession, TaxonomyTransition
from taxonomy.catalog_v3 import CATALOG


class ConsumerTaxonomyTests(TestCase):
    def test_api_exposes_four_main_categories_and_sixteen_service_entries(self):
        data = APIClient().get('/api/taxonomy/industries/').json()
        self.assertEqual(len(data), 4)
        self.assertEqual([len(x['professions']) for x in data], [9, 3, 3, 1])
        self.assertEqual(data[-1]['name'], data[-1]['professions'][0]['name'])
        self.assertEqual(sum(len(x['professions']) for x in data), 16)
        self.assertTrue(any(p['name'] == 'Kuzhinë dhe banjo' for p in data[0]['professions']))

    def test_every_legacy_option_has_one_mapping(self):
        old = importlib.import_module('taxonomy.migrations.0002_industry_alter_profession_options_and_more')
        from django.utils.text import slugify
        all_old = {slugify(p) for _, _, choices in old.TAXONOMY for p in choices}
        mapped = [p for _, _, services in CATALOG for _, _, old_slugs in services for p in old_slugs]
        self.assertEqual(set(mapped), all_old)
        self.assertEqual(len(mapped), len(set(mapped)))

    def test_merge_legacy_profiles_jobs_and_drafts_without_losing_links(self):
        # Reconstruct the old selections in this isolated test DB. The same migration
        # helper runs against historical models during deploy.
        old = importlib.import_module('taxonomy.migrations.0002_industry_alter_profession_options_and_more')
        new = importlib.import_module('taxonomy.migrations.0003_consumer_categories')
        old.seed_taxonomy(apps, None)
        TaxonomyTransition.objects.filter(version='consumer-v3').delete()
        kitchen = Profession.objects.get(slug='renovim-kuzhine')
        bath = Profession.objects.get(slug='renovim-banjo')
        lock = Profession.objects.get(slug='hapje-dryni')
        security = Industry.objects.get(slug='siguri-dhe-bravari')
        property_care = Industry.objects.get(slug='sherbime-prone-dhe-mirembajtje')
        company_user = User.objects.create_user(email='taxonomy-company@example.test', password='test', role='company')
        company = Company.objects.create(user=company_user, company_name='Synthetic')
        company.professions.set([kitchen, bath, lock])
        owner = User.objects.create_user(email='taxonomy-customer@example.test', password='test', role='customer')
        city = City.objects.create(name='Synthetic', slug='synthetic-taxonomy', country='XK')
        job = JobRequest.objects.create(customer=owner, city=city, title='Synthetic kitchen', description='Synthetic test only', profession=kitchen, industry=kitchen.industry)
        draft = JobRequestDraft.objects.create(customer=owner, city=city, title='Synthetic property', industry=property_care)
        security_job = JobRequest.objects.create(customer=owner, city=city, title='Synthetic security', description='Synthetic test only', industry=security)
        new.simplify(apps, SimpleNamespace(connection=connection))
        job.refresh_from_db(); draft.refresh_from_db(); security_job.refresh_from_db()
        self.assertEqual(set(company.professions.values_list('slug', flat=True)), {'kuzhine-dhe-banjo', 'dyer-dhe-dritare'})
        self.assertEqual(job.profession.slug, 'kuzhine-dhe-banjo')
        self.assertEqual(draft.industry.slug, 'pastrim-dhe-mirembajtje')
        self.assertEqual(security_job.industry.slug, 'ndertim-dhe-renovim')
        self.assertEqual(Profession.objects.filter(is_active=True).count(), 16)
        self.assertFalse(Profession.objects.get(pk=bath.pk).is_active)
        self.assertTrue(TaxonomyTransition.objects.get(version='consumer-v3').original_links['companies'])
