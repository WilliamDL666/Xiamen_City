import {buildSurf} from './surf_stage.js?v=1012';
import {islandLights} from './wonder_island.js?v=1012';
import {actor} from './sky_gear.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
export const X=6309,Z=-7908,Y=2.16;
// 两条主路与检测净空的用例共用控制点。北弯向西让出雪峰侧墙位置。
export const promenades=[
 [[-118,29],[-86,25],[-56,24],[-26,20],[3,19],[32,23],[55,14],[84,2]],
 [[29,97],[29,59],[26,38],[28,20],[36.21,-5],[39.67,-23.12],[48.621,-33.41],[58.755,-35.16]]
];
export const games=[
 ['港口突围','真人 CS · 命中 8 次',-62,16,72],
 ['浪花大冲关','五段折返 · 旋杆与摆锤',-23,15,52],
 ['飞檐快递','跑酷登顶 · 逐级跳箱',18,15,58],
 ['攀云崖','攀岩 · 认准发光支点',56,-6,56],
 ['穿云竞速','飞越光环 · 滑翔翼计时赛',68,22,88]
];
export const rings=[[68,15,0],[52,23,-39],[-5,32,-46],[-68,33,-38],[-86,26,29],[-32,25,68],[31,19,59],[68,15,24]];
export const rocks=Array.from({length:14},(_,i)=>[55+Math.sin(i*.85)*2.5,1.36+i*.91,-17.9]);
export const pads=[[],[18,20,18,16,18,21,22,19,17,18].map((x,i)=>({x,z:7-i*4.02,h:.6+i*.77,r:i===0||i===9?2.12:1.68}))];
export const walls=[];
for(const [x,z,w,d] of [[-76,-18,11,3],[-65,-20,4,4],[-52,-22,9,3],[-79,-6,4,5],[-66,-9,8,3],[-49,-9,3,7],[-56,-1,8,3],[-72,3,7,3],[-46,6,4,3],[-85,-10,1,42],[-39,-10,1,42],[-62,-31,46,1],[-76,11,19,1],[-48,11,19,1]]){
 walls.push({x,z,w,d,h:w===1||d===1?3.3:2.4});
}
export const inside=(p,x,z,r=.24)=>Math.abs(x-p.x)<p.w*.5+r&&Math.abs(z-p.z)<p.d*.5+r;
const cream='#fff4cc',coral='#ff6346',yellow='#ffc139',navy='#15405a',teal='#02a997',mint='#72efd0',blue='#2c92db',cedar='#a56749';
const colors=[coral,teal,blue,yellow,navy];
export function buildPark(c){
 const T=c.THREE,q=fitout(T,c.scene,'枋湖 · 风浪冒险乐园'),{box:b,tube:t,beam:e,oval:o,sign,panel:p}=q,
 {sin,cos,PI}=Math,tau=Math.PI*2,root=q.root,solid=[...walls];
 root.position.set(X,Y,Z);
 const block=(x,z,w,d,h)=>solid.push({x,z,w,d,h});
 const seed=n=>{const v=sin(n*317.147)*48703.67;return v-Math.floor(v)};
 function canopy(x,z,r,H,col){
  t(x,0,z,.105,H,cream);t(x,0,z,.32,.17,navy);
  for(let j=0;j<12;j++){
   const at=(a,h)=>[x+r*sin(a*tau/12),h,z+r*cos(a*tau/12)];
   let C=j%2?col:cream;
   p([[x,H+.9,z],at(j,H),at(j+1,H)],C,.89+.13*cos(j*.52));
   p([at(j,H),at(j+1,H),at(j+1,H-.22),at(j,H-.22)],C,.83)
  }
  o(x,H+.94,z,.136,.21,.136,yellow)
 }
 function palm(x,z,h){
  let u=x+sin(x)*.98,v=z+cos(x)*.57;
  t(x,.01,z,1.35,.18,'#d2bda0');t(x,.19,z,1.2,.06,'#68b65d');e(x,0,z,u,h,v,.216,cedar,9);
  for(let j=0;j<11;j++){
   const a=j*2.4,r=2.7+1.14*seed(j+x),dh=seed(j+z)*1.7;
   let f=(l,y,w=0)=>[u+l*cos(a)-w*sin(a),h+y,v+l*sin(a)+w*cos(a)],C=['#258658','#46a85e','#75c950'][j%3];
   for(let s of [-1,1]){p([f(0,0),f(r*.51,.6+dh*.6),f(r*.55,.23+.62*dh,.64*s)],C);p([f(r*.51,.6+dh*.6),f(r*.55,.23+.62*dh,.64*s),f(r,dh-1.09)],C,.94)}
   if(j<3)o(u+.31*sin(a),h-.28,v+.31*cos(a),.22,.264,.22,'#db9142');
   if(j<7)o(x+.79*sin(a),.37,z+.81*cos(a),.46,.29,.46,j%2?'#81bf43':'#37aa5a',6)
  }block(x,z,.49,.49,h)
 }
 function arch(x,z,w,h,label,tag,C){
  for(let s of [-1,1]){
   const a=x+w*.5*s;
   t(a,0,z,.392,h,navy,10);t(a,.16,z,.49,.86,C);t(a,h-.7,z,.416,.362,cream);
   e(a,h,z,x,h+1.4,z,.32,C);o(a,h,z,.49,.49,.49,yellow,10);block(a,z,.92,.92,h)
  }
  b(x,h-1.35,z,w*.84,1.78,.52,C);b(x,h-1.22,z,w*.8,1.54,.65,navy);
  sign(x,h-1.18,z+.342,w*.782,1.47,label,navy,cream,0,tag);sign(x,h-1.18,z-.342,w*.782,1.47,label,navy,cream,PI,tag);
  for(let i=0;i<15;i++)o(x+(i-7)*w*.051,h+.46,z+.27,.079,.079,.079,cream)
 }
 function path(points,w,col='#f6d7a8'){
  const pts=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z))).getPoints(48);
  let prev;
  pts.forEach((v,i)=>{
   const dir=pts[Math.min(48,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();
   let cross=[-w-.22,-w,-w+.2,w-.2,w,w+.22].map(r=>[v.x+r*dir.z,.015,v.z-r*dir.x]);
   if(i)for(let j=0;j<5;j++)p([prev[j],prev[j+1],cross[j+1],cross[j]],[cedar,cream,col,cream,cedar][j],i%4===0?.96:1);
   prev=cross
  });
  return pts.map(v=>[v.x,v.z]);
 }
 function flags(x,z,u,v,H){
  const D=Math.hypot(u-x,v-z),N=Math.ceil(D/1.19),P=(i,r=0)=>[x+(u-x)*i/N,H-1.35*sin(PI*i/N)-r,z+(v-z)*i/N];
  for(let [a,d] of [[x,z],[u,v]])t(a,.01,d,.08,H,navy);
  for(let j=0;j<N;j++){
   e(...P(j),...P(j+1),.024,navy,4);p([P(j+.1),P(j+.75),P(j+.4,.62)],colors[j%4]);o(...P(j),.079,.1,.079,cream,5)
  }
 }
 // 花园、入口和弧形木栈道
 b(0,-.136,0,197,.13,84,'#93ce70');
 for(let i=0;i<62;i++){
  const a=i/62*tau,x=sin(a)*95,z=cos(a)*39;
  // 过滤旧椭圆花带。给起飞圆台、入口和靠外的攀岩台留出连续空间。
  if(z>26&&(x>14&&x<42||x< -74)||Math.hypot(x-68,z-20)<13.71||
      x>40&&x<73&&z< -13.6&&z> -33||x< -34&&x> -90&&z<15&&z> -34)continue;
  t(x,-.06,z,4.9+seed(i)*3,.055,'#70bd5c',11);
  for(let j=0;j<7;j++){
   let u=x+2.9*sin(5*j),v=z+2.3*cos(5*j);
   o(u,.76,v,1.49,1.07+seed(i+j),1.29,['#3d9269','#559e56','#218676','#72ac59'][j%4],7);
   o(u,1.58+seed(i+j),v,.68,.34,.69,j%2?'#ffd56b':'#f58e8a',6)
  }
 }
 const road=path(promenades[0],5);
 const spine=path(promenades[1],5.1);
 for(let [x,z] of [[-62,16],[-23,12],[18,10],[56,-6],[68,22]]){t(x,.018,z,7,.021,cream,32);t(x,.039,z,6.59,.016,'#f4bd85',32)}
 for(let i=-5;i<=5;i++)b(27+i*.76,.02,46,.43,.021,2.1,cream);
 arch(26,40,15,7,'风 浪 冒 险 乐 园','WAVE   ISLAND    /    XIAMEN',coral);
 for(let [i,[n,tag,x,z]] of games.entries())if(i!==1)arch(x,z,8.8,4.9,n,'0'+(i+1)+'    /    '+tag.split(' · ')[0],colors[i]);
 for(let [x,z] of [[14,39],[38,40],[-88,15],[-78,18],[-46,17],[-32,12],[-4,13],[5,9],[46,9],[72.46,-6.83],[82,18],[-89,-21],[5,-21],[31.11,-21.57],[76,-20],[-60,34],[-10,33],[48,32],[-98,35]])palm(x,z,5.7+seed(x)*3.6);
 for(let x of [-83,-51,-18,13,47])flags(x,26+sin(x)*2,x+29,27+cos(x)*3,6.3);
 // 观景咖啡岛、条纹伞和木平台
 t(-1,.039,27,8,.084,cedar,36);t(-1,.124,27,7.76,.013,'#e7ae76',36);
 canopy(-1,27,5.1,4,coral);t(-1,0,27,2.5,1.19,teal,24);t(-1,1.2,27,2.74,.13,cream,24);
 sign(-1,.51,29.62,2.45,.58,'海盐冰室',navy,cream);block(-1,27,4.54,4.54,1.32);
 for(let j=0;j<16;j++){const a=j*tau/16;t(-1+2.33*sin(a),1.33,27+2.33*cos(a),.12,.24,colors[j%4],10)}
 for(let x of [-81,-47,-30,49,78]){
  const z=x===78?6:31;canopy(x,z,3.18,3,colors[Math.abs(x)%4]);
  for(const s of [-1,1])q.bench(x+2*s,.02,z,2.8,s*PI/2);
 }
 // 集装箱战场
 b(-62,.016,-10,46,.072,42,'#e8b47f');
 for(const [i,w] of walls.entries()){
  let {x,z,w:a,d,h}=w,C=colors[i%5];
  b(x,.085,z,a,h,d,C);
  for(let j=-a/2+.35;j<a/2;j+=.65)for(let s of [-1,1])b(x+j,.22,z+s*d*.5,.109,h-.24,.098,C);
  for(let s of [-1,1]){
   b(x,h,z+s*d/2,a,.129,.128,cream);
   for(let u of [-1,1])t(x+u*a/2,.08,z+s*d/2,.087,h,navy,6)
  }
  if(a>2)sign(x,.83,z+d/2+.086,Math.min(3,a-.4),.68,'WAVE   /   '+String(i+1).padStart(2,'0'),navy,cream)
 }
 const course=buildSurf(c,root,block,actor);
 for(const [i,d] of pads[1].entries()){
  const {x,z,r,h}=d,C=colors[(i+1)%4];
  {
   b(x,.01,z,r*2,h,r*2,C);
   for(let s of [-1,1]){b(x+s*(r-.12),0,z,.18,h,2*r+.1,navy);b(x,h*.47,z+s*r,r*2,.12,.08,cream)}
   b(x,h-.128,z,r*2+.06,.14,r*2+.06,cream);b(x,h+.012,z,r*1.74,.016,r*1.74,C);
   sign(x,h*.54,z+r+.08,2,.54,'屋顶  /  0'+i,navy,cream)
  }
  for(let s of [-1,1])e(x+s*.61,h+.083,z+.29,x,h+.083,z-.33,.068,cream);
  if(i===9){t(x-1,h,z-.81,.062,2.7,navy);p([[x-1,h+2.7,z-.81],[x+.66,h+2.42,z-.81],[x-1,h+1.91,z-.81]],coral)}
 }
 // 跑酷台侧的屋顶、栏杆、通风百叶和踏板
 for(let i=0;i<9;i++){
  const {x,z,r,h}=pads[1][i],s=i%2?-1:1;
  for(let j=0;j<4;j++)b(x,h*.32+.114*j,z+r+.02,r*.79,.057,.073,navy);
  if(i>2){b(x+r*s,h*.46,z,.109,.63,1.62,blue);for(let j=0;j<5;j++)b(x+(r+.055)*s,h*.47+j*.117,z,.03,.029,1.29,cream)}
 }
 for(let j=0;j<10;j++){
  let x=29+sin(j)*1.77,z=6-j*3.37;
  if(j%2===0){t(x,0,z,.097,3.2,navy,7);o(x,3.3,z,.289,.289,.289,yellow)}
  else q.plant(x,.035,z,1.8)
 }
 // 攀岩馆立体折面、绳索、保护垫
 b(56,0,-21,14,15.94,5.3,navy);block(56,-21,14,5.3,16);
 b(56,0,-13,14,.24,10,'#6287c5');
 for(let i=0;i<7;i++)for(let j=0;j<7;j++){
  let u=49+i*2,v=.26+j*2.2;
  let corners=[[u,v,-18.24],[u+2,v,-18.24],[u+2,v+2.2,-18.24],[u,v+2.2,-18.24]];
  for(let k=0;k<4;k++)p([corners[k],corners[(k+1)%4],[u+1,v+1,-18+seed(i*7+j)*.14]],['#306696','#286fa7','#4290c4'][i%3],.73+.1*k);
  o(u+.32,v+.58,-17.98,.18,.12,.15,cream,6);
 }
 for(let [x,y,z] of rocks)o(x,y,z,.426,.211,.249,yellow,8);
 for(let x of [50,61])e(x,.25,-15,x,16,-17.5,.05,coral);
 sign(56,15.16,-18,10,1.1,'风 浪    /    攀 云 崖',navy,cream);
 t(68,.053,20,9,.045,navy,40);t(68,.103,20,8,.024,cream,40);t(68,.132,20,7.49,.019,blue,40);
 for(let x of [66.4,69.6])b(x,.158,20,.67,.026,6,cream);b(68,.158,20,3.3,.026,.65,cream);
 const festive=islandLights(c,q,block,pads[1],games,walls,road.slice(6),spine);
 // 休息区按人行路径散布，保留入口和游戏落点。
 for(let [x,z,w] of [[-87,17,10],[-10,10,6],[36,29.6,6],[-57,36,9],[85.46,16,6]]){
  for(let i=0;i<7;i++){
   const a=x+i*w/7;
   o(a,.24,z+.6*sin(i),1.08,.45,.86,i%2?'#36845e':'#86c757',7);
   for(let j=0;j<5;j++)o(a+sin(i*5+j)*.49,.71,z+.6*sin(i)+j*.103,.119,.137,.12,[coral,yellow,cream][j%3],5)
  }
 }
 const visitors=[[-80,30,1],[-45,32,4],[-60,18,3],[-14,13,4],[22,16,3],[63,21,2],[48,31,1],[2,29,3],[-4.431,28.874,-3],[30,37,1],[53,-9,3]].map(([x,z,a],i)=>{
  const u=actor(c,{hairStyle:['side','bob','pony'][i%3],top:['hoodie','tee','tee'][i%3],bottom:i%4?'pants':'skirt',topColor:colors[i%5],hairColor:['#58362c','#333041','#834a28'][i%3],bag:''});
  u.position.set(x,.063,z);u.rotation.y=a;root.add(u);return u
 });
 const first=root.children.length;
 q.flush();
 const body=root.children[first];body.castShadow=true;
 return {root,solid,course,animate(time,run,far){
   const night=c.U.uNight.value;
   body.material.color.setRGB(1-night*.648,1-night*.592,1-night*.43);
   festive(time);
   if(far)return;
   const near=c.camera.position.distanceToSquared(root.position)<180**2;
   visitors.forEach((v,i)=>{v.visible=near;if(near)v.userData.pose?.(i%4===1?'wave':'idle',time+i)});
   if(!run)course.animate(time)
 }}
}
