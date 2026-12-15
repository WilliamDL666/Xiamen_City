// 演武立交外侧的三条步行线。中心线取现有 OSM 节点，外缘按观景需求扩宽。
// https://m.mnw.cn/xiamen/news/1217025.html
import {makeFolk} from './toyfolk.js?v=941';
import {fitout} from './arcade_kit.js?v=941';

const ivory='#f6f5e8',edge='#bacacc',steel='#688295',brass='#d19853',slate='#405969';
const cos=Math.cos,sin=Math.sin;
export function promenade(ctx,ways){
  const paths=ways.filter(w=>w.yanwu);
  if(!paths.length)return;
  const T=ctx.THREE,kit=fitout(T,ctx.scene,'演武 · 望海栈道');
  const {box,beam,panel,tube,oval,turn,sign}=kit;
  const blocks=[],rails=[];
  // 踏面、双侧排水线和白色鱼腹梁，渐宽处亦使用图形与脚下碰撞共用的断面。
  for(const w of paths){
    const main=w.m.id===488970153,link=w.m.id===488970155;
    const sample=(p,t,h=0)=>[p.x+p.nx*t,p.y+h,p.z+p.nz*t];
    const side=(p,s,d,h)=>sample(p,s*(p.hw-d),h);
    const mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
    const line=(a,h)=>[a[0],a[1]+h,a[2]];
    const tile=(a,b,l,r,col)=>panel([mix(a[0],a[1],l),mix(a[0],a[1],r),mix(b[0],b[1],r),mix(b[0],b[1],l)],col);
    for(let k=1;k<w.pts.length;k++){
      const a=w.pts[k-1],b=w.pts[k],mid=(a.s+b.s)/2;
      const bounds=p=>[side(p,1,0,.036),side(p,-1,0,.036)];
      const A=bounds(a),B=bounds(b),m=Math.ceil((b.s-a.s)/1.38);
      for(let j=0;j<m;j++){
        const row=t=>[mix(A[0],B[0],t),mix(A[1],B[1],t)];
        const U=row(j/m),V=row((j+1-.022)/m),D=row((j+1)/m);
        for(let u=0;u<6;u++)tile(U,V,u/6,(u+1)/6,u===0||u===5?'#c5c6be':['#ded6c8','#e8dfd2','#ede5d9'][(u*7+j+k)%3]);
        tile(V,D,0,1,'#b5b8b2');
      }
      if(k%6===3&&a.y>1.1){
        tube(a.x,-2,a.z,.62,2+a.y-.55,edge,10);
        turn(a.x,a.y-.93,a.z,[[.6,0,edge],[1.33,.59,ivory],[1.34,.79,edge]],12);
      }
      for(const s of [-1,1]){
        // 三岔口对准连接段，不能让护栏横断人行路。
        const opening=(main&&s===1&&Math.abs(mid-314)<6)||(link&&mid<5);
        for(const [d,h,e,g,col] of [[0,.038,0,-.24,ivory],[0,-.24,.24,-.51,'#cbd8dc'],[.24,-.51,1.12,-.92,'#a6bbc5'],[.33,.043,.47,.043,steel],[.49,.044,.535,.044,ivory]]){
          panel([side(a,s,d,h),side(b,s,d,h),side(b,s,e,g),side(a,s,e,g)],col);
        }
        if(opening)continue;
        const P=side(a,s,.13,.04),Q=side(b,s,.13,.04);
        rails.push([P,Q]);
        for(const [h,r,c] of [[.14,.042,edge],[.4,.015,steel],[.61,.015,steel],[.82,.015,steel],[1.12,.053,ivory],[1.04,.02,'#ffce81']])
          beam(...line(P,h),...line(Q,h),r,c,5);
        for(let j=0;j<m;j++){
          const [x,y,z]=mix(P,Q,j/m);
          box(x,y,z,.14,.13,.14,edge);
          box(x,y+.06,z,.081,1.04,.081,ivory);
          if(k%5===2&&j===0){
            tube(x,y+1.1,z,.12,.08,steel,8);
            tube(x,y+1.18,z,.09,.17,'#fff1bd',8);
            tube(x,y+1.35,z,.117,.042,steel,8);
          }
        }
        if(k%10===6&&a.hw>3.6&&Math.abs(mid-314)>18&&Math.abs(mid-208)>27){
          const [x,y,z]=side(a,s,.99,.045),angle=Math.atan2(-(b.z-a.z),b.x-a.x);
          box(x,y,z,1.85,.34,.44,'#8694a1',angle);box(x,y+.34,z,2.13,.13,.59,ivory,angle);
          blocks.push([x,z,1.02,y]);
        }
      }
    }
  }
  // 海面转角留出横向视线。遮阳亭、环形花池与步道分开，不阻挡行人通过。
  const floor=1.695;
  for(const [x,z] of [[-566,913],[-543,899],[-577,898]]){
    tube(x,floor,z,1.62,.38,edge,24);tube(x,floor+.38,z,1.7,.11,ivory,24);
    tube(x,floor+.49,z,1.43,.08,'#577249',22);
    for(let j=0;j<30;j++){
      const a=j*2.4,r=.27+Math.sqrt(j/30);
      oval(x+r*cos(a),floor+.65,z+r*sin(a),.29,.21,.27,['#bd2859','#517d43','#fc7876','#83a94e'][j%4]);
    }
    tube(x,floor+.4,z,.134,2.8,'#795139',8);
    for(let j=0;j<9;j++)oval(x+cos(j*2.4)*.94,floor+3.23+j*.105,z+sin(j*2.4)*.94,1.12,.93,1.02,['#387859','#5d9946','#87af46'][j%3],9);
    blocks.push([x,z,1.7,floor]);
  }
  const x=-556,z=898.6;
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,X=x+3.2*cos(a),Z=z+3.2*sin(a);
    tube(X,floor,Z,.15,3.46,ivory);tube(X,floor,Z,.21,.39,steel);
    beam(X,floor+2.95,Z,x+4.15*cos(a),floor+3.6,z+4.15*sin(a),.095,edge);
    beam(X,floor+3.4,Z,x,floor+4.83,z,.121,ivory);
    if(j%2)kit.bench(x+2.6*cos(a),floor,z+2.6*sin(a),2.1,Math.PI/2-a);
    blocks.push([X,Z,.22,floor]);
  }
  turn(x,floor,z,[[.01,4.6,edge],[4.36,3.39,edge],[4.4,3.55,ivory],[2.15,4.02,'#b0d6d8'],[.01,4.8,ivory]],24);
  for(const [X,Z,ang,title] of [[-564.5,901.5,1.48,'演武大桥观景平台'],[-612,834,1.5,'观海栈道']]){
    for(const s of [-1,1])tube(X+s*.96*cos(ang),floor,Z-s*.96*sin(ang),.055,1.55,slate,8);
    box(X,floor+.9,Z,2.4,.69,.12,slate,ang);
    sign(X+.066*sin(ang),floor+1.24,Z+.066*cos(ang),2.25,.46,title,slate,ivory,ang);
    sign(X-.066*sin(ang),floor+1.24,Z-.066*cos(ang),2.25,.46,title,slate,ivory,ang+Math.PI);
    blocks.push([X,Z,.64,floor]);
  }
  // 海蓝与米白拼石，八方罗盘居中。沿岸留空给摄影及慢跑。
  for(const [cx,cz,r] of [[-553,910,5.05],[-605.8,830.9,2.65]]){
    const point=(a,d,y=1.708)=>[cx+r*d*cos(a),y,cz+r*d*sin(a)];
    for(let j=0;j<64;j++){
      const a=j*Math.PI/32,b=a+Math.PI/32;
      for(const [d,e,col] of [[0,.88,'#d3e1df'],[.88,.92,ivory],[.92,.98,j%2?'#5b94a6':'#72abaf'],[.98,1,ivory]]){
        panel([point(a,d),point(a,e),point(b,e),point(b,d)],col);
      }
    }
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,p=point(a,0,1.72),tip=point(a,j%2?.6:.84,1.72);
      for(let i of [-1,1]){
        const q=point(a+i*Math.PI/8,.235,1.72);
        panel([p,tip,q,p],i<0?'#40768f':'#75b4c0');
      }
    }
  }
  const visitors=new T.Group();kit.root.add(visitors);
  const poses=[[-542,917,.15],[-541,916,.48],[-547,914,2.42],[-586,902,-.82],[-587,900,-1],[-550,899,-2.3],[-555,900,1.8],[-554,900,-1.3],[-523,898,.26],[-575,915,.3],[-574,914,-.6],[-604,859,-1.7],[-604,857,.2],[-538,895,.48]];
  makeFolk(T).crowd(visitors,poses.map(([x,z,ry],i)=>({x,z,y:floor,ry,v:i%6})));
  (ctx.onFrame??=[]).push(()=>{const p=ctx.camera.position;visitors.visible=Math.abs(p.x+555)+Math.abs(p.z-902)<206;});
  (ctx.blockers??=[]).push((x,z,y)=>{
    if(x< -651||x> -308||z<626||z>934||y>5.6||y<.1)return false;
    for(const [u,v,r,h] of blocks)if(Math.abs(y-h)<1.35&&(x-u)**2+(z-v)**2<(r+.14)**2)return true;
    for(const [a,b] of rails){
      if(Math.abs(a[0]-x)>10||Math.abs(a[2]-z)>10||Math.abs(y-a[1])>1.36)continue;
      const dx=b[0]-a[0],dz=b[2]-a[2],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz||1)));
      if((a[0]+t*dx-x)**2+(a[2]+t*dz-z)**2<.24**2)return true;
    }
    return false;
  });
  const body=kit.flush().children.find(o=>o.isMesh);
  ctx.onTod.push(t=>body.material.color.setRGB(1-.62*t.night,1-.59*t.night,1-.40*t.night));
}
