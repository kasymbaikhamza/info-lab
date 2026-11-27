/* Info Lab — қосымша логикасы (маршруттау, тесттер, жоспар, аккаунттар). */
{
'use strict';

const D = window.INFOLAB_DATA;
const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

/* ───────── localStorage ───────── */
const store = {
  get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
};

/* ───────── Контент индекстері ───────── */
const SUBJ = {};
D.subjects.forEach(s => { SUBJ[s.id] = s; });
const QUESTIONS = [];
const TOPICS = [];
D.subjects.forEach(s => s.topics.forEach((t, ti) => {
  TOPICS.push({ key: s.id + '/' + t.id, s, t, ti });
  t.questions.forEach((q, i) => QUESTIONS.push(Object.assign({}, q, { key: s.id + '/' + t.id + '/' + i, sid: s.id, tid: t.id })));
}));
const QMAP = {};
QUESTIONS.forEach(q => { QMAP[q.key] = q; });
const MANDATORY = D.subjects.filter(s => s.group === 'mandatory');
const PROFILE = D.subjects.filter(s => s.group === 'profile');
const qCount = sid => QUESTIONS.filter(q => q.sid === sid).length;

/* ───────── Күндер ───────── */
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const DAYS = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];
const pad = n => String(n).padStart(2, '0');
const dkey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => dkey(new Date());
const longToday = () => { const d = new Date(); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };
const fmtDate = iso => { const d = new Date(iso); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
function weekKeys() {
  const d = new Date(); const shift = (d.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => dkey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - shift + i)));
}

