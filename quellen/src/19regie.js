/* =====================================================================
   REGIE – Kamera, Stimmen, Gesten und Einblendungen wie in einer Übertragung
   ===================================================================== */
const _snd = new THREE.Vector3(), _snx = new THREE.Vector3(), _rgA = new THREE.Vector3(), _rgB = new THREE.Vector3();
const RG = { cam: null, hero: null, seen: {}, last: {}, hostT: 0, streak: 0, slow: 1, dof: 0, focus: 6, dock: -1, debt: null, rp: null };
const STAFF = { roulette: ['Jean', 1, 'Roulette', 'Jean führt den Kessel'], blackjack: ['Amara', 1, 'Blackjack', 'Amara gibt die Karten'], baccarat: ['Kenji', 1.06, 'Baccarat', 'Kenji gibt aus dem Schlitten'], craps: ['Isaac', .93, 'Craps', 'Isaac leitet den Tisch'], poker: ['Victor', .97, 'Texas Hold’em', 'Victor gibt, Lena, Boris und Mia halten dagegen'], wheel: ['Carmen', 1.07, 'Glücksrad', 'Carmen dreht am Rad'], slots: ['', 1, 'Lucky 7', 'Drei Walzen, ein Hebel'] };
const PK_DECK = [-.7, TOP + .1, -1.14], TOUR_ON = () => !!(PK.tour && activeGame === 'poker');
const W = (id, x, y, z) => toWorld(typeof id === 'string' ? defOf(id) : id, [x, y, z]);
/* Croupier am eigenen Tisch */
function dsay(game, id, o = {}) { if (mode !== 'game' || activeGame !== game) return; const S = STAFF[game]; say(id, { h: tables[game].dealer, name: S[0], r: S[1], prio: 2, ...o }); }
/* Archibald, der Saalsprecher: trocken und sparsam. must = Anlass ist groß genug */
function host(ids, o = {}) {
  const now = performance.now(); if (!o.must && now < RG.hostT) return; const L = [].concat(ids).filter(k => RG.last[k] === undefined || now - RG.last[k] > 90000 || o.must); if (!L.length) return;
  const id = pick(L.length > 1 ? L.filter(k => k !== RG.lastHost) : L); RG.lastHost = id; RG.last[id] = now; RG.hostT = now + 16000; say(id, { name: 'Archibald', prio: o.must ? 3 : 1, wait: true, late: 6000, v: .95, ...o });
}
/* ---------- Einblendungen ---------- */
let lowTO = 0;
function lower(title, sub = '', sec = 3.4) { const e = $('#lower'); clearTimeout(lowTO); e.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); lowTO = setTimeout(() => e.classList.remove('on'), sec * 1000); }
function songTitle(n) { if (mode === 'lobby' || mode === 'street') lower('♪ ' + TRACKS[n], 'Es spielt die Hausband', 3.6); }
function badge(t) { const e = $('#badge'); e.textContent = t || ''; e.classList.toggle('on', !!t); }

/* ---------- Kamerafahrten: Liste von Einstellungen { sec, fn(k, t), on } ---------- */
const FILM_ON = () => state.film && !CALM;
function film(list, o = {}) {
  if (!FILM_ON()) { if (o.done) o.done(); return false; }
  if (RG.cam) filmCut(true); RG.cam = { list, i: 0, t: 0, o, born: performance.now() }; document.body.classList.toggle('film', !!o.bars); if (list[0].on) list[0].on(); return true;
}
function filmCut(hard) {
  const c = RG.cam; if (!c) return; RG.cam = null; RG.slow = 1; RG.dof = 0; badge(''); document.body.classList.remove('film'); camAnim = null; if (c.o.done) c.o.done();
  if (shotFn && !hard) goShot(shotFn, c.o.back || 0);
}
function filmStep(dt) {
  const c = RG.cam; c.t += dt; let s = c.list[c.i];
  while (c.t >= s.sec) { c.t -= s.sec; if (++c.i >= c.list.length) { filmCut(); return true; } s = c.list[c.i]; if (s.on) s.on(); }
  const S = s.fn(c.t / s.sec, c.t), R = safeRect(), bar = c.o.bars ? innerHeight * .1 : 0; if (!S) return true;
  cam.pos.copy(S.pos); cam.look.copy(S.look); cam.fov = isPort() ? Math.min(74, S.fov * (S.port || 1.45)) : S.fov; cam.ox = S.ox || 0; cam.oy = S.oy !== undefined ? S.oy : innerHeight / 2 - (Math.max(R.t * .5, bar) + innerHeight - Math.max(R.b, bar)) / 2;
  if (S.shake !== 0) { const t = performance.now() / 1000, a = (S.shake || 1) * .004 * cam.pos.distanceTo(cam.look); cam.pos.x += Math.sin(t * 1.7) * a; cam.pos.y += Math.sin(t * 2.3 + 1) * a * .7; }
  RG.dof = S.dof === undefined ? 1 : S.dof; RG.focus = cam.pos.distanceTo(S.who ? headAt(S.who, _rgF) : S.focus || S.look); return true;
}
const _rgF = new THREE.Vector3();
/* Fahrt von A nach B, wahlweise mit weichem Ein- und Auslauf */
const dolly = (a, b, la, lb, fa, fb = fa, ease = easeInOut, x) => k => { const e = ease(k); return { pos: _rgA.lerpVectors(a, b, e), look: _rgB.lerpVectors(la, lb || la, e), fov: lerp(fa, fb, e), ...x }; };
const LIN = k => k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const face = (h, dy = 0) => { const v = headAt(h, new THREE.Vector3()); v.y += .06 + dy; return v; };

