// ---------- 新增四座商场共用的室内骨架（生图建模 12-23，任务书 docs/任务书_1223_新增四座商场.md）----------
// 四座（磐基、中华城、宝龙一城、湖里万达）共用：楼层、中庭、扶梯、直梯、铺位划分、下沉花园 / 特色场地、按需加载和拆除。
// 每座只给一份数据（v2/mall_<id>.js 的 DEF），长什么样靠数据和 DEF.style 区分；店里的东西以后放 mall_kit2.js。
//
// 分两半：
//   layout(DEF)：纯数据，不碰 three.js（node 里也能跑，平面图 tools/v2/mall4_plan.mjs、走一遍 tools/v2/check_mall4.mjs 都用它）
//     → 每层的公共走道、铺位多边形（门头那条边、门）、墙段、中庭洞、扶梯、直梯、门、花园，外加一张 0.25 米的能走 / 挡人栅格
//   mountMall(ctx, id, P)：游戏里。外壳（tripo_lm.js）摆好以后调；离中心 250 米内分帧搭（每帧不超过 8 毫秒），离开 400 米拆掉、显存放掉
//     地面、挡人、扶梯带人走、城市碰撞让路（freeZones）这几个钩子一开始就挂上，没搭好时什么都不管（外壳自己的包围盒碰撞挡着）
// 坐标：外壳本地（米），原点 = 外壳底面中心，正门朝 +z；P = {x, z, face, y} 是外壳在世界里的位置（和 tripo_lm.js 的 lod 一样）
// 开关：?oldmalls4 四座全部退回原来的样子（不搭室内）
//
// ---------------- 数据格式（v2/mall_<id>.js 的 DEF；下面的新字段 12-23 为中华城加的，不写就照磐基原样）----------------
// 坐标：本地 (x, z) 米，原点外壳底面中心；rect = [x0, x1, z0, z1]，poly = [[x, z], …]（顺逆时针都行），sec = [内半径, 外半径, 起角, 止角]（圆心 pc，角度从 +z 往 +x 量）
// levels [{n, y, sub}]、top 檐口高、slab 楼板厚、ground 街面那层序号、bbox 外壳包围盒
// frame {face}         本地坐标相对外壳模型转过时：挂到世界用这个 face（覆盖 mountMall 的 P.face）；P.shell 可传外壳 Object3D（删外壳底面用，不传就找 tripo:<id>）
// pits [[cx, cz, 半宽, 半长, a], …]  地形挖洞：逐块挖（a 弧度，x、z 平面里从 +x 往 +z 转）；不写就挖外包矩形
// shell {poly}         外墙内侧多边形，可以凹；写 poly 时不铺街面，外墙外 0.6 米以外的地面、碰撞都归城市；铺位、走道按它裁（铺位凸 → 精确裁；铺位凹 → 顶点都在墙里原样用，不然按外墙凸包裁）
//       {x0, x1, z0, arcR}  后墙 + 两侧 + 前弧（磐基）
// style {floor: ['redbrick', 'tile'], rail: 'baluster'}  地面红砖、镶边花砖；洞口默认宝瓶栏杆（不写：石材地面、玻璃栏板）
// voids [{poly | rect | sec, k, id, name, rail, sky}]  中庭洞口（k = 挖洞的层）。rail：'glass' | 'baluster'（默认 style.rail）
//       sky：最上一层屋面 'glass' 留洞 + 玻璃格栅（外壳玻璃顶）、'skylit' 发光磨砂顶、不写就盖上；sky: 'glass' 的洞口挂金环吊灯
// court {poly, k, floor, name}  露天内院：k 层挖洞（宝瓶栏杆），屋面露天；floor 那层是院子地面（走道里写上才能走）
// public [{id, rect | poly | sec, k, name, clip}]  走道（能走的地方），按 shell 裁
// plots [{id, rect | poly | sec, k, front, back, kind, label, clip}]
//       front 门头边：{x} | {z} | {r} | {a} | {seg: [[x, z], [x, z]]}（斜边；可以只占一条边的一段，其余照旧是隔墙）；back {z | x | seg, win: 1} 背面也是橱窗（玻璃、不开门）
//       kind：'shop'（默认）| 'svc' 服务间（门牌 label）| 'stair' 疏散楼梯（钢门 + 安全出口灯牌）
// shops {'L1:F3': {key, big, in, merge}}  真店（mall_names.js 的键）；own {'L1:F0': [店名, 业态]} 自起店名；其余按 fill 轮业态、自动起名
// openLv ['B1', …] 这些层全开门；ready [key] 单独开门的店
// esc [{k, p, dir, len, lanes, name}]  直线扶梯：k 层上到 k+1，p 下层那头的中线点，dir 'x+' | 'x-' | 'z+' | 'z-' | [nx, nz]，len 总长（含两头 1.3 米平台）
//     [{k, a, r0, len, lanes}]         沿半径（磐基）。lanes [{off 偏中线米数, up 1 往上}]
// lifts [{at, face, hw, cars, title, note}]  直梯厅：at 门线中点，face 门朝哪边（同 dir）；或 {a, r}（磐基）。hw 厅半宽，cars 轿厢沿门线的偏移
// doors [{k, seg | sec, to, name}]  外墙上的门（to: 'out' | 'garden' | 'hotel'）
// cols [{line: [[x, z], [x, z]] | around: 洞口 id / name / 'court', off, step, k, kind, skip}]
//      kind：'arch' 方柱 + 拱券（line 两柱之间、around 每条边两头都有柱）| 'round' 圆柱 | 'baluster' 方柱；skip [[x0, x1]] 这段不立柱（两头各一根，拱跨过去）
//      扶梯口、电梯厅门口（around 的还有店门口）自动让开；柱子在栅格里挡人
// guide [{at, k}]      楼层导览屏（两面屏的立牌，挡人）
// hall [{plot: 'L3:RINK', h}]  跨两层的大厅（冰场）：上一层同一块要写成 voids 洞口（这个洞口不挂楼层吊牌）；这里画冰面（洞口往里 0.5 米）、围板（东边留口）、租鞋台、长凳，不做店里
// core [{rect, k, name}] 不属于商场的实心块；garden {rect, k, stairs} 下沉花园（磐基）；skylight {sec} 整片天窗（磐基）
import {NAMES, shopName, shopKind, inventName} from './mall_names.js?v=1012';
import {catOf, vkit, windowBay, closedDoor, wallProp, SHOP2, PAL, SIG_OF, ITEM_} from './mall_kit2.js?v=1012';
const SIG_LAY = {mk: 1, tb: 2, ea: 0};

const D2R = Math.PI / 180, CELL = .25, R_P = .25;   // 栅格边长；人的半径（墙按这个加厚）

// ================= 几何小工具（纯数学） =================
const area = p => {let s = 0; for (let i = 0; i < p.length; i++) {const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1];} return s / 2;};   // 标准鞋带公式（x、z 当平面坐标）
const ccw = p => (area(p) < 0 ? p.slice().reverse() : p);
export function pip(p, x, z) {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;}
// 楼板的洞：相交或一个套一个的先并成一个（ShapeGeometry 遇到互相压着的洞会切乱，整个洞被盖住）。不相交的原样返回。
// 返回 {holes, islands}；islands = 并完以后洞圈里还剩的实心块（要另外补一片楼板）
export function mergeHoles(list) {
  const area = p => p.reduce((s, a, i) => {const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1];}, 0) / 2;
  const segD = (x, z, a, b) => {const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);};
  const deep = (p, x, z) => pip(p, x, z) && p.every((a, i) => segD(x, z, a, p[(i + 1) % p.length]) > 1e-3);
  const side = (a, b, q) => {const d = (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); return Math.abs(d) < 1e-6 ? 0 : Math.sign(d);};
  const box = list.map(p => [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]);
  const mid = list.map(p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]);
  const hit = (i, j) => {const A = list[i], B = list[j], a = box[i], b = box[j]; if (a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3]) return false;
    if (A.some(q => deep(B, q[0], q[1])) || B.some(q => deep(A, q[0], q[1]))) return true;
    if (deep(A, mid[i][0], mid[i][1]) && deep(B, mid[i][0], mid[i][1])) return true;
    return A.some((p0, k) => {const p1 = A[(k + 1) % A.length]; return B.some((q0, m) => {const q1 = B[(m + 1) % B.length]; return side(p0, p1, q0) * side(p0, p1, q1) < 0 && side(q0, q1, p0) * side(q0, q1, p1) < 0;});});};
  const g = list.map((_, i) => i), root = i => g[i] === i ? i : (g[i] = root(g[i]));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (root(i) !== root(j) && hit(i, j)) g[root(j)] = root(i);
  const groups = new Map(); list.forEach((p, i) => {const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(p);});
  const holes = [], islands = [];
  for (const ps of groups.values()) {
    if (ps.length === 1) {holes.push(ps[0]); continue;}
    // 并集的边界：每条边在所有交点处切开，外侧不落在任何洞里的那些段首尾相接
    const P = [], id = (x, z) => {let i = P.findIndex(q => Math.abs(q[0] - x) < 2e-4 && Math.abs(q[1] - z) < 2e-4); if (i < 0) i = P.push([x, z]) - 1; return i;}, E = new Map();
    for (const A of ps) {const ccw = area(A) > 0;
      A.forEach((a, k) => {const b = A[(k + 1) % A.length], dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < 1e-4) return; const ts = [0, 1];
        for (const B of ps) if (B !== A) B.forEach((c, m) => {const d = B[(m + 1) % B.length], ex = d[0] - c[0], ez = d[1] - c[1], den = dx * ez - dz * ex;
          if (Math.abs(den) > 1e-9) {const t = ((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / den, u = ((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) / den; if (t > 0 && t < 1 && u > -1e-6 && u < 1 + 1e-6) ts.push(t);}
          else if (Math.abs((c[0] - a[0]) * dz - (c[1] - a[1]) * dx) / len < 1e-4) for (const q of [c, d]) {const t = ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / (len * len); if (t > 0 && t < 1) ts.push(t);}});
        ts.sort((x, y) => x - y);
        for (let n = 0; n + 1 < ts.length; n++) {const t0 = ts[n], t1 = ts[n + 1]; if ((t1 - t0) * len < 2e-4) continue; const tm = (t0 + t1) / 2, o = (ccw ? 1 : -1) * 5e-4 / len, x = a[0] + dx * tm + dz * o, z = a[1] + dz * tm - dx * o;
          if (ps.some(B => pip(B, x, z))) continue;
          let i = id(a[0] + dx * t0, a[1] + dz * t0), j = id(a[0] + dx * t1, a[1] + dz * t1); if (!ccw) [i, j] = [j, i]; if (i !== j) E.set(i + '>' + j, [i, j]);}});}
    const from = new Map(); for (const [i, j] of E.values()) {if (!from.has(i)) from.set(i, []); from.get(i).push(j);}
    for (const [s0, outs] of from) while (outs.length) {const loop = [s0]; let at = outs.pop();
      while (at !== s0 && from.get(at) && from.get(at).length) {loop.push(at); at = from.get(at).pop();}
      if (at !== s0 || loop.length < 3) continue; const poly = loop.map(i => P[i]); (area(poly) > 0 ? holes : islands).push(poly);}}
  return {holes, islands};
}
const segD2 = (x, z, a, b) => {const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)), ex = a[0] + t * dx - x, ez = a[1] + t * dz - z; return ex * ex + ez * ez;};
// 半平面裁剪：保留 f(p) >= 0（f 线性）
function clipHalf(poly, f) {const out = []; for (let i = 0; i < poly.length; i++) {const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
  if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) {const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);}} return out;}
// 凸多边形裁剪（Sutherland–Hodgman）：保留在 clip 每条边左侧（area > 0 的多边形内侧）
function clipConvex(poly, clip) {let out = poly; const c = ccw(clip); for (let i = 0; i < c.length && out.length; i++) {const a = c[i], b = c[(i + 1) % c.length]; out = clipHalf(out, p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));} return out;}
// 凸不凸（顶点叉积同号，几乎共线的不算）
const isConvex = p => {let sg = 0; for (let i = 0; i < p.length; i++) {const a = p[i], b = p[(i + 1) % p.length], c = p[(i + 2) % p.length], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(cr) < 1e-6) continue; if (!sg) sg = Math.sign(cr); else if (Math.sign(cr) !== sg) return false;} return true;};
// 去掉重复点、共线点（裁出来的多边形边上不留多余的点，门头边、隔墙才不会被切成两段）
const tidy = p => {let q = p.filter((a, i) => {const b = p[(i + 1) % p.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-4;});
  for (let ch = true; ch && q.length > 3;) {ch = false; for (let i = 0; i < q.length; i++) {const a = q[(i + q.length - 1) % q.length], b = q[i], c = q[(i + 1) % q.length], l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1e-5 * l1 * l2 + 1e-9) {q.splice(i, 1); ch = true; break;}}} return q;};
// 多边形 ∩ 外墙（外墙可以是凹的，生图建模 12-23 中华城）：外墙凸 → 照旧；铺位凸 → 反过来用铺位裁外墙（交集一样）；两个都凹 → 顶点都在墙里就原样，不然按外墙凸包裁
const convexHull = pts => {const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  for (const q of p) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q);} for (const q of p.reverse()) {while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q);} return lo.slice(0, -1).concat(up.slice(0, -1));};
function clipIn(poly, C) {if (poly.length < 3) return [];
  if (isConvex(C)) return clipConvex(poly, C);
  if (isConvex(poly)) return tidy(clipConvex(C, poly));
  if (poly.every(([x, z]) => pip(C, x, z) || C.some((a, i) => segD2(x, z, a, C[(i + 1) % C.length]) < 1e-4))) return poly;
  return tidy(clipConvex(poly, convexHull(C)));}
// 多边形往外（d > 0）/ 往里平移 d 米（斜接，尖角最多伸 3 倍）：中庭地面镶边、柱子沿洞口一圈用
function offsetPoly(p, d) {const P = ccw(p), n = P.length, out = [];
  for (let i = 0; i < n; i++) {const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], n1 = norm2([b[1] - a[1], a[0] - b[0]]), n2 = norm2([c[1] - b[1], b[0] - c[0]]), m = norm2([n1[0] + n2[0], n1[1] + n2[1]]), cs = Math.max(1 / 3, m[0] * n2[0] + m[1] * n2[1]);
    out.push([b[0] + m[0] * d / cs, b[1] + m[1] * d / cs]);} return out;}
const norm2 = v => {const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l];};
const DIRV = {'x+': [1, 0], 'x-': [-1, 0], 'z+': [0, 1], 'z-': [0, -1]}, dirOf = d => typeof d === 'string' ? DIRV[d] : norm2(d);
const SVC = o => o.kind === 'svc' || o.kind === 'stair';   // 服务间、疏散楼梯：不是店

export function makeGeo(D) {
  const [pcx, pcz] = D.pc || [0, 0];
  const polar = (r, a) => [pcx + r * Math.sin(a * D2R), pcz + r * Math.cos(a * D2R)];
  const rOf = (x, z) => Math.hypot(x - pcx, z - pcz), aOf = (x, z) => Math.atan2(x - pcx, z - pcz) / D2R;
  const arc = (r, a0, a1, step = 1.2) => {const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = []; for (let i = 0; i <= n; i++) out.push(polar(r, a0 + (a1 - a0) * i / n)); return out;};
  const S = D.shell;
  // 外墙内侧：shell.poly（任意多边形，可以凹）；没写就是 后墙 + 两侧 + 前弧（凸，磐基）
  const shellPoly = S.poly ? ccw(S.poly) : (() => {const zA = x => pcz + Math.sqrt(S.arcR * S.arcR - x * x); const a0 = aOf(S.x0, zA(S.x0)), a1 = aOf(S.x1, zA(S.x1));
    return ccw([[S.x0, S.z0], [S.x1, S.z0], ...arc(S.arcR, a1, a0)]);})();
  const disk = r => ccw(arc(r, 0, 360, 3).slice(0, -1));
  // 形状 → 多边形
  function shape(s) {
    if (s.sec) {const [r0, r1, a0, a1] = s.sec;
      if (!s.cap) return ccw([...arc(r1, a0, a1), ...arc(r0, a1, a0)]);
      const rm = (r0 + r1) / 2, h = (r1 - r0) / 2, da = h / rm / D2R, A0 = a0 + da, A1 = a1 - da, cap = (a, sgn) => {const [cx, cz] = polar(rm, a), ux = Math.sin(a * D2R), uz = Math.cos(a * D2R), tx = Math.cos(a * D2R), tz = -Math.sin(a * D2R), out = [];
        for (let i = 1; i < 12; i++) {const t = Math.PI * i / 12, c = Math.cos(t), sn = Math.sin(t); out.push([cx + ux * h * c * sgn + tx * h * sn * sgn, cz + uz * h * c * sgn + tz * h * sn * sgn]);} return out;};
      return ccw([...arc(r1, A0, A1), ...cap(A1, 1), ...arc(r0, A1, A0), ...cap(A0, -1)]);}
    if (s.rect) {const [x0, x1, z0, z1] = s.rect; return ccw([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);}
    if (s.poly) return ccw(s.poly);
    return [];
  }
  // 裁剪：先 shell，再 clip 里每一条（disk 半径内、x0/x1/z0/z1 半平面）
  const clipS = p => S.poly ? clipIn(p, shellPoly) : clipConvex(p, shellPoly);
  function clipped(s, withShell = true) {let p = shape(s); if (withShell) p = clipS(p);
    for (const c of s.clip || []) {if (c.disk) p = clipConvex(p, disk(c.disk)); if (c.x0 !== undefined) p = clipHalf(p, q => q[0] - c.x0); if (c.x1 !== undefined) p = clipHalf(p, q => c.x1 - q[0]);
      if (c.z0 !== undefined) p = clipHalf(p, q => q[1] - c.z0); if (c.z1 !== undefined) p = clipHalf(p, q => c.z1 - q[1]);}
    return p.length >= 3 && Math.abs(area(p)) > .5 ? ccw(p) : null;}
  return {polar, rOf, aOf, arc, shellPoly, shape, clipped, disk, clipS, hole: h => {const q = clipS(h); return q.length >= 3 ? q : null;}};
}

// ================= layout：纯数据 =================
export function layout(D, opt = {}) {
  const G = makeGeo(D), LV = D.levels.map(l => l.y), NL = LV.length;
  const has = (o, k) => !o.k || o.k.includes(k);
  const L = {D, G, LV, NL, levels: []};
  // 扶梯：本地点、方向
  // 扶梯：直线（p 起点 + dir 方向，中华城）或沿半径（a 角、r0 起，磐基）；t 轴 = u 转 −90°
  L.esc = (D.esc || []).map((e, i) => {const [bx, bz] = e.p || G.polar(e.r0, e.a), [ux, uz] = e.p ? dirOf(e.dir) : [Math.sin(e.a * D2R), Math.cos(e.a * D2R)], tx = uz, tz = -ux;
    const half = Math.max(...e.lanes.map(l => Math.abs(l.off))) + .75, land = 1.3;
    const pt = (s, t) => [bx + ux * s + tx * t, bz + uz * s + tz * t], loc = (x, z) => [(x - bx) * ux + (z - bz) * uz, (x - bx) * tx + (z - bz) * tz];
    const ramp = s => (s <= land ? LV[e.k] : s >= e.len - land ? LV[e.k + 1] : LV[e.k] + (LV[e.k + 1] - LV[e.k]) * (s - land) / (e.len - 2 * land));
    return {...e, id: 'E' + i, bx, bz, ux, uz, tx, tz, half, land, pt, loc, ramp, poly: [pt(0, -half), pt(e.len, -half), pt(e.len, half), pt(0, half)], well: [pt(-.3, -half - .1), pt(e.len - land, -half - .1), pt(e.len - land, half + .1), pt(-.3, half + .1)]};});
  // 直梯厅：门线中点 (hx, hz)、n 朝电梯厅外（开门那面）、t 沿门线；at + face（中华城）或 r + a（磐基）
  L.lifts = (D.lifts || []).map(lf => {const [hx, hz] = lf.at || G.polar(lf.r, lf.a), [nx, nz] = lf.at ? dirOf(lf.face) : [Math.sin(lf.a * D2R), Math.cos(lf.a * D2R)]; return {...lf, hx, hz, nx, nz, tx: nz, tz: -nx};});
  // 门（本地线段）
  L.doors = (D.doors || []).map(d => {const seg = d.seg || (() => {const [r, , a0, a1] = d.sec; return [G.polar(r, a0), G.polar(r, a1)];})(); return {...d, seg};});
  // 花园
  if (D.garden) {const g = D.garden; L.garden = {...g, poly: G.shape(g), stairs: (g.stairs || []).map(s => ({...s, poly: G.shape(s)}))};}
  // 每层
  let fillI = 0; const used = new Set(Object.keys(NAMES[D.id] || {}).map(k => shopName(D.id, k))); for (const v of Object.values(D.own || {})) used.add(v[0]);
  // 洞口：中庭（voids）+ 露天内院（court 在它的 k 层是洞口；court.floor 那层是院子地面、头顶露天）
  const VOIDS = [...(D.voids || []), ...(D.court ? [{...D.court, id: D.court.id || 'court', sky: 'open', court: true}] : [])];
  const HALL = {}; for (const h of D.hall || []) HALL[h.plot] = h;   // 跨两层的大厅（冰场）：铺位 lk → {h 净高, open 上面哪几层是洞口}
  for (let k = 0; k < NL; k++) {
    const lv = {k, y: LV[k], name: D.levels[k].n, public: [], plots: [], voids: [], cores: [], walls: []};
    for (const p of D.public) if (has(p, k)) {const poly = G.clipped(p); if (poly) lv.public.push({id: p.id, name: p.name, poly});}
    lv.vdefs = []; for (const v of VOIDS) if (has(v, k)) {lv.voids.push(G.shape(v)); lv.vdefs.push(v);}
    for (const c of D.core || []) if (has(c, k)) lv.cores.push({name: c.name, poly: G.shape(c)});
    // 铺位
    const byId = {};
    for (const p of D.plots) {if (!has(p, k)) continue; const poly = G.clipped(p); if (!poly) continue;
      const o = {id: p.id, key: k + ':' + p.id, lk: D.levels[k].n + ':' + p.id, k, poly, front: p.front, kind: p.kind || 'shop', label: p.label, sub: [p.id]}; if (p.back) o.back = p.back; if (HALL[o.lk]) o.hall = HALL[o.lk]; byId[p.id] = o; lv.plots.push(o);}
    // 合并成一家店（大店）：被合并的铺位并进主铺位
    for (const o of lv.plots) {const sp = D.shops[o.lk]; if (!sp) continue; o.shop = sp; for (const m of sp.merge || []) {const q = byId[m]; if (q && !q.into) {q.into = o; o.sub.push(m);}}}
    lv.plots = lv.plots.filter(o => {if (o.into) {o.into.parts = (o.into.parts || [o.into]).concat([o]); return false;} return true;});
    for (const o of lv.plots) {o.parts = o.parts || [o];
      if (SVC(o)) {o.name = o.label || (o.kind === 'stair' ? '疏散楼梯' : '服务'); continue;}
      if (o.shop) {o.name = shopName(D.id, o.shop.key) || o.shop.key; o.type = shopKind(D.id, o.shop.key); o.big = !!o.shop.big; o.enter = !!(o.shop.in || o.shop.big); o.real = true;}
      else {const ow = D.own && D.own[o.lk]; if (ow) {o.name = ow[0]; o.type = ow[1]; o.ownName = true;} else {const f = D.fill[k] || D.fill[0]; o.type = f[fillI++ % f.length];} o.real = false;}   // own：自起的店名 + 业态（中华城）
      o.cat = catOf(o.type); o.open = !!(D.openOwn && o.ownName) || !!(o.shop && (D.ready || []).includes(o.shop.key)) || (D.openLv || []).includes(D.levels[k].n);}
    for (const o of lv.plots) if (!SVC(o) && !o.real && !o.ownName) o.name = inventName(D.id + o.lk, o.cat, used);
    // 门头边：每个部分多边形里落在 front 上的边
    const onFront = (f, a, b) => {const m = (fn, v) => Math.abs(fn(a) - v) < .08 && Math.abs(fn(b) - v) < .08;
      if (f.r !== undefined) return m(q => G.rOf(q[0], q[1]), f.r); if (f.a !== undefined) return m(q => G.aOf(q[0], q[1]), f.a);
      if (f.x !== undefined) return m(q => q[0], f.x); if (f.z !== undefined) return m(q => q[1], f.z);
      if (f.seg) return segD2(a[0], a[1], f.seg[0], f.seg[1]) < .0064 && segD2(b[0], b[1], f.seg[0], f.seg[1]) < .0064;   // 斜边门头：两端都在这段线上
      return false;};
    // 斜边门头只占一条边的一段：把这条边切成 隔墙 / 门头 / 隔墙
    const splitSeg = (f, a, b) => {if (!f || !f.seg) return null; const [s0, s1] = f.seg; if (segD2(s0[0], s0[1], a, b) >= .0064 || segD2(s1[0], s1[1], a, b) >= .0064) return null;
      const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz, t = q => ((q[0] - a[0]) * dx + (q[1] - a[1]) * dz) / L2; let t0 = t(s0), t1 = t(s1); if (t0 > t1) [t0, t1] = [t1, t0];
      t0 = Math.max(0, t0); t1 = Math.min(1, t1); if (t1 - t0 < .01 || (t0 < .002 && t1 > .998)) return null; const P = u => [a[0] + dx * u, a[1] + dz * u];
      return [[a, P(t0), 0], [P(t0), P(t1), 1], [P(t1), b, 0]].filter(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]) > .02);};
    for (const o of lv.plots) {o.fronts = []; o.sides = []; o.backs = []; const F2 = [];   // F2：第二条门头线（front.also，两头开门的店）
      for (const part of o.parts) {const P = part.poly, f = part.front || o.front, bk = part.back || o.back;
        for (let i = 0; i < P.length; i++) {const a = P[i], b = P[(i + 1) % P.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .02) continue;
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          // 合并店内部的隔墙不要：中点落在同一家店别的部分的边上
          const inner = o.parts.some(q => q !== part && q.poly.some((c, j) => segD2(mid[0], mid[1], c, q.poly[(j + 1) % q.poly.length]) < .01));
          if (inner) continue;
          const sp = splitSeg(f, a, b); if (sp) {for (const [p, q, isF] of sp) (isF ? o.fronts : o.sides).push([p, q]); continue;}
          if (f && f.also && onFront(f.also, a, b)) F2.push([a, b]); else if (f && onFront(f, a, b)) o.fronts.push([a, b]); else {o.sides.push([a, b]); if (bk && bk.win && onFront(bk, a, b)) o.backs.push(o.sides[o.sides.length - 1]);}}}   // backs：背面也是橱窗（还在 sides 里，挡人照旧，画成玻璃）
      // 门：最长那段门头边的中点；大店两扇
      const fl = o.fronts.map(s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1])), tot = fl.reduce((s, v) => s + v, 0);
      o.frontLen = tot; o.doors = [];
      const at = t => {let acc = 0; for (let i = 0; i < o.fronts.length; i++) {if (acc + fl[i] >= t) {const [a, b] = o.fronts[i], u = (t - acc) / fl[i]; return {x: a[0] + u * (b[0] - a[0]), z: a[1] + u * (b[1] - a[1]), seg: i};} acc += fl[i];} return null;};
      if (tot > 1.5 && !SVC(o)) {const w = o.big ? 4 : tot < 6 ? 1.8 : 2.4; for (const t of o.big && tot > 16 ? [tot * .3, tot * .7] : [tot / 2]) {const d = at(t); if (d) o.doors.push({...d, w});}}
      if (SVC(o) && tot > 1.5) {const d = at(tot / 2); if (d) o.doors.push({...d, w: o.kind === 'stair' ? Math.min(tot - .6, 1.6) : Math.min(tot - .6, 6.2)});}
      if (D.midDoor && D.midDoor.includes(o.name) && o.doors.length) {const {w} = shopFrame(o); o.doors = [{...o.doors[0], x: w.mx, z: w.mz}];}   // 门头线段不按顺序连着的铺位：门开在正中
      if (F2.length) {o.main = o.fronts.slice(); for (const q of F2) {o.fronts.push(q); o.frontLen += Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); o.doors.push({x: (q[0][0] + q[1][0]) / 2, z: (q[0][1] + q[1][1]) / 2, seg: o.fronts.length - 1, w: 2.4});}}
      const c = o.parts[0].poly.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]); o.c = [c[0] / o.parts[0].poly.length, c[1] / o.parts[0].poly.length];}
    L.levels.push(lv);
  }
  // 通用店内的样子（mall_kit2.js 的 gen）：同层同业态的店按绕中庭的角度排，第 i 家用布局 i%3、配色 (i+i/3)%3，挨着的两家布局、配色都不一样；三家招牌店单独一套
  for (const lv of L.levels) {const ps = lv.plots.filter(o => o.c && !SVC(o)); if (!ps.length) continue; const cx = ps.reduce((s, o) => s + o.c[0], 0) / ps.length, cz = ps.reduce((s, o) => s + o.c[1], 0) / ps.length, by = {};
    for (const o of ps) {const g = o.cat === 'wear' ? 'wear:' + o.type : o.cat; (by[g] = by[g] || []).push(o);}   // 服装按女装、男装……分开排，同类几家布局、配色各不同
    for (const k in by) {const arr = by[k].sort((a, b) => Math.atan2(a.c[1] - cz, a.c[0] - cx) - Math.atan2(b.c[1] - cz, b.c[0] - cx)); let prev = -1, last = -1, n = 0; const used = [0, 0, 0];
      for (const o of arr) if (SIG_OF[o.name]) used[SIG_LAY[SIG_OF[o.name]]]++;   // 招牌店占的布局先记上，普通店尽量用别的
      arr.forEach((o, i) => {const sg = SIG_OF[o.name]; if (sg) {o.look = {sig: sg, lay: SIG_LAY[sg], pal: 0}; prev = SIG_LAY[sg]; return;}
        const nx = arr[i + 1] && SIG_OF[arr[i + 1].name], nl = nx ? SIG_LAY[nx] : -1, st = n % 3;
        const lay = [st, (st + 1) % 3, (st + 2) % 3].filter(l => l !== prev && l !== nl).sort((a, b) => used[a] - used[b] || (a === last) - (b === last))[0] ?? st;   // 用得最少的布局，且和两边挨着的不同
        o.look = {lay, pal: (n + Math.floor(n / 3)) % 3}; used[lay]++; prev = last = lay; n++;});}}
  // 外墙段（每层）：外墙内侧多边形的边，门的地方留口（门是外墙上的一段）
  const SP = G.shellPoly;
  for (const lv of L.levels) {lv.shellWalls = [];
    for (let i = 0; i < SP.length; i++) {let segs = [[SP[i], SP[(i + 1) % SP.length]]];
      for (const d of L.doors) if (d.k === lv.k) segs = segs.flatMap(s => cut(s, d.seg));
      lv.shellWalls.push(...segs);}}
  // 公共走道和铺位之间、铺位之间的墙：铺位 sides（实墙）+ fronts 减门（玻璃门头）
  for (const lv of L.levels) for (const o of lv.plots) {o.glass = []; for (const f of o.fronts) {let segs = [f]; for (const d of o.doors) segs = segs.flatMap(s => cutAt(s, d)); o.glass.push(...segs);}}
  // 柱子、拱券、导览屏（DEF.cols、DEF.guide，中华城）：位置在这里算好，栅格挡人、搭的时候照着画
  //   line 两点之间每 step 一根（skip 里的 x 段不立柱、段两头各立一根，拱券跨过去）；around 某个洞口（voids 的 id / name，或 'court'）往外 off 米一圈
  //   kind：arch 方柱 + 拱券（每条边两头都有柱）、round 圆柱、baluster 方柱（楼上栏杆边）；扶梯口、电梯厅门口、店门口让开
  const VBY = id => VOIDS.find(v => v.id === id || v.name === id);
  for (const lv of L.levels) {const k = lv.k; lv.posts = []; lv.arches = [];
    const nearEsc = (x, z, m = 0) => L.esc.some(e => {if (e.k !== k && e.k + 1 !== k) return false; const [s1, t1] = e.loc(x, z); return s1 > -2.2 - m && s1 < e.len + 2.2 + m && Math.abs(t1) < e.half + .6 + m;}) || L.lifts.some(lf => Math.hypot(x - lf.hx - lf.nx * 1.4, z - lf.hz - lf.nz * 1.4) < lf.hw + 1.2 + m);
    const nearDoor = (x, z) => lv.plots.some(o => o.doors.some(d => Math.hypot(d.x - x, d.z - z) < d.w / 2 + .9)) || L.doors.some(d => d.k === k && segD2(x, z, d.seg[0], d.seg[1]) < 1.4);
    for (const c of D.cols || []) {if (!has(c, k)) continue; const kind = c.kind || 'round', r = kind === 'round' ? .35 : kind === 'baluster' ? .22 : .32;
      if (c.line) {const [a, b] = c.line, len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, n = Math.max(1, Math.round(len / c.step)), ax = Math.abs(tx) >= Math.abs(tz) ? 0 : 1;
        const at = t => [a[0] + tx * t, a[1] + tz * t], inSkip = q => (c.skip || []).some(([u0, u1]) => q[ax] > Math.min(u0, u1) + .05 && q[ax] < Math.max(u0, u1) - .05);
        let ts = []; for (let i = 0; i <= n; i++) ts.push(len * i / n);
        const bnd = []; for (const [u0, u1] of c.skip || []) for (const u of [u0, u1]) {const t = Math.abs(ax ? tz : tx) > 1e-6 ? (u - a[ax]) / (ax ? tz : tx) : -1; if (t > .3 && t < len - .3) bnd.push(t);}
        ts = ts.filter(t => !inSkip(at(t)) && !bnd.some(u => Math.abs(u - t) < c.step * .45)).concat(bnd).sort((p, q) => p - q);
        const row = []; for (const t of ts) {const [x, z] = at(t); if (nearEsc(x, z)) {row.push(null); continue;} const q = {kind, x, z, r, tx, tz}; lv.posts.push(q); row.push(q);}
        if (kind === 'arch') for (let i = 0; i + 1 < row.length; i++) if (row[i] && row[i + 1]) lv.arches.push({a: row[i], b: row[i + 1], tx, tz});}
      else if (c.around) {const v = c.around === 'court' ? D.court : VBY(c.around); if (!v) continue; const P0 = ccw(G.shape(v)), P = c.off ? offsetPoly(P0, c.off) : P0;
        if (kind === 'arch') for (let i = 0; i < P.length; i++) {const a = P[i], b = P[(i + 1) % P.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 1) continue; const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, n = Math.max(1, Math.round(len / c.step)); let prev = null;
          for (let j = 0; j <= n; j++) {const x = a[0] + tx * len * j / n, z = a[1] + tz * len * j / n; if (nearEsc(x, z) || nearDoor(x, z)) {prev = null; continue;}
            let q = lv.posts.find(p2 => Math.hypot(p2.x - x, p2.z - z) < .3); if (!q) {q = {kind, x, z, r, tx, tz}; lv.posts.push(q);} if (prev) lv.arches.push({a: prev, b: q, tx, tz}); prev = q;}}
        else {let per = 0; const segs = P.map((a, i) => {const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); per += l; return {a, b, l};}), n = Math.max(3, Math.round(per / c.step));
          for (let j = 0; j < n; j++) {let t = per * j / n; for (const sg of segs) {if (t > sg.l) {t -= sg.l; continue;} const x = sg.a[0] + (sg.b[0] - sg.a[0]) * t / sg.l, z = sg.a[1] + (sg.b[1] - sg.a[1]) * t / sg.l; if (!nearEsc(x, z) && !nearDoor(x, z)) lv.posts.push({kind, x, z, r, tx: (sg.b[0] - sg.a[0]) / sg.l, tz: (sg.b[1] - sg.a[1]) / sg.l}); break;}}}}}
    for (const g of D.guide || []) if (has(g, k)) lv.posts.push({kind: 'guide', x: g.at[0], z: g.at[1], r: .5, tx: 1, tz: 0});}
  if (opt.raster !== false) {const g = rasterGen(L); let r; do {r = g.next();} while (!r.done); L.raster = r.value;}
  return L;
}
// 把线段 s 上和门线段 d 重合的那段挖掉（门在墙线上）
function cut(s, d) {const [a, b] = s, dx = b[0] - a[0], dz = b[1] - a[1], LL = Math.hypot(dx, dz); if (LL < 1e-6) return [];
  const proj = p => ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / LL, off = p => Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / LL;
  if (off(d[0]) > .6 || off(d[1]) > .6) {   // 门在弧墙上：门两端离这一小段直线都近才算
    const mid = [(d[0][0] + d[1][0]) / 2, (d[0][1] + d[1][1]) / 2], tm = proj(mid), dl = Math.hypot(d[1][0] - d[0][0], d[1][1] - d[0][1]) / 2;
    if (off(mid) > .6) return [s]; return splitT(s, tm - dl, tm + dl, LL);}
  let t0 = proj(d[0]), t1 = proj(d[1]); if (t0 > t1) [t0, t1] = [t1, t0]; return splitT(s, t0, t1, LL);}
