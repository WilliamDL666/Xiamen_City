// 装修网购、安装及房内共用的参数化家具。原来每个家具位的朝向、占地和家电承托高度均不改。
// 圆角、软包、木格、车缝、陶器和绿植随房间按材质合批，无需按物品加灯或每帧更新。
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {STYLES} from './decor_data.js?v=1012';
const pi=Math.PI,tau=pi*2,white='#f6efe3',ink='#252730',milk='#fbfaf4',smoke='#435058',gold='#c59955';
const set={
  modern:['#d7d9d6','#6e7885','#304051','#b05531','#c69162','#29303d','#c1b5a8'],
  wood:['#f1e4c9','#f6f1dc','#557266','#ac572e','#c99461','#936138','#96ac78'],
  chinese:['#ecd5a6','#d5be99','#373e47','#a33124','#814332','#552820','#826842'],
  luxe:['#ecdfce','#39767a','#21494c','#96414d','#785340','#313740','#d1ae68']
};
const novels=['#dbd0b7','#284f55','#8e3f30','#bb8452','#798c81','#263b57','#e1b448'];
const metal={luxe:'#f0c378',wood:'#b18556',chinese:'#b88138',modern:'#42454d'};
const point=(angle,r)=>[Math.cos(angle)*r,Math.sin(angle)*r];
const k0=new T.Vector3(0,1,0);
function work(K,style){
  const [cream,fabric,deep,red,timber,dark,leaf]=set[style];
  const p=STYLES[style].c,luxe=style==='luxe',ming=style==='chinese',wood=style==='wood',simple=style==='modern';
  const brass=metal[style],grain=luxe||simple?'g':'w',textile=luxe?'v':'f';
  function form(geo,x,y,z,c,m,rx=0,ry=0,rz=0){K.form(geo,x,y,z,c,m,rx,ry,rz);}
  // 方形、圆角、半圆收边、板材和五金用同一坐标系（+Z 是朝向房间的一侧）。
  function b(x,y,z,w,h,d,c,m='m',r=0,rx=0,ry=0,rz=0){
    if(Math.min(w,h,d)<.0001)return;
    if(!r&&!rx&&!ry&&!rz&&!['f','v'].includes(m))return K.box(x-w/2,x+w/2,y-h/2,y+h/2,z-d/2,z+d/2,c,m);
    const g=r?new RoundedBoxGeometry(w,h,d,1,Math.min(w*.495,h*.495,d*.495,r)):new T.BoxGeometry(w,h,d);
    form(g,x,y,z,c,m,rx,ry,rz);
  }
  function bead(x,y,z,rx,ry,rz,c,m='m',tilt=0,yaw=0,roll=0,n=8){
    form(new T.SphereGeometry(1,n,Math.max(4,Math.ceil(.57*n))).scale(rx,ry,rz),x,y,z,c,m,tilt,yaw,roll);
  }
  function rod(A,B,r,c,m='k',r2=r,n=7){
    const dir=new T.Vector3(B[0]-A[0],B[1]-A[1],B[2]-A[2]),len=dir.length();
    if(len<.0001)return;
    const g=new T.CylinderGeometry(r2,r,len,n).applyQuaternion(new T.Quaternion().setFromUnitVectors(k0,dir.normalize()));
    form(g,(A[0]+B[0])*.5,(A[1]+B[1])*.5,(A[2]+B[2])*.5,c,m);
  }
  const pole=(x,y,z,r,h,c,m='k',end=r,n=14)=>K.cyl(x,z,r,y,y+h,c,m,n,end);
  function ring(x,y,z,r,t,c,m='k',rx=pi/2,ry=0,rz=0,a=tau,n=24){
    form(new T.TorusGeometry(r,t,4,n,a),x,y,z,c,m,rx,ry,rz);
  }
  // 轮廓从底向上、沿口再向内，做出真实器皿的口沿和内壁。
  function lathe(x,y,z,profile,c,m='g',n=18,s=1){
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r*s,h*s)),n);
    form(g,x,y,z,c,m);
  }
  function vase(x,y,z,s=1,color=cream,flowers=false){
    lathe(x,y,z,[[0,0],[.046,0],[.075,.043],[.079,.104],[.064,.134],[.038,.153],[.034,.192],[.043,.196],[.031,.198],[.023,.151]],color,'g',16,s);
    pole(x,y+.01*s,z,.056*s,.008*s,brass,'k',.06*s,16);
    ring(x,y+.195*s,z,.038*s,.004*s,brass);
    const stem='#45573a';
    for(let j=0;j<6;j++){
      const t=2.4*j,h=.276+.086*(j%3)+.046*Math.sin(j),[u,v]=point(t,.107+.019*(j%3)),tip=[x+u*s,y+h*s,z+v*s];
      rod([x,y+.144*s,z],tip,.0034*s,stem,'m',.002*s,5);
      for(let k=0;k<2;k++){
        const f=.44+.226*k,[dx,dz]=point(t+.8*k-.38,.039);
        bead(x+(f*u+dx)*s,y+(.18+(h-.168)*f)*s,z+(f*v+dz)*s,.067*s,.014*s,.024*s,
          ['#486948','#427551','#769555','#5a844a'][(j+k)%4],'m',.13,-t+(k-.5)*.784,.6,6);
      }
      if(flowers){
        for(let k=0;k<5;k++){
          const [dx,dz]=point(1.2566*k,.026*s);
          bead(tip[0]+dx,tip[1],tip[2]+dz,.024*s,.019*s,.03*s,j%2?'#efb48d':milk,'m',.4,-1.2566*k,0,6);
        }
        bead(...tip,.02*s,.024*s,.02*s,'#e5aa46','m',0,0,0,6);
      }
    }
  }
  function book(x,y,z,w,d,h,c){
    b(x,y+h/2,z,w-.003,h-.005,d-.012,white);
    for(const a of [0,h-.002])b(x,y+a+.001,z,w,.0024,d,c);
    b(x,y+h/2,z+d/2-.003,w,h,.007,c);
    b(x-.12*w,y+h/2,z+d/2+.001,w*.52,h*.145,.003,cream);
    b(x+w*.356,y+h/2,z+d/2+.001,w*.023,h*.72,.003,brass);
  }
  function cup(x,y,z,s=1,c=white){
    lathe(x,y,z,[[0,0],[.034,0],[.043,.056],[.046,.068],[.041,.069],[.038,.048],[0,.046]],c,'g',14,s);
    pole(x,y+.056*s,z,.04*s,.002*s,'#632e1b','g',.04*s,14);
    ring(x+.048*s,y+.036*s,z,.019*s,.005*s,c,'g',0,0,0,tau,14);
  }
  function plate(x,y,z,r,c=milk){
    lathe(x,y,z,[[0,0],[.62,0],[.97,.091],[1,.142],[.95,.15],[.71,.099],[.57,.077],[0,.079]],c,'g',20,r);
    ring(x,y+.131*r,z,r*.943,r*.014,brass,'k',pi/2,0,0,tau,20);
  }
  function feet(dx,z0,z1,h,dd=.024){
    for(const sign of [-1,1])for(const z of [z0,z1]){
      const a=[sign*dx,.007,z],t=[sign*(dx-dd),h,z+(z===z0?dd:-dd)];
      rod(a,t,ming?.022:.014,simple||luxe?dark:timber,grain,ming?.025:.028,8);
      rod(a,[a[0]-.005*sign,.047,z+dd*.166*(z===z0?1:-1)],ming?.023:.016,brass,'k',ming?.023:.019,8);
    }
  }
  function ribs(x,y,z,w,h,c,n=14){
    for(let i=0;i<n;i++)b(x+w*((i+.5)/n-.5),y,z,w*.672/n,h,.014,c,'w');
  }
  function pillow(x,y,z,w,h,c,roll=0,mark=0){
    // 超椭圆软包，边缘收针，中间鼓起。把压线跟随枕芯一起转动。
    const q=new T.Quaternion().setFromEuler(new T.Euler(-.198,0,roll)),at=new T.Vector3(x,y,z);
    const pt=(u,v,d=0)=>new T.Vector3(u*w*.5,v*h*.5,d+.01*(1-u*u)*(1-v*v)).applyQuaternion(q).add(at).toArray();
    const g=new T.SphereGeometry(1,16,10),a=g.attributes.position;
    const round=u=>Math.sign(u)*Math.pow(Math.abs(u),.409);
    for(let i=0;i<a.count;i++){
      const u=round(a.getX(i)),v=round(a.getY(i));
      a.setXYZ(i,u*w*.5*(.929+.094*v*v),v*h*.5*(.942+.077*u*u),a.getZ(i)*w*.266);
    }
    g.computeVertexNormals();
    form(g,x,y,z,c,textile,-.198,0,roll);
    if(mark)for(const v of [-.61,-.48,-.36]){
      for(let i=0;i<9;i++){
        const p=u=>pt(u,v,w*.266*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u),4.889)-Math.pow(Math.abs(v),4.889))));
        rod(p(-.894+i*.198),p(-.894+(i+1)*.198),.0047,mark,'f',.0047,4);
      }
    }
  }
  return {cream,fabric,deep,red,timber,dark,leaf,brass,grain,textile,p,luxe,ming,wood,simple,
    b,bead,rod,pole,ring,lathe,vase,book,cup,plate,feet,ribs,pillow};
}

