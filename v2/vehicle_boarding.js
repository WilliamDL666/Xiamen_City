import * as T from 'three';
import {driverArc} from './vehicle_arc.js?v=1012';
import {mountBike,stepAt} from './cycle_fit.js?v=1012';
import {walkActor} from './shop_walk.js?v=1012';
import {approach} from './vehicle_approach.js?v=1012';

const mix=(a,b,t)=>a+(b-a)*t;
const sat=x=>Math.min(1,Math.max(0,x));
const ramp=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const arc=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const Y=new T.Vector3(0,1,0), down=new T.Vector3(0,-1,0);
const snapshot=cam=>({p:cam.position.clone(),q:cam.quaternion.clone(),f:cam.fov});
// 绕着车拍，镜头的朝向和位置沿同一个方向旋转。
// 对侧上车会在 ±π 一带停留好几帧，保留连续方位角，避免视线忽然反转。
export function sweep(ctx,root,start,model,via=0,follow=false){
  const blocked=ctx.camBlocked||ctx.blockedB||ctx.blocked;
  const origin=new T.Vector3(),ray=new T.Vector3(),eye=new T.Vector3();
  const yawQ=new T.Quaternion();
  root.getWorldPosition(origin);
  const local=root.worldToLocal(start.p.clone()),hw=model?.hw||.37,hl=model?.hl||.98,h=model?.h||1.35;
  const cockpit=Math.abs(local.x)<hw+.06&&Math.abs(local.z)<hl+.08&&local.y<h+.16;
  const from=Math.atan2(start.p.x-origin.x,start.p.z-origin.z);
  const r0=Math.hypot(start.p.x-origin.x,start.p.z-origin.z);
  let angle=from,seconds=0;
  return (cam,time,min,cap)=>{
    if(cockpit||time>=cap){
      cam.updateProjectionMatrix();return true;
    }
    if(follow)root.getWorldPosition(origin);
    const end=Math.atan2(cam.position.x-origin.x,cam.position.z-origin.z);
    angle=arc(angle,end,1);
    if(!seconds&&via&&Math.abs(angle-from)>2.69){
      // 尾部绕行的人从车尾跟，车头绕行则相反。
      const mid=Math.cos((from+angle)*.5-root.rotation.y);
      if(mid*via<0)angle-=Math.sign(angle-from)*Math.PI*2;
    }
    const d=angle-from;
    seconds||=Math.min(cap,Math.max(min,Math.abs(d)*.44,start.p.distanceTo(cam.position)*.071));
    const w=ramp(0,seconds,time);
    if(w<1){
      const a=from+d*w,r1=Math.hypot(cam.position.x-origin.x,cam.position.z-origin.z);
      const r=mix(r0,r1,w);
      eye.set(origin.x+Math.sin(a)*r,mix(start.p.y,cam.position.y,w),origin.z+Math.cos(a)*r);
      // 高顶车和长轴车的外接矩形随方位变化，给近镜头预留空间。
      const localA=a-root.rotation.y;
      const safe=Math.min((hw+.28)/Math.max(.01,Math.abs(Math.sin(localA))),
                          (hl+.32)/Math.max(.01,Math.abs(Math.cos(localA))));
      if(r<safe){
        eye.y+=Math.max(0,h+.36-eye.y)*ramp(.04,.48,safe-r);
      }
      if(blocked){
        const base=origin.y+Math.min(1.33,h*.76);
        for(let i=1;i<=24;i++){
          ray.set(origin.x,mix(base,eye.y,i/24),origin.z);
          ray.x+=(eye.x-origin.x)*i/24;ray.z+=(eye.z-origin.z)*i/24;
          if(!blocked(ray.x,ray.z,ray.y))continue;
          const ratio=Math.max(0,(i-1.33)/24);
          eye.x=mix(origin.x,eye.x,ratio);eye.z=mix(origin.z,eye.z,ratio);
          if(r*ratio<safe)eye.y=Math.max(eye.y,origin.y+h+.36);
          break;
        }
      }
      cam.position.copy(eye);
      cam.quaternion.premultiply(yawQ.setFromAxisAngle(Y,-d))
        .slerp(start.q,1-w).premultiply(yawQ.setFromAxisAngle(Y,d*w));
      cam.fov=mix(start.f,cam.fov,w);
    }
    cam.updateProjectionMatrix();
    return w>=1;
  };
}

