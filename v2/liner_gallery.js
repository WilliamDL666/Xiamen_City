// 鼓浪屿号 · 海风廊。船坐标 (X,Y,Z高) → Three (X,Z,-Y)，所有物件随船转向。
// 同层静态件烘焙合批；门扇、数字屏和扶梯玻璃独立。无需新增灯、外部模型或全屏特效。
import * as T from 'three';
import {studio} from './room_studio.js?v=1012';

const brass='#d7a76b', amber='#ffe0a1', pearl='#fff1d9', oak='#905033', walnut='#533025',
  teal='#166477', ink='#142d43', dark='#192330', sky='#7ccbd1', red='#bd5840', tau=Math.PI*2;
const sides=[-1,1];
const ease=n=>{n=Math.max(0,Math.min(1,n));return n*n*(3-2*n)};
const level = z => Math.round(5 + (z - 14.08) / 3);

function face(parent,w,h,x,y,d,yaw=0,width=512,height=128) {
  const cv=document.createElement('canvas'); cv.width=width; cv.height=height;
  const tex=new T.CanvasTexture(cv); tex.colorSpace=T.SRGBColorSpace; tex.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:tex}); mat.userData.toy=true;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
  mesh.position.set(x,y,d);mesh.rotation.y=yaw;parent.add(mesh);
  return {mesh,tex,q:cv.getContext('2d')};
}
function plaque(parent,text,x,y,d,w,angle=0) {
  const {q}=face(parent,w,.38,x,y,d,angle);
  q.fillStyle='#113044';q.fillRect(0,0,512,128);
  q.fillStyle=q.strokeStyle='#ffde94';q.strokeRect(6,6,500,116);
  q.textAlign='center';q.textBaseline='middle';q.font='600 62px "Microsoft YaHei",sans-serif';
  q.fillText(text,256,67,470);
}