function sofa(K,sty,w,d){
  const {cream,fabric,deep,red,timber,dark,leaf,brass,textile,ming,wood,luxe,simple,b,bead,rod,feet,pillow}=work(K,sty);
  const half=w/2,inner=w-.271,n=luxe||w<2.14?2:3;
  feet(half-.132,.107,d-.101,.182);
  b(0,.17,d*.489,w-.118,.108,d-.132,wood||ming?timber:dark,'w',.031);
  b(0,.217,d*.491,w-.096,.019,d-.104,brass,'k',.008);
  b(0,.271,d*.496,w-.045,.117,d-.041,ming?timber:deep,ming?'w':textile,.039);
  if(ming||wood){
    for(const s of [-1,1]){
      for(const z of [.058,d-.072])b(s*(half-.059),.352,z,.063,.584,.066,timber,'w',.014);
      b(s*(half-.059),.626,d*.493,.107,.064,d-.027,timber,'w',.024);
      for(let i=0;i<5;i++)b(s*(half-.059),.466,.174+i*.123,.023,.269,.031,timber,'w');
    }
    b(0,.827,.061,w-.023,.074,.085,timber,'w',.021);
    for(let i=-8;i<=8;i++)b((w-.316)*i/16,.589,.064,.033,.474,.047,timber,'w');
  }else{
    b(0,.552,.118,w-.093,.579,.185,deep,textile,.081,-.083);
    for(const s of [-1,1]){
      const x=s*(half-.087);
      b(x,.444,d*.488,.173,.454,d-.039,deep,textile,.083);
      b(x,.624,d*.494,.175,.127,d-.035,fabric,textile,.059);
      b(x,.56,d-.018,.089,.004,.006,brass,'k');
    }
  }
  for(let i=0;i<n;i++){
    const x=inner*((i+.5)/n-.5),u=inner/n;
    b(x,.392,.486,u-.008,.182,d-.109,fabric,textile,.077);
    b(x,.433,d-.014,u-.109,.007,.008,cream,'f');
    const k=simple&&i%2?cream:fabric;
    b(x,.68,.205,u-.009,.493,.222,k,textile,.097,-.17);
    for(let j=-1;j<=1;j++)bead(x+u*j*.222,.689,.316,.015,.016,.009,deep,textile);
  }
  for(let side of [-1,1]){
    pillow(side*(half-.396),.656,.433,.396,.365,side<0?red:cream,-.135*side,side<0?white:deep);
    if(luxe||wood)pillow(side*(half-.623),.584,.517,.31,.249,side<0?cream:leaf,.083*side,0);
  }
  const tx=half-.366;
  if(!ming){
    // 折下的毛毯顺着座垫边沿，布边留流苏。
    const col=wood?'#a57645':simple?'#ab623c':'#dec398';
    for(let i=-5;i<=5;i++){
      const x=tx+i*.0281,z=d+.006+.006*Math.cos(i*2.4);
      b(x,.489+.003*Math.sin(i),d-.152,.029,.014,.307,col,'f');
      b(x,.376,z,.029,.234,.014,col,'f');
      for(const y of [.306,.324])b(x,y,z+.0083,.029,.007,.004,cream,'f');
      rod([x,.266,z],[x-.007,.221+.009*Math.cos(i),z+.021],.004,cream,'f',.003,4);
    }
  }
}

