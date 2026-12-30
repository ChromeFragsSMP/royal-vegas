const {open}=require('./pw.js');(async()=>{const t0=Date.now(),G=await open(__dirname+'/ea.html',480,270);console.log('geladen',Date.now()-t0,'ms');
 const R=await G.ev(async()=>{setGfx('niedrig');const ac=audioCtx();await new Promise(r=>setTimeout(r,300));const out={state:ac.state,rate:ac.sampleRate,snd:!!SND},bad=[],dur={};const N=Object.keys(SND.H.T);let i=0;const t=performance.now();
  await Promise.all([...Array(6)].map(async()=>{while(i<N.length){const k=N[i++],c=await decode(k);if(!c||c.dur<.03)bad.push(k);else if(/^m_(abend|samt|rot|regen)$|^(rollen|walzen|raunen|regen_|sirene|klick|chip1|v_rt_n7)$/.test(k))dur[k]=[+c.b.duration.toFixed(2),+c.off.toFixed(3),SND.H.L[k]||SND.H.M[k.slice(2)]||0];}}));
  return {...out,n:N.length,bad,dur,ms:Math.round(performance.now()-t)};});
 console.log(JSON.stringify(R),'Fehler',[...new Set(G.errs)]);await G.b.close();})().catch(e=>{console.log('ABBRUCH',e.message);process.exit(1)});
