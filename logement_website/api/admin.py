from django.contrib import admin

from.models import *



@admin.register(Annonce)
class AnnonceAdmin(admin.ModelAdmin):
    list_display = ['titre', 'ville', 'prix', 'created_at']
    list_filter = ['ville', 'created_at']
    search_fields = ['titre', 'ville']
