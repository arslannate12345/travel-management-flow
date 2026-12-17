from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db import models
from datetime import timedelta
from django.utils import timezone
from django.db import transaction
from django.conf import settings
from .models import (TravelRequest, ApprovalStep, VehicleAssignment, TripLog,
                     FuelingRecord, MaintenanceRecord, Vehicle, MonthlyBilling,
                     VEHICLE_MAKES, VEHICLE_MODEL_YEARS, VEHICLE_ASSIGN_TO,
                     MAINTENANCE_TYPES)
from .serializers import (
    TravelRequestSerializer, TravelRequestCreateSerializer, ApprovalStepSerializer,
    TripLogSerializer, FuelingRecordSerializer, MaintenanceRecordSerializer,
    VehicleSerializer, MonthlyBillingSerializer,
)


class VehicleOptionsView(APIView):
    """Dropdown options for the Add Vehicle configuration form."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({
            'makes': [c[0] for c in VEHICLE_MAKES],
            'model_years': [c[0] for c in VEHICLE_MODEL_YEARS],
            'assigned_to': [c[0] for c in VEHICLE_ASSIGN_TO],
        })


class VehicleListCreateView(APIView):
    """Admin-only: list and create configured vehicles (Add Vehicle)."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != 'ADMIN':
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        vehicles = Vehicle.objects.all().order_by('-created_at')
        return Response({'vehicles': VehicleSerializer(vehicles, many=True).data})

    def post(self, request):
        if request.user.role != 'ADMIN':
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        data = request.data.copy()
        serializer = VehicleSerializer(data=data)
        if serializer.is_valid():
            vehicle = serializer.save(created_by=request.user)
            return Response({'message': 'Vehicle saved successfully. It is now available to the Vehicle Section for assignment.',
                             'vehicle': VehicleSerializer(vehicle).data},
                            status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VehicleImportTemplateView(APIView):
    """Admin-only: download the Excel template for bulk vehicle import."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != 'ADMIN':
            from django.http import JsonResponse
            return JsonResponse({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        from django.http import HttpResponse
        from .vehicle_import import build_template_bytes
        data = build_template_bytes()
        resp = HttpResponse(
            data,
            content_type=('application/vnd.openxmlformats-officedocument.'
                          'spreadsheetml.sheet'),
        )
        resp['Content-Disposition'] = ('attachment; filename="vehicle_import_template.xlsx"')
        return resp


class VehicleImportView(APIView):
    """Admin-only: bulk-create vehicles from an uploaded Excel (.xlsx) file."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.role != 'ADMIN':
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        file = request.FILES.get('file')
        if not file:
            return Response({'error': 'Please choose an Excel file to upload'},
                            status=status.HTTP_400_BAD_REQUEST)
        if not file.name.lower().endswith(('.xlsx', '.xlsm')):
            return Response({'error': 'Only .xlsx Excel files are supported'},
                            status=status.HTTP_400_BAD_REQUEST)
        from .vehicle_import import import_vehicles
        try:
            created, skipped = import_vehicles(file)
        except Exception as exc:
            return Response({'error': f'Could not read the file: {exc}'},
                            status=status.HTTP_400_BAD_REQUEST)
        return Response({
            'message': f'{created} vehicle(s) imported successfully'
                       + (f', {len(skipped)} row(s) skipped' if skipped else '') + '.',
            'created': created,
            'skipped': skipped,
        })


class VehicleDetailView(APIView):
    """Admin-only: update or delete a configured vehicle."""
    permission_classes = [permissions.IsAuthenticated]

    def _get_vehicle(self, pk):
        try:
            return Vehicle.objects.get(pk=pk)
        except Vehicle.DoesNotExist:
            return None

    def put(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        vehicle = self._get_vehicle(pk)
        if not vehicle:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        serializer = VehicleSerializer(vehicle, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response({'message': 'Vehicle updated successfully',
                             'vehicle': serializer.data})
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, pk):
        if request.user.role != 'ADMIN':
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        vehicle = self._get_vehicle(pk)
        if not vehicle:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        vehicle.delete()
        return Response({'message': 'Vehicle deleted successfully'})


class AvailableVehiclesView(APIView):
    """Vehicle Section: list vehicles configured by the Admin that are
    available for assignment to an approved travel request."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        vehicles = Vehicle.objects.filter(is_active=True, available=True).order_by('cpac_registration_number')
        return Response({'vehicles': VehicleSerializer(vehicles, many=True).data})


class MonthlyBillingListCreateView(APIView):
    """Monthly Billing tab (Vehicle Section + Admin).
    Every vehicle configured by the Admin appears as a row with its fixed
    Contract Amount; the Vehicle Section enters No. of Days and uploads
    Invoice / CPAC Approval / Registration Copy / Agreement Copy documents.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        month_param = request.query_params.get('month')  # e.g. 2026-11
        vehicles = Vehicle.objects.filter(is_active=True)
        billings = MonthlyBilling.objects.select_related('vehicle')
        if month_param:
            try:
                year, mon = month_param.split('-')
                billings = billings.filter(period_month__year=int(year),
                                           period_month__month=int(mon))
            except (ValueError, TypeError):
                return Response({'error': 'month must be in YYYY-MM format'},
                                status=status.HTTP_400_BAD_REQUEST)
        billing_by_vehicle = {b.vehicle_id: b for b in billings}
        rows = []
        for v in vehicles:
            b = billing_by_vehicle.get(v.id)
            rows.append({
                'vehicle': VehicleSerializer(v).data,
                'billing': MonthlyBillingSerializer(b).data if b else None,
            })
        return Response({'rows': rows})

    def post(self, request):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        vehicle_id = request.data.get('vehicle')
        try:
            vehicle = Vehicle.objects.get(pk=vehicle_id, is_active=True)
        except (Vehicle.DoesNotExist, TypeError, ValueError):
            return Response({'error': 'Vehicle not found'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            contract_amount = float(request.data.get('contract_amount') or vehicle.contract_amount or 0)
        except (TypeError, ValueError):
            return Response({'error': 'Contract Amount must be numeric'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            days = int(request.data.get('number_of_days') or 0)
        except (TypeError, ValueError):
            return Response({'error': 'Number of Days must be a numeric value'},
                            status=status.HTTP_400_BAD_REQUEST)
        if days < 0:
            return Response({'error': 'Number of Days cannot be negative'}, status=status.HTTP_400_BAD_REQUEST)
        if days == 0:
            return Response({'error': 'Number of Days is required'}, status=status.HTTP_400_BAD_REQUEST)
        period_month = (request.data.get('period_month') or '').strip()
        if not period_month:
            return Response({'error': 'Billing month is required'}, status=status.HTTP_400_BAD_REQUEST)

        existing = MonthlyBilling.objects.filter(
            vehicle=vehicle,
            period_month__year=period_month[:4],
            period_month__month=period_month[5:7],
        ).first()
        if existing:
            return Response({'error': 'A billing entry already exists for this vehicle and month'},
                            status=status.HTTP_400_BAD_REQUEST)

        billing = MonthlyBilling.objects.create(
            vehicle=vehicle,
            period_month=period_month,
            contract_amount=contract_amount,
            number_of_days=days,
            invoice=request.FILES.get('invoice'),
            cpac_approval=request.FILES.get('cpac_approval'),
            registration_copy=request.FILES.get('registration_copy'),
            agreement_copy=request.FILES.get('agreement_copy'),
            status='PENDING_MC',
            submitted_by=request.user,
        )
        return Response({'message': 'Billing entry saved and sent to Monitoring & Control for approval.',
                         'billing': MonthlyBillingSerializer(billing).data},
                        status=status.HTTP_201_CREATED)


class MonthlyBillingApproveView(APIView):
    """Monitoring & Control and GM approve the monthly billing in sequence."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        user = request.user
        if user.role not in ('MONITORING_CONTROL', 'GM', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        try:
            billing = MonthlyBilling.objects.select_related('vehicle').get(pk=pk)
        except MonthlyBilling.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)

        action = request.data.get('action')  # approve / reject
        comments = (request.data.get('comments') or '').strip()
        if action not in ('approve', 'reject'):
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)

        if user.role == 'MONITORING_CONTROL' or (user.role == 'ADMIN' and billing.status == 'PENDING_MC'):
            if billing.status != 'PENDING_MC':
                return Response({'error': 'This billing is not awaiting Monitoring & Control approval'},
                                status=status.HTTP_400_BAD_REQUEST)
            if action == 'approve':
                billing.status = 'PENDING_GM'
                billing.approved_by_mc = user
                billing.mc_comments = comments
                message = 'Billing approved by Monitoring & Control and forwarded to GM.'
            else:
                billing.status = 'REJECTED'
                billing.mc_comments = comments
                message = 'Billing rejected by Monitoring & Control.'
        else:  # GM (or ADMIN at GM stage)
            if billing.status != 'PENDING_GM':
                return Response({'error': 'This billing is not awaiting GM approval'},
                                status=status.HTTP_400_BAD_REQUEST)
            if action == 'approve':
                billing.status = 'APPROVED'
                billing.approved_by_gm = user
                billing.gm_comments = comments
                message = 'Billing approved by GM and sent to Finance.'
            else:
                billing.status = 'REJECTED'
                billing.gm_comments = comments
                message = 'Billing rejected by GM.'
        billing.save()
        return Response({'message': message, 'billing': MonthlyBillingSerializer(billing).data})


class MonthlyBillingPendingView(APIView):
    """Pending billing entries for Monitoring & Control, GM or Finance."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        role_map = {
            'MONITORING_CONTROL': ['PENDING_MC'],
            'GM': ['PENDING_GM'],
            'FINANCE': ['APPROVED'],
        }
        statuses = role_map.get(user.role)
        if user.role == 'ADMIN':
            statuses = ['PENDING_MC', 'PENDING_GM', 'APPROVED', 'REJECTED']
        if not statuses:
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        billings = MonthlyBilling.objects.select_related('vehicle').filter(status__in=statuses)
        return Response({'billings': MonthlyBillingSerializer(billings, many=True).data})


class VehicleTransferView(APIView):
    """Transfer a vehicle to a different assignment (admin config update)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        try:
            vehicle = Vehicle.objects.get(pk=pk)
        except Vehicle.DoesNotExist:
            return Response({'error': 'Vehicle not found'}, status=status.HTTP_404_NOT_FOUND)
        new_assigned_to = (request.data.get('assigned_to') or '').strip()
        if not new_assigned_to:
            return Response({'error': 'New assignment is required'}, status=status.HTTP_400_BAD_REQUEST)
        old = vehicle.assigned_to or '-'
        vehicle.assigned_to = new_assigned_to
        vehicle.save(update_fields=['assigned_to', 'updated_at'])
        return Response({
            'message': f'Vehicle {vehicle.cpac_registration_number} transferred from "{old}" to "{new_assigned_to}".',
            'vehicle': VehicleSerializer(vehicle).data,
        })


class VehicleFleetView(APIView):
    """Full fleet status for the Vehicle Section: assigned / free / transfer.
    Also returns aggregate stats used by the interactive fleet report.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        vehicles = Vehicle.objects.filter(is_active=True)
        data = VehicleSerializer(vehicles, many=True).data
        by_status = {'assigned': [], 'free': []}
        for v in data:
            (by_status['free'] if v['available'] else by_status['assigned']).append(v)
        by_make = {}
        for v in data:
            by_make[v['cpac_make']] = by_make.get(v['cpac_make'], 0) + 1
        by_assignment = {}
        for v in data:
            k = v['assigned_to'] or 'Unassigned'
            by_assignment[k] = by_assignment.get(k, 0) + 1
        return Response({
            'vehicles': data,
            'summary': {
                'total': len(data),
                'assigned': len(by_status['assigned']),
                'free': len(by_status['free']),
                'by_make': by_make,
                'by_assignment': by_assignment,
            },
        })


class TravelRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = TravelRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return TravelRequestCreateSerializer
        return TravelRequestSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ('ADMIN', 'GM', 'FINANCE'):
            return TravelRequest.objects.all()
        return TravelRequest.objects.filter(employee=user)

    def perform_create(self, serializer):
        employee = self.request.user
        travel_request = serializer.save(
            employee=employee,
            status='DRAFT',
        )

        approval_steps_data = [
            {'request': travel_request, 'role': 'TEAM_LEAD', 'approver': None, 'status': 'PENDING'},
            {'request': travel_request, 'role': 'MONITORING_CONTROL', 'approver': None, 'status': 'PENDING'},
            {'request': travel_request, 'role': 'CONSTRUCTION_MANAGER', 'approver': None, 'status': 'PENDING'},
        ]
        for step_data in approval_steps_data:
            ApprovalStep.objects.create(**step_data)


class TravelRequestRetrieveUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TravelRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role in ('ADMIN', 'GM', 'FINANCE'):
            return TravelRequest.objects.all()
        # Chain members can view requests on which they hold an approval step;
        # employees can only view their own requests.
        return TravelRequest.objects.filter(
            models.Q(employee=user) | models.Q(approvals__role=user.role)
        ).distinct()


class MyDocumentsView(APIView):
    """Returns requests the current user can download the official PDF for:
    - Employee/ADMIN: requests they own (ADMIN: all requests).
    - Chain members: requests approved by the Construction Manager where they hold a step.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role == 'ADMIN':
            qs = TravelRequest.objects.select_related(
                'employee', 'place_site', 'mode_of_travel', 'accommodation')
        elif user.role in ('TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER', 'GM', 'FINANCE'):
            qs = TravelRequest.objects.filter(
                status__in=['APPROVED_BY_CONSTRUCTION', 'COMPLETED'],
            ).select_related('employee', 'place_site', 'mode_of_travel', 'accommodation')
        else:
            qs = TravelRequest.objects.filter(employee=user).select_related(
                'place_site', 'mode_of_travel', 'accommodation')

        results = []
        for req in qs.order_by('-created_at'):
            results.append({
                'request_id': req.id,
                'employee_name': req.employee.full_name,
                'employee_code': req.employee.employee_code,
                'status': req.status,
                'purpose': req.purpose,
                'place_site': req.place_site.name if req.place_site else '',
                'duration_from': str(req.duration_from),
                'duration_to': str(req.duration_to),
                'days': req.days,
                'created_at': req.created_at,
            })
        return Response({'documents': results})


class SubmitTravelRequestView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            travel_request = TravelRequest.objects.get(pk=pk, employee=request.user)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)

        if travel_request.status != 'DRAFT':
            return Response({'error': 'Only draft requests can be submitted'},
                            status=status.HTTP_400_BAD_REQUEST)

        travel_request.status = 'SUBMITTED'
        travel_request.save()

        team_lead = _get_approver_for_role('TEAM_LEAD')
        monitoring = _get_approver_for_role('MONITORING_CONTROL')
        construction = _get_approver_for_role('CONSTRUCTION_MANAGER')

        if team_lead:
            step = travel_request.approvals.get(role='TEAM_LEAD')
            step.approver = team_lead
            step.status = 'PENDING'
            step.save()
        if monitoring:
            step = travel_request.approvals.get(role='MONITORING_CONTROL')
            step.approver = monitoring
            step.status = 'PENDING'
            step.save()
        if construction:
            step = travel_request.approvals.get(role='CONSTRUCTION_MANAGER')
            step.approver = construction
            step.status = 'PENDING'
            step.save()

        return Response({'message': 'Request submitted successfully',
                         'travel_request': TravelRequestSerializer(travel_request).data})


class ApproveRejectView(APIView):
    """Handles approve/reject for a specific approval step.

    The URL pk is the APPROVAL STEP id (as used by the Approvals page),
    but it also gracefully handles a TravelRequest id for backward compatibility.
    Enforces the approval chain: Team Lead -> Monitoring & Control -> Construction Manager.
    """
    permission_classes = [permissions.IsAuthenticated]

    # Order of the approval chain, index 0 first
    CHAIN_ORDER = ['TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER']

    def post(self, request, pk):
        action = request.data.get('action')
        comments = request.data.get('comments', '')

        if action not in ('approve', 'reject'):
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)

        # pk may be an ApprovalStep id; fall back to a TravelRequest id
        try:
            current_step = ApprovalStep.objects.select_related(
                'request', 'approver').get(pk=pk)
            travel_request = current_step.request
        except ApprovalStep.DoesNotExist:
            try:
                travel_request = TravelRequest.objects.get(pk=pk)
            except TravelRequest.DoesNotExist:
                return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
            current_step = travel_request.approvals.filter(
                status='PENDING', role=request.user.role).first()
            if not current_step:
                return Response({'error': 'No pending approval for your role'},
                                status=status.HTTP_400_BAD_REQUEST)

        user = request.user

        # The user must hold the role required by this step
        if current_step.role != user.role:
            return Response({'error': 'No pending approval for your role'},
                            status=status.HTTP_400_BAD_REQUEST)
        # The user must be assigned as the approver of this step (unless approver unset)
        if current_step.approver_id is not None and current_step.approver_id != user.id:
            return Response({'error': 'You are not the approver for this step'},
                            status=status.HTTP_403_FORBIDDEN)

        # Monitoring & Control must record a Chargeable Job Number on approval
        chargeable_job_number = ''
        if current_step.role == 'MONITORING_CONTROL' and action == 'approve':
            chargeable_job_number = (request.data.get('chargeable_job_number') or '').strip()
            if not chargeable_job_number:
                return Response(
                    {'error': 'Chargeable Job Number is required for Monitoring & Control approval'},
                    status=status.HTTP_400_BAD_REQUEST)
            if len(chargeable_job_number) > 100:
                return Response(
                    {'error': 'Chargeable Job Number must be 100 characters or fewer'},
                    status=status.HTTP_400_BAD_REQUEST)
            travel_request.chargeable_job_number = chargeable_job_number

        # Enforce the chain order: every step before this one must already be APPROVED
        step_index = self.CHAIN_ORDER.index(current_step.role)
        earlier_steps = travel_request.approvals.filter(
            role__in=self.CHAIN_ORDER[:step_index])
        if earlier_steps.exclude(status='APPROVED').exists():
            return Response(
                {'error': 'Request must be approved by the previous approvers first'},
                status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            current_step.status = 'APPROVED' if action == 'approve' else 'REJECTED'
            current_step.comments = comments
            current_step.save()

            if chargeable_job_number:
                travel_request.save(update_fields=['chargeable_job_number'])

            if action == 'reject':
                travel_request.status = 'REJECTED'
                travel_request.rejection_reason = comments
                travel_request.save()
                message = 'Request rejected successfully.'
                forwarded_to = None
            else:
                next_step = travel_request.approvals.filter(
                    role__in=self.CHAIN_ORDER[step_index + 1:],
                    status='PENDING'
                ).order_by('id').first()
                if next_step is None:
                    travel_request.status = 'COMPLETED'
                    travel_request.save()
                    message = 'Request fully approved! Final approval recorded.'
                    forwarded_to = None
                else:
                    role_status = {
                        'TEAM_LEAD': 'APPROVED_BY_TEAM_LEAD',
                        'MONITORING_CONTROL': 'APPROVED_BY_MONITORING',
                        'CONSTRUCTION_MANAGER': 'APPROVED_BY_CONSTRUCTION',
                    }
                    travel_request.status = role_status[current_step.role]
                    travel_request.save()
                    role_map = {
                        'MONITORING_CONTROL': 'Monitoring & Control',
                        'CONSTRUCTION_MANAGER': 'Document Controller',
                    }
                    forwarded_to = role_map.get(next_step.role)
                    if next_step.role == 'MONITORING_CONTROL':
                        message = 'Request approved by Team Lead and forwarded to Monitoring & Control.'
                    elif next_step.role == 'CONSTRUCTION_MANAGER':
                        message = 'Request approved by Monitoring & Control and forwarded to DC for final approval.'
                    else:
                        message = 'Request approved and forwarded.'

        return Response({
            'message': message,
            'status': travel_request.status,
            'forwarded_to': forwarded_to,
            'travel_request': TravelRequestSerializer(travel_request).data,
        })


class MyApprovalsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role == 'TEAM_LEAD':
            role_filter = 'TEAM_LEAD'
        elif user.role == 'MONITORING_CONTROL':
            role_filter = 'MONITORING_CONTROL'
        elif user.role == 'CONSTRUCTION_MANAGER':
            role_filter = 'CONSTRUCTION_MANAGER'
        else:
            return Response({'approvals': []})

        pending_steps = ApprovalStep.objects.filter(
            role=role_filter, approver=user, status='PENDING'
        ).select_related('request__employee', 'request__place_site',
                         'request__mode_of_travel', 'request__accommodation')

        results = []
        for step in pending_steps:
            req = step.request
            results.append({
                'approval_step_id': step.id,
                'request_id': req.id,
                'employee_name': req.employee.full_name,
                'employee_code': req.employee.employee_code,
                'status': req.status,
                'purpose': req.purpose,
                'place_site': req.place_site.name if req.place_site else '',
                'duration_from': str(req.duration_from),
                'duration_to': str(req.duration_to),
                'days': req.days,
                'mode_of_travel': req.mode_of_travel.name if req.mode_of_travel else '',
                'accommodation': req.accommodation.name if req.accommodation else '',
                'remarks': req.remarks,
                'created_at': req.created_at,
            })
        return Response({'approvals': results})


class DashboardStatsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        stats = {}

        if user.role == 'EMPLOYEE':
            stats['my_requests'] = TravelRequest.objects.filter(employee=user).count()
            stats['pending'] = TravelRequest.objects.filter(employee=user, status='SUBMITTED').count()
            stats['approved'] = TravelRequest.objects.filter(employee=user, status='COMPLETED').count()
            stats['rejected'] = TravelRequest.objects.filter(employee=user, status='REJECTED').count()
        elif user.role == 'DRIVER':
            assigned = VehicleAssignment.objects.filter(driver=user)
            stats['assigned_trips'] = assigned.count()
            stats['active_trips'] = TripLog.objects.filter(
                started_at__isnull=False, ended_at__isnull=True,
                request__vehicle_assignment__driver=user).count()
            stats['completed_trips'] = TripLog.objects.filter(
                ended_at__isnull=False, request__vehicle_assignment__driver=user).count()
        elif user.role in ('TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER'):
            role_map = {
                'TEAM_LEAD': 'TEAM_LEAD',
                'MONITORING_CONTROL': 'MONITORING_CONTROL',
                'CONSTRUCTION_MANAGER': 'CONSTRUCTION_MANAGER',
            }
            pending = ApprovalStep.objects.filter(
                role=role_map[user.role], approver=user, status='PENDING'
            ).count()
            stats['pending_approvals'] = pending
            stats['total_requests'] = TravelRequest.objects.filter(
                approvals__role=role_map[user.role]
            ).distinct().count()
        elif user.role == 'VEHICLE_SECTION':
            assigned = VehicleAssignment.objects.count()
            stats['awaiting_assignment'] = TravelRequest.objects.filter(
                status__in=['APPROVED_BY_CONSTRUCTION', 'COMPLETED']
            ).exclude(id__in=VehicleAssignment.objects.values('request_id')).count()
            stats['assigned'] = assigned
            stats['total_vehicles'] = VehicleAssignment.objects.values('vehicle_number').distinct().count()
            stats['active_trips'] = TripLog.objects.filter(started_at__isnull=False, ended_at__isnull=True).count()
            stats['completed_trips'] = TripLog.objects.filter(ended_at__isnull=False).count()
        elif user.role in ('GM', 'FINANCE'):
            stats['total_requests'] = TravelRequest.objects.count()
            stats['pending'] = TravelRequest.objects.filter(
                approvals__status='PENDING').distinct().count()
            stats['approved'] = TravelRequest.objects.filter(status='COMPLETED').count()
            stats['rejected'] = TravelRequest.objects.filter(status='REJECTED').count()
            stats['active_trips'] = TripLog.objects.filter(ended_at__isnull=True).count()
            stats['total_fuel_liters'] = float(sum(FuelingRecord.objects.values_list('liters', flat=True)))
            stats['total_fuel_cost_pkr'] = float(sum(FuelingRecord.objects.values_list('price_pkr', flat=True)))
            if user.role == 'GM':
                stats['total_vehicles'] = VehicleAssignment.objects.values('vehicle_number').distinct().count()
                stats['assigned_vehicles'] = VehicleAssignment.objects.count()
                stats['awaiting_assignment'] = TravelRequest.objects.filter(
                    status__in=['APPROVED_BY_CONSTRUCTION', 'COMPLETED']
                ).exclude(id__in=VehicleAssignment.objects.values('request_id')).count()
        elif user.role == 'ADMIN':
            stats['total_requests'] = TravelRequest.objects.count()
            stats['pending'] = TravelRequest.objects.filter(
                approvals__status='PENDING').distinct().count()
            stats['approved'] = TravelRequest.objects.filter(status='COMPLETED').count()
            stats['rejected'] = TravelRequest.objects.filter(status='REJECTED').count()

        # ---- Trend & activity context for interactive dashboards ----
        trend_qs = TravelRequest.objects.all()
        if user.role == 'EMPLOYEE':
            trend_qs = trend_qs.filter(employee=user)
        elif user.role in ('TEAM_LEAD', 'MONITORING_CONTROL', 'CONSTRUCTION_MANAGER'):
            trend_qs = trend_qs.filter(approvals__role=user.role).distinct()
        monthly = list(
            trend_qs.extra(select={"month": "strftime('%%Y-%%m', created_at)"})
            .order_by('month').values('month').annotate(count=models.Count('id'))
        )
        stats['monthly_trend'] = monthly
        # requests created in the last 6 calendar weeks (weekly buckets)
        week_starts = [timezone.now() - timedelta(weeks=w) for w in range(5, -1, -1)]
        weekly = []
        for i, ws in enumerate(week_starts):
            we = week_starts[i + 1] if i + 1 < len(week_starts) else timezone.now()
            weekly.append(trend_qs.filter(created_at__gte=ws, created_at__lt=we).count())
        stats['weekly_activity'] = weekly

        return Response({'stats': stats})


def _abs_file_url(field):
    """Return an absolute URL for a FileField/ImageField if it has a file."""
    if not field:
        return ''
    url = field.url
    if url.startswith('http'):
        return url
    return request_build_absolute(url)


def request_build_absolute(url):
    # MEDIA_URL may be relative ('/media/...'); leave as relative path so the
    # frontend (same-origin via Vite proxy) resolves it correctly.
    return url


class VehicleStatsView(APIView):
    """Vehicle Section dashboard: fleet utilization, most used vehicles, avg km/trip.

    Also accessible to GM and ADMIN.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role not in ('VEHICLE_SECTION', 'GM', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)

        assignments = VehicleAssignment.objects.select_related('request', 'request__employee')
        total_vehicles = assignments.values('vehicle_number').distinct().count()
        assigned_requests = assignments.count()

        # Trips currently in progress (started but not ended)
        active_trips = TripLog.objects.filter(started_at__isnull=False, ended_at__isnull=True).count()

        awaiting = TravelRequest.objects.filter(
            status__in=['APPROVED_BY_CONSTRUCTION', 'COMPLETED']
        ).exclude(id__in=assignments.values('request_id')).count()

        # Per-vehicle usage, km driven (from trip readings) and fuel spend
        vehicle_stats = []
        km_by_vehicle = {}
        for log in TripLog.objects.select_related('request__vehicle_assignment'):
            va = getattr(log.request, 'vehicle_assignment', None)
            if not va or not log.start_reading:
                continue
            try:
                km = float(log.end_reading) - float(log.start_reading) if log.end_reading else None
            except (TypeError, ValueError):
                km = None
            km_by_vehicle.setdefault(va.vehicle_number, []).append(km)

        for row in assignments.values('vehicle_number').annotate(
            trips=models.Count('id'),
            liters=models.Sum('request__trip_log__fuelings__liters'),
            pkr=models.Sum('request__trip_log__fuelings__price_pkr'),
        ):
            # prefer the most recent vehicle_type seen for this plate
            vtype = assignments.filter(vehicle_number=row['vehicle_number']).exclude(
                vehicle_type='').order_by('-id').values_list('vehicle_type', flat=True).first()
            kms = [k for k in km_by_vehicle.get(row['vehicle_number'], []) if k is not None]
            total_km = sum(kms)
            vehicle_stats.append({
                'vehicle_number': row['vehicle_number'],
                'vehicle_type': vtype or '',
                'trips': row['trips'],
                'total_km': total_km,
                'avg_km_per_trip': round(total_km / len(kms), 1) if kms else None,
                'liters': float(row['liters'] or 0),
                'fuel_pkr': float(row['pkr'] or 0),
                'avg_pkr_per_km': round(float(row['pkr'] or 0) / total_km, 2) if total_km > 0 else None,
            })
        vehicle_stats.sort(key=lambda v: v['trips'], reverse=True)
        most_used = vehicle_stats[:5]

        # Fleet averages
        all_km = [k for ks in km_by_vehicle.values() for k in ks if k is not None]
        fleet_avg_km = round(sum(all_km) / len(all_km), 1) if all_km else None
        total_fuel_pkr = float(sum(FuelingRecord.objects.values_list('price_pkr', flat=True)))
        total_fuel_liters = float(sum(FuelingRecord.objects.values_list('liters', flat=True)))
        total_km_all = sum(all_km)
        fleet_pkr_per_km = round(total_fuel_pkr / total_km_all, 2) if total_km_all > 0 else None
        fleet_liters_per_100km = round(total_fuel_liters / total_km_all * 100, 2) if total_km_all > 0 else None

        # Trips this month
        month_start = timezone.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        trips_this_month = assignments.filter(assigned_at__gte=month_start).count()

        # Driver leaderboard
        driver_stats = list(
            assignments.values('driver_name').annotate(trips=models.Count('id'))
            .order_by('-trips')[:5]
        )

        return Response({
            'kpi': {
                'total_vehicles': total_vehicles,
                'assigned_requests': assigned_requests,
                'awaiting_assignment': awaiting,
                'active_trips': active_trips,
                'trips_this_month': trips_this_month,
                'completed_trips': TripLog.objects.filter(ended_at__isnull=False).count(),
                'fleet_avg_km_per_trip': fleet_avg_km,
                'fleet_pkr_per_km': fleet_pkr_per_km,
                'fleet_liters_per_100km': fleet_liters_per_100km,
                'total_fuel_liters': total_fuel_liters,
                'total_fuel_pkr': total_fuel_pkr,
            },
            'vehicles': vehicle_stats,
            'most_used': most_used,
            'drivers': driver_stats,
        })


def _get_approver_for_role(role):
    from django.contrib.auth import get_user_model
    User = get_user_model()
    try:
        return User.objects.get(role=role, is_active=True)
    except User.DoesNotExist:
        return None


def _trip_driver(request, travel_request):
    """Return the User object of the driver assigned to this trip (None if unset)."""
    va = getattr(travel_request, 'vehicle_assignment', None)
    if not va or not va.driver:
        return None
    return va.driver


def _can_perform_trip_action(user, travel_request):
    """Only the assigned driver (or an ADMIN) may start/end a trip or record
    fueling / maintenance for it."""
    if user.role == 'ADMIN':
        return True
    driver = _trip_driver(user, travel_request)
    return driver is not None and driver.id == user.id


def _match_driver(driver_name, driver_contact=''):
    """Find a DRIVER-role user matching the given name (or mobile)."""
    from django.contrib.auth import get_user_model
    User = get_user_model()
    name = (driver_name or '').strip()
    if not name:
        return None
    driver = User.objects.filter(role='DRIVER', is_active=True, first_name__iexact=name).first()
    if driver:
        return driver
    driver = User.objects.filter(role='DRIVER', is_active=True, username__iexact=name).first()
    if driver:
        return driver
    driver = User.objects.filter(role='DRIVER', is_active=True,
                                 first_name__icontains=name).first()
    if driver:
        return driver
    if driver_contact:
        driver = User.objects.filter(role='DRIVER', is_active=True,
                                     username__iexact=driver_contact).first()
    return driver


def _advance_workflow(travel_request):
    steps = travel_request.approvals.order_by('id')
    if all(s.status == 'APPROVED' for s in steps):
        travel_request.status = 'COMPLETED'
        travel_request.save()


class VehicleQueueView(APIView):
    """List of CM-approved travel requests awaiting vehicle assignment."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        assigned = VehicleAssignment.objects.values_list('request_id', flat=True)
        qs = TravelRequest.objects.filter(
            status__in=['APPROVED_BY_CONSTRUCTION', 'COMPLETED']
        ).exclude(id__in=assigned).select_related(
            'employee', 'place_site', 'mode_of_travel', 'accommodation'
        ).order_by('-updated_at')
        results = [{
            'request_id': req.id,
            'employee_name': req.employee.full_name,
            'employee_code': req.employee.employee_code,
            'purpose': req.purpose,
            'place_site': req.place_site.name if req.place_site else '',
            'duration_from': str(req.duration_from),
            'duration_to': str(req.duration_to),
            'days': req.days,
            'mode_of_travel': req.mode_of_travel.name if req.mode_of_travel else '',
            'chargeable_job_number': req.chargeable_job_number,
            'job_number_assigned': bool(req.chargeable_job_number),
        } for req in qs]
        return Response({'queue': results})


class VehicleAssignView(APIView):
    """Assign a vehicle & driver to a CM-approved travel request."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if request.user.role not in ('VEHICLE_SECTION', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        try:
            travel_request = TravelRequest.objects.get(pk=pk)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if travel_request.status not in ('APPROVED_BY_CONSTRUCTION', 'COMPLETED'):
            return Response(
                {'error': 'Vehicle can only be assigned after Construction Manager approval'},
                status=status.HTTP_400_BAD_REQUEST)
        if hasattr(travel_request, 'vehicle_assignment'):
            return Response({'error': 'Vehicle already assigned for this request'},
                            status=status.HTTP_400_BAD_REQUEST)
        # Job number must be assigned by Monitoring & Control before a vehicle is given
        if not travel_request.chargeable_job_number:
            return Response(
                {'error': 'Chargeable Job Number must be assigned by Monitoring & Control before a vehicle can be provided'},
                status=status.HTTP_400_BAD_REQUEST)

        configured_vehicle = None
        vehicle_id = request.data.get('vehicle_id')
        if vehicle_id:
            try:
                configured_vehicle = Vehicle.objects.get(pk=vehicle_id, is_active=True)
            except Vehicle.DoesNotExist:
                return Response({'error': 'Selected vehicle not found'}, status=status.HTTP_400_BAD_REQUEST)
            if not configured_vehicle.available:
                return Response({'error': 'This vehicle is already assigned'}, status=status.HTTP_400_BAD_REQUEST)

        vehicle_number = (request.data.get('vehicle_number') or '').strip() or (
            configured_vehicle.cpac_registration_number if configured_vehicle else '')
        driver_name = (request.data.get('driver_name') or '').strip() or (
            configured_vehicle.driver_name if configured_vehicle else '')
        if not vehicle_number:
            return Response({'error': 'Vehicle number is required'}, status=status.HTTP_400_BAD_REQUEST)
        if not driver_name:
            return Response({'error': 'Driver name is required'}, status=status.HTTP_400_BAD_REQUEST)

        if configured_vehicle:
            vehicle_type = f"{configured_vehicle.cpac_make} ({configured_vehicle.cpac_model_year})"
            driver_contact = (request.data.get('driver_contact') or '').strip() or configured_vehicle.driver_mobile
        else:
            vehicle_type = (request.data.get('vehicle_type') or '').strip()
            driver_contact = (request.data.get('driver_contact') or '').strip()

        va = VehicleAssignment.objects.create(
            request=travel_request,
            vehicle=configured_vehicle,
            vehicle_number=vehicle_number,
            vehicle_type=vehicle_type,
            driver_name=driver_name,
            driver_contact=driver_contact,
            driver=_match_driver(driver_name, driver_contact),
            assigned_by=request.user,
        )
        if configured_vehicle:
            configured_vehicle.available = False
            new_assigned_to = (request.data.get('assigned_to') or '').strip()
            if new_assigned_to:
                configured_vehicle.assigned_to = new_assigned_to
                configured_vehicle.save(update_fields=['available', 'assigned_to'])
            else:
                configured_vehicle.save(update_fields=['available'])
        return Response({
            'message': 'Vehicle and driver assigned successfully',
            'assignment': {
                'request_id': travel_request.id,
                'vehicle_number': va.vehicle_number,
                'vehicle_type': va.vehicle_type,
                'driver_name': va.driver_name,
                'driver_contact': va.driver_contact,
                'assigned_at': va.assigned_at,
            },
        })


class StartTripView(APIView):
    """The assigned DRIVER starts the trip and uploads the start odometer reading picture."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            travel_request = TravelRequest.objects.select_related('vehicle_assignment').get(pk=pk)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if not _can_perform_trip_action(request.user, travel_request):
            return Response({'error': 'Only the assigned driver can start this trip'},
                            status=status.HTTP_403_FORBIDDEN)
        if not hasattr(travel_request, 'vehicle_assignment'):
            return Response({'error': 'A vehicle must be assigned before starting the trip'},
                            status=status.HTTP_400_BAD_REQUEST)

        reading = (request.data.get('start_reading') or '').strip()
        picture = request.FILES.get('reading_picture')
        if not reading:
            return Response({'error': 'Odometer reading is required'}, status=status.HTTP_400_BAD_REQUEST)
        if not picture:
            return Response({'error': 'Reading picture is required'}, status=status.HTTP_400_BAD_REQUEST)

        log, _ = TripLog.objects.get_or_create(request=travel_request)
        log.started_at = timezone.now()
        log.start_reading = reading
        log.start_reading_picture = picture
        log.save()
        return Response({'message': 'Trip started successfully', 'trip_log': TripLogSerializer(log).data})


class EndTripView(APIView):
    """The assigned DRIVER ends the trip and uploads the end odometer reading picture."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            travel_request = TravelRequest.objects.get(pk=pk)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if not _can_perform_trip_action(request.user, travel_request):
            return Response({'error': 'Only the assigned driver can end this trip'},
                            status=status.HTTP_403_FORBIDDEN)
        log = getattr(travel_request, 'trip_log', None)
        if not log or not log.started_at:
            return Response({'error': 'Trip has not been started yet'}, status=status.HTTP_400_BAD_REQUEST)
        reading = (request.data.get('end_reading') or '').strip()
        picture = request.FILES.get('reading_picture')
        if not reading or not picture:
            return Response({'error': 'End reading and picture are required'},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            if float(reading) < float(log.start_reading or 0):
                return Response({'error': 'End reading cannot be less than the start reading'},
                                status=status.HTTP_400_BAD_REQUEST)
        except (TypeError, ValueError):
            pass
        log.ended_at = timezone.now()
        log.end_reading = reading
        log.end_reading_picture = picture
        log.save()
        travel_request.status = 'COMPLETED'
        travel_request.save()
        return Response({'message': 'Trip ended successfully', 'trip_log': TripLogSerializer(log).data})


class FuelingView(APIView):
    """The assigned DRIVER records a fuel fill-up (before/after reading, liters, PKR price, receipt)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            travel_request = TravelRequest.objects.get(pk=pk)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if not _can_perform_trip_action(request.user, travel_request):
            return Response({'error': 'Only the assigned driver can record fueling'},
                            status=status.HTTP_403_FORBIDDEN)
        log, _ = TripLog.objects.get_or_create(request=travel_request)
        if not log.started_at:
            return Response({'error': 'Start the trip before recording fueling'},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            liters = float(request.data.get('liters') or 0)
            price = float(request.data.get('price_pkr') or 0)
        except (TypeError, ValueError):
            return Response({'error': 'Liters and price must be numbers'}, status=status.HTTP_400_BAD_REQUEST)
        if liters <= 0 or price <= 0:
            return Response({'error': 'Liters and price in PKR are required'}, status=status.HTTP_400_BAD_REQUEST)
        receipt = request.FILES.get('receipt')
        if not receipt:
            return Response({'error': 'Fuel receipt is required'}, status=status.HTTP_400_BAD_REQUEST)
        fuel = FuelingRecord.objects.create(
            trip=log,
            before_reading=(request.data.get('before_reading') or '').strip(),
            after_reading=(request.data.get('after_reading') or '').strip(),
            liters=liters,
            price_pkr=price,
            receipt=receipt,
            recorded_by=request.user,
        )
        return Response({'message': 'Fueling recorded successfully',
                         'fueling': FuelingRecordSerializer(fuel).data})


class MyTripsView(APIView):
    """Vehicle-assigned requests for the current employee where trip actions are available."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        qs = TravelRequest.objects.filter(
            employee=request.user,
            status__in=['APPROVED_BY_CONSTRUCTION', 'COMPLETED'],
        ).filter(vehicle_assignment__isnull=False).select_related(
            'vehicle_assignment', 'place_site', 'trip_log')
        results = []
        for req in qs:
            log = getattr(req, 'trip_log', None)
            results.append({
                'request_id': req.id,
                'purpose': req.purpose[:80],
                'place_site': req.place_site.name if req.place_site else '',
                'duration_from': str(req.duration_from),
                'duration_to': str(req.duration_to),
                'vehicle_number': req.vehicle_assignment.vehicle_number,
                'driver_name': req.vehicle_assignment.driver_name,
                'trip_started': bool(log and log.started_at),
                'trip_ended': bool(log and log.ended_at),
                'start_reading': log.start_reading if log else '',
                'end_reading': log.end_reading if log else '',
                'started_at': log.started_at if log else None,
                'ended_at': log.ended_at if log else None,
                'start_reading_picture': log.start_reading_picture.url if (log and log.start_reading_picture) else '',
                'end_reading_picture': log.end_reading_picture.url if (log and log.end_reading_picture) else '',
                'fuelings': FuelingRecordSerializer(log.fuelings, many=True).data if log else [],
                'maintenances': MaintenanceRecordSerializer(log.maintenances, many=True).data if log else [],
                'readings_verified': bool(log and log.readings_verified),
                'readings_verified_at': log.readings_verified_at if log else None,
            })
        return Response({'trips': results})


class DriverTripsView(APIView):
    """Vehicle-assigned trips for the currently logged-in DRIVER.

    The driver performs the trip actions (start / end / fueling / maintenance)
    from their own login.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('DRIVER', 'ADMIN'):
            return Response({'error': 'Only drivers can access this endpoint'},
                            status=status.HTTP_403_FORBIDDEN)
        va_qs = VehicleAssignment.objects.filter(driver=request.user).select_related(
            'request', 'request__employee', 'request__place_site', 'request__trip_log')
        results = []
        for va in va_qs:
            req = va.request
            log = getattr(req, 'trip_log', None)
            results.append({
                'request_id': req.id,
                'purpose': req.purpose[:80],
                'place_site': req.place_site.name if req.place_site else '',
                'duration_from': str(req.duration_from),
                'duration_to': str(req.duration_to),
                'employee_name': req.employee.full_name,
                'employee_code': req.employee.employee_code,
                'vehicle_number': va.vehicle_number,
                'driver_name': va.driver_name,
                'trip_started': bool(log and log.started_at),
                'trip_ended': bool(log and log.ended_at),
                'start_reading': log.start_reading if log else '',
                'end_reading': log.end_reading if log else '',
                'started_at': log.started_at if log else None,
                'ended_at': log.ended_at if log else None,
                'start_reading_picture': log.start_reading_picture.url if (log and log.start_reading_picture) else '',
                'end_reading_picture': log.end_reading_picture.url if (log and log.end_reading_picture) else '',
                'fuelings': FuelingRecordSerializer(log.fuelings, many=True).data if log else [],
                'maintenances': MaintenanceRecordSerializer(log.maintenances, many=True).data if log else [],
                'readings_verified': bool(log and log.readings_verified),
            })
        return Response({'trips': results})


class VerifyTripView(APIView):
    """The travelling EMPLOYEE verifies the trip readings recorded by the driver.

    Optionally takes remarks.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            travel_request = TravelRequest.objects.get(pk=pk)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if travel_request.employee != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'Only the travelling employee can verify this trip'},
                            status=status.HTTP_403_FORBIDDEN)
        log = getattr(travel_request, 'trip_log', None)
        if not log or not log.started_at:
            return Response({'error': 'The trip has not been started yet, nothing to verify'},
                            status=status.HTTP_400_BAD_REQUEST)
        remarks = (request.data.get('remarks') or '').strip()
        log.readings_verified = True
        log.readings_verified_by = request.user
        log.readings_verified_at = timezone.now()
        log.readings_verification_remarks = remarks
        log.save(update_fields=['readings_verified', 'readings_verified_by',
                                'readings_verified_at', 'readings_verification_remarks'])
        return Response({'message': 'Trip readings verified successfully',
                         'trip_log': TripLogSerializer(log).data})


class VerifyFuelingView(APIView):
    """The travelling EMPLOYEE verifies a fueling record (by id)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            fuel = FuelingRecord.objects.select_related('trip__request').get(pk=pk)
        except FuelingRecord.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        req = fuel.trip.request
        if req.employee != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'Only the travelling employee can verify this fueling record'},
                            status=status.HTTP_403_FORBIDDEN)
        if fuel.verified:
            return Response({'error': 'This fueling record is already verified'},
                            status=status.HTTP_400_BAD_REQUEST)
        fuel.verified = True
        fuel.verified_by = request.user
        fuel.verified_at = timezone.now()
        fuel.save(update_fields=['verified', 'verified_by', 'verified_at'])
        return Response({'message': 'Fueling record verified successfully',
                         'fueling': FuelingRecordSerializer(fuel).data})


class VerifyMaintenanceView(APIView):
    """The travelling EMPLOYEE verifies a maintenance record (by id)."""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            record = MaintenanceRecord.objects.select_related('trip__request').get(pk=pk)
        except MaintenanceRecord.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        req = record.trip.request
        if req.employee != request.user and request.user.role != 'ADMIN':
            return Response({'error': 'Only the travelling employee can verify this maintenance record'},
                            status=status.HTTP_403_FORBIDDEN)
        if record.verified:
            return Response({'error': 'This maintenance record is already verified'},
                            status=status.HTTP_400_BAD_REQUEST)
        record.verified = True
        record.verified_by = request.user
        record.verified_at = timezone.now()
        record.save(update_fields=['verified', 'verified_by', 'verified_at'])
        return Response({'message': 'Maintenance record verified successfully',
                         'maintenance': MaintenanceRecordSerializer(record).data})


class FuelRecordsView(APIView):
    """Finance: all fueling records per trip & vehicle for allowance disbursement."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('FINANCE', 'GM', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        records = FuelingRecord.objects.select_related(
            'trip__request__employee', 'trip__request__vehicle_assignment').order_by('-recorded_at')
        results = []
        for f in records:
            veh = getattr(f.trip.request, 'vehicle_assignment', None)
            results.append({
                'id': f.id,
                'request_id': f.trip.request.id,
                'employee_name': f.trip.request.employee.full_name,
                'employee_code': f.trip.request.employee.employee_code,
                'vehicle_number': veh.vehicle_number if veh else '',
                'driver_name': veh.driver_name if veh else '',
                'duration_from': str(f.trip.request.duration_from),
                'duration_to': str(f.trip.request.duration_to),
                'before_reading': f.before_reading,
                'after_reading': f.after_reading,
                'liters': str(f.liters),
                'price_pkr': str(f.price_pkr),
                'receipt_url': f.receipt.url if f.receipt else '',
                'recorded_at': f.recorded_at,
            })
        totals = {
            'total_liters': float(sum(float(r['liters'] or 0) for r in results)),
            'total_pkr': float(sum(float(r['price_pkr'] or 0) for r in results)),
            'count': len(results),
        }
        return Response({'records': results, 'totals': totals})


from django.contrib.auth import get_user_model
User = get_user_model()


class GMReportsView(APIView):
    """GM: aggregated analytics for the overall dashboard.

    Returns request stats, status breakdown, monthly trend, per-destination
    counts, fuel spend per vehicle and per-employee trip counts.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('GM', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)

        qs = TravelRequest.objects.select_related('employee', 'place_site')
        status_counts = dict(qs.values_list('status').order_by().annotate(c=models.Count('id')))

        monthly = list(
            qs.extra(select={"month": "strftime('%%Y-%%m', created_at)"})
            .order_by('month').values('month').annotate(count=models.Count('id'))
        )
        by_destination = [
            {'name': (r['place_site__name'] or 'Unknown'), 'count': r['c']}
            for r in qs.values('place_site__name').annotate(c=models.Count('id')).order_by('-c')[:8]
        ]
        by_employee = [
            {'name': (r['employee__first_name'] + ' ' + (r['employee__last_name'] or '')).strip(), 'count': r['c']}
            for r in qs.values('employee__first_name', 'employee__last_name')
            .annotate(c=models.Count('id')).order_by('-c')[:10]
        ]

        fuel_by_vehicle = [
            {'vehicle': r['trip__request__vehicle_assignment__vehicle_number'] or 'Unknown',
             'liters': float(r['l'] or 0), 'pkr': float(r['p'] or 0)}
            for r in FuelingRecord.objects.values('trip__request__vehicle_assignment__vehicle_number')
            .annotate(l=models.Sum('liters'), p=models.Sum('price_pkr'))
            .order_by('-p')[:10]
        ]
        fuel_totals = FuelingRecord.objects.aggregate(l=models.Sum('liters'), p=models.Sum('price_pkr'))

        # --- Heatmap: top employees x last 6 months request volume ---
        import datetime as _dt
        months = []
        cur = _dt.date.today().replace(day=1)
        for _ in range(6):
            months.append(cur.strftime('%Y-%m'))
            cur = (_dt.date(cur.year - 1, 12, 1) if cur.month == 1 else _dt.date(cur.year, cur.month - 1, 1))
        months.reverse()
        top_emp_ids = list(qs.values('employee').annotate(c=models.Count('id')).order_by('-c')[:8].values_list('employee', flat=True))
        heat_rows = []
        for u in User.objects.filter(id__in=top_emp_ids):
            vals = []
            for m in months:
                yy, mm = int(m[:4]), int(m[5:7])
                vals.append(qs.filter(employee=u, created_at__year=yy, created_at__month=mm).count())
            heat_rows.append({'row': u.full_name or u.username, 'values': vals})

        # --- Geo bubbles: request count per destination city ---
        geo_points = [
            {'name': r['place_site__name'], 'count': r['c']}
            for r in qs.values('place_site__name').annotate(c=models.Count('id'))
            if r['place_site__name']
        ]

        return Response({
            'status_counts': status_counts,
            'total_requests': qs.count(),
            'approved': status_counts.get('COMPLETED', 0) + status_counts.get('APPROVED_BY_CONSTRUCTION', 0),
            'pending': status_counts.get('SUBMITTED', 0) + status_counts.get('APPROVED_BY_TEAM_LEAD', 0)
                       + status_counts.get('APPROVED_BY_MONITORING', 0),
            'rejected': status_counts.get('REJECTED', 0),
            'monthly_trend': monthly,
            'by_destination': by_destination,
            'by_employee': by_employee,
            'fuel_by_vehicle': fuel_by_vehicle,
            'fuel_totals': {
                'liters': float(fuel_totals['l'] or 0),
                'pkr': float(fuel_totals['p'] or 0),
            },
            'heatmap_months': months,
            'heatmap_rows': heat_rows,
            'geo_points': geo_points,
        })
class MaintenanceView(APIView):
    """Record a vehicle maintenance entry (like fueling).

    Requires: maintenance_type (Oil / Oil Filter / Air Filter),
    current_reading + odometer picture (mandatory), and the maintenance
    bill (mandatory when maintenance is selected).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        try:
            travel_request = TravelRequest.objects.get(pk=pk)
        except TravelRequest.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        if not _can_perform_trip_action(request.user, travel_request):
            return Response({'error': 'Only the assigned driver can record maintenance'},
                            status=status.HTTP_403_FORBIDDEN)
        log, _ = TripLog.objects.get_or_create(request=travel_request)
        if not log.started_at:
            return Response({'error': 'Start the trip before recording maintenance'},
                            status=status.HTTP_400_BAD_REQUEST)

        maintenance_type = (request.data.get('maintenance_type') or '').strip()
        if not maintenance_type:
            return Response({'error': 'Maintenance Type is required'},
                            status=status.HTTP_400_BAD_REQUEST)
        if maintenance_type not in [c[0] for c in MAINTENANCE_TYPES]:
            return Response({'error': 'Invalid Maintenance Type'},
                            status=status.HTTP_400_BAD_REQUEST)

        current_reading = (request.data.get('current_reading') or '').strip()
        if not current_reading:
            return Response({'error': 'Current Reading is required'},
                            status=status.HTTP_400_BAD_REQUEST)

        odometer_picture = request.FILES.get('odometer_picture')
        if not odometer_picture:
            return Response({'error': 'ODO Meter picture is required'},
                            status=status.HTTP_400_BAD_REQUEST)

        bill = request.FILES.get('bill')
        if not bill:
            return Response({'error': 'Maintenance bill is required when maintenance is selected'},
                            status=status.HTTP_400_BAD_REQUEST)

        record = MaintenanceRecord.objects.create(
            trip=log,
            maintenance_type=maintenance_type,
            current_reading=current_reading,
            odometer_picture=odometer_picture,
            bill=bill,
            recorded_by=request.user,
        )
        return Response({'message': 'Maintenance recorded successfully',
                         'maintenance': MaintenanceRecordSerializer(record).data})


class MaintenanceRecordsView(APIView):
    """Finance/GM/Admin: all maintenance records per trip & vehicle."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role not in ('FINANCE', 'GM', 'ADMIN'):
            return Response({'error': 'Not permitted'}, status=status.HTTP_403_FORBIDDEN)
        records = MaintenanceRecord.objects.select_related(
            'trip__request__employee', 'trip__request__vehicle_assignment').order_by('-recorded_at')
        results = []
        for m in records:
            veh = getattr(m.trip.request, 'vehicle_assignment', None)
            results.append({
                'id': m.id,
                'request_id': m.trip.request.id,
                'employee_name': m.trip.request.employee.full_name,
                'employee_code': m.trip.request.employee.employee_code,
                'vehicle_number': veh.vehicle_number if veh else '',
                'driver_name': veh.driver_name if veh else '',
                'duration_from': str(m.trip.request.duration_from),
                'duration_to': str(m.trip.request.duration_to),
                'maintenance_type': m.maintenance_type,
                'current_reading': m.current_reading,
                'odometer_picture': m.odometer_picture.url if m.odometer_picture else '',
                'bill': m.bill.url if m.bill else '',
                'recorded_at': m.recorded_at,
            })
        return Response({'records': results, 'count': len(results)})


class VehicleScanView(APIView):
    """Public QR scan endpoint: scanning a vehicle QR opens this URL and the
    vehicle's full data is populated for the record."""
    permission_classes = [permissions.AllowAny]  # Scanning happens in the field, without login

    def get(self, request, qr_uid):
        try:
            vehicle = Vehicle.objects.get(qr_uid=qr_uid)
        except Vehicle.DoesNotExist:
            return Response({'error': 'Invalid vehicle QR code'},
                            status=status.HTTP_404_NOT_FOUND)
        assignments = VehicleAssignment.objects.filter(
            vehicle=vehicle).order_by('-assigned_at')[:5]
        return Response({
            'vehicle': VehicleSerializer(vehicle).data,
            'qr_url': request.build_absolute_uri(f'/api/vehicle-scan/{qr_uid}/'),
            'recent_assignments': [
                {'request_id': a.request_id, 'driver_name': a.driver_name,
                 'assigned_at': a.assigned_at}
                for a in assignments
            ],
        })
