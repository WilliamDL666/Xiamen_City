import * as T from 'three';
import {vehicleFinish} from './vehicle_finish.js?v=975';
// 鹭江日落车坊。远景和地坪用程序画布烘成一张背景，车模跟随拖拽转动。
function hangar(){
  const c=document.createElement('canvas');c.width=1536;c.height=1040;
  const q=c.getContext('2d'),rect=(x,y,w,h,col)=>{q.fillStyle=col;q.fillRect(x,y,w,h)};
  const grad=(a,b,colors)=>{const p=q.createLinearGradient(0,a,0,b);colors.forEach((v,i)=>p.addColorStop(i/(colors.length-1),v));return p};
  rect(0,0,1536,1040,grad(0,520,['#32466d','#6188b7','#f4ab7b','#fce8ab']));
  const sun=q.createRadialGradient(1072,320,22,1072,330,300);sun.addColorStop(0,'#fffcd2');sun.addColorStop(.28,'#ffd18196');sun.addColorStop(1,'#ffbd6b00');rect(0,0,1536,520,sun);
  let seed=709;const rand=()=>((seed=seed*48271%2147483647)/2147483647);
  for(let i=0;i<84;i++)rect(rand()*1600,185+rand()*140,rand()*154,rand()*7,'#fff3dc23');
  for(let k=0;k<2;k++){
    q.fillStyle=k?'#4a5c72':'#978692';q.beginPath();q.moveTo(0,440);
    for(let x=0;x<1560;x+=14)q.lineTo(x,365+Math.sin(x/204+k)*32+Math.cos(x/81)*14+22*k+rand()*5);
    q.lineTo(1540,447);q.closePath();q.fill();
  }
  for(let i=0;i<160;i++){
    const x=rand()*1540,h=rand()**3*58+19,w=rand()*32+10,y=438-h;
    rect(x,y,w,h,i%3?'#384a62':'#344057');rect(x,y,4,h,'#e89b6e');
    for(let j=0;j<8;j++)if(rand()<.66)rect(x+6,y+4+7*j,w-9,2,'#ffe0a6');
  }
  for(let k=0;k<2;k++){
    const x=1115+k*87,y=182+50*k;
    for(let j=y;j<438;j+=2){
      const f=(j-y)/(438-y),w=11+65*Math.sin(f*1.77)**.72;
      rect(x-w*.65,j,w,2,j%6?'#304366':'#587699');rect(x-w*.65,j,4,2,'#ffd283');
      if(j%8===0)for(let a=7;a<w-4;a+=7)if(rand()>.51)rect(x-w*.65+a,j,4,2,'#ffcc7c');
    }
  }
  rect(0,438,1536,92,grad(438,526,['#83929b','#3a5b79']));
  for(let i=0;i<760;i++)rect(rand()*1536,438+rand()*91,rand()*48,1.35,rand()>.38?'#f6c98841':'#0c264946');
  rect(0,0,1536,119,'#1a2232');
  for(let x=32;x<1540;x+=323){rect(x,0,22,536,'#293344');rect(x+19,62,3,458,'#977b6b')}
  for(let y of [114,126,498,516])rect(0,y,1536,11,'#1b2637');
  for(const x of [0,1365]){
    rect(x,0,171,540,'#181f2a');for(let i=0;i<4;i++)rect(x+6+42*i,126,36,385,'#202c3b');
    q.shadowBlur=25;q.shadowColor='#ff9858';rect(x?x+7:x+160,148,5,354,'#ffd8a1');q.shadowBlur=0;
  }
  rect(0,531,1536,509,grad(531,1040,['#635755','#3e4758','#17253b','#152033']));
  for(let i=0;i<43;i++)rect(rand()*1540,534,rand()*96,rand()*280,grad(531,770,['#ffc98c15','#fbb56900']));
  q.strokeStyle='#151d2b82';q.lineWidth=2;for(let i=-6;i<=6;i++){q.beginPath();q.moveTo(768+i*150,530);q.lineTo(768+i*478,1040);q.stroke()}
  for(let y of [552,601,699,896])rect(0,y,1536,2,'#101d3052');
  q.shadowBlur=22;q.shadowColor='#ffc07c';q.strokeStyle='#fff5db';q.lineWidth=8;
  for(let i=0;i<5;i++){
    const x=202+288*i;q.beginPath();
    for(let j=0;j<=6;j++)q.lineTo(x+161*Math.cos(j*1.0472),52+51*Math.sin(j*1.0472));
    q.stroke();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
export function studio(ctx,host){
  const sc=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.025,80),r=new T.WebGLRenderer({antialias:true,alpha:true});
  const f=vehicleFinish({...ctx,U:{...ctx.U,uNight:{value:.29}}});
  sc.background=hangar();
  const frame=new T.Group();sc.add(frame);
  const sun=new T.DirectionalLight('#fff0d8',2.9),rim=new T.DirectionalLight('#ffe6aa',3.5);sun.position.set(4,6,4);rim.position.set(-3,4,-7);
  sc.add(new T.HemisphereLight('#ffffff','#8b8699',1.75),sun,rim);
  const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;void main(){vec2 p=abs(vUv-.5)*2.;float a=pow(p.x,3.)+pow(p.y,3.);gl_FragColor=vec4(.015,.02,.045,.95*(1.-smoothstep(.12,.98,a)));}'}));
  shade.rotation.x=-Math.PI/2;shade.position.y=-.015;frame.add(shade);
  let model,yaw=.96,zoom=1,rise=.238,view='外观',drag,dead=false;
  const cv=r.domElement;host.prepend(cv);cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;cursor:grab;touch-action:none';
  function draw(){
    if(!model||dead)return;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    r.setSize(w,h,false);camera.aspect=w/h;
    const g=model.group,length=model.hl*2+.2,dist=length*Math.max(1.16,2.26/camera.aspect)*zoom;
    if(model.interior)model.interior.visible=view==='座舱';
    frame.rotation.y=yaw;
    if(view==='座舱'){
      frame.rotation.y=0;camera.fov=84;
      const eye=model.eye?.getWorldPosition(new T.Vector3())||new T.Vector3(.34,model.h*.8,.02);
      camera.position.set(.066,eye.y+.11,eye.z+.024);
      camera.lookAt(.096,eye.y-.16,eye.z+.6);
    }else{
      camera.fov=30;camera.position.set(0,model.h*.49+dist*rise,dist);camera.lookAt(0,model.h*.44,0);
    }
    camera.updateProjectionMatrix();f.update(.1,view==='车尾');r.render(sc,camera);
  }
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=e};
  cv.onpointermove=e=>{if(!drag||view==='座舱')return;yaw+=(e.clientX-drag.clientX)*.009;rise=Math.max(.07,Math.min(.75,rise+(e.clientY-drag.clientY)*.004));drag=e;draw()};
  cv.onlostpointercapture=cv.onpointerup=()=>drag=null;
  cv.onwheel=e=>{e.preventDefault();zoom=Math.max(.55,Math.min(1.42,zoom*Math.exp(e.deltaY*.001)));draw()};
  const ro=new ResizeObserver(draw);ro.observe(host);
  function set(m){
    if(model&&model!==m)model.group.removeFromParent();
    frame.add(m.group);shade.scale.set(m.hw*3.2,m.hl*2.75,1);
    model=m;f.setup(m);draw();
  }
  function aim(t){
    view=t;yaw=({'外观':.96,'车头':.34,'车尾':2.58,'侧面':1.57})[t]??.96;
    zoom=t==='车头'||t==='车尾'?1.025:1.012;rise=t==='侧面'?.145:.236;draw();
  }
  return {set,aim,draw,close(){dead=true;ro.disconnect();shade.material.dispose();shade.geometry.dispose();sc.background.dispose();r.dispose();r.forceContextLoss()}};
}

