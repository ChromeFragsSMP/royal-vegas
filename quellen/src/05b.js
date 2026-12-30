function addNameTag(group, text, y = headTop(group) / group.scale.y + .16) { const s = makeLabelSprite(text, { h: .17 }); s.position.set(0, y, 0); s.userData.name3d = true; group.add(s); let t = group; while (t && !t.userData.tableId) t = t.parent; NAMES.push([s, t && t.userData.tableId]); return s; }
const NAMES = [];
/* Polstersessel mit gebogener Lehne, Knopfheftung und Messingfüßen */
const chairMat = new THREE.MeshStandardMaterial({ color: 0x6a1420, roughness: .46, metalness: 0, envMapIntensity: .8 });
function makeChair() {
  const g = new THREE.Group(), add = (ge, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
  const slab = (k, w, h, d, r) => geo(k, () => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, 4.712); s.absarc(a, -b, r, 4.712, 6.283); const e = new THREE.ExtrudeGeometry(s, { depth: d - .05, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 3, curveSegments: 6 }); e.translate(0, 0, -(d - .05) / 2); return e; });
  const back = geo('chBack', () => {                                            // Lehne: umschließt den Rücken im Bogen
    const n = 22, m = 7, P = [], I = []; for (const side of [0, 1]) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const a = (i / n - .5) * 2.5, v = j / m, top = .5 - .16 * Math.pow(Math.abs(a / 1.25), 2.2), rr = .29 + (side ? .055 : 0) + Math.sin(v * Math.PI) * (side ? .012 : -.014); P.push(Math.sin(a) * rr * 1.02, v * top, -Math.cos(a) * rr + .03); }
    const o = (n + 1) * (m + 1), id = (s, i, j) => s * o + i * (m + 1) + j; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { I.push(id(0, i, j), id(0, i, j + 1), id(0, i + 1, j), id(0, i + 1, j), id(0, i, j + 1), id(0, i + 1, j + 1), id(1, i, j), id(1, i + 1, j), id(1, i, j + 1), id(1, i + 1, j), id(1, i + 1, j + 1), id(1, i, j + 1)); }
    for (let i = 0; i < n; i++) I.push(id(0, i, m), id(1, i, m), id(0, i + 1, m), id(0, i + 1, m), id(1, i, m), id(1, i + 1, m)); for (const i of [0, n]) for (let j = 0; j < m; j++) I.push(...(i ? [id(0, i, j), id(0, i, j + 1), id(1, i, j), id(1, i, j), id(0, i, j + 1), id(1, i, j + 1)] : [id(0, i, j), id(1, i, j), id(0, i, j + 1), id(1, i, j), id(1, i, j + 1), id(0, i, j + 1)]));
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); return q; });
  add(slab('chSeat', .5, .46, .13, .12), chairMat, 0, .47, 0, -Math.PI / 2); add(back, chairMat, 0, .44, 0); const rim = add(geo('chRim', () => new THREE.TorusGeometry(.262, .011, 6, 30)), goldMat, 0, .405, 0, Math.PI / 2); rim.scale.set(1, .94, 1);
  for (const [x, z] of [[-.19, -.17], [.19, -.17], [-.19, .17], [.19, .17]]) add(geo('chLeg', () => new THREE.CylinderGeometry(.02, .012, .4, 10)), goldMat, x, .2, z).rotation.set(z * .5, 0, -x * .5);
  return g;
}
/* =====================================================================
   Klickbares am Tisch: Felder, Chips, Hebel
   ===================================================================== */
