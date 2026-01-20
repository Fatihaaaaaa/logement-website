from django.contrib.auth.models import User
from rest_framework import serializers
from .models import *




class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        # ✅ on expose email + username
        fields = ("id", "username", "email", "password")
        extra_kwargs = {
            "password": {"write_only": True},
            "email": {"required": False},
        }

    def create(self, validated_data):
        # ✅ create_user hash le password
        user = User.objects.create_user(**validated_data)
        return user

    def update(self, instance, validated_data):
        # ✅ on empêche de modifier le password ici (sauf si tu veux gérer ça proprement)
        validated_data.pop("password", None)
        return super().update(instance, validated_data)

class AnnonceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Annonce
        fields = [
            'id',
            'titre',
            'description',
            'prix',
            'surface',
            'pieces',
            'ville',
            'adresse',
            'latitude',
            'longitude',
            'url_source',
            'images',       
            'created_at',
            'updated_at',
            'time',
            'adverse'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']