/* ───────── Кездейсоқтық ───────── */
function seedRand(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
function shuffle(arr, rnd = Math.random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ───────── Белгішелер ───────── */
const ICONS = {
  history: '<path d="M6 3h10a2 2 0 0 1 2 2v15l-3-2-3 2-3-2-3 2V5a2 2 0 0 1 2-2z"/><path d="M9 8h6M9 12h6"/>',
  mathlit: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  reading: '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1z"/><path d="M12 6v14"/>',
  math: '<path d="M17 4H7l6 8-6 8h10"/>',
  physics: '<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/>',
  chemistry: '<path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3"/><path d="M7 15h10"/>',
  biology: '<path d="M7 3c0 6 10 6 10 12 0 3-2 5-5 6M17 3c0 6-10 6-10 12 0 3 2 5 5 6"/><path d="M8.5 7h7M8.5 17h7"/>',
  geography: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  informatics: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  worldhistory: '<path d="M4 20h16M5 9h14M12 3l8 6H4z"/><path d="M7 9v11M12 9v11M17 9v11"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.3 4.2M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
  mix: '<path d="M4 6h4l8 12h4M4 18h4l2.5-3.7M13.5 9.7 16 6h4M18 3l3 3-3 3M18 15l3 3-3 3"/>',
  redo: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 3v5.6h5.6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>'
};
const icon = (n, cls = 'ic') => '<svg class="' + cls + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[n] || ICONS.book) + '</svg>';

/* ───────── Аккаунттар ───────── */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const Auth = {
  users() { return store.get('il_users', {}); },
  saveUsers(u) { return store.set('il_users', u); },
  current() { const e = store.get('il_session', null); const u = this.users(); return e && u[e] ? u[e] : null; },
  salt() {
    const a = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (let i = 0; i < a.length; i++) a[i] = Math.random() * 256 | 0;
    return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
  },
  async hash(pw, salt) {
    const s = salt + ':' + pw;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fallback below */ }
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'f' + (h >>> 0).toString(16);
  },
  login(email) { store.set('il_session', email); },
  logout() { store.del('il_session'); }
};
function pwError(p) {
  if (!p) return 'Құпиясөзді енгізіңіз.';
  if (p.length < 6) return 'Құпиясөз кемінде 6 таңбадан тұруы керек.';
  if (!/[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/.test(p) || !/\d/.test(p)) return 'Құпиясөзде кемінде бір әріп пен бір сан болуы керек.';
  return '';
}

/* ───────── Пайдаланушы деректері ───────── */
const dataKey = () => { const u = Auth.current(); return 'il_data_' + (u ? u.email : 'guest'); };
function getData() {
  return Object.assign({ selected: [], done: {}, results: [], activity: {}, mistakes: [], weeklyGoal: 10, perDay: 2 }, store.get(dataKey(), {}));
}
const saveData = d => store.set(dataKey(), d);
function bump(d, n = 1) { const k = today(); d.activity[k] = Math.max(0, (d.activity[k] || 0) + n); }
const mySubjects = d => MANDATORY.concat(PROFILE.filter(s => d.selected.includes(s.id)));
function subjProgress(s, d) {
  const done = s.topics.filter(t => d.done[s.id + '/' + t.id]).length;
  return { done, total: s.topics.length, pct: Math.round(done / s.topics.length * 100) };
}
function weekStats(d) {
  const keys = weekKeys(); const vals = keys.map(k => d.activity[k] || 0);
  const sum = vals.reduce((a, b) => a + b, 0);
  return { keys, vals, sum, pct: Math.min(100, Math.round(sum / d.weeklyGoal * 100)) };
}
function todayPlan(d) {
  const t = today(); const ids = mySubjects(d).map(s => s.id);
  const pool = TOPICS.filter(x => ids.includes(x.s.id)).sort((a, b) => a.ti - b.ti || ids.indexOf(a.s.id) - ids.indexOf(b.s.id));
  const doneToday = pool.filter(x => d.done[x.key] === t);
  const rest = pool.filter(x => !d.done[x.key]).slice(0, Math.max(0, d.perDay - doneToday.length));
  return doneToday.concat(rest);
}
const dailyResult = d => d.results.find(r => r.id === 'quiz-daily' && r.day === today());

/* ───────── Ортақ компоненттер ───────── */
function ring(pct, label, size = 120) {
  const r = 52, c = +(2 * Math.PI * r).toFixed(2);
  return '<div class="ring" style="--s:' + size + 'px" role="img" aria-label="' + esc(label) + '"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="' + r + '" class="ring-bg"/><circle cx="60" cy="60" r="' + r + '" class="ring-fg" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - pct / 100)).toFixed(2) + '"/></svg><span class="ring-txt" aria-hidden="true">' + pct + '%</span></div>';
}
const bar = (pct, label) => '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(label) + '"><span style="width:' + pct + '%"></span></div>';
function weekChart(d) {
  const w = weekStats(d); const max = Math.max(3, ...w.vals); const t = today();
  return '<div class="week" role="img" aria-label="Осы аптадағы күнделікті белсенділік: ' + w.vals.map((v, i) => DAYS[i] + ' ' + v).join(', ') + '">' +
    w.keys.map((k, i) => '<div class="wk' + (k === t ? ' is-today' : '') + '"><div class="wk-col"><span style="height:' + Math.round(w.vals[i] / max * 100) + '%"></span></div><b aria-hidden="true">' + w.vals[i] + '</b><small aria-hidden="true">' + DAYS[i] + '</small></div>').join('') + '</div>';
}
const sIcon = (s, lg) => '<span class="s-ic' + (s.group === 'mandatory' ? ' is-m' : '') + (lg ? ' s-ic-lg' : '') + '">' + icon(s.id) + '</span>';
const groupTag = s => s.group === 'mandatory' ? '<span class="tag tag-m">Міндетті</span>' : '<span class="tag">Бейіндік</span>';
function subjectCard(s, d) {
  const p = subjProgress(s, d);
  return '<a class="scard" href="#subject-' + s.id + '"><div class="scard-top">' + sIcon(s) + groupTag(s) + '</div><h3>' + esc(s.name) + '</h3><p>' + esc(s.short) + '</p><span class="meta">' + s.topics.length + ' тақырып · ' + qCount(s.id) + ' сұрақ</span>' + bar(p.pct, s.name + ' прогресі') + '<span class="bar-label"><span>' + p.done + '/' + p.total + ' тақырып оқылды</span><span>' + p.pct + '%</span></span></a>';
}
function filterSubjects(d) {
  const f = state.filter, txt = state.ftext.trim().toLowerCase();
  return D.subjects.filter(s => (f === 'all' || (f === 'mine' ? mySubjects(d).includes(s) : s.group === f)) &&
    (!txt || (s.name + ' ' + s.short + ' ' + s.desc + ' ' + s.topics.map(t => t.title).join(' ')).toLowerCase().includes(txt)));
}
function subjectGridHTML(d) {
  const list = filterSubjects(d);
  return list.length ? list.map(s => subjectCard(s, d)).join('') : '<p class="empty" style="grid-column:1/-1">Сүзгіге сәйкес пән табылмады. Басқа сөзбен іздеп көріңіз.</p>';
}
function chips() {
  const opts = [['all', 'Барлығы'], ['mandatory', 'Міндетті'], ['profile', 'Бейіндік'], ['mine', 'Менің пәндерім']];
  return '<div class="chips" role="group" aria-label="Пәндерді сүзу">' + opts.map(o => '<button type="button" class="chip" data-act="filter" data-arg="' + o[0] + '" aria-pressed="' + (state.filter === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
}
function subjectPicker(d) {
  return '<div class="pick" role="group" aria-label="Пәндерді таңдау">' +
    MANDATORY.map(s => '<label><input type="checkbox" checked disabled> ' + esc(s.name) + '</label>').join('') +
    PROFILE.map(s => '<label><input type="checkbox" data-act="pick-subj" value="' + s.id + '"' + (d.selected.includes(s.id) ? ' checked' : '') + '> ' + esc(s.name) + '</label>').join('') +
    '</div><p class="hint" style="margin-top:10px">Міндетті пәндер әрдайым қосулы. Бейіндік пәндердің екеуін таңдаңыз.</p>';
}
const pageHead = (title, text, extra = '') => '<section class="pagehead"><div class="wrap"><h1 tabindex="-1">' + title + '</h1>' + (text ? '<p>' + text + '</p>' : '') + extra + '</div></section>';
const notice = '<p class="small muted">Барлық сұрақтар — оқу мақсатындағы үлгілер, ҰБТ-ның ресми сұрақтары емес.</p>';

/* ───────── Күй ───────── */
const state = { filter: 'all', ftext: '', q: '', quiz: null, after: null, reset: { step: 1, email: '', code: '' }, modalOk: null, testFilter: 'all' };

/* ═════════ БЕТТЕР ═════════ */

function pageHome() {
  const d = getData(), u = Auth.current(), w = weekStats(d), plan = todayPlan(d);
  const planDone = plan.filter(x => d.done[x.key]).length;
  const pp = plan.length ? Math.round(planDone / plan.length * 100) : 0;
  const daily = dailyResult(d);
  const total = TOPICS.length, doneAll = TOPICS.filter(x => d.done[x.key]).length;
  return '<section class="hero"><svg class="hero-pattern" viewBox="0 0 200 200" aria-hidden="true"><g fill="none" stroke="#8fd0ff" stroke-width="2"><polygon points="100,10 178,55 178,145 100,190 22,145 22,55"/><polygon points="100,40 152,70 152,130 100,160 48,130 48,70"/><circle cx="100" cy="100" r="14"/><path d="M100 10v30M178 55l-26 15M178 145l-26-15M100 190v-30M22 145l26-15M22 55l26 15"/></g></svg>' +
    '<div class="wrap hero-in"><div class="hero-txt">' +
    '<span class="kicker">' + icon('bolt') + ' ҰБТ-ға қазақ тілінде дайындық</span>' +
    '<h1 tabindex="-1">Info <b>Lab</b></h1>' +
    '<p class="lead">Тақырыпты оқы, мысалды талда, тестпен бекіт. Қазақстан тарихы, математикалық және оқу сауаттылығы, бейіндік пәндер — бәрі бір жерде, түсінікті тілмен.</p>' +
    '<div class="btns"><a class="btn btn-sky btn-lg" href="#plan">Дайындықты бастау ' + icon('arrow') + '</a><a class="btn btn-ghost-light btn-lg" href="#subjects">Пәндер</a><a class="btn btn-ghost-light btn-lg" href="#tests">Сынақ тесттер</a></div>' +
    (u ? '<p class="note">Сәлем, ' + esc(u.name) + '! Барлығы ' + doneAll + '/' + total + ' тақырып оқылды. <a href="#cabinet">Жеке кабинетке өту</a></p>'
      : '<p class="note">Прогресіңіз әр аккаунтқа бөлек сақталуы үшін <a href="#register">тіркеліңіз</a> немесе <a href="#login">кіріңіз</a>.</p>') +
    '</div>' +
    '<aside class="panel" aria-label="Апталық прогресс"><div class="panel-top"><div><h2>Апталық прогресс</h2><p class="muted small" style="margin:0">' + w.sum + ' / ' + d.weeklyGoal + ' әрекет орындалды</p></div>' + ring(w.pct, 'Апталық мақсат ' + w.pct + ' пайыз орындалды', 104) + '</div>' +
    weekChart(d) +
    '<div class="panel-plan"><span>Бүгінгі жоспар</span><b>' + planDone + ' / ' + plan.length + ' тақырып</b></div>' + bar(pp, 'Бүгінгі жоспар') +
    '<div class="panel-foot"><span class="small muted">Оқылған тақырып пен аяқталған тест саналады</span><a href="#plan">Жоспарды ашу</a></div></aside>' +
    '</div></section>' +

    '<section class="wrap sec-tight" aria-labelledby="dq"><div class="daily"><div class="daily-ic">' + icon('bolt') + '</div><div><h2 id="dq">Бүгінгі квиз</h2><p>' + longToday() + ' · 5 сұрақ · таңдаған пәндеріңізден</p></div><div class="daily-side">' +
    (daily ? '<span class="daily-res">Бүгінгі нәтиже: ' + daily.score + ' / ' + daily.total + '</span><a class="btn btn-outline" href="#quiz-daily" data-act="restart">' + icon('redo') + ' Қайта тапсыру</a>'
      : '<a class="btn btn-lg" href="#quiz-daily" data-act="restart">Квизді бастау ' + icon('arrow') + '</a>') +
    '</div></div></section>' +

    '<section class="wrap sec-tight" aria-labelledby="sh"><div class="sec-head"><h2 id="sh">Пәндер</h2>' + chips() + '</div><div class="grid" id="sgrid">' + subjectGridHTML(d) + '</div></section>' +

    '<section class="band-soft sec"><div class="wrap"><div class="sec-head"><h2>Сынақ тесттер</h2><a href="#tests">Барлық тесттер</a></div><div class="tiles">' +
    '<a class="tile" href="#quiz-mixed" data-act="restart">' + icon('mix') + '<h3>Аралас сынақ</h3><p>Міндетті үш пәннен кездейсоқ 10 сұрақ.</p></a>' +
    '<a class="tile" href="#tests">' + icon('layers') + '<h3>Пән бойынша тест</h3><p>Әр пән мен тақырыпқа арналған жеке тесттер.</p></a>' +
    '<a class="tile" href="#quiz-mistakes" data-act="restart">' + icon('redo') + '<h3>Қателермен жұмыс</h3><p>' + (d.mistakes.length ? 'Қате кеткен ' + d.mistakes.length + ' сұрақты қайта шешіңіз.' : 'Қате кеткен сұрақтар осы жерге жиналады.') + '</p></a>' +
    '</div></div></section>' +

    '<section class="wrap sec"><h2>Қалай дайындаламыз?</h2><div class="tiles" style="margin-top:18px">' +
    '<div class="tile">' + icon('target') + '<h3>Пәндеріңді таңда</h3><p>Міндетті пәндерге екі бейіндік пәнді қос — жоспар соған қарай құрылады.</p></div>' +
    '<div class="tile">' + icon('book') + '<h3>Теорияны оқы</h3><p>Әр тақырыпта қысқа түсіндірме, негізгі ережелер және шешілген мысалдар бар.</p></div>' +
    '<div class="tile">' + icon('check') + '<h3>Тестпен бекіт</h3><p>Жауабыңды бірден тексеріп, түсіндірмені оқы. Қателер бөлек сақталады.</p></div>' +
    '<div class="tile">' + icon('calendar') + '<h3>Прогресті бақыла</h3><p>Күндік жоспар мен апталық мақсат дайындықты жүйелі етеді.</p></div>' +
    '</div></section>';
}

function pageSubjects() {
  const d = getData();
  return pageHead('Пәндер', 'Міндетті және бейіндік пәндер. Пәнді ашып, тақырыптарды оқыңыз және тест тапсырыңыз.') +
    '<section class="wrap sec"><div class="toolbar">' + chips() + '<label class="filter">' + icon('search') + '<span class="sr">Пәндерді атауы бойынша сүзу</span><input type="search" data-input="ftext" placeholder="Пән не тақырып атауы" value="' + esc(state.ftext) + '"></label></div>' +
    '<div class="grid" id="sgrid">' + subjectGridHTML(d) + '</div>' +
    (d.selected.length ? '' : '<p class="hint" style="margin-top:20px">«Менің пәндерім» сүзгісі үшін бейіндік пәндерді <a href="#plan">жоспар</a> немесе <a href="#cabinet">кабинет</a> бетінде таңдаңыз.</p>') +
    '</section>';
}

function pageSubject(sid) {
  const s = SUBJ[sid]; if (!s) return pageNotFound();
  const d = getData(), p = subjProgress(s, d);
  return '<section class="pagehead"><div class="wrap"><ol class="crumbs"><li><a href="#home">Басты бет</a></li><li><a href="#subjects">Пәндер</a></li><li aria-current="page">' + esc(s.name) + '</li></ol>' +
    '<div class="subj-head">' + sIcon(s, true) + '<div><h1 tabindex="-1" style="margin-bottom:6px">' + esc(s.name) + '</h1>' + groupTag(s) + '</div></div>' +
    '<p style="margin-top:14px">' + esc(s.desc) + '</p>' +
    '<div style="max-width:420px;margin-top:16px">' + bar(p.pct, s.name + ' прогресі') + '<span class="bar-label"><span>' + p.done + '/' + p.total + ' тақырып оқылды</span><span>' + p.pct + '%</span></span></div>' +
    '<div class="btns"><a class="btn btn-lg" href="#quiz-subject-' + s.id + '" data-act="restart">Пән бойынша тест (' + qCount(s.id) + ' сұрақ)</a></div></div></section>' +
    '<section class="wrap sec"><h2>Тақырыптар</h2><ol class="tlist">' +
    s.topics.map((t, i) => {
      const done = d.done[s.id + '/' + t.id];
      return '<li class="titem"><span class="tnum' + (done ? ' is-done' : '') + '" aria-hidden="true">' + (done ? icon('check') : i + 1) + '</span><div><h3><a href="#topic-' + s.id + '-' + t.id + '">' + esc(t.title) + '</a></h3><p>' + t.questions.length + ' сұрақ · ' + t.examples.length + ' мысал' + (done ? ' · <span class="tag tag-ok">Оқылды</span>' : '') + '</p></div>' +
        '<div class="btns"><a class="btn btn-outline btn-sm" href="#topic-' + s.id + '-' + t.id + '">Оқу</a><a class="btn btn-sm" href="#quiz-topic-' + s.id + '-' + t.id + '" data-act="restart">Тест</a></div></li>';
    }).join('') + '</ol>' + notice + '</section>';
}

function pageTopic(sid, tid) {
  const s = SUBJ[sid]; const t = s && s.topics.find(x => x.id === tid);
  if (!t) return pageNotFound();
  const d = getData(), key = s.id + '/' + t.id, done = !!d.done[key];
  const idx = s.topics.indexOf(t), prev = s.topics[idx - 1], next = s.topics[idx + 1];
  return '<section class="pagehead"><div class="wrap"><ol class="crumbs"><li><a href="#subjects">Пәндер</a></li><li><a href="#subject-' + s.id + '">' + esc(s.name) + '</a></li><li aria-current="page">' + (idx + 1) + '-тақырып</li></ol><h1 tabindex="-1">' + esc(t.title) + '</h1><p>' + esc(s.name) + ' · ' + t.questions.length + ' үлгі сұрақ</p></div></section>' +
    '<section class="wrap sec"><div class="topic"><article class="prose"><h2>Қысқа теория</h2>' + t.theory.map(p => '<p>' + esc(p) + '</p>').join('') +
    '<div class="keybox"><h2>Есте сақта</h2><ul>' + t.points.map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div>' +
    '<h2>Мысалдар</h2>' + t.examples.map(e => '<details class="example"><summary>' + esc(e.q) + '</summary><div class="ans"><p><b>Шешімі:</b> ' + esc(e.a) + '</p></div></details>').join('') +
    '<div class="pager">' + (prev ? '<a class="btn btn-outline" href="#topic-' + s.id + '-' + prev.id + '">' + icon('back') + ' ' + esc(prev.title) + '</a>' : '<a class="btn btn-outline" href="#subject-' + s.id + '">' + icon('back') + ' Пән бетіне</a>') +
    (next ? '<a class="btn btn-outline" href="#topic-' + s.id + '-' + next.id + '">' + esc(next.title) + ' ' + icon('arrow') + '</a>' : '') + '</div></article>' +
    '<aside class="side"><div class="card card-soft"><h2 style="font-size:20px">Тақырыпты бекіт</h2><p class="small muted">Теорияны оқып болған соң тест тапсырыңыз: әр жауаптан кейін түсіндірме көрсетіледі.</p>' +
    '<div class="btns" style="flex-direction:column;align-items:stretch"><a class="btn btn-lg" href="#quiz-topic-' + s.id + '-' + t.id + '" data-act="restart">Тест тапсыру (' + t.questions.length + ')</a>' +
    '<button type="button" class="btn btn-outline" data-act="toggle-done" data-arg="' + key + '" aria-pressed="' + done + '">' + (done ? icon('check') + ' Оқылды деп белгіленді' : 'Тақырыпты оқыдым') + '</button></div></div>' +
    '<div class="card">' + notice.replace('<p class="small muted">', '<p class="small muted" style="margin:0">') + '</div></aside></div></section>';
}

function pageTests() {
  const d = getData(), daily = dailyResult(d), f = state.testFilter;
  const subs = D.subjects.filter(s => f === 'all' || s.id === f);
  const last = id => d.results.find(r => r.id === id);
  const lastTxt = id => { const r = last(id); return r ? '<span class="tag' + (r.score / r.total >= .6 ? ' tag-ok' : '') + '">Соңғы: ' + r.score + '/' + r.total + '</span>' : ''; };
  return pageHead('Тесттер мен квиздер', 'Бір немесе бірнеше дұрыс жауабы бар сұрақтар. Жауапты бірден тексеріп, түсіндірмені оқыңыз. Соңында ұпай мен қателер көрсетіледі.') +
    '<section class="wrap sec"><div class="tiles">' +
    '<a class="tile" href="#quiz-daily" data-act="restart">' + icon('bolt') + '<h3>Бүгінгі квиз</h3><p>' + (daily ? 'Бүгінгі нәтиже: ' + daily.score + '/' + daily.total + '. Қайта тапсыруға болады.' : '5 сұрақ, күн сайын жаңарады.') + '</p></a>' +
    '<a class="tile" href="#quiz-mixed" data-act="restart">' + icon('mix') + '<h3>Аралас сынақ</h3><p>Міндетті пәндерден кездейсоқ 10 сұрақ.</p></a>' +
    '<a class="tile" href="#quiz-mistakes" data-act="restart">' + icon('redo') + '<h3>Қателермен жұмыс</h3><p>' + (d.mistakes.length ? d.mistakes.length + ' сұрақ қайталауды күтіп тұр.' : 'Әзірге қате жоқ — керемет!') + '</p></a>' +
    '</div></section>' +
    '<section class="wrap sec" style="padding-top:0"><div class="toolbar"><h2 style="margin:0">Пәндер мен тақырыптар бойынша</h2><div class="sel" style="margin:0;min-width:240px"><label for="tf">Пәнді сүзу</label><select id="tf" data-input="testFilter"><option value="all">Барлық пәндер</option>' +
    D.subjects.map(s => '<option value="' + s.id + '"' + (f === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('') + '</select></div></div>' +
    subs.map(s => '<div class="group"><div class="group-h">' + sIcon(s) + '<h3>' + esc(s.name) + '</h3>' + groupTag(s) + '</div><ul class="qlist">' +
      '<li class="qrow"><span><b>Пән бойынша толық тест</b> <span class="muted small">· ' + qCount(s.id) + ' сұрақ</span> ' + lastTxt('quiz-subject-' + s.id) + '</span><a class="btn btn-sm" href="#quiz-subject-' + s.id + '" data-act="restart">Бастау</a></li>' +
      s.topics.map(t => '<li class="qrow"><span><b>' + esc(t.title) + '</b> <span class="muted small">· ' + t.questions.length + ' сұрақ</span> ' + lastTxt('quiz-topic-' + s.id + '-' + t.id) + '</span><a class="btn btn-outline btn-sm" href="#quiz-topic-' + s.id + '-' + t.id + '" data-act="restart">Бастау</a></li>').join('') +
      '</ul></div>').join('') + notice + '</section>';
}

/* ───────── Тест қозғалтқышы ───────── */
function buildQuiz(id) {
  const p = id.split('-'), d = getData();
  let keys = [], title = '', back = '#tests', sub = 'Сынақ тест';
  if (p[1] === 'daily') {
    const ids = mySubjects(d).map(s => s.id);
    keys = shuffle(QUESTIONS.filter(q => ids.includes(q.sid)), seedRand('daily-' + today())).slice(0, 5).map(q => q.key);
    title = 'Бүгінгі квиз'; sub = longToday();
  } else if (p[1] === 'mixed') {
    keys = shuffle(QUESTIONS.filter(q => SUBJ[q.sid].group === 'mandatory')).slice(0, 10).map(q => q.key);
    title = 'Аралас сынақ'; sub = 'Міндетті пәндер';
  } else if (p[1] === 'mistakes') {
    keys = d.mistakes.filter(k => QMAP[k]).slice(0, 10);
    title = 'Қателермен жұмыс'; sub = 'Бұрын қате кеткен сұрақтар';
  } else if (p[1] === 'subject' && SUBJ[p[2]]) {
    keys = shuffle(QUESTIONS.filter(q => q.sid === p[2])).slice(0, 15).map(q => q.key);
    title = SUBJ[p[2]].name; sub = 'Пән бойынша тест'; back = '#subject-' + p[2];
  } else if (p[1] === 'topic' && SUBJ[p[2]]) {
    const t = SUBJ[p[2]].topics.find(x => x.id === p[3]);
    if (t) { keys = QUESTIONS.filter(q => q.sid === p[2] && q.tid === p[3]).map(q => q.key); title = t.title; sub = SUBJ[p[2]].name; back = '#topic-' + p[2] + '-' + p[3]; }
  } else return null;
  return { id, title, sub, back, keys, i: 0, ans: keys.map(() => ({ sel: [], checked: false, ok: false })), done: false, saved: false };
}
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
const optText = (q, list) => list.map(i => LETTERS[i] + ') ' + q.options[i]).join('; ');

function pageQuiz(...args) {
  const id = ['quiz'].concat(args).join('-');
  if (!state.quiz || state.quiz.id !== id) state.quiz = buildQuiz(id);
  const Q = state.quiz;
  if (!Q) return pageNotFound();
  if (!Q.keys.length) {
    return pageHead(esc(Q.title), '') + '<section class="wrap sec"><div class="empty"><p>' + (args[0] === 'mistakes' ? 'Қате кеткен сұрақтар жоқ. Тест тапсырыңыз — қателер осында жиналады.' : 'Бұл тестте сұрақ табылмады.') + '</p><a class="btn" href="#tests">Тесттер тізіміне</a></div></section>';
  }
  if (Q.done) return quizResult(Q);
  const q = QMAP[Q.keys[Q.i]], a = Q.ans[Q.i], multi = q.type === 'multiple', n = Q.keys.length, s = SUBJ[q.sid];
  const pct = Math.round(Q.i / n * 100);
  const opts = q.options.map((o, i) => {
    const sel = a.sel.includes(i), cor = q.correct.includes(i);
    let cls = 'opt' + (multi ? ' multi' : '') + (sel ? ' is-sel' : '');
    let badge = '';
    if (a.checked) {
      cls += ' is-locked';
      if (cor) { cls += ' is-correct'; badge = '<span class="opt-s">Дұрыс жауап</span>'; } else if (sel) { cls += ' is-wrong'; badge = '<span class="opt-s">Сіздің жауабыңыз</span>'; }
    }
    return '<label class="' + cls + '"><input type="' + (multi ? 'checkbox' : 'radio') + '" name="opt" value="' + i + '"' + (sel ? ' checked' : '') + (a.checked ? ' disabled' : '') + ' data-act="answer"><span class="opt-l" aria-hidden="true">' + LETTERS[i] + '</span><span class="opt-t">' + esc(o) + '</span>' + badge + '</label>';
  }).join('');
  const fb = a.checked ? '<div class="fb ' + (a.ok ? 'fb-ok' : 'fb-bad') + '" id="fb" tabindex="-1" role="status"><p class="fb-h">' + icon(a.ok ? 'check' : 'x') + (a.ok ? 'Дұрыс!' : 'Қате.') + '</p>' +
    (a.ok ? '' : '<p><b>Дұрыс жауап:</b> ' + esc(optText(q, q.correct)) + '</p>') + '<p><b>Түсіндірме:</b> ' + esc(q.explain) + '</p></div>' : '';
  const last = Q.i === n - 1;
  return '<section class="wrap sec"><div class="quiz"><div class="quiz-top"><div><p class="muted small" style="margin:0">' + esc(Q.sub) + '</p><h1 tabindex="-1" style="font-size:clamp(24px,3vw,32px);margin:0">' + esc(Q.title) + '</h1></div>' +
    '<a class="btn btn-outline btn-sm" href="' + Q.back + '">' + icon('back') + ' Тестті тоқтату</a></div>' +
    bar(pct, 'Тест барысы') + '<span class="bar-label"><span>Сұрақ ' + (Q.i + 1) + ' / ' + n + '</span><span>Дұрыс: ' + Q.ans.filter(x => x.ok).length + '</span></span>' +
    '<div class="qcard"><div class="qmeta"><span class="tag">' + esc(s.name) + '</span><span class="tag' + (multi ? ' tag-m' : '') + '">' + (multi ? 'Бірнеше дұрыс жауап' : 'Бір дұрыс жауап') + '</span></div>' +
    '<fieldset class="opts"><legend class="qtext">' + esc(q.q) + '</legend>' + (multi ? '<p class="qhint">Барлық дұрыс нұсқаны белгілеңіз. Ұпай барлығы дұрыс белгіленгенде ғана беріледі.</p>' : '') + opts + '</fieldset>' + fb +
    '<div class="qactions">' + (a.checked
      ? '<span></span><button type="button" class="btn btn-lg" data-act="' + (last ? 'finish' : 'next') + '">' + (last ? 'Нәтижені көру' : 'Келесі сұрақ') + ' ' + icon('arrow') + '</button>'
      : '<span class="small muted" style="align-self:center">' + (multi ? 'Бірнеше нұсқа таңдауға болады' : 'Бір нұсқаны таңдаңыз') + '</span><button type="button" class="btn btn-lg" data-act="check"' + (a.sel.length ? '' : ' disabled') + '>Тексеру</button>') +
    '</div></div><p style="margin-top:18px">' + notice + '</p></div></section>';
}

function finishQuiz() {
  const Q = state.quiz; if (!Q || Q.saved) return;
  const d = getData();
  const wrong = Q.keys.filter((k, i) => !Q.ans[i].ok);
  const right = Q.keys.filter((k, i) => Q.ans[i].ok);
  const score = right.length;
  d.results.unshift({ id: Q.id, title: Q.title, sub: Q.sub, score, total: Q.keys.length, date: new Date().toISOString(), day: today(), wrong });
  d.results = d.results.slice(0, 40);
  d.mistakes = d.mistakes.filter(k => !right.includes(k));
  wrong.forEach(k => { if (!d.mistakes.includes(k)) d.mistakes.unshift(k); });
  d.mistakes = d.mistakes.slice(0, 60);
  bump(d);
  saveData(d);
  Q.done = true; Q.saved = true;
}

function quizResult(Q) {
  const n = Q.keys.length, score = Q.ans.filter(a => a.ok).length, pct = Math.round(score / n * 100);
  const msg = pct >= 85 ? 'Керемет нәтиже! Осы қарқынды сақтаңыз.' : pct >= 60 ? 'Жақсы нәтиже. Қате кеткен сұрақтардың түсіндірмесін оқып шығыңыз.' : 'Тақырыпты қайталап, тестті қайта тапсырып көріңіз. Әр қате — үйренуге мүмкіндік.';
  const wrong = Q.keys.map((k, i) => ({ q: QMAP[k], a: Q.ans[i] })).filter(x => !x.a.ok);
  const topicLink = Q.id.startsWith('quiz-topic-') ? Q.back : null;
  return '<section class="wrap sec"><div class="quiz"><p class="muted small" style="margin:0">' + esc(Q.sub) + '</p><h1 tabindex="-1">Нәтиже: ' + esc(Q.title) + '</h1>' +
    '<div class="qcard"><div class="result-top">' + ring(pct, 'Нәтиже ' + pct + ' пайыз', 150) + '<div><p style="font:800 clamp(30px,4vw,42px)/1.1 var(--hf);color:var(--head);margin:0 0 6px">' + score + ' / ' + n + ' ұпай</p><p>' + msg + '</p>' +
    '<div class="btns"><a class="btn" href="#' + Q.id + '" data-act="restart">' + icon('redo') + ' Қайта тапсыру</a>' +
    (wrong.length ? '<a class="btn btn-outline" href="#quiz-mistakes" data-act="restart">Қателермен жұмыс</a>' : '') +
    (topicLink ? '<a class="btn btn-outline" href="' + topicLink + '">Теорияға оралу</a>' : '<a class="btn btn-outline" href="#tests">Тесттер тізіміне</a>') + '</div></div></div></div>' +
    '<h2 style="margin-top:34px">' + (wrong.length ? 'Қате кеткен сұрақтар (' + wrong.length + ')' : 'Қате кеткен сұрақ жоқ') + '</h2>' +
    (wrong.length ? '<ul class="wrong">' + wrong.map(x => '<li><p class="wq">' + esc(x.q.q) + '</p><p><span class="ans-bad">Сіздің жауабыңыз:</span> ' + esc(optText(x.q, x.a.sel) || 'жауап берілмеді') + '</p><p><span class="ans-ok">Дұрыс жауап:</span> ' + esc(optText(x.q, x.q.correct)) + '</p><p class="muted">' + esc(x.q.explain) + '</p></li>').join('') + '</ul>'
      : '<p class="empty">Барлық сұраққа дұрыс жауап бердіңіз. Жарайсыз!</p>') +
    (Auth.current() ? '' : '<p style="margin-top:20px" class="small">Нәтижелер осы браузерде қонақ ретінде сақталды. Прогресіңізді аккаунтқа сақтау үшін <a href="#register">тіркеліңіз</a>.</p>') +
    '</div></section>';
}

/* ───────── Жоспар ───────── */
function checkRow(x, d, withSubj, pre = 'chk') {
  const done = !!d.done[x.key], id = pre + '-' + x.key.replace('/', '-');
  return '<li class="check' + (done ? ' is-done' : '') + '"><input type="checkbox" id="' + id + '" data-act="done" data-arg="' + x.key + '"' + (done ? ' checked' : '') + '><label for="' + id + '"><span>' + esc(x.t.title) + '</span>' + (withSubj ? '<small>' + esc(x.s.name) + '</small>' : '') + '</label><a href="#topic-' + x.s.id + '-' + x.t.id + '">Оқу</a></li>';
}
function pagePlan() {
  const d = getData(), plan = todayPlan(d), w = weekStats(d), daily = dailyResult(d);
  const subs = mySubjects(d), all = TOPICS.filter(x => subs.includes(x.s)), allDone = all.filter(x => d.done[x.key]).length;
  const overall = all.length ? Math.round(allDone / all.length * 100) : 0;
  const opt = (vals, cur) => vals.map(v => '<option value="' + v + '"' + (v === cur ? ' selected' : '') + '>' + v + '</option>').join('');
  return pageHead('Дайындық жоспары', 'Күн сайын бірнеше тақырып оқып, бүгінгі квизді тапсырыңыз. Орындалған тақырыптарды белгілеңіз — прогресс автоматты түрде есептеледі.') +
    '<section class="wrap sec"><div class="two"><div class="card"><div class="row-between"><h2 style="margin:0">Бүгін, ' + longToday() + '</h2><span class="tag">' + plan.filter(x => d.done[x.key]).length + ' / ' + plan.length + ' тақырып</span></div>' +
    (plan.length ? '<ul class="checks" style="margin-top:16px">' + plan.map(x => checkRow(x, d, true, 'today')).join('') : '<p class="empty" style="margin-top:16px">Таңдалған пәндердегі барлық тақырып оқылды! Тесттермен білімді бекітіңіз.</p><ul class="checks">') +
    '<li class="check' + (daily ? ' is-done' : '') + '"><span class="check-ic' + (daily ? ' on' : '') + '" aria-hidden="true">' + (daily ? icon('check') : '') + '</span><label><span>Бүгінгі квизді тапсыру</span><small>' + (daily ? 'Орындалды: ' + daily.score + '/' + daily.total : '5 сұрақ') + '</small></label><a href="#quiz-daily" data-act="restart">' + (daily ? 'Қайта' : 'Бастау') + '</a></li></ul></div>' +
    '<div class="card card-soft"><div class="row-between"><div><h2 style="margin:0 0 4px">Апталық мақсат</h2><p class="small muted" style="margin:0">' + w.sum + ' / ' + d.weeklyGoal + ' әрекет</p></div>' + ring(w.pct, 'Апталық мақсат ' + w.pct + ' пайыз', 96) + '</div><div style="margin:18px 0">' + weekChart(d) + '</div>' +
    '<div class="sel"><label for="perDay">Күніне неше тақырып оқимын</label><select id="perDay" data-input="perDay">' + opt([1, 2, 3, 4, 5], d.perDay) + '</select></div>' +
    '<div class="sel"><label for="weeklyGoal">Апталық мақсат (әрекет саны)</label><select id="weeklyGoal" data-input="weeklyGoal">' + opt([5, 10, 15, 20, 25, 30], d.weeklyGoal) + '</select></div></div></div></section>' +
    '<section class="wrap sec" style="padding-top:0"><div class="card"><h2>Менің пәндерім</h2>' + subjectPicker(d) + '</div></section>' +
    '<section class="wrap sec" style="padding-top:0"><div class="row-between" style="margin-bottom:14px"><h2 style="margin:0">Барлық тақырыптар</h2><span class="tag">Жалпы прогресс: ' + overall + '%</span></div>' + bar(overall, 'Жалпы прогресс') +
    '<div style="margin-top:18px">' + subs.map(s => {
      const p = subjProgress(s, d);
      return '<details class="acc"' + (p.done < p.total ? ' open' : '') + '><summary>' + sIcon(s) + '<div><h3>' + esc(s.name) + '</h3>' + bar(p.pct, s.name + ' прогресі') + '</div><span class="tag">' + p.done + '/' + p.total + '</span></summary><div class="acc-body"><ul class="checks">' + TOPICS.filter(x => x.s === s).map(x => checkRow(x, d, false)).join('') + '</ul></div></details>';
    }).join('') + '</div></section>';
}

/* ───────── Кабинет ───────── */
function pageCabinet() {
  const u = Auth.current();
  if (!u) {
    return '<section class="auth-page"><div class="auth-card" style="text-align:center"><span class="s-ic s-ic-lg is-m" style="margin:0 auto 16px">' + icon('user') + '</span><h1 tabindex="-1">Жеке кабинет</h1><p class="sub">Кабинетке кіру үшін аккаунтыңызға кіріңіз. Әр аккаунттың оқу прогресі бөлек сақталады.</p><div class="btns" style="justify-content:center"><a class="btn btn-lg" href="#login" data-act="after" data-arg="cabinet">Кіру</a><a class="btn btn-outline btn-lg" href="#register" data-act="after" data-arg="cabinet">Тіркелу</a></div></div></section>';
  }
  const d = getData(), w = weekStats(d);
  const all = TOPICS.length, done = TOPICS.filter(x => d.done[x.key]).length, pct = Math.round(done / all * 100);
  const avg = d.results.length ? Math.round(d.results.reduce((a, r) => a + r.score / r.total, 0) / d.results.length * 100) : 0;
  const initials = u.name.trim().split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  return pageHead('Жеке кабинет', '', '<div class="profile" style="margin-top:6px"><span class="avatar" aria-hidden="true">' + esc(initials) + '</span><div><p style="font:700 21px/1.2 var(--hf);color:var(--head);margin:0">' + esc(u.name) + '</p><p class="muted" style="margin:2px 0 0">' + esc(u.email) + ' · тіркелген күні: ' + fmtDate(u.created).split(',')[0] + '</p></div><button type="button" class="btn btn-outline" data-act="logout" style="margin-left:auto">' + icon('logout') + ' Шығу</button></div>') +
    '<section class="wrap sec"><div class="stats">' +
    '<div class="stat"><b>' + pct + '%</b><span>Жалпы прогресс</span></div>' +
    '<div class="stat"><b>' + done + ' / ' + all + '</b><span>Оқылған тақырып</span></div>' +
    '<div class="stat"><b>' + d.results.length + '</b><span>Тапсырылған тест</span></div>' +
    '<div class="stat"><b>' + avg + '%</b><span>Орташа нәтиже</span></div>' +
    '<div class="stat"><b>' + d.mistakes.length + '</b><span>Қайталауды күтетін сұрақ</span></div>' +
    '</div></section>' +
    '<section class="wrap sec" style="padding-top:0"><div class="two"><div class="card"><h2>Пәндер бойынша прогресс</h2>' +
    mySubjects(d).map(s => { const p = subjProgress(s, d); return '<div style="margin-bottom:14px"><div class="row-between" style="margin-bottom:6px"><a href="#subject-' + s.id + '" style="font-weight:600">' + esc(s.name) + '</a><span class="small muted">' + p.done + '/' + p.total + '</span></div>' + bar(p.pct, s.name + ' прогресі') + '</div>'; }).join('') +
    '<h3 style="margin-top:24px">Таңдаған пәндерім</h3>' + subjectPicker(d) + '</div>' +
    '<div class="card card-soft"><div class="row-between"><div><h2 style="margin:0 0 4px">Осы апта</h2><p class="small muted" style="margin:0">' + w.sum + ' / ' + d.weeklyGoal + ' әрекет</p></div>' + ring(w.pct, 'Апталық мақсат ' + w.pct + ' пайыз', 96) + '</div><div style="margin:18px 0">' + weekChart(d) + '</div><div class="btns"><a class="btn" href="#plan">Жоспарды ашу</a>' + (d.mistakes.length ? '<a class="btn btn-outline" href="#quiz-mistakes" data-act="restart">Қателермен жұмыс</a>' : '') + '</div></div></div></section>' +
    '<section class="wrap sec" style="padding-top:0"><div class="card"><h2>Соңғы тест нәтижелері</h2>' +
    (d.results.length ? '<div class="scroll"><table class="stack"><thead><tr><th>Тест</th><th>Түрі</th><th>Күні</th><th class="num">Ұпай</th><th class="num">Нәтиже</th></tr></thead><tbody>' +
      d.results.slice(0, 10).map(r => '<tr><td data-l="Тест"><a href="#' + esc(r.id) + '" data-act="restart">' + esc(r.title) + '</a></td><td data-l="Түрі">' + esc(r.sub || '') + '</td><td data-l="Күні">' + fmtDate(r.date) + '</td><td class="num" data-l="Ұпай">' + r.score + ' / ' + r.total + '</td><td class="num" data-l="Нәтиже"><span class="tag' + (r.score / r.total >= .6 ? ' tag-ok' : '') + '">' + Math.round(r.score / r.total * 100) + '%</span></td></tr>').join('') + '</tbody></table></div>'
      : '<p class="empty">Әзірге тест тапсырылмаған. <a href="#tests">Алғашқы тестті бастаңыз</a>.</p>') +
    '</div></section>' +
    '<section class="wrap sec" style="padding-top:0"><div class="card"><h2 style="font-size:20px">Деректерді басқару</h2><p class="small muted">Прогресс пен нәтижелер осы браузерде, тек сіздің аккаунтыңызға байланысты сақталады.</p><button type="button" class="btn btn-danger" data-act="reset-progress">Прогресті тазалау</button></div></section>';
}

/* ───────── Тіркелу / кіру ───────── */
function field(o) {
  const pw = o.type === 'password';
  return '<div class="field"><label for="' + o.id + '">' + o.label + '</label><div class="inp' + (pw ? ' has-eye' : '') + '"><input id="' + o.id + '" name="' + o.id + '" type="' + (o.type || 'text') + '" autocomplete="' + (o.auto || 'off') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + ' value="' + esc(o.value || '') + '" aria-describedby="' + o.id + '-err' + (o.hint ? ' ' + o.id + '-hint' : '') + '">' +
    (pw ? '<button type="button" class="eye" data-act="eye" data-arg="' + o.id + '" aria-pressed="false" aria-label="Құпиясөзді көрсету">' + icon('eye') + '<span aria-hidden="true">Көрсету</span></button>' : '') + '</div>' +
    (o.hint ? '<p class="hint" id="' + o.id + '-hint">' + o.hint + '</p>' : '') + '<p class="err" id="' + o.id + '-err"></p></div>';
}
const authWrap = inner => '<section class="auth-page"><div class="wrap"><div class="auth-card">' + inner + '</div></div></section>';

function pageLogin() {
  const u = Auth.current();
  if (u) return authWrap('<h1 tabindex="-1">Сіз жүйедесіз</h1><p class="sub">' + esc(u.name) + ' (' + esc(u.email) + ') ретінде кірдіңіз.</p><div class="btns"><a class="btn" href="#cabinet">Кабинетке өту</a><button type="button" class="btn btn-outline" data-act="logout">Шығу</button></div>');
  return authWrap('<h1 tabindex="-1">Кіру</h1><p class="sub">Email мен құпиясөзді енгізіп, аккаунтыңызға кіріңіз.</p>' +
    '<form class="form" data-form="login" novalidate><div class="form-msg" role="alert"></div>' +
    field({ id: 'email', label: 'Email', type: 'email', auto: 'email', mode: 'email' }) +
    field({ id: 'password', label: 'Құпиясөз', type: 'password', auto: 'current-password' }) +
    '<div class="row-between"><a href="#reset">Құпиясөзді ұмыттыңыз ба?</a></div>' +
    '<button class="btn btn-lg" type="submit">Кіру</button></form>' +
    '<p class="auth-alt">Аккаунтыңыз жоқ па? <a href="#register">Тіркеліңіз</a></p>');
}
function pageRegister() {
  if (Auth.current()) return pageLogin();
  return authWrap('<h1 tabindex="-1">Тіркелу</h1><p class="sub">Аккаунт ашыңыз — оқу прогресі мен тест нәтижелері сізге бөлек сақталады.</p>' +
    '<form class="form" data-form="register" novalidate><div class="form-msg" role="alert"></div>' +
    field({ id: 'name', label: 'Аты', auto: 'name' }) +
    field({ id: 'email', label: 'Email', type: 'email', auto: 'email', mode: 'email' }) +
    field({ id: 'password', label: 'Құпиясөз', type: 'password', auto: 'new-password', hint: 'Кемінде 6 таңба, оның ішінде әріп пен сан болсын.' }) +
    '<button class="btn btn-lg" type="submit">Тіркелу</button></form>' +
    '<p class="auth-alt">Аккаунтыңыз бар ма? <a href="#login">Кіру</a></p>');
}
function pageReset() {
  const r = state.reset;
  if (r.step === 2) {
    return authWrap('<h1 tabindex="-1">Жаңа құпиясөз</h1><p class="sub">' + esc(r.email) + ' аккаунты үшін растау кодын және жаңа құпиясөзді енгізіңіз.</p>' +
      '<div class="demo-box" style="margin-bottom:18px"><p style="margin:0 0 6px"><b>Демо режим:</b> нақты сайтта код email-ге жіберіледі. Бұл нұсқада сервер жоқ, сондықтан код осы жерде көрсетіледі:</p><code>' + esc(r.code) + '</code></div>' +
      '<form class="form" data-form="reset2" novalidate><div class="form-msg" role="alert"></div>' +
      field({ id: 'code', label: 'Растау коды', auto: 'one-time-code', mode: 'numeric' }) +
      field({ id: 'password', label: 'Жаңа құпиясөз', type: 'password', auto: 'new-password', hint: 'Кемінде 6 таңба, оның ішінде әріп пен сан болсын.' }) +
      '<button class="btn btn-lg" type="submit">Құпиясөзді жаңарту</button></form>' +
      '<p class="auth-alt"><button type="button" class="link-btn" data-act="reset-back">Басқа email енгізу</button></p>');
  }
  return authWrap('<h1 tabindex="-1">Құпиясөзді қалпына келтіру</h1><p class="sub">Тіркелген email-ді енгізіңіз. Біз растау кодын береміз.</p>' +
    '<form class="form" data-form="reset1" novalidate><div class="form-msg" role="alert"></div>' +
    field({ id: 'email', label: 'Email', type: 'email', auto: 'email', mode: 'email', value: r.email }) +
    '<button class="btn btn-lg" type="submit">Код алу</button></form>' +
    '<p class="auth-alt"><a href="#login">Кіру бетіне оралу</a></p>');
}

/* ───────── Іздеу ───────── */
function hl(text, q) {
  const t = String(text), i = t.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return esc(t.length > 160 ? t.slice(0, 160) + '…' : t);
  const start = Math.max(0, i - 60), end = Math.min(t.length, i + q.length + 90);
  return (start ? '…' : '') + esc(t.slice(start, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length, end)) + (end < t.length ? '…' : '');
}
function searchResults(q) {
  const s = q.trim(); if (s.length < 2) return '<p class="empty">Кемінде 2 әріп енгізіңіз.</p>';
  const L = s.toLowerCase(), out = [];
  D.subjects.forEach(x => { if ((x.name + ' ' + x.desc).toLowerCase().includes(L)) out.push('<li><a href="#subject-' + x.id + '"><small>Пән</small><b>' + hl(x.name, s) + '</b><br><span class="small">' + hl(x.desc, s) + '</span></a></li>'); });
  TOPICS.forEach(x => {
    const body = x.t.title + ' ' + x.t.theory.join(' ') + ' ' + x.t.points.join(' ');
    if (body.toLowerCase().includes(L)) {
      const src = x.t.title.toLowerCase().includes(L) ? x.t.theory[0] : (x.t.theory.concat(x.t.points).find(p => p.toLowerCase().includes(L)) || x.t.theory[0]);
      out.push('<li><a href="#topic-' + x.s.id + '-' + x.t.id + '"><small>Тақырып · ' + esc(x.s.name) + '</small><b>' + hl(x.t.title, s) + '</b><br><span class="small">' + hl(src, s) + '</span></a></li>');
    }
  });
  QUESTIONS.forEach(x => { if ((x.q + ' ' + x.options.join(' ')).toLowerCase().includes(L)) out.push('<li><a href="#quiz-topic-' + x.sid + '-' + x.tid + '" data-act="restart"><small>Тест сұрағы · ' + esc(SUBJ[x.sid].name) + '</small><span>' + hl(x.q, s) + '</span></a></li>'); });
  return out.length ? '<p class="muted">Табылды: ' + out.length + '</p><ul class="results">' + out.slice(0, 40).join('') + '</ul>' : '<p class="empty">«' + esc(s) + '» бойынша ештеңе табылмады. Басқа сөзбен іздеп көріңіз.</p>';
}
function pageSearch() {
  return pageHead('Іздеу', 'Пәндер, тақырыптар және тест сұрақтары бойынша іздеу.') +
    '<section class="wrap sec"><form class="search" role="search" data-form="search" style="max-width:640px;margin:0 0 24px;flex:none;min-height:56px"><label class="sr" for="q2">Іздеу сөзі</label><input id="q2" name="q" type="search" value="' + esc(state.q) + '" placeholder="Мысалы: пайыз, Алаш, митохондрия"><button type="submit" aria-label="Іздеу">' + icon('search') + '</button></form>' +
    '<div id="sres">' + (state.q ? searchResults(state.q) : '<p class="muted">Іздеу сөзін енгізіңіз.</p>') + '</div></section>';
}

/* ───────── Сайт туралы, байланыс ───────── */
function pageAbout() {
  return pageHead('Сайт туралы', 'Info Lab — жасөспірімдерге ҰБТ-ға қазақ тілінде жүйелі дайындалуға көмектесетін оқу платформасы.') +
    '<section class="wrap sec"><div class="two"><div class="prose"><h2>Біздің мақсат</h2><p>Дайындықты түсінікті әрі тұрақты ету: күрделі тақырыпты қысқа теория мен шешілген мысал арқылы түсіндіру, ал білімді бірден тексерілетін тесттермен бекіту.</p>' +
    '<h2>Сайтта не бар?</h2><p>Қазақстан тарихы, математикалық сауаттылық, оқу сауаттылығы және бейіндік пәндер: математика, физика, химия, биология, география, информатика, дүниежүзі тарихы. Әр пәнде тақырыптар, қысқа теория, мысалдар және үлгі сұрақтар бар.</p>' +
    '<h2>Маңызды ескерту</h2><p>Сайттағы барлық сұрақтар — оқу мақсатында құрастырылған үлгілер. Олар ҰБТ-ның ресми сұрақтары емес және нақты емтихан форматын толық қайталамайды. Емтихан ережелері мен форматы туралы ресми ақпаратты Ұлттық тестілеу орталығының сайтынан қараңыз.</p>' +
    '<h2>Деректер қалай сақталады?</h2><p>Бұл — демонстрациялық нұсқа. Аккаунттар, прогресс пен нәтижелер тек осы браузердің жергілікті жадында (localStorage) сақталады және ешқайда жіберілмейді. Басқа құрылғыдан кірсеңіз, деректер көрінбейді. Құпиясөз ашық түрде сақталмайды, бірақ бұл нұсқа нақты сервердегі қорғаныстың орнын баспайды.</p></div>' +
    '<aside class="side"><div class="card card-soft"><h2 style="font-size:20px">Қысқаша сандар</h2><div class="stats" style="grid-template-columns:1fr 1fr"><div class="stat"><b>' + D.subjects.length + '</b><span>пән</span></div><div class="stat"><b>' + TOPICS.length + '</b><span>тақырып</span></div><div class="stat"><b>' + QUESTIONS.length + '</b><span>үлгі сұрақ</span></div><div class="stat"><b>' + QUESTIONS.filter(q => q.type === 'multiple').length + '</b><span>көп жауапты</span></div></div></div>' +
    '<div class="card"><p style="margin:0">Сайт авторы: <b>Khamza</b>. Ұсыныс пен пікіріңізді <a href="#contact">байланыс</a> беті арқылы жазыңыз.</p></div></aside></div></section>';
}
function pageContact() {
  const u = Auth.current();
  return pageHead('Байланыс', 'Сұрағыңыз, ұсынысыңыз немесе қате тапсаңыз — бізге жазыңыз.') +
    '<section class="wrap sec"><div class="two"><div class="card"><h2>Хабарлама жіберу</h2>' +
    '<form class="form" data-form="contact" novalidate><div class="form-msg" role="alert"></div>' +
    field({ id: 'name', label: 'Аты', auto: 'name', value: u ? u.name : '' }) +
    field({ id: 'email', label: 'Email', type: 'email', auto: 'email', mode: 'email', value: u ? u.email : '' }) +
    '<div class="field"><label for="topic">Тақырып</label><select id="topic" name="topic"><option>Сұрақ</option><option>Ұсыныс</option><option>Контенттегі қате</option><option>Техникалық мәселе</option></select></div>' +
    '<div class="field"><label for="message">Хабарлама</label><textarea id="message" name="message" aria-describedby="message-err"></textarea><p class="err" id="message-err"></p></div>' +
    '<button class="btn btn-lg" type="submit">Жіберу</button><p class="hint">Демо нұсқада хабарлама серверге жіберілмейді, тек осы браузерде сақталады.</p></form></div>' +
    '<div class="faq"><h2>Жиі қойылатын сұрақтар</h2>' +
    '<details><summary>Сайт тегін бе?</summary><p>Иә, барлық материалдар мен тесттер тегін.</p></details>' +
    '<details><summary>Сұрақтар ресми ҰБТ сұрақтары ма?</summary><p>Жоқ. Бұл — оқу мақсатындағы үлгі сұрақтар. Олар тақырыпты түсінуге және жаттығуға арналған.</p></details>' +
    '<details><summary>Прогресім неге басқа құрылғыда көрінбейді?</summary><p>Демо нұсқада деректер тек осы браузерде сақталады. Сервер қосылғанда прогресс барлық құрылғыда қолжетімді болады.</p></details>' +
    '<details><summary>Құпиясөзді ұмытсам не істеймін?</summary><p><a href="#reset">Құпиясөзді қалпына келтіру</a> бетіне өтіп, тіркелген email-ді енгізіңіз.</p></details>' +
    '<details><summary>Бейіндік пәндерді қалай таңдаймын?</summary><p><a href="#plan">Жоспар</a> немесе <a href="#cabinet">кабинет</a> бетінде екі бейіндік пәнді белгілеңіз.</p></details></div></div></section>';
}
function pageNotFound() {
  return pageHead('Бет табылмады', 'Сіз іздеген бет жоқ немесе мекенжайы өзгерген.', '<div class="btns"><a class="btn" href="#home">Басты бетке</a><a class="btn btn-outline" href="#subjects">Пәндер</a></div>');
}

/* ═════════ МАРШРУТТАУ ═════════ */
const PAGES = { home: pageHome, subjects: pageSubjects, subject: pageSubject, topic: pageTopic, tests: pageTests, quiz: pageQuiz, plan: pagePlan, cabinet: pageCabinet, login: pageLogin, register: pageRegister, reset: pageReset, search: pageSearch, about: pageAbout, contact: pageContact };
const TITLES = { home: 'ҰБТ-ға дайындық', subjects: 'Пәндер', subject: 'Пән', topic: 'Тақырып', tests: 'Тесттер', quiz: 'Тест', plan: 'Дайындық жоспары', cabinet: 'Жеке кабинет', login: 'Кіру', register: 'Тіркелу', reset: 'Құпиясөзді қалпына келтіру', search: 'Іздеу', about: 'Сайт туралы', contact: 'Байланыс' };
const NAV_OF = { home: 'home', subjects: 'subjects', subject: 'subjects', topic: 'subjects', tests: 'tests', quiz: 'tests', plan: 'plan', cabinet: 'cabinet' };

function parse() {
  let h = location.hash.slice(1);
  try { h = decodeURIComponent(h); } catch (e) { /* ignore */ }
  const p = (h || 'home').split('-');
  return { name: p[0], args: p.slice(1) };
}
function render(opts = {}) {
  const r = parse(), fn = PAGES[r.name];
  closeMenu();
  app.innerHTML = fn ? fn(...r.args) : pageNotFound();
  let title = TITLES[r.name] || 'Бет табылмады';
  if (r.name === 'subject' && SUBJ[r.args[0]]) title = SUBJ[r.args[0]].name;
  if (r.name === 'topic' && SUBJ[r.args[0]]) { const t = SUBJ[r.args[0]].topics.find(x => x.id === r.args[1]); if (t) title = t.title; }
  if (r.name === 'quiz' && state.quiz) title = state.quiz.title;
  document.title = title + ' — Info Lab';
  $$('[data-nav]').forEach(a => { if (a.dataset.nav === NAV_OF[r.name]) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  renderAuth();
  if (opts.focusId) { const el = document.getElementById(opts.focusId); if (el) el.focus({ preventScroll: true }); return; }
  if (opts.keepScroll) return;
  window.scrollTo(0, 0);
  const h1 = $('h1', app); if (h1 && !opts.noFocus) h1.focus({ preventScroll: true });
}
function renderAuth() {
  const u = Auth.current(), el = $('#auth');
  el.innerHTML = u
    ? '<a class="user-chip" href="#cabinet" title="Жеке кабинет"><span class="avatar" aria-hidden="true">' + esc(u.name.trim().charAt(0).toUpperCase()) + '</span><span>' + esc(u.name.split(' ')[0]) + '</span></a><button type="button" class="btn btn-outline btn-sm" data-act="logout">' + icon('logout') + ' Шығу</button>'
    : '<a class="btn btn-outline btn-sm" href="#login">Кіру</a><a class="btn btn-sm" href="#register">Тіркелу</a>';
}
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
function closeMenu() { $('#nav').classList.remove('open'); $('.menu-btn').setAttribute('aria-expanded', 'false'); }

/* ───────── Хабарламалар ───────── */
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
function confirmBox(title, text, okLabel, onOk) {
  const m = $('#modal');
  m.innerHTML = '<div class="modal-bg" data-act="modal-close"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="mt"><h2 id="mt">' + title + '</h2><p>' + text + '</p><div class="btns"><button type="button" class="btn btn-danger" data-act="modal-ok">' + okLabel + '</button><button type="button" class="btn btn-outline" data-act="modal-close">Бас тарту</button></div></div>';
  m.hidden = false; state.modalOk = onOk; state.modalReturn = document.activeElement;
  $('[data-act=modal-close].btn', m).focus();
}
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; state.modalOk = null; if (state.modalReturn && state.modalReturn.focus) state.modalReturn.focus(); }

/* ───────── Форма көмекшілері ───────── */
function setErr(form, id, msg) {
  const inp = form.elements[id], p = $('#' + id + '-err', form);
  if (p) p.textContent = msg || '';
  if (inp) { if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  return !msg;
}
function formMsg(form, msg, ok) { const m = $('.form-msg', form); if (!m) return; m.textContent = msg || ''; m.className = 'form-msg' + (msg ? (ok ? ' is-ok' : ' is-bad') : ''); }
function focusFirstErr(form) { const el = $('[aria-invalid=true]', form); if (el) el.focus(); }

/* ═════════ ОҚИҒАЛАР ═════════ */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act, arg = el.dataset.arg;
  if (act === 'answer' || act === 'done' || act === 'pick-subj') return; /* change оқиғасында өңделеді */
  switch (act) {
    case 'skip': { const m = $('#main'); m.focus(); m.scrollIntoView(); break; }
    case 'menu': { const n = $('#nav'), open = !n.classList.contains('open'); n.classList.toggle('open', open); el.setAttribute('aria-expanded', String(open)); break; }
    case 'restart': { e.preventDefault(); state.quiz = null; go(el.getAttribute('href')); break; }
    case 'after': state.after = arg; break;
    case 'filter': {
      state.filter = arg; const d = getData();
      $$('[data-act=filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.arg === arg)));
      const g = $('#sgrid'); if (g) g.innerHTML = subjectGridHTML(d);
      break;
    }
    case 'check': {
      const Q = state.quiz; if (!Q) break; const a = Q.ans[Q.i], q = QMAP[Q.keys[Q.i]];
      if (!a.sel.length) break;
      a.checked = true; a.ok = sameSet(a.sel, q.correct);
      render({ focusId: 'fb' });
      const fb = $('#fb'); if (fb) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      break;
    }
    case 'next': { const Q = state.quiz; if (!Q) break; Q.i++; render({ noFocus: true }); const t = $('.qtext'); if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); } window.scrollTo(0, 0); break; }
    case 'finish': finishQuiz(); render(); break;
    case 'toggle-done': {
      const d = getData();
      if (d.done[arg]) { if (d.done[arg] === today()) bump(d, -1); delete d.done[arg]; toast('Белгі алынды'); } else { d.done[arg] = today(); bump(d); toast('Тақырып оқылды деп белгіленді'); }
      saveData(d); render({ keepScroll: true, focusId: null }); const b = $('[data-act=toggle-done]'); if (b) b.focus({ preventScroll: true });
      break;
    }
    case 'eye': {
      const inp = document.getElementById(arg); if (!inp) break;
      const show = inp.type === 'password'; inp.type = show ? 'text' : 'password';
      el.setAttribute('aria-pressed', String(show)); el.setAttribute('aria-label', show ? 'Құпиясөзді жасыру' : 'Құпиясөзді көрсету');
      el.innerHTML = icon(show ? 'eyeoff' : 'eye') + '<span aria-hidden="true">' + (show ? 'Жасыру' : 'Көрсету') + '</span>';
      break;
    }
    case 'logout': {
      Auth.logout(); state.quiz = null; toast('Жүйеден шықтыңыз'); go('#home'); break;
    }
    case 'reset-back': state.reset = { step: 1, email: state.reset.email, code: '' }; render(); break;
    case 'reset-progress':
      confirmBox('Прогресті тазалау керек пе?', 'Оқылған тақырыптар, тест нәтижелері және қателер тізімі өшіріледі. Бұл әрекетті болдырмау мүмкін емес.', 'Иә, тазалау', () => {
        const d = getData(); saveData({ selected: d.selected, done: {}, results: [], activity: {}, mistakes: [], weeklyGoal: d.weeklyGoal, perDay: d.perDay }); toast('Прогресс тазаланды'); render();
      });
      break;
    case 'modal-ok': { const fn = state.modalOk; closeModal(); if (fn) fn(); break; }
    case 'modal-close': closeModal(); break;
  }
});

document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.act === 'answer') {
    const Q = state.quiz; if (!Q) return; const a = Q.ans[Q.i]; if (a.checked) return;
    a.sel = $$('input[name=opt]', app).filter(i => i.checked).map(i => +i.value);
    $$('.opt', app).forEach(l => l.classList.toggle('is-sel', $('input', l).checked));
    const b = $('[data-act=check]'); if (b) b.disabled = !a.sel.length;
    return;
  }
  if (el.dataset.act === 'done') {
    const d = getData(), k = el.dataset.arg;
    if (el.checked) { d.done[k] = today(); bump(d); toast('Тақырып орындалды'); } else { if (d.done[k] === today()) bump(d, -1); delete d.done[k]; }
    saveData(d); render({ focusId: el.id });
    return;
  }
  if (el.dataset.act === 'pick-subj') {
    const d = getData();
    if (el.checked) {
      if (d.selected.length >= 2) { el.checked = false; toast('Ең көбі 2 бейіндік пән таңдауға болады'); return; }
      d.selected.push(el.value);
    } else d.selected = d.selected.filter(x => x !== el.value);
    saveData(d); state.quiz = null;
    const id = 'ps-' + el.value; el.id = id; render({ focusId: id });
    const again = $('input[data-act=pick-subj][value="' + el.value + '"]'); if (again) again.focus({ preventScroll: true });
    toast('Пәндер сақталды');
    return;
  }
  if (el.dataset.input === 'perDay' || el.dataset.input === 'weeklyGoal') {
    const d = getData(); d[el.dataset.input] = +el.value; saveData(d); render({ focusId: el.id }); toast('Баптау сақталды'); return;
  }
  if (el.dataset.input === 'testFilter') { state.testFilter = el.value; render({ focusId: 'tf' }); }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.input === 'ftext') { state.ftext = el.value; const g = $('#sgrid'); if (g) g.innerHTML = subjectGridHTML(getData()); }
  if (el.getAttribute('aria-invalid') === 'true') { const f = el.form; if (f) setErr(f, el.name, ''); }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if ($('#nav').classList.contains('open')) { closeMenu(); $('.menu-btn').focus(); } }
});

