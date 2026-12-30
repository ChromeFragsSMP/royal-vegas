/* =====================================================================
   TEXAS HOLD'EM – No Limit gegen drei Bots, mit echten Side-Pots
   ===================================================================== */
const PK_SPOTS = { 0: [0, .78], 1: [-1.42, -.2], 2: [0, -.86], 3: [1.42, -.2] }, PK_BETS = { 0: [.62, .55], 1: [-1.0, .3], 2: [.7, -.5], 3: [1.0, .3] };
//@@ 3558 3559
const PK = {
  players: [], deck: [], community: [], pot: 0, currentBet: 0, minRaise: 20, dealer: -1, stage: 'idle', busy: false, aborted: false, epoch: 0, handEp: 0, activeId: null, resolve: null,
  cardMeshes: [], sb: 10, bb: 20, handNo: 0, table: null, dealerBtn: null, dealerSpots: { 0: [-.55, .98], 1: [-1.62, .2], 2: [.42, -1.08], 3: [1.62, .2] }, lastResult: null
};
const pkDead = () => PK.aborted || PK.handEp !== PK.epoch;
//@@ 3569 3647
const pkBig = () => isPort() ? 1.4 : 1.15;                    // die eigenen Karten etwas größer
const pkStack = () => Math.min(funds(), Math.max(state.balance, 2000));           // am Tisch liegen mindestens 2.000 € vor dir, notfalls auf Pump
GAMES.poker = {
  build(t) {
    PK.table = t; const g = t.group;
    for (const [n, x, z, r] of [['Lena', -2.36, -.72, 1.2], ['Boris', .35, -1.9, -.06], ['Mia', 2.36, -.72, -1.2]]) (t.tags = t.tags || []).push(addNameTag(seatAt(t, n, x, z, r), n, 1.62));
    dealerAt(t, 'poker', -1.02, -1.78, .22);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .026, 26), new THREE.MeshStandardMaterial({ color: 0xc2b99f, roughness: .5 })); b.position.set(-.55, TOP + .015, .98); b.castShadow = true; g.add(b); PK.dealerBtn = b;
  },
  enter(t) {
    PK.tour = null; PK.sb = 10; PK.bb = 20; PK.table = t; PK.aborted = false; PK.busy = false; PK.resolve = null; PK.stage = 'idle'; PK.activeId = null; PK.community = []; PK.pot = 0; PK.currentBet = 0; PK.lastResult = null; PK.dealer = -1;
    PK.players = [[state.name || 'Du', pkStack()], ['Lena', 2000], ['Boris', 2000], ['Mia', 1500]].map(([name, stack], id) => ({ id, name, human: !id, stack, cards: [], folded: false, allin: false, bet: 0, put: 0, status: '', meshes: [], best: null }));
    pkClearCards(); if (PK.tourWant) tourStart(); else pkRender();
  },
  leave() {
    if (PK.busy && !PK.tour && !PK.players[0].folded && PK.players[0].put) toast(`Du steigst aus, ${fmt(PK.players[0].put)} bleiben im Pot.`, 'loss');
    PK.aborted = true; PK.epoch++; if (PK.resolve) { const r = PK.resolve; PK.resolve = null; r({ type: 'fold' }); }
    PK.busy = false; PK.stage = 'idle'; PK.activeId = null; PK.players.forEach(p => { p.bet = 0; p.cards = []; }); clearGroup(PK.table.uiGroup); pkClearCards(); PK.tour = null; PK.sb = 10; PK.bb = 20;
  }
};
//@@ 3694 3841
/* ---------- Siegchance: viele zufällig zu Ende gespielte Hände ---------- */
const _rc = new Uint8Array(13), _sc = new Uint8Array(4), _sm = new Uint16Array(4);
const cardNo = c => RANKS.indexOf(c.r) * 4 + 'shdc'.indexOf(c.s);
const runTop = x => { for (let h = 12; h >= 4; h--) if ((x >> (h - 4) & 31) === 31) return h; return (x & 0x100f) === 0x100f ? 3 : -1; };
function fast7(a) {
  _rc.fill(0); _sc.fill(0); _sm.fill(0); let m = 0, f = -1; for (let i = 0; i < 7; i++) { const r = a[i] >> 2, s = a[i] & 3; _rc[r]++; _sm[s] |= 1 << r; m |= 1 << r; if (++_sc[s] >= 5) f = s; }
  const B = 371293, top = (n, x, y) => { let v = 0; for (let r = 12, k = n; k > 0; r--) if (r < 0) { v *= 13; k--; } else if (_rc[r] && r !== x && r !== y) { v = v * 13 + r; k--; } return v; };
  if (f >= 0) { const h = runTop(_sm[f]); if (h >= 0) return 8 * B + h; }
  let q = -1, t = -1, p = -1, p2 = -1; for (let r = 12; r >= 0; r--) { const c = _rc[r]; if (c === 4) q = r; else if (c === 3) { if (t < 0) t = r; else if (p < 0) p = r; } else if (c === 2) { if (p < 0) p = r; else if (p2 < 0) p2 = r; } }
  if (q >= 0) return 7 * B + q * 13 + top(1, q, -1); if (t >= 0 && p >= 0) return 6 * B + t * 13 + p;
  if (f >= 0) { let v = 0, k = 5; for (let r = 12; k > 0; r--) if (_sm[f] >> r & 1) { v = v * 13 + r; k--; } return 5 * B + v; }
  const h = runTop(m); if (h >= 0) return 4 * B + h; if (t >= 0) return 3 * B + t * 169 + top(2, t, -1); if (p2 >= 0) return 2 * B + (p * 13 + p2) * 13 + top(1, p, p2); if (p >= 0) return B + p * 2197 + top(3, p, -1); return top(5, -1, -1);
}
/* hands: bekannte Hände, extra: Anzahl verdeckter Gegner; liefert Anteile je bekannter Hand */
function pkOdds(hands, board, extra, n) {
  const H = hands.map(h => h.map(cardNo)), b = board.map(cardNo), used = new Set([...H.flat(), ...b]), D = []; for (let i = 0; i < 52; i++) if (!used.has(i)) D.push(i);
  const need = 5 - b.length, win = H.map(() => 0), A = new Array(7), F = need + extra * 2; if (!need && !extra) n = 1;
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < F; i++) { const j = i + Math.floor(Math.random() * (D.length - i)), x = D[i]; D[i] = D[j]; D[j] = x; }
    for (let i = 0; i < 5; i++) A[2 + i] = i < b.length ? b[i] : D[i - b.length]; let best = -1, who = [];
    for (let i = 0; i < H.length + extra; i++) { if (i < H.length) { A[0] = H[i][0]; A[1] = H[i][1]; } else { A[0] = D[need + (i - H.length) * 2]; A[1] = D[need + (i - H.length) * 2 + 1]; } const v = fast7(A); if (v > best) { best = v; who = [i]; } else if (v === best) who.push(i); }
    for (const i of who) if (i < H.length) win[i] += 1 / who.length;
  }
  return win.map(w => w / n);
}
let oddsKey = '', oddsVal = [];
function pkMyOdds() { const me = PK.players[0]; if (!me || me.folded || me.cards.length < 2) return null; const alive = pkAlive(), k = PK.handNo + '|' + PK.community.length + '|' + alive.map(p => p.id) + PK.open; if (k !== oddsKey) { oddsKey = k; oddsVal = PK.open ? pkOdds(alive.map(p => p.cards), PK.community, 0, 1500) : pkOdds([me.cards], PK.community, alive.length - 1, 1000); } return oddsVal; }
/* Niemand kann mehr setzen: Karten auf den Tisch, der Rest wird unter Spannung ausgeteilt */
async function pkRunout() {
  const a = pkAlive(); if (PK.open || a.length < 2 || a.filter(p => !p.allin).length > 1) return;
  PK.open = true; dsay('poker', 'pk_show', { prio: 3 }); for (const p of a) { p.status = ''; if (!p.human) p.meshes.forEach(m => setCardFace(m, true)); } sfx('flip'); if (activeGame === 'poker') sfx('wow', { at: .3, v: .4 }); await wait(500); pkRender(); await wait(1300);
}
/* Einblick auf die letzte Karte */
function pkRiver(i) { if (activeGame !== 'poker' || RG.cam || !PK.open) return; const d = PK.table.def, x = -.74 + i * .37; sfx('heart'); sfx('heart', { at: .75 }); film([{ sec: 1.7, fn: k => ({ pos: _rgA.copy(toWorld(d, [x - .55 + k * .2, 1.42 - k * .06, 1.05])), look: _rgB.copy(toWorld(d, [x - .12 * (1 - k), TOP + .02, 0])), fov: 32, dof: .7 }) }], { back: .5 }); }
/* ---------- Turnier: vier Spieler, 1.500 Chips, steigende Blinds, zwei Preise ---------- */
const TOUR = { fee: 200, stack: 1500, every: 4, prize: [560, 240], lv: [[10, 20], [20, 40], [40, 80], [75, 150], [150, 300], [300, 600], [500, 1000]] };
const pkF = n => PK.tour ? r2(n).toLocaleString('de-DE', { maximumFractionDigits: 0 }) : fmt(n);
const pkIn = p => !(PK.tour && p.out), pkNext = i => { const n = PK.players.length; do i = (i + 1) % n; while (!pkIn(PK.players[i])); return i; }, pkLeft = () => PK.players.filter(pkIn).length;
function openTour() {
  const T = state.tour; openModal(`<h2>Pokerturnier</h2><p>Du gegen Lena, Boris und Mia. Jeder beginnt mit ${TOUR.stack.toLocaleString('de-DE')} Turnierchips, und alle ${TOUR.every} Hände steigen die Blinds. Wer keine Chips mehr hat, ist raus.</p>
    <div class="stats"><div><b>${fmt(TOUR.fee)}</b>Startgeld</div><div><b>${fmt(TOUR.prize[0])}</b>für den Sieg</div><div><b>${fmt(TOUR.prize[1])}</b>für Platz zwei</div></div>
    <p>${T.n ? `Bisher ${T.n} ${T.n === 1 ? 'Teilnahme' : 'Teilnahmen'}, ${T.w} ${T.w === 1 ? 'Sieg' : 'Siege'}.` : 'Dein erstes Turnier. Verlässt du den Tisch, ist das Startgeld weg.'}</p>
    <div class="row"><button class="btn" id="mGo"${funds() < TOUR.fee ? ' disabled' : ''}>Startgeld zahlen</button><button class="btn alt" id="mNo">Lieber nicht</button></div>`);
  $('#mNo').onclick = closeModal; $('#mGo').onclick = () => { closeModal(); if (!takeMoney(TOUR.fee)) return; state.tour.paid = TOUR.fee; state.tour.n++; save(); PK.tourWant = true; enterGame('poker'); if (activeGame === 'poker' && !PK.tour) tourStart(); };
}
function tourStart() {
  PK.tourWant = false; PK.tour = { hands: 0, lv: 0, over: false }; PK.sb = TOUR.lv[0][0]; PK.bb = TOUR.lv[0][1]; for (const p of PK.players) { p.stack = TOUR.stack; p.out = false; }
  oddsKey = ''; quiet(); sfx('turn'); lower('Pokerturnier', `Preisgeld ${fmt(TOUR.fee * 4)}, vier Plätze`, 4); host('a_t0', { must: 1, late: 9000 }); careerEvent({ game: 'tour', bet: 0, ret: 0, net: 0, tags: ['tourin'] }); pkRender();
}
function tourLevel() { const T = PK.tour, l = Math.min(TOUR.lv.length - 1, Math.floor(T.hands / TOUR.every)); T.hands++; if (l > T.lv) { T.lv = l; [PK.sb, PK.bb] = TOUR.lv[l]; lower(`Blinds ${PK.sb} / ${PK.bb}`, 'Die Einsätze steigen', 3); if (l < 4) host('a_t1', { must: 1 }); } }
/* Nach jeder Hand: Wer ist raus, wer hat gewonnen? */
function tourCheck() {
  const T = PK.tour, me = PK.players[0]; if (!T || T.over) return; const was = pkLeft(), gone = PK.players.filter(p => !p.out && p.stack < 1); for (const p of gone) { p.out = true; p.status = 'ausgeschieden'; if (!p.human) { toast(`${p.name} ist ausgeschieden.`, 'gold'); const h = tables.poker.seats[p.name]; if (h) { h.act('trauer', { max: .8 }); h.setMood({ angry: .5 }, 6); } } }
  const left = pkLeft(); if (me.out) tourEnd(left + 1); else if (left === 1) tourEnd(1); else if (left === 2 && was > 2) { host('a_t2', { must: 1 }); lower('Heads-up', 'Nur noch zwei Spieler', 3.4); careerEvent({ game: 'tour', bet: 0, ret: 0, net: 0, tags: ['headsup'] }); }
}
function tourEnd(place) {
  const T = PK.tour, prize = TOUR.prize[place - 1] || 0; T.over = true; T.place = place; state.tour.paid = 0; if (place === 1) state.tour.w++; state.tour.best = Math.min(state.tour.best || 9, place); if (prize) addMoney(prize); addXp([260, 120, 50, 20][place - 1]); save();
  if (place === 1) { sfx('turn'); sfx('cheer', { at: .4 }); sfx('claps', { at: 2 }); bigText('Turniersieg', prize); burst(150); crewReact('big'); host('a_twin', { must: 1 }); RG.filmT = performance.now(); winFilm('poker'); } else { sfx('sad'); host('a_t3', { must: 1 }); }
  careerEvent({ game: 'tour', bet: TOUR.fee, ret: prize, net: r2(prize - TOUR.fee), tags: place === 1 ? ['tourwin'] : [] }); pkRender();
}
/* Mitten im Turnier gehen? Dann erst fragen */
function tourLeave(go) {
  if (!(PK.tour && !PK.tour.over && activeGame === 'poker' && mode === 'game')) return false;
  openModal('<h2>Turnier aufgeben?</h2><p>Wenn du jetzt gehst, ist dein Startgeld verloren und dein Platz wird frei.</p><div class="row"><button class="btn" id="mStay">Weiterspielen</button><button class="btn alt" id="mQuit">Aufgeben</button></div>');
  $('#mStay').onclick = closeModal; $('#mQuit').onclick = () => { closeModal(); state.tour.paid = 0; PK.tour.over = true; save(); go(); }; return true;
}
/* Pot aufteilen: Wer nur einen Teil mitgehen konnte, spielt auch nur um diesen Teil */
function pkPots() {
  const alive = pkAlive(), lv = [...new Set(alive.map(p => p.put))].sort((a, b) => a - b), pots = []; let prev = 0;
  for (const l of lv) { const amt = PK.players.reduce((s, p) => s + Math.max(0, Math.min(p.put, l) - prev), 0); if (amt > 0) pots.push({ amt: r2(amt), who: alive.filter(p => p.put >= l) }); prev = l; }
  const over = PK.players.reduce((s, p) => s + Math.max(0, p.put - prev), 0); if (over > 0 && pots.length) pots[pots.length - 1].amt = r2(pots[pots.length - 1].amt + over);
  return pots;
}
function pkFinishHand() {
  const alive = pkAlive(), me = PK.players[0], show = alive.length > 1, got = {};
  if (show) alive.forEach(p => { p.best = evalBest([...p.cards, ...PK.community]); if (!p.human) p.meshes.forEach(m => setCardFace(m, true)); });
  let main = null;
  for (const pot of pkPots()) {
    let win = pot.who; if (show) { const best = pot.who.reduce((b, p) => cmpScore(p.best, b) > 0 ? p.best : b, [-1]); win = pot.who.filter(p => cmpScore(p.best, best) === 0); }
    if (!main) main = win; const share = Math.floor(pot.amt / win.length * 100) / 100;
    win.forEach((w, i) => { got[w.id] = r2((got[w.id] || 0) + (i ? share : r2(pot.amt - share * (win.length - 1)))); });
  }
  const total = r2(PK.players.reduce((s, p) => s + p.put, 0));
  for (const p of PK.players) { p.bet = 0; const a = got[p.id]; if (a) { if (!p.human) p.stack = r2(p.stack + a); p.status = `erhält ${pkF(a)}`; p.won = true; } else if (!p.folded && show) p.status = handName(p.best); }
  const mine = got[0] || 0; if (mine) { if (PK.tour) me.stack = r2(me.stack + mine); else addMoney(mine); }
  const net = r2(mine - me.put), w = main[0];
  PK.lastResult = { net, title: main.length > 1 ? 'Geteilter Pot' : `${w.human ? 'Du gewinnst' : w.name + ' gewinnt'} ${pkF(got[w.id] || total)}`, sub: show ? `${handName(w.best)}${me.folded ? '' : `. Deine Runde: ${PK.tour ? (net > 0 ? '+' : net < 0 ? '−' : '') + pkF(Math.abs(net)) : sgn(net)}`}` : w.human ? 'Alle anderen sind ausgestiegen' : 'Niemand ging mit' };
  cue('pkShow', w, show ? w.best : null, main.length > 1); const won = main.includes(me), tags = []; if (won && show) { if (me.best[0] >= 3) tags.push('strong'); if (me.best[0] >= 6) tags.push('full'); if (me.best[0] === 8 && me.best[1] === 14) tags.push('royal'); if (!PK.players[2].folded && !main.includes(PK.players[2])) tags.push('boris'); if (me.allin) tags.push('allin'); } if (won) tags.push('pot');
  if (PK.tour) { regieRound('poker', 0, 0, []); careerEvent({ game: 'poker', bet: 0, ret: 0, net: won ? 1 : 0, tags }); if (won) { crewReact('win'); sfx('clap'); } } else roundDone('poker', me.put, mine, tags);
  PK.pot = 0; PK.currentBet = 0; PK.stage = 'idle'; PK.busy = false; PK.activeId = null; PK.resolve = null; if (PK.tour) tourCheck(); else { me.stack = pkStack(); brokeSoon('poker'); } pkRender();
}
//@@ 3888 3955
function pkRender() {
  const t = PK.table; if (!t || activeGame !== 'poker' || !PK.players.length) return;
  uiReset(); clearGroup(t.uiGroup); const g = t.uiGroup, me = PK.players[0], idle = PK.stage === 'idle', total = r2(PK.pot + PK.players.reduce((s, x) => s + x.bet, 0)), L = PK.lastResult, O = !idle && !me.out ? pkMyOdds() : null, T = PK.tour;
  if (total) { chipStack(g, PK.pot, -.42, -.42, 1, 14); tag(g, `Pot ${pkF(total)}`, .16, TOP + .05, -.42, 'push', .15); }
  for (const p of PK.players) {
    const b = PK_BETS[p.id]; if (p.bet) chipStack(g, p.bet, b[0], b[1], .9, 8);
    if (O && PK.open && !p.folded && p.cards.length) { const s = PK_SPOTS[p.id], q = O[pkAlive().indexOf(p)]; if (q !== undefined) tag(g, Math.round(q * 100) + ' %', s[0] + (p.human ? .68 : p.id === 2 ? .02 : 0), TOP + (p.human ? .14 : .3), s[1] + .02, q > .5 ? 'win' : 'push', p.human ? .24 : .19); }
    if (p.human) continue;
    const s = PK_SPOTS[p.id], on = PK.activeId === p.id, top = p.id === 2, big = isPort(); tag(g, `${p.name}  ${p.out ? 'raus' : pkF(p.stack)}`, top ? (big ? -.86 : -.74) : s[0], TOP + .08, top ? -.8 : s[1] + .36, p.folded ? 'off' : on ? 'on' : 'plain', .135);
    if (p.status) tag(g, p.status, top ? (big ? .7 : .62) : s[0], TOP + .1, top ? -.86 : s[1] - .36, p.won ? 'win' : p.folded ? 'off' : 'on', .135);
  }
  for (const p of PK.players) p.meshes.forEach(m => { const c = p.folded ? .22 : .67; m.material.color.setScalar(c); });
  const myTurn = !idle && PK.activeId === 0 && !me.folded && !!PK.resolve;
  const hand = me.cards.length === 2 && !me.folded ? (PK.community.length >= 3 ? handName(evalBest([...me.cards, ...PK.community])) : me.cards[0].r === me.cards[1].r ? 'Paar' : `${me.cards[0].r} und ${me.cards[1].r}`) : '';
  const odd = O && !PK.open ? `, Siegchance rund ${Math.round(O[0] * 100)}\u00a0%` : '';
  if (idle && T) {
    const lv = `Blinds ${PK.sb}/${PK.bb}, du hast ${pkF(me.stack)} Chips`; if (T.over) { dock({ title: T.place === 1 ? 'Turniersieg!' : `Turnier beendet, Platz ${T.place}`, sub: TOUR.prize[T.place - 1] ? `Preisgeld: ${fmt(TOUR.prize[T.place - 1])}` : 'Die Preise gehen an die ersten beiden', tone: T.place < 3 ? 'win' : 'loss', btns: [{ t: 'Zum Saal', on: goLobby }, { t: 'Neues Turnier', s: fmt(TOUR.fee), main: 1, off: funds() < TOUR.fee, on: openTour }] }); return; }
    dock({ title: L ? L.title : 'Pokerturnier', sub: L ? `${L.sub}. ${lv}` : lv, tone: L ? (L.net > 0 ? 'win' : L.net < 0 ? 'loss' : '') : '', btns: [{ t: L ? 'Nächste Hand' : 'Turnier starten', s: `Noch ${pkLeft()} Spieler`, main: 1, off: PK.busy, on: pkStartHand }] }); return;
  }
  if (idle) { dock({ title: L ? L.title : 'Setz dich, die Blinds sind 10 und 20', sub: L ? L.sub : 'Drei Bots, eine Runde nach der anderen', tone: L ? (L.net > 0 ? 'win' : L.net < 0 ? 'loss' : '') : '', btns: [{ t: L ? 'Nächste Hand' : 'Karten geben', s: 'Blinds 10/20', main: 1, off: funds() < PK.bb || PK.busy, on: pkStartHand }] }); return; }
  const call = Math.max(0, Math.min(PK.currentBet - me.bet, me.stack)), room = r2(me.stack - call), min = PK.minRaise, pot = Math.round(total + call), act = PK.players.find(x => x.id === PK.activeId), off = !myTurn;
  dock({
    title: myTurn ? (call ? `${pkF(call)} zum Mitgehen` : 'Du bist dran') : me.folded ? 'Du bist ausgestiegen' : act ? `${act.name} überlegt` : PK.open ? 'Alle Karten liegen offen' : 'Karten kommen', sub: hand ? `Deine Hand: ${hand}${odd}` : `Pot ${pkF(total)}`,
    btns: [{ t: 'Passen', off, on: () => pkHumanAct('fold') }, { t: 'Erhöhen', s: `auf ${pkF(PK.currentBet + min)}`, off: off || room < min, on: () => pkHumanAct('raise', min) }, { t: 'Pot', s: `auf ${pkF(PK.currentBet + pot)}`, off: off || room < pot || pot <= min, on: () => pkHumanAct('raise', pot) }, { t: 'All-in', s: me.stack >= 10000 ? pkF(Math.floor(me.stack)) : pkF(me.stack), off: off || room <= 0, on: () => pkHumanAct('raise', room) }, { t: call ? 'Mitgehen' : 'Schieben', s: call ? pkF(call) : '', main: 1, off, on: () => pkHumanAct('call') }]
  });
}
