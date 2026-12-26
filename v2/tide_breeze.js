// 花、叶取自当前街区的真实树实例。沿风轴漂移，离开原地后重新采样。
export function streetBreeze(ctx){
  const T=ctx.THREE,root=new T.Group(),seeds=[],dummy=new T.Object3D();
  root.name='鹭岛风物';ctx.scene.add(root);
  function populate(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.64,0,0,-.27,.13,-.34,.4,.04,-.25,.66,0,0,.31,.04,.3,-.27,.12,.29,0,-.12,0],3));
    g.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);g.computeVertexNormals();
    const buds=new T.InstancedMesh(g,new T.MeshLambertMaterial({side:T.DoubleSide}),120);
    buds.frustumCulled=false;root.add(buds);return buds;
  }
  const buds=populate(),tone=new T.Color(),flock=new T.Group();root.add(flock);
  const birds=[],ink=new T.MeshBasicMaterial({color:0x3f4a61,side:T.DoubleSide});
  function cut(v){
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));return g;
  }
  const wing=cut([0,0,0,.42,.11,.02,.8,.02,-.24,0,0,0,.8,.02,-.24,.3,.02,-.16]),
    body=cut([0,.05,.22,.09,0,-.18,-.09,0,-.18,0,.06,0,.06,0,-.25,-.06,0,-.25]);
  for(let i=0;i<9;i++){
    const obj=new T.Mesh(body,ink),a=new T.Mesh(wing,ink),b=new T.Mesh(wing,ink);
    b.scale.x=-1;obj.add(a,b);birds.push({obj,a,b});flock.add(obj);
  }
  let x0=Infinity,z0=0,scan=1,bx=0,bz=0,flight=-1,altitude=32;
  const sources=[];
  function fill(C){
    sources.length=0;x0=C.x;z0=C.z;
    for(const group of ctx.treeCrowns||[]){
      if(!group.parent||!group.visible||!group.parent.visible)continue;
      const a=group.instanceMatrix.array;
      for(let k=0;k<group.count;k++){
        const j=k*16,x=a[j+12],z=a[j+14];
        if(Math.abs(x-C.x)>26||Math.abs(z-C.z)>26||a[j+5]<.25)continue;
        sources.push({x,y:a[j+13],z,h:a[j+5]*5,pink:group.instanceColor?.array[k*3+2]>1});
      }
    }
    seeds.length=0;
    for(let j=0;j<Math.min(120,sources.length*10);j++)seeds.push(sources[j%sources.length]);
  }
  return function tick(dt,t,wind,night,storm){
    const C=ctx.camera.position,g=ctx.ground(C.x,C.z);
    root.visible=C.y<g+62&&C.y>g-2&&!ctx.avatar?.inside?.()&&!ctx.indoor?.state?.().on;
    if(!root.visible)return;
    if((scan-=dt)<0&&(Math.hypot(x0-C.x,z0-C.z)>9||!sources.length)){scan=1.2;fill(C)}
    let count=0;
    for(let i=0;i<seeds.length;i++){
      const s=seeds[i],phase=i*2.39996,p=(t*(.123+.014*(i%5)+.053*wind)+i*.618)%1,
        l=t*2+phase,r=1.9+.8*Math.sin(phase*5),pink=s.pink||i%5===1;
      const x=s.x+Math.cos(phase)*r+p*(4+wind*4)+Math.sin(l)*.55,z=s.z+Math.sin(phase)*r+Math.sin(l*.77)*.64+p*1.6;
      dummy.position.set(x,s.y+.17+(1-p)*s.h+Math.sin(l*1.7)*.17,z);
      dummy.rotation.set(l*1.6,phase+l*.34,.7*Math.cos(l*1.3));
      const k=.146*Math.min(1,p*7,(1-p)*12);
      dummy.scale.set(k*(pink?.74:1.15),k,k);dummy.updateMatrix();
      buds.setMatrixAt(count,dummy.matrix);
      buds.setColorAt(count++,tone.set(pink?(i%2?0xffb8c4:0xff8aaf):[0xd5cf55,0xffac40,0x95bf43,0xc47631][i%4]));
    }
    buds.count=count;buds.instanceMatrix.needsUpdate=true;if(buds.instanceColor)buds.instanceColor.needsUpdate=true;
    const cycle=t%39;
    flock.visible=!storm&&!night&&cycle<26;
    if(flock.visible){
      if(flight!==Math.floor(t/39)||Math.hypot(C.x-bx,C.z-bz)>270){
        bx=C.x;bz=C.z;altitude=Math.max(27,g+25);flight=Math.floor(t/39);
      }
      flock.scale.setScalar(Math.max(.001,Math.min(1,cycle*.6,(26-cycle)*.6)));
      flock.position.set(bx+Math.sin(t*.087)*33,altitude,bz+cycle*6-78);
      birds.forEach(({obj,a,b},i)=>{
        obj.position.set((i%2?1:-1)*i*1.4,Math.sin(t*.85+i)*1.27+i*.46,-i*2.3);
        obj.rotation.z=.16*Math.sin(i+t*1.3);
        a.rotation.z=.13+Math.sin(t*8.8+i*1.5)*(.4+.34*Math.sin(t*1.37+i));b.rotation.z=-a.rotation.z;
      });
    }
  };
}
