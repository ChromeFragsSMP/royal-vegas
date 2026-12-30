// Schaukasten: node cast.js datei bild B H "js-ausdruck"  -> stellt Figuren in eine leere Szene
const { chromium } = require('playwright'); const [, , file, out, W, H, code] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +W, height: +H } }); const er = [];
  p.on('pageerror', e => er.push('SEITE ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') er.push(m.text().slice(0, 400)); });
  await p.route('**/*', r => { const u = r.request().url(); if (u.includes('three')) return r.fulfill({ path: __dirname + '/three/package/build/three.min.js', contentType: 'text/javascript' }); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.abort(); });
  await p.exposeFunction('snap', async n => { await p.waitForTimeout(120); await p.screenshot({ path: out.replace('.png', '-' + n + '.png') }); }); const t0 = Date.now(); await p.goto('file://' + file); await p.waitForFunction('document.querySelector("#loading")===null', { timeout: 90000 }).catch(() => er.push('Ladebild bleibt stehen')); console.log('geladen nach', Date.now() - t0, 'ms');
  const r = await p.evaluate(async c => { try { return await (new Function('return (async()=>{' + c + '})()'))(); } catch (e) { return 'FEHLER ' + e.stack.slice(0, 500); } }, code); if (r !== undefined) console.log(typeof r === 'string' ? r : JSON.stringify(r));
  await p.waitForTimeout(400); await p.screenshot({ path: out }); console.log([...new Set(er)].slice(0, 8).join('\n')); await b.close();
})();
