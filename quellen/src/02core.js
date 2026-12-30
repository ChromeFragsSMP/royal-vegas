/* =====================================================================
   ROYAL VEGAS 3D – Kern: Helfer, Spielstand, Rang, Aufträge, Meldungen
   ===================================================================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
const fmt = n => (r2(n) < 0 ? '−' : '') + Math.abs(r2(n)).toLocaleString('de-DE', { minimumFractionDigits: r2(n) % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€';
const sgn = n => (n > 0 ? '+' : '') + fmt(n);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const CALM = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

const SUITS = { s: '♠', h: '♥', d: '♦', c: '♣' };
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const isRed = c => c.s === 'h' || c.s === 'd';
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function makeDeck(n = 1) {
  const d = [];
  for (let k = 0; k < n; k++) for (const s of ['s', 'h', 'd', 'c']) for (const r of RANKS) d.push({ r, s });
  return shuffle(d);
}
function cardVal(c) { return c.r === 'A' ? 11 : 'JQK'.includes(c.r) ? 10 : parseInt(c.r, 10); }

/* ============================ Spielstand ============================ */
const SAVE_KEY = 'royal_vegas_3d_v1';
const state = {
  name: 'Gast', balance: 500, friend: false, muted: false, wanted: 0, met: false,
  xp: 0, lastFree: '', cd: {}, tasks: [], car: {}, tro: {}, tour: {}, own: [], look: {}, gs: {}, fxVol: .8, muVol: .45, voVol: .9, cap: true, film: true, gfx: 'auto', gfxAuto: '',
  stats: { rounds: 0, biggestWin: 0, begs: 0, bottles: 0, steals: 0, broke: 0 }
};
const CREDIT = Infinity;                                                        // so weit darf das Konto ins Minus: Infinity = ohne Grenze, sonst z. B. 5000
const funds = () => r2(state.balance + CREDIT);                                 // was sich noch setzen lässt: Guthaben plus Kredit
let mode = 'start';          // start | lobby | game | street
let activeGame = null;

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* Speicher nicht verfügbar */ } }
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d || typeof d !== 'object') return false;
    for (const k of Object.keys(state)) if (k !== 'stats' && typeof d[k] === typeof state[k]) state[k] = d[k];
    state.balance = Math.max(-CREDIT, +state.balance || 0);
    state.wanted = clamp(Math.floor(state.wanted), 0, 3);
    if (d.muted && d.fxVol === undefined) { state.fxVol = state.muVol = state.voVol = 0; }   // alter Spielstand mit Ton aus
    state.muted = false; state.cd = state.cd || {};
    Object.assign(state.stats, d.stats || {});
    state.tasks = (Array.isArray(state.tasks) ? state.tasks : []).filter(t => t && TASKS[t.id]);
    return true;
  } catch (e) { return false; }
}

/* ============================ Rang ============================ */
const RANKSTEPS = [[1, 'Tourist'], [3, 'Stammgast'], [5, 'Kenner'], [8, 'High Roller'], [12, 'Wal'], [16, 'Legende']];
const xpFor = l => Math.round(90 * Math.pow(l - 1, 1.55));
function level() { let l = 1; while (state.xp >= xpFor(l + 1)) l++; return l; }
const rankName = l => RANKSTEPS.filter(r => r[0] <= l).pop()[1];
function updateHud(dir) {
  const b = $('#balance'); b.textContent = fmt(state.balance); b.classList.toggle('neg', state.balance < 0);
  if (dir) { b.classList.remove('up', 'down'); void b.offsetWidth; b.classList.add(dir); }
  const l = level(), a = xpFor(l), z = xpFor(l + 1);
  $('#lvl').textContent = l; $('#rankName').textContent = rankName(l);
  $('#lvl').style.setProperty('--p', Math.round((state.xp - a) / (z - a) * 100));
}
function addMoney(n) { if (!n) return; state.balance = r2(state.balance + n); if (gkRate && n > 0) gkRate.got = r2(gkRate.got + n); updateHud('up'); save(); }
function takeMoney(n) {
  n = r2(n);
  if (funds() < n - 1e-9) return false;
  const was = state.balance; state.balance = Math.max(-CREDIT, r2(was - n)); updateHud('down'); save();
  if (was >= 0 && state.balance < 0) toast(CREDIT < Infinity ? `Ab jetzt schreibt das Haus an, bis ${fmt(-CREDIT)}.` : 'Ab jetzt schreibt das Haus an.', 'loss');
  return true;
}
function addXp(n) {
  const before = level(); state.xp += Math.round(n);
  const l = level();
  if (l > before) {
    const gift = l * 50; addMoney(gift);
    const nr = rankName(l) !== rankName(before);
    setTimeout(() => { bigText(nr ? 'Neuer Rang: ' + rankName(l) : 'Stufe ' + l, gift); burst(nr ? 90 : 50); sfx('level'); if (nr) { host('a_rank', { must: 1 }); sfx('claps', { at: 1 }); } }, addXp.wait || 0);
    if (l === 3 || l === 6) toast(`Neu für dich: der ${l === 3 ? 500 : 1000}er-Chip.`, 'gold');
  }
  updateHud(); save();
}
/* Chips im Rack: die großen gibt es erst mit höherem Rang */
function rack(base) { const l = level(); return base.concat(l >= 3 ? [500] : [], l >= 6 ? [1000] : []).slice(-6); }

