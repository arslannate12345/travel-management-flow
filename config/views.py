from rest_framework import generics, permissions
from .models import (
    Company, TravelPurpose, TravelDestination, TravelMode, AccommodationType
)
from .serializers import (
    CompanySerializer, TravelPurposeSerializer, TravelDestinationSerializer,
    TravelModeSerializer, AccommodationTypeSerializer
)


class CompanyListView(generics.ListCreateAPIView):
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Company.objects.filter(is_active=True)


class CompanyDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CompanySerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Company.objects.all()


class TravelPurposeListView(generics.ListCreateAPIView):
    serializer_class = TravelPurposeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TravelPurpose.objects.filter(is_active=True)


class TravelPurposeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TravelPurposeSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = TravelPurpose.objects.all()


class TravelDestinationListView(generics.ListCreateAPIView):
    serializer_class = TravelDestinationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TravelDestination.objects.filter(is_active=True)


class TravelDestinationDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TravelDestinationSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = TravelDestination.objects.all()


class TravelModeListView(generics.ListCreateAPIView):
    serializer_class = TravelModeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TravelMode.objects.filter(is_active=True)


class TravelModeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = TravelModeSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = TravelMode.objects.all()


class AccommodationTypeListView(generics.ListCreateAPIView):
    serializer_class = AccommodationTypeSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return AccommodationType.objects.filter(is_active=True)


class AccommodationTypeDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AccommodationTypeSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = AccommodationType.objects.all()