// 轿厢内局部 +z 是出口，顶层朝向与室内四层相反。两扇门全闭时换层，屏幕跟着报层。
function lift(parent,z,block) {
  const top=z>43, dir=top?-1:1, X=top?-22:-21, Y=top?-4.5:6.4, n=level(z);
  const a=studio(parent,X,z,-Y,top?Math.PI:0), b=a.box, leaves=[];
  const solid=(x,d,w,l)=>{
    const px=X+dir*x, py=Y-dir*d;
    block(px-w/2,px+w/2,py-l/2,py+l/2,z,z+2.77);
  };
  b(0,1.36,-2.14,4.13,2.72,.16,ink);solid(0,-2.14,4.13,.16);
  b(0,1.36,-2.045,3.58,2.59,.065,oak);
  b(0,1.47,-2,2.78,1.83,.06,brass);
  b(0,1.47,-1.955,2.71,1.76,.036,teal);
  for (let i=0;i<12;i++) {
    const r=tau*i/12;
    b(.46*Math.sin(r),1.53+.46*Math.cos(r),-1.925,.022,i%3?.17:.46,.04,brass,0,0,0,-r);
  }
  for(const r of [.29,.56]) a.put(new T.TorusGeometry(r,.016,5,36),brass,0,1.53,-1.9);
  b(0,.875,-1.83,3.45,.058,.075,brass);
  b(0,.015,-1.03,3.95,.03,2.29,pearl);
  b(0,.034,-1.05,2.89,.01,1.47,brass);
  b(0,.041,-1.05,2.79,.01,1.37,ink);
  b(0,2.71,-1.02,4.18,.16,2.35,ink);
  b(0,2.61,-1.07,3.28,.05,1.84,brass);
  b(0,2.58,-1.07,3.08,.04,1.65,amber);
  b(0,2.54,-.065,3.99,.39,.32,walnut);
  b(0,2.761,.075,4.31,.054,.37,brass);
  b(0,2.327,.075,2,.042,.31,amber);
  b(0,.04,.016,2.08,.05,.25,brass);
  for(const s of sides) {
    b(s*1.94,1.34,-1.04,.23,2.68,2.13,ink);solid(s*1.94,-1.04,.23,2.13);
    for(let i=0;i<4;i++)b(s*1.81,1.36,-.36-i*.48,.058,2.57,.46,i===2?teal:oak);
    b(s*1.68,.88,-1,.066,.064,1.8,brass);
    b(s*1.49,1.3,-.06,1.12,2.6,.34,walnut);solid(s*1.49,-.06,1.12,.34);
    for(const d of [-.24,.135]){
      b(s*1.48,1.23,d,1.08,2.28,.036,teal);
      b(s*.976,1.2,d,.085,2.4,.08,brass);
      b(s*1.87,1.2,d,.085,2.4,.08,brass);
      b(s*1.71,1.36,d,.04,1.94,.08,amber);
      const o=d<0?-1:1;
      b(s*1.265,1.39,d+o*.035,.26,1.1,.034,brass);
      b(s*1.265,1.39,d+o*.059,.223,1.05,.02,ink);
      for(let i=0;i<5;i++)a.cyl(s*1.265,1.03+i*.17,d+o*.078,.046,.02,i===(n>11?4:(n-5)/2)?amber:brass,Math.PI/2,12);
    }
    const leaf=studio(a.root),p=leaf.box;
    p(0,1.173,0,.944,2.33,.063,'#a97c52');
    for(const r of sides){
      p(.384*r,1.173,0,.032,2.33,.071,brass);
      p(.421*r,1.173,0,.017,2.33,.07,walnut);
      p(0,1.173+r*.953,0,.78,.018,.071,brass);
    }
    p(0,1.19,0,.24,.24,.074,brass,0,0,0,Math.PI/4);
    p(0,1.19,0,.18,.18,.08,ink,0,0,0,Math.PI/4);
    leaves.push(leaf.finish());
  }
  plaque(a.root,(top?'丽都':String(n).padStart(2,'0'))+'   /   乘客电梯',0,2.529,.108,1.96);
  // 舱内数字屏在关门后显示途经层数。
  const {q,tex}=face(a.root,1.77,.255,0,2.427,-.256,Math.PI);
  let old='',opened=-1;
  function set(open=1,number=n,arrow='') {
    if(opened!==open){opened=open;leaves.forEach((g,i)=>g.position.x=sides[i]*(.467+.99*open));}
    if(old===arrow+number)return;old=arrow+number;
    q.fillStyle='#092233';q.fillRect(0,0,512,128);q.fillStyle='#ffdb8a';q.textAlign='center';
    q.font='bold 82px sans-serif';q.fillText(arrow+'  DECK  '+String(number).padStart(2,'0'),256,95,480);tex.needsUpdate=true;
  }
  set();a.finish().name='铜木客梯 · '+n;
  return {X,Y,z,n,set,position:(t)=>[X,Y+dir*(1.55-3.04*t),z,X,Y-dir*5]};
}

