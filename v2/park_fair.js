// 方特餐饮与休息街。参考梦幻王国汉堡餐厅、东方神画水巷小吃，按游戏步行尺度重新排布。
// https://xiamen.fangte.com/dreamland/Catering  https://xiamen.fangte.com/oriental/RoutesService
import {dishTargets,pointToOrder} from './sample_aim.js?v=1012';
import {welcomingHosts} from './finish_hosts.js?v=1012';
import {fairDining} from './finish_fair.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';

export const fairOpen=typeof location==='undefined'||!new URLSearchParams(location.search).has('oldpark917');
const {PI:pi,sin,cos,hypot}=Math;
const ink='#26384a',cream='#fff1ce',gold='#ffb648',wood='#96513a',mint='#25877f',red='#ce4130';
const diners=[
  ['嘟比汉堡餐厅',red,['酥脆鸡腿堡',26,24],['薯条可乐餐',16,13],['招牌双层汉堡',35,30]],
  ['水巷茶楼','#973428',['沙茶面',22,23],['虾饺皇',16,16],['功夫茶',8,7]],
  ['椰林小馆','#107b9a',['海鲜饭',28,26],['金汤海鲜面',24,22],['鲜椰青',12,10]]
];
const snacks=[
  ['冰淇淋小车','#dc545b',['草莓双球',13,11],['牛乳甜筒',9,7]],
  ['闽南小食','#267973',['手作鱼丸',12,11],['鸡肉串',10,9]],
  ['果汁冰站','#207fae',['西瓜汁',12,10],['酸梅汤',8,7]]
];

// 一座餐厅、一辆主街餐车，以及沿环路分布的停靠点。先留出空间，再种树。
export function fairLots(plan,free){
  const {D,ring}=plan;
  const lots=[[-20,D-29,pi/2,8],[9,D-27,-pi/2,4]];
  for(let j=0;j<7;j++){
    const last=lots.at(-1),start=Math.floor((j+.52)*(ring.length-1)/7);
    for(let i=start;i<Math.min(start+20,ring.length-1);i++){
      const [x,z]=ring[i],[u,v]=ring[i+1],a=Math.atan2(z-v,u-x);
      for(const s of [1,-1]){
        const X=x+s*9*sin(a),Z=z+s*9*cos(a);
        if(!free(X,Z,2.8)||lots.some(([a,b])=>hypot(X-a,Z-b)<33))continue;
        lots.push([X,Z,a+(s>0?pi:0),4.4]);break;
      }
      if(lots.at(-1)!==last)break;
    }
  }
  return lots;
}
function order(q,menu,options={}){
  q.ctx.parks.keep();
  const [name,,...items]=menu;
  q.ctx.tablePlay.menu('方特 · '+name,items,{id:'ft_meal_'+name,keep:()=>q.s.active,...options})
}

