"""Comprehensive demo data seeder for QA/testing of all dashboards.

Creates 10-15 dummy travel requests spread across the full lifecycle:
DRAFT -> SUBMITTED -> TL approved -> MC approved (with job numbers) ->
DC approved -> vehicle assigned -> trip started/ended -> fueling recorded -> COMPLETED.
Plus vehicles, monthly billing rows and fueling records so every dashboard
(Employee, TL, MC, DC, GM, Finance, Vehicle Section, Admin) shows meaningful data.
"""
import os
import sys
import random
from datetime import date, time, timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import django
django.setup()

from django.utils import timezone
from django.core.files import File
from PIL import Image

from accounts.models import User
from config.models import (Company, TravelPurpose, TravelDestination,
                           TravelMode, AccommodationType)
from travel.models import (TravelRequest, ApprovalStep, Vehicle, MonthlyBilling,
                           VehicleAssignment, TripLog, FuelingRecord)

random.seed(42)
TODAY = date.today()

# ---------------------------------------------------------------- config
print('Seeding config...')
for name, desc in [('Nespak House', 'Nespak House Office'),
                   ('Nespak Foundation', 'Nespak Foundation Office'),
                   ('TurkPak', 'TurkPak Office')]:
    Company.objects.get_or_create(name=name, defaults={'name': name, 'description': desc})
for name, icon in [('By Road', '🚗'), ('By Air', '✈️'), ('By Company Vehicle', '🚐')]:
    TravelMode.objects.get_or_create(name=name, defaults={'name': name, 'icon': icon})
for name, desc in [('Self Stay', 'Self-arranged accommodation'),
                   ('Company Stay', 'Company arranged accommodation'),
                   ('N/A', 'No accommodation required')]:
    AccommodationType.objects.get_or_create(name=name, defaults={'name': name, 'description': desc})
for p in ['Business Meeting', 'Site Visit', 'Training', 'Conference', 'Other']:
    TravelPurpose.objects.get_or_create(purpose=p, defaults={'purpose': p, 'description': f'{p} purpose'})
for d in ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Peshawar', 'Quetta',
          'Multan', 'Faisalabad']:
    TravelDestination.objects.get_or_create(name=d, defaults={'name': d, 'location': d})

# ---------------------------------------------------------------- users
print('Seeding users...')
users_data = [
    ('admin', 'admin', 'Admin', 'User', 'ADMIN', 'System Administrator', 'A1', 'EMP001', 'Nespak House', 'IT'),
    ('tl', 'tl', 'Team', 'Lead', 'TEAM_LEAD', 'Team Lead', 'B1', 'EMP002', 'Nespak House', 'Engineering'),
    ('mc', 'mc', 'Monitoring', 'Control', 'MONITORING_CONTROL', 'Monitoring Officer', 'B2', 'EMP003', 'Nespak Foundation', 'Monitoring'),
    ('cm', 'cm', 'Document', 'Controller', 'CONSTRUCTION_MANAGER', 'Document Controller', 'B3', 'EMP004', 'TurkPak', 'Documentation'),
    ('gm', 'gm', 'General', 'Manager', 'GM', 'General Manager', 'A2', 'EMP006', 'Nespak House', 'Management'),
    ('finance', 'finance', 'Finance', 'Officer', 'FINANCE', 'Finance Officer', 'B1', 'EMP007', 'Nespak House', 'Finance'),
    ('vehicle', 'vehicle', 'Vehicle', 'Officer', 'VEHICLE_SECTION', 'Vehicle Officer', 'C2', 'EMP008', 'Nespak House', 'Vehicle Section'),
    ('employee', 'employee', 'John', 'Doe', 'EMPLOYEE', 'Software Engineer', 'C1', 'EMP005', 'Nespak House', 'IT'),
    ('employee2', 'employee2', 'Sara', 'Khan', 'EMPLOYEE', 'Site Engineer', 'C2', 'EMP009', 'Nespak House', 'Engineering'),
    ('employee3', 'employee3', 'Ahmed', 'Raza', 'EMPLOYEE', 'Surveyor', 'C3', 'EMP010', 'Nespak Foundation', 'Survey'),
]
from django.contrib.auth.hashers import make_password
for u in users_data:
    User.objects.filter(username=u[0]).delete()
    User.objects.filter(employee_code=u[7]).delete()
    User.objects.create(
        username=u[0], password=make_password(u[1]),
        first_name=u[2], last_name=u[3], email=f'{u[0]}@nespak.com',
        role=u[4], designation=u[5], grade=u[6], employee_code=u[7],
        company_name=u[8], section=u[9], is_active=True, is_staff=u[4] != 'EMPLOYEE',
    )
    print(f'  user {u[0]} ({u[4]})')

