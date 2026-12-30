// Detailstufen: liest Rohdaten, vereinfacht je Körperzone und schreibt Indexlisten
import fs from 'fs'; import { MeshoptSimplifier as S, MeshoptEncoder as E } from '/tmp/claude-0/s/761351522081/scratchpad/npm/node_modules/meshoptimizer/index.js';
await S.ready; await E.ready; S.useExperimentalFeatures = true;
const f = process.argv[2], H = JSON.parse(fs.readFileSync(f + '.json')), B = fs.readFileSync(f + '.raw'), ab = B.buffer.slice(B.byteOffset, B.byteOffset + B.length);
const nv = H.nv, P = new Float32Array(ab, 0, nv * 3), A = new Float32Array(ab, nv * 12, nv * 6); let o = nv * 36; const res = { lods: [] };
const groups = H.groups.map(g => { const i = new Uint32Array(ab, o, g.n); o += g.n * 4; return { ...g, i }; });
// Dreiecke so ordnen, dass Nachbarn aufeinander folgen (gierig über gemeinsame Punkte)
function remapOf(ix) {
  const n = ix.length / 3, adj = new Map(); for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) { const v = ix[t * 3 + k]; (adj.get(v) || adj.set(v, []).get(v)).push(t); }
  const done = new Uint8Array(n), out = new Uint32Array(ix.length); let o = 0, seed = 0; const st = [];
  const emit = t => { done[t] = 1; for (let k = 0; k < 3; k++) { const v = ix[t * 3 + k]; out[o++] = v; st.push(v); } };
  while (o < ix.length) { let t = -1; while (st.length && t < 0) { const v = st[st.length - 1], a = adj.get(v); while (a.length && done[a[a.length - 1]]) a.pop(); if (a.length) t = a.pop(); else st.pop(); } if (t < 0) { while (done[seed]) seed++; t = seed; } emit(t); }
  return out;
}
for (let L = 0; L < 3; L++) {
  const all = [];
  for (const g of groups) {
    const want = Math.max(6, Math.round(g.t[L]) * 3); if (g.t[L] < 1) continue;
    let r = g.i, e = 0; if (want < g.n) [r, e] = S.simplifyWithAttributes(g.i, P, 3, A, 6, [.5, .5, .5, 1.2, 1.2, .3], null, want, g.e?.[L] ?? .5, g.name === 'haar' ? [] : ['Prune']);
    // Das Kürzen ganzer Inseln darf niemandem die Kleidung nehmen
    if (r.length < Math.min(want, g.n) * .45) { [r, e] = S.simplifyWithAttributes(g.i, P, 3, A, 6, [.5, .5, .5, 1.2, 1.2, .3], null, want, 1, []); if (r.length < Math.min(want, g.n) * .45) r = S.simplifySloppy(g.i, P, 3, null, want, 1)[0]; }
    if (L === 2 && r.length > want * 1.6) { const q = S.simplifySloppy(g.i, P, 3, null, want, .9); r = q[0]; }
    if (r.length >= 9) { r = remapOf(new Uint32Array(r)); }
    all.push(...r);
  }
  res.lods.push(all); (res.z = res.z || []).push(all.length);
}
// Punkte in Reihenfolge der ersten Verwendung, Dreiecke cachefreundlich
let idx = new Uint32Array(res.lods.flat()); const l0 = new Uint32Array(res.lods[0]); E.reorderMesh ? 0 : 0;
fs.writeFileSync(f + '.lod', JSON.stringify(res.lods)); console.log(H.name, 'Punkte', nv, 'Dreiecke', res.lods.map(l => l.length / 3).join(' / '));
