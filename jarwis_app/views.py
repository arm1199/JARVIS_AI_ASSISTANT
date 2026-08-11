from django.shortcuts import render, redirect
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.contrib import messages
import json
import traceback
import google.generativeai as genai
from google.api_core.exceptions import ResourceExhausted
from django.conf import settings
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth import update_session_auth_hash
from django.contrib.auth.forms import PasswordChangeForm
from .models import UserProfile   # add at top
from django.contrib.auth.models import User
from django.views.decorators.http import require_POST, require_GET
from .models import TodoItem
from .models import PomodoroSession, ActivePomodoro
from django.utils import timezone
from .models import Book, LikedBook, RecentlyViewedBook
from openai import OpenAI
from groq import Groq
from .rag import get_relevant_context
import subprocess
from .models import CalendarEvent
import os


# ---------- Existing page views ----------
# ---------- Page views ----------
def index(request):
    return render(request, 'landing/index.html')

def validate_ufar_email(email):
    if not email.endswith('@etud.ufar.am'):
        raise ValueError('Only @etud.ufar.am email addresses are allowed.')

@login_required(login_url='login')   # <-- PROTECTED
def jarwis(request):
    return render(request, 'jarwis_app/jarwis.html')

def login_view(request):
    if request.user.is_authenticated:
        return redirect('jarwis')
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            username = form.cleaned_data.get('username')
            password = form.cleaned_data.get('password')
            user = authenticate(username=username, password=password)
            if user is not None:
                login(request, user)
                return redirect('jarwis')
        messages.error(request, 'Invalid username or password.')
    else:
        form = AuthenticationForm()
    return render(request, 'jarwis_app/login.html', {'form': form})






@login_required
def change_password(request):
    if request.method == 'POST':
        form = PasswordChangeForm(request.user, request.POST)
        if form.is_valid():
            user = form.save()
            update_session_auth_hash(request, user)  # keep user logged in
            messages.success(request, 'Your password was successfully updated!')
            return redirect('profile')
        else:
            for error in form.errors.values():
                messages.error(request, error)
    return redirect('profile')

@login_required
def logout_view(request):
    logout(request)
    return redirect('index')


@login_required
def profile_view(request):
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    if request.method == 'POST':
        new_username = request.POST.get('username', '').strip()
        error = None

        # Validate username uniqueness (if changed)
        if new_username != request.user.username:
            if User.objects.filter(username=new_username).exists():
                error = 'Username already taken. Please choose another.'
            elif len(new_username) < 3:
                error = 'Username must be at least 3 characters.'
            else:
                request.user.username = new_username

        if error:
            messages.error(request, error)
        else:
            request.user.save()
            messages.success(request, 'Username updated successfully.')

        return redirect('profile')

    return render(request, 'jarwis_app/profile.html', {'user': request.user, 'profile': profile})



def register_view(request):
    if request.user.is_authenticated:
        return redirect('jarwis')
    if request.method == 'POST':
        # Get the university email (the only email field in the form)
        university_email = request.POST.get('university_email', '').strip()
        # Validate email domain
        try:
            validate_ufar_email(university_email)
        except ValueError as e:
            messages.error(request, str(e))
            return render(request, 'jarwis_app/register.html', {'form': UserCreationForm()})

        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.email = university_email   # Use university email as user's email
            user.save()
            # Create UserProfile with the same email
            UserProfile.objects.create(
                user=user,
                university_email=university_email
            )
            login(request, user)
            return redirect('jarwis')
        else:
            for error in form.errors.values():
                messages.error(request, error)
    else:
        form = UserCreationForm()
    return render(request, 'jarwis_app/register.html', {'form': form})








@require_GET
@login_required
def events_list(request):
    events = CalendarEvent.objects.filter(user=request.user).order_by('event_date')
    data = [{
        'id': e.id,
        'title': e.title,
        'event_date': e.event_date.isoformat(),
    } for e in events]
    return JsonResponse({'events': data})

@csrf_exempt
@require_POST
@login_required
def events_add(request):
    try:
        data = json.loads(request.body)
        title = data.get('title', '').strip()
        event_date = data.get('event_date')
        if not title or not event_date:
            return JsonResponse({'error': 'Missing title or date'}, status=400)
        event = CalendarEvent.objects.create(
            user=request.user,
            title=title,
            event_date=event_date
        )
        return JsonResponse({'id': event.id, 'message': 'Event added'})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)

