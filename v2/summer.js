// 旅行手账的细墨线图标；原按钮及键位仍由各玩法维护。
const drawings={
 fly:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
 walk:'M15 3a2 2 0 1 0 .01 0 M6 12l2-3 5-2-2 7 4 2 1 5 M14 8l2 3 4 1 M11 13l-3 6-4 2',
 drive:'M3 12l3-7h12l3 7v7H3z M3 12h18 M6 15h2m8 0h2M5 19v2m14-2v2 M2 9h2m16 0h2',
 bike:'M6 14a3.5 3.5 0 1 0 .01 0 M18 14a3.5 3.5 0 1 0 .01 0 M6 17.5l4-8 3 8H6 M10 9.5h6l-3 8 M18 17L15 5h-3 M8 7h3',
 view:'M2 12Q12-2 22 12Q12 26 2 12Z M12 8.5a3.5 3.5 0 1 0 .01 0',
 moves:'M12 2a10 10 0 1 0 .01 0 M7 10l2-2 1 2 M14 10l1-2 2 2 M8 14q4 6 8 0',
 gar:'M2 9l10-6 10 6 M4 8v13h16V8 M7 20V11h10v9 M8 14h8m-8 3h8',
 qs:'M8 6H5v16h14V6h-3 M9 3h6v4H9z M8 12l2 2 5-4 M9 18h6',
 ph:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2 M10 5h4 M11 19h2',
 map:'M12 22C6 16 4 12 4 9a8 8 0 1 1 16 0c0 3-2 7-8 13Z M12 6a3 3 0 1 0 .01 0',
 go:'M12 2a10 10 0 1 0 .01 0 M16 7l-2.5 7L7 17l3-7z',
 play:'M12 2l3.2 6.5L22 10l-5 4.8.95 7.2L12 18.5 5.8 22l1-7.2L2 10l6.8-1.5z',
 day:'M12 6.5a5.5 5.5 0 1 0 .01 0 M12 1v2m0 18v2M1 12h2m18 0h2 M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 dusk:'M2 16h20M6 15a6 6 0 1 1 12 0 M12 3v2M4 7l2 2m12 0 2-2 M5 19h13M9 22h5',
 night:'M12 2a10 10 0 1 0 10 12A9 9 0 0 1 12 2z M18 2v7m-3-3.5h6',
 sand:'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5 M2 16l10 5 10-5',
 car:'M7 2a6 6 0 0 0 6 8L22 19l-3 3-9-9a6 6 0 0 1-8-6l4 3 4-4z M14 5h7m-3-3v6',
 pet:'M4.5 12c-3 0-3.4-5.1-1-5.1s3.3 5.1 1 5.1Z M19.5 12c3 0 3.4-5.1 1-5.1s-3.3 5.1-1 5.1Z M8.9 8C6 8 6 2 8.4 2s3.4 6 .5 6Z M15.2 8c-3 0-2-6 .4-6s2.4 6-.4 6Z M5 18q0-3 5-7q2-1 4 0 5 4 5 7 0 4-5 2.5-2-.9-4 0Q5 22 5 18Z',
 look:'M13 3a9 9 0 1 0-1 18q2-1 1-4c-1-3 1-3 4-3 8 0 2-11-4-11Z M7 12h.4 M10 8h.4 M15 8h.4',
 snd:'M2 9h5l5-5v16l-5-5H2z M16 8q4 4 0 8 M19 5q6 7 0 14'
};
function stamp(el){
 const d=el.dataset,k=d.m||d.t||d.summer||el.id||Object.keys(d)[0];
 if(!drawings[k])return;
 const ink=['walk','pet','play','dusk','go','car'].includes(k)?'#cd5241':['fly','gar','map','day','sand','moves'].includes(k)?'#126e80':'#364e78';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="translate(4 4)" fill="none" stroke="'+ink+'" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"><path d="'+drawings[k]+'"/></g></svg>';
 el.style.setProperty('--summer-icon','url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');el.dataset.print=k
}
export function summer(ctx){
 // 旧版 '1' 代表带雾化的夏日画面。恢复原版，仅用户重新选择时启用夏日细节。
 let active=false;
 try{active=localStorage.getItem('xm.summer')==='clear'}catch{}
 const bar=document.querySelector('#bar'),gar=bar.querySelector('[data-gar]');
 const add=(k,n,near)=>{
   const b=document.createElement('button');b.dataset.summer=k;b.type='button';b.textContent=n;near.after(b);return b
 };
 const car=add('car','车坊',gar),pet=add('pet','宠物',car),look=add('look','画风',bar.querySelector('[data-t=sand]'));
 const dark=()=>document.documentElement.classList.toggle('islandMoon',active&&ctx.U.uNight.value>.68);
 ctx.onTod.push(dark);
 const show=()=>{
   dark();
   document.documentElement.classList.toggle('xmSummer',active);
   look.title=active?'夏日画风 · 切回原版':'原版画风 · 切换夏日动画';
   look.innerHTML='画风<kbd>'+(active?'夏日':'原版')+'</kbd>';look.setAttribute('aria-pressed',String(active))
 };
 look.onclick=()=>{active=!active;show();try{localStorage.setItem('xm.summer',active?'clear':'0')}catch{}ctx.toast(active?'夏日动画':'原版画风','偏好已保存在这台设备上')};
 car.title='海风车坊 · 旋转试车与改装';pet.title='岛屿伙伴 · 试戴与购买装饰';
 car.onclick=()=>ctx.carmodUI?.open()??ctx.toast('车坊准备中');
 pet.onclick=()=>api.pets();
 show();bar.querySelectorAll('button').forEach(stamp);
 new MutationObserver(entries=>{for(const entry of entries)for(const b of entry.addedNodes)if(b.nodeName==='BUTTON')stamp(b)}).observe(bar,{childList:true,subtree:true});
 let pending=false;
 const api=ctx.summer={get active(){return active},async pets(id){
   if(pending||ctx.islandStudio||ctx.cutscene||ctx.cityRace?.active)return;
   if(ctx.getMode()==='drive'&&Math.abs(ctx.drive.S.v)>1.2)return ctx.toast('请先停车再打开宠物衣橱');
   if(!ctx.pets)return ctx.toast('宠物正在准备中');
   pending=true;
   try{const {petWardrobe}=await import('./pet_wardrobe.js?v=1012');if(!ctx.islandStudio)await petWardrobe(ctx,id)}
   catch(e){console.error(e);ctx.islandStudio?.exit?.();ctx.toast('宠物衣橱暂时无法打开')}
   finally{pending=false}
 }};
 return api
}
