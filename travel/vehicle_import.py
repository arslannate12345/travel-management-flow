"""Bulk vehicle import from an Excel (.xlsx) file uploaded via the
Add Vehicle page "Import Data" tab.

The template (downloadable from the same tab) contains one header row with
all vehicle fields. Data columns:

    CPAC Approved Vehicle Make        -> cpac_make
    Actual Vehicle Make               -> actual_make
    CPAC Approved Vehicle Model Year  -> cpac_model_year
    Actual Vehicle Model Year         -> actual_model_year
    CPAC Approved Registration Number -> cpac_registration_number
    Actual Registration Number        -> actual_registration_number
    Assigned To                       -> assigned_to
    Driver Name                       -> driver_name  (+ creates driver login)
    Driver License Number             -> driver_license_number
    Driver CNIC                       -> driver_cnic
    Driver Mobile Number              -> driver_mobile (driver login username)
    Renter Name                       -> renter_name
    Renter CNIC                       -> renter_cnic
    Renter Mobile Number              -> renter_mobile
    Renter NTN Number                 -> renter_ntn
    Contract Amount (PKR)             -> contract_amount

For every imported row a DRIVER login account is created automatically:
username = the driver's mobile number, initial password = the same number.
"""
import io
import openpyxl

from .models import Vehicle, VEHICLE_MAKES, VEHICLE_MODEL_YEARS, VEHICLE_ASSIGN_TO


def _ensure_driver_account(row_data):
    """Create (or update) a DRIVER login for the imported vehicle's driver.

    The driver's mobile number becomes their username, and the default
    password is the same mobile number. Returns the User or None.
    """
    from django.contrib.auth import get_user_model
    from django.contrib.auth.hashers import make_password
    User = get_user_model()

    name = (row_data.get('driver_name') or '').strip()
    mobile = (row_data.get('driver_mobile') or '').strip()
    if not name or not mobile:
        return None

    user = User.objects.filter(username=mobile).first()
    if user is None:
        # unique employee_code derived from the mobile number
        code = f'DRV-{mobile}'
        user = User.objects.create(
            username=mobile,
            password=make_password(mobile),  # initial password = mobile number
            first_name=name.split()[0],
            last_name=' '.join(name.split()[1:]),
            role='DRIVER',
            designation='Driver',
            grade='D1',
            employee_code=code,
            section='Transport',
            email='',
            is_active=True,
        )
    else:
        # keep the account in sync with the imported data
        user.first_name = name.split()[0]
        user.last_name = ' '.join(name.split()[1:])
        user.role = 'DRIVER'
        user.is_active = True
        if not user.employee_code:
            user.employee_code = f'DRV-{mobile}'
        user.save(update_fields=['first_name', 'last_name', 'role',
                                 'is_active', 'employee_code'])
    return user

# (Template column header, Vehicle model field)
COLUMN_MAP = [
    ('CPAC Approved Vehicle Make', 'cpac_make'),
    ('Actual Vehicle Make', 'actual_make'),
    ('CPAC Approved Vehicle Model Year', 'cpac_model_year'),
    ('Actual Vehicle Model Year', 'actual_model_year'),
    ('CPAC Approved Registration Number', 'cpac_registration_number'),
    ('Actual Registration Number', 'actual_registration_number'),
    ('Assigned To', 'assigned_to'),
    ('Driver Name', 'driver_name'),
    ('Driver License Number', 'driver_license_number'),
    ('Driver CNIC', 'driver_cnic'),
    ('Driver Mobile Number', 'driver_mobile'),
    ('Renter Name', 'renter_name'),
    ('Renter CNIC', 'renter_cnic'),
    ('Renter Mobile Number', 'renter_mobile'),
    ('Renter NTN Number', 'renter_ntn'),
    ('Contract Amount (PKR)', 'contract_amount'),
]

REQUIRED_HEADERS = {h for h, _ in COLUMN_MAP}

REQUIRED_FIELDS = ['cpac_make', 'actual_make', 'cpac_model_year',
                   'actual_model_year', 'cpac_registration_number',
                   'actual_registration_number', 'assigned_to', 'driver_name']

CHOICE_FIELDS = {
    'cpac_make': [c[0] for c in VEHICLE_MAKES],
    'actual_make': [c[0] for c in VEHICLE_MAKES],
    'cpac_model_year': [c[0] for c in VEHICLE_MODEL_YEARS],
    'actual_model_year': [c[0] for c in VEHICLE_MODEL_YEARS],
    'assigned_to': [c[0] for c in VEHICLE_ASSIGN_TO],
}


def _clean(value):
    if value is None:
        return ''
    if isinstance(value, float):
        if value.is_integer():
            return str(int(value))
        return str(value).strip()
    return str(value).strip()