employee = User.objects.get(username='employee')
employee2 = User.objects.get(username='employee2')
employee3 = User.objects.get(username='employee3')
tl = User.objects.get(role='TEAM_LEAD')
mc = User.objects.get(role='MONITORING_CONTROL')
cm = User.objects.get(role='CONSTRUCTION_MANAGER')

def fake_image():
    import io
    buf = io.BytesIO()
    img = Image.new('RGB', (320, 200), (random.randint(80, 200), random.randint(80, 200), random.randint(80, 200)))
    img.save(buf, 'PNG')
    buf.seek(0)
    return File(buf, name=f'dummy_{random.randint(1000,9999)}.png')

# ---------------------------------------------------------------- vehicles
print('Seeding vehicles...')
VEHICLES = [
    ('Toyota Hilux Revo', '2019-2022', 'LES-4521', 'GM/Head', 'Rashid Mehmood', '850000'),
    ('Toyota Hilux Vego', '2016-2018', 'LEB-7788', 'Section Manager', 'Imran Yousaf', '620000'),
    ('Toyota Corolla GLI', '2019-2022', 'LZA-1122', 'Team Lead', 'Naveed Aslam', '480000'),
    ('Honda City', '2013-2015', 'AJK-3390', 'CRE', 'Faisal Nadeem', '390000'),
    ('Suzuki Cultus', '2016-2018', 'MNP-9087', 'RE', 'Kashif Ali', '310000'),
    ('Suzuki Bolan', '2010-2012', 'LES-6614', 'Site Staff', 'Zubair Khan', '220000'),
    ('Toyota Yaris', '2019-2022', 'LES-1234', 'Office Employee', 'Bilal Hussain', '450000'),
    ('Suzuki WagonR', '2019-2022', 'LEB-5566', 'Pool', 'Danish Iqbal', '260000'),
]
vehicles = []
for make, year, reg, assigned, driver, amount in VEHICLES:
    v, created = Vehicle.objects.get_or_create(
        cpac_registration_number=reg,
        defaults={
            'cpac_make': make, 'actual_make': make,
            'cpac_model_year': year, 'actual_model_year': year,
            'actual_registration_number': reg, 'assigned_to': assigned,
            'driver_name': driver, 'driver_license_number': f'LHR-{random.randint(100000,999999)}',
            'driver_cnic': f'35202-{random.randint(1000000,9999999)}-{random.randint(1,9)}',
            'driver_mobile': f'0300{random.randint(1000000,9999999)}',
            'renter_name': f'Renter {reg.split("-")[0]} Motors',
            'renter_cnic': f'35202-{random.randint(1000000,9999999)}-{random.randint(1,9)}',
            'renter_mobile': f'0333{random.randint(1000000,9999999)}',
            'renter_ntn': f'NTN-{random.randint(1000000,9999999)}',
            'contract_amount': float(amount), 'is_active': True, 'available': True,
        })
    vehicles.append(v)
    print(f'  vehicle {reg} ({make})')

# ---------------------------------------------------------------- requests
print('Seeding travel requests...')
purposes = list(TravelPurpose.objects.all())
destinations = list(TravelDestination.objects.all())
modes = list(TravelMode.objects.all())
accs = list(AccommodationType.objects.all())
employees = [employee, employee2, employee3]

PURPOSE_TEXT = {
    'Site Visit': 'Inspection of construction progress at site and quality audit',
    'Business Meeting': 'Coordination meeting with client representatives',
    'Training': 'Attend technical training workshop on survey equipment',
    'Conference': 'Attend annual industry conference and presentation',
}

# Wipe previous demo data so the seeder is idempotent
FuelingRecord.objects.all().delete()
TripLog.objects.all().delete()
VehicleAssignment.objects.all().delete()
ApprovalStep.objects.all().delete()
TravelRequest.objects.all().delete()
MonthlyBilling.objects.all().delete()
for v in vehicles:
    v.available = True
    v.save(update_fields=['available'])

