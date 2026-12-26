// 可走进的街铺与世茂 E-Mall。所有小件沿用相同摆位和营业动作，不改售价、配方或碰撞。
import {carve,crafted} from './finish_carve.js?v=1012';
import {gold,shell,blue,oil,jade,red,amber,oak,tea,pearl,book,posy,bottle,penCup,readingLamp,carpet} from './finish_objects.js?v=1012';
import {saleBag} from './finish_boutique.js?v=1012';
import {servingBowl} from './finish_transit.js?v=1012';
const {PI,cos,sin}=Math;
const steel='#b6c5c9',mint='#79d7ac',peach='#ee907f',cream='#fbeade',wine='#982c36',ice='#b6d4e5',lime='#80b948',berry='#834779';
function till(k,x,y,z,label,tone=jade){
  k.sign(x,y,z,.313,.201,label,'订单确认',tone,shell,PI);
  for(const s of [-1,1])k.box(gold,x+s*.126,y-.113,z+.032,.017,.12,.023,.006);
  k.box(mint,x,y-.065,z-.003,.107,.01,.008,.003,0,.39);
}
function drink(k,x,y,z,n,s=1){
  k.at(x,y,z,PI,s,()=>{
    const tone=[buff,berry,'#fdd487',peach,'#8fb855'][n%5],c=[jade,wine,oak,blue,jade][n%5];
    k.shade(0,.003,0,.209,.169);
    k.pot(tone,0,0,0,[[0,.053],[.012,.061,1,cream],[.037,.065,.86],[.159,.078],[.191,.079,1,pearl],[.207,.084,1,c],[.221,.086,1,cream],[.227,.071,1.11,pearl]],14);
    k.ring(cream,0,.199,0,.084,.084,.005);
    for(let i=0;i<11;i++)k.ball(i%3===0?oak:'#683b2c',.057*cos(i*1.77),.043+.011*(i%2),.057*sin(i*1.77),.011,.012,.012,5);
    k.pot(c,.019,.227,.009,[[0,.011],[.124,.012],[.125,.007,.4,oil]],8,1,.03,.144);
    k.ball(cream,0,.117,.073,.046,.044,.009,9);
    k.sign(0,.12,.084,.066,.05,'茶','',c,shell);
    if(n===2||n===3)for(let i=0;i<4;i++)k.ball(n===2?lemon:peach,-.035+.023*i,.237,.021-.014*i,.018,.014,.014,6);
  });
}
const buff='#d8a875',lemon='#ffb932';
function sauce(k,x,y,z,c,n){
  k.pot(c,x,y,z,[[0,.041],[.017,.047],[.104,.047],[.119,.041],[.142,.024],[.167,.022,1,amber],[.187,.014,1,oil]],10);
  k.sign(x,y+.067,z-.05,.078,.059,n,'',shell,tea,PI);
}
function cutlery(k,x,y,z,tint){
  k.pot(tint,x,y,z,[[0,.058],[.134,.065],[.144,.069,1,amber],[.151,.063,1,tint],[.152,.058,1,tea]],12);
  for(let i=0;i<10;i++){
    const a=i*1.89,d=.042+.007*(i%3);
    k.line(i%2?buff:oak,[[x+d*.58*cos(a),y+.13,z+d*.58*sin(a)],[x+d*1.41*cos(a),y+.249+.038*(i%3),z+d*1.18*sin(a)]],.006,5);
  }
}

