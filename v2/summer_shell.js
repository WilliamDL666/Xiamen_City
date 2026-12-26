// 两个独立入口共用展台交互。页面状态只活到关闭，实际结算由各自的存档模块负责。
export function escapeHTML(value){
 return String(value??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
}
const strokes={
 close:'M6 6l12 12M6 18 18 6',prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 bag:'M5 8h14l2 13H3z M9 9V6a3 3 0 0 1 6 0v3',
 spin:'M4 9a10 5 0 1 1 1 7M2 5l2 4 5-2 M10 21l-4-5 5-1',
 add:'M5 12h14M12 5v14',less:'M5 12h14',
 adjust:'M3 7h8m4 0h6M3 17h3m4 0h11M11 5h4v4h-4zM6 15h4v4H6z',
 sun:'M12 7a5 5 0 1 0 .1 0M2 12h2m16 0h2M12 2v2m0 16v2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 flag:'M5 22V3l6 1 5-1 5 2v10l-5-2-5 1-6-1',
 paw:'M3 8q-3 2 1 5 4-1-1-5 M21 8q3 2-1 5-4-1 1-5 M9 8q-4-1-1-6 4 1 1 6 M15 8q4-1 1-6-4 1-1 6 M5 18q0-4 7-8 7 4 7 8 0 4-5 2l-2-.5-2 .5Q5 22 5 18Z',
 car:'M3 12l3-7h12l3 7v7H3z M3 12h18 M6 15h2m8 0h2M5 19v2m14-2v2M2 9h2m16 0h2',
 undo:'M7 3l-5 5 5 5 M3 8h11a6 6 0 0 1 0 12H8',
};
export const glyph=n=>'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="'+strokes[n]+'"/></svg>';
export function studioShell(ctx,pet,options){
 if(ctx.islandStudio)throw Error('展台已打开');
 const anchor=document.activeElement,el=document.createElement('div'),ui=el.attachShadow({mode:'open'});
 el.id=pet?'petWardrobe':'carWorkshop';
 el.style.cssText='position:fixed;inset:0;z-index:2147483500;background:#f9f5e6;visibility:hidden;';
 document.body.append(el);
 const $=s=>ui.querySelector(s);
 let exit=()=>{},stage,closed=false;
 const name=pet?'岛屿伙伴':'海风车坊';
 const link=document.createElement('link');
 link.rel='stylesheet';link.href=new URL('./summer_shell.css?v=1012',import.meta.url).href;
 link.onload=()=>{el.style.visibility='visible';$('.leave').focus({preventScroll:true});stage?.draw()};
 link.onerror=()=>{exit();ctx.toast('画室暂时未准备好，请刷新后再试')};
 const tap=(n,i,word,title=word)=>'<button type="button" class="chip" data-do="'+n+'" title="'+title+'" aria-label="'+title+'">'+glyph(i)+(word||'')+'</button>';
 ui.innerHTML=`<div class="deck ${pet?'pets':'cars'}" role="dialog" aria-modal="true" aria-label="${name}">
 <main><div class="scene"></div>
 <header><div class="brand"><i>${glyph(pet?'paw':'car')}</i><b>${name}</b><small>${pet?'鼓浪屿':'环岛路'}</small></div>
 <div class="chooser">${tap('back','prev','',pet?'上一只':'上一辆')}<select aria-label="${pet?'选择伙伴':'预览车型'}">${options}</select>${tap('next','next','',pet?'下一只':'下一辆')}</div>
 <button class="leave" data-act="close" aria-label="关闭">${glyph('close')}<small>Esc</small></button></header>
 <div class="badge"></div>
 <div class="adjust">${tap('in','add','','放大')}${tap('out','less','','缩小')}${tap('quality','sun','','切换精细画质')}</div>
 <footer><div class="strip"><div class="tools"></div><div class="guide">${tap('spin','spin','环绕','自动旋转')}<span>拖动旋转 · 滚轮缩放</span></div></div>
 <div class="summary"></div></footer>
 </main>
 <aside><div class="line titlebar"><h1>${glyph('bag')}${pet?'宠物衣橱':'配件商店'}</h1><b class="wallet"></b></div>
 <div class="toprow"></div><nav aria-label="分类"></nav><section aria-label="装饰列表"></section>
 <div class="bill"><div class="line actions"></div><div class="line total"><span class="count"></span><strong class="price"></strong></div>
 <button class="primary" data-act="apply"></button><p class="message" role="status"></p></div></aside></div>`;
 ui.prepend(link);
 document.exitPointerLock?.();ctx.clearLifeKeys?.();
 const cycle=d=>{const s=$('select');if(s.disabled||s.length<2)return;s.selectedIndex=(s.selectedIndex+d+s.length)%s.length;s.dispatchEvent(new Event('change'))};
 let rich=true;try{rich=localStorage.getItem('xm.studioRich')!=='0'}catch{}
 const quality=()=>{stage?.quality(rich);const q=$('[data-do=quality]');q.setAttribute('aria-pressed',rich);q.title=rich?'精细画质已开':'标准画质'};
 const toggle=()=>{$('[data-do=spin]').setAttribute('aria-pressed',stage.spin())};
 ui.addEventListener('click',e=>{
   const k=e.target.closest('button')?.dataset.do;
   if(k==='back'||k==='next')cycle(k==='next'?1:-1);
   if(k==='spin')toggle();
   if(k==='quality'){rich=!rich;quality();try{localStorage.setItem('xm.studioRich',rich?'1':'0')}catch{}}
   if(k==='in'||k==='out')stage.zoom(k==='in'?-.12:.12)
 });
 const modal=ctx.islandStudio={exit:()=>exit(),key(e){
   const target=ui.activeElement;
   if(e.key==='Escape'){e.preventDefault();exit();return}
   if(e.key==='Tab'){
     const all=[...ui.querySelectorAll('button:not(:disabled),select:not(:disabled),canvas')].filter(o=>o.offsetWidth);
     const j=all.indexOf(target),next=all[(j+(e.shiftKey?-1:1)+all.length)%all.length];
     e.preventDefault();next?.focus();return
   }
   if(target?.tagName==='SELECT')return;
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stage.turn(e.key==='ArrowLeft'?-.16:.16)}
   if(e.key==='+'||e.key==='=')stage.zoom(-.1);
   if(e.key==='-')stage.zoom(.1)
 }};
 const stopSpin=()=>{$('[data-do=spin]').setAttribute('aria-pressed','false')};
 function cleanup(){
   if(closed)return;closed=true;ctx.clearLifeKeys?.();el.remove();
   if(ctx.islandStudio===modal)ctx.islandStudio=null;
   anchor?.focus?.({preventScroll:true});
 }
 exit=cleanup;
 function bind(s,end){stage=s;exit=end;stage.stopSpin=stopSpin;quality()}
 function wallet(){ $('.wallet').textContent='余额　¥ '+(ctx.wallet.infinite?'∞':Number(ctx.wallet.money).toLocaleString('zh-CN')) }
 function focusKeep(fn){
   const focused=ui.activeElement,bt=focused?.dataset,key=bt&&['it','cat','view','del','act'].find(n=>bt[n]!=null);
   fn();
   if(key&&!focused.isConnected)ui.querySelector('[data-'+key+'="'+CSS.escape(bt[key])+'"]')?.focus({preventScroll:true})
 }
 return {ui,$,el,cleanup,bind,wallet,focusKeep};
}
