import {masonry} from './coast_batch.js?v=1012';
import {court} from './bagua_court.js?v=1012';
import {streetscape} from './foreshore.js?v=1012';
import {redDome} from './bagua_roof.js?v=1012';
import {palm} from './native_grove.js?v=1012';

// 八卦楼 · 风琴博物馆。参考修缮后航拍的矩形平面、角楼和四面柱廊。
// 既有岛面标高 2 米，正门向鼓新路。保留绕楼小路，外廊可以上去散步。
const {sin,cos,PI,abs,sqrt,max,min}=Math;
const trim='#f9e9cc',stone='#ddc49e',base='#ac9173',brick='#a85743',ruby='#884534';
const glow='#ffdc99',shade='#755943',iron='#4d544f',shutter='#9a593d';
const ground=2.09,step=.163,run=.352,steps=16,porch=ground+steps*step,first=10.24;
const neck=19.453,toe=neck+steps*run,rx=25.58,rz=14.94;
const floorStone='#ebd3ac';

export function baguaHall(ctx,location){
  const {c:[x,z],face}=location;
  const site=streetscape(ctx,{id:'bagua',title:'鼓浪屿 · 八卦楼',at:[x,z,face],radius:62,horizon:5150,near:295,labels:4,build});
  return site.world(0,28.35);
}

