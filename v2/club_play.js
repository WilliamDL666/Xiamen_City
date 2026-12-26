// 酒店俱乐部 · 画布只接管对局，离场仍由酒店的实景控制器负责。
import {audioOut} from './sound_desk.js?v=1012';
import {settle} from './living_core.js?v=1012';

const W=1024,H=576,TAU=2*Math.PI, {sin,cos,hypot}=Math;
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(n,max));
const gold='#f5d195',cream='#fff2d4',mint='#8ae7c8';
const games={
 pool:['台球厅','十杆进三球','移动鼠标瞄准，按住蓄力，松开击球。也可用 ← → 和空格。',pool],
 dart:['飞镖吧','九镖挑战 150 分','移动鼠标或方向键控制准星，点击或按空格投镖。',darts],
 piano:['三角钢琴','海湾夜曲','音符到达金线时，按 D F J K 或点击对应琴键。准确率达到 70% 即过关。',piano]
};
const style=`
#xm-club-play{width:min(95vw,1050px,calc(171dvh - 187px));max-width:none;max-height:98dvh;padding:0;overflow:auto;box-sizing:border-box;position:fixed;inset:0;margin:auto;color:#fff1d4;background:linear-gradient(110deg,#182e30f5,#111927f7);border:1px solid #eece93;border-radius:21px;font:500 15px/1.35 "Microsoft YaHei",sans-serif;box-shadow:0 18px 82px #11121a91;user-select:none}
#xm-club-play::backdrop{background:#0e192468;backdrop-filter:blur(2px)}
#xm-club-play header,#xm-club-play footer{display:flex;align-items:center;gap:12px;padding:11px 18px;flex-wrap:wrap}
#xm-club-play header{border-bottom:1px solid #fbd99745}
#xm-club-play header strong{font-size:20px;letter-spacing:.09em}
#xm-club-play header small{font-size:13px;letter-spacing:.08em;color:#ebcf9b}
#xm-club-play button{border:1px solid #ebcf9b80;background:#ffffff0d;color:inherit;padding:7px 14px;border-radius:16px;font:600 14px/1.1 "Microsoft YaHei",sans-serif;cursor:pointer;touch-action:manipulation}
#xm-club-play button:hover{background:#f8dfa4;color:#1b2633}
#xm-club-play header button{margin-left:auto}
#xm-club-play footer{border-top:1px solid #fbd99745;font-size:14px;min-height:23px;justify-content:center;text-align:center}
#xm-club-play canvas{display:block;width:100%;height:auto;touch-action:none;outline:none;cursor:crosshair}
#xm-club-play[data-game=piano] canvas{cursor:pointer}
#xm-club-play[data-game=dart] canvas{cursor:none}
#xm-club-play .replay{background:#e8be7a;color:#23252a}
@media(max-width:620px),(max-height:480px){
 #xm-club-play header,#xm-club-play footer{padding:5px 10px;gap:5px;font-size:12px}
 #xm-club-play header strong{font-size:15px}
 #xm-club-play header small{font-size:12px}
 #xm-club-play button{font-size:12px;padding:4px 9px}
 #xm-club-play{width:min(98vw,calc(174dvh - 132px));border-radius:12px}
}`;

