from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import AnnonceViewSet, FavoritesListView, FavoriteToggleView, AroundPOIView

router = DefaultRouter()
router.register(r"annonces", AnnonceViewSet, basename="annonce")

urlpatterns = [
    path("", include(router.urls)),

    path("favorites/", FavoritesListView.as_view(), name="favorites-list"),
    path("favorites/<int:annonce_id>/", FavoriteToggleView.as_view(), name="favorite-toggle"),

    # ✅ POI unique (markets + health + transport)
    path("pois/around/", AroundPOIView.as_view(), name="pois-around"),
]