const UI = { items: [], hovered: null };
function clearGroup(group) {
  if (!group) return;
  while (group.children.length) {
    const c = group.children[group.children.length - 1]; group.remove(c);
    c.traverse(o => {
      if (o.geometry && !o.geometry.userData.shared && !o.isSprite) o.geometry.dispose();
      if (o.material) for (const m of [].concat(o.material)) if (!m.userData.shared) { if (o.isSprite && m.map) m.map.dispose(); m.dispose(); }
    });
  }
}
function uiReset() { UI.hovered = null; UI.items = []; canvas.style.cursor = ''; }
function uiAdd(obj, onClick, hl) { obj.userData.ui = { onClick, hl }; UI.items.push(obj); return obj; }
const raycaster = new THREE.Raycaster(), pointerV = new THREE.Vector2();
function aim(x, y) { pointerV.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); raycaster.setFromCamera(pointerV, camera); }
function uiPick(x, y) {
  if (!UI.items.length) return null;
  aim(x, y); for (const it of UI.items) it.updateMatrixWorld(true);
  for (const h of raycaster.intersectObjects(UI.items, true)) { let o = h.object; while (o && !o.userData.ui) o = o.parent; if (o) return { obj: o, hit: h }; }
  return null;
}
function uiHover(obj) {
  if (UI.hovered === obj) return;
  const set = (o, on) => { if (o && o.userData.ui.hl) o.userData.ui.hl.opacity = on ? .2 : o.userData.ui.rest || 0; };
  set(UI.hovered, false); UI.hovered = obj; set(obj, true); canvas.style.cursor = obj ? 'pointer' : '';
}
function uiHandleClick(e) {
  const p = uiPick(e.clientX, e.clientY); if (!p) return false;
  try { p.obj.userData.ui.onClick(p.obj, p.hit); } catch (err) { console.error(err); }
  return true;
}
/* Einsatzfeld: unsichtbare Fläche auf dem gemalten Filz, leuchtet bei Berührung oder wenn gewählt */
function field(g, x, z, w, d, onClick, active) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: active ? .1 : 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + .004, z); g.add(m);
  if (onClick) { uiAdd(m, onClick, mat); m.userData.ui.rest = active ? .1 : 0; }
  return m;
}

