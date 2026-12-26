// 直接复用当前地块的湖泊多边形，保留湖心岛、亲水平台和穿湖桥面。
// 山地水面来自 ridge.js 修正过的分块数据，城区另有未加载分块时的岸线后备。
import {swanLake,lilyPond} from './wuyuan_wetland_data.js?v=1012';
export function inlandSurface(ctx,shore=ctx.shore,index){
  if(new URLSearchParams(location.search).has('oldswim'))return ()=>null;
  const size=ctx.W.chunk,cache=new WeakMap();
  function contains(rings,x,z){
    let box=cache.get(rings);
    if(!box){
      let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;
      for(const [u,v]of rings[0]){a=Math.min(a,u);b=Math.min(b,v);c=Math.max(c,u);d=Math.max(d,v)}
      box=[a,b,c,d];cache.set(rings,box);
    }
    return x>=box[0]&&z>=box[1]&&x<=box[2]&&z<=box[3]&&shore.pip(rings,x,z);
  }
  const wetland=[[swanLake],[lilyPond]];
  return (x,z)=>{
    if(z< -7960){
      if(ctx.wetland&&x>7770&&x<8780&&z> -8840&&wetland.some(r=>contains(r,x,z)))return .25;
      return null;
    }
    const tile=ctx.city.CK.get(Math.floor(x/size)+','+Math.floor(z/size))?.d;
    if(tile?.water){
      for(const [y,r] of tile.water)if(contains(r,x,z))return y<3?Math.min(y,1.4):y;
      return null;
    }
    const e=index?.get(Math.floor(x/20)+','+Math.floor(z/20));
    if(e?.lake>=0)return shore.lakes[e.lake][0];
    if(e)for(const o of e.s)if(!o.c&&contains(shore.lakes[o.li][1],x,z))return shore.lakes[o.li][0];
    return null;
  };
}

// 划臂落水后弧形波纹留在原处渐淡，避免整圈跟着玩家移动。所有波纹合并一批绘制。
export function lakeRipples({THREE:T,scene,U}){
  const n=16, step=23, waves=[];
  let mesh,pos,rgba,last=-1,prev=0,side=1;
  function build(){
    const g=new T.BufferGeometry(),ix=[];
    pos=new T.BufferAttribute(new Float32Array(n*step*2*3),3).setUsage(T.DynamicDrawUsage);
    rgba=new T.BufferAttribute(new Float32Array(n*step*2*4),4).setUsage(T.DynamicDrawUsage);
    for(let j=0;j<n;j++)for(let i=0;i<step-1;i++){
      const a=2*(j*step+i);ix.push(a,a+2,a+1,a+1,a+2,a+3);
    }
    g.setAttribute('position',pos);g.setAttribute('color',rgba);g.setIndex(ix);
    mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
    mesh.frustumCulled=false;mesh.name='湖水 · 划臂与入水涟漪';scene.add(mesh);
  }
  return (person,state,t)=>{
    if(!person||!state.inland||!state.active){
      if(mesh)mesh.visible=false;last=-1;waves.length=0;return;
    }
    if(!mesh)build();
    if(t<prev){waves.length=0;last=-1;}prev=t;
    const h=state.heading,f=state.stroke;
    if(last<0||t-last>.57-f*.34){
      const splash=last<0;last=t;
      for(let i=0;i<(splash?5:2);i++){
        const d=splash?0:side*(.125+.29*f);
        const x=person.x+d*Math.cos(h),z=person.z-d*Math.sin(h);
        const a=splash?1.2566*i:h+side*(1.29+.48*f)+.31*Math.sin(11*t+i);
        waves.push({x,z,a,t:t-i*.057,amp:splash?1.24:.52+f*.49,span:splash?1.16:1.65-.49*f,seed:7*i+22*t});
      }
      side*=-1;
    }
    while(waves.length&&(t-waves[0].t>1.39||waves.length>n))waves.shift();
    let cursor=0;
    for(const w of waves){
      const age=Math.max(0,(t-w.t)/1.39),r=.15+w.amp*(1.39*age-.48*age*age);
      const alpha=.79*Math.min(1,age*19)*(1-age)**1.7*(1-.5*U.uNight.value);
      for(let j=0;j<step;j++){
        const u=j/(step-1),angle=w.a+(u-.5)*w.span;
        const dx=Math.sin(angle),dz=Math.cos(angle),k=Math.sin(u*Math.PI);
        const l=r+.017*Math.sin(w.seed+angle*9+age*3);
        const sheen=k*(.68+.32*Math.sin(w.seed+u*17));
        for(const rim of [0,1]){
          const length=l+rim*(.012+.031*sheen)*(1-.39*age);
          pos.setXYZ(cursor,w.x+length*dx,state.wl+.017,w.z+length*dz);
          rgba.setXYZW(cursor++,.57,.94,1,alpha*sheen*(rim?.18:1));
        }
      }
    }
    mesh.visible=true;mesh.geometry.setDrawRange(0,waves.length*(step-1)*6);
    pos.needsUpdate=true;rgba.needsUpdate=true;
  };
}
