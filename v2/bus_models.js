import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clipDoorPolygon,polygonTriangles} from './door_geometry.js?v=1012';
// 复用已有公交车GLB，按门洞裁切右前车门；几何/材质跨车辆共享。
import {coachInside} from './finish_coach.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {illustrated,chassisShade,coachFinish} from './vehicle_ink.js?v=1012';
export async function loadBusModels(T,night={value:0}){
 const loader=new GLTFLoader(),sources=await Promise.all(['bus_city','bus_city_lo','bus_brt','bus_brt_lo'].map(k=>loader.loadAsync('../assets/cars/'+k+'.glb').then(g=>g.scene)));
 const templates=sources.map((source,index)=>{source.updateMatrixWorld(true);const off=index>=2?3:0,root=new T.Group(),doors=[];
  for(const z of [5.9+off,4.75+off]){const d=new T.Group();d.position.set(-1.24,0,z);root.add(d);doors.push(d);}
  source.traverse(o=>{if(!o.isMesh||index%2===0&&(/^i_seat/.test(o.material.name)||crafted&&/^(i_pole|c_bellows)/.test(o.material.name)))return;let g=o.geometry.clone().applyMatrix4(o.matrixWorld);if(g.index)g=g.toNonIndexed();const p=g.attributes.position,parts=[[],[],[]],material=o.material.clone();material.userData.noToy=true;if(material.userData.glass||/glass/.test(material.name)){material.transparent=true;material.opacity=.34;material.depthWrite=false;material.side=T.DoubleSide;}material.roughness=Math.max(.14,material.roughness||.4);
   if(illustrated)coachFinish(material,({c_body:1,c_body2:1,c_glass:3,c_headlight:4,c_taillight:5,c_rim:2,c_tire:8,c_frame:6})[material.name],night);
   const holes=[[[0,1.1,true],[2,-5.6-off,true],[2,5.6+off,false],[1,1.28,true],[1,2.68,false]],[[0,-1.1,false],[2,-5.6-off,true],[2,5.6+off,false],[1,1.28,true],[1,2.68,false]],[[2,5.8+off,true],[0,-1.08,true],[0,1.08,false],[1,1.04,true],[1,2.70,false]],[[2,-5.8-off,false],[0,-1.08,true],[0,1.08,false],[1,1.94,true],[1,2.70,false]]];
   // 旧外壳的腰线横贯整辆短车，长车折棚还有两块端板和十条金属箍。
   // 只剔除过道内部的面，门外壳、车身饰条、地板和车顶仍按原模型显示。
   if(crafted&&index%2===0){
     if(!off&&/^c_body/.test(material.name))
       holes.push([[0,-1.182,true],[0,1.182,false],[2,-5.8,true],[2,5.8,false],[1,.585,true],[1,1.44,false]]);
     if(off&&/^(c_body|c_trim)/.test(material.name))
       holes.push([[0,-1.094,true],[0,1.094,false],[2,-2.64,true],[2,-1.46,false],[1,.59,true],[1,2.675,false]]);
   }
   const isGlass=!!o.material.userData.glass||/glass/.test(o.material.name);
   const subtract=(poly,edges)=>{let inside=poly;const outside=[];for(const[a,e,gt]of edges){if(!inside.length)break;const cut=clipDoorPolygon(inside,a,e,!gt);if(cut.length>=3)outside.push(cut);inside=clipDoorPolygon(inside,a,e,gt);}return outside;};
   const edges=[[0,-1.10,false],[2,4.75+off,true],[2,5.9+off,false],[1,.42,true],[1,2.74,false]];
   for(let i=0;i<p.count;i+=3){let triangles=[[0,1,2].map(k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)])];if(index%2){parts[0].push(...triangles.flat(2));continue;}
    if(!isGlass)for(const hole of holes)triangles=triangles.flatMap(poly=>subtract(poly,hole)).flatMap(polygonTriangles);
    for(let inside of triangles){for(const[a,e,gt]of edges){if(!inside.length)break;const outside=clipDoorPolygon(inside,a,e,!gt);parts[0].push(...polygonTriangles(outside).flat(2));inside=clipDoorPolygon(inside,a,e,gt);}
    if(inside.length){parts[1].push(...polygonTriangles(clipDoorPolygon(inside,2,5.325+off,true)).flat(2));parts[2].push(...polygonTriangles(clipDoorPolygon(inside,2,5.325+off,false)).flat(2));}}}
   parts.forEach((array,i)=>{if(!array.length)return;const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(array,3));if(i)geometry.translate(1.24,0,i===1?-5.9-off:-4.75-off);geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,material);mesh.castShadow=index%2===0;mesh.receiveShadow=true;(i?doors[i-1]:root).add(mesh);});g.dispose();
  });if(index%2===0){const frameMat=new T.MeshStandardMaterial({color:'#26373b',roughness:.65});const coords=[],box=(x,y,z,w,h,d)=>{const g=new T.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);coords.push(...g.attributes.position.array);g.dispose();};for(const side of [-1,1]){for(let z=-5.6-off;z<=5.6+off;z+=1.22)box(side*1.26,1.98,z,.035,1.45,.055);for(const y of [1.29,2.68])box(side*1.26,y,0,.035,.055,11.2+off*2);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals();root.add(new T.Mesh(g,frameMat));}if(index%2===0){if(crafted)coachInside(root,off);else addCabin(T,root,off);if(illustrated)chassisShade(T,root,2.53,12+off*2);}root.userData.doorIndexes=doors.map(d=>root.children.indexOf(d));return root;});
 return {make(brt){const hi=templates[brt?2:0].clone(true),lo=templates[brt?3:1].clone(true);const doors=hi.userData.doorIndexes.map(i=>hi.children[i]);return {hi,lo,doors};}};
}
export function busLED(T,text){const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#171b18';g.fillRect(0,0,c.width,c.height);g.fillStyle='#ffcb60';g.font='bold 66px Microsoft YaHei';g.textAlign='center';g.fillText(text,512,88,980);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const m=new T.MeshBasicMaterial({map:tx,toneMapped:false});m.userData.noToy=true;return m;}

function addCabin(T,root,off){
 const seats=[],rails=[],red=[],color=(gs,c)=>{if(!gs.length)return;const mesh=new T.Mesh(mergeGeometries(gs.map(g=>{for(const key of Object.keys(g.attributes))if(!['position','normal'].includes(key))g.deleteAttribute(key);return g;})),new T.MeshStandardMaterial({color:c,roughness:.64,metalness:gs===rails?.35:0}));mesh.material.userData.noToy=true;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);gs.forEach(g=>g.dispose());};
 const box=(list,w,h,d,x,y,z)=>{const g=new RoundedBoxGeometry(w,h,d,1,.04);g.translate(x,y,z);list.push(g);};
 const bar=(a,b,r=.023)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),g=new T.CylinderGeometry(r,r,A.distanceTo(B),7).toNonIndexed();g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize()));g.translate(...A.add(B).multiplyScalar(.5).toArray());rails.push(g);};
 for(let z=-4.7-off;z<3.8+off;z+=.95)for(const side of [-1,1]){const x=side*.78;box(seats,.7,.16,.64,x,.93,z);const verts=[],put=(a,b,c)=>verts.push(...a,...b,...c),point=(u,t,back)=>[x+(u-.5)*.7,1.02+t*.53,z-.28+Math.sin(t*Math.PI)*.11+Math.sin(u*Math.PI)*.055+back];
 for(let j=0;j<7;j++)for(let i=0;i<4;i++){const u=i/4,v=(i+1)/4,t=j/7,q=(j+1)/7;for(const back of [0,-.08]){const a=point(u,t,back),b=point(v,t,back),c=point(v,q,back),d=point(u,q,back);if(back){put(a,c,b);put(a,d,c);}else{put(a,b,c);put(a,c,d);}}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals();seats.push(g);for(const arm of [-1,1])bar([x+arm*.32,1.05,z-.2],[x+arm*.32,1.13,z+.25],.026);}
 for(const side of [-1,1]){bar([side*.4,2.44,-5-off],[side*.4,2.44,5+off]);for(let z=-4-off;z<4+off;z+=1.7){bar([side*.4,2.44,z],[side*.4,2.18,z],.013);const loop=new T.TorusGeometry(.085,.015,5,12).toNonIndexed();loop.translate(side*.4,2.10,z);rails.push(loop);}}
 for(const z of [-3-off,0,3+off]){bar([-.4,.62,z],[-.4,2.44,z]);bar([.4,.62,z],[.4,2.44,z]);bar([-.4,2.44,z],[.4,2.44,z]);}
 box(red,.12,.22,.08,.4,1.55,3+off+.03);color(seats,'#3686af');color(rails,'#ddb957');color(red,'#d44c3c');
}
