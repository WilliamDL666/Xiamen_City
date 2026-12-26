import {clamp,angle} from './race_routes.js?v=1012';
// 车辆在道路切线 / 法线坐标中积分，转向会改变横移、轮胎侧滑与前进速度。
// 轻微回正辅助保留键盘可操作性，急弯需主动打方向或减速。
export function raceModel(track,setup,best){
  const {length,gates,event,at}=track,limit=event.width-1;
  const rivals=event.solo?[]:Array.from({length:5},(_,i)=>({s:7+Math.floor(i/2)*8+(i%2)*3,v:0,side:(i%2?-1:1)*Math.min(1.56,limit*.79),i}));
  const record=[],previous=best?.trace||[];
  const m={s:0,t:0,gate:0,place:1+rivals.length,v:0,side:0,heading:0,turn:0,slip:0,boost:0,nitro:.58,drift:0,brake:false,
    rivals,record,ghost:null,done:false,reset,step,contact:0,splits:[],call:'',ttl:0};
  let cool=0,ghostIndex=0,traceAt=0;
  function reset(){
    if(m.done)return;
    m.side=m.turn=m.heading=m.v=m.slip=m.boost=0;
    note('已回到车道中央',1.1);
  }
  function note(line,t=.95){m.call=line;m.ttl=t}
  function step(dt,keys,wet,wear,hit){
    if(m.done||dt<=0)return;
    while(dt>1e-7&&!m.done){const h=Math.min(dt,1/60);run(h,keys,wet,wear,hit);dt-=h}
  }
  function run(dt,keys,wet,wear,hit){
    const left=keys.KeyA||keys.ArrowLeft,right=keys.KeyD||keys.ArrowRight;
    const gas=keys.KeyW||keys.ArrowUp,brake=keys.KeyS||keys.ArrowDown;
    const input=(left?1:0)-(right?1:0);
    const grip=setup.grip*(1-(1-setup.wetGrip)*wet)*(wear?.turn??1);
    const drift=!!keys.Space&&m.v>8&&input!==0;
    const power=gas&&!brake&&(keys.ShiftLeft||keys.ShiftRight)&&m.nitro>.001;
    const heading=at(m.s).yaw,look=at(m.s+clamp(7,27,m.v*.72)).yaw,turn=angle(look-heading);
    const vmax=setup.MAX*(wear?.vmax??1),acc=setup.ACC*(wear?.accel??1);
    m.boost+=((power?1:0)-m.boost)*Math.min(1,12*dt);
    m.brake=brake||!!keys.Space;
    m.nitro=clamp(0,1,m.nitro+dt*(power?-.257:drift?.19:.013));
    const dv=brake?-setup.BRK:gas?acc*(1-.66*(m.v/vmax)**3)+m.boost*13:-2.77;
    m.v=clamp(0,vmax*(1+.33*m.boost),m.v+dt*(dv-(drift?3.6:keys.Space?15:0)));
    m.turn+=(input-m.turn)*Math.min(1,dt*8.9);
    const progress=clamp(0,1,m.v/9),curve=turn*clamp(0,.81,m.v/58);
    const yaw=m.turn*setup.steer*(drift?.36:.235)*progress;
    m.heading+=angle(yaw-curve-m.heading)*Math.min(1,dt*(drift?3.36:6.3)*grip);
    m.slip+=((drift?m.turn*.43:0)-m.slip)*Math.min(1,dt*(drift?4.9:6.2)*grip);
    if(drift){m.drift+=dt*Math.abs(m.slip)*m.v*4.2}
    const dx=Math.sin(m.heading)*m.v*dt;
    m.side+=dx;
    m.t+=dt;m.ttl-=dt;cool-=dt;
    if(Math.abs(m.side)>limit){
      const side=Math.sign(m.side);
      const impact=Math.abs(Math.sin(m.heading))*m.v;
      if(cool<=0&&impact>1.2){
        if(impact>3.1)hit?.(-.32,side,impact);
        m.v*=.77;cool=.72;
        note('擦碰护栏 · 减速',.75);
      }
      m.side=side*limit;m.heading*=-.14;m.slip*=.84;
      // 擦边时阻力随速度减弱，车损严重的车也能低速驶离护栏。
      m.v=Math.max(0,m.v-dt*Math.min(11,m.v*.5));
    }
    const prev=m.s;
    m.s=Math.min(length,m.s+Math.cos(m.heading)*m.v*dt);
    for(const a of rivals){
      if(a.s>=length)continue;
      const pace=(.812+a.i*.034)*setup.MAX;
      const turn=angle(at(a.s+28).yaw-at(a.s).yaw);
      const target=pace/(1+Math.abs(turn)*.89);
      a.v=clamp(0,pace,a.v+clamp(-16,setup.ACC*(.75+.04*a.i),target-a.v)*dt);
      let side=(a.i%2?-1:1)*Math.min(1.45,limit*.77)+.33*Math.sin(a.s*.014+a.i*3);
      if(Math.abs(a.s-m.s)<12&&Math.abs(m.side-a.side)<1.52)side=(Math.sign(a.side-m.side)||1)*Math.min(2.07,limit);
      a.side+=clamp(-1.86,1.86,side-a.side)*dt;
      if(rivals.some(b=>b!==a&&b.s>a.s&&b.s-a.s<5.65&&Math.abs(a.side-b.side)<1.93))a.v=Math.max(0,a.v-dt*26);
      const gap=a.s-m.s;
      if(Math.abs(gap)<4.36&&Math.abs(a.side-m.side)<1.81){
        if(gap>0){m.v=Math.min(m.v,a.v*.88);a.s=Math.max(a.s,m.s+4.16)}
        else {a.v=Math.min(a.v,m.v*.88);a.s=Math.min(a.s,m.s-4.14)}
      }
      a.s=Math.min(length,a.s+a.v*dt);
      if(a.s===length)a.finish=m.t;
    }
    m.place=1+rivals.filter(a=>a.s>m.s||a.finish&&a.finish<m.t).length;
    if(prev<gates[m.gate]&&m.s>=gates[m.gate]&&Math.abs(m.side)<event.width){
      m.splits.push(m.t);
      note('通过 '+(++m.gate)+' / '+gates.length,1);
      if(m.gate===gates.length)m.done=true;
    }
    if(m.t>=traceAt||m.done){
      if(record.length<5600)record.push([Math.round(m.t*100),Math.round(m.s*10),Math.round(m.side*100)]);
      traceAt+=.2;
    }
    if(previous.length>1){
      const t=100*m.t;
      while(ghostIndex<previous.length-2&&previous[ghostIndex+1][0]<t)ghostIndex++;
      const a=previous[ghostIndex],b=previous[ghostIndex+1],f=clamp(0,1,(t-a[0])/Math.max(1,b[0]-a[0]));
      m.ghost={s:(a[1]+(b[1]-a[1])*f)*.1,side:(a[2]+(b[2]-a[2])*f)*.01};
    }
  }
  return m;
}

