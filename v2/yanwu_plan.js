// 分块数据内 19 个演武篮球场及跑道。轴、球点、篮筐和碰撞使用同一套坐标。
const angle=.4538,c=Math.cos(angle),s=Math.sin(angle),cx=38.89,cz=570.96;
export const Y=2.142, R=36.5, L=(400-2*Math.PI*R)/2, lane=1.22;
export const courts=Array.from({length:19},(_,i)=>[-150.04+(i%4)*17.02,[-75.21,-36.4,-.12,30.59,67.36][i>>2]]);
export function fromField(x,z){return [cx+c*x-s*z,cz+s*x+c*z];}
export function toField(x,z){return [(x-cx)*c+(z-cz)*s,(z-cz)*c-(x-cx)*s];}
export function stadium(x,z,extra=0){
  if(x<-55||x>142||z<454||z>684)return false;
  const [u,v]=toField(x,z);
  return Math.hypot(u,Math.max(0,Math.abs(v)-L*.5))<=R+8*lane+.43+extra;
}
export function basketballArea(x,z){
  if(x<-164||x>10||z<395||z>639)return false;
  const [u,v]=toField(x,z);
  return u>-159.3&&u<-89.3&&v>-91.1&&v<83.2&&(u<-107||v<47);
}
export function oldGround(ring){
  const [p]=ring;
  return p.length>0&&p.every(([x,z])=>stadium(x,z,16.2));
}
export function registerAthletics(ctx){
  const D=ctx.sports??={};
  D.hoops??=[];D.pitches??=[];D.tracks??=[];
  if(D.tracks.some(t=>t.id==='xmu_yw'))return;
  const mark=(x,z)=>{const [X,Z]=fromField(x,z);return {x:X,z:Z};};
  D.tracks.push({id:'xmu_yw',n:'厦大演武运动场',cx,cz,y:Y,ax:-s,az:c,L,R,laneW:lane,lanes:8,start:0});
  D.pitches.push({id:'xmu_yw',n:'厦大演武运动场',spot:{...mark(0,39),y:Y,yaw:-angle},
    goal:{...mark(0,50),y:Y,yaw:Math.PI-angle,w:7.32,h:2.44}});
  for(let i=0;i<courts.length;i++)for(const side of [-1,1]){
    const [x,z]=courts[i];
    D.hoops.push({id:'xmu_yw_'+i+(side>0?'n':'s'),n:'演武运动场 '+(i+1)+' 号篮球场',...mark(x,z+12.425*side),y:Y+3.05,
      yaw:(side>0?Math.PI:0)-angle,ft:mark(x,z+8.2*side),tp:mark(x,z+5.675*side)});
  }
}
