// 以实际可走进的店面、收银口和餐桌作为锚点。左右反向的铺位只反转横坐标，不反写招牌。
import {carve,crafted} from './finish_carve.js?v=1012';
import {gold,shell,blue,oil,jade,red,amber,oak,tea,pearl,printWall,carpet,kettle,readingLamp,posy,book,bottle} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';

const {PI,sin,cos,min,abs}=Math;
const ebony='#392737',wine='#872b37',royal='#193958',mint='#459a93',cream='#ffeac6',light='#fff3ca';
const pair=[-1,1];

export function jewelStand(k,x,y,z,tone=blue,ry=0,size=1){
  const {box,ball,pot,line,ring}=k;
  k.at(x,y,z,ry,size,()=>{
    k.shade(0,.004,0,.405,.284);
    box(tone,0,.017,0,.357,.034,.227,.034);
    box(gold,0,.036,0,.319,.012,.204,.018);
    pot(tone,0,.04,0,[[.001,.155,.66],[.028,.146],[.152,.183],[.185,.18,1.2],[.207,.105],[.28,.074],[.331,.081]],18,.593);
    const q=[];
    for(let i=-6;i<=6;i++){
      const t=i/6,u=.11*t,v=.115+.153*t*t,w=.106-.087*t*t;
      q.push([u,v+.019,w]);ball(abs(i)%2?gold:light,u,v+.019,w,.009,.009,.009,6,0,.2);
    }
    line(gold,q,.0046,5,.29);
    ball(gold,0,.118,.11,.027,.035,.017,8,0,.2);
    ball(tone===wine?'#8af1df':'#61c8ef',0,.12,.124,.02,.024,.01,7,0,.35);
    ball(light,-.006,.127,.133,.006,.007,.005,6,0,.44);
    ring(gold,0,.368,0,.081,.048,.004,.1);
  });
}

function watch(k,x,y,z,color){
  k.at(x,y,z,.1,1,()=>{
    const {box:b,ball}=k;
    b(ebony,0,.021,0,.183,.042,.184,.017);
    ball(shell,0,.083,0,.079,.061,.063);
    for(let j=-4;j<=4;j++){
      const a=j*.38;
      b(gold,0,.083+.065*cos(a),.071*sin(a),.035,.017,.022,.006);
    }
    b(color,0,.113,.071,.069,.071,.018,.012);
    b(cream,0,.113,.083,.004,.044,.002);
    b(cream,.01,.113,.084,.023,.004,.002);
  });
}

export function saleBag(k,x,y,z,c=wine,s=1,r=0,title='鹭岛'){
  k.at(x,y,z,r,s,()=>{
    k.shade(0,.003,0,.373,.188,.28);
    k.box(c,0,.159,0,.337,.318,.139,.009);
    k.box(ebony,0,.318,0,.306,.003,.112);
    for(const a of pair){
      k.line(gold,[[-.074,.287,.072*a],[-.074,.358,.072*a],[-.045,.411,.072*a],[.042,.411,.072*a],[.074,.358,.072*a],[.074,.287,.072*a]],.006);
      k.box(gold,0,.036,.07*a,.333,.009,.003);
    }
    k.sign(0,.173,.071,.243,.087,title,'',c,shell);
  });
}

function ballGame(k,x,y,z,r,c){
  k.at(x,y+r,z,-.49,1,()=>{
    k.shade(0,-r+.003,0,r*1.7,r*1.55);
    k.ball(c,0,0,0,r,r,r,12);
    for(let j=0;j<4;j++){
      const a=j*PI/4;
      k.line(oil,Array.from({length:17},(_,i)=>{const t=i*PI/8;return [r*sin(t)*sin(a),r*cos(t),r*sin(t)*cos(a)]}),.004,4);
    }
    k.ring(oil,0,0,0,r,r,.004,0,18);
  });
}