function splitT(s, t0, t1, LL) {const [a, b] = s, P = t => [a[0] + (b[0] - a[0]) * t / LL, a[1] + (b[1] - a[1]) * t / LL]; if (t1 <= 0 || t0 >= LL) return [s]; const out = []; if (t0 > .05) out.push([a, P(t0)]); if (t1 < LL - .05) out.push([P(t1), b]); return out;}
function cutAt(s, d) {const [a, b] = s, LL = Math.hypot(b[0] - a[0], b[1] - a[1]); if (LL < 1e-6) return []; if (segD2(d.x, d.z, a, b) > .01) return [s]; const t = Math.hypot(d.x - a[0], d.z - a[1]); return splitT(s, t - d.w / 2, t + d.w / 2, LL);}

// ================= 栅格：每层 0.25 米一格；1 = 有楼板，2 = 挡人，4 = 室内（外壳里） =================
// 能走 = 在公共走道里（或能进的店里），不在中庭洞、核心筒、扶梯井里；墙按人的半径加厚
function* rasterGen(L) {
  const D = L.D, B = D.bbox, gx1 = Math.max(B.x1, L.garden ? L.garden.poly.reduce((m, p) => Math.max(m, p[0]), -1e9) + 1 : -1e9), gx0 = Math.min(B.x0, L.garden ? L.garden.poly.reduce((m, p) => Math.min(m, p[0]), 1e9) - 1 : 1e9);
  const gz0 = Math.min(B.z0, L.garden ? L.garden.poly.reduce((m, p) => Math.min(m, p[1]), 1e9) - 1 : 1e9), gz1 = Math.max(B.z1, L.garden ? L.garden.poly.reduce((m, p) => Math.max(m, p[1]), -1e9) + 1 : -1e9);
  const W = Math.ceil((gx1 - gx0) / CELL), H = Math.ceil((gz1 - gz0) / CELL), R = {x0: gx0, z0: gz0, W, H, lv: []};
  const fill = function* (a, poly, f, mode = 'or') {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);}
    const i0 = Math.max(0, Math.floor((x0 - gx0) / CELL)), i1 = Math.min(W - 1, Math.ceil((x1 - gx0) / CELL)), j0 = Math.max(0, Math.floor((z0 - gz0) / CELL)), j1 = Math.min(H - 1, Math.ceil((z1 - gz0) / CELL));
    // 扫描线：每行先算和各条边的交点，排好序成对填（和 pip 的奇偶规则一样，格子中心判断）
    const xs = [], n = poly.length;
    for (let j = j0; j <= j1; j++) {const z = gz0 + (j + .5) * CELL; xs.length = 0;
      for (let p = 0, q = n - 1; p < n; q = p++) {const [xp, zp] = poly[p], [xq, zq] = poly[q]; if ((zp > z) !== (zq > z)) xs.push((xq - xp) * (z - zp) / (zq - zp) + xp);}
      xs.sort((u, v) => u - v);
      for (let s = 0; s + 1 < xs.length; s += 2) {const ia = Math.max(i0, Math.ceil((xs[s] - gx0) / CELL - .5)), ib = Math.min(i1, Math.ceil((xs[s + 1] - gx0) / CELL - .5) - 1);
        for (let i = ia; i <= ib; i++) {const q = j * W + i; if (mode === 'or') a[q] |= f; else a[q] &= ~f;}}
      if ((j & 31) === 31) yield;}};
  const line = function* (a, s, r, f) {const [p, q] = s, x0 = Math.min(p[0], q[0]) - r, x1 = Math.max(p[0], q[0]) + r, z0 = Math.min(p[1], q[1]) - r, z1 = Math.max(p[1], q[1]) + r;
    const i0 = Math.max(0, Math.floor((x0 - gx0) / CELL)), i1 = Math.min(W - 1, Math.ceil((x1 - gx0) / CELL)), j0 = Math.max(0, Math.floor((z0 - gz0) / CELL)), j1 = Math.min(H - 1, Math.ceil((z1 - gz0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {const x = gx0 + (i + .5) * CELL, z = gz0 + (j + .5) * CELL; if (segD2(x, z, p, q) < r * r) a[j * W + i] |= f;} yield;};
  const SP = L.G.shellPoly;
  for (const lv of L.levels) {const a = new Uint8Array(W * H), walk = new Uint8Array(W * H);
    yield* fill(a, SP, 1 | 4);
    // 街面那层：外墙外、包围盒里也算楼板（门口雨棚下的地面），不算室内
    if (lv.k === D.ground && !D.shell.poly) yield* fill(a, [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]], 1);
    if (lv.k === D.ground && D.shell.poly) for (let i = 0; i < SP.length; i++) {const p = SP[i], q = SP[(i + 1) % SP.length];   // 斜多边形外壳（中华城）：只有外墙外 0.6 米以内算商场的地面，再远交给城市
      const i0 = Math.max(0, Math.floor((Math.min(p[0], q[0]) - .6 - R.x0) / .25)), i1 = Math.min(W - 1, Math.ceil((Math.max(p[0], q[0]) + .6 - R.x0) / .25)), j0 = Math.max(0, Math.floor((Math.min(p[1], q[1]) - .6 - R.z0) / .25)), j1 = Math.min(H - 1, Math.ceil((Math.max(p[1], q[1]) + .6 - R.z0) / .25));
      for (let j = j0; j <= j1; j++) for (let ii = i0; ii <= i1; ii++) if (segD2(R.x0 + (ii + .5) * .25, R.z0 + (j + .5) * .25, p, q) < .36) a[j * W + ii] |= 1;
      yield;}
    if (L.garden && L.garden.k === lv.k) yield* fill(a, L.garden.poly, 1);
    for (const v of lv.voids) yield* fill(a, v, 1, 'and');
    for (const e of L.esc) if (e.k + 1 === lv.k) yield* fill(a, e.well, 1, 'and');
    // 能走：公共走道、门厅、能进的店（第一次交：店都还关着门，只有走道能走）
    for (const p of lv.public) yield* fill(walk, p.poly, 1);
    if (L.garden && L.garden.k === lv.k) yield* fill(walk, L.garden.poly, 1);
    if (lv.k === D.ground) {const SPo = SP; for (let q = 0; q < W * H; q++) if ((a[q] & 1) && !(a[q] & 4)) walk[q] = 1;}   // 外墙外的雨棚地面
    for (const o of lv.plots) if (o.open) for (const part of o.parts) yield* fill(walk, part.poly, 1);
    const pit = L.garden && L.garden.k === lv.k;   // 下沉花园那层：坑外全是土，不是走道的都挡
    for (let q = 0; q < W * H; q++) if (!walk[q] && ((a[q] & 4) || pit)) a[q] |= 2;   // 外壳里不是走道的地方挡人
    for (const v of lv.voids) {yield* fill(a, v, 2); for (let i = 0; i < v.length; i++) yield* line(a, [v[i], v[(i + 1) % v.length]], .45, 2);}
    for (const c of lv.cores) yield* fill(a, c.poly, 2);
    for (const q of lv.posts || []) {const h = q.r + R_P; yield* fill(a, [[q.x - h, q.z - h], [q.x + h, q.z - h], [q.x + h, q.z + h], [q.x - h, q.z + h]], 2);}
    for (const s of lv.shellWalls) yield* line(a, s, .15 + R_P, 2);
    for (const o of lv.plots) if (o.open) {for (const s of o.sides) yield* line(a, s, .12 + R_P, 2); for (const s of o.glass) yield* line(a, s, .08 + R_P, 2);}
    // 花园四周：街面那层（地编的地形）走到坑边就挡住（栏杆），台阶口除外
    if (L.garden && lv.k === D.ground) {yield* fill(a, L.garden.poly, 2); for (const s of L.garden.stairs) yield* fill(a, s.poly, 2, 'and');}
    R.lv.push(a);}
  R.at = (k, x, z) => {const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL); if (i < 0 || j < 0 || i >= W || j >= H) return 0; return R.lv[k][j * W + i];};
  return R;
}

// ================= 游戏里：按需搭、拆 =================
// 一家店的朝向：门头中点为原点，t 沿店面，n 朝外（V 坐标里 +v 进店）；hw 半宽、Dd 进深（搭建和店内互动共用）
// 下沉花园露营烧烤的摆法（搭和点单区共用，纯数据）：草地上三顶帐篷、四组烤炉野餐桌、一处篝火，四周串灯；烧烤摊在花园西北角（离商场门那条路远一点）
export function campOf(g) {const [x0, x1, z0, z1] = g.rect, lx0 = x0 + 6, lx1 = x0 + 22, lz0 = z0 + 5, lz1 = z1 - 6;
  return {tents: [[lx0 + 3, lz0 + 2.5, '#e8843a', 0], [lx0 + 8, lz0 + 2, '#3f8a5a', .4], [lx1 - 2.5, lz0 + 3, '#f2d24a', -.3]], grills: [[lx0 + 1.5, lz0 + 9.5], [lx0 + 8, lz0 + 9.5], [lx0 + 1.5, lz1 - 5], [lx0 + 8, lz1 - 5]],
    fire: [lx1 - 3, lz1 - 8], poles: [[lx0 - .5, lz0 - .5], [lx1 + .5, lz0 - .5], [lx1 + .5, lz1 + .5], [lx0 - .5, lz1 + .5]], kiosk: {x: x0 + 4.4, z: z1 - 5.5}};}
export function shopFrame(o) {
    const FS = o.main || o.fronts, fl = FS.map(s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1])), tot = fl.reduce((a, b) => a + b, 0); let mid = null;
    // 门头中点：各段中点按长度平均，再找门头上离它最近的点（合并铺位的门头边顺序不一定连着）
    let ax = 0, az = 0; FS.forEach(([a, b], i) => {ax += (a[0] + b[0]) / 2 * fl[i]; az += (a[1] + b[1]) / 2 * fl[i];}); ax /= tot; az /= tot; let best = 1e9;
    FS.forEach(([a, b], i) => {const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((ax - a[0]) * dx + (az - a[1]) * dz) / (fl[i] * fl[i]))), x = a[0] + t * dx, z = a[1] + t * dz, d = Math.hypot(x - ax, z - az);
      if (d < best) {best = d; mid = {x, z, tx: dx / fl[i], tz: dz / fl[i]};}});
    const inP = (x, z) => o.parts.some(q => pip(q.poly, x, z));
    let nx = -mid.tz, nz = mid.tx; if (inP(mid.x + nx * .5, mid.z + nz * .5)) {nx = -nx; nz = -nz;}
    const w = {mx: mid.x, mz: mid.z, tx: mid.tx, tz: mid.tz, nx, nz}, P = (u, v) => [w.mx + w.tx * u - w.nx * v, w.mz + w.tz * u - w.nz * v];
    let Dd = .5; while (Dd < 30 && inP(...P(0, Dd + .1))) Dd += .1; Dd -= .15;
    // 店不一定方：在不同进深下各求能放下的半宽，取面积最大的那组（进深至少 3 米）
    const hwAt = d => {let h = tot / 2; while (h > .8 && ![1.0, d / 2, d - .4, (d + 1) / 4, d * .75].every(v => inP(...P(h + .3, v)) && inP(...P(-h - .3, v)))) h -= .1; return h;};
    let hw = hwAt(Dd), best2 = hw * Dd; for (let d = Dd - .5; d >= Math.min(3, Dd); d -= .5) {const h = hwAt(d); if (h * d > best2 * 1.15) {best2 = h * d; hw = h; Dd = d;}}
    return {w, hw, Dd, nx, nz};
}
export async function mountMall(ctx, id, P) {
  if (/[?&]oldmalls4\b/.test(location.search)) return null;
  const mod = await import(`./mall_${id}.js?v=1012`), D = mod.DEF, L = layout(D, {raster: false}), LV = L.LV, T = ctx.THREE;   // 栅格在 build 里分帧算
  if (D.frame && D.frame.face !== undefined) P = Object.assign({}, P, {face: D.frame.face});   // 本地坐标相对外壳模型转过（中华城）：挂到世界用数据里的 face
  const cf = Math.cos(P.face || 0), sf = Math.sin(P.face || 0), Y0 = P.y;
  const toW = (lx, lz) => [P.x + lx * cf + lz * sf, P.z - lx * sf + lz * cf], toL = (x, z) => {const dx = x - P.x, dz = z - P.z; return [dx * cf - dz * sf, dx * sf + dz * cf];};
  const BASE = new T.Matrix4().makeRotationY(P.face || 0).setPosition(P.x, Y0, P.z);
  const PM = new T.Matrix4(), FR = new T.Frustum();
  const M = {id, D, L, P, toW, toL, Y0, BASE, state: 'idle', built: null, ms: 0, top: {ms: 0}, lab: '', tris: 0, calls: 0}; let R = null;
  if (D.theme) import('./finish_gallery.js?v=1012').then(m => {M.GAL = m;}).catch(e => {console.warn('mall4 样板走廊', e); M.GAL = {mallLounge: () => null};});
  if (D.styled) import('./mall_style.js?v=1012').then(async m => {if (D.plus) {const p = await import('./' + D.plus + '.js?v=1012'); Object.assign(m.STYLES, p.STYLES); Object.assign(D.styled, p.STYLED);} M.STYLES = m.STYLES; M.installAtrium = m.installAtrium; if (M.built) M.installAtrium?.(M, M.built);}).catch(e => {console.warn('mall4 样板内装', e); M.STYLES = {};});   // 样板店内装（SM / 万象城现成件），node 里跑的检查脚本用不到所以动态导入
  const B = D.bbox, inBox = (lx, lz, m = 0) => lx > B.x0 - m && lx < B.x1 + m && lz > B.z0 - m && lz < B.z1 + m;
  const inGarden = (lx, lz) => !!L.garden && pip(L.garden.poly, lx, lz);
  // 玩家该搭哪层：在商场里按脚下高度；在外面（街上走近、空中飞近）按地面层，从地面以下靠近（地库）按 B1；在楼顶上空也按地面层
  M.wantLv = () => {const p = ctx.__P || (ctx.camera && ctx.camera.position); if (!p) return D.ground || 0; const [lx, lz] = toL(p.x, p.z), yr = p.y - Y0, LVs = L.LV;
    if ((!inBox(lx, lz, 2) && !inGarden(lx, lz)) || yr > D.top + 3) return yr < LVs[D.ground || 0] - 2 && yr > LVs[0] - 6 ? 0 : (D.ground || 0);
    let k = 0; for (let i = 0; i < LVs.length; i++) if (yr >= LVs[i] - 1.5) k = i; return k;};
  // 城市草丛、树丛别长进商场里：给 ground_fill.js / anime_foliage.js 用（外壳占地、下沉花园里返回 true）
  {const SP = L.G.shellPoly, prev = ctx.mall4Clear; ctx.mall4Clear = (x, z) => {if (prev && prev(x, z)) return true; const [lx, lz] = toL(x, z); return (lx > D.bbox.x0 && lx < D.bbox.x1 && lz > D.bbox.z0 && lz < D.bbox.z1 && pip(SP, lx, lz)) || inGarden(lx, lz);};
    // 城市行道树（city.js 的实例化树）也别长在外壳里（磐基松风美妆门口原来站着一棵，树干挡店、树冠穿进隔壁天花）：以后加载的走 noTree，已经种下的缩成 0
    const inShell = (x, z) => {const [lx, lz] = toL(x, z); return lx > D.bbox.x0 && lx < D.bbox.x1 && lz > D.bbox.z0 && lz < D.bbox.z1 && pip(SP, lx, lz);}, nearShell = (x, z, r = 4.5) => inShell(x, z) || [[r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, r * .7], [r * .7, -r * .7], [-r * .7, -r * .7]].some(([a, b]) => inShell(x + a, z + b)), prevT = ctx.noTree; ctx.noTree = (x, z, r) => nearShell(x, z, Math.max(4.5, r || 0)) || !!(prevT && prevT(x, z, r));   // 树冠也别伸进来
    const m4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0), p = new T.Vector3();
    ctx.scene.traverse(o => {if (!o.isInstancedMesh || !o.userData.tree) return; let ch = false; for (let i = 0; i < o.count; i++) {o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (nearShell(p.x, p.z)) {o.setMatrixAt(i, zero); ch = true;}} if (ch) o.instanceMatrix.needsUpdate = true;});}
  (ctx.malls4 = ctx.malls4 || {})[id] = M;
  // ---- 扶梯、台阶（斜面）：在脚印里时按斜面算 ----
  const RAMPS = [...L.esc.map(e => ({e, kind: 'esc'})), ...(L.garden ? L.garden.stairs.map(s => ({s, kind: 'stair'})) : [])];
  const stairY = (s, lx, lz) => {const [x0, x1, z0, z1] = s.rect, g = LV[L.garden.k], top = LV[D.ground]; const t = s.dir === 'x+' ? (lx - x0) / (x1 - x0) : s.dir === 'x-' ? (x1 - lx) / (x1 - x0) : s.dir === 'z+' ? (lz - z0) / (z1 - z0) : (z1 - lz) / (z1 - z0);
    return g + (top - g) * Math.max(0, Math.min(1, t));};
  // 同一块地上叠着几部扶梯（剪刀梯）：只认高度范围包住 yr 的那部，几部都包住取斜面最近的
  const rampAt = (lx, lz, yr) => {let best = null; for (const r of RAMPS) {let hit = null, lo, hi;
      if (r.kind === 'esc') {const e = r.e, [s, t] = e.loc(lx, lz); if (s >= 0 && s <= e.len && Math.abs(t) <= e.half) {hit = {r, y: e.ramp(s), s, t}; lo = LV[e.k]; hi = LV[e.k + 1];}}
      else {const [x0, x1, z0, z1] = r.s.rect; if (lx >= x0 && lx <= x1 && lz >= z0 && lz <= z1) {hit = {r, y: stairY(r.s, lx, lz)}; lo = LV[L.garden.k]; hi = LV[D.ground];}}
      if (!hit || yr < lo - .8 || yr > hi + .8) continue; if (!best || Math.abs(hit.y - yr) < Math.abs(best.y - yr)) best = hit;} return best;};
  // ---- 钩子（一直挂着，没搭好时不管）----
  const ready = () => M.state === 'built';
  function surface(x, z, y) {if (!ready()) return null; const [lx, lz] = toL(x, z); if (!inBox(lx, lz, 1) && !inGarden(lx, lz)) return null; const yr = y - Y0; let best = null;
    const add = h => {if (h <= yr + .7 && (best === null || h > best)) best = h;};
    const rp = rampAt(lx, lz, yr); if (rp) add(rp.y);
    for (const Lf of M.built.lifts) {const h = Lf.surf(lx, lz, null); if (h !== null) add(h);}
    for (let k = 0; k < L.NL; k++) if (R.at(k, lx, lz) & 1) add(LV[k]);
    return best === null ? null : Y0 + best;}
  const inR = (lx, lz) => lx > R.x0 && lz > R.z0 && lx < R.x0 + R.W * .25 && lz < R.z0 + R.H * .25;
  function blocker(x, z, y) {if (!ready()) return false; const [lx, lz] = toL(x, z); if (!inR(lx, lz)) return false; const yr = y - Y0;
    if (yr > D.top + 1 || yr < LV[0] - 2) return false;
    for (const Lf of M.built.lifts) {const b = Lf.block(lx, lz, yr); if (b !== null) return b;}
    const rp = rampAt(lx, lz, yr);
    if (rp) {if (rp.r.kind === 'esc') {const e = rp.r.e; if (yr > LV[e.k] - .5 && yr < LV[e.k + 1] + .5) {if (Math.abs(rp.y - yr) > .75) return true;
        const lane = e.lanes.some(l => Math.abs(rp.t - l.off) < .5); return !lane && rp.s > e.land * .6 && rp.s < e.len - e.land * .6;}}
      else if (yr > LV[L.garden.k] - .5 && yr < LV[D.ground] + .8) return Math.abs(rp.y - yr) > .8;}
    let k = -1, bd = 1.6; for (let i = 0; i < L.NL; i++) {const d = Math.abs(yr - LV[i]); if (d < bd) {bd = d; k = i;}} if (k < 0) return false;
    return !!(R.at(k, lx, lz) & 2);}
  const freeZone = (x, z, y) => {if (!ready()) return false; const [lx, lz] = toL(x, z); const yr = y - Y0; if (D.shell.poly && yr > -.5 && yr < 4 && !nearShell(L.G.shellPoly, lx, lz)) return false; return (inBox(lx, lz, .5) || inGarden(lx, lz)) && yr < D.top + 1 && yr > LV[0] - 3;};
  (ctx.surfaces = ctx.surfaces || []).push(surface); (ctx.blockers = ctx.blockers || []).push(blocker); (ctx.freeZones = ctx.freeZones || []).push(freeZone);
  // 扶梯带人走：0.5 米 / 秒
  (ctx.onWalk = ctx.onWalk || []).push((p, dt) => {if (!ready()) return; const [lx, lz] = toL(p.x, p.z); const rp = rampAt(lx, lz, p.y - Y0); if (!rp || rp.r.kind !== 'esc') return; const e = rp.r.e; if (Math.abs(rp.y - (p.y - Y0)) > .8) return;
    const lane = e.lanes.find(l => Math.abs(rp.t - l.off) < .5); if (!lane) return; const v = .5 * (lane.up ? 1 : -1) * Math.min(dt || 0, .1);
    p.x += (e.ux * cf + e.uz * sf) * v; p.z += (-e.ux * sf + e.uz * cf) * v;});
  // ---- 按需：250 米内分帧搭，400 米外拆 ----
  const [CX, CZ] = toW(0, 0); let job = null, chk = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera && ctx.camera.position; if (!c) return;
    if (job) {const t0 = performance.now(); let r; do {const t1 = performance.now(); r = stepJob(); if (r.failed) return; const dt1 = performance.now() - t1; if (dt1 > M.top.ms) M.top = {ms: +dt1.toFixed(1), lab: M.lab}; if (dt1 > 6) (M.slow = M.slow || []).push(M.lab + ' ' + dt1.toFixed(1));} while (!r.done && performance.now() - t0 < (M.burst || 4)); M.ms = Math.max(M.ms, performance.now() - t0); if (r.done) {job = null; R = L.raster; M.state = 'built'; console.log(`${D.name}室内：搭好了，${Math.round(M.tris / 1000)}k 面，${M.calls} 次绘制`);} return;}
    if ((chk -= dt || 0) > 0 && M.state !== 'built') return; chk = .5;
    const d = Math.hypot(c.x - CX, c.z - CZ);
    if (M.state === 'idle' && d < 250 && (!D.theme || M.GAL)) {M.state = 'building'; job = build(ctx, M);}
    else if (M.state === 'built' && d > 400) {teardown(ctx, M); R = null;}
    else if (M.state === 'built') {const [lx, lz] = toL(c.x, c.z), show = inBox(lx, lz, 18) || inGarden(lx, lz) || (L.garden && pip(L.garden.poly, lx - 8, lz)); if (show !== M.built.root.visible) {M.built.root.visible = show; for (const Lf of M.built.lifts) Lf.root.visible = show;}
      if (show) {const cam = ctx.camera, yr = c.y - Y0; let k = 0; for (let i = 0; i < LV.length; i++) if (yr >= LV[i] - .4) k = i;
        cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM); const see = M.built.open.some(b => FR.intersectsBox(b));
        const deep = k > 0 && lx < 50 && inBox(lx, lz, 0); for (const m of M.built.lvMesh) m.visible = (m.userData.lv === k || (see && m.userData.ring)) && !(deep && m.userData.gdn); for (const m of M.built.far) m.visible = m.userData.lv === k || (see && m.userData.ring); M.camK = k;   // 别层只画中庭边一圈
        M.built.liftCull?.(k, see); M.seeAll = see;}
      if (show) for (const s of M.built.shops) s.me.visible = Math.hypot(lx - s.x, lz - s.z) < (s.r || 22) &&   /* 店内 22 米内才画（原 28，压三角形） */ Math.abs(c.y - Y0 - s.y - 1.6) < 3.5;
      if (show) for (const s of M.built.shops) if (s.me.visible && s.o && s.o.farMe) s.o.farMe.visible = false;}
    if (M.state === 'built' && M.built.lvBuild) lvTick();});
  // ---- 楼层管理：玩家所在层 ±1 的店里分帧搭（每帧约 4 毫秒），隔两层以上的拆掉、释放几何和互动点；直梯载人去的层先搭，没搭好不开门 ----
  function lvTick() {const B = M.built, want = M.wantLv(), N = L.LV.length, cp = ctx.camera.position, [clx, clz] = toL(cp.x, cp.z), cyr = cp.y - Y0;
    let liftK = -1; const held = [];
    for (const Lf of B.lifts) for (const C of Lf.cars || []) {const e = C.M && C.M.elements; if (!e) continue; const pin = Math.hypot(clx - e[12], clz - e[14]) < 1.8 && Math.abs(cyr - C.y - 1.2) < 2;
      if (!pin) continue; if (C.st === 'move' && C.tgt >= 0) liftK = C.tgt; held.push(C);}
    const order = [liftK, want, want - 1, want + 1].filter((k, i, a) => k >= 0 && k < N && a.indexOf(k) === i), keep = new Set(order);
    for (const k of Object.keys(B.lvd).map(Number)) if (!keep.has(k) && Math.abs(k - want) >= 2) B.lvDrop(k);
    // 直梯到了还没搭好：门先别开（lift.js 不是我的文件，只在宿主这边按住轿厢状态）
    for (const C of held) {const d = B.lvd[C.cur], ok = d && d.ready; if (!ok && C.tgt < 0 && (C.st === 'opening' || C.st === 'open') && C.door < .3) {C.st = 'idle'; C.door = 0; C._hold = true;} else if (ok && C._hold) {C._hold = false; C.st = 'opening';}}
    if (B.lvJob && !keep.has(B.lvJob.k)) {try {B.lvJob.gen.return();} catch (e) {} B.lvDrop(B.lvJob.k); B.lvJob = null;}
    if (D.styled && !M.STYLES) return;
    if (!B.lvJob) {const k = order.find(k => !B.lvd[k]); if (k === undefined) return; B.lvJob = {k, gen: B.lvBuild(k)};}
    const t0 = performance.now(); let r = {done: false};
    try {do {const t1 = performance.now(); r = B.lvJob.gen.next(); const d = performance.now() - t1; if (d > (M.lvMax || 0)) {M.lvMax = +d.toFixed(2); M.lvMaxLab = M.lab;} M.lvSteps = (M.lvSteps || 0) + 1; if (d > 6) (M.lvSlow = M.lvSlow || []).push(M.lab + ' ' + d.toFixed(1));} while (!r.done && performance.now() - t0 < (M.burst || 4));}
    catch (e) {console.warn(D.name + ' 店里分层搭出错（' + M.lab + '）', e); const d = B.lvd[B.lvJob.k]; if (d) d.failed = d.ready = true; r = {done: true};}
    if (r.done) B.lvJob = null;}
  // 直接传送进来（打车、地图）：立刻搭完（不分帧）
  M.drop = () => {job = null; teardown(ctx, M); R = null;};   // 测试用：立刻拆
  M.now = () => {if (M.state === 'built' || M.state === 'failed') return; if (!job) {M.state = 'building'; job = build(ctx, M);} let r; do {r = stepJob();} while (!r.done); if (r.failed) return; job = null; R = L.raster; M.state = 'built';};
  // 搭建中途出错：把搭了一半的拆干净，状态记 failed（不再重搭，ready() 一直是 false，地面、碰撞都不接管）
  function stepJob() {try {return job.next();} catch (e) {console.error(D.name + '室内搭建出错（' + M.lab + '）', e); job = null; if (!M.built) M.built = M.partial || null; teardown(ctx, M); M.state = 'failed'; M.err = String(e); return {done: true, failed: true};}}
  // 店内互动（mall_act.js 的 makeMallAct）：开着的店各一块「按 E」区域（整家店 + 门外 1.2 米），菜单按业态（mall_menus.js）。
  // spot 是纯数据，人不在里面就空转，所以只挂一次、不跟着搭拆；不传 host（不让它往店里加别的陈列）
  // 每家店一张自己的菜单（mall_menus.js），最前面一行是动手互动（mall_play.js：试衣间、试背、配镜、调香、刻字、试戴、倒蜡烛、配茶）
  try {const [{makeMallAct, sharedUI}, {PJ_KIND, shopMenu, goodsOf}, {makePlay, playKind, PLAY_ENTRY}] = await Promise.all([import('./mall_act.js?v=1012'), import('./mall_menus.js?v=1012'), import('./mall_play.js?v=1012')]); sharedUI(ctx);
    M.play = makePlay(ctx, {toW, Y0});
    const spots = [], spotBy = M.spotBy = new Map(); for (const lv of L.levels) for (const o of lv.plots) if (o.open && o.kind !== 'svc' && o.fronts.length) {const {w, hw, Dd} = shopFrame(o), K = PJ_KIND[o.cat] || ['shop', '店里', '🛍'];
      const goods = goodsOf(o.name), pk = goods && playKind(o), info = {name: o.name, cat: o.cat, key: o.lk, y: LV[o.k], fit: {w, hw, D: Dd}, goods, get room() {return o.fit && o.fit.room;}}; o.goods = goods;
      const E = pk && PLAY_ENTRY[pk], menu = goods ? shopMenu(id==='paji'?o:{...o,lk:id+'_'+o.lk}, K[1], E && {n: E.n, sub: E.sub, d: '动手', m: {t: 'play', g: E.g, c: E.c}, act: () => M.play.start(pk, info)}, it => it.kind === 'food' ? () => M.play.serve(info, it) : null) : null;
      if (!menu) continue;
      const sp = {shop: {id: id + ':' + o.lk, name: o.name, kind: D.theme && o.cat === 'market' ? 'grocer' : o.cat}, prompt: D.theme && o.cat === 'market' ? '照单买菜' : undefined, F: {ox: w.mx, oz: w.mz, tx: w.tx, tz: w.tz, nx: -w.nx, nz: -w.nz}, y: LV[o.k], u0: -hw, u1: hw, v0: -1.2, v1: Dd, act: K[0], menu, icon: K[2], hintSub: o.type, dy: -1}; spots.push(sp); spotBy.set(o, sp);}
    // 下沉花园露营烧烤：烧烤摊前一块点单区（动手 · 烤串 + 菜单上的串、玉米、汽水，端上来的样子照菜单画）
    if (L.garden && L.levels[L.garden.k].plots.some(o => o.open)) {const {x, z} = campOf(L.garden).kiosk, o = {name: '下沉花园露营烧烤', lk: D.levels[L.garden.k].n + ':camp'}, goods = goodsOf(o.name), yG = LV[L.garden.k];
      const info = {name: o.name, cat: 'bbq', key: o.lk, y: yG, fit: {w: {mx: x + 3, mz: z, tx: 0, tz: -1, nx: 1, nz: 0}, hw: 1.6, D: 3}, goods}, E = PLAY_ENTRY.bbq;
      const menu = goods && shopMenu(o, '露营烧烤 · 点单', E && {n: E.n, sub: E.sub, d: '动手', m: {t: 'play', g: E.g, c: E.c}, act: () => M.play.start('bbq', info)}, it => it.kind === 'food' ? () => M.play.serve(info, it) : null);
      if (menu) spots.push({shop: {id: id + ':camp', name: o.name, kind: 'bbq'}, F: {ox: x, oz: z, tx: 0, tz: 1, nx: -1, nz: 0}, y: yG, u0: -2, u1: 2, v0: -3, v1: .6, act: 'menu', menu, icon: '🍢', hintSub: '下沉花园 · 露营'});}
    M.act = makeMallAct(ctx, {id: 'mall4_' + id, name: D.name, toW, toL, Y0, spots, catalog: !!D.theme}); M.spots = spots.length;} catch (e) {console.warn('mall4 店内互动', e);}
  return M;
}

