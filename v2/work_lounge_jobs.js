import {makePCs} from './pcdesk.js?v=1012';

// 场馆操作只在内部服务点发生。复用已有电竞小游戏、生活账本、饱腹和班次奖励。
const requests=[
 ['差旅发票需要核销','财务部'],['客户打款，核对到账金额','财务部'],['申请采购备用金','财务部'],
 ['新同事办理入职','人事部'],['实习岗位安排面试','人事部'],['申请调整年假记录','人事部'],
 ['电脑无法连接共享盘','技术部'],['会议室投影仪连不上网络','技术部'],['官网图片加载失败','技术部'],
 ['新产品海报准备投放','市场部'],['策划线下品牌展台','市场部'],['预约新媒体广告','市场部']
];
const spaces=[['鼓浪厅',6,'白板'],['鹭江厅',10,'投影'],['海湾厅',16,'视频'],['环岛厅',24,'视频']];
function shuffled(items){
 const a=items.slice();
 for(let n=a.length-1;n>0;n--){const j=Math.floor(Math.random()*(n+1));[a[j],a[n]]=[a[n],a[j]]}
 return a;
}
function quiz(isMeeting){
 if(!isMeeting)return shuffled(requests).slice(0,6).map(([prompt,answer])=>({
  prompt,options:shuffled(['财务部','人事部','技术部','市场部']),answer
 }));
 const list=[];
 for(let i=0;i<6;i++){
  const room=spaces[(i+1)%4],need=room[1]-Math.floor(Math.random()*4);
  const label=([name,n,item])=>name+'  ·  '+n+' 人  ·  '+item;
  const answer=spaces.find(r=>r[1]>=need&&r[2]===room[2]);
  list.push({prompt:need+' 人参会，需要'+room[2]+'。选符合条件的最小会议室。',options:shuffled(spaces.map(label)),answer:label(answer)});
 }
 return shuffled(list);
}
const css=`
#xm-work-desk{position:fixed;inset:0;margin:auto;box-sizing:border-box;width:min(92vw,510px);overflow:auto;max-height:92vh;max-width:none;background:#fffaf0;color:#203444;font:500 15px/1.6 "Microsoft YaHei",sans-serif;border:2px solid #fff;border-radius:26px;box-shadow:0 12px 60px #111a2d66;padding:0;}
#xm-work-desk::backdrop{background:rgba(5,15,29,.46);backdrop-filter:blur(4px)}
#xm-work-desk header{padding:17px 23px;background:linear-gradient(110deg,#155969,#2c9080);color:white;display:flex;justify-content:space-between;align-items:center}
#xm-work-desk header small{font-size:11px;font-weight:bold;letter-spacing:2px;opacity:.85}
#xm-work-desk header strong{display:block;font-size:20px}
#xm-work-desk button{cursor:pointer;border-radius:14px;background:#fff;border:1px solid #eadcc7;padding:12px 15px;font:inherit;color:#242d42;box-shadow:0 3px 0 #e8d4ba;transition:transform .16s;outline-offset:3px;touch-action:manipulation}
#xm-work-desk button:hover{transform:translateY(-2px);border-color:#f09540}
#xm-work-desk header button{color:#fff;background:#ffffff20;border-color:#ffffff55;border-radius:50%;box-shadow:none;padding:0;width:32px;height:32px;font-size:20px}
#xm-work-desk section{padding:22px;display:grid;gap:13px}
#xm-work-desk section b{font-size:18px;color:#1c3c4b}
#xm-work-desk p{margin:0;color:#58636a}
#xm-work-desk section button{display:block;text-align:left;font:700 15px/1.4 "Microsoft YaHei",sans-serif}
#xm-work-desk section button.primary{background:linear-gradient(90deg,#ff9a40,#ff7844);box-shadow:0 3px 0 #ca6930;color:white;border:0;text-align:center}
#xm-work-desk section em{font-style:normal;color:#1b766e;background:#e5f3e9;padding:9px 13px;border-radius:10px;font-weight:bold}
#xm-work-desk section i{display:inline-flex;justify-content:center;align-items:center;background:#1a8a82;color:white;width:25px;height:25px;border-radius:8px;margin-right:10px;font-style:normal}
#xm-work-desk.net header{background:linear-gradient(112deg,#193d33,#2b6655);border-bottom:3px solid #e8b36c}
#xm-work-desk.net header small{color:#ffda9e}
#xm-work-desk.net section i{background:#255749}
#xm-work-desk.net section button.primary{background:linear-gradient(95deg,#b05b36,#c56e3f);box-shadow:0 3px #894321}
#xm-work-desk.net section button.coffee{display:flex;gap:12px;align-items:center;padding:7px 12px}
#xm-work-desk .coffee small{color:#646d65;font-weight:500;display:block;padding-top:3px}
#xm-work-desk .coffee svg{width:55px;height:55px;flex:none}
#xm-work-desk .coffee strong{color:#ae532e;font-size:17px;margin-left:auto}
#xm-work-desk.play{width:min(92vw,880px,calc(153vh - 220px));background:#132823;border-color:#b0814a}
#xm-work-desk.play section{padding:11px;gap:9px}
#xm-work-desk canvas{display:block;width:100%;height:auto;border-radius:12px;outline:0}
#xm-work-desk.play footer{color:#f2dec5;font-size:13px;text-align:center}
#xm-work-desk.play.big{width:min(98vw,calc(173vh - 110px));max-height:99vh}
#xm-work-desk.big header{display:none}
`;
const food=[
 ['island_tea','冻柠茶',6,10,5,4,'鲜柠檬、红茶与碎冰','#b96522'],
 ['island_latte','海盐拿铁',12,18,9,5,'现磨咖啡、牛奶与海盐奶盖','#966745'],
 ['island_orange','鲜橙气泡水',9,12,6,6,'橙片、薄荷与气泡水','#ed963a'],
 ['island_croissant','黄油可颂',8,15,19,3,'外皮酥脆，内层松软','#e39949']
];
function preview(id,color){
 const pastry=id==='island_croissant',latte=id==='island_latte';
 return '<svg viewBox="0 0 70 70" aria-hidden="true"><circle cx="35" cy="35" r="34" fill="#f6edd9"/><ellipse cx="35" cy="54" rx="21" ry="4" fill="#d6c5a8"/>'+
 (pastry?
  '<path fill="#b46528" d="M9 49Q6 16 35 18T61 49L46 40Q35 32 24 40Z"/><path fill="#ea9c43" d="M8 41Q10 17 21 23L26 37L15 46ZM22 22Q35 13 48 22L42 38H28ZM49 23Q60 16 63 42L54 46L44 37Z"/><path d="M12 34L19 30M26 26Q35 22 44 26M51 30L57 34" fill="none" stroke="#fada83" stroke-width="4"/>':
  '<path d="M21 16H52L48 55H25Z" fill="#fffaf0" stroke="#b3b7a9" stroke-width="2"/><path d="M23 26H50L47 54H26Z" fill="'+color+'"/>'+
  (latte?'<path d="M24 32Q30 24 35 31T49 29L47 51H26Z" fill="#dfb487"/><path d="M20 15H53V20H20Z" fill="#554339"/>':
    '<path d="M38 34L45 8H54" stroke="#27594d" stroke-width="3" fill="none"/><circle cx="33" cy="37" r="10" fill="#ffdf72" stroke="#fff2c0" stroke-width="2"/><path d="M33 28V46M25 37H41M27 31L39 43M39 31L27 43" stroke="#fff5c1"/>'))+'</svg>';
}
export function deskPanel(ctx){
 const panel=document.createElement('dialog'),style=document.createElement('style');
 panel.id='xm-work-desk';style.textContent=css;document.head.appendChild(style);document.body.appendChild(panel);
 panel.innerHTML='<header><div><small></small><strong></strong></div><button aria-label="离开">×</button></header><section></section>';
 const q=sel=>panel.querySelector(sel),title=q('strong'),caption=q('small'),body=q('section');
 let arc,pc=null,footer,lastHelp,t=0,actions=[],openNow=false;
 const G=ctx.game,L=ctx.living,W=ctx.wallet;
 function close(){
  if(!openNow)return;
  openNow=false;
  if(pc){pc.stop();pc=null;}
  actions=[];panel.close();body.replaceChildren();
  ctx.clearLifeKeys?.();ctx.panelMode?.('workLounges',false);window.xmUI?.release?.('workLounges');
 }
 function section(txt,details='',hint=''){
  body.replaceChildren();actions=[];
  for(const [tag,val] of [['b',txt],['p',details],['em',hint]])if(val){
   const el=document.createElement(tag);el.textContent=val;body.appendChild(el);
  }
 }
 function button(text,fn,primary=false){
  const el=document.createElement('button');el.type='button';
  if(primary){el.className='primary';el.textContent=text}
  else{const i=document.createElement('i');i.textContent=String(actions.length+1);el.append(i,text)}
  el.onclick=()=>{if(openNow&&el.isConnected)fn()};
  actions.push(el);body.appendChild(el);
  return el;
 }
 function done(txt,details,hint){section(txt,details,hint);button('完成',close,true)}
 function startPC(n){
  if(!arc){
   arc=makePCs(1);
   arc.onScore=(id,sc,goal)=>ctx.emit('pcscore',{id,sc,goal});
  }
  if(!L.S.netCard&&!W.spend(6,'岛屿电竞网咖 · 上机费'))return done('余额不足','本次上机需 ¥6。');
  L.S.netCard=false;L.save();
  pc=arc.pcs[0];pc.start();
  pc.sel=[0,3,2,1][(n-1)%4]??0; // 默认选中这台机器屏保上展示的游戏。
  panel.classList.add('play');actions=[];lastHelp='';
  footer=document.createElement('footer');body.replaceChildren(pc.canvas,footer);tick(.016);
 }
 function tick(dt){
  if(!pc)return;
  t+=dt;pc.frame(Math.min(.055,dt),t);
  if(lastHelp!==pc.help){lastHelp=pc.help;footer.innerHTML=lastHelp}
 }
 function kiosk(kind,n=1){
  if(kind==='drink'){
   section('今日水吧','现做现吃，吃完结账。每款每天限购 3 份。');
   for(const [id,n,p,st,full,mood,desc,color] of food){
    const item=button(n,()=>{
     close();
     ctx.tablePlay.eat({id,kind:'food',where:'网咖水吧',n,st,full,mood,p,mins:2,daily:3,cd:0});
    });
    item.className='coffee';
    item.innerHTML='<i>'+actions.length+'</i>'+preview(id,color)+'<span>'+n+'<small>'+desc+'</small></span><strong>¥'+p+'</strong>';
   }
  }else if(kind==='front'){
   if(L.S.netCard)return done('已持有上机卡','到任意一台电脑的椅背后方使用。');
   section('单次上机卡  ·  ¥6','一张卡可开机一次。上机期间可自由切换四款游戏，退出即结算。','也可以直接到空闲机位付费上机');
   button('购买上机卡',()=>{
    if(!W.spend(6,'岛屿电竞网咖 · 上机卡'))return done('余额不足','上机卡售价 ¥6。');
    L.S.netCard=true;L.save();done('上机卡已领取','到后方任意一台电脑旁即可用卡。');
   },true);
  }else{
   section('选一款游戏放松一下','环岛路狂飙、鼓浪屿琴键、沙茶面快送、白鹭飞飞。','本次'+(L.S.netCard?'使用已购上机卡':'上机费 ¥6')+'  ·  离开电脑即结束本次上机');
   button(L.S.netCard?'刷卡上机':'支付 ¥6 并上机',()=>startPC(n),true);
  }
 }
 function office(kind){
  const meetings=kind==='meeting',job=meetings?'会议筹备':'文员',id=meetings?'haiMeeting':'haiDesk';
  if(kind==='concierge')return done('今日招聘','大厅直行，左侧办公区负责分派部门工单。右侧玻璃会议室负责安排会议。','每班 30 分钟  ·  每日两岗共 4 班  ·  最高 ¥38 / 班');
  const left=()=>4-(L.S.haiShift?.day===G.day()?L.S.haiShift.n:0);
  if(left()<=0)return done('今天的工作已完成','明天再来接班吧。');
  const cost=L.shift(10,false);
  if(G.S.st<cost)return done('体力不足','这班工作需要 '+cost+' 体力，先去吃点东西吧。');
  section(meetings?'安排六场会议':'分派六张工单',meetings?'依人数、设备要求预订最合适的会议室。':'把每份工单派给相应的部门。','30 分钟  ·  体力 −'+cost+'  ·  今日还可接 '+left()+' 班');
  const detail=document.createElement('p');detail.textContent='完成整班且有正确处理的工单，可得 ¥8 加每单 ¥5。中途离开不结算。';body.appendChild(detail);
  button('开始工作',()=>{
   const tasks=quiz(meetings);let n=0,score=0,feedback='';
   function step(){
    if(n===tasks.length){
     const pay=score?8+score*5:0;
     L.S.haiShift={day:G.day(),n:5-left()};
     G.S.st=Math.max(0,G.S.st-L.shift(10,true));
     if(pay)W.add(pay,'海岚商务中心 · '+job);
     G.advance(30);G.save();L.save();L.sync();
     ctx.emit('job_shift',{id,stars:score===6?3:score>=3?2:1,served:score,total:pay});
     return done('本班工资  ¥'+pay,'正确处理 '+score+' / 6 份  ·  已过 30 分钟',feedback);
    }
    const {prompt,answer,options}=tasks[n];
    section(prompt,'第 '+(n+1)+' / 6 份  ·  已正确处理 '+score+' 份',feedback);
    for(const opt of options)button(opt,()=>{
     if(opt===answer){score++;feedback='✓ 已处理'}else feedback='上一份应选 '+answer;
     n++;step();
    });
   }
   step();
  },true);
 }
 function open(o,hit){
  if(openNow||!L)return;
  openNow=true;panel.className=o.net?'net':'';
  title.textContent=hit.text;caption.textContent=o.net?'ISLAND  /  岛屿电竞网咖':'HAILAN  /  海岚商务中心';
  if(o.net)kiosk(hit.kind,hit.n);else office(hit.kind);
  document.exitPointerLock?.();ctx.clearLifeKeys?.();window.xmUI?.hold?.('workLounges');ctx.panelMode?.('workLounges',true);
  panel.showModal();
 }
 q('header button').onclick=close;
 panel.addEventListener('cancel',e=>{e.preventDefault();close()});
 panel.addEventListener('close',()=>{if(!panel.open)close()});
 function handle(e){
  if(!openNow)return;
  e.stopImmediatePropagation();
  const down=e.type==='keydown',key=e.code;
  if(!pc&&key==='Tab')return;
  e.preventDefault();
  if(down&&!e.repeat&&(key==='Escape'||pc&&key==='KeyF'))return close();
  if(pc){
   if(key==='KeyM'){if(down&&!e.repeat)panel.classList.toggle('big')}
   else pc.key(key,down);
  }else if(down&&!e.repeat){
   const m=/^(?:Digit|Numpad)([1-4])$/.exec(key);
   if(m)actions[+m[1]-1]?.click();
   if(key==='Enter'||key==='Space'){
    if(actions.length===1)actions[0].click();else if(actions.includes(document.activeElement))document.activeElement.click();
   }
  }
 }
 window.addEventListener('keydown',handle,true);window.addEventListener('keyup',handle,true);
 return {open,close,tick,panel,get pc(){return pc}};
}
