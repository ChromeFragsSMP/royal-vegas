import re,sys
import os; H=os.path.dirname(os.path.abspath(__file__))+'/'; S=H+'src/'
O=open(H+'../original.html',encoding='utf8').read().split('\n')
def o(a,b): return '\n'.join(O[a-1:b])
def rd(f): return open(S+f,encoding='utf8').read()
def sub(t,a,b,n=1):
    c=t.count(a)
    if c<1 or (n and c!=n): print('PATCH?',c,repr(a[:70]))
    return t.replace(a,b)
def inc(t): return re.sub(r'^//@@ (\d+) (\d+)$',lambda m:o(int(m[1]),int(m[2])),t,flags=re.M)
st=o(4019,5066)
# alte Teile raus
a=st.index('const stBtn = {'); st=st[:a]
st=sub(st,'  stUpdatePolice(dt, t);','  stUpdatePolice(dt, t); gkUpdate(dt, t);')
st=sub(st,'!ST.pol) stCallPolice(); }, 650)','!ST.pol) stCallPolice(); }, 650)')
st=sub(st,'Math.min(due, state.balance)','Math.min(due, funds())')
st=sub(st,'Die Polizei nimmt alles, was du hast:','Mehr gibt auch dein Kredit nicht her:')
st=sub(st,"  if (ST.stealCooldown > 0) return;","  if (ST.stealCooldown > 0) return;\n  if (cdLeft('steal')) { stMsg(`Zu auffällig. Warte noch ${cdLeft('steal')} Sekunden bis zum nächsten Griff.`); return; }")
st=sub(st,"    ST.stealCooldown = 3.2;","    cdSet('steal', CD.caught);"); st=sub(st,"  ST.stealCooldown = 1.6;","  cdSet('steal', CD.steal);")
st=sub(st,"  if (ST.pol) return;\n  ST.signUp = false;","  if (ST.pol) return;\n  if (ST.signUp) cdSet('beg', CD.beg);\n  ST.signUp = false;")
st=sub(st,"    ST.signUp = false;\n    ST.begTimer = 0;","    ST.signUp = false; cdSet('beg', CD.beg);\n    ST.begTimer = 0;")
st=sub(st,"  } else {\n    ST.signUp = true;","  } else {\n    if (cdLeft('beg')) return;\n    ST.signUp = true; ST.signT = CD.sign;")
st=sub(st,"  if (ST.signUp && ST.begTimer <= 0) stBegTick();","  if (ST.signUp && ST.begTimer <= 0) stBegTick();\n  if (ST.signUp && (ST.signT -= dt) <= 0) { stToggleSign(); stMsg('Der Arm wird lahm. Kurz ausruhen, dann kannst du das Schild wieder heben.'); }")
a=st.index('function stUpdateHud()'); b=st.index('function spawnCoin'); st=st[:a]+"function stUpdateHud() { updateHud(); $('#stStars').textContent = stStars(); }\n\n"+st[b:]
st=sub(st,"stCopBubble(p, '👮')","stCopBubble(p, 'Ich behalte dich im Auge.')"); st=sub(st,"function stCopBubble(p, text) {\n","function stCopBubble(p, text) {\n  { const v = text === 'POLIZEI' ? 'p_1' : text.includes('STRAFE') ? 'p_2' : text.startsWith('Ich behalte') ? 'p_3' : ''; if (v) say(v, { h: p.g.userData.h, name: 'Polizei', prio: 3 }); }\n"); st=sub(st,"function stBubble(ped, text, ok) {\n","function stBubble(ped, text, ok) {\n  pedSay(ped, text);\n"); st=sub(st,'Nichts für Ungut.','Nichts für ungut.')
st=re.sub('[\U0001F000-\U0001FAFF]\uFE0F?\u200d?♂?\uFE0F? ?','',st)
st=re.sub(r"(?:900|700) (\d+)px Georgia",r'400 \1px Limelight, Georgia, serif',st)
st=sub(st,"  save(); stUpdateHud();\n  sfx('coin');\n  toast('Pfandflasche","  careerEvent({ game: 'street', bet: 0, ret: .25, net: .25, tags: ['bottle'] });\n  save(); stUpdateHud();\n  sfx('coin');\n  toast('Pfandflasche")
a=st.index('  // Nasse Lichtspiegelungen'); b=st.index('  // Parkende Autos'); st=st[:a]+st[b:]
st=sub(st,'car.position.set(-3.3, 0.02, -9.5); streetScene.add(car);','car.position.set(-2.35, -0.03, -9.5); streetScene.add(car);')
st=sub(st,'car2.position.set(-7.6, 0.02, -15.5)','car2.position.set(-9.1, -0.03, -8.5)')
st=sub(st,"    const pl = new THREE.PointLight(0xffc27a, 1.0, 14, 1.6);","    if (lz === -3 || lz === -12) { const pl = new THREE.PointLight(0xffc27a, 1.6, 15, 1.4);")
st=sub(st,"pl.position.set(0.09, 4.6, lz); streetScene.add(pl);","pl.position.set(0.09, 4.6, lz); streetScene.add(pl); }")
st=sub(st,"new THREE.HemisphereLight(0x6a78c8, 0x241a2c, .95)","new THREE.HemisphereLight(0x5f8fa8, 0x1a1014, .5)")
st=sub(st,"  streetScene.add(new THREE.AmbientLight(0x50588a, .6));\n","")
st=sub(st,"new THREE.Color(0x0a0a1e)","new THREE.Color(0x061014).convertSRGBToLinear()")
st=sub(st,"new THREE.Fog(0x0e0c24, 17, 48)","new THREE.Fog(new THREE.Color(0x0a1a20).convertSRGBToLinear().getHex(), 15, 46)")
for x,y in [('#05060f','#04090d'),('#141033','#0b2029'),('#3a1c4a','#3a1f2a'),('#6a2a4a','#7a3428')]: st=sub(st,x,y)
st=sub(st,"color: 0xb8bccc }","color: 0x9fb0b6 }"); st=sub(st,"roughness: .34, metalness: .3","roughness: .2, metalness: .25")
st=sub(st,'emissive: 0xffffff, emissiveIntensity: .42 }));\n  fac.','emissive: 0xffffff, emissiveIntensity: .16 }));\n  fac.')
st=sub(st,'new THREE.PointLight(0xffb060, 1.3, 11, 1.5)','new THREE.PointLight(0xffb060, .6, 11, 1.5)')
st=sub(st,'doorL.position.set(4.4, 2.2, 1.6)','doorL.position.set(3.1, 2.9, 1.6)')
st=sub(st,'400 50px Limelight','400 42px Limelight')
st=sub(st,"makeGlow('rgba(255,190,100,1)', 4.4, .32)","makeGlow('rgba(255,190,100,1)', 4, .16)")
st=sub(st,"new THREE.PointLight(0xff5ac8, 1.05","new THREE.PointLight(0xff5a78, .8")
st=sub(st,'  for (const p of ST.peds) {\n','  for (const p of ST.peds) {\n    p.group.visible = Math.abs(cam.pos.z - .6 - p.group.position.z) > (isPort() ? 4 : 2.6);             // niemand läuft durch die Kamera\n')
st=sub(st,"    stCopBubble(ST.pol2, 'VERSTÄRKUNG');\n",'')
st=sub(st,'· ${fmt(due - pay)} offen','und noch ${fmt(due - pay)} offen')
st=sub(st,"  addMoney(amt);\n  save();\n  stUpdateHud();\n  const heatUp","  addMoney(amt); careerEvent({ game: 'street', bet: 0, ret: amt, net: amt, tags: ['steal'] });\n  stUpdateHud();\n  const heatUp")
st=sub(st,"  addMoney(amt);\n  save();\n  const nCoins = Math.min(4, Math.max(1","  addMoney(amt); careerEvent({ game: 'street', bet: 0, ret: amt, net: amt, tags: ['beg'] });\n  const nCoins = Math.min(4, Math.max(1")
st=sub(st,"map: swTex, roughness: .8","map: swTex, roughness: .46")
st=sub(st,"streetScene.add(road);","streetScene.add(road); { const M = new Mirror(streetScene, 0, [road, sidewalk]); mirrorMat(road.material, M, 1.25, .014, true); mirrorMat(sidewalk.material, M, .8, .02, true); }")
# ---- Menschen auf der Straße
st=sub(st,"""  const door = makePerson(0x8a1424, SKIN[2], { arms: 'down', pants: 0x14121c, tie: true, tieColor: 0x120c10, mood: 'neutral', blazer: true, shades: true, style: 1, earring: true });
  door.scale.setScalar(1.06); door.position.set(4.62, ST_GY, midZ + 2.2); door.rotation.y = -0.75;""","""  const door = cast('isaac', { idle: 'steh', shades: true, spread: .08, tint: { top: 0x8a1424, sleeve: 0x8a1424, pants: 0x14121c, tie: 0x120c10, hair: 0x120d0b } }); ST.door = door.userData.h;
  door.position.set(4.05, ST_GY, midZ + 2.05); door.rotation.y = -0.5;""")
