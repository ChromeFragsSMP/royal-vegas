/* =====================================================================
   Der Saal: Art déco in Petrol, Weinrot und Messing
   ===================================================================== */
let keySpot = null, signNeon = null; const blink = [];
function inst(parent, g, mat, list, fn) {
  const m = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D();
  list.forEach((v, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); fn(o, v, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; parent.add(m); return m;
}
const BULB = new THREE.SphereGeometry(.05, 8, 6);
/* Lauflicht: Birnen in drei Gruppen, die reihum aufleuchten */
function bulbs(parent, pts, r = 1, col = 0xffc880) {
  for (let k = 0; k < 3; k++) { const mat = glowMat(col, 2.4); inst(parent, BULB, mat, pts.filter((_, i) => i % 3 === k), (o, p) => { o.position.set(...p); o.scale.setScalar(r); }); blink.push({ mat, k, base: mat.color.clone() }); }
}
function neon(text, w, h, col, size, font = F_SHOW) {
  const t = makeTex(1024, Math.round(1024 * h / w), (g, W, H) => {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${size}px ${font}`; g.lineJoin = 'round';
    g.shadowColor = col; g.shadowBlur = 26; g.strokeStyle = col; g.lineWidth = 9; g.strokeText(text, W / 2, H / 2, W - 40);
    g.shadowBlur = 0; g.strokeStyle = '#fff4e2'; g.lineWidth = 3; g.strokeText(text, W / 2, H / 2, W - 40);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.material.color.setScalar(2.6); return m;
}
function makePlant(scale = 1) {
  const g = new THREE.Group(), leaf = new THREE.MeshStandardMaterial({ color: 0x1d6a3f, roughness: .55, side: THREE.DoubleSide });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.34, .24, .55, 8), goldMat); pot.position.y = .275; pot.castShadow = true; g.add(pot);
  const lg = new THREE.PlaneGeometry(.26, 1.5, 2, 8), p = lg.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / 1.5 + .5; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, k * .92 + .08)) * 1.1); p.setZ(i, -k * k * .75 + Math.abs(p.getX(i)) * .3); p.setY(i, k * 1.45 - k * k * .35); }
  lg.computeVertexNormals();
  inst(g, lg, leaf, [...Array(15).keys()], (o, i) => { o.position.y = .5; o.rotation.set(0, i * 2.4, 0); o.scale.set(1, .72 + (i % 4) * .17, i % 3 ? 1 : .45); });
  g.scale.setScalar(scale); return g;
}
function wallTex(w, h) {
  return makeTex(w, h, g => {
    const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#3a0a12'); d.addColorStop(.6, '#66131f'); d.addColorStop(1, '#4a0d17'); g.fillStyle = d; g.fillRect(0, 0, w, h);
    const P = 256;                                                              // Lackfelder mit Fächer
    for (let x = 0; x < w; x += P) {
      g.strokeStyle = '#d5a044'; g.lineWidth = 4; g.strokeRect(x + 18, 40, P - 36, h - 190); g.lineWidth = 1.5; g.strokeRect(x + 28, 50, P - 56, h - 210);
      g.save(); g.beginPath(); g.rect(x + 28, 50, P - 56, h - 210); g.clip(); g.strokeStyle = 'rgba(224,170,84,.55)'; g.lineWidth = 2;
      for (let i = -9; i <= 9; i++) { g.beginPath(); g.moveTo(x + P / 2, h - 160); g.lineTo(x + P / 2 + Math.sin(i * .15) * 700, h - 160 - Math.cos(i * .15) * 700); g.stroke(); }
      for (const r of [52, 60, 110, 170, 176]) { g.beginPath(); g.arc(x + P / 2, h - 160, r, Math.PI, 0); g.stroke(); }
      g.fillStyle = '#d5a044'; g.beginPath(); g.arc(x + P / 2, h - 160, 30, Math.PI, 0); g.fill(); g.restore();
      g.fillStyle = '#24060b'; g.fillRect(x, h - 120, P, 120); g.fillStyle = '#d5a044'; g.fillRect(x, h - 124, P, 6); g.fillRect(x, h - 16, P, 4);
      for (let k = 0; k < 8; k++) { g.fillStyle = 'rgba(255,180,120,.07)'; g.fillRect(x + k * 32 + 4, h - 112, 14, 92); }
    }
  });
}
function buildHall() {
  hall.background = new THREE.Color(0x061719).convertSRGBToLinear(); hall.fog = new THREE.Fog(hall.background.getHex(), 24, 62); hall.fog.color.copy(hall.background);
  hall.environment = makeEnv([[0, 9, 0, 9, 9, 0xffdca8, 3.4], [-10, 5, -4, 3, 7, 0xffb070, 2.6], [10, 5, -4, 3, 7, 0xffb070, 2.6], [0, 4, 10, 12, 2, 0xffe6c4, 1.5], [-6, 2, 9, 2, 5, 0x58c4c0, 1.4], [0, 5, -10, 10, 1.4, 0xff5a4a, 2.4], [0, -8, 0, 16, 16, 0x3a1210, .8]], 0x16100f);

  // Teppich: Déco-Fächer
  const carpet = makeTex(1024, 1024, (g, w) => {
    g.fillStyle = '#0a343a'; g.fillRect(0, 0, w, w); const R = 128;
    for (let y = -1; y < 18; y++) for (let x = -1; x < 6; x++) {
      const cx = x * 256 + (y % 2 ? 128 : 0), cy = y * 64;
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      for (const [r, c] of [[128, '#8a6a30'], [121, '#0c3d44'], [98, '#0f5057'], [94, '#0a2f35'], [66, '#5c1822'], [58, '#0a2f35'], [34, '#8a6a30'], [28, '#0c3d44']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
      g.restore();
    }
    speckle(g, w, w, 26000, .09);
  });
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(11, 10);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 40), new THREE.MeshStandardMaterial({ map: carpet, roughness: 1, envMapIntensity: .55 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; hall.add(floor);

  // Messing-Medaillon in Terrazzo
  const med = makeTex(1024, 1024, (g, w) => {
    const c = w / 2, ring = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(c, c, r, 0, 7); g.fill(); };
    ring(510, '#c99a45'); ring(492, '#3a0b13'); ring(470, '#c99a45'); ring(462, '#efe2c8');
    for (let i = 0; i < 48; i++) { g.fillStyle = i % 2 ? '#0d3f45' : '#efe2c8'; g.beginPath(); g.moveTo(c, c); g.arc(c, c, 440, i / 48 * 6.2832, (i + 1) / 48 * 6.2832); g.fill(); }
    ring(300, '#c99a45'); ring(290, '#3a0b13'); g.fillStyle = '#efc577'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 270px ${F_SHOW}`; g.fillText('RV', c, c + 14); speckle(g, w, w, 9000, .16);
  });
  const mm = new THREE.Mesh(new THREE.CircleGeometry(2.7, 72), new THREE.MeshStandardMaterial({ map: med, roughness: .5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2 })); mm.rotation.x = -Math.PI / 2; mm.position.set(0, .012, -1.6); mm.receiveShadow = true; hall.add(mm);

  // Spiegelnder Marmor vom Portal bis zum Glücksrad
  const marble = makeTex(1024, 2048, (g, w, h) => {
    g.fillStyle = '#0c1d1f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { let x = Math.random() * w, y = Math.random() * h, a = Math.random() * 6.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 26; k++) { a += (Math.random() - .5) * .9; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y); } g.strokeStyle = `rgba(${Math.random() < .3 ? '196,160,96' : '170,205,200'},${.05 + Math.random() * .16})`; g.lineWidth = .6 + Math.random() * 3.4; g.stroke(); }
    g.fillStyle = '#efe2c8'; for (const x of [70, w - 100]) g.fillRect(x, 0, 30, h); g.strokeStyle = '#c99a45'; g.lineWidth = 8; for (const x of [52, 118, w - 118, w - 52]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let i = 0; i < 4; i++) { const y = (i + .5) * h / 4; g.save(); g.translate(w / 2, y); g.strokeStyle = '#c99a45'; g.lineWidth = 7; for (const r of [225, 205]) { g.beginPath(); g.moveTo(0, -r * .98); g.lineTo(r * 1.32, 0); g.lineTo(0, r * .98); g.lineTo(-r * 1.32, 0); g.closePath(); g.stroke(); } g.fillStyle = '#4a0f18'; g.beginPath(); g.moveTo(0, -110); g.lineTo(150, 0); g.lineTo(0, 110); g.lineTo(-150, 0); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  });
  marble.wrapT = THREE.RepeatWrapping; marble.repeat.set(1, 4); const MIR = new Mirror(hall, .012, [floor]);
  const aisle = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 34.6), mirrorMat(new THREE.MeshStandardMaterial({ map: marble, color: 0xe2e2e2, roughness: .62, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -1 }), MIR, 1, .004)); aisle.rotation.x = -Math.PI / 2; aisle.position.set(0, .008, 3); aisle.receiveShadow = true; hall.add(aisle); mirrorMat(mm.material, MIR, .8, .006); mm.material.roughness = .66; mm.material.color.set(0x9a9a9a); mm.position.y = .014; MIR.skip.push(aisle, mm);

  // Wände
  const wt = wallTex(1024, 512), wt2 = wt.clone(); wt2.needsUpdate = true; for (const [t, r] of [[wt, 3.2], [wt2, 2.6]]) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(r, 1); }
  const wallM = map => new THREE.MeshStandardMaterial({ map, roughness: .32, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: .13 });
  const wbk = wallM(wt), back = new THREE.Mesh(new THREE.PlaneGeometry(44, 10), wbk); back.position.set(0, 5, -16); hall.add(back);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(38, 10), wallM(wt2)); m.position.set(s * 19, 5, 2); m.rotation.y = -s * Math.PI / 2; hall.add(m); }

  // Decke mit leuchtenden Kassetten
  const ct = makeTex(256, 256, g => { g.fillStyle = '#1b0709'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#5c1019'; g.fillRect(16, 16, 224, 224); g.fillStyle = '#ffcf8a'; g.fillRect(34, 34, 188, 188); g.fillStyle = '#2b0a0f'; g.fillRect(42, 42, 172, 172); g.strokeStyle = '#c08c3a'; g.lineWidth = 5; g.strokeRect(74, 74, 108, 108); });
  ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(12, 11);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(44, 40), new THREE.MeshBasicMaterial({ map: ct })); ceil.material.color.setScalar(.9); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 10, 2); hall.add(ceil);

  // Säulen: kanneliert, mit Leuchtring
  const cols = [[-13.8, -12.6], [13.8, -12.6], [-15.4, 1.5], [15.4, 1.5], [-13.8, 11], [13.8, 11], [-7.4, -13.4], [7.4, -13.4]];
  const cg = new THREE.CylinderGeometry(.5, .5, 8.8, 48, 1), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const a = Math.atan2(cp.getZ(i), cp.getX(i)), r = Math.hypot(cp.getX(i), cp.getZ(i)); if (r > .1) { const k = .47 + .035 * Math.cos(a * 16); cp.setX(i, Math.cos(a) * k); cp.setZ(i, Math.sin(a) * k); } } cg.computeVertexNormals();
  const at = (y, sc = 1) => (o, c) => { o.position.set(c[0], y, c[1]); o.scale.set(sc, 1, sc); };
  inst(hall, cg, new THREE.MeshStandardMaterial({ color: 0x0f454c, roughness: .24, metalness: .1 }), cols, at(4.8)).castShadow = true;
  inst(hall, new THREE.CylinderGeometry(.62, .7, .5, 24), goldMat, cols, at(.25)); inst(hall, new THREE.CylinderGeometry(.95, .5, .8, 24), goldMat, cols, at(9.3));
  inst(hall, new THREE.CylinderGeometry(.56, .56, .1, 32), glowMat(0xffc27a, 2.6), cols, at(8.7)); inst(hall, new THREE.CylinderGeometry(.56, .56, .06, 32), glowMat(0xffc27a, 2.2), cols, at(.56));

  // Portal hinter dem Glücksrad: Sonnenstrahlen aus Messing
  const P = new THREE.Group(); P.position.set(0, 0, -15.8); hall.add(P);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.1, 64, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0x0a363c, roughness: .25 })); disc.position.set(0, 2.6, .1); P.add(disc);
  const rays = [...Array(25).keys()].map(i => i / 24 * Math.PI);
  inst(P, new THREE.BoxGeometry(3.0, .09, .12), goldMat, rays, (o, a) => { o.position.set(Math.cos(a) * 3.5, 2.6 + Math.sin(a) * 3.5, .2); o.rotation.z = a; });
  for (const [r, t] of [[5.1, .14], [5.45, .06], [1.95, .06]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 80, Math.PI), goldMat); m.position.set(0, 2.6, .2); P.add(m); }
  bulbs(P, [...Array(43).keys()].map(i => { const a = i / 42 * Math.PI; return [Math.cos(a) * 5.28, 2.6 + Math.sin(a) * 5.28, .32]; }), 1.5);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.8, 2.6, .5), goldMat); m.position.set(s * 5.25, 1.3, .2); P.add(m); }
  const sg = signNeon = neon('Royal Vegas', 8.6, 1.9, '#ff5a40', 190); sg.position.set(0, 8.75, .45); P.add(sg);
  const g1 = makeGlow('rgba(255,80,50,1)', 13, .35); g1.position.set(0, 8.7, .3); g1.scale.set(14, 5, 1); P.add(g1);

  // Automatenreihen an den Seitenwänden
  const rows = []; for (const s of [-1, 1]) for (let i = 0; i < 15; i++) rows.push([s, -11 + i * 1.32, i]);
  const put = (f, y, scl) => (o, r, i, m) => { o.position.set(r[0] * (17.7 - f), y, r[1]); o.rotation.y = -r[0] * Math.PI / 2; if (scl) o.scale.set(...scl); if (m.userData.c) m.setColorAt(i, new THREE.Color(m.userData.c[(r[2] + (r[0] > 0 ? 1 : 0)) % 3]).convertSRGBToLinear()); };
  const bodyM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .25 }), bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 1.95, .8), bodyM, rows.length), ob = new THREE.Object3D();
  bodies.userData.c = [0x8c1526, 0x0f4a52, 0xb9832f]; rows.forEach((r, i) => { put(0, .97)(ob, r, i, bodies); ob.updateMatrix(); bodies.setMatrixAt(i, ob.matrix); }); bodies.castShadow = true; hall.add(bodies);
  const scr = makeTex(768, 256, g => { for (let k = 0; k < 3; k++) { g.fillStyle = ['#2a0b38', '#062f3a', '#3a0b10'][k]; g.fillRect(k * 256, 0, 256, 256); for (let i = 0; i < 3; i++) { g.fillStyle = '#fbf0d8'; g.fillRect(k * 256 + 20 + i * 74, 46, 66, 150); drawSym(g, SLOT_SYMS[(i * 2 + k * 5) % 6], k * 256 + 53 + i * 74, 121, 27); } g.fillStyle = '#ffb347'; g.fillRect(k * 256 + 20, 212, 214, 16); } });
  for (let k = 0; k < 3; k++) { const pg = new THREE.PlaneGeometry(.86, .8), u = pg.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) + k) / 3); const m = new THREE.MeshBasicMaterial({ map: scr }); m.color.setScalar(1.25); inst(hall, pg, m, rows.filter(r => r[2] % 3 === k), put(.41, 1.38)); }
  for (let k = 0; k < 3; k++) { const mat = glowMat([0xff5a40, 0xffc36b, 0x5fe0d2][k], 1.9); inst(hall, new THREE.CylinderGeometry(.5, .5, .34, 20, 1, false, 0, Math.PI), mat, rows.filter(r => r[2] % 3 === k), (o, r) => { o.position.set(r[0] * 17.5, 1.97, r[1]); o.rotation.set(0, 0, 0); o.rotation.y = r[0] > 0 ? Math.PI : 0; o.rotation.x = 0; }); blink.push({ mat, k, base: mat.color.clone(), slow: true }); }
  inst(hall, new THREE.CylinderGeometry(.24, .2, .55, 14), leatherMat, rows, put(1.05, .3));
  inst(hall, new THREE.CylinderGeometry(.25, .25, .05, 18), goldMat, rows, put(1.05, .6));

  // Kronleuchter: drei Ringe Glasstäbe
  const ch = new THREE.Group(); ch.position.set(0, 8.1, 2.6); hall.add(ch); const rods = [];
  for (const [r, n, y, l] of [[1.9, 60, 0, .8], [1.3, 42, -.42, .8], [.7, 24, -.85, .8]]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, .045, 8, 64), goldMat); m.rotation.x = Math.PI / 2; m.position.y = y + l / 2; ch.add(m);
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832; rods.push([Math.cos(a) * r, y, Math.sin(a) * r, l]); }
  }
  inst(ch, new THREE.CylinderGeometry(.03, .022, 1, 5), glowMat(0xffd9a0, 1.7), rods, (o, r) => { o.position.set(r[0], r[1], r[2]); o.scale.y = r[3]; });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.4, 8), goldMat); stem.position.y = 1.5; ch.add(stem);
  const cg1 = makeGlow('rgba(255,205,140,1)', 7, .5); ch.add(cg1);

  // Licht: ein Schattenspot, der dem gewählten Tisch folgt, plus wenig farbiges Fülllicht
  hall.add(new THREE.HemisphereLight(0xffe2c0, 0x1a0c10, .32));
  keySpot = new THREE.SpotLight(0xffe3bd, 2.3, 40, .95, .75, .9); keySpot.position.set(0, 9.4, 0); keySpot.castShadow = true; keySpot.shadow.bias = -.0006; keySpot.shadow.radius = 5; keySpot.shadow.camera.near = 1; keySpot.shadow.camera.far = 24; hall.add(keySpot, keySpot.target);
  for (const [c, x, y, z, k] of [[0xff7a50, 0, 4.5, -12, 1.5], [0x4cc6c4, -14, 4, 4, .9], [0xffa766, 14, 4, 4, .9]]) { const p = new THREE.PointLight(c, k, 20, 1.5); p.position.set(x, y, z); hall.add(p); }

  for (const def of tableDefs) {
    const group = new THREE.Group(); group.position.set(def.pos[0], 0, def.pos[1]); group.rotation.y = def.rotY; group.userData.tableId = def.id;
    const t = tables[def.id] = { def, group, uiGroup: new THREE.Group(), betGroup: new THREE.Group() };
    group.add(t.uiGroup, t.betGroup); hall.add(group);
    if (!def.free) buildTable(t);
    pool(group, 'rgba(255,196,120,1)', 7.5, 6, 0, .02, 0, .34);
    try { GAMES[def.id].build(t); } catch (e) { console.error('Tisch ' + def.id, e); }
    t.label = makeLabelSprite(def.name, { h: def.id === 'wheel' ? .5 : .42, font: F_SHOW, bg: '#f8eedb', color: '#2a1210', border: '#b3182f' });
    t.label.position.set(0, def.id === 'wheel' ? 4.55 : def.id === 'slots' ? 3.5 : 2.35, def.id === 'wheel' ? -1.1 : -.6); group.add(t.label);
  }
  for (const [x, z, s] of [[-6.1, -13.9, 1.3], [6.1, -13.9, 1.3], [-10.6, 8.2, 1.2], [10.6, 8.2, 1.2], [-3.5, -12.6, 1], [3.5, -12.6, 1]]) { const p = makePlant(s); p.position.set(x, 0, z); hall.add(p); }
  // Gäste, die zuschauen
  for (const [n, x, z, r, o] of [
    ['victor', -12.7, -.3, 1.5, { idle: 'rede', tint: { top: 0x2a3b34, sleeve: 0x2a3b34, pants: 0x20241f, tie: 0x8a6a2a, hair: 0xa8a49c } }], ['ingrid', -11.7, .5, -2.4, { idle: 'steh2', glass: true, tint: { top: 0x7a4a8a, sleeve: 0x7a4a8a, pants: 0x2a2230, hair: 0xcfc6b8 }, mood: { smile: .5 } }],
    ['nora', -3.3, -9.8, 1.9, { idle: 'klatsch', tint: { top: 0xd6a23b, sleeve: 0xd6a23b, hair: 0x5a2f1c }, mood: { smile: .8 } }], ['marco', 3.4, -9.9, -1.9, { idle: 'steh2', tint: { top: 0x1d2742, sleeve: 0x1d2742, shirt: 0xe8e2d4, hair: 0x20140e }, mood: { smile: .5 } }],
    ['mia', 8.7, 1.3, 2.7, { idle: 'rede2', tint: { top: 0xa31f38, pants: 0xa31f38, hair: 0x120e0d }, mood: { smile: .5 }, spread: .08 }], ['jean', 9.6, 2.0, -2.2, { idle: 'steh', glass: true, tint: { top: 0xe8dcc4, sleeve: 0xe8dcc4, pants: 0x3a342c, tie: 0x24303a, hair: 0x4a3626 }, mood: { smile: .4 } }],
    ['kenji', -9.4, 5.2, 2.1, { idle: 'steh', shades: true, tint: { top: 0x1c1c22, sleeve: 0x1c1c22, pants: 0x1c1c22, tie: 0x0c0a0c, hair: 0x100c0b } }], ['tom', 12.4, -.6, -1.4, { idle: 'erkl', tint: { top: 0x2c6a4a, sleeve: 0x2c6a4a, hair: 0x6a4626 }, mood: { smile: .4 } }]]) (hall.guests = hall.guests || []).push(place(hall, [n, o], x, 0, z, r).userData.h);
  buildEntrance(wbk);
  // Pendelleuchten mit Lichtkegel über den Tischen, Staub im Licht
  const dome = new THREE.LatheGeometry([[.07, .62], [.09, .5], [.3, .34], [.46, .16], [.52, 0], [.5, 0], [.44, .15], [.28, .31], [.05, .44]].map(p => new THREE.Vector2(p[0], p[1])), 40), dm = goldMat.clone(); dm.side = THREE.DoubleSide;
  const cone = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying float h;varying vec3 n,w;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);w=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float h;varying vec3 n,w;void main(){float f=pow(abs(dot(normalize(n),normalize(w))),2.2);gl_FragColor=vec4(vec3(1.,.74,.42)*f*h*h*.2,1.);}' });
  for (const def of tableDefs) if (def.id !== 'wheel' && def.id !== 'slots') {
    const t = tables[def.id], L = new THREE.Group(); L.position.y = 3.7; const d = new THREE.Mesh(dome, dm), b = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 14), glowMat(0xffe0b0, 2.6)), r = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 6, 8), goldMat), c = new THREE.Mesh(new THREE.CylinderGeometry(.46, 1.75, 2.8, 48, 1, true), cone); b.position.y = .13; r.position.y = 3.6; c.position.y = -1.4; t.lamp = L; L.add(d, b, r, c); t.group.add(L);
  }
  const n = 220, P2 = new Float32Array(n * 3), S2 = new Float32Array(n); for (let i = 0; i < n; i++) { P2[i * 3] = rnd(-13, 13); P2[i * 3 + 1] = rnd(.6, 6.5); P2[i * 3 + 2] = rnd(-12, 12); S2[i] = rnd(.4, 1.4); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(P2, 3)); dg.setAttribute('s', new THREE.BufferAttribute(S2, 1)); dustU = { t: { value: 0 }, h: { value: 1 } };
  const du = new THREE.Points(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: dustU, vertexShader: 'attribute float s;uniform float t,h;varying float a;void main(){vec3 q=position+vec3(sin(t*.13*s+position.z),sin(t*.09+position.x*3.)*.6,cos(t*.11*s+position.y))*.7;vec4 p=modelViewMatrix*vec4(q,1.);a=smoothstep(.4,2.,-p.z)*(.5+.5*sin(t*s+position.x*9.));gl_PointSize=min(9.,.02*s*h/-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.82,.55)*a*smoothstep(.5,.05,d)*.5,1.);}' })); du.frustumCulled = false; hall.add(du); MIR.skip.push(du);
  goldMat.envMapIntensity = dm.envMapIntensity = 3.8; lacquer.envMapIntensity = 1.5; captureEnv(hall, 1.7, [goldMat, dm, lacquer, darkWoodMat, leatherMat, ...(hall.shiny || [])]);
}
let dustU = null;
/* Eingangsseite: Portal zur Straße, Bar und Kasse. Man sieht sie in Gegenschüssen */
function buildEntrance(wall) {
  const G = new THREE.Group(); hall.add(G); const Z = 20.4, box = (w, h, d, m, x, y, z, sh) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (sh) o.castShadow = true; G.add(o); return o; }, velvet = new THREE.MeshStandardMaterial({ color: 0x8c1226, roughness: .62, side: THREE.DoubleSide });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(44, 10), wall); back.position.set(0, 5, Z + .3); back.rotation.y = Math.PI; G.add(back);
  // Portal
  const glass = new THREE.MeshBasicMaterial({ map: makeTex(512, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#0d2c3c'); d.addColorStop(.6, '#2d6a80'); d.addColorStop(1, '#0b1d28'); g.fillStyle = d; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const q = g.createRadialGradient(0, 0, 2, 0, 0, 26); q.addColorStop(0, ['rgba(255,196,110,.8)', 'rgba(255,90,80,.7)', 'rgba(130,220,255,.6)'][i % 3]); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(Math.random() * w, h * (.45 + Math.random() * .4)); g.fillStyle = q; g.fillRect(-26, -26, 52, 52); g.restore(); } g.strokeStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 90; i++) { g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.lineTo(x - 2, y + 20); g.stroke(); } }) });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.3), glass); p.position.set(s * .8, 1.85, Z + .12); p.rotation.y = Math.PI; G.add(p); for (const [w, h, x, y] of [[.12, 3.6, .08, 1.8], [.12, 3.6, 1.56, 1.8], [1.6, .14, .82, 3.55], [1.6, .3, .82, .15], [1.6, .05, .82, 1.0]]) box(w, h, .1, goldMat, s * x, y, Z + .05); box(.05, 1.1, .08, goldMat, s * .2, 1.4, Z - .08); }
  box(4.4, .5, 1.1, lacquer, 0, 4.05, Z - .2, 1); box(4.5, .08, 1.2, goldMat, 0, 4.32, Z - .2); box(4.5, .06, 1.2, goldMat, 0, 3.8, Z - .2);
  const sg = neon('Auf Wiedersehen', 3.9, .62, '#ffb050', 120); sg.position.set(0, 4.05, Z - .78); sg.rotation.y = Math.PI; G.add(sg);
  for (const s of [-1, 1]) {                                                     // Vorhänge in Falten
    const n = 60, g = new THREE.PlaneGeometry(1.7, 7.2, n, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 1.7, y = p.getY(i) / 7.2 + .5, k = 1 - .5 * Math.exp(-Math.pow((y - .3) / .16, 2)); p.setX(i, x * 1.7 * k + s * (1 - k) * .55); p.setZ(i, Math.sin(x * 38) * .09 * k); } g.computeVertexNormals(); const c = new THREE.Mesh(g, velvet); c.position.set(s * 2.75, 3.6, Z - .25); c.rotation.y = Math.PI; G.add(c); const b = box(.95, .07, .3, goldMat, s * 3.0, 2.15, Z - .3); b.rotation.z = s * .1;
  }
  // Bar: Tresen, beleuchtetes Regal, Flaschen, Hocker
  const bx = -9.6, top = new THREE.MeshStandardMaterial({ color: 0x10181a, roughness: .08, metalness: .1 }); box(7.6, 1.08, .8, lacquer, bx, .54, Z - 2.1, 1); box(7.9, .07, 1.05, top, bx, 1.12, Z - 2.15); box(7.7, .05, .05, goldMat, bx, .3, Z - 2.72); box(7.7, .05, .05, goldMat, bx, 1.02, Z - 2.55);
  const shelf = makeTex(512, 512, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, '#5a2408'); d.addColorStop(1, '#ffb560'); for (let i = 0; i < 4; i++) { g.save(); g.translate(0, i * h / 4); g.scale(1, .25); g.fillStyle = d; g.fillRect(0, 0, w, h); g.restore(); } g.fillStyle = 'rgba(30,8,6,.8)'; for (let i = 0; i <= 5; i++) g.fillRect(i * w / 5 - 6, 0, 12, h); });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3), new THREE.MeshBasicMaterial({ map: shelf })); sh.material.color.setScalar(.95); sh.position.set(bx, 2.75, Z + .1); sh.rotation.y = Math.PI; G.add(sh); for (let i = 0; i < 5; i++) box(7.6, .05, .42, goldMat, bx, 1.24 + i * .75, Z - .1); for (const x of [-3.8, 3.8]) box(.2, 3.4, .5, lacquer, bx + x, 2.8, Z - .05); box(7.9, .3, .6, lacquer, bx, 4.45, Z - .05);
  const bo = new THREE.LatheGeometry([[0, 0], [.055, 0], [.06, .02], [.06, .26], [.03, .35], [.022, .38], [.022, .47], [.028, .475], [.028, .5], [0, .5]].map(p => new THREE.Vector2(p[0], p[1])), 12), B = [[], [], [], []]; for (let r = 0; r < 4; r++) for (let i = 0; i < 38; i++) if (Math.random() > .12) B[Math.floor(Math.random() * 4)].push([bx - 3.55 + i * .192 + rnd(-.02, .02), 1.27 + r * .75, Z - .1, rnd(.85, 1.22)]);
  B.forEach((l, i) => inst(G, bo, new THREE.MeshStandardMaterial({ color: [0x1c4a2a, 0x8a4a12, 0xc8d4d0, 0x5a1020][i], roughness: .12, metalness: .1, envMapIntensity: 1.8, emissive: [0x0a2010, 0x5a2c06, 0x40504a, 0x2a0408][i], emissiveIntensity: .8 }), l, (o, q) => { o.position.set(q[0], q[1], q[2]); o.scale.set(q[3], q[3], q[3]); }));
  inst(G, new THREE.CylinderGeometry(.22, .19, .1, 18), leatherMat, [0, 1, 2, 3, 4, 5], (o, i) => o.position.set(bx - 3 + i * 1.2, .8, Z - 3.1)); inst(G, new THREE.CylinderGeometry(.03, .2, .78, 12), goldMat, [0, 1, 2, 3, 4, 5], (o, i) => o.position.set(bx - 3 + i * 1.2, .39, Z - 3.1));
  const sb = neon('Bar', 1.6, .8, '#ff4a70', 340); sb.position.set(bx, 5.4, Z); sb.rotation.y = Math.PI; G.add(sb);
  // Kasse mit Messinggitter
  const kx = 9.8; box(5.4, 1.08, .8, lacquer, kx, .54, Z - 1.6, 1); box(5.6, .07, 1.0, top, kx, 1.12, Z - 1.6); box(5.6, .5, .9, lacquer, kx, 3.35, Z - 1.6); box(5.7, .06, 1, goldMat, kx, 3.1, Z - 1.6); box(5.7, .06, 1, goldMat, kx, 3.62, Z - 1.6);
  inst(G, new THREE.CylinderGeometry(.016, .016, 1.96, 8), goldMat, [...Array(45).keys()].filter(i => i % 15 < 4 || i % 15 > 10), (o, i) => o.position.set(kx - 2.64 + i * .12, 2.12, Z - 1.85)); const kb = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2), glowMat(0xffc27a, .62)); kb.position.set(kx, 2.1, Z + .1); kb.rotation.y = Math.PI; G.add(kb);
  const sk = neon('Kasse', 2.2, .55, '#5fe0d2', 190); sk.position.set(kx, 3.36, Z - 2.08); sk.rotation.y = Math.PI; G.add(sk);
  const pl = new THREE.PointLight(0xffc08a, 1.5, 19, 1.4); pl.position.set(0, 5.2, 15.5); hall.add(pl);
  for (const [n, x, z, r, o] of [['marco', bx + .6, Z - 1.25, Math.PI, { idle: 'steh2', tint: { top: 0x1a1c22, sleeve: 0xf4f0e8, shirt: 0xf4f0e8, pants: 0x17181d, hair: 0x20140e } }], ['victor', bx - 1.5, Z - 3.75, .25, { idle: 'rede', tint: { top: 0x5a2030, sleeve: 0x5a2030, pants: 0x22181c, tie: 0xc79a3a, hair: 0xa8a49c } }], ['ingrid', bx - .5, Z - 3.6, -.9, { idle: 'steh2', glass: true, tint: { top: 0x1f6a6a, sleeve: 0x1f6a6a, pants: 0x20242a, hair: 0xb89a6a }, mood: { smile: .6 } }], ['isaac', 2.9, Z - 1.2, Math.PI, { idle: 'steh', shades: true, tint: { top: 0x15161c, sleeve: 0x15161c, pants: 0x15161c, tie: 0x0c0a0c, hair: 0x120d0b } }]]) hall.guests.push(place(hall, [n, o], x, 0, z, r).userData.h);
}
function updateHall(t, dt) {
  const s = Math.floor(t * 3.2);
  for (const b of blink) { const on = b.slow ? .75 + .35 * Math.sin(t * 2.2 + b.k * 2.1) : (s + b.k) % 3 === 0 ? 1.25 : .42; b.mat.color.copy(b.base).multiplyScalar(on); }
  if (dustU) { dustU.t.value = t; dustU.h.value = renderer.domElement.height * 1.4; } for (const d of tableDefs) if (tables[d.id].lamp) tables[d.id].lamp.visible = !(mode === 'game' && activeGame === d.id || mode === 'ward' && WARD.tab === 'felt');       // hängt sonst vor Croupier und Setzfeld
  if (signNeon) signNeon.visible = mode !== 'start';                 // geht an, sobald man eintritt
  if (keySpot) {                                                               // Spot fährt zum aktiven Tisch
    const id = mode === 'game' ? activeGame : null, d = id && defOf(id), k = 1 - Math.exp(-dt * 4);
    const T = d ? toWorld(d, id === 'slots' || id === 'wheel' ? [0, 1.2, -.3] : [0, .8, 0]) : new THREE.Vector3(0, 0, -4.5);
    const S = d ? toWorld(d, id === 'slots' || id === 'wheel' ? [-1.2, 5.2, 4.2] : [-1.1, 5.0, .6]) : new THREE.Vector3(0, 9.4, 1.5);
    keySpot.target.position.lerp(T, k); keySpot.position.lerp(S, k); keySpot.angle = lerp(keySpot.angle, d ? .72 : 1.15, k); keySpot.intensity = lerp(keySpot.intensity, d ? (id === 'slots' || id === 'wheel' ? .55 : .62) : 1.6, k);
  }
}
