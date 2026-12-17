from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('travel', '0007_add_driver_license'),
    ]

    operations = [
        migrations.CreateModel(
            name='MonthlyBilling',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('period_month', models.DateField(help_text='Any date within the billing month')),
                ('contract_amount', models.DecimalField(decimal_places=2, max_digits=14)),
                ('number_of_days', models.PositiveIntegerField(default=0)),
                ('total_amount', models.DecimalField(decimal_places=2, default=0, max_digits=16)),
                ('invoice', models.FileField(blank=True, null=True, upload_to='billing_docs/')),
                ('cpac_approval', models.FileField(blank=True, null=True, upload_to='billing_docs/')),
                ('registration_copy', models.FileField(blank=True, null=True, upload_to='billing_docs/')),
                ('agreement_copy', models.FileField(blank=True, null=True, upload_to='billing_docs/')),
                ('status', models.CharField(choices=[('PENDING_MC', 'Pending Monitoring & Control Approval'), ('PENDING_GM', 'Pending GM Approval'), ('APPROVED', 'Approved — Sent to Finance'), ('REJECTED', 'Rejected')], default='PENDING_MC', max_length=20)),
                ('mc_comments', models.TextField(blank=True)),
                ('gm_comments', models.TextField(blank=True)),
                ('submitted_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='billings_submitted', to=settings.AUTH_USER_MODEL)),
                ('approved_by_mc', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='billings_approved_mc', to=settings.AUTH_USER_MODEL)),
                ('approved_by_gm', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='billings_approved_gm', to=settings.AUTH_USER_MODEL)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('vehicle', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='billings', to='travel.vehicle')),
            ],
            options={
                'db_table': 'monthly_billing',
                'ordering': ['-period_month', 'vehicle__cpac_registration_number'],
                'verbose_name': 'Monthly Billing',
                'unique_together': {('vehicle', 'period_month')},
                'verbose_name_plural': 'Monthly Billings',
            },
        ),
    ]
