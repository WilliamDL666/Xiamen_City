// 实拍特征：真率亭悬山绿瓦，千波亭四角与瓜形刹，渡月亭以轩窗框海岸，招凉亭取折扇形。
import {red,stone,chalk,ash,rail,wall,floorRect} from './shuzhuang_lane.js?v=1012';
const {PI,sin,cos}=Math;

function column(k,x,y,z,h=2.67,r=.168){
  const {q,fine,stop}=k;
  q.pole(x,y+h/2,z,r,h,red,.19,12,r*.938);
  for(const d of [y+.118,y+h-.127]){
    q.pole(x,d,z,r*1.28,.165,'#952b21',.198,12,r*1.198);
    fine.pole(x,d+.065,z,r*1.283,.04,'#c65533',.245,12);
    fine.pole(x,d-.087,z,r*1.293,.036,'#742020',.166,12);
  }
  stop(x,z,r*1.76,r*1.76,y-.2,y+h);
}
function tiles(k,x,z,h,w,d,up,angle,green){
  const {q,fine}=k,c=cos(angle),s=sin(angle);
  const pt=(u,y,v)=>[x+c*u+s*v,h+y,z-s*u+c*v];
  const corner=green?.479:.054,tile=green?'#17635d':'#675454',glaze=green?'#418c7f':'#a77855';
  const ridge=green?.71:0;
  for(let i=0;i<4;i++){
    const depth=i%2?w:d,span=i%2?d:w;
    const t=i*PI/2,co=cos(t),si=sin(t);
    const vtx=(u,v,y=0)=>{
      const X=(1-v)*span*u+(!i||i===2?ridge*u*v:0),Z=depth*(1-v)+(i%2?ridge*v:0);
      const Y=corner*u*u*u*u*(1-v)*(1-v)+up*(.74*v+.26*v*v);
      return pt(X*co+Z*si,Y+y,-X*si+Z*co);
    };
    const count=green?16:13;
    for(let j=0;j<count;j++){
      const a=j*2/count-1,b=(j+1)*2/count-1;
      const A=vtx(a,0),B=vtx(b,0),A0=vtx(a,0,-.174),B0=vtx(b,0,-.174);
      q.face([A,B,B0,A0],chalk,.217);
      q.face([A0,B0,pt(0,-.195,0)],'#efdfc7',.189);
      for(let m=0;m<3;m++){
        const v=m/3,end=(m+1)/3;
        const l=vtx(a,v),r=vtx(a,end);
        q.face([l,vtx(b,v),vtx(b,end),r],j%3===0?tile:green?'#27675e':'#71615a',.164);
        if(m<2||green){
          const left=vtx(a,v,.043),right=vtx(a,end,.043);
          for(const t of [-.018,.018])fine.face([left,right,vtx(a+t,end,.007),vtx(a+t,v,.007)],glaze,.19);
        }
      }
      fine.orb(A[0],A[1]-.007,A[2],.063,.062,.066,glaze,.232);
    }
    let last=vtx(-1,0,.036);
    for(let m=1;m<=5;m++){
      const next=vtx(-1,m/5,.053);
      q.beam(last,next,.119,green?'#b4a99a':'#937055',.206,.123);last=next;
    }
    if(green){
      let a=vtx(-1,0,.018);
      for(let j=1;j<=3;j++){
        const b=vtx(-1,-.036*j,.078*j);
        fine.beam(a,b,.093,ash,.173);a=b;
      }
    }
  }
  if(green){
    q.beam(pt(-.85,up+.124,0),pt(.85,up+.124,0),.198,ash,.191,.247);
    for(const s of [-1,1])q.beam(pt(.72*s,up+.119,0),pt(.981*s,up+.364,0),.13,ash,.183);
  }else{
    q.pole(x,h+up+.13,z,.13,.282,stone,.21);
    q.orb(x,h+up+.354,z,.176,.167,.176,red,.253,1);
    for(let i=0;i<7;i++)fine.orb(x+.105*cos(i*.898),h+up+.354,z+.105*sin(i*.898),.075,.147,.075,'#c75136',.272);
    fine.pole(x,h+up+.531,z,.033,.097,'#89452f',.195,6);
  }
}
function light(k,x,y,z){
  const {q,fine}=k;
  q.pole(x,y,z,.227,.101,'#744632',.23);
  q.orb(x,y-.133,z,.178,.122,.178,'#ffe6ab','#ffdb81',1);
  fine.pole(x,y-.257,z,.098,.043,'#82573a',.211);
}
function ring(k,x,y,z,yaw){
  const {fine}=k;
  for(let j=0;j<18;j++){
    const p=j=>[x+.346*cos(j*PI/9)*cos(yaw),y+.344*sin(j*PI/9),z-.346*cos(j*PI/9)*sin(yaw)];
    fine.beam(p(j),p(j+1),.103,j%6<2?'#fff4dd':'#f06021',.274,.101);
  }
  fine.pole(x,y-.219,z,.032,1.189,'#ad9a83',.183,6);
}
export function smallPavilion(k,x,z,h,angle=0,green=false){
  const {q,fine,sign,stop}=k;
  const c=cos(angle),s=sin(angle);
  const pt=(a,b)=>[x+a*c+b*s,z-a*s+b*c];
  const w=green?1.77:1.39,d=green?1.37:1.16;
  floorRect(k,x,z,h,2*w+.613,2*d+.58,angle,'#e8d7bc');
  for(const a of [-1,1])for(const b of [-1,1]){
    const [u,v]=pt(w*a,d*b);column(k,u,h,v,2.753,green?.147:.148);
    q.box(u,h+2.763,v,.434,.15,.434,chalk,.25,angle);
  }
  for(let j=0;j<2;j++)q.box(x,h+2.847+j*.145,z,w*2+.44+j*.325,.171,d*2+.397+j*.284,chalk,.23,angle);
  tiles(k,x,z,h+3.204,w+.746,d+.734,green?1.422:.968,angle,green);
  light(k,x,h+2.773,z);
  const [bx,bz]=pt(0,d+.24);
  sign(bx,h+2.681,bz,1.115,.283,green?'真 率':'千 波','',green?'#235951':'#faedd2',green?'#e6c082':'#7a3725',angle);
  if(green){
    q.pole(x,h+.336,z,.146,.655,'#a99c89',.212);
    q.pole(x,h+.697,z,.524,.109,'#e3d3b7',.225,16);
    stop(x,z,.895,.895,h-.1,h+.82);
    for(let i=0;i<3;i++){
      const [u,v]=pt(sin(i*PI*2/3)*.911,cos(i*PI*2/3)*.911);
      q.pole(u,h+.217,v,.166,.434,'#aca191',.165,9,.149);
      fine.pole(u,h+.45,v,.221,.071,stone,.225);
      stop(u,v,.315,.315,h-.1,h+.55);
    }
  }
}
// 半圆铺地的平屋顶，外圈有窄瓦檐，沿桥保留贯通的通行带。
export function moon(k){
  const {q,fine,sign,stop}=k,x=-39,z=34.2,h=2.43;
  const wallX=x+1.31,r=2.908,base=h+3.19;
  const P=(a,d,v)=>[wallX-sin(a)*d,base+v,z-cos(a)*d];
  for(let i=0;i<30;i++){
    const a=i*PI/30,b=(i+1)*PI/30;
    const center=P(0,0,.177),A=P(a,r,.177),B=P(b,r,.177),C=P(b,r+.332,-.119),D=P(a,r+.332,-.119);
    q.face([center,A,B],'#af8761',.194);
    q.face([A,B,C,D],i%3?'#555e58':'#68756a',.161);
    q.face([C,D,P(a,r+.332,-.285),P(b,r+.332,-.285)],stone,.193);
    q.face([P(0,0,-.285),P(a,r+.332,-.285),P(b,r+.332,-.285)],chalk,.212);
    q.beam(A,B,.095,'#958166',.16,.227);
    fine.beam(A,D,.064,'#939287',.158,.043);
    fine.beam(P((a+b)/2,r,.176),P((a+b)/2,r+.332,-.119),.058,'#8f8d7b',.19,.062);
  }
  q.box(wallX,base+.21,z,.125,.214,2*r,'#9a8065',.168);
  q.beam([wallX,base+.178,z-r],[wallX,base+.178,z+r],.098,'#776554',.171);
  q.face([P(0,r,.17),P(PI,r,.17),[wallX+.33,base-.11,z+r],[wallX+.33,base-.11,z-r]],'#61716a',.205);
  q.box(wallX+.13,base-.181,z,.413,.201,r*2+.127,stone,.238);
  for(let j=-20;j<=20;j++)fine.beam([wallX,base+.175,z+.144*j],[wallX+.329,base-.11,z+.144*j],.039,'#928b78',.164);
  q.box(wallX,h+.423,z,.228,.846,r*2-.263,stone,.235);
  q.box(wallX,h+2.67,z,.228,.682,r*2-.263,stone,.219);
  q.box(wallX-.131,h+.844,z,.47,.091,3.258,'#decab1',.224);
  stop(wallX,z,.267,2*r-.302,h-.5,h+3.1);
  for(const s of [-1,1]){
    q.box(wallX,h+1.588,z+s*2.254,.23,1.606,1.005,stone,.21);
    fine.box(wallX-.023,h+1.599,z+s*1.737,.289,1.536,.083,'#e3d5c1',.19);
    fine.box(wallX-.133,h+1.613,z+s*2.103,.052,1.736,.344,'#c5ac88',.21);
    const letters=s>0?'长桥支海三千丈':'明月浮空十二栏';
    for(let j=0;j<letters.length;j++)sign(wallX-.167,h+2.236-.2*j,z+s*2.103,.235,.226,letters[j],'','#c5ac88','#922e1d',-PI/2);
  }
  sign(wallX-.129,h+2.617,z,1.615,.381,'渡   月','', '#b39570','#8d2c22',-PI/2);
  for(let j=0;j<4;j++){
    const a=(j+.26)*PI/3.52;
    const [u,,v]=P(a,r-.401,0);column(k,u,h,v,2.908,.147);
  }
  light(k,x-.198,h+2.903,z);
  ring(k,x-.425,h+.938,z-5.18,.3);
}
function archPanel(k,a,b,h){
  const {q,fine}=k;
  const p=(t,y)=>[a[0]*(1-t)+b[0]*t,h+y,a[1]*(1-t)+b[1]*t];
  const pt=t=>p(t,2.03+.471*Math.sqrt(Math.max(0,1-(2*t-1)**2)));
  for(let j=0;j<12;j++){
    const t=j/12,end=t+1/12;
    q.face([pt(t),pt(end),p(end,2.825),p(t,2.825)],'#e8dbc2',.219);
    fine.beam(pt(t),pt(end),.149,stone,.231,.084);
  }
}
export function fan(k){
  const {q,fine,stop,sign}=k,xc=-17,zc=65,h=2.524;
  const r=5.614,a0=-1.17,n=24;
  const pt=(a,d,v=0)=>[xc+sin(a)*d,h+v,zc+cos(a)*d];
  const origin=pt(0,0,3.106);
  for(let i=0;i<n;i++){
    const a=a0+i*1.768/n,b=a0+(i+1)*1.768/n;
    q.face([origin,pt(a,r,3.106),pt(b,r,3.106)],'#bda88d',.17);
    q.face([pt(0,0,2.842),pt(a,r,2.842),pt(b,r,2.842)],'#e6d7bc',.188);
    q.face([pt(a,r,3.106),pt(b,r,3.106),pt(b,r,2.842),pt(a,r,2.842)],stone,.212);
    q.beam(pt(a,r+.04,2.94),pt(b,r+.04,2.94),.112,ash,.163,.061);
  }
  const loc=(i,d=r-.467)=>{const [x,,z]=pt(a0+i*1.768/4,d);return [x,z,h];};
  for(let j=0;j<=4;j++){
    const [x,z]=loc(j);
    q.pole(x,h+1.428,z,.146,2.868,stone,.22,9,.139);
    fine.pole(x,h+2.012,z,.213,.182,chalk,.209,9,.235);
    stop(x,z,.24,.24,h-.1,h+2.87);
    if(j>0){
      archPanel(k,loc(j-1),loc(j),h);
      rail(k,[...loc(j-1,r-.144).slice(0,2),h+3.1],[...loc(j,r-.144).slice(0,2),h+3.1],'top',.59);
    }
  }
  for(const i of [0,4]){
    const [x,z]=loc(i,r);
    q.beam([xc,h+2.963,zc],[x,h+2.963,z],.147,stone,.2,.258);
    rail(k,[xc,zc,h+3.103],[x,z,h+3.103],'top',.586);
  }
  q.box(xc-.352,h+1.421,zc+1.202,2.991,2.85,.328,'#dac9ac',.194,-.265);
  wall(k,[xc-1.773,zc+.794,h],[xc+1.068,zc+1.61,h],.317,2.854);
  sign(xc-.402,h+2.284,zc+1.421,1.267,.378,'招   凉','','#847760','#ffcf9b',-.265);
  light(k,xc-1.128,h+2.8,zc+3.599);
}
