// 退渔后的避风坞。留几簇可供合影的木舢板，坞口和中央水面留白。
// 参考厦门地方志的港史记录及厦门网对样板船的走访。
// 距离一律按实测岸线的弧长。正 z 指船头，圆角端砌石内移半米，船缆系在最近的柱上。
import * as T from 'three';
import {masonry} from './coast_batch.js?v=1012';

const FLEET=[
  // 岸段、离段首的米数、总长、型式（敞口/竹篷/舵楼）、主漆、船沿、偏角
  [ 7,  9,6.8,0,0xd5643b,0x55afa2, .06],
  [10, 37,8.5,1,0x1f8996,0xf3bc53,-.08],
  [10, 43,7.2,0,0x9f4844,0x59a8a0, .11],
  [11,  8,9.6,2,0x245396,0xe75536,-.06],
  [11, 14,7.3,0,0x267a68,0xf2a641, .06],
  [11, 20,8.2,1,0xd3793b,0x146889, .00],
  [12, 18,8.8,1,0xa03932,0x2d9190, .07],
  [12, 25,7.4,0,0x216388,0xffb352,-.09],
  [12, 65,9.6,2,0x1f7c85,0xdc533e, .04],
  [12, 71,7.1,0,0xc44f38,0xfae4a8,-.11],
  [20, 80,7.8,1,0xd79542,0x205378, .02],
  [20, 86,8.7,0,0x225599,0xea603e,-.08],
  [20,197,8.6,2,0x347964,0xea8e39, .12],
  [23, 26,7.5,0,0x327598,0xf6b144, .04]
];
const cream=0xffeac0, oak=0x904c2a, pine=0xd39857, indigo=0x213e4f, hemp=0xf3c680;
const scupper=new T.TorusGeometry(.17,.052,5,13),coil=new T.TorusGeometry(.255,.028,4,13);
const bow=x=>.51+.21*x*x+.22*Math.pow(Math.max(0,x),3);

