/* 厦门玩具城 · Three.js 步行动作。沿用游戏的奶油白、橙色与描边 HUD，
   简体中文，桌面优先，兼容触屏。静音、无振动。所有动作只影响本地角色的表现。 */
const groups = [
  ['社交', ['talk','聊天',5], ['wave','挥手',3], ['clap','鼓掌',4], ['shake','握手',3], ['bow','鞠躬',3]],
  ['表情', ['happy','开心',4], ['angry','生气',4], ['shy','害羞',4], ['surprise','惊讶',3]],
  ['休闲', ['phone','看手机',7], ['fold','抱胸',6], ['stretch','伸懒腰',4]],
  ['拍照', ['peace','比耶',5], ['selfie','自拍',6]],
  ['舞蹈', ['dance','跳舞',8], ['cheer','庆祝',5]],
  ['天气', ['umbrella','撑伞',9], ['wipe','擦汗',4]],
  ['逛街', ['eat','吃冰淇淋',6], ['drink','喝奶茶',6], ['bag','提购物袋',9]],
];
const motions = new Map(groups.flatMap(([, ...items]) => items.map(([id,label,duration]) => [id,{id,label,duration}])));
const faces = {
  happy:{eyes:'smile',brows:'arch',mouth:'grin',blush:true},
  angry:{eyes:'cat',brows:'sharp',mouth:'flat',blush:false},
  shy:{eyes:'sleepy',brows:'worried',mouth:'smile',blush:true},
  surprise:{eyes:'round',brows:'arch',mouth:'o'},
};
const {sin, cos, PI} = Math;
const ease = x => { x = Math.max(0,Math.min(1,x)); return x*x*(3-2*x); };

// 以肩膀高度为零点，目标为手掌中心。肘部朝下、略向外，按当前角色的骨长求解。
function makeReach(T) {
  const down = new T.Vector3(0,-1,0), v = new T.Vector3(), pole = new T.Vector3();
  const target = new T.Vector3(), q = new T.Quaternion(), inv = new T.Quaternion();
  return (arm,side,x,y,z,mix) => {
    const elbow = arm.children[0], hand = elbow.children[0];
    const a = -elbow.position.y, b = -hand.position.y + .056;
    v.set(x-arm.position.x,y,z);
    const d = T.MathUtils.clamp(v.length(),.07,a+b-.001);
    v.normalize();
    target.copy(v).multiplyScalar(d);
    const along = (a*a-b*b+d*d)/(2*d);
    pole.set(side*.56,-1,-.08);
    pole.addScaledVector(v,-pole.dot(v)).normalize();
    pole.multiplyScalar(Math.sqrt(Math.max(0,a*a-along*along))).addScaledVector(v,along);
    target.sub(pole).normalize();
    q.setFromUnitVectors(down,pole.normalize());
    inv.copy(q).invert();
    arm.quaternion.slerp(q,mix);
    elbow.quaternion.slerp(q.setFromUnitVectors(down,target.applyQuaternion(inv)),mix);
  };
}

