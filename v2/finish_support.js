// 城市高架的近景柱脚。共用一套回转截面和顶点色，按街区实例化，远处只画原桥身。
export function detailSupports(ctx,cols,farTiles){
  const {THREE:T,scene,ground}=ctx;
  const cells=new Map(),index=new Map();
  for(const [x,z,y0,top,r] of cols){
    const y=ground(x,z);
    if(y<=.45||top-y<1.62)continue;
    const radius=r*1.15;
    ctx.addObs?.(x,z,radius,top-y);
    for(let a=Math.floor((x-radius-.32)/12);a<=Math.floor((x+radius+.32)/12);a++){
      for(let b=Math.floor((z-radius-.32)/12);b<=Math.floor((z+radius+.32)/12);b++){
        const key=a*100000+b;
        if(!index.has(key))index.set(key,[]);
        index.get(key).push([x,z,y,top,radius]);
      }
    }
    if(top-y<2.52)continue;
    const key=Math.floor(x/280)*100000+Math.floor(z/280);
    if(!cells.has(key))cells.set(key,[]);
    const radiusAtGround=1+.15*(top-1-y)/Math.max(.5,top-1-y0);
    cells.get(key).push([x,y,z,r*radiusAtGround]);
  }
  ctx.supportAt=(x,z,y)=>{
    const rows=index.get(Math.floor(x/12)*100000+Math.floor(z/12));
    if(!rows)return false;
    for(const [a,b,low,high,r] of rows)if(y>=low-.25&&y<high&&(x-a)**2+(z-b)**2<(r+.3)**2)return true;
    return false;
  };
  // 深色防撞套、倒角、两道反光条、压边。底部略沉进路肩，防止坡面露缝。
  const profile=[
    [1.078,-.24,0x505c6a],[1.078,.17,0x637384],[1.036,.23,0xa7b0af],
    [1.019,.25,0x627589],[1.019,.49,0x586e80],[1.026,.51,0xfac871],
    [1.026,.58,0xffcf80],[1.019,.60,0x4a606f],[1.019,.91,0x4a6071],
    [1.026,.93,0xffd083],[1.026,1.00,0xeebc67],[1.019,1.02,0x607282],
    [1.019,1.16,0x6c7882],[1.028,1.18,0xa1a9b0],[1.028,1.23,0xabb7bf],
    [.963,1.26,0xb8babb]
  ];
  const geo=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),12);
  const colors=[],col=new T.Color(),group=new T.Group(),matrix=new T.Matrix4();
  for(let k=0;k<=12;k++)for(const [,,c] of profile){
    col.setHex(c);colors.push(col.r,col.g,col.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});mat.userData.toy=true;
  group.name='高架 · 防撞套与反光条';
  for(const list of cells.values()){
    const mesh=new T.InstancedMesh(geo,mat,list.length);
    list.forEach(([x,y,z,r],i)=>mesh.setMatrixAt(i,matrix.makeScale(r,1,r).setPosition(x,y,z)));
    group.add(mesh);
  }
  scene.add(group);farTiles(group,182);
}
