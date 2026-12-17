from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('travel', '0004_travelrequest_time_from_travelrequest_time_to_and_more'),
    ]

    operations = [
        migrations.CreateModel(
            name='Vehicle',
            fields=[
                ('id', models.AutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('cpac_make', models.CharField(choices=[('Toyota Hilux Revo', 'Toyota Hilux Revo'), ('Toyota Hilux Vego', 'Toyota Hilux Vego'), ('Toyota Corolla GLI', 'Toyota Corolla GLI'), ('Toyota Corolla XLI', 'Toyota Corolla XLI'), ('Toyota Yaris', 'Toyota Yaris'), ('Honda City', 'Honda City'), ('Suzuki WagonR', 'Suzuki WagonR'), ('Suzuki Cultus', 'Suzuki Cultus'), ('Suzuki Bolan', 'Suzuki Bolan'), ('Suzuki Mehran', 'Suzuki Mehran'), ('Suzuki Jimny', 'Suzuki Jimny')], max_length=50)),
                ('actual_make', models.CharField(choices=[('Toyota Hilux Revo', 'Toyota Hilux Revo'), ('Toyota Hilux Vego', 'Toyota Hilux Vego'), ('Toyota Corolla GLI', 'Toyota Corolla GLI'), ('Toyota Corolla XLI', 'Toyota Corolla XLI'), ('Toyota Yaris', 'Toyota Yaris'), ('Honda City', 'Honda City'), ('Suzuki WagonR', 'Suzuki WagonR'), ('Suzuki Cultus', 'Suzuki Cultus'), ('Suzuki Bolan', 'Suzuki Bolan'), ('Suzuki Mehran', 'Suzuki Mehran'), ('Suzuki Jimny', 'Suzuki Jimny')], max_length=50)),
                ('cpac_model_year', models.CharField(choices=[('2010-2012', '2010-2012'), ('2013-2015', '2013-2015'), ('2016-2018', '2016-2018'), ('2019-2022', '2019-2022')], max_length=20)),
                ('actual_model_year', models.CharField(choices=[('2010-2012', '2010-2012'), ('2013-2015', '2013-2015'), ('2016-2018', '2016-2018'), ('2019-2022', '2019-2022')], max_length=20)),
                ('cpac_registration_number', models.CharField(max_length=50, unique=True)),
                ('actual_registration_number', models.CharField(blank=True, max_length=50)),
                ('assigned_to', models.CharField(blank=True, choices=[('GM/Head', 'GM/Head'), ('Section Manager', 'Section Manager'), ('Team Lead', 'Team Lead'), ('CRE', 'CRE'), ('RE', 'RE'), ('ARE', 'ARE'), ('Site Staff', 'Site Staff'), ('Office Employee', 'Office Employee'), ('Pool', 'Pool')], max_length=30)),
                ('driver_name', models.CharField(blank=True, max_length=100)),
                ('driver_license_number', models.CharField(blank=True, max_length=50)),
                ('driver_cnic', models.CharField(blank=True, max_length=13)),
                ('driver_mobile', models.CharField(blank=True, max_length=11)),
                ('renter_name', models.CharField(blank=True, max_length=100)),
                ('renter_cnic', models.CharField(blank=True, max_length=13)),
                ('renter_mobile', models.CharField(blank=True, max_length=11)),
                ('renter_ntn', models.CharField(blank=True, max_length=50)),
                ('contract_amount', models.DecimalField(blank=True, decimal_places=2, max_digits=14, null=True)),
                ('registration_copy', models.FileField(blank=True, null=True, upload_to='vehicle_docs/')),
                ('rental_agreement', models.FileField(blank=True, null=True, upload_to='vehicle_docs/')),
                ('is_active', models.BooleanField(default=True)),
                ('available', models.BooleanField(default=True)),
                ('created_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='vehicles_created', to=settings.AUTH_USER_MODEL)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'db_table': 'vehicle',
                'ordering': ['-created_at'],
            },
        ),
        migrations.AddField(
            model_name='vehicleassignment',
            name='vehicle',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='assignments', to='travel.vehicle'),
        ),
    ]
