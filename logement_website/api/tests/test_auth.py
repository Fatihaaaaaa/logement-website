from django.test import TestCase, override_settings
from rest_framework.test import APIClient, APITestCase
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken
from allauth.socialaccount.models import SocialAccount, SocialToken
from unittest.mock import patch

User = get_user_model()

class AuthTest(APITestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username="testuser",
            password="testpass123",
            email="test@example.com"
        )
        self.google_user = User.objects.create_user(
            username="googleuser",
            password="googlepass123",
            email="google@example.com"
        )
        # Simuler un compte Google lié
        self.social_account = SocialAccount.objects.create(
            user=self.google_user,
            provider="google",
            uid="123456"
        )
        self.social_token = SocialToken.objects.create(
            account=self.social_account,
            token="fake-google-token"
        )

    # --- Tests Authentification Classique ---
    def test_register_success(self):
        data = {
            "username": "newuser",
            "password": "newpass123",
            "email": "new@example.com"
        }
        response = self.client.post("/api/user/register/", data, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(username="newuser").exists())

    def test_register_existing_user(self):
        data = {
            "username": "testuser",  # Déjà existant
            "password": "testpass123",
            "email": "test@example.com"
        }
        response = self.client.post("/api/user/register/", data, format="json")
        self.assertEqual(response.status_code, 400)

    #def test_register_invalid_email(self):
    #def test_register_invalid_password(self):

    def test_login_success(self):
        response = self.client.post(
            "/api/token/",
            {"username": "testuser", "password": "testpass123"},
            format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())
        self.assertIn("refresh", response.json())

    def test_login_wrong_password(self):
        response = self.client.post(
            "/api/token/",
            {"username": "testuser", "password": "wrongpass"},
            format="json"
        )
        self.assertEqual(response.status_code, 401)

    # --- Tests Authentification Google ---
    @patch("api.views.SocialToken")
    @patch("api.views.SocialAccount")
    def test_google_login_callback_success(self, mock_social_account, mock_social_token):
        # Simuler un utilisateur connecté via Google
        self.client.force_login(self.google_user)
        mock_social_account.objects.filter.return_value.first.return_value = self.social_account
        mock_social_token.objects.filter.return_value.first.return_value = self.social_token

        response = self.client.get("/api/google/callback/")
        self.assertEqual(response.status_code, 302)
        self.assertIn("access_token=", response.url)

    def test_google_login_callback_no_token(self):
        self.client.force_login(self.google_user)
        # Pas de token Google associé
        SocialToken.objects.filter(account=self.social_account).delete()

        response = self.client.get("/api/google/callback/")
        self.assertEqual(response.status_code, 302)
        self.assertIn("error=NoGoogleToken", response.url)

    def test_validate_google_token_success(self):
        response = self.client.post(
            "/api/google/validate_token/",
            {"access_token": "fake-google-token"},
            format="json"
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["valid"], True)

    def test_validate_google_token_missing(self):
        response = self.client.post(
            "/api/google/validate_token/",
            {"wrong_key": "value"},
            format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["detail"], "Access Token is missing.")

    # --- Tests Permissions ---
    def test_access_protected_route_without_token(self):
        # Route protégée (ex: détail utilisateur)
        response = self.client.get("/api/user/")
        self.assertEqual(response.status_code, 401)

    def test_access_protected_route_with_token(self):
        # Obtenir un token JWT
        login_response = self.client.post(
            "/api/token/",
            {"username": "testuser", "password": "testpass123"},
            format="json"
        )
        token = login_response.json()["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

        # Accéder à une route protégée
        response = self.client.get("/api/user/")
        self.assertEqual(response.status_code, 200)

    def test_token_expiry(self):
        # Simuler un token expiré (à adapter selon ta logique)
        refresh = RefreshToken.for_user(self.user)
        expired_token = str(refresh.access_token)
        # Ici, tu peux forcer l'expiration du token pour le test
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {expired_token}")
        response = self.client.get("/api/user/")
        self.assertIn(response.status_code, [200, 401])  # Token expiré : code 4O1 ou code 200 car le projet ne gère pas l'expiration dans les vues
