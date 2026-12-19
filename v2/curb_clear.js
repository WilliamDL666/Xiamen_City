// 静态陈设只在占地外生成。分块加载时与离线巡查共用，不去动立交下的合法街巷。
const c=Math.cos(Math.PI/36), s=Math.sin(Math.PI/36);
export function onXianchang(x,z,pad=1.85){
  if(x<180||x>415||z<695||z>815)return false;
  const dx=x-276.4,dz=z-756.7,u=c*dx+s*dz,v=c*dz-s*dx;
  return Math.hypot(Math.max(0,Math.abs(u)-42.195),v)<=43.82+pad ||
    (u>=87-pad&&u<=132+pad&&Math.abs(v)<31+pad);
}
function dist2(x,z,[a,b],[u,v]){
  const dx=u-a,dz=v-b,t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  return (x-a-t*dx)**2+(z-b-t*dz)**2;
}
// 地下站台和广场面有时都带 railway=platform，只有贴着地面股道的才应该出现在街上。
export function surfacePlatforms(W){
  return (W.platforms||[]).filter(poly=>W.rails?.some(line=>line.some((b,j)=>{
    if(!j)return false;
    const a=line[j-1];
    return poly.some(([x,z],i)=>dist2(x,z,a,b)<=64||(i&&dist2(a[0],a[1],poly[i-1],poly[i])<=64));
  })));
}
// 建一次按南北向每 8m 分行的边表；内洞（中央绿岛）保留。对路缘留出灯柱 / 树干 / 长椅的宽度。
export function keepRoadClear(d,report){
  if(!d.t?.length&&!d.fu?.length&&!d.l?.length)return;
  const rows=new Map();
  for(const group of [d.car,d.green?.track])for(const polygon of group||[]){
    for(const ring of polygon)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if(a[0]===b[0]&&a[1]===b[1])continue;
      const end=Math.floor((Math.max(a[1],b[1])+1.4)/8);
      for(let y=Math.floor((Math.min(a[1],b[1])-1.4)/8);y<=end;y++){
        let row=rows.get(y);
        if(!row)rows.set(y,row=[]);
        if(row.at(-1)?.polygon!==polygon)row.push({polygon,points:[]});
        row.at(-1).points.push(a,b);
      }
    }
  }
  function hits(x,z,r){
    if(onXianchang(x,z,r+1))return true;
    const row=rows.get(Math.floor(z/8));if(!row)return false;
    for(const {points} of row){
      let inside=false;
      for(let i=0;i<points.length;i+=2){
        const a=points[i],b=points[i+1];
        if(a[0]<x-r&&b[0]<x-r)continue;
        if((a[1]>z)!==(b[1]>z)&&a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1])>x)inside=!inside;
        if((a[0]<=x+r||b[0]<=x+r)&&dist2(x,z,a,b)<r*r)return true;
      }
      if(inside)return true;
    }
    return false;
  }
  for(const key of ['t','l','fu'])if(d[key]?.length){
    d[key]=d[key].filter(([x,z,type,size])=>{
      const r=key==='l'?.32:key==='fu'?(type==='bench'?1.24:.46):Math.min(.64,.36*(size||1));
      const blocked=hits(x,z,r);
      if(report){report.checked[key]++;if(blocked)report.blocked[key]++;}
      return !blocked;
    });
  }
}
