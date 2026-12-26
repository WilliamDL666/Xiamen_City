// 演武运动场与上弦场分开。参考校方改造报道 https://news.xmu.edu.cn/info/1023/32785.htm
import {masonry} from './coast_batch.js?v=1012';
import {banyan} from './native_grove.js?v=1012';
import {prints} from './local_prints.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';
import {Y,L,R,lane,courts,stadium,toField,fromField,registerAthletics} from './yanwu_plan.js?v=1012';
import {newSportsGround} from './xmu_grounds.js?v=1012';
const pi=Math.PI, midnight='#164355',coral='#c84a32',ivory='#fff8df',rim=R-.3,green='#186c5a';
function doughnut(g,x,z,r,a=0,b=2*pi){
  g.beginPath();g.arc(x,z,r,a,b);g.stroke();
}
function lines(g,points,join=false){
  g.beginPath();for(const [x,z] of points)g.lineTo(x,z);if(join)g.closePath();g.stroke();
}
function pitch(g){
  const sector=(r)=>{
    g.beginPath();g.arc(0,L/2,r,0,pi);g.arc(0,-L/2,r,pi,2*pi);g.closePath();
  };
  sector(rim+lane*8+.58);g.fillStyle='#147e98';g.fill();
  sector(rim);g.fillStyle='#3e965d';g.fill();
  g.save();sector(rim-.13);g.clip();
  for(let j=-10;j<=10;j++){
    g.fillStyle=j%2?'#509e61':'#43965b';g.fillRect(-32.5,j*5,65,5.01);
  }
  g.restore();
  g.lineWidth=.116;g.strokeStyle=ivory;
  g.strokeRect(-32,-50,64,100);lines(g,[[-32,0],[32,0]]);
  doughnut(g,0,0,9.15);
  for(const s of [-1,1]){
    g.strokeRect(-20.16,50*s,40.32,-16.5*s);
    g.strokeRect(-9.16,50*s,18.32,-5.5*s);
    g.save();g.scale(1,s);doughnut(g,0,39,9.15,pi*1.207,pi*1.793);g.restore();
    for(const x of [-1,1]){
      g.save();g.scale(x,s);doughnut(g,32,50,1,pi,1.5*pi);g.restore();
    }
  }
  g.fillStyle='#ffffff';
  for(const z of [-39,0,39]){g.beginPath();g.arc(0,z,.198,0,2*pi);g.fill();}
  const trackColor=['#1683b7','#238dba'];
  for(let i=0;i<8;i++){
    g.strokeStyle=trackColor[i&1];g.lineWidth=lane+.012;sector(rim+lane*(i+.5));g.stroke();
  }
  for(let i=0;i<=8;i++){
    g.strokeStyle='#f1fcff';g.lineWidth=i===0||i===8?.131:.092;
    sector(rim+lane*i);g.stroke();
  }
  g.strokeStyle='#fbffed';g.fillStyle='#fff7e9';
  for(let i=0;i<8;i++){
    const r=rim+lane*(i+.5);
    g.save();g.translate(-r,-L/2);g.font='bold .847px Arial';g.textAlign='center';g.textBaseline='middle';
    g.scale(1,1.46);g.fillText(String(i+1),0,.86);g.restore();
    const z=-L/2+2*pi*lane*i;
    lines(g,[[-r-lane/2,z],[-r+lane/2,z]]);
    for(let a=-3;a<=3;a++){
      g.fillStyle=a%3?'#a1dfec':'#ffd890';g.fillRect(r-.45,a*12,.9,.14);
    }
  }
  g.strokeStyle='#ffffee';g.lineWidth=.185;
  lines(g,[[-rim,-L/2],[-rim-lane*8,-L/2]]);
}
function hoops(g){
  g.fillStyle='#66958e';g.fillRect(-9,-15.2,18,30.4);
  g.fillStyle='#bd735c';g.fillRect(-7.5,-14,15,28);
  g.lineWidth=.084;g.strokeStyle='#fffce9';
  for(const s of [-1,1]){
    g.save();g.scale(s,s);
    g.fillStyle='#4c968f';g.fillRect(-2.45,8.2,4.9,5.8);g.strokeRect(-2.45,8.2,4.9,5.8);
    doughnut(g,0,8.2,1.8);
    const angle=Math.acos(6.6/6.75);
    doughnut(g,0,12.425,6.75,pi+angle,pi*2-angle);
    for(const u of [-6.6,6.6])lines(g,[[u,12.425-6.75*Math.sin(angle)],[u,14]]);
    doughnut(g,0,12.425,1.25,pi,2*pi);
    g.restore();
  }
  doughnut(g,0,0,1.8);
  g.strokeRect(-7.5,-14,15,28);lines(g,[[-7.51,0],[7.51,0]]);
}
function groundPrint(ctx,root,w,d,pixels,draw,sites,name){
  const T=ctx.THREE,cv=document.createElement('canvas'),g=cv.getContext('2d');
  cv.width=pixels;cv.height=pixels*2;g.translate(cv.width/2,cv.height/2);g.scale(cv.width/w,cv.height/d);
  draw(g);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const geo=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2);
  const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.45,emissiveMap:tex,emissive:0xffffff});
  mat.userData.noToy=true;
  const m=new T.InstancedMesh(geo,mat,sites.length);m.name=name;m.receiveShadow=true;
  sites.forEach(([u,v],i)=>m.setMatrixAt(i,new T.Matrix4().makeTranslation(u,.001,v)));
  root.add(m);mat.emissiveIntensity=.14;
  ctx.onTod.push(t=>mat.emissiveIntensity=.124+.234*t.night);
}
function soccer(q,side){
  const {beam}=q;
  q.at(0,0,50*side,side<0?pi:0);
  for(const d of [-1,1]){
    const x=d*3.66;
    beam([x,0,0],[x,2.48,0],.111,ivory,.39);
    beam([x,0,2.09],[x,2.46,.71],.063,ivory,.372);
    beam([x,2.46,.71],[x,2.46,0],.076,ivory,.38);
    for(let j=0;j<=11;j++){
      const t=j/11;
      beam([x,t*2.44,0],[x,t*2.44,2.09-1.38*t],.014,ivory,.28);
    }
  }
  beam([-3.717,2.44,0],[3.717,2.44,0],.115,ivory,.42);
  for(let j=0;j<=35;j++){
    const x=(j/35-.5)*7.32;
    beam([x,0,2.09],[x,2.44,.71],.014,ivory,.28);
    beam([x,2.44,.71],[x,2.44,0],.014,ivory,.28);
  }
  for(let j=0;j<=11;j++){
    const t=j/11,z=2.09-1.38*t;
    beam([-3.66,t*2.44,z],[3.66,t*2.44,z],.014,ivory,.28);
  }
  q.at();
}

