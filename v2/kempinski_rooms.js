import {lakeDetails} from './stay_water.js?v=1012';
import {lakeAtrium} from './stay_arrival.js?v=1012';
import {suite} from './stay_suites.js?v=1012';
import {buffetRoom,bars,seats} from './kempinski_buffet.js?v=1012';
// 大堂、二楼开放式自助餐厅、康体中心及湖景套房。按镜头所在楼层显示。
import {fitout} from './arcade_kit.js?v=1012';
import {applyFinishes} from './kempinski_finish.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

const bone='#ffeac7',stone='#ceb095',gold='#d49846',navy='#244353',cream='#fff4df',oak='#a36036',
  dark='#532a1a',ink='#221d22',teal='#287475',coral='#b44845',sage='#62865f',tau=Math.PI*2;
export const floors=[
  {level:'1F',name:'酒店大堂',y:0,w:19.62,a:5,d:30,h:7.8},
  {level:'2F',name:'二楼咖啡厅 · 自助餐',y:8,w:19.62,a:-5,d:30,h:6},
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
  const shade=(x,z,a,b,factor=.63)=>glow(g,w/2+x*scale,(z-f.a)*h/(f.d-f.a),a*scale,b*scale,'rgba(50,18,9,'+factor+')','rgba(50,18,9,0)');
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
      if(!id)shade(a*11.8,9.02,7.9,2.5);
      if(!id)for(const z of [10.5,17.52,24.41])shade(a*6.45,z,1.6,1.43);
    }
    if(!id)shade(0,17.7,3.1,2.85,.92);
    else {
      for(const [x,z,w] of bars)shade(x,z,w*.76,2.65,.86);
      for(const [x,z] of seats)shade(x,z,2.9,2.35);
    }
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
  if(id===0)return lakeAtrium(T,root);
  if(id===3)return suite(T,root,'kempinski');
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
  function rug(x,z,w,d,c=teal){
    b(x,.036,z,w,.017,d,dark);finish.carpet(x,z,w,d,c);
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
  const mist=id===1?buffetRoom({T,room,k,bright,glass,stand,seated,walkers,wall,table,seat,light,flowers,rug}):null;
  if(id===2){
    // 25 米池长，泳道浮球、下水扶手和池边休憩区。
    b(0,.04,19.71,25.53,.1,9.19,navy);
    b(0,.142,19.71,25.06,.056,8.79,'#1a91a9');
    for(let j=0;j<82;j++){
      const z=15.55+(j%18)*.453,x=10.53*Math.sin(j*5.86);
      b(x,.202,z,1.08+.75*Math.sin(j*3),.007,.029,j%3?'#66c8ca':'#abdedc',.047*Math.sin(j));
    }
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
    // 池面交给实游控制器，扶梯位置仅限制上岸落脚点。
    for(const z of [16.41,18.635,20.796,23.038])for(const x of [-11.227,11.227])b(x,.215,z,.12,.021,1.35,'#286885');
  }
  k.flush();bright.flush();
  const pane=glass.flush().children[0];
  Object.assign(pane.material,{transparent:true,opacity:.13,depthWrite:false});
  const details=lakeDetails(T,room,id); obstacles.push(...details.obstacles);
  const folk=makeFolk(T);
  if(stand.length)folk.crowd(room,stand);
  if(seated.length)folk.crowd(room,seated,'sit');
  const visitors=walkers.length?folk.crowd(room,walkers,'walk'):null;
  function tick(time){
    mist?.(time);details.tick(time);
    if(visitors)walkers.forEach(({x},i)=>{
      const u=(time*.11+i*.49)%2,forward=u<1;
      if(id===1){visitors.set(i,x,.04,-1.6+19.41*(forward?u:2-u),forward?0:Math.PI,1);return;}
      const z=9.28+(forward?u:2-u)*16.67;
      visitors.set(i,x,.04,z,(forward?0:Math.PI),1,Math.sin(time*8.9+i));
    });
  }
  return {room,obstacles,tick,water:details.water};
}
