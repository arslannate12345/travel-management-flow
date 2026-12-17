from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from accounts import views as accounts_views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/auth/', include('accounts.urls')),
    path('api/travel/', include('travel.urls')),
    path('api/config/', include('config.urls')),
    path('api/users/', accounts_views.UserListView.as_view()),
]

# In production, nginx should serve /media/ and /static/ directly.
# This fallback keeps them working behind gunicorn/nginx-proxy setups too.
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
