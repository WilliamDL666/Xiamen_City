import {makeLagoonYacht} from './lagoon_yacht.js?v=1012';

// 椰风寨码头。位置以 s、t 米计，t 轴朝海，船上行走和驾驶共用玩家及摄像机。
export function makeLagoonTrip(ctx){
  if(ctx.lagoonTrip)return ctx.lagoonTrip;
  const T=ctx.THREE, boat=makeLagoonYacht(T,ctx.U?.uNight), root=boat.root;
  const modern=!new URLSearchParams(globalThis.location?.search).has('oldbeach917');
  const theta=.802, c=Math.cos(theta),sn=Math.sin(theta);
  const world=(s,t)=>[7460+c*s+sn*t,-832-sn*s+c*t];
  const [dx,dz]=world(20,132.4), home={s:20,t:142.1,angle:0,speed:0};
  const trip={...home}, local={x:0,z:-7.41,area:'deck'}, held=new Set();
  const spot=new T.Vector3(),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  let aboard=false,anchored=false,driving=false,sleeping=0,warning=0,wet=false,restore=null;
  const msg=(a,b='')=>ctx.toast?.(a,b);
  const storm=()=>!!ctx.weather?.closed?.('sea')||/^(storm|thunder)$/.test(ctx.weather?.get?.()?.kind||'');
  const moored=()=>Math.hypot(trip.s-20,trip.t-142.1)<.25;
  const menu=()=>ctx.phoneUI?.open||ctx.ticketUI?.isOpen||ctx.express?.modal?.();
  const atPier=()=>{
    const p=ctx.__P;
    return p&&!ctx.seaSwim?.active&&ctx.getMode?.()==='walk'&&Math.abs(p.y-1.05)<1.3&&Math.hypot(p.x-dx,p.z-dz)<2.25;
  };
  const status=document.createElement('div');
  status.className='panel';status.style.cssText='display:none;position:fixed;z-index:25;bottom:clamp(110px,17%,150px);left:50%;transform:translateX(-50%);color:#fff;background:rgba(12,40,57,.93);text-align:center;padding:10px 19px;border-radius:14px;border:1px solid #83bcc5;max-width:88vw;pointer-events:none;line-height:1.45;font:600 15px "Microsoft YaHei",sans-serif';
  const head=document.createElement('div'),hint=document.createElement('div');
  hint.style.cssText='font-size:12px;color:#bde0e3;margin-top:4px;font-weight:400';status.append(head,hint);document.body.append(status);
  function show(a='',b=''){
    if(!a){if(status.style.display!=='none')status.style.display='none';return;}
    status.style.display='block';if(head.textContent!==a)head.textContent=a;if(hint.textContent!==b)hint.textContent=b;
  }
  const place=()=>{
    const [x,z]=world(trip.s,trip.t);
    root.position.set(x,0,z);root.rotation.y=theta+trip.angle;
    root.updateMatrixWorld(true);
  };
  place();ctx.scene.add(root);ctx.lagoonHull=root;
  const height=()=>local.area==='cabin'?boat.floor:local.area==='stairs'?1.05-(local.z+5.4)*2.7/4.2:boat.deck;
  function sync(p){
    spot.set(local.x,height(),local.z).applyMatrix4(root.matrixWorld);
    Object.assign(p,{x:spot.x,y:spot.y,z:spot.z,vy:0,air:false,jT:0,land:0});
  }
  function board(swimmer=false){
    if((!swimmer&&!atPier())||menu())return false;
    if(storm()){msg('暴雨暂停出海','放晴后再到栈桥尽头登船');return;}
    ctx.sharedBike?.release?.();
    aboard=true;anchored=driving=false;held.clear();
    Object.assign(local,{x:0,z:-7.48,area:'deck'});
    const p=ctx.__P;sync(p);p.yaw=root.rotation.y;p.pitch=-.12;
    msg('已登艇','沿两边走到驾驶台，或沿中央楼梯下舱');
    return true;
  }
  // 只在停稳的后甲板开放侧梯。下水时船保持原航向与位置。
  function swim(){
    if(!aboard||action()!=='leave'||menu()||storm()||Math.abs(trip.speed)>.1)return;
    if(!ctx.infStamina?.on?.()&&ctx.game?.S.st<10){msg('先恢复体力再下水');return}
    const p=ctx.__P,a=root.rotation.y;
    spot.set(-3.31,0,-7.45).applyMatrix4(root.matrixWorld);
    aboard=false;held.clear();
    if(!ctx.seaSwim?.enterFromBoat(p,spot.x,spot.z,a-Math.PI/2)){
      aboard=true;msg('这里无法下水','请把船移到开阔水域');return;
    }
    anchored=true;trip.speed=0;show();
    msg('已从船尾入水','靠近侧梯按空格登艇，按 R 游回停船处');
  }
  function reboard(){
    if(aboard||!ctx.seaSwim?.active)return false;
    spot.set(-2.87,0,-7.45).applyMatrix4(root.matrixWorld);
    const p=ctx.__P;
    return Math.hypot(spot.x-p.x,spot.z-p.z)<3.65&&board(true);
  }
  function leave(returnToPier=true){
    if(!aboard)return;
    aboard=anchored=driving=false;held.clear();sleeping=0;
    restore?.();restore=null;wet=false;boat.life(0,false);
    Object.assign(trip,home);place();show();
    if(returnToPier&&ctx.__P){
      Object.assign(ctx.__P,{x:dx,y:1.05,z:dz,yaw:theta+Math.PI,pitch:-.04,jT:0,air:false,vy:0,land:0});
      msg('游艇已靠泊','沿栈桥回到椰风寨');
    }
  }
  // 船舷向两头逐渐收窄，逐轴滑动使上楼、绕过舱门和坐垫不会卡角。
  function move(x,z){
    const a=Math.abs(x),zone=local.area;
    if(zone==='deck'){
      if(z< -8.08||z>7.84)return;
      const extent=z< -6.5?2.06:z<4.86?2.56:z<6.23?2.45-(z-4.86)*.54:1.71-(z-6.23)*.79;
      if(a>extent)return;
      if(z> -6.61&&z< -4.82&&a>1.69)return;
      if(z> -5.4&&z< -1.04&&a<.99){
        if(local.z<=-5.4&&a<.69)local.area='stairs';else return;
      }
      if(z>=-2.87&&z<=3.1&&a>1.54&&a<1.93)return;
      if(z>2.57&&z<=3.17&&a<1.94)return;
      if(z>3.8&&z<6.09&&a>1.01&&a<2.11)return;
      if(z>-.02&&z<1.97&&x<-.76&&x> -1.92)return;
      if(z>.42&&z<2.45&&x>.39&&x<1.83)return;
    }else if(zone==='stairs'){
      if(a>.68)return;
      if(z>=-1.2)local.area='cabin';
      else if(z<=-5.4)local.area='deck';
    }else{
      if((modern&&a>1.61&&z<2.35)||a>2.1||z>4.16||(z>2.22&&a>1.81))return;
      if(a<1.11&&z>2.32||a>1.0&&a<1.82&&z>3.57)return;
      if(z< -1.2){if(a>.68)return;local.area='stairs';}
    }
    local.x=x;local.z=z;
  }
  function action(){
    if(!aboard)return atPier()?'board':'';
    if(sleeping)return 'sleep';
    if(driving)return 'stop';
    const {x,z,area}=local;
    if(area==='deck'){
      if(z< -6.42)return 'leave';
      if(x> -1&&x<1.57&&Math.hypot(x-.87,z-1.05)<1.63)return 'helm';
    }
    if(area==='cabin'&&z>1.16&&Math.abs(x)<1.67)return 'bed';
    return '';
  }
  function act(){
    const a=action(),p=ctx.__P;
    if(a==='board')board();
    if(a==='leave')leave();
    if(a==='helm'){
      if(storm()){msg('暴雨暂停出海');return;}
      driving=true;local.x=.87;local.z=1.04;p.yaw=root.rotation.y;p.pitch=-.19;sync(p);
    }
    if(a==='stop'){
      trip.speed=0;driving=false;local.x=.11;local.z=.94;p.pitch=-.11;sync(p);msg('已停船','可下舱休息，或到船尾返回码头');
    }
    if(a==='bed'){
      const r=ctx.game?.sleep?.({lateTod:true});
      if(!r?.ok){msg('暂时无法休息',r?.msg||'稍后再试');return;}
      sleeping=2.25;restore=r.applyTod;local.x=0;local.z=2.05;
      p.yaw=root.rotation.y;p.pitch=-.36;sync(p);
      msg('海上好眠','休息约 '+r.hours+' 小时，体力已恢复');
    }
  }
  const swimKey=document.createElement('button');
  swimKey.type='button';swimKey.textContent='下水游泳';
  swimKey.style.cssText='margin:5px auto 0;padding:7px 16px;border:1px solid #092449;background:#ffcc71;border-radius:12px;color:#16273d;font:700 14px sans-serif;cursor:pointer;touch-action:manipulation';
  swimKey.onclick=e=>{e.stopPropagation();swim()};
  status.append(swimKey);
  status.style.pointerEvents='auto';status.style.cursor='pointer';
  status.addEventListener('click',()=>{if(!menu()&&(!aboard?atPier():!sleeping))act();});
  const isMove=/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/;
  let leavingDeck=false;
  function keydown(e){
    if(leavingDeck&&e.code==='Space'&&e.repeat){
      e.stopImmediatePropagation();e.preventDefault();return;
    }
    if(!aboard&&e.code!=='KeyF')return;
    if(menu()||e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
    const k=e.code;
    if(!aboard&&(!atPier()||ctx.flight?.busy?.()))return;
    if(aboard&&isMove.test(k))held.add(k);
    else if(aboard&&!/^(KeyF|Escape|Space|Digit[1-4])$/.test(k))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.repeat)return;
    if(k==='Escape')leave();
    else if(k==='KeyF')act();
    else if(k==='Space'&&driving)trip.speed=0;
    else if(k==='Space'){
      swim();leavingDeck=anchored;
      if(leavingDeck&&ctx.lagoonKeys)ctx.lagoonKeys.Space=false;
    }
    else if(/^Digit/.test(k))msg('先返回码头','按 Esc 下船后可切换模式');
  }
  addEventListener('keydown',keydown,true);
  addEventListener('keyup',e=>{held.delete(e.code);if(e.code==='Space')leavingDeck=false},true);
  addEventListener('blur',()=>{held.clear();leavingDeck=false});
  const pressed=(k,a)=>!!(held.has(k)||held.has(a)||ctx.lagoonKeys?.[k]||ctx.lagoonKeys?.[a]);
  function steer(dt,f,l,p){
    let speed=trip.speed;
    if(f)speed+=dt*f*(speed*f<0?9:3.2);
    else speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-dt*(1.46+Math.abs(speed)*.16));
    speed=clamp(speed,-3.3,11.7);
    const turn=l*dt*(.22+.32*Math.min(Math.abs(speed)/6,1))*(speed<-.1?-1:1);
    const angle=trip.angle+turn;
    const ns=trip.s+Math.sin(angle)*dt*speed,nt=trip.t+Math.cos(angle)*dt*speed;
    const [ax,az]=world(ns,nt);
    if(nt<142.08||nt>745||Math.abs(ns-20)>480||ctx.ground?.(ax,az)>.45){
      if(warning<=0){msg('已到游览区边缘','转向或倒车驶回开阔海面');warning=3;}
      speed=0;
    }else{trip.s=ns;trip.t=nt;}
    trip.speed=speed;trip.angle=angle;
    p.yaw+=turn;place();
  }
  function walk(p,dt){
    if(!aboard)return;
    if(Math.hypot(p.x-root.position.x,p.z-root.position.z)>17){leave(false);return;}
    if(menu()||sleeping){sync(p);return;}
    const f=+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown');
    const l=+pressed('KeyA','ArrowLeft')-pressed('KeyD','ArrowRight');
    const step=clamp(dt||0,0,.1);
    if(driving)steer(step,f,l,p);
    else if(f||l){
      const a=p.yaw-root.rotation.y,d=step*1.88/Math.hypot(f,l);
      const mx=d*(Math.sin(a)*f+Math.cos(a)*l),mz=d*(Math.cos(a)*f-Math.sin(a)*l);
      move(local.x+mx,local.z);move(local.x,local.z+mz);
    }
    sync(p);
  }
  (ctx.onWalk=ctx.onWalk||[]).push(walk);
  function frame(dt){
    warning-=dt||0;
    swimKey.hidden=!aboard||action()!=='leave'||menu();
    if(!aboard){
      if(anchored&&!ctx.seaSwim?.active){anchored=false;Object.assign(trip,home);place()}
      if(atPier()&&!menu())show(storm()?'暴雨暂停出海':'F  登上游艇','椰风寨  ·  私人栈桥');
      else show();
      return;
    }
    if(ctx.getMode?.()!=='walk'){leave(false);return;}
    if(storm()){
      leave();msg('暴雨暂停出海','游艇已返回椰风寨码头');return;
    }
    wet=local.area==='cabin'||(local.area==='stairs'&&local.z> -3.6);
    boat.life(dt,wet,trip.speed);
    // 外部甲板沿用玩家选择的视角；在楼梯、驾驶室和下舱内缩短镜头，不改个人保存的视角。
    if(driving||local.area!=='deck'||(local.z>-2.96&&local.z<3.38&&Math.abs(local.x)<1.93)){
      const p=ctx.__P;
      ctx.camera.position.set(p.x,p.y+(driving?1.63:1.62),p.z);
      ctx.camera.rotation.set(p.pitch,p.yaw+Math.PI,0,'YXZ');
      if(ctx.avatar?.mesh)ctx.avatar.mesh.visible=false;
    }
    if(sleeping>0){
      sleeping=Math.max(0,sleeping-dt);
      if(sleeping<1&&restore){restore();restore=null;}
      if(!sleeping)ctx.__P.pitch=-.06;
    }
    if(menu()){show();return;}
    const a=action();
    if(a==='stop')show('驾驶中    '+(Math.abs(trip.speed)*1.944).toFixed(1)+' 节   ·   离港 '+Math.round(Math.hypot(trip.s-20,trip.t-142.1))+' 米','W / S 加速倒车    A / D 转舵    空格刹车    F 停船走动    Esc 返港');
    else if(a==='helm')show('F  坐上驾驶座','面向船首  ·  Esc 返回码头');
    else if(a==='bed')show('F  睡觉恢复体力','时间将跳至傍晚或次日早晨');
    else if(a==='sleep')show('海上好眠','舱内休息中');
    else if(a==='leave')show(moored()?'F  从船尾下船':'F  返航并下船','空格从侧梯下水 · 两侧通驾驶台，中央楼梯通住舱');
    else if(local.area==='stairs')show('观海住舱  ↓','沿原路上楼  ·  Esc 返港');
    else show();
  }
  ctx.onFrame.push(frame);
  return ctx.lagoonTrip={root,active:()=>aboard,leave,action,swim,reboard,
    state:()=>({aboard,anchored,driving,sleeping,wet,...trip,...local,y:height(),action:action(),storm:storm()}),
    pier:{x:dx,z:dz,y:1.05,yaw:theta},stats:boat.stat};
}
