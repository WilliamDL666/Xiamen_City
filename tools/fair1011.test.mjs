// node --test tools/fair1011.test.mjs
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

async function build(n){
  const T=await import('three'),scene=new T.Scene(),camera=new T.PerspectiveCamera(58,16/9,.05,1400);
  const c={THREE:T,camera,renderer:{domElement:{height:900}},U:{uNight:{value:0},uTime:{value:0}},parks:{catalog:[]}};
  const {fitout}=await import('../v2/arcade_kit.js');
  const ticks=[],blocks=[],noop=()=>{};
  const q=Object.assign(fitout(T,scene,'公园'),{ctx:c,person:noop,lamp:noop,tree:noop,stop:(...v)=>blocks.push(v),
    tick:f=>ticks.push(f),s:{paint:{material:new T.MeshBasicMaterial()}}});
  const garden=await import('../v2/park_garden.js');
  const plan=n<3?garden.groundsPlan(T,n):null;
  if(plan){
    const {enchantedPark}=await import('../v2/wonder_parks.js');
    c.parks.catalog[n]=plan.points.map((item,i)=>({...item,i,k:['rail','tower','spin'][i%3]}));
    garden.landscape(q,n,plan);blocks.length=0;
    enchantedPark(q,n,plan,garden.walks)
  }else if(n===3){
    (await import('../v2/wonder_square.js')).fairSquare(q);
  }else{
    const {islandLights}=await import('../v2/wonder_island.js');
    const {games,pads,walls,promenades}=await import('../v2/tide_park.js');
    const spine=new T.CatmullRomCurve3(promenades[1].map(([x,z])=>new T.Vector3(x,0,z))).getPoints(48).map(p=>[p.x,p.z]);
    const frame=islandLights(c,q,q.stop,pads[1],games,walls,null,spine);
    ticks.push((dt,t)=>frame(t))
  }
  const root=q.root.children.find(o=>o.name.includes('童话花园'));
  q.root.position.set(2760,440+n*120,-6510);
  scene.updateMatrixWorld(true);
  function render(time,night,x=0,y=2,z=plan?.D-13||58){
    c.U.uTime.value=time;c.U.uNight.value=night;
    camera.position.set(x,y,z).add(q.root.position);camera.lookAt(q.root.position);camera.updateMatrixWorld();
    for(const tick of ticks)tick(.034,time,night);
    root.updateMatrixWorld(true);
    root.traverse(o=>{if(o.isLOD)o.update(camera)});
    let triangles=0,calls=0;
    root.traverseVisible(m=>{
      if(m.geometry&&m.isMesh){
        const count=m.count??1;
        assert.ok(count>0);
        triangles+=count*m.geometry.index.count/3;calls++;
      }
    });
    return {triangles,calls}
  }
  return {root,render,blocks,plan,garden}
}

function geomCheck(root){
  const seen=new Set();
  root.traverse(o=>{
    if(!o.geometry||seen.has(o.geometry))return;
    seen.add(o.geometry);
    const {attributes,index}=o.geometry;
    const size=attributes.position.count;
    for(const a of Object.values(attributes)){
      assert.equal(a.count,size,o.name);
      assert.ok(!a.array.some(v=>!Number.isFinite(v)),o.name);
    }
    if(index)assert.ok(!index.array.some(v=>v>=size),o.name);
    if(o.instanceMatrix)assert.ok(!o.instanceMatrix.array.some(v=>!Number.isFinite(v)),o.name)
  });
  assert.ok(seen.size>=25)
}

