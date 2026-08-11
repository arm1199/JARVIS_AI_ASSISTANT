from django.db import models
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.utils import timezone


# ---------- Email Validator ----------
def validate_ufar_email(value):
    if not value.endswith('@etud.ufar.am'):
        raise ValidationError('Only @etud.ufar.am email addresses are allowed.')

# ---------- User Profile ----------
class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    university_email = models.EmailField(unique=True, validators=[validate_ufar_email])
    avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} — {self.university_email}"

# ---------- Digital Library: Book ----------
class Book(models.Model):
    CATEGORY_CHOICES = [
        ('programming', 'Programming'),
        ('mathematics', 'Mathematics'),
        ('motivation', 'Motivation'),
        ('languages', 'Languages'),
        ('science', 'Science'),
    ]
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=100)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    emoji = models.CharField(max_length=10, default='📖')
    colors = models.JSONField(default=list)          # e.g. ["#1e1b4b","#312e81"]
    pdf_file = models.FileField(upload_to='pdfs/')
    description = models.TextField(blank=True)

    def __str__(self):
        return self.title

# ---------- Library: Liked Books (many-to-many through) ----------
class LikedBook(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='liked_books')
    book = models.ForeignKey(Book, on_delete=models.CASCADE, related_name='liked_by')
    liked_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('user', 'book')

    def __str__(self):
        return f"{self.user.username} likes {self.book.title}"

# ---------- Library: Recently Viewed Books ----------
class RecentlyViewedBook(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='recent_books')
    book = models.ForeignKey(Book, on_delete=models.CASCADE)
    viewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-viewed_at']
        unique_together = ('user', 'book')

    def __str__(self):
        return f"{self.user.username} viewed {self.book.title} at {self.viewed_at}"

# ---------- To-Do List ----------
class TodoItem(models.Model):
    PRIORITY_CHOICES = [('low', 'Low'), ('medium', 'Medium'), ('high', 'High')]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='todos')
    title = models.CharField(max_length=255)
    completed = models.BooleanField(default=False)
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='medium')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"[{self.user.username}] {self.title}"

    class Meta:
        ordering = ['-created_at']

# ---------- Pomodoro Session (matches frontend expected fields) ----------
class PomodoroSession(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='pomodoro_sessions')
    date = models.DateField(auto_now_add=True)          # YYYY-MM-DD
    duration = models.PositiveIntegerField(help_text='Session duration in minutes')
    focus_time = models.PositiveIntegerField(help_text='Actual focus time in minutes')
    mode = models.CharField(max_length=10, choices=[('work', 'Work'), ('short', 'Short Break'), ('long', 'Long Break')], default='work')

    def __str__(self):
        return f"{self.user.username} - {self.date} - {self.duration}min ({self.mode})"

    class Meta:
        ordering = ['-date']

# ---------- Calendar Event ----------
class CalendarEvent(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='events')
    title = models.CharField(max_length=255)
    event_date = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username}: {self.title} on {self.event_date.strftime('%Y-%m-%d %H:%M')}"

    class Meta:
        ordering = ['event_date']

# ---------- AI Conversation History ----------
class AIMessage(models.Model):
    ROLE_CHOICES = [('user', 'User'), ('assistant', 'Assistant')]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='ai_messages')
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.role} at {self.created_at.strftime('%Y-%m-%d %H:%M')}"

    class Meta:
        ordering = ['created_at']




class ActivePomodoro(models.Model):
    MODE_CHOICES = [
        ('work', 'Work'),
        ('short', 'Short Break'),
        ('long', 'Long Break'),
    ]
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='active_pomodoro')
    mode = models.CharField(max_length=10, choices=MODE_CHOICES)
    start_time = models.DateTimeField(default=timezone.now)
    duration_seconds = models.PositiveIntegerField()
    is_running = models.BooleanField(default=True)
    remaining_seconds = models.PositiveIntegerField(null=True, blank=True)

    def __str__(self):
        return f"{self.user.username} - {self.mode} (running={self.is_running})"