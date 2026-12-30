// node shot.js file outprefix w h scenes...
const {chromium}=require('playwright');const fs=require('fs');
const [,,file,out,W,H,...scenes]=process.argv;
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p=await b.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:1,hasTouch:+W<700});
 const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message+' '+(e.stack||'').split('\n')[1]));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver/.test(m.text()))errs.push(m.text().slice(0,300))});
 await p.route('**/*',r=>{const u=r.request().url();
  if(u.startsWith('file:'))return r.continue();
  const m=u.match(/three(?:\.js\/r128|@0\.128\.0)\/(.*)$/);
  if(m){let f=m[1];if(f==='three.min.js')f='build/three.min.js';const fp=__dirname+'/three/package/'+f;if(fs.existsSync(fp))return r.fulfill({path:fp,contentType:'text/javascript'});}
  if(/fonts\.g/.test(u))return r.continue();
  return r.abort();});
 await p.goto('file://'+file);await p.waitForFunction(()=>typeof mode!=='undefined'&&typeof animate!=='undefined'&&!document.querySelector('#loading'),null,{timeout:60000});
 const snap=n=>p.screenshot({path:out+'-'+n+'.png',timeout:120000});
 await p.waitForTimeout(3500);
 if(scenes.includes('start'))await snap('start');
 await p.evaluate(()=>{state.gfx='hoch';setGfx('hoch');document.querySelector('#startBtn').click();});await p.waitForTimeout(3000);
 if(scenes.includes('lobby'))await snap('lobby');
 for(const s of scenes){ if(['start','lobby'].includes(s))continue;
  const t=Date.now();
  if(s==='street'){await p.evaluate(()=>goStreet());}
  else await p.evaluate(x=>enterGame(x),s);
  await p.waitForTimeout(5000);await snap(s);
 }
 const fps=await p.evaluate(()=>new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t>3000?r(n/3):requestAnimationFrame(f)})()}));
 console.log('fps',fps.toFixed(1),'calls',await p.evaluate(()=>renderer.info.render.calls),'errs',[...new Set(errs)]);
 await b.close();
})();
