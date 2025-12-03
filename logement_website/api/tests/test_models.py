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
