// ---------- 海上世界（地编 2026-12-05，总策划第三期设计第 3 节：东渡邮轮中心北边的海边商业街区 + 摩天轮）----------
// 以原有游戏边界适配购物街和地面站台，保留购票、海边合影和上船动线。场地：邮轮中心北边、海岸线和东渡路之间那条绿地（约 90 × 250 米）。
// 坐标系：原点 O，s 沿海岸往北，t 往岸上（东）。南段摩天轮（靠邮轮中心），中间广场喷泉，北段小游艇码头；商场沿东边一排。
// 场地外观在 seaworld_quay，转盘与球舱在 ferris_tides。
// 对外：ctx.places.seaworld = {center, entrance, ferris: {hub, axis, R, n, platform, ticket, queue, exit}, fountain, marina: {pier, berths}, shops, benches, spots}
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';

import {seasideTables,snackList} from './snack_windows.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {promenade} from './seaworld_quay.js?v=1012';
import {classicBay} from './bay_fittings.js?v=1012';
const O = [-1990, -5240], SD = [.16, -.987];
const FERRIS = {s: -42, t: -2, H: 45, R: 40, n: classicBay?36:32};

export async function makeSeaWorld(ctx) {
  const {THREE, scene, ground} = ctx, PI = Math.PI;
  const sl = Math.hypot(...SD), sx = SD[0] / sl, sz = SD[1] / sl, tx = -sz, tz = sx;   // t = s 顺时针转 90°（朝东、岸上）
  const P = (s, t) => [O[0] + sx * s + tx * t, O[1] + sz * s + tz * t];
  const L = (x, z) => {const dx = x - O[0], dz = z - O[1]; return [dx * sx + dz * sz, dx * tx + dz * tz];};
  const y0 = 2, RY = Math.atan2(sx, sz);                                  // 盒子 local z 沿 s
  // ---- 海岸线、东边路：每 2 米一个截面 ----
  const S0 = -130, S1 = 130, CS = [];
  const sd = await (ctx.streetData || fetch('data/street.json').then(r => r.json()));
  const LP = []; for (const ln of sd.lanes) for (const q of ln.p) if (Math.abs(q[0] - O[0]) < 260 && Math.abs(q[1] - O[1]) < 260) LP.push(L(q[0], q[1]));
  const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
  // 附近的楼（地块数据）：大楼（占地 > 3000 ㎡，比如北头东渡港的大仓库）保留、场地边界让开；小楼在场地里的藏掉
  const BLD = [];
  for (let n = 0; n < 240 && !(ctx.city && ctx.city.CK && ctx.city.fetchChunk); n++) await new Promise(r => setTimeout(r, 500));
  if (ctx.city && ctx.city.CK) {const CH = ctx.W ? ctx.W.chunk : 256, [cx0, cz0] = O;
    for (let ci = Math.floor((cx0 - 200) / CH); ci <= Math.floor((cx0 + 200) / CH); ci++) for (let cj = Math.floor((cz0 - 200) / CH); cj <= Math.floor((cz0 + 200) / CH); cj++) {const c = ctx.city.CK.get(ci + ',' + cj); if (!c) continue;
      try {const d = await ctx.city.fetchChunk(c); for (const b of d.b || []) {let a = 0; for (let i = 0, j = b.p.length - 1; i < b.p.length; j = i++) a += (b.p[j][0] + b.p[i][0]) * (b.p[j][1] - b.p[i][1]); BLD.push({p: b.p, big: Math.abs(a / 2) > 3000});}} catch (e) {}}}
  const inBig = (x, z) => BLD.some(b => b.big && pip(b.p, x, z));
  for (let s = S0; s <= S1; s += 2) {
    let tc = 60; for (let t = 60; t > -90; t -= .5) {if (ground(...P(s, t)) < 1) {tc = t + .5; break;}}
    let tr = 90; for (const [a, b] of LP) if (Math.abs(a - s) < 3 && b > tc + 20 && b < tr) tr = b;
    let te = Math.min(tr - 12, tc + 95); for (let t = tc + 6; t < te; t += 1) if (inBig(...P(s, t))) {te = t - 3; break;}
    CS.push({s, tc, te});
  }
  const cAt = s => CS[Math.max(0, Math.min(CS.length - 1, Math.round((s - S0) / 2)))];
  // 场地多边形：海岸 → 东边界
  const poly = [...CS.map(c => P(c.s, c.tc)), ...CS.slice().reverse().map(c => P(c.s, c.te))];
  const PB = poly.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]);
  const inSite = (x, z) => x > PB[0] && x < PB[2] && z > PB[1] && z < PB[3] && pip(poly, x, z);   // 地编 12-11：先看外框（ctx.noTree 每棵树都问一遍，原来每次都跑 260 个点的多边形，传送时一次几百毫秒）
  // 餐台、露台和市集都在广场砖面上，背景地块原有的草丛不应穿过铺装。
  ctx.seasidePaving=(x,z)=>{
    if(x<PB[0]||x>PB[2]||z<PB[1]||z>PB[3])return false;
    const [s,t]=L(x,z);
    if(s<S0||s>S1)return false;
    const i=Math.min(CS.length-2,Math.floor((s-S0)*.5)),a=CS[i],b=CS[i+1],k=(s-a.s)*.5;
    return t>=a.tc+(b.tc-a.tc)*k&&t<=a.te+(b.te-a.te)*k
  };
  // 场地里原有的小楼藏掉（楼的任一角落在场地里，或场地上每 6 米一个点落在楼里）
  const GRIDPTS = []; for (const c of CS) for (let t = c.tc + 2; t < c.te; t += 6) GRIDPTS.push(P(c.s, t));
  if (ctx.city && ctx.city.hideAt) for (const b of BLD) if (!b.big && (b.p.some(([x, z]) => pip(poly, x, z)) || GRIDPTS.some(([x, z]) => pip(b.p, x, z)))) {const cx = b.p.reduce((a, q) => a + q[0], 0) / b.p.length, cz = b.p.reduce((a, q) => a + q[1], 0) / b.p.length; ctx.city.hideAt(cx, cz, 3);}
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => inSite(x, z) || !!(prev && prev(x, z, sc));}

  // ---- 几何工具 ----
  const GR = {fix: [], lit: [], water: [], glass: []};
  const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const add = (g, c, grp = 'fix') => GR[grp].push(col(g, c));
  // 盒子：中心 (s, t)、宽（沿 t）w、长（沿 s）d、底 y、高 h
  const box = (s, t, w, d, y, h, c, grp, rot = 0) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(RY + rot); const [x, z] = P(s, t); g.translate(x, y + h / 2, z); add(g, c, grp);};
  const cyl = (s, t, r0, r1, y, h, c, grp, seg = 16) => {const g = new THREE.CylinderGeometry(r0, r1, h, seg); const [x, z] = P(s, t); g.translate(x, y + h / 2, z); add(g, c, grp);};
  const flat = (pts, y, c, grp) => {const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); g.translate(0, y, 0); add(g, c, grp);};
  const beam = (a, b, r, c, grp = 'fix') => {const [ax, ay, az] = a, [bx, by, bz] = b, l = Math.hypot(bx - ax, by - ay, bz - az), g = new THREE.CylinderGeometry(r, r, l, 10); g.translate(0, l / 2, 0);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(bx - ax, by - ay, bz - az).normalize()); g.applyQuaternion(q); g.translate(ax, ay, az); add(g, c, grp);};
  const W3 = (s, t, y) => {const [x, z] = P(s, t); return [x, y, z];};
  const BLK = [], SURF = [];   // 挡人的盒子 [s0, s1, t0, t1, 顶高]；能站的面 [s0, s1, t0, t1, 高 或 函数]
  const solid = (s0, s1, t0, t1, top) => BLK.push([Math.min(s0, s1), Math.max(s0, s1), Math.min(t0, t1), Math.max(t0, t1), top]);

  // ===== 1. 铺地、海边步道、栏杆、驳岸 =====
  // 地编 12-10：广场铺米灰色大方砖（1 米见方、带分缝、深浅错开），贴图按 (s, t) 铺，砖缝跟海岸方向走
  let PAVE = null;
  {const cv = document.createElement('canvas'); cv.width = cv.height = 512; const q = cv.getContext('2d'), N = 4, S = 512 / N;
    q.fillStyle = '#b9b2a6'; q.fillRect(0, 0, 512, 512);
    const sh = ['#e2dbcf', '#ddd5c8', '#e6dfd4', '#d8d0c2', '#e0d9cc', '#d4ccbe'];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {q.fillStyle = sh[(i * 7 + j * 3 + i * j) % sh.length]; q.fillRect(i * S + 3, j * S + 3, S - 6, S - 6);
      for (let k = 0; k < 60; k++) {q.fillStyle = `rgba(${k % 2 ? 255 : 120},${k % 2 ? 250 : 110},${k % 2 ? 240 : 95},.06)`; q.fillRect(i * S + 3 + ((k * 37 + i * 11) % (S - 8)), j * S + 3 + ((k * 53 + j * 17) % (S - 8)), 3, 3);}}
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8;
    const sh2 = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), g = new THREE.ShapeGeometry(sh2); g.rotateX(-PI / 2); g.translate(0, y0 + .03, 0);
    const pa = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < pa.count; i++) {const [ss, tt] = L(pa.getX(i), pa.getZ(i)); uv.setXY(i, ss / N, tt / N);}
    const m = new THREE.MeshStandardMaterial({map: tex, roughness: .85}); m.userData.noToy = true; PAVE = new THREE.Mesh(g, m); PAVE.name = 'seaworld_pave'; PAVE.receiveShadow = true; scene.add(PAVE);}
  flat([...CS.map(c => P(c.s, c.tc)), ...CS.slice().reverse().map(c => P(c.s, c.tc + 9))], y0 + .045, '#b98b5e');                       // 木栈道
  for (let i = 0; i < CS.length - 1; i++) {const a = CS[i], b = CS[i + 1];
    const q = (s, t, y) => W3(s, t, y), arr = [...q(a.s, a.tc, y0), ...q(b.s, b.tc, y0), ...q(b.s, b.tc, -1.5), ...q(a.s, a.tc, y0), ...q(b.s, b.tc, -1.5), ...q(a.s, a.tc, -1.5)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); add(g, '#9c958a');   // 驳岸石墙
    if (Math.abs(a.s - 100) > 4) {beam(W3(a.s, a.tc + .3, y0 + 1.05), W3(b.s, b.tc + .3, y0 + 1.05), .035, '#f2f2ee'); beam(W3(a.s, a.tc + .3, y0 + .55), W3(b.s, b.tc + .3, y0 + .55), .03, '#f2f2ee');
      if (i % 2 === 0) box(a.s, a.tc + .3, .08, .08, y0, 1.08, '#f2f2ee');}}
  // 路灯、长椅（沿木栈道内侧）
  const BENCH = [];
  for (let s = S0 + 8; s < S1 - 4; s += 16) {const c = cAt(s); if (Math.abs(s - FERRIS.s) < 30 || Math.abs(s - 100) < 8 || Math.abs(s - 62) < 16) continue;   // s ≈ 62 留给看烟花的台阶（showspots.js）
    cyl(s, c.tc + 9.5, .09, .11, y0, 4.2, '#3d4246'); box(s, c.tc + 9.2, .7, .3, y0 + 4.1, .12, '#3d4246'); {const g = new THREE.SphereGeometry(.28, 10, 6); const [x, z] = P(s, c.tc + 8.9); g.translate(x, y0 + 3.95, z); add(g, '#fff4d6', 'lit');}
    const bs = s + 8, bc = cAt(bs); box(bs, bc.tc + 8.2, .45, 1.8, y0 + .42, .08, '#a8774a'); box(bs, bc.tc + 8.45, .08, 1.8, y0 + .5, .45, '#a8774a'); for (const d of [-.75, .75]) box(bs + d, bc.tc + 8.25, .4, .08, y0, .42, '#3d4246');
    BENCH.push({x: P(bs, bc.tc + 8)[0], z: P(bs, bc.tc + 8)[1], y: y0, yaw: Math.atan2(-tx, -tz)});}

  // ===== 2. 摩天轮底座（转盘留位置：轮子平面沿海岸，轴沿 t）=====
  const F = FERRIS, hub = W3(F.s, F.t, y0 + F.H);
  for (const dt of [-6.5, 6.5]) {   // 两片 A 字支架（轮子前后各一片）
    for (const ds of [-17, 17]) {beam(W3(F.s + ds, F.t + dt * 1.25, y0), W3(F.s, F.t + dt, y0 + F.H), .75, '#eef1f4'); box(F.s + ds, F.t + dt * 1.25, 2.4, 2.4, y0, .6, '#b8b3a8'); solid(F.s + ds - 1.3, F.s + ds + 1.3, F.t + dt * 1.25 - 1.3, F.t + dt * 1.25 + 1.3, y0 + 40);}
    beam(W3(F.s - 8.5, F.t + dt * 1.12, y0 + 22), W3(F.s + 8.5, F.t + dt * 1.12, y0 + 22), .45, '#eef1f4');}
  {const g = new THREE.CylinderGeometry(2.4, 2.4, 15, 24); g.rotateZ(PI / 2); g.rotateY(RY); g.translate(...hub); add(g, '#c9ced3');   // 轮毂罩（沿 t）
    const g2 = new THREE.CylinderGeometry(1.2, 1.2, 17, 16); g2.rotateZ(PI / 2); g2.rotateY(RY); g2.translate(...hub); add(g2, '#8f969c');}
  // 上下客站台：轮子最低点下面，高 1.8 米，长 18 米；内侧楼梯 + 坡道
  const PH = 1.8, PL = {s0: F.s - 9, s1: F.s + 9, t0: F.t - 4.5, t1: F.t + 4.5};
  box(F.s, F.t, 9, 18, y0, PH, '#d9d3c5'); box(F.s, F.t, 9.2, 18.2, y0 + PH, .08, '#c94f3d');
  for (const ds of [-9, 9]) box(F.s + ds, F.t, 9, .08, y0 + PH, 1.05, '#f2f2ee');
  for (const dt of [-4.5]) for (let s = PL.s0; s < PL.s1 - .1; s += 1.5) box(s + .75, F.t + dt, .06, .06, y0 + PH, 1.05, '#f2f2ee');
  SURF.push([PL.s0, PL.s1, PL.t0, PL.t1, y0 + PH]);
  // 楼梯（站台东边，往 +t 下）6 级、坡道（站台北头往 +s 下）
  const STN = 6; for (let k = 0; k < STN; k++) {const h = PH * (STN - k) / STN; box(F.s - 4, PL.t1 + .2 + k * .35 + .175, .35, 6, y0, h, k % 2 ? '#cfc8b8' : '#d9d3c5');}
  SURF.push([F.s - 7, F.s - 1, PL.t1, PL.t1 + STN * .35 + .2, (s, t) => y0 + PH * Math.max(0, STN - Math.floor((t - PL.t1 - .2) / .35)) / STN]);
  {const rl = 12; const q = (s, t, y) => W3(s, t, y); const arr = [...q(PL.s1, PL.t0, y0 + PH), ...q(PL.s1 + rl, PL.t0, y0 + .03), ...q(PL.s1 + rl, PL.t0 + 3, y0 + .03), ...q(PL.s1, PL.t0, y0 + PH), ...q(PL.s1 + rl, PL.t0 + 3, y0 + .03), ...q(PL.s1, PL.t0 + 3, y0 + PH)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) {const a2 = []; for (let i = 0; i < arr.length; i += 9) a2.push(...arr.slice(i, i + 3), ...arr.slice(i + 6, i + 9), ...arr.slice(i + 3, i + 6)); g.setAttribute('position', new THREE.Float32BufferAttribute(a2, 3)); g.computeVertexNormals();} add(g, '#cfc8b8');
    SURF.push([PL.s1, PL.s1 + rl, PL.t0, PL.t0 + 3, (s) => y0 + PH * (1 - (s - PL.s1) / rl)]);}
  solid(PL.s0, PL.s1, PL.t0, PL.t1, y0 + PH);
  // 售票处（站台东边 20 米）+ 排队栏杆（之字形 4 道）+ 出口
  const TK = {s: F.s + 6, t: F.t + 20};
  box(TK.s, TK.t, 3.2, 4.4, y0, 3, '#f4efe6'); box(TK.s, TK.t, 3.8, 5, y0 + 3, .3, '#c94f3d'); box(TK.s, TK.t - 1.62, .05, 3, y0 + 1, 1.2, '#7fb3d0', 'glass'); solid(TK.s - 2.2, TK.s + 2.2, TK.t - 1.6, TK.t + 1.6, y0 + 3.3);
  const QR = []; for (let k = 0; k < 5; k++) {const t = F.t + 9 + k * 1.3; QR.push(t); for (let s = F.s - 10; s <= F.s + 4; s += 2) box(s, t, .06, .06, y0, 1, '#c9ced3');
    if (k < 4) beam(W3(F.s - 10 + (k % 2 ? 1.5 : 0), t, y0 + .95), W3(F.s + 4 - (k % 2 ? 0 : 1.5), t, y0 + .95), .025, '#d93f3a');}
  const queue = []; for (let k = 0; k < 4; k++) {const t = (QR[k] + QR[k + 1]) / 2, a = k % 2 ? [F.s + 3, F.s - 9] : [F.s - 9, F.s + 3]; for (const s of a) {const [x, z] = P(s, t); queue.push({x, z, y: y0});}}
  // ===== 3. 广场 + 喷泉 =====
  const FC = {s: 30, t: 8};
  {const pts = []; for (let k = 0; k < 48; k++) {const a = k / 48 * PI * 2; pts.push(P(FC.s + Math.cos(a) * 20, FC.t + Math.sin(a) * 20));} flat(pts, y0 + .05, '#d8cdb8');
    for (const r of [12, 16]) {const p2 = []; for (let k = 0; k <= 64; k++) {const a = k / 64 * PI * 2; p2.push(W3(FC.s + Math.cos(a) * r, FC.t + Math.sin(a) * r, y0 + .06));} for (let k = 0; k < 64; k++) beam(p2[k], p2[k + 1], .12, '#c9b89a');}}
  cyl(FC.s, FC.t, 6.5, 6.8, y0, .6, '#cfc6b4'); cyl(FC.s, FC.t, 6, 6, y0 + .5, .05, '#4f9fc4', 'water'); solid(FC.s - 6.6, FC.s + 6.6, FC.t - 6.6, FC.t + 6.6, y0 + .6);
  cyl(FC.s, FC.t, .6, .8, y0 + .5, 2.2, '#dcd5c6'); cyl(FC.s, FC.t, 2.6, 1.2, y0 + 2.6, .4, '#dcd5c6'); cyl(FC.s, FC.t, .35, .45, y0 + 3, 1.2, '#dcd5c6'); cyl(FC.s, FC.t, 1.3, .6, y0 + 4.1, .3, '#dcd5c6');
  const JETS = []; for (let k = 0; k < 8; k++) {const a = k / 8 * PI * 2; JETS.push([FC.s + Math.cos(a) * 4.2, FC.t + Math.sin(a) * 4.2]);}
  for (let k = 0; k < 6; k++) {const a = k / 6 * PI * 2 + .3, s = FC.s + Math.cos(a) * 14, t = FC.t + Math.sin(a) * 14, ry = -a + PI / 2; box(s, t, .5, 2, y0 + .42, .08, '#a8774a', 'fix', ry); for (const d of [-.8, .8]) box(s + Math.sin(a) * d, t - Math.cos(a) * d, .45, .1, y0, .42, '#3d4246', 'fix', ry);
    const [x, z] = P(s, t); BENCH.push({x, z, y: y0, yaw: Math.atan2(...(([px, pz]) => [px - x, pz - z])(P(FC.s, FC.t)))});}

  // ===== 4. 商场：东边一排三栋（2～3 层），一楼通透玻璃店面、雨篷、招牌（品类字，不编店名）=====
  const SHOPS = [],fronts=[];
  const mall = (s0, s1, floors, wallC, awnC, signs, big, dep = 20) => {const sm = (s0 + s1) / 2, c = cAt(sm), t1 = Math.min(c.te, cAt(s0).te, cAt(s1).te) - 2, t0 = t1 - dep, tm = (t0 + t1) / 2, H = floors * 4.6, d = s1 - s0;
    box(sm, tm, t1 - t0, d, y0, H, wallC); box(sm, tm, t1 - t0 + .6, d + .6, y0 + H, .5, '#f6f4ef'); solid(s0, s1, t0, t1, y0 + H);
    box(sm, t0 - .05, .1, d - 1, y0 + .2, 3.6, '#8fc0d8', 'glass');                                       // 一楼临海一面玻璃
    for (let f = 1; f < floors; f++) box(sm, t0 - .05, .1, d - 2, y0 + f * 4.6 + 1, 2.4, '#9fc8dc', 'glass');
    const n = Math.max(2, Math.floor(d / 9));
    fronts.push({s0,s1,t0,floors,n});
    for (let k = 0; k < n; k++) {const s = s0 + (k + .5) * d / n; box(s, t0 - 1.3, 2.6, d / n - 1.4, y0 + 3.8, .12, awnC[k % awnC.length]);   // 雨篷
      const nm = signs[k % signs.length], [x, z] = P(s, t0 - 2.2); SHOPS.push({n: nm, x, z, y: y0, yaw: Math.atan2(tx, tz)}); SIGNS.push({s, t: t0 - (classicBay ? .12 : 2.71), y: y0 + (classicBay?4.3:4.07), w: Math.min(5, d / n - 1.6), txt: nm, bg: awnC[k % awnC.length]});}
    for (let k = 0; k < Math.floor(d / 3); k++) box(s0 + 1.5 + k * 3, t0 + .4, .5, .06, y0 + H + .5, .9, '#f2f2ee');   // 屋顶平台栏杆
    // 地编 12-10：两头山墙和背面补立面——每层一圈腰线、一排窗（夜里亮），一楼山墙中间开玻璃门 + 小雨篷
    for (let f = 0; f <= floors; f++) box(sm, tm, t1 - t0 + .24, d + .24, y0 + f * 4.6 - (f ? .2 : 0), f ? .32 : .45, f ? '#d8d0c2' : '#bdb4a5');
    for (let f = 0; f < floors; f++) {const wy = y0 + f * 4.6 + 1.1;
      for (const [se, sg] of [[s0, -1], [s1, 1]]) {const nw = Math.max(2, Math.floor((t1 - t0 - 2) / 3.4));
        for (let k = 0; k < nw; k++) {const tt = t0 + 1 + (k + .5) * (t1 - t0 - 2) / nw; if (f === 0 && Math.abs(tt - tm) < 2.6) continue; box(se + sg * .06, tt, 2.2, .1, wy, 2.2, '#9fc8dc', 'glass'); box(se + sg * .08, tt, 2.4, .06, wy - .12, .12, '#e9e4da');}
        if (f === 0) {box(se + sg * .06, tm, 3.6, .1, y0, 3, '#8fc0d8', 'glass'); box(se + sg * 1.1, tm, 4.4, 2.2, y0 + 3.3, .12, awnC[0]); box(se + sg * .09, tm, .1, .08, y0, 3, '#6d747a');}}
      const nb = Math.max(2, Math.floor((d - 2) / 3.6)); for (let k = 0; k < nb; k++) {const ss = s0 + 1 + (k + .5) * (d - 2) / nb; box(ss, t1 + .06, .1, 2.4, wy, 2.2, '#9fc8dc', 'glass'); box(ss, t1 + .08, .06, 2.6, wy - .12, .12, '#e9e4da');}}
    if (classicBay&&big) SIGNS.push({s: sm, t: t0 - .15, y: y0 + H - 2.2, w: 14, h: 2.4, txt: big, bg: '#1d5fa8', big: true});};
  const SIGNS = [];
  mall(-128, -92, 2, '#f3ece1', ['#e8733a', '#2f8fb8'], ['海鲜餐厅', '咖啡']);
  mall(4, 66, 3, '#f6f1e8', ['#d94f5c', '#f0b429', '#2fa37a', '#2f8fb8'], ['冰淇淋', '伴手礼', '服装', '奶茶', '书店', '餐厅'], '海上世界');
  {const room = Math.min(...[80, 90, 96].map(s => cAt(s).te - cAt(s).tc)); mall(78, 96, 1, '#eef3f6', ['#2f8fb8', '#e8733a'], ['游艇俱乐部', '便利店'], null, Math.max(8, Math.min(20, room - 16)));}

  // ===== 5. 小游艇码头：栈桥垂直海岸伸出去 45 米，两边各 4 条指形浮桥；泊位点给游艇、海上摩托、帆船 =====
  const MS = 100, mc = cAt(MS), DK = 1.0, PIER = {s: MS, t0: mc.tc - 46, t1: mc.tc - 6};
  box(MS, (PIER.t0 + PIER.t1) / 2, PIER.t1 - PIER.t0, 4, DK - .4, .4, '#b08458'); SURF.push([MS - 2, MS + 2, PIER.t0, PIER.t1, y0 - 1]);
  {const q = (s, t, y) => W3(s, t, y), arr = [...q(MS - 1.5, PIER.t1, DK), ...q(MS + 1.5, PIER.t1, DK), ...q(MS + 1.5, mc.tc + .5, y0), ...q(MS - 1.5, PIER.t1, DK), ...q(MS + 1.5, mc.tc + .5, y0), ...q(MS - 1.5, mc.tc + .5, y0)];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) {const a2 = []; for (let i = 0; i < arr.length; i += 9) a2.push(...arr.slice(i, i + 3), ...arr.slice(i + 6, i + 9), ...arr.slice(i + 3, i + 6)); g.setAttribute('position', new THREE.Float32BufferAttribute(a2, 3)); g.computeVertexNormals();} add(g, '#a37a50');
    SURF.push([MS - 1.5, MS + 1.5, PIER.t1, mc.tc + .5, (s, t) => DK + (y0 - DK) * Math.max(0, Math.min(1, (t - PIER.t1) / (mc.tc + .5 - PIER.t1)))]);
    for (const ds of [-1.6, 1.6]) beam(q(MS + ds, PIER.t1, DK + 1), q(MS + ds, mc.tc + .5, y0 + 1), .03, '#f2f2ee');}
  const BERTHS = [];
  for (let k = 0; k < 4; k++) {const t = PIER.t1 - 6 - k * 9.5; for (const sg of [-1, 1]) {box(MS + sg * 8, t, 1.8, 12, DK - .35, .35, '#b08458'); SURF.push([Math.min(MS + sg * 2, MS + sg * 14), Math.max(MS + sg * 2, MS + sg * 14), t - .9, t + .9, y0 - 1]);
      for (const ds of [3, 13]) box(MS + sg * ds, t + .95, .25, .25, DK, .5, '#5a5f64');
      for (const side of [-1, 1]) {const bt = t + side * 4.7; if (k === 3 && side < 0) continue; const [x, z] = P(MS + sg * 8.5, bt); BERTHS.push({x, z, y: 0, yaw: Math.atan2(sx * sg, sz * sg), len: 11, kind: ['yacht', 'yacht', 'jetski', 'sail'][(k + (sg > 0 ? 1 : 0)) % 4]});}}}
  // 码头小亭子
  box(MS + 6, mc.tc + 5, 3, 4, y0, 3, '#f4efe6'); box(MS + 6, mc.tc + 5, 3.6, 4.6, y0 + 3, .3, '#2f8fb8'); solid(MS + 4, MS + 8, mc.tc + 3.5, mc.tc + 6.5, y0 + 3.3);
  SIGNS.push({s: MS + 6, t: mc.tc + 3.45, y: y0 + 2.2, w: 3.4, txt: '游艇码头', bg: '#2f8fb8', face: -1});
  if(classicBay)SIGNS.push({s: TK.s, t: TK.t - 1.66, y: y0 + 2.4, w: 3.8, txt: '摩天轮 售票处', bg: '#c94f3d'});

  // 地编 12-10：摩天轮和商场之间靠路那片空地做文创小吃市集 + 美食区（树池让开）
  const MKT = {s0: -58, s1: -6, t0: 37, t1: 66}, inMkt = (s_, t_) => s_ > MKT.s0 - 2 && s_ < MKT.s1 + 2 && t_ > MKT.t0 - 2 && t_ < MKT.t1 + 2;
  // 树池：铺地空着的地方每 14 米试一棵（避开摩天轮、广场、码头、商场前 4 米）
  for (let s = S0 + 6; s < S1 - 4; s += 14) {const c = cAt(s); for (let t = c.tc + 15; t < c.te - 26; t += 14) {
    if (inMkt(s, t)) continue; if (Math.abs(s - F.s) < 26 && t < F.t + 27) continue; if (Math.hypot(s - FC.s, t - FC.t) < 22) continue; if (Math.abs(s - MS) < 10) continue; if (Math.abs(s - 62) < 18 && t < cAt(s).tc + 22) continue;
    cyl(s, t, 1.3, 1.3, y0, .45, '#cfc6b4'); cyl(s, t, 1.15, 1.15, y0 + .4, .06, '#6b5a40'); cyl(s, t, .16, .22, y0 + .45, 3.4, '#8a6a4a'); {const g = new THREE.SphereGeometry(1.9, 10, 7); g.scale(1, .8, 1); const [x, z] = P(s, t); g.translate(x, y0 + 4.6, z); add(g, '#4f9a45');} solid(s - 1.3, s + 1.3, t - 1.3, t + 1.3, y0 + .45);}}
  // ===== 5b. 广场人气（总策划 12-05：照真实的海上世界、摩天轮广场）：小吃推车、饮料亭、遮阳伞桌椅、花坛和棕榈、街头艺人点、拍照打卡框、地灯、灯串 =====
  // 不挡：摩天轮排队口和站台（s −60～−20、t −8～22）、看烟花的台阶（s 48～76）、码头路（s 94～106）
  const VEND = [], UMB = [], BUSK = [], PHOTO = [];
  const okHere = (s_, t_) => !(s_ > -62 && s_ < -18 && t_ < 24) && !(s_ > 46 && s_ < 78 && t_ < cAt(s_).tc + 20) && !(s_ > 93 && s_ < 107);
  // 小吃推车：车身 + 两个轮子 + 条纹篷 + 品类牌（朝海那边的栈道）
  for (const [s_, dt, nm, c] of [[-10, 11.5, '烤肠', '#d9534f'], [8, 11.5, '冰淇淋', '#f08cb3'], [40, 11.5, '鱼丸串', '#e8a33d'], [84, 11.5, '椰子水', '#4caf6d']]) {const t_ = cAt(s_).tc + dt; if (!okHere(s_, t_)) continue;
    box(s_, t_, 1.2, 2.2, y0 + .35, .631, c); box(s_, t_, 1.25, 2.25, y0 + .981, .06, '#f4f1ea'); for (const e of [-.7, .7]) {const g = new THREE.CylinderGeometry(.3, .3, .12, 14); g.rotateX(PI / 2); g.rotateY(RY + PI / 2); const [x, z] = P(s_ + e, t_ + .6); g.translate(x, y0 + .3, z); add(g, '#3d4246');}
    for (const e of [-1, 1]) for (const f of [-1, 1]) box(s_ + e * 1, t_ + f * .5, .05, .05, y0 + 1.04, 1.36, '#c9ced3');
    for (let k = 0; k < 5; k++) box(s_ - .9 + k * .45, t_, 1.5, .45, y0 + 2.4, .08, k % 2 ? '#ffffff' : c);
    SIGNS.push({s: s_, t: t_ - .63, y: y0 + .55, w: 1.8, txt: nm, bg: c}); solid(s_ - 1.2, s_ + 1.2, t_ - .7, t_ + .7, y0 + 1.04);
    const [x, z] = P(s_, t_ - 1.6); VEND.push({n: nm + '推车', kind: 'cart', x, z, y: y0, yaw: Math.atan2(tx, tz), seller: P(s_, t_ + 1.1)});}
  // 饮料亭：小方亭 + 招牌
  for (const [s_, t_, nm, c] of [[-14, 21, '饮料', '#2f8fb8'], [16, 30, '奶茶', '#b5651d']]) {if (!okHere(s_, t_)) continue;
    // 开口售卖亭。保留柜台与实体边墙，留出店员站立空间。
    box(s_, t_+.96, .64, 3, y0, 2.6, '#f6f2ea');
    for (const side of [-1,1]){
      box(s_+1.362*side, t_, 2.6,.278,y0,2.6,'#f6f2ea');
      box(s_+1.362*side,t_-1.32,.064,.268,y0+.37,1.738,c);
    }
    box(s_,t_-1.067,.455,2.816,y0,.979,'#f6f2ea');
    box(s_,t_-1.321,.066,2.516,y0+.114,.721,c);
    box(s_,t_-1.342,.044,2.47,y0+.75,.021,'#ffe2aa');
    box(s_,t_-1.2,.45,3,y0+2.04,.56,'#f6f2ea');
    box(s_, t_, 3.2, 3.6, y0 + 2.6, .3, c);
    box(s_, t_ - 1.386, .951, 2.735, y0 + .95, .08, '#fff3d9');
    SIGNS.push({s: s_, t: t_ - 1.82, y: y0 + 2.62, w: 3, txt: nm, bg: c}); solid(s_ - 1.6, s_ + 1.6, t_ - 1.4, t_ + 1.4, y0 + 2.9);
    const [x, z] = P(s_, t_ - 2.6); VEND.push({n: nm + '亭', kind: 'kiosk', x, z, y: y0, yaw: Math.atan2(tx, tz), seller: P(s_, t_)});}
  // 遮阳伞桌椅：商场门前一排 + 码头边两套
  const UC = ['#d9534f', '#2f8fb8', '#f0b429', '#4caf6d'];
  for (const [s_, t_] of [[10, 27], [22, 27], [34, 27], [46, 26], [86, cAt(86).tc + 19], [114, cAt(114).tc + 19], [-96, cAt(-96).tc + 20], [-82, cAt(-82).tc + 20]]) {if (!okHere(s_, t_)) continue;
    cyl(s_, t_, .78, .78, y0 + .72, .05, '#f4f1ea'); cyl(s_, t_, .05, .08, y0, .72, '#8f969c'); cyl(s_, t_, .04, .04, y0, 2.5, '#c9ced3');
    {const g = new THREE.ConeGeometry(1.7, .55, 8, 1, true); const [x, z] = P(s_, t_); g.translate(x, y0 + 2.45, z); add(g, UC[UMB.length % 4]);}
    const seats = []; for (let k = 0; k < 4; k++) {const a = k / 4 * PI * 2 + .4, ss = s_ + Math.cos(a) * 1.05, tt = t_ + Math.sin(a) * 1.05; box(ss, tt, .42, .42, y0 + .42, .05, '#e8e2d6'); box(ss + Math.cos(a) * .2, tt + Math.sin(a) * .2, .42, .06, y0 + .45, .45, '#e8e2d6', 'fix', a); seats.push({s: ss, t: tt, a});}
    solid(s_ - .6, s_ + .6, t_ - .6, t_ + .6, y0 + .75); UMB.push({s: s_, t: t_, seats});}
  // 花坛（广场一圈，跟长椅错开）+ 棕榈（栈道内侧）
  const FLW = ['#e4572e', '#f3a712', '#e86fa6', '#ffffff', '#a65fd1'];
  for (let k = 0; k < 6; k++) {const a = k / 6 * PI * 2 + .3 + PI / 6, s_ = FC.s + Math.cos(a) * 17.5, t_ = FC.t + Math.sin(a) * 17.5; if (!okHere(s_, t_)) continue;
    cyl(s_, t_, 1.7, 1.8, y0, .45, '#cfc6b4'); cyl(s_, t_, 1.55, 1.55, y0 + .4, .08, '#5a4632');
    for (let j = 0; j < 22; j++) {const b = j * 2.4, rr = .3 + (j % 4) * .32, g = new THREE.SphereGeometry(.16, 6, 4); const [x, z] = P(s_ + Math.cos(b) * rr, t_ + Math.sin(b) * rr); g.translate(x, y0 + .62, z); add(g, j % 3 ? FLW[(j + k) % 5] : '#3f8a3a');}
    solid(s_ - 1.7, s_ + 1.7, t_ - 1.7, t_ + 1.7, y0 + .45);}
  const palm = (s_, t_) => {cyl(s_, t_, 1, 1, y0, .3, '#cfc6b4'); {const g = new THREE.CylinderGeometry(.16, .26, 6.5, 8); g.translate(0, 3.25, 0); g.rotateZ(.06); const [x, z] = P(s_, t_); g.translate(x, y0, z); add(g, '#9a7650');}
    for (let k = 0; k < 7; k++) {const a = k / 7 * PI * 2, g = new THREE.BoxGeometry(.5, .06, 3.2); g.translate(0, 0, 1.6); g.rotateX(.45); g.rotateY(a); const [x, z] = P(s_, t_); g.translate(x + .39, y0 + 6.4, z); add(g, k % 2 ? '#3f8a3a' : '#4f9a45');}
    solid(s_ - .5, s_ + .5, t_ - .5, t_ + .5, y0 + 3);};
  for (const s_ of [-114, -98, -66, 2, 18, 34, 84, 116]) {const t_ = cAt(s_).tc + 12.8; if (okHere(s_, t_)) palm(s_, t_);}
  // ===== 5c. 文创小吃市集（地编 12-10，总策划：广场补人、小摊、遮阳伞、花坛）=====
  // 两排白帐篷摊对开（A 排 t 41 朝岸上、B 排 t 51 朝海），中间 6 米过道；南头美食区遮阳伞；靠路一排长花坛、入口两边圆花坛；过道上空灯串
  const STALL = [], AISLE = {t: 46, s0: MKT.s0 + 3, s1: MKT.s1 - 3};
  const NM = ['文创', '奶茶', '烤串', '海蛎煎', '冰淇淋', '沙茶面', '贝壳饰品', '明信片', '手作', '烧仙草', '土笋冻', '糖画', '气球', '花茶', '冰粉', '鱼丸'];
  const VC = ['#d9534f', '#2f8fb8', '#f0b429', '#4caf6d', '#e86fa6', '#8e6cc7', '#e8733a', '#3aa6a0'];
  const GOODS = ['#f6d365', '#fda085', '#84fab0', '#8fd3f4', '#ff9a9e', '#a18cd1', '#ffffff', '#c3a37a'];
  for (let k = 0; k < 16; k++) {const row = k < 8 ? 0 : 1, s_ = -53 + (k % 8) * 6, t_ = row ? 51 : 41, fd = row ? -1 : 1, c = VC[k % 8];   // fd：摊位朝向（+t / −t）
    for (const e of [-1.4, 1.4]) for (const f of [-1.4, 1.4]) box(s_ + e, t_ + f, .07, .07, y0, 2.4, '#e9ecef');
    {const g = new THREE.ConeGeometry(2.15, .95, 4, 1, true); g.rotateY(PI / 4 + RY); const [x, z] = P(s_, t_); g.translate(x, y0 + 2.4 + .47, z); add(g, '#fbfbf8');}
    for (const f of [-1.45, 1.45]) box(s_, t_ + f, .04, 2.9, y0 + 2.12, .3, c); for (const e of [-1.45, 1.45]) box(s_ + e, t_, 2.9, .04, y0 + 2.12, .3, c);   // 帐篷檐口一圈彩边
    box(s_, t_ + fd * 1.05, .7, 2.6, y0, .9, '#f4efe6'); box(s_, t_ + fd * 1.05, .78, 2.7, y0 + .9, .05, c);                                       // 柜台
    if(!crafted||!snackList(NM[k]).length)for (let j = 0; j < 5; j++) box(s_ - 1 + j * .5, t_ + fd * 1.05, .34, .34, y0 + .95, .16 + (j % 3) * .07, GOODS[(j + k) % 8]);                 // 货
    box(s_, t_ - fd * 1.2, .5, 2.4, y0, 1.2, '#d6cdbd');                                                                                        // 后面货架
    box(s_, t_ + fd * 1.53, .05, 2.8, y0 + 2.36, .92, '#ffffff'); SIGNS.push({s: s_, t: t_ + fd * 1.57, y: y0 + 2.4, w: 2.66, h: .84, txt: NM[k], bg: c, face: fd > 0 ? 1 : -1, fit: true});   // 帐篷前沿竖一块大招牌，远处也看得清
    solid(s_ - 1.45, s_ + 1.45, Math.min(t_ - fd * 1.45, t_ + fd * 1.4), Math.max(t_ - fd * 1.45, t_ + fd * 1.4), y0 + 1);
    cyl(s_, t_, .01, .01, y0 + 2.4, .45, '#2b2b2b'); {const g = new THREE.ConeGeometry(.28, .2, 12, 1, true); const [x, z] = P(s_, t_); g.translate(x, y0 + 2.42, z); add(g, '#3d4246');}   // 帐篷里吊一盏暖灯（地编 12-10）
    {const g = new THREE.SphereGeometry(.15, 10, 6); const [x, z] = P(s_, t_); g.translate(x, y0 + 2.3, z); add(g, '#ffc566', 'lit');}
    STALL.push({s: s_, t: t_, fd, n: NM[k]});}
  // 过道灯串：两排帐篷顶之间拉 8 根，夜里亮
  for (let k = 0; k < 8; k++) {const s_ = -53 + k * 6, a = W3(s_, 42.4, y0 + 2.7), b = W3(s_, 49.6, y0 + 2.7), N = 10; let prev = a;
    for (let j = 1; j <= N; j++) {const u = j / N, p = [a[0] + (b[0] - a[0]) * u, a[1] - Math.sin(u * PI) * .45, a[2] + (b[2] - a[2]) * u]; beam(prev, p, .01, '#2b2b2b'); prev = p;
      if (j < N) {const g = new THREE.SphereGeometry(.14, 8, 5); g.translate(p[0], p[1] - .12, p[2]); add(g, ['#ffd27a', '#ff8a8a', '#8ad0ff', '#b7ff8a'][(j + k) % 4], 'lit');}}}
  {const s_ = MKT.s0 + 1.5, t_ = AISLE.t; for (const e of [-3.1, 3.1]) box(s_, t_ + e, .15, .15, y0, 3.3, '#b5651d'); box(s_, t_, 6.5, .2, y0 + 3.2, .5, '#b5651d');   // 市集南口门头
    SIGNS.push({s: s_ + .12, t: t_, y: y0 + 3.22, w: 5.6, h: .46, txt: '海上世界 · 文创小吃市集', bg: '#b5651d', face: -1, ss: 1});}
  // 美食区：市集北头外面 6 套遮阳伞桌椅（伞下的人跟着上面那套一起生成）
  for (const [s_, t_] of [[-50, 58.5], [-42, 58.5], [-34, 58.5], [-26, 58.5], [-18, 58.5], [-10, 58.5]]) {if (t_ > cAt(s_).te - 4) continue;
    cyl(s_, t_, .78, .78, y0 + .72, .05, '#f4f1ea'); cyl(s_, t_, .05, .08, y0, .72, '#8f969c'); cyl(s_, t_, .04, .04, y0, 2.5, '#c9ced3');
    {const g = new THREE.ConeGeometry(1.7, .55, 8, 1, true); const [x, z] = P(s_, t_); g.translate(x, y0 + 2.45, z); add(g, UC[UMB.length % 4]);}
    const seats = []; for (let k = 0; k < 4; k++) {const a = k / 4 * PI * 2 + .4, ss = s_ + Math.cos(a) * 1.05, tt = t_ + Math.sin(a) * 1.05; box(ss, tt, .42, .42, y0 + .42, .05, '#e8e2d6'); box(ss + Math.cos(a) * .2, tt + Math.sin(a) * .2, .42, .06, y0 + .45, .45, '#e8e2d6', 'fix', a); seats.push({s: ss, t: tt, a});}
    solid(s_ - .6, s_ + .6, t_ - .6, t_ + .6, y0 + .75); UMB.push({s: s_, t: t_, seats});}
  // 花坛：靠路一排长条花坛（市集外侧）+ 南边入口两边各两个圆花坛
  const bed = (s_, t_, L_, W_, k) => {box(s_, t_, W_, L_, y0, .5, '#cfc6b4'); box(s_, t_, W_ - .24, L_ - .24, y0 + .5, .04, '#5a4632');
    for (let j = 0; j < Math.round(L_ * 6); j++) {const g = new THREE.SphereGeometry(.15, 6, 4); const [x, z] = P(s_ - L_ / 2 + .25 + (j / (L_ * 6)) * (L_ - .5), t_ + ((j * 7) % 5 - 2) * (W_ - .5) / 4.4); g.translate(x, y0 + .66, z); add(g, j % 4 ? FLW[(j + k) % 5] : '#3f8a3a');}
    solid(s_ - L_ / 2, s_ + L_ / 2, t_ - W_ / 2, t_ + W_ / 2, y0 + .5);};
  for (let k = 0; k < 5; k++) {const s_ = -50 + k * 10, t_ = Math.min(64, cAt(s_).te - 3); bed(s_, t_, 5, 1.3, k);}
  for (const [s_, t_] of [[-104, 36], [-104, 48], [-92, 36], [-92, 48]]) {if (t_ > cAt(s_).te - 3 || !okHere(s_, t_)) continue; cyl(s_, t_, 1.5, 1.6, y0, .45, '#cfc6b4'); cyl(s_, t_, 1.35, 1.35, y0 + .4, .08, '#5a4632');
    for (let j = 0; j < 18; j++) {const b = j * 2.4, rr = .25 + (j % 4) * .28, g = new THREE.SphereGeometry(.16, 6, 4); const [x, z] = P(s_ + Math.cos(b) * rr, t_ + Math.sin(b) * rr); g.translate(x, y0 + .62, z); add(g, j % 3 ? FLW[(j + s_) % 5 < 0 ? 0 : (j + 3) % 5] : '#3f8a3a');}
    solid(s_ - 1.5, s_ + 1.5, t_ - 1.5, t_ + 1.5, y0 + .45);}
  // 街头艺人站点：地上画一个圈 + 小牌（以后放表演）
  for (const [s_, t_, fs, ft] of [[FC.s - 20, FC.t, 1, 0], [-6, cAt(-6).tc + 14, 0, -1]]) {if (!okHere(s_, t_)) continue;
    for (let k = 0; k < 24; k++) {const a = k / 24 * PI * 2, g = new THREE.BoxGeometry(.35, .02, .1); g.rotateY(-a); const [x, z] = P(s_ + Math.cos(a) * 1.8, t_ + Math.sin(a) * 1.8); g.translate(x, y0 + .06, z); add(g, '#f0c419');}
    cyl(s_ - fs * 2.4 + ft * 1.6, t_ - ft * 2.4 - fs * 1.6, .04, .04, y0, 1.2, '#3d4246'); const [x, z] = P(s_, t_); BUSK.push({x, z, y: y0, r: 1.8, yaw: Math.atan2(sx * fs + tx * ft, sz * fs + tz * ft)});}
  // 海边拍照打卡框：栈道上一个大框，背后是海；人站框里、拍的人站在岸上这边
  {const s_ = 20, c = cAt(s_), t_ = c.tc + 4.5; for (const e of [-1.7, 1.7]) box(s_ + e, t_, .25, .25, y0, 3.4, '#ffffff'); box(s_, t_, .25, 3.65, y0 + 3.3, .3, '#ffffff'); box(s_, t_, .25, 3.65, y0, .12, '#ffffff');
    SIGNS.push({s: s_, t: t_ + .14, y: y0 + 3.62, w: 3.4, txt: '厦门 · 海上世界', bg: '#e8733a', face: 1}); solid(s_ - 1.9, s_ - 1.5, t_ - .2, t_ + .2, y0 + 3); solid(s_ + 1.5, s_ + 1.9, t_ - .2, t_ + .2, y0 + 3);
    const [x, z] = P(s_, t_), [cx, cz] = P(s_, t_ + 6); PHOTO.push({x, z, y: y0, yaw: Math.atan2(tx, tz), cam: {x: cx, y: y0 + 1.6, z: cz, lx: x, ly: y0 + 1.6, lz: z}});}
  // 地灯（栈道内侧、广场一圈）、灯串（喷泉顶上往 8 根杆子拉）—— 夜里亮
  for (let s_ = S0 + 4; s_ < S1 - 2; s_ += 6) {const c = cAt(s_); if (s_ > 93 && s_ < 107) continue; const g = new THREE.CylinderGeometry(.14, .14, .05, 10); const [x, z] = P(s_, c.tc + 9.1); g.translate(x, y0 + .06, z); add(g, '#fff1cc', 'lit');}
  for (let k = 0; k < 32; k++) {const a = k / 32 * PI * 2, g = new THREE.CylinderGeometry(.12, .12, .05, 10); const [x, z] = P(FC.s + Math.cos(a) * 20.3, FC.t + Math.sin(a) * 20.3); g.translate(x, y0 + .07, z); add(g, '#fff1cc', 'lit');}
  {const top = W3(FC.s, FC.t, y0 + 4.9); for (let k = 0; k < 8; k++) {const a = k / 8 * PI * 2 + PI / 8, s_ = FC.s + Math.cos(a) * 19, t_ = FC.t + Math.sin(a) * 19; cyl(s_, t_, .07, .09, y0, 4.6, '#3d4246');
    const end = W3(s_, t_, y0 + 4.55), N = 24; let prev = top;
    for (let j = 1; j <= N; j++) {const u = j / N, p = [top[0] + (end[0] - top[0]) * u, top[1] + (end[1] - top[1]) * u - Math.sin(u * PI) * .8, top[2] + (end[2] - top[2]) * u]; beam(prev, p, .012, '#2b2b2b'); prev = p;
      if (j < N && j % 1 === 0) {const g = new THREE.SphereGeometry(.07, 6, 4); g.translate(p[0], p[1] - .1, p[2]); add(g, ['#ffd27a', '#ff8a8a', '#8ad0ff', '#b7ff8a'][j % 4], 'lit');}}}}
  // ===== 6. 招牌（一张贴图集）=====
  {const cw = 512, ch = 96, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch * SIGNS.length; const q = cv.getContext('2d');
    SIGNS.forEach((g, i) => {q.fillStyle = g.bg; q.fillRect(0, i * ch, cw, ch); q.fillStyle = '#ffffff'; q.font = `bold ${g.fit ? Math.min(84, Math.floor(ch * g.w / g.h * .86 / g.txt.length)) : g.big ? 70 : 54}px "Microsoft YaHei","SimHei",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(g.txt, cw / 2, i * ch + ch / 2 + 3);});
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const pos = [], uv = []; SIGNS.forEach((g, i) => {const h = g.h || g.w * ch / cw * 1.1, fc = g.face || -1, v1 = 1 - i / SIGNS.length, v0 = v1 - 1 / SIGNS.length;
      const a = W3(g.s - g.w / 2, g.t, g.y), b = W3(g.s + g.w / 2, g.t, g.y), c = W3(g.s + g.w / 2, g.t, g.y + h), d = W3(g.s - g.w / 2, g.t, g.y + h);
      // 朝 −t（海那边）看：s 增大的方向在左手，所以 u 反过来
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); const ua = g.fit ? .5 - Math.min(.5, ch * g.w / g.h / cw / 2) : 0, ub = 1 - ua;   // fit：招牌宽高比裁格子中间一段，字就大
      if (g.face === 1) uv.push(ua, v0, ub, v0, ub, v1, ua, v0, ub, v1, ua, v1); else uv.push(ub, v0, ua, v0, ua, v1, ub, v0, ua, v1, ub, v1);});   // face 1：从岸上这边看
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .3, roughness: .6, side: THREE.DoubleSide}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'seaworld_signs'; scene.add(me);
    (ctx.onTod = ctx.onTod || []).push(tt => {m.emissiveIntensity = .3 + .8 * (tt.night || 0);});}

  // ===== 7. 合并 =====
  const MESH = {};
  {const mats = {fix: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, side: THREE.DoubleSide}), lit: new THREE.MeshStandardMaterial({vertexColors: true, emissive: '#fff1cc', emissiveIntensity: 0}),
      water: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .05, metalness: .2, transparent: true, opacity: .75}), glass: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .1, metalness: .3, emissive: '#ffe7b0', emissiveIntensity: 0})};
    for (const [k, arr] of Object.entries(GR)) {if (!arr.length) continue; mats[k].userData.noToy = true; const me = new THREE.Mesh(mergeGeometries(arr), mats[k]); me.name = 'seaworld_' + k; me.castShadow = k === 'fix'; me.receiveShadow = true; scene.add(me); MESH[k] = me;}
    (ctx.onTod = ctx.onTod || []).push(tt => {mats.lit.emissiveIntensity = 1.4 * (tt.night || 0); mats.glass.emissiveIntensity = .6 * (tt.night || 0);});}
  // 市集夜里：过道上 4 盏小范围暖色点光（白天强度 0，不增减灯的个数免得重编译）
  {const LTS = []; for (const s_ of [-47, -35, -23, -11]) {const L = new THREE.PointLight('#ffc070', 0, 11, 1.6); L.position.set(...W3(s_, AISLE.t, y0 + 2.6)); L.castShadow = false; scene.add(L); LTS.push(L);}
    (ctx.onTod = ctx.onTod || []).push(tt => {for (const L of LTS) L.intensity = 9 * (tt.night || 0);});}
  // 喷泉水柱（透明，上下起伏）
  const jm = new THREE.MeshStandardMaterial({color: '#cfeefc', transparent: true, opacity: .55, roughness: .1, emissive: '#7fd0ff', emissiveIntensity: .15}); jm.userData.noToy = true;
  const jets = JETS.map(([s, t]) => {const g = new THREE.CylinderGeometry(.06, .14, 1, 8); g.translate(0, .5, 0); const me = new THREE.Mesh(g, jm); const [x, z] = P(s, t); me.position.set(x, y0 + .55, z); scene.add(me); return me;});
  {const g = new THREE.CylinderGeometry(.08, .2, 1, 10); g.translate(0, .5, 0); const me = new THREE.Mesh(g, jm); me.position.set(...W3(FC.s, FC.t, y0 + 4.4)); scene.add(me); jets.push(me);}
  // 摩天轮转盘占位：生图建模的 ferris.glb 到了就不画
  let ghost = null;
  {const has = !classicBay || (ctx.GL && await ctx.GL.loadAsync('../assets/bld/ferris.glb').then(() => true).catch(() => false));
    if (!has && !/noferrisph/.test(location.search)) {const gs = []; const ring = new THREE.TorusGeometry(F.R, .25, 6, 96); gs.push(ring); for (let k = 0; k < 12; k++) {const a = k / 12 * PI * 2, g = new THREE.CylinderGeometry(.12, .12, F.R, 6); g.translate(0, F.R / 2, 0); g.rotateZ(a); gs.push(g);}
      const m = new THREE.MeshStandardMaterial({color: '#dfe6ec', transparent: true, opacity: .55}); m.userData.noToy = true; ghost = new THREE.Mesh(mergeGeometries(gs.map(g => g.index ? g.toNonIndexed() : g).map(g => {for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g;})), m);
      ghost.position.set(...hub); ghost.rotation.y = Math.atan2(sx, sz) - PI / 2; ghost.name = 'ferris_placeholder'; scene.add(ghost);}}

  // ===== 8. 走、挡 =====
  const inB = (b, s, t) => s >= b[0] && s <= b[1] && t >= b[2] && t <= b[3];
  const surfH = (r, s, t) => typeof r[4] === 'function' ? r[4](s, t) : (r[4] === y0 - 1 ? DK : r[4]);
  ctx.surfaces.push((x, z, yNow) => {if (Math.abs(x - O[0]) > 220 || Math.abs(z - O[1]) > 220) return null; const [s, t] = L(x, z); let best = null; for (const r of SURF) if (inB(r, s, t)) {const h = surfH(r, s, t); if (best == null || h > best) best = h;} return best;});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (Math.abs(x - O[0]) > 220 || Math.abs(z - O[1]) > 220) return false; const [s, t] = L(x, z); for (const b of BLK) if (y < b[4] - .7 && s > b[0] - .3 && s < b[1] + .3 && t > b[2] - .3 && t < b[3] + .3) {if (SURF.some(r => inB(r, s, t) && surfH(r, s, t) <= y + .75)) continue; return true;}
    // 海边栏杆（码头口除外）
    const c = cAt(s); if (Math.abs(s - MS) > 2.2 && t < c.tc + .6 && t > c.tc - .2 && y > y0 - .5) return true; return false;});

  // ===== 9. 人：广场上闲逛的、栈道上散步的 =====
  const FK = makeFolk(THREE), hash = n => {const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v);};
  const idle = []; for (let i = 0; i < 14; i++) {const a = hash(i) * PI * 2, r = 8 + hash(i + 3) * 10, [x, z] = P(FC.s + Math.cos(a) * r, FC.t + Math.sin(a) * r); idle.push({x, y: y0, z, ry: hash(i + 7) * PI * 2, v: 700 + i});}
  FK.crowd(scene, idle, 'stand');
  const WK = []; for (let i = 0; i < 18; i++) WK.push({s: S0 + 10 + hash(i + 20) * 240, dir: hash(i + 21) < .5 ? 1 : -1, off: 2 + hash(i + 22) * 5, sp: .9 + hash(i + 23) * .5, bob: hash(i + 24) * 6});
  const WC = FK.crowd(scene, WK.map((w, i) => ({x: 0, y: -50, z: 0, ry: 0, v: 720 + i * 3})), 'stand');
  // 广场人气：摊主、伞下坐着的人、广场和商场门前逛的人（白天多、夜里少）
  const sellers = VEND.map((v, i) => ({x: v.seller[0], y: y0, z: v.seller[1], ry: v.yaw + PI, v: 760 + i}));
  const SELL = sellers.length ? FK.crowd(scene, sellers, 'stand') : null;
  const seated = []; UMB.forEach((u, i) => u.seats.forEach((q, k) => {if ((i * 4 + k) % 3 === 1) return; const [x, z] = P(q.s, q.t), [cx_, cz_] = P(u.s, u.t); seated.push({x, y: y0, z, ry: Math.atan2(cx_ - x, cz_ - z), v: 780 + i * 4 + k});}));
  const SEAT = seated.length ? FK.crowd(scene, seated, 'sit') : null;
  const PW = []; for (let i = 0; i < 28; i++) PW.push(i < 16 ? {kind: 'ring', a: hash(i + 40) * PI * 2, r: 9 + hash(i + 41) * 10, sp: (.6 + hash(i + 42) * .5) * (hash(i + 43) < .5 ? 1 : -1), bob: hash(i + 44) * 6, w: hash(i + 45)}
    : {kind: 'front', s: -120 + hash(i + 46) * 240, dir: hash(i + 47) < .5 ? 1 : -1, sp: .8 + hash(i + 48) * .5, bob: hash(i + 49) * 6, w: hash(i + 45)});
  const PWC = FK.crowd(scene, PW.map((w, i) => ({x: 0, y: -50, z: 0, ry: 0, v: 820 + i * 3})), 'stand');
  // 市集的人（地编 12-10）：摊主、两边看摊的、过道里来回逛的；广场上三三两两站着聊天的
  const mSell = STALL.map((q, i) => {const [x, z] = P(q.s, q.t - q.fd * .35); return {x, y: y0, z, ry: Math.atan2(tx * q.fd, tz * q.fd), v: 900 + i};});
  const mBrowse = []; STALL.forEach((q, i) => {if (i % 4 === 3) return; const [x, z] = P(q.s + (i%2?1:-1)*(1.02+hash(i+60)*.14), q.t + q.fd * 2.25); mBrowse.push({x, y: y0, z, ry: Math.atan2(-tx * q.fd, -tz * q.fd), v: 920 + i});});
  const chat = []; for (let g = 0; g < 4; g++) {const cs = [-2, 4, 58, 72][g], ct = [32, 40, 34, 44][g]; const n = g % 2 ? 3 : 2; for (let k = 0; k < n; k++) {const a = k / n * PI * 2 + g, [x, z] = P(cs + Math.cos(a) * .7, ct + Math.sin(a) * .7), [cx_, cz_] = P(cs, ct); chat.push({x, y: y0, z, ry: Math.atan2(cx_ - x, cz_ - z), v: 940 + g * 3 + k});}}
  const MSELL = FK.crowd(scene, mSell, 'stand'), MBRW = FK.crowd(scene, mBrowse, 'stand'), CHAT = FK.crowd(scene, chat, 'stand');
  const MW = []; for (let i = 0; i < 12; i++) MW.push({s: AISLE.s0 + hash(i + 70) * (AISLE.s1 - AISLE.s0), dt: (hash(i + 71) - .5) * 2.4, dir: hash(i + 72) < .5 ? 1 : -1, sp: .6 + hash(i + 73) * .4, bob: hash(i + 74) * 6, w: hash(i + 75)});
  const MWC = FK.crowd(scene, MW.map((w, i) => ({x: 0, y: -50, z: 0, ry: 0, v: 960 + i * 3})), 'stand');
  const busy = () => {const c = ctx.game && ctx.game.clock ? ctx.game.clock() : 720, m = ((c % 1440) + 1440) % 1440; return m >= 600 && m < 1260 ? 1 : m >= 420 && m < 600 ? .6 : m >= 1260 && m < 1380 ? .35 : .08;};
  let chk = 0;
  let tAll = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = Math.min(dt || 0, .1); tAll += dt; const cam = ctx.camera && ctx.camera.position; if (!cam || Math.abs(cam.x - O[0]) > 700 || Math.abs(cam.z - O[1]) > 700) return;
    jets.forEach((j, i) => {j.scale.y = (i === jets.length - 1 ? 2.2 : 1.6) + Math.sin(tAll * 2.2 + i) * .5;});
    WK.forEach((w, i) => {w.s += w.dir * w.sp * dt; if (w.s > S1 - 6) w.dir = -1; if (w.s < S0 + 6) w.dir = 1; w.bob += dt * 6; const c = cAt(w.s), [x, z] = P(w.s, c.tc + w.off); WC.set(i, x, y0 + .05 + Math.abs(Math.sin(w.bob)) * .04, z, Math.atan2(sx * w.dir, sz * w.dir));});
    chk -= dt; if (chk <= 0) {chk = 1; const b = busy(); for (const w of PW) w.on = w.w < b; const day = b > .3; if (SEAT) for (const im of SEAT.ims) im.visible = day; if (SELL) for (const im of SELL.ims) im.visible = b > .2; for (const im of MSELL.ims) im.visible = b > .2; for (const im of [...MBRW.ims, ...CHAT.ims]) im.visible = b > .3; for (const w of MW) w.on = w.w < b;}
    MW.forEach((w, i) => {if (!w.on) {if (w.shown !== false) {MWC.set(i, 0, -50, 0, 0, .01); w.shown = false;} return;} w.s += w.dir * w.sp * dt; if (w.s > AISLE.s1) w.dir = -1; if (w.s < AISLE.s0) w.dir = 1; w.bob += dt * 6; const [x, z] = P(w.s, AISLE.t + w.dt); MWC.set(i, x, y0 + .05 + Math.abs(Math.sin(w.bob)) * .04, z, Math.atan2(sx * w.dir, sz * w.dir)); w.shown = true;});
    PW.forEach((w, i) => {if (!w.on) {if (w.shown !== false) {PWC.set(i, 0, -50, 0, 0, .01); w.shown = false;} return;} w.bob += dt * 6; let s_, t_, hs, ht;
      if (w.kind === 'ring') {w.a += w.sp * dt / w.r; s_ = FC.s + Math.cos(w.a) * w.r; t_ = FC.t + Math.sin(w.a) * w.r; hs = -Math.sin(w.a) * w.sp; ht = Math.cos(w.a) * w.sp;}
      else {w.s += w.dir * w.sp * dt; if (w.s > 120) w.dir = -1; if (w.s < -120) w.dir = 1; s_ = w.s; t_ = Math.min(cAt(w.s).te - 26, 30); hs = w.dir; ht = 0;}
      const [x, z] = P(s_, t_); PWC.set(i, x, y0 + .05 + Math.abs(Math.sin(w.bob)) * .04, z, Math.atan2(sx * hs + tx * ht, sz * hs + tz * ht)); w.shown = true;});});

  // ===== 10. 点位 =====
  const pt = (s, t, y, fs, ft) => {const [x, z] = P(s, t); return {x, z, y, yaw: Math.atan2(sx * fs + tx * ft, sz * fs + tz * ft)};};
  const out = {
    n: '海上世界', center: pt(FC.s, FC.t + 16, y0, 0, -1), entrance: pt(-100, cAt(-100).te - 25, y0, 1, 0),
    ferris: {hub: {x: hub[0], y: hub[1], z: hub[2]}, axis: [tx, tz], plane: [sx, sz], R: F.R, n: F.n, ghost: !!ghost,
      platform: pt(F.s, F.t + 2.5, y0 + PH, 0, -1), board: pt(F.s, F.t - 1, y0 + PH, 0, -1), ticket: pt(TK.s, TK.t - 3, y0, 0, 1), queue, exit: pt(PL.s1 + 12, PL.t0 + 1.5, y0, 1, 0)},
    fountain: {x: P(FC.s, FC.t)[0], z: P(FC.s, FC.t)[1], y: y0, r: 6.5},
    marina: {pier: pt(MS, mc.tc + 2, y0, 0, -1), berths: BERTHS, deck: DK},
    shops: SHOPS, benches: BENCH, frame: {O, s: [sx, sz], t: [tx, tz]},
    vendors: VEND.map(({seller, ...v}) => v), umbrellas: UMB.map(u => ({x: P(u.s, u.t)[0], z: P(u.s, u.t)[1], y: y0, seats: u.seats.length})), busk: BUSK, photo: PHOTO, market: {stalls: STALL.map(q => ({n: q.n, ...pt(q.s, q.t + q.fd * 2.2, y0, 0, -q.fd)})), aisle: pt(AISLE.s0, AISLE.t, y0, 1, 0)},
  };
  if(!classicBay)promenade(ctx,out.frame,fronts,cAt);
  seasideTables(ctx,out,UMB,STALL,P);
  ctx.places = Object.assign(ctx.places || {}, {seaworld: out});
  if (ctx.spots && !ctx.spots.some(s => s.name === '海上世界')) ctx.spots.push({name: '海上世界', sub: '摩天轮 · 海边步道 · 游艇码头', x: out.entrance.x, z: out.entrance.z, yaw: out.entrance.yaw});
  console.log(`海上世界：商场 3 栋（店面 ${SHOPS.length}）、摩天轮底座 + 站台 + 售票处、喷泉广场、游艇泊位 ${BERTHS.length}、长椅 ${BENCH.length}${ghost ? '、转盘占位' : ''}`);
  return out;
}
