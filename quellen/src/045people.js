/* =====================================================================
   Menschen: echte Körper und Kleidung, aufgenommene Bewegungen, Mimik,
   Blickkontakt und Arme, die wirklich nach Karten und Chips greifen
   ===================================================================== */
const PEO = { C: {}, K: {}, fps: 15, all: [], ok: false };
const HPAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20, 5, 5];
const ARM = { l: { cl: 6, up: 7, lo: 8, ha: 9, s: 1 }, r: { cl: 10, up: 11, lo: 12, ha: 13, s: -1 } };
const NB = 22, PART = { skin: 0, hair: 1, top: 2, sleeve: 3, pants: 4, shirt: 5, tie: 6, shoe: 7, eye: 8, hat: 9 };
const PART_ROUGH = [.52, .55, .82, .84, .86, .8, .5, .3, .08, .9], EXPR = ['blink', 'open', 'smile', 'angry', 'up'];

/* ---------- Entpacken ---------- */
function b64Bytes(s) {
  const T = b64Bytes.t || (b64Bytes.t = (() => { const t = new Uint8Array(128); 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'.split('').forEach((c, i) => { t[c.charCodeAt(0)] = i; }); return t; })());
  let n = s.length; while (n && (s.charCodeAt(n - 1) === 61 || s.charCodeAt(n - 1) < 33)) n--;
  const out = new Uint8Array(n * 3 >> 2); let o = 0, i = 0;
  for (; i + 3 < n; i += 4) { const v = T[s.charCodeAt(i)] << 18 | T[s.charCodeAt(i + 1)] << 12 | T[s.charCodeAt(i + 2)] << 6 | T[s.charCodeAt(i + 3)]; out[o++] = v >> 16; out[o++] = v >> 8 & 255; out[o++] = v & 255; }
  if (i < n) { const v = T[s.charCodeAt(i)] << 18 | T[s.charCodeAt(i + 1)] << 12 | (i + 2 < n ? T[s.charCodeAt(i + 2)] << 6 : 0); out[o++] = v >> 16; if (i + 2 < n) out[o++] = v >> 8 & 255; }
  return out;
}
function takeBlob(id) { const el = [...document.querySelectorAll('.' + id)]; if (!el.length) return null; const u = b64Bytes(el.map(e => e.textContent).join('')); el.forEach(e => e.remove()); const n = u[0] | u[1] << 8 | u[2] << 16 | u[3] << 24; return { H: JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + n))), seg: a => u.subarray(4 + n + a[0], 4 + n + a[0] + a[1]) }; }
async function unzip(u) {
  if (window.DecompressionStream) { try { return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); } catch (e) { /* dann von Hand */ } }
  return inflateRaw(u.subarray(2));
}
/* Kleiner eigener Entpacker für Browser ohne DecompressionStream */
function inflateRaw(src) {
  let out = new Uint8Array(src.length * 4), op = 0, ip = 0, bb = 0, bn = 0;
  const bits = n => { while (bn < n) { bb |= src[ip++] << bn; bn += 8; } const v = bb & (1 << n) - 1; bb >>>= n; bn -= n; return v; };
  const need = n => { if (op + n > out.length) { const o = new Uint8Array(Math.max(out.length * 2, op + n)); o.set(out); out = o; } };
  const tree = len => { const cnt = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(len.length); for (const l of len) cnt[l]++; cnt[0] = 0; for (let i = 1; i < 16; i++) off[i] = off[i - 1] + cnt[i - 1]; len.forEach((l, i) => { if (l) sym[off[l]++] = i; }); return { cnt, sym }; };
  const dec = t => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const c = t.cnt[l]; if (code - c < first) return t.sym[idx + code - first]; idx += c; first += c; first <<= 1; code <<= 1; } throw new Error('Datenfehler'); };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  let last = 0;
  while (!last) {
    last = bits(1); const type = bits(2); let L, D;
    if (type === 0) { bb = bn = 0; const n = src[ip] | src[ip + 1] << 8; ip += 4; need(n); out.set(src.subarray(ip, ip + n), op); op += n; ip += n; continue; }
    if (type === 1) { const l = []; for (let i = 0; i < 288; i++) l.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); L = tree(l); D = tree(Array(30).fill(5)); }
    else { const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = Array(19).fill(0); [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15].forEach((k, i) => { if (i < hc) cl[k] = bits(3); }); const ct = tree(cl), l = []; while (l.length < hl + hd) { const s = dec(ct); if (s < 16) l.push(s); else { const p = s === 16 ? l[l.length - 1] : 0; let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) l.push(p); } } L = tree(l.slice(0, hl)); D = tree(l.slice(hl)); }
    for (;;) { const s = dec(L); if (s === 256) break; if (s < 256) { need(1); out[op++] = s; continue; } const n = LB[s - 257] + bits(LE[s - 257]), d = dec(D), dist = DB[d] + bits(DE[d]); need(n); for (let i = 0; i < n; i++, op++) out[op] = out[op - dist]; }
  }
  return out.subarray(0, op);
}

