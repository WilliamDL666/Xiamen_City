// 只为本次接触创建动力学状态。根节点位移由道路约束，骨盆倒转、屈膝和手臂缓冲在局部骨架中求解。
const {sin,cos,abs,min,max,PI,atan2,exp}=Math;
const clamp=(v,a=0,b=1)=>min(b,max(a,v));
const fade=t=>{const h=clamp(t);return h*h*(3-2*h)};
const mix=(a,b,f)=>a+(b-a)*f;
const turn=(a,b)=>atan2(sin(a-b),cos(a-b));
const groundAngle=1.46;
const step=1/120;

export function launch(p,strength){
  const a=p.impact,base=p.bearing??0;
  const dir=atan2(a.vx,a.vz),f=cos(dir-base)>=0?1:-1;
  // 前倾和后仰都沿碰撞方向卸力，从侧边接触时留出侧身滚转，不将人物原地转过半圈。
  const angle=turn(dir+(f<0?PI:0),base),sign=sin(dir-base)>0?1:-1;
  const spin=(1.94+1.85*strength)/Math.sqrt(clamp(p.sc||1,.78,1.2));
  a.response={base,strength,f,sign,turn:angle*.68,roll:-angle*f*.32,
    spin,angle:0,sink:0,vy:-.17-strength*.38,grounded:false,contact:0,
    yaw:base};
}

// 倒下由受力初速度和重力驱动。脚下支点消失后，髋部以重力加速，落地只保留小部分反弹速度。
export function integrate(a,dt){
  const b=a.response,prev=a.t;
  if(a.heavy&&!b.grounded){
    let clock=prev;
    for(let left=dt;left>1e-8;){
      const h=min(step,left);
      b.spin+=h*(12.8*sin(b.angle)-1.09*b.spin);
      b.angle+=h*b.spin;
      b.vy+=9.81*h;b.sink=max(0,b.sink+b.vy*h);
      if(b.sink>.548){b.sink=.548;b.vy=-abs(b.vy)*.13}
      left-=h;clock+=h;
      if(b.angle>=groundAngle){
        b.grounded=true;b.contact=b.spin;
        const shift=clock-a.fall;
        a.fall=clock;a.stand+=shift;a.end+=shift;
        b.angle=groundAngle;
        break;
      }
    }
  }
  a.t+=dt;
  const t=a.t,u=fade((t-a.fall-a.rest)/(a.stand-a.fall-a.rest));
  if(a.heavy){
    const since=max(0,t-a.fall);
    if(b.grounded){
      b.sink=.548-.016*abs(sin(since*19))*exp(-9*since);
      b.angle=groundAngle-.023*b.contact*abs(sin(since*15))*exp(-8*since);
    }
    a.down=clamp(b.angle/groundAngle)*(1-u);
  }else{
    b.angle=(.14+.41*b.strength)*fade(t/a.fall)*(1-u);
    b.sink=.04*fade(t/a.fall)*(1-u);
    a.down=b.angle/groundAngle;
  }
  const {heavy,fall,rest,stand,end}=a;
  a.phase=t>=end?'walk':t>=stand?(heavy?'limp':'walk'):!heavy?'stumble':!b.grounded?'fall':t<fall+rest?'fallen':'rise';
}

// 首帧从被碰到时的实际手脚姿态开始。骨骼池重新分配时不保留前一个人的姿势。
const joints=r=>[r.hips,r.spine,r.head,...r.legs,...r.knees,...r.feet,...r.arms,...r.elbows];
export function beginContact(p,r,heading){
  const b=p.impact.response;
  if(b.joints)return;
  b.joints=joints(r).map((node,i)=>{
    const v=node.rotation;
    return {x:v.x||0,y:v.y||0,z:v.z||0,vx:0,vy:0,vz:0,rate:i===0?44:i===2?23:i>=9?22:33};
  });
  b.height=r.hips.position.y;
  b.yaw=heading;
  b.last=0;
}

