// 枋湖风浪冒险乐园。布景沿场外和现有立面搭建。跳台顶、抓点墙、飞行线和赛道水面不铺装。
import {PI,TAU,sin,cos,gold,pearl,navy,coral,mint,ice,hash,arc,loop,wonderKit} from './wonder_kit.js?v=1012';
import {gilt,light,badge,clouds,festoon,shell,bunting,inlay} from './wonder_trim.js?v=1012';
import {balloonStand,pinwheel,pot,streetLamp,sunshade,borderFlowers,cottage} from './wonder_ornaments.js?v=1012';
import {rabbit} from './wonder_landmarks.js?v=1012';
import {nightShow} from './wonder_fireworks.js?v=1012';
import {skyParade,skyFish} from './wonder_sky.js?v=1012';
import {summit,harborTrim} from './wonder_ridge.js?v=1012';
import {strollers} from './wonder_visitors.js?v=1012';
import {wishTree,butterflies} from './wonder_grove.js?v=1012';
import {lightPools,drift} from './wonder_sparkle.js?v=1012';
const red='#fa5643',ink='#243c6e';

function lifeRing(b,x,y,z,r){
  for(let i=0;i<8;i++)b.path(arc(x,y,z,r,r,i*PI/4,(i+1)*PI/4,5),r*.217,i%2?pearl:red,8,.37);
  b.path(arc(x,y,z,r*1.27,r*1.27,0,TAU,32),r*.045,gold,5,.489);
}
function portTower(b,p){
  b.lod(82);
  b.turn(0,0,0,[[1.593,0,navy],[1.689,.227,p[1]],[1.67,.665,pearl],[1.432,.764,gold],[1.41,2.766,p[2]],
    [1.391,2.87,pearl],[1.34,4.138,pearl],[1.32,4.22,red],[1.241,5.61,red],[1.232,5.73,pearl],
    [1.164,7.628,pearl],[1.266,7.762,gold],[1.737,8.08,p[1]],[1.731,8.27,gold],[1.363,8.282,pearl],
    [.998,8.396,p[1]],[.985,8.478,light,1,0,0,.79],[.982,9.858,light,1,0,0,.87],[1.357,10.063,p[1]],
    [1.5,10.16,gold],[1.28,10.466,red],[.549,11.358,red],[.138,11.733,gold],[0,12.24,gold]],20,1,.137);
  for(let i=0;i<10;i++){
    const a=i*PI/5,u=sin(a),w=cos(a);
    b.tube(1.606*u,8.281,1.605*w,.041,.618,pearl,6);
    b.tube(u,8.351,w,.048,1.698,p[1],6);
    b.ball(1.586*u,8.88,1.586*w,.071,gold,6,.86);
    if(i%2===0)b.glow(u,9.024,w,3.352,gold,.57)
  }
  b.path(loop(0,8.881,0,1.59),.059,pearl,6,.66);
  for(let i=0;i<4;i++)b.at(0,0,0,PI*.5*i,1,()=>{
    b.orb(0,6.491,1.176,.385,.522,.153,p[1],10);
    b.orb(0,6.488,1.251,.271,.41,.11,ice,10,.71);
    lifeRing(b,0,2.08,1.38,.541);
  });
  b.tube(0,11.737,0,.056,2.03,gold,7);badge(b,0,13.553,0,.672,gold);
  b.panel([[0,12.381,0],[1.31,12.45,.162],[1.71,12.811,.129],[.52,13.287,0],[0,13.179,0]],p[2],1,.37)
}
function rainbow(b,x,y,z,r,scale=1){
  const colors=['#ff5765','#ff974f','#ffdc60','#52cf9e','#4eaff2','#9b7ade'];
  const pt=(R,a,d)=>[x+cos(a)*R,y+sin(a)*R*scale,z+d];
  for(let i=0;i<colors.length;i++){
    const R=(1-.041*i)*r;
    for(let j=0;j<44;j++){
      const a=j*PI/44,u=(j+1)*PI/44;
      b.panel([pt(R,a,.318),pt(R,u,.318),pt(R-r*.041,u,.318),pt(R-r*.041,a,.318)],colors[i],1,.386);
      b.panel([pt(R,a,-.318),pt(R,u,-.318),pt(R-r*.041,u,-.318),pt(R-r*.041,a,-.318)],colors[i],.84,.31);
      if(i===0)b.panel([pt(R,a,-.318),pt(R,u,-.318),pt(R,u,.318),pt(R,a,.318)],gold,.97,.47);
      if(i===5)b.panel([pt(R-r*.041,a,-.318),pt(R-r*.041,u,-.318),pt(R-r*.041,u,.318),pt(R-r*.041,a,.318)],pearl,.84,.41)
    }
  }
  b.path(arc(x,y,z+.41,r,r*scale,0,PI,44),r*.0185,gold,7,.92);
  for(let s of [-1,1])clouds(b,x+r*.87*s,y+.029,z+.51,r*.241);
  for(let j=1;j<18;j++){
    const a=j*PI/18;
    const [u,v,w]=pt(r,a,.438);
    if(j%4===1)badge(b,u,v,w,.063*r,gold,4);
    else b.ball(u,v,w,.017*r,light,7,.8);
  }
}

