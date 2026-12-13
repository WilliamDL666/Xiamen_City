// 城市录音和演出共用母线。保留电平分析支路，调节音乐时不改变水柱节奏。
const defaults={music:.83,env:.86,ride:.82,person:.86,ui:.72};
const labels={music:'音乐与演出',env:'环境与雨声',ride:'车辆与交通',person:'人物与脚步',ui:'交互提示'};
export const levels={...defaults};
try{
  const saved=JSON.parse(localStorage.getItem('xm.mix')||'{}');
  for(const key of Object.keys(defaults))if(Number.isFinite(saved[key]))levels[key]=Math.min(1,Math.max(0,saved[key]));
}catch{}
export const groupFor=name=>['rail','rotor','motor','express','bus'].includes(name)?'ride':
  ['step1','step2','tile'].includes(name)?'person':['click','bell'].includes(name)?'ui':'env';
// 本地音轨 EBU R128 综合响度，目标 -26 LUFS。保留动态，不放大底噪。
const measured={lujiang:-22.8,huandao:-9.2,nanputuo:-13.2,gulangyu:-13.6,shacha:-20.2,rider:-17.7};
export const trim=id=>measured[id]===undefined?1:10**((-26-measured[id])/20);
export function audioDesk(ac,master,analyser){
  const compressor=ac.createDynamicsCompressor();
  for(const [k,v] of Object.entries({threshold:-9,knee:5,ratio:14,attack:.003,release:.24}))compressor[k].value=v;
  master.connect(compressor).connect(analyser).connect(ac.destination);
  const buses={};
  for(const k in levels){const node=buses[k]=ac.createGain();node.gain.value=levels[k];node.connect(master)}
  addEventListener('xm-audiochange',()=>{for(const k in buses)buses[k].gain.setTargetAtTime(levels[k],ac.currentTime,.04)});
  return buses;
}
// 旧小游戏独立关闭 AudioContext，避免把它们的生命周期绑到常驻声场。
const outputs=new WeakMap();
export function audioOut(ac,k='ui'){
  if(outputs.has(ac))return outputs.get(ac);
  const output=ac.createGain();output.connect(ac.destination);outputs.set(ac,output);
  const refresh=()=>{output.gain.value=document.hidden||document.documentElement.dataset.citySound==='off'?0:levels[k]};
  addEventListener('xm-audiochange',refresh);document.addEventListener('visibilitychange',refresh);
  ac.addEventListener('statechange',()=>{
    if(ac.state==='closed'){removeEventListener('xm-audiochange',refresh);document.removeEventListener('visibilitychange',refresh)}
  });
  refresh();return output;
}
export function soundPanel(button){
  const desk=document.createElement('dialog');
  desk.id='xm-mix';
  desk.style.cssText='position:fixed;inset:0;margin:auto;padding:22px 24px 17px;width:min(326px,86vw);border:1px solid #f7ca91;border-radius:22px;background:#fff9ee;color:#422c23;font:15px "Microsoft YaHei",sans-serif;box-shadow:0 15px 66px #38170049';
  desk.innerHTML='<form method="dialog"><button aria-label="关闭" style="float:right;border:none;background:none;font:22px sans-serif;color:#9b5934;cursor:pointer">×</button><strong style="font-size:19px">声音设置</strong></form>';
  const sliders={};
  const save=()=>{try{localStorage.setItem('xm.mix',JSON.stringify(levels))}catch{} dispatchEvent(new Event('xm-audiochange'))};
  for(const k in levels){
    const label=document.createElement('label');label.style.cssText='display:grid;grid-template-columns:90px 1fr 40px;align-items:center;margin:20px 0;gap:7px;font-size:14px';
    label.innerHTML=labels[k]+'<input type="range" min="0" max="100" style="width:100%;accent-color:#f47830"><output style="text-align:right"></output>';
    const input=label.querySelector('input');
    sliders[k]=()=>{input.value=Math.round(levels[k]*100);label.lastChild.textContent=input.value+'%'};
    input.oninput=()=>{levels[k]=input.valueAsNumber/100;sliders[k]();save()};sliders[k]();desk.append(label);
  }
  const reset=document.createElement('button');
  reset.textContent='恢复推荐音量';reset.style.cssText='background:#ffe9cc;border:0;padding:9px 12px;border-radius:12px;color:#87431d;cursor:pointer';
  reset.onclick=()=>{Object.assign(levels,defaults);Object.values(sliders).forEach(f=>f());save()};
  desk.append(reset);document.body.appendChild(desk);
  const open=()=>{if(!desk.open)desk.showModal();};
  button.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();open()});
  let timer,ignoreUntil=0;
  const cancel=()=>clearTimeout(timer);
  button.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse')return;
    cancel();timer=setTimeout(()=>{ignoreUntil=performance.now()+820;open();},540);
  });
  for(const type of ['pointerup','pointerleave','pointercancel'])button.addEventListener(type,cancel);
  button.addEventListener('click',e=>{if(performance.now()<ignoreUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  desk.onkeydown=e=>e.stopPropagation();
  desk.onclick=e=>{if(e.target===desk)desk.close()};
}