function stairs(parent,{a:[ax,y,z],b:[bx,,end]},glass) {
  const k=studio(parent,0,z),b=k.box,dx=bx-ax,rise=end-z,mid=(ax+bx)/2;
  const L=Math.hypot(dx,rise),angle=Math.atan(rise/dx),dir=Math.sign(dx);
  const rail=(h,d,w,l,c)=>b(mid,rise/2+h,-y+d,L,w,l,c,0,0,0,angle);
  rail(-.275,0,.416,1.91,ink);rail(-.498,0,.034,1.94,brass);rail(-.535,0,.046,1.67,pearl);
  for(const s of sides){
    rail(-.11,.885*s,.45,.16,'#516d7a');rail(.12,.88*s,.049,.17,amber);
    rail(1,.913*s,.105,.129,dark);rail(.933,.913*s,.034,.092,brass);
    const pane=new T.Mesh(new T.BoxGeometry(L,.837,.033),glass);
    pane.rotation.z=angle;pane.position.set(mid,rise/2+.51,-y+s*.91);k.root.add(pane);
    for(let i=0;i<=5;i++)b(ax+dx*i/5,.506+rise*i/5,-y+s*.91,.034,.912,.05,brass);
    for(const t of [0,1]){
      const x=ax+dx*t,h=rise*t,edge=(t?dir:-dir);
      b(x+.22*edge,h+.46,-y+.91*s,.48,.92,.124,teal,.038);
      b(x+.22*edge,h+.994,-y+.91*s,.517,.11,.139,dark,.045);
      b(x+.47*edge,h+.76,-y+.91*s,.035,.26,.143,brass);
      b(x+.49*edge,h+.76,-y+.91*s,.019,.202,.092,amber);
    }
  }
  for(const t of [0,1]){
    const x=ax+dx*t+.38*(t?dir:-dir);
    b(x,rise*t+.012,-y,.76,.023,1.66,'#849399');
    for(let j=-9;j<=9;j++)b(x,rise*t+.025,-y+j*.078,.696,.01,.014,dark);
  }
  for(let j=0;j<26;j++){
    const x=ax+dx*(j+.5)/26,h=rise*(j+.48)/26;
    b(x,h-.085,-y,.424,.164,1.65,'#425768');
    b(x,h,-y,.417,.019,1.65,'#8498a6');
    b(x-.184*dir,h+.011,-y,.053,.019,1.59,brass);
    for(const s of sides)b(x,h+.011,-y+s*.766,.412,.016,.037,brass);
    for(let i=-7;i<=7;i++)b(x,h+.011,-y+i*.098,.33,.007,.011,dark);
  }
  // 井道侧壁、梯级下方封板，避免从下层看穿船壳。每次只显示邻近层细部。
  for(const s of sides){
    b(-33.52,rise/2,5.54*s,17.288,rise,.098,teal);
    for(let i=-3;i<=3;i++){
      b(mid+i*2.28,rise/2,5.47*s,.11,rise,.067,brass);
      b(mid+i*2.28,rise*.55,5.417*s,.046,1.16,.066,amber);
    }
    for(const h of [.24,2.72]) b(mid,h,5.46*s,14,.038,.08,brass);
  }
  b(-25.028,rise/2,1.212,.122,rise,8.278,walnut);
  for(let i=0;i<7;i++){
    const d=-2.375+1.191*i;
    b(-25.101,rise/2,d,.068,2.794,1.116,oak);
    b(-25.152,rise/2,d,.058,2.615,.916,brass);
    b(-25.207,rise/2,d,.059,2.56,.865,teal);
    b(-25.238,1.483,d,.06,1.306,.061,amber);
  }
  for(const d of [-4.28,1.16,4.117]){
    k.cyl(-27.197,-.213,d,.371,.119,brass);
    k.cyl(-27.197,-.284,d,.329,.056,amber);
  }
  b(-42.195,rise/2,0,.095,rise,11.16,oak);
  for(let i=-5;i<=5;i++)b(-42.114,1.5,i,.08,3,.052,brass);

  const g=k.finish();g.name='中央扶梯 · '+level(z);
  return g;
}

