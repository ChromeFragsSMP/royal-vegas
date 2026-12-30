// Leere Bühne mit weichem Licht; stellt Figuren in einer Reihe auf
window.requestAnimationFrame = () => 0; setGfx('hoch'); document.querySelectorAll('body > *:not(canvas):not(script)').forEach(e => e.style.display = 'none');
window.studio = (list, o = {}) => {
  PEO.all.length = 0; const s = new THREE.Scene(); s.background = new THREE.Color(0x24282c).convertSRGBToLinear(); s.environment = hall.environment; activeScene = s;
  s.add(new THREE.HemisphereLight(0xffe2c0, 0x2a1c20, .34)); const k = new THREE.SpotLight(0xffe3bd, 1.05, 30, .8, .7, .6); k.position.set(-2.2, 4.4, 4.6); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -.0006; k.shadow.radius = 4; s.add(k, k.target); k.target.position.set(0, 1, 0); const r = new THREE.PointLight(0x7fc0d8, .5, 14, 1.4); r.position.set(3, 2.6, -2); s.add(r);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: .6 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f);
  const H = list.map((e, i) => { const g = place(s, e, (i - (list.length - 1) / 2) * (o.gap || .95), 0, 0, o.rot || 0); return g.userData.h; });
  camera.clearViewOffset(); camera.aspect = innerWidth / innerHeight; camera.fov = o.fov || 24; camera.position.set(...(o.pos || [0, 1.25, 7])); camera.lookAt(...(o.look || [0, .95, 0])); camera.updateProjectionMatrix(); window.H = H; return H;
};
window.run = (sec, fn) => { for (let t = 0; t < sec; t += .05) { if (fn) fn(t); activeScene.updateMatrixWorld(true); camera.updateMatrixWorld(true); camera.getWorldDirection(_cd); PEO.all.forEach(h => { h.skip = 1; h.update(.05); }); } const cut = gfx.cur; PEO.all.forEach(h => { h.mesh.geometry = h.C.lod[window.LV || 0]; }); draw(1); };
