/* =====================================================================
   KARRIERE – Kapitel, Trophäen, Zahlen, Garderobe, Spielregeln
   ===================================================================== */
const hasTag = t => e => e.tags.includes(t);
const CHAPS = [
  { t: 'Der erste Abend', s: 'Einmal quer durch den Saal', pay: 150, g: [
    { t: 'Spiel drei verschiedene Spiele', n: 3, v: () => Object.keys(state.gs).length },
    { t: 'Gewinne zwei Runden', n: 2, e: e => e.bet > 0 && e.net > 0 },
    { t: 'Dreh einmal am Glücksrad', n: 1, e: e => e.game === 'wheel' }] },
  { t: 'Stammplatz', s: 'Das Haus merkt sich deinen Namen', pay: 300, item: 'back:pfau', g: [
    { t: 'Gewinne fünf Runden', n: 5, e: e => e.bet > 0 && e.net > 0 },
    { t: 'Erreiche Stufe 3', n: 3, v: () => level() },
    { t: 'Hab 1.000 € auf dem Konto', n: 1000, eur: 1, v: () => state.balance }] },
  { t: 'Harte Zeiten', s: 'Auch der Gehweg gehört zum Viertel', pay: 250, item: 'extra:brille', g: [
    { t: 'Sammle fünf Pfandflaschen', n: 5, e: hasTag('bottle') },
    { t: 'Lass dir dreimal etwas schenken', n: 3, e: hasTag('beg') },
    { t: 'Verdien draußen 30 €', n: 30, eur: 1, e: e => e.game === 'street' ? e.net : 0 }] },
  { t: 'Das Turnier', s: 'Vier Stühle, ein Sieger', pay: 500, item: 'felt:onyx', g: [
    { t: 'Spiel beim Pokerturnier mit', n: 1, v: () => state.tour.n },
    { t: 'Schaff es unter die letzten zwei', n: 1, e: hasTag('headsup'), v: () => state.tour.best && state.tour.best < 3 ? 1 : 0 },
    { t: 'Gewinne im Hold’em mit Drilling oder besser', n: 1, e: hasTag('strong') }] },
  { t: 'High Roller', s: 'Kleine Chips sind ausverkauft', pay: 1000, item: 'suit:messing', g: [
    { t: 'Setz 500 € in einer einzigen Runde', n: 1, e: e => e.bet >= 500 },
    { t: 'Gewinne 1.000 € in einer einzigen Runde', n: 1, e: e => e.net >= 1000 },
    { t: 'Erreiche Stufe 6', n: 6, v: () => level() }] },
  { t: 'Das Haus gegen dich', s: 'Die Direktion schaut persönlich zu', pay: 2500, item: 'suit:ehre', g: [
    { t: 'Gewinne das Pokerturnier', n: 1, v: () => state.tour.w },
    { t: 'Triff beim Roulette eine einzelne Zahl', n: 1, e: hasTag('plein') },
    { t: 'Hab 10.000 € auf dem Konto', n: 10000, eur: 1, v: () => state.balance }] }
];
/* ---------- Trophäen: Titel, Bedingung, Prüfung nach jedem Ereignis ---------- */
const TROPHIES = {
  erst: ['Na also', 'Gewinne eine Runde', e => e.bet > 0 && e.net > 0],
  rund: ['Hausrunde', 'Spiel alle sieben Spiele', () => Object.keys(state.gs).length >= 7],
  plein: ['Volltreffer', 'Triff beim Roulette eine einzelne Zahl', hasTag('plein')],
  zero: ['Grünes Licht', 'Gewinne beim Roulette mit der Null', hasTag('zero')],
  bj: ['Einundzwanzig', 'Bekomm einen Blackjack', hasTag('bj')],
  dbl: ['Doppelt hält besser', 'Verdopple beim Blackjack und gewinne', hasTag('dbl')],
  tie: ['Diplomatie', 'Gewinne beim Baccarat mit Gleichstand', hasTag('tiehit')],
  punkt: ['Auf den Punkt', 'Triff beim Craps deinen Punkt', hasTag('point')],
  drei: ['Dreierpack', 'Drei gleiche Symbole am Automaten', hasTag('three')],
  x100: ['Hundertfach', 'Dreimal die Sieben am Automaten', hasTag('x100')],
  zehn: ['Das schmalste Feld', 'Triff ×10 am Glücksrad', hasTag('x10')],
  boris: ['Er hat geblinzelt', 'Schlag Boris im Showdown', hasTag('boris')],
  allin: ['Alles oder nichts', 'Gewinne ein All-in im Hold’em', hasTag('allin')],
  voll: ['Volles Haus', 'Gewinne im Hold’em mit Full House oder besser', hasTag('full')],
  royal: ['Vier Asse sind zu wenig', 'Gewinne mit einem Royal Flush', hasTag('royal')],
  pokal: ['Der letzte Stuhl', 'Gewinne das Pokerturnier', () => state.tour.w > 0],
  lauf: ['Einen Lauf', 'Gewinne fünf Runden in Folge', () => RG.streak >= 5],
  k1: ['Vierstellig', 'Hab 1.000 € auf dem Konto', () => state.balance >= 1000],
  k10: ['Fünfstellig', 'Hab 10.000 € auf dem Konto', () => state.balance >= 10000],
  k100: ['Sechsstellig', 'Hab 100.000 € auf dem Konto', () => state.balance >= 100000],
  plus: ['Wieder schwarz', 'Komm aus 1.000 € Schulden zurück ins Plus', () => state.balance >= 0 && state.car.low <= -1000],
  pfand: ['Pfandadel', 'Sammle 25 Pfandflaschen', () => state.stats.bottles >= 25],
  bruno: ['Hut ab', 'Arbeite bei Bruno eine Rate ab', hasTag('bruno')],
  kleid: ['Gut gekleidet', 'Kauf dir etwas in der Garderobe', hasTag('kauf')],
  leg: ['Legende', 'Erreiche Stufe 16', () => level() >= 16],
  ehre: ['Ehrengast', 'Schließ alle sechs Kapitel ab', () => state.car.done]
};
/* Alte oder beschädigte Spielstände in Form bringen */
function fixCareer() {
  const S = state, obj = (v, d) => v && typeof v === 'object' && !Array.isArray(v) ? Object.assign(d, v) : d, num = v => Number.isFinite(+v) ? +v : 0;
  S.car = obj(S.car, { ch: 0, n: [0, 0, 0], done: false, show: false, low: 0 }); S.car.ch = clamp(Math.floor(num(S.car.ch)), 0, CHAPS.length); S.car.n = Array.isArray(S.car.n) ? [0, 1, 2].map(i => num(S.car.n[i])) : [0, 0, 0]; S.car.low = num(S.car.low);
  S.tour = obj(S.tour, { n: 0, w: 0, best: 0, paid: 0 }); for (const k of ['n', 'w', 'best', 'paid']) S.tour[k] = Math.max(0, num(S.tour[k])); S.tro = obj(S.tro, {}); S.gs = obj(S.gs, {}); for (const k in S.gs) if (!GAMES[k]) delete S.gs[k]; S.own = Array.isArray(S.own) ? S.own.filter(k => typeof k === 'string') : [];
  S.look = obj(S.look, { fig: 'du', suit: 'nacht', brille: false, back: 'rot', felt: 'haus' }); if (!FIGS.includes(S.look.fig)) S.look.fig = 'du'; for (const [k, L] of [['suit', OUTFITS], ['back', BACKS], ['felt', FELTS]]) if (!L[S.look[k]] || !owns(k + ':' + S.look[k])) S.look[k] = Object.keys(L)[0];
  if (S.tour.paid > 0) { S.balance = r2(S.balance + S.tour.paid); S.tour.paid = 0; fixCareer.back = true; }                    // Seite mitten im Turnier geschlossen
}

