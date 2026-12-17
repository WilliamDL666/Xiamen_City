// 设计约定 · 厦门单机，Three.js 与原生中文界面，横竖屏自适应。奶油白和橙色，不单独播放声音。
// 继续用场上同一位行人。物理恢复不等待剧情读完，车辆只在选择过程中保持制动。
const scenes = [
  ['下班路上','我刚下班，膝盖磕了一下。先让我缓一缓。','陪他等同事','同事从街角赶过来，陪他走向路边。','联系家人','电话接通了。他说家人一会儿就到，谢谢你留下。'],
  ['洒落的明信片','我的袋子掉了……那些是给朋友寄的明信片。','帮忙捡起来','你把散落的明信片按地址排好，最后一张画着鼓浪屿。','请路人帮忙','路人捡回了最后一张卡片。她看了看，松了口气。'],
  ['去海边的路','我有点害怕，同行的朋友还在找我。','陪着等朋友','朋友赶到，两人决定先在附近休息一会儿。','帮忙报位置','你把附近的路牌念给电话那头的人听。朋友很快找到了这里。']
];
export function roadStory(ctx) {
  if(typeof document==='undefined'||new URLSearchParams(location.search).has('oldstory'))return;
  let panel,story,index=0,wait=0,cooldown=0,settled=false,patient=null;
  function close(){
    if(patient&&!settled)ctx.hospital.rescue();
    patient=null;story=null;if(panel)panel.hidden=true;
  }
  function choose(i){
    if(!story||settled)return;
    if(patient){
      if(i===0)ctx.hospital.escort(patient);
      else ctx.hospital.rescue();
    }
    panel.querySelector('p').textContent=story[3+i*2];
    panel.querySelector('div').hidden=true;
    panel.querySelector('b').textContent=patient?(i?'救援已接手':'已陪同上车 · 请谨慎驾驶'):'已停车处理 · 让行人先走';
    settled=true;wait=4.2;
  }
  function build(){
    panel=document.createElement('aside');panel.id='road-story';panel.setAttribute('aria-live','polite');
    panel.innerHTML='<b></b><p></p><div><button></button><button></button></div>';
    const style=document.createElement('style');
    style.textContent=`
      #road-story{position:fixed;z-index:36;bottom:clamp(92px,17vh,168px);left:50%;transform:translateX(-50%);width:min(396px,91vw);box-sizing:border-box;color:#35291f;background:#fffaf0;border:2px solid #f3cf9f;border-radius:20px;padding:14px 17px 16px;box-shadow:0 5px 0 #ab704a,0 12px 34px #19243750;font:600 15px/1.5 system-ui;pointer-events:auto}
      #road-story b{color:#b14b17;font-size:14px}#road-story p{margin:6px 0 10px}
      #road-story div:not([hidden]){display:flex;gap:9px}
      #road-story button{flex:1;background:#ff7732;color:#311808;border:1px solid #a24a23;border-radius:12px;box-shadow:0 3px #ac4922;font:700 14px/1.25 system-ui;padding:10px 3px;cursor:pointer}
      #road-story button+button{background:#fff0d7;box-shadow:0 3px #cc956c}
      #road-story button:active{transform:translateY(2px)}#road-story button:focus-visible{outline:3px solid #266679}
      @media(max-height:465px){#road-story{bottom:64px;padding:7px 11px}}
    `;
    document.head.append(style);document.body.append(panel);
    panel.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>choose(i));
    window.addEventListener('keydown',e=>{
      if(!story||settled||e.repeat||e.altKey||e.metaKey||e.ctrlKey||!['KeyQ','KeyE'].includes(e.code)||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName))return;
      e.preventDefault();e.stopImmediatePropagation();choose(e.code==='KeyQ'?0:1);
    },true);
  }
  return {
    start(impulse,p){
      const send=impulse>=5&&ctx.hospital&&!ctx.hospital.care.s.escort;
      if(story||(!send&&cooldown>0)||ctx.getMode?.()!=='drive')return false;
      if(!panel)build();
      patient=send?p:null;
      story=send?['行人需要帮助','我摔伤了，可以陪我去中山医院吗？','送去急诊','已标出急诊落客区。停车下车后，陪同到分诊台。','联系救援','救援人员已到场。']:scenes[index++%scenes.length];
      wait=send?20:13;cooldown=22;settled=false;
      panel.hidden=false;panel.querySelector('div').hidden=false;
      panel.querySelector('b').textContent='紧急制动  /  '+story[0];
      panel.querySelector('p').textContent=story[1];
      panel.querySelectorAll('button').forEach((b,i)=>b.textContent=(i?'E  ':'Q  ')+story[2+i*2]);
      return true;
    },
    tick(dt){
      cooldown=Math.max(0,cooldown-dt);
      if(!story)return false;
      wait-=dt;
      if(wait<=0){if(settled)close();else choose(patient?1:0);}
      return !!story&&!settled;
    },close
  };
}
