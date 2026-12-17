from django.db import models
from django.conf import settings


class TravelRequest(models.Model):
    STATUS_CHOICES = [
        ('DRAFT', 'Draft'),
        ('SUBMITTED', 'Submitted'),
        ('APPROVED_BY_TEAM_LEAD', 'Approved by Team Lead'),
        ('APPROVED_BY_MONITORING', 'Approved by Monitoring & Control'),
        ('APPROVED_BY_CONSTRUCTION', 'Approved by DC'),
        ('REJECTED', 'Rejected'),
        ('COMPLETED', 'Completed'),
    ]

    employee = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='travel_requests'
    )
    purpose = models.TextField()
    place_site = models.ForeignKey(
        'config.TravelDestination', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='travel_requests'
    )
    duration_from = models.DateField()
    duration_to = models.DateField()
    days = models.IntegerField(default=0)
    mode_of_travel = models.ForeignKey(
        'config.TravelMode', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='travel_requests'
    )
    accommodation = models.ForeignKey(
        'config.AccommodationType', on_delete=models.SET_NULL, null=True, blank=True,
        related_name='travel_requests'
    )
    remarks = models.TextField(blank=True)
    within_city = models.BooleanField(default=False)
    time_from = models.TimeField(null=True, blank=True)
    time_to = models.TimeField(null=True, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='SUBMITTED')
    rejection_reason = models.TextField(blank=True)
    chargeable_job_number = models.CharField(max_length=100, blank=True)
    approval_pdf = models.FileField(upload_to='approvals/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Request #{self.id} - {self.employee} ({self.status})"

    def save(self, *args, **kwargs):
        if self.duration_from and self.duration_to:
            self.days = max(0, (self.duration_to - self.duration_from).days)
        super().save(*args, **kwargs)

    class Meta:
        db_table = 'travel_request'
        ordering = ['-created_at']


class ApprovalStep(models.Model):
    STATUS_CHOICES = [
        ('PENDING', 'Pending'),
        ('APPROVED', 'Approved'),
        ('REJECTED', 'Rejected'),
    ]

    ROLE_CHOICES = [
        ('TEAM_LEAD', 'Team Lead'),
        ('MONITORING_CONTROL', 'Monitoring & Control'),
        ('CONSTRUCTION_MANAGER', 'Document Controller'),
    ]

    request = models.ForeignKey(
        TravelRequest, on_delete=models.CASCADE, related_name='approvals'
    )
    role = models.CharField(max_length=30, choices=ROLE_CHOICES)
    approver = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='approval_steps'
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='PENDING')
    comments = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.get_role_display()} - {self.status} - Request #{self.request.id}"

    class Meta:
        db_table = 'approval_step'
        ordering = ['id']
        unique_together = ('request', 'role')


VEHICLE_MAKES = [
    ('Toyota Hilux Revo', 'Toyota Hilux Revo'),
    ('Toyota Hilux Vego', 'Toyota Hilux Vego'),
    ('Toyota Corolla GLI', 'Toyota Corolla GLI'),
    ('Toyota Corolla XLI', 'Toyota Corolla XLI'),
    ('Toyota Yaris', 'Toyota Yaris'),
    ('Honda City', 'Honda City'),
    ('Suzuki WagonR', 'Suzuki WagonR'),
    ('Suzuki Cultus', 'Suzuki Cultus'),
    ('Suzuki Bolan', 'Suzuki Bolan'),
    ('Suzuki Mehran', 'Suzuki Mehran'),
    ('Suzuki Jimny', 'Suzuki Jimny'),
]

VEHICLE_MODEL_YEARS = [
    ('2010', '2010'), ('2011', '2011'), ('2012', '2012'), ('2013', '2013'),
    ('2014', '2014'), ('2015', '2015'), ('2016', '2016'), ('2017', '2017'),
    ('2018', '2018'), ('2019', '2019'), ('2020', '2020'), ('2021', '2021'),
    ('2022', '2022'),
]

VEHICLE_ASSIGN_TO = [
    ('GM/Head', 'GM/Head'),
    ('Section Manager', 'Section Manager'),
    ('Team Lead', 'Team Lead'),
    ('CRE', 'CRE'),
    ('RE', 'RE'),
    ('ARE', 'ARE'),
    ('Site Staff', 'Site Staff'),
    ('Office Employee', 'Office Employee'),
    ('Pool', 'Pool'),
]


