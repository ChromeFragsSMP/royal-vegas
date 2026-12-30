
/* ---------- Figuren ---------- */
const SKIN = [0xe8b98f, 0xc98d63, 0xf0c9a5, 0x9c6b45, 0xdcae86];
const HAIR_COLS = [0x1e1410, 0x3a2416, 0x5a3a1e, 0x101016, 0x6b2a16, 0xc9a24a, 0x4a3320];
const PERSON_MAT = {};
const SWAY_FIGS = [];
function updateFigures(t) {
  for (const f of SWAY_FIGS) {
    if (f.baseY === undefined) f.baseY = f.g.position.y;
    f.g.position.y = f.baseY + Math.sin(t * 1.4 + f.phase) * 0.006;
    f.g.rotation.z = Math.sin(t * 0.9 + f.phase) * 0.012;
  }
}
function personMat(color, rough = .8) {
  const key = color + '_' + rough;
  if (!PERSON_MAT[key]) PERSON_MAT[key] = new THREE.MeshStandardMaterial({ color, roughness: rough });
  return PERSON_MAT[key];
}
function makePerson(shirt, skin = 0xe0b48a, opts = {}) {
  const g = new THREE.Group();
  const torsoMat = personMat(shirt, .76);
  const skinMat = personMat(skin, .6);
  const pantsMat = personMat(opts.pants !== undefined ? opts.pants : 0x1b1d2a, .86);
  const shoeMat = personMat(opts.shoes !== undefined ? opts.shoes : 0x0c0b10, .45);
  const h0 = Math.abs(Math.sin(shirt * 12.9898) * 43758.5453) % 1;
  const hairCol = opts.hair !== undefined ? opts.hair : HAIR_COLS[Math.floor(h0 * HAIR_COLS.length)];
  const hairMat = personMat(hairCol, .88);
  const darkMat = personMat(0x1a1210, .4);
  const mood = opts.mood || 'neutral';
  const down = opts.arms === 'down';
  const blazer = !!opts.blazer;
  const trimMat = personMat(new THREE.Color(shirt).multiplyScalar(blazer ? 0.68 : 0.82).getHex(), .7);
  const whiteMat = personMat(0xf4f1e8, .55);

  // Beine (drehbar um die Hüfte) & Schuhe
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(side * 0.1, 0.63, 0);
    const leg = new THREE.Mesh(geo('leg', () => new THREE.CylinderGeometry(0.084, 0.068, 0.58, 12)), pantsMat);
    leg.position.y = -0.29; leg.castShadow = true; pivot.add(leg);
    const shoe = new THREE.Mesh(geo('shoe', () => new THREE.SphereGeometry(0.078, 12, 10)), shoeMat);
    shoe.scale.set(1.0, 0.62, 1.8); shoe.position.set(0, -0.582, 0.045); shoe.castShadow = true; pivot.add(shoe);
    g.add(pivot); legs.push(pivot);
  }
  // Becken / Hüfte
  const hip = new THREE.Mesh(geo('hip', () => new THREE.SphereGeometry(0.19, 16, 12)), pantsMat);
  hip.scale.set(1.06, 0.62, 0.82); hip.position.y = 0.665; g.add(hip);
  // Gürtel
  const belt = new THREE.Mesh(geo('belt', () => new THREE.CylinderGeometry(0.188, 0.192, 0.045, 18)), shoeMat);
  belt.position.y = 0.725; g.add(belt);
  const buckle = new THREE.Mesh(geo('buckle', () => new THREE.BoxGeometry(0.05, 0.04, 0.02)), goldMat);
  buckle.position.set(0, 0.725, 0.155); g.add(buckle);

  // Rumpf (schmalere Taille, breite Brust)
  const torso = new THREE.Mesh(geo('torso', () => new THREE.CylinderGeometry(0.215, 0.178, 0.5, 20)), torsoMat);
  torso.position.y = 0.95; torso.castShadow = true; g.add(torso);
  const chest = new THREE.Mesh(geo('chest', () => new THREE.SphereGeometry(0.225, 18, 14)), torsoMat);
  chest.scale.set(1.12, 0.74, 0.8); chest.position.y = 1.11; chest.castShadow = true; g.add(chest);
  // Knopfleiste & Knöpfe · beim Sakko: weißes Hemd mit V-Ausschnitt, Revers und Einstecktuch
  if (blazer) {
    const vShirt = new THREE.Mesh(geo('vShirt', () => new THREE.BoxGeometry(0.1, 0.24, 0.012)), whiteMat);
    vShirt.position.set(0, 1.13, 0.203); g.add(vShirt);
    for (const side of [-1, 1]) {
      const lap = new THREE.Mesh(geo('lapel', () => new THREE.BoxGeometry(0.075, 0.4, 0.022)), trimMat);
      lap.position.set(side * 0.085, 1.07, 0.2); lap.rotation.z = side * 0.3; lap.castShadow = true; g.add(lap);
      const lower = new THREE.Mesh(geo('lapelLow', () => new THREE.BoxGeometry(0.07, 0.22, 0.02)), trimMat);
      lower.position.set(side * 0.05, 0.88, 0.186); lower.rotation.z = side * 0.06; g.add(lower);
    }
    const pocket = new THREE.Mesh(geo('pocketSq', () => new THREE.BoxGeometry(0.07, 0.06, 0.01)), whiteMat);
    pocket.position.set(0.14, 1.03, 0.172); pocket.rotation.x = -0.1; g.add(pocket);
  } else {
    const placket = new THREE.Mesh(geo('placket', () => new THREE.BoxGeometry(0.045, 0.44, 0.012)), trimMat);
    placket.position.set(0, 0.96, 0.2); g.add(placket);
    for (const by of [1.09, 1.0, 0.91, 0.82]) {
      const btn = new THREE.Mesh(geo('btn', () => new THREE.SphereGeometry(0.014, 8, 6)), goldMat);
      btn.position.set(0, by, 0.212); g.add(btn);
    }
  }
  // Kapuzenpulli: Kapuze im Nacken, Kordeln und Bauchtasche
  if (opts.hood) {
    const hood = new THREE.Mesh(geo('hood', () => new THREE.SphereGeometry(0.2, 16, 12)), trimMat);
    hood.scale.set(1.18, 0.62, 0.72); hood.position.set(0, 1.235, -0.1); g.add(hood);
    for (const side of [-1, 1]) {
      const cord = new THREE.Mesh(geo('cord', () => new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6)), whiteMat);
      cord.position.set(side * 0.038, 1.13, 0.207); cord.rotation.x = 0.1; g.add(cord);
    }
    const pouch = new THREE.Mesh(geo('pouch', () => new THREE.BoxGeometry(0.24, 0.13, 0.02)), trimMat);
    pouch.position.set(0, 0.8, 0.168); g.add(pouch);
  }
  // Goldkette mit Medaillon
  if (opts.chain) {
    const chainMat = personMat(0xf2c14e, .28);
    const chain = new THREE.Mesh(geo('chain', () => new THREE.TorusGeometry(0.095, 0.011, 6, 20, Math.PI)), chainMat);
    chain.position.set(0, 1.205, 0.188); chain.rotation.z = Math.PI; chain.scale.set(1.12, 0.95, 1); g.add(chain);
    const med = new THREE.Mesh(geo('medal', () => new THREE.CylinderGeometry(0.028, 0.028, 0.012, 14)), chainMat);
    med.rotation.x = Math.PI / 2; med.position.set(0, 1.095, 0.207); g.add(med);
  }
  // Kragen
  const collarMat = personMat(0xf2efe6, .6);
  for (const side of [-1, 1]) {
    const col = new THREE.Mesh(geo('collar', () => new THREE.BoxGeometry(0.075, 0.05, 0.02)), collarMat);
    col.position.set(side * 0.05, 1.235, 0.125); col.rotation.z = side * 0.5; col.rotation.x = 0.35; g.add(col);
  }
  // Fliege (Dealer & Bots)
  if (opts.tie) {
    const tieMat = personMat(opts.tieColor !== undefined ? opts.tieColor : 0x121016, .45);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(geo('bowWing', () => new THREE.ConeGeometry(0.036, 0.075, 4)), tieMat);
      wing.rotation.z = side * Math.PI / 2; wing.position.set(side * 0.045, 1.205, 0.17); g.add(wing);
    }
    const knot = new THREE.Mesh(geo('bowKnot', () => new THREE.SphereGeometry(0.024, 10, 8)), tieMat);
    knot.position.set(0, 1.205, 0.178); g.add(knot);
  }

  // Schultern & Arme (bei "down" schwingen sie beim Gehen mit)
  const arms = [];
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(geo('shoulder', () => new THREE.SphereGeometry(0.098, 14, 10)), torsoMat);
    sh.position.set(side * 0.2, 1.19, 0); sh.castShadow = true; g.add(sh);
    if (opts.arms === 'down') {
      const pivot = new THREE.Group(); pivot.position.set(side * 0.245, 1.18, 0);
      const up = new THREE.Mesh(geo('armUp', () => new THREE.CylinderGeometry(0.058, 0.052, 0.32, 10)), torsoMat);
      up.position.set(side * 0.01, -0.16, 0); up.rotation.z = side * 0.1; up.castShadow = true; pivot.add(up);
      const fore = new THREE.Mesh(geo('armFore', () => new THREE.CylinderGeometry(0.05, 0.042, 0.3, 10)), torsoMat);
      fore.position.set(side * 0.036, -0.44, 0.035); fore.rotation.x = -0.16; fore.castShadow = true; pivot.add(fore);
      const hand = new THREE.Mesh(geo('handDown', () => new THREE.SphereGeometry(0.052, 10, 8)), skinMat);
      hand.scale.set(0.9, 1.15, 0.8); hand.position.set(side * 0.04, -0.6, 0.065); pivot.add(hand);
      if (opts.watch && side === 1) {
        const wr = new THREE.Mesh(geo('watchD', () => new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12)), personMat(0xf2c14e, .3));
        wr.position.set(side * 0.036, -0.535, 0.058); wr.rotation.x = -0.16; pivot.add(wr);
      }
      g.add(pivot); arms.push(pivot);
    } else {
      const up = new THREE.Mesh(geo('armUpT', () => new THREE.CylinderGeometry(0.058, 0.05, 0.3, 10)), torsoMat);
      up.position.set(side * 0.262, 1.035, -0.01); up.rotation.z = side * 0.17; up.rotation.x = -0.1; up.castShadow = true; g.add(up);
      const fore = new THREE.Mesh(geo('armForeT', () => new THREE.CylinderGeometry(0.05, 0.043, 0.32, 10)), torsoMat);
      fore.position.set(side * 0.288, 0.885, 0.13); fore.rotation.x = -1.5; fore.castShadow = true; g.add(fore);
      const cuff = new THREE.Mesh(geo('cuff', () => new THREE.CylinderGeometry(0.046, 0.046, 0.03, 10)), collarMat);
      cuff.position.set(side * 0.288, 0.878, 0.262); cuff.rotation.x = -1.5; g.add(cuff);
      const hand = new THREE.Mesh(geo('handT', () => new THREE.SphereGeometry(0.055, 10, 8)), skinMat);
      hand.scale.set(0.92, 0.72, 1.18); hand.position.set(side * 0.288, 0.878, 0.305); g.add(hand);
      if (opts.watch && side === -1) {
        const wr = new THREE.Mesh(geo('watchT', () => new THREE.CylinderGeometry(0.048, 0.048, 0.03, 12)), personMat(0xf2c14e, .3));
        wr.position.set(side * 0.288, 0.878, 0.232); wr.rotation.x = Math.PI / 2; g.add(wr);
      }
    }
  }

  // Hals & Kopf
  const neck = new THREE.Mesh(geo('neck', () => new THREE.CylinderGeometry(0.062, 0.072, 0.11, 12)), skinMat);
  neck.position.y = 1.3; g.add(neck);
  const head = new THREE.Mesh(geo('head', () => new THREE.SphereGeometry(0.152, 22, 18)), skinMat);
  head.scale.set(0.95, 1.08, 0.98); head.position.y = 1.435; head.castShadow = true; g.add(head);
  // Kinnbacken für mehr Gesichtsform
  const jaw = new THREE.Mesh(geo('jaw', () => new THREE.SphereGeometry(0.105, 16, 12)), skinMat);
  jaw.scale.set(1.06, 0.82, 0.88); jaw.position.set(0, 1.352, 0.03); g.add(jaw);
  const scleraMat = personMat(0xf6f1ea, .35);
  const irisMat = personMat(opts.eyes !== undefined ? opts.eyes : 0x4a2f1c, .3);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(geo('ear', () => new THREE.SphereGeometry(0.032, 10, 8)), skinMat);
    ear.position.set(side * 0.146, 1.43, 0.0); g.add(ear);
    if (opts.earring && side === 1) {
      const ring = new THREE.Mesh(geo('earring', () => new THREE.TorusGeometry(0.018, 0.006, 6, 12)), personMat(0xf2c14e, .28));
      ring.position.set(side * 0.152, 1.397, 0.012); g.add(ring);
    }
    // Auge: Weiß, Iris, Pupille · bei Wut schmaler
    const eyeY = 1.468, eyeZ = 0.127, squint = mood === 'angry' ? 0.62 : 0.86;
    const white = new THREE.Mesh(geo('eyeW', () => new THREE.SphereGeometry(0.026, 12, 10)), scleraMat);
    white.position.set(side * 0.056, eyeY, eyeZ); white.scale.set(1.08, squint, 0.55); g.add(white);
    const iris = new THREE.Mesh(geo('eyeI', () => new THREE.SphereGeometry(0.014, 10, 8)), irisMat);
    iris.position.set(side * 0.055, eyeY - (mood === 'angry' ? 0.003 : 0), eyeZ + 0.012); iris.scale.set(1, 1, 0.5); g.add(iris);
    const pupil = new THREE.Mesh(geo('eyeP', () => new THREE.SphereGeometry(0.0075, 8, 6)), darkMat);
    pupil.position.set(side * 0.055, eyeY - (mood === 'angry' ? 0.003 : 0), eyeZ + 0.018); pupil.scale.set(1, 1, 0.5); g.add(pupil);
    // Lid über dem Auge
    const lid = new THREE.Mesh(geo('lid', () => new THREE.BoxGeometry(0.06, 0.012, 0.022)), skinMat);
    lid.position.set(side * 0.056, eyeY + 0.022, eyeZ + 0.002); lid.rotation.x = 0.25; g.add(lid);
    const brow = new THREE.Mesh(geo('brow', () => new THREE.BoxGeometry(0.062, 0.014, 0.014)), hairMat);
    brow.position.set(side * 0.057, 1.507, 0.134);
    // Mürrisch: Augenbrauen nach innen unten. Freundlich: leicht erhoben.
    brow.rotation.z = side * (mood === 'angry' ? 0.36 : mood === 'happy' ? -0.06 : 0.08);
    brow.rotation.x = -0.15;
    g.add(brow);
  }
  const nose = new THREE.Mesh(geo('nose', () => new THREE.SphereGeometry(0.027, 12, 10)), skinMat);
  nose.scale.set(0.82, 1.12, 1.0); nose.position.set(0, 1.42, 0.152); g.add(nose);
  // Mund: lächeln (mit Zähnen), ernst oder schmollen
  const lipMat = personMat(0x9a4038, .45);
  if (mood === 'happy') {
    const mouth = new THREE.Mesh(geo('mouthSmile', () => new THREE.TorusGeometry(0.034, 0.0095, 6, 14, Math.PI)), lipMat);
    mouth.position.set(0, 1.392, 0.147); mouth.rotation.z = Math.PI; g.add(mouth);
    const teeth = new THREE.Mesh(geo('teeth', () => new THREE.BoxGeometry(0.05, 0.013, 0.012)), scleraMat);
    teeth.position.set(0, 1.386, 0.15); g.add(teeth);
  } else if (mood === 'angry') {
    const mouth = new THREE.Mesh(geo('mouthFrown', () => new THREE.TorusGeometry(0.032, 0.0095, 6, 14, Math.PI)), lipMat);
    mouth.position.set(0, 1.36, 0.148); g.add(mouth);
    const grit = new THREE.Mesh(geo('teethGrit', () => new THREE.BoxGeometry(0.048, 0.011, 0.012)), scleraMat);
    grit.position.set(0, 1.371, 0.151); g.add(grit);
  } else {
    const mouth = new THREE.Mesh(geo('mouthFlat', () => new THREE.BoxGeometry(0.068, 0.013, 0.014)), lipMat);
    mouth.position.set(0, 1.378, 0.15); g.add(mouth);
  }
  // Bart: Kinn- und Backenbart plus Schnurrbart
  if (opts.beard) {
    const bMat = personMat(opts.beard === true ? hairCol : opts.beard, .9);
    const beard = new THREE.Mesh(geo('beard', () => new THREE.SphereGeometry(0.156, 20, 10, 0, Math.PI * 2, Math.PI * 0.66, Math.PI * 0.34)), bMat);
    beard.scale.set(0.97, 1.06, 1.02); beard.position.set(0, 1.435, 0.018); g.add(beard);
    for (const side of [-1, 1]) {
      const burn = new THREE.Mesh(geo('sideburn', () => new THREE.BoxGeometry(0.022, 0.1, 0.06)), bMat);
      burn.position.set(side * 0.14, 1.425, 0.035); g.add(burn);
      const st = new THREE.Mesh(geo('stache', () => new THREE.BoxGeometry(0.052, 0.016, 0.02)), bMat);
      st.position.set(side * 0.031, 1.402, 0.152); st.rotation.z = side * -0.22; g.add(st);
    }
  }

  // Frisuren: 0 kurz · 1 Buzzcut · 2 Dutt · 3 Strähnen · 4 Pompadour · 5 lange Haare
  const style = opts.style !== undefined ? opts.style : Math.floor(h0 * 6);
  const capArch = style === 1 || style === 4 ? 0.62 : style === 5 ? 0.58 : 0.54;
  const cap = new THREE.Mesh(geo('hair' + style, () => new THREE.SphereGeometry(style === 1 ? 0.168 : 0.16, 18, 12, 0, Math.PI * 2, 0, Math.PI * capArch)), hairMat);
  cap.position.y = 1.452; cap.rotation.x = style === 1 ? -0.1 : -0.24; g.add(cap);
  if (style === 2) {
    const bun = new THREE.Mesh(geo('bun', () => new THREE.SphereGeometry(0.068, 12, 10)), hairMat);
    bun.position.set(0, 1.56, -0.09); g.add(bun);
    const backHair = new THREE.Mesh(geo('backHair', () => new THREE.SphereGeometry(0.14, 14, 10)), hairMat);
    backHair.scale.set(0.95, 1.05, 0.55); backHair.position.set(0, 1.37, -0.085); g.add(backHair);
  } else if (style === 3) {
    for (const side of [-1, 1]) {
      const tuft = new THREE.Mesh(geo('tuft', () => new THREE.SphereGeometry(0.05, 10, 8)), hairMat);
      tuft.position.set(side * 0.135, 1.52, -0.02); g.add(tuft);
    }
  } else if (style === 4) {
    // Pompadour: hochgekämmte Tolle vorn
    const quiff = new THREE.Mesh(geo('quiff', () => new THREE.SphereGeometry(0.1, 14, 10)), hairMat);
    quiff.scale.set(1.25, 0.72, 1.0); quiff.position.set(0, 1.585, 0.06); quiff.rotation.x = -0.3; quiff.castShadow = true; g.add(quiff);
    for (const side of [-1, 1]) {
      const sideHair = new THREE.Mesh(geo('quiffSide', () => new THREE.BoxGeometry(0.03, 0.09, 0.12)), hairMat);
      sideHair.position.set(side * 0.135, 1.5, 0.0); g.add(sideHair);
    }
  } else if (style === 5) {
    // Lange Haare: fallen hinten und an den Seiten bis auf die Schultern
    const longBack = new THREE.Mesh(geo('longHair', () => new THREE.SphereGeometry(0.16, 16, 12)), hairMat);
    longBack.scale.set(1.04, 1.7, 0.62); longBack.position.set(0, 1.33, -0.075); longBack.castShadow = true; g.add(longBack);
    for (const side of [-1, 1]) {
      const lock = new THREE.Mesh(geo('lock', () => new THREE.CylinderGeometry(0.038, 0.026, 0.36, 8)), hairMat);
      lock.position.set(side * 0.13, 1.36, 0.035); lock.rotation.z = side * 0.08; lock.castShadow = true; g.add(lock);
    }
  }

  // Accessoires (für Passanten)
  if (opts.glasses) {
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(geo('lens', () => new THREE.TorusGeometry(0.036, 0.008, 6, 14)), darkMat);
      lens.position.set(side * 0.058, 1.468, 0.158); g.add(lens);
    }
    const bridge = new THREE.Mesh(geo('bridge', () => new THREE.BoxGeometry(0.045, 0.008, 0.008)), darkMat);
    bridge.position.set(0, 1.47, 0.158); g.add(bridge);
  }
  // Sonnenbrille mit Goldbügel
  if (opts.shades) {
    const frameMat = personMat(0xf2c14e, .3);
    for (const side of [-1, 1]) {
      const lens = new THREE.Mesh(geo('shadeLens', () => new THREE.BoxGeometry(0.072, 0.046, 0.02)), darkMat);
      lens.position.set(side * 0.058, 1.468, 0.152); lens.rotation.y = side * -0.22; g.add(lens);
      const arm = new THREE.Mesh(geo('shadeArm', () => new THREE.BoxGeometry(0.015, 0.014, 0.16)), frameMat);
      arm.position.set(side * 0.143, 1.47, 0.07); g.add(arm);
    }
    const top = new THREE.Mesh(geo('shadeBar', () => new THREE.BoxGeometry(0.2, 0.012, 0.018)), frameMat);
    top.position.set(0, 1.492, 0.152); g.add(top);
    const bridge = new THREE.Mesh(geo('shadeBridge', () => new THREE.BoxGeometry(0.036, 0.012, 0.016)), frameMat);
    bridge.position.set(0, 1.476, 0.156); g.add(bridge);
  }
  if (opts.hat === 'cap') {
    const hm = personMat(opts.hatColor !== undefined ? opts.hatColor : 0x22293a, .8);
    const dome = new THREE.Mesh(geo('capDome', () => new THREE.SphereGeometry(0.166, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)), hm);
    dome.position.y = 1.46; g.add(dome);
    const brim = new THREE.Mesh(geo('capBrim', () => new THREE.CylinderGeometry(0.15, 0.16, 0.018, 16, 1, false, -1.1, 2.2)), hm);
    if (opts.capBack) { brim.position.set(0, 1.51, -0.075); brim.rotation.x = -0.12; brim.rotation.y = Math.PI; }
    else { brim.position.set(0, 1.51, 0.07); brim.rotation.x = 0.1; }
    g.add(brim);
  } else if (opts.hat === 'beanie') {
    const hm = personMat(opts.hatColor !== undefined ? opts.hatColor : 0x8a2a2a, .95);
    const bean = new THREE.Mesh(geo('beanie', () => new THREE.SphereGeometry(0.168, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), hm);
    bean.position.y = 1.47; g.add(bean);
    const fold = new THREE.Mesh(geo('beanieFold', () => new THREE.TorusGeometry(0.158, 0.026, 8, 22)), hm);
    fold.rotation.x = Math.PI / 2; fold.position.y = 1.478; g.add(fold);
  } else if (opts.hat === 'fedora') {
    const hm = personMat(opts.hatColor !== undefined ? opts.hatColor : 0x2a2018, .8);
    const brim = new THREE.Mesh(geo('fedBrim', () => new THREE.CylinderGeometry(0.25, 0.27, 0.018, 22)), hm);
    brim.position.y = 1.53; g.add(brim);
    const crown = new THREE.Mesh(geo('fedCrown', () => new THREE.CylinderGeometry(0.14, 0.165, 0.15, 18)), hm);
    crown.position.y = 1.61; g.add(crown);
    const band = new THREE.Mesh(geo('fedBand', () => new THREE.CylinderGeometry(0.167, 0.168, 0.03, 18)), personMat(0x8a1424, .6));
    band.position.y = 1.56; g.add(band);
  }
  if (opts.bag) {
    const bagMat = personMat(opts.bag, .7);
    const strap = new THREE.Mesh(geo('bagStrap', () => new THREE.BoxGeometry(0.035, 0.68, 0.02)), bagMat);
    strap.position.set(-0.02, 0.98, 0.222); strap.rotation.z = -0.62; g.add(strap);
    const bag = new THREE.Mesh(geo('bagBody', () => new THREE.BoxGeometry(0.24, 0.2, 0.1)), bagMat);
    bag.position.set(0.25, 0.68, 0.02); g.add(bag);
  }
  // Rucksack mit Trägern
  if (opts.backpack) {
    const bpMat = personMat(opts.backpack, .8);
    const pack = new THREE.Mesh(geo('backpack', () => new THREE.BoxGeometry(0.3, 0.38, 0.16)), bpMat);
    pack.position.set(0, 1.0, -0.27); pack.castShadow = true; g.add(pack);
    const pocket2 = new THREE.Mesh(geo('backpackPocket', () => new THREE.BoxGeometry(0.22, 0.16, 0.06)), bpMat);
    pocket2.position.set(0, 0.9, -0.36); g.add(pocket2);
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(geo('packStrap', () => new THREE.BoxGeometry(0.045, 0.42, 0.02)), bpMat);
      strap.position.set(side * 0.13, 1.08, 0.2); strap.rotation.z = side * -0.06; g.add(strap);
    }
  }
  // Kopfhörer auf den Ohren (Goldringe als Akzent)
  if (opts.headphones) {
    const hpMat = personMat(opts.headphones === true ? 0x16161c : opts.headphones, .5);
    const goldAcc = personMat(0xf2c14e, .32);
    const band = new THREE.Mesh(geo('hpBand', () => new THREE.TorusGeometry(0.12, 0.016, 8, 18, Math.PI)), hpMat);
    band.position.set(0, 1.43, -0.005); band.rotation.x = -0.12; g.add(band);
    for (const side of [-1, 1]) {
      const cup = new THREE.Mesh(geo('hpCup', () => new THREE.CylinderGeometry(0.05, 0.05, 0.04, 16)), hpMat);
      cup.position.set(side * 0.158, 1.428, 0.0); cup.rotation.z = Math.PI / 2; g.add(cup);
      const dot = new THREE.Mesh(geo('hpDot', () => new THREE.CylinderGeometry(0.024, 0.024, 0.046, 12)), goldAcc);
      dot.position.set(side * 0.16, 1.428, 0.0); dot.rotation.z = Math.PI / 2; g.add(dot);
    }
  }

  g.userData.walk = { legs, arms };
  if (!down) SWAY_FIGS.push({ g, phase: Math.random() * 6.28 });
  return g;
}