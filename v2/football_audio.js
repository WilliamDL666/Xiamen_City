// 复用城市声场和音量开关。所有合成声部都由这场比赛创建，退场立即释放。
export function matchAudio(ctx){
  let noise,ac;
  const live=new Set();
  function cue(event){
    const audio=ctx.fieldAudio;
    if(!audio?.live?.()||!(ac=audio.context?.()))return;
    const dest=audio.bus?.(event==='goal'?'env':event==='whistle'||event==='end'?'ui':'person');
    if(!dest)return;
    const now=ac.currentTime;
    function play(src,volume,hold,offset=0,attack=.005,filter=null){
      const start=now+offset;
      const mix=ac.createGain();
      mix.gain.setValueAtTime(.0001,start);
      mix.gain.exponentialRampToValueAtTime(volume,start+attack);
      mix.gain.exponentialRampToValueAtTime(.0001,start+hold);
      if(filter)src.connect(filter).connect(mix);else src.connect(mix);
      mix.connect(dest);live.add(src);
      src.onended=()=>{live.delete(src);mix.disconnect();filter?.disconnect();src.disconnect()};
      src.start(start);src.stop(start+hold+.01);
    }
    function tone(from,to,gain,duration,delay=0){
      const src=ac.createOscillator();
      src.frequency.setValueAtTime(from,now+delay);
      src.frequency.exponentialRampToValueAtTime(to,now+delay+duration*.74);
      play(src,gain,duration,delay);
    }
    function air(hz,gain,duration,delay=0,attack=.008,q=.75){
      if(!noise){
        noise=ac.createBuffer(1,Math.floor(ac.sampleRate*2.5),ac.sampleRate);
        const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      }
      const band=ac.createBiquadFilter();band.type='bandpass';band.frequency.value=hz;band.Q.value=q;
      const src=ac.createBufferSource();src.buffer=noise;
      play(src,gain,duration,delay,attack,band);
    }
    switch(event){
      case 'end':
      case 'whistle':{
        for(const t of event==='end'?[0,.27,.6]:[0]){
          const long=event==='whistle'||t>.5;
          tone(2380,2190,.039,long?.49:.23,t);
          tone(2470,2250,.024,long?.45:.21,t);
          air(2950,.057,.17,t);
        }
        break;
      }
      case 'goal':
        air(590,.37,2.36,0,.28,1.47);
        air(1140,.27,2.18,.13,.31);
        for(let i=0;i<16;i++)air(1400+i*122,.049,.087,.18+i*.083+.028*Math.sin(i));
        break;
      case 'post':
        tone(711,680,.082,.47);tone(1367,1240,.051,.29);air(1780,.104,.12);break;
      case 'save':
        air(475,.26,.28);tone(162,85,.092,.14);break;
      case 'slide':
        air(2300,.11,.43,0,.034);break;
      case 'shot':
        tone(174,61,.32,.18);air(860,.29,.17);air(3050,.081,.09);break;
      case 'pass':
        tone(153,86,.18,.12);air(1270,.16,.09);break;
    }
  }
  function close(){
    for(const src of live){src.stop();src.disconnect()}
    live.clear();noise=null;
  }
  return {cue,close};
}