function phones(k,x,y,z,tone){
  k.at(x,y,z,0,1,()=>{
    const {box:b,line,disk}=k;
    disk(oil,0,.01,0,.124,.02,14);
    b(gold,0,.211,-.031,.018,.398,.022);
    b(oil,0,.412,-.009,.097,.024,.071,.008);
    const arc=[];
    for(let i=-7;i<=7;i++){
      const a=i*.245;arc.push([.139*sin(a),.282+.157*cos(a),0]);
    }
    line(tone,arc,.019,7);
    for(const a of pair){
      k.ball(ebony,.106*a,.222,0,.032,.074,.063);
      k.ball(tone,.136*a,.222,0,.034,.077,.062);
      k.ball(gold,.165*a,.223,0,.011,.047,.039);
    }
  });
}

export function plush(k,x,y,z,s=1,c=amber,ry=0){
  k.at(x,y,z,ry,s,()=>{
    const {ball:B}=k;
    k.shade(0,.004,0,.42,.4);
    B(c,0,.187,0,.155,.187,.14,10);
    B(cream,0,.177,.085,.111,.129,.066,8);
    B(c,0,.385,.013,.191,.168,.163,12);
    B(cream,0,.345,.137,.09,.057,.055,10);
    for(const a of pair){
      B(c,.131*a,.51,0,.071,.071,.054,9);
      B('#f89883',.132*a,.507,.025,.05,.052,.036,8);
      B(oil,.069*a,.398,.166,.019,.023,.016,7);
      B(shell,.066*a,.404,.179,.008,.008,.006,7,0,.44);
      B(c,.155*a,.226,.033,.052,.071,.05,8);
      B(c,.108*a,.066,.083,.072,.067,.082,8);
      B(cream,.108*a,.061,.147,.041,.038,.024,7);
      B(wine,.046*a,.263,.147,.054,.031,.013,8);
    }
    B(oil,0,.355,.191,.025,.015,.013,7);
    B(red,0,.263,.15,.017,.023,.017,7);
  });
}

function lined(k,x,y,z,w,h,title,subtitle,tone=blue,ink=shell){
  k.box(tone,x,y,z,w+.042,h+.052,.052,.019);
  k.box(gold,x,y,z+.029,w+.026,h+.026,.012);
  k.sign(x,y,z+.043,w,h,title,subtitle,tone,ink);
}

function crest(k,x,y,z,w,tone,a=0){
  k.at(x,y,z,a,1,()=>{
    k.box(tone,0,0,0,w,2.38,.067,.031);
    for(let i=-6;i<=6;i++)k.box(i%2?gold:shell,i*w*.071,0,.038,.014,1.9+cos(i*.53)*.36,.018,.004);
    for(let s of pair)k.box(gold,0,s*1.173,.042,w,.041,.018);
  });
}

