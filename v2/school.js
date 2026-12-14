// 文园路与育青路之间的斜街坊。模型、碰撞、地图和导览共用同一变换。
const X=371,Z=-2015,yaw=-2.58,sx=.865,sz=.709,co=Math.cos(yaw),si=Math.sin(yaw);
const world=(u,v)=>[X+co*sx*u+si*sz*v,Z-si*sx*u+co*sz*v];
const local=(x,z)=>[((x-X)*co-(z-Z)*si)/sx,((x-X)*si+(z-Z)*co)/sz];
const contains=(x,z,pad=0)=>{
  if(Math.abs(x-X)>206+pad||Math.abs(z-Z)>185+pad)return false;
  const [a,b]=local(x,z);return Math.abs(a)<=174+pad&&b>=-144-pad&&b<=141+pad;
};
export const block={X,Z,yaw,sx,sz,local,world,contains};
const [x,z]=world(0,143);
export const school=[{id:'one',tag:'中',title:'厦门一中 · 思明校区',desc:'文园路校门沿人行道开放，步行即可进出。',x,z,w:1,d:1,dz:0,yaw:yaw+Math.PI,markerOnly:true}];

export function bindSchool(ctx,s){
  Object.assign(s,block);
  s.goto=(u,v,a=Math.PI)=>{const [x,z]=world(u,v);ctx.grounds.place(x,s.Y+.02,z,a+yaw);};
  s.leave=()=>s.goto(0,143,0);
  const prev=ctx.noTree;
  ctx.noTree=(x,z,r)=>contains(x,z,1)||!!prev?.(x,z,r);
  s.overlaps=b=>b.p.some(([x,z])=>contains(x,z,1));
  ctx.surfaces.push((x,z)=>contains(x,z)?s.Y:null);
  ctx.blockers.push((x,z,h)=>{
    if(!s.root||!contains(x,z,2)||Math.abs(h-s.Y)>12)return false;
    const [a,b]=local(x,z);
    return s.obs.some(([u,v,w,d,y,H])=>Math.abs(a-u)<w&&Math.abs(b-v)<d&&h-s.Y>y-1.5&&h-s.Y<y+H);
  });
  s.onBuild=()=>{
    s.root.scale.set(sx,1,sz);s.root.rotation.y=yaw;
    for(const a of [...s.actions,...s.points]){a.u=a.x-X;a.v=a.z-Z;[a.x,a.z]=world(a.u,a.v);}
  };
}
