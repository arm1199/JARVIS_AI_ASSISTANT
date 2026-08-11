# 🧠 JARVIS

**JARVIS** is a Django-based web assistant designed to help students stay organized, focused, and productive from one place.  
It combines a clean dashboard, study tools, task management, calendar features, and AI-style assistance in a modern interface.

> Named after the iconic AI assistant, JARVIS centralizes your daily workflow, learning resources, and productivity tools.

---

## ✨ Features

- **Dashboard** — overview of tasks, events, and activity
- **AI Assistant** — chat-style assistant interface (API-ready)
- **Digital Library** — manage and browse study materials (PDFs, etc.)
- **Pomodoro Timer** — focus sessions with break cycles
- **To-Do List** — task management with priorities
- **Calendar** — create and track events
- **User System** — authentication, profiles
- **Landing Page** — public entry point

---

## 🛠 Tech Stack

- **Backend:** Django (Python)
- **Frontend:** HTML, CSS, JavaScript
- **Database:** SQLite (dev) / PostgreSQL (prod optional)
- **Auth:** Django built-in authentication
- **Static Files:** CSS, JS, images, PDFs

---

## 📁 Project Structure

```
jarwis_app/
├── migrations/
├── static/
│   └── jarwis_app/
│       ├── css/
│       ├── images/
│       ├── js/
│       └── pdfs/
├── templates/
│   ├── jarwis_app/
│   │   ├── sections/
│   │   ├── calendar_component.html
│   │   ├── jarwis.html
│   │   ├── login.html
│   │   ├── profile.html
│   │   └── register.html
│   └── landing/
│       └── index.html
├── admin.py
├── apps.py
├── models.py
├── tests.py
├── urls.py
└── views.py

jarwis_project/
├── asgi.py
├── settings.py
├── urls.py
└── wsgi.py

manage.py
db.sqlite3
.env
.gitignore
README.md
requirements.txt
```

---

## 🧩 Database Models

### 1. User (Django Built-in)

- Stores authentication data: username, email, password, first/last name, active status, date joined, last login
- Connected to `UserProfile` via one-to-one relationship

---

### 2. UserProfile

- `user` — One-to-one link to User (`user.profile`)
- `university_email` — Must end with `@etud.ufar.am` (validated)
- `avatar` — Optional image (`avatars/`)
- `created_at` — Timestamp

---

### 3. Book

- `title`, `author`
- `category` — programming, mathematics, motivation, languages, science
- `emoji` — default 📖
- `colors` — JSON (2 colors for gradient UI)
- `pdf_file` — uploaded file
- `description` — optional

---

### 4. LikedBook

- `user` — FK to User
- `book` — FK to Book
- `liked_at`
- Unique: one like per user per book

---

### 5. RecentlyViewedBook

- `user` — FK to User
- `book` — FK to Book
- `viewed_at`
- Unique per user-book pair
- Ordered by most recent

---

### 6. TodoItem

- `user` — FK to User
- `title`
- `completed` — boolean
- `priority` — low / medium / high
- `created_at`
- Ordered newest first

---

### 7. PomodoroSession

- `user` — FK to User
- `date` — auto-set
- `duration` — minutes
- `focus_time`
- `mode` — work / short break / long break
- Ordered newest first

---

### 8. CalendarEvent

- `user` — FK to User
- `title`
- `event_date`
- `created_at`
- Ordered by event date

---

### 9. AIMessage

- `user` — FK to User
- `role` — user / assistant
- `content`
- `created_at`
- Ordered oldest first

---

## 🔗 Relationships

- **One-to-One**
  - User → UserProfile

- **One-to-Many**
  - User → TodoItem
  - User → PomodoroSession
  - User → CalendarEvent
  - User → AIMessage

- **Many-to-Many (via tables)**
  - User ←→ Book through:
    - LikedBook
    - RecentlyViewedBook

---

## ⚠️ Cascade Behavior

All foreign keys use:

```
on_delete=models.CASCADE
```

If a user is deleted, all related data is also deleted:
- todos
- pomodoro sessions
- events
- AI messages
- liked books
- recently viewed books

---

## 🚀 Setup

### 1. Clone repo
```bash
git clone <your-repo-url>
cd <project-folder>
```

### 2. Virtual environment
```bash
python -m venv venv
source venv/bin/activate
```

**Windows:**
```bash
venv\Scripts\activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Migrate database
```bash
python manage.py makemigrations
python manage.py migrate
```

### 5. Create admin
```bash
python manage.py createsuperuser
```

### 6. Run server
```bash
python manage.py runserver
```

Open:
```
http://127.0.0.1:8000/
```

---

## ⚙️ Environment Variables

Create `.env` file:

```
SECRET_KEY=your-secret-key
DEBUG=True
```

---

## 📄 License

This project is for educational and personal use unless specified otherwise.