// ---- 搭：生成器，每一步一小块 ----
const ENVC = new WeakMap();   // 商场暖色环境图（每个渲染器一张，常驻，几 MB）
function* build(ctx, M) {
  M.props = 0; M.shopTris = 0; M.slow = []; M.top = {ms: 0};
  const T = ctx.THREE, {D, L, BASE, toW, toL, Y0} = M, LV = L.LV, ST = D.style || {};
  // 店里（SHOP2）按楼层分帧搭（总策划 12-23）：外壳、门面、招牌整座都搭；店里、店里的人、互动点只搭玩家所在层和上下一层，换层跟着搭、隔两层拆（下面 lvBuild / mall_core 帧钩子）
  M.k0 = M.wantLv ? M.wantLv() : (D.ground || 0);
  const root = new T.Group(); root.name = 'mall4:' + D.id; root.matrixAutoUpdate = false; root.matrix.copy(BASE); root.matrixWorldNeedsUpdate = true;
  const own = {geo: [], mat: [], tex: []}, B = {root, lifts: [], own, holes: [], gholes: [], hooks: [], dom: [], steps: [], shops: [], lvMesh: [], far: []}; M.partial = B;
  const tex = t => {own.tex.push(t); return t;};
  // 室内灯光不跟外面天色走（总策划 12-23）：主要靠自发光（emissiveMap = 贴图本身），底色压低，外面太阳、天光只占一小份；
  // 反光用商场自己的暖色环境图（一个小暖色房间 + 几排灯，PMREM 一次），不用天空的环境图
  let ENV = null;
  const MS = (o, env = .4) => {const m = new T.MeshStandardMaterial(Object.assign({side: T.DoubleSide}, o)); m.userData.toy = true; m.envMapIntensity = env; if (ENV) m.envMap = ENV; own.mat.push(m); return m;};
  const rnd = (() => {let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647);})();
  // ---- 材质：暖灰石材 + 细金线 + 浅色吊顶（磐基）；别的商场换 DEF.style ----
  const FLS = Array.isArray(ST.floor) ? ST.floor : null;   // style.floor = ['redbrick', 'tile']：地面红砖、镶边花砖（中华城）；写颜色就是石材底色（磐基默认）
  const C = Object.assign({floor: '#c6b6a0', vein: '#efe5d6', vein2: '#a99a86', joint: '#9c8d79', wall: '#e8dece', wall2: '#cbbca8', ceil: '#e8dcc8', gold: '#d2ab5e', glass: '#e6eeec', fascia: '#3a332d', sign: '#2a2421', inlay: '#5b4f45'}, ST, FLS ? {floor: '#c6b6a0'} : {});
  // 红砖：错缝砌，0.3 × 0.15 米一块，几种红轮着、白灰缝；花砖：0.3 米一块水泥花砖（四瓣花 + 菱形 + 边框，三套配色错开）
  const brickTex = (S, tex_m) => {const [c, g] = ctx.cv(S, S), px = S / tex_m, bw = .3 * px, bh = .15 * px, RED = ['#a5513a', '#b35e44', '#9a4a35', '#ba6a4c', '#a85a40'];
    g.fillStyle = '#d8c8b4'; g.fillRect(0, 0, S, S);
    for (let r = 0, y = 0; y < S; r++, y += bh) for (let x = -(r % 2) * bw / 2; x < S; x += bw) {g.fillStyle = RED[Math.floor(rnd() * RED.length)]; g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3); g.fillStyle = 'rgba(0,0,0,' + (rnd() * .08).toFixed(3) + ')'; g.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);}
    for (let i = 0; i < S * 2; i++) {g.fillStyle = rnd() < .5 ? 'rgba(60,30,20,.06)' : 'rgba(255,240,220,.05)'; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2);} return c;};
  const tileTex = (S, tex_m) => {const [c, g] = ctx.cv(S, S), n = Math.round(tex_m / .3), t = S / n, PALS = [['#efe6d2', '#b5523b', '#2f6b6a'], ['#efe6d2', '#2f6b6a', '#c99a3a'], ['#e6dcc6', '#8a3a2e', '#b5523b']];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {const [bg, a, b] = PALS[(i + j * 2) % 3], x = i * t, y = j * t, m = t / 2; g.fillStyle = bg; g.fillRect(x, y, t, t);
      g.fillStyle = b; g.beginPath(); g.moveTo(x + m, y + t * .08); g.lineTo(x + t * .92, y + m); g.lineTo(x + m, y + t * .92); g.lineTo(x + t * .08, y + m); g.closePath(); g.fill();
      g.fillStyle = bg; g.beginPath(); g.moveTo(x + m, y + t * .2); g.lineTo(x + t * .8, y + m); g.lineTo(x + m, y + t * .8); g.lineTo(x + t * .2, y + m); g.closePath(); g.fill();
      g.fillStyle = a; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {g.beginPath(); g.ellipse(x + m + dx * t * .16, y + m + dy * t * .16, t * (dx ? .13 : .07), t * (dy ? .13 : .07), 0, 0, 7); g.fill();}
      g.fillStyle = b; g.beginPath(); g.arc(x + m, y + m, t * .06, 0, 7); g.fill(); g.fillStyle = a; for (const [cx, cy] of [[x, y], [x + t, y], [x, y + t], [x + t, y + t]]) {g.beginPath(); g.arc(cx, cy, t * .14, 0, 7); g.fill();}
      g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 1.5; g.strokeRect(x + .5, y + .5, t - 1, t - 1);} return c;};
  const patTex = (kind, S, tex_m, fb) => kind === 'redbrick' ? brickTex(S, tex_m) : kind === 'tile' ? tileTex(S, tex_m) : fb();
  // 石材：底色 + 斑点 + 几道纹 + 板缝（tile 米一块，tex 米一张）
  const stoneTex = (base, vein, S, tex_m, tile, joint, vein2) => {const [c, g] = ctx.cv(S, S); g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < S * 3; i++) {g.fillStyle = rnd() < .5 ? 'rgba(60,45,30,.045)' : 'rgba(255,250,240,.06)'; g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 3, 1 + rnd() * 2);}
    for (const [col, n, w, a] of [[vein, 9, 1.6, .55], [vein2 || vein, 5, 1, .35]]) {g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w;
      for (let i = 0; i < n; i++) {g.beginPath(); let x = rnd() * S, y = -10; g.moveTo(x, y); const dx = (rnd() - .5) * 2; while (y < S + 10) {x += dx * 14 + (rnd() - .5) * 26; y += 14 + rnd() * 26; g.lineTo(x, y);} g.stroke();}}
    g.globalAlpha = 1; const n = Math.round(tex_m / tile), px = S / n; g.fillStyle = joint; for (let i = 0; i <= n; i++) {g.fillRect(i * px - 1, 0, 2, S); g.fillRect(0, i * px - 1, S, 2);}
    return c;};
  const mk = (c, rep, aniso = 8) => {const t = tex(ctx.ctex(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; t.repeat.set(1 / rep, 1 / rep); return t;};
  M.lab = '栅格';
  {const g = rasterGen(L); let r; do {r = g.next(); yield;} while (!r.done); L.raster = r.value;}
  M.lab = '环境图';
  // 环境图整局只做一张（第一次进商场时），拆商场时不丢
  if (!ENVC.has(ctx.renderer)) {const es = new T.Scene(), eg = [], em = [], mesh = (geo, m, x, y, z) => {const me = new T.Mesh(geo, m); me.position.set(x, y, z); es.add(me);};
    const room = new T.MeshBasicMaterial({color: '#6e6152', side: T.BackSide}), lamp = new T.MeshBasicMaterial({color: new T.Color('#fff0d6').multiplyScalar(6)}), strip = new T.MeshBasicMaterial({color: new T.Color('#ffd9a0').multiplyScalar(4)});
    const rg = new T.BoxGeometry(30, 8, 30), lg = new T.BoxGeometry(1.2, .1, 1.2), sg = new T.BoxGeometry(30, .3, .6); eg.push(rg, lg, sg); em.push(room, lamp, strip);
    mesh(rg, room, 0, 3, 0); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) mesh(lg, lamp, i * 5, 6.9, j * 5); for (const z of [-9, 9]) mesh(sg, strip, 0, 6.6, z);
    const pm = new T.PMREMGenerator(ctx.renderer); ENVC.set(ctx.renderer, pm.fromScene(es, .02).texture); pm.dispose(); for (const g of eg) g.dispose(); for (const m of em) m.dispose();}
  ENV = ENVC.get(ctx.renderer);
  yield;
  M.lab = '贴图';
  // 地面：6 米一张，1.2 米一块板；自发光图在吊顶筒灯正下方（本地 1.5 + 3i 米）叠一圈暖光 = 「倒影」
  const floorC = FLS ? patTex(FLS[0], 1024, 6, () => stoneTex(C.floor, C.vein, 1024, 6, 1.2, C.joint, C.vein2)) : stoneTex(C.floor, C.vein, 1024, 6, 1.2, C.joint, C.vein2), floorT = mk(floorC, 6, 16);
  const floorE = (() => {const S = 1024, [c, g] = ctx.cv(S, S); g.drawImage(floorC, 0, 0); g.globalCompositeOperation = 'lighter';
    for (const x of [.125, .625]) for (const y of [.125, .625]) {const gr = g.createRadialGradient(x * S, y * S, 0, x * S, y * S, S * .1); gr.addColorStop(0, 'rgba(255,236,200,.32)'); gr.addColorStop(.35, 'rgba(255,226,180,.12)'); gr.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);}
    return mk(c, 6, 16);})();
  yield;
  // 吊顶：浅暖白，3 米一盏筒灯（带一圈金属边），细分缝
  const ceilT = (() => {const S = 256, [c, g] = ctx.cv(S, S); g.fillStyle = C.ceil; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(120,105,85,.12)'; for (let i = 0; i < S; i += 64) {g.fillRect(0, i, S, 1); g.fillRect(i, 0, 1, S);}
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {const x = 32 + i * 64, y = 32 + j * 64, big = (i % 2 === 0 && j % 2 === 0); g.fillStyle = C.lampRing || '#ddd0b6'; g.beginPath(); g.arc(x, y, big ? 5 : 3.5, 0, 7); g.fill();
      const gr = g.createRadialGradient(x, y, 0, x, y, big ? 15 : 9); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(.35, 'rgba(255,243,218,.5)'); gr.addColorStop(1, 'rgba(255,238,210,0)'); g.fillStyle = gr; g.fillRect(x - 16, y - 16, 32, 32);}
    return mk(c, 6, 4);})();
  const ceilT2 = !D.theme ? null : (() => {const S = 512, [c, g] = ctx.cv(S, S); g.fillStyle = D.theme.ceil; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(150,110,60,.14)'; for (let i = 0; i < S; i += 128) {g.fillRect(0, i, S, 2); g.fillRect(i, 0, 2, S);}
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {const x = 32 + i * 64, y = 32 + j * 64; g.fillStyle = '#c98f3e'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
      const gr = g.createRadialGradient(x, y, 6, x, y, 22); gr.addColorStop(0, 'rgba(255,250,228,.85)'); gr.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill();}
    return mk(c, 6, 8);})();
  const wallT = mk(stoneTex(C.wall, '#f2ebe0', 512, 2.4, 1.2, '#a89b8a', '#b8ab98'), 2.4);
  const wall2T = mk(stoneTex(C.wall2, '#e6ddd0', 512, 2.4, 1.2, '#9c907f', '#a89b8a'), 2.4);
  yield;
  const inlayT = mk(FLS && FLS[1] ? patTex(FLS[1], 512, 2.4, () => stoneTex(C.inlay, '#8a7a68', 512, 2.4, 1.2, '#3a312a', '#2e2620')) : stoneTex(C.inlay, C.inlayVein || '#8a7a68', 512, 2.4, 1.2, C.inlayJoint || '#3a312a', C.inlayJoint || '#2e2620'), 2.4);
  const skyT = (() => {const S = 128, [c, g] = ctx.cv(S, S); const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#fbf8f2'); gr.addColorStop(1, '#efe9de'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.fillStyle = '#b8a888'; g.fillRect(0, 0, S, 4); g.fillRect(0, 0, 4, S);
    return mk(c, 3, 4);})();
  // 自发光材质：贴图 × 底色（只占一小份外面的光）+ 同一张图自发光
  const SELF = (map, base, glow, k, rough, env, extra) => MS(Object.assign({map, color: base, emissive: glow, emissiveMap: map, emissiveIntensity: k * (ST.lift || 1), roughness: rough}, extra || {}), env);
  const M_ = {
    floor: MS({map: floorT, color: '#8a847c', emissive: '#ffffff', emissiveMap: floorE, emissiveIntensity: .52 * (ST.lift || 1), roughness: .1, metalness: .05}, 1.0),
    inlay: SELF(inlayT, '#77706a', '#ffffff', .6, .1, 1.0, {metalness: .05}),   // 拼花深色石材
    hoard: SELF(wallT, '#77706a', '#ffffff', .7, .5, .3),
    ceil: SELF(ceilT, '#666', '#ffffff', .8, .85, .1),
    cove: MS({color: '#ffffff', emissive: '#ffe2b0', emissiveIntensity: 2.4}),   // 暖白灯槽
    ceil2: ceilT2 && SELF(ceilT2, '#666', '#ffffff', .8, .85, .1),
    strip: D.theme && MS({color: '#ffffff', emissive: '#fffaf0', emissiveIntensity: 1.5}),   // 样板层长灯带（不烘焙，自发光）
    sky: SELF(skyT, '#888', '#ffffff', 1.05, .3, .2),
    wall: SELF(wallT, '#77706a', '#ffffff', .72, .4, .5),
    wall2: SELF(wall2T, '#77706a', '#ffffff', .7, .45, .4),
    fascia: MS({color: C.fascia, roughness: .35, metalness: .25, emissive: '#2a241f', emissiveIntensity: .6}, .8),
    gold: MS({color: C.gold, roughness: .25, metalness: .9, emissive: '#8a6a30', emissiveIntensity: .55}, 1.3),
    glass: MS({color: C.glass, roughness: .04, metalness: .1, transparent: true, opacity: .16, depthWrite: false}, 1.2),
    steel: MS({color: '#cfd2d4', roughness: .25, metalness: .75, emissive: '#5a5652', emissiveIntensity: .5}, 1),
    dark: MS({color: '#1d1d1e', roughness: .5, emissive: '#151311', emissiveIntensity: .5}),
    pave: MS({color: '#8d8a84', roughness: .85, emissive: '#2c2b29', emissiveIntensity: .25}),
    lawn: MS({color: '#6f9a54', roughness: .95, emissive: '#1f2c17', emissiveIntensity: .25}),
    step: MS({color: '#3b3c3e', roughness: .5, metalness: .3, emissive: '#151515', emissiveIntensity: .3}),
    shopIn: MS({color: '#3a332d', roughness: .9, emissive: '#2a2420', emissiveIntensity: .6}),
  };
  // 顶点色（不受光，明暗烤在顶点里）：橱窗陈列、公共区摆设、店里
  const vcM = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide, toneMapped: true}); vcM.userData.toy = true; own.mat.push(vcM);
  const V = vkit(T), VB = vkit(T);   // VB：光束（加色透明）
  const beamM = new T.MeshBasicMaterial({vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false}); beamM.userData.toy = true; own.mat.push(beamM);
  // 光束离人近就淡掉（1.5 米内看不见，5 米外全亮），免得从店里往外看糊成一片
  beamM.onBeforeCompile = sh => {sh.vertexShader = 'varying float vBeamD;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vBeamD = -mvPosition.z;');
    sh.fragmentShader = 'varying float vBeamD;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb *= smoothstep(1.5, 5.0, vBeamD);');};
  beamM.customProgramCacheKey = () => 'mall4beam';
  // 招牌字：一张大图集，每块 512×96
  M.lab = '招牌图集';
  // 第一张 2048×2048 放 84 块（512×96，4 列 × 21 行）；满了再开 2048×1024，每块 384×72（5 列 × 14 行 = 70 块），最多 6 张；返回的 uv 带 .m（那张图的材质）
  const sign = (() => {const pages = [], memo = new Map();
    const page = (S, H, cw, ch) => {const [c, g] = ctx.cv(S, H); g.fillStyle = C.sign; g.fillRect(0, 0, S, H); const t = tex(ctx.ctex(c)); t.anisotropy = 8;
      const m = MS({map: t, color: '#ffffff', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .7, roughness: .4});
      const cols = Math.floor(S / cw), pg = {g, t, m, S, H, cw, ch, cols, k: cw / 512, n: 0, N: cols * Math.floor(H / ch)}; pages.push(pg); return pg;};
    const p0 = page(2048, 2048, 512, 96);
    return {m: p0.m, put(text, sub) {const mk = text + '|' + (sub || ''); if (memo.has(mk)) return memo.get(mk); let pg = pages[pages.length - 1]; if (pg.n >= pg.N) {if (pages.length >= 6) return Object.assign([0, 0, 0, 0], {m: p0.m}); pg = page(2048, 1024, 384, 72);}
      const {g, t, S, H, cw, ch, cols, k} = pg, i = pg.n++, x = (i % cols) * cw, y = Math.floor(i / cols) * ch; g.fillStyle = C.sign; g.fillRect(x, y, cw, ch);
      g.fillStyle = C.gold; g.fillRect(x, y + ch - 4 * k, cw, 2 * k); g.fillStyle = '#f4efe6'; let fs = Math.round(52 * k); g.font = `600 ${fs}px "Microsoft YaHei","PingFang SC",sans-serif`; while (g.measureText(text).width > cw - 40 * k && fs > 20 * k) {fs -= 2; g.font = `600 ${fs}px "Microsoft YaHei","PingFang SC",sans-serif`;}
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + cw / 2, y + ch / 2 - (sub ? 8 * k : 0)); if (sub) {g.font = `400 ${Math.round(20 * k)}px "Microsoft YaHei",sans-serif`; g.fillStyle = 'rgba(244,239,230,.7)'; g.fillText(sub, x + cw / 2, y + ch - 20 * k);} t.needsUpdate = true;
      const r = Object.assign([x / S, 1 - (y + ch) / H, (x + cw) / S, 1 - y / H], {m: pg.m}); memo.set(mk, r); return r;}, get used() {return pages.map(p => p.n);}};})();
  M.signUsed = () => sign.used;   // 调试：每张招牌图用了几块
  // ---- 几何收集：每个材质一批，最后按楼层合并 ----
  const BK = new Map(); let curLv = 0, inGdn = false;
  // 没贴图的纯色材质（金线、灯槽、门头深色带、不锈钢…）：合并前烤成顶点色，并进每层那一批顶点色（省绘制次数）
  const BAKE = new Map([[M_.gold, null], [M_.cove, '#fff3dc'], [M_.fascia, null], [M_.steel, null], [M_.dark, null], [M_.pave, null], [M_.lawn, null], [M_.shopIn, null]]);
  const bake = (m, g) => {if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); const c = BAKE.get(m) ? new T.Color(BAKE.get(m)) : m.color.clone().multiplyScalar(.6).add(m.emissive.clone().multiplyScalar(m.emissiveIntensity));
    const nA = g.attributes.normal.array, n = g.attributes.position.count, col = new Uint16Array(n * 3); for (let i = 0; i < n; i++) {const l = Math.min(1.15, .82 + .18 * Math.abs(nA[i * 3 + 1])); col[i * 3] = Math.min(1, c.r * l) * 65535; col[i * 3 + 1] = Math.min(1, c.g * l) * 65535; col[i * 3 + 2] = Math.min(1, c.b * l) * 65535;}
    const o = new T.BufferGeometry(); o.setAttribute('position', g.attributes.position); o.setAttribute('color', new T.BufferAttribute(col, 3, true)); return o;};
  // 中庭边一圈（离中庭洞口 10 米内）单独成批：站在别层看中庭时，别层只画这一圈（生图建模 12-23，压三角形）
  const OPN = [...L.levels.flatMap(lv => lv.voids || []), ...L.esc.map(e => e.well), ...(L.garden ? [L.garden.poly] : [])].map(p => {const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return {p, x0: Math.min(...xs) - 10, x1: Math.max(...xs) + 10, z0: Math.min(...zs) - 10, z1: Math.max(...zs) + 10};});   // 和 see 判断用的开口一致：中庭、扶梯洞、下沉花园
  const nearVoid = g => {const p = g.attributes.position.array, n = p.length / 3, st = Math.max(1, n >> 3); let x = 0, z = 0, k = 0; for (let i = 0; i < n; i += st) {x += p[i * 3]; z += p[i * 3 + 2]; k++;} x /= k; z /= k;
    return OPN.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && (pip(o.p, x, z) || o.p.some((a, i) => segD2(x, z, a, o.p[(i + 1) % o.p.length]) < 100)));};
  const put = (m, g) => {if (BAKE.has(m)) {g = bake(m, g); m = vcM;} const ring = m === vcM && nearVoid(g), key = m === vcM ? m.uuid + '|' + curLv + (ring ? '|r' : '') + (inGdn ? '|g' : '') : m.uuid;   // 顶点色大批按层分（能按层藏），别的材质跨层并成一批（省绘制次数）
    let a = BK.get(key); if (!a) {BK.set(key, a = {m, list: []}); a.list.lv = curLv; a.list.ring = ring; a.list.gdn = inGdn;} a.list.push(g);};
  const box = (m, x, y, z, w, h, d, ry = 0) => {const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); put(m, g);};
  // 竖墙片：线段 a→b，从 y0 到 y1，厚 t
  const wall = (m, a, b, y0, y1, t = .2) => {const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < .05 || y1 - y0 < .02) return; const g = new T.BoxGeometry(len, y1 - y0, t); g.rotateY(-Math.atan2(dz, dx)); g.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2);
    // 石材墙按米铺贴图
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * (y1 - y0)); put(m, g);};
  // 水平多边形（带洞），y 高，朝上 / 朝下
  const slab = (m, poly, holes, y, down = false) => {const sh = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)));
    if (holes.length > 1) {const u = mergeHoles(holes); holes = u.holes; for (const p of u.islands) slab(m, [...p].reverse(), [], y, down);}
    for (const h of holes) sh.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))));
    const g = new T.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    if (down) {const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) {const a = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = a;} const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, -n.getY(i));}
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)); put(m, g);};
  yield;
  // ================= 灯箱画、导览屏、菜单：一张图集（竖幅 256×512 ×4，横幅 512×256 ×4） =================
  yield;
  M.lab = '灯箱图集';
  const PA = (() => {const S = 1024, [c, g] = ctx.cv(S, S), t = tex(ctx.ctex(c)); t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace;
    const F = '"Microsoft YaHei","PingFang SC",sans-serif', cells = [];
    for (let i = 0; i < 4; i++) cells.push([i * 256, 0, 256, 512]); for (let i = 0; i < 4; i++) cells.push([(i % 2) * 512, 512 + Math.floor(i / 2) * 256, 512, 256]);
    const txt = (s, x, y, size, col, w = 600, al = 'center') => {g.font = `${w} ${size}px ${F}`; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y);};
    // 0：楼层导览（深底金字，每层一行）
    {const [x, y, w, h] = cells[0]; g.fillStyle = '#26211d'; g.fillRect(x, y, w, h); g.fillStyle = C.gold; g.fillRect(x + 16, y + 70, w - 32, 2); txt('楼层导览', x + w / 2, y + 42, 30, '#f4e6c8');
      L.levels.slice().reverse().forEach((lv, i) => {const yy = y + 110 + i * 78; g.fillStyle = 'rgba(210,171,94,.18)'; g.fillRect(x + 16, yy - 26, 56, 52); txt(lv.name, x + 44, yy, 26, '#f4e6c8', 700);
        const sub = (D.levels[lv.k].sub || '').split(/[、，,·\s]+/).filter(Boolean); txt(sub.slice(0, 2).join(' · '), x + 84, yy - 11, 17, '#efe6d6', 400, 'left'); txt(sub.slice(2, 4).join(' · '), x + 84, yy + 13, 17, '#bfb3a0', 400, 'left');});}
    // 1～3：广告灯箱（自拟活动，不写品牌）
    [['冬日新品', '暖色系 · 全场上新', ['#f3d9c4', '#c9805e']], ['新春市集', '下沉花园 · 周末开市', ['#e9e2c8', '#7f9a6a']], ['会员日', '积分翻倍 · 每月 18 日', ['#e6dbe8', '#8a6a9a']]].forEach(([t1, t2, [c0, c1]], i) => {
      const [x, y, w, h] = cells[1 + i], gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.globalAlpha = .35; g.fillStyle = '#ffffff'; for (let k = 0; k < 5; k++) {g.beginPath(); g.arc(x + 40 + rnd() * (w - 80), y + 120 + rnd() * 220, 18 + rnd() * 50, 0, 7); g.fill();} g.globalAlpha = 1;
      txt(t1, x + w / 2, y + h - 130, 40, '#ffffff', 700); g.fillStyle = '#ffffff'; g.fillRect(x + 70, y + h - 98, w - 140, 2); txt(t2, x + w / 2, y + h - 72, 17, '#fffaf2', 400);});
    // 4～6：茶饮菜单（黑底白字，饮品名 + 价钱，不画标志）
    [['当季鲜果', [['多肉葡萄', 29], ['芝芝莓莓', 28], ['烤黑糖波波', 19], ['满杯红柚', 25]]], ['醇香奶茶', [['芝芝金凤茶王', 23], ['烤黑糖奶茶', 19], ['椰椰芒芒', 26], ['轻芝绿妍', 19]]], ['纯茶', [['金凤茶王', 16], ['绿妍', 13], ['四季春', 13], ['雪山乌龙', 15]]]].forEach(([t1, list], i) => {
      const [x, y, w, h] = cells[4 + i]; g.fillStyle = '#18181a'; g.fillRect(x, y, w, h); txt(t1, x + 30, y + 34, 26, '#ffffff', 700, 'left'); g.fillStyle = '#ffffff'; g.fillRect(x + 30, y + 58, w - 60, 1);
      list.forEach(([n, pr], j) => {txt(n, x + 34, y + 92 + j * 40, 21, '#e8e8e8', 400, 'left'); txt('¥' + pr, x + w - 34, y + 92 + j * 40, 21, '#ffffff', 600, 'right');});});
    // 7：横幅广告
    {const [x, y, w, h] = cells[7], gr = g.createLinearGradient(x, y, x + w, y); gr.addColorStop(0, '#2b2522'); gr.addColorStop(1, '#5a4a3a'); g.fillStyle = gr; g.fillRect(x, y, w, h); txt('臻选腕表珠宝', x + w / 2, y + h / 2 - 16, 40, '#f4e6c8', 700); txt('L1 中庭南侧', x + w / 2, y + h / 2 + 30, 18, C.gold, 400);}
    t.needsUpdate = true;
    const m = new T.MeshBasicMaterial({map: t, color: '#ece6dc', side: T.DoubleSide}); m.userData.toy = true; own.mat.push(m);
    return {m, uv: i => {const [x, y, w, h] = cells[i]; return [x / S, 1 - (y + h) / S, (x + w) / S, 1 - y / S];}};})();
  yield;
  // 竖直贴图片：中心 (x, y, z)，朝 (nx, nz)，宽 w 高 h，uv = [u0, v0, u1, v1]
  const cardG = (x, y, z, nx, nz, w, h, uv) => {const g = new T.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) ? uv[2] : uv[0], u.getY(i) ? uv[3] : uv[1]);
    g.rotateY(Math.atan2(nx, nz)); g.translate(x, y, z); return g;}, card = (m, ...a) => put(m, cardG(...a));
  // 栅格里标挡人（转过的矩形，四个角）
  const markBlk = (k, pts) => {const R = L.raster; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of pts) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);}
    for (let j = Math.max(0, Math.floor((z0 - R.z0) / CELL)); j <= Math.min(R.H - 1, Math.ceil((z1 - R.z0) / CELL)); j++) for (let i = Math.max(0, Math.floor((x0 - R.x0) / CELL)); i <= Math.min(R.W - 1, Math.ceil((x1 - R.x0) / CELL)); i++)
      if (pip(pts, R.x0 + (i + .5) * CELL, R.z0 + (j + .5) * CELL)) {const q = j * R.W + i; if (blkLog && !(R.lv[k][q] & 2)) blkLog.push(q); R.lv[k][q] |= 2;}};
  let blkLog = null;   // 分层搭的店：记下这家店新标的挡人格，拆的时候还原
  const blkUV = (k, u, v, wu, dv, m = .25, VV = V) => {const c = [[u - wu / 2 - m, v - dv / 2 - m], [u + wu / 2 + m, v - dv / 2 - m], [u + wu / 2 + m, v + dv / 2 + m], [u - wu / 2 - m, v + dv / 2 + m]]; markBlk(k, c.map(([a, b]) => {const p = VV.W(a, 0, b); return [p[0], p[2]];}));};
  // 做完的店：门头中点为原点，u 沿门头、v 往店里；hw、深度按铺位实际形状收（弧形门头、斜隔墙）
  const STAFF_CHEST = 1.0, STAFF_SHOW = .12;   // 店员胸口离脚多高（toyfolk 量的）、胸口要高出台面多少
  const fitOut = function* (o, fn, y, Hc, k, V, sink) {
    const {w, hw, Dd, nx, nz} = shopFrame(o); let ent = null;
    V.frame(Object.assign({y0: y}, w));
    const dr0 = o.doors && o.doors[0], doorU = dr0 ? (dr0.x - w.mx) * w.tx + (dr0.z - w.mz) * w.tz : undefined;   // 门在门头上的位置（店里摆东西要给门留路）
    const O = {V, w, y0: y, hw, D: Dd, Hc, doorU, name: o.name, cat: o.cat, type: o.type, r: rnd, staff: [], guest: [], look: o.look, goods: o.goods,
      blk: (u, v, wu, dv) => blkUV(k, u, v, wu, dv, .25, V),
      neon: (text, u, yy, v, ww) => {const p = V.W(u, yy, v - .03), r = sign.put(text, ''); sink(r.m, cardG(p[0], p[1], p[2], nx, nz, ww, ww * 96 / 512, r));},
      menu: (i, u, yy, v, ww, hh) => {const p = V.W(u, yy, v); sink(PA.m, cardG(p[0], p[1], p[2], nx, nz, ww, hh, PA.uv(4 + ((i + 1) % 3))));},
      plant: (u, v) => {V.cyl(u, 0, v, .32, .6, '#2a2b2f', 14); V.cyl(u, .6, v, .3, .02, '#4a3c30', 14); for (let i = 0; i < 6; i++) V.cone(u + (rnd() - .5) * .3, .6, v + (rnd() - .5) * .3, .22, 1.1 + rnd() * .7, ['#3f7a3a', '#5a9a48', '#2f6a3a'][i % 3], 6); blkUV(k, u, v, .7, .7, .25, V);}};
    const sv = D.styled && D.styled[o.name], st = M.STYLES && sv && M.STYLES[!sv.t ? sv : /^(beauty|home|jewel|glasses|bag|shoe|acc)$/.test(sv.t) ? 'shop' : sv.t]; if (sv && sv.t) O.cfg = sv; if (st) O.D = Dd - .14; /* 有几家背后的商场墙向店内凸出约 17 厘米，后墙往前收 */ const S = st ? yield* st(O, T) : null;   // 样板店：整套换成 mall_style.js（站位、挡人、试衣间一样回传）
    // 记下店里画的台面（落地、高 0.7～1.3 米的盒子，在店的坐标框里），画完给店员垫站台
    const ctr = [], box0 = V.box, fr0 = V.frame; let inShop = true;
    V.frame = f => {inShop = !!f && Math.abs(f.mx - w.mx) < 1e-6 && Math.abs(f.mz - w.mz) < 1e-6 && Math.abs(f.tx - w.tx) < 1e-6 && Math.abs(f.tz - w.tz) < 1e-6; return fr0(f);};
    V.box = (u, yy, v, ww, hh, dd, ...rest) => {if (inShop && yy < .06 && hh > .7 && hh < 1.3 && ww > .3 && dd > .25 && !rest[1]) ctr.push([u, v, ww, dd, yy + hh]); return box0(u, yy, v, ww, hh, dd, ...rest);};
    M.lab = '铺位 ' + o.lk + ' 店内'; if (!S) {try {yield* fn(O);} finally {V.box = box0; V.frame = fr0;}} V.box = box0; V.frame = fr0; M.lab = '铺位 ' + o.lk + ' 店内收尾'; yield; V.frame(Object.assign({y0: y}, w));
    // 店员站在吧台 / 收银台后面：台面比胸口高就垫一块木站台（店员跟着抬高），至少露出胸口以上（胸口离脚约 1 米，要高出台面 0.12 米）
    if (!S && D.theme) O.staff = O.staff.map(([u, v]) => {let top = 0, back = -1e9; for (const [cu, cv, cw, cd, ct] of ctr) if (Math.abs(u - cu) < cw / 2 + .25 && cv < v && v - (cv + cd / 2) < 1.3 && v - (cv + cd / 2) > -.05 && ct > top) {top = ct; back = cv + cd / 2;}
      const dy = Math.min(.6, Math.round((top + .12 - 1.0) * 20) / 20); if (top === 0 || dy < .05) return [u, v];
      const v0 = Math.max(v - .45, back + .03), v1 = v + .45; V.box(u, 0, (v0 + v1) / 2, .95, dy, v1 - v0, '#8a6a48'); V.box(u, dy - .02, (v0 + v1) / 2, .97, .03, v1 - v0 + .02, '#a07a52'); O.blk(u, (v0 + v1) / 2, .95, v1 - v0);
      (M.staffLift = M.staffLift || []).push(o.name + ' ' + dy); return [u, v, dy];});
    if (S) {const me = S.group, [sx, sz] = [w.mx - w.nx * Dd / 2, w.mz - w.nz * Dd / 2]; me.name = '店里:' + o.name; me.visible = false; root.add(me); me.updateMatrixWorld(true);
      ent = {me, x: sx, z: sz, y, o, g: {dispose: S.free, attributes: {position: {count: S.verts}}}}; B.shops.push(ent); M.shopTris = (M.shopTris || 0) + S.verts / 3;}
    // 店里的东西单独一个网格：人走近这家店（同一层、28 米内）才画（帧钩子里开关）
    {const g = V.geometry(); if (g) {own.geo.push(g); const me = new T.Mesh(g, vcM); me.matrixAutoUpdate = false; me.visible = false; me.name = '店里:' + o.name; root.add(me); me.updateMatrixWorld(true);
      const [sx, sz] = [w.mx - w.nx * Dd / 2, w.mz - w.nz * Dd / 2]; ent = {me, x: sx, z: sz, y, g, o}; B.shops.push(ent); M.shopTris = (M.shopTris || 0) + g.attributes.position.count / 3;}}
    // 后排：天花灯带、侧墙护墙板在 SHOP2 里；这里补店里的地面、两侧墙面板（浅色），让门口看进去是满的
    o.fit = {w, hw, D: Dd, staff: O.staff, guest: O.guest, queue: O.queue, room: O.room, mirror: O.mirror}; return ent;};

  // 一层的店里：离玩家近的先搭；店招、菜单卡并成本层一块；店员、客人、排队加进人群；互动点打开
  B.todo = {}; B.lvd = {};
  // 排队的人走出店、绕回队尾：建造时在栅格上寻一次路（A*，8 邻接，挡人格不走，离别的排队位置 0.5 米内加价），拉直成几个路点；不每帧寻路
  const route = (k, a, b, avoid) => {const R = L.raster, A = R.lv[k], W = R.W, cell = (x, z) => [Math.floor((x - R.x0) / CELL), Math.floor((z - R.z0) / CELL)];
    const [ai, aj] = cell(a[0], a[1]), [bi, bj] = cell(b[0], b[1]), m = 12, i0 = Math.max(1, Math.min(ai, bi) - m), i1 = Math.min(W - 2, Math.max(ai, bi) + m), j0 = Math.max(1, Math.min(aj, bj) - m), j1 = Math.min(R.H - 2, Math.max(aj, bj) + m);
    const near = (i, j) => Math.hypot(i - ai, j - aj) < 4.5 || Math.hypot(i - bi, j - bj) < 4.5, fl = (i, j) => !!(A[j * W + i] & 1);   // 起终点 1 米内可以穿挡人格的边（家具外 0.25 米的余量）
    const bl = (i, j) => !!(A[j * W + i] & 2), core = (i, j) => bl(i, j) && bl(i + 1, j) && bl(i - 1, j) && bl(i, j + 1) && bl(i, j - 1);   // 家具本体：挡人格往里再一格还挡着
    const ok = (i, j) => {const v = A[j * W + i]; return (v & 1) && (!(v & 2) || (near(i, j) && !core(i, j)));}, hard = (i, j) => bl(i, j) && !near(i, j), pen = (i, j) => {const x = R.x0 + (i + .5) * CELL, z = R.z0 + (j + .5) * CELL; let p = 0; for (const q of avoid) if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < .42) p += 14; return p;};
    const key = (i, j) => j * W + i, g = new Map([[key(ai, aj), 0]]), from = new Map(), open = [[0, ai, aj]], done = new Set(); let n = 0;
    const push = e => {open.push(e); let i = open.length - 1; while (i) {const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p;}};   // 小顶堆
    const pop = () => {const top = open[0], last = open.pop(); if (open.length) {open[0] = last; let i = 0; for (;;) {const l = i * 2 + 1, r = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m;}} return top;};
    while (open.length && n++ < 6000) {const [, i, j] = pop(), kk = key(i, j); if (done.has(kk)) continue; done.add(kk);
      if (i === bi && j === bj) {const pts = []; let c = kk; while (c !== undefined) {pts.push([R.x0 + (c % W + .5) * CELL, R.z0 + (Math.floor(c / W) + .5) * CELL]); c = from.get(c);} pts.reverse(); pts[0] = a; pts[pts.length - 1] = b;
        // 拉直：能直线看到（沿线每 0.1 米都可走）就跳过中间点
        const see = (p, q) => {const L2 = Math.hypot(q[0] - p[0], q[1] - p[1]), N = Math.ceil(L2 / .1); for (let t = 1; t < N; t++) {const [ci, cj] = cell(p[0] + (q[0] - p[0]) * t / N, p[1] + (q[1] - p[1]) * t / N); if (!ok(ci, cj) || pen(ci, cj)) return false;} return true;};
        const out = [pts[0]]; let cur = 0; while (cur < pts.length - 1) {let nx = pts.length - 1; while (nx > cur + 1 && !see(pts[cur], pts[nx])) nx--; out.push(pts[nx]); cur = nx;} return out.slice(1);}
      for (const [di, dj, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) {const ni = i + di, nj = j + dj; if (ni < i0 || ni > i1 || nj < j0 || nj > j1) continue;
        const goal = ni === bi && nj === bj; if (!goal && (!fl(ni, nj) || core(ni, nj))) continue; if (di && dj && (!fl(i + di, j) || !fl(i, j + dj) || core(i + di, j) || core(i, j + dj)) && !goal) continue;
        const nk = key(ni, nj), ng = g.get(kk) + w + pen(ni, nj) + (hard(ni, nj) ? 40 : 0); if (ng < (g.get(nk) ?? 1e9)) {g.set(nk, ng); from.set(nk, kk); push([ng + Math.hypot(ni - bi, nj - bj), ni, nj]);}}}
    return null;};
  B.lvBuild = function* (k) {const lvd = B.lvd[k] = {k, shops: [], meshes: [], geo: [], log: [], folk: null, ready: false}, cards = new Map(), p = ctx.camera.position, [px, pz] = toL(p.x, p.z);
    const dd = o => {const c = o.c || (o.doors[0] ? [o.doors[0].x, o.doors[0].z] : [0, 0]); return Math.hypot(c[0] - px, c[1] - pz);}, list = (B.todo[k] || []).slice().sort((a, b) => dd(a.o) - dd(b.o));
    try {for (const t of list) {M.lab = '分层 ' + k + ' ' + t.o.name; const Vk = vkit(T); Vk.lod = 16; blkLog = lvd.log;
        const e = yield* fitOut(t.o, t.fn, t.y, t.Hc, k, Vk, (m, g) => {let a = cards.get(m); if (!a) cards.set(m, a = []); a.push(g);}); blkLog = null; Vk.dispose?.();
        if (e) {lvd.shops.push(e); lvd.geo.push(e.g); M.shopTris = (M.shopTris || 0) + e.g.attributes.position.count / 3;} yield;}
      for (const [m, gl] of cards) {const g = mergeGeoms(T, gl); for (const q of gl) q.dispose(); if (!g) continue; lvd.geo.push(g); const me = new T.Mesh(g, m); me.matrixAutoUpdate = false; me.name = '店招菜单:' + k; root.add(me); me.updateMatrixWorld(true); lvd.meshes.push(me); yield;}
      M.lab = '分层 ' + k + ' 人'; const items = [], queues = [], out0 = [];
      for (const t of list) {const o = t.o; if (!o.fit) continue; const {w} = o.fit, Pw = (u, v) => [w.mx + w.tx * u - w.nx * v, w.mz + w.tz * u - w.nz * v], out = Math.atan2(w.nx, w.nz), y = t.y;
        for (const [u, v, dy] of o.fit.staff) {const [x, z] = Pw(u, v); items.push({x, y: y + (dy || 0), z, ry: out, k, staff: 1});}
        for (const [u, v] of o.fit.guest) {const [x, z] = Pw(u, v); items.push({x, y, z, ry: out + Math.PI + (rnd() - .5) * 1.6, k});}
        if (o.fit.queue && o.fit.queue.length) {const Qa = o.fit.queue, id = k + ':' + o.name, u0 = Qa[0][0], side = u0 < 0 ? .9 : -.9;   // 排队：人朝柜台；隔一阵往前挪，最前面的从侧边走出店门、再从队尾排进来（mall_folk.js）
          const QP = Qa.map(([u, v]) => Pw(u, v)), lane = [Pw(u0 + side, Qa[0][1]), Pw(u0 + side, Qa[Qa.length - 1][1] - .4)], dr = o.doors[0], inside = dr ? [dr.x - w.nx * .7, dr.z - w.nz * .7] : Pw(0, .5), exit = dr ? [dr.x + w.nx * 1.6, dr.z + w.nz * 1.6] : Pw(0, -1.6);   // 进出走真门（门头中点常被窗边吧台挡着）
          yield; const outP = route(k, QP[0], exit, QP.slice(1)); yield; const backP = route(k, exit, QP[QP.length - 1], QP.slice(0, -1)); if (!outP || !backP) M.qNoRoute = (M.qNoRoute || 0) + 1;
          queues.push({id, k, ry: out + Math.PI, pts: QP, lane, inside, exit, outPath: outP, backPath: backP}); yield;
          Qa.forEach(([u, v], j) => {const [x, z] = Pw(u, v); items.push({x, y, z, ry: out + Math.PI, k, queue: {id, idx: j}});});}}
      yield; if (B.crowd && B.crowd.add) lvd.folk = B.crowd.add(items.map((o, i) => {const v = (i * 5 + k * 3 + 1) % 8; return {...o, s: 1, v: D.theme && o.staff && v === 6 ? 1 : v};}), queues);
      for (const t of list) {const sp = M.spotBy && M.spotBy.get(t.o); if (sp && t.o.fit) delete sp.dy;}
      lvd.ready = true; M.lvBuilt = (M.lvBuilt || 0) + 1;}
    finally {blkLog = null;}};
  B.lvDrop = k => {const d = B.lvd[k]; if (!d) return; delete B.lvd[k]; const R = L.raster, a = R.lv[k];
    for (const e of d.shops) {root.remove(e.me); const i = B.shops.indexOf(e); if (i >= 0) B.shops.splice(i, 1); e.o.fit = null; const sp = M.spotBy && M.spotBy.get(e.o); if (sp) sp.dy = -1;}
    for (const me of d.meshes) root.remove(me); for (const g of d.geo) g.dispose(); for (const q of d.log) a[q] &= ~2;
    if (d.folk && B.crowd && B.crowd.remove) B.crowd.remove(d.folk); M.lvDropped = (M.lvDropped || 0) + 1;};
  // ---- 样板层公共区（D.theme）：金柱、店招底板、SM / 万象城同款导览牌和长椅花箱 ----
  const goldPost = (TH, x, z, tx, tz, nx, nz, y, H) => {V.frame({mx: x, mz: z, tx, tz, nx, nz, y0: y});   // v 负方向朝走道
    V.box(0, 0, 0, .96, .16, .58, TH.deep); V.box(0, .16, 0, .88, .5, .52, TH.main); V.box(0, .66, 0, .96, .07, .58, TH.gold); V.box(0, .73, 0, .64, H - 1.2, .42, '#f4c566');
    for (const u of [-.18, 0, .18]) V.box(u, .84, -.215, .06, H - 1.45, .02, '#ffe2a0'); V.box(0, H - .47, 0, .86, .12, .52, TH.gold); V.box(0, H - .35, 0, .78, .35, .48, TH.cream);};
  const signBoard = (TH, x, z, nx, nz, y, cy, w, h) => {V.frame({mx: x + nx * .04, mz: z + nz * .04, tx: -nz, tz: nx, nx, nz, y0: y});
    V.box(0, cy - y - h / 2 - .13, .02, w + .34, h + .26, .04, TH.gold); V.box(0, cy - y - h / 2 - .08, 0, w + .22, h + .16, .06, C.sign);};
  let dirM = null, themedN = 0;
  const themed = (kind, px, pz, nx, nz, y, k) => {const lounge = B.lounge || (B.lounge = M.GAL.mallLounge(root, D.theme.key)); if (!lounge) return false;
    const d = kind === 'bench' ? .78 : .55, X = px + nx * d, Z = pz + nz * d, ry = Math.atan2(nx, nz), n0 = root.children.length, me = [];
    if (kind === 'bench') lounge.rest(X, y, Z, ry, ++themedN); else {lounge.kiosk(X, y, Z, ry, k);
      if (!dirM) {const [c, g] = ctx.cv(512, 1024), shops = L.levels.flatMap(l => l.plots.filter(o => o.name && !SVC(o)).map(o => ({y: l.y, shop: {name: o.name}})));
        M.GAL.mallDirectory(g, 512, 1024, {name: D.theme.key}, L.levels.map(l => l.y), shops, []); const t = tex(ctx.ctex(c)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
        dirM = MS({map: t, color: '#888888', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, roughness: .6});}
      for (const s of [1, -1]) {const g = new T.PlaneGeometry(.68, 1.33); own.geo.push(g); const m = new T.Mesh(g, dirM); m.position.set(X + nx * s * .125, y + 1.4, Z + nz * s * .125); m.rotation.y = ry + (s > 0 ? 0 : Math.PI); root.add(m);}}
    const ring = nearVoid({attributes: {position: {array: [X, y, Z]}}});
    for (const m of root.children.slice(n0)) {m.userData.lv = k; m.userData.ring = ring; B.lvMesh.push(m); if (m.isLOD && m.levels[1]) m.levels[1].distance = 60;}
    V.frame({mx: X, mz: Z, tx: -nz, tz: nx, nx, nz, y0: y}); if (kind === 'bench') blkUV(k, 0, 0, 4.2, 1.1); else blkUV(k, 0, 0, .9, .5); return true;};
  // ---- 样板层的空墙（核心筒、外墙、店的侧墙朝走道那面）：照样板店内的做法，金踢脚 + 主色护墙板 + 金线，隔 2.5 米一组木格栅 / 画框 / 灯箱 ----
  function* dressBlank(lv, y) {M.lab = '空墙装饰'; const k = lv.k, R = L.raster, TH = D.theme, G0 = TH.gold, walk = (x, z) => {const a = R.at(k, x, z); return (a & 1) && !(a & 2) && lv.public.some(p => pip(p.poly, x, z));};
    const keep = []; for (const o of lv.plots) for (const d of o.doors) keep.push([d.x, d.z, 1.9]); for (const d of L.doors) if (d.k === k) keep.push([(d.seg[0][0] + d.seg[1][0]) / 2, (d.seg[0][1] + d.seg[1][1]) / 2, 3]);
    for (const lf of L.lifts) keep.push([lf.hx, lf.hz, 3.6]);
    const fronts = lv.plots.flatMap(o => [...o.fronts, ...(o.backs || [])]), seen = new Set();
    const src = [...lv.cores.flatMap(c => c.poly.map((p, i) => [p, c.poly[(i + 1) % c.poly.length], .16])),
      ...lv.shellWalls.map(q => inset(q, .17)).filter(q => !(k === D.ground && q.every(p => Math.abs(L.G.rOf(p[0], p[1]) - D.shell.arcR) < .5))).map(q => [q[0], q[1], .16]),
      ...lv.plots.flatMap(o => o.sides.filter(q => !o.backs || !o.backs.includes(q)).map(q => [q[0], q[1], .11]))];
    let acc = .9, idx = 0, last = null;
    for (const [a, b, off] of src) {const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < .05) continue; const tx = dx / len, tz = dz / len, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const key = mx.toFixed(1) + ',' + mz.toFixed(1); if (seen.has(key)) continue; seen.add(key);
      if (!last || Math.hypot(last[0] - a[0], last[1] - a[1]) > .3) acc = Math.min(1.1, len / 2); last = b;
      if (fronts.some(([fa, fb]) => segD2(mx, mz, fa, fb) < .16)) continue;
      for (const sg of [1, -1]) {const nx = -tz * sg, nz = tx * sg; if (!walk(mx + nx * .75, mz + nz * .75)) continue;
        V.frame({mx, mz, tx, tz, nx, nz, y0: y});
        V.box(0, 0, -off - .02, len + .04, .12, .04, G0); V.box(0, .12, -off - .012, len + .02, .95, .024, TH.main); V.box(0, 1.07, -off - .025, len + .03, .05, .05, G0); V.box(0, 3.48, -off - .02, len + .03, .05, .04, G0); V.box(0, 3.53, -off - .012, len + .02, .22, .024, TH.main);
        for (let t = acc; t < len; t += 2.5) {const x = a[0] + tx * t, z = a[1] + tz * t;
          if (![-.85, .85].every(l => walk(x + nx * .75 + tx * l, z + nz * .75 + tz * l)) || keep.some(([px, pz, r]) => Math.hypot(px - x, pz - z) < r)) continue;
          V.frame({mx: x, mz: z, tx, tz, nx, nz, y0: y}); const kind = idx++ % 3, v = -off;
          if (kind === 0) {V.box(0, 1.3, v - .018, 1.7, 1.95, .036, '#8a4a26'); for (let u = -.76; u <= .77; u += .138) V.box(u, 1.37, v - .048, .062, 1.81, .03, '#dc9a52'); for (const yy of [1.3, 3.2]) V.box(0, yy, v - .06, 1.76, .06, .05, G0);}
          else if (kind === 1) {V.box(0, 1.38, v - .022, 1.42, 1.72, .044, G0); V.box(0, 1.46, v - .048, 1.26, 1.56, .016, '#ffe9c2'); V.box(0, 2.1, v - .058, 1.26, .92, .012, '#9fd3e2');
            for (let j = 0; j < 4; j++) V.box(-.22, 1.56 + j * .17, v - .068, .72 - j * .18, .17, .012, TH.main); for (let j = 0; j < 3; j++) V.box(.28, 1.56 + j * .14, v - .08, .58 - j * .18, .14, .012, '#2f7d73'); V.ball(.3, 2.66, v - .05, .13, '#ffc24f', 1); V.box(0, 3.16, v - .1, .7, .05, .09, G0); V.box(0, 3.12, v - .1, .6, .03, .07, '#fff3c8');}
          else {V.box(0, 1.34, v - .022, 1.2, 1.84, .044, G0); const q = V.W(0, 2.26, v - .052); card(PA.m, q[0], q[1], q[2], nx, nz, 1.06, 1.7, PA.uv(1 + (idx / 3 | 0) % 3));}}
        break;}
      let t = acc; while (t < len) t += 2.5; acc = t - len;
      if (idx % 8 === 7) {const g = V.geometry(); if (g) put(vcM, g); yield;}}
    {const g = V.geometry(); if (g) put(vcM, g);} yield;}
  // ---- 远处店的底景：店内细节 22 米外不画，这里每家放一套低模（彩色后墙、层板陈列、展台），走近换成细节 ----
  const FARC = {drink: '#17887d', cake: '#c2813a', dine: '#b4472e', eat: '#b4472e', cloth: '#97223f', bag: '#b4642e', watch: '#24406a', jewel: '#24406a', beauty: '#bd5474', book: '#2f6a4a', flower: '#4f8a44', market: '#397a38'};
  const FARG = ['#e2574c', '#f2b134', '#2f7d73', '#3d5a9a', '#f6e8cf', '#c2547a', '#8a5a3a', '#4f8a44'];
  const farShop = (o, y, k) => {const {w, hw, Dd} = shopFrame(o), U = hw - .3, Db = Dd - .24; if (U < .8 || Db < 1.6) return;
    const cols = Object.values(FARC), c = FARC[o.cat] || cols[[...o.name].reduce((q, ch) => q + ch.charCodeAt(0), 0) % cols.length]; let n = o.name.length;
    V.frame(Object.assign({y0: y}, w));
    V.box(0, .03, Db / 2 + .15, U * 2, .02, Db - .3, '#f4dcae'); V.box(0, .05, Db / 2 + .2, Math.min(1.8, U), .02, Db - .9, c);
    V.box(0, .05, Db, U * 2, 3.3, .06, c); V.box(0, 3.35, Db, U * 2, .95, .06, '#ffe6bd'); V.box(0, 3.33, Db - .045, U * 2, .06, .03, '#e0a94f'); V.box(0, 3.62, Db - .045, U * 1.2, .2, .02, '#fff6da');
    for (const yy of [.85, 1.55, 2.25]) {V.box(0, yy, Db - .15, U * 1.7, .06, .26, '#e0a94f'); for (let u = -U * .8; u <= U * .8; u += .4, n++) V.box(u, yy + .06, Db - .15, .24, .26 + (n * 7 % 3) * .08, .18, FARG[n * 3 % 8]);}
    for (const e of [-1, 1]) {V.box(e * U, .05, Db / 2 + .25, .05, 3.3, Db - .7, '#ffe2b6'); V.box(e * (U - .04), .05, Db / 2 + .25, .04, 1.0, Db - .7, c);
      const u = e * Math.min(1.8, U - .75), v = Db * .52; V.box(u, .05, v, 1.2, .72, .76, c); V.box(u, .77, v, 1.3, .06, .86, '#fff2d8'); for (let j = 0; j < 3; j++) V.box(u - .36 + j * .36, .83, v, .24, .2 + (j % 2) * .12, .24, FARG[(n + j * 3) % 8]);}
    const g = V.geometry(); if (!g) return; own.geo.push(g); const me = new T.Mesh(g, vcM); me.matrixAutoUpdate = false; me.userData.lv = k; me.userData.ring = nearVoid(g); root.add(me); B.far.push(me); o.farMe = me;};
  // 公共区长墙：每 8.5 米看一处，离墙 0.8～3.6 米都是走道、离门和扶梯口 3.5 米以外，才摆东西（轮流：灯箱、长椅花槽、导览屏、灯箱、绿植）
  const KINDS = ['light', 'bench', 'panel', 'kiosk', 'light', 'plant', 'panel'];
  function* dressWalls(lv, y, yUp) {M.lab = '公共区摆设'; const k = lv.k, R = L.raster, walk = (x, z) => {const a = R.at(k, x, z); return (a & 1) && !(a & 2) && lv.public.some(p => pip(p.poly, x, z));};
    const keep = []; for (const o of lv.plots) for (const d of o.doors) keep.push([d.x, d.z]); for (const d of L.doors) if (d.k === k) keep.push([(d.seg[0][0] + d.seg[1][0]) / 2, (d.seg[0][1] + d.seg[1][1]) / 2]);
    for (const e of L.esc) if (e.k === k || e.k + 1 === k) keep.push(e.pt(-1, 0), e.pt(e.len + 1, 0)); for (const lf of L.lifts) keep.push([lf.hx, lf.hz]);
    const segs = [...lv.cores.flatMap(c => c.poly.map((p, i) => [p, c.poly[(i + 1) % c.poly.length]])), ...lv.shellWalls.map(s => inset(s, .17)).filter(s => !(k === D.ground && s.every(p => Math.abs(L.G.rOf(p[0], p[1]) - D.shell.arcR) < .5))), ...lv.plots.flatMap(o => o.backs && o.backs.length ? o.sides.filter(s => !o.backs.includes(s)) : o.sides)];
    // 弧墙切得很碎：首尾相接、方向差不到 12° 的小段并成一段（最长 12 米），弦离墙不到 0.2 米
    const segs2 = []; for (const s of segs) {const l = segs2[segs2.length - 1];
      if (l && Math.hypot(l[1][0] - s[0][0], l[1][1] - s[0][1]) < .05) {const a1 = Math.atan2(l[1][1] - l[0][1], l[1][0] - l[0][0]), a2 = Math.atan2(s[1][1] - s[0][1], s[1][0] - s[0][0]); let da = Math.abs(a1 - a2); if (da > Math.PI) da = 2 * Math.PI - da;
        if (da < .21 && Math.hypot(s[1][0] - l[0][0], s[1][1] - l[0][1]) < 12) {segs2[segs2.length - 1] = [l[0], s[1]]; continue;}}
      segs2.push(s);}
    let n = k * 2, placed = 0, segN = 0; const fronts = lv.plots.flatMap(o => o.fronts);
    for (const s of segs2) {const dx = s[1][0] - s[0][0], dz = s[1][1] - s[0][1], len = Math.hypot(dx, dz); if (len < 3.5) continue; const tx = dx / len, tz = dz / len;
      for (const t of len < 8 ? [len / 2] : Array.from({length: Math.floor((len - 6) / 6) + 1}, (_, i) => 3 + i * 6)) {const px = s[0][0] + tx * t, pz = s[0][1] + tz * t;
        for (const sg of [1, -1]) {const nx = -tz * sg, nz = tx * sg, at = (d, l = 0) => walk(px + nx * d + tx * l, pz + nz * d + tz * l);
          if (!at(.8)) continue; if (keep.some(([x, z]) => Math.hypot(x - px, z - pz) < 2.6)) break;
          let kind = KINDS[n % KINDS.length]; const roomy = [.8, 1.6, 2.4, 3.6].every(d => at(d)) && [-2.8, 2.8].every(l => at(.8, l) && at(1.6, l));
          if ((kind === 'bench' || kind === 'plant' || kind === 'kiosk') && !roomy) kind = 'light';
          // 树、花槽、小亭子高，别站在店门面前 2.4 米内（挡招牌）：这一处跳过，留给下一处
          if ((kind === 'bench' || kind === 'plant' || kind === 'kiosk') && fronts.some(([fa, fb]) => segD2(px + nx * 1.2, pz + nz * 1.2, fa, fb) < 2.4 * 2.4)) continue; if ((kind === 'light' || kind === 'panel') && ![-1.4, 1.4].every(l => at(.8, l))) break;
          if (D.theme && D.theme.levels.includes(k) && (kind === 'light' || kind === 'panel')) break;   // 样板层墙面由 dressBlank 做
          if (D.theme && D.theme.levels.includes(k) && (kind === 'bench' || kind === 'kiosk') && themed(kind, px, pz, nx, nz, y, k)) {n++; placed++; break;}
          const f = {x: px + nx * .16, z: pz + nz * .16, nx, nz}, res = wallProp(V, kind, f, y, rnd); n++; placed++;
          for (const g of res.glow || []) {const p = V.W(g[0], g[1] + g[3] / 2, g[4]); card(PA.m, p[0], p[1], p[2], nx, nz, g[2], g[3], PA.uv(1 + ((n + (g[0] > 0)) % 3)));}
          if (res.screen) {const [u, yy, v, w, h] = res.screen, p = V.W(u, yy, v); card(PA.m, p[0], p[1], p[2], nx, nz, w, h, PA.uv(0));}
          if (res.blk) blkUV(k, ...res.blk);
          break;}}
      if (++segN % 6 === 0) {const g = V.geometry(); if (g) put(vcM, g); yield;}}
    M.props = (M.props || 0) + placed;}
  // ---- 样板层中庭：沿栏杆外侧摆长椅花槽、导览屏（避开店门、扶梯口、直梯），最多 6 处，相隔 11 米以上 ----
  function dressAtrium(lv, y) {const k = lv.k; if (!D.theme || !D.theme.levels.includes(k) || k < D.ground) return; const R = L.raster, walk = (x, z) => {const a = R.at(k, x, z); return (a & 1) && !(a & 2) && lv.public.some(p => pip(p.poly, x, z));};
    const keep = []; for (const o of lv.plots) for (const d of o.doors) keep.push([d.x, d.z]); for (const e of L.esc) if (e.k === k || e.k + 1 === k) keep.push(e.pt(-1, 0), e.pt(e.len + 1, 0), e.pt(e.len / 2, 0)); for (const lf of L.lifts) keep.push([lf.hx, lf.hz]);
    const fronts = lv.plots.flatMap(o => o.fronts), done = []; let n = 0;
    for (const poly of lv.voids) for (let i = 0; i < poly.length && done.length < 6; i++) {const a = poly[i], b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!len) continue; const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, ex = (a[0] + b[0]) / 2, ez = (a[1] + b[1]) / 2;
      const sg = pip(poly, ex - tz * .4, ez + tx * .4) ? -1 : 1, nx = -tz * sg, nz = tx * sg, at = (d, l) => walk(ex + nx * d + tx * l, ez + nz * d + tz * l);
      if (![1, 2, 3, 4].every(d => [-2.4, 0, 2.4].every(l => at(d, l)))) continue; const cx = ex + nx * 1.7, cz = ez + nz * 1.7;
      if (done.some(([x, z]) => Math.hypot(x - cx, z - cz) < 11) || keep.some(([x, z]) => Math.hypot(x - cx, z - cz) < 4) || fronts.some(([fa, fb]) => segD2(cx, cz, fa, fb) < 3 * 3)) continue;
      if (themed(n % 3 === 2 ? 'kiosk' : 'bench', ex + nx * 1.0, ez + nz * 1.0, nx, nz, y, k)) {done.push([cx, cz]); n++;}}
    M.atrium = (M.atrium || 0) + n;}
  // ---- 样板层中庭外侧的开阔地（总策划 12-23：L2 大片空着）：休息区、快闪台、花树座，走近（34 米内、同一层）才画 ----
  function dressPlaza(lv, y) {const k = lv.k, TH = D.theme; const floor = k === D.ground && !lv.voids.length && D.atrium;   // 首层中庭地面（数据里写了 atrium 多边形）：摆在中庭里面
    if (!TH || !TH.levels.includes(k) || (!floor && (k <= D.ground || !lv.voids.length))) return;
    const rings = floor ? [D.atrium] : lv.voids;
    const R = L.raster, walk = (x, z) => {const a = R.at(k, x, z); return (a & 1) && !(a & 2) && lv.public.some(p => pip(p.poly, x, z));};
    const keep = []; for (const o of lv.plots) for (const d of o.doors) keep.push([d.x, d.z]); for (const e of L.esc) if (e.k === k || e.k + 1 === k) keep.push(e.pt(-1.5, 0), e.pt(e.len + 1.5, 0), e.pt(e.len / 2, 0)); for (const lf of L.lifts) keep.push([lf.hx, lf.hz]);
    const fronts = lv.plots.flatMap(o => o.fronts), pts = lv.public.flatMap(p => p.poly), xs = pts.map(q => q[0]), zs = pts.map(q => q[1]), done = [], PI = Math.PI;
    const voidD = (x, z) => Math.min(...rings.map(v => Math.min(...v.map((q, i) => segD2(x, z, q, v[(i + 1) % v.length])))));   // 到挑空边的距离平方
    for (let x = Math.min(...xs); x <= Math.max(...xs) && done.length < 8; x += 1.5) for (let z = Math.min(...zs); z <= Math.max(...zs) && done.length < 8; z += 1.5) {
      const d2 = voidD(x, z); if (floor ? !pip(D.atrium, x, z) : d2 < 4.5 * 4.5 || d2 > 17 * 17 || lv.voids.some(v => pip(v, x, z))) continue;
      if (done.some(([a, b]) => Math.hypot(a - x, b - z) < 9.5) || keep.some(([a, b]) => Math.hypot(a - x, b - z) < 5) || fronts.some(([fa, fb]) => segD2(x, z, fa, fb) < 4.5 * 4.5)) continue;
      if (![0, 1.7, 3.3].every(r => Array.from({length: 12}, (_, i) => i * PI / 6).every(t => walk(x + Math.cos(t) * r, z + Math.sin(t) * r)))) continue;
      // 朝向：背对最近的挑空边（坐着看中庭）
      let best = null; for (const v of rings) for (const q of v) {const d = Math.hypot(q[0] - x, q[1] - z); if (!best || d < best[0]) best = [d, q];}
      const nx = (best[1][0] - x) / best[0], nz = (best[1][1] - z) / best[0], kind = done.length % 3; done.push([x, z]);
      const add = me => {B.shops.push({me, x, z, y, r: 34}); me.visible = false;};
      if (kind === 0) {const n0 = root.children.length; if (themed('bench', x - nx * .78, z - nz * .78, nx, nz, y, k)) for (const me of root.children.slice(n0)) add(me); continue;}
      {const g = V.geometry(); if (g) put(vcM, g);}
      V.lod = 16; V.frame({mx: x, mz: z, tx: -nz, tz: nx, nx, nz, y0: y});
      if (kind === 1) {   // 快闪台：圆台、伞顶、柜台、礼盒和气球
        V.cyl(0, 0, 0, 1.45, .1, TH.gold, 28); V.cyl(0, .1, 0, 1.36, .05, TH.cream, 28); V.cyl(0, .15, -.75, .05, 2.0, TH.gold, 8);
        V.cone(0, 2.15, -.2, 1.55, .5, TH.main, 20); V.cyl(0, 2.08, -.2, 1.57, .08, TH.gold, 28); V.ball(0, 2.7, -.2, .1, TH.gold);
        V.box(0, .15, .25, 1.7, .78, .55, TH.main); V.box(0, .93, .25, 1.82, .05, .66, TH.cream); V.box(0, .55, .54, 1.5, .03, .01, TH.gold);
        const GF = ['#e2574c', '#f2b134', '#2f7d73', '#f6e8cf', '#c2547a'];
        for (let i = 0; i < 5; i++) {const u = -.66 + i * .33, h = .14 + (i % 3) * .06; V.box(u, .98, .22, .22, h, .22, GF[i]); V.box(u, .98, .22, .04, h + .006, .226, TH.gold);}
        for (const [u, h, i] of [[-1.05, 1.75, 0], [-.88, 2.0, 1], [1.02, 1.9, 2]]) {V.cyl(u, .1, -.3, .006, h - .1, TH.gold, 4); V.ball(u, h + .14, -.3, .17, GF[i]);}
        blkUV(k, 0, 0, 2.9, 2.9);
      } else {   // 花树座：圆花池、一圈坐沿、三团树冠
        V.cyl(0, 0, 0, 1.3, .4, TH.main, 28); V.cyl(0, .4, 0, 1.38, .07, TH.cream, 28); V.cyl(0, .47, 0, .82, .22, TH.gold, 24); V.cyl(0, .69, 0, .74, .03, '#4a3c30', 24);
        V.cyl(0, .7, 0, .09, 1.35, '#8a6a48', 8); for (const [u, h, v, r] of [[0, 2.35, 0, .62], [-.38, 2.0, .15, .42], [.4, 2.1, -.12, .46]]) V.ball(u, h, v, r, '#4f8a44');
        for (let i = 0; i < 14; i++) {const t = i * PI / 7; V.ball(Math.cos(t) * .62, .76, Math.sin(t) * .62, .1, i % 2 ? '#f0a0b4' : '#5aa04a');}
        blkUV(k, 0, 0, 2.8, 2.8);}
      {const g = V.geometry(); if (g) {own.geo.push(g); const me = new T.Mesh(g, vcM); me.matrixAutoUpdate = false; me.name = '中庭摆设'; root.add(me); me.updateMatrixWorld(true); add(me);}}}
    M.plaza = (M.plaza || 0) + done.length;}
  // ---- 样板层中庭地面拼花 + 吊顶大灯环 ----
  function themeFloor(lv, y, k, slab) {const PI = Math.PI, R = L.raster, walk = (x, z) => {const a = R.at(k, x, z); return (a & 1) && !(a & 2) && lv.public.some(p => pip(p.poly, x, z));};
    const dia = (x, z, tx, tz, a, b, m) => slab(m, [[x + tx * a, z + tz * a], [x - tz * b, z + tx * b], [x - tx * a, z - tz * a], [x + tz * b, z - tx * b]], [], y + .038);
    for (const poly of lv.voids) {let acc = .7; for (let i = 0; i < poly.length; i++) {const a = poly[i], b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!len) continue; const tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len;
        for (; acc < len; acc += 1.5) {const ex = a[0] + tx * acc, ez = a[1] + tz * acc, sg = pip(poly, ex - tz * .4, ez + tx * .4) ? -1 : 1, x = ex - tz * sg * 2.5, z = ez + tx * sg * 2.5; if (!walk(x, z) || pip(poly, x, z)) continue;
          dia(x, z, tx, tz, .5, .34, M_.inlay); dia(x, z, tx, tz, .22, .15, M_.gold); dia(x + tx * .75, z + tz * .75, tx, tz, .13, .13, M_.gold);} acc -= len;}}
    for (const m of [1.95, 3.1]) for (const [vi, vd] of lv.vdefs.entries()) if (vd.sec) {const [r0, r1, a0, a1] = vd.sec, rm = (r0 + r1) / 2, ring = w => L.G.shape({sec: [r0 - w, r1 + w, a0 - w / rm / D2R, a1 + w / rm / D2R], cap: vd.cap}); slab(M_.gold, ring(m + .09), [ring(m)], y + .034);}
    // 开阔处的圆拼花（半径 3.4 米整圈能走才放，相隔 16 米以上）
    const cs = lv.public.flatMap(p => p.poly), xs = cs.map(q => q[0]), zs = cs.map(q => q[1]), done = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs) && done.length < 3; x += 2) for (let z = Math.min(...zs); z <= Math.max(...zs) && done.length < 3; z += 2) {
      if (done.some(([a, b]) => Math.hypot(a - x, b - z) < 16) || ![0, 1.8, 3.6].every(r => Array.from({length: 12}, (_, i) => i * PI / 6).every(t => walk(x + Math.cos(t) * r, z + Math.sin(t) * r))) || lv.voids.some(v => v.some((q, i) => segD2(x, z, q, v[(i + 1) % v.length]) < 5 * 5))) continue;
      done.push([x, z]); const circ = r => Array.from({length: 48}, (_, i) => [x + r * Math.cos(i * PI / 24), z + r * Math.sin(i * PI / 24)]);
      for (const [r0, r1, m, dy] of [[3.3, 3.45, M_.gold, .036], [2.6, 3.3, M_.inlay, .034], [2.45, 2.6, M_.gold, .036], [.7, .85, M_.gold, .036], [0, .7, M_.inlay, .034]]) slab(m, circ(r1), r0 ? [circ(r0)] : [], y + dy);
      for (let i = 0; i < 16; i++) {const t = i * PI / 8, c = Math.cos(t), sn = Math.sin(t), R1 = i % 2 ? 1.6 : 2.3, w = i % 2 ? .12 : .2; slab(i % 2 ? M_.inlay : M_.gold, [[x + c * .85 - sn * w, z + sn * .85 + c * w], [x + c * R1, z + sn * R1], [x + c * .85 + sn * w, z + sn * .85 - c * w]], [], y + .038);}
      // 灯环吊在吊顶下 0.7 米
      const top = y + (k + 1 < L.NL ? LV[k + 1] - LV[k] : 5) - .7; V.lod = 16; V.frame({mx: x, mz: z, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0});
      for (const [r, dy] of [[2.3, 0], [1.5, -.28], [.75, -.55]]) {V.torus(0, top + dy, 0, r, .07, '#d8b26a', PI / 2); V.torus(0, top + dy - .075, 0, r, .032, '#fff4d8', PI / 2); for (let i = 0; i < 4; i++) {const t = i * PI / 2 + r; V.cyl(r * Math.cos(t), top + dy, r * Math.sin(t), .008, .75 - dy, '#8a6a30', 4);}}
      for (let i = 0; i < 12; i++) {const t = i * PI / 6; V.ball(1.5 * Math.cos(t), top - .55, 1.5 * Math.sin(t), .085, i % 2 ? '#8a2440' : '#f4d9a0', 1.5); V.cyl(1.5 * Math.cos(t), top - .46, 1.5 * Math.sin(t), .004, .18, '#c9a35a', 3);}}
    M.medals = done.length;
    const g = V.geometry(); if (g) put(vcM, g);}
  // ================= 柱子、拱券、导览屏、跨层大厅（layout 算好的 lv.posts / lv.arches / o.hall，中华城） =================
  function* drawPosts(lv, y, yUp) {if (!lv.posts.length && !lv.plots.some(o => o.hall)) return; M.lab = '柱子拱券 ' + lv.k; const H = yUp - y, k = lv.k; let n = 0; V.lod = 12;
    const ST1 = '#e6dccb', ST2 = '#d4c8b4', ST3 = '#c2b49e';
    for (const q of lv.posts) {V.frame({mx: q.x, mz: q.z, tx: q.tx, tz: q.tz, nx: q.tz, nz: -q.tx, y0: y});
      if (q.kind === 'round') {V.cyl(0, 0, 0, .46, .28, ST3, 12); V.cyl(0, .28, 0, q.r, H - .56, ST1, 12); V.cyl(0, H - .28, 0, .48, .28, ST2, 12); V.cyl(0, H - .34, 0, .4, .06, '#d2ab5e', 12);}
      else if (q.kind === 'guide') {// 楼层导览屏：深色立牌，两面都是屏
        V.box(0, 0, 0, .9, .12, .44, '#2a2826'); V.box(0, .12, 0, 1.0, 1.95, .16, '#2a2826'); V.box(0, 2.07, 0, 1.06, .06, .2, '#d2ab5e');
        for (const e of [1, -1]) card(PA.m, q.x + q.tz * e * .09, y + 1.12, q.z - q.tx * e * .09, q.tz * e, -q.tx * e, .84, 1.68, PA.uv(0));}
      else {const w = q.r * 2; V.box(0, 0, 0, w + .16, .32, w + .16, ST3); V.box(0, .32, 0, w, H - .62, w, ST1); V.box(0, H - .3, 0, w + .14, .3, w + .14, ST2);}
      if (++n % 24 === 0) {const g = V.geometry(); if (g) put(vcM, g); yield;}}
    // 拱券：两柱之间，柱顶一道梁（顶上 0.4 米），梁下一段弧（矢高 ≤ 跨度一半、≤ 层高 0.3），弧和梁之间的拱肩切成 14 条竖条
    for (const ar of lv.arches) {const {a, b} = ar, dx = b.x - a.x, dz = b.z - a.z, L2 = Math.hypot(dx, dz), sp = L2 - a.r - b.r; if (sp < .8) continue;
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, tx = dx / L2, tz = dz / L2, beam = .4, rise = Math.min(sp / 2, H * .3, H - beam - 2.3), top = H - beam; if (rise < .2) continue;
      const R = (sp * sp / 4 + rise * rise) / (2 * rise), yc = top - R, yA = u => yc + Math.sqrt(Math.max(0, R * R - u * u));
      V.frame({mx, mz, tx, tz, nx: tz, nz: -tx, y0: y}); V.box(0, top, 0, L2, beam, .5, ST2); V.box(0, top - .03, 0, L2, .03, .54, '#d2ab5e');
      const N = 14; for (let i = 0; i < N; i++) {const u0 = -sp / 2 + sp * i / N, u1 = u0 + sp / N, h0 = yA((u0 + u1) / 2); if (top - h0 < .02) continue; V.box((u0 + u1) / 2, h0, 0, u1 - u0 + .005, top - h0, .44, ST1); V.box((u0 + u1) / 2, h0 - .06, 0, u1 - u0 + .005, .06, .48, ST3);}
      if (++n % 24 === 0) {const g = V.geometry(); if (g) put(vcM, g); yield;}}
    // 跨两层的大厅（冰场）：上一层同一块是洞口；冰面 = 洞口往里 0.5 米，一圈 1.05 米高的白色围板（东边留两个口），一张租鞋台、两排长凳
    for (const o of lv.plots) if (o.hall) {const up = L.levels[k + 1], vi = up ? up.vdefs.findIndex((v, i) => pip(o.poly, ...voidAxisXY(up.voids[i]))) : -1; if (vi < 0) continue;
      const ice = offsetPoly(up.voids[vi], -.5), xs = ice.map(p2 => p2[0]), zs = ice.map(p2 => p2[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      M_.ice = M_.ice || MS({color: '#e4f4fb', roughness: .06, metalness: .05, emissive: '#a9d6ea', emissiveIntensity: .42}, 1.4); slab(M_.ice, ice, [], y + .06);
      V.frame({mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: y}); V.box((x0 + x1) / 2, .07, (z0 + z1) / 2, .3, .005, z1 - z0 - .4, '#c8323c', 0, false);
      for (const f of [.3, .7]) V.box(x0 + (x1 - x0) * f, .07, (z0 + z1) / 2, .25, .005, z1 - z0 - .4, '#2f5fb0', 0, false);
      const gate = [(z0 + z1) / 2 - 3, (z0 + z1) / 2 + 3];
      for (let i = 0; i < ice.length; i++) {const p0 = ice[i], p1 = ice[(i + 1) % ice.length], segs = Math.abs(p0[0] - x1) < .1 && Math.abs(p1[0] - x1) < .1 ? cutLine([[x1 - 1, z0 - 1], [x1 + 1, z0 - 1], [x1 + 1, gate[0]], [x1 - 1, gate[0]]], p0, p1).concat(cutLine([[x1 - 1, gate[1]], [x1 + 1, gate[1]], [x1 + 1, z1 + 1], [x1 - 1, z1 + 1]], p0, p1)) : [[p0, p1]];
        for (const [sa, sb] of segs) {wall(M_.wall, sa, sb, y, y + 1.05, .12); wall(M_.gold, sa, sb, y + 1.02, y + 1.1, .16); {const ln = Math.hypot(sb[0] - sa[0], sb[1] - sa[1]) || 1, ex = -(sb[1] - sa[1]) / ln * .3, ez = (sb[0] - sa[0]) / ln * .3; markBlk(k, [[sa[0] + ex, sa[1] + ez], [sb[0] + ex, sb[1] + ez], [sb[0] - ex, sb[1] - ez], [sa[0] - ex, sa[1] - ez]]);};}}
      // 租鞋台、长凳（冰面东边，前门那一侧）
      const ox = Math.min(x1 + 3, Math.max(...o.poly.map(p2 => p2[0])) - 2.5), oz = z0 + 2;
      V.box(ox, 0, oz, 1.0, 1.05, 4.0, '#2f5fb0'); V.box(ox, 1.05, oz, 1.1, .05, 4.1, '#e8eef2'); for (let i = 0; i < 6; i++) V.box(ox + .2, 1.1, oz - 1.6 + i * .64, .3, .2, .4, ['#f2f2f2', '#2a2b2f'][i % 2]); blkUV(k, ox, oz, 1.2, 4.2);
      for (const bz of [z1 - 2, (z0 + z1) / 2]) {V.box(ox, 0, bz, .5, .44, 3.2, '#a07a52'); blkUV(k, ox, bz, .6, 3.3);}
      {const g = V.geometry(); if (g) put(vcM, g);} yield;}
    V.lod = 8; {const g = V.geometry(); if (g) put(vcM, g);} yield;}
  // ================= 楼板、吊顶、外墙 =================
  const SP = L.G.shellPoly, TOPY = D.top;
  const holesOf = lv => [...lv.voids, ...L.esc.filter(e => e.k + 1 === lv.k).map(e => e.well), ...lv.cores.map(c => c.poly)];
  M.lab = '楼层';
  let pc = 0, tS = 0; const pilDone = new Set();
  for (const lv of L.levels) {curLv = lv.k; const y = lv.y, k = lv.k, yUp = k + 1 < L.NL ? LV[k + 1] - D.slab : TOPY;
    const holes = holesOf(lv).map(h => L.G.hole(h)).filter(Boolean);
    M.lab = '楼板 ' + k; slab(M_.floor, SP, holes, y + .02); yield; M.lab = '吊顶 ' + k;
    if (k === D.ground && !D.shell.poly) {const b = D.bbox; slab(M_.pave, [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]], [SP], y + .015);}
    // 楼板下面 = 下一层的吊顶（同一套洞）；最上一层是屋面，中庭上开天窗
    const CEIL = D.theme && D.theme.levels.includes(k) ? M_.ceil2 : M_.ceil;
    if (k + 1 < L.NL) {const up = L.levels[k + 1]; slab(CEIL, SP, holesOf(up).map(h => L.G.hole(h)).filter(Boolean), yUp, true);}
    else if (D.skylight) {slab(CEIL, SP, [L.G.shape(D.skylight)], TOPY - .2, true); slab(M_.sky, L.G.shape(D.skylight), [], TOPY - .05, true);}
    else {// 洞口的 sky：'glass' 外壳玻璃顶（留洞 + 一层淡玻璃和格栅）、'skylit' 发光磨砂顶、'open' 露天（只留洞）；没写 sky 的洞口屋面照样盖上
      const sk = lv.vdefs.map((v, i) => v.sky ? {v, p: L.G.hole(lv.voids[i])} : null).filter(q => q && q.p); slab(CEIL, SP, sk.map(q => q.p), TOPY - .2, true);
      for (const {v, p} of sk) {if (v.sky === 'skylit') slab(M_.sky, p, [], TOPY - .05, true);
        else if (v.sky === 'glass') {slab(M_.glass, p, [], TOPY - .1, true); const xs = p.map(q => q[0]), zs = p.map(q => q[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
          for (let x = x0 + 2.5; x < x1 - .5; x += 2.5) {const seg = cutLine(p, [x, z0 - 1], [x, z1 + 1]); for (const [a, b] of seg) wall(M_.dark, a, b, TOPY - .16, TOPY - .06, .08);}
          for (let z = z0 + 2.5; z < z1 - .5; z += 2.5) {const seg = cutLine(p, [x0 - 1, z], [x1 + 1, z]); for (const [a, b] of seg) wall(M_.dark, a, b, TOPY - .16, TOPY - .06, .08);}
          for (let i = 0; i < p.length; i++) wall(M_.dark, p[i], p[(i + 1) % p.length], TOPY - .2, TOPY - .04, .2);}}}
    yield;   // 天窗：发光的磨砂玻璃顶（外壳屋面不开洞）
    // 中庭洞边：楼板厚度 + 金线 + 玻璃栏板 + 扶手
    // 栏杆：vd.rail（'glass' 玻璃栏板 + 金扶手、'baluster' 宝瓶栏杆）；没写按 style.rail，都没有是玻璃（磐基）
    const railOf = vd => vd.rail || (vd.sec ? 'glass' : ST.rail) || 'glass';
    lv.voids.forEach((v, vi) => {const rl = railOf(lv.vdefs[vi]); for (let i = 0; i < v.length; i++) {const a = v[i], b = v[(i + 1) % v.length];
      wall(M_.wall, a, b, y - D.slab - .6, y - .02, .3); wall(M_.gold, a, b, y - D.slab - .66, y - D.slab - .6, .32); wall(M_.cove, a, b, y - D.slab - .74, y - D.slab - .66, .12);   // 楼板边：暖灰石材厚挡板 + 金线 + 灯带
      if (rl === 'baluster') {// 宝瓶栏杆：石座 + 一排瓶身短柱（下粗上细两节）+ 石扶手，0.36 米一根
        wall(M_.wall, a, b, y, y + .16, .32); wall(M_.wall, a, b, y + .9, y + 1.05, .3); const dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz), sv = V.lod; V.lod = 6;
        for (let t = .18; t < ln - .1; t += .36) {const x = a[0] + dx / ln * t, z = a[1] + dz / ln * t; V.frame({mx: x, mz: z, tx: 1, tz: 0, nx: 0, nz: -1, y0: y}); V.cyl(0, .16, 0, .085, .3, '#ddd3c2', 6); V.cyl(0, .46, 0, .055, .3, '#d6ccba', 6); V.cyl(0, .76, 0, .08, .14, '#ddd3c2', 6);}
        V.lod = sv;}
      else {wall(M_.inlay, a, b, y, y + .14, .3); wall(M_.glass, a, b, y + .14, y + 1.08, .04); wall(M_.gold, a, b, y + 1.06, y + 1.14, .09);}}});
    // 栏杆上的花槽：沿中庭洞口一圈每 6 米一个（弧边也有），石材槽 + 绿叶 + 小花
    if (k > 0) for (const [vi, v] of lv.voids.entries()) {if (lv.vdefs[vi].rail || (!lv.vdefs[vi].sec && ST.rail) || lv.vdefs[vi].court) continue; let acc = 3;   /* 栏杆上的花槽：只有默认玻璃栏杆有 */ for (let i = 0; i < v.length; i++) {const a = v[i], b = v[(i + 1) % v.length], dx = b[0] - a[0], dz = b[1] - a[1], ln = Math.hypot(dx, dz);
      for (let t = acc; t < ln; t += 4) {const cx = a[0] + dx / ln * t, cz = a[1] + dz / ln * t;
        V.frame({mx: cx, mz: cz, tx: dx / ln, tz: dz / ln, nx: dz / ln, nz: -dx / ln, y0: y}); V.box(0, 1.14, 0, 1.8, .26, .36, '#cfc5b6'); V.box(0, 1.39, 0, 1.84, .02, .4, '#d2ab5e');
        const pl = V.lod; V.lod = 8; for (let j = 0; j < 7; j++) V.ball(-.75 + j * .25, 1.45, (rnd() - .5) * .16, .13, ['#4f8a42', '#3f7a3a', '#5a9a48'][j % 3], .8); for (let j = 0; j < 5; j++) V.ball(-.7 + rnd() * 1.4, 1.55, (rnd() - .5) * .2, .045, ['#f4a0b4', '#ffffff', '#f6d06a'][j % 3]); V.lod = pl;}
      acc = ((acc - ln) % 4 + 4) % 4; if (acc === 0) acc = 4;}}
    // 楼层吊牌：洞口两侧各一块，朝中庭（深底金字「L2 · 业态」）
    if (k > 0) for (const [vi, vd] of lv.vdefs.entries()) {const vp = lv.voids[vi], ax = vd.sec ? null : voidAxis(vp);
      if (!vd.sec && L.levels[k - 1].plots.some(o => o.hall && pip(o.poly, ax.cx, ax.cz))) continue;   // 跨层大厅（冰场）上面的洞口不挂楼层吊牌
      // 吊牌位置：扇形洞（磐基）两头 + 内外弧各两块；多边形洞（中华城）沿长轴两头 + 长边中间两块，朝洞口中心
      const pts = vd.sec ? (() => {const [r0, r1, a0, a1] = vd.sec; return [[(r0 + r1) / 2, a0], [(r0 + r1) / 2, a1], [r0, -7], [r0, 7], [r1, -7], [r1, 7]].map(([rr, aa]) => [...L.G.polar(rr, aa), ...L.G.polar((r0 + r1) / 2, (a0 + a1) / 2)]);})()
        : (() => {const {cx, cz, lx, hx, hz} = ax, out = [], E = lx ? [1, 0] : [0, 1], N = lx ? [0, 1] : [1, 0], H = lx ? hx : hz;
          for (const sg of [1, -1]) out.push([...rayOut(vp, cx, cz, E[0] * sg, E[1] * sg), cx, cz]);
          for (const f of [.45, -.45]) for (const sg of [1, -1]) {const bx = cx + E[0] * H * f, bz = cz + E[1] * H * f; if (pip(vp, bx, bz)) out.push([...rayOut(vp, bx, bz, N[0] * sg, N[1] * sg), bx, bz]);}
          return out;})();
      for (const [x, z, xc, zc] of pts) {const d = Math.hypot(xc - x, zc - z) || 1, nx = (xc - x) / d, nz = (zc - z) / d;
      const sub = (D.levels[k].sub || '').split(/[、，,·\s]+/).filter(Boolean).slice(0, 2).join(' · '); const uvS = sign.put(lv.name + ' ' + (sub || ''), ''); for (const e of [1, -1]) card(uvS.m, x + nx * (.5 + e * .02), y - D.slab - 1.45, z + nz * (.5 + e * .02), nx * e, nz * e, 2.6, 2.6 * 96 / 512, uvS);}}   // 两面都有字
    {const g = V.geometry(); if (g) put(vcM, g);} yield;
    // 地面：中庭四周一圈深色石材镶边 + 一道细金线
    for (const [vi, vd] of lv.vdefs.entries()) {const ring = vd.sec ? (() => {const [r0, r1, a0, a1] = vd.sec, rm = (r0 + r1) / 2; return m => L.G.shape({sec: [r0 - m, r1 + m, a0 - m / rm / D2R, a1 + m / rm / D2R], cap: vd.cap});})() : m => m ? offsetPoly(lv.voids[vi], m) : ccw(lv.voids[vi]);   // 多边形洞：往外平移
      slab(M_.inlay, ring(1.4), [ring(0)], y + .03); slab(M_.gold, ring(1.55), [ring(1.4)], y + .03);}
    if (D.theme && D.theme.levels.includes(k)) themeFloor(lv, y, k, slab);
    M.lab = '中庭边、外墙 ' + k;
    // 走廊装饰（DEF.public 的 deco）：地面中线深色拼花带 + 两道金线、交口圆形拼花、吊顶两条灯槽
    for (const p of D.public) if (p.deco && p.sec && (!p.k || p.k.includes(k))) {const [r0, r1, a0, a1] = p.sec, rm = (r0 + r1) / 2, dc = p.deco, ea = 1.2 / rm / D2R, S = (ra, rb, aa = a0 + ea, ab = a1 - ea) => L.G.shape({sec: [ra, rb, aa, ab]});
      if (dc.band) {const h = dc.band / 2; slab(M_.inlay, S(rm - h, rm + h), [], y + .036); for (const e of [-1, 1]) slab(M_.gold, S(rm + e * (h + .12) - .025, rm + e * (h + .12) + .025), [], y + .036);}
      for (const am of dc.medal || []) {const [cx, cz] = L.G.polar(rm, am), circ = (R, n = 40) => Array.from({length: n}, (_, i) => [cx + R * Math.cos(i / n * 6.2832), cz + R * Math.sin(i / n * 6.2832)]);
        slab(M_.gold, circ(1.75), [circ(1.68)], y + .044); slab(M_.inlay, circ(1.68), [circ(1.1)], y + .044); slab(M_.gold, circ(1.1), [circ(1.04)], y + .044); slab(M_.floor, circ(1.04), [], y + .044);
        const st = Array.from({length: 16}, (_, i) => {const a = i / 16 * 6.2832, R = i % 2 ? .45 : 1.0; return [cx + R * Math.cos(a), cz + R * Math.sin(a)];}); slab(M_.gold, st, [], y + .048);}
      if (dc.cove && D.theme && D.theme.levels.includes(k)) for (const e of [-1, 1]) {const half = (r1 - r0) / 2; for (const [f, w] of [[.66, .26], [.24, .1]]) {const rc = rm + e * half * f; slab(M_.strip, S(rc - w / 2, rc + w / 2), [], yUp - .03, true); for (const q of [-1, 1]) slab(M_.gold, S(rc + q * (w / 2 + .03) - .025, rc + q * (w / 2 + .03) + .025), [], yUp - .028, true);}}
      else if (dc.cove) for (const e of [-1, 1]) {const rc = rm + e * (r1 - r0) / 2 * .62; slab(M_.cove, S(rc - .07, rc + .07), [], yUp - .03, true); slab(M_.gold, S(rc - .14, rc - .07), [], yUp - .028, true); slab(M_.gold, S(rc + .07, rc + .14), [], yUp - .028, true);}}
    {const g = V.geometry(); if (g) put(vcM, g);} yield;
    // 外墙内侧（整层高），门的地方留口，门洞上面补门楣
    for (const s of lv.shellWalls) {const [a, b] = inset(s, .17), arcSeg = [a, b].every(p => Math.abs(L.G.rOf(p[0], p[1]) - D.shell.arcR) < .5);
      if (arcSeg && k === D.ground) {wall(M_.glass, a, b, y, y + 4.6, .05); wall(M_.fascia, a, b, y + 4.6, yUp, .3); box(M_.dark, a[0], y, a[1], .09, 4.6, .09);}
      else wall(M_.wall, a, b, y, yUp, .3);}
    for (const d of L.doors) if (d.k === k) {wall(M_.wall, d.seg[0], d.seg[1], y + 3.4, yUp, .3); wall(M_.gold, d.seg[0], d.seg[1], y + 3.35, y + 3.42, .34); for (const p of d.seg) box(M_.gold, p[0], y, p[1], .16, 3.4, .16);}
    // 核心筒外墙
    for (const c of lv.cores) for (let i = 0; i < c.poly.length; i++) wall(M_.wall2, c.poly[i], c.poly[(i + 1) % c.poly.length], y, yUp, .3);
    yield;
    // ================= 铺位：隔墙、玻璃门头 + 橱窗（台、亮背板、陈列）、门框、招牌 =================
    M.lab = '铺位';
    for (const o of lv.plots) {M.lab = '铺位 ' + o.lk; tS = performance.now();
      for (const s of o.sides) if (!o.backs || !o.backs.includes(s)) wall(M_.wall2, s[0], s[1], y, yUp, .2);
      const hd = Math.min(yUp - y - .2, 4.2);                     // 门头玻璃高度，上面是招牌带
      const inPlot = (x, z) => o.parts.some(q => pip(q.poly, x, z));
      const nrm = s => {const dx = s[1][0] - s[0][0], dz = s[1][1] - s[0][1], l = Math.hypot(dx, dz) || 1; let nx = -dz / l, nz = dx / l; const mx = (s[0][0] + s[1][0]) / 2, mz = (s[0][1] + s[1][1]) / 2; if (inPlot(mx + nx * .4, mz + nz * .4)) {nx = -nx; nz = -nz;} return [nx, nz];};
      // 店与店之间的石材壁柱（门头线上隔墙的端点，每处只做一次）+ 中间一道金线
      for (const sd of o.sides) for (const p of sd) if (o.fronts.some(f => f.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .05))) {const key = lv.k + ':' + p[0].toFixed(1) + ',' + p[1].toFixed(1); if (pilDone.has(key)) continue; pilDone.add(key);
        const f = o.fronts.find(f => f.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .05)), dx = f[1][0] - f[0][0], dz = f[1][1] - f[0][1], ln = Math.hypot(dx, dz), [nx, nz] = nrm(f), ry = -Math.atan2(dz, dx);
        const TH = D.theme && D.theme.levels.includes(lv.k) && D.theme;
        if (TH) {goldPost(TH, p[0] + nx * .12, p[1] + nz * .12, dx / ln, dz / ln, nx, nz, y, yUp - y); continue;}
        box(M_.wall, p[0] + nx * .12, y, p[1] + nz * .12, .8, yUp - y, .42, ry); box(M_.gold, p[0] + nx * .34, y + .3, p[1] + nz * .34, .04, hd - .6, .02, ry); box(M_.inlay, p[0] + nx * .12, y, p[1] + nz * .12, .84, .18, .46, ry);}
      // 直梯墙正前面不再贴服务间的玻璃门面（会把酒红墙和金门罩灰，12-24）
      const onLift = s => D.theme && D.theme.levels.includes(lv.k) && SVC(o) && L.lifts.some(lf => s.every(p => Math.abs((p[0] - lf.hx) * lf.nx + (p[1] - lf.hz) * lf.nz) < .25 && Math.abs((p[0] - lf.hx) * lf.tx + (p[1] - lf.hz) * lf.tz) < lf.hw + .3));
      for (const s of o.glass) {if (onLift(s)) continue; wall(M_.glass, s[0], s[1], y + .02, y + hd, .06); wall(M_.fascia, s[0], s[1], y, y + .12, .12);   // 玻璃 + 踢脚
        const len = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), n = Math.max(1, Math.round(len / 2.4)); for (let i = 0; i <= n; i++) {const t = i / n, x = s[0][0] + (s[1][0] - s[0][0]) * t, z = s[0][1] + (s[1][1] - s[0][1]) * t; box(M_.gold, x, y, z, .035, hd, .035);}
        const [nx, nz] = nrm(s); wall(M_.cove, [s[0][0] + nx * .1, s[0][1] + nz * .1], [s[1][0] + nx * .1, s[1][1] + nz * .1], y + hd - .06, y + hd - .01, .04);   // 门头下一条暖光
        // 门头底下的射灯：小灯筒 + 一道往下打的光束（落到店门口地面上一圈）
        if (!SVC(o)) {const nb = Math.max(1, Math.round(len / 2.4)); for (let i = 0; i < nb; i++) {const t = (i + .5) / nb, x = s[0][0] + (s[1][0] - s[0][0]) * t + nx * .35, z = s[0][1] + (s[1][1] - s[0][1]) * t + nz * .35;
          VB.frame({mx: x, mz: z, tx: 1, tz: 0, nx: 0, nz: -1, y0: y}); VB.beam(0, hd - .08, 0, .6, hd - .1, '#3a2c16'); V.frame({mx: x, mz: z, tx: 1, tz: 0, nx: 0, nz: -1, y0: y}); V.cyl(0, hd - .2, 0, .06, .14, '#2a2826', 8); V.ball(0, hd - .21, 0, .045, '#fff4d8');}}
        if (!o.open && !SVC(o)) {// 弧形门头按 3.6 米一段取弦，每段一个橱窗
          const m = Math.max(1, Math.round(len / 3.6)); for (let i = 0; i < m; i++) {const p0 = [s[0][0] + (s[1][0] - s[0][0]) * i / m, s[0][1] + (s[1][1] - s[0][1]) * i / m], p1 = [s[0][0] + (s[1][0] - s[0][0]) * (i + 1) / m, s[0][1] + (s[1][1] - s[0][1]) * (i + 1) / m];
            windowBay(V, [p0, p1], [nx, nz], y, hd, o.cat, rnd);}}
        if (performance.now() - tS > 4) {yield; tS = performance.now();}}
      // 门：金色门框；没开的店是关着的玻璃门（里面透光），做完的店门洞敞开
      for (const d of o.doors) {const sg = o.fronts[d.seg], ux = (sg[1][0] - sg[0][0]), uz = (sg[1][1] - sg[0][1]), ul = Math.hypot(ux, uz), tx = ux / ul, tz = uz / ul, a = [d.x - tx * d.w / 2, d.z - tz * d.w / 2], b = [d.x + tx * d.w / 2, d.z + tz * d.w / 2];
        box(M_.gold, a[0], y, a[1], .12, hd, .14); box(M_.gold, b[0], y, b[1], .12, hd, .14); wall(M_.gold, a, b, y + hd - .12, y + hd, .14);
        if (o.kind === 'stair') {// 疏散楼梯：两扇灰绿钢门 + 门上绿色「安全出口」灯牌
          const [nx, nz] = nrm(sg); wall(M_.dark, a, b, y + .02, y + 2.2, .05); V.frame({mx: d.x + nx * .06, mz: d.z + nz * .06, tx, tz, nx, nz, y0: y});
          for (const e of [-1, 1]) {V.box(e * d.w / 4, .02, 0, d.w / 2 - .06, 2.16, .04, '#5d6b63'); V.box(e * .12, 1.0, .03, .04, .3, .04, '#c9ccc8');}
          V.box(0, 2.45, .05, .7, .26, .06, '#1f8a4a'); V.glowV(-.32, .32, 2.48, 2.68, .09, '#3fe08a');}
        if (SVC(o)) continue;
        if (!o.open) {wall(M_.glass, a, b, y + .02, y + hd - .12, .04); closedDoor(V, d, sg, nrm(sg), y, hd);}}
      // 关着的店：里面一层深色地面（门里看进去有底）
      if (!o.open) for (const part of o.parts) slab(M_.shopIn, part.poly, [], y + .04);
      // 招牌带：门头边上方，整段深色 + 中间一块字（小字写业态）
      for (const f of o.fronts) wall(M_.fascia, f[0], f[1], y + hd, yUp, .16);
      // 背面也是橱窗（岛铺朝中庭那面）：玻璃 + 踢脚 + 一排橱窗，没有门
      for (const s of o.backs || []) {wall(M_.glass, s[0], s[1], y + .02, y + hd, .06); wall(M_.fascia, s[0], s[1], y, y + .12, .12); wall(M_.fascia, s[0], s[1], y + hd, yUp, .16);
        const len = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), [nx, nz] = nrm(s), m = Math.max(1, Math.round(len / 3.6));
        for (let i = 0; i <= Math.round(len / 2.4); i++) {const t = i / Math.round(len / 2.4); box(M_.gold, s[0][0] + (s[1][0] - s[0][0]) * t, y, s[0][1] + (s[1][1] - s[0][1]) * t, .035, hd, .035);}
        if (!o.open) for (let i = 0; i < m; i++) windowBay(V, [[s[0][0] + (s[1][0] - s[0][0]) * i / m, s[0][1] + (s[1][1] - s[0][1]) * i / m], [s[0][0] + (s[1][0] - s[0][0]) * (i + 1) / m, s[0][1] + (s[1][1] - s[0][1]) * (i + 1) / m]], [nx, nz], y, hd, o.cat, rnd);}
      if (o.fronts.length && o.frontLen > 2) for (const d of o.main && o.doors.length ? o.doors : [o.doors[0] || {x: (o.fronts[0][0][0] + o.fronts[0][1][0]) / 2, z: (o.fronts[0][0][1] + o.fronts[0][1][1]) / 2, seg: 0}]) {const sg = o.fronts[d.seg];
        const [nx, nz] = nrm(sg), sub = SVC(o) || !o.type || o.type === o.name ? '' : o.type;
        const w = Math.min(o.frontLen * .7, o.big ? 9 : 5.2), h = w * 96 / 512, uv = sign.put(o.name, sub), cy = y + hd + Math.min(yUp - y - hd, 1.1) / 2;
        const g = new T.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) ? uv[2] : uv[0], u.getY(i) ? uv[3] : uv[1]);
        g.rotateY(Math.atan2(nx, nz)); g.translate(d.x + nx * .1, cy, d.z + nz * .1); put(uv.m, g);
        const TH = D.theme && D.theme.levels.includes(lv.k) && D.theme;
        if (TH) {signBoard(TH, d.x, d.z, nx, nz, y, cy, w, h); for (const f of o.fronts) wall(M_.gold, f[0], f[1], y + hd, y + hd + .05, .2);}}
      // 做完的店：店里（mall_kit2.js 的 SHOP2）
      if (o.open && o.doors.length && !o.hall) {const fn = SHOP2[(o.shop && {watch: 'watch', heytea: 'tea', coach: 'bag'}[o.shop.key]) || ({cake: 'eat', dine: 'eat', drink: 'eat', flower: 'flora', book: 'bookshop', market: 'market'}[o.cat] || 'gen')]; if (fn) (B.todo[lv.k] = B.todo[lv.k] || []).push({o, fn, y, Hc: yUp - y});}   // 店里按层分帧搭（lvBuild）
      {const g = V.geometry(); if (g) put(vcM, g); const gb = VB.geometry(); if (gb) put(beamM, gb);}
      if (D.theme && D.theme.levels.includes(lv.k) && o.open && o.doors.length && !SVC(o) && !o.hall) farShop(o, y, lv.k);
      yield;
    }
    // 公共区摆设：长墙边的灯箱、导览屏、花槽长椅
    if (D.theme && D.theme.levels.includes(lv.k)) yield* dressBlank(lv, y);
    yield* dressWalls(lv, y, yUp); dressAtrium(lv, y); dressPlaza(lv, y);
    yield* drawPosts(lv, y, yUp);
    {const g = V.geometry(); if (g) put(vcM, g);}
    yield;
  }
  // ================= 中庭吊饰：几圈金环 + 一串串暖光小球，从天窗吊下来 =================
  M.lab = '中庭吊饰';
  for (const vd of D.voids || []) {if (!vd.sec && vd.sky !== 'glass') continue; const vp = vd.sec ? null : ccw(L.G.shape(vd)), ax = vp && voidAxis(vp), [cx, cz] = vd.sec ? (() => {const [r0, r1, a0, a1] = vd.sec; return L.G.polar((r0 + r1) / 2, (a0 + a1) / 2);})() : [ax.cx, ax.cz], top = TOPY - .3; curLv = L.NL - 1; V.lod = 24;
    const rs = vp ? Math.max(.3, Math.min(1, (Math.min(ax.hx, ax.hz) - .8) / 5.2)) : 1, yLow = vp ? LV[Math.min(...(vd.k || [1]))] + 2.5 : -1e9;   // 多边形洞：金环按洞口半宽缩、小灯不低于最下一层洞口 2.5 米
    V.frame({mx: cx, mz: cz, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0});
    const rings = M.installAtrium && ['powerlong','zhonghua','paji'].includes(M.id) ? [] : [[5.2, top - 2.6], [4.4, top - 4.2], [3.6, top - 5.8], [2.8, top - 7.3], [2.0, top - 8.7], [1.2, top - 9.9]];
    for (const [R0, yy] of rings) {const R = R0 * rs; if (yy < yLow) continue; V.torus(0, yy, 0, R, .09, '#d8b26a', Math.PI / 2); V.torus(0, yy - .12, 0, R, .03, '#fff0c8', Math.PI / 2); for (let i = 0; i < 3; i++) {const a = i / 3 * 6.283 + R; V.cyl(Math.cos(a) * R, yy, Math.sin(a) * R, .006, top - yy, '#c9a35a', 4);}}
    {const g = V.geometry(); if (g) put(vcM, g);} yield; 
    // 中庭底（最下一层）：「磐石」水池——石材池沿、深色水面、一圈绿植，中间几块叠起来的金色卵石
    if (vd.sec) {const yb = LV[0], k0 = 0; V.frame({mx: cx, mz: cz, tx: 1, tz: 0, nx: 0, nz: -1, y0: yb}); V.lod = 32;
      V.cyl(0, 0, 0, 3.6, .44, '#cfc5b6', 40); V.torus(0, .47, 0, 3.4, .06, '#d2ab5e', Math.PI / 2); V.cyl(0, .44, 0, 3.3, .04, '#2f4a50', 40, 3.3, false);
      for (const R of [1.5, 2.1, 2.7]) V.torus(0, .485, 0, R, .012, '#7fa8ae', Math.PI / 2);
      for (let i = 0; i < 28; i++) {const a = i / 28 * 6.283; V.ball(Math.cos(a) * 3.85, .25, Math.sin(a) * 3.85, .28, ['#4f8a42', '#3f7a3a', '#5a9a48'][i % 3], .7);}
      {const g = V.geometry(); if (g) put(vcM, g);} yield; 
      if (D.theme) {   // 样板商场：酒红台座上两层金边，十二条金红缎带盘旋升到二层高，顶上金球花冠；四周吊酒红、香槟色花球
        const PI = Math.PI, WN = '#8a2440', GD = '#d8ac52', CR = '#fbe7c6';
        V.cyl(0, .44, 0, 2.3, .7, WN, 36); V.torus(0, 1.16, 0, 2.3, .09, GD, PI / 2); V.cyl(0, 1.14, 0, 1.7, .55, CR, 32); V.cyl(0, 1.69, 0, 1.2, .5, WN, 28); V.torus(0, 2.2, 0, 1.2, .07, GD, PI / 2);
        for (let i = 0; i < 24; i++) {const a = i * PI / 12; V.ball(2.34 * Math.cos(a), .8, 2.34 * Math.sin(a), .1, GD);}
        const H0 = 2.2, H1 = 10.4, rad = t => .95 + .9 * Math.sin(t * Math.PI) - .5 * t;
        for (let i = 0; i < 12; i++) {const col = i % 3 === 0 ? GD : i % 3 === 1 ? WN : '#b23a58'; let p = null;
          for (let j = 0; j <= 16; j++) {const t = j / 16, a = i * PI / 6 + t * 3.4 * (i % 2 ? 1 : -1), r = rad(t), q = [r * Math.cos(a), H0 + (H1 - H0) * t * (.86 + (i % 4) * .046), r * Math.sin(a)];
            if (p) {const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], flat = Math.hypot(dx, dz), len = Math.hypot(flat, dy);
              V.boxR((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, .05, len * 1.08, .3 * (1 - t * .6), col, -Math.atan2(dz, dx), 0, -Math.atan2(flat, dy));}
            p = q;}
          V.ball(p[0], p[1], p[2], .17, i % 2 ? GD : '#fff1cf', 1.3);}
        V.cyl(0, 2.2, 0, .09, 8.4, GD, 8); V.ball(0, 10.8, 0, .55, GD, 1); V.torus(0, 10.8, 0, 1.0, .05, GD, PI / 2); V.torus(0, 10.8, 0, .8, .03, '#fff0c8', PI / 2);
        for (let i = 0; i < 22; i++) {const a = i * 2.4, r = 2.8 + (i % 4) * .55, yy = 4.6 + ((i * 7) % 11) * .62, x = r * Math.cos(a), z = r * Math.sin(a), col = i % 3 === 0 ? '#f4d9a0' : i % 3 === 1 ? WN : '#c2486a';
          V.cyl(x, yy, z, .006, top - yb - yy, '#c9a35a', 3); V.ball(x, yy, z, .3, col); V.torus(x, yy + .02, z, .31, .022, GD, PI / 2); V.cone(x, yy - .62, z, .09, .34, GD, 6);}
      } else {
      // 叠石：四块天然石头错开叠起来，最上面一块边上有水流下来（几道亮白水帘 + 池里一圈水花）
      let h = .3; [[1.55, .5, '#8c8378', 0, 0], [1.15, .6, '#a0968a', .35, .2], [.85, .62, '#7a7065', -.2, -.15], [.55, .7, '#b3a99c', .12, .1]].forEach(([R, sy, c, du, dv], i) => {V.rock(du, h, dv, R, sy, c, i + 3, i * 1.3); h += R * sy * 1.25;});
      // 水顺着石头往下流：每股三段斜条（顶上一块边上 → 中间两块外沿 → 池面），白里带青
      for (let i = 0; i < 7; i++) {const a = -.75 + i * .25 + (rnd() - .5) * .1, ca = Math.cos(a), sa = Math.sin(a), pts = [[.5, h - .12], [1.0, 2.25], [1.45, 1.35], [1.9, .42]], w = .1 + rnd() * .08;
        for (let j = 0; j < 3; j++) {const [r0, y0] = pts[j], [r1, y1] = pts[j + 1], rm = (r0 + r1) / 2, L = Math.hypot(r1 - r0, y0 - y1), th = Math.atan2(r1 - r0, y0 - y1);
          V.boxR(ca * rm, (y0 + y1) / 2, sa * rm, .025, L + .04, w, j % 2 ? '#e3f4f7' : '#f4fbfc', -a, 0, th);}}
      for (let i = 0; i < 14; i++) {const a = -.7 + rnd() * 1.4; V.ball(Math.cos(a) * (1.6 + rnd() * .3), .5, Math.sin(a) * (1.6 + rnd() * .3), .08 + rnd() * .06, '#f4fbfc', .5);}
      }
      {const circ = (R, n = 72) => Array.from({length: n}, (_, i) => [cx + R * Math.cos(i / n * 6.2832), cz + R * Math.sin(i / n * 6.2832)]), cl = curLv; curLv = 0;   // 地面同心圆拼花
        for (const [r0, r1, m] of [[4.3, 4.36, M_.gold], [5.6, 6.0, M_.inlay], [6.0, 6.06, M_.gold], [7.5, 7.56, M_.gold], [7.56, 8.1, M_.inlay], [8.1, 8.16, M_.gold]]) slab(m, circ(r1), [circ(r0)], yb + .03);
        for (let i = 0; i < 24; i++) {const a = i / 24 * 6.2832, c = Math.cos(a), sn = Math.sin(a), w = i % 2 ? .04 : .09, R0 = 6.2, R1 = i % 2 ? 6.9 : 7.35; slab(M_.gold, [[cx + c * R0 - sn * w, cz + sn * R0 + c * w], [cx + c * R1 - sn * w, cz + sn * R1 + c * w], [cx + c * R1 + sn * w, cz + sn * R1 - c * w], [cx + c * R0 + sn * w, cz + sn * R0 - c * w]], [], yb + .04);}
        curLv = cl;}
      V.lod = 24; V.frame({mx: cx, mz: cz, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0}); blkUV(k0, 0, 0, 7.2, 7.2, .1);
      // 池边四张弧形石凳
      for (let i = 0; i < 4; i++) {const a = i / 4 * 6.283 + .785; V.frame({mx: cx + Math.cos(a) * 5.2, mz: cz + Math.sin(a) * 5.2, tx: -Math.sin(a), tz: Math.cos(a), nx: Math.cos(a), nz: Math.sin(a), y0: yb}); V.box(0, 0, 0, 2.2, .44, .6, '#cfc5b6'); V.box(0, .44, 0, 2.2, .05, .62, '#b0855a'); blkUV(k0, 0, 0, 2.2, .6, .2);}
      V.frame({mx: cx, mz: cz, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0});}
    {const g = V.geometry(); if (g) put(vcM, g);} yield; V.frame({mx: cx, mz: cz, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0});
    for (let i = 0; i < 160; i++) {const a = rnd() * 6.283, R = .5 + rnd() * 5.2; let yb = top - 2 - rnd() * 11.5, x = Math.cos(a) * R, z = Math.sin(a) * R;
      if (vp) {let ok = false; for (let t = 0; t < 12 && !ok; t++) {x = (rnd() * 2 - 1) * (ax.hx - 1); z = (rnd() * 2 - 1) * (ax.hz - 1); ok = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, w]) => pip(vp, cx + x + u, cz + z + w));} if (!ok) continue; yb = Math.max(yb, yLow);}   // 多边形洞：洞里随便撒，离洞边 1 米
      V.cyl(x, yb, z, .004, top - yb, '#c9a35a', 3); V.ball(x, yb, z, .12 + rnd() * .1, rnd() < .5 ? '#e0b45e' : '#fff1cf', 1.5);}
    V.lod = 8; {const g = V.geometry(); if (g) put(vcM, g);}}
  yield;
  // ================= B1：中庭下面的市集摊位 + 下沉花园露营烧烤（生图建模 12-23，总策划：从中庭往下看 B1 不能是空的） =================
  const campFolk = [];
  if (L.levels[0] && L.levels[0].plots.some(o => o.open)) {M.lab = 'B1 摊位、露营'; const k = 0, y = LV[0], R = L.raster, keepLv = curLv; curLv = k; V.lod = 8;
    V.frame({mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: y});   // 本地 (u, v) = 商场本地 (x, z)
    const free = (x, z, hw2, hd) => {for (let a = -hw2; a <= hw2; a += .5) for (let b = -hd; b <= hd; b += .5) {const q = R.at(k, x + a, z + b); if (!(q & 1) || (q & 2)) return false;} return true;};
    const GO = [[{t: 'fruit'}, {t: 'groc', k: 0, c: '#ffb030'}], [{t: 'cake', k: 2, c: '#e8c4a0', top: '#f6d6dc'}, {t: 'bread', k: 2}], [{t: 'flower', k: 0, c: '#f4a0b4'}, {t: 'flower', k: 1, c: '#f6d06a'}], [{t: 'drink', k: 1, c: '#ff9a2a'}, {t: 'drink', k: 4, c: '#c84a7a'}], [{t: 'note', k: 3, c: '#9fc8e0'}, {t: 'books', k: 0, c: '#2f4a6b'}], [{t: 'dish', k: 3, c: '#c98d5e', top: '#a8683a'}, {t: 'groc', k: 2, c: '#2f4a3a'}]];
    const CAN = [['#e94b3c', '#f4f1ea'], ['#2f6b8a', '#f4f1ea'], ['#3f8a3a', '#f6d06a'], ['#c9a35a', '#2a2b2f'], ['#d16b86', '#ffffff'], ['#ff8a3d', '#ffffff']];
    // 市集摊位：木推车 + 条纹顶棚 + 台面上两样东西 + 小招牌；放在一楼中庭洞口正下方能看见的地方
    {const vs = (L.levels[1] && L.levels[1].voids) || []; let n = 0;
      for (const vd of vs) {const xs = vd.map(p => p[0]), zs = vd.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, ex = (Math.max(...xs) - Math.min(...xs)) / 2, ez = (Math.max(...zs) - Math.min(...zs)) / 2;
        // 洞口包围盒里每 2 米试一个点，离洞口中心由近到远；摊位之间至少 5 米
        const cand = []; for (let x = cx - ex; x <= cx + ex; x += 2) for (let z = cz - ez; z <= cz + ez; z += 2) cand.push([x, z]); cand.sort((p, q) => Math.hypot((p[0] - cx) / ex, (p[1] - cz) / ez) - Math.hypot((q[0] - cx) / ex, (q[1] - cz) / ez)); const got = [];
        for (const [x, z] of cand) {if (n >= 8 || !pip(vd, x, z) || !free(x, z, 1.6, 1.4) || got.some(([a, b]) => Math.hypot(a - x, b - z) < 5)) continue; got.push([x, z]); const [c1, c2] = D.theme ? [['#8a2440', '#fbe7c6'], ['#d8ac52', '#fff4dc'], ['#2f7d73', '#fbe7c6'], ['#b23a58', '#fbe7c6']][n % 4] : CAN[n % CAN.length], go = GO[n % GO.length], ry = (n % 2 ? .3 : -.3);
          V.box(x, .35, z, 1.8, .55, .8, '#a07a52'); V.box(x, .9, z, 1.9, .04, .9, '#c9a77e'); for (const s of [-1, 1]) {V.cyl(x + s * .8, 0, z + .4, .18, .04, '#2a2b2f', 10); V.cylR(x + s * .8, .18, z + .4, .18, .06, '#2a2b2f', 0, Math.PI / 2, Math.PI / 2, 10);}
          for (const [du, dv] of [[-.9, -.42], [.9, -.42], [-.9, .42], [.9, .42]]) V.box(x + du, .9, z + dv, .05, 1.3, .05, '#6b4a32');
          for (let i = 0; i < 6; i++) V.boxR(x - .85 + i * .34, 2.28, z, .34, .04, 1.1, i % 2 ? c2 : c1, 0, .18, 0);
          for (let i = 0; i < 6; i++) V.box(x - .85 + i * .34, 2.08, z - .56, .34, .16, .02, i % 2 ? c2 : c1);
          for (let i = 0; i < 4; i++) {const m = go[i % 2]; V.pivot([x - .6 + i * .4, .94, z - .1, 1.3]); ITEM_(m.t)(V, x - .6 + i * .4, .94, z - .1, rnd, m); V.pivot(null);}
          if (D.theme) {V.cyl(x, .025, z, 1.55, .012, c1, 28); V.cyl(x, .037, z, 1.3, .008, '#fbe7c6', 28); V.cyl(x, .045, z, 1.05, .006, c1, 28);
            for (const du of [-.95, .95]) {V.cyl(x + du, 1.95, z - .56, .004, .2, '#8a6a30', 4); V.ball(x + du, 1.86, z - .56, .11, '#d8342c', 1.15); V.cyl(x + du, 1.93, z - .56, .05, .035, '#d8ac52', 8); V.cyl(x + du, 1.71, z - .56, .03, .06, '#d8ac52', 8);}
            for (let i = 0; i < 9; i++) V.ball(x - .85 + i * .2125, 2.0 - Math.sin(i / 8 * Math.PI) * .06, z - .58, .028, '#ffe2a0', 1);}
          V.box(x, 1.55, z - .46, .9, .32, .03, '#2a2b2f'); V.box(x, 1.58, z - .48, .8, .24, .01, c1, 0, false);
          blkUV(k, x, z, 2.0, 1.0); campFolk.push({x, y, z: z + .9, ry: Math.PI, k}, {x: x + 1.0, y, z: z - 1.2, ry: .4, k}); if (n % 2) campFolk.push({x: x - .9, y, z: z - 1.3, ry: -.3, k}); n++;}
        // 洞口正下方再站一些逛的人（从一楼往下看不空）
        for (let t = 0, m = 0; t < 400 && m < 16; t++) {const x = cx + (rnd() * 2 - 1) * ex, z = cz + (rnd() * 2 - 1) * ez; if (!pip(vd, x, z) || !free(x, z, .4, .4) || got.some(([a, b]) => Math.hypot(a - x, b - z) < 1.6)) continue; campFolk.push({x, y, z, ry: rnd() * 6.283, k}); m++;}}
      M.stalls = n;}
    {const g = V.geometry(); if (g) put(vcM, g);} yield; V.frame({mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: y});
    if (L.garden && L.garden.k === k) {const C = campOf(L.garden);
      // 帐篷：四角锥（尖顶）+ 门帘一块深色三角 + 地钉拉绳
      for (const [x, z, c, ry] of C.tents) {V.lod = 4; V.cone(x, 0, z, 1.5, 1.9, c, 4); V.lod = 8; V.boxR(x + 1.02 * Math.cos(ry), .55, z + 1.02 * Math.sin(ry), .05, 1.0, .8, '#2a2b2f', -ry, 0, 0); for (let i = 0; i < 4; i++) {const a = i * 1.571 + .785; V.cylR(x + Math.cos(a) * 1.6, .45, z + Math.sin(a) * 1.6, .006, 1.1, '#e8e4dc', 0, .9, -a, 3);} blkUV(k, x, z, 2.6, 2.6, 0);}
      // 烤炉 + 野餐桌（两条长凳）：炉子里炭火亮、架子上几串
      for (const [x, z] of C.grills) {V.box(x, 0, z, .05, .72, .05, '#2a2b2f'); for (const [du, dv] of [[-.4, -.2], [.4, -.2], [-.4, .2], [.4, .2]]) V.box(x + du, 0, z + dv, .04, .72, .04, '#2a2b2f');
        V.box(x, .72, z, .9, .2, .45, '#2a2b2f'); V.box(x, .9, z, .82, .02, .38, '#ff6a2a', 0, false); for (let i = 0; i < 5; i++) V.cylR(x - .3 + i * .15, .96, z, .006, .5, '#c9a35a', Math.PI / 2, 0, 0, 3);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) V.ball(x - .3 + i * .15, .97, z - .1 + j * .1, .025, ['#a8502a', '#f2d24a', '#c98d3a'][i % 3]);
        const tx = x + 1.8; V.box(tx, .72, z, .8, .05, 1.8, '#a07a52'); for (const s of [-1, 1]) {V.box(tx, 0, z + s * .7, .7, .72, .06, '#6b4a32'); V.box(tx + s * .6, .42, z, .26, .04, 1.8, '#a07a52'); V.box(tx + s * .6, 0, z, .2, .42, .06, '#6b4a32');}
        for (let i = 0; i < 3; i++) {const m = [{t: 'dish', k: 3, c: '#a8502a', top: '#c98d5e'}, {t: 'drink', k: 1, c: '#e8f4ff'}, {t: 'dish', k: 0, c: '#f2d24a', top: '#8ac06a'}][i]; V.pivot([tx, .77, z - .5 + i * .5, 1.2]); ITEM_(m.t)(V, tx, .77, z - .5 + i * .5, rnd, m); V.pivot(null);}
        blkUV(k, x + .9, z, 3.0, 2.0, .1); campFolk.push({x: x - .7, y, z, ry: Math.PI / 2, k}, {x: tx + 1.05, y, z: z - .4, ry: -Math.PI / 2, k}, {x: tx - 1.05, y, z: z + .5, ry: Math.PI / 2, k});}
      // 篝火 + 一圈露营椅
      {const [x, z] = C.fire; for (let i = 0; i < 10; i++) {const a = i * .628; V.rock(x + Math.cos(a) * .55, 0, z + Math.sin(a) * .55, .14, .6, '#8a8e92', i);} V.cone(x, .05, z, .32, .7, '#ff8a2a', 6); V.cone(x + .1, .05, z - .08, .18, .5, '#ffd24a', 5);
        for (let i = 0; i < 6; i++) {const a = i * 1.047 + .3, cx = x + Math.cos(a) * 1.7, cz = z + Math.sin(a) * 1.7; V.box(cx, .32, cz, .48, .05, .44, ['#2f6b8a', '#c8643c', '#3f8a3a'][i % 3], -a); V.boxR(cx + Math.cos(a) * .22, .6, cz + Math.sin(a) * .22, .48, .5, .04, ['#2f6b8a', '#c8643c', '#3f8a3a'][i % 3], -a + Math.PI / 2, 0, 0);
          for (const s of [-1, 1]) V.cylR(cx - Math.sin(a) * .22 * s, .16, cz + Math.cos(a) * .22 * s, .012, .45, '#2a2b2f', .35, 0, -a, 3); if (i % 2 === 0) campFolk.push({x: x + Math.cos(a) * 2.3, y, z: z + Math.sin(a) * 2.3, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), k});}
        blkUV(k, x, z, 3.8, 3.8, 0);}
      // 串灯：草地四周立杆，杆间一串暖黄小灯泡（不受光）
      {const P4 = C.poles; for (const [x, z] of P4) {V.cyl(x, 0, z, .04, 3.2, '#2a2b2f', 6); blkUV(k, x, z, .2, .2, .1);}
        for (let i = 0; i < P4.length; i++) {const a = P4[i], b = P4[(i + 1) % P4.length], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L2 / .8);
          for (let j = 1; j < n; j++) {const t = j / n, sag = Math.sin(t * Math.PI) * .45; V.ball(a[0] + (b[0] - a[0]) * t, 3.1 - sag, a[1] + (b[1] - a[1]) * t, .06, '#ffd890'); V.cyl(a[0] + (b[0] - a[0]) * t, 3.1 - sag + .04, a[1] + (b[1] - a[1]) * t, .004, .1, '#2a2b2f', 3);}}}
      if (D.theme) {const P4 = C.poles, FL = ['#8a2440', '#d8ac52', '#2f7d73', '#f4a0b4', '#fbe7c6'];
        for (let i = 0; i < P4.length; i++) {const a = P4[i], b = P4[(i + 1) % P4.length], L2 = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L2 / .55), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
          for (let j = 1; j < n; j++) {const t = j / n, sag = Math.sin(t * Math.PI) * .3, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; V.boxR(x, 2.62 - sag, z, .22, .2, .012, FL[(j + i) % 5], yaw, 0, 0); V.boxR(x, 2.5 - sag, z, .11, .08, .012, FL[(j + i) % 5], yaw, 0, 0);}
          V.box(a[0], 0, a[1], .46, .34, .46, '#8a4a26'); V.box(a[0], .34, a[1], .5, .05, .5, '#d8ac52'); for (let j = 0; j < 6; j++) {const q = j * 1.05; V.ball(a[0] + Math.cos(q) * .13, .48 + (j % 2) * .06, a[1] + Math.sin(q) * .13, .09, j % 3 ? '#4f8a42' : FL[(i + j) % 4], 1);}}
        {const [x, z] = C.fire; for (let i = 0; i < 3; i++) {const q = i * 2.09 + 1.35, bx = x + Math.cos(q) * 2.9, bz = z + Math.sin(q) * 2.9, m = i === 1 ? '#2f7d73' : '#8a2440';
          V.box(bx, .02, bz, 1.5, .012, 1.1, '#fbe7c6', -q); for (let j = -2; j <= 2; j += 2) V.box(bx + Math.cos(q) * j * .28, .032, bz + Math.sin(q) * j * .28, .22, .006, 1.1, m, -q); V.box(bx, .032, bz, .36, .14, .28, '#d8ac52', -q + .4);}}}
      // 烧烤摊：木棚 + 招牌 + 炉台 + 冰柜（点单在这里，mall_play.js 的「烤串」）
      {const {x, z} = C.kiosk; V.box(x - .8, 0, z, 1.0, 1.0, 3.0, '#8a6a48'); V.box(x - .8, 1.0, z, 1.1, .05, 3.1, '#c9a77e'); for (const dz of [-1.5, 1.5]) for (const dx of [-1.6, 0]) V.box(x - .8 + dx * .5, 0, z + dz, .08, 2.6, .08, '#6b4a32');
        for (let i = 0; i < 6; i++) V.boxR(x - 1.2, 2.62, z - 1.5 + i * .6, 1.9, .04, .6, i % 2 ? '#f4f1ea' : '#c8643c', 0, 0, .2);
        V.box(x - .2, 2.0, z, .04, .5, 2.6, '#2a2b2f'); V.box(x - .17, 2.06, z, .01, .38, 2.4, '#f6d06a', 0, false);
        V.box(x - 1.0, 1.05, z - .8, .8, .18, .9, '#2a2b2f'); V.box(x - 1.0, 1.2, z - .8, .74, .02, .82, '#ff6a2a', 0, false); for (let i = 0; i < 6; i++) V.cylR(x - .85, 1.26, z - 1.15 + i * .14, .006, .5, '#c9a35a', 0, Math.PI / 2, 0, 3);
        V.box(x - 1.0, 1.05, z + .9, .7, .6, .8, '#e8eef0'); V.glowV(z + .6, z + 1.2, 1.1, 1.6, x - .64, '#dff3ff'); blkUV(k, x - .9, z, 1.3, 3.2, .1); campFolk.push({x: x - 1.7, y, z: z - .3, ry: Math.PI / 2, k});}
      M.camp = C;}
    {const g = V.geometry(); inGdn = true; if (g) put(vcM, g); inGdn = false;} V.lod = 8; curLv = keepLv; yield;}
  // ================= 人：店员、店里的客人、走廊里逛的人（toyfolk.js，按穿着分批实例化） =================
  M.lab = '人';
  {const {makeFolk} = await_(yield* importMod('./toyfolk.js?v=1012')), {mallFolk, planWalks} = await_(yield* importMod('./mall_folk.js?v=1012')), items = [], queues = [];
    for (const lv of L.levels) {for (const o of lv.plots) if (o.fit) {const {w} = o.fit, Pw = (u, v) => [w.mx + w.tx * u - w.nx * v, w.mz + w.tz * u - w.nz * v], out = Math.atan2(w.nx, w.nz);
        for (const [u, v] of o.fit.staff) {const [x, z] = Pw(u, v); items.push({x, y: lv.y, z, ry: out, k: lv.k, staff: 1});}
        for (const [u, v] of o.fit.guest) {const [x, z] = Pw(u, v); items.push({x, y: lv.y, z, ry: out + Math.PI + (rnd() - .5) * 1.6, k: lv.k});}
        if (o.fit.queue && o.fit.queue.length) {const Qa = o.fit.queue, id = lv.k + ':' + o.name, u0 = Qa[0][0], side = u0 < 0 ? .9 : -.9;   // 排队：人朝柜台；队伍隔一阵往前挪，最前面的从侧边走出店门、再从队尾排进来（mall_folk.js）
          queues.push({id, k: lv.k, ry: out + Math.PI, pts: Qa.map(([u, v]) => Pw(u, v)), lane: [Pw(u0 + side, Qa[0][1]), Pw(u0 + side, Qa[Qa.length - 1][1] - .4)], inside: Pw(0, .5), exit: Pw(0, -1.6)});
          Qa.forEach(([u, v], j) => {const [x, z] = Pw(u, v); items.push({x, y: lv.y, z, ry: out + Math.PI, k: lv.k, queue: {id, idx: j}});});}}
      // 橱窗前逛街的人：开着的店，玻璃门面外 1.1 米站 1～2 个，脸朝橱窗（生图建模 12-23：分档以后人便宜了，走廊别空）
      for (const o of lv.plots) if (o.open && o.c && o.doors.length) for (const g of o.glass || []) {const [a, b] = g, len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 2.2) continue;
        for (let n = 0, want = len > 7 ? 2 : rnd() < .7 ? 1 : 0; n < want; n++) {const t = .2 + rnd() * .6, px = a[0] + (b[0] - a[0]) * t, pz = a[1] + (b[1] - a[1]) * t;
          let nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; if (nx * (px - o.c[0]) + nz * (pz - o.c[1]) < 0) {nx = -nx; nz = -nz;}
          const x = px + nx * 1.1, z = pz + nz * 1.1, ar = L.raster.at(lv.k, x, z); if (!(ar & 1) || (ar & 2)) continue;
          items.push({x, y: lv.y, z, ry: Math.atan2(-nx, -nz) + (rnd() - .5) * .5, k: lv.k});}}
      if (lv.k === 0) items.push(...campFolk);
      // 走廊：每层在走道上随机站一些人（不挡路：只算画面，不进栅格）
      const R = L.raster, want = lv.k === 1 ? 20 : lv.k === 0 ? 16 : 8; let got = 0;
      for (let t = 0; t < 600 && got < want; t++) {const p = lv.public[Math.floor(rnd() * lv.public.length)], xs = p.poly.map(q => q[0]), zs = p.poly.map(q => q[1]);
        const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + rnd() * (Math.max(...zs) - Math.min(...zs)), a = R.at(lv.k, x, z);
        if (!pip(p.poly, x, z) || !(a & 1) || (a & 2)) continue; items.push({x, y: lv.y, z, ry: rnd() * 6.283, k: lv.k}); got++;}
      // 走廊里来回走的人（约三分之一）：路线在可走栅格上预先算好，避开店门口、扶梯口和站着的人
      {const avoid = []; for (const o of lv.plots) for (const d of o.doors || []) avoid.push([d.x, d.z, 1.7]);
        for (const e of L.esc) if (e.k === lv.k || e.k + 1 === lv.k) {const P4 = e.poly, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const c of [m(P4[0], P4[3]), m(P4[1], P4[2])]) avoid.push([c[0], c[1], 2.6]);
          if (e.k === lv.k) for (let t = 0; t <= 1.001; t += .1) {const a = m(P4[0], P4[3]), b = m(P4[1], P4[2]); avoid.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (e.half || 1) + .7]);}}
        for (const o of items) if (o.k === lv.k) avoid.push([o.x, o.z, .9]);
        for (const w of planWalks(L.raster, lv.k, lv.public.map(p => p.poly), avoid, lv.k === 1 ? 22 : lv.k === 0 ? 12 : 5, rnd)) items.push({x: w.a[0], y: lv.y, z: w.a[1], ry: 0, k: lv.k, path: {a: w.a, b: w.b}});
        yield;}}
    const before = new Set(root.children);
    // 生图建模 12-23：按所在层、离镜头远近分档（mall_folk.js），不再用 toyfolk 一批跨几层的 crowd
    try {B.crowd = yield* mallFolk(T, makeFolk(T), root, items.map((o, i) => {const v = (i * 5 + 3) % 8; return {...o, s: 1, v: D.theme && o.staff && v === 6 ? 1 : v};})   /* 6 号是小孩（looks.js），不当店员 */, {queues, extra: 480, tier: D.tier});} catch (e) {console.warn('商场的人', e);}
    B.folk = root.children.filter(c => !before.has(c)); M.people = items.length; yield;}
  // ================= 扶梯 =================
  const stepM = M_.step;
  M.lab = '扶梯';
  for (const e of L.esc) {curLv = e.k; const y0 = LV[e.k], y1 = LV[e.k + 1], run = e.len - 2 * e.land, ang = Math.atan2(y1 - y0, run), ry = Math.atan2(e.ux, e.uz);
    const P3 = (s, t, y) => {const [x, z] = e.pt(s, t); return [x, y, z];};
    // 桁架（侧板）、玻璃栏板、扶手、两头的盖板
    for (const side of [-e.half, e.half, 0]) {const a = e.pt(0, side), b = e.pt(e.len, side); const isMid = side === 0;
      for (let i = 0; i < 12; i++) {const s0 = e.len * i / 12, s1 = e.len * (i + 1) / 12, yA = e.ramp(s0), yB = e.ramp(s1); const pa = e.pt(s0, side), pb = e.pt(s1, side);
        wallSlope(put, T, isMid ? M_.steel : M_.fascia, pa, pb, yA - .55, yB - .55, yA + .05, yB + .05, isMid ? .24 : .16);
        if (!isMid) {wallSlope(put, T, M_.glass, pa, pb, yA + .05, yB + .05, yA + 1.0, yB + 1.0, .03); wallSlope(put, T, M_.dark, pa, pb, yA + .98, yB + .98, yA + 1.08, yB + 1.08, .1);}}}
    for (const [s0, s1, yy] of [[0, e.land, y0], [e.len - e.land, e.len, y1]]) {const g = new T.BoxGeometry(e.half * 2, .06, s1 - s0); g.rotateY(ry); const [cx, cz] = e.pt((s0 + s1) / 2, 0); g.translate(cx, yy + .01, cz); put(M_.steel, g);}
    // 台阶（会动的那部分）：每条道一串，按相位整体平移
    for (const l of e.lanes) {const n = Math.ceil(run / .4) + 2, gs = [];
      for (let i = -1; i < n; i++) {const s = e.land + i * .4, yy = y0 + (s - e.land) * Math.tan(ang); const g = new T.BoxGeometry(1.0, .2, .4); g.rotateY(ry); const [cx, cz] = e.pt(s + .2, l.off); g.translate(cx, yy - .1, cz); gs.push(g);}
      const mg = mergeGeoms(T, gs); own.geo.push(mg); const m = new T.Mesh(mg, stepM); m.userData.lane = {e, l, sx: .4 * e.ux, sz: .4 * e.uz, sy: .4 * Math.tan(ang)}; root.add(m); B.steps.push(m);}
    yield;}
  // ================= 直梯（v2/lift.js） =================
  M.lab = '直梯';
  const {makeLifts} = await_(yield* importLift());
  for (const lf of L.lifts) {const {hx, hz, nx, nz, tx, tz} = lf;
    // 样板层的商场（磐基）：直梯厅墙、门、门套、轿厢用酒红加金（总策划 12-23）；颜色从这边传进 lift.js 的 mats，万象城、SM 不受影响
    const liftMats = !D.theme ? undefined : (() => {const m = (color, metalness, roughness, emissive, k = .5) => {return MS({color, metalness, roughness, emissive, emissiveIntensity: k}, .5);};
      const gold = m('#e2ae55', .62, .3, '#6a4c1c'), wine = m('#7a1f38', .3, .34, '#3a0c19'), deep = m('#4b1424', .2, .4, '#22060f');
      return {wall: wine, door: gold, frame: deep, car: m('#8a2a44', .25, .36, '#44101f'), floor: deep, rail: gold};})();
    const cap = capture(ctx, () => makeLifts(ctx, {mats: liftMats, base: BASE, toW, toL, Y0, levels: LV.map((y, k) => ({y, yc: (k + 1 < L.NL ? LV[k + 1] - D.slab : D.top) - .4, name: D.levels[k].n, sub: D.levels[k].sub || ''})), halls: [{x: hx, z: hz, tx, tz, nx, nz, hw: lf.hw, cars: lf.cars}], start: D.ground, title: lf.title, note: lf.note}));
    B.lifts.push(cap.value);
    // 门框金线、墙上腰线和金踢脚（照万象城直梯那边的深框加金线）。门宽 1.1、门高 2.2、门套宽 .22 是 lift.js 里的尺寸，那边改了这里要跟着改
    if (liftMats) {const g0 = V.geometry(); if (g0) put(vcM, g0); V.lod = 8;
      for (const y of LV) {V.frame({mx: hx, mz: hz, tx, tz, nx, nz, y0: y}); const G = D.theme.gold, us = [...lf.cars].sort((p, q) => p - q);
        for (const c of us) {for (const e of [-1, 1]) V.box(c + e * .66, 0, -.108, .028, 2.33, .012, G); V.box(c, 2.305, -.108, 1.35, .028, .012, G);}
        let a0 = -lf.hw; for (const c of [...us, null]) {const b = c === null ? lf.hw : c - .77; if (b - a0 > .05) {V.box((a0 + b) / 2, 0, -.012, b - a0, .1, .02, G); V.box((a0 + b) / 2, 1.0, -.012, b - a0, .025, .02, G);} if (c !== null) a0 = c + .77;}
        V.box(0, 2.84, -.012, lf.hw * 2 - .1, .035, .02, G);}
      const g = V.geometry(); if (g) {own.geo.push(g); const me = new T.Mesh(g, vcM); me.matrixAutoUpdate = false; me.name = '直梯厅金线'; cap.value.root.add(me);}}
    // 电梯（lift.js，不是我的文件，只在这边藏）：轿厢里的东西只在人靠近、同一高度时画；别的楼层的厅门，看不穿楼层时不画
    B.liftCull = (k, see) => {const cp = ctx.camera.position, [lx, lz] = toL(cp.x, cp.z), yr = cp.y - Y0; for (const Lf of B.lifts) for (const C of Lf.cars || []) {const e = C.M.elements, d = Math.hypot(lx - e[12], lz - e[14]);
      C.car.visible = d < 18 && Math.abs(yr - C.y - 1.2) < 3.5; C.ld.forEach((pr, j) => {const v = j === k || (see && d < 45); for (const m of pr) m.visible = v;});}}; B.hooks.push(...cap.hooks); B.dom.push(...cap.dom); yield;}
  // ================= 下沉花园 =================
  M.lab = '花园';
  if (L.garden) {const g = L.garden, y = LV[g.k], top = LV[D.ground]; curLv = g.k;
    slab(M_.pave, g.poly, g.stairs.map(s => s.poly), y + .02);
    // 中间一块草地（以后露营）
    const [x0, x1, z0, z1] = g.rect; slab(M_.lawn, [[x0 + 6, z0 + 5], [x0 + 22, z0 + 5], [x0 + 22, z1 - 6], [x0 + 6, z1 - 6]], [], y + .05);
    // 挡土墙（石材，花园那一面）+ 街面上一圈栏杆；台阶那段不挡
    for (let i = 0; i < g.poly.length; i++) {const a = g.poly[i], b = g.poly[(i + 1) % g.poly.length]; let segs = [[a, b]];
      if (Math.abs(a[0] - D.shell.x1) < .1 && Math.abs(b[0] - D.shell.x1) < .1) continue;   // 贴着商场东墙那一面就是商场外墙
      for (const s of g.stairs) segs = segs.flatMap(q => cutRect(q, s.rect));
      for (const s of segs) {wall(M_.wall, s[0], s[1], y, top, .4); wall(M_.glass, s[0], s[1], top, top + 1.1, .04); wall(M_.steel, s[0], s[1], top + 1.08, top + 1.16, .08);}}
    // 台阶：一级 0.16 米高
    for (const s of g.stairs) {const [sx0, sx1, sz0, sz1] = s.rect, n = Math.ceil((top - y) / .16), dx = s.dir[0] === 'x';
      for (let i = 0; i < n; i++) {const t0 = i / n, t1 = (i + 1) / n, yy = y + (top - y) * t1; if (dx) {const xa = s.dir === 'x+' ? sx0 + (sx1 - sx0) * t0 : sx1 - (sx1 - sx0) * t1, xb = xa + (sx1 - sx0) / n; box(M_.pave, (xa + xb) / 2, y, (sz0 + sz1) / 2, xb - xa, yy - y, sz1 - sz0);}
        else {const za = s.dir === 'z+' ? sz0 + (sz1 - sz0) * t0 : sz1 - (sz1 - sz0) * t1, zb = za + (sz1 - sz0) / n; box(M_.pave, (sx0 + sx1) / 2, y, (za + zb) / 2, sx1 - sx0, yy - y, zb - za);}}
      for (const zz of dx ? [sz0, sz1] : []) wallSlope(put, T, M_.wall, [s.dir === 'x+' ? sx0 : sx1, zz], [s.dir === 'x+' ? sx1 : sx0, zz], y, top, y + .1, top + .1, .4);}
    // 花园铺装和绿化（总策划 12-23：原来一片平绿 + 一片平灰）：错缝石板、木平台、汀步、墙根花境草丛、挡土墙爬藤、一面水幕
    {V.lod = 8; V.frame({mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: y}); const k = g.k, R = L.raster, gr = (() => {let q = 99; return () => (q = (q * 16807) % 2147483647) / 2147483647;})();
      const inLawn = (x, z, m = 0) => x > x0 + 6 - m && x < x0 + 22 + m && z > z0 + 5 - m && z < z1 - 6 + m, inStair = (x, z) => g.stairs.some(s => x > s.rect[0] - .3 && x < s.rect[1] + .3 && z > s.rect[2] - .3 && z < s.rect[3] + .3);
      const dk = x1 - x0 > 27 ? [x0 + 22.8, Math.min(x1 - 1.6, x0 + 30), z0 + 4.5, Math.min(z1 - 2, z0 + 12.5)] : null, inDeck = (x, z) => dk && x > dk[0] - .1 && x < dk[1] + .1 && z > dk[2] - .1 && z < dk[3] + .1;
      // 石板：1.2 米一块错缝，三种暖灰轮着，缝露底色
      const ST = ['#cfc7b8', '#bdb4a4', '#d9d1c2'];
      for (let zz = z0 + .6, r = 0; zz < z1; zz += .6, r++) for (let xx = x0 + (r % 2 ? .6 : 0); xx < x1; xx += 1.2) {const cx = xx + .6, cz = zz; if (!pip(g.poly, cx, cz) || inLawn(cx, cz, .4) || inStair(cx, cz) || inDeck(cx, cz)) continue; V.box(cx, .025, cz, 1.16, .02, .56, ST[(r * 7 + Math.round(xx)) % 3]);}
      // 木平台：龙骨上一排排板，边上一圈收口
      if (dk) {const [a0, a1, b0, b1] = dk; V.box((a0 + a1) / 2, .02, (b0 + b1) / 2, a1 - a0, .1, b1 - b0, '#4a3b2c');
        for (let zz = b0 + .1, i = 0; zz < b1; zz += .2, i++) V.box((a0 + a1) / 2, .12, zz, a1 - a0 - .04, .05, .17, ['#a87b52', '#9a6f48', '#b58a5e'][i % 3]);
        for (const xx of [a0, a1]) V.box(xx, .02, (b0 + b1) / 2, .12, .17, b1 - b0, '#7a5a3c');}
      // 草坪：剪草留下的深浅条纹，四边一圈石沿和草丛，中间零星几簇
      {const lx0 = x0 + 6, lx1 = x0 + 22, lz0 = z0 + 5, lz1 = z1 - 6, GC = ['#4f8a3a', '#5e9a44', '#6aa64c'];
        for (let xx = lx0, i = 0; xx < lx1 - .01; xx += 1.6, i++) if (i % 2) V.box(Math.min(xx + .8, lx1 - .8), .05, (lz0 + lz1) / 2, Math.min(1.6, lx1 - xx), .012, lz1 - lz0 - .1, '#5f8c45');
        for (const [ax, az, bx, bz] of [[lx0, lz0, lx1, lz0], [lx1, lz0, lx1, lz1], [lx1, lz1, lx0, lz1], [lx0, lz1, lx0, lz0]]) {const Ls = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / Ls, uz = (bz - az) / Ls;
          V.box((ax + bx) / 2, .02, (az + bz) / 2, Math.abs(bx - ax) + .16, .1, Math.abs(bz - az) + .16, '#a8a296');
          for (let t = .4; t < Ls - .3; t += .55) {const x = ax + ux * t - uz * .35 + (gr() - .5) * .15, z = az + uz * t + ux * .35 + (gr() - .5) * .15; for (let q = 0; q < 3; q++) V.cone(x + (gr() - .5) * .18, .06, z + (gr() - .5) * .18, .05 + gr() * .03, .16 + gr() * .14, GC[q], 4);}}
        for (let q = 0; q < 46; q++) {const x = lx0 + 1 + gr() * (lx1 - lx0 - 2), z = lz0 + 1 + gr() * (lz1 - lz0 - 2); for (let w = 0; w < 3; w++) V.cone(x + (gr() - .5) * .16, .06, z + (gr() - .5) * .16, .04 + gr() * .02, .1 + gr() * .08, GC[w], 4);}}
      // 汀步：台阶口到草坪边，0.9 米一块
      for (const st of g.stairs) {const sx = (st.rect[0] + st.rect[1]) / 2, sz = (st.rect[2] + st.rect[3]) / 2, tx = (x0 + 14), tz = (z0 + z1) / 2, L2 = Math.hypot(tx - sx, tz - sz);
        for (let t = 1.4; t < L2; t += .9) {const x = sx + (tx - sx) * t / L2 + (gr() - .5) * .25, z = sz + (tz - sz) * t / L2 + (gr() - .5) * .25; if (inLawn(x, z, .2) || inStair(x, z) || !pip(g.poly, x, z)) continue; V.box(x, .03, z, .72 + gr() * .2, .05, .5 + gr() * .15, '#e2dccf', gr() * 3);}}
      // 挡土墙：墙根花境（石沿 + 土 + 草丛、花、灌木）、墙面爬藤；最长一面中间做水幕
      const segs = []; for (let i = 0; i < g.poly.length; i++) {const a = g.poly[i], b = g.poly[(i + 1) % g.poly.length]; if (Math.abs(a[0] - D.shell.x1) < .1 && Math.abs(b[0] - D.shell.x1) < .1) continue; let q = [[a, b]]; for (const s of g.stairs) q = q.flatMap(w => cutRect(w, s.rect)); segs.push(...q);}
      let wl = null; for (const s2 of segs) {const l = Math.hypot(s2[1][0] - s2[0][0], s2[1][1] - s2[0][1]); if (!wl || l > wl.l) wl = {s: s2, l};}
      const FL = ['#f2a7c3', '#f7d35a', '#ffffff', '#b99be0', '#f08a5d', '#e85d75'], GR = ['#4f8a3c', '#66a04a', '#3d7034'];
      for (const s2 of segs) {const [a, b] = s2, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 1.5) continue; const ux = dx / l, uz = dz / l; let nx = -uz, nz = ux; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!pip(g.poly, mx + nx, mz + nz)) {nx = -nx; nz = -nz;}
        const ry = -Math.atan2(dz, dx), P = (t, o) => [a[0] + ux * t + nx * o, a[1] + uz * t + nz * o], H = top - y;
        const wt = s2 === wl.s ? [Math.max(1, l / 2 - 5), Math.min(l - 1, l / 2 + 5)] : null;
        // 水幕：墙面一片亮蓝 + 几道往下流的亮线，底下一条石砌水槽
        if (wt) {const [c0, c1] = wt, [wx, wz] = P((c0 + c1) / 2, .23); V.box(wx, .4, wz, c1 - c0, H - .9, .03, '#7fc3e6', ry, false); for (let t = c0 + .3; t < c1; t += .45) {const [qx, qz] = P(t, .26); V.box(qx, .5, qz, .05, H - 1.1, .02, gr() < .5 ? '#e4f6ff' : '#b8e4fa', ry, false);}
          const [tx2, tz2] = P((c0 + c1) / 2, .55); V.box(tx2, 0, tz2, c1 - c0 + .4, .45, .7, '#cfc6b6', ry); V.box(tx2, .45, tz2, c1 - c0, .02, .5, '#5fb2d8', ry, false);
          const q0 = P(c0 - .2, .2), q1 = P(c1 + .2, .2), q2 = P(c1 + .2, .95), q3 = P(c0 - .2, .95); markBlk(k, [q0, q1, q2, q3]);}
        for (let t = .4; t < l - .3; t += .5) {if (wt && t > wt[0] - .3 && t < wt[1] + .3) continue; const [bx, bz] = P(t + .25, .65);
          V.box(bx, 0, bz, .52, .26, .8, '#5a4632', ry); const [ex, ez] = P(t + .25, 1.08); V.box(ex, 0, ez, .52, .32, .1, '#d4ccbc', ry);
          const [gx, gz] = P(t + gr() * .5, .45 + gr() * .4); if (gr() < .22) V.ball(gx, .5, gz, .32 + gr() * .12, GR[(t * 3 | 0) % 3], .85); else V.cone(gx, .26, gz, .16, .4 + gr() * .25, GR[(t * 7 | 0) % 3], 6);
          for (let f = 0; f < 2; f++) {const [fx, fz] = P(t + gr() * .5, .35 + gr() * .55); V.cyl(fx, .26, fz, .012, .28, '#4f8a3c', 3); V.ball(fx, .56, fz, .07, FL[(gr() * FL.length) | 0]);}
          // 爬藤：每 1.2 米一片，高低不一
          if (((t * 10 | 0) % 12) < 5 && gr() < .75) {const hh = 1.2 + gr() * (H - 1.8), [vx, vz] = P(t + .25, .23); V.box(vx, .3, vz, .9 + gr() * .4, hh, .04, gr() < .5 ? '#3f6a35' : '#4c7a3e', ry);
            for (let j = 0; j < 4; j++) {const [lx, lz] = P(t + gr() * .9, .26); V.ball(lx, .4 + gr() * hh, lz, .1 + gr() * .08, GR[j % 3]);}}}
        const q0 = P(0, .2), q1 = P(l, .2), q2 = P(l, 1.15), q3 = P(0, 1.15); if (!wt) markBlk(k, [q0, q1, q2, q3]); else {markBlk(k, [P(0, .2), P(wt[0] - .3, .2), P(wt[0] - .3, 1.15), P(0, 1.15)]); markBlk(k, [P(wt[1] + .3, .2), P(l, .2), P(l, 1.15), P(wt[1] + .3, 1.15)]);}}
      {const gg = V.geometry(); if (gg) put(vcM, gg);}}
    yield;}
  // ================= 合并 =================
  M.lab = '合并'; V.dispose(); VB.dispose();
  let tris = 0, calls = 0;
  for (const {m, list} of BK.values()) {
    if (m === vcM) {// 顶点色批：一层一个网格，先开好整块数组，分帧拷（每帧不超过 6 万顶点）
      const n = list.reduce((a, g) => a + g.attributes.position.count, 0); if (!n) continue; const P = new Float32Array(n * 3), Cc = new Uint16Array(n * 3); let o = 0, since = 0;
      for (const g of list) {const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); Cc.set(c16(g.attributes.color.array), o * 3); o += c; since += c; g.dispose(); if (since > 60000) {since = 0; yield;}}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(Cc, 3, true)); own.geo.push(g);
      {const b = D.bbox; g.boundingSphere = new T.Sphere(new T.Vector3((b.x0 + b.x1) / 2, LV[list.lv] + 3, (b.z0 + b.z1) / 2), Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 6);}   // 不逐点算（19 万点要 9 毫秒）
      const me = new T.Mesh(g, m); me.matrixAutoUpdate = false; me.userData.lv = list.lv; me.userData.ring = list.ring; me.userData.gdn = list.gdn; B.lvMesh.push(me); root.add(me); tris += n / 3; calls++; yield; continue;}
    const chunks = []; {let cur = [], nv = 0; for (const g of list) {const c = g.attributes.position.count * (g.index ? 2 : 1); if (cur.length && (cur.length >= 120 || nv + c > 60000)) {chunks.push(cur); cur = []; nv = 0;} cur.push(g); nv += c;} if (cur.length) chunks.push(cur);}
    for (const ch of chunks) {const g = mergeGeoms(T, ch); for (const q of ch) q.dispose(); if (!g) continue; own.geo.push(g); const o = new T.Mesh(g, m); o.matrixAutoUpdate = false; o.userData.lv = -1; if (m.transparent) o.renderOrder = 2; root.add(o); tris += (g.index ? g.index.count : g.attributes.position.count) / 3; calls++; yield;}}
  // 外壳自己的底面（y≈0）会把中庭、扶梯洞盖住：把外壳占地里 y < 0.3 的三角形删掉（只动内存里的几何；外面看不见底面）
  M.lab = '外壳底面';
  // 外壳：P.shell（挂载时传进来的 Object3D，中华城 xmmarks）或场景里叫 tripo:<id> 的（磐基）；外墙是多边形时按「在墙里或离墙 0.6 米内」判断
  {const sh = M.P.shell || ctx.scene.getObjectByName('tripo:' + D.id), v3 = new T.Vector3(), S0 = D.shell, ms = [], SP0 = L.G.shellPoly, outPoly = (lx, lz) => !pip(SP0, lx, lz) && !SP0.some((a, i) => segD2(lx, lz, a, SP0[(i + 1) % SP0.length]) < .36);
    if (sh) {sh.updateMatrixWorld(true); sh.traverse(o => {if (o.isMesh && o.geometry.attributes.position && !o.geometry.userData.m4Cut) ms.push(o);});}
    for (const o of ms) {const g = o.geometry, pos = g.attributes.position; g.userData.m4Cut = true; const idx = g.index ? g.index.array : null, nT = (idx ? idx.length : pos.count) / 3, keep = []; let cut = 0;
      for (let t3 = 0; t3 < nT; t3++) {const ii = [0, 1, 2].map(j => idx ? idx[t3 * 3 + j] : t3 * 3 + j); let low = true;
        for (const i of ii) {v3.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const [lx, lz] = toL(v3.x, v3.z); if (v3.y - Y0 > .3 || (S0.poly ? outPoly(lx, lz) : lx < S0.x0 - .5 || lx > S0.x1 + .5 || lz < S0.z0 - .5 || L.G.rOf(lx, lz) > S0.arcR + .6)) {low = false; break;}}
        if (low) cut++; else keep.push(...ii);}
      if (cut) {const nI = new (pos.count > 65535 ? Uint32Array : Uint16Array)(keep); g.setIndex(new T.BufferAttribute(nI, 1)); M.cutTris = (M.cutTris || 0) + cut;}
      yield;}}
  M.lab = '上场景';
  ctx.scene.add(root); root.updateMatrixWorld(true);
  // ---- 地形挖洞：外壳占地（B1 和中庭看得见地下）、下沉花园 ----
  // 着色器（city.js）：l.x = dx·cos − dz·sin（本地 x）、l.y = dx·sin + dz·cos（本地 z）；A = (x, z, sin, cos)、B = (半宽, 半长)
  // 走路（main.js inHole）：{x, z, c, s, hw, hl}，同一个转法；只认 9 米内，所以只给扶梯井、电梯井、台阶这种小块（花园坑、中庭由栅格挡）
  const TH = ctx.terrainHoles, fs = Math.sin(M.P.face || 0), fc = Math.cos(M.P.face || 0);
  const hole = (cx, cz, hw, hl, a) => {if (!TH || TH.n.value >= TH.A.value.length) return; const [wx, wz] = toW(cx, cz), i = TH.n.value++, f = (M.P.face || 0) - (a || 0); TH.A.value[i].set(wx, wz, a ? Math.sin(f) : fs, a ? Math.cos(f) : fc); TH.B.value[i].set(hw, hl, 0, 0); B.holes.push(TH.A.value[i]);};
  const gh = (cx, cz, hw, hl) => {const [wx, wz] = toW(cx, cz), h = {x: wx, z: wz, c: fc, s: fs, hw, hl}; (ctx.groundHoles = ctx.groundHoles || []).push(h); B.gholes.push(h);};
  const bbOf = poly => {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);} return [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];};
  for (const e of L.esc) if (LV[e.k] < LV[D.ground] && LV[e.k + 1] >= LV[D.ground] - .01) gh(...bbOf(e.poly));
  for (const lf of L.lifts) gh(lf.hx - lf.nx * 1.2, lf.hz - lf.nz * 1.2, lf.hw + .6, 1.6);
  if (L.garden) for (const s of L.garden.stairs) gh(...bbOf(s.poly));
  const bb = D.bbox; if (D.pits) for (const [cx, cz, hw, hl, a] of D.pits) hole(cx, cz, hw, hl, a); else hole((bb.x0 + bb.x1) / 2, (bb.z0 + bb.z1) / 2, (bb.x1 - bb.x0) / 2 - .2, (bb.z1 - bb.z0) / 2 - .2);
  if (L.garden) {const [x0, x1, z0, z1] = L.garden.rect; hole((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2);}
  // 动画：扶梯台阶
  const anim = () => {const t = performance.now() / 1000; for (const m of B.steps) {const q = m.userData.lane, dir = q.l.up ? 1 : -1, ph = ((t * .5 / .4 * dir) % 1 + 1) % 1 - .5; m.position.set(q.sx * ph, q.sy * ph, q.sz * ph);}};
  // 白天地面、天花往奶油白收一点（总策划 12-23：白天偏黄，夜里的颜色合适）：白天给这两样盖一层偏冷的校色，夜里原样。颜色是线性空间里乘的
  const dayTint = !D.theme ? null : [[M_.floor, .95, 1.06, 1.34], [M_.ceil2, 1, 1.13, 1.55]].filter(e => e[0]).map(([m, r, g, b]) => ({m, t: [r, g, b], c: m.color.clone(), e: m.emissive.clone()}));
  let tintTod = null; const tint = () => {const t = ctx.getTod?.() || 'day'; if (!dayTint || t === tintTod) return; tintTod = t; const k = t === 'night' ? 0 : t === 'dusk' ? .5 : 1;
    for (const q of dayTint) {const f = q.t.map(v => 1 + (v - 1) * k); q.m.color.setRGB(q.c.r * f[0], q.c.g * f[1], q.c.b * f[2]); q.m.emissive.setRGB(q.e.r * f[0], q.e.g * f[1], q.e.b * f[2]);}};
  B.anim = anim; (ctx.onFrame = ctx.onFrame || []).push(B.animHook = dt => {if (M.state === 'built' && root.visible) {anim(); tint();
    const c = ctx.camera && ctx.camera.position; if (c && B.crowd && !B.crowdOff) {const [lx, lz] = toL(c.x, c.z);
      // 人物出错保护（总策划 12-23）：第一次出错就让走的人原地站住、只报一次；站住以后还出错就不再更新人（停在最后一帧），商场照常
      try {B.crowd.update(lx, c.y - Y0, lz, M.camK ?? 0, !!M.seeAll, false, typeof dt === 'number' ? Math.min(.1, dt) : undefined);}
      catch (e) {if (!B.crowdErr) {B.crowdErr = String(e && e.stack || e).slice(0, 400); console.warn('[商场人物] 走动出错，人改成原地站着：', e);}
        if (B.crowd.stats.frozen || !B.crowd.freeze) B.crowdOff = true; else try {B.crowd.freeze();} catch (e2) {B.crowdOff = true;}}}}});   // 人：站着的镜头动了半米以上才重新分档；走的人每帧走
  M.tris = tris + B.lifts.reduce((s, l) => s + (l.tris || 0), 0); M.calls = calls + B.steps.length; M.built = B; M.partial = null; root.visible = false;
  M.installAtrium?.(M, B);
  // 能看穿楼层的地方（中庭洞口、扶梯井、下沉花园）：世界坐标的包围盒；帧里视锥碰不到这些，就只画人所在那一层
  {const bx = poly => {const b = new T.Box3(); for (const [x, z] of poly) {b.expandByPoint(new T.Vector3(x, LV[0] - 1, z)); b.expandByPoint(new T.Vector3(x, D.top + 1, z));} b.expandByScalar(1.5); return b.applyMatrix4(BASE);};
    B.open = [...L.levels.flatMap(lv => lv.voids || []).map(bx), ...L.esc.map(e => bx(e.well)), ...(L.garden ? [bx(L.garden.poly)] : [])];}
}
const await_ = v => v;
function* importMod(path) {let mod = null, err = null; import(path).then(m => {mod = m;}, e => {err = e;}); while (!mod && !err) yield; if (err) throw err; return mod;}
function* importLift() {let mod = null, err = null; import('./lift.js?v=1012').then(m => {mod = m;}, e => {err = e;}); while (!mod && !err) yield; if (err) throw err; return mod;}
// 斜墙片（扶梯侧板、台阶挡墙）：底边从 (a, yA0) 到 (b, yB0)，顶边 yA1、yB1
function wallSlope(put, T, m, a, b, yA0, yB0, yA1, yB1, t) {const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < .01) return; const nx = -dz / len * t / 2, nz = dx / len * t / 2;
  const v = [[a[0] - nx, yA0, a[1] - nz], [b[0] - nx, yB0, b[1] - nz], [b[0] - nx, yB1, b[1] - nz], [a[0] - nx, yA1, a[1] - nz], [a[0] + nx, yA0, a[1] + nz], [b[0] + nx, yB0, b[1] + nz], [b[0] + nx, yB1, b[1] + nz], [a[0] + nx, yA1, a[1] + nz]];
  const F = [[0, 1, 2, 3], [5, 4, 7, 6], [3, 2, 6, 7], [4, 5, 1, 0], [1, 5, 6, 2], [4, 0, 3, 7]], pos = [], uv = [];
  for (const f of F) {const [p, q, r, s] = f.map(i => v[i]); pos.push(...p, ...q, ...r, ...p, ...r, ...s); uv.push(0, 0, len, 0, len, 1, 0, 0, len, 1, 0, 1);}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); put(m, g);}
