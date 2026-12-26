import {refreshed,poolSheet} from './park_tide.js?v=1012';
import {gardenLots} from './wonder_parks.js?v=1012';
// 三园游线按方特公开导览中的主题组合缩尺编排，项目 id 与既有存档保持一致。
// 每个项目独立指定场地位置、体量，入口朝向从最近的主游线推导。
// https://xiamen.fangte.com/dreamland/ParkMap  https://xiamen.fangte.com/oriental/RoutesService
import {fairOpen,fairLots} from './park_fair.js?v=1012';
const layouts=[
  {
    W:250,D:209,
    // 南侧亲子街，西侧山水冒险，北侧轨道群，东侧古建和科幻剧场。
    places:[
      [24,-92,151,.98],[23,-161,116,.91],[12,-209,67,1.04],[6,-203,-2,1.21],[3,-213,-76,1.15],
      [14,-166,-141,.93],[15,-98,-171,.97],[5,-34,-160,1.07],[0,40,-172,1.2],[1,113,-163,1.12],
      [7,178,-130,1.02],[16,214,-70,1.02],[18,204,-2,1.16],[19,209,65,.94],[20,160,120,1.09],[4,92,151,1.05],
      [2,-111,33,1.04],[8,-112,-36,1.05],[13,-65,77,.86],[10,-30,104,.84],[25,28,98,.85],
      [11,-69,-87,.85],[9,-13,-75,.83],[22,50,-83,.93],[21,108,-44,1.06],[26,111,22,.94],[17,78,79,.84]
    ],
    loop:[[0,147],[-66,119],[-140,79],[-165,25],[-161,-55],[-140,-104],[-92,-128],[-35,-117],
          [45,-128],[105,-123],[160,-85],[160,-12],[167,45],[130,92],[72,114]],
    paths:[[[0,148],[0,99],[-4,59],[4,16],[11,-44],[15,-83],[12,-123]],
      [[-164,2],[-116,-3],[-62,0],[-16,26],[43,23],[79,-1],[111,-9],[160,-10]]],
    water:[[-38,-10,31,25],[42,-12,21,18],[5,-8,30,10]],
    quarter:'童梦大街',labels:['山谷探险','飞车海岸','东方奇遇','童梦大街']
  },{
    W:226,D:201,
    places:[
      [18,-80,146,1.08],[1,-153,104,1.07],[2,-185,36,1.13],[4,-176,-30,.98],[5,-191,-94,.89],
      [6,-130,-147,1.09],[7,-62,-163,1.05],[11,9,-151,1.07],[0,85,-164,1.21],
      [10,151,-122,1.01],[8,186,-64,1.12],[3,178,8,1.16],[9,175,77,.98],[19,107,132,1.09],
      [16,-79,49,.9],[17,-79,-34,.95],[12,-33,-83,.88],[13,43,-79,.95],
      [15,85,-17,.93],[14,74,60,1.01]
    ],
    loop:[[0,128],[-54,111],[-109,80],[-143,36],[-133,-31],[-144,-88],[-112,-112],[-51,-119],
          [13,-111],[77,-119],[124,-87],[144,-45],[137,6],[139,51],[103,94],[61,109]],
    paths:[[[0,128],[-9,79],[-17,37],[-12,-15],[4,-71],[1,-112]],
      [[-137,4],[-88,8],[-51,6],[-14,12],[51,27],[98,22],[137,26]]],
    water:[[-42,-5,16,28],[24,-11,32,39],[-8,-1,26,12]],
    quarter:'水巷灯市',labels:['方特小镇','梨园水巷','河谷木轨','节庆广场']
  },{
    W:195,D:178,
    places:[
      [9,-78,113,1.04],[6,-146,57,1.09],[5,-156,-12,1.05],[4,-139,-91,1.1],
      [1,-66,-136,1.06],[2,13,-140,1.14],[0,92,-125,1.16],[10,151,-65,1.08],
      [11,144,8,.97],[12,144,72,1.01],[13,76,116,.94],[3,-59,-37,1.18],[7,32,-45,1],[8,59,31,.88]
    ],
    loop:[[0,102],[-54,78],[-111,42],[-115,-19],[-97,-79],[-44,-94],[14,-97],[78,-82],
          [109,-40],[101,5],[109,56],[65,82]],
    paths:[[[0,102],[1,73],[8,41],[3,4],[-11,-42],[-17,-96]],[[-107,42],[-60,57],[-17,52],[7,37]]],
    water:[[-48,32,39,22],[-11,25,26,11]],
    quarter:'盛夏海岸',labels:['雨林漂流','彩虹滑道','峡谷水道','海岛乐园']
  }
];
const tau=Math.PI*2;
const {sin,cos,hypot}=Math;
const at=(x,z,a,u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)];
// 等弧长采样，地图、道路、林带、桥面及检票入口只引用这组折线。
export function groundsPlan(T,n){
  const {places,loop,paths,water,W,D,quarter,labels}=layouts[n],points=[],paths2=[];
  function spline(nodes,closed,w){
    const curve=new T.CatmullRomCurve3(nodes.map(([x,z])=>new T.Vector3(x,0,z)),closed);
    const list=curve.getSpacedPoints(Math.ceil(curve.getLength()/3.75)).map(p=>[p.x,p.z]);
    paths2.push({points:list,w});return list;
  }
  const ring=spline(loop,true,12);
  for(const path of paths)spline(path,false,8.5);
  spline([[0,D-7],[0,D-37],loop[0]],false,19);
  for(const [index,x,z,s] of places){
    const [u,v]=ring.reduce((p,t)=>hypot(p[0]-x,p[1]-z)<hypot(t[0]-x,t[1]-z)?p:t);
    const a=Math.atan2(u-x,v-z);
    const entry=at(x,z,a,0,20*s);
    points[index]={x,z,s,a,entry:[...entry,a+Math.PI]};
    paths2.push({points:[at(x,z,a,0,15*s),at(x,z,a,0,24*s),[u,v]],w:10.6*s,spur:true});
  }
  return {points,lanes:paths2,water,W,D,ring,quarter,labels};
}

