import {makeTerminal} from './airport_terminal.js?v=1012';
// 高崎机场 · 本岛双楼。航站楼保留独立局部坐标，停机位、廊桥与飞行共用跑道坐标。
import {makeAirfield} from './airport_ground.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';
import {airportRoads} from './airport_road.js?v=1012';
import {makeJetBridges} from './jetbridge.js?v=1012';
import {buildGaoqi} from './airport_gaoqi.js?v=1012';
import {eastTerminal} from './airport_east.js?v=1012';
export async function makeAirport(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI, y0 = 2;
  const AR=ctx.airportRoad || airportRoads(), {W,L:runwayLocal,T3,T4}=AR;
  const [rx,rz]=AR.frame.r,[nx,nz]=AR.frame.n,{W:P,L}=T3;
  const RY = Math.atan2(rx, rz);                                            // 盒子 local z 沿跑道方向 r
  const GR = {fix: [], lit: [], glass: []};
  const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const add = (g, c, grp = 'fix') => GR[grp].push(col(g, c));
  const box = (r, n, w, d, y, h, c, grp, rot = 0) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(RY + rot); const [x, z] = P(r, n); g.translate(x, y + h / 2, z); add(g, c, grp);};   // w 沿 n、d 沿 r
  const rect = (r0, r1, n0, n1, y, c, grp) => {const g = new THREE.PlaneGeometry(Math.abs(r1 - r0), Math.abs(n1 - n0)); g.rotateX(-PI / 2); g.rotateY(RY - PI / 2); const [x, z] = P((r0 + r1) / 2, (n0 + n1) / 2); g.translate(x, y, z); add(g, c, grp);};
  const cyl = (r, n, r0, r1, y, h, c, grp, seg = 16) => {const g = new THREE.CylinderGeometry(r0, r1, h, seg); const [x, z] = P(r, n); g.translate(x, y + h / 2, z); add(g, c, grp);};
  const W3 = (r, n, y) => {const [x, z] = P(r, n); return [x, y, z];};
  const BLK = [];
  const solid = (r0, r1, n0, n1, top) => BLK.push([Math.min(r0, r1), Math.max(r0, r1), Math.min(n0, n1), Math.max(n0, n1), top]);

  // 一层落客、滑行道和两端过渡区都在同一块本岛地面上。
  const options = new URLSearchParams(location.search);
  const enhanced = !options.has('oldterminal');
  const hub = enhanced && !options.has('oldgaoqi') && !options.has('oldflight');
  const {RW,TX,LINK,DROP,PARKS,TOWER}=makeAirfield(ctx,AR,y0,hub);
  const STANDS=(hub?[-48,0,48,113,161]:[-48,0,48]).map((x,k)=>{
    const d=k<3?T3:T4;
    return {k,r:x+d.dr,n:(hub?d.front:T3.dn+302)-13,local:x};
  });
  // ===== 4. 新航站楼在 buildGaoqi 中合批，这里保留原候机楼用于对照。 =====

  const TB = {r0: -70, r1: 70, n0: 302, n1: 340, H: 14};
  const tbW = TB.n1 - TB.n0, tbL = TB.r1 - TB.r0, tbr = (TB.r0 + TB.r1) / 2, tbn = (TB.n0 + TB.n1) / 2;
  const GATES = STANDS.map(st => ({r:st.local-17,k:st.k,bridge:true})), BUS = {r: 62};   // 登机口在机位左前方 17 米（出门沿外墙走固定廊桥，见 jetbridge.js）；摆渡车站在航站楼东头
  const CHECK = [];
  const SEC = [];
  const SEATS = [];
  const FUSE = 1.97;   // 客机前门那截机身半宽（量 airliner.glb）
  if (!hub) {
  rect(TB.r0, TB.r1, TB.n0, TB.n1, y0 + .06, '#e6e2da', 'fix');
  // 屋顶（挑檐）+ 吊顶
  box(tbr, tbn, tbW + 8, tbL + 6, y0 + TB.H, .8, '#f2f4f6'); box(tbr, tbn, tbW - .4, tbL - .4, y0 + TB.H - .3, .25, '#dfe3e8');
  // 墙：两头实墙；空侧（朝停机坪，n0）、陆侧（朝城里，n1）玻璃幕墙，开门洞
  const DOORS = [-35, 0, 35];
  const wallLine = (n, doors, glass) => {let cuts = [[TB.r0, TB.r1]]; for (const [c, w] of doors) cuts = cuts.flatMap(([a, b]) => c - w / 2 > a && c + w / 2 < b ? [[a, c - w / 2], [c + w / 2, b]] : [[a, b]]);
    for (const [a, b] of cuts) {box((a + b) / 2, n, .4, b - a, y0, glass ? 1 : TB.H, '#c9cdd2'); if (glass) {box((a + b) / 2, n, .15, b - a, y0 + 1, TB.H - 1, '#9ccbe3', 'glass'); for (let r = a; r <= b; r += 5) box(r, n, .3, .2, y0, TB.H, '#c9cdd2');} solid(a, b, n - .3, n + .3, y0 + TB.H);}
    for (const [c, w] of doors) box(c, n, .4, w, y0 + 3.6, TB.H - 3.6, glass ? '#9ccbe3' : '#c9cdd2', glass ? 'glass' : 'fix');};
  wallLine(TB.n1, DOORS.map(c => [c, 6]), true); wallLine(TB.n0, GATES.map(g => [g.r, 4]), true);
  for (const r of [TB.r0, TB.r1]){
    const passages=r>0&&enhanced;
    for(const [a,d] of passages?[[302,307],[313,330],[336,340]]:[[TB.n0,TB.n1]]){
      box(r,(a+d)/2,d-a,.5,y0,TB.H,'#eef0f2');solid(r-.3,r+.3,a,d,y0+TB.H);
    }
    if(passages)for(const n of [310,333])box(r,n,6,.5,y0+4.77,TB.H-4.77,'#e3e8e8');
  }
  // 正门雨篷 + 大字
  box(tbr, TB.n1 + 6, 12, tbL - 20, y0 + 6.5, .5, '#f2f4f6'); for (const r of [-40, -10, 10, 40]) cyl(r, TB.n1 + 5, .25, .25, y0, 6.5, '#c9cdd2');   // 雨篷柱子在人行道上，不压落客车道
  // 值机岛（陆侧进门往里，两排各 6 个柜台）
  for (const [rc, sg] of [[-35, 1], [35, 1]]) {box(rc, 327, 2.2, 18, y0, 1.05, '#7c8a96'); box(rc, 327, 2.3, 18.2, y0 + 1.05, .06, '#e8ecef'); box(rc, 325.6, .6, 18, y0, .5, '#3d4246');   // 柜台 + 行李传送带
    for (let k = 0; k < 6; k++) {const r = rc - 7.5 + k * 3; box(r, 328.6, .1, 1.1, y0 + 1.1, .7, '#2a2d33'); CHECK.push({r, n: 330.5});}
    box(rc, 329, .3, 18, y0 + 3.5, 1.6, '#1d4f91'); solid(rc - 9.2, rc + 9.2, 325.2, 328.2, y0 + 1.1);}
  // 安检（往空侧走的中间一道隔墙，3 道安检口：X 光机 + 安检门）
  {const n = 316; let cuts = [[TB.r0, TB.r1]]; for (const c of [-14, 0, 14]) cuts = cuts.flatMap(([a, b]) => c - 2 > a && c + 2 < b ? [[a, c - 2], [c + 2, b]] : [[a, b]]);
    for (const [a, b] of cuts) {box((a + b) / 2, n, .3, b - a, y0, 2.6, '#d5d9de'); solid(a, b, n - .25, n + .25, y0 + 2.6);}
    for (const c of [-14, 0, 14]) {box(c - 3.2, n + 3, 1.2, 4, y0, 1.6, '#5f6870'); box(c - 3.2, n + 3, 1.3, .1, y0 + .7, .5, '#222'); solid(c - 4.2, c - 2.2, n + 1, n + 5, y0 + 1.6);   // X 光机
      for (const s of [-1, 1]) box(c + s * .45, n, .15, .15, y0, 2.2, '#9aa1a6'); box(c, n, .3, 1.05, y0 + 2.15, .2, '#9aa1a6'); SEC.push({r: c, n: n + 2.5});}
    box(0, n + .3, .2, 30, y0 + 3.2, 1.2, '#1d4f91');}
  // 候机座椅（空侧）
  for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) {const r = -60 + k * 22, n = 306 + j * 2.6; box(r, n, .6, 9, y0, .45, '#3a6fb0'); box(r, n + .3, .08, 9, y0 + .45, .45, '#3a6fb0'); for (let s = 0; s < 6; s++) SEATS.push({r: r - 3.75 + s * 1.5, n: n - .05});}
  // 登机口牌（廊桥在 jetbridge.js：固定走廊 + 旋转平台 + 伸缩通道 + 桥头，人能走进客舱）；东头摆渡车站
  for (const g of GATES) box(g.r, TB.n0 + 1.2, .2, 3.2, y0 + 3, 1, '#1d4f91');
  box(BUS.r, TB.n0 - 6, 3, 8, y0, .2, '#cfc8b8'); box(BUS.r, TB.n0 - 8.5, .1, 2, y0 + 2.4, .6, '#1d4f91'); cyl(BUS.r, TB.n0 - 9.5, .06, .06, y0, 2.4, '#9aa1a6');
  }
  // 室内灯
  if (!hub) for (let r = TB.r0 + 10; r < TB.r1; r += 14) for (const n of [308, 320, 332]) box(r, n, 3, 3, y0 + TB.H - .55, .12, '#ffffff', 'lit');

  // ===== 5. 招牌（贴图集）=====
  const SG = [{r: tbr, n: TB.n1 + .5, y: y0 + TB.H - 4.2, w: 36, h: 4, txt: '厦门高崎国际机场', bg: '#1d4f91', face: 1},
    ...[-35, 35].map(rc => ({r: rc, n: 329 - .2, y: y0 + 3.55, w: 8, h: 1.4, txt: '值机', bg: '#1d4f91', face: 1})), {r: 0, n: 316 + .45, y: y0 + 3.25, w: 10, h: 1.1, txt: '安检', bg: '#1d4f91', face: 1},
    ...GATES.map(g => ({r: g.r, n: TB.n0 + 1.05, y: y0 + 3.05, w: 3, h: .9, txt: `${g.k + 1} 号登机口`, bg: '#1d4f91', face: 1})), {r: BUS.r, n: TB.n0 - 8.56, y: y0 + 2.45, w: 2, h: .55, txt: '摆渡车', bg: '#1d4f91', face: -1},
    {r: RW.r0 + 60, n: 0, y: y0 + .09, w: 16, h: 24, txt: '05', bg: '#3c3f44', ground: true, face: 1}, {r: RW.r1 - 60, n: 0, y: y0 + .09, w: 16, h: 24, txt: '23', bg: '#3c3f44', ground: true, face: -1}];
  if(hub) SG.splice(0,5+GATES.length);
  else if(enhanced) SG.splice(1,3+GATES.length);
  {const cw = 512, ch = 128, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch * SG.length; const q = cv.getContext('2d');
    SG.forEach((g, i) => {q.fillStyle = g.bg; q.fillRect(0, i * ch, cw, ch); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${g.ground ? 110 : g.txt.length > 6 ? 62 : 78}px "Microsoft YaHei","SimHei",sans-serif`; q.fillText(g.txt, cw / 2, i * ch + ch / 2 + 4);});
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const field3=(r,n,y)=>{const [x,z]=W(r,n);return [x,y,z];};
    const pos = [], uv = []; SG.forEach((g, i) => {const v1 = 1 - i / SG.length, v0 = v1 - 1 / SG.length;
      let a, b, c, d; if (g.ground) {const s = g.face; a = field3(g.r - s * g.h / 2, -s * g.w / 2, g.y); b = field3(g.r - s * g.h / 2, s * g.w / 2, g.y); c = field3(g.r + s * g.h / 2, s * g.w / 2, g.y); d = field3(g.r + s * g.h / 2, -s * g.w / 2, g.y);
        // 地上字：从进近方向读（顺着跑道朝前看）
        pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1); return;}
      const s = g.face; a = W3(g.r - s * g.w / 2, g.n, g.y); b = W3(g.r + s * g.w / 2, g.n, g.y); c = W3(g.r + s * g.w / 2, g.n, g.y + g.h); d = W3(g.r - s * g.w / 2, g.n, g.y + g.h);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);});
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35, roughness: .6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'airport_signs'; scene.add(me);}

  // ===== 6. 合并 =====
  if(!hub){const mats = {fix: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8, side: THREE.DoubleSide}), lit: new THREE.MeshStandardMaterial({vertexColors: true, emissive: '#ffffff', emissiveIntensity: .9}),
      glass: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .1, metalness: .2, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false})};
    for (const [k, arr] of Object.entries(GR)) {if (!arr.length) continue; mats[k].userData.noToy = true;
      const me = new THREE.Mesh(mergeGeometries(arr), mats[k]); me.name = 'airport_' + k; me.castShadow = k === 'fix'; me.receiveShadow = true; scene.add(me);}
  }

  // ===== 7. 走、挡 =====
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const [r, n] = L(x, z); if (r < TB.r0 - 30 || r > TB.r1 + 200 || n < TB.n0 - 60 || n > TB.n1 + 20) return false;
    for (const b of BLK) if (y < b[4] - .7 && r > b[0] - .3 && r < b[1] + .3 && n > b[2] - .3 && n < b[3] + .3) return true; return false;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z) => {const [r, n] = L(x, z); return r > TB.r0 && r < TB.r1 && n > TB.n0 && n < TB.n1;});

  // ===== 8. 人：值机排队、候机、柜台里的工作人员 =====
  const FK = makeFolk(THREE), hash = k => {const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v);};
  const yawP = (fr, fn) => Math.atan2(rx * fr + nx * fn, rz * fr + nz * fn);
  const stand = [], sit = [];
  CHECK.forEach((c, i) => {if (i % 2 === 0) {const [x, z] = P(c.r, c.n - 4.3); stand.push({x, y: y0, z, ry: yawP(0, 1), v: 800 + i});}
    for (let q = 0; q < (i % 3 === 0 ? 3 : 1); q++) {const [x, z] = P(c.r + (hash(i + q) - .5) * .6, c.n + 1 + q * 1.1); stand.push({x, y: y0, z, ry: yawP(0, -1), v: 820 + i * 3 + q});}});
  SEC.forEach((s, i) => {const [x, z] = P(s.r + 1.3, s.n - .5); stand.push({x, y: y0, z, ry: yawP(-1, 0), v: 860 + i});});
  SEATS.forEach((s, i) => {if (hash(i + 50) < .35) {const [x, z] = P(s.r, s.n - .1); sit.push({x, y: y0, z, ry: yawP(0, -1), v: 880 + i});}});
  if(!enhanced)FK.crowd(scene, stand, 'stand'); if (sit.length) FK.crowd(scene, sit, 'sit');

  // ===== 9. 点位 =====
  const pt = (r, n, y = y0, fr = 0, fn = -1) => {const [x, z] = P(r, n); return {x, z, y, yaw: yawP(fr, fn)};};
  const fieldPoint=(r,n,y=y0,fr=0,fn=-1)=>{
    const [x,z]=W(r,n);return {x,z,y,yaw:yawP(fr,fn)};
  };
  const out = {
    n: '高崎机场', entrance: pt(0, TB.n1 + 9, y0, 0, -1), terminal: {center: pt(tbr, tbn), box: TB, local:L},
    checkin: CHECK.map(c => pt(c.r, c.n + 1.2, y0, 0, -1)), security: SEC.map(s => pt(s.r, s.n + 4, y0, 0, -1)),
    gates: GATES.map(g => {const st = STANDS[g.k], [dx, dz] = W(st.r + FUSE + .35, st.n); return {n: `${g.k + 1} 号登机口`, ...fieldPoint(st.r-17,st.n+16), bridge: true, stand: g.k, door: {x: dx, z: dz, y: y0 + 2.8}};}),
    bus: fieldPoint(T3.dr+BUS.r, STANDS[0].n+5),
    stands: STANDS.map(s => ({...fieldPoint(s.r, s.n, y0, 0, 1), nose: 'yaw 是机头朝向（朝航站楼）'})),
    runway:{a:fieldPoint(RW.r0,0,y0,1,0),b:fieldPoint(RW.r1,0,y0,-1,0),w:RW.w,len:RW.r1-RW.r0,dir:[rx,rz],names:['05','23']},
    taxi:[fieldPoint(T3.dr,342),fieldPoint(T3.dr,TX),fieldPoint(LINK,TX),fieldPoint(LINK,0,y0,1,0)],
    dropoff:DROP,parking:PARKS,road:{lanes:[],entry:fieldPoint(-567,608)},
    tower:fieldPoint(...TOWER),frame:AR.frame,
  };
  if(hub){
    buildGaoqi(ctx,out,{AR,y0,GATES,FK});
  }else if(enhanced){
    const staff=(r,n,v)=>{const [x,z]=P(r,n);stand.push({x,y:y0,z,ry:yawP(0,1),v});};
    out.services=makeTerminal(ctx,{A:out,P,L,pt,y0,solid,staff,GATES,CHECK,SEC});
    eastTerminal(ctx,out,P,L,pt,y0,solid,staff);
    FK.crowd(scene,stand,'stand');
  }
  ctx.places = Object.assign(ctx.places || {}, {airport: out});
  try {out.jetbridges = makeJetBridges(ctx, {y0,sill:hub?out.hubs.T3.top.y-y0:0,P:W,L:runwayLocal,frame:{rx,rz,nx,nz}, STANDS,GATES:STANDS.map(s=>({k:s.k,r:s.r-17})), FUSE});} catch (e) {console.error('廊桥', e);}
  // 覆盖飞机起飞和最终进近点，游玩边界由主地图管理。
  {const B=(ctx.camBounds||ctx.W?.bounds||[-1e9,-1e9,1e9,1e9]).slice(),pts=[W(-1824,1172),W(1890,-300),W(RW.r1+3800,0),W(RW.r0-300,0)];
    for (const [x, z] of pts) {B[0] = Math.min(B[0], x - 200); B[1] = Math.min(B[1], z - 200); B[2] = Math.max(B[2], x + 200); B[3] = Math.max(B[3], z + 200);} ctx.camBounds = B; out.camBounds = B;}
  if (ctx.spots && !ctx.spots.some(s => s.name === '高崎机场')) ctx.spots.push({name: '高崎机场', sub: '航站楼 · 观光航班', x: out.entrance.x, z: out.entrance.z + 0, yaw: out.entrance.yaw});
  if(hub&&ctx.spots&&!ctx.spots.some(s=>s.name==='高崎机场 · T4'))ctx.spots.push({name:'高崎机场 · T4',sub:'东航站楼 · 国内出发',...out.hubs.T4.door});
  console.log(`高崎机场：跑道 ${RW.r1 - RW.r0} 米、机位 ${STANDS.length}、值机柜台 ${out.checkin.length}、安检 ${out.security.length}、登机口 ${GATES.length}（廊桥 ${GATES.length}）`);
  return out;
}
