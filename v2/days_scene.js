import {games} from './days_games.js?v=1012';
import {blip} from './pccommon.js';

const styles=`
#dayStage {position:fixed;inset:0;z-index:108;touch-action:none;user-select:none;font:700 16px "Microsoft YaHei",sans-serif;color:#173c43;cursor:crosshair}
#dayStage header,#dayStage aside,#dayStage footer,#dayStage output{position:absolute;background:#fff8e9f5;border:2px solid #ffdb95;border-radius:19px;box-shadow:0 5px 16px #132d3b38;display:flex;gap:14px;align-items:center}
#dayStage header{left:2%;top:3%;padding:11px 17px}
#dayStage strong{font-size:clamp(16px,2.65vh,24px)}
#dayStage b{color:#217363}
#dayStage aside{right:2%;top:3%;padding:6px;gap:6px}
#dayStage button{border:0;border-radius:12px;padding:8px 13px;background:#f4debd;color:#403021;font:bold 15px "Microsoft YaHei";cursor:pointer}
#dayStage button:hover,#dayStage button:focus-visible{outline:2px solid #d47939}
#dayStage button[data-go]{background:#15715e;color:#fff9e5}
#dayStage footer{left:50%;transform:translateX(-50%);bottom:4%;padding:11px 20px;flex-direction:column;gap:6px;max-width:84%;width:max-content;pointer-events:none;text-align:center}
#dayStage footer b{font-size:clamp(16px,2.3vh,23px)}
#dayStage footer span{font-size:clamp(12px,1.8vh,16px);color:#574934}
#dayStage output{left:50%;top:16%;transform:translateX(-50%);padding:8px 16px;color:#983f13;pointer-events:none}
#dayStage [hidden]{display:none}
#dayStage .paintBox{position:absolute;right:4vw;top:19%;border:7px solid #98572f;background:#f0d097;padding:8px;box-shadow:0 8px 24px #301a1359;border-radius:8px}
#dayStage .paintBox canvas{display:block;background:#fff9e8;width:min(42vw,61vh);height:auto;touch-action:none}
#dayStage .palette{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:9px}
#dayStage .palette button{padding:4px 6px;font-size:14px}
#dayStage .palette button[data-c]{width:25px;height:25px;border-radius:50%;border:2px solid #fff2d2}
#dayStage .palette button[aria-pressed=true]{outline:3px solid #3c231e}
body.xdays #toast,body.xdays #gprompt,body.xdays #hudR,body.xdays #cross,body.xdays #qtrack,body.xdays #bar,body.xdays #qarrow,body.xdays #guide,body.xdays .xprompt,body.xdays #xent,body.xdays #where,body.xdays #nearbyShops {display:none!important}
`;
export function daysScene(ctx,site,exit){
  const T=ctx.THREE,cam=ctx.camera,ui=document.createElement('div'),root=new T.Group();
  root.name='城市活动 · '+site.n;root.userData.noFarCull=true;
  const ac=new AbortController(),listen=(el,k,f)=>el.addEventListener(k,f,{signal:ac.signal});
  const get=s=>ui.querySelector(s);
  ui.id='dayStage';ui.dataset.game=site.id;
  ui.innerHTML='<style>'+styles+'</style><header><strong></strong><b></b></header>'+
    '<aside><button data-go>重来 R</button><button data-exit>离开 Esc</button></aside>'+
    '<output hidden></output><footer><b></b><span></span></footer>';
  get('strong').textContent=site.ic+' '+site.title;
  document.body.appendChild(ui);document.body.classList.add('xdays');
  window.xmUI?.hold?.('cityDays');ctx.panelMode?.('cityDays',true);
  ctx.scene.add(root);
  const geo=new Map(),mats=new Map(),maps=[];
  const read=(node,v)=>{if(node.textContent!==v)node.textContent=v;};
  let game,closed=false,again=false,tip=0,held=false;
  const eye=new T.Vector3(),target=new T.Vector3(),w=new T.Vector3(),ray=new T.Raycaster();
  const mouse=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0);
  const space=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z));
  const skin=color=>{
    if(!mats.has(color)){
      const m=new T.MeshStandardMaterial({color,roughness:.67});
      m.userData.toy=true;mats.set(color,m);
    }
    return mats.get(color);
  };
  const group=(x=0,y=0,z=0,parent=root)=>{
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  };
  function shape(kind,color,x,y,z,sx,sy,sz,parent=root){
    if(!geo.has(kind))geo.set(kind,kind==='box'?new T.BoxGeometry():kind==='ring'?new T.TorusGeometry(1,.066,6,38):
      kind==='tube'?new T.CylinderGeometry(.5,.5,1,18):kind==='pot'?new T.CylinderGeometry(.5,.36,1,18):
      new T.SphereGeometry(1,14,10));
    const obj=new T.Mesh(geo.get(kind),color.isMaterial?color:skin(color));
    obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);parent.add(obj);
    return obj;
  }
  function disc(text,x,y,z,width,height,parent=root,bg='#195550'){
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=120;
    const g=canvas.getContext('2d');g.beginPath();g.roundRect(4,4,376,112,31);
    g.fillStyle=bg;g.fill();g.strokeStyle='#ffe3aa';g.lineWidth=7;g.stroke();
    g.fillStyle='#fff5dc';g.font='bold 65px "Microsoft YaHei"';g.textAlign='center';g.textBaseline='middle';g.fillText(text,192,63,336);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const m=new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
    maps.push(m,map);const label=new T.Sprite(m);label.scale.set(width,height,1);label.position.set(x,y,z);parent.add(label);
    return label;
  }
  function camera(){
    cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();
    ctx.look?.toySky?.position.copy(eye);
  }
  const a={
    ctx,T,ui,site,root,group,shape,listen,disc,get,close,
    sound:(hz=675)=>blip(hz,.16,'sine',.04),
    info:t=>read(get('footer b'),t),help:t=>read(get('footer span'),t),
    score:n=>read(get('header b'),n),
    note:t=>{get('output').hidden=false;read(get('output'),t);tip=1.15;},
    finish(t,n){
      if(again)return;
      again=true;a.info(t);a.help('按 R 再玩一次，Esc 返回街区');
      a.sound(986);
      let best=n;
      try{
        const k='xm.days.'+site.id;
        best=Math.max(+localStorage.getItem(k)||0,n);localStorage.setItem(k,String(best));
      }catch{}
      a.score('本局 '+n+'  ·  最佳 '+best);
      ctx.emit?.('city_activity',{id:site.id,score:n});
    },
    anchor(forward,y){
      const x=site.x+Math.sin(site.yaw)*forward,z=site.z+Math.cos(site.yaw)*forward;
      root.position.set(x,y??ctx.ground(x,z)+.07,z);root.rotation.y=site.yaw+Math.PI;
      root.updateMatrixWorld();
    },
    view(x,y,z,u,v,t){eye.copy(space(x,y,z));target.copy(space(u,v,t));camera();},
    cross(y=0){
      ray.setFromCamera(mouse,cam);plane.constant=-root.position.y-y;
      if(!ray.ray.intersectPlane(plane,w))return {x:999,z:999};
      return root.worldToLocal(w.clone());
    },
    mouse,get held(){return held;},get time(){return elapsed;}
  };
  let elapsed=0;
  function close(){
    if(closed)return;closed=true;ac.abort();game?.dispose?.();
    ui.remove();ctx.scene.remove(root);document.body.classList.remove('xdays');
    for(const m of [...geo.values(),...mats.values(),...maps])m.dispose();
    ctx.panelMode?.('cityDays',false);window.xmUI?.release?.('cityDays');exit();
  }
  function reset(){
    if(closed)return;
    game?.dispose?.();root.clear();elapsed=0;again=held=false;tip=0;
    for(const m of maps)m.dispose();maps.length=0;
    get('output').hidden=true;a.info('');a.help(site.tip);a.score('');
    a.anchor(4);a.view(0,2.6,3.2,0,.5,0);
    game=games[site.id](a);
  }
  function frame(dt){
    if(closed)return;
    camera();
    if(!document.hidden&&!again){elapsed+=dt;game.step?.(dt);}
    if(tip>0&&(tip-=dt)<=0)get('output').hidden=true;
  }
  function key(e){
    e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
    if(e.code==='Escape')close();
    else if(e.code==='KeyR')reset();
    else if(!again)game.key?.(e.code);
  }
  function point(e){mouse.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);}
  listen(ui,'pointermove',e=>{if(!again){point(e);game.move?.();}});
  listen(ui,'pointerdown',e=>{
    if(e.target.closest('button,.paintBox')||e.button!==0||again)return;
    point(e);held=true;ui.setPointerCapture(e.pointerId);game.down?.();
  });
  listen(ui,'pointerup',e=>{if(held&&!again){point(e);game.up?.();}held=false;});
  const cancel=()=>{held=false;game.cancel?.();};
  listen(ui,'pointercancel',cancel);listen(window,'blur',cancel);
  listen(get('[data-go]'),'click',reset);
  listen(get('[data-exit]'),'click',close);
  try{reset();}catch(e){close();throw e;}
  return {site,close,key,frame};
}
