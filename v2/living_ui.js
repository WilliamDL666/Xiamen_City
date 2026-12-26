import {menuPicture} from './product_cards.js?v=1012';
import {iconURL,wavePic} from './ui_icons.js?v=1012';
import './living_kit/kit.js?v=1012';
import {CATALOG,DEPARTMENTS,BY_ID,productArt} from './life_catalog.js?v=1012';
import {bonus,moodName,recipes,isSeasoning} from './living_core.js?v=1012';
const tabs={today:['我的一天','xp:living'],shop:['商超到家','xp:market'],bag:['生活背包','bag'],cook:['厨房菜谱','food'],orders:['快递订单','xp:parcel'],work:['商超打工','work'],money:['奖金账本','wallet'],pals:['街坊好友','links'],settings:['存档设置','settings']};
const names={eat:'享用',heat:'加热装盘',cook:'烹饪',decor:'布置',tool:'启用',wash:'洗漱',clean:'清洁',pet:'照料宠物',music:'放音乐',umbrella:'撑伞',gift:'赠送',sleep:'布置床铺',laundry:'洗衣'};
const ico=n=>'<img class="icon" src="'+iconURL(n)+'" style="border-radius:24%" alt="">';
const esc=window.GameUI.esc;
const button=(act,title,style='soft',disable=false)=>'<button type="button" class="btn '+style+'" data-action="'+esc(act)+'" '+(disable?'disabled':'')+'>'+esc(title)+'</button>';
const tag=(str,good=true)=>'<span class="tag '+(good?'good':'')+'">'+esc(str)+'</span>';
const section=(title,body,right='')=>'<section><div class="between head"><h3>'+title+'</h3>'+right+'</div>'+body+'</section>';
const group=(...items)=>'<div class="actions">'+items.join('')+'</div>';
const line=(name,text,right='',icon='')=>'<div class="line">'+icon+'<div class="grow"><b>'+esc(name)+'</b><div class="sub">'+esc(text)+'</div></div>'+right+'</div>';
const empty=(s,a='shop',title='去采购')=>section(s,button('tab:'+a,title,'go'));
const options=(items,id)=>items.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===id?'selected':'')+'>'+esc(x.n)+'</option>').join('');
const icon=(pic)=>'<img class="icon" alt="" src="'+esc(pic)+'">';
const slot=!!window.islandLifeSlot;
export function livingPanel(ctx,A){
 const S=A.S,G=ctx.game,W=ctx.wallet,now=G.clock,day=G.day;
 GameUI.init({id:'xm.islandUI',layout:'auto',sound:false,haptics:false,fonts:false,sky:false,style:'cozy-workshop'});
 const host=document.createElement('div');host.id='island-life';host.style.cssText='position:fixed;inset:0;z-index:15000;pointer-events:none';
 document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<link rel="stylesheet" href="./living_kit/kit.css?v=1012"><link rel="stylesheet" href="./living_kit/panel.css?v=1012"><div class="veil" hidden><div class="paper" role="dialog" aria-modal="true" aria-label="鹭岛生活"><header>'+ico('xp:living')+'<div><h1>鹭岛生活</h1><small id="date"></small></div><div class="funds"></div><button class="close" data-action="close" aria-label="关闭">×</button></header><div class="layout"><nav>'+
 Object.entries(tabs).map(([k,[n,ic]])=>'<button data-action="tab:'+k+'">'+ico(ic)+n+'</button>').join('')+
 '</nav><main></main></div><div role="status" class="note" hidden></div></div></div><div class="win" hidden></div><div class="meterpop" hidden></div>';
 const $=s=>root.querySelector(s),main=$('main'),veil=$('.veil'),meter=$('.meterpop'),win=$('.win');
 let page='today',dept='veg',query='',orderDraft=null,callback=null,unboxed=null,timer,prizeTimer,workTask=null,viewer=false,modeConfirm=false;
 const price=n=>'¥'+Math.round(n).toLocaleString('zh-CN');
 const hm=n=>'第 '+(1+Math.floor(n/1440))+' 天 '+G.hhmm(n);
 const stock=id=>A.stock(id);
 const msg=t=>{const n=$('.note');n.hidden=!t;n.textContent=t||''};
 const refresh=()=>{if(veil.hidden)return;const y=main.scrollTop;render();main.scrollTop=y};
 const current=()=>tabs[page]?page:page==='cart'?'shop':'orders';
 const goods=()=>Object.entries(S.cart).filter(([id,q])=>BY_ID.has(id)&&q>0).map(([id,qty])=>({id,qty}));
 function open(k='today'){
  if(!veil.hidden&&k===page){refresh();return}
  if(ctx.phoneUI?.open)ctx.phoneUI.toggle(false);
  if(veil.hidden){A.sync();window.xmUI?.hold?.('living');ctx.clearLifeKeys?.();document.exitPointerLock?.()}
  veil.hidden=false;go(k);$('.close').focus({preventScroll:true});
 }
 function go(k){
   if(page==='work'&&k!=='work')workTask=null;
   page=k;modeConfirm=false;msg('');render();main.scrollTop=0;
 }
 function close(){
  if(veil.hidden)return;veil.hidden=true;main.innerHTML='';unboxed=null;orderDraft=null;callback=null;workTask=null;
  window.xmUI?.release?.('living');A.save();
 }
 function app(k){close();const ph=ctx.phoneUI;if(ph){ph.toggle(true);ph.page=k;ph.render()}}
 function bar(label,n,text,color,max=100){return '<section><div class="between"><b>'+label+'</b><b>'+Math.round(n)+'</b></div><div class="track"><i style="width:'+Math.min(100,n/max*100)+'%;background:'+color+'"></i></div><small>'+text+'</small></section>'}
 function taskButtons(t){
  if(!t.accepted)return button('accept','接取邀约','go');
  switch(t.key){
   case 'ball':return button('visit:football','去足球场','go')+button('visit:hoop60','去篮球和羽球馆');
   case 'kite':return button('visit:days_kite','去白鹭洲放风筝','go');
   case 'cruise':return button('visit:cruise','去邮轮中心','go');
   case 'sunset':case 'photo':return button('camera','打开相机','go');
   default:return button('tab:bag','打开背包','go')+button('visit:nightmarket','逛夜市');
  }
 }
 function today(){
  const t=S.task,p=bonus(S.mood),h=ctx.hospital?.care?.s.kind;
  const due=S.orders.filter(x=>x.status==='ready').length;
  return '<section class="hero"><small>鹭岛手记　/　'+(window.island300?'300 元挑战':slot?'生活模式':'自由模式')+'</small><h2>'+moodName(S.mood)+'的一天</h2><p>'+(p?'这会儿胃口不错，进食恢复体力多 '+p+'%。':'心情达到 70，吃东西能多恢复 15% 体力。')+'</p>'+
   group(button('market','逛大商超',''),button('taxi','叫车出发'),button('tab:orders',due?due+' 件待签收':'看快递'))+'</section>'+
   '<div class="bars">'+bar('体力',G.S.st,ctx.infStamina?.on()?'无限体力':G.S.st<=8?'先休息一会儿':'可以跑步','#279d88',G.stCap())+bar('饱腹',S.full,S.hungry?'饥饿 · 回体慢':S.fed?'下一班省 2 体力':S.full>=85?'可以留到下顿':'正常','#ef9345')+bar('心情',S.mood,'进食加成 '+p+'%','#8981cb')+'</div>'+
   (S.hungry&&S.simpleDay!==day()?section('街坊爱心餐','饿了可以免费吃一份包子，每天一次。'+group(button('simpleMeal','领一份吃','go'))):'')+
   '<div class="two">'+section('今日邀约',t?'<b>'+esc(t.who)+'　·　'+esc(t.n)+'</b><p>'+esc(t.desc)+(t.key==='taste'?' ('+t.foods.length+'/2)':t.key==='eat'?' · '+esc(S.favorite||'任意食物'):'')+'</p>'+group(taskButtons(t)):'<p>心情达到 65 会收到探店或放风筝邀约，达到 90 可参加特别活动。降到 30 或以下，街坊会来陪你散心。</p>'+group(button('play','去放松一下','go')),tag(t?'奖金 '+price(t.pay):'随心情变化',false))+
   section('生活状态',line('健康',A.invincible()?'已开启无敌':h==='hurt'?'受伤 · 建议就诊':h&&h!=='well'?'身体不适':'良好',button('tab:settings','设置','soft tiny'))+line('人际关系',Object.keys(S.friends).length+' 位常联系的朋友',button('tab:pals','找朋友','soft tiny')))+(S.fresh>now()?tag('清爽 · 至 '+G.hhmm(S.fresh)):'')+'</div>'+
   section('今天想吃什么？','<div class="row"><span>偏爱口味</span><select id="fav">'+options(['','沙茶面','番茄','奶茶','海蛎煎','烤','虾','蛋','冰淇淋'].map(s=>({id:s,n:s||'随缘'})),S.favorite)+'</select><small>吃到偏爱的食物，额外增加 3 点心情。</small></div>'+group(button('tab:cook','照菜谱做饭','go'),button('tab:bag','打开背包'),button('app:eshop','逛网购商城')));
 }
 function thumb(o){
  return '<button class="thumb" data-action="model:'+esc(o.id)+'" aria-label="查看 '+esc(o.n)+'"><img alt="'+esc(o.n)+'" src="'+esc(o.pic)+'"><span>看实物</span></button>';
 }
 function shop(){
  const items=goods(),cash=A.quote(items)||0;
  return '<div class="between"><h2>今日采购</h2>'+button('market','去实体店','soft tiny')+'</div><div class="filters"><select id="dept" aria-label="分区">'+options([{id:'all',n:'全部商品'},...DEPARTMENTS],dept)+'</select><input id="query" type="search" maxlength="32" placeholder="搜索全部 '+CATALOG.length+' 件商品" value="'+esc(query)+'">'+button('tab:cart','结算 '+price(cash),'go')+'</div><div class="grid" id="products">'+listShop()+'</div>';
 }
 function listShop(){
  const q=query.trim();
  return CATALOG.filter(o=>q?o.n.includes(q):dept==='all'||o.dept===dept).map(o=>'<div class="tile">'+thumb(o)+'<h3>'+esc(o.n)+'</h3><small>'+esc(o.desc)+'</small><small>'+esc(o.unit)+(o.days?' · 保鲜 '+o.days+' 天':'')+(o.st?' · 体力 +'+o.st:'')+'</small>'+group('<b class="cash">'+price(o.p)+'</b>',button('plus:'+o.id,S.cart[o.id]?'已选 '+S.cart[o.id]+'　＋':'＋ 选购','tiny'))+'</div>').join('')||'没有找到匹配的商品';
 }
 function bag(){
  const goods=S.lots.map(l=>{
   const o=l.dish||BY_ID.get(l.id);if(!o)return '';
   const tagTime=l.end?(l.cold?'已冷藏 · ':'')+Math.ceil((l.end-now())/60)+'小时内享用':'耐储存';
   const edible=o.use==='eat';
   const placeable=A.places.canPlace(o),placed=S.placed?.[o.id],care=['wash','laundry','clean'].includes(o.use);
   const text=edible?A.mealHint({...o,mins:5}):o.desc;
   return '<div class="tile">'+(l.dish?'<div class="thumb"><img alt="'+esc(o.n)+'" src="'+esc((!o.cooked&&menuPicture(o.id,o.n))||o.pic)+'"></div>':thumb(o))+'<h3>'+esc(o.n)+' × '+l.qty+(A.uses(o.id)>1?' 次':'')+'</h3><small>'+(l.cut?'已处理 · 节省备菜时间　':'')+esc(text)+'</small><small>'+tagTime+'</small>'+
   group(button('use:'+l.uid,isSeasoning(o)?(S.flavor===o.id?'取消选用':'下次调味'):S.gear[o.id]&&!care?'收起':names[o.use]||'使用','go tiny'),placeable?button('place:'+l.uid,placed?'移到脚边':'摆在脚边','soft tiny'):'',placed&&care?button('stow:'+o.id,'收起','soft tiny'):'',placed&&A.places.lights[o.id]?button('light:'+o.id,A.places.lightLabel(o.id),'tiny'):'',l.end&&!l.cold?button('cold:'+l.uid,'冷藏','soft tiny'):'',edible?button('share:'+l.uid,'分享','soft tiny'):'')+'</div>';
  }).join('');
  return '<div class="between head"><h2>生活背包</h2>'+button('tab:cook','厨房菜谱','tiny')+'</div>'+
   (S.full>=85?section('已经吃饱啦','可以分享给街坊或放进冰箱，留到下一餐。'):'')+
   '<p class="sub head">分享对象可在「街坊好友」选择。八市的食材会自动计入菜谱。网购家具和车件分别在家居与车库管理。</p>'+
   (goods?'<div class="grid">'+goods+'</div>':empty('背包还是空的'))+
   group(button('app:bag','普通背包'),button('app:decor','我的家具'),button('app:garage','车库'));
 }
 function cook(){
  return '<div class="between head"><h2>'+(A.home()?'自家厨房':'街坊共享厨房')+'</h2>'+button('tab:bag','查看食材','tiny')+'</div><p class="sub head">手动挑战可做出三星菜。快速做饭得两星，缺的原料可按整包选购。每次烹饪实际消耗材料。</p><div class="two">'+recipes.map(r=>{
   const need=A.missing(r.needs),tool=r.tool&&!A.equip(r.tool);
   return section(r.n,'<img alt="'+esc(r.n)+'" src="'+esc(r.plate)+'" style="width:100%;height:98px;object-fit:contain;background:#fff6e7;border-radius:12px">'+Object.entries(r.needs).map(([id,n])=>line(BY_ID.get(id).n,id==='jidan'?'按枚计算':BY_ID.get(id).unit,tag(A.ingredient(id)+' / '+n,A.ingredient(id)>=n),icon(productArt(id)))).join('')+
   group(need.length?button('supply:'+r.id,'补齐 ¥'+A.quote(need),'tiny'):tool?button('tab:bag','需启用'+BY_ID.get(r.tool).n,'tiny'):(r.tool?'':button('cook:'+r.id,'亲手做','go tiny'))+button('quick:'+r.id,'快速做饭','soft tiny')),tag(need.length?'缺 '+need.length+' 样':'备齐',!need.length));
  }).join('')+'</div>';
 }
 function review(items,success){orderDraft=items;callback=success;open('cart')}
 function cart(){
  const items=orderDraft||goods();if(!items.length)return empty('购物车还是空的');
  const total=orderDraft?items.reduce((a,x)=>a+x.qty*x.p,0):A.quote(items);
  const dest=A.destination();
  return section('送到哪里？','<div class="row"><select id="address" aria-label="收货地点">'+options(A.addresses(),dest.id)+'</select>'+
   (dest.locker?tag('自助取件'):'<select id="service" aria-label="配送方式">'+options([{id:'door',n:'送到门口'},{id:'desk',n:'门卫代收'}],S.service)+'</select>')+
   '<select id="schedule" aria-label="预约时间">'+options([{id:0,n:'立即配送'},{id:60,n:'1 小时后发车'},{id:180,n:'3 小时后发车'}],S.delay||0)+'</select></div><p class="sub">免运费 · 冷链约 30 分钟，普通包裹 45 分钟，大件 60 分钟。按游戏时间计算，分包送达。</p>')+
   section('确认订单',items.map(l=>{
    const o=orderDraft?l:BY_ID.get(l.id);
    return line(o.n,'¥'+o.p+' × '+l.qty,orderDraft?tag(price(o.p*l.qty)):group(button('minus:'+o.id,'−','soft tiny'),button('plus:'+o.id,'＋','soft tiny')),icon(productArt(o.id)||o.pic||'../assets/ui/life/items/'+o.id+'.webp'));
   }).join('')+group(button('pay',W.infinite?'确认下单 · 免单':'确认支付 '+price(total),'go'),button(orderDraft?'app:eshop':'tab:shop','返回选购')),tag(price(total),false));
 }

 function orders(){
  const unwrap=unboxed?section('拆箱完成 · 请查收','<div class="unwrap">'+unboxed.items.slice(0,4).map(o=>icon(productArt(o.id)||'../assets/ui/life/items/'+o.id+'.webp')).join('')+'</div>'+group(button('tab:bag','查看背包','go'),button('app:decor','摆放家具'),button('app:garage','安装配件'))):'';
  if(!S.orders.length)return '<img src="'+wavePic('u14')+'" alt="" style="width:100%;height:clamp(110px,26vh,240px);object-fit:cover;border-radius:18px">'+empty('暂时没有快递');
  return unwrap+S.orders.map(o=>{
   const waiting=o.status==='pending',ready=o.status==='ready',out=o.status==='riding',pending=waiting||out;
   const status=({pending:'商家备货',riding:'骑手配送中',ready:o.mode==='door'?'已送到门口':'已代收',signed:'已签收',returned:'已退款'})[o.status];
   const actions=ready?group(button('open:'+o.id,'签收拆箱','go'),button('locate:'+o.id,'导航'),button('later:'+o.id,'预约重送'),o.type!=='冷链'?button('return:'+o.id,'原路退货'):''):pending?group(button('locate:'+o.id,'导航'),o.mode==='door'?button('hold:'+o.id,'门卫代收'):'',waiting?button('return:'+o.id,'取消退款'):''):'';
   return section(esc(o.storeName)+' · '+o.type,'<div class="order-pics">'+o.items.map(x=>productArt(x.id)).filter(Boolean).map(src=>icon(src)).join('')+'</div><p>'+esc(o.items.map(x=>x.n+' × '+x.qty).join('、'))+'</p><p class="sub">'+esc(o.dest.n)+'　'+({door:'上门',desk:'门卫',locker:'自提柜'})[o.mode]+'　实付 '+price(o.paid)+'　#'+o.id+'</p>'+
    (ready&&o.chillBy?'<p class="sub">冷藏代存，建议 '+hm(o.chillBy)+' 前领取</p>':'')+
    (pending?'<div class="track"><i style="width:'+Math.max(3,Math.min(100,100*(now()-o.at)/Math.max(1,o.due-o.at)))+'%"></i></div>预计 '+hm(o.due)+' 到达':'')+actions,tag(status,!waiting));
  }).join('');
 }
 function special(){
  const sp=A.special,st=sp.status(S.specialShop)||sp.status();
  if(!st.owned)return section('今日限定餐','盘下一家小店，就能手动备货、售卖限定餐。单独记账，自动经营照常。'+group(button('app:biz','去看店铺','go')));
  return section('今日限定餐 · '+esc(st.meal),
   '<div class="row"><select id="specialShop" aria-label="店铺">'+options(st.shops,st.id)+'</select></div>'+
   line('备货 '+st.bought+' / '+st.cap+' 份','每份成本 '+price(st.cost)+' · 目前库存 '+st.stock,tag('实付 '+price(st.paid)))+
   line('已售 '+st.sold+' / '+st.demand+' 份','售价 '+price(st.price)+' · 当天现做，当天售卖',tag('营收 '+price(st.revenue)))+
   group(button('restock:1','备 1 份','soft',!st.canBuy),button('restock:'+st.canBuy,'备满 '+st.cap+' 份','soft',!st.canBuy),button('offer','售出 '+st.canSell+' 份','go',!st.canSell))+
   '<small>'+(W.infinite||st.free?'免单原料只作体验，不折现。':'')+'限定餐单独入账，普通营业额照常日结。</small>',tag('净额 '+price(st.profit),st.profit>=0));
 }
 function money(){
  const days=S.ledger.filter(x=>x.day<=day()&&x.day>day()-7).map(x=>{
   const net=x.earn+(x.refund||0)-x.cost;
   const detail=['收入 '+price(x.earn),'实付 '+price(x.cost)];
   if(x.refund)detail.push('退款 '+price(x.refund));
   if(x.waived)detail.push('免单 '+price(x.waived));
   if(x.auto||x.manual)detail.push('其中店铺净额 '+price(x.auto||0)+'，限定餐净额 '+price(x.manual||0));
   return line('第 '+(x.day+1)+' 天',detail.join(' · '),tag('净额 '+price(net),net>=0));
  });
  const rank=Object.values(S.scores).sort((a,b)=>b.wins-a.wins).slice(0,10);
  return section('活动奖金', '足球、篮球、羽毛球获胜，或完成跑步、游泳、电脑游戏、邮轮娱乐、风筝等挑战即可获得奖金。每种挑战每天前 3 次全额，之后 3 次为三成。练习和中途退出不结算。'+
   group(button('play','去挑一场','go'),button('app:wallet','钱包明细'),button('app:biz','经营店铺')))+
   special()+section('我的奖杯',S.badges.map(x=>tag(x,false)).join(' ')||'同一项挑战完成 3 次获得新星，10 次解锁金杯。')+
   '<div class="two">'+section('最近七天',days.join('')||'最近七天暂无收支。')+
   section('个人挑战榜',rank.map((r,i)=>line((i+1)+'　'+r.name,'最佳成绩 '+r.best,tag(r.wins+' 次'))).join('')||'暂时没有挑战纪录。')+'</div>'+
   section('最近的挑战',S.awards.slice(0,10).map(r=>line(r.name,'第 '+(r.day+1)+' 天 · '+'★'.repeat(r.level)+' · 当日第 '+r.n+' 次',tag('+'+price(r.paid)))).join('')||'还没参加挑战。');
 }
 function pals(){
  const npc=ctx.gifts?.NPC||[];
  const pal=A.outing();
  return section(pal?'正和'+esc(pal.n)+'同行':'想和谁分享？','<p>在背包点「分享」会送出一份食物。常联系会提高好感，也能在原有街坊系统里积累交情。</p>'+group('<select id="pal" aria-label="分享对象">'+options(npc,S.pal)+'</select>',button('meet',pal?'结束同行':A.home()?'邀请来家里':'邀请同行','go'),button('tab:bag','挑点好吃的','go'),button('app:links','街坊消息')))+
   section('一起的回忆',S.memories.slice(0,6).map(o=>line(esc(o.who),esc(o.what),tag(hm(o.at)))).join('')||'邀请街坊散步、用餐或一起打车，留下第一段回忆。')+
   section('街坊通讯录',[...new Set([...Object.keys(S.friends),...npc.map(p=>p.n)])].map(n=>line(n,'好感 '+(S.friends[n]||0),tag((S.friends[n]||0)>=20?'好友':'新相识'))).join('')||'送出第一件礼物，认识一位朋友。');
 }
 function work(){
  if(!ctx.hypermarket?.active)return section('商超正在招人','进店后到「来打工」上班。每班 30 游戏分钟，消耗 10 体力，5 次操作全对可以获得三星奖金。'+group(button('market','前往大型商超','go')));
  if(!workTask)return section('选一份工作',['stock','cashier'].map((id,i)=>line(i?'收银员':'理货员','已上班 '+(S.jobs[id]?.shifts||0)+' 次 · Lv.'+Math.min(5,1+Math.floor((S.jobs[id]?.shifts||0)/4)),button('begin:'+id,'开始','go'))).join(''));
  const w=workTask,o=w.good;
  return section(w.id==='stock'?'把这件商品放回正确分区':'扫描收银 · 找到相同商品','<div class="unwrap">'+icon(o.pic)+'</div><h2>'+esc(o.n)+'</h2><p>'+esc(o.unit)+' · '+price(o.p)+'</p>'+group(...w.choices.map(x=>button('workpick:'+x.id,x.n,'go'))),tag((w.index+1)+' / 5 · 正确 '+w.score));
 }
 function nextWork(id,score=0,index=0){
  const sample=ls=>ls[Math.floor(Math.random()*ls.length)];
  const o=sample(CATALOG),list=id==='stock'?DEPARTMENTS:CATALOG;
  const answer=id==='stock'?o.dept:o.id;
  const choices=[list.find(x=>x.id===answer)];
  while(choices.length<4){let r=sample(list);if(!choices.includes(r))choices.push(r)}
  workTask={id,good:o,score,index,answer,choices:choices.sort(()=>Math.random()-.5)};
 }
 function settings(){
  return section('存档与模式','<p>自由模式沿用原有进度。生活模式单独保存金钱、房产、车辆和物品，初次进入默认正常付费并消耗体力。切换将重新载入游戏。</p>'+group(button('switch',modeConfirm?'确定保存并重新进入':slot?'切回自由模式':'进入独立生活模式','go'),modeConfirm?button('tab:settings','取消'):'') ,tag(window.island300?'300 元独立档':slot?'生活档':'自由档'))+
  section('当前存档',line('无限金钱','开启后保留标价，实付记为零',button('infinite',W.infinite?'已开启':'已关闭'))+line('无限体力','关闭后体验食物和睡眠效果',button('energy',ctx.infStamina?.on()?'已开启':'已关闭'))+line('无敌模式','独立控制受伤和生病',button('immune',A.invincible()?'已开启':'已关闭')))+
  section('操作方法','按 Tab 打开手机。在「生活」选购、做菜、查账，也能直接从手机上叫车、逛大商超或收快递。按 Esc 退出当前面板。');
 }
 function render(){
  $('#date').textContent=hm(now());$('.funds').textContent=W.infinite?'¥ ∞':price(W.money);
  for(const el of root.querySelectorAll('nav button'))el.setAttribute('aria-current',el.dataset.action==='tab:'+current()?'true':'false');
  main.innerHTML=({today,bag,shop,orders,cook,cart,money,pals,work,settings}[page]||today)();
 }
 function addCart(id,n){if(!BY_ID.has(id))return;S.cart[id]=Math.min(999,(S.cart[id]||0)+n);if(S.cart[id]<=0)delete S.cart[id]}
 function press(act,id){
  if(act==='close')return close();
  if(act==='tab'){if(page==='cart')orderDraft=callback=null;unboxed=null;return go(id)}
  if(act==='app')return app(id);
  if(act==='play'){close();return ctx.play?.open()}
  if(act==='visit'){if(!ctx.play)return msg('地点准备中');close();return ctx.play.go(id)}
  if(act==='camera'){if(!ctx.photo)return msg('相机准备中');close();return ctx.photo.open()}
  if(act==='simpleMeal')msg(A.simpleMeal().msg);
  if(act==='market'){if(!ctx.hypermarket)return msg('商超准备中');close();return ctx.hypermarket.open()}
  if(act==='taxi'){if(!ctx.taxi)return msg('车辆调度准备中');close();return ctx.taxi.open()}
  if(act==='restock')msg(A.special.buy(+id,S.specialShop).msg);
  if(act==='offer')msg(A.special.sell(undefined,S.specialShop).msg);
  if(act==='meet')msg(A.meet());
  if(act==='accept'){A.accept();msg('已接取 · 今天完成可领取奖励')}
  if(act==='plus'||act==='minus'){addCart(id,act==='plus'?1:-1);msg('已更新购物车 · '+BY_ID.get(id).n)}
  if(act==='supply'){
   for(const l of A.missing(recipes.find(x=>x.id===id).needs))addCart(l.id,Math.max(0,l.qty-(S.cart[l.id]||0)));
   A.save();return go('cart');
  }
  if(act==='pay'){
   const result=A.order(orderDraft||goods(),orderDraft?'鹭岛优选':'商超到家',!!orderDraft);
   if(result.ok){if(orderDraft)callback?.();else S.cart={};orderDraft=callback=null;go('orders')}
   msg(result.msg);
  }
  if(act==='model'){
   viewer=true;import('./living_viewer.js?v=1012').then(m=>{
     if(m.canView(id))m.openViewer(ctx,id);else msg(BY_ID.get(id)?.desc);
   }).catch(e=>{msg('商品预览暂时不可用');console.warn(e)}).finally(()=>{viewer=false});return;
  }
  if(['cook','quick'].includes(act))msg(A.cook(id,act==='quick').msg);
  if(act==='place')msg(A.places.place(+id));
  if(act==='stow'){A.places.remove(id);msg('已收起')}
  if(act==='light')A.places.toggle(id);
  if(['use','cold','share'].includes(act))msg(A.use(+id,act).msg);
  if(['return','open','later','hold'].includes(act))msg(A.handle(+id,act).msg);
  if(act==='locate'){
   const o=S.orders.find(o=>o.id===+id);if(!o)return;
   close();ctx.quests?.navTo?.({...o.dest,d:'收取包裹',r:6});return;
  }
  if(act==='begin'){
   const need=A.shift(10,false);
   if(G.S.st<need)return msg('这班需要 '+need+' 体力，还差 '+Math.ceil(need-G.S.st)+' · 先吃点东西或休息一下');
   nextWork(id);
  }
  if(act==='workpick'&&workTask){
   const w=workTask,yes=id===w.answer,score=w.score+(yes?1:0);
   if(w.index===4){workTask=null;msg(A.payWork(w.id,score).msg)}
   else{nextWork(w.id,score,w.index+1);msg(yes?'正确，继续！':'正确的是'+w.choices.find(x=>x.id===w.answer).n)}
  }
  if(act==='switch'){
   if(modeConfirm){
    A.save();G.save();G.advance(0);const url=new URL(location.href);url.searchParams.set('living',slot?'0':'1');url.searchParams.delete('bay');location.assign(url.href);return;
   }
   modeConfirm=true;
  }
  if(act==='immune')A.setInvincible(!A.invincible());
  if(act==='infinite'){localStorage.setItem('xm.infMoney',String(!W.infinite));dispatchEvent(new Event('xm-infmoney'))}
  if(act==='energy')ctx.infStamina?.set(!ctx.infStamina.on());
  A.save();refresh();
 }
 root.addEventListener('click',e=>{
   if(e.target===veil){close();return}
   const b=e.target.closest('[data-action]');if(!b)return;
   const [act,id]=b.dataset.action.split(':');press(act,id);
 });
 root.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='specialShop')S.specialShop=value;
  if(id==='fav')S.favorite=value;
  if(id==='dept'){dept=value;query='';main.scrollTop=0}
  if(id==='pal')S.pal=value;
  if(id==='address')S.address=value;
  if(id==='service')S.service=value;
  if(id==='schedule')S.delay=+value;
  if(id==='query')return;
  A.save();refresh();
 });
 root.addEventListener('input',e=>{if(e.target.id==='query'){query=e.target.value;$('#products').innerHTML=listShop();main.scrollTop=0}});
 function result(r){
  clearTimeout(prizeTimer);win.innerHTML='<b>'+esc(r.name)+'　'+(r.paid?'+'+price(r.paid):'完成')+'</b>'+'★'.repeat(r.level)+'　'+(r.n>6?'今日奖金已领完':r.n>3?'重复挑战 · 三成奖金':'本日第 '+r.n+' 次')+'　'+(r.record?'个人最佳':'连胜 '+S.chain);
  win.hidden=false;prizeTimer=setTimeout(()=>win.hidden=true,3600);
 }
 function pulse(r){
  clearTimeout(timer);meter.textContent='饱腹 +'+Math.round(r.full)+'　心情 +'+r.mood+(r.pct?'　恢复加成 '+r.pct+'%':'');meter.hidden=false;
  timer=setTimeout(()=>meter.hidden=true,2400);
 }
 let update=0;
 function hud(){
  const st=document.getElementById('gst');
  if(st)st.setAttribute('aria-label','体力 '+Math.round(G.S.st)+'，饱腹 '+Math.round(S.full)+'，心情 '+Math.round(S.mood));
  if(!veil.hidden){
   $('#date').textContent=hm(now());
   if(page==='orders'&&!unboxed&&performance.now()>update){update=performance.now()+1500;refresh()}
  }
 }
 addEventListener('keydown',e=>{
  if(veil.hidden||viewer||document.querySelector('#xm-goods-viewer[open]'))return;
  if(e.code==='Escape'){e.preventDefault();close()}
  if(e.composedPath().includes(root))return;
  e.stopImmediatePropagation();
 },true);
 root.addEventListener('keydown',e=>e.stopPropagation());
 return {open,close,refresh,hud,result,pulse,work:id=>{open('work');press('begin',id)},get visible(){return !veil.hidden},
 review,message:msg,unbox:o=>unboxed=o};
}
