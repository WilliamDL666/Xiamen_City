// 运行 node tools/v2/living_cashflow.mjs [--write]。Node 24。无用户存档、WebGL 和网络依赖。
// 业务规则直用游戏源码，只把渲染层、游戏时钟、钱包、事件和浏览器本地存储换成内存接口。
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import {makeSpecial} from '../../v2/living_special.js';
import {rideQuote} from '../../v2/taxi_route.js';
import {makeLife} from '../../v2/life.js';

const source=JSON.parse(readFileSync(new URL('../../v2/data/content/shop_items.json',import.meta.url),'utf8'));
const exportsByFile={'my_cart.js':'makeMyCart','living_place.js':'installGoods','living_delivery.js':'installDelivery','living_ui.js':'livingPanel'};
registerHooks({load(url,context,next){
  const name=exportsByFile[new URL(url).pathname.split('/').pop()];
  if(!name)return next(url,context);
  return {format:'module',shortCircuit:true,source:'export function '+name+'(){return {result(){},unbox(){},refresh(){},hud(){},pulse(){}}}'};
}});
const {makeLiving}=await import('../../v2/living.js');
Object.defineProperty(globalThis,'localStorage',{value:{
  data:new Map(),getItem(k){return this.data.get(k)||null},setItem(k,v){this.data.set(k,v)}
},configurable:true});
globalThis.document={getElementById:()=>({addEventListener(){}})};
globalThis.fetch=async url=>{assert.match(url,/shop_items\.json/);return {json:async()=>source}};

function wallet(n,history,post=()=>{}){
  return {money:n,infinite:false,
    spend(q,n){
      if(!this.infinite&&this.money<q)return false;
      const price=this.infinite?0:q;
      this.money-=price;history.push([n,-price]);post(-price,n);return true;
    },
    add(q,n){this.money+=q;history.push([n,q]);post(q,n)}
  };
}
function checks(){
  let day=0,saved='';
  const ctx={life:{biz:id=>({owned:id==='cart'||id==='noodle'})},game:{day:()=>day},wallet:wallet(35,[])};
  const load=()=>{const S=JSON.parse(saved||'{}');return makeSpecial(ctx,{S,save(){saved=JSON.stringify(S)}})};
  let a=load();
  assert.equal(a.buy(2,'bbq').ok,false);
  for(const q of [0,-4,.5,6,NaN])assert.equal(a.buy(q).ok,false);
  assert.equal(a.buy(5).total,35);assert.equal(ctx.wallet.money,0);
  assert.equal(a.buy(1,'noodle').ok,false);
  assert.equal(a.sell(99).total,64);assert.equal(a.status().profit,29);
  assert.equal(a.status().stock,1);assert.equal(a.status().canSell,0);
  assert.equal(load().sell().ok,false);assert.equal(ctx.wallet.money,64);
  day++;a=load();assert.equal(a.status().stock,0);
  ctx.wallet.infinite=true;
  assert.equal(a.buy(4).total,0);
  ctx.wallet.infinite=false;
  assert.equal(a.buy(1).total,7);
  a=load();
  assert.equal(a.sell().total,16);assert.equal(a.status().profit,9);
  assert.equal(a.sell().ok,false);assert.equal(ctx.wallet.money,73);
  assert.equal(a.buy(1,'noodle').total,7);
  assert.equal(a.sell(1,'noodle').total,16);
  day--;assert.equal(load().buy().ok,false);
  day=2;ctx.wallet.infinite=true;a=load();
  assert.equal(a.buy().total,0);ctx.wallet.infinite=false;
  assert.equal(load().sell().total,0);assert.equal(ctx.wallet.money,82);
}
checks();

