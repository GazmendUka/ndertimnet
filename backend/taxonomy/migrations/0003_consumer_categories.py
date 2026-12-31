from django.db import migrations, models
from taxonomy.catalog_v3 import CATALOG, INDUSTRY_ALIASES


def simplify(apps, schema_editor):
    Industry = apps.get_model('taxonomy', 'Industry')
    Profession = apps.get_model('taxonomy', 'Profession')
    Company = apps.get_model('accounts', 'Company')
    Transition = apps.get_model('taxonomy', 'TaxonomyTransition')
    using = schema_editor.connection.alias
    industries = Industry.objects.using(using)
    professions = Profession.objects.using(using)
    active_industry_slugs = {x[0] for x in CATALOG}
    target_slugs = {s for _, _, rows in CATALOG for s, _, _ in rows}
    legacy_slugs = {old for _, _, rows in CATALOG for _, _, olds in rows for old in olds}
    unknown = list(professions.filter(is_active=True).exclude(slug__in=target_slugs | legacy_slugs).values_list('slug', flat=True))
    unknown_industries = list(industries.filter(is_active=True).exclude(slug__in=active_industry_slugs | set(INDUSTRY_ALIASES)).values_list('slug', flat=True))
    if unknown or unknown_industries:
        raise RuntimeError(f'Unmapped active taxonomy: {unknown}, {unknown_industries}')
    original_professions = list(professions.values('id', 'slug', 'name', 'industry_id', 'is_active', 'sort_order'))
    original_industries = list(industries.values('id', 'slug', 'name', 'description', 'is_active', 'sort_order'))
    backup = {'professions': original_professions, 'industries': original_industries, 'companies': [], 'jobrequest': [], 'jobrequestdraft': []}
    old_by_slug = {p['slug']: p for p in original_professions}
    industry_by_slug = {}
    target_by_old = {}
    for i, (slug, label, services) in enumerate(CATALOG, 1):
        industry, _ = industries.update_or_create(slug=slug, defaults={'name': label, 'is_active': True, 'sort_order': i})
        industry_by_slug[slug] = industry.pk
        for j, (service_slug, service_label, old_slugs) in enumerate(services, 1):
            target, _ = professions.update_or_create(slug=service_slug, defaults={'name': service_label, 'is_active': True, 'industry_id': industry.pk, 'sort_order': j})
            for old_slug in (*old_slugs, service_slug):
                if old_slug in old_by_slug:
                    target_by_old[old_by_slug[old_slug]['id']] = (target.pk, industry.pk)
    # The historic source rows are kept for audit. Only their old selections are remapped.
    old_industry_ids = {i['id']: industry_by_slug[INDUSTRY_ALIASES.get(i['slug'], i['slug'])] for i in original_industries if INDUSTRY_ALIASES.get(i['slug'], i['slug']) in industry_by_slug}
    missing = {p['id'] for p in original_professions if p['id'] not in target_by_old}
    for company in Company.objects.using(using).prefetch_related('professions').iterator(chunk_size=200):
        before = sorted(p.pk for p in company.professions.all())
        if set(before) & missing:
            raise RuntimeError('A company references an unmapped legacy profession; migration stopped without changes.')
        after = sorted({target_by_old[p][0] for p in before})
        if before != after:
            backup['companies'].append([company.pk, before])
            company.professions.set(after, clear=False)
    for name in ('JobRequest', 'JobRequestDraft'):
        Model = apps.get_model('jobrequests', name)
        for row in Model.objects.using(using).values('id', 'profession_id', 'industry_id', 'category_mode').iterator(chunk_size=500):
            p, i, mode = row['profession_id'], row['industry_id'], row['category_mode']
            if p is not None:
                if p not in target_by_old:
                    raise RuntimeError('A project references an unmapped legacy profession; migration stopped without changes.')
                if p == old_by_slug.get('nuk-e-di', {}).get('id'):
                    new = (None, None, 'unsure')
                else:
                    # A specific legacy choice determines its new broad industry.
                    new = (*target_by_old[p], '')
            elif i is not None:
                if i not in old_industry_ids:
                    raise RuntimeError('A project references an unmapped legacy industry; migration stopped without changes.')
                new = (None, old_industry_ids[i], mode)
            else:
                new = (p, i, mode)
            if (p, i, mode) != new:
                backup[name.lower()].append([row['id'], p, i, mode])
                Model.objects.using(using).filter(pk=row['id']).update(profession_id=new[0], industry_id=new[1], category_mode=new[2])
    professions.exclude(slug__in=target_slugs).update(is_active=False)
    industries.exclude(slug__in=active_industry_slugs).update(is_active=False)
    Transition.objects.using(using).create(version='consumer-v3', original_links=backup)


class Migration(migrations.Migration):
    # Keep the migration transactional; unknown assignments fail closed. The snapshot
    # is retained for a deliberate, conflict-aware restore, not a destructive blind rollback.
    dependencies = [('taxonomy', '0002_industry_alter_profession_options_and_more'), ('accounts', '0020_company_introductory_offers_granted_userblock'), ('jobrequests', '0014_jobrequest_category_mode_jobrequest_industry_and_more')]
    operations = [
        migrations.CreateModel(name='TaxonomyTransition', fields=[('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')), ('version', models.CharField(max_length=100, unique=True)), ('original_links', models.JSONField()), ('created_at', models.DateTimeField(auto_now_add=True))]),
        migrations.RunPython(simplify),
    ]
