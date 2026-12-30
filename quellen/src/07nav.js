/* =====================================================================
   Lobby, Szenenwechsel, Fenster
   ===================================================================== */
let fading = false;
function fadeTo(cb) {
  const run = () => { try { cb(); } catch (e) { console.error(e); } };
  if (fading) { run(); return; }
  const f = $('#fade'); fading = true; f.classList.add('on');
  setTimeout(() => { run(); f.classList.remove('on'); setTimeout(() => { fading = false; }, 270); }, 280);
}
let modalFocus = null, modalClose = null;                                       // modalClose: was beim Schließen des Fensters passieren soll
function closeModal() { $('#modal').classList.add('hidden'); if (modalFocus && modalFocus.isConnected) modalFocus.focus({ preventScroll: true }); modalFocus = null; const f = modalClose; modalClose = null; if (f) f(); }
function openModal(html, onClose) { modalClose = onClose || null; modalFocus = document.activeElement; $('#modalBox').className = 'sheet'; $('#modalBox').innerHTML = html + '<button class="x" aria-label="Schließen">×</button>'; $('#modal').classList.remove('hidden'); $('#modalBox .x').onclick = closeModal; const b = $('#modalBox .btn') || $('#modalBox .x'); b.focus({ preventScroll: true }); }
function openBrokeModal() {
  if (!$('#modal').classList.contains('hidden')) return;
  state.stats.broke++; save(); sfx('lose');
  const free = state.lastFree !== today();
  openModal(`<h2>Alles verzockt</h2><p>Das Haus leiht dir höchstens ${fmt(CREDIT)}, und die sind weg. Die Sicherheit begleitet dich höflich, aber bestimmt vor die Tür. Draußen kannst du dich wieder hocharbeiten.${free ? ' Deine Gratisdrehung am Glücksrad hast du heute allerdings noch.' : ''}</p>
    <div class="row"><button class="btn" id="mStreet">Auf die Straße</button>${free ? '<button class="btn brass" id="mFree">Gratis drehen</button>' : '<button class="btn alt" id="mStay">In den Saal</button>'}</div>`);
  $('#mStreet').onclick = () => { closeModal(); goStreet(); };
  if (free) $('#mFree').onclick = () => { closeModal(); if (activeGame !== 'wheel') enterGame('wheel'); }; else $('#mStay').onclick = () => { closeModal(); if (mode === 'game') goLobby(); };
}
function brokeCheck() { if (funds() < 1) { openBrokeModal(); return true; } return false; }
function brokeSoon(id) { setTimeout(() => { if (mode === 'game' && activeGame === id) brokeCheck(); }, 1500); }

