import {gallery} from './hotel_gallery.js?v=1012';
import {innSuite} from './hotel_suite_craft.js?v=1012';
import {hotelStyle} from './kempinski_styles.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

const white='#fff7e5',light='#ffe4a9',bronze='#ab7039',gold='#e3ae65',ink='#282735',leaf='#358764',glass='#96d8e2',tau=Math.PI*2;
export const themes={
  westin:{dark:'#193750',accent:'#408faa',wall:'#cee0de',wood:'#95674b',pale:'#accbd0',apron:5,rate:398,suite:'云端客房',bar:'云上下午茶',food:[['黑巧慕斯',26,14],['蓝莓奶昔',18,11]]},
  lujianghotel:{dark:'#532324',accent:'#b3372a',wall:'#f1d6ab',wood:'#9a4f2b',pale:'#e1bc91',apron:7.5,rate:298,suite:'海韵客房',bar:'海韵茶座',food:[['花生汤与馅饼',16,16],['桂花乌龙茶',12,9]]},
  panji:{dark:'#422936',accent:'#995459',wall:'#efdcc2',wood:'#8e5238',pale:'#d1b28b',apron:4.8,rate:328,build:[2642.7,-4579.6,19.5,15.85,13],suite:'书香客房',bar:'书廊咖啡',food:[['拿铁与可颂',29,17],['柚香咖啡',16,9]]},
  sheraton:{dark:'#184945',accent:'#297960',wall:'#eeddb8',wood:'#956039',pale:'#bed1ad',apron:5,rate:368,build:[3503.5,-6063,10.8,26,20],suite:'花园客房',bar:'花园早餐吧',food:[['鲜虾面线糊',25,19],['芒果酸奶',16,11]]}
};

