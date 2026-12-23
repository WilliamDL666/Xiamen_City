// 中华城外面的摆件（地编 12-24 风格统一）：骑楼正门一条街、南区两个门、石顶街后门、内院（叠盘石喷泉、树、灯串、三角梅）。主色红砖橙、奶白、墨绿、花砖蓝
// 坐标：都从室内本地坐标 (x, z) 来（v2/mall_zhonghua.js），toW 和 mall_zhonghua_mount.js 里那份一样。门口坐标系：u 往右手边、v 往外
import {makeFront} from './mall_front.js?v=1012';
const {sin, cos, PI, hypot, atan2, max, round} = Math, BR = '#c8593a', OR = '#e8873f', YE = '#ffc84f', GOLD = '#dfa44c', CREAM = '#fff0d2', INK = '#1c3140', TB = '#3f7fa6', GREEN = '#2f6b58', DG = '#1f4d40', SOIL = '#6b3a26';
const C0 = [-1195.6, -1310.3], FACE = -.7436, CF = cos(FACE), SF = sin(FACE), toW = (x, z) => [C0[0] + x * CF + z * SF, C0[1] - x * SF + z * CF];
// 一个坐标系：原点 (x, z)、朝外 (nx, nz)
const frame = (x, z, nx, nz) => {const MAP = (u, v) => toW(x - nz * u + nx * v, z + nx * u + nz * v), a = MAP(0, 0), b = MAP(1, 0); return {MAP, ANG: atan2(a[1] - b[1], b[0] - a[0])};};
const FLOORS = [['B1', '盒马鲜生 · 美食新街 · 停车场'], ['L1', '免税店 · 珠宝腕表 · 面包咖啡'], ['L2', '服饰 · 生活好物 · 运动'], ['L3', '溜冰场 · 儿童 · 服饰'], ['L4', '冰场看台 · 餐饮']];
// ---- 地面 ----：红橙、奶白斜铺，边上一条花砖，正中一块圆拼花（round）
const petals = (c, x, y, r, col, n = 8) => {for (let i = 0; i < n; i++) {const a = i * 2 * PI / n; c.fillStyle = col; c.beginPath(); c.ellipse(x + cos(a) * r * .55, y + sin(a) * r * .55, r * .42, r * .2, a, 0, 7); c.fill(); c.fillStyle = CREAM; c.beginPath(); c.ellipse(x + cos(a) * r * .55, y + sin(a) * r * .55, r * .24, r * .09, a, 0, 7); c.fill();} c.fillStyle = YE; c.beginPath(); c.arc(x, y, r * .2, 0, 7); c.fill();};
const tiles = (c, x, y, w, n, vert) => {for (let i = 0; i < n; i++) {const s = w, px = vert ? x : x + i * s, py = vert ? y + i * s : y; c.fillStyle = CREAM; c.fillRect(px, py, s, s); petals(c, px + s / 2, py + s / 2, s * .46, [TB, GREEN, OR][i % 3]); c.strokeStyle = '#d8b98a'; c.lineWidth = 2; c.strokeRect(px, py, s, s);}};
const slant = (c, m, n) => {const s = m / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {const x = i * s, y = j * s; for (const [P, col] of [[[0, 0, 1, 0], '#d97a50'], [[1, 1, 0, 1], '#dd8258'], [[0, 0, 0, 1], '#f8e4ba'], [[1, 0, 1, 1], '#fbeac6']]) {c.fillStyle = col; c.beginPath(); c.moveTo(x + s / 2, y + s / 2); c.lineTo(x + P[0] * s, y + P[1] * s); c.lineTo(x + P[2] * s, y + P[3] * s); c.fill();} c.fillStyle = TB; for (const [a, b] of [[.5, .5], [0, 0], [1, 0], [0, 1], [1, 1]]) {c.save(); c.translate(x + a * s, y + b * s); c.rotate(PI / 4); c.fillRect(-s * .075, -s * .075, s * .15, s * .15); c.restore();}}};
const lane = medal => (c, W) => {slant(c, W, 6); const e = W / 12; tiles(c, 0, 0, e, 12, true); tiles(c, W - e, 0, e, 12, true); c.fillStyle = GOLD; c.fillRect(e, 0, 5, W); c.fillRect(W - e - 5, 0, 5, W);
  if (medal) {const m = W / 2; for (const [r, col] of [[.27, GOLD], [.26, CREAM], [.22, GREEN], [.2, CREAM]]) {c.fillStyle = col; c.beginPath(); c.arc(m, m, r * W, 0, 7); c.fill();} petals(c, m, m, W * .19, BR, 12);}};
