// 演武大桥观景平台。入口及近海铺装根据闽南网探访资料和三条底图步线。
// https://www.mnw.cn/xiamen/news/1230219.html
import {masonry} from './coast_batch.js?v=1012';
import {banyan} from './native_grove.js?v=1012';

const {sin,cos,PI}=Math, navy='#234b5a',ice='#ebf7ef',soft='#ffd392';
const stone='#d8ddd9',wood='#985b3b',gold='#d79251',shade='#305765';
const at=(x,y,z,r,t)=>[x+cos(t)*r,y,z+sin(t)*r];

export function bayDetail(ctx,kit,paths,blocks){
  const q=masonry(ctx,kit.root,'演武 · 海湾的光');
  const {box,beam,face,pole,orb}=q;
  const spots=[],pools=[[-556,898.6,5.5,5.5,1,0,1.703,0],
    [-566,913,2.55,2.43,1,0,1.714,0],[-543,899,2.55,2.43,1,0,1.704,0],[-577,898,2.58,2.42,1,0,1.704,0]];
  // 贴面定位，轨迹同一条折线上的两侧，即使引桥变坡、变宽也不悬空。
  for(const w of paths){
    const main=w.m.id===488970153,link=w.m.id===488970155;
    const side=(p,f,d,h)=>[p.x+f*(p.hw-d)*p.nx,p.y+h,p.z+f*(p.hw-d)*p.nz];
    for(let k=1;k<w.pts.length;k++){
      const a=w.pts[k-1],b=w.pts[k],mid=(a.s+b.s)/2;
      for(const s of [-1,1]){
        if((main&&s===1&&Math.abs(mid-314)<6)||(link&&mid<5))continue;
        const span=(d,h,r,v,c,g)=>face([side(a,s,d,h),side(b,s,d,h),side(b,s,r,v),side(a,s,r,v)],c,g);
        span(.11,1.059,.11,1.11,ice,'#ffdb94');
        span(.15,1.064,.15,1.099,ice,'#ffce73');
        span(.017,-.285,.1,-.35,ice,'#b5e5fb');
        span(.014,-.28,.014,-.11,'#dfe8e8','#637e8f');
        span(.63,.046,.8,.046,'#77abae','#3d697b');
        span(.83,.046,.87,.046,'#c49754','#c69d6e');
        if(k%5===2){
          const [x,y,z]=side(a,s,.13,1.22);
          pole(x,y+.125,z,.096,.16,ice,'#ffe6a1',8);
          pole(x,y+.229,z,.12,.05,navy,.16,8);
          spots.push(x,y+.12,z);
          // 内侧小块暖光落在铺地，朝桥外逐渐退为白光。
          if(b.y===1.65&&a.y===1.65&&a.hw>=3.3){
            const [X,Y,Z]=side(a,s,1.4,.055);
            pools.push([X,Z,2.28,1.32,a.nx,a.nz,Y,1]);
          }
        }
      }
    }
    entrances(ctx,kit,q,blocks,w);
    // 东、中、西三个海堤入口。标识在边线内侧，避开净宽和坡道。
    const tag=main?'西入口':link?'中入口':'东入口';
    const home=main?'世茂海峡大厦':link?'演武路':'海洋新村';
    const p=w.pts[main||link?w.pts.length-4:3],f=main||link?1:-1;
    const [x,y,z]=side(p,f,1.02,.04),ry=Math.atan2(p.nz*f,-p.nx*f);
    box(x,y+.2,z,1.21,.4,.57,stone,.17,ry);
    box(x,y+1.35,z,.99,2.33,.25,navy,.2,ry);
    box(x,y+2.56,z,1.14,.075,.32,ice,soft,ry);
    for(const turn of [0,PI]){
      const a=ry+turn,X=x+.13*sin(a),Z=z+.13*cos(a);
      kit.sign(X,y+1.78,Z,.961,.54,tag,navy,ice,a,'YANWU BRIDGE');
      kit.sign(X,y+1.22,Z,.961,.41,turn?home:'观景平台','#267781','#fff8db',a,turn?'出    口':'演武大桥');
      kit.sign(X,y+.67,Z,.961,.42,turn?'向 岸 边':'向 海 湾',navy,soft,a);
    }
    blocks.push([x,z,.58,y]);
  }
  const floor=1.695, px=-556,pz=898.6;
  // 低檐白亭。八柱和环梁接在一起，十六片浅弧形的木色吊顶扇面。
  for(let j=0;j<16;j++){
    const a=j*PI/8,b=a+PI/8;
    const pt=(r,h,t)=>at(px,floor+h,pz,r,t);
    if(!(j%2)){
      const [x,,z]=pt(3.2,0,a);
      pole(x,floor+1.6,z,.151,3.2,ice,.28,12,.115);
      for(const [h,r,d,c,g] of [[.24,.239,.47,navy,.3],[.48,.25,.046,gold,.54],[2.99,.205,.12,navy,.12],[3.09,.208,.052,soft,1.2]])pole(x,floor+h,z,r,d,c,g,12);
      beam(pt(3.2,2.7,a),pt(4.43,3.44,a),.102,ice,.35);
      beam(pt(3.2,2.55,a),pt(1.48,4.01,a),.132,ice,.34);
      blocks.push([x,z,.22,floor]);
    }
    beam(pt(4.48,3.46,a),pt(4.48,3.46,b),.18,ice,.24);
    beam(pt(4.46,3.388,a),pt(4.46,3.388,b),.078,soft,1.01);
    beam(pt(3.25,3.2,a),pt(3.25,3.2,b),.16,navy,.26);
    beam(pt(3.25,3.098,a),pt(3.25,3.098,b),.062,ice,soft);
    for(const [r,h,R,H,col] of [[4.47,3.56,2.64,3.85,'#d7f0ef'],[2.64,3.85,1.17,4.34,'#d1e4ef'],[1.17,4.34,.03,4.63,'#66bfc4']]){
      face([pt(r,h,a),pt(r,h,b),pt(R,H,b),pt(R,H,a)],j%2?ice:col,.18);
      face([pt(r,h-.117,a),pt(r,h-.117,b),pt(R,H-.117,b),pt(R,H-.117,a)],j%2?'#93593f':'#ac7651','#8a5034');
      beam(pt(r,h-.17,a),pt(R,H-.17,a),.093,ice,.55);
      beam(pt(r,h+.025,a),pt(R,H+.025,a),.054,ice,.42);
    }
    if(j%4===2){
      const t=a+PI*.18;
      for(let u=-3;u<=3;u++){
        const l=t+u*.104;
        for(const r of [2.34,2.46,2.58,2.7]){
          const [x,,z]=pt(r,0,l);
          box(x,floor+.431,z,.101,.082,r*.099,u%2?wood:'#b7764e',.33,-l);
        }
        if(u%3===0)beam(pt(2.5,0,l),pt(2.5,.408,l),.135,shade,.21,.25);
      }
      const [x,,z]=pt(2.5,0,t);
      blocks.push([x,z,.73,floor]);
    }
  }
  pole(px,floor+4.54,pz,.266,.43,navy,.23,14,.073);
  pole(px,floor+3.92,pz,.75,.078,ice,soft,20);
  pole(px,floor+4.126,pz,.066,.42,navy,.24,8);

  for(const [n,[x,z]] of [[-566,913],[-543,899],[-577,898]].entries()){
    pole(x,floor+.186,z,1.62,.37,stone,.144,28);
    pole(x,floor+.41,z,1.7,.102,ice,.199,28);
    pole(x,floor+.49,z,1.36,.081,'#3d603d',.1,24);
    for(let i=0;i<32;i++){
      const t=PI*i/16,a=at(x,floor+.306,z,1.627,t),b=at(x,floor+.306,z,1.627,t+PI/16);
      beam(a,b,.053,soft,.75);
      const [X,,Z]=at(x,0,z,1.531,t);
      box(X,floor+.5,Z,.268,.072,.29,i%2?wood:'#b97543',.28,-t);
    }
    banyan(q,x,floor+.43,z,n===1?4.1:3.65,n*1.6+1.05);
    for(let i=0;i<43;i++){
      const t=i*2.4,r=.54+Math.sqrt(i/43)*.72,X=x+r*cos(t),Z=z+r*sin(t);
      orb(X,floor+.672,Z,.27,.218,.255,['#1c653e','#477c33','#83a141'][i%3],.28);
      if(i%3!==0)orb(X,floor+.859,Z,.158,.122,.15,['#ee659b','#db3865','#fa9780','#f7b350'][(i+3*n)%4],.54);
    }
    blocks.push([x,z,1.74,floor]);
  }
  q.finish();
  // 灯心扎在护栏立柱顶，透过空气柔和扩散，复用场景夜间权重。
  const T=ctx.THREE,geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(spots,3));
  // 落在平直桥面的灯下反光与乔木、座凳的接触阴影。只画受光区，不做全屏后处理。
  const vertices=[],uv=[],id=[],quads=[];
  for(const [x,z,w,h,dx,dz,Y,mode] of pools){
    const off=vertices.length/3;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      vertices.push(x+dx*h*v+dz*u*w,Y,z+dz*h*v-dx*u*w);uv.push(u,v);id.push(mode);
    }
    quads.push(off,off+1,off+2,off,off+2,off+3);
  }
  const patches=new T.BufferGeometry();
  patches.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  patches.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  patches.setAttribute('lamp',new T.Float32BufferAttribute(id,1));patches.setIndex(quads);
  const wash=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{night:ctx.U.uNight},
    vertexShader:`attribute float lamp;varying vec2 xy;varying float m,d;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;xy=uv;m=lamp;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float night;varying vec2 xy;varying float m,d;
      void main(){
        float s=1.-smoothstep(.07,1.,dot(xy,xy));
        vec4 c=m<.5 ? vec4(.082,.151,.163,.32*s) : vec4(1.,.74,.431,.53*night*s*s);
        gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(66.,148.,d)));
      }`});
  const footprint=new T.Mesh(patches,wash);footprint.name='演武 · 灯下与树下';kit.root.add(footprint);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{night:ctx.U.uNight},
    vertexShader:`uniform float night; varying float strength;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.127;
        gl_Position=projectionMatrix*p;gl_PointSize=clamp(1480./max(-p.z,1.),4.,96.);
        strength=night*.76*smoothstep(0.,1.7,-p.z)*(1.-smoothstep(260.,618.,-p.z));}`,
    fragmentShader:`varying float strength;
      void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p);
        gl_FragColor=vec4(1.,.639,.245,strength*(exp(-17.*d)*.67+exp(-93.*d)));}`});
  const gleam=new T.Points(geo,mat);gleam.name='演武 · 栏灯';kit.root.add(gleam);
  ctx.onTod.push(t=>gleam.visible=t.night>.001);
}
function entrances(ctx,kit,q,blocks,w){
  const {box,orb,beam,pole}=q;
  const middle=w.m.id===488970155,west=w.m.id===488970153;
  const p=w.pts[west||middle?w.pts.length-1:0],f=west||middle?1:-1;
  const angle=Math.atan2(p.nz*f,-p.nx*f),s=sin(angle),c=cos(angle);
  const W=(x,z)=>[p.x+c*x+s*z,p.z-s*x+c*z];
  const level=2.065;
  q.at(p.x,level,p.z,angle);
  const label=(x,y,z,w,h,title,sub,front=true)=>{
    const [X,Z]=W(x,z);
    kit.sign(X,level+y,Z,w,h,title,navy,ice,front?angle:angle+PI,sub);
  };
  const hit=(x,z,r)=>{const [X,Z]=W(x,z);blocks.push([X,Z,r,level]);};
  // 岸边石板放在陆上。通路中央始终留出四米宽，植栽和座凳在两侧。
  const shelf=(x,z,w,d)=>{
    for(const i of [-1,1])for(const j of [-1,1]){
      const [X,Z]=W(x+i*w*.51,z+j*d*.51);
      if(ctx.ground(X,Z)<1.8)return false;
    }
    return true;
  };
  for(let i=-6;i<=6;i++)for(let j=0;j<8;j++){
    if(!shelf(i*.88,j+.5,.88,1))continue;
    box(i*.88,-.013,j+.5,.865,.073,.984,Math.abs(i)===3?'#78a3a3':['#d0caba','#e2dace','#ddd7ca'][(j+7+i)%3],.111);
  }
  for(const d of [-1,1]){
    if(!shelf(3.74*d,2.98,1.5,4.72))continue;
    box(3.74*d,.23,2.98,1.41,.436,4.65,shade,.28);
    box(3.74*d,.441,2.98,1.46,.085,4.7,ice,.45);
    box(3.85*d,.477,2.95,1.02,.059,4.56,'#38715a',.27);
    for(let j=0;j<26;j++){
      const x=(3.711+.246*sin(j*2.4))*d,z=1+j*.158;
      orb(x,.61,z,.37,.196,.32,['#407c49','#6da739','#266b4c'][j%3],.248);
      if(j%3)orb(x,.787,z,.18,.123,.167,['#f46781','#ff7f59','#e4b543','#d02d5a'][j%4],.385);
    }
    for(let j=0;j<5;j++)hit(3.74*d,1.06+j*.96,.83);
    for(const z of [1.06,4.92]){
      box(4.22*d,.989,z,.19,1.96,.19,navy,.32);
      box(4.22*d,2.013,z,.218,.31,.218,ice,soft);
      box(4.22*d,2.216,z,.282,.108,.282,navy,.24);
    }
    for(const x of [2.877,2.99,3.11])box(d*x,.502,2.99,.101,.093,3.24,wood,.22);
    for(const z of [1.6,4.29])box(d*2.97,.261,z,.26,.5,.18,shade,.28);
  }
  if(middle&&shelf(6.4,8,6.75,4.9)){
    const x=6.4,z=8;
    box(x,1.463,z,6.22,2.89,4.21,'#d9d2c5',.165);
    box(x,2.96,z,6.73,.28,4.83,navy,.18);
    box(x,3.161,z,6.68,.162,4.74,stone,.18);
    for(const d of [-1,1]){
      box(x+1.43*d,1.21,5.87,1.41,2.43,.14,shade,.35);
      box(x+1.43*d,1.08,5.793,.978,2.13,.07,'#906247',.23);
      box(x+1.43*d,2.261,5.759,1.2,.074,.16,ice,soft);
      box(x+2.74*d,1.42,5.77,.37,2.85,.31,stone,.25);
    }
    for(let j=0;j<19;j++)box(3.193,1.47,6+j*.222,.135,2.8,.126,wood,.245);
    label(x,2.53,5.866,2.4,.341,'公共卫生间','RESTROOM',false);
    const [cx,cz]=W(x,z);
    ctx.blockers.push((X,Z,Y)=>Y<5.1&&Y>1.4&&Math.abs(X-cx)<5&&Math.abs(Z-cz)<5&&
      Math.abs((X-cx)*c-(Z-cz)*s)<3.39&&Math.abs((X-cx)*s+(Z-cz)*c)<2.39);
    for(let j=0;j<22;j++){
      const X=10.06+.34*cos(j*2.26),Z=5.42+.218*j,h=2.7+sin(j*3.73)*.93;
      pole(X,h*.5,Z,.044,h,'#738444',.15,6,.027);
      for(let k=1;k<4;k++)orb(X+.22*sin(k+j),h*k*.31,Z,.41,.176,.34,['#41763a','#6c9c38','#3b8158'][k-1],.142,0,j*3,0,j*1.856);
    }
  }
  q.at();
}
