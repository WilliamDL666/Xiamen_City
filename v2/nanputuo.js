// 南普陀 · 桃红墙、青绿瓦、燕尾脊与两进回廊。局部坐标 x 为殿堂右手，-z 指向五老峰。
import {nanHalls} from './nan_halls.js?v=1012';
import {fitout} from './arcade_kit.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';

const {sin,cos,PI,abs,max,min}=Math;
const clamp=x=>max(0,min(1,x));
function local(x,z){x-=165.2;z+=12.9;return [x*.887+z*.4617,x*.4617-z*.887];}
const level=d=>5.5+1.08*clamp((d-51)/10)+1.8*clamp((d-99)/10)+1.08*clamp((d-144)/7);

// 原始高程在山脚向北突降。只处理寺内地块，边缘同原地形缓接，留出前方原有湖面。
export function nanGrade(g,h){
  for(let x=0;x<=410;x+=g.cell)for(let z=-260;z<=90;z+=g.cell){
    const [u,d]=local(x,z),k=(x-g.x0)/g.cell+(z-g.z0)/g.cell*g.nx;
    const weight=clamp(1-max(0,abs(u)-92,-13-d,d-177)/22);
    if(!weight||h[k]<1)continue;
    h[k]+=(level(d)-h[k])*weight;
  }
}

