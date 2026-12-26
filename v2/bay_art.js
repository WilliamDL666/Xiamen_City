// 近景与城市分层绘制，保持窗外和真实海岸同步。静态细节按形状合批。
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export function release(g){
  const all=new Set();
  g.traverse(o=>{
    if(o.isInstancedMesh)all.add(o);
    if(o.geometry)all.add(o.geometry);
    for(const m of [o.material].flat())if(m){all.add(m);if(m.map)all.add(m.map)}
  });
  for(const o of all)o.dispose?.();
  g.removeFromParent();
}
export function art(T,scene){
 const G=(p=scene,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 const geometries=new Map(),mats=new Map();
 const form=(k,f)=>{if(!geometries.has(k))geometries.set(k,f());return geometries.get(k)};
 function mesh(g,geo,c,x,y,z,w=1,h=1,d=1){
   if(!c.isMaterial&&!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));
   const m=new T.Mesh(geo,c.isMaterial?c:mats.get(c));g.add(m);
   m.scale.set(w,h,d);m.position.set(x,y,z);return m;
 }
 const box=(g,c,...v)=>mesh(g,form('b',()=>new T.BoxGeometry()),c,...v);
 const puff=(g,c,...v)=>mesh(g,form('s',()=>new T.SphereGeometry(.5,16,10)),c,...v);
 const disc=(g,c,x,y,z,w,h,d=w)=>mesh(g,form('c',()=>new T.CylinderGeometry(.5,.5,1,28)),c,x,y,z,w,h,d);
 const ring=(g,c,x,y,z,r,t)=>mesh(g,form(r+'r'+t,()=>new T.TorusGeometry(r,t,7,40)),c,x,y,z);
 const up=new T.Vector3(0,1,0),u=new T.Vector3();
 function rod(g,c,x,y,z,a,b,d,r,t=1){
   u.set(a-x,b-y,d-z);
   const m=mesh(g,form('l'+t,()=>new T.CylinderGeometry(t,1,1,8)),c,(x+a)*.5,(y+b)*.5,(z+d)*.5,r,u.length(),r);
   m.quaternion.setFromUnitVectors(up,u.normalize());return m;
 }
 function map(w,h,f){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;f(canvas.getContext('2d'),w,h);
   const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
 }
 function label(g,word,x,y,z,w,h,bg='#126558',color='#fff5d7'){
   const t=map(768,Math.round(768*h/w),(k,W,H)=>{
     k.fillStyle=bg;k.fillRect(0,0,W,H);k.fillStyle=color;k.textAlign='center';k.textBaseline='middle';
     k.font='900 '+Math.floor(H*.58)+'px "Microsoft YaHei",sans-serif';k.fillText(word,W/2,H*.53,W*.91);
   });
   return mesh(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false}),x,y,z);
 }
 const shadowMap=()=>form('soft',()=>map(128,128,k=>{
   const g=k.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#100920ba');g.addColorStop(.62,'#1b142d77');g.addColorStop(1,'#33283100');k.fillStyle=g;k.fillRect(0,0,128,128);
 }));
 function shade(g,x,y,z,w,d,opacity=.55){
   const m=mesh(g,form('q',()=>new T.PlaneGeometry()),new T.MeshBasicMaterial({map:shadowMap(),depthWrite:false,transparent:true,opacity}),x,y,z,w,d,1);
   m.rotation.x=-Math.PI/2;return m;
 }
 function batch(g){
   g.updateWorldMatrix(true,true);
   const inv=g.matrixWorld.clone().invert(),bins=new Map();
   g.traverse(o=>{
     if(!o.isMesh||o.isInstancedMesh||o.material.map||o.material.transparent||o.material.isShaderMaterial)return;
     const key=o.geometry.uuid+(o.material.isMeshStandardMaterial?'-std':o.material.uuid);
     if(!bins.has(key))bins.set(key,[]);bins.get(key).push(o);
   });
   for(const a of bins.values()){
     if(a.length<3)continue;
     const tint=a[0].material.isMeshStandardMaterial;
     const m=new T.InstancedMesh(a[0].geometry,tint?new T.MeshStandardMaterial({roughness:.72}):a[0].material,a.length);
     a.forEach((o,i)=>{m.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(tint)m.setColorAt(i,o.material.color);o.removeFromParent()});
     g.add(m);
   }
   return g;
 }
 function plant(g,x,y,z,s=1,color=0xeac8a5){
   const p=G(g,x,y,z);p.scale.setScalar(s);shade(p,0,.008,0,1,1);
   disc(p,color,0,.21,0,.46,.4);disc(p,0xffefd6,0,.41,0,.5,.07);disc(p,0x704838,0,.45,0,.44,.03);
   for(let i=0;i<11;i++){
     const a=i*2.4,h=1.03+Math.sin(i*3.7)*.25,r=i*.036,u=Math.sin(a),v=Math.cos(a);
     rod(p,0x308660,0,.44,0,u*r,h,v*r,.013);
     puff(p,[0x318769,0x76aa58,0x166755][i%3],u*r,h,v*r,.2,.49,.068).rotation.set(.4+i*.075,a,0,'YXZ');
   }
 }
 function light(ambient=1.86,power=2.2){
   const sky=new T.HemisphereLight(0xfff6ed,0xded3eb,ambient),sun=new T.DirectionalLight(0xffe3c0,power);
   sun.position.set(-4,7,-4);scene.add(sky,sun);return {sky,sun};
 }
 return {G,mesh,rod,box,puff,ring,disc,map,shade,label,batch,plant,light};
}