function islandGate(kit,q,block){
  const {stamp,p,draw}=kit;
  draw('彩虹风港 · 迎宾灯塔',b=>{
    b.at(26,0,40,0,1,()=>{
      for(let s of [-1,1]){
        portFlag(b,s,7.5);
        b.at(s*7.5,0,0,0,1,()=>portTower(b,p));
        b.path([[s*6.438,2.164,.659],[s*6.025,3.406,.653],[s*4.951,4.78,.657],[s*3.571,5.61,.652]],.142,gold,7,.56);
        b.path([[s*6.612,1.371,.591],[s*6.261,3.891,.596],[s*4.996,5.241,.591],[s*4.199,5.617,.614]],.101,pearl,7,.74);
        for(let j=0;j<4;j++)badge(b,s*(5.026-j*.7),6.665+j*.46,.17,.433,gold,4)
      }
      for(const y of [5.61,7.472])b.box(0,y,.365,12.714,.105,.106,gold,0,.83);
      for(let j=0;j<3;j++)festoon(b,(j-1)*3.81,5.616,.361,3.796,.313,pearl,13);
      rainbow(b,0,7.57,0,5.376,.729);
      clouds(b,0,7.866,.584,2.625);
      b.at(0,7.923,1.262,0,1.784,()=>rabbit(b));
      b.at(0,9.884,1.346,0,1.13,()=>{
        b.orb(0,0,0,.542,.218,.466,p[1],12,.34);
        b.orb(0,-.133,.274,.493,.063,.473,red,12,.28);
        b.tube(0,.145,0,.076,.259,gold,7,1,.67);
      })
    });
    inlay(b,26,.041,39.822,4.42,p,8);
    for(let j=0;j<15;j++){
      const u=j*.827+21.13;
      if(u<24.17||u>29.281)b.box(u,.05,45.062,.334,.019,.334,p[1],PI*.25,.21)
    }
  });
  function portFlag(b,s,d){
    const X=d*s;
    b.bar([X,7.061,0],[X+3.281*s,3.672,.27],.052,gold,5);
    b.panel([[X,7.061,.016],[X+3.275*s,3.68,.27],[X+s*.663,3.668,.213]],s>0?mint:coral,.95,.31);
    b.bar([X+s*.48,3.621,.154],[X+3.361*s,3.621,.27],.111,pearl,6,.36);
    b.bar([X+s*.581,3.622,.181],[X+s*.641,6.548,.153],.081,pearl,6,.41)
  }
  pinwheel(kit,26,10.443,1.514+40,.434,0,0);
  for(let s of [-1,1]){
    const x=26+s*7.5;block(x,40,3.073,3.074,11.6);
    for(const j of [0,1]){
      const u=26+s*(6.746+2.183*j),v=42.718+j*.68;
      pot(kit,u,.048,v,1.083,j);block(u,v,1.81,1.81,1.417);
      if(j)balloonStand(kit,u,1.156,v,.32*s,1.442,1);
      else pinwheel(kit,u,2.394,v+.132,1.025,0,1)
    }
    const u=26+s*6.746;q.tube(u,.411,42.718,.063,2.008,navy,7);
    for(let j=0;j<5;j++){
      const x=26.021+s*6.224+j*.027,z=36.836-j*2.049;
      stamp('云港迎宾花篱 '+j%2,b=>borderFlowers(b,p,j%2),x,.017,z,s*PI*.5,.347);
      if(j===1||j===4){streetLamp(kit,x,.121,z,0,.883,j%2);block(x,z,.43,.43,4.3)}
    }
  }
}