function grad(c,x,y,u,v,...colors){
 const g=c.createLinearGradient(x,y,u,v);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
}
function radial(c,x,y,r,...colors){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;
}
function rect(c,x,y,w,h,r,fill,line,lw=1){
 c.beginPath();c.roundRect(x,y,w,h,r);
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
}
function dot(c,x,y,r,fill,line,lw=1){
 c.beginPath();c.arc(x,y,r,0,TAU);
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
}
function path(c,pts,stroke,lw=1,fill){
 c.beginPath();c.moveTo(pts[0],pts[1]);
 for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
}
function text(c,label,x,y,size,fill=cream,align='center',weight=700){
 c.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';c.textBaseline='middle';c.textAlign=align;c.fillStyle=fill;c.fillText(label,x,y);
}
// 随机细节只在静态底图生成一次，保持布纹、木纹与倒影稳定。
function seed(n){return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
function layer(c,draw){
 const el=document.createElement('canvas');el.width=c.canvas.width;el.height=c.canvas.height;
 const g=el.getContext('2d');g.scale(el.width/W,el.height/H);draw(g);
 return ()=>c.drawImage(el,0,0,W,H);
}
function wood(c,x,y,w,h,r){
 rect(c,x,y,w,h,r,grad(c,x,y,x+w,y+h,'#4e231c','#ab5734','#642d21','#af623c','#54221b'),'#cea278',2);
 const rand=seed(95);c.save();c.clip();
 for(let i=0;i<140;i++){
  const yy=rand()*h+y;
  path(c,[x,yy,x+w*.4,yy+rand()*6,x+w,yy+rand()*14],i%3?'#2e190f36':'#ffd69730',rand()*1.6+.3);
 }
 c.restore();
}
function sound(music){
 let ac,bus;
 function enable(){
  try{
   if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();bus=audioOut(ac,music?'music':'ui')}
   if(ac.state==='suspended')ac.resume().catch(()=>{});
  }catch{} // 没有音频设备时保留完整的视觉节拍。
 }
 function tone(hz,duration=.1,amp=.07,partial=1){
  if(!bus||ac.state!=='running')return;
  const osc=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime;
  osc.type=partial===1?'sine':'triangle';osc.frequency.setValueAtTime(hz,t);
  if(duration<.15)osc.frequency.exponentialRampToValueAtTime(.52*hz,t+duration*.84);
  gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(amp,t+.004);
  gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
  osc.connect(gain).connect(bus);osc.start(t);osc.stop(t+duration+.02);
 }
 function note(hz,amp=.14){
  for(const [p,g] of [[1,1],[2,.38],[3.01,.17],[4.02,.055]])tone(hz*p,1.9/Math.sqrt(p),amp*g);
 }
 return {enable,tone,note,close(){if(ac&&ac.state!=='closed')ac.close().catch(()=>{})}};
}
function reward(ctx,id,level,points){
 const life=ctx.living,s=life?.S;
 if(!s||!level||!ctx.wallet)return '';
 const name=games[id][0]+'挑战',key='play_result/club_'+id,cash=[0,18,28,42][level];
 const r=settle(s,{name,key,level,cash,points},ctx.game.day(),'club_'+s.seq++);
 if(!r)return '';
 let gain=0;
 if(r.paid){
  ctx.wallet.add(r.paid,'活动奖金 · '+name);
  gain=Math.min(100-s.mood,3+2*level);s.mood+=gain;
 }
 life.sync();life.save();
 return r.paid?'奖金 ¥'+r.paid+'    ·    心情 +'+gain:'今日奖金已领完，成绩已记录';
}
let active;
export function playClub(ctx,id,group,Y){
 if(active)return active;
 if(!Object.hasOwn(games,id))return;
 const [name,goal,help,create]=games[id];
 const panel=document.createElement('dialog'),abort=new AbortController(),signal=abort.signal;
 panel.id='xm-club-play';panel.dataset.game=id;panel.setAttribute('aria-label',name);
 panel.innerHTML='<style>'+style+'</style><header><strong></strong><small></small><button type="button">退出　Esc</button></header><canvas tabindex="0"></canvas><footer><span></span><button class="replay" type="button" hidden>再来一局　↵</button></footer>';
 const q=s=>panel.querySelector(s),canvas=q('canvas'),hint=q('footer span'),replay=q('.replay');
 q('strong').textContent=name;q('small').textContent=goal;canvas.setAttribute('aria-label',help);
 const scale=clamp(window.devicePixelRatio||1,1,2);
 canvas.width=W*scale;canvas.height=H*scale;
 const c=canvas.getContext('2d');c.scale(canvas.width/W,canvas.height/H);
 const audio=sound(id==='piano'),held=new Set();
 let game,frame,previous,closed=false,result=null;
 const close=()=>{
  if(closed)return;
  closed=true;active=null;abort.abort();cancelAnimationFrame(frame);audio.close();
  if(panel.open)panel.close();panel.remove();
  ctx.clearLifeKeys?.();ctx.panelMode?.('clubPlay',false);window.xmUI?.release?.('clubPlay');
 };
 function finish(summary,level,points){
  if(result||closed)return;
  const prize=reward(ctx,id,level,points);
  result={id,summary,level,points,prize};
  hint.textContent=(level?'挑战成功  ·  ':'再试一次  ·  ')+summary+(prize?'    '+prize:'');
  replay.hidden=false;canvas.style.cursor='default';
  ctx.emit?.('club_result',{id,score:points,win:level>0,level,x:group?.position?.x,y:Y,z:group?.position?.z});
 }
 function begin(){
  result=null;previous=0;held.clear();hint.textContent=help;replay.hidden=true;canvas.style.cursor='';
  game=create(c,held,audio,finish);
  canvas.focus({preventScroll:true});cancelAnimationFrame(frame);draw(performance.now());
 }
 function draw(now){
  if(closed)return;
  const dt=previous&&now>previous?Math.min(.1,(now-previous)/1000):0;previous=now;
  game.draw(dt);
  if(!result)frame=requestAnimationFrame(draw);
 }
 const on=(el,k,f)=>el.addEventListener(k,f,{signal,capture:true});
 const release=()=>{previous=0;held.clear();game?.cancel?.()};
 on(window,'blur',release);on(document,'visibilitychange',release);
 for(const type of ['keydown','keyup'])on(window,type,e=>{
  e.stopImmediatePropagation();
  if(e.code==='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  const down=type==='keydown';
  if(e.repeat||closed)return;
  if(down&&e.code==='Escape')return close();
  if(down&&e.code==='Enter'&&result)return begin();
  if(down&&(e.code==='Space'||e.code==='Enter')&&document.activeElement?.tagName==='BUTTON')return document.activeElement.click();
  if(result)return;
  if(down){held.add(e.code);audio.enable()}else held.delete(e.code);
  game.key?.(e.code,down);
 });
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])on(canvas,type,e=>{
  if(result||closed||e.type==='pointerdown'&&e.button!==0)return;
  e.preventDefault();
  if(e.type==='pointercancel')return release();
  if(e.type==='pointerdown'){
   canvas.focus({preventScroll:true});canvas.setPointerCapture?.(e.pointerId);audio.enable();
  }
  const r=canvas.getBoundingClientRect();
  game.pointer(type,(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height,e.pointerId);
 });
 on(canvas,'contextmenu',e=>e.preventDefault());
 on(q('header button'),'click',close);on(replay,'click',begin);
 on(panel,'cancel',e=>{e.preventDefault();close()});on(panel,'close',close);
 document.body.appendChild(panel);document.exitPointerLock?.();ctx.clearLifeKeys?.();
 ctx.panelMode?.('clubPlay',true);window.xmUI?.hold?.('clubPlay');
 active={panel,canvas,close,get result(){return result}};
 try{panel.showModal();begin()}catch(e){close();throw e}
 return active;
}

