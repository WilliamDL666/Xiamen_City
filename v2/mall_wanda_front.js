// 湖里万达外面的摆件（地编 12-23 风格统一）：北广场圆舞台、灯笼串、糖葫芦摊、外摆，西门门口，金街里的桌椅和灯笼。主色正红加橙
// 共用底子（花坛、树、橱窗、导览牌、灯笼串）在 mall_front.js；外壳在 tools/v2/mall_wanda_shell.py。这里的坐标都从外壳的 Blender 坐标换过来
import {makeFront} from './mall_front.js?v=1012';
import {plush, saleBag} from './finish_boutique.js?v=1012';
import {cup} from './finish_objects.js?v=1012';
const {sin, cos, PI, hypot, atan2} = Math, RED = '#d8392f', DEEP = '#96241f', OR = '#f08a35', YE = '#ffc84f', GOLD = '#dfa44c', CREAM = '#fff0d2', INK = '#1c3140', WOOD = '#8c4a2c', GREEN = '#1f6b57';
const F = -2.77, C = cos(F), S = sin(F), pl = (x, z) => (a, d) => [x + a * C + d * S, z - a * S + d * C], O0 = pl(8363.9, -7118.9)(-1.0, -2.8);
export const LB = (bx, by) => pl(O0[0], O0[1])(bx, -by);
// 一面墙 p0→p1（逆时针）上离 p0 s 米处当原点：u 往 p0 那边（面朝楼时的左手）、v 往外
const wall = (p0, p1, s) => {const L = hypot(p1[0] - p0[0], p1[1] - p0[1]), t = [(p1[0] - p0[0]) / L, (p1[1] - p0[1]) / L], n = [t[1], -t[0]], MAP = (u, v) => LB(p0[0] + t[0] * (s - u) + n[0] * v, p0[1] + t[1] * (s - u) + n[1] * v), a = MAP(0, 0), b = MAP(1, 0); return {MAP, ANG: atan2(a[1] - b[1], b[0] - a[0])};};
const FLOORS = [['1F', '优衣库 · 满记甜品 · 鹭岛金店 · 咖啡工坊'], ['2F', '沃尔玛 · 万宁 · 儿童城 · 国美电器'], ['3F', '大玩家 · 潮流鞋包 · 书香阁'], ['4F', '国惠大酒楼 · 丙州煎蟹 · 鑫客家府第'], ['5F', '万达影城 · 大歌星']];

// ---- 图案 ----
const lantern2d = (c, x, y, r) => {const el = (rx, ry, col) => {c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill();}; c.fillStyle = YE; c.fillRect(x - r * .06, y - r * 1.25, r * .12, r * 2.7); el(r, r * .82, RED); el(r * .62, r * .82, '#ef5a45'); el(r * .22, r * .82, OR); c.fillStyle = GOLD; c.fillRect(x - r * .48, y - r * .98, r * .96, r * .24); c.fillRect(x - r * .48, y + r * .74, r * .96, r * .24);};
const diamond = (c, x, y, r, col) => {c.fillStyle = col; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.fill();};
// 迎宾道：两边三色斜纹彩带，中间一层套一层的斜方格，正中一只灯笼
const lane = medal => (c, W, H) => {const m = 512; c.fillStyle = '#dcb676'; c.fillRect(0, 0, m, m); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {c.fillStyle = ['#fbe9c2', '#f8dfae', '#fdf0d2'][(i * 2 + j * 3) % 3]; c.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);}
  for (const x of [0, m - 48]) {c.save(); c.beginPath(); c.rect(x, 0, 48, m); c.clip(); c.fillStyle = RED; c.fillRect(x, 0, 48, m); for (let j = -1; j < 9; j++) for (const [o, w, col] of [[0, 20, OR], [20, 5, CREAM], [25, 12, YE]]) {const y = j * 64 + o; c.fillStyle = col; c.beginPath(); c.moveTo(x, y + 48); c.lineTo(x + 48, y); c.lineTo(x + 48, y + w); c.lineTo(x, y + 48 + w); c.fill();} c.restore(); c.fillStyle = GOLD; c.fillRect(x ? x - 6 : 48, 0, 6, m);}
  if (medal) {for (const [r, col] of [[182, GOLD], [174, DEEP], [150, GOLD], [144, RED], [112, GOLD], [106, CREAM]]) diamond(c, 256, 256, r, col); lantern2d(c, 256, 252, 44); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) diamond(c, 256 + a * 130, 256 + b * 130, 11, YE);}};
