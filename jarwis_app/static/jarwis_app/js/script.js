// landing page
const typingElement = document.querySelector(".typing");
const words = ["Smart.", "Fast.", "Personalized."];
let wordIndex = 0;
let letterIndex = 0;
let currentWord = "";
let isDeleting = false;

function type() {
  if (!typingElement) return;
  currentWord = words[wordIndex];
  if (isDeleting) {
    typingElement.textContent = currentWord.substring(0, letterIndex--);
  } else {
    typingElement.textContent = currentWord.substring(0, letterIndex++);
  }

  if (!isDeleting && letterIndex === currentWord.length + 1) {
    isDeleting = true;
    setTimeout(type, 1000);
    return;
  }

  if (isDeleting && letterIndex === 0) {
    isDeleting = false;
    wordIndex = (wordIndex + 1) % words.length;
  }

  const speed = isDeleting ? 60 : 120;
  setTimeout(type, speed);
}

document.addEventListener("DOMContentLoaded", () => {
  type();
  initApp();
});

function initApp() {
  // Init AOS animations
  if (typeof AOS !== 'undefined') {
    AOS.init({ once: true, duration: 700, easing: 'ease-out-cubic' });
  }

  // Smooth scrolling with Lenis
  if (typeof Lenis !== 'undefined') {
    const lenis = new Lenis({ smoothWheel: true, smoothTouch: false });
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf) }
    requestAnimationFrame(raf);
  }

  // Dynamic year
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();



  // KPIs count-up
  (function () {
    const stat = document.querySelector('.stat');
    if (!stat) return;
    const kpis = [{ el: '#kpi-1', to: 42 }, { el: '#kpi-2', to: 120 }, { el: '#kpi-3', to: 3 }];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          kpis.forEach((k, i) => {
            const el = document.querySelector(k.el);
            if (!el) return;
            let start = 0; const end = k.to; const dur = 1200 + i * 300; const startT = performance.now();
            function step(t) {
              const p = Math.min(1, (t - startT) / dur);
              const val = Math.floor(start + (end - start) * p);
              el.textContent = i === 0 ? `${val}%` : i === 1 ? `${val}+` : `${val}x`;
              if (p < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
          });
          observer.disconnect();
        }
      });
    }, { threshold: .4 });
    observer.observe(stat);
  })();

  // Floating card handled by CSS

  // Auto-marquee testimonials
  // Auto-marquee: Duplicate content for infinite scroll
  (function () {
    const mq = document.getElementById('marquee');
    if (mq && mq.children.length > 0) {
      // Simple duplication ensuring we have enough content to scroll
      mq.innerHTML += mq.innerHTML;
    }
  })();

  // === Support Chatbot logic ===
  initChatbot();

  // === Time Management (Pomodoro) Logic ===
  initPomodoro();

  // === Mobile Menu Logic ===
  initMobileMenu();
}