// 衰减弹簧，限制小臂、膝关节反折。各轴在相同的固定子步内积分，降帧不会把关节弹飞。
function spring(q,axis,target,lo,hi,dt){
  const rate=q.rate,velocity='v'+axis;
  let v=q[velocity],x=q[axis];
  for(let left=dt;left>1e-7;){
    const h=min(step,left);
    v+=((target-x)*rate*rate-v*rate*1.54)*h;
    x+=clamp(v,-13,13)*h;
    if(x<lo||x>hi){x=clamp(x,lo,hi);v=0}
    left-=h;
  }
  q[velocity]=v;return q[axis]=x;
}
export function impactPose(p,r,baseYaw){
  const a=p.impact,b=a.response;
  if(!b.joints)beginContact(p,r,baseYaw);
  const dt=clamp(a.t-b.last,0,.18);b.last=a.t;
  const {t,stand,end,heavy,side}=a,{strength,f,sign}=b;
  const late=fade((t-stand+.25)/.52);
  const recovery=fade((t-a.fall-a.rest)/(stand-a.fall-a.rest));
  const down=a.down,fold=heavy?sin(PI*recovery):0;
  const brace=heavy?sin(PI*clamp(b.angle/groundAngle))*(1-recovery):sin(PI*clamp(t/stand));
  const catchHand=heavy?fade((t-.035)/.17)*(1-fade((recovery-.48)/.52)):brace;
  const hit=heavy&&b.grounded?exp(-9*(t-a.fall))*sin((t-a.fall)*19):0;
  const limp=heavy?late*(1-fade((t-stand)/(end-stand))):0;
  const shock=sin(min(1,t/.27)*PI)*(1+strength);
  const gait=sin(p.rp??p.s*p.dir*6.2);
  const pose=joints(r);
  const home=r.hips.position.y;
  function apply(i,x,y=0,z=0){
    const node=pose[i],rot=node.rotation,q=b.joints[i];
    const last=fade((t-end+.34)/.34);
    const elbow=i>=11,knee=i===5||i===6;
    const ax=mix(x,rot.x||0,late),ay=mix(y,rot.y||0,late),az=mix(z,rot.z||0,late);
    const xx=spring(q,'x',ax,elbow?-2.21:knee?0:-2.28,elbow?0:knee?2.23:2.28,dt);
    const yy=spring(q,'y',ay,-1.32,1.32,dt);
    const zz=spring(q,'z',az,-2.42,2.42,dt);
    rot.set(mix(xx,ax,last),mix(yy,ay,last),mix(zz,az,last));
  }
  // 脊柱与骨盆的弯曲分开。起身时先屈上身、再收一条腿到重心下，最后伸膝。
  const pitch=f*b.angle*(1-recovery);
  apply(0,pitch+(f<0?-.38:.26)*fold,0,b.roll*down+sign*.09*fold);
  const recoil=f<0?-.085:-.135;
  apply(1,.16*brace+recoil*down+.62*fold-.12*shock*f+.085*hit+.012*down*sin(t*5),side*(.17*brace+.11*down+.24*fold),sign*(.074*shock+.11*down));
  apply(2,-f*(.29*down+.11*hit)+.19*brace-.12*fold,sign*down*(f===1?.87:.31),-.054*sign*down);
  for(let i=0;i<2;i++){
    const s=i?1:-1,leading=s===sign,load=leading?1:.62;
    const stepBack=heavy?0:sin(clamp(t/stand)*2*PI)*s;
    apply(3+i,(f<0?-.32:-.03)*down-(.48+.39*load)*brace-(leading?1.15:.6)*fold-.26*stepBack,0,s*(.066+.12*down+.11*fold));
    apply(5+i,.092+(f<0?.54:.21)*down*load+.62*brace+(leading?1.04:1.34)*fold+.36*abs(stepBack));
    apply(7+i,(f<0?-.24:.13)*down+.14*fold);
    const reach=f>0?-1.49:.22+.61*fold;
    apply(9+i,.09+catchHand*(reach+load*.13)-.42*shock+.12*hit,sign*.09*down,s*(.22+(.53+.31*load)*catchHand*(1-.48*fold)+.29*brace));
    apply(11+i,-.27-down*(f>0?.69:.035)-.52*fold*load-.32*brace-.17*hit);
  }
  const target=home-b.sink*(1-recovery)-.111*fold;
  r.hips.position.y=max(.096,mix(b.height,target,fade(t/.134)));
  // 放慢恢复后的头几步，最后完全收回控制权给原来的步态。
  if(limp>0){
    const i=side>0?1:0,load=.5+.5*side*gait;
    r.hips.position.y-=.046*limp*load;
    r.spine.rotation.x+=.174*limp;r.spine.rotation.z+=side*(.09+.063*load)*limp;
    r.legs[i].rotation.x-=.15*limp;r.knees[i].rotation.x+=.29*limp;
    r.arms[i].rotation.x=mix(r.arms[i].rotation.x,-.41,limp);
    r.elbows[i].rotation.x=mix(r.elbows[i].rotation.x,-.84,limp);
  }
  const want=t>=stand?(b.pathYaw??baseYaw):b.base+b.turn*(heavy?fade(t/.34):brace*.26);
  b.yaw+=clamp(turn(want,b.yaw),-dt*4.5,dt*4.5);
  return b.yaw;
}

// 每种服装只取一次骨骼外缘的候选顶点，避免每一帧扫描几万点或以统一身高推测落地高度。
const soles=new WeakMap();
function contacts(mesh){
  const {geometry:g}=mesh;
  if(soles.has(g))return soles.get(g);
  const {position:p,skinIndex:id,skinWeight:w}=g.attributes;
  const data=new Map();
  for(let i=0;i<p.count;i++){
    const bone=w.getX(i)>=w.getY(i)?id.getX(i):id.getY(i);
    let row=data.get(bone);
    if(!row){row={value:new Float32Array(26).fill(-Infinity),idx:new Uint32Array(26)};data.set(bone,row)}
    let j=0;
    for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
      if(!x&&!y&&!z)continue;
      const v=x*p.getX(i)+y*p.getY(i)+z*p.getZ(i);
      if(v>row.value[j]){row.value[j]=v;row.idx[j]=i}
      j++;
    }
  }
  const points=[...new Set([...data.values()].flatMap(row=>Array.from(row.idx)))];
  soles.set(g,points);return points;
}
export function landContact(p,actor){
  const {root,mesh,rig}=actor,b=p.impact.response;
  root.updateMatrixWorld(true);
  const pt=b.vertex??=root.position.clone();
  let low=Infinity;
  for(const index of contacts(mesh))low=min(low,mesh.getVertexPosition(index,pt).y);
  const t=p.impact.t,ground=fade(t/.09)*(1-fade((t-p.impact.stand+.16)/.42));
  const correction=clamp(.008-low,-.20,.40);
  rig.hips.position.y=max(.09,rig.hips.position.y+correction*ground);
}
