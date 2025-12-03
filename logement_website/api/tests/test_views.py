from django.test import TestCase
from rest_framework.test import APIClient
from api.models import Annonce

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
