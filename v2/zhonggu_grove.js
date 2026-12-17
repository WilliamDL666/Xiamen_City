// 钟鼓山林带。按 v2/data/c 的山谷、地块和路径留白，不改变索道净空和原站位。
// 参考携程钟鼓索道游客照片所示的阔叶林、花岗岩及开阔的望海方向。
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

function random(seed) {
  return () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
}

// 轮廓由上下错开的榕冠构成。顶点色压低树底亮度，纹理负责小尺度的叶面碎光。
function banyan(level=0) {
  const pieces = [];
  function layer(g, x, y, z, w, h, d, shade) {
    const p = g.attributes.position, c = [];
    for (let i=0;i<p.count;i++) {
      const u=p.getX(i), v=p.getY(i), s=p.getZ(i);
      const f = shade * (.62 + .32*v + .105*Math.sin(u*6+s*4));
      c.push(f*(1+.2*v),f,f*(1-.25*v));
      const wav = 1 + .085*Math.sin(6*u+5*v+3*s);
      p.setXYZ(i,x+u*w*wav,y+v*h*wav,z+s*d*wav);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    pieces.push(g.index?g.toNonIndexed():g);
  }
  if(level===2){
    layer(new T.IcosahedronGeometry(1),0,.63,0,1.14,.399,1.13,1.06);
    return pieces[0];
  }
  const side=()=>level ? new T.OctahedronGeometry(1) : new T.IcosahedronGeometry(1);
  layer(new T.SphereGeometry(1,level?6:7,level?3:4),0,.7,0,.88,.32,.84,1.2);
  layer(side(),-.51,.58,.44,.67,.31,.65,.83);
  layer(side(),.56,.56,-.39,.64,.28,.68,.92);
  const stem=new T.CylinderGeometry(.024,.048,.91,level?3:5,1,true);
  const col=[];
  for(let i=0;i<stem.attributes.position.count;i++) col.push(.46,.093,.12);
  stem.setAttribute('color',new T.Float32BufferAttribute(col,3));
  pieces.push(stem.translate(0,.27,0).toNonIndexed());
  return mergeGeometries(pieces);
}

function canopyMaterial(ctx) {
  const [cv,g]=ctx.cv(256,256), r=random(971);
  g.fillStyle='#afaeb5';g.fillRect(0,0,256,256);
  for(let i=0;i<2150;i++) {
    const x=r()*256,y=r()*256,rad=1.7+r()*3.2;
    g.fillStyle=['#f4f9cd','#7e899c','#fffedb','#c2caaf','#b4b995'][i%5];
    g.beginPath();g.ellipse(x,y,rad,rad*.54,r()*Math.PI,0,Math.PI*2);g.fill();
  }
  const map=new T.CanvasTexture(cv);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(2.4,1.2);
  return new T.MeshLambertMaterial({vertexColors:true,map});
}

// 以米为单位烘焙道路/水体/建筑的禁植区。每块用完即释放。
function mask(ctx,c) {
  const size=ctx.W.chunk,[cv,g]=ctx.cv(size,size),d=c.d;
  g.translate(-c.i*size,-c.j*size);
  g.lineJoin='round';
  function mark(rings,width) {
    g.beginPath();
    for(const ring of rings){
      for(let i=0;i<ring.length;i++)g[i?'lineTo':'moveTo'](ring[i][0],ring[i][1]);
      g.closePath();
    }
    g.fill('evenodd');
    g.lineWidth=width;
    g.stroke();
  }
  for (const key of ['car','side','foot'])for(const roads of d[key])mark(roads,key==='foot'?5:11);
  for (const b of d.b)mark([b.p],11);
  for (const lake of d.water)mark(lake[1],10);
  for (const key of ['pitch','track','sand'])for(const r of d.green[key]||[])mark(r,12);
  const data=g.getImageData(0,0,size,size).data;
  cv.width=cv.height=1;
  return (x,z)=>{
    const i=Math.floor(x-c.i*size),j=Math.floor(z-c.j*size);
    return i<0||j<0||i>=size||j>=size||data[4*(j*size+i)+3]>0;
  };
}

export function valley(ctx,A,ux,uz,L,ropeY){
  const forest=new T.Group(), tree=banyan(), leaf=canopyMaterial(ctx);
  forest.name='钟鼓山 · 鹭岛林海';
  ctx.scene.add(forest);
  const rocks=[], entries=[], groups=[], medium=banyan(1), distant=banyan(2);
  const stone=new T.DodecahedronGeometry(1,0), attr=stone.attributes.position;
  for(let j=0;j<attr.count;j++){
    const x=attr.getX(j),y=attr.getY(j),z=attr.getZ(j);
    attr.setXYZ(j,x+.2*y,y+.1*Math.sin(4*x+6*z),z+.08*x);
  }
  stone.computeVertexNormals();
  const granite=new T.MeshLambertMaterial({flatShading:true});
  const stats={trees:0,rocks:0,clearance:Infinity,total:0,ready:0};
  ctx.zhongguGrove=stats;
  const basis=new T.Object3D();
  function instances(geo,material,list,name) {
    const mesh=new T.InstancedMesh(geo,material,list.length);
    mesh.name=name;
    for(let i=0;i<list.length;i++){
      const [x,y,z,w,h,d,a,col]=list[i];
      basis.position.set(x,y,z);basis.scale.set(w,h,d);basis.rotation.y=a;basis.updateMatrix();
      mesh.setMatrixAt(i,basis.matrix);
      mesh.setColorAt(i,col);
    }
    mesh.computeBoundingSphere();
    forest.add(mesh);
    if(geo===tree)groups.push(mesh);
  }
  function plant(c) {
    const r=random(20889+c.i*793+c.j*7819), batch=[], busy=mask(ctx,c);
    const size=ctx.W.chunk;
    // 高处疏密相间的花岗岩堆，山脚的凤凰木间断成带，避免把视线封死。
    for(let j=0;j<22;j++)for(let i=0;i<22;i++){
      const x=size*(c.i+(i+.1+r()*.8)/22),z=size*(c.j+(j+.1+r()*.8)/22);
      const t=((x-A[0])*ux+(z-A[1])*uz)/L, d=Math.abs((z-A[1])*ux-(x-A[0])*uz);
      if(t<.012||t>.995||d>387||busy(x,z))continue;
      if(Math.min(t,1-t)*L<41&&d<45 || z<-1232&&x<12 || z>-530&&x<-158)continue;
      const y=ctx.ground(x,z);
      if(y<1.95||y<10&&d>348||ctx.camBlocked(x,z,y+3))continue;
      const nearTunnel=ctx.zhonggu?.locate(x,z);
      if(nearTunnel&&nearTunnel.y+8>y)continue;
      const hilly=(Math.sin(.035*x-.017*z)+Math.cos(.021*x+.046*z)+2)/4;
      if(d>312+r()*75||y<10&&r()>hilly+.42)continue;
      const radius=(5.35+r()*3.2)*(1+.15*hilly);
      let h=(1.47+r()*.66)*radius;
      // 包含吊杆和摆幅的实测包络，卡入边界的树缩低或跳过。
      if(d<radius*1.48+4.9){
        const maxY=Math.min(ropeY(t-.013),ropeY(t),ropeY(t+.013))-7.1;
        h=Math.min(h,(maxY-y)/1.06);
        if(h<4.7)continue;
        stats.clearance=Math.min(stats.clearance,maxY+7.1-y-h*1.06);
      }
      if(y>29&&d>20&&hilly>.5&&r()<.21){
        const w=5+r()*7;
        for(let b=0;b<3;b++){
          const ax=x+(r()-.5)*w,az=z+(r()-.5)*w,ay=ctx.ground(ax,az);
          if(Math.abs(ay-y)>7||ctx.camBlocked(ax,az,ay+4))continue;
          const rw=w*(.52+.4*r()),rh=w*(.54+.7*r()),angle=r()*6.28;
          const rr=Math.max(rw,w*.63);
          const safe=([dx,dz])=>!busy(ax+dx,az+dz)&&!ctx.camBlocked(ax+dx,az+dz,ay+2);
          if(![[0,0],[rr,0],[-rr,0],[0,rr],[0,-rr]].every(safe))continue;
          rocks.push([ax,ay-.33,az,rw,rh,w*.63,angle,new T.Color(['#bba68e','#e3d3b6','#968c81'][b])]);

        }
        continue;
      }
      const phoenix=hilly>.71&&r()<.29;
      const color=new T.Color().setHSL(phoenix ? .016+.033*r() : .27+.123*r()-.06*hilly,
        phoenix ? .81 : .39+.27*r(),phoenix ? .52+.11*r() : .21+.145*r()+.035*hilly);
      const slope=Math.max(Math.abs(ctx.ground(x+4,z)-y),Math.abs(ctx.ground(x,z+4)-y));
      if(slope>h*.65)continue;
      batch.push([x,y-.39,z,radius,h,radius*(.85+.21*r()),r()*6.28,color]);
      ctx.addObs?.(x,z,.26,h*.59);
    }
    if(batch.length)instances(tree,leaf,batch,'钟鼓山 · 阔叶林和凤凰木');
    stats.trees+=batch.length;
    stats.ready++;
    if(stats.ready===entries.length&&rocks.length){
      instances(stone,granite,rocks,'钟鼓山 · 花岗岩群');
      stats.rocks=rocks.length;
      // 岩块跨越多个障碍网格，按占地和高度登记，保证跨边界时仍然生效。
      for(const [x,y,z,w,h,d,a] of rocks){
        const c=Math.cos(a),s=Math.sin(a);
        const p=Array.from({length:8},(_,i)=>{
          const u=w*.75*Math.cos(i*Math.PI/4),v=d*.75*Math.sin(i*Math.PI/4);
          return [x+c*u+s*v,z-s*u+c*v];
        });
        const r=Math.max(w,d);
        ctx.addColl({p,bb:[x-r,z-r,x+r,z+r],y0:y-2,y1:y+h*.82});
      }
    }
  }
  for(let j=-6;j<=-2;j++)for(let i=-2;i<=1;i++){
    const c=ctx.city.CK.get(i+','+j);
    if(c)entries.push(c);
  }
  stats.total=entries.length;
  const pending=new Set(entries),center=new T.Vector3(-20,65,-840);
  ctx.onFrame.push(()=>{
    const pos=ctx.camera.position;
    forest.visible=pos.distanceToSquared(center)<2750*2750;
    if(!forest.visible)return;
    // 近处三团相接，远处保留相同树形轮廓。按地块分档并设回差，减少边界来回跳变。
    for(const mesh of groups){
      const d2=pos.distanceToSquared(mesh.boundingSphere.center);
      const near=mesh.geometry===tree ? 330 : 295;
      const far=mesh.geometry===distant ? 720 : 780;
      mesh.geometry=d2<near*near ? tree : d2>far*far ? distant : medium;
    }
    if(!pending.size)return;
    // 避免进城同帧扫完二十块多边形。复用城市流式加载，不单独请求。
    for(const c of pending)if(c.d){pending.delete(c);plant(c);break;}
  });
}
