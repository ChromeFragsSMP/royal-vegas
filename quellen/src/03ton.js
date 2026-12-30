/* =====================================================================
   TON – Mischpult, Aufnahmen, Stimmen und Hausband
   ===================================================================== */
let actx = null, SND = null, ambMode = '';
const BUS = {}, DB = new Map(), LOOPS = {};
function audioCtx() {
  if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); mixer(); warmUp(); }
  if (actx.state !== 'running' && !document.hidden) actx.resume();
  return actx;
}
const live = () => !!(actx && SND && actx.state === 'running');
document.addEventListener('visibilitychange', () => { if (actx) document.hidden ? actx.suspend() : actx.resume(); });
function mixer() {
  const ac = actx, G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 12; lim.ratio.value = 7; lim.attack.value = .004; lim.release.value = .2; lim.connect(ac.destination);
  const n = Math.floor(ac.sampleRate * 1.5), ir = ac.createBuffer(2, n, ac.sampleRate);                         // Nachhall des Saals
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += (Math.random() * 2 - 1 - lp) * (.5 - .38 * k); d[i] = i < 420 ? 0 : lp * Math.pow(1 - k, 3.4); } }
  const cv = ac.createConvolver(); cv.buffer = ir; BUS.rev = G(.55, lim); cv.connect(BUS.rev);
  BUS.mu = G(0, lim); BUS.duck = G(1, BUS.mu); BUS.fx = G(1, lim); BUS.vo = G(1, lim); BUS.am = G(1, BUS.fx); BUS.fx.connect(G(.2, cv)); BUS.vo.connect(G(.15, cv)); applyVolume();
}
function applyVolume() {
  state.muted = state.fxVol < .01; if (!actx) return; const t = actx.currentTime;
  BUS.fx.gain.setTargetAtTime(state.fxVol, t, .05); BUS.vo.gain.setTargetAtTime(state.voVol * 1.2, t, .05); BUS.mu.gain.setTargetAtTime(state.muVol * 1.05, t, .1);
}
function loadSound() { try { SND = takeBlob('dSnd'); } catch (e) { SND = null; } }
/* Aufnahmen werden erst entpackt, wenn sie gebraucht werden */
function decode(name) { const a = SND && SND.H.T[name]; if (!a || !actx) return Promise.resolve(null); return new Promise((ok, no) => { const p = actx.decodeAudioData(SND.seg(a).slice().buffer, ok, no); if (p && p.catch) p.catch(no); }).then(b => { const d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .006) i++; let k = 1; if (/^[a-z]+\d$/.test(name)) { const w = Math.floor(b.sampleRate * .02); let mx = 0; for (let q = i; q + w < d.length; q += w) { let s = 0; for (let z = q; z < q + w; z++) s += d[z] * d[z]; mx = Math.max(mx, s / w); } k = clamp(.13 / Math.sqrt(mx || 1), .45, 2.6); } return { b, k, off: Math.max(0, i / b.sampleRate - .003), dur: b.duration - i / b.sampleRate }; }).catch(() => null); }
function clip(name) {
  let c = DB.get(name); if (c) { DB.delete(name); DB.set(name, c); return c; }
  c = decode(name); DB.set(name, c); if (DB.size > 120) for (const k of DB.keys()) if (!LOOPS[k]) { DB.delete(k); break; }
  return c;
}
async function warmUp() { for (const k of 'klick chip1 chip2 chip3 zieh1 zieh2 zieh3 zieh4 legen1 legen2 legen3 legen4 stapel1 stapel2 schieb1 schieb2 kloeppel stopp steg1 steg2 steg3 wurf1 wurf2 wurf3 kasse muenz1 wisch'.split(' ')) await clip(k); }
/* Lautstärke und Seite aus der Lage im Raum */
function spot(p) { const d = _snd.copy(p).sub(camera.position), l = d.length() || 1; return { g: 1 / (1 + l * l / 60), pan: clamp(d.dot(_snx.setFromMatrixColumn(camera.matrixWorld, 0)) / l, -1, 1) * .75 }; }
/* o: v Lautstärke, r Tempo, at Verzögerung in s, pos Ort, bus, done */
function play(name, o = {}) {
  const N = { stop(t = .06) { N.dead = true; if (N.s) try { N.g.gain.setTargetAtTime(0, actx.currentTime, t); N.s.stop(actx.currentTime + t * 5); } catch (e) { /* schon zu Ende */ } } }, bus = o.bus || BUS.fx;
  if (!live() || bus === BUS.fx && state.fxVol < .01) return N;
  const at = actx.currentTime + (o.at || 0), sp = o.pos ? spot(o.pos) : null;
  clip(name).then(c => {
    if (!c || N.dead || actx.currentTime > at + (o.late || .4)) return;          // zu spät wäre schlimmer als gar nicht
    const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = c.b; s.playbackRate.value = (o.r || 1) * (bus === BUS.fx ? RG.slow : 1); g.gain.value = (o.v === undefined ? 1 : o.v) * (sp ? sp.g : 1) * c.k; s.connect(g);
    let out = g; if (sp && actx.createStereoPanner) { out = actx.createStereoPanner(); out.pan.value = sp.pan; g.connect(out); }
    out.connect(bus); s.start(Math.max(at, actx.currentTime), c.off); N.s = s; N.g = g; N.c = c; N.t0 = Math.max(at, actx.currentTime); if (o.on) o.on(N); if (o.done) s.onended = o.done;
  });
  return N;
}
/* Dauergeräusche: jedes Bild mit der gewünschten Lautstärke aufrufen, 0 blendet aus */
function loopFx(name, v, r = 1) {
  let L = LOOPS[name]; const t = actx ? actx.currentTime : 0;
  if (v < .002 || !live()) { if (L && v < .002) { if (L.s) { L.g.gain.setTargetAtTime(0, t, .15); L.s.stop(t + 1); } delete LOOPS[name]; } return; }
  if (!L) { L = LOOPS[name] = {}; clip(name).then(c => { if (!c || LOOPS[name] !== L) return; const s = L.s = actx.createBufferSource(), g = L.g = actx.createGain(); s.buffer = c.b; s.loop = true; s.loopStart = c.off + .03; s.loopEnd = s.loopStart + SND.H.L[name]; g.gain.value = 0; s.connect(g); g.connect(BUS.am); s.start(0, s.loopStart + Math.random() * SND.H.L[name] * .9); }); }
  if (L.g && (Math.abs((L.v || 0) - v) > .004 || Math.abs((L.r || 1) - r) > .01)) { L.v = v; L.r = r; L.g.gain.setTargetAtTime(v, t, .08); L.s.playbackRate.setTargetAtTime(r, t, .08); }
}
/* Kurzbefehle für die Spiele */
const any = (n, k) => n + ri(1, k);
const FX = {
  chip: o => play(any('chip', 3), { v: .7, r: rnd(.95, 1.08), ...o }), chips: o => play(any('stapel', 4), { v: .7, r: rnd(.95, 1.05), ...o }), rake: o => play(any('klack', 4), { v: .5, ...o }),
  card: o => { play(any('zieh', 4), { v: .75, r: rnd(.95, 1.1), ...o }); play(any('legen', 4), { v: .5, r: rnd(.95, 1.08), at: .34, ...o }); }, flip: o => play(any('legen', 4), { v: .8, ...o }), deal: o => play(any('zieh', 4), { v: .7, ...o }), shuffle: o => play('mischen', { v: .6, ...o }), fan: o => play('faecher', { v: .6, ...o }),
  shake: o => play(any('schuettel', 3), { v: .8, ...o }), dice: o => play(any('wurf', 3), { v: .9, r: rnd(.95, 1.1), ...o }), steg: o => play(any('steg', 3), { v: .55, r: rnd(.92, 1.1), ...o }), tick: o => play('kloeppel', { v: .5, r: rnd(.94, 1.06), ...o }), stopp: o => play('stopp', { v: .75, r: rnd(.96, 1.04), ...o }), lever: o => play('hebel', { v: .9, r: .7, ...o }),
  click: o => play('klick', { v: .3, ...o }), coin: o => play(any('muenz', 2), { v: .8, ...o }), cash: o => play('kasse', { v: .6, ...o }), rain: o => play('regenmuenz', { v: .8, ...o }), glas: o => play('glas', { v: .4, ...o }),
  win: o => play('m_e_win', { v: .7, ...o }), jackpot: o => play('m_e_big', { v: 1, ...o }), level: o => play('m_e_level', { v: .9, ...o }), trophy: o => play('m_e_troph', { v: .85, ...o }), sad: o => play('m_e_lose', { v: .75, ...o }), turn: o => play('m_e_turn', { v: 1.1, ...o }), tension: o => play('m_e_spann', { v: .6, ...o }),
  door: o => play((o || {}).zu ? 'tuerzu' : 'tuerauf', { v: .7, ...o }), step: o => play(any('schritt', 6), { v: .5, r: rnd(.92, 1.08), ...o }), cloth: o => play(any('stoff', 2), { v: .8, ...o }), grab: o => play('greif', { v: .7, ...o }), bottle: o => play('glas', { v: .6, r: .72, ...o }),
  lose: o => play(any('schieb', 2), { v: .8, ...o }), whoosh: o => play('wisch', { v: .4, ...o }), boom: o => play('wumm', { v: .7, ...o }), heart: o => play('herz', { v: .9, ...o }), clap: o => play('applaus1', { v: .6, ...o }), claps: o => play('applaus2', { v: .7, ...o }), cheer: o => play('jubel', { v: .75, ...o }), ohh: o => play('ohh', { v: .6, ...o }), wow: o => play('staun', { v: .6, ...o })
};
function sfx(type, o) { try { return (FX[type] || FX.click)(o || {}); } catch (e) { return null; } }

