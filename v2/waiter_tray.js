import {gauge,ribbon,classicKitchen} from './service_gauge.js?v=970';
// 月华沙茶面 · 跟着服务员脚步轻晃的托盘。桌号和耐心均取自场内真实订单。
import {grip,wisps,badge,ticketInk} from './kitchen_touch.js';

export function waiterTray(tables, carry){
  const cv=document.createElement('canvas'),g=cv.getContext('2d');
  cv.width=708;cv.height=348;cv.hidden=true;
  cv.style.cssText='position:fixed;right:2vw;bottom:3vh;width:min(29vw,41vh,350px);height:auto;z-index:20;pointer-events:none;filter:drop-shadow(0 6px 9px #31190e53)';
  document.body.appendChild(cv);
  const bowl=new Image();
  bowl.src=new URL('../assets/ui/minigame/cook/bowl_full.webp',import.meta.url).href;
  const rect=(x,y,w,h,r,color)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=color;g.fill();};
  let lastX,lastZ,phase=0,time=0;
  function draw(dt,P){
    cv.hidden=!carry.length;
    if(cv.hidden){lastX=lastZ=undefined;return;}
    time+=dt;
    if(lastX!==undefined)phase+=Math.min(.7,Math.hypot(P.x-lastX,P.z-lastZ)*2.9);
    lastX=P.x;lastZ=P.z;
    g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,354,174);
    g.translate(177+Math.cos(phase)*2,140+Math.sin(phase*2)*2);
    g.rotate(.018*Math.sin(phase));
    const half=carry.length===1?81:134;
    rect(-half,-44,half*2,57,23,'#61382c');
    rect(-half,-47,half*2,52,21,'#d78947');
    rect(-half+6,-43,half*2-12,43,19,'#984b2e');
    rect(-half+12,-39,half*2-24,35,17,'#bb7341');
    for(let i=0;i<carry.length;i++){
      const no=carry[i],tb=tables.find(t=>t.no===no),x=(i-(carry.length-1)/2)*122;
      const pat=Math.max(0,tb?.pat||0);
      g.fillStyle='#3a201e88';g.beginPath();g.ellipse(x,-20,48,12,0,0,7);g.fill();
      if(bowl.naturalWidth)g.drawImage(bowl,x-56,-113,112,112);
      else rect(x-42,-67,84,47,20,'#fff4db');
      wisps(g,x,-80,66,time+i,.93);
      badge(g,x,-7,no+' 号桌',pat<.25?'#b43825':ticketInk(Number(no)||0),15);
      if(!classicKitchen){
        gauge(g,x-37,8,74,9,pat,{done:pat>.5,alert:pat<.25});
        g.fillStyle='#542f20';g.font='800 11px Microsoft YaHei';g.textAlign='center';
        badge(g,x,-121,'耐心 '+Math.ceil(pat*100)+'%',pat<.25?'#b43825':'#285544',11);
        continue;
      }
      rect(x-33,9,66,6,3,'#52342d');
      if(pat>.01)rect(x-32,10,64*pat,4,2,pat>.5?'#7ae1a6':pat>.25?'#ffd26e':'#ff6443');
    }
    grip(g,-half+6,-12,43,-.67,true);
    grip(g,half-6,-12,43,.67);
  }
  return {draw,remove:()=>cv.remove()};
}