// 将局部几何合到同一个陈设批次。入口对着人行道，旋转后仍复用园区的人物、消费和交互。
function kiosk(q,n,lot,index){
  const [X,Z,a]=lot,c=cos(a),s=sin(a),at=(x,z)=>[X+x*c+z*s,Z-x*s+z*c];
  const flavor=(n+index-1)%3,menu=index?snacks[flavor]:diners[n];
  const k=fitout(q.ctx.THREE,q.root,menu[0]);
  k.root.position.set(X,0,Z);k.root.rotation.y=a;
  const person=(x,z,id,yaw=0,sit=false)=>q.person(...at(x,z),id,a+yaw,sit);
  const block=(x,z,w,d)=>q.stop(...at(x,z),Math.abs(c)*w+Math.abs(s)*d,Math.abs(s)*w+Math.abs(c)*d);
  const spot=index?[0,2.04]:[0,-.31];
  if(index){
    cart(k,flavor,menu[1],n);
    // 斜放的餐车按局部矩形碰撞，避免旋转后的包围框把点单位置挡住。
    (q.s.cartWalls??=[]).push((x,z)=>{
      const u=x-X,v=z-Z;
      return Math.abs(u*c-v*s)<1.82&&Math.abs(u*s+v*c)<.99;
    });
    if(crafted){
      const [px,pz]=at(.34,.042);
      q.person(px,pz,index+1,a,false,.137);
      q.s.walkers.at(-1).s=1.073;
    }else person(.65,.04,index+1);
    person(-1.17,1.55,index+6,pi-.29);
    if(index>1){
      k.bench(3.28,.07,-.28,2.63);
      block(3.28,-.28,2.48,.58);person(3.49,-.21,index+10,.16,true);
      k.plant(5,.065,-.34,.88);
    }
  }else{
    restaurant(k,n,person,block);
    if(crafted)welcomingHosts(q,12+n,menu[1],false,k);
  }
  const [x,z]=at(...spot),yaw=pi+a;
  const action=(x,z,label,f,r)=>{f.fairAction=true;q.act(x,z,label,f,r);q.s.actions.at(-1).yaw=yaw};
  const station=()=>order(q,menu,{angle:yaw,aim:station.aim?.()});
  if(crafted){
    const spots=[];
    if(index){
      for(const side of [-1,1])for(let j=-1;j<=1;j++)
        spots.push([side*.626+j*.344,1.345,.637,side<0?0:1,.188],[side*.626+j*.293,1.035,.897,side<0?0:1,.179])
    }else{
      for(let j=0;j<3;j++){
        const dx=(j-1)*3.42*.96;
        spots.push([dx,1.236,-1.323,j,.29],[dx-.278,1.338,-1.742,j,.286],[dx+.278,1.338,-1.742,j,.286])
      }
    }
    pointToOrder(q.ctx,station,menu.slice(2),dishTargets(q.s.X+X,q.s.Y,q.s.Z+Z,a,spots))
  }
  action(x,z,menu[0]+' · 点单',station,index?2.42:2.16);
  if(index>1){
    const [x,z]=at(2.645,-.28);
    action(x,z,'餐车长椅 · 入座点单',()=>order(q,menu,{seat:{
      x:q.s.X+x,y:q.s.Y+.53,z:q.s.Z+z,a,top:.21,reach:.406
    }}),1.6);
  }
  if(!index){
    for(const side of [-1,1]){
      const [cx,cz]=at(side*3.33,-.33);
      action(cx,cz,menu[side<0?2:4][0]+' · 柜台点单',station,1.82);
      for(let j=0;j<2;j++){
        const u=side*(j?3.1:3.86),v=j?5.72:1.07,dir=j?-side:side;
        const [tx,tz]=at(u,v),[sx,sz]=at(u+dir*1.094,v);
        const seat={x:q.s.X+sx,y:q.s.Y+.605,z:q.s.Z+sz,a:a-dir*pi/2,top:.304,reach:.642,side:j?side:-side};
        const seated=()=>order(q,menu,{seat});
        action(tx,tz,menu[0]+' · 餐桌点菜',seated,1.995);
        action(sx,sz,'空座 · 坐下用餐',seated,1.573)
      }
    }
  }
  (q.s.foodStops??=[]).push({name:menu[0],entry:[x,z,yaw]});
  const cabinet=k.flush().children.find(o=>o.isMesh&&o.material?.color);
  fairDining(k.root,n,menu,index,flavor);
  q.tick((dt,t,night)=>{
    const p=q.ctx.__P;
    k.root.visible=hypot(p.x-X-q.s.X,p.z-Z-q.s.Z)<(index?106:175);
    if(k.root.visible)cabinet.material.color.setRGB(1-night*.24,1-night*.27,1-night*.28);
  });
}

