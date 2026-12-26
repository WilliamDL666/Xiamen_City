// 乘坐界面与三维画面分层，游戏内相册只采样画面。
const style=`
body.fairSession :is(#bar,#where,#hudR,#help,#cross,#qarrow,#waveHUD,#guide,.xprompt,#toast,#speed,#credit,#qdone,#gday,#gstamp,#stCard,#stFade){display:none!important}
.fair-seat{position:fixed;inset:0;z-index:302;pointer-events:auto;touch-action:none;user-select:none;cursor:grab;
  color:#fff8e6;font:700 15px/1.4 system-ui,sans-serif;letter-spacing:.01em;--ed:#ffe4a764;--ink:#172447e8}
.fair-seat:active{cursor:grabbing}
.fair-seat[hidden],.fair-seat [hidden]{display:none!important}
.fair-seat header,.fair-seat nav,.fair-seat aside,.fair-seat .quit{position:absolute;background:var(--ink);border:1px solid var(--ed);
  box-shadow:inset 0 1px 1px #ffffff33,0 4px 12px #16234445;border-radius:23px;box-sizing:border-box;padding:6px;display:flex;align-items:center;gap:5px}
.fair-seat header{left:17px;top:16px;padding:7px 20px 7px 10px;gap:11px;border-radius:18px}
.fair-seat header b{display:block;font-size:17px;font-weight:800}
.fair-seat small{display:block;font-size:12px;letter-spacing:.04em;color:#ffdd9c;font-variant-numeric:tabular-nums}
.fair-seat header svg{width:39px;height:39px}
.fair-seat button{font:inherit;display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 15px;
  border:1px solid transparent;border-radius:17px;background:#ffffff11;color:inherit;cursor:pointer;touch-action:none;transition:background .12s}
.fair-seat button:focus-visible,.fair-seat button:hover{background:#ffffff33;outline:1px solid #ffe0ab}
.fair-seat button:active{transform:translateY(1px)}
.fair-seat .quit{right:17px;top:17px;padding:10px 16px}
.fair-seat button:disabled{opacity:.52;cursor:default}
.fair-seat kbd{font:800 12px/1.5 system-ui;min-width:20px;text-align:center;background:#fff7e6;color:#273564;padding:1px 2px;box-shadow:0 2px #b69376;border-radius:6px}
.fair-seat [data-k=Space]{background:linear-gradient(170deg,#ffc062,#ef6847);box-shadow:inset 0 -3px #d03e2f6b;border-color:#ffb874;color:#fff}
.fair-seat [data-k=KeyV]{background:#236b89;border-color:#51d0d6}
.fair-seat aside{right:18px;top:50%;flex-direction:column;transform:translateY(-50%);border-radius:21px}
.fair-seat aside button{flex-direction:column;padding:10px 9px;font-size:13px}
.fair-seat nav{bottom:18px;left:50%;transform:translateX(-50%);width:max-content;max-width:96vw;flex-wrap:wrap;justify-content:center}
.fair-seat output{position:absolute;left:50%;transform:translateX(-50%);top:18px;padding:8px 17px;border-radius:28px;
  color:#713619;background:#fff1cb;border:1px solid #ffbf6f;box-shadow:0 2px 12px #3c142625;max-width:52vw;text-align:center}
.fair-seat .help{position:absolute;left:50%;transform:translateX(-50%);bottom:88px;text-shadow:0 2px 5px #1a2742,0 0 3px #1a2742;
  color:white;white-space:nowrap;pointer-events:none;font-size:14px}
.fair-seat i{position:absolute;inset:0;background:#ffeace;opacity:0;pointer-events:none}
.fair-seat i.flash{animation:fair-snap .36s ease-out both}
@keyframes fair-snap{from{opacity:.62}to{opacity:0}}
@media(max-width:760px),(max-height:500px){
 .fair-seat header{left:7px;top:7px;padding:6px 10px}.fair-seat header b{font-size:14px}.fair-seat header svg{width:29px;height:29px}
 .fair-seat{font-size:13px}.fair-seat .quit{right:7px;top:7px}.fair-seat button{padding:9px 10px;min-height:39px}
 .fair-seat aside{right:5px;padding:3px}.fair-seat aside button{padding:8px}.fair-seat kbd{display:none}
 .fair-seat .help{display:none}.fair-seat output{top:70px;font-size:12px}.fair-seat nav{bottom:8px;padding:4px;gap:4px}
}
@media(pointer:coarse){.fair-seat kbd{display:none}}
`;
const stamp=`<svg viewBox="0 0 48 48" aria-hidden="true">
<circle fill="#2d4076" stroke="#ffdc8b" stroke-width="1.7" cx="24" cy="24" r="22"/>
<path fill="#ffde8e" d="m10 11 1.4 3.1 3 1.2-3 1.2-1.4 3.1-1.3-3.1-3-1.2 3-1.2zM38 25l1.1 2.7 2.9.9-2.9 1.1L38 32l-1-2.3-2.8-1.1 2.8-.9z"/>
<path fill="#ffd781" d="M20 29 24 36l4-7h2l-5 9h-2l-5-9z"/><path d="M20 35h8l-1 5h-6z" fill="#ffb353"/>
<path fill="#ff8461" d="M24 6Q11 7 13 19q1 5 7 12h8q6-7 7-12Q37 7 24 6"/>
<path fill="#fff3d1" d="M24 6q-10 7-2 25h4Q34 13 24 6"/><path fill="none" stroke="#ffce6e" stroke-width="2" d="M14 21q5 4 10 0 6 4 10 0"/>
</svg>`;

