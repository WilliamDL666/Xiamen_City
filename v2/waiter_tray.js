import {gauge,ribbon,classicKitchen} from './service_gauge.js?v=1012';
// 月华沙茶面 · 跟着服务员脚步轻晃的托盘。桌号和耐心均取自场内真实订单。
import {grip,wisps,badge,ticketInk} from './kitchen_touch.js';

const dishes=[['沙茶面','scm'],['海蛎煎','hlj'],['花生汤','hst'],['土笋冻','tsd'],['烧肉粽','rz'],['鱼丸汤','ywt']];
export function menuFor(order){
  const found=dishes.filter(([name])=>order.includes(name)).sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0]));
  return found.length?found:[dishes[5]];
}
export function waiterTray(tables, carry){
  // 营业时只追踪当前最需处理的一桌，按托盘、可取餐、紧急桌、制作中排序。
  const ticket=document.createElement('canvas'), c=ticket.getContext('2d');
  ticket.width=796;ticket.height=174;ticket.hidden=true;
  ticket.style.cssText='position:fixed;top:1.6vh;left:50%;transform:translateX(-50%);width:min(398px,52vw);z-index:20;pointer-events:none;filter:drop-shadow(0 4px 8px #29150b55)';
  document.body.appendChild(ticket);
  let next=0;
  function track(dt,P,waiting,ready,door,pass){
    if(classicKitchen || (next-=dt)>0)return;
    next=.09;
    const active=tables.filter(t=>t.st!=='free').sort((a,b)=>a.pat-b.pat);
    const target=active.find(t=>carry.includes(t.no))||active.find(t=>ready.includes(t.no))||active.find(t=>['pay','order'].includes(t.st));
    const seat=!target && waiting.length && active.length<tables.length;
    const tb=seat?waiting[0]:target||active.find(t=>t.st==='cook')||active[0];
    ticket.hidden=!tb;
    if(!tb)return;
    const stage=seat?0:tb.st==='order'?1:tb.st==='cook'?2:tb.st==='food'?(carry.includes(tb.no)?4:3):tb.st==='eat'?5:6;
    const [x,z]=seat?door:stage===2||stage===3?pass:[tb.x,tb.z];
    const d=Math.hypot(x-P.x,z-P.z),timed=stage===2||stage===5;
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,398,87);
    c.fillStyle='#fff5def5';c.beginPath();c.roundRect(2,2,394,82,19);c.fill();
    const msg=seat?'门口 · '+tb.ppl.length+' 位客人':tb.no+' 号桌 · '+tb.menu.map(o=>o[0]).join('、');
    c.font='800 15px Microsoft YaHei';c.fillStyle='#543529';c.textAlign='left';c.fillText(msg,16,23,229);
    c.textAlign='right';c.fillStyle=tb.pat<.25?'#cb4722':'#146450';
    c.fillText(timed?'还剩 '+Math.ceil(tb.t)+' 秒':('距'+(stage===3?'窗口':seat?'入口':'餐桌')+' '+d.toFixed(1)+' 米'),380,23);
    gauge(c,16,30,366,8,timed?1-tb.t/tb.duration:tb.pat,{alert:!timed&&tb.pat<.25,done:timed||tb.pat>.5});
    ribbon(c,199,48,364,['领座','记单','烹煮','取餐','上桌','用餐','结账'],stage);
  }
  const pics=new Map();
  for(const [,key] of dishes){
    const img=new Image();
    img.src=new URL('../assets/ui/food/'+key+'.png',import.meta.url).href;pics.set(key,img);
  }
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
      const food=tb?.menu||[],pic=pics.get(food[0]?.[1]);
      if(!classicKitchen&&pic?.naturalWidth){
        const duo=food.length>1,side=pics.get(food[1]?.[1]);
        if(duo&&side?.naturalWidth)g.drawImage(side,x-2,-75,68,68);
        g.drawImage(pic,x-59,duo?-74:-97,duo?82:112,duo?82:112);
      }else if(bowl.naturalWidth)g.drawImage(bowl,x-56,-113,112,112);
      else rect(x-42,-67,84,47,20,'#fff4db');
      wisps(g,x,-64,57,time+i,.93);
      badge(g,x,-7,no+' 号桌',pat<.25?'#b43825':ticketInk(Number(no)||0),15);
      if(!classicKitchen){
        gauge(g,x-37,8,74,9,pat,{done:pat>.5,alert:pat<.25});
        g.fillStyle='#542f20';g.font='800 11px Microsoft YaHei';g.textAlign='center';
        badge(g,x,-99,'耐心 '+Math.ceil(pat*100)+'%',pat<.25?'#b43825':'#285544',11);
        continue;
      }
      rect(x-33,9,66,6,3,'#52342d');
      if(pat>.01)rect(x-32,10,64*pat,4,2,pat>.5?'#7ae1a6':pat>.25?'#ffd26e':'#ff6443');
    }
    grip(g,-half+6,-12,43,-.67,true);
    grip(g,half-6,-12,43,.67);
  }
  return {draw,track,remove(){cv.remove();ticket.remove()}};
}
