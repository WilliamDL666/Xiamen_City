import {parts,stock,fit,stats} from './vehicle_tune.js?v=973';
import {applyMod} from './carmod.js?v=973';
import {studio} from './car_studio.js?v=973';

const css=`
:host{position:fixed;inset:0;z-index:32650;font:600 14px "Microsoft YaHei",sans-serif;color:#30291f;display:grid;grid-template-columns:minmax(0,1fr) clamp(344px,29vw,460px);background:#14213b}
*{box-sizing:border-box}
main{position:relative;overflow:hidden;color:#fff}aside{display:flex;flex-direction:column;background:#fff4e1;padding:20px;gap:14px;min-height:0;box-shadow:-12px 0 40px #15233b35;z-index:1}
button,select{cursor:pointer;border:0;border-radius:13px;background:#ede3d3;color:inherit;font:inherit;padding:10px 12px}
button:hover{filter:brightness(1.04)}button:disabled{opacity:.52;cursor:default}
h1,p{margin:0}h1{font-size:24px}p{font-size:12px;color:#76695e;line-height:1.6}
header,footer,.line,nav,.tools,.summary{display:flex;align-items:center;justify-content:space-between;gap:8px}
header,footer{position:absolute;left:24px;right:24px}header{top:22px;justify-content:flex-start}footer{bottom:22px;align-items:flex-start;flex-direction:column}
header button,select,.tools,.summary,.tip{background:#111f33e8;border:1px solid #e9f5ff4d;box-shadow:0 3px 15px #14243f32;color:white;backdrop-filter:blur(8px)}
select{max-width:62%;font-size:16px}
.tools,.summary,.tip{border-radius:15px;padding:6px;gap:3px}.tools button{background:none;font-size:13px}
.tools .active,nav .active,.primary{background:#ff942f;color:#251b10}
.tip{padding:6px 13px;font-size:12px;color:#fde4bd}
.summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%;padding:14px;gap:16px}.summary small{font-weight:500;opacity:.85}.summary b{display:block;font-size:18px;margin:5px 0;font-variant-numeric:tabular-nums}.summary meter{height:7px;width:100%;display:block;background:#566171;border:0;border-radius:5px;overflow:hidden}meter::-webkit-meter-bar{background:transparent;border:0}meter::-webkit-meter-optimum-value{background:#fd9b3c}.summary em{font:600 12px system-ui;color:#86f6dd}
nav{gap:4px}nav button{padding:9px 2px;flex:1}section{overflow-y:auto;flex:1;scrollbar-width:thin;padding-right:3px}
.item{background:#fffaf1;display:flex;text-align:left;width:100%;align-items:center;padding:9px 10px;gap:11px;border:2px solid #e5d5be;margin-bottom:8px}
.item.on{border-color:#ff9027;background:#ffebc9}.item b{font-size:14px;display:block}.item small{color:#75685e;line-height:1.5;font-size:11px}.item strong{margin-left:auto;color:#a94409;font-size:14px;white-space:nowrap}.item i{width:57px;flex:none;aspect-ratio:1;border-radius:14px;background:linear-gradient(#faefe1,#ecd9bf);display:grid;place-items:center}.item img,.item svg{width:100%;height:100%;object-fit:contain}
.title{margin:4px 0 7px;font-size:13px}.title button{background:none;color:#8c531e;padding:2px;font-size:12px}.price{font-size:22px}.primary{font-size:16px;padding:14px;width:100%}.small button{font-size:12px;padding:9px 6px;flex:1}.message{color:#ae4615;min-height:18px}
@media(max-height:660px){aside{gap:7px;padding:12px}.summary{padding:9px}footer{bottom:12px}.tip{display:none}}
`;
function artwork(it){
  if(['wheel_silver','wheel_bronze','spoiler_carbon','sticker_egret'].includes(it.id))return '<img src="../assets/ui/life/items/'+it.id+'.webp" alt="">';
  const glyph={
    tyre:'<circle cx="30" cy="30" r="19" fill="none" stroke="#213345" stroke-width="10"/><circle cx="30" cy="30" r="20" fill="none" stroke="#677989" stroke-dasharray="2 4" stroke-width="7"/>',
    lamp:'<path fill="#263949" d="M4 29 53 15 46 37 16 44Z"/><path fill="#5af2ff" d="M10 30 49 20 46 25 14 34 M17 37 28 34 26 39 19 40 M32 33 43 30 41 35 30 38"/>',
    seat:'<path d="M16 41 13 10 20 5 37 6 40 15 37 36 48 41 46 52 16 52Z" fill="#253448"/><path d="m19 17 4 20 19 7 M36 14 33 26" fill="none" stroke="#ff8a32" stroke-width="4"/>',
    brake:'<circle cx="30" cy="30" r="22" fill="#8996a6"/><circle cx="30" cy="30" r="10" fill="#313944"/><path d="M35 9Q56 8 51 38L41 40 32 21Z" fill="#ff5b18"/>',
    aero:'<path d="m6 32 40-11 9 11-4 5-39 7Z" fill="#253448"/><path d="m10 40 39-8" stroke="#f18b26" stroke-width="3"/>',
    motor:'<path d="M35 4 10 34 26 34 22 55 50 21H33Z" fill="#ea7521"/>',
    grip:'<path d="M30 4V54" stroke="#202838" stroke-width="9"/><path d="m15 14 29 5-29 5 29 5-29 5 29 5-29 5" fill="none" stroke="#ff882a" stroke-width="4"/>',
    helm:'<circle cx="30" cy="30" r="20" fill="none" stroke="#233042" stroke-width="6"/><path stroke="#233042" stroke-width="6" d="M10 25 30 32 50 25 M30 32V50"/>',
    paint:'<circle cx="30" cy="30" r="21" fill="'+it.color+'"/><path d="M17 27Q18 18 29 16" fill="none" stroke="#fffa" stroke-width="5"/>'
  };
  return '<svg viewBox="0 0 60 60">'+ (glyph[it.slot]||glyph[({stop:'brake',carbon:'aero',glow:'lamp',cabin:'lamp'})[it.slot]]||glyph.aero)+'</svg>';
}
export async function workshop(ctx,{id,item,ITEMS,S,prices,install,save,close}){
  const ga=ctx.garage,el=document.createElement('div'),ui=el.attachShadow({mode:'open'});
  el.id='carWorkshop';document.body.appendChild(el);
  const own=k=>ga.G.owned.includes(k);
  const cars=ga.CAT.filter(c=>!c.bike&&!c.moto&&!c.st?.moto);
  if(!cars.some(c=>c.id===id))id='mint';
  ui.innerHTML=`<style>${css}</style><main><header><button data-act="close">‹ 返回</button>
  <select aria-label="预览车型">${cars.map(c=>'<option value="'+c.id+'">'+c.n+(own(c.id)?'':' · 未购买')+'</option>').join('')}</select></header>
  <footer><div class="tip">拖动旋转 · 滚轮缩放 · 点击配件可取消试装</div><div class="tools"></div><div class="summary"></div></footer></main>
  <aside><div class="line"><h1>配件商城</h1><span class="wallet"></span></div>
  <nav></nav><section></section><div class="line small"><button data-act="reset">还原实车</button><button data-act="clear">全部拆下</button><button data-act="save">保存方案</button><button data-act="restore">载入方案</button></div>
  <div><div class="line"><span class="count"></span><strong class="price"></strong></div><p class="message" role="status"></p></div>
  <button class="primary" data-act="apply"></button></aside>`;
  const $=s=>ui.querySelector(s),studioView=studio(ctx,$('main'));
  let group=parts.find(a=>a[0]===ITEMS[item]?.slot)?.[2]||'车身',angle='外观',draft,model,token=0,busy=false,ready=false,dead=false,queue=Promise.resolve();
  const msg=t=>$('.message').textContent=t;
  function draw(){
    const c=ga.byId(id),old=S.cars[id]||{},q=prices(id,draft),locked=!own(id)||fit(c,'paint');
    const orig=stats(c,old),next=stats(c,draft);
    $('select').value=id;
    $('.wallet').textContent='余额 ¥'+(ctx.wallet.infinite?'∞':ctx.wallet.money);
    $('.tools').innerHTML=['外观','车头','侧面','车尾','座舱'].map(t=>`<button class="${angle===t?'active':''}" data-view="${t}">${t}</button>`).join('');
    $('.summary').innerHTML=[['MAX','极速 km/h',3.6,200],['ACC','加速 m/s²',1,20],['BRK','制动 m/s²',1,30],['grip','抓地指数',100,130]].map(([v,n,x,max])=>{
      const delta=Math.round((next[v]/orig[v]-1)*100);
      return `<div><small>${n}</small><b>${(next[v]*x).toFixed(x===1?1:0)} <em>${delta?(delta>0?'+':'')+delta+'%':''}</em></b><meter min="0" max="${max}" value="${next[v]*x}"></meter></div>`;
    }).join('');
    $('nav').innerHTML=[...new Set(parts.map(a=>a[2]))].map(t=>`<button class="${t===group?'active':''}" data-cat="${t}">${t}</button>`).join('');
    const sc=$('section'),top=sc.scrollTop;
    sc.innerHTML=parts.filter(a=>a[2]===group).map(([slot,n])=>{
      const reason=fit(c,slot);
      return `<div class="line title">${n}<button data-del="${slot}" ${draft[slot]?'':'disabled'}>${draft[slot]?'拆下':'原厂'}</button></div>`+Object.values(ITEMS).filter(o=>o.slot===slot).map(o=>{
        const on=draft[slot]===o.id,price=old[slot]===o.id?'已安装':S.parts[o.id]?'库存 '+S.parts[o.id]:'¥'+o.p;
        return `<button class="item ${on?'on':''}" data-it="${o.id}" ${reason?'disabled':''}><i>${artwork(o)}</i><div><b>${on?'✓ ':''}${o.n}</b><small>${reason||o.d}</small></div><strong>${price}</strong></button>`;
      }).join('');
    }).join('');sc.scrollTop=top;
    $('.count').textContent='改动 '+q.swap.length+' 项 · 需购买 '+q.buy.length+' 件';
    $('.price').textContent='¥'+q.cost;
    $('.primary').disabled=busy||!ready||!!locked||!q.swap.length;
    $('.primary').textContent=!own(id)?'试装展示 · 请先购买车辆':locked||(!ready?'正在试装…':busy?'安装中…':q.cost?'确认下单并安装':'应用方案');
  }
  async function update(load=false){
    const n=++token;ready=false;draw();
    try{
      if(load){model=null;const a=await ga.model(id,true);if(dead||$('select').value!==a.vehicleId)return;model=a;if(n!==token){update();return}}
      if(!model)return;
      const want={...draft},target=model;queue=queue.catch(()=>{}).then(()=>n===token&&!dead?applyMod(target,want):null);const result=await queue;
      if(n!==token||dead)return;
      const fail=Object.keys(want).find(k=>want[k]&&want[k]!==result[k]);
      if(fail)msg('这款车没有可用的'+parts.find(a=>a[0]===fail)?.[1]+'安装位');
      studioView.set(model);studioView.aim(angle);ready=!fail;draw();
    }catch(e){console.error(e);msg('试装载入失败，请换一款配件重试')}
  }
  function pick(){
    draft={...stock,...S.cars[id]};const o=ITEMS[item],why=o&&fit(ga.byId(id),o.slot);
    if(o&&!why)draft[o.slot]=item;
    msg(why||'试装不扣款，替换下来的配件自动返回车库');
    angle=group==='座舱'?'座舱':group==='轮组'?'侧面':'外观';update(true);
  }
  const exit=()=>{if(dead||busy)return;dead=true;removeEventListener('keydown',keys,true);studioView.close();el.remove();close()};
  function keys(e){if(e.key==='Escape'){e.preventDefault();exit()}e.stopImmediatePropagation()}
  addEventListener('keydown',keys,true);document.exitPointerLock?.();
  $('select').onchange=e=>{if(busy)return;id=e.target.value;pick()};
  ui.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b||busy)return;
    const {act,cat,it,del,view}=b.dataset;
    if(act==='close'){exit();return}
    if(view){angle=view;studioView.aim(view);draw();return}
    if(cat){group=cat;angle=group==='座舱'?'座舱':group==='轮组'?'侧面':'外观';studioView.aim(angle);draw();$('section').scrollTop=0;return}
    if(!model)return;
    msg('');
    if(act==='save'){(S.plans??={})[id]={...draft};save();msg('已保存这台车的试装方案');return}
    if(act==='restore'){if(!S.plans?.[id]){msg('还没有保存过方案');return}draft={...S.plans[id]}}
    if(act==='apply'){
      busy=true;$('select').disabled=true;draw();
      const result=await install(id,draft,prices(id,draft).cost);
      busy=false;$('select').disabled=false;msg(result===true?'已安装，原配件已退回库存':result);draw();return;
    }
    item=null;
    if(act==='clear')draft={...stock};
    if(act==='reset')draft={...stock,...S.cars[id]};
    if(it){
      const slot=ITEMS[it].slot;draft[slot]=draft[slot]===it?null:it;
      if(slot==='spoiler')angle='车尾';else if(slot==='lamp')angle='车头';
    }
    if(del)draft[del]=null;
    update();
  });
  pick();
}

