// ---------- SM 天桥里面：一期 L2 ↔ 二期 L2，全程室内（生图建模 2026-12-10，总策划「一二期用之前做的廊桥连在一起」）----------
// 外壳：raw/mall_build/b_sm_bridge.py → assets/tripo/out/sm_bridge.glb（桥沿本地 x，净跨 72.4、宽 6、桥面高 6；两头楼梯塔 12 × 10 × 11，塔两面在桥面高度开了洞）
// 两期外壳也在 L2 开了门洞（b_sm1.py / b_sm2.py 的 cut_box）。人从一期 L2 天桥通道 → 一期西墙门洞 → 东塔（坡道）→ 桥面 → 西塔（坡道）→ 二期蓝楼东墙门洞 → 蓝楼 L2 通道 → 圆楼 L2
// 12-10 第三轮（总策划：按真实位置摆）：三栋都按 OSM 真实轮廓摆好了（SM_REAL，配置表就是这几个数），天桥顺着 world.json 第 407 号步道（真实 SM 天桥）跨嘉禾路；
//   smLayout(一期, 二期) 只按两期各自的摆法算两头门洞和天桥外壳的摆法，不再写死间距和朝向。两头门洞相距 96.4 米时正好对上天桥外壳（净跨 72.4 + 两座塔 24）
// 接口：makeSmBridgeIn(ctx, {a: {x, z, y}, b: {x, z, y}, yb}) —— a、b：两期外墙门洞中心（世界坐标，y = 那一期的 L2 地面），yb：天桥外壳的地面高度
import {finishWalkway} from './finish_link.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const SM1_DOOR = [68, 42.2];                       // 一期外壳本地（新 sm1.glb）：门洞中心（= sm_in.js 的 SM1_BRIDGE.door + (0, SM1_OZ)），正面 +z
export const SM2_DOOR = [64.5, -53.19, 0];                 // 二期外壳本地（新 sm2.glb）：蓝楼东墙门洞中心、往外方向角（度，圆楼本地）（= sm2_in.js 的 SM2_BRIDGE_DOOR）
export const GAP = 96.4, TOWER = 12, DECK = 6.0, LV2 = 5.25;
export const SM_REAL = {                                   // 真实位置（OSM way 539949186 一期西墙、129111266 二期圆楼那段弧和北楼；天桥 = world.json decks 407）
  sm1: {x: 3227.52, z: -6701.57, face: -1.3852},
  sm2: {x: 3050.28, z: -6544.98, face: 0.1856},
  bridge: {x: 3151.15, z: -6618.45, face: -2.956},
};

// 外壳本地 → 世界（和 sm_in / sm2_in 的 toW 一样）
const W = (p, a, b) => [p.x + a * Math.cos(p.face) + b * Math.sin(p.face), p.z - a * Math.sin(p.face) + b * Math.cos(p.face)];
const D = (f, a, b) => [a * Math.cos(f) + b * Math.sin(f), -a * Math.sin(f) + b * Math.cos(f)];
// 按两期各自的摆法 {x, z, face} 算两头门洞（世界）和天桥外壳的摆法；不给二期就用真实位置
export function smLayout(p1 = SM_REAL.sm1, p2 = SM_REAL.sm2) {const A = W(p1, ...SM1_DOOR), B = W(p2, SM2_DOOR[0], SM2_DOOR[1]);
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, fb = Math.atan2(-uz, ux);   // 天桥外壳本地 +x 从一期指向二期
  const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], off = D(fb, 0, -.4);   // 外壳原点在包围盒底面中心，桥中线在本地 z = −0.4
  if (Math.abs(L - GAP) > 1) console.warn(`SM 天桥：两头门洞相距 ${L.toFixed(1)} 米，天桥外壳是 ${GAP} 米，对不上`);
  return {sm2: p2, bridge: {x: M[0] - off[0], z: M[1] - off[1], face: fb}, a: A, b: B, L};}