function towerRow(kit,block){
  const {draw,stamp,p}=kit;
  const forts=[[-85,-31],[-39,-31],[-85,10.61],[-39,10.61]];
  for(let i=0;i<forts.length;i++){
    const [x,z]=forts[i],u=x+(i%2?1.68:-1.68);
    stamp('海盗港瞭望台',b=>portTower(b,p),u,0,z,i*.13,i>1?.617:.821);
    block(u,z,1.81,1.81,9)
  }
  draw('礁石港口 · 望楼、旗帜与帆船',b=>{
    block(-62,-34.011,20.74,4.48,4.928);
  // 立面与顶线只落在已有掩体和后围墙上。
    for(const x of [-82.5,-75.5,-48.5,-41.5]){
      for(let i=0;i<3;i++)b.box(x+i*1.871-1.87,3.197,11,1.201,.731,1.11,pearl);
      if(Math.abs(x+62)>16)lifeRing(b,x,1.953,11.62,.835)
    }
    for(const s of [-1,1]){
      const x=-62+s*13.84;
      b.box(x,3.25,11,17.8,.241,1.146,navy);
      for(let i=0;i<3;i++)festoon(b,x+(i-1)*5.91,3.475,11.704,5.896,.47,gold,11);
      const U=-62+s*20.21;
      b.tube(U,2.89,-30.97,.131,8.91,navy,8);
      b.panel([[U,11.61,-30.959],[U-s*3.71,10.476,-30.98],[U,9.045,-30.967]],s>0?mint:red,1,.33);
      badge(b,U,11.829,-30.97,.572,gold,4);
    }
    bunting(b,[-82.21,-30.97],[-41.79,-30.97],8.91,2.066,4,p,1,1.41);
    // 远端舰桥，保留瞄准面和全部出生点。
    b.at(-62,0,-34.011,0,1,()=>{
      b.tube(0,.011,0,12.477,.129,'#52bfc5',30,.266,.26);
    b.path(loop(0,.151,0,11.536,2.94,32),.088,ice,5,.61);
    b.turn(0,0,0,[[6.78,.091,navy],[7.37,1.417,navy],[8.52,2.451,'#ae573a'],[10.999,4.321,'#c97738'],[11.228,4.673,gold],[10.86,4.888,pearl],[0,4.888,'#a54e2d']],28,.227);
      for(let i=-4;i<=4;i++){
        const x=i*1.81;
        b.path(arc(x,3.759,2.19-.014*x*x,.35,.35,0,TAU,13),.097,gold,6,.73);
        b.orb(x,3.774,2.208-.014*x*x,.31,.31,.084,ice,8,.51)
      }
      for(const j of [-1,0,1]){
        const x=j*6.696,h=j===0?15.14:11.412;
        b.tube(x,4.854,0,.133,h,navy,8);
        b.bar([x-3.066,h+2.791,0],[x+3.066,h+2.791,0],.099,gilt,7);
        b.panel([[x,h+4.821,0],[x+3.416,h+4.187,.167],[x,h+3.241,.117]],j?red:mint,1,.41);
        for(let k=0;k<12;k++){
          const row=i=>{const t=i/12;return [h+2.691-(h-3.68)*t,.973*sin(t*PI),2.781+.29*sin(PI*t)]};
          const [y,z,r]=row(k),[Y,Z,R]=row(k+1);
          b.panel([[x-r,y,z],[x+r,y,z],[x+R,Y,Z],[x-R,Y,Z]],k%6===0?red:pearl,.81+.224*sin(k*.217),.16)
        }
        badge(b,x,h*.48+4,1.199,j?1.341:1.829,j?red:gold,4)
      }
    })
  })
}

