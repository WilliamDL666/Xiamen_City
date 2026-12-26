import {menuPicture} from './product_cards.js?v=1012';
// 同一份账本负责装盒、打包、心情和奖励，半途退出不结算。
import {add,settle} from './living_core.js?v=1012';
const deskCSS=`
#hotel-craft{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(93vw,644px);max-width:none;max-height:94dvh;overflow:auto;border:2px solid #f2cf86;border-radius:24px;padding:0;background:#fff9ed;color:#302b28;font:500 15px/1.52 'Microsoft YaHei',sans-serif;box-shadow:0 26px 80px #16112075;user-select:none}
#hotel-craft::backdrop{background:#16142155;backdrop-filter:blur(2px)}
#hotel-craft header{display:flex;align-items:center;gap:12px;padding:16px 20px;background:linear-gradient(120deg,var(--house),#171f2a);color:#fff1ce}
#hotel-craft header small{display:block;color:#ffdc93;font-size:12px;letter-spacing:2px}
#hotel-craft header strong{font-size:21px}
#hotel-craft button{touch-action:none;cursor:pointer;border:1px solid #d9bb93;border-radius:14px;font:inherit;font-weight:700;color:#563420;background:#fffdf5;box-shadow:0 3px 0 #e9cdad;padding:10px}
#hotel-craft button:hover:not(:disabled){border-color:var(--house);filter:brightness(.96)}
#hotel-craft button:disabled{box-shadow:none;cursor:default;opacity:.78}
#hotel-craft button.main{background:var(--house);color:#fff4cf;border-color:#ffffff36}
#hotel-craft header button{padding:4px 13px;border-color:#fff5;background:#fff1;color:#fff9dd;margin-left:auto;box-shadow:none}
#hotel-craft article{padding:16px 22px 22px;display:grid;gap:13px}
#hotel-craft section{padding:13px;display:flex;align-items:center;gap:17px;background:linear-gradient(120deg,#fae8c9,#fffcf4);border:1px solid #efd8b3;border-radius:18px}
#hotel-craft h2{color:var(--house);font-size:21px;margin:0 0 6px}
#hotel-craft p{margin:0;color:#6a5747}
#hotel-craft section>img{width:25%;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 6px 4px #65371822)}
#hotel-craft .dots{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
#hotel-craft .stamp{padding:6px 0 8px;color:#7b5b35;text-align:center;font-size:12px;background:#f6eedc;border:1px dashed #ccb68d;border-radius:10px}
#hotel-craft .stamp img{width:90%;display:block;margin:auto;filter:grayscale(100%);opacity:.37}
#hotel-craft .stamp.done{background:#f9e9c8;border:1px solid #daa451}
#hotel-craft .stamp.done img{filter:none;opacity:1}
#hotel-craft .receipt{position:relative;border-style:dashed;background:linear-gradient(115deg,#fcf2d8,#fffbf2)}
#hotel-craft .receipt img{width:19%}
#hotel-craft .receipt strong{color:#926236;letter-spacing:2px}
#hotel-craft .row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
#hotel-craft .row button{min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;gap:3px}
#hotel-craft .row img{width:min(81px,13vh);object-fit:contain;aspect-ratio:1}
#hotel-craft .row i{position:absolute;left:5px;top:5px;width:20px;background:var(--house);color:#fff1cf;font-style:normal;font-size:13px;border-radius:8px}
#hotel-craft .note{text-align:center;color:var(--house);font-weight:bold}
#hotel-craft .miss{color:#ab482f}
#hotel-craft .label{display:flex;align-items:center;gap:7px;padding:9px 12px;border-radius:10px;background:#f6e5c6;color:#6e4f39}
#hotel-craft .label span{flex:1;text-align:center}
#hotel-craft .label b{color:var(--house);text-decoration:underline;text-underline-offset:5px}
#hotel-craft .label em{color:#3c8263;font-style:normal}
#hotel-craft canvas{display:block;width:100%;height:auto;border-radius:15px}
#hotel-craft .hold{min-height:52px}
#hotel-craft .cardback{background:repeating-linear-gradient(135deg,var(--house) 0 11px,#ffffff26 11px 12px),var(--house);color:#ffde97;font-size:27px;width:min(81px,13vh);aspect-ratio:1;display:grid;place-items:center;border-radius:15px;border:2px solid #dba859;box-sizing:border-box}
#hotel-craft button.right{background:#dbf0df;border-color:#689878}
#hotel-craft button.wrong{background:#f7cfbb;border-color:#b05131}
@media(prefers-reduced-motion:no-preference){
 #hotel-craft .cardback{animation:hotelWrap .28s ease-out}
 #hotel-craft .row .right img,#hotel-craft .row .wrong img{animation:hotelWrap .23s ease-in}
 @keyframes hotelWrap{from{transform:rotateY(-87deg)}to{transform:none}}
}
@media(max-width:540px){
 #hotel-craft{font-size:13px}
 #hotel-craft .row{gap:6px}
 #hotel-craft .row button{padding:8px 3px}
 #hotel-craft article{padding:12px}
 #hotel-craft .dots{gap:3px}
 #hotel-craft .stamp{font-size:10px}
}
`;
const white='#fff0d2',gold='#edb755';
const shapes={
 panji:'<path d="M19 75h61v11H19zM26 65h56v10H26z" fill="#996246"/><path fill="#fee4ab" d="M23 77h57v6H23zM30 67h51v6H30z"/><path d="M48 64V39h5v25zM28 45l9-25h26l9 25z" fill="#ffda80"/><path d="M28 44h44M41 62h19" stroke="#d28938" stroke-width="4"/>',
 sheraton:'<path d="M38 78L25 24M54 77L52 33M52 75L75 42" stroke="#beda8b" stroke-width="5"/><g fill="#fcafa0" stroke="#fbddd1" stroke-width="3"><circle cx="28" cy="39" r="13"/><circle cx="53" cy="24" r="13"/><circle cx="73" cy="40" r="13"/><circle cx="48" cy="49" r="11"/></g><path d="M29 56h42L63 83H37z" fill="#ffebba"/><path d="M30 60h40" stroke="#ce8e4c" stroke-width="4"/>',
 westin:'<path d="M12 56l3-7 24-11 1-23 7-4 8 22 25-11 8 2-1 6-25 19 13 23-8 4-20-17-17 9-4 12-4 2-1-15z" fill="#fff2d5"/><path d="M31 60l43-27" stroke="#d7a157" stroke-width="4"/>',
 lujianghotel:'<path d="M13 67H86L74 81H27Z" fill="#db904a"/><path d="M50 16v49M46 21L17 59H46Z" fill="#fff0cf" stroke="#fff0cf" stroke-width="3"/><path d="M55 25L82 60H55Z" fill="#f4b868"/>',
 kempinski:'<circle cx="62" cy="38" r="21" fill="#ffe593"/><path d="M10 67Q50 30 90 67M17 77H84" stroke="#eeb269" stroke-width="6" fill="none"/><path d="M32 74V57M49 74V50M67 74V55" stroke="#fae3a9" stroke-width="4"/>',
 conrad:'<path fill="#f9d997" d="M13 79q23-39 17-63 22 20 17 63zM53 79q18-30 15-55 17 15 18 55z"/><path stroke="#916839" stroke-width="3" d="M26 66l21-5m-15-7 15-4m-12-6 9-3m17 26 24-5m-19-6 16-4"/>'
};
function souvenir(id,color){
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" stroke="#cf994e" stroke-width="3" fill="'+color+'"/><circle cx="50" cy="50" r="43" fill="none" stroke="#f9ce7c"/>'+shapes[id]+'</svg>';
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
function shuffle(a){
 const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b;
}
const waiters=['青柠汁','桂花蜜','苏打水','鲜牛奶','乌龙茶汤','浓缩咖啡'];
const colorOf=(n,dark)=>/奶泡|奶盖/.test(n)?'#fff0d7':/牛奶|燕麦/.test(n)?'#eccfa7':/冰水|苏打|泉水/.test(n)?'#b2dfde':/青柠/.test(n)?'#a9c555':/桂花|榛果/.test(n)?'#e0a142':/白桃|红柚/.test(n)?'#ed977b':/咖啡/.test(n)?'#75422e':dark;

function record(ctx,id,house,bar,level,score){
 const L=ctx.living,S=L.S,g=ctx.game,book=S.hotelBook??={pages:{}};
 const key=bar?'mix':'pack',name=house[id][0]+(bar?' · 调饮':' · 装盒');
 const out=[];
 g.advance(bar?12:8);
 if(level>0){
  const entry={key:'play_result/hotel_'+key,name,level,cash:[0,12,19,28][level],points:score};
  const r=settle(S,entry,g.day(),'hotel_'+S.seq++);
  if(r?.paid){
   ctx.wallet.add(r.paid,'服务小费 · '+name);
   const m=Math.min(100-S.mood,level+2);S.mood+=m;out.push('小费 ¥'+r.paid,'心情 +'+m);
  }else out.push('本项今日小费已达上限');
  const page=book.pages[id]??={};
  if(!page.mix&&!page.pack)out.push('收集到 '+house[id][0]+' 印章');
  page[key]=Math.max(level,page[key]||0);
  if(!book.finished&&Object.keys(house).every(k=>book.pages[k])){
   book.finished=true;ctx.wallet.add(108,'城市礼遇 · 六家酒店集章');out.push('集齐六枚印章，奖励 ¥108');
  }
 }else out.push('本单未达标，未获得小费');
 L.sync();L.save();ctx.emit?.('hotel_service',{id,key,score,level});
 return out.join('　');
}
function pack(ctx,id,house,bar,pic){
 const L=ctx.living,[hotel,drink,gift]=house[id],n=bar?drink:gift,amount=bar?18:32;
 if(!ctx.wallet.spend(amount,hotel+' · '+n))return '余额不足，请先去体验手作赚小费。';
 L.sync();
 const item={id:'hotel_'+(bar?'cup_':'gift_')+id,n,pic,where:hotel,use:bar?'eat':'gift',desc:hotel+'限定 · 可在背包赠送给朋友'};
 if(bar)Object.assign(item,{kind:'food',st:18,full:11,mood:8});
 add(L.S,item.id,1,bar?.25:0,{dish:item});L.save();
 return '已支付 ¥'+amount+'，'+n+'已装进生活背包。'+(bar?'请在 6 小时内饮用，也可分享。':'可在背包里选择赠送，增加朋友好感。');
}

export function serviceDesk(ctx,id,house,mode){
 if(document.getElementById('hotel-craft')||!ctx.living)return;
 const bar=mode==='drink',[hotel,drink,gift,hue,tint,recipe,path]=house[id],keys=Object.keys(house);
 const icon=k=>souvenir(k,house[k][3]),picture=bar?(menuPicture('',drink)||'../assets/ui/'+path):icon(id);
 const panel=document.createElement('dialog'),controller=new AbortController();
 const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:controller.signal,capture:true});
 panel.id='hotel-craft';panel.style.setProperty('--house',hue);
 panel.innerHTML='<style>'+deskCSS+'</style><header><div><small>XIAMEN　/　'+hotel+'</small><strong>'+(bar?'调饮工坊':'城市礼物')+'</strong></div><button type="button">退出　Esc</button></header><article></article>';
 const main=panel.querySelector('article');
 panel.setAttribute?.('aria-label',hotel+(bar?'调饮工坊':'礼物装盒'));
 let round=null,keysMap=[],closing=false;
 function clear(){
  round?.stop?.();round=null;keysMap=[];main.replaceChildren();panel.scrollTop=0;
 }
 function close(){
  if(closing)return;
  closing=true;clear();controller.abort();
  if(panel.open)panel.close();panel.remove();ctx.clearLifeKeys?.();
  ctx.panelMode?.('hotelCraft',false);window.xmUI?.release?.('hotelCraft');
 }
 function el(tag,value='',cls='',host=main){
  const v=document.createElement(tag);if(value)v.textContent=value;
  if(cls==='note')v.setAttribute?.('aria-live','polite');
  if(cls)v.className=cls;host.appendChild(v);return v;
 }
 function img(src,label,host){
  const q=el('img','','',host);q.src=src;q.alt=label;return q;
 }
 function button(label,cb,cls='',host=main,shortcut=true){
  const b=el('button',label,cls,host);b.type='button';b.onclick=()=>{if(b.isConnected&&!b.disabled)cb()};
  if(shortcut)keysMap.push(b);return b;
 }
 function complete(level,score){
  clear();
  const s=record(ctx,id,house,bar,level,score);
  if(level)ctx.fieldAudio?.shot?.('bell',.19);
  const row=el('section','','receipt');
  img(picture,bar?drink:gift,row);
  const col=el('div','','',row);
  el('strong',hotel+'   /   '+(bar?drink:gift),'',col);
  el('h2',level?'完成委托　'+'★'.repeat(level):'这次还差一点','',col);
  el('p',(bar?'调饮得分 '+score+' / 100':'装对 '+score+' / 4 件')+'　·　用时 '+(bar?12:8)+' 分钟','',col);
  el('p',s,'label');button('再接一单',play,'main');button('查看集章册',home);
 }
 function home(){
  clear();
  const row=el('section');img(picture,bar?drink:gift,row);
  const col=el('div','','',row);el('h2',bar?drink:gift,'',col);
  el('p',bar?'按配方选对三种原料，并在金色区间停下。60 分起可获得小费。':'记住六件城市礼物的位置，按订单装盒。四件中装对三件即可获得小费。','',col);
  button((bar?'现场调饮　12 分钟':'礼物装盒　8 分钟')+'　·　最高小费 ¥28',play,'main');
  button(bar?'打包一杯带走　¥18':'购买限定礼物　¥32',()=>{
   clear();el('h2',bar?drink:gift);el('p',pack(ctx,id,house,bar,picture),'label');button('返回工坊',home,'main');button('结束',close);
  });
  const book=ctx.living.S.hotelBook,done=keys.filter(k=>book?.pages[k]);
  el('p','城市集章册　'+done.length+' / 6　·　'+(book?.finished?'六店奖励已领取':'每家成功一次，集齐奖励 ¥108'),'note');
  const list=el('div','','dots');
  for(const k of keys){
   const a=el('div','','stamp'+(done.includes(k)?' done':''),list);
   img(icon(k),house[k][2],a);el('span',house[k][0],'',a);
  }
  const stats=ctx.living.S.scores['play_result/hotel_'+(bar?'mix':'pack')];
  if(stats)el('p','今日完成 '+(stats.d===ctx.game.day()?stats.n:0)+' 单　·　最佳成绩 '+stats.best+(bar?' 分':' 件'),'note');
  el('p','每日每项前 3 个达标订单获全额小费，接下来 3 单为三折。此后仍可集章。');
 }
 function play(){
  clear();const ui={el,img,button,keys,house,icon,complete,recipe:recipe.split('|'),tint,hue,drink,id};
  round=bar?mix(ui):assemble(ui);
 }
 for(const type of ['keydown','keyup'])on(window,type,e=>{
  e.stopImmediatePropagation();
  if(e.code==='Tab'||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();if(e.repeat)return;
  const down=type==='keydown';
  if(e.code==='Escape'&&down)return close();
  if(e.code==='Space'&&round?.pump)return round.pump(down);
  if(!down)return;
  const n=/^(?:Digit|Numpad)([1-6])$/.exec(e.code)?.[1];
  if(n)keysMap[Number(n)-1]?.click();
  if((e.code==='Enter'||e.code==='Space')&&panel.contains(document.activeElement)&&document.activeElement.tagName==='BUTTON')document.activeElement.click();
 });
 on(window,'blur',()=>round?.abort?.());on(panel,'close',close);on(panel,'cancel',e=>{e.preventDefault();close()});
 on(panel.querySelector('header button'),'click',close);
 document.body.appendChild(panel);document.exitPointerLock?.();ctx.clearLifeKeys?.();
 window.xmUI?.hold?.('hotelCraft');ctx.panelMode?.('hotelCraft',true);
 try{home();panel.showModal();keysMap[0]?.focus?.({preventScroll:true})}catch(e){close();throw e}
 return {panel,close};
}

