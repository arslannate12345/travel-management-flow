import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()
from config.models import TravelDestination
print([d.name for d in TravelDestination.objects.all()[:30]])
print('count:', TravelDestination.objects.count())
from travel.models import TravelRequest
print('requests:', TravelRequest.objects.count())
