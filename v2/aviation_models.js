// 原创程序模型：哑光玩具比例，机头+Z；参考福建省航空学会的厦金湾观光直升机照片。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// 生图建模 12-11：直升机换成 Blender 精修模型 assets/bld/heli.glb（tools/v2/bld/b_heli.py，AS350 这一级的比例），天上的民航机换成 assets/bld/airliner.glb；
// 没加载上（或网址带 ?oldmodels，拍改前对比用）就退回下面的程序模型。接口不变：helicopter() → {root, rotor, tailRotor, seat}，plane() → root（机头 +Z）
const GLB = {};
if (!/[?&]oldmodels/.test(location.search)) {const GL = new GLTFLoader(); await Promise.all([['heli', 'heli.glb?v=1012'], ['air', 'airliner.glb?v=1012']].map(([k, f]) => GL.loadAsync('../assets/bld/' + f).then(g => {GLB[k] = g.scene;}).catch(e => console.warn('飞机模型没加载上', f, e))));}
function prepGlb(T, sc) {if (sc.userData.prepped) return; sc.userData.prepped = true;
  sc.traverse(o => {if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true; const m = o.material; if (!m || m.userData._prep) return; m.userData._prep = true; m.userData.toy = true;
    if (m.userData.glass) {o.renderOrder = 2; o.castShadow = false; m.transparent = true; m.opacity = .3; m.depthWrite = false; m.side = T.DoubleSide; m.roughness = .05; m.metalness = .15;}
    else if (m.userData.lit) {m.emissive = m.color.clone(); m.emissiveIntensity = .9;}});}
// 桨盘：转快了把桨叶藏起来，换一张半透明的模糊圆盘（中间深、外圈淡，带两圈桨尖的亮线）
function rotorDisc(T, R, light) {const cv = document.createElement('canvas'); cv.width = cv.height = 256; const q = cv.getContext('2d'), g = q.createRadialGradient(128, 128, 8, 128, 128, 127);
  g.addColorStop(0, 'rgba(40,46,50,.0)'); g.addColorStop(.12, 'rgba(40,46,50,.32)'); g.addColorStop(.85, 'rgba(40,46,50,.22)'); g.addColorStop(.97, 'rgba(60,66,70,.35)'); g.addColorStop(1, 'rgba(60,66,70,0)');
  q.fillStyle = g; q.fillRect(0, 0, 256, 256); if (light) {q.strokeStyle = 'rgba(255,255,255,.18)'; q.lineWidth = 2; q.beginPath(); q.arc(128, 128, 118, 0, Math.PI * 2); q.stroke();}
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; const m = new T.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, side: T.DoubleSide}); m.userData.noToy = true;
  const d = new T.Mesh(new T.CircleGeometry(R, 48), m); d.name = 'rotor_blur'; d.renderOrder = 3; d.visible = false; return d;}
