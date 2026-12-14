// 普通住宅只利用已有屋面。识别短边净宽、长轴，限定在屋面投影以内。
// 旧天井、坡顶、地标不动。远近景沿用同一轮廓，合并到原有 roofFlat 网格中。
const tile=[[.692,.202,.084],[.54,.16,.084],[.488,.108,.067]];
const mortar=[.675,.65,.592],zinc=[.344,.391,.47],vent=[.228,.292,.421];

function face(b,a,c,d,col,up=false){
  const i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2],u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
  let nx=j*w-k*v,ny=k*u-i*w,nz=i*v-j*u;
  if(up&&ny<0){[c,d]=[d,c];nx=-nx;ny=-ny;nz=-nz;}
  const l=Math.hypot(nx,ny,nz);
  if(l<.00001)return;
  nx/=l;ny/=l;nz/=l;
  for(const p of [a,c,d]){
    b.pos.push(...p);b.col.push(...col);b.nrm.push(nx,ny,nz);
    if(up)b.uv.push(p[0]/8,p[2]/8);
    else b.uv.push((nz*p[0]-nx*p[2])/8,p[1]/8);
  }
}

export function profile(bd,st,zone) {
  const p=bd.p,h=bd.h,n=p.length;
  if(h<6.9||bd.hl?.length||bd.r||bd.pr||bd.rb||n<4||n>16||!['old','low','mid','res','office'].includes(st))return;
  const seed=Math.round(bd.k*997);
  const tall=h>31;
  if(!tall&&(n!==4||h>24||seed%10>=(st==='old'||zone===1?7:st==='low'?4:2)))return;
  if(tall&&seed%8===0)return;
  let cx=0,cz=0,long=0,ux=0,uz=0;
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],x=c[0]-a[0],z=c[1]-a[1],l=x*x+z*z;
    if(l>long){ux=x;uz=z;long=l;}
    cx+=a[0];cz+=a[1];
  }
  cx/=n;cz/=n;long=Math.sqrt(long);
  if(long<7)return;
  ux/=long;uz/=long;
  // 各边内半平面的交集限制内缩平台。不能可靠内接的凹多边形用原屋顶。
  let rad=Infinity,axis=Infinity;
  for(let i=0;i<n;i++){
    const a=p[i],c=p[(i+1)%n],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz);
    const gap=dx*(cz-a[1])-dz*(cx-a[0]);
    if(l<.12||gap<l*3.25)return;
    rad=Math.min(rad,gap/l);
    axis=Math.min(axis,gap/Math.max(.01,Math.abs(dx*uz-dz*ux)));
  }
  if(!tall&&rad>14)return;
  const type=tall?2+(seed%3):seed%2;
  return {cx,cz,ux,uz,rad,axis,type,seed};
}

export function roofline(b,p,y,a,far) {
  const {cx,cz,ux,uz,rad,axis,type,seed}=a;
  const at=(x,d,h)=>[cx+ux*x-uz*d,y+h,cz+uz*x+ux*d];
  if(type<2) {
    // 短脊四坡顶、长脊双坡顶。用实际墙角收口，圆角墙也没有漏光的三角缝。
    const col=tile[seed%3],rise=Math.min(4.6,rad*(type===0?.43:.53));
    const span=Math.min(axis*.86,Math.max(0,axis-(type===0?.96:.29)*rad));
    const ends=[at(-span,0,rise),at(span,0,rise)];
    const along=q=>(q[0]-cx)*ux+(q[1]-cz)*uz;
    for(let i=0;i<p.length;i++){
      const o=p[i],q=p[(i+1)%p.length],a=[o[0],y,o[1]],v=[q[0],y,q[1]];
      const u=along(o),w=along(q),c=ends[u<0?0:1],d=ends[w<0?0:1];
      if(c===d||!span){face(b,a,v,c,col,true);continue;}
      // 梯形地块的转角可能越过中线，在交点分开屋面，避免脊下两块瓦面重叠。
      const t=u/(u-w),mid=[o[0]+t*(q[0]-o[0]),y,o[1]+t*(q[1]-o[1])];
      face(b,a,mid,c,col,true);face(b,mid,d,c,col,true);face(b,mid,v,d,col,true);
    }
    return;
  }
  // 小区塔楼的退台机房、双阁、斜切顶。屋顶四角与楼沿始终留出检修宽度。
  const r=Math.min(15,rad-.85),lift=Math.min(8.3,1.8+r*.42);
  const layer=(x,w,d,h,t,c,slant=0)=>{
    const q=[at(x-w,-d,h),at(x+w,-d,h),at(x+w,d,h),at(x-w,d,h)];
    const u=[at(x-w,-d,t),at(x+w,-d,t+slant),at(x+w,d,t+slant),at(x-w,d,t)];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face(b,q[i],u[i],u[j],c);face(b,q[i],u[j],q[j],c);
    }
    face(b,u[0],u[2],u[1],zinc);face(b,u[0],u[3],u[2],zinc);
  };
  if(type===2) {
    layer(0,r*.78,r*.53,0,lift*.55,mortar);
    layer(-r*.18,r*.48,r*.37,lift*.55,lift,vent);
    if(!far)layer(-r*.18,r*.5,r*.39,lift,lift+.21,mortar);
  } else if(type===3) {
    for(const sign of [-1,1]){
      const h=lift*(sign<0?.73:1);
      layer(r*.46*sign,r*.275,r*.49,0,h,sign===1?mortar:zinc);
      if(!far)layer(r*.46*sign,r*.294,r*.52,h,h+.24,vent);
    }
  } else {
    layer(0,r*.76,r*.48,0,lift*.55,vent,lift*.61);
  }
}
