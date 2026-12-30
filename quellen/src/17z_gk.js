
/* =====================================================================
   GELDEINTREIBER – Bruno Eisen kümmert sich um große Schulden
   Rate abarbeiten (auf der Straße verdienen) oder Münzwurf um einen Teil der Schulden
   ===================================================================== */
const GK = { from: 1000, rate: 60, time: 90, bonus: .1, miss: .1, flip: .2, fee: .05, pause: 240, again: 150 };   // ab Schulden, Rate in €, Sekunden, Anteile, Pausen in Sekunden
const debt = () => Math.max(0, -state.balance), gkPart = q => Math.max(1, Math.round(debt() * q));
const gkDue = () => debt() >= GK.from && !cdLeft('gk');
let gk = null, gkRate = null;                                                   // Figur auf der Straße, laufende Rate { got, t }
function gkCharge(q) { const n = Math.min(gkPart(q), funds()); takeMoney(n); return n; }
function gkForgive(q) { const n = debt() ? gkPart(q) : 0; addMoney(n); return n; }
/* Im Saal: Er lässt ausrichten, dass er wartet */
function gkNotice() {
  if (mode !== 'lobby' || fading || !gkDue() || !$('#modal').classList.contains('hidden')) return;
  const n = gkPart(GK.fee); let out = false; sfx('lose');
  openModal(`<h2>Besuch vor der Tür</h2><p>Bruno Eisen treibt für das Haus Schulden ein, und bei dir stehen ${fmt(debt())} offen. Er wartet draußen. Wer nicht kommt, zahlt ${GK.fee * 100}\u00a0% Mahngebühr, das wären ${fmt(n)}.</p>
    <div class="row"><button class="btn" id="gkGo">Hinausgehen</button><button class="btn alt" id="gkNo">Nicht hingehen</button></div>`, () => {
    if (out) return; cdSet('gk', GK.again); toast(`Mahngebühr: ${fmt(gkCharge(GK.fee))}. Bruno kommt wieder.`, 'loss');
  });
  $('#gkGo').onclick = () => { out = true; closeModal(); goStreet(); }; $('#gkNo').onclick = closeModal;
}
/* Auf der Straße */
function gkMake() {
  const g = new THREE.Group(), p = cast('bruno', { scale: .97, spread: .2, idle: 'steh2', shades: true, tint: { top: 0x24222c, sleeve: 0x24222c, pants: 0x1a1920, shirt: 0xd8d2c8, tie: 0x8a1424, hat: 0x26232c, hair: 0x1a1412 }, mood: { angry: .7 } }); g.add(p); g.userData.h = p.userData.h; return g;
}
function gkSay(text) {
  const v = { 'Wir müssen reden.': 'b_1', 'Die Uhr läuft.': 'b_2', 'Geht doch.': 'b_3', 'Schade.': 'b_4', 'Glück gehabt.': 'b_5' }[text] || (text === 'Bis bald.' ? 'b_6' : ''); if (v) say(v, { h: gk.g.userData.h, name: 'Bruno Eisen', prio: 3 }); const b = gk.bubble; if (b) { gk.g.remove(b); if (b.material.map) b.material.map.dispose(); b.material.dispose(); }
  gk.bubble = makeLabelSprite(text, { size: 40, scaleX: 1.85, scaleY: .48, bg: 'rgba(42,18,16,.96)', border: '#dda94a', color: '#fff3d8' }); gk.bubble.position.set(0, 2.36, .05); gk.g.add(gk.bubble);
}
function gkRemove() { if (!gk) return; streetScene.remove(gk.g); dropHuman(gk.g.userData.h); if (gk.bubble) { if (gk.bubble.material.map) gk.bubble.material.map.dispose(); gk.bubble.material.dispose(); } gk = null; }
function gkGoAway(text) { cdSet('gk', GK.pause); if (gk) { gkSay(text); gk.phase = 3; gk.t = -1.6; } }
function gkInfo() {
  const e = $('#gkInfo'); e.classList.toggle('hidden', !gkRate); if (!gkRate) return;
  const txt = `Rate: ${fmt(Math.min(GK.rate, gkRate.got))} von ${fmt(GK.rate)}, noch ${Math.max(0, Math.ceil(gkRate.t))} s`; if (e.textContent !== txt) { e.textContent = txt; e.style.setProperty('--p', Math.min(100, gkRate.got / GK.rate * 100) + '%'); }
}
function gkTalk() {
  let coin = false; sfx('click'); say('b_7', { h: gk.g.userData.h, name: 'Bruno Eisen', prio: 3 });
  openModal(`<h2>Bruno Eisen</h2><p>„${fmt(debt())}. Das Haus wird ungeduldig.“</p>
    <p><b>Rate abarbeiten:</b> Verdien hier draußen ${fmt(GK.rate)} in ${GK.time} Sekunden, dann streicht er ${GK.bonus * 100}\u00a0% deiner Schulden (${fmt(gkPart(GK.bonus))}). Schaffst du es nicht, kommen ${GK.miss * 100}\u00a0% dazu.</p>
    <p><b>Münzwurf:</b> Bei Kopf streicht er ${GK.flip * 100}\u00a0% (${fmt(gkPart(GK.flip))}), bei Zahl kommen sie obendrauf. Die Chance ist fünfzig zu fünfzig.</p>
    <div class="row"><button class="btn" id="gkWork">Rate abarbeiten</button><button class="btn brass" id="gkCoin">Münze werfen</button></div>`, () => { if (!coin) gkStart(); });
  $('#gkWork').onclick = closeModal; $('#gkCoin').onclick = () => { coin = true; gkFlip(); };
}
function gkStart() {
  if (!gk || mode !== 'street') return;
  gkRate = { got: 0, t: GK.time }; gk.phase = 2; gk.t = 0; gkSay('Die Uhr läuft.'); state.cd.beg = state.cd.steal = 0; save();
  stMsg(`Verdien ${fmt(GK.rate)}: Heb dein Schild, tipp Flaschen an oder greif in fremde Taschen. Gehst du vorher, gilt die Rate als geplatzt.`); gkInfo();
}
async function gkFlip() {
  const head = rtRandomInt(2) === 0, n = head ? gkForgive(GK.flip) : gkCharge(GK.flip); cdSet('gk', GK.pause);      // Ergebnis steht sofort fest, Schließen ändert nichts mehr
  const box = $('#modalBox'); box.innerHTML = `<h2>Münzwurf</h2><div id="gkFlip" class="${head ? 'kopf' : 'zahl'}" aria-hidden="true"><i>Kopf</i><i>Zahl</i></div><p id="gkRes" aria-live="polite">Die Münze fliegt.</p><div class="row"><button class="btn" id="gkOk" disabled>Weiter</button></div>`;
  $('#gkOk').onclick = closeModal; sfx('coin'); await wait(CALM ? 200 : 1700);
  const r = $('#gkRes'); if (r) { r.textContent = head ? `Kopf. Bruno streicht ${fmt(n)}, es bleiben ${fmt(debt())}.` : `Zahl. ${fmt(n)} kommen dazu, macht ${fmt(debt())}.`; $('#gkOk').disabled = false; $('#gkOk').focus({ preventScroll: true }); }
  sfx(head ? 'win' : 'lose'); if (head) burst(40); if (mode === 'street') { stMsg(head ? `Glück gehabt: ${fmt(n)} weniger Schulden.` : `Pech gehabt: ${fmt(n)} mehr Schulden.`); gkGoAway(head ? 'Glück gehabt.' : 'Bis bald.'); }
}
function gkEnd(ok, left) {
  gkRate = null; gkInfo(); const n = ok ? gkForgive(GK.bonus) : gkCharge(GK.miss); if (ok) careerEvent({ game: 'street', bet: 0, ret: 0, net: 0, tags: ['bruno'] });
  toast(ok ? `Rate geschafft: ${fmt(n)} Schulden gestrichen` : `${left ? 'Du bist gegangen, die Rate ist geplatzt' : 'Rate verpasst'}: ${fmt(n)} mehr Schulden`, ok ? 'gold' : 'loss'); sfx(ok ? 'win' : 'lose'); if (ok) burst(50);
  if (!left) stMsg(ok ? 'Bruno tippt sich an den Hut und lässt dich eine Weile in Ruhe.' : 'Bruno schreibt etwas in sein Büchlein. Er kommt wieder.'); gkGoAway(ok ? 'Geht doch.' : 'Schade.');
}
function gkLeave() { if (gkRate) gkEnd(false, true); gkRemove(); }                // beim Verlassen der Straße
function gkUpdate(dt, t) {
  streetT += dt;
  if (!gk) {
    if (mode !== 'street' || fading || streetT < 1.5 || ST.pol || !gkDue() || !$('#modal').classList.contains('hidden')) return;
    gk = { g: gkMake(), bubble: null, phase: 0, t: 0, a: new THREE.Vector3(3.0, ST_GY, -9.5), b: new THREE.Vector3(2.75, ST_GY, PLAYER_Z - 1.5) }; gk.g.position.copy(gk.a); streetScene.add(gk.g); gkSay('Wir müssen reden.'); stMsg('Ein breiter Herr mit Hut kommt auf dich zu. Er wirkt nicht wie ein Spender.'); sfx('boom');
  }
  gk.t += dt; const g = gk.g, walk = gk.phase === 0 || gk.phase === 3 && gk.t > 0, h = g.userData.h;
  if (walk) h.stride(gk.phase ? 3.2 : 2.6, 'schwer'); else h.base('steh2'); h.look = walk && gk.phase ? null : camera.position; g.position.y = ST_GY;
  if (gk.phase === 0) { const k = clamp(gk.t / 3, 0, 1); g.position.x = gk.a.x + (gk.b.x - gk.a.x) * k; g.position.z = gk.a.z + (gk.b.z - gk.a.z) * k; g.rotation.y = 0; if (k >= 1 && $('#modal').classList.contains('hidden')) { gk.phase = 1; gkTalk(); } }
  else if (gk.phase === 3 && gk.t > 0) { const k = clamp(gk.t / 3.4, 0, 1); g.position.x = gk.b.x + .2 * k; g.position.z = gk.b.z + (gk.a.z - 3 - gk.b.z) * k; g.rotation.y = Math.PI; if (k >= 1) { gkRemove(); return; } }
  else g.rotation.y = Math.atan2(.45 - g.position.x, PLAYER_Z + .3 - g.position.z);
  if (gkRate) { gkRate.t -= dt; if (gkRate.got >= GK.rate) gkEnd(true); else if (gkRate.t <= 0) gkEnd(false); else gkInfo(); }
}