// 合并（不依赖 addons）：都转成非索引、只留 position / normal / uv
// 顶点色统一成 16 位归一化（vkit 已经是；别处来的浮点色在这里换）
const c16 = a => {if (a instanceof Uint16Array) return a; const o = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.min(65535, Math.max(0, a[i] * 65535 + .5) | 0); return o;};
function mergeGeoms(T, list) {let n = 0; const ok = []; for (let g of list) {if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal && !g.attributes.color) g.computeVertexNormals(); ok.push(g); n += g.attributes.position.count;} if (!n) return null;
  const vc = ok.every(g => g.attributes.color);   // 顶点色批（mall_kit2.js）：只要位置 + 颜色
  if (vc) {const P = new Float32Array(n * 3), Cc = new Uint16Array(n * 3); let o = 0; for (const g of ok) {P.set(g.attributes.position.array, o * 3); Cc.set(c16(g.attributes.color.array), o * 3); o += g.attributes.position.count;}
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('color', new T.BufferAttribute(Cc, 3, true)); out.computeBoundingSphere(); return out;}
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of ok) {const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c;}
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2)); out.computeBoundingSphere(); return out;}
// 把洞裁到外墙里（中庭洞、扶梯井都在里面，核心筒贴着外墙要裁）
// 直线 a→b 落在多边形里的几段（玻璃顶格栅用）
function cutLine(poly, a, b) {const ts = [], dx = b[0] - a[0], dz = b[1] - a[1];
  for (let i = 0; i < poly.length; i++) {const p = poly[i], q = poly[(i + 1) % poly.length], ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
    const t = ((p[0] - a[0]) * ez - (p[1] - a[1]) * ex) / den, u = ((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / den; if (u >= 0 && u < 1 && t >= 0 && t <= 1) ts.push(t);}
  ts.sort((x, y) => x - y); const out = []; for (let i = 0; i + 1 < ts.length; i += 2) {const m = (ts[i] + ts[i + 1]) / 2; if (pip(poly, a[0] + dx * m, a[1] + dz * m)) out.push([[a[0] + dx * ts[i], a[1] + dz * ts[i]], [a[0] + dx * ts[i + 1], a[1] + dz * ts[i + 1]]]);} return out;}
// 洞口中心、长轴（中庭吊牌、吊饰用）：包围盒中心，长的那边当长轴
function voidAxis(v) {const xs = v.map(q => q[0]), zs = v.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); return {cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, lx: x1 - x0 >= z1 - z0, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2};}
const voidAxisXY = v => {const a = voidAxis(v); return [a.cx, a.cz];};
// 从 (cx, cz) 沿 (dx, dz) 走到出多边形的那一点
function rayOut(v, cx, cz, dx, dz) {let t = 0; while (t < 200 && pip(v, cx + dx * (t + .1), cz + dz * (t + .1))) t += .1; return [cx + dx * t, cz + dz * t];}
const nearShell = (SP, x, z) => pip(SP, x, z) || SP.some((p, i) => segD2(x, z, p, SP[(i + 1) % SP.length]) < .36);   // 在外墙里或墙外 0.6 米内
function clipToShell(h, SP) {const p = clipConvex(h, SP); return p.length >= 3 ? p : null;}
// 外墙线段往外壳里收 d 米（外壳本身的墙面在线上，室内墙贴着它往里放，不穿出去）
function inset(s, d) {const [a, b] = s, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * d, nz = dx / l * d; return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz]];}
// 线段减掉一个矩形（花园挡土墙让出台阶口）
function cutRect(s, r) {const [x0, x1, z0, z1] = r, [a, b] = s, inside = p => p[0] > x0 - .05 && p[0] < x1 + .05 && p[1] > z0 - .05 && p[1] < z1 + .05; const n = 40, out = []; let cur = null;
  for (let i = 0; i <= n; i++) {const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (!inside(p)) {if (!cur) cur = [p, p]; else cur[1] = p;} else if (cur) {out.push(cur); cur = null;}} if (cur) out.push(cur); return out.filter(q => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) > .1);}
