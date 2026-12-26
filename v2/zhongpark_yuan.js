// 南园醒狮球、竹林音乐亭、魁星亭与摩崖石刻。石刻文字及醒狮球的约 5 米球径参考
// https://lyzz.visitbeijing.com.cn/news/detail?id=12017
// https://www.sohu.com/a/526394123_404519
// https://www.sohu.com/a/331704231_100199564
import {roof} from './zhongpark_hall.js?v=1012';
const {PI,cos,sin,hypot}=Math,limestone='#eadfc7',edge='#c6b59b',gold='#fbd38a',bark='#59492b',patina='#3a7961';
function globe(k){
  const {q,fine}=k;
  k.pose(-545.86,-1825.18,.127); // 环形步道 OSM 1248809847，保留与地铁 3A 间的绿地
  const H=k.level(0,0)+.016;
  for(let j=0;j<42;j++){
    const ring=(i,d,y=0)=>{
      const a=i*PI/21,x=d*cos(a),z=d*sin(a);
      return [x,d<8?H+.252+y:k.level(x,z)+.135+y,z];
    };
    for(const [d,r] of [[7.25,9.36],[9.36,11.996]])q.face([ring(j,d),ring(j+1,d),ring(j+1,r),ring(j,r)],d<8?'#c8b299':j%2?'#d9c7ac':'#e0ceb6',.18);
    q.beam(ring(j,7.36,.155),ring(j+1,7.36,.155),.389,limestone,.196,.372);
    fine.beam(ring(j,7.249,.264),ring(j+1,7.249,.264),.188,'#ffda99',.98,.043);
  }
  k.rectangle(0,0,24.12,24.12,(u,v)=>{
    const r=hypot(u,v),y=k.land(-545.86+u*cos(.127)+v*sin(.127),-1825.18-u*sin(.127)+v*cos(.127))+.134;
    if(r>9.36&&r<11.998)return y;
    if(r<9.36&&r>7.25)return H+.252+(y-H-.252)*(r-7.25)/2.11;
  });
  q.pole(0,H-.447,0,7.442,1.24,'#9e8369',.17,42);
  q.pole(0,H+.236,0,7.222,.192,'#5baea7','#296568',42);
  for(let j=0;j<4;j++)q.pole(0,H+.542+j*.219,0,3.62-.221*j,.237,j%2?edge:limestone,.213,32);
  for(let j=0;j<8;j++){
    const t=PI*j/4;
    k.solid(5.75*cos(t),5.75*sin(t),3.541,3.546,H-2.2,H+3.9);
    for(let l=0;l<3;l++){
      const A=t+l*.109;
      const P=T=>[cos(A)*(3.36+3.103*T),H+.582+3.424*T*(1-T)-.221*T,sin(A)*(3.36+3.103*T)];
      for(let i=0;i<7;i++)fine.beam(P(i/7),P((i+1)/7),.036,'#dcf8ed',.497);
      fine.orb(...P(1),.248,.053,.244,'#bdebe6',.427);
    }
  }
  k.solid(0,0,8.894,8.894,H-2.4,H+8.61);
  q.orb(0,H+3.816,0,2.5,2.5,2.5,'#baa887',.256,3);
  // 低浮雕陆块，四面均随球面弯折。
  for(const [u,v,rx,ry] of [[.051,.241,.621,.373],[-.567,.366,.326,.25],[-.543,-.123,.266,.447],[.436,-.671,.241,.191],[1.986,.34,.683,.472],[2.645,-.372,.251,.543],[-2.61,.14,.419,.182],[-1.686,.18,.221,.191]]){
    const geo=(lat,lon)=>[2.517*cos(lat)*sin(lon),H+3.815+2.517*sin(lat),2.517*cos(lat)*cos(lon)];
    const P=(i,r)=>{const a=i*PI/9,l=r*(1+.192*sin(7*a+u));return geo(v+ry*l*sin(a),u+rx*l*cos(a));};
    for(let i=0;i<18;i++)for(let j=0;j<4;j++){
      const f=[P(i,j/4),P(i,(j+1)/4),P(i+1,(j+1)/4)];if(j)f.push(P(i+1,j/4));
      fine.face(f,'#decca5',.251);
    }
  }
  for(let j=0;j<4;j++){
    const t=j*PI/2;
    const P=(x,h,z)=>[x*cos(t)+z*sin(t),H+h,-x*sin(t)+z*cos(t)];
    q.orb(...P(0,1.584,1.914),.297,.446,.489,'#958672',.26,1,t);
    for(const s of [-1,1])for(let l=0;l<6;l++){
      const d=.196+l*.139;
      fine.beam(P(s*d,1.56+.24*d,1.685),P(s*(d+.131),1.75+.722*d,2.087-.083*d),.168,edge,.243,.129);
    }
  }
  const bronze='#ad6a32',mane='#814720';
  q.orb(0,H+6.417,-.071,.691,.299,.934,mane,.231,1);
  q.orb(0,H+6.958,.109,.561,.813,.526,bronze,.216,1);
  for(const s of [-1,1]){
    q.orb(s*.448,H+6.636,-.464,.397,.446,.619,bronze,.242,1);
    q.orb(s*.381,H+6.741,.56,.148,.434,.185,bronze,.238,1);
    q.orb(s*.375,H+6.373,.795,.205,.142,.322,bronze,.248,1);
    q.orb(s*.411,H+7.934,.34,.204,.239,.093,mane,.265,1);
  }
  q.orb(0,H+7.606,.369,.579,.552,.534,bronze,.211,2);
  for(let i=0;i<12;i++)fine.orb(.533*cos(i*PI/6),H+7.587+.551*sin(i*PI/6),.473,.202,.212,.152,mane,.215,1);
  for(const s of [-1,1]){
    fine.orb(s*.214,H+7.691,.855,.071,.063,.049,bark,.193,1);
    fine.orb(s*.135,H+7.463,.871,.172,.145,.152,'#d2994d',.275,1);
  }
  fine.orb(0,H+7.548,.971,.103,.062,.083,bark,.217,1);
  k.pose();
}
function pavilion(k,x,z,Y,R,n,layers){
  const {q,fine}=k;
  k.pose(x,z);
  const angle=2*PI/n,roof=layers>1?'#287453':'#5e7862';
  const P=(i,r,h)=>[r*sin((i+.5)*angle),Y+h,r*cos((i+.5)*angle)];
  q.pole(0,Y-.76,0,R*.86,1.535,edge,.188,n);
  q.pole(0,Y-.06,0,R*.899,.126,limestone,.237,n);
  k.flat(0,0,R*1.386,R*1.39,Y);
  for(let i=0;i<n;i++){
    const [u,h,v]=P(i,R*.703,0);
    q.pole(u,h+1.897,v,.19,3.796,limestone,.282,9,.176);
    q.pole(u,h+.23,v,.228,.477,edge,.243,9,.197);
    q.pole(u,h+3.55,v,.278,.311,edge,.239,9);
    k.solid(u,v,.39,.39,Y-.86,Y+3.8);
    q.beam(P(i,R*.703,3.72),P(i+1,R*.703,3.72),.264,'#d6cdc1',.343,.36);
    if((i+1)%(n/2)!==0){
      q.beam(P(i,R*.74,.481),P(i+1,R*.74,.481),.469,edge,.24,.118);
      for(let j=1;j<=2;j++){
        const [u,h,v]=P(i+j/3,R*.74*cos(angle/2),.234);
        q.box(u,h,v,.164,.464,.157,limestone,.22);
      }
    }
    fine.beam(P(i,R*.686,3.534),P(i+1,R*.686,3.534),.081,gold,.916,.059);
  }
  for(let j=0;j<layers;j++){
    const y=3.78+j*2.151,r=R*(1-j*.201),top=j===layers-1?0:r*.576;
    const e=j===layers-1?2.167:1.218;
    if(top){
      q.pole(0,Y+y+1.656,0,top,1.068,limestone,.249,n);
      for(let i=0;i<n;i++)for(let b=0;b<3;b++){
        const f=t=>P(i+t,top*cos(angle/2)/cos(angle*(t-.5))+.012,1.662+y);
        q.beam(f(.081+b*.295),f(.329+b*.295),.085,'#40605b','#d19b50',.57);
      }
    }
    for(let i=0;i<n;i++){
      const p=(u,t)=>{
        const s=1-t,d=r*s+top*t,[x,,z]=P(i,d,0),[X,,Z]=P(i+1,d,0);
        return [x+(X-x)*u,Y+y+e*t*t*.56+e*t*.44+.444*(2*u-1)**4*s*s,z+(Z-z)*u];
      };
      for(let a=0;a<7;a++){
        const u=a/7,v=(a+1)/7;
        for(let t=0;t<4;t++){
          const A=t/4,B=A+.25,F=[p(u,A),p(v,A),p(v,B)];
          if(B<1||top)F.push(p(u,B));
          q.face(F,t%2?roof:patina,.214);
          for(let b=0;b<2;b++)fine.beam(p(u+b/14,A),p(u+b/14,B),.058,b?'#75a379':'#91b892',.183);
        }
        q.beam(p(u,0),p(v,0),.161,limestone,.271,.219);
        if(j===0)q.face([p(u,0),p(v,0),[0,Y+y-.05,0]],limestone,.233);
      }
      for(let t=0;t<4;t++)q.beam(p(0,t/4),p(0,(t+1)/4),.166,limestone,.33);
      if(layers>1){
        const twig=t=>P(i,r+.433+.363*cos(PI*(t*1.556-1))*(1-t*.644),y+.466+t*.591+.34*sin(PI*(t*1.556-1)));
        q.beam(p(0,0),twig(0),.128,limestone,.328);
        for(let j=0;j<8;j++)q.beam(twig(j/8),twig((j+1)/8),.109,limestone,.339);
      }
    }
  }
  const h=Y+3.79+2.151*layers;
  q.pole(0,h+.475,0,.24,1.273,limestone,.201,8,.034);
  q.orb(0,h+.484,0,.222,.19,.22,gold,.39,1);
  k.pose();
}
function stone(k,x,z,w,h,a,label){
  const {q,fine}=k;
  k.pose(x,z,a);
  const H=k.level(0,0);
  // 岩体按横截面向上收尖，刻字处留一块同岩色的平整面，接缝直接共用顶点。
  const v=w*.305;
  const ring=[[-.16,.305],[.16,.305],[.351,.239],[.483,.104],[.491,-.128],[.289,-.341],[-.063,-.438],[-.423,-.297],[-.518,-.091],[-.434,.127],[-.351,.269]];
  const layers=[[-.226,.851],[.091,.992],[.333,1],[.689,.885],[.855,.638],[.979,.293]];
  function point(i,j){
    const [a,b]=ring[i%ring.length],[o,r]=layers[j];
    const flat=(i%ring.length)<2&&j<5;
    return [w*(r*a+.046*sin(2*j+i%ring.length)),H+h*(o+.046*cos((i%ring.length)*1.91+j*.47)),flat?v:w*(b*r-.07+.052*cos(5*(i%ring.length)+j))];
  }
  for(let i=0;i<ring.length;i++){
    for(let j=0;j<layers.length-1;j++){
      const A=point(i,j),B=point(i+1,j),C=point(i+1,j+1),D=point(i,j+1);
      q.face([A,B,C,D],i===0?'#c8af92':['#b9a387','#ad9578','#c7af94','#bca287'][(i+2*j)%4],.207);
    }
    q.face([point(i,5),point(i+1,5),[-.034*w,H+h,-.018*w]],'#dfc4a4',.211);
  }
  q.orb(-w*.367,H+h*.216,-.776,w*.361,h*.498,w*.261,'#8f826c',.193,1,-.36,.079,-.166);
  q.orb(w*.349,H+h*.144,-.198,w*.217,h*.319,w*.297,'#97876c',.23,1,.284);
  for(let i=0;i<5;i++){
    const side=i%2?1:-1;
    fine.orb(w*(.361+.104*cos(i*3.1))*side,H+.176+i*h*.034,v-.526,.746,.627,.528,i%3?'#a2927c':'#87785f',.189,0,i);
  }
  for(let i=0;i<label.length;i++){
    const c=label[i],dy=(.698-i*.148)*h,len=.138*h;
    k.sign(0,H+dy,v+.027,len,len,c,'',null,'#802f27',0,(g,w,h)=>{
      g.scale(w/h,1);g.font='bold 108px "KaiTi","STKaiti",serif';g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='#e6d4bc';g.fillText(c,62,68);g.fillStyle='#872720';g.fillText(c,64,65);
    });
  }
  k.solid(0,-.11,w*.917,w*.747,H-2.86,H+h);
  k.pose();
}
export function yuan(k){
  globe(k);
  pavilion(k,-699.55,-1965.26,19.121,4.262,6,1);
  stone(k,-688.01,-1957.77,6.226,6.769,.324,'三巡鹭江');
  stone(k,-680.7,-1962.13,4.423,5.215,.674,'万壑云根');
  stone(k,-707.43,-1963.058,4.13,5.868,1.032,'静观');
  pavilion(k,-523,-1911,k.land(-523,-1911)+.186,6.26,8,3);
  k.pose(-631.23,-1933.49,-.282);
  const {q,sign}=k,H=14.79;
  q.box(0,H+1.688,0,19.31,3.523,10.577,'#f3eed9',.185);
  q.box(0,H+.396,0,19.411,.778,10.679,'#b4977d',.182);
  k.solid(0,0,19.364,10.593,H-1,H+4.6);
  roof(k,0,H+3.466,0,21.77,12.827,2.331);
  for(const s of [-1,1])for(let i=-3;i<=3;i++){
    const u=i*2.577,z=5.316*s;
    q.box(u,H+1.738,z,2.228,2.233,.122,'#613e2c',.179);
    for(let j=-1;j<=1;j++)q.box(u+j*.692,H+1.803,z+s*.064,.624,1.878,.065,'#496567','#b87e48');
  }
  sign(0,H+3.077,-5.461,3.08,.683,'逸趣园','','#304634','#f8d48d',PI);
  for(let i=0;i<4;i++)q.box(0,H-.221,5.76+i*.196,3.561,.596-i*.111,.596,limestone,.169);
  // 近水院落，月洞墙与曲桥。
  q.box(0,14.592,12.813,21.24,.087,8.789,'#5f9e88','#204347');
  for(const s of [-1,1])for(let i=0;i<7;i++)q.orb(s*(i*1.592+.824),14.76,17.56+.261*cos(i),1.163,.632+.269*cos(i),1.193,i%2?'#9d927d':'#b9ad98',.153,0,i);
  for(let i=0;i<3;i++){
    const x=(i-1)*6.55,z=i===1?12.998:12.997+(i===0?-1:1)*1.551;
    q.box(x,14.844,z,7.876,.264,2.242,edge,.205);
    k.flat(x,z,7.876,2.242,14.976);
    for(let j=0;j<4;j++)for(const s of [1,-1])q.box(x-2.931+j*2.153,14.518,z+s*.848,.201,.911,.204,limestone,.184);
  }
  k.pose();
}
