/* =====================================================================
   BACCARAT – Spieler, Bank, Gleich; auch mehrere Felder zugleich
   ===================================================================== */
//@@ 2716 2716
const BAC_NAMES = { player: 'Spieler', banker: 'Bank', tie: 'Gleich' };
const BAC = { chip: 25, bets: { player: 0, banker: 0, tie: 0 }, lastBets: null, busy: false, epoch: 0, p: [], b: [], cards: [], deck: [], result: null, history: [] };
//@@ 2721 2722
const bacSum = b => b.player + b.banker + b.tie;
GAMES.baccarat = {
  build(t) {
    const g = t.group; BAC.table = t;
    dealerAt(t, 'baccarat');
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(.38, .16, .5), darkWoodMat); shoe.position.set(1.02, TOP + .085, -1.16); shoe.rotation.y = -.5; shoe.castShadow = true; g.add(shoe);
    for (let i = 0; i < 5; i++) chipStack(g, [1000, 500, 100, 25, 5][i] * 8, -1.66 + (i % 2) * .19, -.85 + Math.floor(i / 2) * .19, 1, 8);
  },
  enter(t) { BAC.table = t; BAC.p = []; BAC.b = []; BAC.result = null; clearMeshList(t.group, BAC.cards); bacRender(); },
  leave() {
    BAC.epoch++; const back = bacSum(BAC.bets); if (back) { addMoney(back); toast(`Baccarat: ${fmt(back)} Einsatz zurück.`); }
    BAC.bets = { player: 0, banker: 0, tie: 0 }; BAC.busy = false; BAC.p = []; BAC.b = []; clearMeshList(BAC.table.group, BAC.cards);
  }
};
async function bacOne(side) {
  const c = BAC.deck.pop(), a = BAC[side], i = a.length; a.push(c);
  const m = makeCardMesh(c, true); m.position.set(.94, 1.02, -1.1); m.rotation.z = -.5; deal(BAC.table, [.94, 1.02, -1.1], [(side === 'p' ? -.78 : .78) + (i - 1) * .38, TOP + .04, -.42]); BAC.table.group.add(m); BAC.cards.push(m);
  animPos(m, new THREE.Vector3((side === 'p' ? -.78 : .78) + (i - 1) * .38, TOP + .01, -.42), .42, i === 2 ? Math.PI / 2 * (side === 'p' ? 1 : -1) * 0 + .06 : rnd(-.03, .03), null, .16);
  sfx('card'); await wait(430);
}
function bacPlace(k) { if (BAC.busy) return; if (!takeMoney(BAC.chip)) { toast('So weit reicht dein Kredit nicht mehr.', 'loss'); sfx('lose'); return; } if (BAC.result) { BAC.result = null; BAC.p = []; BAC.b = []; clearMeshList(BAC.table.group, BAC.cards); } BAC.bets[k] += BAC.chip; sfx('chip'); bacRender(); }
async function bacDeal() {
  const bet = bacSum(BAC.bets); if (BAC.busy || !bet) return;
  cue('bet', 'baccarat', bet); BAC.busy = true; BAC.result = null; BAC.lastBets = { ...BAC.bets }; clearMeshList(BAC.table.group, BAC.cards); BAC.deck = makeDeck(8); BAC.p = []; BAC.b = [];
  const ep = ++BAC.epoch, dead = () => ep !== BAC.epoch; bacRender(); tableZoom('baccarat', true, .7);
  for (const s of ['p', 'b', 'p', 'b']) { await bacOne(s); if (dead()) return; bacRender(); }
  await wait(350); if (dead()) return;
  const natural = bacTotal(BAC.p) >= 8 || bacTotal(BAC.b) >= 8; let third = null;
  if (!natural && bacTotal(BAC.p) <= 5) { dsay('baccarat', 'bac_3'); await bacOne('p'); if (dead()) return; third = bacVal(BAC.p[2]); bacRender(); await wait(300); if (dead()) return; }
  const bv0 = bacTotal(BAC.b), draw = !natural && (third === null ? bv0 <= 5 : bv0 <= 2 || (bv0 < 7 && (BAC_THIRD[bv0] || []).includes(third)));
  if (draw) { await bacOne('b'); if (dead()) return; bacRender(); await wait(300); if (dead()) return; }
  const pv = bacTotal(BAC.p), bv = bacTotal(BAC.b), out = pv > bv ? 'player' : bv > pv ? 'banker' : 'tie', B = BAC.bets;
  const ret = r2(out === 'tie' ? B.tie * 9 + B.player + B.banker : out === 'player' ? B.player * 2 : B.banker * 1.95);
  if (ret) addMoney(ret);
  BAC.result = { out, pv, bv, net: r2(ret - bet) }; BAC.history.unshift(out); BAC.history.length = Math.min(14, BAC.history.length); BAC.bets = { player: 0, banker: 0, tie: 0 }; BAC.busy = false;
  cue('bacDone', pv, bv, out); roundDone('baccarat', bet, ret, out === 'tie' && B.tie ? [out, 'tiehit'] : [out]); bacRender(); await wait(900); if (!dead()) tableZoom('baccarat', false, .8); brokeSoon('baccarat');
}
function bacRender() {
  const t = tables.baccarat; if (!t || activeGame !== 'baccarat') return;
  uiReset(); clearGroup(t.uiGroup); const g = t.uiGroup, R = BAC.result, sum = bacSum(BAC.bets);
  for (const [s, k, x] of [['p', 'player', -.78], ['b', 'banker', .78]]) if (BAC[s].length) tag(g, `${BAC_NAMES[k]} ${bacTotal(BAC[s])}`, x, TOP + .05, .17, R ? (R.out === k ? 'win' : R.out === 'tie' ? 'push' : 'off') : 'plain', .2);
  for (const [k, x, w] of [['player', -1.0, .98], ['tie', 0, .86], ['banker', 1.0, .98]]) { field(g, x, .72, w, .56, BAC.busy ? null : () => bacPlace(k), BAC.bets[k] > 0 || R && R.out === k); chipStack(g, BAC.bets[k], x + w * .32, .84); }
  const lb = BAC.lastBets;
  dock({
    title: BAC.busy ? 'Karten kommen' : R ? `${R.out === 'tie' ? 'Gleichstand' : BAC_NAMES[R.out] + ' gewinnt'}, ${R.pv} zu ${R.bv}` : sum ? `Einsatz ${fmt(sum)}` : 'Wer kommt näher an die 9?',
    sub: R ? `Runde: ${sgn(R.net)}` : BAC.busy ? `Einsatz ${fmt(sum)}` : 'Chip wählen, dann auf ein Feld tippen', tone: R ? (R.net > 0 ? 'win' : R.net < 0 ? 'loss' : '') : '',
    extra: BAC.history.slice(0, 11).map(h => `<span class="num" style="background:${{ player: '#1d5fae', banker: '#c2203a', tie: '#14794a' }[h]}">${{ player: 'S', banker: 'B', tie: 'G' }[h]}</span>`).join(''),
    chips: { v: rack([5, 10, 25, 50, 100]), sel: BAC.chip, off: BAC.busy, on: v => { BAC.chip = v; bacRender(); } },
    btns: [{ t: 'Leeren', off: BAC.busy || !sum, on: () => { addMoney(sum); BAC.bets = { player: 0, banker: 0, tie: 0 }; bacRender(); } },
      { t: 'Nochmal', s: lb ? fmt(bacSum(lb)) : '', off: BAC.busy || sum || !lb || funds() < bacSum(lb), on: () => { takeMoney(bacSum(lb)); BAC.bets = { ...lb }; sfx('chip'); bacDeal(); } },
      { t: 'Geben', main: 1, off: BAC.busy || !sum, on: bacDeal }]
  });
}
