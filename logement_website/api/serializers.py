from django.contrib.auth.models import User
from rest_framework import serializers
from .models import Product, Cart, Order, Review
from .models import Annonce

from rest_framework import serializers
from .models import Annonce

from rest_framework import serializers
from .models import Annonce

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

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'password')
        extra_kwargs = { 'password': {'write_only': True}}

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user
    










        
