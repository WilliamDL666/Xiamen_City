// 厦门市体育中心 · 800 米健身步道。外环与主场共用轴向，向体育馆侧避让舞台和网球围网。
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {makeAvatarParts} from './avatar_parts.js?v=1012';
import {playerLook} from './football_kit.js?v=1012';
import {figureMaterial} from './street_twin.js?v=1012';

const {cos,sin,PI,hypot,atan2}=Math;
export function outerLane(P,y){
  const n=320,shift=15.1,start=Math.asin(shift/130);
  const points=Array.from({length:n},(_,i)=>{
    const a=start+i*2*PI/n;
    return [124.6*cos(a),130*sin(a)];
  });
  const ratio=800/points.reduce((s,[x,z],i)=>{
    const p=points[(i+1)%n];return s+hypot(x-p[0],z-p[1]);
  },0);
  const line=points.map(([x,z])=>P(x*ratio,z*ratio-shift));
  return {id:'tyzx_outer',n:'体育中心外环',line,y:y+.13,lanes:5,laneW:1.32};
}

export function buildLoop(ctx,out,track){
  const T=ctx.THREE,{line,y,lanes,laneW}=track,n=line.length,w=lanes*laneW;
  const root=new T.Group(),k=fitout(T,root,'外环 · 路标与休息区'),lit=kitchen(T);
  root.name='体育中心 · 环形健身步道';ctx.scene.add(root);
  const cumulative=[0],axis=line.map(([x,z],i)=>{
    const [u,v]=line[(i+1)%n],len=hypot(x-u,z-v);
    cumulative.push(cumulative[i]+len);
    return {x,z,a:(u-x)/len,b:(v-z)/len,len};
  });
  function at(distance,offset){
    const d=((distance%800)+800)%800;
    let i=Math.min(n-1,Math.floor(d*n/800));
    while(i>0&&cumulative[i]>d)i--;
    while(i<n-1&&cumulative[i+1]<d)i++;
    const {x,z,a,b}=axis[i],t=d-cumulative[i];
    return [x+t*a+offset*b,z+t*b-offset*a,atan2(a,b)];
  }
  // 同一条折线承担碰撞、计时、道路标线和步幅推进。
  ctx.surfaces.push((x,z)=>{
    const [cx,cz]=out.C,r=hypot(cx-x,cz-z);
    if(r<109||r>154)return null;
    const [ux,uz]=out.u,A=(x-cx)*ux+(z-cz)*uz,B=-(x-cx)*uz+(z-cz)*ux+15.1;
    const q=hypot(A/124.6,B/130);
    if(q<.98||q>1.081)return null;
    for(const e of axis){
      const dx=x-e.x,dz=z-e.z,t=dx*e.a+dz*e.b,lat=dx*e.b-dz*e.a;
      if(t>=-.2&&t<=e.len+.2&&lat>=-.84&&lat<=w+.84)return y;
    }
    return null;
  });

  // 塑胶粒面和漆线共用一张沿行进方向铺开的纹理，不在弯道交叉。
  const c=document.createElement('canvas');c.width=1024;c.height=1024;
  const g=c.getContext('2d');g.fillStyle='#28788b';g.fillRect(0,0,1024,1024);
  const left=102,width=164;
  for(let i=0;i<lanes;i++){
    g.fillStyle=['#a73d34','#b44a3d','#bb4d40','#ad4038','#a33933'][i];g.fillRect(left+i*width,0,width,1024);
  }
  let seed=931;
  function rand(){return (seed=seed*16807%2147483647)/2147483647;}
  for(let i=0;i<47000;i++){
    g.fillStyle=i%2?'rgba(255,240,191,.1)':'rgba(47,11,10,.15)';
    g.fillRect(rand()*1024,rand()*1024,rand()*3+1,rand()*2+1);
  }
  g.fillStyle='#fff1d7';
  for(let i=0;i<=lanes;i++)g.fillRect(left+width*i-3,0,i===0||i===lanes?10:6,1024);
  for(let i=0;i<8;i++)for(const x of [45,978])g.fillRect(x,128*i,6,72);
  const map=new T.CanvasTexture(c);map.wrapT=T.RepeatWrapping;map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  const surface=new T.MeshLambertMaterial({map,side:T.DoubleSide,emissiveMap:map,emissive:'#705245'});
  surface.userData.noToy=true;
  const p=[],uv=[],idx=[];
  for(let i=0;i<=n;i++){
    const e=axis[i%n],b=axis[(i+n-1)%n],len=hypot(e.a+b.a,e.b+b.b);
    for(const offset of [-.82,w+.82]){
      p.push(e.x+(e.b+b.b)/len*offset,y,e.z-(e.a+b.a)/len*offset);
      uv.push(offset<0?0:1,cumulative[i]/8);
    }
    const j=i*2;
    if(i<n)idx.push(j,j+2,j+1,j+2,j+3,j+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  const top=new T.Mesh(geo,surface);top.receiveShadow=true;root.add(top);
  // 内缘为树池和看台之间的步行路，红色面层两边用石条收口。
  const edge=(i,offset,h)=>{
    const e=axis[i%n],b=axis[(i+n-1)%n],len=hypot(e.a+b.a,e.b+b.b);
    return [e.x+(e.b+b.b)/len*offset,y+h,e.z-(e.a+b.a)/len*offset];
  };
  for(let i=0;i<n;i++){
    for(const [lo,hi,col] of [[-5.3,-5.08,'#9b9e95'],[-5.08,-1.11,i%6?'#c8bfaf':'#b7aea3'],[-1.11,-.83,'#989888'],[w+.82,w+1.05,'#adb2aa']]){
      k.panel([edge(i,lo,-.056),edge(i+1,lo,-.056),edge(i+1,hi,-.056),edge(i,hi,-.056)],col);
    }
    for(const offset of [-.82,w+.82]){
      k.panel([edge(i,offset,0),edge(i+1,offset,0),edge(i+1,offset,-.21),edge(i,offset,-.21)],'#657379');
    }
  }
  const [sx,sz,yaw]=at(0,w/2);
  k.box(sx,y+.005,sz,w,.008,.18,'#fff8e8',yaw);
  // 起点前给每条跑道嵌白漆号码，数字顶部朝行进方向。
  for(let i=0;i<lanes;i++){
    const [x,z,a]=at(-1.17,laneW*(i+.5));
    const strokes=['12','01346','01236','1256','02356'][i];
    for(const id of strokes){
      const [u,v]=[[0,.47],[-.24,.23],[-.24,-.23],[0,-.47],[.24,-.23],[.24,.23],[0,0]][id];
      k.box(x+cos(a)*u+sin(a)*v,y+.005,z-sin(a)*u+cos(a)*v,u?.106:.58,.009,u?.5:.101,'#fff6d9',a);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const [x,z,a]=at(s*(10.6+3.4*i),-4.66);
      k.tube(x,y-.11,z,.21,.24,'#849294');
      k.tube(x,y+.13,z,.046,4.69,'#d0ceba');
      k.oval(x,y+4.83,z,.076,.083,.076,'#f6ca76',6);
      const flag=i%2?'#ee6333':'#158895';
      const X=x+.54*sin(a),Z=z+.54*cos(a);
      k.box(X,y+1.54,Z,.046,3.2,1.08,flag,a);
      for(let j=0;j<3;j++)k.box(X,y+1.61+j*.18,Z,.057,.084,1.02,'#ffe98e',a);
      for(const face of [a+PI/2,a-PI/2])k.sign(X+.034*sin(face),y+2.37,Z+.034*cos(face),1.02,.61,'RUN',flag,'#fff4de',face);
    }
    const [x,z,a]=at(s*11.6,-7.92);
    k.box(x,y-.22,z,3.74,.8,8.27,'#a89578',a);
    k.box(x,y+.51,z,3.96,.149,8.49,'#ded3be',a);
    k.box(x,y+.65,z,3.69,.1,8.23,'#669053',a);
    for(let i=0;i<8;i++){
      const t=i-3.5,X=x+t*sin(a),Z=z+t*cos(a);
      for(const sign of [-1,1]){
        const u=X+sign*1.17*cos(a),v=Z-sign*1.17*sin(a);
        k.oval(u,y+.99,v,.65,.46,.69,i%2?'#3d934e':'#85af3e',6);
        for(let j=0;j<4;j++)k.oval(u+rand()-.5,y+1.28+rand()*.17,v+rand()-.5,.18,.16,.16,i<4?'#f56664':'#ffd055',5);
      }
      if(i===1||i===6){
        k.tube(X,y+.74,Z,.17,3.54,'#714d36');
        k.oval(X,y+4.4,Z,2.72,1.92,2.41,'#30714c',8);
        k.oval(X+.33,y+5.26,Z-.29,2.21,1.54,1.93,'#5c9c4c',8);
      }
    }
  }
  for(let i=0;i<32;i++){
    for(let j=0;j<lanes;j++){
      const [x,z,a]=at(i*25+2.1,laneW*(j+.5));
      for(const s of [-1,1])k.box(x+.14*cos(a)*s,y+.008,z-.14*sin(a)*s,.097,.01,.63,'#fff3d5',a-.47*s);
    }
    const d=i*25;
    const [x,z,a]=at(d,-2.1);
    if(i===0)continue;
    k.tube(x,y-.16,z,.16,.41,'#4a6066');k.tube(x,y+.25,z,.067,4.25,'#314c56');
    k.box(x,y+4.44,z,1.47,.12,.48,'#314d63',a);
    lit.box(x,y+4.4,z,1.24,.055,.32,'#fff4c0',a);
    k.box(x+.41*cos(a),y+2.67,z-.41*sin(a),.66,1.51,.08,i%2?'#148ba0':'#ed6332',a);
    for(let j=0;j<3;j++)k.box(x+.41*cos(a)+.056*sin(a),y+3.05+j*.18,z-.41*sin(a)+.056*cos(a),.47,.058,.022,'#ffde8e',a);
    if(i%4===0){
      const [q,v,A]=at(d,-3.45);
      k.box(q,y-.16,v,2.32,1.33,.3,'#154b5d',A);
      for(const face of [A,A+PI])k.sign(q+.16*sin(face),y+.23,v+.16*cos(face),2.25,.74,d+' 米','#154b5d','#fffde6',face,'XIAMEN  /  RUN');
    }
    if(i%2===0||i===1||i===31)continue;
    for(const s of [-1,1]){
      const [u,v,ang]=at(d+s*3.9,-3.02);
      k.box(u,y-.16,v,1.82,.48,2.88,'#ccbe9f',ang);
      k.oval(u,y+.56,v,1.11,.69,1.34,'#479a59',7);
      for(let j=0;j<7;j++)k.oval(u+.73*sin(j),y+.97+rand()*.26,v+.83*cos(j),.25,.18,.22,j%2?'#ff975b':'#e95165',6);
      k.tube(u,y+.41,v,.153,3.09,'#764e39',7);
      k.oval(u,y+4.13,v,2.01,1.71,2.22,'#3e864c',8);k.oval(u+.26,y+4.89,v+.39,1.73,1.21,1.62,'#72ac4b',8);
    }
    const [u,v,ang]=at(d,-3.33);
    k.bench(u,y-.125,v,3.51,ang+PI/2);
  }
  // 南门计时拱。内侧门柱离开 1 道，外侧向篮球场前留净空。
  for(const side of [-1,1]){
    const x=sx+side*(w*.5+.69)*cos(yaw),z=sz-side*(w*.5+.69)*sin(yaw);
    k.box(x,y-.14,z,.58,4.95,.83,'#12475d',yaw);k.box(x,y-.14,z,.87,.67,1.08,'#86afac',yaw);
    k.box(x,y+1,z,.61,.46,.85,'#e97439',yaw);
    lit.box(x,y+1.53,z,.6,.08,.86,'#ffd264',yaw);
  }
  k.box(sx,y+4.1,sz,w+2.47,1.17,.96,'#0f485c',yaw);
  k.box(sx,y+5.27,sz,w+2.73,.17,1.19,'#ff7334',yaw);
  for(const a of [yaw,yaw+PI]){
    k.sign(sx+.493*sin(a),y+4.15,sz+.493*cos(a),w+2.32,1.04,'厦门体育中心   ·   800 米环道','#0f485c','#fff6de',a,'XIAMEN  SPORTS  CENTER    /    CITY RUN');
  }
  const decor=k.flush();root.add(lit.mesh(true));
  const lanesAt=[.5,2.5,3.5,1.5],runners=[];
  for(let i=0;i<22;i++)runners.push({s:(Math.floor(i/2)*800/11)+3+(i%2)*2.7,v:2.89+.31*(i%4),lat:lanesAt[i%4]*laneW,phase:i});
  const parts=makeAvatarParts(T);
  function spawn(i){
    const look=playerLook({team:i%2,keeper:false},i);
    look.topColor=['#16b6bb','#ff5a38','#ffbb37','#4174be','#fd9b91','#f7f7dd'][i%6];
    const body=parts.build(look),inner=body.userData.inner;
    if(inner){
      inner.material=figureMaterial(ctx,inner.material);
      // 跑步骨骼原地摆臂，包围球随外层位移，镜头背后的蒙皮无需送去绘制。
      inner.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.63);
      inner.frustumCulled=true;
    }
    body.scale.setScalar(.99+.055*(i%3));root.add(body);return body;
  }
  out.outer={at,root,runners};
  ctx.onFrame.push(dt=>{
    const cam=ctx.camera.position;
    const near=(cam.x-out.C[0])**2+(cam.z-out.C[1])**2;
    root.visible=near<1800**2;if(!root.visible)return;
    const night=ctx.U.uNight.value;
    decor.children[0].material.color.setRGB(1-night*.61,1-night*.6,1-night*.41);
    if(near>440**2){for(const r of runners)if(r.body)r.body.visible=false;return;}
    let fresh=0;
    for(const [i,r] of runners.entries()){
      const d=Math.min(dt,.08)*r.v;
      r.s=(r.s+d)%800;
      // 腿按实际路程推进，身体沿折线前后采样的切线转向，过接缝不横跳。
      const [cx,cz]=at(r.s,0),[u,v]=at(r.s-1.25,0),[q,p]=at(r.s+1.25,0);
      const a=atan2(q-u,p-v),x=cx+r.lat*cos(a),z=cz-r.lat*sin(a);
      if((cam.x-x)**2+(cam.z-z)**2+cam.y**2>154**2){if(r.body)r.body.visible=false;continue;}
      if(!r.body){if(fresh++>=1)continue;r.body=spawn(i);}
      const b=r.body;b.visible=true;b.position.set(x,y+.008,z);b.rotation.y=a;
      r.phase+=d/(.343*b.scale.z);b.userData.pose?.('run',r.phase,0,.343);
    }
  });
}
