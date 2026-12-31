from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from taxonomy.catalog_v3 import CATALOG
from taxonomy.models import Industry, Profession


class Command(BaseCommand):
    help = 'Seed the current consumer categories (migration handles legacy assignments)'

    @transaction.atomic
    def handle(self, *args, **options):
        industry_slugs = {slug for slug, _, _ in CATALOG}
        profession_slugs = {slug for _, _, rows in CATALOG for slug, _, _ in rows}
        if Profession.objects.filter(is_active=True).exclude(slug__in=profession_slugs).exists() or Industry.objects.filter(is_active=True).exclude(slug__in=industry_slugs).exists():
            raise CommandError('Run the taxonomy migration before seeding; active legacy choices must not be discarded.')
        for i, (slug, name, rows) in enumerate(CATALOG, 1):
            industry, _ = Industry.objects.update_or_create(slug=slug, defaults={'name': name, 'sort_order': i, 'is_active': True})
            for j, (slug, name, _) in enumerate(rows, 1):
                Profession.objects.update_or_create(slug=slug, defaults={'name': name, 'industry': industry, 'sort_order': j, 'is_active': True})
        self.stdout.write(self.style.SUCCESS('Consumer taxonomy seeded.'))
