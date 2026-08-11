from django.contrib import admin
from django import forms
from .models import Book


class BookAdminForm(forms.ModelForm):
    COLOR_PRESETS = [
        ('purple_teal',    'Purple → Teal',    ['#7c5cff', '#2dd4bf']),
        ('red_pink',       'Red → Pink',        ['#ef4444', '#f43f5e']),
        ('blue_cyan',      'Blue → Cyan',       ['#3b82f6', '#06b6d4']),
        ('green_yellow',   'Green → Yellow',    ['#10b981', '#f59e0b']),
        ('orange_red',     'Orange → Red',      ['#f97316', '#ef4444']),
        ('indigo_purple',  'Indigo → Purple',   ['#6366f1', '#a855f7']),
        ('dark_blue',      'Dark Blue',         ['#1e1b4b', '#312e81']),
        ('pink_purple',    'Pink → Purple',     ['#ec4899', '#a855f7']),
        ('teal_green',     'Teal → Green',      ['#14b8a6', '#22c55e']),
        ('gray_slate',     'Gray → Slate',      ['#374151', '#1e293b']),
    ]

    preset = forms.ChoiceField(
        choices=[(key, name) for key, name, _ in COLOR_PRESETS],
        label='Colour Preset',
        required=True,
        help_text='Choose a gradient for the book cover.'
    )

    class Meta:
        model = Book
        fields = '__all__'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Hide raw colors field — preset handles it
        self.fields['colors'].widget = forms.HiddenInput()
        self.fields['colors'].required = False
        # Pre-select preset when editing existing book
        if self.instance and self.instance.pk and self.instance.colors:
            for key, name, pair in self.COLOR_PRESETS:
                if self.instance.colors == pair:
                    self.fields['preset'].initial = key
                    break

    def save(self, commit=True):
        instance = super().save(commit=False)
        # Map chosen preset to hex color list
        preset_key = self.cleaned_data.get('preset')
        for key, name, pair in self.COLOR_PRESETS:
            if key == preset_key:
                instance.colors = pair
                break
        if commit:
            instance.save()
            self.save_m2m()
        return instance


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    form = BookAdminForm
    list_display  = ('title', 'author', 'category', 'emoji')
    list_filter   = ('category',)
    search_fields = ('title', 'author')
    fields        = ('title', 'author', 'category', 'emoji', 'preset', 'colors', 'pdf_file', 'description')
#
# @admin.register(UserProfile)
# class UserProfileAdmin(admin.ModelAdmin):
#     list_display  = ['user', 'university_email', 'created_at']
#     search_fields = ['user__username', 'university_email']
#
#
# @admin.register(TodoItem)
# class TodoItemAdmin(admin.ModelAdmin):
#     list_display  = ['user', 'title', 'priority', 'completed', 'due_date', 'created_at']
#     list_filter   = ['completed', 'priority']
#     search_fields = ['user__username', 'title']
#
#
# @admin.register(LikedBook)
# class LikedBookAdmin(admin.ModelAdmin):
#     list_display  = ['user', 'book_id', 'liked_at']
#     search_fields = ['user__username']
#
#
# @admin.register(PomodoroSession)
# class PomodoroSessionAdmin(admin.ModelAdmin):
#     list_display  = ['user', 'mode', 'duration', 'completed', 'started_at']
#     list_filter   = ['mode', 'completed']
#     search_fields = ['user__username']
#
#
# @admin.register(CalendarEvent)
# class CalendarEventAdmin(admin.ModelAdmin):
#     list_display  = ['user', 'title', 'event_date', 'created_at']
#     search_fields = ['user__username', 'title']
#     list_filter   = ['event_date']
#
#
# @admin.register(AIMessage)
# class AIMessageAdmin(admin.ModelAdmin):
#     list_display  = ['user', 'role', 'created_at']
#     list_filter   = ['role']
#     search_fields = ['user__username', 'content']