function gamesTrim(kit,block,pads,games,walls){
  const {stamp,draw,p}=kit;
  towerRow(kit,block);
 summit(kit,block,pads);harborTrim(kit,walls);
  // 闯关舞台保留整个水面和对岸的计分牌。
  draw('浪花舞台 · 双面流光门楼',b=>{
    rainbow(b,-17,8.073,-37.76,18.409,.663);
    for(let s of [-1,1]){
      const x=-17+s*15.934;
      b.tube(x,.22,-37.84,.233,7.894,ink,8);
      b.tube(x,.046,-37.84,.961,1.24,p[2],11);
      block(x,-37.84,1.78,1.78,8);
      b.at(x,8.61,-36.68,.499*s,2.025,()=>shell(b,p));
      b.path([[x,.63,-37.51],[x,8.147,-37.483]],.057,light,6,1);
      b.path([[x-1.77*s,1.217,-32.916],[x-1.77*s,1.217,10.886]],.072,ice,6,.71);
      for(let j=0;j<4;j++){
        const u=-17+14.421*s,z=-22.11+j*5.09;
        b.at(u,6.379,z,-s*PI*.5,1,()=>festoon(b,0,0,0,5.075,.37,gold,12))
      }
      badge(b,-17+s*9.91,10.444,-36.3,.874,gold,5);
      for(let j=0;j<10;j++)b.glow(-17+s*9.97,9.018-j*.79,-36.151,1.33,ice,.42)
    }
    for(let k=0;k<3;k++)festoon(b,-17+(k-1)*5.842,9.567,-35.714,5.834,.311,gold,14);
    for(const [i,[,,x,z]] of games.entries()){
      if(i===1)continue;
      const h=5.647;
      festoon(b,x,h-.093,z+.399,7.26,.162,light,18);
      for(let s of [-1,1]){
        const u=x+s*4.391;
        b.path([[u,.61,z+.421],[u,3.111,z+.421],[u-.85*s,3.636,z+.421]],.073,gold,6,.47);
        lifeRing(b,u,2.784,z+.457,.443);
        b.glow(u,4.788,z+.159,2.743,gold,.891);
      }
      badge(b,x,h+.65,z,.791,i%2?mint:gold,i===4?4:5);
      if(i===0||i===4){
        clouds(b,x+1.626,h-.05,z,1.28);clouds(b,x-1.626,h-.05,z,1.28)
      }
    }
    // 立面改造，不把装饰画在可站立面和提示箭头上。
    for(const [i,{x,z,r,h}] of pads.entries()){
      for(let s of [-1,1]){
        b.box(x+s*(r+.017),h-.283,z,.055,.069,r*1.98,gold,0,.93);
        if(i<2)continue;
        for(let j=-1;j<=1;j++){
          const y=h-.95,V=z+j*r*.479;
          b.box(x+s*(r+.021),y,V,.056,.502,.551,navy);
          b.box(x+s*(r+.056),y+.057,V,.048,.371,.443,i%2?light:ice,0,.91);
          b.box(x+s*(r+.088),y+.471,V,.167,.071,.631,pearl)
        }
      }
      if(i>4)festoon(b,x,h-.239,z+r+.033,2*r-.29,.32,pearl,8)
    }
    for(let s of [-1,1]){
      const x=56+s*6.789;
      b.box(x,.269,-18.144,.334,15.622,.142,p[2],0,.33);
      for(let j=0;j<12;j++){
        b.ball(x,1+j*1.253,-18.037,.127,j%2?ice:gold,7,1.16);
        if(j%3===0)b.glow(x,1+j*1.253,-17.779,1.893,ice,.89)
      }
      b.path([[x,.31,-17.931],[x,15.986,-17.931]],.052,pearl,5,.69)
    }
    // 穿环道净高受限，攀岩墙顶用低矮的轮廓灯。
    for(let i=-6;i<=6;i++)b.ball(56+i,15.982,-18.159,.092,gold,7,1.06);
    for(const w of walls)if(w.w>2&&w.w<17){
      for(let s of [-1,1]){
        const z=w.z+w.d*s*.513;
        b.box(w.x,w.h-.294,z,w.w-.168,.113,.107,pearl,0,.61);
        b.box(w.x,.369,z,w.w-.168,.144,.111,navy);
        b.box(w.x+w.w*.341,w.h*.523,z,.247,w.h-.247,.086,gold,0,.24);
      }
    }
  });
  stamp('冲关吉祥鲸',b=>skyFish(b,false),-17,13.09,-36.61,0,1.752,(o,t)=>{
    o.position.y+=.513*sin(.831*t);o.rotation.z=.131*sin(.84*t+.31)
  });
  for(let s of [-1,1]){
    if(s<0)balloonStand(kit,-17,.61,10.742,0,.824,0);
  for(const z of [-28,2.5])balloonStand(kit,-17+16.706*s,z>0?8.403:9.403,z,.31*s,1.23,1);
    for(let j=0;j<3;j++)balloonStand(kit,-17+18.701*s,5.76,-24+j*10.791,s*PI*.5,.934,j%2)
  }
}

