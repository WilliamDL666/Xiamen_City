import {wavePic} from './ui_icons.js?v=1012';
import {X,Y,Z,games,buildPark,pads,inside} from './tide_park.js?v=1012';
import {gear} from './sky_gear.js?v=1012';
import {playGame,pilot} from './wave_games.js?v=1012';

// 保留靠南的院落与邻街住宅，只替换园区内部的三间无名小楼。
export function reserveCoast(c){
 const free=(x,z)=>Math.abs(x-X)<101&&Math.abs(z-Z)<44||Math.abs(x-X-29)<6.3&&z>Z+35&&z<Z+96;
 const nt=c.noTree,np=c.noProp;
 c.noTree=(x,z,r)=>free(x,z)||nt?.(x,z,r);
 c.noProp=(x,z)=>free(x,z)||np?.(x,z);
 // 将园内实铺和南侧入园路登记到地面填充层，避免近景花草长进地砖和泳道。
 const rim=[[-98,-42],[98,-42],[98,42],[33,42],[34,59],[34,96],[24,96],[24,59],[21,42],[-98,42]].map(([x,z])=>[x+X,z+Z]);
 c.plazas.push({rings:[rim],ch:'foot',clear:true,bb:[X-98,Z-42,X+98,Z+96]});
 (c.cityHide??=[]).push(...[[6282,-7876],[6369,-7905],[6240,-7911]].map(([x,z])=>({x,z,r:6})));
 c.spots.push({name:'风浪冒险乐园',sub:'枋湖 · 浪花大冲关 / 真人 CS / 飞行',x:X+28,z:Z+59,yaw:Math.PI+.105})
}
const lensRows=[["演武大桥 · 海上双帆",-991,27,1016,-615,118,462,39,"dusk"],["沙坡尾 · 港湾旧城",-782,77,-54,-587,119,464,45,"day"],["海上世界 · 摩天轮",-2284,45,-5387,-1944,39,-5190,39,"dusk"],["鼓浪屿 · 红瓦山海",-2814,114,-161,-765,38,-66,31,"day"],["环岛路 · 蓝调海岸",535,69,1034,-455,92,610,27,"day"],["钟鼓山 · 暮色双塔",-153,175,-855,-675,133,486,24,"dusk"],["东渡 · 港口日落",-1678,111,-4789,-2171,42,-5318,30,"dusk"],["海上地铁 · 追光列车",0,0,0,0,0,0,42,"dusk"]];
const controls=[
 'WASD 移动　鼠标或方向键瞄准　左键 / 空格 发射',
 'W 前进　A / D 横移　空格跳向金圈　转弯自动跟随',
 'WASD 移动　空格起跳　Shift 冲刺　逐个登顶',
 '按目标相对位置选 A 左 / D 右　抓错会下滑一级',
 'W 加速 S 减速　AD 转向　空格升 C 降　穿过金环'
];
const now=()=>localStorage.getItem('wave.personal');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const recs=()=>{try{return JSON.parse(now())||{}}catch{return {}}};
export function makeCoast(c,{setMode,walkAt}){
 const T=c.THREE,k=c.camera,P=c.__P,fx=c.fx.autoRes;
 const hud=document.createElement('div');hud.id='waveHUD';document.body.append(hud);
 let session=null,park=null,near=-1,time=0,tab=0,tip='';
 function ensure(){if(!park)park=buildPark(c);return park}
 const local=(x,z)=>Math.abs(x-X)<102&&Math.abs(z-Z)<50||z>=Z+50&&z<Z+96&&Math.abs(x-X-29)<5;
 const padAt=(x,z)=>{
  if(Math.abs(x-18)<6)for(const d of pads[1]){
   if(Math.max(Math.abs(x-d.x),Math.abs(z-d.z))<d.r)return d.h+.04
  }
  return park?.course.floor(x,z)||.04
 };
 c.surfaces.push((x,z)=>local(x,z)?Y+padAt(x-X,z-Z):null);
 (c.blockers??=[]).push((x,z,y)=>{
  if(!local(x,z)||!park)return false;
  x-=X;z-=Z;
  return y+.59<Y+padAt(x,z)||park.solid.some(d=>y<Y+d.h-.17&&inside(d,x,z))
 });
 const thumb=name=>{
  const id=name==='park'?'s3':name.startsWith('lens')?'t'+name.slice(4):
   name.startsWith('play')?'s'+(4+Number(name.slice(4))):'s'+(9+Number(name.slice(7)));
  return '<img alt="" src="'+wavePic(id)+'">';
 };
 const record=(i)=>{const a=recs()[i];return i===1&&a&&!a.surf?'挑战新版赛道':a?'最佳 '+a.best.toFixed(1)+' 秒':'首胜 ¥'+games[i][4]};
 function quality(){return '<section class="wv-quality"><span>画面清晰度</span>'+['自适应','高清','超清'].map((a,i)=>'<button class="'+(fx.quality===['auto','hd','ultra'][i]?'sel':'')+'" data-wave="quality/'+i+'">'+a+'</button>').join('')+'</section>'}
 function action(){
  return '<div class="wave"><button class="wv-head" data-wave="gate/0">'+thumb('park')+'<strong>风浪冒险乐园</strong><span>湖里 · 枋湖　　到入口 ›</span></button><div class="wv-tabs">'+['乐园挑战','出行装备'].map((a,i)=>'<button class="'+(tab===i?'sel':'')+'" data-wave="tab/'+i+'">'+a+'</button>').join('')+'</div>'+
   (tab?gear.map(([name,n,h],i)=>'<button data-wave="ride/'+i+'">'+thumb('vehicle'+i)+'<div><b>'+n+'</b><small>'+name+' · 试驾</small><small>'+h.split(' · ')[1]+'</small></div><em>驾驶</em></button>').join('')+'<p>在户外可原地使用。高空退出会送回地面。建议先到乐园入口试飞。</p>':
    '<button data-wave="wish/0">'+thumb('park')+'<div><b>童话巡游</b><small>热气球 · 空中烟花 · 餐车</small></div><em>去码头</em></button>'+
    '<button data-wave="wish/1">'+thumb('park')+'<div><b>海风食集</b><small>餐车 · 海盐冰室 · 风铃茶屋</small></div><em>选餐厅</em></button>'+games.map(([name,n],i)=>'<button data-wave="play/'+i+'">'+thumb('play'+i)+'<div><b>'+name+'</b><small>'+n+'</small><small>'+record(i)+'</small></div><em>开玩</em></button>').join(''))+quality()+'<button data-go="lenses">城市摄影机位　›</button></div>'
 }
 function lenses(){return '<div class="wave"><p>实景取景灵感 · 游戏内预设视角<br>滚轮调焦，空格存入相册，Esc 回到原位。</p>'+lensRows.map(([name,,,,,,,,tod],i)=>'<button class="wv-lens" data-wave="view/'+i+'">'+thumb('lens'+i)+'<div><b>'+name+'</b><small>'+(tod==='dusk'?'推荐日落':'推荐晴天')+' · '+(i===7?'列车追拍':'自由微调')+'</small></div></button>').join('')+quality()+'<button data-go="photos">查看我的相册　›</button></div>'}
 Object.assign(c.phonePages??={},{action:{title:'风浪乐园 · 装备',html:action},lenses:{title:'厦门 · 城市机位',html:lenses}});
 function page(name){if(!c.phoneUI.open)c.phoneUI.toggle(true);c.phoneUI.page=name;c.phoneUI.render()}
 document.addEventListener('click',ev=>{
  const b=ev.target.closest?.('[data-wave]');if(!b)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  const [a,i]=b.dataset.wave.split('/');let n=+i;
  if(a==='tab'){tab=n;page('action')}
  else if(a==='quality'){fx.setQuality(['auto','hd','ultra'][n]);c.phoneUI.render()}
  else if(a==='leave')exit();
  else if(a==='again'){exit();start('play',n)}
  else start(a,n)
 },true);
 function available(){
  return !session&&!c.fishing?.busy?.()&&!c.myboat?.busy?.()&&!c.sport?.busy?.()&&!c.trade?.busy?.()&&!c.parks?.riding&&!c.parks?.game&&!c.atlas?.panel?.open&&!c.garage?.hasPassenger?.()&&!c.taxi?.busy&&!window.__v2?.ride?.R?.job&&!c.cutscene&&!c.islandStudio&&!c.photo?.on&&!c.work?.cur?.()&&!c.indoor?.state?.()?.on&&!c.ticketUI?.isOpen&&!c.metroRide?.R?.aboard&&!c.metroRide?.R?.trip&&!c.taxi?.riding&&!c._cable?.ride&&!c.hospital?.inside?.()&&!c.living?.visible
 }
 function exit(){
  let s=session;if(!s)return;
  session=null;
  if(s.kind==='view'&&c.photo?.on)c.photo.close();
  if(c.cutscene===tick)c.cutscene=null;
  s.rail?.leave();
  if(s.kind==='view'){c.setTod(s.tod);Object.assign(P,s.back)}
  else if(s.kind==='ride'){
   const g=c.ground(P.x,P.z);
   const floor=c.pedFloor(P.x,P.z,g+1);
   if(g>.45&&floor>0&&!c.blocked(P.x,P.z,floor))walkAt(P.x,P.z,P.yaw);
   else Object.assign(P,s.back)
  }else Object.assign(P,s.back);
  c.scene.remove(s.group);
  const owned=new Set();
  s.group.traverse(o=>{if(o.userData.disposeRig)owned.add(o)});
  s.group.traverse(o=>{
   for(let a=o;a;a=a.parent)if(owned.has(a))return;
   if(!o.isSprite)o.geometry?.dispose();for(let m of [o.material].flat())if(m){m.map?.dispose();m.dispose()}
  });
  for(const o of owned)o.userData.disposeRig();k.fov=s.fov;k.updateProjectionMatrix();document.exitPointerLock?.();
  hud.innerHTML='';hud.className='';document.body.classList.remove('wave-running');c.clearLifeKeys?.();tip='';
  if(s.fromFly&&s.kind==='view'){setMode('fly');const v=window.__v2;v.controls.target.copy(s.target);k.position.copy(s.pos);k.quaternion.copy(s.rot);k.fov=s.flyFov;k.updateProjectionMatrix()}
 }
 function handleView(s,id){
  let [label,x,y,z,u,v,w,fov,tod]=lensRows[id];
  s.site=label;c.setTod(tod);P.yaw=P.pitch=0;
  let base=0;
  if(id===7){
   s.rail=c.metroRide.coast();
   const a=s.rail.locate(.44);
   x=a.x+a.c*81+a.sn*61;y=a.y+12;z=a.z-a.sn*81+a.c*61;
   u=a.x;v=a.y+1.6;w=a.z
  }
  s.fovNew=fov;
  s.step=dt=>{
   if(s.rail){base+=dt;const a=s.rail.locate(.44+.033*Math.sin(.34*base));u=a.x;w=a.z}
   P.yaw+=(s.down('ArrowLeft')-s.down('ArrowRight'))*dt*.24;
   P.pitch=clamp(P.pitch+(s.down('ArrowUp')-s.down('ArrowDown'))*dt*.22,-1,1);
   k.position.set(x,y,z);k.lookAt(u,v,w);k.rotation.reorder('YXZ');k.rotation.y+=P.yaw;k.rotation.x+=P.pitch;
   k.fov=s.fovNew;k.updateProjectionMatrix();
   if(s.rail)s.rail.draw() 
  };
  s.step(0);c.photo.open();
  if(!c.photo.on){exit();return}
  hud.className='lens-mode';hud.textContent=label+'　·　方向键微调　滚轮变焦　空格拍照　Esc 返回'
 }
 function start(kind,id){
  if(!available()){c.toast('现在不能切换','请先结束当前活动，回到户外');return false}
  const fromFly=c.getMode()==='fly',target=window.__v2?.controls?.target.clone(),pos=k.position.clone(),rot=k.quaternion.clone(),flyFov=k.fov;
  if(c.phoneUI.open)c.phoneUI.toggle(false);
  if(c.getMode()!=='walk')setMode('walk');
  if(c.getMode()!=='walk')return false;
  if(kind==='wish'){
   ensure();walkAt(X+12.33,Z+32,Math.PI/2);
   if(+id===1){c.fairRide.guide(4);return true}
   c.toast('云端码头','按 F 登上热气球 · V 切换视角');
   return true
  }
  if(kind==='gate'||kind==='play'){
   ensure();let [,,x,z]=kind==='play'?games[id]:[0,0,28,58];
   walkAt(X+x,Z+z+1,Math.PI+(kind==='gate'?.105:0));P.pitch=kind==='gate'?.143:0;
   if(kind==='gate'){c.toast('风浪冒险乐园','到各区门架按 F 开玩，手机可选装备');return true}
  }
  const back={x:P.x,y:P.y,z:P.z,yaw:P.yaw,pitch:P.pitch,vy:0,air:false};
  const s=session={kind,id,back,fromFly,target,pos,rot,flyFov,tod:c.getTod(),fov:k.fov,group:new T.Group(),keys:new Set(),tap:new Set(),
   down:key=>+s.keys.has(key),hit:key=>s.tap.has(key)};
  c.scene.add(s.group);c.clearLifeKeys?.();tip='';c.cutscene=tick;tick.focusCamera=true;
  try{
   if(kind==='view'){handleView(s,id);return !!session}
   k.fov=id===0&&kind==='play'?74:59;k.updateProjectionMatrix();
   let name=kind==='ride'?gear[id][1]:games[id][0];
   const help=kind==='play'?controls[id]:'W/S 油门　A/D 转向　Shift 加速　'+(id?'空格上升 C 下降':'空格刹车')+'　V 换视角';
   document.body.classList.add('wave-running');hud.className='driving';
   hud.innerHTML='<article><b>'+name+'</b><span></span><button data-wave="leave">Esc 退出</button></article><aside>'+help+'</aside><output></output>'+(kind==='play'&&!id?'<i></i>':'');
   const line=hud.querySelector('span'),pop=hud.querySelector('output'),dot=hud.querySelector('i');
   let fade=0;
   const result=(win,msg)=>{
    if(s.finish)return;s.finish=true;line.textContent=win?'已完成':'本局结束';pop.textContent='';
    document.exitPointerLock?.();
    const box=document.createElement('section');
    box.innerHTML='<strong>'+(win?'挑战成功':'挑战结束')+'</strong><p>'+msg+'</p><button data-wave="again/'+id+'">再来一局</button> <button data-wave="leave">返回乐园</button>';
    hud.append(box)
   };
   const ui={
    line:(a,green)=>{if(line.textContent!==a)line.textContent=a;if(dot)dot.className=green?'target':''},
    effect:a=>{pop.textContent=a;fade=.78},
    lose:a=>result(false,a),win:t=>{
     const r=recs(),d=Math.floor((c.game.clock?.()||0)/1440);
     let prev=r[id],money=prev?(prev.day===d?0:Math.round(games[id][4]/2)):games[id][4];
     r[id]={best:Math.min(t,id===1&&!prev?.surf?1e6:prev?.best??1e6),day:d,...(id===1?{surf:true}:{})};
     try{localStorage.setItem('wave.personal',JSON.stringify(r))}catch{money=0}
     if(money)c.wallet.add(money,'风浪乐园 · '+name);
     result(true,t.toFixed(1)+' 秒　'+(money?'奖金 ¥'+money:'本日已领奖')+'<br>'+record(id))
    }
   };
   if(kind==='ride'&&id===3)P.y+=24; 
   if(kind==='ride'&&id===2)P.y+=1.32;
   if(kind==='play'&&id===1)s.course=park.course;
   const update=kind==='play'?playGame(c,s,id,ui):pilot(c,s,id,ui);
   s.step=dt=>{if(s.finish){s.celebrate?.(dt)}else{update(dt);pop.style.opacity=clamp((fade-=dt)*5,0,1)}};
   s.step(0);
   return true
  }catch(e){exit();c.toast('暂时无法进入',e.message);console.error('风浪乐园',e);return false}
 }
 function tick(dt){
  const s=session;if(!s)return;
  let n=Math.max(1,Math.ceil(dt/.025));
  for(let i=0;i<n;i++){s.step(dt/n);s.tap.clear()}
  k.updateMatrixWorld()
 }
 function key(e){
  const s=session;
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,[contenteditable]'))return false;
  if(!s){
   if(near<0||e.code!=='KeyF'||e.repeat||c.phoneUI?.open||!available()||c.getMode()!=='walk'||Math.hypot(P.x-X-games[near][2],P.z-Z-games[near][3])>5)return false;
   start('play',near)
  }else{
   if(s.kind==='view'&&/^(Digit[1-4]|Space|KeyG|KeyK|Escape|KeyV|KeyO)$/.test(e.code))return false;
   if(e.code==='Escape')exit();
   else if(s.finish&&e.code==='Enter'){exit();start('play',s.id)}
   else {s.keys.add(e.code);if(!e.repeat)s.tap.add(e.code)}
  }
  e.stopImmediatePropagation();e.preventDefault();return true
 }
 addEventListener('keyup',e=>session?.keys.delete(e.code),true);
 addEventListener('blur',()=>{session?.keys.clear();session?.tap.clear()});
 addEventListener('wheel',e=>{
  if(!session?.site)return;
  e.stopImmediatePropagation();e.preventDefault();session.fovNew=clamp(session.fovNew+Math.sign(e.deltaY)*2,14,82)
 },{capture:true,passive:false});
 c.renderer.domElement.addEventListener('pointerdown',e=>{
  if(session?.kind==='play'&&!session.id&&e.button===0)session.fire=true
 });
 c.onFrame.push(dt=>{
  time+=dt;
  const dist=Math.hypot(k.position.x-X,k.position.z-Z);
  if(dist<820&&!park)ensure();
   if(park){park.root.visible=dist<1340;if(park.root.visible)park.animate(time,session?.run,dist>=444)}
  if(session)return;
  near=-1;if(dist<158&&c.getMode()==='walk'&&!c.phoneUI.open&&available())near=games.findIndex(([,,x,z])=>Math.hypot(P.x-X-x,P.z-Z-z)<4.8);
  const text=near<0?'':'F　参加 '+games[near][0];
  if(text!==tip){tip=text;hud.className='sign';hud.textContent=text}
 });
 c.action={key,start,exit,page,quality,get active(){return !!session},get cameraSite(){return session?.site},get info(){return session&&[session.kind,session.id,!!session.finish]}}
}
