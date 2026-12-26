// 离线制作透明商品小样。在仓库根执行 node tools/v2/render_goods.cjs [商品编号...]。
// 依赖本地 raw/qa1212 已有的 three 和 playwright-core，无需下载网络素材。
const fs=require('node:fs'), path=require('node:path');
const raw=path.resolve('raw/qa1212/node_modules');
const {chromium}=require(raw+'/playwright-core');
const dest=path.resolve('assets/ui/goods');
(async()=>{
 const code=fs.readFileSync('v2/life_catalog.js','utf8');
 const {CATALOG,modelArt}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 const auto=JSON.parse(fs.readFileSync('v2/data/content/shop_items.json','utf8')).car.map(o=>({...o,dept:'car',pic:modelArt(o.id)}));
 const ids=process.argv.slice(2);
 const plated=[["dish_salmon","香煎三文鱼"],["dish_pizza","窑烤披萨"],["dish_roast","烤牛排"],["dish_seafood","海鲜冷盘"],["dish_sashimi","三文鱼刺身"],["dish_blackforest","黑森林蛋糕"],["dish_berry","莓果芝士塔"],["dish_orange","鲜榨柳橙汁"],["dish_tea","双层下午茶"],["dish_cake_set","咖啡蛋糕套餐"],["dish_hat","船长帽"],["dish_dumpling","手作点心"]].map(([id,n])=>({id,n,dept:'plated',pic:'../assets/ui/goods/'+id+'.webp'}));
 const catalog=CATALOG.concat(auto,plated,[{id:'mango_ice',dept:'deli',n:'芒果冰',pic:'../assets/ui/goods/mango_ice.webp'}]).filter(o=>(o.modelPic||o.pic).includes('/goods/')&&(!ids.length||ids.includes(o.id)));
 fs.mkdirSync(dest,{recursive:true});
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']});
 try{
  const p=await browser.newPage();
  p.on('pageerror',e=>console.error(e));
  await p.route('http://offline.local/**',route=>{
   const url=new URL(route.request().url()), parts={
    '/three':raw+'/three/build/three.module.js',
    '/models':path.resolve('v2/goods_models.js'),
    '/retail_food.js':path.resolve('v2/retail_food.js'),
    '/dining_dishes.js':path.resolve('v2/dining_dishes.js'),
    '/rounded':raw+'/three/examples/jsm/geometries/RoundedBoxGeometry.js',
    '/art':path.resolve('tools/v2/goods_stage.mjs')
   };
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh"><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three","three/addons/geometries/RoundedBoxGeometry.js":"/rounded"}}</script></html>'});
   const file=parts[url.pathname]; return file?route.fulfill({path:file,contentType:'text/javascript'}):route.abort()
  });
  await p.goto('http://offline.local/');
  await p.evaluate(async()=>{window.draw=(await import('/art')).draw});
  for(const [i,o] of catalog.entries()){
   const url=await p.evaluate(o=>window.draw(o),o);
   if(!url.startsWith('data:image/webp;base64,'))throw Error('WebP 编码失败 '+o.id);
   fs.writeFileSync(dest+'/'+o.id+'.webp',Buffer.from(url.split(',')[1],'base64'));
   if(!(i%20))console.log(i,o.n);
  }
  console.log('完成',catalog.length);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
