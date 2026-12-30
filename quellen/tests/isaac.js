const {open}=require('./pw.js');(async()=>{const G=await open(__dirname+'/ea.html',960,600);
 await G.ev(async()=>{state.gfx='hoch';setGfx('hoch');state.muVol=0;state.balance=9000;state.look.fig='isaac';window.F2=()=>new Promise(r=>requestAnimationFrame(r));startGame();await F2();filmCut();openWard();await new Promise(r=>setTimeout(r,2500));WARD.tab='fig';wardDraw();for(let i=0;i<30;i++)await F2()});
 const c={x:120,y:60,width:320,height:300};await G.p.screenshot({path:'s/is-0.png',clip:c});
 await G.ev(async()=>{window._k=post.out.uniforms.k.value;Object.defineProperty(post.out.uniforms.k,'value',{get:()=>0,set(){} });for(let i=0;i<4;i++)await F2()});await G.p.screenshot({path:'s/is-1.png',clip:c});
 await G.ev(async()=>{Object.defineProperty(post.out.uniforms.kd,'value',{get:()=>0,set(){} });for(let i=0;i<4;i++)await F2()});await G.p.screenshot({path:'s/is-2.png',clip:c});
 console.log([...new Set(G.errs)].slice(0,3));await G.b.close()})().catch(e=>{console.log('ABBRUCH',e.message.slice(0,300));process.exit(1)});
