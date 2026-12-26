import {ruby} from './ruby_hall.js?v=1012';
// 红楼二、四层和蓝楼一、二层，所有坐标以二期圆楼为原点。蓝楼影厅跨层，顶层不另铺地坪。
import {fitout} from './arcade_kit.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {kiosk} from './sm_kiosk.js?v=1012';
import {MENUS} from './mall_act.js?v=1012';
const ink='#233352',latte='#efd0a8',cream='#fff1d8',gold='#de9b49',red='#ac3934',blue='#256395',wood='#88513c';
export function wings(ctx,host,base,LV,Y0,toL){
  const T=ctx.THREE,spots=[],levels=[];
  function level(k,title,color,extent){
    const [x0,x1,z0,z1]=extent,y=LV[k],q=fitout(T,host,title,base),people=[],obs=[],rooms=[],X=(x0+x1)/2,Z=(z0+z1)/2;
    const box=(x,h,z,w,H,d,col,a=0)=>q.box(x,y+h,z,w,H,d,col,a);
    const sign=(x,h,z,w,H,t,a=0,c=color,sub='')=>q.sign(x,y+h,z,w,H,t,c,cream,a,sub);
    const solid=(x,z,w,d)=>obs.push([x,z,w/2+.22,d/2+.22]);
    const floor=(a,b,c,d)=>rooms.push([a,b,c,d]);
    const tree=(x,z,s)=>{q.plant(x,y,z,s);solid(x,z,.88*s,.88*s);};
    function wall(x,z,w,d){
      box(x,0,z,w,4.15,d,'#e5c6a7');box(x,0,z,w+.04,.26,d+.04,color);box(x,3.54,z,w+.048,.42,d+.048,wood);
      box(x,3.46,z,w+.07,.068,d+.07,'#ffdb8a');
    }
    function shell(limit=z1){
      const z1a=limit;
      const w=x1-x0,d=z1a-z0,Z=(z0+z1a)/2;
      floor(x0+.28,x1-.28,z0+.28,z1-.28);
      box(X,-.18,Z,w,.18,d,'#eddbc5');
      q.panel([[x0,y+4,z0],[x1,y+4,z0],[x1,y+4,z1a],[x0,y+4,z1a]],cream);
      for(let a=x0+1;a<x1;a+=2)box(a,.001,Z,.02,.003,d,'#bdaf9d');
      for(let a=z0+1;a<z1a;a+=2)box(X,.001,a,w,.003,.022,'#bdaf9d');
      for(let a=x0+1.7;a<x1;a+=4.2){
        box(a,3.86,Z,.31,.14,d,wood);box(a,3.815,Z,.155,.06,d,'#fffae1');
      }
    }
    function trim(x,z,w,d){
      box(x,.006,z,w,.008,d,color);
      box(x,.015,z,w-.12,.005,d-.12,'#ffe3a7');
      box(x,.02,z,w-.18,.004,d-.18,'#e8d1b5');
    }
    function bay(x,z,nx,nz,n,series,label){
      const F={ox:x,oz:z,tx:-nz,tz:nx,nx,nz},a=Math.atan2(-nx,-nz);
      const at=(u,v)=>[x+nx*v-nz*u,z+nz*v+nx*u];
      kiosk(q,spots,people,'isle_'+spots.length,n,series,F,y,8.74,4.3,label);
      const [u,v]=at(0,-.18),[a1,a2]=at(0,2.21);
      box(a1,3.03,a2,8.81,.96,4.74,color,a);
      box(a1,2.994,a2,8.78,.042,4.72,'#fff9d6',a);
      sign(u,3.17,v,6.2,.63,spots.at(-1).shop.name,a,color,'SM  /  '+title+'     L'+(k+1));
      function block(U,V,W,D){solid(...at(U,V),nz?W:D,nz?D:W);}
      block(0,4.39,8.8,1.3);
      const [r,t]=at(0,4.59);box(r,0,t,8.82,3.08,.33,wood,a);
      for(const s of [-1,1]){
        block(s*4.22,2.21,.42,4.77);block(s*2.45,1.49,2.77,1.2);
        const [X,Z]=at(4.21*s,2.24);box(X,0,Z,.415,3.24,4.6,wood,a);
      }
    }
    function tables(x,z,N,rot=false){
      for(let i=0;i<N;i++){
        const a=(i-(N-1)/2)*3.35,A=x+(rot?0:a),B=z+(rot?a:0);
        q.tube(A,y,B,.31,.072,ink);q.tube(A,y,B,.087,.725,wood);
        q.tube(A,y+.71,B,.607,.072,'#cf9153',14);
        q.latte(A,y+.788,B);q.tea(A+.28,y+.788,B+.19,i%3);
        for(const s of [-1,1]){
          const u=A+(rot?s*.92:0),v=B+(rot?0:s*.92);
          q.tube(u,y,v,.178,.39,ink,8);
          q.tube(u,y+.39,v,.346,.11,color,9);
          box(u+(rot?s*.29:0),.45,v+(rot?0:s*.29),rot?.13:.68,.555,rot?.68:.13,color);
        }
        solid(A,B,rot?2.64:1.32,rot?1.32:2.64);
      }
    }
    function salon(x,z,rot=false){
      for(let i=-1;i<=1;i++){
        const a=x+(rot?0:i*2.3),b=z+(rot?i*2.3:0);
        if(i===0)q.bench(a,y,b,3,rot?Math.PI/2:0,wood);else tree(a,b,1.32);
      }
      solid(x,z,rot?.81:3.2,rot?3.2:.81);
    }
    // 吊挂装置和包座。以圆形基座压住落地构件，给四面留通道。
    function atrium(x,z,s){
      solid(x,z,4.36*s,4.36*s);
      q.turn(x,y,z,[[2.2*s,0,wood],[2.13*s,.4,color],[2.19*s,.47,cream],[1.6*s,.48,latte],[1.6*s,.75,latte],[0,.75,'#509ba0']],32);
      q.turn(x,y+.75,z,[[.8*s,0,gold],[.5*s,.17,cream],[.17*s,2.03,gold],[.43*s,2.15,cream],[0,2.19,gold]],16);
      for(let i=0;i<18;i++){
        const a=i*2.4,H=1.16+i*.138,u=x+Math.sin(a)*1.17*s,v=z+Math.cos(a)*1.17*s;
        q.tube(u,y+H,v,.012,4-H,gold,5);
        q.oval(u,y+H,v,.21,.22,.21,[color,'#ef9e37','#fffae3','#d75e48'][i%4],7);
      }
    }
    function canopy(x,z,label,w=4.6,a=0){
      box(x,2.68,z,w,.66,.18,ink,a);
      for(const i of [-1,1])q.tube(x+i*w*.39*Math.cos(a),y+3.34,z-i*w*.39*Math.sin(a),.03,.66,gold,6);
      for(const i of [-1,1])sign(x+.112*i*Math.sin(a),2.72,z+.112*i*Math.cos(a),w-.12,.57,label,i<0?a+Math.PI:a,ink);
    }
    function finish(){
      q.flush();
      makeFolk(T).crowd(q.root,people);
      levels.push({y,rooms,obs,root:q.root,extent});
    }
    return {box,sign,solid,floor,tree,wall,shell,trim,bay,tables,salon,atrium,canopy,finish,q,people,y};
  }
  // 一层蓝楼门厅利用旧地面，北厅接出餐饮区。
  {
    const {box,sign,solid,floor,wall,shell,trim,bay,tables,salon,atrium,canopy,finish,q,y,people}=level(0,'蓝宝石 · 食集',blue,[-15.5,39.6,-100,-71.99]);
    shell();wall(-15.5,-86,.15,28);wall(39.6,-86,.15,28);wall(12,-100,55.1,.19);
    floor(.42,9.58,-73,-71);
    trim(12,-83,52,11);canopy(5,-73.1,'海岸食集   ·   L1');
    for(let i=0;i<6;i++)bay(-10.07+8.85*i,-95,0,-1,[0,3,7,8,12,14][i],3);
    for(let i=0;i<3;i++)tables(-6.5+i*18.5,-86,4);
    salon(-4,-79);salon(25,-79);atrium(11,-79,.84);
    for(const i of [-1,1]){
      const x=i<0?-.98:28;
      trim(x,-55,6.94,8.03);tables(x,-54.52,2);
      for(const z of [-64,-50])salon(x,z);
    }
    trim(15,-57,10.85,10.85);atrium(15,-57,1.22);
    canopy(5,-47.8,'黄宝石   ·   中庭');canopy(33,-52,'蓝楼   ·   迎宾厅',5,Math.PI/2);
    // 木饰面服务岛和双屏导览
    box(-8,.01,-61,5.8,1.02,1.08,blue);box(-8,1.03,-61,6,.081,1.25,cream);
    sign(-8,.3,-60.44,3.9,.51,'服务台  INFORMATION');solid(-8,-61,6,1.22);
    for(const i of [-1,1]){
      const x=-8+i*1.47;
      box(x,1.1,-61,.093,.4,.083,ink);box(x,1.34,-61,.76,.45,.08,ink);
      sign(x,1.386,-60.956,.69,.34,'SM',0,blue);
      people.push({x,z:-62.1,y,v:3+i});
    }
    for(const z of [-69,-65.8,-62.6,-59.4]){
      q.plant(38.6,y,z,1.32);solid(38.6,z,1.17,1.17);
    }
    for(const x of [-9.5,-2,12.1,19.8,27.5,35.2]){
      for(const d of [-1,1]){
        const a=x+d*2.71;
        box(a,.02,-71.68,.24,4.02,.24,wood);
        box(a,.02,-71.526,.091,4.02,.086,gold);
      }
    }
    for(const z of [-68,-64,-48]){
      box(11,3.96,z,52,.17,.47,wood);box(11,3.89,z,52,.087,.26,'#ffdc86');
    }
    finish();
  }
  {
    const {wall,floor,shell,trim,bay,tables,salon,atrium,canopy,finish,tree}=level(1,'蓝宝石 · 天桥', '#275073',[-15.6,39.8,-99,-45.7]);
    shell();wall(12.1,-99,55.4,.18);
    wall(-15.6,-85.22,.19,27.56);wall(-15.6,-56.95,.19,22.5);
    wall(39.8,-81.65,.19,34.7);wall(39.8,-52.62,.19,13.84);
    wall(-6.48,-45.7,18.24,.19);wall(23.6,-45.7,32.4,.19);
    floor(-15.8,-14.8,-71.3,-68.3);floor(38.6,40.55,-63.95,-59.8);floor(2.93,7.07,-47.81,-45.38);
    trim(13,-68,51,14.3);trim(10,-84,47,12);
    for(let i=0;i<6;i++)bay(-10.07+8.85*i,-94,0,-1,[1,2,4,5,6,9][i],3);
    for(let i=0;i<3;i++)bay(14+8.85*i,-50.67,0,1,[10,11,15][i],3);
    bay(-6.1,-50.67,0,1,16,3);
    for(const x of [-8,3,20,31]){
      salon(x,-66.7);tables(x,-83,2);
      tree(x,-75,1.84);
    }
    atrium(11.5,-77,1.6);
    canopy(37,-61.9,'天桥  ·  前往一期',4.2,Math.PI/2);canopy(5,-47.2,'黄宝石  ·  扶梯');
    canopy(-12,-69.8,'直梯  ·  万达影城',4.2,Math.PI/2);finish();
  }
  // 一楼红楼小巷。替换单调白墙，通道尽头接市集。
  {
    const {wall,floor,shell,box,sign,trim,bay,tables,salon,atrium,canopy,finish,q,y,tree}=level(0,'红宝石 · 花园',red,[-88.6,-62.09,-41.76,-3]);
    shell();floor(-77.6,-71.4,-4,-2.5);
    wall(-88.6,-22.38,.16,38.76);wall(-75.35,-41.76,26.5,.12);
    trim(-75,-22,10,35);
    bay(-83.5,-34,-1,0,13,3);bay(-83.5,-21,-1,0,2,4);
    bay(-67.1,-34,1,0,5,4);bay(-67.1,-21,1,0,7,4);
    salon(-83,-9,true);tables(-68,-9,2,true);
    atrium(-75,-28,.77);canopy(-74.6,-4.08,'红楼  ·  花园小街');
    for(const x of [-61.63,-56.39]){
      for(const [z,d] of [[-30,13.7],[-10.5,14.4]]){
        box(x,.04,z,.39,.66,d,wood);box(x,.7,z,.41,.074,d,gold);
      }
      for(const z of [-35,-27,-16,-7]){
        box(x,.71,z,.44,3.4,.33,wood);q.tube(x,y+2.17,z,.23,.67,'#ffda86',10);
      }
    }
    for(const z of [-39,-31,-23,-15,-7]){
      box(-59,3.94,z,6,.14,.23,wood);
      for(const x of [-60.22,-57.78]){
        q.tube(x,y+3.5,z,.023,.51,gold);q.oval(x,y+3.4,z,.25,.172,.25,'#ffeabe',9);
      }
    }
    for(const x of [-60.6,-57.4]){box(x,.008,-19,.17,.008,40,red);box(x,3.87,-19,.24,.19,41,gold);}
    canopy(-59,-35,'L1—L4   直达电梯',3.8);canopy(-59,-8,'展车 / 红扶梯   前方左转',4.5);
    for(const x of [-82,-68])tree(x,-1.95,1.46);
    finish();
  }
  // 楼上按数个相连的厅布置。中轴和电梯正对的纵向通道保持畅通。
  for(const k of [1,3]){
    const art=k===1,title=art?'红宝石 · 潮流馆':'红宝石 · 阅享馆',tone=art?'#b14942':'#2d5c53';
    const {box,sign,solid,floor,tree,wall,shell,trim,bay,tables,salon,atrium,canopy,finish,q,y,people}=level(k,title,tone,[-88.28,-55.62,-41.8,82.4]);
    shell(ruby?-1.49:82.4);floor(-61.68,-56.32,-42,-40.7);
    wall(-75.14,-41.8,26.28,.17);wall(-72,82.4,32.66,.17);
    wall(-88.28,20.3,.21,124.2);wall(-55.62,20.3,.21,124.2);
    // 把展台、包座、茶桌和展墙交替，长廊一侧留出完整的视线。
    for(let i=0;i<(ruby?1:3);i++){
      const z=-22+41*i;
      trim(-72,z,19,37.7);
      const j=art?[1,6,9][i]:[4,11,12][i];
      bay(-83.26,z-11,-1,0,j,4);
      bay(-83.26,z+1,-1,0,art?[15,16,10][i]:[3,0,8][i],4);
      for(const x of [-82.5,-62.9]){
        tree(x,z+8,1.9);tree(x,z+16,1.9);
        salon(x,z+12,true);
      }
      canopy(-72,z-16,['电梯厅','中央广场','休闲区'][i]+'    /    L'+(k+1),6);
      if(i===1)atrium(-72,z,1.69);else salon(-72,z);
      tables(-72,z+12,3);
      for(const x of [-77,-67]){
        box(x,.05,z-6,.72,3.86,.72,wood);solid(x,z-6,.7,.7);
        for(let j=0;j<4;j++)box(x,3.08+j*.2,z-6,.84+j*.16,.13,.84+j*.16,j%2?wood:gold);
        sign(x,1.54,z-5.62,.67,.45,'L'+(k+1));
      }
      // 一面通长的展示墙，潮流馆放包袋和陈列柜，阅享馆放书籍和陶器。
      box(-56.09,.01,z,.81,3.71,39.42,'#ba8156');solid(-56.09,z,.87,39.42);
      for(let u=-3;u<=3;u++){
        const Z=z+u*5.45;
        box(-56.58,.17,Z,.32,2.61,5.12,'#ffe5ba');
        for(let d=-2;d<2;d++){
          const h=1.46+d*.575;
          box(-56.92,h,Z,.45,.08,4.96,wood);
          for(let j=-4;j<=4;j++){
            const c=[ink,red,blue,'#54836b',gold,cream][(u+15+j+d)%6];
            if(art){
              box(-56.99,h+.08,Z+j*.51,.24,.27,.35,c);
              q.beam(-57,h+.4,Z+j*.51-.085,-57,h+.4,Z+j*.51+.085,.037,gold,5);
            }else for(let l=-1;l<=1;l++)box(-56.99,h+.08,Z+j*.51+l*.143,.277,.29+(j+5+l)%3*.06,.116,l===0?wood:c);
          }
        }
        sign(-56.6,2.98,Z,4.3,.54,art?['旅行箱包','潮流配件','服饰精选'][(u+3)%3]:['厦门影集','生活美学','岛屿文学'][(u+3)%3],-Math.PI/2);
      }
      for(const x of [-63.24,-70.13])people.push({x,y,z:z-7+i*2,ry:Math.PI*.57,v:i*3+Number(x<-65)});
    }
    if(ruby){
      for(let j=0;j<9;j++)for(const sd of [-1,1]){
        const x=sd>0?-60.86:-83.13,z=3.22+j*9.26;
        const label=art
          ?sd<0?['安踏','运动生活','adidas','玩偶工房','花艺','山海茶社','童趣','COFFEE','旅行影像']
                 :['山系户外','滑板少年','跑步装备','玩具研究所','一朵花','南柚饮品','儿童户外','海盐咖啡','音响体验']
          :sd<0?['LIFE','鹭岛读物','香氛','运动美学','花间','童装','FILA','海洋书屋','手作瓷器']
                 :['瓷器生活','画册书店','香水实验室','NIKE','花礼','小小运动员','瑜伽服饰','旅行书店','瓷艺馆'];
        const id=art?[1,15,1,5,2,8,15,0,9]:[10,4,6,1,13,15,1,11,10];
        const n=(j+(sd>0?3:0))%9;
        bay(x,z,sd,0,id[n],art?3:4,label[n]);
        const bg=['#443631','#254284','#312e2e','#956550','#7d8876','#6a3933','#24252b','#4b6a59','#734a44'][n];
        for(const dz of [-4.45,4.45]){
          box(x+sd*.23,.02,z+dz,.73,4.08,.36,'#cbc6c5');
          box(x-sd*.19,.02,z+dz,.075,4.08,.116,'#dfc38a');
        }
        const a=-sd*Math.PI*.5;
        box(x-sd*.12,3.045,z,.24,.979,8.94,bg);
        q.sign(x-sd*.25,y+3.072,z,8.79,.866,label[n],bg,'#fff6ef',a);
        for(let t=-5;t<=5;t++)box(x-sd*.18,2.96,z+t*.74,.25,.06,.15,'#fff7d7');
      }
    }
    finish();
  }
  {
    const {box,sign,solid,tree,salon,finish,q,y}=level(2,'红宝石 · 餐饮',red,[-62,-56,-42,78]);
    for(let i=0;i<12;i++){
      const z=-35+i*9.77;
      if(Math.abs(z+20.5)<5)continue;
      box(-59,2.94,z,5.97,.161,.31,wood);
      box(-57,.02,z,1.24,.53,.74,wood);solid(-57,z,1.25,.76);
      q.plant(-57,y+.55,z,.81);
      for(const x of [-57.29,-60.71]){
        q.tube(x,y+2.63,z,.031,.42,gold,6);q.oval(x,y+2.53,z,.33,.24,.33,'#db422b',9);
        q.tube(x,y+2.14,z,.037,.21,gold,6);
      }
    }
    for(const x of [-61.19,-56.81])box(x,.011,17,.178,.01,118,'#bd8152');
    finish();
  }
  // 进出蓝楼的玻璃连廊，桥内侧包木饰面，桥外仍可透过玻璃看城市。
  for(let k=0;k<4;k++){
    const {box,sign,finish,q,y}=level(k,'黄宝石 · 直梯厅',ink,[-22,11,-46,6]);
    const face=Math.PI/2;
    for(const z of [-4.12,-3.36,-.7,.7,3.36,4.12]){
      box(-16.32,.03,z,.16,4.41,.156,wood);
      box(-16.21,.05,z,.062,4.36,.032,gold);
    }
    box(-16.32,3.46,0,.19,1,8.54,ink);
    box(-16.19,3.46,0,.093,.055,8.58,'#ffce7c');
    sign(-16.18,3.61,0,7.3,.68,'L'+(k+1)+'    黄宝石    ·    直达电梯',face,ink);
    if(k<3){
      for(let i=0;i<(k===0?3:6);i++){
        const z=-29.2-2.89*i;
        for(const d of [-1,1]){
          box(5+d*2.226,.072,z,.119,.817,2.92,k%2?ink:blue);
          box(5+d*2.165,.87,z,.122,.062,2.91,gold);
          box(5+d*2.236,.08,z,.11,3.046,.103,wood);
        }
        box(5,3.048,z,4.49,.091,.148,wood);box(5,3.0,z,3.76,.07,.064,'#fff1c1');
      }
      sign(5,2.52,-32,3.61,.47,['广场出口   ·   蓝宝石','天桥   ·   前往一期','影城   ·   电玩城'][k]);
      box(5,2.50,-32.08,3.64,.52,.115,ink);
      for(const x of [3.54,6.46])q.tube(x,y+2.97,-32.08,.016,.55,gold);
    }
    finish();
  }
  function update(){
    const c=ctx.camera.position,[x,z]=toL(c.x,c.z);
    for(const L of levels){
      const [a,b,c0,d]=L.extent;
      L.root.visible=(ruby&&L.root.name.startsWith('红宝石')&&z>-15&&x<-44||Math.abs(c.y-Y0-L.y-1.94)<3.66) && x>a-54&&x<b+54&&z>c0-54&&z<d+54;
    }
  }
  const has=(L,x,z)=>L.rooms.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  return {spots,update,
    heights(x,z,out){for(const L of levels)if(has(L,x,z)&&!(ruby&&L.root.name.startsWith('红宝石')&&z>11&&z<70&&x>-77&&x<-66.6))out.push(Y0+L.y);},
    block(x,z,h){
      let own=false;
      for(const L of levels)if(Math.abs(h-L.y)<1.6){
        if(L.obs.some(([a,b,u,v])=>Math.abs(a-x)<u&&Math.abs(b-z)<v))return true;
        if(has(L,x,z))own=true;
      }
      return own?false:null;
    }};
}

