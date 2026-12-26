// 一个园区只计算一次本地视锥。同一模型的近景、远景各一个批次，按实际镜头筛选，
// 因而从过山车、滑翔翼、相机模式观看时，都不会误用玩家脚下的精度。
export function paradeBatches(T,root,mat){
  const batch=new T.LOD(), layers=[];
  const cameraPosition=new T.Vector3(),proj=new T.Matrix4(),inverse=new T.Matrix4(),frustum=new T.Frustum();
  const sphere=new T.Sphere(),basis=new T.Matrix4();
  batch.name='游园近远景';
  root.add(batch);
  function mesh(geo,label,count){
    const node=new T.InstancedMesh(geo,mat,count);
    node.name=label;
    node.frustumCulled=false;
    node.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.add(node);
    return node;
  }
  function add(label,model,rows,far,pose){
    const hi=mesh(model.geometry,label,rows.length);
    const lo=far&&mesh(far.geometry,label+' · 远景',rows.length);
    const boxes=model.geometry.boundingSphere.clone();
    if(far)boxes.union(far.geometry.boundingSphere);
    const records=rows.map(row=>({transform:pose(row,0).clone(),row}));
    const moving=records.filter(r=>r.row.move);
    const near= Math.max(0,model.lod);
    layers.push({hi,lo,near,records,boxes});
    records.forEach(({transform},i)=>hi.setMatrixAt(i,transform));
    if(lo)lo.count=0;
    if(moving.length)return t=>{
      for(const record of moving)record.transform.copy(pose(record.row,t))
    };
  }
  // THREE 渲染器会在收集子节点前对可见的 LOD 执行 update，背向镜头的不送进显卡。
  batch.update=function(camera){
    inverse.copy(batch.matrixWorld).invert();
    cameraPosition.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse);
    basis.multiplyMatrices(camera.matrixWorldInverse,batch.matrixWorld);
    proj.multiplyMatrices(camera.projectionMatrix,basis);
    frustum.setFromProjectionMatrix(proj);
    const zoom=camera.isPerspectiveCamera?Math.max(.67,Math.min(3.6,camera.projectionMatrix.elements[5]*.645)):1;
    for(const {hi,lo,near,records,boxes} of layers){
      hi.count=0;
      if(lo)lo.count=0;
      for(const {transform,row} of records){
        if(row.hidden)continue;
        sphere.copy(boxes).applyMatrix4(transform);
        if(!frustum.intersectsSphere(sphere))continue;
        const d=cameraPosition.distanceToSquared(sphere.center);
        const range=Math.min(1368,212+18*sphere.radius)*zoom;
        if(d>range*range)continue;
        // 两个阈值避免在临界距离来回切换。
        const r=near*zoom*(row.far?.927:1.073);
        row.far=lo&&d>r*r;
        const target=row.far?lo:hi;
        target.setMatrixAt(target.count++,transform);
      }
      hi.visible=hi.count>0;
      if(hi.visible)hi.instanceMatrix.needsUpdate=true;
      if(lo){lo.visible=lo.count>0;if(lo.visible)lo.instanceMatrix.needsUpdate=true}
    }
  };
  return add
}
