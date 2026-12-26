// 鼓浪屿号 · 中庭娱乐厅。沿用现有电脑浏览器、原生 DOM、深蓝航海色与厨房/街机音量开关。
import {CLUB_GAMES} from './cruise_games.js';
import {blip} from './pccommon.js';

const rules=`
#linerClub {position:fixed;inset:0;z-index:119;background:linear-gradient(125deg,#072135e6,#182637db);display:grid;place-items:center;user-select:none;touch-action:none;color:#fff7e9;font:600 15px "Microsoft YaHei",sans-serif;cursor:default}
#linerClub * {box-sizing:border-box}
#linerClub section {width:min(94vw,125vh,1120px);padding:16px 20px 14px;border:2px solid #cca571;border-radius:24px;background:#123446;box-shadow:0 12px 40px #0516258f}
#linerClub header,#linerClub footer {display:flex;align-items:center;gap:14px}
#linerClub header {justify-content:space-between;padding:0 0 12px}
#linerClub h2 {font:900 clamp(16px,2.7vh,25px) "Microsoft YaHei";margin:0;color:#fff4d3}
#linerClub b {color:#ffcf75;font-variant-numeric:tabular-nums}
#linerClub button {border:1.5px solid #587181;border-radius:11px;box-shadow:0 3px 0 #081f2c;background:#21475b;color:#fff5dd;padding:8px 13px;font:700 clamp(12px,1.75vh,16px) "Microsoft YaHei";cursor:pointer;white-space:nowrap}
#linerClub button:hover,#linerClub button:focus-visible {outline:2px solid #ffc164;outline-offset:1px}
#linerClub button:active {box-shadow:none;transform:translateY(3px)}
#linerClub button[aria-pressed=true],#linerClub .primary {color:#572b12;border-color:#ffe3aa;background:linear-gradient(#ffcf79,#ffad50);box-shadow:0 3px 0 #aa5b24}
#linerClub nav {display:grid;grid-template-columns:repeat(6,1fr);gap:8px;padding-bottom:14px}
#linerClub article {position:relative;isolation:isolate}
#linerClub canvas {display:block;width:100%;height:auto;border-radius:18px;cursor:crosshair;outline:none}
#linerClub output {position:absolute;left:50%;top:12%;transform:translateX(-50%);color:#132b38;background:#fff3d4;padding:7px 14px;border-radius:14px;pointer-events:none;box-shadow:0 3px 0 #102a3f45}
#linerClub footer {padding-top:11px;font-size:clamp(12px,1.78vh,16px);color:#d4e7ec}
#linerClub footer span {flex:1}
#linerClub aside {position:absolute;inset:0;display:grid;place-content:center;gap:14px;text-align:center;background:#082137bd;border-radius:18px}
#linerClub aside strong {font-size:25px}
#linerClub [hidden] {display:none}
@media(max-height:680px){#linerClub section{width:min(90vw,114vh);padding:10px}#linerClub button{padding:5px 7px}#linerClub nav{padding-bottom:8px}#linerClub header{padding-bottom:7px}}
`;

