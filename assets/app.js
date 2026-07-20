/* ================= DeepTalk ================= */
'use strict';

const THEMES = ['night', 'dawn', 'forest'];
const THEME_ICON = { night: '🌙', dawn: '🌅', forest: '🌿' };
const RES_ICON = {
  book: '📖', video: '▶️', wikipedia: '📚', article: '📰',
  podcast: '🎧', person: '🧑', instagram: '📸', default: '🔗'
};
const MS_DAY = 86400000;

const state = {
  data: null,
  pool: [],          // current working list (filtered or full)
  filter: 'all',
  index: 0,          // index into pool
  todayIndex: 0,     // today's index into the FULL deck
};

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);

function localMidnight(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}
function dayNumberFromStart(startISO) {
  const start = localMidnight(new Date(startISO + 'T00:00:00'));
  const today = localMidnight(new Date());
  return Math.floor((today - start) / MS_DAY);
}
function fmtDate(offsetFromToday) {
  const d = new Date(localMidnight(new Date()) + offsetFromToday * MS_DAY);
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 1900);
}

/* ---------- storage ---------- */
const store = {
  get(k, def) { try { const v = localStorage.getItem('deeptalk:' + k); return v === null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem('deeptalk:' + k, JSON.stringify(v)); } catch {} }
};

/* ---------- theme ---------- */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  $('themeIcon').textContent = THEME_ICON[t] || '🌙';
  store.set('theme', t);
}
function cycleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = THEMES[(THEMES.indexOf(cur) + 1) % THEMES.length];
  applyTheme(next);
}

/* ---------- streak ---------- */
function refreshStreak() {
  const s = store.get('streak', { count: 0, last: null });
  $('streakCount').textContent = s.count || 0;
  return s;
}
function markTalked() {
  const s = store.get('streak', { count: 0, last: null });
  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterKey = new Date(Date.now() - MS_DAY).toISOString().slice(0, 10);
  if (s.last === todayKey) { toast('Already counted today 💛'); return; }
  s.count = (s.last === yesterKey) ? (s.count || 0) + 1 : 1;
  s.last = todayKey;
  store.set('streak', s);
  refreshStreak();
  toast(s.count > 1 ? `${s.count} days in a row 🔥` : 'Streak started 🔥');
}

/* ---------- pool / filter ---------- */
function buildPool() {
  const all = state.data.topics;
  state.pool = state.filter === 'all' ? all : all.filter(t => t.category === state.filter);
  if (!state.pool.length) state.pool = all;
  // today's position within the current pool
  if (state.filter === 'all') {
    state.index = Math.min(state.todayIndex, state.pool.length - 1);
  } else {
    state.index = ((state.todayIndex % state.pool.length) + state.pool.length) % state.pool.length;
  }
}

/* ---------- render ---------- */
function render(dir = 0) {
  const card = $('card');
  const t = state.pool[state.index];
  if (!t) return;

  card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');

  $('cardCategory').textContent = t.category;
  $('cardSpark').textContent = t.spark || '';
  $('cardTitle').textContent = t.title;
  $('cardPrompt').textContent = t.prompt;

  // follow-ups
  const fList = $('followList'), fToggle = $('followToggle');
  fList.innerHTML = '';
  const fups = t.followups || [];
  if (fups.length) {
    $('followWrap').hidden = false;
    fups.forEach(f => { const li = document.createElement('li'); li.textContent = f; fList.appendChild(li); });
    fList.hidden = true; fToggle.setAttribute('aria-expanded', 'false');
  } else { $('followWrap').hidden = true; }

  // resources
  const rWrap = $('resourceWrap'), rList = $('resourceList');
  rList.innerHTML = '';
  const res = t.resources || [];
  if (res.length) {
    rWrap.hidden = false;
    res.forEach(r => {
      const a = document.createElement('a');
      a.className = 'res'; a.href = r.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.innerHTML = `<span class="res-ico">${RES_ICON[r.type] || RES_ICON.default}</span><span class="res-txt"></span>`;
      a.querySelector('.res-txt').textContent = r.label;
      rList.appendChild(a);
    });
  } else { rWrap.hidden = true; }

  // date + counters — only meaningful for the deterministic "all" view / today
  const offset = state.index - state.todayIndex;
  if (state.filter === 'all') {
    $('dateLabel').textContent = fmtDate(offset);
    $('dayCounter').textContent = `Day ${state.index + 1} of ${state.data.topics.length}`;
  } else {
    $('dateLabel').textContent = t.category;
    $('dayCounter').textContent = `${state.index + 1} of ${state.pool.length} in this mood`;
  }
  $('progressMini').textContent = `${state.data.topics.length} questions · ~${(state.data.topics.length / 365).toFixed(1)} years`;
}

