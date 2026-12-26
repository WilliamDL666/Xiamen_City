import {raceWake} from './race_wake.js?v=1012';
import * as T from 'three';
import {clamp,angle} from './race_routes.js?v=1012';

// 复用游戏中的车库模型；对手每辆车烘成一批，忽略内饰、牌照和玩家个性装饰。
function bake(model,tint,ghost=false){
  const pos=[],colors=[],normal=[],root=model.group;
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),p=new T.Vector3(),n=new T.Vector3(),shade=new T.Color();
  root.traverseVisible(o=>{
    if(!o.isMesh||o.userData.vehiclePlate||o.userData.carmodPart)return;
    const {geometry:g,material:m}=o,attr=g.attributes.position,normals=g.attributes.normal;
    if(!attr||!normals)return;
    const mat=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),rot=new T.Matrix3().getNormalMatrix(mat);
    if(/^(?:c_body|c_roof)$/.test(m.name))shade.set(tint);
    else if(m.name==='c_taillight')shade.setRGB(3,.035,.012);
    else if(m.userData.glass)shade.set('#233755');
    else shade.copy(m.color);
    for(let k=0;k<(g.index?.count||attr.count);k++){
      const i=g.index?g.index.getX(k):k;
      p.fromBufferAttribute(attr,i).applyMatrix4(mat);n.fromBufferAttribute(normals,i).applyNormalMatrix(rot);
      pos.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);colors.push(shade.r,shade.g,shade.b);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return new T.Mesh(g,ghost?new T.MeshBasicMaterial({color:'#62e5f6',transparent:true,opacity:.24,depthWrite:false}):new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.17,emissive:'#23303d',emissiveIntensity:.46}));
}
function canvasMap(w,h,paint){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  paint(cv.getContext('2d'));
  const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function bloom(color){
  return canvasMap(96,96,q=>{
    const g=q.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff');g.addColorStop(.18,color);g.addColorStop(1,color+'00');
    q.fillStyle=g;q.fillRect(0,0,96,96);
  });
}
// 比赛铺面直接沿行驶轨迹和高程铺设，独立于普通交通的桥面分块及其显隐。
function racingSurface(root,t){
  const width=t.event.width+.39;
  const asphalt=canvasMap(768,1024,q=>{
    let seed=1399;
    const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
    const gradient=q.createLinearGradient(0,0,768,0);
    for(const [n,col] of [[0,'#283953'],[.15,'#41526a'],[.25,'#364761'],[.37,'#435776'],[.5,'#3a4d67'],[.63,'#435776'],[.75,'#364761'],[.85,'#41526a'],[1,'#283953']])gradient.addColorStop(n,col);
    q.fillStyle=gradient;q.fillRect(0,0,768,1024);
    for(let i=0;i<89000;i++){
      q.fillStyle=i%2?'#faffff0f':'#0616351d';q.fillRect(random()*768,random()*1024,1+random()*2,1+random()*2.5);
    }
    for(let side of [0,1]){
      q.save();if(side){q.translate(768,0);q.scale(-1,1)}
      for(let i=0;i<8;i++){
        q.fillStyle=i%2?'#f19042':'#faefdb';q.fillRect(0,i*128,36,128);
        q.fillStyle='#11213939';q.fillRect(0,i*128+123,36,5);
      }
      q.fillStyle='#85f7f6';q.fillRect(42,0,7,1024);
      q.fillStyle='#f9fdff';q.fillRect(52,0,3,1024);
      q.restore();
    }
    q.fillStyle='#edeadaad';q.fillRect(380,84,8,247);q.fillRect(380,596,8,247);
  });
  asphalt.wrapT=T.RepeatWrapping;
  const coord=[],uv=[],indices=[];
  for(const [i,p] of t.data.entries()){
    for(const d of [-1,1]){
      coord.push(p.x+d*width*Math.cos(p.yaw),p.y+.041,p.z-d*width*Math.sin(p.yaw));
      uv.push((d+1)*.5,p.s/15.5);
    }
    if(i){const k=i*2;indices.push(k-2,k,k-1,k-1,k,k+1)}
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coord,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  const mat=new T.MeshStandardMaterial({map:asphalt,roughness:.81,side:T.DoubleSide,emissive:0x121e35,emissiveIntensity:.47,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  mat.userData.noToy=true;
  const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;
  mesh.name='赛事专用铺面';root.add(mesh);
}
function roadProps(root,t){
  racingSurface(root,t);
  const width=t.event.width+.25;
  const turn=canvasMap(256,100,q=>{
    q.fillStyle='#351e1d';q.fillRect(0,0,256,100);
    q.strokeStyle='#fff3c4';q.lineWidth=10;q.shadowBlur=15;q.shadowColor='#ff5b16';
    for(let n=0;n<3;n++)for(const x of [23,93,163]){q.beginPath();q.moveTo(x,10);q.lineTo(x+39,50);q.lineTo(x,90);q.stroke()}
    q.fillStyle='#ff8d2f';q.fillRect(0,0,256,4);q.fillRect(0,96,256,4);
  });
  const geo=new T.PlaneGeometry(2.4,.92);
  const mat=new T.MeshBasicMaterial({map:turn,side:T.DoubleSide,color:new T.Color(1.45,1.15,.96)});
  const markers=new T.InstancedMesh(geo,mat,24);
  markers.frustumCulled=false;root.add(markers);
  const o=new T.Object3D(),orange=new T.MeshBasicMaterial({color:new T.Color(2.1,.41,.052)}),cool=new T.MeshBasicMaterial({color:new T.Color(.69,1.55,1.91)});
  const lines=new T.InstancedMesh(new T.BoxGeometry(.063,.08,4.25),cool,140);lines.frustumCulled=false;root.add(lines);
  const gate=new T.Group();root.add(gate);
  const posts=new T.BoxGeometry(.155,4,.155);
  for(const s of [-1,1]){
    const bar=new T.Mesh(posts,orange);bar.position.set(s*width,2,0);gate.add(bar);
    for(let i=0;i<4;i++){
      const strip=new T.Mesh(new T.BoxGeometry(.169,.22,.169),cool);
      strip.position.set(s*width,.3+i*.78,0);gate.add(strip);
    }
  }
  const plate=new T.Mesh(new T.PlaneGeometry(4,1),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide}));
  plate.rotation.y=Math.PI;plate.position.y=4.26;gate.add(plate);
  const flag=new T.Mesh(new T.BoxGeometry(width*2,.075,.097),orange);flag.position.y=4;gate.add(flag);
  let stage=-1,prev=-1;
  return m=>{
    if(stage!==m.gate&&!m.done){
      stage=m.gate;
      const p=t.at(t.gates[stage]);gate.position.set(p.x,p.y,p.z);gate.rotation.y=p.yaw;
      plate.material.map?.dispose();
      plate.material.map=canvasMap(512,128,q=>{
        q.fillStyle='#13273c';q.beginPath();q.roundRect(0,0,512,128,24);q.fill();q.lineWidth=8;q.strokeStyle='#ff9739';q.stroke();
        q.fillStyle='#fff7e9';q.font='bold 61px Microsoft YaHei';q.textAlign='center';
        q.fillText(stage===t.gates.length-1?'终  点':'检查点 '+String(stage+1).padStart(2,'0'),256,86);
      });plate.material.needsUpdate=true;
    }
    const first=Math.floor(m.s/6);if(first===prev)return;prev=first;
    markers.count=lines.count=0;
    for(let i=first-2;i<=first+44;i++){
      const d=i*6;if(d<0||d>t.length)continue;
      const p=t.at(d),yaw=p.yaw,diff=angle(t.at(d+31).yaw-t.at(d-12).yaw);
      for(const s of [-1,1]){
        const a=t.at(d,width*s);
        o.position.set(a.x,a.y+.14,a.z);o.rotation.set(a.pitch,yaw,0,'YXZ');o.scale.set(1,1,1);o.updateMatrix();
        const k=lines.count++;lines.setMatrixAt(k,o.matrix);
        lines.setColorAt(k,new T.Color(Math.abs(diff)>.13?'#ff7721':'#59cbe5'));
      }
      if(i%3===0&&Math.abs(diff)>.043){
        const s=-Math.sign(diff),p=t.at(d,s*width);
        o.position.set(p.x,p.y+.97,p.z);o.rotation.set(0,yaw+Math.PI+s*.68,0);o.scale.set(s,1,1);o.updateMatrix();markers.setMatrixAt(markers.count++,o.matrix);
      }
    }
    markers.instanceMatrix.needsUpdate=lines.instanceMatrix.needsUpdate=true;
    if(lines.instanceColor)lines.instanceColor.needsUpdate=true;
  };
}
function effects(root,car){
  const rig=new T.Group(),w=car.hw*.564,z=-car.hl+.025;
  root.add(rig);
  const red=bloom('#ff2419'),blue=bloom('#29c4ff'),fire=bloom('#ff7513');
  const rear=[],trails=[],flames=[],wet=[];
  const sprite=(map,color=0xffffff)=>{
    const o=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,transparent:true,color,depthWrite:false}));
    rig.add(o);return o;
  };
  const plane=(map,x,y,z)=>{
    const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide}));
    rig.add(o);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);return o;
  };
  for(const s of [-1,1]){
    const led=sprite(red);led.position.set(w*s,car.h*.594,z-.031);rear.push(led);
    const tail=plane(red,w*s,car.h*.58,z-.6);trails.push(tail);
    const reflected=plane(red,s*w,.044,z-.81);wet.push(reflected);
    if(car.exhaust){
      const a=sprite(fire);a.position.set(s*car.exhaust.x,car.exhaust.y,car.exhaust.z-.22);flames.push(a);
      const b=plane(blue,s*car.exhaust.x,car.exhaust.y,car.exhaust.z-.52);flames.push(b);
    }
  }
  const pts=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(3*104),3);pts.setAttribute('position',a);
  const spray=new T.Points(pts,new T.PointsMaterial({color:0xc4deeb,size:.071,transparent:true,depthWrite:false,map:blue,blending:T.AdditiveBlending}));
  spray.frustumCulled=false;rig.add(spray);
  let age=0;
  return (S,m,dt,rain)=>{
    age+=dt;rig.position.set(S.x,S.y,S.z);rig.rotation.set(S.pitch,S.yaw,0,'YXZ');
    const speed=Math.min(1,m.v/36),hot=m.boost;
    rear.forEach(x=>{x.scale.set(m.brake?.62:.35,m.brake?.16:.072,1);x.material.opacity=m.brake?.76:.31});
    trails.forEach(x=>{x.scale.set(.078,.52+speed*1.15+hot*2.15,1);x.material.opacity=speed*(.51+hot*.39)});
    wet.forEach(x=>{x.scale.set(.67,2.63,1);x.material.opacity=.12+rain*.81});
    flames.forEach((o,i)=>{
      o.visible=hot>.08;
      const k=hot*(.83+Math.sin(age*87+i)*.17);
      o.scale.set(i%2?.31:.55*k,i%2?1.69*k:.25*k,1);o.material.opacity=hot;
    });
    spray.visible=speed>.16&&(rain>.02||Math.abs(m.slip)>.03);
    if(!spray.visible)return;
    spray.material.opacity=speed*(.21+.51*rain+.55*Math.abs(m.slip));
    for(let j=0;j<a.count;j++){
      const t=(age*2.4+j*.381966)%1;
      a.setXYZ(j,(j%2?-1:1)*(w+.15+t*(.46+.21*Math.sin(j*9))),.08+t*(1-t)*1.6+.09*Math.cos(j*7),z+.39-t*(speed*3.5+Math.sin(j)));
    }
    a.needsUpdate=true;
  };
}