/* ============================ Aufträge ============================ */
const TASKS = {
  rl5: ['Spiele 5 Runden Roulette', 5, 120, e => e.game === 'roulette'],
  rlnum: ['Triff beim Roulette eine einzelne Zahl', 1, 300, e => e.tags.includes('plein')],
  bj3: ['Gewinne 3 Hände Blackjack', 3, 180, e => e.game === 'blackjack' && e.net > 0],
  bjbj: ['Bekomme einen Blackjack', 1, 220, e => e.tags.includes('bj')],
  pk2: ['Gewinne 2 Pots im Hold’em', 2, 240, e => e.game === 'poker' && e.net > 0],
  pkhand: ['Gewinne im Hold’em mit Drilling oder besser', 1, 350, e => e.tags.includes('strong')],
  bc4: ['Spiele 4 Runden Baccarat', 4, 120, e => e.game === 'baccarat'],
  cr2: ['Gewinne 2 Würfe beim Craps', 2, 160, e => e.game === 'craps' && e.net > 0],
  crpt: ['Triff beim Craps deinen Punkt', 1, 200, e => e.tags.includes('point')],
  sl15: ['Zieh 15-mal den Hebel', 15, 150, e => e.game === 'slots'],
  sl3: ['Drei gleiche Symbole am Automaten', 1, 200, e => e.tags.includes('three')],
  wh4: ['Dreh 4-mal am Glücksrad', 4, 130, e => e.game === 'wheel'],
  net200: ['Gewinne 200 € in einer einzigen Runde', 1, 250, e => e.net >= 200],
  bot5: ['Sammle 5 Pfandflaschen', 5, 40, e => e.tags.includes('bottle')]
};
function fillTasks() {
  while (state.tasks.length < 3) {
    const free = Object.keys(TASKS).filter(k => !state.tasks.some(t => t.id === k) && k !== fillTasks.last);
    state.tasks.push({ id: pick(free), n: 0 });
  }
}
function taskEvent(e) {
  for (const t of state.tasks.slice()) {
    const d = TASKS[t.id];
    if (!d[3](e) || ++t.n < d[1]) continue;
    state.tasks.splice(state.tasks.indexOf(t), 1); fillTasks.last = t.id;
    addMoney(d[2]); setTimeout(() => { toast(`Auftrag erfüllt: ${d[0]}. ${sgn(d[2])}`, 'gold'); sfx('coin'); }, 900);
    fillTasks();
  }
  save();
}
/* Jede abgerechnete Runde läuft hier durch: Statistik, Rang, Aufträge, Jubel */
function roundDone(game, bet, ret, tags = []) {
  const net = r2(ret - bet);
  state.stats.rounds++;
  if (net > state.stats.biggestWin) state.stats.biggestWin = net;
  addXp.wait = 2600; addXp(8 + Math.min(120, Math.sqrt(bet) * 4) + (net > 0 ? 6 : 0)); addXp.wait = 0;
  regieRound(game, bet, net, tags); careerEvent({ game, bet, ret, net, tags });
  if (net > 0) {
    if (net >= bet * 8 || net >= 500) { bigText('Großer Gewinn', net); burst(130); }
    else if (net >= bet * 2 || net >= 100) { bigText('Gewonnen', net); burst(55); }
    else burst(16);
  }
  return net;
}