function fitted(k,q,mall,a){
  const {shop:s,u1:u,v1:d}=q,{kind:t,name:n}=s,{sign,box:b,ball:B}=k;
  const mx=mall==='mixc',lux=t==='jewelry'||/路易/.test(n);
  if(t==='jewel'||t==='jewelry'){
    const r=lux?ebony:wine,back=d-(lux?1.9:2.2);
    carpet(k,0,.031,-4.94,lux?3.15:3.26,5.87,r,'#edc17b');
    if(!lux){
      for(const h of [.113,.849])b(gold,0,h,-back+.37,4.4,.026,.032);
      for(const a of pair){
        for(let i=0;i<3;i++){
          const v=3.77+i*1.19;
          jewelStand(k,a*2.64,1.181,-v,i%2?blue:wine,-a*1.11,1.18);
          watch(k,a*2.64,1.185,-v-.436,wine);
        }
        crest(k,a*2.89,1.795,-d+.15,1.36,wine);
        for(let j=0;j<3;j++)printWall(k,a*(u-.13),1.98,-(2.2+2.61*j),1.63,1.81,-a*PI*.5,1+2*j,gold);
        for(const y of [.101,.843])b(gold,a*2.228,y,-5,.021,.035,3.36);
        for(let i=-4;i<=4;i++)b('#e2bc82',a*2.245,.47,-5+i*.36,.021,.697,.021);
      }
      lined(k,0,2.301,-d+.195,3.39,.796,n,'珍藏系列    /    JEWELLERY',r,'#ffe5aa');
    }
    for(let j=-2;j<=2;j++){
      const y=lux?1.236:1.181;
      jewelStand(k,j*.701,y,-back,j%2?wine:blue,-j*.18,1.21+(2-abs(j))*.13);
    }
  }else if(t==='book'){
    for(const [i,[x,z,name]] of [[-2.2,3.6,'旅行与地理'],[2.2,3.6,'设计与艺术'],[0,6,'闽南故事']].entries()){
      const tone=[jade,wine,blue][i];
      readingLamp(k,x,.781,-z+.07,.884,tone);
      lined(k,x,.578,-z+.511,1.04,.3,name,'BOOKS    /    0'+(i+1),tone);
      b(gold,x,.132,-z+.51,1.966,.032,.017);
      for(let s of pair)b(oak,x+.952*s,.405,-z+.502,.056,.747,.023);
      k.shade(x,.035,-z,2.259,1.21,.384);
    }
    carpet(k,0,.039,-4.476,min(6.88,2*u-2.5),4.99,'#663931','#dbac72');
    posy(k,a*1.134,1.09,-d+1.23,1.21,blue);
    book(k,-.257*a,1.09,-d+1.17,.17,'岛屿志',wine);
    for(const h of [.14,.96])b(gold,0,h,-d+1.561,3,.025,.037);
  }else if(t==='digital'){
    for(let i=-1;i<=1;i++){
      const z=i?3.6:6.4,w=i?min(3,u*.62):min(4.4,u*1.1),x=i*min(2.4,u*.53);
      const tone=[blue,ebony,jade][i+1];
      phones(k,x-w*.357,.92,-z-.339,tone);
      phones(k,x+w*.357,.92,-z-.339,i?pearl:blue);
      b(oil,x,.523,-z,w-.58,.514,.524,.026);
      lined(k,x,.549,-z+.272,w-.736,.357,['创作设备','移动生活','随身音频'][i+1],'DIGITAL   /   0'+(i+2),tone);
      for(const s of pair)b(gold,x+s*(w-.604)*.5,.519,-z+.274,.017,.47,.024);
      k.shade(x,.028,-z,w+.27,1.065);
    }
  }else if(t==='sport'||t==='sport2'){
    const z=-6.643;
    for(let j=-2;j<=2;j++)ballGame(k,j*.4,.498,z,.156,[shell,'#d5793e',mint,amber,'#d26628'][j+2]);
    for(let j of pair){
      const x=j*min(u*.44,2.72);
      b(royal,x,.34,-3.733,1.832,.54,.015);
      lined(k,x,.344,-3.711,1.752,.411,lux?'当季鞋履':j===1?'公路跑鞋':'城市运动',lux?'FOOTWEAR':j===1?'ROAD    /    02':'URBAN    /    01',royal);
      for(let s of pair)b(amber,x+s*.952,.344,-3.739,.027,.563,.024);
      k.shade(x,.046,-4.22,2.284,1.21);
      if(!lux)for(let i=0;i<17;i++)b(i%4===0?red:pearl,j*1.171,.044,-1.45-.451*i,i%4===0?.28:.157,.005,.035);
    }
    if(lux)carpet(k,0,.041,-4.46,2.45,6.39,ebony,gold);
    else sign(0,.047,-2.28,1.976,.527,'试 跑 区','RUNNING   /   5 m',royal,cream,0,true);
  }else if(t==='cloth'){
    const col=lux?ebony:mx?'#6c4434':wine;
    carpet(k,0,.037,-4.95,2.108,6.793,col,cream);
    for(const s of pair){
      const x=s*2.21,z=-4.62;
      k.shade(x,.034,z,2.402,1.164);
      saleBag(k,x+s*.963,.154,z-.056,col,.73,.18*s,n);
      lined(k,x,.091,z+.444,1.34,.148,s<0?'本 季 新 品':'经 典 系 列','',col);
      printWall(k,s*2.403,2.016,-d+.119,1.394,2.288,0,s>0?1:0);
      crest(k,s*.731,2.016,-d+.106,1.38,col);
    }
    lined(k,0,2.762,-d+.192,2.81,.716,n,'COLLECTION   /   厦门',col);
    saleBag(k,a*(u-3.01),1.022,-d+2.39,col,.932,-.19,n);
  }else if(t==='kidswear'||t==='kids'||t==='toy'){
    const tiny=t==='kidswear';
    if(tiny){
      carpet(k,0,.029,-4.52,2.918,4.89,'#427b8d',cream);
      for(const s of pair)plush(k,s*.282,.319,-4.031,.538,s>0?red:amber,s*.31);
      for(let j=-2;j<=2;j++){
        b(['#dc6258',blue,jade,amber,mint][j+2],j*.641,3.159,-d+.241,.551,.603,.161,.084);
        sign(j*.641,3.158,-d+.326,.49,.461,'ISLET'[j+2],'',royal,cream);
      }
    }else if(t==='kids'){
      for(let i=0;i<72;i++){
        const j=i%9,h=i/9|0;
        B([red,amber,mint,'#f9c26c','#779fd5'][i%5],-5.61+j*.402+.043*sin(h),.515+.021*cos(i),-4.43-h*.44,.199,.199,.199,7);
      }
      plush(k,4.06,1.924,-7.8,1.4,amber);
      for(let j=-2;j<=2;j++)plush(k,j*.558,.023,-d+.72,.864,j%2?amber:mint,j*.17);
      carpet(k,0,.025,-5.5,3.372,6.241,'#de8460',cream);
    }else{
      carpet(k,0,.043,-3.599,3.16,4.263,'#24848d',cream);
      for(const a of pair)printWall(k,a*1.307,1.832,-d+.176,1.856,2.033,0,a>0?2:1);
    }
  }
}