function coffee(K,sty,w,d){
  rug(K,sty,w,d);
  const {cream,fabric,deep,timber,dark,brass,grain,luxe,ming,wood,simple,b,pole,lathe,ring,ribs,feet,plate,cup,book,vase}=work(K,sty);
  const y=.409;
  if(luxe){
    for(const [x,z,r,h] of [[-w*.161,d*.46,d*.562,y],[w*.278,d*.612,d*.373,y-.106]]){
      pole(x,.019,z,r*.691,.034,brass,'k',r*.69,28);
      pole(x,.049,z,r*.454,h-.103,dark,'w',r*.497,28);
      for(let i=0;i<29;i++){
        const [u,v]=point(i*tau/29,r*.467);
        pole(x+u,.059,z+v,.008,h-.109,i%5?timber:brass,'w',.01,5);
      }
      pole(x,h-.074,z,r*.864,.042,brass,'k',r*.974,32);
      pole(x,h-.044,z,r,.044,milk,'mb',r,36);
      ring(x,h-.031,z,r,.006,brass,'k',pi/2,0,0,tau,36);
    }
    book(.302,.304,.32,.217,.15,.036,'#5d847e');
    cup(.282,.341,.302,.86);
  }else{
    feet(w*.42,.064,d-.064,.382);
    b(0,.157,d*.49,w-.102,.031,d-.098,timber,'w',.011);
    book(w*.211,.173,d*.51,.261,.205,.04,deep);
    book(w*.233,.214,d*.481,.246,.192,.023,cream);
    b(0,y-.066,d/2,w-.068,.056,d-.068,dark,'w',.012);
    b(0,y-.026,d/2,w,.052,d,wood||ming?timber:cream,grain,.023);
    book(.288,y,.234,.23,.175,.036,deep);
    book(.276,y+.036,.217,.219,.161,.026,cream);
    cup(.308,y,.415,.92,white);
  }
  const tx=-w*.168;
  pole(tx,y,.283,.187,.014,dark,'w',.192,24);
  ring(tx,y+.016,.283,.189,.005,brass);
  vase(tx-.031,y+.014,.203,.795,ming?'#527378':cream,true);
  cup(tx-.091,y+.014,.349,.78,ming?'#899b94':white);
  plate(tx+.078,y+.014,.341,.061,cream);
  pole(tx+.078,y+.024,.341,.037,.014,'#c57a38','m',.036,9);
}

function media(K,sty,w,d){
  const {cream,deep,red,timber,dark,brass,grain,luxe,wood,ming,b,pole,feet,ribs,vase,book}=work(K,sty);
  const top={modern:.48,wood:.55,chinese:.62,luxe:.54}[sty],mid=top-.225;
  feet(w*.454,.052,d-.061,top-.337);
  b(0,mid,d/2,w-.015,.36,d-.04,dark,'w',.022);
  for(let i of [-1,1]){
    const x=i*w*.331;
    b(x,mid,d-.012,w*.331-.014,.334,.044,wood||ming?timber:luxe?deep:cream,grain,.01);
    if(!wood)ribs(x,mid,d+.012,w*.311,.312,ming?timber:luxe?deep:cream,22);
    b(x,mid+.047,d+.031,.154,.013,.026,brass,'k');
    b(x,mid+.001,d+.021,w*.288,.005,.007,dark);
  }
  b(0,mid,d-.012,w*.33,.019,.06,timber,'w');
  b(0,mid+.081,d+.006,w*.256,.082,.035,ink,'m');
  for(let i=0;i<5;i++)b(.055+i*.014,mid+.099,d+.025,.006,.005,.005,i%2?'#d0aa42':'#2dbcb8');
  for(let j=0;j<7;j++)b((j-3)*.06,mid-.088,d+.006,.056,.122,.045,novels[j],'w');
  b(0,top-.048,d/2,w,.018,d,brass,'k');
  b(0,top-.019,d/2,w+.02,.038,d+.019,luxe?milk:wood||ming?timber:cream,luxe?'mb':grain,.016);
  book(w*.267,top,.198,.275,.205,.036,deep);
  book(w*.255,top+.036,.187,.236,.198,.021,cream);
  vase(w*.413,top,.214,.813,ming?'#719682':timber);
  // 左侧留出游戏机、手柄和墙挂电视的安装区。
}


function dining(K,sty,w,d){
  const kit=work(K,sty),{cream,fabric,deep,timber,dark,brass,grain,ming,luxe,wood,simple,b,rod,bead,pole,lathe,plate,ring,cup,vase}=kit;
  const y=.769;
  if(luxe||simple){
    for(let i of [-1,1]){
      const x=i*w*.254;
      pole(x,.014,d*.5,.163,.036,brass,'k',.146,16);
      pole(x,.05,d*.5,.093,.639,dark,'g',.131,24);
      for(let j=0;j<16;j++){
        const [u,v]=point(tau*j/16,.088);
        rod([x+u,.072,d*.5+v],[x+u*1.48,.699,d*.5+v*1.48],.008,brass,'k',.012,5);
      }
    }
  }else{
    kit.feet(w*.417,.081,d-.081,.725);
    for(const v of [.079,d-.079])b(0,.671,v,w*.803,.073,.045,timber,'w');
  }
  b(0,.693,d/2,w-.084,.064,d-.072,dark,grain,.028);
  b(0,.72,d/2,w-.021,.022,d-.019,brass,'k',.009);
  b(0,y-.022,d/2,w,.044,d,luxe?milk:ming||wood?timber:cream,luxe?'mb':grain,.02);
  b(0,y+.002,d/2,.167,.004,d-.022,luxe?deep:ming?'#aa3924':'#748074','f');
  vase(0,y+.004,d/2,.797,ming?'#568392':luxe?white:cream,true);
  for(let v of [d*.19,d*.82]){
    pole(0,y+.004,v,.033,.069,white,'g',.033,10);
    pole(0,y+.073,v,.033,.016,brass,'k',.019,12);
  }
  const xs=w<1.135?[0]:[-w*.249,w*.249];
  for(let x of xs)for(let s of [-1,1]){
    const cz=d*.5+s*(d*.5+.146),z=d*.5+s*(d*.5-.186);
    // 座椅有外撇脚、分开的木背框与软垫。中式用弧形圈背和横枨。
    for(const i of [-1,1])for(const j of [-1,1]){
      const px=x+i*.178,pz=cz+j*.173,ax=x+i*.15,az=cz+j*.142;
      rod([px,.014,pz],[ax,.466,az],.012,simple||luxe?dark:timber,grain,.022,8);
      rod([px,.009,pz],[px-i*.003,.056,pz-j*.003],.014,brass,'k',.015,7);
      if(j===s)rod([ax,.346,az],[x+i*.182,.858,cz+s*.219],.014,ming||wood?timber:brass,'w',.014,8);
    }
    b(x,.404,cz,.422,.053,.401,dark,'w',.025);
    b(x,.457,cz,.443,.082,.421,ming?'#993f31':fabric,'f',.039);
    if(ming||wood){
      const p=t=>[x+.221*Math.sin(t),.763+.114*Math.cos(t),cz+s*(.024+.187*Math.cos(t))];
      for(let j=0;j<12;j++)rod(p(-1.73+j*.288),p(-1.73+(j+1)*.288),.023,timber,'w',.023,7);
      for(let j=-2;j<=2;j++){
        const t=j*.273;
        rod([x+.19*Math.sin(t),.423,cz+s*.164],p(t),.013,timber,'w',.015,6);
      }
      b(x,.282,cz-s*.162,.345,.022,.021,timber,'w');
    }else{
      b(x,.73,cz+s*.18,.432,.377,.094,deep,'v',.047,s*.153);
      b(x,.733,cz+s*.158,.382,.316,.104,fabric,'v',.052,s*.153);
      b(x,.654,cz+s*.222,.31,.013,.018,brass,'k');
    }
    b(x,y+.002,z,.419,.004,.31,wood||ming?cream:deep,'f');
    plate(x,y+.005,z,.125,milk);
    plate(x,y+.018,z,.087,ming?'#7b9da4':luxe?cream:'#d9d5be');
    b(x,y+.041,z,.099,.023,.049,ming?deep:fabric,'f',.01,0,.17*s);
    b(x,y+.054,z,.016,.005,.054,brass,'k',0,0,.17*s);
    for(const dx of [.153,.173])rod([x+s*dx,y+.012,z-.096],[x+s*dx,y+.012,z+.096],.0045,timber,'w',.003,6);
    if(luxe||simple){
      const u=x-s*.139,v=z-s*.108;
      pole(u,y+.004,v,.032,.004,brass,'k',.02,10);
      pole(u,y+.008,v,.003,.077,'#adbcbb','g',.003,6);
      lathe(u,y+.081,v,[[0,.001],[.028,.011],[.035,.036],[.029,.067],[.026,.067],[.031,.036],[.024,.013],[0,.003]],'#af9895','gl',10);
      pole(u,y+.094,v,.021,.026,'#9b3a49','g',.03,12);
    }else cup(x-s*.137,y+.005,z-s*.067,.775,ming?'#8ca89d':white);
  }
}


