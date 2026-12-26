// 湖里公园游船。厦门晚报 2023-05-02 的黄绿、红黑复古车和蓝白方篷，按游戏人物比例调整船宽。
// https://www.fjdaily.com/app/content/2023-05/02/content_1867078.html
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {WATER} from './northview_plan.js?v=1012';

const PI=Math.PI,cream='#fff4d9',ink='#24313a',chrome='#c7dfde',red='#d43e32';
const fleet=[
  ['#ffbf24','#119374','#d53523'],['#cb332d','#50364e','#d22824'],
  ['#2392d9','#2582cb','#20579a'],['#f9ca36',cream,'#c53325'],['#3ba975','#1eaa92','#185881']
];
function oval(q,x,y,z,r){
  for(let j=0;j<16;j++){
    const p=a=>[x+r*Math.cos(a*PI/8),y+r*Math.sin(a*PI/8),z];
    q.beam(p(j),p(j+1),.076,j%4===2?cream:'#e74925',.22);
  }
}
function boat(q,k){
  const [top,paint,keel]=fleet[k],car=k<2;
  const hull=[[-2.04,.683],[-1.9,.889],[-1.45,.99],[1.14,1.006],[1.84,.844],[2.078,.6]];
  for(const s of [-1,1]){
    for(let j=1;j<hull.length;j++){
      const [z,w]=hull[j-1],[Z,W]=hull[j];
      const part=(from,to,lo,hi,c)=>q.face([[s*w*from,lo,z],[s*W*from,lo,Z],[s*W*to,hi,Z],[s*w*to,hi,z]],c,.216);
      part(.802,1,-.186,.256,keel);
      part(1,.95,.256,.675,paint);
      q.beam([s*w,.251,z],[s*W,.251,Z],.084,ink,.21);
      q.beam([s*w*.95,.664,z],[s*W*.95,.664,Z],.066,car?top:chrome,.241);
    }
    q.box(s*.82,.344,-.058,.15,.191,3.12,paint,.189);
    if(car){
      for(const z of [-1.295,1.247]){
        q.orb(s*.833,.489,z,.22,.353,.524,top,.26,1);
        q.pole(s*1.01,.376,z,.292,.067,ink,.2,16,.292,0,PI/2);
        q.pole(s*1.048,.376,z,.209,.024,cream,.298,14,.209,0,PI/2);
        q.pole(s*1.069,.376,z,.119,.039,chrome,.27,10,.119,0,PI/2);
      }
      q.beam([s*.723,.63,-1.513],[s*.723,1.942,-1.779],.227,top,.255,.315);
      q.beam([s*.725,1.944,-1.77],[s*.725,2.068,-1.458],.196,top,.27);
      q.beam([s*.75,.718,1.186],[s*.75,2,.933],.036,chrome,.29);
      q.box(s*.941,.559,.074,.046,.035,1.39,cream,.252);
    }else{
      for(const z of [-1.265,1.12])q.pole(s*.796,1.34,z,.027,1.41,ink,.205,6);
      for(let j=0;j<13;j++){
        const z=(j-6)*.249,x=s*.982;
        q.face([[x,2.018,z-.126],[x,2.018,z+.126],[x,1.921,z+.114],[x,1.88,z],[x,1.921,z-.114]],top,.262);
      }
    }
    q.beam([s*.906,.899,-1.311],[s*.906,.899,1.157],.036,chrome,.32);
    for(const z of [-1.303,.07,1.15])q.pole(s*.906,.781,z,.018,.23,chrome,.25,5);
    q.box(s*.47,.678,1.944,.25,.087,.098,cream,.37);
    q.box(s*.451,.498,-2.048,.19,.072,.056,red,.35);
    q.box(s*.494,.521,-.443,.628,.141,.583,'#eff0e4',.178);
    q.box(s*.494,.791,-.738,.618,.494,.123,paint,.277,0,-.089);
  }
  q.box(0,.328,-.106,1.76,.118,3.489,cream,.208);
  for(const [z,w,d,h] of [[-1.752,1.548,.57,.727],[1.543,1.534,.773,.784]]){
    q.box(0,h*.55,z,w,h*.78,d,paint,.21);
    q.box(0,h*.94,z,w+.016,.069,d+.036,car?top:paint,.25);
  }
  q.box(0,.388,1.993,1.22,.548,.178,paint,.22);
  q.box(0,.281,2.089,1.25,.068,.055,chrome,.27);
  q.box(0,.322,-2.033,1.33,.56,.063,paint,.23);
  if(car){
    q.box(0,.603,2.062,.74,.411,.1,ink,.215);
    for(let i=-4;i<=4;i++)q.box(i*.075,.621,2.119,.029,.362,.037,chrome,.25);
    q.box(0,.787,1.55,.78,.13,1.03,top,.244);
    q.orb(0,2.035,-.158,1.056,.131,1.915,top,.237,1);
    q.box(0,2.005,-.115,1.728,.08,2.943,top,.26);
  }else{
    q.box(0,2.028,0,1.999,.06,3.25,top,.195);
    q.box(0,1.996,0,1.979,.036,3.232,cream,.225);
  }
  for(const s of [-1,1]){
    q.beam([s*.43,1.979,-1.405],[s*.14,1.66,-1.479],.014,cream,.21);
    q.box(s*.69,1.961,.1,.081,.036,.28,cream,.75);
  }
  oval(q,0,1.431,-1.493,.272);
  q.beam([-.414,.423,.453],[-.414,1.054,.236],.046,ink,.178);
  q.pole(-.414,1.045,.251,.178,.039,ink,.18,9,.178,.416);
}
// 在 4 条不交叠的椭圆线上缓行，朝向取路径切线。夜间停泊在湖面；保留涨落感。
export function lakeBoats(k){
  const {ctx,root,detail,update}=k,tmp=new T.Group(),rafts=[],visitors=[];
  function launch(kind,x,z,rot,ring){
    const id=rafts.length;
    rafts.push({kind,x,z,rot,ring,id});
    if(ring){
      visitors.push({boat:id,x:-.43,y:.272,z:-.473,ry:0,v:[3,11,5,8,12,14][id]});
      visitors.push({boat:id,x:.435,y:.279,z:-.472,ry:0,v:[2,4,1,13,12,9][id]});
    }
  }
  for(let j=0;j<3;j++)launch([0,1,2][j],-93,-19,0,[35,22,j*2*PI/3,.038]);
  launch(3,-82,-61,0,[21,13,1,-.064]);
  launch(0,34,3,0,[33,7,1,-.03]);
  launch(1,85,0,0,[10,7,0,.055]);
  for(let i=0;i<5;i++){
    launch((i+1)%5,-27.42+i*2.628,20.65,PI);
    launch((i+2)%5,-8.58+i*2.628,20.65,PI);
  }
  const fleetMesh=[];
  for(let j=0;j<fleet.length;j++){
    const which=rafts.filter(b=>b.kind===j),q=masonry(ctx,tmp,'游船样船');
    boat(q,j);
    const m=q.finish(),part=new T.InstancedMesh(m.geometry,m.material,which.length);
    part.name='湖里公园 · 游船 '+(j+1);root.add(part);
    part.boundingSphere=new T.Sphere(new T.Vector3(0,WATER,-20),150);
    which.forEach((b,i)=>{b.index=i;b.mesh=part;});fleetMesh.push(part);
  }
  const prop=new T.Object3D(),folk=makeFolk(T).crowd(detail,visitors,'sit');
  const foam=masonry(ctx,tmp,'波纹');
  for(const s of [-1,1])for(let j=0;j<5;j++){
    const z=-2.08-j*.581,x=s*(.684+j*.277);
    foam.face([[x,.031,z],[x+s*.056,.031,z],[x+s*.285,.031,z-.46],[x+s*.223,.031,z-.46]],'#d9fff5',.254);
  }
  const f=foam.finish(),foamMat=f.material;
  foamMat.transparent=true;foamMat.opacity=.53;foamMat.depthWrite=false;
  const ripples=new T.InstancedMesh(f.geometry,foamMat,6);ripples.frustumCulled=false;detail.add(ripples);
  let phase=0,tick=0;
  function move(dt,time){
    const t=ctx.game?.clock?.()??600,running=t%1440>=480&&t%1440<1260;
    if(running)phase+=dt;
    tick-=dt;if(tick>0)return;
    tick=detail.visible ? .016 : .44;
    ripples.visible=running;
    for(const p of rafts){
      let x=p.x,z=p.z,a=p.rot;
      if(p.ring){
        const [w,h,zero,s]=p.ring,u=zero+phase*s;
        x+=w*Math.sin(u);z+=h*Math.cos(u);
        a=Math.atan2(w*Math.cos(u)*s,-h*Math.sin(u)*s);
      }
      prop.position.set(x,WATER+.022*Math.sin(time*1.7+p.id),z);
      prop.rotation.set(.011*Math.cos(time+p.id),a,.015*Math.sin(time*2.4+p.id),'YXZ');
      prop.updateMatrix();
      p.mesh.setMatrixAt(p.index,prop.matrix);
      if(p.ring&&detail.visible){
        ripples.setMatrixAt(p.id,prop.matrix);
        for(let j=2*p.id;j<2*p.id+2;j++){
          const v=visitors[j],u=Math.cos(a),w=Math.sin(a);
          folk.set(j,x+v.x*u+v.z*w,prop.position.y+v.y,z-v.x*w+v.z*u,a,.822);
        }
      }
    }
    for(const m of fleetMesh)m.instanceMatrix.needsUpdate=true;
    if(detail.visible)ripples.instanceMatrix.needsUpdate=true;
  }
  update.push(move);move(0,0);
}