// 验证实体收银、送货到柜和线上商品的规格相互独立。用真实的 makeLiving 和商品目录。
async function marketChecks(){
  localStorage.data.clear();
  let time=1080;
  const W=wallet(2000,[]),ctx={
    __P:{x:10,z:4},onFrame:[],emit(){},on(){},wallet:W,
    game:{S:{st:100},day:()=>Math.floor(time/1440),clock:()=>time,advance:q=>time+=q,save(){}},
    hypermarket:{active:null,lockers:[{storeId:'lianban',name:'自提柜',x:11,z:4}]}
  };
  const A=makeLiving(ctx);
  function buy(id,item,delivery=false){
    ctx.hypermarket.active={id};
    return A.checkout([{qty:1,...item}],id,{storeId:id,delivery,delay:60});
  }
  assert.equal(buy('sm',{id:'tissue',large:true}).total,63);
  assert.equal(A.stock('tissue'),21);
  assert.equal(A.checkout([{id:'tissue',qty:1,large:true}]).total,10);
  assert.equal(A.stock('tissue'),24);
  assert.equal(buy('lianban',{id:'fanqie',large:true}).total,10);
  assert.equal(A.stock('fanqie'),2);
  assert.equal(buy('mixc',{id:'bento'}).total,19);
  time=1140;
  assert.equal(buy('mixc',{id:'bento'}).total,13);
  assert.ok(A.S.lots.some(l=>l.id==='bento'&&l.end===1560));
  assert.equal(buy('wuyuan',{id:'xia',cut:true,ice:true}).total,58);
  assert.ok(A.S.lots.some(l=>l.id==='xia'&&l.cut&&l.end-time===480));
  assert.equal(buy('huli',{id:'water',large:true},true).total,11);
  const parcel=A.S.orders[0];
  assert.equal(parcel.paid,11);assert.equal(parcel.mode,'locker');
  assert.equal(A.stock('water'),0);assert(parcel.due>=time+60);
  time=parcel.due;ctx.onFrame.forEach(f=>f(1));
  assert.equal(A.handle(parcel.id,'open').ok,true);
  assert.equal(A.stock('water'),6);
  assert.equal(A.handle(parcel.id,'open').ok,false);
  assert.equal(A.stock('water'),6);
  assert.equal(A.checkout([{id:'water',qty:1}],'错误门店',{storeId:'sm'}).ok,false);
  assert.equal(W.money,2000-63-10-10-19-13-58-11);
}
await marketChecks();

