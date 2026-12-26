// 真车门共用细节：基于原曲面与玻璃边界，内把手/扶手/储物袋/喇叭/锁扣都跟门移动。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {surfaceBoundary, polygonTriangles} from './door_geometry.js?v=1012';
export function doorMesh(T,triangles,mat,parent,name='door_surface') {
  if(!triangles.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(triangles.flat(2),3));g.computeVertexNormals();const o=new T.Mesh(g,mat);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
export function thickenDoor(T,triangles,outer,inner,parent,side) {
  doorMesh(T,triangles,outer,parent,'door_outer_curve');const inward=p=>[p[0]-side*.045,p[1],p[2]];
  doorMesh(T,triangles.map(t=>[...t].reverse().map(inward)),inner,parent,'door_inner_curve');
  const edge=[];for(const[a,b]of surfaceBoundary(triangles)){const c=inward(b),d=inward(a);edge.push([a,b,c],[a,c,d]);}doorMesh(T,edge,outer,parent,'door_hem');
}
export function doorFrame(T,edges,mat,parent,r=.014) {
  const gs=edges.filter(([a,b])=>new T.Vector3(...a).distanceTo(new T.Vector3(...b))>.006).map(([a,b])=>new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...a),new T.Vector3(...b)),1,r,5,false));
  if(!gs.length)return;const g=mergeGeometries(gs),o=new T.Mesh(g,mat);for(const x of gs)x.dispose();o.name='door_window_frame';o.castShadow=true;parent.add(o);
}
// 同一扇门内静态小件按材质和属性合批，铰链仍是独立节点。
function compactDoor(T,door) {
  door.updateWorldMatrix(true,true);const inv=door.matrixWorld.clone().invert(),bins=new Map();
  door.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.morphTargetInfluences||Array.isArray(o.material))return;const signature=Object.entries(o.geometry.attributes).map(([k,a])=>k+':'+a.itemSize).sort().join(','),key=o.material.uuid+':'+signature+':'+!!o.geometry.index;
    const list=bins.get(key)||[];list.push(o);bins.set(key,list);});
  for(const list of bins.values()){if(list.length<2)continue;const gs=list.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))),g=mergeGeometries(gs);for(const a of gs)a.dispose();if(!g)continue;const o=new T.Mesh(g,list[0].material);o.name=door.name+'__'+list[0].material.name;o.castShadow=list.some(o=>o.castShadow);o.receiveShadow=list.some(o=>o.receiveShadow);for(const a of list)a.removeFromParent();door.add(o);}
}
export function detailVehicleDoors(T,model,car) {
  if(car.moto||car.bike||model.group.userData.doorDetail)return;model.group.userData.doorDetail=true;
  const material=(name,color)=>{const m=new T.MeshStandardMaterial({color,roughness:.78});m.name=name;m.userData.toy=true;return m;};
  const trim=material('i_door_soft','#4b5054'),black=material('i_door_rubber','#242b2e'),metal=material('i_door_handle','#aab2b5');metal.metalness=.45;
  model.group.updateMatrixWorld(true);
  for(const[key,door]of Object.entries(model.doors||{})){
    const inv=door.matrixWorld.clone().invert(),body=[],windows=[];
    door.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(Array.isArray(m))return;const pos=o.geometry.attributes.position,idx=o.geometry.index,mt=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),points=[];
      for(let i=0;i<pos.count;i++)points.push(new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mt).toArray());
      if(m.userData.glass||/glass/.test(m.name)){for(let i=0;i<(idx?.count||pos.count);i+=3)windows.push([0,1,2].map(k=>points[idx?idx.getX(i+k):i+k]));}
      else if(/c_body|outer_curve/.test(m.name+' '+o.name))body.push(...points);});
    if(!body.length)continue;const bounds=new T.Box3().setFromPoints(body.map(p=>new T.Vector3(...p))),size=bounds.getSize(new T.Vector3()),side=key.endsWith('l')?1:-1,bottom=bounds.min.y,back=bounds.min.z,front=bounds.max.z;
    // 敞篷车使用正常无框侧窗；玻璃固定在门上，保留敞篷开口。
    if(!windows.length&&car.id==='convert'){
      const top=bounds.max.y,za=back+size.z*.08,zb=front-size.z*.12,x=(bounds.min.x+bounds.max.x)/2-side*.02,poly=[[x,top-.035,za],[x,top-.035,zb],[x-side*.025,top+.19,zb-.10],[x-side*.025,top+.19,za+.04]],pm=new T.MeshStandardMaterial({color:'#97b5bd',transparent:true,opacity:.38,roughness:.15,side:T.DoubleSide,depthWrite:false});pm.name='c_glass';pm.userData.glass=true;pm.userData.toy=true;doorMesh(T,[...polygonTriangles(poly)],pm,door,'door_frameless_glass');windows.push(...polygonTriangles(poly));model.glass.push(pm);
    }
    const glassBottom=windows.length?Math.min(...windows.flat().map(p=>p[1])):bounds.max.y,belt=Math.min(bounds.max.y,glassBottom),height=Math.max(.25,belt-bottom),length=Math.max(.3,front-back),bins=new Map();
    const xAt=(y,z)=>{let best=Infinity,x=0;for(const p of body){const score=(p[1]-y)**2+(p[2]-z)**2;if(score<best){best=score;x=p[0];}}return x;};
    const box=(m,y,z,w,h,d,inset)=>{const g=new T.BoxGeometry(w,h,d);g.translate(xAt(y,z)-side*inset,y,z);(bins.get(m)||bins.set(m,[]).get(m)).push(g);};
    const mid=(front+back)/2,arm=bottom+height*.67;
    box(trim,arm,mid,.075,.065,length*.42,.075);box(black,arm+.04,mid+length*.12,.035,.012,.10,.09);
    box(black,bottom+height*.2,mid,.035,height*.20,length*.45,.059);box(trim,bottom+height*.14,mid,.065,.035,length*.48,.075);
    if(car.glb!=='car_gulf_gt'){
      box(black,belt-.12,back+length*.24,.025,.065,.20,-.015);box(metal,belt-.115,back+length*.24,.045,.025,.145,-.033);
    }
    box(metal,arm+.10,mid+length*.22,.055,.022,.11,.085);box(metal,bottom+height*.48,back+.035,.04,.09,.035,.027);
    for(const y of [bottom+.10,belt-.075]){const g=new T.CylinderGeometry(.025,.025,.075,8);g.translate(xAt(y,front)-side*(car.glb==='car_gulf_gt'?.068:.025),y,front-.025);(bins.get(metal)||bins.set(metal,[]).get(metal)).push(g);}
    const sy=bottom+height*.30,sz=front-length*.22,speaker=new T.CylinderGeometry(Math.min(.065,height*.16),Math.min(.065,height*.16),.012,12);speaker.rotateZ(Math.PI/2);speaker.translate(xAt(sy,sz)-side*.09,sy,sz);(bins.get(black)||bins.set(black,[]).get(black)).push(speaker);
    for(const[m,gs]of bins){const o=new T.Mesh(mergeGeometries(gs),m);for(const g of gs)g.dispose();o.name='door_inner_details';o.userData.doorDetail=true;o.castShadow=true;door.add(o);}
    // 实际窗片边界上的橡胶压条，不另放一块假玻璃。
    if(windows.length)doorFrame(T,surfaceBoundary(windows),black,door,.008);
    compactDoor(T,door);
    // 交给上下车动作的锚点。坐标与上面的金属拉手、窗台和门衬共用门铰链局部空间。
    const zy=back+length*.24,gy=belt-(car.glb==='car_gulf_gt'?.046:.115),tailZ=back+.07;
    door.userData.handhold={
      outside:[xAt(gy,zy)+side*.047,gy,zy],
      rim:[xAt(belt-.054,tailZ)-side*.016,belt-.033,tailZ],
      pull:[xAt(arm,mid)-side*.097,arm+.044,mid],
      end:back
    };
    door.userData.trueDoor={curve:true,inner:true,window:windows.length>0,handle:true,sample:[xAt(bottom+height*.5,mid),bottom+height*.5,mid]};
  }
}