export function parcels(root){
  carve(root,'驿站 · 取件与分拣',k=>{
    function seal(x,y,z,w,h,d,n){
      const color=[blue,red,jade,'#8d5637'][n%4],face=z-d*.5;
      k.box('#efe3bf',x,y+h+.001,z,.048,.005,d);
      k.box('#cfad75',x,y+h*.5,face-.003,.048,h,.006);
      k.box(shell,x,y+h*.61,face-.009,.199,.111,.007);
      k.sign(x,y+h*.629,face-.015,.169,.068,'XM '+String(310+n),'',shell,oil,PI);
      k.box(color,x-.122,y+h*.813,face-.004,.037,.055,.009,.002);
      for(let i=0;i<14;i++)k.box(oil,x-.072+.011*i,y+h*.618-.035,face-.016,.002+.002*(i%3),.026,.004);
      k.box(color,x+.068,y+h+.006,z-.034,.056,.006,.109,.003,.032);
    }
    let n=0;
    for(const y of [.09,.74,1.39,1.99]){
      for(let x=-1.85;x<2.4;x+=.42){
        const w=.3+n%3*.04,h=.22+n%4*.07;
        seal(x+w/2,y,13.435,w,h,.47,n++);
      }
      k.box(oil,.381,y-.024,13.136,4.54,.021,.017);
    }
    for(let r=0;r<4;r++){
      const y=.09+.625*r;
      k.box(blue,-2.143,y+.21,11.821,.022,.174,1.174,.008);
      k.sign(-2.128,y+.211,11.824,1.124,.147,'分拣区   B-0'+(r+1),'',blue,shell,PI/2);
    }
    for(let j=0;j<6;j++)seal(.64+.33*j,0,9.575,.28,.25+.1*(j%3),.35,57+j);
    k.box(oil,1.85,1.219,10.898,.509,.342,.025,.01);
    k.sign(1.85,1.221,10.877,.462,.306,'快递驿站','包裹分拣    /    扫码入库',blue,shell,PI);
    k.box(blue,1.5,.647,10.591,2.021,.448,.024,.011);
    k.sign(1.5,.646,10.572,1.986,.41,'鹭岛快递    取件区','PARCEL COLLECTION',blue,shell,PI);
    k.box(amber,1.5,.411,10.591,2.066,.032,.026);
    k.box(blue,.839,1.097,10.684,.323,.077,.015,.006);
    k.sign(.839,1.096,10.673,.278,.063,'0.86   kg','',oil,mint,PI);
    k.box(buff,.831,1.205,10.893,.332,.21,.266,.006);
    seal(.831,1.1,10.893,.332,.21,.266,72);
    k.box(oil,1.224,1.211,10.759,.164,.084,.091,.014);
    k.box(mint,1.224,1.212,10.709,.097,.034,.012,.003,0,.48);
    k.line(oil,[[1.25,1.089,10.821],[1.38,1.052,10.947],[1.53,1.052,11.011],[1.827,1.079,11.068]],.009);
    penCup(k,2.441,1.044,11.044,blue);book(k,2.328,1.043,10.838,PI,'签收单',red,.849);
    k.sign(-.09,2.727,13.879,3.866,.349,'入库   /   取件   /   寄件','',blue,shell,PI);
    k.box(blue,-.09,2.727,13.902,3.99,.408,.043,.012);
    carpet(k,-.835,.014,9.189,1.728,.762,blue,buff);
  },{range:34});
}
export function streetTea(root){
  carve(root,'茶饮 · 三款杯身与备料',k=>{
    till(k,-2.401,1.261,12.502,'取单');
    for(let i=0;i<3;i++){
      const x=-1.85+.28*i;
      drink(k,x,1.112,12.413,[0,2,3][i],1.18);
      k.box(jade,x,1.17,12.235,.243,.112,.024,.009);
      k.sign(x,1.169,12.218,.236,.098,['珍珠奶茶','百香果','杨枝甘露'][i],'',jade,shell,PI);
    }
    cutlery(k,-2.066,1.108,12.69,jade);
    for(let n=0;n<5;n++){
      const x=-1.959+n*.194;
      k.pot([berry,amber,'#944927',jade,peach][n],x,1.109,12.672,[[0,.069],[.119,.075],[.146,.051,1,steel],[.197,.041,1,shell],[.209,.048,1,jade]],10);
      k.sign(x,1.181,12.591,.112,.073,['果酱','蜂蜜','黑糖','茶汤','椰果'][n],'',jade,shell,PI);
    }
    for(const side of [-1,1])k.box(gold,-1.635+side*1.008,.556,12.184,.009,.917,.009);
  },{range:31});
}
export function streetNoodles(root){
  carve(root,'月华 · 沙茶面和分餐小碟',k=>{
    let i=0;
    for(const z of [10.3,14.1])for(const x of [-6.2,-3.3,-.4]){
      k.at(x,.631,z,PI+.057*(i-2),.869,()=>servingBowl(k,.191,0,.049,i));
      k.at(x-.489,.631,z,-.291,.769,()=>{
        cutlery(k,.005,0,-.19,jade);
        sauce(k,-.113,0,.022,wine,'辣');sauce(k,.015,0,.052,tea,'醋');
        k.pot(cream,.231,0,-.132,[[0,.063],[.028,.103],[.061,.108],[.062,.091,.6,red]],11);
      });
      k.box(wine,x+.512,.726,z+.156,.206,.188,.021,.011);
      k.sign(x+.512,.726,z+.139,.189,.167,'0'+(++i),'',wine,shell,PI);
      k.sign(x+.512,.726,z+.171,.189,.167,'0'+i,'',wine,shell);
    }
    for(const z of [12.6,15.2])k.at(3.1,.625,z,PI/2,.868,()=>servingBowl(k,0,0,0,2));
    for(let i=0;i<3;i++)sauce(k,2.914+.108*i,1.107,8.247,[wine,jade,tea][i],['辣','葱','醋'][i]);
    cutlery(k,4.514,1.115,8.316,red);
    k.box(red,4.021,1.187,8.202,.536,.171,.029,.009);
    k.sign(4.021,1.187,8.18,.516,.137,'新鲜配料','',red,shell,PI);
    for(let i=0;i<4;i++)for(let s=0;s<3;s++){
      const x=3.51+i*.159,z=8.366+s*.104;
      k.ball([amber,red,pearl,'#93b743'][i],x,1.286,z,.056,.044,.051,7);
    }
  },{range:39});
}
export function coldTrim(root,u,z,len,cw,sh,items){
  if(!crafted)return;
  carve(root,'取菜柜 · 分层价签和拉手',k=>{
    for(let i=0;i<sh.length;i++){
      const y=sh[i],clr=i%2?jade:wine;
      k.box(oil,u-.324,y-.026,z+len/2,.016,.057,len-.091);
      for(let j=0;j<4;j++){
        const a=items[(i*4+j)%items.length],v=z+.1+(j+.5)*cw;
        k.box(clr,u-.339,y-.005,v,.016,.108,.437,.008);
        k.sign(u-.351,y-.005,v,.396,.089,a.n+'   ¥'+a.p,'',cream,tea,-PI/2);
      }
    }
    for(let j=0;j<4;j++){
      const v=z+.03+(j+(j%2?.12:.88))*(len-.06)/4;
      k.box(oil,u-.425,.996,v,.037,.394,.041,.013);
      for(const r of [-1,1])k.box(steel,u-.411,.996+.207*r,v,.073,.028,.05,.009);
      k.box(amber,u-.39,.161,v+(j%2?.348:-.348),.028,.093,.597,.012);
      for(let i=0;i<9;i++)k.box(oil,u-.411,.16,v+(j%2?.348:-.348)+(i-4)*.061,.021,.061,.017);
    }
  },{range:24});
}
function checkout(k,u,v,title,col){
  till(k,u-.35,1.401,v-.139,'收银台',col);
  k.box(oil,u+.404,1.18,v,.163,.027,.12,.006);
  k.box(steel,u+.404,1.194,v,.086,.005,.033);
  k.box(cream,u+.404,1.217,v+.011,.074,.047,.01);
  k.sign(u+.404,1.132,v-.098,.135,.051,'小票','',col,shell,PI);
  k.box(col,u,.643,v-.337,1.279,.367,.022,.009);
  k.sign(u,.643,v-.353,1.241,.326,title,'收银    /    CHECKOUT',col,cream,PI);
  k.box(gold,u,.424,v-.334,1.312,.021,.015);
  k.box(steel,u+.06,1.061,v-.09,.283,.017,.21,.007);
  for(let i=0;i<16;i++)k.box(i===15?red:oil,u-.033+i%4*.059,1.076,v-.158+Math.floor(i/4)*.044,.048,.018,.031,.005);
  saleBag(k,u+.157,1.05,v+.165,col,.6,PI,title);
}
function toys(k,hw,D){
  const tones=[peach,blue,amber,jade,berry],names=['浪花','骑楼','灯塔','白鹭','钢琴'];
  checkout(k,hw-1.55,D-1.5,'小海鸥',berry);
  for(const side of [-1,1]){
    for(let j=0;j<5;j++){
      for(let i=0;i<12;i++){
        const n=(i+j+(side>0?2:0))%5,y=.59+j*.42,z=1.75+i*.4,x=side*(hw-.557);
        k.sign(x,y,z,.173,.195,names[n],'鼓浪屿',tones[n],cream,-side*PI/2);
        k.box(cream,x-.002*side,y+.122,z,.061,.007,.128);
      }
    }
  }
  for(let i=0;i<7;i++){
    const x=-.75+i*.25;
    k.box(cream,x,.987,3.043,.192,.217,.008,.004);
    k.sign(x,.982,3.035,.174,.181,names[i%5],'海风系列',tones[i%5],shell,PI);
    k.box(gold,x,1.114,3.14,.064,.006,.107);
    k.sign(x,.995,3.758,.177,.186,names[(i+2)%5],'小海鸥',tones[(i+2)%5],cream);
  }
  k.box(berry,0,.439,2.833,1.62,.499,.047,.021);
  k.sign(0,.439,2.803,1.525,.431,'鼓浪屿 · 海风系列','BLIND    BOX',berry,shell,PI);

}
function bookshop(k,hw){
  const x=-(hw-1.4);
  checkout(k,x,1.15,'两两书吧',jade);
  for(let i=0;i<3;i++)book(k,x+.636,1.049+i*.028,1.126,PI+.118*i,['散步','鹭岛','海风'][i],[wine,amber,jade][i],.76);
  readingLamp(k,x-.644,1.05,1.313,.75,jade);
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const y=.152+j*.44;
      k.box(gold,s*(hw-.604),y,4.0,.025,.023,4.758);
      for(let i=0;i<3;i++){
        const v=2.344+i*1.594;
        k.box(j%2?jade:tea,s*(hw-.62),y,v,.024,.092,.391,.009);
        k.sign(s*(hw-.637),y,v,.37,.08,['人文','纪实','游记','食谱','文学','艺术'][(i+j)%6]+'   '+(i+1),'',j%2?jade:tea,cream,-s*PI/2);
      }
      for(let n=0;n<23;n++){
        const z=1.79+n*.199;
        k.box(n%3===1?amber:cream,s*(hw-.557),y+.074,z,.01,.012,.044);
        k.box(n%3===1?amber:cream,s*(hw-.557),y+.096,z,.01,.008,.044);
      }
    }
  }
}
function milktea(k,hw,D){
  k.box(cream,0,1.075,D-.95,2*hw-.972,.05,.861,.015);
  for(let i=0;i<6;i++){
    const name=['多肉葡萄','芝芝莓莓','烤黑糖波波','纯绿妍茶后'][i%4],x=.2+.36*i;
    drink(k,x,1.1,D-1.2,[1,3,0,4][i%4],1.157);
    k.box(oil,x,1.148,D-1.349,.299,.096,.023,.011);
    k.sign(x,1.15,D-1.367,.284,.079,name,'',oil,shell,PI);
  }
  for(const x of [-2.2,-1.5]){
    k.box(oil,x,1.44,D-1.286,.346,.33,.04,.013);
    k.box(steel,x,1.14,D-1.278,.372,.034,.22,.009);
    k.box(steel,x,1.356,D-1.349,.17,.089,.079,.014);
    for(const d of [-1,1]){
      k.ball(d===1?mint:peach,x+.112*d,1.554,D-1.32,.026,.026,.016);
      k.disk(oil,x+.044*d,1.284,D-1.354,.013,.064);
    }
    k.sign(x,1.473,D-1.36,.24,.085,'萃茶    85°','',tea,cream,PI);
    k.pot(tea,x,1.65,D-1.08,[[0,.141],[.034,.151,1,steel],[.241,.164],[.263,.177,1,oil],[.28,.161,1,oil]],16);
  }
  const cols=[wine,amber,jade,peach,berry];
  for(let i=0;i<5;i++)bottle(k,.073+.209*i,1.102,D-.782,cols[i],1.145);
  for(const s of [-1,1]){
    const x=s*(hw-1.1);
    drink(k,x-.119,1.06,1.67,s===1?0:1);
    posy(k,x+.127,1.061,1.55,.527,cream,-1);
  }
}

