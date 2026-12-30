/* Lampen, Regen, Verkehr und nasser Glanz */
const TRAFFIC = []; let RAIN = null;
function streetExtras() {
  streetScene.environment = makeEnv([[8, 3, 1, 3, 5, 0xff9a50, 3], [8, 5, 0, 2, 4, 0xff5a70, 2], [-2, 8, -4, 2, 2, 0xffc890, 3.5], [-2, 8, 5, 2, 2, 0xffc890, 3.5], [-9, 4, -6, 4, 7, 0x3a6a8a, .8]], 0x0a121c);
  const sun = new THREE.SpotLight(0xffd2a0, 1.7, 26, .85, .8, .8); sun.position.set(-1.6, 8.2, 7.4); sun.target.position.set(2.2, 0, .6); sun.castShadow = true; sun.shadow.bias = -.0008; sun.shadow.radius = 4; sun.shadow.camera.near = 1; sun.shadow.camera.far = 26; streetScene.add(sun, sun.target);
  for (const lz of [-3, 3, -12, 11, -22]) { pool(streetScene, 'rgba(255,190,110,1)', 5.5, 5.5, .6, .034, lz, .42); pool(streetScene, 'rgba(255,190,110,1)', 2.2, 7, -3.0, -.03, lz, .3); }
  pool(streetScene, 'rgba(255,120,80,1)', 6, 6, 4.2, .036, 1.3, .4);
  for (const [z, c] of [[-8.4, '255,107,150'], [-16.5, '90,208,220'], [-23.5, '125,255,176']]) pool(streetScene, `rgba(${c},1)`, 4, 5, 4.9, .035, z, .34);
  const CARM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .18, metalness: .25 });
  for (const [x, col, v, z] of [[-4.5, 0xd9a13e, -7.5, -30], [-7.1, 0x7a1626, 9, 10], [-7.1, 0x16505a, 9, -22]]) {
    const c = makeStreetCar(col); if (v < 0) c.rotation.y = Math.PI; bake(c, [], CARM); c.position.set(x, -.03, z); streetScene.add(c);
    const beam = pool(c, 'rgba(255,240,200,1)', 3, 7, 0, .03, 5, .5); beam.userData.beam = 1; TRAFFIC.push({ c, v });
  }
  const N = 520, P = new Float32Array(N * 6), R = []; for (let i = 0; i < N; i++) R.push([rnd(-7, 7), rnd(0, 8), rnd(-9, 8.4), rnd(9, 13)]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fc0cc, transparent: true, opacity: .2, depthWrite: false })); m.frustumCulled = false; streetScene.add(m); RAIN = { R, P, g };
}
function updateStreetExtras(dt) {
  for (const t of TRAFFIC) { t.c.position.z += t.v * dt; if (t.c.position.z > 24) t.c.position.z = -44; if (t.c.position.z < -44) t.c.position.z = 24; }
  const { R, P, g } = RAIN; for (let i = 0; i < R.length; i++) { const d = R[i], o = i * 6; d[1] -= d[3] * dt; if (d[1] < 0) { d[1] += 8; d[0] = rnd(-7, 7); } P[o] = d[0]; P[o + 1] = d[1]; P[o + 2] = P[o + 5] = d[2]; P[o + 3] = d[0] + .03; P[o + 4] = d[1] + .32; } g.attributes.position.needsUpdate = true;
}