export function makeAviationModels(T){
  const materials=new Map(),geometries=new Map();
  const mat=c=>{if(!materials.has(c)){const m=new T.MeshStandardMaterial({color:c,roughness:.78,metalness:.05});m.userData.toy=true;materials.set(c,m);}return materials.get(c);};
  const box=(g,c,s,p)=>{const key='b'+s.join(','),geo=geometries.get(key)||new T.BoxGeometry(...s);geometries.set(key,geo);const m=new T.Mesh(geo,mat(c));m.position.set(...p);g.add(m);return m;};
  const ell=(g,c,s,p)=>{let geo=geometries.get('sphere');if(!geo){geo=new T.SphereGeometry(1,16,10);geometries.set('sphere',geo);}const m=new T.Mesh(geo,mat(c));m.scale.set(...s);m.position.set(...p);g.add(m);return m;};
  function merge(g){const groups=new Map();g.updateMatrixWorld(true);for(const m of [...g.children])if(m.isMesh){let b=m.geometry.clone().applyMatrix4(m.matrix);if(b.index){const n=b.toNonIndexed();b.dispose();b=n;}b.deleteAttribute('uv');if(!groups.has(m.material))groups.set(m.material,[]);groups.get(m.material).push(b);g.remove(m);}for(const [material,parts]of groups){const geo=mergeGeometries(parts);parts.forEach(p=>p.dispose());g.add(new T.Mesh(geo,material));}}
  function wing(g,c,points){const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();const material=mat(c);material.side=T.DoubleSide;const m=new T.Mesh(geo,material);g.add(m);return m;}
  function helicopter(){
    if(GLB.heli){prepGlb(T,GLB.heli);const sc=GLB.heli.clone(true),root=new T.Group();root.name='观光直升机';root.userData.noFarCull=root.userData.farSoft=true;sc.position.y=.1;root.add(sc);   // 抬 0.1 米：停机坪圆盘有 0.12 米厚，滑橇别陷进去
      
      const rotor=sc.getObjectByName('rotor'),tailRotor=sc.getObjectByName('tail_rotor'),seatNode=sc.getObjectByName('seat');
      const d1=rotorDisc(T,5.25,true);d1.rotation.x=-Math.PI/2;rotor.add(d1);const d2=rotorDisc(T,.95,false);d2.rotation.y=Math.PI/2;tailRotor.add(d2);
      const blades=o=>o.children.filter(c=>c.name!=='rotor_blur');let last=0,spin=0;
      // 每次渲染量一下主旋翼这一帧转了多少（heli_tour / air_sky 直接改 rotation）：一帧转过 0.25 弧度以上肉眼就看不清桨叶了，换成桨盘
      const body=sc.getObjectByName('body'),probe=(body&&body.getObjectByProperty('isMesh',true))||sc.getObjectByProperty('isMesh',true);if(probe)probe.onBeforeRender=()=>{const w=Math.abs(rotor.rotation.y-last);last=rotor.rotation.y;spin=spin*.7+Math.min(w,1)*.3;const fast=spin>.25;
        if(d1.visible!==fast){d1.visible=d2.visible=fast;for(const b of blades(rotor))b.visible=!fast;for(const b of blades(tailRotor))b.visible=!fast;}};
      root.updateMatrixWorld(true);const seat=seatNode?root.worldToLocal(seatNode.getWorldPosition(new T.Vector3())):new T.Vector3(-.45,2.05,.45);seat.x=-Math.abs(seat.x);   // 乘客坐右前座（-X）：heli_tour 舱内视角往 -X 那侧看，看的是自己这边的大窗
      return {root,rotor,tailRotor,seat};}
    const root=new T.Group();root.name='观光直升机';root.userData.noFarCull=root.userData.farSoft=true;
    ell(root,'#f1eee5',[1.05,.63,.85],[0,1.55,1.15]);ell(root,'#f1eee5',[.95,.65,.65],[0,1.55,-1.55]);ell(root,'#cc672e',[.92,.28,1.2],[0,1.06,.6]);ell(root,'#4c6874',[.86,.52,.7],[0,1.75,1.52]);
    // 开放式观景侧窗：真实留空、柱框和内饰；座位视野不会被不透明假窗盖住。
    box(root,'#f1eee5',[1.95,.15,2.5],[0,2.42,-.12]);box(root,'#f1eee5',[1.9,.12,2.1],[0,.98,-.15]);
    for(const x of [-.95,.95]){box(root,'#f1eee5',[.1,1.3,.1],[x,1.72,-1.1]);box(root,'#f1eee5',[.1,1.25,.1],[x,1.73,.85]);box(root,'#c46d37',[.13,.12,2],[x,1.15,-.12]);}
    // 座椅在后半部，两侧能看海；内舱中央留空。
    for(const x of [-.46,.46]){box(root,'#334b58',[.7,.16,.7],[x,1.22,-.45]);box(root,'#334b58',[.7,.7,.14],[x,1.6,-.82]);box(root,'#263b47',[.4,.25,.16],[x,2,-.82]);}
    box(root,'#2c424c',[1.5,.3,.4],[0,1.65,.75]);for(const x of [-.4,0,.4])ell(root,'#9ebca6',[.1,.1,.025],[x,1.78,.53]);
    const tail=box(root,'#f1eee5',[.25,.35,4.6],[0,1.75,-3.4]);tail.rotation.x=-.08;box(root,'#ce703e',[.15,1.1,.75],[0,2.1,-5.45]);box(root,'#f1eee5',[2.25,.08,.6],[0,1.98,-4.8]);
    for(const x of [-1.15,1.15]){box(root,'#41494c',[.11,.12,3.8],[x,.23,.1]);for(const z of [-.85,.9]){const leg=box(root,'#41494c',[.08,.95,.09],[x*.75,.69,z]);leg.rotation.z=x>0?-.35:.35;}}
    box(root,'#4b5357',[.18,.85,.18],[0,2.75,-.25]);ell(root,'#cc672e',[.65,.32,.9],[0,2.46,-.55]);
    const rotor=new T.Group();rotor.position.set(0,3.16,-.25);root.add(rotor);for(let i=0;i<4;i++){const blade=box(rotor,'#424a4d',[.28,.045,4.4],[0,0,2]);blade.rotation.y=i*Math.PI/2;blade.position.set(Math.sin(i*Math.PI/2)*2,0,Math.cos(i*Math.PI/2)*2);}
    const tailRotor=new T.Group();tailRotor.position.set(.25,2.05,-5.45);root.add(tailRotor);for(let i=0;i<2;i++)box(tailRotor,'#39494f',[.05,.14,1.35],[0,0,0]).rotation.x=i*Math.PI/2;
    ell(root,'#d85143',[.08,.08,.08],[-1.05,1.5,-.2]);ell(root,'#53a38c',[.08,.08,.08],[1.05,1.5,-.2]);
    merge(rotor);merge(tailRotor);merge(root);return {root,rotor,tailRotor,seat:new T.Vector3(-.52,1.96,-.15)};
  }
  function plane(){
    if(GLB.air){prepGlb(T,GLB.air);const root=new T.Group();root.name='高空民航机';root.userData.noFarCull=true;const sc=GLB.air.clone(true);const gear=sc.getObjectByName('gear');if(gear)gear.visible=false;root.add(sc);return root;}
    const root=new T.Group();root.name='高空民航机';root.userData.noFarCull=true;
    ell(root,'#eeeae0',[2,2,17],[0,0,0]);ell(root,'#476474',[1.7,.8,2],[0,.7,14.5]);
    wing(root,'#e4e5de',[[-2,-.25,4],[-20,-.25,-6],[-20,-.25,-9],[-1,-.25,-3]]);wing(root,'#e4e5de',[[2,-.25,4],[20,-.25,-6],[20,-.25,-9],[1,-.25,-3]]);
    wing(root,'#527b92',[[-.12,1,-13],[-.12,7,-15],[-.12,7,-18],[-.12,0,-16]]);box(root,'#e4e5de',[13,.2,3],[0,.5,-13.5]);
    for(const x of [-7,7]){ell(root,'#6c8997',[1.2,1.2,3],[x,-2.1,0]);ell(root,'#263c48',[.9,.9,.1],[x,-2.1,2.65]);}
    merge(root);return root;
  }
  return {helicopter,plane,box,mat,merge};
}
