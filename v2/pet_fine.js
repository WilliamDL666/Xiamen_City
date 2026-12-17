// 跟随原模型的绑定姿势，先由品种修改头身，再在同一骨架上生成一层精细件。
// 使用眼睛、胸、颈与四肢的真实边界，不改变骨长或播放中的动画。每只只多一批绘制。
export function refinePet(T,model,url='') {
  if (typeof location!=='undefined' && new URLSearchParams(location.search).has('oldpets')) return;
  const modern=!new URLSearchParams(globalThis.location?.search).has('oldpv976');
  const husky=modern&&url.includes('dog_husky');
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
    if(husky&&/_main$/.test(o.name))o.material.color.set(0x465473);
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
      if(modern&&dog&&bone==='eyes'){
        const k=husky?1.14:1.06;
        v.z+=.003;
        if(o===eye){v.x*=k;v.y=(v.y-.51)*(husky?1.02:1)+.51;p.setXYZ(i,v.x,v.y,v.z)}else p.setZ(i,v.z);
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
  const hs=dog?e.x/(.036*(husky?1.14:modern?1.06:1)):e.x/.046;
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
  if(modern&&dog&&!muzzle.isEmpty()){
    // 从鼻尖、眼轴求得每个品种的比例。笑弧、口角、舌尖与脸颊短绒挂在头骨上。
    const n=ctr(muzzle),dz=muzzle.max.z;
    const chin=0xfff3dc,coal=0x422732;
    const fluff=/dog_(husky|collie|golden)/.test(url);
    const side=husky?0x526082:/dog_collie/.test(url)?0x362d2b:0xe8b370;
    const warm=/dog_(golden|teddy)/.test(url)?0xe9b87b:chin;
    part(orb,'head',coal,0,n.y-.042*hs,dz-.025,.026*hs,.016*hs,.014*hs,-.05);
    part(orb,'head',0xec7181,0,n.y-.054*hs,dz-.019,.017*hs,.017*hs,.009*hs,-.26);
    part(dot,'head',0xb84859,0,n.y-.053*hs,dz-.0098,.0012,.007,.0015);
    part(orb,'head',0x4b3443,0,n.y-.018*hs,dz-.007,.0022,.016*hs,.002);
    for(const s of [-1,1]){
      part(orb,'head',warm,s*.017*hs,n.y-.019*hs,dz-.022,.026*hs,.017*hs,.017*hs,-.2,s*.17);
      part(orb,'head',coal,s*.024*hs,n.y-.034*hs,dz-.019,.014*hs,.003*hs,.004*hs,0,s*.46);
      for(const [a,b] of [[.017,.017],[.025,.022],[.028,.015]])
        part(dot,'head',0x916652,s*a*hs,n.y-b*hs,dz-.006,.0017,.00155,.00145);
      if(!/dog_teddy/.test(url)){
        for(let j=0;j<(fluff?4:2);j++){
          const t=j/3;
          part(orb,'head',warm,s*(.063+.01*t)*hs,e.y-(.051-.031*t)*hs,e.z-(.048+.012*t)*hs,
            (.027+.004*t)*hs,.022*hs,.041*hs,-.11,s*(.68-.91*t));
        }
        if(fluff){
          for(let j=0;j<3;j++)part(orb,'head',side,s*(.068+j*.005)*hs,e.y+(.006-.013*j)*hs,e.z-(.056+j*.007)*hs,
            (.025-.002*j)*hs,.018*hs,.037*hs,-.15,s*(.66-.21*j));
        }
      }
      if(husky){
        part(orb,'head',0xfff7e7,s*.041,e.y+.025,e.z-.018,.016,.0065,.010,.02,-s*.22);
        part(orb,'head',0xf4ae99,s*.059,e.y-.023,e.z-.003,.013,.006,.005,0,s*.1);
        part(orb,'head',0xd48181,s*.058,e.y+.064,e.z-.06,.015,.033,.007,-.09,-s*.34);
        part(orb,'head',0xfff4e6,s*.057,e.y+.054,e.z-.053,.008,.022,.005,-.12,-s*.29);
        for(let j=0;j<3;j++){
          const u=.004*j;
          part(orb,'head',j===1?0x626f89:side,s*(.009+.007*j),e.y+.049+u,e.z-.042-u,
            .011,.029-.002*j,.012,-.58,-s*(.17+.18*j));
        }
      }
    }
    if(husky){
      // 头顶白斑延至鼻梁，三节绒尾末端为白尖。
      part(orb,'head',0xfff7ed,0,e.y+.012,e.z+.002,.013,.036,.01,-.43);
      part(orb,'head',0xfff7ed,0,e.y-.01,e.z+.006,.019,.022,.01,-.19);
      for(let i=0;i<3;i++)for(let j=0;j<6;j++){
        const ang=j*Math.PI/3+i*.25;
        part(orb,'tail'+(i+1),i===2?0xfff9ed:j>2?0x5a6686:0xb1b6c9,
          .027*Math.cos(ang),.398-.012*i+.029*Math.sin(ang),-.246-.052*i,.019,.02,.044,
          -.18+.3*Math.sin(ang),.12*Math.cos(ang));
      }
    }
  }
  // 软皮项圈与缝边、花形铜牌，随胸口呼吸。狗颈较高，使用原有颈部关节。
  const collar=dog&&!neck.isEmpty()?neck:chest;
  const pivot=ctr(collar),sx=size(collar).x/2;
  const h=pivot.y+(dog?0:.051),d=pivot.z+(dog?0:.014);
  const width=sx*(dog?1.05:.976),depth=dog?sx*1.23:(chest.max.z-d+.009)/Math.cos(.60);
  const angle=dog?-.65:-.60,bone=dog?'neck':'chest';
  const band=husky?0xd83035:dog?0x16857e:0xc94437;
  const base=h+Math.sin(angle)*depth,front=d+Math.cos(angle)*depth;
  part(ring,bone,band,0,h,d,width,depth,.213,Math.PI/2-angle);
  for(const k of [-1,1]){
    part(pipe,bone,gold,0,h+.008*k,d+.005*k,width*1.022,depth*1.022,.105,Math.PI/2-angle);
  }
  const y=base-.021,frontZ=front+.010;
  if(dog&&modern){
    // 三角领巾从颈两侧贴到胸口。牵引扣与项圈同一根骨头。
    const ax=-width-.008,ay=h+.002,az=d+.005;
    const link=new T.TorusGeometry(.011,.0025,6,14);
    part(link,bone,gold,ax,ay,az,1,1,1,.58);link.dispose();
    const tab=new T.Object3D();tab.name='pet_leash_clip';
    tab.position.set(ax,ay,az).applyMatrix4(eye.skeleton.boneInverses[joints[bone]]);
    bones[joints[bone]].add(tab);
    const flap=husky?0xe53b3b:0x15998d;
    for(const s of [-1,1]){
      part(orb,bone,flap,s*width*.54,base+.006,front-.012,width*.73,.022,.024,-.5,s*.48);
      part(orb,bone,flap,s*width*.78,base+.025,front-.031,.022,.022,.044,.62,s*.35);
    }
    if(husky){
      part(orb,bone,0xc63231,.069,h+.018,d-.054,.023,.021,.025,0,.06);
      part(orb,bone,flap,.073,h+.026,d-.1,.017,.019,.06,-.21);
      part(orb,bone,0xffb338,.073,h+.033,d-.13,.018,.019,.004,-.21);
    }
  }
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
