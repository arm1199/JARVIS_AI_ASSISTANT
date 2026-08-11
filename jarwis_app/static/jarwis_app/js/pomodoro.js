console.log('Pomodoro script loaded (persistent)');


// ========== DOM Elements ==========
const pomoToggleBtn = document.getElementById('pomodoroToggle');
const resetBtn = document.getElementById('pomodoroReset');
const pomoDisplay = document.getElementById('pomodoroTime');
const modeTabs = document.querySelectorAll('.mode-tabs button');

// ========== Global State ==========
let activeTimerId = null;
let remainingSeconds = 25 * 60;
let currentMode = 'work';
let isRunning = false;

// ========== Helper: Update Display ==========
function updateDisplay(seconds) {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    if (pomoDisplay) pomoDisplay.innerText = `${mins}:${secs}`;
}

// ========== Stop Local Interval ==========
function stopLocalTimer() {
    if (activeTimerId) {
        clearInterval(activeTimerId);
        activeTimerId = null;
    }
}

// ========== Start Local Timer ==========
function startLocalTimer(remaining, onFinish) {
    stopLocalTimer();
    let timeLeft = remaining;
    activeTimerId = setInterval(() => {
        if (timeLeft <= 0) {
            stopLocalTimer();
            onFinish();
        } else {
            timeLeft--;
            updateDisplay(timeLeft);
        }
    }, 1000);
}

// ========== Sync with Server ==========
async function syncTimerState() {
    try {
        const res = await fetch('/api/pomodoro/active/');
        const data = await res.json();
        if (data.exists) {
            currentMode = data.mode;
            remainingSeconds = data.remaining_seconds;
            isRunning = data.is_running;
            updateDisplay(remainingSeconds);
            // Update UI buttons
            if (pomoToggleBtn) pomoToggleBtn.textContent = isRunning ? 'Pause' : 'Start';
            // Update active mode tab
            modeTabs.forEach(btn => {
                if (btn.dataset.mode === currentMode) {
                    btn.classList.add('active');
                } else {
                    btn.classList.remove('active');
                }
            });
            if (isRunning) {
                startLocalTimer(remainingSeconds, () => {
                    // Timer finished locally
                    finishTimer();
                });
            }
        } else {
            // No active timer, reset to default
            remainingSeconds = 25 * 60;
            currentMode = 'work';
            isRunning = false;
            updateDisplay(remainingSeconds);
            if (pomoToggleBtn) pomoToggleBtn.textContent = 'Start';
            modeTabs.forEach(btn => {
                if (btn.dataset.mode === 'work') btn.classList.add('active');
                else btn.classList.remove('active');
            });
        }
    } catch (err) {
        console.error('Error syncing timer state:', err);
    }
}

// ========== API Calls ==========
async function startTimerOnServer(mode, durationSeconds) {
    try {
        const res = await fetch('/api/pomodoro/start/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': getCookie('csrftoken') },
            body: JSON.stringify({ mode, duration_seconds: durationSeconds })
        });
        const data = await res.json();
        return data;
    } catch (err) {
        console.error('Error starting timer:', err);
        return null;
    }
}

async function pauseTimerOnServer() {
    try {
        const res = await fetch('/api/pomodoro/pause/', {
            method: 'POST',
            headers: { 'X-CSRFToken': getCookie('csrftoken') }
        });
        const data = await res.json();
        return data;
    } catch (err) {
        console.error('Error pausing timer:', err);
        return null;
    }
}

async function resumeTimerOnServer() {
    try {
        const res = await fetch('/api/pomodoro/resume/', {
            method: 'POST',
            headers: { 'X-CSRFToken': getCookie('csrftoken') }
        });
        const data = await res.json();
        return data;
    } catch (err) {
        console.error('Error resuming timer:', err);
        return null;
    }
}

async function resetTimerOnServer() {
    try {
        const res = await fetch('/api/pomodoro/reset/', {
            method: 'POST',
            headers: { 'X-CSRFToken': getCookie('csrftoken') }
        });
        return res.ok;
    } catch (err) {
        console.error('Error resetting timer:', err);
        return false;
    }
}

async function completeTimerOnServer() {
    try {
        const res = await fetch('/api/pomodoro/complete/', {
            method: 'POST',
            headers: { 'X-CSRFToken': getCookie('csrftoken') }
        });
        return res.ok;
    } catch (err) {
        console.error('Error completing timer:', err);
        return false;
    }
}

