// node --test tools/fair1012.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import * as loader from 'node:module';
const threeURL=new URL('../assets/vendor/three-0.160.0/build/three.module.js',import.meta.url);
const canRun=existsSync(threeURL)&&!!loader.registerHooks;
if(canRun)loader.registerHooks({resolve(specifier,context,nextResolve){
  if(specifier==='three')return {shortCircuit:true,url:threeURL.href};
  if(specifier.startsWith('three/addons/'))return {shortCircuit:true,url:new URL('../examples/jsm/'+specifier.slice('three/addons/'.length),threeURL).href};
  return nextResolve(specifier,context);
}});
const opts={skip:!canRun?'需要游戏自带的 three 和 Node 22.15+':false};
import {balloonPose,ponyPose,nearPony,procession} from '../v2/wonder_motion.js';
import {chair,nearestSeat,around,seatAt} from '../v2/meal_seats.js';
import {mallSeats} from '../v2/mall_tables.js';
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);

test('五个码头 · 返航准确回到吊篮原点，越过亭子后才水平漂移',()=>{
  for(let n=0;n<5;n++){
    const start={n,x:21,z:184,y:.257,yaw:Math.PI};
    for(const t of [0,2,18,187,4265]){
      const high=balloonPose(start,1,t,19.9),low=balloonPose(start,1,t,-5.6);
      near(high.y-low.y,25.5);
      const out=balloonPose(start,.37,t);
      near(out.x,start.x);near(out.z,start.z);
      for(const h of [0,19.9,-5.6]){
        const end=balloonPose(start,0,t,h);
        for(const k of ['x','z','y','yaw'])near(end[k],start[k]);
        near(end.pitch,0);near(end.roll,0);
      }
    }
  }
});

test('中山食坊 · 三个窗口和六张餐桌共用真实菜单，22 个空位避开已有食客',opts,async()=>{
  const {buildAnnex,serviceLunch}=await import('../v2/zs_annex.js');
  const {itemArt}=await import('../v2/item_art.js');
  const {dishKind}=await import('../v2/table_meals.js');
  const actions=[],orders=[],guests=[];
  const s={X:-100,Y:1270,Z:137};
  const I=new Proxy({s,act:(x,z,title,f)=>actions.push({x,z,title,f}),
    person:(x,z,v,a,sit)=>{if(sit&&x>4)guests.push([x,z])}
  },{get:(t,k)=>t[k]??(()=>{})});
  const ctx={tablePlay:{menu:(...args)=>orders.push(args)},__P:{x:s.X+6.8,z:s.Z-4.65}};
  const layout=buildAnnex(ctx,I,'service');
  const windows=layout.points.filter(p=>p.id==='food');
  assert.equal(windows.length,3);
  for(const [i,a] of windows.entries()){
    a.take();
    const [name,items,opt]=orders.at(-1);
    assert.equal(name,'中山食坊');assert.equal(opt.aim,i);assert.ok(opt.seat);
    const it=items[i];
    assert.deepEqual([it.n,it.p,it.st],serviceLunch[i]);
    const path=itemArt(it.id,it.n);
    assert.ok(path&&existsSync(new URL(path,import.meta.url)),it.n);
    assert.equal(dishKind(it.n),['rice','congee','noodle'][i])
  }
  assert.equal(guests.length,2);
  assert.equal(actions.length,22);
  const used=new Set();
  for(const {x,z,f} of actions){
    assert.equal(guests.some(([u,v])=>Math.hypot(x-u,z-v)<.1),false);
    f();
    const seat=orders.at(-1)[2].seat;
    near(seat.x,x+s.X);near(seat.z,z+s.Z);
    near(seat.y+seat.top,s.Y+.827);
    assert.ok([.31,4.53,8.22].some(u=>Math.abs(z+Math.cos(seat.a)*seat.reach-u)<.269));
    used.add(x+','+z)
  }
  assert.equal(used.size,22)
});