/* ---------- Chips ---------- */
const chipMats = {};
function chipMat(v) {
  if (chipMats[v]) return chipMats[v];
  const [a, b] = CHIPCSS[v];
  const top = makeTex(256, 256, g => {
    g.translate(128, 128); g.fillStyle = a; g.beginPath(); g.arc(0, 0, 128, 0, 7); g.fill();
    g.fillStyle = b; for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 128, -.17, .17); g.fill(); g.restore(); }
    g.fillStyle = a; g.beginPath(); g.arc(0, 0, 96, 0, 7); g.fill();
    g.strokeStyle = b; g.lineWidth = 3; g.setLineDash([9, 7]); g.beginPath(); g.arc(0, 0, 88, 0, 7); g.stroke();
    g.fillStyle = '#f8eedb'; g.beginPath(); g.arc(0, 0, 74, 0, 7); g.fill();
    g.fillStyle = '#2a1210'; g.font = `700 ${v >= 1000 ? 82 : v >= 100 ? 84 : 98}px ${F_SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v >= 1000 ? v / 1000 + 'K' : v, 0, 7);
  });
  const side = makeTex(512, 16, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < 8; i++) g.fillRect(i * 64 - 14, 0, 28, h); });
  const mk = map => { const m = new THREE.MeshStandardMaterial({ map, roughness: .5, color: 0xdcdcdc, envMapIntensity: .7 }); m.userData.shared = true; return m; };
  return chipMats[v] = { top: mk(top), side: mk(side) };
}
const CHIP_R = .085, CHIP_H = .024;
const chipSideGeo = new THREE.CylinderGeometry(CHIP_R, CHIP_R, CHIP_H, 28, 1, true), chipTopGeo = new THREE.CircleGeometry(CHIP_R, 28);
chipTopGeo.rotateX(-Math.PI / 2); chipTopGeo.translate(0, CHIP_H / 2, 0); chipSideGeo.userData.shared = chipTopGeo.userData.shared = true;
function makeChip(v) {
  const g = new THREE.Group(), m = chipMat(v), s = new THREE.Mesh(chipSideGeo, m.side), t = new THREE.Mesh(chipTopGeo, m.top);
  s.castShadow = true; g.add(s, t); return g;
}
/* Betrag als Chipstapel */
function chipStack(parent, amount, x, z, scale = 1, max = 9) {
  if (amount <= 0) return null;
  const g = new THREE.Group(); let rest = Math.max(1, Math.round(amount)); const list = [];
  for (const v of [1000, 500, 100, 25, 10, 5, 1]) while (rest >= v && list.length < max) { list.push(v); rest -= v; }
  list.forEach((v, i) => { const c = makeChip(v); c.position.set(Math.sin(i * 7) * .005, CHIP_H * (i + .5), Math.cos(i * 5) * .005); c.rotation.y = Math.sin(i * 3) * .22; g.add(c); });
  g.position.set(x, TOP + .002, z); g.scale.setScalar(scale); parent.add(g); g.userData.h = list.length * CHIP_H * scale; return g;
}

/* =====================================================================
   Tische: Superellipse mit Lederwulst, Lackzarge und bemaltem Filz
   ===================================================================== */
const GAMES = {}, tables = {}, TOP = .85;
function sePts(a, b, n, seg = 96) {
  const p = []; for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); p.push([a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]); }
  return p;
}
function seRing(a, b, n, r, y, mat) { const c = new THREE.CatmullRomCurve3(sePts(a, b, n, 72).map(p => new THREE.Vector3(p[0], y, p[1])), true); return new THREE.Mesh(new THREE.TubeGeometry(c, 144, r, 10, true), mat); }
function seSolid(a, b, n, y0, y1, k0, mat) {      // Zarge, nach unten verjüngt
  const p = sePts(a, b, n), P = [], U = [], I = [], N = p.length;
  for (let i = 0; i <= N; i++) { const q = p[i % N]; P.push(q[0] * k0, y0, q[1] * k0, q[0], y1, q[1]); U.push(i / N * 10, 0, i / N * 10, 1); if (i < N) { const o = i * 2; I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}
const FELTW = Math.min(screen.width, screen.height) < 720 ? 1536 : 2048;
/* Zeichenhilfe: Filz wird in Metern bemalt, Ursprung Tischmitte, z zum Spieler */
function feltTex(a, b, color, fn) {
  const S = FELTW / (2 * a);
  return makeTex(FELTW, Math.round(2 * b * S), (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    const d = g.createRadialGradient(w / 2, h / 2, h * .1, w / 2, h / 2, w * .56); d.addColorStop(0, 'rgba(255,255,255,.10)'); d.addColorStop(1, 'rgba(0,0,0,.42)'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 16000, .05);
    const X = x => w / 2 + x * S, Z = z => h / 2 + z * S;
    const F = {
      g, S, X, Z,
      text(t, x, z, size, o = {}) { g.save(); g.translate(X(x), Z(z)); if (o.rot) g.rotate(o.rot); g.fillStyle = o.color || '#f6e3b4'; g.globalAlpha = o.a || 1; g.font = `${o.w || 700} ${Math.round(size * S)}px ${o.font || F_SIGN}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, size * S * .05); g.restore(); },
      box(x, z, bw, bd, o = {}) { roundRect(g, X(x - bw / 2), Z(z - bd / 2), bw * S, bd * S, (o.r === undefined ? .04 : o.r) * S); if (o.fill) { g.fillStyle = o.fill; g.fill(); } g.lineWidth = (o.lw || .009) * S; g.strokeStyle = o.stroke || '#f6e3b4'; if (o.stroke !== null) g.stroke(); },
      ring(x, z, r, o = {}) { g.beginPath(); g.arc(X(x), Z(z), r * S, 0, 7); if (o.fill) { g.fillStyle = o.fill; g.fill(); } g.lineWidth = (o.lw || .009) * S; g.strokeStyle = o.stroke || '#f6e3b4'; g.stroke(); },
      arc(t, x, z, r, size, o = {}) {                  // Text auf Bogen, nach unten durchhängend
        g.font = `${o.w || 400} ${Math.round(size * S)}px ${o.font || F_SHOW}`; g.fillStyle = o.color || '#f6e3b4'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const ws = [...t].map(c => g.measureText(c).width / S + size * .06), sum = ws.reduce((p, c) => p + c, 0); let q = -sum / 2;
        [...t].forEach((c, i) => { const an = (q + ws[i] / 2) / r; q += ws[i]; g.save(); g.translate(X(x + Math.sin(an) * r), Z(z + Math.cos(an) * r)); g.rotate(-an); g.fillText(c, 0, 0); g.restore(); });
      },
      line(k, lw = .012) { const p = sePts(a * k, b * k, 2.7); g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Z(q[1]))); g.closePath(); g.lineWidth = lw * S; g.strokeStyle = '#e6bf6c'; g.stroke(); }
    };
    fn(F);
  });
}
const woodTex = makeTex(512, 128, (g, w, h) => {
  g.fillStyle = '#5d2416'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(${Math.random() < .55 ? '30,8,4' : '190,96,52'},${.1 + Math.random() * .22})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y = Math.random() * h; for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * .0245 + i) * 6); g.stroke(); }
});
woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
const lacquer = new THREE.MeshStandardMaterial({ map: woodTex, roughness: .22, metalness: 0 });
function buildTable(t) {
  const d = t.def, g = t.group, a = d.a || 2.05, b = d.b || 1.42, n = 2.7;
  const pts = sePts(a, b, n), sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), fg = new THREE.ShapeGeometry(sh), p = fg.attributes.position, u = fg.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / (2 * a) + .5, p.getY(i) / (2 * b) + .5);
  t.paint = () => feltTex(a, b, feltColor(d), F => { F.line(.95); F.line(.925, .004); d.felt(F); }); const map = t.paint();
  const top = new THREE.Mesh(fg, new THREE.MeshPhongMaterial({ map, specular: 0, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .24 }));
  top.rotation.x = -Math.PI / 2; top.position.y = TOP; top.receiveShadow = true; g.add(top); t.felt = top;
  const rail = seRing(a + .055, b + .055, n, .085, TOP + .018, leatherMat); rail.castShadow = true; rail.receiveShadow = true; g.add(rail);
  g.add(seRing(a - .022, b - .022, n, .014, TOP + .012, goldMat));
  const ap = seSolid(a + .06, b + .06, n, .56, TOP, .9, lacquer); ap.castShadow = true; g.add(ap);
  g.add(seRing((a + .06) * .9, (b + .06) * .9, n, .022, .56, goldMat));
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(.5, .78, .56, 8), lacquer); ped.scale.set(1.5, 1, 1); ped.position.y = .28; ped.castShadow = true; g.add(ped);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.86, .92, .07, 8), goldMat); foot.scale.set(1.5, 1, 1); foot.position.y = .035; g.add(foot);
}

