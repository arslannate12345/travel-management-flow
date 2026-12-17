"""Seed demo data for the Monthly Billing review:
- 4 vehicles (as if configured by the Admin)
- 5 billing entries across the workflow stages:
  1) just submitted (Pending M&C)
  2) approved by M&C (Pending GM)
  3) fully approved (visible to Finance)
  4) rejected by M&C
  5) pending M&C (another vehicle)
"""
import django, os, sys
from datetime import date

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
django.setup()

from django.core.files.uploadedfile import SimpleUploadedFile
from django.contrib.auth import get_user_model
from travel.models import Vehicle, MonthlyBilling

User = get_user_model()
U = {u.username: u for u in User.objects.all()}

PDF = SimpleUploadedFile('demo.pdf', b'%PDF-1.4 demo document', content_type='application/pdf')

vehicles_data = [
    dict(cpac_make='Toyota Hilux Revo', actual_make='Toyota Hilux Revo',
         cpac_model_year='2019-2022', actual_model_year='2019-2022',
         cpac_registration_number='LEB-4521', actual_registration_number='LEB-4521',
         assigned_to='Pool', driver_name='Muhammad Aslam',
         driver_license_number='LHR-2019-123456', driver_cnic='3520212345671',
         driver_mobile='03001234567', renter_name='Al-Meezan Rent A Car',
         renter_cnic='3520212345672', renter_mobile='03111234567',
         renter_ntn='1234567-8', contract_amount='185000'),
    dict(cpac_make='Toyota Corolla GLI', actual_make='Toyota Corolla GLI',
         cpac_model_year='2016-2018', actual_model_year='2016-2018',
         cpac_registration_number='ISB-7788', actual_registration_number='ISB-7788',
         assigned_to='Section Manager', driver_name='Shahid Iqbal',
         driver_license_number='ISB-2017-99887', driver_cnic='6110198765432',
         driver_mobile='03217654321', renter_name='Pak Motors Rental',
         renter_cnic='6110198765433', renter_mobile='03331112233',
         renter_ntn='2345678-9', contract_amount='120000'),
    dict(cpac_make='Honda City', actual_make='Honda City',
         cpac_model_year='2013-2015', actual_model_year='2013-2015',
         cpac_registration_number='LHR-2210', actual_registration_number='LHR-2210',
         assigned_to='Team Lead', driver_name='Naveed Raza',
         driver_license_number='LHR-2014-45678', driver_cnic='3520155544433',
         driver_mobile='03451234567', renter_name='Sultan Travels',
         renter_cnic='3520155544434', renter_mobile='03459998877',
         renter_ntn='3456789-1', contract_amount='95000'),
    dict(cpac_make='Suzuki Cultus', actual_make='Suzuki Cultus',
         cpac_model_year='2019-2022', actual_model_year='2019-2022',
         cpac_registration_number='KHI-9054', actual_registration_number='KHI-9054',
         assigned_to='Site Staff', driver_name='Rashid Ali',
         driver_license_number='KHI-2020-77665', driver_cnic='4210122233344',
         driver_mobile='03011112222', renter_name='Karachi Car Hire',
         renter_cnic='4210122233345', renter_mobile='03019991122',
         renter_ntn='4567890-2', contract_amount='78000'),
]

created_vehicles = {}
for data in vehicles_data:
    reg = data['cpac_registration_number']
    veh, created = Vehicle.objects.get_or_create(
        cpac_registration_number=reg,
        defaults={**data, 'created_by': U['admin']},
    )
    created_vehicles[reg] = veh
    print(('created' if created else 'exists'), 'vehicle:', reg)

def make_billing(veh, month, days, status, mc_c='', gm_c=''):
    b, created = MonthlyBilling.objects.get_or_create(
        vehicle=veh,
        period_month=date(month[0], month[1], 1),
        defaults=dict(
            contract_amount=veh.contract_amount,
            number_of_days=days,
            invoice=PDF, cpac_approval=PDF, registration_copy=PDF, agreement_copy=PDF,
            status=status, mc_comments=mc_c, gm_comments=gm_c,
            submitted_by=U['vehicle'],
            approved_by_mc=U['mc'] if status in ('PENDING_GM', 'APPROVED') else None,
            approved_by_gm=U['gm'] if status == 'APPROVED' else None,
        ),
    )
    if not created:
        b.status = status
        b.mc_comments = mc_c
        b.gm_comments = gm_c
        b.approved_by_mc = U['mc'] if status in ('PENDING_GM', 'APPROVED') else None
        b.approved_by_gm = U['gm'] if status == 'APPROVED' else None
        b.save()
    print('billing:', veh.cpac_registration_number, month, f'{veh.contract_amount}x{days}={b.total_amount}', '->', b.status)
    return b

v1, v2, v3, v4 = (created_vehicles[r] for r in ('LEB-4521', 'ISB-7788', 'LHR-2210', 'KHI-9054'))

# November 2026 entries across the workflow
make_billing(v1, (2026, 11), 22, 'PENDING_MC')
make_billing(v2, (2026, 11), 18, 'PENDING_GM', mc_c='Rates verified with contract.')
make_billing(v3, (2026, 11), 25, 'APPROVED', mc_c='Checked against CPAC record.', gm_c='Approved for disbursement.')
make_billing(v4, (2026, 11), 12, 'REJECTED', mc_c='Invoice does not match agreement copy.')
make_billing(v2, (2026, 10), 20, 'APPROVED', mc_c='Verified.', gm_c='OK for Finance.')

print('\nDone. Review as:')
print('  vehicle / vehicle      -> Vehicle Section > Monthly Billing tab (November 2026)')
print('  mc / mc                -> Billing Approvals (1 pending M&C)')
print('  gm / gm                -> Billing Approvals (1 pending GM)')
print('  finance / finance      -> Billing Records (2 approved)')
