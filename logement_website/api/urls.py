from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AnnonceViewSet, UserCreate
from rest_framework_simplejwt.views import TokenObtainPairView

router = DefaultRouter()
router.register(r'annonces', AnnonceViewSet)

urlpatterns = [
    path('', include(router.urls)),

#    path('annonces/', AnnonceViewSet.as_view({'get': 'list'}), name='annonces-list'),
    path('register/', UserCreate.as_view(), name='register'),
    path('login/', TokenObtainPairView.as_view(), name='login'),
]