for(const [n,key] of ['星辉钟楼','云水灯阁','珊瑚灯塔','天球行星环','冲关吉祥鲸'].entries()){
  test(key+'的昼夜、视锥和场地净空',opts,async()=>{
    const {root,render,blocks,plan,garden}=await build(n);
    const jewel=root.getObjectByName(key),show=root.getObjectByName('星屑夜场 · 礼花与尾焰');
    assert.ok(jewel&&show);
    const {triangles,calls}=render(4,0);
    assert.ok(triangles>25000&&triangles<490000,root.name+' '+triangles);
    assert.ok(calls<80);
    assert.equal(show.visible,false);
    const batch=root.getObjectByName('游园近远景');
    const reused=batch.children.map(m=>m.geometry.uuid);
    geomCheck(root);
    const sky=batch.children.filter(o=>o.name.startsWith('缎带热气球')&&!o.name.endsWith('远景'));
    assert.equal(sky.reduce((t,m)=>t+m.instanceMatrix.count,0),[9,6,7,7,7][n]);
    render(10,1);
    assert.equal(show.visible,true);
    assert.equal(show.material.uniforms.uShow.value,0);
    const mats=batch.children.map(m=>m.instanceMatrix.version);
    render(15.3,1);
    assert.ok(show.material.uniforms.uShow.value>5);
    assert.ok(batch.children.some((m,i)=>m.instanceMatrix.version!==mats[i]));
    const far=render(72,1,0,120,820);
    assert.ok(far.triangles<triangles*.6);
    render(89,0);assert.equal(show.visible,false);
    render(95,.94);assert.equal(show.material.uniforms.uShow.value,0);
    assert.deepEqual(batch.children.map(m=>m.geometry.uuid),reused);
    if(n===4){
      const tiles=root.getObjectByName('海风迎宾道 · 星光罗盘');
      assert.ok(tiles && tiles.geometry.attributes.position.count>120);
      tiles.geometry.computeBoundingBox();
      assert.ok(tiles.geometry.boundingBox.max.y<.068,'入园铺砖不能高过脚背');
    }
    if(!plan)return;
    const readers=root.getObjectByName('星光检票闸');
    assert.equal(readers.instanceMatrix.count,14);
    for(let z=plan.D-15;z<=plan.D-10;z+=.125){
      assert.ok(!blocks.some(([x,v,w,d])=>Math.abs(x)<w*.5+.831&&Math.abs(v-z)<d*.5+.21),'双宽检票通道内有障碍');
    }
    assert.deepEqual(plan.points.length,[27,20,14][n]);
    const {gardens,groves,stations}=plan.boulevard;
    assert.ok(gardens.length>=6&&groves.length>=16&&stations.length>=7);
    for(const {entry:[x,z]} of plan.points){
      assert.ok(!blocks.some(([u,v,w,d])=>Math.abs(u-x)<w*.5+.7&&Math.abs(v-z)<d*.5+.7),'检票位置有障碍')
    }
    for(const [x,z] of gardens){
      assert.ok(!garden.walks(plan,x,z,6.6));
      assert.ok(!plan.water.some(([a,b,w,d])=>((a-x)/(w+6))**2+((b-z)/(d+6))**2<1));
    }
  })
}
test('岛内五个项目、入园主路、通向雪峰的弯道',opts,async()=>{
  const T=await import('three');
  const {blocks}=await build(4);
  const {promenades,inside,games,pads}=await import('../v2/tide_park.js');
  const solids=blocks.map(([x,z,w,d,h])=>({x,z,w,d,h}));
  for(const [name,,x,z] of games){
    for(const dz of [0,1,2])assert.ok(!solids.some(b=>inside(b,x,z+dz,1.271)),name)
  }
  for(const d of pads[1]){
    assert.ok(!solids.some(b=>inside(b,d.x,d.z,d.r)),'跳台被占用')
  }
  for(const path of promenades){
    const road=new T.CatmullRomCurve3(path.map(([x,z])=>new T.Vector3(x,0,z))).getPoints(600);
    for(const {x,z} of road)for(const b of solids){
      assert.ok(Math.hypot(Math.max(0,Math.abs(x-b.x)-b.w/2),Math.max(0,Math.abs(z-b.z)-b.d/2))>4.55,'实心布景闯入步道 '+JSON.stringify(b))
    }
  }
});
test('结伴游园匀速闭环，不在掉头时瞬移',opts,async()=>{
  const T=await import('three');
  const {promenades}=await import('../v2/tide_park.js');
  const {groundsPlan}=await import('../v2/park_garden.js');
  const {walkingLoop}=await import('../v2/wonder_visitors.js');
  const lanes=[0,1,2].map(i=>groundsPlan(T,i).lanes[1]);
  lanes.push({w:10,points:new T.CatmullRomCurve3(promenades[0].map(([x,z])=>new T.Vector3(x,0,z))).getPoints(48).slice(6).map(p=>[p.x,p.z])});
  for(const {w,points} of lanes){
    const loop=walkingLoop(points,w);
    const p={},last={};
    for(const s of [-.476,0,.511]){
      for(let j=0;j<=3200;j++){
        loop.point(j*loop.length/3200%loop.length,s,p);
        assert.ok([p.x,p.z,p.ry].every(Number.isFinite));
        if(j)assert.ok(Math.hypot(last.x-p.x,last.z-p.z)<loop.length/3200*2.3);
        Object.assign(last,p)
      }
    }
  }
});