/* ---------- Die eigene Figur im Saal: nur in Gegenschüssen zu sehen ---------- */
function heroMake() { const [n, o] = heroLook(); if (RG.hero) { hall.remove(RG.hero.g); dropHuman(RG.hero); } const g = cast(n, o); RG.hero = g.userData.h; g.visible = false; hall.add(g); }
function heroAt(p, ry, on = true) { const H = RG.hero; if (!H) return null; H.g.position.copy(p); H.g.rotation.y = ry; H.g.visible = on; H.look = null; return H; }

/* ---------- Vorspann ---------- */
function intro(first) {
  if (!FILM_ON()) { host(first ? 'a_hello' : state.balance < 0 ? 'a_backd' : 'a_back', { must: 1, intro: 1 }); return; }
  const J = tables.roulette, B = tables.poker.seats.Boris, C = tables.wheel.dealer, A = tables.blackjack.dealer, walk = first ? 4.2 : 3.4, dr = defOf('roulette');
  const bf = face(B), cf = face(C), af = face(A), jf = face(J.dealer), side = (d, x, y, z) => toWorld(d, [x, y, z]);
  const L = [
    { sec: first ? 4.2 : 3, on: () => lower('Royal Vegas', first ? 'Heute Abend: Sie gegen das Haus' : `Willkommen zurück, ${state.name}`, first ? 3.6 : 2.6), fn: dolly(V3(1.5, 8.2, 3), V3(0, 4.1, 9.5), V3(0, 8.6, -15), V3(0, 3.6, -12), 40, 44, easeInOut, { dof: 0 }) }
  ];
  if (first) L.push(
    { sec: 2.5, on: () => { J.rotor.userData.demo = 1; lower('Roulette', 'Siebenunddreißig Fächer', 2.1); }, fn: k => ({ pos: _rgA.copy(side(dr, -.95 + k * .5, 1.22, -.02)), look: _rgB.copy(side(dr, .05, 1.0, -.8)), fov: 34, focus: side(dr, 0, 1, -.7) }) },
    { sec: 2.4, on: () => { J.rotor.userData.demo = 0; B.look = camera.position; lower('Boris', 'Hat noch nie gelächelt', 2); }, fn: dolly(V3(bf.x + .55, bf.y - .02, bf.z + 1.5), V3(bf.x + .3, bf.y + .02, bf.z + .95), bf, null, 26, 22, LIN, { who: B }) },
    { sec: 2.4, on: () => { A.look = camera.position; A.setMood({ smile: 1 }, 3); lower('Amara', 'Gibt schneller, als Sie zählen', 2); }, fn: dolly(V3(af.x - .9, af.y + .1, af.z + 1.2), V3(af.x - .35, af.y + .04, af.z + 1.05), af, null, 28, 24, LIN, { who: A }) },
    { sec: 2.4, on: () => { C.act('verb', { max: .7 }); lower('Carmen', 'Dreht das Rad, nie das Glück', 2); }, fn: dolly(V3(cf.x + 1.9, 1.0, cf.z + 2.6), V3(cf.x + 1.2, 1.35, cf.z + 2.3), V3(cf.x + .75, 1.75, cf.z - .1), V3(cf.x + .55, 1.7, cf.z), 40, 36, LIN, { who: C }) });
  const H = RG.hero; L.push({ sec: walk, on: () => { heroAt(V3(0, 0, 15.6), Math.PI); H.stride(1.35, 'geh'); H.look = V3(0, 1.9, -30); for (let q = 0; q < walk * 1.85; q++) sfx('step', { at: .2 + q * .54, v: .55 }); lower(state.name, first ? '500 € in der Tasche, keinerlei Bedenken' : `${rankName(level())}, ${fmt(state.balance)}`, walk - .5); }, fn: (k, t) => { const z = 15.6 - t * 1.35; H.g.position.z = z; return k < .5 ? { pos: _rgA.set(-1.15 + k * .7, 1.35, z - 2.7 + k * .6), look: _rgB.set(0, 1.42, z), fov: 34 } : { pos: _rgA.set(.85, 1.95, z + 2.1), look: _rgB.set(-.1, 1.75, z - 3), fov: 44, dof: .5 }; } });
  film(L, { bars: true, back: 1.6, done: () => { H.g.visible = false; H.base('steh'); J.rotor.userData.demo = 0; castGaze(); $('#lobby').classList.remove('wait'); $('#lower').classList.remove('on'); } }); $('#lobby').classList.add('wait');
  host(first ? 'a_hello' : state.balance < 0 ? 'a_backd' : 'a_back', { must: 1, intro: 1, wait: false }); if (first) say('a_hello2', { name: 'Archibald', prio: 3, wait: true, late: 12000, keep: 1, v: .95 });
}

