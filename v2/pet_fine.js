// 跟随原模型的绑定姿势，先由品种修改头身，再在同一骨架上生成一层精细件。
// 使用眼睛、胸、颈与四肢的真实边界，不改变骨长或播放中的动画。每只只多一批绘制。
export function refinePet(T,model,url='') {
  if (typeof location!=='undefined' && new URLSearchParams(location.search).has('oldpets')) return;
  const surfaces=[],joints={};
  let eye;
  model.traverse(o=>{
    if(!o.isSkinnedMesh) return;
    if (/_eye$/.test(o.material.name)) eye=o;
    surfaces.push(o);
  });
  if (!eye) return;
  const dog=eye.material.name==='dog_eye',bones=eye.skeleton.bones;
  bones.forEach((b,i)=>joints[b.name]=i);
  if(joints.eyes==null||joints.head==null||joints.chest==null)return;
  // 长毛和扁脸模型的毛尖会遮住瞳孔与鼻头，沿面部法向补偿原有眼球与高光。
  const furLift=/dog_teddy/.test(url)?.020:/dog_(golden|collie)/.test(url)?.007:0;
  const flat=!dog&&eye.geometry.attributes.position.getZ(0)<.215;
  const right=new T.Box3(),neck=new T.Box3(),chest=new T.Box3(),muzzle=new T.Box3();
  const paws=new Map(),v=new T.Vector3(),colour=new T.Color();
  for (const o of surfaces) {
    const g=o.geometry,{position:p,skinIndex}=g.attributes;
    const fur=/_(cream|stripe|orange|main|belly|dark)$/.test(o.name);
    const a=fur?(g.attributes.color||new T.BufferAttribute(new Float32Array(p.count*3),3)):null;
    for (let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i);
      const bone=bones[skinIndex.getX(i)].name;
      if(bone==='eyes'&&(furLift||flat)){
        v.z+=flat?.009:furLift;
        p.setZ(i,v.z);
      }
      if((furLift&&/_dark$/.test(o.name))||(flat&&/_pink$/.test(o.name)&&v.z>.186)){
        v.z+=flat?.008:furLift;
        p.setZ(i,v.z);
      }
      if(o===eye&&v.x>0)right.expandByPoint(v);
      if(bone==='neck')neck.expandByPoint(v);
      if(bone==='chest')chest.expandByPoint(v);
      if(bone==='head'&&/_dark$/.test(o.name))muzzle.expandByPoint(v);
      if(bone.endsWith('_lo')&&v.y<.033) {
        if(!paws.has(bone))paws.set(bone,new T.Box3());
        paws.get(bone).expandByPoint(v);
      }
      if(!fur)continue;
      // 毛尖稍亮，腹下和内腿稍暗。顶点色与蒙皮一起变形，没有追随镜头的噪点。
      if(g.attributes.color)colour.fromBufferAttribute(a,i);else colour.setRGB(1,1,1);
      const shade=.83+.19*Math.min(1,v.y*3.65)+.045*Math.cos(80*v.z+Math.sin(34*v.x)+49*v.y);
      a.setXYZ(i,colour.r*shade,colour.g*shade,colour.b*(shade+.025));
    }
    if(furLift||flat){p.needsUpdate=true; g.computeBoundingSphere();}
    if(fur){
      a.needsUpdate=true;g.setAttribute('color',a);
      o.material.vertexColors=true;o.material.roughness=.87;
    }
  }
  if(right.isEmpty()||chest.isEmpty())return;
  const vertices=[],normals=[],colors=[],indices=[],skin=[],weight=[];
  const orb=new T.SphereGeometry(1,10,7),dot=new T.SphereGeometry(1,7,4);
  const ring=new T.TorusGeometry(1,.049,8,36),pipe=new T.TorusGeometry(1,.018,5,36);
  const p=new T.Vector3(),normal=new T.Vector3(),m=new T.Matrix4(),nm=new T.Matrix3();
  function part(g,bone,tint,x,y,z,sx,sy,sz,pitch=0,roll=0) {
    const offset=vertices.length/3;
    m.makeRotationFromEuler(new T.Euler(pitch,0,roll)).scale(v.set(sx,sy,sz)).setPosition(x,y,z);
    nm.getNormalMatrix(m);colour.set(tint);
    const a=g.attributes;
    for(let i=0;i<a.position.count;i++) {
      p.fromBufferAttribute(a.position,i).applyMatrix4(m);
      normal.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);
      vertices.push(p.x,p.y,p.z);normals.push(normal.x,normal.y,normal.z);
      colors.push(colour.r,colour.g,colour.b);
      skin.push(joints[bone],0,0,0);weight.push(1,0,0,0);
    }
    for(const k of g.index.array)indices.push(k+offset);
  }
  const ctr=box=>box.getCenter(new T.Vector3()),size=box=>box.getSize(new T.Vector3());
  const e=ctr(right),r=size(right).multiplyScalar(.5),z=right.max.z;
  const dark=0x281e2b,cream=0xffead0,gold=0xffbc55;
  const iris=eye.material.color.clone();
  if(iris.r+iris.g+iris.b<.17) iris.set(0xae6535);
  eye.material.color.set(dark);eye.material.roughness=.4;
  const hs=dog?e.x/.036:e.x/.046;
  for(const s of [-1,1]) {
    const x=s*e.x,y=e.y;
    part(orb,'eyes',iris,x,y-r.y*.05,z-r.z*.43,r.x*.88,r.y*.90,r.z*.65);
    part(orb,'eyes',0x191a27,x,y+r.y*.08,z-r.z*.22,r.x*(dog?.69:.59),r.y*.77,r.z*.58);
    part(dot,'eyes',0xfffdf3,x-s*r.x*.28,y+r.y*.39,z+r.z*.29,r.x*.31,r.x*.31,r.x*.18);
    part(dot,'eyes',0xffedcf,x+s*r.x*.32,y-r.y*.28,z+r.z*.31,r.x*.125,r.x*.125,r.x*.085);
    // 眉毛与脸颊在 head 上，眨眼时只收起瞳孔与高光。
    if(dog) {
      part(orb,'head',cream,x*.94,y+.022*hs,z-.02*hs,.012*hs,.004*hs,.004*hs,0,-s*.24);
      part(orb,'head',0xe8997a,x*1.36,y-.021*hs,z-.018*hs,.012*hs,.005*hs,.006*hs);
      if(!muzzle.isEmpty()){
        const nose=ctr(muzzle);
        part(dot,'head',0x1a1421,s*.007*hs,nose.y-.002,muzzle.max.z-.001,.004,.0025,.002);
        if(s>0)part(dot,'head',0xd6b6a5,0,nose.y+.007,muzzle.max.z-.002,.007,.0025,.002);
      }
    }else{
      const f=(e.z-.155-(flat?.009:0))/.082;
      const mark=(color,x,y,z,rx,ry,rz,roll=0)=>part(orb,'head',color,x*hs,.29+(y-.29)*hs,.155+(z-.155)*f,rx*hs,ry*hs,rz*f,0,roll);
      mark(0xdf8978,s*.065,.285,.235,.014,.006,.005);
      for(const [x,y] of [[.024,.275],[.032,.271],[.023,.267]])mark(0x815444,s*x,y,.257,.0016,.0016,.0017);
      mark(0x77423b,s*.009,.266,.259,.010,.0019,.002,s*.15);
      if(s>0)mark(0x77423b,0,.272,.258,.0018,.007,.002);
    }
  }
  // 软皮项圈与缝边、花形铜牌，随胸口呼吸。狗颈较高，使用原有颈部关节。
  const collar=dog&&!neck.isEmpty()?neck:chest;
  const pivot=ctr(collar),sx=size(collar).x/2;
  const h=pivot.y+(dog?0:.051),d=pivot.z+(dog?0:.014);
  const width=sx*(dog?1.05:.976),depth=dog?sx*1.23:(chest.max.z-d+.009)/Math.cos(.60);
  const angle=dog?-.65:-.60,bone=dog?'neck':'chest';
  const band=dog?0x16857e:0xc94437;
  const base=h+Math.sin(angle)*depth,front=d+Math.cos(angle)*depth;
  part(ring,bone,band,0,h,d,width,depth,.213,Math.PI/2-angle);
  for(const k of [-1,1]){
    part(pipe,bone,gold,0,h+.008*k,d+.005*k,width*1.022,depth*1.022,.105,Math.PI/2-angle);
  }
  const y=base-.021,frontZ=front+.010;
  part(orb,bone,gold,0,base-.009,front+.008,.006,.013,.005);
  part(orb,bone,gold,0,y,frontZ,.021,.021,.007);
  part(orb,bone,0x78442c,0,y,frontZ+.003,.017,.017,.006);
  for(let j=0;j<5;j++){
    const a=2*Math.PI*j/5;
    part(dot,bone,cream,.008*Math.sin(a),y+.008*Math.cos(a),frontZ+.009,.004,.0055,.002,0,-a);
  }
  part(dot,bone,gold,0,y,frontZ+.010,.004,.004,.002);
  for(const [joint,bb] of paws){
    const p=ctr(bb),r=size(bb).x*.166;
    for(const i of [-1,0,1])part(orb,joint,cream,p.x+i*r*1.57,.016,bb.max.z-r*.81-Math.abs(i)*.004,r,.012,.016);
  }
  orb.dispose();dot.dispose();ring.dispose();pipe.dispose();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
  geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
  geometry.setIndex(indices);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.58});
  const accent=new T.SkinnedMesh(geometry,mat);
  accent.name='pet_fine';accent.bind(eye.skeleton,eye.bindMatrix);
  eye.parent.add(accent);
  return ()=>mat.dispose();
}
