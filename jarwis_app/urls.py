from django.urls import path
from . import views
from django.conf import settings
from django.conf.urls.static import static




urlpatterns = [
    path('', views.index, name='index'),
    path('home/', views.jarwis, name='jarwis'),
    path('login/', views.login_view, name='login'),
    path('register/', views.register_view, name='register'),
    path('logout/', views.logout_view, name='logout'),  # <-- ADD THIS
    path('profile/', views.profile_view, name='profile'),
    path('api/chat/', views.ai_chat, name='ai_chat'),
    path('profile/change-password/', views.change_password, name='change_password'),

    # to-do
    path('api/todos/', views.todo_list, name='todo_list'),
    path('api/todos/add/', views.todo_add, name='todo_add'),
    path('api/todos/<int:todo_id>/toggle/', views.todo_toggle, name='todo_toggle'),
    path('api/todos/<int:todo_id>/delete/', views.todo_delete, name='todo_delete'),

    # PomodoroSession
    path('api/pomodoro/sessions/', views.pomodoro_list, name='pomodoro_list'),
    path('api/pomodoro/add/', views.pomodoro_add, name='pomodoro_add'),
    path('api/pomodoro/active/', views.pomodoro_active, name='pomodoro_active'),
    path('api/pomodoro/start/', views.pomodoro_start, name='pomodoro_start'),
    path('api/pomodoro/pause/', views.pomodoro_pause, name='pomodoro_pause'),
    path('api/pomodoro/resume/', views.pomodoro_resume, name='pomodoro_resume'),
    path('api/pomodoro/reset/', views.pomodoro_reset, name='pomodoro_reset'),
    path('api/pomodoro/complete/', views.pomodoro_complete, name='pomodoro_complete'),

    #libarary
    path('api/books/', views.books_list, name='books_list'),
    path('api/books/liked/', views.liked_books, name='liked_books'),
    path('api/books/like/<int:book_id>/', views.toggle_like, name='toggle_like'),
    path('api/books/recent/<int:book_id>/', views.record_recent, name='record_recent'),
    path('api/books/recent/', views.recent_books, name='recent_books'),

    path('api/events/', views.events_list, name='events_list'),
    path('api/events/add/', views.events_add, name='events_add'),
    path('api/events/delete/<int:event_id>/', views.events_delete, name='events_delete'),
    #c
    path('api/events-from-c/', views.events_from_c, name='events_from_c'),

    # path('api/events/', views.event_list, name='event_list'),
    # path('api/events/add/', views.event_add, name='event_add'),
    # path('api/events/<int:event_id>/<str:action>/', views.event_action, name='event_action'),

    # # AJAX tab endpoints
    # path('ajax/library/', views.ajax_library, name='ajax_library'),
    # path('ajax/todo/', views.ajax_todo, name='ajax_todo'),
    # path('ajax/pomodoro/', views.ajax_pomodoro, name='ajax_pomodoro'),
    # path('ajax/calendar/', views.ajax_calendar, name='ajax_calendar'),
    # path('ajax/gaming/', views.ajax_gaming, name='ajax_gaming'),
    # path('ajax/ai_assistant/', views.ajax_ai_assistant, name='ajax_ai_assistant'),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)