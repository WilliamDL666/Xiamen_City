// © OpenStreetMap contributors, ODbL。文园路地块 way 1155438876，操场 391917628、1495871255。
// 与 build_world.py 相同投影，原点只平移；围墙略向内收，给育青路和铁道公园留足人行距离。
const X=318,Z=-2000;
const world=(u,v)=>[X+u,Z+v],local=(x,z)=>[x-X,z-Z];
export const outline=[[-309,131],[-296,131],[-294,180],[-169,232],[-109,202],[-24,173],[91,144],
  [188,75],[248,-22],[317,-101],[246,-146],[280,-200],[218,-240],[60,-132],[60,-34],
  [-105,-37],[-215,7],[-261,41],[-296,77]];
// 两个临文园路入口与育青路步行口。边号、沿边百分比，+z 朝校内。
export const gates=[[15,.54,'初中部'],[12,.74,'高中部'],[5,.65,'育青路']].map(([i,f,title])=>{
  const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length],a=Math.atan2(v-z,x-u);
  return {i,f,title,x:x+(u-x)*f,z:z+(v-z)*f,a};
});
export const tracks=[
  {x:156,z:-19,a:Math.PI/2,half:41,r:38.2,lanes:8},
  {x:-192,z:181,a:-.342,half:36,r:24.4,lanes:5}
];
export function offset(x,z,a,u,v){
  return [x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
}
function contains(x,z,pad=0){
  const u=x-X,v=z-Z;
  if(Math.abs(u)>320+pad||Math.abs(v)>242+pad)return false;
  let hit=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [a,b]=outline[j],[c,d]=outline[i];
    if((b>v)!==(d>v)&&u<a+(v-b)*(c-a)/(d-b))hit=!hit;
    if(pad>0){
      const dx=c-a,dz=d-b,t=Math.min(1,Math.max(0,((u-a)*dx+(v-b)*dz)/(dx*dx+dz*dz)));
      if((a+t*dx-u)**2+(b+t*dz-v)**2<=pad*pad)return true;
    }
  }
  return hit;
}
export const block={X,Z,yaw:0,sx:1,sz:1,local,world,contains};
const gate=gates[0],[x,z]=world(...offset(gate.x,gate.z,gate.a,0,-4));
export const school=[{id:'one',tag:'中',title:'厦门一中 · 思明校区',desc:'文园路沿街两处校门可以步行进出。',x,z,w:1,d:1,dz:0,yaw:gate.a,markerOnly:true}];

export function bindSchool(ctx,s){
  Object.assign(s,block);
  s.goto=(u,v,a=Math.PI)=>{const [x,z]=world(u,v);ctx.grounds.place(x,s.Y+.02,z,a);};
  s.leave=()=>s.goto(x-X,z-Z,gate.a);
  const prev=ctx.noTree;
  ctx.noTree=(x,z,r)=>contains(x,z,1)||!!prev?.(x,z,r);
  s.overlaps=b=>b.p.some(([x,z])=>contains(x,z,1));
  ctx.surfaces.push((x,z)=>contains(x,z)?s.Y:null);
  const bins=new Map(),key=(x,z)=>(x>>4)*256+(z>>4);
  ctx.blockers.push((x,z,h)=>{
    if(!s.root||Math.abs(x-X)>326||Math.abs(z-Z)>246||Math.abs(h-s.Y)>12)return false;
    const a=x-X,b=z-Z;
    const list=bins.get(key(a,b));
    if(!list)return false;
    return list.some(([u,v,w,d,y,H,c=1,t=0])=>
      Math.abs((a-u)*c-(b-v)*t)<w&&Math.abs((a-u)*t+(b-v)*c)<d&&h-s.Y>y-1.5&&h-s.Y<y+H);
  });
  s.onBuild=()=>{
    for(const o of s.obs){
      const [u,v,w,d]=o,r=Math.hypot(w,d);
      for(let a=(u-r)>>4;a<=((u+r)>>4);a++)for(let b=(v-r)>>4;b<=((v+r)>>4);b++){
        const k=a*256+b;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);
      }
    }
  };
}
