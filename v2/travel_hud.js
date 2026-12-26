import {appIcon} from './ui_icons.js?v=1012';
// 复用车辆的下车、镜头、地图和声音操作，不模拟键盘事件。
export const compact = !new URLSearchParams(location.search).has('oldtravel');
export function travelHud(ctx, mini) {
  if (!compact) return;
  const css = document.createElement('style');
  css.textContent = `
 #bar .driveAction,body.xdrive #bar button:not(.driveAction):not(#snd),body.xdrive #bar .sep{display:none!important}
 body.xdrive #bar .driveAction{display:flex!important}
 body.xdrive #bar .grp:not(:has(.driveAction,#snd)){display:none}
 body.xdrive #bar{width:max-content;max-width:calc(100vw - 24px);transform:translateX(-50%);gap:0;overflow:visible}
 body.xdrive #bar .grp{gap:3px;padding:0}
 body.xdrive #bar button{min-width:62px;min-height:46px}
 body.xdrive #bar [data-car=out]{background:var(--ui-orange);color:white}
 body.xdrive #toast,body:has(#shipFloors:not([hidden])) #toast{top:auto!important;bottom:138px;max-width:min(430px,46vw);padding:8px 14px;border-radius:16px;background:#242b37dc;color:white}
 body.xdrive #toast .a,body:has(#shipFloors:not([hidden])) #toast .a{font-size:17px;line-height:1.3}
 body.xdrive #toast .b,body:has(#shipFloors:not([hidden])) #toast .b{letter-spacing:0;line-height:1.4}
 body.thirdWalk:not(:has(#xent[style*="block"],.xhint[style*="block"],.xhud[style*="block"])) #cross{visibility:hidden}
 @media(max-height:790px){
   #hudR #qtrack{padding:7px 10px!important;gap:3px!important}
   #hudR #qtrack .pg,#hudR #qtrack .ds{display:none!important}
   #hudR #qtrack .tt{font-size:14px!important}
   #hudR #qtrack .lb{font-size:12px!important;padding-bottom:1px!important}
   #hudR #qtrack .lb::before{width:19px;height:19px}
   #hudR #qtrack .nx{padding:3px 6px}
   body.xdrive #speed{transform:scale(.61);bottom:8px!important}
 }
 @media(max-width:1140px){
   body:not(.xdrive) #bar{max-width:96vw;overflow-x:auto;box-sizing:border-box;padding:5px}
   body:not(.xdrive) #bar .sep{margin:5px 0}
   body:not(.xdrive) #bar button{min-width:47px;padding:3px;font-size:11px;white-space:nowrap}
   body:not(.xdrive) #bar button :is(img,svg){width:29px;height:29px}
 }
 @media(max-width:700px){
   body.xdrive #bar{left:12px;bottom:10px;transform:none;padding:5px}
   body.xdrive #bar button{padding:3px;min-width:45px;font-size:12px}
   body.xdrive #bar button img{width:26px;height:26px}
   body.xdrive #bar kbd{display:none}
   body.xdrive #speed{right:6px!important;bottom:7px!important;transform:scale(.54)}
   body.xdrive #toast{bottom:112px;max-width:80vw}
 }
 `;
  document.head.appendChild(css);
  const group = document.querySelector('#bar .grp');
  for (const [key, label, icon, k, act] of [
    ['out', '下车', 'walk', 'F', () => ctx.garage.exit()],
    ['view', '视角', 'firstPerson', 'V', () => ctx.drive.cycleCam()],
    ['nav', '导航', 'direction', 'M', () => mini.open()],
  ]) {
    const b = document.createElement('button');
    b.className = 'driveAction';
    b.dataset.car = key;
    b.innerHTML = appIcon(icon) + label + '<kbd>' + k + '</kbd>';
    b.onclick = act;
    group.appendChild(b);
  }
  let last;
  ctx.onFrame.push(() => {
    const third = ctx.getMode() === 'walk' && !!ctx.avatar?.third();
    if (third !== last) {
      document.body.classList.toggle('thirdWalk', third);
      last = third;
    }
  });
}
