import {fitout} from './arcade_kit.js?v=1012';
import {glazing,tileFloor} from './atrium_finish.js?v=1012';
import {runway,posters,landings} from './ruby_show.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

// 用户实景 01、03。长中庭嵌在红楼南廊，圆厅、北厅、影城和天桥各自保留。单位米。
export const ruby=typeof location==='undefined'||!new URLSearchParams(location.search).has('oldruby');
const A=-77,B=-66.6,N=11,D=70,mid=(A+B)/2;
const snow='#fffcf7',ink='#3b3640',edge='#928984',silver='#d3d9de',red='#982037',rubyLit='#c73246';
const clamp=n=>Math.max(0,Math.min(1,n));
export function redCourt(ctx,inner,base,LV,Y0,toL,toW){
  const T=ctx.THREE,q=fitout(T,inner,'SM 二期 · 红宝石长中庭',base);
  const {box,sign,panel,beam,root}=q,glass=glazing(T,root,'#8eadb6',.21);
  const surfaces=[],floors=[],actors=[],flights=[],obs=[],trays=[];
  function block(x,z,w,d,k=0){obs.push([x,z,w/2+.22,d/2+.22,k])}
  // 天花和楼板共用同一孔洞。每层外圈留足横越通道，南北两端可掉头。
  function slab(k,x0,x1,z0,z1){
    const y=LV[k],w=x1-x0,d=z1-z0,c=(x0+x1)/2,z=(z0+z1)/2;
    surfaces.push([x0,x1,z0,z1,k]);floors.push([x0,x1,z0,z1,y+.008]);
    if(!k)return;
    const bottom=y-1.12;
    box(c,bottom,z,w,1.10,d,'#faf9f8');
    panel([[x0,bottom,z0],[x1,bottom,z0],[x1,bottom,z1],[x0,bottom,z1]],'#f0e9e3');
    for(let x=x0+1.2;x<x1-.4;x+=2.7){
      box(x,bottom-.054,z,.108,.083,d,'#ffe3a6');
      panel([[x-.061,bottom-.06,z0],[x+.061,bottom-.06,z0],[x+.061,bottom-.06,z1],[x-.061,bottom-.06,z1]],'#fffef8');
      for(let h=z0+1.8;h<z1-.1;h+=3.7){
        box(x+.28,bottom-.039,h,.15,.041,.15,'#b9b5ac');
        q.tube(x+.28,bottom-.055,h,.06,.032,'#ffffef',6);
      }
    }
  }
  slab(0,-88,-56,3,82);
  for(let k=1;k<4;k++){
    const l=k===2?-81.2:-88.21,r=k===2?-61.58:-55.82,f=k===2?4:-1.5,end=k===2?78:82.26;
    slab(k,l,r,f,N);slab(k,l,r,D,end);
    slab(k,l,A,N,D);slab(k,B,r,N,D);
  }
  tileFloor(T,root,floors,'#f5eee5',true);
  // 连续浅色石材飘板、分缝和透明栏杆。栏杆按扶梯实际平台断开。
  function balcony(x,z,u,v,y){
    const len=Math.hypot(u,v),a=Math.atan2(-v,u),x1=x+u,z1=z+v,m=x+u/2,n=z+v/2;
    box(m,y-1.098,n,len,1.086,.18,'#fffdfc',a);
    box(m,y-.99,n,len,.047,.203,'#fff9dd',a);
    box(m,y-.074,n,len,.123,.224,'#b8b2ab',a);
    box(m,y+1.083,n,len,.048,.066,'#877971',a);
    box(m,y+1.122,n,len,.014,.062,'#f2e9da',a);
    const count=Math.ceil(len/1.46);
    for(let j=0;j<count;j++){
      const t=j/count,U=u/count,V=v/count,b=x+u*t,h=z+v*t;
      glass.panel([b,y+.04,h],[b+U,y+.04,h+V],[b+U,y+1.086,h+V],[b,y+1.086,h]);
      box(b,y+.04,h,.021,1.049,.023,'#9daeb3',a);
      box(b+U*.16,y+.04,h+V*.16,.08,.062,.068,edge,a);
    }
    box(x1,y+.01,z1,.047,1.09,.047,silver);
  }
  function intervals(k,x){
    const gates=flights.filter(e=>Math.abs(e.x0-x)<.05&&e.k===k||Math.abs(e.x1-x)<.05&&e.k+1===k);
    let z=N;
    for(const e of gates.sort((a,b)=>a.z-b.z)){balcony(x,z,0,e.z-1.89-z,LV[k]);z=e.z+1.89}
    balcony(x,z,0,D-z,LV[k]);
  }
  function flight(k,z){
    const dir=k===1?-1:1,x0=dir>0?A:B,x1=dir>0?B:A,y=LV[k],y1=LV[k+1],dy=y1-y;
    const point=t=>[x0+(x1-x0)*t,y+dy*t];
    const height=x=>y+dy*clamp((x-x0)/(x1-x0));
    flights.push({k,z,x0,x1,dir,height});
    for(const side of [-1,1]){
      const pos=z+side*1.862;
      const band=(h,H,col,d=0)=>panel([[x0,y+h,pos+d*side],[x1,y1+h,pos+d*side],[x1,y1+h+H,pos+d*side],[x0,y+h+H,pos+d*side]],col);
      band(-.93,.94,red);band(-.904,.061,rubyLit,.007);band(-.078,.1,silver,.009);
      band(-.88,.04,'#ffdaa7',.015);
      for(let i=1;i<18;i++){
        const [x,h]=point(i/18);
        box(x,h-.87,pos+side*.017,.016,.79,.015,'#78132c');
      }
      for(const x of [x0,x1]){
        const h=height(x),d=x===A?-1:1;
        box(x+d*.95,h-.99,z,1.91,.99,3.84,red);
        box(x+d*.94,h-.93,pos+side*.081,1.9,.075,.043,'#ffd197');
        box(x+d*.94,h-.061,z,1.89,.086,3.78,'#afbbc1');
        for(const t of [.3,.9,1.5])box(x+d*t,h+.029,z,.017,.008,3.73,'#676972');
      }
    }
    panel([[x0,y-.93,z-1.86],[x1,y1-.93,z-1.86],[x1,y1-.93,z+1.86],[x0,y-.93,z+1.86]],'#8d7669');
    for(const offset of [-1.12,0,1.12])beam(x0,y-.954,z+offset,x1,y1-.954,z+offset,.054,'#ffefca',5);
    for(const offset of [-1.815,0,1.815]){
      const pos=z+offset;
      for(let j=0;j<8;j++){
        const [u,h]=point(j/8),[v,i]=point((j+1)/8);
        glass.panel([u,h+.05,pos],[v,i+.05,pos],[v,i+.94,pos],[u,h+.94,pos]);
        box(u,h,pos,.028,.952,.04,silver);
      }
      beam(x0,y+.94,pos,x1,y1+.94,pos,.054,ink);
      beam(x0,y+.038,pos,x1,y1+.038,pos,.071,silver);
      for(const x of [x0,x1]){
        const h=height(x),d=x===A?-1:1;
        glass.panel([x,h,pos],[x+1.27*d,h,pos],[x+1.27*d,h+.94,pos],[x,h+.94,pos]);
        beam(x,h+.94,pos,x+d*1.21,h+.94,pos,.055,ink);
        for(let i=0;i<7;i++){
          const a=i*Math.PI/7,b=a+Math.PI/7;
          beam(x+d*(1.21+.32*Math.sin(a)),h+.61+.33*Math.cos(a),pos,x+d*(1.21+.32*Math.sin(b)),h+.61+.33*Math.cos(b),pos,.056,ink);
        }
        box(x+d*.72,h+.025,pos,1.51,.29,.16,'#aabad0');
        if(offset)box(x+d*1.495,h+.16,pos,.06,.079,.11,offset*d*dir>0?'#ed5745':'#37ce8b');
      }
    }
    const num=32,dx=(B-A)/num,dh=dy/num;
    for(const lane of [-1,1]){
      const steps=fitout(T,root,'踏板 '+k+' '+lane);
      for(let i=0;i<num;i++){
        const [x,h]=point((i+.5)/num),Z=z+lane*.91;
        steps.box(x,h-.21,Z,dx+.009,.201,1.76,'#3c454e');
        steps.box(x-dir*dx*.43,h-.015,Z,.033,.012,1.66,'#e9be60');
        for(const s of [-1,1])steps.box(x,h-.016,Z+s*.836,dx,.016,.046,'#c6a760');
      }
      trays.push({mesh:steps.flush(),lane,dir,dx,dh});
    }
  }
  flight(0,51.8);flight(1,56.2);flight(2,51.8);
  for(let k=1;k<4;k++){
    intervals(k,A);intervals(k,B);
    for(const z of [N,D])balcony(A,z,B-A,0,LV[k]);
    for(const x of [A,B])for(const z of [14.4,26,38.2,48.4,60.7,67.8]){
      const xx=x+(x===A?-.48:.48);
      if(k===2&&x===A&&[14.4,38.2].includes(z))continue;
      landings(q,xx,LV[k],z);block(xx,z,.7,1.62,k);
    }
  }
  // 顶层长条天井。采光格栅、斜撑、磨砂板与两侧灯膜。
  const h=20.06;
  for(const x of [-83,-60.81]){
    panel([[x-5.42,h,-1.48],[x+5.42,h,-1.48],[x+5.42,h,82.34],[x-5.42,h,82.34]],'#f3e9d8');
    for(let i=-4;i<=4;i++)box(x+i,h-.064,40.4,.088,.09,83.8,i%3?'#fff6d9':'#978275');
    box(x+(x<-70?5.41:-5.41),h-.19,40.4,.19,2.13,83.8,snow);
  }
  panel([[-78,21.93,-2],[-65.55,21.93,-2],[-65.55,21.93,82.45],[-78,21.93,82.45]],'#e9f8ff');
  for(let i=0;i<=8;i++)box(-77.62+i*1.44,21.79,40,.063,.148,84,'#c6d8dc');
  for(let z=-1.5;z<82.4;z+=3.2){
    box(-71.8,21.63,z,11.5,.23,.093,'#b7bec0');
    if(z>3&&z<80)for(const d of [-1,1])beam(mid+5.94*d,h,z,mid+4.1*d,21.72,z,.077,'#bdbbbc');
  }
  for(const z of [-1.42,82.21])box(-71.8,h-.12,z,11.91,2.05,.1,'#eae4d9');
  box(-72,LV[2]+3.15,4,19.2,.97,.2,snow);
  box(-72,LV[2]+3.15,4.21,18.45,.122,.33,'#ffe5ab');
  for(const x of [-79.45,-63.3]){
    const z=x < -73?5.5:74.8;
    sign(x,LV[2]+2.85,z,3.4,.6,'红宝石 · 美食街',red,snow,z>10?Math.PI:0);
    for(const dx of [-1,1])q.tube(x+dx,LV[2]+3.42,z,.021,.68,edge,5);
  }
  box(-72,LV[2],78,19.2,4.1,.14,'#ded2c4');
  // 两侧的平层走廊在餐饮层接入原有电梯口。
  for(const [x,d] of [[-66.16,-1],[-77.45,1]]){
    for(let k=0;k<4;k++)for(let j=0;j<8;j++){
      const z=12.3+j*7.48+(3*k+j*j)%5;
      if(z>48&&z<59||k===2&&x<A&&Math.abs(z-32)<1)continue;
      actors.push({x:x-d*(.49+(j*7%4)*.33),y:LV[k]+.013,z,ry:j%3?Math.PI*(j%2):d*1.22,v:j+k*19+(d>0?0:17)});
    }
  }
  makeFolk(T).crowd(root,actors);
  const cars=runway(T,q,LV[0],block);
  posters(T,q,glass,LV);
  q.flush();glass.flush();
  const inGap=(x,z)=>x>A-.25&&x<B+.25&&z>N-.25&&z<D+.25;
  const near=(x,z)=>x>=-88.3&&x<=-55.78&&z>=-1.5&&z<82.27;
  const at=(x,z,h)=>flights.find(e=>x>=A-.29&&x<=B+.29&&Math.abs(z-e.z)<1.62&&Math.abs(h-e.height(x))<.68);
  const [vx,vz]=toW(1,0),[ox,oz]=toW(0,0);
  ctx.onWalk??=[];
  ctx.onWalk.push((P,dt)=>{
    if(!root.visible||P.y<Y0-.6||P.y>Y0+17)return;
    const [x,z]=toL(P.x,P.z);
    if(x<A-.29||x>B+.29||z<49||z>59)return;
    const e=at(x,z,P.y-Y0);if(!e)return;
    const s=(z<e.z?1:-1)*e.dir*dt*.64;
    P.x+=(vx-ox)*s;P.z+=(vz-oz)*s;
  });
  return {heights(x,z,out){
    if(!near(x,z))return;
    for(const [a,b,c,d,k] of surfaces)if(x>=a&&x<=b&&z>=c&&z<=d)out.push(Y0+LV[k]);
    if(x>=A-.29&&x<=B+.29)for(const e of flights)if(Math.abs(z-e.z)<1.62)out.push(Y0+e.height(x));
  },block(x,z,h){
    if(!near(x,z)||h<-.8||h>17.45)return null;
    if(inGap(x,z)){
      const e=at(x,z,h);
      if(e)return Math.abs(z-e.z)<.17;
      if(h>1.1||flights.some(t=>t.k===0&&Math.abs(t.z-z)<2.12&&t.height(x)<3.03))return true;
    }
    const k=LV.findIndex(y=>Math.abs(y-h)<1.45);
    if(k<0)return null;
    if(obs.some(([a,b,w,d,i])=>i===k&&Math.abs(x-a)<w&&Math.abs(z-b)<d))return true;
    if(k===0&&Math.abs(z-51.8)<2.12&&x<A&&x>A-2.05&&h<1.2)return Math.abs(z-51.8)<.17||Math.abs(z-51.8)>1.64;
    if(k===2&&x>=-81.05&&x<=-61.6&&z>=4.16&&z<=77.71)return false;
    return null;
  },update(){
    const c=ctx.camera.position,[x,z]=toL(c.x,c.z);
    root.visible=x>-105&&x<-39&&z>-39&&z<101&&c.y<Y0+36;
    if(!root.visible)return;
    cars();
    for(const o of trays){
      const s=(ctx.U.uTime.value*.64/o.dx%1-.5)*-o.lane;
      o.mesh.position.set(s*o.dx*o.dir,s*o.dh,0);
    }
  }};
}