/* ---------- Stimmen: eine nach der anderen, mit Untertitel und Lippen ---------- */
const VO = { cur: null, q: [], last: {} };
/* o: h Figur, name, prio, late Gültigkeit in ms, r Tempo, wait nicht unterbrechen */
function say(id, o = {}) {
  const v = SND && SND.H.V[id]; if (!v) return;
  const j = { id, text: v[1], prio: 0, r: 1, name: '', ...o, until: performance.now() + (o.late || 2600) };
  if (VO.cur) { if (j.prio <= VO.cur.prio || j.wait) { VO.q = VO.q.filter(x => x.prio >= j.prio || x.keep).slice(-2); VO.q.push(j); return; } hush(); }
  speak(j);
}
function speak(j) {
  VO.cur = j; j.est = .5 + j.text.length * .062; j.t = 0; caption(j);
  if (live() && state.voVol > .01) { j.wait0 = 1.2; j.node = play('v_' + j.id, { bus: BUS.vo, r: j.r, late: 3, v: j.v || 1, on: n => { j.est = n.c.dur / j.r; j.wait0 = 0; j.env = lipEnv(n.c); if (j.h) j.h.say(j.est); } }); BUS.duck.gain.setTargetAtTime(.5, actx.currentTime, .12); } else if (j.h) j.h.say(j.est - .3);
}
function hush() { const j = VO.cur; if (!j) return; VO.cur = null; if (j.node) j.node.stop(); if (j.h) { j.h.amp = undefined; j.h.talk = 0; } caption(null); if (actx) BUS.duck.gain.setTargetAtTime(1, actx.currentTime, .4); }
function quiet() { VO.q.length = 0; hush(); }
function lipEnv(c) { if (c.env) return c.env; const d = c.b.getChannelData(0), n = Math.floor(c.b.sampleRate / 40), E = []; let mx = .02; for (let i = Math.floor(c.off * c.b.sampleRate); i < d.length; i += n) { let s = 0; for (let k = i; k < i + n && k < d.length; k += 3) s += d[k] * d[k]; const r = Math.sqrt(s / n * 3); E.push(r); if (r > mx) mx = r; } return c.env = E.map(r => Math.min(1, Math.pow(r / mx, .7) * 1.05)); }
function updateVoice(dt) {
  const j = VO.cur; if (j) {
    if (j.wait0 > 0) j.wait0 -= dt; else j.t += dt;
    if (j.env && j.h && j.node.s) { const e = j.env[Math.floor((actx.currentTime - j.node.t0) * j.r * 40)]; j.h.amp = e || 0; }
    if (j.t > j.est + .12) { hush(); if (j.done) j.done(); }
  }
  if (!VO.cur && VO.q.length) { const n = performance.now(); let j; do j = VO.q.shift(); while (j && j.until < n); if (j) speak(j); }
}
function caption(j) { const c = $('#cap'); if (!j || j.nocap || !state.cap || mode === 'start' && !j.intro) { c.classList.remove('on'); return; } c.innerHTML = (j.name ? `<b>${esc(j.name)}</b>` : '') + esc(j.text); c.classList.add('on'); }

