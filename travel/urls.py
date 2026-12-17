from django.urls import path
from rest_framework.urlpatterns import format_suffix_patterns
from . import views
from .views_pdf import TravelRequestPDFView

# NOTE: 'vehicles/<int:pk>/' must not shadow 'vehicles/options/' or
# 'vehicles/available/' — the static paths are listed first above.

urlpatterns = [
    path('', views.TravelRequestListCreateView.as_view(), name='travel-list-create'),
    path('<int:pk>/', views.TravelRequestRetrieveUpdateDestroyView.as_view(), name='travel-detail'),
    path('<int:pk>/submit/', views.SubmitTravelRequestView.as_view(), name='travel-submit'),
    path('<int:pk>/approve/', views.ApproveRejectView.as_view(), name='travel-approve'),
    path('my-approvals/', views.MyApprovalsView.as_view(), name='my-approvals'),
    path('my-documents/', views.MyDocumentsView.as_view(), name='my-documents'),
    path('vehicle-queue/', views.VehicleQueueView.as_view(), name='vehicle-queue'),
    path('vehicles/options/', views.VehicleOptionsView.as_view(), name='vehicle-options'),
    path('vehicles/import/template/', views.VehicleImportTemplateView.as_view(), name='vehicle-import-template'),
    path('vehicles/import/', views.VehicleImportView.as_view(), name='vehicle-import'),
    path('vehicles/available/', views.AvailableVehiclesView.as_view(), name='vehicle-available'),
    path('vehicles/', views.VehicleListCreateView.as_view(), name='vehicle-list-create'),
    path('vehicles/<int:pk>/', views.VehicleDetailView.as_view(), name='vehicle-detail'),
    path('billing/monthly/', views.MonthlyBillingListCreateView.as_view(), name='billing-monthly'),
    path('billing/monthly/<int:pk>/approve/', views.MonthlyBillingApproveView.as_view(), name='billing-approve'),
    path('billing/pending/', views.MonthlyBillingPendingView.as_view(), name='billing-pending'),
    path('fleet/', views.VehicleFleetView.as_view(), name='vehicle-fleet'),
    path('fleet/<int:pk>/transfer/', views.VehicleTransferView.as_view(), name='vehicle-transfer'),
    path('<int:pk>/assign-vehicle/', views.VehicleAssignView.as_view(), name='vehicle-assign'),
    path('dashboard/stats/', views.DashboardStatsView.as_view(), name='dashboard-stats'),
    path('<int:pk>/pdf/', TravelRequestPDFView.as_view(), name='travel-pdf'),
    path('<int:pk>/start-trip/', views.StartTripView.as_view(), name='start-trip'),
    path('<int:pk>/end-trip/', views.EndTripView.as_view(), name='end-trip'),
    path('<int:pk>/fueling/', views.FuelingView.as_view(), name='fueling'),
    path('<int:pk>/maintenance/', views.MaintenanceView.as_view(), name='maintenance'),
    path('maintenance-records/', views.MaintenanceRecordsView.as_view(), name='maintenance-records'),
    path('vehicle-scan/<str:qr_uid>/', views.VehicleScanView.as_view(), name='vehicle-scan'),
    path('my-trips/', views.MyTripsView.as_view(), name='my-trips'),
    path('driver-trips/', views.DriverTripsView.as_view(), name='driver-trips'),
    path('<int:pk>/verify-trip/', views.VerifyTripView.as_view(), name='verify-trip'),
    path('fueling/<int:pk>/verify/', views.VerifyFuelingView.as_view(), name='verify-fueling'),
    path('maintenance/<int:pk>/verify/', views.VerifyMaintenanceView.as_view(), name='verify-maintenance'),
    path('fuel-records/', views.FuelRecordsView.as_view(), name='fuel-records'),
    path('reports/gm/', views.GMReportsView.as_view(), name='gm-reports'),
    path('reports/vehicles/', views.VehicleStatsView.as_view(), name='vehicle-stats'),
]

urlpatterns = format_suffix_patterns(urlpatterns)
