// 近人尺度的小景。按地点生成，仅在相机靠近时绘制。坐标为沿岸 u，向海 v，y 为实际标高。
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {sandLevel} from './tide_plan.js?v=1012';
import {palm} from './native_grove.js?v=1012';

// 地编 12-18（总策划：第一次靠近时一次建完要 200 多毫秒）：建的时候取地面高度的格点先记下来；构件的逐顶点活分到后面几帧，所有小景合用每帧 3 毫秒，
// 做完才放进场景（远在 400 米外就开建，看不出晚几帧）；人已经在近景范围里（比如传送过来）就当帧做完。一帧最多开建一处。?oldshore 退回原来的一次建完
const OLDSHORE=/[?&]oldshore\b/.test(location.search),slot={t:-1e9,used:0,placed:-1e9};
export function streetscape(ctx,{id,title,at:[X,Z,a],radius,build,labels=8,near=178,horizon=radius+374}){
  const C=Math.cos(a),S=Math.sin(a),local=(x,z)=>[C*(x-X)-S*(z-Z),S*(x-X)+C*(z-Z)];
  const world=(u,v)=>[X+C*u+S*v,Z-S*u+C*v];
  let grid=null;
  const cached=(x,z)=>{const k=(x+50000)*200000+z+50000;let h=grid.get(k);if(h===undefined){h=ctx.ground(x,z);grid.set(k,h);}return h;};
  const land=(u,v)=>{const [x,z]=world(u,v);return Math.max(ctx.ground(x,z),sandLevel(grid?cached:ctx.ground,x,z));};
  const solids=[],floors=[],update=[];
  const stop=(u,v,w,d=w,y0=-100,y1=20)=>solids.push([u,v,w*.5+.17,d*.5+.17,y0,y1]);
  const outside=(x,z)=>Math.abs(x-X)>radius||Math.abs(z-Z)>radius;
  const zones=ctx.streetscapes??={};
  const site=zones[id]={local,world,land,solids,floors};
  (ctx.blockers??=[]).push((x,z,y)=>{
    if(!solids.length||outside(x,z))return false;
    const [u,v]=local(x,z);
    for(const r of solids)if(Math.abs(u-r[0])<r[2]&&Math.abs(v-r[1])<r[3]&&!(y>r[5]||y<r[4]))return true;
    return false;
  });
  ctx.surfaces.push((x,z,y)=>{
    if(!floors.length||outside(x,z))return null;
    const [u,v]=local(x,z);
    let h=null;
    for(const f of floors){const t=f(u,v,y);if(t!=null&&(h==null||t>h))h=t;}
    return h;
  });
  let root,detail,elapsed=0,pend=null;
  function place(lazy){
    root=new T.Group();root.name=title;root.position.set(X,0,Z);root.rotation.y=a;root.userData.noFarCull=true;
    detail=new T.Group();detail.name=title+' · 近景';root.add(detail);site.root=root;
    const q=masonry(ctx,root,title+' · 构筑物',{lazy}),fine=masonry(ctx,detail,title+' · 小件',{lazy});
    const P=ctx.shoreProf,t0=performance.now();
    const signs=labels?prints(root,2,Math.ceil(labels/2)):null;
    if(!OLDSHORE)grid=new Map();
    try{build({q,fine,sign:signs?.plaque,root,detail,land,stop,local,world,floors,update,ctx,site});}finally{grid=null;}
    if(P)P[title]=[Math.round(performance.now()-t0)];
    pend={q,fine,signs,P,t:performance.now()};
    if(!lazy)done();
  }
  function done(){
    const {q,fine,signs,P,t}=pend;pend=null;
    q.finish({shadow:true});fine.finish();signs?.finish();
    ctx.scene.add(root);if(P)P[title].push(Math.round(performance.now()-t));
  }
  (ctx.onFrame??=[]).push(dt=>{
    const p=ctx.camera.position;
    const d=(p.x-X)**2+(p.z-Z)**2;
    const close=d<(radius+near+60)**2,now=performance.now();
    if(!root){
      if(OLDSHORE){if(d>(horizon+31)**2)return;place(false);}
      else{
        if(d>(horizon+400)**2)return;
        if(!close&&now-slot.placed<8)return;   // 同一帧已经有一处开建了，这处下一帧再建
        place(!close);slot.placed=performance.now();
      }
    }
    if(pend){
      if(!close){if(now-slot.t>8){slot.t=now;slot.used=0;}const ms=3-slot.used;if(ms<=0)return;
        const ok=pend.q.drain(ms)&&pend.fine.drain(Math.max(.5,ms-(performance.now()-now)));slot.used+=performance.now()-now;if(!ok)return;}
      done();
    }
    root.visible=d<horizon**2;
    if(!root.visible)return;
    detail.visible=d<(radius+near)**2;
    if(!update.length)return;
    const pos=ctx.getMode?.()==='walk'&&ctx.__P?ctx.__P:p;
    const [u,v]=local(pos.x,pos.z);elapsed+=dt;
    for(const f of update)f(dt,elapsed,ctx.U.uNight.value,u,v);
  });
  return site;
}

