// 在所有 ES 模块之前选择独立存档。原档所有键和值均不搬迁。模式只作用于当前标签页。
(()=>{
 const arg=new URLSearchParams(location.search).get('living');
 const session='island.save.slot';
 try{
  // 只跨档同步通关纪念章。个人账本、余额及进度仍各自独立。
  const medals=window.localStorage;
  window.xmLifeMedal=(award=false)=>{
   try{
    if(award&&window.island300)medals.setItem('xm.bay300.done','yes');
    return medals.getItem('xm.bay300.done')==='yes';
   }catch{return false}
  };
  if(['0','1','300'].includes(arg))sessionStorage.setItem(session,arg);
  const slotId=sessionStorage.getItem(session);
   if(!['300','1'].includes(slotId))return;
   const start300=slotId==='300', db=window.localStorage, pre=start300?'island.300.v1.':'island.life.v1.';
  const keys=()=>Object.keys(db).filter(k=>k.startsWith(pre)).map(k=>k.slice(pre.length));
  const slot={get length(){return keys().length},key:i=>keys()[i]??null,getItem:k=>db.getItem(pre+k),
   setItem:(k,v)=>db.setItem(pre+k,v), removeItem:k=>db.removeItem(pre+k),
   clear:()=>{for(const k of keys())db.removeItem(pre+k)}};
  const store=new Proxy(slot,{get:(t,k)=>k in t?Reflect.get(t,k):typeof k==='string'?slot.getItem(k)??undefined:undefined,
    set(t,k,v){slot.setItem(k,v);return true},deleteProperty(t,k){slot.removeItem(k);return true},
    ownKeys:keys,getOwnPropertyDescriptor:(t,k)=>typeof k==='string'&&slot.getItem(k)!==null?{configurable:true,enumerable:true,writable:true,value:slot.getItem(k)}:undefined});
  if(!slot.getItem('xm.livingSlot')){
   for(const k of ['xm.avatar','xm.invincible','xm.citySound'])if(db.getItem(k)!=null)slot.setItem(k,db.getItem(k));
   if(start300&&slot.getItem('xm.money')==null)slot.setItem('xm.money','300');
   slot.setItem('xm.infMoney',false);slot.setItem('xm.infStamina',false);slot.setItem('xm.livingSlot',true);
  }
  Object.defineProperty(window,'localStorage',{configurable:true,value:store});
  window.islandLifeSlot=true;window.island300=start300;
 }catch(e){console.warn('独立生活档不可用，保留原档',e)}
})();