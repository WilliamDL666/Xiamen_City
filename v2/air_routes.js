export const HELI_PRICE=680,HELI_SECONDS=150;
export function heliOpen(minutes){const m=((minutes%1440)+1440)%1440;return m>=480&&m<1200;}
export function tourPhase(seconds){return seconds<10?'起飞':seconds<135?'环岛观光':seconds<150?'降落':'抵达';}
export function makeHeliRoute(T,pad,marks){
  // 海上走廊绕过双子塔和城区；上升/下降都在停机坪旁完成，闭环回到原坪。
  const points=[[pad.x,pad.y-.05,pad.z],[pad.x+200,130,pad.z+240],...marks.map(m=>[m.x,m.h||260,m.z]),[pad.x+250,150,pad.z+180],[pad.x,pad.y-.05,pad.z]];
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');curve.arcLengthDivisions=1200;curve.updateArcLengths();return curve;
}
export function tourSample(curve,t){
  const s=Math.max(0,Math.min(150,t));let u;
  // 最初和最后各十几秒慢速起降，巡航匀速经过所有景点。
  if(s<10)u=.015*(s/10)**2;else if(s<135)u=.015+.97*(s-10)/125;else u=1-.015*((150-s)/15)**2;
  const p=curve.getPointAt(u),a=curve.getPointAt(Math.min(1,u+.0003)),b=curve.getPointAt(Math.max(0,u-.0003));
  const yaw=Math.atan2(a.x-b.x,a.z-b.z);return {p,yaw,u,phase:tourPhase(s)};
}
