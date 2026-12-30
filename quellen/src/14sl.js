/* =====================================================================
   LUCKY 7 – Automat mit drei Walzen, Hebel und festen Gewinnfaktoren: Einsatz mal Faktor
   ===================================================================== */
const SLOT_SYMS = ['7', 'gem', 'bell', 'star', 'cherry', 'lemon'];
const SLOT_W = [2, 3, 5, 6, 6, 9];                       // ergibt rund 96 % Auszahlung
const SLOT_PAY3 = { '7': 100, gem: 20, bell: 12, star: 8, cherry: 6, lemon: 5 };
const SLOT_NAME = { '7': 'Sieben', gem: 'Diamant', bell: 'Glocke', star: 'Stern', cherry: 'Kirsche', lemon: 'Zitrone' };
const SL_STEPS = [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000], SL_REST = -.2, SL_DOWN = -1.15;
/* Symbole selbst gezeichnet, damit sie auf jedem Gerät gleich aussehen */
function drawSym(g, s, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r, r); g.lineJoin = g.lineCap = 'round';
  const P = (f, st, lw, fn) => { g.beginPath(); fn(); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(); } };
  if (s === '7') { const p = () => { g.moveTo(-.72, -.9); g.lineTo(.78, -.9); g.lineTo(.78, -.52); g.quadraticCurveTo(.1, .1, .02, .92); g.lineTo(-.5, .92); g.quadraticCurveTo(-.4, .1, .2, -.4); g.lineTo(-.42, -.4); g.lineTo(-.42, -.2); g.lineTo(-.72, -.2); g.closePath(); }; P('#7a0e20', '#7a0e20', .22, p); P('#d81f3a', '#ffd98a', .07, p); }
  else if (s === 'gem') { P('#1aa7b8', '#0b5661', .08, () => { g.moveTo(-.55, -.62); g.lineTo(.55, -.62); g.lineTo(.95, -.15); g.lineTo(0, .88); g.lineTo(-.95, -.15); g.closePath(); }); P('#8fe9ee', null, 0, () => { g.moveTo(-.55, -.62); g.lineTo(-.3, -.15); g.lineTo(-.95, -.15); }); P('#d6fbfb', null, 0, () => { g.moveTo(-.3, -.15); g.lineTo(0, -.62); g.lineTo(.3, -.15); }); P('#4fcbd4', null, 0, () => { g.moveTo(-.3, -.15); g.lineTo(.3, -.15); g.lineTo(0, .88); }); }
  else if (s === 'bell') { P('#8a5a12', null, 0, () => g.arc(0, .72, .2, 0, 7)); P('#f0b533', '#8a5a12', .08, () => { g.moveTo(-.85, .6); g.quadraticCurveTo(-.55, .35, -.55, -.15); g.quadraticCurveTo(-.5, -.8, 0, -.85); g.quadraticCurveTo(.5, -.8, .55, -.15); g.quadraticCurveTo(.55, .35, .85, .6); g.closePath(); }); P(null, '#fff0b8', .1, () => { g.moveTo(-.3, .25); g.quadraticCurveTo(-.32, -.4, -.08, -.6); }); }
  else if (s === 'star') { P('#ff9a2e', '#a4480c', .08, () => { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? .42 : .98; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }); P('#ffd27a', null, 0, () => { g.moveTo(0, -.8); g.lineTo(-.2, -.28); g.lineTo(-.72, -.24); g.lineTo(0, 0); }); }
  else if (s === 'cherry') { P(null, '#3c7a2a', .1, () => { g.moveTo(-.4, .3); g.quadraticCurveTo(-.2, -.4, .3, -.85); g.moveTo(.45, .35); g.quadraticCurveTo(.45, -.3, .3, -.85); }); P('#4f9a36', null, 0, () => { g.moveTo(.3, -.85); g.quadraticCurveTo(.75, -1, .95, -.55); g.quadraticCurveTo(.5, -.45, .3, -.85); }); for (const [cx, cy] of [[-.42, .45], [.45, .5]]) { P('#c4122d', '#6d0717', .07, () => g.arc(cx, cy, .42, 0, 7)); P('#ff9da6', null, 0, () => g.arc(cx - .14, cy - .15, .1, 0, 7)); } }
  else { P('#f7d632', '#a97a0c', .08, () => { g.moveTo(-.98, .1); g.quadraticCurveTo(-.6, -.7, .1, -.66); g.quadraticCurveTo(.68, -.6, .98, -.12); g.quadraticCurveTo(.7, .68, -.05, .68); g.quadraticCurveTo(-.65, .65, -.98, .1); }); P(null, '#fff5ae', .1, () => { g.moveTo(-.5, -.12); g.quadraticCurveTo(-.2, -.42, .2, -.42); }); }
  g.restore();
}
function slStrip() {
  const T = 400, H = 424;
  return makeTex(T * 6, H, g => {
    for (let k = 0; k < 6; k++) { g.fillStyle = '#fbf2dc'; g.fillRect(k * T, 0, T, H); g.fillStyle = '#dcc79c'; g.fillRect(k * T, 0, 4, H); g.save(); g.translate(k * T + T / 2, H / 2); g.rotate(Math.PI / 2); drawSym(g, SLOT_SYMS[k], 0, 0, 142); g.restore(); }
    const e = g.createLinearGradient(0, 0, 0, H); e.addColorStop(0, 'rgba(60,20,10,.35)'); e.addColorStop(.12, 'rgba(60,20,10,0)'); e.addColorStop(.88, 'rgba(60,20,10,0)'); e.addColorStop(1, 'rgba(60,20,10,.35)'); g.fillStyle = e; g.fillRect(0, 0, T * 6, H);
  });
}
function slPick() { let r = Math.random() * SLOT_W.reduce((a, b) => a + b, 0); for (let i = 0; i < 6; i++) { r -= SLOT_W[i]; if (r <= 0) return SLOT_SYMS[i]; } return 'lemon'; }
/* Faktor für das Ergebnis, Gewinn ist immer Einsatz mal Faktor */
function slMul([a, b, c]) {
  if (a === b && b === c) return SLOT_PAY3[a];
  const n = s => (a === s) + (b === s) + (c === s);
  return n('7') === 2 ? 3 : n('gem') === 2 || n('cherry') === 2 ? 2 : n('cherry') === 1 ? 1 : 0;
}
const SL = { bet: 10, busy: false, auto: 0, reels: ['cherry', '7', 'bell'], last: null, leverT: 0, anim: null, pivots: [] };
const slAngle = s => (SLOT_SYMS.indexOf(s) + .5) * Math.PI / 3;
GAMES.slots = {
  build(t) {
    const g = t.group, add = (ge, m, x, y, z) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); g.add(o); return o; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    const red = new THREE.MeshStandardMaterial({ color: 0xa3152a, roughness: .16 }), cream = new THREE.MeshStandardMaterial({ color: 0xf3e4c4, roughness: .25 }), dark = new THREE.MeshStandardMaterial({ color: 0x1a0a0c, roughness: .5 }); SL.table = t;
    // Gehäuse mit runden Schultern, als Profil extrudiert
    const sh = new THREE.Shape(); sh.moveTo(-.88, .1); sh.lineTo(-.88, 2.2); sh.quadraticCurveTo(-.88, 2.98, 0, 2.98); sh.quadraticCurveTo(.88, 2.98, .88, 2.2); sh.lineTo(.88, .1); sh.closePath();
    const win = new THREE.Path(); win.moveTo(-.68, 1.26); win.lineTo(.68, 1.26); win.lineTo(.68, 1.92); win.lineTo(-.68, 1.92); win.closePath(); sh.holes.push(win);
    const body = add(new THREE.ExtrudeGeometry(sh, { depth: .74, bevelEnabled: true, bevelSize: .04, bevelThickness: .05, bevelSegments: 4, curveSegments: 24 }), red, 0, 0, -.55); body.castShadow = true; body.receiveShadow = true;
    add(box(1.95, .14, .98), goldMat, 0, .07, -.18); add(box(1.4, .7, .3), dark, 0, 1.59, -.42);
    const arch = k => { const p = [new THREE.Vector3(-.88 * k, .5, 0), new THREE.Vector3(-.88 * k, 1.4, 0), new THREE.Vector3(-.88 * k, 2.2, 0)]; for (let i = 1; i < 12; i++) { const u = i / 12, q = u < .5 ? [-.88 * (1 - u * 2) ** 2 + 2 * (1 - u * 2) * u * 2 * -.88, 2.2 * (1 - u * 2) ** 2 + 2 * (1 - u * 2) * u * 2 * 2.98 + 2.98 * (u * 2) ** 2] : null; if (q) p.push(new THREE.Vector3(q[0] * k, q[1] - (1 - k) * 1.2, 0)); } const m = p.slice(); m.push(new THREE.Vector3(0, 2.98 - (1 - k) * 1.2, 0)); for (const v of p.reverse()) m.push(new THREE.Vector3(-v.x, v.y, 0)); return new THREE.CatmullRomCurve3(m); };
    const tube = add(new THREE.TubeGeometry(arch(.97), 90, .035, 8), goldMat, 0, 0, .25); tube.castShadow = true;
    const cv = arch(.87); bulbs(g, cv.getSpacedPoints(38).map(p => [p.x, p.y, .27]), .62);
    // Drei Walzen
    const R = .36, side = new THREE.MeshStandardMaterial({ map: slStrip(), roughness: .5, emissive: 0xffffff, emissiveIntensity: .1 }); side.emissiveMap = side.map;
    const dg = new THREE.CylinderGeometry(R, R, .42, 48, 1, true);
    SL.pivots = [-.45, 0, .45].map(x => { const p = new THREE.Group(); p.position.set(x, 1.59, -.13); const d = new THREE.Mesh(dg, side); d.rotation.z = Math.PI / 2; p.add(d); g.add(p); return p; });
    for (const x of [-.225, .225]) add(box(.03, .66, .1), goldMat, x, 1.59, .2);
    for (const y of [1.24, 1.94]) add(box(1.44, .05, .1), goldMat, 0, y, .24); for (const x of [-.7, .7]) add(box(.05, .75, .1), goldMat, x, 1.59, .24);
    SL.line = add(box(1.36, .014, .01), glowMat(0xff4a3a, 1.8), 0, 1.59, .255);
    // Faktor-Anzeige oben, Gewinntafel unten
    SL.jc = document.createElement('canvas'); SL.jc.width = 768; SL.jc.height = 288; SL.jt = new THREE.CanvasTexture(SL.jc); SL.jt.encoding = THREE.sRGBEncoding;
    const jm = new THREE.MeshBasicMaterial({ map: SL.jt }); jm.color.setScalar(1.35); add(new THREE.PlaneGeometry(1.12, .42), jm, 0, 2.38, .247); slSign('bis × 100');
    const pt = makeTex(1024, 512, (c, w, h) => {
      c.fillStyle = '#f8eedb'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b3182f'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28); c.textBaseline = 'middle'; c.fillStyle = '#2a1210';
      const row = (syms, txt, x, y) => { syms.forEach((s, i) => drawSym(c, s, x + i * 62, y, 27)); c.font = `700 52px ${F_SIGN}`; c.textAlign = 'right'; c.fillStyle = '#2a1210'; c.fillText(txt, x + 412, y + 4); };
      const L = 74, M = 570; row(['7', '7', '7'], '× 100', L, 80); [['gem', 20], ['bell', 12], ['star', 8]].forEach(([s, p], i) => row([s, s, s], '× ' + p, L, 168 + i * 88));
      row(['cherry', 'cherry', 'cherry'], '× 6', M, 80); row(['lemon', 'lemon', 'lemon'], '× 5', M, 168); row(['7', '7'], '× 3', M, 256); row(['cherry', 'cherry'], '× 2', M, 344); row(['gem', 'gem'], '× 2', L, 432); row(['cherry'], '× 1', M, 432);
    });
    add(new THREE.PlaneGeometry(1.44, .66), new THREE.MeshStandardMaterial({ map: pt, roughness: .3, emissive: 0xffffff, emissiveMap: pt, emissiveIntensity: .05 }), 0, .66, .247);
    add(box(1.3, .06, .3), goldMat, 0, 1.08, .36).castShadow = true; add(box(1.18, .05, .2), dark, 0, 1.1, .37);
    // Hebel
    const lv = new THREE.Group(); lv.position.set(.98, 1.3, -.1); lv.rotation.z = SL_REST; g.add(lv); SL.lever = lv;
    const L2 = (ge, m, y) => { const o = new THREE.Mesh(ge, m); o.position.y = y; o.castShadow = true; lv.add(o); return o; };
    L2(new THREE.CylinderGeometry(.1, .1, .2, 20), goldMat, 0).rotation.z = Math.PI / 2; L2(new THREE.CylinderGeometry(.028, .036, .78, 12), goldMat, .4); L2(new THREE.SphereGeometry(.115, 24, 18), red, .82); L2(new THREE.SphereGeometry(.3, 8, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), .66).castShadow = false;
    SL.reels.forEach((s, i) => { SL.pivots[i].rotation.x = slAngle(s); });
  },
  enter() { SL.last = SL.busy ? SL.last : null; slRender(); },
  leave() { SL.auto = 0; }
};
function slSign(txt) {
  if (!SL.jc) return; const g = SL.jc.getContext('2d'); g.fillStyle = '#1c0508'; g.fillRect(0, 0, 768, 288); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffb14a'; g.font = `400 84px ${F_SHOW}`; g.fillText('Lucky 7', 384, 78); g.fillStyle = '#ff5a40'; g.font = `700 146px ${F_SIGN}`; g.fillText(txt, 384, 198, 730); SL.jt.needsUpdate = true;
}
function slSpin() {
  if (SL.busy) return;
  if (funds() < 5) { SL.auto = 0; toast('Der Automat nimmt erst ab 5 €.', 'loss'); sfx('lose'); slRender(); return; }
  slFit(); takeMoney(SL.bet); slSign('bis × 100');
  cue('bet', 'slots', SL.bet); SL.busy = true; SL.last = null; SL.leverT = .001; SL.stake = SL.bet;
  const res = [slPick(), slPick(), slPick()], now = performance.now(), T = 2 * Math.PI, tease = res[0] === res[1] && ['7', 'gem', 'bell'].includes(res[0]);
  SL.anim = { res, reels: res.map((s, i) => { const p = SL.pivots[i], a = p.rotation.x % T, w = slAngle(s), dur = [1300, 1800, tease ? 3600 : 2300][i]; return { p, a, end: w + Math.ceil((a + (4 + i * 2) * T - w) / T) * T, t0: now + i * 90, dur }; }) };
  RG.rp = { reels: SL.anim.reels.map(r => ({ ...r })), game: 'slots' }; cue('slPull'); slRender(); const run = SL.anim; if (tease) setTimeout(() => { if (SL.anim === run) cue('slTease'); }, 1850); setTimeout(() => { if (SL.anim === run) slFinish(); }, tease ? 4300 : 3000);
}
function slFinish() {
  const a = SL.anim; if (!a) return; SL.anim = null; for (const r of a.reels) r.p.rotation.x = r.end;
  const res = SL.reels = a.res, bet = SL.stake; const mul = slMul(res), win = r2(bet * mul); const tags = []; if (res[0] === res[1] && res[1] === res[2]) tags.push('three'); if (mul >= 100) tags.push('x100');
  if (res.every(s => s === '7')) SL.auto = 0;
  if (win) addMoney(win); slSign('× ' + mul); SL.last = { res, mul, win, bet, net: r2(win - bet) }; SL.busy = false; SL.leverT = .001;
  roundDone('slots', bet, win, tags); slRender();
  if (activeGame !== 'slots') { toast(`Automat: ${sgn(win - bet)}`, win > bet ? 'win' : 'loss'); return; }
  if (SL.auto > 0 && --SL.auto > 0 && funds() >= SL.bet) setTimeout(() => { if (activeGame === 'slots' && SL.auto > 0) slSpin(); }, win ? 1300 : 550); else { SL.auto = 0; slRender(); brokeSoon('slots'); }
}
function slUpdate(dt) {
  if (SL.anim) { let done = true; const n = performance.now(); for (const r of SL.anim.reels) { const p = clamp((n - r.t0) / r.dur, 0, 1), b = p > .9 ? Math.sin((p - .9) / .1 * Math.PI) * .07 : 0; r.p.rotation.x = r.a + (r.end - r.a) * (1 - Math.pow(1 - p, 2.6)) + b; if (p < 1) done = false; else if (!r.hit) { r.hit = 1; if (activeGame === 'slots') sfx('stopp'); } } if (done) slFinish(); }
  if (SL.lever && SL.leverT > 0) { SL.leverT += dt; const k = clamp(SL.leverT / (SL.busy ? .28 : .5), 0, 1); SL.lever.rotation.x = 0; const down = SL.busy ? easeOut(k) : 1 - easeInOut(k); SL.lever.rotation.z = SL_REST; SL.lever.rotation.x = down * 1.25; if (!SL.busy && k >= 1) SL.leverT = 0; }
  if (SL.line) SL.line.material.color.setRGB(1.6 + (SL.last && SL.last.win ? Math.sin(performance.now() / 90) * 1.4 : 0), .1, .06);
}
function slFit() { const b = funds(); if (SL.bet > b) SL.bet = b < 5 ? 5 : SL_STEPS.filter(v => v <= b).pop(); }
function slStep(d) { slFit(); const b = funds(); SL.bet = d > 0 ? (SL_STEPS.find(v => v > SL.bet && v <= b) || SL.bet) : (SL_STEPS.filter(v => v < SL.bet).pop() || 5); sfx('chip'); slRender(); }
function slRender() {
  if (!tables.slots || activeGame !== 'slots') return;
  uiReset(); uiAdd(SL.lever, () => slSpin()); if (!SL.busy) slFit();
  const l = SL.last, b = SL.busy, poor = funds() < 5;
  dock({
    title: b ? 'Die Walzen laufen' : l ? (l.mul > 1 ? `× ${l.mul}: ${fmt(l.win)}` : l.mul ? '× 1: Einsatz zurück' : 'Leider nichts') : `Einsatz ${fmt(SL.bet)}`,
    sub: b ? `Einsatz ${fmt(SL.stake)}${SL.auto ? `, noch ${SL.auto} Drehungen` : ''}` : l ? `${l.res.map(s => SLOT_NAME[s]).join(', ')}` : 'Gewinn ist Einsatz mal Faktor, bis × 100', tone: !b && l ? (l.net > 0 ? 'win' : l.net < 0 ? 'loss' : '') : '',
    btns: [{ t: '−', off: b || SL.bet <= 5, on: () => slStep(-1) }, { t: '+', off: b || !SL_STEPS.some(v => v > SL.bet && v <= funds()), on: () => slStep(1) }, { t: 'Alles', off: b || state.balance < 5 || SL.bet === r2(state.balance), on: () => { SL.bet = r2(state.balance); sfx('chip'); slRender(); } },
      { t: SL.auto ? 'Stopp' : 'Auto', s: SL.auto ? '' : '10-mal', off: poor || b && !SL.auto, on: () => { if (SL.auto) { SL.auto = 0; slRender(); } else { SL.auto = 10; slSpin(); } } }, { t: 'Ziehen', s: fmt(SL.bet), main: 1, off: b || poor, on: slSpin }]
  });
}