function boat(q,f,i,length,type,hue,edge){
  const L=length*.5,B=.815+(length-6)*.083;
  const stations=[[-1,.59],[-.81,.87],[-.56,.97],[-.31,1],[-.03,.99],[.27,.92],[.54,.8],[.78,.53],[.94,.235],[1,.026]];
  // 两舷从龙骨向上外撇，顶沿的弧线在船头明显抬高。保留有实际深度的船舱。
  const row=(j,s,level)=>{
    const [u,b]=stations[j],h=bow(u),t=b*B*s;
    return [[t*.46,-.29,u*L*.91],[t*.90,h-.33,u*L*.985],[t*.96,h-.235,u*L*.996],[t,h-.075,u*L],[t,h,u*L],[t*.89,h,u*L],[t*.74,.196,u*L*.96]][level];
  };
  for(let j=0;j<stations.length-1;j++){
    for(const s of [-1,1]){
      for(let l=0;l<6;l++)q.face([row(j,s,l),row(j+1,s,l),row(j+1,s,l+1),row(j,s,l+1)],
        [hue,cream,hue,edge,cream,0x7d4229][l],l===3?.19:.088);
      f.beam(row(j,s,1),row(j+1,s,1),.037,0xe3c78f,.19);
      if(j%2===0)f.beam(row(j,s,5),row(j,s,6),.065,pine,.1);
    }
    q.face([row(j,1,6),row(j+1,1,6),row(j+1,-1,6),row(j,-1,6)],j%2?0xbc7b45:0xb47540,.11);
    if(j<2||j>=6){
      const ps=[row(j,1,5),row(j+1,1,5),row(j+1,-1,5),row(j,-1,5)].map(([x,y,z])=>[x,y-.04,z]);
      q.face(ps,j%2?pine:0xc5894b,.14);f.beam(ps[0],ps[3],.022,oak);
      if(j===6||j===1){
        const a=j===6?j:j+1;
        q.face([row(a,1,5),row(a,-1,5),row(a,-1,6),row(a,1,6)],oak,.14);
      }
    }
  }
  for(const j of [0,9])for(let l=0;l<4;l++)
    q.face([row(j,1,l),row(j,-1,l),row(j,-1,l+1),row(j,1,l+1)],l===1?cream:l===3?edge:hue,.125);
  q.box(0,.405,L*.1,B*1.72,.086,.31,pine,.15);
  q.box(0,.425,-L*.314,B*1.72,.079,.36,edge,.14);
  // 缆桩、护舷旧轮胎、船眼、收拢的桨、竹筐与浮子线。
  q.pole(0,.905,L*.827,.062,.375,indigo,.09,7);
  q.box(0,1.02,L*.827,.278,.065,.056,oak);
  for(const s of [-1,1]){
    for(const u of [-.36,.171]){
      const x=B*(u>0?.998:1.023)*s;
      f.put(scupper,x,.29,L*u,1,1,1,0x252f34,0,Math.PI/2);
      f.beam([x,.47,L*u],[x*.78,.523,L*u+.091],.024,hemp,.13);
    }
    for(const [r,y,c] of [[.096,.62,cream],[.056,.602,0x182837]]){
      f.orb(s*B*(r>.08?.471:.494),y,L*.823,r,r,.084,c,.17,1);
    }
    f.beam([s*.21,.676,L*.18],[s*.325,.525,-L*.585],.04,hemp,.11);
    f.box(s*.226,.658,L*.268,.129,.044,.62,pine,.125,0,-.055);
  }
  for(let j=0;j<3;j++)f.put(coil,-.134,.605+.034*j,L*.666,.81-j*.06,.81-j*.06,1,hemp,.19,0,Math.PI/2);
  for(let j=0;j<6;j++)f.orb(B*.91,.564+Math.sin(j)*.03,.38*j-1.29,.081,.076,.085,j%2?0xe87032:cream,.2);
  f.pole(-.32,.316,.35,.166,.256,0x9e5b32,.09,9,.208);
  f.pole(-.32,.456,.35,.217,.042,hemp,.1,9);
  f.pole(-.32,.48,.35,.184,.017,indigo,.09,9);
  // 艉板的收边、舵柄、红白救生圈。舵从尾部伸入水里。
  const tail=-L-.07;
  q.beam([-.55*B,.718,-L],[.55*B,.718,-L],.082,edge,.13);
  q.box(0,.132,tail,.134,.752,.15,indigo,.13);
  q.beam([0,.43,tail],[.264,.896,-L+.49],.087,oak,.116);
  for(const s of [-1,1])f.box(s*.45,.878,-L*.95,.098,.323,.083,oak,.13);
  for(let j=0;j<4;j++){
    const z=L*(-.956+j*.095);
    f.box(0,.684-j*.028,z,.94*B,.023,.036,0xab6a39,.08);
  }
  if(type===0){
    q.box(0,.415,-.52,B*1.8,.09,.304,pine,.11);
    q.box(.04,.302,-.005,.713,.225,.385,edge,.105);
    // 一侧靠着卷好的渔网
    for(let j=0;j<5;j++)f.orb(-.63,.384,-1.04+j*.36,.155,.16,.234,j%2?0x6c9980:0x437675,.16);
    return;
  }
  const a=-L*.631,b=-.053*L;
  if(type===1){
    const shade=i%2?0x3488a8:0xc78d43;
    for(let k=0;k<10;k++){
      const ends=[k,k+1].map(j=>[.835*Math.cos(j*.314159),.848+.69*Math.sin(j*.314159)]);
      const [x,y]=ends[0],[u,v]=ends[1];
      q.face([[x,y,a],[x,y,b],[u,v,b],[u,v,a]],k===0||k===9?edge:shade,.19);
      for(let j=0;j<=4;j++){
        const z=a+(b-a)*j/4;
        f.beam([x,y,z],[u,v,z],.037,i%2?cream:oak,.148);
      }
    }
    for(const x of [-.815,.815])for(const z of [a,b])q.pole(x,.632,z,.031,.464,oak,.13,6);
  }else{
    const z=(b+a)*.5;
    q.box(0,.939,z,1.482,.876,b-a,cream,.147);
    q.box(0,1.232,z,1.499,.425,b-a+.016,0x245974,'#b38146');
    q.box(0,1.501,z,1.743,.122,b-a+.239,hue,.168);
    for(let x of [-.723,.723])for(let v of [a,z,b])f.box(x,1.254,v,.092,.51,.074,pine,.11);
    for(let x of [-.263,.263])for(let v of [a,b])f.box(x,1.251,v,.046,.45,.085,cream,.115);
    f.box(0,1.643,z,.843,.12,.681,cream,.22);
    f.box(0,.737,b,.54,.832,.09,edge,.14);
    q.box(0,1.002,a-.027,1.544,.079,.107,hue,.17);
    q.box(0,.713,a-.036,.71,.451,.088,edge,.19);
    for(let j=0;j<4;j++)f.box(0,.572+j*.091,a-.095,.565,.044,.038,cream,.22);
    for(const s of [-1,1]){
      q.box(s*.685,.738,a-.03,.074,.589,.115,hue,.18);
      q.box(s*.761,.826,z,.054,.098,b-a+.06,edge,.2);
      f.put(scupper,s*.789,.91,z-.23,1.29,1.29,1.29,0xec5436,.24,Math.PI/2);
      for(const t of [-1,1]){
        f.box(s*.815,.91,z-.23+t*.215,.105,.08,.131,cream,.24);
        f.box(s*.815,.91+t*.215,z-.23,.12,.141,.081,cream,.24);
      }
    }
    f.pole(.435,1.767,z-.22,.031,.479,indigo,.11,6);
    f.orb(.435,2.014,z-.22,.074,.082,.074,0xffbf62,1.5);
    f.box(0,1.566,z,1.822,.037,b-a+.33,cream,.2);
  }
  const mast=.372*L;
  q.pole(0,1.85,mast,.048,3.24,oak,.22,7,.037);
  q.box(0,2.935,mast,1.36,.049,.044,hemp,.25);
  for(const s of [-1,1]){
    f.beam([s*.69,2.935,mast],[s*.533,.6,L*.55],.015,hemp,.18);
    f.pole(.551*s,2.795,mast,.086,.212,0xffca79,1.08,7,.059);
  }
  f.beam([0,3.368,mast],[0,1.582,a],.016,hemp,.21);
  q.face([[0,3.384,mast],[.09,3.061,mast-.498],[0,3.063,mast]],edge,.3);
  q.face([[0,3.384,mast],[.09,3.061,mast-.498],[.196,3.304,mast-.677]],edge,.3);
}

