"""One company push per first published, categorised private request."""

import logging

from django.conf import settings
from django.db.models import Q
from django.utils import timezone

from accounts.models import Company
from pushnotifications.services import send_push_notification
from taxonomy.catalog_v3 import CATALOG

from .models import JobRequest

logger = logging.getLogger(__name__)
CONSUMER_INDUSTRY_SLUGS = frozenset(row[0] for row in CATALOG)


def _matched_industry(job):
    # Existing mixed/unsure records retain their discovery behavior, but never
    # match a targeted notification. Older clients may send just a specialty.
    if job.category_mode:
        return None
    if job.profession_id and not job.profession.is_active:
        return None
    speciality_industry = job.profession.industry if job.profession_id else None
    industry = job.industry or speciality_industry
    if not industry or not industry.is_active or industry.slug not in CONSUMER_INDUSTRY_SLUGS:
        return None
    if job.profession_id and (not speciality_industry or speciality_industry.pk != industry.pk):
        return None
    return industry


def notify_matching_companies(job_id):
    """Called exclusively from the initial publication's on-commit callback.

    Push delivery is best effort, using the established per-account preference
    and device routing. No customer names, addresses or free text are included
    on the phone lock screen. No new email is sent to companies.
    """
    if not settings.PUSH_NOTIFICATIONS_ENABLED or not settings.FIREBASE_PROJECT_ID:
        return
    job = JobRequest.objects.filter(
        pk=job_id,
        moderation_status=JobRequest.MODERATION_APPROVED,
        is_active=True,
        is_deleted=False,
        is_completed=False,
        is_reopened=False,
        status="open",
        winner_offer__isnull=True,
        published_at__isnull=False,
        expires_at__gt=timezone.now(),
        customer__role="customer",
        customer__is_active=True,
        city__is_active=True,
    ).select_related("city", "industry", "profession__industry").first()
    if not job:
        return
    industry = _matched_industry(job)
    if not industry:
        return

    # Keep geography consistent with the company's Recommended job list:
    # configured service-area cities plus its primary city. A company with
    # several specialties in the same broad category still matches only once.
    companies = Company.objects.filter(
        Q(city_id=job.city_id) | Q(cities__id=job.city_id),
        Q(user__email_verified=True) | Q(user__is_staff=True) | Q(user__is_superuser=True),
        is_active=True,
        user__is_active=True,
        user__role="company",
        professions__is_active=True,
        professions__industry_id=industry.pk,
        user__notification_devices__active=True,
    ).select_related("user").prefetch_related("cities", "professions").distinct()
    for company in companies:
        if not company.can_access_marketplace():
            continue
        try:
            send_push_notification(
                user=company.user,
                # Preserve users' existing opt-out for marketplace updates.
                category="offer_updates",
                title="Kërkesë e re për punë",
                body=f"Një klient kërkon ndihmë për {industry.name} në {job.city.name}. Shikoni kërkesën në aplikacion.",
                data={
                    "type": "job_request_published",
                    "job_request_id": str(job.pk),
                    "path": f"/company/jobrequests/{job.pk}",
                },
            )
        except Exception:
            # Never include customer data or provider exception details/log
            # tokens; a delivery failure must not undo the publication or
            # stop attempted delivery to the remaining eligible companies.
            logger.warning("Matching push failed for job %s and company %s", job.pk, company.pk)