@csrf_exempt
@require_POST
@login_required
def events_delete(request, event_id):
    try:
        event = CalendarEvent.objects.get(id=event_id, user=request.user)
        event.delete()
        return JsonResponse({'success': True})
    except CalendarEvent.DoesNotExist:
        return JsonResponse({'error': 'Event not found'}, status=404)

@login_required
def events_from_c(request):
    user_id = request.user.id
    try:
        cwd = settings.BASE_DIR
        exe_path = os.path.join(cwd, 'c_components', 'event_reader')
        result = subprocess.run(
            [exe_path, str(user_id)],
            capture_output=True,
            text=True,
            check=True,
            cwd=cwd
        )
        print("C stdout:", repr(result.stdout))
        print("C stderr:", repr(result.stderr))
        events = json.loads(result.stdout)
        return JsonResponse(events, safe=False)
    except subprocess.CalledProcessError as e:
        print("C error (stderr):", e.stderr)
        return JsonResponse({'error': e.stderr}, status=500)
    except json.JSONDecodeError as e:
        print("JSON decode error:", e, "stdout:", repr(result.stdout))
        return JsonResponse({'error': 'Invalid JSON from C program'}, status=500)
    except Exception as e:
        print("Unexpected error:", e)
        return JsonResponse({'error': str(e)}, status=500)






# to-do
@require_GET
@login_required
def todo_list(request):
    todos = TodoItem.objects.filter(user=request.user)
    data = [{'id': t.id, 'title': t.title, 'priority': t.priority, 'completed': t.completed} for t in todos]
    return JsonResponse({'todos': data})

@require_POST
@login_required
def todo_add(request):
    try:
        data = json.loads(request.body)
        title = data.get('title', '').strip()
        priority = data.get('priority', 'medium')
        if not title:
            return JsonResponse({'error': 'Title is required'}, status=400)
        todo = TodoItem.objects.create(user=request.user, title=title, priority=priority)
        return JsonResponse({'id': todo.id})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)

@require_POST
@login_required
def todo_toggle(request, todo_id):
    try:
        todo = TodoItem.objects.get(id=todo_id, user=request.user)
        todo.completed = not todo.completed
        todo.save()
        return JsonResponse({'success': True})
    except TodoItem.DoesNotExist:
        return JsonResponse({'error': 'Todo not found'}, status=404)

@require_POST
@login_required
def todo_delete(request, todo_id):
    try:
        todo = TodoItem.objects.get(id=todo_id, user=request.user)
        todo.delete()
        return JsonResponse({'success': True})
    except TodoItem.DoesNotExist:
        return JsonResponse({'error': 'Todo not found'}, status=404)






# PomodoroSession
@require_GET
@login_required
def pomodoro_list(request):
    sessions = PomodoroSession.objects.filter(user=request.user)
    data = [{
        'date': s.date.isoformat(),
        'duration': s.duration,
        'focusTime': s.focus_time,
        'mode': s.mode,
    } for s in sessions]
    return JsonResponse({'sessions': data})

@csrf_exempt
@require_POST
@login_required
def pomodoro_add(request):
    try:
        data = json.loads(request.body)
        duration = data.get('duration')
        focus_time = data.get('focusTime')
        mode = data.get('mode', 'work')
        # Validate
        if duration is None or focus_time is None:
            return JsonResponse({'error': 'Missing duration or focusTime'}, status=400)
        session = PomodoroSession.objects.create(
            user=request.user,
            duration=duration,
            focus_time=focus_time,
            mode=mode
        )
        return JsonResponse({'id': session.id})
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)




@require_GET
@login_required
def pomodoro_active(request):
    active = ActivePomodoro.objects.filter(user=request.user).first()
    if active:
        if active.is_running:
            elapsed = (timezone.now() - active.start_time).total_seconds()
            remaining = max(0, int(active.duration_seconds - elapsed))
        else:
            remaining = active.remaining_seconds
        return JsonResponse({
            'exists': True,
            'mode': active.mode,
            'remaining_seconds': remaining,          # already integer
            'is_running': active.is_running,
            'duration_seconds': active.duration_seconds,
            'start_time': active.start_time.isoformat(),
        })
    return JsonResponse({'exists': False})