function cup(k,x,y,z,c){
  k.turn(x,y,z,[[.066,0,ink],[.084,.178,c],[.089,.187,cream],[.086,.212,cream],[0,.214,cream]],9);
  k.beam(x,y+.207,z,x+.064,y+.36,z,.013,red,5);
}
function parasol(k,x,z,col){
  const {tube:t,panel}=k;
  t(x,.07,z,.044,2.89,wood,6);t(x,2.8,z,.074,.15,gold,7);
  const pt=(j,r,h)=>[x+sin(j*pi/6)*r,h,z+cos(j*pi/6)*r];
  for(let j=0;j<12;j++){
    const c=j%2?cream:col;
    panel([pt(j,.04,2.89),pt(j,1.57,2.21),pt(j+1,1.57,2.21),pt(j+1,.04,2.89)],c);
    panel([pt(j,1.57,2.21),pt(j,1.57,2.07),pt(j+1,1.57,2.07),pt(j+1,1.57,2.21)],c,.92);
  }
}
function cart(k,i,col,n){
  const {box:b,tube:t,beam,sign,oval:o}=k;
  t(0,.078,0,2.58,.011,'#cf9b77',12,.54);
  b(0,.37,.54,3.2,.74,.24,col);
  b(0,.37,-.54,3.2,.74,.24,col);
  for(const side of [-1,1])b(side*1.496,.37,0,.184,.74,.92,col);
  for(const s of [-1,1]){
    b(0,.41,s*.669,3.18,.086,.03,gold);
    for(const side of [-1,1]){
      const x=side*1.19;
      t(side*1.38,1.09,.53*s,.045,1.39,wood,6);
      beam(x,.405,s*.58,x,.405,s*.78,.32,ink,13);
      beam(x,.405,s*.72,x,.405,s*.79,.219,cream,12);
      beam(x,.405,s*.76,x,.405,s*.8,.097,red,9);
      for(let l=0;l<5;l++){
        const a=l*pi/5;
        beam(x+sin(a)*.215,.405+cos(a)*.215,s*.799,x-sin(a)*.215,.405-cos(a)*.215,s*.799,.021,gold,4);
      }
    }
  }
  b(0,1.065,.61,3.52,.103,.51,cream);
  b(0,1.065,-.58,3.52,.103,.39,cream);
  for(let j=-5;j<=5;j++){
    const x=j*.337,C=n===1?'#285a5d':j%2?cream:col;
    b(x,2.42,0,.338,.25,1.89,C);b(x,2.27,.875,.337,.2,.1,C);
    if(n===1)b(x,2.67,0,.336,.235,1.12,C);
    if(j%2)t(x,2.15,.82,.065,.14,'#ffe388',6);
    if(crafted)continue;
    if(i===0){
      k.turn(x*.61,1.17,.56,[[.049,0,wood],[.079,.19,gold]],7);
      o(x*.61,1.365,.56,.089,.094,.089,[cream,'#ef927a','#96bd62'][(j+5)%3],6);
    }else if(i===1){
      b(x*.58,1.17,.545,.029,.02,.54,wood);
      for(let l=0;l<3;l++)o(x*.58,1.205,.465+l*.091,.066,.068,.066,j%2?'#f1c09a':'#dc662c',6);
    }else if(j%2)cup(k,x*.65,1.17,.57,j%3?red:mint);
  }
  sign(0,.553,.677,1.71,.41,snacks[i][0],col,cream);
  const text=snacks[i].slice(2).map(([item,p])=>item+' ¥'+p).join('  ·  ');
  sign(0,2.455,.96,3.48,.26,text,ink,cream);
  if(i===0){
    k.turn(0,2.67,0,[[.105,0,wood],[.32,.62,gold]],10);
    o(0,3.36,0,.365,.38,.36,cream,9);o(0,3.71,0,.263,.242,.252,'#f8838a',8);
  }else{
    for(const s of [-1,1])o(s*1.49,2.1,.84,.16,.21,.13,n===1?red:gold,7);
  }
}

