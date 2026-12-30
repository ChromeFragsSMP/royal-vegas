/* =====================================================================
   Bild: Renderer, echte Farben, HDR-Glanz (Bloom), Schatten, Umgebungslicht
   ===================================================================== */
/* Alle Farbwerte sind sRGB notiert. r128 rechnet linear, also hier einmal zentral umrechnen – sonst wirkt alles ausgewaschen. */
for (const k of ['MeshStandardMaterial', 'MeshBasicMaterial', 'SpriteMaterial']) {
  const Base = THREE[k];
  THREE[k] = class extends Base {
    constructor(p) { super(p); if (p && p.color !== undefined) this.color.convertSRGBToLinear(); if (p && p.emissive !== undefined) this.emissive.convertSRGBToLinear(); }
  };
}
const canvas = $('#scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const GL2 = renderer.capabilities.isWebGL2;
const HDR = GL2 ? !!(renderer.extensions.get('EXT_color_buffer_float') || renderer.extensions.get('EXT_color_buffer_half_float')) : false;
renderer.outputEncoding = THREE.LinearEncoding;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.info.autoReset = false;

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 140);
const hall = new THREE.Scene(), streetScene = new THREE.Scene();
let activeScene = hall;
let clockLast = performance.now();
/* Kamera = Ort, Blickpunkt, Öffnungswinkel und Bildversatz (damit nichts hinter Kopf- und Bedienleiste liegt) */
const cam = { pos: new THREE.Vector3(0, 7, 16), look: new THREE.Vector3(0, 1.2, -4), fov: 46, ox: 0, oy: 0 };
let camAnim = null;
function applyCam() {
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  camera.fov = cam.fov; camera.aspect = innerWidth / innerHeight;
  camera.setViewOffset(innerWidth, innerHeight, cam.ox, cam.oy, innerWidth, innerHeight);
}