/* ---------- Figuren und Bewegungen laden ---------- */
async function loadPeople(prog) {
  const B = takeBlob('dPeo'); if (!B) throw new Error('Figuren fehlen');
  const c = B.H.c, raw = await unzip(B.seg(c.b)); PEO.fps = c.fps; let o = 0;
  for (const k in c.clips) {
    const [n, kind, sp] = c.clips[k], W = 3 + NB * 3, F = new Float32Array(n * W);
    for (let ch = 0; ch < W; ch++) { let a = 0; for (let i = 0; i < n; i++) { const v = raw[o + ch * n + i] + (raw[o + (W + ch) * n + i] << 8); a += v & 1 ? -(v + 1 >> 1) : v >> 1; F[i * W + ch] = a / 4095; } }
    o += n * W * 2; const R = new Float32Array(n * 3), Q = new Float32Array(n * NB * 4);
    for (let i = 0; i < n; i++) { for (let k2 = 0; k2 < 3; k2++) R[i * 3 + k2] = F[i * W + k2]; for (let b = 0; b < NB; b++) { const x = F[i * W + 3 + b * 3], y = F[i * W + 4 + b * 3], z = F[i * W + 5 + b * 3], p = (i * NB + b) * 4; Q[p] = x; Q[p + 1] = y; Q[p + 2] = z; Q[p + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); } }
    PEO.K[k] = { n, loop: kind > 0, sp, R, Q, dur: (kind > 0 ? n : n - 1) / c.fps };
  }
  let i = 0;
  for (const h of B.H.p) { PEO.C[h.n] = await decodePerson(h, await unzip(B.seg(h.b)), B.seg(h.t)); if (prog) prog(++i / B.H.p.length); await new Promise(r => setTimeout(r)); }
  PEO.ok = true;
}
async function decodePerson(h, raw, img) {
  const nv = h.nv, nh = h.nh; let o = 0;
  const p8 = (n, k, out, st, off) => { for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) { a = a + raw[o++] & 255; out[i * st + off + c] = a; } } };
  const p16 = (n, k, out) => { for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) { a = a + raw[o + i] + (raw[o + n + i] << 8) & 65535; out[i * k + c] = a; } o += n * 2; } };
  const q = new Int16Array(nv * 3), oc = new Int8Array(nv * 2), uv = new Uint16Array(nv * 2), si = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4), me = new Uint8Array(nv * 4), mo = new Int8Array(nv * 16);
  p16(nv, 3, q); p8(nv, 2, oc, 2, 0); p16(nv, 2, uv); p8(nv, 4, si, 4, 0); p8(nv, 3, sw, 4, 1); p8(nv, 1, me, 4, 0); p8(nv, 1, me, 4, 1); for (let k = 0; k < 5; k++) p8(nh, 3, mo, 16, k * 3);
  const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    for (let c = 0; c < 3; c++) P[i * 3 + c] = q[i * 3 + c] / 32767 * h.e + h.c[c];
    sw[i * 4] = 255 - sw[i * 4 + 1] - sw[i * 4 + 2] - sw[i * 4 + 3];
    let x = oc[i * 2] / 127, y = oc[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); }
    const l = 127 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l;
  }
  const at = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), uv: new THREE.BufferAttribute(uv, 2, true), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true), aMeta: new THREE.BufferAttribute(me, 4) };
  for (let k = 0; k < 4; k++) { const a = new Int8Array(nv * 4); for (let i = 0; i < nh; i++) for (let c = 0; c < 4; c++) a[i * 4 + c] = mo[i * 16 + k * 4 + c]; at['aM' + k] = new THREE.BufferAttribute(a, 4, true); }
  const lod = h.l.map((n, li) => {
    const ix = new Uint16Array(n), hw = [0, nh]; let a = 0;
    for (let i = 0; i < n; i++) { const c = raw[o + i] + (raw[o + n + i] << 8); if (!li) { const g = c & 1, v = hw[g] - (c >> 1); ix[i] = v; if (v === hw[g]) hw[g]++; } else { a += c & 1 ? -(c + 1 >> 1) : c >> 1; ix[i] = a; } }
    o += n * 2; const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h.top * .5, 0), h.top * .72); return g;
  });
  const J = []; for (let i = 0; i < 24; i++) J.push(new THREE.Vector3(h.J[i * 3], h.J[i * 3 + 1], h.J[i * 3 + 2]));
  // Bild: kein Umweg über Adressen, damit auch strenge Browser mitspielen
  let bmp; try { bmp = await createImageBitmap(new Blob([img], { type: 'image/webp' }), { premultiplyAlpha: 'none' }); } catch (e) { bmp = await createImageBitmap(new Blob([img], { type: 'image/webp' })); }
  const tex = new THREE.Texture(bmp); tex.flipY = false; tex.premultiplyAlpha = false; tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; tex.needsUpdate = true;
  return { name: h.n, lod, J, tex, m: h.m, top: h.top, dirs: J.map((v, i) => { const k = { 7: 8, 8: 9, 11: 12, 12: 13 }[i]; return k ? J[k].clone().sub(v) : null; }) };
}

