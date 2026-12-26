import {fittings,TAU} from './bay_fittings.js?v=1012';
const {sin,cos,PI}=Math,cream='#fff5da',aqua='#7af7ff',gold='#f2ae58',warm='#ffce81',blue='#245587',ink='#243444',rose='#ff739a';
// 以岸线为局部 X，指向内陆为 +Z。保留铺位、排队入口和拍照框的原坐标。
export function promenade(ctx,frame,fronts,coast){
  const q=fittings(ctx,ctx.scene,'海上世界 · 星潮长街'),L=q.lit;
  q.root.position.set(frame.O[0],2,frame.O[1]);
  q.root.rotation.y=Math.atan2(-frame.s[1],frame.s[0]);
  const {box:b,beam,oval,sign,dot}=q;
  function pennant(x,y,z,h,i){
    b(x,y,z,.045,h,.045,ink);
    L.oval(x,y-.03,z,.1,.128,.1,i%2?warm:rose);
    if(!(i%2))dot(x,y,z,warm);
  }
  function vines(x,y,z,count,spacing){
    for(let j=0;j<count;j++){
      const a=x+j*spacing,off=sin(j*2.1)*.16;
      oval(a,y+off,z,.51,.35,.34,j%3?'#277959':'#559f4d',5);
      if(j%2)continue;
      for(let h=0;h<4;h++){
        const col=['#e73680','#ff8fa4','#fa527c','#fff0cb'][(j+h)%4];
        L.oval(a+.17*cos(h*1.6),y+off+.12+.12*sin(h*1.5),z-.23,.132,.145,.123,col,5);
      }
    }
  }
  // 多重退台用连续的起伏曲线包边，招牌和入口留在原来的各开间内。
  for(const {s0,s1,t0:z,floors,n} of fronts){
    const d=s1-s0,xm=(s0+s1)/2,step=d/n,H=floors*4.6;
    for(let k=0;k<floors;k++){
      const h=k*4.6;
      for(let j=0;j<n*4;j++){
        const u=s0+(j+.5)*step/4,w=step/4-.09;
        b(u,h+.19,z-.149,w,3.56,.067,[blue,'#437ba9','#296089'][(j+k)%3]);
        b(u-w*.49,h+.11,z-.21,.085,3.78,.18,ink);
        b(u,h+3.07,z-.21,w,.062,.12,ink);
        if((j*7+k*2)%5>1){
          L.box(u,h+.32,z-.201,w*.88,2.68,.04,['#ffcb91','#fba266','#ffdfa1'][(j+2*k)%3]);
          b(u,h+.36,z-.255,w*.84,.53,.1,'#ad623f');
          b(u,h+2.98,z-.266,.03,.19,.03,ink);
          L.tube(u,h+2.53,z-.266,.19,.22,cream,8);
          if(!k)for(let l=-1;l<=1;l++){
            b(u+l*w*.25,h+.89,z-.297,.31,.34+(l+1)*.08,.13,l===0?'#864437':gold);
          }
        }
      }
      // 交错挑檐，屋面压住暖光带，避免悬浮。
      const front=u=>[s0+d*u,h+4.54+.3*cos(u*TAU*1.5+.3*k),z-1.95-.81*sin(TAU*1.5*u-.6*k)];
      const N=Math.round(d/1.8);
      for(let j=0;j<N;j++){
        const p=front(j/N),r=front((j+1)/N);
        const low=v=>[v[0],v[1]-.56,v[2]],back=v=>[v[0],h+4.59,z+.03];
        q.panel([p,r,low(r),low(p)],cream);
        q.panel([p,r,back(r),back(p)],'#ddcbb7');
        L.beam(...low(p),...low(r),.072,warm,5);
        if(k>0&&j%3===1)vines(p[0],p[1]+.2,p[2],3,.53);
      }
      if(k===0)for(let j=0;j<=n;j++){
        const x=s0+j*step;
        q.turn(x,0,z-.48,[[.43,0,ink],[.43,.24,gold],[.28,.41,cream],[.24,3.4,cream],[.37,3.74,gold],[.48,3.88,cream]],8);
        L.box(x,.4,z-.75,.08,2.95,.048,warm);
      }
    }
    for(let j=0;j<n;j++){
      const x=s0+(j+.5)*step;
      b(x,0,z-.278,2.22,3.22,.08,'#214368');
      for(const dx of [-.98,0,.98])b(x+dx,0,z-.375,.057,3.16,.078,gold);
      for(const dx of [-.22,.22])L.box(x+dx,1.1,z-.402,.046,.63,.045,warm);
      for(let h=0;h<6;h++)pennant(x+(h-2.5)*1.1,3.51,z-2.53,.37,h);
    }
    // 观景层的海浪顶棚、栏杆和立体店标。
    for(let j=0;j<d-1;j+=2)b(s0+.5+j,H+.35,z+.13,.05,1.12,.08,ink);
    b(xm,H+1.4,z+.13,d,.075,.12,ink);
    for(let j=0;j<Math.floor(d/11);j++){
      const x=s0+j*11+6;
      for(const dz of [3,9])q.tube(x,H+.41,z+dz,.114,2.53,ink,7);
      for(let i=0;i<12;i++){
        const line=(a,r)=>[x+cos(a)*r,H+4.46-.38*r+.23*sin(a*3),z+6+sin(a)*r*.78];
        q.panel([line(i*TAU/12,.01),line((i+1)*TAU/12,.01),line((i+1)*TAU/12,5.33),line(i*TAU/12,5.33)],i%2?'#e4dec6':cream);
      }
    }
    if(floors===3){
      b(xm,H-3.66,z-.71,16.6,3.26,.86,ink);
      sign(xm,H-3.49,z-1.18,16,2.95,'厦门海上世界','#205076',cream,PI,'XIAMEN   ·   SEA   WORLD');
      for(const dx of [-1,1])L.box(xm+dx*8.11,H-3.6,z-1.16,.08,3.1,.07,warm);
    }
  }
  // 售票亭与登舱平台。内侧坡道和净空不变。
  b(-36,3.31,18,5.36,.22,4.12,blue);
  L.box(-36,3.28,15.9,5.25,.086,.138,warm);
  sign(-36,2.23,16.23,4.04,.83,'潮汐之眼 · 售票处','#184b70',cream,PI);
  for(const side of [-1,1]){
    b(-36+side*1.74,.1,16.28,.22,2.18,.25,blue);
    L.box(-36+side*1.48,.17,16.29,.04,2.11,.07,warm);
    for(let j=0;j<3;j++)b(-36+side*1.95,.31+j*.54,16.3,.17,.17,.17,gold);
    const z=-2+side*4.6;
    b(-42,1.94,z,18.07,.092,.1,ink);
    for(let j=0;j<9;j++){
      const x=-50+j*2;
      b(x,.1,z,1.93,1.64,.15,blue);
      L.box(x,.35,z+side*.08,1.79,.12,.106,j%2?rose:aqua);
      b(x,.63,z+side*.098,1.68,.99,.09,'#1d3658');
    }
    if(side<0){
      b(-42,2.84,z+.1,18.06,.061,.085,gold);
      sign(-42,.61,z-.2,7.7,1.02,'潮汐之眼','#1e365a',cream,PI,'EYE   OF   THE   TIDE');
    }
    for(let j=0;j<6;j++){
      const x=-49+j*2.86;
      b(x,1.885,-2+side*2.43,2.64,.014,.096,'#fcd075');
    }
  }
  b(-42,1.882,-2,17.94,.01,8.96,'#a46f55');
  for(let j=0;j<26;j++)b(-42,1.893,-6.4+j*.337,17.93,.005,.012,'#794f44');
  // 站台两端支架上的晚风灯帘。
  for(const s of [-1,1]){
    b(-42,21,s*7.29-2,14.6,.99,.62,ink);
    sign(-42,21.04,s*7.66-2,14.32,.92,'潮汐之眼    EYE OF THE TIDE','#26375b',cream,s>0?0:PI);
    for(let i=-16;i<=16;i++){
      const h=1.41+.8*cos(.59*i);
      pennant(-42+.435*i,21-h,s*7.29-2,h,i);
    }
  }
  // 交织的双心水景，拱形水帘的光点取自同一条抛物线。
  const X=30,Z=8;
  for(let i=0;i<20;i++){
    const a=i*TAU/20,pt=(u,d=3.16+1.87*u)=>[X+cos(a)*d,1.25+3.48*u-4.08*u*u,Z+sin(a)*d];
    for(let j=0;j<8;j++)L.beam(...pt(j/8),...pt((j+1)/8),.027,j%2?aqua:'#a1dbfa',4);
    L.oval(...pt(1),.21,.08,.21,aqua,6);
    dot(...pt(.43),aqua);
  }
  L.turn(X,0,Z,[[6.78,.36,rose],[6.79,.48,warm]],48);
  for(let i=0;i<2;i++){
    const heart=a=>[X+2.45*sin(a)**3,7.36+.148*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)),Z+.47*i];
    for(let j=0;j<60;j++){
      const p=heart(j*TAU/60);
      L.beam(...p,...heart((j+1)*TAU/60),.12,i?rose:warm,6);
      if(j%2===0)dot(...p,i?rose:warm);
    }
    q.tube(X,4.36,Z+.47*i,.109,.58,gold,9);
  }
  // 栈桥上的花廊；外缘柱贴着既有栏杆，中间留给步行和合影。
  for(let s=-102;s<=84;s+=6){
    const z=coast(s).tc;
    if((s>-70&&s<-13)||(s>=46&&s<=78)||Math.abs(s-20)<5)continue;
    for(const u of [.37,8.84]){
      q.tube(s,0,z+u,.077,3.53,ink,7);
      q.tube(s,.12,z+u,.13,.31,gold,8);
      L.oval(s,3.65,z+u,.13,.28,.13,warm);
      dot(s,3.65,z+u,warm);
    }
    const arch=u=>[s,3.37+1.52*sin(PI*u),z+.37+8.47*u];
    for(let j=0;j<14;j++){
      beam(...arch(j/14),...arch((j+1)/14),.064,gold,5);
      const [x,y,t]=arch(j/14);
      oval(x,y,t,.3,.28,.4,'#396f52',6);
      L.oval(x+.04,y-.11,t,.22,.21,.22,j%2?rose:cream,6);
      if(j>1&&j<13)pennant(s,y-.44,t,.35,j);
    }
  }
  q.done(.86,2.3);
}
