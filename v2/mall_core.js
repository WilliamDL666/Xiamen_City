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
import {NAMES, shopName, shopKind} from './mall_names.js?v=1012';

const D2R = Math.PI / 180, CELL = .25, R_P = .25;   // 栅格边长；人的半径（墙按这个加厚）

// ================= 几何小工具（纯数学） =================
const area = p => {let s = 0; for (let i = 0; i < p.length; i++) {const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1];} return s / 2;};   // 标准鞋带公式（x、z 当平面坐标）
const ccw = p => (area(p) < 0 ? p.slice().reverse() : p);
export function pip(p, x, z) {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;}
const segD2 = (x, z, a, b) => {const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)), ex = a[0] + t * dx - x, ez = a[1] + t * dz - z; return ex * ex + ez * ez;};
// 半平面裁剪：保留 f(p) >= 0（f 线性）
function clipHalf(poly, f) {const out = []; for (let i = 0; i < poly.length; i++) {const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
  if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) {const t = fa / (fa - fb); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);}} return out;}
// 凸多边形裁剪（Sutherland–Hodgman）：保留在 clip 每条边左侧（area > 0 的多边形内侧）
function clipConvex(poly, clip) {let out = poly; const c = ccw(clip); for (let i = 0; i < c.length && out.length; i++) {const a = c[i], b = c[(i + 1) % c.length]; out = clipHalf(out, p => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));} return out;}

