/* =====================================================================
   Besetzung: Wer arbeitet, wer spielt, wer zuschaut
   ===================================================================== */
const personMat = (c, r = .8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
const WHITE = 0xf4f0e8, BLACK = 0x17181d;
const CREW = {
  roulette: ['jean', { tint: { top: 0x74101f, sleeve: WHITE, pants: BLACK, tie: 0x0c0a0c, hair: 0x33211a }, mood: { smile: .3 } }],
  blackjack: ['amara', { tint: { top: 0x14181c, sleeve: WHITE, pants: BLACK, tie: 0xb3182f, hair: 0x1a100c }, mood: { smile: .45 }, spread: .05 }],
  baccarat: ['kenji', { tint: { top: 0x16171d, sleeve: 0x16171d, pants: BLACK, tie: 0xd9a13e, hair: 0x14100e }, mood: { smile: .2 } }],
  craps: ['isaac', { tint: { top: 0x0f4a52, sleeve: WHITE, pants: BLACK, tie: 0x0c0a0c, hair: 0x120d0b }, mood: { smile: .35 } }],
  poker: ['victor', { tint: { top: 0x22283c, sleeve: WHITE, pants: BLACK, tie: 0x8a1424, hair: 0x9a958c }, mood: { smile: .15 } }],
  wheel: ['carmen', { tint: { top: 0xa8152a, pants: 0xa8152a, shoe: 0xc8a050, hair: 0x24140f }, mood: { smile: .7 }, spread: .1, idle: 'steh2' }]
};
const FOLK = {
  Lena: ['lena', { tint: { top: 0x8f2347, pants: 0x8f2347, hair: 0xc79a5c }, mood: { smile: .35 }, spread: .08 }],
  Boris: ['boris', { tint: { top: 0x2b3a5c, sleeve: 0x2b3a5c, pants: 0x1b2234, tie: 0x7a1020, hair: 0x9a9088 }, spread: .2 }],
  Mia: ['mia', { tint: { top: 0x15604a, pants: 0x15604a, hair: 0x1a1412 }, mood: { smile: .3 }, spread: .08 }],
  Marco: ['marco', { tint: { top: 0x3c4a63, sleeve: 0x3c4a63, shirt: 0xd8c9a8, hair: 0x2a1c14 }, mood: { smile: .2 }, spread: .06 }],
  Freund: ['tom', { tint: { top: 0x2f8a63, sleeve: 0x2f8a63, hair: 0x5a3c22 }, mood: { smile: .5 } }]
};
const withOpt = (e, o) => [e[0], Object.assign({}, e[1], o, { tint: Object.assign({}, e[1].tint, o && o.tint) })];
function place(parent, e, x, y, z, r, o) { const w = withOpt(e, o || {}), p = cast(w[0], w[1]); p.position.set(x, y, z); p.rotation.y = r; parent.add(p); return p; }
/* Croupier hinter dem Tisch: Hände liegen an der Kante */
function dealerAt(t, id, x = 0, z = -1.8, r = 0) { const p = place(t.group, CREW[id], x, 0, z, r), h = p.userData.h; t.dealer = h; const y = (TOP + .1) / h.scale, e = .36 / h.scale; h.rest([.27, y, e], [-.27, y, e]); return p; }
/* Mitspieler auf dem Stuhl */
function seatAt(t, name, x, z, r) {
  const up = .25, c = makeChair(); c.position.set(x, 0, z); c.scale.y = 1.42; c.rotation.y = r; t.group.add(c);
  const p = place(t.group, FOLK[name], x, up, z, r, { idle: name === 'Marco' ? 'sitz2' : 'sitz', rate: .8, post: name === 'Marco' ? .3 : .42 }), h = p.userData.h; const y = (TOP + .1 - up) / h.scale, e = .42 / h.scale; h.rest([.17, y, e], [-.17, y, e]); h.blob.visible = false; h.seated = true; (t.seats = t.seats || {})[name] = h; return p;
}
/* ---------- Leben im Saal: wer schaut wohin, wer nippt, wer lacht ---------- */
const headAt = (h, out) => { h.bones[5].updateWorldMatrix(true, false); return out.setFromMatrixPosition(h.bones[5].matrixWorld); };
class Gaze {                                                                    // Blick wandert zwischen lohnenden Zielen
  constructor(h, list) { this.h = h; this.list = list; this.t = 0; this.v = new THREE.Vector3(); this.fn = h.look = () => { const x = this.cur; return !x ? null : x === camera ? camera.position : x.C ? headAt(x, this.v) : typeof x === 'function' ? x() : x; }; }
  tick(dt) { if ((this.t -= dt) > 0) return; this.t = 1.4 + Math.random() * 3.6; const s = this.list.reduce((a, q) => a + q[1], 0); let r = Math.random() * s; for (const q of this.list) if ((r -= q[1]) <= 0) { this.cur = q[0]; break; } }
}
const GAZE = new Map();
const gaze = (h, list) => { const g = new Gaze(h, list); g.t = Math.random() * 2; g.cur = list[0][0]; GAZE.set(h, g); return g; };
function castLife() {
  for (const d of tableDefs) {
    const t = tables[d.id], mid = toWorld(d, [0, TOP, .1]), S = Object.values(t.seats || {}); t.mid = mid; if (t.dealer) gaze(t.dealer, [[camera, 5], [mid, 2], ...S.map(s => [s, .6])]);
    for (const s of S) gaze(s, [[mid, 3], [camera, 2], ...(t.dealer ? [[t.dealer, 1.4]] : []), ...S.filter(x => x !== s).map(x => [x, .7])]);
  }
  const G = hall.guests, pair = (a, b, c) => { gaze(G[a], [[G[b], 5], [c || G[b], 1.5]]); gaze(G[b], [[G[a], 5], [c || G[a], 1.5]]); }; pair(0, 1, tables.roulette.mid); pair(4, 5, tables.slots.mid); const W = toWorld(defOf('wheel'), [0, 2.4, -1.2]); gaze(G[2], [[W, 4], [G[3], 1]]); gaze(G[3], [[W, 3], [G[2], 2]]); gaze(G[6], [[tables.craps.mid, 2], [tables.roulette.mid, 2], [camera, 1]]); gaze(G[7], [[tables.slots.mid, 3]]); if (G[10]) { gaze(G[9], [[G[10], 4], [G[8], 1]]); gaze(G[10], [[G[9], 5]]); }
}
let lifeT = 3;
function updateCast(dt) {
  if (activeScene !== hall) return; for (const g of GAZE.values()) g.tick(dt);
  if ((lifeT -= dt) < 0 && hall.guests) { lifeT = rnd(2.2, 5); const h = pick(hall.guests); if (!h.one && !h.top) { if (h.o.glass) h.act('trink', { from: .4, rate: 1 }); else if (Math.random() < .5) { h.act('lach', { max: .8 }); h.setMood({ smile: 1, open: .35 }, 3.5); } else h.say(rnd(1.5, 3.5)); } }
}
/* Reaktionen am aktiven Tisch */
function crewReact(kind) {
  const t = tables[activeGame]; if (!t) return; const d = t.dealer, S = Object.values(t.seats || {}).filter(h => h.g.visible && h.g.parent.visible);
  if (kind === 'big') { if (d) { d.act('klatsch', { to: 4.4, max: .95 }); d.setMood({ smile: 1, up: .4 }, 5); } for (const h of S) { h.act(Math.random() < .6 ? 'klatsch' : 'jubel', { to: 4 }); h.setMood({ smile: 1, open: .3 }, 5); } for (const g of hall.guests) if (Math.random() < .5) { g.play(Math.random() < .5 ? 'jubel' : 'klatsch', { to: 4 }); g.setMood({ smile: 1, open: .4 }, 5); } }
  else if (kind === 'win') { if (d) d.setMood({ smile: .85, up: .3 }, 2.6); for (const h of S) if (Math.random() < .5) h.setMood({ smile: .8 }, 2.4); }
  else if (kind === 'lose') { if (d) d.setMood({ up: .5, smile: 0 }, 2.2); for (const h of S) if (Math.random() < .35) h.setMood({ smile: .7 }, 2); }
}
