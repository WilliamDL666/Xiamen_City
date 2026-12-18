// 高崎本岛。坐标来自福建 OSM 的 05/23 轴线 (way 35450592) 与 T3、T4 门前道路。
// r 向东北，n 向东南。进场路、环道、导航、车流统一由 gaoqi_roads 写入，不再重复添加。
const a=[2473.746,-10142.854], b=[5201.691,-12267.312];
export function airportRoads(){
  const O=[(a[0]+b[0])/2,(a[1]+b[1])/2], dx=b[0]-a[0],dz=b[1]-a[1],
    length=Math.hypot(dx,dz),rx=dx/length,rz=dz/length;
  const W=(r,n)=>[O[0]+rx*r-rz*n,O[1]+rz*r+rx*n];
  const L=(x,z)=>[(x-O[0])*rx+(z-O[1])*rz,(z-O[1])*rx-(x-O[0])*rz];
  // 保留室内原来的局部标尺。楼间相对位置、陆侧退距和指廊长度分别计算。
  function terminal(dr,dn,front){
    return {dr,dn,front,W:(x,z)=>W(x+dr,z+dn),L:(x,z)=>{
      const [r,n]=L(x,z);return [r-dr,n-dn];
    }};
  }
  const T3=terminal(-567,253,486),T4=terminal(1232,412,639);
  return {frame:{O,r:[rx,rz],n:[-rz,rx]}, W,L,length,T3,T4,lanes:[],mapRoads:[],mapLand:[]};
}
