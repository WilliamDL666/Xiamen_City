// 城市活动均使用原街区、公共步道和场内相机。只在进入活动时搭临时道具。
import {daysScene} from './days_scene.js?v=1012';
const a=.802, S=Math.sin(a),C=Math.cos(a);
const beach=[7460-32*C+70*S,-832+32*S+70*C,a];
const catalog=[
  ['picnic','野','🧺','公园野餐','中山公园',-543.73,-1987.96,.57,'把水果和点心放进格纹野餐垫上的餐盘。'],
  ['pond','鱼','🐟','锦鲤喂鱼','中山公园',-543.05,-2082.71,.902,'在湖边撒鱼食，看锦鲤追过来。每一条都要吃到。'],
  ['kite','筝','🪁','湖畔放风筝','白鹭洲公园',-144.4,-3625.3,1.438,'松线升高，收线降低。迎着湖风穿过金环。'],
  ['sing','唱','🎙️','街头演唱','中山路',-1685,-1525,-1.455,'跟随舞台上滑动的音符弹唱一段海岛小调。'],
  ['paint','画','🎨','渔港写生','沙坡尾',-703.2,254,3.142,'在避风坞边画画，保存画作，也能切换到摄影模式。'],
  ['volley','球','🏐','沙滩排球','椰风寨',...beach,'到营地的排球网前练习垫球。移动到落点，把球送回网对面。'],
  ['florist','花','💐','花束小摊','万象城',1550.5,-3661.2,.033,'看订单挑花枝，搭配花色，扎一束送给客人。'],
  ['garden','苗','🌱','小区花圃','帝景苑',-1449,-2981.8,1.836,'提起水壶，照顾花圃里的幼苗，让三盆花都开起来。']
];
export function makeCityDays(ctx){
  if(ctx.cityDays)return ctx.cityDays;
  const sites=catalog.map(([id,no,ic,n,where,x,z,yaw,tip])=>({
    id,no,ic,n,where,x,z,yaw,tip,title:where+' · '+n,landing:{x,z,yaw}
  }));
  const pr=document.createElement('div');
  pr.className='panel xprompt';pr.id='dayAction';
  pr.innerHTML='<kbd>F</kbd><div><span></span><small></small></div>';pr.style.display='none';
  document.body.appendChild(pr);
  let current,near,active;
  function allowed(){
    return ctx.getMode?.()==='walk' && ctx.__P && !ctx.cutscene && !ctx.photo?.on &&
      !ctx.cityBus?.riding && !ctx.sharedBike?.active && !ctx.metroRide?.R?.aboard &&
      !document.body.matches('.xscene,.xphoto,.xsport') && !document.querySelector('dialog[open]') && !window.xmUI?.held?.();
  }
  function start(s){
    if(!s||active||!allowed())return;
    if(document.pointerLockElement)document.exitPointerLock();
    current=near=null;pr.style.display='none';
    active=daysScene(ctx,s,()=>{active=null;});
  }
  function frame(dt){
    if(active){
      if(ctx.getMode?.()!=='walk'||!ctx.__P||Math.hypot(ctx.__P.x-active.site.x,ctx.__P.z-active.site.z)>16)active.close();
      else active.frame(Math.min(.09,dt));
      return;
    }
    near=null;
    if(allowed()){
      const p=ctx.__P;
      near=sites.find(s=>Math.abs(s.x-p.x)<6&&Math.hypot(p.x-s.x,p.z-s.z)<5.7&&Math.abs(p.y-ctx.ground(s.x,s.z))<4);
    }
    if(current===near)return;
    current=near;pr.style.display=near?'flex':'none';
    if(near){
      pr.querySelector('span').textContent=near.ic+' '+near.n;
      pr.querySelector('small').textContent=near.where+' · 开始体验';
    }
  }
  addEventListener('keydown',e=>{
    if(e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
    if(active){active.key(e);return;}
    if(e.code!=='KeyF'||e.repeat||!near||!allowed()||e.target.closest?.('input,textarea,[contenteditable]'))return;
    e.stopImmediatePropagation();e.preventDefault();start(near);
  },true);
  (ctx.onFrame||=[]).push(frame);
  return ctx.cityDays={
    sites,
    active:()=>active?.site.id,
    playItems:()=>sites.map(s=>({cat:'出游',id:'days_'+s.id,ic:s.ic,n:s.n,d:s.tip,where:s.where,
      resolve:()=>({...s.landing}),state:()=>({open:true,txt:'到达按 F'})})),
    close:()=>active?.close()
  };
}
