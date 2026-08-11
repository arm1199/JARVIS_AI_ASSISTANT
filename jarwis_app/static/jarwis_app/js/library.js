// ========== LIBRARY STATE ==========
let allBooks = [];
let likedBooksSet = new Set();
let recentBooksList = [];
let libActiveCat = 'all';
let libSearchQ = '';
let libSortMode = 'default';

// ========== CSRF Helper (shared, but defined here if not already) ==========
function getCSRF() {
    let value = null;
    document.cookie.split(';').forEach(c => {
        const trimmed = c.trim();
        if (trimmed.startsWith('csrftoken='))
            value = decodeURIComponent(trimmed.slice('csrftoken='.length));
    });
    return value;
}

// ========== API CALLS ==========
async function fetchBooks() {
    try {
        const res = await fetch('/api/books/');
        const data = await res.json();
        // Normalize: backend returns pdf_file as URL, map to .file for use in JS
        allBooks = data.books.map(b => ({
            ...b,
            file: b.file || b.pdf_file   // support both field names
        }));
    } catch (err) {
        console.error('Failed to fetch books:', err);
        allBooks = [];
    }
}

async function fetchLiked() {
    try {
        const res = await fetch('/api/books/liked/');
        const data = await res.json();
        likedBooksSet = new Set(data.liked);
    } catch (err) {
        console.error('Failed to fetch liked books:', err);
        likedBooksSet = new Set();
    }
}

async function fetchRecent() {
    try {
        const res = await fetch('/api/books/recent/');
        const data = await res.json();
        recentBooksList = data.recent;
    } catch (err) {
        console.error('Failed to fetch recent books:', err);
        recentBooksList = [];
    }
}

async function toggleLike(bookId) {
    try {
        const res = await fetch(`/api/books/like/${bookId}/`, {
            method: 'POST',
            headers: { 'X-CSRFToken': getCSRF() }
        });
        const data = await res.json();
        if (data.liked) {
            likedBooksSet.add(bookId);
        } else {
            likedBooksSet.delete(bookId);
        }
        renderLibrary();
        renderDashRecent();
    } catch (err) {
        console.error('Failed to toggle like:', err);
    }
}

async function recordRecent(bookId) {
    try {
        await fetch(`/api/books/recent/${bookId}/`, {
            method: 'POST',
            headers: { 'X-CSRFToken': getCSRF() }
        });
        await fetchRecent();
    } catch (err) {
        console.error('Failed to record recent:', err);
    }
}

// ========== FILTERING & SORTING ==========
function getFilteredBooks() {
    let books = [...allBooks];

    if (libActiveCat === 'liked') {
        books = books.filter(b => likedBooksSet.has(b.id));
    } else if (libActiveCat === 'recent') {
        books = books.filter(b => recentBooksList.includes(b.id));
        books.sort((a, b) => recentBooksList.indexOf(a.id) - recentBooksList.indexOf(b.id));
        if (libSearchQ) {
            const q = libSearchQ.toLowerCase();
            books = books.filter(b =>
                b.title.toLowerCase().includes(q) ||
                b.author.toLowerCase().includes(q) ||
                b.category.includes(q)
            );
        }
        return books;
    } else if (libActiveCat !== 'all') {
        books = books.filter(b => b.category === libActiveCat);
    }

    if (libSearchQ) {
        const q = libSearchQ.toLowerCase();
        books = books.filter(b =>
            b.title.toLowerCase().includes(q) ||
            b.author.toLowerCase().includes(q) ||
            b.category.includes(q)
        );
    }

    if (libSortMode === 'az') books.sort((a, b) => a.title.localeCompare(b.title));
    else if (libSortMode === 'za') books.sort((a, b) => b.title.localeCompare(a.title));
    else if (libSortMode === 'liked') books.sort((a, b) => likedBooksSet.has(b.id) - likedBooksSet.has(a.id));
    else if (libSortMode === 'recent') books.sort((a, b) => {
        const ai = recentBooksList.indexOf(a.id);
        const bi = recentBooksList.indexOf(b.id);
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
    });

    return books;
}

// ========== RENDER LIBRARY GRID ==========
function renderLibrary() {
    const books = getFilteredBooks();
    const grid = document.getElementById('libBookGrid');
    const noRes = document.getElementById('libNoResults');
    const count = document.getElementById('libResultCount');
    if (!grid) return;

    grid.innerHTML = '';
    if (count) count.textContent = `${books.length} book${books.length !== 1 ? 's' : ''} found`;

    if (!books.length) {
        if (noRes) noRes.style.display = 'block';
        return;
    }
    if (noRes) noRes.style.display = 'none';

    books.forEach(book => {
        const isLiked = likedBooksSet.has(book.id);
        const isRecent = recentBooksList.includes(book.id);
        const card = document.createElement('div');
        card.className = 'lib-book-card';
        card.innerHTML = `
            ${isRecent ? '<span class="lib-badge-recent">Recently Viewed</span>' : ''}
            ${isLiked ? '<span class="lib-badge-liked">❤</span>' : ''}
            <div class="lib-book-cover" style="background:linear-gradient(135deg,${book.colors[0]},${book.colors[1]})">
                <span style="position:relative;z-index:1">${book.emoji}</span>
            </div>
            <div class="lib-book-info">
                <span class="lib-book-tag">${book.category}</span>
                <p class="lib-book-title">${book.title}</p>
                <p class="lib-book-author">${book.author}</p>
            </div>
            <div class="lib-book-actions">
                <a class="lib-btn-dl" href="${book.file}" download="${book.title}.pdf">⬇ Download</a>
                <button class="lib-btn-like ${isLiked ? 'liked' : ''}" data-id="${book.id}">${isLiked ? '❤' : '♡'}</button>
            </div>
        `;

        // Click card → open modal (but not if clicking download or like)
        card.addEventListener('click', e => {
            if (e.target.closest('.lib-btn-like') || e.target.closest('.lib-btn-dl')) return;
            openLibModal(book);
        });

        // Like button
        card.querySelector('.lib-btn-like').addEventListener('click', async e => {
            e.stopPropagation();
            await toggleLike(book.id);
        });

        grid.appendChild(card);
    });
}