function mix({el,button,complete,recipe,tint,hue,drink}){
 const choices=shuffle([...recipe,...shuffle(waiters.filter(a=>!recipe.includes(a))).slice(0,3)]);
 const doses=recipe.map((n,j)=>[57,66,42][j]+Math.round(22*Math.random()));
 const steps=el('div','','label');
 const tags=recipe.map(a=>el('span',a,'',steps)),poured=[];
 const canvas=el('canvas');canvas.width=1080;canvas.height=378;
 const g=canvas.getContext('2d');g.scale(2,2);
 const note=el('p','','note'),row=el('div','','row');
 let stage=0,armed=false,pouring=false,amount=0,frame=0,start=0,total=0,penalty=0,finished=false;
 const controls=choices.map((name,i)=>{
  const btn=button('',()=>{
   if(armed||finished)return;
   if(name!==recipe[stage]){
    note.textContent='这一步需要'+recipe[stage]+'，已扣 5 分。';penalty+=5;btn.disabled=true;btn.classList.add('wrong');return;
   }
   armed=true;btn.classList.add('right');controls.forEach(b=>b.disabled=true);handle.disabled=false;
   note.textContent='按住下方按钮或空格，在金色区间松开。';
  },'',row);
  el('i',String(i+1),'',btn);
  const top=el('span','','',btn);top.style.cssText='display:block;height:13px;width:25px;border-radius:3px 3px 8px 8px;border:1px solid #9157336b;background:'+colorOf(name,tint);
  el('span',name,'',btn);return btn;
 });
 const handle=button('按住注入　/　空格',()=>{},'main hold',undefined,false);
 function render(){
  const target=doses[stage],mixColors=recipe.map(s=>colorOf(s,tint));
  const grad=(a,b,x,u)=>{const q=g.createLinearGradient(a,0,b,0);q.addColorStop(0,x);q.addColorStop(1,u);return q};
  const box=(x,y,w,h,color,r=0)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
  const type=(text,x,y,size,color=white,align='left')=>{
   g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.font='bold '+size+'px "Microsoft YaHei",sans-serif';g.fillText(text,x,y);
  };
  box(0,0,540,189,grad(0,540,hue,'#212327'));
  for(let i=0;i<17;i++)box(i*14,0,3,159,'#ffffff0b');
  box(0,156,540,33,grad(0,540,'#87624d','#c99261'));box(0,158,540,2,gold);
  // 环状托盘、玻璃杯、随配方升高的三层饮品
  const disk=(x,y,w,h,color)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,6.2832);g.fillStyle=color;g.fill()};
  disk(122,167,78,12,'#28161866');disk(118,161,76,11,gold);disk(118,159,74,10,'#f6dec0');
  const rim=()=>{
   g.beginPath();g.moveTo(56,44);g.lineTo(180,44);g.lineTo(168,153);g.quadraticCurveTo(118,169,68,153);g.closePath();
  };
  rim();g.fillStyle='#edf7f342';g.fill();g.save();g.clip();
  let surface=164;
  for(let j=0;j<=stage;j++){
   const h=111*(j===stage?amount:poured[j])/doses.reduce((a,b)=>a+b,0);
   if(h<=0)continue;
   const base=surface;surface-=h;
   box(54,surface,128,base-surface,mixColors[j]);disk(118,surface,62,6,mixColors[j]);disk(118,surface+1,55,5,'#fffbdb40');
  }
  box(66,44,7,119,'#fff6df47');box(161,44,4,119,'#fff6df42');g.restore();
  rim();g.strokeStyle='#fff2d8c0';g.lineWidth=2.4;g.stroke();disk(118,44,62,7,'#fff4dc20');g.stroke();
  for(let j=0;j<3;j++)box(150,65+j*29,13,1.5,white);
  if(pouring)box(113,14,10,Math.min(145,surface-11),mixColors[stage],4);
  box(90,0,55,12,grad(90,145,'#997a55','#ffe9a3'),3);box(103,8,29,14,grad(103,132,'#765a46','#ffe6a9'),3);
  type(drink,238,29,21);
  type((stage+1)+' / 3   ·   '+recipe[stage],238,65,16,gold);
  type('目标 '+target+' ml',238,101,16);
  type(Math.round(amount)+' ml',509,99,22,gold,'right');
  box(239,123,269,12,'#101c23',6);
  box(239+2.69*(target-9),119,2.69*18,20,gold,4);
  box(239,126,Math.max(0,2.69*amount),6,'#60d9ac',3);box(237+2.69*amount,116,4,26,white,2);
  type('调饮台   /   ISLAND BAR',239,173,11,'#442821');
 }
 function prompt(feedback=''){
  tags.forEach((tag,i)=>{tag.replaceChildren();el(i===stage?'b':i<stage?'em':'span',(i<stage?'✓ ':'')+recipe[i],'',tag)});
  note.textContent=feedback+'请选'+recipe[stage]+'，再按住注入。';
  controls.forEach(b=>{b.disabled=false;b.classList.remove('right','wrong')});
  handle.disabled=true;render();
 }
 function progress(){return Math.min(100,(performance.now()-start)/15)}
 function update(){
  amount=progress();render();
  if(amount>=100)pump(false);else frame=requestAnimationFrame(update);
 }
 function pump(down){
  if(!armed||finished||down===pouring)return;
  pouring=down;
  if(down){start=performance.now();update();return}
  cancelAnimationFrame(frame);amount=progress();armed=false;
  const error=Math.abs(amount-doses[stage]);
  poured.push(amount);
  total+=error<=9?100:error<=17?75:error<=28?44:10;
  if(++stage===3){
   finished=true;
   const score=Math.max(0,Math.round(total/3)-penalty);
   complete(score>=92?3:score>=77?2:score>=60?1:0,score);return;
  }
  amount=0;prompt(error<=9?'完美！  ':'偏差 '+Math.round(error)+' ml。');
 }
 handle.onpointerdown=e=>{if(e.button!==0||pouring)return;e.preventDefault();handle.setPointerCapture(e.pointerId);pump(true)};
 handle.onpointerup=()=>pump(false);
 function abort(){
  if(!pouring||finished)return;
  pouring=false;cancelAnimationFrame(frame);amount=0;render();
 }
 handle.onpointercancel=abort;
 prompt();
 return {pump,abort,stop(){finished=true;cancelAnimationFrame(frame)}};
}
function assemble({el,button,icon,img,keys,house,id,complete}){
 const board=shuffle(keys),order=shuffle([id,...shuffle(keys.filter(k=>k!==id)).slice(0,3)]);
 const labels=el('div','','label');
 const tags=order.map(k=>el('span',house[k][2],'',labels));
 const message=el('p','记住摆放位置，盖上盒盖后按清单顺序取货。','note');
 const row=el('div','','row');
 let ready=false,step=0,score=0,busy=false,task;
 function show(b,k){
  img(icon(k),house[k][2],b);el('span',house[k][2],'',b);
 }
 function conceal(b){
  b.replaceChildren();el('span','✦','cardback',b);el('span','待开盒','',b);
 }
 function orderText(){message.textContent='第 '+(step+1)+' 件，找到'+house[order[step]][2]+'。已装对 '+score+' 件。'}
 const controls=board.map((k,i)=>{
  const btn=button('',()=>{
   if(!ready||busy)return;
   busy=true;btn.replaceChildren();show(btn,k);
   const ok=k===order[step];
   if(ok){score++;btn.classList.add('right');btn.disabled=true;}else btn.classList.add('wrong');
   tags[step].textContent=(ok?'✓ ':'× ')+house[order[step]][2];
   tags[step].style.color=ok?'#32795e':'#af462b';
   message.textContent=ok?'装盒成功！':'这是'+house[k][2]+'，已放回原位。';
   task=setTimeout(()=>{
    if(!ok){btn.classList.remove('wrong');conceal(btn);el('i',i+1,'',btn)}
    if(++step===4){complete(score===4?3:score===3?2:0,score);return}
    busy=false;orderText();
   },560);
  },'',row);
  show(btn,k);el('i',i+1,'',btn);btn.disabled=true;return btn;
 });
 const start=button('记住了，盖上盒盖　·　空格',()=>{
  ready=true;start.disabled=true;start.textContent='点击礼盒或按 1 至 6 选择';
  controls.forEach((b,i)=>{b.disabled=false;conceal(b);el('i',i+1,'',b)});
  orderText();
 },'main',undefined,false);
 return {pump(down){if(down&&!ready)start.click()},stop(){clearTimeout(task)}};
}
