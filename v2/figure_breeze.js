// 单步受限的阻尼弹簧，切换待机/奔跑时保留速度。状态归每个骨架实例所有。
export function followMotion(r,clock,t,moving,run,jump,sit,wave){
  const a=r.dynamic??={last:clock,curl:0,tilt:0,cloth:0,vc:0,vt:0,vh:0,
    hem:r.hips.getObjectByName('fabric'),smile:r.head.getObjectByName('smile')};
  const elapsed=Math.min(.1,Math.max(0,clock-a.last));
  a.last=clock;
  const beat=moving?Math.sin(t*2):0,rock=moving?Math.sin(t):0;
  const curl=jump?.27:moving?(run?.15:.08)+beat*(run?.19:.12):.018*Math.sin(clock*2.4);
  const tilt=Math.sin(clock*1.66)*.032+rock*(run?.156:.082);
  const swing=sit?0:jump?.125:(moving?.078+.094*rock:.024*Math.sin(clock*2));
  const steps=Math.ceil(elapsed*100);
  for(let j=0;j<steps;j++){
    const h=elapsed/steps;
    a.vc+=((curl-a.curl)*260-a.vc*19)*h;
    a.vt+=((tilt-a.tilt)*175-a.vt*15)*h;
    a.vh+=((swing-a.cloth)*125-a.vh*14)*h;
    a.curl+=a.vc*h;a.tilt+=a.vt*h;a.cloth+=a.vh*h;
  }
  r.fringe.rotation.set(-a.curl*.25-.009*Math.sin(clock*1.8),a.tilt*.29,a.tilt*.41);
  if(r.tail)r.tail.rotation.set(a.curl,a.tilt*.6,a.tilt);
  if(a.hem)a.hem.rotation.set(a.cloth*.72,a.tilt*.52,-.34*a.cloth);
  if(a.smile){
    const happy=wave||r.cheer;
    a.smile.scale.x=1+(happy?.21:.017*Math.cos(clock*1.7));
    a.smile.scale.y=1+(happy?.32:0);
    if(happy)r.eyelids.scale.y*=.82;
  }
}
// 所有配饰并入原蒙皮，不额外增加绘制调用。
export function accessories(T,L,head,spine,arm,cy,add,oval,tube){
  const gold='#ffce78',edge='#986842',dark='#263046';
  if(L.watch||L.acc==='watch'){
    const c=L.acc==='watch'?L.accColor||dark:dark;
    add(new T.CylinderGeometry(.066,.064,.037,18),c,arm,-.196,.71,0);
    for(const z of [-1,1])add(new T.CylinderGeometry(.067,.067,.004,18),gold,arm,-.196,.71+z*.018,0);
    oval(arm,gold,-.196,.71,.064,.037,.035,.009);
    oval(arm,'#1b2944',-.196,.71,.071,.031,.03,.006);
    tube(arm,'#9cd6ef',[[-.21,.718,.077],[-.196,.71,.079],[-.18,.723,.077]],.003);
  }
  if(L.chain||L.acc==='necklace'){
    const c=L.acc==='necklace'?L.accColor||gold:gold;
    const line=[[-.087,1.15,.047],[-.094,1.11,.101],[-.058,1.046,.121],[0,.969,.136],[.058,1.046,.121],[.094,1.11,.101],[.087,1.15,.047]];
    tube(spine,edge,line,.0044);
    tube(spine,c,line.map(([x,y,z])=>[x,y+.001,z+.003]),.0036);
    add(new T.OctahedronGeometry(.026),gold,spine,0,.949,.141,.83,1.22,.41);
    add(new T.OctahedronGeometry(.018),'#1ba5aa',spine,0,.95,.148,.73,1.13,.4);
  }
  if((L.phones||L.acc==='headphones')&&!L.helmet){
    const c=L.acc==='headphones'?L.accColor||dark:dark;
    const band=Array.from({length:15},(_,i)=>{const a=i*Math.PI/14;return [.249*Math.cos(a),cy+.281*Math.sin(a),.014]});
    tube(head,dark,band,.021);tube(head,gold,band.map(([x,y,z])=>[x,y,z+.02]),.004);
    for(const s of [-1,1]){
      oval(head,'#191d30',s*.211,cy-.022,.042,.047,.079,.073);
      oval(head,c,s*.244,cy-.022,.042,.035,.075,.066);
      add(new T.TorusGeometry(.043,.005,6,24),gold,head,s*.274,cy-.022,.042,1,1,1,0,Math.PI*.5);
      oval(head,'#73cde5',s*.279,cy-.022,.042,.005,.017,.017);
    }
  }
}