# 15 dummy requests across all statuses
specs = [
    # (stage) 0:DRAFT 1:SUBMITTED 2:TL_APPROVED 3:MC_APPROVED 4:DC_APPROVED 5:COMPLETED, plus 2 REJECTED
    ('DRAFT', employee), ('DRAFT', employee2),
    ('SUBMITTED', employee), ('SUBMITTED', employee3), ('SUBMITTED', employee2),
    ('APPROVED_BY_TEAM_LEAD', employee),
    ('APPROVED_BY_MONITORING', employee2), ('APPROVED_BY_MONITORING', employee3),
    ('APPROVED_BY_CONSTRUCTION', employee), ('APPROVED_BY_CONSTRUCTION', employee2), ('APPROVED_BY_CONSTRUCTION', employee3),
    ('COMPLETED', employee), ('COMPLETED', employee2), ('COMPLETED', employee3),
    ('REJECTED', employee), ('REJECTED', employee3),
]
created = []
for i, (stage, emp) in enumerate(specs):
    d_from = TODAY + timedelta(days=random.randint(-30, 20))
    d_to = d_from + timedelta(days=random.randint(1, 5))
    purp = random.choice(purposes)
    dest = random.choice(destinations)
    req = TravelRequest.objects.create(
        employee=emp,
        purpose=f'{PURPOSE_TEXT.get(purp.purpose, purp.purpose)} at {dest.name}',
        place_site=dest, duration_from=d_from, duration_to=d_to,
        mode_of_travel=random.choice(modes), accommodation=random.choice(accs),
        remarks='Demo record for QA testing.', within_city=False,
        time_from=time(random.randint(6, 10), 0), time_to=time(random.randint(16, 20), 0),
        status=stage,
    )
    req.created_at = timezone.now() - timedelta(days=random.randint(0, 25))
    req.save(update_fields=['created_at'])

    step_status = {'DRAFT': 'PENDING', 'SUBMITTED': 'PENDING', 'REJECTED': 'PENDING'}.get(stage, 'APPROVED')
    if stage == 'DRAFT':
        step_status = 'PENDING'
    chain = ['TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER']
    if stage == 'REJECTED':
        reject_at = random.randint(0, 2)
        step_status_map = ['APPROVED', 'APPROVED', 'APPROVED']
        step_status_map[reject_at] = 'REJECTED'
    elif stage == 'SUBMITTED':
        step_status_map = ['PENDING', 'PENDING', 'PENDING']
    elif stage == 'APPROVED_BY_TEAM_LEAD':
        step_status_map = ['APPROVED', 'PENDING', 'PENDING']
    elif stage == 'APPROVED_BY_MONITORING':
        step_status_map = ['APPROVED', 'APPROVED', 'PENDING']
    elif stage == 'APPROVED_BY_CONSTRUCTION':
        step_status_map = ['APPROVED', 'APPROVED', 'APPROVED']
    elif stage == 'COMPLETED':
        step_status_map = ['APPROVED', 'APPROVED', 'APPROVED']
    else:
        step_status_map = ['PENDING', 'PENDING', 'PENDING']

    approvers = {'TEAM_LEAD': tl, 'MONITORING_CONTROL': mc, 'CONSTRUCTION_MANAGER': cm}
    for role, st in zip(chain, step_status_map):
        # DRAFT requests must not appear in approvers' pending lists yet
        approver = None if stage in ('DRAFT',) else approvers[role]
        if stage == 'DRAFT':
            st = 'PENDING'
        ApprovalStep.objects.create(
            request=req, role=role, approver=approver, status=st,
            comments='' if st == 'PENDING' else ('Approved for official duty.' if st == 'APPROVED' else 'Budget line not available for this trip.'))
    if stage in ('APPROVED_BY_MONITORING', 'APPROVED_BY_CONSTRUCTION', 'COMPLETED'):
        req.chargeable_job_number = f'CJN-{req.id:04d}-{dest.name[:3].upper()}'
        req.save(update_fields=['chargeable_job_number'])
    if stage == 'REJECTED':
        req.rejection_reason = 'Budget line not available for this trip.'
        req.save(update_fields=['rejection_reason'])
    created.append(req)
    print(f'  request #{req.id} [{stage}] {emp.username} -> {dest.name}')

