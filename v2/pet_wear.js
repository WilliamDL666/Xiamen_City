// 每款配件按局部坐标建模，正面朝 +Z。商店的缩略图直接使用同一批模型渲染。
const white=0xfff5dd,gold=0xefaa33,red=0xdb374b,navy=0x12385e,sky=0x2986aa;
export function piece(T,id){
 const g=new T.Group();g.name=id;
 function mesh(geom,c,x,y,z,w,h,d,roll=0,pitch=0,alpha=1){
   const m=new T.Mesh(geom,new T.MeshStandardMaterial({color:c,roughness:.54,transparent:alpha<1,opacity:alpha}));
   m.scale.set(w,h,d);m.rotation.set(pitch,0,roll);m.position.set(x,y,z);g.add(m);return m
 }
 const o=(...a)=>mesh(new T.SphereGeometry(1,18,12),...a);
 const drum=(...a)=>mesh(new T.CylinderGeometry(.955,1,2,40),...a);
 const ring=(c,x,y,z,r,t,pitch=0)=>mesh(new T.TorusGeometry(r,t,9,32),c,x,y,z,1,1,1,0,pitch);
 function line(c,r,...points){
   const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
   mesh(new T.TubeGeometry(curve,Math.max(4,points.length*4),r,8,false),c,0,0,0,1,1,1);
 }
 function blossom(x,y,z,r,c,b,n){
   for(let i=0;i<n;i++){
     const a=i*2*Math.PI/n;
     o(c,x-r*.62*Math.sin(a),y+r*.62*Math.cos(a),z,r*.24,r*.44,r*.18,a)
   }
   o(b,x,y,z+r*.09,r*.48,r*.48,r*.23)
 }
 const both=[-1,1],quarter=Math.PI/2;
 if(id==='boater'){
   o(0xebae58,0,.04,0,1.05,.064,1.01);
   for(let i=0;i<6;i++)ring(i%2?0xf9d18a:0xe4a453,0,.089-i*.004,0,.704+i*.061,.017,quarter);
   drum(0xf7c46c,0,.29,0,.668,.246,.668);o(0xffdb86,0,.524,0,.642,.04,.642);
   drum(navy,0,.192,0,.68,.082,.68);ring(white,0,.254,0,.679,.013,quarter);
   for(const s of both)o(red,.35+s*.113,.21,.597,.145,.104,.072,s*.39);
   o(gold,.35,.207,.68,.077,.077,.06)
 }else if(id==='beret'){
   drum(0x9e243c,0,.083,0,.702,.11,.702);o(red,.05,.29,0,.868,.362,.847,.12);
   o(0xf06162,.103,.654,0,.089,.09,.089);
   blossom(-.27,.283,.824,.209,white,gold,7)
 }else if(id==='sprout'){
   o(gold,0,.022,0,.28,.157,.27);line(0x40874a,.058,[0,.05,0],[.07,.45,0],[-.08,.93,0]);
   for(const s of both){
     const h=s===1?.645:.894;
     o(s===1?0x65be4f:0x98d441,s*.377,h,0,.455,.202,.135,s*.525);
     line(0x367a38,.017,[.025,h-.21,.074],[s*.33,h-.006,.136],[s*.582,h+.12,.103])
   }
 }else if(id==='sailor'){
   o(0xfbf6e1,0,.406,0,.87,.29,.86);drum(navy,0,.166,0,.698,.16,.698);
   for(const y of [.052,.137,.29])ring(white,0,y,0,.696,.019,quarter);
   o(navy,0,.348,.752,.205,.204,.061);
   ring(gold,0,.463,.812,.042,.018);line(gold,.023,[0,.443,.817],[0,.249,.817]);
   line(gold,.026,[-.126,.336,.817],[0,.245,.817],[.126,.336,.817])
 }else if(['ink','peach','tea','ocean'].includes(id)){
   const [frame,glass,alpha]=({tea:[0xab6515,0xb75a0d,.41],ink:[0x402238,0x94e2fb,.11],peach:[0xfe6a8d,0xff84a4,.36],ocean:[0x12243b,0x164168,.91]})[id];
   for(const s of both){
     const x=.55*s;
     o(glass,x,0,0,.411,.411,.04,0,0,alpha);ring(frame,x,0,0,.418,id==='ink'?.04:.055);
     line(white,.018,[x-.283,.098,.045],[x-.193,.235,.045],[x-.102,.27,.045]);
     line(frame,.042,[s*.971,0,0],[s*1.17,0,-.244],[s*1.37,.045,-.764]);
     o(gold,s*.979,0,.037,.042,.056,.04)
   }
   line(frame,.043,[-.145,0,0],[0,.062,.008],[.145,0,0])
 }else if(id==='knot'||id==='navy'){
   for(const s of both){
     o(id==='navy'?navy:0xb22d47,.274*s,-.29,0,.17,.44,.063,s*.54);
     if(id==='navy')o(white,.32*s,-.34,.065,.037,.312,.018,s*.54);
     o(id==='navy'?white:red,.419*s,.087,.015,.414,.314,.159,s*.305);
     o(id==='navy'?sky:0xbc243d,.364*s,.068,.152,.201,.055,.025,s*.22);
   }
   o(id==='navy'?gold:white,0,.036,.148,.219,.211,.152)
 }else if(id==='lemon')blossom(0,0,0,.753,white,gold,9);
 else if(id==='bell'){
   ring(red,0,.453,0,.215,.084);o(gold,0,-.092,.021,.54,.56,.54);
   ring(0xffda76,0,-.056,.02,.536,.046,quarter);
   o(navy,0,-.294,.536,.072,.072,.045);line(navy,.03,[0,-.31,.55],[0,-.499,.424],[0,-.621,.22]);
   o(white,-.22,.168,.46,.095,.065,.032,.46)
 }else if(id==='wings'){
   for(const s of both)for(let j=0;j<4;j++){
     o(j===0?0xffd479:j%2?white:0xe9e9ff,(.84-.08*j)*s,.564-j*.172,.15*j,.29,1.04-.104*j,.172,-s*(.69+j*.179));
     o(white,(.566-.04*j)*s,.387-j*.18,.54,.175,.505,.145,-s*(.69+j*.23))
   }
   blossom(0,.23,.632,.32,0xffd169,red,7)
 }else if(id==='bag'){
   const box=(c,x,y,z,w,h,d)=>{
     const geom=new T.BoxGeometry(2*w,2*h,2*d,10,10,6),ps=geom.attributes.position,v=new T.Vector3(),a=new T.Vector3(),r=Math.min(.135,d*.97);
     for(let j=0;j<ps.count;j++){
       v.fromBufferAttribute(ps,j);a.set(T.MathUtils.clamp(v.x,-w+r,w-r),T.MathUtils.clamp(v.y,-h+r,h-r),T.MathUtils.clamp(v.z,-d+r,d-r));
       v.sub(a).setLength(r).add(a);ps.setXYZ(j,v.x,v.y,v.z)
     }
     geom.computeVertexNormals();mesh(geom,c,x,y,z,1,1,1)
   };
   line(0x883721,.069,[-.29,.42,0],[-.18,.769,0],[.18,.769,0],[.29,.42,0]);
   box(0xb94c21,0,0,0,.757,.649,.341);box(0xe58039,0,.32,.297,.757,.288,.154);
   box(0xde6c2a,0,-.303,.384,.526,.243,.128);
   for(const s of both){
     box(0x692b25,s*.376,.06,.503,.091,.391,.047);
     box(gold,s*.376,.026,.546,.12,.091,.033)
   }
   box(white,0,.332,.455,.193,.085,.019)
 }else if(id==='melon'){
   o(0x198454,0,0,0,.90,.718,.377);o(0xb7e66a,0,0,.157,.821,.66,.293);
   o(0xfe5759,0,0,.24,.732,.588,.287);
   for(const s of both)for(let j=0;j<3;j++)o(0x4a2430,(j-1)*.331,s*.211,.51-Math.abs(j-1)*.042,.047,.083,.02,.16*s)
 }else if(id==='bloom')blossom(0,0,0,.918,0xffb537,0x7b4227,12);
 return g
}