/* ---------- Auftritt am Tisch ---------- */
function tableIntro(id) {
  const d = defOf(id), t = tables[id], S = STAFF[id], first = !RG.seen[id]; RG.seen[id] = 1; quiet(); lower(S[2], S[3], 3);
  const end = () => solveShot(d, d.shot);
  if (first && FILM_ON()) {
    let A, B; if (t.dealer) { const f = face(t.dealer, .0), P = v => toWorld(d, v), x = id === 'wheel' ? -2.25 : id === 'poker' ? -1.02 : 0, z = id === 'wheel' ? -.95 : -1.8; const s = id === 'wheel' ? -1 : 1; A = [P([x + s * -.95, 1.5, z + 1.75]), P([x + s * -.62, 1.56, z + 1.4])]; B = f; } else { A = [toWorld(d, [1.5, 1.3, 1.6]), toWorld(d, [1.1, 1.55, 1.7])]; B = toWorld(d, [0, 1.6, 0]); }
    const dB = dolly(A[0], A[1], B, null, 30, 27, LIN), from = { pos: A[1].clone(), look: B.clone(), fov: 27 }, B0 = B.clone(), live = B.clone(); let lt = 0;
    const dA = (k, s) => { const c = dB(k); if (t.dealer) { live.lerp(face(t.dealer), 1 - Math.exp(-(s - lt) * 6)); lt = s; c.pos.addScaledVector(_snd.subVectors(live, B0), .8); c.look.copy(live); from.pos.copy(c.pos); from.look.copy(live); } return c; };       // Kamera folgt dem Gesicht, wenn sich jemand bewegt
    const go = () => { if (t.dealer) { t.dealer.glance(camera.position, 3); t.dealer.setMood({ smile: .8, up: .3 }, 2.6); } };
    film([{ sec: 1.7, on: go, fn: dA }, { sec: 1.15, fn: k => { const e = easeInOut(k), E = end(), f = isPort() ? Math.min(74, from.fov * 1.45) : from.fov, c = { pos: _rgA.lerpVectors(from.pos, E.pos, e), look: _rgB.lerpVectors(from.look, E.look, e), fov: lerp(f, E.fov, e), port: 1, ox: E.ox * e, oy: E.oy * e, dof: 1 - e, shake: 1 - e }; return c; } }], {});
  }
  const open = { roulette: ['rt_open', 'rt_open2'], blackjack: ['bj_open2', 'bj_open'], baccarat: ['bac_open'], craps: ['cr_open'], poker: ['pk_open'], wheel: ['wh_open'] }[id]; if (open && !(id === 'poker' && PK.tour)) dsay(id, first ? open[0] : pick(open), { late: 5000 });
  if (first && !TOUR_ON()) host({ roulette: ['a_rt', 'a_rt2'], blackjack: ['a_bj', 'a_bj2'], baccarat: ['a_bac'], craps: ['a_cr'], poker: ['a_pk', 'a_pk2'], wheel: ['a_wh'], slots: ['a_sl'] }[id], { must: 1, prio: 1 });
}