const strip = (c, W) => slant(c, W, 4);
// ---- 摆件 ----
const PK = ['#e0608a', '#ff8fb0', '#d9487a', '#ffb3c8'], LF = ['#4e8847', '#6fae4f', '#38624e', '#8cc35a'];
const bloom = (k, x, y, z, w, h, n, s) => {for (let i = 0; i < n; i++) {const a = i * 2.39996 + s, r = Math.sqrt((i + .5) / n), px = x + cos(a) * r * w, py = y + sin(a) * r * h; k.ball(i % 5 < 2 ? LF[i % 4] : PK[(i + s) % 4], px, py, z + .06 * sin(i * 2.1), .13, .11, .1, 6, .3 * sin(i));}};
// 陶盆：花砖腰、奶白口；0 三角梅、1 龟背竹、2 小榕树球
const pot = (k, kind, s = 1) => k.at(0, 0, 0, 0, s, () => {k.shade(0, .01, 0, .72, .72, .34);
  k.pot(BR, 0, 0, 0, [[0, .3, .8], [.06, .36], [.42, .5], [.62, .52], [.62, .57, 1, CREAM], [.74, .57, 1, CREAM], [.74, .48, 1, CREAM], [.68, .46, 1, SOIL]], 16);
  for (let i = 0; i < 10; i++) {const a = i * PI / 5, x = sin(a) * .487, z = cos(a) * .487; k.ball([TB, GREEN, OR][i % 3], x, .4, z, .1, .1, .1, 7); k.ball(CREAM, sin(a) * .55, .41, cos(a) * .55, .055, .055, .055, 6);}
  if (kind === 1) for (let i = 0; i < 9; i++) {const a = i * 2.4, r = .3 + .3 * (i % 3) / 2, y = 1.15 + .3 * ((i * 5) % 4) / 3; k.line('#38624e', [[0, .68, 0], [cos(a) * r * .6, y * .9, sin(a) * r * .6], [cos(a) * r, y, sin(a) * r]], .02, 4); k.at(cos(a) * r, y, sin(a) * r, -a, 1, () => {k.ball(LF[i % 3], .1, 0, 0, .27, .035, .2, 9, -.4); k.line('#9ad06a', [[-.12, .05, 0], [.32, -.08, 0]], .014, 4);});}
  else if (kind === 2) {k.pot('#8c5230', 0, .66, 0, [[0, .07], [.7, .05]], 7); for (const [y, r] of [[1.55, .42], [2.05, .3]]) {k.ball(LF[0], 0, y, 0, r, r * .86, r, 12); for (let i = 0; i < 9; i++) k.ball(LF[1 + i % 3], cos(i * 2.4) * r * .72, y + r * .5 * sin(i * 1.7), sin(i * 2.4) * r * .72, r * .36, r * .3, r * .36, 6);}}
  else {for (let i = 0; i < 4; i++) k.line('#38624e', [[0, .66, 0], [cos(i * 1.6) * .3, 1.1, sin(i * 1.6) * .3], [cos(i * 1.6) * .52, 1.2, sin(i * 1.6) * .52]], .025, 4); for (let i = 0; i < 34; i++) {const a = i * 2.39996, r = .62 * Math.sqrt((i + .5) / 34), y = 1.5 - r * r * 1.3 + .1 * sin(i * 3); k.ball(i % 4 ? PK[i % 4] : LF[i % 3], cos(a) * r, y, sin(a) * r, .15, .12, .15, 6);}}});
