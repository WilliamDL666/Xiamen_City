import {dessert} from './meal_recipes.js?v=1012';
import {trayKit,clearTray,dishKind} from './table_meals.js?v=1012';
import {sitGuest} from './guest_seat.js?v=1012';
import {mealStats} from './living_core.js?v=1012';
import {dine} from './dining.js?v=1012';
const {PI}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const a=clamp(x);return a*a*(3-2*a)};
const sip=k=>['cup','coco'].includes(k);
const finger=k=>['cone','burger','corn','hotdog'].includes(k);
const sweet=k=>dessert(k)||sip(k)||['cone','cake','fruit','corn'].includes(k);

const css=`
body.mealSession :is(#bar,#where,#hudR,#help,#cross,#qarrow,#waveHUD,#guide,.xprompt,#toast,#speed,#credit,#qdone,#gday,#gstamp,#stCard,#stFade){display:none!important}
#xmSupper{position:fixed;inset:0;z-index:2150;touch-action:none;user-select:none;pointer-events:auto;
  background:linear-gradient(0deg,#2b1c2955,transparent 19% 82%,#2b1c2938);
  font:700 15px/1.43 system-ui,sans-serif;color:#563420;--cream:#fff7eaf7;--orange:#ff742e}
#xmSupper[hidden],#xmSupper [hidden]{display:none!important}
#xmSupper :is(header,nav,article,aside){position:absolute;display:flex;align-items:center;background:var(--cream);
  border:2px solid #ffe1b6;border-radius:23px;padding:9px 13px;box-sizing:border-box;box-shadow:0 4px #66371838,0 7px 23px #1d171d37;gap:10px}
#xmSupper header{top:18px;left:20px;max-width:62vw}
#xmSupper header div{min-width:0}#xmSupper strong{display:block;font-size:19px;font-weight:850}
#xmSupper small{display:block;color:#99542b;font-size:13px}
#xmSupper header em{font-style:normal;border-left:1px dashed #f5b679;padding-left:11px;white-space:nowrap;color:#c34313}
#xmSupper aside{top:18px;right:20px;padding:6px}
#xmSupper button{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;
  padding:11px 14px;min-height:42px;border:1px solid #d88c4d46;border-radius:15px;font:inherit;
  color:#7a431f;background:linear-gradient(#fff4db,#ffe3c1);box-shadow:inset 0 -3px #deaa7146;touch-action:manipulation}
#xmSupper button:focus-visible,#xmSupper button:hover{outline:2px solid #f49152}
#xmSupper button:active{transform:translateY(1px)}
#xmSupper button:disabled{opacity:.58;cursor:default}
#xmSupper button kbd{font:800 12px system-ui;background:#fffbef;color:#734428;padding:2px 5px;box-shadow:0 1px 1px #835c3a66;border-radius:6px}
#xmSupper [data-serve=bite]{font-size:16px;color:white;background:linear-gradient(#ff994e,#f36524);box-shadow:inset 0 -3px #b03e2252}
#xmSupper button[data-picked=yes]{color:white;background:#168274}
#xmSupper nav{left:50%;bottom:20px;width:max-content;max-width:95vw;justify-content:center;flex-wrap:wrap;transform:translateX(-50%);padding:8px;gap:6px}
#xmSupper output{position:absolute;bottom:97px;left:50%;transform:translateX(-50%);max-width:83vw;width:max-content;padding:6px 15px;
  border-radius:22px;text-align:center;color:#fff6d9;background:#392b3edb;font-size:14px}
#xmSupper .pick{position:absolute;pointer-events:none;transform:translate(-50%,-100%);color:#fff;
background:#173744e8;padding:6px 12px;box-shadow:0 3px 10px #192c4344;border:1px solid #fff5;border-radius:18px;font-size:14px}
#xmSupper article{top:15%;left:50%;transform:translateX(-50%);width:min(92vw,335px);flex-direction:column;
  text-align:center;padding:17px 21px;border-bottom:4px solid #edbb78;gap:7px}
#xmSupper article b{font-size:22px;color:#1b8066}
#xmSupper article button{width:100%;background:#158773;color:white}
#xmSupper article span{white-space:pre-line}
@media(max-width:760px),(max-height:520px){
 #xmSupper{font-size:13px}#xmSupper header{top:6px;left:6px;padding:6px 10px;gap:5px}
 #xmSupper header strong{font-size:15px}#xmSupper small{font-size:11px}#xmSupper aside{top:6px;right:6px;gap:4px}
 #xmSupper nav{bottom:8px;padding:5px}#xmSupper button{font-size:13px;padding:7px;min-height:36px}
 #xmSupper kbd{display:none}#xmSupper output{bottom:72px;font-size:11px;max-width:90vw}
}
@media(max-width:422px){#xmSupper header{max-width:59vw}#xmSupper header em{display:none}#xmSupper output{bottom:115px}}
`;