/* ---------- Hausband: vier Stücke, nahtlos geschleift und überblendet ---------- */
const TRACKS = { abend: 'Abendgarderobe', samt: 'Samt und Seide', rot: 'Alles auf Rot', regen: 'Regen in der Gasse' };
const BAND = { cur: null, n: 0, busy: false };
function bandPool() { return mode === 'street' ? ['regen'] : TOUR_ON() ? ['rot'] : mode !== 'game' ? ['abend', 'samt'] : { slots: ['rot', 'abend'], craps: ['rot', 'samt'], wheel: ['abend', 'rot'] }[activeGame] || ['samt', 'abend']; }
function bandPass(c, name, t, fade) {                                             // ein Durchlauf; das nächste Stück setzt genau am Schleifenpunkt an
  const s = actx.createBufferSource(), g = actx.createGain(), L = SND.H.M[name]; s.buffer = c.b; s.connect(g); g.connect(BUS.duck); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); s.start(t, .06); s.stop(t + L + .3); return { s, g, end: t + L };
}
async function bandTick() {
  if (!live() || BAND.busy || document.hidden) return; const now = actx.currentTime, P = bandPool(), B = BAND.cur;
  if (state.muVol < .01) { if (B) { B.p.g.gain.setTargetAtTime(0, now, .2); B.p.s.stop(now + 1); BAND.cur = null; } return; }
  if (B && P.includes(B.name) && B.p.end - now > .5) return;
  const swap = !B || !P.includes(B.name), name = swap ? P[0] : B.n >= 2 && P.length > 1 ? P[(P.indexOf(B.name) + 1) % P.length] : B.name;
  BAND.busy = true; const c = B && B.name === name ? B.c : await decode('m_' + name); BAND.busy = false; if (!c || !live()) return;
  const t = actx.currentTime, seam = B && !swap && B.p.end > t + .02, at = seam ? B.p.end : t + .05; if (B) { B.p.g.gain.cancelScheduledValues(t); B.p.g.gain.setValueAtTime(B.p.g.gain.value, t); if (seam) { B.p.g.gain.setValueAtTime(1, at); B.p.g.gain.linearRampToValueAtTime(0, at + .07); } else { B.p.g.gain.linearRampToValueAtTime(0, t + 1.6); B.p.s.stop(t + 1.8); } }
  BAND.cur = { name, c, n: B && B.name === name ? B.n + 1 : 1, p: bandPass(c, name, at, seam && B.name === name ? .07 : swap && B ? 1.6 : .4) };
  if ((!B || B.name !== name) && mode !== 'start') setTimeout(() => songTitle(name), 1200);
}
setInterval(() => { bandTick().catch(() => { BAND.busy = false; }); }, 220);
/* Hintergrund: Stimmengewirr, ferne Automaten, Regen */
let hallT = 4;
function updateAmbience(dt) {
  const st = mode === 'street'; loopFx('raunen', st ? 0 : mode === 'start' ? .3 : .42); loopFx('regen_', st ? .75 : 0);
  if (!st && live() && (hallT -= dt) < 0) { hallT = rnd(2.5, 7); const p = pick([...hallNoise()]); sfx(p[0], { pos: p[1], v: p[2], r: rnd(.9, 1.1) }); }
}