export function makeSmBridgeIn(ctx, o) {
  const {THREE: T, scene, cv, ctex} = ctx;
  const A = o.a, B = o.b, L = Math.hypot(B.x - A.x, B.z - A.z), nx = (B.x - A.x) / L, nz = (B.z - A.z) / L, tx = -nz, tz = nx, yd = o.yb + DECK;
  const sOf = (x, z) => [(x - A.x) * nx + (z - A.z) * nz, (x - A.x) * tx + (z - A.z) * tz];   // → [沿桥 s, 横向 t]
  const yAt = s => s < TOWER ? A.y + (yd - A.y) * Math.max(0, s) / TOWER : s > L - TOWER ? yd + (B.y - yd) * Math.min(TOWER, s - (L - TOWER)) / TOWER : yd;
  const HW = 2.45, YC = 3.0;   // 通道半宽、净高（桥面以上）
  const MS = (p, env = .35) => {const m = new T.MeshStandardMaterial(Object.assign({side: T.DoubleSide}, p)); m.userData.toy = true; m.envMapIntensity = env; return m;};
  const floorM = MS({color: '#e3e6e6', roughness: .2, metalness: .05, emissive: '#55595c', emissiveIntensity: .45});
  const wallM = MS({color: '#f4f4f2', roughness: .45, emissive: '#8a8c8c', emissiveIntensity: .6}), ceilM = MS({color: '#fbfbfa', roughness: .6, emissive: '#9a9c9c', emissiveIntensity: .7});
  const coveM = MS({color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 2.2}), railM = MS({color: '#dfe3e6', metalness: .5, roughness: .25, emissive: '#3a3c3e', emissiveIntensity: .5});
  const BK = new Map(), put = (m, g) => {(BK.get(m) || BK.set(m, []).get(m)).push(g.index ? g.toNonIndexed() : g);};
  const P = (s, t) => [A.x + nx * s + tx * t, A.z + nz * s + tz * t];
  const q = (m, pts) => {const g = new T.BufferGeometry(), pos = []; for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...pts[i]); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g.computeVertexNormals(); put(m, g);};
  const strip = (s0, s1, t0, t1, yf, m, dy = 0) => {const [a0, a1] = [P(s0, t0), P(s0, t1)], [b0, b1] = [P(s1, t0), P(s1, t1)]; q(m, [[a0[0], yf(s0) + dy, a0[1]], [a1[0], yf(s0) + dy, a1[1]], [b1[0], yf(s1) + dy, b1[1]], [b0[0], yf(s1) + dy, b0[1]]]);};
  const wall = (s0, s1, t, y0f, y1f, m) => {const a = P(s0, t), b = P(s1, t); q(m, [[a[0], y0f(s0), a[1]], [b[0], y0f(s1), b[1]], [b[0], y1f(s1), b[1]], [a[0], y1f(s0), a[1]]]);};
  const segs = [[-.3, TOWER], [TOWER, L - TOWER], [L - TOWER, L + .3]];
  const top = s => yAt(s) + YC;
  for (const [s0, s1] of segs) {const n = s1 - s0 > 20 ? 1 : 6; for (let i = 0; i < n; i++) {const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n;
    strip(a, b, -HW - .2, HW + .2, yAt, floorM, .01); }}
  // 两座塔里：白墙、吊顶、灯带（桥身那段有外壳的玻璃和顶棚）
  for (const [s0, s1] of [segs[0], segs[2]]) {for (let i = 0; i < 6; i++) {const a = s0 + (s1 - s0) * i / 6, b = s0 + (s1 - s0) * (i + 1) / 6;
      for (const t of [-HW - .2, HW + .2]) wall(a, b, t, s => yAt(s), s => Math.max(top(s), yd + YC), wallM);
      strip(a, b, -HW - .2, HW + .2, s => Math.max(top(s), yd + YC), ceilM, -.01); strip(a, b, -.15, .15, s => Math.max(top(s), yd + YC), coveM, -.03);}}
  // 桥身：扶手 + 两条吊顶灯带
  for (const t of [-HW + .05, HW - .05]) {const a = P(TOWER, t), b = P(L - TOWER, t), g = new T.BoxGeometry(.06, .06, L - 2 * TOWER).toNonIndexed(); g.rotateY(Math.atan2(nx, nz)); g.translate((a[0] + b[0]) / 2, yd + .95, (a[1] + b[1]) / 2); put(railM, g);}
  for (const t of [-1.4, 1.4]) strip(TOWER, L - TOWER, t - .05, t + .05, () => yd + YC - .03, coveM);
  // 塔口上方的吊牌（两头各一块：往哪期）
  const sign = (s, face, l1, l2) => {const [c, g] = cv(512, 128); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 46px "Microsoft YaHei","PingFang SC",sans-serif`; g.fillText(l1, 256, 52); g.font = `24px "Microsoft YaHei",sans-serif`; g.fillText(l2, 256, 100);
    const t = ctex(c, false), m = MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55}); const fx = nx * face, fz = nz * face, rx = fz, rz = -fx, [cx, cz] = P(s, 0), y = yAt(s) + YC - .75;
    const g2 = new T.BufferGeometry(), pts = [[cx - rx * 1.8, y, cz - rz * 1.8], [cx + rx * 1.8, y, cz + rz * 1.8], [cx + rx * 1.8, y + .65, cz + rz * 1.8], [cx - rx * 1.8, y + .65, cz - rz * 1.8]], pos = [];
    for (const i of [0, 1, 2, 0, 2, 3]) pos.push(...pts[i]); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2)); g2.computeVertexNormals(); put(m, g2);};
  sign(TOWER - .3, -1, '→ SM新生活广场（二期）', '万达影城 · 红楼美食街'); sign(L - TOWER + .3, 1, '→ SM城市广场（一期）', '沃尔玛 · 地铁乌石浦站');
  const inner = new T.Group(); inner.name = 'sm_bridge_in'; scene.add(inner); let tris = 0;
  for (const [m, arr] of BK) {const g = mergeGeometries(arr); g.computeBoundingSphere(); const mesh = new T.Mesh(g, m); inner.add(mesh); tris += g.attributes.position.count / 3;}
  finishWalkway(inner,P,L,yAt,Math.atan2(-nz,nx),TOWER);
  // 走路：桥上 / 塔里能站的高度；两边墙挡
  const near = (x, z) => {const [s, t] = sOf(x, z); return s > -.5 && s < L + .5 && Math.abs(t) < HW + 1.2 ? [s, t] : null;};
  (ctx.surfaces = ctx.surfaces || []).push((x, z, y) => {const st = near(x, z); if (!st || Math.abs(st[1]) > HW) return null; const h = yAt(st[0]); return h <= y + .7 ? h : null;});
  // 两座塔（12 × 10，实心外壳）：桥下地面一层挡人（12-10 第三轮补）；桥上、塔里的坡道照旧只挡两边墙
  const inTower = (s, t) => Math.abs(t) < 5.05 && ((s > -.05 && s < TOWER + .05) || (s > L - TOWER - .05 && s < L + .05));
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const [s, t] = sOf(x, z), h = yAt(s);
    if (y < h - 1.5) return y > o.yb - 3 && inTower(s, t);
    const st = near(x, z); if (!st || y > h + YC) return false; return Math.abs(st[1]) > HW - .1;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const st = near(x, z); return !!st && y > yAt(st[0]) - 1.5 && y < yAt(st[0]) + YC;});
  // 桥身两侧玻璃：外壳里是 br_clear 材质（b_sm_bridge.py），改成真透明、偏蓝、有反光，站在桥上看得见底下嘉禾路的车（12-10 用户反馈）；外壳可能后加载，找到高、低两档就停
  let clr = 0, cT = 0;
  const clearGlass = () => {scene.traverse(o => {if (!o.isMesh) return; for (const m of [].concat(o.material)) if (m && /^br_clear/.test(m.name) && !m.userData.clear) {
    m.userData.clear = true; m.transparent = true; m.opacity = .25; m.depthWrite = false; m.side = T.DoubleSide; m.map = null; m.color.set('#9cc8ea');
    if ('roughness' in m) {m.roughness = .05; m.metalness = .3; m.envMapIntensity = 1.6;} m.needsUpdate = true; o.renderOrder = 3; clr++;}});};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (clr < 2 && (cT -= dt || 0) <= 0) {cT = 2; clearGlass();}});
  // 两期周边（铺装、绿化、行道树、立牌、落客区……；占地里藏掉城市树和路灯）
  import('./sm_site.js?v=1012').then(m => m.makeSmSite(ctx)).catch(e => console.error('SM 周边', e));
  console.log(`SM 天桥里面：全长 ${L.toFixed(1)} 米，桥面 ${yd.toFixed(2)}，两头 L2 ${A.y.toFixed(2)} / ${B.y.toFixed(2)}，约 ${Math.round(tris)} 面`);
  return {inner, L, yAt, sOf, tris};
}
