// 中山路十二店。把街边已有菜单投到实际柜面，不新建交易或碰撞区。
import {carve,crafted} from './finish_carve.js?v=1012';
import {oil,blue,amber,red,pearl,shell,jade,tea,oak,gold,carpet,posy,cup,book,kettle,penCup,printWall} from './finish_objects.js?v=1012';
import {bun} from './finish_market.js?v=1012';
import {saleBag} from './finish_boutique.js?v=1012';

const {PI,sin,cos,sqrt}=Math;
const white='#fff4dc',lime='#91bc42',rice='#f6deab',crab='#ea6b41',plum='#853e49',cream='#ffe0b0',orange='#fe993c',
sea='#327180',mint='#85b4a4',grape='#b18bad',ink='#353744',sesame='#302d2f';
function plate(k,tone=sea){
  k.shade(0,.002,.009,.222,.193);
  k.pot(white,0,0,0,[[0,.079],[.014,.087],[.042,.186],[.048,.188,1,tone],[.05,.177,1,white],[.026,.096]],16);
  k.ring(gold,0,.046,0,.167,.167,.003,0,16);
}
function porcelain(k,soup,tone=sea){
  k.shade(.004,.003,.008,.193,.161);
  k.pot(white,0,0,0,[[0,.081],[.014,.082,1,tone],[.023,.079],[.084,.153],[.13,.179],[.142,.183,1,tone],[.148,.176],[.134,.168,1,soup]],18);
  k.ring(tone,0,.118,0,.169,.169,.004,0,18);
  k.ring(cream,0,.069,0,.134,.134,.003,0,15);
}
export function meal(k,n,v){
  if(/鱼丸|面$/.test(n)){
    const ball=n.includes('丸'),spice=n.includes('沙茶');
    porcelain(k,spice?'#b55827':ball?'#e2be77':'#e8773b',spice?red:jade);
    if(n.includes('面')){
      const p=[];
      for(let i=0;i<38;i++){
        const a=i*.78,r=.015+i*.0021;
        p.push([.016+r*cos(a),.142+.006*sin(i*1.98),.02+r*sin(a)]);
      }k.line('#ffd97c',p,.01,5);
    }
    for(let j=0;j<(ball?6:3);j++){
      const a=(ball?j*PI/3:-j*1.697-.28),x=.101*cos(a),z=.104*sin(a);
      if(ball)k.ball(j%2?white:rice,x,.149,z,.042,.037,.041,7);
      else if(spice&&j===2){
        k.ball(white,x,.141,z,.059,.026,.058,9);
        k.ball(orange,x,.159,z,.033,.018,.033,8);
      }else{
        const pts=[];
        for(let n=0;n<7;n++)pts.push([x+.045*cos(n*.52+.227),.162+.005*sin(n*.45),z+.038*sin(n*.52+.227),1-n*.073]);
        k.line(crab,pts,.022,7);
        for(let i=1;i<=4;i+=2)k.ball(cream,pts[i][0],.183,pts[i][2],.009,.006,.011,5);
      }
    }
    for(let i=0;i<9;i++)k.ball(i%2?lime:jade,-.11+.044*cos(i*3.721),.153+i%3*.009,.047+sin(i*2.63)*.054,.018,.009,.009,6);
    k.line(white,[[-.084,.138,-.011],[-.214,.219,-.079],[-.274,.285,-.082]],.013);
    return;
  }
  if(/花生汤|烧仙草|芋圆冰|双皮奶/.test(n)){
    const clear=n==='花生汤',ice=n==='芋圆冰';
    porcelain(k,clear?'#efca8a':n==='烧仙草'?tea:n==='芋圆冰'?grape:white,plum);
    const colors=n==='烧仙草'?[oil,sesame,cream,grape]:n==='双皮奶'||n.includes('双皮奶')?[white,plum,plum,tea]:[grape,'#f39838',white,amber];
    for(let i=0;i<26;i++){
      const u=.027*sqrt(i)*cos(i*2.32),z=.027*sqrt(i)*sin(i*2.32),y=.139+(ice?.065-i*.002:0);
      if(clear)k.ball([rice,white,amber][i%3],u,y,z,.018,.009,.027,6);
      else if(n==='烧仙草'&&i%3===0)k.box(sesame,u,y,z,.048,.037,.047,.006,i*.3);
      else k.ball(colors[i%4],u,y,z,.029,.022,.022,6);
    }
    k.line(white,[[.124,.142,0],[.247,.207,-.04]],.016);
    return;
  }
  plate(k);
  if(n==='韭菜盒'){
    for(const s of [-1,1]){
      k.at(s*.022,.058+.011*s,s*.061,s*.117,1,()=>{
        k.ball(amber,0,0,0,.142,.037,.069,10);
        const edge=[];
        for(let j=0;j<=14;j++){
          const a=PI*j/14, x=.136*cos(a),z=s*.065*sin(a);
          edge.push([x,.016,z]);k.ball(rice,x,.013,z,.013,.009,.011,6);
          if(j<10)k.ball(j%2?orange:oak,.089*cos(4*j),.035,.023*sin(j*1.7),.023,.003,.008,6);
        }
        k.line(rice,edge,.008,5);
      });
    }
    for(let j=0;j<8;j++)k.ball(j%2?lime:jade,.142+.021*sin(j*3),.062,.037*cos(j*.71),.013,.009,.011,6);
  }else if(/煎|炒饭/.test(n)){
    const fried=n.endsWith('饭');
    k.ball(fried?rice:amber,0,.049,0,.145,fried?.088:.022,.137,11);
    for(let i=0;i<23;i++){
      const r=.027*sqrt(i),h=.064+(fried?.077*sqrt(1-(r/.148)**2):.003);
      k.ball([jade,lime,crab,rice,cream][i%5],r*sin(i*2.4),h,r*cos(i*2.4),.023,.016,.014,6);
    }
    if(!fried)k.line(red,Array.from({length:16},(_,j)=>[-.121+.016*j,.079,.064*sin(j*.877)]),.008,5);
  }else if(n==='清蒸鱼'){
    k.ball('#a3c1bb',0,.069,0,.156,.042,.066,8);
    for(let s=0;s<4;s++)k.line(cream,[[-.053+s*.029,.098,-.046],[-.025+s*.029,.112,.027]],.008,5);
    k.ball(oil,-.108,.104,-.018,.012,.011,.013,6);
    for(let t=-1;t<=1;t+=2)k.ball(steel,.157,.053,t*.02,.034,.015,.028,6,t*.328);
    for(let i=0;i<5;i++)k.ball(i%2?lime:crab,.085*cos(i),.052,.101*sin(i*2.169),.033,.015,.023,6);
  }else if(/麻糍/.test(n)){
    for(let i=0;i<6;i++){
      const x=i===5?0:.092*cos(i*1.257),z=i===5?0:.092*sin(i*1.257);
      k.ball(v===0?sesame:amber,x,.082,z,.054,.049,.053,8);
      for(let j=0;j<7;j++)k.ball(j%3?v===0?white:rice:tea,x+.032*sin(j*1.9),.118+.008*sin(j),z+.022*cos(j),.005,.005,.006,4);
    }
  }else if(n==='奶油卷')k.at(0,.033,0,.147,.888,()=>bun(k,'奶油泡芙'));
  else{
    const col=n.includes('芋')?grape:n.includes('绿')?lime:n.includes('椰')?cream:amber;
    const square=n==='凤梨酥';
    for(let i=0;i<3;i++){
      const x=.094*sin(i*2.1+.22),z=.081*cos(i*2.1+.22);
      if(square)k.box(col,x,.076,z,.134,.079,.124,.012,i*.13);
      else k.pot(col,x,.034,z,[[0,.055],[.016,.074,.82],[.063,.073],[.08,.061,1.07]],10);
      k.ring(white,x,.116,z,.041,.041,.003,0,11);
      k.ball(tea,x,.117,z,.009,.006,.009,5);
    }
  }
}
const steel='#85b0b8';
function keepsake(k,n,style,tone,j){
  if(style===7){
    book(k,0,0,0,.073,n,[blue,jade,plum][j],.889);
    book(k,.004,.031,0,-.095,n,[red,pearl,blue][j],.9);
  }else if(style===6){
    k.box(tea,0,.028,0,.261,.055,.194,.012);
    k.box(cream,0,.171,-.018,.297,.265,.044,.007);
    if(j===0){
      for(let i=-1;i<=1;i++)for(let m=-1;m<=1;m++){
        const x=.084*i,y=.175+m*.075;
        k.box(i*m?sea:mint,x,y,.011,.074,.069,.014,.005);
        k.ball(i*m?cream:blue,x,y,.026,.028,.014,.006,6);
        k.ball(amber,x,y,.035,.009,.009,.004,6);
      }
    }else k.sign(0,.18,.006,.266,.215,2*j,'',sea,jade,0,false,'print');
  }else{
    k.box(tone,0,.094,0,.293,.177,.242,.021);
    k.box(gold,0,.156,0,.303,.032,.246,.006);
    k.box(cream,-.073,.094,0,.029,.189,.259,.005);
    k.sign(.048,.087,.124,.158,.076,n,'',tone,cream);
    for(const s of [-1,1])k.ball(gold,-.073+s*.042,.21,0,.056,.026,.031,6,s*.314);
  }
}
function food(k,x,y,z,n,style,tone,j,scale=1){
  k.at(x,y,z,0,scale,()=>{
    if(style===6||style===7||n==='茶点礼盒'){keepsake(k,n,style,tone,j);return}
    if(/咖啡|拿铁|乌龙茶/.test(n)){
      cup(k,0,0,0,1.471,tone,.119);return;
    }
    if(style===5){kettle(k,0,0,0,.809,j===0?jade:j===1?tea:red,-.07);return}
    meal(k,n,j);
  });
}