// 台球。球、袋口和库边共用画布坐标，固定 1/240 秒步长避免快速出杆时穿球。
function pool(c,held,audio,finish){
 const L=64,R=960,T=55,B=481,r=14;
 const pockets=[[L,T],[512,T-2],[R,T],[L,B],[512,B+2],[R,B]];
 const balls=[[319,355,'#fffbec'],[415.5,205,'#ffc437'],[232,167,'#456fc8'],[692,184,'#e14d44'],[764,357,'#8946b5'],[847,278,'#ec8129'],[548,387,'#249269'],[614,258,'#9f3737']]
  .map(([x,y,color],n)=>({x,y,color,n,vx:0,vy:0,in:false}));
 const white=balls[0];
 let angle=Math.atan2(T-2-white.y,512-white.x),shots=0,made=0,moving=false,charger=null,charge=0,time=0,lag=0,impact=0,status='瞄准彩球';
 const cloth=layer(c,g=>{
  rect(g,0,0,W,H,0,'#101f22');
  wood(g,9,4,1006,528,45);
  rect(g,15,10,994,516,39,null,'#f5c58188',2);
  rect(g,31,23,962,490,29,'#113f37','#301f18',4);
  rect(g,L,T,R-L,B-T,4,radial(g,512,235,516,'#227e68','#14685b','#0c5148'),'#092f31',5);
  const random=seed(44);
  for(let i=0;i<24000;i++)g.fillStyle=i%2?'#cce6ad18':'#030f1821',g.fillRect(66+random()*891,T+random()*425,1.2,.95);
  for(const x of [L,R]){
   const sign=x===L?-1:1;
   path(g,[x,81,x+sign*27,63,x+sign*27,474,x,455],'#9bc1a05c',2,'#0c574d');
  }
  for(const y of [T,B]){
   const sign=y===T?-1:1;
   for(const x of [91,536]){
    path(g,[x,y,x-15,y+sign*24,x+419,y+sign*24,x+398,y],'#82af8e77',2,y===T?'#1d7660':'#0c4f48');
   }
   for(let i=1;i<8;i++)if(i!==4){
    const x=L+(R-L)*i/8,yy=y+sign*37;
    path(g,[x-5,yy,x,yy-3.4,x+5,yy,x,yy+3.4],null,0,cream);
   }
  }
  for(const [x,y] of pockets){
   dot(g,x,y,28,'#2b1b1b','#ca9657',3);
   dot(g,x,y,23,radial(g,x,y+5,25,'#030808','#061110','#2f2920'),'#82654a',2);
  }
  path(g,[281,T+2,281,B-2],'#f0f5d232',2);
  g.beginPath();g.arc(281,268,73,Math.PI/2,Math.PI*1.5);g.stroke();
  dot(g,281,268,3,'#faf5d869');dot(g,732,268,3,'#faf5d869');
  text(g,'鹭  岛   /   B I L L I A R D S',512,269,17,'#e9e9ad2e');
  text(g,'X I A M E N',512,290,11,'#e9e9ad40');
 });
 function aim(x,y){
  if(moving||hypot(x-white.x,y-white.y)<8)return;
  angle=Math.atan2(y-white.y,x-white.x);
 }
 function press(source){
  if(moving||charger!==null)return;
  charger=source;charge=0;
 }
 function shoot(source){
  if(source!==charger||moving)return;
  const speed=charge<.12?596:190+940*charge;
  white.vx=cos(angle)*speed;white.vy=sin(angle)*speed;
  shots++;moving=true;charger=null;charge=0;status='滚动中';
  audio.tone(328,.085,.14,2);
 }
 function tick(dt){
  for(const b of balls){
   if(b.in)continue;
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(pockets.some(([x,y])=>hypot(b.x-x,b.y-y)<24)){
    b.in=true;b.vx=b.vy=0;
    if(b.n){made++;status='进球  ＋1';audio.note(392,.1);audio.note(587,.09)}
    else{status='白球落袋';audio.tone(110,.12)}
    continue;
   }
   if(b.x<L+r||b.x>R-r){b.x=clamp(b.x,L+r,R-r);b.vx*=-.84}
   if(b.y<T+r||b.y>B-r){b.y=clamp(b.y,T+r,B-r);b.vy*=-.84}
   const speed=hypot(b.vx,b.vy),k=speed>4?Math.max(0,1-dt*(.34+170/speed)):0;
   b.vx*=k;b.vy*=k;
  }
  for(const a of balls)if(!a.in)for(let i=a.n+1;i<balls.length;i++){
   const b=balls[i];if(b.in)continue;
   const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);if(d>=r*2||d<.00001)continue;
   // 回溯到两球实际接触的一刻计算法线，避免大力薄切时偏离虚球指示线。
   const u=a.vx-b.vx,v=a.vy-b.vy,approach=dx*u+dy*v,sq=u*u+v*v;
   const back=approach>0?Math.min(dt,(Math.sqrt(approach*approach+sq*(4*r*r-d*d))-approach)/sq):0;
   const xx=dx+u*back,yy=dy+v*back,dist=hypot(xx,yy);
   const x=xx/dist,y=yy/dist,force=Math.max(0,(u*x+v*y)*.975);
   const fix=Math.max(0,2*r-dist)*.5+force*back;
   a.x-=x*fix;a.y-=y*fix;b.x+=x*fix;b.y+=y*fix;
   a.vx-=x*force;a.vy-=y*force;b.vx+=x*force;b.vy+=y*force;
   if(force>42&&time>impact){audio.tone(690,.047,.092,2);impact=time+.045}
  }
  if(balls.some(b=>b.vx||b.vy))return;
  moving=false;
  if(white.in){
   outer:for(let y=268;y<=445;y+=32)for(let x=281;x>=112;x-=32){
    if(balls.some(b=>!b.in&&hypot(x-b.x,y-b.y)<2*r+2))continue;
    Object.assign(white,{in:false,x,y});break outer;
   }
   status='白球已复位';
  }else status='瞄准彩球';
  if(shots>=10||made===7){
   status=made===7?'清台！':'本局结束';
   finish(made+' 球入袋  ·  共 '+shots+' 杆',made>=7?3:made>=5?2:made>=3?1:0,made);
  }
 }
 function guide(){
  const {x,y}=white,u=cos(angle),v=sin(angle);
  let len=Math.min(u?(u>0?R-r-x:L+r-x)/u:Infinity,v?(v>0?B-r-y:T+r-y)/v:Infinity),target;
  for(const b of balls){
   if(!b.n||b.in)continue;
   const dx=b.x-x,dy=b.y-y,across=Math.abs(dx*v-dy*u),along=dx*u+dy*v;
   if(along<=0||across>=2*r)continue;
   const t=along-Math.sqrt(4*r*r-across*across);
   if(t<len){len=t;target=b}
  }
  const X=x+u*len,Y=y+v*len;
  c.save();c.beginPath();c.rect(L-2,T-2,R-L+4,B-T+4);c.clip();
  c.setLineDash([7,6]);path(c,[x,y,X,Y],'#fcfce6dd',2);
  if(target){
   const a=(target.x-X)/(2*r),b=(target.y-Y)/(2*r);
   path(c,[target.x,target.y,target.x+a*260,target.y+b*260],gold,2.5);
  }
  c.setLineDash([]);dot(c,X,Y,r,'#fff4da33','#fffce2cc',2);c.restore();
  c.save();c.beginPath();c.rect(0,0,W,532);c.clip();c.translate(x,y);c.rotate(angle);c.translate(-r-8-48*charge,0);
  path(c,[-298,-6,-298,7,0,4,0,-4],'#51321c',1,grad(c,0,-6,0,6,'#b17842','#f6d599','#ae6733'));
  rect(c,-289,-6,99,12,2,'#44261d');rect(c,-195,-6,7,12,1,'#dfa45f');
  rect(c,-13,-3.5,11,7,1,cream);rect(c,-4,-3.6,4,7.2,1,'#6ab6c2');c.restore();
 }
 return {
  key(k,down){if(k==='Space')down?press(k):shoot(k)},
  cancel(){charger=null;charge=0},
  pointer(type,x,y,p){
   if(type==='pointermove'&&charger===null)aim(x,y);
   if(type==='pointerdown'){aim(x,y);press(p)}
   if(type==='pointerup')shoot(p);
  },
  draw(dt){
   time+=dt;
   if(!moving)angle+=dt*(held.has('ArrowRight')-held.has('ArrowLeft'))*(held.has('ShiftLeft')?.14:.76);
   if(charger!==null)charge=clamp(charge+dt/.94);
   if(moving){lag+=dt;while(lag>=1/240&&moving){tick(1/240);lag-=1/240}}
   cloth();
   if(!moving&&shots<10&&made<7)guide();
   for(const b of balls)if(!b.in){
    const {x,y}=b;
    dot(c,x+2,y+5,r+2,radial(c,x+2,y+5,r+3,'#001816bb','#00181677','#00181600'));
    dot(c,x,y,r,b.color,'#0007',.8);
    dot(c,x,y,r,radial(c,x-5,y-6,21,'#fffbeba1','#ffffff00','#29120690'));
    if(b.n){dot(c,x,y,8,cream);text(c,b.n,x,y+.7,12,'#122632')}
    dot(c,x-6,y-8,2.9,'#fffc');
   }
   text(c,'进球    '+made+' / 7',38,553,18,cream,'left');
   text(c,'剩余    '+(10-shots)+' 杆',183,553,18,gold,'left');
   text(c,status,506,553,19,mint);
   text(c,'力度',700,553,16,gold);
   rect(c,738,547,241,12,6,'#0c1519','#fed99855');
   if(charge)rect(c,738,547,241*charge,12,6,grad(c,738,0,979,0,mint,'#f5dc76','#ef814f'));
   else for(let i=0;i<20;i++)rect(c,742+12*i,550,8,6,2,'#f7d79450');
  }
 };
}