// 铁艺灯：墨绿铸铁柱、两只奶白玻璃球
const iron = (FR, u, v, s = 1) => {FR.at(u, v, k => {k.shade(0, .01, 0, .5, .5, .3); k.pot(DG, 0, 0, 0, [[0, .3, .8], [.12, .3], [.18, .2, 1, GOLD], [.24, .2, 1, GOLD], [.3, .13], [.9, .09], [.96, .13, 1, GOLD], [1.04, .13, 1, GOLD], [1.05, .07], [3.5, .055], [3.55, .12, 1, GOLD], [3.63, .12, 1, GOLD]], 10); k.ball(GOLD, 0, 3.78, 0, .09, .14, .09, 8);
    for (const q of [-1, 1]) {k.line(DG, [[0, 3.1, 0], [q * .3, 3.02, 0], [q * .56, 3.2, 0], [q * .6, 3.42, 0]], .035, 6); k.line(GOLD, [[q * .1, 3.08, 0], [q * .26, 3.26, 0], [q * .4, 3.2, 0], [q * .34, 3.08, 0]], .018, 4); k.pot(GOLD, q * .6, 3.4, 0, [[0, .07], [.05, .13]], 8); k.ball('#fff3cf', q * .6, 3.62, 0, .2, .21, .2, 12, 0, .8); k.pot(DG, q * .6, 3.78, 0, [[0, .13], [.06, .1], [.16, .02]], 8);}});
  FR.block(u, v, .5, .5, 3.4); FR.glow(u, v, 5.6 * s, .85);};
// 花砖面的矮凳
const stool = (k, c) => {k.shade(0, .01, 0, .34, .34, .28, 10); k.pot(c, 0, 0, 0, [[0, .2, .8], [.05, .23, 1, GOLD], [.09, .23, 1, GOLD], [.1, .24], [.38, .24], [.38, .26, 1, CREAM], [.45, .26, 1, CREAM]], 14); for (let i = 0; i < 6; i++) k.ball(YE, sin(i * PI / 3) * .235, .24, cos(i * PI / 3) * .235, .05, .05, .05, 6);};
// 小圆灯串：一根垂线，隔 .55 米一只小灯泡（一次画完）
const makeStrings = (ctx, FR) => {const T = ctx.THREE, L = []; return {add(u0, v0, y0, u1, v1, y1, sag) {const n = max(4, round(hypot(u1 - u0, v1 - v0) / .8)), P = t => [u0 + (u1 - u0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), v0 + (v1 - v0) * t];
    FR.at(0, 0, k => k.line(INK, Array.from({length: 11}, (_, i) => {const [u, y, v] = P(i / 10); return [FR.X(u) - FR.X(0), y, FR.Z(v) - FR.Z(0)];}), .018, 4)); for (let i = 1; i < n; i++) L.push(P(i / n));},
  done() {if (!L.length) return; const m = FR.mat({color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: .5}), q = new T.InstancedMesh(new T.IcosahedronGeometry(.085, 1), m, L.length), o = new T.Matrix4(); L.forEach(([u, y, v], i) => q.setMatrixAt(i, o.makeTranslation(FR.X(u), FR.H(u, v) + y - .1, FR.Z(v)))); q.name = 'zhonghua_strings'; q.computeBoundingSphere(); FR.G.add(q); FR.night.push([m, .5, 2.2]);}};};
