// 订阅比分的实际变化。暂停、重开和退出时与所在的比赛面板一起清理。
const css=`
.xm-play{position:absolute;z-index:4;top:clamp(79px,12vh,148px);left:50%;translate:-50% 0;pointer-events:none;isolation:isolate;font:900 16px/1.12 system-ui,"Microsoft YaHei",sans-serif;white-space:nowrap;color:#fffaf0;--accent:#ff8837;--hi:#ffe578;filter:drop-shadow(0 4px 2px #16143346)}
.xm-play.rival{--accent:#33bbdf;--hi:#95fce8}
.xm-play .banner{display:flex;align-items:center;position:relative;gap:.7em;padding:.55em 1.5em .6em .25em;animation:xpEnter .28s cubic-bezier(.11,.81,.3,1.23) both}
.xm-play .banner:before,.xm-play .banner:after{position:absolute;content:'';z-index:-1;inset:0;background:linear-gradient(112deg,#0c2239,#182141 75%,#233859);transform:skew(-14deg);border-radius:.55em;border-top:.14em solid var(--hi);border-bottom:.25em solid var(--accent)}
.xm-play .banner:after{inset:.28em -.65em .28em auto;width:.31em;background:var(--hi);border:0;box-shadow:.43em 0 var(--accent)}
.xm-play .xpGain{margin:-.21em .03em -.18em -.27em;font:italic 1000 2.55em/.98 "Arial Black",Arial,sans-serif;color:var(--hi);text-shadow:0 .065em #ba462a,0 .11em #501d10;letter-spacing:-.045em;-webkit-text-stroke:.019em #522326}
.xm-play.rival .xpGain{text-shadow:0 .065em #0980a3,0 .11em #13445c;-webkit-text-stroke:.019em #18233d}
.xm-play .xpLine{display:grid;gap:.13em;line-height:1.25;min-width:5em;text-align:left}.xm-play .xpLine em{font-size:1.27em;letter-spacing:.02em}.xm-play .xpLine small{font-size:.78em;color:var(--hi);letter-spacing:.06em}
.xm-play .xpTotal{padding-left:.35em;border-left:1px solid #fffbdd3d;font:italic 900 1.64em/1 system-ui;font-variant-numeric:tabular-nums;animation:xpNumber .39s ease-out}
.xm-play .xpStreak{position:absolute;left:50%;top:50%;width:.5em;height:.17em;background:var(--hi);box-shadow:1em 0 var(--accent);transform:rotate(var(--dir));animation:xpStreak .52s ease-out both}
.xm-score-on .notice,.xm-score-on .call{visibility:hidden}
@keyframes xpEnter{from{opacity:.1;transform:translateX(-25%) scale(.6)}to{transform:none}}
@keyframes xpNumber{from{opacity:0;transform:translateY(30%)}to{opacity:1;transform:none}}
@keyframes xpStreak{from{opacity:0;translate:0 0}30%{opacity:1}to{opacity:0;translate:var(--tx) var(--ty)}}
@media(max-width:800px),(max-height:510px){.xm-play{font-size:12px;top:max(70px,17vh)}}
@media(max-width:490px){.xm-play{font-size:11px;top:calc(3% + 84px)}}
@media(prefers-reduced-motion:reduce){.xm-play *{animation:none!important}.xm-play .xpStreak{display:none}}
`;
export function scoreFlash(root){
  const style=document.createElement('style'), slot=document.createElement('div'), live=root.querySelector('.live')||root.host;
  style.textContent=css;root.append(style);
  slot.setAttribute('role','status');slot.className='xm-play';slot.hidden=true;
  (live===root.host?root:live).append(slot);
  const wrap=live===root.host?root.querySelector('.call'):live;
  let home=0,away=0,previous=null,timeout=0,shot='',streak=0,lastTeam=-1,lastStrike=-1;
  function close(){
    clearTimeout(timeout);slot.hidden=true;slot.replaceChildren();
    if(live===root.host)wrap.style.visibility='';else wrap.classList.remove('xm-score-on');
  }
  function show(team,gain,title,sub,total,ms){
    close();slot.classList.toggle('rival',!!team);
    if(live===root.host)wrap.style.visibility='hidden';else wrap.classList.add('xm-score-on');
    const banner=document.createElement('div');banner.className='banner';
    banner.innerHTML='<div class="xpGain"></div><div class="xpLine"><em></em><small></small></div><div class="xpTotal"></div>';
    for(const [selector,value] of [['.xpGain','+'+gain],['em',title],['small',sub],['.xpTotal',total]])banner.querySelector(selector).textContent=value;
    for(let i=0;i<12;i++){
      const spark=document.createElement('i'),a=(i+.5)*Math.PI/6;
      spark.className='xpStreak';spark.style.cssText='--tx:'+Math.cos(a)*16+'em;--ty:'+Math.sin(a)*4.5+'em;--dir:'+a+'rad';banner.append(spark);
    }
    slot.append(banner);slot.hidden=false;timeout=setTimeout(close,ms);
  }
  function update(m){
    const score=m.goals||m.score;
    if(previous!==m){previous=m;home=away=streak=0;shot='';lastTeam=lastStrike=-1;close()}
    if(m.flight){shot=m.flight.kind||m.flight.type||'';lastStrike=m.flight.a?.team??-1}
    if(!score||score[0]===home&&score[1]===away)return;
    const diff=score[0]-home||score[1]-away,team=+(score[1]>away);
    home=score[0];away=score[1];
    if(diff<=0)return;
    const solo=['free','arc','feed'].includes(m.mode);
    let sub=solo?'个人挑战':team?'对方':'我方',title;
    streak=team===lastTeam?streak+1:1;lastTeam=team;
    if(m.goals){title=team?'海风进球':'鹭岛进球';sub=(m.notice||'').split('·').pop().trim()||'进球有效'}
    else if(m.sport==='shuttle'){
      const fault=/触网|出界/.test(m.message);
      title=m.mode==='feed'?'有效回球':fault?(m.message.includes('触网')?'触网判分':'出界判分'):shot==='smash'&&lastStrike===team?'扣杀得分':'落点得分';
      if(m.rally>0)sub+=' · '+m.rally+' 拍';
    }else title=/扣篮/.test(m.message)?'强力扣篮':diff===3?'三分命中':shot==='layup'?'上篮得手':'投篮命中';
    if(!solo&&streak>=2&&!m.goals)sub+=' · 连得 '+streak+' 次';
    show(team,diff,title,sub,solo?home+' 分':home+' ∶ '+away,m.goals?1680:m.mode==='feed'?685:1060);
  }
  return {update,close};
}
