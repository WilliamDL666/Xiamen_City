// 东岸公共空间。局部 +z 朝浮桥，x 沿岸向南。码头、商街和步行地图同用这组控制点。
import {fitout} from './arcade_kit.js?v=993';
import {makeFolk} from './toyfolk.js?v=993';
import {shell,sails,glazing} from './wuyuan_facade.js?v=993';
const tau=Math.PI*2,ivory='#fff8e5',blue='#153956',brass='#d3a05e',wood='#a86642';
const X=8765.61,Z=-10005.97,A=-Math.atan2(156.58,55.38),C=Math.cos(A),S=Math.sin(A);
const world=(x,z)=>[X+C*x+S*z,Z-S*x+C*z];
const local=(x,z)=>[C*(x-X)-S*(z-Z),S*(x-X)+C*(z-Z)];
const wave=i=>Math.sin(i*3.738)*.5+.5;

export function buildWaterfront(ctx,north){
  const T=ctx.THREE,parent=new T.Group(),near=new T.Group(),root=new T.Group(),rings=[],paths=[],spots=[],people=[];
  parent.name='五缘湾 · 国际游艇汇';ctx.scene.add(parent);parent.add(root);root.add(near);
  root.position.set(X,2,Z);root.rotation.y=A;
  const stone=fitout(T,root,'海岸公馆'),glass=fitout(T,root,'蓝玻璃'),light=fitout(T,root,'廊檐洗墙灯');
  const detail=fitout(T,near,'花园和露台'),shop=fitout(T,near,'海湾咖啡'),pave=fitout(T,root,'花岗岩广场');
  const solid=(x,z,w,d,h,map=false,angle=0)=>{
    const co=Math.cos(angle),si=Math.sin(angle);
    const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>world(x+(co*u*w+si*v*d)*.5,z+(co*v*d-si*u*w)*.5));
    const ca=Math.abs(Math.cos(A+angle)),sa=Math.abs(Math.sin(A+angle));
    const [a,b]=world(x,z),r=(ca*w+sa*d)/2,s=(ca*d+sa*w)/2;
    ctx.colliders.push({p,bb:[a-r,b-s,a+r,b+s],y0:1.85,y1:h+2});
    if(map)rings.push([...p,p[0]]);
  };
  const env={stone,glass,light,detail,shop,pave,solid,spots,people};
  const coast=north.land[0].filter(([x,z])=>x>8530&&x<8900&&z> -10550&&z< -9650).sort((a,b)=>a[1]-b[1]);
  function clear(x,z){
    if(x<8690||x>8980||z<coast[0][1]||z>coast[coast.length-1][1])return false;
    const i=coast.findIndex(p=>p[1]>=z),[a,b]=coast[i],[u,v]=coast[i-1]||coast[i];
    const d=x-a-(u-a)*(z-b)/((v-b)||1);
    if(x>8795&&x<8865&&z> -10486&&z< -10190)return true;
    return d>=-2&&d<(z< -10190?24:z< -9830?114:17);
  }
  ctx.waterfront={clear,paths,rings,world,local,root,spots};
  const shore=coast.map(p=>local(...p));
  const path=[];
  // 挡浪墙压边沿现有折线收口，四个实际登艇口留空。
  const openings=[[8704.97,-10350.67],[8703.34,-10336.5],[X,Z],[8820.99,-9849.39]].map(p=>local(...p));
  for(let i=1;i<shore.length;i++){
    const [a,b]=shore[i-1],[c,d]=shore[i],len=Math.hypot(c-a,d-b);
    if(len<.1)continue;
    const ux=(c-a)/len,uz=(d-b)/len,yaw=-Math.atan2(uz,ux);
    const at=(u,v)=>[a+u*ux+v*uz,b+u*uz-v*ux];
    path.push(world(...at(0,3.75)));
    const strip=(q,y,dep,h,col,k=stone)=>k.box(...insertY(at(len*.5,q),y),len+.08,h,dep,col,yaw);
    strip(4.26,.007,8.42,.035,'#f3debb',pave);
    strip(.22,.048,.34,.09,'#eadac0');
    strip(1.12,.047,.23,.007,'#4c7785');
    strip(7.52,.047,.16,.007,'#9d6756');
    const n=Math.ceil(len/2.44),step=len/n;
    for(let j=0;j<n;j++){
      const [x,z]=at((j+.5)*step,.26);
      if(openings.some(([u,v])=>Math.hypot(x-u,z-v)<3.22))continue;
      solid(x,z,step+.04,.14,1.19,false,yaw);
      for(const h of [.36,.77,1.18])detail.box(x,h,z,step+.042,h>1?.098:.035,.09,h>1?wood:blue,yaw);
      for(const u of (j===n-1?[j,j+1]:[j])){
        const [x,z]=at(u*step,.26);detail.box(x,.12,z,.087,1.08,.085,blue,yaw);
      }
    }
    if(a< -150||a>176)for(let u=6;u<len;u+=12){
      const [x,z]=at(u,6);
      palm(env,x,z,4.5+wave(x)*2);detail.bench(x+ux*2.6,.06,z+uz*2.6,2,yaw);
    }
  }
  paths.push(path,[world(0,0),world(0,-109)]);
  const pad=(x,z,w,d,col,y=.021)=>pave.box(x,.002,z,w,y-.002,d,col);
  pad(12,-55.7,321,97.8,'#ecdac2');
  for(const s of [-1,1]){
    pad(s*4.51,-54,.44,99,'#42647a',.034);
    pad(s*4.95,-53,.16,101,'#ad6c49',.04);
    pad(s*74,-11.2,137,4,'#dfc5ab',.035);
    for(const x of [23,68,112]){
      pad(s*x,-51,30,4.7,'#bda58e',.035);
      for(let j=-1;j<=1;j++)palm(env,s*(x+j*10),-51,5+wave(x+j));
    }
    for(let i=0;i<12;i++){
      const x=s*(7+i*12.2);
      palm(env,x,-6.36,4.9+wave(x)*1.7);
      detail.bench(x+s*2.3,.06,-6.37);
      if(i%2===0)beacon(env,x+s*4.33,-6.78);
      if(i>0&&i<11)terrace(env,x,-14,s);
    }
    sails(env,s*10,-11,9.5,12,8.2,s);
    for(let i=0;i<3;i++){
      const x=s*(31+45*i),d=21+2*(i%2);
      shell(env,x,-25-d/2,38,d,3+(i+(s>0?1:0))%2,s);
      arcade(env,x,-25,i,s);
      if(i===0)sails(env,x,-17.98,18,8,4.3,s);
      for(const j of [-1,1])palm(env,x+j*18.32,-16,6.3);
    }
    for(const [i,h] of (s<0?[7,15,6]:[10,6,12]).entries()){
      const x=s*(31+i*46);
      shell(env,x,-78,33,30,h,s,true);
      garden(env,x,-59,31);
      garden(env,x,-97,32);
    }
    for(let i=0;i<7;i++){
      const z=-27-i*10.6;
      palm(env,s*7.65,z,6.2+wave(z));beacon(env,s*5.72,z);
    }
  }
  pad(0,-13,9,8.8,'#f2dfbd',.045);
  compass(env,0,-13);
  light.sign(0,4.83,-6.10,11.38,1.45,'厦门国际游艇汇',blue,'#ffe3a5',0,'WUYUAN BAY   /   YACHT MARINA');
  light.sign(0,4.83,-6.40,11.38,1.45,'五缘湾   ·   游艇港',blue,'#ffe3a5',Math.PI,'WUYUAN BAY   /   MARINA');
  stone.box(0,4.79,-6.25,11.6,1.53,.235,brass);
  for(const s of [-1,1])stone.box(5.48*s,0,-6.24,.19,5.5,.23,blue);
  for(let i=0;i<4;i++){
    const z=-170-i*73;
    // 沿北段保留实测楼基，在岸边增设成排遮阳帆和休憩花园
    const j=shore.findIndex(p=>p[0]>z);
    if(j<1)continue;
    const [a,b]=shore[j-1],[u,v]=shore[j];
    const t=b+(v-b)*(z-a)/(u-a);
    sails(env,z,t-13,12,8,4.5,1);
    detail.bench(z,.06,t-11,4);
    pad(z,t-12,16,11,'#dbc5a9');
  }
  // 北段沿旧楼基后排顺槟城道布置花园办公楼，留出通向码头的通道。
  for(const [i,z] of [-10222,-10291,-10365,-10439].entries()){
    const [u,v]=local(8829,z);
    shell(env,u,v,39,31,4+i%3,i%2?1:-1,true);
    garden(env,u,v+21,39);
    pad(u,v,48,54,'#d8cbb8');
    for(const s of [-1,1])palm(env,u+21*s,v+8,6);
  }
  for(const s of [-1,1]){
    // 中轴首层沿街玻璃与格栅，避免转角呈现整面无开窗的深墙。
    const x=s*12;
    for(let j=0;j<5;j++){
      const z=-27.1-4.2*j;
      glass.box(x,.33,z,.072,3.72,4.04,'#7ab4cd');
      for(const offset of [-1.96,0,1.96]){
        stone.box(x-s*.18,.18,z+offset,.28,4.49,.16,ivory);
        light.box(x-s*.327,.52,z+offset,.045,3.76,.045,'#ffdea5');
      }
      stone.box(x-s*.5,0,z,1,.63,3.8,ivory);
      stone.box(x-s*.55,.63,z,.8,.37,3.61,'#428159');
      for(let n=-4;n<=4;n++)detail.oval(x-s*.55,1.01+wave(n)*.15,z+n*.38,.39,.23,.31,n%2?'#df577f':'#ed9891',5);
    }
    stone.box(x-s*.48,4.1,-35.5,1.59,.31,21.35,wood);
    solid(x-s*.44,-35.5,1.01,21,1);
    for(const i of [1,2,3]){
      const [u,v]=[s*7.6,-35-i*11];
      detail.bench(u,.03,v+2,2,Math.PI/2);
    }
  }
  makeFolk(T).crowd(near,people);
  const floor=pave.flush().children[0],panes=glass.flush().children[0];
  flagstone(ctx,floor.material);glazing(ctx,panes.material);
  const bodies=[stone,detail,shop].map(k=>k.flush().children[0].material);
  light.flush();
  const prev=ctx.atlas?.local;
  if(ctx.atlas)ctx.atlas.local=()=>{
    const p=ctx.__P;
    if(p&&p.y<5&&p.x>8680&&p.x<8960&&p.z> -10220&&p.z< -9800){
      const [x,z]=local(p.x,p.z);
      const q=spots.find(a=>Math.hypot(a.x-x,a.z-z)<2.55);
      if(q)return cafe(ctx,q);
    }
    return prev?.();
  };
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,n=ctx.U.uNight.value,r=(p.x-X)**2+(p.z-Z)**2+p.y**2;
    parent.visible=r<2900**2;near.visible=r<620**2;
    if(parent.visible){
      for(const m of bodies)m.color.setRGB(1-.67*n,1-.66*n,1-.49*n);
      floor.material.color.setRGB(1-.8*n,1-.76*n,1-.62*n);
    }
  });
}
const insertY=([x,z],y)=>[x,y,z];

