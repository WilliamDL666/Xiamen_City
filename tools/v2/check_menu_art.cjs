// 仓库根目录 node tools/v2/check_menu_art.cjs [截图目录]
// 检查实际菜单引用，不允许用类别通用图兜底。汇总按菜单项计，重复使用图片另计。
const path=require('node:path'),fs=require('node:fs'),url=require('node:url'),assert=require('node:assert/strict');
const raw=path.resolve('raw/qa1212/node_modules');
globalThis.location={search:''};
require('node:module').registerHooks({resolve(specifier,c,next){
 if(specifier==='three'||specifier.startsWith('three/addons/')){
 const fn=specifier==='three'?'three/build/three.module.js':specifier.replace('three/addons/','three/examples/jsm/');
 return {shortCircuit:true,url:url.pathToFileURL(path.join(raw,fn)).href}
 }
 return next(specifier,c)
}});
const load=id=>import(url.pathToFileURL(path.resolve('v2/'+id+'.js')).href);
async function audit(){
 const {MENUS}=await load('mall_act'),{itemArt}=await load('item_art'),{menuUrl,MENU_IMG}=await load('food_props');
 const {nightOffers,nightMenu}=await load('market_carts');
 const {streetStores}=await load('zhongshan_shops');
 const {bars}=await load('kempinski_buffet');
 const {shipDishes,souvenirs}=await load('cruise_dining');
 const {iceCheckout}=await load('cart_table');
 for(const p of [0,15]){
  let coupons=1,charge=0,success=false;
  const game={countItem:()=>coupons,useItem:()=>--coupons};
  const issue=()=>iceCheckout(game,{p},o=>{if(success)charge+=o.p;return {ok:success}});
  const pay=issue();assert.equal(pay().ok,false);assert.equal(coupons,1);
  success=true;pay();pay();assert.equal(coupons,p===0?0:1);assert.equal(charge,p);
  if(p===0)assert.equal(issue()().ok,false);
 }
 console.log('冰淇淋券核销、现金单、拒付、重复点击均通过');
 const rows=[],summary={},bad=[];
 function add(section,n,id=n,src=itemArt(id,n)){
  if(!src||!fs.existsSync(path.resolve('v2',src)))bad.push([section,n,id,src]);
  rows.push({section,n,id,src});
  summary[section]=(summary[section]||0)+1;
 }
 const source=name=>fs.readFileSync('v2/'+name+'.js','utf8');
 for(const a of Object.values(MENUS))for(const o of a.items)if(o.kind==='food')add('SM·万象城',o.n,o.id||'');
 const recipes=source('mall_food')+'\n'+source('mall_food3');
 for(const [shop,[prefix,items]] of Object.entries(MENU_IMG)){
  for(const id of Object.keys(items)){
   const n=recipes.match(new RegExp("id: '"+id+"', n: '([^']+)'"))?.[1]||id;
   add('世茂·'+shop,n,id,menuUrl(shop,id));
  }
 }
 const more=source('mall_more');
 const ice=more.match(/const FL = (\[\['芒果'.*?\]\]);/)[1];
 for(const [,n,id] of ice.matchAll(/\['([^']+)', \d+, '(\w+)'\]/g))add('世茂·茶饮和便利店',n,'mall_icecream_'+id);
 for(const key of ['TEA','FR']){
  const raw=more.split('const '+key+' = ')[1].split(';')[0];
  for(const [,n,id] of raw.matchAll(/\['([^']+)', \d+, \d+, '[^']+', '(\w+)'\]/g))add('世茂·茶饮和便利店',n,id);
 }
 add('世茂·茶饮和便利店','美式咖啡');add('世茂·茶饮和便利店','关东煮一杯');add('世茂·茶饮和便利店','包子','bun');
 for(const [n,id] of nightOffers)add('曾厝垵夜市',n,'zeng_'+id);
 for(const [j,a] of streetStores.entries())for(const n of a.slice(1,4))add([7,8].includes(j)?'中山路·文创':'中山路·餐饮',n);
 for(const a of bars)for(const [n] of a[7])add('凯宾斯基·自助',n);
 for(const n of ['拿铁咖啡','莓果芝士塔','双层下午茶','咖啡蛋糕套餐'])add('凯宾斯基·点单',n);
 for(const [n,id] of shipDishes)add('鼓浪屿号·餐饮',n,'cruise_'+id);
 add('鼓浪屿号·餐饮','椰子水','cruise_drink');
 for(const [n] of souvenirs)add('鼓浪屿号·文创',n);
 for(const [,n] of source('park_fair').split('const diners=')[1].split('export function')[0].matchAll(/\['([^']+)',\d+,\d+\]/g))add('方特',n);
 for(const [,id,n] of source('xmu_rooms').split('const MENU = ')[1].split(';')[0].matchAll(/id: '([^']+)', n: '([^']+)'/g))add('厦大和一中食堂',n,id);
 for(const n of ['冰椰青','椰香拿铁','海盐可颂','鲜果挞'])add('椰风寨',n);
 for(const n of ['沙茶面','花生汤','手冲咖啡','奶茶','厦门馅饼','凤梨酥','闽南茶礼'])add('高崎机场',n);
 console.log(summary,rows.length,new Set(rows.map(r=>r.src)).size);
 assert.deepEqual(bad,[],'缺图 '+JSON.stringify(bad));
 assert.equal(summary['曾厝垵夜市'],14);
 assert.equal(summary['凯宾斯基·自助'],16);
 assert.equal(summary['方特'],15);
 assert.equal(summary['厦大和一中食堂'],4);
 assert.equal(summary['世茂·茶饮和便利店'],16);
 assert.equal(summary['中山路·餐饮'],30);
 // 正常、余额不足、入包失败和重复激活。
 for(const [food,id,price] of nightOffers){
  for(const mode of ['ok','poor','fail','infinite']){
   let paid=0,pack=0,gain=0,actions;
   const ctx={
    game:{consume(){throw Error('打包应延迟恢复')} ,advance:m=>gain+=m},
    atlas:{menu:(t,d,a)=>{actions=a}},
    wallet:{infinite:mode==='infinite',add:n=>paid-=n,spend:n=>{if(mode==='poor')return false;paid+=mode==='infinite'?0:n;return true}},
    living:{pack:o=>{assert.equal(o.name,food);assert.equal(o.price,price);assert.equal(o.pic,itemArt('zeng_'+id,food));assert.ok(o.stamina>0);pack++;return {ok:mode!=='fail'}}}
   };
   nightMenu(ctx,{food,id,price});
   const buy=actions.find(([n])=>n.includes('打包带走'))[1];buy();buy();
   assert.equal(paid,mode==='ok'?price:0);assert.equal(pack,mode==='poor'?0:1);assert.equal(gain,mode==='ok'||mode==='infinite'?5:0);
  }
 }
 console.log('夜市 14 × 4 结算均通过');
 return rows;
}
const {chromium}=require(raw+'/playwright-core');
const out=process.argv[2];
if(out)fs.mkdirSync(out,{recursive:true});
(async()=>{
 const rows=await audit();
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 const errors=[];
 try{
  const p=await browser.newPage({viewport:{width:864,height:764}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await p.route('**/*',route=>{
   const url=new URL(route.request().url()),parts={
    '/three':raw+'/three/build/three.module.js',
    '/jsm/geometries/RoundedBoxGeometry.js':raw+'/three/examples/jsm/geometries/RoundedBoxGeometry.js',
    '/jsm/utils/BufferGeometryUtils.js':raw+'/three/examples/jsm/utils/BufferGeometryUtils.js'
   };
   if(url.pathname==='/v2/proof')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="zh"><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three","three/addons/":"/jsm/"}}</script><body style="background:#d8eae4;"></body></html>'});
   if(parts[url.pathname])return route.fulfill({path:parts[url.pathname],contentType:'text/javascript'});
   if(url.origin!=='http://goods.local'||!/^\/(?:assets\/ui\/[\w./-]+\.(?:webp|png|jpg)|v2\/[\w-]+\.js)$/.test(url.pathname))return route.abort();
   const file=path.resolve('.'+url.pathname);
   return fs.existsSync(file)?route.fulfill({path:file}):route.abort()
  });
  await p.goto('http://goods.local/v2/proof');

  const stats=await p.evaluate(async rows=>{
   const {bindCityMenu}=await import('./food_dialog.js');
   const {makeShipDining}=await import('./cruise_dining.js');
   const {nightOffers,nightMenu}=await import('./market_carts.js');
   const {buffetService,bars}=await import('./kempinski_buffet.js');
   const check=(v,msg)=>{if(!v)throw Error(msg)};
   const pool=[...new Set(rows.map(r=>r.src))];
   while(pool.length)await Promise.all(pool.splice(0,16).map(async src=>{
    const img=new Image();img.src=src;
    try{await img.decode()}catch{throw Error('解码失败 '+src)}
    check(img.naturalWidth>=64,src+' 尺寸过小');
   }));
   const dialog=document.createElement('dialog');
   dialog.style='width:min(362px,85vw);box-sizing:border-box;border-radius:22px;border:2px solid #f3cd98;padding:19px;color:#363545;background:#fffaf1;box-shadow:0 15px 64px #11274266;font:600 15px/1.55 system-ui;max-height:78dvh;overflow:auto';
   document.body.append(dialog);
   const close=()=>{if(dialog.open)dialog.close();};
   const menu=bindCityMenu(dialog,close),orders=[],tk={},R={tk};
   let minute=0,success=false,onboard=true;
   const noop=()=>{},use=o=>{if(success)orders.push(o);return {ok:success}};
   const ctx={atlas:{menu,panel:dialog,state:{},save:(key,v)=>ctx.atlas.state[key]=v},game:{clock:()=>minute,advance:d=>minute+=d},living:{pack:noop}};
   const ship=makeShipDining({ctx,R,onDeck:()=>onboard,canDrink:()=>true,use,save:noop,stTxt:noop,no:noop,beep:noop,toast:noop});
   const click=i=>dialog.querySelectorAll('button')[i].click();
   const images=n=>check(dialog.open&&dialog.querySelectorAll('img').length===n,'菜品图数量异常 '+dialog.textContent);
   ship.buffet();images(4);click(1);images(3);click(0);
   check(!tk.buffet&&!orders.length,'消费失败仍核销');
   success=true;ship.buffet();click(1);click(0);
   check(tk.buffet&&orders.length===1&&orders[0].d==='沙茶面、海鲜粥','餐券核销');
   ship.buffet();click(2);check(orders[1].p===30&&orders[1].n==='炸五香','付费加菜');
   ship.bar();images(1);click(0);ship.bar();click(0);
   check(tk.drink&&orders[2].p===0&&orders[3].p===35,'饮品券核销');
   ship.shop();images(3);click(1);check(orders[4].n==='船长帽','船长帽');
   ship.buffet();onboard=false;check(!dialog.keepOpen(),'下船后菜单未失效');click(2);
   check(orders.length===5,'下船仍然消费');onboard=true;
   const hotel=buffetService(ctx,{},menu,()=>true,noop);
   const showBar=i=>hotel.local(bars[i][0],bars[i][1],noop).f();
   showBar(0);images(1);click(0);images(2);click(1);images(1);click(0);images(1);click(0);
   check(ctx.atlas.state.kempTray[0][0]==='手打鱼丸汤','排号取餐');
   showBar(7);images(3);click(2);check(!ctx.atlas.state.kempTray.length,'放回');
   for(let i=0;i<8;i++){showBar(i);images(2);close()}
   window.menuSample=id=>{
    if(id==='ship'){R.tk={};ship.buffet();}
    else if(id==='dessert')showBar(5);
    else if(id==='night'){const [food,code,price]=nightOffers[10];nightMenu(ctx,{food,id:code,price});}
   };
   return '餐厅全部图片可解码，邮轮选餐、餐券、拒付、离船及酒店排号取餐通过';
  },rows);
  console.log(stats);
  for(const id of ['ship','dessert','night']){
   await p.evaluate(id=>window.menuSample(id),id);
   await p.waitForTimeout(100);
   if(out)await p.screenshot({path:path.join(out,id+'.png')});
   await p.keyboard.press('Escape');
  }
  await p.evaluate(async()=>{
    const T=await import('three'),{dine}=await import('./dining.js'),{nightOffers,nightMenu}=await import('./market_carts.js');
    const {cartOrder}=await import('./cart_table.js');
    const app=document.createElement('div');app.id='app';document.body.append(app);
    const renderer=new T.WebGLRenderer({antialias:true});renderer.setSize(innerWidth,innerHeight);app.append(renderer.domElement);
    document.body.style.margin='0';
    const ctx={THREE:T},nightDishes=nightOffers.map(([n,id,p])=>({n,id:'zeng_'+id,p,st:10}));
    const ice=[['芒果','mango'],['抹茶','matcha'],['海盐椰子','coco'],['花生','peanut']].map(([n,id])=>({n:n+'冰淇淋',p:0,st:10,id:'mall_icecream_'+id}));
    const all=nightDishes.concat(ice),check=(v,msg)=>{if(!v)throw Error(msg)};
    let paid=0;
    const root=()=>document.getElementById('xmDinner').shadowRoot;
    function open(it){
      paid=0;
      check(!!cartOrder(it),'菜品未注册 '+it.n);
      const pay=()=>{paid++;return {ok:true,gain:it.st}};
      if(it.id.startsWith('zeng_')){
       const [food,id,price]=nightOffers.find(r=>'zeng_'+r[1]===it.id);
       ctx.game={consume:pay};ctx.atlas={menu:(title,desc,actions)=>actions[0][1]()};
       nightMenu(ctx,{food,id,price});
      }else dine(ctx,{name:'世茂 · 冰淇淋车'},'cart',it,pay);
      check(ctx.dining?.type==='cart',it.n+' 未打开制作');
    }
    function step(){
      root().querySelector('.act button').click();
      for(let j=0;j<11;j++)ctx.cutscene(.1);
    }
    for(const it of all){
      open(it);
      for(let j=0;j<6;j++){step();check(paid===(j===5?1:0),it.n+' 结算步骤异常 '+j)}
      root().querySelector('.cartSkip').click();check(paid===1,'重复扣款');
      ctx.dining.close();check(!ctx.cutscene&&!ctx.dining,'离席失败');
    }
    for(const it of [all[0],ice[0]]){
       open(it);step();ctx.dining.close();check(!paid,'取消时核销');
       open(it);root().querySelector('.cartSkip').click();check(paid===1,'跳过未结算');ctx.dining.close();
    }
    window.drawCart=(id,index,partial=0)=>{
      ctx.dining?.close();
      open(all.find(o=>o.id===id));
      for(let i=0;i<index;i++)step();
      if(partial){root().querySelector('.act button').click();for(let j=0;j<partial;j++)ctx.cutscene(.1)}
      ctx.cutscene.diningView(renderer);
    };
    window.closeCart=()=>{ctx.dining.close();renderer.dispose();renderer.forceContextLoss()};
  });
  console.log('夜市和世茂冰淇淋共 18 项制作、逐口结算、离席、跳过通过');
  for(const [id,idx,q] of [['zeng_noodle',2,5],['zeng_oyster',3],['mall_icecream_matcha',3],['zeng_skewer',1],['zeng_tea',3],['zeng_roll',3],['zeng_juice',3]]){
    await p.evaluate(args=>window.drawCart(...args),[id,idx,q]);
    await p.waitForTimeout(75);
    if(out)await p.screenshot({path:path.join(out,id+'.png')});
  }
  await p.evaluate(()=>window.closeCart());
  if(out)fs.writeFileSync(path.join(out,'menu_coverage.json'),JSON.stringify(rows,null,2)+'\n');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