function convenience(k,hw,D){
  const c='#1863b8',x=-(hw-1.1);
  const items=[
    ['金枪鱼饭团','¥8',jade,cream],['矿泉水','¥3',c,shell],['奶茶','¥15',tea,'#ffd591'],
    ['照烧鸡腿便当','¥22',red,cream],['绿豆冰棍','¥4',mint,oil]
  ];
  checkout(k,x,1.6,'便利店',c);
  k.sign(x+.4,1.401,.662,.257,.119,'现磨咖啡','',oil,shell,PI);
  k.box(steel,x+.4,1.259,.646,.094,.099,.069,.009);
  for(let i=0;i<6;i++){
    const xx=x-.4+i%3*.15,z=.77+Math.floor(i/3)*.15;
    k.line(oak,[[xx,1.296,z],[xx+.024,1.426,z+.022]],.005);
    k.ball(['#f2c180',cream,'#974731'][i%3],xx+.006,1.342,z+.009,.033,.032,.032,6);
  }
  for(const u of [-1.35,1.35])for(const s of [-1,1]){
    for(let row=0;row<3;row++){
      const y=.285+.44*row;
      k.box(c,u+s*.455,y-.129,4,.021,.06,2.991);
      for(let i=0;i<9;i++){
        const m=(i+row*3+(s===1?1:0))%5,a=items[m],z=2.65+i*.33;

        k.at(u+s*.255,y-.12,z,s*PI/2,1,()=>{
          if(m===0){
            k.pot(oil,0,0,0,[[.004,.127],[.023,.135],[.109,.103,1,'#f2eada'],[.206,.041],[.224,.018]],8,.577);
            k.box(oil,0,.06,.056,.098,.102,.033,.004);
            k.sign(0,.109,.079,.157,.077,a[0],'',jade,shell);
            k.box(red,0,.219,.002,.027,.032,.047,.007);
            k.line(cream,[[-.116,.021,.032],[0,.224,.013],[.116,.021,.032]],.004);
          }else if(m===1){
            for(const side of [-1,1]){
              const xx=side*.065;
              k.pot(ice,xx,0,0,[[0,.046],[.024,.054,.86,c],[.055,.051],[.156,.053],[.213,.049],[.25,.025],[.273,.024,1,c],[.284,.027,1,c]],10);
              k.disk(c,xx,.111,0,.054,.102,10);
              k.sign(xx,.11,.058,.094,.083,a[0],'',c,cream);
              k.ring(cream,xx,.171,0,.052,.052,.004,0,10);
            }
          }else if(m===2){
            drink(k,0,.002,0,0,.865);
          }else if(m===3){
            for(let j=0;j<2;j++){
              const h=.044+j*.101;
              k.box(oil,0,h,0,.275,.076,.235,.022);
              k.box('#a54227',0,h+.027,0,.28,.042,.24,.016);
              k.box(pearl,0,h+.047,0,.251,.012,.219,.011);
              for(let i=0;i<7;i++)k.ball([lime,tea,oak,amber,red,oak,oak][i],-.097+.031*i,h+.059,.016*cos(i*2.331)-.039,.018,.024,.035,5);
              k.box(cream,0,h+.057,.057,.235,.025,.072,.009);
              k.sign(0,h,.123,.216,.061,a[0],'',red,shell);
              k.sign(0,h+.072,.057,.194,.049,a[0],'',cream,oil,0,true);
            }
          }else {
            for(const d of [-1,1]){
              const x=d*.067;
              k.box('#a3d193',x,.122,0,.121,.236,.085,.023);
              for(const s of [-1,1])k.box(jade,x,.12+s*.111,0,.124,.027,.069,.005);
              k.sign(x,.104,.045,.115,.067,'绿豆','',cream,teal);
              k.ball(cream,x,.173,.039,.029,.047,.008,7);
              k.box(oak,x,.14,.046,.012,.034,.003);
            }
          }
        });
        k.sign(u+s*.471,y-.128,z,.238,.049,a[0]+'  '+a[1],'',cream,oil,s*PI/2);
      }
    }
    k.box(c,u+s*.428,1.406,4,.029,.114,2.98,.012);
    k.sign(u+s*.45,1.406,4,.856,.106,'轻食   /   饮品','',c,shell,s*PI/2);
  }
  for(let i=0;i<=6;i++){
    const u=(hw-.4)*(i-3)/3;
    k.box(steel,u,1.174,D-.87,.048,1.727,.041,.009);
    if(i<6)k.box(oil,u+.101,1.101,D-.928,.043,.383,.053,.011);
    if(i<6)k.sign(u+.593,2.011,D-.874,.786,.158,items[i%5][0],'',c,cream,PI);
  }
  for(let j=0;j<4;j++)for(let i=0;i<20;i++){
    const u=-(hw-.8)+i*(2*hw-1.6)/19, y=.32+j*.44;
    k.disk([c,jade,tea][i%3],u,y+.278,D-.6,.038,.042,8);
    k.disk(cream,u,y+.128,D-.6,.049,.083,8);
  }
}
function clothing(k,hw,D){
  const x=-(hw-1.61),z=D-1.57;
  k.sign(x,1.169,z-.026,.237,.126,'会员','积分',teal,shell,PI);
  saleBag(k,x-.478,1.021,z,teal,.931,PI,'为系');
  for(let i=0;i<2;i++){
    const z=2.7+i*2;
    k.sign(0,1.173,z-.016,.279,.138,i?'海岸系列':'夏日新款','',cream,oil,PI);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*.367;
      k.box(cream,x,.756,z-.476,.159,.064,.009);
      k.sign(x,.756,z-.483,.14,.055,['S','M','L','XL'][j],'',cream,oil,PI);
    }
    k.box(i?amber:jade,0,.079,z-.426,.769,.124,.035,.008);
    k.sign(0,.079,z-.448,.68,.102,'L W I N S E A','',i?amber:jade,oil,PI);
  }
  carpet(k,.006,.029,1.124,1.741,1.122,teal,amber);
}
const teal='#31535c';
function hokkien(k,D){
  const z=D-1.3;
  for(let i=0;i<42;i++){
    const x=-3.419+i*.167;
    k.box(i%2?oak:tea,x,.516,z-.513,.127,.833,.019,.007);
  }
  k.box(wine,0,.528,z-.544,2.355,.62,.04,.008);
  k.box(gold,0,.528,z-.569,2.24,.536,.009,.004);
  k.sign(0,.527,z-.578,2.207,.483,'闽南小吃    ·    取餐','一碗沙茶    /    一口海味',wine,'#ffe0a1',PI);
  for(const x of [2.6,1.7]){
    k.pot(steel,x,1.447,z+.15,[[0,.306],[.017,.316],[.049,.298,1,'#e5eff1'],[.089,.1],[.104,.043,1,oil]],20);
    k.disk(oil,x,1.566,z+.15,.05,.05);
    for(const side of [-1,1])k.box(oil,x+.336*side,1.323,z+.15,.093,.054,.16,.024);
    k.sign(x,1.265,z-.159,.271,.125,x>2?'沙茶汤':'花生汤','',wine,shell,PI);
  }
  for(let i=0;i<4;i++){
    const x=-(.8+i*.3);
    k.disk(i%2?'#f5dab7':red,x,1.118,z-.1,.096,.007);
    k.ring(cream,x,1.122,z-.1,.097,.097,.008);
    for(let j=0;j<7;j++)k.ball([lime,cream,'#f9bf54'][j%3],x+.069*cos(j*1.881),1.128,z-.1+.051*sin(j*1.881),.018,.014,.023,6);
  }
  for(let i=0;i<10;i++){
    const x=-.019+.163*(i%5),v=z+.062+Math.floor(i/5)*.169;
    k.pot(i%2?'#6a8a39':'#7e8832',x,1.099,v,[[0,.049],[.014,.081],[.079,.056],[.132,.018],[.137,0]],4);
    k.ring(cream,x,1.153,v,.055,.055,.004,0,4);
  }
  cutlery(k,-2.193,1.062,z+.026,wine);
  for(let i=0;i<3;i++)sauce(k,-2.799+.157*i,1.06,z-.004,[wine,tea,red][i],['辣','醋','酱'][i]);
}