// 冰室、糖果车与带小舞台的观众休息区。
function sundae(b,p,k){
  b.turn(0,0,0,[[0,0,gilt],[.247,.589,gilt],[.26,.602,pearl],[.294,.671,'#ea9842'],[0,.698,gold]],12,1,.14);
  if(!b.far)for(let j=0;j<4;j++)b.path(loop(0,.244+.097*j,0,.117+.039*j,undefined,12),.015,pearl,5);
  for(let j=0;j<5;j++){
    const r=.273-.042*j;
    b.orb(.04*sin(3*j),.681+.114*j,.028*cos(j*3),r,.157,r,j%2?pearl:p[k],10,.21)
  }
  b.ball(.05,1.341,0,.07,red,7,.321)
}
const scoops=['#ff7599','#ffefba','#cf8137'];
function cart(b,p,k){
  b.lod(45);
  const hue=k?p[2]:p[0];
  b.box(0,.357,0,3.216,.912,1.64,hue);
  b.box(0,.429,0,3.271,.129,1.662,pearl);
  b.box(0,1.18,0,3.567,.162,2.093,gold,0,.22);
  for(let s of [-1,1]){
    for(let x of [-1.191,1.191]){
      b.at(x,.463,.891*s,0,1,()=>{
        b.path(arc(0,0,0,.377,.377,0,TAU,24),.069,navy,6);
        for(let i=0;i<8;i++)b.bar([0,0,0],[.347*sin(i*PI/4),.347*cos(i*PI/4),0],.029,pearl,5);
        b.ball(0,0,0,.124,gold,8,.383)
      });
      b.tube(x,1.284,.779*s,.048,1.491,pearl,7)
    }
    b.box(0,2.126,1.248*s,3.361,.42,.171,navy);
    festoon(b,0,2.701,1.331*s,3.316,.113,gold,11);
    badge(b,0,.879,.903*s,.419,gold,5)
  }
  for(let j=0;j<10;j++){
    const x=-1.751+j*.391,C=j%2?pearl:hue;
    b.panel([[x-.196,2.749,-1.236],[x+.196,2.749,-1.236],[x+.196,3.189,0],[x-.196,3.189,0]],C,.919,.177);
    b.panel([[x-.196,2.749,1.236],[x+.196,2.749,1.236],[x+.196,3.189,0],[x-.196,3.189,0]],C,1,.171);
    b.orb(x,2.726,1.226,.227,.193,.096,C,7,.321)
  }
  for(let j=0;j<5;j++){
    const x=j*.473-.931;
    if(k)b.at(x,1.334,.562,0,.371,()=>sundae(b,scoops,j%3));
    else{
      b.turn(x,1.336,.58,[[.091,0,hue],[.143,.236,hue],[.143,.25,light],[0,.25,light]],10);
      for(let i=0;i<8;i++)b.ball(x+.093*cos(i*2.426),1.618+.017*(i%3),.594+.083*sin(i*2.426),.065,i%3?pearl:gold,6)
    }
    b.tube(x,1.321,-.24,.133,.331,k?scoops[j%3]:'#933428',9);b.tube(x,1.641,-.24,.136,.039,pearl,9);
    if(!k)b.bar([x,1.656,-.24],[x+.045,1.773,-.24],.013,red,5)
  }
  if(k)b.at(0,3.126,0,0,1.189,()=>sundae(b,p,3));
  else{
    for(let i=0;i<10;i++){
      const a=i*PI/5;
      b.box(.428*sin(a),3.182,.428*cos(a),.283,.948,.181,i%2?red:pearl,a)
    }
    for(let i=0;i<32;i++)b.ball(.419*sin(i*2.434),4.218+.171*hash(i),.41*cos(i*2.434),.166,i%3?pearl:gold,7,.1)
  }
}
function restArea(kit,q,block){
  const {draw,stamp,p}=kit;
  for(const [i,x,z,a] of kit.islandCarts=[[0,-63,30.83,3],[1,9.7,31.4,3.5],[0,43.55,26.92,-2.83],[1,79.3,-12,-.69]]){
    stamp('风味小车 '+i,b=>cart(b,p,i),x,0,z,a);
    block(x,z,3.352,1.961,2.921);
    q.sign(x+1.345*sin(a),2.147,z+1.345*cos(a),3.26,.367,i?'云朵甜筒':'焦糖爆米花',navy,pearl,a);
    const u=x+1.26*cos(a),v=z-1.26*sin(a);
    balloonStand(kit,u,1.541,v,a,.961,1)
  }
  draw('海盐冰室 · 甜筒和饮料柜',b=>{
    b.lod(43);
    for(let i=0;i<18;i++){
      const a=i*PI/9;
      b.at(-1,0,27,a,1,()=>{
        if(i!==0)b.box(0,.296,2.538,.677,.514,.111,i%2?red:ink);
        b.ball(0,1.276,2.729,.089,light,6,1.26);
        b.at(0,1.608,2.281,0,.386,()=>sundae(b,scoops,i%3));
        if(i%3===0){
          b.tube(0,1.243,2.625,.058,3.193,navy,7);
          b.tube(0,2.781,2.625,.113,.179,gold,7,1,.672);
          b.orb(0,3.167,3.612,.196,.292,.196,light,9,1.177);b.glow(0,3.11,3.641,2.286,gold,.751)
        }
        festoon(b,0,3.94,5.031,1.779,.236,gold,6)
      })
    }
    b.at(-1,4.896,27,0,2.21,()=>sundae(b,p,3));
    for(const s of [-1,1]){
      b.at(-1,0,27,s*PI/2,1,()=>{
        b.box(0,2.134,2.69,3.136,.756,.119,ink);
        b.box(0,2.786,2.741,3.178,.113,.131,gold,0,.53)
      });
      if(!b.far)q.sign(-1+s*2.759,2.173,27,2.981,.594,'海盐冰室',ink,pearl,s*PI/2)
    }
    for(let j=0;j<6;j++){
      if(j===3)continue;
      const a=j*PI/3+(j<3?-.125:.125);
      b.at(-1,0,27,a,1,()=>{
        b.tube(0,.113,6.038,.289,.119,ink,9);
        b.tube(0,.118,6.038,.059,.799,red,8);
        b.tube(0,.914,6.038,.766,.102,pearl,15);
        for(let s of [-1,1]){
          b.tube(.915*s,.129,6.038,.081,.419,navy,8);
          b.tube(.915*s,.519,6.038,.317,.121,p[j%4],10);
        }
      });
      if(!b.far)block(-1+6.038*sin(a),27+6.038*cos(a),1.487,1.449,1.02)
    }
  });
  for(const [i,x,z,a] of kit.islandShades=[[0,-70.6,34.5,2.87],[1,-38.2,32,3.37],[2,53.3,33.7,2.845],[3,84.8,20.9,4.04],[4,6.6,-7.6,.67]]){
    stamp('滨海凉亭 '+i%2,b=>sunshade(b,p,4,i%2),x,0,z,a,.947);
    for(let j=0;j<6;j++)block(x+2.53*sin(j*PI/3+a),z+2.53*cos(j*PI/3+a),.47,.472,4.637)
  }
  for(const [x,z,a] of kit.islandCabins=[[9,-35.1,.131],[27.5,-35,-.076],[87,-25,-.704],[-91,2,.734]]){
    stamp('风车小屋',b=>cottage(b,p,4,false),x,0,z,a,.893);
    const tall=x===9||x===27.5;
    const h=tall?7.22:6.038;
    block(x,z,5.819,4.096,6.5);
    const X=x+sin(a)*2.666,Z=z+cos(a)*2.666;
    stamp('风车金轴',b=>b.tube(0,0,0,.154,2.278,gold,8),X,5.127,Z);
    pinwheel(kit,X,h,Z+.27,tall?3.281:2.34,a,0)
  }
}

