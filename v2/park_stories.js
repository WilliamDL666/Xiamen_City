import {grips,catacomb} from './park_passenger.js?v=1012';
import {refreshed,poolSheet} from './park_tide.js?v=1012';
// 室内游览车、船、穹幕和表演各有自己的行程。布景、戏台与动画均用游戏几何原创。
// 游玩时仅构建当前的一套布景，结束即释放，不提前为每个园区加载室内模型。
import {fitout} from './arcade_kit.js?v=1012';
import {ease} from './park_motion.js?v=1012';
const {sin,cos,PI:pi}=Math,tau=pi*2;
const oak='#81543d',gold='#febe56',honey='#ffdf8a',coral='#e75635',ink='#15203b',ivory='#fff4cb',red='#a32e31',sea='#55dce6',jade='#3e9c8e';
const themes={
  '秦陵历险':['qin',59,'陵门|兵马俑廊|地下栈桥|青铜地宫'],
  '魔法城堡':['magic',45,'星穹图书室|漂浮阶梯|水晶回廊|星门'],
  '穿越火焰山':['fire',40,'山脚|熔岩河谷|炽焰石林|雨落山巅'],
  '女娲补天':['stone',49,'洪荒|天裂|五色石|补天'],
  '哪吒闹海':['ocean',42,'潜入东海|珊瑚谷|海底城|水晶宫'],
  '飞越极限':['flight',43,'升空|海湾|雪峰|越过山脊'],
  '宇宙博览会':['space',38,'入场|星港|行星环|返回展馆'],
  '宇宙小勇士':['pilot',39,'点亮信标|星际航道|星尘|星港'],
  '星空之旅':['galaxy',36,'离地|繁星|环游星系|归航'],
  '神州塔':['tower',35,'塔底|飞升|云中|落地'],
  '牛郎织女':['sky',44,'升座|银河|鹊桥|相会'],
  '决战金山寺':['temple',54,'水巷登舟|沿江|金山寺|水幕'],
  '缤纷华夏':['canal',48,'码头|吊脚楼|村寨|歌会'],
  '梨园游记':['opera',49,'戏楼|锣鼓|水袖|环形戏台'],
  '丛林的故事':['forest',33,'林间|苏醒|百鸟|花开'],
  '聊斋':['ghost',41,'月下书斋|灯影|花树|幻境'],
  '生命之光':['life',40,'星云|地球|海洋|生命'],
  '梁山伯与祝英台':['love',45,'书院|相送|楼台|化蝶'],
  '九州神韵':['china',42,'河山|长城|古城|华灯'],
  '方特小镇':['town',42,'小镇入口|市集|铺面|灯市'],
  '节庆广场':['festival',30,'广场|灯舞|花灯|烟花'],
  '花车巡游':['parade',36,'街边|花车|花海|挥别'],
  '童梦天地':['play',32,'入口|绳网|攀爬架|滑梯'],
  '熊熊乐园':['grove',33,'森林|蘑菇屋|树洞|木桥']
};
export const storyOf=d=>themes[d.name];