/* ---------- Haut, Haar und Stoff in einem Material; Farben je Körperteil ---------- */
const HU = { fill: { value: .28 } };                                              // weiches Licht aus Kamerarichtung, nur für Figuren
function humanMat(C, tint) {
  const m = new THREE.MeshStandardMaterial({ map: C.tex, roughness: 1, metalness: 0, side: THREE.DoubleSide, alphaTest: .42, skinning: true, envMapIntensity: .55 });
  const U = m.userData.U = { uT: { value: tint }, uR: { value: PART_ROUGH.slice() }, uM: { value: new Float32Array(5) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uF: HU.fill });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aMeta,aM0,aM1,aM2,aM3;uniform float uM[5],uR[10];uniform vec3 uT[10];varying vec3 vT;varying vec4 vK;')
      .replace('#include <begin_vertex>', 'vec3 transformed=position+aM0.xyz*uM[0]+vec3(aM0.w,aM1.xy)*uM[1]+vec3(aM1.zw,aM2.x)*uM[2]+aM2.yzw*uM[3]+aM3.xyz*uM[4];\nint pt=int(aMeta.x+.5);vT=uT[pt];vK=vec4(uR[pt],aMeta.y/255.,pt==0?1.:0.,pt==1?1.:0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;varying vec4 vK;uniform float uF;')
      .replace('#include <map_fragment>', 'vec4 tx=mapTexelToLinear(texture2D(map,vUv));tx.a=clamp((tx.a-.42)/max(fwidth(tx.a),.0001)+.5,0.,1.);diffuseColor=vec4(tx.rgb*vT,tx.a);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vK.x;')
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance=dotNL*directLight.color;vec3 wr=vec3(.38,.13,.06)*vK.z+vec3(.12)*vK.w;vec3 irrW=clamp((vec3(dot(geometry.normal,directLight.direction))+wr)/(1.+wr),0.,1.)*directLight.color;').replace('irradiance *= PI;','irradiance*=PI;irrW*=PI;').replace('directDiffuse += ( 1.0 - clearcoatDHR ) * irradiance','directDiffuse += ( 1.0 - clearcoatDHR ) * irrW'))
      .replace('#include <aomap_fragment>', 'float ao=vK.y;reflectedLight.indirectDiffuse*=mix(vec3(ao),vec3(ao*.9+.1,ao,ao),vK.z);reflectedLight.indirectSpecular*=ao*ao;reflectedLight.directDiffuse*=.45+.55*ao;reflectedLight.directSpecular*=ao;float hs=mix(1.,tx.g*tx.g*.8,vK.w);reflectedLight.directSpecular*=hs;reflectedLight.indirectSpecular*=mix(1.,hs*.5,vK.w);float fr=clamp(dot(geometry.normal,geometry.viewDir)*.75+.25,0.,1.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.9,.8)*(uF*fr*ao*(.55+.45*vK.z));reflectedLight.directDiffuse/=1.+max(0.,dot(reflectedLight.directDiffuse,vec3(.3,.6,.1))-mix(.36,.26,vK.z))*mix(1.25,1.9,vK.z);');
  };
  m.customProgramCacheKey = () => 'mensch'; return m;
}
const lin = h => { const c = new THREE.Color(h).convertSRGBToLinear(); return new THREE.Vector3(c.r, c.g, c.b); };

/* ---------- Hilfsgrößen ohne Müll im Speicher ---------- */
const _q = [...Array(8)].map(() => new THREE.Quaternion()), _v = [...Array(12)].map(() => new THREE.Vector3()), _m4 = new THREE.Matrix4();
const GQ = [...Array(24)].map(() => new THREE.Quaternion()), GP = [...Array(24)].map(() => new THREE.Vector3()), LQ = [...Array(24)].map(() => new THREE.Quaternion());
const PQ = new Float32Array(NB * 4), PR = new Float32Array(3), TQ = new Float32Array(NB * 4), TR = new Float32Array(3), smooth = k => { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); };
function poseAt(k, t, Q, R) {
  let f = t * PEO.fps; const n = k.n; if (k.loop) { f %= n; if (f < 0) f += n; } else f = Math.min(Math.max(f, 0), n - 1);
  const i = Math.floor(f), j = k.loop ? (i + 1) % n : Math.min(i + 1, n - 1), u = f - i, A = i * NB * 4, B = j * NB * 4, S = k.Q;
  for (let b = 0; b < NB * 4; b += 4) {
    const x = S[A + b], y = S[A + b + 1], z = S[A + b + 2], w = S[A + b + 3], X = S[B + b], Y = S[B + b + 1], Z = S[B + b + 2], W = S[B + b + 3], g = x * X + y * Y + z * Z + w * W < 0 ? -u : u, e = 1 - u;
    const a0 = x * e + X * g, a1 = y * e + Y * g, a2 = z * e + Z * g, a3 = w * e + W * g, l = 1 / Math.sqrt(a0 * a0 + a1 * a1 + a2 * a2 + a3 * a3); Q[b] = a0 * l; Q[b + 1] = a1 * l; Q[b + 2] = a2 * l; Q[b + 3] = a3 * l;
  }
  for (let c = 0; c < 3; c++) R[c] = k.R[i * 3 + c] * (1 - u) + k.R[j * 3 + c] * u;
}
/* Handlage: Finger in Richtung f, Handfläche in Richtung p */
const HAND = s => { const f = new THREE.Vector3(.429 * s, -.473, .769).normalize(), n = new THREE.Vector3(-.751 * s, -.66, .014); n.addScaledVector(f, -n.dot(f)).normalize(); const c = new THREE.Vector3().crossVectors(n, f); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, n, c)).invert(); };
const HANDI = { l: HAND(1), r: HAND(-1) };
function handQ(out, side, f, p) { const n = _v[10].copy(p).addScaledVector(f, -p.dot(f)).normalize(), c = _v[11].crossVectors(n, f); return out.setFromRotationMatrix(_m4.makeBasis(f, n, c)).multiply(HANDI[side]); }

