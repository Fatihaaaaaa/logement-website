from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    AnnonceViewSet,
    UserCreate,
    UserDetailView,
    google_login_callback,
    validate_google_token,
)
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import AnnonceViewSet, FavoritesListView, FavoriteToggleView

router = DefaultRouter()
router.register(r'annonces', AnnonceViewSet, basename="annonce")

urlpatterns = [
    # URLs liées aux annonces
    path('', include(router.urls)),

    # Authentification classique
    path('user/register/', UserCreate.as_view(), name='user-register'),
    path('user/', UserDetailView.as_view(), name='user-detail'),
    path('token/', TokenObtainPairView.as_view(), name='token-obtain-pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),

    # Authentification Google
    path('google/callback/', google_login_callback, name='google-callback'),
    path('google/validate_token/', validate_google_token, name='validate-google-token'),
    # ✅ Favoris
    path('favorites/', FavoritesListView.as_view(), name='favorites-list'),
    path('favorites/<int:annonce_id>/', FavoriteToggleView.as_view(), name='favorite-toggle'),
]
