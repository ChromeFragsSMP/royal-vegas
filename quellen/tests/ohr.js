// node ohr.js spiel runden : echte Runden mit Regie, Protokoll aller Stimmen, Klänge und Kamerafahrten
const {open}=require('./pw.js');const [,,g,N='2',W='420',H='300']=process.argv;(async()=>{const G=await open(__dirname+'/ea.html',+W,+H);
 const r=await G.ev(async([g,N])=>{state.gfx='niedrig';setGfx('niedrig');gfx.dprK=.35;sizeTargets();renderer.shadowMap.enabled=false;state.muVol=0;state.balance=5000;addXp=()=>{};taskEvent=()=>{};chapCheck=()=>{};
  const LOG=[],t0=performance.now(),T=()=>((performance.now()-t0)/1000).toFixed(1),p0=play;play=function(n,o){if(!n.startsWith('v_'))LOG.push(T()+' ♪'+n+(o&&o.at?'+'+o.at.toFixed(1):''));return p0(n,o)};const s0=speak;speak=function(j){LOG.push(T()+' „'+j.name+': '+j.text+'“');return s0(j)};const f0=film;film=function(l,o){LOG.push(T()+' [Kamera '+l.map(s=>s.sec.toFixed(1)).join('+')+']');return f0(l,o)};
  let fr=0;const ft=performance.now();const c0=filmCut;filmCut=function(h){if(RG.cam)LOG.push(T()+' [Schnitt]');return c0(h)};
  const F2=()=>new Promise(r=>requestAnimationFrame(()=>{fr++;r()})),until=async(f,ms=40000)=>{const t=performance.now();while(!f()&&performance.now()-t<ms)await F2();return f()},btn=t=>{const b=[...document.querySelectorAll('#dBtns .btn')].find(b=>b.textContent.startsWith(t));if(!b||b.disabled)return false;b.click();return true};
  startGame();await until(()=>!RG.cam,1500);filmCut();quiet();enterGame(g);await until(()=>mode==='game'&&!RG.cam&&!camAnim,9000);await until(()=>!VO.cur&&!VO.q.length,9000);
  for(let i=0;i<+N;i++){LOG.push('--- Runde '+(i+1));
   if(g==='roulette'){RT.bets=[];rtRandomInt=n=>n===37?17:Math.floor(Math.random()*n);for(const k of ['red','straight:17'])if(k!=='red'||!i){takeMoney(25);RT.bets.push({key:k,chip:25})}rtRender();btn('Drehen');await until(()=>RT.spinning,2000);await until(()=>!RT.spinning)}
   else if(g==='blackjack'){btn('Geben');for(let k=0;k<12;k++){await until(()=>BJ.phase==='idle'||!!BJ.resolve);if(BJ.phase==='idle')break;bjValue(BJ.activeSeat.cards)<16?btn('Ziehen'):btn('Halten')}}
   else if(g==='baccarat'){BAC.bets.banker=BAC.bets.banker||0;takeMoney(25);BAC.bets.banker+=25;bacRender();btn('Geben');await until(()=>BAC.busy,2000);await until(()=>!BAC.busy)}
   else if(g==='craps'){if(!CR.passBet)crPlace('passBet');btn('Würfeln');await until(()=>CR.busy,2000);await until(()=>!CR.busy)}
   else if(g==='poker'){btn('Karten')||btn('Nächste');for(let k=0;k<24;k++){await until(()=>!!PK.resolve||!PK.busy);if(!PK.busy)break;(i===0&&btn('All-in'))||btn('Mitgehen')||btn('Schieben');await F2()}}
   else if(g==='slots'){slPick=()=>['7','gem','cherry'][i];btn('Ziehen');await until(()=>SL.busy,2000);await until(()=>!SL.busy)}
   else if(g==='wheel'){btn('Gratis')||btn('Drehen');await until(()=>WB.spinning,2000);await until(()=>!WB.spinning)}
   await until(()=>!VO.cur&&!VO.q.length&&!RG.cam,14000);}
  return [LOG,(fr/((performance.now()-ft)/1000)).toFixed(1)+' B/s']},[g,N]);
 console.log('=== '+g+' '+r[1]+'\n'+r[0].join('\n'));console.log('Fehler',[...new Set(G.errs)].slice(0,5));await G.b.close();})().catch(e=>{console.log('ABBRUCH',g,e.message.slice(0,300));process.exit(1)});
