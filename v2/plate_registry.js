// 游戏车牌：闽D·五位字母数字，避开I/O；玩家存档固定，NPC号码不写磁盘。
export const PLATE_CHARS='ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
export const validPlate=s=>typeof s==='string'&&/^闽D·[A-HJ-NP-Z0-9]{5}$/.test(s)&&/[A-HJ-NP-Z]/.test(s.slice(3))&&/\d/.test(s.slice(3));
export function createPlateRegistry(storage,rng=Math.random) {
  let data;try{data=JSON.parse(storage.getItem('xm.plates'));}catch(e){}const cars=Object.create(null),used=new Set();let serial=0,writes=0;
  if(data?.cars&&typeof data.cars==='object'&&!Array.isArray(data.cars))for(const[id,plate]of Object.entries(data.cars))if(validPlate(plate)&&!used.has(plate)){cars[id]=plate;used.add(plate);}
  const random=n=>Math.min(n-1,Math.max(0,Math.floor((Number(rng())||0)*n)));
  function next(){for(let tries=0;tries<32;tries++){let text=Array.from({length:5},()=>PLATE_CHARS[random(PLATE_CHARS.length)]).join('');if(!/\d/.test(text))text=text.slice(0,4)+random(10);if(!/[A-HJ-NP-Z]/.test(text))text=PLATE_CHARS[random(24)]+text.slice(1);const p='闽D·'+text;if(!used.has(p)){used.add(p);return p;}}
    for(;;){const n=serial++,p='闽D·A'+Math.floor(n/10).toString(34).toUpperCase().replace(/I/g,'J').replace(/O/g,'P').padStart(3,'0').slice(-3)+(n%10);if(!used.has(p)){used.add(p);return p;}}}
  function save(){try{storage.setItem('xm.plates',JSON.stringify({version:1,cars}));writes++;return true;}catch(e){return false;}}
  return {get(id){if(typeof id!=='string'||!id)throw Error('缺少车型id');if(!cars[id]){cars[id]=next();save();}return cars[id];},npc:next,state:()=>({cars:{...cars},writes})};
}
