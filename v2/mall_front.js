// 商场门前共用小品（地编 12-23 风格统一到 SM、万象城）：导览牌、长椅花箱用 finish_gallery.js 那套，橱窗里的首饰架、购物袋、花瓶也是那一套，
// 树、路灯直接借城里正在用的网格和材质；这里补花坛、铺装、喷泉、水幕。先给宝龙一城南门用，以后万达、中华城、磐基换颜色和坐标就行。
// 坐标：u 沿楼面、v 往外（朝街）；MAP(u, v) → 世界 [x, z]，ANG = 楼面方向角（局部 +x = u、+z = -v）。T0 = 主题色
import {carve} from './finish_carve.js?v=1012';
import {mallLounge, mallDirectory} from './finish_gallery.js?v=1012';
import {jewelStand, saleBag} from './finish_boutique.js?v=1012';
import {posy} from './finish_objects.js?v=1012';
const {sin, cos, PI, min, max, hypot} = Math, YE = '#ffc84f', GOLD = '#dfa44c', CREAM = '#fff0d2', INK = '#1c3140', SOIL = '#6b3a26';
export const THEME = {powerlong: {name: '宝龙一城', main: '#1f7f9e', deep: '#1c4d66', soft: '#3aa7c0', pale: '#bfe9ea', petal: ['#ff9a86', '#fff0d2', '#ffc84f', '#f7a7b8']},
  wanda: {name: '湖里万达', main: '#d8392f', deep: '#96241f', soft: '#f08a35', pale: '#ffd98f', petal: ['#ffc84f', '#fff0d2', '#ff8f6b', '#f7a7b8'], trough: 'fret'},
  zhonghua: {name: '中华城', main: '#c8593a', deep: '#2f6b58', soft: '#e8873f', pale: '#fff0d2', petal: ['#e0608a', '#ff8fb0', '#ffc84f', '#fff0d2'], trough: 'tile'},
  paji: {name: '磐基中心', main: '#9a2f48', deep: '#5d1a2e', soft: '#e2a84c', pale: '#ffeac6', petal: ['#9a2f48', '#c4566e', '#fff0d2', '#e8788e']}};

