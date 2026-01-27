from django.test import TestCase
from rest_framework.test import APIClient, APITestCase
from api.models import Annonce
from django.contrib.auth import get_user_model
User = get_user_model()

class AnnonceFilterTest(APITestCase):
    def setUp(self):
        self.client = APIClient()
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
        # Paris
        response = self.client.get("/api/annonces/?ville=Paris")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

        # Lyon
        response = self.client.get("/api/annonces/?ville=Lyon")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Lyon")

        # Bordeaux : pas d'annonce
        response = self.client.get("/api/annonces/?ville=Bordeaux")
        self.assertEqual(len(response.json()), 0)

    def test_filter_prix(self):
        # prix_max = 1000 (doit retourner Lyon)
        response = self.client.get("/api/annonces/?prix_max=1000")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Lyon")

        # prix_min = 2000 (doit retourner Marseille)
        response = self.client.get("/api/annonces/?prix_min=2000")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Marseille")

        # prix_min et prix_max (doit retourner Paris)
        response = self.client.get("/api/annonces/?prix_min=1000&prix_max=2000")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

    def test_filter_surface(self):
        # surface_min = 50 (doit retourner Paris et Marseille)
        response = self.client.get("/api/annonces/?surface_min=50")
        self.assertEqual(len(response.json()), 2)

        # surface_max = 30 (doit retourner Lyon)
        response = self.client.get("/api/annonces/?surface_max=30")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Lyon")

    def test_filter_pieces(self):
        # pieces = 3 (doit retourner Paris)
        response = self.client.get("/api/annonces/?pieces=3")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

        # pieces = 99 (doit retourner vide)
        response = self.client.get("/api/annonces/?pieces=99")
        self.assertEqual(len(response.json()), 0)

    def test_combined_filters(self):
        # Paris avec prix <= 1000 : retourne vide
        response = self.client.get("/api/annonces/?ville=Paris&prix_max=1000")
        self.assertEqual(len(response.json()), 0)

        # surface >= 50 et 3 pièces : retourne Paris
        response = self.client.get("/api/annonces/?surface_min=50&pieces=3")
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["ville"], "Paris")

    def test_no_filter(self):
        # sans filtre : retourne toutes les annonces
        response = self.client.get("/api/annonces/")
        self.assertEqual(len(response.json()), 3)