/* ---------- Bildqualität ---------- */
const GFX = { niedrig: { dpr: 1, ms: 0, bloom: false, shadow: 0 }, mittel: { dpr: 1.5, ms: 4, bloom: true, shadow: 1024, depth: true }, hoch: { dpr: 2, ms: 4, bloom: true, shadow: 2048, depth: true, ao: true, mirror: .5 } };
const gfx = { cur: '', q: null, dprK: 1, slow: 0, acc: 0, n: 0 };
const autoLevel = () => { const g = Math.min(innerWidth, innerHeight) < 720 ? 'mittel' : 'hoch', m = state.gfxAuto; return m === 'niedrig' || m === 'mittel' ? m : g; };       // was sich auf diesem Gerät schon einmal bewährt hat
const post = {};
{
  const quadGeo = new THREE.PlaneGeometry(2, 2), vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;' + fs, depthTest: false, depthWrite: false });
  post.scene = new THREE.Scene(); post.cam = new THREE.Camera();
  post.quad = new THREE.Mesh(quadGeo); post.quad.frustumCulled = false; post.scene.add(post.quad);
  post.bright = mk('uniform sampler2D t;uniform vec2 px;vec3 s(vec2 o){return min(texture2D(t,v+o*px).rgb,vec3(6.));}void main(){vec3 c=(s(vec2(-1.))+s(vec2(1.))+s(vec2(-1.,1.))+s(vec2(1.,-1.)))*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.02,2.1,l),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
  post.blur = mk('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new THREE.Vector2() } });
  const DEP = 'uniform sampler2D d;uniform mat4 ip;vec3 P(vec2 u){vec4 p=ip*vec4(vec3(u,texture2D(d,u).x)*2.-1.,1.);return p.xyz/p.w;}float H(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}';
  /* Umgebungsverdeckung: wo Flächen sich nahe kommen, wird es dunkler */
  post.ao = mk(DEP + `uniform vec2 px;uniform vec2 sc;
    void main(){vec3 p=P(v);if(p.z<-40.){gl_FragColor=vec4(1.);return;}
    vec3 r=P(v+vec2(px.x,0.)),l=P(v-vec2(px.x,0.)),t=P(v+vec2(0.,px.y)),b=P(v-vec2(0.,px.y));
    vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l,dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b,n=normalize(cross(dx,dy));
    float a=H(floor(mod(gl_FragCoord.xy,4.))+.5)*6.2832,o=0.;vec2 s=sc*min(.5/-p.z,.22);
    for(int i=0;i<12;i++){float f=(float(i)+.5)/12.,q=a+float(i)*2.39996;vec3 w=P(v+vec2(cos(q),sin(q))*s*f)-p;float m=dot(w,w);o+=max(0.,dot(w,n)+p.z*.0016-.004)/(m+.012)*smoothstep(.3,.02,m);}
    gl_FragColor=vec4(vec3(clamp(1.-o*.052,0.,1.)),1.);}`, { d: { value: null }, ip: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, sc: { value: new THREE.Vector2() } });
  post.aob = mk(DEP + 'uniform sampler2D t;uniform vec2 px;void main(){float z=P(v).z,s=0.,w=0.;for(int x=0;x<4;x++)for(int y=0;y<4;y++){vec2 u=v+(vec2(float(x),float(y))-1.5)*px;float q=exp(-abs(P(u).z-z)*9./max(1.,-z*.35));s+=texture2D(t,u).r*q;w+=q;}gl_FragColor=vec4(vec3(s/max(w,.0001)),1.);}', { d: { value: null }, ip: { value: new THREE.Matrix4() }, t: { value: null }, px: { value: new THREE.Vector2() } });
  /* Tiefenschärfe für Nahaufnahmen, runde Unschärfescheiben */
  post.dof = mk(DEP + `uniform sampler2D t;uniform vec2 px;uniform float fo,ap;float C(float z){return clamp(abs(z-fo)/(z*fo)*ap,0.,1.)*10.;}
    void main(){float z=-P(v).z,c=C(z),n=1.,r=1.,a=0.;vec3 s=min(texture2D(t,v).rgb,vec3(5.));for(int i=0;i<42;i++){a+=2.39996;vec2 u=v+vec2(cos(a),sin(a))*px*r;float q=-P(u).z,e=C(q);if(q>z)e=min(e,c*2.);float m=smoothstep(r-.6,r+.6,e);s+=mix(s/n,min(texture2D(t,u).rgb,vec3(5.)),m);n+=1.;r+=1.25/r;if(r>10.)break;}gl_FragColor=vec4(s/n,c/10.);}`, { d: { value: null }, ip: { value: new THREE.Matrix4() }, t: { value: null }, px: { value: new THREE.Vector2() }, fo: { value: 5 }, ap: { value: 0 } });
  post.out = mk(`uniform sampler2D t,b1,b2,ta,td;uniform float k,time,ka,kd;uniform vec2 px;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec3 c=texture2D(t,v).rgb;vec3 nb=min(texture2D(t,v+vec2(px.x,0.)).rgb,2.)+min(texture2D(t,v-vec2(px.x,0.)).rgb,2.)+min(texture2D(t,v+vec2(0.,px.y)).rgb,2.)+min(texture2D(t,v-vec2(0.,px.y)).rgb,2.);c=max(c+(min(c,2.)-nb*.25)*.22*(1.-kd),0.);
    if(kd>0.){vec4 q=texture2D(td,v);c=mix(c,q.rgb,smoothstep(.06,.24,q.a));}
    if(ka>0.){float a=texture2D(ta,v).r,h=max(c.r,max(c.g,c.b));a=mix(a,1.,smoothstep(.7,1.8,h));c*=mix(vec3(1.),vec3(a*a*.35+a*.65)+vec3(.05,.012,0.)*(1.-a),ka);}
    c+=(texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.75)*k;
    c=aces(c*.82);c=pow(c,vec3(1./2.2));
    float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.06);c=mix(c,c*c*(3.-2.*c),.16);c+=vec3(-.012,.004,.016)*(1.-l)*(1.-l)*l*4.+vec3(.012,.004,-.012)*l*l;
    vec2 q=v-.5;c*=1.-dot(q,q)*.55;
    c+=(fract(sin(dot(v*vec2(917.,613.)+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
    gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b1: { value: null }, b2: { value: null }, k: { value: 1 }, time: { value: 0 }, ta: { value: null }, td: { value: null }, ka: { value: 0 }, kd: { value: 0 }, px: { value: new THREE.Vector2() } });
}
function setGfx(level) {
  gfx.cur = level; gfx.q = GFX[level]; gfx.acc = gfx.n = 0;
  const on = gfx.q.shadow > 0;
  if (renderer.shadowMap.enabled !== on) {
    renderer.shadowMap.enabled = on;
    for (const s of [hall, streetScene]) s.traverse(o => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; });
  }
  for (const s of [hall, streetScene]) s.traverse(o => { if (o.isLight && o.castShadow && on) { o.shadow.mapSize.set(gfx.q.shadow, gfx.q.shadow); if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; } } });
  sizeTargets();
}
function sizeTargets() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, gfx.q.dpr) * gfx.dprK);
  renderer.setSize(innerWidth, innerHeight, false);
  const s = renderer.getDrawingBufferSize(new THREE.Vector2()), w = s.x, h = s.y;
  for (const k of ['rt', 'a1', 'a2', 'b1', 'b2', 'o1', 'o2', 'dt']) if (post[k]) { if (post[k].depthTexture) post[k].depthTexture.dispose(); post[k].dispose(); post[k] = null; }
  const o = { type: HDR ? THREE.HalfFloatType : THREE.UnsignedByteType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  if (GL2 && gfx.q.ms) { post.rt = new THREE.WebGLMultisampleRenderTarget(w, h, o); post.rt.samples = gfx.q.ms; } else post.rt = new THREE.WebGLRenderTarget(w, h, o);
  if (GL2 && gfx.q.depth) { post.rt.depthTexture = new THREE.DepthTexture(w, h); post.rt.depthTexture.type = THREE.UnsignedIntType; }
  const p = Object.assign({ depthBuffer: false }, o), h2 = [Math.round(w / 2), Math.round(h / 2)]; if (GL2 && gfx.q.ao) { const q = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; post.o1 = new THREE.WebGLRenderTarget(...h2, q); post.o2 = new THREE.WebGLRenderTarget(...h2, q); } if (GL2 && gfx.q.depth) post.dt = new THREE.WebGLRenderTarget(...h2, p); for (const m of MIRRORS) m.size(w, h);
  for (const [n, d] of [['a1', 4], ['a2', 4], ['b1', 10], ['b2', 10]]) post[n] = new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / d)), Math.max(2, Math.round(h / d)), p);
}
function pass(mat, to) { post.quad.material = mat; renderer.setRenderTarget(to); renderer.render(post.scene, post.cam); }
function draw(time) {
  renderer.info.reset(); for (const m of MIRRORS) m.update();
  renderer.setRenderTarget(post.rt); renderer.render(activeScene, camera); const D = post.rt.depthTexture, O = post.out.uniforms; O.ka.value = O.kd.value = 0; O.px.value.set(1 / post.rt.width, 1 / post.rt.height);
  if (D && post.o1) {
    const A = post.ao.uniforms, B = post.aob.uniforms, w = post.o1.width, h = post.o1.height, f = 1 / Math.tan(camera.fov * Math.PI / 360) / 2; A.d.value = B.d.value = D; A.ip.value.copy(camera.projectionMatrixInverse); B.ip.value.copy(camera.projectionMatrixInverse); A.px.value.set(1 / w, 1 / h); B.px.value.set(1 / w, 1 / h); A.sc.value.set(f / camera.aspect, f);
    pass(post.ao, post.o1); B.t.value = post.o1.texture; pass(post.aob, post.o2); O.ta.value = post.o2.texture; O.ka.value = 1;
  }
  if (D && post.dt && (RG.cam || mode === 'ward') && RG.dof > .02) { const F = post.dof.uniforms; F.d.value = D; F.ip.value.copy(camera.projectionMatrixInverse); F.t.value = post.rt.texture; F.px.value.set(1 / post.dt.width, 1 / post.dt.height).multiplyScalar(post.dt.height / 540); F.fo.value = RG.focus; F.ap.value = RG.dof * 2.5; pass(post.dof, post.dt); O.td.value = post.dt.texture; O.kd.value = 1; }
  if (gfx.q.bloom) {
    const B = post.blur.uniforms;
    post.bright.uniforms.t.value = post.rt.texture; post.bright.uniforms.px.value.set(1 / post.rt.width, 1 / post.rt.height); pass(post.bright, post.a1);
    B.t.value = post.a1.texture; B.d.value.set(1 / post.a1.width, 0); pass(post.blur, post.a2);
    B.t.value = post.a2.texture; B.d.value.set(0, 1 / post.a1.height); pass(post.blur, post.a1);
    B.t.value = post.a1.texture; B.d.value.set(1.3 / post.b1.width, 0); pass(post.blur, post.b2);
    B.t.value = post.b2.texture; B.d.value.set(0, 1.3 / post.b1.height); pass(post.blur, post.b1);
  }
  const u = post.out.uniforms; u.t.value = post.rt.texture; u.b1.value = post.a1.texture; u.b2.value = post.b1.texture; const bk = !gfx.q.bloom ? 0 : mode === 'ward' ? .28 : RG.cam && RG.dof > .3 ? .6 : 1; post.bk = post.bk === undefined || Math.abs(post.bk - bk) < .01 ? bk : post.bk + (bk - post.bk) * .12; u.k.value = post.bk; u.time.value = time % 7;       // Lichtschein in Nahaufnahmen zurücknehmen, sonst färbt er Haar und Gesicht
  pass(post.out, null);
}
/* Echte Spiegelung an einer waagerechten Fläche: die Szene wird gekippt ein zweites Mal gezeichnet */
const MIRRORS = [];
class Mirror {
  constructor(scene, y, skip) { Object.assign(this, { scene, y, skip }); this.cam = new THREE.PerspectiveCamera(); this.tex = { value: null }; this.mat = { value: new THREE.Matrix4() }; this.on = { value: 0 }; MIRRORS.push(this); }
  size(w, h) { if (this.rt) this.rt.dispose(); this.rt = null; this.on.value = 0; const k = gfx.q.mirror; if (k) { this.rt = new THREE.WebGLRenderTarget(Math.round(w * k), Math.round(h * k), { type: HDR ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); this.tex.value = this.rt.texture; } }
  update() {
    if (!this.rt || activeScene !== this.scene) return; const c = this.cam, y = this.y; camera.updateMatrixWorld(); if (camera.position.y < y + .05) { this.on.value = 0; return; }
    c.projectionMatrix.copy(camera.projectionMatrix); c.matrixAutoUpdate = false; c.matrixWorld.makeScale(1, -1, 1).setPosition(0, 2 * y, 0).multiply(camera.matrixWorld).multiply(_mirS); c.matrix.copy(c.matrixWorld); c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.elements[8] *= -1;
    this.mat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // Schnittebene knapp unter der Fläche, damit nichts von unten hereinragt
    const p = _mirP.set(new THREE.Vector3(0, 1, 0), -(y - .01)).applyMatrix4(c.matrixWorldInverse), v = _mirV.set(p.normal.x, p.normal.y, p.normal.z, p.constant), e = c.projectionMatrix.elements, q = _mirQ; q.x = (Math.sign(v.x) + e[8]) / e[0]; q.y = (Math.sign(v.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14]; v.multiplyScalar(2 / v.dot(q)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w;
    const vis = this.skip.map(o => o.visible), sh = renderer.shadowMap.autoUpdate; this.skip.forEach(o => { o.visible = false; }); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(this.rt); renderer.render(this.scene, c); renderer.shadowMap.autoUpdate = sh; this.skip.forEach((o, i) => { o.visible = vis[i]; }); this.on.value = 1;
  }
}
const _mirS = new THREE.Matrix4().makeScale(-1, 1, 1), _mirP = new THREE.Plane(), _mirV = new THREE.Vector4(), _mirQ = new THREE.Vector4();
/* Material bekommt die Spiegelung: k Stärke, rough Unschärfe, wet = Pfützen aus Rauschen */
function mirrorMat(mat, M, k, rough, wet) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { mT: M.tex, mM: M.mat, mO: M.on }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 mM;varying vec4 vM;varying vec3 vWp;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 wq=modelMatrix*vec4(transformed,1.);vWp=wq.xyz;vM=mM*wq;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D mT;uniform float mO;varying vec4 vM;varying vec3 vWp;float mh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1.,0.)),f.x),mix(mh(i+vec2(0.,1.)),mh(i+vec2(1.,1.)),f.x),f.y);}`)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `if(mO>.5){vec2 u=vM.xy/vM.w;float w=${wet ? 'smoothstep(.38,.62,mn(vWp.xz*.55)*.65+mn(vWp.xz*1.7)*.35)' : '1.'};u+=(vec2(mn(vWp.xz*${wet ? '3.' : '9.'}),mn(vWp.zx*${wet ? '3.3' : '8.'}+7.))-.5)*${wet ? '.03*(1.3-w)' : '.004'};float b=${rough.toFixed(4)}*(1.-w*.75);vec3 r=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*2.4+mh(gl_FragCoord.xy)*6.28,q=sqrt((float(i)+.5)/8.)*b;r+=min(texture2D(mT,u+vec2(cos(a),sin(a)*2.2)*q).rgb,vec3(4.));}r/=8.;float f=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=r*(.12+.88*f)*${k.toFixed(3)}*mix(.35,1.,w);}
gl_FragColor=vec4(outgoingLight,diffuseColor.a);`);
  }; mat.needsUpdate = true; return mat;
}
/* Auto: ruckelt es dauerhaft, sinkt erst die Auflösung, dann die Stufe */
function watchFps(dt) {
  if (state.gfx !== 'auto' || document.hidden || dt > .5) return;
  gfx.acc += dt; gfx.n++;
  if (gfx.acc < 2.5) return;
  const ms = gfx.acc / gfx.n * 1000; gfx.acc = gfx.n = 0;
  if (ms < 27) { gfx.slow = 0; return; }
  if (++gfx.slow < 2) return;
  gfx.slow = 0;
  if (gfx.cur === 'hoch') setGfx('mittel'); else if (gfx.dprK > .8) { gfx.dprK = .74; sizeTargets(); } else if (gfx.cur === 'mittel') { gfx.dprK = 1; setGfx('niedrig'); } else return;
  state.gfxAuto = gfx.cur; save();
}