/* ---------- Die sieben Spiele ---------- */
const K = '#f6e3b4';
const tableDefs = [
  { id: 'roulette', name: 'Roulette', idx: 'K', suit: 'd', min: 1, color: '#0c5a3c', pos: [-9.6, -3.0], rotY: .5,
    shot: { head: 1, pitch: 36, pitchP: 60, pts: [[-1.56, .86, 0], [1.56, .86, 0], [-1.56, .86, 1.18], [1.56, .86, 1.18], [0, 1.0, -1.32]], P: { yaw: Math.PI / 2, pitchP: 76, pts: [[-1.6, .86, -.03], [1.6, .86, -.03], [-1.6, .86, 1.23], [1.6, .86, 1.23]] } }, near: { pitch: 58, pts: [[-.68, 1, -1.3], [.68, 1, -1.3], [-.68, 1, -.1], [.68, 1, -.1]] },
    felt(F) { for (const s of [-1, 1]) F.text('♦', s * 1.35, -.65, .3, { a: .5 }); } },
  { id: 'blackjack', name: 'Blackjack', idx: 'A', suit: 's', min: 1, color: '#0d4d5a', pos: [-4.7, -7.0], rotY: .2,
    shot: { head: 1, side: 1, pitch: 29, pitchP: 52, pts: [[-1.72, .86, .5], [1.72, .86, .5], [-1.2, .86, 1.3], [1.2, .86, 1.3], [0, .9, -1.05]] }, near: { pitch: 56, pts: [[-1.2, .86, 1.25], [1.2, .86, 1.25], [0, .9, -.95]] },
    felt(F) {
      F.arc('BLACKJACK ZAHLT 3 ZU 2', 0, -1.9, 1.88, .15); F.arc('DEALER ZIEHT BIS 16 UND STEHT AB 17', 0, -1.9, 2.08, .068, { font: F_SIGN, w: 600 });
      F.box(0, -.72, 1.5, .56, { lw: .006 }); for (const x of [-1.32, 1.32]) F.ring(x, .62, .115); F.ring(-.42, 1.12, .115); F.ring(.42, 1.12, .115); } },
  { id: 'wheel', name: 'Glücksrad', idx: '★', suit: '', min: 1, color: '#7c1526', pos: [0, -10.6], rotY: 0, a: 1.75, b: .72,
    shot: { pitch: 17, pitchP: 27, pts: [[-1.72, .8, .72], [1.72, .8, .72], [-1.5, 3.95, -1.3], [1.5, 3.95, -1.3]] }, near: { pitch: 4, pts: [[-1.15, 3.95, -1.2], [1.15, 3.95, -1.2], [-1.15, 1.75, -1.2], [1.15, 1.75, -1.2]] },
    felt(F) { WB_SYMS.forEach((s, i) => { F.box(WB_LEG(i), -.24, .43, .3, { fill: s.col, r: .04 }); F.text(s.t, WB_LEG(i), -.24, .21, { color: s.ink }); }); F.box(0, .27, 2.7, .42, { fill: '#5a0f1c' }); F.text('EINSATZ', -.1, .27, .26); } },
  { id: 'poker', name: 'Hold’em', idx: 'Q', suit: 'h', min: 20, color: '#24305c', pos: [4.7, -7.0], rotY: -.2,
    shot: { head: 1, side: 1, pitch: 29, pitchP: 52, pts: [[-1.85, .86, .3], [1.85, .86, .3], [-1.2, .86, 1.3], [1.2, .86, 1.3], [0, .95, -1.2]] },
    felt(F) { F.line(.74, .007); for (let i = 0; i < 5; i++) F.box(-.74 + i * .37, 0, .36, .5, { lw: .005, r: .03 }); F.arc('TEXAS HOLD’EM', 0, -3.1, 2.68, .1); } },
  { id: 'baccarat', name: 'Baccarat', idx: '9', suit: 'c', min: 5, color: '#6d1a24', pos: [9.6, -3.0], rotY: -.5,
    shot: { head: 1, pitch: 29, pitchP: 54, pts: [[-1.62, .86, .5], [1.62, .86, .5], [-1.4, .86, 1.2], [1.4, .86, 1.2], [0, .9, -1.0]] }, near: { pitch: 56, pts: [[-1.35, .86, .3], [1.35, .86, .3], [0, .9, -.95]] },
    felt(F) {
      F.box(-.78, -.42, 1.3, .72, { lw: .006 }); F.box(.78, -.42, 1.3, .72, { lw: .006 }); F.text('SPIELER', -.78, -.9, .1); F.text('BANK', .78, -.9, .1);
      F.box(-1.0, .72, .98, .56, { fill: '#173f7a' }); F.text('SPIELER', -1.0, .66, .2); F.text('1 : 1', -1.0, .88, .09, { w: 600 });
      F.box(0, .72, .86, .56, { fill: '#0f6a48' }); F.text('GLEICH', 0, .66, .2); F.text('8 : 1', 0, .88, .09, { w: 600 });
      F.box(1.0, .72, .98, .56, { fill: '#9c1528' }); F.text('BANK', 1.0, .66, .2); F.text('0,95 : 1', 1.0, .88, .09, { w: 600 }); } },
  { id: 'craps', name: 'Craps', idx: '7', suit: 'd', min: 5, color: '#0c5a3c', pos: [-6.6, 3.0], rotY: .34,
    shot: { head: 1, pitch: 29, pitchP: 54, pts: [[-1.72, .86, .2], [1.72, .86, .2], [-1.3, .86, 1.24], [1.3, .86, 1.24], [0, .95, -1.1]] }, near: { pitch: 60, pts: [[-1.2, .86, -.7], [1.2, .86, -.7], [-1.2, .86, .5], [1.2, .86, .5]] },
    felt(F) {
      [4, 5, 6, 8, 9, 10].forEach((n, i) => { F.box(-1.0 + i * .4, -.88, .37, .36, { fill: '#0a4630', r: .03 }); F.text(n, -1.0 + i * .4, -.88, .24, { color: n === 6 || n === 8 ? '#ff9a7a' : K }); });
      F.box(0, .56, 2.9, .38, { fill: '#0a4630' }); F.text('FIELD', -1.08, .56, .2); F.text('2   3   4   9   10   11   12', .3, .52, .17, { w: 600 }); F.text('2 und 12 zahlen doppelt', .3, .67, .065, { w: 600 });
      F.box(0, 1.0, 2.6, .36, { fill: '#7c1526' }); F.text('PASS LINE', 0, 1.0, .24); } },
  { id: 'slots', name: 'Lucky 7', idx: '7', suit: 'h', min: 5, color: '#7c1526', pos: [6.6, 3.0], rotY: -.34, free: true,
    shot: { pitch: 9, pitchP: 9, pts: [[-1.05, .26, .3], [1.22, .26, .3], [-1.0, 3.02, .2], [1.0, 3.02, .2]] } }
];
const defOf = id => tableDefs.find(d => d.id === id);
function toWorld(def, v) { const c = Math.cos(def.rotY), s = Math.sin(def.rotY); return new THREE.Vector3(def.pos[0] + v[0] * c + v[2] * s, v[1], def.pos[1] - v[0] * s + v[2] * c); }