const ink='#254258',wood='#9b5938',pearl='#fff0c9',gold='#ffba49',red='#cb4932';
const pool=(water,x,z,pad=0)=>water.some(([u,v,w,d])=>((x-u)/(w+pad))**2+((z-v)/(d+pad))**2<1);
export function walks(plan,x,z,pad){
  for(const {points,w} of plan.lanes){
    const radius=w*.5+pad;
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[u,v]=points[i],dx=u-a,dz=v-b;
      if(x<Math.min(a,u)-radius||x>Math.max(a,u)+radius||z<Math.min(b,v)-radius||z>Math.max(b,v)+radius)continue;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      if((a+dx*t-x)**2+(b+dz*t-z)**2<radius*radius)return true;
    }
  }
  return false;
}
export function installBanks(ctx,site,plan){
  ctx.blockers.push((x,z,y)=>{
    if(!site.active||Math.abs(y-site.Y)>7)return false;
    x-=site.X;z-=site.Z;
    return pool(plan.water,x,z)&&!walks(plan,x,z,-.28);
  });
}
export function landscape(q,n,plan){
  const {box:b,oval:o,tube:t,beam,tree,lamp,bench,person}=q;
  const {W,D,water,points,lanes,ring}=plan;
  const path=['#f4d2aa','#ddcaaa','#ffdfab'][n],border=['#ce8050','#b17643','#e8b260'][n];
  // 同一片水面跨过步道，两岸的铺装连续抬成木栈桥。
  for(const [x,z,w,d] of water){
    t(x,.038,z,w+1.75,.009,'#dbac77',48,(d+1.75)/(w+1.75));
    t(x,.047,z,w,.009,'#32afbb',48,d/w);
    t(x,.056,z,w-2,.003,n===2?'#51d4d9':'#55c4bf',48,(d-2)/(w-2));
    for(let i=0;i<24;i++){
      const a=i*tau/24,u=x+(w+1)*sin(a),v=z+(d+1)*cos(a);
      if(walks(plan,u,v,2.7)||pool(water,u,v))continue;
      o(u,.37,v,1.62,.68,1.23,i%2?'#95a184':'#ae8762',6);
      if(i%4===0)tree(u,v,5+i%5,i%3===0);
      else o(u,.68,v,1.53,.79,1.1,i%2?'#589b51':'#2a8057',6);
    }
    if(refreshed){
      const draw=poolSheet(q.ctx.THREE,q.root,x,.061,z,w,d);
      q.tick((dt,t,night)=>draw(t,night));
    }else for(let i=0;i<21;i++){
      const u=x+sin(i*5.3)*(w-5),v=z+.78*cos(i*3.75)*(d-4);
      if(pool(water,u,v,-1))b(u,.059,v,.76+i%4*.7,.002,.19,'#92e8db',.09);
    }
  }
  const laneSurface=(x,z,u,v,width,y,col)=>{
    const L=hypot(u-x,v-z);
    if(L<.01)return;
    const a=Math.atan2(z-v,u-x);
    b((x+u)/2,y-.009,(z+v)/2,L+.08,.009,width,col,a);
    t(x,y-.009,z,width/2,.009,col,12);
  };
  lanes.forEach(({points:line,w,spur},j)=>{
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[u,v]=line[i];
      const bridge=pool(water,(x+u)/2,(z+v)/2,3.3);
      const a=Math.atan2(z-v,u-x);
      laneSurface(x,z,u,v,w+1,.064,border);
      laneSurface(x,z,u,v,w,.072,spur?'#edc996':path);
      if(bridge){
        laneSurface(x,z,u,v,w,.086,wood);
        const L=hypot(u-x,v-z),N=Math.ceil(L/.84);
        for(let k=0;k<N;k++){
          const [X,Z]=at(x,z,a,L*k/N,0);
          b(X,.087,Z,L/N-.025,.006,w,k%2?'#c38b5d':'#dba26d',a);
        }
        for(const side of [-1,1]){
          const [X,Z]=at(x,z,a,0,side*(w*.5-.12)),[U,V]=at(u,v,a,0,side*(w*.5-.12));
          t(X,0,Z,.13,1.32,n===1?red:ink,8);t(X,1.32,Z,.19,.14,gold,8);
          for(const h of [.44,1.11])beam(X,h,Z,U,h,V,.081,wood,6);
        }
      }
      if(j===0){
        for(const side of [-1,1]){
          const [U,V]=at(x,z,a,0,side*(w/2-.82));
          b(U,.074,V,.47,.006,.47,pearl,a+.785);
        }
      }
    }
  });
  // 桥下水系、岸边小树和跨街花带之间留出可辨认的通行带。
  const free=(x,z,r)=>
    Math.abs(x)<W-r&&Math.abs(z)<D-r&&z<D-29&&!pool(water,x,z,r)&&
    !points.some(p=>hypot(x-p.x,z-p.z)<p.s*24+r)&&!walks(plan,x,z,r);
  plan.lots=fairOpen?fairLots(plan,free):[];
  const clear=gardenLots(plan,(x,z,r)=>free(x,z,r)&&!plan.lots.some(([a,b,,R])=>hypot(a-x,b-z)<R+r));
  for(let i=0;i<ring.length-1;i++){
    const [x,z]=ring[i],[u,v]=ring[i+1],a=Math.atan2(z-v,u-x),s=i%2?1:-1;
    const [X,Z]=at(x,z,a,0,s*(7.87+1.3*cos(i*4)));
    if(i%4===1){
      const [px,pz]=at(x,z,a,0,s*(2.3+.56*sin(i)));
      person(px,pz,i%15,a+s*1.57);
      if(i%12===5)person(px+1.2,pz+.49,(i+3)%16,a+s*1.74);
    }
    if(!clear(X,Z,1.2))continue;
    if(i%8===0){
      lamp(X,Z,5);
      b(X,2.13,Z,1.12,1.86,.09,n===1?red:'#1b8093',a);b(X,3.98,Z,1.38,.12,.14,gold,a);
    }else if(i%7===3)bench(X,.02,Z,3.43,a+(s>0?Math.PI:0));
    else if(i%3===1)tree(X,Z,5+i%5,n!==2&&i%4===1);
    else{
      o(X,.46,Z,1.52,.78,1.45,'#519449',6);
      for(let k=-1;k<=1;k++)o(X+k*.62,1,Z+k*.3,.58,.41,.5,i%3?'#f06767':'#f7c35d',5);
    }
  }
  // 用林缘围住后勤区，起伏的林冠遮挡场景边界。固定种子，重进时路边布置不变。
  for(let i=0;i<1240;i++){
    const x=(W-3)*sin(i*16.79),z=(D-3)*cos(i*3.069);
    if(!clear(x,z,1.6))continue;
    if(i%4===0&&hypot(x,z)>68)tree(x,z,7.1+i%9,i%7===4);
    else if(i%5===0&&clear(x,z,4.4)){
      o(x,1.61,z,3.933,2.001,3.472,'#248562',9);
      o(x+.94,2.797,z-.7,2.769,1.54,2.883,'#64af64',9);
      o(x-2.134,1.78,z+.685,1.869,1.487,1.837,'#93c967',8);
    }else{
      const R=clear(x,z,3.1)?2.263:1.176;
      o(x,.54,z,R,.76+(i%5)*.211,R*.912,i%2?'#368755':'#68a851',8);
      o(x+R*.639,.426,z-.421,R*.747,.83,R*.624,i%3?'#83c167':'#409969',7);
    }
  }
  for(const [j,name] of plan.labels.entries()){
    const k=Math.floor((j+.43)*ring.length/4);
    let i=k;
    for(;i<Math.min(k+16,ring.length-1);i++){
      const [x,z]=ring[i],[u,v]=ring[i+1],a=Math.atan2(z-v,u-x),[X,Z]=at(x,z,a,0,9);
      if(!clear(X,Z,2.15))continue;
      t(X,0,Z,.141,3.21,ink,7);
      for(const r of [a,a+Math.PI]){
        const [U,V]=at(X,Z,r,0,.16);
        b(U,2.06,V,5.72,1.19,.18,ink,r);
        const [p,f]=at(X,Z,r,0,.27);
        q.sign(p,2.11,f,5.51,1.07,name,ink,pearl,r);
      }
      break;
    }
  }
}