// 低矮花境、成组海岸棕榈及掩映在树丛中的步道灯。
export function garden(k,u,v,n=0,h=7,bloom='#e95263'){
  const {q,fine,stop,land}=k,y=land(u,v);
  if(h>0){palm(q,u,y-.18,v,h,n*.35,true);stop(u,v,.29,.29,y-.5,y+h);}
  for(let j=0;j<5;j++){
    const t=j*2.4+n,x=u+Math.cos(t)*.84,z=v+Math.sin(t)*.69,Y=land(x,z)-.09;
    q.orb(x,Y+.32,z,.87,.51+(j%2)*.19,.77,['#447e39','#719c3a','#256948','#517e2e','#819d30'][j],.12,0,t);
    for(let m=0;m<5;m++){
      const a=t+1.28*m,dx=Math.sin(a)*.46,dz=Math.cos(a)*.5,top=Y+.594+(j%2)*.18;
      fine.orb(x+dx,top,z+dz,.183,.137,.162,m%3===0?'#ffaf66':bloom,.27,0,a);
      fine.orb(x+dx*.8,top+.106,z+dz*.8,.075,.077,.091,m%3===0?'#ffed93':'#f37389',.23,0,a);
    }
  }
}
export function bollard(k,x,y,z){
  const q=k.q;
  q.pole(x,y+.027,z,.182,.062,'#605956',.03);
  q.pole(x,y+.394,z,.097,.74,'#185167',.16);
  q.pole(x,y+.736,z,.14,.19,'#fff1c5',1.15);
  q.pole(x,y+.869,z,.172,.094,'#185167',.22,10,.134);
  k.stop(x,z,.2,.2,y-.3,y+1.1);
}
export function bench(k,x,y,z,face=1){
  const {q,fine,stop}=k;
  for(const s of [-1,1]){
    q.box(x+.91*s,y+.18,z,.134,.38,.67,'#274359',.14);
    q.beam([x+.91*s,y+.21,z-.21*face],[x+.91*s,y+.92,z-.348*face],.076,'#274359',.15);
    fine.box(x+.91*s,y+.62,z,.09,.074,.68,'#b67844',.17);
    fine.box(x+.91*s,y+.52,z+.28*face,.06,.22,.06,'#214756',.16);
  }
  for(let j=0;j<6;j++)q.box(x,y+.414,z+face*(j*.109-.28),2.46,.076,.098,j%2?'#c5814f':'#d79e5b',.17);
  for(let j=0;j<3;j++)q.box(x,y+.588+.141*j,z-face*(.227+j*.024),2.46,.119,.065,j%2?'#c38555':'#de9b5e',.14);
  stop(x,z,2.45,.57,y-.49,y+1);
}
