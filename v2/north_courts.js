// 岛北采用独立的连续中心线数据。同一套规则过滤旧设施，并为楼基确定的院落留出下车和步行空间。
export function northCourts(roads,plots,trees,street){
  const cells=new Map(),key=(i,j)=>i*1024+j;
  function index(x0,z0,x1,z1,val){
    for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor(z1/40);j++){
      const k=key(i,j);
      if(!cells.has(k))cells.set(k,[]);
      cells.get(k).push(val);
    }
  }
  for(const [,w,,,path] of roads){
    const r=w/2;
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,l=dx*dx+dz*dz;
      const margin=r+1;
      if(l)index(Math.min(x,u)-margin,Math.min(z,v)-margin,Math.max(x,u)+margin,Math.max(z,v)+margin,{x,z,dx,dz,l,r});
    }
  }
  function blocked(x,z,pad){
    const rows=cells.get(key(Math.floor(x/40),Math.floor(z/40)));
    if(rows)for(const q of rows){
      const dx=x-q.x,dz=z-q.z,t=Math.max(0,Math.min(1,(dx*q.dx+dz*q.dz)/q.l));
      if((dx-t*q.dx)**2+(dz-t*q.dz)**2<(q.r+pad)**2)return true;
    }
    return false;
  }
  const t=trees.filter(([x,z,h,k])=>!blocked(x,z,k===3?.35:.27));
  const furniture=street.filter(([x,z,yaw,k])=>{
    if(k===0)return !blocked(x,z,.21);
    // 候车亭、牌坊和临街小店检查整块旋转底面，不能只看支点。
    const cos=Math.cos(yaw),sin=Math.sin(yaw),w=[0,7.8,4.25,9.76][k],d=[0,.71,1,4.62][k];
    const n=Math.ceil(2*w),m=Math.ceil(2*d);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      if(i&&i<n&&j&&j<m)continue;
      const a=w*(2*i/n-1),b=d*(2*j/m-1);
      if(blocked(x+a*cos+b*sin,z-a*sin+b*cos,.18))return false;
    }
    return true;
  });
  const counts={trees:trees.length-t.length,street:street.length-furniture.length,added:0};
  // 只栽在已核过不与建筑重叠的花池中。停车位和入户的中央通道留空。
  const occupied=new Set(),cell=(x,z)=>Math.floor(x/4)*8192+Math.floor(z/4);
  for(const [x,z] of t)occupied.add(cell(x,z));
  for(const [x,z,,k] of furniture){
    const r=k===3?11:k?8:1;
    for(let u=x-r;u<=x+r;u+=3)for(let v=z-r;v<=z+r;v+=3)occupied.add(cell(u,v));
  }
  for(const [x,z,a,w,deep] of plots){
    if(w<5.6||(deep&&(w>12||Math.sin(x+z)>.37)))continue;
    const cos=Math.cos(a),sin=Math.sin(a);
    point:for(const sign of [-1,1]){
      if(w<8&&sign*(Math.cos(x+z))<0)continue;
      const u=sign*(w*.48+.9),v=deep?5.55:3.92,X=x+u*cos+v*sin,Z=z-u*sin+v*cos;
      if(blocked(X,Z,1))continue;
      const id=cell(X,Z);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(occupied.has(id+i*8192+j))continue point;
      occupied.add(id);
      t.push([X,Z,3.6+.93*(1+Math.sin(X+Z)),Math.cos(X*.14+Z*.03)>.61?2:0]);counts.added++;
    }
  }
  return {t,street:furniture,counts};
}
