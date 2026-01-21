from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AnnonceViewSet, FavoritesListView, FavoriteToggleView

router = DefaultRouter()
router.register(r'annonces', AnnonceViewSet, basename="annonce")

urlpatterns = [
    path('', include(router.urls)),

    # ✅ Favoris
    path('favorites/', FavoritesListView.as_view(), name='favorites-list'),
    path('favorites/<int:annonce_id>/', FavoriteToggleView.as_view(), name='favorite-toggle'),
]
