from django.contrib import admin
from .models import TravelRequest, ApprovalStep


@admin.register(TravelRequest)
class TravelRequestAdmin(admin.ModelAdmin):
    list_display = ('id', 'employee', 'status', 'duration_from', 'duration_to', 'days', 'created_at')
    list_filter = ('status', 'employee__role', 'mode_of_travel')
    search_fields = ('employee__username', 'employee__employee_code', 'purpose')
    readonly_fields = ('days', 'created_at', 'updated_at')


@admin.register(ApprovalStep)
class ApprovalStepAdmin(admin.ModelAdmin):
    list_display = ('request', 'role', 'approver', 'status', 'created_at')
    list_filter = ('role', 'status')
    search_fields = ('request__id', 'approver__username')
