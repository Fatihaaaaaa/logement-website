from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AnnonceViewSet

router = DefaultRouter()
router.register(r'annonces', AnnonceViewSet)

urlpatterns = [
    path('', include(router.urls)),

    path('annonces/', AnnonceViewSet.as_view({'get': 'list'}), name='annonces-list'),
]