// ========== BOOK MODAL ==========
async function openLibModal(book) {
    if (!book) return;
    await recordRecent(book.id);
    const isLiked = likedBooksSet.has(book.id);

    const coverDiv = document.getElementById('libModalCover');
    coverDiv.style.cssText = `background:linear-gradient(135deg,${book.colors[0]},${book.colors[1]});font-size:4rem;display:flex;align-items:center;justify-content:center;border-radius:12px;`;
    coverDiv.textContent = book.emoji;

    document.getElementById('libModalTag').textContent = book.category;
    document.getElementById('libModalTitle').textContent = book.title;
    document.getElementById('libModalAuthor').textContent = `by ${book.author}`;
    document.getElementById('libModalDesc').textContent = book.description || 'No description available.';

    // Fix download — set both href and download attribute
    const dlBtn = document.getElementById('libModalDownload');
    dlBtn.href = book.file;
    dlBtn.setAttribute('download', `${book.title}.pdf`);

    const likeBtn = document.getElementById('libModalLike');
    likeBtn.textContent = isLiked ? '❤ Liked' : '♡ Like';
    likeBtn.className = isLiked ? 'btn' : 'btn btn-ghost';
    likeBtn.style.color = isLiked ? '#f43f5e' : '';
    likeBtn.onclick = async () => {
        await toggleLike(book.id);
        openLibModal(book);  // re-render modal with updated like state
    };

    document.getElementById('libModal').style.display = 'flex';
    renderLibrary();
    renderDashRecent();
}

// ========== RENDER DASHBOARD RECENT BOOKS ==========
function renderDashRecent() {
    const recentIds = recentBooksList.slice(0, 5);
    const books = recentIds.map(id => allBooks.find(b => b.id === id)).filter(Boolean);
    const grid = document.getElementById('dashRecentBooks');
    const empty = document.getElementById('dashRecentEmpty');
    const cnt = document.getElementById('dashLibCount');

    if (cnt) cnt.textContent = likedBooksSet.size;

    if (!books.length) {
        if (grid) grid.style.display = 'none';
        if (empty) empty.style.display = 'block';
        return;
    }
    if (grid) grid.style.display = 'grid';
    if (empty) empty.style.display = 'none';

    grid.innerHTML = books.map((book, idx) => {
        const isLiked = likedBooksSet.has(book.id);
        const rankCls = idx === 0 ? 'rank-1' : idx === 1 ? 'rank-2' : idx === 2 ? 'rank-3' : '';
        return `
            <div class="dash-book-card" onclick="openLibModal(allBooks.find(b => b.id === ${book.id}))">
                <span class="dash-rank-dot ${rankCls}">${idx + 1}</span>
                ${isLiked ? '<span class="dash-liked-dot">❤</span>' : ''}
                <div class="dash-book-cover" style="background:linear-gradient(135deg,${book.colors[0]},${book.colors[1]})">
                    <span style="position:relative;z-index:1;font-size:2.8rem;">${book.emoji}</span>
                </div>
                <div class="dash-book-meta">
                    <div class="dash-book-cat">${book.category}</div>
                    <p class="dash-book-title">${book.title}</p>
                    <p class="dash-book-author">${book.author}</p>
                </div>
                <div class="dash-book-footer">
                    <a class="dash-dl-btn" href="${book.file}" download="${book.title}.pdf" onclick="event.stopPropagation()">⬇ Save</a>
                    <button class="dash-open-btn" onclick="event.stopPropagation();switchTab('library')">Browse</button>
                </div>
            </div>
        `;
    }).join('');
}

// ========== EVENT LISTENERS ==========
document.getElementById('libModalClose').onclick = () => {
    document.getElementById('libModal').style.display = 'none';
};
document.getElementById('libModal').addEventListener('click', e => {
    if (e.target === document.getElementById('libModal'))
        document.getElementById('libModal').style.display = 'none';
});
document.getElementById('libSearchMain').addEventListener('input', e => {
    libSearchQ = e.target.value;
    renderLibrary();
});
document.getElementById('libSort').addEventListener('change', e => {
    libSortMode = e.target.value;
    renderLibrary();
});
document.querySelectorAll('#libCategoryPills .lib-pill').forEach(pill => {
    pill.addEventListener('click', () => {
        document.querySelectorAll('#libCategoryPills .lib-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        libActiveCat = pill.dataset.cat;
        renderLibrary();
    });
});

// ========== INIT ==========
(async function initLibrary() {
    await fetchBooks();
    await fetchLiked();
    await fetchRecent();
    renderLibrary();
    renderDashRecent();
})();