function rug(K,style,w,d){
  const {cream,deep,leaf,timber,red,brass,wood,ming,luxe,b}=work(K,style);
  const width=2.28,depth=1.386,z=d/2+.027;
  const color=ming?'#b89064':luxe?'#c4ad90':wood?'#b6ad84':'#acaca3',line=ming?'#63352b':luxe?'#7e7058':deep;
  b(0,.0124,z,width,.009,depth,color,'f');
  function edge(a,size,c){
    const u=width/2-a,v=depth/2-a;
    for(const k of [-1,1]){
      b(k*u,.018,z,size,.0015,v*2+size,c,'f');
      b(0,.018,z+k*v,u*2-size,.0015,size,c,'f');
    }
  }
  edge(.028,.012,line);edge(.045,.006,cream);edge(.099,.013,cream);edge(.12,.007,line);
  for(let i=-1;i<=1;i+=2){
    for(let j=-12;j<=12;j++){
      const x=width*.5*i;
      b(x+.017*i,.014,z+j*.053,.049,.006,.022,cream,'f');
    }
    for(let k=-15;k<=15;k++){
      b(k*.064,.019,z+i*(depth*.5-.072),.021,.002,.021,k%2?cream:line,'f',0,0,pi/4);
    }
    for(let j=-1;j<=1;j+=2){
      const x=i*.871,v=z+j*.412;
      for(let t of [.08,.136])b(x,t<.1?.021:.0185,v,t,.001+t*.015,t,t<.1?cream:line,'f',0,0,pi/4);
    }
  }
  // 地毯边压线的厚度不随房间方向改变。
}
function nightstand(K,sty,w,d){
  const {cream,deep,timber,dark,brass,grain,ming,luxe,wood,b,feet,book,ring,pole,lathe,bead}=work(K,sty);
  const y=.538;
  feet(w*.384,.051,d-.051,.165);
  b(0,.322,d*.489,w-.015,.353,d-.018,dark,'w',.014);
  for(let i of [0,1]){
    const h=.238+.171*i;
    b(0,h,d-.014,w-.029,.159,.043,ming||wood?timber:luxe?deep:cream,grain,.013);
    b(0,h+.006,d+.017,.116,.012,.017,brass,'k');
    for(let s of [-1,1])b(s*.047,h+.006,d+.012,.009,.011,.019,brass,'k');
  }
  b(0,.492,d/2,w,.016,d,brass,'k');
  b(0,y-.019,d*.5,w+.007,.038,d,luxe?milk:wood||ming?timber:cream,luxe?'mb':grain,.015);
  book(w*.15,y,d*.718,.202,.126,.024,deep);
  book(w*.115,y+.024,d*.715,.177,.116,.018,cream);
  const x=-.08,z=.131;
  pole(x,y,z,.085,.02,dark,'w',.075,22);
  pole(x,y+.02,z,.059,.015,brass,'k',.049,20);
  if(wood||luxe){
    lathe(x,y+.032,z,[[.044,0],[.069,.043],[.063,.081],[.031,.132],[.013,.18]],wood?'#7b957e':'#296263','g');
  }
  pole(x,y+.028,z,.011,.258,brass,'k',.009,10);
  if(luxe){
    bead(x,.859,z,.106,.102,.106,white,'e',0,0,0,14);
    ring(x,.859,z,.136,.0065,brass,'k',0,.32,0,tau,30);
  }else{
    pole(x,.756,z,.124,.144,cream,'e',.088,ming?8:20);
    for(const h of [.756,.896])ring(x,h,z,h<.8?.125:.09,.004,brass);
    if(ming)for(let j=0;j<8;j++){
      const [u,v]=point(j*pi/4,.126);
      kitRod(x+u,z+v,u,v);
    }
    function kitRod(x,t,u,v){b(x-u*.12,.825,t-v*.12,.008,.14,.008,timber,'w',0,-v*2,0,u*2);}
  }
}
function wardrobe(K,sty,w,d){
  const {cream,fabric,deep,red,timber,dark,leaf,brass,grain,luxe,ming,wood,simple,b,bead,rod,ring,pole,book,vase,ribs}=work(K,sty);
  const cols=Math.max(3,Math.round(w/.47)),bay=(w-.052)/cols,face=ming||wood?timber:luxe?'#8d765c':cream;
  const y=2.216;
  b(0,.055,d*.467,w-.071,.107,d-.076,dark,'w');
  b(0,1.121,.029,w-.012,2.128,.049,dark,'w');
  b(0,.123,d*.5,w,.058,d,timber,'w');b(0,.104,d-.001,w-.032,.009,.005,brass,'k');
  b(0,y-.042,d*.5,w,.082,d,timber,'w',.011);
  b(0,y-.011,d-.006,w,.014,.023,brass,'k');
  for(let j=0;j<=cols;j++)b((j-cols*.5)*bay,1.129,d*.5-.009,.031,2.128,d-.019,dark,'w');
  for(let j=0;j<cols;j++){
    const x=(j+.5-cols*.5)*bay;
    if(j!==cols-1){
      const front=ming||wood?timber:luxe?j===0?dark:face:cream;
      b(x,1.162,d-.02,bay-.008,2.012,.043,front,grain,.011);
      if(ming||luxe||j===0){
        for(let i of [-1,1]){
          b(x+i*(bay*.5-.034),1.162,d+.009,.014,1.963,.019,brass,'k');
          b(x,1.162+i*.971,d+.009,bay-.054,.019,.019,brass,'k');
        }
        if(ming||wood)ribs(x,1.864,d+.01,bay-.117,.397,dark,9);
        if(luxe&&j===0)ribs(x,1.162,d+.008,bay-.106,1.908,'#493f39',16);
      }
      const handle=x+(j%2?-1:1)*(bay/2-.059);
      b(handle,1.033,d+.037,.014,luxe?.624:.357,.018,brass,'k');
      for(const i of [-1,1])b(handle,1.033+i*(luxe?.277:.156),d+.023,.015,.014,.038,brass,'k');
      if(ming)ring(handle,1.2,d+.05,.038,.006,brass,'k',0);
      continue;
    }
    b(x,1.142,.063,bay-.016,1.996,.037,timber,'w');
    for(const h of [.474,1.696,2.112]){b(x,h,d*.5,bay,.035,d-.039,timber,'w');b(x,h-.024,d-.079,bay-.059,.009,.029,cream,'e');}
    for(let h of [.246,.398]){
      b(x,h,d*.667,bay-.058,.129,d*.543,luxe?cream:deep,'f',.023);
      b(x,h,d*.945,.108,.048,.006,timber,'w');
      b(x,h,d*.951,.064,.019,.008,cream);
    }
    // 右侧开格可看见挂衣杆、衣架、肩线、领口和整齐叠放的包袋。
    rod([x,.0+1.627,.116],[x,1.627,d-.076],.011,brass,'k');
    for(let i=0;i<3;i++){
      const z=.163+i*.147,c=[deep,red,cream][i],width=Math.min(bay*.824,.346);
      ring(x,1.598,z,.035,.004,brass,'k',0,0,0,tau,12);
      for(let a of [-1,1]){
        rod([x,1.558,z],[x+width*.47*a,1.46,z],.011,timber,'w');
        b(x+a*width*.417,1.296,z,.078,.394,.095,c,'f',.025,0,0,a*.154);
      }
      b(x,1.116,z,width*.784,.748,.103,c,'f',.033);
      for(let a of [-1,1])b(x+.029*a,1.454,z+.054,.042,.092,.014,a>0?dark:timber,'f',0,0,0,-a*.491);
      b(x,1.066,z+.054,.009,.657,.006,brass,'w');
      for(let k=0;k<5;k++)bead(x,1.348-.118*k,z+.06,.005,.005,.005,cream,'m',0,0,0,6);
    }
    b(x,1.817,d*.63,bay-.079,.187,.194,deep,'w',.023);
    b(x,1.92,d*.63,bay-.066,.027,.199,brass,'k',.007);
    b(x,1.821,d*.63+.099,.11,.043,.007,white);
  }
}
function bedroomKit(K,sty,w,d){
  const {cream,fabric,deep,red,timber,dark,leaf,brass,luxe,ming,wood,b}=work(K,sty);
  K.bedding({w,l:d,h:.514,head:ming||wood?timber:luxe?deep:'#535e67',sheet:luxe?'#dfd7ca':wood?'#d8d7b8':ming?'#dfc795':'#bfc8cb',turn:luxe?'#446b70':ming?'#9b3c29':wood?'#57725b':'#385370'});
  for(let sign of [-1,1]){
    b(sign*w*.494,.817,.192,.016,.881,.017,brass,'k');
    b(sign*w*.446,1.184,.243,.052,.066,.007,brass,'k',0,0,0,.785);
    for(let i=0;i<5;i++)b(sign*(w*.38-i*.051),1.187,.244,.019,.019,.006,brass,'k',0,0,0,.785);
  }
}
function shelf(K,sty,w,d){
  const {cream,deep,timber,dark,brass,grain,ming,luxe,b,rod,vase,ribs,book}=work(K,sty);
  const hw=w/2;
  b(0,.068,d*.47,w-.068,.116,d-.062,dark,'w');
  b(0,.99,.03,w,1.814,.059,timber,'w');
  for(let s of [-1,1])b(s*(hw-.018),.993,d/2,.036,1.824,d,timber,'w');
  for(const y of [.118,.53,.917,1.247,1.545,1.894]){
    b(0,y,d/2,w,.032,d,timber,'w');
    b(0,y,d,w,.016,.009,brass,'k');
    if(y>.53)b(0,y-.018,d-.071,w-.089,.005,.034,cream,'e');
  }
  b(-w*.12,1.213,d/2,.025,1.374,d-.035,timber,'w');
  b(w*.059,1.066,d/2,.019,.273,d-.019,timber,'w');
  for(const s of [-1,1]){
    const x=s*(w-.086)*.25;
    b(x,.319,d-.018,w*.5-.059,.372,.038,luxe?deep:dark,grain);
    if(!luxe)ribs(x,.319,d+.006,w*.5-.087,.337,timber,10);
    b(x-s*.118,.312,d+.02,.015,.081,.026,brass,'k');
  }
  function row(x,y,n,c){
    for(let i=0;i<n;i++){
      const h=.181+.062*Math.sin(i*3.83+2.9),z=d-.046+.011*Math.cos(i*1.92);
      b(x+i*.032,y+h/2,z-.084,.03,h,.168,novels[(i+c)%7],'m');
      b(x+i*.032,y+h*.798,z+.002,.023,.007,.005,cream);
      b(x+i*.032,y+h*.348,z+.002,.012,.039,.004,brass);
    }
  }
  row(-hw+.084,.546,7,4);row(-.047,.546,11,1);row(hw-.294,.933,7,4);row(-hw+.084,1.263,6,0);
  row(-.045,1.56,13,3);vase(-.261,.936,.18,.628,cream);
  book(.183,1.265,.198,.232,.16,.037,deep);
  book(.194,1.302,.195,.253,.184,.032,cream);
  b(-.254,1.69,.212,.224,.25,.031,brass,'k',0,-.151);b(-.254,1.692,.232,.196,.213,.015,milk,'pt',0,-.151);
}
function desk(K,sty,w,d){
  const {cream,deep,fabric,timber,dark,brass,grain,simple,luxe,wood,ming,b,rod,bead,pole,ring,book,cup}=work(K,sty);
  const y=.752,hw=w*.5;
  for(const side of [-1,1]){
    const x=side*(hw-.051);
    b(x,.041,d/2,.038,.042,d-.038,dark,'w');
    for(const z of [.058,d-.048])b(x,.384,z,.035,.699,.034,brass,'k');
  }
  b(0,.637,d*.169,w-.073,.178,.032,timber,'w');
  b(0,.681,d*.664,w-.148,.067,d*.609,deep,grain);
  b(0,.686,d-.002,.102,.016,.017,brass,'k');
  b(0,.731,d/2,w,.042,d,luxe?milk:timber,luxe?'mb':'w',.016);
  b(.012,.756,d*.54,w*.602,d*.012,d*.711,deep,'f',.003);
  // 书桌自带便携电脑，屏幕以海面、岛屿、云朵的色块点景。
  const x=-.021,z=.163;
  b(x,y+.022,z+.126,.394,.019,.267,smoke,'g',.008);
  b(x,y+.032,z+.089,.359,.005,.14,ink,'m');
  for(let j=0;j<5;j++)for(let k=0;k<12;k++)b(x+(k-5.5)*.0287,y+.036,z+.036+j*.026,.024,.004,.019,smoke);
  b(x,y+.032,z+.216,.126,.004,.057,'#6b787e');
  b(x,y+.154,z,.402,.258,.016,ink,'g',.006);
  b(x,y+.154,z+.01,.384,.237,.005,'#8fbbcf','g');
  b(x,y+.096,z+.014,.383,.12,.005,'#287c87','g');
  bead(x+.083,y+.214,z+.014,.029,.029,.007,'#ffce68');
  for(let j=0;j<5;j++)bead(x-.133+j*.047,y+.154,z+.019,.055,.012+.025*Math.abs(Math.cos(j*5.08)),.004,j%2?'#467e64':'#497482');
  for(let j=0;j<7;j++)b(x+.087+.041*Math.sin(j*6.95),y+.138-j*.013,z+.02,.041+.028*Math.cos(j),.002,.005,cream);
  book(hw-.149,y,.184,.223,.15,.025,novels[2]);book(hw-.136,y+.025,.19,.176,.147,.031,cream);
  cup(hw-.114,y,.414,1.12,ming?'#779281':cream);
  const ax=-hw+.091;
  pole(ax,y,.145,.077,.017,dark,'w',.074,16);
  rod([ax,y,.145],[ax-.028,1.173,.126],.009,brass,'k');
  rod([ax-.028,1.173,.126],[ax+.093,1.328,.221],.009,brass,'k');
  pole(ax+.093,1.23,.221,.092,.098,luxe?deep:brass,grain,.047,14);
  pole(ax+.093,1.226,.221,.084,.007,cream,'e');
  const cz=d+.302;
  pole(0,.049,cz,.024,.377,brass,'k',.029,12);
  for(let j=0;j<5;j++){
    const [u,v]=point(tau*j/5,.227);
    rod([0,.111,cz],[u,.059,cz+v],.016,dark,'g',.014);
    bead(u,.042,cz+v,.037,.036,.028,ink);
  }
  b(0,.413,cz,.431,.071,.411,dark,'g',.024);
  b(0,.466,cz,.448,.089,.429,fabric,'v',.044);
  for(let s of [-1,1])b(s*.18,.59,cz+.177,.023,.356,.027,brass,'k',0,.12);
  b(0,.767,cz+.187,.414,.374,.087,deep,'v',.043,.118);
  b(0,.767,cz+.157,.364,.297,.078,fabric,'v',.038,.118);
}


