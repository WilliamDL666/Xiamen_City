// 只在隔离的 qa 主机与全新 Edge 会话运行。示例：node tools/v2/check_market.cjs raw/stores995
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(path.resolve('raw/qa1212/node_modules/playwright-core'));
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--mute-audio','--use-angle=d3d11','--disable-renderer-backgrounding']});
 try{
  const p=await browser.newPage({viewport:{width:1200,height:800}});
  const errors=[];
  p.on('pageerror',err=>{errors.push(err.message);console.error(err.stack?.slice(0,420))});
  await p.addInitScript(()=>{
   localStorage.setItem('xm.tut',JSON.stringify({done:true,tips:{garage:true,indoor:true}}));
   localStorage.setItem('xm.citySound','0');
   localStorage.setItem('xm.avatar',JSON.stringify({av:1,top:'tee',bottom:'pants',hairStyle:'bob',hairColor:'#422c27',face:'oval',topColor:'#f05d31',bottomColor:'#23456b',bag:'backpack',bagColor:'#ffc857',w:1,k:1}));
  });
  await p.route("https://cdn.jsdelivr.net/npm/three@0.160.0/**",route=>route.fulfill({path:'raw/qa1212/node_modules/three/'+route.request().url().split('0.160.0/')[1],headers:{'Access-Control-Allow-Origin':'*'}}));
  await p.goto('http://qa995.localhost:8765/v2/?living=1&notitle&nowarm&noresume&noautores',{waitUntil:'domcontentloaded',timeout:100000});
  await p.waitForFunction(()=>window.__v2?.ctx?.hypermarket&&window.__v2?.ctx?.living&&window.__v2?.ctx?.avatar,null,{timeout:90000});
  const shot=async n=>{if(out){await p.waitForTimeout(250);await p.screenshot({path:path.join(out,n+'.jpg'),quality:87})}};
  const click=action=>p.locator('#mkt [data-do="'+action+'"]').first().click({timeout:5500});
  const state=()=>p.evaluate(()=>{const A=__v2.ctx.living;return [A.stock('jidan'),A.stock('tissue'),A.S.orders.length]});
  await p.evaluate(()=>{const v=__v2;v.ride.G.min=720;v.walk(-144.4,-3625.3,60,0);v.step(.03,4)});
  for(const id of ['mixc','sm','wuyuan','lianban','huli']){
   const entered=await p.evaluate(id=>{const M=__v2.ctx.hypermarket;M.enter(id);M.go('snack');return M.active.id},id);
   assert.equal(entered,id);
   await p.waitForTimeout(220);
   if(id==='huli')await shot('shelf');
  }
  console.log('五店进场与货架通过');
  const open=()=>p.evaluate(()=>{
   const M=__v2.ctx.hypermarket;M.go();M.panel.show(M.active,'checkout');
   const click=(act,id)=>document.querySelector('#mkt [data-do="'+act+'"][data-id="'+id+'"]').click();
   click('pick','dairy');click('add','jidan');click('add','jidan');
   click('pick','daily');click('add','tissue');
  });
  const initial=await state();
  await open();await click('scanner');await click('read');await shot('scan');
  assert.deepEqual(await state(),initial);
  await click('edit');await click('send');
  await p.locator('#mkt [data-field="destId"]').selectOption('locker_huli');
  await p.locator('#mkt [data-field="delay"]').selectOption('60');
  assert.equal(await p.locator('#mkt [data-eta]').count(),2);
  assert.ok((await p.locator('#mkt [data-eta]').allTextContents()).every(t=>t.includes('到达')));
  await shot('delivery');
  assert.deepEqual(await state(),initial);
  await click('dispatch');
  const groups=await p.evaluate(()=>__v2.ctx.living.S.orders.map(o=>[o.type,o.dest.id,o.due-o.at,o.mode]));
  assert.deepEqual(groups.sort(),[['冷链','locker_huli',90,'locker'],['常温','locker_huli',105,'locker']].sort());
  await click('close');await open();
  await p.setViewportSize({width:390,height:760});
  await shot('narrow');await click('scanner');await click('read');await click('read');await click('read');
  await shot('scanned');await click('pay');
  const done=await state();
  assert.deepEqual(done,[initial[0]+12,initial[1]+3,initial[2]+2]);
  await click('close');
  console.log('扫码撤回、分包、改约、签收前无入库、窄屏、扫码自提均通过',groups,done);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