function counter(k,name,menu,style,tone,retail){
  for(let j=0;j<3;j++){
    const x=(j-1)*2.246-.827,n=menu[j];
    k.at(x,1.122,-5.42,0,.806,()=>k.at(-x,-1.122,5.42,0,1,()=>{
    k.shade(x,1.125,-5.422,1.081,.38);
    k.box(style%2?tea:oak,x,1.17,-5.422,2.024,.092,.744,.044);
    k.box(j%2?cream:pearl,x,1.219,-5.422,1.963,.015,.702,.008);
    k.box(tone,x,1.302,-5.061,.619,.158,.038,.011);
    k.sign(x,1.303,-5.038,.593,.139,n+'   ¥'+[6,12,18][j],'',tone,white);
    for(const s of [-1,0,1]){
      k.at(x+s*.606,1.227,-5.421-.029*cos(j+s),s*.068,s===0?1.11:.904,()=>{
        food(k,0,0,0,n,style,tone,j);
      });
    }
    if([1,2,6,7].includes(style)){
      for(const s of [-1,1]){
        const u=x+.967*s;
        k.line(gold,[[u,1.213,-5.681],[u,1.351,-5.681],[u,1.38,-5.626],[u,1.38,-5.229],[u,1.351,-5.151],[u,1.215,-5.151]],.018,7);
        k.box(tone,u,1.381,-5.427,.058,.044,.284,.018);
      }
      k.box(gold,x,1.232,-5.759,1.954,.069,.034,.012);
      k.box(lemon,x,1.184,-5.047,1.896,.017,.014,.005,0,.311);
    }
    }));
  }
  k.box(oak,0,.733,-4.939,8.884,.043,.071);
  k.box(gold,0,.805,-4.94,8.904,.018,.069);
  for(const s of [-1,1]){
    for(let j=0;j<18;j++)k.box(j%3?tea:oak,s*(2.124+j*.129),.514,-4.941,.071,.869,.05,.011);
    k.box(tone,3.168*s,.488,-4.914,.47,.306,.028,.012);
    k.sign(3.168*s,.488,-4.893,.443,.266,s<0?'取单':'收银','',tone,white);
  }
  if(retail){
    saleBag(k,2.998,1.126,-5.414,tone,1.317,.115,name);
    saleBag(k,3.386,1.126,-5.625,cream,.842,-.27,'厦门');
  }else{
    k.box(oil,3.057,1.155,-5.372,.576,.072,.599,.046);
    for(let i=0;i<4;i++){
      const x=2.877+i%2*.281,z=-5.492+.254*Math.floor(i/2);
      cup(k,x,1.191,z,1.144,i%2?tone:cream,i*.862);
    }
  }
  penCup(k,-4.212,1.122,-5.611,tone);
  for(let i=0;i<3;i++)book(k,-4.148,1.121+i*.028,-5.296,.113-i*.184,['菜单','库存','订单'][i],[tea,tone,oil][i],.775);
  for(let j=0;j<3;j++){
    const x=(j-1)*3.47,n=menu[j];
    if(style!==4&&style!==5&&!retail&&j===0){
      for(let i=0;i<4;i++){
        const xx=-3.55+i*1.01;
        for(const s of [-1,1])k.box(oil,xx+s*.409,1.376,-7.52,.114,.061,.156,.019);
        k.ring(gold,xx,1.446,-7.52,.394,.394,.012,0,17);
        k.sign(xx,1.297,-7.125,.398,.18,style===3?['汤底','高汤','沙茶','清汤'][i]:['汤底','主食','配菜','热汤'][i],'',tone,white);
      }
    }
    for(let i=0;i<6;i++){
      const u=x-1.28+i*.46;
      if(style!==4&&style!==5&&!retail&&x<=0)continue;
      k.ring(gold,u,1.571,-7.59,.16,.16,.012,0,10);
      k.ring(cream,u,1.193,-7.59,.157,.157,.009,0,10);
      k.sign(u,1.362,-7.426,.223,.18,n,'',tone,white);
    }
  }
}
const lemon='#efcc80';
function teaCabinets(k,tone,names){
  for(const sd of [-1,1]){
    for(let i=0;i<4;i++){
      const y=.66+i*.71;
      k.box(brass,sd*4.319,y-.022,-.38,.018,.03,7.98);
      for(let j=0;j<8;j++){
        const z=j-3.9,t=names[(j+i)%3];
        k.sign(sd*4.31,y+.216,z,.352,.227,t,'',i%2?cream:tone,i%2?tea:cream,-sd*PI/2);
        k.ring(tea,sd*4.54,y+.361,z,.219,.219,.009,0,13);
        k.disk(brass,sd*4.54,y+.557,z,.074,.047,10);
        for(const s of [-1,1]){
          const x=sd*4.467;
          k.pot([gold,tea,jade][(j+i)%3],x,y,z+s*.319,[[0,.081],[.127,.092],[.154,.073],[.185,.038,1,cream],[.197,.048,1,ink]],9);
        }
      }
    }
  }
}
const brass='#b48851';
function bookCase(k,x,z,tone,style,j,menu){
  k.shade(x,.015,z,1.388,1.087);
  for(const sd of [-1,1]){
    k.box(tea,x+sd*1.001,1.166,z,.059,1.622,.121,.009);
    k.box(brass,x+sd*1.001,1.844,z,.085,.071,.171,.009);
  }
  for(let i=0;i<3;i++){
    const y=.391+i*.59;
    k.box(brass,x,y-.026,z+.642,2.074,.036,.044,.008);
    for(let n=0;n<5;n++){
      const u=x+(n-2)*.37;
      const col=[plum,tea,sea,jade,blue,gold][(n+i+j)%6];
      const m=menu[(j+i+n)%3];
      k.box(gold,u-.083,y+.401,z-.27,.04,.007,.391);
      for(const s of [-1,1])k.box(tone,u,y+.21,z-.27+.198*s,.318,.035,.009);
      k.sign(u,y+.279,z-.055,.28,.119,m,'',col,shell);
      k.sign(u,y+.213,z-.472,.26,.157,m,'',col,shell,PI);
      k.sign(u,y-.044,z+.664,.302,.062,menu[j]+' ¥'+[6,12,18][j],'',tone,shell);
      if(style===2&&j!==2){
        k.at(u,y,z+.327,.12,.826,()=>meal(k,menu[j],j));
      }else k.at(u,y,z+.356,-.047+.023*n,.942,()=>keepsake(k,menu[j],style,tone,j));
    }
  }
  k.box(tone,x,2.168,z,1.103,.302,.044,.018);
  k.box(gold,x,1.966,z,.084,.424,.029);
  for(const s of [-1,1])k.sign(x,2.169,z+.026*s,1.046,.271,menu[j],'',tone,cream,s===1?0:PI);
}
function dine(k,x,z,style,j,tone,menu){
  const sweet=style===1||style===4||style===5||style===0,round=style===4||style===5;
  k.shade(x,.021,z,.906,.588);
  for(const sd of [-1,1]){
    const v=z+sd*.927;
    k.pillow(tone,x,.517,v,1.733,.543,.066,gold,PI/2,0,5,8);
    k.pillow(style%2?tea:plum,x,.72,z+sd*1.182,1.727,.412,.123,lemon,0,0,6,8);
    k.box(gold,x,.948,z+sd*1.23,1.824,.017,.082,.006);
    k.at(x,.811,z,sd===1?0:PI,1,()=>{
      k.box(sweet?pearl:mint,-.132,.005,.231,.811,.009,.421,.035);
      k.box(tone,-.132,.011,.373,.818,.007,.024,.003);
      const i=(j+(sd===1?0:1))%3;
      food(k,-.205,.012,.198,menu[i],style,tone,i,style===5?.789:1.003);
      for(const s of [-1,1])k.line(oak,[[.081+s*.011,.024,.381],[.162+s*.011,.022,.02]],.007);
      k.box(cream,.101,.019,.286,.084,.018,.022,.004);
      if(!round)cup(k,.51,.005,.197,1.184,tone,-.455);
      else if(style===4)k.at(.473,.007,.17,.158,.676,()=>bun(k,'可颂'));
    });
  }
  if(sweet)posy(k,x-.704,.812,z,.629,style===4?white:tone,style===5?-1:1);
  else for(let i=0;i<3;i++){
    const u=x-.764+.085*i;
    k.pot([red,tea,jade][i],u,.81,z+.07*i-.02,[[0,.045],[.089,.048],[.143,.03],[.174,.023,1,oil]],10);
    k.sign(u,.892,z+.07*i+.03,.061,.061,['辣','醋','酱'][i],'',cream,oil);
  }
  const u=x+.668;
  k.box(tone,u,.885,z-.187,.239,.146,.028,.009);
  k.box(brass,u,.816,z-.187,.228,.018,.119);
  for(const s of [-1,1])k.sign(u,.89,z-.187+s*.019,.211,.116,(x>0?'B':'A')+' 0'+(j+1),'',tone,white,s===1?0:PI);
}