function poseMove(U,id,t,mix,reach) {
  const sway = sin(t*4), beat = sin(t*7), sip = ease((.5-.5*cos(t*2.5))*1.6);
  const spine = U.head.parent, hips = spine.parent;
  function tilt(x,y,z) { U.head.rotation.set(x*mix,y*mix,z*mix); }
  function lean(x,y,z) { spine.rotation.set(x*mix,y*mix,z*mix); }
  function bend(amount) {
    const k = amount*mix;
    hips.position.y -= .63*(1-cos(k));
    for (const leg of U.legs) {
      leg.rotation.x = -k;
      leg.children[0].rotation.x = 2*k;
      leg.children[0].children[0].rotation.x = -k;
    }
  }
  for (let i=0;i<2;i++) {
    const side = i?1:-1;
    const hand = (x,y,z) => reach(U.arms[i],side,x*side,y,z,mix);
    switch (id) {
      case 'talk':
        hand(.26+.08*side*sway,-.17+.12*side*sway,.32+.06*side*sway);
        tilt(.08*beat,.16*sin(t*2),0); lean(.04,.14*sway,0); break;
      case 'clap': hand(.045+.17*Math.abs(beat),.025+.04*sway,.35); tilt(.06*sway,0,0); break;
      case 'shake':
        if (i) hand(.1,-.12+.062*beat,.46);
        lean(.12,-.14,0); tilt(.08+.06*beat,0,0); break;
      case 'bow': {
        const bow = ease(Math.min(t,3-t)*1.2);
        lean(.78*bow,0,0); tilt(.27*bow,0,0);
        hand(.08,-.37,.17); break;
      }
      case 'happy': hand(.36+.045*beat,.26+.08*beat,.16); tilt(-.1,0,.16*sway); break;
      case 'angry': hand(.19,-.24,.13); lean(.13,.035*sin(20*t),0); tilt(.18,.08*sway,0); break;
      case 'shy': hand(.104,.105+.013*sway,.237); tilt(.21,.12*sway,.11); lean(.09,0,.045*sway); break;
      case 'surprise': hand(.205,.15,.2); tilt(-.13,0,.09); lean(-.11,0,0); break;
      case 'phone': hand(.065,-.065+.015*side*beat,.285); tilt(.4,.045*sway,0); lean(.08,0,0); break;
      case 'fold': hand(-.143,-.116+side*.055,.17); tilt(-.06,.2*sin(t),0); break;
      case 'stretch': hand(.08,.44+.025*sway,.05); lean(-.12,0,.16*sin(t*2)); tilt(-.24,0,0); break;
      case 'peace': case 'selfie':
        if (i) hand(.27,.145,.16);
        else if (id==='selfie') hand(.226,.234,.42);
        tilt(-.07,id==='selfie'?-.34:0,.17+.033*sway); lean(0,.075,.07); break;
      case 'dance':
        hand(.46+.065*beat,.25*side*sway,.205+.08*side*beat);
        lean(.1,.38*sway,.22*beat); tilt(.11*beat,-.21*sway,.1*beat); break;
      case 'cheer': hand(.419,.274+.114*beat,.158); tilt(-.13,0,.1*sway); break;
      case 'umbrella': if (i) hand(.286,-.014,.2); tilt(-.07,.12*sin(t),0); break;
      case 'wipe': if (i) hand(.045+.13*sway,.32,.235); tilt(.102,.1*sway,-.08); break;
      case 'eat': case 'drink':
        if (i) hand(.16-.145*sip,-.16+.193*sip,.31-.069*sip);
        tilt(.16*sip,.15*(1-sip),0); break;
      case 'bag': if (i) hand(.389,-.4,.058*sway); lean(0,0,.045); break;
    }
  }
  if (id==='dance'||id==='cheer'||id==='happy') bend(.21+.176*beat);
}


// 道具随手腕移动。杯子、购物袋和伞分别抵消手腕的旋转，保持直立。
function propsFor(T,U,id) {
  const items = [];
  function mount(i,kind) {
    const arm = U.arms[i], elbow = arm.children[0], wrist = elbow.children[0];
    const g = new T.Group();
    g.name = '动作道具·'+kind;
    wrist.add(g);
    g.position.y = -.056;
    items.push({arm,elbow,wrist,g,kind});
    function add(geo,color,x,y,z) {
      const m = new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide}));
      m.position.set(x,y,z);
      g.add(m);
      return m;
    }
    const rod = (a,b,h,c,x,y,z) => add(new T.CylinderGeometry(a,b,h,16),c,x,y,z);
    const box = (a,b,h,c,x,y,z) => add(new T.BoxGeometry(a,b,h),c,x,y,z);
    const ball = (r,c,x,y,z) => add(new T.SphereGeometry(r,12,10),c,x,y,z);
    const dark='#323750', orange='#f78b49', white='#fff2dc';
    switch (kind) {
      case 'phone':
        box(.113,.197,.02,dark,i?-.065:0,.055,.031);
        box(.105,.183,.006,'#9ed7e6',i?-.065:0,.055,.019);
        ball(.014,'#7285a0',(i?-.065:0)+.031,.129,.041); break;
      case 'peace':
        for (const s of [-1,1]) {
          const finger = rod(.016,.021,.099,U.look.skin,s*.029,.083,0);
          finger.rotation.z = -s*.34;
          ball(.016,U.look.skin,s*.045,.129,0);
        }
        break;
      case 'umbrella':
        rod(.011,.011,1.05,dark,0,.413,0);
        rod(.028,.028,.179,orange,0,-.016,0);
        for (let j=0;j<10;j++) {
          const roof = add(new T.SphereGeometry(.79,4,7,j*PI/5,PI/5,0,1.33),j%2?white:orange,0,.568,0);
          roof.scale.y = .444;
        }
        ball(.035,orange,0,.935,0); break;
      case 'eat':
        rod(.049,.005,.155,'#d38e46',0,.036,0);
        ball(.062,'#ff9aa1',0,.134,0); ball(.043,white,0,.19,0); break;
      case 'drink':
        rod(.062,.046,.164,'#e6a064',0,.015,.027);
        rod(.069,.069,.021,white,0,.106,.027);
        rod(.009,.009,.14,dark,0,.163,.009).rotation.x=-.27;
        for (let j=0;j<6;j++) ball(.012,dark,.045*cos(j*PI/3),-.042,.027+.045*sin(j*PI/3));
        break;
      case 'bag':
        box(.17,.233,.29,orange,0,-.239,0);
        box(.172,.049,.293,white,0,-.244,0);
        for (const s of [-1,1]) {
          const handle = add(new T.TorusGeometry(.092,.011,6,18,PI),dark,s*.043,-.12,0);
          handle.rotation.y=PI/2; handle.scale.y=1.36;
        }
        break;
    }
  }
  if (['eat','drink','bag','umbrella','phone'].includes(id)) mount(1,id);
  if (id==='peace'||id==='selfie') mount(1,'peace');
  if (id==='selfie') mount(0,'phone');
  const rot = new T.Quaternion(), euler = new T.Euler();
  return {
    tick(t,w) {
      for (const {arm,elbow,wrist,g,kind} of items) {
        g.scale.setScalar(w);
        g.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).multiply(wrist.quaternion).invert();
        const z = kind==='umbrella'?.194:kind==='bag'?.055*sin(t*4):kind==='peace'?-.16:0;
        euler.set(id==='phone'?-.34:0,id==='selfie'&&kind==='phone'?-.39:0,z);
        g.quaternion.multiply(rot.setFromEuler(euler));
      }
    },
    dispose() {
      for (const {wrist,g} of items) {
        wrist.remove(g);
        for (const m of g.children) {m.geometry.dispose();m.material.dispose();}
      }
    },
  };
}