/* ---------- Kameraeinstellungen: Bildausschnitt wird aus den sichtbaren Punkten berechnet ---------- */
let dockMax = 0;
function safeRect() {
  const id = mode === 'game' ? '#dock' : mode === 'lobby' ? '#lobby' : mode === 'street' ? '#street' : null;
  const h = id && !$(id).classList.contains('hidden') ? $(id).offsetHeight : 0;
  if (mode === 'game') { dockMax = Math.max(dockMax, h); return { t: 62, b: dockMax + (state.cap ? 38 : 10), m: 14 }; }
  return { t: 58, b: Math.min(h, innerHeight * .5), m: 10 };
}
const isPort = () => innerWidth < innerHeight * .85;
function solveShot(def, s) {
  const W = innerWidth, H = innerHeight, R = safeRect(), port = isPort(), fov = 36, f = H / 2 / Math.tan(fov * Math.PI / 360);
  if (port && s.P) s = Object.assign({}, s, s.P);                              // eigene Einstellung fürs Hochformat
  const p = (port && s.pitchP || s.pitch) * Math.PI / 180, ya = def.rotY + (s.yaw || 0), c = Math.cos(ya), sn = Math.sin(ya), dir = new THREE.Vector3(sn * Math.cos(p), Math.sin(p), c * Math.cos(p));
  const pts = (s.head && !s.yaw ? s.pts.concat([[0, port ? 1.66 : 1.74, -1.8]], port || !s.side ? [] : [[-2.5, 1.5, -.75], [2.5, 1.5, -.75]]) : s.pts).map(v => toWorld(def, v)), look = pts.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / pts.length);
  const right = new THREE.Vector3(c, 0, -sn), up = new THREE.Vector3().crossVectors(dir, right);
  const box = D => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { const r = q.clone().sub(look), z = Math.max(.2, D - r.dot(dir)), x = r.dot(right) / z * f, y = -r.dot(up) / z * f; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [x0, x1, y0, y1]; };
  let lo = 1, hi = 26; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, b = box(m); if (b[1] - b[0] > W - R.m * 2 || b[3] - b[2] > H - R.t - R.b) lo = m; else hi = m; }
  const b = box(hi);
  return { pos: look.clone().addScaledVector(dir, hi), look, fov, ox: (b[0] + b[1]) / 2, oy: (b[2] + b[3]) / 2 + H / 2 - (R.t + H - R.b) / 2 };
}
function fixedShot(pos, look, fov) { const R = safeRect(); return { pos: new THREE.Vector3(...pos), look: new THREE.Vector3(...look), fov, ox: 0, oy: innerHeight / 2 - (R.t + innerHeight - R.b) / 2 }; }
let shotFn = null;
function goShot(fn, dur, done) {
  shotFn = fn; const to = fn();
  if (!dur) { camAnim = null; cam.pos.copy(to.pos); cam.look.copy(to.look); cam.fov = to.fov; cam.ox = to.ox; cam.oy = to.oy; if (done) done(); return; }
  camAnim = { t: 0, dur, a: { pos: cam.pos.clone(), look: cam.look.clone(), fov: cam.fov, ox: cam.ox, oy: cam.oy }, b: to, done };
}
function updateCam(dt) {
  if (RG.cam) return filmStep(dt);
  if (!camAnim) return false;
  const A = camAnim; A.t += dt; const k = clamp(A.t / A.dur, 0, 1), e = easeInOut(k);
  cam.pos.lerpVectors(A.a.pos, A.b.pos, e); cam.look.lerpVectors(A.a.look, A.b.look, e);
  for (const q of ['fov', 'ox', 'oy']) cam[q] = lerp(A.a[q], A.b[q], e);
  if (k >= 1) { camAnim = null; if (A.done) A.done(); }
  return true;
}
function tableZoom(id, near, dur) {
  if (mode !== 'game' || activeGame !== id) return;
  const d = defOf(id); goShot(() => solveShot(d, near && d.near || d.shot), CALM ? 0 : dur || .8);
}
let lobbyFocus = null, lobbyT = 0;
function lobbyShot() {
  const port = innerWidth < innerHeight * .85, d = lobbyFocus && defOf(lobbyFocus);
  if (port) { const f = d || defOf('wheel'); return solveShot(f, { pitch: f.id === 'wheel' ? 9 : 24, pts: f.id === 'wheel' ? [[-2.6, .2, 1], [2.6, .2, 1], [-1.5, 4.4, -1.2], [1.5, 4.4, -1.2]] : f.id === 'slots' ? [[-1.5, 0, .4], [1.5, 0, .4], [0, 3.2, 0]] : [[-2.3, .5, 1.2], [2.3, .5, 1.2], [0, 2.1, -1.4]] }); }
  const s = fixedShot([0, 4.6, 12.6], [0, 2.75, -7], 46);
  if (d) { const p = toWorld(d, [0, 1.1, 0]); s.look.lerp(p, .3); s.pos.x += p.x * .16; s.pos.z -= 1.2; }
  return s;
}
