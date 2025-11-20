from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Annonce

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'password']
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password']
        )
        return user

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
            'created_at',
            'updated_at',
            'time',
            'adverse'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']