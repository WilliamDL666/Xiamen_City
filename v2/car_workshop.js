import {productArt} from './life_catalog.js?v=1012';
import {parts,stock,fit,stats} from './vehicle_tune.js?v=1012';
import {applyMod} from './carmod.js?v=1012';
import {studio} from './car_studio.js?v=1012';
import {studioShell,glyph} from './summer_shell.js?v=1012';
function artwork(it){
  const src = productArt(it.id);
  if(src)return '<img src="'+src+'" style="border-radius:20%" alt="">';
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
  const ga=ctx.garage;
  const own=k=>ga.G.owned.includes(k);
  const cars=ga.CAT.filter(c=>!c.bike&&!c.moto&&!c.st?.moto);
  if(!cars.some(c=>c.id===id))id='mint';
  const shell=studioShell(ctx,false,cars.map(c=>'<option value="'+c.id+'">'+c.n+(own(c.id)?'':' · 未购买')+'</option>').join(''));
  const {ui,$}=shell;
  let studioView;
  try{studioView=studio(ctx,$('.scene'))}catch(e){shell.cleanup();throw e}
  $('.toprow').innerHTML='<button data-kit="0">湾岸竞速</button><button data-kit="1">雨夜抓地</button><button data-kit="2">海风巡游</button>';
  $('.actions').innerHTML='<button data-act="reset">'+glyph('undo')+'还原</button><button data-act="clear">拆下全部</button><button data-act="save">存方案</button><button data-act="restore">读方案</button>';
  let shownCost=0,failed=false;
  let group=parts.find(a=>a[0]===ITEMS[item]?.slot)?.[2]||'车身',angle='外观',draft,model,token=0,busy=false,ready=false,dead=false,queue=Promise.resolve();
  const msg=t=>$('.message').textContent=t;
  function draw(){shell.focusKeep(render)}
  function render(){
    const c=ga.byId(id),old=S.cars[id]||{},q=prices(id,draft),locked=!own(id)||fit(c,'paint');
    const orig=stats(c,old),next=stats(c,draft);
    $('select').value=id;
    shell.wallet();
    $('.badge').innerHTML='<b>'+c.n+'</b><small>'+(own(id)?ga.G.cur===id?'当前座驾':'我的车库':'展厅试装')+'　/　'+(draft.paint?ITEMS[draft.paint]?.n:'原厂车漆')+'</small>';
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
    if(ctx.cityRace)$('.summary').insertAdjacentHTML('beforeend','<div class="race"><button data-act="circuit">'+glyph('flag')+' 参赛</button></div>');
    $('.count').textContent='改动 '+q.swap.length+' 项 · 待购 '+q.buy.length+' 件';
    $('.price').textContent='¥ '+q.cost.toLocaleString('zh-CN');
    shownCost=q.cost;
    const sale=!own(id)&&c.price>=0,switchCar=own(id)&&ga.G.cur!==id&&!q.swap.length&&!locked;
    $('.primary').disabled=busy||!ready||(!sale&&!switchCar&&(!!locked||!q.swap.length));
    $('.primary').textContent=busy?'处理中…':failed?'请调整方案':!ready?'正在试装…':sale?'单独购买整车　¥ '+c.price.toLocaleString('zh-CN'):!own(id)?'完成任务解锁车辆':locked||(switchCar?'选为当前座驾':!q.swap.length?'请选择配件':q.cost?'购买并安装配件':'应用方案');
  }
  async function update(load=false){
    const n=++token;ready=false;failed=false;draw();
    try{
      if(load){model=null;studioView.set(null);const a=await ga.model(id,true);if(dead||$('select').value!==a.vehicleId)return;model=a;if(n!==token){update();return}}
      if(!model)return;
      const want={...draft},target=model;queue=queue.catch(()=>{}).then(()=>n===token&&!dead?applyMod(target,want):null);const result=await queue;
      if(n!==token||dead)return;
      const fail=Object.keys(want).find(k=>want[k]&&want[k]!==result[k]);
      if(fail)msg('这款车没有可用的'+parts.find(a=>a[0]===fail)?.[1]+'安装位');
      studioView.set(model);if(load)studioView.aim(angle);failed=!!fail;ready=!fail;draw();
    }catch(e){if(n!==token||dead)return;failed=true;draw();console.error(e);msg('试装载入失败，请切换车型或配件重试')}
  }
  function pick(){
    draft={...stock,...S.cars[id]};const o=ITEMS[item],why=o&&fit(ga.byId(id),o.slot);
    if(o&&!why)draft[o.slot]=item;
    msg(why||'试装不扣款，替换下来的配件自动返回车库');
    angle=group==='座舱'?'座舱':group==='轮组'?'侧面':'外观';update(true);
  }
  const exit=()=>{if(dead||busy)return;dead=true;token++;studioView.close();shell.cleanup();close()};
  shell.bind(studioView,exit);
  $('select').onchange=e=>{if(busy)return;id=e.target.value;item=null;pick()};
  ui.addEventListener('click',async e=>{
    const b=e.target.closest('button');if(!b||busy||b.dataset.do||b.disabled)return;
    const {act,cat,it,del,view}=b.dataset;
    if(act==='close'){exit();return}
    if(view){angle=view;studioView.aim(view);draw();return}
    if(cat){group=cat;angle=group==='座舱'?'座舱':group==='轮组'?'侧面':'外观';studioView.aim(angle);draw();$('section').scrollTop=0;return}
    if(!model)return;
    msg('');
    if(act==='circuit'){
      if(!own(id)||fit(ga.byId(id),'paint'))return msg('请先选一辆已拥有的私家车');
      if(prices(id,draft).swap.length)return msg('方案尚未安装，请先确认安装或还原实车');
      if(!ctx.cityRace||ctx.cutscene)return msg('请先结束当前行程');
      busy=true;
      try{
        if(await ga.equip(id,true)){busy=false;exit();ga.toggle(false);ctx.cityRace.open()}
        else msg('车辆正在使用，请稍后重试');
      }finally{busy=false}
      return;
    }
    if(b.dataset.kit!=null){
      const kit=[
        ['paint_citrus','wheel_bronze','seat_bucket','tyre_semi','power_sport','stop_sport','spoiler_carbon','aero_club'],
        ['paint_black','tyre_rain','lamp_matrix','grip_sport','stop_sport','glow_aqua','wheel_silver'],
        ['paint_platinum','wheel_silver','sticker_surf','cabin_ice','power_city','helm_club']
      ][b.dataset.kit];
      draft={...stock};
      for(const k of kit){const s=ITEMS[k]?.slot;if(s&&!fit(ga.byId(id),s))draft[s]=k}
      angle='外观';studioView.aim(angle);msg(b.textContent+' · 仅试装，确认后按差额收款');update();return;
    }
    if(act==='save'){(S.plans??={})[id]={...draft};save();msg('已保存这台车的试装方案');return}
    if(act==='restore'){if(!S.plans?.[id]){msg('还没有保存过方案');return}draft={...S.plans[id]}}
    if(act==='apply'&&!own(id)){
      const r=ga.buy(id);if(r!=='ok')return msg(r==='money'?'余额不足，车辆未购买':'这台车暂时不能购买');
      $('select').selectedOptions[0].textContent=ga.byId(id).n;
      ga.refresh();msg('车辆已入库，确认安装后才会购买配件');draw();return
    }
    if(act==='apply'){
      const price=shownCost;
      busy=true;$('select').disabled=true;draw();
      try{
        if(!prices(id,draft).swap.length){
          msg(await ga.equip(id,true)?'已切换当前座驾，返回城市后可驾驶':'车辆正在使用，请稍后再试');ga.refresh()
        }else{
          const result=await install(id,draft,price);
          msg(result===true?'已安装，原配件已退回库存':result)
        }
      }finally{busy=false;$('select').disabled=false;draw()}
      return;
    }
    item=null;
    if(act==='clear')draft={...stock};
    if(act==='reset')draft={...stock,...S.cars[id]};
    if(it){
      const slot=ITEMS[it].slot;draft[slot]=draft[slot]===it?null:it;
      if(slot==='spoiler'||slot==='lamp'){angle=slot==='lamp'?'车头':'车尾';studioView.aim(angle)}
    }
    if(del)draft[del]=null;
    update();
  });
  pick();
}
