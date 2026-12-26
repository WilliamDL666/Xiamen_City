import {fitout} from './arcade_kit.js?v=1012';
import {route,frame,contains,sweep,swing} from './surf_course.js?v=1012';
const {sin,cos,PI,abs}=Math;
const red='#ff3146',sky='#008ce9',aqua='#04e6d2',gold='#ffbe12',indigo='#0d3274',white='#fffdea',pink='#ff4086',orange='#ff7018';
function lagoon(T,parent,night){
 const mat=new T.ShaderMaterial({
 uniforms:{sec:{value:0},night},toneMapped:false,
  vertexShader:`varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 p;uniform float sec,night;
   void main(){
    vec2 q=p*.92;
    for(int j=1;j<=3;j++){
     float k=float(j);
     q+=.51/k*vec2(sin(q.y*k*1.64+sec*.6+k),cos(q.x*k*1.91-sec*.76+k));
    }
    float n=sin(q.x*3.4+sec)*.45+.55*cos(q.y*3.2+sec*.64);
    float edge=min(14.-abs(p.x),23.-abs(p.y));
    float foam=1.-smoothstep(.04,.26,edge+n*.2);
    vec3 col=mix(vec3(.008,.34,.72),vec3(.012,.78,.84),.52+.24*sin(q.y*.53+q.x*.46)+.14*n);
    col+=.22*smoothstep(.72,.98,n)+.11*smoothstep(.9,.99,-n);
 // 观众席灯带在波面上拉开折光，白天仍使用原水色。
 float bank=smoothstep(5.,14.,abs(p.x));
 float beam=pow(.5+.5*cos(.967*p.y+n*1.09),8.);
 vec3 light=mix(vec3(.01,.684,.92),vec3(1.,.286,.159),step(0.,p.x));
 col=mix(col,col*vec3(.39,.46,.651)+bank*beam*light*.81,night);
    gl_FragColor=vec4(mix(col,vec3(.85,1.,1.),foam),1.);
    #include <colorspace_fragment>
   }`
 });
 mat.userData.noToy=true;
 const m=new T.Mesh(new T.PlaneGeometry(28,46),mat);
 m.rotation.x=-PI/2;m.position.set(-17,.47,-12);parent.add(m);
 return t=>{mat.uniforms.sec.value=t}
}
export function buildSurf(c,parent,block,actor){
 const T=c.THREE,q=fitout(T,parent,'风浪赛场 · 主舞台'),{box:b,tube:t,oval:o,beam:e,panel:p,sign}=q;
 const waves=lagoon(T,parent,c.U.uNight),moving=[],audience=[],leds=[];
 // 喷水从看台前的六个喷嘴向池内抛射，终点另有两束庆祝水柱。共用一次绘制。
 const jets=[-1,1].flatMap(s=>[-21,-14,-6,7].map(z=>[z===7?-10+s*2.46:-17+s*13.71,z,s]));
 const count=jets.length*41,drop=new T.Object3D(),spray=new T.InstancedMesh(
  new T.SphereGeometry(1,5,4),new T.MeshBasicMaterial({color:'#d7fcff',transparent:true,opacity:.87,depthWrite:false,toneMapped:false}),count
 );
 spray.frustumCulled=false;spray.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(spray);
 for(const [x,z,s] of jets){
  if(z===7)t(x,.34,z,.24,3.31,indigo);
  const h=z===7?3.6:.82;
  t(x,h-.18,z,.184,.29,gold);t(x,h+.11,z,.117,.052,indigo)
 }
 function sprayAt(time,run,near){
  spray.visible=near;if(!near)return;
  let n=0;
  for(const [x,z,s] of jets){
   const won=z===7;
   if(won&&!run?.done)continue;
   for(let j=0;j<41;j++){
    const k=j*25.367+z,v=(time*(won?.67:.92)+j*.3867)%1;
    const h=won?3.76:.98,reach=won?1.98:2.24;
    drop.position.set(x+(won?s:-s)*v*(reach+.46*cos(k)),h+(won?21:7+sin(k))*v*(1-v)-(h-.48)*v*v,z+v*.51*sin(k*.91));
    drop.scale.setScalar(.033+.038*(.5+.5*cos(k)));drop.scale.y*=1.65;drop.updateMatrix();
    spray.setMatrixAt(n++,drop.matrix)
   }
  }
  spray.count=n;spray.instanceMatrix.needsUpdate=true
 }
 function parts(name,x,y,z,build){
  const k=fitout(T,parent,name);k.root.position.set(x,y,z);build(k);return k.flush()
 }
 function mast(x,z,h,C){
  t(x,.01,z,.43,h,C,14);t(x,.01,z,.65,.58,indigo);o(x,h,z,.44,.3,.44,C,12);
  for(const j of [.57,.73,h-.69,h-.53])t(x,j,z,.445,.095,white,14);
  block(x,z,.9,.9,h)
 }
 function lights(x,z,y,side){
  const a=x+side*.3;
  for(let j of [-1,1])e(x+j*.27,.1,z,x+j*.27,y,z,.059,indigo);
  for(let j=0;j<y-1;j++)e(x+.27*(j%2?1:-1),j,z,x+.27*(j%2?-1:1),j+1,z,.064,white);
  b(x,y,z,2.65,1.42,.3,indigo);
  for(let i=-1;i<=1;i++)for(const j of [.37,1.05]){
   const u=x+i*.84;
   e(u,y+j,z-.4,u,y+j,z+.4,.327,white,12);e(u,y+j,z-.45,u,y+j,z+.45,.259,'#fff39b',12)
  }
  t(a,0,z,.35,1,sky)
 }
 // 分色防撞围边、救生圈、观众看台
 b(-17,0,-12,28.6,.428,46.58,sky);
 for(let s of [-1,1]){
  const x=-17+14.14*s;
  b(x,.18,-12,.59,.48,46.7,white);b(-17,.08,-12+s*23.19,28.9,.55,.4,white);
  for(let j=0;j<46;j++){
   const z=-34.5+j;
   b(x,.63,z,.64,.13,.995,j%2?white:sky);
   o(x-s*.64,.52,z,.18,.172,.458,j%4<2?gold:red,8)
  }
  for(let j=0;j<6;j++){
   let z=6-j*7.42;const x1=x-s*.12;
   t(x1,.57,z,.069,2.91,white);o(x1,3.53,z,.129,.129,.129,gold);
   p([[x1,3.5,z],[x1,3.21,z-1.53],[x1,2.69,z]],j%2?pink:sky);
   if(j%2===1)for(let k=0;k<16;k++){
    const v=n=>[x1-.58*cos(n*PI/8),.84,z-.58*sin(n*PI/8)];
    e(...v(k),...v(k+1),.142,k%4?orange:white,8)
   }
  }
  const center=-17+s*16.7;
  for(let j=0;j<4;j++){
   const a=center+(j-1.45)*.91*s,h=.64+j*.47;
   b(a,0,-13.5,.96,h,24,indigo);b(a,h-.12,-13.5,1.08,.12,24,white);
   for(let i=0;i<21;i++){
    const z=-24.88+i*1.14;
    b(a,h,z,.56,.21,.89,[red,pink,gold,sky][(i+j)%4]);b(a+.26*s,h+.19,z,.13,.45,.89,[red,pink,gold,sky][(i+j)%4])
   }
  }
  block(center,-13.5,3.82,24,2.25);
  for(let j=0;j<13;j++){
   const z=-24.14+1.8*j;
   if(j%4===0)e(center+2*s,0,z,center+2*s,6.08,z,.115,indigo,9);
   const a=center+s*2.25,d=center-s*2.45;
   p([[a,5.78,z-.9],[a,5.78,z+.9],[d,6.53,z+.9],[d,6.53,z-.9]],j%2?white:(s>0?red:sky));
   b(d,6.14,z,.15,.39,1.8,j%2?white:(s>0?red:sky));
   if(j%2===1){
    const u=actor(c,{hairStyle:j%3?'bob':'side',top:'tee',bottom:'pants',topColor:[sky,gold,pink,red][(j+(s>0?1:0))%4],hairColor:'#442e2a',bag:''});
    u.position.set(center-s*1.65,.865,z);u.rotation.y=-s*PI/2;parent.add(u);audience.push(u)
   }
  }
  lights(center,-28,8,s);lights(center,2.5,7,s);
 }
 // 泳道中轴，浮标和远端大屏
 for(let j=0;j<54;j++)o(-17,.53,9.55-j*.69,.146,.13,.316,j%4<2?red:white,7);
 for(let s of [-1,1]){
  const x=-17+s*10;
  mast(x,-36.5,9.76,s>0?red:sky);lights(x+1.45*s,-36.6,9.66,s);
  for(let j=0;j<3;j++)e(x-.46,5.8+j,-36.5,x-3*s,8.9,-36.5,.105,gold);
 }
 b(-17,4.53,-36.31,18.38,5.07,.6,sky);b(-17,4.91,-36.24,17.8,4.29,.74,gold);
 sign(-17,5.12,-35.856,17.32,3.9,'浪 花  ·  大 冲 关',indigo,white,0,'W A V E    I S L A N D     /     X I A M E N');
 for(let j=0;j<27;j++)o(-25.66+j*.665,9.38,-35.92,.129,.129,.129,white);
 for(let j=0;j<5;j++){
  const z=-24+j*7.52;
  const C=j%2?orange:sky;
  t(-17,.46,z,.91,.86,C,18);t(-17,1.08,z,.96,.15,white,18);
  t(-17,1.23,z,.111,3.6,indigo);
  for(const s of [-1,1]){b(-17+s*.087,2.14,z,.076,2.5,1.26,C);sign(-17+s*.14,2.37,z,1.21,1.95,'0'+(s>0?j+1:5-j),C,white,s*PI/2)}
 }
 // 发令灯、入场台阶、终点拱和金钟
 for(let i=0;i<6;i++)b(-24,.04,12.14-i*.45,3.48,.225*(i+1),.46,i%2?sky:indigo);
 for(let s of [-1,1]){
  const x=-24+2.26*s;
  mast(x,7.66,3.43,sky);
  e(-24+1.81*s,1,12.35,-24+1.81*s,2.16,9.67,.061,gold);
  for(let j=0;j<3;j++)leds.push([j,parts('起跑信号',x,2+j*.46,7.66,k=>{
   k.oval(0,0,0,.47,.26,.47,j===2?aqua:j?gold:red,13)
  })]);
  mast(-10+s*3.24,9.64,8.51,red);
  for(let j=0;j<3;j++)t(-10+s*3.24,5+j*.44,9.64,.47,.237,white,14)
 }
 b(-10,7.55,9.64,6.56,1.65,.58,gold);
 for(let s of [-1,1])sign(-10,7.69,9.64+.32*s,6.29,1.34,'登 顶 终 点',indigo,white,s>0?0:PI,'F I N I S H');
 for(let j=0;j<12;j++)for(let k=0;k<2;k++)b(-12.75+j*.5,7.02+.26*k,9.64,.5,.26,.35,(j+k)%2?white:indigo);
 t(-10,3.79,9.51,.375,1.06,indigo);t(-10,4.75,9.51,.61,.141,gold,24);
 const bell=parts('终点 · 响铃键',-10,4.91,9.51,k=>{
  k.oval(0,0,0,.519,.372,.519,red,16);k.tube(0,.296,0,.32,.021,white,16);k.tube(0,.321,0,.26,.016,red,16)
 });

 q.flush();
 // 分段器械只按活动关节拆分，静态部分按批次合并。
 for(const {i,x,z,h,kind,r,square} of route){
  const C=kind==='ball'?red:kind==='slide'?orange:kind==='turn'?aqua:kind==='finish'?gold:i%2?sky:'#734aec';
  const obj=parts('跳台 '+(i+1),x,h,z,k=>{
   if(square){
    const base=kind==='slide'?.65:h-.32;
    k.box(0,-base,0,2*r,base,2*r,C);
    k.box(0,-.28,0,2*r+.034,.126,2*r+.034,white);
    k.box(0,0,0,r*1.78,.017,r*1.78,indigo);
    k.box(0,.018,0,r*1.652,.021,r*1.652,C);
    if(kind==='stair')for(const s of [-1,1])k.tube(s*(r-.22),-base,0,.181,base,gold)
   }else{
    if(kind==='ball'){
     k.turn(0,0,0,[[0,-1.49,indigo],[1.31,-1.1,red],[1.76,-.81,red],[1.82,-.5,red],[1.78,-.36,white],[1.731,-.27,red],[r,0,red],[r*.77,0,orange],[0,.016,red]],32);
     for(let j=0;j<12;j++){
      const a=j*PI/6;
      k.beam(1.31*sin(a),.005,1.31*cos(a),1.55*sin(a),.005,1.55*cos(a),.034,white)
     }
    }else{
     k.tube(0,-1,0,r,1,C,26);k.tube(0,-.39,0,r+.012,.141,white,26);
     k.tube(0,-.041,0,r*.88,.054,aqua,26);k.tube(0,.014,0,r*.79,.021,C,26)
    }
   }
   const ang=i<10?0:i<13?PI/2:PI;
   for(const s of [-1,1])for(const off of [-.24,.24]){
    const point=(a,b)=>[cos(ang)*a+sin(ang)*b,.055,sin(ang)*a-cos(ang)*b];
    k.beam(...point(s*.68,off-.25),...point(0,off+.26),.083,white)
   }
  });
  if(['slide','ball','disk'].includes(kind))moving.push(t=>{const d=frame(i,t);obj.position.set(d.x,d.h,d.z)});
  if(kind==='bar'){
   const pivot=x-2.85;
   parts('旋杆基座',pivot,h,z,k=>{
    k.tube(0,-1,0,.614,1.94,indigo);k.tube(0,.19,0,.63,.59,sky);k.oval(0,.98,0,.53,.33,.53,gold,12)
   });
   const a=parts('飞旋软杆',pivot,h+.51,z,k=>{
    for(let n=0;n<9;n++)k.beam(.24+.46*n,0,0,.24+.46*(n+1),0,0,.235,n%2?gold:red,14);
    k.oval(4.4,0,0,.26,.267,.267,red,12)
   });
   moving.push(t=>a.rotation.y=sweep(i,t))
  }
  if(kind==='pendulum'){
   const H=h+5.04;
   parts('悬索门架',x,H,z,k=>{
    for(let s of [-1,1]){
     const a=s*4.8;
     k.tube(a,-H+.42,0,.324,H,sky);k.tube(a,-H+.42,0,.529,1.6,red);
     k.beam(a,-1.54,0,a*.71,0,0,.126,gold);
     k.oval(a,0,0,.41,.41,.41,white,10)
    }
    k.beam(-4.8,0,0,4.8,0,0,.246,indigo,12);k.oval(0,0,0,.49,.49,.49,gold)
   });
   const pend=parts('软摆',x,H,z,k=>{
    k.tube(0,-3.42,0,.076,3.42,indigo);k.tube(0,-3.51,0,.165,.39,gold);
    k.oval(0,-4.17,0,.9,.91,.9,red,20);
    k.tube(0,-4.304,0,.919,.24,white,20);k.tube(0,-4.215,0,.93,.09,gold,20)
   });
   moving.push(t=>pend.rotation.z=swing(i,t))
  }
 }
 let time=0;
 return {animate(t,run){
  time=run?run.t:t;waves(time);
  for(let fn of moving)fn(time);
  for(const [j,m] of leds)m.visible=!run||run.count<2.7-j*.9;
  const near=c.camera.position.distanceToSquared(parent.position)<140**2;
  sprayAt(time,run,near);bell.position.y=run?.done?4.747:4.91;
  audience.forEach((body,i)=>{body.visible=near;if(near)body.userData.pose?.('wave',time*1.8+i)})
 },floor(x,z){
  if(x< -31.4||x> -2.6||z< -35.4||z>12.4)return 0;
  for(const a of route)if(abs(x-a.x)<4&&abs(z-a.z)<4){
   const d=frame(a.i,time);if(contains(d,x,z))return d.h+.05
  }
  if(z>9.68&&abs(x+24)<1.74)return .04+.225*Math.ceil((12.4-z)/.45);
  return z<=11.4?.48:.04
 }}
}