class Vehicle(models.Model):
    """Vehicle configured by the Admin via the Add Vehicle form.
    Once saved it becomes available to the Vehicle Section for assignment.
    """
    cpac_make = models.CharField(max_length=50, choices=VEHICLE_MAKES)
    actual_make = models.CharField(max_length=50, choices=VEHICLE_MAKES)
    cpac_model_year = models.CharField(max_length=20, choices=VEHICLE_MODEL_YEARS)
    actual_model_year = models.CharField(max_length=20, choices=VEHICLE_MODEL_YEARS)
    cpac_registration_number = models.CharField(max_length=50, unique=True)
    actual_registration_number = models.CharField(max_length=50, blank=True)
    assigned_to = models.CharField(max_length=30, choices=VEHICLE_ASSIGN_TO, blank=True)
    driver_name = models.CharField(max_length=100, blank=True)
    driver_license_number = models.CharField(max_length=50, blank=True)
    driver_cnic = models.CharField(max_length=13, blank=True)
    driver_mobile = models.CharField(max_length=11, blank=True)
    renter_name = models.CharField(max_length=100, blank=True)
    renter_cnic = models.CharField(max_length=13, blank=True)
    renter_mobile = models.CharField(max_length=11, blank=True)
    renter_ntn = models.CharField(max_length=50, blank=True)
    contract_amount = models.DecimalField(max_digits=14, decimal_places=2, null=True, blank=True)
    registration_copy = models.FileField(upload_to='vehicle_docs/', blank=True, null=True)
    rental_agreement = models.FileField(upload_to='vehicle_docs/', blank=True, null=True)
    cpac_approval = models.FileField(upload_to='vehicle_docs/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    # False once the Vehicle Section assigns this vehicle to a travel request
    available = models.BooleanField(default=True)
    # Unique QR code, generated automatically when the vehicle is saved.
    # Print it on the vehicle; scanning it opens the vehicle record page.
    qr_code = models.ImageField(upload_to='vehicle_qr/', blank=True, null=True)
    qr_uid = models.CharField(max_length=32, unique=True, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='vehicles_created'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.cpac_make} ({self.cpac_registration_number})"

    def save(self, *args, **kwargs):
        import uuid
        from .qr_utils import generate_vehicle_qr
        if not self.qr_uid:
            self.qr_uid = uuid.uuid4().hex
        if not self.qr_code or not self.pk:
            self.qr_code = generate_vehicle_qr(self.qr_uid)
        super().save(*args, **kwargs)

    @property
    def display_name(self):
        return f"{self.cpac_make} - {self.cpac_model_year} - {self.cpac_registration_number}"

    class Meta:
        db_table = 'vehicle'
        ordering = ['-created_at']


BILLING_STATUS = [
    ('PENDING_MC', 'Pending Monitoring & Control Approval'),
    ('PENDING_GM', 'Pending GM Approval'),
    ('APPROVED', 'Approved — Sent to Finance'),
    ('REJECTED', 'Rejected'),
]


class MonthlyBilling(models.Model):
    """Monthly billing row for a vehicle (entered by the Vehicle Section).
    Total = contract amount (from the vehicle config) x number of days.
    Workflow: Vehicle Section -> Monitoring & Control -> GM -> Finance.
    """
    vehicle = models.ForeignKey(
        Vehicle, on_delete=models.CASCADE, related_name='billings'
    )
    period_month = models.DateField(help_text='Any date within the billing month')
    contract_amount = models.DecimalField(max_digits=14, decimal_places=2)
    number_of_days = models.PositiveIntegerField(default=0)
    total_amount = models.DecimalField(max_digits=16, decimal_places=2, default=0)
    invoice = models.FileField(upload_to='billing_docs/', blank=True, null=True)
    cpac_approval = models.FileField(upload_to='billing_docs/', blank=True, null=True)
    registration_copy = models.FileField(upload_to='billing_docs/', blank=True, null=True)
    agreement_copy = models.FileField(upload_to='billing_docs/', blank=True, null=True)
    status = models.CharField(max_length=20, choices=BILLING_STATUS, default='PENDING_MC')
    mc_comments = models.TextField(blank=True)
    gm_comments = models.TextField(blank=True)
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='billings_submitted'
    )
    approved_by_mc = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='billings_approved_mc'
    )
    approved_by_gm = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='billings_approved_gm'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Billing {self.vehicle.cpac_registration_number} - {self.period_month:%Y-%m}"

    def save(self, *args, **kwargs):
        try:
            amount = float(self.contract_amount or 0)
        except (TypeError, ValueError):
            amount = 0
        self.total_amount = amount * int(self.number_of_days or 0)
        super().save(*args, **kwargs)

    class Meta:
        db_table = 'monthly_billing'
        ordering = ['-period_month', 'vehicle__cpac_registration_number']
        unique_together = ('vehicle', 'period_month')