// 交接时采用玩家自己的跟车距离和步行视角。驾驶室用关门动作做切点，不让镜头穿过车顶。
export function handoff(ctx,start,mode,root,model){
  const go=sweep(ctx,root,start,model);
  const duration=mode==='drive'?.59:.46;
  let elapsed=0;
  ctx.transferView=(cam,dt)=>{
    if(ctx.getMode()!==mode || ctx.cutscene){ctx.transferView=null;return}
    elapsed+=dt;
    const fov=mode==='drive'?62:70;
    cam.fov=fov;
    if(go(cam,elapsed,duration,mode==='drive'?.59:1.04))ctx.transferView=null;
  };
}

function view(ctx,cam,root,model,via,actorStart){
  const start=snapshot(cam),aim=new T.Vector3(),pos=new T.Vector3(),ray=new T.Vector3();
  const blocked=ctx.camBlocked||ctx.blockedB||ctx.blocked;
  // 若原视点正贴着玩家（第一人称，或身后是墙），直接切到门侧机位，
  // 防止拉远的头几帧从眼睛内部向外拍到头发和眼球的背面。
  const close=actorStart&&Math.hypot(start.p.x-actorStart.x,start.p.z-actorStart.z)<1.62&&Math.abs(start.p.y-actorStart.y)<2.92;
  const go=close?null:sweep(ctx,root,start,model,via);
  let distance=1;
  return function shoot(cx,cy,cz,tx,ty,tz,fov,t,dt){
    root.updateWorldMatrix(true,false);
    root.localToWorld(aim.set(tx,ty,tz));
    root.localToWorld(pos.set(cx,cy,cz));
    let k=1;
    if(blocked)for(let i=2;i<=12;i++){
      ray.lerpVectors(aim,pos,i/12);
      if(blocked(ray.x,ray.z,ray.y)){k=Math.max(.34,(i-1.3)/12);break}
    }
    distance=Math.min(k,distance+dt*.94);
    cam.position.lerpVectors(aim,pos,distance);
    cam.position.y+=Math.min(1,(1-distance)*2.1);
    cam.lookAt(aim);cam.fov=fov+(1-distance)*25;
    if(go)go(cam,t,.51,1.57);else cam.updateProjectionMatrix();
  };
}

export function revealShot(ctx,api,actor){
  const {drive,camera:cam,P}=api, root=drive.vehicle==='bike'?drive.bike:drive.car;
  const m=drive.activeModel;
  const shot=view(ctx,cam,root,m),size=m?.hl??1, r=Math.max(4.59,2.72*size);
  const origin=snapshot(cam);
  const dx=drive.S.x-P.x,dz=drive.S.z-P.z;
  const facing=Math.atan2(dx,dz),range=Math.hypot(dx,dz);
  const k=actor.userData.look||{};
  actor.scale.set(k.w||1,k.k||1,k.w||1);
  actor.position.set(P.x,P.y,P.z);
  actor.userData.pose?.('idle',0);
  const player=root.worldToLocal(actor.position.clone());
  const bias=range<6?Math.max(.035,Math.min(.38,(2.49-size)*.252)):0;
  const from=ctx.avatar?.mesh?.visible?ctx.avatar.mesh.rotation.y:P.yaw;
  let time=0;
  return (u,dt)=>{
    time+=dt;
    actor.rotation.y=arc(from,facing,ramp(0,.42,time));
    actor.userData.pose?.('idle',time);
    const a=.59+.73*ramp(0,1,u);
    const high=(m?.h||1.42)*.54;
    shot(Math.sin(a)*r,1.22+high+.4*Math.cos(u*3),Math.cos(a)*r,bias*player.x,high+.12*bias,bias*player.z,39+6*bias,time,dt);
    actor.visible=range<18&&cam.position.distanceTo(actor.position)>1.93;
    if(u>=1){
      actor.visible=false;P.yaw=facing;P.pitch=-.035;
    }
    return origin;
  };
}

// 手臂的上臂和前臂按实时骨长解算，先够外把手，开门时跟着门尾移动。
function reach(r,i,goal,w){
  if(w<=0)return;
  const a=r.arms[i],b=r.elbows[i],arm=b.position.length(),fore=r.hands[i].position.length()+.053;
  const target=a.parent.worldToLocal(goal).sub(a.position),len=Math.max(.08,Math.min(arm+fore-.002,target.length()));
  const axis=target.clone().normalize(),bend=down.clone().addScaledVector(axis,-axis.dot(down)).normalize();
  const x=(arm*arm-fore*fore+len*len)/(2*len);
  const elbow=axis.clone().multiplyScalar(x).addScaledVector(bend,Math.sqrt(Math.max(0,arm*arm-x*x)));
  const q=new T.Quaternion().setFromUnitVectors(down,elbow.clone().normalize());
  a.quaternion.slerp(q,w);
  const end=target.sub(elbow).normalize().applyQuaternion(q.invert());
  b.quaternion.slerp(q.setFromUnitVectors(down,end),w);
}

