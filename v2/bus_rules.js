// 公交运动、停站和预计到站；纯规则，不依赖场景或存档。
export const BUS_DWELL=15, BUS_LIMIT=40;
export function routeShape(points){
 const lengths=[0];for(let i=1;i<points.length;i++)lengths.push(lengths.at(-1)+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
 return {points,lengths,length:lengths.at(-1)};
}
export function sampleBus(shape,s){
 s=Math.max(0,Math.min(shape.length,s));const N=shape.lengths;let i=1,hi=Math.max(1,N.length-1);while(i<hi){const m=(i+hi)>>1;if(N[m]<s)i=m+1;else hi=m;}   // 二分找在哪一段（线路几百上千个点，原来每辆每帧从头数）

 const a=shape.points[i-1],b=shape.points[i],f=(s-shape.lengths[i-1])/Math.max(.001,shape.lengths[i]-shape.lengths[i-1]);
 return {x:a[0]+(b[0]-a[0])*f,z:a[1]+(b[1]-a[1])*f,y:(a[2]??0)+((b[2]??0)-(a[2]??0))*f,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])};
}
export function projectStop(shape,x,z,after=0){let best=null;
 for(let i=1;i<shape.points.length;i++){const a=shape.points[i-1],b=shape.points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),s=shape.lengths[i-1]+t*(shape.lengths[i]-shape.lengths[i-1]);if(s<after-.1)continue;const d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);if(!best||d<best.d)best={s,d,...sampleBus(shape,s)};}
 return best;
}
export function makeBusState(route,delay=0){return {route,s:route.stops[0].s,v:0,next:0,phase:'dwell',hold:BUS_DWELL+delay,trips:0};}
export function advanceBus(b,dt,onStop=()=>{}){
 if(!Number.isFinite(dt)||dt<=0)return;
 // 子步保证慢帧不越站；单次最多推进60秒，防止后台标签回来突然穿城。
 let left=Math.min(dt,60);while(left>1e-8){const h=Math.min(.1,left);left-=h;
 if(b.phase==='dwell'){b.hold=Math.max(0,b.hold-h);if(b.hold>0)continue;if(b.next===b.route.stops.length-1){b.phase='terminal';b.hold=20;continue;}b.next++;b.phase='move';}
 else if(b.phase==='terminal'){b.hold=Math.max(0,b.hold-h);if(b.hold===0){b.s=b.route.stops[0].s;b.next=0;b.v=0;b.phase='dwell';b.hold=BUS_DWELL;b.trips++;}continue;}
 if(b.phase==='move'){const stop=b.route.stops[b.next],remaining=Math.max(0,stop.s-b.s),target=Math.min(b.route.speed||9,Math.sqrt(2*1.6*remaining));b.v=Math.max(0,b.v+Math.max(-1.6*h,Math.min(1.2*h,target-b.v)));const ds=Math.min(remaining,Math.max(.04,b.v)*h);b.s+=ds;if(stop.s-b.s<.05){b.s=stop.s;b.v=0;b.phase='dwell';b.hold=BUS_DWELL;onStop(stop,b);}}
 }
}
export function busETA(b,index){if(!Number.isInteger(index)||index<0||index>=b.route.stops.length)return Infinity;if(b.phase==='dwell'&&index===b.next)return 0;if(index<b.next||b.phase==='terminal')return Infinity;return Math.ceil((b.route.stops[index].s-b.s)/(b.route.speed||9)+Math.max(0,index-b.next)*BUS_DWELL+(b.phase==='dwell'?b.hold:0));}
export function canBoardBus(b,stopId){return b.phase==='dwell'&&b.hold>1&&b.route.stops[b.next].id===stopId&&b.next<b.route.stops.length-1;}
export function busCycleSeconds(route){const b=makeBusState(route);let seconds=0;while(!b.trips&&seconds<18000){advanceBus(b,1);seconds++;}return seconds;}
export function selectFleet(routes){const perDirection=routes.length*3<=BUS_LIMIT?3:2,chosen=routes.slice(0,Math.floor(BUS_LIMIT/perDirection)),fleet=[];for(const route of chosen){const cycle=busCycleSeconds(route);for(let i=0;i<perDirection;i++){const b=makeBusState(route);b.id=route.id+':'+i;for(let t=0;t<Math.floor(cycle*i/perDirection);t++)advanceBus(b,1);fleet.push(b);}}return fleet;}
export function nextBus(fleet,routeId,index,estimate=busETA){return fleet.filter(b=>b.route.id===routeId).reduce((best,b)=>!best||estimate(b,index)<estimate(best,index)?b:best,null);}
