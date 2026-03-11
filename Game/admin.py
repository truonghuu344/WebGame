from django.contrib import admin
from .models import Game, GameScore
# Register your models here.

@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    list_display = ('title', 'genre', 'difficulty', 'is_active', 'created_at')
    list_filter = ('genre', 'difficulty', 'is_active')
    search_fields = ('title', 'slug')
    prepopulated_fields = {'slug': ('title',)}


@admin.register(GameScore)
class GameScoreAdmin(admin.ModelAdmin):
    list_display = ('game', 'player_name', 'score', 'played_at')
    list_filter = ('game',)
    search_fields = ('player_name',)