// 主驾驶与网约车后座共用动作。局部坐标按乘车侧镜像，车门实际铰链和座位决定前后位置。
export function transferMotion(ctx,root,actor,{rider,model,cycle=false,exit=false,passenger=false,start,done,cam=ctx.camera}){
  const side=passenger?-1:1, door=cycle?null:model?.doors?.[passenger?'rr':'fl'];
  root.updateWorldMatrix(true,true);
  const local=obj=>root.worldToLocal(obj.getWorldPosition(new T.Vector3()));
  const seat=rider?local(rider):new T.Vector3(.35,.04,-.28);
  const atSeat=rider?.scale.clone()||new T.Vector3(.94,.94,.94);
  const h=model?.h||1.45, hl=model?.hl||(cycle?.95:2.2), hw=model?.hw||(cycle?.35:.93);
  const hinge=door&&local(door);
  const edge=hinge?Math.abs(hinge.x):hw;
  const liftDoor=!!door?.userData.openAxis&&Math.abs(door.userData.openAxis.x)>.5;
  const lockZ=cycle?seat.z:seat.z+.09;
  const entryZ=cycle?seat.z-.04:Math.min(lockZ,(hinge?.z??lockZ+1)-.7);
  const boarding=cycle&&stepAt(rider,hw);
  const plan=driverArc(hinge,door?.userData.handhold,hw,liftDoor,side);
  const stand=boarding||plan?.start||[cycle?hw+.34:Math.max(hw+.38,edge+.52),entryZ-(cycle?.04:liftDoor?.17:.37)];
  const P=new T.Vector3(start.x,start.y,start.z),p=root.worldToLocal(P.clone());
  const profile=actor.userData.look||{},scale=new T.Vector3(profile.w||1,profile.k||1,profile.w||1);
  const path=approach([p.x*side,p.z],stand,hw,hl);
  const via=!exit&&path.length>3?path.sample(path.length*.52)[1]:0;
  const shot=view(ctx,cam,root,model,via,exit?null:P);
  const velocity=path.length>4?3.52:2.46;
  const walkT=exit?0:Math.max(.18,Math.min(3.25,path.length/velocity+.12));
  const openT=cycle?.34:plan?.78:.55,seatT=boarding?(model?.vehicleId==='moto_sport'?1.19:1.04):cycle?.88:plan?1.12:.94,closeT=cycle?.25:plan?.384:.51;
  const duration=walkT+openT+seatT+closeT+.24;
  const baseYaw=root.rotation.y, standYaw=boarding?-1.12:cycle?-.20:plan?.standYaw??-.74;
  const rig=actor.userData.rig, ref=rider?.userData.rig;
  const world=(x,y,z)=>root.localToWorld(new T.Vector3(side*x,y,z));
  const finishPoint=()=>{
    for(const [dx,dz] of [[cycle?.9:.69,-.12],[.48,-.12],[.22,-.46],[.10,0],[.23,.54],[.7,.14]]){
      const q=world(stand[0]+dx,0,stand[1]+dz);
      if(!ctx.blocked?.(q.x,q.z,q.y+.56))return q;
    }
    return world(stand[0],0,stand[1]);
  };
  const end=finishPoint(),endLocal=root.worldToLocal(end.clone());
  const contact=new T.Vector3();
  const nearHand=side>0?1:0,insideHand=1-nearHand;
  const wheel=!cycle&&!passenger&&model?.steer?local(model.steer):null;
  let handle,pull,rim;
  if(door){
    // 网约车接客时门可能已经打开，先在关门坐标里记录外把手和内拉手。
    const saved=door.quaternion.clone();
    door.quaternion.copy(door.userData.q0);
    door.updateWorldMatrix(true,false);
    const belt=Math.max(.68,Math.min(1.17,h*.55));
    handle=door.worldToLocal(world(edge+.018,belt,lockZ+.055));
    pull=door.worldToLocal(world(edge-.085,belt-.055,mix(hinge.z,lockZ,.62)));
    if(plan){
      const marks=door.userData.handhold;
      handle.fromArray(marks.outside);pull.fromArray(marks.pull);rim=new T.Vector3().fromArray(marks.rim);
    }
    door.quaternion.copy(saved);door.updateWorldMatrix(true,false);
  }
  const before=model?.interior?.visible;
  function open(k){
    if(!door)return;
    door.quaternion.copy(door.userData.q0);
    door.rotateOnAxis(door.userData.openAxis||Y,(door.userData.openSign||-1)*k*(plan?.angle??(liftDoor?1.22:1.11)));
    if(model.interior&&!passenger){
      const show=k>.002||!!before;
      if(model.interior.visible!==show){
        model.interior.visible=show;model.saloon?.setInside(show);
        if(model.exteriorSeats)model.exteriorSeats.visible=!show;
      }
    }
    door.updateWorldMatrix(true,true);
  }
  const groundPoint=(x,z)=>{
    const q=world(x,0,z),f=ctx.zhonggu?.floor(q.x,q.z,q.y)??ctx.ground(q.x,q.z);
    if(f>q.y-.08 && f<q.y+.46)q.y=Math.max(q.y,f);
    return q;
  };
  let time=0,walked=0,face=(ctx.avatar?.mesh?.visible?ctx.avatar.mesh.rotation.y:start.yaw)??baseYaw;
  let slammed=false;
  const carRoof=sat((1.72-h)*1.78);
  const ankle=new T.Vector3(),hipPoint=new T.Vector3(),goal=new T.Vector3();
  // 车门下沿在脚底的弧线上。以髋关节为圆心抬腿，脚越过门槛再伸向踏板。
  // 用局部空间计算，坡道、矮车和身高变化时不会直接抬起整个人。
  function clearSill(u){
    const active=1-ramp(.8,.969,u);
    if(cycle||!rig||u<.008||!active)return;
    actor.updateWorldMatrix(true,true);
    const rail=Math.max(.308,Math.min(.734,seat.y+.354));
    for(let i=0;i<2;i++){
      const lead=(i?1:-1)!==side, upper=rig.legs[i],lower=rig.feet[i];
      const parent=upper.parent;
      lower.getWorldPosition(ankle);
      goal.copy(ankle);
      root.worldToLocal(goal);
      const shoe=.112*actor.scale.y;
      const step=lead?ramp(.081,.33,u):ramp(.331,.52,u);
      const over=step*(1-ramp(.056,.452,edge-Math.abs(goal.x)));
      const y=shoe+rail*over;
      if(goal.y>=y)continue;
      goal.y=y;root.localToWorld(goal);
      parent.worldToLocal(ankle);parent.worldToLocal(goal);
      hipPoint.copy(upper.position);
      const yy=ankle.y-hipPoint.y,zz=ankle.z-hipPoint.z;
      const length=Math.hypot(yy,zz);
      if(length<.04)continue;
      const wanted=Math.asin(Math.max(-1,Math.min(1,(goal.y-hipPoint.y)/length)));
      const raise=Math.min(1.26,Math.max(0,wanted-Math.atan2(yy,zz)))*active;
      upper.rotation.x-=raise;
      lower.rotation.x+=raise*.81;
    }
  }
  function mount(u,op,brace){
    actor.userData.pose?.('idle',time*.15);
    const bend=Math.sin(Math.PI*u), lean=ramp(.03,.48,u)*(1-ramp(.54,.97,u));
    const approachYaw=plan?plan.pullYaw(u>0?1:op):standYaw;
    const yaw=cycle?mix(standYaw,0,ramp(0,.7,u)):plan?mix(approachYaw,-1.09,ramp(.01,.32,u))*(1-ramp(.47,.862,u)):mix(approachYaw,.33,ramp(.05,.5,u))*(1-ramp(.54,.98,u));
    const s=ramp(.07,.90,u);
    const point=plan?(u>0?plan.back:plan.pull(op)):stand;
    // 宽车门的下沿会扫到屈起的膝盖。先往车尾多退半步，再将膝盖转向踏板。
    const rear=plan&&!liftDoor ? .406*ramp(1.056,1.387,-door.userData.handhold.end)*
      ramp(.4,.902,op)*(1-ramp(.289,.62,u)):0;
    const x=mix(point[0],seat.x*side,s), z=mix(point[1],seat.z,s)-rear;
    const draw=plan?brace*(1-ramp(.03,.34,u)):0;
    const base=groundPoint(x,z);
    actor.position.lerpVectors(base,world(x,seat.y,z),ramp(.05,.73,u));
    actor.position.y+=cycle?.095*bend:-.038*lean;
    actor.rotation.y=baseYaw+yaw*side;
    actor.scale.lerpVectors(scale,atSeat,ramp(.18,.90,u));
    if(!rig)return;
    if(rig.pack)rig.pack.scale.setScalar(1-.99*ramp(.12,.64,u));
    const settle=ramp(.68,1,u), ready=ramp(.02,.6,u), hips=rig.hips;
    hips.position.y=mix(hips.position.y,ref?.hips.position.y??.55,ready)-(cycle?.012:.065)*lean;
    const squat=plan?plan.crouch*draw:0;
    hips.position.y-=squat;
    rig.spine.rotation.x=mix((cycle?.33:.38+carRoof*.45)*lean+.11*op+.385*draw,ref?.spine.rotation.x??-.07,settle);
    rig.head.rotation.set(mix(.062+(cycle?-.22:.25)*lean,ref?.head.rotation.x??0,settle),-side*.31*lean,0);
    rig.spine.rotation.z=side*(cycle?-.12:-.32)*lean;
    for(let i=0;i<2;i++){
      const sign=i?1:-1,far=sign!==side;
      const stride=cycle?(far?ramp(.01,.63,u):ramp(.36,.95,u)):
        (far?ramp(.01,.62,u):ramp(.315,.826,u));
      const l=rig.legs[i],k=rig.knees[i],foot=rig.feet[i],a=rig.arms[i],b=rig.elbows[i];
      if(boarding){b.rotation.set(0,0,0);k.rotation.set(0,0,0);foot.rotation.set(0,0,0)}
      l.rotation.x=mix(-.055,ref?.legs[i].rotation.x??-1.37,stride)-(far?.26:.18)*bend;
      k.rotation.x=mix(.095,ref?.knees[i].rotation.x??1.02,stride)+bend*(far?.34:.26);
      foot.rotation.x=-(l.rotation.x+k.rotation.x)*.64;
      l.rotation.z=sign*mix(.06,cycle?.22:0,stride)+sign*(cycle&&far?.78:.22)*bend;
      if(plan&&draw>0){
        const flex=Math.acos(Math.max(.4,1-squat/(k.position.length()+foot.position.length())));
        const pace=.191*Math.sin(Math.PI*op*2)*draw*sign;
        l.rotation.x+=-flex+pace;
        k.rotation.x+=flex*2;
        foot.rotation.x-=flex+pace;
      }
      a.rotation.x=mix(.05,cycle?-.82:-.95,ready);
      a.rotation.z=sign*(.15+.16*bend);
      b.rotation.x=mix(-.14,-1,ready);
      if(ref&&settle>0){
        for(const [bone,goal] of [[a,ref.arms[i]],[b,ref.elbows[i]],[l,ref.legs[i]],[k,ref.knees[i]],[foot,ref.feet[i]]])bone.quaternion.slerp(goal.quaternion,settle);
      }
    }
    if(boarding&&mountBike(rider,root,actor,stand,u,op))return;
    if(!cycle&&u>.01&&u<.81){
      actor.updateWorldMatrix(true,true);
      const shoe=rig.feet[side>0?1:0].getWorldPosition(contact);
      actor.position.y+=Math.max(0,base.y+.097*actor.scale.y-shoe.y)*(1-ramp(.47,.81,u));
    }
    clearSill(u);
    if(cycle)return;
    actor.updateWorldMatrix(true,true);
    const hold=ramp(.14,.51,u)*(1-ramp(.91,1,u));
    if(door){
      if(plan){
        const shift=liftDoor?0:ramp(.12,.81,op);
        contact.copy(handle).lerp(rim,shift).lerp(pull,ramp(.16,.49,u));
        door.localToWorld(contact);
        const release=liftDoor?ramp(.04,.43,op):ramp(.33,.59,u);
        const shut=liftDoor?0:ramp(.52,.78,u)*(1-ramp(.52,.99,1-op));
        reach(rig,nearHand,contact,Math.max(brace*(1-release),shut));
      }else{
        contact.copy(handle).lerp(pull,ramp(.12,.48,u));door.localToWorld(contact);
        reach(rig,nearHand,contact,ramp(0,.35,op)*(1-ramp(.11,.376,1-op)*ramp(.76,1,u)*.53));
      }
    }
    if(hold){
      if(wheel){contact.copy(wheel).addScaledVector(Y,.069);contact.x-=.108;}
      else contact.set(seat.x-side*.19,seat.y+.78,seat.z+.404);
      root.localToWorld(contact);
      reach(rig,insideHand,contact,hold);
      if(!door)reach(rig,nearHand,world(seat.x*side+.203,seat.y+.64,seat.z+.3),hold);
    }
  }

  function step(dt){
    time+=dt;
    // 下车只反转开门和落座动作，离车时重新向前迈步。
    const m=time-walkT, body=exit?openT+seatT+closeT-m:m;
    const u=sat((body-openT)/seatT), opening=ramp(plan?.166:0,openT,body);
    const op=opening*(1-ramp(openT+seatT*(plan&&!liftDoor?.713:1),openT+seatT+closeT,body));
    open(op);
    if(!cycle&&!slammed&&time>walkT+openT+seatT+closeT-.045){
      slammed=true;ctx.fieldAudio?.shot('door',.52);
    }
    if(m<0){
      const s=sat(time/walkT), d=path.length*(s+.086*Math.sin(Math.PI*s));
      const [x,z]=path.sample(d),a=path.sample(d-.25),b=path.sample(d+.34);
      const desired=baseYaw+Math.atan2((b[0]-a[0])*side,b[1]-a[1]);
      if(path.length>.065)face=arc(face,desired,1-Math.exp(-dt*15));
      actor.rotation.y=arc(face,baseYaw+standYaw*side,ramp(.64,1,s));
      actor.position.copy(groundPoint(x,z));actor.scale.copy(scale);
      walkActor(actor,d-walked,dt);walked=d;
    }else{
      mount(u,op,ramp(0,.171,body));
      if(exit&&body<(plan?.166:openT)){
        const k=ramp(plan?.166:openT,-.23,body);
        const x=mix(stand[0],endLocal.x*side,k),z=mix(stand[1],endLocal.z,k);
        actor.position.copy(groundPoint(x,z));
        actor.rotation.y=baseYaw+mix(standYaw,-Math.PI/2,k)*side;
        if(rig){
          const stride=Math.sin(Math.PI*k)*.36;
          rig.legs[1].rotation.x+=stride;rig.legs[0].rotation.x-=stride;rig.knees[1].rotation.x+=.27*Math.sin(k*Math.PI);
        }
      }
    }
    actor.visible=true;
    const peek=ramp(-.45,.94,m),tail=ramp(openT+seatT-.14,openT+seatT+closeT+.23,m);
    const range=Math.min(4.6,Math.max(0,path.length-walked));
    const far=exit?0:Math.min(1,range*.39),q=root.worldToLocal(actor.position.clone());
    const spread=plan?ramp(.035,.84,op)*(1-ramp(.19,.856,u)):0;
    const width=plan?Math.max(0,plan.back[0]-1.27):0;
    const cameraX=(cycle?3.57:4.0+Math.max(0,hl-2)*.62)+far*2.2+spread*(.197+.485*width);
    const frameY=cycle?.97:mix(.838,Math.max(.89,.54*h),ramp(.25,.91,u));
    const pan=cycle?.5:1;
    const cz=mix(.35,-1.78,peek)*pan+lockZ+(exit?-.22:-tail*1.8);
    const tx=mix(side*(cycle?.30:.73),q.x,.43*far)+(plan?side*.31*op*(1-ramp(.14,.62,u)):0);
    const tz=mix(lockZ-.09,q.z,.48*far);
    shot((cameraX+tail*(exit?.93:0))*side,1.42+Math.max(0,h-1.4)*.36+.65*far+.42*tail,cz,tx,
      frameY+.11*far,tz,42+far*9+tail*5+spread*1.4,time,dt);
    if(time>=duration){
      actor.visible=false;
      open(0);
      const endPose=[end.x,end.z,baseYaw-Math.PI/2*side,end.y];
      if(!passenger){
        endPose[2]=Math.atan2(root.position.x-end.x,root.position.z-end.z);
        endPose[4]=ctx.avatar?.third() ? .124 : cycle?-.406:-.31;
      }
      done(endPose,snapshot(cam));return true;
    }
    return false;
  }
  step.cancel=()=>{actor.visible=false;open(0)};
  return step;
}
