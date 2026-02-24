from unittest.mock import patch
from rest_framework.test import APIClient, APITestCase
from rest_framework import status
from api.models import Annonce
from django.core.cache import cache
from django.contrib.auth import get_user_model

User = get_user_model()

# Réponse Overpass simulée — évite tout appel réseau réel
MOCK_OVERPASS_RESPONSE = {
    "elements": [
        {
            "id": 123,
            "type": "node",
            "lat": 48.801,
            "lon": 2.301,
            "tags": {
                "amenity": "pharmacy",
                "name": "Pharmacie Test",
                "wheelchair": "yes",
            },
        }
    ]
}

class OverpassViewTest(APITestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    # ─── Succès ────────────────────────────────────────────────────────────
    @patch("api.views.call_overpass")
    def test_overpass_succes(self, mock_call):
        """GET avec lat/lng valides → 200 + structure attendue"""
        mock_call.return_value = (MOCK_OVERPASS_RESPONSE, None)

        response = self.client.get(
            "/api/pois/around/",
            {"lat": "48.8", "lng": "2.3", "radius": "1200"}
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        # La réponse contient bien les clés métier
        self.assertIn("markets",   response.data)
        self.assertIn("health",    response.data)
        self.assertIn("transport", response.data)
        self.assertIn("best",      response.data)

    # ─── Paramètres manquants ──────────────────────────────────────────────
    def test_overpass_lat_manquant(self):
        """lat absent → 400"""
        response = self.client.get("/api/pois/around/", {"lng": "2.3"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", response.data)

    def test_overpass_lng_manquant(self):
        """lng absent → 400"""
        response = self.client.get("/api/pois/around/", {"lat": "48.8"})
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", response.data)

    def test_overpass_lat_et_lng_manquants(self):
        """lat et lng absents → 400"""
        response = self.client.get("/api/pois/around/")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ─── Valeurs invalides ─────────────────────────────────────────────────
    def test_overpass_lat_non_numerique(self):
        """lat invalide (non float) → 400"""
        response = self.client.get(
            "/api/pois/around/",
            {"lat": "abc", "lng": "2.3"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", response.data)

    def test_overpass_lat_vide(self):
        """lat vide → 400"""
        response = self.client.get(
            "/api/pois/around/",
            {"lat": "", "lng": "2.3"}
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    # ─── Overpass indisponible ─────────────────────────────────────────────
    @patch("api.views.call_overpass")
    def test_overpass_service_indisponible(self, mock_call):
        """Overpass timeout/erreur → 502"""
        mock_call.return_value = (None, "Connection timeout")

        response = self.client.get(
            "/api/pois/around/",
            {"lat": "48.8", "lng": "2.3"}
        )
        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)
        self.assertIn("detail", response.data)

    # ─── Réponse Overpass vide ─────────────────────────────────────────────
    @patch("api.views.call_overpass")
    def test_overpass_reponse_vide(self, mock_call):
        """Overpass répond elements:[] → 200 + listes vides, pas de crash"""
        mock_call.return_value = ({"elements": []}, None)

        response = self.client.get(
            "/api/pois/around/",
            {"lat": "48.8", "lng": "2.3"}
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["markets"],            [])
        self.assertEqual(response.data["health"],             [])
        self.assertEqual(response.data["transport"]["metro"], [])
        self.assertEqual(response.data["transport"]["rer"],   [])
        self.assertEqual(response.data["transport"]["bus"],   [])

    # ─── Cache ────────────────────────────────────────────────────────────
    @patch("api.views.call_overpass")
    def test_overpass_cache(self, mock_call):
        """Deux appels identiques → call_overpass appelé une seule fois"""
        mock_call.return_value = ({"elements": []}, None)

        self.client.get("/api/pois/around/", {"lat": "48.8", "lng": "2.3"})
        self.client.get("/api/pois/around/", {"lat": "48.8", "lng": "2.3"})

        mock_call.assert_called_once()  # Le cache a absorbé le 2e appel