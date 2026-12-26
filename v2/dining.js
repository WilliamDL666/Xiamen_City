import {cartOrder,cartTable} from './cart_table.js?v=1012';
// 同一道菜保留商场的价格、体力、任务编号和冷却。最后一口才走原结算。
import {setTable} from './dining_table.js?v=1012';
export const diningOn=!new URLSearchParams(location.search).has('olddining');
export function dinnerType(menu,it,kind){
  const n=it.n;
  if(/寿司|刺身/.test(n))return 'sushi';
  if(/牛排/.test(n))return 'steak';
  if(/四果汤|花生汤/.test(n))return 'soup';
  if(it.dish==='drink'||/奶茶|茶后|莓莓|葡萄|牛乳|绿妍|咖啡|拿铁|美式|椰青|鲜奶|冷萃|冷泡|奶盖|菊普|饮料|可乐|酸梅汤|酸奶/.test(n)||it.dish==='coffee')return 'cup';
  if(/hotpot/.test(menu))return 'pot';
  if(menu==='bbq'&&it.dish==='meat')return 'grill';
  if(/蛋糕|布丁|小贝|冰淇淋|冰沙|烧仙草|曲奇|乳酪|可颂|酥|牛角包|蛋挞|凉糕|麦旋风/.test(n)||it.dish==='cake'||kind==='cake')return 'cake';
  if(/面|汤|糊|粥|饭|茶位/.test(n)||it.dish==='noodle')return 'soup';
  if(it.dish==='burger'||it.dish==='fries')return 'burger';
  return 'shared'
}
const steps=(type,name)=>{
  const option=(title,opts,key)=>({title,opts,key,anim:'option'});
  const action=(title,anim,to,extra={})=>({title,anim,to,...extra});
  const sauce=option('调一碟蘸料',['香辣蒜蓉','花生沙茶','葱油酱香'],'sauce');
  const share=action('夹到小碟','carry','right'),dip=action('蘸一下酱料','dip','dip'),bite=action('尝一口','bite','bite');
  switch(type){
    case 'pot':return [option('选锅底',['鸳鸯锅','菌菇清汤'],'base'),sauce,option('选下锅位置',['左锅','右锅'],'side'),action('夹菜下锅','carry','center'),action('涮熟捞出','carry','right',{wait:2.4}),dip,bite];
    case 'grill':return [sauce,action('夹上烤网','carry','center'),action('翻面','turn','center',{wait:1.82}),action('夹到碟里','carry','right',{wait:1.56}),dip,action('包上生菜','wrap','right'),bite];
    case 'steak':return [option('选一份酱汁',['番茄红酱','蘑菇汁','黑胡椒汁'],'sauce'),action('切下一块','cut','center'),share,dip,bite];
    case 'sushi':return [option('选小料',['辣味醋','芝麻酱','日式酱油'],'sauce'),action('夹起寿司','carry','right'),dip,bite];
    case 'cup':return [option('选口味',['原味','加奶','少糖'],'flavor'),action('沿杯口转一圈','stir','center'),action('捧杯品尝','sip','center')];
    case 'cake':return [option('挑果酱',['草莓','柑橘','蓝莓'],'flavor'),action('淋上果酱','pour','center'),action('切下一口','cut','center'),share,bite];
    case 'soup':return [option('选配料',/四果汤|花生汤/.test(name)?['蜜豆','花生碎','桂花']:['葱花','芫荽','蒜酥'],'flavor'),action('撒上配料','pour','center'),action('轻轻搅匀','stir','center'),action('舀起品尝','sip','center')];
    case 'burger':return [sauce,action('取餐','carry','right'),dip,bite];
    default:return [sauce,action('夹菜分盘','carry','right'),dip,bite]
  }
};
const css=`
:host{position:fixed;inset:0;z-index:2200;display:block;color:#44291e;font:700 15px/1.35 system-ui,"Microsoft YaHei",sans-serif;user-select:none;touch-action:none;--ink:#44291e;--rim:#dba066;--milk:#fff9e9}
*{box-sizing:border-box}button{font:inherit;cursor:pointer;color:inherit;outline-offset:4px;background:#fff5da;border:2px solid var(--ink);border-radius:15px;box-shadow:0 4px 0 #5d301ed9;padding:10px 16px;min-height:44px}button:active{transform:translateY(3px);box-shadow:0 1px var(--ink)}
[hidden]{display:none!important}
.panel{background:var(--milk);border:2px solid var(--ink);border-radius:19px;box-shadow:0 5px 0 #5d301ecd,0 9px 25px #38161430}
header{position:absolute;inset:max(16px,env(safe-area-inset-top)) 20px auto;display:flex;align-items:flex-start;justify-content:space-between;gap:9px}
.ticket{padding:10px 17px;display:grid;grid-template-columns:auto auto;column-gap:15px;align-items:center}
.ticket span{font-size:12px;color:#926143;grid-column:1/3}.ticket b{font-size:23px;line-height:1.4}.ticket strong{font-size:18px;color:#b6411d}
.tools{display:flex;gap:9px}.exit{width:44px;font-size:24px;line-height:1;padding:5px}.guest{display:flex;align-items:center;gap:8px;padding:3px 12px}.guest img{width:35px;height:35px;border-radius:50%;background:#fed598;object-fit:cover}
.chatter{position:absolute;right:20px;top:80px;padding:8px 13px;max-width:224px;font-size:14px}
footer{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);max-width:96%;display:flex;flex-direction:column;align-items:center;gap:10px}
.actions{display:flex;align-items:center;gap:16px;padding:12px 15px;max-width:98vw;justify-content:center}
.head{min-width:151px}.count{font-size:12px;color:#855139}.head b{display:block;font-size:20px}
.act{display:flex;gap:8px;align-items:center}
.act button{background:linear-gradient(#ffbd54,#ff853a);white-space:nowrap;padding:10px 15px}
.act button:first-child{background:linear-gradient(#ffe686,#ffba45)}
.act button[disabled]{background:#e2d8bb;opacity:.83;cursor:default}
.tracks{display:flex;gap:3px;margin:5px 0 1px}.tracks i{display:block;background:#e8d6b8;border-radius:3px;flex:1;height:5px}.tracks i.on{background:#1e9d79}.tracks i.now{background:#f88a37}
.heat{width:min(353px,87vw);padding:8px 14px;font-size:14px;text-align:center}
.rail{background:linear-gradient(90deg,#ffa74a 0% 56%,#1baa81 56% 91%,#e45933 91% 100%);position:relative;height:11px;border-radius:7px;margin:6px 1px 2px;border:1px solid #593223}
.rail i{position:absolute;top:-4px;border:2px solid var(--ink);background:white;width:8px;height:17px;border-radius:5px}
.hint{border-radius:20px;background:#291823da;color:#fff4db;font-size:13px;padding:5px 13px;text-align:center}
.summary{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;gap:14px;padding:25px 28px;text-align:center;width:min(355px,92vw)}.summary b{font-size:25px}.summary strong{color:#b44120;font-size:17px}.summary button{background:#ffb54d}
@media(max-width:740px),(max-height:520px){
:host{font-size:13px}header{inset:10px 10px auto}.ticket{padding:6px 10px;column-gap:7px}.ticket b{font-size:17px}.ticket strong{font-size:14px}.ticket span{font-size:11px}.guest{padding:4px 8px}.guest img{width:25px;height:25px}.tools{gap:5px}.chatter{top:62px;font-size:12px;right:10px;max-width:177px}
footer{bottom:12px;gap:6px}.actions{padding:6px 9px 9px;gap:8px}.head{min-width:101px}.head b{font-size:15px}.act button{padding:6px 10px}.hint{font-size:12px}
}
@media(max-width:535px){.actions{flex-direction:column;width:max-content;gap:6px}.head{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.tracks{flex:1;min-width:68px}.act{gap:5px}.guest img{display:none}.guest{max-width:86px}.act button{padding:6px 9px}.ticket b{font-size:16px}}
@media(max-height:500px){.hint{display:none}.heat{padding:4px 10px;width:240px}.chatter{display:none}.actions{padding:4px 10px 7px}.ticket{padding:3px 8px}.tracks{display:none}}
`;
export function dine(ctx,shop,menu,it,pay,{prepaid=false,cancel}={}){
  if(ctx.cutscene||!diningOn)return false;
  const cart=cartOrder(it),type=cart?'cart':dinnerType(menu,it,shop.kind);
  const recipe=cart?.steps||steps(type,it.n),table=cart?cartTable(ctx.THREE,cart):setTable(ctx.THREE,type,it.n);
  const host=document.createElement('section');host.id='xmDinner';
  host.setAttribute('aria-label','桌边用餐');host.setAttribute('role','dialog');
  const root=host.attachShadow({mode:'open'}),abort=new AbortController();
  const $=s=>root.querySelector(s);
  root.innerHTML='<style>'+css+'</style>'+ `
   <header><div class="ticket panel"><span></span><b></b><strong></strong></div>
   <div class="tools"><button class="guest"><img alt=""><span>邀请街坊</span></button><button class="exit" aria-label="离席">×</button></div></header>
   <div class="chatter panel" hidden></div>
   <footer>
    <div class="heat panel" hidden><span></span><div class="rail"><i></i></div></div>
    <div class="hint"></div>
    <div class="actions panel"><div class="head"><span class="count"></span><b></b><div class="tracks"></div></div><div class="act"></div></div>
   </footer><div class="summary panel" hidden><b></b><strong></strong><span></span><button>吃好了</button></div>`;
  const hide=document.createElement('style');
  hide.textContent='body > :not(#app):not(#xmDinner):not(style):not(script){visibility:hidden!important}#app> :not(canvas){visibility:hidden!important}#app canvas{filter:none!important}';
  document.body.append(host);document.head.append(hide);document.exitPointerLock?.();
  $('.ticket span').textContent=shop.name;$('.ticket b').textContent=it.n;
  $('.ticket strong').textContent=prepaid?'已付':cart?.coupon?'凭券免费':'¥'+it.p;
  if(cart){
    const skip=document.createElement('button');skip.className='cartSkip';skip.type='button';skip.textContent='直接享用';skip.title='跳过制作，立即结算';
    skip.onclick=()=>{if(!m.closed&&!m.done){m.move=null;m.index=recipe.length;finish();table.tick(m);}};
    $('.tools').prepend(skip);$('.guest').hidden=true;
  }
  const m={type,index:0,time:0,start:0,flash:-2,base:menu==='hotpot2'?1:0,sauce:0,side:0,heat:0,flavor:0,
    pos:['grill','pot'].includes(type)?'left':'center',done:false,next:recipe[0],move:null};
  const friends=ctx.streetPeople?.tablemates?.()||[];
  const guest=friends[0]||{name:'小屿',role:6};
  $('.guest img').src='../assets/ui/cc/cast/role'+(guest.role??6)+'.webp';
  $('.guest').onclick=()=>{
    m.guest=!m.guest;
    $('.guest span').textContent=m.guest?guest.name+' 同桌':'邀请街坊';
    $('.chatter').hidden=!m.guest;
    $('.chatter').textContent='刚好有空！这份'+it.n+'闻起来真香。';
  };
  function close(){
    if(m.closed)return;m.closed=true;
    if(ctx.cutscene===frame)ctx.cutscene=null;
    if(ctx.dining===m)delete ctx.dining;
    abort.abort();host.remove();hide.remove();table.dispose();
    if(!m.settled)cancel?.()
  }
  function finish(){
    if(m.done||m.closed)return;
    m.done=true;
    if(cart)$('.cartSkip').hidden=true;
    const result=pay();
    m.settled=!!result?.ok;
    $('footer').hidden=true;$('.summary').hidden=false;
    $('.summary b').textContent=!m.settled?'未结账':m.over?'火候略过':m.guest?'分享美味':'好味道！';
    $('.summary strong').textContent=m.settled?(prepaid?'已取餐':cart?.coupon?'已核销一张冰淇淋券':'消费 ¥'+it.p)+'　体力 +'+(result.gain||0):result?.msg||'余额不足';
    $('.summary span').textContent=m.settled?(m.guest?guest.name+' 和你分着吃完了这份':'享用了 ')+it.n:'这份餐点没有扣款。';
    $('.summary button').textContent=m.settled?'吃好了':'返回';
    $('.summary button').onclick=close;$('.guest').hidden=true;
    if(m.settled&&m.guest)ctx.streetPeople?.chat?.dined?.(guest,it.n);
  }
  function refresh(){
    m.next=recipe[m.index];m.start=m.time;m.heat=0;
    if(!m.next){finish();return}
    const s=m.next;
    $('.count').textContent='第 '+(m.index+1)+' / '+recipe.length+' 步';
    $('.tracks').innerHTML=recipe.map((_,i)=>'<i class="'+(i<m.index?'on':i===m.index?'now':'')+'"></i>').join('');
    $('.head b').textContent=s.title;
    $('.hint').textContent=cart?(m.index<3?'点金圈或按空格制作，最后一口结账':'点金圈或按空格品尝，剩 '+(6-m.index)+' 口'):s.opts?'点选口味或按数字键':s.wait?'指针进入绿色时操作，掌握最佳火候':s.anim==='carry'?'拖动金圈里的食物，或按空格夹取':'点金圈或按空格操作';
    $('.heat').hidden=!s.wait;
    const opts=s.key==='side'?(m.base?['左侧清汤','右侧清汤']:['红油锅','清汤锅']):s.opts;
    $('.act').replaceChildren();
    (opts||[s.title+'  ›']).forEach((v,i)=>{
      const b=document.createElement('button');b.textContent=v;b.type='button';b.disabled=!!s.wait;b.onclick=()=>act(i);$('.act').append(b)
    });
    if(m.guest&&m.index>0)$('.chatter').textContent=s.wait?'闻到香气了，等指针到绿区！':s.anim==='bite'||s.anim==='sip'?'一起尝尝吧，给我也留一口。':s.title+'，我给你递小碟。'
  }
  function act(k=0){
    if(m.move||m.done||m.closed)return;
    const s=m.next;
    if(pointer!=null)return;
    if(s.opts){
      if(!s.opts[k])return;
      m[s.key]=k;m.index++;refresh();return
    }
    if(k||s.wait&&m.heat<1)return;
    if(s.wait){m.cooked=true;if(m.time-m.start>s.wait*1.62)m.over=true}
    m.move=s;m.travel=0;m.drag=null;
    $('.act button').disabled=true;
  }
  function frame(dt){
    if(m.closed)return;
    dt=Math.max(0,Math.min(dt,.1));m.time+=dt;
    if(m.move){
      const a=m.move;
      m.travel=Math.min(1,m.travel+dt/(cart?(a.anim==='taste'?.59:.98):['stir','pour'].includes(a.anim)?1.1:.62));
      if(m.travel>=1){
        m.pos=a.to;
        if(a.anim==='turn')m.flipped=true;
        if(['wrap','stir','pour'].includes(a.anim))m.garnished=true;
        if(a.anim==='cut')m.cut=true;
        if(a.anim==='bite'||a.anim==='sip')m.eaten=true;
        m.launch=null;m.move=null;m.index++;m.flash=m.time;refresh()
      }
    }else if(m.next?.wait){
      const ratio=(m.time-m.start)/m.next.wait;
      m.heat=Math.min(1,ratio);
      $('.heat span').textContent=m.heat<1?(type==='pot'?'涮煮中':'炙烤中')+' · '+Math.floor(m.heat*100)+'%':ratio<=1.62?'正合适！'+m.next.title:'有点老了，快'+m.next.title;
      $('.rail i').style.left=Math.min(98,ratio*56)+'%';
      $('.act button').disabled=m.heat<1;
    }
    table.tick(m)
  }
  frame.focusCamera=true;
  frame.diningView=renderer=>table.render(renderer);
  $('.exit').onclick=close;
  const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:abort.signal,capture:true});
  on(window,'keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Tab')return;
    e.stopImmediatePropagation();e.preventDefault();if(e.repeat)return;
    if(e.code==='Escape')close();
    else if(e.code==='Space'||e.code==='Enter'){if(m.done)close();else if(root.activeElement?.matches('button')&&e.code==='Enter')root.activeElement.click();else act()}
    else if(/^[1-3]$/.test(e.key))act(+e.key-1)
  });
  let pointer;
  on(host,'pointerdown',e=>{
    if(pointer!=null||m.done||m.move||m.next?.opts||(m.next?.wait&&m.heat<1)||e.composedPath().some(n=>n.tagName==='BUTTON'))return;
    const {x,y}=m.target;
    if(Math.hypot(x-e.clientX,y-e.clientY)>Math.max(62,Math.min(innerWidth,innerHeight)*.18))return;
    pointer=e.pointerId;host.setPointerCapture(pointer)
  });
  on(host,'pointermove',e=>{
    if(pointer!==e.pointerId||m.next?.anim!=='carry')return;
    m.drag=table.drag(e.clientX,e.clientY)
  });
  on(host,'pointerup',e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;
    if(m.drag){
      const {x,y}=table.project(m.next.to,m),release=m.drag;m.drag=null;
      if(Math.hypot(e.clientX-x,e.clientY-y)>Math.max(70,Math.min(innerWidth,innerHeight)*.21))return;
      m.launch=release;
    }
    act()
  });
  on(host,'pointercancel',()=>{pointer=null;m.drag=null});
  m.close=close;ctx.dining=m;ctx.cutscene=frame;
  refresh();frame(0);return true
}
