from .models import Annonce, Favorite
from .serializers import UserSerializer, AnnonceSerializer, FavoriteSerializer

from django.shortcuts import redirect, get_object_or_404
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.contrib.auth import get_user_model
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.decorators import login_required
from django.contrib.auth import get_user_model

from rest_framework import generics, viewsets, permissions, status
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

import json

from allauth.socialaccount.models import SocialToken, SocialAccount



User = get_user_model()


class AnnonceViewSet(viewsets.ModelViewSet):
    queryset = Annonce.objects.all()
    serializer_class = AnnonceSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        queryset = Annonce.objects.all()

        ville = self.request.query_params.get("ville")
        prix_min = self.request.query_params.get("prix_min")
        prix_max = self.request.query_params.get("prix_max")
        surface_min = self.request.query_params.get("surface_min")
        surface_max = self.request.query_params.get("surface_max")
        pieces = self.request.query_params.get("pieces")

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


class UserDetailView(generics.RetrieveUpdateAPIView):
    """
    GET /api/user/ -> infos user connecté (email/username)
    PATCH /api/user/ -> update username (et email si tu l'autorises)
    """
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        user = self.request.user
        print(f"[DEBUG] UserDetailView - User connecté: {user.username} (ID: {user.id})")
        print(f"[DEBUG] Headers Auth: {self.request.headers.get('Authorization')}")
        print(f"[DEBUG] Session: {self.request.session}")
        return user

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        print(f"[DEBUG] Retrieving user: {instance.username} (ID: {instance.id})")
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        print(f"[DEBUG] Updating user: {instance.username} (ID: {instance.id})")
        print(f"[DEBUG] Data received: {request.data}")
        
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        print(f"[DEBUG] User after update: {instance.username} (ID: {instance.id})")
        return Response(serializer.data)


class FavoritesListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        favs = Favorite.objects.filter(user=request.user).select_related("annonce")
        serializer = FavoriteSerializer(favs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class FavoriteToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, annonce_id):
        annonce = get_object_or_404(Annonce, id=annonce_id)
        fav, created = Favorite.objects.get_or_create(user=request.user, annonce=annonce)
        if created:
            return Response({"detail": "added"}, status=status.HTTP_201_CREATED)
        return Response({"detail": "already_exists"}, status=status.HTTP_200_OK)

    def delete(self, request, annonce_id):
        fav = Favorite.objects.filter(user=request.user, annonce_id=annonce_id).first()
        if not fav:
            return Response({"detail": "not_found"}, status=status.HTTP_404_NOT_FOUND)
        fav.delete()
        return Response({"detail": "removed"}, status=status.HTTP_204_NO_CONTENT)


@login_required
def google_login_callback(request):
    user = request.user

    social_account = SocialAccount.objects.filter(user=user).first()
    if not social_account:
        return redirect("http://localhost:5173/login/callback/?error=NoSocialAccount")

    token = SocialToken.objects.filter(account=social_account, account__provider="google").first()
    if token:
        refresh = RefreshToken.for_user(user)
        access_token = str(refresh.access_token)
        return redirect(f"http://localhost:5173/login/callback/?access_token={access_token}")

    return redirect("http://localhost:5173/login/callback/?error=NoGoogleToken")


@csrf_exempt
def validate_google_token(request):
    if request.method != "POST":
        return JsonResponse({"detail": "Method not allowed."}, status=405)

    try:
        data = json.loads(request.body)
        google_access_token = data.get("access_token")
        if not google_access_token:
            return JsonResponse({"detail": "Access Token is missing."}, status=400)

        # Ici tu pourrais vérifier réellement le token Google
        return JsonResponse({"valid": True})
    except json.JSONDecodeError:
        return JsonResponse({"detail": "Invalid JSON."}, status=400)
