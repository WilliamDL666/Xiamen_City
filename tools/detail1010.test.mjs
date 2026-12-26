// node --test tools/detail1010.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import * as loader from 'node:module';
import {approach,callSite} from '../v2/vehicle_approach.js';
import {routeBays,trimPlatformEdge,splitGuardrails,onPlatform,HALF} from '../v2/stop_rules.js';

const file=path=>new URL('../'+path,import.meta.url);
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} ≈ ${b}`);
const hw=.97,hl=2.31;
test('从车头车尾、两侧和停车位置走到车门，不穿越车体',()=>{
  for(const [w,l] of [[hw,hl],[.33,.937],[1.13,2.78]])for(const v of [-.53,.02,.48]){
    const stand=[w+.56,v];
    for(const start of [[0,l+.11],[0,-l-.11],[-w-.31,l-.13],[-w-.11,-l+.37],[-3,0],[4,1],[w+.06,-2],[w+.01,1.63],[-8,-1.2],[-6,8],stand]){
      const route=approach(start,stand,w,l);
      assert.ok(route.length>=0&&Number.isFinite(route.length));
      let last=route.sample(-2);
      assert.deepEqual(last,start);
      for(let i=1;i<=450;i++){
        const point=route.sample(route.length*i/450);
        const [a,b]=point;
        assert.ok(Math.abs(a)>=w-1e-6||Math.abs(b)>=l-1e-6,`起点 ${start}，路径 ${point} 进车身`);
        assert.ok(Math.hypot(a-last[0],b-last[1])<=route.length/450+1e-5);
        last=point;
      }
      const end=route.sample(1e3);
      almost(end[0],stand[0]);almost(end[1],stand[1]);
    }
  }
});
test('召车取线段投影，避开玩家、被占车位和其他高度的车道',()=>{
  const ground={p:[[3,-100],[3,-100],[3,110]]},tube={p:[[1,-42],[1,68]],tunnel:true};
  const first=callSite([ground,tube],3,0,hw,hl);
  assert.equal(first.x,3);assert.equal(first.yaw,0);
  assert.ok(first.z>=hl+.75&&first.z<6);
  const behind=callSite([ground],3,0,hw,hl,false,(x,z)=>z<0);
  assert.ok(behind.z<-hl);
  assert.equal(callSite([ground,tube],3,0,hw,hl,true).x,1);
  for(const list of [[],[tube],[{p:[[1,1],[1,1]]}],[{p:[[35,60],[36,61]]}]]){
    assert.equal(callSite(list,3,0,hw,hl),null);
  }
  assert.equal(callSite([ground,tube],3,0,hw,hl,false,()=>false),null);
  const crossing=callSite([{p:[[-30,3],[30,3]]}],0,0,hw,hl);
  almost(crossing.yaw,Math.PI*.5);almost(crossing.z,3);
});
test('高架只在本站台裁开护栏，保留两端、法线与坡度',()=>{
  const bay={x:0,z:0,c:1,s:0,edge:1.36,y:6.8,rapid:true};
  const seg={p0:[-20,.68],p1:[20,.68],a:{nx:0,nz:1,y:5},b:{nx:0,nz:1,y:9},wi:1};
  const parts=trimPlatformEdge(seg,bay);
  assert.equal(parts.length,2);almost(parts[0].p1[0],-HALF);almost(parts[1].p0[0],HALF);
  almost(parts[0].b.y,7-HALF*.1);almost(parts[1].a.y,7+HALF*.1);
  assert.equal(parts[0].last,true);assert.equal(parts[1].first,true);
  assert.equal(trimPlatformEdge({...seg,p0:[-2,.7],p1:[1,.7]},bay).length,0);
  const reversed=trimPlatformEdge({...seg,p0:seg.p1,p1:seg.p0},bay);
  almost(reversed[0].p1[0],HALF);almost(reversed[1].p0[0],-HALF);
  const flat={...seg,wi:0},both=splitGuardrails([flat,seg],[{}, {busDeck:true}],new Map([['a',bay]]));
  assert.equal(both.length,3);assert.equal(both[0],flat);
  assert.equal(trimPlatformEdge({...seg,p0:[-10,-8],p1:[12,-8]},bay).length,1);
});
const routePath=file('v2/data/bus_routes.json');
test('同站不同方向各有候车区，刷卡范围包括前门、不含桥下',{skip:!existsSync(routePath)},()=>{
  const bays=routeBays(JSON.parse(readFileSync(routePath,'utf8'))),rapid=[...bays.values()].filter(b=>b.rapid);
  assert.ok(rapid.length>=32);assert.ok(bays.size>=111);
  for(const b of rapid){
    const s={...b,y:12,edge:1.36};
    const pt=(x,z,y=12)=>({x:b.x+b.c*x+b.s*z,z:b.z-b.s*x+b.c*z,y});
    almost(Math.hypot(s.qx-b.x,s.qz-b.z),4.55);
    for(const x of [-8.325,0,1.6,7])assert.ok(onPlatform(pt(x,.57),s));
    for(const p of [pt(0,4.55),pt(0,0,0),pt(0,-4),pt(14,0)])assert.equal(onPlatform(p,s),false);
  }
});

// 使用游戏内 importmap 指向的本地 three，测试不需要 GPU 或联网安装。
const threeURL=file('assets/vendor/three-0.160.0/build/three.module.js');
const canRun=existsSync(threeURL)&&!!loader.registerHooks;
if(canRun)loader.registerHooks({resolve(specifier,context,nextResolve){
  if(specifier==='three')return {shortCircuit:true,url:threeURL.href};
  if(specifier.startsWith('three/addons/'))return {shortCircuit:true,url:new URL('../examples/jsm/'+specifier.slice('three/addons/'.length),threeURL).href};
  return nextResolve(specifier,context);
}});
const opts={skip:!canRun?'缺少仓库的本地 three 或 Node 22.15+':false};
function meshCheck(root){
  let n=0;
  root.traverse(obj=>{
    if(!obj.isMesh)return;
    const geo=obj.geometry,p=geo.attributes.position;
    assert.ok(p.count>0&&p.array.every(Number.isFinite),obj.name);
    if(geo.index)assert.ok(geo.index.array.every(j=>j<p.count));
    if(geo.attributes.normal)assert.ok(geo.attributes.normal.array.every(Number.isFinite));
    n++;
  });
  return n;
}
test('全息车身使用当前涂装模型的几何快照，结束或取消只释放临时资源',opts,async()=>{
  const T=await import('three');
  const {projectVehicle}=await import('../v2/vehicle_projection.js');
  const scene=new T.Scene(),pivot=new T.Group(),body=new T.Group();
  scene.add(pivot);pivot.add(body);
  pivot.position.set(142.14,64.28,-76.32);pivot.rotation.y=.52;
  body.position.set(2,.075,1);body.rotation.y=-.59;body.scale.setScalar(1.065);
  assert.equal(projectVehicle({scene},body),null);
  const material=new T.MeshStandardMaterial({color:0x6799ac}),hullGeo=new T.BoxGeometry(1,1.3,4);
  const hull=new T.Mesh(hullGeo,material),hidden=hull.clone();
  hidden.visible=false;body.add(hidden,hull);
  const wheels=new T.InstancedMesh(hullGeo,material,2);
  wheels.setMatrixAt(0,new T.Matrix4().makeTranslation(1.23,0,.55));
  wheels.setMatrixAt(1,new T.Matrix4().makeScale(-1,1,1));
  const shadow=hull.clone();shadow.name='shadow';body.add(shadow,wheels);
  let accidental=0,cleared=0;
  material.addEventListener('dispose',()=>accidental++);hullGeo.addEventListener('dispose',()=>accidental++);
  const projection=projectVehicle({scene},body),fx=scene.children.at(-1);
  assert.equal(body.visible,false);assert.equal(fx.children.length,3);
  for(const item of fx.children){
    item.material.addEventListener('dispose',()=>cleared++);
    item.geometry.addEventListener('dispose',()=>cleared++);
  }
  const scan=fx.children[1].geometry;
  assert.notEqual(scan,hullGeo);assert.equal(scan.attributes.position.count,hullGeo.attributes.position.count*3);
  assert.equal(scan.index.count,hullGeo.index.count*3);meshCheck(fx);
  assert.equal(projection.step(-1),false);assert.equal(projection.progress,0);
  body.position.x+=3;
  assert.equal(projection.step(1.08),false);almost(projection.progress,.5);
  assert.equal(body.visible,false);
  assert.ok(fx.position.distanceTo(body.getWorldPosition(new T.Vector3()))<1e-5);
  projection.step(.55);assert.equal(body.visible,true);
  assert.equal(projection.step(.531),true);assert.equal(projection.progress,1);
  projection.dispose(false);assert.equal(body.visible,true);assert.equal(cleared,6);
  assert.equal(scene.children.length,1);assert.equal(projection.step(1),true);
  const cancelled=projectVehicle({scene},body);
  cancelled.dispose(false);cancelled.dispose();
  assert.equal(body.visible,false);assert.equal(accidental,0);
  assert.equal(scene.children.length,1);assert.equal(hull.material,material);
  assert.equal(hull.material.color.getHex(),0x6799ac);
});
test('细节成批绘制，远景释放显示，SM 斜坡和桥体使用同一局部坐标',opts,async()=>{
  const T=await import('three'),root=new T.Group();
  const {carve}=await import('../v2/finish_carve.js');
  const {finishWalkway}=await import('../v2/finish_link.js');
  const item=carve(root,'试件',k=>{
    k.box('#e2cdad',1,1.2,0,2,.38,.68,.08);
    k.at(.53,.42,1,.39,1.05,()=>{
      k.pot('#556699',1,1.6,0,[[0,.041],[.096,.015],[.11,.018]],12);
      k.pillow('#889bbe',0,.6,-1,1,.24,.502,'#ffffff',.13);
      k.drape('#86abcd','#ffeebc',-.41,1,[[.72,0],[.6,.23],[.38,.4]],14);
      k.shade(.04,0,.14,1,1.2,.38);
    });
  },{range:36,x:13,y:3,z:5,yaw:-.8});
  assert.ok(meshCheck(item)<=3);assert.ok(item.userData.triangles>0);
  const lod=root.children[0];assert.ok(lod.isLOD);
  const cam=new T.PerspectiveCamera(53,1,.05,200);
  root.updateMatrixWorld();cam.position.set(13,6,9);cam.updateMatrixWorld();lod.update(cam);assert.ok(item.visible);
  cam.position.x+=120;cam.updateMatrixWorld();lod.update(cam);assert.equal(item.visible,false);
  const walk=finishWalkway(root,(s,t)=>[12-t,46+s],96,s=>8-Math.max(12-s,s-84,0)/16,-Math.PI/2,12);
  assert.ok(meshCheck(walk)>0);assert.ok(walk.userData.triangles<50000);
  almost(walk.parent.position.z,94);almost(walk.parent.position.y,8);
});
test('实机滑动页每组图片都有独立的前后实拍和预览',{skip:!existsSync(file('docs/img/codex/detail1010/shots.js'))},()=>{
  const p='docs/img/codex/detail1010/';
  const data=readFileSync(file(p+'shots.js'),'utf8');
  const shots=JSON.parse(data.slice(data.indexOf('['),data.lastIndexOf(']')+1));
  assert.equal(new Set(shots.map(s=>s[0])).size,shots.length);
  assert.ok(shots.length>=232);
  for(const [id,cat,title,desc] of shots){
    assert.ok(cat&&title&&desc);
    const pair=['before-','after-'].map(prefix=>readFileSync(file(p+'img/'+prefix+id+'.jpg')));
    for(const buf of pair){assert.equal(buf.readUInt16BE(0),0xffd8);assert.ok(buf.length>3000)}
    assert.ok(!pair[0].equals(pair[1]),id);
    assert.ok(existsSync(file(p+'small/'+id+'.jpg')),id);
  }
});

test('开门轨迹围绕门尾，普通和剪刀门在屈身前后位置连续',async()=>{
 const {driverArc}=await import('../v2/vehicle_arc.js');
 const hinge={x:.87,y:.57,z:.487};
 assert.equal(driverArc(hinge,null,1,false),null);
 for(const len of [.91,1.16,1.42])for(const up of [false,true]){
   const arc=driverArc(hinge,{outside:[.12,.12,-len*.76],rim:[.075,.2,-len+.07],end:-len},1,up);
   const start=arc.pull(0),finish=arc.pull(1);
   for(let i=0;i<2;i++){almost(start[i],arc.start[i]);almost(finish[i],arc.back[i]);}
   let p=start;
   for(let i=1;i<=90;i++){
     const v=i/90,[x,z]=arc.pull(v),theta=arc.angle*v;
     const u=(x-hinge.x)*Math.cos(theta)+(z-hinge.z)*Math.sin(theta);
     const w=-(x-hinge.x)*Math.sin(theta)+(z-hinge.z)*Math.cos(theta);
     if(!up)assert.ok(u>.24||w<-len-.20,'绕至门尾再收步');
     assert.ok(Math.hypot(x-p[0],z-p[1])<.055);
     p=[x,z];
   }
 }
});
test('电动车、街车和复古踏板打把时握把与掌心同步，鞋底落到脚踏',opts,async()=>{
 const T=await import('three'),{fitTwoWheeler,ride,stepAt}=await import('../v2/cycle_fit.js');
 function add(parent,x,y,z=0){const b=new T.Group();parent.add(b);b.position.set(x,y,z);return b}
 for(const [id,by,bz,tilt] of [['bike',1.08,.46,-.314159],['moto_sport',1.06,.52,-.418879],['moto_scooter',1,.52,-.314159]]){
   const root=new T.Group();root.position.set(3080,24,-2820);root.rotation.set(.065,1.49,-.031,'YXZ');
   const rider=add(root,0,0),bar=add(root,0,by,bz);bar.rotation.x=tilt;
   const hips=add(rider,0,.55),spine=add(hips,0,.126);
   const r=rider.userData.rig={hips,spine,head:add(spine,0,.465),arms:[],elbows:[],hands:[],legs:[],knees:[],feet:[],fingers:[]};
   for(const s of [-1,1]){
     const arm=add(spine,.178*s,.36),elbow=add(arm,0,-.241),hand=add(elbow,0,-.203);
     const leg=add(hips,.091*s,0),knee=add(leg,0,-.321);
     r.arms.push(arm);r.elbows.push(elbow);r.hands.push(hand);r.fingers.push(add(hand,0,-.086));
     r.legs.push(leg);r.knees.push(knee);r.feet.push(add(knee,0,-.309));
   }
   const data=fitTwoWheeler(rider,bar,id);
   const count=root.children.length;fitTwoWheeler(rider,bar,id);
   assert.equal(root.children.length,count);
   assert.ok(stepAt(rider,.33)[0]>.33);
   for(const turn of [0,-.61,.61,.23,-.13,0]){
     assert.ok(ride(rider,turn));
     for(let i=0;i<=1;i++){
       const palm=r.hands[i].localToWorld(new T.Vector3(i?-.034:.034,-.056,0));
       const d=palm.distanceTo(bar.localToWorld(data.grip[i].clone()));
       assert.ok(d<.008,id+' 转向 '+turn+' 手偏移 '+d);
       const foot=root.worldToLocal(r.feet[i].getWorldPosition(new T.Vector3()));
       almost(foot.y-.106,data.floor);almost(foot.z,data.fz);
     }
   }
 }
});

test('建南大会堂的舞台、门厅和台阶为校道装饰留出树冠余量',async()=>{
 const old=globalThis.location;
 try{
   globalThis.location={search:''};
   const {clearJiannan,jiannanPlan,plazaTree}=await import('../v2/xmu_grounds.js');
   const {c:[x,z],face}=jiannanPlan,s=Math.sin(face),c=Math.cos(face);
   for(const [w,a,b] of [[24.2,-26.5,-17.5],[20.6,-17.5,16.3],[25.8,16.3,29.4],[20.6,29.4,33.8],[11.5,33.8,36.8]]){
     for(let u=-w;u<w+1;u+=.9)for(let v=a;v<b;v+=.67){
       const wx=x+u*c+v*s,wz=z-u*s+v*c;
       assert.ok(clearJiannan(wx,wz)&&plazaTree(wx,wz));
     }
   }
   assert.ok(clearJiannan(272,684));
   assert.ok(!clearJiannan(270.05,693.74));
   assert.ok(!clearJiannan(285,716));
 }finally{
   if(old===undefined)delete globalThis.location;
   else globalThis.location=old;
 }
});

test('三档网约车的右后门绕行与左侧镜像吻合',async()=>{
 const {driverArc}=await import('../v2/vehicle_arc.js');
 for(const [x,y,z,end,depth,gx,rx,hw] of [[-.89,.837,-.368,-.842,-.638,.001,.064,1.016],[-.95,.981,-.44,-.964,-.731,-.001,.063,1.081],[-.962,1.009,-.361,-1.026,-.777,-.031,.067,1.085]]){
   const side=s=>driverArc({x:-s*x,y,z},{outside:[-s*gx,-.04,depth],rim:[-s*rx,.05,end+.07],end},hw,false,s);
   const a=side(1),b=side(-1);
   assert.ok(b.start[0]>hw+.22);
   for(let i=0;i<=75;i++){
     const phase=i/75,left=a.pull(phase),right=b.pull(phase);
     almost(left[0],right[0]);almost(left[1],right[1]);
     assert.ok(right[0]>hw&&right[1]<z);
   }
 }
});
test('网约车下客收回时逆向扫描，结束后可以再次呼叫同一辆车',opts,async()=>{
 const T=await import('three'),{projectVehicle}=await import('../v2/vehicle_projection.js');
 const scene=new T.Scene(),root=new T.Group(),m=new T.Mesh(new T.BoxGeometry(1.78,1.6,4.13),new T.MeshBasicMaterial());
 root.add(m);scene.add(root);
 const scan=projectVehicle({scene},root,{depart:true,duration:1.62});
 assert.ok(root.visible);almost(scan.progress,1);
 assert.equal(scan.step(.81),false);almost(scan.progress,.5);assert.ok(!root.visible);
 assert.equal(scan.step(.82),true);assert.equal(scene.children.length,1);assert.ok(!root.visible);
 root.visible=true;
 const again=projectVehicle({scene},root);assert.ok(!root.visible);
 assert.ok(again.step(2.18));assert.ok(root.visible);assert.equal(scene.children.length,1);
});

test('长车在窄弯平缓避让，保持起终点与报价，读档可重建同一轨迹',async()=>{
  const {cabPath,rideQuote}=await import('../v2/taxi_route.js');
  const fixed=[[0,0],[0,35],[0,60],[0,90]],ground=()=>2;
  const route={pts:structuredClone(fixed)};
  const railBox=cs=>cs.some(([x,z])=>x> .43&&z>42&&z<51);
  const path=cabPath(route,ground,{railBox});
  const original=cabPath(route,ground);
  const restored=cabPath({pts:JSON.parse(JSON.stringify(path.pts))},ground,{railBox});
  assert.deepEqual(path.obstacles,[]);
  assert.deepEqual(path.pts,fixed);
  assert.deepEqual(path.pose(0),original.pose(0));
  assert.deepEqual(path.pose(90),original.pose(90));
  assert.equal(rideQuote(original.len,2),rideQuote(path.len,2));
  assert.ok(path.pose(45).x<-.74);
  let last=path.pose(0);
  for(let s=.2;s<path.len;s+=.2){
    const p=path.pose(s);
    assert.ok(Math.abs(p.yaw-last.yaw)<.03&&Math.abs(p.x-last.x)<.05);
    assert.deepEqual(p,restored.pose(s));
    const u=Math.sin(p.yaw),v=Math.cos(p.yaw);
    assert.ok(!railBox([[2.64,1.06],[2.64,-1.06],[-2.64,-1.06],[-2.64,1.06]]
      .map(([a,b])=>[p.x+u*a-v*b,p.z+v*a+u*b])));
    last=p;
  }
});

test('护栏横断车道时交给选路器绕行，禁止用大幅瞬移越过障碍',async()=>{
  const {cabPath}=await import('../v2/taxi_route.js');
  const path=cabPath({pts:[[0,0],[0,45],[0,88]]},()=>1,{
    railBox:cs=>cs.some(([,z])=>z>43&&z<48)
  });
  assert.ok(path.obstacles.length>0);
  assert.ok(path.obstacles.every(p=>p.z>40&&p.z<51&&p.y===1));
  almost(path.pose(45).x,0);
});

test('车道中心可以通过时，乘客路线仍会给靠路边的柱脚留出车角空间',async()=>{
  const {cabPath}=await import('../v2/taxi_route.js');
  const supportAt=(x,z,y)=>y<5&&Math.hypot(x-1.95,z-40)<1.33;
  const path=cabPath({pts:[[0,0],[0,40],[0,82]]},()=>2,{supportAt});
  assert.equal(path.obstacles.length,0);
  assert.ok(path.pose(40).x<-.43);
  for(let s=0;s<82;s+=.25){
    const p=path.pose(s),u=Math.sin(p.yaw),w=Math.cos(p.yaw);
    for(const d of [-2.64,0,2.64])for(const r of [-1.06,1.06]){
      assert.ok(!supportAt(p.x+d*u-r*w,p.z+d*w+r*u,p.y+.5));
    }
  }
  almost(path.pose(0).x,0);
  almost(path.pose(82).x,0);
  const bridge=cabPath({pts:[[0,0],[0,82]]},()=>7,{supportAt});
  almost(bridge.pose(40).x,0);
});

test('高架下保留通车空间，窄分隔带改成跨路双柱，避开下层匝道',async()=>{
  const {fitSupports}=await import('../v2/pier_clearance.js');
  const lanes=new Map([['0,0',[[-3,0,3,0],[-3,3,3,3],[-3,-3,3,-3]]]]);
  const rows=[{x:0,z:0,nx:0,nz:1,hw:5.2,cols:[-2.6,2.6],y1:15},{x:36,z:0,nx:0,nz:1,hw:3,cols:[0],y1:9}];
  const out=fitSupports(rows,lanes,()=>2);
  assert.equal(out.stats.moved,1);
  assert.equal(out.stats.portals,1);
  assert.equal(out.rows[0].cols.length,2);
  assert.equal(out.rows[1],rows[1]);
  assert.ok(out.rows[0].cols.every(z=>Math.abs(z)>5.65&&Math.abs(z)<out.rows[0].width/2-1));
  assert.deepEqual(rows[0].cols,[-2.6,2.6]);
  const elevated=fitSupports(rows,lanes,()=>2,()=>true);
  assert.deepEqual(elevated.rows,[rows[1]]);
  assert.equal(elevated.stats.spans,1);
});

test('车道铺满桥下时沿桥面找支撑，保留桥面高程，禁止在不连通的路口落柱',async()=>{
  const {fitSupports}=await import('../v2/pier_clearance.js');
  const grid=new Map([['0,0',Array.from({length:15},(_,i)=>[-2,i-7,2,i-7])]]);
  const original={x:0,z:0,nx:0,nz:1,cols:[0],hw:2,y1:13};
  const r=fitSupports([original],grid,()=>2,null,(p,s)=>s>4?{...p,x:s,y1:13+s*.01}:null);
  assert.equal(r.stats.spans,0);
  assert.equal(r.stats.along,1);
  assert.equal(r.rows.length,1);
  assert.equal(r.rows[0].x,6.5);
  almost(r.rows[0].y1,13.065);
  assert.equal(original.x,0);
});
