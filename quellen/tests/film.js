// node film.js praefix W H "js, das die Fahrt auslöst" [anteile]: jede Einstellung der laufenden Fahrt als Bild
const {open}=require('./pw.js');const [,,out,W,H,code,parts='.3,.9',only]=process.argv;(async()=>{const G=await open(__dirname+'/'+(process.env.F||'ea.html'),+W,+H,{calm:false});
 await G.ev(async([c,g])=>{state.gfx=g;setGfx(g);state.muVol=0;window.F2=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await (new Function('return (async()=>{'+c+'})()'))();},[code,process.env.G||'mittel']);
 const n=await G.ev(()=>RG.cam?RG.cam.list.length:0);console.log('Einstellungen',n);const files=[];
 for(let i=0;i<n;i++){if(only&&!only.split(',').includes(String(i)))continue;for(const k of parts.split(',')){await G.ev(async([i,k])=>{const c=RG.cam;if(!c)return;if(c.i!==i){c.i=i;c.t=0;const s=c.list[i];if(s.on)s.on();}c.freeze=1;c.t=c.list[i].sec*k;const T=c.t;for(let q=0;q<2;q++){await F2();if(RG.cam)RG.cam.t=T;}},[i,+k]);const f=`s/${out}-${i}-${k.slice(1)}.png`;await G.snap(f);files.push(f);}}
 console.log(files.join(' '),'Fehler',[...new Set(G.errs)].slice(0,6));await G.b.close();})().catch(e=>{console.log('ABBRUCH',e.message.slice(0,300));process.exit(1)});