export function makeGeo(D) {
  const [pcx, pcz] = D.pc || [0, 0];
  const polar = (r, a) => [pcx + r * Math.sin(a * D2R), pcz + r * Math.cos(a * D2R)];
  const rOf = (x, z) => Math.hypot(x - pcx, z - pcz), aOf = (x, z) => Math.atan2(x - pcx, z - pcz) / D2R;
  const arc = (r, a0, a1, step = 1.2) => {const n = Math.max(1, Math.ceil(Math.abs(a1 - a0) / step)), out = []; for (let i = 0; i <= n; i++) out.push(polar(r, a0 + (a1 - a0) * i / n)); return out;};
  const S = D.shell;
  // 外墙内侧：后墙 + 两侧 + 前弧（凸）
  const shellPoly = (() => {const zA = x => pcz + Math.sqrt(S.arcR * S.arcR - x * x); const a0 = aOf(S.x0, zA(S.x0)), a1 = aOf(S.x1, zA(S.x1));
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
  function clipped(s, withShell = true) {let p = shape(s); if (withShell) p = clipConvex(p, shellPoly);
    for (const c of s.clip || []) {if (c.disk) p = clipConvex(p, disk(c.disk)); if (c.x0 !== undefined) p = clipHalf(p, q => q[0] - c.x0); if (c.x1 !== undefined) p = clipHalf(p, q => c.x1 - q[0]);
      if (c.z0 !== undefined) p = clipHalf(p, q => q[1] - c.z0); if (c.z1 !== undefined) p = clipHalf(p, q => c.z1 - q[1]);}
    return p.length >= 3 && Math.abs(area(p)) > .5 ? ccw(p) : null;}
  return {polar, rOf, aOf, arc, shellPoly, shape, clipped, disk};
}

// ================= layout：纯数据 =================
export function layout(D, opt = {}) {
  const G = makeGeo(D), LV = D.levels.map(l => l.y), NL = LV.length;
  const has = (o, k) => !o.k || o.k.includes(k);
  const L = {D, G, LV, NL, levels: []};
  // 扶梯：本地点、方向
  L.esc = (D.esc || []).map((e, i) => {const [bx, bz] = G.polar(e.r0, e.a), ux = Math.sin(e.a * D2R), uz = Math.cos(e.a * D2R), tx = Math.cos(e.a * D2R), tz = -Math.sin(e.a * D2R);
    const half = Math.max(...e.lanes.map(l => Math.abs(l.off))) + .75, land = 1.3;
    const pt = (s, t) => [bx + ux * s + tx * t, bz + uz * s + tz * t], loc = (x, z) => [(x - bx) * ux + (z - bz) * uz, (x - bx) * tx + (z - bz) * tz];
    const ramp = s => (s <= land ? LV[e.k] : s >= e.len - land ? LV[e.k + 1] : LV[e.k] + (LV[e.k + 1] - LV[e.k]) * (s - land) / (e.len - 2 * land));
    return {...e, id: 'E' + i, bx, bz, ux, uz, tx, tz, half, land, pt, loc, ramp, poly: [pt(0, -half), pt(e.len, -half), pt(e.len, half), pt(0, half)], well: [pt(-.3, -half - .1), pt(e.len - land, -half - .1), pt(e.len - land, half + .1), pt(-.3, half + .1)]};});
  // 门（本地线段）
  L.doors = (D.doors || []).map(d => {const seg = d.seg || (() => {const [r, , a0, a1] = d.sec; return [G.polar(r, a0), G.polar(r, a1)];})(); return {...d, seg};});
  // 花园
  if (D.garden) {const g = D.garden; L.garden = {...g, poly: G.shape(g), stairs: (g.stairs || []).map(s => ({...s, poly: G.shape(s)}))};}
  // 每层
  let fillI = 0;
  for (let k = 0; k < NL; k++) {
    const lv = {k, y: LV[k], name: D.levels[k].n, public: [], plots: [], voids: [], cores: [], walls: []};
    for (const p of D.public) if (has(p, k)) {const poly = G.clipped(p); if (poly) lv.public.push({id: p.id, name: p.name, poly});}
    lv.vdefs = []; for (const v of D.voids || []) if (has(v, k)) {lv.voids.push(G.shape(v)); lv.vdefs.push(v);}
    for (const c of D.core || []) if (has(c, k)) lv.cores.push({name: c.name, poly: G.shape(c)});
    // 铺位
    const byId = {};
    for (const p of D.plots) {if (!has(p, k)) continue; const poly = G.clipped(p); if (!poly) continue;
      const o = {id: p.id, key: k + ':' + p.id, lk: D.levels[k].n + ':' + p.id, k, poly, front: p.front, kind: p.kind || 'shop', label: p.label, sub: [p.id]}; byId[p.id] = o; lv.plots.push(o);}
    // 合并成一家店（大店）：被合并的铺位并进主铺位
    for (const o of lv.plots) {const sp = D.shops[o.lk]; if (!sp) continue; o.shop = sp; for (const m of sp.merge || []) {const q = byId[m]; if (q && !q.into) {q.into = o; o.sub.push(m);}}}
    lv.plots = lv.plots.filter(o => {if (o.into) {o.into.parts = (o.into.parts || [o.into]).concat([o]); return false;} return true;});
    for (const o of lv.plots) {o.parts = o.parts || [o];
      if (o.kind === 'svc') {o.name = o.label || '服务'; continue;}
      if (o.shop) {o.name = shopName(D.id, o.shop.key) || o.shop.key; o.type = shopKind(D.id, o.shop.key); o.big = !!o.shop.big; o.enter = !!(o.shop.in || o.shop.big); o.real = true;}
      else {const f = D.fill[k] || D.fill[0]; o.name = f[fillI++ % f.length]; o.type = o.name; o.real = false;}}
    // 门头边：每个部分多边形里落在 front 上的边
    const onFront = (f, a, b) => {const m = (fn, v) => Math.abs(fn(a) - v) < .08 && Math.abs(fn(b) - v) < .08;
      if (f.r !== undefined) return m(q => G.rOf(q[0], q[1]), f.r); if (f.a !== undefined) return m(q => G.aOf(q[0], q[1]), f.a);
      if (f.x !== undefined) return m(q => q[0], f.x); if (f.z !== undefined) return m(q => q[1], f.z); return false;};
    for (const o of lv.plots) {o.fronts = []; o.sides = [];
      for (const part of o.parts) {const P = part.poly, f = part.front || o.front;
        for (let i = 0; i < P.length; i++) {const a = P[i], b = P[(i + 1) % P.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .02) continue;
          const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          // 合并店内部的隔墙不要：中点落在同一家店别的部分的边上
          const inner = o.parts.some(q => q !== part && q.poly.some((c, j) => segD2(mid[0], mid[1], c, q.poly[(j + 1) % q.poly.length]) < .01));
          if (inner) continue;
          (f && onFront(f, a, b) ? o.fronts : o.sides).push([a, b]);}}
      // 门：最长那段门头边的中点；大店两扇
      const fl = o.fronts.map(s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1])), tot = fl.reduce((s, v) => s + v, 0);
      o.frontLen = tot; o.doors = [];
      const at = t => {let acc = 0; for (let i = 0; i < o.fronts.length; i++) {if (acc + fl[i] >= t) {const [a, b] = o.fronts[i], u = (t - acc) / fl[i]; return {x: a[0] + u * (b[0] - a[0]), z: a[1] + u * (b[1] - a[1]), seg: i};} acc += fl[i];} return null;};
      if (tot > 1.5 && o.kind !== 'svc') {const w = o.big ? 4 : tot < 6 ? 1.8 : 2.4; for (const t of o.big && tot > 16 ? [tot * .3, tot * .7] : [tot / 2]) {const d = at(t); if (d) o.doors.push({...d, w});}}
      if (o.kind === 'svc' && tot > 1.5) {const d = at(tot / 2); if (d) o.doors.push({...d, w: Math.min(tot - .6, 6.2)});}
      const c = o.parts[0].poly.reduce((s, q) => [s[0] + q[0], s[1] + q[1]], [0, 0]); o.c = [c[0] / o.parts[0].poly.length, c[1] / o.parts[0].poly.length];}
    L.levels.push(lv);
  }
  // 外墙段（每层）：外墙内侧多边形的边，门的地方留口（门是外墙上的一段）
  const SP = G.shellPoly;
  for (const lv of L.levels) {lv.shellWalls = [];
    for (let i = 0; i < SP.length; i++) {let segs = [[SP[i], SP[(i + 1) % SP.length]]];
      for (const d of L.doors) if (d.k === lv.k) segs = segs.flatMap(s => cut(s, d.seg));
      lv.shellWalls.push(...segs);}}
  // 公共走道和铺位之间、铺位之间的墙：铺位 sides（实墙）+ fronts 减门（玻璃门头）
  for (const lv of L.levels) for (const o of lv.plots) {o.glass = []; for (const f of o.fronts) {let segs = [f]; for (const d of o.doors) segs = segs.flatMap(s => cutAt(s, d)); o.glass.push(...segs);}}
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
    if (lv.k === D.ground) yield* fill(a, [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]], 1);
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
    for (const s of lv.shellWalls) yield* line(a, s, .15 + R_P, 2);
    for (const o of lv.plots) if (o.open) {for (const s of o.sides) yield* line(a, s, .12 + R_P, 2); for (const s of o.glass) yield* line(a, s, .08 + R_P, 2);}
    // 花园四周：街面那层（地编的地形）走到坑边就挡住（栏杆），台阶口除外
    if (L.garden && lv.k === D.ground) {yield* fill(a, L.garden.poly, 2); for (const s of L.garden.stairs) yield* fill(a, s.poly, 2, 'and');}
    R.lv.push(a);}
  R.at = (k, x, z) => {const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL); if (i < 0 || j < 0 || i >= W || j >= H) return 0; return R.lv[k][j * W + i];};
  return R;
}