function palm(e,x,z,h){
  const k=e.stone;
  k.tube(x,0,z,.91,.45,ivory,10);
  k.tube(x,.45,z,.85,.11,brass,10);
  k.tube(x,.55,z,.81,.11,'#4f8154',10);
  k.turn(x,0,z,[[.27,.42,'#79513a'],[.15,h*.72,wood],[.2,h,'#825341'],[.26,h+.13,'#567a45']],7);
  for(let j=0;j<13;j++){
    const a=tau*j/13+x,t=wave(j+x),len=1.67+1.39*t;
    const p=(u,v)=>[x+Math.cos(a)*len*u+v*Math.sin(a),h+u*(2.28-t)-u*u*(1.4+1.15*t)-Math.abs(v)*.34,z+Math.sin(a)*len*u-v*Math.cos(a)];
    const col=['#4d964e','#247c5d','#81ab4c','#368860'][j%4];
    for(const s of [-1,1]){
      k.panel([p(0,0),p(.5,0),p(.5,s*.36),p(.18,s*.23)],col,1+s*.16);
      k.panel([p(.5,0),p(1,0),p(.78,s*.25),p(.5,s*.36)],col,.91+s*.16);
    }
  }
  e.solid(x,z,1.44,1.44,.6);
  for(let j=0;j<6;j++){
    const u=x+Math.cos(j)*.6,v=z+Math.sin(j)*.6;
    e.detail.oval(u,.68,v,.29,.25,.26,j%2?'#87b446':'#ce4772',5);
  }
}
function beacon({light:l,detail:k},x,z){
  k.tube(x,0,z,.132,.68,blue);
  k.tube(x,.68,z,.071,3.4,blue);
  k.tube(x,4,z,.32,.1,brass);
  l.tube(x,4.1,z,.243,.46,'#ffefbb');
  k.turn(x,4.56,z,[[.41,0,blue],[.13,.27,blue],[0,.37,brass]],9);
}
function garden(e,x,z,w){
  const k=e.stone;
  k.box(x,0,z,w,.59,4.1,ivory);k.box(x,.6,z,w-.18,.55,3.97,'#308674');
  e.solid(x,z,w,4.1,1);
  for(let j=-4;j<=4;j++){
    const u=x+j*w/9,h=3.25+wave(u)*2;
    k.tube(u,1,z,.15,h,wood,6);
    k.oval(u,h+.76,z,2.3,2.1,2, j%2?'#4c965a':'#7fb850',7);
    k.oval(u,1.28,z+1.5,1.84,.56,.67, j%2?'#e96988':'#fab74d',6);
  }
}
function terrace(e,x,z,s){
  const k=e.detail;
  k.tube(x,0,z,.06,2.65,brass);
  for(let i=0;i<12;i++){
    const q=(a,r,y)=>[x+r*Math.cos(a*tau/12),y,z+r*Math.sin(a*tau/12)];
    const col=i%2?ivory:(s<0?'#25908e':'#c9644d');
    k.panel([q(i,0,2.92),q(i,2.24,2.39),q(i+1,2.24,2.39),q(i,0,2.92)],col);
    k.panel([q(i,2.24,2.39),q(i,2.24,2.25),q(i+1,2.24,2.25),q(i+1,2.24,2.39)],col,.84);
  }
  k.tube(x,.035,z,.33,.08,blue);
  k.tube(x,.79,z,.71,.075,wood,16);
  k.tube(x,.865,z,.69,.023,ivory,16);
  e.solid(x,z,1.26,1.25,.95);
  for(const t of [-1,1]){
    const X=x+t;
    k.tube(X,.06,z,.25,.45,wood,9);k.tube(X,.51,z,.34,.12,ivory,10);
    k.box(X+t*.27,.52,z,.1,.55,.52,wood);
    k.box(X+t*.23,.62,z,.13,.4,.49,'#236278');
  }
  if(Math.abs(x)<36){k.latte(x+.32,.89,z);k.pastry(x-.32,.89,z,true);}
}
function arcade(e,x,z,i,s){
  const k=e.detail,l=e.light,m=e.shop,front=z+6.6;
  const label=[['日 落 咖 啡','鹭 岛 茶 室','湾 区 甜 品'],['风 帆 烘 焙','海 风 冰 室','云 朵 咖 啡']][s>0?1:0][i];
  k.box(x,4.3,z+3,38,.35,8.2,ivory);
  k.box(x,4.11,z+3,37.9,.2,7.94,wood);
  l.box(x,4.25,z+7.08,37.95,.09,.07,'#ffe7a6');
  for(let j=-3;j<=3;j++){
    const X=x+j*5.2;
    k.box(X,.04,z+.09,4.98,3.88,.2,'#32647a');
    for(let a=-2;a<=2;a++){
      k.box(X+a*.93,.4,z+.29,.058,3.61,.21,brass);
      k.box(X+a*.93,4,z+3,.08,.15,6.2,wood);
      for(let b=0;b<3;b++){
        k.box(X+a*.93,.46+b*.95,z+.38,.88,.1,.41,wood);
        m.tube(X+a*.93,.56+b*.95,z+.42,.165,.38,[ivory,'#98c2bb','#d6a455'][b],6);
      }
    }
    k.box(X,0,z+1.1,4.6,1,.94,wood);
    k.box(X,1,z+1.1,4.71,.087,1.1,ivory);
    l.box(X,1.1,z+.19,4.7,.055,.04,'#ffda8c');
    if(j===0||Math.abs(j)===3)continue;
    k.bench(X,.056,z+2.44,3.4);k.plant(X,.04,z+5.31,1.56);
  }
  for(let j=-3;j<=3;j++){
    const X=x+j*5.1;
    if(j!==0){
      k.tube(X,0,front,.32,4.27,ivory,10);
      k.tube(X,.17,front,.38,.44,blue,10);
      k.tube(X,.61,front,.36,.076,brass,10);
      e.solid(X,front,.55,.55,4);
    }
    k.tube(X,3.11,z+3.68,.021,1,blue);
    l.oval(X,3.06,z+3.68,.32,.24,.32,'#fff3c4',9);
  }
  m.box(x,0,front-.45,6,.97,1.02,wood);
  m.box(x,.97,front-.45,6.16,.128,1.22,ivory);
  for(let j=-27;j<=27;j++)m.box(x+j*.106,.18,front+.08,.042,.69,.071,brass);
  l.box(x,.92,front+.084,5.8,.04,.09,'#ffe1a3');
  m.box(x,2.65,front-.21,7.63,1.35,.18,brass);
  m.sign(x,2.71,front-.108,7.49,1.23,label,blue,'#ffe1ad',0,'W U Y U A N    •    C A F É');
  m.sign(x-2,1.1,front+.025,.92,.54,'港湾下午茶',blue,ivory,0,'咖啡   /   茶   /   甜点');
  e.solid(x,front-.45,6,1.06,1.12);e.solid(x,z+.81,36,1.55,1);
  e.spots.push({x,z:front+.72,n:label.replaceAll(' ',''),menu:i+(s>0?3:0)});
  e.people.push({x:x-.48,y:.06,z:front-1.57,ry:.08,v:3+i},{x:x-2.12,y:.05,z:front+1.1,ry:2.95,v:5+i});
  for(const side of [-1,1]){
    m.plant(x+side*3.65,.03,front,1.61);
    if(i===0)for(const j of [0,1,2])m.pastry(x+side*(.7+j*.52),1.1,front-.21,j===1);
  }
  m.machine(x+2.41,1.1,front-.62);
}
function cafe(ctx,q){
  const order=(id,n,p,st)=>[n+' · ¥'+p+'   体力 +'+st,()=>{
    const r=ctx.game.consume({n,p,st,id:'marina_'+id,kind:'food',mins:8,cd:10,where:q.n});
    ctx.toast(n,r.ok?'海风吹过露台，体力 +'+r.gain:r.msg);
  }];
  const specials=[
    [['latte','海盐拿铁',18,11],['mocha','榛子摩卡',22,13],['tart','蓝莓果挞',24,17]],
    [['tea','桂花冷萃茶',15,9],['oolong','炭焙铁观音',26,13],['pie','绿豆馅饼',9,7]],
    [['mango','芒果雪花冰',23,16],['jelly','石花冻',12,8],['cake','芋泥小方',18,12]],
    [['bread','海盐卷',12,10],['toast','厚切吐司',19,16],['milk','热牛奶',9,7]],
    [['lemon','冻柠茶',13,9],['ice','花生冰淇淋',16,11],['lychee','荔枝冰沙',17,11]],
    [['brew','冰滴咖啡',20,12],['foam','白桃奶盖',18,12],['puff','香草泡芙',10,8]]
  ];
  return {label:q.n+' · 点单',f:()=>ctx.atlas.menu(q.n,'在海边休息一会儿。',specials[q.menu].map(d=>order(...d)))};
}

