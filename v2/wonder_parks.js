import {PI,TAU,sin,cos,hypot,gold,pearl,ice,range,hash,loop,arc,wonderKit} from './wonder_kit.js?v=1012';
import {badge,lotus,lamp,shell,festoon,bunting,inlay,light} from './wonder_trim.js?v=1012';
import {gateFinery,entryCaps,streetLamp,balloonStand,pinwheel,pot,sunshade,cottage,borderFlowers} from './wonder_ornaments.js?v=1012';
import {palace,pagoda,beacon,moon,rabbit} from './wonder_landmarks.js?v=1012';
import {skyParade,skyFish} from './wonder_sky.js?v=1012';
import {nightShow} from './wonder_fireworks.js?v=1012';
import {showGardens} from './wonder_gardens.js?v=1012';
import {strollers} from './wonder_visitors.js?v=1012';
import {wishTree,butterflies} from './wonder_grove.js?v=1012';
import {lightPools,drift} from './wonder_sparkle.js?v=1012';

const centers=[[-38,-11],[28,-14],[-50,29]];
const off=(x,z,a,d)=>[x+sin(a)*d,z+cos(a)*d];

// 环路、小径、坡地共用原总图的留空判断，先给亭子留位，随后再留花带和灯架。
export function gardenLots(plan,clear){
  const beds=[],arbors=[],stations=[],ropes=[],lamps=[];
  const {D,lanes}=plan;
  const available=(x,z,r)=>clear(x,z,r)&&beds.every(([u,v,d])=>(u-x)**2+(z-v)**2>(d+r)**2);
  const take=(x,z,r)=>beds.push([x,z,r]);
  const sample=(points,i,dist)=>{
    const [x,z]=points[i],[u,v]=points[i+1],angle=Math.atan2(z-v,u-x);
    return [...off(x,z,angle,dist),angle+(dist>0?PI:0)];
  };
  const gardens=[];
  // 中轴也有风景，优先用铺路外侧的空隙。每片场景占用与游乐设施一样的排他地块。
  for(const lane of [...lanes.slice(1),lanes[0]]){
    const {points,w,spur}=lane;
    if(spur||w>15)continue;
    let start=1;
    for(let j=3;j<points.length-2;j+=2){
      for(let sign of [start,-start]){
        const [x,z,a]=sample(points,j,(w*.5+8.835)*sign);
        if(z>plan.D-67&&Math.abs(x)<33)continue;
        if(!available(x,z,6.635)||gardens.some(([u,v])=>hypot(x-u,z-v)<71))continue;
        gardens.push([x,z,a]);take(x,z,6.96);start=-sign;break
      }
    }
  }
  // 花亭与带屋脊的街角小铺朝向道路，不与既有餐车、项目和游线争地。
  for(const {points,w,spur} of lanes){
    if(spur||w>15)continue;
    let last=-40;
    for(let i=3;i<points.length-1;i+=2){
      if(i-last<13)continue;
      const variant=stations.length%3;
      const radius=variant===0?4.1:4.55;
      for(const d of [w*.5+6.72,w*.5+11.2])for(let s of [-1,1]){
        if(last===i)continue;
        const [x,z,a]=sample(points,i,d*s);
        if(!available(x,z,radius)||stations.some(([u,v])=>hypot(x-u,z-v)<46))continue;
        stations.push([x,z,a,variant]);take(x,z,radius);last=i;
      }
    }
  }
  for(const [idx,{points,w,spur}] of lanes.entries()){
    if(spur||w>15)continue;
    let last=-28;
    for(let i=3;i<points.length-1;i++){
      if(i-last<14)continue;
      const A=sample(points,i,w*.5+1.15),B=sample(points,i,-w*.5-1.15);
      if(!available(A[0],A[1],.65)||!available(B[0],B[1],.65))continue;
      if(A[1]>D-66&&Math.abs(A[0])<21)continue;
      ropes.push([A,B]);take(A[0],A[1],.851);take(B[0],B[1],.851);last=i;
    }
    for(let i=1;i<points.length-1;i+=2)for(let s of [-1,1]){
      const [x,z,a]=sample(points,i,s*(w*.5+2.084));
      if(z>D-65&&Math.abs(x)<16)continue;
      if((i+idx+s)%6===0&&available(x,z,.85)){
        lamps.push([x,z,a]);take(x,z,.852);
      }else if(available(x,z,1.641)){
        arbors.push([x,z,a]);take(x,z,2.756)
      }
    }
  }
  const groves=[];
  // 树冠放在花带后方，根区与现有店铺、检票台及沿路休闲区互斥。
  for(const {points,w,spur} of lanes){
    if(spur||w>15)continue;
    for(let i=2;i<points.length-1;i+=3){
      for(const side of [-1,1]){
        const [x,z,a]=sample(points,i,side*(w*.5+7.64+3.7*hash(i*1.561+side)));
        if(!available(x,z,3.725)||groves.some(([u,v])=>hypot(x-u,z-v)<24))continue;
        groves.push([x,z,a]);take(x,z,4.073)
      }
    }
  }
  plan.boulevard={arbors,stations,ropes,lamps,groves,gardens};
  return available;
}
function promenade(kit,q,plan){
  const {p,n,stamp,draw}=kit,{ring,boulevard:{arbors,stations,ropes,lamps}}=plan;
  const lights=[];
  const shades=[[0,0,1,2],[0,1,0,1],[1,2,1,0]][n];
  for(const [i,[x,z,a]] of plan.boulevard.groves.entries()){
    const s=.781+.346*hash(i+5.423);
    wishTree(kit,x,z,a,s,shades[i%4]);
    q.stop(x,z,1.316*s,1.316*s,4.2);
    if(i%3===1)butterflies(kit,...off(x,z,a,2.21),a,i*7);
    lights.push([x,z,4.89,.104,i%3])
  }
  for(const [i,[x,z,a,v]] of stations.entries()){
    if(v===0){
      stamp('花园凉亭',b=>sunshade(b,p,n),x,0,z,a);
      for(let j=0;j<6;j++){
        const u=a+j*PI/3;q.stop(x+2.66*sin(u),z+2.66*cos(u),.315,.315);
        if(j%3)q.stop(x+1.97*sin(u),z+1.97*cos(u),1.18,1.15,1.12)
      }
    }else{
      stamp('林间小屋 '+v,b=>cottage(b,p,n,v===1),x,0,z,a);
      for(const d of [-2,0,2])q.stop(x+d*cos(a),z-d*sin(a),2.7,3.83,6);
      if(n===0&&v===1)pinwheel(kit,x+2.91*sin(a),5.71,z+2.91*cos(a),1.617,a,0);
    }
    const [u,w]=off(x,z,a,3.27);
    q.person(u,w,7+i,a+.15);
    lights.push([u,w,4.4,.102,0])
  }
  arbors.forEach(([x,z,a],i)=>{
    stamp('缤纷花篱 '+i%3,b=>borderFlowers(b,p,i%3),x,0,z,a,.913+.092*sin(i));
    if(i%5===1){
      stamp('花园风车柱',b=>b.tube(0,.41,0,.047,1.96,p[1],7),x,0,z,a);
      pinwheel(kit,x+.118*sin(a),2.227,z+.118*cos(a),.788,a,i%2)
    }else if(i%5===2&&n!==1)balloonStand(kit,x,.62,z,a,.86,i%2);
    else if(i%4===2&&n===1)stamp('宫灯矮架',b=>{
      b.tube(0,0,0,.064,1.52,p[1],7);lamp(b,0,1.98,0,.414);
      b.tube(0,2.369,0,.24,.116,gold,8)
    },x,0,z,a);
  });
  lamps.forEach(([x,z,a],i)=>{
    streetLamp(kit,x,.046,z,a,.941,i%2);
    q.stop(x,z,.412,.412);lights.push([x,z,4.27,.1,i%3])
  });
  draw('环路凌空灯廊',b=>{
    for(const [i,[A,B]] of ropes.entries()){
      for(const [x,z] of [A,B]){
        b.tube(x,.091,z,.128,5.994,p[1],8);
        b.tube(x,.082,z,.28,.801,pearl,9);
        for(const h of [.81,4.31,5.86])b.tube(x,h,z,.202,.136,gold,8,1,.42);
        b.ball(x,6.13,z,.217,light,8,1);
        q.stop(x,z,.52,.52);
        lights.push([x,z,4.38,.112,i%2])
      }
      bunting(b,A,B,5.79,1.109,n,p,i%2);
    }
    // 外圈嵌砖使用道路原有弧长采样，过桥时停下。
    for(let i=1;i<ring.length;i++){
      const [x,z]=ring[i-1],[u,w]=ring[i],a=Math.atan2(z-w,u-x);
      if(plan.water.some(([X,Z,R,S])=>((x-X)/(R+8))**2+((z-Z)/(S+8))**2<1))continue;
      for(let s of [-1,1]){
        const [X,Z]=off(x,z,a,s*5.811),[V,U]=off(u,w,a,s*5.811);
        b.box((X+V)/2,.079,(Z+U)/2,hypot(X-V,Z-U)+.035,.008,.146,i%7?pearl:p[0],a,.11)
      }
    }
  });
  entryCaps(kit,q.ctx.parks.catalog[n]);
  for(const d of q.ctx.parks.catalog[n])lights.push([d.entry[0],d.entry[1],5.422,.157,d.i%3]);
  return lights
}