function runner(parent) {
  // 织带、回纹、罗盘花同绘在一张可平铺的地毯上，避免远视角出现锯齿细线。
  const {q,mesh,tex}=face(parent,78,3.58,16,.021,0,0,1024,512);
  mesh.rotation.x=-Math.PI/2; tex.wrapS=T.RepeatWrapping;tex.repeat.x=13;
  q.fillStyle='#134153';q.fillRect(0,0,1024,512);
  for(let i=-1;i<13;i++)for(let j=0;j<8;j++){
    q.beginPath();q.arc(i*86+(j%2)*43,j*64,57,Math.PI,2*Math.PI);
    q.strokeStyle='#206070';q.lineWidth=2;q.stroke();
  }
  for(const s of sides){
    q.save();q.translate(0,s>0?0:512);q.scale(1,s);
    for(const [y,h,c]of [[2,9,brass],[16,39,'#752f25'],[20,3,pearl],[48,3,pearl],[61,3,brass],[70,2,pearl]]){
      q.fillStyle=c;q.fillRect(0,y,1024,h);
    }
    q.fillStyle='#ffd287';for(let i=0;i<16;i++){
      q.beginPath();q.moveTo(i*64,36);q.lineTo(i*64+32,25);q.lineTo(i*64+64,36);q.lineTo(i*64+32,47);q.fill();
    }
    q.restore();
  }
  q.translate(512,256);q.scale(1.17,1);
  for(const r of [94,122,130]){q.beginPath();q.arc(0,0,r,0,tau);q.strokeStyle='#cfab73';q.stroke();}
  for(let i=0;i<8;i++){
    q.rotate(tau/8);q.fillStyle=i%2?'#82b3ae':'#e6b773';
    q.beginPath();q.moveTo(-13,23);q.lineTo(0,i%2?88:148);q.lineTo(13,23);q.lineTo(0,0);q.fill();
  }
  q.beginPath();q.arc(0,0,15,0,tau);q.fillStyle=pearl;q.fill();
}

