import {panels,condition,impactAt,estimate,wearBook} from './car_wear.js?v=1012';
import {dentCar} from './car_dents.js?v=1012';

export function serviceBay(ctx,S){
  let model=null,id='',state=condition({}),card=null,age=0,recent=null,timer=0,owned=false,bounce=0,roll=0,pitch=0;
  const book=wearBook(localStorage),enabled=!new URLSearchParams(location.search).has('oldcrash');
  const active=()=>enabled&&id&&S.on&&ctx.getMode?.()==='drive'&&ctx.drive?.vehicle==='car';
  const skin=document.createElement('style');
  skin.textContent=`
    #vehicleEnergy .wearTag{color:#9a3922;background:#fff0d9;border-color:#eabd80;font-weight:bold}
    #vehicleEnergy .wearTag[hidden],#careShop[hidden]{display:none!important}
    #careShop{position:fixed;inset:0;display:grid;place-items:center;background:#1120346e;z-index:1300;font-family:inherit;color:#342e2c}
    #careShop *{box-sizing:border-box}
    #careShop .care-paper{position:relative;width:min(430px,95vw);max-height:92dvh;overflow:auto;padding:20px;border-radius:22px;background:#fffaf1;box-shadow:0 16px 50px #0d172c55;border:1px solid #efddc4}
    #careShop h2,#careShop p{margin:0} #careShop h2{font-size:21px;line-height:1.5}
    #careShop .care-kicker{font-size:12px;letter-spacing:2px;color:#ac582e;font-weight:800;margin-bottom:5px}
    #careShop .care-info{color:#776052;font-size:13px;margin:6px 0 13px;line-height:1.6}
    #careShop .care-total,#careShop .care-row{display:flex;align-items:center;gap:8px;padding:7px 0}
    #careShop .care-row{font-size:14px;border-top:1px solid #f0dfc8}
    #careShop .care-row span{flex:1}#careShop .care-row i{width:62px;border-radius:8px;background:#eddfd1;height:6px;overflow:hidden}
    #careShop .care-row em{display:block;height:100%;background:#e37544}
    #careShop .care-row b,#careShop .care-total b{min-width:56px;text-align:right;font-variant-numeric:tabular-nums}
    #careShop .care-total{border-top:2px dashed #ebd4ba;justify-content:space-between;padding-top:14px;margin-top:5px}
    #careShop .care-total b{font-size:24px;color:#b7431d}
    #careShop button{background:#ffead1;color:#693821;font:inherit;font-weight:800;border-radius:14px;border:0;cursor:pointer;min-height:42px}
    #careShop button:hover{filter:brightness(1.065)}
    #careShop .care-close{position:absolute;right:14px;top:14px;min-height:34px;width:34px;border-radius:50%;font-size:22px}
    #careShop .care-action{display:flex;gap:8px}
    #careShop .care-action button{flex:1}
    #careShop .care-pay{background:#e85620;color:white}
    #careShop .care-action button:disabled{background:#d5c8ba;color:#625248;cursor:default}
    #careShop progress{width:100%;height:16px;accent-color:#2c9781}
    @media(max-height:600px){#careShop .care-paper{padding:14px 19px}#careShop .care-row{padding:4px 0}#careShop .care-info{margin:4px 0 8px}}
  `;
  const ui=document.createElement('section'),tag=document.createElement('button');
  ui.id='careShop';ui.hidden=true;tag.className='wearTag';tag.hidden=true;
  ui.setAttribute('role','dialog');ui.setAttribute('aria-modal','true');ui.setAttribute('aria-label','车辆检修');
  if(enabled){document.head.append(skin);document.body.append(ui)}
  function bind(m){
    close();model=m;id=enabled&&m?.vehicleId||'';recent=null;bounce=pitch=roll=0;
    refresh();
  }
  function refresh(){
    const w=id?book.get(id):{};state=condition(w);
    if(id)dentCar(ctx.THREE,model,w);
    tag.hidden=true;timer=0;
  }
  function hit(f,r,speed){
    if(!active()||card)return;
    if(recent&&(age-recent.t<.8||Math.hypot(S.x-recent.x,S.z-recent.z)<1.1&&age-recent.t<5&&Math.hypot(f-recent.f,r-recent.r)<.6))return;
    const h=impactAt({f,r,speed,sturdy:Math.min(1,Math.max(.5,ctx.crashMul?.()??1))});
    if(!h)return;
    recent={x:S.x,z:S.z,t:age,f,r};bounce=.54;
    pitch=h.f*h.level*.0011;roll=-h.r*h.level*.0009;
    const saved=book.hit(id,h);refresh();
    const n=book.get(id)[h.part].n;
    ctx.toast?.(panels[h.part]+' · '+(n<24?'擦伤':n<64?'凹陷':'严重变形'),saved?state.desc+' · 停稳按 U 检修':'当前存档无法写入，本次车损仅在游戏内保留');
    return h;
  }
  function step(dt,car){
    age+=dt;bounce=Math.max(0,bounce-dt);
    return car?state:null;
  }
  function close(){
    if(!card)return;
    if(owned)document.body.classList.remove('xhold');
    owned=false;card=null;ui.hidden=true;ui.replaceChildren();timer=0;
  }
  const busy=()=>ctx.vehicleEnergy?.busy()||ctx.garage?.busy()||ctx.garage?.open||ctx.phoneUI?.open||ctx.cutscene||
    document.body.classList.contains('xhold')||document.body.classList.contains('xscene');
  function nearest(){
    let d=Infinity,s=null;
    for(const a of ctx.vehicleEnergy?.stations||[]){
      if(!a.ready)continue;
      const dist=Math.hypot(a.x-S.x,a.z-S.z);
      if(dist<d){s=a;d=dist}
    }
    return {s,d,here:s&&d<=7&&Math.abs(S.y-s.y)<2};
  }
  function open(){
    if(!active()||busy()||!state.count||card)return;
    if(Math.abs(S.v)>.45){ctx.toast?.('请先停稳','靠边停车后按 U 检修');return}
    const car=ctx.garage.byId(id),{s,d,here}=nearest(),field=!here,bill=estimate(book.get(id),car.price,field);
    const wallet=ctx.wallet,free=wallet.infinite,poor=!free&&wallet.money<bill.total;
    S.v=0;card={id,x:S.x,z:S.z,price:car.price,bill,field,t:null};
    owned=true;document.body.classList.add('xhold');
    document.exitPointerLock?.();
    const range=d>=1000?(d/1000).toFixed(1)+' 公里':Math.ceil(d)+' 米';
    ui.innerHTML=`<div class="care-paper"><button class="care-close" aria-label="取消维修">×</button>
      <p class="care-kicker">鹭岛车坊 · ${field?'道路救援':'到站检修'}</p>
      <h2>${car.n} · ${state.desc}</h2>
      <p class="care-info">${here?s.name+' · 到站免上门费':s?'最近的维修点在 '+s.name+'，距此约 '+range+'。到站可省 ¥25。':'当前可预约上门维修。'}</p>
      ${bill.rows.map(a=>`<div class="care-row"><span>${a.name} · ${a.repair}</span><i><em style="width:${a.n}%"></em></i><small>${a.n}%</small><b>¥${a.fee}</b></div>`).join('')}
      ${field?'<div class="care-row"><span>维修车上门费</span><b>¥25</b></div>':''}
      <div class="care-total"><strong>维修合计</strong><b>¥${bill.total}</b></div>
      <p class="care-info" role="status">${free?'无限金钱已开启，本次不扣余额。':'余额 ¥'+wallet.money+' · '+(poor?'余额不足，请稍后再来。':'修复完成后扣款，按 Esc 可取消。')}</p>
      <div class="care-action">${field&&s?'<button class="care-nav">导航去维修点</button>':''}<button class="care-pay" ${poor?'disabled':''}>${free?'确认修复':poor?'余额不足':'确认支付 ¥'+bill.total}</button></div></div>`;
    ui.hidden=false;
    const quit=ui.querySelector('.care-close');quit.onclick=close;
    const nav=ui.querySelector('.care-nav');
    if(nav)nav.onclick=()=>{close();ctx.quests?.navTo({x:s.x,z:s.z,n:'检修 · '+s.name,d:Math.ceil(d),r0:7})};
    const confirm=ui.querySelector('.care-pay');
    confirm.onclick=()=>{
      if(!card||card.t!==null||poor)return;
      card.t=0;
      ui.querySelector('.care-action').innerHTML='<progress max="2.5" value="0" aria-label="正在检修"></progress>';
      ui.querySelector('[role=status]').textContent='正在修复 · 按 Esc 取消，不收取费用';
    };
    quit.focus();
  }
  if(enabled){
    tag.onclick=open;
    ui.onclick=e=>{if(e.target===ui)close()};
    addEventListener('keydown',e=>{
      if(card){
        if(e.code==='Escape')close();
        if(e.key==='Tab'||e.key==='Enter'&&ui.contains(e.target)||e.key===' '&&ui.contains(e.target))return;
        e.preventDefault();e.stopImmediatePropagation();return;
      }
      if(e.code==='KeyU'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&active()&&state.count&&!busy()&&!e.target.closest?.('input,textarea,[contenteditable]')){
        e.preventDefault();e.stopImmediatePropagation();open();
      }
    },true);
    (ctx.onFrame??=[]).push(dt=>{
      if(card){
        const a=card;
        if(!active()||a.id!==id||Math.hypot(S.x-a.x,S.z-a.z)>.5||!a.field&&!nearest().here){close();return}
        S.v=0;
        if(a.t===null)return;
        a.t+=Math.max(0,dt);ui.querySelector('progress').value=a.t;
        if(a.t>=2.5){
          close();
          const result=book.repair(a.id,a.price,a.field,a.bill.total,ctx.wallet);
          if(result){
            refresh();ctx.toast?.('车辆已修复',!result.saved?'存档无法写入':result.paid?'本次已支付 ¥'+result.paid:'无限金钱 · 未扣款');
          }else ctx.toast?.('未完成维修','余额不足或报价有变，未扣款');
        }
        return;
      }
      timer-=dt;if(timer>0)return;timer=.22;
      if(!tag.parentNode)document.querySelector('#vehicleEnergy')?.append(tag);
      tag.hidden=!active()||!state.count;
      if(!tag.hidden){
        const t=(nearest().here?'在站检修':state.desc)+' · U';
        if(tag.textContent!==t)tag.textContent=t;
      }
    });
  }
  return ctx.carService={bind,hit,step,get held(){return !!card},get state(){return state},get pitch(){return pitch},get roll(){return roll},
    get spring(){return bounce?Math.sin((.54-bounce)*18)*bounce*1.85:0}};
}
