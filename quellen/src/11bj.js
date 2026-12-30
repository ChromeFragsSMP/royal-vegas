/* =====================================================================
   BLACKJACK – Dealer steht ab 17, Verdoppeln, Teilen, Blackjack 3 zu 2
   ===================================================================== */
const BJ = { bet: 25, phase: 'idle', busy: false, epoch: 0, roundEp: 0, activeSeat: null, resolve: null, dealer: null, seats: [], cards: [], deck: [], last: null, shoe: [.94, 1.02, -1.08] };
const BJ_RES = { win: ['gewinnt', 'win'], lose: ['verliert', 'loss'], push: ['Gleichstand', 'push'], bust: ['überkauft', 'loss'], blackjack: ['Blackjack', 'win'] };
//@@ 2344 2353
GAMES.blackjack = {
  build(t) {
    const g = t.group; BJ.table = t;
    const add = (n, x, z, r) => { const p = seatAt(t, n, x, z, r); addNameTag(p, n, 1.62); return p; }; dealerAt(t, 'blackjack');
    BJ.people = { lena: add('Lena', -2.36, -.72, 1.2), marco: add('Marco', 2.36, -.72, -1.2), freund: add('Freund', 2.36, -.72, -1.2) };
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(.38, .16, .5), darkWoodMat); shoe.position.set(1.02, TOP + .085, -1.14); shoe.rotation.y = -.5; shoe.castShadow = true; g.add(shoe);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(.4, .025, .04), goldMat); lip.position.set(1.02 - .12, TOP + .16, -1.14 + .22); lip.rotation.y = -.5; g.add(lip);
    for (let i = 0; i < 6; i++) chipStack(g, [1000, 500, 100, 25, 10, 5][i] * 8, -1.42 + (i % 3) * .2, -.98 + Math.floor(i / 3) * .2, 1, 8);
  },
  enter(t) { BJ.table = t; bjSetup(); bjRender(); },
  leave() {
    BJ.epoch++;
    if (BJ.busy) { const back = BJ.seats.reduce((s, x) => s + (x.human ? x.bet : 0), 0); if (back) { addMoney(back); toast(`Runde abgebrochen, ${fmt(back)} zurück.`); } }
    BJ.busy = false; if (BJ.resolve) { const r = BJ.resolve; BJ.resolve = null; r('stand'); } BJ.activeSeat = null; BJ.phase = 'idle';
  }
};
const bjDead = () => BJ.roundEp !== BJ.epoch;
const bjSeat = (id, name, human, x, z, bx, bz) => ({ id, name, human, x, z, bx, bz, cards: [], meshes: [], bet: 0, status: '', result: '', done: false });
function bjSetup() {
  bjClear();
  BJ.seats = [bjSeat('you', state.name || 'Du', true, 0, .74, -.42, 1.12), bjSeat('bot1', 'Lena', false, -1.3, .18, -1.32, .62), state.friend ? bjSeat('friend', 'Freund', true, 1.3, .18, 1.32, .62) : bjSeat('bot2', 'Marco', false, 1.3, .18, 1.32, .62)];
  BJ.dealer = Object.assign(bjSeat('dealer', 'Dealer', false, 0, -.72), { hidden: true });
  BJ.people.marco.visible = !state.friend; BJ.people.freund.visible = state.friend;
  BJ.phase = 'idle'; BJ.busy = false; BJ.activeSeat = null; BJ.resolve = null; BJ.last = null; BJ.epoch++;
}
function bjClear() { if (BJ.table) clearMeshList(BJ.table.group, BJ.cards); for (const s of BJ.seats) s.meshes = []; if (BJ.dealer) BJ.dealer.meshes = []; }
function bjLayout(s, dur = .42) {
  const n = s.cards.length, sp = s === BJ.dealer && n === 2 ? .38 : n > 5 ? .13 : .17;
  s.meshes.forEach((m, i) => animPos(m, new THREE.Vector3(s.x + (i - (n - 1) / 2) * sp, TOP + .008 + i * .004, s.z + i * .012), dur, m.userData.tilt, null, i === n - 1 && dur > .3 ? .16 : 0));
}
async function bjDealTo(s, down = false) {
  const c = BJ.deck.pop(); s.cards.push(c); deal(BJ.table, BJ.shoe, [s.x, TOP + .04, s.z]);
  const m = makeCardMesh(c, !down); m.position.set(...BJ.shoe); m.rotation.z = -.5; m.userData.tilt = rnd(-.035, .035);
  BJ.table.group.add(m); BJ.cards.push(m); s.meshes.push(m); bjLayout(s); sfx('card'); await wait(300);
}
function bjReveal() { if (!BJ.dealer.hidden) return; BJ.dealer.hidden = false; if (BJ.dealer.meshes[1]) { setCardFace(BJ.dealer.meshes[1], true); sfx('flip'); BJ.table.dealer.reach(toWorld(BJ.table.def, [.2, TOP + .06, -.82]), { up: .16, hold: .12, down: .3 }); } }
function bjAct(a) { const r = BJ.resolve; if (BJ.phase !== 'play' || !r) return; BJ.resolve = null; r(a); }
async function bjStart() {
  if (BJ.busy) return;
  BJ.seats = BJ.seats.filter(s => !s.split);
  const humans = BJ.seats.filter(s => s.human), cost = BJ.bet * humans.length;
  if (BJ.bet < 1 || !takeMoney(cost)) { toast(`Für diese Runde brauchst du ${fmt(cost)}.`, 'loss'); sfx('lose'); return; }
  cue('bet', 'blackjack', cost); BJ.busy = true; BJ.roundEp = ++BJ.epoch; BJ.phase = 'play'; BJ.last = null; bjClear(); BJ.deck = makeDeck(4);
  const you = BJ.seats[0]; you.x = 0; you.bx = -.42;
  for (const s of [...BJ.seats, BJ.dealer]) Object.assign(s, { cards: [], meshes: [], status: '', result: '', done: false, bet: s.human ? BJ.bet : s === BJ.dealer ? 0 : pick([10, 25, 50, 100]) });
  BJ.dealer.hidden = true; bjRender();
  for (let r = 0; r < 2; r++) for (const s of [...BJ.seats, BJ.dealer]) { await bjDealTo(s, r === 1 && s === BJ.dealer); if (bjDead()) return; bjRender(); }
  await wait(250); if (bjDead()) return;
  if (isBlackjack(BJ.dealer.cards)) { bjReveal(); bjRender(); await wait(700); if (!bjDead()) bjSettle(); return; }
  for (const s of BJ.seats) {                                                   // geteilte Hände rücken während der Schleife nach
    if (!s.split && isBlackjack(s.cards)) { s.done = true; s.result = 'blackjack'; bjRender(); if (s.human) { dsay('blackjack', 'bj_bj', { prio: 3 }); sfx('wow'); } await wait(s.human ? 900 : 350); }
    else if (s.human) await bjHuman(s); else await bjBot(s);
    if (bjDead()) return;
  }
  BJ.activeSeat = BJ.dealer; bjRender(); await wait(350); if (bjDead()) return;
  bjReveal(); bjRender(); await wait(550);
  while (!bjDead() && bjValue(BJ.dealer.cards) < 17 && BJ.seats.some(s => s.result !== 'bust' && s.result !== 'blackjack')) { await bjDealTo(BJ.dealer); if (bjDead()) return; bjRender(); await wait(350); }
  if (!bjDead()) bjSettle();
}
const bjCanSplit = s => s && s.human && !s.split && !s.wasSplit && s.cards.length === 2 && cardVal(s.cards[0]) === cardVal(s.cards[1]) && funds() >= s.bet;
async function bjSplit(s) {
  takeMoney(s.bet);
  const n = bjSeat(s.id + '2', s.name, true, s.x, s.z, s.bx, s.bz), d = s.id === 'you' ? .5 : .24; n.split = true; n.bet = s.bet;
  n.cards.push(s.cards.pop()); n.meshes.push(s.meshes.pop()); s.wasSplit = true;
  n.x = s.x + d; s.x -= d; if (s.id === 'you') { s.bx = -.42; n.bx = .42; } else n.bx = s.bx - .24;
  BJ.seats.splice(BJ.seats.indexOf(s) + 1, 0, n); bjLayout(s, .3); bjLayout(n, .3); sfx('chips'); dsay('blackjack', 'bj_split'); bjRender(); await wait(320);
  await bjDealTo(s); if (bjDead()) return; await bjDealTo(n); bjRender();
}
async function bjHuman(s) {
  BJ.activeSeat = s; tableZoom('blackjack', true, .6);
  for (let first = true; !s.done; first = false) {
    const v = bjValue(s.cards); if (v >= 21) break; cue('bjTurn', v, first);
    const p = new Promise(r => { BJ.resolve = r; }); bjRender(); const a = await p; if (bjDead()) return;
    if (a === 'hit') await bjDealTo(s);
    else if (a === 'split') await bjSplit(s);
    else if (a === 'double') { takeMoney(s.bet); s.bet *= 2; s.dbl = true; sfx('chips'); dsay('blackjack', 'bj_dbl'); await bjDealTo(s); s.done = true; }
    else s.done = true;
    if (bjDead()) return;
  }
  s.done = true; if (bjValue(s.cards) > 21) { s.result = 'bust'; dsay('blackjack', 'bj_bust', { prio: 3 }); } BJ.activeSeat = null; bjRender(); await wait(260);
}
async function bjBot(s) {
  BJ.activeSeat = s; bjRender();
  const up = cardVal(BJ.dealer.cards[0]);
  while (true) { await wait(430); if (bjDead()) return; const v = bjValue(s.cards); if (v >= 17 || (v >= 13 && up <= 6)) break; await bjDealTo(s); if (bjDead()) return; bjRender(); }
  if (bjValue(s.cards) > 21) s.result = 'bust'; s.done = true; BJ.activeSeat = null; bjRender();
}
function bjSettle() {
  const dv = bjValue(BJ.dealer.cards), dbj = isBlackjack(BJ.dealer.cards); let ret = 0, bet = 0; const tags = [];
  for (const s of BJ.seats) {
    const v = bjValue(s.cards), bj = isBlackjack(s.cards) && !s.split && !s.wasSplit;
    s.result = v > 21 ? 'bust' : bj ? (dbj ? 'push' : 'blackjack') : dbj ? 'lose' : dv > 21 || v > dv ? 'win' : v === dv ? 'push' : 'lose';
    if (!s.human) continue;
    bet += s.bet; ret += { blackjack: s.bet * 2.5, win: s.bet * 2, push: s.bet }[s.result] || 0; if (s.result === 'blackjack') tags.push('bj'); if (s.dbl && s.result === 'win') tags.push('dbl');
  }
  for (const s of BJ.seats) s.wasSplit = false;
  ret = r2(ret); if (ret) addMoney(ret);
  BJ.last = { dv, dbj, net: r2(ret - bet) }; BJ.phase = 'idle'; BJ.busy = false; BJ.activeSeat = null; BJ.resolve = null;
  const allBust = BJ.seats.every(s => !s.human || s.result === 'bust'); if (!allBust) cue('bjDone', dv, dbj, r2(ret - bet)); roundDone('blackjack', bet, ret, tags); bjRender(); tableZoom('blackjack', false, .8); brokeSoon('blackjack');
}
function bjRender() {
  const t = BJ.table; if (!t || activeGame !== 'blackjack') return;
  uiReset(); clearGroup(t.uiGroup); const g = t.uiGroup, d = BJ.dealer, play = BJ.phase === 'play', act = BJ.activeSeat;
  if (d.cards.length) tag(g, d.hidden ? String(bjValue(d.cards.slice(0, 1))) : dvText(d), -.62, TOP + .1, -.72, d.hidden ? 'plain' : act === d ? 'on' : 'plain', .2);
  for (const s of BJ.seats) {
    const human = s.human;
    if (s.bet && (play || BJ.last)) chipStack(g, s.bet, s.bx, s.bz);
    else if (human && BJ.bet) chipStack(g, BJ.bet, s.bx, s.bz);
    if (!s.cards.length) continue;
    const r = !play && BJ_RES[s.result] || s.result === 'bust' && BJ_RES.bust || s.result === 'blackjack' && BJ_RES.blackjack;
    tag(g, dvText(s) + (r ? ' ' + r[0] : ''), s.x, TOP + .16, s.z - .36, r ? r[1] : act === s ? 'on' : 'plain', human ? .19 : .16);
  }
  const humans = BJ.seats.filter(s => s.human && !s.split).length, cost = BJ.bet * humans, l = BJ.last;
  if (play) {
    const my = act && act.human && !act.done && BJ.resolve, v = act && act.cards.length ? bjValue(act.cards) : 0;
    dock({
      title: my ? `${act.id === 'friend' || act.id === 'friend2' ? 'Dein Freund' : 'Deine Hand'}: ${v}` : act === d ? 'Der Dealer zieht' : act ? `${act.name} überlegt` : 'Karten kommen',
      sub: my ? `Dealer zeigt ${cardVal(d.cards[0])}${act.split || act.wasSplit ? ', geteilte Hand' : ''}` : `Einsatz ${fmt(BJ.seats.reduce((a, s) => a + (s.human ? s.bet : 0), 0))}`,
      btns: [{ t: 'Teilen', off: !my || !bjCanSplit(act), on: () => bjAct('split') }, { t: 'Doppeln', off: !my || act.cards.length !== 2 || funds() < act.bet, on: () => bjAct('double') }, { t: 'Halten', off: !my, on: () => bjAct('stand') }, { t: 'Ziehen', main: 1, off: !my, on: () => bjAct('hit') }]
    });
  } else {
    if (cost > funds()) BJ.bet = Math.max(0, Math.floor(funds() / humans));
    const max = Math.floor(funds() / humans);
    dock({
      title: l ? (l.net > 0 ? `Gewonnen: ${sgn(l.net)}` : l.net < 0 ? `Verloren: ${fmt(l.net)}` : 'Gleichstand, Einsatz zurück') : 'Setz deinen Einsatz',
      sub: l ? (l.dbj ? 'Der Dealer hatte Blackjack' : `Dealer ${l.dv > 21 ? 'überkauft mit ' : 'steht bei '}${l.dv}`) : 'Jeder Chip kommt auf den Stapel', tone: l ? (l.net > 0 ? 'win' : l.net < 0 ? 'loss' : '') : '',
      chips: { v: rack([1, 5, 10, 25, 100]), on: v => { if (BJ.bet + v > max) { toast(`Mehr als ${fmt(max)} ist auch mit Kredit nicht drin.`, 'loss'); return; } BJ.bet += v; bjRender(); } },
      btns: [{ t: 'Leeren', off: !BJ.bet, on: () => { BJ.bet = 0; bjRender(); } }, { t: 'Geben', s: `${fmt(BJ.bet * humans)}`, main: 1, off: BJ.bet < 1 || BJ.bet * humans > funds(), on: bjStart }]
    });
  }
}
function dvText(s) { return isBlackjack(s.cards) && !s.split && !s.wasSplit ? '21' : String(bjValue(s.cards)); }