// ================= 游戏里：按需搭、拆 =================
export async function mountMall(ctx, id, P) {
  if (/[?&]oldmalls4\b/.test(location.search)) return null;
  const mod = await import(`./mall_${id}.js?v=1012`), D = mod.DEF, L = layout(D, {raster: false}), LV = L.LV, T = ctx.THREE;   // 栅格在 build 里分帧算
  const cf = Math.cos(P.face || 0), sf = Math.sin(P.face || 0), Y0 = P.y;
  const toW = (lx, lz) => [P.x + lx * cf + lz * sf, P.z - lx * sf + lz * cf], toL = (x, z) => {const dx = x - P.x, dz = z - P.z; return [dx * cf - dz * sf, dx * sf + dz * cf];};
  const BASE = new T.Matrix4().makeRotationY(P.face || 0).setPosition(P.x, Y0, P.z);
  const M = {id, D, L, P, toW, toL, Y0, BASE, state: 'idle', built: null, ms: 0, top: {ms: 0}, lab: '', tris: 0, calls: 0}; let R = null;
  // 城市草丛、树丛别长进商场里：给 ground_fill.js / anime_foliage.js 用（外壳占地、下沉花园里返回 true）
  {const SP = L.G.shellPoly, prev = ctx.mall4Clear; ctx.mall4Clear = (x, z) => {if (prev && prev(x, z)) return true; const [lx, lz] = toL(x, z); return (lx > D.bbox.x0 && lx < D.bbox.x1 && lz > D.bbox.z0 && lz < D.bbox.z1 && pip(SP, lx, lz)) || inGarden(lx, lz);};}
  (ctx.malls4 = ctx.malls4 || {})[id] = M;
  const B = D.bbox, inBox = (lx, lz, m = 0) => lx > B.x0 - m && lx < B.x1 + m && lz > B.z0 - m && lz < B.z1 + m;
  const inGarden = (lx, lz) => !!L.garden && pip(L.garden.poly, lx, lz);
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
  const freeZone = (x, z, y) => {if (!ready()) return false; const [lx, lz] = toL(x, z); const yr = y - Y0; return (inBox(lx, lz, .5) || inGarden(lx, lz)) && yr < D.top + 1 && yr > LV[0] - 3;};
  (ctx.surfaces = ctx.surfaces || []).push(surface); (ctx.blockers = ctx.blockers || []).push(blocker); (ctx.freeZones = ctx.freeZones || []).push(freeZone);
  // 扶梯带人走：0.5 米 / 秒
  (ctx.onWalk = ctx.onWalk || []).push((p, dt) => {if (!ready()) return; const [lx, lz] = toL(p.x, p.z); const rp = rampAt(lx, lz, p.y - Y0); if (!rp || rp.r.kind !== 'esc') return; const e = rp.r.e; if (Math.abs(rp.y - (p.y - Y0)) > .8) return;
    const lane = e.lanes.find(l => Math.abs(rp.t - l.off) < .5); if (!lane) return; const v = .5 * (lane.up ? 1 : -1) * Math.min(dt || 0, .1);
    p.x += (e.ux * cf + e.uz * sf) * v; p.z += (-e.ux * sf + e.uz * cf) * v;});
  // ---- 按需：250 米内分帧搭，400 米外拆 ----
  const [CX, CZ] = toW(0, 0); let job = null, chk = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera && ctx.camera.position; if (!c) return;
    if (job) {const t0 = performance.now(); let r; do {const t1 = performance.now(); r = job.next(); const dt1 = performance.now() - t1; if (dt1 > M.top.ms) M.top = {ms: +dt1.toFixed(1), lab: M.lab};} while (!r.done && performance.now() - t0 < 4); M.ms = Math.max(M.ms, performance.now() - t0); if (r.done) {job = null; R = L.raster; M.state = 'built'; console.log(`${D.name}室内：搭好了，${Math.round(M.tris / 1000)}k 面，${M.calls} 次绘制`);} return;}
    if ((chk -= dt || 0) > 0 && M.state !== 'built') return; chk = .5;
    const d = Math.hypot(c.x - CX, c.z - CZ);
    if (M.state === 'idle' && d < 250) {M.state = 'building'; job = build(ctx, M);}
    else if (M.state === 'built' && d > 400) {teardown(ctx, M); R = null;}
    else if (M.state === 'built') {const [lx, lz] = toL(c.x, c.z), show = inBox(lx, lz, 18) || inGarden(lx, lz) || (L.garden && pip(L.garden.poly, lx - 8, lz)); if (show !== M.built.root.visible) {M.built.root.visible = show; for (const Lf of M.built.lifts) Lf.root.visible = show;}}});
  // 直接传送进来（打车、地图）：立刻搭完（不分帧）
  M.drop = () => {job = null; teardown(ctx, M); R = null;};   // 测试用：立刻拆
  M.now = () => {if (M.state === 'built') return; if (!job) {M.state = 'building'; job = build(ctx, M);} let r; do {r = job.next();} while (!r.done); job = null; R = L.raster; M.state = 'built';};
  return M;
}

