from django.test import TestCase
from api.models import *
from django.core.exceptions import ValidationError
import time

class AnnonceModelTest(TestCase):

    def test_create_annonce(self):
        annonce = Annonce.objects.create(
            titre="Appartement cosy",
            description="Superbe appartement",
            adresse="10 Rue de Paris",
            ville="Charenton",
            latitude=48.8566,
            longitude=2.3522,
            prix=1200
        )

        self.assertEqual(annonce.titre, "Appartement cosy")
        self.assertEqual(annonce.prix, 1200)
        self.assertEqual(annonce.description, "Superbe appartement")
        self.assertEqual(annonce.latitude, 48.8566)
        self.assertEqual(annonce.adresse, "10 Rue de Paris")
        self.assertIsNotNone(annonce.id)


    def test_annonce_prix_negatif(self):
        annonce = Annonce(
            titre="Test",
            description="Test",
            ville="test",
            prix=-100,  # Prix négatif
        )
        with self.assertRaises(ValidationError):
            annonce.full_clean()  # Appelle la validation manuelle


    def test_annonce_surface_minimale(self):
        annonce = Annonce.objects.create(
            titre="Test",
            description="Test",
            ville="test",
            prix=500,
            surface=10,  # Doit être accepté si pas de validator
        )
        self.assertEqual(annonce.surface, 10)
        

    def test_annonce_images_json(self):
        images = ["url1.jpg", "url2.jpg"]
        annonce = Annonce.objects.create(
            titre="Test",
            description="Test",
            ville="test",
            prix=500,
            images=images,
        )
        self.assertEqual(annonce.images, images)


class FavoriteModelTest(TestCase):

    def setUp(self):

        self.user = User.objects.create_user(
            username="testuser",
            password="testpass123"
        )

        self.annonce = Annonce.objects.create(
            titre="Test Annonce",
            description="Description test",
            ville="testville",
            prix=300,
        )

        self.annonce2 = Annonce.objects.create(
            titre="Test Annonce2",
            description="Description test",
            ville="testville",
            prix=300,
        )



    def test_create_favorite(self):

        favorite = Favorite.objects.create(
            user=self.user,
            annonce=self.annonce
        )

        self.assertEqual(favorite.user, self.user)
        self.assertEqual(favorite.annonce, self.annonce)
        self.assertIsNotNone(favorite.created_at)

        self.assertEqual(
            str(favorite),
            f"{self.user.id} ❤️ {self.annonce.id}"
        )

    def test_user_favorites_relation(self):
        favorite = Favorite.objects.create(user=self.user, annonce=self.annonce)
        favorite2 = Favorite.objects.create(user=self.user, annonce=self.annonce2)
        self.assertIn(favorite, self.user.favorites.all())


    def test_unicite_favorite(self):
        Favorite.objects.create(user=self.user, annonce=self.annonce)

        # Essayer d'en créer un deuxième identique (doit lever une erreur)
        with self.assertRaises(Exception):
            Favorite.objects.create(user=self.user, annonce=self.annonce)


    def test_delete_user_cascades_to_favorites(self):
        favorite = Favorite.objects.create(user=self.user, annonce=self.annonce)
        self.assertEqual(Favorite.objects.count(), 1)

        self.user.delete()

        self.assertEqual(Favorite.objects.count(), 0) # Vérifier que le favori a été supprimé


    def test_delete_annonce_cascades_to_favorites(self):
        favorite = Favorite.objects.create(user=self.user, annonce=self.annonce)
        self.assertEqual(Favorite.objects.count(), 1)

        self.annonce.delete()

        self.assertEqual(Favorite.objects.count(), 0) # Vérifier que le favori a été supprimé


    def test_favorites_ordered_by_created_at(self):
        favorite1 = Favorite.objects.create(user=self.user, annonce=self.annonce)
        time.sleep(1)
        favorite2 = Favorite.objects.create(user=self.user, annonce=self.annonce2)

        favorites = Favorite.objects.all()

        # Vérifier l'ordre (le plus récent en premier)
        self.assertEqual(favorites[0], favorite2)
        self.assertEqual(favorites[1], favorite1)

    def test_user_favorites_related_name(self):
        favorite = Favorite.objects.create(user=self.user, annonce=self.annonce)

        # accéder au favori par user.favorites
        self.assertEqual(self.user.favorites.count(), 1)
        self.assertEqual(self.user.favorites.first(), favorite)

    def test_annonce_favorited_by_related_name(self):
        favorite = Favorite.objects.create(user=self.user, annonce=self.annonce)

        # accéder au favori par annonce.favorited_by
        self.assertEqual(self.annonce.favorited_by.count(), 1)
        self.assertEqual(self.annonce.favorited_by.first(), favorite)