function openSettings() {
  const seg = () => ['auto', 'hoch', 'mittel', 'niedrig'].map(v => `<button class="btn alt${state.gfx === v ? ' on' : ''}" data-g="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('');
  openModal(`<h2>Einstellungen</h2>
    <div class="set"><label for="sFx">Effekte</label><input type="range" id="sFx" min="0" max="100" value="${Math.round(state.fxVol * 100)}"></div>
    <div class="set"><label for="sVo">Stimmen</label><input type="range" id="sVo" min="0" max="100" value="${Math.round(state.voVol * 100)}"></div>
    <div class="set"><label for="sMu">Hausband</label><input type="range" id="sMu" min="0" max="100" value="${Math.round(state.muVol * 100)}"></div>
    <div class="set"><span>Grafik</span><div class="row" id="sG">${seg()}</div></div>
    <div class="set"><span>Übertragung</span><div class="row" id="sT">${[['cap', 'Untertitel'], ['film', 'Kameraregie']].map(([k, n]) => `<button class="btn alt${state[k] ? ' on' : ''}" data-k="${k}" aria-pressed="${state[k]}">${n}</button>`).join('')}</div></div>
    <p>Tasten: 1 bis 6 wählt den Chip, Leertaste spielt, Esc führt zurück in den Saal.</p>
    <div class="row"><button class="btn" id="mOk">Fertig</button><button class="btn alt" id="mCred">Mitwirkende</button><button class="btn alt" id="mReset">Spielstand löschen</button></div>`); $('#mCred').onclick = () => openCredits();
  $('#sFx').oninput = e => { state.fxVol = e.target.value / 100; applyVolume(); save(); }; $('#sFx').onchange = () => sfx('coin');
  $('#sVo').oninput = e => { state.voVol = e.target.value / 100; audioCtx(); applyVolume(); save(); }; $('#sVo').onchange = () => { quiet(); say('a_w1', { name: 'Archibald', prio: 5 }); };
  $('#sT').onclick = e => { const k = e.target.dataset.k; if (!k) return; state[k] = !state[k]; e.target.classList.toggle('on', state[k]); e.target.setAttribute('aria-pressed', state[k]); if (k === 'cap') { caption(null); layoutDirty = true; } save(); };
  $('#sMu').oninput = e => { state.muVol = e.target.value / 100; audioCtx(); applyVolume(); save(); };
  $('#sG').onclick = e => { const v = e.target.dataset.g; if (!v) return; state.gfx = v; gfx.dprK = 1; gfx.slow = 0; state.gfxAuto = ''; setGfx(v === 'auto' ? autoLevel() : v); save(); $('#sG').innerHTML = seg(); };
  $('#mOk').onclick = closeModal;
  let sure = false; $('#mReset').onclick = e => { if (!sure) { sure = true; e.target.textContent = 'Wirklich löschen?'; return; } try { localStorage.removeItem(SAVE_KEY); } catch (x) {} location.reload(); };
}

function leaveCurrentGame() {
  filmCut(true); quiet();
  if (activeGame && GAMES[activeGame].leave) { try { GAMES[activeGame].leave(); } catch (e) { console.error(e); } }
  activeGame = null; dockMax = 0; uiReset();
}
function show(id) { document.body.classList.toggle('ward', mode === 'ward'); for (const p of ['#lobby', '#dock', '#street', '#ward']) $(p).classList.toggle('hidden', p !== id); $('#hud').classList.remove('hidden'); $('#btnLobby').disabled = mode === 'lobby'; $('#btnLobby').classList.toggle('back', mode !== 'lobby'); $('#btnLobby').setAttribute('aria-label', mode === 'street' ? 'Zurück ins Casino' : 'Zurück in den Saal'); $('#btnStreet').classList.toggle('hidden', mode === 'street' || mode === 'ward'); for (const d of tableDefs) tables[d.id].label.visible = mode === 'lobby'; }

/* ---------- Kartenblatt ---------- */
const ART = (() => {
  const seg = (n, f, R, r = 0) => [...Array(n).keys()].map(i => { const a = i / n * 6.2832 - 1.5708, b = (i + 1) / n * 6.2832 - 1.5708, p = (x, q) => (50 + Math.cos(x) * q).toFixed(1) + ' ' + (50 + Math.sin(x) * q).toFixed(1); return `<path fill="${f(i)}" d="M${p(a, r)}L${p(a, R)}A${R} ${R} 0 0 1 ${p(b, R)}L${p(b, r)}Z"/>`; }).join('');
  const crd = (x, y, r, t, c) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-19" y="-28" width="38" height="56" rx="4" fill="#fff" stroke="#2a1210" stroke-width="1.6"/><text x="-13" y="-10" font-size="17" font-weight="700" font-family="Barlow Condensed,sans-serif" fill="${c}">${t[0]}</text><text x="0" y="19" font-size="30" text-anchor="middle" fill="${c}">${t[1]}</text></g>`;
  const chip = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-22 0v7a22 9 0 0 0 44 0v-7" fill="${c}" stroke="#2a1210" stroke-width="1.4"/><ellipse rx="22" ry="9" fill="${c}" stroke="#2a1210" stroke-width="1.4"/><ellipse rx="13" ry="5" fill="#f8eedb"/></g>`;
  const die = (x, y, r, pips) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-22" y="-22" width="44" height="44" rx="8" fill="#b3182f"/><path d="M-22 8v6a8 8 0 0 0 8 8h28a8 8 0 0 0 8-8v-6z" fill="#7a0e20"/>${pips.map(p => `<circle cx="${p[0] * 11}" cy="${p[1] * 11}" r="4.2" fill="#fff"/>`).join('')}</g>`;
  return {
    roulette: `<circle cx="50" cy="50" r="49" fill="#5b2a18"/>${seg(37, i => !i ? '#14794a' : i % 2 ? '#c2203a' : '#1b1716', 44, 25)}<circle cx="50" cy="50" r="25" fill="#7a3a1f"/><circle cx="50" cy="50" r="44" fill="none" stroke="#dda94a" stroke-width="2"/><path d="M50 30v40M30 50h40" stroke="#dda94a" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="50" r="8" fill="#dda94a"/><circle cx="73" cy="31" r="4.6" fill="#fff"/>`,
    blackjack: crd(36, 54, -13, ['A', '♠'], '#1c1416') + crd(64, 50, 10, ['K', '♥'], '#b5122b'),
    wheel: seg(18, i => ['#b3182f', '#f8eedb', '#0f4a52', '#dda94a'][i % 4 === 3 && i > 15 ? 1 : i % 4], 46, 0) + `<circle cx="50" cy="50" r="46" fill="none" stroke="#2a1210" stroke-width="3"/><circle cx="50" cy="50" r="11" fill="#dda94a" stroke="#2a1210" stroke-width="2"/><path d="M42 0h16l-8 17z" fill="#2a1210"/>`,
    poker: chip(32, 78, '#1d5fae') + chip(32, 70, '#1b8153') + chip(32, 62, '#b3182f') + chip(70, 80, '#1d1a1c') + chip(70, 72, '#b3182f') + `<g transform="translate(6 -10) scale(.84)">${crd(42, 46, -9, ['Q', '♥'], '#b5122b') + crd(70, 44, 12, ['Q', '♣'], '#1c1416')}</g>`,
    baccarat: crd(24, 50, -16, ['4', '♦'], '#b5122b') + crd(50, 46, 0, ['5', '♣'], '#1c1416') + crd(76, 50, 16, ['K', '♠'], '#1c1416'),
    craps: die(35, 38, -14, [[-1, -1], [1, 1], [0, 0]]) + die(66, 64, 16, [[-1, -1], [1, 1], [1, -1], [-1, 1]]),
    slots: `<rect x="4" y="20" width="84" height="62" rx="8" fill="#b3182f"/><rect x="10" y="28" width="72" height="42" rx="3" fill="#2a1210"/>${[0, 1, 2].map(i => `<rect x="${13 + i * 23.3}" y="31" width="20" height="36" fill="#f8eedb"/><text x="${23 + i * 23.3}" y="61" font-size="33" font-weight="700" text-anchor="middle" font-family="Barlow Condensed,sans-serif" fill="#b3182f">7</text>`).join('')}<path d="M88 58h6V30" fill="none" stroke="#7b4d3f" stroke-width="4"/><circle cx="94" cy="26" r="6" fill="#dda94a"/><path d="M20 20a26 14 0 0 1 52 0z" fill="#dda94a"/>`
  };
})();
function renderLobby() {
  const mid = 3;
  $('#hand').innerHTML = tableDefs.map((d, i) => `<button class="kard" data-id="${d.id}" style="--i:${i - mid};--c:${'dh'.includes(d.suit) && d.suit ? '#b5122b' : '#1c1416'}"><i>${d.idx}${d.suit ? '<br>' + SUITS[d.suit] : ''}</i><svg viewBox="0 0 100 100" aria-hidden="true">${ART[d.id]}</svg><strong>${d.name}</strong><em>ab ${fmt(d.min)}</em></button>`).join('');
  lobbyPills();
  const h = $('#hand'); if (innerWidth <= 820) h.scrollLeft = (h.scrollWidth - h.clientWidth) * (tableDefs.findIndex(d => d.id === (lobbyFocus || 'wheel')) / (tableDefs.length - 1));
}
function lobbyPills() {
  const f = $('#btnFriend'), g = $('#btnFree'), free = state.lastFree !== today();
  f.classList.toggle('on', state.friend); f.setAttribute('aria-pressed', state.friend); g.classList.toggle('on', free); g.classList.toggle('used', !free); tracker();
}
function wireLobby() {
  const h = $('#hand'), focus = id => { if (lobbyFocus !== id) lobbyFocus = id; };
  h.addEventListener('click', e => { const k = e.target.closest('.kard'); if (k) { sfx('card'); enterGame(k.dataset.id); } });
  h.addEventListener('pointerover', e => { const k = e.target.closest('.kard'); if (k && e.pointerType === 'mouse') focus(k.dataset.id); });
  h.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && innerWidth >= innerHeight * .85) focus(null); });
  h.addEventListener('focusin', e => { const k = e.target.closest('.kard'); if (k) focus(k.dataset.id); });
  let to = 0; h.addEventListener('scroll', () => { clearTimeout(to); to = setTimeout(() => {              // Handy: Kamera fährt zur mittigen Karte
    if (innerWidth >= innerHeight * .85) return; const c = h.getBoundingClientRect().left + h.clientWidth / 2; let best = null, bd = 1e9;
    for (const k of h.children) { const r = k.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - c); if (d < bd) { bd = d; best = k; } }
    for (const k of h.children) k.classList.toggle('on', k === best); focus(best.dataset.id);
  }, 70); }, { passive: true });
  $('#btnFree').onclick = () => { if (state.lastFree === today()) { toast('Die nächste Gratisdrehung gibt es morgen.'); return; } enterGame('wheel'); };
  $('#btnFriend').onclick = () => { state.friend = !state.friend; save(); lobbyPills(); toast(state.friend ? 'Dein Freund setzt sich beim Blackjack dazu, am selben Bildschirm und mit gemeinsamer Kasse.' : 'Du spielst wieder allein gegen die Bots.'); };
}
function goLobby() {
  if (mode === 'lobby') return; if (mode === 'ward') { closeWard(); return; } if (tourLeave(goLobby)) return;
  if (activeGame) leaveCurrentGame(); else uiReset();
  if (mode === 'street') { gkLeave(); sfx('door'); sfx('door', { zu: 1, at: 1.1 }); }
  sfx('click');
  fadeTo(() => {
    mode = 'lobby'; activeScene = hall; $('#modal').classList.add('hidden'); show('#lobby'); if (innerWidth >= innerHeight * .85) lobbyFocus = null; renderLobby(); updateHud(); goShot(lobbyShot, 0); lobbyT = 0;
    setTimeout(() => { if (mode !== 'lobby') return; if (funds() < 1) openBrokeModal(); else if (!chapNews()) gkNotice(); }, 900);
  });
}
function enterGame(id) {
  if (mode === 'start' || !GAMES[id]) return;
  if (funds() < 1 && !(id === 'wheel' && state.lastFree !== today())) { openBrokeModal(); return; }
  if (activeGame) leaveCurrentGame();
  const from = mode;
  const go = () => {
    mode = 'game'; activeGame = id; activeScene = hall; lobbyFocus = id; dockMax = 0; DK.last = {};
    $('#modal').classList.add('hidden'); show('#dock');
    try { GAMES[id].enter(tables[id]); } catch (e) { console.error('Spielstart ' + id, e); toast('Der Tisch klemmt. Versuch es noch einmal.', 'loss'); }
    const d = defOf(id); goShot(() => solveShot(d, d.shot), from === 'lobby' && !CALM ? 1.25 : 0); tableIntro(id);
    updateHud();
  };
  if (from === 'lobby') go(); else fadeTo(go);                                 // aus dem Saal fliegt die Kamera direkt zum Tisch
}