function build(k){
  const {q,fine,floors,sign,stop}=k;
  // 外墙以内不开放，四面围廊独立于封闭的室内。
  q.box(0,9.714,0,43.54,13.14,22.04,'#e3be95',.175);
  stop(0,0,43.64,22.18,1,20);
  q.box(0,3.303,0,rx*2,2.516,rz*2,stone,.184);
  q.box(0,4.538,0,rx*2+.19,.307,rz*2+.19,floorStone,.25);
  q.box(0,first-.217,0,rx*2+.07,.43,rz*2+.071,stone,.22);
  q.box(0,16.167,0,rx*2+.31,.42,rz*2+.314,trim,.27);
  q.box(0,16.558,0,rx*2+.855,.414,rz*2+.855,stone,.26);
  q.box(0,16.827,0,rx*2+1.061,.141,rz*2+1.063,trim,.31);
  floors.push((x,z)=>abs(x)<rx+.084&&abs(z)<rz+.084?porch:null);
  q.box(0,ground-.057,0,63.67,.114,4.77,floorStone,.199);
  floors.push((u,v)=>abs(u)<31.84&&abs(v)<2.38?ground:null);
  // 四角砖砌实墙。总宽约 51 米，东西向让出原步道和侧门。
  for(const a of [-1,1])for(const b of [-1,1]){
    const X=a*22.032,Z=b*11.37;
    q.box(X,10.274,Z,7.094,11.391,7.129,brick,.246);
    stop(X,Z,7.08,7.25,1,19);
    for(const h of [4.667,10.214,15.674]){
      q.box(X,h,Z,7.296,.328,7.256,stone,.213);
      q.box(X,h+.142,Z,7.36,.083,7.36,trim,.313);
    }
  }
  // 圆厅前廊接主梯，直边接左右环廊。
  const arc=z=>sqrt(max(0,10.268**2-z*z))+8.66;
  const point=(x,h)=>[x,h,arc(x)];
  const front=arc(0);
  for(let i=-8;i<8;i++){
    for(const [h,d,c] of [[porch,.261,floorStone],[first,.413,stone],[16.188,.28,trim],[16.813,.525,stone],[17.112,.234,'#e7ae82']]){
      q.face([[i,h,14.92],point(i,h),point(i+1,h),[i+1,h,14.92]],c,.226);
      q.face([point(i,h-d),point(i,h),point(i+1,h),point(i+1,h-d)],c,.253);
      q.beam(point(i,h),point(i+1,h),.088,trim,.38);
    }
    q.face([point(i,2.026),point(i,4.517),point(i+1,4.517),point(i+1,2.026)],stone,.18);
    q.beam(point(i,16.24),point(i+1,16.24),.091,glow,.845);
  }
  floors.push((x,z)=>abs(x)<=8&&z>14.899&&z<arc(x)+.03?porch:null);
  for(let side=0;side<4;side++){
    const ang=side*PI/2,wide=side%2===0,half=wide?rx:rz,depth=wide?rz:rx,reach=wide?11.061:21.814;
    const A=sin(ang),B=cos(ang);
    const solid=(x,z,w,d,h=1,H=20)=>stop(x*B+z*A,z*B-x*A,wide?w:d,wide?d:w,h,H);
    q.at(0,0,0,ang);fine.at(0,0,0,ang);
    mosaic(q,fine,side);
    const X=half-3.55;
    // 干挂石脚、角石勾缝与层间腰线。
    for(const [y,h,w,c] of [[2.32,.42,.36,base],[2.575,.102,.449,stone],[4.334,.21,.12,base],[4.619,.139,.167,trim],[10.15,.277,.104,'#b1906b'],[10.26,.085,.144,trim],[15.819,.214,.14,base],[16.38,.081,.29,glow],[16.75,.132,.485,trim],[17.32,.32,.29,stone],[17.543,.115,.34,trim]]){
      q.box(0,y,depth+w*.4,2*half+w*1.32,h,w,c,c===glow?.918:.247);
    }
    for(let i=0;i<2*half;i++){
      fine.box(i-half+.4,16.022,depth+.129,.447,.289,.322,'#efdebf',.317);
      fine.box(i-half+.5,3.462,depth+.041,.022,1.54,.047,'#c1a47d',.129);
    }
    for(let i=0;i<4;i++)fine.box(0,2.9+i*.403,depth+.046,2*half,.026,.048,'#c6a781',.18);
    for(const a of [-1,1]){
      for(let j=0;j<26;j++)fine.box(a*X,4.993+j*.423,depth+.013,6.54,.026,.04,ruby,.16);
      for(const x of [a*(half-.53),a*(half-6.512)]){
        q.box(x,10.397,depth+.074,.946,11.262,.253,stone,.325);
        for(let j=0;j<20;j++)fine.box(x,4.969+j*.57,depth+.217,1.047,.506,.107,trim,.34);
        for(const h of [4.704,10.174,15.678])q.box(x,h,depth+.214,1.426,.265,.512,trim,.346);
      }
      for(let j=0;j<2;j++)cornerWindow(q,fine,a*X,(j?first:porch)+.964,depth,j,side);
      basement(q,fine,a*X,depth);
    }
    const bays=wide?9:3,pitch=(half-7.04)*2/bays;
    for(let i=0;i<bays;i++){
      const x=(i-(bays-1)/2)*pitch;
      for(let j=0;j<2;j++){
        const H=j?first:porch;
        if(i===(bays-1)/2)portal(q,fine,x,H,reach,j);
        else door(q,fine,x,H,reach,j,i+side);
      }
      if(side!==0||abs(x)>8.1)basement(q,fine,x,depth);
      // 上层弧廊和侧廊由短瓶柱联接，正门中央让开。
      for(const h of [porch,first]){
        if(side===0&&abs(x)<8.18)continue;
        if(side!==0&&i===(bays-1)/2&&h===porch)continue;
        balustrade(q,fine,x,h,depth-.22,pitch);
        if(h===porch)solid(x,depth-.23,pitch,.162,porch-.5,porch+1.02);
      }
    }
    for(let i=0;i<=bays;i++){
      const x=(i-bays*.5)*pitch;
      if(side===0&&abs(x)<8)continue;
      tuscan(q,x,depth-.347);
      solid(x,depth-.347,.991,.986);
    }
    if(side!==0)flight(k,ang,depth,3.936);
  }
  q.at();fine.at();
  for(const s of [-1,1])for(const x of [3.572,6.754]){
    const z=arc(x)-.521;
    tuscan(q,s*x,z);
    stop(s*x,z,.925,.925,1,18);
  }
  for(let i=-8;i<8;i++){
    const x=i+.5,a=Math.atan2(x,arc(x)-8.66);
    q.at(x,0,arc(x)-.241,a);fine.at(x,0,arc(x)-.241,a);
    const w=1/cos(a);
    balustrade(q,fine,0,first,0,w);
    if(abs(x)>3){
      balustrade(q,fine,0,porch,0,w);
      stop(x,arc(x)-.24,1.06,.37,porch-.51,porch+1.07);
    }
  }
  q.at();fine.at();
  q.box(0,3.347,front-.124,5.71,2.606,(neck-front+.172)*2,stone,.21);
  q.box(0,porch-.102,front-.124,5.86,.205,(neck-front+.182)*2,floorStone,.28);
  flight(k,0,neck,5.68);
  floors.push((x,z)=>abs(x)<2.86&&z>=front-.86&&z<=neck?porch:null);
  medallion(q,fine);
  q.box(0,8.452,11.665,2.979,.612,.147,shade,.273);
  sign(0,8.45,11.745,2.86,.559,'风琴博物馆','ORGAN MUSEUM','#4d3027','#fff3c6',0);
  redDome(q,fine);
  courtyard(k);court(k);skyline(k);
}