@csrf_exempt
@require_POST
@login_required
def pomodoro_start(request):
    data = json.loads(request.body)
    mode = data.get('mode', 'work')
    duration_seconds = data.get('duration_seconds', 25 * 60)
    # Delete any existing active session
    ActivePomodoro.objects.filter(user=request.user).delete()
    # Create new active session
    active = ActivePomodoro.objects.create(
        user=request.user,
        mode=mode,
        duration_seconds=duration_seconds,
        is_running=True,
        start_time=timezone.now()
    )
    return JsonResponse({
        'mode': active.mode,
        'remaining_seconds': duration_seconds,
        'is_running': True
    })


@csrf_exempt
@require_POST
@login_required
def pomodoro_pause(request):
    active = ActivePomodoro.objects.filter(user=request.user).first()
    if not active:
        return JsonResponse({'error': 'No active timer'}, status=400)

    if active.is_running:
        elapsed = (timezone.now() - active.start_time).total_seconds()
        remaining = max(0, int(active.duration_seconds - elapsed))
        active.is_running = False
        active.remaining_seconds = remaining
        active.save(update_fields=['is_running', 'remaining_seconds'])

    return JsonResponse({
        'remaining_seconds': active.remaining_seconds,
        'is_running': False
    })


@csrf_exempt
@require_POST
@login_required
def pomodoro_resume(request):
    active = ActivePomodoro.objects.filter(user=request.user).first()
    if not active:
        return JsonResponse({'error': 'No active timer'}, status=400)

    # Remove the is_running check - just resume whatever state it's in
    active.start_time = timezone.now()
    active.duration_seconds = active.remaining_seconds or active.duration_seconds
    active.is_running = True
    active.remaining_seconds = None
    active.save(update_fields=['start_time', 'duration_seconds', 'is_running', 'remaining_seconds'])

    return JsonResponse({
        'remaining_seconds': active.duration_seconds,
        'is_running': True
    })

@csrf_exempt
@require_POST
@login_required
def pomodoro_reset(request):
    ActivePomodoro.objects.filter(user=request.user).delete()
    return JsonResponse({'success': True})

@csrf_exempt
@require_POST
@login_required
def pomodoro_complete(request):
    # Called when timer reaches 0 on the client
    active = ActivePomodoro.objects.filter(user=request.user).first()
    if not active:
        return JsonResponse({'error': 'No active timer'}, status=400)
    # Record the completed session
    PomodoroSession.objects.create(
        user=request.user,
        duration=active.duration_seconds // 60,  # convert to minutes
        focus_time=active.duration_seconds // 60,
        mode=active.mode
    )
    # Delete active session
    active.delete()
    return JsonResponse({'success': True})







# ---------- Library API ----------

@require_GET
@login_required
def books_list(request):
    books = list(Book.objects.all().values(
        'id', 'title', 'author', 'category', 'emoji', 'colors', 'pdf_file', 'description'
    ))
    for book in books:
        raw_path = book.pop('pdf_file')  # e.g. "pdfs/yourbook.pdf"
        if raw_path:
            book['file'] = request.build_absolute_uri(settings.MEDIA_URL + raw_path)
        else:
            book['file'] = ''
    return JsonResponse({'books': books})

@require_GET
@login_required
def liked_books(request):
    liked_ids = LikedBook.objects.filter(user=request.user).values_list('book_id', flat=True)
    return JsonResponse({'liked': list(liked_ids)})

@require_POST
@login_required
def toggle_like(request, book_id):
    try:
        book = Book.objects.get(id=book_id)
    except Book.DoesNotExist:
        return JsonResponse({'error': 'Book not found'}, status=404)
    liked, created = LikedBook.objects.get_or_create(user=request.user, book=book)
    if not created:
        liked.delete()
    return JsonResponse({'liked': created})




# Recent, created = RecentlyViewedBook.objects.get_or_create(...)
# if not created:
#     Recent.save()  # ← auto_now_add never updates, only auto_now does
@require_POST
@login_required
def record_recent(request, book_id):
    try:
        book = Book.objects.get(id=book_id)
    except Book.DoesNotExist:
        return JsonResponse({'error': 'Book not found'}, status=404)
    # Upsert: update viewed_at
    Recent, created = RecentlyViewedBook.objects.get_or_create(user=request.user, book=book)
    if not created:
        Recent.save()  # updates viewed_at (auto_now_add)
    return JsonResponse({'success': True})

@require_GET
@login_required
def recent_books(request):
    recents = RecentlyViewedBook.objects.filter(user=request.user).order_by('-viewed_at').values_list('book_id', flat=True)
    return JsonResponse({'recent': list(recents)})




