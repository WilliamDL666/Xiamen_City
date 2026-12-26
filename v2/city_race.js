import {events,track,timeText,mapPath} from './race_routes.js?v=1012';
import {raceModel} from './race_physics.js?v=1012';
import {stats} from './vehicle_tune.js?v=1012';
const KEY='xm.cityRace.1';
const styles=`
:host{position:fixed;inset:0;z-index:32560;color:#fff8e7;font:600 15px "Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
*{box-sizing:border-box}button{border:none;color:inherit;font:inherit;cursor:pointer;background:#fc9134;border-radius:14px;padding:10px 17px}button:disabled{opacity:.49;cursor:default}button:hover{filter:brightness(1.1)}
.sheet{background:#10193385;display:flex;justify-content:center;align-items:center;width:100%;height:100%;backdrop-filter:blur(4px)}
article{width:min(950px,94vw);max-height:93vh;border-radius:25px;color:#202f44;background:#fff6e7;padding:24px;overflow:auto;box-shadow:0 20px 90px #0911275e}h1,h2,p{margin:0}p{color:#756958;line-height:1.75;font-size:13px}h1{font-size:26px}.line{display:flex;gap:12px;align-items:center;justify-content:space-between}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:18px 0}.route{color:white;text-align:left;padding:15px;font-size:17px;position:relative;overflow:hidden}
.route svg{height:82px;margin:8px auto;width:100%;display:block;background:radial-gradient(#ffffff1a 1px,transparent 1.5px) 0 0 / 12px 12px}
.route small,.route em{display:block;font:500 12px system-ui;line-height:1.7}.route small{opacity:.86}.route em{color:#fff4c2;font-weight:bold}
.back{background:#eae1d1}.note{color:#aa420e}
.hud{position:absolute;inset:0;pointer-events:none;background:linear-gradient(#0f1f3f54,transparent 21%,transparent 81%,#04152d45);text-shadow:0 2px 8px #001e3e}
.hud button{pointer-events:auto;background:#0d213dbd;border:1px solid #fff6;position:absolute;top:22px;right:26px;font-size:13px;color:#fff}
.top{position:absolute;left:3%;top:3%;font-weight:900}.top .rank{font:italic 900 37px system-ui;letter-spacing:-1px}.top .race{font-size:14px}.top .clock{font-size:18px;font-weight:800}.top .gate{font-size:14px;color:#ffe9bd}
.track{position:absolute;left:31%;width:38%;top:4%;height:6px;border-radius:9px;background:#0b183d8f}.track b{display:block;height:100%;background:linear-gradient(90deg,#ff9033,#ffe0a5);border-radius:9px}
.track p,.message,.center{text-align:center;color:#fff;font-size:14px}.track p{margin-top:7px}
.message{position:absolute;top:14%;width:100%;font-size:21px;color:#ffe3b3}.center{position:absolute;top:25%;width:100%;font:italic 900 clamp(46px,7vw,95px) system-ui;color:#ffebc8}
.map,.gauge{width:min(23vh,17vw);aspect-ratio:1;position:absolute;bottom:5%;left:2.7%;filter:drop-shadow(0 5px 15px #07133650)}.gauge{left:auto;right:2.7%}
.bottom{position:absolute;bottom:3%;left:23%;width:54%;text-align:center;font-size:12px;line-height:1.9}.bottom b{font-size:15px;color:#b4ffff}.hints{display:inline-block;border-radius:10px;padding:3px 11px;background:#0b183d85}
.result{width:min(455px,90vw);text-align:center}.result strong{display:block;font:italic 900 50px system-ui;letter-spacing:-1px;margin:8px 0}.result p{font-size:15px}.result .line{margin-top:23px}
@media(max-width:850px){.grid{grid-template-columns:repeat(2,1fr)}.route svg{height:54px}.top .rank{font-size:25px}.hints{font-size:10px}.track{left:38%;width:33%}}
`;
const two=n=>String(n).padStart(2,'0');
export function cityRace(ctx,api){
  const {drive,camera}=api,S=drive.S;
  let book={};try{book=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
  let host,root,run,selected,cache,waiting=false,snapshot,mode='',held={},paused=false;
  const $=s=>root.querySelector(s);
  function key(e){
    if(!host||e.ctrlKey||e.altKey||e.metaKey)return;
    const code=e.code,down=e.type==='keydown';
    if(down&&code==='Escape'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();if(!waiting)close();return}
    if(mode==='race'){
      held[code]=down;
      if(down&&!e.repeat&&code==='KeyR')run?.m.reset();
      if(down&&!e.repeat&&code==='KeyP'){paused=!paused;held={}}
      e.preventDefault();
    }
    if(down)e.stopImmediatePropagation();
  }
  function blur(){held={};if(mode==='race')paused=true}
  function open(){
    if(host||ctx.cutscene||ctx.skyGarage?.inside()||ctx.carmodUI?.visible)return;
    const g=ctx.garage,id=g.G.cur,c=g.byId(id);
    document.exitPointerLock?.();
    host=document.createElement('div');host.id='islandRace';
    root=host.attachShadow({mode:'open'});document.body.appendChild(host);
    addEventListener('keydown',key,true);addEventListener('keyup',key,true);addEventListener('blur',blur);
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||waiting)return;
      if(b.dataset.act==='shop'){close();g.toggle(false);ctx.carmodUI?.open(id);return}
      if(b.dataset.event)start(b.dataset.event);
      else if(b.dataset.act==='retry')start(selected.event.id);
      else if(b.dataset.act==='menu'){restore();menu()}
      else close();
    });
    menu();
    function menu(){
      mode='menu';
      cache??=events.map(e=>{try{return track(ctx,e)}catch(e){console.warn(e);return null}});
      const why=c.bike||c.moto||c.st?.moto||['police','taxi'].includes(id)?'请先在车库选一台私人汽车':g.hasPassenger()||ctx.work?.cur?.()||['trip','pickup'].includes(api.ride?.R?.st)?'请先完成当前订单':'';
      root.innerHTML=`<style>${styles}</style><div class="sheet"><article><div class="line"><h1>鹭岛城市赛车</h1><button data-act="shop">车坊改装</button><button class="back">返回车库</button></div>
        <p>${c.n}　·　${Math.round((ctx.carmodUI?.stats(id)||c.st).MAX*3.6)||0} km/h　·　${ctx.carService?.state.desc||'原厂状态'}</p>
        <div class="grid">${events.map((e,i)=>{
          const t=cache[i],points=t?mapPath(t):'',r=book[e.id];
          return `<button class="route" style="background:linear-gradient(156deg,${e.tone},#172940)" data-event="${e.id}" ${why||!t?'disabled':''}>
          <div class="line">${e.name}<small>${t?(t.length/1000).toFixed(2)+' km':'等待路网'}</small></div><small>${e.area}</small>
          <svg viewBox="0 0 138 78" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline stroke="#142b46" stroke-width="8" points="${points}"/><polyline stroke="#ffce80" stroke-width="3" points="${points}"/>${t?points.split(' ').filter((_,j,a)=>!j||j===a.length-1).map((v,k)=>'<circle cx="'+v.split(',')[0]+'" cy="'+v.split(',')[1]+'" r="4" stroke="#fff" fill="'+(k?'#ff7f22':'#16c7b2')+'"/>').join(''):''}</svg>
          <em>${e.solo?'单人计时':'六车竞速'} · ${r?'最佳 '+timeText(r.time):'首次完赛 ¥80'}</em></button>`;
        }).join('')}</div>
        <p>W 加速　S 刹车　A / D 转向　空格配合转向漂移　Shift 氮气　R 回正　P 暂停　Esc 退赛</p>
        <p>点击赛道开赛，赛段临时封路。消耗爱车的油电，碰撞可能产生车损。完赛后可挑战自己的最佳路线。</p><p class="note">${why}</p></article></div>`;
    }
  }
  function close(){
    if(!host)return;
    const show=mode==='menu';
    restore();host.remove();host=null;mode='';
    removeEventListener('keydown',key,true);removeEventListener('keyup',key,true);removeEventListener('blur',blur);
    if(show)ctx.garage.toggle(true);
  }
  function restore(){
    document.body.classList.remove('xmCircuit');
    if(!snapshot)return;
    const snap=snapshot;snapshot=null;
    if(ctx.cutscene===tick)ctx.cutscene=null;
    run?.fx.dispose();run=null;held={};paused=false;
    ctx.setTod(snap.tod);
    if(snap.mode!=='drive'){
      if(ctx.setMode)ctx.setMode(snap.mode);
      else api.exitDrive([snap.P.x,snap.P.z,snap.P.yaw]);
      Object.assign(api.P,snap.P);
    }
    drive.setVehicle(snap.veh);
    Object.assign(S,snap.S);
    if(snap.mode==='drive'){drive.resume();Object.assign(S,snap.S);drive.update(0,{});drive.camera(camera,0,true)}
    else if(snap.parked)drive.park(true);else drive.stop(false);
    if(snap.mode!=='drive'){camera.position.copy(snap.pos);camera.quaternion.copy(snap.rot)}
    if(snap.target&&ctx.raceControls)ctx.raceControls.target.copy(snap.target);
    camera.fov=snap.fov;camera.updateProjectionMatrix();
  }
  async function start(id){
    if(waiting)return;
    if(run)restore();
    selected=cache.find(t=>t?.event.id===id);if(!selected)return;
    const g=ctx.garage,c=g.byId(g.G.cur);
    waiting=true;
    const note=$('.note');if(note)note.textContent='正在布置封闭赛道…';
    try{
      if(ctx.cutscene||ctx.vehicleEnergy?.busy()||ctx.carService?.held)throw Error('请先完成当前交互');
      const {raceView}=await import('./race_view.js?v=1012');
      const m=raceModel(selected,ctx.carmodUI?.stats(c.id)||stats(c),book[id]);
      const vehicle=await g.model(c.id);
      const fx=await raceView(ctx,selected,m,vehicle);
      snapshot={mode:api.getMode(),veh:drive.vehicle,S:{...S,v:0},P:{...api.P},parked:drive.parked,tod:ctx.getTod(),fov:camera.fov,pos:camera.position.clone(),rot:camera.quaternion.clone(),target:ctx.raceControls?.target.clone()};
      run={fx,m,warm:3.5};mode='race';held={};paused=false;
      g.toggle(false);drive.setVehicle('car');
      if(ctx.vehicleEnergy&&ctx.vehicleEnergy.state().range*1000<selected.length+5)throw Error('续航不足，请先补给');
      Object.assign(S,selected.at(0),{v:0,steer:0,roll:0,vy:0});
      api.enterDrive();ctx.cutscene=tick;
      if(id==='bridge')ctx.setTod('night');else if(snapshot.tod==='sand')ctx.setTod('day');
      document.body.classList.add('xmCircuit');
      root.innerHTML=`<style>${styles}</style><div class="hud">
      <div class="top"><div class="race">${selected.event.name}</div><div class="rank"></div><div class="clock"></div><div class="gate"></div></div>
      <div class="track"><b></b><p></p></div><button>退赛 · Esc</button><div class="center"></div><div class="message"></div>
      <canvas class="map" width="384" height="384"></canvas><canvas class="gauge" width="384" height="384"></canvas>
      <div class="bottom"><b></b><br><div class="hints">W 加速　S 刹车　A D 转向　空格漂移　Shift 氮气　R 回正　P 暂停</div></div></div>`;
      fx.setup(root);
      tick(0);
    }catch(e){
      console.warn('城市赛车',e);
      if(snapshot){restore();close();ctx.garage.toggle(true);ctx.toast(e.message)}
      else if(note)note.textContent=e.message;
    }finally{waiting=false}
  }
  function tick(dt){
    if(mode!=='race'||!run)return;
    const {m,fx}=run;
    if(!paused){
      run.warm-=dt;
      if(run.warm<=0){
        const prev=m.s;
        m.step(dt,held,ctx.weather?.wet||0,ctx.carService?.state,ctx.carService?.hit);
        ctx.vehicleEnergy?.consume(m.s-prev);
      }
    }
    const p=selected.at(m.s,m.side);
    Object.assign(S,p,{v:m.v,yaw:p.yaw+m.heading+m.slip,steer:m.turn*.22,roll:-m.turn*m.v*.00165});
    drive.racePose(paused?0:dt,!!m.brake);
    fx.draw(paused?0:dt);
    const remain=selected.gates[m.gate]-m.s;
    const best=book[selected.event.id]?.splits?.[m.gate-1],delta=m.t&&best!=null?m.splits[m.gate-1]-best:null;
    const split=delta==null?'':Math.abs(delta)<.005?'　·　与最佳持平':('　·　'+(delta>0?'慢 ':'快 ')+Math.abs(delta).toFixed(2)+' 秒');
    $('.center').textContent=paused?'P · 继续':run.warm>0?run.warm>3?'':Math.ceil(run.warm):run.warm>-.76?'出发':'';
    $('.message').textContent=m.ttl>0?m.call:'';
    $('.rank').textContent=selected.event.solo?'计时赛':two(m.place)+' / 06';
    $('.gate').textContent='检查点 '+two(m.gate)+' / '+two(selected.gates.length)+split;
    $('.clock').textContent=timeText(m.t);
    $('.track b').style.width=100*m.s/selected.length+'%';
    $('.track p').textContent=(m.s/1000).toFixed(2)+' / '+(selected.length/1000).toFixed(2)+' km　·　下一门 '+Math.max(0,Math.ceil(remain||0))+' m';
    $('.bottom b').textContent=(m.boost>.5?'氮气加速　':'')+'漂移 '+Math.floor(m.drift)+'　·　氮气 '+Math.round(m.nitro*100)+'%';
    if(m.done)result();
  }
  function result(){
    mode='result';
    const {m}=run,id=selected.event.id,prev=book[id],record=!prev||prev.time>m.t;
    const reward=prev?0:80;
    if(record){
      book[id]={time:m.t,splits:m.splits.slice(),drift:Math.floor(m.drift),trace:m.record};
      try{localStorage.setItem(KEY,JSON.stringify(book[id]))}catch{}
    }
    if(reward)ctx.wallet?.add(reward,'城市赛车 · '+selected.event.name+'首次完赛');
    ctx.bay?.race(id,m);ctx.emit?.('city_race',{id,time:m.t,place:m.place,drift:m.drift});
    restore();
    root.innerHTML=`<style>${styles}</style><div class="sheet"><article class="result">
    <h2>${selected.event.name}</h2><strong>${timeText(m.t)}</strong>
    <p>${selected.event.solo?'完成计时':'第 '+m.place+' 名 / 6 辆'} · 最佳分段 ${(Math.min(...m.splits.map((v,i)=>v-(m.splits[i-1]||0)))).toFixed(2)} 秒 · 漂移 ${Math.floor(m.drift)} 分</p>
    <p>${record?'个人最佳 · 已保存幽灵车':'历史最佳 '+timeText(prev.time)}${reward?' · 首次完赛 +¥80':''}</p>
    <p>${ctx.carService?.state.count?'爱车有车损，停稳后按 U 检修':'临时管制已解除'}</p>
    <div class="line"><button class="back">退出</button><button class="back" data-act="menu">换赛道</button><button data-act="retry">再跑一场</button></div></article></div>`;
  }
  const skin=document.createElement('style');
  skin.textContent='body.xmCircuit > :not(#app):not(#islandRace):not(style):not(script){visibility:hidden!important;pointer-events:none!important}';
  document.head.appendChild(skin);
  return ctx.cityRace={open,close,get active(){return !!host},get lightMinutes(){return run&&selected.event.id==='bridge'?1142:undefined},
    closed:(x,z)=>!!run&&selected.closed(x,z),
    state:()=>({mode,paused,id:selected?.event.id,length:selected?.length,gate:run?.m.gate,s:run?.m.s,v:run?.m.v,side:run?.m.side,t:run?.m.t,boost:run?.m.boost,drift:run?.m.drift,ghost:!!run?.m.ghost,rivals:run?.m.rivals.length})};
}

