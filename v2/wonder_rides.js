import {PI,TAU,sin,cos} from './wonder_kit.js?v=1012';
import {balloonPier,conveyance,skyBalcony} from './wonder_vehicles.js?v=1012';
import {nearPony,ponyPose,balloonPose,clamp,smooth,procession} from './wonder_motion.js?v=1012';
import {nightShow} from './wonder_fireworks.js?v=1012';
import {sitGuest} from './guest_seat.js?v=1012';
import {openPromenade} from './wonder_play.js?v=1012';
import {fairHUD} from './wonder_hud.js?v=1012';

const areas=['梦幻王国','东方神画','水上乐园','三园广场','风浪冒险乐园'];
const floats=['风铃云舟','飞天锦鲤','王冠蓝鲸','星河云舟','云港飞艇'];
const has=(c,s)=>c.getMode()==='walk'&&!c.cutscene&&!c.parks.game&&!c.parks.riding&&!c.dining&&!c.phoneUI?.open&&s.root.visible;

// 每个分园登记自己的局部坐标。人物脚下保留候乘点，载具与镜头在真实园区运动。
export function wishRides(c){
  const T=c.THREE,cam=c.camera,places=[],keys=new Set(),A=c.atlas;
  const point=new T.Vector3(),front=new T.Vector3(),look=new T.Vector3(),tmp=new T.Vector3();
  const direction=new T.Quaternion();
  let s=null,hud;
  function sound(name='click',gain=.18){c.fieldAudio?.shot(name,gain)}
  function reset(){
    if(!s)return;
    Object.assign(s,{yaw:0,pitch:0,zoom:1})
  }
  function turn(x,y){
    if(!s)return;
    s.yaw-=.0054*x;s.pitch=clamp(s.pitch-.00486*y,-1.023,1.19)
  }
  function zoom(d){
    if(!s)return;
    s.zoom=clamp(s.zoom*Math.exp(d*.001),s.first?.51:.734,s.first?1.28:2.39)
  }
  function hold(k,v){if(v)keys.add(k);else keys.delete(k)}
  const axis=(a,b)=>+keys.has(a)-keys.has(b);
  function press(k){
    if(!s)return;
    const {place:p}=s;
    if(k==='Escape'||k==='KeyF'){
      if(k==='KeyF'&&s.type==='balloon'&&s.k>.024&&!s.landing){
        s.landing=true;hud.say('正在降落 · 再按 F 直接回到码头')
      }else exit();
      return;
    }
    if(k==='KeyV'){s.first=!s.first;s.wide=false;reset();sound()}
    if(k==='KeyR'){s.wide=!s.first&&!s.wide;reset();sound()}
    if(k==='Space'&&s.spark<=0){
      if(!s.night){c.setTod('night');s.night=true;hud.say('夜场烟花 · 离开后恢复原来的时段')}
      const o=p.root.position;
      cam.getWorldDirection(front);
      s.actor.pivot.getWorldPosition(point);
      p.salute??=nightShow(p.kit,true);
      p.salute.shoot(point.x-o.x,point.y-o.y,point.z-o.z,Math.atan2(front.x,front.z));
      sound('click',.24);s.spark=4.72;s.wave=2.12;
    }
    if(k==='KeyC'){
      if(!c.bay?.snap){hud.say('相册正在准备');return}
      c.bay.snap(s.title+' · '+(s.first?'第一人称':s.wide?'全景':'第三人称')+(s.night?' · 夜游':''));
      hud.flash();hud.say('已拍摄 · 在手机相册查看');sound('click',.26)
    }
    hud.update(s,0)
  }
  function key(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return false;
    if(!s){
      if(e.code!=='KeyF'||e.repeat||c.cutscene||A.panel.open||c.phoneUI?.open||c.living?.visible||c.dining||e.target?.matches?.('input,textarea,[contenteditable]'))return false;
      const nearest=A.target();
      if(!nearest?.f?.fairAction)return false;
      e.preventDefault();e.stopImmediatePropagation();nearest.f();return true
    }
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat){hold(e.code,true);press(e.code)}
    return true
  }
  window.addEventListener('keyup',e=>hold(e.code,false),true);
  window.addEventListener('blur',()=>keys.clear());
  function exit(){
    if(!s)return;
    const r=s;s=null;
    keys.clear();c.clearLifeKeys?.();
    if(c.cutscene===tick)c.cutscene=null;
    hud.close();r.actor.release();r.place.salute?.stop();
    if(r.vehicle){
      const v=r.vehicle;
      v.group.position.set(v.x,v.y,v.z);v.group.rotation.set(0,v.yaw,0,'YXZ');v.travel=0;
      if(r.mate)r.mate.row.hidden=false;
    }
    if(r.type==='float')r.base.visible=false;
    if(r.freeBase)r.base.removeFromParent();
    if(r.mode!==c.getTod()&&r.night)c.setTod(r.mode);
    cam.fov=r.fov;cam.near=r.near;cam.updateProjectionMatrix();
    if(c.getMode()==='walk'&&Math.hypot(c.__P.x-r.from.x,c.__P.z-r.from.z)<.4){
      c.__P.yaw=r.from.yaw;c.__P.pitch=r.from.pitch;
    }
    c.toast?.(r.type==='bench'?'起身继续逛':'已返回候乘点',r.area+' · '+r.title)
  }

  function start(p,type,unit,night=false){
    if(s||!has(c,p))return false;
    A.close();document.exitPointerLock?.();c.clearLifeKeys?.();
    hud??=fairHUD(press,hold,turn,zoom);
    const from=c.__P;
    const r={type,place:p,area:areas[p.n],from:{x:from.x,y:from.y,z:from.z,yaw:from.yaw,pitch:from.pitch},
      near:cam.near,fov:cam.fov,mode:c.getTod(),night:c.U.uNight.value>.45,age:0,k:0,high:0,desired:0,life:0,spark:0,wave:0,
      zoom:1,yaw:0,pitch:0,first:false,wide:false,landing:false};
    let seat,yaw=0;
    if(type==='balloon'){
      r.title='星帆热气球';r.vehicle=p.balloon;r.base=r.vehicle.group;
      r.mate=p.kit.balloons[0];r.mate.row.hidden=true;
      seat=[0,.606,-.367];
    }else if(type==='coach'){
      r.title='南瓜马车';r.vehicle=p.coach;r.base=r.vehicle.group;seat=[0,.744,-.274];
    }else if(type==='float'){
      r.title=floats[p.n];r.base=p.balcony??=skyBalcony(p.kit);r.base.visible=true;
      seat=[0,.546,-.166]
    }else{
      r.base=new T.Group();r.freeBase=true;p.kit.root.add(r.base);
      if(type==='horse'){
        r.title=unit.v?'星光旋转木马':'月桂旋转木马';r.horse=unit;
        r.index=nearPony(from.x-p.root.position.x-unit.x,from.z-p.root.position.z-unit.z,p.time);
        seat=[.132,.609,0];yaw=-PI/2;
      }else{
        r.title=unit.title;r.base.position.set(unit.x,unit.h,unit.z);r.base.rotation.y=unit.a;seat=[0,0,0];
      }
    }
    r.actor=sitGuest(c,r.base,seat,yaw);
    s=r;keys.clear();c.cutscene=tick;
    if(night&&!s.night){c.setTod('night');s.night=true}
    hud.open(s);tick(0);sound();return true
  }
  function locate(){
    const {place:p,base:b,type,vehicle:v}=s;
    if(v){
      const q=type==='coach'?p.course.sample(v.travel):balloonPose(v,s.k,s.life,s.high);
      b.position.set(q.x,q.y,q.z);b.rotation.set(q.pitch,q.yaw,q.roll,'YXZ');
      s.altitude=Math.max(0,q.y-v.y);
    }else if(type==='horse'){
      const q=ponyPose(s.index,p.time);
      b.position.set(s.horse.x+q.x,q.y,s.horse.z+q.z);b.rotation.set(0,q.yaw,q.tilt,'YXZ')
    }else if(type==='float'){
      const row=p.kit.airFloat,fish=p.n===1||p.n===2;
      b.position.set(row.x,row.y,row.z);b.rotation.set(0,row.a,0,'YXZ');row.move(b,p.time,row);
      tmp.set((p.n===2?-.107:fish?-.63:-.835)*row.s,(p.n===2?1.332:fish?1.473:2.242)*row.s,0).applyQuaternion(b.quaternion);
      b.position.add(tmp);b.rotateY(PI)
    }
    s.actor.pose(s.age,{horse:type==='horse',lean:-.026*sin(s.age*1.592),pitch:s.pitch+.056,
      turn:clamp(Math.atan2(sin(s.yaw),cos(s.yaw)),-1.18,1.18),wave:smooth(Math.min(s.wave,2.12-s.wave)*2)});
    if(type==='horse'){
      s.actor.grip(0,-.179,.374,.361);
      s.actor.grip(1,.179,.374,.361,1-Math.min(1,s.wave*3))
    }
    s.actor.body.visible=!s.first;
  }
  function camera(){
    const {actor,first,wide,zoom,type,pitch}=s;
    const pony=type==='horse',coach=type==='coach',bench=type==='bench',balloon=type==='balloon';
    actor.pivot.getWorldPosition(point);actor.pivot.getWorldQuaternion(direction);
    front.set(0,0,1).applyQuaternion(direction);
    const yaw=Math.atan2(front.x,front.z)+s.yaw;
    cam.up.set(0,1,0);
    if(first){
      cam.position.copy(point);cam.position.y+=actor.eye+(pony?.142:0);
      cam.position.addScaledVector(front,pony?.137:.083);
      const a=pitch+(pony?-.144:bench?-.147:coach?-.227:type==='float'?-.237:.084);
      const h=yaw+(pony?-.645:coach?-1.552:type==='float'&&s.place.n===2?-.32:0);
      front.set(sin(h)*cos(a),sin(a),cos(h)*cos(a));
      look.copy(cam.position).add(front);cam.fov=clamp((coach?80:pony?86:74)*zoom,36,97);
    }else{
      const a=yaw+(pony?1.873:coach?(wide?-2.171:-1.737):bench?2.739:balloon?(wide?-.56:-.62):wide?.175:-.34);
      const span=zoom*(wide?(balloon?22.76:pony?11.3:coach?9.91:bench?4.8:24.39):
        (balloon?4.793:pony?4.123:coach?7.846:bench?2.867:4.241));
      const elevation=clamp((coach?(wide?.518:.171):wide?.158:pony?.15:bench?.262:.121)-pitch,-.73,1.064);
      point.y+=wide?(balloon?7.36:pony?.27:coach?1.101:bench?.42:-3.6):pony?-.151:coach?.711:bench?.34:.914;
      look.copy(point);
      if(!wide&&type==='float')look.addScaledVector(front,1.221);
      if(balloon){
        // 吊篮占画面侧边，给中心的心形礼花留出视野。近景、全景共用观景方向。
        const slide=(wide?11.86:2.58)*zoom,focus=wide?0:1.221*zoom;
        look.x+=cos(a)*slide+sin(yaw)*focus;
        look.z-=sin(a)*slide-cos(yaw)*focus;
        if(!wide)look.y+=.764;
      }
      if(pony&&wide)look.y+=.96;
      cam.position.set(point.x-span*cos(elevation)*sin(a),point.y+span*sin(elevation),point.z-span*cos(elevation)*cos(a));
      cam.position.y=Math.max(s.place.root.position.y+.39,cam.position.y);
      cam.fov=wide?53:pony?56:coach?55:bench?54:61;
    }
    cam.near=.055;cam.lookAt(look);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  }
  function tick(dt){
    if(!s)return;
    const {x,y,z}=c.__P;
    if(c.getMode()!=='walk'||Math.hypot(x-s.from.x,z-s.from.z)>2.22||Math.abs(y-s.from.y)>5){exit();return}
    const p=s.place;
    s.age+=dt;s.spark=Math.max(0,s.spark-dt);s.wave=Math.max(0,s.wave-dt);p.salute?.tick(dt);
    turn(dt*268*(axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft')),dt*201*axis('ArrowDown','ArrowUp'));
    if(s.type==='balloon'){
      s.k=clamp(s.k+dt*(s.landing?-.203:.129),0,1);
      if(s.landing&&s.k===0){exit();return}
      s.desired=clamp(s.desired+dt*axis('KeyW','KeyS')*7.7,-5.6,19.9);
      s.high+=(s.desired-s.high)*(1-Math.exp(-2.32*dt));
      s.life+=dt*smooth(s.k);
    }else if(s.type==='coach'){
      const v=s.vehicle,dist=p.course.length-v.travel;
      const speed=dist>48?11.6:4.1+7.5*smooth((dist-5)/43);
      v.travel=Math.min(p.course.length,v.travel+dt*speed*smooth(s.age/3.72));
      if(v.travel>=p.course.length){exit();return}
    }
    locate();camera();hud.update(s,dt);
  }
  tick.focusCamera=true;
  c.onFrame.push(()=>{
    if(!s)return;
    if(!s.place.root.visible||c.cutscene!==tick){exit();return}
    // 各园区先算这一帧的转盘位置，随后将乘客定位到同一时刻的鞍座。
    if(s.type==='horse'||s.type==='float')locate();
    camera()
  });
  function menu(p){
    c.parks.keep();
    A.menu(areas[p.n]+' · 云端码头','起飞后可自由环顾。夜场可从吊篮里放烟花，退场时恢复原来的时段。',[
      ['乘热气球 · 即刻起飞',()=>start(p,'balloon')],
      ['热气球 · 夜空烟花',()=>start(p,'balloon',null,true)],
      ['登上'+floats[p.n]+' · 空中巡游',()=>start(p,'float')]
    ])
  }
  function setup(kit,q,block){
    const {n}=kit,site=q.s;
    const p=places[n]={n,kit,root:q.root,site,time:0,links:[]};
    const add=(x,z,label,f,r=2.65,h=.05)=>{
      f.fairAction=true;
      if(site)q.act(x,z,label,f,r,h);
      else c.grounds.gate(q.root.position.x+x,q.root.position.z+z,label,f,r,q.root.position.y+h);
    };
    p.act=add;
    p.stop=block||q.stop;
    const x=n===4?14.75:n===3?23:21,z=n===4?32:n===3?59:site.d-21;
    p.link=(name,x,z,a)=>p.links.push({name,x,z,a});
    p.link('热气球 · 烟花与空中巡游',x-2.42,z,PI/2);
    balloonPier(kit,x,z);
    p.balloon=conveyance(kit,'balloon',x,.257,z,PI,kit.balloons[0].colors);
    p.balloon.n=n;
    p.stop(x,z,2.11,2.09,3);
    for(let j=0;j<4;j++){
      const a=j*PI/2;
      add(x+sin(a)*1.846,z+cos(a)*1.846,'乘热气球 · 云端码头',()=>menu(p),2.915);
    }
    for(const side of [-1,1]){
      const a=side*PI/2;
      q.sign(x+side*1.091,.32,z,1.536,.349,'热气球', '#283359','#fff5cc',a,'SKY BALLOON')
    }
    // 入口沿步行路径设置导向牌，主路中间留空。
    const guideX=n===3?8.44:n===4?20.75:8.63,guideZ=n===3?57:n===4?34.66:z+1.629;
    q.tube(guideX,.061,guideZ,.064,2.123,'#704333',7);
    q.sign(guideX,1.34,guideZ,2.8,.689,n===4?'←  云端码头':'云端码头  →','#313965','#fff2b5',0,'BALLOON');
    p.stop(guideX,guideZ,.233,.229,2.21);
    add(guideX,guideZ,'热气球 · 前往候乘点',()=>go(p,p.links[0]),2.035);
    for(const wheel of kit.turntables||[]){
      const {x,z,v}=wheel;
      p.link((v?'东':'西')+'花亭 · 旋转木马',x+(v?-10.42:10.42),z,v?PI/2:-PI/2);
      for(let j=0;j<18;j++){
        const a=j*TAU/18;
        add(x+sin(a)*9.646,z+cos(a)*9.646,'乘旋转木马',()=>start(p,'horse',wheel),3.096)
      }
    }
    if(kit.coachPier){
      const {x,z,a}=kit.coachPier;
      p.coach=conveyance(kit,'coach',x,2.191,z,-PI/2);
      p.course=procession(T,p.coach,site.plan.lanes[0].points);
      p.link('花园巡游 · 南瓜马车',x-6.649,z+.7,PI/2+.124);
      for(let j=0;j<12;j++){
        const u=a+j*PI/6;
        add(x+sin(u)*6.147,z+cos(u)*5.901,'乘南瓜马车 · 环园巡游',()=>start(p,'coach'),2.815)
      }
    }
    p.rest=(unit,r=1.76)=>add(unit.x,unit.z,unit.title+' · 坐下',()=>start(p,'bench',unit),r,unit.h);
    openPromenade(p);
    kit.animate(t=>{p.time=t});
    return p
  }
  function go(p,L){
    if(!p||!L)return;
    if(p.site)p.site.goto(L.x,L.z,L.a);
    else c.grounds.place(p.root.position.x+L.x,p.root.position.y+.057,p.root.position.z+L.z,L.a);
    c.toast(L.name,'走近按 F 体验')
  }
  function guide(n){
    const p=places[n];
    if(!p)return;
    c.parks.keep();
    A.menu(areas[n]+' · 童话巡游','选一个地点前往，走近按 F 体验。',[
      ...p.links.map(L=>[L.name,()=>go(p,L)]),
      ...p.counters.map(L=>['餐饮 · '+L.name,()=>go(p,L)]),
      ...(n===3?[['梦幻王国 · 南瓜马车',()=>{c.parks.go(0);go(places[0],places[0].links.find(a=>a.name.includes('马车')))}]]:[])
    ],null,()=>p.root.visible&&!s)
  }
  return c.fairRide={places,setup,guide,key,exit,get active(){return !!s},get ride(){return s}}
}
