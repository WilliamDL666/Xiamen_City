// 椰风寨海滩体验车。沿用步行的碰撞、镜头、骨骼、触摸方向和切换模式时还车的逻辑。
import {makeIslandRide} from './island_rides.js?v=1012';

export function makeIslandRental(ctx,root,camp){
  const T=ctx.THREE, angle=root.rotation.y, sin=Math.sin(angle), cos=Math.cos(angle);
  const {x:ox,z:oz}=root.position;
  const world=(s,t)=>[ox+cos*s+sin*t,oz-sin*s+cos*t];
  const local=(x,z)=>[(x-ox)*cos-(z-oz)*sin,(x-ox)*sin+(z-oz)*cos];
  function park(v){
    v.root.position.set(v.s,ctx.ground(v.x,v.z),v.t);
    v.root.rotation.set(0,-Math.PI/2,0);
    v.steer.rotation.y=0;
    for(const w of v.wheels)w.rotation.set(0,0,0);
  }
  function station(s,t,quad,title){
    const [x,z]=world(s,t), v=makeIslandRide(T,quad);
    const handle=new T.Object3D();
    handle.position.set(0,quad?.118:.116,-.053);
    v.steer.add(handle);
    Object.assign(v,{s,t,x,z,quad,title,handle});
    root.add(v.root);
    park(v);
    return v;
  }
  const fleet=[station(-9,38,false,'海风电动车'),station(-16,60,true,'沙滩摩托')];
  let riding=null, savedBike=null, speed=0, turn=0, edge=false;
  const limbs=new Map();
  const active=()=>!!riding;
  const state=()=>({active:active(),vehicle:riding?.title||null,speed,edge,
    at:riding?[riding.root.position.x,riding.root.position.z]:null});

  // 近车时才接管 F。对话、手机、传送与其他车辆优先。
  function offer(){
    const p=ctx.__P;
    if(!p||ctx.getMode()!=='walk'||ctx.cutscene||p.air||p.jT||ctx._ferry?.ride)return;
    const v=riding||(!ctx.sharedBike?.active&&fleet.find(a=>
      (p.x-a.x)**2+(p.z-a.z)**2<2.35**2&&Math.abs(p.y-a.root.position.y)<1.2));
    return v&&!ctx.bikeBusy?.()&&!ctx.avatar?.busy?.()?v:null;
  }
  const prompt=document.createElement('div');
  prompt.className='panel xprompt';
  prompt.style.cssText='display:none;cursor:pointer;pointer-events:auto';
  prompt.innerHTML='<kbd>F</kbd><div><span></span><small></small></div>';
  const title=prompt.querySelector('span'),hint=prompt.querySelector('small');
  document.body.appendChild(prompt);
  let label='';
  function show(v){
    const text=!v?'':!riding?'免费骑'+v.title:
      (edge?'请掉头':'停稳后还车')+' · '+Math.round(speed*3.6)+' km/h';
    if(text===label)return;
    label=text;
    prompt.style.display=text?'flex':'none';
    title.textContent=text;
    hint.textContent=!riding?'椰风寨 · 海滩内骑行，随处归还':edge?
      '已到边界或前方有障碍 · A / D 转向':'W 加速 · A / D 转向 · S / 空格刹车';
  }

  function mount(v){
    const p=ctx.__P,{x,z}=v,y=ctx.bikeFloor(x,z,p.y);
    if(Math.abs(p.y-y)>.65||ctx.bikeHole(x,z)||ctx.blocked(x,z,y)){
      ctx.toast('请从平地靠近车位');return;
    }
    riding=v;
    speed=turn=0;
    edge=false;
    Object.assign(p,{x,z,y,yaw:angle-Math.PI/2});
    // 主循环原本只认 sharedBike 的几个钩子；租用期间临时代理，释放时原样交还。
    savedBike=ctx.sharedBike;
    ctx.sharedBike=controller;
    show(v);
    ctx.toast('已骑上'+v.title,'沿海滩自由骑行 · 按 F 归还，车会回到租车点');
  }
  function release(manual=false){
    if(!riding)return;
    const v=riding,p=ctx.__P;
    if(manual){
      if(speed>.65)return ctx.toast('请先停稳','按住 S 或空格刹车');
      // 车回租车点；还车处靠近车位时，先将人放在车身外侧。
      if((p.x-v.x)**2+(p.z-v.z)**2<1.55**2){
        const [x,z]=world(v.s,v.t+(p.z>=v.z?1.44:-1.44));
        Object.assign(p,{x,z,y:ctx.ground(x,z)});
      }
      ctx.toast('已归还'+v.title,'车辆已回到椰风寨租车点');
    }
    for(const [leg,{order,foot,roll}] of limbs){leg.rotation.order=order;foot.rotation.z=roll;}
    limbs.clear();
    park(v);
    if(ctx.sharedBike===controller)ctx.sharedBike=savedBike;
    savedBike=riding=null;
    speed=turn=0;
    edge=false;
    show(null);
  }
  function action(){
    const v=offer();
    if(v)riding?release(true):mount(v);
  }
  function key(e){
    if(e.code!=='KeyF'||e.defaultPrevented||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||
       e.target?.isContentEditable||!offer())return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if(!e.repeat)action();
  }
  prompt.addEventListener('click',action);
  window.addEventListener('keydown',key,true);
  (ctx.fTake||=[]).push(()=>!!offer());

  // 只开放沙地与滨海绿带，避开西侧水线、咖啡店、路牌与另一辆车。
  function clear(s,t){
    return !camp?.blocked(s,t,.82)&&s>=-238&&s<=158&&t>=32&&t<=Math.min(67.5,65+(s+238)*.07)&&
      !(s>-4.2&&s<12.2&&t>37.6&&t<53.4)&&
      (s-4)**2+(t-36.3)**2>2.6**2&&
      (s-17.47)**2+(t-52.89)**2>2.37**2&&
      (s+9)**2+(t-35.86)**2>1.89**2&&
      (s+16)**2+(t-62.51)**2>1.89**2&&
      (s-20)**2+(t-55)**2>1.65**2&&
      !fleet.some(v=>v!==riding&&(s-v.s)**2+(t-v.t)**2<2.15**2);
  }
  function motion(p,dt,keys){
    const brake=keys.KeyS||keys.ArrowDown||keys.Space||ctx.bikeBusy();
    const gas=keys.KeyW||keys.ArrowUp, max=riding.quad?11:7.8;
    speed=T.MathUtils.clamp(speed+dt*(brake?-11:gas?(riding.quad?5:3.8):-1.9),0,max);
    const input=Number(!!(keys.KeyA||keys.ArrowLeft))-Number(!!(keys.KeyD||keys.ArrowRight));
    turn+=(input-turn)*Math.min(1,dt*11);
    p.yaw+=turn*dt*(2.12-.94*speed/max);
    const d=speed*dt,x=p.x+d*Math.sin(p.yaw),z=p.z+d*Math.cos(p.yaw);
    if(d&&(!clear(...local(x,z))||ctx.ground(x,z)<.77)){
      edge=true;speed=0;return 0;
    }
    if(d||input)edge=false;
    return d;
  }
  function sync(p,dt){
    if(!riding)return;
    const {root:bike,steer,wheels}=riding;
    const [s,t]=local(p.x,p.z),a=bike.position;
    const d=Math.hypot(s-a.x,t-a.z);
    if(d>3||Math.abs(p.y-a.y)>1.2)return release();
    if(!clear(s,t)){
      // 主循环沿墙单轴滑动时也不跨过限制区。
      [p.x,p.z]=world(a.x,a.z);p.y=a.y;
      speed=0;edge=true;
    }else{
      if(d<speed*dt*.2){speed=0;edge=true;}
      a.set(s,p.y,t);
    }
    const steerAngle=.33*turn;
    bike.rotation.set(0,p.yaw-angle,riding.quad?0:-.014*speed*turn,'YXZ');
    steer.rotation.y=steerAngle;
    for(const w of wheels){
      w.rotation.set(w.rotation.x+d/w.userData.radius,w.userData.front?steerAngle:0,0,'YXZ');
    }
  }
  function pose(body,holder,p){
    const {quad,seat,handle,steer}=riding;
    const u=body.userData, y=seat[1]+(quad?.049:.065),z=seat[2]+.038;
    u.pose?.('bike',0,turn*.55);
    const height=y-u.legs[0].parent.position.y*body.scale.y;
    holder.rotation.y=p.yaw;
    holder.position.set(p.x+z*Math.sin(p.yaw),p.y+height,p.z+z*Math.cos(p.yaw));
    body.position.y=0;
    // 双脚静放在各自踏板，按腿长反解髋、膝、踝；握把随方向转动。
    for(let i=0;i<2;i++){
      const leg=u.legs[i];
      if(!u.pose){leg.rotation.x=-1.1;continue;}
      const knee=leg.children[0],foot=knee.children[0];
      const a=Math.abs(knee.position.y),b=Math.abs(foot.position.y);
      const forward=((quad?.106:.177)-z-.046)/body.scale.z, down=(y-(quad?.344:.286)-.112)/body.scale.y;
      const side=(quad?.31:.115)/body.scale.x-Math.abs(leg.position.x);
      if(!limbs.has(leg))limbs.set(leg,{order:leg.rotation.order,foot,roll:foot.rotation.z});
      const k=(down*down+side*side+forward*forward-a*a-b*b)/(2*a*b);
      knee.rotation.x=Math.acos(T.MathUtils.clamp(k,-1,1));
      leg.rotation.set(-Math.atan2(forward,Math.hypot(down,side))-
        Math.atan2(b*Math.sin(knee.rotation.x),a+b*Math.cos(knee.rotation.x)),
        0,(i?1:-1)*Math.atan2(side,down),'ZXY');
      foot.rotation.x=-(leg.rotation.x+knee.rotation.x);
      foot.rotation.z=-leg.rotation.z;
    }
    u.grip?.(handle,true,steer.rotation.y);
  }
  const controller={get active(){return !!riding;},get speed(){return speed;},motion,sync,pose,release};
  (ctx.onFrame||=[]).push(()=>{
    if(riding&&(ctx.getMode()!=='walk'||ctx.cutscene||ctx._ferry?.ride))release();
    show(offer());
  });
  return {active,state,release};
}
