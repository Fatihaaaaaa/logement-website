from django.shortcuts import redirect
from django.contrib.auth.models import User
from rest_framework import generics, viewsets, status
from .serializers import UserSerializer, AnnonceSerializer
from rest_framework.permissions import IsAuthenticated, IsAdminUser, AllowAny
from allauth.socialaccount.models import SocialToken, SocialAccount
from django.contrib.auth.decorators import login_required
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from django.http import JsonResponse
from rest_framework.response import Response
from django.views.decorators.csrf import csrf_exempt
import json
from .models import *
from rest_framework import viewsets, permissions

User = get_user_model()

class AnnonceViewSet(viewsets.ModelViewSet):
    queryset = Annonce.objects.all()
    serializer_class = AnnonceSerializer
    permission_classes = [permissions.AllowAny]
    
    def get_queryset(self):
        queryset = Annonce.objects.all()
        
        # Filtres optionnels
        ville = self.request.query_params.get('ville', None)
        prix_min = self.request.query_params.get('prix_min', None)
        prix_max = self.request.query_params.get('prix_max', None)
        surface_min = self.request.query_params.get('surface_min', None)
        surface_max = self.request.query_params.get('surface_max', None)
        pieces = self.request.query_params.get('pieces', None)
        
        if ville:
            queryset = queryset.filter(ville__icontains=ville)
        if prix_min:
            queryset = queryset.filter(prix__gte=int(prix_min))
        if prix_max:
            queryset = queryset.filter(prix__lte=int(prix_max))
        if surface_min:
            queryset = queryset.filter(surface__gte=int(surface_min))
        if surface_max:
            queryset = queryset.filter(surface__lte=int(surface_max))
        if pieces:
            queryset = queryset.filter(pieces=int(pieces))
            
        return queryset

class UserCreate(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [AllowAny]

# Dans views.py - MODIFIEZ UserDetailView
class UserDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        user = self.request.user
        print(f"🔍 [DEBUG] UserDetailView - User connecté: {user.username} (ID: {user.id})")
        print(f"🔍 [DEBUG] Headers Auth: {self.request.headers.get('Authorization')}")
        print(f"🔍 [DEBUG] Session: {self.request.session}")
        return user

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        print(f"🔍 [DEBUG] Retrieving user: {instance.username} (ID: {instance.id})")
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        print(f"🔍 [DEBUG] Updating user: {instance.username} (ID: {instance.id})")
        print(f"🔍 [DEBUG] Data received: {request.data}")
        
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        print(f"🔍 [DEBUG] User after update: {instance.username} (ID: {instance.id})")
        return Response(serializer.data)

@login_required
def google_login_callback(request):
    user = request.user

    social_accounts = SocialAccount.objects.filter(user=user)
    print("Social Account for user:", social_accounts)

    social_account = social_accounts.first()

    if not social_account:
        print("No social account for user:", user)
        return redirect('http://localhost:5173/login/callback/?error=NoSocialAccount')
    
    token = SocialToken.objects.filter(account=social_account, account__provider='google').first()

    if token:
        print('Google token found:', token.token)
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        return redirect(f'http://localhost:5173/login/callback/?access_token={access_token}')
    else:
        print('No Google token found for user', user)
        return redirect(f'http://localhost:5173/login/callback/?error=NoGoogleToken')

@csrf_exempt
def validate_google_token(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            google_access_token = data.get('access_token')
            print(google_access_token)

            if not google_access_token:
                return JsonResponse({'detail': 'Access Token is missing.'}, status=400)
            return JsonResponse({'valid': True})
        except json.JSONDecodeError:
            return JsonResponse({'detail': 'Invalid JSON.'}, status=400)
    return JsonResponse({'detail': 'Method not allowed.'}, status=405)