// 城市塔楼。只在首二层的实际空腔外落墙，纵横分格在四面连续。
export function tower(T,parent,site,th){
  const [,,w,d,floors]=th.build,lush=site.id==='sheraton',h=9.3+floors*3.52,
    k=fitout(T,parent,'塔楼 · '+site.short),lit=fitout(T,parent,'暖窗'),{box:b}=k;
  const stone=lush?'#d6c5ab':'#ebd5b8',pane=lush?'#406574':'#526678';
  for(const s of [-1,1])b(s*(w+9.58)/2,0,-d*.5,w-9.58,9.32,d,stone);
  if(d>15)b(0,0,-(d+15)/2,19.2,9.32,d-15,th.wood);
  b(0,9.3,-d*.5,w*2,h-9.3,d,pane);
  for(let side=0;side<4;side++){
    const a=side*Math.PI/2,m=side%2?d/2:w,v=side%2?w:d/2,N=Math.round(m/1.69),dw=m*2/N;
    const block=(x,y,z,width,ht,depth,col,k2=k)=>k2.box(x*Math.cos(a)+(v+z)*Math.sin(a),y,
      -d/2-x*Math.sin(a)+(v+z)*Math.cos(a),width,ht,depth,col,a);
    for(let j=0;j<=N;j++){
      const x=-m+j*dw;
      block(x,9.3,.09,lush?(j%3?.16:.58):.19,h-9.1,.36,stone);
      if(j===N)break;
      const q=x+dw/2;
      if(side||Math.abs(q)>9.6+dw/2){
        block(q,.36,.04,dw-.28,8.7,.22,pane);block(q,4.65,.18,dw,.34,.28,stone);
        block(q,.36,.18,.09,8.7,.19,th.dark);
      }
      block(q,9.4,.04,.075,h-9.52,.23,'#9ab6c1');
      for(let i=0;i<floors;i++){
        const y=9.3+i*3.52,n=(i*47+j*83+side*57+i*j*3)%103;
        if(n<49)block(q,y+.56,.04,dw-.44,2.4,.06,n<19?'#ffda89':n<35?'#ffe7b9':'#b8cfe8',lit);
      }
    }
    for(let j=0;j<=floors;j++){
      const wide=!j||j===floors||(!lush&&j%4===0);
      block(0,9.29+j*3.52,.09,2*m+.6,wide?.7:.46,wide?.65:.31,lush&&!wide?'#8fa7a7':stone);
      block(0,9.29+j*3.52+.45,.15,2*m+.5,.088,.38,bronze);
    }
  }
  b(0,h+.3,-d/2,2*w+.84,.56,d+1,stone);
  b(0,h+.8,-d/2,w*1.41,2,d*.58,th.dark);
  b(0,h+2.75,-d/2,w*1.48,.24,d*.63,gold);
  b(0,h-3.2,.51,14.6,3.28,.85,th.dark);
  k.sign(0,h-3,.96,14,2.86,site.name,th.dark,light,0,lush?'SHERATON   /   XIAMEN':'PANJI   /   XIAMEN');
  // 按原楼座的折线补齐磐基侧翼和喜来登后勤裙楼。
  const outline=lush?[[16.3,-6.4],[11.1,-6.3],[11.1,0],[-11.1,0],[-11.2,-31.6],[8.9,-31.6],[8.9,-25.3],[16.2,-25.3]]:
    [[14.8,-19],[34.9,-38.9],[24.4,-49.5],[39.1,-64.3],[64.3,-38.9],[25.2,0],[-25.2,0],[-25.3,-5.3],[-30.5,-5.3],[-30.4,-19.1]];
  const wing=lush?[[16.3,-6.4],[10.72,-6.32],[10.72,-25.92],[-11.15,-25.92],...outline.slice(4)]:
    [[-19.48,-15.84],[-19.48,-.06],...outline.slice(6),...outline.slice(0,6),[19.48,-.06],[19.48,-15.84]];
  const wingFloors=lush?4:11,wy=wingFloors*3.84;
  for(const tri of T.ShapeUtils.triangulateShape(wing.map(([x,z])=>new T.Vector2(x,z)),[])){
    const p=tri.map(i=>[wing[i][0],wy,wing[i][1]]);
    k.panel([...p,p[2]],'#b8afa1');
  }
  for(let j=0;j<wing.length;j++){
    const [x,z]=wing[j],[u,v]=wing[(j+1)%wing.length],length=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x);
    const X=(x+u)/2,Z=(z+v)/2,n=Math.ceil(length/3.43);
    b(X,-.2,Z,length+.16,wy+.21,.23,pane,a);
    for(let f=0;f<=wingFloors;f++)
      b(X,3.84*f-.18,Z,length+.35,f%3?.77:.97,f%3?.34:.61,stone,a);
    for(let i=0;i<n;i++){
      const t=i/n,m=t+.5/n;
      b(x+t*(u-x),0,z+t*(v-z),.23,wy,.37,stone,a);
      if(j<3)continue;
      for(let f=0;f<wingFloors;f++){
        const q=(i*33+j*13+f*19+i*f)%17;
        if(q<8)lit.box(x+m*(u-x),3.84*f+.95,z+m*(v-z),length/n-.36,2.49,.273,q<5?'#f8c98e':'#dbe5ea',a);
      }
    }
  }
  const wall=k.flush(),win=lit.flush();
  return {w,d,outline,tick(n){win.visible=n>.19;wall.children[0].material.color.setRGB(1-n*.82,1-n*.76,1-n*.61);}};
}
function glassFinish(k){
  const g=k.flush();Object.assign(g.children[0].material,{transparent:true,opacity:.22,depthWrite:false});
}
export function entrance(T,parent,s,th){
  const porch=new T.Group();parent.add(porch);porch.name='门廊 · '+s.short;
  const k=fitout(T,porch,'铜框与挑檐'),pane=fitout(T,porch,'玻璃'),{box:b,tube:t}=k;
  const {dark,accent,wall,wood,apron:L}=th,old=s.id==='lujianghotel',sky=s.id==='westin';
  b(0,-.24,L/2,10,.27,L,th.pale);
  b(0,-.26,L+.19,9.95,.18,.42,th.pale);
  for(let j=-5;j<=5;j++)b(j,.031,L/2,.018,.004,L,wood);
  for(let j=1;j<L;j++)b(0,.031,j,10,.004,.018,wood);
  b(0,0,L/2,4,.04,L,accent);
  for(const side of [-1,1]){
    b(side*1.88,.043,L/2,.043,.005,L,gold);
    for(const x of [2.1,4.32,6.85,9.48])b(side*x,0,0,.16,9.27,.24,dark);
    for(const y of [0,3.47,5.02,8.99])b(0,y,0,19.2,.25,.24,dark);
    pane.box(side*5.84,.12,0,7.45,4.98,.04,glass);
    const door=fitout(T,porch,'自动移门'),glassDoor=fitout(T,porch,'门扇玻璃');
    door.root.userData.slide=glassDoor.root.userData.slide=side;
    for(const x of [.03,2.04])door.box(side*x,0,.12,.071,3.51,.09,gold);
    for(const y of [.02,1.03,3.4])door.box(side*1.05,y,.12,2.1,.07,.09,dark);
    glassDoor.box(side*1.05,.1,.12,2.1,3.39,.03,glass);
    door.flush();glassFinish(glassDoor);
    if(!old){
      t(side*3.29,0,L-.82,.27,3.7,dark,18);
      for(const y of [.06,.26,3.44])t(side*3.29,y,L-.82,.31,.105,gold,18);
      k.plant(side*4.31,.04,L-.78,1.32);
    }
  }
  pane.box(0,5.2,0,19.2,4.09,.04,glass);
  b(0,3.54,old?.34:L/2,old?7:10.7,.37,old?.51:L,dark);
  b(0,3.87,old?.34:L/2,old?7:10.9,.08,old?.63:L+.07,gold);
  if(sky)for(let i=-5;i<5;i++){
    const a=i*1.03,z=L+.38*Math.cos(i*.59),b=a+1.04;
    k.panel([[a,3.97,0],[a,4.5+.5*Math.abs(i%2),z],[b,4.5+.5*Math.abs((i+1)%2),L+.38*Math.cos((i+1)*.59)],[b,3.97,0]],i%2?wall:th.pale);
  }
  if(!old)for(let i=-4;i<=4;i++)b(i,3.48,L/2,.064,.09,L-.22,light);
  const z=old?.72:L+.12;
  b(0,3.14,z,6.22,1.08,.23,dark);
  k.sign(0,3.23,z+.12,6,.91,s.name,dark,light,0,'H O T E L     /     X I A M E N');
  k.flush();return porch;
}

