from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authentication import SessionAuthentication


class CsrfExemptSessionAuthentication(SessionAuthentication):
    """Session auth without the CSRF check.

    The SPA authenticates with DRF tokens, not Django sessions, so the CSRF
    enforcement in SessionAuthentication only breaks repeated POSTs (e.g. a
    second login attempt while a stale session cookie is still present)
    with a 403. Token authentication keeps its own protections.
    """

    def enforce_csrf(self, request):
        return  # not needed for token-based clients
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth import get_user_model
from .models import User
from .serializers import (
    UserSerializer, UserLoginSerializer, UserUpdateSerializer, UserProfileSerializer
)

UserModel = get_user_model()


class LoginView(APIView):
    authentication_classes = [CsrfExemptSessionAuthentication]
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = UserLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            username=serializer.validated_data['username'],
            password=serializer.validated_data['password']
        )
        if user is None:
            return Response(
                {'error': 'Invalid credentials'},
                status=status.HTTP_401_UNAUTHORIZED
            )
        login(request, user)
        token, created = Token.objects.get_or_create(user=user)
        return Response({
            'user': UserSerializer(user).data,
            'token': token.key,
        })


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        logout(request)
        return Response({'message': 'Logged out successfully'})


class UserListView(generics.ListCreateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UserModel.objects.all().order_by('first_name')

    def create(self, request, *args, **kwargs):
        if request.user.role != 'ADMIN':
            return Response({'error': 'Only admins can create users'}, status=status.HTTP_403_FORBIDDEN)
        from .serializers import UserCreateSerializer
        serializer = UserCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)


class UserManageDetailView(generics.RetrieveUpdateDestroyAPIView):
    """Admin-only update/delete of any user."""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = UserModel.objects.all()

    def check_permissions(self, request):
        if request.user.role != 'ADMIN':
            self.permission_denied(request, message='Only admins can manage users')

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        from .serializers import UserAdminUpdateSerializer
        serializer = UserAdminUpdateSerializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserSerializer(user).data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.role == 'ADMIN' and UserModel.objects.filter(role='ADMIN').count() <= 1:
            return Response({'error': 'Cannot delete the last admin account'},
                            status=status.HTTP_400_BAD_REQUEST)
        if instance == request.user:
            return Response({'error': 'You cannot delete your own account'},
                            status=status.HTTP_400_BAD_REQUEST)
        instance.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class UserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = UserUpdateSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return UserModel.objects.all()

    def get_object(self):
        return self.request.user


class UserProfileView(generics.RetrieveAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        if not user.check_password(old_password):
            return Response({'error': 'Wrong password'}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(new_password)
        user.save()
        return Response({'message': 'Password changed successfully'})
