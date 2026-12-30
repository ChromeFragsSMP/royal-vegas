/* =====================================================================
   CRAPS – Pass Line und Field, zwei echte Würfel
   ===================================================================== */
//@@ 2910 2914
const dieMatCache = {};
function pipMat(n) {
  return dieMatCache[n] || (dieMatCache[n] = new THREE.MeshStandardMaterial({ roughness: .16, map: makeTex(128, 128, g => {
    g.fillStyle = '#b3142b'; g.fillRect(0, 0, 128, 128); const d = g.createRadialGradient(64, 64, 10, 64, 64, 90); d.addColorStop(0, 'rgba(255,120,110,.35)'); d.addColorStop(1, 'rgba(60,0,8,.35)'); g.fillStyle = d; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff'; for (const [x, y] of PIP_POS[n]) { g.beginPath(); g.arc(64 + x * 33, 64 + y * 33, 12, 0, 7); g.fill(); }
  }) }));
}
const CR = { chip: 10, passBet: 0, fieldBet: 0, point: 0, busy: false, epoch: 0, dice: [], dieSize: .2, rollAnim: null, last: null, history: [] };
GAMES.craps = {
  build(t) {
    const g = t.group, size = CR.dieSize; CR.table = t;
    dealerAt(t, 'craps');
    const ge = new THREE.BoxGeometry(size, size, size, 4, 4, 4), p = ge.attributes.position, v = new THREE.Vector3(), h = size / 2, r = .034;   // gerundete Kanten
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const c = v.clone().clampScalar(-h + r, h - r), n = v.clone().sub(c); if (n.length() > 0) n.setLength(r); c.add(n); p.setXYZ(i, c.x, c.y, c.z); } ge.computeVertexNormals();
    CR.dice = [0, 1].map(() => { const m = new THREE.Mesh(ge, [3, 4, 1, 6, 2, 5].map(pipMat)); m.castShadow = true; g.add(m); return m; });
    CR.puck = new THREE.Group(); const pk = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .035, 28), new THREE.MeshStandardMaterial({ color: 0xc2b99f, roughness: .5 })); pk.castShadow = true; CR.puck.add(pk); g.add(CR.puck);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.15, .12, .26, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x4a1016, roughness: .5, side: THREE.DoubleSide })); cup.position.set(1.6, TOP + .13, -.62); cup.castShadow = true; g.add(cup);
    for (let i = 0; i < 4; i++) chipStack(g, [500, 100, 25, 5][i] * 8, -1.72 + (i % 2) * .19, -.45 + Math.floor(i / 2) * .19, 1, 8);
    crRest();
  },
  enter() { CR.epoch++; CR.busy = false; CR.last = null; CR.point = 0; crRender(); },
  leave() {
    CR.epoch++; CR.busy = false; CR.rollAnim = null; const back = CR.passBet + CR.fieldBet; if (back) { addMoney(back); toast(`Craps: ${fmt(back)} Einsatz zurück.`); }
    CR.passBet = CR.fieldBet = CR.point = 0; crRest();
  }
};
function crRest() { CR.dice.forEach((d, i) => { d.visible = true; d.position.set(i ? .2 : -.18, TOP + CR.dieSize / 2, i ? -.2 : -.1); d.rotation.set(i ? Math.PI : 0, 0, 0); }); }
//@@ 2978 3050
function crPlace(k) {
  if (CR.busy) return;
  if (k === 'passBet' && CR.point) { toast('Die Pass Line ist zu, solange ein Punkt steht.'); return; }
  if (!takeMoney(CR.chip)) { toast('So weit reicht dein Kredit nicht mehr.', 'loss'); sfx('lose'); return; }
  CR[k] += CR.chip; sfx('chip'); crRender();
}
async function crRoll() {
  if (CR.busy || !(CR.passBet + CR.fieldBet)) return;
  CR.busy = true; CR.last = null; const ep = ++CR.epoch, d1 = ri(1, 6), d2 = ri(1, 6), sum = d1 + d2;
  crRender(); cue('bet', 'craps', CR.passBet + CR.fieldBet); if (activeGame === 'craps') {                              // Isaac nimmt die Würfel auf und schüttelt sie
    const P = (x, y, z) => toWorld(CR.table.def, [x, y, z]); CR.table.dealer.path([[P(.05, TOP + .12, -.5), .26], [P(.6, 1.24, -1.02), .24], [P(.64, 1.13, -.96), .1], [P(.6, 1.26, -1.04), .1], [P(.64, 1.13, -.96), .1], [P(.42, 1.12, -.7), .12]], { hold: .1, down: .5, arc: .03, side: 'l' });
    setTimeout(() => { if (ep === CR.epoch) { CR.dice.forEach(d => { d.visible = false; }); sfx('shake'); } }, 270); await wait(800); if (ep !== CR.epoch) return;
  }
  CR.dice.forEach(d => { d.visible = true; }); crStartRoll(d1, d2, 1.5); RG.rp = { ...CR.rollAnim, game: 'craps' }; tableZoom('craps', true, .5); cue('crThrow');
  const t0 = performance.now(); while (CR.rollAnim && ep === CR.epoch && performance.now() - t0 < 9000) await wait(40);
  if (ep !== CR.epoch) return; crFinishRoll(); await wait(150); if (ep !== CR.epoch) return;
  let bet = 0, ret = 0, ev = ''; const notes = [], tags = [];
  if (CR.fieldBet) { const f = CR.fieldBet, k = [2, 12].includes(sum) ? 3 : [3, 4, 9, 10, 11].includes(sum) ? 2 : 0; bet += f; ret += f * k; notes.push(k ? `Field zahlt ${fmt(f * k)}` : 'Field verliert'); CR.fieldBet = 0; }
  if (CR.passBet) {
    const p = CR.passBet, end = w => { bet += p; ret += w ? p * 2 : 0; CR.passBet = 0; CR.point = 0; };
    if (!CR.point) { if (sum === 7 || sum === 11) { end(1); ev = 'cr_win'; notes.push('Pass Line gewinnt sofort'); } else if ([2, 3, 12].includes(sum)) { end(0); notes.push('Craps, Pass Line verliert'); } else { CR.point = sum; ev = 'cr_p' + sum; notes.push(`Punkt ist jetzt ${sum}`); } }
    else if (sum === CR.point) { tags.push('point'); ev = 'cr_hit'; end(1); notes.push(`Punkt ${sum} getroffen`); } else if (sum === 7) { ev = 'cr_out'; end(0); notes.push('Sieben, Pass Line verliert'); } else notes.push(`Punkt ${CR.point} steht noch`);
  }
  if (ret) addMoney(ret);
  CR.history.unshift(sum); CR.history.length = Math.min(14, CR.history.length);
  CR.last = { d1, d2, sum, net: r2(ret - bet), notes }; CR.busy = false;
  cue('crDone', sum, ev); if (bet) roundDone('craps', bet, ret, tags); else sfx('click'); crRender();
  setTimeout(() => { if (ep === CR.epoch && !CR.busy) tableZoom('craps', false, .75); }, 1100); brokeSoon('craps');
}
function crRender() {
  const t = tables.craps; if (!t || activeGame !== 'craps') return;
  uiReset(); clearGroup(t.uiGroup); const g = t.uiGroup, sum = CR.passBet + CR.fieldBet, l = CR.last, i = [4, 5, 6, 8, 9, 10].indexOf(CR.point);
  field(g, 0, 1.0, 2.6, .36, CR.busy ? null : () => crPlace('passBet'), CR.passBet > 0); field(g, 0, .56, 2.9, .38, CR.busy ? null : () => crPlace('fieldBet'), CR.fieldBet > 0);
  chipStack(g, CR.passBet, .85, 1.0); chipStack(g, CR.fieldBet, -.62, .56);
  CR.puck.visible = i >= 0; if (i >= 0) { CR.puck.position.set(-1.0 + i * .4 + .1, TOP + .02, -.98); tag(g, `Punkt ${CR.point}`, -1.0 + i * .4, TOP + .22, -1.05, 'on', .15); }
  if (l) tag(g, String(l.sum), (CR.dice[0].position.x + CR.dice[1].position.x) / 2, TOP + .52, -.1, l.net > 0 ? 'win' : l.net < 0 ? 'loss' : 'plain', .24);
  dock({
    title: CR.busy ? 'Die Würfel rollen' : l ? `${l.d1} und ${l.d2} macht ${l.sum}` : CR.point ? `Punkt ${CR.point}, weiter würfeln` : sum ? `Einsatz ${fmt(sum)}` : 'Neuer Wurf',
    sub: CR.busy ? `Einsatz ${fmt(sum)}` : l ? l.notes.join('. ') : 'Pass Line: 7 und 11 gewinnen, 2, 3 und 12 verlieren', tone: l ? (l.net > 0 ? 'win' : l.net < 0 ? 'loss' : '') : '',
    extra: CR.history.slice(0, 11).map(n => `<span class="num ${n === 7 ? 'red' : ''}">${n}</span>`).join(''),
    chips: { v: rack([5, 10, 25, 50, 100]), sel: CR.chip, off: CR.busy, on: v => { CR.chip = v; crRender(); } },
    btns: [{ t: 'Leeren', off: CR.busy || !(CR.fieldBet || CR.passBet && !CR.point), on: () => { addMoney(CR.fieldBet + (CR.point ? 0 : CR.passBet)); CR.fieldBet = 0; if (!CR.point) CR.passBet = 0; crRender(); } }, { t: 'Würfeln', main: 1, off: CR.busy || !sum, on: crRoll }]
  });
}