// 从玩家进园方向看得见读票灯。闸机沿用原有宽度和碰撞，留出中间双宽通道。
function ticketGates(kit,q,D){
  const {p,n,stamp,draw}=kit;
  function reader(b){
    const frame='#283d65',go='#60f6c5',sea=p[1];
    b.lod(31);
    if(b.far){
      b.box(0,.066,0,.35,.963,1.591,sea);
      b.box(0,1.029,0,.367,.08,1.591,gold,0,.27);
      b.box(0,.785,.8,.214,.126,.034,go,0,.93);
      return
    }
    for(const [y,w,h,d,c,e] of [
      [.065,.359,.135,1.54,frame,0],[.2,.356,.035,1.56,gold,.35],[.235,.348,.706,1.541,pearl,0],
      [.941,.356,.066,1.568,sea,0],[1.007,.364,.041,1.576,gold,.49],[1.048,.343,.039,1.548,frame,0]
    ])b.box(0,y,0,w,h,d,c,0,e);
    for(let s of [-1,1]){
      b.at(0,0,0,s<0?PI:0,1,()=>{
        b.box(0,.242,.767,.275,.674,.032,sea);
        b.box(0,.627,.791,.246,.259,.024,frame);
        for(let k of [-1,1]){
          b.box(k*.132,.239,.786,.014,.69,.015,gold,0,.32);
          b.bar([k*.078,.778,.81],[0,.843,.81],.017,go,5,1.23)
        }
        b.bar([0,.705,.81],[0,.83,.81],.016,go,5,1.2);
        badge(b,0,.451,.79,.111,gold,n===1?4:5);
        b.box(.172,.336,.006,.024,.551,1.117,sea);
        b.box(.181,.362,.006,.019,.501,1.063,p[0],0,.074);
        for(let t of [-1,1])b.box(.194,.4,t*.456,.014,.432,.017,gold,0,.34);
        for(let t=-1;t<=1;t++)b.orb(.198,.615,t*.241,.011,t?.043:.069,t?.043:.069,pearl,7,.53);
      });
      b.box(s*.161,1.077,0,.026,.017,1.461,gold,0,.44)
    }
    b.box(0,1.086,.421,.283,.036,.503,pearl);
    b.box(0,1.122,.421,.244,.018,.456,frame);
    b.box(0,1.144,.581,.206,.009,.033,go,0,1.35);
    b.tube(0,1.137,.353,.091,.021,gold,14,1,.77);
    b.disk(0,1.16,.353,.061,go,14,1,1.06);
    b.box(0,1.066,-.627,.284,.145,.133,sea);
    b.box(0,1.21,-.627,.244,.053,.117,go,0,1.09);
    b.glow(0,1.245,-.608,.348,go,.81)
  }
  for(let i=-7;i<=7;i++)if(i){
    const x=i*1.03;
    stamp('星光检票闸',reader,x,0,D-13);
    q.stop(x,D-13,.33,1.6)
  }
  draw('检票区 · 金边导向花砖',b=>{
    for(const s of [-1,1]){
      for(let j=1;j<=7;j++){
        const x=s*1.03*j;
        b.box(x,.089,D-13,.439,.023,2.036,p[1],0,.19);
        for(let k of [-1,1]){
          const z=D-13+k*1.434;
          b.box(x,.089,z,.185,.02,.185,gold,PI*.25,.41)
        }
      }
      for(let j=0;j<3;j++){
        const z=D-14.51-.594*j;
        b.panel([[0,.116,z],[s*.491,.116,z+.274],[s*.491,.116,z+.393],[0,.116,z+.115]],j===1?gold:p[1],1,.48);
      }
    }
  })
}
function gardenGate(kit,q,{D},lights){
  ticketGates(kit,q,D);
  const {p,n,draw,stamp}=kit,z=D-36;
  draw('大街主题门冠',b=>b.at(0,0,z,0,1,()=>gateFinery(b,p,n)));
  draw('商街屋檐灯和花砖',b=>{
    for(const s of [-1,1]){
      for(let j=0;j<3;j++){
        const x=s*(20+j*14.02),Z=D-9-j*j*.72,a=PI+s*(j*.088);
        b.at(x,0,Z,a,1,()=>{
          for(let k=-1;k<=1;k++)festoon(b,k*4.19,3.332,6.698,4.174,.276,gold,10);
          for(let k of [-1,1]){
            b.path([[6.606*k,1.116,4.641],[6.606*k,5.47,4.641],[6.8*k,5.711,4.68]],.089,gold,5,.53);
            if(n===1)lamp(b,6.363*k,2.962,6.53,.427);
            else badge(b,k*6.557,5.533,4.817,.542,p[0],4);
          }
          for(let k=-3;k<=3;k++){
            b.box(1.74*k,.826,4.836,1.41,2.026,.05,k%3?'#ffca6d':'#76bbbb',0,.71);
            b.box(1.74*k,.712,4.871,.059,2.44,.054,p[1])
          }
        });
        lights.push([x,Z-7,5.4,.13,j%2])
      }
      for(let i=0;i<2;i++){
        const x=s*9,Z=D-18-i*14;
        if(n===1)lamp(b,x,2.616,Z,.431);
        else{
          for(let j=0;j<3;j++)b.path(range(19,k=>[x+.192*sin(k*.68+2.09*j),1.11+k*.159,Z+.192*cos(k*.68+2.09*j)]),.035,j%2?gold:p[2],4,.44);
        }
        b.glow(x,4.625,Z+.23,3.036,gold,1.1);lights.push([x,Z,5.52,.132,i])
      }
      for(let j=1;j<=19;j++)b.box(s*5.296,.119,D-14.315-1.128*j,.197,.006,.197,j%2?gold:p[0],PI*.25,.49)
    }
    if(n!==1)for(let s of [-1,1])festoon(b,s*7.531,5.23,z+1.801,2.253,.389,pearl,8);
    inlay(b,0,.116,D-21.243,3.966,p,n===1?8:6)
  });
  for(let s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=s*(7.296+j*.141),Z=D-17-j*15;
      if(n!==1)balloonStand(kit,x,1.017,Z,0,1.261,(j+1)%2);
      else stamp('迎宾对灯',b=>{
        b.tube(0,0,0,.083,3.709,p[1],8);
        b.tube(0,3.51,0,.231,.219,gold,8);
        for(let side of [-1,1]){
          b.bar([0,3.577,0],[side*.678,3.79,0],.058,p[0],7);
          lamp(b,side*.578,3.11,0,.382,p[3])
        }
      },x,0,Z);
      pot(kit,x,.089,Z,.816,j);
      q.stop(x,Z,1.277,1.277)
    }
    for(let j=0;j<5;j++){
      const x=s*(6.451+.427*sin(j)),Z=z-4.316-5.453*j;
      stamp('迎宾花墙 '+j%2,b=>borderFlowers(b,p,j%2),x,.08,Z,PI*s*.5,.824);
      if(j%2===0)streetLamp(kit,x,.084,Z,0,.964,j%2);
      if(j===1||j===3)q.person(x-s*1.681,Z,4+j,-s*.77);
      lights.push([x,Z,5.36,.111,j%3])
    }
    lights.push([s*4.163,z+2,6.843,.131,0]);
  }
  if(n===1)stamp('灯市迎月',b=>{moon(b);b.at(.189,-.916,.33,0,.564,()=>rabbit(b))},-15,18,42,.011,5.23,(o,t)=>{o.position.y+=sin(t*.51)*.29})
}
function centerpiece(kit,plan,walks){
  const {p,n,draw,stamp}=kit,[x,z]=centers[n];
  const a=[-.072,-.44,.37][n];
  stamp(['星辉钟楼','云水灯阁','珊瑚灯塔'][n],b=>[palace,pagoda,beacon][n](b,p),x,.912,z,a);
  if(n===1){
    stamp('塔后金轮',b=>{
      for(const r of [13.5,14.431])b.path(arc(0,0,0,r,r,0,TAU,66),.128,gold,6,.89);
      for(let i=0;i<36;i++){
        const u=cos(i*PI/18)*13.98,v=sin(i*PI/18)*13.98;
        if(i%4===0)badge(b,u,v,0,.694,pearl,4);else b.ball(u,v,0,.156,light,6,.93)
      }
    },x+4.71,24.69,z-9.01,a,1,(o,t)=>{o.rotation.z=.035*t})
  }
  if(n===2)stamp('沿岸的白鲸',b=>skyFish(b),x-12.81,6.61,z+6.22,-.7,1.832,(o,t)=>{
    o.position.y+=1.32*sin(.85*t);o.rotation.z=.227*sin(.85*t+.76)
  });
  for(let i=0;i<16;i++){
    const theta=i*TAU/16,U=x+13.26*sin(theta),V=z+10.241*cos(theta);
    if(walks(plan,U,V,1.8))continue;
    stamp('水心花簇 '+i%2,b=>borderFlowers(b,p,i%2),U,1.147,V,theta,.837);
  }
  for(const [j,[X,Z,r,d]] of plan.water.entries()){
    for(let i=0;i<19;i++){
      const t=i*TAU/19+.22*j,f=.51+hash(i+j*101)*.337;
      const u=X+sin(t)*r*f,v=Z+cos(t)*d*f;
      if(((u-x)/15)**2+((v-z)/12)**2<1||walks(plan,u,v,1.635))continue;
      stamp('水面浮灯 '+i%2,b=>{
        b.lod(52);
        if(n===2)shell(b,p);else lotus(b,i%2?'#ff7da7':pearl);
        b.path(loop(0,.011,0,1.39,.969,18),.025,ice,4,.39)
      },u,.104,v,t,.576+hash(i*.9)*.52,(o,tick)=>{o.position.y+=.038*sin(tick*1.61+i);o.rotation.z=.062*sin(tick*1.24+j+i)})
    }
  }
  draw('湖心彩色喷泉',b=>{
    for(let side of [-1,1])for(let i=0;i<6;i++){
      const angle=side*(i*.163+.371);
      const pt=(s,t)=>[x+sin(angle)*(14+s),1.356+t,z+cos(angle)*(11+s)];
      const [u,,v]=pt(4,0);
      if(walks(plan,u,v,1.6))continue;
      const h=3.612+1.26*cos(i*.83);
      const line=range(18,k=>pt(4*k/17,h*sin(PI*k/17)-1.111*k/17));
      b.path(line,.081,i%2?ice:'#84dff7',5,.334);
      b.ball(u,.216,v,.231,ice,6,.52)
    }
  });
  drift(kit,[[x,z,24,14],...[...plan.lanes.slice(1,3)].map(({points})=>[...points[Math.floor(points.length*.64)],19,23])])
}

export function enchantedPark(q,n,plan,walks){
  const kit=wonderKit(q.ctx,q.root,n),lights=promenade(kit,q,plan);
  showGardens(kit,q,plan.boulevard.gardens,lights);
  const walk=plan.lanes[1];
  strollers(kit,walk.points,walk.w,[18,17,13][n]);
  gardenGate(kit,q,plan,lights);
  centerpiece(kit,plan,walks);
  skyParade(kit);lightPools(kit,lights);nightShow(kit);
  q.ctx.fairRide?.setup(kit,q);
  const run=kit.finish();
  q.tick((dt,t,dark)=>{
    q.s.paint.material.color.setRGB(1-dark*.778,1-dark*.734,1-dark*.553);
    run(t)
  })
}
