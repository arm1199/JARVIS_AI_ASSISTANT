(() => {
    const container = document.getElementById('calendar-container') || document.getElementById('calendar-tab');
    if (!container) return;

    // Glassmorphism styling for Calendar
    const style = document.createElement('style');
    style.innerHTML = `
        #calendar-container, #calendar-tab {
            font-family: 'Inter', sans-serif;
            background: rgba(255, 255, 255, 0.05);
            backdrop-filter: blur(12px);
            border-radius: 20px;
            padding: 25px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #fff;
            max-width: 1000px;
            margin: 0 auto;
        }
        .cal-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 25px;
            flex-wrap: wrap;
            gap: 15px;
        }
        .cal-title { font-size: 1.5rem; font-weight: 700; margin: 0; }
        .cal-views, .cal-nav { display: flex; gap: 10px; }
        .cal-btn {
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.1);
            padding: 8px 16px;
            border-radius: 10px;
            color: #fff;
            cursor: pointer;
            transition: 0.3s;
        }
        .cal-btn:hover { background: rgba(255, 255, 255, 0.2); }
        .cal-btn.active { background: rgba(124, 92, 255, 0.6); border-color: #7c5cff; }
        
        /* Grid Layouts */
        .cal-grid {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 8px;
        }
        .cal-day-header {
            text-align: center;
            font-size: 0.8rem;
            color: rgba(255, 255, 255, 0.5);
            padding: 10px 0;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .cal-cell {
            background: rgba(255, 255, 255, 0.03);
            aspect-ratio: 1;
            border-radius: 12px;
            padding: 10px;
            min-height: 80px;
            border: 1px solid transparent;
            transition: 0.2s;
            position: relative;
        }
        .cal-cell:hover { background: rgba(255, 255, 255, 0.07); }
        .cal-cell.today { border-color: #7c5cff; background: rgba(124, 92, 255, 0.1); }
        .cal-cell.other-month { opacity: 0.3; }
        .cal-date-num { font-size: 0.9rem; font-weight: 600; margin-bottom: 5px; display: block; }
        
        .cal-events { display: flex; flex-direction: column; gap: 4px; overflow-y: auto; max-height: 60px; }
        .cal-event {
            font-size: 0.7rem;
            padding: 2px 6px;
            border-radius: 4px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            cursor: move;
        }
        
        /* Week/Day View Vertical layout */
        .cal-week-view, .cal-day-view {
            display: grid;
            grid-template-columns: 60px 1fr;
            height: 500px;
            overflow-y: auto;
            border-top: 1px solid rgba(255, 255, 255, 0.1);
        }
        .cal-time-col { display: flex; flex-direction: column; }
        .cal-time-slot { height: 60px; border-bottom: 1px solid rgba(255, 255, 255, 0.05); font-size: 0.7rem; padding: 5px; color: rgba(255, 255, 255, 0.4); }
        .cal-content-grid { display: grid; grid-template-columns: repeat(7, 1fr); position: relative; }
        .cal-day-col { border-right: 1px solid rgba(255, 255, 255, 0.05); position: relative; }
        
        /* Modal */
        .cal-modal {
            position: fixed;
            top: 50%; left: 50%;
            transform: translate(-50%, -50%);
            background: #1a1a2e;
            border: 1px solid rgba(255, 255, 255, 0.2);
            padding: 30px;
            border-radius: 20px;
            z-index: 1000;
            width: 90%; max-width: 400px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        }
        .cal-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.7);
            backdrop-filter: blur(5px);
            z-index: 999;
        }
        .cal-form input, .cal-form select, .cal-form textarea {
            width: 100%;
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #fff;
            padding: 10px;
            border-radius: 8px;
            margin-bottom: 15px;
            outline: none;
        }
        
        .upcoming-panel {
            margin-top: 30px;
            background: rgba(255, 255, 255, 0.03);
            padding: 20px;
            border-radius: 16px;
        }
        .upcoming-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 0;
            border-bottom: 1px solid rgba(255, 255, 255, 0.05);
        }
        
        @media (max-width: 600px) {
            .cal-header { flex-direction: column; align-items: stretch; }
            .cal-cell { min-height: 50px; }
            .cal-events { display: none; }
        }
    `;
    document.head.appendChild(style);

    let currentDate = new Date();
    let viewMode = 'month'; // month, week, day
    let events = JSON.parse(localStorage.getItem('jarwis_events')) || [];

    const saveEvents = () => localStorage.setItem('jarwis_events', JSON.stringify(events));

    const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const render = () => {
        container.innerHTML = `
            <div class="cal-header">
                <h2 class="cal-title">${currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
                <div class="cal-nav">
                    <button class="cal-btn" id="cal-prev">Prev</button>
                    <button class="cal-btn" id="cal-today">Today</button>
                    <button class="cal-btn" id="cal-next">Next</button>
                </div>
                <div class="cal-views">
                    <button class="cal-btn ${viewMode === 'month' ? 'active' : ''}" data-view="month">Month</button>
                    <button class="cal-btn ${viewMode === 'week' ? 'active' : ''}" data-view="week">Week</button>
                    <button class="cal-btn ${viewMode === 'day' ? 'active' : ''}" data-view="day">Day</button>
                </div>
            </div>
            <div id="cal-body"></div>
            <div class="upcoming-panel">
                <h3>Upcoming Events</h3>
                <div id="upcoming-list"></div>
            </div>
        `;

        document.querySelectorAll('.cal-views .cal-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                viewMode = btn.dataset.view;
                render();
            });
        });

        document.getElementById('cal-prev').addEventListener('click', () => {
            if (viewMode === 'month') currentDate.setMonth(currentDate.getMonth() - 1);
            else if (viewMode === 'week') currentDate.setDate(currentDate.getDate() - 7);
            else currentDate.setDate(currentDate.getDate() - 1);
            render();
        });

        document.getElementById('cal-next').addEventListener('click', () => {
            if (viewMode === 'month') currentDate.setMonth(currentDate.getMonth() + 1);
            else if (viewMode === 'week') currentDate.setDate(currentDate.getDate() + 7);
            else currentDate.setDate(currentDate.getDate() + 1);
            render();
        });

        document.getElementById('cal-today').addEventListener('click', () => {
            currentDate = new Date();
            render();
        });

        const calBody = document.getElementById('cal-body');
        if (viewMode === 'month') renderMonthView(calBody);
        else if (viewMode === 'week') renderWeekView(calBody);
        else renderDayView(calBody);

        renderUpcoming();
    };

    const renderMonthView = (el) => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();
        const daysInMonth = getDaysInMonth(year, month);
        const firstDay = getFirstDayOfMonth(year, month);
        
        let html = '<div class="cal-grid">';
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        days.forEach(d => html += `<div class="cal-day-header">${d}</div>`);

        // Empty cells for previous month
        for (let i = 0; i < firstDay; i++) {
            html += '<div class="cal-cell other-month"></div>';
        }

        const today = new Date();
        for (let day = 1; day <= daysInMonth; day++) {
            const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
            const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
            const dayEvents = events.filter(e => e.date === dateStr);

            html += `
                <div class="cal-cell ${isToday ? 'today' : ''}" data-date="${dateStr}">
                    <span class="cal-date-num">${day}</span>
                    <div class="cal-events">
                        ${dayEvents.map(e => `
                            <div class="cal-event" style="background: ${e.color || '#7c5cff'}">
                                ${e.title}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        html += '</div>';
        el.innerHTML = html;

        el.querySelectorAll('.cal-cell[data-date]').forEach(cell => {
            cell.addEventListener('click', () => showEventModal(cell.dataset.date));
        });
    };

    const renderWeekView = (el) => {
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
        
        let html = '<div class="cal-grid">';
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        days.forEach(d => html += `<div class="cal-day-header">${d}</div>`);

        for (let i = 0; i < 7; i++) {
            const date = new Date(startOfWeek);
            date.setDate(startOfWeek.getDate() + i);
            const dateStr = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
            const dayEvents = events.filter(e => e.date === dateStr);
            const isToday = new Date().toDateString() === date.toDateString();

            html += `
                <div class="cal-cell ${isToday ? 'today' : ''}" data-date="${dateStr}">
                    <span class="cal-date-num">${date.getDate()} ${date.toLocaleString('default', { month: 'short' })}</span>
                    <div class="cal-events">
                        ${dayEvents.map(e => `
                            <div class="cal-event" style="background: ${e.color || '#7c5cff'}">
                                ${e.title}
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        html += '</div>';
        el.innerHTML = html;

        el.querySelectorAll('.cal-cell[data-date]').forEach(cell => {
            cell.addEventListener('click', () => showEventModal(cell.dataset.date));
        });
    };

    const renderDayView = (el) => {
        const dateStr = `${currentDate.getFullYear()}-${(currentDate.getMonth() + 1).toString().padStart(2, '0')}-${currentDate.getDate().toString().padStart(2, '0')}`;
        const dayEvents = events.filter(e => e.date === dateStr);
        
        el.innerHTML = `
            <div style="background: rgba(255,255,255,0.03); padding: 20px; border-radius: 12px; min-height: 200px;">
                <h4>Events for ${currentDate.toLocaleDateString()}</h4>
                <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 15px;">
                    ${dayEvents.length ? dayEvents.map(e => `
                        <div class="cal-btn" style="text-align: left; padding: 15px; background: rgba(255,255,255,0.05); display: flex; justify-content: space-between;" onclick="window.editEvent(${e.id})">
                            <span><strong>${e.title}</strong> - ${e.description || 'No description'}</span>
                            <span style="color: ${e.color}">●</span>
                        </div>
                    `).join('') : '<p style="opacity: 0.5;">No events today.</p>'}
                    <button class="cal-btn cal-btn-primary" style="margin-top: 10px;" id="add-day-event">+ Add Event</button>
                </div>
            </div>
        `;
        document.getElementById('add-day-event').addEventListener('click', () => showEventModal(dateStr));
        
        // Expose edit for day view clicks
        window.editEvent = (id) => {
            const ev = events.find(e => e.id === id);
            if (ev) showEventModal(ev.date, ev);
        };
    };

    const showEventModal = (date, eventToEdit = null) => {
        const modalOverlay = document.createElement('div');
        modalOverlay.className = 'cal-modal-overlay';
        const modal = document.createElement('div');
        modal.className = 'cal-modal';
        
        modal.innerHTML = `
            <h3>${eventToEdit ? 'Edit Event' : 'New Event'}</h3>
            <div class="cal-form">
                <input type="text" id="ev-title" placeholder="Event Title" value="${eventToEdit ? eventToEdit.title : ''}">
                <input type="date" id="ev-date" value="${date}">
                <textarea id="ev-desc" placeholder="Description">${eventToEdit ? eventToEdit.description : ''}</textarea>
                <select id="ev-color">
                    <option value="#7c5cff" ${eventToEdit?.color === '#7c5cff' ? 'selected' : ''}>Purple</option>
                    <option value="#2dd4bf" ${eventToEdit?.color === '#2dd4bf' ? 'selected' : ''}>Teal</option>
                    <option value="#ef4444" ${eventToEdit?.color === '#ef4444' ? 'selected' : ''}>Red</option>
                </select>
                <div style="display: flex; gap: 10px;">
                    <button class="cal-btn cal-btn-primary" style="flex: 1;" id="ev-save">Save</button>
                    ${eventToEdit ? '<button class="cal-btn" style="flex: 1; background: #ef4444;" id="ev-delete">Delete</button>' : ''}
                    <button class="cal-btn" style="flex: 1;" id="ev-cancel">Cancel</button>
                </div>
            </div>
        `;

        document.body.appendChild(modalOverlay);
        document.body.appendChild(modal);

        const closeModal = () => {
            modalOverlay.remove();
            modal.remove();
        };

        document.getElementById('ev-cancel').addEventListener('click', closeModal);
        document.getElementById('ev-save').addEventListener('click', () => {
            const title = document.getElementById('ev-title').value;
            const newDate = document.getElementById('ev-date').value;
            const description = document.getElementById('ev-desc').value;
            const color = document.getElementById('ev-color').value;

            if (title.trim()) {
                if (eventToEdit) {
                    const idx = events.indexOf(eventToEdit);
                    events[idx] = { ...eventToEdit, title, date: newDate, description, color };
                } else {
                    events.push({ id: Date.now(), title, date: newDate, description, color });
                }
                saveEvents();
                render();
                closeModal();
            }
        });

        if (eventToEdit) {
            document.getElementById('ev-delete').addEventListener('click', () => {
                const idx = events.indexOf(eventToEdit);
                events.splice(idx, 1);
                saveEvents();
                render();
                closeModal();
            });
        }
    };

    const renderUpcoming = () => {
        const list = document.getElementById('upcoming-list');
        const sorted = [...events].filter(e => new Date(e.date) >= new Date().setHours(0,0,0,0))
                                  .sort((a,b) => new Date(a.date) - new Date(b.date));
        
        if (sorted.length === 0) {
            list.innerHTML = '<p style="opacity: 0.5; font-size:0.9rem;">No upcoming events.</p>';
            return;
        }

        list.innerHTML = sorted.slice(0, 5).map(e => `
            <div class="upcoming-item">
                <div>
                    <strong>${e.title}</strong>
                    <div style="font-size: 0.8rem; opacity: 0.6;">${new Date(e.date).toLocaleDateString()}</div>
                </div>
                <div style="width: 10px; height: 10px; border-radius: 50%; background: ${e.color}"></div>
            </div>
        `).join('');
    };

    render();
})();
