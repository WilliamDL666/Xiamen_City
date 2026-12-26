// 动画的时间单位是秒。旋转木马的美术和座位共用一个轨迹函数，避免切视角时丢半帧。
const {PI,sin,cos,atan2}=Math;
export const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
export const smooth=x=>{const k=clamp(x,0,1);return k*k*(3-2*k)};
export function ponyPose(j,t){
  const h=j*PI/5+t*.355,phase=t*1.804+j*PI;
  return {x:5.976*sin(h),y:3.374+.47*sin(phase),z:5.976*cos(h),yaw:h+PI,tilt:.074*cos(phase)}
}
export function nearPony(x,z,t){
  return (Math.round((atan2(x,z)-t*.355)*5/PI)%10+10)%10
}
// 前几秒直升，越过路灯再缓慢漂移。降落时反向收回水平漂移，进站后平稳触地。
export function balloonPose(site,k,life,high=0){
  const {x,z,yaw,y,n}=site;
  const float=smooth((k-.44)/.56);
  const ax=[-35,-44,-29,-24,-28][n]+17*sin(life*.063+.13);
  const az=[51,37,33,36,27][n]+7*sin(life*.144);
  const level=[44,43,39,35,32][n]+high;
  const heading=atan2(-ax,-(az+[120,118,111,91,85][n]));
  return {x:x+(ax-x)*float,z:z+(az-z)*float,
    y:y+(level-y)*smooth(k)+.47*sin(life*.533)*float,
    yaw:yaw+atan2(sin(heading-yaw),cos(heading-yaw))*float,roll:.022*sin(life*.723)*k,pitch:.014*cos(life*.836)*k}
}
// 南瓜马车从花台绕上梦幻王国的环路。两处小升降越过主街拱顶。
export function procession(T,origin,ring){
  const vec=(x,h,z)=>new T.Vector3(x,h,z);
  const {x,z,y}=origin;
  const route=[vec(x,y,z),vec(x-5,3.66,z+.11),vec(.5,6.8,134)];
  const count=ring.length-1;
  for(let i=0;i<count;i+=Math.max(1,Math.floor(count/58))){
    const [a,b]=ring[i];
    if(Math.hypot(a-x,b-z)<17||i>count*.85&&a<41)continue;
    const gate=Math.abs(a)<46&&Math.abs(b)>99;
    route.push(vec(a,gate?20.5:7.6+2.46*sin(i/count*PI*7),b))
  }
  route.push(vec(x+22,6.58,z+6),vec(x+7,4.6,z+.65));
  const spline=new T.CatmullRomCurve3(route,true,'centripetal');
  spline.arcLengthDivisions=1200;
  const length=spline.getLength();
  return {length,sample(s){
    const a=clamp(s/length,0,1),p=spline.getPointAt(a),d=spline.getTangentAt(a);
    const yaw=atan2(d.x,d.z),w=smooth(Math.min(a,1-a)*48);
    const u=origin.yaw;
    return {x:p.x,y:p.y+w*.098*sin(s*.839),z:p.z,
      yaw:u+atan2(sin(yaw-u),cos(yaw-u))*w,
      pitch:-.117*d.y*w,roll:.043*sin(s*.251)*w}
  }}
}