// ========== Timer Logic ==========
function finishTimer() {
    // Called when timer reaches 0 (local or server triggered)
    stopLocalTimer();
    // Notify server that timer finished (records session)
    completeTimerOnServer().then(() => {
        // Reset UI to default after completion
        remainingSeconds = 25 * 60;
        currentMode = 'work';
        isRunning = false;
        updateDisplay(remainingSeconds);
        if (pomoToggleBtn) pomoToggleBtn.textContent = 'Start';
        modeTabs.forEach(btn => {
            if (btn.dataset.mode === 'work') btn.classList.add('active');
            else btn.classList.remove('active');
        });
        alert('Pomodoro finished!');
        // Refresh history if visible
        if (document.getElementById('pomoHistoryView')?.style.display === 'block') {
            renderHistory();
        }
    });
}

async function startTimerAction() {
    if (isRunning) {
        // PAUSE
        stopLocalTimer();           // stop interval immediately, don't wait for server
        isRunning = false;
        if (pomoToggleBtn) pomoToggleBtn.textContent = 'Start';

        const result = await pauseTimerOnServer();
        console.log('Pause result:', result);  // add this
        if (result && result.remaining_seconds !== undefined) {
            remainingSeconds = result.remaining_seconds;
            updateDisplay(remainingSeconds);
        }
    } else {
        // START or RESUME
        const activeRes = await fetch('/api/pomodoro/active/');
        const activeData = await activeRes.json();

        if (activeData.exists && !activeData.is_running) {
            // RESUME paused timer
            const result = await resumeTimerOnServer();
            if (result && result.remaining_seconds !== undefined) {
                remainingSeconds = result.remaining_seconds;
                isRunning = true;
                if (pomoToggleBtn) pomoToggleBtn.textContent = 'Pause';
                startLocalTimer(remainingSeconds, finishTimer);
            }
        } else {
            // START fresh
            let duration = 25 * 60;
            if (currentMode === 'short') duration = 5 * 60;
            else if (currentMode === 'long') duration = 15 * 60;

            const result = await startTimerOnServer(currentMode, duration);
            if (result && result.remaining_seconds !== undefined) {
                remainingSeconds = result.remaining_seconds;
                isRunning = true;
                if (pomoToggleBtn) pomoToggleBtn.textContent = 'Pause';
                startLocalTimer(remainingSeconds, finishTimer);
            }
        }
    }
}

async function resetTimerAction() {
    stopLocalTimer();
    const success = await resetTimerOnServer();
    if (success) {
        remainingSeconds = 25 * 60;
        currentMode = 'work';
        isRunning = false;
        updateDisplay(remainingSeconds);
        if (pomoToggleBtn) pomoToggleBtn.textContent = 'Start';
        modeTabs.forEach(btn => {
            if (btn.dataset.mode === 'work') btn.classList.add('active');
            else btn.classList.remove('active');
        });
    }
}

// ========== Mode Change ==========
function changeMode(mode) {
    if (isRunning) {
        // If timer is running, we should not allow mode change? Or prompt? We'll reset.
        resetTimerAction();
    }
    currentMode = mode;
    if (mode === 'work') remainingSeconds = 25 * 60;
    else if (mode === 'short') remainingSeconds = 5 * 60;
    else remainingSeconds = 15 * 60;
    updateDisplay(remainingSeconds);
}

// ========== Attach Event Listeners ==========
if (pomoToggleBtn) pomoToggleBtn.addEventListener('click', startTimerAction);
if (resetBtn) resetBtn.addEventListener('click', resetTimerAction);
modeTabs.forEach(btn => {
    btn.addEventListener('click', () => {
        modeTabs.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        changeMode(btn.dataset.mode);
    });
});

// ========== History & Chart Functions ==========
async function fetchSessions() {
    try {
        const res = await fetch('/api/pomodoro/sessions/');
        const data = await res.json();
        return data.sessions;
    } catch (err) {
        console.error('Error loading sessions:', err);
        return [];
    }
}

// ========== Filters ==========
let pomoActiveFilter = '7d';
let customFrom = null;
let customTo = null;

function initFilters() {
    document.querySelectorAll('.history-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.history-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            pomoActiveFilter = btn.dataset.filter;
            const customRow = document.getElementById('customRangeRow');
            if (customRow) customRow.style.display = pomoActiveFilter === 'custom' ? 'flex' : 'none';
            if (pomoActiveFilter !== 'custom') renderHistory();
        });
    });
    const applyBtn = document.getElementById('applyCustomRange');
    if (applyBtn) {
        applyBtn.addEventListener('click', () => {
            const from = document.getElementById('historyFrom')?.value;
            const to = document.getElementById('historyTo')?.value;
            if (from && to) {
                customFrom = from;
                customTo = to;
                renderHistory();
            }
        });
    }
}