// ---- 搭：生成器，每一步一小块 ----
function* build(ctx, M) {
  const T = ctx.THREE, {D, L, BASE, toW, toL, Y0} = M, LV = L.LV, ST = D.style || {};
  const root = new T.Group(); root.name = 'mall4:' + D.id; root.matrixAutoUpdate = false; root.matrix.copy(BASE); root.matrixWorldNeedsUpdate = true;
  const own = {geo: [], mat: [], tex: []}, B = {root, lifts: [], own, holes: [], gholes: [], hooks: [], dom: [], steps: []};
  const tex = t => {own.tex.push(t); return t;};
  const MS = (o, env = .4) => {const m = new T.MeshStandardMaterial(Object.assign({side: T.DoubleSide}, o)); m.userData.toy = true; m.envMapIntensity = env; own.mat.push(m); return m;};
  const rnd = (() => {let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647);})();
  // ---- 材质：深灰、暖灰石材 + 细金线（磐基）；别的商场换 DEF.style ----
  const C = Object.assign({floor: '#7a736b', vein: '#a39a90', wall: '#a59b90', wall2: '#80796f', ceil: '#4b4845', gold: '#d2ab5e', glass: '#c9dade', fascia: '#33302d', sign: '#2a2724'}, ST);
  const stoneTex = (base, vein, S = 512) => {const [c, g] = ctx.cv(S, S); g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1600; i++) {g.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect(rnd() * S, rnd() * S, 2 + rnd() * 3, 2);}
    g.strokeStyle = vein; g.globalAlpha = .45; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) {g.beginPath(); let x = rnd() * S, y = 0; g.moveTo(x, y); while (y < S) {x += (rnd() - .5) * 40; y += 20 + rnd() * 30; g.lineTo(x, y);} g.stroke();} g.globalAlpha = 1;
    g.fillStyle = 'rgba(20,20,20,.35)'; for (let i = 0; i <= 4; i++) {g.fillRect(i * S / 4 - 1, 0, 2, S); g.fillRect(0, i * S / 4 - 1, S, 2);}
    const t = tex(ctx.ctex(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;};
  M.lab = '栅格';
  {const g = rasterGen(L); let r; do {r = g.next(); yield;} while (!r.done); L.raster = r.value;}
  M.lab = '贴图';
  const floorT = stoneTex(C.floor, C.vein); floorT.repeat.set(1 / 4, 1 / 4);
  const ceilT = (() => {const S = 256, [c, g] = ctx.cv(S, S); g.fillStyle = C.ceil; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < S; i += 32) g.fillRect(0, i, S, 1);
    for (const [x, y] of [[64, 64], [192, 64], [64, 192], [192, 192]]) {const gr = g.createRadialGradient(x, y, 0, x, y, 14); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(.45, '#f3e5c8'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = gr; g.fillRect(x - 14, y - 14, 28, 28);}
    const t = tex(ctx.ctex(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 6, 1 / 6); return t;})();
  const wallT = stoneTex(C.wall, '#9a928a', 256); wallT.repeat.set(1 / 3, 1 / 3);
  const hoardT = (() => {const S = 256, [c, g] = ctx.cv(S, S); g.fillStyle = '#e6dccb'; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(120,100,70,.18)'; for (let x = 0; x < S; x += 64) g.fillRect(x, 0, 2, S);
    g.fillStyle = C.gold; g.fillRect(0, 22, S, 3); g.fillRect(0, S - 30, S, 3); g.fillStyle = 'rgba(210,171,94,.35)'; for (let x = 32; x < S; x += 64) {g.beginPath(); g.arc(x, S / 2, 10, 0, 7); g.fill();}
    const t = tex(ctx.ctex(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 4.2); return t;})();
  const skyT = (() => {const S = 128, [c, g] = ctx.cv(S, S); const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, '#eef4f8'); gr.addColorStop(1, '#dfe9ef'); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.fillStyle = '#5a5650'; g.fillRect(0, 0, S, 5); g.fillRect(0, 0, 5, S);
    const t = tex(ctx.ctex(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 3, 1 / 3); return t;})();
  const M_ = {
    floor: MS({map: floorT, color: '#ffffff', roughness: .14, metalness: .06, emissive: '#6a5f52', emissiveIntensity: .62}, 1.1),
    inlay: MS({color: '#3a3633', roughness: .12, metalness: .08, emissive: '#1c1a18', emissiveIntensity: .4}, 1.1),   // 中庭四周深色石材镶边
    hoard: MS({map: hoardT, color: '#ffffff', emissive: '#ffffff', emissiveMap: hoardT, emissiveIntensity: .55, roughness: .5}),   // 还没开的店：暖色围挡
    ceil: MS({map: ceilT, color: '#ffffff', roughness: .8, emissive: '#fff1dc', emissiveMap: ceilT, emissiveIntensity: .95}),
    cove: MS({color: '#ffffff', emissive: '#ffe4b8', emissiveIntensity: 2.1}),   // 暖白灯带
    sky: MS({map: skyT, color: '#ffffff', emissive: '#ffffff', emissiveMap: skyT, emissiveIntensity: 1.05, roughness: .3}),
    wall: MS({map: wallT, color: '#ffffff', roughness: .55, emissive: '#5e564d', emissiveIntensity: .5}),
    wall2: MS({color: C.wall2, roughness: .6, emissive: '#4c463f', emissiveIntensity: .45}),
    fascia: MS({color: C.fascia, roughness: .45, metalness: .2, emissive: '#151414', emissiveIntensity: .3}),
    gold: MS({color: C.gold, roughness: .3, metalness: .85, emissive: '#5c4520', emissiveIntensity: .5}, 1.2),
    glass: MS({color: C.glass, roughness: .05, metalness: .2, transparent: true, opacity: .28, depthWrite: false}),
    steel: MS({color: '#cfd2d4', roughness: .25, metalness: .75, emissive: '#3c3f42', emissiveIntensity: .4}, 1),
    dark: MS({color: '#1d1d1e', roughness: .5}),
    pave: MS({color: '#8d8a84', roughness: .85, emissive: '#2c2b29', emissiveIntensity: .25}),
    lawn: MS({color: '#6f9a54', roughness: .95, emissive: '#1f2c17', emissiveIntensity: .25}),
    step: MS({color: '#3b3c3e', roughness: .5, metalness: .3, emissive: '#151515', emissiveIntensity: .3}),
    shopIn: MS({color: '#2a2928', roughness: .9}),
  };
  // 招牌字：一张大图集，每块 512×96
  M.lab = '招牌图集';
  const sign = (() => {const N = 128, S = 2048, [c, g] = ctx.cv(S, S), cw = 512, ch = 96; let n = 0; g.fillStyle = C.sign; g.fillRect(0, 0, S, S); const t = tex(ctx.ctex(c)); t.anisotropy = 8;
    const m = MS({map: t, color: '#ffffff', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .7, roughness: .4});
    return {m, put(text, sub) {if (n >= N) return [0, 0, 0, 0]; const i = n++, x = (i % 4) * cw, y = Math.floor(i / 4) * ch; g.fillStyle = C.sign; g.fillRect(x, y, cw, ch);
      g.fillStyle = C.gold; g.fillRect(x, y + ch - 4, cw, 2); g.fillStyle = '#f4efe6'; let fs = 52; g.font = `600 ${fs}px "Microsoft YaHei","PingFang SC",sans-serif`; while (g.measureText(text).width > cw - 40 && fs > 20) {fs -= 2; g.font = `600 ${fs}px "Microsoft YaHei","PingFang SC",sans-serif`;}
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x + cw / 2, y + ch / 2 - (sub ? 8 : 0)); if (sub) {g.font = '400 20px "Microsoft YaHei",sans-serif'; g.fillStyle = 'rgba(244,239,230,.7)'; g.fillText(sub, x + cw / 2, y + ch - 20);} t.needsUpdate = true;
      return [x / S, 1 - (y + ch) / S, (x + cw) / S, 1 - y / S];}};})();
  // ---- 几何收集：每个材质一批，最后按楼层合并 ----
  const BK = new Map(); let curLv = 0;
  const put = (m, g) => {const key = m.uuid + '|' + curLv; let a = BK.get(key); if (!a) BK.set(key, a = {m, list: []}); a.list.push(g);};
  const box = (m, x, y, z, w, h, d, ry = 0) => {const g = new T.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); put(m, g);};
  // 竖墙片：线段 a→b，从 y0 到 y1，厚 t
  const wall = (m, a, b, y0, y1, t = .2) => {const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < .05 || y1 - y0 < .02) return; const g = new T.BoxGeometry(len, y1 - y0, t); g.rotateY(-Math.atan2(dz, dx)); g.translate((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2);
    // 石材墙按米铺贴图
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * len, uv.getY(i) * (y1 - y0)); put(m, g);};
  // 水平多边形（带洞），y 高，朝上 / 朝下
  const slab = (m, poly, holes, y, down = false) => {const sh = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)));
    for (const h of holes) sh.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))));
    const g = new T.ShapeGeometry(sh, 4); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    if (down) {const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) {const a = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = a;} const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setY(i, -n.getY(i));}
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)); put(m, g);};
  yield;
  // ================= 楼板、吊顶、外墙 =================
  const SP = L.G.shellPoly, TOPY = D.top;
  const holesOf = lv => [...lv.voids, ...L.esc.filter(e => e.k + 1 === lv.k).map(e => e.well), ...lv.cores.map(c => c.poly)];
  M.lab = '楼层';
  let pc = 0;
  for (const lv of L.levels) {curLv = lv.k; const y = lv.y, k = lv.k, yUp = k + 1 < L.NL ? LV[k + 1] - D.slab : TOPY;
    const holes = holesOf(lv).map(h => clipToShell(h, SP)).filter(Boolean);
    slab(M_.floor, SP, holes, y + .02);
    if (k === D.ground) {const b = D.bbox; slab(M_.pave, [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]], [SP], y + .015);}
    // 楼板下面 = 下一层的吊顶（同一套洞）；最上一层是屋面，中庭上开天窗
    if (k + 1 < L.NL) {const up = L.levels[k + 1]; slab(M_.ceil, SP, holesOf(up).map(h => clipToShell(h, SP)).filter(Boolean), yUp, true);}
    else {slab(M_.ceil, SP, D.skylight ? [L.G.shape(D.skylight)] : [], TOPY - .2, true); if (D.skylight) slab(M_.sky, L.G.shape(D.skylight), [], TOPY - .05, true);}   // 天窗：发光的磨砂玻璃顶（外壳屋面不开洞）
    // 中庭洞边：楼板厚度 + 金线 + 玻璃栏板 + 扶手
    for (const v of lv.voids) for (let i = 0; i < v.length; i++) {const a = v[i], b = v[(i + 1) % v.length];
      wall(M_.wall, a, b, y - D.slab - .6, y - .02, .3); wall(M_.gold, a, b, y - D.slab - .66, y - D.slab - .6, .32); wall(M_.cove, a, b, y - D.slab - .74, y - D.slab - .66, .12);   // 楼板边：暖灰石材厚挡板 + 金线 + 灯带
      wall(M_.inlay, a, b, y, y + .14, .3); wall(M_.glass, a, b, y + .14, y + 1.08, .04); wall(M_.gold, a, b, y + 1.06, y + 1.14, .09);}   // 石材压顶 + 玻璃栏板 + 金色扶手
    // 地面：中庭四周一圈深色石材镶边 + 一道细金线
    for (const vd of lv.vdefs) {const [r0, r1, a0, a1] = vd.sec, rm = (r0 + r1) / 2, ring = m => L.G.shape({sec: [r0 - m, r1 + m, a0 - m / rm / D2R, a1 + m / rm / D2R], cap: vd.cap});
      slab(M_.inlay, ring(1.4), [ring(0)], y + .026); slab(M_.gold, ring(1.55), [ring(1.4)], y + .026);}
    // 外墙内侧（整层高），门的地方留口，门洞上面补门楣
    for (const s of lv.shellWalls) {const [a, b] = inset(s, .17), arcSeg = [a, b].every(p => Math.abs(L.G.rOf(p[0], p[1]) - D.shell.arcR) < .5);
      if (arcSeg && k === D.ground) {wall(M_.glass, a, b, y, y + 4.6, .05); wall(M_.fascia, a, b, y + 4.6, yUp, .3); box(M_.dark, a[0], y, a[1], .09, 4.6, .09);}
      else wall(M_.wall, a, b, y, yUp, .3);}
    for (const d of L.doors) if (d.k === k) {wall(M_.wall, d.seg[0], d.seg[1], y + 3.4, yUp, .3); wall(M_.gold, d.seg[0], d.seg[1], y + 3.35, y + 3.42, .34); for (const p of d.seg) box(M_.gold, p[0], y, p[1], .16, 3.4, .16);}
    // 核心筒外墙
    for (const c of lv.cores) for (let i = 0; i < c.poly.length; i++) wall(M_.wall2, c.poly[i], c.poly[(i + 1) % c.poly.length], y, yUp, .3);
    yield;
    // ================= 铺位：隔墙、玻璃门头、门框、招牌 =================
    M.lab = '铺位';
    for (const o of lv.plots) {
      for (const s of o.sides) wall(M_.wall2, s[0], s[1], y, yUp, .2);
      const hd = Math.min(yUp - y - .2, 4.2);                     // 门头玻璃高度，上面是招牌带
      for (const s of o.glass) {wall(o.open || o.kind === 'svc' ? M_.glass : M_.hoard, s[0], s[1], y + .02, y + hd, .06); wall(M_.fascia, s[0], s[1], y, y + .12, .12);   // 踢脚
        const len = Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]), n = Math.max(1, Math.round(len / 2.2)); for (let i = 0; i <= n; i++) {const t = i / n, x = s[0][0] + (s[1][0] - s[0][0]) * t, z = s[0][1] + (s[1][1] - s[0][1]) * t; box(M_.dark, x, y, z, .07, hd, .07);}}
      // 门：门框（金色细框）；第一次交店还没开，门口一块「即将开业」的围挡
      for (const d of o.doors) {const sg = o.fronts[d.seg], ux = (sg[1][0] - sg[0][0]), uz = (sg[1][1] - sg[0][1]), ul = Math.hypot(ux, uz), tx = ux / ul, tz = uz / ul, a = [d.x - tx * d.w / 2, d.z - tz * d.w / 2], b = [d.x + tx * d.w / 2, d.z + tz * d.w / 2];
        box(M_.gold, a[0], y, a[1], .1, hd, .1); box(M_.gold, b[0], y, b[1], .1, hd, .1); wall(M_.gold, a, b, y + hd - .1, y + hd, .1);
        if (!o.open) wall(o.kind === 'svc' ? M_.wall2 : M_.hoard, a, b, y + .02, y + hd - .1, .06);}
      // 店里先铺一层深色（门关着，从玻璃看进去不是空的灰板）
      if (!o.open) for (const part of o.parts) slab(M_.shopIn, part.poly, [], y + .04);
      // 招牌带：门头边上方，整段深色 + 中间一块字
      for (const f of o.fronts) wall(M_.fascia, f[0], f[1], y + hd, yUp, .16);
      if (o.fronts.length && o.frontLen > 2) {const d = o.doors[0] || {x: (o.fronts[0][0][0] + o.fronts[0][1][0]) / 2, z: (o.fronts[0][0][1] + o.fronts[0][1][1]) / 2, seg: 0}, sg = o.fronts[d.seg];
        const ux = sg[1][0] - sg[0][0], uz = sg[1][1] - sg[0][1], ul = Math.hypot(ux, uz), tx = ux / ul, tz = uz / ul;
        // 朝走道的法线：从铺位中心指向门头
        let nx = -tz, nz = tx; if ((d.x - o.c[0]) * nx + (d.z - o.c[1]) * nz < 0) {nx = -nx; nz = -nz;}
        const w = Math.min(o.frontLen * .7, o.big ? 9 : 5.2), h = w * 96 / 512, uv = sign.put(o.name, o.kind === 'svc' ? '' : o.real ? '' : ''), cy = y + hd + Math.min(yUp - y - hd, 1.1) / 2;
        const g = new T.PlaneGeometry(w, h); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) ? uv[2] : uv[0], u.getY(i) ? uv[3] : uv[1]);
        g.rotateY(Math.atan2(nx, nz)); g.translate(d.x + nx * .1, cy, d.z + nz * .1); put(sign.m, g);}
      if (++pc % 4 === 0) yield;
    }
    yield;
  }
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
  for (const lf of D.lifts || []) {const [hx, hz] = L.G.polar(lf.r, lf.a), nx = Math.sin(lf.a * D2R), nz = Math.cos(lf.a * D2R), tx = Math.cos(lf.a * D2R), tz = -Math.sin(lf.a * D2R);
    const cap = capture(ctx, () => makeLifts(ctx, {base: BASE, toW, toL, Y0, levels: LV.map((y, k) => ({y, yc: (k + 1 < L.NL ? LV[k + 1] - D.slab : D.top) - .4, name: D.levels[k].n, sub: D.levels[k].sub || ''})), halls: [{x: hx, z: hz, tx, tz, nx, nz, hw: lf.hw, cars: lf.cars}], start: D.ground, title: lf.title, note: lf.note}));
    B.lifts.push(cap.value); B.hooks.push(...cap.hooks); B.dom.push(...cap.dom); yield;}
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
    yield;}
  // ================= 合并 =================
  M.lab = '合并';
  let tris = 0, calls = 0;
  for (const {m, list} of BK.values()) {for (let i = 0; i < list.length; i += 150) {const g = mergeGeoms(T, list.slice(i, i + 150)); for (const q of list.slice(i, i + 150)) q.dispose(); if (!g) continue; own.geo.push(g); const o = new T.Mesh(g, m); o.matrixAutoUpdate = false; if (m.transparent) o.renderOrder = 2; root.add(o); tris += (g.index ? g.index.count : g.attributes.position.count) / 3; calls++; yield;}}
  // 外壳自己的底面（y≈0）会把中庭、扶梯洞盖住：把外壳占地里 y < 0.3 的三角形删掉（只动内存里的几何；外面看不见底面）
  M.lab = '外壳底面';
  {const sh = ctx.scene.getObjectByName('tripo:' + D.id), v3 = new T.Vector3(), S0 = D.shell, ms = [];
    if (sh) {sh.updateMatrixWorld(true); sh.traverse(o => {if (o.isMesh && o.geometry.attributes.position && !o.geometry.userData.m4Cut) ms.push(o);});}
    for (const o of ms) {const g = o.geometry, pos = g.attributes.position; g.userData.m4Cut = true; const idx = g.index ? g.index.array : null, nT = (idx ? idx.length : pos.count) / 3, keep = []; let cut = 0;
      for (let t3 = 0; t3 < nT; t3++) {const ii = [0, 1, 2].map(j => idx ? idx[t3 * 3 + j] : t3 * 3 + j); let low = true;
        for (const i of ii) {v3.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const [lx, lz] = toL(v3.x, v3.z); if (v3.y - Y0 > .3 || lx < S0.x0 - .5 || lx > S0.x1 + .5 || lz < S0.z0 - .5 || L.G.rOf(lx, lz) > S0.arcR + .6) {low = false; break;}}
        if (low) cut++; else keep.push(...ii);}
      if (cut) {const nI = new (pos.count > 65535 ? Uint32Array : Uint16Array)(keep); g.setIndex(new T.BufferAttribute(nI, 1)); M.cutTris = (M.cutTris || 0) + cut;}
      yield;}}
  M.lab = '上场景';
  ctx.scene.add(root); root.updateMatrixWorld(true);
  // ---- 地形挖洞：外壳占地（B1 和中庭看得见地下）、下沉花园 ----
  // 着色器（city.js）：l.x = dx·cos − dz·sin（本地 x）、l.y = dx·sin + dz·cos（本地 z）；A = (x, z, sin, cos)、B = (半宽, 半长)
  // 走路（main.js inHole）：{x, z, c, s, hw, hl}，同一个转法；只认 9 米内，所以只给扶梯井、电梯井、台阶这种小块（花园坑、中庭由栅格挡）
  const TH = ctx.terrainHoles, fs = Math.sin(M.P.face || 0), fc = Math.cos(M.P.face || 0);
  const hole = (cx, cz, hw, hl) => {if (!TH || TH.n.value >= TH.A.value.length) return; const [wx, wz] = toW(cx, cz), i = TH.n.value++; TH.A.value[i].set(wx, wz, fs, fc); TH.B.value[i].set(hw, hl, 0, 0); B.holes.push(TH.A.value[i]);};
  const gh = (cx, cz, hw, hl) => {const [wx, wz] = toW(cx, cz), h = {x: wx, z: wz, c: fc, s: fs, hw, hl}; (ctx.groundHoles = ctx.groundHoles || []).push(h); B.gholes.push(h);};
  const bbOf = poly => {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of poly) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);} return [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2];};
  for (const e of L.esc) if (LV[e.k] < LV[D.ground] && LV[e.k + 1] >= LV[D.ground] - .01) gh(...bbOf(e.poly));
  for (const lf of D.lifts || []) {const [hx, hz] = L.G.polar(lf.r - 1.2, lf.a); gh(hx, hz, lf.hw + .6, 1.6);}
  if (L.garden) for (const s of L.garden.stairs) gh(...bbOf(s.poly));
  const bb = D.bbox; hole((bb.x0 + bb.x1) / 2, (bb.z0 + bb.z1) / 2, (bb.x1 - bb.x0) / 2 - .2, (bb.z1 - bb.z0) / 2 - .2);
  if (L.garden) {const [x0, x1, z0, z1] = L.garden.rect; hole((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2);}
  // 动画：扶梯台阶
  const anim = () => {const t = performance.now() / 1000; for (const m of B.steps) {const q = m.userData.lane, dir = q.l.up ? 1 : -1, ph = ((t * .5 / .4 * dir) % 1 + 1) % 1 - .5; m.position.set(q.sx * ph, q.sy * ph, q.sz * ph);}};
  B.anim = anim; (ctx.onFrame = ctx.onFrame || []).push(B.animHook = () => {if (M.state === 'built' && root.visible) anim();});
  M.tris = tris + B.lifts.reduce((s, l) => s + (l.tris || 0), 0); M.calls = calls + B.steps.length; M.built = B; root.visible = false;
}
const await_ = v => v;
function* importLift() {let mod = null, err = null; import('./lift.js?v=1012').then(m => {mod = m;}, e => {err = e;}); while (!mod && !err) yield; if (err) throw err; return mod;}
// 斜墙片（扶梯侧板、台阶挡墙）：底边从 (a, yA0) 到 (b, yB0)，顶边 yA1、yB1
function wallSlope(put, T, m, a, b, yA0, yB0, yA1, yB1, t) {const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < .01) return; const nx = -dz / len * t / 2, nz = dx / len * t / 2;
  const v = [[a[0] - nx, yA0, a[1] - nz], [b[0] - nx, yB0, b[1] - nz], [b[0] - nx, yB1, b[1] - nz], [a[0] - nx, yA1, a[1] - nz], [a[0] + nx, yA0, a[1] + nz], [b[0] + nx, yB0, b[1] + nz], [b[0] + nx, yB1, b[1] + nz], [a[0] + nx, yA1, a[1] + nz]];
  const F = [[0, 1, 2, 3], [5, 4, 7, 6], [3, 2, 6, 7], [4, 5, 1, 0], [1, 5, 6, 2], [4, 0, 3, 7]], pos = [], uv = [];
  for (const f of F) {const [p, q, r, s] = f.map(i => v[i]); pos.push(...p, ...q, ...r, ...p, ...r, ...s); uv.push(0, 0, len, 0, len, 1, 0, 0, len, 1, 0, 1);}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); put(m, g);}