// 大堂与客房共用一套实尺家具。陈设写入批次时同步登记行走边界。
export function furnish(T,parent,s,th,h){
  const room=new T.Group();room.position.y=h;room.name=h?th.suite:s.short+' · 大堂';parent.add(room);
  const k=fitout(T,room,'室内精装'),{box:b,tube:t,beam,oval:o,turn,plant,sign,panel}=k;
  const {dark,wall,wood,pale,accent}=th,sky=s.id==='westin',old=s.id==='lujianghotel',library=s.id==='panji',garden=s.id==='sheraton';
  const H=h?4.08:5.16,obstacles=[],block=(x,z,w,d)=>obstacles.push([x,z,w/2+.24,d/2+.24]);
  const style=hotelStyle(k,th,s.id,!!h,H,block);
  b(0,-.15,-7.5,19.2,.18,15,wood);
  for(let j=0;j<12;j++)for(let i=0;i<12;i++)
    b(-8.8+1.6*i,.015,-.625-j*1.25,1.589,.027,1.239,style.floor(i,j));
  panel([[-9.6,H,-15],[9.6,H,-15],[9.6,H,0],[-9.6,H,0]],library?'#563343':old?'#e3b57d':sky?'#abc9d8':'#fde4b2');
  b(0,0,-14.94,19.22,H,.24,wood);
  for(const side of [-1,1]){
    b(side*9.55,0,-7.5,.17,H,15,wall);
    for(const y of [.03,H-.28])b(side*9.35,y,-7.5,.23,.21,15,dark);
    for(let i=0;i<6;i++){
      const z=-1.33-2.45*i;
      b(side*9.41,.15,z,.18,H-.26,.12,wood);
      b(side*9.29,1.75,z,.23,.84,.16,light);
      b(side*9.19,1.73,z,.06,.91,.057,bronze);
      for(const x of [3,7]){
        b(side*x,H-.099,z,.22,.11,.22,gold);
        b(side*x,H-.11,z,.16,.07,.16,white);
        panel([[side*x-.09,H-.12,z-.09],[side*x+.09,H-.12,z-.09],[side*x+.09,H-.12,z+.09],[side*x-.09,H-.12,z+.09]],light,1.21);
      }
    }
    for(const x of [2.6,7.58]){
      b(side*x,H-.22,-7.45,.15,.28,14.87,wood);
      b(side*x-.1,H-.15,-7.41,.083,.15,14.72,light);
    }
    // 客梯有黄铜嵌条及层显。
    b(side*1.64,0,-14.68,.26,3.43,.37,dark);
    b(side*.76,0,-14.75,1.5,2.81,.37,'#cbaa7d');
    b(side*.83,.19,-14.55,1.13,2.48,.05,'#d6b891');
    b(side*.86,.37,-14.51,.054,2.18,.063,gold);
    for(const y of [.08,2.57])b(side*.76,y,-14.51,1.45,.04,.05,bronze);
    b(side*1.65,1.2,-14.47,.12,.37,.08,gold);
    b(side*1.65,1.34,-14.42,.09,.08,.04,light);
  }
  b(0,2.74,-14.69,3.57,.74,.5,dark);
  sign(0,2.79,-14.41,3.3,.63,h?'酒店大堂  /  行政层':'客房  /  行政层',dark,light,0,'L I F T    ·    饮品工坊   /   礼物柜台');
  const mat=(x,z,w,d)=>{
    b(x,.043,z,w,.012,d,dark);
    b(x,.055,z,w-.15,.01,d-.15,gold);
    b(x,.065,z,w-.22,.01,d-.23,accent);
    for(const i of [-1,1])for(const j of [-1,1])
      b(x+i*(w/2-.41),.074,z+j*(d/2-.4),.29,.01,.29,pale,.785);
  };
  function pendant(x,z,y,r){
    t(x,y,z,.016,H-y,dark,6);
    turn(x,y,z,[[0,-r,bronze],[r*.44,-r,bronze],[r*.53,-r*.83,gold],[r,-r*.49,old?'#ed4b2c':light],
      [r,r*.48,old?'#fa9256':white,1.24],[r*.58,r*.8,light],[r*.36,r,gold],[0,r,dark]],12);
    if(old)t(x,y-r*1.76,z,.039,r*.82,gold,6);
  }
  function coffee(x,y,z){
    t(x,y,z,.128,.022,white);t(x,y+.022,z,.076,.11,white);t(x,y+.131,z,.067,.004,'#743c23');
    o(x+.077,y+.092,z,.033,.036,.02,gold);o(x-.023,y+.138,z,.028,.005,.035,'#ffe9bd');
  }
  function flowers(x,y,z,scale){
    const q=scale;
    turn(x,y,z,[[.11*q,0,dark],[.16*q,.14*q,accent],[.08*q,.25*q,accent],[.09*q,.29*q,gold]],11);
    for(let j=0;j<8;j++){
      const a=tau*j/8,u=x+.15*q*Math.sin(a),v=z+.15*q*Math.cos(a),wy=y+q*(.43+j%3*.065);
      beam(x,y+.21*q,z,u,wy,v,.01*q,leaf,5);
      o(u,wy,v,.088*q,.082*q,.088*q,j%3?'#fd9d8a':white,6);
      o(u,wy+.072*q,v,.04*q,.03*q,.04*q,gold,5);
    }
  }
  function sofa(x,z,w,side=1){
    if(style.seat(x,z,w,side))return;
    b(x,.088,z,w-.18,.15,.92,dark);
    b(x,.22,z,w,.21,1.07,accent);
    b(x,.29,z-.48*side,w,.72,.22,accent);
    const n=Math.round(w/.89);
    for(let j=0;j<n;j++){
      const u=x-w/2+(j+.5)*w/n;
      b(u,.407,z+.064*side,w/n-.02,.17,.91,pale);
      o(u,.84,z-.28*side,w/n*.52,.29,.15,pale);
    }
    for(const j of [-1,1]){
      b(x+j*(w*.5-.106),.29,z,.22,.47,1,accent);
      o(x+j*(w*.5-.47),.745,z+.02,.25,.24,.17,j<0?gold:white);
    }
    block(x,z,w,1.08);
  }
  function lounge(x,z){
    mat(x,z,5.34,4.44);
    sofa(x,z-1.43,3.46);
    if(!h)for(const j of [-1,1])sofa(x+j*1.06,z+1.47,1.39,-1);
    t(x,.09,z,.45,.32,wood,16);t(x,.39,z,.94,.064,gold,18,.67);
    t(x,.45,z,.94,.038,white,18,.67);flowers(x,.49,z,.91);
    coffee(x-.56,.49,z-.07);coffee(x+.57,.49,z+.05);
    block(x,z,1.87,1.26);
  }
  function screens(x,width,z,low,height,art=false){
    b(x,low,z,width,height,.16,dark);
    for(let j=0;j<=16;j++)b(x+(j/16-.5)*width,low,z+.1,.058,height,.09,wood);
    for(const side of [-1,1])b(x+side*width/2,low,z+.1,.12,height,.16,gold);
    if(art){
      b(x,low+.32,z+.14,width*.83,height-.58,.1,gold);
      b(x,low+.39,z+.2,width*.81,height-.72,.11,accent);
      // 海湾日落木镶画
      o(x-width*.17,low+height*.67,z+.29,.47,.47,.022,light,16);
      for(let j=0;j<20;j++){
        const dx=(j/19-.5)*width*.74;
        b(x+dx,low+.44,z+.34,width*.036,.24+Math.pow(Math.cos(j*.85),2)*.69,.03,j%2?wood:dark);
      }
      for(let j=0;j<6;j++)b(x,low+.57+.062*j,z+.37,width*.76,.033,.01,j%2?gold:wall);
    }
  }
  if(!h){
    style.lobby();
    // 展柜在电梯门楣以上净空内，避开客梯按钮。
    gallery(k,s.id,0,3.737,-14.70,.507);
    for(const j of [-1,1]){
      lounge(j*5.67,-4.4);
      plant(j*8.55,.08,-1.1,1.48);block(j*8.55,-1.1,1.32,1.32);
      if(library)for(let i=0;i<3;i++)pendant(j*(4.12+i*1.32),-10.91,3.12+.31*(i%2),.28);
      const x=j*5.81;
      screens(x,6.58,-14.55,.23,4.38);
      // 柜台分层台面、格栅踢脚。
      style.counter(x);
      block(x,-11.05,6.15,1.47);
      sign(x,.29,-10.207,2.5,.52,j<0?'前台接待':th.bar,dark,light,0,j<0?'RECEPTION':'LOUNGE');
      if(j<0){
        b(x,2.135,-13.59,5.81,1.18,.18,gold);
        sign(x,2.21,-13.49,5.67,1.02,s.name,dark,light,0,'X I A M E N    /    H O T E L');
        for(const d of [-1,1]){
          b(x+d*1.5,1.13,-11.08,.36,.034,.22,dark);
          b(x+d*1.5,1.16,-11.08,.071,.24,.06,dark);
          b(x+d*1.5,1.28,-11.08,.66,.39,.073,ink);
          b(x+d*1.5,1.3,-11.126,.61,.34,.022,glass);
          t(x+d*.98,1.13,-10.74,.13,.056,dark);o(x+d*.98,1.18,-10.74,.099,.088,.099,gold);
        }
        flowers(x,1.12,-11.1,1.25);
      }else{
        for(let j=0;j<3;j++){
          b(x,1.14+.81*j,-14.17,5.97,.1,.62,gold);
          for(let q=0;q<15;q++){
            const u=x+(.37*q-2.58),y=1.25+.81*j,col=[accent,gold,leaf,white,'#be5741'][(j*4+q)%5];
            if(library)b(u,y,-14.16,.32,.32+.06*((q+j)%5),.38,col);
            else turn(u,y,-14.17,[[.1,0,col],[.09,.29,col],[.046,.34,col],[.046,.43,col],[.055,.49,gold]],8);
          }
        }
        b(x+1.93,1.13,-11.08,1.36,.74,.78,dark);
        b(x+1.93,1.47,-10.6,1.19,.29,.28,'#92848a');
        for(let q=0;q<3;q++){
          const u=x+1.51+q*.41;
          t(u,1.87,-11.1,.147,.19,white);coffee(u,1.14,-10.59);
        }
        for(let q=0;q<4;q++){
          const u=x-2.38+q*.86;
          t(u,1.12,-11,.1,.17,gold);t(u,1.28,-11,.36,.04,white,16);
          for(let a=0;a<7;a++)o(u+.22*Math.sin(a*tau/7),1.39,-11+.22*Math.cos(a*tau/7),.09,.12,.084,[gold,'#db6a4c',white,wood][q]);
        }
      }
    }
    luggage(k,-8.03,-6.71,dark);block(-8.03,-6.71,1.49,.89);
    if(garden){
      for(const j of [-1,1])for(let n=0;n<6;n++)plant(j*8.86,.04,-9.92+n*.46,.89+.18*(n%4));
      for(const j of [-1,1])block(j*8.86,-8.8,1,3);
    }
    if(library){
      // 双层挑高书廊，每格独立置书、留空陈列摆件。
      for(let j=0;j<5;j++){
        b(8.94,.47+.67*j,-5.07,.75,.098,5.62,wood);
        for(let q=0;q<31;q++){
          const z=-7.67+q*.173;
          if(q%8===7)b(8.87,.51+.67*j,z,.74,.63,.05,gold);
          else b(8.91,.57+.67*j,z,.45,.33+.07*((j+q)%4),.145,[accent,dark,leaf,wall,bronze][(j*2+q)%5]);
        }
      }
      block(8.94,-5.07,.75,5.62);
    }
    if(sky){
      // 大堂飞鸟装置
      for(let j=0;j<13;j++){
        const x=4.11+.33*j,y=3.21+.46*Math.sin(j*.71),z=-5.73+1.26*Math.cos(j*.6);
        t(x,y,z,.006,H-y,bronze,4);
        for(const d of [-1,1])panel([[x,y,z-.23],[x+.34*d,y+.23,z-.12],[x+.53*d,y+.19,z+.21],[x,y,z+.07]],d<0?gold:white,1.09);
      }
    }
    if(old)for(const j of [-1,1])for(let n=0;n<4;n++)pendant(j*8.12,-2.36-2*n,3.26,.31);
    const folk=makeFolk(T);
    folk.crowd(room,[{x:-4.39,y:.05,z:-12.12,ry:0,v:3},{x:-7.3,y:.05,z:-12.12,ry:.26,v:6},{x:5.53,y:.05,z:-12.15,ry:-.4,v:4}]);
    for(const x of [-4.39,-7.3,5.53])block(x,-12.12,.5,.47);
  }else{
    lounge(-5.62,-4.33);
    if(old){
      // 茶海与盖碗、花格屏风
      b(-5.6,.485,-4.72,.79,.045,.35,wood);
      for(let j=0;j<5;j++){
        const q=-5.92+.158*j;t(q,.53,-4.72,.061,.077,white);t(q,.604,-4.72,.055,.018,accent);
      }
      for(let j=0;j<4;j++){
        const z=-3.1-j*1.37;
        b(-8.98,.07,z,.1,3.4,1.29,dark);b(-8.85,.28,z,.12,3.02,1.08,light);
        for(let n=0;n<7;n++)b(-8.72,.38+n*.436,z,.081,.056,1.23,wood);
        for(const v of [-.38,0,.38])b(-8.72,.31,z+v,.084,2.98,.06,wood);
      }
      block(-8.91,-5.13,.31,5.42);
    }
    if(garden){
      // 落地窗内侧小花园，保留两侧通道。
      b(-5.32,.06,-.88,4.36,.33,.83,wood);
      for(let j=0;j<7;j++)plant(-7.1+.58*j,.39,-.88,.51+.18*(j%3));
      block(-5.32,-.88,4.36,.85);
    }
    if(library){
      b(-8.99,.07,-4.41,.73,3.22,4.71,dark);
      for(let j=0;j<5;j++){
        b(-8.72,.41+j*.54,-4.41,.69,.062,4.69,wood);
        for(let q=0;q<28;q++)b(-8.62,.48+j*.54,-6.59+q*.16,.33,.27+.05*((j+q)%4),.148,[accent,gold,leaf,white][(j+q)%4]);
      }
      block(-8.85,-4.41,1,4.7);
    }
    if(sky){
      // 窗边观景镜
      for(let a=0;a<tau-.1;a+=tau/3)beam(-3.1+.58*Math.sin(a),.06,-1.38+.58*Math.cos(a),-3.1,1.23,-1.38,.031,bronze);
      beam(-3.16,1.11,-1.74,-2.88,1.48,-.85,.125,ink,12);
      beam(-2.88,1.48,-.85,-2.83,1.541,-.69,.151,gold,12);
      block(-3.1,-1.38,1.16,1.16);
    }
    // 窗边书桌、阅读灯、平板及书刊
    b(5.72,.79,-2,4.33,.09,1.12,wood);
    for(const j of [-1,1])b(5.72+j*1.99,.04,-2,.12,.78,1,dark);
    block(5.72,-2,4.34,1.2);
    b(5.72,.89,-2,.67,.04,.41,ink);b(5.72,.93,-1.8,.67,.42,.035,ink);
    b(5.72,.95,-1.824,.62,.37,.019,glass);
    for(let i=0;i<4;i++)b(7.06,.89+i*.06,-2,.45,.054,.31,i%2?white:accent,i*.1);
    coffee(4.89,.88,-2);pendant(4.21,-2,2.32,.29);
    sofa(5.69,-3.24,1.36);
    for(const j of [-1,1]){
      for(let i=0;i<8;i++)t(j*(7.61+i*.223),.06,-.42+.066*(i%2),.153,H-.15,i%2?pale:accent,7);
      plant(j*8.56,.06,-1.65,1.2);block(j*8.56,-1.65,1,1);
    }
    // 软包床头、分层床品、床尾凳及两侧壁灯
    const cx=5.67;
    style.suiteDecor(cx);
    b(cx,.17,-13.53,4.29,1.61,.32,wood);
    if(!library)for(let i=-4;i<=4;i++)b(cx+i*.443,.31,-13.29,.429,1.42,.28,pale);
    mat(cx,-10.29,6.1,6.89);
    b(cx,.1,-11.38,3.89,.34,3.84,dark);
    b(cx,.43,-11.38,3.78,.33,3.81,white);
    b(cx,.71,-10.94,3.87,.22,3.13,'#fff1da');
    for(const j of [-1,1]){
      const u=cx+j*2.54;
      b(u,.1,-12.78,1,.76,1.11,wood);
      for(const y of [.19,.53]){
        b(u,y,-12.19,.91,.24,.07,dark);b(u,y+.13,-12.12,.26,.05,.08,gold);
      }
      block(u,-12.75,1.08,1.15);
    }
    b(cx,.93,-10.12,3.9,.065,.81,accent);
    for(const j of [-1,1])b(cx,1,-10.12+j*.26,3.9,.01,.038,gold);
    block(cx,-10.89,4.04,5.18);
    // 卫浴分区留入门间隙
    b(-2.19,.04,-11.18,.15,H,7.23,wood);block(-2.19,-11.18,.16,7.23);
    screens(-7.13,4.53,-7.65,.05,3.85,true);block(-7.13,-7.65,4.53,.43);
    b(-5.85,.052,-11.34,7.02,.07,6.89,pale);
    turn(-6.85,.13,-12.44,[[1.44,0,'#84756e'],[1.55,.46,white],[1.65,.71,white],[1.42,.71,'#e6e9df'],[1.28,.39,glass],[0,.39,glass]],24,.6);
    t(-8.69,.13,-12.43,.051,1.15,gold);
    beam(-8.69,1.28,-12.43,-8.13,1.28,-12.43,.06,gold);
    block(-6.85,-12.44,3.37,2.1);
    b(-3.53,.13,-14,.95,.85,1.42,wood);b(-3.53,.94,-14,1.53,.12,1.48,white);
    t(-3.53,1.06,-13.89,.42,.18,white,16,.84);
    b(-3.53,1.17,-14.52,1.58,2.01,.16,gold);
    b(-3.53,1.24,-14.42,1.43,1.87,.076,glass);
    block(-3.53,-14,1.56,1.46);
    plant(-8.41,.13,-9.25,1.51);block(-8.41,-9.25,1.28,1.28);
    const exhibit=fitout(T,room,s.short+' · 玄关壁龛');
    exhibit.root.position.set(-1.894,0,-4.85);exhibit.root.rotation.y=Math.PI/2;
    gallery(exhibit,s.id,0,1.282,0,.572);exhibit.flush();
    innSuite(k,th,s.id,block,T,room);
  }
  k.flush();
  return {room,obstacles};
}

