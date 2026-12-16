// 晓春楼的高低两翼、外廊、架空水脚及花展馆的蚵壳墙和盆景台。
// https://xm.fjdsfzw.org.cn/2024-01-22/content_135292.html
// https://lyzz.visitbeijing.com.cn/news/detail?id=12017
// https://www.sohu.com/a/526394123_404519
const {PI,sin,cos,abs}=Math;
const white='#f8efde',gray='#c7bda5',wood='#744c37',bronze='#4b3e30',glaze='#3a7b62';
export function roof(k,x,y,z,w,d,h){
  const {q,fine}=k;
  q.box(x,y-.17,z,w-.6,.32,d-.55,white,.196);
  q.box(x,y-.313,z,w-1.02,.122,d-.981,'#843c2b',.234);
  q.box(x,y-.233,z,w-.426,.119,d-.386,'#f3ca88',.42);
  const steps=[-1,-.96,-.9,-.79,-.49,0,.49,.79,.9,.96,1];
  for(const a of [-1,1]){
    function P(u,t){
      const fold=.058*u*u+.166*u**6+.52*u**18;
      return [x+u*w*.5,y+fold*(1-.42*t)+h*(.46*t+.54*t*t),z+a*d*.5*(1-t)];
    }
    for(let j=0;j<steps.length-1;j++){
      const u=steps[j],v=steps[j+1];
      for(let i=0;i<3;i++)q.face([P(u,i/3),P(v,i/3),P(v,(i+1)/3),P(u,(i+1)/3)],['#4b9478',glaze,'#2c6857'][i],.172);
      q.beam(P(u,0),P(v,0),.176,white,.29,.28);
      if(a===1)q.beam(P(u,1),P(v,1),.253,white,.32,.237);
    }
    const count=Math.floor(w/.247);
    for(let j=1;j<count;j++){
      const u=2*j/count-1;
      for(let i=0;i<3;i++)fine.beam(P(u,i/3),P(u,(i+1)/3),.068,j%2?'#7db593':'#56957b',.237);
      fine.orb(...P(u,0),.086,.078,.111,'#558463',.181);
    }
    for(const b of [-1,1]){
      const e=P(b,1);
      for(let i=0;i<5;i++){
        const p=P(b,i/5),r=P(b,(i+1)/5);
        q.face([p,r,[r[0],y-.169,r[2]],[p[0],y-.169,p[2]]],white,.216);
        q.beam(p,r,.24,white,.272,.22);
      }
      q.beam(e,[e[0]+b*.38,e[1]+.481,z],.193,white,.29);
      q.beam(P(b,0),P(b*1.04,-.021),.177,white,.261);
      fine.box(x+b*(w*.5+.007),y+h*.412,z+a*.336,.056,.42,.49,bronze,.274);
    }
  }
}
function windowRow(k,x,y,z,w,h,bays,a=0){
  const {q,fine}=k,D=w/bays;
  const p=(u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)];
  function slab(u,b,v,W,H,c,g,depth=.075){
    const [X,Z]=p(u,v);
    q.box(X,y+b,Z,W,H,depth,c,g,a);
  }
  slab(0,0,0,w+.09,h+.082,bronze,.156,.115);
  for(let i=0;i<bays;i++){
    const t=(i+.5)*D-w/2;
    slab(t,0,.055,D-.096,h-.157,i%2?'#56747a':'#3b5e65',i%3?'#b17539':'#f4b35a');
    slab(t,-h*.297,.119,D-.043,.074,bronze,.171);
    slab(t,h*.316,.119,D-.043,.069,wood,.165);
    if(i%2){
      const [u,v]=p(t,.122);
      fine.box(u,y,v,.038,h-.12,.044,wood,.176,a);
    }
    const [u,v]=p(t,.13);
    fine.box(u,y+h*.072,v,D-.11,.048,.03,'#a4d5d8',.119,a);
  }
  slab(0,-h*.5-.049,.096,w+.39,.141,'#9e8373',.184,.299);
}
function rails(k,u,v,x,z,H){
  const {q,fine}=k;
  const L=Math.hypot(u-x,v-z),n=Math.ceil(L/2.16),p=(t,h)=>[u+(x-u)*t,H+h,v+(z-v)*t];
  for(const h of [.064,.296,.971])q.beam(p(0,h),p(1,h),.118,h>.6?wood:gray,.208);
  for(let i=0;i<=n;i++){
    q.box(...p(i/n,.511),.155,1.117,.153,white,.236);
    q.box(...p(i/n,1.093),.191,.09,.197,'#a67742',.36);
    if(i<n)for(let j=1;j<7;j++){
      const t=(i+j/7)/n;
      fine.beam(p(t,.286),p(t,.964),.054,j%3?gray:wood,.199);
    }
  }
}
export function watersideHall(k){
  const {q,fine,sign}=k;
  // OSM 486518711：从东南岸看，左侧双层主楼，右侧退后 4.65 米的一层偏厅。
  k.pose(-562,-2031,.701);
  const H=3.727,level=4.036;
  function stage(x,z,w,d){
    q.box(x,H-.279,z,w,.52,d,'#837b69',.157);
    q.box(x,H-.062,z,w+.078,.124,d+.054,'#dfd0b3',.213);
    k.flat(x,z,w,d,H);
    for(let i=1;i<w/.828;i++)fine.box(x-w/2+i*.828,H+.006,z,.021,.012,d,'#b59379',.181);
    const n=Math.ceil(w/3.8);
    for(let j=0;j<=n;j++)for(const s of [1,-1]){
      const u=x-w/2+.362+(w-.724)*j/n,v=z+s*(d*.5-.36);
      q.box(u,H/2-.351,v,.472,H+.2,.471,gray,.197);
      q.box(u,H-.617,v,.782,.418,.816,white,.245);
      q.box(u,1.394,v,.541,.442,.54,'#77836c',.116);
    }
  }
  stage(-7.633,2.146,14.341,16.48);
  stage(7.793,-3.341,16.543,18.822);
  rails(k,-14.741,10.241,-.61,10.241,H);rails(k,-.61,10.241,-.61,6,H);
  rails(k,-.61,5.968,15.944,5.968,H);rails(k,15.944,5.968,15.944,-11.202,H);
  rails(k,-14.741,10.241,-14.741,.066,H);
  for(const [x,z,w,d] of [[-7.633,1.114,12.694,11.47],[4.42,-.751,9.771,7.224],[11.025,-4.527,7.367,15.977]])k.solid(x,z,w,d,H-1,H+7);
  for(let story=0;story<2;story++){
    const h=H+story*level;
    q.box(-7.633,h+1.997,1.112,12.689,4.014,11.471,white,.184);
    q.box(-7.633,h+.251,1.112,12.869,.536,11.629,'#bda98a',.238);
    for(let j=0;j<3;j++){
      const u=-7.633+(j-1)*4.167,door=j===1;
      windowRow(k,u,h+(door?1.569:1.962),6.887,3.457,door?2.971:2.206,4);
      windowRow(k,u,h+1.967,-4.689,3.436,2.271,4,PI);
      if(!story)fine.box(u,h+3.432,6.988,2.664,.093,.116,'#ffda8c',1.16);
    }
    for(const side of (story===0?[1]:[-1,1]))for(let j=0;j<3;j++)windowRow(k,-7.633+side*6.396,h+2.062,1.11+(j-1)*3.552,2.36,2.063,3,side*PI/2);
    if(story===0){
      q.box(-7.63,h+level-.176,8.097,13.958,.291,3.484,white,.254);
      rails(k,-14.488,9.783,-.781,9.783,h+level);
      for(const u of [-14.484,-.78])rails(k,u,9.781,u,6.817,h+level);
    }
    for(let j=0;j<5;j++){
      const x=-14.167+3.267*j;
      q.box(x,h+1.98,9.335,.236,4.023,.243,story?'#87574b':white,.244);
      q.box(x,h+3.687,9.335,.486,.35,.458,white,.24);
      if(!story)k.solid(x,9.335,.236,.243,H-.371,H+4.114);
    }
  }
  roof(k,-7.634,H+8.03,2.197,14.68,16.281,2.04);
  q.box(4.42,H+1.865,-.751,9.771,3.73,7.224,white,.197);
  q.box(10.81,H+1.856,-4.527,7.758,3.721,15.978,white,.19);
  windowRow(k,3.928,H+1.756,2.892,7.883,2.625,9);
  windowRow(k,11.042,H+1.924,3.512,6.484,2.017,7);
  for(let j=0;j<3;j++)windowRow(k,14.752,H+1.777,-.16-4.46*j,3.566,2.537,4,PI/2);
  for(let j=0;j<=5;j++){
    const u=.006+j*3.072;
    q.box(u,H+1.907,5.497,.188,3.925,.195,wood,.173);
    k.solid(u,5.497,.19,.188,H-.341,H+3.95);
    if(j<5){
      fine.box(u+1.536,H+3.593,5.471,3.111,.135,.14,bronze,.273);
      fine.box(u+1.536,H+3.467,5.465,2.641,.062,.063,'#ffd689',.636);
    }
  }
  roof(k,4.028,H+3.849,.242,9.357,11.728,1.326);
  roof(k,11.289,H+3.958,-3.57,9.423,19.421,1.613);
  for(const x of [-7.64,11.07])sign(x,H+3.419,x<0?7.113:3.619,x<0?3.44:2.07,.61,x<0?'中山公园史迹馆':'晓春','','#303527','#f4d99c',0);
  // 门外看展板，南侧楼梯通临湖檐廊。上层和展室仅建外观。
  stage(-15.817,1.656,2.055,15.49);
  rails(k,-16.717,.181,-16.717,9.261,H);
  rails(k,-16.717,9.261,-14.786,9.261,H);
  const base=k.level(-20.33,-2.327)+.131;
  for(let i=0;i<9;i++){
    const h=base+(H-base)*(i+1)/9,u=-20.526+(i+.5)*.413;
    q.box(u,h-.237,-2.326,.428,.469,4.284,white,.226);
    fine.box(u-.187,h-.005,-2.326,.064,.022,4.285,'#a7906a',.286);
  }
  k.rectangle(-18.667,-2.326,3.761,4.29,t=>base+(H-base)*(t+1.868)/3.738);
  for(const a of [-4.442,-.225]){
    q.beam([-20.461,base+.918,a],[-16.824,H+.942,a],.103,wood,.286);
    for(let i=0;i<=4;i++)q.box(-20.444+i*.9,base+.436+(H-base)*i/4,a,.125,1.121,.125,white,.187);
  }
  for(let i=0;i<3;i++){
    const z=-2.722+3.609*i;
    q.box(-14.045,H+1.949,z,.176,1.879,2.714,wood,.205);
    q.box(-14.141,H+1.949,z,.065,1.676,2.612,'#f4edd7',.206);
    q.box(-14.151,H+3.143,z,.227,.092,2.524,'#ffde99',.75);
    sign(-14.185,H+1.949,z,2.514,1.559,['园林记忆','南门旧影','晓春往事'][i],'中山公园  ·  史迹馆','#f4edd7','#5c412b',-PI/2);
  }
  k.pose();
}
export function flowerHouse(k){
  const {q,fine,sign}=k;
  k.pose(-491.63,-2064.927,-.064);
  const H=2.453;
  q.box(0,H-.471,0,23.862,.933,12.687,'#b2977f',.191);
  k.flat(0,0,23.862,12.68,H);
  q.box(0,H+2.034,0,20.124,4.1,9.289,white,.187);
  k.solid(0,0,20.126,9.292,H-1,H+4.2);
  for(let j=0;j<2;j++){
    const s=j===0?1:-1;
    q.box(0,H+.237,4.68*s,20.043,.446,.16,'#b7664a',.236);
    for(let i=-2;i<=2;i++)windowRow(k,i*3.887,H+(i===0?1.58:2.13),s*4.68,2.872,i===0?3.1:2.119,3,j*PI);
    windowRow(k,s*10.11,H+2.133,0,6.327,2.07,6,PI/2*s);
    sign(0,H+3.552,s*4.896,2.731,.691,'花展馆','','#463028','#f2ce80',j*PI);
    for(let i=0;i<5;i++){
      const x=i*4.33-8.371,z=s*8.418;
      const g=k.level(x,z);
      q.box(x,g+.531,z,.755,1.172,.744,gray,.141);
      q.box(x,g+1.096,z,1.678,.161,1.116,white,.188);
      q.pole(x,g+1.332,z,.524,.324,i%2?'#7d4d3e':'#454353',.186,9,.683);
      q.beam([x,g+1.429,z],[x-.183,g+2.334,z+.031],.148,wood,.129);
      for(let m=0;m<4;m++){
        const a=m*2.399+i*.927;
        const X=x+.481*sin(a),Y=g+1.95+m*.189,Z=z+.372*cos(a);
        fine.beam([x-.134,g+1.782,z],[X,Y,Z],.093,wood,.13);
        q.orb(X,Y,Z,.478,.196,.417,['#1c5843','#568641','#366738','#829642'][m],.244,0,a);
      }
      k.solid(x,z,1.523,.979,g-.49,g+1.673);
    }
  }
  roof(k,0,H+4.177,0,22.033,11.286,2.006);
  // 盆景围墙。南北各留一扇八角洞门，借景两岸。
  for(const X of [-15.69,15.921]){
    for(const s of [-1,1]){
      q.box(X,3.78,s*4.839,.325,3.432,6.295,white,.162);
      q.box(X,5.546,s*4.741,.514,.225,6.922,glaze,.312);
      k.solid(X,s*4.839,.32,6.296,1.5,5.771);
      q.beam([X,4.444,s*1.735],[X,5.48,s*.733],.294,glaze,.289,.313);
      q.box(X,3.282,s*1.682,.387,2.46,.153,glaze,.193);
      for(let m=0;m<2;m++){
        const Z=s*(3.12+3.113*m);
        for(const a of [-1,1]){
          const W=X+a*.176;
          fine.box(W,3.63,Z,.043,1.216,1.937,'#8c735e',.16);
          for(let j=-3;j<=3;j++)fine.box(W+.028*a,3.63,Z+j*.246,.065,1.177,.063,'#ead8af',.293);
        }
      }
    }
    q.box(X,5.512,0,.578,.202,3.98,glaze,.278);
  }
  k.pose();
}