class Human {
  constructor(name, o = {}) {
    const C = this.C = PEO.C[name] || PEO.C.jean, tint = [...Array(10)].map(() => new THREE.Vector3(1, 1, 1)); this.name = name; this.o = o; this.g = new THREE.Group(); this.g.userData.h = this;
    const T = Object.assign({ hair: 0x3a2a20, top: 0x23242c, sleeve: 0x23242c, pants: 0x1b1c22, shirt: 0xf2efe8, tie: 0x7c1526, shoe: 0x6a6460, hat: 0x2a2228, eye: 0xd6d6d6 }, o.tint); for (const k in T) if (PART[k] !== undefined) tint[PART[k]].copy(lin(T[k]));
    this.mat = humanMat(C, tint); this.U = this.mat.userData.U; this.mesh = new THREE.SkinnedMesh(C.lod[1], this.mat); this.mesh.castShadow = true; this.mesh.receiveShadow = false;
    this.bones = C.J.map((v, i) => { const b = new THREE.Bone(); b.position.copy(HPAR[i] < 0 ? v : _v[0].subVectors(v, C.J[HPAR[i]])); return b; });
    this.bones.forEach((b, i) => { if (HPAR[i] >= 0) this.bones[HPAR[i]].add(b); }); this.mesh.add(this.bones[0]);
    this.mesh.bind(new THREE.Skeleton(this.bones, C.J.map(v => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z))), new THREE.Matrix4()); this.g.add(this.mesh);
    const s = o.scale || .94; this.g.scale.setScalar(s); this.scale = s;
    const bl = new THREE.Mesh(geo('blob', () => new THREE.PlaneGeometry(1, 1)), PEO.blob || (PEO.blob = new THREE.MeshBasicMaterial({ map: makeTex(64, 64, g => { const d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.75)'); d.addColorStop(.5, 'rgba(0,0,0,.34)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })));
    bl.rotation.x = -Math.PI / 2; bl.position.y = .012; bl.scale.set(.95, .8, 1); bl.renderOrder = 1; this.blob = bl; this.g.add(bl);
    this.bk = o.idle || 'steh'; this.cur = { k: this.bk, t: Math.random() * 9, r: o.rate || .92 + Math.random() * .16 }; this.fade = 1; this.fadeD = .3; this.from = new Float32Array(NB * 4); this.fromR = new Float32Array(3); this.one = null;
    this.lq = new THREE.Vector3(0, 0, 1); this.look = null; this.lookW = 1; this.sac = new THREE.Vector2(); this.sacT = 0; this.blT = 1 + Math.random() * 4; this.ex = new Float32Array(5); this.exT = new Float32Array(5); this.moodT = 0; this.base0 = Object.assign({}, o.mood); this.talk = 0;
    this.hand = { l: { rest: null, w: 0, r: null, p: new THREE.Vector3(), ok: false }, r: { rest: null, w: 0, r: null, p: new THREE.Vector3(), ok: false } }; this.lean = new THREE.Vector2(); this.top = null; this.tw = 0; this.post = o.post || 0; this.spread = o.spread || 0; this.skip = 0; this.lv = 1;
    PEO.all.push(this); this.setMood();
  }
  tint(k, hex) { this.U.uT.value[PART[k]].copy(lin(hex)); return this; }

