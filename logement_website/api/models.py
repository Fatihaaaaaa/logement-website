from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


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

    images = models.JSONField(default=list, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    time = models.IntegerField(default=0, blank=True, null=True)
    adverse = models.FloatField(default=0.0, blank=True, null=True)

    class Meta:
        ordering = ['-created_at']


class Favorite(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="favorites")
    annonce = models.ForeignKey(Annonce, on_delete=models.CASCADE, related_name="favorited_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "annonce")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user_id} ❤️ {self.annonce_id}"
