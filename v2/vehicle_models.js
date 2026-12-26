import {splitDoorTriangle, polygonTriangles, clipDoorPolygon} from './door_geometry.js?v=1012';
import {doorMesh, thickenDoor, doorFrame} from './vehicle_doors.js?v=1012';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// 生图建模 12-11：照真车重做的 Blender 车模（tools/v2/bld/cars/c2_<车>.py + doors.py 拆门）。有 GLB 就用它，没有（或网址带 ?oldmodels）退回下面的程序车
// 节点：body、wheel-front-left 等四个轮子（原点 = 轮心）、door_fl / door_fr（原点 = 铰链）、interior、steer、eye / cam_driver
// 剪刀门（lambo / wedge）：门绕本地 X 轴往上翻（garage.js 用 openAxis、openSign 开门）；普通门照 garage.js 的算法算往哪边甩
const NATIVE = {}, NATIVE_V = 3;   // 改了 GLB 就加一（浏览器缓存）
if (!/[?&]oldmodels/.test(location.search)) {const GL = new GLTFLoader(); await Promise.all(['car_lambo', 'car_wedge', 'car_evsuv', 'car_evmini'].map(k => GL.loadAsync(`../assets/cars/${k}.glb?v=${NATIVE_V}`).then(g => {NATIVE[k] = g.scene;}).catch(e => console.warn('车模没加载上，用程序车', k, e))));}
const SCISSOR = {lambo: 1, wedge: 1};
const PAINT = {car_lambo: .55, car_wedge: .55, car_evsuv: .35, car_evmini: .06};   // 车漆金属感：超跑金属漆、SUV 珠光白、小方盒马卡龙素色漆
function prepNative(T, sc, metal = .55) {const paint = new Map();
  sc.traverse(o => {if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (!m || m.userData._prep) return;
    if (m.name === 'c_body' || m.name === 'c_roof') {   // 金属漆：金属感 + 清漆层
      let p = paint.get(m.name); if (!p) {p = new T.MeshPhysicalMaterial({color: m.color, metalness: metal, roughness: metal > .3 ? .3 : .42, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.1}); p.name = m.name; p.userData = {...m.userData, toy: true, _prep: true}; paint.set(m.name, p);} o.material = p; return;}
    m.userData._prep = true; m.userData.toy = true;
    if (m.userData.glass) {o.renderOrder = 2; m.transparent = true; m.opacity = .42; m.depthWrite = false; m.side = T.DoubleSide; m.roughness = .06; m.metalness = .2;}
    else if (m.userData.lit) {m.emissive = m.color.clone(); m.emissiveIntensity = /taillight/.test(m.name) ? .35 : .5;}
    else if (/c_rim|c_trim/.test(m.name)) {m.metalness = Math.max(m.metalness, .6); m.roughness = Math.min(m.roughness, .35);}});
  sc.userData.prepped = true;}