// 跑一个会往 ctx.onFrame / onWalk、window 键盘、页面里挂东西的函数（lift.js），记下它挂了什么，拆的时候一起摘掉
function capture(ctx, fn) {const arrs = ['onFrame', 'onWalk'], before = arrs.map(k => (ctx[k] = ctx[k] || []).length), hooks = [], dom = [], kids0 = new Set(document.body.children);
  const add0 = window.addEventListener; window.addEventListener = function (t, f, o) {hooks.push({win: true, t, f, o}); return add0.call(this, t, f, o);};
  let value; try {value = fn();} finally {window.addEventListener = add0;}
  arrs.forEach((k, i) => {for (const f of ctx[k].slice(before[i])) hooks.push({arr: k, f});});
  for (const c of document.body.children) if (!kids0.has(c)) dom.push(c);
  return {value, hooks, dom};}
// ---- 拆：网格、材质、贴图全部释放，钩子摘掉，地形洞还回去 ----
function teardown(ctx, M) {const B = M.built; if (!B) {M.state = 'idle'; return;}
  ctx.scene.remove(B.root); for (const d of Object.values(B.lvd || {})) for (const g of d.geo) g.dispose(); B.lvJob = null; for (const sp of M.spotBy ? M.spotBy.values() : []) sp.dy = -1;
  for (const lv of M.L.levels) for (const o of lv.plots) o.fit = null;
  for (const im of B.folk || []) im.dispose?.(); B.crowd?.dispose?.(); for (const g of B.own.geo) g.dispose(); for (const m of B.own.mat) m.dispose(); for (const t of B.own.tex) t.dispose();
  for (const Lf of B.lifts) {ctx.scene.remove(Lf.root); Lf.root.traverse(o => {if (o.isMesh) {o.geometry.dispose(); for (const m of [].concat(o.material)) {m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose();}}});}
  for (const h of B.hooks) {if (h.win) window.removeEventListener(h.t, h.f, h.o); else {const a = ctx[h.arr], i = a.indexOf(h.f); if (i >= 0) a.splice(i, 1);}}
  for (const el of B.dom) el.remove();
  {const a = ctx.onFrame, i = a.indexOf(B.animHook); if (i >= 0) a.splice(i, 1);}
  const TH = ctx.terrainHoles; if (TH) for (const v of B.holes) {const i = TH.A.value.indexOf(v); if (i < 0 || i >= TH.n.value) continue; const n = --TH.n.value; const a = TH.A.value[i], b = TH.B.value[i]; TH.A.value[i] = TH.A.value[n]; TH.B.value[i] = TH.B.value[n]; TH.A.value[n] = a; TH.B.value[n] = b; a.set(0, 0, 0, 0); b.set(0, 0, 0, 0);}
  {const a = ctx.groundHoles || []; for (const h of B.gholes) {const i = a.indexOf(h); if (i >= 0) a.splice(i, 1);}}
  M.built = null; M.state = 'idle'; M.tris = 0; M.calls = 0; console.log(`${M.D.name}室内：走远了，拆掉`);}