// 以原始绑定位为参照，跟随品种、幼崽比例和每一帧的头、胸、颈部动作。
function measure(T,model){
 let eye;const meshes=[];
 model.traverse(o=>{if(!o.isSkinnedMesh||o.name==='pet_fine')return;meshes.push(o);if(/_eye$/.test(o.material.name))eye=o});
 if(!eye)return;
 const {bones}=eye.skeleton,ids=Object.fromEntries(bones.map((o,i)=>[o.name,i]));
 const bounds={head:new T.Box3(),chest:new T.Box3(),eyes:new T.Box3(),neck:new T.Box3()},v=new T.Vector3();
 for(const mesh of meshes){
   const {position,skinIndex}=mesh.geometry.attributes;
   for(let j=0;j<position.count;j++){
     const name=bones[skinIndex.getX(j)].name;
     if(bounds[name]&&(name!=='eyes'||mesh===eye))bounds[name].expandByPoint(v.fromBufferAttribute(position,j))
   }
 }
 const {eyes,head,chest,neck}=bounds,hasNeck=!neck.isEmpty(),collar=hasNeck?neck:chest;
 if(eyes.isEmpty()||head.isEmpty()||chest.isEmpty())return;
 const mid=b=>b.getCenter(new T.Vector3()),e=mid(eyes),c=mid(collar);
 const radius=Math.max(head.max.x*.81,eyes.max.x*1.29);
 const hw=(eyes.max.x-(eyes.max.y-eyes.min.y)*.46)/.55;
 const h=hasNeck?e.y+radius*.76:e.y+radius*.84;
 const mounts={
   head:['head',0,h,mid(head).z-.004,radius*1.06,-.11],
   face:['head',0,e.y,eyes.max.z+.015,hw,0],
   neck:[hasNeck?'neck':'chest',0,hasNeck?c.y-.039:c.y-.026,Math.max(collar.max.z,c.z+collar.max.x)+.018,Math.max(.066,chest.max.x*.687),-.12],
   back:['chest',0,chest.max.y+.02,chest.min.z-.022,chest.max.x*.91,1.21]
 };
 return {eye,ids,mounts}
}
// 合并不透明布料以及透光镜片。每只宠物最多多两次绘制，衣橱换装时释放旧网格。
export function petWear(T,model){
 let rig;const active=[];
 function dispose(){for(const a of active){a.removeFromParent();a.geometry.dispose();a.material.dispose()}active.length=0}
 function put(look={}){
   dispose();
   if(!Object.values(look).some(Boolean))return;
   rig??=measure(T,model);if(!rig)return;
   const {eye,ids,mounts}=rig,sets=new Map();
   const v=new T.Vector3(),nm=new T.Matrix3();
   for(const [slot,[name,x,y,z,r,rx]] of Object.entries(mounts)){
     const id=look[slot];if(!id)continue;
     const a=piece(T,id);a.position.set(x,y,z);a.rotation.x=rx;a.scale.setScalar(r);
     if(id==='beret')a.rotation.z=.14;
     if(slot==='back')a.rotation.set(-1.12,Math.PI,0,'YXZ');
     a.updateMatrixWorld(true);
     for(const m of a.children){
       const {color:col,opacity:o}=m.material;
       if(!sets.has(o))sets.set(o,{position:[],normal:[],color:[],skinIndex:[],skinWeight:[],index:[]});
       const b=sets.get(o),g=m.geometry,{position,normal}=g.attributes,offset=b.position.length/3;
       nm.getNormalMatrix(m.matrixWorld);
       for(let j=0;j<position.count;j++){
         v.fromBufferAttribute(position,j).applyMatrix4(m.matrixWorld);b.position.push(v.x,v.y,v.z);
         v.fromBufferAttribute(normal,j).applyNormalMatrix(nm);b.normal.push(v.x,v.y,v.z);
         b.color.push(col.r,col.g,col.b);b.skinIndex.push(ids[name],0,0,0);b.skinWeight.push(1,0,0,0)
       }
       for(const k of g.index.array)b.index.push(k+offset);
       g.dispose();m.material.dispose()
     }
   }
   for(const [opacity,b] of sets){
     const geo=new T.BufferGeometry();geo.setIndex(b.index);
     for(const field of ['position','normal','color','skinWeight'])geo.setAttribute(field,new T.Float32BufferAttribute(b[field],field==='skinWeight'?4:3));
     geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(b.skinIndex,4));
     const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:opacity<1?.19:.56,opacity,transparent:opacity<1,depthWrite:opacity>=1});
     mat.userData.toy=true;
     const mesh=new T.SkinnedMesh(geo,mat);mesh.name='island_pet_wear';mesh.bind(eye.skeleton,eye.bindMatrix);
     mesh.frustumCulled=false;mesh.castShadow=opacity===1;
     eye.parent.add(mesh);active.push(mesh)
   }
 }
 return {put,dispose}
}
