import {roadStory} from './road_story.js?v=956';
// 只在玩家车辆实际产生位移时结算。探路、脱困、换车、相机检测都只问 touch，不产生冲量。
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const fade=t=>{const x=clamp(t);return x*x*(3-2*x);};
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const radius=p=>.29*(p.sc||1)+.51*(p.impact?.down||0);
function gap(px,pz,x,z,s,c,L,W){
  const a=px-x,b=pz-z;
  const f=Math.abs(a*s+b*c)-L,u=Math.abs(a*c-b*s)-W;
  // 车内也保留深度符号。重叠后往车身中心走时距离更小，往外倒车才能脱离。
  if(f<0&&u<0){const d=Math.max(f,u);return -d*d;}
  return Math.max(0,f)**2+Math.max(0,u)**2;
}
export function pedestrianImpacts(ctx,peds){
  const active=new Set(),story=roadStory(ctx);
  let vehicle,lock=0;
  const level=(p,y)=>Math.abs((p.y??p.p?.y??ctx.ground(p.x,p.z))-y)<1.38;
  function touch(p,x,z,s,c,L,W,y){
    return Math.abs(p.x-x)<L+W+1&&Math.abs(p.z-z)<L+W+1&&level(p,y)&&gap(p.x,p.z,x,z,s,c,L,W)<radius(p)**2;
  }
  function prepare(S,V,kind,dt){
    if(!dt||!S.on||vehicle?.kind!==kind||Math.hypot(S.x-vehicle.x,S.z-vehicle.z)>5)lock=0;
    vehicle={S,V,kind,x:S.x,z:S.z};
    lock=Math.max(0,lock-dt);
    return story?.tick(dt)||lock>0;
  }
  // 矩形圆角扫掠。优先取最先接触者，初始已重叠只准向外脱离。
  function sweep(S,x,z,yaw,travel,V){
    const length=Math.abs(travel);
    if(!S.on||length<1e-6)return null;
    const L=V.hl,W=V.hw,dy=delta(yaw,S.yaw),s=Math.sin(S.yaw),c=Math.cos(S.yaw);
    const n=Math.max(1,Math.ceil((length+Math.abs(dy)*L)/.15)),range=length+L+W+1;
    let first=n+1,contact=null;
    for(const p of peds){
      if(Math.abs(p.x-S.x)>range||Math.abs(p.z-S.z)>range||!level(p,S.y))continue;
      const r=radius(p)**2,start=gap(p.x,p.z,S.x,S.z,s,c,L,W);
      for(let j=1;j<=n&&j<first;j++){
        const t=j/n,a=S.yaw+t*dy,u=S.x+(x-S.x)*t,v=S.z+(z-S.z)*t;
        const d=gap(p.x,p.z,u,v,Math.sin(a),Math.cos(a),L,W);
        if(d>=r||start<r&&d>=start)continue;
        first=j;contact={p,initial:start<r,clear:(j-1)/n,dx:(x-S.x)/length,dz:(z-S.z)/length};
        break;
      }
    }
    return contact;
  }
  function apply(contact,S){
    const {p,initial,dx,dz}=contact, speed=Math.abs(S.v);
    if(initial||!S.on||speed<.35||lock>0||p.impact||p.avoidRepeat||!level(p,S.y))return false;
    const side=(p.x-S.x)*dz-(p.z-S.z)*dx>=0?1:-1;
    const strength=clamp(speed/15),heavy=speed>=3.6;
    const fall=heavy?.49:.3,rest=heavy?1.06+strength*1.55:0;
    const stand=fall+rest+(heavy?1.25:.59),end=stand+(heavy?4.3:.95);
    const k=Math.min(7.1,.48+speed*.62);
    p.impact={dx,dz,vx:k*(dx+side*.19*dz),vz:k*(dz-side*.19*dx),
      side,heavy,fall,rest,stand,end,t:0,down:0,phase:heavy?'fall':'stumble',
      yaw:Math.atan2(-dx,-dz)};
    active.add(p);
    p.pauseUntil=0;p.hurry=false;p.y??=S.y;
    lock=heavy?1.05+strength*.48:.46;
    S.pitch+=Math.sign(S.v)*(.024+.047*strength);
    S.roll+=side*.025*strength;
    S.bump=.1+.15*strength;
    ctx.fieldAudio?.shot?.('step2',.18+.2*strength,.76);
    if(!heavy||!story?.start())ctx.toast?.(heavy?'行人摔倒了，已紧急制动':'行人踉跄了一下，已刹车',heavy?'请停车，等对方起身、让出道路。':'请减速，注意避让行人。');
    return true;
  }
  function moving(p){
    const a=p.impact;if(!a)return 1;
    if(a.t<a.stand)return 0;
    return a.heavy?.36+.4*fade((a.t-a.stand)/(a.end-a.stand)):.8;
  }
  function carGap(x,z,p){
    if(!vehicle)return Infinity;
    const {S,V}=vehicle;
    if(!S.on&&!ctx.drive?.parked||Math.abs(x-S.x)>V.hl+2||Math.abs(z-S.z)>V.hl+2||!level(p,S.y))return Infinity;
    return gap(x,z,S.x,S.z,Math.sin(S.yaw),Math.cos(S.yaw),V.hl,V.hw);
  }
  function approaching(x,z,p){
    const d=carGap(x,z,p);
    return d<.34**2&&d<carGap(p.x,p.z,p)-1e-8;
  }
  // 动画在原来的道路、天桥或台阶上恢复。横向滑移受到地形边界、固定障碍和车辆限制。
  function advance(p,dt,x,z,y,oldS){
    const a=p.impact;
    if(!a){
      if(p.avoidRepeat&&carGap(p.x,p.z,p)>.76**2)p.avoidRepeat=false;
      if(p.y!=null&&approaching(x,z,p)){
        p.s=oldS;p.dir*=-1;return p.y;
      }
      p.x=x;p.z=z;return y;
    }
    const prev=a.t;a.t+=dt;
    const {t,heavy,fall,rest,stand,end}=a;
    a.down=fade(t/fall)*(1-fade((t-fall-rest)/(stand-fall-rest)));
    a.phase=t>=end?'walk':t>=stand?(heavy?'limp':'walk'):!heavy?'stumble':t<fall?'fall':t<fall+rest?'fallen':'rise';
    if(!heavy)a.down*=.22;
    let u=p.x,v=p.z,h=p.y;
    if(prev<stand){
      const damp=heavy?3.6:6.2,decay=Math.exp(-damp*dt),k=(1-decay)/damp;
      u+=a.vx*k;v+=a.vz*k;a.vx*=decay;a.vz*=decay;
    }else{
      const d=Math.hypot(x-p.x,z-p.z);
      const k=Math.min(1,dt*(heavy?1.18:1.56)/Math.max(d,.0001));
      u+=(x-p.x)*k;v+=(z-p.z)*k;
      if(k<1&&d>1.4)p.s=oldS;
    }
    if(t>=stand&&(a.evade||approaching(u,v,p))){
      // 司机一直踩着油门，车头可能已占住原路。先沿车身侧移，再回到人行线。
      const {S,V}=vehicle,si=Math.sin(S.yaw),co=Math.cos(S.yaw);
      const r=(p.x-S.x)*co-(p.z-S.z)*si;
      if(!a.evade)a.evade=Math.abs(r)>.08?Math.sign(r):a.side;
      const shift=dt*1.1*a.evade;
      u=p.x+shift*co;v=p.z-shift*si;
      if(Math.abs(r)>V.hw+.65||!S.on)a.evade=0;
    }
    const onDeck=p.p.y!=null||p.p.ys;
    const gy=onDeck?y:ctx.ground(u,v)+.15;
    const blocked=gy<.6||Math.abs(gy-h)>.52||ctx.blocked?.(u,v,gy);
    if(blocked||approaching(u,v,p)){
      a.vx=a.vz=0;p.s=oldS;
      if(t>=stand&&!a.turn){p.dir*=-1;a.turn=true;}
    }else{p.x=u;p.z=v;h=gy;}
    if(t>=end&&Math.hypot(p.x-x,p.z-z)<.05){
      // 恢复后要走出车身范围才能再次触发，持续踩油门不会循环碰撞。
      p.avoidRepeat=carGap(p.x,p.z,p)<.76**2;active.delete(p);delete p.impact;
    }
    return h;
  }
  function avoidTraffic(c,length){
    if(!active.size)return false;
    for(const p of active){
      const x=p.x-c.x,z=p.z-c.z;
      if(Math.abs(x)>16||Math.abs(z)>16||Math.abs(p.y-ctx.ground(c.x,c.z))>1.55)continue;
      const s=Math.sin(c.yaw),k=Math.cos(c.yaw),ahead=x*s+z*k;
      if(ahead>0&&ahead<length/2+2.1+c.v*.34&&Math.abs(x*k-z*s)<1.35+radius(p))return true;
    }
    return false;
  }
  return {leave:()=>story?.close(),touch,prepare,sweep,apply,moving,advance,avoidTraffic,remove:p=>active.delete(p)};
}

