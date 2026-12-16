import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bridges,zhongBridges,zhongClear,zhongGrade,zhongPass,routes} from '../../v2/zhongpark_plan.js';
import {lots,clearXidi} from '../../v2/xidi_plan.js';

const data=name=>readFileSync(new URL('../../v2/data/'+name,import.meta.url));
const chunk=(i,j)=>JSON.parse(data('c/'+i+'_'+j+'.json'));
const {decks,grid}=JSON.parse(data('world.json'));

test('位于中山公园新桥两端的原桥交接，保留道路、相邻人行桥和高架编号',()=>{
  const d=structuredClone(decks);
  zhongBridges(d);
  const active=d.flatMap((b,i)=>b.trail?[i]:[]);
  assert.deepEqual(active,[76,77,195,196]);
  zhongBridges(d);
  for(const i of active)delete d[i].trail;
  assert.deepEqual(d,decks);
  for(const [a,b] of bridges){
    for(const end of [a,b]){
      assert.ok(routes.some(r=>r.includes(end)||r.some(p=>p[0]===end[0]&&p[1]===end[1])));
      assert.ok(zhongPass(...end,...end));
    }
  }
  const fake=[{k:'main',p:decks[77].p},{k:'foot',p:[decks[77].p[0],[-565,-2080]]}];
  zhongBridges(fake);
  assert.ok(fake.every(d=>!d.trail));
  assert.ok(!zhongPass(-600,-2139,-600,-2131));
});
test('湖底保持原始标高，抬高只作用于公园范围内的陆地',()=>{
  const bin=data(grid.bin),raw=new Int16Array(bin.buffer,bin.byteOffset,bin.length/2);
  const base=Float32Array.from(raw,h=>h/10),now=base.slice();
  zhongGrade(grid,now);
  let changed=0;
  for(let i=0;i<now.length;i++){
    if(now[i]===base[i])continue;
    ++changed;
    const x=grid.x0+i%grid.nx*grid.cell,z=grid.z0+Math.floor(i/grid.nx)*grid.cell;
    assert.ok(base[i]>=1.72&&x>=-720&&x<=-410&&z>=-2140&&z<=-1840&&Number.isFinite(now[i]));
  }
  assert.ok(changed>0);
});
test('史迹馆和逸趣园按实际地块替换，保留园外建筑和道路',()=>{
  const removed=[];
  for(const i of [-3,-2])for(const j of [-9,-8]){
    const d=chunk(i,j),original=d.b,{b,t,...roads}=d;
    zhongClear(d,i,j);
    const {b:buildings,t:trees,...after}=d;
    assert.deepEqual(after,roads);
    removed.push(...original.filter(o=>!buildings.includes(o)));
  }
  assert.equal(removed.length,10);
  assert.deepEqual(removed.map(b=>b.n).filter(Boolean).sort(),['中山公园史迹馆','中山公园史迹馆','逸趣园']);
});
test('西堤只替换 16 栋原街屋，保留树池、道路和相邻实名建筑',()=>{
  const removed=[];
  for(const i of [-6,-5]){
    const d=chunk(i,-15),original=d.b,{b,...rest}=d;
    clearXidi(d,i,-15);
    const {b:kept,...after}=d;
    assert.deepEqual(rest,after);
    removed.push(...original.filter(o=>!kept.includes(o)));
  }
  assert.equal(removed.length,16);
  assert.ok(removed.every(o=>!o.n));
  assert.deepEqual(removed.map(b=>b.p[0].join(',')).sort(),lots.map(a=>a[0]).sort());
  const named={b:[{n:'保留建筑',p:[lots[0][0].split(',').map(Number)]}]};
  clearXidi(named,-6,-15);assert.equal(named.b.length,1);
  for(const [i,[,a,b,back,front]] of lots.entries()){
    assert.ok(a<b&&back<front&&front<-6);
    if(i)assert.ok(lots[i-1][2]<a);
  }
});
