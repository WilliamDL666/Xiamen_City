import * as T from 'three';
import {vehicleFinish} from './vehicle_finish.js?v=1012';
// 透明 WebGL 展台，城市暂停时仍能拖动、双指缩放和播放宠物骨骼动画。
export function studio(ctx,host,pet=false){
 const sc=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.012,80);
 const r=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});
 const f=pet?null:vehicleFinish({...ctx,U:{...ctx.U,uNight:{value:.15}}});
 const frame=new T.Group();sc.add(frame);r.setClearColor(0,0);
 const sun=new T.DirectionalLight('#fff0d8',pet?2.25:2.9),rim=new T.DirectionalLight('#fff3c7',pet?2.3:3.5);
 sun.position.set(4,6,4);rim.position.set(-4,4,-6);
 sc.add(new T.HemisphereLight('#ffffff','#d5c1c1',pet?1.68:1.7),sun,rim);
  const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;void main(){vec2 p=abs(vUv-.5)*2.;float a=pow(p.x,3.)+pow(p.y,3.);gl_FragColor=vec4(.06,.075,.105,.65*(1.-smoothstep(.12,.98,a)));}'}));
  shade.rotation.x=-Math.PI/2;shade.position.y=-.002;frame.add(shade);
 const cv=r.domElement;host.prepend(cv);cv.tabIndex=0;cv.setAttribute('aria-label','模型预览，左右键旋转，加减键缩放');
 const hold=new Map(),cap=T.MathUtils.clamp;
 let model,yaw=pet?.38:.96,scale=1,rise=pet?.13:.21,view='外观',dead=false,spin=false,last=0,raf=0,w=0,h=0;
 function draw(){
   if(dead)return;
   const x=host.clientWidth,y=host.clientHeight;if(!x||!y)return;
   if(w!==x||h!==y){w=x;h=y;r.setSize(w,h,false)}
   if(!model){r.clear();return}
   const ar=w/h,inside=!pet&&view==='座舱',height=pet?model.petHeight:model.h;
   if(model.interior)model.interior.visible=inside;
   frame.rotation.y=inside?0:yaw;
   camera.aspect=ar;
   if(inside){
     camera.clearViewOffset();camera.fov=cap(84*scale,51,100);
     const eye=model.eye?.getWorldPosition(new T.Vector3())||new T.Vector3(.34,model.h*.8,.02);
     camera.position.set(.066,eye.y+.11,eye.z+.024);
     camera.lookAt(.066+.6*Math.sin(yaw),eye.y-.16+.65*(rise-.21),eye.z+.024+.6*Math.cos(yaw));
   }else{
     const d=scale*(pet?Math.max(height*3.63,model.petWidth*2.12/ar):Math.max((model.hl*2+.2)*Math.max(1.19,2.23/ar),height*3.8));
     const target=height*(pet?.48:.44);
     camera.fov=30;camera.position.set(0,target+d*rise,d);camera.lookAt(0,target,0);
     camera.setViewOffset(w,h,0,-h*(pet?.006:h<590?.015:height/model.hl>.83?.004:.033),w,h);
   }
   camera.updateProjectionMatrix();f?.update(.06,view==='车尾');r.render(sc,camera);
 }
 function tick(t){
   raf=0;
   if(dead||(!spin&&!pet))return;
   if(model&&t-last>=(spin?10:32)){
     const dt=Math.min(.065,(t-last)/1000);last=t;
     if(spin)yaw+=dt*.57;
     model.body?.update(dt);draw()
   }
   raf=requestAnimationFrame(tick)
 }
 const run=()=>{if(!raf&&(spin||pet))raf=requestAnimationFrame(tick)};
 const pause=()=>{if(spin){spin=false;api.stopSpin?.()}};
 function zoom(delta){scale=cap(scale+delta,.54,1.55);draw()}
 function turn(delta){pause();yaw+=delta;draw()}
 function gap(){const [a,b]=hold.values();return Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 cv.onpointerdown=e=>{pause();cv.setPointerCapture(e.pointerId);hold.set(e.pointerId,e)};
 cv.onpointermove=e=>{
   const old=hold.get(e.pointerId);if(!old)return;
   const length=hold.size===2?gap():0;hold.set(e.pointerId,e);
   if(length){zoom(scale*(length/gap()-1));return}
   rise=cap(rise+(e.clientY-old.clientY)/Math.max(220,h*.48),view==='座舱'?-.55:.035,.86);
   turn((e.clientX-old.clientX)*Math.max(.008,6/w))
 };
 cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=e=>hold.delete(e.pointerId);
 cv.onwheel=e=>{e.preventDefault();zoom(scale*(Math.exp(e.deltaY*.001)-1))};
 const ro=new ResizeObserver(draw);ro.observe(host);
 function set(m){
   if(dead)return;
   if(model!==m){
     model?.group.removeFromParent();model=m;
     if(!m){draw();return}
     frame.add(m.group);f?.setup(m)
   }
   if(pet)shade.scale.set(m.petHeight*.88,m.petWidth*1.2,1);
   else shade.scale.set(m.hw*3.2,m.hl*2.75,1);
   run();draw()
 }
 function aim(t){
   pause();view=t;yaw=({'外观':.96,'车头':.27,'车尾':2.69,'侧面':1.57,'座舱':0,'正面':.34,'背面':2.66})[t]??.34;
   scale=t==='背面'?.88:1;rise=t==='侧面'?.12:t==='背面'?.69:pet?.145:.21;draw()
 }
 const api={set,aim,draw,turn,zoom,spin(){spin=!spin;run();return spin},
   quality(rich){r.setPixelRatio(rich?Math.min(2,Math.max(1.2,devicePixelRatio)):1);draw()},
   close(){dead=true;cancelAnimationFrame(raf);ro.disconnect();hold.clear();model?.group.removeFromParent();shade.material.dispose();shade.geometry.dispose();r.dispose();r.forceContextLoss();cv.remove()}
 };
 return api
}