// 黄铜行李车的车架用管材放样，弧顶、行李牌与万向轮分别建模。
export function luggage(k,x,z,c='#356279'){
  const {box:b,tube:t,beam,oval:o}=k;
  for(const d of [-1,1]){
    for(const s of [-1,1]){
      const u=x+.53*d,v=z+s*.255;
      o(u,.16,v,.091,.102,.052,ink,8);b(u,.18,v,.058,.14,.071,gold);
    }
    for(const s of [-1,1])beam(x+.63*d,.33,z+.317*s,x+.62*d,1.69,z+.09*s,.032,gold);
  }
  b(x,.27,z,1.41,.071,.77,bronze);b(x,.34,z,1.39,.06,.76,'#862f40');
  for(const s of [-1,1])for(let j=0;j<12;j++){
    const point=i=>[x+.617*Math.cos(Math.PI*i/12),1.69+.425*Math.sin(Math.PI*i/12),z+s*.09];
    beam(...point(j),...point(j+1),.031,gold,6);
  }
  t(x,2.07,z,.061,.14,bronze);o(x,2.21,z,.074,.08,.074,light);
  for(const [u,w,h,col] of [[-.354,.54,.79,c],[.265,.57,.61,'#b96c3f']]){
    b(x+u,.41,z,w,h,.447,col);
    for(const d of [-1,1]){
      b(x+u+d*w*.28,.406,z,.042,h+.009,.456,d<0?gold:bronze);
      t(x+u+d*.097,.41+h,z,.018,.09,bronze,6);
      b(x+u+d*w*.28,.41+h*.67,z+.233,.061,.074,.017,light);
    }
    b(x+u,.49+h,z,.232,.033,.05,ink);
    b(x+u+.051,.41+h*.65,z+.238,.116,.177,.02,white,.1);
  }
}