/* ---------- Umgebungslicht für Spiegelungen in Messing, Lack und Glas ---------- */
function makeEnv(list, base) {
  const s = new THREE.Scene(); s.background = new THREE.Color(base).convertSRGBToLinear();
  for (const [x, y, z, w, h, col, k] of list) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glowMat(col, k * .42)); m.material.side = THREE.DoubleSide;
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .04).texture; g.dispose(); return t;
}
/* Umgebungsbild aus der fertigen Szene, damit Messing und Lack den echten Saal spiegeln */
function captureEnv(scene, y, mats) { const g = new THREE.PMREMGenerator(renderer); scene.position.y = -y; scene.updateMatrixWorld(true); const e = scene.environment, t = g.fromScene(scene, .006, .3, 70).texture; scene.position.y = 0; scene.updateMatrixWorld(true); g.dispose(); for (const m of mats) { m.envMap = t; m.needsUpdate = true; } return t; }
function glowMat(hex, k = 1, o = {}) { const m = new THREE.MeshBasicMaterial(Object.assign({ color: hex }, o)); m.color.multiplyScalar(k); return m; }

/* ---------- Texturen ---------- */
const F_SHOW = '"Limelight", Georgia, serif', F_SIGN = '"Barlow Condensed", "Arial Narrow", sans-serif', F_BODY = '"Barlow", system-ui, sans-serif';
function makeTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;
  return t;
}
function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function speckle(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }

