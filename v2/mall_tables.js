// 店铺门口为局部原点，+v 朝里。与 SM 一二期及万象城的方桌、卡座和圆桌排列一致。
import {chair} from './meal_seats.js?v=1012';
const {PI,sin,cos,hypot,atan2}=Math;

export function mallSeats(id,w,d){
 const tables=[];
 const add=(x,z,dx,dz,h,reach,side=1)=>{
   tables.push({...chair(x+dx,z+dz,atan2(-dx,-dz),.45,h,reach,side),cx:x,cz:z});
 };
 const long=(x,z,sx,h=.79,sz=.75)=>{
   for(const u of [-1,1])for(const v of [-1,1]){
     // 火锅、烤肉中间有共用的炉子。面对对座，留出中央的锅位。
     const stove=sz>.8;
     add(x,z,u*sx,v*sz,h,stove?.618:.54,-u*v);
     if(stove)tables[tables.length-1].a=v>0?PI:0
   }
 };
 const round=(x,z,r,h=.807)=>{
   for(let i=0;i<4;i++){
     const a=i*PI/2+.4;
     add(x,z,r*cos(a),r*sin(a),h,r===1?.524:.567,i%2?1:-1)
   }
 };
 if(id==='sm_wangjie'){
   for(const x of [-6.5,-2.2,2.2,6.5])for(const z of [2.6,5.6])long(x,z,.366,.784)
 }else if(id==='sm_mcd'||id==='mx_cafe'){
   const burger=id==='sm_mcd';
   for(const [x,z] of burger?[[-5,2.4],[-1.7,2.4],[1.7,2.4],[5,2.4],[-5,5.2],[5,5.2]]:[[-2.2,2.4],[2.2,2.4],[1.9,5.6]]){
     for(const u of [-1,1])add(x,z,u*.75,0,.788,.557,z<3?u:-u)
   }
 }else if(id==='mx_food'){
   for(const x of [-1.8,1.8])for(const z of [2.6,5.6]){
     for(const u of [-1,1]){
       add(x,z,u*.7,0,.816,.534);
       add(x,z,0,u*.7,.816,.534,-1)
     }
   }
 }else if(id.startsWith('s2_')){
   for(const side of [-1,1]){
     const x=side*w*.5;
     if(id==='s2_gongxiu')for(let z=2.6;z<d-2.2;z+=2.6)long(x,z,.70,.786,.835);
     if(id==='s2_erye'||id==='s2_xintaoxiang')for(let z=2.4;z<d-1.6;z+=2.5)long(x+.3,z,.70,.786,.835);
     if(id==='s2_buniam')for(let z=2.6;z<d-2.4;z+=3)round(x,z,1.05);
     if(id==='s2_taotaoju')for(let z=2.5;z<d-1.8;z+=2.9)round(x,z,1,.84);
     if(id==='s2_xibei')for(let z=2.4;z<d-2.4;z+=2.6)long(x-side*.2,z,.37,.807)
   }
 }
 return tables
}

// 从建模时登记的完整桌面撤下样品，保留台布、桌身、邻座及抽油烟装置。
export function clearCover(info,cx,cz){
  return info?.samples?.find(s=>hypot(s.x-cx,s.z-cz)<.08)?.prepare()
}
export function mallTable(ctx,s){
 const info=ctx.retailDining?.[s.shop.id];
 if(!info)return null;
 const {at,hw,D}=info,p=ctx.__P;
 info.seats??=mallSeats(s.shop.id,hw,D);
 let place,dist=Infinity;
 for(const q of info.seats){
   const [x,,z]=at(q.x,q.z),d=hypot(p.x-x,p.z-z);
   if(d<dist){place=q;dist=d}
 }
 if(!place)return null;
 const [x,y,z]=at(place.x,place.z,place.y),[u,,v]=at(place.cx,place.cz);
 const [f,,l]=at(place.x+sin(place.a),place.z+cos(place.a));
 const seat={...place,x,y,z,a:atan2(f-x,l-z)};
 // 从过道方向看，避免镜头进入墙体。
 const [midX,,midZ]=at(0,D*.46);
 seat.side=((midX-x)*cos(seat.a)-(midZ-z)*sin(seat.a))<0?-1:1;
 const tableName={bbq:'烤盘',hotpot:'汤锅',seafood:'海鲜台',tea:'蒸笼',cafe:'咖啡桌',burger:'汉堡套餐',nw:'面点桌'}[s.shop.kind]||'餐桌';
 return {seat,tableName,near:dist<1.88&&hypot(u-p.x,v-p.z)<2.66,prepare:()=>clearCover(info,place.cx,place.cz)}
}
