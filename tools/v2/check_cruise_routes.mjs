// 使用实际平滑曲线、船身尺寸和当前地图栅格检查水面；不写世界数据。
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {ROUTES, prepareRoutes, posAt, sailings, nextDeparture, duration, validTicket} from '../../v2/cruise_routes.js';
import {makeCruiseBooking} from '../../v2/cruise_booking.js';
const checks = [], check = (n,f) => {f(); checks.push(n);};
prepareRoutes();
check('今天七班、次日七班；过点不再售，午夜排序与同线改签正确', () => {
  assert.equal(sailings(540).length,14); assert.equal(nextDeparture(600).at,600);
  assert.equal(nextDeparture(600.01).at,660); assert.deepEqual(nextDeparture(1400,'B'),{r:'B',at:2610});
  assert.equal(nextDeparture(2880).at,3480);
});
check('A/B旧票和已用餐标记保留，未知航线和无效时刻拒绝', () => {
  assert.equal(validTicket({r:'A',at:600,buffet:true}).buffet,true);
  assert.equal(validTicket({r:'B',at:2610,drink:true}).drink,true);
  for (const t of [{r:'X',at:600},{r:'C',at:600},{r:'A',at:NaN},{r:'A',at:-840},{}]) assert.equal(validTicket(t),null);
});
globalThis.addEventListener = () => {};
function env(money=1000, time=540) {
  let saved=0, charges=0; const R={st:'dock',tk:null};
  const ctx={wallet:{get money(){return money},spend(n){if(money<n)return false; money-=n;charges++;return true;}}};
  const b=makeCruiseBooking(ctx,{R,now:()=>time,save:()=>saved++});
  return {b,R,ctx,setTime:t=>time=t,saved:()=>saved,charges:()=>charges};
}
check('自选每条航线的指定班次，价格准确且保存一次', () => {
  for (const [id,r] of Object.entries(ROUTES)) {const e=env();assert(e.b.buy(id,r.deps.at(-1)).ok);assert.equal(e.R.tk.at,r.deps.at(-1));assert.equal(e.R.tk.r,id);assert.equal(e.ctx.wallet.money,1000-r.price);assert.equal(e.saved(),1);}
});
check('重复点击或再次值机不重复收费、不替换票及餐饮标记', () => {
  const e=env();assert(e.b.buy('B',1260).ok);e.R.tk.drink=true;assert(e.b.buy('C',660).reused);assert(e.R.tk.drink);assert.equal(e.R.tk.r,'B');assert.equal(e.charges(),1);
});
check('款不足、无效票、跨时刻过期、超出售范围、海上买票都不扣款', () => {
  const e=env(127);assert(!e.b.buy('A',600).ok);assert.equal(e.R.tk,null);assert.equal(e.saved(),0);
  for (const [id,at] of [['X',600],['A',601],['C',-1],['A',3480],['A',600.5]]) assert(!env().b.buy(id,at).ok);
  const x=env();x.setTime(600.01);assert(!x.b.buy('A',600).ok);x.R.st='sail';assert(!x.b.buy('B',1170).ok);assert.equal(x.charges(),0);
});
check('次日售票日期明确，当前时刻精确开船可买，三条航线曲线和看景点不同', () => {
  const e=env(1000,1261);assert(e.b.buy('B',2610).ok);assert.match(e.b.passText(),/明天 19:30/);
  assert(env(1000,600).b.buy('A',600).ok);
  assert.notDeepEqual(ROUTES.A.S,ROUTES.B.S);assert(ROUTES.C.S.some(([x])=>x>1900));
  for (const r of Object.values(ROUTES)) {assert(r.stopS.every((s,i)=>s>=0&&s<=r.len&&(!i||s>r.stopS[i-1])));assert(duration(r)>20);}
});
const W=JSON.parse(readFileSync(new URL('../../v2/data/world.json',import.meta.url))),g=W.grid,buf=readFileSync(new URL('../../v2/data/'+g.bin,import.meta.url));
function height(x,z) {
  const i=(x-g.x0)/g.cell,j=(z-g.z0)/g.cell;
  assert(i>=0&&i<g.nx-1&&j>=0&&j<g.nz-1,`航线超出可验证地形: ${x},${z}`);
  const a=i-Math.floor(i),b=j-Math.floor(j),k=Math.floor(j)*g.nx+Math.floor(i),h=n=>buf.readInt16LE(2*n)/10;
  return h(k)*(1-a)*(1-b)+h(k+1)*a*(1-b)+h(k+g.nx)*(1-a)*b+h(k+g.nx+1)*a*b;
}
const safety={};
for (const [id,r] of Object.entries(ROUTES)) check(`${r.name}全程船身260×32米在海面（5米步长，10米船体网格）`,()=> {
  let samples=0,maxHeight=-Infinity,worst=null;
  for (let s=0;s<=r.len;s+=5) {
    const [x,z]=posAt(r,s),a=posAt(r,s-30),b=posAt(r,s+30),target=Math.atan2(-(b[1]-a[1]),b[0]-a[0]);
    let df=target-W.lmk.cruise.face;while(df>Math.PI)df-=2*Math.PI;while(df< -Math.PI)df+=2*Math.PI;
    const f=W.lmk.cruise.face+df*Math.min(1,s/150),c=Math.cos(f),sn=Math.sin(f);
    for (let X=-130;X<=130;X+=10) for (const Y of [-16,-8,0,8,16]) {
      const px=x+X*c-Y*sn,pz=z-X*sn-Y*c,h=height(px,pz);samples++;
      if(h>maxHeight){maxHeight=h;worst=[px,pz,s];}
    }
  }
  safety[id]={samples,maxHeight,worst,length:r.len,duration:duration(r)};
  assert(maxHeight<0,`${id} 船身触岸: h=${maxHeight}, ${worst}`);
});
console.log(JSON.stringify({passed:checks.length,checks,safety},null,2));
if(process.argv.includes('--record')) writeFileSync(new URL('../../docs/img/codex/cruise_rule_checks.json',import.meta.url),JSON.stringify({passed:checks.length,checks,safety},null,2)+'\n');