function walk(kit,block){
  const {draw,stamp,p}=kit,lights=[];
 for(const [i,[x,z]] of [
  [-80,35],[-47.6,34.7],[-25,37.2],[-12,37.6],[8.71,38],[43,37.2],[61.55,36],[76.1,30.4],
  [92,11.92],[91,-13.51],[76,-29.4],[64,-33.21],[34.44,-32.19],[9.1,-22.34],
  [-79,-36],[-93,-14.81],[-91,12],[-42.7,14.5],[25.81,-16.491],[41.48,-1.33],[72.1,-8.09]
 ].entries()){
   const s=.826+.32*hash(i+65.74);
   wishTree(kit,x,z,.432*i,s,[1,0,2,1][i%4]);
   block(x,z,1.393*s,1.393*s,5);lights.push([x,z,4.57,.08,i%3]);
   if(i%3===1)butterflies(kit,x,z+(z>16?-2.386:2.386),.032*i,i+9)
 }
  for(const [i,[x,z,a]] of [
    [-92,18,.26],[-75,18,.36],[-51.96,16,.31],[-34.92,14,.1],[-11.56,12.822,.23],[7.9,13,.13],[11.4,26,.28],
    [36.62,29,.12],[48.41,9.824,.424],[62.82,3.626,.347],[80,-3.68,.72],[69.44,-12.325,1.436],[45.529,-12.775,1.6],
    [-89,32,3.14],[-53.61,30,3.166],[-21,29.49,3.14],[75,27.4,3.746]
  ].entries()){
    pot(kit,x,.024,z,.867,i%2,a);block(x,z,1.621,1.62,2);
    if(i%3===0)balloonStand(kit,x,1.063,z,a,1.163,i%2);
    else streetLamp(kit,x,.631,z,a,.941,i%2);
    lights.push([x,z,4.428,.096,i%3]);
  }
  for(const [x,z,a,w] of [[-80,14,.174,2],[-52.948,13.324,.03,1],[-14,29,.122,3],[-3,35,.07,4],[41,33,.13,3],
    [38.85,10,1.201,1],[-54,33,.051,3],[69,33.131,.116,2],[70,-15,.16,2],[85.932,-10.181,1.724,3],
    [13.371,-11,1.528,6],[32.34,-26.399,1.204,3],[79.131,9.855,.65,1],[-67,34,.15,1]]){
    for(let i=0;i<w;i++){
      const d=(i-(w-1)*.5)*4.629;
      stamp('云港花篱 '+i%2,b=>borderFlowers(b,p,i%2),x+d*cos(a),.013,z-d*sin(a),a,.764);
    }
  }
  draw('海风灯串与星光地画',b=>{
    for(const [i,[x,z,u,v]] of [[-89,33,-72,33],[-64,31,-46,31],[-46,31,-26,29],[-26,29,-9,33],
      [7,34,19,36],[34,36,49,31],[49,31,64,32],[64,32,80,31],[70,-10,84,-13]].entries()){
      for(const [X,Z] of [[x,z],[u,v]]){
        b.tube(X,0,Z,.088,5.484,ink,8);b.tube(X,0,Z,.244,.415,p[0],8);
        b.ball(X,5.51,Z,.176,light,7,.93);
      }
      bunting(b,[x,z],[u,v],5.327,.966,4,p,(i+1)%2);
      lights.push([(x+u)*.5,(z+v)*.5,6.011,.048,i%2])
    }
    for(const [x,z,r,h] of [[-62,22,3,.067],[-22,19,3.476,.083],[17,21,3.7,.067],[33,21,4.66,.073],[55,14,3.51,.116],[68,20,9.18,.137]]){
      if(x!==68)inlay(b,x,h,z,r,p,6);
      else{
        for(let i=0;i<16;i++)b.ball(x+8.387*sin(i*PI/8),h,z+8.381*cos(i*PI/8),.119,i%2?gold:ice,7,1.26)
      }
      lights.push([x,z,5.343,h+.026,x%2?2:0])
    }
    for(let i=-2;i<=2;i++){
      const x=26+i*2.042;
      b.box(x,.042,35.983,.897,.012,.23,gold,0,.411);
      b.box(x,.042,36.287,.422,.012,.225,p[2],0,.44)
    }
  });
  for(const [x,z] of [[26,39],[26,33],[-1,27],[-62,16],[56,-6],[18,14],[-23,13],[-10,11],[68,17]])lights.push([x,z,6.142,.178,0]);
  lightPools(kit,lights);
}
// 南入口沿现有曲线铺两道金边。外街保留通行，罗盘嵌在地面。
function portPath(kit,spine){
  if(!spine?.length)return;
  const {p,draw}=kit;
  draw('海风迎宾道 · 星光罗盘',b=>{
    const cent=[];
    for(let j=0;j<spine.length-1;j++){
      const [x,z]=spine[j];
      if(z<42)break;
      const [u,v]=spine[Math.max(0,j-1)],[X,Z]=spine[j+1];
      const m=Math.hypot(u-X,v-Z);
      const pt=(side,h=.039)=>[x+(v-Z)*side/m,h,z+(X-u)*side/m];
      cent.push({z,x,pt});
      if(!j)continue;
      const prev=cent[j-1].pt;
      for(const s of [-1,1]){
        for(const [d,w,c] of [[4.581,.128,gold],[4.401,.067,p[1]],[3.754,.092,p[2]]]){
          b.panel([pt(d*s),pt((d+w)*s),prev((d+w)*s),prev(d*s)],c,1,.325);
        }
        for(let k=0;k<3;k++){
          const t=k/3,A=prev(s*4.147),B=pt(s*4.147),a=A[0]*(1-t)+B[0]*t,h=A[2]*(1-t)+B[2]*t;
          b.box(a,.041,h,.232,.006,.232,k===0?gold:p[1],PI*.25,.456);
          if(k===0){
            b.disk(a,.051,h,.064,light,8,1,1.46);
            b.glow(a,.087,h,.648,gold,.82)
          }
        }
      }
    }
    function center(z){
      const i=cent.findIndex(m=>m.z<z);
      if(i<=0)return 29;
      const t=(z-cent[i].z)/(cent[i-1].z-cent[i].z);
      return cent[i].x*(1-t)+cent[i-1].x*t
    }
    for(let z of [52.714,73.121]){
      const x=center(z);
      b.disk(x,.033,z,3.421,pearl,40,1,.13);
      inlay(b,x,.051,z,3.43,p,8);
      for(let j=0;j<16;j++){
        const a=j*TAU/16;
        b.disk(x+sin(a)*2.593,.057,z+cos(a)*2.593,j%2?.063:.104,j%2?p[0]:gold,7,1,.41)
      }
    }
    for(let z of [48.21,57.15,58.23,65.168,66.248,67.328,81.196,82.276,83.356,89.242,90.322]){
      const x=center(z);
      for(let s of [-1,1])b.panel([[x,.05,z-.417],[x+s*.718,.05,z+.061],[x+s*.718,.05,z+.335],[x,.05,z-.144]],z<60?p[1]:p[2],1,.34)
    }
  })
}
export function islandLights(c,q,block,pads,games,walls,road,spine){
  const kit=wonderKit(c,q.root,4);
  portPath(kit,spine);
  if(road)strollers(kit,road,10,12,.044);
  islandGate(kit,q,block);gamesTrim(kit,block,pads,games,walls);restArea(kit,q,block);walk(kit,block);
  skyParade(kit);drift(kit,[[26,34,10,7],[-4,31,14,6],[-68,24,16,8],[66,16,25,8]]);
  nightShow(kit);
  c.fairRide?.setup(kit,q,block);
  return kit.finish()
}