/* ---------- Zeiger ---------- */
let downXY = null;
function tableAt(x, y) { aim(x, y); for (const h of raycaster.intersectObjects(tableDefs.map(d => tables[d.id].group), true)) { let o = h.object; while (o && !o.userData.tableId) o = o.parent; if (o) return o.userData.tableId; } return null; }
canvas.addEventListener('pointerdown', e => { if (RG.cam) { filmCut(); downXY = null; return; } downXY = [e.clientX, e.clientY]; });
canvas.addEventListener('pointercancel', () => { downXY = null; });
let hoverT = 0;
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || performance.now() - hoverT < 60) return; hoverT = performance.now();
  if (mode === 'game') { const p = uiPick(e.clientX, e.clientY); uiHover(p ? p.obj : null); }
  else if (mode === 'lobby') canvas.style.cursor = tableAt(e.clientX, e.clientY) ? 'pointer' : '';
  else if (mode === 'street') { let h = stPickBottle(e.clientX, e.clientY); if (!h) { const p = stPickPed(e.clientX, e.clientY); if (p && p.wallet > 0 && ST.stealCooldown <= 0 && !cdLeft('steal')) h = p; } canvas.style.cursor = h ? 'pointer' : ''; }
});
canvas.addEventListener('pointerup', e => {
  if (!downXY) return;
  const d = Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1]); downXY = null;
  if (d > (mode === 'street' ? 28 : 12)) return;
  if (mode === 'game') uiHandleClick(e);
  else if (mode === 'street') { const b = stPickBottle(e.clientX, e.clientY); if (b) { stCollectBottle(b); return; } const p = stPickPed(e.clientX, e.clientY); if (p) stSteal(p, true); }
  else if (mode === 'lobby') { const id = tableAt(e.clientX, e.clientY); if (id) { sfx('card'); enterGame(id); } }
});