function initChatbot() {
  const launcher = document.getElementById('jarvisChatLauncher');
  const panel = document.getElementById('jarvisChatPanel');
  const closeBtn = document.getElementById('jarvisClose');
  const body = document.getElementById('jarvisChatBody');
  const input = document.getElementById('jarvisInput');
  const sendBtn = document.getElementById('jarvisSend');

  // If elements don't exist (because they might be dynamically added or missing), return
  if (!launcher || !panel) return;

  const STORAGE_KEY = 'jarvis_chat_history_v1';
  const quickReplies = [
    'Հնարավորություններ', 'Խնդիրներ → Լուծումներ', 'Demo ինչպես փորձել?', 'Ինտեգրացիաներ', 'Տվյալների անվտանգություն', 'Կապ / պրեզենտացիա'
  ];
  const faq = [
    {
      match: /(feature|հնարավորությ|tool|գործիք|assistant|focus|pomodoro|quiz)/i,
      answer: 'Հիմնական հնարավորությունները՝ 🧠 Ակադեմիական AI, 📚 To-Do + Reminder, ⏱ Focus (Pomodoro), 🎮 Gamification (quiz, leaderboard), 🧩 Ինտեգրացիաներ, 📈 Analytics։ Տես՝ «Հնարավորություններ» բաժին (#features)։'
    },
    {
      match: /(problem|խնդիր|լուծում|chaos|schedule|exam|քնն|lms)/i,
      answer: 'JARVIS-ը լուծում է տեղեկատվության ցրվածությունը, անհատականացման պակասը, մոտիվացիայի անկումը և ժամանակի կառավարման խնդիրները՝ միավորելով ժամպլանը, LMS-ը, հիշեցումները և gamification-ը։'
    },
    {
      match: /(demo|փորձել|սկսել|how to try|trial)/i,
      answer: 'Demo-ի համար սեղմեք «Սկսել demo» (#cta) կամ ուղարկեք email/հեռախոս՝ demo call-ի համար։'
    },
    {
      match: /(integrat|ինտեգր|gmail|calendar|telegram|oauth|api|lms|rest)/i,
      answer: 'Միանում ենք 📧 Gmail, 📆 Google Calendar, 📚 LMS, 💬 Telegram Bot, 🔐 OAuth/JWT, 🌐 REST API։ Տեխնիկապես՝ read-only կապեր կամ REST/SOAP endpoint-ներ OAuth/JWT հոսքերով։'
    },
    {
      match: /(security|անվտանգ|privacy|գաղտնի)/i,
      answer: 'Տվյալների պաշտպանություն՝ role-based իրավունքներ, audit trail, գաղտնագրում հանգիստ ու փոխանցման պահին։ Granular permissions + logs ադմինների համար։'
    },
    {
      match: /(contact|կապ|present|pitch|փրեզենտ|presentation)/i,
      answer: 'Կապի համար գրեք ձեր email/հեռախոսը, և կուղարկենք deck + live demo slot։'
    }
  ];

  function loadHistory() {
    const raw = localStorage.getItem(STORAGE_KEY);
    try { return raw ? JSON.parse(raw) : []; } catch (e) { return []; }
  }
  function saveHistory(items) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }

  function appendMsg(text, from = 'bot') {
    if (!body) return;
    const el = document.createElement('div');
    el.className = 'jarvis-msg ' + (from === 'bot' ? 'from-bot' : 'from-user');
    el.textContent = text;
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
  }

  function renderQuick() {
    if (!body) return;
    // Check if quick replies already exist to avoid dupes
    if (body.querySelector('.jarvis-quick')) return;

    const wrap = document.createElement('div');
    wrap.className = 'jarvis-quick';
    quickReplies.forEach(q => {
      const chip = document.createElement('div');
      chip.className = 'jarvis-chip';
      chip.textContent = q;
      chip.onclick = () => { if (input) { input.value = q; handleSend(); } };
      wrap.appendChild(chip);
    });
    body.appendChild(wrap);
  }

  function greet() {
    appendMsg('Բարև! Սա JARVIS-ի աջակցությունն է։ Կօգնեմ հնարավորությունների, ինտեգրացիաների, demo-ի և անվտանգության հարցերով։');
    renderQuick();
  }

  function route(question) {
    for (const f of faq) { if (f.match.test(question)) return f.answer; }
    if (/feature|հնարավորությ/i.test(question)) return 'Դիտեք «Հիմնական հնարավորությունները» (#features) կամ գրեք՝ որ բաժինը մանրամասնել։';
    if (/faq|հտհ|question/i.test(question)) return 'ՀՏՀ-ում կգտնեք բազաների միացման, անվտանգության և offline աշխատանքի պատասխանները (#faq)։';
    return 'Կսպասեմ հստակեցման․ հետաքրքրում է «Ինտեգրացիաներ», «Demo», թե «Անվտանգություն»?';
  }

  function persist() {
    if (!body) return;
    const items = Array.from(body.querySelectorAll('.jarvis-msg')).map(n => ({
      t: n.textContent, from: n.classList.contains('from-user') ? 'user' : 'bot'
    }));
    saveHistory(items);
  }

  function handleSend() {
    if (!input) return;
    const text = (input.value || '').trim();
    if (!text) return;
    input.value = '';
    appendMsg(text, 'user');
    const reply = route(text);
    setTimeout(() => { appendMsg(reply, 'bot'); persist(); }, 250);
  }

  function restore() {
    const hist = loadHistory();
    if (hist.length) {
      hist.forEach(m => appendMsg(m.t, m.from === 'user' ? 'user' : 'bot'));
    } else {
      greet();
    }
  }

  function openChat() { panel.style.display = 'block'; body && body.focus(); }
  function closeChat() { panel.style.display = 'none'; }

  launcher.addEventListener('click', () => {
    const visible = panel.style.display === 'block';
    visible ? closeChat() : openChat();
  });
  if (closeBtn) closeBtn.addEventListener('click', closeChat);
  if (sendBtn) sendBtn.addEventListener('click', handleSend);
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') handleSend(); });

  restore();
}