function fromNative(T, c, src, low) {
  if (!src.userData.prepped) prepNative(T, src, PAINT[c.glb] ?? .55);
  const sc = src.clone(true), root = new T.Group(); root.add(sc); root.userData.carId = c.glb;
  const doors = {}, glass = [], wheels = []; let interior = null, steer = null, eye = null, cam = null;
  sc.traverse(o => {if (o.name === 'interior') interior = o; else if (o.name === 'steer') steer = o; else if (o.name === 'eye') eye = o; else if (o.name === 'cam_driver') cam = o;
    else if (/^door_(fl|fr|rl|rr)$/.test(o.name)) doors[o.name.slice(5)] = o;
    else if (/^wheel-(front|back)/.test(o.name) && !wheels.some(w => w === o.parent)) wheels.push(o);
    if (o.isMesh && o.material && o.material.userData.glass && !glass.includes(o.material)) glass.push(o.material);});
  root.updateMatrixWorld(true); const v = new T.Vector3();
  for (const w of wheels) {w.getWorldPosition(v); w.userData.front = v.z > 0;}
  for (const k in doors) {const d = doors[k]; d.userData.q0 = d.quaternion.clone();
    if (SCISSOR[c.body]) {d.userData.openAxis = new T.Vector3(1, 0, 0); d.userData.openSign = 1;}   // 门尾在铰链后面（-Z），绕 +X 转正角就往上翻
    else {const bb = new T.Box3().setFromObject(d), cen = bb.getCenter(new T.Vector3()), hinge = d.getWorldPosition(new T.Vector3()); d.userData.openSign = (Math.sign(hinge.x) || (k[1] === 'l' ? 1 : -1)) * Math.sign((cen.z - hinge.z) || -1);}}
  if (low && interior) interior.parent.remove(interior);
  if (c.energy === 'electric') addElectricBadge(T, root, c.len, 1.9);
  return {group: root, wheels, doors, glass, interior: low ? null : interior, steer: low ? null : steer, eye: cam || eye, camDriver: cam || eye, src: 'cars:' + c.glb};
}
// 程序车模：车头+Z、底面Y=0，轮子/车门/内饰/改装材质命名与原车库一致。
export function addElectricBadge(T, root, len, width = 1.7) {
  if (root.userData.electricBadge) return; root.userData.electricBadge = true;
  const white = new T.MeshStandardMaterial({color: '#f5f5e9', roughness: .7}); white.name = 'c_ev_badge'; white.userData.toy = true;
  const box = (x, y, z, w, h, d, m) => {const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); root.add(o); return o;};
  // 电动二字用细条几何画，街车合批后仍保留，不依赖文字贴图。
  const z = -len / 2 - .036, x0 = -width * .27, y0 = .73, u = .035;
  const line = (x, y, w, h) => box(x0 + x * u, y0 + y * u, z, w * u, h * u, .012, white);
  for (const y of [0, 2, 4]) line(0, y, 4, .35); for (const x of [-2, 0, 2]) line(x, 2, .35, 4); line(0, -1, .35, 2); line(1.3, -2, 2.6, .35);
  for (const y of [0, 2]) line(6, y, 3, .35); line(5, -1.6, .35, 3); line(6, -3, 3, .35); line(7, -2, .35, 2); line(9.5, .3, .35, 6); line(9, 2, 3, .35); line(10.5, -1, .35, 6);
  // 玩家近看时使用清楚的中文尾标；街车保留几何标识，烘焙时跳过这张透明字牌。
  const cv=document.createElement('canvas');cv.width=256;cv.height=96;const q=cv.getContext('2d');q.clearRect(0,0,256,96);q.fillStyle='#f7fff7';q.textAlign='center';q.textBaseline='middle';q.font='bold 76px "Microsoft YaHei"';q.fillText('电动',128,49);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;const badge=new T.Mesh(new T.PlaneGeometry(.38,.143),new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.2,side:T.DoubleSide,roughness:.8}));badge.rotation.y=Math.PI;badge.position.set(width*.27,.79,z-.015);badge.userData.playerOnlyBadge=true;root.add(badge);
}
export function makeNewCar(T, c, low = false) {
  if (NATIVE[c.glb]) return fromNative(T, c, NATIVE[c.glb], low);
  const root=new T.Group();root.userData.carId=c.glb;const wheels=[],doors={},glass=[],lambo=c.body==='lambo',wedge=c.body==='wedge'||lambo,mini=c.body==='evmini',four=c.body==='evsuv';
  const L=c.len,W=mini?1.5:lambo?2.02:wedge?1.92:1.9,H=lambo?1.10:wedge?1.12:mini?1.56:1.67,R=mini?.27:.34;
  const mat=(name,color,extra={})=>{const m=new T.MeshStandardMaterial({color,roughness:.7,...extra});m.name=name;m.userData.toy=true;return m;};
  const paint=mat('c_body',c.color,{side:T.DoubleSide}),dark=mat('c_trim','#252d34'),pane=mat('c_glass','#7597a2',{transparent:!low,opacity:low?1:.48,depthWrite:low,side:T.DoubleSide}),rim=mat('c_rim','#c3c9cb',{metalness:.5,roughness:.35}),tire=mat('c_tire','#1c2326'),seat=mat('i_seat','#bda58b'),lining=mat('i_door','#4b5054');pane.userData.glass=true;glass.push(pane);
  const box=(parent,m,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;};
  const cz=-.07,cl=L*(wedge?.43:.58),cb=cz-cl/2,cf=cz+cl/2,belt=wedge?.72:.81,wm=W*.8,roofBack=cz-cl*.34,roofFront=cz+cl*.22;
  const profile=wedge?[[-L/2,.82,W*.43],[-L*.28,.89,W/2],[L*.12,.65,W/2],[L/2,.34,W*.44]]:[[-L/2,.66,W*.43],[-L*.35,.78,W/2],[L*.31,.72,W/2],[L/2,.6,W*.43]];
  const at=z=>{let a=profile[0],b=profile.at(-1);for(let i=1;i<profile.length;i++)if(z<=profile[i][0]){a=profile[i-1];b=profile[i];break;}const t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));return {y:z>=cb&&z<=cf?belt:a[1]+(b[1]-a[1])*t,w:a[2]+(b[2]-a[2])*t};};
  const bays=four?[{tag:'f',back:cz+.018,front:cf-.018,bottom:.34},{tag:'r',back:cb+.018,front:cz-.018,bottom:.34}]:[{tag:'f',back:cb+.018,front:cf-.018,bottom:.34}];
  const zs=[...new Set([...profile.map(p=>p[0]),cb,cf,cz,...bays.flatMap(b=>[b.back,b.front])])].sort((a,b)=>a-b),fixed=[];
  for(const side of [-1,1]){
    const panels=bays.map(b=>{const d=new T.Group();d.name='door_'+b.tag+(side>0?'l':'r');d.position.set(side*at(b.front).w,belt-.03,b.front);d.userData.openSign=wedge?1:-side;if(wedge)d.userData.openAxis=new T.Vector3(1,0,0);d.userData.q0=d.quaternion.clone();root.add(d);doors[b.tag+(side>0?'l':'r')]=d;return {...b,door:d,tri:[]};});
    const take=t=>{let rest=[t];for(const b of panels){const next=[];for(const p of rest){const q=splitDoorTriangle(p,b);b.tri.push(...polygonTriangles(q.inside));for(const f of q.outside)next.push(...polygonTriangles(f));}rest=next;}fixed.push(...rest);};
    for(let k=1;k<zs.length;k++){const za=zs[k-1],zb=zs[k],A=at(za),B=at(zb),levels=[0,.3,.75,1],width=[.93,.99,1,.96];
      for(let j=1;j<levels.length;j++){const point=(z,p,n)=>[side*p.w*width[n],.26+(p.y-.26)*levels[n],z],a=point(za,A,j-1),b=point(zb,B,j-1),d=point(za,A,j),e=point(zb,B,j);for(const t of [[a,d,e],[a,e,b]])take(side>0?t:[...t].reverse());}}
    let window=[[side*wm/2,belt,cf],[side*wm/2,belt,cb],[side*wm*.435,H,roofBack],[side*wm*.435,H,roofFront]];if(side<0)window=window.reverse();
    for(const b of panels){const toLocal=p=>p.map((v,i)=>v-b.door.position.getComponent(i)),lower=b.tri.map(t=>t.map(toLocal));thickenDoor(T,lower,paint,lining,b.door,side);
      let win=clipDoorPolygon(window,2,b.back,true);win=clipDoorPolygon(win,2,b.front,false);const local=win.map(toLocal);doorMesh(T,polygonTriangles(local),pane,b.door,'door_window');doorFrame(T,local.map((p,i)=>[p,local[(i+1)%local.length]]),dark,b.door,low?.014:.019);
      // 车身腰部到窗沿的折边跟门走，门洞内不留一层固定外壳。
      const ledge=[[side*at(b.back).w*.96,belt,b.back],[side*at(b.front).w*.96,belt,b.front],[side*wm/2,belt,b.front],[side*wm/2,belt,b.back]].map(toLocal);doorMesh(T,polygonTriangles(side>0?[...ledge].reverse():ledge),paint,b.door,'door_shoulder');
    }
    if(four)box(root,dark,side*wm*.47,(belt+H)/2,cz,.045,H-belt,.035);
    for(const f of [-1,1]){const w=new T.Group();w.name='wheel-'+(f>0?'front':'back')+'-'+(side>0?'left':'right');w.position.set(side*(W/2-.045),R,f*L*.31);w.userData.front=f>0;root.add(w);wheels.push(w);const g=new T.CylinderGeometry(R,R,.2,low?8:16);g.rotateZ(Math.PI/2);w.add(new T.Mesh(g,tire));const rg=new T.CylinderGeometry(R*.65,R*.65,.214,low?6:10);rg.rotateZ(Math.PI/2);w.add(new T.Mesh(rg,rim));}
  }
  doorMesh(T,fixed,paint,root,'body_curved_sides');
  for(let k=1;k<zs.length;k++){const za=zs[k-1],zb=zs[k];if((za+zb)/2>cb&&(za+zb)/2<cf)continue;const a=at(za),b=at(zb);doorMesh(T,polygonTriangles([[-a.w,a.y,za],[-b.w,b.y,zb],[b.w,b.y,zb],[a.w,a.y,za]]),paint,root,'body_deck');}
  for(const p of [profile[0],profile.at(-1)]){let poly=[[-p[2],.26,p[0]],[p[2],.26,p[0]],[p[2],p[1],p[0]],[-p[2],p[1],p[0]]];if(p[0]<0)poly.reverse();doorMesh(T,polygonTriangles(poly),paint,root,'body_end');}
  for(const [z,rz]of[[cf,roofFront],[cb,roofBack]]){let poly=[[-wm/2,belt,z],[wm/2,belt,z],[wm*.435,H,rz],[-wm*.435,H,rz]];if(z<cz)poly.reverse();doorMesh(T,polygonTriangles(poly),pane,root,'windscreen');}
  box(root,dark,0,.25,0,W*.93,.1,L*.94);box(root,paint,0,H+.015,(roofBack+roofFront)/2,wm*.89,.06,roofFront-roofBack);
  const head=mat('c_headlight','#fff0c7',{emissive:'#fff0c7',emissiveIntensity:.4}),tail=mat('c_taillight','#d62c32',{emissive:'#d62c32',emissiveIntensity:.3});head.userData.lit=tail.userData.lit=true;
  for(const side of [-1,1]){box(root,head,side*W*.32,lambo?.31:wedge?.43:.62,L/2+.005,W*.23,.07,.025);box(root,tail,side*W*.31,.64,-L/2-.005,W*.23,.07,.025);if(wedge){box(root,dark,side*.58,1.03,-L*.39,.07,.28,.09);box(root,dark,side*(W/2+.005),.69,-L*.24,.025,.22,.48);}}
  if(wedge)box(root,paint,0,lambo?1.12:1.2,-L*.39,W,.075,.26);
  if(lambo){
    // 六片后机盖散热格、双侧进气口与几何盾牌标；不使用官方标图。
    for(let i=0;i<6;i++){const z=-L*.30-i*.075;box(root,dark,0,at(z).y+.015,z,W*.63,.025,.035);}
    for(const side of [-1,1]){box(root,dark,side*.50,.33,-L/2-.025,.23,.11,.035);box(root,head,side*W*.32,.30,L/2+.022,.025,.11,.015);box(root,dark,side*(W/2+.012),.57,-L*.26,.018,.16,.38);}
    const z=L*.35,y=at(z).y+.012,shield=[[-.055,y,z-.04],[.055,y,z-.04],[.045,y,z+.025],[0,y,z+.075],[-.045,y,z+.025]],emblem=mat('c_emblem','#20242a',{side:T.DoubleSide});doorMesh(T,polygonTriangles([...shield].reverse()),emblem,root,'geometric_shield');box(root,rim,0,y+.006,z,.012,.006,.045);
  }
  const interior=new T.Group();interior.name='interior';root.add(interior);for(const side of [-1,1]){box(interior,seat,side*W*.23,.55,-.12,.42,.15,.48);box(interior,seat,side*W*.23,.79,-.38,.42,.48,.13);}if(four){box(interior,seat,0,.55,cb+.48,W*.77,.16,.50);box(interior,seat,0,.81,cb+.25,W*.77,.5,.13);}box(interior,dark,0,.78,.48,W*.78,.16,.24);box(interior,lining,0,H-.035,(roofBack+roofFront)/2,wm*.86,.02,roofFront-roofBack);interior.visible=false;
  const eye=new T.Object3D();eye.name='cam_driver';eye.position.set(W*.23,H-.18,.08);root.add(eye);if(c.energy==='electric')addElectricBadge(T,root,L,W);
  return {group:root,wheels,doors,glass,interior,eye,camDriver:eye,src:'cars:'+c.glb};
}