function restaurant(k,n,person,block){
  const {box:b,tube:t,beam,sign,oval:o}=k;
  const [name,col,...menu]=diners[n],roof=n===1?'#225253':n===2?'#29989b':red;
  b(0,.06,1.13,11.96,.043,11.85,'#bd7750');
  for(let i=0;i<21;i++)b(0,.103,-4.44+i*.558,11.89,.017,.535,i%2?'#dd9c63':'#e4aa72');
  b(0,.12,-4.22,11.78,4.84,.21,cream);block(0,-4.22,11.78,.21);
  for(const s of [-1,1]){
    const x=s*5.67;
    b(x,.12,-.1,.28,1.03,8.16,col);block(x,-.1,.28,8.16);
    for(let i=0;i<5;i++){
      const z=-4+i*1.98;
      t(x,.12,z,.148,4.46,n===1?col:cream,7);
      t(x,.16,z,.202,.47,wood,8);
      if(n===1)for(let l=1;l<5;l++)b(x,1.23,z+l*.38,.08,2.87,.069,wood);
    }
    b(x,3.66,-.1,.36,.69,8.77,wood);
    b(x,1.15,-.1,.34,.14,8.25,wood);
    k.plant(x,.106,4.81,1.26);
    // 沿入口留可走的中庭，坐席在两侧的窗下。
    for(let j=0;j<2;j++){
      const u=s*(j?3.1:3.86),v=j?5.72:1.07;
      if(j)parasol(k,u,v,n===1?red:col);
      t(u,.12,v,.087,.68,ink,6);t(u,.78,v,.81,.082,wood,14);
      t(u,.862,v,.77,.023,cream,14);
      for(const side of [-1,1]){
        const X=u+side*1.094;
        t(X,.12,v,.051,.44,ink,6);t(X,.524,v,.33,.081,col,10);
        for(const z of [-.21,.21])t(X+side*.248,.52,v+z,.031,.51,wood,6);
        b(X+side*.25,.84,v,.08,.24,.53,wood);
      }
      block(u,v,2.83,1.58);
      person(u+(j?s:-s)*1.094,v,4+j+(s+1)*2,(j?-s:s)*pi/2,true);
      if(!crafted){cup(k,u+.26,.885,v+.29,col);
      b(u-.28,.887,v,.46,.022,.41,'#cb7941');
      if(n===0)k.burger(u-.28,.912,v);else if(n===1)k.dim(u-.28,.912,v);else k.noodles(u-.28,.912,v,true);}
    }
    for(let j=0;j<3;j++){
      const u=s*(.84+j*1.7);
      beam(u,3.52,1.55,u,4.27,1.55,.022,ink,5);
      k.turn(u,3.17,1.55,[[.11,0,cream],[.29,.062,gold],[.14,.37,col],[0,.43,gold]],9);
    }
  }
  // 实体档口、灯箱价目表、收银机。顾客从前面走进来，取餐后从两边入座。
  b(0,.12,-1.73,9.88,.95,.82,col);block(0,-1.73,9.88,.82);
  b(0,1.07,-1.73,10.14,.085,.906,cream);
  b(0,.27,-1.296,9.87,.12,.06,gold);
  for(let j=-9;j<=9;j++)b(j*.51,.38,-1.291,.052,.66,.055,wood);
  b(0,.12,-3.78,10.51,1.13,.65,wood);b(0,1.25,-3.78,10.58,.069,.86,cream);
  for(let i=0;i<3;i++){
    const x=(i-1)*3.42;
    b(x,2.27,-4.04,3.35,1.13,.29,wood);
    sign(x,2.36,-3.879,3.15,.964,menu[i][0],ink,cream,0,'¥ '+menu[i][1]);
    const u=x*.96;
    if(!crafted){b(u,1.157,-1.78,.98,.055,.55,wood);
    for(const v of [-.22,.22]){
      if(n===0)k.burger(u+v,1.215,-1.76);
      if(n===1)k.dim(u+v,1.215,-1.76);
      if(n===2)k.noodles(u+v,1.215,-1.76,i!==1);
    }
    cup(k,u+.66,1.156,-1.72,col);}
    if(!crafted)person(x+.27,-2.87,i+n);
    for(let j=0;j<5;j++)t(x+j*.21-1.31,1.314,-3.58,.071,.45,j%2?gold:mint,8);
  }
  b(-1.4,1.155,-1.65,.45,.188,.21,ink);
  b(-1.4,1.34,-1.63,.63,.44,.089,ink);
  b(-1.4,1.372,-1.573,.564,.37,.021,'#92e6ca');
  person(-1.81,-.52,7,pi+.28);person(1.16,.12,6,pi);
  b(0,4.16,0,12.23,.316,9.17,wood);b(0,4.46,0,12.54,.119,9.44,gold);
  for(let i=0;i<9;i++){
    const r=9.64-i*1.02;
    b(0,4.573+i*.253,0,12.79-i*.175,.26,r,roof);
    b(0,4.63+i*.253,r*.5,12.82-i*.175,.07,.14,n===1?'#518584':'#ffc373');
  }
  for(let j=-10;j<=10;j++){
    const x=j*.59;
    b(x,3.98,4.39,.594,.18,1.34,n===1?roof:j%2?cream:col);
    o(x,3.97,5.036,.294,.226,.083,n===1?roof:j%2?cream:col,6);
    if(j%2===0)t(x,3.72,4.54,.085,.258,'#fff0a4',6);
  }
  b(0,4.3,4.65,8.81,1.4,.33,gold);
  sign(0,4.398,4.84,8.63,1.21,name,col,cream);
  for(const s of [-1,1]){
    const x=s*4.76;
    t(x,3,4.45,.031,.93,ink,7);o(x,3.17,4.45,.33,.4,.32,n===1?red:gold,9);
    if(n===1)t(x,2.57,4.45,.047,.3,gold,6);
  }
  if(n===0){
    // 立体汉堡招牌。
    k.turn(0,5.38,2.93,[[.89,0,wood],[1.18,.28,'#ef9641'],[1.23,.37,mint],[1.16,.45,red],[1.23,.54,wood],[1.23,.78,wood],[1.22,.81,gold],[1.29,.93,'#efa344'],[1.02,1.36,'#ffc968'],[0,1.53,gold]],18);
    for(let i=0;i<19;i++)o(sin(i*3.2)*.92,6.92-.16*(i%2),2.93+cos(i*4)*.86,.069,.061,.114,cream,5);
  }
}

