from rest_framework import serializers
from .models import (TravelRequest, ApprovalStep, VehicleAssignment, TripLog,
                     FuelingRecord, MaintenanceRecord, Vehicle, MonthlyBilling,
                     VEHICLE_MAKES, VEHICLE_MODEL_YEARS, VEHICLE_ASSIGN_TO,
                     MAINTENANCE_TYPES)


class VehicleSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True)
    display_name = serializers.CharField(read_only=True)
    qr_url = serializers.SerializerMethodField()

    class Meta:
        model = Vehicle
        fields = ['id', 'cpac_make', 'actual_make', 'cpac_model_year', 'actual_model_year',
                  'cpac_registration_number', 'actual_registration_number', 'assigned_to',
                  'driver_name', 'driver_license_number', 'driver_cnic', 'driver_mobile',
                  'renter_name', 'renter_cnic', 'renter_mobile', 'renter_ntn',
                  'contract_amount', 'registration_copy', 'rental_agreement', 'cpac_approval',
                  'qr_code', 'qr_uid', 'qr_url',
                  'is_active', 'available', 'created_by_name', 'display_name',
                  'created_at', 'updated_at']
        extra_kwargs = {'qr_code': {'read_only': True}, 'qr_uid': {'read_only': True}}
        read_only_fields = ['id', 'created_by', 'available',
                            'created_at', 'updated_at']

    def get_qr_url(self, obj):
        if obj.qr_code and obj.qr_uid:
            return f"/api/vehicle-scan/{obj.qr_uid}/"
        return ''

    def validate_cpac_registration_number(self, value):
        return value.strip()

    # All three vehicle attachments are mandatory, both on create and on
    # update (when the vehicle does not already have the document stored).
    REQUIRED_ATTACHMENTS = ['registration_copy', 'rental_agreement', 'cpac_approval']
    ATTACHMENT_LABELS = {
        'registration_copy': 'Registration Copy (PDF)',
        'rental_agreement': 'Rental Agreement (PDF)',
        'cpac_approval': 'CPAC Approval Copy (PDF)',
    }

    def _check_attachments(self, data):
        """All three attachments are mandatory unless the vehicle already has
        the document stored (partial updates keep existing files)."""
        missing = {}
        for field in self.REQUIRED_ATTACHMENTS:
            if data.get(field):
                continue
            if self.instance and getattr(self.instance, field):
                continue  # already stored on the vehicle
            missing[field] = f'{self.ATTACHMENT_LABELS[field]} is required.'
        if missing:
            raise serializers.ValidationError(missing)

    def validate(self, data):
        self._check_attachments(data)
        for field in ('driver_cnic', 'renter_cnic'):
            v = data.get(field)
            if v and (not v.isdigit() or len(v) != 13):
                raise serializers.ValidationError({field: 'CNIC must be exactly 13 digits.'})
        for field in ('driver_mobile', 'renter_mobile'):
            v = data.get(field)
            if v and (not v.isdigit() or len(v) != 11):
                raise serializers.ValidationError({field: 'Mobile number must be exactly 11 digits.'})
        amount = data.get('contract_amount')
        if amount is not None:
            try:
                float(amount)
            except (TypeError, ValueError):
                raise serializers.ValidationError({'contract_amount': 'Contract Amount must be a numeric value.'})
        return data


class MonthlyBillingSerializer(serializers.ModelSerializer):
    vehicle_reg_number = serializers.CharField(source='vehicle.cpac_registration_number', read_only=True)
    vehicle_display_name = serializers.CharField(source='vehicle.display_name', read_only=True)
    assigned_to = serializers.CharField(source='vehicle.assigned_to', read_only=True)
    submitted_by_name = serializers.CharField(source='submitted_by.full_name', read_only=True)
    approved_by_mc_name = serializers.CharField(source='approved_by_mc.full_name', read_only=True)
    approved_by_gm_name = serializers.CharField(source='approved_by_gm.full_name', read_only=True)

    class Meta:
        model = MonthlyBilling
        fields = ['id', 'vehicle', 'vehicle_reg_number', 'vehicle_display_name', 'assigned_to',
                  'period_month', 'contract_amount', 'number_of_days', 'total_amount',
                  'invoice', 'cpac_approval', 'registration_copy', 'agreement_copy',
                  'status', 'mc_comments', 'gm_comments',
                  'submitted_by_name', 'approved_by_mc_name', 'approved_by_gm_name',
                  'created_at', 'updated_at']
        read_only_fields = ['id', 'total_amount', 'status', 'mc_comments', 'gm_comments',
                            'submitted_by', 'approved_by_mc', 'approved_by_gm',
                            'created_at', 'updated_at']

    def validate(self, data):
        days = data.get('number_of_days')
        if days is not None and days < 0:
            raise serializers.ValidationError({'number_of_days': 'Number of Days cannot be negative.'})
        return data