function dining(k,id,hw){
  const pot=id==='hotpot',stick=id==='chuanr',tone=pot?'#b43434':stick?'#31636a':'#9a4835',w=pot?.55:stick?1.09:.98,
    h=pot?.77:.75,u=pot?-1.4:-1.55,sw=pot?.99:1.59,table=pot?[2.6,5.4]:[2.55,5.45],cz=pot?.72:stick?.8:.78;
  for(let i=0;i<2;i++){
    const v=table[i];
    for(const s of [-1,1]){
      const bx=u,by=pot?.44:.42,bz=v+s*cz;
      k.pillow(tone,bx,by+.01,bz,sw-.033,.313,.066,amber,PI/2,0,4);
      if(!stick){
        const zz=v+s*(pot?.9:.97);
        k.pillow(tone,bx,by+.25,zz-s*.032,sw-.03,.472,.117,gold,0,0,6);
        k.box(gold,u,by+.491,zz,sw+.008,.03,.071,.014);
        k.box(tone,u,by+.249,zz+s*.033,sw-.022,.439,.023,.011);
        for(let j=0;j<6;j++){
          const xx=u+sw*(j-2.5)/6;
          k.box(tea,xx,by+.249,zz+s*.048,.008,.398,.006);
          for(const r of [-1,1])k.ball(amber,xx,by+.249+r*.158,zz+s*.053,.011,.011,.008,6);
        }
        k.box(tea,u,by+.255,zz+s*.066,.34,.165,.024,.011);
        k.sign(u,by+.255,zz+s*.081,.302,.15,(pot?'汤':'炙')+'   0'+(i+1),'',tea,cream,s===1?0:PI);
      }
      k.box(gold,u+s*(w-.008),h-.032,v,.022,.015,pot?.981:stick?.876:.843);
    }
    const x=u+w-(pot?.09:.127),z=v+.007;
    k.box(tone,x,h+.061,z,.128,.122,.194,.014);
    k.box(amber,x,h+.117,z,.131,.021,.202,.009);
    k.box(cream,x,h+.139,z,.068,.033,.121,.014);
    k.box(cream,x-.022,h+.172,z,.027,.067,.105,.004,.133);
    k.sign(x+.069,h+.068,z,.163,.078,'0'+(i+1)+'桌','',tone,cream,PI/2);
    if(!pot){
      k.at(x-.007,h,v-.274,.026,.669,()=>cutlery(k,0,0,0,tea));
      k.at(x-.059,h,v+.262,.062,.75,()=>{sauce(k,0,0,0,red,'辣');sauce(k,.119,0,0,tea,'酱')});
    }
  }
  const x=hw-1.3;
  posy(k,x+.516,1.052,1.331,.674,cream,-1);
  k.sign(x,.584,.934,.997,.331,'结账   /   预约','CHECKOUT',tone,cream,PI);
}
function prep(k,id,hw){
  const tea=id==='teadiy',tone=tea?jade:wine,x=-hw+.5,z=tea?3.6:3.4,y=tea?.95:.9,w=tea?1.75:1.6;
  k.at(x,0,z,PI/2,1,()=>{
    for(let i=0;i<19;i++)k.box(i%2===1?tone:teal,(i-9)*w/19,y*.481,.266,.055,y-.13,.015,.004);
    k.box(gold,0,.089,.278,w,.024,.021);
    k.box(gold,0,y-.058,.278,w,.028,.021);
    k.box(tone,0,.501,.288,1.105,.384,.033,.011);
    k.sign(0,.501,.309,1.069,.356,tea?'手作茶室':'厦门沙茶面',tea?'摇一杯自己的口味':'烫面   /   浇汤   /   加料',tone,cream);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*w*.235;
      k.box(tone,x,y+.491,-.299,.271,.13,.021,.008);
      k.sign(x,y+.491,-.284,.261,.12,tea?['加料','调制','加糖','封口'][i]:['面篓','沸水','沙茶','热汤'][i],'',tone,shell);
    }
    if(!tea){
      for(const s of [-1,1])k.ring(amber,s*.42,y+.274,-.05,s<0?.174:.154,s<0?.174:.154,.008);
      for(let i=0;i<3;i++)sauce(k,-.13+i*.121,y+.032,-.061,[red,'#a54b2a',lime][i],['辣','醋','葱'][i]);
      for(let i=0;i<4;i++)k.pot(cream,.675,y+.031+i*.035,.061,[[0,.057],[.048,.103],[.074,.112,1,tone],[.079,.108],[.072,.102],[.024,.054],[.02,.003]],12);
    }
  });
}
export function shopFinish(F,S,hw,D){
  if(!crafted)return;
  const id=S.id;
  const render={popmart:toys,liangliang:bookshop,lawson:convenience,lwinsea:clothing,heytea:milktea};
  carve(F.grp(0,0,0,0),'世茂 · '+S.name,k=>{
    if(render[id])render[id](k,hw,D);
    else if(id==='minnan')hokkien(k,D);
    else if(id==='hotpot'||id==='chuanr'||id==='yakiniku')dining(k,id,hw);
    else if(id==='teadiy'||id==='shacha')prep(k,id,hw);
  },{range:26});
}
