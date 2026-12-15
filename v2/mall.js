// ---------- 商场里面（能走进去）：中间一个通到顶的椭圆中庭、顶上天窗；三层能走（另外两层从中庭往上看得见），四周和两座塔的核心筒外面一圈店铺门面；中庭边玻璃栏板；两部自动扶梯（1→2、2→3）----------
// 平面全在商场自己的坐标里（和 mall.glb 一样：原点两塔中点、X 沿两塔连线），最后整体摆到世界里
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {shaftPath,buildWell,inWell} from './tower_well.js?v=938';
import {emall,stoneTile,stoneLight} from './emall_gallery.js?v=938';
import {SHOPS} from './mall_shops.js?v=938';
export function makeMall(ctx){const {THREE,scene,W,ground,cv,ctex,img,rnd,pick}=ctx;const V3=THREE.Vector3,rnd0=ctx.rr;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,TWP=W.towers;
 const TH=TWP.th,cs=Math.cos(TH),sn=Math.sin(TH),g0=Math.max(ground(TWP.x,TWP.z),1),Y0=g0-.5;
 const toW=(lx,lz)=>[TWP.x+lx*cs+lz*sn,TWP.z-lx*sn+lz*cs],toL=(x,z)=>{const dx=x-TWP.x,dz=z-TWP.z;return[dx*cs-dz*sn,dx*sn+dz*cs];};
 const BASE=new THREE.Matrix4().compose(new V3(TWP.x,Y0,TWP.z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,TH,0)),new V3(1,1,1));
 const inner=new THREE.Group();scene.add(inner);
 const LV=[.72,6.8,11.4],DECO=[16,20.6],TOP=23;                                                                   // 能走的三层 + 两层只看得见 + 顶
 const rrect=(inset,seg=10)=>{const x0=-98+inset,x1=98-inset,z0=-52+inset,z1=46-inset,r=Math.max(.5,20-inset),p=[];for(const[cx,cz,a0]of[[x1-r,z1-r,0],[x0+r,z1-r,90],[x0+r,z0+r,180],[x1-r,z0+r,270]])for(let k=0;k<=seg;k++){const a=(a0+90*k/seg)*Math.PI/180;p.push([cx+r*Math.cos(a),cz+r*Math.sin(a)]);}return p;};
 const inRR=(x,z,inset)=>{const x0=-98+inset,x1=98-inset,z0=-52+inset,z1=46-inset,r=Math.max(.5,20-inset);if(x<x0||x>x1||z<z0||z>z1)return false;const qx=clamp(x,x0+r,x1-r),qz=clamp(z,z0+r,z1-r);return Math.hypot(x-qx,z-qz)<=r;};
 const CORE=[[-45,0],[45,0]],CRX=26,CRZ=18.4,core=(x,z,m)=>CORE.some(([cx,cz])=>((x-cx)/(CRX+m))**2+((z-cz)/(CRZ+m))**2<1);
 const ATX=12,ATZ=18,ATC=-3,atrium=(x,z,m)=>(x/(ATX+m))**2+((z-ATC)/(ATZ+m))**2<1;
 const E=[{x0:12.9,x1:16.3,z0:-12,z1:0,y0:LV[0],y1:LV[1],up:0},{x0:-16.3,x1:-12.9,z0:-10,z1:-2,y0:LV[1],y1:LV[2],up:1}],inE=(e,x,z)=>x>=e.x0&&x<=e.x1&&z>=e.z0&&z<=e.z1;
 const SH=10.8,door=(x,z)=>x>-3&&x<13&&z>-56&&z<-40;
 // 能走进去的店（地编 S1，店单在 mall_shops.js 的 SHOPS）：店面线中点 (mx,mz)、沿店面 (tx,tz)、朝走廊的法线 (nx,nz)、半宽 hw、进深 D、门洞半宽 dh、楼层 k；下面挑铺位时填
 const WALK=[],wHit=(w,lx,lz)=>{const dx=lx-w.mx,dz=lz-w.mz;return[dx*w.tx+dz*w.tz,-(dx*w.nx+dz*w.nz)];};   // → [沿店面 u, 往店里 v]
 // 某处能站的高度（世界坐标）：商场里按楼层、扶梯；门外是地面
 function surfaces(x,z){const[lx,lz]=toL(x,z),out=[];
   if(inRR(lx,lz,2.6)||door(lx,lz)){
     if((inRR(lx,lz,SH)||door(lx,lz))&&!core(lx,lz,1.8))out.push(Y0+LV[0]);
     if(inRR(lx,lz,SH)&&!core(lx,lz,1.8)&&!atrium(lx,lz,.45)){if(!inE(E[0],lx,lz))out.push(Y0+LV[1]);if(!inE(E[1],lx,lz))out.push(Y0+LV[2]);}
     for(const e of E)if(inE(e,lx,lz))out.push(Y0+lerp(e.y0,e.y1,(lz-e.z0)/(e.z1-e.z0)));
     for(const w of WALK){const[u,v]=wHit(w,lx,lz);if(Math.abs(u)<w.hw&&v>-.05&&v<w.D)out.push(Y0+LV[w.k]);}}   // 能走进去的店：店里地面
   else return null;
   return out;}
 function surface(x,z,yNow){const s=surfaces(x,z);if(!s)return null;let b=null;for(const h of s)if(h<=yNow+.7&&(b===null||h>b))b=h;return b;}
 // 挡人：商场外墙一圈里，除了门、走廊和店铺前面这一圈，其它地方（店铺里、核心筒）都挡
 function blocker(x,z,y){const[lx,lz]=toL(x,z);if(!inRR(lx,lz,0)&&!door(lx,lz))return false;if(y>Y0+TOP+1)return false;
   if(inWell(lx,lz,.26))return true;
   if(Math.abs(y-Y0-LV[0])<1.36){
     if(Math.hypot(lx,lz-ATC)<5.15)return true;
     if(lz<-41&&Math.abs(Math.abs(lx-5)-6.842)<.66&&Math.min(Math.abs(lz+48.52),Math.abs(lz+42.21))<.66)return true;
     if(Math.abs(lx)<11&&Math.abs(lz-ATC)<16)for(let i=0;i<8;i++){
       const a=i*Math.PI/4,u=Math.cos(a),v=Math.sin(a),dx=lx-9*u,dz=lz-ATC-14*v;
       if(Math.hypot(lx-5.9*u,lz-ATC-8.4*v)<.64||Math.abs(dx*u+dz*v)<1.21&&Math.abs(dz*u-dx*v)<.45)return true;
     }
   }
   if(door(lx,lz))return false;
   for(const w of WALK){if(Math.abs(y-(Y0+LV[w.k]))>1.6)continue;const[u,v]=wHit(w,lx,lz);   // 能走进去的店：店里（离墙 0.3 米）和门洞放行；门洞两边的橱窗玻璃照旧挡
     if((Math.abs(u)<w.hw-.3&&v>.2&&v<w.D-.3)||(Math.abs(u)<w.dh-.25&&v>-.6&&v<.6))return false;}
   return !(inRR(lx,lz,SH)&&!core(lx,lz,1.8));}
 // ---- 材质 ----
 const NM=['泡泡玛特','达美乐比萨','太哼冰室','BOLON','万达影城','The Green Party','星巴克','优衣库','周大福','名创优品','西西弗书店','喜茶','小米之家','屈臣氏','海底捞','安踏'];
 const NMV=NM.map((t,k)=>/星巴克|优衣库|周大福|名创优品|西西弗|喜茶|小米|屈臣氏|海底捞|安踏/.test(t)?['咖啡','服饰','珠宝','生活馆','书店','茶饮','数码','美妆','火锅','运动'][k-6]:t);   // 百度上能查到在这家商场的用真名，查不到的用业态字
 const shopTex=(()=>{const W=128*NMV.length,H=256,[c,g]=cv(W,H),[e,ge]=cv(W,H);ge.fillStyle='#000';ge.fillRect(0,0,W,H);
   NMV.forEach((t,k)=>{const x=k*128,bg=['#1b1b1b','#f2efe8','#203a52','#7e1d17','#2c2c2c','#e6dfd2','#0f4d3a','#5a3b1f'][k%8],fg=['#fff','#222','#f2e3b3','#fff','#e8c46a','#7a2a1a','#fff','#f6e2b8'][k%8];
     g.fillStyle='#f4f2ec';g.fillRect(x,0,128,H);g.fillStyle=bg;g.fillRect(x+4,4,120,58);g.fillStyle=fg;g.font='bold 34px "Microsoft YaHei","SimHei",sans-serif';g.textAlign='center';g.textBaseline='middle';const sx=Math.min(1,112/g.measureText(t).width);g.save();g.translate(x+64,34);g.scale(sx,1);g.fillText(t,0,0);g.restore();
     ge.fillStyle='rgba(255,255,255,.9)';ge.fillRect(x+4,4,120,58);ge.globalCompositeOperation='multiply';ge.drawImage(c,x+4,4,120,58,x+4,4,120,58);ge.globalCompositeOperation='source-over';
     const gr=g.createLinearGradient(0,70,0,H);gr.addColorStop(0,'#e9dcc4');gr.addColorStop(1,'#b8a481');g.fillStyle=gr;g.fillRect(x+6,70,116,H-74);                      // 橱窗里暖光的店堂
     for(let q=0;q<5;q++){g.fillStyle=pick(['#7d5a3c','#3d4a5a','#a35a4a','#e8e2d6','#556b4a']);g.fillRect(x+12+q*22,150+rr0(30),14,H-160);}                    // 货架、衣架的影子
     g.fillStyle='#d9dde0';g.fillRect(x+4,66,4,H-66);g.fillRect(x+120,66,4,H-66);g.fillRect(x+62,130,4,H-130);g.fillRect(x+4,66,120,4);
     ge.fillStyle='#ffe9c7';ge.globalAlpha=.75;ge.fillRect(x+8,72,112,H-76);ge.globalAlpha=1;});
   const t1=ctex(c),t2=ctex(e);t1.wrapS=t2.wrapS=THREE.RepeatWrapping;return[t1,t2];})();
 function rr0(n){return Math.floor(rnd()*n);}
 const shopM=new THREE.MeshStandardMaterial({map:shopTex[0],emissive:'#ffffff',emissiveMap:shopTex[1],emissiveIntensity:.85,roughness:.25,metalness:.1,side:THREE.DoubleSide});
 const floorM=new THREE.MeshStandardMaterial({map:stoneTile(ctx),color:'#c9d2d6',roughness:.33,envMapIntensity:.32,metalness:.045,emissive:'#71717a',emissiveIntensity:.2,side:THREE.DoubleSide});   // 米色抛光大理石
 stoneLight(floorM,BASE);
 const ceilTex=(()=>{const S=512,[c,g]=cv(S,S),[e,ge]=cv(S,S);   // 天花：4 米一块，600 见方的吊顶板分缝 + 2×2 个筒灯（灯圈、反光杯）
   g.fillStyle='#f5f2ec';g.fillRect(0,0,S,S);ge.fillStyle='#6b5f4c';ge.fillRect(0,0,S,S);
   g.fillStyle='rgba(120,110,95,.22)';for(let k=0;k<=6;k++){const x=Math.round(k*S/6);g.fillRect(x-1,0,2,S);g.fillRect(0,x-1,S,2);}
   g.fillStyle='rgba(0,0,0,.035)';for(let k=0;k<1400;k++)g.fillRect(Math.random()*S,Math.random()*S,1.5,1.5);
   for(let a=0;a<2;a++)for(let b=0;b<2;b++){const x=128+a*256,y=128+b*256;
     g.fillStyle='#d9d6d0';g.beginPath();g.arc(x,y,21,0,7);g.fill();const gr=g.createRadialGradient(x,y,0,x,y,17);gr.addColorStop(0,'#ffffff');gr.addColorStop(.6,'#fff6e6');gr.addColorStop(1,'#cfc6b6');g.fillStyle=gr;g.beginPath();g.arc(x,y,17,0,7);g.fill();
     const ge2=ge.createRadialGradient(x,y,0,x,y,22);ge2.addColorStop(0,'#fff');ge2.addColorStop(.55,'rgba(255,240,215,.95)');ge2.addColorStop(1,'rgba(0,0,0,0)');ge.fillStyle=ge2;ge.beginPath();ge.arc(x,y,22,0,7);ge.fill();}
   const a=ctex(c),b=ctex(e);return[a,b];})();
 const ceilM=new THREE.MeshStandardMaterial({map:ceilTex[0],emissive:'#ffe2b8',emissiveMap:ceilTex[1],emissiveIntensity:1.2,color:'#ffffff',roughness:.6,side:THREE.DoubleSide});
 const ledM=new THREE.MeshStandardMaterial({color:'#fff1d0',emissive:'#ffcf7a',emissiveIntensity:2.2,side:THREE.DoubleSide});   // 金色灯带（扶手下、楼板边、扶梯玻璃底边）
 const whiteM=new THREE.MeshStandardMaterial({color:'#f7f3ea',roughness:.35,emissive:'#5e564a',emissiveIntensity:.6,side:THREE.DoubleSide});
 const glassM=new THREE.MeshStandardMaterial({color:'#bcd6e0',transparent:true,opacity:.25,roughness:.05,metalness:.2,side:THREE.DoubleSide,depthWrite:false});
 const steelM=new THREE.MeshStandardMaterial({color:'#c9ced2',metalness:.8,roughness:.25,emissive:'#3a3c3e',emissiveIntensity:.5});
 const stepM=new THREE.MeshStandardMaterial({color:'#3a3d40',metalness:.5,roughness:.4});
 const skyM=(()=>{const[c,g]=cv(256,256);const gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#eaf5ff');gr.addColorStop(1,'#cfe4f5');g.fillStyle=gr;g.fillRect(0,0,256,256);g.fillStyle='#8c969e';for(let k=0;k<=4;k++){g.fillRect(k*64-2,0,4,256);g.fillRect(0,k*64-2,256,4);}
   const t=ctex(c);t.repeat.set(.25,.25);return new THREE.MeshStandardMaterial({map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:1.3,side:THREE.DoubleSide});})();   // 天窗：玻璃方格
 const parts=[];const add=(g,m)=>{g.applyMatrix4(BASE);const o=new THREE.Mesh(g,m);o.receiveShadow=false;o.castShadow=false;inner.add(o);parts.push(o);return o;};
 // ---- 楼板：外轮廓内缩 2.6（玻璃店面那条线），挖掉两座塔的核心筒、中庭、扶梯洞 ----
 const shp=(holes)=>{const o=rrect(2.6),sh=new THREE.Shape(o.map(([x,z])=>new THREE.Vector2(x,-z)));
   for(const h of holes)sh.holes.push(h);return sh;};
 const ell=(cx,cz,rx,rz)=>{const p=new THREE.Path();p.absellipse(cx,-cz,rx,rz,0,Math.PI*2,true);return p;};
 const rect=(e)=>{const p=new THREE.Path();p.moveTo(e.x0,-e.z0);p.lineTo(e.x0,-e.z1);p.lineTo(e.x1,-e.z1);p.lineTo(e.x1,-e.z0);p.lineTo(e.x0,-e.z0);return p;};
 const slab=(y,holes,m,isFloor)=>{if(y>LV[0]+.02)holes.push(shaftPath(THREE));const g=new THREE.ShapeGeometry(shp(holes),12);g.rotateX(-Math.PI/2);const uv=g.attributes.uv,p=g.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,p.getX(k)/4,p.getZ(k)/4);g.translate(0,y,0);return add(g,m);};
 const cores=()=>CORE.map(([cx,cz])=>ell(cx,cz,CRX,CRZ));
 slab(LV[0],cores(),floorM);
 const lv=[{y:LV[1],e:E[0]},{y:LV[2],e:E[1]},{y:DECO[0]},{y:DECO[1]}];
 for(const L of lv){const holes=[...cores(),ell(0,ATC,ATX,ATZ)];if(L.e)holes.push(rect(L.e));slab(L.y,holes,floorM);
   const hc=[...cores(),ell(0,ATC,ATX,ATZ)];if(L.e)hc.push(rect(L.e));slab(L.y-.45,hc,ceilM);}
 slab(TOP,[...cores(),ell(0,ATC,ATX,ATZ)],ceilM);
 // 天窗：中庭顶上一块发光的椭圆顶棚 + 白色钢梁
 {const g=new THREE.ShapeGeometry(new THREE.Shape(new THREE.EllipseCurve(0,-ATC,ATX,ATZ).getPoints(48)),24);g.rotateX(-Math.PI/2);g.translate(0,TOP+.05,0);add(g,skyM);
  {const uv=g.attributes.uv,p=g.attributes.position;for(let k=0;k<uv.count;k++)uv.setXY(k,p.getX(k)/1.5,p.getZ(k)/1.5);}
  for(let k=-4;k<=4;k++){const b=new THREE.BoxGeometry(.45,.9,ATZ*2*Math.sqrt(Math.max(0,1-(k*2.6/ATX)**2)));b.translate(k*2.6,TOP-.4,ATC);add(b,steelM);}
  for(let k=-6;k<=6;k++){const z=ATC+k*2.8,w=ATX*2*Math.sqrt(Math.max(0,1-((k*2.8)/ATZ)**2));if(w<.5)continue;const b=new THREE.BoxGeometry(w,.35,.25);b.translate(0,TOP-.15,z);add(b,steelM);}
  // 天窗下一圈弧形吊顶带，带暖光灯槽
  {const P=[];for(let k=0;k<72;k++){const a=k/72*Math.PI*2;P.push([(ATX+1.2)*Math.cos(a),ATC+(ATZ+1.2)*Math.sin(a)]);}const Q=[...P,P[0]];
   const pos=[];for(let k=0;k<72;k++){const[a,b]=[Q[k],Q[k+1]];pos.push(a[0],TOP-1.6,a[1],b[0],TOP-1.6,b[1],b[0],TOP-.45,b[1],a[0],TOP-1.6,a[1],b[0],TOP-.45,b[1],a[0],TOP-.45,a[1]);}
   const g2=new THREE.BufferGeometry();g2.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g2.computeVertexNormals();add(g2,whiteM);}}
 // ---- 竖向的墙：一条折线往上拉成一圈墙（u 按 8 米一家店） ----
 const wallStrip=(pts,y0,y1,m,closed=true,skip=null,uScale=8)=>{const pos=[],uv=[],n=pts.length;let per=0;for(let k=0;k<(closed?n:n-1);k++){const[a,b]=[pts[k],pts[(k+1)%n]],L=Math.hypot(b[0]-a[0],b[1]-a[1]);
     if(skip&&skip((a[0]+b[0])/2,(a[1]+b[1])/2)){per+=L;continue;}
     pos.push(a[0],y0,a[1],b[0],y0,b[1],b[0],y1,b[1],a[0],y0,a[1],b[0],y1,b[1],a[0],y1,a[1]);const u0=per/uScale,u1=(per+L)/uScale;uv.push(u0,0,u1,0,u1,1,u0,0,u1,1,u0,1);per+=L;}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m);};
 const ellPts=(cx,cz,rx,rz,n=64)=>{const p=[];for(let k=0;k<n;k++){const a=k/n*Math.PI*2;p.push([cx+rx*Math.cos(a),cz+rz*Math.sin(a)]);}return p;};
 const bands=[[LV[0],LV[1]-.45],[LV[1],LV[2]-.45],[LV[2],DECO[0]-.45],[DECO[0],DECO[1]-.45],[DECO[1],TOP]];
 bands.forEach(([y0,y1],k)=>{if(k<3)return;   /* 能走的三层改成下面的真店面，只有上面两层（只从中庭看得见）还用整圈贴图 */wallStrip(rrect(SH),y0,y1,shopM,true,k===0?door:null,8*NMV.length);for(const[cx,cz]of CORE)wallStrip(ellPts(cx,cz,CRX+1.25,CRZ+1.25).reverse(),y0,y1,shopM,true,null,8*NMV.length);   /* 核心筒外面一圈：反着绕，招牌字从走廊上看是正的 */   /* 一家店 8 米宽 */});
 // ---- 能走的三层：店面换成真几何（原来是一张 128 像素/家的贴图，太糊）----
 // 每家约 8 米：上面招牌（1024 像素/家，画在一张图上）、下面玻璃橱窗 + 竖框 + 门 + 壁柱，橱窗后面 0.45 米贴一张 Blender 渲染的店内图
 // 店内图：tools/v2/blender_shops.py 渲染 16 种店，拼成 assets/mall/shop_interiors.jpg（4×4，每格 1024×576，对应 8 米 × 4.5 米）
 // 真店名每个只出现一次、放在离对应玩法最近的位置（泡泡玛特在一楼盲盒机旁、万达影城在三楼检票口后面……），其余店用业态名
 let LIFT=null;   // A 塔电梯厅的位置（店面线上的中点 + 朝走廊的法线），tower.js 按它摆电梯门
 {const GEN=['潮玩','西餐','茶餐厅','眼镜','影城','美妆'];
  const NROW=NMV.length+GEN.length+1,RH=168,SIGN=(()=>{const[c,g]=cv(1024,RH*NROW),[e,ge]=cv(1024,RH*NROW);ge.fillStyle='#000';ge.fillRect(0,0,1024,RH*NROW);
    const row=(r,t,k,elev)=>{const y=r*RH,bg=['#1b1b1b','#9e1c1c','#203a52','#7e1d17','#2c2c2c','#2f7a52','#0f4d3a','#5a3b1f','#1d3a7a','#c0392b','#3a2a20','#d2382f','#2a2b2f','#b8487a','#7e1d17','#1b1b1b'][k%16],fg=['#ffffff','#fff3d6','#f2e3b3','#ffffff','#e8c46a','#ffffff','#ffffff','#f6e2b8','#ffffff','#ffffff','#e8c46a','#ffffff','#7fd0ff','#ffffff','#f6dc8f','#ff9a3a'][k%16];
      const gr=g.createLinearGradient(0,y,0,y+RH);gr.addColorStop(0,'#f1eee8');gr.addColorStop(.85,'#e4dfd6');gr.addColorStop(1,'#b9b2a6');g.fillStyle=gr;g.fillRect(0,y,1024,RH);   // 米白石材门头
      g.fillStyle='rgba(0,0,0,.08)';for(let x=0;x<1024;x+=128)g.fillRect(x,y,2,RH);                                                                                         // 石材分缝
      g.font='bold 96px "Microsoft YaHei","PingFang SC","SimHei",sans-serif';const tw=Math.min(600,g.measureText(t).width),pw=Math.max(320,tw+130),px=512-pw/2;
      g.fillStyle=bg;g.fillRect(px,y+16,pw,RH-34);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(px,y+16,pw,4);                                                              // 招牌灯箱
      g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const sx=Math.min(1,600/g.measureText(t).width);g.save();g.translate(512,y+RH/2-2);g.scale(sx,1);g.fillText(t,0,0);g.restore();
      if(elev){g.font='30px "Microsoft YaHei",sans-serif';g.fillText(elev,512,y+RH-14);}
      ge.fillStyle='rgba(255,236,200,.22)';ge.fillRect(px,y+16,pw,RH-34);ge.save();ge.fillStyle='rgba(255,255,255,.75)';ge.textAlign='center';ge.textBaseline='middle';ge.font='bold 96px "Microsoft YaHei","PingFang SC","SimHei",sans-serif';ge.translate(512,y+RH/2-2);ge.scale(sx,1);ge.fillText(t,0,0);ge.restore();};
    NMV.forEach((t,k)=>row(k,t,k));GEN.forEach((t,k)=>row(NMV.length+k,t,k));row(NROW-1,'A 塔电梯',4,'康莱德酒店 37F · 云上厦门 55F');
    const t1=ctex(c,false),t2=ctex(e,false);t1.generateMipmaps=t2.generateMipmaps=true;return[t1,t2];})();
  const signM=new THREE.MeshStandardMaterial({map:SIGN[0],emissive:'#ffffff',emissiveMap:SIGN[1],emissiveIntensity:.6,roughness:.5});
  const inT=new THREE.TextureLoader().load('../assets/mall/shop_interiors.jpg?v=938');inT.colorSpace=THREE.SRGBColorSpace;inT.anisotropy=8;
  const inM=new THREE.MeshBasicMaterial({map:inT,color:'#f4efe6'});
  const shopGlassM=new THREE.MeshStandardMaterial({color:'#eef6f8',transparent:true,opacity:.06,roughness:.05,metalness:.1,envMapIntensity:.3,depthWrite:false});shopGlassM.userData.noToy=true;   // 生图建模 S3：橱窗玻璃去白雾（原 .14 不透明 + 反射 1.4，toyfy 还会染成天蓝），noToy 让 toyfy 别改它
  const frameM=new THREE.MeshStandardMaterial({color:'#3a3d42',metalness:.7,roughness:.35,emissive:'#15171a',emissiveIntensity:.5}),pilM=whiteM;
  const ACC=new Map(),put=(m,arr)=>{let a=ACC.get(m);if(!a)ACC.set(m,a=[]);a.push(...arr);};
  const quad=(m,p,uv,n)=>{   // p: 4 个点 [x,y,z]（左下、右下、右上、左上），朝 n
    const e1=[p[1][0]-p[0][0],p[1][1]-p[0][1],p[1][2]-p[0][2]],e2=[p[3][0]-p[0][0],p[3][1]-p[0][1],p[3][2]-p[0][2]],cr=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],fl=cr[0]*n[0]+cr[2]*n[1]<0;
    const o=fl?[0,3,2,0,2,1]:[0,1,2,0,2,3];put(m,o.map(i=>[...p[i],...uv[i],n[0],n[1]]));};
  const boxL=(m,x,z,ux,uz,w,d,y0,y1)=>{const g=new THREE.BoxGeometry(w,y1-y0,d);g.rotateY(Math.atan2(-uz,ux));g.translate(x,(y0+y1)/2,z);(BOX.get(m)||BOX.set(m,[]).get(m)).push(g.toNonIndexed());};
  const BOX=new Map();
  const walkAt=(x,z)=>inRR(x,z,SH+.01)&&!core(x,z,1.3);
  const polys=[{p:rrect(SH,10)},...CORE.map(([cx,cz])=>({p:ellPts(cx,cz,CRX+1.25,CRZ+1.25,96)}))];
  const REAL=[[3,0,30,35],[5,1,-30,-41],[4,2,56,35],[1,2,30,-41],[2,2,60,-41]];   // [店号, 楼层, 大致位置]：真店名放哪
  const POOL=[16,17,18,19,21,6,7,8,9,10,11,12,13,14,15];                                          // 其余店：业态名（不重复出现影城）
  const units=[];
  for(let k=0;k<3;k++){const y0=LV[k],y1=(k<2?LV[k+1]:DECO[0])-.45,fh=.95,yg=y1-fh;
    polys.forEach((P,pi)=>{const pts=P.p,n0=pts.length,cum=[0];for(let i=0;i<n0;i++){const a=pts[i],b=pts[(i+1)%n0];cum.push(cum[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
      const L=cum[n0],nu=Math.max(1,Math.round(L/8)),ul=L/nu;
      const at=s=>{s=((s%L)+L)%L;let i=0;while(i<n0-1&&cum[i+1]<s)i++;const a=pts[i],b=pts[(i+1)%n0],f=(s-cum[i])/((cum[i+1]-cum[i])||1);return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];};
      for(let u=0;u<nu;u++){const s0=u*ul,m=at(s0+ul/2),pm=at(s0+ul/2+.3),tx=pm[0]-m[0],tz=pm[1]-m[1],tl=Math.hypot(tx,tz)||1;let nx=-tz/tl,nz=tx/tl;if(!walkAt(m[0]+nx*.8,m[1]+nz*.8)){nx=-nx;nz=-nz;}
        units.push({k,pi,u,s0,ul,at,nx,nz,m,y0,y1,yg,fh,shop:-1});}});}
  // 真店名：每个挑离目标最近的一家（泡泡玛特改成能走进去的店，见下面 SHOPS）
  for(const[sh,k,x,z]of REAL){let b=null,bd=1e9;for(const q of units)if(q.k===k&&q.shop<0){const d=Math.hypot(q.m[0]-x,q.m[1]-z);if(d<bd){bd=d;b=q;}}if(b){b.shop=sh;b.sign=sh;}}
  // A 塔电梯厅：西核心筒朝中庭那面一楼留个口
  {let b=null,bd=1e9;for(const q of units)if(q.k===0){const d=Math.hypot(q.m[0]+20.2,q.m[1]-6);if(d<bd){bd=d;b=q;}}if(b){b.shop=-2;b.sign=NROW-1;}}
  // 能走进去的店：每家挑离目标最近、外圈直的那段（转角弧上的、正门门厅的不要）；shop=-3 不贴店内图、不画旧招牌，中间开门洞
  for(const S of SHOPS){let b=null,bd=1e9;for(const q of units){if(q.k!==S.k||q.pi!==0||q.shop!==-1)continue;const a=q.at(q.s0),c=q.at(q.s0+q.ul);if(Math.abs(Math.hypot(c[0]-a[0],c[1]-a[1])-q.ul)>.05)continue;
      if(q.k===0&&[a,c,q.m].some(p=>door(p[0],p[1])))continue;const d=Math.hypot(q.m[0]-S.x,q.m[1]-S.z);if(d<bd){bd=d;b=q;}}
    if(!b)continue;const a=b.at(b.s0),c=b.at(b.s0+b.ul),NP=Math.max(2,Math.ceil(b.ul/1)),pw=b.ul/NP,dj=[];for(let j=0;j<NP;j++)if(Math.abs(((j+.5)/NP-.5)*b.ul)<1.3)dj.push(j);
    b.shop=-3;b.walk={id:S.id,spec:S,k:S.k,mx:b.m[0],mz:b.m[1],tx:(c[0]-a[0])/b.ul,tz:(c[1]-a[1])/b.ul,nx:b.nx,nz:b.nz,hw:b.ul/2,D:7.6,dh:dj.length*pw/2,dj,y0:b.y0,y1:b.y1,yg:b.yg,ul:b.ul};WALK.push(b.walk);}
  let ci=0;for(const q of units)if(q.shop===-1){const r=POOL[(ci*7+q.k*5)%POOL.length];ci++;q.sign=r;q.shop=r>=16?r-16:r;if(q.shop===4)q.shop=0;}
  const TU=.25,TV=.25,IN=.002;
  // 1F 走廊靠店面那一圈有商场外壳模型的吊顶下沿 / 奶油色横带（离地约 5.2 米往上），旧招牌整体压到它下面（招牌高度不变，橱窗跟着矮一点）；能走进去的店另有自己的门头，不跟着动（生图建模）
  for(const q of units){const{at,s0,ul,nx,nz,y0,k}=q,y1=(k===0&&!q.walk)?Math.min(q.y1,LV[0]+5.12):q.y1,yg=y1-q.fh,col=q.shop>=0?q.shop%4:0,rowI=q.shop>=0?Math.floor(q.shop/4):0,u0=col*TU,v0=1-(rowI+1)*TV,vt=Math.min(1,(yg-y0)/4.5)*TV;
    const rx=nz,rz=-nx;const p0=at(s0),p1=at(s0+ul),flip=((p1[0]-p0[0])*rx+(p1[1]-p0[1])*rz)<0;   // 站在走廊看过去，图要左右正着
    const sr=q.sign,sv0=1-(sr+1)/NROW,sv1=1-sr/NROW;
    const NP=Math.max(2,Math.ceil(ul/1));let open=[];
    for(let j=0;j<NP;j++){const f0=j/NP,f1=(j+1)/NP,a=at(s0+ul*f0),b=at(s0+ul*f1),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;
      const inDoor=k===0&&door(mx,mz);open.push(!inDoor);if(inDoor)continue;
      if(q.walk){if(!q.walk.dj.includes(j)){const A2=[a[0]-nx*.02,a[1]-nz*.02],B2=[b[0]-nx*.02,b[1]-nz*.02];quad(shopGlassM,[[A2[0],y0,A2[1]],[B2[0],y0,B2[1]],[B2[0],yg,B2[1]],[A2[0],yg,A2[1]]],[[0,0],[1,0],[1,1],[0,1]],[nx,nz]);}continue;}   // 能走进去的店：只留门洞两边的橱窗玻璃（看得见真店里），招牌、门头由 mall_shops.js 做
      const fa=flip?1-f0:f0,fb=flip?1-f1:f1,n=[nx,nz],off=(p,d)=>[p[0]-nx*d,p[1]-nz*d];
      if(q.shop!==-2){const A=off(a,.45),B=off(b,.45);quad(inM,[[A[0],y0,A[1]],[B[0],y0,B[1]],[B[0],yg,B[1]],[A[0],yg,A[1]]],[[u0+IN+fa*(TU-2*IN),v0+IN],[u0+IN+fb*(TU-2*IN),v0+IN],[u0+IN+fb*(TU-2*IN),v0+vt-IN],[u0+IN+fa*(TU-2*IN),v0+vt-IN]],n);
        const A2=off(a,.02),B2=off(b,.02);quad(shopGlassM,[[A2[0],y0,A2[1]],[B2[0],y0,B2[1]],[B2[0],yg,B2[1]],[A2[0],yg,A2[1]]],[[0,0],[1,0],[1,1],[0,1]],n);}
      const A3=off(a,-.08),B3=off(b,-.08);quad(signM,[[A3[0],yg,A3[1]],[B3[0],yg,B3[1]],[B3[0],y1,B3[1]],[A3[0],y1,A3[1]]],[[fa,sv0+.0005],[fb,sv0+.0005],[fb,sv1-.0005],[fa,sv1-.0005]],n);}
    // 框：两头壁柱、门头下沿一条灯带、橱窗竖框（约 2 米一根）、中间一扇门
    const tx=-nz,tz=nx,P=(f,d=0)=>{const p=at(s0+ul*f);return[p[0]+nx*d,p[1]+nz*d];};
    for(const f of[0,1]){if(k===0&&door(...P(f)))continue;const[x,z]=P(f,.05);boxL(pilM,x,z,tx,tz,.42,.32,y0,y1);}
    if(q.shop===-2){const[lmx,lmz]=P(.5,0);LIFT={x:lmx,z:lmz,nx,nz};const[bx,bz]=P(.5,-1.65),[cx2,cz2]=P(.5,-.82);boxL(pilM,bx,bz,tx,tz,ul,.1,y0,yg);for(const f of[0,1]){const[sx2,sz2]=P(f,-.82);boxL(pilM,sx2,sz2,tx,tz,.1,1.66,y0,yg);}boxL(pilM,cx2,cz2,tx,tz,ul,1.66,yg-.06,yg);boxL(floorM,cx2,cz2,tx,tz,ul,1.66,y0-.03,y0+.005);continue;}   // A 塔电梯厅：后墙、两侧墙、吊顶、地面，免得从口子里看穿核心筒
    const nm=Math.max(2,Math.round(ul/2));for(let j=1;j<nm;j++){const f=j/nm;if(k===0&&door(...P(f)))continue;if(q.walk&&Math.abs(f-.5)*ul<q.walk.dh+.05)continue;const[x,z]=P(f,.03);boxL(frameM,x,z,tx,tz,.07,.1,y0,yg);}
    {const ok=open.every(v=>v)&&!q.walk;if(ok){for(const f of[.38,.62]){const[x,z]=P(f,.04);boxL(frameM,x,z,tx,tz,.09,.12,y0,Math.min(yg,y0+2.7));}const[x,z]=P(.5,.04);boxL(frameM,x,z,tx,tz,ul*.24,.12,y0+2.62,y0+2.74);
      for(const f of[.47,.53]){const[hx,hz]=P(f,.1);boxL(steelM,hx,hz,tx,tz,.03,.04,y0+.8,y0+1.6);}}}
    for(let j=0;j<NP;j++){if(!open[j])continue;const a=P(j/NP,.0),b=P((j+1)/NP,.0),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
      boxL(frameM,mx+nx*.03,mz+nz*.03,tx,tz,L+.02,.08,yg-.06,yg+.02);boxL(ledM,mx+nx*.09,mz+nz*.09,tx,tz,L+.02,.04,yg-.08,yg-.05);if(!(q.walk&&q.walk.dj.includes(j)))boxL(frameM,mx+nx*.03,mz+nz*.03,tx,tz,L+.02,.08,y0,y0+.12);}}
  for(const[m,arr]of ACC){const g=new THREE.BufferGeometry(),pos=[],uv=[],nor=[];for(const v of arr){pos.push(v[0],v[1],v[2]);uv.push(v[3],v[4]);nor.push(v[5],0,v[6]);}
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));const o=add(g,m);if(m.transparent)o.renderOrder=2;}
  for(const[m,arr]of BOX)add(mergeGeometries(arr),m);}
 // 门厅两边的白墙
 for(const x of[-3,13])wallStrip([[x,-49.4],[x,-41.2]],LV[0],LV[1]-.45,whiteM,false);
 // 中庭边：每层一圈白色楼板边（看得出厚度）+ 一圈玻璃栏板 + 不锈钢扶手
 for(const L of lv){const P=ellPts(0,ATC,ATX,ATZ,72);wallStrip(P,L.y-1.1,L.y,whiteM);wallStrip(ellPts(0,ATC,ATX-.03,ATZ-.03,72),L.y-1.12,L.y-1.04,ledM);wallStrip(ellPts(0,ATC,ATX+.05,ATZ+.05,72),L.y,L.y+1.1,glassM);wallStrip(ellPts(0,ATC,ATX+.1,ATZ+.1,72),L.y+1.08,L.y+1.16,ledM);}
 // 扶梯洞的栏板（长边）+ 扶梯本身：斜着的梯身、两侧不锈钢裙板、黑色扶手带
 const ESTEPS=[];
 const stepTex=(()=>{const[c,g]=cv(64,64);g.fillStyle='#2c2f33';g.fillRect(0,0,64,64);g.fillStyle='#3e4247';for(let x=2;x<64;x+=6)g.fillRect(x,0,3,64);g.fillStyle='#e8c23a';g.fillRect(0,0,64,5);g.fillRect(0,0,4,64);g.fillRect(60,0,4,64);return ctex(c);})();
 const stepMat=new THREE.MeshStandardMaterial({map:stepTex,metalness:.6,roughness:.35});
 for(const e of E){for(const x of[e.x0,e.x1]){wallStrip([[x,e.z0],[x,e.z1]],e.y1,e.y1+1.1,glassM,false);wallStrip([[x,e.z0],[x,e.z1]],e.y1-1.1,e.y1,whiteM,false);}
   wallStrip([[e.x0,e.z0],[e.x1,e.z0]],e.y1,e.y1+1.1,glassM,false);
   const len=Math.hypot(e.z1-e.z0,e.y1-e.y0),ang=Math.atan2(e.y1-e.y0,e.z1-e.z0),dz=e.z1-e.z0,dy=e.y1-e.y0;
   const lanes=[[e.x0+.15,e.x0+1.65],[e.x1-1.65,e.x1-.15]];
   lanes.forEach(([a,b],li)=>{const w=b-a,cx=(a+b)/2,n=Math.ceil(len/.4),sz=dz/n,sy=dy/n;
     // 台阶：每级一块踏板 + 一块踢板，做成一整条，靠位移来“走”
     const parts=[];for(let k=-1;k<=n;k++){const t=new THREE.BoxGeometry(w,.05,sz*1.02);t.translate(cx,e.y0+(k+1)*sy-.025,e.z0+(k+.5)*sz);parts.push(t);const r=new THREE.BoxGeometry(w,sy,.04);r.translate(cx,e.y0+(k+.5)*sy,e.z0+k*sz+sz);parts.push(r);}
     const g=mergeGeometries(parts.map(q=>q.index?q.toNonIndexed():q));g.applyMatrix4(BASE);const m=new THREE.Mesh(g,stepMat);inner.add(m);
     const dir=li===e.up?1:-1;ESTEPS.push({m,dir,sz,sy,ux:Math.sin(TH),uz:Math.cos(TH)});
     // 两侧：玻璃栏板（底边金色灯带）+ 黑色扶手带 + 不锈钢裙板
     for(const x of[a-.08,b+.08]){const gl=new THREE.BoxGeometry(.03,.95,len);gl.rotateX(-ang);gl.translate(x,(e.y0+e.y1)/2+.6,(e.z0+e.z1)/2);add(gl,glassM);
       const hr=new THREE.BoxGeometry(.1,.08,len+.6);hr.rotateX(-ang);hr.translate(x,(e.y0+e.y1)/2+1.1,(e.z0+e.z1)/2);add(hr,stepM);
       const ld=new THREE.BoxGeometry(.05,.04,len);ld.rotateX(-ang);ld.translate(x,(e.y0+e.y1)/2+.14,(e.z0+e.z1)/2);add(ld,ledM);}
     const sk=new THREE.BoxGeometry(w+.4,.9,len);sk.rotateX(-ang);sk.translate(cx,(e.y0+e.y1)/2-.5,(e.z0+e.z1)/2);add(sk,steelM);});
   // 两条之间的不锈钢隔板
   {const cx=(e.x0+e.x1)/2,sk=new THREE.BoxGeometry(.3,1.1,len);sk.rotateX(-ang);sk.translate(cx,(e.y0+e.y1)/2+.4,(e.z0+e.z1)/2);add(sk,steelM);}}
 // 中庭底层：一圈休息座椅和几棵室内绿植
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2,x=Math.cos(a)*(ATX-3),z=ATC+Math.sin(a)*(ATZ-4);const b=new THREE.BoxGeometry(2.2,.45,.7);b.rotateY(-a);b.translate(x,LV[0]+.22,z);add(b,whiteM);
 }
 // 商场里的人：每层沿外圈走廊和中庭一圈来回走
 const paths=[];const mk=(pts,y)=>{const X=[],Z=[],Y=[],NX=[],NZ=[],A=[];const n=pts.length;for(let k=0;k<n;k++){const[a0,b0]=pts[k],[a1,b1]=pts[(k+1)%n],l=Math.hypot(a1-a0,b1-b0);if(l<.01)continue;const tx=(a1-a0)/l,tz=(b1-b0)/l;
     for(let d=0;d<l;d+=1){const lx=a0+tx*d,lz=b0+tz*d;
      // 西廊人流在井道前分流，预留横向摆动的空间。
      const detour=lz>30?clamp((18-Math.abs(lx+45))/11,0,1):0;
      const [wx,wz]=toW(lx,lz-8.55*detour*detour*(3-2*detour));X.push(wx);Z.push(wz);Y.push(Y0+y);const ntx=tx*cs+tz*sn,ntz=-tx*sn+tz*cs;NX.push(-ntz);NZ.push(ntx);A.push(Math.atan2(ntx,ntz));}}return{X,Z,Y,NX,NZ,A,L:X.length};};
 LV.forEach((y,k)=>{paths.push({p:mk(rrect(14.2,6),y),n:34,w:2.4});paths.push({p:mk(ellPts(0,ATC,ATX+(k?.6:-2),ATZ+(k?1:-3),48),y),n:12,w:1});});
 // ---- 中庭装饰 ----
 // 1) 地面拼花：中庭底下几圈深色大理石同心环 + 中间一圈铜色细线
 {const ringM=new THREE.MeshStandardMaterial({color:'#8f7b62',roughness:.15,metalness:.1,emissive:'#2a2218',emissiveIntensity:.5}),brass=new THREE.MeshStandardMaterial({color:'#c9a35a',metalness:.9,roughness:.25,emissive:'#4a3a1a',emissiveIntensity:.5});
  for(const[r0,r1,m]of[[ATX*.95,ATX*1.02,ringM],[ATX*.72,ATX*.75,brass],[ATX*.55,ATX*.62,ringM],[3.6,3.75,brass]]){const g=new THREE.RingGeometry(r0,r1,96,1);g.rotateX(-Math.PI/2);g.scale(1,1,ATZ/ATX);g.translate(0,LV[0]+.012,ATC);add(g,m);}}
 // 2) 白鹭雕塑（厦门市鸟）：圆形白石台座 + 一圈暖光灯带 + 抽象的白鹭——长颈、展翅
 {const wm=new THREE.MeshStandardMaterial({color:'#fbfaf6',roughness:.25,metalness:.05,emissive:'#6a6458',emissiveIntensity:.55}),y0=LV[0];
  const ped=new THREE.CylinderGeometry(3.2,3.4,.6,48);ped.translate(0,y0+.3,ATC);add(ped,whiteM);const led=new THREE.CylinderGeometry(3.42,3.42,.06,48,1,true);led.translate(0,y0+.05,ATC);add(led,ledM);
  const body=new THREE.SphereGeometry(1,32,16);body.scale(1.1,.75,2.1);body.rotateX(-.35);body.translate(0,y0+3.3,ATC);add(body,wm);
  const neck=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(0,y0+3.6,ATC-1.6),new V3(0,y0+4.9,ATC-2.1),new V3(0,y0+5.9,ATC-1.6),new V3(0,y0+6.5,ATC-2.2)]),24,.22,10);add(neck,wm);
  const head=new THREE.SphereGeometry(.38,16,10);head.scale(1,.9,1.4);head.translate(0,y0+6.55,ATC-2.35);add(head,wm);
  const beak=new THREE.ConeGeometry(.12,1.2,10);beak.rotateX(-Math.PI/2+.15);beak.translate(0,y0+6.45,ATC-3.2);add(beak,new THREE.MeshStandardMaterial({color:'#2b2b2b',roughness:.4}));
  for(const sd of[-1,1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.bezierCurveTo(1.5,.6,3.6,2.2,5.2,4.6);sh.bezierCurveTo(4.2,3.2,3.4,2.2,2.2,1.6);sh.bezierCurveTo(2.6,1.1,1.6,.3,0,-.5);
    const wg=new THREE.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:2,curveSegments:16});wg.scale(sd,1,1);wg.rotateY(sd*.35);wg.translate(sd*.6,y0+3.4,ATC+.2);add(wg,wm);}
  const legs=[-.35,.35].map(x=>{const g=new THREE.CylinderGeometry(.06,.06,2.6,8);g.translate(x,y0+1.9,ATC+.3);return g;});for(const g of legs)add(g,new THREE.MeshStandardMaterial({color:'#2b2b2b'}));
  // 台座外一圈花池
  const pl=new THREE.TorusGeometry(4.6,.55,10,48);pl.rotateX(Math.PI/2);pl.scale(1,.6,1);pl.translate(0,y0+.35,ATC);add(pl,whiteM);
  const fl=new THREE.TorusGeometry(4.6,.42,8,48);fl.rotateX(Math.PI/2);fl.scale(1,.5,1);fl.translate(0,y0+.62,ATC);add(fl,new THREE.MeshStandardMaterial({color:'#1f503c',emissive:'#182f2a',emissiveIntensity:.6,flatShading:true}));}
 // 3) 天窗下吊着的一群暖光灯球：粗细高低不一，整串慢慢转
 const MOBILE=new THREE.Group();{const outer=new THREE.Group();outer.matrixAutoUpdate=false;outer.matrix.copy(BASE);outer.add(MOBILE);MOBILE.position.set(0,0,ATC);inner.add(outer);
  const bm=new THREE.MeshStandardMaterial({color:'#fff6e4',emissive:'#ffd79a',emissiveIntensity:1.6,roughness:.3}),cm=new THREE.MeshBasicMaterial({color:'#b9b2a6'});
  const n=42,ball=new THREE.InstancedMesh(new THREE.SphereGeometry(1,20,12),bm,n),cab=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.012,1,4),cm,n),mm=new THREE.Matrix4();
  for(let k=0;k<n;k++){const a=k*2.39996,r=Math.sqrt(k/n)*(ATX-2.5),x=Math.cos(a)*r,z=Math.sin(a)*r*(ATZ/ATX)*.9,yb=LV[2]+2+((Math.sin(r*.7)+1)*.5)*(TOP-LV[2]-5)*.8+rnd0(-.6,.6),sc=rnd0(.097,.277);
    ball.setMatrixAt(k,mm.compose(new V3(x,yb,z),new THREE.Quaternion(),new V3(sc,sc,sc)));const cl=TOP-.9-yb;cab.setMatrixAt(k,mm.compose(new V3(x,yb+cl/2,z),new THREE.Quaternion(),new V3(1,cl,1)));}
  // 沿用原先 70 组的随机步数，避免改变商场外其他区域的位置。
  for(let i=n;i<70;i++){rnd0(-.6,.6);rnd0(.18,.5)}
  ball.frustumCulled=cab.frustumCulled=false;MOBILE.add(ball,cab);}   /* 实例的包围球只按单个球算，会被误判在画面外 */
 // 4) 三楼栏板上挂的欢迎横幅（街景里中庭栏板上挂着一条「欢迎……」），朝着正门
 {const[c,g]=cv(1024,160);g.fillStyle='#163448';g.fillRect(0,0,1024,160);g.strokeStyle='#e8c46a';g.lineWidth=8;g.strokeRect(10,10,1004,140);g.fillStyle='#ffe4ab';g.font='bold 66px "Microsoft YaHei",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('厦门世茂广场   /   EMALL',512,84);
  const bm=new THREE.MeshStandardMaterial({map:ctex(c,false),emissive:'#ffffff',emissiveMap:ctex(c,false),emissiveIntensity:.35,side:THREE.DoubleSide});const pg=new THREE.PlaneGeometry(6.86,.795);pg.rotateY(Math.PI);pg.translate(0,LV[2]-.805,ATC-ATZ-.19);add(pg,bm);}
 // 5) 每层天花在中庭四周做一道起伏的白色弧形吊顶带，底边一条暖光灯带
 for(const L of[LV[1],LV[2],DECO[0],DECO[1]]){const n=96,P=[];for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,w=1.2+.9*Math.sin(a*3);P.push([(ATX+2.2+w)*Math.cos(a),ATC+(ATZ+2.2+w)*Math.sin(a)]);}
   const pos=[],pos2=[];for(let k=0;k<n;k++){const[a,b]=[P[k],P[k+1]],h0=L-.45,h1=L-1.35;pos.push(a[0],h1,a[1],b[0],h1,b[1],b[0],h0,b[1],a[0],h1,a[1],b[0],h0,b[1],a[0],h0,a[1]);pos2.push(a[0],h1-.04,a[1],b[0],h1-.04,b[1],b[0],h1+.04,b[1],a[0],h1-.04,a[1],b[0],h1+.04,b[1],a[0],h1+.04,a[1]);}
   for(const[arr,m]of[[pos,whiteM],[pos2,ledM]]){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();add(g,m);}}
 const wellDoor=buildWell(THREE,inner,BASE,[...LV,...DECO]);
 emall({ctx,BASE,inner,LV,DECO,E,WALK,LIFT,ATC,ATX,ATZ});
 // 扶梯：站在哪一条上、往哪边走
 const escAt=(x,z)=>{const[lx,lz]=toL(x,z);for(const e of E)if(inE(e,lx,lz)){const mid=(e.x0+e.x1)/2,li=lx<mid?0:1;return{e,dir:li===e.up?1:-1};}return null;};
 const escTick=T=>{MOBILE.rotation.y=T*.05;for(const s of ESTEPS){const ph=((T*.5*s.dir)%s.sz+s.sz)%s.sz-s.sz/2,f=ph/s.sz;s.m.position.set(s.ux*ph,f*s.sy,s.uz*ph);}};
 // 生图建模（2026-12-01 返修）：中庭发灰发雾——室内材质照默认把室外天空的环境图反射回来（envMapIntensity 1），地面掠射角那片尤其白，远处像隔了层纱。
 //   照双子塔（0.3）、帝景苑（0.22）室内的做法压下来：一般 0.4，抛光地板 0.3；mall_more.js 后加进 inner 的件也一起（建好后分几次扫）
 {const done=new WeakSet(),pass=()=>inner.traverse(o=>{if(!o.isMesh)return;for(const m of[].concat(o.material)){if(!m||!m.isMeshStandardMaterial)continue;done.add(m);m.envMapIntensity=Math.min(m.envMapIntensity,m===floorM?.3:.4);}});   // 每遍都压（landmarks.js 建好商场后把地板设回 0.9，后面几遍拉回来）；抛光地板 0.3：发白发雾主要就是它
  pass();for(const t of[2e3,5e3,1e4,2e4])setTimeout(pass,t);
  // 从里面看到的墙、吊顶有一部分是 landmarks.js 的商场外壳模型（室外也要用，不能一直压）：人在商场里时把商场范围内别的顶层对象的材质也临时压下来，出去就恢复
  let near=null,isIn=false,ft=0;const keep=new Map();
  const collect=()=>{near=[];const B=new THREE.Box3(),c=[[-98,-52],[98,-52],[98,46],[-98,46]].map(([x,z])=>toW(x,z));
   const bx=[Math.min(...c.map(p=>p[0])),Math.max(...c.map(p=>p[0]))],bz=[Math.min(...c.map(p=>p[1])),Math.max(...c.map(p=>p[1]))];
   for(const o of scene.children){if(o===inner||o.isLight||o.isInstancedMesh)continue;B.setFromObject(o);if(B.isEmpty())continue;const cx=(B.min.x+B.max.x)/2,cz=(B.min.z+B.max.z)/2;
    if(B.max.x<bx[0]||B.min.x>bx[1]||B.max.z<bz[0]||B.min.z>bz[1]||Math.max(B.max.x-B.min.x,B.max.z-B.min.z)>1500)continue;near.push(o);}};
  (ctx.onFrame=ctx.onFrame||[]).push(dt=>{ft-=dt||0;if(ft>0)return;ft=.5;const P=ctx.__P;if(!P)return;const[lx,lz]=toL(P.x,P.z),inside=inRR(lx,lz,0)&&P.y<Y0+TOP;if(inside===isIn)return;isIn=inside;
   if(inside){if(!near)collect();for(const o of near)o.traverse(q=>{if(!q.isMesh)return;for(const m of[].concat(q.material)){if(!m||!m.isMeshStandardMaterial||done.has(m)||keep.has(m))continue;keep.set(m,m.envMapIntensity);m.envMapIntensity=Math.min(m.envMapIntensity,.4);}});}
   else{for(const[m,v]of keep)m.envMapIntensity=v;keep.clear();}});}
 return{WALK,LIFT,wellDoor,inner,surfaces,surface,blocker,toW,toL,Y0,TH,paths,LV,shopM,ceilM,floorM,whiteM,escAt,escTick,ledM,E};}
