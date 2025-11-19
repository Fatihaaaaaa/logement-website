from django.contrib import admin

from.models import *


admin.site.register(Product)
admin.site.register(Cart)
admin.site.register(Order)
admin.site.register(Review)

from django.contrib import admin
from .models import Annonce

@admin.register(Annonce)
class AnnonceAdmin(admin.ModelAdmin):
    list_display = ['titre', 'ville', 'prix', 'created_at']
    list_filter = ['ville', 'created_at']
    search_fields = ['titre', 'ville']