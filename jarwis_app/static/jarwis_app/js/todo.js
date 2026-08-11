const todoInput     = document.getElementById('todoInput');
const todoPriority  = document.getElementById('todoPriority');
const addTodoBtn    = document.getElementById('addTodoBtn');
const todoList      = document.getElementById('todoList');
const dashTodoCount = document.getElementById('dashTodoCount');

const PRIORITY_ICON = { low: '🟢', medium: '🟡', high: '🔴' };

let allTodos       = [];
let activeFilter   = 'all';

// ── CSRF ─────────────────────────────────────────────────────


// ── Filter logic ─────────────────────────────────────────────
function applyFilter(todos) {
    switch (activeFilter) {
        case 'high':   return todos.filter(t => t.priority === 'high');
        case 'medium': return todos.filter(t => t.priority === 'medium');
        case 'low':    return todos.filter(t => t.priority === 'low');
        case 'done':   return todos.filter(t => t.completed);
        case 'active': return todos.filter(t => !t.completed);
        default:       return todos;
    }
}

// ── Render ────────────────────────────────────────────────────
function renderTodos() {
    const filtered = applyFilter(allTodos);
    todoList.innerHTML = '';

    if (!filtered.length) {
        todoList.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:1rem;">
            ${allTodos.length ? 'No tasks match this filter.' : 'No tasks yet. Add one above!'}
        </p>`;
        if (dashTodoCount) dashTodoCount.innerText = allTodos.filter(t => !t.completed).length;
        return;
    }

    // Sort: incomplete first → priority order
    const order = { high: 0, medium: 1, low: 2 };
    filtered.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return order[a.priority] - order[b.priority];
    });

    filtered.forEach(todo => {
        const item = document.createElement('div');
        item.className = `list-item ${todo.completed ? 'done' : ''}`;
        item.innerHTML = `
            <span style="display:flex;align-items:center;gap:0.5rem;">
                <span>${PRIORITY_ICON[todo.priority] || '🟡'}</span>
                <span>
                    ${escapeHtml(todo.title)}
                </span>
            </span>
            <div style="display:flex;gap:0.4rem;">
                <button class="btn btn-ghost" style="padding:0.4rem 0.8rem;font-size:0.8rem;"
                    onclick="toggleTodo(${todo.id}, this)">
                    ${todo.completed ? 'Undo' : 'Done'}
                </button>
                <button class="btn btn-danger" style="padding:0.4rem 0.8rem;font-size:0.8rem;"
                    onclick="deleteTodo(${todo.id}, this)">✕</button>
            </div>
        `;
        todoList.appendChild(item);
    });

    if (dashTodoCount) dashTodoCount.innerText = allTodos.filter(t => !t.completed).length;
}

// Helper to escape HTML (prevents XSS)
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

// ── Load from server ──────────────────────────────────────────
async function loadTodos() {
    try {
        const res  = await fetch('/api/todos/');
        const data = await res.json();
        allTodos   = data.todos;
        renderTodos();
    } catch (err) {
        todoList.innerHTML = '<p style="color:#f43f5e;text-align:center;">Failed to load tasks.</p>';
    }
}

// ── Add ───────────────────────────────────────────────────────
addTodoBtn.onclick = async () => {
    const title = todoInput.value.trim();
    if (!title) return;
    addTodoBtn.disabled = true;
    try {
        const res = await fetch('/api/todos/add/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken'),
            },
            body: JSON.stringify({ title, priority: todoPriority.value }),
        });
        if (res.ok) {
            todoInput.value = '';
            await loadTodos();
        }
    } finally {
        addTodoBtn.disabled = false;
    }
};

todoInput.addEventListener('keydown', e => { if (e.key === 'Enter') addTodoBtn.click(); });

// ── Toggle ────────────────────────────────────────────────────
window.toggleTodo = async (id, btn) => {
    btn.disabled = true;
    await fetch(`/api/todos/${id}/toggle/`, {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
    });
    await loadTodos();
};

// ── Delete ────────────────────────────────────────────────────
window.deleteTodo = async (id, btn) => {
    btn.disabled = true;
    await fetch(`/api/todos/${id}/delete/`, {
        method: 'POST',
        headers: { 'X-CSRFToken': getCookie('csrftoken') },
    });
    await loadTodos();
};

// ── Filter pills ──────────────────────────────────────────────
document.querySelectorAll('#todo .lib-pill').forEach(pill => {
    pill.addEventListener('click', () => {
        document.querySelectorAll('#todo .lib-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        activeFilter = pill.dataset.filter;
        renderTodos();
    });
});

// ── Init ──────────────────────────────────────────────────────
loadTodos();