/* ============================ Meldungen & Jubel ============================ */
function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type; el.textContent = msg;
  const host = $('#toast'); host.appendChild(el);
  while (host.children.length > 3) host.firstChild.remove();
  setTimeout(() => el.remove(), 3150);
}
let bigTO = 0;
function bigText(title, amount) {
  const b = $('#big'); clearInterval(bigTO);
  $('b', b).textContent = title; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  const t0 = performance.now(), el = $('span', b);
  const step = () => { const k = clamp((performance.now() - t0) / 1100, 0, 1); el.textContent = '+' + fmt(k < 1 ? Math.floor(amount * easeOut(k)) : amount); if (k >= 1) clearInterval(bigTO); };
  step(); bigTO = setInterval(step, 40);
}
const fxC = $('#fx'), fxG = fxC.getContext('2d'), bits = [];
function burst(n) {
  if (CALM) return;
  const W = fxC.width = innerWidth, H = fxC.height = innerHeight;
  for (let i = 0; i < n && bits.length < 320; i++) {
    const coin = Math.random() < .55;
    bits.push({ coin, x: W * rnd(.12, .88), y: -rnd(10, H * .5), vx: rnd(-50, 50), vy: rnd(120, 320), s: coin ? rnd(9, 17) : rnd(6, 11), a: rnd(0, 6), va: rnd(5, 12), c: pick(['#f8eedb', '#b3182f', '#2c8f8c', '#dda94a']) });
  }
}
function updateFx(dt) {
  if (!bits.length) return;
  const g = fxG, H = fxC.height; g.clearRect(0, 0, fxC.width, H);
  for (let i = bits.length - 1; i >= 0; i--) {
    const b = bits[i]; b.vy += 420 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    if (b.y > H + 30) { bits.splice(i, 1); continue; }
    const k = Math.cos(b.a); g.save(); g.translate(b.x, b.y);
    if (b.coin) {
      g.scale(Math.max(.12, Math.abs(k)), 1);
      g.fillStyle = '#9a6a1c'; g.beginPath(); g.arc(1.5, 1.5, b.s, 0, 7); g.fill();
      g.fillStyle = k > 0 ? '#ffd873' : '#e2a93e'; g.beginPath(); g.arc(0, 0, b.s, 0, 7); g.fill();
      g.strokeStyle = '#b07c22'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, b.s * .68, 0, 7); g.stroke();
    } else { g.rotate(b.a * .4); g.scale(1, k); g.fillStyle = b.c; g.fillRect(-b.s / 2, -b.s, b.s, b.s * 2); }
    g.restore();
  }
  if (!bits.length) g.clearRect(0, 0, fxC.width, H);
}

/* ============================ Bedienleiste ============================ */
const DK = { on: {}, last: {} };
const CHIPCSS = { 1: ['#8d8f9b', '#fff'], 5: ['#c2203a', '#fff'], 10: ['#1d5fae', '#fff'], 25: ['#1b8153', '#fff'], 50: ['#d9781f', '#fff'], 100: ['#1d1a1c', '#fff'], 500: ['#6c2a86', '#f3d27e'], 1000: ['#d6a23b', '#2a1210'] };
function part(id, html) { if (DK.last[id] !== html) { DK.last[id] = html; $(id).innerHTML = html; layoutDirty = true; } }
let layoutDirty = true;
/* d = {title, sub, tone, extra, chips:{v,sel,off,on}, btns:[{t,s,cls,off,on,main}]} */
function dock(d) {
  const el = $('#dock'); el.classList.toggle('win', d.tone === 'win'); el.classList.toggle('loss', d.tone === 'loss');
  el.classList.toggle('hist', d.extra !== undefined); $('#dBtns').classList.toggle('n5', (d.btns || []).length > 4);
  part('#dTitle', esc(d.title)); part('#dSub', esc(d.sub || '')); part('#dExtra', d.extra || '');
  DK.on = { chip: d.chips && d.chips.on, btns: d.btns || [] }; DK.vals = d.chips ? d.chips.v : [];
  part('#dChips', d.chips ? d.chips.v.map(v => { const c = CHIPCSS[v]; return `<button class="chip${v === d.chips.sel ? ' on' : ''}" data-v="${v}" style="--a:${c[0]};--b:${c[1]}" aria-label="Chip ${v} Euro"${d.chips.off || v > funds() ? ' disabled' : ''}>${v >= 1000 ? v / 1000 + 'K' : v}</button>`; }).join('') : '');
  part('#dBtns', (d.btns || []).map((b, i) => `<button class="btn ${b.main ? 'main' : 'alt'} ${b.cls || ''}" data-i="${i}"${b.off ? ' disabled' : ''}>${esc(b.t)}${b.s ? `<small>${esc(b.s)}</small>` : ''}</button>`).join(''));
}
$('#dChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (b && !b.disabled && DK.on.chip) { sfx('chip'); DK.on.chip(+b.dataset.v); } });
$('#dBtns').addEventListener('click', e => { const b = e.target.closest('.btn'); const d = b && !b.disabled && DK.on.btns[+b.dataset.i]; if (d && !d.off && d.on) { sfx('click'); d.on(); } });