// 柜台走到取餐位置，餐桌直接在空座入席，仍能看见当前店铺和其他客人。
// 每份订单只有食用完成时调用原项目的结算函数。自助餐使用本来已付费的餐盘。
export function tablePlay(c){
 const T=c.THREE,cam=c.camera,A=c.atlas;
 const v=new T.Vector3(),ray=new T.Raycaster();
 let ui,m=null;
 const el=sel=>ui.querySelector(sel);
 function label(sel,n){const b=el(sel);if(b.textContent!==String(n))b.textContent=n}
 const button=(k,key,n)=>'<button type="button" data-serve="'+k+'"><kbd>'+key+'</kbd><span>'+n+'</span></button>';
 function install(){
   const style=document.createElement('style');style.textContent=css;document.head.append(style);
   ui=document.createElement('div');ui.id='xmSupper';ui.hidden=true;document.body.append(ui);
   ui.innerHTML='<header><div><small></small><strong></strong></div><em></em></header><aside>'+button('view','V','换视角')+button('exit','Esc','离席')+'</aside>'+
     '<output></output><span hidden class="pick"></span><nav>'+button('bite','空格','取餐')+button('spice','E','佐料')+button('water','R','喝水')+button('tool','T','餐具')+'</nav>'+
     '<article hidden><b></b><span></span>'+button('exit','F','收好餐盘')+'</article>';
   ui.addEventListener('click',e=>{
    if(!m)return;
    const key=e.target.closest('[data-serve]')?.dataset.serve||(e.target===ui?pick(e):null);
    if(key){e.preventDefault();e.stopPropagation();act(key)}
  });
  ui.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||e.target!==ui||!m||m.action||m.done)return unpoint();
    pointer=e;
    if(!frame)frame=requestAnimationFrame(point)
  });
  ui.addEventListener('pointerleave',unpoint)
 }
 let frame=0,pointer=null;
 function unpoint(){
   pointer=null;
   ui.style.cursor='';el('.pick').hidden=true
 }
 function point(){
   frame=0;
   const e=pointer;
   if(!e||!m||m.action||m.done)return;
   const key=pick(e),button=key&&el('[data-serve='+key+']');
   if(!button||button.disabled)return unpoint();
   const tag=el('.pick');
   label('.pick',button.querySelector('span').textContent);
   tag.style.left=Math.min(ui.clientWidth-82,Math.max(82,e.clientX))+'px';
   tag.style.top=Math.max(45,e.clientY-13)+'px';
   tag.hidden=false;ui.style.cursor='pointer'
 }
 function pick(e){
   if(!m||m.action||m.done)return;
   const r=ui.getBoundingClientRect();
   ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},cam);
   const hit=ray.intersectObjects(m.set.targets.filter(t=>t.visible),false)[0];
   if(!hit)return;
   if(!m.phase)return 'bite';
   if(hit.object===m.set.tray){
     // 勺柄和两根筷子的缝隙也属于餐具。用局部坐标，随餐盘一起移动、转动。
     const p=m.set.tool.worldToLocal(hit.point);
     if(p.x>-.017&&p.x<.114&&Math.abs(p.z)<.151&&Math.abs(p.y)<.058)return 'tool'
   }
   return hit.object.userData.station
 }
 function exit(){
   if(!m)return;
   unpoint();const old=m;m=null;
   if(c.cutscene===tick)c.cutscene=null;
   if(c.dining===old)delete c.dining;
   old.restore?.();old.actor?.release();clearTray(old.set.root);old.group.removeFromParent();ui.hidden=true;
   document.body.classList.remove('mealSession');c.clearLifeKeys?.();
   cam.near=old.near;cam.fov=old.fov;cam.updateProjectionMatrix();
   if(!old.settled)old.opt.cancel?.();
   if(old.settled)old.opt.after?.()
 }
 function finish(){
   if(!m||m.done)return;
   m.done=true;
   const life=c.living?.S,full=life?.full??0,mood=life?.mood??0;
   const pay=m.opt.pay||(()=>c.game.consume(m.it));
   const r=pay();
   if(!m)return;
   m.settled=!!r?.ok;
   el('nav').hidden=true;el('output').hidden=true;el('article').hidden=false;
   label('article b',r?.ok?(m.opt.prepaid?'已用餐 · 不再收费':m.it.p?'已结账 ¥'+m.it.p:'用餐完毕'):'未结账');
   const plus=k=>(k>=0?'+':'')+Math.round(k);
   const changes=life?'  ·  饱腹 '+plus(life.full-full)+'  ·  心情 '+plus(life.mood-mood):'';
   label('article span',r?.ok?m.names.join('、')+'\n体力 '+plus(r.gain||0)+changes:r?.msg||'本次没有扣款');
   label('article button span',r?.ok?'收好餐盘':'返回');
   if(r?.ok)c.fieldAudio?.shot('click',.27)
 }
 function hint(){
   const {f,order,count,bite,phase}=m;
   label('header strong',f.n);label('header small',m.where+(order.length>1?'  ·  '+(m.index+1)+' / '+order.length:''));
   label('header em',m.opt.prepaid?'已付费':m.it.p?'¥'+m.it.p:'免费');
   label('[data-serve=bite] span',phase===0?(m.seat?'摆上餐桌':'接过餐盘'):phase===1?'取餐':(sip(f.kind)?'喝':'吃')+(m.index===order.length-1&&bite===count-1?'完'+(m.it.p&&!m.opt.prepaid?'结账':''):'一口')+'  '+(bite+1)+'/'+count);
   label('[data-serve=spice] span',sip(f.kind)?'加糖':sweet(f.kind)?'加脆粒':'加佐料');
   label('[data-serve=tool] span',m.utensil?'放回餐具':'拿起餐具');
   for(const k of ['spice','water','tool']){
     const bt=el('[data-serve='+k+']');bt.disabled=!phase||!!m.action||(k==='spice'&&m.spiced);
     bt.dataset.picked=k==='spice'&&m.spiced||k==='tool'&&m.utensil?'yes':'no'
   }
   el('[data-serve=bite]').disabled=!!m.action;
   label('output',m.message||(!phase?'点击餐盘或按空格取餐  ·  '+(m.opt.prepaid?'已取的菜会保留到吃完':'最后一口才结账，中途退出不扣款'):'点实物或下方按钮  ·  佐料碟、茶水和餐具都可以拿'))
 }
 function act(key){
   if(!m)return;
   unpoint();
   if(key==='view'){m.third=!m.third;camera();return}
   if(key==='exit'||m.done&&key==='bite')return exit();
   if(m.done||m.action||key!=='bite'&&!m.phase)return;
   if(key==='spice'&&m.spiced)return;
   if(key==='tool'){
     m.utensil=!m.utensil;m.message=m.utensil?'拿起勺筷 · 点餐盘夹取':'已放回勺筷';hint();return
   }
   const k=key==='bite'?(m.phase===0?'serve':'taste'):key;
   m.action=k;m.t=0;m.message={serve:'接餐中',taste:sip(m.f.kind)?'慢慢喝一口':'品尝中',water:'喝一口清水',spice:'撒上配料'}[k];
   c.fieldAudio?.shot('click',.16);hint()
 }
 function key(e){
   if(!m||e.ctrlKey||e.metaKey||e.altKey)return false;
   e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return true;
   const k={KeyV:'view',KeyF:'bite',Space:'bite',Enter:'bite',Escape:'exit',KeyE:'spice',KeyT:'tool',KeyR:'water'}[e.code];
   if(k)act(k);
   return true
 }
 function next(){
   const act=m.action;
   m.action=null;m.t=0;m.message='';
   if(act==='serve')m.phase=2;
   if(act==='water')m.message='已喝水 · 水杯自动续满';
   if(act==='spice'){m.spiced=true;m.message=sweet(m.f.kind)?'甜味更浓了':'拌入了现配的佐料'}
   if(act==='taste'){
     if(++m.bite===m.count){
       m.f.mesh.visible=false;
       m.set.garnish.visible=false;
       if(++m.index===m.order.length)return finish();
       m.f=m.order[m.index];m.f.mesh.visible=true;
       m.bite=0;m.spiced=false;
       m.message='下一道 · '+m.f.n
     }
   }
   hint()
 }

 function camera(){
   const {group,third,seat}=m;
   const set=(x,y,z)=>group.localToWorld(v.set(x,y,z));
   if(m.actor)m.actor.body.visible=third;
   if(third&&seat){
     cam.position.copy(set(m.side*1.284,1.385,-.021));
     cam.lookAt(set(0,.514,.225));cam.fov=55
   }else{
     const y=seat?m.actor.eye+.089:0;
       const tall=['cone','corn','coco','cup'].includes(m.f.kind);
     cam.position.copy(set(0,y+.074,third?(tall?.129:.222):-.022));
     cam.lookAt(set(0,m.ty+(tall?.168:third?.077:.087),m.tz+.023));cam.fov=third?(tall?50:47):seat?61:62
   }
   cam.near=.031;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 function tick(dt){
   if(!m)return;
   if(c.cutscene!==tick||c.getMode()!=='walk'||(!m.done&&m.opt.valid&&!m.opt.valid()))return exit();
   if(m.opt.follow){
     const anchor=m.opt.follow();
     if(!anchor)return exit();
     m.group.position.set(anchor.x,anchor.y,anchor.z);m.group.rotation.y=anchor.a
   }else if(Math.hypot(c.__P.x-m.from.x,c.__P.y-m.from.y,c.__P.z-m.from.z)>2.6)return exit();
   const {set,ty,tz,action,f,seat}=m;
   m.life+=dt;
   m.t+=dt;
   const p=clamp(m.t/(action==='serve'?.78:action==='taste'?.849:.93));
   const s=ease(p),lift=Math.sin(PI*s);
   const tasting=action==='taste'?lift:0,water=action==='water'?lift:0,spice=action==='spice'?lift:0;
   const served=m.phase?1:action==='serve'?s:0;
   const amount=m.bite+(action==='taste'?ease((p-.46)/.34):0);
   const up=sip(f.kind)||finger(f.kind);
   const mouth=seat?m.actor.eye-.089:-.081;
   const h=mouth-m.ty;
   m.actor?.pose(m.life,{eat:Math.max(water,tasting),reach:spice+.26*served*(action==='serve'?lift:0),pitch:-.5});
   set.root.position.set(.084*(1-served),ty+(1-served)*(seat?.055:.054)+(action==='serve'?.033*lift:0),tz+(1-served)*(seat?.132:.222));
   set.root.rotation.y=(1-served)*.227;
   const lip=f.kind==='cone'?.332:f.kind==='corn'?.263:f.kind==='coco'?.289:f.kind==='cup'?.174:.149;
   set.pivot.position.set(up?.027*tasting:0,up?tasting*(h-lip*(1-.48*m.bite/m.count)):0,up?tasting*(.217-tz):0);
   set.pivot.rotation.x=up?-tasting*(sip(f.kind)?.613:f.kind==='burger'?.038:.14):0;
   if(!m.done){
     const portion=1-amount/m.count;
     f.mesh.scale.set(f.scale*(.688+.312*portion),f.scale*(sip(f.kind)?.922+.078*portion:.392+.608*portion),f.scale*(.688+.312*portion));
   }
   set.tool.position.set(m.utensil?.255:.201,m.utensil?.144:.035,m.utensil?-.088:.003);
   set.tool.rotation.x=m.utensil?-.388:0;
   set.tool.visible=tasting===0||up;
   set.side.position.set(-.249+.154*spice,.021+.214*spice,-.067+.069*spice);
   set.side.rotation.z=-spice*1.163;
   set.water.position.set(-.245+.197*water,.021+water*(h-.102),.115-water*(tz-.06));
   set.water.rotation.x=-.804*water;
   set.garnish.visible=!m.done&&(m.spiced||action==='spice'&&p>.45)&&tasting<.05;
   set.garnish.position.y=(['cup','coco'].includes(f.kind)?.211:f.kind==='cone'?.352:f.kind==='corn'?.274:['noodle','bamboo','sweetSoup','hotpot','oden'].includes(f.kind)?.165:f.kind==='burger'?.191:f.kind==='patisserie'?.2:.106)*(1-.42*m.bite/m.count)+.142*(spice?1-ease((p-.45)/.36):0);
   set.pinch.visible=!up&&tasting>.02;
   set.pinch.position.set(-.056*tasting,.119+(h-.119)*tasting,(.139-tz)*tasting);
   set.pinch.rotation.z=.281*tasting;
   set.root.updateMatrixWorld(true);
   if(m.actor){
     if(!m.phase&&action==='serve'){
       for(const s of [-1,1])m.actor.grip(s<0?0:1,s*.29,ty+.142,.429,lift)
     }
     if(water)m.actor.grip(0,set.water.position.x-.055,ty+set.water.position.y+.066,tz+set.water.position.z,Math.min(1,water*3));
     if(spice)m.actor.grip(0,set.side.position.x-.037,ty+set.side.position.y+.043,tz+set.side.position.z,Math.min(1,spice*3));
     if(tasting){
       const pt=up?set.pivot:set.pinch;
       m.actor.grip(1,pt.position.x+(up?.061:.129),ty+pt.position.y+(up?.097:.029),tz+pt.position.z-(up?.007:.044),Math.min(1,tasting*3));
       if(f.kind==='burger')m.actor.grip(0,pt.position.x-.089,ty+pt.position.y+.104,tz+pt.position.z,Math.min(1,tasting*3))
     }else if(m.utensil)m.actor.grip(1,.247,ty+.171,tz-.131,.96)
   }
   if(action&&p>=1)next();
   if(m)camera()
 }
 tick.focusCamera=true;
 c.onFrame.push(()=>{if(m)camera()});
 function eat(it,opt={}){
   if(m||c.cutscene||c.dining||c.getMode()!=='walk')return false;
   const entry={kind:'food',cd:2,...it},where=opt.where||entry.where||'街角餐厅';
   if(!opt.pay){
     const test=c.game.canConsume(entry);
     if(!test.ok){c.toast(entry.n,test.msg);return false}
   }
   if(!ui)install();
   const seat=opt.seat,group=new T.Group(),p=c.__P;
   const names=opt.names?.length?opt.names.slice():[entry.n];
   const set=trayKit(T,names,{counter:!seat,drink:sweet(dishKind(names[0]))});
   const yaw=seat?.a??opt.angle??p.yaw;
   group.position.set(seat?.x??p.x,seat?.y??p.y+1.421,seat?.z??p.z);
   group.rotation.y=yaw;group.name='用餐 · '+where;group.userData.metroKeep=true;c.scene.add(group);
   const actor=seat?sitGuest(c,group,[0,0,0]):null;
   group.add(set.root);
   const order=set.food;
   m={it:entry,opt,names,where,group,seat,set,actor,f:order[0],order,index:0,
     count:order.length===1?3:1,bite:0,utensil:false,action:null,t:0,life:0,phase:0,
     settled:false,done:false,spiced:false,side:seat?.side||1,third:false,
     ty:seat?(seat.top??.314):-.431,tz:seat?(seat.reach??.571):.599,
     near:cam.near,fov:cam.fov,from:{x:p.x,y:p.y,z:p.z}};
   m.restore=(opt.prepare??seat?.prepare)?.();
   A.close();c.clearLifeKeys?.();document.exitPointerLock?.();c.cutscene=tick;c.dining=m;m.close=exit;
   ui.hidden=false;document.body.classList.add('mealSession');
   el('nav').hidden=el('output').hidden=false;el('article').hidden=true;
   label('[data-serve=view] span',seat?'换视角':'看近景');
   hint();tick(0);return true
 }
 function menu(where,items,opt={}){
   if(m||c.dining||c.cutscene)return;
   // 航站楼、海滩等入口使用各自的距离检测，打开后由本次点餐位置维持两页菜单。
   const {x,y,z}=c.__P;
   const keep=opt.keep||(()=>c.getMode()==='walk'&&!c.cutscene&&Math.hypot(c.__P.x-x,c.__P.z-z,c.__P.y-y)<2.5);
   const rows=items.map((q,i)=>Array.isArray(q)?{n:q[0],p:q[1],st:q[2],kind:'food',where,id:(opt.id||where)+'_'+i,mins:3,cd:2}:{where,...q});
   function order(item){
     const kind=dishKind(item.n);
     const steps=sip(kind)?'捧杯品尝':finger(kind)?'接过餐盘':'取餐享用';
     const opts=[[(opt.seat?'坐下享用':steps)+'　¥'+item.p,()=>eat(item,opt)]];
     // 保留原有的灶台体验，和桌边用餐共用同一笔消费。
     const recipe=item.recipe||({cone:'cone',skewer:'skewer'}[kind]||(/沙茶面/.test(item.n)?'noodle':/鱼丸/.test(item.n)?'soup':undefined));
     if(recipe||opt.cook){
       opts.push(['自己动手做　¥'+item.p,()=>{
         const test=c.game.canConsume(item);if(!test.ok){c.toast(item.n,test.msg);return}
         const dish=kind==='burger'?'burger':kind==='cup'?'drink':kind==='cake'?'cake':undefined;
         if(!dine(c,{name:where},opt.cook||'cart',{...item,recipe,dish},()=>c.game.consume(item)))c.toast('当前活动未结束')
       }])
     }
     opts.push(['换一道',()=>menu(where,items,opt)]);
     A.menu(item.n,'基础体力 +'+mealStats(item)[0]+'  ·  最后一口结账，中途退出不收费。',opts,item,keep)
   }
   const options=rows.map((item,i)=>{
     const marked=i===opt.aim;
     return [item.n+'　¥'+item.p,()=>order(item),{n:item.n,id:item.id,marked,note:(marked?'准星所指 · ':'')+'基础体力 +'+mealStats(item)[0]}]
   });
   A.menu(where,opt.desc||(opt.seat?'餐位已选好。点菜后在这里坐下用餐。':'选一样喜欢的，接过餐盘再品尝。'),[...options,...(opt.more||[])],null,keep)
 }
 return c.tablePlay={eat,menu,key,exit,get active(){return !!m},get meal(){return m}}
}
