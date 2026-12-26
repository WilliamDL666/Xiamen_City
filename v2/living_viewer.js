// 商超和手机购物共用。只有点开时才创建独立渲染器，静止时不占用动画帧。
import * as T from 'three';
import {BY_ID,DEPARTMENTS,productArt} from './life_catalog.js?v=1012';
import {productModel} from './goods_models.js?v=1012';

let closeCurrent=null;
const carId=/^(paint_|wheel_|sticker_|spoiler_|aero_|carbon_|tyre_|brake_|lamp_matrix$|glow_|seat_bucket$|helm_club$|cabin_ice$|power_|stop_sport$|grip_sport$)/;
export const canView=id=>BY_ID.has(id)||carId.test(id)&&!!productArt(id);

const style=`
#xm-goods-viewer {padding:0;border:1px solid #f8e2bb;border-radius:26px;background:#fffcf5;
color:#263748;z-index:20000;pointer-events:auto;width:min(540px,92vw);margin:auto;box-shadow:0 18px 60px #17132038;
max-height:94dvh;overflow:auto;font:600 15px/1.5 "Microsoft YaHei",sans-serif}
#xm-goods-viewer::backdrop{background:#152138a6}
#xm-goods-viewer header,#xm-goods-viewer footer{display:flex;align-items:center;gap:9px;padding:14px 19px}
#xm-goods-viewer header div{flex:1}
#xm-goods-viewer strong{font-weight:900;font-size:22px;display:block}
#xm-goods-viewer small{color:#887051;font-size:13px}
#xm-goods-viewer button{cursor:pointer;min-width:35px;background:white;color:#374758;border:1px solid #ead4b2;
border-radius:12px;min-height:35px;font:700 15px/1.4 "Microsoft YaHei",sans-serif;padding:5px 9px;box-shadow:0 2px #f7deb5}
#xm-goods-viewer button:hover,#xm-goods-viewer button:focus-visible{outline:2px solid #f4853f}
#xm-goods-viewer .stage{height:clamp(176px,48dvh,414px);position:relative;touch-action:none;
background:radial-gradient(ellipse at 50% 45%,#fffdf6 0%,#fff0d3 83%);overflow:hidden}
#xm-goods-viewer .stage:before{content:'';width:59%;height:7%;background:radial-gradient(ellipse,#7f50283d,#b2885100 70%);position:absolute;bottom:4%;left:20%}
#xm-goods-viewer canvas{width:100%;height:100%;position:relative;cursor:grab;touch-action:none;display:block}
#xm-goods-viewer canvas:active{cursor:grabbing}
#xm-goods-viewer footer{justify-content:center;flex-wrap:wrap;padding:12px;gap:7px}
#xm-goods-viewer p{font-size:14px;font-weight:500;line-height:1.6;color:#65523b;margin:3px 19px 18px;text-align:center}
#xm-goods-viewer .close{font-size:22px;color:#a14914;background:#fff1d7;border-radius:50%;width:39px;height:39px;padding:0}
`;