function filterHistory(history) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return history.filter(entry => {
        const d = new Date(entry.date);
        switch (pomoActiveFilter) {
            case '7d': {
                const cutoff = new Date(today);
                cutoff.setDate(cutoff.getDate() - 7);
                return d >= cutoff;
            }
            case '30d': {
                const cutoff = new Date(today);
                cutoff.setDate(cutoff.getDate() - 30);
                return d >= cutoff;
            }
            case '3mo': {
                const cutoff = new Date(today);
                cutoff.setMonth(cutoff.getMonth() - 3);
                return d >= cutoff;
            }
            case 'month':
                return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            case 'custom':
                if (!customFrom || !customTo) return true;
                const from = new Date(customFrom);
                const to = new Date(customTo);
                to.setHours(23, 59, 59);
                return d >= from && d <= to;
            default:
                return true;
        }
    });
}

// ========== Insights (work only) ==========
function renderInsights(allSessions) {
    const workSessions = allSessions.filter(s => s.mode === 'work');
    const totalMin = workSessions.reduce((s, e) => s + e.focusTime, 0);
    const totalElem = document.querySelector('#insightTotalTime .insight-value');
    if (totalElem) totalElem.textContent = totalMin >= 60 ? `${(totalMin / 60).toFixed(1)}h` : `${totalMin}m`;

    const sessionsElem = document.querySelector('#insightSessions .insight-value');
    if (sessionsElem) sessionsElem.textContent = workSessions.length;

    const dayMap = {};
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    workSessions.forEach(e => {
        const dow = new Date(e.date).getDay();
        dayMap[dow] = (dayMap[dow] || 0) + e.focusTime;
    });
    let bestDow = '—';
    let bestDowMin = 0;
    for (const [dow, mins] of Object.entries(dayMap)) {
        if (mins > bestDowMin) {
            bestDowMin = mins;
            bestDow = dayNames[parseInt(dow)];
        }
    }
    const bestDayElem = document.querySelector('#insightBestDay .insight-value');
    if (bestDayElem) bestDayElem.textContent = workSessions.length ? bestDow : '—';

    const uniqueDays = new Set(workSessions.map(e => e.date)).size;
    const avg = uniqueDays > 0 ? (totalMin / uniqueDays).toFixed(0) : 0;
    const avgElem = document.querySelector('#insightAvgDay .insight-value');
    if (avgElem) avgElem.textContent = workSessions.length ? `${avg}m` : '—';
}

// ========== Chart (work only) ==========
function renderChart(allSessions) {
    const canvas = document.getElementById('historyChart');
    if (!canvas) return;
    const workSessions = allSessions.filter(s => s.mode === 'work');
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0) {
        setTimeout(() => renderChart(allSessions), 100);
        return;
    }
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const W = rect.width;
    const H = rect.height;
    ctx.clearRect(0, 0, W, H);

    if (!workSessions.length) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('No focus data for this period', W / 2, H / 2);
        return;
    }

    const dateMap = {};
    workSessions.forEach(e => { dateMap[e.date] = (dateMap[e.date] || 0) + e.focusTime; });
    const sortedDates = Object.keys(dateMap).sort();
    const values = sortedDates.map(d => dateMap[d]);
    const maxVal = Math.max(...values, 1);
    const barCount = sortedDates.length;

    const padLeft = 45, padRight = 15, padTop = 15, padBottom = 50;
    const chartW = W - padLeft - padRight;
    const chartH = H - padTop - padBottom;
    const gap = Math.max(2, Math.min(8, chartW / barCount * 0.2));
    const barW = Math.max(4, (chartW - gap * (barCount + 1)) / barCount);

    // Grid
    const gridLines = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.fillStyle = '#64748b';
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right';
    for (let i = 0; i <= gridLines; i++) {
        const y = padTop + chartH - (chartH / gridLines) * i;
        const val = Math.round((maxVal / gridLines) * i);
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(W - padRight, y);
        ctx.stroke();
        ctx.fillText(`${val}m`, padLeft - 8, y + 4);
    }

    const gradient = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
    gradient.addColorStop(0, '#7c5cff');
    gradient.addColorStop(1, '#2dd4bf');

    sortedDates.forEach((date, i) => {
        const val = dateMap[date];
        const barH = (val / maxVal) * chartH;
        const x = padLeft + gap + i * (barW + gap);
        const y = padTop + chartH - barH;
        ctx.fillStyle = gradient;
        ctx.shadowColor = 'rgba(124, 92, 255, 0.3)';
        ctx.shadowBlur = 6;
        ctx.fillRect(x, y, barW, barH);
        ctx.shadowColor = 'transparent';

        ctx.fillStyle = '#64748b';
        ctx.font = '10px Inter, sans-serif';
        ctx.textAlign = 'center';
        const label = barCount <= 14 ? date.slice(5) : (i % Math.ceil(barCount / 10) === 0 ? date.slice(5) : '');
        if (label) {
            ctx.save();
            ctx.translate(x + barW / 2, padTop + chartH + 14);
            ctx.rotate(-0.5);
            ctx.fillText(label, 0, 0);
            ctx.restore();
        }
        if (barCount <= 20) {
            ctx.fillStyle = '#c4b5fd';
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.fillText(`${val}`, x + barW / 2, y - 5);
        }
    });
}

