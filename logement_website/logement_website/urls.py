from django.contrib import admin
from django.urls import path, include
from api.views import UserCreate, UserDetailView, validate_google_token, google_login_callback
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView


urlpatterns = [
    path("admin/", admin.site.urls),

    path("api/", include("api.urls")),

    # Django REST Framework & Allauth
    path('api-auth/', include('rest_framework.urls')),
    path('accounts/', include('allauth.urls')),

]

    # Auth / JWT - CORRECTION DES URLS
#    path('api/user/register/', UserCreate.as_view(), name='user-register'),
#    path('api/token/', TokenObtainPairView.as_view(), name='token-obtain-pair'),
#    path('api/token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    

#    path('api/user/', UserDetailView.as_view(), name='user-detail'),

    # Google Auth
#    path('api/google/validate_token/', validate_google_token, name='validate-google-token'),
#    path('callback/', google_login_callback, name='callback'),
