// 店内结算规则。购物面板、实体收银、配送三处共用，不改网络商城基础价。
import {BY_ID} from './life_catalog.js?v=1012';
const stores=new Set(['sm','lianban','wuyuan','mixc','huli']);
export function features(o,id,time=0){
  const seafood=id==='wuyuan'&&o.dept==='seafood';
  const evening=id==='mixc'&&['deli','bakery'].includes(o.dept)&&time%1440>=19*60;
  const weekly=id==='sm'&&['clean','daily','staple'].includes(o.dept)&&o.use!=='umbrella';
  const twin=id==='lianban'&&o.dept==='veg';
  const crate=id==='huli'&&o.dept==='drink';
  const size=weekly?7:crate?6:twin?2:1;
  const caption=weekly?'一周装':crate?'整箱':twin?'双人装':'';
  const rate=twin?.95:.9;
  const picker=o.unit==='斤'||o.unit==='500克'||seafood;
  return {seafood,evening,size,caption,picker,
    offer:size>1?Math.round(o.p*size*rate):o.p,
    eveningPrice:evening?Math.max(1,Math.round(o.p*.7)):o.p};
}
export function marketQuote(lines,storeId,time=0){
  if(!stores.has(storeId)||!Array.isArray(lines)||!lines.length||!Number.isFinite(time))return null;
  const rows=[],seen=new Set();let total=0,list=0;
  for(const r of lines){
    const o=BY_ID.get(r?.id);
    if(!o||seen.has(o.id)||!Number.isSafeInteger(r.qty)||r.qty<1||r.qty>99)return null;
    seen.add(o.id);
    const meta=features(o,storeId,time);
    const cut=meta.seafood&&r.cut===true,ice=meta.seafood&&r.ice===true;
    const pack=r.large===true?meta.size:1,price=pack>1?meta.offer:meta.eveningPrice;
    const qty=r.qty,units=qty*pack*o.qty;
    // 晚市现做餐点按剩余鲜度出售，最晚保留到次日凌晨两点。
    const days=meta.evening?Math.min(o.days,(1560-Math.floor(time%1440))/1440):o.days+(ice?2/24:0);
    rows.push({id:o.id,n:o.n,qty,price,total:price*qty,units,days,cut,ice,pack});
    total+=price*qty;list+=o.p*qty*pack;
  }
  return {total,lines:rows,saved:list-total};
}
