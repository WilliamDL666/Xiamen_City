// 游戏车损档。坐标 f 为头尾方向，r 为横向，均按车辆半长、半宽归一化。模型以 +Z 为车头，+X 是驾驶者的左侧。
export const panels={nose:'车头及前杠',tail:'车尾及后杠',lf:'左前车门',lr:'左后侧围',rf:'右前车门',rr:'右后侧围'};
export const parts={...panels,lamp:'车灯总成',glass:'车窗玻璃',axle:'轮组与定位',power:'动力系统'};
const cost={nose:68,tail:54,lf:52,lr:47,rf:52,rr:47,lamp:34,glass:48,axle:75,power:158};
const abs=Math.abs,clamp=n=>Math.min(1,Math.max(-1,n));
export function impactAt({f,r,speed,sturdy=1}){
  if(!Number.isFinite(f+r+speed)||abs(speed)<2.6)return;
  f=clamp(f);r=clamp(r);
  const end=abs(f)>=.83||abs(f)>abs(r),part=end?(f>0?'nose':'tail'):(r>0?'l':'r')+(f>=0?'f':'r');
  const velocity=Math.min(42,abs(speed))*(end?1:.76);
  const level=Math.min(96,Math.max(3,Math.round((velocity*1.8+velocity**2*.079)*sturdy)));
  const change={[part]:level};
  if(end&&abs(r)>.38&&level>25)change.lamp=Math.round(level*.96);
  if(!end&&level>=34||end&&level>=65)change.glass=Math.round(level*.75);
  if(!end&&abs(f)>.28&&level>=35||end&&abs(r)>.64&&level>=52)change.axle=Math.round(level*.79);
  if(part==='nose'&&level>42)change.power=Math.round((level-36)*1.43);
  return {f:end?Math.sign(f):f,r:end?r:Math.sign(r),part,level,change};
}
export function accrue(wear,hit){
  if(!hit)return wear;
  const next={...wear};
  for(const [part,value] of Object.entries(hit.change)){
    const last=next[part],n=Math.min(100,(last?.n||0)+value);
    next[part]=last&&last.force>hit.level?{...last,n}:{n,f:hit.f,r:hit.r,force:hit.level};
  }
  return next;
}
export function estimate(wear,price=0,field=false){
  const rate=1+Math.min(1.6,Math.sqrt(Math.max(0,price||0))/85);
  const rows=Object.keys(parts).filter(k=>wear[k]?.n>0).map(k=>{
    const n=wear[k].n,repair=k in panels?n<24?'补漆':n<64?'钣金':'更换外板':k==='axle'?'校正':k==='power'?'检修':'更换';
    return {k,name:parts[k],n,repair,fee:Math.max(3,Math.ceil(n*.01*cost[k]*rate))};
  });
  const call=rows.length&&field?25:0;
  return {rows,call,total:rows.reduce((s,v)=>s+v.fee,call)};
}
export function condition(wear){
  const power=wear.power?.n||0,axle=wear.axle?.n||0;
  const count=Object.keys(wear).length;
  const vmax=Math.max(.25,1-power*.006-axle*.004),accel=Math.max(.32,1-power*.008),turn=1-axle*.003;
  return {count,vmax,accel,turn,desc:power>=65||axle>=65?'严重受损 · 限速行驶':power||axle?'性能受损':count?'外观受损':'车况良好'};
}
export function wearBook(storage) {
  const prefix='xm.carWear.1.';
  function read(id){
    const w={};
    try{
      const db=JSON.parse(storage.getItem(prefix+id));
      for(const k of Object.keys(parts)){
        const o=db?.[k];
        if(o&&Number.isFinite(o.n)&&o.n>0&&o.n<=100&&Number.isFinite(o.r)&&Number.isFinite(o.f)&&Number.isFinite(o.force)){
          w[k]={n:Math.ceil(o.n),f:clamp(o.f),r:clamp(o.r),force:o.force};
        }
      }
    }catch{}
    return w;
  }
  const cache=new Map();
  function get(id){if(!cache.has(id))cache.set(id,read(id));return cache.get(id)}
  function put(id,data){
    cache.set(id,data);try{storage.setItem(prefix+id,JSON.stringify(data));return true}catch{return false}
  }
  function repair(id,price,field,expected,wallet){
    const bill=estimate(get(id),price,field);
    if(!bill.total||bill.total!==expected||!wallet?.spend(bill.total))return false;
    return {paid:wallet.infinite?0:bill.total,saved:put(id,{})};
  }
  return {get,repair,hit(id,hit){return put(id,accrue(get(id),hit))}};
}
