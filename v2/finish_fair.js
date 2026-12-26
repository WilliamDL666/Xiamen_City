// 最靠近相机的食物都带独立的容器、配料、器具与接触阴影，沿用各店菜单。
import {carve} from './finish_carve.js?v=1012';
import {meal} from './finish_arcade.js?v=1012';
import {repeatDetail} from './finish_transit.js?v=1012';
import {bun} from './finish_market.js?v=1012';
import {gold,tea,oil,red,jade,blue,amber,oak,shell,cup,kettle,posy,penCup} from './finish_objects.js?v=1012';
const {sin,cos,PI}=Math;
const both=[-1,1],mint='#78beba',lime='#92b64c',straw='#e95d66',brass='#f7bc5e',white='#fff4de',rose='#ee9990',orange='#da5829',lettuce='#639341';
function tray(k,x,y,z,w,h,col){
  k.shade(x,y+.002,z,w*.556,h*.57);
  k.box(col,x,y+.021,z,w,.038,h,.017);
  k.box(white,x,y+.043,z,w-.046,.01,h-.047,.004);
  for(const n of both){
    k.box(col,x+n*(w*.5-.018),y+.042,z,.032,.037,h-.029,.012);
    k.box(col,x,y+.043,z+n*(h*.5-.019),w-.036,.039,.033,.012);
  }
}
function burger(k,double=false){
  k.shade(0,.004,0,.194,.139);
  k.pot(amber,0,0,0,[[0,.095],[.019,.119],[.064,.124,1,'#e59240'],[.068,.114,1.1,shell]],14);
  const n=double?2:1;
  for(let j=0;j<n;j++){
    const y=.074+j*.076;
    for(let i=0;i<9;i++){
      const a=i*.698;
      k.ball(i%2?lime:lettuce,.11*cos(a),y+.004*sin(a*4),.11*sin(a),.039,.016,.037,7);
    }
    k.pot(j?tea:oak,0,y+.007,0,[[0,.117],[.012,.132],[.039,.13],[.051,.109]],14);
    k.box('#ffc345',0,y+.06,0,.227,.019,.222,.009,.239+.423*j);
    k.disk('#c84331',0,y+.071,0,.109,.016,14);
  }
  const y=.083+n*.076;
  k.pot('#d68733',0,y,0,[[0,.124,.77],[.032,.128],[.073,.101,1.04],[.083,.058,1.107],[.087,.023]],16);
  for(let j=0;j<21;j++){
    const u=j*2.51,r=.019*Math.sqrt(j);
    k.ball(shell,r*cos(u),y+.09-.021*(r/.103)**2,r*sin(u),.009,.004,.006,5);
  }
  if(double){
    k.disk(tea,0,y+.097,0,.004,.196,5);
    k.box(red,.051,y+.177,0,.102,.055,.016,.006);
    k.box(brass,.05,y+.176,.009,.027,.027,.006,.002,.785);
  }
}
function fries(k){
  k.box(red,0,.069,0,.139,.138,.089,.014);
  k.box(shell,0,.139,0,.161,.022,.101,.008);
  k.box(red,0,.127,0,.157,.015,.098,.006);
  for(let i=-3;i<=3;i++)for(const j of both){
    k.line((i+j)%2?'#fbb446':'#ffd173',[[.021*i,.147,j*.02],[.034*i,.204+.073*cos(i*5+j)**2,j*.039]],.014,4);
  }
  for(const n of both)k.line(brass,[[-.045,.04,.049],[0,.069+n*.023,.049],[.045,.087,.049]],.008);
}
function dumplings(k){
  k.pot(oak,0,0,0,[[0,.142],[.032,.167,1,amber],[.039,.173,.93,oak],[.094,.173,.96,amber],[.097,.184,1.06,brass],[.112,.179,1,amber],[.108,.163],[.066,.144,1.04,shell]],20);
  for(let j=0;j<3;j++){
    const a=j*PI*2/3;
    k.at(.084*cos(a),.071,.084*sin(a),-a+.18,1,()=>{
      k.ball(shell,0,.043,0,.06,.054,.071,9);
      k.ball(rose,-.01,.053,.053,.031,.019,.022,7);
      for(let i=-3;i<=3;i++)k.line(white,[[.027,.059,i*.018],[0,.103-.004*i*i,i*.018],[-.021,.077,i*.018+.005]],.008);
    });
  }
}
function juice(k,color,t=0){
  k.shade(0,.002,0,.105,.096);
  k.pot(color,0,0,0,[[0,.052],[.015,.052,1,white],[.024,.051],[.103,.062],[.177,.066,1.02],[.184,.068,1,white],[.19,.074,1],[.197,.069,1.027,white]],12);
  k.disk(color,0,.199,0,.059,.006,12);k.line(t?red:blue,[[.002,.186,0],[.036,.29,.012]],.006,6);
  for(let j=-1;j<=1;j++)k.box(mint,.031*j,.204,.012*sin(j*6),.018,.014,.02,.005,j*.8);
  k.box(shell,.001,.12,.062,.067,.043,.008,.004);
  k.box(t?red:jade,.002,.122,.07,.024,.023,.012,.004,.785);
}
function dish(k,n,i){
  if(n===0){if(i===1)fries(k);else burger(k,i===2)}
  if(n===1){if(i===0)meal(k,'沙茶面');else if(i===1)dumplings(k);else kettle(k,0,0,.016,.605,tea,0,false)}
  if(n===2){
    if(i===0)meal(k,'虾仁炒饭');
    else if(i===1)meal(k,'金汤海鲜面');
    else{
      k.pot('#9cc052',0,0,0,[[0,.067],[.042,.114],[.131,.129],[.173,.111],[.212,.071,1.04,shell],[.218,.058,1.06,white]],9);
      k.line('#ef7352',[[0,.214,0],[.067,.334,0],[.136,.351,.023]],.009);
      k.disk(tea,-.083,.186,0,.004,.316,5);
      k.pot(orange,-.083,.329,0,[[0,.134],[.067,.01,1.04,brass]],8);
    }
  }
}
function table(k,n,s,j,tone){
  const x=s*(j?3.1:3.86),z=j?5.72:1.07;
  k.at(x,.886,z,(j?s:-s)*PI*.5,1,()=>{
    k.ring(brass,0,.002,0,.742,.742,.012,0,26);
    tray(k,-.021,0,.306,.904,.49,tea);
    k.at(-.119,.049,.296,-.11,1,()=>dish(k,n,j&&n===2?1:j?1:0));
    if(n===1)cup(k,.231,.051,.309,1.245,tone,.296);else juiceAt(k,.239,.05,.307,n===0?tea:orange,0);
    for(const q of both)k.line(brass,[[-.347+q*.017,.053,.132],[-.342+q*.014,.053,.487]],.009);
    k.box(tone,.34,.035,-.241,.231,.067,.144,.017);
    for(let i=0;i<5;i++)k.box(white,.32+i*.009,.104,-.251,.132,.102,.017,.007,i*.103);
    posy(k,-.344,0,-.227,.828,tone,-1);
    // 外侧是玩家座位，托盘和餐具在点单后摆上。

    for(const side of both){
      k.pillow(tone,0,.035,side*1.274,.487,.291,.099,shell,side*.147,0,2,7);
      k.box(gold,0,.171,side*1.346,.552,.021,.101,.009);
    }
  });
}
function juiceAt(k,x,y,z,c,i){k.at(x,y,z,0,1,()=>juice(k,c,i))}
function snack(k,i,tone,menu){
  const y=1.174;
  for(const m of both){
    const x=m*.626;
    tray(k,x,y,.627,1.195,.398,tone);
    k.box(oil,x,1.032,.872,1.017,.163,.043,.009);
    const [n,p]=menu[m<0?2:3];
    k.sign(x,1.034,.897,.97,.146,n+'     ¥'+p,'',oil,shell);
    for(let j=-1;j<=1;j++){
      k.at(x+j*.344,y+.052,.631+.017*cos(j),.064*j,1,()=>{
        if(i===0){
          // 格纹脆筒、草莓双球和奶油旋花，套在吧台的金色支架中。
          k.disk(brass,0,.017,0,.093,.035,9);k.disk(tea,0,.075,0,.029,.094,8);
          k.pot(amber,0,.066,0,[[0,.021],[.179,.091],[.191,.094,1.05,shell]],10);
          for(let v=1;v<=4;v++)k.ring(v===1?brass:oak,0,.061+.044*v,0,.023+.017*v,.023+.017*v,.0036,0,10);
          if(m<0){
            k.ball((j+1)%2?white:rose,0,.298,0,.097,.089,.096,10);
            k.ball(straw,.013,.412,-.009,.074,.076,.078,10);
          }else k.line(white,Array.from({length:44},(_,u)=>{
            const a=.501*u,r=.064-.00127*u;
            return [r*sin(a),.271+.0041*u+.021*(u/43)**11,r*cos(a),1-.79*(u/43)**9];
          }),.031,6);
          k.line('#c87931',[[.024,.27,-.047],[.094,.438,-.061]],.014,6);
          for(let u=0;u<8;u++)k.ball(u%2?oak:brass,.063*cos(u*.79),.34+.024*sin(u),.058*sin(u*.79),.01,.009,.013,5);
        }else if(i===1){
          if(m<0)k.at(0,0,0,0,.83,()=>meal(k,'手作鱼丸'));
          else{
            for(const h of both){
              k.line(brass,[[h*.048,.056,-.163],[h*.066,.039,.254]],.009);
              for(let t=0;t<3;t++){
                const z=-.105+.101*t;
                k.box([orange,amber,orange][t],h*.056,.059,z,.115,.093,.105,.031,(t-1)*.204);
                k.line(oak,[[h*.056-.031,.099,z+.02],[h*.056+.031,.104,z+.02]],.006);
                k.ball(jade,.057*h+.014,.112,z,.016,.006,.009,6);
                k.ball(brass,.057*h-.014,.112,z-.025,.011,.006,.008,6);
              }
            }
          }
        }else{
          k.at(0,0,0,-.014,1.42,()=>juice(k,m<0?straw:'#853343',1));
          k.ball(m<0?lime:rose,-.036,.297,.019,.044,.013,.026,9);
          k.ball(m<0?red:tea,-.077,.297,-.013,.024,.029,.022,8);
        }
      });
    }
    for(let u=-2;u<=2;u++){
      const x=1.142*m+u*.143;
      k.disk(white,x,1.295,-.579,.059,.242,9);
      k.disk(tone,x,1.348,-.579,.061,.056,9);
      k.disk(brass,x,1.422,-.579,.063,.011,9);
    }
    if(m<0)penCup(k,-1.509,y,.617,tone);
    else{
      k.box(oil,1.531,1.267,.674,.229,.193,.081,.015);
      k.sign(1.528,1.264,.72,.203,.151,'收款','',tone,white);
    }
    for(let u=-1;u<=1;u+=2){
      const x=u*1.191;
      k.ball(gold,x,.406,m*.817,.074,.074,.029,9);
      for(let j=0;j<8;j++)k.ball(oil,x+.101*sin(j*.785),.405+.101*cos(j*.785),m*.812,.018,.018,.013,5);
    }
  }
  for(let i=-5;i<=5;i++){
    const x=i*.337;
    k.ball(i%2?white:tone,x,2.284,.873,.167,.11,.067,9);
    k.disk(brass,x,2.184,.876,.034,.039,8);
    k.ball('#ffefa4',x,2.125,.876,.049,.058,.047,7,0,.654);
  }
  k.box(brass,0,.535,.693,1.81,.027,.017);
  k.box(brass,0,.99,.693,1.81,.028,.017);
}
export function fairDining(root,n,menu,index,flavor){
  const [name,tone,...items]=menu;
  if(index){
    repeatDetail(root,'方特 · '+name+' · 出餐台',0,0,0,0,49,k=>snack(k,flavor,tone,menu));return;
  }
  carve(root,name+' · 出品和堂食区',k=>{
    for(const s of both)for(const j of [0,1])table(k,n,s,j,tone);
    for(let j=0;j<3;j++){
      const x=(j-1)*3.42*.96;
      tray(k,x,1.158,-1.728,1.301,.729,oak);
      const [label,price]=items[j];
      for(const m of both)k.at(x+m*.278,1.206,-1.742,.11*m,1.179,()=>dish(k,n,j));
      k.box(tone,x,1.236,-1.349,.729,.181,.038,.015);
      k.sign(x,1.237,-1.323,.677,.157,label+'  ¥'+price,'',tone,white);
      if(n===0)juiceAt(k,x+.793,1.157,-1.717,tea,0);
      else cup(k,x+.809,1.159,-1.706,1.364,tone,-.178);
      for(let i=0;i<5;i++){
        const p=(j-1)*3.42+i*.21-1.31;
        k.disk(white,p,1.539,-3.58,.073,.143,8);k.disk(tea,p,1.767,-3.58,.076,.036,8);
        k.box(tone,p,1.539,-3.504,.061,.081,.011,.005);
      }
      for(const u of both){
        k.box(brass,x+1.287*u,1.664,-1.942,.041,1.014,.041,.009);
        k.box(tea,x+1.287*u,2.086,-1.86,.047,.19,.172,.01);
      }
      k.box(tone,x,2.169,-1.84,2.698,.089,.314,.018);
      k.box(white,x,2.111,-1.779,2.463,.025,.125,.011,0,.29);
    }
    k.sign(-1.4,1.557,-1.559,.538,.353,'请在此点单','ORDER',jade,white);
    for(const m of both){
      k.box(brass,0,.71+.292*m,-1.25,9.899,.022,.04);
      posy(k,4.821*m,1.161,-1.778,1.103,tone,-1);
      k.box(oak,m*2.069,1.215,-1.677,.246,.106,.252,.014);
      for(let i=0;i<5;i++)k.box(white,m*2.069,1.274+i*.016,-1.677,.236,.018,.231,.009,.084*i);
    }
  },{range:68});
}
// 潮汐咖啡。按菜单制作椰香拿铁、可颂和鲜果挞，保留可坐的海景双椅。
export function tideCoffee(root){
  carve(root,'椰风寨 · 潮汐咖啡',k=>{
    k.box(jade,0,.721,1.761,2.684,.49,.054,.022);
    k.box(brass,0,.721,1.796,2.639,.429,.028,.012);
    k.sign(0,.721,1.813,2.605,.397,'潮  汐  咖  啡','T I D E   C O F F E E',jade,white);
    const pastry=['可颂','果挞'];
    for(let j=0;j<3;j++){
      const y=1.136+.247*j;
      for(let i=0;i<4;i++){
        const x=-2.202+.393*i;
        k.disk(shell,x,y+.03,1.294,.154,.016,16);
        k.at(x,y+.04,1.295,-.24+.119*i,1.05,()=>bun(k,pastry[(i+j)%2]));
      }
      k.box(brass,-1.612,y+.018,1.628,1.562,.041,.019,.006);
      k.box('#ffeaaa',-1.612,y+.003,1.571,1.544,.014,.025,0,0,.47);
    }
    k.sign(-1.614,1.866,1.634,1.514,.144,'海盐可颂    ·    鲜果挞','',tea,shell);
    k.box(tea,-1.614,1.861,1.616,1.538,.175,.031,.009);
    for(let j=-2;j<=2;j++){
      const x=.115+j*.223;
      k.disk(j%2?jade:oak,x,1.147,1.304,.104,.018,14);
      k.at(x,1.163,1.306,-.31,1,()=>{
        if(j%2)cup(k,0,0,0,1.069,white,0);
        else{
          k.pot(tea,0,0,0,[[0,.054],[.043,.056,1.056,shell],[.104,.061,1.103,amber],[.152,.064],[.17,.067,1,white]],14);
          k.ring(white,0,.154,0,.064,.064,.006,0,12);
          k.line(tea,[[.008,.17,0],[.041,.257,-.032]],.005);
        }
      });
    }
    penCup(k,.743,1.138,1.394,jade);
    for(const m of both){
      for(let j=0;j<2;j++){
        for(let i=0;i<8;i++){
          const x=m*(2.693+i*.26),y=1.969+j*.487;
          k.box([jade,red,blue][(j+i)%3],x,y+.119,-2.893,.055,.069,.009,.003);
          k.box(shell,x,y+.124,-2.882,.024,.027,.008,.002,.785);
        }
        k.box(brass,3.61*m,1.931+j*.487,-2.778,2.283,.032,.029,.005);
      }
      const x=m*3.969,z=6.231;
      k.ring(brass,x,.922,z,.642,.642,.009,0,29);
      k.shade(x,.124,z,.79,.747,.232);
      tray(k,x+.302,.924,z+.046,.456,.363,oak);
      k.at(x+.312,.974,z+.034,-.069,1.218,()=>bun(k,pastry[m>0?0:1]));
      posy(k,x-.267,.924,z-.273,.916,jade,1);
      k.disk(jade,x-.309,.934,z+.14,.151,.018,14);cup(k,x-.309,.945,z+.14,1.399,white,-.07);
      for(const s of both){
        const u=z+s*.995;
        k.pillow(jade,x,.731,u,.623,.509,.09,white,-PI*.5,0,2,7);
        k.pillow(m>0?red:mint,x,.984,u+.163*s,.538,.357,.129,white,.155*s,.069*m,2,7);
      }
      k.pillow(jade,m*.64,.875,7.003,.938,.531,.177,white,-.115,0,2,10);
      k.pillow(m>0?amber:mint,m*.896,.793,7.235,.378,.366,.187,white,-.138,-.237*m,0,7);
      k.box(brass,m*.64,.512,7.564,1.004,.032,.017,.006);
      for(let i=0;i<4;i++){
        const v=4.272+i*1.347;
        k.disk(jade,m*5.883,1.117,v,.114,.171,10);
        k.disk(white,m*5.883,1.223,v,.107,.167,10,.61);
        k.pot(oil,m*5.883,1.309,v,[[0,.169],[.083,.04]],12);
      }
    }
  },{range:64});
}