test('对准成品 · 换朝向后仍能指到对应菜，身体后方和太远的样品不响应',opts,async()=>{
  const T=await import('three'),{dishTargets,aimedDish,pointToOrder}=await import('../v2/sample_aim.js');
  const cam=new T.PerspectiveCamera(60,1,.03,100);
  const rows=[['草莓双球',13,11],['牛乳甜筒',9,7],['花生冰淇淋',12,9]];
  for(const a of [0,.27,Math.PI*.5,1.348*Math.PI]){
    const list=dishTargets(14.52,3,-91,a,rows.map((_,i)=>[(i-1)*.47,1.53,.56,i,.18]));
    const show=pointToOrder({camera:cam},()=>{},rows,list);
    cam.position.set(14.52+Math.sin(a)*2,4.78,-91+Math.cos(a)*2);
    for(let i=0;i<rows.length;i++){
      const p=list[i],target=new T.Vector3(p.x,p.y,p.z);
      cam.lookAt(target);cam.updateMatrixWorld();
      assert.equal(aimedDish(cam,rows,list),i);
      assert.equal(show.aim(),i);
      assert.ok(show.dishHint().includes(rows[i][0]+' ¥'+rows[i][1]));
      cam.lookAt(cam.position.clone().multiplyScalar(2).sub(target));cam.updateMatrixWorld();
      assert.equal(show.aim(),-1);assert.equal(show.dishHint(),undefined)
    }
    cam.position.y+=30;cam.lookAt(14.52,3,-91);cam.updateMatrixWorld();
    assert.equal(show.aim(),-1)
  }
});

test('海上世界与厦门站 · 实物餐台、菜单图片、实际点单逐项核对',opts,async()=>{
 const T=await import('three');
 const {itemArt}=await import('../v2/item_art.js');
 const {snackList,seasideTables,stationDining}=await import('../v2/snack_windows.js');
 const scene=new T.Scene(),doors=[],orders=[];
 const c={scene,grounds:{gate:(...v)=>doors.push(v)},tablePlay:{menu:(...a)=>orders.push(a)}};
 const boothNames=['烤肠','冰淇淋','鱼丸串','椰子水','奶茶','烤串','海蛎煎','烧仙草','糖画','沙茶面','鱼丸','茶','咖啡','冰粉','花茶','土笋冻','海鲜餐厅','餐厅','便利店','饮料','饮品','餐饮','伞桌'];
 const shops=boothNames.map((n,j)=>({n,x:j*6,y:.05,z:2,yaw:Math.PI}));
 shops.push({n:'明信片',x:156,y:.05,z:2,yaw:Math.PI});
 const frame={s:[1,0],t:[0,1],O:[0,0]};
 seasideTables(c,{frame,shops,vendors:[],market:{stalls:[{n:'手作'},{n:'文创'}]},fountain:{y:.05}},[],[],(x,z)=>[x,z]);
 assert.equal(doors.length,boothNames.length);
 const station=['餐饮','饮品','售票'].map((n,i)=>({x:4,z:8*i,s:1,n,y:0}));
 stationDining(c,scene,station,(x,z)=>[x,z],0,0,()=>{});
 assert.equal(doors.length,boothNames.length+2);
 let meshes=0;
 scene.traverse(m=>{
   if(!m.isMesh)return;meshes++;
   for(const attr of Object.values(m.geometry.attributes))assert.ok(attr.array.every(Number.isFinite),m.name)
 });
 assert.ok(meshes>0);
 for(const [x,z,title,show,r,h] of doors){
   assert.ok([x,z,r,h].every(Number.isFinite),title);
   assert.equal(show.foodAction,true);show();
   const [name,rows]=orders.at(-1);
   assert.ok(title.startsWith(name));
   assert.deepEqual(rows,snackList(name.split(' · ').at(-1).replace(/窗口$/,'')));
   assert.ok(rows.length>0);
   for(const item of rows){
     const path=itemArt(item.id,item.n);
     assert.ok(path&&existsSync(new URL(path,import.meta.url)),item.n+' 缺商品图 '+path);
     assert.ok(item.p>0&&item.st>0,item.n);
   }
 }
 assert.equal(orders.length,doors.length)
});

