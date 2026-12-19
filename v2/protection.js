// 两个设置入口及医院共享一份状态。禁止存储的浏览器也可在当前页面切换。
let enabled=true;
try{enabled=localStorage.getItem('xm.invincible')!=='false';}catch{}
export const invincible=()=>enabled;
export function setInvincible(on){
  enabled=!!on;
  try{localStorage.setItem('xm.invincible',String(enabled));}catch{}
  dispatchEvent(new CustomEvent('xm-protection',{detail:enabled}));
}