export function moor(ctx,level,quays){
  // 坞内没有通航需求，水线由原地形定义。轮胎等细件只在近岸显示。
  const root=new T.Group(),detail=new T.Group(),water=new T.Group();
  root.name='沙坡尾 · 舢板泊位';root.userData.noFarCull=true;
  root.position.set(-821,level,131);
  root.add(detail,water);
  const hull=masonry(ctx,root,'鹭江 · 木船'),fine=masonry(ctx,detail,'鹭江 · 渔具'),shade=masonry(ctx,water,'鹭江 · 水影');
  const moorings=[];
  for(const [i,entry] of FLEET.entries()){
    const [index,d,len,type,hue,edge,da]=entry;
    const [ax,az,ux,uz,,ox,oz,top]=quays[index];
    const bz=len*.5-1.08;
    const h=Math.atan2(ox,oz)+da, x=ax+ux*d-ox*(len*.5+.74),z=az+uz*d-oz*(len*.5+.74);
    const X=x+821,Z=z-131;
    for(const part of [hull,fine,shade])part.at(X,0,Z,h);
    boat(hull,fine,i,len,type,hue,edge);
    const cs=Math.cos(h),sn=Math.sin(h),p=ax+ux*(Math.round(d/2.2)*2.2)+ox*.25-x,r=az+uz*(Math.round(d/2.2)*2.2)+oz*.25-z;
    const rope=[cs*p-sn*r,top-level+.68,sn*p+cs*r];
    const bow=[0,.982,len*.413],middle=[rope[0]*.45,.86,(bow[2]+rope[2])*.5];
    fine.beam(bow,middle,.03,hemp,.24);fine.beam(middle,rope,.03,hemp,.24);
    shade.orb(0,.009,-.21,1.47,.012,bz+1.239,0x12324d,.19,1);
    for(let j=0;j<20;j++){
      const u=j%2?1:-1,f=j*.046-.448,w=.53+.22*Math.sin(j*1.28);
      shade.orb(u*(1.26-f*f*2+Math.sin(j*4.7)*.133),.015,f*len,w*.08,.009,w*.71,j%4?0x318e9c:0xa3e6d4,.11,0,-f*.92);
    }
    moorings.push([x,z,h,len,index]);
  }
  const item=hull.finish({shadow:true});fine.finish();shade.finish({transparent:true,opacity:.42,receive:false});
  let clock=0;
  (ctx.onFrame??=[]).push(dt=>{
    const p=ctx.camera.position;
    const d2=(p.x+821)**2+(p.z-131)**2+p.y*p.y;
    root.visible=d2<820*820;if(!root.visible)return;
    detail.visible=d2<345*345;water.visible=d2<447*447;
    clock+=dt;
    const swell=.029*Math.sin(clock*1.58)+.016*Math.cos(clock*.8);
    detail.position.y=item.position.y=swell;
  });
  ctx.scene.add(root);
  ctx.moorings={root,moorings};
}
