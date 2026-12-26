// 每台车的油电与里程，独立于DOM和Three.js，兼容旧存档。
import {energyProfile} from './vehicle_catalog.js?v=1012';
export function createEnergyLedger(storage) {
  const key='xm.vehicle_energy';let data;try{data=JSON.parse(storage.getItem(key))||{};}catch{data={};}if(!data||typeof data!=='object'||Array.isArray(data))data={};if(!data.cars||typeof data.cars!=='object'||Array.isArray(data.cars))data.cars={};let dirty=false;
  function get(c){const id=c.id,p=energyProfile(c);let s=data.cars[id];if(!s||typeof s!=='object'||!Number.isFinite(s.amount)){s=data.cars[id]={amount:p.capacity,km:0};dirty=true;}s.amount=Math.max(0,Math.min(p.capacity,s.amount));s.km=Number.isFinite(s.km)?Math.max(0,s.km):0;return {...p,id,amount:s.amount,km:s.km,range:s.amount/p.perKm};}
  function allowance(c,m){if(!Number.isFinite(m)||m<=0)return 0;const s=get(c);return Math.min(m,s.amount/s.perKm*1000);}
  function consume(c,m){if(!Number.isFinite(m)||m<=0)return 0;const n=allowance(c,m),s=get(c),r=data.cars[c.id];r.amount=Math.max(0,s.amount-n/1000*s.perKm);if(r.amount<1e-9)r.amount=0;r.km+=n/1000;dirty=true;return n;}
  function fill(c,amount){const s=get(c);if(!Number.isFinite(amount)||amount<=0)return 0;const n=Math.min(amount,s.capacity-s.amount);data.cars[c.id].amount+=n;dirty=true;return n;}
  function flush(){if(!dirty)return;try{storage.setItem(key,JSON.stringify({version:1,cars:data.cars}));dirty=false;}catch{}}
  return {get,allowance,consume,fill,flush};
}
