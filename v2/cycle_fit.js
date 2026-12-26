// 把手、脚踏和座垫按三台车的实际结构定位。车头仍以原转向柱为轴。
// 留出方向变化时远端手掌的余量，下车过渡和正常骑行共用四个接触点。
import * as T from 'three';

const fittings = new WeakMap();
const Y = new T.Vector3(0,1,0), down = new T.Vector3(0,-1,0);
const clamp = T.MathUtils.clamp, blend = T.MathUtils.lerp;
const ease = (a,b,u) => T.MathUtils.smoothstep(u,a,b);
// 座面高度、中心、脚踏面、握把原始中心、向后上方弯起的尺寸与躯干前倾角。
const profiles = {
  bike:          [.886,-.103, .343,.107,.224, .347,1.08,.46, .099,-.168,.351],
  moto_scooter:  [.849,-.149, .311,.106,.167, .347,.994,.501,.145,-.246,.385],
  moto_sport:    [.967,-.205, .401,.287,.004, .359,1.046,.49,.133,-.204,.704]
};
export function fitTwoWheeler(rider,bar,id){
  if(!rider||!bar||fittings.has(rider)||!profiles[id])return;
  const [deck,seat,floor,fx,fz,x,y,z,dy,dz,lean]=profiles[id];
  const q=bar.quaternion.clone(), rev=q.clone().invert();
  const change=new T.Vector3(0,dy,dz).applyQuaternion(rev);
  // 保持轮叉、表盘、头灯不动，只后掠手柄与外侧的镜座。各车型的几何不共享修改。
  bar.traverse(o=>{
    if(!o.isMesh||!/^(steer__c_(black|frame|grip|trim))/.test(o.name))return;
    const geom=o.geometry.clone(), attr=geom.attributes.position;
    const p=new T.Vector3();
    for(let j=0;j<attr.count;j++){
      p.fromBufferAttribute(attr,j);
      const f=ease(.127,.295,Math.abs(p.x));
      p.addScaledVector(change,f);
      attr.setXYZ(j,p.x,p.y,p.z);
    }
    geom.computeVertexNormals();geom.computeBoundingBox();geom.computeBoundingSphere();
    o.geometry=geom;
  });
  const sport=id==='moto_sport';
  const grip=[-1,1].map(s=>new T.Vector3(s*x,y+dy-bar.position.y,z+dz-bar.position.z).applyQuaternion(rev));
  // 街车的小脚蹬与鞋底宽度一致，保留到地面的离地间隙。
  if(sport){
    const metal=new T.MeshStandardMaterial({color:'#52647a',roughness:.44,metalness:.38});
    const peg=new T.CylinderGeometry(.021,.021,.69,12);
    peg.rotateZ(Math.PI*.5);
    const rod=new T.Mesh(peg,metal);
    rod.name='街车 · 双侧脚蹬';rod.position.set(0,floor-.021,fz);
    rod.castShadow=true;rider.parent.add(rod);
  }
  const data={sport,grip,bar,q,deck,fx,fz,floor,lean,seat};
  fittings.set(rider,data);
  rider.position.set(0,deck+.064-.55*rider.scale.y,seat);
  return data;
}
const axis=new T.Vector3(),bend=new T.Vector3(), dir=new T.Vector3();
const first=new T.Quaternion(),second=new T.Quaternion(),toFoot=new T.Quaternion();
const goal=new T.Vector3(),shift=new T.Vector3(),turnQ=new T.Quaternion(),localQ=new T.Quaternion();
const palms=[-1,1].map(s=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new T.Vector3(0,s,0), new T.Vector3(0,0,-1), new T.Vector3(-s,0,0)
)));
// 按真实骨长解两节链，膝盖前屈，肘关节向下略微外张。
function place(a,b,end,point,sign,knee,w=1,opening=.41){
  if(w<=0)return;
  a.parent.worldToLocal(point);
  axis.copy(point).sub(a.position);
  const l=b.position.length(), r=end.position.length();
  const d=clamp(axis.length(),Math.abs(l-r)+.002,l+r-.001);
  axis.normalize();
  if(knee)bend.set(opening*sign,0,1);
  else bend.set(.28*sign,-1,-.125);
  bend.addScaledVector(axis,-axis.dot(bend)).normalize();
  const mid=(l*l-r*r+d*d)/(2*d);
  dir.copy(axis).multiplyScalar(mid).addScaledVector(bend,Math.sqrt(Math.max(0,l*l-mid*mid)));
  first.setFromUnitVectors(down,dir.multiplyScalar(1/l));
  dir.multiplyScalar(l);
  dir.subVectors(axis.multiplyScalar(d),dir).normalize();
  second.setFromUnitVectors(down,dir.applyQuaternion(toFoot.copy(first).invert()));
  a.quaternion.slerp(first,w);
  b.quaternion.slerp(second,w);
  if(knee)end.quaternion.slerp(toFoot.multiplyQuaternions(first,second).invert(),w);
}