a=st.index("  const bum = makePerson("); b=st.index("  sitter.add(bum);"); st=st[:a]+"""  const bum = cast('du', { idle: 'sitz2', rate: .7, tint: { top: 0x3a3f4c, sleeve: 0x3a3f4c, shirt: 0x8a5a4a, hair: 0x4a3020 } }); bum.position.set(0, .0, -.1); ST.me = bum.userData.h;
"""+st[b:]
st=sub(st,"new THREE.BoxGeometry(0.62, 0.3, 0.56)","new THREE.BoxGeometry(0.62, 0.44, 0.5)"); st=sub(st,"new THREE.BoxGeometry(0.62, 0.44, 0.5), new THREE.MeshStandardMaterial({ color: 0x4a3626, roughness: .9 })","new THREE.BoxGeometry(0.62, 0.44, 0.5), crateMat()"); st=sub(st,"new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.5), new THREE.MeshStandardMaterial({ color: 0x5a1e2a, roughness: 1 }))","rugMesh()"); st=sub(st,"ST.signBase = { x: 0.98, y: 1.56,","ST.signBase = { x: 0.98, y: 1.62,"); st=sub(st,"crate.position.y = 0.15;","crate.position.set(0, .22, -.08);")
st=sub(st,"  if (ST.bumArm) ST.bumArm.rotation.x = 2.0 + sk * 0.32;","  if (ST.me) stHold(sk);")
st=sub(st,"const person = makePerson(lk.shirt, SKIN[i % SKIN.length], Object.assign({ arms: 'down', mood }, lk));\n    person.scale.setScalar(rnd(0.95, 1.06));","const person = cast(lk.n, { tint: lk.t, idle: 'steh2', shades: lk.shades, spread: lk.sp || .04, scale: rnd(.92, .98), mood: mood === 'happy' ? { smile: .7 } : mood === 'angry' ? { angry: .9 } : {} });")
a=st.index("  const looks = ["); b=st.index("  // Jeder Passant behält"); st=st[:a]+"""  const looks = [
    { n: 'tom', t: { top: 0x3a5f9a, sleeve: 0x3a5f9a, hair: 0x4a3020 } }, { n: 'nora', t: { top: 0x8a3a5e, sleeve: 0x8a3a5e, hair: 0x7a3a1c } },
    { n: 'victor', t: { top: 0x5a5146, sleeve: 0x5a5146, pants: 0x2a2620, tie: 0x2f7a5a, hair: 0x8a857c } }, { n: 'ingrid', t: { top: 0x8a6a1f, sleeve: 0x8a6a1f, pants: 0x2a2620, hair: 0xb8b0a4 } },
    { n: 'marco', t: { top: 0x3d2f52, sleeve: 0x3d2f52, shirt: 0xcfc4b0, hair: 0x20140e }, shades: true }, { n: 'amara', t: { top: 0x9a4a2a, sleeve: 0x9a4a2a, pants: 0x1e1e28, tie: 0x2a1a14, hair: 0x140d0a } },
    { n: 'kenji', t: { top: 0x2b4f5a, sleeve: 0x2b4f5a, pants: 0x161822, tie: 0xc79a3a, hair: 0x120e0c } }, { n: 'jean', t: { top: 0x3b3a40, sleeve: 0x3b3a40, pants: 0x24202a, tie: 0x6a1a2a, hair: 0x3a2a20 } }
  ];
"""+st[b:]
st=sub(st,"    wm.position.set(side * 0.21, 0.71, 0.05);\n    person.add(wm);","    wm.position.set(side * .2, -.12, .0); person.userData.h.bones[0].add(wm);")
a=st.index("function stMakeCop()"); b=st.index("function stCopBubble"); st=st[:a]+"""function stMakeCop() {
  const g = new THREE.Group(), p = cast(ST.pol ? 'jean' : 'marco', { idle: 'steh', cap: true, shades: true, spread: .14, scale: .97, tint: { top: 0x1c3566, sleeve: 0x1c3566, pants: 0x141c30, shirt: 0x8fa8cc, tie: 0x0c1220, hair: 0x20140e }, mood: { angry: .5 } }); g.add(p); g.userData.h = p.userData.h; return g;
}
"""+st[b:]
st=re.sub(r"    const w2 = g2\.children\[0\]\.userData\.walk;\n    if \(w2\).*\n","    if (p.phase === 0 || p.phase === 3) g2.userData.h.stride(p.phase ? 5 : 6, 'froh'); else g2.userData.h.base('steh2'); g2.position.y = ST_GY;\n",st)
st=re.sub(r"    const w = g\.children\[0\]\.userData\.walk;\n    if \(w\).*\n","    g.userData.h.stride(p.phase ? 5 : 6, 'froh'); g.position.y = ST_GY;\n",st)
st=sub(st,"    g.position.y = ST_GY;\n    if (p.t > 0.95) {","    g.position.y = ST_GY; if (g.userData.h.bk !== 'steh') { g.userData.h.base('steh'); g.userData.h.play('wut2', { rate: 1.1 }); g.userData.h.say(1.4); g.userData.h.look = camera.position; }\n    if (p.t > 0.95) {")
st=sub(st,"      streetScene.remove(g); ST.pol = null;","      streetScene.remove(g); dropHuman(g.userData.h); ST.pol = null;"); st=sub(st,"streetScene.remove(ST.pol2.g); ST.pol2 = null;","streetScene.remove(ST.pol2.g); dropHuman(ST.pol2.g.userData.h); ST.pol2 = null;")
a=st.index("function stWalkAnim("); b=st.index("function stUpdate(dt, t)"); st=st[:a]+"""function stWalkAnim(p, go) { const h = p.person.userData.h; if (go) { h.stride(p.speed, p.attitude === 'generous' ? 'froh' : p.attitude === 'rude' ? 'lahm' : 'geh'); h.look = null; } else { h.base('steh2'); h.look = camera.position; } }
"""+st[b:]
st=sub(st,"stWalkAnim(p, 0, 0);\n      p.person.rotation.z = Math.sin(t * 8 + p.phase) * 0.01;","stWalkAnim(p, false);"); st=sub(st,"      p.group.position.y = ST_GY + Math.abs(Math.sin(t * 8 + p.phase)) * 0.012;\n","")
st=sub(st,"    p.group.position.y = ST_GY + Math.abs(Math.sin(cyc)) * 0.016;\n","    p.group.position.y = ST_GY;\n"); st=sub(st,"    p.person.rotation.z = 0;\n    stWalkAnim(p, Math.sin(cyc), 0.6 * Math.min(1, p.speed * 0.75));","    stWalkAnim(p, true);"); st=sub(st,"    const cyc = t * 6.4 + p.phase;\n","")
st=sub(st,"        stBubble(ped, line, false);","        stBubble(ped, line, false); ped.person.userData.h.play('wut2', { rate: 1.2 }).say(1.3);")
st=sub(st,"  ped.reactT = 1.5;\n  addMoney(amt);","  ped.reactT = 1.5; { const h = ped.person.userData.h; h.say(1.1); h.reach(new THREE.Vector3(1.05, .75, PLAYER_Z + .2), { up: .45, hold: .25, down: .5 }); }\n  addMoney(amt);")
main=[rd('01.html'),rd('02core.js'),rd('03ton.js'),rd('04three.js'),rd('045people.js'),rd('046cast.js'),rd('05b.js')]
def games(f):
    t=inc(rd(f))
    if f=='13cr.js': t=sub(t,'restY = 0.845 + size / 2','restY = TOP + size / 2'); t=sub(t,"new THREE.Vector3(i === 0 ? rnd(0.92, 1.06) : rnd(0.98, 1.12), 1.16, -0.7 + (i === 0 ? -0.05 : 0.05))","new THREE.Vector3(.46 + i * .13, 1.12, -.72 + i * .07)"); t=sub(t,"try { sfx('dice'); } catch (e) {}","sfx('dice', { v: 1 / seg.bounce });")
    if f=='10rl.js':
        t=sub(t,"if (!s.dropped) { s.dropped = true; try { sfx('dice'); } catch (err) {} }","if (!s.dropped) { s.dropped = true; if (activeGame === 'roulette') sfx('steg', { v: .8 }); }\n    const bi = Math.floor(b3 * 4); if (b3 > 0 && bi > (s.bi || 0)) { s.bi = bi; if (activeGame === 'roulette') sfx('steg', { v: .75 / bi }); }")
        for x,y in (('const RT_BALL_RAD = 0.032;','const RT_BALL_RAD = .027;'),('const RT_BALL_R = 0.488;','const RT_BALL_R = .464;'),('const RT_BALL_OUT = 0.535;','const RT_BALL_OUT = .619;'),('const RT_BALL_REST = 0.186;','const RT_BALL_REST = .19;'),('let R = RT_BALL_OUT, hop = 0, baseY = 0.2;','let R = RT_BALL_OUT, hop = 0, baseY = .19 + RT_BALL_RAD;'),('* RT_BALL_OUT, 0.2, -Math.cos','* RT_BALL_OUT, .19 + RT_BALL_RAD, -Math.cos')): t=sub(t,x,y)
    if f=='15pk.js':
        t=t.replace('if (PK.aborted) return;','if (pkDead()) return;')
        t=sub(t,'PK.busy = true; PK.aborted = false;','PK.busy = true; PK.aborted = false; PK.handEp = ++PK.epoch;')
        t=sub(t,"p.bet = 0; p.status = ''; p.best = null;","p.bet = 0; p.put = 0; p.won = false; p.status = ''; p.best = null;")
        t=sub(t,"  if (p.human) {\n    state.balance","  p.put = r2(p.put + amt);\n  if (p.human) {\n    state.balance")
        t=sub(t,'const sp = pid === 0 ? 0.36 : 0.24;','const sp = pid === 0 ? .37 * pkBig() : .25;')
        t=sub(t,'mesh.position.set(0.62, 1.05, -0.62); mesh.rotation.z = rnd(-0.5, 0.5);\n  PK.table','mesh.position.set(...PK_DECK); mesh.rotation.z = rnd(-0.5, 0.5); if (p.human) mesh.scale.setScalar(pkBig()); { const q = pkHolePos(p.id, idx); deal(PK.table, PK_DECK, [q.x, TOP + .04, q.z]); }\n  PK.table')
        t=sub(t,'    mesh.position.set(0.62, 1.05, -0.62); mesh.rotation.z = rnd(-0.5, 0.5);','    mesh.position.set(...PK_DECK); mesh.rotation.z = rnd(-0.5, 0.5); deal(PK.table, PK_DECK, [-.74 + idx * .37, TOP + .04, -.1]); if (!i) cue(\'pkBoard\', PK.community.length + n - 1);')
        t=sub(t,"  p.put = r2(p.put + amt);\n","  p.put = r2(p.put + amt); if (activeGame === 'poker') sfx(amt > 200 ? 'chips' : 'chip');\n") if False else t
        t=sub(t,"  acted.add(p.id);\n","  acted.add(p.id); let kind = { fold: 'f', check: 'k', call: 'c', raise: 'r' }[action.type];\n")
        t=sub(t,"  PK.activeId = null;\n  pkRender();\n}","  if (kind === 'c' && p.status === 'schiebt') kind = 'k'; if (p.allin && 'cr'.includes(kind)) kind = 'a'; cue('pkAct', p, kind);\n  PK.activeId = null;\n  pkRender();\n}")
        t=sub(t,"  PK.handNo++;","  PK.handNo++; PK.open = false; RG.rp = null; VO.q.length = 0; sfx('shuffle'); dsay('poker', 'pk_deal');")
        t=sub(t,'0.852 + i * 0.005','TOP + .008 + i * .004'); t=sub(t,'-0.465 + idx * 0.31, 0.852 + idx * 0.002','-.74 + idx * .37, TOP + .008')
        t=sub(t,'await wait(700);','await wait(PK.players[0].folded ? 260 : 620);')
        t=sub(t,"p.status = 'Fold'","p.status = 'raus'"); t=sub(t,"p.status = 'Check'; }","p.status = 'schiebt'; }")
        t=sub(t,"amt > 0 ? 'Call ' + fmt(amt) : 'Check'","amt > 0 ? 'geht mit' : 'schiebt'"); t=sub(t,"p.status = 'Call ' + fmt(p.bet)","p.status = 'geht mit'"); t=sub(t,"'All-In ' : 'Erhöht auf '","'All-in ' : 'erhöht auf '")
        t=sub(t,"    if (pending.length === 0) break;","    if (pending.length === 0) break;\n    if (pending.length === 1 && pending[0].bet >= PK.currentBet && PK.players.filter(x => !x.folded && !x.allin && x.cards.length).length === 1) break; // alle anderen sind all-in")
        t=sub(t,"    if (score < 0.4 && toCall >= bb && r < 0.82) return { type: 'fold' };","    if (toCall > bb * 8 && score < 0.62 + Math.min(.12, toCall / 8000) && r < 0.93) return { type: 'fold' }; // große Einsätze nur mit starker Hand\n    if (score < 0.4 && toCall >= bb && r < 0.82) return { type: 'fold' };")
        t=sub(t,"  if (s < 0.2) return { type: 'fold' };","  if (s < 0.2) return { type: 'fold' };\n  if (toCall > PK.pot * .8 && toCall > bb * 5 && s < 0.46 && r < 0.85) return { type: 'fold' };")
        t=sub(t,"    state.balance = Math.max(0, Math.round((state.balance - amt) * 100) / 100);\n    updateHud(); save();","    takeMoney(amt);")
        t=sub(t,'  if (state.balance < PK.bb) {','  if (funds() < PK.bb) {'); t=sub(t,'    if (state.balance < 1) brokeCheck();','    brokeCheck();'); t=sub(t,'if (p.human) p.stack = state.balance;','if (p.human) p.stack = pkStack();')
        t=sub(t,"  if (p.human) {\n    takeMoney(amt);","  if (p.human && !PK.tour) {\n    takeMoney(amt);")
        t=sub(t,"  p.status = label + (p.allin ? ' (All-In)' : '') + ' ' + fmt(amt);","  p.status = label + (p.allin ? ' (All-in)' : '') + ' ' + pkF(amt);")
        t=sub(t,"'All-in ' : 'erhöht auf ') + fmt(p.bet)","'All-in ' : 'erhöht auf ') + pkF(p.bet)")
        t=sub(t,"  if (funds() < PK.bb) {","  if (PK.tour) { if (PK.tour.over) return; tourLevel(); } else if (funds() < PK.bb) {")
        t=sub(t,"  PK.dealer = (PK.dealer + 1) % PK.players.length;","  PK.dealer = pkNext(PK.dealer);")
        t=sub(t,"    if (p.human) p.stack = pkStack();\n    else if (p.stack < PK.bb * 8) p.stack = 2000;","    if (PK.tour) { if (p.out) { p.folded = true; p.status = 'ausgeschieden'; } } else if (p.human) p.stack = pkStack();\n    else if (p.stack < PK.bb * 8) p.stack = 2000;")
        t=sub(t,"  const sbIdx = (PK.dealer + 1) % n, bbIdx = (PK.dealer + 2) % n, firstIdx = (PK.dealer + 3) % n;","  const duel = pkLeft() === 2, sbIdx = duel ? PK.dealer : pkNext(PK.dealer), bbIdx = pkNext(sbIdx), firstIdx = pkNext(bbIdx);")
        t=sub(t,"  const n = PK.players.length;\n  const duel","  const duel"); t=sub(t,"  const firstPost = (PK.dealer + 1) % n;","  const firstPost = pkNext(PK.dealer);")
        t=sub(t,"      if (pkDead()) return;\n      pkDealHole(p);","      if (pkDead()) return; if (p.out) continue;\n      pkDealHole(p);")
        t=sub(t,"async function pkDealBoard(n) {\n","async function pkDealBoard(n) {\n  await pkRunout(); if (pkDead()) return; if (PK.open && n === 1) pkRiver(PK.community.length);\n  if (PK.open && n === 1) { await wait(900); if (pkDead()) return; }\n")
        t=sub(t,"    await wait(280);\n  }","    await wait(PK.open ? 700 : 280); if (pkDead()) return;\n  }\n  if (PK.open) { pkRender(); await wait(900); }")
        t=t.replace('PK.dealerBtn.position.set(ds[0], 0.86, ds[1])','PK.dealerBtn.position.set(ds[0], TOP + .015, ds[1])')
    return t