const cases=[
  ['节省型','步行，理货一班全对。每天番茄、地瓜叶、香蕉、水，每三天买一盒鸡蛋。第六天放风筝得 100 分。'],
  ['通勤型','每天两班收银全对，单程 4 公里快车往返。每天买饭团、便当、炒饭和牛奶。第六天足球赛 2 比 1 获胜。'],
  ['经营型','开局用 ¥3,000 专项本金盘下四果汤摊。每天备 5 份限定餐，按实际需求卖出。每天买饭团、便当、炒饭和牛奶。']
];
async function simulate(which){
  localStorage.data.clear();
  const owner=which===2,history=[],rows=[],events={};
  let time=480;
  const ctx={
    game:{S:{st:100},day:()=>Math.floor(time/1440),clock:()=>time,advance:q=>time+=q,save(){}},
    homeGrid:{dijing:{refresh(){},cells:[]}},hypermarket:{active:true},onFrame:[],on:(k,f)=>(events[k]??=[]).push(f),
    emit:(k,v)=>(events[k]||[]).forEach(f=>f(v))
  };
  const W=ctx.wallet=wallet(200+(owner?3000:0),history,(q,n)=>ctx.living?.ledger(q,n));
  const life=await makeLife(ctx),A=makeLiving(ctx),special=A.special||makeSpecial(ctx,A);
  assert.equal(special.status().owned,false);
  if(owner)assert.equal(life.onBizBuy('cart'),true);
  assert.equal(W.money,200);
  for(let i=0;i<7;i++){
    time=i*1440+480;ctx.game.S.st=100;
    const start=W.money;history.length=0;
    if(!owner){
      for(let j=0;j<=which;j++)assert.equal(A.payWork(which?'cashier':'stock',5).ok,true);
      if(i===5){
        if(which)ctx.emit('sport',{id:'football',scores:[2,1],win:true});
        else ctx.emit('city_activity',{id:'kite',score:100});
      }
    }
    if(which===1)for(let i=0;i<2;i++)assert(W.spend(rideQuote(4000,0),'快车 4 公里'));
    const food=which?['rice_ball','bento','fried_rice','milk']:['fanqie','diguaye','banana','water',...(i%3?[]:['jidan'])];
    const market=A.checkout(food.map(id=>({id,qty:1})));
    assert.equal(market.ok,true);
    let specialDay;
    if(owner){
      assert.equal(special.buy(5).ok,true);
      assert.equal(special.sell().ok,true);
      const {bought,demand,sold,stock,paid,revenue,profit}=special.status();
      specialDay={bought,demand,sold,stock,paid,revenue,profit};
      const reloaded=makeSpecial(ctx,{S:JSON.parse(localStorage.getItem('xm.living')),save(){}});
      assert.equal(reloaded.sell().ok,false);
    }
    // 计入第 i 天营业所得，现金在次日零点到账，第二次调用不能重复结算。
    time=(i+1)*1440;
    const before=W.money;life.settle();
    const auto=W.money-before;life.settle();assert.equal(W.money,before+auto);
    const income=history.reduce((a,[n,q])=>a+Math.max(0,q),0);
    const spent=history.reduce((a,[n,q])=>a-Math.min(0,q),0);
    const net=income-spent;
    assert.equal(net+start,W.money);
    if(owner)assert.equal(net,auto+specialDay.profit-market.total);
    rows.push({day:i+1,start,income,spent,net,end:W.money,auto,specialDay,lines:history.slice()});
  }
  const sum=k=>rows.reduce((a,r)=>a+r[k],0);
  return {player:cases[which][0],plan:cases[which][1],opening:200,capital:owner?3000:0,
    income:sum('income'),spent:sum('spent'),net:W.money-200,closing:W.money,auto:sum('auto'),
    manual:rows.reduce((a,r)=>a+(r.specialDay?.profit||0),0),rows};
}
const data=[];
for(let i=0;i<3;i++)data.push(await simulate(i));
console.table(data.map(({rows,plan,...summary})=>summary));
if(process.argv.includes('--write')){
  const note='现金流回放使用实际商品定价、商超岗位工资、挑战奖金、快车报价和店铺结算。按日终结账统计。三组期初流动金均为 ¥200，经营型开店另用 ¥3,000 本金，单独记账。模型假定每天开始前已休息，未计住房、其他消费或随机活动。';
  writeFileSync(new URL('../../docs/living_cashflow.json',import.meta.url),JSON.stringify({note,data},null,2)+'\n');
  const head='# 鹭岛生活 · 七天收支试算\n\n'+note+'\n\n运行 `node tools/v2/living_cashflow.mjs --write` 可重算本表和逐笔明细。\n';
  const details=data.map(d=>'\n## '+d.player+'\n\n'+d.plan+'\n\n|天|收入|支出|净额|期末余额|'+(d.capital?'自动入账|特餐销量|收摊余量|特餐净额|':'')+'\n|---|---:|---:|---:|---:|'+(d.capital?'---:|---:|---:|---:|':'')+'\n'+
    d.rows.map(r=>'|'+[r.day,r.income,r.spent,r.net,r.end,...(r.specialDay?[r.auto,r.specialDay.sold,r.specialDay.stock,r.specialDay.profit]:[])].join('|')+'|').join('\n')+
    '\n\n七天收入 ¥'+d.income+'，支出 ¥'+d.spent+'，净增 ¥'+d.net+'，余额 ¥'+d.closing+'。'+(d.capital?'原店自动收入 ¥'+d.auto+'，限定餐另净增 ¥'+d.manual+'，当天剩餐次日不再销售。':'')+'\n');
  writeFileSync(new URL('../../docs/living_cashflow.md',import.meta.url),head+details.join(''));
}
