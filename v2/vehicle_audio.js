// V12四冲程按每转6次点火合成声浪；无录音文件，遵守原「声音」开关。
export function v12Tone(speed,throttle) {
  const kmh=Math.abs(Number(speed)||0)*3.6,limits=[0,35,70,110,160,220,300];let gear=0;while(gear<limits.length-2&&kmh>=limits[gear+1])gear++;
  const rpm=kmh<1&&!throttle?850:Math.min(8100,2200+Math.min(1,(kmh-limits[gear])/(limits[gear+1]-limits[gear]))*4200+(throttle?1500:0));return {rpm,gear:gear+1,hz:rpm/60*6};
}
export function makeVehicleAudio(ctx,drive) {
  if(ctx.vehicleAudio)return ctx.vehicleAudio;let ac=null,master=null,filter=null,voices=[],throttle=false,rpm=850,quiet=0;
  const on=()=>!!document.getElementById('snd')?.classList.contains('on'),selected=()=>drive.carModelId||ctx.garage?.G.cur;
  const selectedCar=()=>drive.vehicle==='car'&&selected()==='lambo',driving=()=>selectedCar()&&ctx.getMode?.()==='drive'&&drive.S.on&&(ctx.vehicleEnergy?.state().amount??1)>0&&!ctx.vehicleEnergy?.busy(),audible=()=>driving()&&on()&&!document.hidden;
  function ensure(){if(!selectedCar()||!on()||document.hidden)return;try{if(ac?.state==='closed'){ac=null;voices=[];}if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=0;filter=ac.createBiquadFilter();filter.type='lowpass';filter.Q.value=.6;filter.connect(master);master.connect(ac.destination);
      const real=new Float32Array(25),imag=new Float32Array(25);for(let i=1;i<25;i++)imag[i]=(i%3===0?.32:1)/i;const wave=ac.createPeriodicWave(real,imag);
      for(const[mult,gain]of[[1,.55],[1.006,.25],[.5,.20]]){const o=ac.createOscillator(),g=ac.createGain();o.setPeriodicWave(wave);g.gain.value=gain;o.connect(g);g.connect(filter);o.start();voices.push({o,mult});}}
      if(ac.state==='suspended')ac.resume();}catch(e){console.warn('V12声音',e);}}
  const key=e=>{if(e.type==='keyup'&&['KeyW','ArrowUp'].includes(e.code))throttle=false;if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName||''))return;if(['KeyW','ArrowUp'].includes(e.code))throttle=e.type==='keydown';if(e.type==='keydown')ensure();};
  addEventListener('keydown',key);addEventListener('keyup',key);addEventListener('pointerdown',ensure);addEventListener('blur',()=>{throttle=false;});document.getElementById('snd')?.addEventListener('click',ensure);
  (ctx.onFrame=ctx.onFrame||[]).push(dt=>{const target=v12Tone(drive.S.v,throttle),active=audible();rpm+=(target.rpm-rpm)*(1-Math.exp(-Math.max(0,dt||0)*6));if(!ac||ac.state!=='running')return;const t=ac.currentTime;
    master.gain.setTargetAtTime(active?.035:0,t,.08);filter.frequency.setTargetAtTime(Math.min(4800,700+rpm*.48),t,.08);for(const{o,mult}of voices)o.frequency.setTargetAtTime(rpm/60*6*mult,t,.06);
    quiet=active?0:quiet+(dt||0);if(quiet>4&&ac.state==='running')ac.suspend();});
  addEventListener('pagehide',()=>{for(const{o}of voices)try{o.stop();}catch(e){}if(ac&&ac.state!=='closed')ac.close();voices=[];});
  return ctx.vehicleAudio={state:()=>({type:'synth-v12',enabled:on(),active:audible()&&ac?.state==='running',rpm,hz:rpm/60*6,context:ac?.state||'未创建',throttle})};
}
