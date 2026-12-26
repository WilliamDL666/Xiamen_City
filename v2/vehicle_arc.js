// 门铰链平面内的握把、门尾和步伐，坐标单位为米。u 是入座进度。
// 先拉开，再绕过门尾迈入，靠门一侧的手从外拉手换到门框。
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,v)=>{const x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x)};
export function driverArc(hinge,anchors,width,lift,side=1){
  if(!anchors||!hinge)return null;
  const {outside:grip,rim,end}=anchors;
  const span=-end;
  if(!(span>.45&&span<2.08))return null;
  // 弧线在门外为正的空间求解，右后门只镜像横向位置，掌心仍指向真实拉手。
  const hx=hinge.x*side, lip=rim[0]*side+.025;
  const reach=Math.max(.353,grip[0]*side+.358,width+.251-hx);
  const base=grip[2]-.155;
  const angle=lift?1.22:Math.min(1.105,Math.max(.876,1.22/span));
  const start=[hx+reach,hinge.z+base];
  const back=lift?[start[0],start[1]-.14]:[hx+Math.cos(angle)*(lip)-Math.sin(angle)*(end-.316),
    hinge.z+Math.sin(angle)*(lip)+Math.cos(angle)*(end-.316)];
  function pull(open){
    const angleNow=angle*open,backStep=ease(.08,.83,open),clear=ease(.56,1,open);
    const x=lerp(reach,lip,clear),z=lerp(base,end-.316,backStep);
    if(lift)return [start[0]+.107*Math.sin(Math.PI*open),start[1]-.14*open];
    return [hx+Math.cos(angleNow)*x-Math.sin(angleNow)*z,
      hinge.z+Math.sin(angleNow)*x+Math.cos(angleNow)*z];
  }
  // 弯腰时双膝同时屈曲，面包车的高把手几乎不需要下蹲。
  const crouch=Math.max(.005,Math.min(.184,.96-grip[1]-hinge.y));
  const standYaw=-1.275;
  function pullYaw(open){
    return lift?lerp(standYaw,-.74,open):
      standYaw-angle*open+1.278*ease(.18,.96,open);
  }
  return {start,angle,back,pull,pullYaw,standYaw,crouch,lift};
}
