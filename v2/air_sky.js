import {dayLife,addWake} from './sky_life.js?v=841';
import {makeAviationModels} from './aviation_models.js?v=841';
import {NIGHT_GLSL} from './night_sky.js?v=841';
export function makeRotorSound(ctx,source){
  let ac=null,gain,osc,pulse,pulseGain,filter;const enabled=()=>document.getElementById('snd')?.classList.contains('on');
  function ensure(){if(ac?.state==='closed')ac=null;if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();gain=ac.createGain();gain.gain.value=0;filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=230;osc=ac.createOscillator();osc.type='sawtooth';osc.frequency.value=86;pulse=ac.createOscillator();pulse.type='sine';pulse.frequency.value=23;pulseGain=ac.createGain();pulseGain.gain.value=0;pulse.connect(pulseGain);pulseGain.connect(gain.gain);osc.connect(filter);filter.connect(gain);gain.connect(ac.destination);osc.start();pulse.start();}catch(e){return;}}if(ac.state==='suspended')ac.resume().catch(()=>{});}
  const warm=()=>{if(enabled()&&source())ensure();};addEventListener('keydown',warm);addEventListener('pointerdown',e=>{if(e.target.closest?.('#snd'))ensure();else warm();});
  addEventListener('visibilitychange',()=>{if(!ac||ac.state==='closed')return;if(document.hidden){gain.gain.setValueAtTime(0,ac.currentTime);pulseGain.gain.setValueAtTime(0,ac.currentTime);ac.suspend().catch(()=>{});}else if(enabled()&&source())ensure();});
  let silent=0;
  const tick=dt=>{if(!ac||ac.state==='closed')return;const p=source(),d=p?ctx.camera.position.distanceTo(p):Infinity,level=enabled()&&!document.hidden&&d<850?.036/(1+(d/150)**2):0;if(level>0&&ac.state==='suspended')ac.resume().catch(()=>{});gain.gain.setTargetAtTime(level,ac.currentTime,.12);pulseGain.gain.setTargetAtTime(level*.5,ac.currentTime,.12);silent=level?0:silent+dt;if(silent>4&&ac.state==='running')ac.suspend().catch(()=>{});};
  addEventListener('pagehide',()=>{if(ac&&ac.state!=='closed')ac.close();});return {tick,warm,state:()=>({context:ac?.state||'none',enabled:!!enabled()})};
}
export function makeAirSky(ctx){
  if(ctx.skyTraffic)return ctx.skyTraffic;const T=ctx.THREE,models=ctx.aviationModels||(ctx.aviationModels=makeAviationModels(T)),root=new T.Group();root.name='空中交通与流星';root.userData.noFarCull=true;root.userData.metroKeep=true;ctx.scene.add(root);
  const plane=models.plane(),heli=models.helicopter();root.add(plane,heli.root);plane.visible=heli.root.visible=false;
  const tail=new Float32Array(32*3),colors=new Float32Array(32*3);for(let i=0;i<32;i++){const k=1-i/31;colors[i*3]=.25+.75*k;colors[i*3+1]=.35+.6*k;colors[i*3+2]=.65+.35*k;}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(tail,3));geo.setAttribute('color',new T.BufferAttribute(colors,3));
  const meteor=new T.Line(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,fog:false}));meteor.frustumCulled=false;meteor.renderOrder=-1;root.add(meteor);
  let time=0,planeWait=8,heliWait=15,meteorWait=12,planeRun=null,heliRun=null,streak=null,wasNight=false,meteors=0,installedDome=null;
  const nightUniforms={uMeteorHead:{value:new T.Vector3(0,1,0)},uMeteorTail:{value:new T.Vector3(0,1,0)},uMeteorStrength:{value:0}};
  const disabled=/[?&]noairlife(?:&|$)/.test(location.search);root.visible=!disabled;
  const sound=makeRotorSound(ctx,()=>ctx.heliTour?.busy()?ctx.heliTour.position():!disabled&&heli.root.visible?heli.root.position:null);
  const life=disabled||new URLSearchParams(location.search).has('oldskylife')?null:dayLife(ctx,root);
  if(life)addWake(plane);
  // 过境客机与机场班次分离。横向掠过当前可见的天际线，保留直升机与夜间流星。
  function spawnPlane(){
    if(life){
      const c=ctx.camera.position,f=ctx.camera.getWorldDirection(new T.Vector3());f.y=0;
      if(f.lengthSq()<.01)f.z=-1; f.normalize();
      const sign=Math.sin(time)>.1?1:-1,dx=-f.z*sign,dz=f.x*sign;
      planeRun={t:0,x:c.x+f.x*590-dx*1620,z:c.z+f.z*590-dz*1620,dx,dz,y:Math.max(480,c.y+340)};
      plane.rotation.y=Math.atan2(dx,dz);return;
    }
    const c=ctx.camera.position,a=ctx.places?.airport?.frame?.O||[3000,-8500],dx=a[0]-c.x,dz=a[1]-c.z,L=Math.hypot(dx,dz)||1;planeRun={t:0,x:c.x-dx/L*2800,z:c.z-dz/L*2800,dx:dx/L,dz:dz/L,y:Math.max(1100,c.y+350)};plane.rotation.y=Math.atan2(dx,dz);}
  function spawnHeli(){const p=ctx.camera.position,anchors=[[9250,-2200],[6800,300],[3200,1900],[-500,1450],[-3200,-500]];anchors.sort((a,b)=>Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z));const [x,z]=anchors[0];heliRun={t:0,x:x+1500,z:z+200};heli.root.rotation.y=-Math.PI/2;}
  (ctx.onFrame=ctx.onFrame||[]).push(dt=>{
    dt=Math.min(.1,Math.max(0,dt||0));time+=dt;const sand=ctx.U.uSand.value>.5,night=ctx.U.uNight.value>.8,day=!disabled&&!sand&&!night;
    if(!disabled&&ctx.skyDome&&ctx.skyDome!==installedDome){ctx.skyDome.setNight({uniforms:nightUniforms,glsl:NIGHT_GLSL});installedDome=ctx.skyDome;}
    if(installedDome&&ctx.look?.nightSky)ctx.look.nightSky.visible=false;
    meteor.visible=!installedDome;
    if(root.parent!==ctx.scene)ctx.scene.add(root);
    if(life)life(time,day&&ctx.U.uNight.value<.5);
    if(day){if(!planeRun&&(planeWait-=dt)<=0)spawnPlane();if(!heliRun&&(heliWait-=dt)<=0)spawnHeli();}
    plane.visible=day&&!!planeRun;heli.root.visible=day&&!!heliRun;
    if(planeRun){planeRun.t+=dt;const p=planeRun;const d=p.t*(life?94:150);plane.position.set(p.x+p.dx*d,p.y-Math.min(life?35:300,p.t*(life?1:3)),p.z+p.dz*d);if(p.t>(life?46:65)){planeRun=null;planeWait=life?28:55;}}
    if(heliRun){heliRun.t+=dt;const h=heliRun,x=h.x-h.t*60,z=h.z+Math.sin(h.t*.03)*100;heli.root.position.set(x,Math.max(0,ctx.ground(x,z))+160,z);heli.rotor.rotation.y+=dt*38;heli.tailRotor.rotation.x+=dt*90;if(h.t>50){heliRun=null;heliWait=85;}}
    if(!disabled&&night&&!sand){if(!wasNight)meteorWait=12;if(!streak&&(meteorWait-=dt)<=0){streak={t:0,a:Math.random()*Math.PI*2};meteors++;}if(streak){streak.t+=dt;meteor.position.copy(ctx.camera.position);const phase=streak.t/1.2;for(let i=0;i<32;i++){const u=phase-i/31*.24,x=Math.cos(streak.a)*4500-u*1500,y=4300-u*850,z=Math.sin(streak.a)*4500+u*650;tail[i*3]=x;tail[i*3+1]=y;tail[i*3+2]=z;}geo.attributes.position.needsUpdate=true;meteor.material.opacity=Math.sin(Math.min(1,phase)*Math.PI)*.85;if(phase>=1){streak=null;meteorWait=30+Math.random()*40;}}}else{streak=null;meteor.material.opacity=0;}
    if(streak){nightUniforms.uMeteorHead.value.set(tail[0],tail[1],tail[2]).normalize();nightUniforms.uMeteorTail.value.set(tail[93],tail[94],tail[95]).normalize();}
    nightUniforms.uMeteorStrength.value=streak?meteor.material.opacity:0;
    wasNight=!disabled&&night&&!sand;sound.tick(dt);
  });
  return ctx.skyTraffic={state:()=>({time,plane:plane.visible?plane.position.toArray():null,helicopter:heli.root.visible?heli.root.position.toArray():null,meteor:!!streak,meteors,nightShader:!!installedDome,audio:sound.state()}),sound};
}
