// 主城分块里同一座球场常被截成两块。拼好原始 OSM 边界后再按场地朝向放线，避免接缝。
// 颜色、白线、草皮合并为一张小图集。四角的地形差太大时沿用本身草地。
import {fitout} from './arcade_kit.js?v=1012';
import {stadium,basketballArea} from './yanwu_plan.js?v=1012';
const kinds=['soccer','basketball','tennis','badminton','volleyball'];
function sportsAtlas(T){
  const cv=document.createElement('canvas');
  cv.width=2048;cv.height=1024;
  const g=cv.getContext('2d');
  kinds.forEach((kind,i)=>{
    const x=i%2*1024,y=(i>>1)*340;
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,1024,340);g.clip();
    g.scale(1,340/600);
    const pitch=i===0,hoops=i===1;
    g.fillStyle=['#518b50','#477d82','#4d906c','#5f8271','#3c8f99'][i];g.fillRect(0,0,1024,600);
    const x0=pitch?35:64,z0=pitch?30:50;
    g.fillStyle=['#72b258','#cb8260','#448aaa','#57a488','#e7ab78'][i];g.fillRect(x0,z0,1024-2*x0,600-2*z0);
    if(pitch)for(let j=1;j<12;j+=2){
      g.fillStyle='#62a352';g.fillRect(x0+j*79.5,z0,79.5,540);
    }
    g.strokeStyle='#faf3d7';g.lineWidth=pitch?3.25:5;
    const line=(a,b,c,d)=>{g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();};
    const arc=(u,v,r,a=0,b=Math.PI*2)=>{g.beginPath();g.arc(u,v,r,a,b);g.stroke();};
    g.strokeRect(x0,z0,1024-2*x0,600-2*z0);line(512,z0,512,600-z0);
    if(pitch||hoops)arc(512,300,pitch?78:61);
    for(let side=0;side<2;side++){
      g.save();
      if(side){g.translate(1024,0);g.scale(-1,1);}
      if(pitch){
        g.strokeRect(x0,137,146,326);g.strokeRect(x0,227,51,146);
        arc(x0+96,300,78,-.88,.88);arc(x0+96,300,3);arc(512,300,3);
        arc(x0,z0,11,0,Math.PI/2);arc(x0,600-z0,11,-Math.PI/2,0);
      }else if(hoops){
        g.fillStyle='#a95643';g.fillRect(x0,220,181,160);
        g.strokeRect(x0,220,181,160);arc(x0+181,300,58);
        line(x0,82,x0+63,82);line(x0,518,x0+63,518);
        arc(x0+63,300,218,-Math.PI/2,Math.PI/2);arc(x0+49,300,39,-Math.PI/2,Math.PI/2);
      }else if(i===4)line(364,z0,364,600-z0);
      else{
        const m=i===2?265:362;g.strokeRect(x0,105,448,390);
        line(m,105,m,495);line(i===2?m:x0,300,i===2?512:m,300);
        if(i===3)line(x0+46,105,x0+46,495);
      }
      g.restore();
    }
    g.restore();
  });
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.anisotropy=4;
  return tex;
}