function tuscan(q,x,z){
  q.box(x,porch+.366,z,1.206,.814,1.206,stone,.32);
  q.box(x,porch+.087,z,1.4,.168,1.4,base,.27);
  q.box(x,porch+.768,z,1.307,.115,1.307,trim,.39);
  q.pole(x,10.572,z,.463,9.688,trim,.408,14,.369);
  for(const [h,r,H,c,g] of [[5.594,.622,.193,stone,.338],[5.78,.542,.129,trim,.52],[15.269,.463,.13,stone,.335],[15.428,.532,.189,trim,.34],[15.622,.61,.183,stone,.426],[15.75,.629,.085,trim,.316]]){
    q.pole(x,h,z,r,H,c,g,14);
  }
  q.box(x,15.913,z,1.477,.252,1.44,trim,.36);
}
function balustrade(q,fine,x,y,z,w){
  q.box(x,y+.118,z,w+.023,.218,.311,stone,.283);
  q.box(x,y+.895,z,w+.029,.147,.323,trim,.364);
  const n=Math.ceil(w/.38);
  for(let i=0;i<n;i++){
    const u=x+w*((i+.5)/n-.5);
    q.box(u,y+.49,z,.083,.569,.111,trim,.243);
    fine.pole(u,y+.423,z,.104,.383,stone,.332,6,.068);
    fine.box(u,y+.763,z,.162,.153,.165,trim,.32);
  }
}
function cornerWindow(q,fine,x,y,z,j,side){
  q.box(x,y+1.624,z+.075,4.052,3.364,.18,stone,.272);
  q.box(x,y+1.62,z+.178,3.659,2.989,.103,'#6b3b2c',.169);
  for(let i=-1;i<=1;i++){
    const open=j===0&&i===0;
    const u=x+1.188*i;
    q.box(u,y+1.6,z+.246,1.059,2.831,.075,open?'#344553':shutter,open?'#ffd493':.217);
    if(open){
      for(let n=0;n<4;n++)fine.box(u,y+.715+n*.553,z+.31,1,.046,.051,shade,.19);
      fine.box(u,y+1.61,z+.322,.064,2.86,.073,shade,.19);
    }else{
      for(let n=0;n<12;n++)fine.panel(u,y+.319+n*.226,z+.294,.947,.054,side===1?'#613628':'#6a3d28',.222,0,-.152);
      fine.box(u,y+1.6,z+.33,.067,2.828,.086,'#af6948',.25);
    }
    for(const d of [-1,1])q.box(u+d*.57,y+1.62,z+.297,.082,2.897,.152,trim,.266);
  }
  q.box(x,y+3.411,z+.218,4.337,.21,.455,trim,.281);
  q.box(x,y-.073,z+.217,4.37,.198,.477,trim,.269);
}
function basement(q,fine,x,z){
  q.box(x,3.389,z+.098,2.127,1.086,.209,base,.176);
  q.box(x,3.356,z+.217,1.803,.862,.059,'#353737',.088);
  for(let i=-2;i<=2;i++)fine.box(x+i*.302,3.354,z+.252,.088,.867,.067,'#c9ad81',.203);
  q.box(x,3.856,z+.216,2.46,.186,.36,trim,.324);
}
function door(q,fine,x,h,z,j,i){
  q.box(x,h+2.03,z+.077,2.476,4.02,.138,stone,.244);
  q.box(x,h+2.021,z+.176,2.059,3.712,.162,'#5d382a',.192);
  q.box(x,h+2.06,z+.271,1.878,3.386,.068,(i+j)%3?'#365771':'#447797',(i+j)%3?'#ffbd75':'#a87749');
  for(const u of [-1,0,1])q.box(x+u*.864,h+1.978,z+.331,.095,3.759,.089,'#69392b',.18);
  for(const a of [-1,1]){
    const u=x+1.476*a;
    q.box(u,h+1.82,z+.278,.749,3.212,.147,shutter,.217);
    for(let m=0;m<13;m++)fine.panel(u,h+.392+.236*m,z+.359,.61,.061,'#5c3929',.129);
    fine.box(x+.46*a,h+2.13,z+.334,.043,2.676,.077,shade,.18);
  }
  for(let m=0;m<6;m++)fine.box(x,h+.589+.502*m,z+.338,1.871,.077,.088,'#733f2b',.196);
  q.box(x,h+4.137,z+.24,2.93,.195,.441,trim,.308);
  q.box(x,h+4.311,z+.161,2.637,.151,.297,base,.26);
  q.box(x,h+.423,z+.314,1.94,.638,.177,'#864831',.27);
}
function portal(q,fine,x,h,z,j){
  q.box(x,h+1.901,z+.151,3.417,3.864,.26,stone,.293);
  q.box(x,h+1.84,z+.348,2.94,3.671,.161,'#4a2f27',.21);
  for(const a of [-1,1]){
    q.box(x+a*.705,h+1.699,z+.441,1.284,3.238,.09,'#85482e',.221);
    q.box(x+a*.702,h+2.086,z+.51,1.039,2.054,.081,'#6b8a93','#ffd690');
    for(let m=0;m<4;m++)fine.box(x+a*.705,h+1.41+.436*m,z+.556,1.132,.061,.078,shade,.212);
    for(let m=0;m<2;m++)fine.box(x+a*(.508+.38*m),h+2.046,z+.576,.058,2.06,.062,shade,.19);
    fine.box(x+a*.714,h+.572,z+.538,.983,.639,.071,ruby,.293);
    fine.box(x+a*.165,h+1.293,z+.64,.056,.484,.081,'#ebc368',.54);
    q.box(x+a*1.69,h+1.975,z+.453,.18,3.939,.251,trim,.328);
    q.beam([x+a*1.934,h+4.185,z+.42],[x+a*.49,h+4.699,z+.42],.176,stone,.284,.283);
    q.beam([x+a*1.986,h+4.294,z+.42],[x+a*.489,h+4.812,z+.42],.155,trim,.284,.326);
    q.pole(x+a*2.2,h+2.62,z+.412,.146,.443,'#fff8d8',1.07,7);
    q.pole(x+a*2.2,h+2.896,z+.412,.221,.165,iron,.28,7,.104);
    fine.beam([x+a*2.2,h+2.926,z+.412],[x+a*2.2,h+3.12,z],.064,iron,.23);
  }
  q.box(x,h+4.053,z+.386,4.18,.207,.628,trim,.337);
  q.orb(x,h+4.527,z+.435,.399,.523,.164,base,.328,1);
  q.orb(x,h+4.527,z+.551,.27,.372,.127,stone,.408,1);
}