const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a13e, roughness: .26, metalness: 1, envMapIntensity: 2.2 });
const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b2a18, roughness: .32, metalness: .05 });
const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x3a1a12, roughness: .36, metalness: .05 });
const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4a1016, roughness: .42, metalness: .02 });

/* ---------- Karten: große Ecke, damit man sie auch am Handy lesen kann ---------- */
const cardTexCache = {};
function suitPath(g, s, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r, r); g.beginPath();
  if (s === 'd') { g.moveTo(0, -1); g.quadraticCurveTo(.3, -.4, .72, 0); g.quadraticCurveTo(.3, .4, 0, 1); g.quadraticCurveTo(-.3, .4, -.72, 0); g.quadraticCurveTo(-.3, -.4, 0, -1); }
  else if (s === 'h') { g.moveTo(0, .95); g.bezierCurveTo(-.5, .4, -1, .1, -.95, -.4); g.bezierCurveTo(-.9, -1, -.15, -1, 0, -.45); g.bezierCurveTo(.15, -1, .9, -1, .95, -.4); g.bezierCurveTo(1, .1, .5, .4, 0, .95); }
  else if (s === 's') { g.moveTo(0, -1); g.bezierCurveTo(.35, -.45, .95, -.15, .92, .32); g.bezierCurveTo(.88, .75, .3, .75, .1, .4); g.quadraticCurveTo(.12, .8, .36, .98); g.lineTo(-.36, .98); g.quadraticCurveTo(-.12, .8, -.1, .4); g.bezierCurveTo(-.3, .75, -.88, .75, -.92, .32); g.bezierCurveTo(-.95, -.15, -.35, -.45, 0, -1); }
  else { g.arc(0, -.5, .43, 0, 7); g.moveTo(-.05, .25); g.arc(-.48, .22, .43, 0, 7); g.moveTo(.9, .22); g.arc(.48, .22, .43, 0, 7); g.moveTo(-.12, -.1); g.lineTo(.12, -.1); g.quadraticCurveTo(.1, .75, .36, .98); g.lineTo(-.36, .98); g.quadraticCurveTo(-.1, .75, -.12, -.1); }
  g.fill(); g.restore();
}
function cardTexture(card) {
  const key = card.r + card.s; if (cardTexCache[key]) return cardTexCache[key];
  const col = isRed(card) ? '#b5122b' : '#1c1416';
  return cardTexCache[key] = makeTex(256, 358, (g, w, h) => {
    g.fillStyle = '#fdf7ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = `700 ${card.r === '10' ? 118 : 138}px ${F_SIGN}`; g.fillText(card.r, card.r === '10' ? 62 : 54, 116);
    suitPath(g, card.s, 54, 160, 31);
    if ('JQK'.includes(card.r)) {
      g.translate(136 - 104 * .8, 47); g.scale(.8, .8);                         // rechts halten: links liegt oft die nächste Karte darüber
      g.strokeStyle = col; g.lineWidth = 5; roundRect(g, 104, 130, 134, 210, 10); g.stroke();
      g.fillStyle = '#dda94a'; g.beginPath(); g.moveTo(122, 216);
      if (card.r === 'J') { g.quadraticCurveTo(170, 150, 220, 200); g.lineTo(214, 222); g.lineTo(124, 226); }
      else { for (const [x, y] of [[116, 164], [146, 194], [171, 152], [196, 194], [226, 164], [220, 216]]) g.lineTo(x, y); }
      g.closePath(); g.fill(); g.fillStyle = col; g.fillRect(122, 218, 98, 8);
      suitPath(g, card.s, 171, 280, 42);
    } else suitPath(g, card.s, 188, 258, card.r === 'A' ? 60 : 52);
  });
}
let cardBackTexture = null;
function buildCardBack() {
  if (cardBackTexture) cardBackTexture.dispose(); cardBackTexture = makeTex(320, 448, (g, w, h) => paintBack(g, w, h, state.look.back));
}
const CARD_W = .34, CARD_H = .476;
const CARD_GEO = (() => {           // runde Ecken
  const s = new THREE.Shape(), w = CARD_W / 2, h = CARD_H / 2, r = .026;
  s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
  const g = new THREE.ShapeGeometry(s, 4), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / CARD_W + .5, p.getY(i) / CARD_H + .5);
  return g;
})();
function makeCardMesh(card, faceUp = true) {
  const m = new THREE.Mesh(CARD_GEO, new THREE.MeshStandardMaterial({ map: faceUp ? cardTexture(card) : cardBackTexture, color: 0xd6d6d6, roughness: .85, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .4 }));
  m.rotation.x = -Math.PI / 2; m.castShadow = true; m.userData = { card, faceUp };
  return m;
}
function setCardFace(m, faceUp) {
  if (m.userData.faceUp === faceUp) return;
  m.userData.faceUp = faceUp; const y0 = m.position.y, t0 = performance.now(); let done = false;
  ticks.add(function flip() {                                                   // Karte wird wirklich umgedreht
    const k = clamp((performance.now() - t0) / 320, 0, 1);
    if (k >= .5 && !done) { done = true; m.material.map = faceUp ? cardTexture(m.userData.card) : cardBackTexture; }
    m.rotation.y = k < .5 ? k * Math.PI : (k - 1) * Math.PI; m.position.y = y0 + Math.sin(k * Math.PI) * .2;
    if (k >= 1) { m.rotation.y = 0; m.position.y = y0; ticks.delete(flip); }
  });
}
const ticks = new Set();
function clearMeshList(group, arr) { for (const m of arr) { if (m.parent) m.parent.remove(m); if (m.material) m.material.dispose(); } arr.length = 0; }