/* ---------- Ereignisse aus allen Spielen ---------- */
const goalVal = (g, i) => Math.min(g.n, Math.max(g.e ? state.car.n[i] : 0, g.v ? g.v() : 0));
function careerEvent(e) {
  const C = state.car, G = e.game; if (e.bet > 0 || G === 'wheel') { if (GAMES[G]) { const s = state.gs[G] = state.gs[G] || { n: 0, w: 0, net: 0, top: 0 }; s.n++; if (e.net > 0) s.w++; s.net = r2(s.net + e.net); s.top = Math.max(s.top, e.net); } } else if (G === 'poker') { const s = state.gs[G] = state.gs[G] || { n: 0, w: 0, net: 0, top: 0 }; s.n++; if (e.net > 0) s.w++; }
  C.low = Math.min(C.low, state.balance); taskEvent(e); if (e.tags[0] === 'bottle') sfx('bottle');
  const ch = CHAPS[C.ch]; if (ch) { ch.g.forEach((g, i) => { if (g.e && C.n[i] < g.n) C.n[i] = Math.min(g.n, r2(C.n[i] + Number(g.e(e) || 0))); }); chapCheck(); }
  for (const k in TROPHIES) if (!state.tro[k]) { let ok = false; try { ok = TROPHIES[k][2](e); } catch (x) { /* Bedingung passt nicht zum Ereignis */ } if (ok) { state.tro[k] = Date.now(); trophyShow(k); } }
  if (state.balance >= 0) C.low = 0; save(); if (mode === 'lobby') tracker();
}
function chapCheck() {
  const C = state.car, ch = CHAPS[C.ch]; if (!ch || !ch.g.every((g, i) => goalVal(g, i) >= g.n)) return;
  C.ch++; C.n = [0, 0, 0]; C.show = true; if (C.ch >= CHAPS.length) C.done = true; addMoney(ch.pay); if (ch.item) { if (!owns(ch.item)) state.own.push(ch.item); } addXp(60 + C.ch * 20); save();
  setTimeout(() => { sfx('turn'); lower('Kapitel geschafft: ' + ch.t, `${sgn(ch.pay)}${ch.item ? ' und ' + itemName(ch.item) + ' für die Garderobe' : ''}`, 5.5); burst(60); if (mode === 'lobby') chapNews(); }, 3400);
}
/* Zurück im Saal: Das nächste Kapitel bekommt seinen Titel */
function chapNews() {
  if (mode !== 'lobby' || !state.car.show || fading) return false; if (RG.cam || !$('#modal').classList.contains('hidden')) { setTimeout(chapNews, 900); return false; } state.car.show = false; save(); chapFilm(state.car.ch); return true;
}
let troQ = [], troOn = false;
function trophyShow(k) { troQ.push(k); if (!troOn) { troOn = true; setTimeout(trophyNext, 1700); } }
function trophyNext() {
  const k = troQ.shift(), e = $('#tro'); if (!k) { troOn = false; return; } const T = TROPHIES[k];
  e.innerHTML = `${CUP}<div><small>Trophäe ${Object.keys(state.tro).length} von ${Object.keys(TROPHIES).length}</small><b>${esc(T[0])}</b><span>${esc(T[1])}</span></div>`; e.classList.add('on'); sfx('trophy'); const n = performance.now(); if (!RG.troT || n - RG.troT > 240000) { RG.troT = n; host('a_tro', { must: 1, prio: 1 }); }
  setTimeout(() => { e.classList.remove('on'); setTimeout(trophyNext, 500); }, 4200);
}
const CUP = '<svg class="cup" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6h20v11c0 8-4 13-10 13S14 25 14 17z"/><path d="M14 10H6c0 8 3 12 9 13M34 10h8c0 8-3 12-9 13" fill="none"/><path d="M21 29h6l1 7h-8z"/><path d="M14 36h20v6H14z"/></svg>';

