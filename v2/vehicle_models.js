// 程序车模：车头+Z、底面Y=0，轮子/车门/内饰/改装材质命名与原车库一致。
export function addElectricBadge(T, root, len, width = 1.7) {
  if (root.userData.electricBadge) return; root.userData.electricBadge = true;
  const green = new T.MeshStandardMaterial({color: '#35b866', roughness: .65}), white = new T.MeshStandardMaterial({color: '#f5f5e9', roughness: .7}); green.name = 'c_plate_green'; white.name = 'c_ev_badge'; green.userData.toy = white.userData.toy = true;
  const box = (x, y, z, w, h, d, m) => {const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); root.add(o); return o;};
  for (const sg of [-1, 1]) box(0, .43, sg * (len / 2 + .018), .43, .14, .025, green);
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
  const root = new T.Group(); root.userData.carId = c.glb; const wheels = [], doors = {}, glass = [];
  const wedge = c.body === 'wedge', mini = c.body === 'evmini', L = c.len, W = mini ? 1.5 : wedge ? 1.92 : 1.9, H = wedge ? 1.12 : mini ? 1.56 : 1.67, R = mini ? .27 : .34;
  const mat = (name, color, extra = {}) => {const m = new T.MeshStandardMaterial({color, roughness: .6, ...extra}); m.name = name; m.userData.toy = true; return m;};
  const paint = mat('c_body', c.color), dark = mat('c_trim', '#252d34'), pane = mat('c_glass', '#29434c', {transparent: !low, opacity: low ? 1 : .65, depthWrite: low}), rim = mat('c_rim', '#c3c9cb', {metalness: .5, roughness: .35}), tire = mat('c_tire', '#1c2326'), seat = mat('i_seat', '#bda58b'); pane.userData.glass = true; glass.push(pane);
  const box = (parent, m, x, y, z, w, h, d) => {const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); o.castShadow = true; return o;};
  // 沿长度截面拼车壳：低车头、宽肩，超跑不拿轿车方盒冒充。
  const sections = wedge ? [[-L/2,.82,W*.43],[-L*.28,.89,W/2],[L*.12,.65,W/2],[L/2,.34,W*.44]] : [[-L/2,.66,W*.43],[-L*.35,.78,W/2],[L*.31,.72,W/2],[L/2,.6,W*.43]];
  const pos = [], tri = (a,b,c) => pos.push(...a,...b,...c);
  for (let i=0;i<sections.length-1;i++) {const [za,ya,wa]=sections[i],[zb,yb,wb]=sections[i+1]; for(const sg of [-1,1]) {const a=[sg*wa,.26,za],b=[sg*wb,.26,zb],d=[sg*wa,ya,za],e=[sg*wb,yb,zb];if(sg>0){tri(a,d,e);tri(a,e,b);}else{tri(a,e,d);tri(a,b,e);}}
    const a=[-wa,ya,za],b=[wa,ya,za],d=[-wb,yb,zb],e=[wb,yb,zb];tri(a,b,e);tri(a,e,d);}
  for(const [z,y,w]of[sections[0],sections.at(-1)]) {tri([-w,.26,z],[w,.26,z],[w,y,z]);tri([-w,.26,z],[w,y,z],[-w,y,z]);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();const shell=new T.Mesh(geo,paint);shell.material.side=T.DoubleSide;root.add(shell);
  box(root,dark,0,.25,0,W*.93,.1,L*.94);
  const cabinZ = wedge ? -.08 : -.07, cabinL = wedge ? L*.43 : L*.58, cabinW=W*.8, cabinBottom=wedge?.68:.73;
  const bottom=[[-cabinW/2,cabinBottom,cabinZ-cabinL/2],[cabinW/2,cabinBottom,cabinZ-cabinL/2],[cabinW/2,cabinBottom,cabinZ+cabinL/2],[-cabinW/2,cabinBottom,cabinZ+cabinL/2]],top=bottom.map(([x,y,z],i)=>[x*.87,H,cabinZ+(i<2?-cabinL*.34:cabinL*.22)]),gp=[];
  for(let i=0;i<4;i++){const j=(i+1)%4;gp.push(...bottom[i],...top[i],...top[j],...bottom[i],...top[j],...bottom[j]);}const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(gp,3));cg.computeVertexNormals();const canopy=new T.Mesh(cg,pane);pane.side=T.DoubleSide;root.add(canopy);
  box(root,paint,0,H+.015,cabinZ-cabinL*.06,cabinW*.89,.06,cabinL*.56);
  for(const sg of [-1,1]) {const hinge=new T.Group(); hinge.name=sg>0?'door_fl':'door_fr';hinge.position.set(sg*(W/2-.03),wedge?.68:.73,cabinL*.4+cabinZ);root.add(hinge);
    box(hinge,paint,0,-.13,-cabinL*.34,.06,.38,cabinL*.68);if(!low)box(hinge,pane,0,(H-cabinBottom)*.25,-cabinL*.34,.045,(H-cabinBottom)*.55,cabinL*.65);
    hinge.userData.q0=hinge.quaternion.clone();hinge.userData.openSign=wedge?1:-sg;if(wedge)hinge.userData.openAxis=new T.Vector3(1,0,0);doors[sg>0?'fl':'fr']=hinge;
    if(wedge)box(root,dark,sg*(W/2+.005),.69,-L*.24,.025,.22,.48);
    box(root,dark,sg*(W/2-.04),.56,cabinZ-.14,.06,.035,.16);
    for(const f of [-1,1]) {const w=new T.Group();w.name='wheel-'+(f>0?'front':'back')+'-'+(sg>0?'left':'right');w.position.set(sg*(W/2-.045),R,f*L*.31);w.userData.front=f>0;root.add(w);wheels.push(w);
      const g=new T.CylinderGeometry(R,R,.2,low?8:16);g.rotateZ(Math.PI/2);w.add(new T.Mesh(g,tire));const rg=new T.CylinderGeometry(R*.65,R*.65,.214,low?6:10);rg.rotateZ(Math.PI/2);w.add(new T.Mesh(rg,rim));}}
  const head=mat('c_headlight','#fff0c7',{emissive:'#fff0c7',emissiveIntensity:.4}),tail=mat('c_taillight','#d62c32',{emissive:'#d62c32',emissiveIntensity:.3});head.userData.lit=tail.userData.lit=true;
  for(const sg of [-1,1]){box(root,head,sg*W*.32,wedge?.43:.62,L/2+.005,W*.23,.07,.025);box(root,tail,sg*W*.31,.64,-L/2-.005,W*.23,.07,.025);}
  if(wedge){for(const sg of [-1,1])box(root,dark,sg*.58,1.03,-L*.39,.07,.28,.09);box(root,paint,0,1.2,-L*.39,W,.075,.26);}
  const interior=new T.Group();interior.name='interior';root.add(interior);
  for(const sg of [-1,1]){box(interior,seat,sg*W*.23,.61,-.12,.42,.15,.48);box(interior,seat,sg*W*.23,.82,-.38,.42,.48,.13);}box(interior,dark,0,.81,.48,W*.78,.16,.24);
  const eye=new T.Object3D();eye.name='cam_driver';eye.position.set(W*.23,H-.18,.08);root.add(eye);interior.visible=false;
  if(c.energy==='electric')addElectricBadge(T,root,L,W);
  return {group:root,wheels,doors,glass,interior,eye,camDriver:eye,src:'cars:'+c.glb};
}
