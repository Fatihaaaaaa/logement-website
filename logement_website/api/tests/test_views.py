from django.test import TestCase
from rest_framework.test import APIClient, APITestCase
from rest_framework import status
from api.models import Annonce, Favorite
from django.urls import reverse
from django.contrib.auth import get_user_model
User = get_user_model()

class AnnonceViewTest(APITestCase):

    def setUp(self):
        self.client = APIClient()
        self.annonce = Annonce.objects.create(
            titre="Studio centre",
            description="Petit studio",
            adresse="5 Rue Victor Hugo",
            ville="Paris",
            latitude=45.76,
            longitude=4.84,
            prix=500
        )


    def test_get_all_annonces(self):
        response = self.client.get("/api/annonces/")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(len(response.json()) >= 1)


    def test_get_annonce_detail(self):
        response = self.client.get(f"/api/annonces/{self.annonce.id}/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["titre"], "Studio centre")


    def test_get_invalid_annonce_id(self):
        response = self.client.get("/api/annonces/999999/")  # ID inexistant
        self.assertEqual(response.status_code, 404)


    def test_create_annonce_missing_required_field(self):
        data = {
            "description" : "Test",  # 'titre' manquant
            "prix" : 500,
            "ville" : "testville",
        }
        response = self.client.post("/api/annonces/", data, format="json")
        self.assertEqual(response.status_code, 400)  # Bad Request


    def test_sql_injection_in_search(self):
        response = self.client.get("/api/annonces/?ville=test'; DROP TABLE api_annonce;--")
        self.assertEqual(response.status_code, 200)  # Doit retourner une liste vide, pas une erreur 500
        self.assertEqual(len(response.json()), 0)



class UserViewTest(APITestCase):

    def setUp(self):
        self.client = APIClient()


    def test_unauthenticated_user_cannot_access_user_detail(self):
        response = self.client.get("/api/user/")
        self.assertEqual(response.status_code, 401)  # Non autorisé


    def test_authenticated_user_can_access_user_detail(self):
        user = User.objects.create_user(username="test", password="test")
        self.client.force_authenticate(user=user)
        response = self.client.get("/api/user/")
        self.assertEqual(response.status_code, 200)



class FavoritesViewTest(APITestCase):

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(username="testuser", password="testpass123")
        self.annonce = Annonce.objects.create(
            titre="Studio centre",
            description="Petit studio",
            adresse="5 Rue Victor Hugo",
            ville="Paris",
            prix=500
        )
        self.client.force_authenticate(user=self.user)  # Authentification


    def test_add_favorite(self):
        response = self.client.post(f"/api/favorites/{self.annonce.id}/") # URL pour ajouter un favori

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Favorite.objects.count(), 1)
        self.assertEqual(Favorite.objects.first().user, self.user)


    def test_delete_favorite(self):
        favorite = Favorite.objects.create(user=self.user, annonce=self.annonce)
        url = reverse("favorite-toggle", args=[favorite.id])  # URL pour supprimer un favori
        response = self.client.delete(url)

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(Favorite.objects.count(), 0)


    def test_list_favorites(self):
        Favorite.objects.create(user=self.user, annonce=self.annonce)
        url = reverse("favorites-list")
        response = self.client.get(url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)


"""class FavoritePermissionTestCase(APITestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(username="user1", password="testpass123")
        self.user2 = User.objects.create_user(username="user2", password="testpass123")
        self.annonce = Annonce.objects.create(titre="Test Annonce", PublishedBy=self.user1)  # Il faudrai qu'Annonce ai un champ `PublishedBy`

    def test_user_cannot_favorite_others_annonce(self):
        self.client.force_authenticate(user=self.user2)
        url = reverse("favorite-list")
        data = {"annonce": self.annonce.id}
        response = self.client.post(url, data, format="json")

        # Vérifie que la requête est refusée (ex: 403 Forbidden)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
"""