// ---- 叠盘石喷泉 ----：花砖池沿、奶白石盘三层，水一层层落下来
function fountain(ctx, FR, u, v, R) {
  const T = ctx.THREE, bowl = (k, y, r, n) => k.pot(CREAM, 0, y, 0, [[0, .22, .8], [.1, r * .5], [.26, r * .92], [.3, r, 1, GOLD], [.36, r, 1, GOLD], [.38, r + .04], [.46, r + .02], [.46, r - .1], [.36, r - .16, 1, '#f3dcae'], [.32, .1, 1, '#f3dcae']], n);
  FR.at(u, v, k => {k.shade(0, .01, 0, R * 1.16, R * 1.16, .3, 30);
    k.pot(CREAM, 0, 0, 0, [[0, R + .28], [.13, R + .28], [.13, R + .02], [.56, R + .02], [.56, R + .14], [.7, R + .14], [.74, R + .04], [.74, R - .32], [.3, R - .36, 1, '#7cc3d2'], [.3, .1, 1, '#7cc3d2']], 40);
    k.pot(BR, 0, 0, 0, [[0, R + .34], [.06, R + .34], [.06, R + .3]], 40); k.pot(GOLD, 0, .52, 0, [[0, R + .04], [.05, R + .09]], 40);
    k.pot(CREAM, 0, .3, 0, [[0, .62], [.16, .62, 1, OR], [.24, .5, 1, OR], [.3, .3], [.6, .24], [.72, .34, 1, GOLD], [.8, .34, 1, GOLD]], 14); bowl(k, 1.02, 1.55, 28);
    k.pot(CREAM, 0, 1.36, 0, [[0, .3], [.12, .22], [.5, .17], [.6, .26, 1, GOLD], [.67, .26, 1, GOLD]], 12); bowl(k, 1.94, .98, 24); k.pot(CREAM, 0, 2.26, 0, [[0, .2], [.36, .12], [.44, .18, 1, GOLD]], 10); bowl(k, 2.64, .52, 18);
    k.pot(GOLD, 0, 2.98, 0, [[0, .12], [.1, .16], [.28, .06], [.34, .1], [.46, .02]], 10); for (let i = 0; i < 8; i++) {const a = i * PI / 4; k.ball(BR, sin(a) * 1.18, 1.18, cos(a) * 1.18, .12, .09, .12, 6);}
    for (let i = 0; i < 10; i++) {const a = i * PI / 5; FR.foam(k, cos(a) * 1.78, .56, sin(a) * 1.78, .13);}});
  // 池壁一圈花砖
  const n = round(2 * PI * R / .46), t = FR.canvas(384, 128, (c, w, h) => {tiles(c, 0, 0, h, 3);}); t.repeat.set(n / 3, 1); t.anisotropy = 8; const wm = FR.mat({map: t, roughness: .7, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0}), wall = FR.water(new T.CylinderGeometry(R + .035, R + .035, .38, 40, 1, true), wm, u, v, .33); FR.night.push([wm, 0, .6]); wall.name = 'zhonghua_fountain_tiles';
  const L = [], strips = (r0, y0, r1, y1, m, w) => {for (let i = 0; i < m; i++) L.push(new T.LatheGeometry(Array.from({length: 7}, (_, j) => {const q = 1 - j / 6; return new T.Vector2(r0 + (r1 - r0) * Math.sqrt(q), y0 + (y1 - y0) * q * q);}), 5, i * PI * 2 / m, PI * 2 / m * w));};
  strips(.55, 3.1, .74, 2.36, 7, .7); strips(1.01, 2.4, 1.24, 1.46, 9, .66); strips(1.58, 1.48, 1.8, .56, 10, .6); FR.water(FR.merge(L), FR.waterM, u, v);
  const disc = (r, y) => {const g = new T.CircleGeometry(r, 36); g.rotateX(-PI / 2); const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4); return g.translate(0, y, 0);};
  FR.water(FR.merge([disc(R - .3, .58), disc(1.4, 1.42), disc(.84, 2.34), disc(.4, 3.02)]), FR.poolM, u, v); FR.blockR(u, v, R + .3, .9); FR.glow(u, v, R + 3.4, .8);
}
// ---- 内院 ----：原点院子正中，u 沿长边、v 沿短边；扶梯在 u −7.8～−3.9、v < 2.5，那一块留空
const YO = [70.15, 7.27], YV = [.651, -.759], R0 = 3.0;
const YARD = {trees: [[9.2, 6.2], [9.4, -5.4], [-9.6, 6.4], [-10.6, -4.6]], pots: [[12, 8.4, 0], [12, -7.6, 1], [-11.8, 8.6, 1], [-11.4, -8.4, 0], [3.2, -7.7, 0], [12.2, .4, 2], [-12, 1, 2], [-1.6, -8.2, 2]], lamps: [[5.2, 6.2], [-4.4, 6.4], [5.4, -6.4]], rests: [[.4, 8.2, 0], [8.2, -8.1, 1], [-7.4, 8.5, 2]]};
const yl = (u, v) => [YO[0] - YV[1] * u + YV[0] * v, YO[1] + YV[0] * u + YV[1] * v];
// 给室内栅格标挡人的清单（室内本地坐标；室内显示时不认外面的碰撞）
export const YARD_FURN = [['round', ...yl(0, 0), R0 + .3], ...YARD.trees.map(p => ['round', ...yl(...p), 1.05]), ...YARD.pots.map(p => ['round', ...yl(p[0], p[1]), .55]), ...YARD.lamps.map(p => ['round', ...yl(...p), .3]),
  ...YARD.rests.map(([u, v]) => ['box', ...[[-2.1, -.55], [2.1, -.55], [2.1, .55], [-2.1, .55]].map(([a, b]) => yl(u + a, v + b))])];
