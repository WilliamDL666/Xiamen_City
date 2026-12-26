// Local game saves: the active state stays in the game's original storage keys.
// Named checkpoints are isolated from play, scoped to the selected life mode.
(()=>{
'use strict';
const query=new URLSearchParams(location.search),mode=window.island300?'300':window.islandLifeSlot?'1':'0';
const modes={'0':'自由模式','1':'生活模式','300':'300 元挑战'};
const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
const parse=(s,f=null)=>{try{return JSON.parse(s)??f}catch{return f}};
let usable=false,autoRecovery=false;
try{
 const probe='xm.writeTest'+Math.random();localStorage.setItem(probe,'1');usable=localStorage.getItem(probe)==='1';localStorage.removeItem(probe);
 autoRecovery=sessionStorage.getItem('xm.lightOnce')==='1';
}catch{}
const safe=autoRecovery||(query.has('light')?query.get('light')!=='0':get('xm.light')!==null?get('xm.light')==='1':(navigator.deviceMemory&&navigator.deviceMemory<6)||navigator.hardwareConcurrency<=4);
window.xmBudget={safe:!!safe,ratio:()=>Math.min(safe?.91:Math.min(1.16,devicePixelRatio||1),Math.sqrt((safe?1100000:2200000)/Math.max(1,innerWidth*innerHeight)))};
const position=p=>!!p&&[p.x,p.z,p.yaw??0].every(Number.isFinite)&&Math.abs(p.x)<17500&&Math.abs(p.z)<17500&&Math.abs(p.yaw??0)<10000;
const point=parse(get('xm.safeWalk'));
const resume=position(point)&&!query.has('noresume')&&!query.has('nohome')&&!query.has('bay');
try{
 if(resume && !sessionStorage.getItem('xm.glpos')){
  sessionStorage.removeItem('xm.resume');
  sessionStorage.setItem('xm.glpos', JSON.stringify(point))
 }
}catch{}
let ctx,open=false,applying=false,busy=false,focused,locked=false,dbOpening;
const now=()=>Date.now(),label=t=>new Date(t).toLocaleString('zh-CN',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const ownedKey=k=>/^(?:xm\.[A-Za-z0-9_.:\u3400-\u9fff-]{1,90}|xm_(?:metro|rail|fare|coins|money|clock)\w*|xmu_quiz_best|wave\.personal)$/.test(k)&&!/(token|password|auth[._]|secret|api.?key|prototype|constructor|__proto__)/i.test(k)&&!['xm.light','xm.render','xm.livingSlot','xm.bay300.done','xm.glpos','xm.resume','xm.titled'].includes(k);
function values(){
 const v=Object.create(null);
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(ownedKey(k))v[k]=localStorage.getItem(k)}
 return v
}
function savedPoint(){
 if(!ctx?.__P||ctx.getMode?.()!=='walk'||ctx.cutscene||document.querySelector('#load,#xcc,#xtitle'))return;
 const p=ctx.__P;
 if(!position(p)||p.air||!Number.isFinite(p.y)||ctx.indoor?.state?.()?.on||ctx.seaSwim?.active||ctx.metroRide?.R?.aboard||ctx._cable?.ride||ctx._ferry?.ride||ctx.cityBus?.riding)return;
 const g=ctx.ground(p.x,p.z);
 if(!Number.isFinite(g)||g<.46||Math.abs(p.y-g)>1.3||ctx.blocked?.(p.x,p.z,g))return;
 const q=ctx.teleportFix?.safePoint?.();
 if(q?.home)return;
 return {x:+p.x.toFixed(2),z:+p.z.toFixed(2),yaw:+(p.yaw||0).toFixed(4)}
}
function flush(){
 if(!usable||applying)return false;
 if(!ctx||document.getElementById('load'))return true;
 try{
  ctx.game?.save?.();ctx.game?.advance?.(0);
  const real=window.__v2?.ride?.G?.money;
  if(Number.isFinite(real))localStorage.setItem('xm.money',JSON.stringify(real));
  const h=ctx.homes?.state?.();
  if(h&&h.owned?.length)localStorage.setItem('xm.homes',JSON.stringify(h));
  let p;
  try{p=savedPoint()}catch{}
  if(p)localStorage.setItem('xm.safeWalk',JSON.stringify(p));
  localStorage.setItem('xm.lastSave',String(now()));
  return true;
 }catch{return false}
}
function snapshot(){
 if(!flush())throw Error('浏览器空间不足或未允许存储。请先导出已有进度。');
 const data=values();
 if(!data['xm.avatar']&&!data['xm.profile']&&!data['xm.money'])throw Error('先创建一位角色，再保存进度。');
 return {game:'xm-island',version:1,mode,saved:now(),data}
}
function desc(record){
 const d=record.data,p=parse(d['xm.profile'],{}),h=parse(d['xm.homes'],{});
 return (p.name||'鹭岛居民')+' · '+(d['xm.money']!=null?'¥'+(Number(d['xm.money'])||0).toLocaleString('zh-CN')+' · ':'')+(h.owned?.length||0)+' 套房'
}
function validate(s){
 const invalid=()=>{throw Error('存档内容不完整或格式不符，原进度没有改动。')};
 if(!s||s.game!=='xm-island'||s.version!==1||!s.data||typeof s.data!=='object'||Array.isArray(s.data)||!Number.isFinite(s.saved))invalid();
 if(s.mode!==mode)throw Error('此存档属于'+(modes[s.mode]||'其他模式')+'，请在对应模式下导入。');
 const d=s.data,keys=Object.keys(d);
 if(keys.length>800||(!d['xm.avatar']&&!d['xm.money']&&!d['xm.profile']))invalid();
 for(const k of keys){
  const v=d[k];if(!ownedKey(k)||typeof v!=='string'||v.length>3000000||/(?:__proto__|"(?:constructor|prototype)"\s*:|<\s*[/!a-z]|\bjavascript\s*:|\bon\w{2,15}\s*=|\\u00(?:3c|3e))/i.test(v))invalid();
  if(v.startsWith('{')||v.startsWith('[')){
    const parsed=parse(v); if(!parsed||typeof parsed!=='object')invalid();
    const stack=[[parsed,0]];
    while(stack.length){
      const [ob,n]=stack.pop();if(n>40)invalid();
      for(const [key,val] of Object.entries(ob)){
        if(/^(?:__proto__|constructor|prototype)$/.test(key)||/[<>\u0000-\u001F]/.test(key))invalid();
        if(typeof val==='string'&&(/(?:<\s*[/!a-z]|javascript\s*:|["']\s*(?:on\w+|src|href|style)\s*=)/i.test(val)))invalid();
        if(val&&typeof val==='object')stack.push([val,n+1])
      }
    }
  }
 }
 for(const k of ['xm.money','xm.clock','xm.stamina'])if(d[k]!=null&&(!Number.isFinite(parse(d[k]))||Math.abs(+d[k])>1e14))invalid();
 for(const k of ['xm.avatar','xm.profile','xm.homes','xm.tut','xm.bag','xm.story','xm.stamps','xm.walkCam']){
  if(d[k]==null)continue;const v=parse(d[k]);if(!v||typeof v!=='object'||Array.isArray(v))invalid()
 }
 if(d['xm.profile']){const n=parse(d['xm.profile']).name;if(n!=null&&(typeof n!=='string'||n.length>64||/[<>"\u0000-\u001f]/.test(n)))invalid()}
 if(d['xm.homes']){
  const h=parse(d['xm.homes']);
  if(!Array.isArray(h.owned)||h.owned.some(id=>typeof id!=='string'||!/^[\w.-]{1,65}$/.test(id))||h.cur!=null&&!h.owned.includes(h.cur))invalid()
 }
 if(d['xm.safeWalk']&&!position(parse(d['xm.safeWalk'])))invalid();
 return s
}
function database(){
 if(dbOpening)return dbOpening;
 dbOpening=new Promise((ok,bad)=>{
  const q=indexedDB.open('xm-archive-1',1);
  q.onupgradeneeded=()=>q.result.createObjectStore('saves');
  q.onblocked=q.onerror=()=>bad(Error('本地存档库无法打开，请使用文件导出。'));
  q.onsuccess=()=>ok(q.result)
 }).catch(e=>{dbOpening=null;throw e});
 return dbOpening
}
async function slot(n,record){
 const db=await database(),key=mode+'-'+n;
 return new Promise((ok,bad)=>{
  const tx=db.transaction('saves',record?'readwrite':'readonly'),st=tx.objectStore('saves'),q=record?st.put(record,key):st.get(key);
  tx.oncomplete=()=>ok(q.result);
  tx.onerror=tx.onabort=()=>bad(Error('浏览器存档空间不足。请先导出文件。'))
 })
}
function replace(d){
 for(const k of Object.keys(values()))if(!(k in d))localStorage.removeItem(k);
 for(const [k,v] of Object.entries(d))localStorage.setItem(k,v);
 for(const k of Object.keys(d))if(localStorage.getItem(k)!==d[k])throw Error('未写入')
}
async function apply(s){
 validate(s);
 if(!usable)throw Error('请先允许浏览器存储数据。');
 if(ctx&&!flush())throw Error('未能备份当前进度，读档已取消。');
 applying=true;
 try{
  const d=values();
  if(d['xm.avatar']||d['xm.money']||d['xm.profile'])await slot('backup',{game:'xm-island',version:1,saved:now(),mode,data:d});
  try{replace(s.data)}catch(e){replace(d);throw Error('写入失败，已恢复原有进度。')}
  try{for(const k of ['xm.glpos','xm.resume','xm_gl_reload'])sessionStorage.removeItem(k);sessionStorage.setItem('xm.titled','1')}catch{}
  location.reload()
 }catch(e){applying=false;throw e}
}
function download(s){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));
 a.href=url;a.download='厦门Online_'+modes[mode]+'_'+new Date().toISOString().replace(/\D/g,'').slice(0,14)+'.json';
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function startPoint(){
 if(resume)return point;
 return !get('xm.money')||parse(get('xm.tut'))?.done===false?{x:-2241,z:-1629}:null
}
const entry=document.createElement('button'),layer=document.createElement('dialog'),file=document.createElement('input');
entry.id='xmSaveEntry';entry.type='button';entry.title='本地存档 · F8';
entry.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5q0-2 2-2Z"/><path d="M8 3v6h8V4M7 21v-8h10v8"/></svg>本地存档';
file.type='file';file.accept='application/json,.json';file.hidden=true;
layer.id='xmSaveBook';layer.setAttribute('aria-label','本地存档');
layer.innerHTML='<header><div><small>厦门 ONLINE　/　'+modes[mode]+'</small><h2>本地存档</h2></div><button class="xs" aria-label="关闭存档" data-cmd="close">×</button></header><div class="xs-inner"><div class="xs-status"><i></i><div><b></b><small></small></div></div><div class="xs-rows"></div><div class="xs-tools"><button data-cmd="export">导出存档文件</button><button data-cmd="import">导入存档文件</button></div><label><input class="xs-low" type="checkbox"> 省显存模式 <small>重开游戏生效</small></label><div class="xs-notice" role="status" aria-live="polite"></div><small class="xs-foot">进度保存在这个浏览器。换网址、换设备或清理数据前，请导出文件。相册与明信片原图仅保存在本机。</small></div>';
const css=document.createElement('style');
css.textContent=[
'#xmSaveEntry,#xmSaveBook,#xmSaveBook *{box-sizing:border-box;font-family:"Microsoft YaHei",system-ui,sans-serif}',
'#xmSaveEntry{cursor:pointer;position:fixed;bottom:max(20px,3.6vh);left:18px;z-index:202;border:2px solid #f6d9ad;background:#fff8eefa;box-shadow:0 4px 14px #12395733;color:#794732;font-size:14px;font-weight:800;padding:9px 14px;display:flex;align-items:center;gap:7px;border-radius:28px}',
'#xmSaveEntry svg{color:#e46a30}#xmSaveEntry[hidden],body:has(#xcc,.xidc-bar,#gphone.open,#glguard) #xmSaveEntry{display:none!important}',
'body:not(:has(#xtitle)) #xmSaveEntry{bottom:11px;left:14px;font-size:12px;padding:7px 11px;z-index:9}',
'#xmSaveBook{margin:auto;width:min(474px,94vw);max-height:93dvh;overflow:auto;padding:0;inset:0;position:fixed;border:1px solid #fff6df;border-radius:26px;background:#fffbf3;color:#23344a;box-shadow:0 28px 90px #05324944;font-size:14px;text-align:left;color-scheme:light}',
'#xmSaveBook::backdrop{background:rgba(10,30,52,.57);backdrop-filter:blur(4px)}',
'#xmSaveBook header{display:flex;align-items:center;justify-content:space-between;padding:18px 23px 14px;background:linear-gradient(115deg,#d6f6f4,#f8fff6);border-bottom:1px solid #ddebe0}',
'#xmSaveBook h2{margin:3px 0 0;font-size:24px;letter-spacing:1px;color:#17465b}#xmSaveBook small{font-size:12px;color:#687782;line-height:1.6;font-weight:500}#xmSaveBook header small{color:#10796e;font-size:11px;letter-spacing:1px;font-weight:800}',
'#xmSaveBook button{border:1px solid #eccfae;background:#fff8ec;color:#805032;font-weight:700;font-size:13px;cursor:pointer;padding:8px 12px;border-radius:13px;white-space:nowrap;box-shadow:0 2px 0 #e4c9a755}',
'#xmSaveBook button:disabled{opacity:.44;cursor:default}#xmSaveBook button:hover:not(:disabled),#xmSaveEntry:hover{filter:brightness(.97);transform:translateY(-1px)}#xmSaveBook button:focus-visible,#xmSaveEntry:focus-visible{outline:3px solid #3f98c4}',
'#xmSaveBook button.xs{font-size:25px;border-radius:50%;width:34px;height:34px;line-height:28px;padding:0;border:0;background:white;color:#356379}',
'#xmSaveBook .xs-inner{padding:17px 22px 20px}#xmSaveBook .xs-status,#xmSaveBook .xs-row,#xmSaveBook .xs-tools{display:flex;align-items:center;gap:8px}',
'#xmSaveBook .xs-status{padding:0 7px 13px}#xmSaveBook i{width:10px;height:10px;border-radius:50%;background:#25b88d;box-shadow:0 0 0 3px #cdf0e1;margin-right:4px}#xmSaveBook .xs-status b,#xmSaveBook .xs-row b{display:block;font-size:14px;margin-bottom:3px}',
'#xmSaveBook .xs-row{border:1px solid #efdfc7;border-radius:18px;background:white;padding:13px 12px;min-height:72px;margin:0 0 8px}#xmSaveBook .xs-row div{min-width:0;flex:1}#xmSaveBook .xs-tools{margin:14px 0}#xmSaveBook .xs-tools button{flex:1;padding:11px 7px;font-size:14px}',
'#xmSaveBook [data-cmd=export],#xmSaveBook button.primary{background:linear-gradient(150deg,#fa8e4b,#e86533);color:white;border:1px solid #f2833e;box-shadow:0 2px 0 #cf5527}#xmSaveBook label{display:flex;align-items:center;gap:6px;cursor:pointer;font-size:13px;font-weight:bold}#xmSaveBook input{accent-color:#188f84;width:17px;height:17px}',
'#xmSaveBook .xs-notice{font-size:13px;margin:9px 0;line-height:1.65;color:#08695e}#xmSaveBook .xs-notice button{margin:6px 8px 0 0}#xmSaveBook .xs-foot{display:block;border-top:1px dashed #e9d3ba;padding-top:9px}',
'@media(max-height:680px){#xmSaveBook .xs-row{padding:8px;min-height:54px}#xmSaveBook .xs-inner{padding:13px 18px}#xmSaveBook header{padding:11px 18px}}'
].join('\n');
document.head.appendChild(css);document.body.append(entry,layer);layer.appendChild(file);
const el=sel=>layer.querySelector(sel),note=el('.xs-notice'),rows=el('.xs-rows');
const say=(s,err=false)=>{note.style.color=err?'#ad3929':'#08695e';note.textContent=s};
const ask=(s,fn)=>{say(s);const b=document.createElement('button'),n=document.createElement('button');b.className='primary';b.textContent='确认';n.textContent='取消';note.append(document.createElement('br'),b,n);b.onclick=()=>run(fn);n.onclick=()=>say('已取消');n.focus()};
async function run(cb){
 if(busy)return;
 busy=true;
 try{await cb()}catch(e){say(e instanceof SyntaxError?'文件无法解析，原有进度没有改动。':e.message||'存档操作未完成',true)}
 finally{busy=false}
}
async function render(){
 const current=usable?values():{},have=current['xm.money']!=null||current['xm.avatar']!=null;
 el('.xs-status b').textContent=!usable?'未允许本地存储':have?desc({data:current}):'还没有角色';
 const t=Number(current['xm.lastSave']);
 el('.xs-status small').textContent=t?'最近自动保存　'+label(t):'进城后自动保存，也可以手动存到下方';
 el('[data-cmd=export]').disabled=!have;
 el('.xs-low').checked=!!window.xmBudget.safe;rows.replaceChildren();
 const data=await Promise.all([1,2,3,'backup'].map(n=>slot(n)));
 for(let i=0;i<4;i++){
  const s=data[i],n=i===3?'backup':i+1;
  if(!s&&i===3)continue;
  const line=document.createElement('div');line.className='xs-row';line.dataset.slot=n;
  line.innerHTML='<div><b></b><small></small></div><button class="write">保存</button><button class="read">读取</button>';
  const title=i===3?'上次读档前':('存档 0'+n);
  line.querySelector('b').textContent=title+(s?'　'+label(s.saved):'');
  line.querySelector('small').textContent=s?desc(s):'空位';
  const w=line.querySelector('.write'),r=line.querySelector('.read');
  if(i===3)w.remove();
  w.disabled=!have; r.disabled=!s;
  const write=async()=>{const value=snapshot();await slot(n,value);await render();say('已保存到「'+title+'」')};
  w.onclick=()=>s?ask('将用当前进度覆盖「'+title+'」，确定保存吗？',write):run(write);
  r.onclick=()=>ask('读取「'+title+'」并重新进入游戏？现有进度会先备份。',()=>apply(s));
  rows.appendChild(line)
 }
}
function close(){
 if(busy)return;
 open=false;layer.close();window.xmUI?.release?.('island-save');
 if(focused?.isConnected)focused.focus({preventScroll:true})
}
function show(){
 if(open||applying||entry.hidden)return;
 if(document.pointerLockElement)document.exitPointerLock();
 focused=document.activeElement;
 flush();open=true;window.xmUI?.hold?.('island-save');
 window.dispatchEvent(new Event('blur'));layer.showModal();say('');run(render)
}
entry.onclick=show;
layer.addEventListener('cancel',e=>{e.preventDefault();close()});
layer.addEventListener('click',e=>{
 const c=e.target.dataset.cmd;
 if(c==='close')close();
 if(c==='export')run(()=>{download(snapshot());say('存档文件已导出，请妥善保管。')});
 if(c==='import'){file.value='';file.click()}
});
file.onchange=()=>run(async()=>{
 const f=file.files[0];if(!f)return;
 if(!f.size||f.size>9*1024*1024)throw Error('文件大小不符合存档格式。');
 const s=validate(JSON.parse((await f.text()).replace(/^\uFEFF/,'')));
 ask('导入 '+desc(s)+'，并重新进入游戏？导入前会备份当前进度。',()=>apply(s))
});
el('.xs-low').onchange=e=>{
 try{localStorage.setItem('xm.light',e.target.checked?'1':'0');sessionStorage.removeItem('xm.lightOnce');say('画质偏好已记录，下次打开生效。')}
 catch{say('浏览器拒绝保存画质设置。',true)}
};
for(const name of ['keydown','keyup','keypress']){
 addEventListener(name,e=>{
  if(e.code==='F8'&&!entry.hidden){e.preventDefault();e.stopImmediatePropagation();if(e.type==='keydown'&&!e.repeat)open?close():show();return}
  if(open){e.stopImmediatePropagation();if(e.type==='keydown'&&e.code==='Escape'){e.preventDefault();close()}}
 },true)
}
for(const name of ['mousedown','pointerdown','mouseup','wheel','pointerup','click'])layer.addEventListener(name,e=>e.stopPropagation());
entry.onpointerdown=e=>e.stopPropagation();
function layout(){
 const hidden=!!document.getElementById('xmSplash')||(!document.getElementById('xtitle')&&(!ctx||!!document.getElementById('load')||!!document.querySelector('#xcc,.xidc-bar')));
 entry.hidden=hidden;
}
const observer=new MutationObserver(layout);observer.observe(document.body,{childList:true});layout();
function ready(c){
 ctx=c;layout();setTimeout(()=>{layout();if(autoRecovery&&ctx.toast)ctx.toast('已启用省显存模式','本地存档里可以调整画质');flush()},1800)
}
addEventListener('pagehide',flush);
addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
setInterval(()=>{if(!open&&ctx&&!document.hidden)flush()},12000);
window.xmArchives={usable,flush,ready,show,startingPoint:startPoint,resume,get paused(){return open||applying}};
})();