/* ---------- Fenster: Karriere, Aufträge, Trophäen, Zahlen ---------- */
let carTab = 'kap';
function openCareer(tab) {
  carTab = typeof tab === 'string' ? tab : 'kap'; const l = level(), z = xpFor(l + 1);
  openModal(`<h2>${esc(state.name)}, ${rankName(l)}</h2><p>Stufe ${l}. Noch ${z - state.xp} Punkte bis zur nächsten, dort warten ${fmt((l + 1) * 50)}.${l < 3 ? ' Ab Stufe 3 gibt es den 500er-Chip.' : l < 6 ? ' Ab Stufe 6 gibt es den 1000er-Chip.' : ''}</p><div class="tabs" id="cTabs"></div><div id="cBody"></div>`); $('#modalBox').classList.add('wide');
  const draw = () => {
    $('#cTabs').innerHTML = [['kap', 'Kapitel'], ['auf', 'Aufträge'], ['tro', 'Trophäen'], ['zahl', 'Zahlen']].map(([k, n]) => `<button data-k="${k}" class="${k === carTab ? 'on' : ''}" aria-pressed="${k === carTab}">${n}</button>`).join(''); $('#cBody').innerHTML = { kap: carKap, auf: carAuf, tro: carTro, zahl: carZahl }[carTab]();
  };
  $('#cTabs').onclick = e => { const k = e.target.dataset.k; if (!k || k === carTab) return; carTab = k; sfx('click'); draw(); $(`#cTabs [data-k="${k}"]`).focus({ preventScroll: true }); }; draw();
}
const goalTxt = (g, i) => g.eur ? `${fmt(Math.max(0, Math.floor(goalVal(g, i))))} von ${fmt(g.n)}` : g.n > 1 ? `${Math.floor(goalVal(g, i))} von ${g.n}` : goalVal(g, i) >= 1 ? 'erledigt' : 'offen';
function carKap() {
  const C = state.car; return CHAPS.map((c, i) => { const now = i === C.ch, done = i < C.ch; return `<div class="chap${now ? ' now' : done ? ' done' : ''}"><small>Kapitel ${i + 1}${done ? ', geschafft' : ''}</small><b>${c.t}</b>${now ? `<span>${c.s}</span>${c.g.map((g, k) => `<div class="goal"><em>${g.t}</em><i>${goalTxt(g, k)}</i><u><i style="width:${clamp(goalVal(g, k) / g.n, 0, 1) * 100}%"></i></u></div>`).join('')}<span class="pay">Belohnung: ${fmt(c.pay)}${c.item ? ' und ' + itemName(c.item) : ''}</span>` : ''}</div>`; }).join('') + (C.done ? '<p class="end">Alle sechs Kapitel sind geschafft. Du bist Ehrengast, und der Saal bleibt für dich offen.</p>' : '');
}
const carAuf = () => state.tasks.map(t => { const d = TASKS[t.id]; return `<div class="task"><b>${d[0]}</b><span>${fmt(d[2])}</span><u><i style="width:${t.n / d[1] * 100}%"></i></u></div>`; }).join('') + '<p class="end">Erledigte Aufträge zahlen sofort und werden durch neue ersetzt.</p>';
const carTro = () => `<div class="tros">${Object.entries(TROPHIES).map(([k, T]) => `<div class="tro${state.tro[k] ? ' on' : ''}">${CUP}<div><b>${T[0]}</b><span>${T[1]}</span></div></div>`).join('')}</div>`;
function carZahl() {
  const s = state.stats, R = tableDefs.filter(d => state.gs[d.id]); return `<div class="stats"><div><b>${s.rounds}</b>Runden</div><div><b>${fmt(s.biggestWin)}</b>größter Gewinn</div><div><b>${state.tour.w} / ${state.tour.n}</b>Turniersiege</div><div><b>${s.bottles}</b>Pfandflaschen</div><div><b>${Object.keys(state.tro).length} / ${Object.keys(TROPHIES).length}</b>Trophäen</div><div><b>${s.begs}</b>Mal gebettelt</div></div>` +
    (R.length ? `<table><thead><tr><th>Spiel</th><th>Runden</th><th>Siege</th><th>Bilanz</th></tr></thead><tbody>${R.map(d => { const g = state.gs[d.id]; return `<tr><td>${d.name}</td><td>${g.n}</td><td>${g.w}</td><td class="${g.net < 0 ? 'neg' : ''}">${sgn(g.net)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="end">Hier steht deine Bilanz, sobald du die erste Runde gespielt hast.</p>');
}
/* Kachel im Saal: aktuelles Kapitel mit drei Zielpunkten */
function tracker() {
  const C = state.car, c = CHAPS[C.ch], e = $('#btnCar'); e.innerHTML = c ? `<small>Kapitel ${C.ch + 1}</small><b>${c.t}</b><i>${c.g.map((g, i) => `<u class="${goalVal(g, i) >= g.n ? 'on' : ''}"></u>`).join('')}</i>` : '<small>Epilog</small><b>Ehrengast</b><i><u class="on"></u><u class="on"></u><u class="on"></u></i>';
}

/* ---------- Titelfilme der Kapitel ---------- */
function chapFilm(i) {
  const c = CHAPS[i], el = $('#title'), H = RG.hero; el.innerHTML = `<small>${c ? 'Kapitel ' + (i + 1) : 'Epilog'}</small><b>${c ? c.t : 'Ehrengast'}</b><span>${c ? c.s : 'Der Saal verneigt sich'}</span>`;
  const T = (id, a, b, h, f0, f1, x) => dolly(W(id, ...a), W(id, ...b), h, null, f0, f1, LIN, x), at = (id, n) => face(n ? tables[id].seats[n] : tables[id].dealer), near = (h, sec, dx, on) => { const f = face(h), d = h.g.getWorldDirection(new THREE.Vector3()), s = V3(d.z, 0, -d.x); return { sec, on: () => { h.look = camera.position; if (on) on(h); }, fn: k => ({ pos: _rgA.copy(f).addScaledVector(d, 1.35 - k * .25).addScaledVector(s, dx * (1 - k * .5)), look: _rgB.copy(f), fov: 27 }) }; };
  const P = tables.poker.seats, L = [
    () => [{ sec: 4.6, fn: T('blackjack', [2.3, 1.5, 1.7], [1.1, 1.45, 1.25], at('blackjack'), 34, 28) }],
    () => [{ sec: 4.6, fn: T('blackjack', [2.3, 1.5, 1.7], [1.1, 1.45, 1.25], at('blackjack'), 34, 28) }],
    () => [{ sec: 5, on: () => { heroAt(V3(0, 0, 9.5), 0); H.stride(1.1, 'lahm'); H.look = V3(0, 1.2, 40); }, fn: (k, t) => { H.g.position.z = 9.5 + t * 1.1; return { pos: _rgA.set(-.7 + k * .5, 1.25 + k * .25, 6.6 + t * .75), look: _rgB.set(0, 1.55 + k * .5, 9.5 + t * 1.1), fov: 40, dof: .5 }; } }],
    () => [near(P.Lena, 1.5, .5, h => h.setMood({ smile: .7 }, 3)), near(P.Mia, 1.5, -.5, h => h.setMood({ up: .4, smile: .4 }, 3)), near(P.Boris, 2.4, .35, h => h.setMood({ angry: .35 }, 3))],
    () => [{ sec: 4.8, fn: dolly(V3(-.7, .32, 9), V3(.3, .5, 3.4), V3(0, 1.5, -10), V3(0, 2.3, -10), 40, 34, easeInOut, { focus: V3(0, 1.5, -10), dof: .8 }) }],
    () => [near(tables.roulette.dealer, 1.3, .5), near(tables.baccarat.dealer, 1.3, -.5), near(tables.poker.dealer, 2.4, .4, h => h.setMood({ angry: .2, up: .3 }, 3))],
    () => [{ sec: 8.5, on: () => { heroAt(V3(0, 0, -1.6), 0); H.look = camera.position; H.base('steh'); H.play('verb', { from: .2 }); H.setMood({ smile: .9 }, 9); for (const h of [...hall.guests, ...tableDefs.flatMap(d => [tables[d.id].dealer, ...Object.values(tables[d.id].seats || {})])]) if (h) { h.act('klatsch', { max: .95 }); h.setMood({ smile: 1 }, 8); } sfx('cheer'); sfx('claps', { at: .8 }); sfx('claps', { at: 4.2 }); burst(150); setTimeout(() => burst(120), 2500); }, fn: k => { const e = easeInOut(k); return { pos: _rgA.set(.9 - e * 2.4, 1.5 + e * 3.4, 1.4 + e * 6.4), look: _rgB.set(0, 1.45 + e * .5, -1.6 - e * 2), fov: 34 + e * 10, focus: V3(0, 1.4, -1.6), dof: 1 - e * .6 }; } }]
  ][i]();
  const end = () => { el.classList.remove('on'); H.g.visible = false; H.base('steh'); $('#lobby').classList.remove('wait'); for (const h of PEO.all) if (h.look === camera.position) h.look = null; castGaze(); if (!c) setTimeout(() => { if (mode === 'lobby') openCredits(true); }, 700); };
  sfx('turn', { v: .7 }); host('a_ch', { must: 1 }); if (FILM_ON()) { el.classList.add('on'); $('#lobby').classList.add('wait'); film(L, { bars: true, back: 1.5, done: end }); } else { lower(`${c ? 'Kapitel ' + (i + 1) + ': ' + c.t : 'Epilog: Ehrengast'}`, c ? c.s : 'Der Saal verneigt sich', 5); end(); }
}
/* Nach Großaufnahmen bekommen alle ihren gewohnten Blick zurück */
function castGaze() { for (const [h, g] of GAZE) h.look = g.fn; }

/* ---------- Garderobe ---------- */
const FIGS = ['du', 'nora', 'kenji', 'amara', 'isaac', 'ingrid'];
const OUTFITS = {
  nacht: ['Mitternacht', 0, { top: 0x1c2440, sleeve: 0x1c2440, pants: 0x171b2b, shirt: 0xf4f0e8, tie: 0x7a1020 }], wein: ['Weinrot', 400, { top: 0x64101f, sleeve: 0x64101f, pants: 0x17131a, shirt: 0xf4f0e8, tie: 0x17131a }],
  smaragd: ['Smaragd', 900, { top: 0x0e4a38, sleeve: 0x0e4a38, pants: 0x0f1c19, shirt: 0xf4f0e8, tie: 0xc79a3a }], taube: ['Taubenblau', 1500, { top: 0x5c7486, sleeve: 0x5c7486, pants: 0x4a5e6e, shirt: 0xffffff, tie: 0x1c2f42 }],
  elfen: ['Elfenbein', 3000, { top: 0xe6dac2, sleeve: 0xe6dac2, pants: 0x15151a, shirt: 0xffffff, tie: 0x15151a }], messing: ['Messing', 'Kapitel 5', { top: 0xb08234, sleeve: 0xb08234, pants: 0x1a1512, shirt: 0xfaf3e0, tie: 0x1a1512 }], ehre: ['Ehrengast', 'Kapitel 6', { top: 0x3a1450, sleeve: 0x3a1450, pants: 0x120d18, shirt: 0xfff8ea, tie: 0xdda94a }]
};
const hx = c => '#' + c.toString(16).padStart(6, '0');
const HAIR = { du: 0x4a3020, nora: 0x7a3a1c, kenji: 0x14100e, amara: 0x1a100c, isaac: 0x120d0b, ingrid: 0xb8b0a4 };
const EXTRAS = { brille: ['Sonnenbrille', 250] };
const BACKS = { rot: ['Hausrot', 0, '#9c1528', '#e6b25c', 'schuppe'], petrol: ['Petrol', 150, '#0d4550', '#dfc58a', 'raute'], nacht: ['Sternennacht', 350, '#161c3c', '#d9d2ea', 'stern'], sonne: ['Sonnenaufgang', 1200, '#b5651d', '#ffe3a0', 'strahl'], pfau: ['Pfau', 'Kapitel 2', '#0c3f3a', '#e0b24e', 'pfau'] };
const FELTS = { haus: ['Hausfarben', 0, ''], bordeaux: ['Bordeaux', 600, '#5a1220'], nachtblau: ['Nachtblau', 1000, '#1b2549'], onyx: ['Onyx', 'Kapitel 4', '#17191d'] };
const WKIND = { suit: OUTFITS, extra: EXTRAS, back: BACKS, felt: FELTS };
const itemName = k => { const [a, b] = k.split(':'); return { suit: 'Anzug', extra: '', back: 'Kartenrücken', felt: 'Tischtuch' }[a] + (a === 'extra' ? '' : ' ') + '„' + WKIND[a][b][0] + '“'; };
const owns = k => { const [a, b] = k.split(':'); return WKIND[a][b][1] === 0 || state.own.includes(k); };
function lookOf(L) { return [L.fig, { tint: Object.assign({ hair: HAIR[L.fig] }, OUTFITS[L.suit][2]), idle: 'steh', shades: L.brille, spread: .06, mood: { smile: .25 } }]; }
const heroLook = () => lookOf(state.look);
/* Dieselbe Figur sitzt später mit ausgeblichener Jacke auf der Kiste */
function meMake() {
  const L = state.look, dirt = h => new THREE.Color(h).lerp(new THREE.Color(0x4a4a4c), .55).getHex(), t = OUTFITS[L.suit][2], old = ST.me; const p = cast(L.fig, { idle: 'sitz2', rate: .7, tint: { top: dirt(t.top), sleeve: dirt(t.sleeve), pants: dirt(t.pants), shirt: 0x8a6a5a, tie: dirt(t.tie), hair: HAIR[L.fig] } });
  p.position.copy(old.g.position); const h = p.userData.h; if (old.hand.l.rest) h.hand.l.rest = old.hand.l.rest.clone(); if (old.hand.r.rest) h.hand.r.rest = old.hand.r.rest.clone(); old.g.parent.add(p); old.g.parent.remove(old.g); dropHuman(old); ST.me = h; h.o.key = L.fig + L.suit;
}
function paintBack(g, w, h, id) {
  const B = BACKS[id], [, , c, l, art] = B, k = w / 256; g.save(); g.scale(k, k); w = 256; h = 358; g.fillStyle = '#fdf7ea'; g.fillRect(0, 0, w, h); g.fillStyle = c; roundRect(g, 13, 13, w - 26, h - 26, 12); g.fill(); g.save(); g.clip(); g.strokeStyle = l; g.fillStyle = l; g.lineWidth = 2.5; const ln = (...p) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); };
  if (art === 'schuppe') for (let y = -1; y < 10; y++) for (let x = -1; x < 6; x++) for (const r of [30, 20, 10]) { g.beginPath(); g.arc(x * 52 + (y % 2 ? 26 : 0) + 24, y * 42 + 40, r, Math.PI, 0); g.stroke(); }
  else if (art === 'raute') { for (let i = -12; i < 22; i++) { ln([i * 24, 0], [i * 24 + 180, 358]); ln([i * 24, 358], [i * 24 + 180, 0]); } }
  else if (art === 'stern') { for (let i = 0; i < 90; i++) { const x = (i * 97) % 256, y = (i * 61.8) % 358, r = 1 + (i * 7 % 5) * .7; g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, z = q % 2 ? r * .35 : r * 2; g.lineTo(x + Math.cos(a) * z, y + Math.sin(a) * z); } g.fill(); } g.globalAlpha = .5; for (const r of [78, 104, 132, 162]) { g.beginPath(); g.arc(128, 179, r, 0, 7); g.stroke(); } g.globalAlpha = 1; }
  else if (art === 'strahl') { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; if (i % 2) { g.globalAlpha = .55; g.beginPath(); g.moveTo(128, 179); g.lineTo(128 + Math.cos(a) * 300, 179 + Math.sin(a) * 300); g.lineTo(128 + Math.cos(a + .157) * 300, 179 + Math.sin(a + .157) * 300); g.fill(); g.globalAlpha = 1; } } }
  else for (let y = 9; y >= -1; y--) for (let x = -1; x < 6; x++) { const px = x * 52 + (y % 2 ? 26 : 0) + 24, py = y * 40 + 26; for (const [r, f] of [[27, c], [25, ''], [15, '#1f8f7e'], [9, '#e0b24e'], [5, '#142a5a']]) { g.beginPath(); g.ellipse(px, py, r * .92, r * 1.15, 0, 0, 7); if (f) { g.fillStyle = f; g.fill(); } else g.stroke(); } for (let i = -3; i < 4; i++) ln([px + i * 3, py + 14], [px + i * 7, py + 27]); }
  g.restore(); g.fillStyle = c; g.beginPath(); g.arc(w / 2, h / 2, 54, 0, 7); g.fill(); g.strokeStyle = l; g.lineWidth = 5; g.stroke(); g.fillStyle = '#fdf7ea'; g.font = '400 52px ' + F_SHOW; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RV', w / 2, h / 2 + 4); g.restore();
}
const feltColor = d => FELTS[WARD.felt || state.look.felt][2] || d.color;
function feltPaint(t) { const m = t.felt.material, o = m.map; m.map = m.emissiveMap = t.paint(); o.dispose(); }
/* Tische nacheinander neu bespannen, damit nichts stockt */
function feltApply() { let i = 0; const L = tableDefs.map(d => tables[d.id]).filter(t => t.paint), go = () => { const t = L[i++]; if (!t) return; feltPaint(t); setTimeout(go, 60); }; go(); }
const WARD = { tab: 'suit', felt: null, card: null, try: null, rot: 0, rv: 0, spin: 0, drag: null, faces: null };
const HP = V3(0, .02, 5.4), FILL = .28;
function wardShot() {
  const el = $('#ward'), low = isPort() || innerWidth < 700, H = innerHeight, r = el.getBoundingClientRect(), t = 62, b = low ? r.height + 34 : 16, free = H - t - b;
  if (WARD.tab === 'felt') { const d = defOf('blackjack'), c = toWorld(d, [0, TOP, .1]), W = innerWidth - (low ? 0 : r.width + 18), f = H / 2 / Math.tan(18 * Math.PI / 180), D = Math.max(4.7 * f / (W * .94), 3.5 * f / (free * .9)), a = d.rotY + .25, p = .82; return { pos: V3(c.x + Math.sin(a) * Math.cos(p) * D, c.y + Math.sin(p) * D, c.z + Math.cos(a) * Math.cos(p) * D), look: c, fov: 36, ox: low ? 0 : (r.width + 18) / 2, oy: (b - t) / 2 }; }
  const fov = 30, f = H / 2 / Math.tan(fov * Math.PI / 360), D = 2.12 * f / free, side = low ? 0 : r.width + 18;
  return { pos: V3(0, 1.22, HP.z + D), look: V3(0, .95, HP.z), fov, ox: side / 2, oy: (b - t) / 2 };
}
function openWard() {
  if (mode !== 'lobby' || RG.cam) return; sfx('click'); mode = 'ward'; lobbyFocus = null; WARD.try = null; WARD.key = [state.look.fig, state.look.suit, state.look.brille].join(); WARD.rot = .35; WARD.rv = 0; WARD.tab = 'suit'; WARD.far = false; show('#ward'); wardDraw(); const H = heroAt(HP, WARD.rot); H.base('steh'); H.look = () => camera.position; goShot(wardShot, CALM ? 0 : 1.2); layoutDirty = false;
  if (!RG.seen.ward) { RG.seen.ward = 1; lower('Garderobe', 'Zieh die Figur, um sie zu drehen', 4); }
}
function closeWard() {
  if (mode !== 'ward') return; sfx('click'); wardWear(state.look); mode = 'lobby'; WARD.try = null; wardShow(); HU.fill.value = FILL; RG.dof = 0; RG.hero.g.visible = false; show('#lobby'); renderLobby(); goShot(lobbyShot, CALM ? 0 : 1.2); lobbyT = 0; if (ST.me && ST.me.o.key !== state.look.fig + state.look.suit) setTimeout(meMake, 1400); setTimeout(chapNews, 1500);
}
/* Umziehen: halbe Drehung, Stoffrascheln, neuer Anzug */
function wardWear(L) {
  const key = [L.fig, L.suit, L.brille].join(); if (WARD.key === key) return; WARD.key = key; const go = () => { const v = RG.hero.g.visible, p = RG.hero.g.position.clone(), [n, o] = lookOf(L); hall.remove(RG.hero.g); dropHuman(RG.hero); const g = cast(n, o); RG.hero = g.userData.h; hall.add(g); g.position.copy(p); g.rotation.y = WARD.rot; g.visible = v; RG.hero.look = () => camera.position; if (v) RG.hero.act('verb', { from: .3, max: .35, rate: 1.2 }); };
  if (mode !== 'ward' || CALM) { go(); return; } sfx('cloth'); WARD.spin = 1; WARD.go = go;
}
const swatch = (k, id) => { const I = WKIND[k][id]; return k === 'suit' ? `<svg class="sw" viewBox="0 0 48 52" aria-hidden="true"><path d="M15 3h18l9 6 4 40H2L6 9z" fill="${hx(I[2].top)}" stroke="#f8eedb55" stroke-width="1.2"/><path d="M17 3h14l-7 25z" fill="${hx(I[2].shirt)}"/><path d="M22 7h4l1.6 13L24 26l-3.6-6z" fill="${hx(I[2].tie)}"/><path d="M16 3l8 26-11-13 3-3-3-2zM32 3l-8 26 11-13-3-3 3-2z" fill="${hx(I[2].top)}" stroke="#0006" stroke-width="1"/><path d="M24 29v20" stroke="#0007"/></svg>` : k === 'back' ? `<canvas class="sw back" width="104" height="145" data-b="${id}"></canvas>` : k === 'felt' ? `<i class="sw felt" style="--a:${I[2] || '#0c5a3c'}"></i>` : '<i class="sw bril"><svg viewBox="0 0 48 24" aria-hidden="true"><path d="M2 6h44M5 7c0 9 3 13 8 13s8-4 8-11M27 9c0 7 3 11 8 11s8-4 8-13" /></svg></i>'; };
function wardDraw() {
  const L = state.look, T = WARD.tab, cur = WARD.try || (T === 'suit' || T === 'back' || T === 'felt' ? T + ':' + L[T] : ''), kinds = { fig: [], suit: ['suit', 'extra'], back: ['back'], felt: ['felt'] }[T];
  $('#wTabs').innerHTML = [['fig', 'Figur'], ['suit', 'Anzug'], ['back', 'Karten'], ['felt', 'Tische']].map(([k, n]) => `<button data-k="${k}" class="${k === T ? 'on' : ''}" aria-pressed="${k === T}">${n}</button>`).join('');
  if (T === 'fig') { $('#wItems').innerHTML = FIGS.map((f, i) => `<button class="wi fig${L.fig === f ? ' on' : ''}" data-f="${f}" aria-label="Figur ${i + 1}" aria-pressed="${L.fig === f}"><canvas width="192" height="192"></canvas></button>`).join(''); wardFaces(); }
  else {
    $('#wItems').innerHTML = kinds.flatMap(k => Object.keys(WKIND[k]).map(id => { const key = k + ':' + id, I = WKIND[k][id], worn = k === 'extra' ? L[id] : L[k] === id, st = worn ? (k === 'extra' ? 'aufgesetzt' : 'in Gebrauch') : owns(key) ? 'gehört dir' : typeof I[1] === 'string' ? I[1] : fmt(I[1]); return `<button class="wi${worn ? ' on' : ''}${WARD.try === key ? ' try' : ''}" data-i="${key}">${swatch(k, id)}<b>${I[0]}</b><small>${st}</small></button>`; })).join('');
    $$('#wItems canvas').forEach(c => paintBack(c.getContext('2d'), c.width, c.height, c.dataset.b));
  }
  wardShow(); const w = WARD.try, I = w && WKIND[w.split(':')[0]][w.split(':')[1]], can = I && typeof I[1] === 'number', b = $('#wBuy'); $('#wName').textContent = I ? I[0] : { fig: 'Wer möchtest du sein?', suit: 'Was ziehst du an?', back: 'Kartenrücken', felt: 'Tischtuch für alle Tische' }[T]; $('#wInfo').textContent = !I ? { fig: 'Die Figur ist frei wählbar', suit: 'Tippen zum Anprobieren', back: 'Gilt an allen Kartentischen', felt: 'Gilt sofort im ganzen Saal' }[T] : !can ? `Gibt es als Belohnung für ${I[1]}` : state.balance >= I[1] ? 'Nur mit eigenem Geld, nicht auf Kredit' : `Dir fehlen ${fmt(I[1] - Math.max(0, state.balance))}`;
  b.classList.toggle('hidden', !can); if (can) { b.textContent = `Kaufen, ${fmt(I[1])}`; b.disabled = state.balance < I[1]; } layoutDirty = true;
}
function wardPick(key) {
  const [k, id] = key.split(':'), L = state.look; sfx('click'); if (owns(key)) { WARD.try = null; if (k === 'extra') L[id] = !L[id]; else L[k] = id; save(); wardUse(k); } else { WARD.try = WARD.try === key ? null : key; }
  const t = WARD.try && WARD.try.split(':'); wardWear(Object.assign({}, L, t && t[0] === 'suit' ? { suit: t[1] } : t && t[0] === 'extra' ? { [t[1]]: true } : {})); wardDraw();
}
/* Vorschau: schwebende Karte neben der Figur, Probetuch auf dem Blackjacktisch */
function wardShow() {
  const T = mode === 'ward' ? WARD.tab : '', L = state.look, tr = WARD.try ? WARD.try.split(':') : [], id = tr[0] === 'back' ? tr[1] : L.back;
  if (T === 'back') {
    if (!WARD.card) { const g = WARD.card = new THREE.Group(), M = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .6, envMapIntensity: .5, emissive: 0xffffff, emissiveIntensity: .1 }, o)), f = cardTexture({ r: 'A', s: 's' }), a = new THREE.Mesh(CARD_GEO, M({})), b = new THREE.Mesh(CARD_GEO, M({ map: f, emissiveMap: f })); a.position.z = .002; b.position.z = -.002; b.rotation.y = Math.PI; g.add(a, b); hall.add(g); }
    const m = WARD.card.children[0].material; if (m.map) m.map.dispose(); m.map = m.emissiveMap = makeTex(512, 717, (g, w, h) => paintBack(g, w, h, id)); m.needsUpdate = true;
  }
  if (WARD.card) WARD.card.visible = T === 'back';
  const f = T === 'felt' ? tr[0] === 'felt' ? tr[1] : L.felt : null, was = WARD.felt || L.felt; WARD.felt = f; if ((f || L.felt) !== was) feltPaint(tables.blackjack); if (T && (T === 'felt') !== WARD.far) { WARD.far = T === 'felt'; goShot(wardShot, CALM ? 0 : 1.1); }
}
function wardUse(k) { if (k === 'back') buildCardBack(); if (k === 'felt') feltApply(); }
function wardBuy() {
  const key = WARD.try; if (!key) return; const [k, id] = key.split(':'), pr = WKIND[k][id][1]; if (typeof pr !== 'number' || state.balance < pr || !takeMoney(pr)) return;
  state.own.push(key); if (k === 'extra') state.look[id] = true; else state.look[k] = id; WARD.try = null; save(); sfx('cash'); sfx('cloth', { at: .5 }); wardUse(k); wardWear(state.look); wardDraw(); host('a_shop', { must: 1 }); toast(`${WKIND[k][id][0]} gehört jetzt dir.`, 'gold'); careerEvent({ game: 'shop', bet: 0, ret: 0, net: 0, tags: ['kauf'] });
}
/* Porträts der wählbaren Figuren, einmal gezeichnet und gemerkt */
function wardFaces() {
  const put = () => $$('#wItems .fig canvas').forEach((c, i) => { if (WARD.faces[i]) c.getContext('2d').putImageData(WARD.faces[i], 0, 0); }); if (WARD.faces) { put(); return; } WARD.faces = [];
  const N = 192, rt = new THREE.WebGLRenderTarget(N, N, { encoding: THREE.sRGBEncoding }), sc = new THREE.Scene(), ca = new THREE.PerspectiveCamera(22, 1, .1, 10); sc.background = new THREE.Color(0x14474d); sc.environment = hall.environment; sc.add(new THREE.HemisphereLight(0xffe8cc, 0x30201c, .8)); const l = new THREE.DirectionalLight(0xffe0b8, 1.15); l.position.set(1.2, 2.4, 2); sc.add(l);
  const cc = camera, one = i => {
    if (i >= FIGS.length) { rt.dispose(); return; } const g = cast(FIGS[i], lookOf(Object.assign({}, state.look, { fig: FIGS[i], suit: 'nacht', brille: false }))[1]), h = g.userData.h; sc.add(g); h.look = V3(.35, 1.75, 6); for (let q = 0; q < 24; q++) h.update(.1); g.updateMatrixWorld(true); const f = headAt(h, V3()); ca.position.set(f.x + .14, f.y + .1, f.z + .98); ca.lookAt(f.x, f.y + .06, f.z); ca.updateMatrixWorld();
    const px = new Uint8Array(N * N * 4), im = new ImageData(N, N); renderer.setRenderTarget(rt); renderer.render(sc, ca); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); renderer.setRenderTarget(null); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); for (let q = 3; q < im.data.length; q += 4) im.data[q] = 255; WARD.faces[i] = im; sc.remove(g); dropHuman(h); if (WARD.tab === 'fig') put(); setTimeout(() => one(i + 1), 30);
  }; one(0);
}
function wireCareer() {
  $('#btnCar').onclick = $('#rank').onclick = () => openCareer('kap'); $('#btnTour').onclick = openTour; $('#btnWard').onclick = openWard; $('#dHelp').onclick = () => openHelp(activeGame);
  $('#wTabs').onclick = e => { const k = e.target.dataset.k; if (!k || k === WARD.tab) return; sfx('click'); WARD.tab = k; WARD.try = null; wardWear(state.look); wardDraw(); $('#wItems').scrollTop = 0; $(`#wTabs [data-k="${k}"]`).focus({ preventScroll: true }); };
  $('#wItems').onclick = e => { const b = e.target.closest('.wi'); if (!b) return; if (b.dataset.f) { if (state.look.fig === b.dataset.f) return; state.look.fig = b.dataset.f; save(); sfx('click'); wardWear(state.look); wardDraw(); $(`#wItems [data-f="${b.dataset.f}"]`).focus({ preventScroll: true }); } else { wardPick(b.dataset.i); const n = $(`#wItems [data-i="${b.dataset.i}"]`); if (n) n.focus({ preventScroll: true }); } }; $('#wBuy').onclick = wardBuy;
  const C = canvas; C.addEventListener('pointerdown', e => { if (mode === 'ward') WARD.drag = e.clientX; }); C.addEventListener('pointermove', e => { if (WARD.drag === null || mode !== 'ward') return; WARD.rv = (e.clientX - WARD.drag) * .011; WARD.rot += WARD.rv; WARD.drag = e.clientX; }); for (const v of ['pointerup', 'pointercancel', 'pointerleave']) C.addEventListener(v, () => { WARD.drag = null; });
}
function updateWard(dt) {
  if (mode !== 'ward' || !RG.hero) return; if (WARD.drag === null) { WARD.rot += WARD.rv * dt * 40; WARD.rv *= Math.exp(-dt * 5); }
  let y = WARD.rot; if (WARD.spin > 0) { const a = WARD.spin; WARD.spin = Math.max(0, a - dt * 1.7); if (a >= .5 && WARD.spin < .5 && WARD.go) { WARD.go(); WARD.go = null; } y += easeInOut(1 - WARD.spin) * Math.PI * 2; } else if (WARD.go) { WARD.go(); WARD.go = null; }
  if (WARD.card && WARD.card.visible) { const t = performance.now() / 1000, p = isPort(); WARD.card.position.set(p ? .74 : -.86, 1.28 + Math.sin(t * 1.3) * .03, HP.z + .35); WARD.card.scale.setScalar(p ? 1.75 : 2); WARD.card.rotation.set(.04, (CALM ? .25 : Math.sin(t * .8) * .55) * (p ? -1 : 1), p ? -.06 : .06); }
  HU.fill.value = .42; RG.hero.g.rotation.y = y; RG.dof = camAnim || WARD.tab === 'felt' ? 0 : 1; RG.focus = cam.pos.distanceTo(HP) - .1;
}