test('五个园区 · 实际园区接入码头、巡游、餐车与花亭',opts,async()=>{
 const T=await import('three'),{fitout}=await import('../v2/arcade_kit.js'),{wishRides}=await import('../v2/wonder_rides.js');
 const camera=new T.PerspectiveCamera(58,16/9,.05,1400),scene=new T.Scene(),noop=()=>{};
 let gates=[],orders=[];
 const c={THREE:T,camera,renderer:{domElement:{height:900}},U:{uNight:{value:0},uTime:{value:0}},
   parks:{catalog:[],keep:noop},onFrame:[],atlas:{menu:(...v)=>orders.push(v)},
   grounds:{gate:(...v)=>gates.push(v)},tablePlay:{menu:(...v)=>orders.push(v)}};
 const orig=globalThis.window;
 globalThis.window={addEventListener:noop};
 try{wishRides(c)}finally{if(orig)globalThis.window=orig;else delete globalThis.window}
 const garden=await import('../v2/park_garden.js');
 const {enchantedPark}=await import('../v2/wonder_parks.js');
 const {islandLights}=await import('../v2/wonder_island.js');
 const {games,pads,walls,promenades}=await import('../v2/tide_park.js');
 const {fairSquare}=await import('../v2/wonder_square.js');
 const labels=[];
 for(let n=0;n<5;n++){
   gates=[];
   const q=Object.assign(fitout(T,scene,'园区'),{ctx:c,person:noop,lamp:noop,tree:noop,stop:noop,
     tick:noop,act:(...v)=>gates.push(v)});
   if(n<3){
     const plan=garden.groundsPlan(T,n);
     q.s={plan,d:plan.D,paint:{material:new T.MeshBasicMaterial()}};
     c.parks.catalog[n]=plan.points.map((u,i)=>({...u,i,k:['rail','tower','spin'][i%3]}));
     garden.landscape(q,n,plan);
     enchantedPark(q,n,plan,garden.walks)
   }else if(n===3){
     q.s={paint:{material:new T.MeshBasicMaterial()}};
     fairSquare(q)
   }else{
     const spine=new T.CatmullRomCurve3(promenades[1].map(([x,z])=>new T.Vector3(x,0,z))).getPoints(48).map(p=>[p.x,p.z]);
     islandLights(c,q,q.stop,pads[1],games,walls,null,spine)
   }
   const site=c.fairRide.places[n];
   assert.ok(site&&site.balloon&&site.links.length&&site.counters.length);
   const docks=gates.filter(a=>a[2].startsWith('乘热气球'));
   assert.equal(docks.length,4);docks[0][3]();
   assert.deepEqual(orders.at(-1)[2].map(a=>a[0].includes('烟花')), [false,true,false]);
   for(const [x,z,name,act,r,h] of gates){
     assert.ok([x,z,r,h].every(Number.isFinite),name);
     assert.ok(act.fairAction);
     labels.push(name);
   }
   if(n===4){
     for(const title of ['云朵甜筒','焦糖爆米花','海盐冰室']){
       const gate=gates.find(a=>a[2].includes(title));assert.ok(gate,title);gate[3]();
       const [name,rows]=orders.at(-1);
       assert.ok(name.includes(title)&&rows.length>=2)
     }
   }
 }
 assert.equal(labels.filter(l=>l.includes('乘南瓜马车')).length,12);
 assert.equal(labels.filter(l=>l.includes('乘旋转木马')).length,36)
});
test('两座旋转木马 · 从任意一侧上马都跟随同一鞍座',()=>{
  for(let j=0;j<10;j++)for(const t of [0,3.19,46,13678]){
    const p=ponyPose(j,t);
    near(Math.hypot(p.x,p.z),5.976);
    assert.ok(p.y>=2.904-1e-7&&p.y<=3.844+1e-7);
    assert.equal(nearPony(p.x*1.75,p.z*1.75,t),j)
  }
});
test('南瓜马车 · 梦幻王国实际环路首尾衔接，无线性跳帧',opts,async()=>{
  const T=await import('three'),{groundsPlan}=await import('../v2/park_garden.js');
  const ring=groundsPlan(T,0).lanes[0].points;
  const p={x:13,y:.3,z:129,yaw:Math.PI/2},curve=procession(T,p,ring);
  assert.ok(curve.length>400);
  let last=curve.sample(0);
  for(let j=1;j<=900;j++){
    const b=curve.sample(curve.length*j/900);
    assert.ok(Object.values(b).every(Number.isFinite));
    assert.ok(Math.hypot(b.x-last.x,b.y-last.y,b.z-last.z)<curve.length/900*1.36);
    last=b;
  }
  for(const k of ['x','y','z','yaw'])near(last[k],p[k]);
});
test('餐位 · 最近的空位、方位转换与桌面相对高度一致',()=>{
  const list=around(0,0,2,4,.42,.84,.59,0,0);
  assert.equal(list.length,3);
  assert.equal(nearestSeat(list,0,2,.2),null);
  const a=nearestSeat(list,2,0,.5);
  const b=seatAt(a,(x,z)=>[x+10,z+2],8,.732);
  near(b.y,8.42);near(b.x,12);near(b.z,2);near(b.a,a.a+.732);near(b.top,.42);
  near(seatAt(chair(1,2,3,.55,1.01),(x,z)=>({x,z})).top,.46);
  assert.equal(seatAt(null,()=>{}),null);
});
test('十家商场店铺 · 烤炉及鸳鸯锅旁的托盘不悬空、不盖住炉面',()=>{
  const ids=['sm_wangjie','sm_mcd','mx_cafe','mx_food','s2_gongxiu','s2_xintaoxiang','s2_buniam','s2_taotaoju','s2_xibei','s2_erye'];
  for(const id of ids){
    const seats=mallSeats(id,8,10);
    assert.ok(seats.length>=6);
    for(const q of seats){
      assert.ok(Object.values(q).every(Number.isFinite));
      const x=q.x-q.cx+Math.sin(q.a)*q.reach,z=q.z-q.cz+Math.cos(q.a)*q.reach;
      if(['s2_gongxiu','s2_erye','s2_xintaoxiang'].includes(id)){
        assert.ok(Math.abs(x)+.359<1.08);
        assert.ok(Math.abs(x)-.359>.3);
        assert.ok(Math.abs(z)+.227<.535)
      }
    }
  }
});
test('餐具 · 取餐、水杯、碟子、餐具及每道菜都注册独立三维点击目标',opts,async()=>{
  const T=await import('three'),{trayKit,clearTray,dishKind}=await import('../v2/table_meals.js');
  const dishes=['花生汤','麻糍','海蛎煎','鸳鸯锅','石斑','姜母鸭','五花肉','虾饺','韭菜盒','提拉米苏','披萨','土笋冻','热狗','关东煮','冰淇淋','脆酥鸡腿堡','沙茶面','海鲜饭','西瓜汁','多肉葡萄','烤串','椰青','寿司','双拼蛋糕','海鲜','水果沙拉','爆米花'];
  assert.equal(dishKind('多肉葡萄'),'cup');
  assert.equal(dishKind('脆酥鸡腿堡'),'burger');
  assert.equal(dishKind('烧烤'),'skewer');
  const kit=trayKit(T,dishes,{counter:true});
  assert.equal(kit.food.length,dishes.length);
  assert.equal(kit.food.filter(f=>f.mesh.visible).length,1);
  assert.deepEqual(new Set(kit.targets.map(o=>o.userData.station)),new Set(['water','spice','tool','bite']));
  let freed=0;
  for(const target of kit.targets){
    target.geometry.computeBoundingBox();
    assert.ok(!target.geometry.boundingBox.isEmpty(),target.name);
    assert.ok(target.geometry.attributes.position.array.every(Number.isFinite),target.name);
    target.geometry.addEventListener('dispose',()=>{freed++});
  }
  new T.Group().add(kit.root);
  clearTray(kit.root);
  assert.equal(kit.root.parent,null);
  assert.equal(freed,kit.targets.length);
});
test('餐桌样品 · 入座只撤当前一桌，离席后原样复位',opts,async()=>{
  const T=await import('three'),{kitchen}=await import('../v2/retail_food.js'),k=kitchen(T);
  const draw=x=>k.box(x,0,0,1,.1,1,'#ffffff');
  draw(0);const clear=k.setting(()=>draw(1));draw(2);
  const mesh=k.mesh(),i=mesh.geometry.index,base=i.array.slice();
  const part=base.length/3,restore=clear();
  assert.ok(i.array.slice(part,part*2).every(k=>k===0));
  assert.deepEqual(base.slice(0,part),i.array.slice(0,part));
  assert.deepEqual(base.slice(-part),i.array.slice(-part));
  restore();assert.deepEqual(i.array,base);
  clear()();assert.deepEqual(i.array,base);
});
