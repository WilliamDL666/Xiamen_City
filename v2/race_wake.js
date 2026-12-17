// 在道路空间里保留约 0.3 秒的真实车尾轨迹，弯道时弯向刚驶过的位置。
// 两侧灯芯、晕光和两道底灯合用一个网格，原地更新，倒车 / 回正后不连过整条赛道。
import * as T from 'three';
export function raceWake(root,car){
  if(new URLSearchParams(location.search).has('oldpv976'))return ()=>{};
  const N=19,dt=1/60,lanes=6;
  const store=[],verts=new Float32Array(N*lanes*6),rgba=new Float32Array(N*lanes*8),ix=[];
  const red=[1.00,.078,.026],amber=[1,.33,.085],aqua=[.03,.69,1];
  for(let l=0;l<lanes;l++){
    for(let i=0;i<N-1;i++){const k=(l*N+i)*2;ix.push(k,k+1,k+2,k+1,k+2,k+3)}
  }
  const geo=new T.BufferGeometry(),attr=(a,n)=>new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attr(verts,3));geo.setAttribute('color',attr(rgba,4));geo.setIndex(ix);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
  material.forceSinglePass=true;
  const mesh=new T.Mesh(geo,material);
  mesh.name='氮气 · 双尾灯余辉';mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);
  let elapsed=0,prev=null;
  for(let i=0;i<N;i++)store.push(new T.Vector3());
  const mid=new T.Vector3(),side=new T.Vector3(),pos=new T.Vector3();
  let size=0;
  return (S,m,delta)=>{
    const speed=T.MathUtils.smoothstep(m.v,13,41);
    if(speed<.001||delta>.19){size=0;prev=null;mesh.visible=false;return}
    const sn=Math.sin(S.yaw),co=Math.cos(S.yaw);
    mid.set(S.x-sn*car.hl,S.y+Math.sin(S.pitch||0)*car.hl,S.z-co*car.hl);
    if(!prev||prev.distanceToSquared(mid)>16*16){
      prev=mid.clone();elapsed=0;size=0;
    }
    elapsed+=delta;
    while(elapsed>=dt){
      elapsed-=dt;
      const s=store.pop();s.copy(mid).lerp(prev,elapsed/Math.max(.00001,delta));
      store.unshift(s);size=Math.min(size+1,N);
    }
    prev.copy(mid);
    mesh.visible=size>2;
    if(!mesh.visible)return;
    const boost=m.boost||0;
    for(let i=0;i<N;i++){
      const w=i/(N-1),taper=(1-w)*(1-w);
      const p=i===0?mid:store[Math.min(i-1,size-1)];
      const q=store[Math.min(i+1,size-1)];
      if(i>0&&p.distanceToSquared(q)>.0001)side.set(p.z-q.z,0,q.x-p.x).normalize();
      else side.set(co,0,-sn);
      for(let l=0;l<lanes;l++){
        const type=l>>1,sign=l%2?1:-1;
        const height=type===2?.085:car.h*.58;
        const rad=type===2?.087:type===1?.016:.072;
        const intensity=[.23,.88,.57][type]*speed*taper*(type===2?boost:.18+.7*boost+.25*Number(m.brake));
        const tint=type===2?aqua:type===1?amber:red;
        for(let j=0;j<2;j++){
          const k=(l*N+i)*2+j,v=(j?1:-1)*rad*(1-.69*w);
          pos.copy(p).addScaledVector(side,sign*(type===2?car.hw*.84+v:car.hw*.564));
          geo.attributes.position.setXYZ(k,pos.x,pos.y+height+(type===2?0:v),pos.z);
          geo.attributes.color.setXYZW(k,tint[0],tint[1],tint[2],intensity);
        }
      }
    }
    geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;
  };
}