/* ---------- Spielregeln ---------- */
const HELP = {
  roulette: ['Die Kugel landet auf einer von 37 Zahlen, von 0 bis 36. Du setzt vorher auf alles, was dir gefällt, auch mehrfach.', [['Eine Zahl', '35 : 1'], ['Dutzend oder Kolonne', '2 : 1'], ['Rot, Schwarz, Gerade, Ungerade', '1 : 1'], ['1 bis 18, 19 bis 36', '1 : 1']], 'Bei der Null gewinnt nur, wer auf die Null gesetzt hat.'],
  blackjack: ['Komm näher an 21 heran als die Dealerin, ohne darüber zu gehen. Bilder zählen 10, Asse 11 oder 1.', [['Blackjack aus zwei Karten', '3 : 2'], ['Gewonnene Hand', '1 : 1'], ['Gleichstand', 'Einsatz zurück']], 'Die Dealerin zieht bis 16 und steht ab 17. Doppeln verdoppelt den Einsatz für genau eine Karte, Teilen macht aus einem Paar zwei Hände.'],
  baccarat: ['Du wettest, ob Spieler oder Bank näher an 9 liegt. Es zählt nur die letzte Ziffer der Summe, Bilder und Zehnen zählen null.', [['Spieler', '1 : 1'], ['Bank', '0,95 : 1'], ['Gleichstand', '8 : 1']], 'Die dritte Karte folgt festen Regeln. Bei Gleichstand gehen Einsätze auf Spieler und Bank zurück.'],
  craps: ['Zwei Würfel, zwei Wetten. Der erste Wurf auf der Pass Line heißt Come-out.', [['Pass Line, 7 oder 11 im ersten Wurf', 'gewinnt 1 : 1'], ['Pass Line, 2, 3 oder 12', 'verliert'], ['Jede andere Zahl', 'wird dein Punkt'], ['Field: 3, 4, 9, 10, 11', '1 : 1'], ['Field: 2 und 12', '2 : 1']], 'Kommt dein Punkt vor der nächsten Sieben, gewinnt die Pass Line. Field gilt immer nur für einen Wurf.'],
  poker: ['Bilde die beste Hand aus fünf Karten: zwei eigene, fünf in der Mitte. Du kannst schieben, mitgehen, erhöhen oder aussteigen.', [['Royal Flush, Straight Flush', 'fünf in Folge, eine Farbe'], ['Vierling, Full House', '4 gleiche, 3 plus 2'], ['Flush, Straße', 'eine Farbe, fünf in Folge'], ['Drilling, zwei Paare, Paar', 'der Rest des Abends']], 'Am Tisch gelten Blinds von 10 und 20 €. Im Turnier spielen alle mit gleich vielen Chips, und die Blinds steigen alle vier Hände.'],
  slots: ['Einsatz wählen, Hebel ziehen. Der Gewinn ist immer dein Einsatz mal Faktor.', null, 'Einen Jackpot gibt es nicht. „Auto“ spielt mehrere Runden am Stück.'],
  wheel: ['Dein Einsatz wird mit dem Feld am Zeiger multipliziert. Das Rad hat 54 Felder.', null, 'Bei ×1 bekommst du deinen Einsatz zurück. Einmal am Tag ist eine Drehung mit 50 € geschenkt.']
};
function openHelp(id) {
  const H = HELP[id]; if (!H) return; let R = H[1]; const sym = { 7: 'Sieben', gem: 'Diamant', bell: 'Glocke', star: 'Stern', cherry: 'Kirsche', lemon: 'Zitrone' };
  if (id === 'slots') R = [...SLOT_SYMS].sort((a, b) => SLOT_PAY3[b] - SLOT_PAY3[a]).map(s => ['Dreimal ' + (sym[s] || s), '× ' + SLOT_PAY3[s]]).concat([['Zweimal Sieben', '× 3'], ['Zweimal Diamant oder Kirsche', '× 2'], ['Eine Kirsche', '× 1']]); if (id === 'wheel') R = WB_SYMS.slice().reverse().map(s => ['× ' + s.m, `${s.n} von ${WB_N} Feldern`]);
  openModal(`<h2>${id === 'poker' ? 'Texas Hold’em' : defOf(id).name}</h2><p>${H[0]}</p><table class="pay"><tbody>${R.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table><p class="end">${H[2]}</p><div class="row"><button class="btn" id="mOk">Verstanden</button></div>`); $('#mOk').onclick = closeModal;
}
function openCredits(end) {
  const L = [['Croupiers', 'Jean, Amara, Kenji, Isaac, Victor und Carmen'], ['An den Tischen', 'Lena, Boris, Mia und Marco'], ['Vor der Tür', 'Bruno Eisen'], ['Saalsprecher', 'Archibald'], ['Figuren', 'MakeHuman (CC0)'], ['Bewegungen', 'CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu, gefördert durch NSF EIA-0196217'], ['Stimmen', 'Computerstimmen auf Basis der freien Aufnahmen Thorsten und Kerstin (CC0)'], ['Geräusche', 'Kenney (CC0) und eigene Synthese'], ['Instrumente', 'MuseScore General (MIT)'], ['Schriften', 'Barlow und Limelight (OFL)'], ['3D-Technik', 'three.js (MIT)']];
  openModal(`<h2>${end ? 'Ehrengast des Hauses' : 'Mitwirkende'}</h2><p>${end ? `Sechs Kapitel, ${state.stats.rounds} Runden, und das Haus steht noch. Danke fürs Spielen, ${esc(state.name)}.` : 'Alle Figuren sind erfunden, alle Stimmen kommen aus dem Rechner. Gespielt wird nur mit Spielgeld.'}</p><dl>${L.map(l => `<dt>${l[0]}</dt><dd>${l[1]}</dd>`).join('')}</dl><div class="row"><button class="btn" id="mOk">Weiter</button></div>`); $('#mOk').onclick = closeModal; $('#modalBox').classList.add('wide');
}