// 入园大街由屋脊相接的小铺围合，各段铺面向路偏转。
export function highStreet(q,n,{D,quarter}){
  const {box:b,tube:t,sign,stop,person}=q;
  const names=[['游客中心','海风冰室','风车小铺','亲子服务','甜筒屋','纪念品'],
    ['游客中心','茶铺','花灯作坊','小戏台','手作坊','风味小吃'],
    ['更衣寄存','泳具小铺','椰林冰饮','休息室','毛巾寄存','游客中心']][n];
  const f=n===1?'#276366':n===2?'#1989a6':'#c04a42';
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const x=side*(20+i*14.02),z=D-9-i*i*.72,A=Math.PI+side*(i*.088);
      const B=(u,y,v,w,h,d,c)=>{const [X,Z]=at(x,z,A,u,v);b(X,y,Z,w,h,d,c,A);};
      const roof=n===1?'#28565d':i===1?'#dc7446':f,H=5.8+i%2*2.3;
      B(0,0,0,14,H,9,n===1?'#f6e5bf':['#e89b61','#ffe1a9','#6596a4'][i]);
      stop(x,z,13.9,9.51);B(0,.41,4.47,13,3.41,.41,ink);
      for(let j=-3;j<=3;j++){
        B(j*1.74,.61,4.72,1.53,2.42,.2,j%3?'#ffc377':'#83b1bc');
        B(j*1.74+.78,.21,4.96,.14,3.61,.19,n===1?red:pearl);
        B(j*1.74,3.4,5.54,1.8,.29,2.16,n===1?roof:j%2?pearl:f);
        if(j%2)B(j*1.74,3.13,6.59,1.74,.29,.18,n===1?roof:f);
        if(i===1)B(j*1.74,5.46,4.52,1.18,1.51,.24,ink);
      }
      B(0,.94,5,12.54,.19,1.44,wood);
      B(0,3.9,4.65,13.52,1.35,.31,ink);
      for(let j=0;j<6;j++)B(0,H+j*.34,0,14.45-j*.34,.36,10.62-j*1.76,roof);
      const [u,v]=at(x,z,A,0,4.83);
      sign(u,3.94,v,12.58,1.24,names[i+(side>0?3:0)],ink,pearl,A);
      person(x-3,z-6.88,1+i,0);person(x+1,z-7.49,7+i,.2);
      for(const s of [-1,1]){
        const [U,V]=at(x,z,A,s*5.74,5.89);
        t(U,0,V,.12,3.36,n===1?red:pearl,6);
        q.oval(U,2.72,V,.39,.51,.39,n===1?'#ff5b33':gold,8);
      }
    }
    for(let j=0;j<5;j++){
      const z=D-24-j*5.53,x=side*(11+j*.8);
      if(fairOpen)continue;
      if(j%2)q.lamp(x,z,5);else q.plant(x,0,z,1.7);
      if(j===0||j===3)q.bench(x,0,z+2,3.1,-side*1.57);
    }
  }
  const z=D-36;
  for(const s of [-1,1]){
    t(s*9.26,0,z,.33,6.65,f,10);t(s*9.26,0,z,.51,.93,pearl,10);
    b(s*9.26,6.05,z,1.31,1.31,1.28,gold);
  }
  for(const s of [-1,1]){
    const u=s*9.26;
    q.stop(u,z,1.02,1.02);
    for(const h of [1,4.6,5.34])t(u,h,z,.53,.19,gold,10);
    // 两侧檐廊与中央门楼相接，拱下净宽保留给整条游线。
    for(let j=0;j<3;j++){
      const a=u+s*(j+.5)*4.6;
      b(a,3.98,z,4.67,.53,2.6,pearl);
      t(a+s*2.30,0,z,.19,4,ink,7);q.stop(a+s*2.30,z,.38,.38);
      for(let k=0;k<4;k++)b(a,4.47+k*.18,z,4.62,.19,3.72-k*.81,n===1?ink:f);
      q.oval(a,3.38,z+.32,.49,.65,.48,n===1?red:gold,8);
    }
    for(let j=0;j<9;j++)b(u,6.79+j*.51,z,4.45-j*.47,.55,4.45-j*.47,n===1?ink:j%2?f:'#e78b4f');
    t(u,11.3,z,.059,2.31,gold,6);b(u+.81,12.54,z,1.65,1,.06,f);
    for(let j=0;j<7;j++)b(s*(8.62-j*.46),3.37+j*.32,z,1.01,.45,1.01,pearl);
  }
  b(0,5.7,z,20.36,1.43,1.07,f);
  for(let j=0;j<4;j++)b(0,7.14+.24*j,z,21.56-.7*j,.27,3.76-.65*j,n===1?ink:f);
  sign(0,5.78,z+.55,17.6,1.27,quarter,f,pearl);
  b(0,.041,D-24,129,.018,32,n===1?'#e3ccb0':'#f6d4af');
}
