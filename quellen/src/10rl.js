/* =====================================================================
   ROULETTE – europäisch, 37 Zahlen, setzen direkt auf dem Filz
   ===================================================================== */
//@@ 1913 1919
const RT_ZERO = '#14794a', RT_RD = '#b3182f', RT_BK = '#1a1516';
const RT = { chip: 5, bets: [], lastBets: [], spinning: false, landed: false, history: [], lastResult: null };
//@@ 1924 1933
//@@ 1941 1942
/* Felder als Anteile (u, v) der Matte: Null links, Kolonnen rechts, Dutzende und einfache Chancen darunter */
const RT_MAT = { x0: -1.55, z0: 0, w: 3.1, d: 1.2 }, RT_CELLS = [];
{
  const A = .065, B = .935, V = .66, add = (key, u0, u1, v0, v1, text, col) => RT_CELLS.push({ key, u0, u1, v0, v1, text, col });
  add('straight:0', 0, A, 0, V, '0', RT_ZERO);
  for (let c = 0; c < 12; c++) for (let r = 0; r < 3; r++) { const n = c * 3 + 3 - r; add('straight:' + n, A + c / 12 * (B - A), A + (c + 1) / 12 * (B - A), r / 3 * V, (r + 1) / 3 * V, String(n), RT_RED.has(n) ? RT_RD : RT_BK); }
  for (let r = 0; r < 3; r++) add('column:' + (3 - r), B, 1, r / 3 * V, (r + 1) / 3 * V, '2:1');
  for (let d = 0; d < 3; d++) add('dozen:' + (d + 1), A + d / 3 * (B - A), A + (d + 1) / 3 * (B - A), V, .83, ['1 bis 12', '13 bis 24', '25 bis 36'][d]);
  [['low', '1 bis 18'], ['even', 'Gerade'], ['red', 'Rot', RT_RD], ['black', 'Schwarz', RT_BK], ['odd', 'Ungerade'], ['high', '19 bis 36']].forEach(([k, t, c], i) => add(k, A + i / 6 * (B - A), A + (i + 1) / 6 * (B - A), .83, 1, t, c));
}
defOf('roulette').felt = F => {
  for (const c of RT_CELLS) {
    const x = RT_MAT.x0 + (c.u0 + c.u1) / 2 * RT_MAT.w, z = RT_MAT.z0 + (c.v0 + c.v1) / 2 * RT_MAT.d, w = (c.u1 - c.u0) * RT_MAT.w, d = (c.v1 - c.v0) * RT_MAT.d;
    F.box(x, z, w, d, { fill: c.col || null, r: 0, lw: .008 });
    const num = c.key.startsWith('straight'); F.text(c.text, x, z, num ? .155 : c.text === '2:1' ? .1 : .115, { color: '#fdf3da', rot: c.text === '2:1' || (num && isPort()) ? -Math.PI / 2 : 0 });
  }
};
/* Kessel: gedrechselte Schale, Kugelbahn mit Rauten, Zahlenkranz, 37 Fächer mit feinen Stegen */
const RT_R0 = .425, RT_R1 = .503, RT_R2 = .562;
function rtWheelTexture() {
  const N = FELTW;
  return makeTex(N, N, c => {
    const m = N / 2, K = m / RT_R2; c.fillStyle = '#170a06'; c.fillRect(0, 0, N, N); c.translate(m, m);
    for (let i = 0; i < 37; i++) {
      const n = WHEEL_ORDER[i], mid = i * Math.PI * 2 / 37, h = Math.PI / 37, col = n === 0 ? RT_ZERO : RT_RED.has(n) ? RT_RD : RT_BK, sec = (r0, r1) => { c.beginPath(); c.arc(0, 0, r1 * K, mid - h - Math.PI / 2, mid + h - Math.PI / 2); c.arc(0, 0, r0 * K, mid + h - Math.PI / 2, mid - h - Math.PI / 2, true); c.closePath(); };
      sec(RT_R1, RT_R2); c.fillStyle = col; c.fill(); c.strokeStyle = '#e2b45c'; c.lineWidth = .0022 * K; c.stroke();
      sec(RT_R0 - .01, RT_R1); const g = c.createRadialGradient(0, 0, RT_R0 * K, 0, 0, RT_R1 * K); g.addColorStop(0, 'rgba(0,0,0,.7)'); g.addColorStop(.35, 'rgba(0,0,0,.18)'); g.addColorStop(.8, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = col; c.fill(); c.fillStyle = g; c.fill();
      c.save(); c.rotate(mid); c.translate(0, -(RT_R1 + RT_R2) / 2 * K); c.fillStyle = '#fff6e2'; c.font = `700 ${.047 * K}px ${F_SIGN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, .003 * K); c.restore();
    }
  });
}
function rtBuildWheel(t) {
  const wheel = new THREE.Group(), L = (p, mat, par, seg = 96) => { const m = new THREE.Mesh(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), seg), mat); par.add(m); return m; }; wheel.position.set(0, TOP - .01, -.72); wheel.scale.setScalar(.92); t.group.add(wheel);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe9d9b0, roughness: .16, metalness: 1, envMapIntensity: 2 }), wood = lacquer.clone(); wood.map = woodTex.clone(); wood.map.needsUpdate = true; wood.map.repeat.set(5, .7); wood.side = THREE.DoubleSide; (hall.shiny = hall.shiny || []).push(chrome, wood);
  L([[.58, 0], [.66, .02], [.705, .08], [.718, .15], [.714, .185], [.698, .206], [.672, .214]], wood, wheel).castShadow = true;                                 // Schale außen
  L([[.672, .214], [.664, .222], [.654, .219], [.65, .21]], goldMat, wheel);                                                                                      // Zierring
  L([[.65, .21], [.644, .197], [.632, .19], [.618, .189], [.606, .19], [.585, .181], [.566, .17]], wood, wheel).receiveShadow = true;                              // Kugelbahn
  L([[.568, .172], [.565, .15]], goldMat, wheel);
  const oct = new THREE.OctahedronGeometry(.016, 0); oct.scale(.62, .45, 1.7); inst(wheel, oct, chrome, [0, 1, 2, 3, 4, 5, 6, 7], (o, i) => { const a = (i + .5) / 8 * 6.2832; o.position.set(Math.sin(a) * .588, .19, -Math.cos(a) * .588); o.rotation.set(0, -a + (i % 2 ? Math.PI / 2 : 0), 0); });
  const rotor = new THREE.Group(); wheel.add(rotor); const map = rtWheelTexture(), disc = new THREE.MeshStandardMaterial({ map, roughness: .3, metalness: .05, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .12 });
  const ring = (r0, y0, r1, y1) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0 || .0001, 148, 1, true), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / RT_R2 / 2 + .5, -p.getZ(i) / RT_R2 / 2 + .5); g.computeVertexNormals(); const m = new THREE.Mesh(g, disc); m.position.y = (y0 + y1) / 2; m.receiveShadow = true; rotor.add(m); };
  ring(RT_R1, .1795, RT_R2, .1885); ring(RT_R0 - .01, .1628, RT_R1, .1632); L([[RT_R1, .163], [RT_R1, .1805]], goldMat, rotor);
  inst(rotor, new THREE.BoxGeometry(.0045, .023, RT_R1 - RT_R0), chrome, [...Array(37).keys()], (o, i) => { const a = (i + .5) * Math.PI * 2 / 37, r = (RT_R0 + RT_R1) / 2; o.position.set(Math.sin(a) * r, .1735, -Math.cos(a) * r); o.rotation.y = -a; }).castShadow = true;
  L([[RT_R0, .162], [RT_R0, .196], [RT_R0 - .008, .2], [RT_R0 - .016, .199]], goldMat, rotor); L([[RT_R0 - .016, .199], [.33, .2], [.24, .214], [.15, .24], [.104, .262]], wood, rotor); L([[.262, .2125], [.258, .2165], [.252, .2125]], goldMat, rotor);
  L([[.106, .26], [.1, .27], [.07, .277], [.05, .29], [.036, .32], [.043, .334], [.036, .35], [.02, .366], [.018, .384], [.03, .4], [.031, .413], [.02, .428], [0, .434]], goldMat, rotor, 40).castShadow = true;
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.2832, s = new THREE.Mesh(new THREE.CylinderGeometry(.006, .008, .13, 10), goldMat), k = new THREE.Mesh(new THREE.SphereGeometry(.0135, 14, 10), goldMat); s.rotation.set(Math.PI / 2, 0, 0); const q = new THREE.Group(); s.position.z = -.09; k.position.z = -.158; q.add(s, k); q.position.y = .334; q.rotation.y = a; rotor.add(q); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(RT_BALL_RAD, 24, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .12, emissive: 0xfff4e0, emissiveIntensity: .35 })); ball.position.set(Math.sin(RT_BALL_END) * RT_BALL_R, RT_BALL_REST, -Math.cos(RT_BALL_END) * RT_BALL_R); ball.castShadow = true; wheel.add(ball);
  const lr = new THREE.Mesh(new THREE.TorusGeometry(.036, .0045, 10, 32), glowMat(0xffdf90, 2.2)); lr.rotation.x = Math.PI / 2; lr.position.set(ball.position.x, .1885, ball.position.z); lr.visible = false; wheel.add(lr);
  t.wheelGroup = wheel; t.rotor = rotor; t.ball = ball; t.landRing = lr; t.wheelSpin = null;
}


GAMES.roulette = {
  build(t) {
    const g = t.group;
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(RT_MAT.w, RT_MAT.d), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(RT_MAT.x0 + RT_MAT.w / 2, TOP + .003, RT_MAT.z0 + RT_MAT.d / 2); g.add(mat); t.matMesh = mat;
    rtBuildWheel(t);
    dealerAt(t, 'roulette');
  },
  enter() { rtRender(); },
  leave() { if (!RT.spinning && RT.bets.length) { addMoney(rtSum(RT.bets)); RT.bets = []; } /* eine laufende Drehung wird im Hintergrund zu Ende gespielt */ }
};
function rtCellAt(t, wp) {
  const p = t.group.worldToLocal(wp.clone()), u = (p.x - RT_MAT.x0) / RT_MAT.w, v = (p.z - RT_MAT.z0) / RT_MAT.d;
  return RT_CELLS.find(c => u >= c.u0 && u < c.u1 && v >= c.v0 && v < c.v1) || null;
}
const rtCenter = c => ({ x: RT_MAT.x0 + (c.u0 + c.u1) / 2 * RT_MAT.w, z: RT_MAT.z0 + (c.v0 + c.v1) / 2 * RT_MAT.d });
const rtSum = b => b.reduce((s, x) => s + x.chip, 0);
function rtPlaceBet(key, chip) {
  if (RT.spinning) return;
  if (!takeMoney(chip)) { toast('So weit reicht dein Kredit nicht mehr.', 'loss'); sfx('lose'); return; }
  RT.bets.push({ key, chip }); sfx('chip'); rtRender();
}
function rtRender() {
  const t = tables.roulette; if (!t || activeGame !== 'roulette') return;
  uiReset(); clearGroup(t.betGroup);
  uiAdd(t.matMesh, (o, hit) => { const c = !RT.spinning && rtCellAt(t, hit.point); if (c) rtPlaceBet(c.key, RT.chip); });
  if (!RT.spinning) t.landRing.visible = !!RT.lastResult;
  const by = {}; for (const b of RT.bets) by[b.key] = (by[b.key] || 0) + b.chip;
  for (const k in by) { const c = rtCenter(RT_CELLS.find(c => c.key === k)); chipStack(t.betGroup, by[k], c.x, c.z, .82, 7); }
  const lr = RT.lastResult;
  if (lr && (!RT.spinning || RT.landed)) {                                     // Dolly auf der Gewinnzahl
    const c = rtCenter(RT_CELLS.find(c => c.key === 'straight:' + lr.n)), d = new THREE.Mesh(new THREE.CylinderGeometry(.028, .05, .16, 14), goldMat.clone()); d.position.set(c.x, TOP + .085, c.z); d.castShadow = true; t.betGroup.add(d);
  }
  const sum = rtSum(RT.bets), run = RT.spinning && !RT.landed;
  dock({
    title: run ? 'Nichts geht mehr' : lr && !sum ? `${lr.n} ${rtColorName(lr.n)}${lr.win ? ', ' + fmt(lr.win) + ' zurück' : ''}` : sum ? `Einsatz ${fmt(sum)}` : 'Bitte das Spiel machen',
    sub: run ? `Einsatz ${fmt(sum)}` : lr && !sum ? `Runde: ${sgn(lr.win - lr.totalBet)}` : sum ? 'Weiter setzen oder drehen' : 'Chip wählen, dann auf ein Feld tippen',
    tone: !run && lr && !sum ? (lr.win > lr.totalBet ? 'win' : lr.win < lr.totalBet ? 'loss' : '') : '',
    extra: RT.history.slice(0, 11).map(n => `<span class="num ${rtColor(n)}">${n}</span>`).join(''),
    chips: { v: rack([1, 5, 10, 25, 100]), sel: RT.chip, off: RT.spinning, on: v => { RT.chip = v; rtRender(); } },
    btns: [{ t: 'Zurück', off: RT.spinning || !sum, on: () => { addMoney(RT.bets.pop().chip); rtRender(); } },
      sum || !RT.lastBets.length ? { t: 'Doppeln', s: sum ? '+' + fmt(sum) : '', off: RT.spinning || !sum || funds() < sum, on: () => { takeMoney(sum); RT.bets = RT.bets.concat(RT.bets.map(b => ({ ...b }))); sfx('chip'); rtRender(); } }
        : { t: 'Nochmal', s: fmt(rtSum(RT.lastBets)), off: RT.spinning || funds() < rtSum(RT.lastBets), on: () => { takeMoney(rtSum(RT.lastBets)); RT.bets = RT.lastBets.map(b => ({ ...b })); sfx('chip'); rtRender(); } },
      { t: 'Drehen', main: 1, off: RT.spinning || !sum, on: rtSpin }]
  });
}
//@@ 2218 2234
//@@ 2236 2250
async function rtSpin() {
  if (RT.spinning || !RT.bets.length) return;
  const bets = RT.bets.slice(), totalBet = rtSum(bets), t = tables.roulette; RT.spinning = true; RT.landed = false; RT.lastBets = bets; cue('bet', 'roulette', totalBet); cue('rtSpin');
  const result = rtRandomInt(37);
  rtStartSpinAnim(result, 4.9); tableZoom('roulette', true, .95); rtRender();
  await wait(80); const t0 = performance.now();
  while (t.wheelSpin && performance.now() - t0 < 14000) await wait(50);
  rtFinishSpin(); cue('rtLand', result); await wait(160);
  let win = 0; const tags = [];
  for (const b of bets) { const w = rtPayout({ key: b.key, amount: b.chip }, result); win += w; if (w && b.key.startsWith('straight')) tags.push('plein'); if (w && !result) tags.push('zero'); }
  if (win > 0) addMoney(win);
  RT.history.unshift(result); RT.history.length = Math.min(RT.history.length, 16);
  RT.lastResult = { n: result, win, totalBet }; RT.bets = []; RT.landed = true;
  roundDone('roulette', totalBet, win, tags); rtRender();
  if (activeGame !== 'roulette') toast(`Roulette: ${result} ${rtColorName(result)}, ${sgn(win - totalBet)}`, win ? 'win' : 'loss');
  await wait(1300); tableZoom('roulette', false, .85); await wait(400);
  RT.spinning = false; RT.landed = false; rtRender(); if (activeGame === 'roulette') brokeCheck();
}
//@@ 2293 2328