/* ---------- Gesten: geben, einziehen, auszahlen ---------- */
function deal(t, from, to) { const d = t.dealer; if (!d || t.def.id !== activeGame) return; const D = t.def, a = toWorld(D, from), b = toWorld(D, to).lerp(d.g.position.clone().setY(TOP + .12), .25); d.path([[a, .1], [b, .22]], { hold: .03, down: .28, arc: .05, look: Math.random() < .5 }); }
function swipe(id, x, z, back = true) { const t = tables[id], d = t.dealer; if (!d || activeGame !== id) return; const far = toWorld(t.def, [x, TOP + .06, z]), near = toWorld(t.def, [x * .35, TOP + .06, -1.05]); d.path(back ? [[far, .34], [near, .42]] : [[near, .22], [far, .38]], { hold: .08, down: .4, arc: .05 }); }
function seatDo(id, name, what) {
  const h = (tables[id].seats || {})[name]; if (!h) return; const f = h.g.localToWorld(V3(what === 'fold' ? .1 : .14, (TOP + .08 - h.g.position.y) / h.scale, .62));
  if (what === 'check') h.path([[f, .16], [f.clone().setY(f.y + .07), .09], [f, .08]], { arc: .02, hold: .05, down: .3 }); else if (what === 'fold') { h.reach(f, { up: .25, hold: .1, down: .4 }); h.setMood({ up: .3 }, 1.6); } else if (what === 'raise') { h.path([[h.g.localToWorld(V3(.28, (TOP + .08 - h.g.position.y) / h.scale, .45)), .18], [f, .3]], { hold: .15, down: .4 }); h.setMood({ smile: .5, up: .3 }, 2); } else if (what === 'allin') { h.act('wut2', { rate: 1.1, max: .7 }); h.setMood({ angry: .4, up: .5 }, 3); } else h.reach(f, { up: .22, hold: .12, down: .35 });
}