export function openViewer(ctx,id) {
 const item=BY_ID.get(id)||ctx.life?.items?.()[id];
 if(!canView(id)||!item)return false;
 closeCurrent?.();
 const o=item.kind==='car'?{...item,dept:'car'}:item;
 const dlg=document.createElement('dialog');dlg.id='xm-goods-viewer';
 dlg.setAttribute('aria-labelledby','xm-goods-name');
 dlg.innerHTML='<style>'+style+'</style><header><div><small></small><strong id="xm-goods-name"></strong></div><button type="button" class="close" aria-label="关闭预览">×</button></header><div class="stage"></div><footer></footer><p></p>';
 dlg.querySelector('strong').textContent=o.n;
 dlg.querySelector('small').textContent=(o.dept==='car'?'车库配件':DEPARTMENTS.find(d=>d.id===o.dept)?.n+' · '+o.unit)+'　/　拖动旋转，滚轮缩放';
 dlg.querySelector('p').textContent=o.d;
 const stage=dlg.querySelector('.stage'),bar=dlg.querySelector('footer');
 const previous=document.activeElement;
 let renderer,scene,drag=null,observer,raf=0,dead=false;
 const listeners=new AbortController();
 function listen(el,ev,fn,opt={}){el.addEventListener(ev,fn,{...opt,signal:listeners.signal})}
 function close(){
   if(dead)return;
   dead=true;listeners.abort();observer?.disconnect();cancelAnimationFrame(raf);
   scene?.traverse(m=>{
     if(!m.isMesh)return;
     m.geometry.dispose();m.material.map?.dispose();m.material.dispose()
   });
   renderer?.dispose();renderer?.forceContextLoss();
   if(dlg.open)dlg.close();dlg.remove();closeCurrent=null;
   if(previous?.isConnected)previous.focus({preventScroll:true})
 }
 closeCurrent=close;
 if(document.pointerLockElement)document.exitPointerLock();
 document.body.append(dlg);
 dlg.showModal();
 listen(dlg.querySelector('button'),'click',close);
 listen(dlg,'close',close);
 listen(dlg,'cancel',e=>{e.preventDefault();close()});
 listen(dlg,'click',e=>{if(e.target===dlg){const b=dlg.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}});
 try{
   scene=new T.Scene();
   const {model,yaw,tilt}=productModel(o);scene.add(model);
   const cam=new T.OrthographicCamera(-2,2,2,-2,.01,100);
   const bounds=new T.Box3().setFromObject(model,true),size=bounds.getSize(new T.Vector3());
   model.position.copy(bounds.getCenter(new T.Vector3())).multiplyScalar(-1);
   const holder=new T.Group();holder.add(model);scene.add(holder);holder.scale.setScalar(3.1/Math.max(size.x,size.y,size.z));
   const sun=new T.DirectionalLight(0xfff0d5,2.25),rim=new T.DirectionalLight(0xd4f1ff,2.1);
   sun.position.set(-4,6,4);rim.position.set(3,3,-4);
   scene.add(new T.HemisphereLight(0xfff6f1,0xb5b3ce,1.75),sun,rim);
   renderer=new T.WebGLRenderer({alpha:true,antialias:true});
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));
   const canvas=renderer.domElement;stage.append(canvas);
   canvas.setAttribute('aria-label','拖动旋转'+o.n+'，滚轮调整大小');
   let a=yaw,b=tilt,z=1;
   function draw(){
     raf=0;if(dead)return;
     cam.position.set(8*Math.sin(a)*Math.cos(b),8*Math.sin(b),8*Math.cos(a)*Math.cos(b));
     cam.lookAt(0,0,0);cam.zoom=z;cam.updateProjectionMatrix();renderer.render(scene,cam);
   }
   function change(x=0,y=0,scale=1){
     a+=x;b=T.MathUtils.clamp(b+y,-1.46,1.46);z=T.MathUtils.clamp(z*scale,.5,3);
     if(!raf)raf=requestAnimationFrame(draw)
   }
   function sizeView(){
     const w=stage.clientWidth||384,h=stage.clientHeight||384;
     cam.left=-2*Math.max(1,w/h);cam.right=-cam.left;
     cam.top=2*Math.max(1,h/w);cam.bottom=-cam.top;
     renderer.setSize(w,h,false);change()
   }
   observer=new ResizeObserver(sizeView);observer.observe(stage);sizeView();
   listen(canvas,'pointerdown',e=>{if(e.button===0){drag=[e.clientX,e.clientY,e.pointerId];canvas.setPointerCapture(e.pointerId)}});
   listen(canvas,'pointermove',e=>{
     if(drag?.[2]!==e.pointerId)return;
     change((drag[0]-e.clientX)*.012,(e.clientY-drag[1])*.011);
     drag=[e.clientX,e.clientY,e.pointerId];
   });
   listen(canvas,'lostpointercapture',()=>drag=null);
   listen(canvas,'wheel',e=>{e.preventDefault();e.stopPropagation();change(0,0,Math.exp(-e.deltaY*.0012))},{passive:false});
   const reset=()=>{a=yaw;b=tilt;z=1;change()};
   const operations={'左转':()=>change(.56),'右转':()=>change(-.56),'−':()=>change(0,0,.83),'＋':()=>change(0,0,1.2),'复位':reset};
   for(const [label,fn] of Object.entries(operations)){
     const bt=document.createElement('button');bt.type='button';bt.textContent=label;
     bt.ariaLabel=label==='−'?'缩小':label==='＋'?'放大':label;
     listen(bt,'click',fn);bar.append(bt)
   }
   listen(window,'keydown',e=>{
     if(e.key==='Tab')return;
     e.stopImmediatePropagation();
     if(e.key==='Escape'){e.preventDefault();close()}
     else if(e.key==='ArrowLeft')change(.14);
     else if(e.key==='ArrowRight')change(-.14);
     else if(e.key==='ArrowUp')change(0,.1);
     else if(e.key==='ArrowDown')change(0,-.1);
   },{capture:true});
 }catch(e){close();console.error('商品预览未能打开',e);ctx.toast?.('暂时无法展示商品模型','请稍后重试');return false}
 return true
}