/* Wartezeiten in Sekunden. Sie laufen nach Uhrzeit weiter, auch wenn man kurz ins Casino geht oder neu lädt */
const CD = { sign: 20, beg: 12, steal: 10, caught: 20 };
function cdSet(k, s) { state.cd[k] = Date.now() + s * 1000; save(); }
function cdLeft(k) { return clamp(Math.ceil(((state.cd[k] || 0) - Date.now()) / 1000), 0, 60); }
function stBtn(id, txt, sub, off) { const b = $(id), key = txt + '|' + sub + '|' + off; if (b.dataset.k === key) return; b.dataset.k = key; b.innerHTML = txt + (sub ? `<small>${sub}</small>` : ''); b.disabled = off; }
function stSyncButtons() {
  const b = cdLeft('beg'), s = cdLeft('steal'), up = ST.signUp;
  stBtn('#stBeg', up ? 'Senken' : b ? 'Schild' : 'Schild heben', up ? `noch ${Math.ceil(ST.signT)} s` : b ? `in ${b} s` : '', !up && b > 0); $('#stBeg').classList.toggle('on', up);
  stBtn('#stSteal', 'Beklauen', s ? `in ${s} s` : '', s > 0 || ST.stealCooldown > 0);
}
function streetShot() { return innerWidth < innerHeight * .85 ? fixedShot([1.0, 2.55, 11.5], [1.2, 1.3, 0], 50) : fixedShot([1.05, 2.3, 9.6], [.75, 1.25, 1.3], 48); }
function goStreet() {
  if (mode === 'street' || mode === 'start') return; if (tourLeave(goStreet)) return;
  if (activeGame) leaveCurrentGame(); else uiReset();
  sfx('door'); sfx('door', { zu: 1, at: 1.1 }); fadeTo(() => {
    mode = 'street'; activeScene = streetScene; $('#modal').classList.add('hidden');
    if (ST.signUp) cdSet('beg', CD.beg); ST.signUp = false; ST.signK = 0; ST.begTimer = 0; ST.begT = 0; ST.dropT = .8; ST.stealCooldown = 0;
    if (ST.bottles.length < 3) { const spots = [[1.4, 2.2], [3.2, 1.4], [2.5, -.6]]; for (let i = ST.bottles.length; i < 3; i++) stAddBottle(spots[i][0] + rnd(-.2, .2), spots[i][1] + rnd(-.3, .3), true); }
    stSyncButtons(); stUpdateHud();
    stMsg(state.balance < 0 ? `Du stehst mit ${fmt(-state.balance)} in der Kreide. Was du hier verdienst, trägt die Schulden ab.` : 'Tipp Pfandflaschen an oder heb dein Schild. Wer klaut, trifft irgendwann die Polizei.');
    show('#street'); goShot(streetShot, 0); streetT = 0; quiet(); lower('Vor der Tür', 'Regen, acht Grad, keine Sperrstunde', 3.4); host(['a_st', 'a_st2']);
  });
}
function goStreetBack() {
  if (funds() < 1) { toast('Dein Kredit ist ausgeschöpft. Verdien dir draußen erst ein paar Euro.', 'loss'); sfx('lose'); return; }
  goLobby();
}
/* Der eigene Mann auf der Kiste: rechte Hand am Schild, linke auf dem Knie */
const _hold = new THREE.Vector3();
function stHold(k) {                                                            // Schild, Stiel und Hand gehören zusammen
  const h = ST.me, B = ST.sign, S = ST.signStick, a = .16 - B.rotation.z, y = lerp(.93, 1.14, k); B.position.x = 1.02; B.position.z = PLAYER_Z + .47; S.scale.y = 1.3; S.rotation.z = -a; S.position.set(1.02 - Math.sin(a) * .47, B.position.y - Math.cos(a) * .47, PLAYER_Z + .42);
  _hold.set(S.position.x - (S.position.y - y) * Math.tan(a), y, PLAYER_Z + .44); h.g.worldToLocal(_hold); (h.hand.l.rest = h.hand.l.rest || new THREE.Vector3()).copy(_hold);
}
/* Obstkiste und karierte Decke */
function crateMat() { return new THREE.MeshStandardMaterial({ roughness: .92, map: makeTex(256, 192, (g, w, h) => { g.fillStyle = '#17100a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { const y = i * 48 + 3; g.fillStyle = ['#7a5836', '#6c4c2d', '#80603c', '#6a4a2c'][i]; g.fillRect(0, y, w, 41); for (let q = 0; q < 26; q++) { g.fillStyle = `rgba(30,16,6,${.06 + Math.random() * .16})`; g.fillRect(Math.random() * w, y + Math.random() * 40, 30 + Math.random() * 90, 1.5); } } for (const x of [0, w - 34]) { g.fillStyle = '#5a3f26'; g.fillRect(x, 0, 34, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x ? x - 4 : 34, 0, 4, h); g.fillStyle = '#b9b2a4'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 17, i * 48 + 24, 3, 0, 7); g.fill(); } } g.fillStyle = 'rgba(20,10,4,.72)'; g.font = '700 34px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.fillText('ORANGEN', w / 2, 107); }) }); }
function rugMesh() {
  const g = new THREE.PlaneGeometry(.86, .66, 18, 14); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.min(1, Math.min(.43 - Math.abs(x), .33 - Math.abs(z)) * 14); p.setXYZ(i, x + Math.sin(z * 9) * .018, -.03 + e * (.026 + .016 * Math.sin(x * 11 + z * 5) + .012 * Math.sin(z * 15 - x * 4)), z + Math.sin(x * 7) * .02); } g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide, map: makeTex(256, 192, (c, w, h) => { c.fillStyle = '#7a2434'; c.fillRect(0, 0, w, h); for (const [n, col, b] of [[6, 'rgba(24,10,16,.55)', 20], [6, 'rgba(230,196,140,.5)', 3]]) for (let i = 0; i < n; i++) { c.fillStyle = col; c.fillRect(i * w / n + (b < 9 ? 30 : 6), 0, b, h); c.fillRect(0, i * h / n * 1.33 + (b < 9 ? 30 : 6), w, b); } }) }));
}