// 先转动车头再求掌心，避免在转向时慢一帧。碰到旧模型时保留原骑姿。
export function ride(rider,steer){
  const fit=fittings.get(rider),r=rider?.userData.rig;
  if(!fit||!r)return false;
  const {bar,q,lean,seat,deck}=fit;
  const yaw=.42*Math.tanh(steer*2.36);
  bar.quaternion.setFromAxisAngle(Y,yaw).multiply(q);
  bar.updateWorldMatrix(true,false);
  rider.position.set(0,deck+.064-.55*rider.scale.y,seat);
  r.spine.rotation.set(lean+.318*Math.abs(yaw),yaw*.52,-steer*.10);
  r.head.rotation.set(-lean+.051,steer*.19,steer*.038);
  rider.updateWorldMatrix(true,true);
  contact(rider.parent,rider,fit,1,1,0);
  return true;
}
function contact(root,actor,fit,u,prep,stand){
  const {grip,bar,sport,fx,floor,fz,seat}=fit;
  const r=actor.userData.rig;
  const shoe=.106*actor.scale.y;
  const level=bar.getWorldQuaternion(turnQ).multiply(localQ.copy(fit.q).invert());
  // 外卖和踏板的空档在前，街车的油箱后才有跨腿的空间。
  for(let i=0;i<2;i++){
    const s=i?1:-1,lead=!i;
    const catchBar=lead?ease(.11,.57,u):prep;
    if(catchBar>0){
      goal.copy(grip[i]).applyMatrix4(bar.matrixWorld);
      // 掌根在握把后侧，手指沿橡胶把套卷下。腕轴与车把一起转动。
      goal.add(shift.set(0,.034,-.056).multiplyScalar(actor.scale.y).applyQuaternion(level));
      place(r.arms[i],r.elbows[i],r.hands[i],goal,s,false,catchBar);
      const wrist=r.elbows[i].getWorldQuaternion(localQ).invert().multiply(level).multiply(palms[i]);
      r.hands[i].quaternion.slerp(wrist,catchBar);
      if(r.fingers)r.fingers[i].rotation.z=-s*1.78*catchBar;
    }
    const takeoff=lead?0:sport?.046:.31,land=lead?.64:sport?.681:.95;
    const lift=ease(takeoff,land,u);
    const pass=Math.sin(Math.PI*lift);
    const wt=ease(0,.145,u);
    if(!wt)continue;
    let x=blend(stand+(lead?-.079:.088),s*fx,lift), y=shoe+floor*lift,z=fz;
    if(sport&&lead){
      // 右脚支撑，另一条腿绕开油箱，自后座上方画一道弧。
      z=blend(seat+.146,fz,lift)-.557*pass;
      y+=.869*pass;
      x-=.112*pass;
    }else{
      y+=.213*pass;
      if(sport)z=blend(seat+.119,fz,lift);
      else z+=.014*pass;
    }
    goal.set(x,y,z).applyMatrix4(root.matrixWorld);
    place(r.legs[i],r.knees[i],r.feet[i],goal,s,true,wt,sport?.82:.42);
  }
}
export function mountBike(rider,root,actor,stand,u,opening){
  const fit=fittings.get(rider);
  if(!fit||!actor.userData.rig)return false;
  const r=actor.userData.rig,sport=fit.sport;
  const k=ease(.085,.81,u), ready=ease(.01,.94,opening);
  const brace=ready*(1-ease(.53,.97,u));
  const step=sport?ease(.052,.413,u):ease(.237,.712,u);
  const q=goal.set(blend(stand[0],0,k),0,blend(stand[1],fit.seat,k)).applyMatrix4(root.matrixWorld);
  actor.position.x=q.x;actor.position.z=q.z;
  const walkHeight=r.hips.position.y*actor.scale.y;
  const feet=blend((.736-.025*ease(0,.19,u))*actor.scale.y,fit.deck+.064,step);
  actor.position.y=q.y+feet-walkHeight+(sport?.096:.046)*Math.sin(Math.PI*(sport?ease(.13,.81,u):step));
  r.spine.rotation.set(blend(.31*ready,rider.userData.rig.spine.rotation.x,k)+(sport?.42:.12)*Math.sin(Math.PI*k),
    blend(-.22*brace,rider.userData.rig.spine.rotation.y,k),blend(.083*brace,rider.userData.rig.spine.rotation.z,k));
  r.head.rotation.set(-r.spine.rotation.x+.053+.087*brace,blend(-.21*brace,rider.userData.rig.head.rotation.y,k),blend(0,rider.userData.rig.head.rotation.z,k));
  actor.updateWorldMatrix(true,true);
  fit.bar.updateWorldMatrix(true,false);
  contact(root,actor,fit,u,ready,stand[0]);
  return true;
}
export function stepAt(rider,hw){
  const fit=fittings.get(rider);
  if(!fit)return null;
  return [hw+.19,fit.sport?fit.seat+.13:fit.fz];
}
