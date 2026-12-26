// 复用车库缩略图渲染器，按需重绘。座舱与行驶车辆共用网格和纹理，不操作驾驶中的车辆。
import * as T from 'three';
function cameras({eye,steer,front,back,chairX,backZ,width,cy,cz,y,z,isRear}){
  const sx=steer.x,sy=steer.y,sz=steer.z;
  const ey=Math.min(eye.y+.018,sy+.267),az=Math.min(-.216+sz,Math.max(backZ+.202,sz-.475));
  const top=front.isEmpty()?sy+.18:front.max.y;
  const set=[
   ['前舱',[.006,ey+.012,Math.min(az+.04,backZ+.115)],[.022,y-.053,z],72],
   ['驾驶席',[sx-.04,Math.min(ey,sy+.174),az],[sx-.052,sy+.014,sz],sz-az<.285?77:64],
   ['中控',[.022,cy+.407,Math.max(cz-.246,backZ+.178)],[0,cy+.112,cz+.235],63],
   ['座椅',[.013,Math.min(ey+.028,top),Math.min(sz-.034,backZ+.555)],[-chairX*.84,top-.299,backZ+.133],73],
   ['车门',[-.198,Math.min(sy+.046,ey),Math.min(sz-.117,backZ+.456)],[-width+.05,y-.161,Math.min(sz-.102,backZ+.505)],55]
  ];
  if(isRear)set.push(['后排',[0,Math.min(eye.y,top-.047),back.min.z+.233],[0,top-.203,backZ-.01],71]);
  return set;
}
const css=`
#interior-view{position:fixed;inset:0;z-index:3500;display:block;margin:auto;padding:0;background:#101922;width:100%;height:100%;max-width:none;max-height:none;border:none;overflow:hidden;color:white;font-family:"Microsoft YaHei",sans-serif}
#interior-view canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#interior-view header,#interior-view footer{position:absolute;left:0;right:0;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:clamp(14px,2.5vw,48px);pointer-events:none}
#interior-view header{top:0;align-items:start;background:linear-gradient(#0c1526dd,transparent);padding-bottom:60px}
#interior-view footer{bottom:0;background:linear-gradient(transparent,#09121ee8);padding-top:48px;flex-wrap:wrap}
#interior-view nav{display:flex;padding:5px;gap:4px;background:#0b1728cb;border:1px solid #fff3;backdrop-filter:blur(9px);border-radius:50px;pointer-events:auto;max-width:100%;overflow:auto}
#interior-view button{color:white;font:600 clamp(13px,1.1vw,18px) "Microsoft YaHei";cursor:pointer;pointer-events:auto;padding:11px clamp(10px,1.55vw,29px);border-radius:40px;border:0;background:transparent;white-space:nowrap}
#interior-view button:hover{background:#ffffff24}
#interior-view button.on{background:#ffe0b0;color:#3c2816}
#interior-view .back{background:#101b2aab;border:1px solid #fff6}
#interior-view b{font-size:clamp(22px,2vw,38px);text-shadow:0 2px 6px #0008}
#interior-view small{color:#ffdaa2;display:block;margin-bottom:6px;letter-spacing:.24em;font-size:13px}
#interior-view aside{font-size:14px;color:#fff;display:flex;gap:10px;align-items:center;text-shadow:0 1px 6px #000}
#interior-view i{width:17px;height:17px;border:1px solid #fff9;border-radius:50%}
#interior-view ins{position:absolute;inset:50% auto auto 50%;transform:translate(-50%,-50%);text-decoration:none}
@media(max-width:790px){#interior-view footer{justify-content:center}#interior-view aside{font-size:12px}#interior-view button{padding:8px 10px}}
`;
export function cabinViewer(model,byId,getRenderer){
  let state=null;
  function close(){
    if(!state)return;
    state.stop.abort();state.el.close();state.el.remove();state=null;
  }
  async function open(id){
    close();
    const el=document.createElement('dialog'),stop=new AbortController(),ctrl={signal:stop.signal};
    state={el,stop};
    el.id='interior-view';el.setAttribute('aria-label','车内细节');
    el.innerHTML='<style>'+css+'</style><canvas></canvas><header><div><small>鹭岛车库　/　内饰</small><b></b></div><button class="back">返回车库　×</button></header><footer><nav></nav><aside></aside></footer><ins>正在打开车门…</ins>';
    const $=s=>el.querySelector(s);
    $('b').textContent=byId(id).n;
    document.body.appendChild(el);el.showModal();$('.back').onclick=close;
    let select=()=>{},at=0;
    window.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      e.stopImmediatePropagation();
      if(e.code==='Escape'||e.code==='KeyC'){e.preventDefault();close()}
      else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();select(at+(e.code==='ArrowLeft'?-1:1))}
    },{capture:true,...ctrl});
    el.addEventListener('cancel',e=>{e.preventDefault();close()},ctrl);
    try{
      const m=await model(id);
      if(el!==state?.el)return;
      if(!m?.saloon)throw new Error('未载入车舱模型');
      const r=getRenderer(),sc=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.008,45),source=m.group;
      const cloned=source.clone(true),spec=m.saloon.spec,views=cameras(spec);
      function bind(a,b){
        if(a===m.interior||a.name==='贴门 · 装饰带')b.visible=true;
        if(a.name==="实时车载导航"||a===m.exteriorSeats||a.material?.name==='i_screen'||a.material?.name==='i_gauge')b.visible=false;
        if(m.glass?.includes(a.material)||a.material?.name==='c_glass')b.visible=false;
        if(a.userData.q0&&a.userData.openAxis)b.quaternion.copy(a.userData.q0);
        for(let i=0;i<a.children.length;i++)bind(a.children[i],b.children[i]);
      }
      bind(source,cloned);
      cloned.position.set(0,0,0);cloned.rotation.set(0,0,0);cloned.visible=true;
      sc.add(cloned);
      const sky=new T.Mesh(new T.SphereGeometry(17,36,18),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,
        vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:'varying vec3 v;void main(){float h=normalize(v).y;vec3 c=mix(vec3(.12,.21,.29),vec3(.88,.68,.48),smoothstep(-.2,.08,h));c=mix(c,vec3(.08,.21,.39),smoothstep(.04,.46,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'
      }));sc.add(sky);stop.signal.addEventListener('abort',()=>{sky.geometry.dispose();sky.material.dispose()});
      const dome=new T.HemisphereLight('#fff9f4','#c2a4a0',1.52);
      const key=new T.DirectionalLight('#fff3dc',1.92);key.position.set(-4,3,1.8);
      const rim=new T.DirectionalLight('#acd5ff',1.1);rim.position.set(3,2,-1);
      sc.add(dome,key,rim);
      const canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),euler=new T.Euler(0,0,0,'YXZ');
      let dx=0,dy=0,zoom=1,start=null,queued=false;
      function draw(){
        queued=false;if(state?.el!==el)return;
        const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
        const [,pos,aim,fov]=views[at],scale=Math.min(devicePixelRatio,2200/w,1600/h);
        const width=Math.round(w*scale),height=Math.round(h*scale);
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
        cam.position.fromArray(pos);cam.lookAt(...aim);
        euler.setFromQuaternion(cam.quaternion,'YXZ');euler.y+=dx;euler.x+=dy;cam.quaternion.setFromEuler(euler);
        cam.fov=Math.min(105,(fov+Math.max(0,1.42-w/h)*31)*zoom);cam.aspect=w/h;cam.updateProjectionMatrix();
        const old=r.getSize(new T.Vector2());
        try{r.setSize(width,height,false);r.render(sc,cam);ctx.drawImage(r.domElement,0,0,width,height)}
        finally{r.setSize(old.x,old.y,false)}
        el.dataset.view=views[at][0];
      }
      const dirty=()=>{if(!queued){queued=true;requestAnimationFrame(draw)}};
      const nav=$('nav');
      nav.innerHTML=views.map(([n],i)=>'<button data-view="'+i+'">'+n+'</button>').join('');
      $('aside').innerHTML='<i style="background:'+spec.hide+'"></i>'+(spec.gt?'运动皮革 · 碳纤维':spec.luxe?'菱格皮革 · 胡桃木':spec.ev?'浅色皮革 · 冰晶灯带':'双色皮革 · 拉丝金属')+'　｜　拖动环看　滚轮缩放';
      select=i=>{at=(i+views.length)%views.length;dx=dy=0;zoom=1;
        Array.from(nav.children).forEach((b,j)=>b.classList.toggle('on',j===at));draw()};
      nav.onclick=e=>{if(e.target.matches('button'))select(+e.target.dataset.view)};
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=[e.clientX,e.clientY,dx,dy]};
      canvas.onpointermove=e=>{if(!start)return;dx=start[2]+(e.clientX-start[0])*.004;dy=T.MathUtils.clamp(start[3]+(e.clientY-start[1])*.004,-1.25,1.25);dirty()};
      canvas.onlostpointercapture=()=>{start=null};
      canvas.onwheel=e=>{e.preventDefault();e.stopPropagation();zoom=T.MathUtils.clamp(zoom+e.deltaY*.0007,.48,1.3);dirty()};
      canvas.ondblclick=()=>select(at);
      window.addEventListener('resize',dirty,ctrl);
      select(0);$('ins').remove();
    }catch(err){if(el===state?.el){$('ins').textContent='座舱加载失败，请返回车库重试';console.error('座舱',err)}}
  }
  return {open,close};
}