// 舞台面：放射状红橙条、金圈、当中一盏灯笼
const stageTop = (c, W) => {const m = 512, o = 256; c.fillStyle = CREAM; c.fillRect(0, 0, m, m); for (let i = 0; i < 24; i++) {c.fillStyle = i % 2 ? '#ffe2a8' : OR; c.beginPath(); c.moveTo(o, o); c.arc(o, o, 250, i * PI / 12, (i + 1) * PI / 12); c.fill();}
  for (const [r, col, w] of [[246, GOLD, 12], [228, RED, 22], [212, GOLD, 5]]) {c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(o, o, r, 0, 7); c.stroke();} for (const [r, col] of [[128, GOLD], [120, DEEP], [102, GOLD], [96, CREAM]]) {c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(o + cos(i * PI / 4 + PI / 8) * r, o + sin(i * PI / 4 + PI / 8) * r); c.fill();} lantern2d(c, o, 250, 52);};

// ---- 立体的 ----
const stool = (k, x, z, c = RED) => {k.shade(x, .01, z, .32, .32, .28, 10); k.pot(c, x, 0, z, [[0, .16, .8], [.04, .19, 1, GOLD], [.08, .19, 1, GOLD], [.08, .2], [.22, .235], [.36, .2], [.36, .19, 1, GOLD], [.41, .19, 1, GOLD], [.42, .17, 1, CREAM]], 12);};
// 伞桌：八瓣红白伞、木桌、四只鼓凳、桌上小吃
function umbrella(k, i = 0) {
  const c = [RED, OR, '#e0a020', GREEN][i % 4]; k.shade(0, .01, 0, 1.5, 1.5, .24, 20); k.pot(DEEP, 0, 0, 0, [[0, .34, .8], [.07, .34], [.1, .28, 1, GOLD], [.13, .06, 1, GOLD], [.7, .05, 1, WOOD], [2.5, .04, 1, WOOD]], 10);
  k.pot(WOOD, 0, .7, 0, [[0, .56, .8], [.03, .62], [.06, .62, 1, GOLD], [.08, .6, 1, '#d99a5e'], [.085, .59, 1.05, '#e9b06c']], 18);
  k.ball(GOLD, 0, 2.62, 0, .07, .09, .07, 8);
  for (let j = 0; j < 4; j++) {const a = j * PI / 2 + .5 + i; stool(k, sin(a) * .98, cos(a) * .98, [RED, OR][j % 2]);}
  const y = .79; for (let j = 0; j < 3; j++) {const a = j * 2.1 + i, x = sin(a) * .34, z = cos(a) * .34; if ((i + j) % 3 === 2) cup(k, x, y, z, 1.1, RED, a); else {k.pot([RED, '#2f7fa8', CREAM][j], x, y, z, [[0, .07, .8], [.02, .08], [.09, .15], [.1, .15, 1, CREAM], [.09, .13, 1, ['#e07a3a', '#c9793a', '#f6d9a0'][(i + j) % 3]]], 12); for (let q = 0; q < 3; q++) k.ball([YE, '#fff6e4', '#6fae4f'][q], x + .05 * cos(q * 2.1), y + .105, z + .05 * sin(q * 2.1), .032, .018, .032, 6);}}
}
// 伞面：八瓣，主色和奶白相间，带垂边；几把合成一块
function tops(ctx, FR, list) {
  const T = ctx.THREE, P = [], K = [], c = new T.Color(), quad = (col, k, ...q) => {c.set(col); for (const i of [0, 1, 2, 0, 2, 3]) {P.push(...q[i]); K.push(c.r * k, c.g * k, c.b * k);}};
  for (const [u, v, i] of list) {const x = FR.X(u), y = FR.H(u, v), z = FR.Z(v), at = (t, r, h) => [x + sin(t) * r, y + h, z + cos(t) * r], main = [RED, OR, '#e0a020', GREEN][i % 4];
    for (let j = 0; j < 8; j++) {const a = j * PI / 4 + i * .2, b = a + PI / 4, col = j % 2 ? CREAM : main; quad(col, .92, at(a, 1.55, 2.02), at(b, 1.55, 2.02), at(b, .85, 2.32), at(a, .85, 2.32)); quad(col, 1.05, at(a, .85, 2.32), at(b, .85, 2.32), at(b, .03, 2.58), at(a, .03, 2.58)); quad(col, .84, at(a, 1.57, 1.82), at(b, 1.57, 1.82), at(b, 1.55, 2.02), at(a, 1.55, 2.02)); quad(GOLD, 1, at(a, 1.585, 1.79), at(b, 1.585, 1.79), at(b, 1.575, 1.83), at(a, 1.575, 1.83));}}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.computeVertexNormals();
  const M = FR.mat({vertexColors: true, side: T.DoubleSide, roughness: .85, emissive: '#ffffff', emissiveIntensity: 0});   // 夜里伞面被灯笼照亮：按自己的颜色发一点光，不然发黑
  M.onBeforeCompile = s => {s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;');}; M.customProgramCacheKey = () => 'umbtop'; FR.night.push([M, 0, .5]);
  const m = new T.Mesh(g, M); m.castShadow = m.receiveShadow = true; m.name = 'mall_front_umbrellas'; FR.G.add(m);
}
// 糖葫芦摊：红车、条纹棚、草把子上插满糖葫芦
function candy(k) {
  k.shade(0, .01, 0, 1.6, 1.1, .3); for (const s of [-1, 1]) for (const q of [-1, 1]) {k.ball(INK, s * .72, .3, q * .52, .3, .3, .06, 14); k.ball(GOLD, s * .72, .3, q * .565, .1, .1, .04, 8);}
  k.box(RED, 0, .72, 0, 2.3, .62, .95, .06); k.box(GOLD, 0, 1.05, 0, 2.4, .06, 1.05, .04); k.box(CREAM, 0, 1.1, 0, 2.36, .05, 1.0, .04); k.box(GOLD, 0, .43, 0, 2.34, .05, .98, .04); k.sign(0, .74, .485, 1.7, .4, '糖葫芦', '', DEEP, '#ffe9b0'); k.sign(0, .74, -.485, 1.7, .4, '糖葫芦', '', DEEP, '#ffe9b0', PI);
  for (const s of [-1, 1]) for (const q of [-1, 1]) k.line(WOOD, [[s * 1.08, 1.1, q * .44], [s * 1.08, 2.25, q * .44]], .035, 6);
  for (let i = 0; i < 9; i++) {const x = (i - 4) * .29; k.box(i % 2 ? CREAM : RED, x, 2.3, 0, .29, .07, 1.35, .01); for (const q of [-1, 1]) k.box(i % 2 ? CREAM : RED, x, 2.2, q * .67, .29, .16, .03, .01);} k.box(GOLD, 0, 2.36, 0, 2.66, .04, 1.4, .02);
  for (const x of [-.62, .62]) {k.line(WOOD, [[x, 1.1, 0], [x, 1.35, 0]], .035, 6); k.pot('#e2b765', x, 1.32, 0, [[0, .12, .8], [.04, .17], [.62, .15], [.66, .08]], 10); for (let i = 0; i < 9; i++) {const a = i * 2.4, y = 1.42 + i * .055; k.at(x, y, 0, a, 1, () => {k.line('#f0dfb8', [[0, 0, .12], [0, .16, .44]], .007, 3); for (let q = 0; q < 4; q++) k.ball(q % 3 ? '#e02a24' : '#ff5a3c', 0, .05 + q * .036, .21 + q * .066, .038, .038, .038, 6, 0, .15);});}}
  for (let i = 0; i < 4; i++) k.pot([YE, RED, '#7fb86a', OR][i], -.27 + i * .18, 1.13, .15, [[0, .06], [.17, .06], [.18, .065, 1, GOLD], [.21, .05, 1, GOLD]], 8);
}
// 舞台：三级台阶、灯架拱门、大鼓、音箱、立麦
function stage(k, R) {
  k.shade(0, .01, 0, R + 1.6, R + 1.6, .3, 36);
  k.pot(DEEP, 0, 0, 0, [[0, R + 1.0, .85], [.17, R + 1.0], [.17, R + 1.03, 1, GOLD], [.21, R + 1.03, 1, GOLD], [.21, R + .5, 1, CREAM], [.22, R + .5, 1, RED], [.4, R + .5, 1, RED], [.4, R + .53, 1, GOLD], [.44, R + .53, 1, GOLD], [.44, R, 1, CREAM], [.45, R, 1, OR], [.66, R, 1, OR], [.66, R + .06, 1, GOLD], [.73, R + .06, 1, GOLD], [.74, R, 1, CREAM]], 44);
  for (let i = 0; i < 30; i++) {const a = i * PI / 15; k.at(sin(a) * (R + .01), .55, cos(a) * (R + .01), a, 1, () => {k.line(YE, [[0, .08, 0], [.14, 0, 0], [0, -.08, 0], [-.14, 0, 0]], .014, 3, 0, true);}); k.ball('#fff1bd', sin(a) * (R + 1.04), .19, cos(a) * (R + 1.04), .045, .045, .045, 6, 0, .8);}
  // 灯架拱门（靠楼一侧，局部 +z）：两根格子柱、弧梁、金字匾
  const z = R * .62, w = R * .74;
  for (const s of [-1, 1]) {const x = s * w; k.box(DEEP, x, 1.02, z, 1.2, .6, 1.1, .08); k.box(GOLD, x, 1.35, z, 1.28, .08, 1.18, .06); k.box(RED, x, 3.0, z, .8, 3.3, .7, .06); for (let j = 0; j < 4; j++) for (const q of [-1, 1]) {const y = 1.85 + j * .78; k.line(GOLD, [[x, y + .32, z + q * .37], [x + .3, y, z + q * .37], [x, y - .32, z + q * .37], [x - .3, y, z + q * .37]], .025, 4, 0, true); k.ball(OR, x, y, z + q * .36, .11, .11, .05, 8, 0, .35);} k.box(GOLD, x, 4.7, z, .96, .12, .86, .06);}
  const arc = (r, t) => Array.from({length: 25}, (_, i) => {const a = (i / 24 - .5) * PI; return [sin(a) * w * r, 4.75 + cos(a) * 1.9 * r, z, t];}); k.line(RED, arc(1, 1), .2, 7); k.line(GOLD, arc(1.09, 1), .07, 5); k.line(GOLD, arc(.91, 1), .05, 5);
  for (let i = 0; i < 17; i++) {const a = ((i + .5) / 17 - .5) * PI; for (const q of [-1, 1]) k.ball('#fff1bd', sin(a) * w, 4.75 + cos(a) * 1.9, z + q * .19, .075, .075, .05, 6, 0, .9);}
  k.box(GOLD, 0, 5.6, z - .02, 4.7, 1.12, .3, .1); k.box(DEEP, 0, 5.6, z - .02, 4.5, .94, .36, .08); k.sign(0, 5.6, z - .21, 4.3, .8, '鹭岛嘉年华', '', RED, '#ffe9b0', PI); k.sign(0, 5.6, z + .17, 4.3, .8, '鹭岛嘉年华', '', RED, '#ffe9b0');
  // 大鼓、音箱、立麦
  k.at(-1.3, .74, z - 1.5, .2, 1, () => {for (const s of [-1, 1]) k.line(WOOD, [[s * .5, 0, .34], [s * .5, .5, 0], [s * .5, 0, -.34]], .05, 5); k.pot(RED, 0, .36, 0, [[0, .56, .8], [.06, .6, 1, GOLD], [.1, .6, 1, GOLD], [.1, .62], [.45, .74], [.8, .62], [.8, .6, 1, GOLD], [.86, .6, 1, GOLD], [.87, .55, 1, CREAM]], 20); for (let i = 0; i < 16; i++) {const a = i * PI / 8; k.ball(YE, sin(a) * .62, .47, cos(a) * .62, .03, .03, .03, 5); k.ball(YE, sin(a) * .62, 1.15, cos(a) * .62, .03, .03, .03, 5);} for (const s of [-1, 1]) k.line('#e9b06c', [[s * .1, 1.26, -.1], [s * .34, 1.27, .32]], .025, 5);});
  for (const s of [-1, 1]) k.at(s * (w - .1), .74, z - 1.5, s * .3, 1, () => {k.box(INK, 0, .62, 0, .72, 1.24, .6, .06); k.box(GOLD, 0, 1.26, 0, .76, .05, .64, .04); for (const [y, r] of [[.38, .24], [.86, .17]]) {k.ball(OR, 0, y, -.3, r, r, .04, 14); k.ball(INK, 0, y, -.33, r * .5, r * .5, .04, 10);}});
  k.at(.9, .74, -.6, 0, 1, () => {k.pot(INK, 0, 0, 0, [[0, .2], [.04, .2], [.05, .03]], 12); k.line(GOLD, [[0, .04, 0], [0, 1.45, 0]], .018, 6); k.ball(INK, 0, 1.52, -.03, .055, .08, .055, 8);});
}
// 灯笼灯柱：红柱金箍、墨绿小瓦顶，两边各挑一盏灯笼
const post = (FR, u, v, tall = 4.1) => {FR.at(u, v, k => {k.shade(0, .01, 0, .5, .5, .3); k.box(CREAM, 0, .22, 0, .62, .44, .62, .06); k.box(GOLD, 0, .46, 0, .66, .06, .66, .05); k.pot(RED, 0, .48, 0, [[0, .13], [.06, .13, 1, GOLD], [.14, .13, 1, GOLD], [.14, .1], [tall - .7, .085], [tall - .7, .13, 1, GOLD], [tall - .62, .13, 1, GOLD]], 10); const y = tall - .12; k.box(RED, 0, y, 0, 1.75, .12, .12, .03); for (const s of [-1, 1]) {k.line(GOLD, [[s * .1, y - .5, 0], [s * .42, y - .3, 0], [s * .52, y - .04, 0]], .03, 5); k.box(GOLD, s * .88, y, 0, .08, .18, .18, .02);} k.pot(GREEN, 0, y + .06, 0, [[0, .62, .8], [.05, .62, 1, GOLD], [.08, .6], [.3, .22], [.42, .06], [.46, .1, 1, GOLD], [.58, .02, 1, GOLD]], 4, .55);});
  FR.block(u, v, .6, .6, 3); for (const s of [-1, 1]) FR.lan(u + s * .74, v, tall - .16, 1.05); FR.glow(u, v, 6.2, .9);};

export function wandaFront(ctx) {
  const open = !/[?&]oldmalls4\b/.test(location.search);
  if (open) {
    let done = false, wait = 0;
    ctx.onFrame.push(dt => {
      if (done || (wait -= dt) > 0) return;
      wait = .7;
      const lod = ctx.scene.getObjectByName('tripo:wanda');
      if (!lod) return;
      done = true;
      import('./mall_wanda_mount.js?v=1012').then(m=>m.mountWanda(ctx,lod)).then(q=>{ctx.wanda=q}).catch(e=>console.error('万达室内',e));
    });
  }
  const N0 = [-54.6, -124.9], N1 = [43.6, -119.6], W0 = [75.4, -72.6], W1 = [53.4, 92.0], out = {};
  // ---- 北广场 ----：门口直路 u -6～6 留空；v 1.7～10.7 是贴楼消防车道；右手 u < -21 是城里那栋 136 米塔楼
  {const FR = out.north = makeFront(ctx, {id: 'wanda', ...wall(N0, N1, 49), center: [6, 20]}), ST = [25, 23.5], R = 5.2;
    FR.path(-6, 6, 4.8, 41, lane(true));
    FR.at(...ST, k => stage(k, R)); FR.decal(ST[0], ST[1], R - .02, .755, stageTop); FR.blockR(ST[0], ST[1], R + 1, 1.6); FR.glow(ST[0], ST[1] + 4, 9, .9); FR.glow(ST[0], ST[1] + 1, 5, .8);
    for (let i = 0; i < 11; i++) {const a = ((i + .5) / 11 - .5) * PI, w = R * .74; FR.lan(ST[0] - sin(a) * w * .8, ST[1] - R * .62, 4.55 + cos(a) * 1.45, i % 2 ? .8 : 1);}
    for (const [r, n] of [[9.2, 7], [10.9, 8]]) for (let i = 0; i < n; i++) {const a = (i / (n - 1) - .5) * 1.7, u = ST[0] + sin(a) * r, v = ST[1] + cos(a) * r; if (u < 8.5) continue; FR.at(u, v, k => stool(k, 0, 0, i % 2 ? OR : RED)); FR.blockR(u, v, .24, .45);}
    // 灯笼串：六根灯杆来回拉
    const M = [[10.4, 13.5], [10.4, 26], [10.4, 38], [-10.4, 13.5], [-10.4, 26], [-10.4, 38], [38.5, 15], [36, 32], [-19.4, 20]];
    for (const [u, v] of M) {FR.at(u, v, k => {k.shade(0, .01, 0, .5, .5, .3); k.pot(DEEP, 0, 0, 0, [[0, .34, .8], [.3, .34], [.3, .26, 1, GOLD], [.4, .26, 1, GOLD], [.4, .12, 1, RED], [7.4, .075, 1, RED], [7.4, .16, 1, GOLD], [7.5, .16, 1, GOLD]], 10); k.ball(GOLD, 0, 7.6, 0, .15, .18, .15, 8); for (const y of [2.6, 5]) k.pot(GOLD, 0, y, 0, [[0, .13], [.09, .13]], 8);}); FR.blockR(u, v, .35, 3);}
    // 12-24：横跨正中的只留最靠门那一根（离门 13.5 米，站在二十米外看，它落在「万达广场」下面的玻璃上）；其余顺着通道两边走，不从字前面过
    for (const [a, b, s = 1] of [[0, 3], [0, 1, .9], [1, 2, .9], [3, 4, .9], [4, 5, .9], [0, 6, 1.3], [1, 7, 1.3], [2, 7, 1.3], [3, 8, .8], [4, 8, .8], [5, 8, .9]]) FR.span(...M[a], ...M[b], 7.3, s);
    for (const s of [-1, 1]) {for (const v of [18.5, 32]) post(FR, s * 8, v); for (const v of [15.2, 22.4, 28.2, 35.6]) FR.planter(s * 8.2, v, 1.3, 3.6); FR.tree(s * 13.2, 38.5, .45, true); FR.kiosk(s * 8.6, 11.8, [0, 1, 2, 3, 4], FLOORS); FR.glow(0, s < 0 ? 14 : 30, 9, .6);}
    FR.tree(13.6, 13.6, .42, true); FR.tree(-13.4, 13.6, .42, true); FR.tree(41.5, 22, .8); FR.tree(34, 38, .75);
    const UM = [[-14, 19, 0], [-17.4, 25, 1], [-13.6, 30.5, 2], [-18, 34, 3]]; tops(ctx, FR, UM); UM.forEach(([u, v], i) => {FR.at(u, v, k => umbrella(k, i), i * .4); FR.blockR(u, v, 1.05, 1.1); FR.glow(u, v, 3.6, .6);});
    FR.at(15.2, 32, k => candy(k), PI + .5); FR.blockR(15.2, 32, 1.35, 2); FR.glow(15.2, 32, 4, .7);
    [[31.5, 12.6, 0], [20, 12.6, 1]].forEach(([u, v, i]) => FR.rest(u, v, i));
    // 橱窗：北面八间（外壳按 31 米、31.3 米各分四间）
    const G2 = FR.GOODS; G2.game = (k, w) => {for (let i = 0; i < 4; i++) {const x = (i - 1.5) * w * .23, c = [RED, '#2f7fa8', OR, GREEN][i]; k.shade(x, .012, 0, .75, .6, .3); k.box(c, x, .42, 0, 1.12, .84, .9, .06); k.box(GOLD, x, .86, 0, 1.16, .05, .94, .04); k.box('#bfe6ef', x, 1.3, .42, 1.06, .84, .02, .01); for (const s of [-1, 1]) for (const q of [-1, 1]) k.box(CREAM, x + s * .53, 1.3, q * .42, .06, .86, .06, .01); k.box(c, x, 1.88, 0, 1.12, .3, .9, .05); k.box(YE, x, 1.88, -.46, .86, .16, .03, .02, 0, .5); k.box(INK, x, .46, -.46, .42, .3, .03, .01); k.ball(RED, x + .32, .96, -.46, .05, .05, .05, 8); for (let q = 0; q < 3; q++) plush(k, x + (q - 1) * .3, .88, .1 - .24 * (q % 2), .62, [YE, '#f7a7b8', '#8fd0cf', CREAM][(q + i) % 4], PI); k.line(GOLD, [[x, 1.72, -.05], [x, 1.55, -.05]], .02, 4); for (let q = 0; q < 3; q++) k.line(GOLD, [[x, 1.55, -.05], [x + .09 * cos(q * 2.1), 1.48, -.05 + .09 * sin(q * 2.1)], [x + .05 * cos(q * 2.1), 1.42, -.05 + .05 * sin(q * 2.1)]], .012, 3);}};
    G2.bag = (k, w) => {for (let i = 0; i < 6; i++) {const x = (i - 2.5) * w * .155, h = [.4, .75, 1.05, .55, .9, .4][i]; FR.stand(k, x, i % 2 ? .12 : -.14, .62, h, [RED, CREAM, OR, GREEN][i % 4]); if (i % 3 === 1) for (const s of [-1, 1]) {k.ball([RED, '#2f7fa8'][i % 2], x + s * .1, h + .1, i % 2 ? .1 : -.16, .07, .07, .16, 8); k.box(CREAM, x + s * .1, h + .055, i % 2 ? .1 : -.16, .15, .035, .33, .02);} else saleBag(k, x, h + .04, i % 2 ? .12 : -.14, [YE, RED, '#2f7fa8', '#c9536c'][i % 4], 1.35, PI, '');}};
    const bays = []; ['game', 'wear', 'cake', 'jewel'].forEach((c, i) => bays.push([49 - (i + .5) * 7.75, 6.6, c])); ['drink', 'bag', 'market', 'book'].forEach((c, i) => bays.push([49 - 67 - (i + .5) * 7.836, 6.6, c])); FR.windows(open ? bays.filter((_,i)=>i<2 || i>=6) : bays, 1.56, 3.75, .36); for (const [u] of bays) FR.glow(u, 3.4, 5.6, .9);   // 橱窗的光落在门前地上
    FR.finish();}
  // ---- 西门 ----
  {const FR = out.west = makeFront(ctx, {id: 'wanda', ...wall(W0, W1, 22), center: [0, 9], see: 260});
    FR.path(-5, 5, 4.4, 16, lane(false));
    FR.glow(-3.6, 6.5, 6.5, .8); FR.glow(3.6, 6.5, 6.5, .8);
    // 面朝楼的右边（u < 0）被城市里一栋楼挡住：灯、灯笼串、花箱、楼层牌都排在露出来的左边（u > 0，12-24）
    for (const u of [6.2, 12, 17.8]) {post(FR, u, 14.6); FR.glow(u, 13.4, 4.6, .8);}
    FR.planter(9.1, 14.4, 3.6, 1.2); FR.planter(14.9, 14.4, 3.6, 1.2); FR.kiosk(9, 6.4, [0, 1, 2, 3, 4], FLOORS); FR.span(6.2, 14.6, 17.8, 14.6, 4.9, .5, 1.45); FR.rest(15, 8.6, 0);
    FR.finish();}
  // ---- 金街 ----：原点在街中线、南门外；u 往西（+bx）、v 往南
  {const GX = -23.5, M = (u, v) => LB(GX + u, 128 + v), a = M(0, 0), b = M(1, 0), FS = out.street = makeFront(ctx, {id: 'wanda', MAP: M, ANG: atan2(a[1] - b[1], b[0] - a[0]), center: [0, 20], see: 260});
    FS.path(-4, 4, 3, 41, lane(true));
    for (let i = 0; i < 8; i++) FS.span(-11.2, 4.5 + i * 5, 11.2, 4.5 + i * 5, 6.4, .9, 1.75);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const y of [.55, 7.05]) FS.lan(s * 10.35, 2 + i * 7.6 + y, 3.05, .7);                // 每间铺子棚下两盏
    for (const q of [-1, 1]) for (const [x, y] of [[-1.6, 4.85], [1.6, 4.85], [-8.6, 4.15], [-5.6, 4.15], [5.6, 4.15], [8.6, 4.15]]) FS.lan(1.5 + x, 42 + q * .5, y, 1.05);   // 牌坊额枋下
    const UM = []; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {const u = s * 6.7, v = 6.5 + i * 7 + (s > 0 ? 1.6 : 0); FS.at(u, v, k => umbrella(k, i * 2 + (s > 0 ? 1 : 0)), i); FS.blockR(u, v, 1.05, 1.1); FS.glow(u, v, 3.4, .7); UM.push([u, v, i * 2 + (s > 0 ? 1 : 0)]);} tops(ctx, FS, UM);
    for (const v of [8, 20, 32]) FS.glow(0, v, 9, .6);
    FS.finish();}
  return out;
}
