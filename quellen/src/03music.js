/* ---------- Hausband: kleine Swing-Combo, live erzeugt (Bass, Rhodes, Besen, Vibraphon) ---------- */
let bus = null, muBus = null, muLP = null, muTimer = 0, muNext = 0, muStep = 0;
function mixer(ac) {
  if (bus) return bus;
  bus = ac.createGain(); bus.gain.value = state.fxVol; bus.connect(ac.destination);
  muLP = ac.createBiquadFilter(); muLP.type = 'lowpass'; muLP.frequency.value = 5200;
  muBus = ac.createGain(); muBus.gain.value = state.muVol * .8; muLP.connect(muBus); muBus.connect(ac.destination);
  return bus;
}
function applyVolume() {
  state.muted = state.fxVol < .01;
  if (!actx || !bus) return;
  bus.gain.setTargetAtTime(state.fxVol, actx.currentTime, .05);
  muBus.gain.setTargetAtTime(state.muVol * .8, actx.currentTime, .1);
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
/* ii–V–I in B-Dur mit Umwegen: [Grundton, Akkordtöne, Skala fürs Vibraphon] je Takt */
const TUNE = [[48, [58, 63, 67, 70], [70, 72, 75, 77]], [41, [57, 63, 67, 72], [69, 72, 74, 77]], [46, [57, 62, 65, 72], [70, 72, 74, 77]], [43, [59, 65, 68, 74], [71, 74, 77, 79]],
  [48, [58, 63, 67, 74], [70, 74, 75, 79]], [41, [57, 61, 63, 68], [69, 73, 75, 77]], [50, [60, 65, 69, 72], [69, 72, 74, 77]], [43, [59, 63, 65, 71], [71, 75, 77, 80]]];
function mNote(ac, t, f, d, type, v) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(muLP); o.start(t); o.stop(t + d + .05);
}
function mBrush(ac, t, v, d) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuffer(ac);
  f.type = 'highpass'; f.frequency.value = 6500; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(f); f.connect(g); g.connect(muLP); s.start(t, Math.random()); s.stop(t + d + .02);
}
function musicTick() {
  if (!actx || !muBus || actx.state !== 'running' || document.hidden) { muNext = 0; return; }
  if (state.muVol < .01) { muNext = 0; return; }
  const ac = actx, slow = mode === 'street', beat = 60 / (slow ? 84 : 112), tr = slow ? -5 : 0;
  muLP.frequency.setTargetAtTime(slow ? 620 : 5200, ac.currentTime, .4);          // draußen dringt die Band nur dumpf durch die Tür
  if (!muNext || muNext < ac.currentTime - .5) muNext = ac.currentTime + .08;
  while (muNext < ac.currentTime + .35) {
    const b = muStep % 4, bar = TUNE[Math.floor(muStep / 4) % 8], nx = TUNE[(Math.floor(muStep / 4) + 1) % 8], t = muNext;
    const walk = [bar[0], bar[0] + pick([3, 4, 5]), bar[0] + 7, nx[0] + pick([-1, 1, 2])][b] + tr;
    mNote(ac, t, hz(walk), beat * .95, 'triangle', .19); mNote(ac, t, hz(walk) * 2, .1, 'sine', .035);
    mBrush(ac, t, b % 2 ? .05 : .022, b % 2 ? .13 : .07);
    if (b % 2) mBrush(ac, t + beat * .66, .02, .05);
    if (b === 0 || (b === 1 && Math.random() < .45) || (b === 3 && Math.random() < .3)) {
      const off = b === 0 ? 0 : beat * .66;
      for (const n of bar[1]) { mNote(ac, t + off, hz(n + tr), b === 0 ? beat * 1.7 : beat * .5, 'sine', .032); mNote(ac, t + off, hz(n + tr) * 2, .3, 'sine', .006); }
    }
    if (Math.floor(muStep / 32) % 2 && Math.random() < .55) mNote(ac, t + (Math.random() < .5 ? beat * .66 : 0), hz(pick(bar[2]) + tr), beat * 1.3, 'sine', .04);
    muStep++; muNext += beat;
  }
}
setInterval(musicTick, 120);
