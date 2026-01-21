from django.test import TestCase
from rest_framework.test import APIClient
from api.models import Annonce
from django.contrib.auth import get_user_model
User = get_user_model()

class AnnonceAPITest(TestCase):

    def setUp(self):
        self.client = APIClient()
        self.logement = Annonce.objects.create(
            titre="Studio centre",
            description="Petit studio",
            adresse="5 Rue Victor Hugo",
            latitude=45.76,
            longitude=4.84,
            prix=500
        )


    def test_get_all_logements(self):
        response = self.client.get("/api/annonces/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(len(response.json()) >= 1)


    def test_get_logement_detail(self):
        response = self.client.get(f"/api/annonces/{self.logement.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["titre"], "Studio centre")


    def test_unauthenticated_user_cannot_access_user_detail(self):
        response = self.client.get("/api/user/")
        self.assertEqual(response.status_code, 401)  # Non autorisé

    
    def test_authenticated_user_can_access_user_detail(self):
        user = User.objects.create_user(username="test", password="test")
        self.client.force_authenticate(user=user)
        response = self.client.get("/api/user/")
        self.assertEqual(response.status_code, 200)


    def test_get_invalid_annonce_id(self):
        response = self.client.get("/api/annonces/999999/")  # ID inexistant
        self.assertEqual(response.status_code, 404)


    def test_create_annonce_missing_required_field(self):
        data = {
            "description": "Test",  # 'titre' manquant
            "prix": 500,
        }
        response = self.client.post("/api/annonces/", data, format="json")
        self.assertEqual(response.status_code, 400)  # Bad Request


    def test_google_login_callback_without_token(self):
        user = User.objects.create_user(username="google_user", password="test")
        self.client.force_login(user)
        response = self.client.get("/api/google/callback/")
        self.assertEqual(response.status_code, 302)  # Redirection
        self.assertIn("error=NoGoogleToken", response.url)


    def test_validate_google_token_missing(self):
        response = self.client.post(
            "/api/google/validate_token/",
            {"wrong_key": "value"},
            content_type="application/json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["detail"], "Access Token is missing.")


    def test_sql_injection_in_search(self):
        response = self.client.get("/api/annonces/?ville=test'; DROP TABLE api_annonce;--")
        self.assertEqual(response.status_code, 200)  # Doit retourner une liste vide, pas une erreur 500
        self.assertEqual(len(response.json()), 0)


class AnnonceFilterTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        # Création de données de test
        self.annonce_paris = Annonce.objects.create(
            titre="Appartement Paris",
            description="Grand appartement à Paris",
            ville="Paris",
            prix=1500,
            surface=60,
            pieces=3,
        )
        self.annonce_lyon = Annonce.objects.create(
            titre="Studio Lyon",
            description="Petit studio à Lyon",
            ville="Lyon",
            prix=700,
            surface=25,
            pieces=1,
        )
        self.annonce_marseille = Annonce.objects.create(
            titre="Maison Marseille",
            description="Maison avec jardin",
            ville="Marseille",
            prix=2500,
            surface=100,
            pieces=5,
        )

    def test_filter_ville(self):
        # Test filtre par ville (Paris)
        response = self.client.get("/api/annonces/?ville=Paris")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

        # Test filtre par ville (Lyon)
        response = self.client.get("/api/annonces/?ville=Lyon")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Lyon")

        # Test filtre par ville (inexistante)
        response = self.client.get("/api/annonces/?ville=Bordeaux")
        self.assertEqual(len(response.json()), 0)

    def test_filter_prix(self):
        # Test prix_max = 1000 (doit retourner Lyon)
        response = self.client.get("/api/annonces/?prix_max=1000")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Lyon")

        # Test prix_min = 2000 (doit retourner Marseille)
        response = self.client.get("/api/annonces/?prix_min=2000")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Marseille")

        # Test prix_min et prix_max (doit retourner Paris)
        response = self.client.get("/api/annonces/?prix_min=1000&prix_max=2000")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

    def test_filter_surface(self):
        # Test surface_min = 50 (doit retourner Paris et Marseille)
        response = self.client.get("/api/annonces/?surface_min=50")
        self.assertEqual(len(response.json()), 2)

        # Test surface_max = 30 (doit retourner Lyon)
        response = self.client.get("/api/annonces/?surface_max=30")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Lyon")

    def test_filter_pieces(self):
        # Test pieces = 3 (doit retourner Paris)
        response = self.client.get("/api/annonces/?pieces=3")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

        # Test pieces = 99 (doit retourner vide)
        response = self.client.get("/api/annonces/?pieces=99")
        self.assertEqual(len(response.json()), 0)

    def test_combined_filters(self):
        # Test combinaison ville + prix_max (Paris avec prix <= 1000 retourne vide)
        response = self.client.get("/api/annonces/?ville=Paris&prix_max=1000")
        self.assertEqual(len(response.json()), 0)

        # Test combinaison surface_min + pieces (surface >= 50 et 3 pièces retourne Paris)
        response = self.client.get("/api/annonces/?surface_min=50&pieces=3")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

    def test_no_filter(self):
        # Test sans filtre (doit retourner toutes les annonces)
        response = self.client.get("/api/annonces/")
        self.assertEqual(len(response.json()), 3)