export function nanputuo(ctx,{at,face,HY,oldNan}){
  const T=ctx.THREE,root=new T.Group(),k=fitout(T,root,'南普陀 · 回廊与配殿'),lit=kitchen(T);
  const [x,z]=at(0);
  root.name='南普陀 · 五老峰前';root.position.set(x,0,z);root.rotation.y=face;ctx.scene.add(root);
  // 原始寺院地块的几何中心。只移走重复的通用楼壳，避开厦大与相邻街区。
  const old=[[76,29],[-41,-19],[54,37],[38,63],[-46,33],[-79,21],[-61,38],[-104,26],[-36,63],[32,114],
    [-34,94],[-92,62],[-86,92],[-58,114],[-129,84],[-82,123],[-54,142],[-143,110],[-75,149],[-115,150],
    [-148,137],[40,-22],[75,97],[51,100],[76,118],[67,125],[70,142],[38,164],[91,29]];
  for(const [u,d] of old){
    const [x,z]=at(d,u);
    ctx.cityHide.push({x,z,r:2});
  }
  ctx.city.hideAt(x,z,3);
  ctx.templeClearGrass=(x,z)=>{
    if(x<42||x>348||z< -212||z>80)return false;
    const [u,d]=local(x,z);
    return abs(u)<83&&d<177&&(d>=-7||(d>=-45&&abs(u)<26));
  };
  const prev=ctx.noTree;
  ctx.noTree=(x,z,sc)=>{
    if(x>45&&x<365&&z> -230&&z<80){
      const [u,d]=local(x,z);
      if(abs(u)<84&&d> -6&&d<168)return true;
    }
    return !!prev?.(x,z,sc);
  };
  const jade='#277166',patina='#194b4f',brick='#aa3929',wood='#73382a',gold='#ecae53',stone='#c9c3b3',white='#f5e8ce';
  const near=fitout(T,root,'闽南 · 丹楹与彩绘');
  let seed=337;
  const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const groundD=d=>level(d)+.195;
  // 石材跨院铺设，坡段做整宽台地，中轴另铺浅石御道。
  const meshPts=[],idx=[];
  const tile=(a,b,d0,d1,y0,y1)=>{
    const i=meshPts.length/3;
    meshPts.push(a,y0,-d0,b,y0,-d0,b,y1,-d1,a,y1,-d1);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  };
  const terraces=[-6,51,61,99,109,144,151,167];
  for(let j=1;j<terraces.length;j++){
    const a=terraces[j-1],b=terraces[j],y0=groundD(a),y1=groundD(b);
    tile(-82,82,a,b,y0,y1);
    for(const side of [-1,1]){
      const x=side*82;
      k.panel([[x,y0,-a],[x,y1,-b],[x,y1-.7,-b],[x,y0-.7,-a]],'#a69986');
      k.panel([[side*5.8,y0+.022,-a],[side*6.17,y0+.022,-a],[side*6.17,y1+.022,-b],[side*5.8,y1+.022,-b]],'#7d7466');
    }
    if(y1!==y0){
      const count=Math.round((y1-y0)/.18);
      for(let i=0;i<count;i++){
        const dy=(i+1)/count*(y1-y0),z=-a-(b-a)*(i+.5)/count;
        k.box(0,y0-.25,z,14,.256+dy,(b-a)/count+.008,i%2?'#b9b6ac':'#c2bdae');
        for(const sign of [-1,1])k.box(sign*7.08,y0+dy,z,.31,.16,(b-a)/count+.006,'#dcd5c0');
      }
    }
  }
  k.box(0,5.24,6,164,.47,.16,stone);
  // 放生池两块原始水面跨数据分块，以同一圈四角池岸包边。中心桥接南侧来路和天王殿。
  const bank=[[139.38,16.96],[170.93,29.25],[183.15,-4.35],[150.99,-16.51]].map(q=>local(...q));
  const edgeMix=(i,t)=>bank[i].map((v,j)=>v+(bank[(i+1)%4][j]-v)*t);
  const by=6.41;
  for(let i=0;i<4;i++){
    const [u,d]=bank[i],[v,e]=bank[(i+1)%4];
    const angle=Math.atan2(e-d,v-u),count=Math.ceil(Math.hypot(v-u,e-d)/2.75);
    const span=Math.hypot(v-u,e-d)/count;
    for(let j=0;j<count;j++){
      const [x,z]=edgeMix(i,(j+.5)/count);
      const gap=i%2===0&&abs(x)<4;
      k.box(x,by-3.53,-z,span+.03,3.82,.82,'#928878',angle);
      k.box(x,by+.19,-z,span+.046,.19,.99,'#e0d5bd',angle);
      if(gap)continue;
      const [a,b]=edgeMix(i,j/count);
      k.tube(a,by+.34,-b,.15,.74,stone,7);
      k.oval(a,by+1.13,-b,.171,.18,.17,white,7);
      k.box(x,by+.94,-z,span+.023,.14,.16,white,angle);
      k.box(x,by+.54,-z,span+.023,.13,.14,stone,angle);
      for(let m=1;m<=3;m++){
        const [a,b]=edgeMix(i,(j+m/4)/count);
        near.tube(a,by+.65,-b,.047,.33,stone,6);
      }
    }
  }
  for(let i=0;i<380;i++){
    const t=.032+.932*rnd(),q=.038+.915*rnd();
    const [a,b]=edgeMix(0,t),[c,e]=edgeMix(2,1-t),x=a+(c-a)*q,d=b+(e-b)*q;
    if(abs(x)<4.7||(Math.min(t,1-t,q,1-q)>.16&&rnd()<.84))continue;
    near.turn(x,by+.029+rnd()*.026,-d,[[.31+rnd()*.36,0,i%2?'#62a04f':'#379461'],[0,.031,'#92b247']],9,.87);
    if(i%7===0){
      near.tube(x,by,-d,.022,.38,'#589854',4);
      near.oval(x,by+.38,-d,.24,.14,.22,'#ee628e',6);
      for(let j=0;j<4;j++)near.oval(x+.15*cos(j*1.57),by+.46,-d+.15*sin(j*1.57),.116,.17,.113,'#ffbed2',5);
    }
  }
  const crossing=[[-44.6,4.12],[-38,6.97],[-34,7.07],[-28,7.56],[-22,7.92],[-16,7.89],[-10,7.56],[-5,7.05],[0,6.91],[4.65,groundD(4.65)]];
  for(let j=1;j<crossing.length;j++){
    const [a,A]=crossing[j-1],[b,B]=crossing[j],len=b-a;
    const count=Math.ceil(len/2.6);
    if(j===1||j===crossing.length-1){
      const n=Math.ceil(abs(B-A)/.18);
      for(let i=0;i<n;i++){
        const y=A+(B-A)*(i+(j===1?1:0))/n;
        k.box(0,y-1.27,-a-len*(i+.5)/n,5.94,1.27,len/n+.02,i%2?stone:'#c4b69f');
      }
    }else{
      tile(-2.89,2.89,a,b,A,B);
      if(j%2===0)k.box(0,B-3.09,-b,5.89,2.95,.92,'#7c7568');
    }
    for(const s of [-1,1]){
      const x=s*2.91;
      k.panel([[x,A,-a],[x,B,-b],[x,B-.73,-b],[x,A-.73,-a]],'#a39884');
      for(let i=0;i<count;i++){
        const d=a+len*i/count,y=A+(B-A)*i/count,Y=A+(B-A)*(i+1)/count;
        const t=-d-len/count;
        k.turn(x,y-.17,-d,[[.24,0,stone],[.23,.46,white],[.165,.54,stone],[.16,1.1,stone],[.23,1.17,white],[.178,1.29,stone]],8);
        k.oval(x,y+1.32,-d,.159,.217,.159,white,7);
        k.beam(x,y+.93,-d,x,Y+.93,t,.09,white,6);
        k.beam(x,y+.27,-d,x,Y+.27,t,.105,stone,6);
        for(let m=1;m<5;m++)near.tube(x,y+.25+(Y-y)*m/5,-d-len/count*m/5,.051,.72,stone,6);
        if(i===0&&j%2===1){
          lit.tube(x,y+1.49,-d,.24,.41,'#ffce78',7);
          k.turn(x,y+1.89,-d,[[.43,0,'#3a6459'],[.25,.118,jade],[0,.37,gold]],6);
        }
      }
    }
  }
  ctx.surfaces.push((X,Z)=>{
    if(X<135||X>182||Z< -29||Z>39)return null;
    const [u,d]=local(X,Z);
    if(abs(u)>2.92||d<crossing[0][0])return null;
    for(let i=1;i<crossing.length;i++){
      const [b,B]=crossing[i];if(d>b)continue;
      const [a,A]=crossing[i-1];return A+(B-A)*(d-a)/(b-a);
    }
    return null;
  });
  // 旧地形边缘有灰草纹，浅砂岩院心用真实石板周长、错缝和两色走边。
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(meshPts,3));geom.setIndex(idx);geom.computeVertexNormals();
  const paving=new T.MeshLambertMaterial({color:'#e4dbca',emissive:'#423834'});
  paving.userData.noToy=true;
  paving.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 courtyard;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncourtyard=position.xz;');
    shader.fragmentShader='varying vec2 courtyard;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uv=courtyard/vec2(1.35,.69),aa=max(vec2(.001),fwidth(uv)*.6);
      uv.x+=.5*mod(floor(uv.y),2.);
      vec2 seam=1.-smoothstep(vec2(.008,.014)-aa,vec2(.008,.014)+aa,.5-abs(fract(uv)-.5));
      float stone=fract(dot(fract(floor(uv)*vec2(.164,.349)),vec2(31.79,15.63)));
      float noise=sin(uv.y*37.2+cos(uv.x*5.54))*cos(uv.x*25.7);
      float band=abs(courtyard.x);
      float fine=1.-smoothstep(.08,.54,length(aa));
      diffuseColor.rgb*=(band<5.88?vec3(1.07,1.05,1.):vec3(.86,.88,.89))*(1.+fine*(.018*noise+.13*(stone-.5)-.39*max(seam.x,seam.y)));
    `);
  };
  const pavement=new T.Mesh(geom,paving);pavement.receiveShadow=true;root.add(pavement);
  // 主殿高于地面，依照主殿模型底面铺台明和须弥座，补齐台阶和可行走的台面。
  const podiums=[];
  for(const [d,w,h] of [[37,14.4,13.18],[80,17.52,15.41],[129,12.99,14.16],[164,13,11.71]]){
    const top=HY[d]?.y??level(d)+1.4,base=groundD(d),front=d-h;
    const stairs=Math.max(1,Math.round((top-base)/.17)),depth=stairs*.37;
    k.box(0,base-2.8,-d,2*w,top-base+2.7,2*h,'#9e9180');
    k.box(0,top-.24,-d,2*w+.36,.282,2*h+.38,stone);
    k.box(0,base-.22,-d,2*w+.44,.51,2*h+.42,'#b6a891');
    const half=min(5,w*.33);
    for(let i=0;i<stairs;i++){
      const z=-front+(stairs-i-.5)*.37,dy=(i+1)*(top-base)/stairs;
      k.box(0,base-.23,z,half*2,.23+dy,.386,i%2?stone:'#b5ad9e');
      for(const s of [-1,1])k.box(s*half,base-.23,z,.46,dy+.56,.382,'#d6ccba');
    }
    for(const s of [-1,1]){
      for(let x=half+.64;x<w-.11;x+=2.05){
        const width=Math.min(1.93,w-x);
        near.box(s*(x+.5*width),base+.33,-front+.02,width,top-base-.72,.14,'#bdb09c');
      }
      const x=s*(half+.1);
      k.turn(x,base,-front+depth,[[.38,0,stone],[.34,.17,white],[.24,.21,stone],[.23,.92,stone],[.32,.98,white],[.18,1.12,stone]],8);
      k.oval(x,base+1.28,-front+depth,.23,.25,.23,stone,7);
    }
    if(!oldNan&&d===37){
      for(let i=0;i<stairs;i++){
        const dy=(i+1)*(top-base)/stairs;
        k.box(0,base-.23,-d-h-(stairs-i-.5)*.37,half*2,.23+dy,.386,i%2?stone:'#b5ad9e');
      }
    }
    podiums.push({front,back:d+h,w,base,top,depth,half});
  }
  ctx.surfaces.push((X,Z)=>{
    if(X<42||X>348||Z>57||Z< -212)return null;
    const [u,d]=local(X,Z);
    if(abs(u)>82||d< -6||d>176)return null;
    if(abs(u)<18)for(const p of podiums){
      if(!oldNan&&p===podiums[0]&&d>p.back&&d<=p.back+p.depth&&abs(u)<p.half)return max(groundD(d),p.top-(d-p.back)*(p.top-p.base)/p.depth);
      if(d>p.back||abs(u)>p.w)continue;
      if(d>=p.front)return p.top;
      if(d>=p.front-p.depth&&abs(u)<p.half)return p.top-(p.front-d)*(p.top-p.base)/p.depth;
    }
    return d<=167?groundD(d):null;
  });

  function solid(u,d,w,h){
    const p=[[u-w,d-h],[u+w,d-h],[u+w,d+h],[u-w,d+h]].map(([u,d])=>at(d,u));
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    ctx.colliders.push({p,bb:[min(...xs),min(...zs),max(...xs),max(...zs)]});
  }
  // 歇山屋面：檐口沿两端起翘，屋面向脊部收窄。檐花与筒瓦在近景显示。
  function roof(X,D,y,w,h,rise,side=false,tone=jade){
    const W=w/2,H=h/2,steps=max(8,Math.round(w/.83));
    const p=(u,v,m)=>side?[X+v,y+m,-D-u]:[X+u,y+m,-D+v];
    const corner=min(1.43,w*.055);
    function surface(f,g,s){
      const u=f*(W-min(H*.63,W*.37)*g),v=s*H*(1-g);
      const m=rise*(.33*g+.67*g*g)+corner*abs(f)**5*(1-.47*g);
      return p(u,v,m);
    }
    for(const s of [-1,1]){
      for(let j=0;j<steps;j++){
        const f=j*2/steps-1,g=(j+1)*2/steps-1;
        for(let a=0;a<4;a++){
          const A=surface(f,a/4,s),B=surface(g,a/4,s),C=surface(g,(a+1)/4,s),E=surface(f,(a+1)/4,s);
          k.panel([A,B,C,E],tone,(j%2?.96:1.05)*(.76+.083*a));
          for(const t of [0,.5]){
            const q=f+(g-f)*t,u=surface(q,a/4,s),v=surface(q,(a+1)/4,s);
            near.panel([u,[u[0]+(side?0:.073),u[1]+.086,u[2]-(side?.073:0)],[v[0]+(side?0:.073),v[1]+.086,v[2]-(side?.073:0)],v],'#75aa88');
          }
        }
        const A=surface(f,0,s),B=surface(g,0,s);
        k.panel([A,B,[B[0],B[1]-.29,B[2]],[A[0],A[1]-.29,A[2]]],patina);
        k.beam(...A,...B,.082,'#d2c288',5);
        if(s===1)k.beam(...surface(f,1,s),...surface(g,1,s),.18,white,6);
      }
      for(let j=0;j<4;j++){
        const a=j/4,b=(j+1)/4;
        k.panel([surface(s,a,1),surface(s,a,-1),surface(s,b,-1),surface(s,b,1)],patina,.75+j*.089);
        for(const side of [-1,1])k.beam(...surface(s,a,side),...surface(s,b,side),.129,white,5);
      }
      const [a,b,c]=surface(s,1,s),tail=side?[a,b+.97,c-s*1.13]:[a+s*1.13,b+.97,c];
      k.beam(a,b,c,...tail,.139,white,6);k.oval(...tail,.13,.22,.136,gold,6);
    }
  }
  function lantern(x,y,z,s=1){
    k.tube(x,y-.28*s,z,.028,s*.3,wood,5);
    k.turn(x,y-.8*s,z,[[.14*s,0,gold],[.32*s,.13*s,'#d43625'],[.35*s,.36*s,'#f04825'],[.14*s,.54*s,gold]],10);
    lit.tube(x,y-.9*s,z,.102*s,.12*s,'#ffcc56',7);
    k.tube(x,y-1.19*s,z,.049*s,.33*s,'#cc3020',6);
  }
  function column(x,y,z,h){
    k.turn(x,y,z,[[.43,0,'#847669'],[.43,.22,stone],[.32,.46,white],[.26,.53,brick],[.24,h-.53,'#c44b31'],[.36,h-.37,gold],[.37,h,wood]],9);
    near.box(x,y+h-.44,z,1.13,.17,.71,'#306b63');
    near.box(x,y+h-.2,z,1.49,.19,.98,'#b48442');
  }
  function hall(u,d,w,h,high,name){
    const y=groundD(d),n=max(3,2*Math.floor(w/9)+1),bay=(w-2)/n;
    const front=-d+h/2,wall=front-1.57;
    k.box(u,y-2.65,-d,w+1,3.18,h+1,'#9a8773');
    k.box(u,y+.42,-d,w+1.44,.23,h+1.49,stone);
    k.box(u,y+.62,-d-.81,w-.81,high-.55,h-2.04,'#bb5737');
    k.box(u,y+high-.26,-d,w+.7,.56,h+.18,'#72301e');
    k.box(u,y+high+.31,-d,w+1,.18,h+.29,'#467862');
    k.box(u,y+high+.51,-d,w+1,.119,h+.29,'#ecbd75');
    solid(u,d+.8,w*.5-.4,h*.5-1);
    for(let i=0;i<=n;i++){
      const x=u-(w-2)*.5+i*bay;
      column(x,y+.6,front,high-.6);
      if(i===n)continue;
      const a=x+.5*bay;
      const door=i===(n-1)/2;
      const sill=door?.69:1.64;
      k.box(a,y+sill,wall,bay-.42,high-sill-.65,.31,'#592b20');
      k.box(a,y+sill+.16,wall+.155,bay-.68,high-sill-1.14,.11,'#3b4847');
      for(let j=-3;j<=3;j++)near.box(a+j*(bay-.74)/6,y+sill+.07,wall+.219,.061,high-sill-.83,.09,'#af522d');
      for(let j=0;j<3;j++)near.box(a,y+sill+.18+j*(high-sill-1.21)*.5,wall+.235,bay-.61,.097,.055,'#b05a33');
      if(door){
        for(let j=0;j<4;j++)k.box(u,y+j*.157,front+(3-j)*.411+.33,4.82,.163,.48,stone);
      }
      if(i===0||i===n-1||i%2)lantern(a,y+high-.09,front+.16,1.12);
    }
    k.box(u,y+high-.92,front+.27,4.47,1.36,.34,gold);
    k.sign(u,y+high-.84,front+.459,4.28,1.19,name,'#263e38','#ffe3a2');
    roof(u,d,y+high+.34,w+3.97,h+3.86,3.46);
    const peak=y+high+3.8;
    k.turn(u,peak,-d,[[.47,0,gold],[.26,.4,'#cd7136'],[.32,.69,gold],[0,1.32,gold]],8);
  }
  for(const side of [-1,1]){
    for(const [u,d,w,h,height,a,b] of [
      [51,35,31,15.8,6.78,'慈 善 楼','普 照 楼'],
      [48,77,30,16,7.72,'罗 汉 堂','海 会 楼'],
      [49,124,34,17,6.44,'功 德 楼','法 堂'],
      [45,158,25,12,5.9,'禅 堂','讲 经 堂']
    ])hall(u*side,d,w,h,height,side>0?b:a);
    for(const [lo,hi] of [[20,43],[61,95],[112,139],[151,166]]){
      const count=Math.floor((hi-lo)/4),y=groundD((lo+hi)*.5);
      for(const x of [22.7,27.2]){
        k.box(side*x,y+3.51,-(lo+hi)*.5,.36,.61,hi-lo+.87,wood);
        k.box(side*x,y+4.08,-(lo+hi)*.5,.49,.19,hi-lo+1.01,gold);
        for(let i=0;i<=count;i++){
          const d=lo+i*(hi-lo)/count;
          column(side*x,y,-d,3.62);
          if(i%2===0&&x===22.7)lantern(side*(x-1),y+3.51,-d,.77);
        }
      }
      k.box(side*25,y-.23,-(lo+hi)*.5,5.82,.4,hi-lo,'#afa68d');
      roof(side*25,(lo+hi)*.5,y+4.18,hi-lo+1.93,7.02,1.83,true);
    }
    // 前庭小放生池。浅水、荷叶、莲花和叠石在同一水线，中央保留礼佛通道。
    const px=side*28,Y=groundD(7);
    k.box(px,Y,-6,26,.25,13,'#436358');
    const water=new T.Mesh(new T.PlaneGeometry(25.74,12.78).rotateX(-PI/2),ctx.waterMat({lake:true,deep:[.013,.16,.115],shallow:[.067,.32,.19],amp:.048,foam:0,graze:.46}));
    water.position.set(px,Y+.28,-6);root.add(water);
    solid(px,6,13,6.5);
    for(const s of [-1,1]){
      for(const [x,z,w,h] of [[px,-6+s*6.51,26.7,.47],[px+s*13.03,-6,.47,12.92]]){
        k.box(x,Y-.1,z,w,.58,h,'#aaa597');
        k.box(x,Y+.47,z,w+.114,.089,h+.13,'#ded6c2');
        for(let i=0;i<=(w>h?10:5);i++){
          const a=i/(w>h?10:5)-.5;
          const X=x+(w>h?26.07*a:0),Z=z+(h>w?13*a:0);
          k.tube(X,Y+.53,Z,.144,.58,stone,6);
          k.oval(X,Y+1.14,Z,.179,.154,.179,white,7);
        }
        k.box(x,Y+.9,z,w>h?w:.12,.14,h>w?h:.12,white);
      }
    }
    for(let j=0;j<120;j++){
      const x=px+(rnd()-.5)*24,z=-6+(rnd()-.5)*11;
      if(abs(x-px)<5&&abs(z+6)<3)continue;
      near.turn(x,Y+.31,z,[[.32+rnd()*.19,0,j%2?'#78ac4a':'#499152'],[0,.021,'#a0c74b']],8,.87);
      if(j%4===0){
        near.tube(x,Y+.32,z,.018,.25,'#528e44',4);
        near.oval(x,Y+.65,z,.18,.15,.18,'#e8527e',6);
        for(let j=0;j<6;j++)near.oval(x+.117*cos(j),Y+.69,z+.127*sin(j),.081,.151,.091,'#ffbece',5);
      }
    }
  }
  // 逐座殿前铜炉，叠涩宝盖与镂空柱。
  for(const d of [17.7,60.9,110.41]){
    const Y=groundD(d),z=-d;
    k.turn(0,Y,z,[[1.23,0,stone],[1.23,.22,white],[.74,.28,patina],[.52,.91,'#614933'],[1.18,1.29,'#574732'],[1.29,1.57,'#8a6541'],[1.04,1.71,'#815b39'],[0,1.72,'#715339']],12);
    for(let i=0;i<6;i++)k.tube(cos(i*PI/3),Y+1.57,z+sin(i*PI/3),.067,1.28,'#72563a',7);
    k.turn(0,Y+2.79,z,[[1.59,0,gold],[1.63,.12,'#574f33'],[.73,.44,'#7a5f35'],[.44,.77,'#aa7d40'],[.23,.84,'#544831'],[.14,1.24,gold],[0,1.57,'#deb75b']],6);
    for(const sign of [-1,1]){
      near.beam(sign*.77,Y+1.01,z,sign*1.58,Y+1.83,z,.083,'#80562c',6);
      near.beam(sign*1.58,Y+1.83,z,sign*1.29,Y+1.68,z,.085,gold,6);
      near.oval(sign*1.59,Y+1.86,z,.107,.133,.107,gold,6);
      near.tube(sign*.77,Y+1.58,z+.46,.026,.84,wood,6);
    }
    for(let j=0;j<24;j++){
      const a=j*PI/12,co=cos(a),si=sin(a);
      near.oval(co*1.229,Y+1.427,z+si*1.229,.061,.06,.061,gold,5);
      near.beam(.78*co,Y+3.17,z+.78*si,1.52*co,Y+2.91,z+1.52*si,.034,'#a88548',5);
      if(j%4===0){
        near.beam(1.5*co,Y+2.86,z+1.5*si,1.83*co,Y+3.21,z+1.83*si,.071,gold,6);
        near.tube(1.64*co,Y+2.61,z+1.64*si,.022,.39,wood,5);
        near.turn(1.64*co,Y+2.49,z+1.64*si,[[.12,0,gold],[.089,.041,wood],[.06,.149,gold]],6);
      }
    }
    solid(0,d,1.07,1.09);
  }
  // 山门内侧的古榕、灌木和三角梅，成组种在石砌花境里。
  function garden(x,d,s){
    const y=groundD(d),z=-d;
    k.tube(x,y-.28,z,s,.63,'#96856e',10);
    k.tube(x,y+.29,z,s+.094,.14,'#ded2b8',10);
    k.tube(x,y+.43,z,s-.16,.059,'#56824e',10);
    k.turn(x,y+.41,z,[[.83,0,'#6e563d'],[.45,2.28,'#835a3b'],[.33,4.36,'#7c5b43']],7);
    for(let j=0;j<5;j++){
      const u=x+2.26*cos(j*2.4),v=z+2.27*sin(j*2.4);
      k.beam(x,y+2.17,z,u,y+4.43,v,.196,'#655036',5);
      k.oval(u,y+5.38+rnd()*1.94,v,2.77,2.34,2.54,['#226845','#418549','#7daa3b','#4f9448','#367842'][j],8);
    }
    for(let j=0;j<11;j++){
      const a=j*PI*2/11,u=x+s*.64*cos(a),v=z+s*.64*sin(a);
      k.oval(u,y+.78,v,s*.3,.61,s*.31,'#528d46',6);
      for(let i=0;i<3;i++)near.oval(u+.52*sin(i*2.1),y+1.14+rnd()*.34,v+.52*cos(i*2.1),.32,.215,.291,i%2?'#c83060':'#fc7191',5);
    }
  }
  for(const s of [-1,1]){
    for(const [u,d,r] of [[10.4,7,2.13],[45,10,3.14],[56,7,3.4],[66,12,3.2],[76,8,3.7],[18.3,21,2.37],[18,37,2.1],[12.2,55,2.71],[19.12,88,1.48],[17.8,119,2.44],[32,91,2.6],[49,93,3.21],[57,93,3.04],[64,95,3.96],[55,49,2.86],[38,49,3.14],[71,47,3.8],[68,75,3.72],[36,137,3.8],[56,136,3.1],[69,149,4.42]])garden(u*s,d,r);
    for(let i=0;i<13;i++)garden((76+rnd()*3.1)*s,20+11.15*i+rnd()*3,3.22);
    for(const d of (oldNan?[-2,12,26,40,63,91,113,139,162]:[-2,12,20,58,63,97,113,147])){
      const x=7.6*s,y=groundD(d),z=-d;
      k.turn(x,y,z,[[.43,0,stone],[.4,.17,white],[.24,.28,stone],[.19,1.4,stone],[.59,1.57,white]],6);
      lit.tube(x,y+1.53,z,.352,.68,'#ffe4a2',6);
      k.turn(x,y+2.17,z,[[.69,0,'#599080'],[.35,.21,patina],[.15,.41,jade],[.08,.57,gold],[0,.75,white]],6);
    }
  }
  if(!oldNan)nanHalls(ctx,root,{at,solid,groundD,podiums});
  const detail=near.flush();
  const deco=k.flush(),lamps=lit.mesh(true);root.add(lamps);const decorMain=deco.children[0];
  (ctx.onFrame??=[]).push(()=>{
    const p=ctx.camera.position,n=ctx.U.uNight.value;
    root.visible=(p.x-195)**2+(p.z+78)**2<1980**2;
    detail.visible=(p.x-195)**2+(p.z+78)**2+p.y*p.y<441**2;
    if(root.visible)for(const mesh of [decorMain,detail.children[0]])mesh.material.color.setRGB(1-.68*n,1-.69*n,1-.54*n);
  });
}
