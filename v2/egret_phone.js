/* 设计说明：《厦门online》单人城市生活，Three.js 网页游戏内手机。桌面优先，
 * 适配窄屏，沿用生活面板的 GameUI、奶油色和岛城插画，不添加声音和振动。
 * 小鹭、八位原作居民，简体中文。一次只更新手机内的当前视图。 */
import {appIcon,appHeader} from './wave_art.js?v=1012';
import {makeEgretLife,neighbors,clockText,ids} from './egret_core.js?v=1012-lu1';
import {icon,skin} from './egret_design.js?v=1012-lu1';

const escape=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const badge=n=>n?`<em>${Math.min(99,n)}</em>`:'';
const button=(name,op,key='',cls='eg-flat')=>`<button type="button" class="${cls}" data-el="${escape(op)}" data-ek="${escape(key)}">${escape(name)}</button>`;
const hero=(art,title,desc)=>`<div class="eg-art"><img alt="" src="${appHeader(art)}"><b>${escape(title)}</b><small>${escape(desc)}</small></div>`;
const date=t=>'第 '+(Math.floor(t/1440)+1)+' 天 · '+clockText(t);
const tabs=[['lu','小鹭'],['list','街坊'],['dates','邀约'],['paper','城事']];
export function egretApp(c){
 if(!c?.egret)return '';
 return `<button class="xp-app" data-go="egret"><img src="${icon}" alt=""><span>小鹭</span>${badge(c.egret.total())}</button>`;
}

// 游戏已有按键在 window 上，必须在它们之前保护输入法和数字键。
let keyboard;
if(typeof window!=='undefined')window.addEventListener('keydown',e=>{
 if(e.target?.closest?.('#gphone .eg'))keyboard?.(e);
},true);

