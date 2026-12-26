import {newBoarding,projectVehicle} from './vehicle_projection.js?v=1012';
import {transferMotion,sweep,handoff} from './vehicle_boarding.js?v=1012';
import {appIcon,wavePic,marketCover} from './ui_icons.js?v=1012';
// 鹭约车 · 乘客端。现有厦门城市 WebGL/DOM 中文界面与车库，触屏及键盘共用。
// 行程使用独立车，不改变玩家持有车型，也不复用司机任务的收益、乘客或计时。
import {ENTRANCES} from './entrances.js?v=1012';
import {streetPlanner,rideQuote,cabPath} from './taxi_route.js?v=1012';
import {makeToy} from './toy.js?v=1012';
import {vehicleFinish} from './vehicle_finish.js?v=1012';
import {chassisShade} from './vehicle_ink.js?v=1012';
import {cabDisplay,paintSample} from './taxi_scan.js?v=1012';
import {taxiStyle} from './taxi_style.js?v=1012';

const SERVICES=[
  {title:'快车',model:'taxi',name:'鹭岛出租车',perk:'方便出行',driver:'林师傅',plate:'闽D·T6208',stars:'4.93',color:'白绿'},
  {title:'舒适',model:'exec',name:'行政轿车',perk:'静音座舱',driver:'陈师傅',plate:'闽D·7M831',stars:'4.96',color:'曜石黑'},
  {title:'礼宾',model:'benz_s',name:'迈巴赫 S 级',perk:'长轴独立后排',driver:'许师傅',plate:'闽D·8L818',stars:'4.99',color:'海夜蓝 / 银'}
];
const KEY='xm.taxiReserve', TRIPS='xm.taxiReceipts';
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const write=(key,v)=>{try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}};
const dist=(p,d)=>Math.hypot(p.x-d.x,p.z-d.z);
const metres=d=>d<1000?Math.round(d)+' 米':(d*.001).toFixed(1)+' 公里';
const clock=d=>{const s=Math.ceil(d);return s<60?s+' 秒':Math.floor(s/60)+' 分 '+(s%60)+' 秒';};
const esc=s=>String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/[ ·・•'’()\s]/g,'').replaceAll('厦大','厦门大学').replaceAll('双子塔','世茂').replaceAll('曾厝安','曾厝垵').replaceAll('花园植物园','园林植物园');
const mallDoors=[
  ['mixc_main',['万象城','厦门万象城','万象城正门'],'mixcIn','1F'],
  ['sm1_main',['SM一期','SM城市广场','SM城市广场一期'],'smIn','B1'],
  ['sm2_main',['SM二期','SM新生活广场']],
  ['mall_main',['世茂广场','世茂商场']],
  ['gate_zhonghua',['中华城','中华城购物中心']],
  ['gate_paji',['磐基','磐基中心','磐基名品中心','磐基名品']],
  ['gate_powerlong',['宝龙一城','宝龙','宝龙广场']],
  ['gate_wanda',['湖里万达','万达广场','湖里万达广场','万达']]   // 地编 12-23：四座商场打车落在正门外
].map(([id,names,mall,floor])=>({door:ENTRANCES.find(e=>e.id===id),names:names.map(norm),mall,floor}));
// 商超系统会把店铺坐标映射到室内（沃尔玛在地下），道路导航始终使用商场外门。
function streetDestination(dest){
  const key=norm(dest.n);
  const match=mallDoors.find(o=>o.door&&(o.names.includes(key)||o.mall&&o.mall===dest.mall));
  if(!match)return dest;
  const [x,z]=match.door.stand;
  return {...dest,x,z,gate:match.door.name+(dest.mall?' · 店铺在 '+match.floor:'')};
}

export function makePassengerTaxi(ctx,{ride,guide,camera,P,mini,blocked,walkAt}){
  if(ctx.taxi)return ctx.taxi;
  const T=ctx.THREE, planner=streetPlanner(ctx,ride,blocked),wallet=ctx.wallet;
  const style=document.createElement('style');style.textContent=taxiStyle;document.head.appendChild(style);
  const app=document.createElement('div');app.id='xm-taxi';
  app.innerHTML=`<div class="xt-back" hidden><section class="xt-page" role="dialog" aria-modal="true" aria-label="鹭约车">
    <header>${appIcon('xp:call')}<b>鹭约车</b><span>乘客出行</span><button data-t="close" aria-label="关闭">×</button></header>
    <main></main><output role="status"></output></section></div>
    <aside hidden><div class="xt-card" hidden><canvas width="400" height="182" aria-label="接单车辆三维预览" role="img"></canvas><span></span><i></i></div><div class="xt-state"></div><div class="xt-ops"></div></aside>`;
  document.body.appendChild(app);
  const $=q=>app.querySelector(q), modal=$('.xt-back'), main=$('main'), info=$('output'),hud=$('aside'),ops=$('.xt-ops');
  const card=$('.xt-card');
  const button=(key,name,design='')=>`<button type="button" data-t="${key}" class="${design}">${name}</button>`;
  const models=new Map(),history=read(TRIPS,[]);
  let pending=read(KEY,null);
  let order=null,draft=null,shown=[],tier=0,active=false,revision=0,cameraMode=0,modeAtStart,drag=0,pivot=null;
  let departing=null;
  let pax=null,guest=null,companionId='',otherSide=null,marker=null,lastHud=0;
  // 车辆本体按需重建。线路只在首次锁价、改签时写入，定位点独立保存，避免每帧序列化路网。
  const PROGRESS=KEY+'.position';
  function forget(){
    write(KEY,null);write(PROGRESS,null);pending=null;
  }
  function abandon(){
    if(!pending||active)return;
    const paid=pending.paid;
    if(!write(KEY,null)){info.textContent='暂时无法更新行程，请稍后重试。';return;}
    pending=null;write(PROGRESS,null);
    if(Number.isFinite(paid)&&paid>0)wallet.add(paid,'鹭约车 · 中断退款');
    ctx.toast?.('上次行程已中止',paid?'预留车费已退回。':'未收取车费。');
  }
  function checkpoint(){
    if(!order)return;
    const {id,s,elapsed,travelled,state,time,hue}=order;
    write(PROGRESS,{id,s,elapsed,travelled,state,time,hue,cameraMode});
  }
  function remember(){
    const {id,tier,paid,price,free,companion,q,travelled,elapsed}=order;
    if(!write(KEY,{id,tier,paid,price,free,companion,travelled,elapsed,
        q:{dest:q.dest,pick:q.pick,drop:q.drop,entry:q.entry,walk:q.walk,feed:q.feed?.pts,path:q.path.pts}})){
      ctx.toast?.('行程空间不足','如果中途刷新，系统将尝试退还车费。');
    }
    checkpoint();
  }
  if(pending){
    if(!pending.id||!pending.q?.path?.length||!SERVICES[pending.tier])abandon();
    else ctx.toast?.('有一笔未完成的行程','打开手机「打车」继续行程或取消退款。');
  }
  addEventListener('pagehide',checkpoint);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()});
  const riding=()=>!!order&&['seated','board','arrive'].includes(order.state);
  function render(body){
    window.xmUI?.hold?.("taxi");revision++;modal.hidden=false;info.textContent='';main.innerHTML=body;main.scrollTop=0;
    if(document.pointerLockElement)document.exitPointerLock?.();
    for(const code in ctx.lagoonKeys)ctx.lagoonKeys[code]=false;
  }
  function close(){if(!order)window.xmUI?.release?.("taxi");modal.hidden=true;revision++;draft=null;shown=[];}
  function origin(){return order?.state==='seated'?order.pos:P;}
  function find(query){
    const q=norm(query.trim()),pool=[],keys=new Set();
    function add(n,x,z,t,rank,alias='',mall){
      if(!n||!Number.isFinite(x+z)||!norm(n+' '+alias).includes(q)||keys.has(n))return;
      keys.add(n);pool.push(streetDestination({n,x,z,t,mall,rank:rank+(norm(n)===q?-5:norm(n).startsWith(q)?-1:0)}));
    }
    // 可步入的场馆用街边落客点，避免旧地标、酒店中心或院区静态 POI 把乘客带到楼后。
    for(const o of ctx.outings?.choices||[]){
      if(o.cat!=='医疗'&&o.walkIn!==true)continue;
      const names=[o.name,o.short,...(o.aliases||[])].filter(Boolean).map(norm);
      if(!names.some(v=>v.includes(q)))continue;
      add(o.name,o.landing?.x??o.x,o.landing?.z??o.z,o.cat||'入口',names.includes(q)?-9:-7,names.join(' '));
    }
    for(const e of ENTRANCES)if(e.stand&&e.kind!=='lift'&&!e.via){
      const m=mallDoors.find(o=>o.door===e);
      add(e.name,...e.stand.slice(0,2),'入口',m?.names.includes(q)?-5:1,m?.names.join(' ')||'');
    }
    for(const a of ctx.hypermarket?.stores||[])add(a.name||a.n,a.x,a.z,'大型商超',-3,'超市 商超 '+a.sub,a.mall);
    for(const a of guide.items||[])add(a.n,a.landing?.x??a.x,a.landing?.z??a.z,a.cat||'地标',2,a.sp||'');
    for(const a of mini.search||[])add(a.n,a.x,a.z,a.t||'地图地点',3);
    for(const o of ctx.vehicleEnergy?.stations||[])if(o.ready)add(o.name,o.x,o.z,'补能站',3);
    return pool.sort((a,b)=>a.rank-b.rank||a.n.length-b.n.length||dist(a,origin())-dist(b,origin())).slice(0,10);
  }
  function destinationImage(a){
    const market=ctx.hypermarket?.stores.find(s=>s.name===a.n);
    const pic=market?marketCover(market.id):ctx.guidePic?.(a.n);
    return pic?'<img class="xt-place" alt="" src="'+pic+'">':appIcon(a.t==='补能站'?'charge':'pin');
  }
  function list(){
    const input=$('input'),q=input.value.trim();
    shown=q?find(q):[];
    $('.xt-list').innerHTML=q?shown.map((a,i)=>button('go'+i,`${destinationImage(a)}<strong>${esc(a.n)}</strong><small>${esc(a.t)} · 直线 ${metres(dist(a,origin()))}</small>`)).join('')||'<p>暂未找到，请换一个路名或地标。</p>':
    '<img src="'+wavePic('s14')+'" class="xt-poster" alt=""><div class="xt-sub">试着输入</div><div class="xt-tags">'+['帝景苑','厦大','SM','机场','曾厝垵','中山医院','白鹭洲'].map(n=>button('kw'+n,n)).join('')+'</div>'+
    (history.length?'<div class="xt-sub">最近行程</div>'+history.slice(0,4).map((h,i)=>button('last'+i,'<strong>'+esc(h.dest.n)+'</strong><small>'+esc(h.service)+' · ¥'+h.paid+' · '+(h.stars?h.stars+' 星':'未评价')+'</small>')).join(''):'');
  }
  function open(){
    if(active)return;
    if(order&&order.state!=='seated')return showRide();
    if(pending){
      const service=SERVICES[pending.tier];
      render('<div class="xt-start">未完成行程 · '+esc(pending.id)+'</div><h2>'+esc(pending.q.dest.n)+'</h2>'+
        '<p>'+service.title+' · '+service.driver+' · '+service.plate+'<br>已预留 ¥'+pending.paid+'，续行不再收费。'+
        (pending.companion?esc(pending.companion.n)+' 同行。':'')+'</p><p>继续将返回上次乘车位置。取消可退回实付车费。</p>'+
        '<div class="xt-rows">'+button('abandon','取消退款')+button('resume','继续行程','xt-primary')+'</div>');
      return;
    }
    if(!order&&ctx.getMode()==='fly')return render('<h2>先回到街边</h2><p>切到步行，走到附近道路旁再叫车。</p>'+button('close','知道了','xt-primary'));
    if(!order&&unavailable())return render('<h2>请先回到街边</h2><p>结束当前行程或工作，下车走到街边，再打开鹭约车。</p>'+button('close','知道了','xt-primary'));
    render(`<div class="xt-start">${order?'行程中 · 修改目的地':'上车点 · '+esc(ctx.whereAmI?.(P.x,P.z)||'当前位置')}</div>
    <label for="xt-in">${order?'接下来去哪儿？':'你想去哪儿？'}</label>
    <input type="search" id="xt-in" aria-label="输入目的地" placeholder="输入景点、医院、酒店、商场或路名" maxlength="54" autocomplete="off">
    <div class="xt-list"></div>`);
    list();$('input').focus();
  }
  function unavailable(){
    return ctx.getMode()!=='walk'||ctx.cutscene||ctx.trade?.loaded?.()||ctx.hospital?.inside?.()||P.air||
      ['pickup','trip','board'].includes(ride.R.st)||Math.abs(P.y-ctx.ground(P.x,P.z))>3||P.y<.35;
  }
  const tariff=(q,i)=>rideQuote(q.path.len+(order?.travelled||0),i);
  function quote(dest){
    if(!dest||active||pending)return;
    const store=ctx.hypermarket?.stores?.find(s=>s.name===dest.n);
    dest=streetDestination(store?{...dest,mall:store.mall}:dest);
    const change=!!order;
    render('<h2>'+esc(dest.n)+'</h2><p>正在核对路网和上车点…</p>');
    const v=revision;
    setTimeout(()=>{
      if(revision!==v)return;
      const plan=planner.plan(origin(),dest,change);
      if(plan.error)return render('<h2>'+esc(dest.n)+'</h2><p>'+esc(plan.error)+'</p>'+button('back','换个地点','xt-primary'));
      draft=plan;tier=order?.tier||0;companionId=order?.companion?.id||'';otherSide=null;showQuote();
    },35);
  }
  function showQuote(){
    const q=draft,change=!!order;
    const top=change?'已行驶 '+metres(order.travelled):'走到上车点约 '+metres(q.entry);
    const people=ctx.gifts?.NPC||[];
    const companions=!change&&tier&&people.length?'<div class="xt-pair"><label for="xt-pal">邀请街坊</label><select id="xt-pal"><option value="">独自乘车</option>'+
      people.map(o=>'<option value="'+esc(o.id)+'"'+(companionId===o.id?' selected':'')+'>'+esc(o.n)+' · '+esc(o.role||'同行')+'</option>').join('')+'</select></div>':'';
    render(`<div class="xt-start">${top}${change?'':button('side',otherSide?'换回原上车点':'换到反向车道','xt-opposite')}</div><h2>${esc(q.dest.n)}</h2>
      <p>乘车 ${metres(q.path.len)} · 预计 ${clock(q.path.len/15+3)}<br>下车后步行约 ${metres(q.walk)} 到${esc(q.dest.gate||'入口')}</p>
      ${SERVICES.map((s,i)=>change&&i!==tier?'':button('tier'+i,`<img class="xt-vehicle" alt="" src="${wavePic('u'+(11+i))}"><span><b>${s.title}</b>　${s.name}<small>${s.perk}${change?'':' · 约 '+clock(wait(q,i))+' 来接'}</small></span><em>¥${tariff(q,i)}</em>`,'xt-fare'+(i===tier?' chosen':''))).join('')}
      ${companions}<p>${change?'全程新价含已行驶里程，差额多退少补。':'接驾免费，确认后锁价并预留车费。上车前可免费取消。'}${(order?order.free:wallet.infinite)?'无限金钱已开启，实付 ¥0。':''}</p>
      <div class="xt-rows">${button('back','重新输入')}${button('request',change?'确认改签':'确认叫车','xt-primary')}</div>`);
  }
  const wait=(q,i)=>{
    const min=(ctx.game.clock?.()??0)%1440;
    const peak=min>=450&&min<570||min>=1020&&min<1170;
    return q.feed.len/11+3+2*i+(ctx.weather?.wet>.35?3:0)+(peak?4:0);
  };

  function plate(m,text){
    const c=document.createElement('canvas');c.width=512;c.height=160;
    const g=c.getContext('2d');g.fillStyle='#1655a4';g.fillRect(0,0,512,160);
    g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(7,7,498,146);
    g.font='bold 95px Microsoft YaHei';g.textAlign='center';g.fillStyle='#fff';g.fillText(text,256,115,450);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
    for(const obj of m.group.children)if(obj.userData.vehiclePlate)obj.material.map=tex;
  }
  async function loadCar(i){
    if(departing&&departing.car===models.get(i))clearDeparture();
    if(models.has(i))return models.get(i);
    const service=SERVICES[i],m=await ctx.garage.model(service.model,true);
    if(!m?.doors?.rr)throw Error('无法打开乘客车门，请改选车型。');
    const root=m.group,finish=vehicleFinish(ctx);finish.setup(m);finish.update(0,false);
    plate(m,service.plate);chassisShade(T,root,2*m.hw,2*m.hl);
    const toy=makeToy(T),driver=toy.chibi({sit:true,shirt:i?'#363b58':'#428188',pants:'#182339',hair:'#342638',collar:true});
    driver.userData.pose?.('drive');
    const eye=root.worldToLocal(m.eye.getWorldPosition(new T.Vector3()));
    driver.scale.setScalar(.81);driver.position.copy(eye);driver.position.x=m.steer?.position.x||.37;
    driver.position.z+=.138;driver.position.y-=1.02;root.add(driver);
    const object={m,root,finish,driver,eye,base:m.steer?.quaternion.clone()};
    models.set(i,object);return object;
  }
  function pay(price){
    const before=order?.paid||0,free=order?.free??wallet.infinite,paid=free?0:price;
    const delta=paid-before;
    if(delta>0&&wallet.infinite!==free){info.textContent='资金模式已切换，改签前请恢复原模式。';return null;}
    if(delta>0&&!wallet.spend(delta,order?'鹭约车 · 改签补款':'鹭约车 · 预留车费')){
      info.textContent='余额不足，还差 ¥'+(delta-wallet.money);return null;
    }
    if(delta<0)wallet.add(-delta,'鹭约车 · 改签退款');
    write(KEY,{paid});return {paid,free,price};
  }
  async function resume(){
    if(active||order||!pending)return;
    if(unavailable()){info.textContent='先回到地面步行，再继续上次行程。';return;}
    active=true;const v=revision;
    try{
      const {id,tier:i,paid,price,free,q:data,companion}=pending;
      const at=read(PROGRESS,null),state=at?.id===id?at:pending;
      const seated=['board','seated','arrive'].includes(state.state)||!data.feed;
      const path=cabPath({pts:data.path},ctx.ground,ctx),feed=data.feed?cabPath({pts:data.feed},ctx.ground,ctx):null;
      const q={...data,path,feed,at:path.pose(0),end:path.pose(path.len)};
      const car=await loadCar(i);
      if(v!==revision)return;
      if(unavailable()){info.textContent='请先结束当前行程。';return;}
      const s=state.state==='board'?0:Math.max(0,Math.min(state.s||0,(seated?path:feed).len));
      order={id,tier:i,paid,price,free,q,companion,car,state:'wait',s:seated?0:s,
        yaw:null,view:null,hue:state.hue||0,openness:0,time:0,travelled:state.travelled||0,
        elapsed:state.elapsed||0,driver:SERVICES[i]};
      modeAtStart=ctx.getMode();ctx.scene.add(car.root);
      close();
      if(seated){
        board(true);order.state='seated';order.s=s;
        cameraMode=state.cameraMode||0;
        car.m.saloon?.light(order.hue);
        move(path,0,16);sitView();
      }else{
        walkAt(q.pick.x,q.pick.z,q.pick.yaw,true);
        beginBeacon();move(feed,0,11);
        if(state.state!=='wait')order.state='approach';
      }
      pending=null;showRide();checkpoint();
      ctx.toast?.('继续上次行程','原车费不变 · '+q.dest.n);
    }catch(e){
      if(order){const prev=pending;clean();pending=prev;write(KEY,pending);open();}
      console.error('恢复行程',e);info.textContent='无法恢复上次乘车位置，可以取消退款。';
    }finally{active=false;}
  }
  async function request(){
    if(active||!draft||pending)return;
    const q=draft,i=tier;
    if(order){
      const charge=pay(tariff(q,i));if(!charge)return;
      Object.assign(order,charge,{q,s:0});remember();
      order.car.m.saloon?.cabinText(q.dest.n,order.price);navigate(q.path);close();showRide();return;
    }
    const v=revision;
    active=true;info.textContent='正在为你匹配附近司机…';
    try{
      const car=await loadCar(i);if(v!==revision)return;
      if(unavailable()||dist(P,q.at)>q.entry+6){info.textContent='上车位置发生变化，请返回重新选点。';return;}
      const charge=pay(tariff(q,i));if(!charge)return;
      const delay=wait(q,i)-q.feed.len/11-2;
      const person=i&&ctx.gifts?.NPC?.find(o=>o.id===companionId);
      const companion=person?{id:person.id,n:person.n}:null;
      order={...charge,id:'XM'+Date.now().toString(36).toUpperCase(),q,car,companion,elapsed:0,hue:0,state:'dispatch',tier:i,delay,s:0,time:0,travelled:0,view:0,openness:0,yaw:null,driver:SERVICES[i]};
      modeAtStart=ctx.getMode();
      remember();close();showRide();beginBeacon();
      ctx.toast?.(order.driver.driver+'已接单',order.driver.color+' · '+order.driver.plate);
    }catch(e){console.error('鹭约车',e);info.textContent='暂无可用车辆，请换一个车型。';}
    finally{active=false;}
  }
  function inside(on){
    const {m}=order.car;
    if(m.interior)m.interior.visible=on;
    if(m.exteriorSeats)m.exteriorSeats.visible=!on;
    for(const pane of m.glass)pane.opacity=on?.08:.52;
    m.saloon?.setInside(on);
  }
  function beginBeacon(){
    if(!marker){
      marker=new T.Group();
      const mat=document.createElement('canvas');mat.width=mat.height=256;
      const brush=mat.getContext('2d'),tau=Math.PI*2;
      brush.translate(128,128);
      const aura=brush.createRadialGradient(0,0,28,0,0,126);
      aura.addColorStop(0,'#00a98d1e');aura.addColorStop(.66,'#45dacc48');aura.addColorStop(.79,'#79fff594');aura.addColorStop(1,'#45f8f400');
      brush.fillStyle=aura;brush.fillRect(-128,-128,256,256);
      const arc=(r,line,c,a=0,b=tau)=>{
        brush.strokeStyle=c;brush.lineWidth=line;brush.beginPath();brush.arc(0,0,r,a,b);brush.stroke();
      };
      arc(97,5,'#effffb');arc(91,2,'#8cffec');
      for(let i=0;i<8;i++)arc(111,5,(i%2)?'#ffb85c':'#74ffec',i*tau/8,(i+.79)*tau/8);
      for(let i=0;i<40;i++)arc(81,4,'#f6ffefa6',i*tau/40,(i+.5)*tau/40);
      const glow=new T.CanvasTexture(mat);glow.colorSpace=T.SRGBColorSpace;
      const ring=new T.Mesh(new T.PlaneGeometry(1.75,1.75).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
      const c=document.createElement('canvas');c.width=384;c.height=112;
      const g=c.getContext('2d'),shade=g.createLinearGradient(0,0,384,86);
      shade.addColorStop(0,'#073c51');shade.addColorStop(1,'#0c8579');
      g.fillStyle=shade;g.strokeStyle='#84ffea';g.lineWidth=4;
      g.beginPath();g.roundRect(3,3,378,85,41);g.fill();g.stroke();
      g.beginPath();g.moveTo(174,84);g.lineTo(210,84);g.lineTo(192,111);g.fill();
      g.fillStyle='#ffa647';g.beginPath();g.arc(51,45,23,0,tau);g.fill();
      g.fillStyle='#fff';g.beginPath();g.arc(51,45,10,0,tau);g.fill();
      g.font='bold 42px Microsoft YaHei';g.textAlign='center';g.fillText('鹭约车 · 上车点',220,60);
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
      const flag=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false}));
      flag.position.y=2.45;flag.scale.set(2.75,.81,1);flag.renderOrder=23;marker.add(ring,flag);
    }
    const pick=order.q.pick;
    const feed=order.q.feed,road=feed?.pose(feed.len);
    marker.position.set(pick.x,Math.max(ctx.ground(pick.x,pick.z),road?.y??0)+.105,pick.z);
    ctx.scene.add(marker);
    const pin=order.pin={...pick,label:'约',color:'#077567'};
    (ctx.mapMarks??=[]).push(pin);
    navigate(order.q.feed);
  }
  function stopBeacon(){
    marker?.removeFromParent();
    const marks=ctx.mapMarks,i=marks?.indexOf(order.pin);
    if(i>=0)marks.splice(i,1);
  }
  function navigate(path){
    if(!order.nav)order.previous=ctx.nav;
    ctx.nav=order.nav={route:path.pts,endColor:'#24cbad'};
  }
  function turnDoor(r){
    const door=r.car.m.doors.rr;
    door.quaternion.copy(door.userData.q0);
    door.rotateY((door.userData.openSign||1)*r.openness*.98);
  }
  // 付款后乘客留在路边，车身沿扫描线回收。再次叫到同款车时先结束上一次显示。
  function clearDeparture(){
    if(!departing)return;
    const {scan,car}=departing;
    scan.dispose();car.root.removeFromParent();car.root.visible=true;
    departing=null;
  }
  function depart(car){
    clearDeparture();
    const {root,m}=car;
    ctx.scene.add(root);
    const scan=projectVehicle(ctx,root,{h:m.h,hw:m.hw,hl:m.hl,duration:1.62,depart:true});
    if(scan)departing={scan,car};
    else root.removeFromParent();
  }
  function stopDisplay(r){
    r.display?.finish();r.display=null;card.hidden=true;
  }
  function clean(){
    stopBeacon();
    const r=order;
    if(r&&ctx.nav===r.nav)ctx.nav=r.previous||null;
    if(ctx.cutscene===trip)ctx.cutscene=null;
    stopDisplay(r);r.scan?.dispose();r.scan=null;
    r.transfer?.cancel?.();r.transfer=null;
    if(r.boarder){r.boarder.removeFromParent();r.boarder.userData.disposeRig?.();r.boarder=null}
    r.car.root.visible=true;
    r.openness=0;turnDoor(r);inside(false);
    r.car.root.removeFromParent();
    if(pax)pax.removeFromParent();
    guest?.removeFromParent();
    if(r.saved){camera.fov=r.saved.fov;camera.near=r.saved.near;camera.updateProjectionMatrix();}
    order=null;hud.hidden=true;app.classList.remove('ontrip');close();
    forget();
  }
  function cancel(forced=false){
    if(!order||(!forced&&riding()))return;
    const paid=order.paid;
    clean();if(paid)wallet.add(paid,'鹭约车 · 取消退款');
    ctx.toast?.('行程已取消',paid?'已退回 ¥'+paid:'车费已取消');
  }
  function board(resuming=false){
    const r=order;if(r?.state!=='wait'||ctx.cutscene)return;
    if(!resuming&&Math.abs(P.y-r.pos.y)>2){ctx.toast?.('请到路边上车','司机在地面候车点等你');return;}
    if(!resuming&&dist(P,r.q.pick)>6&&dist(P,r.pos)>5){ctx.toast?.('请靠近上车点','距离 '+metres(dist(P,r.q.pick)));return;}
    stopDisplay(r);r.scan?.dispose();r.scan=null;
    close();stopBeacon();
    if(document.pointerLockElement)document.exitPointerLock?.();
    const toy=makeToy(T);
    if(!pax)pax=new T.Group();
    toy.setLook(pax,{...(ctx.avatar?.get()||ctx.wear?.look()||{}),av:1,sit:true});
    pax.userData.pose?.('sit');r.car.root.add(pax);pax.scale.setScalar(.79);
    pax.position.set(-.36,r.car.eye.y-1.01,[-.95,-1.13,-1.18][r.tier]);
    if(r.companion){
      const o=ctx.gifts?.NPC?.find(p=>p.id===r.companion.id);
      if(o){
        guest??=new T.Group();
        toy.setLook(guest,{shirt:o.shirt,pants:o.pants,hair:o.hair,sit:true,collar:true,hairStyle:({qin:'bob',lin:'bun',xu:'side'})[o.id]||'short'});
        guest.userData.pose?.('sit');guest.scale.setScalar(.79);guest.position.copy(pax.position);guest.position.x=.36;
        guest.name='同行 · '+o.n;r.car.root.add(guest);
      }
    }
    cameraMode=0;drag=0;
    r.state='board';r.time=0;r.saved={fov:camera.fov,near:camera.near};
    r.car.m.saloon?.cabinText(r.q.dest.n,r.price);
    ctx.cutscene=trip;trip.focusCamera=true;app.classList.add('ontrip');
    navigate(r.q.path);inside(true);showRide();if(!resuming)checkpoint();
    if(newBoarding&&!resuming)crossDoor(r,false);
  }
  // 后排和驾驶席共用跨门槛动作。右后门的镜像在门铰链空间处理。
  function crossDoor(r,exit){
    const actor=makeToy(T).chibi({...ctx.avatar?.get(),av:1,sit:false});
    actor.userData.noFarCull=true;ctx.scene.add(actor);r.boarder=actor;pax.visible=false;
    inside(true);
    r.transfer=transferMotion(ctx,r.car.root,actor,{
      model:r.car.m,passenger:true,exit,rider:pax,start:P,cam:camera,
      done(land,pose){
        actor.removeFromParent();actor.userData.disposeRig?.();r.boarder=r.transfer=null;
        r.openness=0;turnDoor(r);
        if(exit){arrived(land,pose);return}
        r.state='seated';r.view=null;r.time=0;r.s=0;
        r.pan=sweep(ctx,r.car.root,pose,r.car.m,0,true);
        pax.visible=true;showRide();checkpoint();
      }
    });
    r.transfer(0);
  }
  function arrived(land,pose){
    const {id,driver,q,price,paid,travelled,elapsed,companion,car}=order,drop=q.drop;
    clean();
    if(land&&pose){
      const [x,z]=land;
      walkAt(x,z,Math.atan2(q.dest.x-x,q.dest.z-z),true);
      handoff(ctx,pose,'walk',car.root,car.m);depart(car);
    }else walkAt(drop.x,drop.z,Math.atan2(q.dest.x-drop.x,q.dest.z-drop.z),true);
    if(q.walk>18)ctx.quests?.navTo?.({...q.dest,r:10});
    history.unshift({id,dest:q.dest,price,paid,service:driver.title,travelled,elapsed,companion,stars:0});
    history.length=Math.min(8,history.length);write(TRIPS,history);
    ctx.emit?.('taxi_arrival',{name:q.dest.n,paid,metres:travelled,companion,elapsed});
    render(`<div class="xt-start">行程结束 · ${driver.driver}　${driver.plate}</div>
      <h2>已到达 ${esc(q.dest.n)}</h2><p>${companion?esc(companion.n)+' 同行 · ':''}全程 ${metres(travelled)} · 用时 ${clock(elapsed)}<br>步行约 ${metres(q.walk)} 到${esc(q.dest.gate||'入口')}</p>
      <div class="xt-pay">实付 <b>¥${paid}</b><small>${esc(id)}　平台报价 ¥${price}　${paid===0?'无限金钱免单':'已从预留车费结算'}</small></div>
      <label>给这次乘车打个分</label>
      <div class="xt-stars">${[1,2,3,4,5].map(i=>button('rate'+i,'☆')).join('')}</div>
      ${button('close','继续步行','xt-primary')}`);
  }
  function showRide(){
    const r=order;if(!r)return;
    hud.hidden=false;
    ops.innerHTML=riding()?(r.state==='seated'?
      button('cam','V · '+['跟车','豪华后排','侧窗'][cameraMode])+button('light','氛围灯')+button('edit','改目的地')+button('skip','快进','xt-primary'):''):
      (r.state==='wait'?button('board','F · 上车','xt-primary'):'')+button('cancel','取消');
    status();
  }
  function status(){
    const r=order,{q,driver,state}=r;
    const ridingNow=state==='seated';
    let d;
    if(ridingNow)d=(r.companion?r.companion.n+' 同行 · ':'')+'还剩 '+metres(q.path.len-r.s)+'　·　'+clock((q.path.len-r.s)/15+2);
    else if(state==='board'||state==='arrive')d=state==='board'?'正在上车':'已到站 · 正在开门';
    else if(state==='wait')d='司机已到 · 距上车点 '+metres(dist(P,q.pick));
    else d='司机来接你 · '+metres(q.feed.len-r.s)+'　上车点 '+metres(dist(P,q.pick));
    $('.xt-state').innerHTML=`<b>${esc(ridingNow?q.dest.n:driver.driver+'　'+driver.plate)}　¥${r.price}</b>
      <small>${esc(d)}</small>${!riding()?'<small>'+driver.name+' · '+driver.color+' · ★ '+driver.stars+'</small>':''}`;
  }

  function move(path,dt,v){
    const r=order,remain=path.len-r.s;
    let speed=Math.min(v,Math.max(2.2,Math.sqrt(8.5*remain)),Math.max(2.5,Math.sqrt(8*r.s+2)));
    const base=path.pose(r.s),look=path.pose(r.s+9);
    speed*=Math.max(.36,Math.cos(look.yaw-base.yaw));
    const step=Math.min(remain,dt*speed);r.s+=step;
    if(r.state==='seated')r.travelled+=step;
    const next=path.pose(r.s);
    r.yaw??=next.yaw;
    // 车轮看向前方一个滤波周期，抵消平滑车头的滞后。弯心不再横滑，停车时仍对准路肩。
    const heading=path.pose(r.s+Math.max(0,1/9-dt)*speed).yaw;
    const a=heading-r.yaw,turn=Math.atan2(Math.sin(a),Math.cos(a));
    r.yaw+=turn*Math.min(1,dt*9);
    const steer=Math.max(-.42,Math.min(.42,turn*.8));
    const {m,root,finish}=r.car;
    // 路口缓转，最后八码收向道路右侧。下一段在起步时平滑离开路肩。
    const shift=.57*Math.max(0,1-Math.min(path.len-r.s,r.state==='seated'?r.s:16)/9);
    next.x-=shift*Math.cos(r.yaw);next.z+=shift*Math.sin(r.yaw);
    r.pos={...next,yaw:r.yaw};
    root.position.set(next.x,next.y+.045,next.z);
    root.rotation.set(next.pitch,r.yaw,0,'YXZ');
    if(m.steer){m.steer.quaternion.copy(r.car.base);if(m.handwheelAxis)m.steer.rotateOnAxis(m.handwheelAxis,-steer*2.3);else m.steer.rotateZ(-steer*2.3);}
    for(const w of m.wheels||[]){w.rotation.x+=step/.34;if(w.userData.front)w.rotation.y=steer;}
    finish.update(dt,remain<17,steer);
    return r.s>=path.len-.01;
  }
  function sitView(){
    const r=order,p=r.pos,{eye,m}=r.car;
    const rear=cameraMode!==0&&r.state==='seated';
    if(r.view!==rear){
      inside(rear||r.state!=='seated');pax.visible=!rear;r.view=rear;
    }
    const side=cameraMode===2;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw),fov=rear?78:58;
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    if(rear){
      // 中央扶手上方对准前窗，右侧座位看风景；避免把镜头塞进前座椅背。
      const y=eye.y+.10,z=[-.89,-1.07,-1.115][r.tier],x=side?-.315:-.045;
      const yaw=p.yaw+(side?-1.34:0)+drag;
      const ey=p.y+y-z*Math.sin(p.pitch);
      camera.position.set(p.x+c*x+s*z,ey,p.z-s*x+c*z);
      camera.lookAt(camera.position.x+Math.sin(yaw),ey-(side?.045:.108)-p.pitch*Math.cos(yaw-p.yaw),camera.position.z+Math.cos(yaw));
    }else{
      const door=r.state!=='seated',offset=door?-4.6:0,back=door?3.8:7.6;
      let dx=-s*back+c*offset,dz=-c*back-s*offset,dy=door?2.4:3.09;
      for(let t=.28;t<1;t+=.08)if(ctx.camBlocked?.(p.x+dx*t,p.z+dz*t,p.y+1+(dy-1)*t)){
        dx*=t-.11;dz*=t-.11;dy=Math.min(dy,2.1);break;
      }
      camera.position.set(p.x+dx,p.y+dy,p.z+dz);
      camera.lookAt(p.x+(door?0:2.6)*s,p.y+.86,p.z+(door?0:2.6)*c);
    }
    if(r.pan&&(rear||r.state!=='seated'||r.pan(camera,r.time,.57,.57)))r.pan=null;
    Object.assign(P,{x:p.x,z:p.z,y:p.y,yaw:p.yaw,air:false,vy:0});
  }
  function trip(dt){
    const r=order;if(!r)return;
    if(r.transfer){if(modal.hidden)r.transfer(dt);return}
    if(modal.hidden){
      r.time+=dt;
      if(r.state==='seated'){
        r.elapsed+=dt;
        const remaining=Math.ceil((r.q.path.len-r.s)/100);
        if(r.remaining!==remaining){
          r.remaining=remaining;
          r.car.m.saloon?.cabinText(r.q.dest.n,r.price,Math.max(0,r.q.path.len-r.s));
        }
        if(move(r.q.path,dt,16)){
          if(newBoarding)sitView();
          r.state='arrive';r.time=0;showRide();
          if(newBoarding){crossDoor(r,true);return}
        }
      }else{
        r.openness=r.state==='board'?Math.max(0,1-r.time*1.75):Math.min(1,r.time*2);
        turnDoor(r);
        if(r.state==='board'&&r.time>.62){
          r.state='seated';r.s=0;r.time=0;r.view=null;ctx.fieldAudio?.shot('door',.52);showRide();
        }else if(r.state==='arrive'&&r.time>.77){arrived();return;}
      }
    }
    sitView();
  }
  function action(key){
    if(key==='close')close();
    if(key==='back'||key==='edit')open();
    if(key.startsWith('kw')){$('input').value=key.slice(2);list();}
    if(key.startsWith('go'))quote(shown[+key.slice(2)]);
    if(key.startsWith('last'))quote(history[+key.slice(4)].dest);
    if(key.startsWith('tier')&&!active&&!order){tier=+key.slice(4);showQuote();}
    if(key==='side'&&draft&&!order&&!active){
      if(otherSide){draft=otherSide;otherSide=null;}
      else{
        const alternate=planner.plan(P,draft.dest,false,260,draft.at.yaw);
        if(alternate.error){info.textContent='附近反向车道没有安全停靠点，保留原上车点。';return;}
        otherSide=draft;draft=alternate;
      }
      showQuote();
    }
    if(key==='request')request();
    if(key==='resume')resume();
    if(key==='abandon'&&pending&&!active){abandon();if(!pending)open();}
    if(key==='cancel')cancel();
    if(key==='board')board();
    if(key==='light'&&order){order.hue=(order.hue+1)%5;order.car.m.saloon?.light(order.hue);if(!cameraMode)cameraMode=1;showRide();}
    if(key==='cam'&&order){cameraMode=(cameraMode+1)%3;drag=0;showRide();}
    if(key==='skip'&&order?.state==='seated'){
      const {path}=order.q,delta=Math.max(0,path.len-order.s-10);
      order.travelled+=delta;order.elapsed+=delta/15;order.s+=delta;order.yaw=null;
      // 游戏时钟接受分钟。报价、实乘和快进按同一时长计，尊重用户暂停时钟。
      if(ctx.timeScale?.()!==0)ctx.game.advance(delta/(15*60));
      checkpoint();
    }
    if(key.startsWith('rate')){
      const n=+key.slice(4);history[0].stars=n;write(TRIPS,history);
      $('.xt-stars').querySelectorAll('button').forEach((b,i)=>b.textContent=n>i?'★':'☆');
      info.textContent='已提交 '+n+' 星评价，谢谢你！';
    }
  }
  app.addEventListener('input',e=>{if(e.target.id==='xt-in')list();});
  app.addEventListener('change',e=>{if(e.target.id==='xt-pal'&&!order&&!active)companionId=e.target.value;});
  app.addEventListener('click',e=>{
    if(e.target===modal)close();
    const b=e.target.closest('[data-t]');if(b)action(b.dataset.t);
  });
  addEventListener('keydown',e=>{
    if(!modal.hidden){
      e.stopImmediatePropagation();
      if(e.isComposing)return;
      if(e.code==='Escape'){e.preventDefault();close();}
      if(e.code==='Enter'&&e.target.tagName==='INPUT'&&shown.length===1)quote(shown[0]);
      return;
    }
    if(!order||/INPUT|TEXTAREA/.test(e.target?.tagName))return;
    if(!riding()&&!(order.state==='wait'&&e.code==='KeyF'&&dist(P,order.pos)<10))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.repeat)return;
    if(e.code==='KeyF')board();
    if(e.code==='KeyV')action('cam');
    if(e.code==='Space')action('skip');
  },true);
  addEventListener('pointerdown',e=>{
    if(riding()&&cameraMode&&modal.hidden&&e.target.tagName==='CANVAS')pivot=e.clientX;
  });
  addEventListener('pointermove',e=>{
    if(pivot!==null&&riding())drag=Math.max(-1.16,Math.min(1.16,(pivot-e.clientX)*.006));
  });
  addEventListener('pointerup',()=>{pivot=null;drag=0;});
  // 避免行程中点击工具栏把驾驶座和乘客镜头同时打开。
  document.addEventListener('click',e=>{
    if(riding()&&!app.contains(e.target)&&e.target.closest?.('#bar,#mini,canvas')){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  ctx.onFrame.push(dt=>{
    if(departing&&departing.scan.step(dt))clearDeparture();
    const r=order;if(!r)return;
    if(ctx.getMode()!==modeAtStart||(riding()&&ctx.cutscene!==trip)||(!riding()&&(dist(P,r.q.at)>r.q.entry+285||ctx.cutscene))){
      cancel(true);return;
    }
    if(r.state==='dispatch'){
      if((r.delay-=dt)<=0){
        r.state='approach';ctx.scene.add(r.car.root);move(r.q.feed,0,11);
        if(newBoarding){
          r.scan=projectVehicle(ctx,r.car.root,{h:r.car.m.h,hw:r.car.m.hw,hl:r.car.m.hl,duration:2.28,swatch:innerHeight>350?paintSample:null});
          if(r.scan&&innerHeight>350)try{r.display=cabDisplay(ctx,card,r.car,r.scan)}
          catch(e){stopDisplay(r);console.warn('跳过接驾卡片',e)}
        }
      }
    }else if(r.state==='approach'){
      if(move(r.q.feed,dt,11)){
        stopDisplay(r);r.state='wait';r.time=0;showRide();
        ctx.toast?.('司机已到','到右后门附近按 F 上车');
      }
    }else if(r.state==='wait'){
      r.time+=dt;
      r.openness=newBoarding?0:Math.min(1,r.openness+dt*1.64);
      turnDoor(r);r.car.finish.update(dt,true);
      if(r.time>240){cancel(true);return;}
    }
    if(r.scan){
      const over=r.scan.step(dt,r.display?u=>{
        try{r.display.tick(u)}
        catch(e){stopDisplay(r);console.warn('接驾预览不可用',e)}
      }:null);
      if(over){r.display=null;r.scan=null}
    }
    if(!riding()){
      const [ring,flag]=marker.children,range=dist(r.q.pick,P);
      ring.rotation.y+=dt*.48;
      // 按相机距离限幅，近距离不把一个标牌放大到整辆车的宽度。
      flag.position.y=2.39+Math.min(2.46,range*.036);
      const distance=Math.hypot(camera.position.x-marker.position.x,camera.position.z-marker.position.z,camera.position.y-marker.position.y-flag.position.y);
      const w=Math.max(.25,Math.min(21,distance*.38*Math.tan(Math.PI*camera.fov/360)));
      flag.scale.set(w,w*112/384,1);
      flag.material.opacity=Math.min(1,Math.max(0,(distance-.95)*1.55));
    }
    r.saveIn=(r.saveIn||0)-dt;if(r.saveIn<=0){r.saveIn=4;checkpoint();}
    lastHud+=dt;if(lastHud>.38){lastHud=0;status();}
  });
  return ctx.taxi={open,close,cancel,find,plan:planner.plan,quote,request,board,action,
    get visible(){return !modal.hidden;},get riding(){return riding();},get busy(){return !!order;},
    get order(){return order;},get draft(){return draft;},history};
}