document.addEventListener('submit', async e => {
  const form = e.target, kind = form.dataset.form; if (!kind) return;
  e.preventDefault();
  const v = n => (form.elements[n] ? form.elements[n].value.trim() : '');
  formMsg(form, '');

  if (kind === 'search') {
    state.q = v('q'); const top = $('#q'); if (top && form.id !== 'top') top.value = state.q;
    if (parse().name === 'search') { const r = $('#sres'); if (r) r.innerHTML = state.q ? searchResults(state.q) : '<p class="muted">Іздеу сөзін енгізіңіз.</p>'; const q2 = $('#q2'); if (q2) q2.value = state.q; closeMenu(); }
    else go('#search');
    return;
  }

  if (kind === 'register') {
    const name = v('name'), email = v('email').toLowerCase(), pw = form.elements.password.value;
    let ok = true;
    ok = setErr(form, 'name', !name ? 'Атыңызды енгізіңіз.' : name.length < 2 ? 'Аты кемінде 2 әріптен тұруы керек.' : '') && ok;
    ok = setErr(form, 'email', !email ? 'Email енгізіңіз.' : !EMAIL_RE.test(email) ? 'Email дұрыс емес. Мысалы: aruzhan@mail.kz' : '') && ok;
    ok = setErr(form, 'password', pwError(pw)) && ok;
    if (!ok) { formMsg(form, 'Өрістердегі қателерді түзетіңіз.'); focusFirstErr(form); return; }
    const users = Auth.users();
    if (users[email]) { setErr(form, 'email', 'Бұл email бұрын тіркелген. Кіріп көріңіз немесе құпиясөзді қалпына келтіріңіз.'); focusFirstErr(form); return; }
    const salt = Auth.salt();
    users[email] = { name, email, salt, hash: await Auth.hash(pw, salt), created: new Date().toISOString() };
    if (!Auth.saveUsers(users)) { formMsg(form, 'Деректерді сақтау мүмкін болмады. Браузердің жеке режимін өшіріп көріңіз.'); return; }
    Auth.login(email); state.quiz = null;
    toast('Тіркелу сәтті өтті! Қош келдіңіз, ' + name);
    const to = state.after || 'cabinet'; state.after = null; go('#' + to);
    return;
  }

  if (kind === 'login') {
    const email = v('email').toLowerCase(), pw = form.elements.password.value;
    let ok = true;
    ok = setErr(form, 'email', !email ? 'Email енгізіңіз.' : !EMAIL_RE.test(email) ? 'Email дұрыс емес. Мысалы: aruzhan@mail.kz' : '') && ok;
    ok = setErr(form, 'password', !pw ? 'Құпиясөзді енгізіңіз.' : '') && ok;
    if (!ok) { focusFirstErr(form); return; }
    const u = Auth.users()[email];
    if (!u) { setErr(form, 'email', 'Бұл email-мен аккаунт табылмады. Алдымен тіркеліңіз.'); focusFirstErr(form); return; }
    if (await Auth.hash(pw, u.salt) !== u.hash) { setErr(form, 'password', 'Құпиясөз қате. Қайта енгізіңіз немесе қалпына келтіріңіз.'); focusFirstErr(form); return; }
    Auth.login(email); state.quiz = null;
    toast('Қош келдіңіз, ' + u.name + '!');
    const to = state.after || 'cabinet'; state.after = null; go('#' + to);
    return;
  }

  if (kind === 'reset1') {
    const email = v('email').toLowerCase();
    if (!setErr(form, 'email', !email ? 'Email енгізіңіз.' : !EMAIL_RE.test(email) ? 'Email дұрыс емес. Мысалы: aruzhan@mail.kz' : '')) { focusFirstErr(form); return; }
    if (!Auth.users()[email]) { setErr(form, 'email', 'Бұл email-мен аккаунт табылмады.'); focusFirstErr(form); return; }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.reset = { step: 2, email, code };
    store.set('il_reset', { email, code, exp: Date.now() + 15 * 60 * 1000 });
    render();
    return;
  }

  if (kind === 'reset2') {
    const code = v('code'), pw = form.elements.password.value, saved = store.get('il_reset', null);
    let ok = true;
    ok = setErr(form, 'code', !code ? 'Растау кодын енгізіңіз.' : (!saved || saved.email !== state.reset.email || saved.code !== code) ? 'Код қате. Жоғарыдағы кодты тексеріңіз.' : saved.exp < Date.now() ? 'Кодтың мерзімі өтті. Жаңа код алыңыз.' : '') && ok;
    ok = setErr(form, 'password', pwError(pw)) && ok;
    if (!ok) { focusFirstErr(form); return; }
    const users = Auth.users(), u = users[state.reset.email];
    if (!u) { formMsg(form, 'Аккаунт табылмады.'); return; }
    u.salt = Auth.salt(); u.hash = await Auth.hash(pw, u.salt); Auth.saveUsers(users);
    store.del('il_reset'); state.reset = { step: 1, email: '', code: '' };
    toast('Құпиясөз жаңартылды. Енді кіре аласыз.');
    go('#login');
    return;
  }

  if (kind === 'contact') {
    const name = v('name'), email = v('email'), msg = v('message');
    let ok = true;
    ok = setErr(form, 'name', !name ? 'Атыңызды енгізіңіз.' : '') && ok;
    ok = setErr(form, 'email', !email ? 'Email енгізіңіз.' : !EMAIL_RE.test(email) ? 'Email дұрыс емес. Мысалы: aruzhan@mail.kz' : '') && ok;
    ok = setErr(form, 'message', msg.length < 10 ? 'Хабарлама кемінде 10 таңбадан тұруы керек.' : '') && ok;
    if (!ok) { focusFirstErr(form); return; }
    const list = store.get('il_messages', []); list.push({ name, email, topic: v('topic'), msg, date: new Date().toISOString() }); store.set('il_messages', list);
    form.elements.message.value = '';
    formMsg(form, 'Рахмет! Хабарламаңыз қабылданды. Демо нұсқада ол осы браузерде сақталды.', true);
    $('.form-msg', form).scrollIntoView({ block: 'nearest' });
  }
});

window.addEventListener('hashchange', () => render());
const y = $('#year'); if (y) y.textContent = new Date().getFullYear();
render({ noFocus: true });
}
