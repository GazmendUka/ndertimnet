from types import SimpleNamespace
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.db import transaction
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from accounts.models import Company, Customer
from locations.models import City
from payments.models import PlatformCharge
from pushnotifications.models import NotificationDevice, NotificationPreference
from taxonomy.models import Industry, Profession

from .models import JobRequest, JobRequestDraft

User = get_user_model()


@override_settings(
    PUSH_NOTIFICATIONS_ENABLED=True,
    FIREBASE_PROJECT_ID="synthetic-test-project",
    FIREBASE_LEGACY_PROJECT_ID="",
    LISTING_INTRODUCTORY_FREE=True,
)
class MatchingPublicationPushTests(APITestCase):
    """Use actual customer API and moderator admin action, mock only external delivery."""

    def setUp(self):
        self.customer = User.objects.create_user(
            email="push-customer@example.test", password="test-pass",
            role="customer", email_verified=True, first_name="Test", last_name="Customer",
        )
        Customer.objects.create(user=self.customer, address="Test address", phone="12345678")
        self.moderator = User.objects.create_superuser(
            email="push-moderator@example.test", password="test-pass",
        )
        self.city = City.objects.create(name="Prishtinë Push Test", slug="prishtine-push-test", country="XK")
        self.other_city = City.objects.create(name="Pejë Push Test", slug="peje-push-test", country="XK")
        self.build = Industry.objects.get(slug="ndertim-dhe-renovim")
        self.clean = Industry.objects.get(slug="pastrim-dhe-mirembajtje")
        self.electric = Profession.objects.get(slug="elektricist")
        self.roof = Profession.objects.get(slug="fasada-dhe-izolim")
        self.cleaner = Profession.objects.get(slug="pastrim-shtepie")
        self.tokens = {}
        self.provider = self.enterContext(patch("firebase_admin.messaging.send_each"))
        self.provider.side_effect = lambda messages, **kwargs: SimpleNamespace(
            responses=[SimpleNamespace(success=True) for _ in messages]
        )
        self.enterContext(patch("pushnotifications.services._firebase_app", return_value="synthetic-sender"))
        self.review_email = self.enterContext(patch("jobrequests.views.send_new_job_review_notification"))
        self.customer_email = self.enterContext(patch("jobrequests.admin.send_job_moderation_email"))

    def company(self, name, professions, *, primary_city=None, service_city=None,
                devices=1, active=True, user_active=True, verified=True,
                description="Test builder", phone="12345678", push_enabled=True,
                offer_updates=True):
        user = User.objects.create_user(
            email=f"{name}@example.test", password="test-pass", role="company",
            email_verified=verified, is_active=user_active,
        )
        company = Company.objects.create(
            user=user, company_name=name, city=primary_city,
            is_active=active, description=description, phone=phone,
        )
        company.professions.set(professions)
        if service_city:
            company.cities.add(service_city)
        NotificationPreference.objects.create(user=user, push_enabled=push_enabled, offer_updates=offer_updates)
        tokens = []
        for number in range(devices):
            token = f"synthetic-{name}-{number}-token-for-tests"
            NotificationDevice.objects.create(user=user, token=token,
                device_id=f"device-{name}-{number}", platform="ios" if number == 0 else "android",
                firebase_project_id="synthetic-test-project")
            tokens.append(token)
        self.tokens[name] = tokens
        return company

    def submit(self, *, category=None, profession=None, mode="", expect_status=201):
        self.client.force_authenticate(self.customer)
        # Exercise the actual logged-in form's create and submit endpoints.
        values = {"title": "Test project", "description": "A complete synthetic test job.",
                  "city": self.city.pk, "address": "Test address", "current_step": 5}
        if category:
            values["industry"] = category.pk
        if profession:
            values["profession"] = profession.pk
        if mode:
            values["category_mode"] = mode
        with self.captureOnCommitCallbacks(execute=True):
            draft = self.client.post("/api/jobrequests/drafts/", values, format="json")
            self.assertEqual(draft.status_code, 201, draft.data)
            self.provider.assert_not_called()
            response = self.client.post(f"/api/jobrequests/drafts/{draft.data['id']}/submit/")
            self.assertEqual(response.status_code, expect_status, response.data)
        self.provider.assert_not_called()
        return JobRequest.objects.get(pk=response.data["id"])

    def approve(self, job):
        self.client.force_authenticate(None)
        self.client.force_login(self.moderator)
        with self.captureOnCommitCallbacks(execute=True):
            previous_count = self.provider.call_count
            response = self.client.post(reverse("admin:jobrequests_jobrequest_changelist"), {
                "action": "approve_jobs", "_selected_action": [job.pk], "index": "0",
            })
            self.assertEqual(response.status_code, 302)
            # External delivery must not run inside the approval transaction.
            self.assertEqual(self.provider.call_count, previous_count)
        job.refresh_from_db()

    def messages(self):
        return [message for call in self.provider.call_args_list for message in call.args[0]]

    def test_only_readiness_eligible_companies_in_both_dimensions_and_one_per_device(self):
        match = self.company("match", [self.electric, self.roof],
            primary_city=self.city, service_city=self.city, devices=2)
        self.company("service-area", [self.electric], primary_city=self.other_city, service_city=self.city)
        self.company("wrong-city", [self.roof], primary_city=self.other_city)
        self.company("wrong-category", [self.cleaner], primary_city=self.city)
        self.company("incomplete", [self.roof], primary_city=self.city, description="")
        self.company("inactive-company", [self.roof], primary_city=self.city, active=False)
        self.company("inactive-user", [self.roof], primary_city=self.city, user_active=False)
        self.company("unverified", [self.roof], primary_city=self.city, verified=False)
        self.company("no-device", [self.roof], primary_city=self.city, devices=0)
        inactive_device = self.company("inactive-device", [self.roof], primary_city=self.city)
        inactive_device.user.notification_devices.update(active=False)
        self.company("opted-out", [self.roof], primary_city=self.city, push_enabled=False)
        self.company("offer-opted-out", [self.roof], primary_city=self.city, offer_updates=False)
        self.company("no-area", [self.roof])
        self.company("no-specialty", [], primary_city=self.city)
        inactive_specialty = Profession.objects.create(name="Retired", slug="retired-test", industry=self.build, is_active=False)
        self.company("inactive-specialty", [inactive_specialty], primary_city=self.city)
        # A customer who has opted into push does not receive supplier notifications.
        NotificationDevice.objects.create(user=self.customer, token="synthetic-customer-device-for-tests", platform="ios")

        # Optional specialty differs from service-area company's specialty, but
        # both companies offer the same broad category.
        job = self.submit(category=self.build, profession=self.roof)
        self.assertEqual(job.moderation_status, JobRequest.MODERATION_PENDING)
        self.assertFalse(job.is_active)
        self.approve(job)
        self.assertEqual(job.moderation_status, JobRequest.MODERATION_APPROVED)
        self.assertTrue(job.is_active)
        messages = self.messages()
        self.assertCountEqual([m.token for m in messages], self.tokens["match"] + self.tokens["service-area"])
        for message in messages:
            self.assertEqual(message.notification.title, "Kërkesë e re për punë")
            self.assertIn(self.city.name, message.notification.body)
            self.assertIn(self.build.name, message.notification.body)
            self.assertNotIn(job.title, message.notification.body)
            self.assertNotIn(self.customer.email, message.notification.body)
            self.assertEqual(message.data["path"], f"/company/jobrequests/{job.pk}")
            self.assertEqual(message.data["job_request_id"], str(job.pk))

        # The notification opens a company detail page backed by a readable API
        # entry, and the same job appears in Recommended company requests.
        self.client.force_authenticate(match.user)
        detail = self.client.get(f"/api/jobrequests/{job.pk}/")
        self.assertEqual(detail.status_code, 200, detail.data)
        recommended = self.client.get("/api/jobrequests/?recommended=1")
        self.assertEqual(recommended.status_code, 200, recommended.data)
        self.assertIn(job.pk, [row["id"] for row in recommended.data["results"]])
        self.customer_email.assert_called_once()
        self.assertEqual(self.customer_email.call_args.args[0].customer_id, self.customer.pk)

    def test_broad_category_without_optional_specialty_and_no_duplicate_on_reapproval(self):
        self.company("electrical", [self.electric], service_city=self.city)
        job = self.submit(category=self.build)
        stale = JobRequest.objects.get(pk=job.pk)
        self.approve(job)
        self.assertEqual(len(self.messages()), 1)
        # A stale caller also reads the authoritative approval under row lock.
        with self.captureOnCommitCallbacks(execute=True):
            stale.apply_moderation(JobRequest.MODERATION_APPROVED, self.moderator)
        self.approve(job)
        self.assertEqual(len(self.messages()), 1)

        # Editing/resubmission clears published_at in the existing model, but
        # approval history still prevents a duplicate notification.
        self.client.force_authenticate(self.customer)
        edited = self.client.patch(f"/api/jobrequests/{job.pk}/", {"description": "Updated synthetic project details."}, format="json")
        self.assertEqual(edited.status_code, 200, edited.data)
        job.refresh_from_db()
        self.assertIsNone(job.published_at)
        self.approve(job)
        self.assertEqual(len(self.messages()), 1)
        job.is_reopened = True
        job.save(update_fields=["is_reopened"])
        self.approve(job)
        self.assertEqual(len(self.messages()), 1)

    def test_legacy_mixed_and_unsure_projects_do_not_broadcast(self):
        self.company("builder", [self.roof], service_city=self.city)
        # Historical legacy records [not new API submissions] remain readable
        # and may still enter moderation, but must never broadcast to suppliers.
        for mode in ("mixed", "unsure", ""):
            job = JobRequest.objects.create(customer=self.customer, city=self.city,
                title="Legacy project", description="Historic ambiguous test", category_mode=mode,
                moderation_status=JobRequest.MODERATION_PENDING, is_active=False)
            self.approve(job)
            self.assertTrue(job.is_active)
        self.provider.assert_not_called()

    def test_rollback_of_approval_prevents_push_and_can_be_retried(self):
        self.company("builder", [self.electric], primary_city=self.city)
        job = self.submit(category=self.build)
        with self.captureOnCommitCallbacks(execute=True):
            try:
                with transaction.atomic():
                    job.apply_moderation(JobRequest.MODERATION_APPROVED, self.moderator)
                    raise RuntimeError("synthetic rollback")
            except RuntimeError:
                pass
        self.provider.assert_not_called()
        job.refresh_from_db()
        self.assertEqual(job.moderation_status, JobRequest.MODERATION_PENDING)
        self.approve(job)
        self.assertEqual(len(self.messages()), 1)

    @override_settings(LISTING_INTRODUCTORY_FREE=False)
    def test_unpaid_request_never_notifies_company(self):
        self.company("builder", [self.electric], primary_city=self.city)
        job = self.submit(category=self.build)
        self.assertEqual(PlatformCharge.objects.get(job_request=job).status, "pending")
        self.approve(job)
        self.assertFalse(job.is_active)
        self.assertEqual(job.moderation_status, JobRequest.MODERATION_PENDING)
        self.provider.assert_not_called()

    def test_all_four_consumer_categories_can_match_without_specialty(self):
        from taxonomy.catalog_v3 import CATALOG
        for slug, _, _ in CATALOG:
            industry = Industry.objects.get(slug=slug)
            self.company(slug, [industry.professions.filter(is_active=True).first()], primary_city=self.city)
        for slug, _, _ in CATALOG:
            job = JobRequest.objects.create(customer=self.customer, city=self.city,
                industry=Industry.objects.get(slug=slug), title="Synthetic project",
                description="A synthetic project in the broad category",
                moderation_status=JobRequest.MODERATION_PENDING, is_active=False)
            self.provider.reset_mock()
            self.approve(job)
            self.assertCountEqual([m.token for m in self.messages()], self.tokens[slug])
