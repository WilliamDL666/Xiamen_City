import {itemArt} from './item_art.js?v=981';
// 城市步行节点。地面和门口始终可查询，造型在首次靠近时批量生成。
import {waterside} from './waterside.js?v=981';
import {school} from './school.js?v=981';
import {heritage} from './heritage.js?v=981';
import {districts,seaside} from './district.js?v=981';
import {kitchen} from './retail_food.js?v=981';
import {mountain,installTrails} from './mountain.js?v=981';

export function cityWalk(ctx){
  const T=ctx.THREE,sites=[...mountain,...districts,...seaside,...heritage,...school,...waterside],near=[],cells=new Map(),prev=ctx.noTree;
  const key=(x,z)=>Math.floor(x/64)+Math.floor(z/64)*512;
  const disabled=new URLSearchParams(location.search).has('oldwalk');
  if(disabled)return;
  let state={};
  try{state=JSON.parse(localStorage.getItem('xm.walks.1')||'{}')||{};}catch{}
  const save=(k,v=true)=>{state[k]=v;try{localStorage.setItem('xm.walks.1',JSON.stringify(state));}catch{}};
  for(const s of sites){
    const w=s.w??11,d=s.d??8;
    Object.assign(s,{w,d,solid:[],actions:[],update:[]});
    let top=-Infinity,base=Infinity;
    for(let i=-w;i<=w;i+=2)for(let j=-d;j<=d;j+=2){
      const h=ctx.ground(s.x+i,s.z+j);
      top=Math.max(top,h);base=Math.min(base,h);
    }
    s.y=top+.12;s.depth=top-base+.42;
    s.stairs=Math.max(1,Math.ceil((s.y-ctx.ground(s.x,s.z+d))/.17));
    s.land={x:s.x+(s.dx||0),z:s.z+(s.dz??(d-1.4)),yaw:s.yaw??Math.PI};
    if(s.markerOnly)continue;
    if(s.garden){
      // 造型和实际标高由园路提供，观察点共用原有导览和手记。
      s.y=s.garden.y;
      s.garden.install(ctx,s);
    }
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
      const k=key(s.x+64*u,s.z+64*v);
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(s);
    }
  }
  function floor(s,x,z){
    if(s.garden)return null;
    if(Math.abs(x)<=s.w&&Math.abs(z)<=s.d)return s.y;
    if(Math.abs(x)<2&&z>s.d&&z<s.d+s.stairs*.34)return s.y-.17*Math.ceil((z-s.d)/.34);
    return null;
  }
  ctx.noTree=(x,z,r)=>!!cells.get(key(x,z))?.some(s=>s.garden?s.garden.clear(x-s.x,z-s.z):Math.abs(x-s.x)<s.w+2&&Math.abs(z-s.z)<s.d+3)||!!prev?.(x,z,r);
  ctx.surfaces.push((x,z)=>{
    const t=cells.get(key(x,z));if(!t)return null;
    for(const s of t){const h=floor(s,x-s.x,z-s.z);if(h!==null)return h;}
    return null;
  });
  (ctx.blockers??=[]).push((x,z,y)=>{
    const t=cells.get(key(x,z));if(!t)return false;
    for(const s of t){
      const u=x-s.x,v=z-s.z;
      if(s.garden||Math.abs(u)>s.w+.24||Math.abs(v)>s.d+.24||y>s.y+(s.height||6)||y<s.y-s.depth-.57)continue;
      if(s.exterior&&Math.abs(u)<s.w-1.46&&v<2.39&&v>-.29-s.d)return true;
      if(y<s.y-.55&&(v<s.d-.1||Math.abs(u)>1.92))return true;
      if(s.solid.some(([a,b,w,d])=>Math.abs(u-a)<w&&Math.abs(v-b)<d))return true;
    }
    return false;
  });
  const prompt=document.createElement('button'),panel=document.createElement('dialog');
  prompt.className='panel xprompt';prompt.style.cssText='display:none;pointer-events:auto;cursor:pointer;max-width:90vw';
  panel.style.cssText='width:min(362px,85vw);box-sizing:border-box;border-radius:22px;border:2px solid #f3cd98;padding:19px;color:#363545;background:#fffaf1;box-shadow:0 15px 64px #11274266;font:600 15px/1.55 system-ui;max-height:78dvh;overflow:auto';
  document.body.append(prompt,panel);
  const close=()=>{if(panel.open)panel.close();};
  function menu(title,desc,opts=[]){
    if(document.pointerLockElement)document.exitPointerLock();
    const h=document.createElement('strong'),p=document.createElement('p');
    h.textContent=title;h.style='font-size:21px;color:#794025';
    p.textContent=desc;p.style='font-weight:500;white-space:pre-line;margin:8px 0 15px';
    panel.replaceChildren(h,p);
    for(const [label,cb] of [...opts,['继续逛逛',close]]){
      const b=document.createElement('button');b.type='button';b.textContent=label;
      b.style='display:block;cursor:pointer;width:100%;margin-top:7px;padding:10px 9px;border:1px solid #edc397;border-radius:13px;font:inherit;'+(cb===close?'background:#fff7ec;color:#73554b':'background:#ffe0ad;color:#653514');
      const name=String(label).split(/\s+¥/)[0],src=name!==String(label)&&itemArt(name,name);
      if(src){
        const img=new Image();img.src=src;img.alt='';
        img.style.cssText='width:59px;height:59px;object-fit:contain;background:#fff7e5;border-radius:12px;flex:none';
        b.style.cssText+=';display:flex;align-items:center;gap:12px;padding:6px 9px;text-align:left';
        b.prepend(img);
      }
      b.onclick=e=>{e.stopPropagation();close();cb();};panel.append(b);
    }
    if(!panel.open)panel.showModal();
  }
  const go=id=>{const s=sites.find(o=>o.id===id);if(!s)return;const {x,z,yaw}=s.land;close();ctx.teleport(x,z,yaw);ctx.toast?.(s.title,s.desc);};
  const target=()=>{
    if(ctx.parks?.modal())return;
    const p=ctx.__P;
    if(!p||ctx.getMode?.()!=='walk')return;
    const local=data.local?.()||ctx.trail?.target(p);if(local)return local;
    let best=Infinity,hit;
    for(const s of near){
      if(Math.abs(p.y-s.y)>2.6)continue;
      for(const a of s.actions){
        const r=Math.hypot(p.x-a.x,p.z-a.z);
        if(r<a.r&&r<best){best=r;hit=a;}
      }
    }
    return hit;
  };
  const use=()=>{const a=target();if(!a||panel.open)return false;a.f();return true;};
  prompt.onclick=use;
  (ctx.fTake??=[]).push(()=>panel.open||!!target());
  window.addEventListener('keydown',e=>{
    if(panel.open){
      e.stopImmediatePropagation();
      if(e.code==='Escape'||e.code==='KeyF'){e.preventDefault();if(!e.repeat)close();}
      return;
    }
    if(e.code!=='KeyF'||e.ctrlKey||e.altKey||e.target?.matches?.('input,textarea,[contenteditable]')||!target())return;
    e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)use();
  },true);
  const landingY=(x,z)=>cells.get(key(x,z))?.find(s=>Math.abs(x-s.x)<=s.w&&Math.abs(z-s.z)<=s.d)?.y;
  const data={landingY,sites,state,save,go,menu,ctx,target,use,close,panel};
  ctx.atlas=data;
  installTrails(ctx);
  function build(s){
    const g=new T.Group(),k=kitchen(T),lit=kitchen(T);
    g.name=s.title;g.position.set(s.x,s.y,s.z);s.group=g;
    const {box:b,tube:t,turn,oval:o}=k,{w,d}=s,ink='#284759',wood='#ac6040',white='#fff0cf',trim='#f3b456',green='#297963';
    const stop=(x,z,W,D)=>{
      s.solid.push([x,z,W/2+.18,D/2+.18]);
      if(Math.abs(x)+W*.5<w-.23&&Math.abs(z)+D*.5<d-.22){
        b(x+.08,.002,z+.09,W+.21,.002,D+.17,'#b59074');
        b(x,.005,z+.03,W+.1,.002,D+.05,'#8b6a5c');
      }
    };
    const act=(x,z,label,f,r=2.9)=>s.actions.push({x:s.x+x,z:s.z+z,label,f,r});
    const sign=(name,x,y,z,W=3,H=.72,col='#14635e',fg=white,rot=0)=>{
      const [cv,c]=ctx.cv(Math.min(1024,Math.max(256,Math.round(W/H*128))),128);
      c.fillStyle=col;c.fillRect(0,0,cv.width,128);c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(6,6,cv.width-12,116);
      c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.font='bold 74px "Microsoft YaHei",sans-serif';
      c.fillText(name,cv.width/2,66,cv.width-38);
      const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const mat=new T.MeshBasicMaterial({map,toneMapped:false});mat.userData.noToy=true;
      const plane=new T.Mesh(new T.PlaneGeometry(W,H),mat);plane.position.set(x,y,z);plane.rotation.y=rot;g.add(plane);
    };
    const board=(name,x,z,W=2.9,col)=>{
      for(const u of [-.39,.39])b(x+W*u,0,z,.115,1.9,.14,wood);
      b(x,.95,z,W+.12,.93,.18,ink);b(x,1.88,z,W+.31,.07,.36,trim);
      sign(name,x,1.42,z+.095,W,.81,col);stop(x,z,W,.21);
    };
    const lamp=(x,z,h=3)=>{
      turn(x,0,z,[[.22,0,ink],[.16,.36,ink],[.067,.48,trim],[.058,h-.54,ink],[.21,h-.48,trim]],8);
      lit.tube(x,h-.48,z,.18,.46,'#ffe19c',8);
      turn(x,h,z,[[.29,0,ink],[.125,.14,green],[0,.23,trim]],8);
    };
    const bench=(x,z)=>{
      for(const u of [-.8,.8]){b(x+u,.01,z,.12,.42,.51,ink);b(x+u,.33,z-.27,.1,.61,.08,ink);}
      for(let i=0;i<4;i++)b(x,.43,z-.18+i*.13,2.1,.065,.112,wood);
      for(let i=0;i<3;i++)b(x,.59+i*.13,z-.21,2.1,.115,.07,'#cb804e');
      stop(x,z,2,.52);
    };
    function tree(x,z,h=5,col='#348057',flower=false,y=0){
      if(!y&&Math.abs(x)<w-1.31&&Math.abs(z)<d-1.3)o(x+.23,.008,z+.16,1.13,.004,.85,'#b18e73',10);
      turn(x,y,z,[[h*.07,0,'#624338'],[h*.035,h*.44,wood],[.09,h*.82,'#754733',1,.15]],7);
      for(let i=0;i<10;i++){
        const a=i*2.4,q=i*.021*h,u=x+q*Math.sin(a),v=z+q*Math.cos(a),e=h*(.94-i*.034)+y;
        o(u,e,v,h*.21,h*.17,h*.195,[col,'#258164','#5ea345',col][i%4],6);
        if(flower)for(let j=0;j<4;j++)o(u+Math.sin(j*1.6)*h*.18,e+.03,v+Math.cos(j*1.6)*h*.18,.17,.14,.17,j%2?'#fb5890':'#ffd49d',5);
      }
      stop(x,z,.38,.38);
    }
    const rail=(x,z,W,a=0)=>{
      const n=Math.ceil(W/1.84);
      for(let j=0;j<=n;j++){
        const u=(j/n-.5)*W;
        b(x+Math.cos(a)*u,0,z-Math.sin(a)*u,.098,1.1,.098,ink,a);
      }
      for(const h of [.19,.63,1.04])b(x,h,z,W+.08,.069,.087,h>1?wood:ink,a);
    };
    const {depth}=s;
    if(s.garden){
      s.build({...data,s,act});
      return;
    }
    b(0,-depth,0,w*2,depth-.09,d*2,'#776758');
    b(0,-.1,0,w*2+.035,.087,d*2+.035,'#8b6f55');
    const palette=s.tile||['#d4b28f','#e3c19a','#dfba96','#d9b591'];
    for(let i=0;i<d*4;i++)b(0,-.02,-d+i*.5+.25,w*2,.02,.487,palette[i%4]);
    for(let j=0;j<s.stairs;j++)b(0,-.17*(j+2),d+.17+j*.34,4,.17,.345,j%2?'#d8b899':'#efcca2');
    const kit={...data,T,g,k,lit,s,b,t,turn,o,stop,act,sign,board,lamp,bench,tree,rail,ink,wood,white,trim,green};
    s.build(kit);
    const main=k.mesh(true);g.add(main);s.mat=main.material;
    const lights=lit.mesh(true);if(lights.geometry.index.count)g.add(lights);
    ctx.scene.add(g);
  }
  let last='',elapsed=0;
  (ctx.onFrame??=[]).push(dt=>{
    elapsed+=dt;near.length=0;
    const p=ctx.getMode?.()==='walk'?ctx.__P:ctx.camera.position,night=ctx.U.uNight.value;
    for(const s of sites){
      if(s.markerOnly)continue;
      const dist=(s.x-p.x)**2+(s.z-p.z)**2,show=dist<410**2;
      if(s.exterior){
        const far=!show&&dist<2300**2;
        if(far&&!s.far){
          const k=kitchen(T),z=(2.43-s.d)*.5,depth=s.d+.99;
          k.box(0,0,z,2*s.w-3.47,s.height,depth,s.shade);
          for(let h=.45;h<s.height-1;h+=3.37)for(const a of [-1,1]){
            k.box(0,h,z+a*(depth*.5+.02),s.w*2-4,1.87,.24,'#658dad');
            k.box(a*(s.w-1.65),h,z,.22,1.87,depth-.9,'#658dad');
          }
          k.box(0,s.height,z,s.w*2-3,.52,depth+.64,'#a45747');
          s.far=k.mesh();s.far.position.set(s.x,s.y,s.z);ctx.scene.add(s.far);
        }
        if(s.far){s.far.visible=far;if(far)s.far.material.color.setScalar(1-night*.68);}
      }
      if(show&&!s.group)build(s);
      if(!s.group)continue;
      s.group.visible=show;
      if(!show){if(s.run!=null)s.run=null;continue;}
      const rain=Math.round((ctx.weather?.rain||0)*10)/10;
      if(s.mat&&(s.light!==night||s.rain!==rain)){
        s.light=night;s.rain=rain;
        const amber=night*(1-night)*.31;
        s.mat.color.setRGB(1-night*.64+amber-rain*.16,.985-night*.61-rain*.14,.98-night*.43-amber-rain*.055);
      }
      if(dist<100**2){near.push(s);for(const f of s.update)f(dt,elapsed,night);}
    }
    const a=target();if(panel.open&&!a&&!data.keep?.())close();
    const label=!panel.open&&!ctx.parks?.modal()&&a?a.label:'';
    if(last!==label){last=label;prompt.style.display=label?'flex':'none';prompt.textContent='F　'+label;}
  });
}
