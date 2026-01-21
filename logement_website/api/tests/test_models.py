from django.test import TestCase
from api.models import Annonce

class LogementModelTest(TestCase):

    def test_create_logement(self):
        logement = Annonce.objects.create(
            titre="Appartement cosy",
            description="Superbe appartement",
            adresse="10 Rue de Paris",
            latitude=48.8566,
            longitude=2.3522,
            prix=1200
        )

        self.assertEqual(logement.titre, "Appartement cosy")
        self.assertEqual(logement.prix, 1200)
        self.assertIsNotNone(logement.id)


    def test_annonce_prix_negatif(self):
        with self.assertRaises(Exception):
            Annonce.objects.create(
                titre="Test",
                description="Test",
                prix=-100,  # Doit lever une erreur
                surface=30,
            )


    def test_annonce_surface_minimale(self):
        annonce = Annonce.objects.create(
            titre="Test",
            description="Test",
            prix=500,
            surface=10,  # Doit être accepté si pas de validator
        )
        self.assertEqual(annonce.surface, 10)
        

    def test_annonce_images_json(self):
        images = ["url1.jpg", "url2.jpg"]
        annonce = Annonce.objects.create(
            titre="Test",
            description="Test",
            prix=500,
            images=images,
        )
        self.assertEqual(annonce.images, images)
