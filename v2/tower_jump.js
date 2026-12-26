import {skyMotion} from './sky_motion.js?v=1012';

// 仅第一人称镜头离开步道。角色、碰撞和存档仍在合法的地面上，速降完成才移到广场。
export function skyJump(ctx, f, S, world, theta, say) {
  const {camera}=ctx, cx=f.c[0], lip=S.z1;
  const mobile=document.createElement('div'), css=document.createElement('style');
  mobile.id='skyJump'; mobile.hidden=true;
  css.textContent=`
    .sky-jumping :is(#bar,#hudR,#where,#gst,#gstamp,#help,#xent,#qtrack,#qarrow,#cross,.xprompt,#toast){visibility:hidden!important}
    #skyJump:not([hidden]){display:grid;position:fixed;inset:0;place-items:center;z-index:112;color:#fff9e9;font:700 15px var(--ui-font,sans-serif);pointer-events:auto;touch-action:none;background:linear-gradient(#001e3736,transparent 25%,transparent 70%,#001e3747)}
    #skyJump [hidden]{display:none!important}
    #skyJump button{cursor:pointer;border:0;background:#ffe4be;color:#513018;font:inherit;border-radius:14px;min-height:44px;padding:9px 14px}
    #skyJump button:focus-visible,#skyJump button:hover{outline:3px solid #ffc24d;outline-offset:2px}
    #skyJump section{background:#fff9ee;color:#533421;max-width:min(90vw,398px);box-sizing:border-box;border:2px solid #ffd594;border-radius:24px;padding:20px;box-shadow:0 14px 42px #0525464a}
    #skyJump header{display:flex;align-items:center;justify-content:space-between;gap:12px}
    #skyJump h2{font:900 22px var(--ui-font,sans-serif);margin:0}#skyJump small{font-size:13px;font-weight:600}
    #skyJump [data-choice]{display:grid;text-align:left;gap:3px;width:100%;margin:11px 0 0;padding:13px 16px}
    #skyJump [data-choice="0"]{color:white;background:#d35019}
    #skyJump aside{display:flex;align-items:center;gap:14px;position:absolute;max-width:94vw;bottom:max(5%,env(safe-area-inset-bottom));padding:7px 7px 7px 16px;border:1px solid #fff2c477;border-radius:21px;background:#082b46e8;font-variant-numeric:tabular-nums}
    #skyJump output{color:#ffd490;min-width:58px;font-size:18px}
    @media(max-height:365px){#skyJump section{padding:10px}}
  `;
  mobile.innerHTML=`
    <section role="dialog" aria-label="选择跳台项目">
      <header><h2>58F · 云上海岸</h2><button type="button">返回</button></header>
      <small>装备已就绪 · 游戏体验 · 可随时返回天台</small>
      <button type="button" data-choice="0">F / 1　云端蹦极<small>第一人称下落、回弹，再返回跳台 · 17 秒</small></button>
      <button type="button" data-choice="1">2　海景速降<small>沿海面方向滑行，抵达一楼广场 · 9 秒</small></button>
    </section>
    <aside hidden><b></b><output></output><button type="button">返回天台</button></aside>`;
  document.head.appendChild(css);document.body.appendChild(mobile);
  const select=mobile.querySelector('section'),hud=mobile.querySelector('aside'),
    desc=hud.querySelector('b'),meter=hud.querySelector('output');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  let playing=null,drag=null;
  const actor=()=>ctx.__P;
  // 镜头偏转以屏幕横向拖动为准。
  function finish(ok=false) {
    if(!playing)return;
    const {saved,slide,land}=playing;
    if(ctx.cutscene===tick)ctx.cutscene=null;
    S.openGate?.(0);mobile.hidden=true;document.body.classList.remove('sky-jumping');
    playing=null;drag=null;
    camera.fov=saved;camera.updateProjectionMatrix();
    const [x,z]=slide&&ok?land:world(cx,lip-1.36);
    Object.assign(actor(),{x,z,y:slide&&ok?ctx.ground(x,z):f.y,
      yaw:slide&&ok?theta+Math.PI:theta+Math.PI-.82,pitch:0,air:false,jT:0,vy:0});
    if(ok)say(slide?'已到一楼广场':'已回到跳台',slide?'沿街步行可返回商场':'沿玻璃步道两侧回到电梯厅');
  }
  function tick(dt){
    const q=playing;if(!q)return;
    if(ctx.getMode()!=='walk'){finish();return;}
    if(q.started)q.t+=dt;
    const m=skyMotion(q.t,q.slide,q.height);
    if(m.done){finish(true);return;}
    const [x,z]=world(cx+m.side,lip+m.out);
    S.openGate?.(Math.min(q.t/.39,q.slide?1:(16.9-q.t)/.35));
    camera.position.set(x,f.y+1.62-m.down,z);
    const k=reduced ? .35 : 1;
    camera.rotation.set(m.pitch*k+q.pitch,theta+Math.PI+m.yaw*k+q.yaw,reduced?0:m.roll,'YXZ');
    const fov=72+m.extraFov*k;
    if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix();}
    if(q.started){
      const metres=Math.round(m.down)+' 米';
      if(desc.textContent!==m.phase)desc.textContent=m.phase;
      if(meter.value!==metres)meter.value=metres;
    }
  }
  tick.focusCamera=true;
  function start(slide){
    if(!playing||playing.started)return;
    playing.started=true;playing.slide=slide;
    select.hidden=true;hud.hidden=false;
    ctx.fieldAudio?.shot('click',.16);
  }
  function choose(){
    if(ctx.cutscene||playing)return;
    const land=world(cx,lip+34);
    ctx.sharedBike?.release();
    document.exitPointerLock?.();
    playing={saved:camera.fov,land,height:f.y-ctx.ground(...land),t:0,yaw:0,pitch:0,started:false,slide:false};
    select.hidden=false;hud.hidden=true;mobile.hidden=false;
    document.body.classList.add('sky-jumping');
    ctx.cutscene=tick;tick(0);
  }
  mobile.addEventListener('pointerdown',e=>{
    e.stopPropagation();
    if(!playing?.started || e.target.closest('button'))return;
    drag=[e.clientX,e.clientY,playing.yaw,playing.pitch];mobile.setPointerCapture(e.pointerId);
  });
  mobile.addEventListener('pointermove',e=>{
    if(!drag||!playing)return;
    playing.yaw=Math.min(1,Math.max(-1,drag[2]+.004*(e.clientX-drag[0])));
    playing.pitch=Math.min(.6,Math.max(-.27,drag[3]+.004*(e.clientY-drag[1])));
  });
  mobile.onlostpointercapture=()=>{drag=null;};
  mobile.onclick=e=>{
    e.stopPropagation();
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.choice!==undefined)start(b.dataset.choice==='1');
    else finish();
  };
  addEventListener('keydown',e=>{
    if(!playing||e.metaKey||e.ctrlKey||e.altKey||e.code==='Tab')return;
    if((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('button'))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Escape')finish();
    else if(e.code==='KeyF'||e.code==='Digit1'||e.code==='Digit2')start(e.code==='Digit2');
  },true);
  return {choose,get busy(){return !!playing},get running(){return !!playing?.started}};
}
