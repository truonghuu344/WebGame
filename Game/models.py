from django.db import models
from django.utils import timezone


class Game(models.Model):
    title = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    short_desc = models.TextField()
    genre = models.CharField(max_length=50)

    difficulty = models.CharField(
        max_length=20,
        choices=[
            ('Easy', 'Easy'),
            ('Medium', 'Medium'),
            ('Hard', 'Hard'),
        ]
    )

    controls = models.TextField()
    tip = models.TextField(blank=True)
    players = models.CharField(max_length=50, default='1 Player')
    icon = models.CharField(max_length=10, default='🎮')
    accent_color = models.CharField(max_length=20, default='#00ff88')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['title']

    def __str__(self):
        return self.title

    def get_high_score(self):
        s = self.scores.order_by('-score').first()
        return s.score if s else 0

    def get_play_count(self):
        return self.scores.count()

    def get_top_scores(self, n=10):
        return self.scores.order_by('-score')[:n]


class GameScore(models.Model):
    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name='scores'
    )

    player_name = models.CharField(max_length=50, default='Anonymous')
    score = models.IntegerField(default=0)
    extra_data = models.JSONField(default=dict, blank=True)
    played_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-score', '-played_at']

    def __str__(self):
        return f"{self.player_name} - {self.score}"