// ========== Session List (all sessions, with mode) ==========
function renderSessionList(allSessions) {
    const container = document.getElementById('historyList');
    if (!container) return;
    if (!allSessions.length) {
        container.innerHTML = '<p style="color:var(--text-muted);text-align:center;">No sessions yet.</p>';
        return;
    }
    const sorted = [...allSessions].sort((a, b) => b.date.localeCompare(a.date));
    container.innerHTML = sorted.map(entry => {
        const d = new Date(entry.date);
        const formatted = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        let modeIcon = '';
        if (entry.mode === 'work') modeIcon = '🎯';
        else if (entry.mode === 'short') modeIcon = '☕';
        else modeIcon = '🛋️';
        return `
            <div class="history-item">
                <div>
                    <div class="hi-date">${formatted} ${modeIcon} ${entry.mode}</div>
                    <div class="hi-meta">Duration: ${entry.duration} min</div>
                </div>
                <div class="hi-duration">${entry.focusTime} min focus</div>
            </div>`;
    }).join('');
}

async function renderHistory() {
    const allSessions = await fetchSessions();
    const filtered = filterHistory(allSessions);
    renderInsights(filtered);
    renderChart(filtered);
    renderSessionList(filtered);
}

// ========== PDF Export ==========
function initPdfExport() {
    const exportBtn = document.getElementById('exportPdfBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', async () => {
            const { jsPDF } = window.jspdf;
            if (!jsPDF) {
                alert('PDF library not loaded yet. Please wait and try again.');
                return;
            }
            const doc = new jsPDF();
            const allSessions = await fetchSessions();
            const filtered = filterHistory(allSessions);
            const workSessions = filtered.filter(s => s.mode === 'work');
            const totalMin = workSessions.reduce((s, e) => s + e.focusTime, 0);
            const uniqueDays = new Set(workSessions.map(e => e.date)).size;
            const avg = uniqueDays > 0 ? (totalMin / uniqueDays).toFixed(0) : 0;

            doc.setFontSize(22);
            doc.setTextColor(124, 92, 255);
            doc.text("Pomodoro Study Report", 105, 20, { align: "center" });
            doc.setFontSize(12);
            doc.setTextColor(100, 116, 139);
            let dateRangeText = "All Time";
            if (pomoActiveFilter !== 'all') {
                const dates = filtered.map(s => s.date).sort();
                if (dates.length) dateRangeText = `${dates[0]} to ${dates[dates.length-1]}`;
            }
            doc.text(`Filter: ${pomoActiveFilter.toUpperCase()} | Range: ${dateRangeText}`, 105, 30, { align: "center" });
            doc.setDrawColor(200,200,200);
            doc.line(20,35,190,35);
            doc.setFontSize(14);
            doc.setTextColor(0,0,0);
            doc.text(`Total Work Sessions: ${workSessions.length}`, 20, 45);
            doc.text(`Total Focus Time: ${totalMin} min`, 20, 52);
            doc.text(`Average Focus per Day: ${avg} min`, 20, 59);
            doc.line(20,65,190,65);

            const canvas = document.getElementById('historyChart');
            if (workSessions.length && canvas && canvas.width > 0) {
                const chartImg = canvas.toDataURL("image/png");
                doc.addImage(chartImg, 'PNG', 15, 70, 180, 60);
            } else {
                doc.text("No focus data available for this period", 105, 90, { align: "center" });
            }

            const tableData = filtered.map(s => [
                new Date(s.date).toLocaleDateString(),
                s.mode,
                `${s.duration} min`,
                `${s.focusTime} min`
            ]);
            doc.autoTable({
                startY: 140,
                head: [['Date', 'Mode', 'Duration', 'Focus Time']],
                body: tableData,
                headStyles: { fillColor: [124, 92, 255] },
                theme: 'striped'
            });
            doc.save(`Pomodoro_Report_${new Date().toISOString().slice(0,10)}.pdf`);
        });
    }
}

// ========== View Toggle (Timer / History) ==========
document.querySelectorAll('.pomo-view-tabs button').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.pomo-view-tabs button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const view = btn.dataset.pomoView;
        const timerView = document.getElementById('pomoTimerView');
        const historyView = document.getElementById('pomoHistoryView');
        if (timerView) timerView.style.display = view === 'timer' ? 'block' : 'none';
        if (historyView) historyView.style.display = view === 'history' ? 'block' : 'none';
        if (view === 'history') renderHistory();
    });
});

// ========== Initialisation ==========
initFilters();
initPdfExport();
syncTimerState();        // Loads active timer from server
// History will be rendered when the user first switches to that tab