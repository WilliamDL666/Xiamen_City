// 展台外的两条游戏路线。下落量向下为正，弹性绳只在绷紧时施力。
// 固定小步长可避免低帧率时势能变成额外的弹跳高度。
const hz = 120, pull = 10.6, winch = 5.3, lead = 1.45, tension = 68;
export const jumpTime = lead + pull + winch, slideTime = lead + 7.3;
const depth = [0], speed = [0];
for(let i=0; i<Math.round(pull*hz); i++){
  const x=depth[i], v=speed[i], stretch=Math.max(0,x-tension);
  const cable=Math.max(0,stretch*1.52 + .47*v*Math.min(stretch/5,1));
  const next=v+(9.81-cable-.00125*v*Math.abs(v))/hz;
  depth.push(x+next/hz); speed.push(next);
}
const unit=x=>Math.max(0,Math.min(1,x));
function smooth(x){const t=unit(x);return t*t*(3-2*t);}
function sample(a,t){
  const k=t*hz,i=Math.min(a.length-2,Math.floor(k));
  return a[i]+(a[i+1]-a[i])*(k-i);
}
export function skyMotion(t,slide=false,height=245){
  const u=Math.max(0,t-lead), push=smooth(t/lead);
  let down,v,out,phase;
  if(slide){
    const p=unit(u/(slideTime-lead));
    down=height*smooth(p);v=height*6*p*(1-p)/(slideTime-lead);
    out=2*push+32*smooth(p*1.2);
    phase=p>.9?'抵达广场':'飞越海岸';
  }else if(u<pull){
    down=sample(depth,u);v=sample(speed,u);
    out=2*push+8.6*smooth(u/3.1)-2.5*smooth((u-5)/3.8);
    phase=u<3.8?'迎风下落':v<0?'弹起':'回荡';
  }else{
    // 三次 Hermite 接上最后一次回弹的速度，回收时先提升再水平移入踏板。
    const k=unit((u-pull)/(winch-.96)),d=depth.at(-1),a=speed.at(-1);
    down=d*(1-smooth(k))+a*(winch-.96)*k*(1-k)*(1-k);
    v=-d*6*k*(1-k)/(winch-.96)+a*(1-4*k+3*k*k);
    out=8.1-6.1*smooth(k)-3.36*smooth((u-pull-winch+.96)/.96);
    phase='返回天台';
  }
  const off=slide?1-smooth((u-5.9)/1.4):1-smooth((u-pull)/winch);
  const swing=smooth(u/2.6)*off;
  return {
    down, v, out:out-1.36*(1-push),
    phase:t<lead?'准备出发':phase,
    side:.55*Math.sin(u*1.32)*swing,
    yaw:(slide ? .22 : 1.06)*swing*Math.sin(u*.58-.52),
    roll:.065*Math.sin(u*1.42)*swing,
    pitch:-.08-off*(.44*push+.68*Math.tanh(v/22)+.07*Math.sin(u*1.1)*swing),
    extraFov:10*Math.tanh(Math.abs(v)/35),
    done:t>=(slide?slideTime:jumpTime)
  };
}