VEHICLE_OPTIONS = {
    'makes': [c[0] for c in VEHICLE_MAKES],
    'model_years': [c[0] for c in VEHICLE_MODEL_YEARS],
    'assigned_to': [c[0] for c in VEHICLE_ASSIGN_TO],
}


class ApprovalStepSerializer(serializers.ModelSerializer):
    class Meta:
        model = ApprovalStep
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']


class MaintenanceRecordSerializer(serializers.ModelSerializer):
    verified_by_name = serializers.CharField(source='verified_by.full_name', read_only=True)

    class Meta:
        model = MaintenanceRecord
        fields = ['id', 'maintenance_type', 'current_reading', 'odometer_picture',
                  'bill', 'recorded_at', 'recorded_by',
                  'verified', 'verified_by', 'verified_by_name', 'verified_at']
        read_only_fields = ['id', 'recorded_at', 'recorded_by',
                            'verified', 'verified_by', 'verified_at']


class FuelingRecordSerializer(serializers.ModelSerializer):
    verified_by_name = serializers.CharField(source='verified_by.full_name', read_only=True)

    class Meta:
        model = FuelingRecord
        fields = ['id', 'before_reading', 'after_reading', 'liters', 'price_pkr',
                  'receipt', 'recorded_at', 'recorded_by',
                  'verified', 'verified_by', 'verified_by_name', 'verified_at']
        read_only_fields = ['id', 'recorded_at', 'recorded_by',
                            'verified', 'verified_by', 'verified_at']


class TripLogSerializer(serializers.ModelSerializer):
    fuelings = FuelingRecordSerializer(many=True, read_only=True)
    readings_verified_by_name = serializers.CharField(source='readings_verified_by.full_name', read_only=True)

    class Meta:
        model = TripLog
        fields = '__all__'
        read_only_fields = ['id', 'request', 'updated_at', 'fuelings']


class VehicleAssignmentSerializer(serializers.ModelSerializer):
    assigned_by_name = serializers.CharField(source='assigned_by.full_name', read_only=True)

    class Meta:
        model = VehicleAssignment
        fields = ['id', 'vehicle_number', 'vehicle_type', 'driver_name',
                  'driver_contact', 'assigned_by_name', 'assigned_at', 'updated_at']


class TravelRequestSerializer(serializers.ModelSerializer):
    approvals = ApprovalStepSerializer(many=True, read_only=True)
    vehicle_assignment = VehicleAssignmentSerializer(read_only=True)
    trip_log = TripLogSerializer(read_only=True)
    maintenances = MaintenanceRecordSerializer(many=True, read_only=True)
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    employee_code = serializers.CharField(source='employee.employee_code', read_only=True)
    place_site_name = serializers.CharField(source='place_site.name', read_only=True)
    mode_of_travel_name = serializers.CharField(source='mode_of_travel.name', read_only=True)
    accommodation_name = serializers.CharField(source='accommodation.name', read_only=True)

    class Meta:
        model = TravelRequest
        fields = '__all__'
        read_only_fields = ['id', 'days', 'created_at', 'updated_at', 'approvals',
                            'employee_name', 'employee_code']


class TravelRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelRequest
        fields = [
            'id', 'purpose', 'place_site', 'within_city', 'time_from', 'time_to',
            'duration_from', 'duration_to',
            'mode_of_travel', 'accommodation', 'remarks',
        ]
        extra_kwargs = {
            'duration_from': {'required': True},
            'duration_to': {'required': True},
            'purpose': {'required': True},
        }