// 合并（不依赖 addons）：都转成非索引、只留 position / normal / uv
function mergeGeoms(T, list) {let n = 0; const ok = []; for (let g of list) {if (g.index) g = g.toNonIndexed(); if (!g.attributes.normal) g.computeVertexNormals(); ok.push(g); n += g.attributes.position.count;} if (!n) return null;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of ok) {const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c;}
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2)); out.computeBoundingSphere(); return out;}
// 把洞裁到外墙里（中庭洞、扶梯井都在里面，核心筒贴着外墙要裁）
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
  ctx.scene.remove(B.root); for (const g of B.own.geo) g.dispose(); for (const m of B.own.mat) m.dispose(); for (const t of B.own.tex) t.dispose();
  for (const Lf of B.lifts) {ctx.scene.remove(Lf.root); Lf.root.traverse(o => {if (o.isMesh) {o.geometry.dispose(); for (const m of [].concat(o.material)) {m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose();}}});}
  for (const h of B.hooks) {if (h.win) window.removeEventListener(h.t, h.f, h.o); else {const a = ctx[h.arr], i = a.indexOf(h.f); if (i >= 0) a.splice(i, 1);}}
  for (const el of B.dom) el.remove();
  {const a = ctx.onFrame, i = a.indexOf(B.animHook); if (i >= 0) a.splice(i, 1);}
  const TH = ctx.terrainHoles; if (TH) for (const v of B.holes) {const i = TH.A.value.indexOf(v); if (i < 0 || i >= TH.n.value) continue; const n = --TH.n.value; const a = TH.A.value[i], b = TH.B.value[i]; TH.A.value[i] = TH.A.value[n]; TH.B.value[i] = TH.B.value[n]; TH.A.value[n] = a; TH.B.value[n] = b; a.set(0, 0, 0, 0); b.set(0, 0, 0, 0);}
  {const a = ctx.groundHoles || []; for (const h of B.gholes) {const i = a.indexOf(h); if (i >= 0) a.splice(i, 1);}}
  M.built = null; M.state = 'idle'; M.tris = 0; M.calls = 0; console.log(`${M.D.name}室内：走远了，拆掉`);}