  go(c, fade) { this.snap = true; this.next = { c, fade }; }
  base(k, rate = 1, fade = .35) { if (this.bk === k && !this.one) { this.cur.r = rate; return this; } this.bk = k; this.bR = rate; this.one = null; this.go({ k, t: Math.random() * PEO.K[k].dur * (PEO.K[k].sp ? 0 : 1), r: rate }, fade); return this; }
  play(k, o = {}) { this.one = { done: o.done, out: o.out || .35 }; this.go({ k, t: o.from || 0, r: o.rate || 1, end: o.to }, o.fade || .22); return this; }
  /* Nur der Oberkörper spielt eine Bewegung, Beine bleiben wie sie sind (Sitzende, Croupiers am Tisch) */
  act(k, o = {}) { this.top = { k, t: o.from || 0, r: o.rate || 1, end: o.to || PEO.K[k].dur, i: o.fade || .3, o: o.out || .4, m: o.max || 1 }; return this; }
  setMood(m, sec = 0) { const b = Object.assign({}, this.base0, m); EXPR.forEach((e, i) => { this.exT[i] = b[e] || 0; }); this.moodT = m ? sec || 1e9 : 0; return this; }
  say(sec) { this.talk = Math.max(this.talk, sec); return this; }
  rest(l, r) { this.hand.l.rest = l ? new THREE.Vector3(...l) : null; this.hand.r.rest = r ? new THREE.Vector3(...r) : null; return this; }
  /* Griff zu einem Punkt der Welt; Seite wird passend gewählt */
  reach(p, o = {}) { return this.path([[p, o.up || .24]], o); }
  /* Weg der Hand über mehrere Punkte: [[Ort, Sekunden], …], danach zurück in die Ruhe */
  path(list, o = {}) {
    const L = list.map(([p, d]) => ({ p: this.g.worldToLocal(p.clone()), d })), v = L[0].p, s = o.side || (v.x > 0 ? 'l' : 'r'), h = this.hand[s], live = h.w > .3;
    h.r = { L, i: 0, t: 0, hold: o.hold || .1, down: o.down || .34, arc: o.arc === undefined ? .08 : o.arc, from: live ? h.p.clone() : null }; if (o.look !== false) this.glance(list[list.length - 1][0], .5 + L.reduce((a, q) => a + q.d, 0)); return s;
  }
  glance(p, sec = 1) { this.gl = { p: p.clone && p !== camera.position ? p.clone() : p, t: sec }; return this; }
  handPos(s, out) { this.bones[ARM[s].ha].updateWorldMatrix(true, false); return out.setFromMatrixPosition(this.bones[ARM[s].ha].matrixWorld); }
  update(dt) {
    const C = this.C, g = this.g, K = PEO.K;
    // --- Bewegung
    const c = this.cur; c.t += dt * c.r;
    if (this.one && !this.next) { const end = c.end || K[c.k].dur; if (c.t >= end - this.one.out * c.r) { const d = this.one.done; const out = this.one.out; this.one = null; this.go({ k: this.bk, t: Math.random() * K[this.bk].dur, r: this.bR || 1 }, out); if (d) d(); } }
    poseAt(K[this.cur.k], this.cur.t, PQ, PR);
    if (this.fade < 1) this.mix(dt);
    if (this.next) { this.from.set(PQ); this.fromR.set(PR); this.cur = this.next.c; this.fade = 0; this.fadeD = this.next.fade || .3; this.next = null; }
    for (let b = 0; b < NB; b++) LQ[b].set(PQ[b * 4], PQ[b * 4 + 1], PQ[b * 4 + 2], PQ[b * 4 + 3]);
    if (this.top) {
      const T = this.top; T.t += dt * T.r; if (T.t >= T.end) { this.top = null; this.tw = 0; } else {
        this.tw = smooth(Math.min(T.t / T.r / T.i, (T.end - T.t) / T.r / T.o, 1)) * T.m; poseAt(PEO.K[T.k], T.t, TQ, TR); for (let b = 1; b < 14; b++) LQ[b].slerp(_q[0].set(TQ[b * 4], TQ[b * 4 + 1], TQ[b * 4 + 2], TQ[b * 4 + 3]), this.tw); }
    }
    if (this.post) { const q = _q[0].setFromAxisAngle(_v[0].set(1, 0, 0), -this.post * (1 - this.tw * .6) / 2); LQ[1].premultiply(q); LQ[2].premultiply(q); LQ[4].premultiply(_q[1].setFromAxisAngle(_v[0], this.post * .5)); }
    const H = this.hand, any = H.l.rest || H.r.rest || H.l.r || H.r.r || H.l.w > .01 || H.r.w > .01;
    if (this.spread) { const a = this.spread; LQ[7].premultiply(_q[0].setFromAxisAngle(_v[0].set(0, 0, 1), a)); LQ[11].premultiply(_q[0].setFromAxisAngle(_v[0], -a)); }
    if (any) this.arms(dt);
    else if (Math.abs(this.lean.x) + Math.abs(this.lean.y) > .002) { this.lean.multiplyScalar(Math.exp(-dt * 7)); this.bend(); }
    this.fk(0, NB);
    if (any) { this.ik('l'); this.ik('r'); }
    this.head(dt);
    for (let b = 0; b < 24; b++) this.bones[b].quaternion.copy(LQ[b]);
    this.bones[0].position.set(C.J[0].x + PR[0] * C.J[0].y, C.J[0].y * (1 + PR[1]), C.J[0].z + PR[2] * C.J[0].y);
    this.blob.position.x = PR[0]; this.blob.position.z = PR[2];
    this.face(dt);
  }
  mix(dt) {
    this.fade = Math.min(1, this.fade + dt / this.fadeD); const u = this.fade * this.fade * (3 - 2 * this.fade), F = this.from;
    for (let b = 0; b < NB * 4; b += 4) { const d = F[b] * PQ[b] + F[b + 1] * PQ[b + 1] + F[b + 2] * PQ[b + 2] + F[b + 3] * PQ[b + 3], e = d < 0 ? -(1 - u) : 1 - u; let l = 0; for (let k = 0; k < 4; k++) { PQ[b + k] = F[b + k] * e + PQ[b + k] * u; l += PQ[b + k] * PQ[b + k]; } l = 1 / Math.sqrt(l); for (let k = 0; k < 4; k++) PQ[b + k] *= l; }
    for (let k = 0; k < 3; k++) PR[k] = this.fromR[k] * (1 - u) + PR[k] * u;
  }
  fk(a, b) { const J = this.C.J; for (let i = a; i < b; i++) { const p = HPAR[i]; if (p < 0) { GQ[i].copy(LQ[i]); GP[i].set(J[0].x + PR[0] * J[0].y, J[0].y * (1 + PR[1]), J[0].z + PR[2] * J[0].y); } else { GQ[i].multiplyQuaternions(GQ[p], LQ[i]); GP[i].subVectors(J[i], J[p]).applyQuaternion(GQ[p]).add(GP[p]); } } }
  bend() { const q = _q[0].setFromEuler(_e.set(this.lean.y / 3, 0, -this.lean.x / 3)); for (const b of [1, 2, 3]) LQ[b].premultiply(q); LQ[4].premultiply(_q[1].copy(q).invert()); }
  /* Ziele beider Hände fortschreiben und den Oberkörper mitnehmen */
  arms(dt) {
    let lx = 0, ly = 0;
    for (const s of ['l', 'r']) {
      const h = this.hand[s], R = h.r, free = 1 - this.tw;
      if (R) {
        R.t += dt; let S = R.L[R.i];
        if (S && R.t >= S.d) { R.from = S.p; R.t = 0; R.i++; S = R.L[R.i]; }
        if (S) { const e = smooth(R.t / S.d); if (R.from) h.p.lerpVectors(R.from, S.p, e); else h.p.copy(S.p); h.p.y += Math.sin(Math.PI * e) * R.arc; h.w = R.from ? Math.min(1, h.w + dt * 5) : Math.max(h.w, e); }
        else if (R.t < R.hold) { h.p.copy(R.from); h.w = Math.min(1, h.w + dt * 5); }
        else { const e = smooth((R.t - R.hold) / R.down); if (h.rest) { h.p.lerpVectors(R.from, h.rest, e); h.p.y += Math.sin(Math.PI * e) * R.arc * .7; } else h.w = 1 - e; if (R.t >= R.hold + R.down) h.r = null; }
      } else if (h.rest) { h.p.lerp(h.rest, 1 - Math.exp(-dt * 10)); if (h.w < .02) h.p.copy(h.rest); h.w += (free - h.w) * (1 - Math.exp(-dt * 7)); } else h.w = Math.max(0, h.w - dt * 3.2);
      if (h.w > .01) { const J = this.C.J, a = ARM[s], reach = (this.C.dirs[a.up].length() + this.C.dirs[a.lo].length()) * .95; const S = _v[1].copy(J[a.up]); S.y += PR[1] * J[0].y; S.z += .02; const dx = h.p.x - S.x, dy = h.p.y + .045 - S.y, dz = h.p.z - S.z, hz = Math.hypot(dx, dz) || 1, d = Math.hypot(Math.max(0, hz - .125), dy), ex = Math.min(.8, Math.max(0, (d - reach) / .55)) * h.w; lx += ex * dx / hz * .8; ly += ex * dz / hz; }
    }
    const k = 1 - Math.exp(-dt * 11); this.lean.x += (Math.max(-.6, Math.min(.6, lx)) - this.lean.x) * k; this.lean.y += (Math.min(.85, ly) - this.lean.y) * k; this.bend();
  }
  ik(s) {
    const h = this.hand[s], a = ARM[s], w = h.w; if (w < .01) return;
    const D = this.C.dirs, S = GP[a.up], La = D[a.up].length(), Lb = D[a.lo].length();
    const hd = _v[1].set(h.p.x - S.x, 0, h.p.z - S.z); if (hd.lengthSq() < .0004) hd.set(0, 0, 1); hd.normalize().lerp(_v[2].set(-.25 * a.s, 0, 1), .45).normalize();
    const T = _v[3].copy(h.p).addScaledVector(hd, -.125); T.y += .045;
    const d = _v[4].subVectors(T, S); let L = d.length(); d.divideScalar(L); L = Math.min(L, (La + Lb) * .992); const cA = Math.max(-1, Math.min(1, (La * La + L * L - Lb * Lb) / (2 * La * L))), sA = Math.sqrt(1 - cA * cA);
    const po = _v[5].set(.62 * a.s, -.72, -.42); po.addScaledVector(d, -po.dot(d)).normalize();
    const u1 = _v[6].copy(d).multiplyScalar(cA).addScaledVector(po, sA), E = _v[7].copy(S).addScaledVector(u1, La), W = _v[8].copy(S).addScaledVector(d, L), l1 = _v[9].subVectors(W, E).normalize();
    // Oberarm, Unterarm, Hand: kleinste Drehung aus der Ruhelage
    const up = _q[2].setFromUnitVectors(_v[2].copy(D[a.up]).normalize().applyQuaternion(GQ[a.cl]), u1).multiply(GQ[a.cl]);
    const lo = _q[3].setFromUnitVectors(_v[2].copy(D[a.lo]).normalize().applyQuaternion(up), l1).multiply(up);
    const ha = handQ(_q[4], s, _v[2].copy(hd).setY(-.28).normalize(), _v[0].set(-.12 * a.s, -1, 0));
    // halbe Handdrehung auf den Unterarm verteilen
    const rel = _q[5].copy(lo).invert().multiply(ha), ax = _v[2].copy(D[a.lo]).normalize(), pr = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z; const tw = _q[6].set(ax.x * pr, ax.y * pr, ax.z * pr, rel.w); if (tw.lengthSq() > 1e-6) { tw.normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w); lo.multiply(tw.slerp(_q[7].set(0, 0, 0, 1), .45)); }
    LQ[a.up].slerp(_q[5].copy(GQ[a.cl]).invert().multiply(up), w); LQ[a.lo].slerp(_q[5].copy(up).invert().multiply(lo), w); LQ[a.ha].slerp(_q[5].copy(lo).invert().multiply(ha), w);
    this.fk(a.up, a.ha + 1);
  }
  head(dt) {
    let T = null; if (this.gl) { this.gl.t -= dt; T = this.gl.p; if (this.gl.t <= 0) this.gl = null; } if (!T) T = typeof this.look === 'function' ? this.look() : this.look;
    const f = _v[1].set(0, 0, 1).applyQuaternion(GQ[5]), want = _v[2]; let w = 0;
    if (T) { this.g.worldToLocal(want.copy(T)).sub(GP[5]); want.y -= .06; want.normalize(); const cf = _v[3].set(0, 0, 1).applyQuaternion(GQ[3]); if (want.x * cf.x + want.z * cf.z > -.25) w = 1; }
    if (!w) want.copy(f); else { let yaw = Math.atan2(want.x, want.z), pit = Math.asin(Math.max(-1, Math.min(1, want.y))); yaw = Math.max(-1.15, Math.min(1.15, yaw)); pit = Math.max(-.75, Math.min(.5, pit)); want.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); }
    if (this.hold === undefined) this.hold = 0; this.hold += ((w ? this.lookW : 0) - this.hold) * (1 - Math.exp(-dt * 5)); this.lq.lerp(want, 1 - Math.exp(-dt * 7)).normalize();
    const R = _q[2].setFromUnitVectors(f, this.lq), k = this.hold * .86;
    if (k > .01) { const n = _q[3].set(0, 0, 0, 1).slerp(R, k * .4).multiply(GQ[4]), hd = _q[4].set(0, 0, 0, 1).slerp(R, k).multiply(GQ[5]), ff = _v[5].set(0, 0, 1).applyQuaternion(hd), sd = _v[6].set(0, 1, 0).cross(ff).normalize(), a = Math.asin(clamp(_v[7].set(0, 1, 0).applyQuaternion(hd).dot(sd), -1, 1)), ex = (a - clamp(a, -.09, .09)) * this.hold;       // Seitneigung der Aufnahme auf ein paar Grad begrenzen
      if (ex) { hd.premultiply(_q[6].setFromAxisAngle(ff, ex)); n.premultiply(_q[6].setFromAxisAngle(ff, ex * .45)); } LQ[4].copy(_q[5].copy(GQ[3]).invert().multiply(n)); LQ[5].copy(_q[5].copy(n).invert().multiply(hd)); GQ[5].copy(hd); }
    // Augen: Rest des Weges plus kleine Sprünge
    if ((this.sacT -= dt) < 0) { this.sacT = .35 + Math.random() * 1.8; this.sac.set((Math.random() - .5) * .16, (Math.random() - .5) * .08); }
    const e = _v[4].copy(w ? want : f).applyQuaternion(_q[5].copy(GQ[5]).invert()); let ey = Math.atan2(e.x, e.z) + this.sac.x, ep = Math.asin(Math.max(-1, Math.min(1, e.y))) + this.sac.y; ey = Math.max(-.5, Math.min(.5, ey)); ep = Math.max(-.3, Math.min(.26, ep));
    LQ[22].setFromEuler(_e.set(-ep, ey, 0)); LQ[23].copy(LQ[22]);
  }
  face(dt) {
    const x = this.ex, k = 1 - Math.exp(-dt * 9), M = this.U.uM.value, S = this.C.m; if (this.moodT && this.moodT < 1e8 && (this.moodT -= dt) <= 0) this.setMood();
    for (let i = 1; i < 5; i++) x[i] += (this.exT[i] - x[i]) * k;
    if ((this.blT -= dt) < 0) this.blT = Math.random() < .15 ? .28 : 1.6 + Math.random() * 4.2; const bl = this.blT < .16 ? Math.sin(this.blT / .16 * Math.PI) : 0;
    let op = x[1]; if (this.talk > 0) { this.talk -= dt; const t = this.cur.t * 1; op = Math.max(op, this.amp !== undefined ? this.amp : Math.max(0, .34 + .3 * Math.sin(t * 17.3) + .28 * Math.sin(t * 27.1 + 1))); }
    M[0] = Math.max(bl, x[0]) * S[0]; M[1] = op * S[1]; M[2] = x[2] * S[2]; M[3] = x[3] * S[3]; M[4] = x[4] * S[4];
  }
}
const _e = new THREE.Euler();
const hPx = (h, d) => h / (d * 2 * Math.tan(camera.fov * Math.PI / 360)) * renderer.domElement.height;
function updateHumans(dt) {
  const cut = gfx.cur === 'niedrig' ? 1.9 : gfx.cur === 'mittel' ? 1.25 : .9;
  for (const h of PEO.all) {
    let o = h.g, vis = true; while (o.parent) { if (!o.visible) { vis = false; break; } o = o.parent; } if (!vis || o !== activeScene) continue;
    const e = h.g.matrixWorld.elements, dx = e[12] - camera.position.x, dy = e[13] + .9 - camera.position.y, dz = e[14] - camera.position.z, d = Math.hypot(dx, dy, dz), px = hPx(1.75 * h.scale, Math.max(.3, d)) / cut;
    const lv = h === RG.hero ? px > 200 ? 0 : 1 : px > 420 ? 0 : px > 130 ? 1 : 2; if (lv !== h.lv) { h.lv = lv; h.mesh.geometry = h.C.lod[lv]; }
    const front = dx * _cd.x + dy * _cd.y + dz * _cd.z > -1.5; h.acc = (h.acc || 0) + dt; if (!front && !h.hand.l.r && !h.hand.r.r && !h.one) { h.cur.t += dt * h.cur.r; h.acc = 0; continue; }
    if (lv === 2 && (h.skip ^= 1)) continue; h.update(Math.min(.12, h.acc)); h.acc = 0;
  }
}
const _cd = new THREE.Vector3(0, 0, -1);

