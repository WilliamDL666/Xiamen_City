/* 设计依据：厦门·山海之间 | 既有 Three.js 桌面横屏，触屏自适应
   中文单机，沿用鹭岛生活的奶油色与海蓝、既有角色和游戏音量，八景共用相册。 */
import {sportsNames,playHint} from './court_places.js?v=1012';
import {bayStops} from './city_destinations.js?v=1012';
import {art,release} from './bay_art.js?v=1012';
const trips=[
 ['rail','日落专列','高崎出发，去集美学村','窗边拍一张晚霞'],
 ['race','环岛竞速','选车、试装与分段竞速','完成任一赛道'],
 ['life','300 元厦门人生','独立存档，靠手艺安家','吃饭、赚钱、攒到 500 元'],
 ['home','云端海景宅','布置家具，自由走进客厅','保存一版新布置'],
 ['park','方特通票','三座园区，第一人称乘坐','三园各完成一项'],
 ['show','海上跨年夜','跟着鼓点，点亮海岸','参加零点倒数'],
 ['reef','沉船探潜','在珊瑚礁间找回航海遗物','带三件遗物浮上海面'],
 ['pet','毛球乐园','喂食、梳毛和飞盘接力','完成三次接盘']
];
const key='xm.bay.trip1',read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const btn=(a,t,u='')=>'<button type="button" data-a="'+a+'" class="'+u+'">'+t+'</button>';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function installBay(ctx){
 const T=ctx.THREE,state=read(key,{seals:{},rides:{},runs:{},life:{earned:0},catches:0});
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}};
 if(window.xmLifeMedal?.(state.seals.life))state.seals.life=true;
 const count=()=>trips.filter(([k])=>state.seals[k]).length;
 const host=document.createElement('div');host.id='coastTrips';host.hidden=true;
 const layer=document.createElement('style');
 layer.textContent='body.bay-run > :not(#app,#coastTrips,canvas,script,style){visibility:hidden!important;pointer-events:none!important} #coastTrips{position:fixed;inset:0;z-index:18001}';
 document.head.append(layer);document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<link rel="stylesheet" href="./living_kit/kit.css?v=1012"><link rel="stylesheet" href="./bay.css?v=1012"><main></main>';
 const $=s=>root.querySelector(s),main=$('main');
 let page='',run=null,loading=false,pending='',album=read('xm.bay.photos',[]),selectedPark=0,selectedSport=0;
 const sound=()=>ctx.fieldAudio?.shot('click',.14);
 function stamp(id){
   if(state.seals[id])return;
   if(id==='life')window.xmLifeMedal?.(true);
   state.seals[id]=true;save();sound();
   const t='已盖章 · '+trips.find(([k])=>k===id)[1]+'　'+count()+'/8';
   if(run)run.note(t);else ctx.toast(t);
 }
 function life(k,n=0){
   if(!window.island300||ctx.wallet.infinite)return;
   const l=state.life;if(k==='earn')l.earned+=n;else l[k]=true;
   if(l.earned>=200&&l.meal&&ctx.wallet.money>=500)stamp('life');
   save();
 }
 function park(d,n){
   state.rides[d.key]=Math.max(state.rides[d.key]||0,n);
   if(ctx.parks.catalog.every(list=>list.some(d=>d.key in state.rides)))stamp('park');
   save();
 }
 function race(id,m){
   const b=state.runs[id];if(!b||m.t<b.t)state.runs[id]={t:m.t,car:ctx.garage.G.cur};
   stamp('race');save();
 }
 function afterDraw(){
   if(!pending)return;
   const title=pending;pending='';
   try{
    const c=ctx.renderer.domElement,p=document.createElement('canvas');p.width=Math.min(960,c.width);p.height=Math.round(p.width*c.height/c.width);
    p.getContext('2d').drawImage(c,0,0,p.width,p.height);
    const img=p.toDataURL('image/jpeg',.87);
    album.unshift({title,img});album.length=Math.min(8,album.length);
    try{localStorage.setItem('xm.bay.photos',JSON.stringify(album))}catch{run?.note('空间不足，本次照片仅保留在当前页面');return}
    if(run?.id==='rail')stamp('rail');
    if(run?.afterPhoto)run.afterPhoto();
   }catch(e){console.warn('抓拍',e);run?.note('抓拍失败，请重试')}
 }
 function snap(t){pending=t}
 function close(){
   page='';main.innerHTML='';host.hidden=true;window.xmUI?.release?.('coast');
 }
 function hub(){
   return '<div class="cards">'+trips.map(([id,t,d],i)=>
    btn(id,'<div style="background-image:url(./bay_cards/'+id+'.jpg?v=1012)"><i>0'+(i+1)+'</i>'+(state.seals[id]?'<em>已集章</em>':'')+'</div><strong>'+t+'</strong><small>'+d+'</small>','postcard')).join('')+
    '</div><footer>'+btn('sports','运动场　·　篮球 / 足球 / 羽毛球')+btn('album','我的相册　'+album.length+'/8','gold')+'</footer>';
 }
 const textLine=(t,s,b='')=>'<div class="choice"><div><b>'+esc(t)+'</b><small>'+esc(s)+'</small></div>'+b+'</div>';
 function details(k){
   if(k==='album')return album.length?'<div class="photos">'+album.map(({img,title},i)=>'<a download="鹭岛留影'+(i+1)+'.jpg" href="'+(/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(img)?img:'')+'"><img src="'+esc(img)+'"><b>'+esc(title)+'</b><small>保存原图 ↓</small></a>').join('')+'</div>':'<p>在列车、潜水、宠物乐园或烟花秀按 C 留影，方特游玩中按提示抓拍。这里保留最近 8 张。</p>';
   if(k==='life'){
     const l=state.life;
     if(!window.island300)return '<h2>从一份小工开始</h2><p>带着 300 元来厦门。接一班商超的工作，买点吃的，试着存到 500 元。</p><p>独立存档，默认正常消耗金钱和体力。再进来会接着上次玩。当前进度将保存，切换时重新进入游戏。</p>'+btn('switch300','进入 300 元生活档','gold');
     const m=ctx.wallet;
     return '<h2>第 '+(ctx.game.day()+1)+' 天　·　余额 '+(m.infinite?'∞':('¥'+m.money))+'</h2>'+
       textLine('累计收入　¥'+Math.floor(l.earned)+' / 200','接打工或比赛赚报酬',btn('live:work','找工作'))+
       textLine(l.meal?'已吃过一餐':'吃一顿饭','商超即食食品可在背包使用',btn('live:shop','采购')+btn('live:bag','背包'))+
       textLine(state.seals.life?'已盖章 · 攒到 500 元':'存到 500 元','吃饭并满足收入目标后集章',btn('live:money','账本'))+
       (m.infinite?'<p>无限金钱下暂停挑战计数</p>'+btn('live:settings','存档设置'):'')+
       '<footer>'+btn('backSlot','保存并切回原档')+btn('close','继续生活','gold')+'</footer>';
   }
   if(k==='park'){
     const p=ctx.parks;if(!p)return '<p>三园正在准备，请稍后再试。</p>';
     return '<nav>'+p.names.map((n,i)=>btn('group:'+i,n+' '+p.catalog[i].filter(d=>d.key in state.rides).length+'/'+p.catalog[i].length,i===selectedPark?'gold':'')).join('')+'</nav>'+
       '<p>选项目直接入座，拖动环视。每程有 3 个抓拍时机，按 C 或点抓拍。V 切换舒缓模式。</p><div class="stops">'+p.catalog[selectedPark].map(d=>btn('goPark:'+d.i,esc(d.name)+'<small>'+(d.key in state.rides?'✓ 已体验　抓拍 '+state.rides[d.key]+'/3':'第一人称　↗')+'</small>')).join('')+'</div><footer>'+btn('walkPark','自由逛园区')+'</footer>';
   }
   if(k==='race'){
     const g=ctx.garage;
     if(!g||!ctx.carmodUI||!ctx.cityRace)return '<p>车库正在准备，请稍后再试。</p>';
     const car=g.byId(g.G.cur);
     return '<h2>'+esc(car.n)+'　·　'+Object.keys(state.runs).length+' / 6 条路线</h2><p>试装可自由预览豪车。选已拥有的车，确认安装后带上赛道，轮胎、动力和制动会改变驾驶手感。</p>'+
       textLine('海湾车坊','三套试装 · 自由搭配 · 座舱预览',btn('tune','去改装'))+
       textLine('我的车库','购车、换车和查看续航',btn('garage','选车'))+
       textLine('城市竞速','六车对战 / 山路计时 · 挑战最佳分段',btn('raceNow','选路线','gold'));
   }
   if(k==='sports'){
     const rows=ctx.courts?.list().filter(a=>a.kind===selectedSport)||[];
     const dist=o=>Math.hypot(o.x-ctx.__P.x,o.z-ctx.__P.z);
     const km=o=>dist(o)>=1000?(dist(o)/1000).toFixed(1)+' 公里':Math.round(dist(o))+' 米';
     return '<nav>'+sportsNames.map((sport,i)=>btn('grounds:'+i,sport,i===selectedSport?'gold':'')).join('')+
       btn('whereAll:'+selectedSport,'在地图查看')+'</nav><p>'+rows.length+' 处场地 · 按距离排列　到场按 F，或直接开赛</p>'+
       rows.sort((a,b)=>dist(a)-dist(b)).map(a=>textLine(a.n,km(a)+'　·　'+playHint(a),btn('locate:'+a.id,'定位')+btn('match:'+a.id,'开赛','gold'))).join('');
   }
   return hub();
 }
 function open(k='hub'){
   if(run||loading)return;
   if(ctx.cutscene||ctx.parks?.game||ctx.parks?.riding||ctx.cityRace?.active||ctx.carmodUI?.visible){ctx.toast('请先结束当前体验');return}
   if(host.hidden){document.exitPointerLock?.();window.xmUI?.hold?.('coast')}
   host.hidden=false;page=k;
   const t=trips.find(v=>v[0]===k);
   const title=t?.[1]||({hub:'鹭岛八景',sports:'鹭岛运动场',album:'海风相册'})[k];
   main.className='shade';
   main.innerHTML='<article tabindex="-1" role="dialog" aria-modal="true"><header><div><small>厦门　/　山海之间　　'+(t?t[3]:'旅途手记')+'</small><h1>'+title+'</h1></div><b class="count">'+count()+' / 8　集章</b>'+btn(k==='hub'?'close':'hub',k==='hub'?'关闭 ×':'‹ 返回')+'</header><section>'+details(k)+'</section></article>';
   $('article').focus({preventScroll:true});
 }
 function enterSlot(id){
   const url=new URL(location.href);
   if(id==='300')sessionStorage.setItem('island.300.back',window.islandLifeSlot?'1':'0');
   ctx.living?.save();ctx.game.save();ctx.game.advance(0);
   url.searchParams.set('living',id);url.searchParams.set('bay',id==='300'?'life':'1');
   location.assign(url.href);
 }
 const goWalk=()=>{if(ctx.getMode()!=='walk')ctx.setMode('walk');return ctx.getMode()==='walk'};
 function blocked(){
   return ctx.cutscene||ctx.metroRide?.R.aboard||ctx.garage?.hasPassenger()||ctx.vehicleEnergy?.busy()||ctx.trade?.busy?.()||ctx.taxi?.riding||ctx.sharedBike?.riding||ctx.work?.cur?.()||ctx.skyGarage?.inside()||ctx.seaSwim?.state?.active;
 }
 async function choose(k){
   if(loading)return;
   if(['hub','race','park','life','album','sports'].includes(k))return open(k);
   const [cmd,q]=k.split(':');
   if(cmd==='grounds'){selectedSport=+q;return open('sports')}
   if(cmd==='group'){selectedPark=+q;return open('park')}
   if(k==='switch300'||k==='backSlot')return enterSlot(k==='switch300'?'300':sessionStorage.getItem('island.300.back')||'0');
   close();
   if(k==='close')return;
   if(cmd==='live')return ctx.living?.open(q);
   if(k==='garage')return ctx.garage.toggle(true);
   if(k==='tune')return ctx.carmodUI.open('sport');
   if(blocked()){ctx.toast('请先完成当前行程，再来体验');return}
   if(k==='raceNow')return ctx.cityRace.open();
   if(cmd==='locate')return ctx.destinationMap.focus(ctx.courts.find(q));
   if(cmd==='whereAll')return ctx.destinationMap.filter(+q);
   if(cmd==='match'){
     const a=ctx.courts?.find(q);
     if(!a||!await ctx.sport?.quick(a.kind,q))ctx.toast('请先在市区结束当前行程');
     return;
   }
   if(cmd==='sport'){
     if(ctx.parks?.active()||ctx.metroRide?.R.trip||!goWalk())return ctx.toast('请先回到街上');
     if(!await ctx.sport?.quick(+q))ctx.toast('运动场还在准备，请稍后再试');
     return;
   }
   if(ctx.metroRide?.R.trip){ctx.toast('请先完成当前地铁行程');return}
   if(cmd==='goPark'||k==='walkPark'){
     if(!goWalk())return;
     const p=ctx.parks,site=p.sites[selectedPark];
     if(!site)return ctx.toast('园区还在准备，请稍后再试');
     for(const s of [...p.sites,p.plaza])if(s?.active&&s!==site)s.leave();
     p.keep();p.go(selectedPark);
     if(cmd==='goPark'){
       const d=p.catalog[selectedPark][+q];
       if(d?.model){site.goto(...d.entry);p.play(d)}else ctx.toast('设施正在准备');
     }
     return;
   }
   if(!['rail','home','show','reef','pet'].includes(k))return;
   if(ctx.parks?.active()||ctx.indoor?.state?.()?.on){ctx.toast('请先回到室外，再开始这段体验');return}
   if(ctx.getMode()==='drive'&&Math.abs(ctx.drive.S.v)>1){ctx.toast('请先停车');return}
   if(!goWalk())return;
   await start(k);
 }
 function end(back=true){
   const a=run;if(!a)return;
   run=null;loading=false;
   if(ctx.cutscene===a.tick)ctx.cutscene=null;
   try{a.cleanup?.()}finally{
     release(a.scene);a.abort.abort();
     const {fov,tod,xyz,quat}=a.old,C=ctx.camera;
     C.fov=fov;C.position.copy(xyz);C.quaternion.copy(quat);C.updateProjectionMatrix();C.updateMatrixWorld();
     if(ctx.getTod()!==tod)ctx.setTod(tod);
     document.body.classList.remove('bay-run');close();
     if(back)open();
   }
 }
 async function start(id){
   loading=true;host.hidden=false;
   document.exitPointerLock?.();document.body.classList.add('bay-run');
   main.className='journey';main.innerHTML='<div class="glass"><div class="live"><small></small><b></b><div class="track"><i></i></div></div><aside>'+btn('capture','拍照 C')+btn('end','结束 ×')+'</aside><output></output><div class="pad"></div><div class="prompt"></div><nav></nav><div class="extra"></div></div>';
   const C=ctx.camera,scene=new T.Scene(),cam=new T.PerspectiveCamera(55,C.aspect,.035,145);
   const old={fov:C.fov,tod:ctx.getTod(),xyz:C.position.clone(),quat:C.quaternion.clone()};
   const abort=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
   const keys=new Set(),callbacks={},bindings={},tip=$('output'),bar=$('.track i'),hint=$('.prompt');
   const a=run={id,scene,cam,ctx,T,old,abort,on,keys,ui:root,$,main,callbacks,bindings,state,save,stamp,snap,art:art(T,scene),t:0,
     desk:$('nav'),extra:$('.extra'),end,
     note(t){tip.textContent=t;a.ttl=2.5},
     hint(t){if(hint.textContent!==t)hint.textContent=t},
     stats(title,info,pct){
       const b=$('.live b'),s=$('.live small');if(b.textContent!==info)b.textContent=info;if(s.textContent!==title)s.textContent=title;
       bar.style.transform='scaleX('+Math.max(0,Math.min(1,pct))+')';
     },
     bind(code,label,f,parent=a.desk){
       const b=document.createElement('button');b.type='button';b.textContent=label;
       b.dataset.a=code;callbacks[code]=f;parent.append(b);return b;
     },
     pad(codes){$('.pad').innerHTML=codes.map(([k,t])=>'<button data-hold="'+k+'">'+t+'</button>').join('')},
     tod(k,min){a.minutes=min;if(ctx.getTod()!==k)ctx.setTod(k)},
     place(x,y,z,angle){
       a.origin=new T.Vector3(x,y,z);a.angle=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle);
     }
   };
   a.stats('鹭岛八景','准备中…',0);
   callbacks.end=()=>end();callbacks.capture=()=>{snap(trips.find(t=>t[0]===id)[1]);a.note('照片已拍摄 · 在八景相册查看');sound()};
   let drag;
   const face=$('.glass');
   on(face,'pointerdown',e=>{
     const b=e.target.closest('[data-hold]');
     if(b){keys.add(b.dataset.hold);b.setPointerCapture(e.pointerId);return}
     if(e.target.closest('button,input,select,.extra > *'))return;
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:0};face.setPointerCapture(e.pointerId);a.down?.(drag.x,drag.y);
   });
   on(face,'pointermove',e=>{
     if(!drag||drag.id!==e.pointerId)return;
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
     drag.m+=Math.hypot(dx,dy);a.drag?.(dx,dy,drag.x,drag.y);
   });
   function up(e){
     if(e.target.dataset.hold)keys.delete(e.target.dataset.hold);
     if(drag?.id!==e.pointerId)return;
     a.up?.(drag.x,drag.y,drag.m);drag=null;
   }
   on(face,'pointerup',up);on(face,'pointercancel',up);on(window,'blur',()=>{keys.clear();drag=null});
   a.tick=dt=>{
     if(loading)return;
     if(a.ttl>0&&(a.ttl-=dt)<=0)tip.textContent='';
     a.t+=dt;a.step(dt);
     if(a.origin){
       C.position.copy(cam.position).applyQuaternion(a.angle).add(a.origin);
       C.quaternion.copy(a.angle).multiply(cam.quaternion);C.fov=cam.fov;
       C.updateProjectionMatrix();C.updateMatrixWorld();
     }
   };
   a.tick.focusCamera=true;
   a.tick.reefOnly=id==='reef';
   a.tick.diningView=(r,city)=>{
     if(!a.tick.reefOnly)city();
     if(!a.origin&&!a.tick.reefOnly)return;
     if(cam.aspect!==C.aspect){cam.aspect=C.aspect;cam.updateProjectionMatrix()}
     if(a.tick.reefOnly){r.render(scene,cam);return}
     const auto=r.autoClear;
     try{r.autoClear=false;r.clearDepth();r.render(scene,cam)}finally{r.autoClear=auto}
   };
   ctx.cutscene=a.tick;
   try{
     const mod=await ({rail:()=>import('./bay_rail.js?v=1012'),pet:()=>import('./bay_pet.js?v=1012'),
       home:()=>import('./bay_home.js?v=1012'),show:()=>import('./bay_show.js?v=1012'),reef:()=>import('./bay_reef.js?v=1012')})[id]();
     await mod.enter(a);loading=false;
     a.tick(0);
   }catch(e){console.error('旅程',id,e);end(false);ctx.toast('体验暂时无法开启',e.message)}
 }
 function keyPress(e){
   if(host.hidden||e.altKey||e.ctrlKey||e.metaKey)return;
   const k=e.code;
   e.stopImmediatePropagation();
   if(k==='Tab'){
     const items=[...root.querySelectorAll('button,a,select')].filter(b=>!b.disabled&&b.getClientRects().length);
     const i=items.indexOf(root.activeElement);e.preventDefault();
     items[(i+(e.shiftKey?-1:1)+items.length)%items.length]?.focus();return;
   }
   if(k==='Enter'&&root.activeElement?.tagName==='BUTTON')return;
   if(loading)return;
   if(k==='Escape'||(!run&&k==='KeyY')){
     e.preventDefault();if(!e.repeat)run?(run.askExit||end)():page==='hub'?close():open();return;
   }
   if(run){
     e.preventDefault();run.keys.add(k);
     if(!e.repeat)(k==='KeyC'?run.callbacks.capture:run.callbacks[k]||run.bindings[k])?.();
   }
 }

 window.addEventListener('keyup',e=>run?.keys.delete(e.code),true);
 root.addEventListener('click',e=>{
   const b=e.target.closest('button[data-a]');if(!b||loading)return;
   const k=b.dataset.a;if(run){run.callbacks[k]?.();return}
   sound();choose(k).catch(e=>{console.error('旅途',e);ctx.toast('请稍后重试')});
 });
 const invite=document.createElement('button');
 invite.type='button';invite.id='islandInvite';invite.hidden=true;
 invite.style.cssText='position:fixed;left:50%;top:15%;transform:translateX(-50%);z-index:8;background:#183f57;color:#fff9ea;font:bold 14px/1.4 "Microsoft YaHei";border-radius:24px;border:2px solid #ffe5ae;padding:9px 16px;cursor:pointer;box-shadow:0 5px 13px #08283f44';
 document.body.append(invite);
 const starts=bayStops(ctx);let previous=null,check=0;
 function arriveTrip(){
   if(!previous||!host.hidden||blocked())return;
   const trip=previous.trip;invite.hidden=true;previous=null;choose(trip);
 }
 invite.onclick=arriveTrip;
 addEventListener('keydown',e=>{
   if(e.code==='KeyE'&&e.altKey&&!e.repeat&&!invite.hidden&&previous){
     e.preventDefault();e.stopImmediatePropagation();arriveTrip();
   }
 },true);
 ctx.onFrame.push(dt=>{
   check-=dt;if(check>0)return;check=.18;
   const p=ctx.__P;
   const available=p&&host.hidden&&ctx.getMode()==='walk'&&!ctx.sport?.busy()&&!ctx.indoor?.state()?.on&&!ctx.parks?.active()&&!ctx.firstSchool?.active&&!document.querySelector('#bigmap.on')&&!blocked();
   const o=available&&starts.find(a=>Math.hypot(p.x-a.x,p.z-a.z)<13&&Math.abs(p.y-(a.trip==='reef'?2:ctx.ground(a.x,a.z)))<3.6);
   if(o===previous)return;
   previous=o;invite.hidden=!o;if(o)invite.textContent=o.n+'　开始体验  Alt + E';
 });
 ctx.bay={keyPress,open,close,choose,race,park,stamp,count,state,life,snap,afterDraw,get current(){return run},get lightMinutes(){return run?.minutes}};
 const target=new URLSearchParams(location.search).get('bay');
 if(target)setTimeout(()=>{
   if(!host.hidden)return;
   if(['sports','hotels','journey'].includes(target))return ctx.destinationMap.show(target);
   if(target.startsWith('hotel-')){
     const hotel=ctx.outings.choices.find(o=>o.cat==='酒店'&&o.id===target.slice(6));
     if(hotel)return ctx.destinationMap.hotel(hotel);
   }
   if(target.startsWith('court-')){
     const court=ctx.courts?.find(target.slice(6));
     if(court)return ctx.destinationMap.focus(court);
   }
   open(target==='life'&&window.island300?'life':'hub');
 },800);
}
