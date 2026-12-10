// 车壳三角面沿门洞边界精确裁切。输入/输出均为模型坐标，不依赖渲染器。
export function clipDoorPolygon(poly, axis, edge, keepGreater = true) {
  const out=[],distance=p=>(p[axis]-edge)*(keepGreater?1:-1);
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b),ia=da>=-1e-8,ib=db>=-1e-8;
    if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}
  return out;
}
export function splitDoorTriangle(triangle, bay) {
  let inside=triangle;const outside=[];
  for(const[axis,edge,greater]of[[2,bay.back,true],[2,bay.front,false],[1,bay.bottom,true]]){
    if(!inside.length)break;const cut=clipDoorPolygon(inside,axis,edge,!greater);if(cut.length>=3)outside.push(cut);inside=clipDoorPolygon(inside,axis,edge,greater);}
  return {inside:inside.length>=3?inside:[],outside};
}
export function polygonTriangles(poly) {const out=[];for(let i=1;i<poly.length-1;i++)out.push([poly[0],poly[i],poly[i+1]]);return out;}
export function surfaceBoundary(triangles) {
  const edges=new Map(),key=p=>p.map(v=>Math.round(v*1e5)).join(',');
  for(const t of triangles)for(let i=0;i<3;i++){const a=t[i],b=t[(i+1)%3],ka=key(a),kb=key(b),k=ka<kb?ka+'|'+kb:kb+'|'+ka;if(ka===kb)continue;const e=edges.get(k);if(e)e.n++;else edges.set(k,{a,b,n:1});}
  return [...edges.values()].filter(e=>e.n===1).map(e=>[e.a,e.b]);
}