export function makeActorMoves(ctx,{available,body,expression,turn}) {
  const reach = makeReach(ctx.THREE);
  let current = null, prop = null, elapsed = 0;
  function stop() {
    if (!current) return;
    const reset = faces[current.id];
    current = null;
    prop?.dispose(); prop=null;
    if (reset) expression(null);
    menu.refresh();
  }
  function play(id) {
    const next = motions.get(id);
    if (!next || !available()) return false;
    if (!body()?.userData.pose) {ctx.toast?.('动作','当前角色模型不支持动作'); return false;}
    stop();
    current=next; elapsed=0;
    if (faces[id]) expression(faces[id]);
    turn();
    prop=propsFor(ctx.THREE,body().userData,id);
    menu.refresh();
    return true;
  }
  function tick(U,dt) {
    if (!current) return;
    elapsed += dt;
    const {id,duration} = current;
    if (elapsed>=duration) {stop();return;}
    const w = ease(Math.min(elapsed/.32,(duration-elapsed)/.28));
    if (id==='wave') U.pose('wave',elapsed);
    else poseMove(U,id,elapsed,w,reach);
    prop.tick(elapsed,w);
  }
  const menu = motionPanel(ctx,available,play,stop,()=>current);
  ctx.moves = {get open() {return menu.open();}, close:menu.close};
  (ctx.onFrame ??= []).push(()=>{
    if ((current || menu.open()) && !available()) {menu.close();stop();}
  });
  return {play,stop,tick,active:()=>current?.id,open:menu.show};
}