// 圆楼电梯旁的店，局部 +z 朝店里。实体货架、过道和收银台与原店铺同一地面。
export function toyRoom(T,parent,base,S,F,y,obs,actions){
  const {nx,nz,tx,tz,ox,oz}=F;
  const m=base.clone().multiply(new T.Matrix4().set(tx,0,nx,ox,0,1,0,y,tz,0,nz,oz,0,0,0,1));
  const q=fitout(T,parent,S.name,m),{box:b,oval:o,tube:t,sign}=q;
  const cols=['#ef5350','#ffc44b','#5caaa1','#548dce','#e882b7','#ee8434'];
  const block=(x,z,w,d)=>obs(F,x-w/2-.18,x+w/2+.18,z-d/2-.18,z+d/2+.18,y);
  const teddy=(x,h,z,s,c)=>{
    o(x,h+.28*s,z,.22*s,.25*s,.18*s,c,6);
    o(x,h+.51*s,z,.255*s,.223*s,.206*s,c,7);
    for(let i of [-1,1]){
      o(x+.18*s*i,h+.689*s,z,.108*s,.117*s,.084*s,c,6);
      o(x+.24*s*i,h+.315*s,z,.082*s,.108*s,.105*s,c,6);
      o(x+.106*s*i,h+.538*s,z-.2*s,.03*s,.039*s,.03*s,ink,6);
      o(x+.165*s*i,h+.095*s,z-.099*s,.112*s,.101*s,.156*s,c,6);
    }
    o(x,h+.438*s,z-.175*s,.121*s,.082*s,.105*s,cream,7);
    o(x,h+.48*s,z-.272*s,.04*s,.032*s,.039*s,ink,5);
  };
  for(const s of [-1,1]){
    const x=3.92*s;
    b(x,0,5.58,.8,2.85,10.56,blue);block(x,5.58,.84,10.57);
    for(let j=0;j<5;j++){
      const h=.14+j*.525;
      b(x,h,5.56,1,.069,10.68,cream);
      for(let i=0;i<18;i++){
        const z=.73+.564*i;
        b(s*3.61,h+.075,z,.27,.408,.509,cols[(i+j)%6]);
        b(s*3.46,h+.105,z,.04,.235,.399,'#fff4d4');
        b(s*3.429,h+.138,z,.035,.144,.292,cols[(j+i*2)%6]);
      }
    }
    b(s*2.27,.015,5.38,1.31,.54,4.75,red);block(s*2.27,5.38,1.31,4.76);
    for(let j=0;j<3;j++){
      const h=.55+.412*j;
      b(s*2.27,h,5.38,1.37-.37*j,.06,4.81,latte);
      for(let n=0;n<8;n++){
        const z=3.44+n*.55;
        if(j===2)teddy(s*2.27,h+.06,z,.686,cols[(n+j)%6]);
        else b(s*(2.8-j*.2),h+.06,z,.237,.242,.439,cols[(j+n+2)%6]);
      }
    }
    t(s*2.53,0,1.51,.81,.39,blue,20);t(s*2.53,.39,1.51,.86,.11,gold,20);
    teddy(s*2.53,.52,1.51,2.6,s<0?'#d29153':'#f08091');block(s*2.53,1.51,1.71,1.71);
    for(let n=0;n<6;n++)t(s*1.8,3.96,1+n*1.75,.32,.22,cols[n],12);
  }
  for(let i=-6;i<=6;i++){
    const x=i*.588;
    b(x,.047,10.76,.576,3.48,.31,cols[(i+6)%6]);
    if(i%2===0&&i!==0)teddy(x*.88,.98,10.18,.78,'#f7d499');
  }
  b(0,.872,10.22,7.46,.11,.61,cream);
  sign(0,2.2,10.49,6.28,.94,'玩具反斗城',blue,cream,Math.PI);
  b(0,.004,9.167,4.36,.908,.971,blue);b(0,.91,9.167,4.51,.086,1.08,cream);
  b(1.42,1,9.08,.78,.41,.11,ink);block(0,9.16,4.51,1.12);
  for(let i=0;i<6;i++)b(i*.521-1.46,.15,8.66,.452,.59,.089,cols[i]);
  for(let i=0;i<6;i++)t(0,.021,i*1.32+1.15,.55,.011,cols[i],15);
  q.flush();makeFolk(T).crowd(q.root,[{x:.2,y:0,z:10.03,ry:Math.PI,v:4}]);
  MENUS[S.id]={title:S.name,items:['软糖小熊','鹭岛拼装车','环岛积木套装'].map((n,i)=>({n,p:[32,56,98][i],kind:'bag',id:S.id+i,d:S.name+' · '+n}))};
  actions.push({shop:S,F,y,u0:-4.3,u1:4.3,v0:-1.2,v1:10.52,act:'shop',menu:S.id,icon:'🧸'});
}