/* ---------- navigation ---------- */
function go(delta) {
  const n = state.pool.length;
  let next = state.index + delta;
  if (next < 0) next = 0;
  if (next >= n) {
    if (state.filter === 'all' && state.todayIndex + delta >= state.data.topics.length) {
      // walking past the end of the whole deck
    }
    next = n - 1;
  }
  state.index = next;
  render(delta);
}
function goToday() { buildPool(); render(); checkRunout(); }
function surprise() {
  if (state.pool.length < 2) return;
  let i; do { i = Math.floor(Math.random() * state.pool.length); } while (i === state.index);
  state.index = i; render(1);
}

/* ---------- run-out ---------- */
function checkRunout() {
  const over = state.todayIndex >= state.data.topics.length;
  $('runout').hidden = !over;
}

/* ---------- share ---------- */
async function share() {
  const t = state.pool[state.index];
  const text = `💬 DeepTalk — ${t.category}\n\n${t.title}\n${t.prompt}\n\n${location.href.split('#')[0]}`;
  try {
    if (navigator.share) { await navigator.share({ title: 'DeepTalk', text }); return; }
    await navigator.clipboard.writeText(text);
    toast('Copied — go share it 💌');
  } catch { toast('Copy failed'); }
}

/* ---------- init ---------- */
async function init() {
  applyTheme(store.get('theme', 'night'));
  refreshStreak();

  try {
    const res = await fetch('data/topics.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('load');
    state.data = await res.json();
  } catch (e) {
    $('cardTitle').textContent = 'Content is loading…';
    $('cardPrompt').textContent = 'The question deck could not be loaded yet. If this persists, the data file may still be publishing.';
    return;
  }

  state.todayIndex = Math.max(0, dayNumberFromStart(state.data.startDate));

  // category filter options
  const sel = $('catFilter');
  sel.innerHTML = '<option value="all">✨ All moods</option>';
  (state.data.categories || []).forEach(c => {
    const o = document.createElement('option');
    o.value = c.name; o.textContent = `${c.emoji || '•'} ${c.name}`;
    sel.appendChild(o);
  });
  state.filter = store.get('filter', 'all');
  sel.value = state.filter;

  buildPool();
  render();
  checkRunout();

  // events
  $('prevBtn').onclick = () => go(-1);
  $('nextBtn').onclick = () => go(1);
  $('todayBtn').onclick = goToday;
  $('randomBtn').onclick = surprise;
  $('themeBtn').onclick = cycleTheme;
  $('shareBtn').onclick = share;
  $('doneBtn').onclick = markTalked;
  $('streakBtn').onclick = () => {
    const s = refreshStreak();
    toast(s.count ? `You've talked ${s.count} day${s.count > 1 ? 's' : ''} in a row` : 'Tap “We talked” to start a streak');
  };
  $('followToggle').onclick = () => {
    const list = $('followList'), tog = $('followToggle');
    const open = list.hidden;
    list.hidden = !open;
    tog.setAttribute('aria-expanded', String(open));
  };
  $('runoutClose').onclick = () => { $('runout').hidden = true; surprise(); };
  sel.onchange = () => { state.filter = sel.value; store.set('filter', state.filter); buildPool(); render(); checkRunout(); };

  // keyboard
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT') return;
    if (e.key === 'ArrowLeft') go(-1);
    else if (e.key === 'ArrowRight') go(1);
    else if (e.key === ' ') { e.preventDefault(); surprise(); }
    else if (e.key.toLowerCase() === 't') goToday();
  });
}

document.addEventListener('DOMContentLoaded', init);