function motionPanel(ctx,available,play,stop,current) {
  const panel=document.createElement('dialog'), btn=document.createElement('button');
  const icon='<svg width="40" height="40" viewBox="0 0 40 40" fill="#ffab66" stroke="#393549" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="20" cy="21" r="15"/><path d="M11 18q2-5 5 0m8 0q2-5 5 0M13 24q7 11 14 0z" fill="#fff6df"/><path d="m31 2 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffe474"/></svg>';
  btn.type='button';
  btn.dataset.moves='1';
  btn.title='角色动作（I）';
  btn.setAttribute('aria-haspopup','dialog');
  btn.innerHTML=icon+'动作<kbd>I</kbd>';
  panel.id='xm-moves';
  panel.lang='zh-CN';
  panel.setAttribute('aria-labelledby','xm-moves-title');
  panel.innerHTML=`<style>
    #xm-moves{--ink:#423644;--accent:#ffb05e;--paper:#fff7e9;box-sizing:border-box;margin:auto;color:var(--ink);width:min(402px,calc(100vw - 26px));max-height:calc(100dvh - 34px);padding:16px;background:var(--paper);border:3px solid var(--ink);border-radius:24px;box-shadow:0 5px var(--ink),0 10px 20px #28181329;overscroll-behavior:contain;overflow-y:auto;font:700 15px/1.3 "Microsoft YaHei",sans-serif}
    #xm-moves::backdrop{background:#25203540}
    #xm-moves header,#xm-moves footer{display:flex;align-items:center;gap:8px;justify-content:space-between}
    #xm-moves header{border-bottom:2px dashed #efc798;padding-bottom:11px}
    #xm-moves h2{margin:0 auto 0 0;font-size:20px}
    #xm-moves button{font:inherit;color:inherit;cursor:pointer;touch-action:manipulation;min-height:41px;background:#fffdfa;border:2px solid #594837;border-radius:14px;box-shadow:0 3px #745941;padding:5px 8px;white-space:nowrap}
    #xm-moves button:hover,#xm-moves button[aria-pressed=true]{background:var(--accent)}
    #xm-moves button:focus-visible{outline:3px solid #c95919;outline-offset:2px}
    #xm-moves button:active{transform:translateY(3px);box-shadow:none}
    #xm-moves section{display:flex;align-items:baseline;gap:8px;margin:13px 0}
    #xm-moves section b{color:#83411b;background:#ffdeb3;padding:5px 6px;white-space:nowrap;border-radius:9px;text-align:center}
    #xm-moves section div{flex:1;display:flex;flex-wrap:wrap;gap:9px 7px}
    #xm-moves section button{flex:1}
    #xm-moves footer{font-size:13px;margin:15px 0 4px;color:#564d55;border-top:2px dashed #efc798;padding-top:12px}
    #xm-moves footer button{background:var(--accent)}
    #xm-moves header button{width:42px;font-size:20px}
    @media(min-width:990px){#xm-moves{margin-left:clamp(16px,5vw,96px)}}
    @media(max-width:410px){#xm-moves{font-size:14px;padding:10px}#xm-moves button{padding:4px 6px}}
    </style><header>${icon}<h2 id="xm-moves-title">角色动作</h2><button aria-label="关闭">×</button></header>
    ${groups.map(([title,...items])=>`<section><b>${title}</b><div>${items.map(([id,label])=>`<button data-act="${id}">${label}</button>`).join('')}</div></section>`).join('')}
    <footer><span>移动或按 Esc 停止动作</span><button data-stop>停止动作</button></footer>`;
  document.body.append(panel);
  function install(n=0) {
    const after=document.querySelector('#bar [data-view],#bar [data-m="bike"]');
    if (after) after.after(btn);
    else if (n<60) setTimeout(()=>install(n+1),500);
  }
  install();
  function refresh() {
    const action=current();
    btn.classList.toggle('on',!!action||panel.open);
    btn.title=action?'动作进行中 · '+action.label:'角色动作（I）';
    panel.querySelector('[data-stop]').hidden=!action;
    for (const el of panel.querySelectorAll('[data-act]')) el.setAttribute('aria-pressed',String(el.dataset.act===action?.id));
  }
  function close() {
    if (panel.open) {panel.close();btn.blur();refresh();}
  }
  function show() {
    if (panel.open) {close();return;}
    if (!available()) {ctx.toast?.('角色动作','请先切换到步行模式');return;}
    if (document.pointerLockElement) document.exitPointerLock();
    ctx.streetPeople?.chat.close();
    panel.showModal();refresh();
    (panel.querySelector('[aria-pressed=true]') || panel.querySelector('[data-act="talk"]')).focus();
  }
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (b) {
      close();
      if (b.dataset.act) play(b.dataset.act);
      else if (b.hasAttribute('data-stop')) stop();
    } else if (e.target===panel) {
      const r=panel.getBoundingClientRect();
      if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) close();
    }
  });
  panel.addEventListener('cancel',e=>{e.preventDefault();close();});
  btn.addEventListener('click',show);
  addEventListener('keydown',e=>{
    if (e.altKey||e.metaKey||e.ctrlKey||e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    if (panel.open) {
      e.stopImmediatePropagation();
      if (e.code==='Escape'||e.code==='KeyI') {e.preventDefault();if (!e.repeat) close();}
    } else if (!e.repeat&&(e.code==='KeyI'||(e.code==='Escape'&&current()))&&available()) {
      e.preventDefault();e.stopImmediatePropagation();
      if (e.code==='KeyI') show(); else stop();
    }
  },true);
  return {show,close,refresh,open:()=>panel.open};
}