export function makeFront(ctx, {id, MAP, ANG, lift = .13, center = [0, 20], see = 420}) {
  const T = ctx.THREE, Q = THEME[id], ground = ctx.ground, [ox, oz] = MAP(...center), Y0 = ground(ox, oz) + lift;
  const root = new T.Group(); root.name = 'mall_front_' + id; ctx.scene.add(root);
  const G = new T.Group(); G.position.set(ox, Y0, oz); G.rotation.y = ANG; root.add(G);               // 局部坐标：x = u - u0，z = -(v - v0)
  const X = u => u - center[0], Z = v => -(v - center[1]), H = (u, v) => {const [x, z] = MAP(u, v); return ground(x, z) + lift - Y0;};
  const HS = (u, v) => {const [x, z] = MAP(u, v); return (ctx.mallSurf || ground)(x, z) + lift - Y0;};   // 铺装贴地形网格和 ground() 里高的那个，坡上不被顶穿
  const jobs = [], tick = [], night = [];
  const block = (u, v, w, d, h, y0 = 0) => {const p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => MAP(u + a, v + b)), y = Y0 + H(u, v) + y0;
    const o = {p, bb: [min(...p.map(q => q[0])), min(...p.map(q => q[1])), max(...p.map(q => q[0])), max(...p.map(q => q[1]))], y0: y - 1, y1: y + h}; if (ctx.addColl) ctx.addColl(o); else ctx.colliders?.push(o);};
  const blockR = (u, v, r, h) => {const p = Array.from({length: 12}, (_, i) => MAP(u + cos(i * PI / 6) * r, v + sin(i * PI / 6) * r)), y = Y0 + H(u, v);
    const o = {p, bb: [min(...p.map(q => q[0])), min(...p.map(q => q[1])), max(...p.map(q => q[0])), max(...p.map(q => q[1]))], y0: y - 1, y1: y + h}; if (ctx.addColl) ctx.addColl(o); else ctx.colliders?.push(o);};
  const mat = p => {const m = new T.MeshStandardMaterial(p); m.userData.toy = true; return m;};
  const canvas = (w, h, f, rep = true) => {const [c, g] = ctx.cv(w, h); f(g, w, h); const t = ctx.ctex(c, true); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t;};

  // ---- 花坛 ----（主色箱体 + 竖条 + 金边 + 两层花叶，和公共区花箱同一个样子）
  const greens = ['#4e8847', '#6fae4f', '#38624e', '#8cc35a'];
  function trough(k, w, d, h, tree) {
    k.shade(0, .01, 0, w * .62, d * .66, .32); k.box(Q.deep, 0, .06, 0, w + .1, .12, d + .1, .06); k.box(Q.main, 0, h / 2 + .04, 0, w, h, d, .09); k.box(GOLD, 0, h + .06, 0, w + .1, .07, d + .1, .08); k.box(CREAM, 0, h + .11, 0, w + .02, .05, d + .02, .07);
    k.box(SOIL, 0, h + .13, 0, w - .2, .05, d - .2, .05); k.box(GOLD, 0, .16, 0, w + .03, .04, d + .03, .08);
    if (Q.trough === 'fret') {for (const [len, off, yaw] of [[w, d, 0], [d, w, PI / 2]]) for (const s of [-1, 1]) k.at(0, 0, 0, yaw, 1, () => {const n = max(1, Math.round(len / .6)), c = len / n; for (let j = 0; j < n; j++) {const x = (j - (n - 1) / 2) * c, z = s * (off / 2 + .012), y = h / 2 + .06, a = c * .36, b = h * .3; k.box(GOLD, x, y, z, c * .86, h * .7, .03); k.box(Q.deep, x, y, z + s * .008, c * .76, h * .58, .03); k.line(GOLD, [[x, y + b, z + s * .03], [x + a, y, z + s * .03], [x, y - b, z + s * .03], [x - a, y, z + s * .03]], .016, 4, 0, true); k.ball(Q.soft, x, y, z + s * .025, .06, .06, .02, 6);}});}   // 灯笼格花箱
    else if (Q.trough === 'tile') {for (const [len, off, yaw] of [[w, d, 0], [d, w, PI / 2]]) for (const s of [-1, 1]) k.at(0, 0, 0, yaw, 1, () => {const n = max(1, Math.round(len / .5)), c = len / n; for (let j = 0; j < n; j++) {const x = (j - (n - 1) / 2) * c, z = s * (off / 2 + .012), y = h / 2 + .06, col = ['#3f7fa6', '#2f6b58', '#e8873f'][j % 3]; k.box(CREAM, x, y, z, c * .9, h * .66, .03); for (let q = 0; q < 4; q++) k.ball(col, x + cos(q * PI / 2 + .785) * .09, y + sin(q * PI / 2 + .785) * .09, z + s * .018, .075, .075, .012, 6); k.ball('#ffc84f', x, y, z + s * .028, .045, .045, .015, 6);}});}   // 花砖花箱
    else for (const s of [-1, 1]) {for (let j = 0, n = Math.round(w / .16); j < n; j++) k.box(Q.soft, (j - (n - 1) / 2) * .16, h / 2 + .06, s * (d / 2 + .005), .055, h * .62, .03); for (let j = 0, n = Math.round(d / .16); j < n; j++) k.box(Q.soft, s * (w / 2 + .005), h / 2 + .06, (j - (n - 1) / 2) * .16, .03, h * .62, .055);}
    const n = Math.round(w * d * (tree ? 4.2 : 5.5)), y = h + .14;
    for (let i = 0; i < n; i++) {
      let x, z; if (tree) {const a = i * 2.39996, r = .55 + .36 * ((i * 7) % 5) / 5; x = cos(a) * r * w / 2 * .92; z = sin(a) * r * d / 2 * .92;} else {x = ((i + .5) / n - .5) * (w - .4); z = ((i * 5) % 7 / 6 - .5) * (d - .45);}
      const g = greens[i % 4], hh = .2 + .16 * ((i * 11) % 7) / 7; k.ball(g, x, y + hh * .45, z, .2, hh * .62, .19, 6, .12 * sin(i));
      if (i % 3 === 0) for (let q = 0; q < 5; q++) k.line(g, [[x, y, z, 1], [x + cos(q * 1.257 + i) * .13, y + hh * .9, z + sin(q * 1.257 + i) * .13, .8], [x + cos(q * 1.257 + i) * .26, y + hh * 1.3, z + sin(q * 1.257 + i) * .26, .05]], .03, 4);
      else {const c = Q.petal[i % 4], fy = y + hh * 1.12 + .06; for (const [o, q] of [[0, .13], [.63, .1]]) k.at(x, fy + o * .05, z, o, 1, () => k.pot(c, 0, -.03, 0, [[0, .02], [.06, q, 1.05]], 5)); k.pot(GOLD, x, fy + .05, z, [[0, .045], [.03, .02]], 5);}
    }
  }
  const at = (u, v, fn, yaw = 0) => jobs.push(k => k.at(X(u), H(u, v), Z(v), yaw, 1, () => fn(k)));
  const planter = (u, v, w, d, h = .55) => {at(u, v, k => trough(k, w, d, h)); block(u, v, w, d, h + .4);};
  const TREES = [], LAMPS = [], POOLS = [], BULBS = [];                                                         // POOLS：夜里灯下的一圈暖光
  const glow = (u, v, r, k = 1) => POOLS.push([u, v, r, k]);
  const tree = (u, v, s = .8, bloom = false) => {   // bloom：开粉紫花的（和 SM 门口那几棵一种：island_bloom.js 的第 5 种，种类 × 2 加在实例颜色的蓝上，跟着季节开）
    at(u, v, k => trough(k, 1.9, 1.9, .6, true)); block(u, v, 1.9, 1.9, 1); TREES.push([u, v, s, bloom]);};
  const lamp = (u, v, a) => {POOLS.push([u + (a > 0 ? 1.6 : -1.6), v, 7.5]); LAMPS.push([u, v, a]); at(u, v, k => {k.pot(Q.deep, 0, 0, 0, [[0, .42, .8], [.3, .42], [.3, .38], [.36, .38, 1, GOLD], [.42, .38, 1, GOLD], [.42, .3], [.75, .2]], 12);}); block(u, v, .8, .8, 3);};
  // 庭院灯：主色灯座、奶白灯罩、金顶
  const lantern = (u, v) => {POOLS.push([u, v, 4.8]); BULBS.push([u, v]); at(u, v, k => {k.shade(0, .01, 0, .45, .45, .3); k.pot(Q.deep, 0, 0, 0, [[0, .24], [.14, .24], [.14, .2, 1, GOLD], [.2, .2, 1, GOLD], [.2, .09, 1, Q.main], [1.7, .07, 1, Q.main]], 10);
    k.pot(GOLD, 0, 1.68, 0, [[0, .09], [.08, .24], [.13, .24]], 8); k.pot('#fff1bd', 0, 1.82, 0, [[0, .19], [.42, .25]], 8, 1, .75); for (let i = 0; i < 4; i++) {const a = i * PI / 2 + .4; k.line(Q.deep, [[cos(a) * .2, 1.8, sin(a) * .2], [cos(a) * .27, 2.26, sin(a) * .27]], .018, 4);} k.pot(Q.main, 0, 2.24, 0, [[0, .34], [.06, .34, 1, GOLD], [.24, .1], [.3, .03]], 8); k.ball(GOLD, 0, 2.58, 0, .06, .06, .06, 6);}); block(u, v, .5, .5, 2.6);};

  // ---- 喷泉 ----：池沿三层、海浪盘两层、顶上一只白鹭；水柱是一条条弧，贴图往下流
  const flowT = canvas(64, 128, (g, w, h) => {g.fillStyle = '#a8e4f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) {g.fillStyle = i % 3 ? '#ffffff' : '#62c3de'; const x = i * 7.3 % w, y = i * 47 % h, l = 34 + i * 13 % 40; for (const o of [0, -h]) {g.beginPath(); g.ellipse(x + 3, y + o + l / 2, 2.6, l / 2, 0, 0, 7); g.fill();}}});
  const waterM = mat({map: flowT, roughness: .3, emissive: '#ffffff', emissiveMap: flowT, emissiveIntensity: .25, side: T.DoubleSide}); night.push([waterM, .25, .85]);
  const poolT = canvas(128, 128, (g, w, h) => {g.fillStyle = '#2f9fc4'; g.fillRect(0, 0, w, h); g.lineWidth = 3; for (let i = 0; i < 7; i++) {g.strokeStyle = i % 2 ? '#8fdcec' : '#57bdd8'; const y = 9 + i * 18.3; for (const oy of [0, -h, h]) {g.beginPath(); for (let x = -8; x <= w + 8; x += 4) g.lineTo(x, y + oy + 4 * sin((x / w * 2 + i * .37) * PI * 2)); g.stroke();}}});
  const poolM = mat({map: poolT, roughness: .2, emissive: '#ffffff', emissiveMap: poolT, emissiveIntensity: .12}); night.push([poolM, .12, .7]);
  tick.push(dt => {flowT.offset.y += dt * .75; poolT.offset.x += dt * .03; poolT.offset.y += dt * .02;});
  const water = (g, m, u, v, y = 0) => {const q = new T.Mesh(g, m); q.position.set(X(u), H(u, v) + y, Z(v)); G.add(q); return q;};
  const DROPS = [];
  const arcTube = (P, r0, r1) => {const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(c, 14, 1, 7, false), p = g.attributes.position, uv = g.attributes.uv, q = new T.Vector3();   // 越往下越粗
    for (let i = 0; i < p.count; i++) {const t = Math.floor(i / 8) / 14; c.getPointAt(t, q); const r = r0 + (r1 - r0) * t; p.setXYZ(i, q.x + (p.getX(i) - q.x) * r, q.y + (p.getY(i) - q.y) * r, q.z + (p.getZ(i) - q.z) * r); uv.setXY(i, uv.getY(i), 1 - t * 1.6);} g.computeVertexNormals(); return g;};
  const merge = L => {const P = [], U = [], N = [], I = []; let b = 0; for (const g of L) {P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(i + b); b += g.attributes.position.count; g.dispose();}
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;};
  const foam = (k, x, y, z, r) => {for (let i = 0; i < 4; i++) k.ball('#ffffff', x + cos(i * 1.7) * r * .8, y + r * .25, z + sin(i * 1.7) * r * .8, r * (.7 + .1 * i), r * .5, r * .65, 6, 0, .25);};
  function fountain(u, v, R = 4.6) {
    at(u, v, k => {
      k.shade(0, .01, 0, R * 1.18, R * 1.18, .3, 30);
      k.pot(Q.deep, 0, 0, 0, [[0, R + .35], [.14, R + .35], [.14, R + .1, 1, CREAM], [.2, R + .1, 1, CREAM], [.2, R - .02, 1, Q.main], [.46, R - .02, 1, Q.main], [.46, R + .06, 1, GOLD], [.53, R + .06, 1, GOLD], [.53, R + .16, 1, CREAM], [.66, R + .16, 1, CREAM], [.7, R + .06, 1, CREAM], [.7, R - .4, 1, CREAM], [.3, R - .44, 1, Q.main], [.3, .1, 1, Q.main]], 40);
      for (let i = 0; i < 40; i++) {const a = i * PI / 20; k.at(sin(a) * (R - .01), .33, cos(a) * (R - .01), a, 1, () => {for (const [r, c] of [[.2, GOLD], [.15, Q.pale], [.08, Q.soft]]) k.pot(c, 0, -.1, 0, [[0, r * .9], [r * .55, r * .8], [r, .02]], 6, .3 + r * .2);});}     // 池壁一圈小浪花
      k.pot(CREAM, 0, .3, 0, [[0, .85], [.12, .85], [.12, .7, 1, Q.main], [.2, .7, 1, Q.main], [.3, .42], [.95, .34], [1.05, .42, 1, GOLD], [1.12, .42, 1, GOLD]], 16);
      k.pot(Q.main, 0, 1.38, 0, [[0, .4, .8], [.14, 1.1], [.36, 1.9], [.38, 1.98, 1, GOLD], [.46, 1.98, 1, GOLD], [.47, 1.84, 1, CREAM], [.36, 1.75, 1, Q.soft], [.36, .2, 1, Q.soft]], 28);
      k.pot(CREAM, 0, 1.7, 0, [[0, .34], [.8, .24], [.88, .32, 1, GOLD], [.95, .32, 1, GOLD]], 14);
      k.pot(Q.main, 0, 2.6, 0, [[0, .26, .8], [.1, .62], [.24, 1.02], [.26, 1.08, 1, GOLD], [.33, 1.08, 1, GOLD], [.34, .96, 1, CREAM], [.26, .9, 1, Q.soft], [.26, .1, 1, Q.soft]], 24);
      // 白鹭：厦门的市鸟
      k.at(0, 2.86, 0, PI * .75, 1, () => {k.ball(Q.deep, 0, .06, 0, .3, .13, .3, 9); for (const s of [-1, 1]) k.line('#e0902f', [[s * .06, .1, 0], [s * .06, .62, 0]], .022, 5); k.ball('#ffffff', 0, .86, -.04, .2, .24, .4, 12, 0, .12); for (const s of [-1, 1]) {k.ball('#f1f6f6', s * .17, .9, -.12, .07, .2, .42, 8, 0, .08); k.line('#d5e6ea', [[s * .22, .98, .1], [s * .22, .86, -.2], [s * .16, .74, -.52]], .018, 4);}
        k.line('#ffffff', [[0, .98, .24, 1], [0, 1.18, .42, .9], [0, 1.4, .34, .8], [0, 1.6, .3, .75], [0, 1.72, .4, .9]], .085, 7, .12); k.ball('#ffffff', 0, 1.74, .44, .1, .09, .13, 8, 0, .12); k.line('#e0902f', [[0, 1.73, .54, 1], [0, 1.68, .88, .15]], .035, 5); for (const s of [-1, 1]) k.ball(INK, s * .085, 1.77, .49, .02, .025, .02, 5); k.line('#ffffff', [[0, 1.8, .38, 1], [0, 1.74, .16, .7], [0, 1.6, .04, .1]], .035, 4, .12);});
      for (let i = 0; i < 12; i++) {const a = i * PI / 6; foam(k, cos(a) * 1.95, .58, sin(a) * 1.95, .17); k.pot(GOLD, cos(a) * (R - .75), .5, sin(a) * (R - .75), [[0, .1], [.14, .07], [.2, .09]], 7);}
      for (let i = 0; i < 9; i++) {const a = i * PI * 2 / 9; foam(k, cos(a) * 2.42, .56, sin(a) * 2.42, .15);}
    });
    const L = [], y = .55;
    for (let i = 0; i < 12; i++) {const a = i * PI / 6, r = R - .75, x1 = cos(a) * 1.95, z1 = sin(a) * 1.95, x0 = cos(a) * r, z0 = sin(a) * r, P = []; for (let q = 0; q <= 6; q++) {const t = q / 6; P.push([x0 + (x1 - x0) * t, .72 + 4 * 1.25 * t * (1 - t) - .15 * t, z0 + (z1 - z0) * t]);} L.push(arcTube(P, .045, .1)); DROPS.push([u, v, P]);}
    // 盘沿挂下来的水帘：上小盘 → 中盘、中盘 → 池里（分成几片，露出中间的柱子）
    const strips = (r0, y0, r1, y1, n, w) => {for (let i = 0; i < n; i++) {const a0 = i * PI * 2 / n; const g = new T.LatheGeometry(Array.from({length: 7}, (_, j) => {const t = 1 - j / 6; return new T.Vector2(r0 + (r1 - r0) * Math.sqrt(t), y0 + (y1 - y0) * t * t);}), 6, a0, PI * 2 / n * w), q = g.attributes.uv; for (let j = 0; j < q.count; j++) q.setX(j, q.getX(j) * 1.5); L.push(g);}};
    strips(1.06, 2.94, 1.42, 1.78, 8, .72); strips(1.96, 1.85, 2.42, .56, 9, .6);
    water(merge(L), waterM, u, v);
    const disc = (r, yy) => {const g = new T.CircleGeometry(r, 40); g.rotateX(-PI / 2); const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4); return g.translate(0, yy, 0);};
    water(merge([disc(R - .38, y), disc(1.8, 1.79), disc(.92, 2.88)]), poolM, u, v); blockR(u, v, R + .3, .9);
  }

  // ---- 水幕 ----：海浪形的墙（浪尖起伏、金边），水从金色出水槽落进长池；池边一排小喷泉
  function curtain(u, v, W = 20, D = 9.5, title = '水幕广场') {
    const crest = x => 4.1 + .75 * Math.abs(sin((x / W * 3 + .5) * PI)) ** 1.3 + .7 * cos(x / W * PI);
    at(u, v, k => {
      const bz = D / 2 - 1.3;                                                                            // 墙靠楼一侧（局部 +z 朝楼）
      k.shade(0, .01, 0, W * .62, D * .68, .28, 26);
      const rim = (y, h, e, c, t) => {for (const s of [-1, 1]) {k.box(c, 0, y, s * (D / 2 + e - t / 2), W + 2 * e, h, t, .05); k.box(c, s * (W / 2 + e - t / 2), y, 0, t, h, D + 2 * e - 2 * t, .05);}};
      rim(.07, .14, .35, Q.deep, .9); rim(.32, .4, 0, Q.main, .5); rim(.5, .07, .07, GOLD, .6); rim(.6, .14, .15, CREAM, .75);
      for (const s of [-1, 1]) for (let i = 0; i < Math.round(W / .72); i++) {const x = (i - (Math.round(W / .72) - 1) / 2) * .72; for (const [r, c] of [[.2, GOLD], [.15, Q.pale], [.08, Q.soft]]) k.pot(c, x, .22, s * (D / 2 + .01), [[0, r * .95], [r * .55, r * .8], [r, .02]], 6, .3 + r * .2);}
      for (const s of [-1, 1]) {k.box(Q.deep, s * (W / 2 - .3), 2.5, bz, 1, 5, 1, .12); k.box(GOLD, s * (W / 2 - .3), 5.06, bz, 1.16, .14, 1.16, .12); k.box(GOLD, s * (W / 2 - .3), .78, bz, 1.12, .1, 1.12, .12); k.ball(CREAM, s * (W / 2 - .3), 5.5, bz, .42, .42, .42, 14, 0, .5); k.pot(GOLD, s * (W / 2 - .3), 5.1, bz, [[0, .3], [.1, .18], [.14, .3]], 10);}
      k.box(GOLD, 0, 3.42, bz - .42, W - 1.6, .1, .5, .04); k.box(Q.deep, 0, 3.55, bz - .42, W - 1.5, .2, .56, .05); k.box(GOLD, 0, 3.67, bz - .42, W - 1.6, .06, .5, .04);     // 出水槽
      const pts = []; for (let i = 0; i <= 60; i++) {const x = (i / 60 - .5) * (W - 1.6); pts.push([x, crest(x) + .02, bz]);} for (const q of [-.26, .26]) k.line(GOLD, pts.map(([x, y, z]) => [x, y, z + q]), .06, 5);
      k.box(GOLD, 0, 4.3, bz - .3, 6.3, .98, .1, .06); k.sign(0, 4.3, bz - .37, 6.1, .84, title, '', Q.deep, '#ffe9b0', PI);
      for (let i = 0; i < Math.round(W / .5); i++) foam(k, (i - (Math.round(W / .5) - 1) / 2) * .48, .56, bz - .66 - .12 * (i % 3), .16 + .03 * (i % 2));
      for (let i = 0; i < 7; i++) {const x = (i - 3) * (W - 4) / 6, z = -D / 2 + 1.7; k.pot(GOLD, x, .5, z, [[0, .15], [.12, .1], [.18, .13]], 8); foam(k, x, .56, z, .24);}
    });
    const bz = D / 2 - 1.3, sh = new T.Shape(); sh.moveTo(-(W - 1.6) / 2, 0); sh.lineTo((W - 1.6) / 2, 0); for (let i = 60; i >= 0; i--) {const x = (i / 60 - .5) * (W - 1.6); sh.lineTo(x, crest(x));}
    const scaleT = canvas(128, 128, (g, w, h) => {const U = 64; g.fillStyle = Q.main; g.fillRect(0, 0, w, h); for (let r = -1; r < 6; r++) for (let c = -1; c < 4; c++) {const x = c * U + (r & 1 ? U / 2 : 0), y = r * 32; for (const [k, col] of [[36, GOLD], [33, Q.main], [25, GOLD], [22, Q.soft], [13, GOLD], [10, Q.pale]]) {g.fillStyle = col; g.beginPath(); g.arc(x, y + 32, k, PI, 2 * PI); g.fill();}}});
    scaleT.repeat.set(.5, .5); const wallM = mat({map: scaleT, roughness: .6, emissive: '#ffffff', emissiveMap: scaleT, emissiveIntensity: .08}); night.push([wallM, .08, .3]);
    const wg = new T.ExtrudeGeometry(sh, {depth: .5, bevelEnabled: false}); wg.translate(0, 0, bz - .25); const wm = water(wg, wallM, u, v); wm.castShadow = true; wm.name = 'mall_curtain_wall';
    // 水帘：三片，微微往外鼓；池面一张
    const L = []; for (let s = -1; s <= 1; s++) {const w = (W - 2) / 3 - .5, g = new T.PlaneGeometry(w, 2.86, 24, 8), p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) {const t = .5 - p.getY(i) / 2.86; p.setXYZ(i, -p.getX(i) + s * (w + .5), p.getY(i) + 1.97, bz - .5 - .36 * Math.sqrt(t) - .035 * sin(p.getX(i) * 5.2)); q.setXY(i, q.getX(i) * w / 1.1, q.getY(i) * 1.3);} g.computeVertexNormals(); L.push(g);}
    const plume = (x, z, h) => {const g = new T.LatheGeometry([[.05, .6], [.08, .6 + h * .5], [.13, .6 + h * .85], [.24, .6 + h], [.36, .6 + h * .93], [.42, .6 + h * .78], [.43, .6 + h * .66]].map(a => new T.Vector2(...a)), 12), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * 2, -q.getY(i) * 1.4); return g.translate(x, 0, z);};
    for (let i = 0; i < 7; i++) L.push(plume((i - 3) * (W - 4) / 6, -D / 2 + 1.7, 1.15 + .35 * (i % 2) + (i === 3 ? .5 : 0)));
    water(merge(L), waterM, u, v).name = 'mall_curtain';
    const pg = new T.PlaneGeometry(W - .9, D - .9); pg.rotateX(-PI / 2); {const p = pg.attributes.position, q = pg.attributes.uv; for (let i = 0; i < 4; i++) q.setXY(i, p.getX(i) / 2.4, p.getZ(i) / 2.4);} water(pg, poolM, u, v, .55);
    block(u, v, W + .7, D + .7, .9); block(u, v - bz, W, 1, 5);
  }
  // ---- 铺装 ----：中间一条迎宾道，两边湖蓝压边、金线，正中海浪团花
  function path(u0, u1, v0, v1, draw = null) {
    const w = u1 - u0, n = Math.ceil((v1 - v0) / 1.5), g = new T.PlaneGeometry(1, 1, Math.max(4, Math.ceil(w / 2)), n), p = g.attributes.position, q = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {const s = p.getX(i) + .5, t = .5 - p.getY(i), u = u0 + s * w, v = v1 + (v0 - v1) * t; p.setXYZ(i, X(u), HS(u, v) + .035, Z(v)); q.setXY(i, s, t * (v1 - v0) / w);}
    const idx = g.index.array; for (let i = 0; i < idx.length; i += 3) {const a = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = a;} g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) {for (let i = 0; i < idx.length; i += 3) {const a = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = a;} g.computeVertexNormals();}
    const t = canvas(512, 512, draw || ((c, W, H2) => {const m = 512; c.fillStyle = '#dcb676'; c.fillRect(0, 0, m, m); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) {c.fillStyle = ['#fbe9c2', '#f6dfb0', '#fdf0d2'][(i * 2 + j * 5) % 3]; c.fillRect(i * m / 10 + 1, j * m / 10 + 1, m / 10 - 2, m / 10 - 2);}
      for (const x of [0, m - 46]) {c.fillStyle = Q.main; c.fillRect(x, 0, 46, m); c.fillStyle = GOLD; c.fillRect(x ? x - 6 : 46, 0, 6, m); for (let j = 0; j < 10; j++) for (const [r, col] of [[24, GOLD], [20, Q.soft], [11, Q.pale]]) {c.fillStyle = col; c.beginPath(); c.arc(x + 23, j * 51.2 + 42, r, PI, 2 * PI); c.fill();}}
      c.save(); c.translate(256, 256); for (const [r, col] of [[128, GOLD], [122, Q.deep], [108, GOLD], [103, CREAM]]) {c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();} c.beginPath(); c.arc(0, 0, 103, 0, 7); c.clip();
      [['#8fd6d8', -14, 0], [Q.soft, 18, 40], [Q.main, 52, 10]].forEach(([col, y, o]) => {for (const [d, cc] of [[0, '#ffffff'], [9, col], [15, GOLD], [19, col]]) {c.fillStyle = cc; c.beginPath(); c.moveTo(-130, 130); for (let x = -130; x <= 130; x += 4) c.lineTo(x, y + d - 20 * Math.abs(sin((x + o) / 80 * PI)) ** 1.3); c.lineTo(130, 130); c.fill();}});
      c.fillStyle = '#ffc84f'; c.beginPath(); c.arc(34, -52, 20, 0, 7); c.fill(); c.restore();}));
    t.anisotropy = 8; const m = new T.Mesh(g, mat({map: t, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3})); m.name = 'mall_front_path'; G.add(m);
  }
  // ---- 公共区那套：导览牌、长椅花箱 ----
  const lounge = mallLounge(G, id), far = d => {const l = G.children[G.children.length - 1]; if (l?.isLOD && l.levels[1]) l.levels[1].distance = d;};
  const rest = (u, v, i, ry = 0) => {lounge?.rest(X(u), H(u, v), Z(v), ry, i); far(75); block(u, v, 4.2, 1.1, .95);};
  let dirM = null; const kiosk = (u, v, levels, shops) => {if (!lounge) return; lounge.kiosk(X(u), H(u, v), Z(v), 0, 0); far(95); block(u, v, .9, .5, 2.4);
    if (!dirM) {const t = canvas(512, 1024, (g, w, h) => mallDirectory(g, w, h, {name: id, levels: levels.length}, levels, [], shops), false); dirM = mat({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .3, roughness: .6}); night.push([dirM, .3, .9]);}
    for (const s of [0, 1]) {const m = new T.Mesh(new T.PlaneGeometry(.68, 1.33), dirM); m.position.set(X(u), H(u, v) + 1.4, Z(v) + (s ? -.124 : .124)); m.rotation.y = s * PI; G.add(m);}};
  // ---- 橱窗里的立体陈列 ----（bays：[u 中心, 宽, 类别]，v = 玻璃面，y = 台面高）：背景是外壳上画的店里，前面摆立体的；配色照 SM、万象城店里
  const BOW = ['#e0563f', '#2f7fa8', '#ffc84f', '#2f8f7c', '#c9536c', '#fff0d2'];
  const stand = (k, x, z, w, h, c) => {k.shade(x, .012, z, w * .7, w * .6, .3); k.box(c, x, h / 2, z, w, h, w * .86, .05); k.box(GOLD, x, h - .02, z, w + .05, .045, w * .86 + .05, .05); k.box(CREAM, x, h + .02, z, w, .04, w * .86, .05);};
  // 人台：圆底座、裙或裤、上衣、袖子、头
  const dummy = (k, x, z, top, low, skirt, i) => k.at(x, 0, z, PI + (i - 1) * .28, 1, () => {k.pot(CREAM, 0, 0, 0, [[0, .32, .85], [.05, .32], [.07, .27]], 16); k.pot(GOLD, 0, .05, 0, [[0, .035], [.55, .03]], 8);
    if (skirt) k.pot(low, 0, .5, 0, [[0, .34, .8], [.03, .345], [.3, .25], [.52, .155]], 16, .72); else for (const s of [-1, 1]) k.pot(low, s * .095, .16, 0, [[0, .075, .85], [.4, .085], [.84, .11]], 10, 1.05);
    k.box(INK, 0, 1.02, 0, .31, .05, .215, .08); k.pot(top, 0, 1.0, 0, [[0, .165, .85], [.05, .17], [.25, .155], [.48, .205], [.58, .17], [.63, .07]], 14, .66); k.line(CREAM, [[-.07, 1.62, .05], [0, 1.47, .13], [.07, 1.62, .05]], .018, 5); for (let q = 0; q < 3; q++) k.ball(GOLD, 0, 1.4 - q * .1, .125, .014, .014, .01, 5);
    for (const s of [-1, 1]) {k.line(top, [[s * .17, 1.54, 0, 1], [s * .25, 1.36, .02, .95], [s * .27, 1.16, .08, .85]], .062, 7); k.line('#fbe6cf', [[s * .27, 1.17, .08, 1], [s * .25, .98, .14, .8]], .036, 6);}
    k.pot('#fbe6cf', 0, 1.6, 0, [[0, .055], [.1, .05]], 8); k.ball('#fbe6cf', 0, 1.8, 0, .105, .14, .12, 12); if (i === 1) k.pot('#f0dfb8', 0, 1.87, 0, [[0, .25], [.015, .25], [.02, .125, 1, '#e0563f'], [.06, .12, 1, '#e0563f'], [.06, .118], [.13, .09]], 14);
    if (i !== 1) saleBag(k, s2(i) * .3, .72, .15, BOW[(i + 3) % 6], .8, 0, '');});
  const s2 = i => i ? -1 : 1;
  const GOODS = {
    wear(k, w) {[['#e0563f', '#23405e', false], ['#fff0d2', '#2f7fa8', true], ['#ffc84f', '#c9536c', true]].forEach(([a, b, c], i) => dummy(k, (i - 1) * w * .3, .1, a, b, c, i)); stand(k, -w * .15, -.2, .42, .34, '#e0563f'); saleBag(k, -w * .15, .4, -.2, '#2f7fa8', 1, PI, ''); stand(k, w * .15, -.2, .42, .34, '#2f7fa8'); saleBag(k, w * .15, .4, -.2, '#ffc84f', 1, PI, '');},
    jewel(k, w) {for (let i = 0; i < 5; i++) {const x = (i - 2) * w * .185, h = [.62, .9, .72, .9, .62][i]; stand(k, x, i % 2 ? .15 : -.12, .52, h, ['#8c2f45', '#23405e'][i % 2]); if (i % 2) posy(k, x, h + .04, .15, .95, GOLD, i); else jewelStand(k, x, h + .04, -.12, i === 2 ? '#8c2f45' : '#23405e', PI, 1.7);}},
    drink(k, w) {for (let i = 0; i < 5; i++) {const x = (i - 2) * w * .185, h = [.34, .62, .9, .62, .34][i], y = h + .04, c = ['#e98a5b', '#8c5230', '#f7a7a0', '#7fb86a', '#ffc84f'][i]; stand(k, x, .02, .54, h, i % 2 ? Q.main : '#c5503c');      // 大号奶茶杯：杯里分层、奶盖、珍珠、粗吸管
      k.pot(c, x, y, .02, [[0, .15, .85], [.02, .16], [.34, .2], [.34, .205, 1, CREAM], [.46, .215, 1, CREAM], [.47, .235, 1, '#ffffff'], [.51, .235, 1, '#ffffff'], [.52, .19, 1, '#ffffff'], [.6, .08, 1, '#ffffff']], 16); for (let q = 0; q < 9; q++) k.ball('#4a2618', x + .172 * sin(q * .7), y + .07 + .05 * (q % 2), .02 + .172 * cos(q * .7), .03, .03, .03, 6); k.line('#e0563f', [[x + .03, y + .5, .02], [x + .09, y + .86, .02]], .024, 6); k.box(CREAM, x, y + .24, -.17, .19, .12, .02, .02); k.ball(c, x, y + .24, -.185, .04, .04, .01, 8);}},
    cake(k, w) {for (let i = 0; i < 5; i++) {const x = (i - 2) * w * .185, h = [.6, .42, .74, .42, .6][i], y = h + .04, c = ['#f7a7b8', '#fff0d2', '#8c5230', '#bfe9c8', '#ffc84f'][i]; stand(k, x, .02, .58, h, ['#c9536c', Q.main][i % 2]); k.pot(GOLD, x, y, .02, [[0, .12], [.02, .12], [.03, .035], [.13, .03], [.14, .27], [.17, .27, 1, CREAM], [.17, .25, 1, CREAM]], 18);
      for (let t = 0; t < (i === 2 ? 3 : 2); t++) {const r = .22 - t * .065, yy = y + .17 + t * .17; k.pot(c, x, yy, .02, [[0, r, .85], [.13, r], [.14, r, 1, '#ffffff'], [.17, r - .015, 1, '#ffffff']], 18); for (let q = 0; q < 9 - t * 2; q++) {const a = q * PI * 2 / (9 - t * 2); k.ball(q % 2 ? '#ffffff' : '#e0563f', x + (r - .025) * sin(a), yy + .18, .02 + (r - .025) * cos(a), .032, .036, .032, 6);}}}},
    book(k, w) {[['#7ed0dc', '#1f7f9e', '#ffc84f'], ['#f3a25f', '#8c2f45', '#fff0d2'], ['#bfe9c8', '#2f8f7c', '#e0563f']].forEach(([a, b, c], i) => k.at((i - 1) * w * .3, 0, .22, PI + (1 - i) * .2, 1, () => {for (const s of [-1, 1]) k.line('#8c5230', [[s * .42, 0, .1], [s * .1, 1.95, -.1]], .03, 5); k.line('#8c5230', [[0, 0, -.5], [0, 1.9, -.1]], .03, 5); k.box('#8c5230', 0, .62, .08, .95, .06, .14, .02); k.box(GOLD, 0, 1.22, 0, 1.08, 1.16, .07, .03); k.box(a, 0, 1.22, .025, .94, 1.02, .05); k.ball(c, .2, 1.46, .05, .13, .13, .02, 12); k.pot(b, -.12, .72, .05, [[0, .33], [.5, .01]], 14, .07); k.pot(CREAM, .2, .72, .06, [[0, .24], [.32, .01]], 12, .07);}));     // 画架上的海景画
      for (const s of [-1, 1]) {stand(k, s * w * .15, -.25, .46, .4, '#23405e'); for (let q = 0; q < 4; q++) k.box(BOW[(q + (s > 0 ? 2 : 0)) % 6], s * w * .15 + .02 * sin(q * 4), .47 + q * .07, -.25, .34, .06, .26, .01, q * .16);}},
    market(k, w) {for (let i = 0; i < 4; i++) {const x = (i - 1.5) * w * .235, c = [['#e0563f', '#ff8f6b'], ['#ffc84f', '#f0a030'], ['#7fb86a', '#a9d36b'], ['#8c3f7a', '#c9536c']][i]; for (const [z, y] of [[-.28, .18], [.12, .5], [.5, .82]]) {k.box('#b06a3a', x, y / 2, z, w * .215, y, .38, .02); k.box('#d99a5e', x, y + .07, z - .18, w * .215, .16, .03, .01); for (const s of [-1, 1]) k.box('#d99a5e', x + s * w * .105, y + .07, z, .03, .16, .38, .01); for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) k.ball(c[(a + b) % 2], x + (a - 2) * w * .038, y + .1 + .03 * (a % 2), z + (b - .5) * .17, .1, .1, .1, 8);} k.box(CREAM, x, .13, -.5, .4, .16, .02, .02); k.box(c[0], x, .13, -.512, .3, .05, .01);}},
  };
  let shopG = null;
  function windows(bays, v, h, y = 0) {
    shopG = new T.Group();
    carve(shopG, '橱窗陈列', k => {for (const [u, w, cat] of bays) k.at(X(u), H(u, v) - lift + y, Z(v) + .72, 0, 1, () => {GOODS[cat](k, w); for (const q of [-.36, -.12, .12, .36]) {const x = q * w, yy = h - .75 - .16 * (Math.abs(q) < .2); k.line(INK, [[x, h, .1], [x, yy + .2, .1]], .014, 4); k.pot(GOLD, x, yy, .1, [[0, .15], [.03, .15], [.17, .05], [.21, .02]], 10); k.ball('#fff6cf', x, yy, .1, .1, .06, .1, 8, 0, .9);}});});
    // 玻璃：两道斜亮带，边上金框
    const gt = canvas(256, 160, (c, w, h2) => {c.clearRect(0, 0, w, h2); c.fillStyle = 'rgba(190,236,245,.04)'; c.fillRect(0, 0, w, h2); c.fillStyle = 'rgba(255,255,255,.2)'; for (const [a, b] of [[150, 34], [196, 9]]) {c.beginPath(); c.moveTo(a, 0); c.lineTo(a + b, 0); c.lineTo(a + b - 80, h2); c.lineTo(a - 80, h2); c.fill();}}, false);
    const gm = new T.MeshBasicMaterial({map: gt, transparent: true, depthWrite: false}), L = []; for (const [u, w] of bays) {const p = new T.PlaneGeometry(w, h - .1); p.rotateY(PI); p.translate(X(u), H(u, v) - lift + y + h / 2, Z(v) - .01); L.push(p);} const gl = new T.Mesh(merge(L), gm); gl.renderOrder = 2; shopG.add(gl); G.add(shopG);
    carve(shopG, '橱窗框', k => {for (const [u, w] of bays) {const yy = H(u, v) - lift + y; for (const q of [-1, -.34, .34, 1]) k.box(Math.abs(q) === 1 ? Q.main : GOLD, X(u) + q * (w / 2 - .04), yy + h / 2, Z(v) - .02, Math.abs(q) === 1 ? .12 : .06, h, .12, .01); k.box(GOLD, X(u), yy + .04, Z(v) - .03, w, .08, .14, .01); k.box(Q.main, X(u), yy + h - .06, Z(v) - .03, w, .14, .14, .01);}});
  }
  // ---- 灯笼串 ----：LAN 里每盏一条 [u, v, 高, 大小]，一次画完；span 拉一根线，线上隔 step 米挂一盏
  const LAN = [], lan = (u, v, y, s = 1) => LAN.push([u, v, y, s]);
  function span(u0, v0, u1, v1, y0 = 7.2, sag = 1, step = 1.9, y1 = y0) {const L = hypot(u1 - u0, v1 - v0), n = max(2, Math.round(L / step)), P = t => [u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t)];
    jobs.push(k => k.line(INK, Array.from({length: 13}, (_, i) => {const [u, v, y] = P(i / 12); return [X(u), H(u0, v0) + (H(u1, v1) - H(u0, v0)) * i / 12 + y, Z(v)];}), .022, 4));
    for (let i = 1; i < n; i++) {const [u, v, y] = P(i / n); LAN.push([u, v, y - .1, i % 2 ? 1 : .78, H(u0, v0) + (H(u1, v1) - H(u0, v0)) * i / n]);}}
  function lanterns() {
    const P = [], C = [], I = [], c = new T.Color(), ring = (y, r, col) => {c.set(col); for (let i = 0; i < 10; i++) {const a = i * PI / 5, q = 1 + .08 * (i % 2); P.push(cos(a) * r * q, y, sin(a) * r * q); C.push(c.r, c.g, c.b);}};
    const R = [[-.02, .02, GOLD], [-.06, .13, GOLD], [-.12, .14, GOLD], [-.12, .15, '#c22f26'], [-.24, .29, '#e0453a'], [-.36, .33, '#ff6a3c'], [-.48, .29, '#e0453a'], [-.6, .15, '#c22f26'], [-.6, .14, GOLD], [-.66, .12, GOLD], [-.67, .035, YE], [-1.0, .05, YE], [-1.01, .01, YE]]; for (const q of R) ring(...q);
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < 10; i++) {const a = j * 10 + i, b = j * 10 + (i + 1) % 10; I.push(a, b, a + 10, b, b + 10, a + 10);}
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = mat({vertexColors: true, roughness: .7, emissive: '#ff4a1c', emissiveIntensity: .12}), q = new T.InstancedMesh(g, m, LAN.length), o = new T.Object3D(); night.push([m, .12, .95]);
    LAN.forEach(([u, v, y, s, h], i) => {o.position.set(X(u), (h ?? H(u, v)) + y, Z(v)); o.rotation.y = i * .7; o.scale.setScalar(s); o.updateMatrix(); q.setMatrixAt(i, o.matrix);}); q.name = 'mall_front_lanterns'; q.computeBoundingSphere(); G.add(q);
  }
  // 贴地的圆图案（舞台面、团花）
  function decal(u, v, r, y, draw, n = 40) {const g = new T.CircleGeometry(r, n); g.rotateX(-PI / 2); const t = canvas(512, 512, draw, false); t.anisotropy = 8; const m = new T.Mesh(g, mat({map: t, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3})); m.position.set(X(u), H(u, v) + y, Z(v)); m.rotation.y = PI; m.receiveShadow = true; G.add(m); return m;}
  // ---- 收尾：摆件合成一块；树、路灯借城里的 ----
  function finish() {
    carve(G, '商场门前', k => {for (const f of jobs) f(k);});
    if (LAN.length) lanterns();
    const P = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), mat({color: '#ffffff', emissive: '#d8f4ff', emissiveIntensity: .3}), DROPS.length * 4 || 1); P.visible = DROPS.length > 0; P.name = 'mall_front_drops'; P.frustumCulled = false; G.add(P); let clock = 0; const o = new T.Object3D();
    const drops = dt => {clock += dt; DROPS.forEach(([u, v, A], i) => {for (let q = 0; q < 4; q++) {const t = (clock * .8 + q / 4 + i * .13) % 1, a = t * 6, j = min(5, a | 0), f = a - j, w = .05 * sin(i * 3 + q * 5); o.position.set(X(u) + A[j][0] + (A[j + 1][0] - A[j][0]) * f + w, H(u, v) + A[j][1] + (A[j + 1][1] - A[j][1]) * f + .14 + .1 * sin(q * 7 + i), Z(v) + A[j][2] + (A[j + 1][2] - A[j][2]) * f - w); o.scale.setScalar(.035 + .03 * ((q + i) % 3) / 2); o.updateMatrix(); P.setMatrixAt(i * 4 + q, o.matrix);}}); P.instanceMatrix.needsUpdate = true;}; drops(0);
    if (POOLS.length) {const t = canvas(64, 64, (g, w) => {const a = g.createRadialGradient(32, 32, 2, 32, 32, 31); a.addColorStop(0, 'rgba(255,205,120,1)'); a.addColorStop(.45, 'rgba(255,180,90,.45)'); a.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = a; g.fillRect(0, 0, w, w);}, false);
      const m = new T.MeshBasicMaterial({map: t, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6}), q = new T.Mesh(merge(POOLS.map(([u, v, r]) => {const p = new T.PlaneGeometry(r * 2, r * 2, 6, 6); p.rotateX(-PI / 2); const c = p.attributes.position; for (let i = 0; i < c.count; i++) {const a = c.getX(i), b = c.getZ(i); c.setXYZ(i, X(u) + a, HS(u + a, v - b) + .09, Z(v) + b);} return p;})), m); m.userData.toy = true; m.toneMapped = false; m.vertexColors = true; q.geometry.setAttribute('color', new T.Float32BufferAttribute(POOLS.flatMap(([, , , k = 1]) => Array(147).fill(k)), 3)); q.name = 'mall_front_glow'; q.renderOrder = 1; q.visible = false; G.add(q);
      ctx.onTod = ctx.onTod || []; ctx.onTod.push(t => {m.opacity = .85 * (t.night || 0); q.visible = m.opacity > .01;});}
    if (BULBS.length) {const m = mat({color: '#fff1bd', emissive: '#ffd27a', emissiveIntensity: .1}), q = new T.Mesh(merge(BULBS.map(([u, v]) => {const p = new T.CylinderGeometry(.262, .205, .4, 8); return p.translate(X(u), H(u, v) + 2.03, Z(v));})), m); q.name = 'mall_front_bulbs'; G.add(q); night.push([m, .1, 1.5]);}
    let trees = null, lamps = null, next = 0;
    const borrow = () => {let a = null, b = null; ctx.scene.traverse(q => {if (!q.isInstancedMesh || !q.geometry.attributes.position) return; const n = q.geometry.attributes.position.count; if (!a && q.userData.tree && q.receiveShadow && !q.name && n > 300 && q.material && !q.material.map && q.material.vertexColors) a = q; if (!b && q.userData.lamp && !q.name && n > 250 && q.castShadow) b = q;});
      const q = new T.Object3D(), c = new T.Color();
      if (a && !trees && TREES.length) {trees = new T.InstancedMesh(a.geometry, a.material, TREES.length); TREES.forEach(([u, v, s, bloom], i) => {const [x, z] = MAP(u, v); q.position.set(x, Y0 + H(u, v) + .5, z); q.rotation.set(0, i * 1.7, 0); q.scale.setScalar(s + .05 * (i % 3)); q.updateMatrix(); trees.setMatrixAt(i, q.matrix); c.setHSL(.27, .5, .9).multiplyScalar(1.45); if (bloom) c.b += 10; trees.setColorAt(i, c);}); trees.name = 'mall_front_trees';}
      if (b && !lamps && LAMPS.length) {lamps = new T.InstancedMesh(b.geometry, b.material, LAMPS.length); LAMPS.forEach(([u, v, s], i) => {const [x, z] = MAP(u, v); q.position.set(x, Y0 + H(u, v), z); q.rotation.set(0, ANG + (s < 0 ? PI : 0), 0); q.scale.setScalar(.82); q.updateMatrix(); lamps.setMatrixAt(i, q.matrix);}); lamps.name = 'mall_front_lamps';}
      for (const m of [trees, lamps]) if (m && !m.parent) {m.castShadow = m.receiveShadow = true; m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); root.add(m);}};
    (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera?.position; if (!c) return; const d = hypot(c.x - ox, c.z - oz), y = c.y - Y0; root.visible = hypot(d, y) < see; if (!root.visible) return; dt = min(.1, dt || .016);
      if (shopG) shopG.visible = hypot(d, y) < 120; if (d < 200) {for (const f of tick) f(dt); drops(dt);} if ((!trees || !lamps) && performance.now() > next) {next = performance.now() + 1500; borrow();}});
    ctx.onTod = ctx.onTod || []; ctx.onTod.push(t => {const n = t.night || 0; for (const [m, a, b] of night) m.emissiveIntensity = a + (b - a) * n;});
    return {root, G, get trees() {return trees;}, get lamps() {return lamps;}};
  }
  return {planter, tree, glow, lamp, lantern, fountain, curtain, path, rest, kiosk, windows, finish, at, block, blockR, lan, span, decal, stand, GOODS, G, night, tick, mat, canvas, merge, foam, water, waterM, poolM, X, Z, H, lift};
}