/* ---------- Zeitlupe: dieselbe Bewegung noch einmal, langsamer und aus der Nähe ---------- */
const REPLAY = {
  roulette() { const s = RG.rp, t = tables.roulette, d = t.def, w = V3(.28, .2, -.4).multiplyScalar(.92), hit = toWorld(d, [w.x, TOP + w.y, -.72 + w.z]); s.dropped = false; s.bi = 0; return { sec: 3.2, fn: k => { const was = t.wheelSpin; t.wheelSpin = s; s.t = Math.min(.9999, .62 + .38 * Math.min(1, k * 1.12)) * s.dur; rtUpdateSpin(0); t.wheelSpin = was; if (k > .9) t.landRing.visible = true; return { pos: _rgA.copy(toWorld(d, [-.32 + k * .25, 1.42 - k * .1, -.18])), look: _rgB.copy(hit), fov: lerp(30, 20, k) }; } }; },
  craps() { const s = RG.rp, d = tables.craps.def; for (const q of s.list) q.bounces = 0; return { sec: 2.8, fn: k => { const was = CR.rollAnim; CR.rollAnim = s; s.t = Math.min(.9999, .12 + .88 * Math.min(1, k * 1.15)) * s.dur; crUpdate(0); CR.rollAnim = was; const a = s.list[0].mesh.position, b = s.list[1].mesh.position; return { pos: _rgA.copy(toWorld(d, [-1.05 + k * .3, 1.12, .75])), look: _rgB.copy(toWorld(d, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2])), fov: 34 }; } }; },
  wheel() { const s = RG.rp, d = defOf('wheel'); return { sec: 3, fn: k => { const q = lerp(.72, 1, Math.min(1, k * 1.1)), z = s.a + (s.b - s.a) * (1 - Math.pow(1 - q, 3.1)), p = Math.floor(z / WB_STEP + .5); if (!WB.anim) { WB.rot.rotation.z = z; if (p !== s.p2) { s.p2 = p; WB.flap = .5; sfx('tick'); } } return { pos: _rgA.copy(toWorld(d, [.5 - k * .35, 3.75, .55 - k * .15])), look: _rgB.copy(toWorld(d, [0, 3.72, -1.2])), fov: lerp(38, 28, k), dof: .6 }; } }; },
  slots() { const s = RG.rp, d = defOf('slots'); return { sec: 2.8, fn: k => { const r = s.reels[2], p = lerp(.6, 1, Math.min(1, k * 1.12)), b = p > .9 ? Math.sin((p - .9) / .1 * Math.PI) * .07 : 0; if (!SL.anim) r.p.rotation.x = r.a + (r.end - r.a) * (1 - Math.pow(1 - p, 2.6)) + b; if (p >= 1 && !s.hit2) { s.hit2 = 1; sfx('stopp'); } return { pos: _rgA.copy(toWorld(d, [-.75 + k * .4, 1.72, 1.15 - k * .1])), look: _rgB.copy(toWorld(d, [lerp(.35, .1, k), 1.59, .1])), fov: lerp(38, 32, k), dof: .5 }; } }; }
};
/* Großer Gewinn: Gegenschuss auf die eigene Figur, danach die Wiederholung */
function winFilm(game) {
  const d = defOf(game), z = { slots: 1.5, wheel: 1.75 }[game] || 2.0, H = heroAt(toWorld(d, [0, 0, z]), d.rotY + Math.PI, false); if (!H) return; const P = (x, y, zz) => toWorld(d, [x, y, zz]);
  const a = game === 'slots' ? [P(-.75, 2.05, .42), P(-.5, 1.95, .4)] : game === 'wheel' ? [P(1.1, 1.9, -.5), P(.7, 1.75, -.55)] : [P(-1.0, 1.68, -.95), P(-.62, 1.6, -.8)], L = [{ sec: .55, fn: k => { const E = solveShot(d, d.shot), s = shotFn ? shotFn() : E; return { ...s, shake: 0, port: 1, dof: 0 }; } }];
  L.push({ sec: 2.9, on: () => { H.g.visible = true; const [q, f0] = pick([['jubel', .3], ['jubel', 2.2], ['klatsch', .3]]); H.play(q, { fade: .05, from: f0, to: f0 + 3.1 }); H.setMood({ smile: 1, open: .28 }, 4); H.look = camera.position; sfx('whoosh'); }, fn: k => ({ pos: _rgA.lerpVectors(a[0], a[1], k), look: _rgB.copy(P(0, 1.45, z)), fov: 38, who: H }) });
  if (RG.rp && RG.rp.game === game && REPLAY[game]) { const r = REPLAY[game](); L.push({ ...r, on: () => { H.g.visible = false; RG.slow = .55; badge('Wiederholung'); sfx('whoosh'); } }); }
  film(L, { done: () => { H.g.visible = false; H.base('steh'); } });
}

