import django
import os
import sys

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
django.setup()

from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from accounts.models import User
from config.models import Company, TravelPurpose, TravelDestination, TravelMode, AccommodationType

UserModel = get_user_model()

def seed():
    companies = [
        {'name': 'Nespak House', 'description': 'Nespak House Office'},
        {'name': 'Nespak Foundation', 'description': 'Nespak Foundation Office'},
        {'name': 'TurkPak', 'description': 'TurkPak Office'},
    ]
    for c in companies:
        Company.objects.get_or_create(name=c['name'], defaults=c)

    modes = [
        {'name': 'By Road', 'icon': '🚗'},
        {'name': 'By Air', 'icon': '✈️'},
        {'name': 'By Company Vehicle', 'icon': '🚐'},
    ]
    for m in modes:
        TravelMode.objects.get_or_create(name=m['name'], defaults=m)

    accommodations = [
        {'name': 'Self Stay', 'description': 'Self-arranged accommodation'},
        {'name': 'Company Stay', 'description': 'Company arranged accommodation'},
        {'name': 'N/A', 'description': 'No accommodation required'},
    ]
    for a in accommodations:
        AccommodationType.objects.get_or_create(name=a['name'], defaults=a)

    purposes = [
        {'purpose': 'Business Meeting', 'description': 'Attend business meeting'},
        {'purpose': 'Site Visit', 'description': 'Visit project site'},
        {'purpose': 'Training', 'description': 'Attend training session'},
        {'purpose': 'Conference', 'description': 'Attend conference'},
        {'purpose': 'Other', 'description': 'Other purpose'},
    ]
    for p in purposes:
        TravelPurpose.objects.get_or_create(purpose=p['purpose'], defaults=p)

    destinations = [
        {'name': 'Islamabad', 'location': 'Islamabad'},
        {'name': 'Rawalpindi', 'location': 'Rawalpindi'},
        {'name': 'Lahore', 'location': 'Lahore'},
        {'name': 'Karachi', 'location': 'Karachi'},
        {'name': 'Peshawar', 'location': 'Peshawar'},
        {'name': 'Quetta', 'location': 'Quetta'},
    ]
    for d in destinations:
        TravelDestination.objects.get_or_create(name=d['name'], defaults=d)

    # NOTE: only the 9 demo logins are seeded. Real driver accounts are NOT
    # seeded — they are created automatically when vehicle data (including
    # driver details) is uploaded via the Add Vehicle > Import Data tab.
    users_data = [
        {
            'username': 'admin', 'password': 'admin', 'first_name': 'Admin', 'last_name': 'User',
            'role': 'ADMIN', 'designation': 'System Administrator', 'grade': 'A1',
            'employee_code': 'EMP001', 'company_name': 'Nespak House', 'section': 'IT',
            'email': 'admin@nespak.com',
        },
        {
            'username': 'tl', 'password': 'tl', 'first_name': 'Team', 'last_name': 'Lead',
            'role': 'TEAM_LEAD', 'designation': 'Team Lead', 'grade': 'B1',
            'employee_code': 'EMP002', 'company_name': 'Nespak House', 'section': 'Engineering',
            'email': 'tl@nespak.com',
        },
        {
            'username': 'mc', 'password': 'mc', 'first_name': 'Monitoring', 'last_name': 'Control',
            'role': 'MONITORING_CONTROL', 'designation': 'Monitoring Officer', 'grade': 'B2',
            'employee_code': 'EMP003', 'company_name': 'Nespak Foundation', 'section': 'Monitoring',
            'email': 'mc@nespak.com',
        },
        {
            'username': 'cm', 'password': 'cm', 'first_name': 'Document', 'last_name': 'Controller',
            'role': 'CONSTRUCTION_MANAGER', 'designation': 'Document Controller', 'grade': 'B3',
            'employee_code': 'EMP004', 'company_name': 'TurkPak', 'section': 'Documentation',
            'email': 'cm@nespak.com',
        },
        {
            'username': 'gm', 'password': 'gm', 'first_name': 'General', 'last_name': 'Manager',
            'role': 'GM', 'designation': 'General Manager', 'grade': 'A2',
            'employee_code': 'EMP006', 'company_name': 'Nespak House', 'section': 'Management',
            'email': 'gm@nespak.com',
        },
        {
            'username': 'finance', 'password': 'finance', 'first_name': 'Finance', 'last_name': 'Officer',
            'role': 'FINANCE', 'designation': 'Finance Officer', 'grade': 'B1',
            'employee_code': 'EMP007', 'company_name': 'Nespak House', 'section': 'Finance',
            'email': 'finance@nespak.com',
        },
        {
            'username': 'vehicle', 'password': 'vehicle', 'first_name': 'Vehicle', 'last_name': 'Officer',
            'role': 'VEHICLE_SECTION', 'designation': 'Vehicle Officer', 'grade': 'C2',
            'employee_code': 'EMP008', 'company_name': 'Nespak House', 'section': 'Vehicle Section',
            'email': 'vehicle@nespak.com',
        },
        {
            'username': 'employee', 'password': 'employee', 'first_name': 'John', 'last_name': 'Doe',
            'role': 'EMPLOYEE', 'designation': 'Software Engineer', 'grade': 'C1',
            'employee_code': 'EMP005', 'company_name': 'Nespak House', 'section': 'IT',
            'email': 'employee@nespak.com',
        },
    ]

    for u in users_data:
        UserModel.objects.filter(username=u['username']).delete()
        UserModel.objects.filter(employee_code=u['employee_code']).delete()
        UserModel.objects.create(
            username=u['username'],
            password=make_password(u['password']),
            first_name=u['first_name'],
            last_name=u['last_name'],
            email=u['email'],
            role=u['role'],
            designation=u['designation'],
            grade=u['grade'],
            employee_code=u['employee_code'],
            company_name=u['company_name'],
            section=u['section'],
            is_active=True,
            is_staff=u['role'] in ('ADMIN', 'TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE', 'VEHICLE_SECTION', 'DRIVER'),
        )
        print(f"Created user: {u['username']} ({u['role']})")

    print("\nSeed data created successfully!")

if __name__ == '__main__':
    seed()