export function openClub({onClose,onResult}={}){
  if(document.pointerLockElement)document.exitPointerLock();
  const ac=new AbortController(),root=document.createElement('div');
  root.id='linerClub';root.setAttribute('role','dialog');root.setAttribute('aria-label','鼓浪屿号 · 海风娱乐厅');
  root.innerHTML='<style>'+rules+'</style><section><header><h2>鼓浪屿号　·　海风娱乐厅</h2><b></b><button class="exit">离开　Esc</button></header><nav>'+
    CLUB_GAMES.map((m,i)=>'<button data-game="'+i+'">'+(i+1)+'　'+m.title+'</button>').join('')+
    '</nav><article><canvas width="1350" height="750" tabindex="0"></canvas><output hidden></output><aside hidden><strong></strong><b></b><button class="primary">再来一局</button></aside></article><footer><span></span><b></b><button class="reset">重开　R</button></footer></section>';
  document.body.appendChild(root);
  const get=q=>root.querySelector(q),canvas=get('canvas'),g=canvas.getContext('2d');
  const end=get('aside'),msg=get('output'),score=get('header b'),status=get('footer b');
  const keys=[...root.querySelectorAll('[data-game]')];
  let current,game,api,best=0,noteUntil=0,raf,last=performance.now(),pointerId=null,pause=false;
  const listen=(el,event,fn,capture=false)=>el.addEventListener(event,fn,{signal:ac.signal,capture});
  const updateText=(node,t)=>{if(node.textContent!==String(t))node.textContent=t;};
  function reset(i){
    current=i;pause=false;
    const m=CLUB_GAMES[i],key='xm.ship.club.'+m.id;
    try{best=Number(localStorage.getItem(key))||0;}catch{best=0;}
    keys.forEach((k,j)=>k.setAttribute('aria-pressed',String(i===j)));
    get('footer span').textContent=m.tip;
    canvas.setAttribute('aria-label',m.title+'。'+m.tip);
    canvas.focus({preventScroll:true});
    msg.hidden=end.hidden=true;noteUntil=0;pointerId=null;
    api={time:0,score:0,pointer:{x:450,y:250},done:false,
      note(text){msg.textContent=text;msg.hidden=false;noteUntil=api.time+.68;},
      finish(text){
        if(api.done)return;
        api.done=true;msg.hidden=true;
        const record=api.score>best;best=Math.max(best,api.score);
        if(record)try{localStorage.setItem(key,String(best));}catch{}
        get('aside strong').textContent=text;
        get('aside b').textContent=(record?'新纪录　':'本局　')+api.score+' 分　·　最佳 '+best;
        end.hidden=false;blip(760,.25,'sine',.054);
        onResult?.({id:m.id,score:api.score,win:!/惜败|球已用完|杆数用完/.test(text)});
      }};
    game=m.make(api);
  }
  function close(){
    if(ac.signal.aborted)return;
    ac.abort();cancelAnimationFrame(raf);root.remove();onClose?.();
  }
  function frame(now){
    const elapsed=Math.min(.075,Math.max(0,now-last)/1000);last=now;
    if(!pause&&!api.done){
      let left=elapsed;
      while(left>0&&!api.done){
        const dt=Math.min(left,1/120);api.time+=dt;game.tick?.(dt);left-=dt;
      }
      if(api.time>noteUntil)msg.hidden=true;
      g.setTransform(1.5,0,0,1.5,0,0);g.clearRect(0,0,900,500);
      g.save();game.draw(g);g.restore();
      updateText(score,'本局 '+api.score+'　·　纪录 '+best);
      updateText(status,game.status());
    }
    if(!ac.signal.aborted)raf=requestAnimationFrame(frame);
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    return api.pointer={x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*500/r.height};
  }
  listen(canvas,'pointerdown',e=>{
    if(e.button!==0 || pointerId!==null || api.done)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);pointerId=e.pointerId;
    game.down?.(point(e));
  });
  listen(canvas,'pointermove',e=>{if(pointerId===null||pointerId===e.pointerId)point(e);});
  listen(canvas,'pointerup',e=>{
    if(e.pointerId===pointerId&&!api.done)game.up?.(point(e));
    pointerId=null;
  });
  listen(canvas,'pointercancel',()=>{game.cancel?.();pointerId=null;});
  listen(window,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return;
    if(['Space','Enter'].includes(e.code)&&e.target.tagName==='BUTTON')return;
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
    if(e.code==='Escape')close();
    else if(/^Digit[1-6]$/.test(e.code))reset(Number(e.code.slice(-1))-1);
    else if(e.code==='KeyR'||(api.done&&e.code==='Enter'))reset(current);
    else if(!api.done)game.key?.(e.code);
  },true);
  listen(window,'blur',()=>{game.cancel?.();pointerId=null;pause=true;});
  listen(window,'focus',()=>{last=performance.now();pause=false;});
  keys.forEach((k,i)=>listen(k,'click',()=>reset(i)));
  listen(get('.reset'),'click',()=>reset(current));
  listen(get('.primary'),'click',()=>reset(current));
  listen(get('.exit'),'click',close);
  reset(0);raf=requestAnimationFrame(frame);
  return {close};
}
