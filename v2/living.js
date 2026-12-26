/* 厦门 · 山海之间 | Three.js 网页端 | 生活、商超、收件和料理
 * 沿用奶油色界面、现有角色及音效设置，简体中文，桌面和窄屏。 */
import {BY_ID, CATALOG, productArt} from './life_catalog.js?v=1012';
import {clamp,isSeasoning,eat,elapse,initial,count,add,take,award,settle,recipes} from './living_core.js?v=1012';
import {marketQuote} from './hypermarket_price.js?v=1012';
import {makeSpecial} from './living_special.js?v=1012';
import {installGoods} from './living_place.js?v=1012';
import {installDelivery} from './living_delivery.js?v=1012';
import {livingPanel} from './living_ui.js?v=1012';
import {invincible,setInvincible} from './protection.js?v=1012';
const errands=[
 ['rest','陪你走走','晓晴','拍一张今天喜欢的风景','photo',20,0],
 ['warm','小江的晚饭','小江','吃一份喜欢的食物','eat',15,1],
 ['breeze','白鹭洲的风','阿楷','在白鹭洲公园让风筝穿过全部金环','kite',45,2],
 ['taste','街坊探店','阿宽','在不同地点尝两种美食','taste',55,2],
 ['photo','晚霞来信','晓晴','傍晚 17 至 20 点拍一张海岛晚霞','sunset',90,3],
 ['cup','周末杯的邀请','大鹏','赢下一场足球、篮球或羽毛球对决','ball',120,3],
 ['night','鹭江之夜','小江','参加一次夜游鹭江并完成航程','cruise',100,3]
].map(([id,n,who,desc,key,pay,tier])=>({id,n,who,desc,key,pay,tier}));
const index=new Map(errands.map(x=>[x.id,x]));
export function makeLiving(ctx){
 const G=ctx.game,W=ctx.wallet,now=G.clock,day=G.day;
 let old;
 try{old=JSON.parse(localStorage.getItem('xm.living'))}catch{}
 const S=Object.assign(initial(now()),old?.v===1?old:{});
 let ui,scene,notice=false;
 const save=()=>{try{localStorage.setItem('xm.living',JSON.stringify(S));}catch{if(!notice)ctx.toast?.('生活存档空间不足','请勿刷新，先备份进度');notice=true;}};
 const sync=()=>{elapse(S,now());offer();save();ui?.refresh()};
 const err=msg=>({ok:false,msg}),ok=(msg,extra)=>({ok:true,msg,...extra});
 const home=()=>ctx.homes?.inHome?.()||null;
 const good=id=>BY_ID.get(id);
 const uses=id=>({tissue:3,cat_kibble:8,dogfood:8,detergent:8,toothpaste:10,bodywash:8,shampoo:8}[id]||1);
 const stock=id=>count(S,id);
 const equip=id=>S.gear[id]&&stock(id)>0;
 const owned=()=>ctx.homes?.state().owned||[];
 const addresses=()=>[...(ctx.homes?.HOMES||[]).filter(h=>owned().includes(h.id)).map(h=>({id:h.id,n:h.n,...h.door})),...(ctx.hypermarket?.lockers?.length?ctx.hypermarket.lockers:[{storeId:'lianban',name:'莲坂商超 · 自提柜',x:2659.6485,z:-3940.8727}]).map(t=>({...t,id:t.storeId==='lianban'?'locker':'locker_'+t.storeId,n:t.name,locker:true})).sort((a,b)=>Number(b.id==='locker')-Number(a.id==='locker'))];
 const destination=()=>addresses().find(o=>o.id===(S.address||ctx.homes?.state().cur))||addresses()[0];
 const mood=(v)=>{S.mood=clamp(S.mood+v);offer();};
 const friend=(name,n=1)=>{if(name)S.friends[name]=clamp((S.friends[name]||0)+n)};
 const once=(id,mins=120)=>{if(S.cool[id]>now())return false;S.cool[id]=now()+mins;return true};
 const memories=S.memories??=[];
 function together(who,what,points=3){
  if(!who)return;
  friend(who,points);
  memories.unshift({who,what,at:now()});memories.length=Math.min(24,memories.length);
 }
 const outing=()=>S.walkPal&&S.walkPal.end>now()?S.walkPal:null;
 function meet(){
  if(outing()){const name=S.walkPal.n;S.walkPal=null;save();return name+'挥手道别了'}
  const np=ctx.gifts?.NPC||[],p=np.find(o=>o.id===S.pal)||np[0];
  if(!p)return '街坊还在准备中';
  S.walkPal={id:p.id,n:p.n,end:now()+120};
  if(once('walk_'+p.id,240)){
    together(p.n,home()?'到家里做客':'一起逛厦门');
    mood(5);
    if(S.fresh>now()){friend(p.n,2);ctx.toast?.(p.n+' · 今天闻起来好清爽','好感 +2')}
  }
  save();return '已邀请'+p.n+'同行两小时，可以散步、同撑一把伞、一起用餐';
 }
 ctx.on('taxi_arrival',e=>{
   if(!e?.companion)return;
   const f=e.companion;
   together(f.n,'搭车去了'+e.name,once('taxi_'+f.id)?3:0);
   S.walkPal={id:f.id,n:f.n,end:now()+120};save();
 });
 function offer(){
  const tier=S.mood>=90?3:S.mood>=65?2:S.mood<20?0:S.mood<=30?1:-1;
  if(S.task?.day!==day())S.task=null;
  if(tier<0||S.task?.accepted||S.task?.tier===tier||S.done[tier]===day())return;
  const list=errands.filter(x=>x.tier===tier);
  let it=list[day()%list.length];
  // 晚霞时段已过，换一项仍能完成的邀请。
  if(it.key==='sunset'&&now()%1440>=1200)it=index.get('cup');
  S.task={...it,day:day(),accepted:false,foods:[]};
  ctx.toast?.(it.who+'发来邀约 · '+it.n,'打开手机「生活」接取 · ¥'+it.pay);
 }
 function signal(key,detail){
  const t=S.task;
  if(!t?.accepted||t.day!==day()||!index.has(t.id))return;
  if(t.key==='eat'&&key==='eat'&&S.favorite&&!detail.n?.includes(S.favorite))return;
  if(t.key==='taste'&&key==='eat'){
   if(!t.foods.some(o=>o.id===detail.id||o.place===detail.place))t.foods.push(detail);
   if(t.foods.length<2)return;
  }else if(key!==t.key)return;
  S.task=null;S.done[t.tier]=day();together(t.who,t.n,8);save();W.add(t.pay,'心情邀约 · '+t.n);
  const gain=Math.min(10,100-S.mood);
  mood(gain);ctx.toast?.(t.n+' · +¥'+t.pay,t.who+'好感 +8 · 心情 +'+gain);save();
 }
 function foodEffect(s,o,time){
  elapse(s,time);
  const r=eat(s,o,time),pal=s.walkPal;
  if(pal?.end>time&&!(s.cool['dine_'+pal.id]>time)){
   const more=Math.min(o.treat?8:4,100-s.mood);
   r.mood+=more;s.mood+=more;r.pal=pal;
  }
  return r;
 }
 function mealHint(o){
  // 预览用副本，扣除用餐时间，不消耗口味、同行或下一班的奖励。
  const s={...S,tastes:{...S.tastes}},r=foodEffect(s,o,now()+(o.mins||0));
  const st=Math.min(r.st,Math.max(0,(o.cap||G.stCap?.()||100)-G.S.st));
  return '体力 +'+Math.round(st)+' · 饱腹 +'+Math.round(r.full)+' · 心情 +'+r.mood+
   (S.full>=85?' · 建议留到下顿':!S.fed&&s.fed?' · 下一班省 2 体力':'');
 }
 function meal(o){
  const r=foodEffect(S,o,now());
  if(r.pal){
   once('dine_'+r.pal.id,90);
   together(r.pal.n,(o.treat?'请客吃了':'一起吃了')+o.n,4);
  }
  ctx.bay?.life('meal');offer();signal('eat',{id:o.n||o.id,n:o.n,place:o.place||o.where||'家里'});
  save();ui?.pulse(r);ctx.emit?.('egret_meal',{n:o.n||o.id,pal:r.pal?.id});return r.st;
 }
 function simpleMeal(){
  elapse(S,now());
  if(!S.hungry||S.simpleDay===day())return err('饿了可每天领一次街坊爱心餐');
  const r=G.consume({id:'community_bun',kind:'food',where:'街坊互助',n:'包子',st:18,full:20,mood:2,p:0});
  if(!r.ok)return r;
  S.simpleDay=day();save();return ok('吃了街坊送的包子 · 体力 +'+r.gain+' · 饱腹 '+Math.round(S.full));
 }
 function shift(n,use){if(!S.fed)return n;if(use){S.fed=false;save()}return Math.max(0,n-2)}
 function slept(){
  ctx.bay?.life('rest');
  elapse(S,now(),true);
  if(['mattress','pillow','quilt','linen_set'].some(equip)){G.fresh(180);mood(6)}
  offer();save();
 }
 function ledger(amt,text,waived=0){
  let b=S.ledger[0];if(!b||b.day!==day()){b={day:day(),earn:0,cost:0};S.ledger.unshift(b);S.ledger.length=Math.min(S.ledger.length,30)}
  if(waived)b.waived=(b.waived||0)+waived;
  if(amt>0&&/退款|退回|退票/.test(text))b.refund=(b.refund||0)+amt;
  else {b[amt<0?'cost':'earn']+=Math.abs(amt);if(amt>0&&!/卖车|卖房|出售车辆|变卖|鹭岛八景/.test(text))ctx.bay?.life('earn',amt);}
  if(/^我的店 · 结账/.test(text))b.auto=(b.auto||0)+amt;
  if(/^限定餐(销售|备货)/.test(text))b.manual=(b.manual||0)+amt;
  if(amt<0&&/买车|买房|服装|家具|家居|商超|网购|买下|购车/.test(text)&&once('shop',120))mood(4);
  save();
 }
 function receive(lines){
  for(const l of lines){const o=good(l.id);add(S,o.id,(l.units??l.qty*o.qty)*uses(o.id),l.days??o.days,l.cut?{cut:true}:{});ctx.emit('buy',o.id);}
 }
 function quote(lines){
  if(!Array.isArray(lines)||!lines.length||lines.some(x=>!x||!good(x.id)||!Number.isSafeInteger(x.qty)||x.qty<1||x.qty>999))return null;
  return lines.reduce((sum,l)=>sum+l.qty*good(l.id).p,0);
 }
 function checkout(lines,storeName='鹭岛商超',opts={}){
  elapse(S,now());
  const bill=opts.storeId&&ctx.hypermarket?.active?.id===opts.storeId?marketQuote(lines,opts.storeId,now()):null;
  const total=opts.storeId?bill?.total:quote(lines);if(!total)return err('请先选择商品并检查数量');
  if(opts.delivery)return order(lines,storeName,false,opts);
  if(!W.spend(total,storeName+' · 到店选购'))return err('余额不足 · 需要 ¥'+total);
  receive(bill?.lines||lines.map(({id,qty})=>({id,qty})));S.lastBill={name:storeName,lines:bill?.lines||lines.map(({id,qty})=>({id,qty})),total,paid:W.infinite?0:total,at:now()};
  save();return ok('已放进生活背包 · 共 ¥'+total,{total});
 }
 function order(lines,storeName,legacy=false,opts={}){
  const dest=addresses().find(d=>d.id===opts.destId)||destination(),all=legacy?ctx.life?.items():null;
  if(!Array.isArray(lines)||!lines.length||legacy&&!all)return err('商品正在上架');
  let total=0; const items=[];
  const bill=!legacy&&opts.storeId&&ctx.hypermarket?.active?.id===opts.storeId?marketQuote(lines,opts.storeId,now()):null;
  if(opts.storeId&&!bill)return err('请回到收银台重新结算');
  if(bill)lines=bill.lines;
  for(const x of lines){
   const o=legacy?all[x?.id]:good(x?.id);
   if(!o||!Number.isFinite(o.p)||o.p<=0||!Number.isSafeInteger(x.qty)||x.qty<1||x.qty>999)return err('商品或数量已变化，请重新选购');
   if(legacy&&o.kind==='car'){const reason=ctx.carmodUI?.can(ctx.garage?.G.cur,o.id);if(reason)return err(reason)}
   if(legacy&&o.kind==='sea'&&!ctx.sea)return err('码头服务还在准备中');
   const price=bill?x.price:o.p;total+=price*x.qty;
   items.push({...(bill?x:{}),id:o.id,qty:x.qty,n:o.n,kind:o.kind,price,cold:!legacy&&o.days>0&&o.days<=7});
  }
  if(!W.spend(total,storeName+' · 配送订单'))return err('余额不足 · 需要 ¥'+total);
  const groups={};
  for(const x of items){
   if(legacy&&x.kind==='sea'){ctx.sea.addVoucher(x.id,x.qty);continue}
   const type=x.cold?'冷链':x.kind==='furniture'?'大件':x.kind==='car'?'改装件':'常温';
   (groups[type]??=[]).push(x);
  }
  for(const [type,items] of Object.entries(groups)){
   const mode=dest.locker?'locker':(['door','desk'].includes(opts.service)?opts.service:S.service);
   const due=now()+(opts.delay??S.delay??0)+(type==='冷链'?30:type==='大件'?60:45);
   S.orders.unshift({id:S.seq++,storeName,type,legacy,items,at:now(),due,mode,dest,
    paid:W.infinite?0:items.reduce((a,x)=>a+x.qty*x.price,0),status:'pending'});
  }
  S.orders=S.orders.filter((o,i)=>i<40||!['signed','returned'].includes(o.status));
  save();return ok(Object.keys(groups).length?'已下单 · 送至'+dest.n:'体验券已进入票夹',{total});
 }
 function tickOrders(){
  for(const o of S.orders){
   if(o.status==='pending'&&now()>=o.due-10){
    o.status='riding';
    if(now()<o.due&&o.mode==='door')ctx.toast?.('快递员来电 · 即将送到',o.dest.n+' · 可在收快递中改约或让门卫代收');
   }
   if(o.status==='riding'&&now()>=o.due){
    o.status='ready';if(o.type==='冷链')o.chillBy=now()+240;
    ctx.toast?.(o.mode==='door'?'叮咚！快递到门口了':'包裹已代收',o.dest.n+' · 手机 → 收快递');
    if(o.mode==='door')scene?.knock(o);
   }
  }
 }
 function handle(id,k){
  const o=S.orders.find(x=>x.id===id);
  if(!o||['returned','signed'].includes(o.status))return err('这笔订单已经结束');
  if(k==='return'){
   if(o.status!=='pending'&&!(o.status==='ready'&&o.type!=='冷链'))return err('配送中请等待送达，生鲜发出后不能退货');
   o.status='returned';save();if(o.paid)W.add(o.paid,'原路退款 · '+o.storeName);return ok('已退回 ¥'+o.paid);
  }
  if(k==='later'){if(o.status==='riding')return err('快递员即将到达，稍后可以再次预约');o.due=now()+60;o.dest=destination();o.mode=o.dest.locker?'locker':'door';o.status='pending';save();return ok('预约一小时后送到'+o.dest.n)}
  if(k==='hold'){if(o.mode!=='door')return err('已经委托代收');o.mode='desk';save();return ok('已委托门卫保管')}
  if(k!=='open'||o.status!=='ready')return err('包裹还在途中');
  if(o.mode==='locker'&&ctx.__P&&Math.hypot(ctx.__P.x-o.dest.x,ctx.__P.z-o.dest.z)>9)return err('请先按「导航」前往'+o.dest.n+'，到柜前拆箱');
  if(o.mode!=='locker'&&home()!==o.dest.id&&ctx.__P&&Math.hypot(ctx.__P.x-o.dest.x,ctx.__P.z-o.dest.z)>18)return err('请到收货地址取件，或预约重送');
  if(o.legacy&&(!ctx.life?.deliver||o.items.some(x=>!ctx.life.items()[x.id]||x.kind==='car'&&!ctx.carmodUI)))return err('车库或仓库准备中，请稍后重试');
  o.status='signed';save();
  if(o.legacy){
   for(const l of o.items){
    const p=ctx.life.items()[l.id];
    if(good(l.id)&&p.to==='bag')receive([l]);
    else if(p.to==='bag'&&p.cat==='snack')add(S,p.id,l.qty,5,{dish:{id:p.id,n:p.n,st:16,full:18,mood:6,kind:'food',use:'eat',pic:productArt(p.id)}});
    else ctx.life.deliver(l.id,l.qty);
   }
  }else receive(o.items);
  mood(3);save();ui?.unbox(o);
  return ok('拆箱完成 · '+o.items.map(i=>i.n+' × '+i.qty).join('、'));
 }

 function ingredient(id){
  const g=ctx.grocery;
  return stock(id)+(g?.items()||[]).filter(o=>o.k===id&&(!o.home||o.home===home())).length*(good(id)?.qty||1);
 }
 function missing(needs){return Object.entries(needs).filter(([id,n])=>ingredient(id)<n).map(([id,n])=>({id,qty:Math.ceil((n-ingredient(id))/(good(id)?.qty||1))}))}
 function prep(needs){
  if(missing(needs).length)return false;
  for(const [id,n] of Object.entries(needs)){
   while(stock(id)<n){
    const part=ctx.grocery?.takeForMeal?.(id,home());if(!part)return false;
    add(S,id,good(id)?.qty||1,part.life==null?0:part.life/1440);
   }
  }
  return take(S,needs);
 }
 function pack({name,pic,stamina,price,id='market_'+name,where='曾厝垵夜市',place}={}){
  if(!name||!pic)return err('请重新选择菜品');
  elapse(S,now());
  add(S,id,1,.5,{dish:{id,n:name,pic,st:stamina||16,use:'eat',kind:'food',where,place,price}});
  save();return ok('已经打包，打开生活背包享用');
 }
 function dish(id,name,pic,stars=2){
  const cooked={id:'dish_'+id,n:name,st:[8,18,32,55][stars],full:[12,24,40,55][stars],mood:[2,5,10,18][stars],use:'eat',kind:'food',cooked:true,pic,stars};
  add(S,cooked.id,1,.5,{dish:cooked});save();
 }
 function cook(recipe,quick=false){
  const r=recipes.find(x=>x.id===recipe);if(!r)return err('未找到菜谱');
  if(missing(r.needs).length)return err('还缺原料，可一键加入线上购物车');
  if(r.tool&&!equip(r.tool))return err('请先在背包启用'+good(r.tool).n);
  const done=out=>{
   if(!out||out.quit)return;
   const cut=Object.keys(r.needs).some(id=>S.lots.filter(l=>l.id===id).sort((a,b)=>(a.end||Infinity)-(b.end||Infinity))[0]?.cut);
   if(!prep(r.needs)){ctx.toast?.('食材已用完或过期','请补齐后再试');return}
   G.advance(Math.max(3,(equip('knife')||equip('wok')?6:12)-(cut?4:0)));
   const stars=clamp(out.stars||0,3);
   dish(r.id,r.n,r.plate,stars);
   ctx.emit('home_cook',{dish:r.id,stars,score:out.score||0});signal('cook');
   ui?.open('bag');ui?.message(r.n+'已装盘 · '+stars+' 星，可以吃、分享或冷藏');
  };
  if(quick||r.tool){done({stars:2});return ok(r.n+'已装盘')}
  ui.close();
  import('./homecook.js?v=1012').then(m=>{
   const release=()=>{window.xmUI?.release?.('livingCook');ctx.panelMode?.('livingCook',false)};
   window.xmUI?.hold?.('livingCook');ctx.panelMode?.('livingCook',true);
   let result;try{m.openHomeCook({dish:r.id,allowAgain:false,scene:false,finishText:'装盘',toast:ctx.toast,onClose:()=>{release();if(result)done(result)},onEnd:o=>{if(!o?.quit)result=o}})}
   catch(e){release();throw e}
  }).catch(e=>{console.error('生活厨房',e);ui.open('cook');ui.message('厨房未能加载，材料已保留')});
  return ok('正在备菜');
 }
 function use(uid,action='use'){
  elapse(S,now());
  const l=S.lots.find(x=>x.uid===uid);if(!l)return err('该物品已用完或过期');
  const o=l.dish||good(l.id);if(!o)return err('商品暂不可用');
  const pop=()=>{l.qty--;if(!l.qty)S.lots=S.lots.filter(x=>x!==l)};
  let msg='';
  if(action==='cold'){
   if(!l.end||l.cold)return err('已妥善保存');
   if(!home())return err('回到家里的冰箱旁再冷藏');
   l.end=now()+Math.round((l.end-now())*2);l.cold=home();msg='放入冰箱 · 保鲜时间延长';
  }else if(action==='share'||o.use==='gift'){
   const np=ctx.gifts?.NPC||[],f=np.find(p=>p.id===S.pal)||np[0];
   const who=f?.n||'小江';pop();together(who,'分享了'+o.n,6);mood(8);
   if(f)ctx.gifts.warm(f.id);msg=who+'收到了'+o.n+' · 好感 +6';
  }else if(o.use==='eat'){
   const result=G.consume({...o,id:o.id,kind:'food',p:0,mins:5,where:o.where||'生活背包'});
   if(!result.ok)return result;
   pop();msg=o.n+' · 体力 +'+result.gain+' · 饱腹 '+Math.round(S.full);
  }else if(isSeasoning(o)){
   S.flavor=S.flavor===o.id?null:o.id;
   msg=S.flavor?o.n+' · 下次单独烹调食材时用一份':'已取消调味';
  }else if(o.use==='heat'||o.use==='cook'){
   pop();G.advance(o.use==='heat'?5:l.cut?4:equip('knife')?8:15);
   const extras=o.use==='cook'&&stock(S.flavor)>0?S.flavor:null;
   if(extras){take(S,{[extras]:1});S.flavor=null}
   dish(o.id,(extras?good(extras).n+'调味 · ':'')+(o.use==='heat'?'热制':o.dept==='staple'?'蒸煮':'清炒')+o.n,o.pic,extras?2:1);
   msg='装好一份热食 · 可在生活背包享用';
  }else if(o.use==='pet'){
   const kind=o.id.startsWith('dog')||['leash','tennisball'].includes(o.id)?'dog':'cat';
   const pet=ctx.pets?.list().find(p=>o.id==='petcomb'||p.kind===kind);
   if(!pet)return err('先领养对应的宠物，用品会为你保留');
   if(['cat_kibble','dogfood','cat_can','dog_can','cat_snack','dog_snack','cat_litter'].includes(o.id)){
    pop();if(o.id!=='cat_litter')pet.full=clamp(pet.full+35);pet.clean=clamp(pet.clean+10)
   }else if(!once('pet_'+o.id,30))return err('它想先休息一会儿');
   if(['petcomb','litterbox'].includes(o.id))pet.clean=clamp(pet.clean+30);
   pet.love=clamp(pet.love+3);pet.mood=clamp(pet.mood+12);ctx.pets.save();ctx.emit('pet_love',{id:pet.id,love:pet.love});msg=pet.name+'亲密度 +3';
  }else if(['tool','decor','music','umbrella','sleep'].includes(o.use)){
   S.gear[o.id]=!S.gear[o.id];const on=S.gear[o.id];
   if(!on)api.places.remove(o.id);
   if(on&&once('decorate',60))mood(5);
   if(o.use==='music')scene.music(on);
   msg=o.n+(on?' · 已启用':' · 已收起');
  }else{
   if(!once('use_'+o.use,30))return err('刚刚护理过，稍后再试');
   pop();if(!stock(o.id)&&S.placed?.[o.id])api.places.remove(o.id);
   G.advance(o.use==='laundry'?30:5);mood(7);S.fresh=now()+180;G.fresh(60);
   msg=({wash:'洗漱完成',laundry:'衣物已洗净',clean:'清洁完成'})[o.use]+' · 心情 +7 · 清爽 3 小时';
  }
  save();return ok(msg);
 }
 // 多数小游戏会暂停城市时钟。用本局对象区分同一时刻的重赛，已提供局号的事件仍按局号防重。
 const seen=new WeakSet();
 function handlePlay(ev,v){
  if(!v||typeof v!=='object'||v.quit||v.practice||v.training||seen.has(v))return;
  seen.add(v);
  const run=v.run??v.runId??('result_'+S.seq++);
  if(S.runs.includes(run))return;
  const entry=award(ev,v);
  if(ev==='job_shift'&&v.served>0){
   if(S.workday!==day()){S.workday=day();S.workCount=0}
   if(++S.workCount>=4)mood(-5);save();
  }
  if(!entry){if(v.win===false){S.chain=0;save()}return}
  const result=settle(S,entry,day(),run);if(!result)return;
  if(result.paid>0){
   W.add(result.paid,'活动奖金 · '+entry.name);
   mood(entry.level*2+3);
  }
  if(ev==='sport'&&v.win&&Array.isArray(v.scores))signal('ball');
  if(ev==='city_activity'&&v.id==='kite')signal('kite');
  save();ui?.result(result);
 }
 function shiftWork(id){
  if(!['cashier','stock'].includes(id))return err('岗位不开放');
  if(!ctx.hypermarket?.active)return err('请先进入一家大型商超');
  return ui.work(id);
 }
 const jobs={cashier:'收银员',stock:'理货员'};
 function payWork(id,score){
  if(!Object.hasOwn(jobs,id)||!Number.isInteger(score)||score<1||score>5||!ctx.hypermarket?.active)return err('请在超市完成工作，至少答对一题');
  const j=S.jobs[id]??={shifts:0}; if(j.day!==day()){j.day=day();j.n=0}
  const lv=Math.min(5,1+Math.floor(j.shifts/4));
  const pay=Math.round((12+score*4+lv*2)*(j.n<3?1:.6));j.n++;j.shifts++;
  W.add(pay,'商超'+jobs[id]+' · Lv.'+lv);G.S.st=clamp(G.S.st-shift(10,true),G.stCap?.()||100);G.save();
  ctx.emit('job_shift',{id,stars:score>=5?3:2,served:score,total:pay});G.advance(30);sync();return ok(jobs[id]+' · 本班工资 ¥'+pay+(j.n>=4?'（同岗位第 '+j.n+' 班，六折）':''));
 }
 for(const ev of ['sport','play_result','pcscore','city_activity','cruise_game','claw_result','city_race','job_shift','home_cook','beach_pick'])ctx.on(ev,v=>handlePlay(ev,v));
 for(const [ev,gain] of Object.entries({photo:3,stamp:6,gift:6,pet_love:3,pet_out:4,fish_catch:4,home_buy:12,cruise_voyage:10,contact_done:8,favor_max:8})){
   ctx.on(ev,v=>{
    if(once('day_'+ev,60))mood(gain);
    if(ev==='photo'){signal('photo');if(now()%1440>=1020&&now()%1440<1200)signal('sunset')}
    if(ev==='cruise_voyage'&&v==='B')signal('cruise');
    if(ev==='gift')friend(ctx.gifts?.NPC.find(q=>q.id===v.npc)?.n,5);
    if(ev==='contact_done')friend(v.who,3);
    save();
   });
 }
 const api=ctx.living={S,meal,mealHint,simpleMeal,pack,uses,meet,outing,slept,stock,checkout,order,quote,ledger,handle,sync,ingredient,missing,use,cook,home,equip,addresses,destination,shift,shiftWork,payWork,
  invincible,setInvincible,accept(){if(S.task)S.task.accepted=true;save()},
  invitePal(id,n,end){
    if(outing()&&S.walkPal.id!==id)return false;
    S.walkPal={id,n,end,egret:true};save();return true;
  },
  finishPal(id,what){
    if(S.walkPal?.egret&&S.walkPal.id===id)S.walkPal=null;
    if(what){together(ctx.contacts.core.D.people[id].n,what,5);mood(6)}
    save();
  },
  review:(items,success)=>ui.review(items,success),open:k=>ui.open(k),close:()=>ui.close(),save,
  get visible(){return !!ui?.visible}};
 api.special=makeSpecial(ctx,api);api.places=installGoods(ctx,api);scene=installDelivery(ctx,api);ui=livingPanel(ctx,api);
 let left=0;
 ctx.onFrame.push(dt=>{
  left-=dt; if(left>0)return;left=.7;
  if(!Number.isFinite(now()))return;
  tickOrders();
  if(now()-S.last>=1||S.last>now()){
   elapse(S,now());
   if(ctx.weather?.rain>.25&&ctx.getMode()==='walk'&&!home()&&!ctx.indoor?.state?.().on&&!equip('umbrella_fold')&&once('rain',60))mood(-3);
   if(ctx.hospital?.hurt&&once('ill',180))mood(-4);
   if(ctx.getMode?.()==='walk'&&!home()&&ctx.__P&&now()>=(S.cool.coast||0)){
    const p=ctx.__P;
    if(/环岛路|海滨|沙滩|白城|演武大桥|椰风寨|海湾公园|黄厝|游艇港/.test(ctx.whereAmI?.(p.x,p.z)||'')){
      S.cool.coast=now()+180;mood(4);ctx.toast?.('吹吹海风 · 心情 +4');
      const pal=outing();if(pal)together(pal.n,'一起在海边散步');
    }
   }
   offer();save();
  }
  ui.hud();
 });
 offer();return api;
}