function compass({detail:k},x,z){
  for(const [j,r] of [3.61,3.48,3.31,3.18].entries())k.tube(x,.05+j*.007,z,r,.008,[blue,brass,blue,ivory][j],48);
  for(let i=0;i<8;i++){
    const pt=(j,r)=>[x+r*Math.cos((i+j)*tau/8),.084,z+r*Math.sin((i+j)*tau/8)];
    for(const s of [-1,1])k.panel([pt(0,0),pt(.5*s,.61),pt(0,i%2?2:3.1),pt(0,0)],s<0?brass:blue);
  }
}
// 以米为单位排板。建筑退台、棕榈树池和桌椅脚下的接触阴影一并计算。
function flagstone(ctx,m){
  const t=ctx.img('concrete_wall_008');
  m.onBeforeCompile=s=>{
    s.uniforms.uHarbour=ctx.U.uNight;s.uniforms.uRock={value:t};
    s.vertexShader='varying vec2 vStone;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStone=position.xz;');
    s.fragmentShader='varying vec2 vStone; uniform float uHarbour; uniform sampler2D uRock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=vStone/vec2(.94,.53),aa=max(vec2(.0005),fwidth(q)*.45);
      q.x+=.5*mod(floor(q.y),2.);
      float r=fract(dot(fract(floor(q)*vec2(.1031,.1030)),vec2(15.53,19.31)));
      vec2 j=1.-smoothstep(vec2(.006,.01)-aa,vec2(.006,.01)+aa,.5-abs(fract(q)-.5));
      float joint=max(j.x,j.y);
      float tile=.93+.42*texture2D(uRock,vStone*.57).r+((r-.5)*.12-.4*joint)*(1.-smoothstep(.12,.42,length(aa)));
      float x=abs(vStone.x),z=vStone.y;
      float p=mod(x-.9,12.2)-6.1;
      float tree=length(vec2(p,z+6.36)),desk=length(vec2(p,z+14.));
      float porch=smoothstep(5.,13.,x)*smoothstep(17.,20.,-z);
      float shade=(1.-smoothstep(.6,2.8,tree))*.36+(1.-smoothstep(.4,2.5,desk))*.34+porch*.28;
      float spill=1.-smoothstep(0.,5.,abs(z+18.));
      float lamp=1.-smoothstep(.1,4.3,length(vec2(mod(x+.87,24.4)-12.2,z+6.8)));
      diffuseColor.rgb=tile*(diffuseColor.rgb*(1.-shade)+vec3(.28,.136,.04)*uHarbour*(lamp+spill));
    `);
  };
}
