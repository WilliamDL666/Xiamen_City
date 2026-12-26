// 油电记账与驾驶HUD；公里是实际驾驶位移，叫车/传送/复位不耗能也不补满。
import {energyProfile, drivenEnergyCar} from './vehicle_catalog.js?v=1012';
import {createEnergyLedger} from './vehicle_energy_core.js?v=1012';
import {makeFuelStations} from './fuel_stations.js?v=1012';
export function makeVehicleEnergy(ctx,drive) {
  const ledger=createEnergyLedger(localStorage),current=()=>drivenEnergyCar(ctx.garage,drive);
  let session=null,near=null,timer=0,saveT=0,ownsHold=false;
  const hud=document.createElement('aside');hud.id='vehicleEnergy';hud.className='panel';hud.hidden=true;
  hud.innerHTML='<strong></strong><div class="ve-value"></div><meter min="0" max="1" value="1"></meter><small class="ve-range"></small><button class="ve-find">寻找补能站</button><button class="ve-help" hidden>应急补给 ¥40</button>';
  const prompt=document.createElement('div');prompt.id='energyPrompt';prompt.className='panel';prompt.hidden=true;
  const style=document.createElement('style');style.textContent=`#vehicleEnergy{position:fixed;left:16px;top:78px;width:226px;z-index:7;padding:13px;box-sizing:border-box}#vehicleEnergy[hidden],#energyPrompt[hidden],#vehicleEnergy button[hidden]{display:none!important}#vehicleEnergy strong{font-size:15px}#vehicleEnergy .ve-value{font-size:19px;font-weight:900;margin:7px 0}#vehicleEnergy meter{width:100%;height:15px;accent-color:var(--ui-mint)}#vehicleEnergy small{display:block;font-size:12px;margin:6px 0;color:var(--ui-dim)}#vehicleEnergy button{display:block;width:100%;min-height:40px;margin-top:8px;font:inherit;color:var(--ui-ink);background:var(--ui-cream2);border:2px solid var(--ui-rim);border-radius:10px;box-shadow:0 3px 0 var(--ui-rim);cursor:pointer}#vehicleEnergy button:active{transform:translateY(3px);box-shadow:none}#vehicleEnergy button:focus-visible{outline:3px solid var(--ui-mint)}#energyPrompt{position:fixed;left:50%;bottom:154px;transform:translateX(-50%);z-index:9;max-width:540px;padding:10px 20px;text-align:center;font-size:15px}#energyPrompt small{display:block;font-size:12px;color:var(--ui-dim);margin-top:5px}#energyPrompt progress{display:block;width:100%;height:15px;margin-top:8px}`;
  document.head.appendChild(style);document.body.append(hud,prompt);
  const uiBusy=()=>ctx.garage?.open||ctx.garage?.busy()||ctx.phoneUI?.open||ctx.cutscene||ctx.ticketUI?.isOpen||document.body.classList.contains('xscene')||(!session&&document.body.classList.contains('xhold'))||['gshop','xplay','xplask','tpCard'].some(id=>!!document.getElementById(id)?.getClientRects().length);
  const driving=()=>['drive','bike'].includes(ctx.getMode?.())&&drive.S.on;
  const state=()=>ledger.get(current());
  const api=ctx.vehicleEnergy={state,stations:[],busy:()=>!!session,canDrive:()=>!session&&state().amount>0,allowance:m=>session?0:ledger.allowance(current(),m),consume:m=>ledger.consume(current(),m),flush:ledger.flush};
  makeFuelStations(ctx,api);
  const nearest=(type,limit=Infinity)=>api.stations.filter(s=>s.ready&&s.type===type).map(s=>({...s,d:Math.hypot(s.x-drive.S.x,s.z-drive.S.z)})).filter(s=>s.d<=limit&&(!Number.isFinite(limit)||Math.abs(s.y-drive.S.y)<2)).sort((a,b)=>a.d-b.d)[0];
  function stop(msg){session=null;if(ownsHold)document.body.classList.remove('xhold');ownsHold=false;if(msg)ctx.toast?.(msg,'油电按实际补给结算');timer=0;}
  function start(){if(session||!driving()||uiBusy())return false;const s=state(),station=nearest(s.type,7);if(!station)return false;
    if(Math.abs(drive.S.v)>.6){ctx.toast?.('先把车停稳','停稳后按 E 补满');return false;}if(s.capacity-s.amount<.01){ctx.toast?.('已经满了','不重复扣钱');return false;}
    const cost=Math.ceil((s.capacity-s.amount)*s.price);if((ctx.wallet?.money??0)<cost){ctx.toast?.('余额不足',`补满需要 ¥${cost}`);return false;}
    session={id:s.id,station,t:0,amount:s.capacity-s.amount,cost};drive.S.v=0;ownsHold=!document.body.classList.contains('xhold');if(ownsHold)document.body.classList.add('xhold');return true;}
  api.start=start;api.cancel=()=>stop('已取消补给');
  hud.querySelector('.ve-find').onclick=()=>{const s=nearest(state().type);if(!s){ctx.toast?.('补能站还在加载','稍等一下');return;}ctx.quests?.navTo({x:s.x,z:s.z,n:s.name,d:'开进补能车位，停稳按 E',r:7});ctx.toast?.(s.name,`${Math.round(s.d)}米 · ${s.source==='game'?'游戏增设充电点':'OSM站点'}`);};
  hud.querySelector('.ve-help').onclick=()=>{if(!driving()||session||uiBusy()||Math.abs(drive.S.v)>.6||state().amount>0)return;const c=current();if(!ctx.wallet?.spend(40)){ctx.toast?.('余额不足','应急补给需要 ¥40，可步行或换其它车');return;}ledger.fill(c,energyProfile(c).type==='fuel'?3:c.bike?.5:3);ledger.flush();ctx.toast?.('应急补给已送达','少量油电，足够开去补能站');timer=0;};
  addEventListener('keydown',e=>{if(e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;
    if(session){if(e.code==='Escape')stop('已取消补给');if(['KeyE','KeyF','KeyC','KeyY','KeyG','Tab','Digit1','Digit2','Digit3','Digit4','Escape'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}return;}
    if(e.code!=='KeyE'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||!driving()||uiBusy())return;const s=nearest(state().type,7);if(!s)return;start();e.preventDefault();e.stopImmediatePropagation();},true);
  let signature='';
  (ctx.onFrame=ctx.onFrame||[]).push(dt=>{saveT+=dt||0;if(saveT>2){saveT=0;ledger.flush();}
    if(session){const q=session;const s=state();if(!driving()||s.id!==q.id||Math.hypot(drive.S.x-q.station.x,drive.S.z-q.station.z)>8){stop('离开补能车位，已取消');return;}
      q.t+=Math.max(0,dt||0);drive.S.v=0;if(q.t>=3){if(ctx.wallet?.spend(q.cost)){ledger.fill(current(),q.amount);ledger.flush();stop(`补给完成 · ¥${q.cost}`);}else stop('余额不足，补给未结算');}}
    timer-=dt||0;if(timer>0)return;timer=.2;const on=driving();hud.hidden=!on;prompt.hidden=true;if(!on)return;
    const s=state(),electric=s.type==='electric';hud.querySelector('strong').textContent=(electric?'电量':'油量')+' · '+(ctx.garage?.byId(s.id)?.n||s.id);hud.querySelector('.ve-value').textContent=`${s.amount.toFixed(1)} / ${s.capacity} ${s.unit} · ${Math.ceil(s.amount/s.capacity*100)}%`;hud.querySelector('meter').value=s.amount/s.capacity;hud.querySelector('.ve-range').textContent=s.amount===0?'已耗尽，车辆无法行驶':`约可行驶 ${Math.floor(s.range)} 公里 · ${s.km.toFixed(1)}公里里程`;hud.querySelector('.ve-help').hidden=s.amount>0;hud.querySelector('.ve-find').textContent=electric?'寻找充电站':'寻找加油站';
    if(session){prompt.hidden=false;const pct=Math.min(1,session.t/3);if(signature!=='fill'){prompt.innerHTML='<b></b><small></small><progress max="1"></progress>';signature='fill';}prompt.querySelector('b').textContent=(electric?'充电':'加油')+'中 · '+Math.round(pct*100)+'%';prompt.querySelector('small').textContent=`¥${session.cost} · 游戏时间压缩为3秒 · Esc取消不扣钱`;prompt.querySelector('progress').value=pct;return;}
    near=nearest(s.type,7);if(near&&!uiBusy()){prompt.hidden=false;const key=near.id+':'+Math.round(s.amount*10);if(signature!==key){signature=key;prompt.replaceChildren();const b=document.createElement('b'),small=document.createElement('small');b.textContent=`E · ${electric?'充电':'加油'}补满 · ${near.name}`;small.textContent=`约 ¥${Math.ceil((s.capacity-s.amount)*s.price)} · ${s.price}元/${s.unit}（游戏示意价） · 先停稳`;prompt.append(b,small);}}});
  addEventListener('beforeunload',ledger.flush);ctx.on?.('vehicle_use',()=>{ledger.flush();state();timer=0;});
  return api;
}