export function shopHouse(q,spec,tone){
  if(!crafted||!spec)return;
  const [name,a,b,c,style]=spec,menu=[a,b,c],retail=[2,6,7].includes(style);
  carve(q.root,name+' · 柜面和堂食',k=>{
    counter(k,name,menu,style,tone,retail);
    if(style===4||style===5)teaCabinets(k,tone,menu);
    for(const sd of [-1,1]){
      for(let i=0;i<3;i++){
        const x=sd*3.02,z=-2.49+i*3.42;
        if(retail)bookCase(k,x,z,tone,style,i,menu);
        else dine(k,x,z,style,i,tone,menu);
      }
      if(style!==4&&style!==5)for(const i of [-2,0,2]){
        printWall(k,sd*5.804,1.922,i*2.36+1.12,1.706,1.498,-sd*PI/2,(style+i+4+(sd===1?1:0))%6,brass);
      }
      for(const z of [-5.7,-1.21,3.62,6.79]){
        for(let i=0;i<3;i++)k.ring(brass,sd*2.8,3.124+i*.127,z,.469-.032*i,.469-.032*i,.011,0,16);
      }
      k.box(brass,sd*2.613,3.967,-5.823,.029,.689,.027);
    }
    k.box(tone,0,3.717,-5.823,5.586,.484,.091,.032);
    k.sign(0,3.715,-5.77,5.216,.414,name+'   ·   '+(retail?'伴手礼':'堂食与外带'),'',tone,cream);
    carpet(k,0,.029,6.724,2.942,1.733,tone,cream);
  },{range:28});
}