function kitchen(K,sty,w,d,{gaps=[]}={}){
  const kit=work(K,sty);
  const {cream,fabric,deep,red,timber,dark,brass,grain,luxe,wood,ming,b,bead,rod,pole,lathe,ring,book,vase,plate,ribs}=kit;
  const hw=w/2,gx=w*.241,sx=-w*.24,door=luxe?'#314446':wood||ming?timber:cream,top=ming?'#575a52':white,alloy=ming||luxe?brass:'#8d968f';
  const n=4,width=w/n;
  b(0,.081,.265,w-.054,.157,d-.086,dark,'w');
  b(0,.465,.283,w,.733,d-.037,dark,'w');
  b(0,.828,.296,w,.027,d,brass,'k');
  for(let i=0;i<n;i++){
    const x=width*(i+.5-n*.5);
    for(const [y,h] of (i===1||i===3?[[.247,.232],[.48,.214],[.701,.205]]:[[.464,.675]])){
      b(x,y,d-.027,width-.012,h,.039,door,grain,.009);
      b(x,y+h*.281,d+.003,width*.373,.018,.021,brass,'k');
      if(ming)for(let s of [-1,1])b(x+s*width*.411,y,d-.007,.017,h-.017,.011,dark,'w');
    }
  }
  b(0,.857,d*.5,w+.013,.057,d+.01,top,luxe?'mb':'g',.009);
  // 随窗台高裁切挡水墙、置物层板和吊柜。
  const cuts=[-hw,hw,...gaps.flatMap(g=>g.slice(0,2).map(x=>Math.max(-hw,Math.min(hw,x))))].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],e=cuts[i],x=(a+e)*.5,width=e-a;
    if(width<.01)continue;
    const win=gaps.find(([u,v])=>u<=x&&x<=v),limit=win?Math.max(.89,Math.min(1.49,win[2]-.025)):1.52;
    if(limit>.891)b(x,(.89+limit)*.5,.018,width,limit-.89,.032,top,luxe?'mb':'g');
    if(win||width<.16)continue;
    const end=Math.min(gx-.34,e),n=Math.ceil((end-a)/.49),d=end-a;
    if(d<.16)continue;
    b(a+d*.5,1.849,.114,d,.72,.212,timber,'w');
    for(let k=0;k<n;k++){
      const x=a+(k+.5)*d/n,w=d/n-.011;
      if(wood||k===0&&w>.31){
        for(let s of [-1,1])b(x+s*(w/2-.009),1.847,.254,.019,.719,.175,door,grain);
        for(let j=0;j<3;j++)b(x,1.509+.336*j,.212,w,.023,.25,door,grain);
        for(let j=-1;j<=1;j++)for(let t=0;t<2;t++){
          const u=x+j*w*.267,y=1.521+t*.336,r=Math.min(.047,.115*w),c=[cream,red,deep][j+1];
          pole(u,y,.278,r,.147,c,'g',r,12);pole(u,y+.146,.278,r+.004,.022,brass,'k',r,12);
          b(u,y+.084,.278+r,.047,.044,.005,white);
        }
      }else{
        b(x,1.848,.256,w,.717,.187,door,grain,.008);
        if(luxe||ming)ribs(x,1.861,.352,w-.043,.599,dark,10);
        b(x,1.534,.371,w*.38,.014,.019,brass,'k');
      }
    }
    b(a+d*.5,1.477,.244,d-.04,.016,.068,white,'e');
  }
  // 盆沿、分层珐琅水槽、抽拉式弯嘴和沥水架。
  b(sx,.893,.311,.514,.016,.38,alloy,'g',.008);
  b(sx,.901,.311,.462,.019,.329,'#556970','g',.009);
  b(sx,.913,.312,.409,.006,.283,'#859899','g');
  pole(sx,.916,.306,.042,.003,smoke,'g',.042,16);
  ring(sx,.921,.306,.031,.003,brass);
  for(let i=0;i<6;i++)b(sx-.203+i*.019,.931,.316,.008,.009,.34,alloy,'k');
  pole(sx,.889,.084,.019,.21,alloy,'k',.013,10);
  const arc=t=>[sx,1.093+Math.sin(t)*.093,.176-Math.cos(t)*.092];
  for(let i=0;i<10;i++)rod(arc(i*pi/10),arc((i+1)*pi/10),.012,alloy,'k',.012,8);
  pole(sx,1.039,.268,.018,.06,alloy,'k',.014,12);
  rod([sx,.94,.086],[sx+.077,.986,.091],.007,alloy,'k');
  const boardX=sx+.355;
  b(boardX,.898,.298,.176,.025,.328,timber,'w',.012);
  for(let j=0;j<4;j++)bead(boardX+.044*Math.sin(j*2.83),.947,.219+j*.052,.033,.033,.037,j%2?'#e44c2b':'#e7b52d');
  // 灶面、炉圈、珐琅锅、不锈钢把手和调料。
  b(gx,.896,.314,.61,.024,.436,ink,'g',.011);
  for(const a of [-1,1]){
    const x=gx+a*.149;
    pole(x,.909,.297,.108,.009,'#394045','g',.106,22);
    for(const r of [.091,.104])ring(x,.921,.297,r,.003,alloy,'k');
    pole(x,.911,.492,.017,.016,alloy,'k',.013,12);
  }
  const px=gx+.148;
  lathe(px,.915,.297,[[.056,0],[.091,.014],[.098,.114],[.105,.121],[.099,.125],[.089,.112]],ming?'#23545b':'#bc5032','g',20);
  pole(px,1.039,.297,.099,.021,white,'g',.069,22);pole(px,1.059,.297,.022,.023,ink,'g',.019,14);
  for(let s of [-1,1])b(px+.114*s,1.006,.297,.054,.019,.037,dark,'g',.008);
  for(let j=0;j<3;j++){
    const x=gx+.338,y=.886,z=.14+j*.143;
    pole(x,y,z,.045,.153,[cream,'#79452d','#66854d'][j],'g',.044,12);
    pole(x,y+.151,z,.047,.023,brass,'k',.041,12);
    b(x,y+.078,z+.044,.057,.058,.003,white);
  }
  vase(-hw+.105,.89,.328,.906,cream);
  const hood=ming||wood?timber:ink;
  b(gx,1.69,.25,.681,.138,.466,hood,'g',.018);
  b(gx,1.688,.485,.64,.094,.017,ink,'g');
  b(gx,1.646,.497,.64,.009,.008,alloy,'k');
  // 窗前的吸油烟机吊装到顶，排风管不在玻璃前悬空。
  b(gx,2.34,.128,.28,1.161,.222,alloy,'g',.017);
  b(gx,2.899,.151,.394,.078,.298,hood,'g',.009);
  for(const i of [-1,1])b(gx+i*.314,2.324,.351,.013,1.167,.013,alloy,'k');
  for(let j=0;j<6;j++)b(gx-.089+.034*j,1.697,.498,.018,.008,.006,j===1?white:'#7ba4aa');
  for(let i of [-1,1]){
    b(gx+i*.213,1.614,.381,.116,.016,.037,white,'e');
    for(let j=0;j<7;j++)b(gx+i*(.025+.037*j),1.611,.184,.024,.016,.212,smoke,'k');
  }
}