export function paddedSeat(k,x,z,angle,tone,style=0,base=.45,width=.43){
  k.at(x,base,z,angle,1,()=>{
    k.box(tone,0,.035,0,width+.019,.074,.446,.072);
    k.box(style===1?gold:oak,0,-.007,0,width+.026,.022,.45,.031);
    if(style===3)return;
    const head=style===2?.329:.475;
    for(let s of pair)k.box(style?oak:tea,s*(width*.43),head*.514,-.185,.044,head,.043,.011);
    if(style===2){
      k.box(tea,0,head,-.184,width,.154,.06,.026);
      k.box(gold,0,head,-.152,width-.046,.025,.005);
    }else{
      k.box(tone,0,head-.068,-.197,width+.029,.238,.097,.044);
      k.box(style?gold:oak,0,head+.061,-.197,width+.024,.021,.087,.009);
      for(let s of pair)k.ball(gold,s*width*.238,head-.048,-.149,.014,.014,.007,6);
    }
  });
}

function buffet(k,q,mall,flip){
  const {u1:u,v1:d,shop:{kind:t,name:n}}=q,{box:b,disk,ball:B,ring,sign,line,at,shade}=k;
  const dark='#362526',rose='#b73d34',mx=mall==='mixc';
  const tones={hotpot:wine,seafood:blue,tea:jade,bbq:'#37271e',nw:'#a7352b',cafe:jade,food:wine,burger:red};
  const tone=tones[t]||blue;
  const tag=(x,y,z,name,col=tone)=>{
    b(col,x,y+.096,z,.134,.191,.043,.008);
    sign(x,y+.098,z+.025,.123,.146,name,'',col,cream);
  };
  const ribs=(x,z,w,y,col)=>{
    b(col,x,y*.48,z,w,y*.919,.029);
    for(let j=0;j<=w/.129;j++)b(j%5?oak:gold,x-w*.5+.129*j,.5*y,z+.024,.029,.844*y,.032);
    for(let h of [.054,y-.036])b(gold,x,h,z+.019,w,.034,.064);
  };
  const work=(x,y,z,w)=>{
    for(let i=-1;i<=1;i++){
      const X=x+i*w*.306;
      if(i===1)kettle(k,X,y,z,.87,tone,0,true);
      else if(i===-1)for(let t=-1;t<=1;t++)bottle(k,X+t*.143,y,z,[wine,jade,amber][t+1],1.12);
      else for(let j=0;j<4;j++){disk(cream,X,y+.019+j*.039,z,.165,.031,12);ring(tone,X,y+.036+j*.039,z,.166,.166,.006);}
    }
  };
  function roast(x,z){
    for(let i=-1;i<=1;i++){
      at(x+i*.113,.809,z-.035*i,.017+i*.187,1,()=>{
        b('#b65837',0,.014,0,.088,.028,.148,.019);
        for(let j=-2;j<=2;j++)b(j%2?'#77351e':'#ec9455',0,.028,j*.025,.078,.006,.009,.002);
      });
    }
    for(let j=0;j<9;j++)b(oil,x-.2+j*.05,.807,z,.008,.006,.285);
    for(const y of [1.758,1.806,1.86])ring(gold,x,y,z,.321-.98*(y-1.75),.321-.98*(y-1.75),.012,.27,22);
  }
  if(t==='cafe'){
    for(const [x,v] of [[-2.2,2.4],[2.2,2.4],[1.9,5.6]]){
      const z=-v;
      ring(gold,x,.746,z,.451,.451,.009);
      for(const s of pair){
        paddedSeat(k,x+s*.75,z,-s*PI*.5,'#356d62',1);
        b(oak,x+s*.971,.682,z,.056,.532,.435,.017);
      }
      shade(x,.021,z,2.314,1.14,.232);
      tag(x,.762,z-.287,'咖啡');
      b(tone,x+.071,.769,z+.228,.314,.007,.092,.018,-.099);
    }
    ribs(-.6,2.2-d+.387,5.194,1.05,tea);
    lined(k,-.583,.627,2.2-d+.455,2.521,.46,'海风烘焙','SLOW COFFEE    /    BAKERY',jade);
    const z=-d+2.201;
    for(const s of pair)posy(k,-.6+s*2.356,1.1,z,.946,blue,-1);
    for(let j=-1;j<=1;j++)at(-.887+j*.193,1.101,z+.143,-.12*j,.59,()=>bun(k,j?'可颂':'草莓蛋糕'));
    carpet(k,0,.024,-4.392,1.878,6.228,jade,gold);
  }else if(t==='food'&&mx){
    for(const x of [-1.8,1.8])for(const z of [-2.6,-5.6]){
      shade(x,.024,z,2.07,2.07,.158);
      for(let j=0;j<4;j++){
        const a=j*PI*.5;
        const X=x+.7*sin(a),Z=z+.7*cos(a);
        disk(tone,X,.471,Z,.194,.054,14);ring(gold,X,.458,Z,.191,.191,.012);
        for(const s of pair)b(oak,X+s*.135,.194,Z,.044,.39,.044);
      }
      for(let s of pair)b(gold,x+s*.453,.766,z,.024,.028,.972);
      tag(x-.364,.792,z-.35,'茶');
    }
    ribs(0,1.963-d,6.352,1.05,wine);
    lined(k,0,.512,2.06-d,3.026,.58,'闽 南 家 宴','海 鲜    /    手 作 点 心',wine);
    for(const s of pair)kettle(k,s*2.866,1.1,1.6-d,.84,pearl,.27*s);
    carpet(k,0,.028,-4.328,1.345,6.362,wine,amber);
  }else if(t==='food'){
    const titles=['汤粉面','小笼蒸点','炭烤串烧','现烤点心','鲜活海产'];
    for(let j=-2;j<=2;j++){
      const x=j*(u*.5-1.2),col=[jade,wine,royal,'#a35d29',mint][j+2];
      ribs(x,1.873-d,3.976,1.04,col);
      lined(k,x,2.709,.459-d,3.731,.824,titles[j+2],'旺街档口    /    0'+(j+3),col);
      lined(k,x,.516,1.96-d,1.85,.424,titles[j+2],'',col);
    }
    for(const x of [-6.5,-2.2,2.2,6.5])for(const z of [-2.6,-5.6]){
      shade(x,.033,z,2.064,2.196);
      for(const s of pair)b(jade,x,.48,z+s*.75,1.592,.067,.339,.061);
    }
  }else if(t==='burger'){
    for(const [x,z] of [[-5,-2.4],[-1.7,-2.4],[1.7,-2.4],[5,-2.4],[-5,-5.2],[5,-5.2]]){
      for(const s of pair)paddedSeat(k,x+.75*s,z,-s*PI*.5,s>0?'#ffc15c':red,2,.45,.469);
      shade(x,.026,z,2.36,1.213);
      b('#c78143',x,.677,z,.953,.061,.957,.023);
      tag(x-.317,.754,z-.323,'取餐',rose);
    }
    const z=-d+2;
    for(let j=-1;j<=1;j++){
      const x=2.84*j;
      lined(k,x,.618,z+.451,2.616,.57,['点 餐','取 餐','自 助 取 餐'][j+1],'0'+(j+2)+'    /    ORDER',wine);
    }
    for(let j=0;j<4;j++)lined(k,flip*(-3.6+2.4*j),2.819,-d+.236,1.746,1.018,['牛肉堡','薯条','可乐','经典套餐'][j],'0'+(j+1)+'    /    菜单',j%2?amber:wine);
    for(const s of pair)saleBag(k,s*5.419,1.102,z+.087,wine,1.189,s*.12,'外带');
  }else if(t==='tea'||t==='seafood'){
    const fish=t==='seafood',r=fish?.75:.7;
    for(let side of pair)for(let v=fish?2.6:2.5;v<d-(fish?2.4:1.8);v+=fish?3:2.9){
      const x=side*u*.5,z=-v;
      k.pot(fish?royal:jade,x,.456,z,[[0,r*.84],[.204,r*.887],[.265,r*.886]],24);
      ring(gold,x,.685,z,r*.884,r*.884,.013);
      shade(x,.026,z,2.49,2.49,.2);
      for(let j=0;j<4;j++){
        const a=j*PI*.5+.4,X=x+cos(a)*(r+.3),Z=z-sin(a)*(r+.3);
        paddedSeat(k,X,Z,a-PI*.5,fish?blue:'#347267',1);
      }
    }
    for(let j=-1;j<=1;j++)lined(k,j*3.32,2.592,-d+.254,3.024,.751,(fish?['鲜活海产','闽南海味','当日现捞']:['现蒸点心','广式茶市','即席开茶'])[j+1],n,tone);
    if(fish){
      for(let x=-u+1;x<u-.8;x+=1.6){
        b(royal,x,.432,-d+1.011,1.438,.701,.06);
        for(let j=-1;j<=1;j++){
          const X=x+.424*j,y=1.315+.125*cos(x*3+2*j),z=-d+1.027;
          B(j?amber:cream,X,y,z,.131,.064,.033,8);B(oil,X+.087,y+.017,z+.032,.009,.01,.005,6);
          for(const a of pair)B(j?red:gold,X-.136,y+a*.027,z,.053,.039,.019,7);
          line(mint,[[X,.841,z],[X+.062,.945,z],[X,1.005+.043*j,z]],.017,4);
        }
      }
    }
  }else if(t==='hotpot'||t==='bbq'||t==='nw'){
    const hot=t==='hotpot',grill=t==='bbq';
    for(const s of pair){
      const x=s*u*.5+(hot?.3:grill?0:-s*.2);
      for(let v=grill?2.6:2.4;v<d-(hot?1.6:grill?2.2:2.4);v+=hot?2.5:2.6){
        const z=-v;
        shade(x,.031,z,2.145,2.213,.185);
        if(grill)roast(x,z);
        if(hot){
          for(const t of pair){
            k.line(gold,[[x+t*.276,.865,z-.094],[x+t*.353,.899,z-.077],[x+t*.353,.899,z+.077],[x+t*.276,.865,z+.094]],.011,5);
          }
          for(let j=0;j<4;j++)ring(j%2?gold:wine,x,2.229+j*.106,z,.168+(j===1||j===2?.076:0),.168+(j===1||j===2?.076:0),.016,.35);
          disk(gold,x,2.183,z,.111,.071);line(wine,[[x,2.153,z],[x,2.064,z]],.022,6);
        }
        for(const dir of pair)if(hot||grill){
          for(const side of pair)paddedSeat(k,x+side*(hot?.35:.3),z+.75*dir,dir>0?PI:0,tone,grill?2:0);
        }else b(wine,x,.487,z+dir*.75,1.69,.083,.341,.065);
      }
    }
    if(hot){
      carpet(k,0,.029,-d*.51,1.329,d-2.2,wine,gold);
      for(const a of pair)crest(k,a*1.616,1.762,-d+.227,1.439,wine);
      lined(k,0,1.876,-d+.286,2.269,.791,n,'热 汤    /    鲜 切',wine);
    }else if(grill){
      ribs(0,1.261-d,2.94,1.046,dark);lined(k,0,2.29,.228-d,3.029,.747,n,'炭 火    /    现 烤',tone);
      for(const s of pair)printWall(k,s*2.864,1.859,-d+.247,2.116,1.587,0,s+1);
    }else{
      ribs(0,1.218-d,2*u-1.25,1.0,dark);
      for(let j=-1;j<=1;j++){
        lined(k,j*3.52,2.148,.228-d,3.328,.914,['手工莜面','西北家常','现烤面点'][j+1],n,wine);
        work(j*3.52,1.002,-d+.9,3.033);
      }
    }
  }
}

