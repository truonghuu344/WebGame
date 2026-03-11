from django.shortcuts import render, get_object_or_404
import json
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from .models import Game, GameScore
# Create your views here.

def home(request):
    games = Game.objects.filter(is_active=True)
    genres = list(dict.fromkeys(g.genre for g in games))
    context = {
        'games': games,
        'genres': genres,
        'total_games': games.count(),
        'total_scores': GameScore.objects.count()
    }
    return render(request, 'Game/home.html', context)

def game_detail(request, slug):
    game = get_object_or_404(Game, slug=slug, is_active=True)
    top_scores = game.get_top_scores(10)
    context = {
        'game': game,
        'top_scores': top_scores,
        'high_score': game.get_high_score(),
        'play_count': game.get_play_count()
    }
    return render(request, 'Game/game_detail.html', context)

@require_POST
def save_score(request, slug):
    game = get_object_or_404(Game, slug=slug)
    try:
        data = json.loads(request.body)
        score_val = int(data.get('score', 0))
        player = data.get('player_name', 'Anonymous').strip() or 'Anonymous'
        extra = data.get('extra_data', {})
        GameScore.objects.create(
            game = game,
            player_name = player[:50],
            score = score_val,
            extra_data = extra,
        )
        high_score = game.get_high_score()
        rank = GameScore.objects.filter(game = game, score__gte=score_val).count()

        return JsonResponse({
            'status': 'ok',
            'high_score': high_score,
            'rank': rank,
            'play_count': game.get_play_count(),
        })
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)}, status=400)
def leaderboard(request, slug):
    game = get_object_or_404(Game, slug = slug)
    scores = game.get_top_scores(20)
    return JsonResponse({
        'scores': [
            {
                'rank': i + 1,
                'player': s.player_name,
                'score': s.score,
                'played_at': s.played_at.strftime('%d/%m/%Y %H:%M'),
                'extra': s.extra_data,
            }
            for i, s in enumerate(scores)
        ],
        'high_score': game.get_high_score(),
        'play_count': game.get_play_count(),
    })
def play_game(request, slug):
    game = get_object_or_404(Game, slug=slug, is_active=True)

    return render(request, 'Game/play_game.html', {
        'game': game
    })
def global_leaderboard(request):
    games = Game.objects.filter(is_active=True)
    data = []
    for g in games:
        best = g.scores.order_by('-score').first()
        if best:
            data.append({
                'game':   g.title,
                'slug':   g.slug,
                'player': best.player_name,
                'score':  best.score,
                'accent': g.accent_color,
            })
    data.sort(key=lambda x: x['score'], reverse=True)
    return JsonResponse({'leaderboard': data})