export function streetFood(q,n,plan){
  if(!fairOpen)return;
  plan.lots.forEach((lot,index)=>kiosk(q,n,lot,index));
  const {D}=plan;
  // 鹅卵石勾边的广场铺花和主题迎宾花篮，让餐饮街和入园闸机自然衔接。
  const hue=['#cc4e36','#177470','#287ca4'][n];
  for(const s of [-1,1]){
    const x=s*6.03;
    q.box(x,.095,D-25.15,.4,.014,21,'#c88a65');
    q.box(x-s*.31,.095,D-25.15,.106,.014,21,cream);
    for(let j=0;j<18;j++){
      q.box(x,.109,D-15.24-j*1.15,.24,.01,.24,j%2?hue:cream,pi/4);
    }
    for(const depth of [18,32]){
      const z=D-depth;
      q.turn(s*9,.1,z,[[.85,0,cream],[.9,.16,wood],[1.01,.65,hue],[1.07,.73,gold],[1.07,.84,cream],[0,.86,wood]],12);
      for(let j=0;j<12;j++){
        const a=pi*j/6,u=s*9+.68*sin(a),v=z+.68*cos(a);
        q.oval(u,.997,v,.38,.26,.38,j%2?'#2f905c':'#70a04d',6);
        q.oval(u,1.218,v,.165,.191,.157,['#ed5671',cream,gold][j%3],5);
      }
      q.stop(s*9,z,1.94,1.95);
      q.tube(s*9,3.4,z,.15,.8,hue,8);q.tube(s*9,4.17,z,.2,.17,gold,8);
      q.oval(s*9,4.69,z,.31,.45,.31,cream,8);q.tube(s*9,5.16,z,.226,.11,hue,6);
    }
  }
  for(let j=-2;j<=2;j++)for(let i=0;i<9;i++){
    const x=j*2.16,z=D-16.85-i*2.07;
    q.box(x,.089,z,2.117,.006,2.03,['#f8d8b5','#efceaa','#fce3c4'][(i+j+4)%3]);
    q.box(x+1.08,.096,z+1.035,.24,.009,.24,'#cc9a73',pi/4);
  }
  // 水巷挂灯，海边用帆旗。主入口的净空贯穿至园心。
  for(const row of [18,32]){
    const z=D-row,lift=row===18?1.91:0;
    for(const x of [-9,9]){q.tube(x,.07,z,.073,6.3+lift,ink,6);q.stop(x,z,.12,.12);}
    for(let i=0;i<18;i++){
      const x=-9+i,h=4.78+lift+.017*x*x,H=4.78+lift+.017*(x+1)**2;
      q.beam(x,h,z,x+1,H,z,.018,ink,4);
      if(n===1&&i%2===0){
        q.oval(x,h-.28,z,.247,.34,.235,red,7);
        q.tube(x,h-.74,z,.04,.217,gold,6);
      }else{
        const c=[red,gold,mint,cream][(i+row+n)%4];
        q.panel([[x+.11,h,z],[x+.89,H,z],[x+.52,h-.61,z],[x+.48,h-.61,z]],c);
        q.oval(x,h,z,.058,.091,.058,'#fff7cb',5);
      }
    }
  }
}

export function shadeLine(q,d){
  if(!fairOpen)return;
  // 沿检票口左侧布置队列，保留中央 6 米双向通道。
  const {box:b,tube:t,person}=q;
  const hue=d.park===1?'#326267':d.c;
  for(const x of [-12.12,-5.18])for(const z of [17.86,22.98]){
    t(x,.105,z,.077,3.09,ink,6);q.stop(x,z,.16,.16);
  }
  for(let j=0;j<=12;j++){
    const x=-12.02+j*.568,c=d.park===1?hue:j%2?hue:cream;
    b(x,3.11,20.37,.572,.14,5.97,c);b(x,2.9,23.3,.578,.26,.085,c);
  }
  for(let i=0;i<3;i++){
    const u=-6.5-1.77*i;
    person(u,18.93,3+i+d.i%4,-1.27);
    if(i<2)person(u,20.27,8+i+d.i%6,1.58);
    const v=19.55+1.37*i,x=-8.68+(i%2?-.69:.69);
    for(const a of [-1,1])t(x+2.43*a,.12,v,.049,.96,ink,5);
    b(x,.965,v,4.89,.086,.084,hue);q.stop(x,v,4.9,.064);
  }
}
