import {offset} from './shift_sites.js?v=1012';
import {deliveries} from './shift_routes.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {crate,caseBag,disposeSet} from './shift_district.js?v=1012';
import {makeAvatarParts} from './avatar_parts.js?v=1012';
import {makeCat} from './cat.js?v=1012';
import {dogUrl} from './pet_breeds.js?v=1012';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const shuffle=A=>{const b=A.slice();for(let k=b.length-1;k>0;k--){const i=Math.floor(Math.random()*(k+1));[b[i],b[k]]=[b[k],b[i]];}return b;};
const esc=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const coin=(c,txt)=>c.toast?.('配合得好',txt);
let synth;
function strum(freq){
 if(localStorage.getItem('xm.citySound')==='0'||!window.AudioContext)return;
 try{
  const a=synth??=new AudioContext();if(a.state==='suspended')a.resume();
  for(const k of [1,2,3]){
   const osc=a.createOscillator(),g=a.createGain();osc.type=k===1?'triangle':'sine';osc.frequency.value=freq*k;
   g.gain.setValueAtTime(.071/(k*k),a.currentTime);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.59);
   osc.connect(g);g.connect(a.destination);osc.start();osc.stop(a.currentTime+.62);
  }
 }catch{}
}
function safeSpot(c,p,dx,dz){
 const q=offset(p,dx,dz);
 for(let d=0;d<3.5;d+=.51)for(let i=0;i<8;i++){
  let x=q.x+Math.sin(i*.7854)*d,z=q.z+Math.cos(i*.7854)*d,y=c.pedFloor(x,z,p.y);
  if(y>.34&&Math.abs(y-p.y)<.63&&!c.blocked(x,z,y))return {x,z,y};
 }
 return p;
}
function fieldTasks(c,j){
 const p=j.st0;
 if(j.market){
  const s=c.hypermarket.active;
  const task=(a,i)=>{
   const item=shuffle(a.goods)[0],b=shuffle(s.layout.filter(o=>o!==a)).slice(0,2);
   const [x,z]=s.world(a.x+(a.x>0?-1:1)*(a.w/2+.91),a.z);
   const name=o=>o.n||o.name;
   return {pos:{x,y:p.y,z},goal:a.code+' · '+a.title,action:i===1?'帮客人找到商品':'给货架补货',ask:(i===1?'顾客要买':'补货单')+' · '+name(item),labels:shuffle([item,...b.map(o=>o.goods[0])]).map(name),ok:name(item),range:2.6};
  };
  const zones=shuffle(s.layout).slice(0,3);
  const amount=zones.map(t=>Math.round(t.goods[0].price||t.goods[0].p||8));
  const sum=amount.reduce((s,n)=>s+n,0);
  return [...zones.map(task),{pos:p,goal:'入口服务台',action:'核对小票',ask:'合计多少？　'+amount.join(' + '),labels:shuffle([sum+3,sum,sum-1]).map(n=>'¥'+n),ok:'¥'+sum}];
 }
 if(j.hub){
  const desks=c.places.airport.checkin.filter(d=>d.hub===j.hub);
  const flights=shuffle(['MF8101','MF8362','MF8525']),numbers=shuffle([1,3,4]);
  const tag=k=>(j.hub==='T3'?'A':'K')+String(k+1).padStart(2,'0');
  return [0,1,2,3].map((i)=>{
   const k=i%3,n=numbers[k],type=i===1?'易碎':i===2?'超重':'普通';
   const pos=i===3?p:offset(desks[n],0,-1.14);
   return {pos,goal:i===3?'地勤服务台':tag(n)+' 柜台',action:'核对 '+flights[k]+' 行李牌',ask:i===3?'最后一件 · '+flights[k]+' 对应几号柜台？':flights[k]+' → '+tag(n)+' 柜台 · '+type+'行李',
    labels:i===3?shuffle(numbers).map(tag):['正常托运','贴易碎签','转超规柜台'],ok:i===3?tag(n):type==='普通'?'正常托运':type==='易碎'?'贴易碎签':'转超规柜台'};
  });
 }
 if(j.hotel){
  const h=j.hotel==='k'?c.kempinski:c.kempinski.inns.byId(j.hotel);
  const points=j.hotel==='k'?[[0,24],[-6,11],[0,6.8],[6,11]]:[[0,-1.5],[-3,-6],[0,-11],[3,-5]];
  const color=shuffle(['珊瑚红','深海蓝','琥珀金']),room=shuffle(['1208','1806','2110']);
  const food=shuffle(['热拿铁','水果盘','早茶点心']);
  const tasks=[['迎宾处','接行李','行李牌是'+color[0],color],['接待台','核对房卡','入住订单 · '+room[0]+' 房',room],['客梯','托运行李',color[0]+' 的行李送几号房？',room],['大堂吧','送餐','给 '+room[0]+' 房打包'+food[0],food]];
  return tasks.map(([goal,action,ask,choices],i)=>{
   const [x,z]=h.world(...points[i]);
   return {goal,action,ask,labels:shuffle(choices),ok:choices[0],pos:safeSpot(c,{x,z,y:p.y,yaw:0},0,0)};
  });
 }
}
export function startShift(c,j,lv,done){
 const T=c.THREE,p=j.st0,P=c.__P,r=j.role,oldMarks=c.mapMarks;
 let served=0,mistakes=0,tips=0,elapsed=0,stopped=false,target=null,goal='',action=null,labels=[],choose=null,reach=1.95,signal=null,frame=null,stepText='',limit=0,busy=false;
 const actors=[];
 const clean=[],group=new T.Group();group.name='上班 · '+j.shop;c.scene.add(group);
 const pin=new T.Group();group.add(pin);
 const ring=new T.Mesh(new T.TorusGeometry(.74,.047,6,36),new T.MeshBasicMaterial({color:0xffbd47}));ring.rotation.x=Math.PI/2;
 const arrow=new T.Mesh(new T.ConeGeometry(.21,.42,7),new T.MeshBasicMaterial({color:0xff8237}));arrow.rotation.z=Math.PI;pin.add(ring,arrow);pin.visible=false;
 const el=document.createElement('section');el.className='shift-task';el.setAttribute('aria-label',j.title+'工作进度');
 el.innerHTML='<div class="sh-row"><strong></strong><small></small><button data-key="quit" title="提前下班">下班</button></div><div class="sh-bar"><i></i></div><div class="sh-text"></div><div class="sh-act"></div><div class="sh-meter" hidden><span></span><i></i></div>';
 document.body.append(el);el.querySelector('strong').textContent=j.shop+' · '+j.title;
 const bar=el.querySelector('.sh-bar i'),memo=el.querySelector('small'),desc=el.querySelector('.sh-text'),actions=el.querySelector('.sh-act'),meter=el.querySelector('.sh-meter'),needle=meter.querySelector('i');
 const note=(t)=>{if(t!==desc.textContent)desc.textContent=t;};
 const refresh=()=>{
  const n=served+' / '+limit+' '+j.unit+(tips?'　小费 ¥'+tips:'');
  if(memo.textContent!==n)memo.textContent=n;
  bar.style.width=(100*served/Math.max(1,limit))+'%';
 };
 function finish(quit=false,stars){
  if(stopped)return;stopped=true;c.mapMarks=oldMarks;el.remove();
  for(const f of clean)try{f()}catch(e){console.warn('收班清场',e)}
  group.removeFromParent();for(const m of [arrow,ring]){m.material.dispose();m.geometry.dispose();}
  done({served,quit,tips,stars:stars??(quit?1:mistakes===0?3:mistakes<3?2:1)});
 }
 function goto(pos,label,button,f,range=1.95){
  target=pos;goal=label;stepText=button;action=f;reach=range;labels=[];choose=null;pin.visible=!!pos;
  if(pos){pin.position.set(pos.x,pos.y+.115,pos.z);c.mapMarks=[{x:pos.x,z:pos.z,label,color:'#ed762e'}];}
  else c.mapMarks=[];
  actions.innerHTML=button?'<button data-key="F"><kbd>F</kbd> '+esc(button)+'</button>':'';
  note(label);
 }
 function choices(title,arr,fn){
  goto(null,title,'',null);labels=arr;choose=fn;
  actions.innerHTML=arr.map((a,i)=>'<button data-key="'+(i+1)+'"><kbd>'+(i+1)+'</kbd> '+esc(a)+'</button>').join('');
  document.exitPointerLock?.();
 }
 const inRange=()=>!target||dist(P,target)<=reach&&Math.abs(P.y-target.y)<1.65;
 const act=k=>{
  if(stopped||c.phoneUI?.open)return;
  if(k==='quit'){if(r==='sail')c.myboat.endCharter?.();finish(true);return;}
  if(c.getMode()!=='walk'||busy)return;
  if(k==='F'&&action&&inRange())action();
  else if(choose&&labels[+k-1]!=null)choose(+k-1,labels[+k-1]);
 };
 function key(e){
  if(e.altKey||e.ctrlKey||e.metaKey||stopped||c.phoneUI?.open||c.photo?.on||c.fishing?.busy?.()||r==='sail'||e.target?.matches?.('input,textarea'))return;
  const k=e.code==='Escape'?'quit':e.code==='KeyF'?'F':e.code.match(/^(?:Digit|Numpad)([1-4])$/)?.[1];
  if(!k||k==='F'&&(!action||c.getMode()!=='walk')||k!=='F'&&k!=='quit'&&!labels.length)return;
  e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)act(k);
 }
 el.onclick=e=>{const k=e.target.closest('button')?.dataset.key;if(k)act(k);};
 const completed=()=>{served++;refresh();c.emit?.('job_unit_live',r)};
 const fail=t=>{mistakes++;c.toast?.('再确认一下',t)};
 function npc(s,t,i=0){
  const a=safeSpot(c,p,s,t);
  const g=makeAvatarParts(T).build({hairStyle:['bob','side','pony'][i],top:['tee','hoodie','tee'][i],bottom:['skirt','pants','pants'][i],
   hairColor:['#642f22','#302628','#663d2c'][i],topColor:['#ec6547','#186c70','#f1b939'][i],bottomColor:'#283f61',bag:i===0?'backpack':'none',bagColor:'#ffc25b'});
  actors.push(g);
  clean.push(()=>{g.userData.disposeRig?.();g.removeFromParent()});
  g.position.set(a.x,a.y,a.z);g.rotation.y=p.yaw+Math.PI;group.add(g);return g;
 }
 function prop(name,make){
  const q=fitout(T,group,name);make(q);const g=q.flush();clean.push(()=>disposeSet(g));return g;
 }
 function carry(g,side){
  const h=offset(P,side,.18);g.position.set(h.x,P.y+.06,h.z);g.rotation.y=P.yaw;
  g.visible=c.getMode()==='walk'&&Math.hypot(c.camera.position.x-P.x,c.camera.position.z-P.z)>.45;
 }
 function service(){
  const tasks=fieldTasks(c,j);limit=tasks.length;
  const obj=r==='stock'?prop('整箱补货',q=>crate(q,0,0,0,.37,.28,.29)):prop('托运行李',q=>caseBag(q,0,0,0,.34,.47,r==='bell'?'#b13c30':'#326cad'));
  frame=()=>{carry(obj,-.42);obj.position.y+=r==='stock'?.82:.08;if(r==='bell'&&(!served||served===3))obj.visible=false;};
  const next=()=>{
   const t=tasks[served];
   goto(t.pos,t.goal,t.action,()=>{
    choices(t.ask,t.labels,(_,a)=>{
     if(dist(P,t.pos)>3.4||Math.abs(P.y-t.pos.y)>1.5){next();return;}
     if(a!==t.ok){fail('看清订单和柜台，再选一次');return;}
     completed();if(!mistakes)tips++;strum(659);
     if(served===tasks.length)finish();else next();
    });
   },t.range||2.12);
  };next();
 }
 function coffee(){
  const recipes=[['海盐拿铁','深烘','海盐奶盖'],['桂花澳白','中烘','桂花热奶'],['冷萃特调','浅烘','柚子冰露'],['白桃美式','浅烘','白桃气泡水']];
  const menu=shuffle(recipes);limit=4;
  const guest=npc(1.06,.62);let start=0,fine=true;
  function next(){
   const [name,bean,top]=menu[served];fine=true;
   guest.rotation.y=p.yaw+Math.PI+.48;
   goto(p,'客单 '+(served+1)+' · '+name,'研磨咖啡',()=>{
    choices(name+' · 配方 '+bean+' / '+top,shuffle(['深烘','中烘','浅烘']),(_,a)=>{
     if(a!==bean){fine=false;fail('这杯用'+bean);return;}
     start=elapsed;meter.hidden=false;
     goto(p,'指针进入金色区域时停止萃取','停止萃取',()=>{
      const score=Math.abs(Math.cos((elapsed-start)*1.7)/2);
      if(score>.135){fine=false;fail('萃取偏差太大，再试一次');return;}
      meter.hidden=true;
      choices(name+' · 加入配料完成出杯',shuffle(recipes.map(q=>q[2])),(_,t)=>{
       if(t!==top){fine=false;fail('订单需要'+top);return;}
       tips+=fine?2:0;completed();strum(523);if(served>=limit)finish();else next();
      });
     });
    });
   });
  }
  frame=()=>{
   if(!meter.hidden)needle.style.left=(50+50*Math.cos((elapsed-start)*1.7))+'%';
   guest.position.y=p.y+.014*Math.sin(elapsed*3);
   if(!target&&(dist(P,p)>2.8||Math.abs(P.y-p.y)>1.6))next();
  };next();
 }
 function busk(){
  const [[song,notes]]=shuffle([
   ['鼓浪屿的晚风',[1,2,3,2,1,2,3,3,2,1,2,3,1,3,2,1]],
   ['海岸电台',[3,2,2,1,2,1,3,2,3,1,3,1,2,3,2,1]],
   ['雨过骑楼',[1,3,3,2,1,1,2,2,3,1,3,2,2,3,2,1]]
  ]),gap=.74;
  const listeners=[npc(-1.5,3.6),npc(1.3,4.4,1),npc(.2,5.1,2)];
  limit=notes.length;let i=0,streak=0,t0=0;
  const advance=()=>{i++;if(i===limit)finish(!served,served>=14?3:served>=9?2:1)};
  goto(p,'按 1、2、3 演奏，指针进金区时按高亮音','开始演奏',()=>{
   t0=elapsed+gap*.6;meter.hidden=false;
   choices('曲目 · '+song,['宫','角','徵'],idx=>{
    const phase=(elapsed-t0)/gap-i;
    if(phase<0||phase>1||stopped)return;
    strum([261.63,329.63,392][idx]);
    if(idx+1===notes[i]&&Math.abs(phase-.5)<.205){streak++;if(streak%4===0)tips+=2;completed();}
    else{mistakes++;streak=0;}advance();
   });
   frame=()=>{
    if(dist(P,p)>6){finish(true);return;}
    const ph=(elapsed-t0)/gap-i;
    if(ph>1){mistakes++;streak=0;advance();return;}
    const cur=notes[i];needle.style.left=(100*Math.max(0,ph))+'%';
    note(song+' · 第 '+(i+1)+' 拍　按 '+cur+'　·　连击 '+streak+'　·　下一拍 '+(notes[i+1]||'尾声'));
    for(const b of actions.children)b.classList.toggle('hit',Number(b.dataset.key)===cur);
    listeners.forEach((m,n)=>m.rotation.z=.05*Math.sin(6*elapsed+n));
   };
  });
 }
 function photo(){
  limit=3;
  const guest=npc(0,5.6),pos=new T.Vector3(),angles=[0,-.31,.31];
  const stages=['居中人像','人物靠左，给右侧留景','人物靠右，给左侧留景'];
  function frameOK(){
   guest.getWorldPosition(pos);pos.y+=.87;const d=pos.distanceTo(c.camera.position);
   pos.project(c.camera);
   return d>1.45&&d<15&&pos.z>0&&pos.z<1&&Math.abs(pos.x-angles[served])<.145&&Math.abs(pos.y)<.43;
  }
  function prompt(){goto(null,'客片 '+(served+1)+' · '+stages[served],'打开相机',()=>c.photo.open());}
  P.yaw=p.yaw;P.pitch=-.09;
  tick.frameOK=frameOK;
  signal=(event,shot)=>{
   if(event!=='photo'||!c.photo.on)return;
   if(!(shot?.accepted??frameOK())){fail('人物要在取景框内，距离 1.5 到 15 米');return;}
   tips+=2;completed();guest.rotation.y+=.24;
   if(served===limit){c.photo.close();finish();}else prompt();
  };
  frame=()=>{
   guest.rotation.y=Math.atan2(c.camera.position.x-guest.position.x,c.camera.position.z-guest.position.z);
   el.classList.toggle('taking',!!c.photo.on);
   if(c.photo.on){
    note(stages[served]+(frameOK()?'　✓ 空格拍照':'　·　拖动镜头调整构图')+'　G 网格 · K 退出');
    actions.hidden=true;
   }else{actions.hidden=false;note('客片 '+(served+1)+' · '+stages[served]+'　K 打开相机');}
  };
  clean.push(()=>{if(c.photo.on)c.photo.close()});prompt();
 }
 function pet(){
  limit=4;
  let dog,last={...P},walked=0,mode='',want=9,rest=0;
  const trail=[{...P}],gear=['小袋冻干','木梳','温水毛巾'],goals=['喂点零食','梳理毛发','擦洗爪子'];
  const leash=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:'#3178bf'}));
  leash.frustumCulled=false;group.add(leash);leash.visible=false;
  clean.push(()=>{dog?.dispose();leash.geometry.dispose();leash.material.dispose();});
  note('柴犬正在出门，准备牵好绳子');
  makeCat(c,{auto:false,at:safeSpot(c,p,-.66,1.9),url:dogUrl('shiba')}).then(a=>{
   if(stopped){a.dispose();return;}dog=a;
  }).catch(()=>{c.toast?.('狗狗模型加载失败','本班不扣体力');finish(true)});
  frame=dt=>{
   if(!dog)return;
   const d=dist(P,last),onFoot=c.getMode()==='walk'&&!c.seaSwim?.active;
   if(!onFoot||d>9){c.toast?.('托管结束','遛狗时请步行');finish(true);return;}
   if(d>.025){
    if(served<3&&d<2.2)walked+=d;
    trail.push({...P});last={...P};if(trail.length>65)trail.shift();
   }
   let t=trail[0];for(let i=trail.length-1;i>=0;i--)if(dist(P,trail[i])>1.04){t=trail[i];break;}
   const a=dog.pos,D=dist(a,t),w=Math.min(1,dt*7/Math.max(.01,D)),walking=D>.13;
   const yaw=Math.atan2(t.x-a.x,t.z-a.z),next=walking?'walk':'idle';
   rest=Math.max(0,rest-dt);
   if(walking)rest=0;
   if(next!==mode&&!rest){mode=next;dog.play(mode);}
   if(walking)dog.place(a.x+(t.x-a.x)*w,a.y+(t.y-a.y)*w,a.z+(t.z-a.z)*w,yaw);
   dog.update(dt);
   const u=offset(P,-.28,0),b=leash.geometry.attributes.position;
   b.setXYZ(0,u.x,P.y+.84,u.z);b.setXYZ(1,(a.x+P.x)/2,(a.y+P.y)/2+.48,(a.z+P.z)/2);b.setXYZ(2,a.x,a.y+.46,a.z);b.needsUpdate=true;leash.visible=true;
   if(served===3||labels.length)return;
   if(walked<want){note('沿公园散步 · 再走 '+Math.ceil(want-walked)+' 米，给柴犬'+goals[served]);return;}
   choices('小麦停下来啦 · '+goals[served],shuffle(gear),(_,t)=>{
    if(t!==gear[served]){fail('试试'+gear[served]);return;}
    completed();tips++;walked=0;dog.play(served===1?'eat':'sit');mode='';rest=1.1;
    if(served===3)goto(p,'托管店 · 把小麦送回家','交给主人',()=>{completed();finish();});
    else goto(null,'继续散步','',null);
   });
  };
 }
 function fish(){
  limit=2;const loc=c.fishing.spots.find(s=>s.id===j.fish);
  const at={x:loc.x,z:loc.z,y:loc.gy};
  function open(){
   P.yaw=loc.yaw;
   if(!c.fishing.open(j.fish))return;
   el.classList.add('fishing');
   busy=true;goto(null,'选「卖钱」交货 · 带走和放生不计入订单','',null);
  }
  const visit=()=>goto(at,loc.n,'为鱼行开钓',open,3.9);
  signal=(ev,v)=>{
   if(ev!=='shift_fish'||v.spot!==j.fish||served>=limit)return;
   completed();if(v.rare)tips+=3;
   if(served===limit){c.fishing.close();finish();}
  };
  frame=()=>{if(busy&&!c.fishing.busy()){busy=false;el.classList.remove('fishing');visit();}};
  clean.push(()=>{if(c.fishing.busy())c.fishing.close();});visit();
 }
 function sail(){
  limit=3;
  if(!c.myboat.charter()){finish(true);return;}
  const vessel=c.myboat.dbg(),origin={x:vessel.x,z:vessel.z,y:.12,yaw:vessel.yaw},port=c.sea.MA().pier;
  const points=[offset(origin,0,70),offset(origin,0,155),offset(origin,0,231)];
  const buoys=points.map((a,i)=>{
   const g=prop('航道 '+(i+1),q=>{
    for(const n of [-1,1]){
     const x=n*10;q.tube(x,-.05,0,.89,.41,'#f07328',16);q.tube(x,.35,0,.51,1.63,'#fff4cc',12);q.tube(x,1.06,0,.54,.46,'#d74627',12);q.oval(x,2.1,0,.34,.4,.34,'#ffd65a');
     q.tube(x,2.12,0,.049,2.74,'#243b52');
     q.box(x+.75,3.88,0,1.5,.9,.05,'#ed612e');q.sign(x+.75,3.9,-.035,1.4,.8,String(i+1),'#ed612e','#fff3ca',Math.PI);
    }
   });g.position.set(a.x,.08,a.z);g.rotation.y=a.yaw;return g;
  });
  function next(){goto(points[served]||port,served===limit?'返航 · 低速靠港按 F':'开进 '+(served+1)+' 号航标 · W 加速 / A D 转向','',null);}
  signal=(ev,v)=>{if(ev==='shift_dock')finish(served!==limit||!v.home||v.towed);};
  frame=()=>{
   if(!c.myboat.busy()){finish(true);return;}
   const a=points[served]||port,d=dist(vessel,a);
   note(goal+'　'+Math.round(d)+' 米');
   if(served<limit&&d<11){buoys[served].visible=false;completed();tips+=2;strum(440);next();}
  };next();
 }
 function move(){
  const dest=shuffle(deliveries(j.id).slice(2))[0],car=c.drive.S;
  limit=3;
  const pack=prop('搬家 · 家具装车',q=>{
   crate(q,-.42,0,0,.58,.55,.51);crate(q,-.39,.51,0,.46,.42,.39);
   for(const x of [.05,.87])for(const z of [-.26,.26])q.box(x,0,z,.06,.47,.06,'#8a4934');
   q.box(.46,.45,0,.93,.1,.62,'#c4834a');q.box(.46,.53,-.24,.88,.57,.12,'#407e7e');
  });
  const a=safeSpot(c,p,1.72,1.25);pack.position.set(a.x,a.y,a.z);pack.rotation.y=p.yaw;
  let loaded=0,drove=false,unload=false,prev=null,total=0;
  const names=['上车 · 餐椅','上车 · 书箱','上车 · 瓷器'];
  const load=()=>goto(p,'先装大件，最后放易碎品',names[loaded],()=>{
   if(++loaded<limit){load();return;}
   if(c.garage.callCar()===false){finish(true);return;}
   pack.visible=false;el.classList.add('hauling');goto(null,'走到货车旁按 F 上车','',null);
   c.mapMarks=[{x:car.x,z:car.z,label:'搬家货车',color:'#ed762e'}];
   const oldNav=c.quests?.nav;
   clean.push(()=>{if(c.quests?.nav?.n===dest.name)c.quests.navTo(oldNav)})
   frame=()=>{
    if(!['van','pickup'].includes(c.garage.G.cur)) {finish(true);return;}
    const d=dist(car,dest);
    if(unload&&d>36){unload=false;goto(dest,dest.name,'',null);}
    if(c.getMode()==='drive'){
     if(prev){const segment=dist(car,prev);if(segment<9)total+=segment;}
     prev={x:car.x,z:car.z};drove=total>30;
     if(!target){goto(dest,dest.name,'',null);c.quests?.navTo?.({...dest,n:dest.name,d:'搬家卸货',r:12})}
     note(goal+' · '+Math.round(d)+' 米　'+(d<32?'停车按 F 下车':'开货车送达'));
    }else if(!unload&&drove&&d<36){
     unload=true;
     const deliver=()=>goto(dest,dest.name,'卸货 · '+['瓷器','书箱','餐椅'][served],()=>{
      if(dist(car,dest)>36){c.toast?.('货车距离太远');return;}
      completed();tips++;if(served===limit)finish();else deliver();
     },3.1);
     deliver();
    }else if(!unload){const m=Math.hypot(P.x-car.x,P.z-car.z);note('货车在 '+Math.round(m)+' 米外 · 上车后驶向 '+dest.name);prev=null;}
   };
  });load();
 }
 function tick(dt){
  if(stopped||c.phoneUI?.open)return;
  dt=Math.min(.12,dt||0);elapsed+=dt;
  if(target){
   const d=dist(P,target),ok=inRange();
   arrow.position.y=1.57+.136*Math.sin(4*elapsed);
   if(r!=='sail'){note(goal+(ok?'':'　·　'+Math.round(d)+' 米'));if(actions.firstChild)actions.firstChild.disabled=!ok;}
  }
  actors.forEach((a,i)=>a.userData.pose?.('idle',elapsed+.47*i));
  frame?.(dt);refresh();
 }
 tick.key=key;
 tick.signal=(ev,v)=>{if(!stopped)signal?.(ev,v)};
 try{
  const launch={bell:service,stock:service,ground:service,brew:coffee,live:busk,care:pet,lens:photo,catch:fish,sail,haul:move};
  launch[r]();refresh();
 }catch(e){finish(true);throw e;}
 return tick;
}