function flight(k,ang,Z,w){
  const {q,fine,floors,stop}=k;
  const S=sin(ang),C=cos(ang),D=run*steps,axis=abs(S)>.5;
  for(let j=0;j<steps;j++){
    const h=step*(steps-j),z=Z+run*(j+.5);
    q.box(0,ground+h*.5-.09,z,w,h+.177,run+.004,j%2?'#c1a781':'#cfb68f',.216);
    q.box(0,ground+h-.027,z+.009,w+.089,.056,run+.046,j%2?'#e9d5b2':'#f6dfb9',.327);
  }
  for(const s of [-1,1]){
    const x=s*(w*.5+.086);
    for(const y of [.171,.918])q.beam([x,porch+y,Z],[x,ground+y,Z+D],.409,stone,.26);
    q.beam([x,porch+1.071,Z],[x,ground+1.071,Z+D],.493,trim,.39,.123);
    for(let j=0;j<=steps;j++){
      const h=(steps-j)*step,z=Z+j*run;
      if(j===0||j===steps){
        q.box(x,ground+h+.577,z,.664,1.146,.648,stone,.267);
        q.box(x,ground+h+1.162,z,.803,.182,.787,trim,.37);
        q.pole(x,ground+h+1.369,z,.142,.26,iron,.311,10);
        q.orb(x,ground+h+1.673,z,.226,.241,.226,'#fff3c4',1.134,1);
      }else{
        q.box(x,ground+(h+.913)*.5-.04,z,.304,h+.992,run+.023,base,.173);
        fine.pole(x,ground+h+.61,z,.083,.606,trim,.29,7,.071);
      }
    }
    const zz=Z+D*.5;
    stop(x*C+zz*S,zz*C-x*S,axis?D+.42:.417,axis?.417:D+.42,ground-.6,porch+1.074);
  }
  floors.push((u,v)=>{
    const x=C*u-S*v,z=S*u+C*v-Z;
    if(abs(x)>w*.5||z<-.163||z>D+.019)return null;
    return porch-min(steps,max(0,Math.floor(z/run)))*step;
  });
}
function courtyard(k){
  const {q,fine,floors,sign,stop,ctx,world}=k;
  q.box(0,ground-.07,0,58,.138,48,'#d4bf9e',.172);
  q.box(0,ground-.084,25.94,39,.163,4.18,'#dec6a1',.198);
  floors.push((x,z)=>((abs(x)<29&&abs(z)<24.01)||(abs(x)<19.5&&z>=24&&z<28.03))?ground:null);
  // 按既有路网留出鼓新路、琴岛导览及拍照的站位。
  for(const a of [-1,1]){
    for(let j=0;j<21;j++)fine.box(a*(3.56+1.22*j),2.092,19.96,.027,.013,7.93,'#bcaa8e',.168);
    for(let j=0;j<8;j++)fine.box(a*15.97,2.092,16.077+j*1.115,25.24,.013,.026,'#bcaa8e',.168);
    for(const [u,z,w,d] of [[21.94,16.64,10.86,1.68],[21.425,22.5,9.94,1.96],[22.26,-16.37,10.76,1.88],[26.61,10.93,1.97,7.32],[26.61,-11.47,1.97,7.34]]){
      const x=u*a,n=Math.ceil(max(w,d)/1.03);
      q.box(x,ground+.098,z,w,.194,d,stone,.173);
      q.box(x,ground+.181,z,w-.104,.247,d-.11,'#407342',.161);
      stop(x,z,w,d,ground-.24,ground+.95);
      for(let i=0;i<n;i++){
        const X=x+(w>d?(i+.5)*w/n-w/2:0),Z=z+(d>w?(i+.5)*d/n-d/2:0);
        q.orb(X,ground+.576,Z,.801,.56+.076*sin(i),.826,['#497939','#679035','#316d46'][i%3],.143,0,i*.6);
        for(let j=0;j<4;j++)fine.orb(X+.469*cos(2.4*j),ground+.98+.092*cos(i),Z+.428*sin(2.4*j),.158,.124,.137,i%3===0?'#ffae69':'#eb7476',.316);
      }
    }
    for(const [x,z,h] of [[17.88,16.54,8.117],[24.42,22.42,7.283],[24.85,-16.33,9.18]]){
      palm(q,x*a,ground,z,h,a*x,true);
    }
    for(const z of [19.42,-18.72]){
      const x=a*26.35;
      q.pole(x,ground+1.616,z,.071,3.235,iron,.24);
      q.pole(x,ground+.304,z,.207,.616,iron,.188,9,.128);
      q.pole(x,ground+3.246,z,.244,.501,'#ffdfa0',1.12,6,.327);
      q.pole(x,ground+3.598,z,.396,.241,iron,.216,6,.116);
      stop(x,z,.321,.321,ground-.3,ground+4);
    }
  }
  for(const x of [-7.72,-5.49])fine.pole(x,2.883,22.18,.049,1.588,iron,.24);
  q.box(-6.61,3.394,22.18,2.664,.798,.177,shade,.214);
  sign(-6.61,3.396,22.276,2.581,.749,'八卦楼','鼓新路 43 号   ORGAN MUSEUM','#6c382b','#ffe9ac',0);
  stop(-6.6,22.18,2.74,.24,1,3.97);
  const way=[[-27.3,20],[-14.87,20.7],[-10,24.52],[-4.54,26.53],[3.95,26.33],[13.63,25.33],[18,20],[25.02,20]];
  ctx.streetRhythm?.promenade(40,way.map(([x,z])=>[...world(x,z),ground]),.44,7,7,20);
}