/* ---------- Stichworte aus den Spielen ---------- */
const CUE = {
  bet(game, sum) {                                                              // Runde beginnt
    VO.q.length = 0; RG.rp = null; const own = state.balance + sum; if (sum >= 1000 && (state.balance < sum * .15 && own > 0)) host('a_bet2'); else if (sum >= 1000) host('a_bet1');
  },
  rtSpin() { const t = tables.roulette, P = v => toWorld(t.def, v); t.dealer.path([[P([-.3, 1.08, -1.12]), .26], [P([.32, 1.07, -1.05]), .26]], { hold: .05, down: .45 }); dsay('roulette', 'rt_spin'); },
  rtNmb() { dsay('roulette', 'rt_nmb'); const t = tables.roulette, y = 1.12; t.dealer.path([[toWorld(t.def, [-.3, y, -.95]), .3], [toWorld(t.def, [.5, y, -.95]), .4]], { arc: .02 }); },
  rtDrop(s) {                                                                   // Die Kugel verlässt den Rand: ganz nah heran
    if (activeGame !== 'roulette' || RG.cam) return; const t = tables.roulette, d = t.def, w = V3(.28, .2, -.4).multiplyScalar(.92), hit = toWorld(d, [w.x, TOP + w.y, -.72 + w.z]), c = toWorld(d, [0, TOP + .15, -.72]), E = { pos: cam.pos.clone(), look: cam.look.clone(), fov: cam.fov, ox: cam.ox, oy: cam.oy };
    film([{ sec: s + .9, fn: k => { const e = easeInOut(Math.min(1, k * 1.7)); return { pos: _rgA.lerpVectors(E.pos, toWorld(d, [-.34, 1.62, .12]), e), look: _rgB.lerpVectors(E.look, _snd.lerpVectors(c, hit, .7), e), fov: lerp(E.fov, 25, e), port: 1, ox: E.ox * (1 - e), oy: lerp(E.oy, innerHeight / 2 - (62 + innerHeight - safeRect().b) / 2, e), dof: e * .5, shake: e }; } }], { back: .5 });
  },
  rtLand(n) { dsay('roulette', 'rt_n' + n, { prio: 3 }); const c = rtCenter(RT_CELLS.find(c => c.key === 'straight:' + n)); swipe('roulette', c.x, Math.min(c.z, .3), false); },
  bjTurn(v, first) { if (v >= 5 && v <= 21) dsay('blackjack', 'bj_n' + v, { late: 900 }); if (first && Math.random() < .5) dsay('blackjack', 'bj_ask', { wait: true, late: 2200 }); },
  bjDone(dv, dbj, net, bust) { if (!bust) dsay('blackjack', dv > 21 ? 'bj_hb' : dbj ? 'bj_h21' : 'bj_h' + dv); dsay('blackjack', bust ? 'bj_bust' : net > 0 ? 'bj_win' : net < 0 ? 'bj_lose' : 'bj_push', { wait: true, late: 4200 }); swipe('blackjack', 0, .5, net < 0); },
  bacDone(pv, bv, out) { dsay('baccarat', 'bac_p' + pv); dsay('baccarat', 'bac_b' + bv, { wait: true, late: 4000 }); dsay('baccarat', { player: 'bac_p', banker: 'bac_b', tie: 'bac_t' }[out], { wait: true, late: 6000 }); },
  crThrow() {                                                                   // Die Kamera läuft neben den Würfeln her
    dsay('craps', 'cr_roll'); const d = defOf('craps'), a = CR.dice[0].position, b = CR.dice[1].position; if (RG.cam) return;
    film([{ sec: 1.5, fn: k => ({ pos: _rgA.copy(toWorld(d, [-1.35 + k * .5, 1.3 + k * .35, 1.0])), look: _rgB.copy(toWorld(d, [(a.x + b.x) / 2, TOP + .1, (a.z + b.z) / 2])), fov: lerp(40, 34, k), dof: .5 }) }], { back: .45 });
  },
  crDone(sum, ev) { dsay('craps', 'cr_' + sum, { prio: 3 }); if (ev) dsay('craps', ev, { wait: true, late: 4000 }); },
  pkBoard(n) { dsay('poker', { 3: 'pk_flop', 4: 'pk_turn', 5: 'pk_river' }[n], { prio: 3 }); },
  pkAct(p, kind) {
    if (p.human) { if ('cra'.includes(kind)) sfx(kind === 'c' ? 'chip' : 'chips'); if (kind === 'a') { host('a_bet2', { must: 1, prio: 1 }); pkStare(); } return; } seatDo('poker', p.name, { f: 'fold', k: 'check', c: 'call', r: 'raise', a: 'allin' }[kind]);
    if ('cra'.includes(kind)) sfx(kind === 'c' ? 'chip' : 'chips'); const loud = 'fra'.includes(kind); if (loud || !VO.cur) dsay('poker', 'pk_' + p.name[0].toLowerCase() + kind, { prio: kind === 'a' ? 3 : 2, late: 900 }); if (kind === 'a') { sfx('tension', { v: .45 }); pkStare(p.name); }
  },
  pkShow(w, best, many) { if (best) { dsay('poker', 'pk_h' + (best[0] === 8 && best[1] === 14 ? 9 : best[0]), { prio: 3 }); if (best[0] === 8 && best[1] === 14) RG.royal = 1; } dsay('poker', many ? 'pk_split' : w.human ? 'pk_you' : 'pk_' + w.name[0].toLowerCase() + 'w', { wait: true, late: 5000 }); const h = !w.human && tables.poker.seats[w.name]; if (h) { h.act(w.name === 'Boris' ? 'klatsch' : 'jubel', { to: 3, max: .8 }); h.setMood({ smile: 1, open: .2 }, 4); } },
  slPull() { sfx('lever'); }, slTease() { sfx('tension', { v: .5 }); const d = defOf('slots'); if (activeGame === 'slots' && !RG.cam) film([{ sec: 2.6, fn: k => { const E = solveShot(d, d.shot), e = easeInOut(Math.min(1, k * 1.5)); return { pos: _rgA.lerpVectors(E.pos, toWorld(d, [.3, 1.62, 1.75]), e), look: _rgB.lerpVectors(E.look, toWorld(d, [.3, 1.58, 0]), e), fov: E.fov, port: 1, ox: E.ox * (1 - e), oy: lerp(E.oy, innerHeight / 2 - (62 + innerHeight - safeRect().b) / 2, e), dof: 0, shake: e * 1.6 }; } }], { back: .5 }); },
  whSpin(free) { const t = tables.wheel, P = v => toWorld(t.def, v); t.dealer.path([[P([-1.35, 2.35, -1.05]), .3], [P([-1.3, 1.45, -.95]), .28]], { hold: .05, down: .5, arc: 0 }); dsay('wheel', free ? 'wh_free' : 'wh_spin'); },
  whLast(left) { if (activeGame !== 'wheel' || RG.cam) return; sfx('tension', { v: .4 }); const d = defOf('wheel'), E = { pos: cam.pos.clone(), look: cam.look.clone(), fov: cam.fov, ox: cam.ox, oy: cam.oy }; film([{ sec: left + .7, fn: k => { const e = easeInOut(Math.min(1, k * 1.3)); return { pos: _rgA.lerpVectors(E.pos, toWorld(d, [.25, 3.55, 1.0]), e), look: _rgB.lerpVectors(E.look, toWorld(d, [0, 3.6, -1.2]), e), fov: lerp(E.fov, 34, e), port: 1 + .25 * e, ox: E.ox * (1 - e), oy: lerp(E.oy, innerHeight / 2 - (62 + innerHeight - safeRect().b) / 2, e), dof: 0, shake: e }; } }], { back: .6 }); },
  whDone(m, free) { dsay('wheel', 'wh_' + m, { prio: 3 }); }
};
function cue(ev, ...a) { try { if (CUE[ev]) CUE[ev](...a); } catch (e) { console.error('Regie ' + ev, e); } }
/* Blickduell beim All-in */
function pkStare(name) { if (activeGame !== 'poker' || RG.cam) return; const h = tables.poker.seats[name || 'Boris'], f = face(h), d = h.g.getWorldDirection(new THREE.Vector3()); h.glance(camera.position, 3); film([{ sec: 1.7, fn: k => ({ pos: _rgA.copy(f).addScaledVector(d, 1.25 - k * .3).add(_snd.set(.12, .03, 0)), look: _rgB.copy(f), fov: 26, shake: 1.6 }) }], {}); }