function vanity(K,sty,w,d){
  const {cream,deep,timber,dark,brass,grain,luxe,ming,wood,simple,b,bead,rod,ring,pole,lathe,feet,ribs}=work(K,sty);
  const u=w/2;
  if(wood||ming)feet(u-.061,.041,d-.043,.34);
  b(0,.542,d*.5,w,.498,d-.036,dark,'w',.012);
  for(const y of [.421,.665]){
    const c=ming||wood?timber:luxe?deep:cream;
    b(0,y,d-.015,w-.022,.222,.042,c,grain,.009);
    if(ming||luxe)ribs(0,y,d+.007,w-.041,.199,c,23);
    b(0,y+.034,d+.023,.154,.015,.018,brass,'k');
  }
  b(0,.804,d*.5,w+.023,.041,d+.013,luxe?milk:ming?smoke:cream,luxe?'mb':'g',.014);
  lathe(0,.825,d*.542,[[.065,0],[.116,.014],[.165,.071],[.181,.115],[.187,.129],[.176,.131],[.151,.079],[.113,.033],[.052,.025],[0,.025]],white,'g',24);
  ring(0,.954,d*.542,.184,.003,ming?'#396592':brass);
  pole(0,.851,d*.542,.022,.006,smoke,'k');
  pole(0,.82,.055,.017,.229,brass,'k',.014,12);
  b(0,1.049,.126,.029,.021,.161,brass,'k',.008);pole(0,1.017,.193,.014,.029,brass,'k');
  for(let s of [-1,1]){
    const x=s*(u-.059);
    pole(x,.826,.14,.037,.13,s>0?deep:cream,'g',.035,12);
    pole(x,.954,.14,.024,.021,brass,'k',.021,10);
    b(x,.982,.152,.016,.012,.041,brass,'k');
    b(x,.876,.175,.046,.038,.004,white);
  }
  // 镜子尺寸、曲线和现有反射平面一致，灯和收边在平面之外。
  if(wood){
    K.disc(0,1.5,.012,.297,.022,timber,'w');K.disc(0,1.5,.027,.269,.005,'#9bc1c4','g');
    ring(0,1.5,.027,.279,.007,white,'e',0,0,0,tau,36);
  }else if(luxe){
    const r=u-.05;
    b(0,1.375,.01,2*r,.55,.018,'#aac6d1','g');
    K.disc(0,1.65,.012,r,.014,'#aac6d1','g');
    for(let s of [-1,1])b(s*(r+.014),1.375,.012,.022,.553,.023,brass,'k');
    ring(0,1.65,.02,r+.014,.011,brass,'k',0,0,0,pi,28);
    ring(0,1.65,.021,r+.027,.005,cream,'e',0,0,0,pi,28);
    b(0,1.096,.017,2*r+.04,.012,.031,brass,'k');
  }else{
    const a=ming?w-.14:w,h=ming?.7:.75,y=ming?1.45:1.475;
    b(0,y,.009,a+.038,h+.046,.018,timber,'w');b(0,y,.02,a,h,.006,'#9fbfc8','g');
    b(0,y+h*.5+.019,.025,a+.057,.011,.027,white,'e');
    for(let s of [-1,1])b(s*a/2,y,.02,.018,h,.016,brass,'k');
  }
  // 右侧的壁挂巾杆与浴巾。
  b(u-.104,.653,d+.076,.196,.018,.022,brass,'k');
  for(const x of [u-.017,u-.193])b(x,.653,d+.044,.012,.018,.078,brass,'k');
  b(u-.107,.526,d+.092,.139,.281,.026,cream,'f',.01);
  for(let y of [.416,.435])b(u-.107,y,d+.106,.132,.005,.006,deep,'f');
}


