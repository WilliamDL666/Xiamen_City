// 仓库根目录启动本地游戏后执行 node tools/v2/check_anime.cjs。
// 与 check_rooms.cjs 共用本地的 Playwright、Three.js 和 Edge。使用一次性浏览器上下文。
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require(process.cwd()+'/raw/qa1212/node_modules/playwright-core');
const base='http://127.0.0.1:8765/v2/?notitle&noresume&noautores';
const output='raw/qa1212/skyshots';
fs.mkdirSync(output,{recursive:true});

(async()=>{
  const browser=await chromium.launch({channel:'msedge',args:['--mute-audio','--enable-gpu','--enable-unsafe-swiftshader']});
  try {
    const p=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
    const errors=[], artwork=new Set();
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{
      if(/THREE.WebGLProgram: Shader Error|GL_INVALID|晴空动画贴图缺失/i.test(m.text())) errors.push(m.text().slice(0,580));
    });
    p.on('response',r=>{
      if(r.url().includes('/textures/anime/')) {
        if(r.ok()) artwork.add(new URL(r.url()).pathname.split('/').pop());
        else errors.push(r.url());
      }
    });
    await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>route.fulfill({
      path:'raw/qa1212/node_modules/three/'+route.request().url().split('0.160.0/')[1],
      headers:{'Access-Control-Allow-Origin':'*'}
    }));
    await p.addInitScript(()=>{
      localStorage.setItem('xm.sfx','0');
      localStorage.setItem('xm.tut',JSON.stringify({done:true,tips:{garage:true,indoor:true}}));
    });
    const ready=()=>p.waitForFunction(()=>window.__v2?.ctx?.metroRide&&!__v2.ctx.deferLeft,null,{timeout:180000});
    await p.goto(base,{waitUntil:'domcontentloaded'});
    await ready();
    await p.waitForFunction(()=>__v2.ctx.scene.getObjectByName('绿地树丛')!=null);
    const stats=await p.evaluate(async()=>{
      const v=__v2,c=v.ctx;
      c.weather.set('sunny');v.setTod('day');
      v.view(-639,522,635,16,139);
      await v.city.loadAround(-639,522,780);
      const street=c.scene.children.filter(m=>m.userData.arcadeKit);
      return {buildings:street.reduce((sum,o)=>sum+o.count,0),bays:street.reduce((sum,o)=>sum+o.count*o.userData.arcadeKit.bays,0)};
    });
    await p.waitForFunction(()=>__v2.ctx.scene.getObjectByName('绿地树丛').count>0,null,{timeout:30000});
    await p.screenshot({path:output+'/bay.jpg',quality:94});
    assert(stats.buildings>0&&stats.bays>stats.buildings);
    assert.deepEqual([...artwork].sort(),['bougainvillea.webp','summer.webp','sunset.webp']);
    const result=await p.evaluate(async()=>{
      const v=__v2,c=v.ctx,gl=c.renderer.getContext();
      const nearby=()=>c.scene.children.filter(o=>o.name==='qilou_blossoms'&&o.visible).length;
      v.walk(-1795,-1468);
      await v.city.loadAround(-1795,-1468,412);
      v.setTod('dusk');v.step(.03,5);
      const seen={};
      for(const m of ['hd','pixel','toon','none','anime']){
        v.style(m);v.draw();
        seen[m]=nearby();
      }
      v.setTod('sand');v.step(.03,2);v.draw();seen.sand=nearby();
      v.setTod('dusk');v.step(.03,2);v.draw();
      return {seen,after:nearby(),error:gl.getError()};
    });
    for(const k of ['hd','pixel','toon','none','sand'])assert.equal(result.seen[k],0,k);
    assert(result.seen.anime>0&&result.after>0);assert.equal(result.error,0);
    await p.screenshot({path:output+'/street.jpg',quality:94});
    for(const kind of ['drizzle','storm','seafog','sunny']){
      await p.evaluate(k=>{const v=__v2;v.ctx.weather.set(k);v.step(.05,44);v.draw()},kind);
    }
    await p.evaluate(()=>{const v=__v2;v.setTod('night');v.step(.05,6);v.draw()});
    await p.screenshot({path:output+'/night.jpg',quality:94});
    // 全新加载原版时不请求动画画风的贴图。
    artwork.clear();
    await p.goto(base+'&style=hd',{waitUntil:'domcontentloaded'});await ready();
    assert.equal(artwork.size,0);
    assert.deepEqual(errors,[]);
    console.log('晴空动画回归通过',stats,result,output);
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
