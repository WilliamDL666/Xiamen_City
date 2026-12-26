// 仅在既有步行线铺设园路、老城巷道。不切车道、不削坡，不改变寻路与碰撞。
// 中线和取舍依据在 tools/v2/refine_lanes.mjs。材质、夜间灯光、远近剔除沿用全城铺装池。
import {line, nearest, sweep, paveGeo, paveMat, tuftGeo, tuftMat} from './path_kit.js?v=1012';

const W=1.35,H=.054;
export function prep(D){
  const P=line(D.line,.84),end=P.at(-1).u;
  const find=nearest(P,W+.3);
  for(const p of P){
    // 接回旧砖面时横铺一排收口石，不在路口竖起路缘。
    p.f=Math.min(1,.5+Math.min(p.u,end-p.u)/5);
  }
  return {P,end,find};
}

function* pave({THREE:T,ctx,ground,ink},L,park){
  const {P,end,find}=L,g=new T.Group(),hit={};
  const acc={pos:[],nrm:[],puv:[],part:[],fa:[],ix:[]};
  // 花岗岩错缝主板、烧面小料石滚边、略高的路缘。每块断面共享采样高度。
  const edge=park?.082:.064,parts=[
    [-W,-.08,-W,edge,1],[-W,edge,-1.22,edge,1],[-1.22,edge,-1.22,H,1],
    [-1.22,H,-1.07,H,7],[-1.07,H,1.07,H,park?0:7,4],[1.07,H,1.22,H,7],
    [1.22,H,1.22,edge,1],[1.22,edge,W,edge,1],[W,edge,W,-.08,1]
  ];
  const cache=new Map();
  function sample(x,z){
    const key=Math.round(x*1e3)*33554432+Math.round(z*1e3);
    let h=cache.get(key);
    if(h===undefined){h=ground(x,z);cache.set(key,h);}
    return h;
  }
  for(let i=0;i<P.length-1;i+=32){
    const slice=P.slice(i,i+33);
    sweep(slice,parts,sample,acc);
    yield;
  }
  const stone=new T.Mesh(paveGeo(T,acc),paveMat(ctx,ink,{value:W}));
  stone.name='园路石板与收边';stone.receiveShadow=true;g.add(stone);
  if(park){
    const tufts=[[],[]],q=new T.Object3D(),col=new T.Color();
    for(let i=4;i<P.length-4;i++){
      const {x,z,nx,nz}=P[i];
      for(const side of [-1,1]){
        // 用世界坐标确定种植点，离开再回来不跳动。
        const n=Math.sin(x*2.57+z*.87+side*1.4);
        if(n<.04)continue;
        const v=side*(W+.09+.37*n),a=x+nx*v,b=z+nz*v;
        tufts[+(n>.953)].push([a,sample(a,b),b,n]);
      }
    }
    yield;
    const mat=tuftMat(ctx);
    for(const [j,points] of tufts.entries()){
      if(!points.length)continue;
      const im=new T.InstancedMesh(tuftGeo(T,!!j),mat,points.length);
      im.name=j?'小花':'草丛';
      points.forEach(([x,y,z,n],i)=>{
        q.position.set(x,y,z);q.rotation.y=x+z;q.scale.setScalar(.72+.42*n);q.updateMatrix();
        im.setMatrixAt(i,q.matrix);im.setColorAt(i,col.set(j?['#ffc9a1','#fff6db','#fc86ae'][i%3]:'#e6ffd0'));
      });
      g.add(im);
    }
  }
  return {g,obs:[],benches:[],floor(x,z){
    const p=find(x,z,hit);
    if(!p||p.u<0||p.u>end||Math.abs(p.v)>W)return null;
    return ground(x,z)+(Math.abs(p.v)>1.22?edge:H);
  }};
}
export const buildPark=(E,L)=>pave(E,L,true);
export const buildLane=(E,L)=>pave(E,L,false);