function mosaic(q,fine,side){
  const dark='#796152',orange='#ae6341';
  const w=side%2?7.81:18.4,z=side%2?21.95:11.19,d=side%2?3.479:3.55;
  const h=porch+.009;
  const n=Math.ceil(w*1.95);
  for(let i=1;i<n;i++){
    const x=(i/n*2-1)*w;
    fine.box(x,h,z+d/2,.017,.008,d,'#cdb898',.233);
  }
  for(let i=0;i<4;i++){
    fine.box(0,h,z+.46+i*.79,w*2,.008,.018,'#cdb898',.234);
  }
  for(const dz of [.463,3.09]){
    q.box(0,h+.003,z+dz,2*w,.008,.118,dark,.187);
    fine.box(0,h+.004,z+dz+(dz>1?-.132:.132),2*w,.01,.046,orange,.217);
  }
  for(let j=1;j<n;j+=2){
    const x=(2*j/n-1)*w;
    fine.box(x,h+.005,z+d/2,.377,.01,.377,orange,.231,PI/4);
    fine.box(x,h+.011,z+d/2,.218,.013,.218,trim,.241,PI/4);
    fine.box(x,h+.017,z+d/2,.111,.014,.111,dark,.166,PI/4);
  }
  for(const H of [first-.482,15.902]){
    for(const a of [-1,1]){
      q.box(0,H,z+d/2+a*1.177,2*w,.147,.164,stone,.275);
      q.box(0,H+.019,z+d/2+a*1.292,2*w,.11,.076,base,.291);
    }
    const count=w>10?9:3;
    for(let i=0;i<count;i++){
      const x=(2*(i+.5)/count-1)*w;
      q.box(x,H+.047,z+d/2,2*w/count-.284,.027,2.212,'#f9e5c6',.313);
      q.pole(x,H-.122,z+d/2,.177,.266,iron,.208,8,.267);
      q.pole(x,H-.37,z+d/2,.232,.291,'#fff0ba',1.08,8,.161);
      q.pole(x,H-.563,z+d/2,.092,.124,shade,.181,8,.232);
      q.box(x+w/count,H,z+d/2,.197,.166,2.68,stone,.281);
    }
  }
}

