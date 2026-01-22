from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Annonce, Favorite

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email", "password")
        extra_kwargs = {
            "password": {"write_only": True},
            "email": {"required": False},
        }

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user

    def update(self, instance, validated_data):
        validated_data.pop("password", None)
        return super().update(instance, validated_data)


class AnnonceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Annonce
        fields = [
            "id",
            "titre",
            "description",
            "prix",
            "surface",
            "pieces",
            "ville",
            "adresse",
            "latitude",
            "longitude",
            "url_source",
            "images",
            "created_at",
            "updated_at",
            "time",
            "adverse",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class FavoriteSerializer(serializers.ModelSerializer):
    annonce = AnnonceSerializer(read_only=True)

    class Meta:
        model = Favorite
        fields = ["id", "annonce", "created_at"]
        read_only_fields = ["id", "created_at"]