function hoop(q,x,z,d){
  q.at(x,0,z+d*12.425,d>0?0:pi);
  const {beam,box:b,pole}=q;
  b(0,.093,2.041,.61,.186,.552,midnight,.24);
  b(0,1.34,2.06,.206,2.615,.206,green,.347);
  b(0,.817,1.981,.341,1.55,.32,'#0c8183',.31);
  beam([0,2.52,2.06],[0,3.253,.51],.133,green,.32);
  for(const u of [-1,1])beam([0,2.36,2.06],[u*.63,3.441,.49],.056,green,.318);
  b(0,3.423,.393,1.802,1.07,.071,ivory,.33);
  b(0,3.44,.346,1.748,1.001,.042,'#a0d0da',.265);
  for(const u of [-1,1]){
    b(.301*u,3.286,.298,.04,.492,.042,ivory,.43);
    b(0,3.286+.232*u,.298,.637,.042,.042,ivory,.43);
  }
  b(0,3.05,.284,.192,.046,.15,coral,.29);
  const point=(t,h,w)=>[C(t)*w,h,S(t)*w],C=Math.cos,S=Math.sin;
  for(let j=0;j<12;j++){
    const a=pi*j/6,e=pi*(j+1)/6;
    beam(point(a,3.05,.232),point(e,3.05,.232),.023,'#e84a1b',.49);
    beam(point(a,3.04,.227),point(e,2.683,.129),.011,ivory,.356);
    beam(point(a,2.683,.129),point(e,2.683,.129),.013,ivory,.376);
  }
  q.at();
}
function equip(ctx,root,solids){
  const q=masonry(ctx,root,'演武 · 蓝跑道、篮板与海风看台'),{box:b,beam,pole,orb}=q;
  const a=prints(root,2,6),people=[],stand=[];
  for(const d of [-1,1])soccer(q,d);
  for(const [i,[x,z]] of courts.entries()){
    b(x,-.095,z,16.74,.181,30.02,'#9b9789',.21);
    for(const d of [-1,1])hoop(q,x,z,d);
    if(i%3===1){
      stand.push({x:x+2.68,z:z+5.9,y:0,ry:1.64,v:i%3+2},{x:x+5.03,z:z+6.16,y:0,ry:-1.79,v:i%5});
      orb(x+3.11,.128,z+6.42,.128,.128,.128,coral,.27,1);
    }
  }
  for(const d of [-1,1]){
    for(const z of [-25,-18,17,24]){
      const x=48.673*d;
      b(x,.203,z,1.39,.406,6.63,midnight,.23);
      for(let i=0;i<7;i++){
        const v=z+(.87*i-2.61);
        b(x,.484,v,.54,.132,.764,i%3===0?'#64b9b6':'#edf9f5',.32);
        b(x+.245*d,.783,v,.091,.583,.763,'#5297aa',.27);
      }
      for(let k=-3;k<=3;k+=2){
        const v=z+k*1.056;
        pole(x+d*.57,1.132,v,.054,2.254,ivory,.32);
        beam([x+d*.57,2.236,v],[x-1.055*d,2.544,v],.083,ivory,.36);
      }
      b(x-.19*d,2.409,z,1.78,.111,6.496,'#5893a4',.234,0,0,-d*.179);
      b(x-.949*d,2.47,z,.087,.031,6.231,'#ffdda5',1.295);
      if(d<0&&z<0)for(const i of [0,2,3,5])people.push({x,y:.049,z:z+(.87*i-2.61),ry:pi/2,v:i%4+2});
    }
  }
  for(const [x,z] of [[-48,-60],[-49,54],[48,57],[48,-35],[49,32],[-161,44],[-161,-45],[-88,53],[-88,-54]]){
    solids.push([x,z,.3]);
    const h=x< -87?10.5:14.5;
    pole(x,h/2,z,.165,h,'#718b97',.21,8,.091);
    pole(x,.405,z,.294,.81,midnight,.214);
    b(x,h,z,.314,1.27,2.9,midnight,.27);
    for(let i=-3;i<=3;i++)for(const j of [-1,1]){
      b(x+(x<0?.174:-.174),h+j*.264,z+i*.394,.17,.403,.349,'#fff2da',1.82);
    }
  }
  // 低栏绕开南北出入口。在跑道外缘与篮球场之间留出完整的纵向校道。
  for(const x of [-159.17,-90.346]){
    for(const [A,B] of [[-90,-60],[-51,12],[17,44],[54,x< -120?80:58]]){
      for(let h of [.325,1.37])beam([x,h,A],[x,h,B],.056,green,.24);
      for(let j=0;j<=B-A;j++)pole(x,.71,A+j,.028,1.423,green,.29,5);
    }
  }
  b(-49.85,2.726,-42.58,.362,2.65,7.015,midnight,.26);
  for(const z of [-45.07,-40.09])pole(-49.85,.813,z,.128,1.63,midnight,.25);
  a.plaque(-49.63,3.25,-42.58,6.652,1.26,'厦大  ·  演武运动场','YANWU SPORTS GROUND',midnight,ivory,pi/2);
  a.plaque(-49.63,1.998,-42.58,6.57,.951,'起跑线   •   400 米  /  800 米','',green,ivory,pi/2);
  for(const [i,z] of [-75.21,-36.4,-.12,30.59,67.36].entries()){
    const x=i===4?-107.74:-90.346;
    solids.push([x,z,1.157]);
    b(x,1.18,z,.238,2.33,2.35,green,.23);
    a.plaque(x+.147,1.74,z,2.19,.894,'演武篮球场',''+(4*i+1)+' — '+Math.min(19,4*i+4),green,ivory,pi/2);
    a.plaque(x+.147,.788,z,2.19,.736,'罚球线  ·  三分线','站上白线投篮',midnight,ivory,pi/2);
  }
  // 外弧按跑道留空，给海风遮阳的小叶榕、热身凳和候场球员都在白线之外。
  for(const sd of [-1,1]){
    for(let k=0;k<13;k++){
      if(k===6||k===2||k===11)continue;
      const t=pi*(k+.44)/13,r=49.32+1.16*Math.sin(k+sd);
      const u=r*Math.cos(t),v=sd*(L/2+r*Math.sin(t));
      const [x,z]=fromField(u,v);
      if(ctx.blockedB(x,z,Y)||ctx.ground(x,z)>.25+Y)continue;
      solids.push([u,v,.51]);banyan(q,u,-.235,v,6.9+1.66*Math.cos(3.11*k-.24),2.813*k);
      pole(u,.087,v,1.29,.39,'#a4a499',.18,16);
      pole(u,.291,v,1.16,.083,'#47854c',.19,16);
    }
    // 边线压条和旗帜与球门在同一坐标系。
    for(const x of [-32,32]){
      pole(x,.765,50*sd,.023,1.53,ivory,.35);
      q.face([[x,1.52,50*sd],[x+.564,1.38,50*sd+.13],[x,1.21,50*sd]],'#ffd051',.47);
    }
    for(const [x,z] of [[-51,-12],[-52,11],[52,-23]]){
      b(x*sd,.968,z,.755,2.043,2.05,green,.19);b(x*sd,2,z,1.1,.092,2.37,ivory,.21);
      solids.push([x*sd,z,1]);
      for(let i=0;i<12;i++)b(x*sd-.39*sd,.94,z-.857+i*.154,.079,1.74,.041,'#e8d2ad',.32);
    }
  }
  q.finish();a.finish();
  const fans=new ctx.THREE.Group();root.add(fans);
  const models=makeFolk(ctx.THREE);
  models.crowd(fans,people,'sit');models.crowd(fans,stand);
  return fans;
}

