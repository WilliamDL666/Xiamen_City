import {shores} from './tide_plan.js?v=1012';
const {sin,cos,hypot,atan2,max}=Math;
const dist=(p,q)=>hypot(p.x-q.x,p.z-q.z);

// 水中攀爬点和甲板落脚点分别位于护栏两侧。岸上落点须在实际步行面内。
export function swimDocks(ctx,floorAt,blocked){
  const T=ctx.THREE, docks=[], root=new T.Group();
  root.name='近海登岸梯';root.userData.noFarCull=true;ctx.scene.add(root);
  const metal=new T.MeshStandardMaterial({color:'#e6e8dd',metalness:.41,roughness:.31});
  const grip=new T.MeshStandardMaterial({color:'#ff8b29'});
  const model=new T.Group();
  for(const s of [-1,1]){
    const rail=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(s*.36,0,-.32),new T.Vector3(s*.36,.65,-.3),
      new T.Vector3(s*.36,.65,.3),new T.Vector3(s*.36,0,.36),new T.Vector3(s*.36,-2.13,.36)
    ]),18,.049,9,false),metal);
    model.add(rail);
  }
  for(let i=0;i<7;i++){
    const rung=new T.Mesh(new T.BoxGeometry(.76,.068,.15),i===0?grip:metal);
    rung.position.set(0,-.18-i*.307,.36);model.add(rung);
  }
  const point=(x,z,nx,nz,r)=>({x:x+nx*r,z:z+nz*r});
  function attach(name,x,z,nx,nz){
    const land=point(x,z,nx,nz,-.92),water=point(x,z,nx,nz,.63);
    const y=floorAt(land.x,land.z,1.66);
    if(y<.5||y>1.42||blocked(land.x,land.z,y)||ctx.ground(water.x,water.z)>-.48)return;
    const ladder=model.clone();
    ladder.position.set(x,y,z);ladder.rotation.y=atan2(nx,nz);root.add(ladder);
    docks.push({name,land:{...land,y,yaw:atan2(-nx,-nz)},...water,ladder});
  }
  let island=false,marina=false;
  const yacht={name:'游艇',boat:true,ladder:model.clone()};
  root.add(yacht.ladder);
  function setup(){
    if(ctx.islandBeach&&!island){
      island=true;
      const a=.802,c=cos(a),s=sin(a);
      for(const dir of [-1,1]){
        const n=20+dir*1.58,t=dir<0?132.1:127.1;
        attach('椰风寨栈桥',7460+n*c+t*s,-832-n*s+t*c,dir*c,-dir*s);
      }
    }
    const sw=ctx.places?.seaworld;
    if(sw?.marina&&sw.frame&&!marina){
      marina=true;
      const {s:[sx,sz],t:[tx,tz]}=sw.frame,p=sw.marina.pier;
      // 泊位间的主栈桥尽头，以及外侧两组指形浮桥的末端，避开泊船。
      attach('海上世界栈桥',p.x-tx*48,p.z-tz*48,-tx,-tz);
      for(const dir of [-1,1])for(const row of [1,3]){
        const t=14+row*9.5;
        attach('海上世界浮桥',p.x-tx*t+sx*dir*14,p.z-tz*t+sz*dir*14,sx*dir,sz*dir);
      }
    }
    const hull=ctx.lagoonHull;
    if(hull){
      const a=hull.rotation.y,c=cos(a),s=sin(a);
      const x=hull.position.x-2.19*c-7.45*s,z=hull.position.z+2.19*s-7.45*c;
      yacht.ladder.position.set(x,1.05,z);yacht.ladder.rotation.y=a-Math.PI/2;
      yacht.x=x-c*.68;yacht.z=z+s*.68;
    }
    yacht.ladder.visible=!!hull;
  }
  function nearest(p){
    setup();
    let best=null,meters=Infinity;
    for(const d of docks){
      const r=dist(d,p);
      d.ladder.visible=r<73;
      if(r<meters){best=d;meters=r}
    }
    if(yacht.ladder.visible){
      const r=dist(yacht,p);
      yacht.ladder.visible=r<76;
      if(r<meters&&!ctx.lagoonTrip?.active?.()){best=yacht;meters=r}
    }
    return {best,meters};
  }
  function beach(p){
    for(const [,x,z]of shores)if((x-p.x)**2+(z-p.z)**2<83**2)return true;
    return false;
  }
  return {nearest,beach,docks};
}

