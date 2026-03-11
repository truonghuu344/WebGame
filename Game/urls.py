from django.urls import path
from . import views

app_name = 'game'

urlpatterns = [
    path('', views.home, name='home'),
    path('game/<slug:slug>/', views.game_detail, name='detail'),
    path('game/<slug:slug>/play/', views.play_game, name='play'),

    path('api/score/<slug:slug>/', views.save_score, name='save_score'),
    path('api/leaderboard/<slug:slug>/', views.leaderboard, name='leaderboard'),
    path('api/leaderboard/', views.global_leaderboard, name='global_leaderboard'),
]