// 大堂、二楼开放式自助餐厅、康体中心及湖景套房。按镜头所在楼层显示。
import {fitout} from './arcade_kit.js?v=992';
import {applyFinishes} from './kempinski_finish.js?v=992';
import {makeFolk} from './toyfolk.js?v=992';

const bone='#ffeac7',stone='#ceb095',gold='#d49846',navy='#244353',cream='#fff4df',oak='#a36036',
  dark='#532a1a',ink='#221d22',teal='#287475',coral='#b44845',sage='#62865f',tau=Math.PI*2;
export const floors=[
  {level:'1F',name:'酒店大堂',y:0,w:19.62,a:5,d:30,h:7.8},
  {level:'2F',name:'二楼咖啡厅 · 自助餐',y:8,w:19.62,a:5,d:30,h:6},
  {level:'康体',name:'恒温泳池 · 健身房',y:24,w:19.62,a:5,d:30,h:5},
  {level:'湖景',name:'湖景套房',y:136,w:9.6,a:1,d:14,h:3.82},
];

function floorFinish(T,root,f,id,{glow,rosette}){
  const c=document.createElement('canvas');c.width=1536;c.height=960;
  const g=c.getContext('2d'),w=c.width,h=c.height;
  let n=5172; const rand=()=>((n=n*16807%2147483647)/2147483647);
  const wood=id===3;
  g.fillStyle=wood?'#784124':id===2?'#897e71':'#ac8c6f';g.fillRect(0,0,w,h);
  const d=wood?23:id===2?17:42;
  for(let y=0;y<h;y+=d)for(let x=wood?-rand()*140:0;x<w;x+=wood?140:d){
    const W=wood?140:d;
    g.fillStyle=wood?['#b97642','#c98754','#bb7948'][Math.floor(rand()*3)]:
      (id===2?['#bea884','#d7bc95','#ceb38d']:['#e2bf93','#ecd2aa','#debc92'])[Math.floor(rand()*3)];
    g.fillRect(x+1,y+1,W-1,d-1);
    g.fillStyle="rgba(255,249,215,.55)";g.fillRect(x+1,y+1,W-1,1);g.fillRect(x+1,y+1,1,d-1);
    for(let j=0;j<(wood?10:3);j++){
      const k=y+rand()*d;
      g.strokeStyle=j%2?'rgba(104,57,35,.077)':'rgba(255,249,232,.25)';
      g.beginPath();g.moveTo(x,k);g.quadraticCurveTo(x+W*.52,k+(wood?1:13)*rand(),x+W,wood?k+rand()*3:y+rand()*d);g.stroke();
    }
  }
  function line(x,m,s){g.strokeStyle=s;g.lineWidth=m;g.strokeRect(x,x,w-2*x,h-2*x);}
  line(14,19,wood?dark:navy);line(15,2.5,gold);line(32,3,oak);line(39,1,gold);
  if(!id){
    g.save();g.scale(1.5,1.5);g.translate(512,312);g.scale(1.027,1);
    for(const [r,col] of [[142,dark],[138,gold],[132,navy],[117,bone],[111,'#cc9c64'],[104,cream],[93,navy]]){
      g.fillStyle=col;g.beginPath();g.arc(0,0,r,0,tau);g.fill();
    }
    for(let i=0;i<32;i++){
      g.fillStyle=i%2?bone:gold;g.rotate(tau/32);
      const a=i%4?68:97;g.beginPath();g.moveTo(-8,12);g.lineTo(0,a);g.lineTo(8,12);g.closePath();g.fill();
      g.beginPath();g.arc(0,125,2.5,0,tau);g.fill();
    }
    g.fillStyle=dark;g.beginPath();g.arc(0,0,18,0,tau);g.fill();
    g.restore();
  }
  const scale=w/(2*f.w);
  const shade=(x,z,a,b,factor=.63)=>glow(g,w/2+x*scale,(z-f.a)*scale,a*scale,b*scale,'rgba(50,18,9,'+factor+')','rgba(50,18,9,0)');
  for(let j=0;j<45;j++)line(j,1.58,'rgba(57,24,9,'+(.72*(1-j/45))+')');
  for(let x=85;x<w;x+=126)glow(g,x,h,111,476,'rgba(255,249,202,.6)','rgba(255,247,222,0)');
  if(!id||id===1){
    for(const x of [145,w-151]){
      for(let j=0;j<17;j++)rosette(g,x,70+j*51,19,dark);
      for(let j=-1;j<=1;j+=2){
        g.fillStyle=dark;g.fillRect(x+j*25,51,3,h-102);
        g.fillStyle=gold;g.fillRect(x+j*29,51,2,h-102);
      }
    }
    for(const a of [-1,1]){
      shade(a*11.8,9.02,7.9,2.5);
      if(!id)for(const z of [10.5,17.52,24.41])shade(a*6.45,z,1.6,1.43);
      if(id)for(const z of [19.55,25.7])for(const x of [5.51,10.8,16])shade(x*a,z,2.9,1.64);
    }
    if(!id)shade(0,17.7,3.1,2.85,.92);
    else for(const x of [-10.78,0,10.78])shade(x,13.1,5.2,2.51,.86);
  }else if(id===2){
    for(const x of [-14,-9,-4,4,9,14])shade(x,27.36,1.66,2.26);
    for(const x of [-14,-11,-8,-5,5,8,11,14])shade(x,9.5,1.16,2.36);
    for(const [j,C]of [[0,'#143745'],[6,'#efcca0'],[13,'#1e6275']]){
      g.strokeStyle=C;g.lineWidth=4;g.strokeRect(w/2-515-j,380-j,1030+2*j,388+2*j);
    }
  }else{shade(5,10.7,4,3.79);shade(-7.9,4.95,1.41,2.22);}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const m=new T.MeshBasicMaterial({map:tex,toneMapped:false});m.userData.noToy=true;
  const plane=new T.Mesh(new T.PlaneGeometry(f.w*2,f.d-f.a).rotateX(-Math.PI/2),m);
  plane.position.set(0,.033,(f.d+f.a)*.5);root.add(plane);
}