for f in ['10rl.js','11bj.js','12bac.js','13cr.js','14sl.js','15pk.js','16wh.js']: main.append(games(f))
main+= [rd('06hall.js'),rd('07nav.js'),st,rd('17st_tail.js'),rd('17z_gk.js'),rd('19regie.js'),rd('20karriere.js'),rd('18main.js')]
out='\n'.join(main)+'\n</script>\n</body>\n</html>\n'
js=out[out.rindex('<script>')+8:out.rindex('</script>')]; open(S+'../all.js','w').write(js)
# ---- Daten in Stücken vor das Programm legen; jedes geladene Stück schiebt den Ladebalken weiter
import os
D=S+'../data/'; tags=''; K=[]
for id,f in (('dPeo','people.b64'),('dSnd','sound.b64')):
    if os.path.exists(D+f):
        b=open(D+f).read(); n=262144*2; ch=[b[i:i+n] for i in range(0,len(b),n)]; K+=[(id,c) for c in ch]
for i,(id,c) in enumerate(K): tags+=f'<script type="text/plain" class="{id}">{c}</script><script>ldBar({.05+.5*(i+1)/len(K):.3f})</script>\n'
i=out.index('<script src="https://cdnjs'); out=out[:i]+tags+out[i:]
T=sys.argv[1] if len(sys.argv)>1 else H+'../index.html'; open(T,'w',encoding='utf8').write(out); print(round(len(out)/1048576,2),'MB, Programm',len(js)//1024,'KB')
