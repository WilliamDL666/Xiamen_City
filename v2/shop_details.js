// 三家打工店的视觉细节；不注册碰撞、站位、交互或打工事件。?oldshops保留原模型。
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const oldShops = new URLSearchParams(location.search).has('oldshops');
const bevelCosts = new Map();
export function shopBoxGeometry(THREE,w,h,d,kind) {
  const small=Math.min(w,h,d);
  const g = !oldShops&&small>.045&&h<2.2&&Math.max(w,h,d)<3.5 ? new RoundedBoxGeometry(w,h,d,1,Math.min(.035,small*.14)) : new THREE.BoxGeometry(w,h,d);
  if(kind)bevelCosts.set(kind,(bevelCosts.get(kind)||0)+Math.max(0,(g.index?.count||g.attributes.position.count)/3-12));
  return g.index ? g.toNonIndexed() : g;
}
const pictures=new Map();
export function makeShopDetails(ctx,kind,parent,options={}) {
  if(oldShops)return null;
  const {THREE}=ctx,PI=Math.PI,sg=options.sg||1,root=new THREE.Group();root.name='shop_detail_'+kind;root.userData.shopKind=kind;parent.add(root);
  if(options.position)root.position.fromArray(options.position);
  if(options.yaw!=null)root.rotation.y=options.yaw;
  const batches=[[],[]],clocks=[],front=sg===1?PI:0;
  const paint=(g,c,metal=false)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const rgb=new THREE.Color(c),a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=rgb.r;a[i+1]=rgb.g;a[i+2]=rgb.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));batches[+metal].push(g);};
  const box=(x,y,z,w,h,d,c,metal=false)=>{const g=new RoundedBoxGeometry(w,h,d,1,Math.min(.025,Math.min(w,h,d)*.18));g.translate(x,y,sg*z);paint(g,c,metal);};
  const cyl=(x,y,z,r,h,c,rt=r,rot=0,metal=false)=>{const g=new THREE.CylinderGeometry(rt,r,h,12);if(rot)g.rotateZ(rot);g.translate(x,y,sg*z);paint(g,c,metal);};
  const ball=(x,y,z,r,c,s=[1,1,1])=>{const g=new THREE.SphereGeometry(r,10,6);g.scale(...s);g.translate(x,y,sg*z);paint(g,c);};
  const line=(pts,r=.009,c='#555953',metal=false)=>{const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],p[1],p[2]*sg)));paint(new THREE.TubeGeometry(path,12,r,6,false),c,metal);};
  const material=t=>{const m=new THREE.MeshStandardMaterial({map:t,roughness:.74,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.12});m.userData.noToy=true;return m;};
  function picture(file,x,y,z,w,h,ry=front,{repeat=false,frame=true,legacy=[],glow=.12}={}) {
    const panel=new THREE.Group();panel.position.set(x,y,sg*z);panel.rotation.y=ry;root.add(panel);
    if(frame){const f=new THREE.Mesh(new RoundedBoxGeometry(w+.065,h+.065,.045,1,.012),new THREE.MeshStandardMaterial({color:kind==='milktea'?'#c8ad82':'#675747',roughness:.65}));f.material.userData.noToy=true;panel.add(f);}
    let rec=pictures.get(file);
    const hideLegacy=()=>legacy.forEach(n=>parent.getObjectByName(n)&&(parent.getObjectByName(n).visible=false));
    if(!rec){rec={listeners:[],ok:false,failed:false};pictures.set(file,rec);rec.texture=new THREE.TextureLoader().load(new URL('../assets/shops/'+file+'.jpg',import.meta.url).href,t=>{rec.ok=true;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;rec.listeners.forEach(f=>f(true));},undefined,e=>{rec.failed=true;rec.listeners.forEach(f=>f(false));console.warn('店铺图片未加载，保留原菜单',file,e);});rec.texture.colorSpace=THREE.SRGBColorSpace;rec.texture.anisotropy=8;}
    const t=rec.texture;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;}
    const g=new THREE.PlaneGeometry(w,h);if(repeat){const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/1.1,uv.getY(i)*h/1.1);}
    const m=material(t);m.emissiveIntensity=glow;const mesh=new THREE.Mesh(g,m);mesh.position.z=.026;panel.add(mesh);
    const loaded=ok=>{if(ok)hideLegacy();else panel.visible=false;};rec.listeners.push(loaded);if(rec.ok)loaded(true);if(rec.failed)loaded(false);
    return panel;
  }
  function label(text,x,y,z,w,h,ry=front) {
    const cv=document.createElement('canvas');cv.width=512;cv.height=256;const q=cv.getContext('2d');q.fillStyle='#f7f0dc';q.fillRect(0,0,512,256);q.strokeStyle='#aa906d';q.lineWidth=8;q.strokeRect(12,12,488,232);q.fillStyle='#514f3a';q.textAlign='center';text.split('|').forEach((s,i)=>{q.font=`${i?28:38}px Microsoft YaHei`;q.fillText(s,256,65+i*60);});const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material(t));mesh.position.set(x,y,sg*z);mesh.rotation.y=ry;root.add(mesh);
  }
  function bottle(x,y,z,c,labelColor='#f4e7c9') {
    cyl(x,y+.09,z,.035,.18,c);cyl(x,y+.09,z,.036,.07,labelColor);cyl(x,y+.205,z,.022,.05,c);cyl(x,y+.238,z,.025,.02,'#313b35');
  }
  function clock(x,y,z,ry=front) {
    const cg=new THREE.Group();cg.position.set(x,y,sg*z);cg.rotation.y=ry;root.add(cg);
    const cv=document.createElement('canvas');cv.width=cv.height=256;const q=cv.getContext('2d');q.fillStyle='#fff8e5';q.fillRect(0,0,256,256);q.strokeStyle='#705c46';q.lineWidth=14;q.beginPath();q.arc(128,128,116,0,PI*2);q.stroke();q.fillStyle='#564733';q.font='24px Microsoft YaHei';q.textAlign='center';q.textBaseline='middle';for(let i=1;i<=12;i++)q.fillText(String(i),128+Math.sin(i*PI/6)*91,128-Math.cos(i*PI/6)*91);
    const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;const face=new THREE.Mesh(new THREE.CircleGeometry(.18,32),material(tex));cg.add(face);
    const hand=(l,w)=>{const pivot=new THREE.Group(),m=new THREE.Mesh(new THREE.BoxGeometry(w,l,.008),new THREE.MeshBasicMaterial({color:'#524738'}));m.position.set(0,l/2,.012);pivot.add(m);cg.add(pivot);return pivot;};clocks.push([hand(.085,.012),hand(.125,.008)]);
  }
  // 可平铺的细木纹，直接画在既有台面和桌面上；不增加实体厚度或碰撞。
  const woodCanvas=document.createElement('canvas');woodCanvas.width=512;woodCanvas.height=256;const wq=woodCanvas.getContext('2d');wq.fillStyle='#b98c5f';wq.fillRect(0,0,512,256);for(let j=0;j<52;j++){wq.strokeStyle=j%3?'rgba(75,49,24,.13)':'rgba(255,229,177,.28)';wq.lineWidth=j%3?1:2;wq.beginPath();for(let x=0;x<=512;x+=8){const y=j*5+2*Math.sin(x*Math.PI/128+j*.5)+Math.sin(x*Math.PI/64+j);if(x===0)wq.moveTo(x,y);else wq.lineTo(x,y);}wq.stroke();}const woodTexture=new THREE.CanvasTexture(woodCanvas);woodTexture.colorSpace=THREE.SRGBColorSpace;woodTexture.wrapS=woodTexture.wrapT=THREE.RepeatWrapping;woodTexture.anisotropy=8;const woodPlanes=[];
  function woodTop(x,y,z,w,d){const g=new THREE.PlaneGeometry(w,d);g.rotateX(-PI/2);g.translate(x,y,sg*z);woodPlanes.push(g);}
  const handle=(x,y,z,w=.18)=>{line([[x-w/2,y-.025,z],[x-w/2,y,z-.035],[x+w/2,y,z-.035],[x+w/2,y-.025,z]],.011,'#b8bec0',true);};
  if(kind==='milktea') {
    picture('menu_milktea',-1.25,2.48,15.85,2.62,2.62*2/3,PI,{legacy:['milk_menu_legacy']});
    picture('menu_milktea',-1.64,.51,12.192,1.35,.9,PI,{legacy:['milk_front_menu_legacy']});
    picture('poster_milktea_1',-2.725,2.23,13.45,.8,1.2,PI/2);
    picture('poster_milktea_2',.225,2.62,14.45,.8,1.2,-PI/2);
    picture('wall_milktea',-2.723,2.37,14.95,1.0,2/3,PI/2);
    picture('board_milktea',-.78,1.34,12.28,.35,.2625,PI);box(-.78,1.13,12.34,.25,.045,.16,'#577d5c');
    woodTop(-1.625,1.103,12.50,2.29,.68);
    // 封口机：卷膜、出杯托、观察口、按键、侧面电线。
    cyl(-.95,1.49,15.57,.085,.28,'#efe9d9',.085,PI/2);cyl(-.95,1.49,15.57,.026,.30,'#777f83',.026,PI/2,true);
    box(-.95,1.20,15.337,.25,.055,.015,'#242d2a');box(-.95,1.035,15.25,.29,.035,.24,'#9ba3a2',true);cyl(-.95,1.095,15.20,.044,.13,'#f3e8d7',.049);
    for(let i=0;i<3;i++)ball(-1.035+i*.08,1.35,15.333,.017,['#557d60','#cf9348','#ae5747'][i],[1,1,.4]);
    line([[-.77,1.02,15.65],[-.65,.96,15.8],[-.69,.78,15.8],[-.62,.5,15.82]],.009);
    // 茶桶龙头和接水盘；保留旧桶的形体和操作台轮廓。
    for(let i=0;i<3;i++){const x=-2.4+i*.42;line([[x,1.14,15.55],[x,1.11,15.28],[x,1.05,15.25]],.013,'#c3cac5',true);box(x,1.16,15.35,.11,.025,.025,'#454c42');box(x,.95,15.22,.28,.025,.22,'#919b96',true);for(let j=0;j<5;j++)box(x-.1+j*.05,.965,15.22,.013,.005,.17,'#343c38');}
    // 侧杯架、吸管筒和抽屉把手，全部留在既有柜体投影里。
    for(let i=0;i<3;i++){const x=-2.55+i*.15;for(let j=0;j<6;j++)cyl(x,1.0+j*.035,15.82,.051,.07,'#eee8d8',.057);}
    for(let i=0;i<4;i++){box(-1.1+i*.25,1.57,15.75,.22,.035,.22,'#b4bcb4',true);handle(-1.1+i*.25,.57,15.21);}
    handle(.02,1.02,13.392,.025);line([[.02,.48,13.39],[.02,1.4,13.39]],.015,'#c4cdc6',true);
    box(-.35,1.03,15.60,.15,.18,.15,'#c2b39a');for(let i=0;i<8;i++)cyl(-.4+(i%3)*.04,1.21+(i%2)*.02,15.56+Math.floor(i/3)*.035,.004,.22,'#b48c55');
    clock(.224,2.7,13.04,-PI/2);label('营业信息|鲜茶现制 · 净手操作|证照店内公示',-2.722,1.86,12.75,.42,.30,PI/2);
    for(let i=0;i<5;i++)box(-1.65,.25+i*.08,12.198,2.0,.012,.005,'#d8d0bd');
  } else if(kind==='noodle') {
    picture('wall_noodle_tile',2.588,1.11,12.965,9.43,2.18,PI/2,{repeat:true,frame:false,glow:0});
    picture('wall_noodle_tile',6.112,1.11,12.965,9.43,2.18,-PI/2,{repeat:true,frame:false,glow:0});
    picture('wall_noodle_tile',4.35,1.11,17.612,3.56,2.18,PI,{repeat:true,frame:false,glow:0});
    picture('menu_noodle',4.35,2.43,17.565,2.55,1.70,PI);
    picture('poster_noodle_1',2.61,2.45,11.65,.75,1.125,PI/2);
    picture('wall_noodle_photo',2.614,2.53,14.3,1.05,.7875,PI/2);
    picture('board_noodle_tags',3.80,.58,8.11,2.10,.70,PI);
    // 价签贴在柜面下部，厨师视角看客人时不再有高支架遮挡。
    for(const v of [10.3,14.1])for(const u of [-6.2,-3.3,-.4])woodTop(u,.622,v,1.4,.72);for(const v of [12.6,15.2])woodTop(3.1,.622,v,.6,.9);
    // 出菜口、锅沿、灶台旋钮、抽屉与排水管。
    box(3.85,.84,9.57,2.08,.045,1.24,'#b7bcb8',true);for(const x of [3.1,3.65,4.2,4.75]){cyl(x,.58,8.968,.027,.02,'#202a29',.027,PI/2);handle(x,.36,8.97,.2);}
    for(let i=0;i<6;i++)box(2.92+i*.25,.875,9.12,.015,.01,.18,'#505a57');
    line([[4.67,.86,10.05],[4.67,1.12,10.05],[4.47,1.17,10.05],[4.40,1.08,10.05]],.014,'#bfc6c1',true);
    line([[4.8,.7,10],[4.8,.4,10.2],[4.8,.1,10.32]],.019,'#8b9691',true);
    box(5.7,.48,13.36,.04,.55,.025,'#a6b6b2',true);handle(5.65,.84,14.15,.34);
    for(let i=0;i<8;i++)bottle(2.82+i*.4,1.34,17.48,['#a25d3f','#6c7a42','#c29a4d'][i%3]);
    box(6.02,2.22,12.8,.24,.035,1.1,'#8e7757');for(let i=0;i<4;i++)bottle(5.99,2.24,12.40+i*.25,['#91522d','#c49a48','#606d43','#a96147'][i]);
    for(let i=0;i<4;i++){cyl(4.75,1.13+i*.028,8.48,.10,.025,'#f3eee1',.105);}
    box(4.75,1.08,8.5,.29,.035,.28,'#b9b7a4');
    clock(6.105,2.70,10.45,-PI/2);label('营业公示|用餐区保持整洁|证照店内公示',6.105,2.35,12.0,.50,.36,-PI/2);
    line([[6.08,2.95,10.5],[6.08,3.12,10.5],[6.08,3.12,12.8]],.008,'#847f70');
  } else if(kind==='bbq') {
    picture('wall_bbq_brick',-2.988,1.55,6.3,7.0,2.8,PI/2,{repeat:true,frame:false,glow:0});
    picture('wall_bbq_brick',2.988,1.55,6.3,7.0,2.8,-PI/2,{repeat:true,frame:false,glow:0});
    picture('wall_bbq_brick',0,1.55,9.772,5.96,2.8,front,{repeat:true,frame:false,glow:0});
    picture('menu_bbq',0,2.30,9.725,3.2,3.2*2/3,front,{legacy:['bbq_menu_legacy'],glow:.25});
    picture('board_bbq_light',0,3.15,2.375,3,1,front,{legacy:['bbq_sign_legacy'],glow:.32});
    picture('poster_bbq_1',-2.976,2.05,5.20,.85,1.275,PI/2,{glow:.12});
    picture('prop_bbq_sign',1.42,.58,2.66,.53,.7067,front,{glow:.08});
    for(const[x,z]of[[-1.9,6.4],[1.2,6.4],[-.4,8.6]])woodTop(x,.602,z,.9,.7);
    // 炭炉的压边、通风孔、操作把手和可辨认的炭块。
    for(const z of [2.68,3.32])box(-1.3,1.015,z,3.12,.04,.03,'#a7aca8',true);
    for(let i=0;i<14;i++)box(-2.72+i*.21,.5,2.697,.11,.035,.012,'#161c1d');for(const x of [-2.6,-1.65,-.7])handle(x,.72,2.69,.32);
    for(let i=0;i<10;i++)for(let j=0;j<3;j++){const g=new THREE.IcosahedronGeometry(.047,0);g.scale(1.1,.65,1.0);g.translate(-2.7+i*.29,.98,sg*(2.82+j*.17));paint(g,(i+j)%4?'#35342e':'#8d422c');}
    for(let i=0;i<9;i++){const x=-2.65+i*.31;line([[x,1.07,2.64],[x,1.07,3.38]],.006,'#b79864');for(let j=0;j<3;j++)box(x,1.08,2.86+j*.15,.11,.09,.12,['#965331','#b8743f','#995b34'][(i+j)%3]);}
    box(-1.3,2.57,3.17,3.15,.25,.62,'#969d94',true);for(let i=0;i<12;i++)box(-2.66+i*.25,2.46,2.91,.12,.012,.012,'#4a524a');
    box(-2.6,3.02,3.40,.28,.66,.25,'#b1b6ae',true);line([[.13,1.07,3.15],[.35,1.16,3.45],[.55,1.14,3.5]],.009,'#b8c0b7',true);
    for(let i=0;i<5;i++)bottle(.25+i*.20,1.17,3.39,['#8c4b2d','#b08340','#94503b','#9b9453','#5f7049'][i]);
    box(1.44,1.175,3.0,1.2,.025,.43,'#a5afa5',true);for(let i=0;i<6;i++){const x=.99+(i%3)*.44,z=2.9+Math.floor(i/3)*.21;ball(x,1.20,z,.08,'#9a9a81',[1.35,.3,.8]);ball(x,1.217,z,.057,'#f1dba3',[1.45,.35,.8]);for(let j=0;j<3;j++)ball(x-.035+j*.03,1.238,z,.01,j===1?'#a65738':'#e2cc86');}
    box(-2.85,2.12,7.15,.22,.035,1.0,'#8e7352');for(let i=0;i<4;i++)bottle(-2.85,2.14,6.8+i*.24,['#815033','#b59a64','#9a6043','#6c734e'][i]);
    clock(2.975,2.8,7.35,-PI/2);label('营业公示|炭火烤制 · 现点现烤|证照店内公示',2.975,2.35,8.25,.62,.42,-PI/2);
    line([[-2.6,3.38,3.4],[-2.6,3.47,5],[-2.6,3.47,8]],.01,'#594e3b');
    label('沙茶炭烤|现烤现吃',-2.3,3.15,2.37,1.15,.45,front);label('宵夜小聚|慢慢吃',2.3,3.15,2.37,1.15,.45,front);
  }
  if(woodPlanes.length){const m=new THREE.MeshStandardMaterial({map:woodTexture,roughness:.73});m.userData.noToy=true;root.add(new THREE.Mesh(mergeGeometries(woodPlanes),m));woodPlanes.forEach(g=>g.dispose());}
  for(let i=0;i<batches.length;i++)if(batches[i].length){const g=mergeGeometries(batches[i]);g.computeVertexNormals();const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:i?.40:.64,metalness:i?.45:0});m.userData.noToy=true;const mesh=new THREE.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);batches[i].forEach(g=>g.dispose());}
  const state=ctx.shopDetails||(ctx.shopDetails={groups:[],stats(){return this.groups.map(g=>{let triangles=0,draws=0;g.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;draws++;}});return {name:g.name,triangles,addedTriangles:triangles+(bevelCosts.get(g.userData.shopKind)||0),draws};});}});state.groups.push(root);
  let time=0;(ctx.onFrame=ctx.onFrame||[]).push(dt=>{time-=dt||0;if(time>0)return;time=1;const now=ctx.game?.clock?.()||0;for(const[h,m]of clocks){h.rotation.z=-(now/60%12)*PI/6;m.rotation.z=-(now%60)*PI/30;}const p=root.getWorldPosition(new THREE.Vector3());root.visible=ctx.camera.position.distanceTo(p)<100;});
  return root;
}