export function hotelFloor(T,root,id){
  const f=floors[id],room=new T.Group();room.position.y=f.y;root.add(room);
  const k=fitout(T,room,f.name),glass=fitout(T,room,'观景玻璃'),bright=fitout(T,room,'暖光');
  const {box:b,tube:t,oval:o,beam,sign}=k;
  const obstacles=[],stand=[],seated=[],walkers=[];
  const wall=(x,z,w,d)=>obstacles.push([x,z,w*.5,d*.5]);
  function seat(x,z,a,s=1,col=teal){
    const B=(dx,y,dz,w,h,d,c)=>b(x+(dx*Math.cos(a)+dz*Math.sin(a))*s,y*s,z+(dz*Math.cos(a)-dx*Math.sin(a))*s,w*s,h*s,d*s,c,a);
    B(0,.065,0,.75,.22,.75,dark);B(0,.285,0,.89,.175,.82,col);B(0,.384,-.382,.92,.5,.165,col);
    for(const i of [-1,1])B(i*.411,.285,.026,.118,.361,.821,col);
    B(0,.498,-.273,.694,.294,.121,bone);wall(x,z,s*.9,s*.92);
  }
  function table(x,z,r=.74,y=.78){
    t(x,.042,z,.31,.07,dark);t(x,.11,z,.087,y-.18,gold);
    t(x,y-.07,z,r,.065,gold,18);t(x,y-.005,z,r*.99,.032,cream,18);
    wall(x,z,r*1.77,r*1.77);
  }
  function light(x,y,z,s=1){
    t(x,y,z,.161*s,.04*s,dark);t(x,y,z,.053*s,.436*s,gold);
    bright.tube(x,y+.36*s,z,.214*s,.312*s,'#ffe4a0',14);
    t(x,y+.674*s,z,.217*s,.024*s,gold);
  }
  function flowers(x,y,z,s=1){
    t(x,y,z,.213*s,.34*s,teal,10);t(x,y+.296*s,z,.224*s,.04*s,gold,12);
    for(let j=0;j<10;j++){
      const a=j*2.4,X=x+Math.cos(a)*.313*s,Z=z+Math.sin(a)*.313*s,H=y+(.47+(j%3)*.14)*s;
      beam(x,y+.276*s,z,X,H,Z,.018*s,sage,4);
      o(X,H,Z,.152*s,.13*s,.156*s,j%2?'#f68a91':j%3?cream:'#ce2d55',6);
    }
  }
  function mirror(x,y,z,w,h){
    b(x,y,z,w,.053,.104,gold);b(x,y+h,z,w,.053,.104,gold);
    b(x,y+.048,z,w-.07,h-.047,.086,'#8eacb4');
    for(const a of [-1,1])b(x+a*w*.5,y,z,.047,h,.104,gold);
  }
  function rug(x,z,w,d,c=teal){
    b(x,.036,z,w,.017,d,dark);finish.carpet(x,z,w,d,c);
  }
  function cabinet(x,z,w,y=1.07,d=.87){
    b(x,.035,z,w,y-.153,d,dark);b(x,y-.117,z,w+.12,.051,d+.087,gold);
    b(x,y-.066,z,w+.173,.066,d+.143,cream);
    const count=Math.max(1,Math.floor(w/.82));
    for(let i=0;i<count;i++){
      const u=x-w*.5+(i+.5)*w/count;
      b(u,.156,z+d*.5,w/count-.027,y-.364,.038,oak);b(u,y-.346,z+d*.5+.03,.271,.037,.039,gold);
    }
    b(x,.065,z,w+.045,.039,d+.082,gold);
    bright.box(x,.127,z,w+.026,.036,d+.064,'#ffe4a0');
    for(let i=1;i<count;i++)b(x-w*.5+i*w/count,.169,z+d*.5+.018,.026,y-.277,.033,gold);
    wall(x,z,w+.131,d+.097);
  }
  function lampRing(x,z,r,y,count){
    for(let j=0;j<count;j++){
      const a=tau*j/count;
      bright.tube(x+r*Math.sin(a),y,z+r*Math.cos(a),.105,.026,'#fff6cd',6);
    }
  }
  const {a,d,w,h}=f;
  const finish=applyFinishes(T,room,f,id);
  floorFinish(T,room,f,id,finish);
  b(0,h+.02,(a+d)/2,w*2,.087,d-a,cream);
  k.panel([[-w,h,a],[w,h,a],[w,h,d],[-w,h,d]],bone);
  b(0,0,a,2*w,h,.228,dark);
  for(const s of [-1,1]){
    b(s*(w-.079),0,(a+d)/2,.16,h,d-a,bone);
    for(let z=a+.5;z<d;z+=2.63){
      b(s*(w-.182),.2,z,.12,h-.44,.096,oak);
      if(z<d-2.16)bright.box(s*(w-.283),1.66,z,.217,.79,.222,'#ffe396');
    }
    for(const x of [1.66,2.01])b(s*x,0,a+.358,.19,3.44,.429,gold);
    b(s*.757,0,a+.284,1.481,2.776,.18,'#957052');
    b(s*.76,.143,a+.391,1.28,2.34,.045,'#cfaf7d');
    b(s*.76,.234,a+.439,.098,2.12,.018,gold);
    for(let x=3.41;x<w;x+=2.48)b(s*x,.13,a+.145,.165,h-.19,.195,oak);
  }
  b(0,2.719,a+.376,3.52,.642,.182,navy);
  sign(0,2.749,a+.483,3.37,.566,'客梯    ·    '+f.level,navy,bone,0,'LIFT   /   KEMPINSKI');
  bright.box(1.839,1.231,a+.599,.102,.211,.077,'#ffc151');
  for(const s of [-1,1]){
    const gap=id?0:3.48;
    glass.box(s*(w+gap)/2,.067,d-.022,w-gap,h-.231,.022,'#689baf');
    b(s*(w+gap)/2,.024,d-.096,w-gap,.174,.221,navy);
    b(s*(w+gap)/2,h-.354,d-.091,w-gap,.29,.287,oak);
  }
  for(let x=-w+.2;x<w;x+=2.778)if(id||Math.abs(x)>3.5)b(x,.056,d-.078,.102,h-.116,.139,navy);
  if(!id)glass.box(0,4.05,d,7,3.72,.059,'#63a3bf');
  for(const s of [-1,1])for(let z=a+1.2;z<d;z+=2.48){
    const x=s*(w-1.39);
    bright.tube(x,h-.04,z,.149,.043,'#fff8d9',7);
    b(x,h-.19,z,.21,.045,2.16,gold);
  }
  for(const s of [-1,1]){
    b(s*(w-.242),.099,(a+d)/2,.102,.264,d-a-.21,dark);
    bright.box(s*(w-.297),.209,(a+d)/2,.029,.05,d-a-.24,'#ffdb85');
    for(const y of [h-.44,h-.92]){
      b(s*(w-.231),y,(a+d)/2,.246,.114,d-a-.291,gold);b(s*(w-.257),y-.123,(a+d)/2,.188,.132,d-a-.291,oak);
    }
    for(let z=a+1.849;z<d-.48;z+=2.63){
      b(s*(w-.182),.649,z,.052,h-1.93,2.04,gold);
      b(s*(w-.207),.719,z,.072,h-2.088,1.91,stone);
      b(s*(w-.261),.838,z,.057,h-2.29,1.69,id===2?teal:bone);
    }
    for(const y of [.083,h-.604])b(s*(w+2.09)/2,y,a+.225,w-2.08,.088,.134,gold);
  }
  if(id===0){
    // 曲线藻井、层叠水晶、花艺和环形接待岛
    for(const [r,y,c] of [[6.2,7.73,dark],[6.08,7.714,gold],[5.88,7.661,cream],[4.52,7.586,gold],[4.36,7.549,dark],[4.24,7.48,'#e3ae6b']]){
      t(0,y,17.7,r,.091,c,52,.83);
    }
    lampRing(0,17.7,4.76,7.39,34);
    for(let ring=0;ring<4;ring++){
      const R=2.86-ring*.66,N=22-ring*3;
      for(let j=0;j<N;j++){
        const angle=tau*j/N+ring*.21,x=R*Math.cos(angle),z=17.7+.83*R*Math.sin(angle);
        const y=6.256-.365*ring+.424*Math.sin(3*angle+.53*ring);
        t(x,y,z,.018,7.58-y,gold,4);
        bright.oval(x,y,z,.122,.322,.122,j%2?'#fff7d6':'#ffd78c',6);
        bright.oval(x,y-.352,z,.073,.155,.073,cream,5);
        if(j%2===0)t(x,y+.21,z,.096,.04,gold,7);
      }
    }
    t(0,.04,17.7,1.52,.192,dark,28);t(0,.232,17.7,1.351,.61,oak,28);
    for(let j=0;j<29;j++)t(1.34*Math.cos(j*tau/29),.25,17.7+1.34*Math.sin(j*tau/29),.061,.58,gold,5);
    t(0,.855,17.7,1.69,.104,gold,32);t(0,.95,17.7,1.71,.08,cream,32);
    flowers(0,1.033,17.7,2.36);wall(0,17.7,3.2,3.2);
    for(const s of [-1,1])for(const z of [10.5,17.52,24.41]){
      const x=s*6.45;
      t(x,.04,z,.64,.35,dark,14);t(x,.39,z,.492,6.73,'#daad7b',16);
      for(const y of [.42,.59,6.72,6.84])t(x,y,z,.539,.089,gold,16);
      t(x,6.958,z,.686,.282,oak,16);t(x,7.228,z,.851,.519,bone,16);
      t(x,7.539,z,1.019,.242,gold,16);
      for(let j=0;j<8;j++)b(x+.49*Math.sin(tau*j/8),.72,z+.49*Math.cos(tau*j/8),.051,5.99,.052,bone);
      wall(x,z,1.14,1.14);
    }
    cabinet(-11.6,9.32,9.3,1.15,1.376);
    sign(-11.5,3.12,5.364,10.84,1.26,'凯宾斯基   ·   前台',dark,bone,0,'K E M P I N S K I     /     R E C E P T I O N');
    for(const x of [-14,-11.5,-9]){
      b(x,1.15,9.36,.542,.326,.144,ink);b(x,1.18,9.44,.441,.251,.016,navy);
      stand.push({x,y:.03,z:8.22,v:x===-11.5?5:2});
    }
    for(const x of [-15.74,-7.62])light(x,1.15,9.32,1.22);
    for(const x of [-17.66,17.66])for(const z of [7.25,26.96])k.plant(x,.038,z,2.26);
    cabinet(11.645,8.51,9,1.12);
    sign(11.65,3.06,5.372,9.06,1.22,'大堂吧   ·   凯宾美食廊',dark,bone,0,'LOBBY LOUNGE   /   DELI');
    for(let j=0;j<11;j++){
      const x=8.31+j*.648;
      k.pastry(x,1.12,8.57,j%2);if(j%2)k.latte(x+.224,1.12,8.42);
    }
    for(const x of [7.47,15.812])light(x,1.12,8.47);
    stand.push({x:10.3,z:7.34,y:.035,v:4});
    for(const s of [-1,1])for(const z of [15,23]){
      const x=s*13;
      rug(x,z,8.42,5.55,s<0?navy:coral);
      table(x,z,1.04,.56);flowers(x,.593,z,.76);
      for(const u of [-1,1]){
        seat(x+2.09*u,z,-u*Math.PI/2,1.45,s<0?teal:navy);
        seat(x+2.09*u,z+1.317,-u*Math.PI/2,1.45,s<0?teal:navy);
        seat(x+2.09*u,z-1.317,-u*Math.PI/2,1.45,s<0?teal:navy);
        light(x+3.53*u,.073,z,2.7);
      }
      k.latte(x+.57,.59,z);k.pastry(x-.631,.59,z,true);
      seated.push({x:x+2.08*s,y:.242,z,ry:-s*Math.PI/2,v:z===15?3:6});
    }
    walkers.push({x:-4.18,z:20,v:1},{x:4.18,z:13,v:3});
    for(const x of [-4.69,4.69]){
      b(x,0,8.42,.845,2.554,.251,navy);wall(x,8.42,.91,.42);
      for(const [j,txt] of ['湖景 · 套房','康体 · 泳池','2F 自助餐','1F   大堂'].entries())sign(x,1.91-j*.417,8.56,.806,.24,txt,navy,bone);
    }
  }

  if(id===1){
    // 三座开放餐岛。留出中央通道，沿窗设双人位，靠后是明档厨房。
    for(const x of [-12,12]){
      cabinet(x,6.712,12.94,.959,1.119);
      b(x,2.766,6.712,11.97,.612,1.625,'#acbac5');
      b(x,3.374,6.712,10.28,h-3.37,.882,navy);
      for(let j=-4;j<=4;j++){
        const u=x+j*1.247;
        b(u,.96,6.66,.947,.055,.843,ink);
        t(u,1.022,6.66,.34,.288,'#a3b4ba');t(u,1.31,6.66,.38,.067,cream);
        t(u,1.383,6.66,.076,.061,ink);
        bright.box(u,2.727,6.74,.68,.045,.31,'#fffcd0');
      }
    }
    for(const [j,name] of ['海鲜冷盘','手作点心','甜品咖啡'].entries()){
      const x=(j-1)*10.78;
      cabinet(x,13.1,6.39,1.065,2.197);
      b(x,3.157,13.1,6.76,.112,2.477,oak);
      b(x,3.25,13.1,6.85,.116,2.55,gold);
      for(const s of [-1,1]){
        t(x+s*2.82,1.08,13.1,.069,h-1.096,gold,8);
        b(x,2.475,13.15+s*1.04,4.72,.72,.125,teal);
        sign(x,2.524,13.15+s*1.122,4.51,.621,name,teal,cream,s===1?0:Math.PI);
        bright.box(x,2.431,13.15+s*1.04,4.67,.043,.169,'#ffe28a');
      }
      sign(x,.22,14.236,3.36,.51,'自助餐    ¥ 118  / 人',dark,bone);
      // 餐岛两侧的备餐盘、分餐夹和保温灯
      for(const s of [-1,1]){
        const vx=x+2.973*s;
        for(let u=0;u<6;u++)t(vx,1.066+u*.031,13.782,.214,.026,cream,12);
        t(vx,1.069,12.54,.141,.238,navy,10);
        for(let u=0;u<5;u++)beam(vx,1.26,12.54,vx+(u-2)*.064,1.531,12.54+.059*(u%2),.014,gold,4);
        for(let j=-2;j<=2;j++)bright.tube(x+j*1.14,3.075,13.1+s*.51,.154,.081,'#fff0a9',8);
      }
      for(const s of [-1,1])for(let m=-3;m<=3;m++){
        const u=x+m*.78,z=13.1+.647*s;
        b(u,1.066,z,.72,.04,.671,j===1?dark:navy);
        b(u,1.104,z,.638,.025,.626,cream);
        if(j===0)k.seafood(u,1.135,z);
        else if(j===1)k.dim(u,1.131,z,.224);
        else if(m%2)k.latte(u,1.131,z);
        else k.pastry(u,1.131,z,true);
      }
      for(let i=-4;i<=4;i++){
        const u=x+.47*i;
        t(u,1.068,13.14,.172,.097,cream);o(u,1.229,13.14,.15,.121,.15,i%2?coral:sage);
      }
      stand.push({x:x+1.83,z:10.45,y:.034,v:j+2});
    }
    for(const x of [-16,-10.8,-5.51,5.51,10.8,16])for(const z of [19.55,25.7]){
      table(x,z,1.04,.83);
      for(const j of [-1,1]){
        const X=x+j*1.45;
        seat(X,z,-j*Math.PI/2,1.08,x>0?teal:coral);
        t(x+j*.661,.861,z,.223,.026,cream,12);
        b(x+j*.665,.892,z,.29,.036,.113,navy);
        k.latte(x+j*.54,.861,z+.422);
        if(j===1&&z>20&&x!==5.51)seated.push({x:X,y:.095,z,ry:-Math.PI/2,v:x>0?0:4});
      }
      for(const side of [-1,1]){
        b(x+side*.636,.871,z-.278,.427,.014,.018,gold);b(x+side*.636,.871,z-.32,.427,.013,.021,ink);
        t(x+side*.321,.858,z-.34,.083,.14,teal,8);
      }
      flowers(x,.862,z,.74);
      t(x,3.457,z,.027,h-3.49,dark,6);bright.tube(x,2.957,z,.429,.51,'#ffde99');
      t(x,3.434,z,.441,.054,gold);
    }
    for(const x of [-18.3,18.3])for(const z of [10.06,16.45,22.58,28.46])k.plant(x,.062,z,1.8);
    walkers.push({x:-5.36,z:15,v:6},{x:5.36,z:20,v:2});
  }
  if(id===2){
    // 25 米池长，泳道浮球、下水扶手和池边休憩区。
    b(0,.04,19.71,25.53,.1,9.19,navy);
    b(0,.142,19.71,25.06,.056,8.79,'#1a91a9');
    for(let j=0;j<82;j++){
      const z=15.55+(j%18)*.453,x=10.53*Math.sin(j*5.86);
      b(x,.202,z,1.08+.75*Math.sin(j*3),.007,.029,j%3?'#66c8ca':'#abdedc',.047*Math.sin(j));
    }
    for(const z of [17.52,19.71,21.91])for(let j=-31;j<=31;j++)b(j*.395,.223,z,.386,.069,.097,j%4?bone:coral);
    for(const s of [-1,1]){
      for(const z of [16.83,21.1])for(const j of [-1,1]){
        t(s*12.979,.051,z+j*.41,.042,.729,cream,7);
        beam(s*12.979,.781,z+j*.41,s*12.139,.781,z+j*.41,.041,cream);
        t(s*12.141,.201,z+j*.41,.043,.584,cream,7);
      }
      for(const z of [10.5,16,21,26.3])k.plant(s*18.2,.041,z,1.78);
      for(const x of [4,9,14]){
        b(s*x,.044,27.362,1.19,.255,2.811,oak);
        b(s*x,.298,27.362,1.111,.163,2.726,cream);o(s*x,.584,28.373,.521,.181,.316,teal);
        b(s*x,.468,26.45,1.106,.04,.372,coral);wall(s*x,27.362,1.21,2.81);
      }
      for(const x of [5,8,11,14]){
        b(s*x,.037,9.56,1.045,.212,2.642,ink);
        b(s*x,.251,9.56,.879,.021,2.412,'#635957');
        for(const u of [-.47,.47]){
          beam(s*x+u,.213,8.66,s*x+u,1.379,8.45,.061,navy);
          beam(s*x+u,1.181,8.47,s*x+u,1.13,9.532,.042,ink);
        }
        b(s*x,1.214,8.418,1.17,.45,.131,navy);
        sign(s*x,1.293,8.492,.931,.212,'0.00   KM',ink,'#81ece2');
        wall(s*x,9.56,1.09,2.69);
      }
      sign(s*9.41,2.427,5.25,7.16,.912,'健身中心    ·    湖景泳池',navy,bone);
      for(const x of [4,8,12,16])bright.box(s*x,h-.089,18,.156,.09,20.678,'#fffad1');
    }
    for(const s of [-1,1]){
      // 泳池周圈挡水条和排水格栅，端头放置卷起的浴巾。
      for(let i=-44;i<=44;i++)b(i*.286,.079,19.71+s*4.665,.242,.036,.136,stone);
      b(0,.091,19.71+s*4.587,25.71,.063,.107,cream);
      for(const x of [4,9,14]){
        for(const k of [-1,1]){
          beam(s*x-.348,.597,26.831+.198*k,s*x+.348,.597,26.831+.198*k,.117,cream,8);
          b(s*x,.583,26.831+.198*k,.11,.127,.189,gold);
        }
        t(s*x+1.101,.042,27.14,.383,.391,oak,12);t(s*x+1.101,.433,27.14,.426,.052,bone);
        k.latte(s*x+1.101,.485,27.14);
      }
      for(let i=-15;i<=15;i++)b(s*12.913,.079,19.71+i*.286,.132,.036,.24,dark);
      if(s===1)for(let j=-7;j<=8;j++){
        b(0,4.714,16.43+j*1.443,37.59,.116,.062,oak);
        bright.box(0,4.711,16.43+j*1.443,37.59,.032,.032,'#ffe5ab');
      }
    }
    wall(0,19.71,25.46,9.22);
    // 池壁阻挡步行，池边可使用泳道。
    for(const z of [16.41,18.635,20.796,23.038])for(const x of [-11.227,11.227])b(x,.215,z,.12,.021,1.35,'#286885');
  }
  if(id===3){
    // 套房起居、卧室、盥洗区、暖色织物及朦胧玻璃。
    rug(4.86,9.87,8.34,7.287,navy);
    b(5,.096,10.71,3.459,.503,4.871,dark);
    b(5,.6,10.71,3.512,.326,4.878,cream);b(5,.925,10.001,3.59,.212,3.582,bone);
    b(5,.094,13.208,4.473,1.423,.218,dark);
    for(let j=0;j<18;j++)b(3+j*.235,.624,13.058,.213,1.058,.129,oak);
    for(const x of [4.143,5.857])o(x,1.125,12.13,.842,.231,.464,cream,11);
    b(5,1.14,8.967,3.656,.052,.893,teal);b(5,1.193,8.729,3.675,.011,.053,gold);
    // 床尾金线、侧边床褶、双层靠枕、叠放的浴巾与晨间茶盘。
    for(const q of [-1,1]){
      b(5,1.195,8.967+q*.388,3.667,.017,.045,gold);
      b(5+1.793*q,.635,8.964,.026,.525,.884,teal);
      b(5+1.812*q,.751,8.964,.022,.041,.884,gold);
      o(5+q*.682,1.29,11.632,.644,.345,.216,stone,10);
      o(5+q*.61,1.286,11.384,.453,.318,.131,teal,10);
      o(5+q*.61,1.294,11.257,.046,.045,.021,gold,6);
      for(let j=0;j<8;j++)b(5+q*1.792,.914,9.62+j*.259,.036,.219,.033,'#e7c798');
      beam(4.689,1.296,9.482+q*.152,5.31,1.296,9.482+q*.152,.142,cream,12);
      b(5,1.339,9.482+q*.152,.123,.093,.174,gold);
      for(let k=0;k<3;k++)b(5+q*1.849,.262,8.833+.281*k,.083,.357,.019,gold);
    }
    b(5,.159,8.263,3.443,.051,.035,gold);bright.box(5,.21,8.264,3.462,.028,.041,'#ffd793');
    b(5.932,1.202,9.117,.936,.046,.613,dark);k.latte(5.758,1.253,9.162);k.pastry(6.102,1.253,9.128,true);
    wall(5,10.77,3.642,5.117);
    for(const x of [2.32,7.68]){
      cabinet(x,12.51,1.17,.734,.85);light(x,.741,12.443,1.17);
      b(x,1.3,13.282,.72,1.94,.11,navy);
      b(x+.312,.752,12.303,.32,.047,.228,dark);b(x+.312,.799,12.303,.3,.034,.216,cream);
      b(x+.301,.833,12.303,.32,.035,.211,teal);
    }
    for(const x of [-8.7,-6,1,8.8])for(let j=0;j<5;j++)b(x+j*.119,.112,13.618,.091,h-.179,.143,j%2?stone:cream);
    cabinet(5.69,1.935,6.218,.861);k.latte(4,.864,2.03);
    b(5.72,1.303,1.669,3.339,1.636,.145,ink);b(5.72,1.38,1.748,3.135,1.489,.023,navy);
    sign(5.72,1.884,1.776,3.051,.512,'筼筜湖   /   XIAMEN',navy,bone);
    k.plant(8.436,.04,2.567,1.51);
    rug(-4.56,10.477,6.978,5.238,coral);
    for(const z of [9.232,10.51,11.766])seat(-6.726,z,Math.PI/2,1.42,teal);
    table(-4.335,10.59,1.09,.516);k.latte(-4.629,.547,10.56);k.pastry(-3.872,.547,10.435,true);
    k.plant(-8.671,.044,12.818,1.67);light(-7.81,.043,8.34,2.82);
    cabinet(-5.748,1.979,5.734,.927,.966);
    mirror(-4.812,1.168,1.32,3.633,1.58);
    for(const x of [-5.472,-4.242]){
      t(x,.928,2.052,.421,.164,cream,14,.69);t(x,1.093,2.053,.355,.016,stone,14,.63);
      t(x,.936,1.709,.042,.416,gold);beam(x,1.36,1.702,x,1.36,1.959,.043,gold);
    }
    t(-7.912,.064,4.954,.976,.649,cream,24,1.48);t(-7.912,.719,4.954,.864,.064,'#9fced7',24,1.48);
    wall(-7.91,4.95,1.927,2.92);
    glass.box(-3,.06,3.138,.092,3.1,3.642,'#92c3c9');wall(-3,3.138,.094,3.64);
    for(const z of [1.42,4.927])b(-3,.046,z,.115,3.163,.13,gold);
    b(-3,3.094,3.132,.126,.082,3.636,gold);
    for(const x of [1.24,-1.24])bright.box(x,3.735,7.86,.055,.094,10.85,'#ffcb61');
    lampRing(-4.33,10.593,1.3,3.726,16);
  }
  k.flush();bright.flush();
  const pane=glass.flush().children[0];
  Object.assign(pane.material,{transparent:true,opacity:.13,depthWrite:false});
  const folk=makeFolk(T);
  if(stand.length)folk.crowd(room,stand);
  if(seated.length)folk.crowd(room,seated,'sit');
  const visitors=walkers.length?folk.crowd(room,walkers,'walk'):null;
  function tick(time){
    if(visitors)walkers.forEach(({x},i)=>{
      const u=(time*.11+i*.49)%2,forward=u<1;
      const z=9.28+(forward?u:2-u)*16.67;
      const side=id===1?Math.sign(x)*Math.max(2.31,Math.abs(x)-Math.max(0,z-14.14)):x;
      const angle=id===1&&z>14.14&&z<17.19?-.79*Math.sign(x):0;
      visitors.set(i,side,.04,z,angle+(forward?0:Math.PI),1,Math.sin(time*8.9+i));
    });
  }
  return {room,obstacles,tick};
}