class VehicleAssignment(models.Model):
    """Vehicle & driver assigned by the Vehicle Section after DC approval."""
    request = models.OneToOneField(
        TravelRequest, on_delete=models.CASCADE, related_name='vehicle_assignment'
    )
    vehicle = models.ForeignKey(
        Vehicle, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='assignments'
    )
    vehicle_number = models.CharField(max_length=50)
    vehicle_type = models.CharField(max_length=100, blank=True)
    driver_name = models.CharField(max_length=100)
    driver_contact = models.CharField(max_length=50, blank=True)
    # Linked driver account, if the driver has a login in the system
    driver = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='driver_assignments'
    )
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='vehicle_assignments'
    )
    assigned_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Vehicle {self.vehicle_number} -> Request #{self.request.id}"

    class Meta:
        db_table = 'vehicle_assignment'


class TripLog(models.Model):
    """Logistical record of a trip: start/stop with odometer reading picture."""
    request = models.OneToOneField(
        TravelRequest, on_delete=models.CASCADE, related_name='trip_log'
    )
    started_at = models.DateTimeField(null=True, blank=True)
    start_reading = models.CharField(max_length=50, blank=True)
    start_reading_picture = models.FileField(upload_to='readings/', blank=True, null=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    end_reading = models.CharField(max_length=50, blank=True)
    end_reading_picture = models.FileField(upload_to='readings/', blank=True, null=True)
    # Verification by the travelling employee (readings verified)
    readings_verified = models.BooleanField(default=False)
    readings_verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='trip_readings_verifications'
    )
    readings_verified_at = models.DateTimeField(null=True, blank=True)
    readings_verification_remarks = models.TextField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Trip for Request #{self.request.id}"

    class Meta:
        db_table = 'trip_log'


MAINTENANCE_TYPES = [
    ('Oil', 'Oil'),
    ('Oil Filter', 'Oil Filter'),
    ('Air Filter', 'Air Filter'),
]


class MaintenanceRecord(models.Model):
    """Maintenance record attached to a trip, like fueling.
    Requires a maintenance type, the current odometer reading with a photo
    of the odometer, and the maintenance bill (all mandatory).
    """
    trip = models.ForeignKey(TripLog, on_delete=models.CASCADE, related_name='maintenances')
    maintenance_type = models.CharField(max_length=30, choices=MAINTENANCE_TYPES)
    current_reading = models.CharField(max_length=50)
    odometer_picture = models.FileField(upload_to='maintenance_odometer/')
    bill = models.FileField(upload_to='maintenance_bills/')
    recorded_at = models.DateTimeField(auto_now_add=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='maintenance_records'
    )
    # Verification by the travelling employee
    verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='maintenance_verifications'
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Maintenance ({self.maintenance_type}) for Request #{self.trip.request_id}"

    class Meta:
        db_table = 'maintenance_record'
        ordering = ['-recorded_at']


class FuelingRecord(models.Model):
    """Fuel fill-up record compiled by Finance for travel allowance disbursement."""
    trip = models.ForeignKey(TripLog, on_delete=models.CASCADE, related_name='fuelings')
    before_reading = models.CharField(max_length=50)
    after_reading = models.CharField(max_length=50)
    liters = models.DecimalField(max_digits=10, decimal_places=2)
    price_pkr = models.DecimalField(max_digits=12, decimal_places=2)
    receipt = models.FileField(upload_to='fuel_receipts/')
    recorded_at = models.DateTimeField(auto_now_add=True)
    recorded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='fueling_records'
    )
    # Verification by the travelling employee
    verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='fueling_verifications'
    )
    verified_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Fueling for Request #{self.trip.request.id} - {self.liters}L @ PKR {self.price_pkr}"

    class Meta:
        db_table = 'fueling_record'
        ordering = ['-recorded_at']