/* Jede abgerechnete Runde: Klang, Tisch, Kommentar, Bilder */
function regieRound(game, bet, net, tags) {
  const big = net > 0 && (net >= bet * 8 || net >= 500) && net >= 20, mid = net > 0 && (net >= bet * 2 || net >= 100), here = activeGame === game && mode === 'game', was = r2(state.balance - net);
  RG.streak = net > 0 ? Math.max(1, RG.streak + 1) : net < 0 ? Math.min(-1, RG.streak - 1) : RG.streak;
  if (big) { sfx('jackpot'); sfx('cheer', { at: .3 }); sfx('claps', { at: 1.7 }); if (game === 'slots') sfx('rain', { at: .5 }); } else if (mid) { sfx('win'); sfx('clap', { at: .5 }); } else if (net > 0) sfx('cash'); else if (net < 0) { sfx('lose'); if (-net >= 500) sfx('ohh', { at: .35 }); } else sfx('click');
  if (!here) return; crewReact(big ? 'big' : net > 0 ? 'win' : 'lose');
  if (RG.royal && net > 0) host('a_rf', { must: 1 }); else if (tags.includes('x100')) host('a_x100', { must: 1 }); else if (tags.includes('plein')) { if (Math.random() < .4) dsay('roulette', 'rt_plein', { prio: 3, wait: true, late: 5000 }); else host('a_pf', { must: 1 }); } else if (big) host(['a_b1', 'a_b2', 'a_b3', 'a_b4', 'a_b5'], { must: 1 });
  else if (was < 0 && state.balance >= 0) host('a_even', { must: 1 }); else if (was >= 0 && state.balance < 0) host('a_debt', { must: 1 }); else if (was > -10000 && state.balance <= -10000) host('a_debt2', { must: 1 });
  else if (RG.streak === 3 || RG.streak === 5) host('a_ws' + RG.streak, { must: 1 }); else if (RG.streak === -3 || RG.streak === -5) host('a_ls' + -RG.streak, { must: 1 });
  else if (net <= -500) host('a_l2'); else if (Math.random() < .2) host(net > 0 ? ['a_w1', 'a_w2', 'a_w3', 'a_w4'] : net < 0 ? ['a_l1', 'a_l3', 'a_l4'] : []);
  RG.royal = 0; if (big && performance.now() - (RG.filmT || -1e9) > 12000) { RG.filmT = performance.now(); winFilm(game); }
}

