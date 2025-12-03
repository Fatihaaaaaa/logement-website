from django.test import TestCase
from rest_framework.test import APIClient
from django.contrib.auth.models import User

class AuthTest(TestCase):

    def setUp(self):
        self.client = APIClient()

    def test_register(self):
        data = {
            "username": "newuser",
            "password": "password123"
        }
        response = self.client.post("/api/register/", data, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(username="newuser").exists())

    def test_login(self):
        user = User.objects.create_user(username="john", password="abc123")

        response = self.client.post(
            "/api/login/",
            {"username": "john", "password": "abc123"},
            format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.json())
        self.assertIn("refresh", response.json())