from django.urls import path, include
from django.conf import settings
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import (
    AnnonceViewSet,
    UserCreate,
    UserDetailView,
    google_login_callback,
    validate_google_token,
    FavoritesListView,
    FavoriteToggleView,
    AroundPOIView,
    cleanup_test_users,
)

router = DefaultRouter()
router.register(r"annonces", AnnonceViewSet, basename="annonce")

urlpatterns = [
    # Annonces
    path("", include(router.urls)),

    # Auth classique
    path("user/register/", UserCreate.as_view(), name="user-register"),
    path("user/", UserDetailView.as_view(), name="user-detail"),
    path("token/", TokenObtainPairView.as_view(), name="token-obtain-pair"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),

    # Google
    path("google/callback/", google_login_callback, name="google-callback"),
    path("google/validate_token/", validate_google_token, name="validate-google-token"),

    # Favoris
    path("favorites/", FavoritesListView.as_view(), name="favorites-list"),
    path("favorites/<int:annonce_id>/", FavoriteToggleView.as_view(), name="favorite-toggle"),

    # ✅ PMR POI
    path("pois/around/", AroundPOIView.as_view(), name="pois-around"),
]

if settings.DEBUG:
    urlpatterns += [
        path('test/cleanup/', cleanup_test_users, name='cleanup_test_users'),
    ]