function initPomodoro() {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const pad = (n) => String(n).padStart(2, '0');

  function beep(ms = 250, freq = 880, type = 'sine') {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      g.gain.setValueAtTime(0.2, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + ms / 1000);
      setTimeout(() => { o.stop(); ctx.close(); }, ms + 50);
    } catch (e) { }
  }

  const elTime = $('#time');
  if (!elTime) return; // Exit if pomodoro section not present

  const state = {
    mode: 'work', remaining: 25 * 60, rounds: 4, currentRound: 1,
    running: false, startedAt: null, tickId: null, sound: true, notif: false, totals: 0
  };

  const elRound = $('#round'), elDone = $('#done'), elProg = $('#progress'), elLog = $('#log');
  const inputWork = $('#s-work'), inputShort = $('#s-short'), inputLong = $('#s-long'), inputRounds = $('#s-rounds');
  const swSound = $('#sound'), swNotif = $('#notif');

  function minutesFor(mode) {
    if (mode === 'work') return Math.max(1, +inputWork.value || 25) * 60;
    if (mode === 'short') return Math.max(1, +inputShort.value || 5) * 60;
    return Math.max(1, +inputLong.value || 15) * 60;
  }
  function setMode(mode) {
    state.mode = mode;
    state.remaining = minutesFor(mode);
    updateUI();
  }
  function updateUI() {
    const m = Math.floor(state.remaining / 60), s = state.remaining % 60;
    elTime.textContent = `${pad(m)}:${pad(s)}`;
    elRound.textContent = `${state.currentRound} / ${state.rounds}`;
    elDone.textContent = state.totals;
    $$('#modes .tab').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
    const totalWorkSec = minutesFor('work') * state.rounds;
    let done = (state.currentRound - 1) * minutesFor('work');
    if (state.mode === 'work') done += (minutesFor('work') - state.remaining);
    elProg.style.width = Math.max(0, Math.min(100, 100 * done / totalWorkSec)) + '%';
  }
  function log(msg) {
    const el = document.createElement('div');
    el.className = 'pill';
    el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' — ' + msg;
    elLog.prepend(el);
    while (elLog.children.length > 12) elLog.removeChild(elLog.lastChild);
  }
  function onFinish() {
    if (state.sound) beep(260, 1046, 'triangle');
    log(`⏰ ${state.mode === 'work' ? 'Work' : 'Break'} finished`);
  }
  function advance() {
    onFinish();
    if (state.mode === 'work') {
      state.totals++;
      if (state.currentRound >= state.rounds) { state.currentRound = 1; setMode('long'); }
      else { state.currentRound++; setMode('short'); }
    } else { setMode('work'); }
    pause();
  }
  function tick() {
    if (!state.running) return;
    const now = Date.now();
    const elapsed = Math.floor((now - state.startedAt) / 1000);
    state.startedAt = now;
    state.remaining -= elapsed;
    if (state.remaining <= 0) { state.remaining = 0; updateUI(); advance(); return; }
    updateUI();
  }
  function start() {
    if (state.running) return;
    state.running = true; state.startedAt = Date.now();
    state.tickId = setInterval(tick, 1000);
    log(`▶️ Started ${state.mode}`);
  }
  function pause() {
    if (!state.running) return;
    state.running = false; clearInterval(state.tickId);
    log('⏸️ Paused');
  }
  function reset() {
    pause(); state.remaining = minutesFor(state.mode); updateUI(); log('🔄 Reset');
  }
  function skip() {
    pause(); state.remaining = 0; updateUI(); advance();
  }

  $('#start').onclick = start;
  $('#pause').onclick = pause;
  $('#reset').onclick = reset;
  $('#skip').onclick = skip;
  $$('#modes .tab').forEach(btn => btn.onclick = () => setMode(btn.dataset.mode));
  inputWork.onchange = () => { if (state.mode === 'work') reset(); };
  inputShort.onchange = () => { if (state.mode === 'short') reset(); };
  inputLong.onchange = () => { if (state.mode === 'long') reset(); };
  inputRounds.onchange = () => { state.rounds = Math.max(1, +inputRounds.value || 4); updateUI(); };
  swSound.onclick = () => { state.sound = !state.sound; swSound.classList.toggle('on', state.sound); };
  swNotif.onclick = () => { state.notif = !state.notif; swNotif.classList.toggle('on', state.notif); };

  $('#date').textContent = new Date().toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });
  updateUI();
}

function initMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.menu');
  const overlay = document.querySelector('.menu-overlay');

  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      menu.classList.toggle('active');
      toggle.classList.toggle('active');
      if (overlay) overlay.classList.toggle('active');
    });

    // Close on link click
    menu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        menu.classList.remove('active');
        toggle.classList.remove('active');
        if (overlay) overlay.classList.remove('active');
      });
    });

    if (overlay) {
      overlay.addEventListener('click', () => {
        menu.classList.remove('active');
        toggle.classList.remove('active');
        overlay.classList.remove('active');
      });
    }
  }
}
