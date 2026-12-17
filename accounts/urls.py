from django.urls import path
from rest_framework.urlpatterns import format_suffix_patterns
from . import views

urlpatterns = [
    path('login/', views.LoginView.as_view(), name='login'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
    path('users/', views.UserListView.as_view(), name='user-list'),
    path('users/me/', views.UserDetailView.as_view(), name='user-detail'),
    path('users/me/profile/', views.UserProfileView.as_view(), name='user-profile'),
    path('users/me/change-password/', views.ChangePasswordView.as_view(), name='change-password'),
    path('users/<int:pk>/', views.UserManageDetailView.as_view(), name='user-manage-detail'),
]

urlpatterns = format_suffix_patterns(urlpatterns)
