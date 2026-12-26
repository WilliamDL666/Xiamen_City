// 单位米。用建模时的局部坐标登记餐椅，按玩家实际站位选空位，排除已有食客的位置。
// y 是坐垫顶，top 是餐盘底在同一局部坐标系的高度，a 为面朝桌心的偏航角。
const {sin,cos,PI}=Math;
export function chair(x,z,a,y,top,reach=.57,side=1){
 return {x,z,a,y,top:top-y,reach,side}
}
export function around(x,z,r,n,y,top,reach,offset=0,occupied=-1){
 const seats=[];
 for(let j=0;j<n;j++){
   if(j===occupied)continue;
   const a=offset+2*PI*j/n;
   seats.push(chair(x+sin(a)*r,z+cos(a)*r,a+PI,y,top,reach,j%2?-1:1))
 }
 return seats
}
export function nearestSeat(list,x,z,max=Infinity){
 let found=null;
 if(!list)return found;
 for(const s of list){
   const d=Math.hypot(s.x-x,s.z-z);
   if(d<max){max=d;found=s}
 }
 return found
}
export function seatAt(s,world,h=0,yaw=0){
 if(!s)return null;
 const w=world(s.x,s.z);
 return {...s,x:w.x??w[0],z:w.z??w[1],a:yaw+s.a,y:s.y+h}
}