import {resolveFields,protectCourts} from './court_places.js?v=1012';
import {railMeeting} from './bay_meeting.js?v=1012';
import {installFields} from './court_build.js?v=1012';
export async function prepareFields(){
  if(/oldfields/.test(location.search))return null;
  const {fields}=await fetch('data/field_lines.json?v=1012').then(r=>r.json());
  const rows=resolveFields(fields);
  return {fields,rows,protect:ctx=>protectCourts(ctx,rows)};
}
export async function fieldLines(ctx,data){
  if(!data)return;
  const {fields,rows}=data;
  installFields(ctx,rows);
  railMeeting(ctx);
  const dedicated=new Set(rows.map(a=>a.cx+'|'+a.cz));

  const T=ctx.THREE,mat=new T.MeshLambertMaterial({map:sportsAtlas(T),side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3});
  const batches=new Map(),views=[];
  for(const [type,x,z,A,l,w]of fields){
    if(!/oldxc/.test(location.search)&&type==='soccer'&&Math.hypot(x-276.4,z-756.7)<18)continue; // 上弦场的球门、草皮、分区线属于 xianchang.js
    if(dedicated.has(x+'|'+z))continue;
    // 跳过已单独建模的演武、体育中心专用场地。球场围栏与交互碰撞继续由原场馆控制。
    if(stadium(x,z)||basketballArea(x,z)||Math.hypot(x-1381,z+5083)<285||ctx.hospital?.clearGround(x,z))continue;
    const a=kinds.indexOf(type),c=Math.cos(A),s=Math.sin(A);
    const P=(u,v)=>{const X=x+c*u-s*v,Z=z+s*u+c*v;return [X,ctx.ground(X,Z)+.041,Z];};
    const p=P(0,0);
    if(p[1]<1||[P(l/2,w/2),P(l/2,-w/2),P(-l/2,w/2),P(-l/2,-w/2)].some(v=>Math.abs(v[1]-p[1])>.9))continue;
    const id=Math.floor(x/670)*512+Math.floor(z/670);
    if(!batches.has(id))batches.set(id,{pos:[],uv:[],idx:[],k:fitout(T,new T.Group(),'社区球场'),gates:0});
    const b=batches.get(id),{pos,uv,idx,k}=b;
    const football=a===0,cols=football?1:Math.max(1,Math.round(l/(a===1?31:34)));
    const rows=football?1:Math.max(1,Math.round(w/(l/cols*.618)));
    const L=l/cols,W=w/rows;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const left=-l/2+L*i,top=-w/2+W*j;
      const nx=Math.ceil(L/6),nz=Math.ceil(W/6);
      for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++){
        const u=ix/nx,v=iz/nz,n=pos.length/3;
        pos.push(...P(left+L*u,top+W*v));
        uv.push((a%2*1024+4+1016*u)/2048,((a>>1)*340+3+334*v)/1024);
        if(ix<nx&&iz<nz)idx.push(n,n+nx+1,n+1,n+1,n+nx+1,n+nx+2);
      }
      if(football&&L>37&&W>22){
        const span=Math.min(3.66,W*.061),h=Math.min(2.44,span*.83);
        for(const dir of [-1,1]){
          const G=(u,y,v)=>{const q=P(dir*(L*.466+u),v);q[1]+=y;return q;};
          const post=(a,b,r=.061,color='#fdf7e0')=>k.beam(...a,...b,r,color,6);
          for(const v of [-span,span]){
            post(G(0,0,v),G(0,h,v));post(G(0,h,v),G(1.18,0,v),.04);
          }
          post(G(0,h,-span),G(0,h,span));
          for(let i=-7;i<=7;i++)post(G(.01,h,i*span/7),G(1.18,0,i*span/7),.014,'#c4d6c7');
          for(let i=0;i<5;i++)post(G(1.18-i*.236,i*h/5,-span),G(1.18-i*.236,i*h/5,span),.014,'#c4d6c7');
          b.gates++;
        }
      }
    }
  }
  for(const {pos,uv,idx,k,gates} of batches.values()){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const m=new T.Mesh(geo,mat);m.name='街坊球场';m.receiveShadow=true;ctx.scene.add(m);
    const posts=gates?k.mesh(true):null;
    if(posts)ctx.scene.add(posts);
    views.push([m,posts,geo.boundingSphere]);
  }
  const refresh=()=>{
    const q=ctx.camera.position;
    for(const [m,p,b]of views){
      const D=q.distanceToSquared(b.center);
      m.visible=D<(1180+b.radius)**2;
      if(p)p.visible=D<(260+b.radius)**2;
    }
  };
  refresh();ctx.onFrame.push(refresh);
}