function medallion(q,fine){
  const z=16.577,h=porch+.011;
  q.pole(0,h,z,1.607,.016,shade,.213,32);
  q.pole(0,h+.008,z,1.526,.017,trim,.241,32);
  for(let i=0;i<16;i++){
    const p=(j,r,y=0)=>[r*sin(j*PI/8),h+.028+y,z+r*cos(j*PI/8)];
    const f=i%2===1?'#b36843':'#497066';
    fine.face([p(i-.5,.603),p(i,1.364),p(i+.5,.603),p(i,.33)],f,.23);
    fine.face([p(i-.5,.603,.008),p(i,1.238,.008),p(i,.45,.008)],'#845232',.222);
    fine.face([p(i-.58,1.327),p(i-.5,1.496),p(i-.42,1.327)],f,.213);
  }
  q.pole(0,h+.021,z,.407,.048,shade,.24,12);
  q.pole(0,h+.044,z,.297,.032,stone,.24,8);
  for(const i of [-1,0,1]){
    q.pole(i*2.01,9.21,z,.061,1.327,shade,.247,8);
    q.pole(i*2.01,8.578,z,.348,.299,iron,.26,8,.112);
    q.pole(i*2.01,8.256,z,.197,.486,'#fff4c9',1.364,8,.311);
    q.pole(i*2.01,8.01,z,.067,.164,shade,.314,8,.219);
  }
}
// 从轮渡远眺时保留穹顶和轮廓，省去瓶柱、门窗细节、台阶和院内的影子。
function skyline({ctx,root,update,detail}){
  const q=masonry(ctx,root,'琴岛 · 红顶远景');
  q.box(0,9.26,0,51.12,14.5,29.84,stone,.265);
  for(let i=0;i<4;i++){
    q.at(0,0,0,PI*i/2);
    const w=i%2?14.94:25.58,d=i%2?25.58:14.94,N=i%2?3:9;
    for(const h of [7.28,12.946]){
      q.panel(0,h,d+.027,2*w-13.8,4.51,'#77513d','#af734c');
      for(const a of [-1,1]){
        q.panel(a*(w-3.54),h,d+.053,5.34,4.99,brick,.246);
        q.panel(a*(w-3.54),h,d+.085,3.81,3.31,shutter,'#985939');
      }
    }
    for(let j=0;j<=N;j++)q.box((w-7.01)*(2*j/N-1),10.09,d+.049,.986,11.17,.562,trim,.35);
    q.box(0,16.373,d,2*w+.936,.885,.891,trim,.39);
  }
  q.at();q.pole(0,16.566,8.6,10.26,.947,stone,.311,18);
  for(const x of [-6.75,-3.57,3.57,6.75])q.box(x,10.35,sqrt(105.42-x*x)+8.211,1.06,11.7,1.05,trim,.41);
  q.box(-4.79,6.16,39.52,31.7,8.32,10.28,brick,.24);
  for(const a of [-1,1])q.box(-4.79,11.52,39.3+2.72*a,32.42,.274,6.56,'#c25733',.18,0,a*.422);
  redDome(q,{box(){},beam(){},at(){}});
  const far=q.finish({receive:false});
  let previous;
  update.push(()=>{
    const p=ctx.camera.position;
    const distant=(p.x-root.position.x)**2+(p.z-root.position.z)**2>737**2;
    if(previous===distant)return;
    previous=distant;
    for(const o of root.children)if(o!==detail)o.visible=o===far?distant:!distant;
  });
}