function yard(ctx, y) {
  const C = Object.create(ctx); C.ground = () => y; C.mallSurf = () => y; const FR = makeFront(C, {id: 'zhonghua', ...frame(YO[0], YO[1], ...YV), lift: .05, center: [0, 0], see: 150}), S = makeStrings(ctx, FR);
  fountain(ctx, FR, 0, 0, R0); YARD.trees.forEach(([u, v], i) => FR.tree(u, v, .42 + .03 * (i % 2), i % 2 === 0)); YARD.pots.forEach(([u, v, q]) => {FR.at(u, v, k => pot(k, q), u); FR.blockR(u, v, .58, 1.6);}); YARD.lamps.forEach(([u, v]) => iron(FR, u, v)); YARD.rests.forEach(([u, v, i]) => FR.rest(u, v, i));
  // 灯串从二楼栏杆横拉过院子；栏杆外面垂三角梅
  const E = [[[13.6, 10.3], [-14.05, 10.3]], [[-14.05, 10.3], [-12.8, -11.4]], [[-12.8, -11.4], [13.25, -9.23]], [[13.25, -9.23], [13.6, 10.3]]], on = (e, t) => [e[0][0] + (e[1][0] - e[0][0]) * t, e[0][1] + (e[1][1] - e[0][1]) * t];
  for (const t of [.12, .3, .5, .7, .88]) {const a = on(E[0], t), b = on(E[2], 1 - t); S.add(a[0], a[1], 6.9, b[0], b[1], 6.9, .9);}
  for (const [e, x] of [[E[0], .2], [E[2], .8]]) {const a = on(e, x), b = on(e === E[0] ? E[2] : E[0], e === E[0] ? .2 : .8); S.add(a[0], a[1], 11.5, b[0], b[1], 11.5, 1.3);}
  E.forEach((e, i) => {const L = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), t = [(e[1][0] - e[0][0]) / L, (e[1][1] - e[0][1]) / L], n = [-t[1], t[0]], s = n[0] * e[0][0] + n[1] * e[0][1] > 0 ? -1 : 1; for (let lv = 0; lv < 3; lv++) for (let q = 0; q < 4; q++) {const d = (q + .5 + .18 * ((q + lv) % 2 ? 1 : -1)) / 4, [u, v] = on(e, d); FR.at(u + n[0] * s * .22, v + n[1] * s * .22, k => bloom(k, 0, [6.75, 11.35, 16.25][lv], 0, .85, .42, 16, q + lv * 3 + i), atan2(-t[1], t[0]) + PI);}});
  S.done(); FR.finish(); return FR;
}
export function zhonghuaFront(ctx, y) {
  const out = {};
  // ---- 骑楼正门 ----：原点正门外廊柱线正中；柱子 u = 4 + 6.325k（右）、−4 − 6.71k（左）
  {const FR = out.north = makeFront(ctx, {id: 'zhonghua', ...frame(-40, 20.7, 0, 1), center: [4, 5], see: 420}), S = makeStrings(ctx, FR), col = k => k > 0 ? 4 + 6.325 * (k - 1) : -4 - 6.71 * (-k - 1);
    FR.path(-70.5, 79.3, .15, 5.4, strip); {const m = FR.G.children[FR.G.children.length - 1]; m.material.map.repeat.set(149.8 / 6.8, 149.8 / 6.8);} FR.path(-4, 4, .1, 13.5, lane(true));
    for (let k = 2; k <= 12; k++) {FR.at(col(k), 1.05, q => pot(q, (k * 2) % 3, 1.05), k); FR.blockR(col(k), 1.05, .6, 1.6);} for (let k = -2; k >= -10; k--) {FR.at(col(k), 1.05, q => pot(q, (-k) % 3, 1.05), k); FR.blockR(col(k), 1.05, .6, 1.6);}
    for (const k of [1, 3, 5, 7, 9, 11, -1, -3, -5, -7, -9]) iron(FR, col(k) + (Math.abs(k) === 1 ? Math.sign(k) * .9 : 0), 4.7);
    [[2, 0], [6, 1], [10, 2], [-3, 3], [-7, 4]].forEach(([k, i]) => FR.rest((col(k) + col(k + Math.sign(k))) / 2, 3.4, i)); for (const s of [-1, 1]) {FR.kiosk(s * 7.1, 2.6, [0, 1, 2, 3, 4], FLOORS); FR.planter(s * 5.6, 8.6, 1.3, 3.6); FR.planter(s * 5.6, 12.4, 1.3, 2.2);}
    for (const k of [4, 8, -5]) for (const [d, c] of [[-.6, BR], [0, GREEN], [.6, OR]]) {const u = (col(k) + col(k + Math.sign(k))) / 2 + d * 1.3, v = 3.2 + .5 * Math.abs(d); FR.at(u, v, q => stool(q, c)); FR.blockR(u, v, .27, .45);}
    // 灯串：廊柱外沿一跨一垂
    for (let k = 1; k < 12; k++) S.add(col(k), .3, 5.05, col(k + 1), .3, 5.05, .42); for (let k = -1; k > -10; k--) S.add(col(k), .3, 5.05, col(k - 1), .3, 5.05, .42);
    for (let k = 1; k < 12; k += 2) FR.glow((col(k) + col(k + 1)) / 2, -1.6, 6, .55); for (let k = -1; k > -10; k -= 2) FR.glow((col(k) + col(k - 1)) / 2, -1.6, 6, .55); FR.glow(0, 1, 7, .8); S.done(); FR.finish();}
  // ---- 南区正门、东南门、西门、石顶街后门 ----：一段花砖路、两盆花、两盏灯。[门中点, 朝外, 廊深]
  for (const [id, x, z, nx, nz, d, w] of [['south', 57.55, 27.7, -.3997, .9167, 4.2, 6], ['east', 106.55, 10.85, .8056, .5925, 4.2, 6], ['west', -111.65, 4, -.9747, -.2234, 4.2, 5], ['back', -40, -34.28, .1208, -.9927, 0, 6]]) {
    const FR = out[id] = makeFront(ctx, {id: 'zhonghua', ...frame(x + nx * d, z + nz * d, nx, nz), center: [0, 3], see: 220}); FR.path(-w / 2, w / 2, id === 'back' ? .4 : .1, id === 'back' ? 6.4 : 5.6, lane(false));
    for (const s of [-1, 1]) {FR.at(s * (w / 2 + 1), 1.2, k => pot(k, id === 'back' ? 1 : 0), s); FR.blockR(s * (w / 2 + 1), 1.2, .58, 1.6); iron(FR, s * (w / 2 + 1.4), 4.2);} FR.finish();}
  out.yard = yard(ctx, y); return out;
}