function accommodation(parent,block) {
  const seats=[];
  const z=20.08,a=studio(parent,0,z),b=a.box,c=a.cyl,o=a.orb;
  const solid=(x,d,w,l,h=1.15)=>block(x-w/2,x+w/2,-d-l/2,-d+l/2,z,z+h);
  const light=(x,d,y=2.8,r=.32)=>{
    c(x,y,d,r,.06,brass);c(x,y-.036,d,r*.83,.048,amber);
  };
  function vase(x,d,y,scale) {
    c(x,y+.14*scale,d,.117*scale,.28*scale,teal,0,12,.077*scale);
    c(x,y+.285*scale,d,.084*scale,.039*scale,brass);
    for(let i=0;i<8;i++) {
      const r=i*tau/8,s=scale*Math.sin(r),t=scale*Math.cos(r);
      b(x+s*.07,y+(.49+i%3*.06)*scale,d+t*.07,.018*scale,(.51+i%3*.108)*scale,.018*scale,'#417b56',0,0,.34*Math.cos(r),-.34*Math.sin(r));
      o(x+s*.15,y+(.73+i%3*.115)*scale,d+t*.15,.093*scale,.082*scale,.093*scale,[red,pearl,'#f18a62'][i%3]);
    }
  }
  const books=(x,d,y,n)=>{
    for(let i=0;i<n;i++){
      const h=.26+i%3*.023;
      b(x+i*.094,y+h*.5,d,.088,h,.18,[red,teal,brass,pearl][i%4]);
      b(x+i*.094,y+.067,d,.085,.017,.191,brass);
    }
  };
  function settee(x,d,s,width=2.7) {
    solid(x,d,width,1.04);
    if(x<0)seats.push({at:[x-.72,-d-.163*s,z+.465,-s*Math.PI/2],exit:[x-.99,-d-.95*s,z]});
    b(x,.09,d,width-.15,.17,.91,walnut);
    b(x,.19,d,width-.04,.07,.97,brass);
    b(x,.32,d,width,.236,1.04,teal,.08);
    b(x,.72,d-.405*s,width,.842,.24,teal,.114);
    const count=width>1.8?3:1,span=(width-.34)/count;
    for(let j=0;j<count;j++){
      const X=x+(j-(count-1)/2)*span;
      b(X,.464,d+.077*s,span-.019,.18,.798,'#4d989c',.083);
      b(X,.805,d-.259*s,span-.016,.545,.215,'#35818d',.106,0,-.17*s);
    }
    for(const t of sides){
      b(x+t*(width/2-.09),.565,d,.182,.5,.98,teal,.086);
      if(width>1.8)b(x+t*(width/2-.505),.785,d+.069*s,.43,.425,.166,t>0?red:pearl,.078,.27*t,-.167*s,.24*t);
    }
  }
  function coffee(x,d){
    solid(x,d,1.38,1.36,.58);
    c(x,.071,d,.491,.14,brass);c(x,.269,d,.446,.305,walnut,0,20,.276);
    c(x,.448,d,.683,.064,brass,0,24);c(x,.507,d,.693,.065,pearl,0,24);
    vase(x-.191,d,.54,.67);
    for(const s of sides){
      c(x+.278,.555,d+s*.216,.133,.021,brass);
      c(x+.278,.613,d+s*.216,.073,.109,pearl);
      c(x+.278,.67,d+s*.216,.06,.01,walnut);
    }
  }
  runner(a.root);
  b(21,2.789,0,68.85,.097,3.763,pearl);
  for(const s of sides) {
    b(21,2.672,s*1.547,68.85,.21,.53,oak);
    b(21,2.56,s*1.283,68.85,.041,.05,amber);
    b(21,2.54,s*1.729,68.85,.027,.164,brass);
    // 封上原先仅有碰撞的空舱端面，木格栅围住电梯前厅。
    b(-12.93,1.42,7.26*s,.154,2.84,10.78,oak);
    for(let i=0;i<23;i++) {
      b(-13.045,1.424,(2.07+i*.466)*s,.095,2.826,.069,i%4?walnut:brass);
    }
    for(let i=0;i<=11;i++){
      const x=-9+6*i;
      b(x,1.562,s*1.835,.21,1.09,.087,walnut);
      b(x,1.567,s*1.762,.17,.806,.088,brass);
      c(x,1.575,s*1.673,.089,.62,amber,0,8);
      for(const h of [1.228,1.92])c(x,h,s*1.676,.102,.086,brass,0,8);
    }
    for(const x of [-6,6,18,30,42]) {
      if(s>0&&x===6)continue;
      b(x,1.089,s*1.797,1.272,1.842,.048,brass);
      b(x,1.089,s*1.752,1.232,1.792,.048,walnut);
      b(x,1.089,s*1.721,1.078,1.634,.031,oak);
      for(const t of sides)b(x+t*.799,1.239,s*1.785,.102,2.474,.151,brass);
      b(x,2.453,s*1.785,1.73,.076,.151,brass);
      b(x+.478,1.09,s*1.689,.139,.331,.053,dark);
      b(x+.476,1.178,s*1.654,.074,.021,.021,sky);
      b(x+.391,1.016,s*1.595,.235,.045,.065,brass);
    }
  }
  for(let i=0;i<12;i++) {
    const x=-12+6*i;
    b(x,2.637,0,.17,.206,2.656,walnut);
    b(x,2.532,0,.078,.018,2.656,brass);
    light(x+2.967,0,2.703);
  }
  for(const x of [9.412,12.588]){
    b(x,1.245,1.923,.164,2.49,.423,teal);
    b(x,1.245,1.69,.087,2.49,.061,brass);
  }
  b(11,2.49,1.688,3.371,.4,.104,brass);
  plaque(a.root,'705  /  海景套房',11,2.49,1.626,2.86,Math.PI);
  plaque(a.root,'客房   701 – 711    →',-13.127,1.799,-3.265,2.449,-Math.PI/2);

  // 电梯对面是海风书吧。保留走廊中线与后方扶梯口的连续通路。
  b(-18.947,.012,6.26,8.788,.022,6.912,brass);
  b(-18.947,.027,6.26,8.64,.015,6.761,teal);
  b(-18.947,.038,6.26,8.414,.008,6.546,ink);
  for(const x of [-21.003,-16.867]) {
    for(const s of sides)settee(x,6.28+s*1.896,-s,3.09);
    coffee(x,6.28);
    for(const r of [1.371]){
      c(x,2.779,6.28,r,.126,oak,0,32);
      c(x,2.688,6.28,r*.934,.068,brass,0,32);
      c(x,2.637,6.28,r*.906,.05,amber,0,32);
    }
  }
  for(const x of [-22.71,-20.811,-18.91,-17.01,-15.11]) {
    b(x,1.352,12.46,1.907,2.704,.34,walnut);
    b(x,.422,12.117,1.904,.814,.59,oak);
    for(const s of sides){
      b(x+.901*s,1.346,12.101,.074,2.691,.551,brass);
      b(x+.087*s,.535,11.779,.03,.24,.066,brass);
    }
    for(let j=0;j<4;j++){
      const h=.876+j*.548;
      b(x,h,12.103,1.825,.049,.666,oak);
      b(x,h-.039,11.852,1.727,.025,.04,amber);
      if(j<3) {
        books(x-.783,11.92,h+.029,j===1?13:7);
        if(j!==1)vase(x+.46,11.934,h+.028,.444);
      }
    }
  }
  solid(-18.91,12.14,9.514,.682,2.709);
  plaque(a.root,'海 风 书 吧',-18.91,2.423,11.717,2.468,Math.PI);
  // 舷侧休息椅、鲜花与行李。
  for(const x of [-16.127,-20.25]){
    settee(x,-10.852,1,2.587);coffee(x,-9.076);light(x,-9.72,2.744,.667);
  }
  for(const d of [-10.925,-2.682,3.37,9.185]){
    const x=-23.887;c(x,.518,d,.415,1.036,oak);c(x,1.036,d,.455,.058,brass);
    vase(x,d,1.077,1.37);solid(x,d,.889,.889);
  }
  for(const d of [-5.337,-6.319,-7.281]){
    const x=-14.085;b(x,.483,d,.543,.806,.757,d<-6?teal:red,.061);
    for(const s of sides){
      b(x,.483,d+s*.199,.56,.833,.06,brass);
      b(x,1.096,d+s*.18,.033,.476,.034,brass);
      for(const t of sides)o(x+t*.162,.067,d+s*.265,.049,.071,.049,dark);
    }
    b(x,1.347,d,.071,.062,.436,walnut);
  }
  solid(-14.085,-6.31,.572,2.738,1.39);
  // 705 套房增加会客区、衣柜及写字台灯，避开床、穿衣镜、舷窗和卧室入口。
  settee(22.227,11.207,-1,2.497);coffee(22.227,9.531);
  b(20.494,1.343,2.514,5.549,2.686,.76,walnut);
  solid(20.494,2.514,5.549,.76,2.686);
  for(let i=0;i<6;i++){
    const x=18.21+i*.911;
    b(x,1.39,2.916,.89,2.455,.08,oak);
    b(x,1.39,2.966,.77,2.306,.03,walnut);
    b(x+(i%2?-.287:.287),1.29,3.008,.031,.532,.065,brass);
  }
  vase(25.885,9.478,.806,1);books(25.929,8.75,.808,8);
  c(26.491,.847,6.966,.233,.086,brass);
  c(26.491,1.22,6.966,.034,.746,brass);
  c(26.491,1.619,6.966,.347,.411,amber,0,18,.221);
  // 舷侧衬墙和暖灯一直延伸至电梯口；用实体分格和灯带提供景深。
  for(const s of sides) {
    b(-18.84,2.748,s*6.988,11.45,.163,11.139,pearl);
    b(-18.84,2.638,s*1.462,11.484,.116,.196,oak);
    b(-18.84,2.575,s*1.431,11.431,.023,.076,amber);
    for(const x of [-23.901,-14.147]){
      b(x,2.644,s*7.201,.154,.161,10.628,oak);
      b(x,2.557,s*7.201,.084,.015,10.612,amber);
      for(const d of [2.974,5.986,8.998,11.278])light(x+s*.184,d*s,2.605,.147);
    }
    b(-24.59,1.386,s*7.939,.127,2.772,9.322,walnut);
    for(let i=0;i<4;i++){
      const d=s*(4.517+2.267*i);
      b(-24.492,1.437,d,.084,2.486,2.09,brass);
      b(-24.433,1.437,d,.047,2.401,2.003,teal);
      b(-24.398,1.379,d,.067,.843,.195,brass);
      b(-24.345,1.377,d,.067,.727,.144,amber);
    }
  }
  b(-24.588,1.361,0,.136,2.703,5.807,walnut);
  for(let j=-9;j<=9;j++)b(-24.498,1.351,j*.287,.084,2.684,.036,j%3===0?brass:oak);
  plaque(a.root,'海风书吧    /    客房',-24.446,1.857,0,3.132,Math.PI/2);
  for(const x of [-22.91,-19.844,-16.771,-13.691]){
    b(x,1.613,-12.587,2.824,1.9,.098,oak);
    b(x,1.612,-12.51,2.69,1.737,.087,teal);
    for(let i=0;i<12;i++)b(x-1.21+i*.219,1.612,-12.452,.031,1.66,.035,brass);
  }
  b(-21,.025,-4.598,3.797,.032,2.998,brass);
  b(-21,.045,-4.598,3.681,.017,2.875,ink);
  a.finish().name='海风书吧、编织回廊与七层舱房';
  return seats;
}