// 触屏用同一套方向、体力和潜水输入。手指抬起、取消或失焦都释放自己的按键。
export function coastPad(keys){
  const host=document.createElement('div');
  host.id='coastPad';host.hidden=true;
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML=`<style>
    :host{position:fixed;inset:0;z-index:870;pointer-events:none;color:#fff5de;font:bold 14px "Microsoft YaHei";user-select:none}
    :host([hidden]),[hidden]{display:none!important}
    .pad,.actions{position:absolute;bottom:clamp(106px,17%,140px);display:grid;pointer-events:auto;touch-action:none}
    .pad{width:108px;height:108px;left:max(5%,68px);border:2px solid #e5f9feb5;background:#182c436b;border-radius:50%;place-items:center}
    .pad i{width:39px;height:39px;background:#ffe7af;border:2px solid #19314b;border-radius:50%;pointer-events:none;box-shadow:0 3px 0 #1c2647}
    .actions{right:4%;gap:8px;grid-template-columns:repeat(2,1fr)}
    button{color:#1b3147;font:inherit;padding:12px 13px;background:#ffefdb;border:2px solid #152848;box-shadow:0 2px #152848;border-radius:16px;touch-action:none}
    button:nth-child(2){background:#ffc367}button:active{transform:translateY(2px)}
    @media(max-width:440px){.pad{left:8%;width:90px;height:90px}.pad,.actions{bottom:155px}}
    @media(max-height:460px){.pad,.actions{bottom:100px}.pad{width:91px;height:91px}button{padding:9px 12px}}
  </style><div class="pad"><i></i></div><div class="actions"><button data-k="ShiftLeft">加速</button><button data-k="Space">上浮</button><button data-k="KeyX">下潜</button><button data-k="KeyR">返岸</button></div>`;
  const pad=shadow.querySelector('.pad'),actions=shadow.querySelector('.actions');
  const surf=shadow.querySelector('[data-k=Space]');
  const own=new Set();
  function hold(k,on){
    if(!on&&own.delete(k))keys[k]=false;
    if(on){keys[k]=true;own.add(k)}
  }
  function release(){
    for(const k of own)hold(k,false);
    pad.firstChild.style.transform='none';
  }
  for(const b of shadow.querySelectorAll('button')){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);hold(b.dataset.k,true)};
    b.onlostpointercapture=()=>hold(b.dataset.k,false);
  }
  pad.onpointerdown=e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);move(e)};
  function move(e){
    if(!pad.hasPointerCapture(e.pointerId))return;
    const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2;
    const size=max(30,hypot(x,z));
    hold('KeyA',x/size<-.32);hold('KeyD',x/size>.32);hold('KeyW',z/size<-.32);hold('KeyS',z/size>.32);
    pad.firstChild.style.transform='translate('+x*30/size+'px,'+z*30/size+'px)';
  }
  pad.onpointermove=move;
  pad.onlostpointercapture=()=>{for(const k of ['KeyA','KeyD','KeyW','KeyS'])hold(k,false);pad.firstChild.style.transform='none'};
  window.addEventListener('blur',release);
  document.body.append(host);
  const coarse=matchMedia('(pointer:coarse),(max-width:760px)');
  return function update(show,active,climb){
    const open=coarse.matches&&show;
    if(!open){if(!host.hidden){release();host.hidden=true}return}
    if(!active&&!actions.hidden)release();
    host.hidden=false;actions.hidden=!active;
    const title=climb?'攀梯':'上浮';
    if(surf.textContent!==title)surf.textContent=title;
  };
}
