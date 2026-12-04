// ---------- 海上世界（地编 2026-12-05，总策划第三期设计第 3 节：东渡邮轮中心北边的海边商业街区 + 摩天轮）----------
// 按游戏设定做，不照实景（用户：「先不要实景的东西，先改好玩的」）。场地：邮轮中心北边、海岸线和东渡路之间那条绿地（约 90 × 250 米）。
// 坐标系：原点 O，s 沿海岸往北，t 往岸上（东）。南段摩天轮（靠邮轮中心），中间广场喷泉，北段小游艇码头；商场沿东边一排。
// 只做场地和不动的东西：摩天轮的转盘、吊舱归生图建模（assets/bld/ferris.glb，第 2 批）；没到之前画一圈细线占位（到了自动不画）。
// 对外：ctx.places.seaworld = {center, entrance, ferris: {hub, axis, R, n, platform, ticket, queue, exit}, fountain, marina: {pier, berths}, shops, benches, spots}
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=617';

const O = [-1990, -5240], SD = [.16, -.987];
const FERRIS = {s: -42, t: -2, H: 45, R: 40, n: 36};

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
  const inSite = (x, z) => pip(poly, x, z);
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
  flat(poly, y0 + .03, '#e8dfcf');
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
  const SHOPS = [];
  const mall = (s0, s1, floors, wallC, awnC, signs, big, dep = 20) => {const sm = (s0 + s1) / 2, c = cAt(sm), t1 = Math.min(c.te, cAt(s0).te, cAt(s1).te) - 2, t0 = t1 - dep, tm = (t0 + t1) / 2, H = floors * 4.6, d = s1 - s0;
    box(sm, tm, t1 - t0, d, y0, H, wallC); box(sm, tm, t1 - t0 + .6, d + .6, y0 + H, .5, '#f6f4ef'); solid(s0, s1, t0, t1, y0 + H);
    box(sm, t0 - .05, .1, d - 1, y0 + .2, 3.6, '#8fc0d8', 'glass');                                       // 一楼临海一面玻璃
    for (let f = 1; f < floors; f++) box(sm, t0 - .05, .1, d - 2, y0 + f * 4.6 + 1, 2.4, '#9fc8dc', 'glass');
    const n = Math.max(2, Math.floor(d / 9));
    for (let k = 0; k < n; k++) {const s = s0 + (k + .5) * d / n; box(s, t0 - 1.3, 2.6, d / n - 1.4, y0 + 3.8, .12, awnC[k % awnC.length]);   // 雨篷
      const nm = signs[k % signs.length], [x, z] = P(s, t0 - 2.2); SHOPS.push({n: nm, x, z, y: y0, yaw: Math.atan2(tx, tz)}); SIGNS.push({s, t: t0 - .12, y: y0 + 4.3, w: Math.min(5, d / n - 1.6), txt: nm, bg: awnC[k % awnC.length]});}
    for (let k = 0; k < Math.floor(d / 3); k++) box(s0 + 1.5 + k * 3, t0 + .4, .5, .06, y0 + H + .5, .9, '#f2f2ee');   // 屋顶平台栏杆
    if (big) SIGNS.push({s: sm, t: t0 - .15, y: y0 + H - 2.2, w: 14, h: 2.4, txt: big, bg: '#1d5fa8', big: true});};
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
  SIGNS.push({s: TK.s, t: TK.t - 1.66, y: y0 + 2.4, w: 3.8, txt: '摩天轮 售票处', bg: '#c94f3d'});

  // 树池：铺地空着的地方每 14 米试一棵（避开摩天轮、广场、码头、商场前 4 米）
  for (let s = S0 + 6; s < S1 - 4; s += 14) {const c = cAt(s); for (let t = c.tc + 15; t < c.te - 26; t += 14) {
    if (Math.abs(s - F.s) < 26 && t < F.t + 27) continue; if (Math.hypot(s - FC.s, t - FC.t) < 22) continue; if (Math.abs(s - MS) < 10) continue; if (Math.abs(s - 62) < 18 && t < cAt(s).tc + 22) continue;
    cyl(s, t, 1.3, 1.3, y0, .45, '#cfc6b4'); cyl(s, t, 1.15, 1.15, y0 + .4, .06, '#6b5a40'); cyl(s, t, .16, .22, y0 + .45, 3.4, '#8a6a4a'); {const g = new THREE.SphereGeometry(1.9, 10, 7); g.scale(1, .8, 1); const [x, z] = P(s, t); g.translate(x, y0 + 4.6, z); add(g, '#4f9a45');} solid(s - 1.3, s + 1.3, t - 1.3, t + 1.3, y0 + .45);}}
  // ===== 6. 招牌（一张贴图集）=====
  {const cw = 512, ch = 96, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch * SIGNS.length; const q = cv.getContext('2d');
    SIGNS.forEach((g, i) => {q.fillStyle = g.bg; q.fillRect(0, i * ch, cw, ch); q.fillStyle = '#ffffff'; q.font = `bold ${g.big ? 70 : 54}px "Microsoft YaHei","SimHei",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(g.txt, cw / 2, i * ch + ch / 2 + 3);});
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const pos = [], uv = []; SIGNS.forEach((g, i) => {const h = g.h || g.w * ch / cw * 1.1, fc = g.face || -1, v1 = 1 - i / SIGNS.length, v0 = v1 - 1 / SIGNS.length;
      const a = W3(g.s - g.w / 2, g.t, g.y), b = W3(g.s + g.w / 2, g.t, g.y), c = W3(g.s + g.w / 2, g.t, g.y + h), d = W3(g.s - g.w / 2, g.t, g.y + h);
      // 朝 −t（海那边）看：s 增大的方向在左手，所以 u 反过来
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(1, v0, 0, v0, 0, v1, 1, v0, 0, v1, 1, v1);});
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .3, roughness: .6, side: THREE.DoubleSide}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'seaworld_signs'; scene.add(me);
    (ctx.onTod = ctx.onTod || []).push(tt => {m.emissiveIntensity = .3 + .8 * (tt.night || 0);});}

  // ===== 7. 合并 =====
  const MESH = {};
  {const mats = {fix: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, side: THREE.DoubleSide}), lit: new THREE.MeshStandardMaterial({vertexColors: true, emissive: '#fff1cc', emissiveIntensity: 0}),
      water: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .05, metalness: .2, transparent: true, opacity: .75}), glass: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .1, metalness: .3, emissive: '#ffe7b0', emissiveIntensity: 0})};
    for (const [k, arr] of Object.entries(GR)) {if (!arr.length) continue; mats[k].userData.noToy = true; const me = new THREE.Mesh(mergeGeometries(arr), mats[k]); me.name = 'seaworld_' + k; me.castShadow = k === 'fix'; me.receiveShadow = true; scene.add(me); MESH[k] = me;}
    (ctx.onTod = ctx.onTod || []).push(tt => {mats.lit.emissiveIntensity = 1.4 * (tt.night || 0); mats.glass.emissiveIntensity = .6 * (tt.night || 0);});}
  // 喷泉水柱（透明，上下起伏）
  const jm = new THREE.MeshStandardMaterial({color: '#cfeefc', transparent: true, opacity: .55, roughness: .1, emissive: '#7fd0ff', emissiveIntensity: .15}); jm.userData.noToy = true;
  const jets = JETS.map(([s, t]) => {const g = new THREE.CylinderGeometry(.06, .14, 1, 8); g.translate(0, .5, 0); const me = new THREE.Mesh(g, jm); const [x, z] = P(s, t); me.position.set(x, y0 + .55, z); scene.add(me); return me;});
  {const g = new THREE.CylinderGeometry(.08, .2, 1, 10); g.translate(0, .5, 0); const me = new THREE.Mesh(g, jm); me.position.set(...W3(FC.s, FC.t, y0 + 4.4)); scene.add(me); jets.push(me);}
  // 摩天轮转盘占位：生图建模的 ferris.glb 到了就不画
  let ghost = null;
  {const has = ctx.GL ? await ctx.GL.loadAsync('../assets/bld/ferris.glb').then(() => true).catch(() => false) : false;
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
  let tAll = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = Math.min(dt || 0, .1); tAll += dt; const cam = ctx.camera && ctx.camera.position; if (!cam || Math.abs(cam.x - O[0]) > 700 || Math.abs(cam.z - O[1]) > 700) return;
    jets.forEach((j, i) => {j.scale.y = (i === jets.length - 1 ? 2.2 : 1.6) + Math.sin(tAll * 2.2 + i) * .5;});
    WK.forEach((w, i) => {w.s += w.dir * w.sp * dt; if (w.s > S1 - 6) w.dir = -1; if (w.s < S0 + 6) w.dir = 1; w.bob += dt * 6; const c = cAt(w.s), [x, z] = P(w.s, c.tc + w.off); WC.set(i, x, y0 + .05 + Math.abs(Math.sin(w.bob)) * .04, z, Math.atan2(sx * w.dir, sz * w.dir));});});

  // ===== 10. 点位 =====
  const pt = (s, t, y, fs, ft) => {const [x, z] = P(s, t); return {x, z, y, yaw: Math.atan2(sx * fs + tx * ft, sz * fs + tz * ft)};};
  const out = {
    n: '海上世界', center: pt(FC.s, FC.t + 16, y0, 0, -1), entrance: pt(-100, cAt(-100).te - 25, y0, 1, 0),
    ferris: {hub: {x: hub[0], y: hub[1], z: hub[2]}, axis: [tx, tz], plane: [sx, sz], R: F.R, n: F.n, ghost: !!ghost,
      platform: pt(F.s, F.t + 2.5, y0 + PH, 0, -1), board: pt(F.s, F.t - 1, y0 + PH, 0, -1), ticket: pt(TK.s, TK.t - 3, y0, 0, 1), queue, exit: pt(PL.s1 + 12, PL.t0 + 1.5, y0, 1, 0)},
    fountain: {x: P(FC.s, FC.t)[0], z: P(FC.s, FC.t)[1], y: y0, r: 6.5},
    marina: {pier: pt(MS, mc.tc + 2, y0, 0, -1), berths: BERTHS, deck: DK},
    shops: SHOPS, benches: BENCH, frame: {O, s: [sx, sz], t: [tx, tz]},
  };
  ctx.places = Object.assign(ctx.places || {}, {seaworld: out});
  if (ctx.spots && !ctx.spots.some(s => s.name === '海上世界')) ctx.spots.push({name: '海上世界', sub: '摩天轮 · 海边步道 · 游艇码头', x: out.entrance.x, z: out.entrance.z, yaw: out.entrance.yaw});
  console.log(`海上世界：商场 3 栋（店面 ${SHOPS.length}）、摩天轮底座 + 站台 + 售票处、喷泉广场、游艇泊位 ${BERTHS.length}、长椅 ${BENCH.length}${ghost ? '、转盘占位' : ''}`);
  return out;
}