export function fairHUD(press,hold,turn,zoom){
  const css=document.createElement('style');
  css.textContent=style;document.head.append(css);
  const ui=document.createElement('section');
  ui.className='fair-seat';ui.hidden=true;ui.setAttribute('aria-label','游园乘坐');
  const btn=(code,key,title,cl='')=>'<button type="button" class="'+cl+'" data-k="'+code+'"><kbd>'+key+'</kbd><span>'+title+'</span></button>';
  ui.innerHTML='<header>'+stamp+'<div><b></b><small></small></div></header>'+btn('KeyF','F','下车','quit')+
    '<aside>'+btn('KeyW','W','升高')+btn('KeyS','S','降低')+'</aside>'+
    '<div class="help"></div><nav>'+btn('KeyV','V','第一人称')+btn('KeyR','R','全景')+
    btn('Space','空格','点亮烟花')+btn('KeyC','C','拍照')+'</nav><output hidden></output><i></i>';
  document.body.append(ui);
  const q=s=>ui.querySelector(s),text=(s,v)=>{let node=q(s);if(node.textContent!==v)node.textContent=v};
  let note=0,drag=null;
  function say(v){text('output',v);q('output').hidden=false;note=2.35}
  function update(s,dt){
    const balloon=s.type==='balloon',horse=s.type==='horse',coach=s.type==='coach';
    text('header b',s.title);
    const altitude=Math.round(s.altitude||0);
    const mode=s.first?'第一人称':s.wide?'环绕远景':'第三人称';
    text('small',mode+'  ·  '+(s.landing?'正在返程':balloon?'离地 '+altitude+' 米':horse?'第 '+(Math.floor(s.age*.355/(2*Math.PI))+1)+' 圈':coach?'巡游 '+Math.floor(s.vehicle.travel)+' 米':s.area));
    text('.quit span',balloon?(s.landing?'立即落地':'返航'):coach?'回花园':horse?'下木马':s.type==='bench'?'起身':'结束');
    text('[data-k=KeyV] span',s.first?'第三人称':'第一人称');
    text('[data-k=KeyR] span',s.wide||s.first?'回正':'全景');
    text('[data-k=Space] span',s.spark>0?'绽放中':s.night?'放烟花':'夜场烟花');
    q('[data-k=Space]').disabled=s.spark>0;
    q('aside').hidden= !balloon||s.landing;
    q('.help').hidden=s.age>6;
    if((note-=dt)<=0)q('output').hidden=true
  }
  let holdId=null;
  ui.addEventListener('click',e=>{
    const k=e.target.closest('[data-k]')?.dataset.k;
    if(!k)return;
    e.stopPropagation();if(k!=='KeyW'&&k!=='KeyS')press(k)
  });
  ui.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();zoom(e.deltaY)},{passive:false});
  ui.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-k]'),id=e.pointerId;
    if(b){
      const k=b.dataset.k;
      if(k==='KeyW'||k==='KeyS'){holdId={id,k};b.setPointerCapture(id);hold(k,true)}
      return
    }
    if(drag)return;
    ui.setPointerCapture(id);drag={id,x:e.clientX,y:e.clientY}
  });
  ui.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    turn(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY
  });
  const release=e=>{
    if(drag?.id===e.pointerId)drag=null;
    if(holdId?.id===e.pointerId){hold(holdId.k,false);holdId=null}
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(name,release);
  return {update,say,open(s){
    ui.hidden=false;document.body.classList.add('fairSession');
    text('.help','拖动环顾  ·  滚轮调远近  ·  C 存入相册'+(s.type==='balloon'?'  ·  W / S 调高度':''));
    note=0;update(s,0)
  },close(){drag=holdId=null;ui.hidden=true;document.body.classList.remove('fairSession')},
  flash(){const f=q('i');f.classList.remove('flash');void f.offsetWidth;f.classList.add('flash')}}
}
