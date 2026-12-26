// Context restoration invalidates canvases whose CPU copies were freed.
// Restore game data first. A single light-mode retry is allowed, never a refresh loop.
const KEY='xm_gl_reload';
export function guardGL(renderer,{save=()=>{},reload=()=>location.reload(),store=window.sessionStorage,doc=document,now=()=>performance.now()}={}){
 if(/[?&]noglguard\b/.test(location.search))return null;
 let again=false,box,timer=0,state='ok',saved=false,readyAt=0;
 try{again=store.getItem(KEY)==='1'}catch{}
 function safeCopy(){
   try{saved=window.xmArchives?window.xmArchives.flush():save()!==false}catch{saved=false}
 }
 function show(withButtons){
   if(!box){
     box=doc.createElement('div');box.id='glguard';box.setAttribute('role','alertdialog');
     box.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;gap:13px;padding:30px;background:#0d203ee8;color:#fff;font:600 17px/1.7 "Microsoft YaHei",sans-serif;text-align:center';
     for (const t of ['pointerdown','mousedown','click','wheel','touchstart'])box.addEventListener(t,e=>e.stopPropagation());
     doc.body.appendChild(box)
   }
   const head=doc.createElement('div'),note=doc.createElement('div');
   head.textContent=withButtons?'显卡连接中断，请重新进入':'正在切换到省显存模式';
   note.style.cssText='font-size:14px;font-weight:400;color:#d6ebff;max-width:440px';
   note.textContent=(saved?'已保留本地进度。':'未能确认保存，请先检查浏览器存储。')+(withButtons?'建议关掉其他游戏标签页，再点击下方按钮。':'本次只会自动重开一次。');
   box.replaceChildren(head,note);
   if(withButtons){
    const b=doc.createElement('button');b.textContent='以省显存模式重新进入';b.style.cssText='padding:11px 22px;border:0;border-radius:26px;background:#ffad58;color:#472707;font:700 16px sans-serif;margin:4px auto;cursor:pointer';
    b.onclick=()=>{safeCopy();reload()};box.appendChild(b)
   }
 }
 function hand(){clearTimeout(timer);state='hand';show(true)}
 function retry(){if(state!=='lost')return;clearTimeout(timer);state='reload';setTimeout(reload,500)}
 function lost(e){
  e?.preventDefault();
  if(state!=='ok')return;
  state='lost';safeCopy();doc.exitPointerLock?.();
  let canRetry=true;
  try{store.setItem(KEY,'1');store.setItem('xm.lightOnce','1')}catch{canRetry=false}
  if(again||!canRetry||!saved)return hand();
  show(false);timer=setTimeout(retry,5000)
 }
 const el=renderer.domElement;
 el.addEventListener('webglcontextlost',lost);el.addEventListener('webglcontextrestored',retry);
 const api={
   ready(){readyAt=now()},
   get state(){return state},get again(){return again},
   lose(){api.ext=api.ext||renderer.getContext().getExtension('WEBGL_lose_context');api.ext?.loseContext()},
   restore(){api.ext?.restoreContext()}
 };
 return api
}