export function installEgret(ctx,ph){
 if(ctx.egret)return;
 const style=document.createElement('style');style.textContent=skin;document.head.append(style);
 const phone=ctx.phoneUI,open=()=>phone.open&&phone.page==='egret';
 let section='lu',who='lu',details=false,notice='',ready=false,lastPulse=0;
 const drafts={},F=()=>ph.querySelector('.eg'),many=()=>ids.reduce((n,w)=>n+model.unread(w),0);
 const bridge=location.hostname==='127.0.0.1'&&location.protocol==='http:'?window.xmEgretSend:null;
 let storage;try{storage=localStorage}catch{}
 const model=makeEgretLife(ctx,{storage,bridge,changed:()=>{if(open())draw(false)},guide:()=>window.__v2?.guide?.items||[],isPlaying:()=>!document.querySelector('#load,#xtitle,#xcc,.xidc-bar')});
 const {s,state}=model;
 const clear=()=>{notice='';details=false};
 const pal=()=>model.dateInfo();
 const pictures={lin:'ferry',qin:'qin',min:'guide',cai:'job_stall',chen:'chen',zhou:'shop',hai:'gift',shen:'fort'};
 const portrait=w=>`<img class="eg-portrait${w==='lu'?'':' eg-avatar-npc'}" alt="" src="${w==='lu'?icon:'../assets/ui/npc/'+pictures[w]+'.webp'}">`;
 function show(sectionName,id='lu'){
   clear();section=sectionName;who=ids.includes(id)?id:'lu';
   if(!phone.open)phone.toggle(true);
   if(phone.page!=='egret'){phone.page='egret';phone.render()}else draw(true);
 }
 function go(k){
   if(k==='map'){phone.toggle(false);window.__v2?.mini?.open();return}
   if(!['work','task','food','news','wallet','links','photos'].includes(k))return;
   if(['news','links','work','photos'].includes(k)&&!ctx.phonePages[k])return say('手机应用还在准备中，稍后再试。');
   phone.page=k;phone.render();ph.querySelector('.bd').scrollTop=0;
 }
 function say(s){notice=s;draw(false)}
 function nextDay(){
   const m=model.mood();return '心情 '+m+'  ·  体力 '+Math.round(ctx.game.S.st)+'  ·  '+(ctx.wallet?.infinite?'无限金钱':'¥'+Math.round(ctx.wallet?.money||0));
 }
 function list(){
   return hero('links','给谁捎句话？','8 位街坊  ·  每个人有自己的记忆')+
    ids.slice(1).sort((a,b)=>model.unread(b)-model.unread(a)).map(w=>{
     const t=s.threads[w],p=ctx.contacts?.core.D.people[w],last=t.msgs.at(-1);
     return `<button class="eg-list" data-el="chat" data-ek="${w}">${portrait(w)}
     <div class="eg-one"><b>${neighbors[w][0]}</b> <span class="eg-chip">${escape(p?.where||neighbors[w][1])}</span>
     <small>${escape(last?(last.me?'我 · ':'')+last.text:neighbors[w][2])}</small></div>${badge(model.unread(w))} ›</button>`;
    }).join('');
 }
 function invited(){
   const a=pal(),p=ctx.living?.S.task,met=s.lastDone===Math.floor(model.now()/1440);
   const title=a?a.title:met?'今天的约已完成':'今天想约谁？';
   let cards=hero('photos',title,nextDay());
   if(a){
     const btn=a.accepted?button('继续同行','close','','eg-primary'):button('接受邀约','accept','','eg-primary');
     cards+=`<div class="eg-card"><div class="eg-head">${portrait(a.w)}<div class="eg-one"><b>${neighbors[a.w][0]}</b><small data-eg-time></small></div></div>
     <p>${a.how}${a.kind==='walk'&&a.accepted?' · <span data-eg-m></span>':''}</p>
     <small>相约 3 小时（游戏内）。完成后好感 +5、心情 +6，每个游戏日一次。</small>
     <div class="eg-strip">${btn}${button(a.accepted?'提前告别':'改天吧','cancel')}${button('发消息','chat',a.w)}</div></div>`;
   }else cards+=`<div class="eg-card"><b>${met?'明天再见':'可以约饭、出游、拍照或下厨'}</b><p>${met?'再看看街坊们今天的消息吧。':'给街坊发“一起散步吧”，也可以等朋友主动来约。'}</p>${button('找街坊聊聊','list','','eg-primary')}</div>`;
   if(p)cards+=`<div class="eg-card"><div class="eg-label">${appIcon('xp:living')} 心情任务 · ${escape(p.who)}</div><b class="eg-title">${escape(p.n)}</b><p>${escape(p.desc)}</p>${button((p.accepted?'进行中':'去接任务')+' · ¥'+p.pay,'life','today')}</div>`;
   return cards;
 }
 function paper(){
  return hero('news','我的鹭岛小报','在这座城，做过的事会留下痕迹')+
   `<div class="eg-strip">${button('打开鹭岛早报','page','news')}${button('看看相册','page','photos')}</div>`+
   (s.stories.length?[...s.stories].reverse().map(v=>`<article class="eg-card"><small>${date(v.at)}</small><b class="eg-title">${escape(v.title)}</b><p>${escape(v.body)}</p>${button('和'+neighbors[v.w][0]+'聊聊','chat',v.w)}</article>`).join(''):
    '<div class="eg-card">还没登报。拍张照、送一份手信、做道家常菜或跑完一次城市赛，就能看到新的故事。</div>');
 }
 function press(){
  const v=s.stories.at(-1);
  return v?`<div class="it"><b class="t"><i>街坊</i>${escape(v.title)}</b>${escape(v.body)}<small>${date(v.at)}</small><div class="bs"><button class="m" data-eg-paper>看我的鹭岛小报</button></div></div>`:'';
 }
 function head(){
   const n=neighbors[who],p=ctx.contacts?.core.D.people[who];
   return `<div class="eg-head">${portrait(who)}<div class="eg-one"><b>${n[0]}</b><small>${escape(p?.role||n[1])}</small></div>${button(details?'返回聊天':state.connected?'在线 · 记忆':'本地 · 记忆','settings','','eg-scope')}</div>`;
 }
 function preferences(){
   const memory=model.facts(who);
   const privacy='手动发消息时，会将本次文字、最近 4 条对话和少量游戏信息（心情、位置、记忆、行动建议）送到 OpenAI。请勿输入个人隐私或密钥。';
   return `<div class="eg-card"><b>${neighbors[who][0]}记得的事</b><p>${memory.length?memory.map(escape).join('<br>'):'告诉我“叫我阿南”或“我喜欢看海”，我就能记住。'}</p>
   <small>记忆和聊天保存在当前浏览器的游戏存档中。每人保留最近 26 条消息。</small></div>
   <div class="eg-card"><b>${state.connected?'在线对话已开启':'本地对话'}</b>
   <p>${state.available?privacy:'使用游戏内的词句和规则回复。无需登录，不会联网或扣费。'}</p>
   ${state.available?'<small>仅限支持地区的本机试玩。每 24 小时 50 次，单机本期累计预留上限 4.50 美元。关页后恢复本地。</small><div class="eg-strip">'+button(state.connected?'关闭在线对话':'同意并开启在线对话','online','','eg-primary')+'</div>':''}</div>`;
 }
 function picks(){
   const a=pal(),m=ctx.living?.S.task,last=s.stories.at(-1);
   const options=who==='lu'?[
     [a?'links':'xp:living',a?neighbors[a.w][0]+' · '+a.title:m?.n||'今天的好心情',a?a.how:m?.desc||'查看心情，挑个合适的活动',a?'dates':'ask','今天心情如何'],
     ['ferry','约阿琴去散步','给鼓浪屿的导游发条消息','chat','qin'],
     ['news',last?.title||'打开鹭岛小报',last?.body||'看看自己的足迹和街坊回信','paper','']
   ]:[['pin','去哪里找你？',ctx.contacts?.core.D.people[who]?.where||'问问街坊在哪儿','ask','你在哪里'],['food','下顿一起吃','约一顿热腾腾的饭','ask','一起吃饭吧']];
   return '<div class="eg-pick"><small>从这里开始</small></div>'+options.map(([ic,title,sub,op,key])=>
    `<button class="eg-list eg-tip" data-el="${op}" data-ek="${key}">${appIcon(ic)}<div class="eg-one"><b>${escape(title)}</b><small>${escape(sub)}</small></div>›</button>`).join('');
 }
 function chat(){
   const t=s.threads[who],name=neighbors[who][0],items=t.msgs;
   const messages=items.map(m=>{
     const choices=!m.me&&Array.isArray(m.buttons)&&m.i===items.at(-1)?.i?m.buttons.map((b,i)=>button(b.label,b.kind,b.id,i?'eg-flat':'eg-primary')).join(''):'';
     return `<div class="eg-note${m.me?' me':''}"><div class="eg-tag">${m.me?'我':escape(m.source)} · ${clockText(m.at)}</div><div class="eg-say">${escape(m.text)}</div>${choices?'<div class="eg-strip">'+choices+'</div>':''}</div>`;
   }).join('');
   const prompt=who==='lu'?['附近打工','冰箱有什么','去看日落']:['有活吗','一起散步','还记得我吗'];
   const intro=!items.length?hero(who==='lu'?'stamp':'links',who==='lu'?'今天去哪儿？':name+'的来信',who==='lu'?nextDay():ctx.contacts?.core.D.people[who]?.where||'厦门')+`<div class="eg-note"><div class="eg-say">${neighbors[who][2]}</div></div>`+picks():'';
   const budget=state.connected&&state.left!=null?'近 24 小时可用 '+state.left+' 次 · 累计预留 $'+state.amount.toFixed(3):'';
   return `${head()}<div class="eg-scroll" role="log" aria-live="polite">${details?preferences():intro+messages+(state.busy===who?'<small>正在回复…</small>':'')}</div>
   ${details?'':`<div class="eg-suggest">${prompt.map(q=>button(q,'ask',q,'')).join('')}</div>
    <div class="eg-entry"><input aria-label="给${name}发消息" type="text" placeholder="和${name}聊聊…" value="${escape(drafts[who])}" maxlength="180" autocomplete="off" spellcheck="false"><button class="eg-primary" data-el="send" ${state.busy?'disabled':''}>发送</button></div>`}
   <div class="eg-stat">${escape(!state.storageOK?'存储空间不足，仅本次有效':state.status?state.status+'，已用本地回复':budget)}</div>`;
 }
 function layout(){
   const active=section==='chat'?'list':section,chatting=section==='lu'||section==='chat';
   if(chatting)model.seen(who);
   const menu=tabs.map(([key,label])=>`<button type="button" data-el="${key}" class="${key===active?'yes':''}" aria-pressed="${key===active}">${label}${badge(key==='list'?many()-model.unread('lu'):key==='lu'?model.unread('lu'):key==='dates'&&s.date?1:0)}</button>`).join('');
   return `<div class="eg-tabs">${menu}</div>${notice?'<div class="eg-info" role="status">'+escape(notice)+'</div>':''}${chatting?chat():'<div class="eg-scroll">'+(section==='list'?list():section==='dates'?invited():paper())+'</div>'}`;
 }
 function pulse(){
   const time=ph.querySelector('[data-eg-time]'),a=pal();if(!a||!time)return;
   time.textContent=(a.accepted?'同行中 · ':'待回复 · ')+Math.floor(a.remaining/60)+'时'+a.remaining%60+'分';
   const metres=ph.querySelector('[data-eg-m]');if(metres)metres.textContent=Math.floor(a.m)+' / 120 米';
 }
 function bottom(){
   const el=F()?.querySelector('.eg-scroll');if(el&&!details&&['chat','lu'].includes(section)&&s.threads[who].msgs.length)el.scrollTop=el.scrollHeight;
   pulse();
 }
 function draw(reset){
   if(!open()||!F())return;
   const el=F(),input=el.querySelector('input'),typing=input&&document.activeElement===input;
   if(typing&&composing&&!reset){defer=true;return}
   const pos=el.querySelector('.eg-scroll')?.scrollTop||0;
   el.innerHTML=layout();
   if(!reset)el.querySelector('.eg-scroll').scrollTop=pos;
   if(typing&&!reset)el.querySelector('input')?.focus({preventScroll:true});
   bottom();
 }
 let composing=false,defer=false;
 function send(q){
   if(state.busy)return;
   const input=F().querySelector('input'),val=q||input.value.trim();
   if(!val||composing)return;
   if(!q){drafts[who]='';input.value=''}
   notice='';model.send(who,val).catch(()=>{state.busy=null;say('这条没发出去，换句话试试。')});
 }
 function act(op,key){
   const C=ctx.contacts;
   if(tabs.some(t=>t[0]===op)||op==='chat')return show(op,key);
   if(op==='online'){details=false;return model.setOnline(!state.connected)}
   if(op==='settings'){details=!details;notice='';return draw(true)}
   if(op==='send'||op==='ask')return send(op==='ask'?key:'');
   if(op==='page')return go(key);
   if(op==='close')return phone.toggle(false);
   if(op==='life'&&['today','bag','shop'].includes(key)){
     if(!ctx.living)return say('生活应用正在准备中。');
     phone.toggle(false);if(key==='shop'&&ctx.hypermarket)return ctx.hypermarket.open();
     return ctx.living.open(key);
   }
   if(op==='accept'){
     if(!model.accept())return say('请先结束当前同行，或查看这次邀约是否还有效。');
     notice='已约好。收起手机，步行时就能看到同行伙伴。';return draw(true);
   }
   if(op==='cancel'){notice='';return model.cancel()}
   if(op==='find'&&C?.core.WHO.includes(key))return C.lead(key);
   if(op==='work'&&ctx.work?.jobs?.().some(j=>j.id===key&&j.open&&!j.locked)&&ctx.work.go(key))return phone.toggle(false);
   if(op==='spot'){
     const p=model.places().find(v=>v.name===key);
     if(p&&ctx.quests){ctx.quests.navTo({x:p.x,z:p.z,n:p.name,d:'小鹭推荐',r:12});return phone.toggle(false)}
   }
   if(op==='track'&&C?.core.mine(who)?.id===key){
     ctx.quests.setTrack('tp:ct:'+key);return phone.toggle(false);
   }
   if(op==='take'&&C?.core.by.get(key)?.who===who&&C.askJob(who,key))return phone.toggle(false);
   say('这条建议已过期或地点尚未开放，重新问一次吧。');
 }
 keyboard=e=>{
   const inText=e.target.matches('input');
   if(e.code==='Escape'&&!e.isComposing){e.stopImmediatePropagation();if(details){details=false;draw(true)}else phone.toggle(false);return}
   if(!inText&&e.code!=='Tab'&&e.key!=='Enter'&&e.code!=='Space')return;
   e.stopImmediatePropagation();
   if(inText&&!e.isComposing&&!e.repeat&&e.key==='Enter'){e.preventDefault();send()}
 };
 ph.addEventListener('input',e=>{if(e.target.matches('.eg input'))drafts[who]=e.target.value});
 ph.addEventListener('compositionstart',e=>{if(e.target.matches('.eg input'))composing=true});
 ph.addEventListener('compositionend',()=>{composing=false;if(defer){defer=false;setTimeout(()=>draw(false),0)}});
 ph.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.hasAttribute('data-eg-list'))return show('list');
   if(b.hasAttribute('data-eg-paper'))return show('paper');
   if(!open()||!b.dataset.el)return;
   e.preventDefault();e.stopPropagation();act(b.dataset.el,b.dataset.ek||'');
 });
 ctx.phonePages.egret={title:'小鹭 · 厦门生活',live:true,html(){
   queueMicrotask(bottom);
   return '<div class="eg">'+layout()+'</div>';
 }};
 ctx.egret={open:w=>show(w&&w!=='lu'?'chat':'lu',w),press,total:many};
 ctx.onFrame.push(dt=>{
   model.tick(dt);
   if(!open())return;
   lastPulse+=dt;if(lastPulse<1)return;lastPulse=0;
   if(!ready&&ctx.contacts){ready=true;draw(false)}
   if(section==='dates')pulse();
 });
}
