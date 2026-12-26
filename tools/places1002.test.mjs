import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {communityPlace,splitShuttles,stadiumPlaces,neighborhood,resolveFields,protectCourts,inShuttle,courtMatch,sportsNames} from '../v2/court_places.js';
import {bayStops} from '../v2/city_destinations.js';

const {fields}=JSON.parse(readFileSync(new URL('../v2/data/field_lines.json',import.meta.url),'utf8'));
const rows=resolveFields(fields);
const city=rows.map(o=>communityPlace({...o,y:2}));
const campus=stadiumPlaces({
  tracks:['xsc','xmu_yw','tyzx','tyzx_outer'].map(id=>({id,cx:45,cz:63,ax:.6,az:.8,y:2})),
  hoops:['tyzx_out1a','xmu_yw_0s'].map(id=>({id,y:5.05,yaw:Math.PI,tp:{x:10,z:5}}))
});
const all=[...city,...campus],near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' ≠ '+b);
test('22 个唯一球场均可按运动种类或全名检索，社区场地必须对应真实数据中的同类图斑',()=>{
 assert.equal(rows.length,neighborhood.length);
 assert.equal(all.length,22);
 assert.equal(new Set(all.map(o=>o.id)).size,22);
 for(const n of sportsNames)assert.equal(all.filter(a=>courtMatch(a,n+'场')).length,n==='羽毛球'?10:6);
 for(const o of all){
   assert.ok(courtMatch(o,o.n));assert.ok(courtMatch(o,'球场'));assert.ok(Number.isFinite(o.x+o.y+o.z+o.yaw));
 }
 assert.equal(resolveFields([['tennis',rows[0].cx,rows[0].cz,0,28,15]]).length,0);
 assert.equal(all.filter(a=>courtMatch(a,'石村')).length,2);
});
test('篮球两端三分线到篮心 6.75 米，羽毛球落点在网前，场外与高空不触发',()=>{
 for(const o of city){
   if(o.kind===0)for(const h of [o.h,o.opposite]){
     near(Math.hypot(h.tp.x-h.x,h.tp.z-h.z),6.75);
     near(h.y-o.y,3.05);
     near(h.x+Math.sin(h.yaw)*12.425,o.cx);
     near(h.z+Math.cos(h.yaw)*12.425,o.cz);
   }
   if(o.kind===2){
     assert.ok(o.h.netCenter&&o.h.shuttleMenu);
     assert.ok(inShuttle(o,o));near(Math.hypot(o.x-o.cx,o.z-o.cz),4.8);
     assert.ok(!inShuttle(o,{...o,y:o.y+10}));assert.ok(!inShuttle(o,{...o,z:o.z-17}));
   }
 }
});
test('上弦场保留实际偏心与本地场宽，外环跑道不重复登记',()=>{
 const x=campus.find(o=>o.id==='xsc');
 near(x.cx,42.6);near(x.cz,59.8);assert.equal(x.width,64);
 assert.equal(campus.find(a=>a.id==='tyzx').length,105);
 assert.ok(!all.find(a=>a.id==='tyzx_outer'));
});
test('清场保持原来禁种区，避免球网旁障碍物',()=>{
 const ctx={noTree:x=>x===20000};protectCourts(ctx,rows);
 for(const a of rows)assert.ok(ctx.noTree(a.cx,a.cz,1));
 assert.ok(ctx.noTree(20000,63));assert.equal(ctx.noTree(19,75),false);
});
test('地图八景保留地点和活动的关联，专线只标地铁集合点',()=>{
 const o={x:21,z:41},all=bayStops({metro:{all:[{name:'高崎',...o}]},spots:['海上世界 · 看烟花','中山路','世茂广场'].map(name=>({name,...o})),outings:{choices:[{id:'park',via:'测试地铁站',...o},{id:'yacht',...o}]}});
 assert.equal(new Set(all.map(s=>s.id)).size,8);assert.match(all.find(s=>s.trip==='park').hint,/测试地铁站/);
});
test('四处有羽毛球标注的场地铺设 21 片分场，另六处仅标为练习场，各自能从网侧开赛',()=>{
  const actual=rows.filter(v=>v.kind===2&&!v.practice);
  assert.equal(actual.length,4);assert.equal(rows.filter(v=>v.practice).length,6);
  const split=actual.flatMap(splitShuttles);assert.equal(split.length,21);
  const parts=split.map(v=>communityPlace({...v,y:2}));
  for(const a of parts){
    assert.equal(parts.filter(v=>inShuttle(v,a)).length,1);
    assert.ok(a.length>=13.4&&a.width>=6.1);
  }
});

import * as T from '../assets/vendor/three-0.160.0/build/three.module.js';
import {privateTable} from '../v2/hotel_table.js';
import {itemArt} from '../v2/item_art.js';
test('六店私宴有图、有实体摆盘，换菜、撤盘和离店不收费，确认成功后仅入账一次',()=>{
 const orders=[],prices={conrad:88,panji:78,westin:56,kempinski:68,lujianghotel:32,sheraton:38};
 for(const [id,price] of Object.entries(prices)){
  let menu,here=true,paid=false;
  const ctx={THREE:T,atlas:{menu:(n,s,choices)=>menu=choices},game:{consume:o=>{if(paid)orders.push(o);return {ok:paid}}}};
  const root=new T.Group(),desk=privateTable(ctx,{root,id,inside:()=>here});
  const visible=()=>root.children.filter(g=>g.visible);
  desk.f();
  for(const [,,opt] of menu.slice(0,3)){
   const path=itemArt(opt.n,opt.n);
   assert.ok(path);assert.ok(readFileSync(new URL(path,import.meta.url)).length>100);
  }
  menu[0][1]();
  assert.equal(visible().length,1);
  assert.equal(visible()[0].children.length,4);
  for(const m of visible()[0].children)assert.ok(m.geometry.attributes.position.count>30);
  desk.f();menu[1][1]();menu[2][1]();
  assert.equal(visible().length,1);
  desk.f();menu[2][1]();assert.equal(visible().length,0);
  desk.f();menu[0][1]();desk.f();
  const pay=menu[0][1],count=orders.length;
  pay();assert.equal(visible().length,1);
  paid=true;here=false;pay();assert.equal(orders.length,count);
  here=true;pay();pay();
  assert.equal(orders.length,count+1);assert.equal(orders.at(-1).p,price);
  assert.equal(visible().length,0);
  desk.f();menu[1][1]();desk.reset();assert.equal(visible().length,0);
 }
 assert.equal(new Set(orders.map(q=>q.id)).size,6);
});