# ---------------------------------------------------------------- billing
print('Seeding monthly billing...')
billing_status_pool = ['PENDING_MC', 'PENDING_MC', 'PENDING_GM', 'APPROVED', 'REJECTED']
for i, v in enumerate(vehicles[:5]):
    month = TODAY.replace(day=1) - timedelta(days=30 * (i % 2))
    if MonthlyBilling.objects.filter(vehicle=v, period_month=month.replace(day=15)).exists():
        continue
    status = billing_status_pool[i % len(billing_status_pool)]
    b = MonthlyBilling.objects.create(
        vehicle=v, period_month=month.replace(day=15),
        contract_amount=v.contract_amount, number_of_days=random.randint(12, 30),
        status=status, submitted_by=User.objects.get(role='VEHICLE_SECTION'),
        mc_comments='Documents verified.' if status != 'PENDING_MC' else '',
        gm_comments='Approved for payment.' if status == 'APPROVED' else '',
    )
    if status in ('PENDING_GM', 'APPROVED'):
        b.approved_by_mc = mc
    if status == 'APPROVED':
        b.approved_by_gm = User.objects.get(role='GM')
    b.save(update_fields=['approved_by_mc', 'approved_by_gm'])
    print(f'  billing {v.cpac_registration_number} {month:%Y-%m} [{status}] total={b.total_amount}')

# ---------------------------------------------------------------- assignments / trips / fuel
print('Seeding vehicle assignments, trips and fueling...')
completed = [r for r in created if r.status in ('APPROVED_BY_CONSTRUCTION', 'COMPLETED')]
free = [v for v in vehicles if v.available]
for idx, req in enumerate(completed):
    if idx >= len(free):
        break
    v = free[idx]
    v.available = False
    v.save(update_fields=['available'])
    va = VehicleAssignment.objects.create(
        request=req, vehicle=v,
        vehicle_number=v.cpac_registration_number,
        vehicle_type=f'{v.cpac_make} ({v.cpac_model_year})',
        driver_name=v.driver_name, driver_contact=v.driver_mobile,
        assigned_by=User.objects.get(role='VEHICLE_SECTION'),
    )
    va.assigned_at = timezone.now() - timedelta(days=random.randint(1, 15))
    va.save(update_fields=['assigned_at'])

    # Trip log for the first 4 assignments (2 ended, 1 active, 1 not started)
    if idx < 4:
        start_km = random.randint(20000, 80000)
        log = TripLog(request=req, start_reading=str(start_km),
                      start_reading_picture=fake_image())
        if idx < 2:
            end_km = start_km + random.randint(120, 950)
            log.ended_at = timezone.now() - timedelta(days=1)
            log.end_reading = str(end_km)
            log.end_reading_picture = fake_image()
        else:
            log.started_at = timezone.now() - timedelta(days=1)
        log.started_at = log.started_at or (timezone.now() - timedelta(days=1))
        log.save()
        # fueling records for ended trips
        if log.ended_at:
            for _ in range(random.randint(1, 2)):
                FuelingRecord.objects.create(
                    trip=log, before_reading=str(start_km),
                    after_reading=str(start_km + random.randint(50, 400)),
                    liters=round(random.uniform(15, 60), 2),
                    price_pkr=round(random.uniform(280, 300), 2),
                    receipt=fake_image(),
                    recorded_by=req.employee,
                )
    print(f'  assignment #{req.id} -> {v.cpac_registration_number}')

print('\nDemo data seeded successfully!')
print(f'  Requests: {TravelRequest.objects.count()}')
print(f'  Vehicles: {Vehicle.objects.count()}')
print(f'  Assignments: {VehicleAssignment.objects.count()}')
print(f'  TripLogs: {TripLog.objects.count()}')
print(f'  FuelingRecords: {FuelingRecord.objects.count()}')
print(f'  MonthlyBilling: {MonthlyBilling.objects.count()}')
print('\nLogin credentials: admin/admin, tl/tl, mc/mc, cm/cm, gm/gm, finance/finance, vehicle/vehicle, employee/employee')