// 飞镖的渲染与命中共用同一套直径与分区顺序。扇区从正上方顺时针排列。
function darts(c,held,audio,finish){
 const X=309,Y=286,A=TAU/20,numbers=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
 const rings=[8,21,128,140,210,222],pal=['#e56650','#209e7d'];
 let aimX=X,aimY=Y,tx=X,ty=Y,t=0,score=0,flying=null,complete=false,delay=0;
 const marks=[];
 function value(x,y){
  const r=hypot(x-X,y-Y),i=Math.floor((Math.atan2(y-Y,x-X)+TAU+TAU/4+A/2)/A)%20;
  if(r<=rings[0])return [50,'内红心'];
  if(r<=rings[1])return [25,'外绿心'];
  if(r>rings[5])return [0,'脱靶'];
  const m=r>=rings[4]?2:r>=rings[2]&&r<=rings[3]?3:1;
  return [numbers[i]*m,numbers[i]+(m===3?' × 3':m===2?' × 2':' 分区')];
 }
 const backdrop=layer(c,g=>{
  wood(g,-14,-6,W+28,H+12,0);
  rect(g,0,0,W,H,0,grad(g,0,0,W,0,'#0b172787','#0c1c2aa8','#0c1822ed'));
  for(let j=0;j<14;j++)path(g,[j*83,0,j*83,H],'#12151c66',3);
  dot(g,X+3,Y+6,278,'#090e12aa');
  dot(g,X,Y,275,grad(g,0,0,0,H,'#354443','#0c181b'),gold,3);
  dot(g,X,Y,264,'#152326','#8b795e',1.7);
  for(let i=0;i<20;i++){
   const angle=i*A-TAU/4;
   for(let j=2;j<rings.length;j++){
    g.beginPath();g.arc(X,Y,rings[j],angle-A*.5,angle+A*.5);g.arc(X,Y,rings[j-1],angle+A*.5,angle-A*.5,true);
    g.closePath();g.fillStyle=j%2?pal[i%2]:i%2?'#f0d8ab':'#152525';g.fill();
    g.strokeStyle='#caa983';g.lineWidth=1.2;g.stroke();
   }
   text(g,numbers[i],X+244*cos(angle),Y+244*sin(angle),25,cream);
  }
  dot(g,X,Y,rings[1],pal[1],cream,1.6);dot(g,X,Y,rings[0],pal[0],cream,1.5);
  const random=seed(54);
  for(let i=0;i<10000;i++){
   const a=random()*TAU,d=Math.sqrt(random())*221;
   g.fillStyle=i%2?'#78432b40':'#ffdcaf26';g.fillRect(X+d*cos(a),Y+d*sin(a),1,1.7);
  }
  rect(g,609,37,378,502,21,'#132625ee','#e3bb7699',1.6);
  rect(g,617,45,362,486,15,null,'#e3bb7633');
  text(g,'D A R T S    /    0 9',798,78,15,gold);
  path(g,[651,166,945,166],'#cda87359',1);
  for(const [i,label] of ['普通','外窄环','内窄环','绿心','红心'].entries()){
   if(i===1||i===2){
    dot(g,654+66*i,448,8,null,pal[1],4);
    g.beginPath();g.arc(654+66*i,448,8,0,Math.PI);g.strokeStyle=pal[0];g.lineWidth=4;g.stroke();
   }else dot(g,654+66*i,448,7,[cream,pal[0],pal[1],pal[1],pal[0]][i],gold,1);
   text(g,label,654+66*i,471,15,cream);
   text(g,['×1','×2','×3','25','50'][i],654+66*i,496,17,gold);
  }
 });
 function launch(){
  if(flying||complete||marks.length>=9)return;
  flying={x:tx,y:ty,time:0};audio.tone(174,.066,.06,2);
 }
 function dart(x,y,k,i){
  c.save();c.translate(x,y);c.rotate(-.74+i%3*.105);c.scale(k,k);
  path(c,[0,0,83,12],'#060f1699',6);
  path(c,[0,0,68,0],'#feffe9',2.3);
  rect(c,14,-4,30,8,4,grad(c,0,-4,0,4,'#fff5cf','#918470','#453a33'));
  for(let j=0;j<6;j++)path(c,[19+j*4,-4,19+j*4,4],'#594e43',1.8);
  const color=['#60baf6','#e96956','#49c29c'][i%3];
  path(c,[54,0,69,-12,87,-9,82,0,89,8,70,10],cream,1,color);
  path(c,[55,0,84,0],cream,1.6);c.restore();
 }
 return {
  key(k,down){if(down&&k==='Space')launch()},
  pointer(type,x,y){
   aimX=clamp(x,18,586);aimY=clamp(y,11,565);
   // 快速轻触屏幕时还没有上一帧的准星，按触点同步计算落点。
   if(type==='pointerdown'&&x<595){tx=aimX+16*sin(t*3.2)+8*sin(t*6.4);ty=aimY+21*cos(t*2.35);launch()}
  },
  draw(dt){
   t+=dt;
   aimX=clamp(aimX+255*dt*(held.has('ArrowRight')-held.has('ArrowLeft')),18,586);
   aimY=clamp(aimY+255*dt*(held.has('ArrowDown')-held.has('ArrowUp')),11,565);
   tx=aimX+16*sin(t*3.2)+8*sin(t*6.4);ty=aimY+21*cos(t*2.35);
   if(flying&&(flying.time+=dt)>=.205){
    const {x,y}=flying,[points,label]=value(x,y);
    flying=null;marks.push({x,y,points,label});score+=points;delay=.6;
    audio.tone(145,.09,.18,2);if(points>=25)audio.note(659,.1);
   }
   delay-=dt;
   if(!complete&&marks.length===9&&delay<=0){
    complete=true;finish(score+' 分  ·  单镖最高 '+Math.max(...marks.map(o=>o.points)),score>=310?3:score>=225?2:score>=150?1:0,score);
   }
   backdrop();
   const offset=Math.max(0,Math.floor((marks.length-(delay>0||marks.length===9?1:0))/3))*3;
   for(let i=offset;i<marks.length;i++)dart(marks[i].x,marks[i].y,1,i);
   if(flying){
    const f=1-flying.time/.205;
    dart(flying.x+280*f,flying.y+314*f*f-55*f,1+2*f,marks.length);
   }else if(marks.length<9){
    dot(c,tx,ty,15,'#ffffff1a','#181818b0',5);dot(c,tx,ty,15,null,cream,2);
    for(let i=0;i<4;i++){
     const u=cos(i*TAU/4),v=sin(i*TAU/4);
     path(c,[tx+u*8,ty+v*8,tx+u*24,ty+v*24],'#122320',5);
     path(c,[tx+u*8,ty+v*8,tx+u*24,ty+v*24],cream,2);
    }
    dot(c,tx,ty,3,'#ffe69b','#151b1a',1);
   }
   text(c,score+'  分',798,122,45,score>=150?mint:cream);
   for(let i=0;i<3;i++){
    const y=201+i*52;
    text(c,'第 '+(i+1)+' 轮',672,y,16,gold);
    for(let j=0;j<3;j++){
     const k=3*i+j,x=747+j*72,on=k===marks.length;
     rect(c,x-29,y-19,58,38,9,on?'#f4d395':'#f1dabf10',on?cream:'#e6ce943d');
     text(c,marks[k]?.points??(on?'◆':'·'),x,y,20,on?'#1e3431':cream);
    }
   }
   const last=marks.at(-1);
   text(c,complete?'九镖结束':flying?'投掷中':last?last.label+'    ＋'+last.points:'瞄准靶心',798,362,23,mint);
   text(c,'剩余 '+(9-marks.length)+' 镖    /    目标 150 分',798,400,16,gold);
  }
 };
}

