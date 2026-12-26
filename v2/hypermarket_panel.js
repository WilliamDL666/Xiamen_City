import {marketCover,appIcon} from './ui_icons.js?v=1012';
import {BY_ID, CATALOG, productArt} from './life_catalog.js?v=1012';
import {recipes} from './living_core.js?v=1012';
import {features,marketQuote} from './hypermarket_price.js?v=1012';
const sheet=`
#marketHud{position:fixed;left:50%;bottom:192px;transform:translateX(-50%);border:1px solid #f7d59d;border-radius:22px;box-shadow:0 3px 11px #191e3822;background:#fffff2ef;color:#163e47;cursor:pointer;padding:6px 15px;font:700 13px "Microsoft YaHei",sans-serif;z-index:12}
#mkt{--brand:#125854;--line:#eadfcc;--orange:#e9622e;--muted:#687075;border:1px solid #eed9b9;border-radius:22px;padding:0;background:#fffaf1;color:#273743;font:500 14px/1.55 "Microsoft YaHei",system-ui,sans-serif;width:min(1080px,96vw);height:min(735px,92vh);box-shadow:0 26px 104px #07192955;overflow:hidden}
#mkt[open]{display:flex;flex-direction:column;margin:auto;max-width:96vw}
#mkt::backdrop{background:#101f3280;backdrop-filter:blur(4px)}
#mkt *{box-sizing:border-box}
#mkt h2,#mkt h3,#mkt p{margin:0}
#mkt h2{font-size:21px;color:inherit;line-height:1.5}
#mkt h3{font-size:17px;color:#193e47}
#mkt small,#mkt .sub{color:var(--muted);font-size:12px;line-height:1.45}
#mkt button,#mkt input{font:inherit;font-weight:700;color:inherit;padding:7px 11px;border:1px solid var(--line);border-radius:10px;background:white;cursor:pointer;line-height:1.35;margin:0}
#mkt button:disabled{opacity:.48;cursor:default}
#mkt button:not(:disabled):hover{filter:brightness(.96);border-color:var(--brand)}
#mkt .primary,#mkt button.sel{background:var(--brand);border-color:var(--brand);color:#fff}
#mkt .pay{background:#d34d24;color:#fff;border-color:#d34d24}
#mkt .mh{background:var(--brand);padding:16px 23px;color:#fff}
#mkt .flex{display:flex;align-items:center;justify-content:space-between;gap:8px}
#mkt .mh small{color:#fff;opacity:.87}
#mkt .mh button{background:#ffffff14;color:white;border:1px solid #ffffff5e;font-size:13px}
#mkt .mh button[data-do="close"]{font-size:20px;padding:3px 10px}
#mkt .mh .titles{margin-right:auto}
#mkt .mh .isle-icon{width:41px;height:41px}
#mkt .store .branch-pic{width:100px;height:62px;object-fit:cover;border-radius:11px;flex:none}
#mkt .list .store{padding:9px 12px}
@media(max-width:680px){#mkt .store .branch-pic{width:52px;height:52px}#mkt .mh .isle-icon{display:none}#mkt .list .store{flex-wrap:wrap}#mkt .store .wide{min-width:calc(100% - 80px)}}
#mkt .main{min-height:0;display:grid;grid-template-columns:142px 1fr 246px;flex:1}
#mkt .rail,#mkt .view,#mkt .rows,#mkt .list{overflow-y:auto;scrollbar-width:thin;scrollbar-color:#d9ccba transparent}
#mkt .rail{border-right:1px solid var(--line);padding:12px 7px;background:#fff6e8}
#mkt .rail button{width:100%;text-align:left;display:flex;align-items:center;gap:8px;margin:2px 0;border-color:transparent;padding:8px 6px;font-size:13px}
#mkt .rail button:not(.sel){background:transparent}
#mkt .rail b{font:700 11px Arial;padding:4px 5px;border-radius:4px;color:var(--t);background:#fff8ed;border:1px solid #e9dbc2}
#mkt .view{padding:15px 16px 22px}
#mkt .rack{padding:7px 0 12px;display:flex;align-items:center;justify-content:space-between;gap:5px}
#mkt .rack h3{font-size:16px}
#mkt input{cursor:text;font-weight:400;width:100%;padding:9px 14px}
#mkt .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:11px}
#mkt .item{background:#fff;border:1px solid var(--line);border-radius:14px;padding:9px;display:flex;flex-direction:column;gap:5px;min-width:0}
#mkt .item img{display:block;margin:auto;aspect-ratio:1;width:auto;height:116px;max-width:100%;object-fit:cover;border-radius:20%;box-shadow:0 3px 6px #5720131c}
#mkt img[src*="/stock9/"]{border-radius:20%}
#mkt .item .sub{flex:1}
#mkt strong{color:#ba4822;font-size:16px}
#mkt .item button{font-size:13px;padding:6px 9px}
#mkt .cart{display:flex;flex-direction:column;min-height:0;padding:16px 12px 12px;background:white;border-left:1px solid var(--line)}
#mkt .cart button{font-size:13px}
#mkt .rows{flex:1;margin-top:8px}
#mkt .bottom{display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--line)}
#mkt .row{border-bottom:1px dashed var(--line);padding:9px 1px;display:grid;grid-template-columns:40px 1fr;gap:7px;align-items:center;font-size:13px}
#mkt .row img{width:40px;height:40px;object-fit:contain}
#mkt .row strong{font-size:14px}
#mkt .row button{padding:2px 8px;border-radius:7px}
#mkt .qty{display:flex;gap:6px;align-items:center;margin-top:5px}
#mkt .list{padding:22px 25px;max-width:860px;margin:0 auto;width:100%}
#mkt .store{padding:18px 15px;margin:12px 0;background:white;border-radius:14px;border:1px solid var(--line);border-left:6px solid var(--t)}
#mkt .wide{flex:1}
#mkt .paper{max-width:500px;margin:20px auto;background:#fff;padding:22px;border:1px solid var(--line);border-radius:12px}
#mkt .paper p{padding:8px 0}
#mkt .status{font-size:13px;color:#ad401d}
#mkt .weigh{display:flex;align-items:center;gap:9px;padding:10px;background:#f4e8d2;margin-bottom:12px;border-radius:12px}
#mkt .weigh img{width:65px;height:65px;object-fit:contain}
#mkt .weigh b{display:block}
#mkt .weigh button{padding:8px}
#mkt .plan{margin-top:11px;padding:9px;background:#f6eddd;border-radius:12px;font-size:13px;color:var(--brand)}
#mkt .plan button,#mkt .requests button{font-size:12px;padding:6px}
#mkt .dishes{display:grid;grid-template-columns:repeat(auto-fit,minmax(79px,1fr));gap:6px;margin-top:7px}
#mkt .dishes img{display:block;width:100%;height:48px;object-fit:contain}
#mkt .requests{display:flex;gap:5px;align-items:center;flex-wrap:wrap;width:100%;margin-top:5px}
#mkt .weigh{flex-wrap:wrap}
#mkt .counter{margin:auto;padding:16px 22px;max-width:675px;width:100%;overflow:auto;scrollbar-width:thin}
#mkt .counter section{background:#fff;border:1px solid var(--line);border-radius:14px;padding:15px 20px;margin:10px 0}
#mkt .counter .fields{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#mkt .fields label:first-child{grid-column:1/-1}
#mkt .fields select{display:block;margin-top:3px;width:100%;font:inherit;padding:6px;border:1px solid var(--line);border-radius:8px;color:#213d42;background:white}
#mkt .counter .parcel{border-left:4px solid var(--brand)}
#mkt .parcel img{width:48px;height:48px;object-fit:contain}
#mkt .parcel .flex+.flex{border-top:1px dashed var(--line);padding-top:5px;margin-top:5px}
#mkt .counter .scanwindow{position:relative;text-align:center;background:radial-gradient(#fff,#faf1e0)}
#mkt .scanwindow img{display:block;width:auto;aspect-ratio:1;margin:auto;max-width:100%;height:min(206px,28vh);object-fit:contain}
#mkt .scanwindow::after{content:"";position:absolute;height:2px;top:55%;left:10%;right:10%;background:#fd614f;box-shadow:0 0 8px #ff533f;animation:mktRead .36s ease-out}
#mkt .counter progress{width:100%;accent-color:var(--brand)}
#mkt .counter .primary,#mkt .counter .pay{padding:11px 23px}
@keyframes mktRead{from{top:18%}to{top:55%}}
@media(prefers-reduced-motion:reduce){#mkt .scanwindow::after{animation:none}}
@media(max-width:960px){#mkt .grid{grid-template-columns:repeat(2,minmax(0,1fr))}#mkt .main{grid-template-columns:124px 1fr 211px}#mkt .mh{padding:11px}#mkt .mh button{padding:7px}#mkt .mh h2{font-size:17px}}
@media(max-width:730px){
 #mkt .main{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto}
 #mkt .main>*{min-width:0}
 #mkt .rail{display:flex;overflow-x:auto;padding:4px}
 #mkt .rail button{width:auto;white-space:nowrap}
 #mkt .cart{padding:8px 12px;max-height:36vh;border-top:1px solid var(--line)}
 #mkt .cart .rows{display:flex;gap:9px;overflow:auto}
 #mkt .cart .rows .row{min-width:172px;padding:2px}
 #mkt .cart .rows>p,#mkt .cart .rows>small,#mkt .mh .titles small{display:none}
 #mkt .cart .bottom{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding-top:5px}
 #mkt .cart .bottom .status:empty,#mkt .cart .bottom small{display:none}
 #mkt .mh{flex-wrap:wrap;gap:5px}
 #mkt .mh .titles{width:100%}
 #mkt .item img{height:80px}
 #mkt .view,#mkt .counter{padding:10px}
 #mkt .counter section{padding:10px}
 #mkt .flex{flex-wrap:wrap}
}
`;
export function marketPanel(ctx,api){
  const view=document.createElement('dialog'),css=document.createElement('style');
  css.textContent=sheet;view.id='mkt';view.lang='zh-CN';view.setAttribute('aria-label','大型商超');
  document.head.append(css);document.body.append(view);
  const find=id=>api.stores.find(s=>s.id===id),life=()=>ctx.living;
  let s,sector,checkout=false,weight=null,filter='',note='',paid=null;
  // 购物篮是未付款的选择，不写成玩家资产。退店后可以在本次会话的同一家继续。
  const carts=new Map(api.stores.map(r=>[r.id,new Map()]));
  const now=()=>ctx.game.clock?.()??0;
  const offers={
    huli:['整箱饮料 · 可预约配送','drink','可颂'],
    lianban:['双人净菜 · 门外设自提柜','veg','四果汤'],
    wuyuan:['现称海鲜 · 免费处理和保冷袋','seafood','熟虾'],
    mixc:['19 点后 · 熟食烘焙七折','bakery','蓝莓贝果'],
    sm:['家庭周装 · 粮油日化更省','daily','黄油曲奇']
  };
  const extras=new Map(api.stores.map(r=>[r.id,new Map()]));
  const plans=new Map();
  let register=null;
  let choosing=false,presented=0;
  function prefs(id){return extras.get(s.id).get(id)||{}}
  const billFor=m=>marketQuote(lines(m),m.id,now());
  function task(m){
    const recipe=plans.get(m.id);
    if(!recipe)return;
    const pending=life()?.missing?.(recipe.needs)||Object.entries(recipe.needs).map(([id,n])=>({id,qty:Math.max(0,Math.ceil((n-(life()?.stock?.(id)||0))/BY_ID.get(id).qty))}));
    const packed=billFor(m)?.lines||[];
    const needs=pending.map(({id,qty})=>{
      const o=BY_ID.get(id),a=m.layout.find(x=>x.id===o.dept);
      const row=packed.find(r=>r.id===id);
      return {o,a,qty:qty-(row?row.pack*row.qty:0)};
    }).filter(it=>it.qty>0);
    return {recipe,needs,next:needs[0]?.a};
  }
  function taste(){
    const dish=offers[s.id][2],key='hyper_taste_'+s.id;
    const r=ctx.game.consume({id:key,n:dish+'试吃',kind:'food',p:0,st:3,full:4,mood:2,mins:1,daily:1,key,where:s.name});
    note=r.ok?'试吃了'+dish+' · 体力 +'+r.gain:r.msg;
  }
  function guide(){
    const data=task(s),[headline,dept]=offers[s.id];
    if(choosing)return '<div class="plan"><div class="flex"><b>今天做哪道菜？</b>'+b('recipes','收起')+'</div><div class="dishes">'+recipes.map(r=>'<button data-do="recipe" data-id="'+r.id+'"><img alt="" src="'+r.plate+'"><span>'+r.n+'</span></button>').join('')+'</div></div>';
    if(data){
      const {recipe,needs}=data;
      return '<div class="plan"><div class="flex"><b>'+recipe.n+' · '+(needs.length?'还差 '+needs.length+' 种':'食材已齐')+'</b>'+b('recipes','换菜')+b('reset','结束引导')+'</div>'+
        '<div class="requests">'+needs.map(({o,a,qty})=>b('seek',a.code+' '+o.n+' × '+qty,'',o.id)).join('')+(needs.length?'':'到收银台结账后，回家打开厨房菜谱。')+'</div></div>';
    }
    return '<div class="plan flex"><b class="wide">'+headline+'</b>'+b('pick','看看','',dept)+b('taste','去试吃')+b('recipes','按菜谱买','primary')+'</div>';
  }
  const lines=m=>Array.from(carts.get(m.id),([id,qty])=>({id,qty,...extras.get(m.id).get(id)}));
  const count=m=>lines(m).reduce((a,b)=>a+b.qty,0);
  const total=m=>billFor(m)?.total||0;
  const b=(doit,txt,cls='',id='',disabled=false)=>'<button type="button" data-do="'+doit+'" data-id="'+id+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+txt+'</button>';
  const cash=x=>'¥'+x, cost=m=>cash(total(m)), fmt=x=>x>0?(x<1?Math.floor(Math.round(x*1440)/60)+'时'+(Math.round(x*1440)%60||'')+(Math.round(x*1440)%60?'分':''):x+' 天'):'';
  const pic=o=>'<img src="'+productArt(o)+'" alt="'+o.n+'">';
  function modal(){
    if(document.pointerLockElement)document.exitPointerLock?.();
    if(!view.open)view.showModal();
  }
  function close(){register=null;if(view.open)view.close()}
  function header(title,hint,actions=''){
    return '<div class="mh flex">'+appIcon('xp:market')+'<div class="titles"><h2>'+title+'</h2><small>'+hint+'</small></div>'+actions+b('close','×')+'</div>';
  }
  function choose(id){
    const loc=ctx.__P||ctx.camera.position;
    const stores=api.stores.slice().sort((a,b)=>Number(b.id===id)-Number(a.id===id));
    view.style.setProperty('--brand','#174f59');
    view.innerHTML=header('鹭岛 · 大型商超','5 家门店　 /　20 个分区　 /　'+CATALOG.length+' 种商品')+
      '<div class="list"><h3>今天去哪里采购？</h3><p>到店可推车逛卖场、称重买菜、试吃和打工。快捷到店会落在门外。</p>'+
      stores.map(m=>'<div class="store flex" style="--t:'+m.logo+'"><img class="branch-pic" alt="" src="'+marketCover(m.id)+'"><div class="wide"><h3>'+m.name+'</h3><small>'+m.sub+'　约 '+(Math.hypot(m.x-loc.x,m.z-loc.z)/1000).toFixed(1)+' 公里</small></div>'+b('nav','导航','',m.id)+b('visit','到门口','primary',m.id)+'</div>').join('')+'</div>';modal();
  }
  function show(store,spot){
    register=null;
    choosing=false;s=store;sector=spot?.goods?spot:s.layout[0];checkout=spot==='checkout';filter='';weight=null;note='';paid=null;
    view.style.setProperty('--brand',s.logo);
    if(spot==='sample'){taste();sector=s.layout.find(a=>a.id===offers[s.id][1])}
    if(spot==='guide'&&task(s)?.next)sector=task(s).next;
    render();modal();
  }
  function render(){
    const prev=view.querySelector('.rail')?.scrollTop||0,side=view.querySelector('.rail')?.scrollLeft||0;
    view.innerHTML=header(s.name,s.sub+'　/　20 个分区 · '+CATALOG.length+' 种商品',
      b('push',api.cart?'换提篮':'推购物车')+b('work','来打工')+b('bag','打开背包')+b('leave','离店'))+
      '<div class="main"><div class="rail">'+s.layout.map(a=>'<button data-do="pick" data-id="'+a.id+'" class="'+(sector===a&&!filter?'sel':'')+'"><b style="--t:'+a.bg+'">'+a.code+'</b>'+a.name+'</button>').join('')+
      '</div><div class="view"><input type="search" maxlength="38" placeholder="搜索全部商品，如番茄、酱油、酸菜鱼" aria-label="搜索商品"><div class="products"></div></div><div class="cart"></div></div>';
    view.querySelector('.rail').scrollTop=prev;
    view.querySelector('.rail').scrollLeft=side;
    const search=view.querySelector('input');search.value=filter;
    search.oninput=()=>{filter=search.value.trim();weight=null;note='';products()};
    products();receipt();
  }
  function products(){
    const goods=filter?CATALOG.filter(o=>o.n.includes(filter)||o.desc.includes(filter)):sector.goods;
    const product=o=>{
      const f=features(o,s.id,now());
      const effects=o.st?(life()?.mealHint?.({...o,where:s.name})||'体力 +'+o.st+' · 饱腹 +'+o.full+' · 心情 +'+o.mood):o.desc;
      const line=marketQuote([{id:o.id,qty:1,...prefs(o.id)}],s.id,now()).lines[0];
      const label=f.evening?'<s>'+cash(o.p)+'</s> 晚市七折 · ':line.pack>1?f.caption+' · ':'';
      const sale=f.size>1?b('large',line.pack>1?'改回单件':f.caption+' '+f.size+' 份 '+cash(f.offer),'',o.id):'';
      const unit=line.pack>1?f.caption:o.unit;
      const keep=line.days>0?'　保鲜 '+fmt(line.days):'';
      return '<div class="item"><button style="padding:0;border:0;background:none" data-do="model" data-id="'+o.id+'" title="旋转查看三维模型">'+pic(o)+'</button>'+'<b>'+o.n+'</b><div class="sub">'+effects+'</div><small>'+label+'已有 '+(life()?.stock(o.id)||0)+keep+'</small><div class="flex"><div><strong>'+cash(line.price)+'</strong><small> /'+unit+'</small></div>'+b(f.picker?'weigh':'add',f.picker?(line.pack>1?'装袋':'称重'):'＋','primary',o.id)+'</div>'+sale+'</div>';
    };
    let scale='';
    if(weight){
      const {o,q}=weight,feat=features(o,s.id,now()),line=marketQuote([{id:o.id,qty:q,...prefs(o.id)}],s.id,now()).lines[0];
      const unit=/^(斤|500克)$/.test(o.unit)?q*500*line.pack+' 克':q*line.pack+' × '+o.unit;
      const process=feat.seafood?'<div class="requests">'+b('cut','免费处理',line.cut?'sel':'',o.id)+b('cold','领取保冷袋',line.ice?'sel':'',o.id)+'<small>'+(line.cut?'已处理 · 节约备菜时间':'整份原样')+' · 保鲜 '+fmt(line.days)+'</small></div>':'';
      scale='<div class="weigh">'+pic(o)+'<div class="wide"><b>'+o.n+'　'+unit+'</b><strong>'+cash(line.total)+'</strong></div>'+b('lighter','−')+b('heavier','＋')+b('pack','贴签放入','primary')+process+'</div>';
    }
    view.querySelector('.products').innerHTML=guide()+'<div class="rack"><h3>'+(filter?'匹配商品':sector.code+' · '+sector.title)+'　<small>'+goods.length+' 款</small></h3>'+(filter?'':b('go','去这个货架','',sector.id))+'</div>'+scale+
      '<div class="grid">'+goods.map(product).join('')+'</div>'+(goods.length?'':'<p>没找到，试试单个字或切换分区。</p>');
  }
  function perUse(row){
    const uses=life()?.uses?.(row.id)||1;
    const per=uses>1?'每次 ¥'+(row.price/(row.pack*uses)).toFixed(2):'单份 ¥'+(row.price/row.pack).toFixed(2);
    const detail=[row.cut?'已处理':'',row.ice?'保冷 +2h':'',row.pack>1?'每组 '+row.pack+' 份 · '+per:uses>1?per:''].filter(Boolean);
    return detail.length?'<small>'+detail.join(' · ')+'</small>':'';
  }
  function receipt(){
    const bill=billFor(s),rows=bill?.lines||[],qty=count(s);
    presented=bill?.total||0;
    const footer=checkout?b('pay','快速自提　'+cost(s),'pay','',!qty)+b('scanner','逐件扫码','','',!qty)+b('send','选择地址与配送','primary','',!qty):
      b('checkout','前往收银台','pay')+'<small>到收银区按 F，可现场结账或配送。</small>';
    view.querySelector('.cart').innerHTML='<div class="flex"><h3>'+(api.cart?'购物车':'购物篮')+' · '+qty+' 件</h3>'+b('clear','清空','','',!qty)+'</div><div class="rows">'+(qty?rows.map(row=>{
      const {id,qty,total}=row,o=BY_ID.get(id);
      return '<div class="row">'+pic(o)+'<div><div class="flex"><b>'+o.n+'</b><strong>'+cash(total)+'</strong></div>'+perUse(row)+'<div class="qty">'+b('minus','−','',id)+qty+b('add','＋','',id)+'</div></div></div>';
    }).join(''):'<p style="margin-top:20px">挑点喜欢的带回家</p><small>蔬菜水果先称重，料理包回家加热，日用品放入生活背包。</small>')+'</div><div class="bottom"><div role="status" class="status">'+note+'</div>'+(bill?.saved?'<small>门店优惠 · 已省 '+cash(bill.saved)+'</small>':'')+'<div class="flex"><b>合计</b><strong>'+cost(s)+'</strong></div>'+footer+'</div>';
  }

  function change(id,n){
    const basket=carts.get(s.id),qty=(basket.get(id)||0)+n;
    if(!BY_ID.has(id))return;
    if(qty>99){note='单品最多选购 99 份';receipt();return}
    if(qty<=0)basket.delete(id);else basket.set(id,qty);
    note=n>0?'已加入 · '+BY_ID.get(id).n:'已更新数量';
    if(plans.has(s.id))products();receipt();
  }
  // 逐件扫描只记录进度。交款前仍可退回购物篮，库存与钱包只由 checkout 写入一次。
  function startCounter(delivery){
    const A=life();
    if(!checkout||!count(s)||!A||api.active!==s)return;
    register={delivery,read:0,destId:A.destination().id,service:A.S.service||'door',delay:Number(A.S.delay)||0};
    counter();
  }
  function counter(){
    const bill=billFor(s),a=register,qty=count(s);
    if(!a||!bill)return;
    presented=bill.total;
    const due=ctx.wallet?.infinite?'免单':cash(presented);
    let body='';
    if(a.delivery){
      const addresses=life().addresses(),dest=addresses.find(d=>d.id===a.destId)||addresses[0];
      a.destId=dest.id;
      const text=v=>String(v).replace(/[<>&"']/g,'');
      const select=(k,name,opts)=>'<label>'+name+'<select data-field="'+k+'">'+opts.map(([key,title])=>'<option value="'+text(key)+'" '+(key===a[k]?'selected':'')+'>'+text(title)+'</option>').join('')+'</select></label>';
      const cold=[],normal=[];
      for(const row of bill.lines){
        const {days}=BY_ID.get(row.id);
        (days>0&&days<=7?cold:normal).push(row);
      }
      const parcel=(rows,name,mins)=>rows.length?'<section class="parcel"><div class="flex"><h3>'+name+' · '+rows.reduce((sum,r)=>sum+r.qty,0)+' 件</h3><b data-eta="'+mins+'"></b></div>'+
        rows.map(row=>'<div class="flex">'+pic(row)+'<div class="wide"><b>'+row.n+' × '+row.qty+'</b>'+perUse(row)+'</div><strong>'+cash(row.total)+'</strong></div>').join('')+'</section>':'';
      body='<section><div class="fields">'+select('destId','收货地点',addresses.map(d=>[d.id,d.n]))+
        (dest.locker?'<label>取件方式<br><b>驿站自提</b></label>':select('service','配送方式',[['door','送到门口'],['desk','门卫代收']]))+
        select('delay','预约发车',[[0,'尽快发车'],[60,'1 小时后'],[180,'3 小时后']])+'</div></section>'+
        (dest.locker?'':'<p>'+text(ctx.homes?.byId?.(dest.id)?.where||dest.n)+'</p>')+
        parcel(cold,'冷链',30)+parcel(normal,'常温',45)+
        '<p>免运费 · 按游戏时间送达，发货前可单独撤单。'+(cold.length?'冷链件送达后建议 4 小时内领取。':'')+'</p>';
    }else{
      let left=a.read,sum=0,last,next;
      for(const row of bill.lines){
        if(left>0)last=row;
        sum+=Math.min(left,row.qty)*row.price;
        if(left<row.qty){next=row;break}
        left-=row.qty;
      }
      body='<div class="flex"><b>已扫 '+a.read+' / '+qty+' 件</b><strong>累计 '+cash(sum)+'</strong></div><progress value="'+a.read+'" max="'+qty+'"></progress>'+
        (next?'<section class="scanwindow">'+pic(next)+'<h3>'+next.n+'　'+cash(next.price)+' / '+(next.pack>1?'组':BY_ID.get(next.id).unit)+'</h3></section>':
          '<section><h3>全部扫完 · 核对清单</h3>'+bill.lines.map(row=>'<p class="flex"><span>'+row.n+' × '+row.qty+'</span><b>'+cash(row.total)+'</b></p>').join('')+'</section>')+
        '<p role="status">'+(last?'上件 · '+last.n+'　'+cash(last.price):'逐件扫描，确认付款后再放入背包。')+'</p>';
    }
    const scanning=!a.delivery&&a.read<qty;
    view.innerHTML=header(s.name,a.delivery?'配送确认':'自助收银',b('edit','返回购物篮'))+
      '<div class="counter">'+body+'<p class="status" role="status">'+note+'</p><section class="flex"><div><b>合计 '+qty+' 件</b>　<strong>'+cash(presented)+'</strong></div>'+
      (scanning?b('read','扫下一件','primary'):b(a.delivery?'dispatch':'pay',a.delivery?'确认配送 · '+due:'确认自提 · '+due,'pay'))+'</section></div>';
    for(const input of view.querySelectorAll('[data-field]'))input.onchange=()=>{
      const k=input.dataset.field;a[k]=k==='delay'?Number(input.value):input.value;
      counter();view.querySelector('[data-field="'+k+'"]').focus();
    };
    if(scanning)view.querySelector('[data-do="read"]').focus();
    a.tick=null;refreshEta();
  }
  function refreshEta(){
    if(!register?.delivery||!view.open)return;
    const t=Math.floor(now());
    if(register.tick===t)return;
    register.tick=t;
    for(const el of view.querySelectorAll('[data-eta]')){
      const end=t+register.delay+Number(el.dataset.eta);
      el.textContent='预计 '+(Math.floor(end/1440)>Math.floor(t/1440)?'明天 ':'')+ctx.game.hhmm(end)+' 到达';
    }
  }
  function settle(delivery){
    if(!checkout||paid||!count(s)||api.active!==s)return;
    if(delivery&&(!register?.delivery||!life().addresses().some(d=>d.id===register.destId))){
      note='收货地址有变化，请重新确认';startCounter(true);return;
    }
    if(!delivery&&register&&(register.delivery||register.read!==count(s)))return;
    const draft=billFor(s);
    if(!draft||presented!==draft.total){note='门店价格已更新，请重新确认';register=null;render();return}
    const bill=draft.lines;
    const opts={delivery,storeId:s.id};
    if(delivery)Object.assign(opts,{destId:register.destId,service:register.service,delay:register.delay});
    const r=life()?.checkout(lines(s),s.name,opts);
    if(!r?.ok){note=r?.msg||'暂时无法结账';if(register)counter();else receipt();return}
    register=null;
    paid=bill;carts.get(s.id).clear();extras.get(s.id).clear();plans.delete(s.id);
    const amount=ctx.wallet?.infinite?0:r.total;
    view.innerHTML=header('结账成功',s.name)+
      '<div class="list"><div class="paper"><h3>'+s.name+'</h3><p>'+r.msg+'</p>'+
      bill.map(row=>'<p class="flex"><span>'+row.n+' × '+row.qty+' '+perUse(row)+'</span><b>'+cash(row.total)+'</b></p>').join('')+(draft.saved?'<small>本单门店优惠 '+cash(draft.saved)+'</small>':'')+
      '<hr><p class="flex">商品合计 '+cash(r.total)+' <strong>实付 '+cash(amount)+'</strong></p><div class="flex">'+b('close','继续逛')+b('leave','离店')+b(delivery?'parcel':'bag',delivery?'查看快递':'打开背包','primary')+'</div></div></div>';
  }
  view.addEventListener('click',e=>{
    const el=e.target.closest('[data-do]');if(!el)return;
    const id=el.dataset.id;note='';
    switch(el.dataset.do){
      case 'nav':{const a=find(id);close();ctx.quests?.navTo({x:a.x,z:a.z,n:a.name,d:a.sub,r:6});ctx.toast?.('已开始导航',a.name);break;}
      case 'visit':api.arrive(id);break;
      case 'leave':api.exit();break;
      case 'close':close();break;
      case 'push':api.setCart(!api.cart);close();ctx.toast?.(api.cart?'开始推车购物':'已改用购物篮','靠近货架按 F 选购');break;
      case 'taste':api.go('sample');break;
      case 'recipes':choosing=!choosing;weight=null;products();break;
      case 'reset':plans.delete(s.id);products();break;
      case 'recipe':{
        const recipe=recipes.find(r=>r.id===id);plans.set(s.id,recipe);
        choosing=false;filter='';weight=null;sector=task(s).next||sector;render();
        break;
      }
      case 'seek':{const o=BY_ID.get(id);api.go(o.dept);break;}
      case 'large':case 'cut':case 'cold':{
        const key={large:'large',cut:'cut',cold:'ice'}[el.dataset.do];
        extras.get(s.id).set(id,{...prefs(id),[key]:!prefs(id)[key]});
        if(carts.get(s.id).has(id))note='已更新购物篮里的同款商品规格';
        products();receipt();break;
      }
      case 'pick':sector=s.layout.find(a=>a.id===id);filter='';weight=null;render();break;
      case 'go':case 'checkout':api.go(id);break;
      case 'work':case 'bag':case 'parcel':close();life()?.open(el.dataset.do==='parcel'?'orders':el.dataset.do);break;
      case 'weigh':weight={o:BY_ID.get(id),q:1};products();view.querySelector('.view').scrollTop=0;break;
      case 'lighter':weight.q=Math.max(1,weight.q-1);products();break;
      case 'heavier':weight.q=Math.min(99,weight.q+1);products();break;
      case 'pack':change(weight.o.id,weight.q);weight=null;products();break;
      case 'add':change(id,1);break;
      case 'minus':change(id,-1);break;
      case 'clear':carts.get(s.id).clear();extras.get(s.id).clear();products();receipt();break;
      case 'pay':settle(false);break;
      case 'scanner':startCounter(false);break;
      case 'send':startCounter(true);break;
      case 'edit':register=null;render();break;
      case 'read':if(register&&!register.delivery&&register.read<count(s)){register.read++;counter()}break;
      case 'dispatch':settle(true);break;
      case 'model':import('./living_viewer.js?v=1012').then(m=>m.openViewer(ctx,id));break;
    }
  });
  window.addEventListener('keydown',e=>{
    if(!view.open||document.querySelector('#xm-goods-viewer[open]'))return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'||e.code==='KeyF'&&e.target.tagName!=='INPUT'){
      e.preventDefault();if(!e.repeat)close();
    }
  },true);
  return {show,choose,close,count,total,view,task,refreshEta};
}