# # ---------- AJAX Tab Views ----------
# def ajax_library(request):
#     return render(request, 'jarwis_app/sections/library.html')
#
#
# def ajax_todo(request):
#     return render(request, 'jarwis_app/sections/to_do.html')
#
#
# def ajax_pomodoro(request):
#     return render(request, 'jarwis_app/sections/pomodoro.html')
#
#
# def ajax_calendar(request):
#     return render(request, 'jarwis_app/sections/calendar.html')
#
#
# def ajax_gaming(request):
#     return render(request, 'jarwis_app/sections/gaming.html')
#
#
# def ajax_ai_assistant(request):
#     return render(request, 'jarwis_app/sections/ai_assistant.html')
#





# ---------- AI Assistant ----------



@csrf_exempt
@login_required
def ai_chat(request):
    if request.method != "POST":
        return JsonResponse({"error": "Only POST allowed"}, status=405)

    try:
        body = json.loads(request.body)
        user_message = body.get("message", "")
        history = body.get("history", [])
    except json.JSONDecodeError:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    # Retrieve relevant context from your UFAR data file
    context = get_relevant_context(user_message, top_k=6)
    if not context:
        context = "No specific UFAR information found for this query."

    # Build the system prompt (same for all APIs)
    system_prompt = f"""
You are Jarvis, the AI assistant for UFAR students.

**STEP 1: DETERMINE QUESTION TOPIC**
- If the question is NOT about UFAR (e.g., iPhone price, weather), go to STEP 2.
- If the question IS about UFAR (admissions, tuition, faculties), go to STEP 3.

**STEP 2: NON-UFAR QUESTIONS**
- Start with a short, varied disclaimer (e.g., "I'm your campus assistant, but here's what I found...")
- Then answer using your general knowledge. Do NOT use the data below.

**STEP 3: UFAR-RELATED QUESTIONS**
- Answer based ONLY on the data below. If answer not present, say: "I don't have that information."
- Never mention the data source.

=== UFAR DATA ===
{context}
=== END OF DATA ===

Rules:
- Answer in the same language as the user.
- Be friendly and professional.
- Never say "I don't know".
"""

    # Helper to build message list (for Groq, DeepSeek, OpenAI)
    def build_messages():
        messages = [{"role": "system", "content": system_prompt}]
        for item in history:
            messages.append({"role": item["role"], "content": item["text"]})
        messages.append({"role": "user", "content": user_message})
        return messages

    # ----- 1. Try DeepSeek -----
    try:
        print("Attempting DeepSeek...")
        deepseek_client = OpenAI(
            api_key=settings.DEEPSEEK_API_KEY,
            base_url="https://api.deepseek.com"
        )
        response = deepseek_client.chat.completions.create(
            model="deepseek-chat",
            messages=build_messages(),
            temperature=0.7,
            max_tokens=1024,
        )
        reply = response.choices[0].message.content
        return JsonResponse({"reply": reply})
    except Exception as deepseek_error:
        print(f"DeepSeek error: {deepseek_error}. Falling back to Groq.")

        # ----- 2. Fallback to Groq -----
        try:
            groq_client = Groq(api_key=settings.GROQ_API_KEY)
            groq_messages = build_messages()
            groq_response = groq_client.chat.completions.create(
                messages=groq_messages,
                model="llama-3.3-70b-versatile",  # or "mixtral-8x7b-32768"
                temperature=0.7,
                max_tokens=1024,
            )
            reply = groq_response.choices[0].message.content
            return JsonResponse({"reply": reply})
        except Exception as groq_error:
            print(f"Groq error: {groq_error}. Falling back to Gemini.")

            # ----- 3. Last resort: Gemini -----
            try:
                genai.configure(api_key=settings.GEMINI_API_KEY)
                model = genai.GenerativeModel(
                    model_name="gemini-1.5-flash",
                    system_instruction=system_prompt
                )
                # Build Gemini history format
                gemini_history = []
                for item in history:
                    role = "user" if item["role"] == "user" else "model"
                    gemini_history.append({"role": role, "parts": [item["text"]]})
                chat = model.start_chat(history=gemini_history)
                response = chat.send_message(user_message)
                return JsonResponse({"reply": response.text})
            except ResourceExhausted:
                return JsonResponse({
                    "reply": "⚠️ All AI services are temporarily unavailable due to high demand. Please try again in a minute."
                }, status=429)
            except Exception as gemini_error:
                traceback.print_exc()
                return JsonResponse({
                    "reply": "The AI assistant is currently unavailable. Please try again later."
                }, status=500)