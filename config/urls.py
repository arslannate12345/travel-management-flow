from django.urls import path
from rest_framework.urlpatterns import format_suffix_patterns
from . import views

urlpatterns = [
    path('companies/', views.CompanyListView.as_view(), name='company-list'),
    path('companies/<int:pk>/', views.CompanyDetailView.as_view(), name='company-detail'),
    path('purposes/', views.TravelPurposeListView.as_view(), name='purpose-list'),
    path('purposes/<int:pk>/', views.TravelPurposeDetailView.as_view(), name='purpose-detail'),
    path('destinations/', views.TravelDestinationListView.as_view(), name='destination-list'),
    path('destinations/<int:pk>/', views.TravelDestinationDetailView.as_view(), name='destination-detail'),
    path('modes/', views.TravelModeListView.as_view(), name='mode-list'),
    path('modes/<int:pk>/', views.TravelModeDetailView.as_view(), name='mode-detail'),
    path('accommodations/', views.AccommodationTypeListView.as_view(), name='accommodation-list'),
    path('accommodations/<int:pk>/', views.AccommodationTypeDetailView.as_view(), name='accommodation-detail'),
]

urlpatterns = format_suffix_patterns(urlpatterns)