function extras(k,q,mall,flip){
  const {shop:{kind:t},v1:d}=q;
  if(t==='cinema'){
    for(let i=0;i<2;i++){
      const z=-4.5-i*2;
      k.box('#7e4857',-1.2,.484,z,2.4,.11,.627,.061);
      k.box(wine,-1.2,.694,z-.251,2.39,.451,.112,.052);
      for(let j=-5;j<=5;j++)k.box('#975451',-1.2+j*.208,.734,z-.183,.179,.321,.034,.017);
    }
    lined(k,-3.8,.601,-d+3.421,3.942,.677,'售 票 处','CINEMA    /    TICKETS',wine,gold);
    for(let i=-1;i<=1;i++){
      const x=-3.8+i*1.206;
      k.box(oil,x,1.247,-d+3,.378,.209,.232,.026);
      lined(k,x,1.406,-d+3.126,.384,.222,'0'+(i+2),'',royal);
    }
    for(let i=0;i<3;i++){
      const x=5.3+(i-1)*.321;
      k.pot(red,x,1.61,-2.6,[[0,.077],[.228,.114]],12);
      for(let j=0;j<13;j++)k.ball(j%2?cream:amber,x+.082*cos(j*2.1),1.843+.032*sin(j*1.7),-2.6+.081*sin(j*2.1),.031,.034,.033,6);
    }
    lined(k,5.3,.684,-2.167,1.32,.417,'爆 米 花','POP CORN',wine);
  }else if(t==='market'){
    const sm=mall==='sm1';
    (sm?[-8,-4.5,-1,2.5,6]:[-5,-1.5,2]).forEach((x,i)=>{
      const z=sm?-3.273:-3.775,tone=[jade,royal,wine,blue,'#438477'][i];
      k.box(tone,x,.919,z,.879,1.789,.092,.031);
      lined(k,x,1.571,z+.064,.814,.363,['五谷','饮品','零食','调味','百货'][i],'0'+(i+1),tone);
      for(const h of [.263,.647,1.022]){
        k.box(cream,x,h,z+.119,.895,.034,.208,.013);
        for(let j=0;j<5;j++)bottle(k,x+(j-2)*.154,h+.017,z+.137,[gold,amber,wine,blue,jade][(j+i)%5],.914);
      }
      k.shade(x,.031,z+.096,1.027,.39);
    });
    for(const [x,z] of sm?[[-6,-1.8],[-2,-1.8],[2,-1.8]]:[[-6,-1.8],[-6,-3.6]]){
      saleBag(k,x+.41,sm?.951:1.001,z,sm?blue:jade,1.03,-.19,sm?'沃尔玛':'Ole’');
      lined(k,x,.552,z+.369,1.642,.383,'结账','CHECK OUT',sm?blue:jade);
    }
  }else if(t==='beauty'){
    carpet(k,0,.034,-4.974,1.776,6.926,'#a35758',cream);
    for(const a of pair){
      crest(k,a*1.923,2.487,.398-d,1.213,wine);
      k.at(a*1.927,1.871,.546-d,0,1.65,()=>{
        k.box(gold,0,.064,0,.637,.134,.423,.045);
        bottle(k,-.137,.131,0,roseTone,1.207);
        bottle(k,.046,.131,0,amber,1.58);
        bottle(k,.181,.131,.081,wine,.914);
      });
    }
  }
}
const roseTone='#dc8291';