// 为原有家电补上门缝、密封圈、面板、镀铬脚、指示灯与出风鳍片。
// 电视画面、滚筒、送风与机器人的运动仍由 decor_appl 管理。
function detailMachines(appl){
  const hook=(key,add)=>{
    const original=appl[key];
    appl[key]=(K,w,d,o)=>{original(K,w,d,o);add(work(K,'modern'),w,d,o||{});};
  };
  hook('fridge',({b,rod,bead},w,d)=>{
    b(0,1.084,d-.013,w-.013,.022,.006,smoke);
    for(let j=-3;j<=3;j++)b(j*.059,.071,d-.006,.042,.017,.013,smoke);
    for(let k=-1;k<=1;k++)b(k*.037,1.541,d-.003,.018,.008,.004,k?'#afd6d7':'#6bc2ac');
    b(-w*.29,1.669,d-.004,.091,.018,.012,smoke);
    b(-.136,1.219,d+.007,.128,.181,.012,'#e2ac78');
    b(-.136,1.224,d+.016,.107,.141,.009,white,'pt');
    bead(-.126,1.31,d+.021,.017,.017,.01,'#ad5836');
  });
  hook('washer',({b,bead,ring},w,d)=>{
    b(-.193,.781,d+.006,.153,.071,.013,'#b2b5b4','g',.006);
    b(-.193,.771,d+.016,.089,.009,.012,smoke);
    bead(-.008,.784,d+.009,.042,.042,.022,smoke,'g',0,0,0,16);
    b(-.007,.801,d+.031,.006,.017,.004,white);
    for(let k=0;k<5;k++)b(.16+.016*k,.779,d+.007,.007,.009,.004,'#edd7a1');
    ring(0,.4,d+.016,.172,.012,smoke,'g',0,0,0,tau,28);
    ring(0,.4,d+.016,.205,.006,white,'g',0,0,0,tau,28);
    b(0,.093,d-.015,w-.016,.01,.018,smoke);
  });
  hook('ac',({b},w,d)=>{
    b(0,2.283,d+.003,w-.043,.008,.007,'#a1afac');
    for(let i=-3;i<=3;i++)b(.101*i,2.206,d-.01,.006,.036,.041,smoke);
    b(w*.39,2.382,d+.004,.082,.039,.007,smoke,'g');
    for(let i of [-1,1])b(w*.39+i*.012,2.382,d+.009,.01,.014,.004,'#b2e4be');
  });
  hook('tv',({b})=>{
    b(0,.85,.049,.181,.016,.033,smoke,'g');
    b(.064,.851,.068,.017,.007,.006,'#db5832','g');
  });
  hook('console',({b},w,d,{base})=>{
    const x=-(w||1.7)*.5+.3,y=base?({modern:.48,wood:.55,chinese:.62,luxe:.54}[base]||.5):0;
    for(let i=0;i<9;i++)b(x-.124+i*.014,y+.026,.302,.005,.019,.006,smoke);
    b(x-.027,y+.051,.302,.214,.006,.005,ink);
    for(let i of [-1,1])b(x+.29+i*.02,y+.029,.214,.019,.009,.017,white);
  });
  hook('heater',({b,rod},w,d)=>{
    b(.054,1.733,.406,.139,.068,.018,smoke,'g',.008);
    for(let i of [-1,1])b(.059+i*.016,1.733,.419,.016,.022,.007,'#f4c789');
  });
  hook('vacuum',({b},w,d)=>{
    b(0,.086,.082,.213,.164,.121,ink,'g',.016);
    b(0,.121,.146,.047,.007,.006,'#76cda2');
  });
}