export function fitGallery(groups,floors,ramps,block) {
  const parentAt=z=>[...groups.values()].find(g=>g.userData.deckHeight===z);
  const cars=floors.map(f=>lift(parentAt(f.z),f.z,block));
  const seats=accommodation(parentAt(20.08),block);
  const well=groups.get('贯通楼梯');
  const glass=new T.MeshStandardMaterial({color:'#9bddd9',transparent:true,opacity:.38,roughness:.27,depthWrite:false});
  glass.userData.toy=true;
  // 左右两组梯段重复使用同一批几何体和材质。
  const first=[stairs(well,ramps[0],glass),stairs(well,ramps[1],glass)];
  const flights=ramps.map(({a:[,,z]},i)=>{
    const g=i<2?first[i]:first[i%2].clone();
    if(i>=2)well.add(g);
    g.position.y=z;g.name='中央扶梯 · '+level(z);return g;
  });
  const base=studio(well,0,14.08);
  base.box(-33.5,-.18,0,17.5,.286,11.19,teal);
  base.finish();
  function visible(aboard,y) {
    flights.forEach((g,i)=>{g.visible=aboard ? Math.abs(g.position.y+1.5-y)<7.9 : i>=8;});
  }
  function ride(z,target){
    const from=cars.reduce((a,b)=>Math.abs(a.z-z)<Math.abs(b.z-z)?a:b);
    const to=cars.find(c=>c.z===target);
    if(!to||from===to)return null;
    const dur=3.45+Math.abs(from.n-to.n)*.109;
    return {dur, pose(t){
      const going=t<dur*.5, car=going?from:to;
      const open=ease(1-(Math.min(t,dur-t)-.39)/.79);
      const ratio=ease((t-1.18)/(dur-2.36));
      car.set(open,Math.round(from.n+ratio*(to.n-from.n)),ratio>0&&ratio<1?(to.n>from.n?'▲':'▼'):'');
      return car.position(going?0:ease((t-dur+1.14)/1.14));
    },end(){from.set();to.set();}};
  }
  function escalator(i,up){
    const {a,b}=ramps[i],start=up?a:b,end=up?b:a,dx=end[0]-start[0],dir=Math.sign(dx);
    const dur=4.25;
    return {dur,pose(t){
      const r=Math.min(1,t/dur),x=start[0]+(dx+1.56*dir)*r-.78*dir;
      const p=Math.min(1,Math.max(0,(x-start[0])/dx));
      return [x,start[1],start[2]+(end[2]-start[2])*p,x+dir*3,start[1]];
    }};
  }
  return {visible,ride,escalator,seats};
}
