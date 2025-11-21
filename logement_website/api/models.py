from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone




class Annonce(models.Model):
    titre = models.CharField(max_length=255)
    description = models.TextField()
    prix = models.IntegerField()
    surface = models.IntegerField(default=30)
    pieces = models.IntegerField(default=1)
    ville = models.CharField(max_length=255)
    adresse = models.CharField(max_length=255, blank=True, null=True)
    latitude = models.FloatField(default=0.0)
    longitude = models.FloatField(default=0.0)
    url_source = models.URLField(max_length=500, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)  # IMPORTANT
    updated_at = models.DateTimeField(auto_now=True)      # IMPORTANT
    time = models.IntegerField(default=0, blank=True, null=True)
    adverse = models.FloatField(default=0.0, blank=True, null=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.titre} - {self.ville} - {self.prix}€"