// 海湾夜曲。左右两侧为海湾夜色，中央四条音轨在琴槌线判定。
function piano(c,held,audio,finish){
 const keys=['D','F','J','K'],tones=[261.63,329.63,392,440],hues=['#ffc28b','#80dfd4','#96c5fc','#edafc6'];
 const x0=294,step=109,bar=410,beat=.375,rate=223;
 const chart=['0121 0.2.','3123 2.1.','0232 1.0.','1021 0...','1232 1.3.','2101 2.0.','3231 2012','1021 0...']
  .join('').replaceAll(' ','').split('').flatMap((ch,j)=>ch==='.'?[]:[{lane:+ch,t:j*beat,done:false}]);
 let time=-1.8,nextBass=0,run=false,total=0,combo=0,best=0,hits=0,misses=0,mistakes=0,caption='',off=-10,perfect=0;
 const lit=[-10,-10,-10,-10],sparks=[];
 const city=layer(c,g=>{
  const rnd=seed(428);
  rect(g,0,0,W,H,0,grad(g,0,0,0,H,'#101d35','#30446d','#af797a','#ffb87e'));
  for(let i=0;i<137;i++)dot(g,rnd()*W,rnd()*241,rnd()*1.4,'#ffe9c0b0');
  dot(g,866,103,96,radial(g,866,103,96,'#ffd79899','#ffe9a92a','#fff9c200'));
  dot(g,866,103,34,'#ffe8b7');
  for(let x=0;x<W;x+=5){
   const y=290+23*sin(x/78)+14*sin(x/36)+5*cos(x*.3);
   g.fillStyle='#454061';g.fillRect(x,y,5,340-y);
  }
  for(let x=0;x<W;x+=17){
   const y=285+rnd()*48;
   g.fillStyle='#242e46';g.fillRect(x,y,16,345-y);
   for(let i=y+4;i<335;i+=8)for(let k=x+2;k<x+14;k+=6)if(rnd()>.52)g.fillStyle='#f2bc83',g.fillRect(k,i,3,2);
  }
  for(let i=0;i<2;i++){
   const x=59+i*72,y=172+i*40;
   g.beginPath();g.moveTo(x-17,338);g.quadraticCurveTo(x+31,234,x+25,y);g.quadraticCurveTo(x+58,210,x+49,338);
   g.fillStyle=grad(g,x-17,0,x+55,0,'#182744','#6e7b97','#102641');g.fill();g.strokeStyle=gold;g.lineWidth=1.5;g.stroke();
   g.save();g.clip();
   for(let j=y+7;j<333;j+=7)path(g,[x-14,j+7,x+54,j],'#ffcf91a8',1.4);
   g.restore();
  }
  for(const x of [793,960]){
   path(g,[x,223,x,341],cream,4);
   for(let i=-6;i<=6;i++)path(g,[x,224,x+i*13,312],'#fbeec88c',1);
  }
  path(g,[747,313,W,313],gold,5);
  rect(g,0,340,W,H-340,0,grad(g,0,340,0,H,'#243653','#131f39'));
  for(let i=0;i<530;i++){
   const x=rnd()*W,y=rnd()*234;
   g.fillStyle=Math.abs(x-866)<16+y*.33?'#f9cc8c9f':'#d6e2fb31';g.fillRect(x,340+y,2+16*rnd(),1.5);
  }
  text(g,'海 湾 夜 曲',139,78,29,cream);
  text(g,'X I A M E N    /    4 : 4',139,115,15,gold);
  rect(g,x0-15,1,step*4+30,H-2,10,'#151826','#b6905d',2);
  for(let i=0;i<4;i++){
   const x=x0+step*i;
   rect(g,x,0,step,bar,0,grad(g,x,0,x+step,0,'#121e30','#1e2a41','#121e30'),'#c4cfdd21');
   rect(g,x+2,bar+7,step-4,148,9,grad(g,0,417,0,563,'#d7cdbc','#fffee7','#eddfc2'),'#ceb176',2);
   rect(g,x+3,bar+149,step-6,4,2,'#a78563');
  }
 });
 function press(i){
  if(!run){run=true;return}
  if(i<0)return;
  lit[i]=time;audio.note(tones[i]);
  if(time<-.21)return;
  const n=chart.find(n=>!n.done&&n.lane===i&&Math.abs(n.t-time)<=.19);
  if(n){
   const clean=Math.abs(n.t-time)<=.092;
   n.done=true;combo++;hits++;best=Math.max(combo,best);perfect+=+clean;
   total+=clean?1:.77;caption=clean?'完美':'命中';
   for(let j=0;j<12;j++)sparks.push({x:x0+step*(i+.5),vx:(j-5.5)*21,vy:89+47*(j%5),color:hues[i],t:time});
  }else{combo=0;mistakes++;caption='错键'}
  off=time+.35;
 }
 const score=()=>Math.round(100*clamp((total-mistakes*.24)/Math.max(hits+misses,1)));
 return {
  key(k,down){
   if(!down)return;
   if(k==='Space'&&!run)return press(-1);
   const i=keys.findIndex(s=>'Key'+s===k);if(i!==-1)press(i);
  },
  pointer(type,x,y){
   if(type!=='pointerdown')return;
   if(!run)return press(-1);
   if(x>=x0&&x<x0+4*step)press(Math.floor((x-x0)/step));
  },
  draw(dt){
   if(run)time+=dt;
   if(run&&time>=nextBass&&nextBass<beat*64){
    const i=Math.round(nextBass/(beat*4));
    const root=[130.81,110,87.31,98][i%4];
    audio.note(root,.065);audio.note(root*1.5,.032);nextBass+=beat*4;
   }
   for(const n of chart)if(!n.done&&n.t<time-.19){
    n.done=true;misses++;combo=0;caption='错过';off=time+.28;
   }
   city();
   const y=t=>bar-(t-time)*rate;
   for(let i=0;i<64;i++){
    const Y=y(beat*i);
    if(Y>0&&Y<bar)path(c,[x0,Y,x0+step*4,Y],i%4?'#839bb421':'#efdaad4a',1.4);
   }
   for(const n of run?chart:[{lane:0},{lane:1},{lane:2},{lane:3}]){
    const Y=run?y(n.t):[68,131,45,109][n.lane],x=x0+n.lane*step+7;
    if(n.done||Y< -26||Y>bar+10)continue;
    const h=hues[n.lane];
    rect(c,x,Y-55,step-14,55,7,grad(c,0,Y-55,0,Y,h+'00',h+'5f'));
    rect(c,x,Y-12,step-14,24,9,grad(c,0,Y-12,0,Y+12,cream,h,h),cream,1.5);
    text(c,keys[n.lane],x+47,Y,17,'#1a3240');
   }
   rect(c,x0,bar-2,4*step,4,2,'#ffc859a3');
   for(let i=0;i<4;i++){
    const x=x0+step*i;
    if(time-lit[i]<.16){
     rect(c,x+3,bar+7,step-6,144,8,hues[i]);
     rect(c,x,bar-105,step,105,0,grad(c,0,bar-105,0,bar,hues[i]+'00',hues[i]+'99'));
    }
    text(c,keys[i],x+step/2,524,25,'#233347');
    if(i<3)rect(c,x+step-16,bar+7,31,73,6,grad(c,x+step-16,0,x+step+15,0,'#0e101b','#45445b','#141424'),'#08091a',2);
   }
   for(let i=sparks.length-1;i>=0;i--){
    const p=sparks[i],a=time-p.t;if(a>.44){sparks.splice(i,1);continue}
    dot(c,p.x+p.vx*a,bar-p.vy*a+226*a*a,(.44-a)*8,p.color);
   }
   rect(c,42,376,193,135,17,'#0a172cd6','#f7d99e80');
   text(c,'准 确 率',139,405,17,gold);
   text(c,score()+'%',139,448,37,cream);
   text(c,'命中 '+hits+' / '+chart.length,139,489,16,mint);
   rect(c,789,376,193,135,17,'#0a172cd6','#f7d99e80');
   text(c,'连  击',886,405,17,gold);
   text(c,combo,886,448,37,cream);
   text(c,'完美 '+perfect,886,489,16,mint);
   if(!run){
    rect(c,339,176,346,149,22,'#142239fa','#ffda98',2);
    text(c,'空格或点击开始',512,220,27,cream);
    text(c,'D   F   J   K    ·    80 BPM',512,274,20,gold);
   }else if(time<-.16)text(c,Math.ceil(-time/.6),512,215,72,cream);
   else if(time<off)text(c,caption,885,210,27,combo?mint:gold);
   if(time>=chart.at(-1).t+.66){
    const points=score();finish('准确率 '+points+'%   ·   最高连击 '+best,points>=95?3:points>=85?2:points>=70?1:0,points);
   }
  }
 };
}