/* ---------- jedes Bild ---------- */
function updateRegie(dt) {
  updateVoice(dt); updateAmbience(dt);
  const el = mode === 'game' ? '#dock' : mode === 'lobby' ? '#lobby' : mode === 'street' ? '#street' : mode === 'ward' && isPort() ? '#ward' : null, h = el && !(RG.cam && RG.cam.o.bars) ? $(el).offsetHeight : 0; if (h !== RG.dock) { RG.dock = h; document.documentElement.style.setProperty('--dock', h + 'px'); }
  // Roulette: Rollen, Ansage, Nahaufnahme
  const T = tables.roulette, s = T && T.wheelSpin, k = s ? s.t / s.dur : 0, on = mode === 'game' && activeGame === 'roulette'; loopFx('rollen', s && on && k < .57 ? .55 * (1 - k * .5) : 0, 1.15 - k * .6);
  if (s && on) { if (k > .34 && !s.nmb) { s.nmb = 1; cue('rtNmb'); } if (k > .55 && !s.close) { s.close = 1; cue('rtDrop', s.dur * (1 - k)); } if (k < .1) RG.rp = { ...s, game: 'roulette' }; }
  if (T && T.rotor && T.rotor.userData.demo) T.rotor.rotation.y += dt * 1.4;
  const A = SL.anim; loopFx('walzen', A && activeGame === 'slots' ? .5 * A.reels.filter(r => !r.hit).length / 3 : 0, 1);
  if (mode === 'game' && PK.table && activeGame === 'poker') for (const c of PK.table.uiGroup.children) if (c.isSprite) c.visible = !RG.cam;       // in Nahaufnahmen keine Schilder vor den Karten
  for (const [s, id] of NAMES) s.visible = mode === 'game' && activeGame === id && id !== 'poker' && !RG.cam;     // am Pokertisch stehen die Namen auf dem Filz
  const w = WB.anim; if (w && w.t / w.dur > .66 && !w.last) { w.last = 1; cue('whLast', w.dur - w.t); }
  if (mode === 'street' && (RG.stepT = (RG.stepT || 0) - dt) < 0) { let b = null, bd = 9; for (const p of ST.peds) if (p.reactT <= 0 && p.group.visible) { const d = p.group.position.distanceTo(cam.pos); if (d < bd) { bd = d; b = p; } } RG.stepT = b ? .74 / b.speed : .4; if (b) sfx('step', { pos: b.group.position, v: .6 }); }
  loopFx('sirene', mode === 'street' && ST.pol ? (ST.pol.phase === 0 ? .34 : .12) : 0);
}
/* Woher die fernen Geräusche kommen */
function hallNoise() { const s = Math.random() < .5 ? -1 : 1, p = V3(s * 17.4, 1.4, rnd(-10, 7)), g = pick(hall.guests).g.position; return [['stopp', p, 2.2], ['coin', p, 1.8], ['tick', p, 1.6], ['glas', V3(g.x, 1.2, g.z), 1.4], ['chips', V3(rnd(-9, 9), 1, rnd(-8, 2)), 1.6], ['clap', V3(rnd(-12, 12), 1.4, -9), .6]]; }
/* Passanten sagen genau das, was in der Sprechblase steht */
const PEDV = { tom: 1.04, victor: .92, marco: 1, kenji: 1.07, jean: .97, isaac: .9 }; let pedMap = null;
function pedSay(ped, text) {
  if (mode !== 'street' || !SND) return; if (!pedMap) { pedMap = {}; for (const k in SND.H.V) if (k[0] === 'x') pedMap[k[1] + SND.H.V[k][1]] = k; }
  const h = ped.person.userData.h, m = PEDV[h.name], id = pedMap[(m ? 'm' : 'f') + text]; if (id) say(id, { h, r: m || { nora: 1.06, ingrid: .92 }[h.name] || 1, prio: 1, late: 500, nocap: 1 });
}
