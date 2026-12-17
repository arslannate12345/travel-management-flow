from rest_framework import serializers
from .models import (
    Company, TravelPurpose, TravelDestination, TravelMode, AccommodationType
)


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = '__all__'


class TravelPurposeSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelPurpose
        fields = '__all__'


class TravelDestinationSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelDestination
        fields = '__all__'


class TravelModeSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelMode
        fields = '__all__'


class AccommodationTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccommodationType
        fields = '__all__'
