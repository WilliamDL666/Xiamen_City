// 鼓浪屿号中庭 · 桌面游戏，固定画布坐标 900 × 500，碰撞按 120 Hz 步进。
import {blip,pianoNote} from './pccommon.js';
const TAU=Math.PI*2;
const clip=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const colors=['#fff7e4','#ffbc40','#277fe1','#ed5245','#9566d0','#33b688','#fe8955'];
const ink='#102d40';
const sound=(freq=300,d=.09)=>blip(freq,d,'triangle',.055);
function rect(g,x,y,w,h,r,color) {
  g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function dot(g,x,y,r,color) {
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
}
function line(g,x,y,xx,yy,color,width=2) {
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
}
function label(g,text,x,y,size=18,c='#fff9e8',align='center') {
  g.textBaseline='middle';g.textAlign=align;g.font='bold '+size+'px "Microsoft YaHei",sans-serif';
  g.fillStyle=c;g.fillText(text,x,y);
}
function ball(g,x,y,r,col,n) {
  dot(g,x+2,y+4,r,'#061a264f');
  const m=g.createRadialGradient(x-r*.38,y-r*.56,0,x,y,r);
  m.addColorStop(0,'white');m.addColorStop(.42,col);m.addColorStop(.82,col);m.addColorStop(1,'#142330');
  dot(g,x,y,r,m);
  if(n){dot(g,x,y,7,'#ffffea');label(g,n,x,y+1,10,ink);}
}
function gradient(g,a,b) {
  const m=g.createLinearGradient(0,0,0,500);m.addColorStop(0,a);m.addColorStop(1,b);return m;
}
function felt(g,col='#157d73',edge='#0b514f') {
  rect(g,0,0,900,500,24,gradient(g,'#c78046','#804129'));
  rect(g,12,12,876,476,16,'#ebbb78');
  rect(g,16,16,868,468,14,edge);
  rect(g,35,35,830,430,10,gradient(g,col,edge));
  for(let i=0;i<12;i++){
    const x=60+i*71;
    for(const y of [8,492])dot(g,x,y,2.2,'#ffe5b2');
  }
}

const holes=[
  {start:[135,370],pin:[756,116],walls:[[415,234,42,231]]},
  {start:[115,116],pin:[776,370],walls:[[320,35,46,260],[566,222,46,243]]},
  {start:[120,255],pin:[786,250],walls:[[272,180,40,285],[450,35,40,254],[628,173,40,292]]},
];

function table(api,golf=false){
  let shots=0,hole=0,cleared=0,penalty=0,balls,cue,pockets,walls,aim=null,moving=false;
  const make=(x,y,id)=>({x,y,id,vx:0,vy:0});
  function setup(){
    const level=holes[hole];
    walls=golf?level.walls:[];
    pockets=golf?[level.pin]:[[38,38],[450,31],[862,38],[38,462],[450,469],[862,462]];
    cue=golf?make(...level.start,0):make(236,250,0);balls=[cue];
    if(!golf)for(let i=0;i<3;i++)for(let j=0;j<=i;j++)balls.push(make(613+i*26,250+(j-i*.5)*29,balls.length));
    moving=false;
  }
  setup();
  function reflect(b){
    if(b.x<49 || b.x>851){b.vx*=-.84;b.x=clip(b.x,49,851);sound(198);}
    if(b.y<49 || b.y>451){b.vy*=-.84;b.y=clip(b.y,49,451);sound(198);}
    for(const [x,y,w,h] of walls){
      const dx=b.x-clip(b.x,x,x+w),dy=b.y-clip(b.y,y,y+h),d=Math.hypot(dx,dy);
      if(!d||d>=14)continue;
      const ux=dx/d,uy=dy/d,impact=b.vx*ux+b.vy*uy;
      b.x+=ux*(14-d);b.y+=uy*(14-d);
      if(impact<0){b.vx-=1.82*impact*ux;b.vy-=1.82*impact*uy;sound(274);}
    }
  }
  function tick(dt){
    if(!moving)return;
    for (const b of balls) {
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      const speed=Math.hypot(b.vx,b.vy),f=speed?Math.max(0,1-dt*(golf?195:224)/speed):0;
      b.vx*=f;b.vy*=f;
      if(pockets.some(([x,y])=>Math.hypot(x-b.x,y-b.y)<(golf?19:23))){
        if(golf) {
          if(speed>485) {b.vx*=-.36;b.vy*=-.36;b.x+=b.vx*.19;b.y+=b.vy*.19;api.note('速度太快，弹出洞口');}
          else {
            cleared++;api.score=cleared*400-shots*12;sound(1024,.3);
            api.note('第 '+(hole+1)+' 洞入洞！');if(hole===2)return api.finish('三洞完成 · 共 '+shots+' 杆');
            hole++;setup();return;
          }
        }else{
          b.out=true;
          if(!b.id){penalty+=50;api.note('白球落袋 · 扣 50 分');sound(128,.3);}
          else{cleared++;api.note('彩球落袋 · +100');sound(840,.2);}
          api.score=Math.max(0,cleared*100-penalty);
          continue;
        }
      }
      reflect(b);
    }
    balls=balls.filter(b=>!b.out);
    for(let i=0;i<balls.length;i++)for(let j=0;j<i;j++){
      const a=balls[i],b=balls[j],d=dist(a,b);
      if(d>=28||d===0)continue;
      const x=(a.x-b.x)/d,y=(a.y-b.y)/d,p=(28-d)/2;
      a.x+=x*p;a.y+=y*p;b.x-=x*p;b.y-=y*p;
      const v=((b.vx-a.vx)*x+(b.vy-a.vy)*y)*.97;
      if(v>0){
        a.vx+=v*x;a.vy+=v*y;b.vx-=v*x;b.vy-=v*y;
        if(v>55)sound(458);
      }
    }
    if(balls.some(b=>b.vx||b.vy))return;
    moving=false;
    if(cue.out){
      cue=make(236,250,0);
      while(balls.some(b=>dist(b,cue)<29))cue.y+=30;
      balls.push(cue);
    }
    if((!golf&&cleared===6)||shots>=(golf?18:12))api.finish(golf?'杆数用完 · 完成 '+cleared+' 洞':'打进 '+cleared+' 颗彩球');
  }
  function draw(g){
    felt(g,golf?'#56a856':'#1d8d78',golf?'#276d43':'#0b5a55');
    if(golf){
      for(let i=0;i<8;i++)rect(g,40+i*102,37,51,423,3,'#9cd47824');
      for(const [x,y,w,h] of walls){
        rect(g,x+4,y+6,w,h,7,'#06272165');
        rect(g,x,y,w,h,7,'#285039');rect(g,x+4,y+2,w-8,h-8,5,'#b1cc65');
      }
      const [x,y]=pockets[0];line(g,x,y,x,y-64,'#fff7d8',4);
      g.fillStyle='#f4694a';g.beginPath();g.moveTo(x,y-65);g.lineTo(x+43,y-52);g.lineTo(x,y-39);g.fill();
      label(g,'0'+(hole+1),450,390,54,'#efffe052');
    }else{
      line(g,232,35,232,465,'#e9fff535');
      g.strokeStyle='#e9fff535';g.beginPath();g.arc(232,250,87,Math.PI*.5,Math.PI*1.5);g.stroke();
      label(g,'鼓 浪 屿 号',450,251,23,'#dafff52e');
    }
    for(const [x,y] of pockets){dot(g,x,y,24,'#c8945a');dot(g,x,y,20,'#081720');}
    if(!moving){
      const p=api.pointer,dx=aim?aim.x-p.x:p.x-cue.x,dy=aim?aim.y-p.y:p.y-cue.y;
      const a=Math.atan2(dy,dx),ux=Math.cos(a),uy=Math.sin(a),power=clip(Math.hypot(dx,dy),0,196);
      g.save();g.setLineDash([6,8]);line(g,cue.x,cue.y,cue.x+ux*167,cue.y+uy*167,'#ffffe2b9',2);g.restore();
      const offset=20+(aim?power*.24:0);
      line(g,cue.x-ux*offset,cue.y-uy*offset,cue.x-ux*(offset+160),cue.y-uy*(offset+160),'#552b19',9);
      line(g,cue.x-ux*offset,cue.y-uy*offset,cue.x-ux*(offset+115),cue.y-uy*(offset+115),'#efc78f',6);
      if(golf)line(g,cue.x-ux*offset-uy*20,cue.y-uy*offset+ux*20,cue.x-ux*offset+uy*20,cue.y-uy*offset-ux*20,'#e1e5d9',9);
      if(aim){
        rect(g,346,410,208,18,8,'#081e28');rect(g,350,414,power,10,4,power>164?'#ffab4f':'#7efbc2');
      }
    }
    for(const b of balls)ball(g,b.x,b.y,14,colors[b.id],b.id);
  }
  return {tick,draw,down(p){if(!moving)aim=p;},
    up(p){
      if(!aim)return;
      const dx=aim.x-p.x,dy=aim.y-p.y,d=Math.hypot(dx,dy);aim=null;
      if(d<5)return;
      const k=Math.min(1,196/d)*(golf?3.25:4.7);
      cue.vx=dx*k;cue.vy=dy*k;moving=true;shots++;sound(240,.14);
    },
    cancel(){aim=null;},status:()=>golf?'第 '+(hole+1)+' 洞 · '+(18-shots)+' 杆可用':'彩球 '+cleared+'/6 · 剩 '+(12-shots)+' 杆'};
}

function magnetic(api){
  const pins=[],seq=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
  const target=p=>({x:p.x+Math.cos(api.time*3)*12,y:p.y+Math.sin(api.time*4.4)*15});
  function hit(p){
    const a=target(p),dx=a.x-450,dy=a.y-250,d=Math.hypot(dx,dy);
    const seg=Math.floor((Math.atan2(dy,dx)/TAU+1.275)*20)%20;
    const score=d>196?0:d<11?50:d<23?25:seq[seg]*((d>107&&d<121)?3:d>181?2:1);
    pins.push({...a,score});api.score+=score;sound(250+score*13);api.note(score?'命中 +'+score:'脱靶');
    if(pins.length>=9)api.finish('九镖累计');
  }
  function draw(g){
    rect(g,0,0,900,500,22,gradient(g,'#1c4657','#0b2433'));
    for(let x=0;x<900;x+=26)line(g,x,0,x,500,'#ffffff08',2);
    dot(g,450,250,236,'#e0aa65');dot(g,450,250,231,'#0c1c28');
    for(let i=0;i<20;i++){
      const a=(i-5)*TAU/20;
      for(const r of [196,181,121,107]){
        g.beginPath();g.moveTo(450,250);g.arc(450,250,r,a-TAU/40,a+TAU/40);g.closePath();
        g.fillStyle=r===196||r===121?(i%2?'#398464':'#d7493b'):(i%2?'#f5e4bb':'#1d2833');g.fill();
        g.strokeStyle='#d3ceaf';g.lineWidth=.72;g.stroke();
      }
      label(g,seq[i],450+Math.cos(a)*214,250+Math.sin(a)*214,19);
    }
    dot(g,450,250,23,'#217a5b');dot(g,450,250,11,'#de483c');
    for(let j=0;j<pins.length;j++){
      const p=pins[j];line(g,p.x,p.y,p.x+20,p.y-19,'#9ceafa',4);
      dot(g,p.x,p.y,5,'#ffbc35');dot(g,p.x+20,p.y-19,6,'#ff7556');
      label(g,(j+1)+'   +'+p.score,j<5?100:797,130+(j%5)*55,21,'#ffe59a');
    }
    const a=target(api.pointer);
    dot(g,a.x,a.y,9,'#57eaf957');line(g,a.x-13,a.y,a.x+13,a.y,'#64ffff',2);line(g,a.x,a.y-13,a.x,a.y+13,'#64ffff',2);
  }
  return {draw,down:hit,status:()=>pins.length+' / 9 镖'};
}

function rally(api){
  let x=450,y=374,vx=0,vy=0,me=450,cpu=450,rally=0,rival=0;
  function tick(dt){
    me=clip(api.pointer.x,216,684);
    // 球向上越过半场以后对手才会完全跟上，斜线回击能拉开空当。
    const speed=vy>0?138:y>246?150:192;
    const target=vy>0?450:x+Math.sin(api.time*3.4)*12;
    cpu+=clip(target-cpu,-dt*speed,dt*speed);
    if(!vy){x=me;return;}
    x+=vx*dt;y+=vy*dt;
    const hit=(t,side)=>{
      const offset=(x-t)/63;
      if(Math.abs(offset)>1)return;
      vx=clip(vx*.22+offset*248,-280,280);
      vy=side*Math.min(605,Math.abs(vy)+24);
      if(side<0)rally++;
      sound(side>0?391:530);
    };
    if(y<=98 && y-vy*dt>98 && vy<0)hit(cpu,1);
    else if(y>=402 && y-vy*dt<402 && vy>0)hit(me,-1);
    if(y>459 || y<41 || x<158 || x>742){
      const won=y<41 || (x<158||x>742)&&vy>0&&y<402;
      if(won)api.score++;else rival++;
      api.note(won?'好球！ +1':'对方得分');sound(won?970:147,.18);
      x=me;y=374;vx=vy=0;rally=0;
      if(Math.max(api.score,rival)>=5)api.finish(api.score>rival?'获胜！':'惜败 · 再练一局');
    }
  }
  function draw(g){
    rect(g,0,0,900,500,20,'#235958');rect(g,152,34,596,442,9,'#0d2b46');
    rect(g,152,26,596,438,9,'#edfff7');rect(g,157,31,586,428,6,gradient(g,'#2176ad','#174b8a'));
    line(g,450,31,450,459,'#fff',2);
    rect(g,142,234,616,25,3,'#0e243aaa');
    for(let k=148;k<756;k+=8)line(g,k,235,k,257,'#ffffff65',.7);
    line(g,142,234,758,234,'#ebffff',4);
    for(const [px,py,s,c] of [[me,418,1,'#ed5647'],[cpu,82,-1,'#24263a']]){
      line(g,px,py,px+22,py+40*s,'#edb881',14);
      rect(g,px-53,py-18,106,39,18,'#f8d995');rect(g,px-52,py-16,104,34,17,c);
    }
    const height=vy?Math.sin(clip((y-98)/304,0,1)*Math.PI)*28:0;
    dot(g,x+5,y+4,9,'#0c18355c');ball(g,x,y-height,11,'#ffc847');
    label(g,'我方',76,325,21);label(g,api.score,76,374,48,'#ffcf66');
    label(g,'对手',824,116,21);label(g,rival,824,163,48);
    if(!vy)label(g,'单击发球',450,318,26);
  }
  return {tick,draw,down(p){if(!vy){x=me=clip(p.x,216,684);vx=(450-x)*.48;vy=-348;sound();}},status:()=>'先得 5 分 · 回击 '+rally+' 次'};
}


function arcade(api){
  let x=450,y=410,vx=0,vy=0,lives=3;
  const tiles=[];
  for(let j=0;j<5;j++)for(let i=0;i<11;i++)tiles.push({x:46+i*74,y:40+j*33,col:colors[5-j]});
  const bat=()=>clip(api.pointer.x,79,821);
  function tick(dt){
    if(!vy){x=bat();return;}
    const oldY=y;
    x+=vx*dt;y+=vy*dt;
    if(x<=14||x>=886){vx=-vx;x=clip(x,14,886);sound(233);}
    if(y<15){vy=Math.abs(vy);y=15;sound(334);}
    if(y>=417 && oldY<417 && vy>0 && Math.abs(x-bat())<80){
      vx=(x-bat())*4.6;vy=-Math.min(470,Math.abs(vy)+9);sound(420);
    }
    for(let k=0;k<tiles.length;k++){
      const b=tiles[k];
      if(x<b.x-10||x>b.x+77||y<b.y-10||y>b.y+36)continue;
      if(oldY<=b.y-10||oldY>=b.y+36)vy=-vy;else vx=-vx;
      tiles.splice(k,1);api.score+=10;sound(560+k*5);break;
    }
    if(!tiles.length)api.finish('所有灯牌都点亮了');
    if(y>500){lives--;sound(128,.16);vy=vx=0;y=410;if(!lives)api.finish('球已用完');}
  }
  function draw(g){
    rect(g,0,0,900,500,20,gradient(g,'#141c41','#41356b'));
    for(let k=0;k<60;k++)dot(g,(k*103)%900,(k*163)%500,1.5,'#a599d488');
    for(let i=0;i<15;i++)line(g,450+(i-7)*25,285,450+(i-7)*122,500,'#8283d846');
    for(let i=0;i<10;i++)line(g,0,285+2.7*i*i,900,285+2.7*i*i,'#8283d846');
    for(const b of tiles){
      rect(g,b.x,b.y+4,67,26,7,'#0c1228');
      rect(g,b.x,b.y,67,26,7,b.col);rect(g,b.x+6,b.y+3,55,4,2,'#ffffff80');
    }
    const bx=bat();
    rect(g,bx-70,432,140,18,9,'#140e30');rect(g,bx-70,427,140,18,9,'#4bc5e1');
    rect(g,bx-57,428,114,4,2,'#b5f5e6');ball(g,x,y,10,'#ffe572');
    if(!vy)label(g,'单击发球 · 移动挡板接球',450,326,23);
  }
  return {tick,draw,down(){if(!vy){vy=-310;vx=180;sound();}},status:()=>lives+' 球 · 剩余 '+tiles.length+' 块'};
}

function party(api){
  const keys=['A','S','D','F'],tones=[392,493.88,587.33,783.99];
  const seq=[0,1,2,1,3,2,1,0,0,2,1,3,0,1,2,3,1,2,0,3,2,1,2,0];
  let start=null,index=0,combo=0,beat=-1;
  const t=()=>start==null?-1:api.time-start;
  function hit(i){
    if(start===null){start=api.time+1.4;sound(623);return;}
    if(index>=seq.length)return;
    const delta=Math.abs(t()-index*.5);
    if(i!==seq[index] || delta>.185){combo=0;api.note('对准下方光圈');return;}
    combo++;api.score+=(delta<.085?100:60)+Math.min(40,combo*4);index++;
    pianoNote(tones[i],.09,.32);api.note((delta<.085?'完美 ':'不错 ')+'×'+combo);
  }
  function tick(){
    if(start===null)return;
    const now=t();
    if(Math.floor(now*2)>beat){beat=Math.floor(now*2);pianoNote(tones[seq[beat]||0]/2,.052,.42);}
    if(index<seq.length&&now-index*.5>.185){index++;combo=0;api.note('漏拍');}
    if(index>=seq.length&&now>11.84)api.finish('海风舞曲 · 演出结束');
  }
  function draw(g){
    rect(g,0,0,900,500,24,gradient(g,'#1b1d56','#ac4888'));
    for(let k=0;k<48;k++){
      const h=24+68*Math.abs(Math.sin(k*.78+api.time*4));
      rect(g,k*19,497-h,14,h,3,'#ffc4cd38');
    }
    for(let i=0;i<4;i++){
      const x=270+i*120,c=colors[i+1];
      rect(g,x-57,0,114,500,10,'#1c1649d6');
      dot(g,x,396,46+Math.sin(t()*TAU*2)*4,c);dot(g,x,396,36,'#212348');
      label(g,keys[i],x,396,32);
    }
    seq.forEach((i,j)=>{
      if(j<index)return;
      const x=270+i*120,y=396-(j*.5-t())*268;
      if(y<0)return;
      dot(g,x,y,27,colors[i+1]);label(g,keys[i],x,y,23,ink);
    });
    if(start===null)label(g,'点击开场 · 对准光圈按 A S D F',450,245,24);
  }
  return {tick,draw,down:p=>hit(clip(Math.floor((p.x-210)/120),0,3)),
    key(code){const i=keys.indexOf(code.slice(-1));if(i>=0)hit(i);},status:()=>index+' / 24 拍 · 连击 '+combo};
}

export const CLUB_GAMES=[
  {id:'billiards',title:'海风台球',tip:'按住往后拉，松开击球。白球落袋会扣分。',make:api=>table(api)},
  {id:'darts',title:'磁吸飞镖',tip:'移动鼠标，等光标扫过目标再单击。细环为三倍和双倍分。',make:magnetic},
  {id:'rally',title:'乒乓对决',tip:'点击发球，左右移动球拍。用拍边回球能改变方向。',make:rally},
  {id:'golf',title:'迷你高尔夫',tip:'按住往后拉，松开推杆。绕过木栏，控制入洞速度。',make:api=>table(api,true)},
  {id:'arcade',title:'霓虹街机',tip:'点击发球，左右移动挡板接住小球，击碎所有灯牌。',make:arcade},
  {id:'party',title:'甲板派对',tip:'点击开场。节拍落入光圈时按 A S D F，或点击对应轨道。',make:party},
];
