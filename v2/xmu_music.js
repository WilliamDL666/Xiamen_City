// 建南大会堂暂用现有授权配乐伴奏。与喷泉相同的响度基准，门厅隔墙低通。
import {SONGS} from './mediadata.js?v=1012';
import {trim} from './sound_desk.js?v=1012';
export function makeShowMusic(ctx){
  const set=['lujiang','rider','nanputuo','gulangyu'];
  let el,lp,g,current,prev=-1,muffled;
  function update(dt,want){
    const audio=ctx.fieldAudio,ac=audio?.context();
    if(!ac||!want.playing||!want.vol){
      if(el&&!el.paused)el.pause();
      prev=-1;return;
    }
    if(!el){
      el=new Audio();el.loop=true;lp=ac.createBiquadFilter();lp.type='lowpass';
      g=ac.createGain();g.gain.value=0;
      ac.createMediaElementSource(el).connect(lp).connect(g).connect(audio.bus('music'));
    }
    const id=set[want.p%set.length];
    if(current!==id){el.src='../assets/media/'+SONGS.find(it=>it.id===id).file;current=id;prev=-1}
    if(el.paused)el.play().catch(()=>{});
    if(prev!==want.vol||muffled!==want.muffle){
      prev=want.vol;muffled=want.muffle;
      g.gain.setTargetAtTime(trim(id)*prev*.8,ac.currentTime,.18);
      lp.frequency.setTargetAtTime(muffled?690:15800,ac.currentTime,.18);
    }
  }
  return {update};
}