/* ---------- Flug-Animationen (Karten, Münzen) ---------- */
const anims = [];
function animPos(obj, to, dur = .38, rotZ, onDone, arc = 0) {
  for (let i = anims.length - 1; i >= 0; i--) if (anims[i].obj === obj) anims.splice(i, 1);
  anims.push({ obj, from: obj.position.clone(), to: to.clone(), rotFrom: obj.rotation.z, rotTo: rotZ === undefined ? obj.rotation.z : rotZ, t0: performance.now(), dur, onDone, arc });
}
function updateAnims() {
  const now = performance.now();
  for (let i = anims.length - 1; i >= 0; i--) {
    const a = anims[i], k = clamp((now - a.t0) / 1000 / a.dur, 0, 1), e = easeOut(k);
    a.obj.position.lerpVectors(a.from, a.to, e); a.obj.position.y += Math.sin(k * Math.PI) * a.arc;
    a.obj.rotation.z = lerp(a.rotFrom, a.rotTo, e);
    if (k >= 1) { anims.splice(i, 1); if (a.onDone) a.onDone(); }
  }
}

/* ---------- Schilder, die immer zur Kamera zeigen ---------- */
const TAGS = { plain: ['#0a2a2f', '#f8eedb', '#dda94a'], on: ['#f8eedb', '#2a1210', '#dda94a'], win: ['#1f9a62', '#ffffff', '#c9f5dc'], loss: ['#8c1526', '#ffe5df', '#f0a79c'], push: ['#dda94a', '#2a1210', '#fff1cf'], off: ['#1b3034', '#8fa5a3', '#48605f'] };
function makeLabelSprite(text, o = {}) {
  const S = 64, fam = o.font || F_SIGN, mc = document.createElement('canvas').getContext('2d'); mc.font = `700 ${S}px ${fam}`;
  const W = Math.ceil(mc.measureText(text).width) + 64, H = 104;
  const t = makeTex(W, H, g => {
    g.fillStyle = o.bg || TAGS.plain[0]; roundRect(g, 4, 4, W - 8, H - 8, 20); g.fill();
    g.strokeStyle = o.border || TAGS.plain[2]; g.lineWidth = 5; g.stroke();
    g.fillStyle = o.color || TAGS.plain[1]; g.font = `700 ${S}px ${fam}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 5);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: o.depth !== false }));
  const h = o.h || (o.scaleY ? o.scaleY * .62 : .3); s.scale.set(h * W / H, h, 1); s.renderOrder = o.depth === false ? 20 : 5;
  return s;
}
function tag(group, text, x, y, z, tone = 'plain', h = .2) {
  const c = TAGS[tone], s = makeLabelSprite(text, { bg: c[0], color: c[1], border: c[2], h: isPort() ? h * 1.55 : h, depth: false });
  s.position.set(x, y, z); group.add(s); return s;
}
const glowTexCache = {};
function glowTex(color) {
  return glowTexCache[color] || (glowTexCache[color] = makeTex(128, 128, (g, w, h) => {
    const d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    d.addColorStop(0, color); d.addColorStop(.35, color.replace(/[\d.]+\)$/, '.3)')); d.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = d; g.fillRect(0, 0, w, h);
  }));
}
function makeGlow(color, size, opacity = .6) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(color), transparent: true, opacity: opacity * .6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.set(size, size, 1); return s;
}
/* Lichtfleck am Boden */
function pool(parent, color, w, d, x, y, z, op) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: glowTex(color), transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m;
}
const GEO_CACHE = {};
function geo(key, make) { return GEO_CACHE[key] || (GEO_CACHE[key] = make()); }

/* ---------- Viele kleine Teile zu einem Netz verschmelzen (eine Figur = wenige Zeichenaufrufe) ---------- */
const BAKED = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });
function bake(root, skip = [], mat = BAKED) {
  const parts = []; root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  (function walk(o) { for (const c of o.children) { if (skip.includes(c)) continue; if (c.isMesh && !Array.isArray(c.material) && c.material.isMeshStandardMaterial && !c.material.map && !c.material.transparent && c.geometry.index) parts.push(c); walk(c); } })(root);
  if (parts.length < 2) return;
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geometry.attributes.position.count; ni += p.geometry.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni), M = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3();
  let o = 0, k = 0;
  for (const p of parts) {
    M.multiplyMatrices(inv, p.matrixWorld); NM.getNormalMatrix(M);
    const a = p.geometry.attributes, ix = p.geometry.index, c = p.material.color;
    for (let i = 0; i < ix.count; i++) I[k++] = ix.getX(i) + o;
    for (let i = 0; i < a.position.count; i++, o++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(M).toArray(P, o * 3);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(NM).normalize().toArray(N, o * 3); c.toArray(C, o * 3);
    }
  }
  for (const p of parts) p.parent.remove(p);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
  const m = new THREE.Mesh(g, mat); m.castShadow = true; root.add(m); return m;
}
