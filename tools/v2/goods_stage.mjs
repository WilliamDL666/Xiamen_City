import * as T from 'three';
import {productModel} from '/models';
const {sin,cos}=Math,V=(...v)=>new T.Vector3(...v);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.setSize(768,768);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const canvas=document.createElement('canvas'),ink=canvas.getContext('2d');canvas.width=canvas.height=384;
const sc=new T.Scene(),cam=new T.OrthographicCamera(-2,2,2,-2,.01,100);
const light=new T.DirectionalLight(0xfff0d5,2.25);
light.position.set(-4,6,4);light.castShadow=true;
Object.assign(light.shadow.camera,{left:-2.6,right:2.6,bottom:-2.6,top:2.6,near:.1,far:30});
light.shadow.camera.updateProjectionMatrix();
light.shadow.mapSize.set(1024,1024);light.shadow.normalBias=.009;light.shadow.bias=-.00035;
const rimlight=new T.DirectionalLight(0xd4f1ff,2.1);rimlight.position.set(3,3,-4);
sc.add(new T.HemisphereLight('#fff6f1','#b5b3ce',1.75),light,rimlight);

export function draw(o){
 const {model:g,yaw,tilt}=productModel(o);sc.add(g);
 const bb=new T.Box3().setFromObject(g,true),center=bb.getCenter(V());
 g.position.copy(center.multiplyScalar(-1));
 cam.position.set(8*sin(yaw)*cos(tilt),8*sin(tilt),8*cos(yaw)*cos(tilt));
 cam.lookAt(0,0,0);
 cam.zoom=1;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);g.updateMatrixWorld(true);
 const win=new T.Box3(),tmp=V();
 for(const m of g.children){
   const verts=m.geometry.attributes.position;
   for(let i=0;i<verts.count;i++)win.expandByPoint(tmp.fromBufferAttribute(verts,i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse))
 }
 const sz=win.getSize(V()),ctr=win.getCenter(V()); cam.translateX(ctr.x);cam.translateY(ctr.y);
 cam.zoom=3.56/Math.max(sz.x,sz.y);cam.updateProjectionMatrix();
 renderer.render(sc,cam);
 ink.clearRect(0,0,384,384);
 ink.save();ink.translate(192,192+sz.y*48*cam.zoom-3);ink.scale(sz.x*48*cam.zoom,19);
 const shade=ink.createRadialGradient(0,0,0,0,0,1);shade.addColorStop(0,'#49332950');shade.addColorStop(1,'#53352800');ink.fillStyle=shade;ink.fillRect(-1,-1,2,2);ink.restore();
 ink.imageSmoothingQuality='high';ink.drawImage(renderer.domElement,0,0,384,384);
 sc.remove(g);
 for(const m of g.children){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}
 return canvas.toDataURL('image/webp',.944);
}