function instruments(ui,m,track,S){
  const gs=ui.querySelector('.gauge').getContext('2d'),mp=ui.querySelector('.map').getContext('2d'),tau=2*Math.PI;
  function arc(q,x,y,r,color,w,a=0,b=tau){
    q.beginPath();q.arc(x,y,r,a,b);
    if(w){q.strokeStyle=color;q.lineWidth=w;q.stroke()}
    else{q.fillStyle=color;q.fill()}
  }
  function circle(q){
    q.clearRect(0,0,384,384);
    arc(q,192,192,182,'#0c2038bd');arc(q,192,192,182,'#fff0d9b8',3);
  }
  return ()=>{
    circle(gs);const f=clamp(0,1,m.v/65);
    for(let i=0;i<=32;i++){
      const a=.79*Math.PI+i*.0443*Math.PI;
      arc(gs,192,192,158,i/32<f?'#ffda89':'#8ca0b7',i%4===0?28:11,a,a+.011);
    }
    arc(gs,192,192,171,'#ff9c3e',12,.79*Math.PI,(.79+1.42*f)*Math.PI);
    arc(gs,192,192,163,'#44ebf4',14,.27*Math.PI,(.27+.46*m.nitro)*Math.PI);
    gs.textAlign='center';gs.fillStyle='#fff3d8';gs.font='italic 900 107px system-ui';gs.fillText(Math.round(m.v*3.6),192,222);
    gs.font='italic bold 28px system-ui';gs.fillText('km/h',192,269);
    circle(mp);mp.save();mp.beginPath();mp.arc(192,192,179,0,tau);mp.clip();
    mp.translate(192,258);
    const k=1.39,loc=(p)=>[-k*((p.x-S.x)*Math.cos(S.yaw)-(p.z-S.z)*Math.sin(S.yaw)),-k*((p.x-S.x)*Math.sin(S.yaw)+(p.z-S.z)*Math.cos(S.yaw))];
    mp.beginPath();for(let d=-190;d<270;d+=5){const p=track.at(clamp(0,track.length,m.s+d));mp.lineTo(...loc(p))}
    mp.lineWidth=25;mp.strokeStyle='#576e85';mp.stroke();mp.lineWidth=11;mp.strokeStyle='#ffd289';mp.stroke();
    for(const a of m.rivals)arc(mp,...loc(track.at(a.s,a.side)),6,'#fff');
    if(m.ghost)arc(mp,...loc(track.at(m.ghost.s,m.ghost.side)),6,'#21e5eb');
    mp.beginPath();mp.moveTo(0,-33);mp.lineTo(-20,17);mp.lineTo(0,9);mp.lineTo(20,17);mp.closePath();mp.strokeStyle='#453b39';mp.lineWidth=4;mp.stroke();mp.fillStyle='#ff942e';mp.fill();mp.restore();
  };
}
export async function raceView(ctx,t,m,car){
  const S=ctx.drive.S,root=new T.Group(),camera=ctx.camera;
  root.name='鹭岛城市赛车 · 封闭赛段';root.userData.noFarCull=true;
  const colors=['#1ae5d3','#da275d','#f6bf24','#52a1f0','#f0eee5'];
  const others=await Promise.all(m.rivals.map((a,i)=>ctx.garage.model(['wedge','sport','hothatch','evsedan','lambo'][i])));
  const npcs=others.map((o,i)=>bake(o,colors[i]));
  const ghost=bake(car,'#31ffe1',true);
  ghost.visible=false;root.add(ghost,...npcs);
  const posts=roadProps(root,t),lights=effects(root,car),wake=raceWake(root,car);
  ctx.scene.add(root);
  let paint,prevYaw=null;
  const aim=new T.Vector3();
  function draw(dt){
    for(const [i,a] of m.rivals.entries()){
      const mesh=npcs[i];mesh.visible=Math.abs(a.s-m.s)<205;
      if(mesh.visible){
        const p=t.at(a.s,a.side);
        mesh.position.set(p.x,p.y,p.z);mesh.rotation.set(p.pitch,p.yaw,0,'YXZ');
      }
    }
    if(m.ghost){
      const p=t.at(m.ghost.s,m.ghost.side);
      const gap=m.ghost.s-m.s;
      // 个人最佳车在尾随相机与车身之间时渐隐，不遮挡当前车身。
      const fade=Math.min(1,(gap>0?gap-3.9:-gap-10.5)/5);
      ghost.visible=Math.abs(gap)<175&&fade>0;
      ghost.material.opacity=.17*Math.max(0,fade);
      ghost.position.set(p.x,p.y+.035,p.z);ghost.rotation.set(p.pitch,p.yaw,0,'YXZ');
    }
    posts(m);lights(S,m,dt,ctx.weather?.wet||0);wake(S,m,dt);
    paint?.();
    const speed=clamp(0,1,m.v/52),p=t.at(m.s),next=t.at(m.s+11,0);
    const target=p.yaw+m.heading*.39+m.slip*.14;
    if(prevYaw===null||!dt)prevYaw=target;
    else prevYaw+=angle(target-prevYaw)*Math.min(1,dt*8.6);
    const back=(car.hl+5.48)+.31*speed+.29*m.boost,up=1.95+car.h*.39+speed*.36;
    const sin=Math.sin(prevYaw),cos=Math.cos(prevYaw);
    const px=S.x-sin*back,pz=S.z-cos*back;
    const y=Math.max(S.y+up+Math.sin(p.pitch)*back,ctx.ground(px,pz)+1.62);
    camera.position.set(px,y,pz);
    aim.set(S.x+sin*6+(next.x-S.x-sin*11)*.23,S.y+.88+(next.y-S.y)*.46,S.z+cos*6+(next.z-S.z-cos*11)*.23);
    camera.lookAt(aim);
    const fov=51+speed*5+m.boost*7;
    if(Math.abs(camera.fov-fov)>.031){camera.fov=fov;camera.updateProjectionMatrix()}
  }
  return {draw,setup:ui=>{paint=instruments(ui,m,t,S)},dispose(){
    root.removeFromParent();
    const geos=new Set(),mats=new Set();
    root.traverse(o=>{if(o.geometry&&!o.isSprite)geos.add(o.geometry);if(o.material)mats.add(o.material);if(o.isInstancedMesh)o.dispose()});
    for(const g of geos)g.dispose();
    for(const a of mats){a.map?.dispose();a.dispose()}
  }};
}