/* ---------- Zubehör ---------- */
function addShades(h, tint = 0x0b0b0e) {
  const J = h.C.J, b = h.bones[5], g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: tint, roughness: .12, metalness: .1, envMapIntensity: 1.6 }), l = J[22], r = J[23], hx = J[5];
  for (const e of [l, r]) { const s = new THREE.Mesh(geo('lens', () => { const q = new THREE.SphereGeometry(.03, 14, 10, 0, 6.3, 0, 1.25); q.rotateX(Math.PI / 2); q.scale(1.02, .82, .5); return q; }), m); s.position.set(e.x * 1.04, e.y - .004, e.z + .012).sub(hx); g.add(s); }
  const br = new THREE.Mesh(geo('bridge', () => new THREE.BoxGeometry(.03, .006, .006)), m); br.position.set(0, l.y + .006, l.z + .026).sub(hx); g.add(br);
  for (const s of [1, -1]) { const t = new THREE.Mesh(geo('temple', () => new THREE.BoxGeometry(.004, .008, .115)), m); t.position.set(s * (Math.abs(l.x) + .044), l.y + .006, l.z - .042).sub(hx); t.rotation.y = s * .06; g.add(t); }
  b.add(g); return g;
}
function addCap(h, col = 0x14213f) {
  const J = h.C.J, g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: col, roughness: .7 }), sh = new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: .15 }), y = h.C.top - J[5].y;
  const a = new THREE.Mesh(new THREE.CylinderGeometry(.128, .104, .055, 26), m); a.position.set(0, y - .005, .012); const b = new THREE.Mesh(new THREE.CylinderGeometry(.104, .102, .035, 26), sh); b.position.set(0, y - .045, .012); const c = new THREE.Mesh(new THREE.CylinderGeometry(.108, .112, .008, 26, 1, false, -.95, 1.9), sh); c.position.set(0, y - .06, .05); c.rotation.x = .26; const d = new THREE.Mesh(new THREE.CircleGeometry(.02, 12), goldMat); d.position.set(0, y - .02, .124); d.rotation.x = -.25;
  g.add(a, b, c, d); for (const e of [a, b, c, d]) e.scale.multiplyScalar(1); h.bones[5].add(g); return g;
}
/* Sektglas in die Hand */
const glassMat = new THREE.MeshStandardMaterial({ color: 0xfff6e0, roughness: .05, metalness: 0, transparent: true, opacity: .32, envMapIntensity: 2.4 }), wineMat = new THREE.MeshStandardMaterial({ color: 0xe8b84a, roughness: .1, emissive: 0x7a4a08, emissiveIntensity: .35 });
function addGlass(h, s = 'r') {
  const g = new THREE.Group(), P = [[.0, 0], [.028, 0], [.027, .004], [.004, .01], [.0035, .085], [.012, .1], [.023, .125], [.025, .165], [.021, .205]].map(p => new THREE.Vector2(p[0], p[1]));
  g.add(new THREE.Mesh(geo('flute', () => new THREE.LatheGeometry(P, 16)), glassMat)); const w = new THREE.Mesh(geo('sekt', () => new THREE.CylinderGeometry(.0225, .013, .062, 14)), wineMat); w.position.y = .137; g.add(w);
  const f = new THREE.Vector3(.429 * ARM[s].s, -.473, .769).normalize(), n = new THREE.Vector3(-.751 * ARM[s].s, -.66, .014); g.position.copy(f).multiplyScalar(.095).addScaledVector(n, .042);
  const side = new THREE.Vector3(-.38 * ARM[s].s, .448, .809).normalize(); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), side); g.translateY(-.085); h.bones[ARM[s].ha].add(g); return g;
}
/* Einheitliche Bestellung: Figur, Kleidung, Laune */
function cast(name, o = {}) {
  const h = new Human(name, o); if (o.shades) addShades(h); if (o.cap) addCap(h); if (o.glass) addGlass(h, o.glass === true ? 'r' : o.glass); return h.g;
}
const headTop = p => { const h = p.userData.h; return h ? h.C.top * h.scale : 1.7; };
/* Schrittfrequenz passend zum Tempo in Metern je Sekunde */
Human.prototype.stride = function (v, clip = 'geh') { const k = PEO.K[clip], J = this.C.J, leg = this.C.dirs && J[14].distanceTo(J[15]) + J[15].distanceTo(J[16]); return this.base(clip, clamp(v / (k.sp * leg * .94 * this.scale), .4, 2.4), .3); };
function dropHuman(h) { if (!h) return; const i = PEO.all.indexOf(h); if (i >= 0) PEO.all.splice(i, 1); h.mat.dispose(); h.mesh.skeleton.dispose && h.mesh.skeleton.dispose(); }