// 以髋关节为支点先屈膝、向后坐倒，再以手臂支撑起身。骨骼属于近景池，下一帧从 pose() 的基础姿势开始。
export function impactPose(p,r,baseYaw){
  const a=p.impact;
  const {t,heavy,stand,end,side}=a;
  r.hips.rotation.x=0;
  if(t>=stand){
    if(heavy&&t<end){
      const weight=1-fade((t-stand)/(end-stand)),limp=.5+.5*Math.sin(p.s*6.2);
      const i=side===1?1:0;
      r.hips.position.y-=.053*limp*weight;
      r.spine.rotation.x+=.23*weight;r.spine.rotation.z=side*(.11+.1*limp)*weight;
      r.legs[i].rotation.x-=.19*weight;r.knees[i].rotation.x+=.32*weight;
      r.arms[i].rotation.x=-.43*weight;r.elbows[i].rotation.x=-.92*weight;
    }
    return baseYaw;
  }
  const down=a.down;
  const brace=heavy?Math.sin(Math.PI*down):down*4;
  // 以骨盆带动裙摆、腰带，腿和躯干再相对骨盆反向折叠。
  const hip=r.hips.rotation.x=-1.39*down-.38*brace;
  r.hips.position.y+=(.185-r.hips.position.y)*down-.073*brace;
  r.spine.rotation.set(-1.41*down+.2*brace-hip,side*.13*brace,side*.12*down);
  r.head.rotation.set(.29*down+.22*brace,side*.16*down,0);
  for(let i=0;i<2;i++){
    const sign=i===1?1:-1;
    r.legs[i].rotation.set(-1.58*down-.62*brace-hip,0,sign*.19*down);
    r.knees[i].rotation.x=(i===0?.41:.68)*down+1.12*brace;
    r.feet[i].rotation.x=.22*down;
    r.arms[i].rotation.set(-.45*brace+.23*down,0,sign*(.26+1.04*brace+.62*down));
    r.elbows[i].rotation.x=-.31-.5*brace+.12*down;
  }
  const turn=fade(t/.28)*(1-fade((t-stand+.48)/.48));
  return baseYaw+delta(a.yaw,baseYaw)*turn*(heavy?1:.36);
}