def build_template_bytes():
    """Create the downloadable .xlsx template as bytes."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'Vehicle Import Template'
    headers = [h for h, _ in COLUMN_MAP]
    ws.append(headers)

    # Header style
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    header_fill = PatternFill(start_color='0B3D2E', end_color='0B3D2E', fill_type='solid')
    header_font = Font(color='FFFFFF', bold=True, size=11)
    thin = Side(style='thin', color='CCCCCC')
    border = Border(left=thin, right=thin, top=thin, bottom=thin)
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        cell.border = border
    ws.row_dimensions[1].height = 32

    # Example row the user can overwrite
    example = [
        'Toyota Hilux Revo', 'Toyota Hilux Revo', '2019', '2021',
        'LEB-4521', 'LEB-4521', 'Pool', 'Muhammad Aslam', 'LHR-2019-123456',
        '3520212345671', '03001234567', 'Al-Meezan Rent A Car',
        '3520212345672', '03001234567', '1234567-8', '150000',
    ]
    ws.append(example)
    for col_idx in range(1, len(headers) + 1):
        ws.cell(row=2, column=col_idx).border = border

    # Column widths
    for col_idx, h in enumerate(headers, start=1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(col_idx)].width = max(18, len(h) + 2)

    # Data validation dropdowns for choice fields (helps the user fill correctly)
    from openpyxl.worksheet.datavalidation import DataValidation
    for header, field in COLUMN_MAP:
        if field in CHOICE_FIELDS:
            col_idx = headers.index(header) + 1
            letter = openpyxl.utils.get_column_letter(col_idx)
            dv = DataValidation(type='list', formula1='"' + ','.join(CHOICE_FIELDS[field]) + '"',
                                allow_blank=True, showDropDown=False)
            dv.error = 'Pick one of the allowed values.'
            dv.errorTitle = 'Invalid value'
            ws.add_data_validation(dv)
            dv.add(f'{letter}2:{letter}500')

    # Field guide sheet
    guide = wb.create_sheet('Field Guide')
    guide.append(['Column', 'Required?', 'Allowed values / format'])
    for c in ['A', 'B', 'C']:
        guide[f'{c}1'].font = Font(bold=True, color='FFFFFF')
        guide[f'{c}1'].fill = header_fill
    for header, field in COLUMN_MAP:
        if field in CHOICE_FIELDS:
            allowed = ' or '.join(CHOICE_FIELDS[field])
        elif field in ('driver_cnic', 'renter_cnic'):
            allowed = '13 digits, e.g. 3520212345671'
        elif field in ('driver_mobile', 'renter_mobile'):
            allowed = ('11 digits, e.g. 03001234567'
                       if field == 'driver_mobile'
                       else '11 digits, e.g. 03001234567 (optional)')
        elif field == 'contract_amount':
            allowed = 'Number, e.g. 150000'
        elif field == 'driver_license_number':
            allowed = 'Free text, e.g. LHR-2019-123456'
        elif field == 'renter_ntn':
            allowed = 'Free text, e.g. 1234567-8'
        else:
            allowed = 'Free text'
        note = ''
        if field == 'driver_mobile':
            note = (' — driver\'s LOGIN username; initial password = this number')
        elif field == 'driver_name':
            note = " — driver's full name, used for the login account"
        guide.append([header, 'Required' if field in REQUIRED_FIELDS else 'Optional', allowed + note])
    guide.column_dimensions['A'].width = 38
    guide.column_dimensions['B'].width = 12
    guide.column_dimensions['C'].width = 60

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def import_vehicles(file_obj):
    """Parse the uploaded workbook and create vehicles.

    Returns (created, skipped) where skipped is a list of
    {'row': n, 'error': msg} dicts.
    """
    wb = openpyxl.load_workbook(file_obj, data_only=True)
    ws = wb.active if wb.worksheets else None
    if ws is None or ws.max_row < 2:
        return 0, [{'row': 1, 'error': 'The file has no data rows.'}]

    # Map the header row to column indexes (case/space insensitive)
    headers = []
    for cell in ws[1]:
        headers.append(_clean(cell.value).lower())
    header_index = {}
    for header, field in COLUMN_MAP:
        try:
            header_index[field] = headers.index(header.lower())
        except ValueError:
            return 0, [{'row': 1, 'error': f'Missing required column: {header}'}]

    created = 0
    skipped = []
    for row_num, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        if not row or all(v in (None, '') for v in row):
            continue
        row_data = {f: _clean(row[idx]) if idx < len(row) else ''
                    for f, idx in header_index.items()}

        errors = []
        for field in REQUIRED_FIELDS:
            if not row_data.get(field):
                errors.append(f'{field.replace("_", " ").title()} is required')

        for field in CHOICE_FIELDS:
            val = row_data.get(field, '').lower()
            if val and val not in [a.lower() for a in CHOICE_FIELDS[field]]:
                errors.append(f'{field.replace("_", " ").title()} "{row_data[field]}" is not an allowed value')

        for field in ('driver_cnic', 'renter_cnic'):
            val = row_data.get(field, '')
            if val and (not val.isdigit() or len(val) != 13):
                errors.append(f'{field.replace("_", " ").title()} must be 13 digits')

        for field in ('driver_mobile', 'renter_mobile'):
            val = row_data.get(field, '')
            if val and (not val.isdigit() or len(val) != 11):
                errors.append(f'{field.replace("_", " ").title()} must be 11 digits')

        amount = row_data.get('contract_amount', '')
        if amount:
            try:
                row_data['contract_amount'] = float(amount.replace(',', ''))
            except (TypeError, ValueError):
                errors.append('Contract Amount must be numeric')
        else:
            row_data['contract_amount'] = None

        if errors:
            skipped.append({'row': row_num, 'error': '; '.join(errors)})
            continue

        reg = row_data['cpac_registration_number']
        if Vehicle.objects.filter(cpac_registration_number=reg).exists():
            skipped.append({'row': row_num, 'error': f'A vehicle with registration number "{reg}" already exists'})
            continue

        # Normalise case for the choice fields (Excel users may type different case)
        for field, allowed in CHOICE_FIELDS.items():
            val = row_data.get(field, '')
            for a in CHOICE_FIELDS[field]:
                if a.lower() == val.lower():
                    row_data[field] = a
                    break

        # Create/refresh the driver's login account from the imported data
        _ensure_driver_account(row_data)

        try:
            Vehicle.objects.create(**{f: row_data[f] for f in row_data})
            created += 1
        except Exception as exc:  # unexpected, keep going with the rest
            skipped.append({'row': row_num, 'error': f'Could not save row: {exc}'})

    return created, skipped
