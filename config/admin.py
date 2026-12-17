from django.contrib import admin
from .models import (
    Company, TravelPurpose, TravelDestination, TravelMode, AccommodationType
)


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active')


@admin.register(TravelPurpose)
class TravelPurposeAdmin(admin.ModelAdmin):
    list_display = ('purpose', 'is_active')


@admin.register(TravelDestination)
class TravelDestinationAdmin(admin.ModelAdmin):
    list_display = ('name', 'location', 'is_active')


@admin.register(TravelMode)
class TravelModeAdmin(admin.ModelAdmin):
    list_display = ('name', 'icon', 'is_active')


@admin.register(AccommodationType)
class AccommodationTypeAdmin(admin.ModelAdmin):
    list_display = ('name', 'is_active')