export function playYanwu(ctx){
  if(!newSportsGround)return;
  registerAthletics(ctx);
  const [x,z]=fromField(0,0);
  const T=ctx.THREE,root=new T.Group();root.name='厦门大学 · 演武运动场';
  root.position.set(x,Y,z);root.rotation.y=-.4538;ctx.scene.add(root);
  groundPrint(ctx,root,96,192,1024,pitch,[[0,0]],'演武 · 400 米蓝跑道');
  groundPrint(ctx,root,16.72,30,512,hoops,courts,'演武 · 十九片室外篮球场');
  const near=new T.Group();root.add(near);
  const solids=[];
  const h=ctx.sports.hoops.find(o=>o.id==='xmu_yw_1n');
  if(h&&!ctx.spots.some(p=>p.name==='演武运动场 · 篮球场'))ctx.spots.push({name:'演武运动场 · 篮球场',sub:'厦大 · 站上罚球线开始投篮',...h.ft,yaw:Math.atan2(h.x-h.ft.x,h.z-h.ft.z)});
  let fans;
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,d=(p.x-x+42)**2+(p.z-z+25)**2+p.y*p.y;
    root.visible=d<1580**2;
    near.visible=d<451**2;
    if(!near.visible)return;
    fans??=equip(ctx,near,solids);fans.visible=d<225**2;
  });
  function court(x,z){
    for(const [a,b] of courts)if(Math.abs(x-a)<8.36&&Math.abs(z-b)<15)return true;
    return false;
  }
  ctx.surfaces.push((x,z)=>{
    if(x< -166||x>132||z<387||z>680)return null;
    if(stadium(x,z))return Y;
    return court(...toField(x,z))?Y:null;
  });
  ctx.blockers.push((x,z,h)=>{
    if(x< -166||x>132||z<387||z>680||h>5.46||h<1)return false;
    const [u,v]=toField(x,z);
    if(Math.abs(u+49.85)<.25&&Math.abs(v+42.58)<3.55)return true;
    if(Math.abs(Math.abs(u)-48.673)<.74&&(Math.abs(v-20.5)<6.9||Math.abs(v+21.5)<6.9))return true;
    if(Math.abs(u+159.17)<.11||Math.abs(u+90.346)<.11){
      if(v>-90&&v< -60||v>-51&&v<12||v>17&&v<44||v>54&&v<(u<-120?80:58))return true;
    }
    for(const [a,b,r] of solids)if((a-u)**2+(b-v)**2<r*r)return true;
    if(u>=-89.7)return false;
    for(const [a,b] of courts)if(Math.abs(a-u)<.243&&Math.abs(Math.abs(b-v)-14.485)<.32)return true;
    return false;
  });
}