export function performance(ctx,d){
  const T=ctx.THREE,[type,,words]=storyOf(d),chapters=words.split('|');
  const room=new T.Group(),seat=new T.Group();
  room.name=d.name+' · 室内演出';room.position.set(d.site.X+d.x,d.site.Y+169,d.site.Z+d.z);
  ctx.scene.add(room);room.add(seat);
  const scene=fitout(T,room,d.name+' · 主景'),actors=[];
  const {box:b,tube:t,oval:o,beam,turn}=scene;
  const any=(...args)=>args.includes(type);
  const qin=any('qin'),space=any('space','pilot','galaxy','sky'),under=any('ocean'),hot=any('fire');
  const opera=any('opera'),boat=any('canal','temple'),fly=any('flight'),tower=any('tower');
  const walking=any('town','play','grove'),theater=any('ghost','forest','love','life','china','parade','festival');
  const moving=!(tower||theater||any('sky'));
  const palette=qin?['#0f121d','#37252c','#332731',gold]:under?['#122544','#0b8497','#193959',sea]:
    hot?['#221b30','#8c3145','#4a2336','#ffd949']:fly?['#258dd4','#bce8fa','#327caf',ivory]:
    space?['#130e34','#2f236b','#0e1834','#80e2fa']:walking?['#609ee8','#d4f3ee','#e6c292',coral]:
    boat?['#182453','#74526d','#216c8e',gold]:['#111531','#343467','#1d1f3b',gold];
  const [top,horizon,ground,accent]=palette;
  const make=(title,draw,advance)=>{
    const a=fitout(T,room,title);draw(a);const g=a.flush();actors.push(u=>advance(g,u));return g;
  };
  const swatches=[coral,sea,honey,'#e489e3','#9ade87'];
  function lamp(x,y,z,r=.34){
    o(x,y,z,r,r*1.25,r,'#ec5c28',9);
    t(x,y-r,z,r*.64,.1,'#ffb732',8);t(x,y+r*.82,z,r*.64,.1,gold,8);t(x,y-r*1.75,z,.034,r*.9,gold,5);
  }
  function palace(x,y,z,w,h,a=0){
    b(x,y,z,w,h,w*.52,ivory,a);
    for(let j=-2;j<=2;j++){
      const v=.175*w*j;
      b(x+v,y+.27,z+w*.265,w*.098,h*.73,.14,j%2?red:'#e5a647');
      b(x+v,y+.77,z+w*.28,w*.071,h*.38,.15,honey);
    }
    for(let j=-5;j<=5;j++){
      const h0=h+y+.71*(Math.abs(j)/5)**3;
      b(x+w*.106*j,h0,z,w*.111,.3,w*.68,ink);
      b(x+w*.106*j,h0+.27,z,w*.111,.11,w*.68,jade);
      b(x+w*.106*j,h0-.12,z+w*.318,w*.111,.15,.24,gold);
    }
    for(const s of [-1,1]){t(x+s*.41*w,y,z+w*.333,.144,h,red);lamp(x+s*.32*w,y+h-.45,z+w*.362);}
  }
  function tree(x,y,z,h,col){
    t(x,y,z,.042*h,.77*h,'#582f3d',7);
    for(let j=0;j<7;j++){
      const a=j*2.41; o(x+.21*h*cos(a),y+h*(.65+.05*j),z+.19*h*sin(a),.25*h,.22*h,.25*h,j%2?col:'#287761',7);
    }
  }
  function starfield(z,depth){
    for(let i=0;i<680;i++){
      const a=i*2.397,r=.019+(i%7)*.014;
      const x=26*cos(a),h=4+Math.abs(24*sin(i*9.13)),v=z-depth*((i*37)%131)/131;
      o(x,h,v,r,r,r,i%9?ivory:accent,4);
    }
  }
  function arch(x,z,w,h,color,trim){
    for(const s of [-1,1]){
      const X=x+s*w;
      b(X,0,z,.86,h,1,color);b(X,0,z,1.37,.49,1.33,trim);
      for(const j of [1,h-1.07,h-.56])b(X,j,z,1.07,.19,1.22,trim);
      b(X-s*.44,h-.62,z,.97,.44,1.2,color);
    }
    b(x,h,z,2*w+2,.81,1.52,color);b(x,h+.63,z,2*w+2.22,.19,1.58,trim);
    b(x,h+.12,z+.786,w*.72,.42,.095,trim);
  }
  function statue(k,x,y,z,s,color,stone=false){
    k.tube(x,y,z,.31*s,.16*s,stone?'#665446':ink,7);
    k.turn(x,y,z,[[.29*s,.12*s,color],[.19*s,.73*s,color],[.32*s,1.21*s,color],[.15*s,1.27*s,honey]],7);
    k.oval(x,y+1.49*s,z,.19*s,.27*s,.21*s,stone?'#bc8857':'#ffcd9d',8);
    k.oval(x,y+1.63*s,z-.02*s,.21*s,.175*s,.22*s,ink,8);
    k.tube(x+.07*s,y+1.69*s,z,.088*s,.17*s,stone?'#62534c':ink,6);
    for(const side of [-1,1]){
      k.box(x+side*.077*s,y+1.49*s,z+.19*s,.045*s,.03*s,.014*s,ink);
      k.beam(x+side*.25*s,y+1.15*s,z,x+side*.145*s,y+.87*s,z+.3*s,.099*s,color,6);
    }
    if(stone)for(let a=-1;a<=1;a++)for(let j=0;j<4;j++)k.box(x+a*.133*s,y+(.78+j*.115)*s,z+.21*s,.121*s,.1*s,.05*s,'#8b644c');
  }
  const length=moving?108:0;
  const height=tower?52:35;
  // 颜色分层的远景和顶棚。封住四面，转头不会看到园区后台。
  b(0,-5.4,-51,78,.36,190,ground);b(0,height,-51,78,.4,190,top);
  const a=new T.Color(horizon),bkg=new T.Color(top);
  for(let j=0;j<26;j++){
    const shade='#'+a.clone().lerp(bkg,j/25).getHexString(),h=(height+6)/26;
    for(const s of [-1,1]){
      b(s*38,j*h-5.7,-51,.13,h+.14,190,shade);
      b(0,j*h-5.7,-51+s*94,78,h+.14,.13,shade);
    }
  }
  if(!fly&&!walking&&!tower)starfield(8,length+29);
  if(refreshed&&boat){
    const river=poolSheet(T,room,0,.096,-54,5.94,68,'canal');
    actors.push(t=>river(48*t));
  }
  const driveX=u=>qin?1.79*sin(tau*1.77*u)**3:fly?6.3*sin(u*7):boat?2.32*sin(u*8.5):any('magic','stone','ocean','fire')?2.63*sin(u*10):0;
  const pAt=z=>driveX(-z/108);
  const boatRide=boat||any('ocean'),vehicle=fitout(T,seat,'乘员视野');
  if(boat||space&&type!=='sky'||qin||any('magic','stone','fire','opera','ocean')){
    const col=boat?'#984721':qin?'#694739':space?'#214b78':'#78353c';
    vehicle.box(0,-1.16,0,2.16,.23,3,col);
    vehicle.box(0,-.94,1.28,2.28,.43,.23,col);
    vehicle.box(0,-.54,1.28,2.31,.08,.23,boat?gold:ink);
    for(const s of [-1,1]){
      vehicle.box(s*1.04,-1,0,.18,.77,2.74,col);
      vehicle.beam(s*.46,-.67,-.26,s*.46,-.48,.6,.046,ink,8);
      vehicle.box(s*.76,-.77,1.154,.27,.12,.032,gold);
    }
    vehicle.beam(-.46,-.48,.6,.46,-.48,.6,.052,ink,10);
    grips(vehicle,d,true);
  }else if(!walking&&!any('festival','parade')){
    for(const s of [-1,1]){
      vehicle.box(s*.49,-.76,.08,.155,.27,.99,red);
      vehicle.box(s*.49,-.49,.08,.171,.065,.99,ink);
    }
    if(fly||tower)vehicle.beam(-.45,-.44,.58,.45,-.44,.58,.068,ink,10);
  }
  vehicle.flush();
  if(qin){
    catacomb(scene,make);
    // 秦砖、铜饰、壁炉、阵列陶俑，桥下保留纵深。
    for(let i=0;i<40;i++){
      const z=5-3.1*i,u=pAt(z);
      for(const s of [-1,1]){
        for(let j=0;j<6;j++){
          const x=s*7.55;
          b(x,j*1.51,z+j%2*1.54,1.6,1.48,3.07,['#493030','#533932','#3e3334','#624034'][(j+i)%4]);
          if(j===3)b(x-.82*s,4.78,z,.14,.26,3.1,'#bb7946');
        }
        if(i%3===0){
          const a=s*5.96;
          t(a,.1,z,.54,8.1,'#864f2d',8);
          for(const y of [0,.55,5.36,6,7.35])t(a,y,z,.72,.23,'#dfa453',8);
          b(a-s*.7,2.14,z,.97,.16,.61,'#97562c');
          turn(a-s*1.04,2.25,z,[[.14,0,ink],[.46,.44,'#c1904d'],[.27,.47,'#ff841e'],[.18,.95,honey],[0,1.41,coral]],8);
          for(let h=0;h<4;h++)b(a-s*.54,3.67+.33*h,z,.04,.21,.41,'#326963');
        }
        if(i>5&&i<18)for(const j of [3.36,4.66]){
          statue(scene,s*j,0,z,1.35,'#966441',true);statue(scene,s*j,0,z+1.44,1.34,'#81563d',true);
        }
        if(i>=19&&i<28){
          const X=u+s*1.83;
          t(X,-4.97,z,.097,6.42,'#81573c');
          beam(X,1.22,z,pAt(z-3.1)+s*1.83,1.22,z-3.1,.079,'#dcad6a');
          b(4.69*s,-4.81,z,5.08,.27,3.05,i%2?'#135668':'#194359');
        }
      }
      b(u,-.29,z,i>=19&&i<28?4.55:14.44,.29,3.09,i>=19&&i<28?'#874525':'#533d38');
      b(0,8.05,z,15,1.1,3.2,i%3?'#3b262b':'#955f38');
      for(let j=0;j<4;j++){
        const v=z-j*.775+1.18;
        b(pAt(v),.012,v,2.5,.09,.18,'#382526');
        for(const s of [-1,1])beam(pAt(v)+s*.84,.15,v,pAt(v-.775)+s*.84,.15,v-.775,.064,'#bd8851',5);
      }
    }
    for(const z of [-9,-51,-80,-110]){
      const x=pAt(z);
      arch(x,z,3.16,6.71,'#603c31','#d29544');
      for(const s of [-1,1])b(x+5.7*s,0,z,4.67,8,1.09,'#66423a');
      if(z===-9||z===-80)for(const s of [-1,1]){
        make('开启的青铜门',v=>{
          v.box(0,0,0,3.11,6.56,.44,'#264743');
          for(let i=0;i<6;i++)v.box(0,.45+i*1.07,.24,3.05,.12,.16,'#c38846');
          for(let j=-1;j<=1;j++)for(let i=0;i<5;i++)v.oval(j*1.04,1+i*1.07,.31,.086,.086,.083,gold,6);
          for(let j=0;j<20;j++)v.oval(s*1.55+.88*cos(j*pi/10),3.25+.88*sin(j*pi/10),.42,.146,.147,.088,gold,6);
        },(g,u)=>g.position.set(x+s*(1.55+3.48*ease((u*108+z+7.6)/5.73)),.029,z));
      }
    }
    b(0,-1,-117,16,11,2,'#532732');
    turn(0,0,-113,[[4.67,0,'#674333'],[3,.68,gold],[2.13,1,'#35847c'],[1.67,2,'#b57e47']],8);
    make('地宫玉玺',a=>{
      a.box(0,0,0,1.62,.87,1.62,'#3fbfa1');a.box(0,.76,0,1.7,.19,1.7,gold);a.oval(0,1.23,0,.58,.58,.47,jade);
      for(let j=0;j<40;j++)a.oval(2.47*sin(j*tau/40),.72+2.47*cos(j*tau/40),-.53,.12,.12,.12,honey,6);
    },(g,u)=>{g.position.set(0,1.4+1.48*ease((u-.89)/.095),-113);g.rotation.y=sin(u*18)*.46;});
  }
  if(boat||walking||opera){
    b(0,-.4,-54,55,.42,137,ground);
    for(let j=0;j<11;j++){
      const z=-j*11;
      for(const s of [-1,1]){
        const x=s*(9.7+sin(j+s));
        if(any('grove','play')){
          tree(x,0,z,6+j%5,j%3?'#5dc16f':'#ff8683');
          if(type==='grove'){
            t(x*.69,0,z,1.2,2.1,ivory);o(x*.69,2.42,z,2.1,1.12,2.1,coral);
            for(let r=0;r<6;r++)o(x*.69+1.77*cos(r),2.72,z+1.77*sin(r),.26,.17,.27,ivory);
          }else{
            for(let r=0;r<8;r++){
              b(x-3,.61*r,z,.14,.13,8,swatches[(j+r)%5]);t(x-3,0,z-4+r,.091,4.28,accent);
            }
            for(let r=0;r<34;r++)o(x*.75+2*cos(r),.22,z+3*sin(r*3.7),.25,.25,.25,swatches[r%5]);
          }
          continue;
        }
        if(j%3===1)tree(x*.78,.2,z,5.4,'#ff7b90');
        if(boat){
          b(x,0,z,7,.38,10.9,oak);
          for(let a=0;a<11;a++)b(x,.39,z-5+a,7,.096,.92,j%2?'#bc7e57':'#b38860');
          for(let a=0;a<7;a++)t(x-s*3.46,0,z-4.5+a*1.47,.103,1.3,oak);
          beam(x-s*3.46,1.25,z-5,x-s*3.46,1.25,z+5,.071,honey);
          for(let a=0;a<20;a++)b(x*.51,.046,z+sin(a*9.163)*5,1+cos(a)*.77,.024,.091,a%2?'#ffc25a':'#4fc7d4');
        }
        palace(x,boat?.48:0,z,6.71,4+(j+s)%3);
        if(type==='canal'&&j%2===1)for(let l=0;l<3;l++)statue(scene,x-2+l*1.2,.5,z+3,.86,swatches[(l+j)%5]);
        if(opera||type==='town'){
          b(x,.18,z+3,6.27,.6,1.8,red);b(x,.78,z+3,6.29,.08,1.82,gold);
          if(opera){
            make('水袖',a=>{statue(a,0,0,0,1.48,j%2?coral:sea);for(const sign of [-1,1])for(let i=0;i<12;i++)a.oval(sign*(.36+.12*i),1.53+.38*sin(i*.5),.1*i,.23,.25,.24,ivory);},
              (g,u)=>{g.position.set(x+sin(u*42+j)*.86,.85,z+3.5);g.rotation.y=sin(u*47+j)*1.3;});
          }else{
            scene.sign(x,3.05,z+2.16,4.75,.84,['花灯坊','果子铺','陶艺馆','香茗居'][(j+s+4)%4],red,ivory);
            for(let i=0;i<9;i++)o(x-2+i*.49,1.07,z+3.12,.26,.24,.26,swatches[(i+j)%5]);
          }
        }
      }
      if(j%2&&!walking){
        for(let a=-4;a<=4;a++){
          const h=5.6+a*a*.083;
          beam(a*1.3,h,z,(a+1)*1.3,5.6+(a+1)**2*.083,z,.027,ink);
          lamp(a*1.3,h-.38,z,.29);
        }
      }
    }
    if(type==='temple'){
      for(let i=0;i<5;i++)palace(0,i*3.72,-116,14-i*2.2,3.16);
      make('水幕',a=>{
        for(let j=-35;j<=35;j++){const h=6+2*sin(j*.4);a.tube(j*.41,0,0,.19,h,j%3?'#7cdbee':ivory,6);a.oval(j*.41,h,0,.36,.45,.32,ivory);}
      },(g,u)=>{g.position.set(0,-.3,-110);g.scale.y=.01+ease((u-.77)/.13)*(1.1+.34*sin(66*u))*(1-ease((u-.929)/.06));});
    }else if(opera){
      for(let j=-3;j<=3;j++){
        const x=9.15*sin(j*.48),z=-108-9.15*cos(j*.48);
        b(x,0,z,4.73,5.84,.31,'#a52748',-j*.48);
        statue(scene,x*.84,0,-108+(z+108)*.84,2.24,swatches[(j+6)%5]);lamp(x,6,z,.56);
      }
    }else if(!any('play','grove'))palace(0,0,-117,12,6.33);
  }
  if(tower){
    // 室内升降平台，塔内各层窗格向下掠过。
    for(let j=0;j<9;j++){
      const h=j*5;
      for(let a=0;a<16;a++){
        const angle=tau*a/16,x=6*sin(angle),z=6*cos(angle);
        b(x,h,z,2.46,5,.46,'#542c3e',angle);
        b(x*.949,h+.45,z*.949,1.92,3.77,.26,j%2?'#824448':'#345685',angle);
        for(const s of [-1,1])b(x*.907+.56*s*cos(angle),h+1.4,z*.907-.56*s*sin(angle),.65,1.74,.13,j%3?gold:sea,angle);
        b(x*.907,h,z*.907,2.27,.28,.57,honey,angle);
        if(!(a%3))lamp(.8*x,h+3.72,.8*z,.46);
      }
    }
    for(let a=-1;a<=1;a++)t(a,0,1.75,.132,45,gold);
    t(0,0,0,4.8,.25,ink,16);t(0,0,0,2.6,.29,red,20);
  }
  if(fly||space){
    if(fly){
      b(0,-4,-54,90,.5,170,'#268ac3');
      for(let i=0;i<75;i++){
        const z=10-i*1.92,x=sin(i*2.331)*(5+cos(i*1.57)*2)+(i%2?18:-18);
        const h=i<27?3.2:10+sin(i)*4.5;
        turn(x,-3.5,z,[[7,0,'#1b773e'],[4.4,.5*h,'#84b75c'],[3,h,'#728fa2'],[1.6,h+3,ivory],[0,h+4,ivory]],7);
        if(i<27)for(let a=-2;a<=2;a++)b(x+a*1.3,.4,z,1.23,1.2+2*cos(a+i)**2,1.35,a%2?'#c58344':'#ffedb2');
        else o(x,20+i%3,z,6,1.5,3.7,ivory,8);
      }
      for(const z of [-22,-32]){
        b(0,-1,z,27,.39,2.67,'#b14f37');
        for(const s of [-1,1]){b(s*8,-2,z,.43,18,.44,red);beam(s*8,14,z,s*14,0,z,.13,gold);}
        b(0,14,z,16,.4,.48,red);
      }
    }else{
      for(let j=0;j<13;j++){
        const x=(j%2?-1:1)*(10+6*cos(j*2.31)**2),z=type==='sky'?-11+sin(j*.72)*8:7-j*10.8,h=3+12*sin(j)**2;
        if(type==='pilot'){
          for(const side of [-1,1])for(let i=0;i<5;i++)b(side*8.9,1+i*2.3,z,2.41,1.93,7.04,i%2?'#155c8a':'#15264b');
          continue;
        }
        o(x,h,z,3.3,3.35,3.33,type==='galaxy'?'#5c92bc':swatches[j%5],18);
        for(let a=0;a<46;a++){
          const r=a*tau/46; o(x+5.41*cos(r),h+.91*cos(r),z+4.77*sin(r),.39,.18,.32,j%2?ivory:gold,5);
        }
        if(type==='space')for(let l=0;l<6;l++)t(x*.73,0,z+l*.86,.58,4+cos(l)*2,'#646ea3',6);
      }
      if(type==='sky'){
        o(0,16,-21,5.6,5.6,5.6,'#fffbe4',24);
        for(let i=-22;i<=22;i++){
          const y=9-.009*i*i;
          b(i*.51,y,-13,.51,.17,3,'#ce93fb');lamp(i*.51,y+.32,-11.48,.15);
        }
        for(const s of [-1,1])make('鹊桥相会',a=>statue(a,0,0,0,1.46,s<0?coral:sea),(g,u)=>g.position.set(s*(.6+8*(1-ease((u-.28)/.54))),9.18-1.6*(1-ease((u-.28)/.54)),-12.6));
      }else if(type==='pilot')for(let j=1;j<=6;j++){
        const z=-j*17;
        for(let a=0;a<28;a++){
          const ang=tau*a/28;
          o(6*sin(ang),7+6*cos(ang),z,.19,.19,.26,swatches[j%5]);
        }
      }
    }
  }
  if(any('magic','stone','fire','ocean')){
    b(0,-.49,-50,76,.48,160,hot?'#fa542d':ground);
    for(let i=0;i<22;i++){
      const z=-5*i;
      for(const s of [-1,1]){
        const x=s*(8+1.46*cos(i*1.71)),h=7+sin(i)*4,col=swatches[i%5];
        if(type==='magic'){
          t(x,0,z,.46,15,'#69325d',8);
          for(let j=0;j<5;j++){
            b(x,.24+j*1.77,z,.74,.18,4.98,gold);
            for(let k=0;k<8;k++)b(x,.41+j*1.77,z-2+k*.52,.61,.93+.5*cos(i+j+k)**2,.423,swatches[(i+j+k)%5]);
          }
          lamp(x*.8,7,z,.41);
          if(i%3===2)for(let j=0;j<10;j++)b(x*.7,j*.41+2,z-j*.45,2.5,.28,.42,honey);
        }else if(under){
          turn(x,0,z,[[2,0,ink],[2.42,.43*h,jade],[0,h,'#3ac0cc']],6);
          for(let k=0;k<6;k++)beam(x,0,z,x+sin(k)*1.62,k*.62,z+cos(k)*1.91,.22,k%2?coral:gold,6);
          t(x*.83,0,z,.44,h,sea,7);o(x*.83,h,z,.71,.71,.71,ivory);
        }else{
          turn(x,0,z,[[2.61,0,ink],[2.33,h*.38,hot?'#732a32':'#39737a'],[1.81,h*.43,hot?gold:col],[1.77,h*.53,hot?'#853535':'#344472'],[.52,h,hot?'#34213d':'#435170']],7);
          if(hot)for(let j=0;j<9;j++)o(x*.74,1.24+sin(j)*.33,z+cos(j),.26,.44,.19,gold,5);
        }
      }
      if(i%5===2&&!hot)arch(pAt(z),z,4.71,8,type==='magic'?'#8e4468':jade,accent);
    }
    make('流光',a=>{
      for(let j=0;j<264;j++)a.oval(4.5*sin(j*3),1+(j%37)*.34,-(j*17%120),.093,.11,.087,hot?honey:under?sea:swatches[j%5],5);
    },(g,u)=>{g.position.set(sin(21*u),sin(17*u)*1.7,2*cos(21*u));});
    if(under)palace(0,0,-119,18,7);
    if(hot)turn(0,0,-122,[[12,0,ink],[5,13,'#8a342c'],[4.3,15,'#fd9845'],[0,17,gold]],14);
    if(any('magic','stone')){
      for(let j=0;j<5;j++)make('五色晶石',a=>{
        a.turn(0,0,0,[[0,-1,honey],[.75,.1,swatches[j]],[.56,.48,ivory],[0,1.21,swatches[j]]],6);
      },(g,u)=>{const angle=j*tau/5+u*5,r=3.6-2.55*ease((u-.78)/.2);g.position.set(r*cos(angle),5+r*sin(angle),-116);g.rotation.y=u*16;});
    }
    if(under)make('鱼群',a=>{
      for(let j=0;j<66;j++){
        const x=2.4*cos(j),y=3+2.2*sin(j*1.62),z=-1.61*j;
        a.oval(x,y,z,.54,.23,.22,swatches[j%5]);a.oval(x-.54,y,z,.15,.23,.15,gold);
      }
    },(g,u)=>g.position.x=2.7*sin(27*u));
  }
  if(theater){
    b(0,-.44,-4,65,.46,76,ground);
    if(!any('parade','festival')){
      b(0,0,-11,27,.8,9,'#925436');
      b(0,.61,-6.44,27,.16,.12,gold);
      for(const s of [-1,1])for(let j=0;j<8;j++)t(s*(9+j*.52),0,-7+j*.07,.38,14,j%2?red:'#dc453b',8);
      b(0,10,-7,27,3,1,'#662038');b(0,9.74,-7,27,.29,1,gold);
      for(let j=-11;j<=11;j++)o(j*.88,9.52,-6.7,.16,.2,.17,honey);
      for(let j=-6;j<=6;j++)for(let k=0;k<4;k++){
        if(k<2&&Math.abs(j)<=1)continue;
        b(j*1.42,0,.85+k*1.34,1.23,1+k*.2,.42,'#952d32');
        b(j*1.42,.96+k*.2,.85+k*1.34,1.26,.12,.39,'#c46545');
      }
    }
    if(any('love','ghost','china')){
      palace(0,.82,-15,11,4.18);
      for(const s of [-1,1])tree(s*6.26,.79,-10,5.13,type==='love'?'#ed8195':jade);
      o(0,8.1,-19,2.19,2.19,2.19,honey,16);
      if(type==='china'){
        make('山河长卷',a=>{
          for(let j=-15;j<=15;j++){
            const h=4+1.7*sin(.87*j);
            a.turn(j*1.11,-2,-11,[[2.1,0,ink],[1.3,h*.73,'#238076'],[.57,h,'#6db997'],[0,h+1.32,ivory]],7);
            a.box(j*1.09,0,-8,.99,1.6+.7*cos(j*.57),.77,'#a38774');
          }
        },(g,u)=>g.position.set(-4+8*u,1-6*ease((u-.31)/.34),0));
      }else for(const s of [-1,1])make('戏台人偶',a=>statue(a,0,0,0,1.61,s<0?ivory:coral),(g,u)=>{
        g.position.set(s*(.83+5*(1-ease((u-.06)/.37))),.86,-8.7+sin(7*u));
        g.rotation.y=-s*(.6+.84*sin(11*u));g.scale.setScalar(1-ease((u-.63)/.11));
      });
    }
    if(type==='life'){
      make('星球',a=>{
        a.oval(0,0,0,3.4,3.4,3.4,'#197dce',36);
        for(let i=0;i<20;i++)a.oval(2.93*sin(i),1.18*sin(i*1.7),2.92*cos(i),.71,.86,.77,'#6fbd59',8);
      },(g,u)=>{g.rotation.y=u*6.7;g.position.set(0,4.67,-12);g.scale.setScalar(.23+1.04*sin(pi*u));});
    }
    if(any('parade','festival')){
      for(let i=-3;i<=3;i++)palace(i*8,0,-19,7.81,6.43);
      for(let i=-2;i<=2;i++)make('花车',a=>{
        const c=swatches[i+2];
        a.box(0,.4,0,4.74,.88,2.3,c);
        for(let j=-1;j<=1;j++)for(const s of [-1,1]){
          a.oval(1.63*j,.49,s*1.19,.54,.54,.12,ink);
          a.oval(1.63*j,1.21,s*1.14,.53,.52,.39,gold);
        }
        for(let j=0;j<18;j++){const r=tau*j/18;a.oval(1.62*cos(r),3.44+1.62*sin(r),0,.47,.47,.37,c);}
        a.oval(0,3.44,0,1.27,1.27,.74,honey,15);
      },(g,u)=>g.position.set(i*7+22-44*u,.09,-7+1.71*sin(i+8*u)));
    }
    if(type==='forest')for(let i=-4;i<=4;i++)tree(i*2.25,.8,-14+sin(i),6+sin(i),jade);
    for(let r=0;r<4;r++)make('花影',a=>{
      for(let j=0;j<17;j++){
        const x=sin(j*2.42+r)*6,y=3*cos(j*1.52+r),z=sin(j)*2;
        for(const s of [-1,1])a.oval(x+s*.17,y,z,.19,.3,.1,swatches[(r+j)%5],6);
      }
    },(g,u)=>{
      g.position.set(1.3*cos(19*u+r),5+sin(10*u+2*r),-8+cos(11*u+r));
      const t=any('love','ghost')?ease((u-.63)/.16):1;
      g.scale.set(t,t,1);g.rotation.z=sin(7*u+r)*.27;g.visible=t>0;
    });
  }
  // 三种天文项目分别围绕动态展品、引航编队和星系远景组织。运动物只在当前行程生成。
  if(type==='space'){
    for(let j=0;j<3;j++)make('星港展品',a=>{
      a.turn(0,-2,0,[[2,0,ink],[3.8,.61,ivory],[4.1,.92,coral],[3.1,1.18,ivory],[2.6,1.24,ink]],18);
      a.oval(0,1.22,0,2.04,1.81,1.7,'#e4f5fa',16);
      a.oval(0,1.29,1.06,1.88,1.16,1.06,'#192e53',14);
      for(const s of [-1,1]){
        a.oval(s*.74,1.31,2,.24,.45,.21,sea,9);
        a.beam(s*1.92,1.12,0,s*3.1,1.64,.24,.166,ivory);
        a.oval(s*3.2,1.65,.23,.5,.42,.42,coral);
      }
      for(let i=0;i<18;i++)a.oval(3.9*sin(i*tau/18),-1.17,3.9*cos(i*tau/18),.21,.18,.21,i%2?sea:gold);
    },(g,u)=>{
      const z=-29-j*34;
      g.position.set(6*sin(10*u+j*2),7+1.12*sin(17*u+j)+9*ease((u*108+z+12)/6),z);
      g.rotation.z=.22*sin(12*u);g.rotation.y=.46*sin(24*u);
    });
  }
  if(type==='pilot'){
    for(const s of [-1,1])make('引航艇',a=>{
      a.oval(0,0,0,.74,.68,2.31,ivory,12);
      a.oval(0,.5,-.31,.56,.44,1.01,sea,10);
      for(const k of [-1,1]){
        a.box(k,0,.51,1.48,.2,1.27,coral,-k*.38);
        a.oval(k*.87,0,1.41,.32,.31,.73,gold);
        a.oval(k*.87,0,2.08,.186,.21,.75,sea);
      }
    },(g,u)=>{
      g.position.set(s*(3+.91*cos(23*u)),6.6+1.54*sin(15*u+s),-108*u-9+3*sin(17*u+s));
      g.rotation.z=s*.54*cos(14*u);
    });
  }
  if(type==='galaxy'){
    make('蓝色星系',a=>{
      a.oval(0,0,0,2.32,2.31,2.3,ivory,16);
      for(let j=0;j<860;j++){
        const r=.5+16*(j%215)/215,angle=(j%4)*pi*.5+r*.33+.13*cos(j*9);
        a.oval(r*sin(angle),r*cos(angle)+.54*sin(12*j),.6*cos(25*j),.22,.18,.19,j%3?sea:'#ce98ff',5);
      }
    },(g,u)=>{g.position.set(0,7,-36-106*u);g.rotation.z=7*u;});
  }
  if(type==='temple'){
    for(let j=0;j<4;j++)make('江面帆舟',a=>{
      a.turn(0,0,0,[[.47,.01,ink],[1.12,.75,oak],[1.21,.87,gold]],10,2.16);
      a.tube(0,0,0,.061,5.48,oak);
      for(let i=0;i<7;i++)a.box(.58,1.3+.56*i,0,2.72-.14*i,.53,.11,i%2?ivory:'#ffdfb1');
    },(g,u)=>{g.position.set((j%2?-1:1)*3.74,.12+.08*sin(u*34),-27*j-14*u);g.rotation.z=.085*sin(u*22);});
  }
  if(type==='canal')for(let j=0;j<4;j++){
    const z=-17-j*24;
    for(const side of [-1,1])t(side*4.9,0,z,.36,5,red,8);
    for(let l=-9;l<=9;l++){
      const h=6.1-l*l*.027;
      b(.56*l,h,z,.58,.38,2.57,'#be6841');b(.56*l,h+1.2,z,.58,.16,2.63,red);
      if(l%2===0){t(.56*l,h,z+.94,.071,1.24,red,5);lamp(.56*l,h-.32,z+1.34,.25);}
    }
  }
  if(type==='ghost'||type==='forest'){
    make('流萤',a=>{
      for(let i=0;i<112;i++)a.oval(7*sin(i*21),3*cos(i*.32),1.66*sin(i*1.71),.069,.063,.067,i%2?honey:sea,5);
    },(g,u)=>{g.position.set(sin(u*7),4+cos(23*u),-7);g.rotation.z=u*2.5;});
  }
  scene.flush();
  const camera=ctx.camera;
  return {
    seat,chapters,
    update(g){
      const t=g.u,shake=g.comfort?.19:1;
      const u=qin?t:1.18*(t*t*(3-2*t))*.45+.469*t;
      let x=driveX(u),y=1.68,z=-length*u,pitch=0,yaw=pi,bank=0;
      if(moving){
        yaw+=Math.atan((driveX(u-.002)-driveX(u+.002))/.432)*.62;
        if(boat){y+=.092*sin(t*46);bank=.017*sin(33*t);}
        if(qin){
          const bridge=ease((u-.52)/.04)*(1-ease((u-.71)/.05));
          y+=shake*(.046*sin(176*t)+bridge*.16*cos(93*t));
          bank=bridge*.093*sin(62*t);pitch=.054*cos(t*37);yaw+=.32*sin(u*14)*sin(pi*t);
        }else if(fly){
          y=5+6*ease(u/.15)+5*sin(u*7.1)**2;
          pitch=.16+.17*sin(16*u);bank=.26*sin(u*10);
        }else if(space){y=6+.95*sin(17*u);bank=.13*cos(19*u);}
        else if(hot||under||type==='stone'){y=3.4+1.48*sin(u*21);bank=.17*sin(23*u);pitch=.12*sin(22*u);}
        else if(type==='magic'){y=2.85+1.16*sin(u*20);bank=.081*sin(u*21);}
        else if(type==='opera'){yaw+=.87*sin(27*t)*sin(pi*u);}
      }
      if(tower){
        const v=37*ease(t/.21)-30*ease((t-.31)/.103)+24*ease((t-.43)/.106)-29*ease((t-.56)/.086)+13*ease((t-.685)/.082)-15*ease((t-.8)/.13);
        x=2.4*sin(8*t);z=-2.4*cos(8*t);y=1.77+v;yaw-=8*t;pitch=.18*sin(t*27);
      }else if(type==='sky'){y=1.72+6.9*ease(t/.42);yaw+=sin(6*t)*.27;pitch=-.29;}
      else if(theater)pitch=-.19;
      if(moving&&!walking&&!boatRide&&!fly&&!qin)pitch-=.059;
      seat.position.set(x,y,z);
      seat.rotation.set(pitch*(g.comfort?.45:1),yaw,bank*shake,'YXZ');
      for(const f of actors)f(t);
      seat.updateWorldMatrix(true,false);
      seat.getWorldPosition(camera.position);seat.getWorldQuaternion(camera.quaternion);camera.rotateY(pi);
      return chapters[Math.min(3,Math.floor(t*4))];
    },
    destroy(){
      room.removeFromParent();
      room.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.map?.dispose();node.material.dispose();}});
    }
  };
}
