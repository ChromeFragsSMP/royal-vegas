// gemeinsamer Browserstart für alle Prüfungen
const {chromium}=require('playwright');const fs=require('fs');
exports.open=async(file,W,H,o={})=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:o.dpr||1,hasTouch:W<700,reducedMotion:o.calm?'reduce':'no-preference'}); const p=await c.newPage();
 const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').split('\n').slice(1,3).join(' ')));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver|ERR_FAILED/.test(m.text()))errs.push(m.text().slice(0,400))});
 await p.route('**/*',r=>{const u=r.request().url(); if(u.startsWith('file:'))return r.continue(); const m=u.match(/three(?:\.js\/r128|@0\.128\.0)\/(.*)$/); if(m){let f=m[1];if(f==='three.min.js')f='build/three.min.js';const fp=__dirname+'/three/package/'+f;if(fs.existsSync(fp))return r.fulfill({path:fp,contentType:'text/javascript'});} if(/fonts\.g/.test(u))return r.continue(); return r.abort();});
 if(o.save)await p.addInitScript(s=>{localStorage.setItem('royal_vegas_3d_v1',s)},JSON.stringify(o.save));
 await p.goto('file://'+file);const ok=await p.waitForFunction(()=>{const l=document.querySelector('#loading');return !l?1:/Kein 3D/.test(l.textContent)?2:0},null,{timeout:45000}).then(h=>h.jsonValue()).catch(()=>3);if(ok!==1){console.log('START MISSLUNGEN',ok,errs.slice(0,5));await b.close();process.exit(1);}
 return {b,p,errs,snap:n=>p.screenshot({path:n,timeout:60000}),ev:(f,a)=>p.evaluate(f,a)};
};
