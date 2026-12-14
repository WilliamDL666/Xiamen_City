// 只切除门厅、门洞和房间内的部分。外墙的大三角形按平面分割，保留法线与纹理坐标。
export function carve(T,root,frame,boxes){
  root.updateWorldMatrix(true,true);
  const inv=frame.clone().invert();
  root.traverse(m=>{
    if(!m.isMesh||m.isInstancedMesh)return;
    const g=m.geometry,mat=inv.clone().multiply(m.matrixWorld),p=new T.Vector3();
    const entries=Object.entries(g.attributes),verts=[];
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mat);
      const a=[p.x,p.y,p.z];
      for(const [,buf] of entries)for(let j=0;j<buf.itemSize;j++)a.push(buf.getComponent(i,j));
      verts.push(a);
    }
    const index=g.index?.array,flat=[],idx=[],seen=new Map();
    let changed=false;
    function put(a){
      if(seen.has(a))return seen.get(a);
      const k=flat.length;flat.push(a);seen.set(a,k);return k;
    }
    function cut(poly,i){
      if(poly.length<3)return;
      if(i===boxes.length){
        for(let j=2;j<poly.length;j++)idx.push(put(poly[0]),put(poly[j-1]),put(poly[j]));
        return;
      }
      const box=boxes[i];
      for(let k=0;k<3;k++)if(poly.every(v=>v[k]<box[k])||poly.every(v=>v[k]>box[k+3]))return cut(poly,i+1);
      changed=true;
      for(let f=0;f<6&&poly.length>=3;f++){
        const axis=f%3,lim=box[f],sgn=f<3?1:-1;
        const outer=[],inner=[];
        let a=poly.at(-1),x=(a[axis]-lim)*sgn;
        for(const b of poly){
          const y=(b[axis]-lim)*sgn;
          if((x<0)!==(y<0)){
            const v=a.map((n,j)=>n+(b[j]-n)*x/(x-y));inner.push(v);outer.push(v);
          }
          (y<0?outer:inner).push(b);a=b;x=y;
        }
        cut(outer,i+1);poly=inner;
      }
    }
    const get=i=>verts[index?index[i]:i];
    for(let i=0;i<(index?.length??verts.length);i+=3)cut([get(i),get(i+1),get(i+2)],0);
    if(!changed)return;
    const geo=new T.BufferGeometry();let j=3;
    for(const [attr,buf] of entries){
      const a=new Float32Array(flat.length*buf.itemSize);
      for(let i=0;i<flat.length;i++)for(let k=0;k<buf.itemSize;k++)a[i*buf.itemSize+k]=flat[i][j+k];
      geo.setAttribute(attr,new T.BufferAttribute(a,buf.itemSize));j+=buf.itemSize;
    }
    geo.setIndex(idx);m.geometry=geo;
  });
}
