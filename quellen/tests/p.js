async()=>{/* =====================================================================
   Start, Tasten, Bildschleife
   ===================================================================== */
function startGame() {
  if (mode !== 'start') return;
  const nm = $('#nameInput').value.trim().slice(0, 14); state.name = nm || 'Gast'; save();
  document.activeElement && document.activeElement.blur(); $('#start').classList.add('hidden'); mode = 'lobby'; activeScene = hall; lobbyFocus = null; lobbyT = 0;
  show('#lobby'); updateHud(); renderLobby(); goShot(lobbyShot, CALM ? 0 : 2.2); try { audioCtx(); } catch (e) { /* ohne Ton */ } sfx('win');
  if (state.balance < 1) setTimeout(() => { if (mode === 'lobby' && state.balance < 1) openBrokeModal('Dein Konto ist leer.'); }, 2300);
}
function wireUI() {
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  $('#startForm').addEventListener('submit', e => { e.preventDefault(); startGame(); });
  $('#nameInput').addEventListener('input', e => { state.name = e.target.value.trim().slice(0, 14) || 'Gast'; save(); });
  $('#btnLobby').onclick = () => { if (mode === 'street') goStreetBack(); else if (mode === 'game') goLobby(); };
  $('#btnStreet').onclick = goStreet; $('#btnSet').onclick = openSettings;
  $('#stBeg').onclick = stToggleSign; $('#stSteal').onclick = () => stSteal(null); $('#stCups').onclick = openCups; $('#stBack').onclick = goStreetBack;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  wireLobby();
  document.addEventListener('keydown', e => {
    const open = !$('#modal').classList.contains('hidden');
    if (open && e.key === 'Tab') { const f = $$('button:not(:disabled),input', $('#modalBox')), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    if (e.key === 'Escape') { if (open) closeModal(); else if (mode === 'game') goLobby(); else if (mode === 'street') goStreetBack(); return; }
    if (open || mode !== 'game' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key >= '1' && e.key <= '6') { const b = $$('#dChips .chip')[+e.key - 1]; if (b && !b.disabled) b.click(); }
    else if (e.key === ' ' && !(document.activeElement && document.activeElement.closest('#dock,#hud'))) { e.preventDefault(); if (!e.repeat) { const b = $('#dBtns .main'); if (b && !b.disabled) b.click(); } }
  });
  addEventListener('resize', () => { sizeTargets(); dockMax = 0; layoutDirty = true; });
}
let swayT = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = clamp((now - clockLast) / 1000, .001, .1), t = now / 1000; watchFps((now - clockLast) / 1000); clockLast = now;
  if (mode !== ambMode) { ambMode = mode; setAmbience(mode === 'street' ? 'street' : 'hall'); }
  updateAnims(); for (const f of [...ticks]) f();
  rtUpdateSpin(dt); crUpdate(dt); slUpdate(dt); wbUpdate(dt); if (activeScene === hall) { updateFigures(t); updateHall(t, dt); }
  if (layoutDirty) { layoutDirty = false; if (shotFn && mode !== 'start') { const to = shotFn(); if (camAnim) camAnim.b = to; else if (mode === 'game') { const same = Math.abs(to.oy - cam.oy) + Math.abs(to.ox - cam.ox) < .5 && to.pos.distanceTo(cam.pos) < .01; if (!same) goShot(shotFn, .3); } else if (mode === 'street') goShot(shotFn, 0); } }
  if (!updateCam(dt)) {
    if (mode === 'lobby' || mode === 'start') {                                 // sanftes Nachziehen zur gewählten Karte
      const s = mode === 'start' ? startShot() : lobbyShot(), k = 1 - Math.exp(-dt * 2.6); lobbyT += dt;
      const sway = CALM ? 0 : innerWidth < innerHeight * .85 ? .12 : .8; s.pos.x += Math.sin(lobbyT * .2) * sway; s.pos.y += Math.sin(lobbyT * .27) * sway * .12;
      cam.pos.lerp(s.pos, k); cam.look.lerp(s.look, k); cam.fov = lerp(cam.fov, s.fov, k); cam.ox = lerp(cam.ox, s.ox, k); cam.oy = lerp(cam.oy, s.oy, k);
    } else if (mode === 'street' && !CALM) { swayT += dt; cam.pos.x += Math.cos(swayT * .45) * .045 * dt; cam.pos.y += Math.cos(swayT * .9) * .02 * dt; }
  }
  applyCam(); if (mode === 'street') { stUpdate(dt, t); updateStreetExtras(dt); }
  updateFx(dt); draw(t);
}
function startShot() { const p = innerWidth < innerHeight * .85, s = fixedShot(p ? [0, 3.4, 8] : [-2.6, 3.0, 7.2], p ? [0, 3.6, -12] : [-3.4, 3.4, -12], p ? 58 : 48); s.oy = 0; return s; }

async function initGame() {
  const ld = $('#loading');
  try {
    if (!window.THREE) throw new Error('three.js fehlt');
    if (document.fonts) await Promise.race([Promise.all([document.fonts.load('400 40px "Limelight"', 'Royal'), document.fonts.load('700 40px "Barlow Condensed"', '7K'), document.fonts.load('600 40px "Barlow Condensed"', '7K')]), wait(2500)]).catch(() => {});
    const had = loadSave(); fillTasks(); buildCardBack(); buildHall(); buildStreet(); streetExtras(); wireUI(); setGfx(state.gfx === 'auto' ? autoLevel() : GFX[state.gfx] ? state.gfx : 'mittel');
    if (had && state.name !== 'Gast') $('#nameInput').value = state.name;
    $('#startBtn').textContent = had ? (state.balance < 1 ? 'Neu aufrappeln' : `Weiter mit ${fmt(state.balance)}`) : 'Eintreten mit 500 €';
    updateHud(); const s = startShot(); Object.assign(cam, { fov: s.fov, ox: 0, oy: 0 }); cam.pos.copy(s.pos).add(new THREE.Vector3(0, .8, 3)); cam.look.copy(s.look);
    applyCam(); renderer.compile(streetScene, camera); clockLast = performance.now(); requestAnimationFrame(animate); ld.style.opacity = 0; setTimeout(() => ld.remove(), 420);
  } catch (e) { console.error(e); ld.innerHTML = '<div>Kein 3D verfügbar<small>Das Casino braucht einen Browser mit WebGL und eine Internetverbindung.</small></div>'; }
}
initGame();

}