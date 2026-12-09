// ---------- SM 天桥里面：一期 L2 ↔ 二期 L2，全程室内（生图建模 2026-12-10，总策划「一二期用之前做的廊桥连在一起」）----------
// 外壳：raw/mall_build/b_sm_bridge.py → assets/tripo/out/sm_bridge.glb（桥沿本地 x，净跨 66、宽 6、桥面高 6；两头楼梯塔 12 × 10 × 11，塔两面在桥面高度开了洞）
// 两期外壳也在 L2 开了门洞（b_sm1.py / b_sm2.py 的 cut_box）。人从一期 L2 天桥通道 → 一期外墙门洞 → 东塔（坡道）→ 桥面 → 西塔（坡道）→ 二期外墙门洞 → 二期 L2 天桥通道
// 摆法：smLayout(一期摆法) 算出二期、天桥的摆法（外墙之间正好 90 米 = 桥 66 + 两座塔 12）。两期正式位置等地图扩好再定，接入时用这个函数摆，桥两头自然对上。
// 接口：makeSmBridgeIn(ctx, {a: {x, z, y}, b: {x, z, y}, yb}) —— a、b：两期外墙门洞中心（世界坐标，y = 那一期的 L2 地面），yb：天桥外壳的地面高度
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const SM1_DOOR = [60, 39.2], SM1_DOOR_DIR = [0, 1];               // 一期外壳本地：门洞中心、往外方向（正面 +z）
export const SM2_DOOR = [32.9 + 27.9, 19.0 + 11, Math.PI / 6];           // 二期外壳本地：门洞中心（圆楼 30° 方向外墙）、往外方向角（= sm2_in.js 的 SM2_BRIDGE_DOOR）
export const GAP = 90, TOWER = 12, DECK = 6.0, LV2 = 5.25;

// 外壳本地 → 世界（和 sm_in / sm2_in 的 toW 一样）
const W = (p, a, b) => [p.x + a * Math.cos(p.face) + b * Math.sin(p.face), p.z - a * Math.sin(p.face) + b * Math.cos(p.face)];
const D = (f, a, b) => [a * Math.cos(f) + b * Math.sin(f), -a * Math.sin(f) + b * Math.cos(f)];
// 给一期摆法 {x, z, face}，算二期、天桥外壳的摆法和两个门洞点
export function smLayout(p1) {const A = W(p1, ...SM1_DOOR), n = D(p1.face, 0, 1), B = [A[0] + n[0] * GAP, A[1] + n[1] * GAP];
  const f2 = p1.face + Math.PI / 2 + SM2_DOOR[2];                           // 二期门洞往外的方向 = −n
  const o2 = D(f2, SM2_DOOR[0], SM2_DOOR[1]), p2 = {x: B[0] - o2[0], z: B[1] - o2[1], face: f2};
  const fb = p1.face - Math.PI / 2, M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], off = D(fb, 0, -.4);   // 外壳原点在包围盒底面中心，桥中线在本地 z = −0.4
  return {sm2: p2, bridge: {x: M[0] - off[0], z: M[1] - off[1], face: fb}, a: A, b: B, n};}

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
  // 走路：桥上 / 塔里能站的高度；两边墙挡
  const near = (x, z) => {const [s, t] = sOf(x, z); return s > -.5 && s < L + .5 && Math.abs(t) < HW + 1.2 ? [s, t] : null;};
  (ctx.surfaces = ctx.surfaces || []).push((x, z, y) => {const st = near(x, z); if (!st || Math.abs(st[1]) > HW) return null; const h = yAt(st[0]); return h <= y + .7 ? h : null;});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const st = near(x, z); if (!st) return false; const h = yAt(st[0]); if (y < h - 1.5 || y > h + YC) return false; return Math.abs(st[1]) > HW - .1;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const st = near(x, z); return !!st && y > yAt(st[0]) - 1.5 && y < yAt(st[0]) + YC;});
  console.log(`SM 天桥里面：全长 ${L.toFixed(1)} 米，桥面 ${yd.toFixed(2)}，两头 L2 ${A.y.toFixed(2)} / ${B.y.toFixed(2)}，约 ${Math.round(tris)} 面`);
  return {inner, L, yAt, sOf, tris};
}
