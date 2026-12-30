/* =====================================================================
   GLÜCKSRAD – 54 Felder, ein Zeiger; einmal täglich gratis
   ===================================================================== */
/* Felder: n = Anzahl auf dem Rad, m = Faktor. Gewinn ist Einsatz mal Faktor, im Schnitt kommen rund 96 % zurück */
const WB_SYMS = [{ m: 0, n: 31, col: '#17353a', ink: '#8fb0ad' }, { m: 1, n: 10, col: '#dfcda6', ink: '#2a1210' }, { m: 2, n: 8, col: '#c2203a', ink: '#fff3d8' }, { m: 3, n: 2, col: '#1b7a50', ink: '#fff3d8' }, { m: 5, n: 2, col: '#6c2a86', ink: '#ffe3a0' }, { m: 10, n: 1, col: '#dda94a', ink: '#2a1210' }];
for (const s of WB_SYMS) s.t = '×\u2009' + s.m;
const WB_N = 54, WB_STEP = 2 * Math.PI / WB_N, WB_FREE = 50, WB_CONSOLE = 10;
const WB_SEQ = (() => {                                                         // Gewinne gleichmäßig zwischen den Nieten verteilen
  const wins = [5], put = [0, 0, 0, 0, 0, 1], W = WB_N - WB_SYMS[0].n;
  while (wins.length < W) { let b = 1, bd = -1e9; for (let s = 1; s < 5; s++) { if (put[s] >= WB_SYMS[s].n) continue; const d = WB_SYMS[s].n * (wins.length + .5) / W - put[s] - (wins[wins.length - 1] === s ? .4 : 0); if (d > bd) { bd = d; b = s; } } put[b]++; wins.push(b); }
  const q = []; let k = 0; for (let i = 0; i < WB_N; i++) q.push(Math.floor(i * W / WB_N) >= k && k < W ? wins[k++] : 0); return q;
})();
const WB = { bet: 10, chip: 10, spinning: false, anim: null, last: null, history: [], flap: 0 };
const WB_LEG = i => -1.15 + i * .46;                                          // Lage der Faktoren auf dem Filz
GAMES.wheel = {
  build(t) {
    const g = t.group, W = new THREE.Group(); W.position.set(0, 2.55, -1.35); g.add(W);
    const map = makeTex(FELTW, FELTW, (c, w) => {
      const m = w / 2, K = w / 2048; c.translate(m, m);
      WB_SEQ.forEach((s, i) => { const a = i * WB_STEP - Math.PI / 2, S = WB_SYMS[s]; c.fillStyle = S.col; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, m, a - WB_STEP / 2, a + WB_STEP / 2); c.fill(); c.strokeStyle = '#e2b45c'; c.lineWidth = 5 * K; c.stroke(); c.save(); c.rotate(i * WB_STEP); c.fillStyle = S.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(0, -790 * K); c.rotate(-Math.PI / 2); c.font = `700 ${(S.m > 1 ? 122 : 100) * K}px ${F_SIGN}`; c.fillText(S.t, 0, 4 * K); c.restore(); });
      c.fillStyle = '#5d0f1c'; c.beginPath(); c.arc(0, 0, 590 * K, 0, 7); c.fill(); c.strokeStyle = '#e2b45c'; c.lineWidth = 14 * K; c.stroke();
      for (let i = 0; i < 27; i++) { c.save(); c.rotate(i / 27 * 6.2832); c.fillStyle = i % 2 ? '#7c1526' : '#dda94a'; c.beginPath(); c.moveTo(0, -200 * K); c.lineTo(34 * K, -560 * K); c.lineTo(-34 * K, -560 * K); c.fill(); c.restore(); }
      c.fillStyle = '#0a2a2f'; c.beginPath(); c.arc(0, 0, 300 * K, 0, 7); c.fill(); c.stroke();
    });
    const R = 1.32, rot = new THREE.Group(); W.add(rot); WB.rot = rot; WB.W = W;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 108), new THREE.MeshStandardMaterial({ map, roughness: .3, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .1 })); disc.position.z = .06; disc.receiveShadow = true; rot.add(disc);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .05, 12, 108), goldMat); rim.position.z = .04; rim.castShadow = true; rot.add(rim);
    const peg = new THREE.CylinderGeometry(.014, .014, .12, 8); peg.rotateX(Math.PI / 2); inst(rot, peg, goldMat, [...Array(WB_N).keys()], (o, i) => { const a = (i + .5) * WB_STEP; o.position.set(Math.sin(a) * (R - .045), Math.cos(a) * (R - .045), .12); });
    const hub = new THREE.Mesh(new THREE.SphereGeometry(.16, 28, 18), goldMat); hub.position.z = .08; hub.scale.z = .6; rot.add(hub);
    const back = new THREE.Mesh(new THREE.TorusGeometry(R + .2, .13, 14, 100), lacquer); back.castShadow = true; W.add(back); const back2 = new THREE.Mesh(new THREE.TorusGeometry(R + .34, .03, 8, 100), goldMat); W.add(back2);
    bulbs(W, [...Array(48).keys()].map(i => { const a = i / 48 * 6.2832; return [Math.sin(a) * (R + .2), Math.cos(a) * (R + .2), .15]; }), .85);
    const fl = new THREE.Group(); fl.position.set(0, R + .16, .16); W.add(fl); WB.flapper = fl; const fs = new THREE.Shape(); fs.moveTo(-.09, .06); fs.lineTo(.09, .06); fs.lineTo(.02, -.27); fs.lineTo(-.02, -.27); fs.closePath(); const fm = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: .03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xf8eedb, roughness: .4 })); fm.castShadow = true; fl.add(fm);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.22, 2.7, .26), lacquer); p.position.set(s * .95, 1.0, -1.55); p.rotation.z = s * .28; p.castShadow = true; g.add(p); }
    t.dealer = place(g, CREW.wheel, -2.25, 0, -.95, .45).userData.h;
  },
  enter() { WB.last = WB.spinning ? WB.last : null; wbRender(); },
  leave() { /* der Einsatz wird erst beim Drehen abgebucht */ }
};
async function wbSpin(free) {
  if (WB.spinning || (free ? state.lastFree === today() : WB.bet < 1 || !takeMoney(WB.bet))) return;
  const bet = free ? 0 : WB.bet, i = rtRandomInt(WB_N), T = 2 * Math.PI; WB.spinning = true; WB.last = null; cue('bet', 'wheel', bet); cue('whSpin', free); if (free) { state.lastFree = today(); save(); lobbyPills(); }
  const a = WB.rot.rotation.z, want = i * WB_STEP + rnd(-.36, .36) * WB_STEP; WB.anim = { t: 0, dur: 6.4, a, b: want + Math.ceil((a + 5 * T - want) / T) * T, peg: Math.floor(a / WB_STEP + .5) }; RG.rp = { a: WB.anim.a, b: WB.anim.b, game: 'wheel' };
  tableZoom('wheel', true, 1.6); wbRender(); const t0 = performance.now(); while (WB.anim && performance.now() - t0 < 16000) await wait(50);
  if (WB.anim) { WB.rot.rotation.z = WB.anim.b; WB.anim = null; }
  const s = WB_SEQ[i], S = WB_SYMS[s], ret = free ? (S.m * WB_FREE || WB_CONSOLE) : r2(bet * S.m);
  if (ret) addMoney(ret); WB.history.unshift(s); WB.history.length = Math.min(9, WB.history.length); WB.last = { s, bet, ret, net: r2(ret - bet), free }; WB.spinning = false; cue('whDone', S.m, free);
  if (free) { bigText(S.m ? 'Gratisdreh ' + S.t : 'Trostpreis', ret); burst(S.m ? 90 : 20); sfx(S.m ? 'jackpot' : 'coin'); careerEvent({ game: 'wheel', bet: 0, ret, net: ret, tags: S.m >= 10 ? ['x10'] : [] }); } else roundDone('wheel', bet, ret, S.m >= 10 ? ['x10'] : []);
  if (activeGame !== 'wheel') toast(`Glücksrad ${S.t}: ${sgn(r2(ret - bet))}`, ret > bet ? 'win' : 'loss');
  wbRender(); await wait(1500); if (!WB.spinning) tableZoom('wheel', false, 1); brokeSoon('wheel');
}
function wbUpdate(dt) {
  const A = WB.anim;
  if (A) { A.t += dt; const k = clamp(A.t / A.dur, 0, 1), z = A.a + (A.b - A.a) * (1 - Math.pow(1 - k, 3.1)); WB.rot.rotation.z = z; const p = Math.floor(z / WB_STEP + .5); if (p !== A.peg) { A.peg = p; WB.flap = .5; const n = performance.now(); if (n - (WB.tick || 0) > 45 && activeGame === 'wheel') { WB.tick = n; sfx('tick'); } } if (k >= 1) WB.anim = null; }
  if (WB.flapper) { WB.flap = Math.max(0, WB.flap - dt * 3.2); WB.flapper.rotation.z = WB.flap; }
}
function wbAdd(v) { if (WB.spinning) return; WB.chip = v; if (WB.bet + v > funds()) { toast(`Mehr als ${fmt(funds())} ist auch mit Kredit nicht drin.`, 'loss'); return; } WB.bet = r2(WB.bet + v); WB.last = null; sfx('chip'); wbRender(); }
function wbRender() {
  const t = tables.wheel; if (!t || activeGame !== 'wheel') return;
  uiReset(); clearGroup(t.uiGroup); const g = t.uiGroup, l = WB.last, b = WB.spinning, free = state.lastFree !== today();
  if (!b && WB.bet > funds()) WB.bet = Math.floor(funds());
  if (l) field(g, WB_LEG(l.s), -.24, .43, .3, null, true);
  field(g, 0, .27, 2.7, .42, b ? null : () => wbAdd(WB.chip)); chipStack(g, WB.bet, 1.0, .27, 1, 12);
  dock({
    title: b ? 'Das Rad läuft' : l ? (l.free ? `Geschenkt: ${fmt(l.ret)}` : WB_SYMS[l.s].m > 1 ? `${WB_SYMS[l.s].t}: ${fmt(l.ret)}` : l.ret ? `${WB_SYMS[l.s].t}: Einsatz zurück` : 'Niete, leider nichts') : `Einsatz ${fmt(WB.bet)}`,
    sub: b ? 'Einsatz mal Faktor am Zeiger' : l ? (l.free ? 'Morgen gibt es die nächste Gratisdrehung' : `Runde: ${sgn(l.net)}`) : free ? `Heute ist eine Drehung mit ${WB_FREE}\u00a0€ geschenkt` : 'Das Rad multipliziert deinen Einsatz, bis × 10',
    tone: l ? (l.net > 0 ? 'win' : l.net < 0 ? 'loss' : '') : '', extra: WB.history.map(s => `<span class="num" style="padding:0 5px;background:${WB_SYMS[s].col};color:${WB_SYMS[s].ink}">${WB_SYMS[s].t}</span>`).join(''),
    chips: { v: rack([1, 5, 10, 25, 100]), off: b, on: wbAdd },
    btns: [{ t: 'Leeren', off: b || !WB.bet, on: () => { WB.bet = 0; WB.last = null; wbRender(); } }].concat(free ? [{ t: 'Gratis drehen', cls: 'brass', off: b, on: () => wbSpin(true) }] : [], [{ t: 'Drehen', s: fmt(WB.bet), main: 1, off: b || WB.bet < 1 || WB.bet > funds(), on: () => wbSpin(false) }])
  });
}
