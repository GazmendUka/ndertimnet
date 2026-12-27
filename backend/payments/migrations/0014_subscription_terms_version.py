from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("payments", "0013_alter_platformcharge_kind_offerpackpurchase_and_more")]
    operations = [
        migrations.AlterField(
            model_name="billingsubscription",
            name="terms_version",
            field=models.CharField(max_length=40, default="2026-12-27-standard-pro-v2"),
        ),
    ]
