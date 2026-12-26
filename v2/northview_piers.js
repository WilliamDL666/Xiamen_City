// 白柱红瓦的连亭与二层临湖亭，隔水看见另一岸的白色三角屋顶和游船排泊线。
import {DECK} from './northview_plan.js?v=1012';
import {palm} from './native_grove.js?v=1012';
import {garden,bollard,bench} from './foreshore.js?v=1012';

const {PI,sin,cos}=Math;
const Y=DECK+.025,white='#f7eee1',ash='#bdb5a8',clay='#c95139',rail='#67412d';
function deck(k,x,z,w,d,stone){
  const {q,fine}=k;
  q.box(x,Y-.549,z,w,1.087,d,stone?'#a65941':'#77503a',.17);
  q.box(x,Y-.069,z,w+.025,.139,d+.028,stone?'#e7dac7':'#ba8056',.196);
  const dx=stone?1.14:.359;
  for(let i=dx;i<w;i+=dx)fine.panel(x-w/2+i,Y+.006,z,.021,d,stone?'#c6aa99':'#804a2c',.125,0,PI/2);
  for(let j=1.18;j<d;j+=1.18)fine.panel(x,Y+.009,z-d/2+j,w,.015,stone?'#b59284':'#8f5b3c',.158,0,PI/2);
  for(const s of [-1,1])for(const m of [-1,1]){
    if(!stone)continue;
    const u=x+s*(w*.5-.156),v=z+m*(d*.5-.156);
    q.box(u,Y+.243,v,.39,.52,.39,white,.267);
  }
}
function balustrade(k,x,z,u,v,base=Y){
  const {q,fine,stop}=k,len=Math.hypot(u-x,v-z);
  const n=Math.ceil(len/2.42);
  for(const h of [.204,.813,.998])q.beam([x,base+h,z],[u,base+h,v],h<.95?.076:.132,h<.5?ash:white,.233);
  for(let i=0;i<=n;i++){
    const a=x+(u-x)*i/n,b=z+(v-z)*i/n;
    q.box(a,base+.543,b,.163,1.105,.163,white,.219);
    q.box(a,base+1.112,b,.226,.08,.226,white,.27);
    q.box(a,base+1.064,b,.189,.047,.189,'#ffcd82',.853);
  }
  for(let i=1;i<5*n;i++)if(i%5!==0){
    const a=x+(u-x)*i/n/5,b=z+(v-z)*i/n/5;
    fine.box(a,base+.49,b,.066,.594,.073,white,.238);
  }
  if(base===Y)stop((x+u)/2,(z+v)/2,Math.abs(u-x)+.12,Math.abs(v-z)+.12,Y-.45,Y+1.13);
}
function roof(k,x,h,z,r,b,d){
  const {q,fine}=k;
  const p=[[x-r,h,z-b],[x+r,h,z-b],[x+r,h,z+b],[x-r,h,z+b]],apex=[x,h+d,z];
  q.box(x,h-.122,z,2*r,.213,2*b,white,.271);
  q.box(x,h-.263,z,2*r-.774,.092,2*b-.774,'#91735d',.182);
  q.box(x,h-.326,z,2*r-.887,.063,2*b-.887,'#ffdeac',.53);
  for(let i=0;i<4;i++){
    const a=p[i],c=p[(i+1)%4];
    const f=(t,s)=>[x+((1-t)*a[0]+c[0]*t-x)*(1-s),h+s*d,z+((1-t)*a[2]+c[2]*t-z)*(1-s)];
    q.face([a,c,apex],i%2?'#d75c46':'#e2724e',.248);
    q.beam(a,apex,.147,white,.296);
    q.beam(a,c,.126,'#f1eade',.27,.192);
    const n=Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/.274);
    for(let j=1;j<n;j++)fine.beam(f(j/n,.015),f(j/n,.946),.049,clay,.235);
    for(let j=1;j<8;j++)fine.beam(f(.017,j/8),f(.983,j/8),.052,'#e47959',.228);
  }
  q.pole(x,h+d+.109,z,.117,.424,white,.29,8,.063);
  q.orb(x,h+d+.301,z,.094,.094,.094,white,.49,1);
}
function pavilion(k,x,z,type){
  const {q,fine,stop}=k,tower=type===2,step=tower?3.468:3.124;
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=x+a*step,v=z+b*step;
    for(let j=0;j<=(tower?1:0);j++){
      const h=Y+j*4.45,w=j?.388:.476;
      q.box(u,h+2.237,v,w,4.46,w,white,.285);
      q.box(u,h+.309,v,w+.146,.618,w+.146,'#e0d6c5',.253);
      q.box(u,h+.666,v,w+.197,.114,w+.197,white,.24);
      q.box(u,h+3.98,v,w+.197,.165,w+.197,white,.24);
      q.box(u,h+4.187,v,w+.298,.207,w+.298,'#f1dfca',.27);
      fine.box(u,h+3.06,v,w+.067,.167,w+.067,'#ffcc7a',.788);
    }
    stop(u,v,.6,.6,Y-.42,Y+(tower?9:4.6));
  }
  q.pole(x,Y+3.95,z,.034,.43,rail,.19,7);
  q.orb(x,Y+3.664,z,.36,.176,.36,'#ffeab0',1.2,1);
  if(tower){
    q.box(x,Y+4.332,z,9.61,.242,9.61,white,.238);
    q.box(x,Y+4.182,z,9.555,.079,9.555,'#ffcd76',.789);
    for(const s of [-1,1]){
      balustrade(k,x-4.575,z+4.575*s,x+4.575,z+4.575*s,Y+4.45);
      balustrade(k,x+4.575*s,z-4.575,x+4.575*s,z+4.575,Y+4.45);
    }
    q.box(x,Y+6.008,z,5.134,3.103,5.113,'#375764',.204);
    for(let l=-2;l<=2;l++)for(const s of [-1,1]){
      q.box(x+l*1.013,Y+6.038,z+s*2.563,.085,3.24,.102,white,.226);
      q.box(x+s*2.563,Y+6.038,z+l*1.013,.102,3.24,.085,white,.226);
    }
    q.box(x,Y+7.494,z,5.678,.361,5.678,'#ffcf87',.62);
    roof(k,x,Y+8.465,z,4.922,4.922,2.546);
    roof(k,x,Y+9.527,z,3.87,3.87,2.084);
    q.box(x,Y+9.087,z,6.52,.716,6.52,white,.271);
  }else{
    roof(k,x,Y+4.636,z,3.948,4.103,2.087);
    bench(k,x,Y,z-2.767);
  }
}
function quay(k){
  const {q,fine,stop,sign}=k;
  deck(k,-13.035,33.205,36,20.57,false);
  for(let j=0;j<2;j++){
    const x=-27.42+j*18.84;
    for(let n=0;n<5;n++){
      const u=x+n*2.628;
      q.box(u,Y-.126,23.386,2.486,.307,1.096,j?'#5d8078':'#ae7749',.181);
      q.box(u,Y-.19,22.769,2.46,.167,.185,'#544039',.185);
      for(const s of [-1,1]){
        q.pole(u+s*.944,Y+.136,23.451,.088,.28,'#365363',.239,7);
        q.pole(u+s*.944,Y+.267,23.451,.133,.06,white,.235,8);
      }
      stop(u,23.392,2.55,.47,Y-.56,Y+.343);
    }
  }
  for(const x of [-29.453,-14.973,-10.527,3.944]){
    q.pole(x,Y+1.167,24.362,.054,2.36,white,.312,8);
    q.box(x,Y+2.007,24.362,.512,.529,.082,'#0f6f76',.253);
    q.pole(x,Y+2.477,24.362,.183,.216,'#fff7be',.87,8);
    stop(x,24.362,.163,.184,Y-.59,Y+2.67);
  }
  // 候船栏杆、橙色救生圈及双线候船区
  for(const x of [-30.22,-12.786,4.097])for(let j=0;j<=3;j++){
    const z=25.9+1.513*j;
    q.pole(x,Y+.442,z,.039,.908,'#edebdf',.265,7);
    q.pole(x,Y+.041,z,.124,.076,'#958e7d',.195,7);
    if(j<3)q.box(x,Y+.771,z+.756,.04,.099,1.521,'#327a86',.243);
  }
  for(const x of [-30.22,-12.786,4.097])stop(x,28.16,.18,4.578,Y-.43,Y+1.32);
  for(const x of [-26.14,-22.246,-6.462,-2.568]){
    q.box(x,Y+.013,27.78,.127,.015,6.30,'#ffd77b',.232);
    q.box(x,Y+.022,24.644,2.761,.034,.121,'#ffdb76',.262);
  }
  // 灰白售票屋的尖斜墙，圆拱窗，红色竖牌，面向湖岸
  const a=-17.28,b=39.684;
  q.box(a,Y+1.677,b,13.538,3.379,5.577,'#f1eee3',.295);
  q.box(a,Y+.219,b,13.634,.46,5.661,'#867d71',.252);
  q.box(a,Y+3.369,b,13.768,.163,5.947,white,.326);
  for(const s of [-1,1]){
    const zz=b+s*2.794;
    q.face([[a-6.813,Y+3.447,zz],[a+6.741,Y+3.447,zz],[a+3.71,Y+7.721,zz]],'#ebe8dc',.317);
    q.beam([a-6.942,Y+3.477,zz],[a+3.718,Y+7.748,zz],.226,white,.32);
    q.beam([a+3.72,Y+7.743,zz],[a+6.916,Y+3.421,zz],.18,white,.32);
  }
  const lid=(u,h,v,y)=>q.face([[a+u,Y+h,b-2.939],[a+v,Y+y,b-2.939],[a+v,Y+y,b+2.939],[a+u,Y+h,b+2.939]],'#d5c6ae',.204);
  lid(-6.992,3.45,3.709,7.723);lid(3.709,7.723,6.86,3.446);
  // 湖岸另一侧也有排窗和挑檐
  q.box(a,Y+2.056,b+2.851,11.92,1.856,.141,'#538695','#8e5d31');
  q.box(a,Y+1.097,b+2.971,12.056,.167,.447,white,.251);
  q.box(a,Y+3.086,b+3.166,12.246,.134,.928,'#30756e',.282);
  for(let i=-5;i<=5;i++)q.box(a+i*1.078,Y+2.063,b+2.946,.077,1.86,.083,white,.294);
  q.box(a-.248,Y+1.886,b-2.798,7.81,1.804,.074,'#476f7d','#a06840');
  q.box(a-.248,Y+1.047,b-3.067,8.082,.143,.693,'#c39973',.25);
  for(let i=-4;i<=4;i++)q.box(a-.248+i*.982,Y+1.891,b-2.877,.062,1.784,.081,white,.314);
  q.box(a-.229,Y+2.938,b-3.531,8.721,.109,1.556,'#1b827f',.292,0,-.11);
  q.box(a-.229,Y+2.819,b-4.31,8.721,.191,.066,'#f9bf67',.657);
  for(let j=0;j<14;j++){
    const x=a+(j-7)*.62;
    fine.box(x,Y+2.95,b-3.54,.247,.115,1.577,white,.272,0,-.11);
  }
  q.pole(a+2.957,Y+4.948,b-2.907,1.607,.27,white,.278,24,1.607,PI/2);
  q.pole(a+2.957,Y+4.948,b-3.013,1.42,.179,'#44677a','#855c44',24,1.42,PI/2);
  q.box(a+2.957,Y+4.948,b-3.121,.071,2.84,.071,white,.293);
  q.box(a+2.957,Y+4.948,b-3.121,2.84,.071,.071,white,.293);
  q.box(a+5.222,Y+4.492,b-3.383,1.541,5.644,.253,'#c64b45',.669);
  sign(a+5.222,Y+4.493,b-3.524,1.483,5.483,'划船','','#d95340',white,PI,(g,w,h)=>{
    g.scale(w/h,1);g.textAlign='center';g.textBaseline='middle';g.font='bold 82px "Microsoft YaHei",sans-serif';
    g.fillStyle='#fff8df';
    for(let i=0;i<2;i++){
      g.save();g.translate(h*.5,h*(.28+i*.44));g.scale(1,.524);g.fillText('划船'[i],0,0);g.restore();
    }
  });
  sign(a-.26,Y+3.691,b-2.874,6.895,1.056,'湖里公园游船处','湖 畔 码 头','#195f67',white,PI);
  stop(a,b-.129,13.761,5.99,Y-1,Y+7.52);
  stop(a-.29,b-3.062,8.311,.769,Y-1,Y+1.31);
  for(let i=0;i<4;i++){
    const x=-8.31+i*2.037;
    if(!(i%2))bench(k,x,Y,37.947,-1);
  }
  for(let i=0;i<3;i++){
    const x=-28.91+14.621*i;
    const u=i===1?-8.49:x;
    if(i===2)continue;
    q.box(u,Y+.216,39.736,2.996,.586,1.511,'#76523d',.185);
    q.box(u,Y+.557,39.736,3.07,.096,1.601,white,.292);
    for(let j=0;j<7;j++){
      const a=u-.993+.347*j;
      q.orb(a,Y+.836,39.736,.537,.58,.56,j%3?'#388041':'#80ab46',.251);
      for(let l=0;l<3;l++)fine.orb(a+.166*sin(l*3.128),Y+1.171,39.745+.32*cos(l*3.132),.114,.158,.113,l%2?'#ffc954':'#f95d72',.274);
    }
    stop(u,39.736,3.07,1.59,Y-.47,Y+1.454);
  }
  for(const u of [-29.907,3.329]){
    garden(k,u,42.172,6,9.27);
    bollard(k,u,Y,35.418);
  }
}
export function parkPavilions(k){
  const {q,fine}=k;
  deck(k,23.98,-21.15,37.76,20.74,true);
  pavilion(k,11.294,-20.424,2);
  pavilion(k,27.514,-18.57,1);
  pavilion(k,35.422,-18.57,1);
  q.box(19.519,Y+4.006,-19.45,8.045,.294,3.721,white,.259);
  for(const s of [-1,1])q.box(19.519,Y+4.337,-19.45+s*.937,8.196,.147,2.066,clay,.263,0,s*.292);
  q.box(19.519,Y+4.65,-19.45,8.165,.124,.157,white,.31);
  for(let i=0;i<2;i++){
    const z=-19.45+(i-.5)*3.327;
    q.box(19.515,Y+2.001,z,.276,4.007,.281,white,.278);
    k.stop(19.515,z,.27,.28,Y-.51,Y+4.25);
  }
  balustrade(k,5.21,-11.11,42.554,-11.11);
  for(const x of [5.263,42.577])balustrade(k,x,-11.24,x,-17.365);
  for(const x of [17.447,22.031,27.448,32.115,38.5]){
    q.box(x,Y+.382,-27.713,3.061,.738,1.432,'#ab6b52',.224);
    q.box(x,Y+.766,-27.713,3.217,.141,1.533,white,.26);
    k.stop(x,-27.713,3.15,1.53,Y-.45,Y+1.712);
    for(let i=0;i<7;i++){
      const t=x+(i-3)*.44;
      q.orb(t,Y+1.063,-27.713,.517,.44,.524,i%2?'#407742':'#6a9b48',.271);
      for(let j=0;j<4;j++)fine.orb(t+.193*cos(j),Y+1.282+j*.033,-27.713+.211*sin(j),.144,.13,.145,j%2?'#f06380':'#ffd3aa',.41);
    }
  }
  for(let j=0;j<8;j++){
    const x=6.993+j*4.904,z=-39.617-2.014*cos(j);
    palm(fine,x,k.land(x,z)-.39,z,10.03+2.176*sin(j),j,true);
    k.stop(x,z,.43,.43,Y-2,Y+9);
  }
  quay(k);
}
