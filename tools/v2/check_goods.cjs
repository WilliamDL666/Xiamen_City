// 独立 QA，不加载游戏入口、不读取或改写任何玩家存档。node tools/v2/check_goods.cjs [截图目录]
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const raw=path.resolve('raw/qa1212/node_modules');
const {chromium}=require(raw+'/playwright-core');
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:864,height:764}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.route('**/*',route=>{
   const url=new URL(route.request().url()),parts={
    '/three':raw+'/three/build/three.module.js',
    '/jsm/geometries/RoundedBoxGeometry.js':raw+'/three/examples/jsm/geometries/RoundedBoxGeometry.js'
   };
   if(url.pathname==='/v2/proof')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh"><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three","three/addons/":"/jsm/"}}</script><body style="background:#d8eae4;"></body></html>'});
   if(parts[url.pathname])return route.fulfill({path:parts[url.pathname],contentType:'text/javascript'});
   if(url.origin!=='http://goods.local'||!/^\/(?:assets\/ui\/[\w./-]+\.(?:webp|png|jpg)|v2\/[\w-]+\.js)$/.test(url.pathname))return route.abort();
   const file=path.resolve('.'+url.pathname);
   return fs.existsSync(file)?route.fulfill({path:file}):route.abort()
  });
  await p.goto('http://goods.local/v2/proof');
  const auto=JSON.parse(fs.readFileSync('v2/data/content/shop_items.json','utf8')).car.map(o=>({...o,kind:'car',dept:'car'}));
  console.log(await p.evaluate(async auto=>{
   const {CATALOG,BY_ID,DEPARTMENTS,productArt}=await import('./life_catalog.js');
   const {itemArt}=await import('./item_art.js');
   const {productModel}=await import('./goods_models.js');
   const T=await import('three');
   const v=await import('./living_viewer.js');
   const all=[...CATALOG,...auto],unique=new Set(),webp=new Set();
   if(CATALOG.length<300||CATALOG.length>500||DEPARTMENTS.length!==20||BY_ID.size!==CATALOG.length)throw Error('商品数量或分区异常');
   for(const o of all){
    if(!v.canView(o.id)||!productArt(o.id)||o.p<1||unique.has(o.id)||(!o.slot&&(!o.d||!o.unit||!DEPARTMENTS.some(d=>d.id===o.dept))))throw Error('商品字段 '+o.id);
    unique.add(o.id);webp.add(productArt(o.id));
    const {model}=productModel(o),size=new T.Box3().setFromObject(model,true).getSize(new T.Vector3());
    if(!Number.isFinite(size.length())||Math.min(...size.toArray())<.001||!model.children.length)throw Error('模型异常 '+o.id);
    model.children.forEach(m=>{m.geometry.dispose();m.material.map?.dispose();m.material.dispose()});
   }
   const names='noodle oyster skewer ice fruit peanut tea soup roll sea juice duck jelly pancake'.split(' ').map(id=>itemArt('zeng_'+id));
   if(names.includes('')||new Set(names).size!==14)throw Error('夜市图集');
   names.forEach(src=>webp.add(src));
   const pool=[...webp];
   while(pool.length)await Promise.all(pool.splice(0,18).map(async url=>{
     let img=new Image();img.src=url;try{await img.decode()}catch{throw Error('图片无法解码 '+url)}
     if(!img.naturalWidth)throw Error('图片尺寸无效 '+url);
   }));
   const ctx={life:{items:()=>Object.fromEntries(auto.map(o=>[o.id,o]))}};
   window.preview=id=>v.openViewer(ctx,id);
   return {catalog:CATALOG.length,departments:DEPARTMENTS.length,models:unique.size,art:webp.size,carts:names.length}
  },auto));
  const shot=async name=>{await p.waitForTimeout(200);if(out)await p.screenshot({path:path.join(out,name+'.png')})};
  for(const id of ['airfryer','meal_fish','seat_bucket','broccoli','umbrella_fold','sushi','jidan']){
   assert.equal(await p.evaluate(id=>window.preview(id),id),true);
   const stage=p.locator('#xm-goods-viewer canvas');
   await stage.waitFor();await shot(id);
   const b=await stage.boundingBox();
   await p.mouse.move(b.x+60,b.y+25);await p.mouse.down();await p.mouse.move(b.x+210,b.y+56,{steps:4});await p.mouse.up();await p.mouse.wheel(0,-120);
   await p.getByText('复位',{exact:true}).click();
   if(id==='airfryer')await p.locator('#xm-goods-viewer .close').click();else await p.keyboard.press('Escape');
   assert.equal(await p.locator('#xm-goods-viewer').count(),0);
  }
  assert.equal(await p.evaluate(()=>window.preview('not-an-item')),false);
  assert.deepEqual(errors,[]);console.log('商品预览、旋转、缩放与关闭通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
