from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    ROLE_CHOICES = [
        ('EMPLOYEE', 'Employee'),
        ('TEAM_LEAD', 'Team Lead'),
        ('MONITORING_CONTROL', 'Monitoring & Control'),
        ('CONSTRUCTION_MANAGER', 'DC'),
        ('GM', 'GM'),
        ('FINANCE', 'Finance'),
        ('VEHICLE_SECTION', 'Vehicle Section'),
        ('DRIVER', 'Driver'),
        ('ADMIN', 'Admin'),
    ]

    role = models.CharField(max_length=30, choices=ROLE_CHOICES, default='EMPLOYEE')
    designation = models.CharField(max_length=100, blank=True)
    grade = models.CharField(max_length=50, blank=True)
    employee_code = models.CharField(max_length=50, unique=True, blank=True)
    company_name = models.CharField(max_length=100, blank=True)
    section = models.CharField(max_length=100, blank=True)
    avatar = models.URLField(blank=True, null=True)

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

    @property
    def full_name(self):
        if self.first_name or self.last_name:
            return f"{self.first_name} {self.last_name}".strip()
        return self.username

    class Meta:
        db_table = 'auth_user'