// 硬装沿已经裁过门窗的墙段布置，所有收口都位于墙面内 5 厘米，不会挡住电视和镜面。
export function trim(K,sty,w,h,wet){
  if(!K.form||w<.78||h<.78)return;
  const {b,timber,deep,cream,brass,ming,luxe,wood,ribs}=work(K,sty);
  if(wet){
    const n=Math.ceil(w/.687);
    for(let j=1;j<n;j++)b(w*(j/n-.5),h*.495,.014,.004,h-.062,.002,'#a59b91');
    if(luxe)for(let y=.6;y<h-.01;y+=.6)b(0,y,.014,w,.004,.002,'#c1afa4');
    if(w>1.24)for(let s of [-1,1]){
      const x=s*(w/2-.132);
      b(x,h*.506,.019,.248,h-.034,.015,deep,'g');
      ribs(x,h*.506,.029,.237,h-.064,luxe?'#514337':timber,8);
      b(x-.123*s,h*.51,.031,.012,h-.144,.013,cream,'e');
    }
    return;
  }
  if(w<1.54||h<1.91)return;
  const width=Math.min(.613,.166*w);
  for(let s of [-1,1]){
    const x=s*(w/2-width/2);
    b(x,h*.501,.027,width-.004,h-.036,.024,ming?'#51281b':wood?'#ac8056':luxe?'#57483e':'#444953','w');
    ribs(x,h*.502,.041,width-.041,h-.117,ming||wood?timber:luxe?'#826343':'#6a727a',Math.ceil(width/.038));
    b(x-s*(width/2-.014),h*.49,.045,.016,h-.127,.01,brass,'k');
    b(x-s*(width/2-.037),h*.49,.047,.009,h-.136,.009,cream,'e');
    for(let t of [-1,1])b(x,h*.509+t*(h*.34),.046,width-.009,.012,.015,brass,'k');
  }
  b(0,.068,.035,w,.105,.018,ming||wood?timber:deep,'w');
  b(0,.122,.044,w,.008,.01,brass,'k');
  if(h>2.24&&!ming){
    b(0,h-.053,.034,w-.024,.079,.033,wood?timber:deep,'w');
    b(0,h-.097,.042,w-.065,.011,.017,cream,'e');
  }
}


export function createCollections(furn,appl){
  detailMachines(appl);
  Object.assign(furn,{sofa,ctable:coffee,tvstand:media,dining,bed2:bedroomKit,bed1:bedroomKit,nightstand,wardrobe,desk,shelf,kitchen,vanity});
}
