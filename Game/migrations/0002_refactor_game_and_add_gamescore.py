# Generated manually to align DB schema with current models.

from django.db import migrations, models
from django.utils import timezone
from django.utils.text import slugify


def forwards_fill_slug(apps, schema_editor):
    Game = apps.get_model("Game", "Game")

    used = set(
        Game.objects.exclude(slug__isnull=True).exclude(slug="").values_list("slug", flat=True)
    )

    for g in Game.objects.all().only("id", "title", "slug"):
        if g.slug:
            continue
        base = slugify(g.title) or f"game-{g.id}"
        candidate = base
        i = 2
        while candidate in used:
            candidate = f"{base}-{i}"
            i += 1
        g.slug = candidate
        g.save(update_fields=["slug"])
        used.add(candidate)


class Migration(migrations.Migration):
    dependencies = [
        ("Game", "0001_initial"),
    ]

    operations = [
        # Bring Game model up to date.
        migrations.AddField(
            model_name="game",
            name="slug",
            field=models.SlugField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="game",
            name="short_desc",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="game",
            name="genre",
            field=models.CharField(blank=True, default="", max_length=50),
        ),
        migrations.AddField(
            model_name="game",
            name="difficulty",
            field=models.CharField(
                choices=[("Easy", "Easy"), ("Medium", "Medium"), ("Hard", "Hard")],
                default="Easy",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="game",
            name="controls",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="game",
            name="tip",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="game",
            name="players",
            field=models.CharField(default="1 Player", max_length=50),
        ),
        migrations.AddField(
            model_name="game",
            name="icon",
            field=models.CharField(default="🎮", max_length=10),
        ),
        migrations.AddField(
            model_name="game",
            name="accent_color",
            field=models.CharField(default="#00ff88", max_length=20),
        ),
        migrations.AddField(
            model_name="game",
            name="is_active",
            field=models.BooleanField(default=True),
        ),
        migrations.AddField(
            model_name="game",
            name="created_at",
            field=models.DateTimeField(default=timezone.now),
        ),
        migrations.RunPython(forwards_fill_slug, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="game",
            name="slug",
            field=models.SlugField(unique=True),
        ),
        # Remove old fields from the initial scaffold.
        migrations.RemoveField(model_name="game", name="image"),
        migrations.RemoveField(model_name="game", name="description"),
        migrations.RemoveField(model_name="game", name="hight_score"),
        # Create GameScore model.
        migrations.CreateModel(
            name="GameScore",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("player_name", models.CharField(default="Anonymous", max_length=50)),
                ("score", models.IntegerField(default=0)),
                ("extra_data", models.JSONField(blank=True, default=dict)),
                ("played_at", models.DateTimeField(default=timezone.now)),
                (
                    "game",
                    models.ForeignKey(on_delete=models.deletion.CASCADE, related_name="scores", to="Game.game"),
                ),
            ],
            options={
                "ordering": ["-score", "-played_at"],
            },
        ),
    ]