export function storeFittings(ctx,o){
  if(!crafted||!o.host)return;
  const {toW,Y0,host,id}=o,list=[];
  for(const spot of o.spots||[]){
    const {shop:s,F:f,u1:w,v1:d,y}=spot;
    if(!f||!s||!w)continue;
    const cinema=id==='mixc'&&s.kind==='cinema'&&spot.act==='film';
    if(s.kind==='home')continue;
    if(!cinema&&(spot.v0!==-1.2||w<3||d<6||w>13||d>19))continue;
    const [x,z]=toW(f.ox,f.oz),[x1,z1]=toW(f.ox-f.nx,f.oz-f.nz);
    const flip=f.tx*f.nz-f.tz*f.nx>0?-1:1;
    const fill=cinema?{...spot,v1:d}:spot;
    const g=carve(host,'橱窗陈列 · '+s.name,k=>{
      if(['food','cafe','hotpot','burger','bbq','nw','seafood','tea'].includes(s.kind))buffet(k,fill,id,flip);
      else if(['market','cinema','beauty'].includes(s.kind))extras(k,fill,id,flip);
      else fitted(k,fill,id,flip);
    },{x,z,y:Y0+y,yaw:Math.atan2(x1-x,z1-z)});
    if(g?.userData.triangles)list.push({g,h:Y0+y,x:x-(x1-x)*d*.5,z:z-(z1-z)*d*.5});
  }
  if(!list.length)return;
  const update=()=>{
    const p=ctx.camera.position;
    if(!host.visible)return;
    for(const {g,h,x,z} of list)g.visible=p.y>h-2.5&&p.y<h+7.031&&(p.x-x)**2+(p.z-z)**2<38**2;
  };
  update();
  ctx.onFrame.push(update);
}
