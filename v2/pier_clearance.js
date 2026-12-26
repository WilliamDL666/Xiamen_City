// 复用匝道护栏的 8 米车道索引，在清空它之前完成墩位校核。
// 每个点都测试最近的车道线段，保留底座、车辆后视镜与转弯的净距。
const span=.32;
export function fitSupports(rows,grid,ground,through,along){
  const stats={total:rows.length,moved:0,along:0,portals:0,spans:0};
  if(!grid?.size)return {rows,stats};
  function onLane(x,z,r){
    const a=Math.floor(x/8),b=Math.floor(z/8);
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const cells=grid.get(i+','+j);
      if(!cells)continue;
      for(const s of cells){
        const dx=s[2]-s[0],dz=s[3]-s[1];
        const k=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/(dx*dx+dz*dz||1)));
        if((x-s[0]-dx*k)**2+(z-s[1]-dz*k)**2<r*r)return true;
      }
    }
    return false;
  }
  const safe=[];
  function reposition(p,original){
    const {x,z,hw,y1}=p,n=Math.hypot(p.nx,p.nz)||1,nx=p.nx/n,nz=p.nz/n;
    const free=(d,r)=>{
      const a=x+nx*d,b=z+nz*d;
      if(onLane(a,b,r))return false;
      const g=Math.max(0,ground(a,b));
      return g<y1-.7&&!through?.(a,b,g,y1);
    };
    if(original&&!p.cols.some(d=>onLane(x+p.nx*d,z+p.nz*d,p.cols.length===1?2.9:2.66))){
      return p;
    }
    // 宽桥优先成对落在分隔带；中央净空时可改为单柱，跨路时向两侧延伸横梁。
    let left,right,center;
    for(let j=0;j*span<=hw+5;j++){
      const d=j*span;
      for(const sign of [-1,1]){
        if(d===0&&sign===1)continue;
        const pos=sign*d;
        if(d<=Math.min(2.5,hw*.56)&&center===undefined&&free(pos,2.92))center=pos;
        if(d<1.54||!free(pos,2.68))continue;
        if(sign<0&&(left===undefined||Math.abs(hw*.52-d)<Math.abs(hw*.52+left)))left=pos;
        if(sign>0&&(right===undefined||Math.abs(hw*.52-d)<Math.abs(hw*.52-right)))right=pos;
      }
    }
    const single=[left,right].filter(v=>v!==undefined&&Math.abs(v)<=Math.min(4.96,hw+1)).sort((a,b)=>Math.abs(a)-Math.abs(b)).find(v=>free(v,2.92));
    const pair=left!==undefined&&right!==undefined;
    let cols;
    if(center!==undefined&&(!pair||p.cols.length===1||Math.max(-left,right)>hw+.7))cols=[center];
    else if(single!==undefined&&(!pair||Math.max(-left,right)>hw+1.7))cols=[single];
    else if(pair)cols=[left,right];
    // 路口全部被车道占用时由相邻两跨通过，避免留下没有支点的悬空盖梁。
    else return null;
    const out=Math.max(1.5,hw*.8);
    const min=Math.min(-out,cols[0]-1.15),max=Math.max(out,cols.at(-1)+1.15);
    const width=max-min,offset=(min+max)/2;
    if(width>2*hw+1.2)stats.portals++;
    stats.moved++;
    return {...p,nx,nz,cols,width,offset};
  }
  for(const p of rows){
    let ok=reposition(p,true);
    if(!ok&&along){
      // 大路口横向没有落脚处时，沿同一幅桥面前后寻找承台，重新取桥面高程。
      for(const s of [3.5,-3.5,6.5,-6.5,9,-9]){
        const q=along(p,s);
        if(q&&(ok=reposition(q,false))){stats.along++;break;}
      }
    }
    if(ok)safe.push(ok);
    else stats.spans++;
  }
  return {rows:safe,stats};
}
