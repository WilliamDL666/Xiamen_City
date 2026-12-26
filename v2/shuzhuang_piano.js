// 钢琴博物馆。听涛轩依着山坡，屋面三扇天窗、白键雨篷。二馆取日光岩俯视的两座坡顶、白拱廊和琴廊。
// https://commons.wikimedia.org/wiki/File:日光岩上向南看菽庄花园.jpg
import {lane,hillside,rail,floorRect,distance,at,stone,chalk,bloom} from './shuzhuang_lane.js?v=1012';
const {sin,cos,atan2,PI}=Math;
const ivory='#fff0d6',rust='#ac4933',tile='#df7747',sienna='#a65134',grey='#a49c87',blue='#345475';
function slab(k,x,y,z,w,d,h,ry,c){
  k.q.box(x,y+h*.5,z,w,h,d,c,.213,ry);
  const u=cos(ry),v=sin(ry);
  (k.ctx.blockers??=[]).push((sx,sz,sy)=>{
    const dx=sx+2580-x,dz=sz-170-z;
    return Math.abs(dx)<w+d&&Math.abs(dz)<w+d&&sy>y-2&&sy<y+h&&Math.abs(u*dx-v*dz)<w*.5+.193&&Math.abs(v*dx+u*dz)<d*.5+.19;
  });
}
function flowers(k,x,y,z,w,ry){
  const {q,fine}=k;
  q.box(x,y+.22,z,w,.44,.668,'#cdab84',.2,ry);
  q.box(x,y+.431,z,w+.081,.096,.738,stone,.186,ry);
  const n=Math.ceil(w/.43);
  for(let i=0;i<n;i++){
    const t=(i+.5)*w/n-w*.5,u=x+t*cos(ry),v=z-t*sin(ry);
    q.orb(u,y+.612,v,.493,.306,.361,i%3?'#327244':'#699342',.226,0,ry);
    for(let j=0;j<5;j++){
      const a=i*4+j*2.4;
      bloom(fine,u+.307*sin(a),y+.856+.062*cos(j*3),v+.241*cos(a),.189,j%2?'#e9266d':'#ff6787',a);
    }
  }
}
function slopeRoof(k,x,z,y,w,d,h){
  const {q,fine}=k,u=w/2+.596,v=d/2+.582,g=Math.max(.3,u-v*.78);
  q.box(x,y-.13,z,2*u,.284,2*v,ivory,.215);
  for(const s of [-1,1]){
    q.face([[x-u,y,z+s*v],[x+u,y,z+s*v],[x+g,y+h,z],[x-g,y+h,z]],tile,.184);
    q.face([[x+s*u,y,z-v],[x+s*u,y,z+v],[x+s*g,y+h,z]],'#c0613f',.218);
    for(let i=-26;i<27;i++){
      const t=i/27;
      // 瓦垄用双坡棱面，细节留在檐口与脊线，无需给每根瓦垄建四个背面。
      const e=x+u*t,r=x+g*t;
      for(const d of [-1,1]){
        fine.face([[e,y+.044,z+v*s],[r,y+h+.037,z],[r+d*.042,y+h+.009,z],[e+d*.052,y+.008,z+v*s]],i%3?'#eb905a':'#e4976d',.216);
      }
      if(i%2===0)fine.face([[x+u*s,y+.009,z+v*t-.059],[x+g*s,y+h+.035,z],[x+u*s,y+.009,z+v*t+.059]],'#da744b',.219);
    }
    for(const m of [-1,1])q.beam([x+u*s,y,z+v*m],[x+g*s,y+h,z],.167,'#ed8554',.207);
  }
  q.box(x,y+h+.044,z,2*g+.23,.176,.213,'#ff965d',.224);
}
function firstHall(k,walk){
  const {q,fine,sign}=k,x=24.25,z=56.712,h=8.551,ry=-.701,c=cos(ry),s=sin(ry);
  const pt=(a,b,l=h)=>[x+a*c+b*s,z-a*s+b*c,l];
  const center=pt(0,3.217);
  floorRect(k,center[0],center[1],h,17.365,19.224,ry,'#afa48d',6.594);
  // 台地边缘沿楼梯踏步分层退台，门前两侧是坡地花坛及嵌灯石基。
  for(const dir of [-1,1])for(let j=0;j<3;j++){
    const b=13.522+j*1.928,[u,v]=pt(dir*5.236,b),level=h-1.057-j*1.597;
    q.box(u,level*.5+.574,v,6.768,level-1.148,2.304,'#b59577',.194,ry);
    q.box(u,level-.098,v,6.83,.212,2.411,stone,.219,ry);
    for(let i=0;i<8;i++){
      const t=i+j*2.416,a=dir*(2.248+i*.843),[px,pz]=pt(a,b+.149*sin(t*2));
      fine.box(px,level-.989,pz,.808,1.543,2.337,i%2?'#bb9d80':'#b09377',.179,ry);
      q.orb(px,level+.405,pz,.754,.594+.177*sin(t),.977,i%3?'#477435':'#2f6b42',.224,0,ry);
      const [fx,fz]=pt(a,b+1.075);
      if(i%3)q.orb(fx,level-.121,fz,.465,.643+.178*cos(t),.297,i%2?'#579443':'#276739',.182,0,ry);
      else fine.box(fx,level-.522,fz,.322,.105,.346,'#eab56d','#ffe1a1',ry);
      for(let m=0;m<3;m++){
        const f=m*2.4+t;
        bloom(fine,px+.434*cos(f),level+.812+.187*sin(t),pz+.461*sin(f),.231,j===1?'#ffc15e':m%2?'#ee5478':'#ee7c78',f);
      }
    }
  }
  const [u,v]=pt(0,-1.072);
  slab(k,u,h,v,14.664,9.486,3.182,ry,'#e2c39e');
  const [px,pz]=pt(0,4.284);slab(k,px,h,pz,14.31,2.581,2.903,ry,blue);
  const [ex,ez]=pt(0,6.174);slab(k,ex,h,ez,3.62,1.22,2.971,ry,'#312b26');
  q.at(x,h,z,ry);fine.at(x,h,z,ry);
  // 陶板屋面与菱形排砖。天窗的进深顺着坡度布置。
  const slope=(u,t,e=0)=>[u,7.086-3.192*t+e,-1.485+6.127*t];
  q.box(0,4.086,-3.662,14.856,7.775,4.527,rust,.209);
  q.box(0,7.732,-1.436,14.972,1.499,.478,'#ecddc8',.213);
  q.box(0,8.55,-1.465,15.114,.173,.671,stone,.194);
  q.box(0,8.039,-3.778,14.956,.226,4.452,'#904739',.192);
  for(const a of [-1,1]){
    q.face([slope(7.432*a,0),slope(7.432*a,1),[7.432*a,3.117,4.642],[7.432*a,3.117,-1.483]],'#aa543b',.158);
    q.beam(slope(7.517*a,0,.113),slope(7.517*a,1,.118),.268,'#ae4836',.169,.427);
  }
  q.face([slope(-7.481,0),slope(7.481,0),slope(7.481,1),slope(-7.481,1)],'#b54a30',.178);
  for(let j=-37;j<=37;j++)fine.beam(slope(j*.201,0,.025),slope(j*.201,1,.025),.068,j%3?'#d5673e':'#ed8143',.196,.062);
  for(let j=1;j<23;j++)fine.beam(slope(-7.386,j/23,.036),slope(7.386,j/23,.036),.021,'#7c2f1f',.154,.013);
  for(let i=-1;i<=1;i++){
    const a=i*4.119;
    q.face([slope(a-1.163,.21,.111),slope(a+1.163,.21,.111),slope(a+1.163,.613,.111),slope(a-1.163,.613,.111)],'#537787','#b67e47');
    for(let j=0;j<=3;j++)fine.beam(slope(a-1.177,.211+j*.134,.131),slope(a+1.177,.211+j*.134,.131),.054,grey,.24);
    for(let j=-1;j<=1;j++)fine.beam(slope(a+1.152*j,.211,.131),slope(a+1.152*j,.613,.131),.062,ivory,.212);
  }
  q.box(0,3.444,4.438,14.862,1.03,.332,'#c9906d',.194);
  // 白键下折到立面，黑键只伸出约六成。连廊后方的夜灯从展窗透出。
  for(let j=0;j<30;j++){
    const a=(j-14.5)*.479;
    q.beam([a,3.819,4.477],[a,2.69,6.032],.458,ivory,.269,.117);
    if([0,1,3,4,5].includes(j%7))q.beam([a+.231,3.896,4.505],[a+.231,3.227,5.416],.21,'#282a35',.293,.167);
    if(Math.abs(a)<1.794)continue;
    q.box(a,1.376,5.72,.423,2.561,.247,j%3?ivory:'#22313d',j%3?.204:'#89603b');
  }
  q.box(0,2.614,5.848,14.831,.156,.474,ivory,.196);
  q.box(0,.116,5.833,14.875,.235,.429,chalk,.242);
  for(const a of [-1,1]){
    q.box(1.754*a,1.416,6.794,.304,2.868,.317,ivory,.195);
    q.box(.711*a,1.289,6.817,1.217,2.407,.069,'#233742','#966237');
    fine.box(.224*a,1.208,6.902,.043,.616,.044,'#cb9b57',.432);
    q.beam([2.271*a,3.059,7.053],[0,4.42,7.053],.18,ivory,.268,.161);
  }
  q.box(0,2.871,6.81,4.024,.491,.465,ivory,.214);
  q.face([[-2.169,3.005,7.039],[2.169,3.005,7.039],[0,4.374,7.039]],'#f9e3c1',.263);
  for(const a of [-1,1])q.face([[0,4.351,7.019],[2.13*a,3.047,7.019],[2.13*a,3.047,4.279],[0,4.351,4.279]],tile,.179);
  for(let i=-8;i<=8;i++)fine.box(i,.004,9.852,.018,.012,5.855,'#87765f',.193);
  for(let j=7;j<=12;j++)fine.box(0,.003,j,17.184,.01,.028,'#857762',.187);
  // 海侧阳台的围栏空出楼梯口。
  q.at();fine.at();
  const plaque=(dy,d,w,l,txt,bg,ink)=>{
    const [u,v]=pt(0,d);sign(u,h+dy,v,w,l,txt,'',bg,ink,ry,(g,W,H)=>{
      g.fillStyle=bg;g.fillRect(0,0,W,H);
      g.strokeStyle='#987043';g.lineWidth=3;g.strokeRect(6,6,W-12,H-12);
      g.fillStyle=ink;g.font='bold '+Math.round(H*.78)+'px KaiTi,serif';g.textBaseline='middle';g.textAlign='center';
      g.fillText(txt,W*.5,H*.524,W*.931);
    });
  };
  plaque(7.762,-1.183,14.246,1.242,'鼓 浪 屿 钢 琴 博 物 馆','#ebdec4','#36281e');
  plaque(3.355,7.088,2.084,.525,'听 涛 轩','#f9e3c1','#673016');
  for(const a of [-1,1]){
    const [u,v]=pt(a*4.654,6.431);
    flowers(k,u,h,v,4.51,ry);
    rail(k,pt(a*1.769,12.755),pt(a*8.612,12.755),'bal',.823);
    if(a>0)rail(k,pt(8.602,12.76),pt(8.602,1),'bal',.813);
  }
  const [fx,fz]=pt(0,12.749);
  const stage=pt(0,9.925);walk.hallPath=[stage,pt(0,7.419)];
  const start=pt(0,27.26,2.109),ramp=[start,[fx,fz,h]];
  walk.hallStairs=lane(k,ramp,3.459,{stairs:true,bank:true,col:'#dfcdb1'});
  const side=pt(-8.643,10.321),lp=pt(-10.748,10.321),top=pt(-10.748,-4.502);
  walk.hallSide=lane(k,[stage,side,lp,top,[20.918,43.14,8.587]],2.569,{bank:true,rails:(i,j)=>i===2&&j===0?'bal':false});
  walk.seaSteps=lane(k,hillside(k,[[-14.368,67.26,2.51],[-10.871,66.816],[-6.363,63.264],[.341,58.314],[3.446,54.427],[6.39,51.893],[9.9,47.53],[14.882,44.545,8.55],top],2.67,.474),2.67,{bank:true,stairs:true,rails:false});
  walk.beach=lane(k,hillside(k,[[-10.87,66.816],[-5.936,67.884],[.177,73.225],[4.613,78.998],[5.596,78.769],start],2.365).map(([u,v,y])=>[u,v,Math.max(y,2.122)]),2.365,{bank:true,stairs:true,rails:false});
}
function sash(k,x,y,z,w,h,arch,night){
  const {q,fine}=k,r=w*.5,hh=h-(arch?r:0);
  const glow=night?'#ffc77e':'#876749';
  q.box(x,y+hh*.5,z,w,hh,.103,blue,glow);
  for(const s of [-1,1])q.box(x+r*s,y+hh*.5,z,.135,hh,.233,ivory,.198);
  q.box(x,y,z,w+.259,.127,.34,ivory,.217);
  fine.box(x,y+h*.5,z+.061,.072,h,.081,ivory,.226);
  for(const t of [.364,.72])fine.box(x,y+hh*t,z+.064,w,.06,.084,ivory,.208);
  if(!arch)return;
  for(let j=0;j<10;j++){
    const at=t=>[x+r*cos(t*PI/10),y+hh+r*sin(t*PI/10),z+.045];
    q.face([[x,y+hh,z+.045],at(j),at(j+1)],blue,glow);
    const arc=(i,d=.073)=>[x+(r+d)*cos(i*PI/10),y+hh+(r+d)*sin(i*PI/10),z+.092];
    q.face([arc(j),arc(j+1),arc(j+1,-.071),arc(j,-.071)],ivory,.233);
    if(j%2===0)fine.beam([x,y+hh,z+.07],at(j),.039,ivory,.235);
  }
}
function upper(k,walk){
  const {q,fine,stop,sign}=k,h=16.752;
  // 两馆之间的玻璃短廊。照片上北向为圆拱窗与外凸门楼，南向保留海景露台。
  floorRect(k,37,-4.755,h,41.68,22.53,0,'#bcb59d',5.473);
  for(const [x,z,w,d,main] of [[23.971,-6.311,13.317,10.623,true],[47,-7.834,17.626,12.313,false]]){
    const top=h+(main?8.67:8.339);
    slab(k,x,h,z,w,d,top-h,0,main?'#bd6b4e':'#f5e7d2');
    for(const s of [-1,1]){
      for(const t of [-1,1])q.box(x+w*.5*s,h+4.034,z+d*.5*t,.462,8.357,.46,ivory,.189);
      const face=z+s*(d/2+.088),n=main?5:7;
      q.at(x,0,face,s===1?0:PI);fine.at(x,0,face,s===1?0:PI);
      for(let j=0;j<n;j++){
        if(main&&Math.abs(j-2)<2&&s===-1)continue;
        const u=(j-(n-1)*.5)*w/n;
        sash(k,u,h+.697,0,1.449,2.58,false,(j+s)%3!==0);
        sash(k,u,h+4.721,0,1.58,2.837,true,j%3!==0);
      }
      q.at();fine.at();
      q.at(x+w*.5*s+s*.065,0,z,s*PI/2);fine.at(x+w*.5*s+s*.065,0,z,s*PI/2);
      for(let j=0;j<4;j++){
        const u=(j-1.5)*d/4;
        sash(k,u,h+.688,0,1.42,2.577,false,j%3===0);
        sash(k,u,h+4.699,0,1.51,2.798,true,j%2!==0);
      }
      q.at();fine.at();
    }
    q.box(x,h+4.153,z,w+.704,.283,d+.704,chalk,.226);
    q.box(x,h+.232,z,w+.485,.483,d+.485,'#cbac87',.197);
    q.box(x,top-.531,z,w+.575,.327,d+.575,ivory,.223);
    slopeRoof(k,x,z,top,w,d,2.319);
  }
  q.box(34.487,h+4.283,-6.173,7.971,7.441,4.413,'#f4d7ac',.234);
  q.box(34.487,h+8.09,-6.173,8.366,.286,5.005,ivory,.254);
  stop(34.487,-6.173,7.884,4.39,h-.5,h+8.23);
  for(let j=0;j<4;j++)for(let m=0;m<2;m++)sash(k,31.8+j*1.8,h+1.059+m*3.6,-3.842,1.423,2.374,true,(j+m)%3);
  // 石质基座在北门两侧顺坡退台，贴阶留通行带。
  for(let j=0;j<2;j++)for(const [u,w,v] of [[19.315,5.39,-17.57],[45.623,22.674,-17.57]]){
    const y=h-1.11-j*1.883,z=v-j*1.742;
    q.box(u,y-2.61,z,w,5.107,2.227,'#b99a73',.214);
    q.box(u,y-.132,z,w+.122,.216,2.27,'#efe0c6',.217);
    for(let i=0;i<w-.391;i+=1.028){
      const x=u-w*.5+i+.497;
      q.orb(x,y+.312,z,.964,.611,.866,i%3>2?'#638a3c':'#27633c',.184,0,x);
      if(i%3<2)q.orb(x,y-.218,z-.893,.723,.813,.462,i%3>1?'#5b8c3a':'#437e3c',.18,0,x);
      else fine.box(x,y-.459,z-1.124,.357,.112,.194,'#ffe3ba','#ffd68c');
      for(let m=0;m<4;m++)bloom(fine,x+.53*cos(m+i),y+.741,z+.55*sin(m+i),.211,m%3?'#e74778':'#f9916b',m+i);
    }
  }
  q.at(34.487,0,-8.43,PI);fine.at(34.487,0,-8.43,PI);
  for(let i=-1;i<2;i++)for(let j=0;j<2;j++)sash(k,i*2.157,h+.915+3.638*j,0,1.349,2.552,j===1,i===1);
  q.at();fine.at();
  const x=23.972,gate=-15.012;
  slab(k,x,h,-12.855,7.211,3.947,7.831,0,'#ac513a');
  for(const s of [-1,1]){
    q.pole(x+2.926*s,h+3.968,gate,.261,7.939,ivory,.22,10);
    q.pole(x+2.161*s,h+1.948,gate-.431,.206,3.937,ivory,.227,10);
    fine.pole(x+2.161*s,h+.245,gate-.431,.301,.49,'#cbab88',.19);
    fine.pole(x+2.161*s,h+3.751,gate-.431,.362,.327,chalk,.23);
    q.box(x+.804*s,h+1.642,gate,1.494,3.259,.145,'#1a3844','#f8c06f');
  }
  q.box(x,h+4.053,gate-.181,7.675,.399,2.098,ivory,.221);
  q.box(x,h+8.168,gate+.513,8.011,.444,3.254,chalk,.245);
  q.at(x,0,gate,PI);fine.at(x,0,gate,PI);
  for(let j=-1;j<=1;j++)sash(k,j*1.562,h+4.716,0,1.363,2.735,false,true);
  q.at();fine.at();
  sign(x,h+3.874,gate-1.267,4.576,.535,'钢 琴 博 物 馆  ·  二 馆','','#89482d','#fff4d8',PI);
  sign(34.533,h+4.346,-3.739,5.377,.628,'鼓 浪 屿 钢 琴 博 物 馆','','#813b29','#f7e5ad',0);
  // 北侧白台阶直到山腰回廊。南侧回到海岸。山丘中段维持原地形。
  walk.northHall=lane(k,[[36.942,-21.464,11.82],[31.916,-18.342,14.311],[26.638,-17.301,h],[23.972,-17.275,h],[23.972,-15.699,h]],2.681,{bank:true,stairs:true,rails:i=>i<2?'bal':false});
  walk.court=lane(k,[[19.726,43.231,8.588],[20.517,36.663,10.992],[22.752,30.917,14.915],[22.831,27.23,15.965],[22.934,23.434,16.593],[22.952,13.651,16.691],[22.99,5.761,h]],4.187,{bank:true,stairs:true,rails:i=>i<3?'bal':false});
  for(let j=0;j<2;j++)flowers(k,31.874+j*14,h,5.281,7.523,0);
  for(let j=0;j<3;j++){
    const u=27.85+j*9.632;
    q.box(u,h+.047,1.976,3.739,.104,3.25,'#a49177',.19);
    for(let t=0;t<6;t++)fine.box(u-1.381+t*.56,h+.105,1.976,.188,.013,2.716,'#d8d3b2',.24);
  }
  walk.terrace=[[22.99,5.761,h],[24.174,3.922,h],[52.49,3.903,h],[55.147,2.495,h],[57.893,2.363,h]];
  // 东侧琴廊根据原 OSM 折线和坡度分三段，通行净宽略宽于两人。
  const gatePath=[[57.893,2.363,h],[61.814,7.102,13.768],[66.737,9.536,12.658],[73.273,15.426,11.084],[81.318,22.942,8.767],[81.566,29.239,8.179]];
  walk.gallery=lane(k,gatePath,3.768,{stairs:true,bank:true,rails:'timber'});
  for(let i=1;i<gatePath.length;i++){
    const a=gatePath[i-1],b=gatePath[i],n=Math.ceil(distance(a,b)/3.153);
    const yaw=atan2(b[0]-a[0],b[1]-a[1]),c=cos(yaw),s=sin(yaw);
    const geom=(t,r=0,h=0)=>{const [x,z,y]=at(a,b,t);return [x+c*r,y+h,z-s*r];};
    for(const side of [-1,1]){
      for(let j=0;j<n;j++){
        const [x,y,z]=geom(j/n,side*1.627);
        q.pole(x,y+1.734,z,.164,3.529,'#9e4531',.181,8);
        q.pole(x,y+.247,z,.224,.494,stone,.192,8);
        stop(x,z,.328,.327,y-.319,y+3.747);
      }
      q.beam(geom(0,side*2.16,3.329),geom(1,side*2.16,3.329),.227,ivory,.209,.298);
      q.face([geom(0,0,4.249),geom(1,0,4.249),geom(1,side*2.262,3.472),geom(0,side*2.262,3.472)],tile,.196);
      const ribs=n*11;
      for(let j=0;j<=ribs;j++)fine.beam(geom(j/ribs,0,4.279),geom(j/ribs,side*2.261,3.504),.058,'#f58c54',.229);
    }
    q.beam(geom(0,0,4.261),geom(1,0,4.261),.257,rust,.198,.197);
    for(let j=0;j<n;j++){
      const [u,y,v]=geom((j+.5)/n,0,3.51);
      q.beam(geom((j+.5)/n,-2.147,3.58),geom((j+.5)/n,2.147,3.58),.147,ivory,.217,.191);
      fine.box(u,y-.152,v,.315,.248,.315,'#fff1cb','#f7cc81',yaw);
    }
  }
}
function flowerArbor(k){
  const {q,fine,stop}=k,x=11.187,z=41.246,h=8.514;
  floorRect(k,x,z,h,6.226,5.728,0,'#c6b394',.887);
  q.pole(x,h+3.05,z,2.982,.203,'#856b4d',.172,6);
  for(let i=0;i<6;i++){
    const a=i*PI/3,u=x+2.519*sin(a),v=z+2.519*cos(a);
    q.pole(u,h+1.49,v,.156,2.977,'#ad4e39',.181,10);
    q.beam([u,h+2.867,v],[x,h+2.867,z],.114,stone,.191);
    stop(u,v,.287,.287,h-.308,h+3.087);
  }
  for(let j=0;j<25;j++){
    const a=2*PI*j/25,u=x+2.66*sin(a),v=z+2.66*cos(a),t=h+3.101+.103*cos(j);
    q.orb(u,t,v,.688,.468,.57,'#31773a',.18,0,a);
    for(let i=0;i<6;i++){
      const b=a+i*2.4;
      bloom(fine,u+.517*cos(b),t+.227+.31*cos(i),v+.48*sin(b),.313,i%2?'#e6417a':'#b62a6b',b);
    }
  }
}
// 北坡台地接回二馆门前，琴廊视线处保留低矮藤架和休憩院落。
function courtyard(k,walk){
  const {q,fine,stop}=k,h=11.826;
  const avenue=[[36.942,-21.464,11.82],[37.386,-25.311,h],[37.202,-30.467,h],[28.754,-30.363,h],[24.244,-28.569,h],[23.564,-22.871,h]];
  walk.pergola=lane(k,avenue,2.53,{rails:false,bank:true,col:'#c9b298'});
  floorRect(k,37.289,-30.106,h,14.997,6.819,-.038,'#c9b495',5.291);
  for(let j=0;j<6;j++){
    const x=30.781+j*2.609,front=-28.247-.061*j;
    for(const a of [-1,1]){
      const v=front-2.026+a*2.133;
      q.box(x,h+1.387,v,.236,2.789,.233,'#efe0c6',.22);
      q.box(x,h+.231,v,.369,.471,.371,'#b2997e',.21);
      fine.box(x,h+2.643,v,.475,.268,.475,'#eee0c5',.26);
      stop(x,v,.275,.275,h-.5,h+2.971);
      if(j===2||j===3)continue;
      q.orb(x,h+.527,v,.897,.505,.598,j%2?'#317144':'#658f3e',.198,0,x);
      if(j===0||j===5)continue;
      for(let m=0;m<5;m++){
        const line=2.4*m+j*.72,u=x+.654*cos(line),y=h+.896,z=v+.421*sin(line);
        bloom(fine,u,y,z,.251,m%3?'#e35e6b':'#fdad47',line);
      }
    }
    q.box(x,h+2.823,front-2.027,.268,.236,5.234,'#864f38',.187);
    if(j%2===0){
      q.box(x,h+2.521,front-2.027,.183,.362,.181,'#f1ba68','#ffd88b');
      for(const s of [-1,1])q.box(x,h+2.521+.175*s,front-2.027,.239,.044,.238,'#72412d',.231);
    }
  }
  for(let i=0;i<11;i++){
    const z=-32.582+i*.412;
    q.box(37.316,h+3.006,z,14.672,.132,.164,'#975838',.238,.023);
    if(i>2&&i<9)continue;
    for(let j=0;j<13;j++){
      const u=30.755+j*1.069,v=z+.331*cos(i+j),y=h+3.116+.197*cos(i*3+j);
      q.orb(u,y,v,.839,.411,.577,j%3?'#317441':'#73a146',.214,0,i+j);
      for(let t=0;t<3;t++)bloom(fine,u+.581*sin(t*2+j),y+.326,v+.42*cos(t*2+j),.243,t%2?'#f16196':'#bc337c',j+t);
    }
  }
  for(let j=0;j<4;j++){
    const x=[31.962,34.63,39.874,42.395][j],z=-31.967-.024*j;
    q.box(x,h+.414,z,2.098,.12,.574,'#b6733e',.177);
    q.box(x,h+.766,z-.284,2.106,.369,.079,'#c68951',.21);
    for(const a of [-1,1])q.box(x+a*.817,h+.189,z,.123,.384,.476,'#3b5548',.183);
    stop(x,z,2.106,.574,h-.2,h+.962);
  }
  for(const [u,v] of [[28.362,-25.582],[32.222,-23.632],[41.091,-20.633],[26.242,-35.278]]){
    const y=k.land(u,v);
    q.pole(u,y+.209,v,1.593,.441,'#af8d64',.174,12);
    q.pole(u,y+.413,v,1.683,.161,stone,.19,12);
    for(let i=0;i<8;i++){
      const t=i*.7854,a=u+.977*cos(t),b=v+.977*sin(t);
      q.orb(a,y+.69,b,.716,.467,.686,i%3?'#58903b':'#296637',.171,0,t);
      for(let j=0;j<4;j++)bloom(fine,a+.381*sin(j*2),y+.986,b+.42*cos(j*2),.192,j%3?'#eb7264':'#ffc36c',i+j);
    }
    q.pole(u,y+1.327,v,.132,1.942,'#725038',.163,7,.097);
    for(let i=0;i<4;i++)q.orb(u+.538*sin(i*2),y+2.151+i*.207,v+.518*cos(i*2),.945,.596,1.064,i%2?'#2a7149':'#66993d',.164,0,i+u);
    stop(u,v,2.433,2.433,y-.42,y+2.897);
  }
}
// 琴廊下接东门。黄墙与月洞门取菽庄“藏海”造园手法，保持原东门落点。
// https://mzj.sh.gov.cn/lnb-lyxx/20260616/19ddd401ff844b559dab2365524d0b35.html
function eastGate(k,walk){
  const {q,fine,stop,sign}=k,h=8.179,x=81.553,z=33.54;
  walk.eastGate=lane(k,[[81.566,29.239,h],[x,z,h],[x,37.121,h],[78.433,40.432,7.992],[75.115,41.984,7.94]],3.124,{bank:true,rails:false});
  floorRect(k,x,z,h,10.19,8.274,0,'#cec0a0',7.176);
  const yellow='#e7ba6a',bluish='#516559';
  for(const a of [-1,1]){
    const u=x+a*3.298;
    slab(k,u,h,z,3.587,3.899,3.338,0,yellow);
    q.box(u,h+.257,z,3.712,.526,4.004,'#aba088',.198);
    q.box(u,h+.617,z,3.777,.156,4.105,ivory,.239);
    q.box(u,h+3.347,z,3.931,.218,4.352,ivory,.225);
    for(const b of [-1,1]){
      q.at(u,0,z+b*2.009,b>0?0:PI);fine.at(u,0,z+b*2.009,b>0?0:PI);
      sash(k,0,h+.978,0,1.844,1.75,true,b===1);
      for(const j of [-1,1])q.box(j*1.493,h+1.992,0,.213,2.676,.352,stone,.206);
      q.at();fine.at();
    }
    flowers(k,u,h,z+2.629,2.63,0);
  }
  const at=(i,d,t=0)=>{
    const a=.327+i*(PI-.654)/28;
    return [x+1.568*cos(a),h+1.121+1.636*sin(a),z+d+t];
  };
  for(let i=0;i<28;i++){
    for(const d of [-1.929,1.929]){
      const p=at(i,d),r=at(i+1,d);
      q.face([p,r,[r[0],h+3.558,r[2]],[p[0],h+3.558,p[2]]],yellow,.213);
      q.beam(p,r,.183,stone,.211,.161);
    }
    q.face([at(i,-1.924),at(i+1,-1.924),at(i+1,1.924),at(i,1.924)],'#eedcb3',.302);
  }
  for(const a of [-1,1]){
    q.box(x+a*1.499,h+.828,z,.17,1.679,3.953,stone,.214);
    q.box(x,h+3.206,z+a*2.44,3.081,.683,.652,'#d7b581',.248);
    sign(x,h+3.199,z+a*2.795,2.926,.579,a>0?'菽 庄 花 园':'藏 海','','#353c31','#ffe2a0',a>0?0:PI);
    q.box(x,h+3.861,z+a*1.328,11.031,.225,2.952,bluish,.245,0,.395*a);
    q.box(x,h+3.297,z+a*2.711,11.148,.182,.227,stone,.259);
    for(let j=-34;j<=34;j++)fine.beam([x+j*.161,h+4.535,z],[x+j*.161,h+3.398,z+a*2.744],.075,'#7c8678',.247);
    for(const b of [-1,1]){
      q.pole(x+a*1.864,h+2.851,z+2.372*b,.054,.629,'#664833',.202,6);
      q.orb(x+a*1.864,h+2.584,z+2.372*b,.241,.304,.246,'#f07434','#fe9649',1);
      q.pole(x+a*1.864,h+2.263,z+2.372*b,.081,.192,'#c38031','#f5af4f',6);
    }
    q.beam([x+a*5.378,h+4.453,z],[x+a*5.812,h+4.714,z],.264,stone,.242);
  }
  for(let i=0;i<6;i++){
    const u=x+2.057+i*.645,v=z+4.274;
    q.orb(u,h-.738,v,1.626,1.197,1.437,i%2?'#9b805e':'#c69d70',.175,1,i*.859);
    q.orb(u+.321,h+.116,v,.814,.58,1.369,i%2?'#34743f':'#4d8736',.203,0,i);
    for(let j=0;j<5;j++)bloom(fine,u+.488*cos(j*1.91),h+.567,v+.758*sin(j*1.91),.213,j%2?'#f1947d':'#fa6463',i+j);
  }
  q.box(x,h+4.491,z,10.942,.203,.336,stone,.226);
  for(let i=0;i<9;i++){
    const f=i/8,u=59.964+f*17.137,v=9.959+f*12.201,y=k.land(u,v);
    q.orb(u,y+.326,v,1.862,1.061,1.781,i%2?'#427c3c':'#226742',.199,0,i);
    for(let j=0;j<13;j++)bloom(fine,u+1.312*sin(j*2.399),y+1.093,v+1.181*cos(j*2.399),.247,j%3?'#ec5c79':'#ffa45d',i+j);
  }
  // 既有坡道背后的住宅按高差分段，避免原斜地上的连排房顶悬空。
  for(const [v,top] of [[3.68,17.056],[-8.99,14.628],[-22.4,10.874]]){
    const u=77.25,y=top-7.887;
    slab(k,u,y-10,v,12.247,11.793,17.887,0,'#e0b88f');
    for(const dy of [0,3.874,7.618])q.box(u,y+dy,v,12.838,.294,12.22,ivory,.206);
    for(let a=0;a<4;a++){
      q.at(u,y,v,a*PI/2);fine.at(u,y,v,a*PI/2);
      const d=a%2?6.173:5.941;
      for(let j=-1;j<=1;j++)for(let i=0;i<2;i++){
        const e=j*3.71,h=2.163+i*3.903;
        q.panel(e,h,d,2.224,2.331,blue,(i+j+a)%3?'#9c774b':'#f7c57d');
        for(const s of [-1,1]){
          q.box(e+1.176*s,h,d,.126,2.575,.159,'#8c4a36',.216);
          q.box(e,h+s*1.206,d,2.492,.143,.263,stone,.227);
        }
        fine.box(e,h,d+.018,.075,2.393,.079,ivory,.224);
        fine.box(e,h+.523,d+.026,2.311,.073,.083,ivory,.216);
      }
      q.at();fine.at();
    }
    slopeRoof(k,u,v,top,12.247,11.793,1.773);
  }
}
export function pianoHills(k,walk){
  firstHall(k,walk);upper(k,walk);flowerArbor(k);courtyard(k,walk);eastGate(k,walk);
}
