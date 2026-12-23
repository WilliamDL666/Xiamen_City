// ---------- 新增四座商场：店面、橱窗、公共区摆设、做完的店（生图建模 12-23，任务书 docs/任务书_1223_新增四座商场.md）----------
// mall_core.js 搭楼的时候调；这里不碰 three 的场景，只往「顶点色批」里加几何（一层一批，一次绘制）。
// 做法照万象城 retail_accents.js：顶点色 + 烤进去的明暗、不受光（MeshBasic、toneMapped:false），所以白天晚上一样亮，不跟外面天色走。
// 坐标：每个摆件在一个「框」里摆：u 沿店面（−hw～hw），y 从这层地面往上，v 往店里（0 = 店面那条线）；框 = {mx, mz, tx, tz, nx, nz, y0}（n 朝走道）
// 品牌：只写店名文字，不画任何标志、图案、吉祥物。

// ================= 顶点色批 =================
export function vkit(T) {
  const P = [], C = [], col = new T.Color(), U = {box: new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: n => new T.CylinderGeometry(.5, .5, 1, n).toNonIndexed(), ball: new T.IcosahedronGeometry(.5, 0).toNonIndexed(), ball1: new T.IcosahedronGeometry(.5, 1).toNonIndexed(), cone: n => new T.ConeGeometry(.5, 1, n).toNonIndexed()};
  const cylC = {}, coneC = {}, torC = new Map();
  let F = {mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0};
  // 本地点 (u, y, v) → 商场本地 (x, y, z)
  let PV = null;   // 放大：绕 [u, y, v] 按 s 倍（橱窗里的东西放大）
  const W = (u, y, v) => {if (PV) {u = PV[0] + (u - PV[0]) * PV[3]; y = PV[1] + (y - PV[1]) * PV[3]; v = PV[2] + (v - PV[2]) * PV[3];} return [F.mx + F.tx * u - F.nx * v, F.y0 + y, F.mz + F.tz * u - F.nz * v];};
  const add = (g, c, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, lit = true, fade = 0) => {
    const p = g.attributes.position.array, n = g.attributes.normal.array; col.set(c);
    const cy = Math.cos(ry), sy_ = Math.sin(ry), cx = Math.cos(rx), sx_ = Math.sin(rx), cz = Math.cos(rz), sz_ = Math.sin(rz);
    for (let i = 0; i < p.length; i += 3) {
      let a = p[i] * sx, b = p[i + 1] * sy, d = p[i + 2] * sz, na = n[i], nb = n[i + 1], nd = n[i + 2];
      if (rz) {[a, b] = [a * cz - b * sz_, a * sz_ + b * cz]; [na, nb] = [na * cz - nb * sz_, na * sz_ + nb * cz];}
      if (rx) {[b, d] = [b * cx - d * sx_, b * sx_ + d * cx]; [nb, nd] = [nb * cx - nd * sx_, nb * sx_ + nd * cx];}
      if (ry) {[a, d] = [a * cy + d * sy_, -a * sy_ + d * cy]; [na, nd] = [na * cy + nd * sy_, -na * sy_ + nd * cy];}
      P.push(...W(x + a, y + b, z + d));
      const l = fade ? Math.pow(Math.max(0, p[i + 1] + .5), fade) : lit ? .78 + .2 * nb - .07 * nd + .05 * na : 1; C.push(col.r * l, col.g * l, col.b * l);}};
  const V = {
    frame(f) {F = Object.assign({y0: F.y0}, f); return V;}, W, pivot(p) {PV = p;},
    // 天然石块：二十面体每个顶点按位置抖一下（同一点抖法一样，面不裂），平面着色
    rock(u, y, v, r, sy, c, seed = 1, ry = 0) {const g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {const x = p.getX(i), yy = p.getY(i), z = p.getZ(i), h = Math.sin(x * 12.9898 + yy * 78.233 + z * 37.719 + seed * 4.1) * 43758.5453, k = .78 + .34 * (h - Math.floor(h)); p.setXYZ(i, x * k, yy * k * (yy < 0 ? .7 : 1), z * k);}
      g.computeVertexNormals(); add(g, c, u, y + r * sy * .75, v, r * 2 * .5, r * 2 * sy * .5, r * 2 * .5 * .9, ry); g.dispose();},
    beam: (u, y, v, r, h, c) => {if (!coneC.b) coneC.b = U.cone(12); add(coneC.b, c, u, y - h / 2, v, r * 2, h, r * 2, 0, 0, 0, false, 3);},   // 光束：尖朝上的锥，不受光（配加色透明材质）
    box: (u, y, v, w, h, d, c, ry = 0, lit = true) => add(U.box, c, u, y + h / 2, v, w, h, d, ry, 0, 0, lit),
    boxR: (u, y, v, w, h, d, c, ry, rx, rz) => add(U.box, c, u, y, v, w, h, d, ry, rx, rz),   // 中心点、任意转
    lod: 8,   // 橱窗里圆柱最多几段（店里调高）
    cyl: (u, y, v, r0, h, c, seg = 12, r1 = r0, lit = true) => {seg = Math.min(seg, V.lod); const k = seg; if (!cylC[k]) cylC[k] = U.cyl(k); if (r1 === r0) add(cylC[k], c, u, y + h / 2, v, r0 * 2, h, r0 * 2, 0, 0, 0, lit); else {const g = new T.CylinderGeometry(r1, r0, h, seg).toNonIndexed(); add(g, c, u, y + h / 2, v, 1, 1, 1, 0, 0, 0, lit); g.dispose();}},
    cylR: (u, y, v, r, h, c, rx, rz, ry = 0, seg = 12) => {seg = Math.min(seg, V.lod); if (!cylC[seg]) cylC[seg] = U.cyl(seg); add(cylC[seg], c, u, y, v, r * 2, h, r * 2, ry, rx, rz);},
    ball: (u, y, v, r, c, sy = 1) => add(V.lod > 8 || r > .2 ? U.ball1 : U.ball, c, u, y, v, r * 2, r * 2 * sy, r * 2),
    cone: (u, y, v, r, h, c, seg = 10) => {seg = Math.min(seg, V.lod); if (!coneC[seg]) coneC[seg] = U.cone(seg); add(coneC[seg], c, u, y + h / 2, v, r * 2, h, r * 2);},
    torus: (u, y, v, r, t, c, rx = 0, ry = 0) => {const key = (t / r).toFixed(2) + (V.lod > 8 ? 'h' : 'l'); let g = torC.get(key); if (!g) torC.set(key, g = new T.TorusGeometry(1, t / r, V.lod > 8 ? 5 : 3, V.lod > 8 ? 14 : 8).toNonIndexed()); add(g, c, u, y, v, r, r, r, ry, rx, 0);},   // 单位圆环按粗细比缓存（每次新建 45 个要 5 毫秒）
    // 竖直面板（u0..u1，v 固定），不受光：灯箱、亮背板
    glowV: (u0, u1, y0, y1, v, c) => add(U.box, c, (u0 + u1) / 2, (y0 + y1) / 2, v, Math.abs(u1 - u0), y1 - y0, .02, 0, 0, 0, false),
    glowH: (u0, u1, v0, v1, y, c) => add(U.box, c, (u0 + u1) / 2, y, (v0 + v1) / 2, Math.abs(u1 - u0), .02, v1 - v0, 0, 0, 0, false),
    count: () => P.length / 3,
    geometry() {if (!P.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); {const c16 = new Uint16Array(C.length); for (let i = 0; i < C.length; i++) c16[i] = Math.min(65535, Math.max(0, C[i] * 65535 + .5) | 0); g.setAttribute('color', new T.BufferAttribute(c16, 3, true));}   // 顶点色 16 位（比 32 位浮点省一半）
      // 包围球：扫一遍包围盒，用盒的外接球（比 computeBoundingSphere 的两遍快，略大一点不碍事）
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 3) {const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;}
      g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); P.length = 0; C.length = 0; return g;},
    dispose() {U.box.dispose(); U.ball.dispose(); U.ball1.dispose(); for (const g of [...Object.values(cylC), ...Object.values(coneC), ...torC.values()]) g.dispose();},
  };
  return V;
}

// ================= 业态 → 橱窗类别、配色 =================
const CAT = [
  [/女装|男装|设计师|内衣|运动|童装|服装|服饰|衣/, 'wear'], [/皮具|手袋|鞋/, 'bag'], [/腕表|珠宝|首饰|金/, 'jewel'], [/眼镜/, 'glasses'],
  [/美妆|香水|香氛|护肤/, 'beauty'], [/蛋糕|甜品|烘焙|面包/, 'cake'], [/茶饮|果汁|鲜果|咖啡|饮/, 'drink'], [/中餐|日料|西餐|面馆|轻食|茶馆|酒吧|餐/, 'dine'],
  [/花/, 'flower'], [/家居|茶具/, 'home'], [/书|文具|文创/, 'book'], [/玩具|潮玩/, 'toy'], [/数码/, 'tech'], [/乐器|琴/, 'music'], [/超市/, 'market'], [/影城/, 'cinema'],
];
// 中华城新加的业态（12-23）：上面一条都没对上的才看这里，原来归好类的不变
const CAT2 = [[/小吃|汉堡|卤味|炒货|西北菜|粉面|饭团|火锅|闽南菜|烤肉|粤菜|酒馆|杭帮菜|海鲜|快餐|料理/, 'dine'], [/奶茶|茶叶/, 'drink'], [/手表/, 'jewel'], [/手机/, 'tech'], [/包袋/, 'bag'], [/免税/, 'beauty'], [/儿童乐园|早教|亲子/, 'toy']];
export const catOf = type => {for (const [re, c] of CAT) if (re.test(type || '')) return c; for (const [re, c] of CAT2) if (re.test(type || '')) return c; return 'home';};
// 背板（店里透出来的那面墙）、台面、点缀
export const PAL = {
  wear: ['#efe6d8', '#d9c9b0', '#b8875a'], bag: ['#f3e9da', '#cbb59b', '#8a5a3a'], jewel: ['#2b2428', '#3a2a30', '#d8b26a'], glasses: ['#eef0ee', '#c9ccc8', '#2a2b2f'],
  beauty: ['#f7e7e6', '#f1d2d4', '#c27a8a'], cake: ['#fbeee0', '#f3d9c0', '#d98a6a'], drink: ['#f4f1ea', '#dfe9e0', '#5e8f6c'], dine: ['#e8d6bc', '#8a5a3a', '#b5482d'],
  flower: ['#eef3e8', '#cfe0c2', '#d16b86'], home: ['#efe9df', '#c8b8a0', '#6f8a7a'], book: ['#efe4d0', '#8a6a48', '#2f4a3a'], toy: ['#fff3dc', '#ffd27a', '#4da6ff'],
  tech: ['#eceff3', '#cfd6de', '#2b6cff'], music: ['#2d2a28', '#6b4a32', '#d9b26a'], market: ['#eef2ea', '#d8e6cf', '#2f7a4a'], cinema: ['#2a2238', '#3a2a4a', '#e8c46a'],
};
const pick = (r, a) => a[Math.floor(r() * a.length)];
const shadeC = (h, k) => {const n = parseInt(h.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k))); return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0');};

// ================= 橱窗里的东西（台面上，u 是中心，y 台面高） =================
const ITEM = {
  ball(V, u, y, v, r, S = {}) {const c = S.c || '#e8762a'; V.ball(u, y + .16, v, .16, c); for (const a of [0, Math.PI / 2]) V.torus(u, y + .16, v, .158, .008, '#2a2b2f', a, 0); V.torus(u, y + .16, v, .158, .008, '#2a2b2f', 0, Math.PI / 2);},
  // 包：托特、翻盖链条包、水桶包、手拿包、双肩包、相机包（-v 朝外）
  bag(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#7a4a2a', '#2a2b2f', '#c9a37a', '#8a2f3a', '#e8dcc8', '#3d4a5a', '#5a6b4a', '#d9b8a0']), k = S.k ?? Math.floor(r() * 6), G = '#d8b26a';
    if (k === 0) {V.cyl(u, y, v, .2, .3, c, 4, .23); for (const s of [-1, 1]) V.torus(u + s * .09, y + .3, v, .07, .012, c);}
    else if (k === 1) {V.box(u, y, v, .32, .22, .1, c); V.boxR(u, y + .15, v - .052, .32, .15, .012, c, 0, -.12, 0); V.box(u, y + .12, v - .062, .04, .03, .01, G); V.torus(u, y + .22, v, .15, .006, G);}
    else if (k === 2) {V.cyl(u, y, v, .12, .28, c, 12, .14); V.torus(u, y + .27, v, .14, .01, '#2a2b2f', Math.PI / 2); V.torus(u, y + .3, v, .13, .01, c);}
    else if (k === 3) {V.boxR(u, y + .07, v, .32, .14, .05, c, 0, -.15, 0); V.box(u, y + .1, v - .035, .32, .045, .01, pick(r, ['#2a2b2f', '#e8dcc8', c])); V.box(u + .1, y + .09, v - .04, .03, .03, .01, G);}
    else if (k === 4) {V.box(u, y, v, .28, .3, .16, c); V.ball(u, y + .3, v, .14, c, .4); V.box(u, y + .04, v - .09, .2, .14, .04, pick(r, ['#2a2b2f', '#e8dcc8', '#8a2f3a'])); V.torus(u, y + .38, v, .04, .01, c);}
    else {V.box(u, y, v, .24, .16, .09, c); V.cylR(u, y + .08, v - .05, .05, .02, '#1d1d1f', Math.PI / 2, 0, 0, 12); V.torus(u, y + .16, v, .13, .005, '#2a2b2f');}},
  // 鞋：运动鞋、高跟鞋、短靴、乐福鞋
  shoe(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#2a2b2f', '#c9a37a', '#e8e2d6', '#8a2f3a', '#f4f4f2', '#3d4a5a']), k = S.k ?? Math.floor(r() * 4);
    if (k === 0) {V.box(u, y, v, .1, .03, .28, '#f4f4f2'); V.box(u, y + .03, v + .03, .1, .07, .22, c); V.box(u, y + .03, v - .1, .09, .04, .06, c);}
    else if (k === 1) {V.boxR(u, y + .05, v - .02, .08, .02, .24, c, 0, -.35, 0); V.cyl(u, y, v + .09, .012, .1, c, 6); V.box(u, y + .02, v - .1, .08, .04, .06, c);}
    else if (k === 2) {V.box(u, y, v, .1, .03, .26, '#2a2b2f'); V.box(u, y + .03, v + .05, .1, .22, .12, c); V.box(u, y + .03, v - .06, .09, .07, .12, c);}
    else {V.box(u, y, v, .1, .02, .26, '#5a3b2a'); V.box(u, y + .02, v, .09, .05, .24, c); V.box(u, y + .065, v - .05, .07, .01, .03, '#d8b26a');}},
  // 腕表：表枕 + 表带绕一圈 + 表盘（圆、方、酒桶、计时三眼、八角），表带钢、金、皮
  watch(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 5), strap = S.strap || pick(r, ['#c9ccd0', '#d8b26a', '#5a3b2a', '#1d1d1f', '#8a2f3a', '#3d4a5a']), cs = S.cs || pick(r, ['#d8b26a', '#e8ecf0', '#c9a07a']), face = S.face || pick(r, ['#f4efe6', '#1d2a3a', '#2f4a3a', '#1d1d1f', '#e8ecf0']);
    V.box(u, y, v, .12, .14, .1, '#efe6d6'); V.cylR(u, y + .14, v, .06, .1, strap, 0, Math.PI / 2, 0, 12); const fy = y + .17, fv = v - .06;
    if (k === 0 || k === 3) {V.cylR(u, fy, fv, .055, .025, cs, Math.PI / 2, 0, 0, 16); V.cylR(u, fy, fv - .014, .045, .006, face, Math.PI / 2, 0, 0, 16);
      if (k === 3) for (const [du, dy] of [[-.02, 0], [.02, 0], [0, -.02]]) V.cylR(u + du, fy + dy, fv - .019, .011, .004, face === '#f4efe6' ? '#1d1d1f' : '#f4efe6', Math.PI / 2, 0, 0, 8);}
    else if (k === 1) {V.boxR(u, fy, fv, .09, .09, .025, cs, 0, 0, 0); V.boxR(u, fy, fv - .014, .075, .075, .006, face, 0, 0, 0);}
    else if (k === 2) {V.boxR(u, fy, fv, .075, .11, .025, cs, 0, 0, 0); V.boxR(u, fy, fv - .014, .06, .09, .006, face, 0, 0, 0);}
    else {V.cylR(u, fy, fv, .058, .025, cs, Math.PI / 2, 0, 0, 8); V.cylR(u, fy, fv - .014, .045, .006, face, Math.PI / 2, 0, 0, 8);}
    V.box(u + .06, fy - .005, fv, .012, .01, .01, cs); V.boxR(u, fy, fv - .019, .004, .035, .002, '#d8b26a', 0, 0, .6);},
  // 首饰：项链胸架、耳环 T 架、戒指锥、手镯筒
  bust(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), G = S.c || pick(r, ['#d8b26a', '#e8ecf0', '#e8c4a8']), gem = S.gem || pick(r, ['#ffffff', '#c8102e', '#2fa36b', '#2f5ac8']);
    if (k === 0) {V.cyl(u, y, v, .07, .03, '#1c1a1d'); V.cyl(u, y + .03, v, .025, .22, '#1c1a1d', 8); V.cone(u, y + .25, v, .12, .22, '#26222a', 12); V.ball(u, y + .5, v, .06, '#26222a'); V.torus(u, y + .38, v - .03, .07, .006, G, Math.PI / 2.4); V.ball(u, y + .32, v - .1, .018, gem);}
    else if (k === 1) {V.box(u, y, v, .2, .02, .08, '#1c1a1d'); V.cyl(u, y + .02, v, .01, .26, '#1c1a1d', 6); V.box(u, y + .27, v, .22, .015, .02, '#1c1a1d'); for (const s of [-1, 1]) {V.cyl(u + s * .08, y + .2, v - .012, .004, .06, G, 4); V.ball(u + s * .08, y + .19, v - .012, .014, gem);}}
    else if (k === 2) for (let i = 0; i < 3; i++) {const x = u - .08 + i * .08; V.cone(x, y, v, .03, .16 - i * .02, '#26222a', 10); V.torus(x, y + .1 - i * .02, v, .022, .005, G, Math.PI / 2); V.ball(x, y + .115 - i * .02, v - .02, .009, gem);}
    else {V.cylR(u, y + .07, v, .06, .18, '#26222a', 0, Math.PI / 2, 0, 12); for (let i = 0; i < 3; i++) V.torus(u - .05 + i * .05, y + .07, v, .065, .008, G);}},
  // 眼镜：圆框、方框、猫眼、飞行员
  glasses(V, u, y, v, r, S = {}) {V.box(u, y, v, .22, .14, .06, '#e8e4dc'); const c = S.c || pick(r, ['#2a2b2f', '#8a5a3a', '#c9a35a', '#a83a4a', '#e8ecf0']), k = S.k ?? Math.floor(r() * 4), yy = y + .2, vv = v - .04;
    for (const s of [-1, 1]) {const x = u + s * .05;
      if (k === 0) V.torus(x, yy, vv, .035, .006, c); else if (k === 1) {V.box(x, yy + .028, vv, .075, .008, .008, c); V.box(x, yy - .036, vv, .075, .008, .008, c); V.box(x - .036, yy - .036, vv, .008, .064, .008, c); V.box(x + .036, yy - .036, vv, .008, .064, .008, c);}
      else if (k === 2) {V.torus(x, yy, vv, .035, .007, c); V.boxR(x + s * .03, yy + .03, vv, .03, .012, .01, c, 0, 0, s * .5);}
      else {V.torus(x, yy - .006, vv, .04, .004, c); V.cylR(x, yy - .006, vv + .003, .038, .004, pick(r, ['#3a4a3a', '#4a3a2a', '#2a3a4a']), Math.PI / 2, 0, 0, 12);}}
    V.box(u, yy + .01, vv, .03, .006, .008, c);},
  // 瓶罐：圆柱瓶、方香水瓶、圆球瓶、按压瓶、口红
  bottle(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#f2c6d2', '#ffffff', '#e8b4a0', '#d8d0f0', '#ffd8a8', '#c8e6d8', '#2a2b2f']), k = S.k ?? Math.floor(r() * 5), G = S.cap || pick(r, ['#d8b26a', '#e8ecf0', '#2a2b2f']);
    if (k === 0) {const h = .12 + r() * .1; V.cyl(u, y, v, .04, h, c, 10); V.box(u, y + h, v, .04, .04, .04, G);}
    else if (k === 1) {V.box(u, y, v, .1, .12, .05, c); V.cyl(u, y + .12, v, .015, .02, G, 6); V.box(u, y + .14, v, .05, .04, .04, G);}
    else if (k === 2) {V.ball(u, y + .07, v, .07, c); V.cyl(u, y + .13, v, .02, .05, G, 8);}
    else if (k === 3) {V.cyl(u, y, v, .035, .2, c, 10); V.cyl(u, y + .2, v, .01, .04, G, 6); V.box(u + .02, y + .23, v, .05, .015, .015, G);}
    else for (let i = 0; i < 3; i++) {V.cyl(u - .05 + i * .05, y, v, .016, .07, G, 8); V.cyl(u - .05 + i * .05, y + .07, v, .012, .03, pick(r, ['#c8102e', '#e86a7a', '#a83a4a', '#f2a0a0']), 8);}},
  // 蛋糕：两层圆蛋糕、切块、杯子蛋糕、马卡龙塔
  cake(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#f6d6dc', '#fff3e0', '#6b3a24', '#c9e2c4', '#ffe0a0', '#d8c4f0']), top = S.top || pick(r, ['#ffffff', '#f6d6dc', '#ffe0a0', '#6b3a24']), k = S.k ?? Math.floor(r() * 4);
    V.cyl(u, y, v, .03, .1, '#e8e4dc', 8); V.cyl(u, y + .1, v, .16, .02, '#f4f1ea', 16); const b = y + .12;
    if (k === 0) {V.cyl(u, b, v, .12, .08, c, 16); V.cyl(u, b + .08, v, .09, .06, top, 16); V.ball(u, b + .17, v, .025, '#c8102e');}
    else if (k === 1) {V.boxR(u, b + .04, v, .14, .08, .1, c, .5, 0, 0); V.boxR(u, b + .09, v, .14, .02, .1, top, .5, 0, 0); V.ball(u + .02, b + .12, v, .02, '#c8102e');}
    else if (k === 2) for (const s of [-1, 1]) {V.cyl(u + s * .07, b, v, .04, .06, '#e8c4a0', 10, .05); V.ball(u + s * .07, b + .08, v, .05, c, .8); V.ball(u + s * .07, b + .13, v, .012, '#c8102e');}
    else for (let i = 0; i < 4; i++) {const rr = .075 - i * .014; V.cyl(u, b + i * .045, v, rr, .03, S.c ? (i % 2 ? top : S.c) : pick(r, ['#f6c6d2', '#c9e2c4', '#ffe0a0', '#d8c4f0', '#a8d0f0']), 14);}},
  // 面包：一篮圆面包、法棍、可颂、吐司
  bread(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), cs = ['#c98d5e', '#d9a66a', '#a8683a'];
    V.box(u, y, v, .4, .04, .28, '#b07a4a');
    if (k === 0) for (let i = 0; i < 3; i++) V.ball(u - .12 + i * .12, y + .09, v, .07, pick(r, cs), .7);
    else if (k === 1) for (let i = 0; i < 2; i++) V.cylR(u, y + .07 + i * .05, v - .05 + i * .1, .04, .36, pick(r, cs), 0, Math.PI / 2, 0, 8);
    else if (k === 2) for (const s of [-1, 1]) V.torus(u + s * .1, y + .07, v, .06, .035, pick(r, cs), Math.PI / 2);
    else {V.box(u, y + .04, v, .22, .14, .14, '#e8c890'); V.ball(u, y + .18, v, .11, '#c98d5e', .35);}},
  // 饮料：三杯奶茶、玻璃瓶、马克杯、带水果的杯
  drink(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), cs = ['#f3d0a0', '#c84a5a', '#e8d070', '#8ac06a', '#f4efe6', '#6a3a2a', '#ff9a5a'];
    for (let i = 0; i < 3; i++) {const x = u - .1 + i * .1, c = S.c || pick(r, cs);
      if (k === 4) {V.cyl(x, y, v, .03, .13, '#dfeef2', 10, .036); V.cyl(x, y + .005, v, .028, .1, c, 10, .033); V.cylR(x + .012, y + .17, v, .004, .1, '#f4f2ec', 0, .25, 0, 4); continue;}
      if (k === 0) {V.cyl(x, y, v, .035, .16, c, 10, .042); V.cyl(x, y + .16, v, .044, .015, '#ffffff', 10); V.cyl(x + .01, y + .17, v, .005, .1, '#2a2b2f', 4);}
      else if (k === 1) {V.cyl(x, y, v, .03, .14, c, 10); V.cyl(x, y + .14, v, .03, .02, c, 10, .012); V.cyl(x, y + .16, v, .012, .04, '#e8e4dc', 6);}
      else if (k === 2) {V.cyl(x, y, v, .035, .09, pick(r, ['#ffffff', '#2a2b2f', '#e8c4a0']), 12); V.torus(x + .04, y + .05, v, .02, .006, '#ffffff', 0, Math.PI / 2); V.cyl(x, y + .085, v, .03, .005, c, 12);}
      else {V.cyl(x, y, v, .03, .13, c, 10, .045); V.ball(x + .02, y + .14, v, .02, pick(r, ['#ffe14d', '#e94b3c', '#7cc242']));}}},
  // 菜：一盘、一碗面、汉堡、串
  dish(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), c = S.c || pick(r, ['#c8643c', '#e8c46a', '#8ac06a', '#b5482d', '#f3d0a0']), tp = S.top || '#e8c890';
    if (k === 0) {V.cyl(u, y, v, .15, .018, '#3a6ab8', 18); V.cyl(u, y, v, .128, .021, '#f4f1ea', 18); V.ball(u, y + .05, v, .08, c, .5); V.cyl(u + .22, y, v, .05, .08, '#f4f1ea', 10);}
    else if (k === 1) {V.cyl(u, y, v, .07, .09, pick(r, ['#f4f1ea', '#2a2b2f', '#c84a3a']), 14, .13); V.cyl(u, y + .08, v, .11, .01, c, 14); V.ball(u - .03, y + .095, v, .03, tp, .5); for (let i = 0; i < 2; i++) V.cylR(u - .03 + i * .06, y + .15, v, .004, .2, '#8a5a3a', 0, .4, 0, 4);}
    else if (k === 2) {V.cyl(u, y, v, .06, .07, '#f4f1ea', 14, .1); V.cyl(u, y + .07, v, .095, .012, '#3a6ab8', 14); V.ball(u, y + .085, v, .06, c, .45); V.ball(u + .04, y + .09, v + .02, .025, tp, .6);}   // 盖饭
    else {V.box(u, y, v, .3, .02, .1, '#f4f1ea'); for (let i = 0; i < 3; i++) {V.cylR(u - .1 + i * .1, y + .04, v, .004, .22, '#c9a35a', Math.PI / 2, 0, 0, 4); for (let j = 0; j < 3; j++) V.ball(u - .1 + i * .1, y + .04, v - .06 + j * .06, .022, j === 1 ? tp : c);}}},
  // 花：一束圆花、郁金香、高枝、多肉盆
  flower(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), pot = pick(r, ['#e8e4dc', '#c9d6d0', '#2a2b2f', '#c98d5e']), fc = S.c ? [S.c, S.c, shadeC(S.c, .25)] : ['#f4a0b4', '#ffffff', '#f6d06a', '#d16b86', '#c8a0e0', '#ff8a5a'];
    if (k === 3) {V.cyl(u, y, v, .1, .1, pot, 10, .12); for (let i = 0; i < 5; i++) V.cone(u + (r() - .5) * .12, y + .1, v + (r() - .5) * .1, .03, .08 + r() * .05, pick(r, ['#6f9a5a', '#8ab07a', '#5a8a6a']), 6); return;}
    V.cyl(u, y, v, .07, .24, pot, 10, .05);
    for (let i = 0; i < 6; i++) {const a = i * 1.05, x = u + Math.cos(a) * .045, z = v + Math.sin(a) * .045, c = pick(r, fc);
      if (k === 0) {V.cyl(x, y + .24, z, .006, .16, '#4a7a3a', 4); V.ball(u + Math.cos(a) * .07, y + .42 + (i % 2) * .05, v + Math.sin(a) * .07, .045, c);}
      else if (k === 1) {V.cyl(x, y + .24, z, .006, .2, '#4a7a3a', 4); V.cyl(x, y + .44, z, .022, .06, c, 6, .03);}
      else {const h = .3 + (i % 3) * .1; V.cyl(x, y + .24, z, .005, h, '#4a7a3a', 4); for (let j = 0; j < 3; j++) V.ball(x, y + .24 + h - j * .05, z, .018, c);}}},
  // 花瓶：直筒、圆肚、细颈、浅钵
  vase(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#e8e4dc', '#6f8a7a', '#c98d5e', '#3d4a5a', '#d2ab5e', '#a83a4a']), k = S.k ?? Math.floor(r() * 4);
    if (k === 0) {V.cyl(u, y, v, .08, .2, c, 12, .05); V.ball(u, y + .22, v, .05, '#e8e4dc');}
    else if (k === 1) {V.ball(u, y + .1, v, .1, c); V.cyl(u, y + .18, v, .03, .06, c, 10, .04);}
    else if (k === 2) {V.cyl(u, y, v, .05, .1, c, 10, .06); V.cyl(u, y + .1, v, .06, .06, c, 10, .015); V.cyl(u, y + .16, v, .015, .14, c, 8, .025);}
    else {V.cyl(u, y, v, .06, .08, c, 14, .14); V.ball(u - .04, y + .09, v, .03, '#e94b3c'); V.ball(u + .04, y + .09, v, .03, '#f2b134');}},
  // 灯：锥罩台灯、球灯、方罩、弯臂落地小灯
  lamp(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), sh = S.c || pick(r, ['#f4efe6', '#e8d0a8', '#2a2b2f', '#c9d6d0']);
    V.cyl(u, y, v, .07, .02, '#2a2b2f');
    if (k === 0) {V.cyl(u, y, v, .01, .32, '#c9a35a', 6); V.cone(u, y + .3, v, .11, .14, sh, 12); V.ball(u, y + .32, v, .03, '#fff2c8');}
    else if (k === 1) {V.cyl(u, y, v, .03, .1, '#c9a35a', 8); V.ball(u, y + .2, v, .1, '#fff2c8');}
    else if (k === 2) {V.cyl(u, y, v, .01, .26, '#c9a35a', 6); V.box(u, y + .24, v, .18, .14, .18, sh); V.box(u, y + .23, v, .14, .01, .14, '#fff2c8');}
    else {V.cyl(u, y, v, .01, .4, '#2a2b2f', 6); V.cylR(u + .08, y + .42, v, .008, .18, '#2a2b2f', 0, Math.PI / 2.6, 0, 4); V.cone(u + .16, y + .3, v, .06, .08, sh, 10);}},
  // 文具：手账本、一排笔、印章、胶带、信封
  note(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 5), c = S.c || pick(r, ['#c8643c', '#2f4a6b', '#3c6b4a', '#c9a37a']);
    if (k === 0) for (let i = 0; i < 3; i++) V.box(u, y + i * .025, v, .17, .024, .23, i === 1 ? '#f4f1ea' : c);
    else if (k === 1) {V.box(u, y, v, .2, .015, .12, '#e8e4dc'); for (let i = 0; i < 6; i++) V.cylR(u - .075 + i * .03, y + .025, v, .006, .14, ['#2a2b2f', '#c8102e', '#2f4a6b', '#3c6b4a', '#8a6a48', '#5a3b6b'][i], Math.PI / 2, 0, 0, 4);}
    else if (k === 2) for (let i = 0; i < 3; i++) {V.cyl(u - .07 + i * .07, y, v, .025, .03, '#8a2f2f', 8); V.cyl(u - .07 + i * .07, y + .03, v, .015, .06, c, 8); V.ball(u - .07 + i * .07, y + .1, v, .018, c);}
    else if (k === 3) for (let i = 0; i < 3; i++) V.cyl(u - .07 + i * .07, y, v, .03, .02, [c, '#f4a0b4', '#f6d06a'][i], 10);
    else for (let i = 0; i < 3; i++) V.box(u + (i - 1) * .015, y + i * .006, v, .2, .006, .12, shadeC(c, i * .1));},
  // 超市货：一盒水果、一盒奶、一袋零食、一把菜、一排瓶装水
  groc(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 5), c = S.c || pick(r, ['#ffb030', '#e94b3c', '#7cc242', '#f6d06a']);
    if (k === 0) {V.box(u, y, v, .24, .06, .16, '#c9a37a'); for (let i = 0; i < 4; i++) V.ball(u - .075 + (i % 2) * .15 - (i > 1 ? .04 : 0), y + .09, v - .035 + (i > 1 ? .07 : 0), .04, c);}
    else if (k === 1) for (let i = 0; i < 2; i++) {V.box(u - .05 + i * .1, y, v, .07, .18, .07, c); V.box(u - .05 + i * .1, y + .1, v - .036, .05, .05, .002, '#2f6bc8');}
    else if (k === 2) for (let i = 0; i < 2; i++) {V.box(u - .06 + i * .12, y, v, .11, .16, .05, c); V.box(u - .06 + i * .12, y + .06, v - .026, .06, .06, .002, '#f6d06a');}
    else if (k === 3) for (let i = 0; i < 3; i++) {V.cylR(u, y + .03 + i * .01, v - .05 + i * .05, .025, .2, i % 2 ? c : shadeC(c, .15), 0, Math.PI / 2, 0, 6); V.ball(u + .12, y + .04 + i * .01, v - .05 + i * .05, .04, '#4a8a3a', .6);}
    else for (let i = 0; i < 3; i++) {V.cyl(u - .06 + i * .06, y, v, .025, .17, '#dff0fa', 8); V.cyl(u - .06 + i * .06, y + .17, v, .012, .02, '#2f6bc8', 6);}},
  // 书：一摞、一排立着、摊开的、套装盒
  books(V, u, y, v, r, S = {}) {const k = S.k ?? Math.floor(r() * 4), cs = S.c ? [S.c, S.c, '#e8e1d2', shadeC(S.c, .3)] : ['#8c2f2f', '#2f4a6b', '#d9b26a', '#3c6b4a', '#e8e1d2', '#5a3b6b', '#c8643c'];
    if (k === 0) {let h = y; for (let i = 0; i < 4 + Math.floor(r() * 3); i++) {const t = .03 + r() * .02; V.box(u + (r() - .5) * .03, h, v, .2, t, .15, pick(r, cs)); h += t;}}
    else if (k === 1) for (let i = 0; i < 6; i++) V.box(u - .13 + i * .052, y, v, .045, .2 + r() * .06, .15, pick(r, cs));
    else if (k === 2) {V.boxR(u - .08, y + .03, v, .16, .01, .22, '#f4f1ea', 0, 0, .12); V.boxR(u + .08, y + .03, v, .16, .01, .22, '#f4f1ea', 0, 0, -.12); V.box(u, y, v, .34, .02, .24, pick(r, cs));}
    else {V.box(u, y, v, .26, .22, .16, pick(r, cs)); V.box(u, y + .04, v - .081, .2, .14, .002, '#e8e1d2');}
    V.boxR(u + .24, y + .11, v, .16, .22, .03, pick(r, ['#2f4a3a', '#c8643c', '#e8e1d2']), 0, -.2, 0);},
  // 玩具：小熊、小汽车、积木塔、机器人
  toy(V, u, y, v, r) {const c = pick(r, ['#ff5a5a', '#ffa64d', '#ffe14d', '#5ad16b', '#4da6ff', '#9a6bff', '#ff7aa2', '#c98d5e']), k = Math.floor(r() * 4);
    if (k === 0) {V.ball(u, y + .1, v, .1, c); V.ball(u, y + .25, v, .075, c); for (const s of [-1, 1]) V.ball(u + s * .055, y + .31, v, .028, c); V.ball(u, y + .25, v - .07, .015, '#2a2b2f');}
    else if (k === 1) {V.box(u, y + .04, v, .3, .08, .14, c); V.box(u - .02, y + .12, v, .16, .07, .12, c); for (const a of [-1, 1]) for (const b of [-1, 1]) V.cylR(u + a * .1, y + .04, v + b * .075, .035, .03, '#2a2b2f', Math.PI / 2, 0, 0, 10);}
    else if (k === 2) {let h = y; for (let i = 0; i < 5; i++) {V.box(u + (i % 2 ? .03 : -.03), h, v, .1, .08, .1, pick(r, ['#ff5a5a', '#ffe14d', '#4da6ff', '#5ad16b'])); h += .08;}}
    else {V.box(u, y, v, .14, .16, .1, c); V.box(u, y + .16, v, .1, .1, .09, '#d9dde2'); V.glowV(u - .03, u + .03, y + .19, y + .22, v - .046, '#7fd3ff'); V.cyl(u, y + .26, v, .005, .06, '#2a2b2f', 4); V.ball(u, y + .33, v, .015, '#ff5a5a');}},
  // 数码：手机、笔记本、耳机、手表盒
  tech(V, u, y, v, r, S = {}) {const rk = Math.floor(r() * 4), k = S.k ?? rk, sc = pick(r, ['#5a8cff', '#7a5cff', '#2fc2ff', '#ff7a5a']);
    if (k === 0) {V.box(u, y, v, .2, .03, .14, '#d9dde2'); V.boxR(u, y + .14, v, .18, .26, .012, '#1f2328', 0, -.25, 0); V.glowV(u - .08, u + .08, y + .04, y + .25, v - .03, sc);}
    else if (k === 1) {V.box(u, y, v, .34, .015, .24, '#c9ccd0'); V.boxR(u, y + .11, v + .12, .34, .22, .01, '#c9ccd0', 0, .25, 0); V.glowV(u - .15, u + .15, y + .03, y + .2, v + .09, sc);}
    else if (k === 2) {V.torus(u, y + .14, v, .1, .015, pick(r, ['#2a2b2f', '#f4f4f2', '#c9a37a'])); for (const s of [-1, 1]) V.cylR(u + s * .1, y + .07, v, .045, .04, '#2a2b2f', 0, Math.PI / 2, 0, 12);}
    else {V.box(u, y, v, .16, .1, .16, '#1f2328'); V.box(u, y + .1, v, .16, .02, .16, '#f4f4f2'); V.box(u, y + .12, v, .06, .07, .015, '#2a2b2f'); V.glowV(u - .025, u + .025, y + .13, y + .18, v - .009, sc);}},
  // 乐器：吉他、电子琴、小鼓、黑胶
  music(V, u, y, v, r, S = {}) {const rc = pick(r, ['#b5703a', '#2a2b2f', '#e8c48a', '#a83a4a']), c = S.c || rc, rk = Math.floor(r() * 4), k = S.k ?? rk;
    if (k === 0) {V.box(u, y, v, .05, .5, .05, '#2a2b2f'); V.boxR(u, y + .3, v - .02, .34, .3, .08, c, 0, 0, .15); V.boxR(u - .05, y + .62, v - .02, .05, .4, .03, '#3a2618', 0, 0, .15);}
    else if (k === 1) {V.box(u, y, v, .5, .06, .16, '#1d1d1f'); for (let i = 0; i < 10; i++) V.box(u - .225 + i * .05, y + .06, v - .03, .045, .01, .09, '#f4f4f2'); for (let i = 0; i < 7; i++) V.box(u - .2 + i * .065, y + .07, v, .025, .01, .05, '#1d1d1f');}
    else if (k === 2) {V.cyl(u, y, v, .14, .16, c, 16); V.cyl(u, y + .16, v, .14, .01, '#f4f1ea', 16); for (const s of [-1, 1]) V.cylR(u + s * .05, y + .24, v, .006, .18, '#e8c48a', 0, s * .5, 0, 4);}
    else {V.box(u, y, v, .32, .32, .02, c); V.cylR(u + .06, y + .16, v - .02, .13, .006, '#1d1d1f', Math.PI / 2, 0, 0, 20); V.cylR(u + .06, y + .16, v - .025, .04, .006, pick(r, ['#e94b3c', '#f2b134', '#f4f1ea']), Math.PI / 2, 0, 0, 10);}},
  // 茶具：茶壶配杯、盖碗、铁壶、茶叶罐
  teaset(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#e8e4dc', '#6b3a24', '#3d4a5a', '#c9d6d0']), k = S.k ?? Math.floor(r() * 4);
    V.cyl(u, y, v, .2, .02, '#6b4a32', 16);
    if (k === 0) {V.ball(u, y + .09, v, .07, c, .85); V.cylR(u + .08, y + .1, v, .012, .08, c, 0, -.9); for (const s of [-1, 1]) V.cyl(u + s * .14, y + .02, v + .06, .025, .03, c, 8);}
    else if (k === 1) {V.cyl(u, y + .02, v, .03, .06, c, 12, .06); V.cyl(u, y + .08, v, .055, .02, c, 12, .02); V.cyl(u, y + .02, v, .06, .01, c, 12);}
    else if (k === 2) {V.cyl(u, y + .02, v, .08, .1, '#2a2b2f', 12, .06); V.torus(u, y + .16, v, .05, .008, '#2a2b2f'); V.cylR(u + .09, y + .1, v, .01, .07, '#2a2b2f', 0, -.9);}
    else for (let i = 0; i < 3; i++) {V.cyl(u - .1 + i * .1, y + .02, v, .04, .12, pick(r, ['#c8643c', '#2f4a3a', '#d2ab5e', '#8a2f3a']), 12); V.cyl(u - .1 + i * .1, y + .14, v, .042, .02, '#d2ab5e', 12);}},
  // 水果：果篮、一堆、单个大西瓜、木箱
  fruit(V, u, y, v, r) {const k = Math.floor(r() * 4), cs = ['#e94b3c', '#f2b134', '#7cc242', '#ff8a3d', '#ffe14d', '#8e5cc4'];
    if (k === 0) {V.cyl(u, y, v, .16, .06, '#b07a4a', 14, .12); for (let i = 0; i < 6; i++) V.ball(u + (r() - .5) * .16, y + .1 + (i > 3 ? .05 : 0), v + (r() - .5) * .12, .045, pick(r, cs));}
    else if (k === 1) {const c = pick(r, cs); for (let i = 0; i < 6; i++) V.ball(u - .1 + (i % 3) * .1, y + .04 + (i > 2 ? .06 : 0), v + (i > 2 ? 0 : -.04), .045, c);}
    else if (k === 2) {V.ball(u, y + .12, v, .14, '#3f7a3a', .9); for (let i = 0; i < 4; i++) V.boxR(u, y + .12, v, .006, .25, .29, '#2f5a2a', i * .8, 0, 0);}
    else {V.box(u, y, v, .32, .1, .2, '#c9a37a'); for (let i = 0; i < 6; i++) V.ball(u - .1 + (i % 3) * .1, y + .12, v - .05 + Math.floor(i / 3) * .1, .045, pick(r, cs));}},
  // 衣服模特：连衣裙、裤装、长大衣、短裙
  mann(V, u, y, v, r) {const c = pick(r, ['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#2a2b2f', '#7a8b6a', '#c9a35a', '#f4efe6', '#8a2f3a']), k = Math.floor(r() * 4), lc = pick(r, ['#2a2b2f', '#3d4a5a', '#d9c4a8']);
    V.cyl(u, y, v, .16, .03, '#2a2b2f', 14); V.cyl(u, y + .03, v, .015, .62, '#c9a35a', 6);
    if (k === 0) V.cyl(u, y + .62, v, .26, .62, c, 12, .12);
    else if (k === 1) for (const s of [-1, 1]) V.cyl(u + s * .07, y + .62, v, .055, .62, lc, 8);
    else if (k === 2) {V.cyl(u, y + .45, v, .2, .8, c, 12, .17); for (const s of [-1, 1]) V.box(u + s * .05, y + .5, v - .17, .01, .7, .01, '#d8b26a');}
    else {for (const s of [-1, 1]) V.cyl(u + s * .07, y + .62, v, .04, .3, '#efe6da', 8); V.cyl(u, y + .92, v, .22, .3, pick(r, ['#2a2b2f', '#a35a4a', '#c9a35a', '#3d4a5a']), 12, .14);}
    V.cyl(u, y + 1.22, v, .13, .5, c, 12, .17); V.ball(u, y + 1.72, v, .09, '#efe6da'); V.cyl(u, y + 1.62, v, .035, .08, '#efe6da', 8);
    for (const s of [-1, 1]) V.boxR(u + s * .19, y + 1.38, v, .07, .42, .07, c, 0, 0, s * .12);
    if (r() < .4) V.box(u, y + 1.62, v - .06, .2, .05, .02, pick(r, ['#d8b26a', '#8a2f3a', '#f4efe6']));},
  // 衣服（挂着）：衣架 + 肩 + 袖 + 下摆；k：shirt 衬衫、polo、tee T 恤、tank 背心、hoodie 卫衣、coat 外套、dress 连衣裙、skirt 半裙、pants 长裤、shorts 短裤
  // 正挂（side=false）正面朝 -v；侧挂（side=true）整件转 90°，宽度沿 v（挂在沿 u 的杆上）。y = 挂钩顶
  garment(V, u, y, v, r, S = {}, side = false) {const k = S.k || pick(r, ['shirt', 'tee', 'coat', 'dress', 'hoodie', 'pants', 'skirt']), c = S.c || pick(r, ['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#7a8b6a']);
    const d = S.c2 || shadeC(c, -.18), HG = '#8a6a48';
    const B = (a, yc, b, wa, h, wb, col, rz = 0) => side ? V.boxR(u + b, yc, v + a, wb, h, wa, col, 0, rz, 0) : V.boxR(u + a, yc, v + b, wa, h, wb, col, 0, 0, rz);
    V.cyl(u, y - .05, v, .005, .05, '#b8b8b8', 4); B(0, y - .055, 0, .03, .012, .012, HG);
    if (k === 'pants' || k === 'shorts' || k === 'skirt') {B(0, y - .07, 0, .36, .016, .016, HG); const t = y - .09;
      B(0, t - .03, 0, .34, .06, .045, c); B(0, t - .03, -.024, .34, .015, .004, d);
      if (k === 'skirt') {B(0, t - .2, 0, .38, .28, .05, c); B(0, t - .42, 0, .46, .18, .048, c); B(0, t - .5, -.026, .46, .02, .004, d);}
      else {const L = k === 'pants' ? .78 : .32; for (const s of [-1, 1]) {B(s * .09, t - .06 - L / 2, 0, .16, L, .045, c, s * .04); B(s * .1, t - .06 - L + .02, -.024, .15, .03, .004, d, s * .04);}}
      return;}
    for (const s of [-1, 1]) B(s * .1, y - .1, 0, .22, .014, .014, HG, -s * .38);
    const top = y - .11, L = {shirt: .62, polo: .56, tee: .52, tank: .5, hoodie: .6, coat: .86, dress: .98}[k] || .58, wb = k === 'coat' ? .42 : k === 'tank' || k === 'dress' ? .32 : .4;
    for (const s of [-1, 1]) B(s * wb * .3, top - .035, 0, wb * .55, .07, .055, c, -s * .36);
    if (k === 'dress') {B(0, top - .2, 0, .3, .3, .055, c); B(0, top - .52, 0, .4, .34, .055, c); B(0, top - .82, 0, .52, .28, .06, c); B(0, top - .95, -.032, .52, .03, .004, d); B(0, top - .34, -.03, .3, .035, .004, d);}
    else {B(0, top - .04 - L / 2, 0, wb, L, .055, c); B(0, top - .04 - L + .02, -.03, wb, .035, .004, d);}
    if (k !== 'tank' && k !== 'dress') {const sl = k === 'tee' || k === 'polo' ? .2 : .56, a = k === 'tee' || k === 'polo' ? .55 : .1;
      for (const s of [-1, 1]) {B(s * (wb / 2 + .05 + Math.sin(a) * sl / 2), top - .07 - Math.cos(a) * sl / 2, 0, .1, sl, .05, c, s * a); if (sl > .3) B(s * (wb / 2 + .05 + Math.sin(a) * sl), top - .07 - Math.cos(a) * sl + .02, -.002, .1, .04, .052, d, s * a);}}
    if (k === 'tank') for (const s of [-1, 1]) B(s * .09, top - .02, 0, .05, .12, .05, c);
    if (k === 'shirt' || k === 'polo') {for (const s of [-1, 1]) B(s * .045, top - .03, -.032, .09, .05, .006, k === 'shirt' ? '#f4f2ec' : d, s * .7); B(0, top - .04 - (k === 'shirt' ? L : .18) / 2, -.03, .022, (k === 'shirt' ? L : .18) - .06, .004, d);
      for (let i = 0; i < (k === 'shirt' ? 5 : 2); i++) B(0, top - .1 - i * .11, -.034, .012, .012, .004, '#f4f2ec');}
    if (k === 'coat') {for (const s of [-1, 1]) B(s * .065, top - .16, -.032, .08, .3, .006, d, -s * .22); B(0, top - L * .55, -.032, wb, .045, .005, d); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) B(s * .06, top - .38 - i * .13, -.036, .02, .02, .004, '#2a2b2f');}
    if (k === 'hoodie') {B(0, top + .02, .035, .24, .16, .07, c); B(0, top - L + .16, -.032, .26, .13, .006, d); for (const s of [-1, 1]) B(s * .03, top - .1, -.033, .008, .12, .004, '#f4f2ec');}
    if (k === 'tee' || k === 'tank') B(0, top - .015, -.03, .13, .025, .004, d);},
  // 蜡烛：玻璃罐、柱形、细长两支、铁盒
  candle(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#f4efe6', '#e8c4b0', '#c9d6d0', '#d9b8d8']), k = S.k ?? Math.floor(r() * 4);
    if (k === 0) {V.cyl(u, y, v, .05, .1, '#dfe8ea', 12); V.cyl(u, y + .005, v, .045, .07, c, 12); V.cyl(u, y + .1, v, .052, .02, '#d8b26a', 12);}
    else if (k === 1) {V.cyl(u, y, v, .055, .14, c, 12); V.cyl(u, y + .14, v, .003, .02, '#2a2b2f', 3);}
    else if (k === 2) {V.box(u, y, v, .12, .02, .05, '#d8b26a'); for (const s of [-1, 1]) {V.cyl(u + s * .035, y + .02, v, .012, .22, c, 8); V.cyl(u + s * .035, y + .24, v, .002, .015, '#2a2b2f', 3);}}
    else {V.cyl(u, y, v, .06, .05, '#8a8e92', 14); V.cyl(u, y + .05, v, .062, .012, c, 14);}},
  // 抱枕、丝巾（叠好的方块）
  cushion(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#d9c4a8', '#8a9a7a', '#c98d5e', '#3d4a5a']); V.boxR(u, y + .14, v, .32, .3, .1, c, 0, -.15, 0); V.boxR(u, y + .14, v - .052, .2, .18, .004, S.c2 || shadeC(c, .12), 0, -.15, 0);},
  scarf(V, u, y, v, r, S = {}) {const c = S.c || pick(r, ['#c8643c', '#3d4a5a', '#d2ab5e', '#8a2f3a']); V.box(u, y, v, .26, .03, .2, c); V.box(u, y + .03, v, .2, .004, .14, S.c2 || shadeC(c, .25)); V.box(u, y + .034, v, .06, .002, .06, '#f4efe6');},
  poster(V, u, y, v, r) {V.box(u, y, v, .5, .7, .03, '#2a2b2f'); V.glowV(u - .22, u + .22, y + .04, y + .66, v - .02, pick(r, ['#e8c46a', '#c84a5a', '#5a8cff', '#7a5cff']));},
};
// 厨房墙（通用，后面楼层的餐饮店也用）：墙面 u0～u1、y0～y1 贴白瓷砖（一道彩色腰线），左边一排挂勺（汤勺、漏勺、锅铲），右边调料架两层，
// 抽油烟罩前沿一根出餐单夹条（几张单子）；v 是墙面位置（往店里是 -v），vp、yp 是出餐单那根条的位置；S.band 腰线颜色，S.F 重设坐标框
export function* kitchenWall(V, u0, u1, y0, y1, v, vp, yp, S = {}) {const W = u1 - u0, um = (u0 + u1) / 2, ST = '#b8bcc0', band = S.band || '#2f6bc8';
  V.box(um, y0, v - .02, W, y1 - y0, .012, '#f2f3ef'); for (let y = y0 + .15; y < y1 - .01; y += .15) V.box(um, y, v - .03, W, .006, .006, '#c9ccc6'); for (let u = u0 + .15; u < u1 - .01; u += .15) V.box(u, y0, v - .03, .006, y1 - y0, .006, '#c9ccc6');
  V.box(um, y0 + .45, v - .031, W, .15, .004, band);
  // 挂勺：一根不锈钢横杆，每 0.2 米一把
  const lu1 = Math.min(u0 + 1.9, um - .2); V.box((u0 + .3 + lu1) / 2, y1 - .32, v - .07, lu1 - u0 - .3, .025, .025, ST);
  for (let u = u0 + .45, i = 0; u < lu1 - .05; u += .2, i++) {const k = i % 3; V.cyl(u, y1 - .66, v - .08, .008, .34, ST, 4);
    if (k === 0) V.ball(u, y1 - .7, v - .1, .05, ST, .5); else if (k === 1) {V.cyl(u, y1 - .72, v - .1, .055, .012, '#8a8e92', 8); for (let j = -1; j <= 1; j++) V.box(u + j * .02, y1 - .708, v - .1, .006, .002, .06, '#3a3d40');} else V.box(u, y1 - .8, v - .1, .1, .14, .008, '#8a8e92');}
  yield; if (S.F) S.F();   // 让出一帧后别的店可能改了 V 的坐标框
  // 调料架：两层木板，罐子红盖、绿盖、黄盖
  const su0 = Math.max(lu1 + .3, u1 - 1.6), su1 = u1 - .3; if (su1 - su0 > .5) for (let k = 0; k < 2; k++) {const y = y0 + .62 + k * .34; V.box((su0 + su1) / 2, y, v - .1, su1 - su0, .025, .16, '#8a6a48');
    for (let u = su0 + .1, i = 0; u < su1 - .06; u += .13, i++) {V.cyl(u, y + .025, v - .1, .04, .12, ['#e8d8b0', '#c8643c', '#3a2a20', '#f2d24a'][(i + k) % 4], 8); V.cyl(u, y + .145, v - .1, .042, .025, ['#c8102e', '#3a8a3a', '#f2b02a'][(i + k * 2) % 3], 8);}}
  // 出餐单：油烟罩前沿一根夹条，几张单子（白纸、黑字两行、红色桌号）
  V.box(um, yp, vp, Math.min(W * .6, 3), .03, .03, ST);
  for (let i = 0, n = Math.max(3, Math.min(8, Math.floor(W * .6 / .22))); i < n; i++) {const u = um - Math.min(W * .6, 3) / 2 + .15 + i * .22; if (i % 4 === 3) continue; V.box(u, yp - .16, vp - .018, .1, .16, .003, '#fbf8f0');
    for (const dy of [.03, .06, .09]) V.box(u - .01, yp - dy - .03, vp - .021, .07, .006, .002, '#2a2b2f'); V.box(u + .03, yp - .04, vp - .021, .025, .02, .002, '#c8102e');}}
export const ITEM_ = t => ITEM[t] || ITEM.vase;   // mall_core.js 的 B1 摊位、露营桌上摆东西用
const ITEMS_OF = {wear: ['mann', 'bag', 'mann'], bag: ['bag', 'bag', 'shoe'], jewel: ['watch', 'bust', 'watch'], glasses: ['glasses'], beauty: ['bottle', 'bottle', 'bottle'], cake: ['cake', 'bread', 'cake'],
  drink: ['drink', 'fruit'], dine: ['dish', 'teaset'], flower: ['flower', 'vase'], home: ['vase', 'lamp', 'teaset'], book: ['books', 'note'], toy: ['toy'], tech: ['tech'], music: ['music'], market: ['groc', 'fruit'], cinema: ['poster']};

// ================= 一段橱窗：玻璃后面 = 橱窗台 + 亮背板 + 台上陈列 =================
// seg：[a, b] 店面线段（本地），n：朝走道的法线，h：玻璃高，cat：类别，wear：衣服橱窗回调（返回要并进去的几何）
export function windowBay(V, seg, n, y0, h, cat, r) {
  const [a, b] = seg, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz); if (len < 1.2) return;
  const tx = dx / len, tz = dz / len, pal = PAL[cat] || PAL.home;
  V.frame({mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2, tx, tz, nx: n[0], nz: n[1], y0});
  const hw = len / 2 - .08, pd = .95, back = 1.35, top = Math.min(h - .05, 3.3);
  V.glowV(-hw, hw, .05, top, back, pal[0]);                                        // 亮背板（店里透出来的光）
  if (len > 2.2) {const aw = Math.min(hw * 1.1, 1.6); V.box(0, 1.05, back - .04, aw + .12, 1.5, .03, '#d2ab5e'); V.glowV(-aw / 2, aw / 2, 1.1, 2.5, back - .06, pal[2]);   // 背板中间一块主题色画面（金边）
    V.glowV(-aw / 2 + .1, aw / 2 - .1, 1.25, 1.3, back - .07, '#ffffff');}
  V.box(0, top, (back + .12) / 2, hw * 2, h - top, back - .12, pal[1]); V.glowH(-hw + .1, hw - .1, .2, .32, top - .01, '#fff3d8');   // 上部楣板 + 灯槽
  V.box(-hw, 0, (back + .12) / 2, .04, top, back - .12, pal[1]); V.box(hw, 0, (back + .12) / 2, .04, top, back - .12, pal[1]);     // 两边侧板
  V.box(0, 0, .12 + pd / 2, hw * 2, .32, pd, pal[1]); V.box(0, .32, .12 + pd / 2, hw * 2, .02, pd, '#f4efe6');                     // 橱窗台
  V.glowH(-hw, hw, .12, .2, .345, '#fff1cc');                                     // 台面前沿一条灯
  const its = ITEMS_OF[cat] || ['vase'], wear = cat === 'wear', nI = Math.max(2, Math.floor(len / (wear ? 1.2 : .95)));
  for (let i = 0; i < nI; i++) {const u = -hw + .35 + i * (hw * 2 - .7) / Math.max(1, nI - 1), it = its[i % its.length];
    // 不穿衣服的东西放在高低不一的小展台上
    const rh = wear && it === 'mann' ? 0 : [.12, .38, .24, .5][i % 4]; if (rh) V.box(u, .34, .62, .42, rh, .42, i % 2 ? '#f4efe6' : pal[1]);
    const sc = it === 'mann' ? 1.05 : it === 'bag' || it === 'shoe' ? 1.7 : 1.45, vv = .62 + (rh ? 0 : (i % 2) * .12); V.pivot([u, .34 + rh, vv, sc]); ITEM[it](V, u, .34 + rh, vv, r); V.pivot(null);}
  // 吊灯：几颗暖光小球
  for (let i = 0; i < Math.max(2, Math.round(len / 1.4)); i++) {const u = -hw + .5 + i * (hw * 2 - 1) / Math.max(1, Math.round(len / 1.4) - 1), yb = 2.35 + (i % 2) * .25; V.cyl(u, yb, .55, .006, top - yb, '#2a2b2f', 4); V.ball(u, yb, .55, .07, '#fff2cc');}
  // 背板上一两块小陈列架
  if (len > 3 && !wear) for (const s of [-1, 1]) {const u = s * hw * .62; V.box(u, 1.55, back - .18, .9, .03, .3, '#f4efe6'); V.pivot([u, 1.58, back - .2, 1.3]); ITEM[its[0]](V, u - .2, 1.58, back - .2, r); ITEM[its[its.length - 1]](V, u + .22, 1.58, back - .2, r); V.pivot(null);}
}

// ================= 门：关着的玻璃门 + 金色门框 + 拉手 =================
export function closedDoor(V, d, sg, n, y0, h) {
  const ux = sg[1][0] - sg[0][0], uz = sg[1][1] - sg[0][1], ul = Math.hypot(ux, uz);
  V.frame({mx: d.x, mz: d.z, tx: ux / ul, tz: uz / ul, nx: n[0], nz: n[1], y0});
  const hw = d.w / 2;
  V.box(-hw, 0, 0, .1, h, .14, '#c9a35a'); V.box(hw, 0, 0, .1, h, .14, '#c9a35a'); V.box(0, h - .1, 0, hw * 2, .1, .14, '#c9a35a'); V.box(0, 0, 0, .04, h - .1, .1, '#b08a48');
  for (const s of [-1, 1]) V.box(s * .14, .9, -.06, .03, .8, .03, '#e0c27a');   // 拉手
  V.glowV(-hw + .05, hw - .05, .05, h - .12, 1.4, '#f3ebdd');                         // 门里面也透光
}

// ================= 公共区摆设：灯箱、长椅、花槽、导览屏、垃圾桶 =================
// spot：{x, z, nx, nz（离开墙的方向）, k}；kind 轮流
export function wallProp(V, kind, s, y0, r) {
  const tx = -s.nz, tz = s.nx; V.frame({mx: s.x, mz: s.z, tx, tz, nx: s.nx, nz: s.nz, y0});
  // 注意：这里 v 往「墙里」为正，所以摆东西用负的 v（往走道里）
  if (kind === 'light') {V.box(0, .4, -.06, 2.7, 2.3, .12, '#2a2826'); V.box(0, .36, -.07, 2.8, .04, .16, '#d2ab5e'); V.box(0, 2.7, -.07, 2.8, .04, .16, '#d2ab5e');   // 一对竖幅灯箱
    return {glow: [[-.66, .5, 1.12, 2.06, -.125], [.66, .5, 1.12, 2.06, -.125]]};}
  if (kind === 'bench') {
    V.box(0, 0, -.55, 3.0, .45, .7, '#8f877d'); V.box(0, .45, -.55, 3.0, .06, .72, '#b0855a');   // 石座 + 木面
    for (let i = 0; i < 9; i++) V.box(-1.4 + i * .35, .51, -.55, .3, .02, .7, i % 2 ? '#a77a50' : '#b8885c');
    for (const u of [-2.3, 2.3]) {V.box(u, 0, -.45, 1.0, .5, 1.0, '#8f877d'); V.box(u, .5, -.45, .9, .08, .9, '#5a4a3a'); for (let i = 0; i < 7; i++) V.cone(u + (r() - .5) * .5, .55, -.45 + (r() - .5) * .5, .16, .5 + r() * .5, pick(r, ['#3f7a3a', '#5a9a48', '#2f6a3a']), 6);
      V.ball(u, 1.0, -.45, .3, '#4f8a42');}
    return {blk: [0, -.55, 5.6, 1.2]};}
  if (kind === 'kiosk') {
    V.box(0, 0, -.5, .9, .1, .5, '#2a2826'); V.box(0, .1, -.5, .12, .9, .12, '#2a2826'); V.boxR(0, 1.45, -.52, 1.0, 1.7, .12, '#2a2826', 0, 0, 0); V.box(0, .55, -.5, 1.04, .03, .16, '#d2ab5e');
    return {screen: [0, 1.45, -.59, .9, 1.55], blk: [0, -.5, 1.1, .6]};}
  if (kind === 'panel') {   // 墙上壁龛：石材框、背后透光、台上一件器物，两边金线
    V.box(-.8, 0, -.15, .2, 3.3, .3, '#cfc5b6'); V.box(.8, 0, -.15, .2, 3.3, .3, '#cfc5b6'); V.box(0, 3.1, -.15, 1.8, .2, .3, '#cfc5b6'); V.box(0, 0, -.15, 1.8, .9, .3, '#cfc5b6');
    V.glowV(-.7, .7, .9, 3.1, -.02, '#fbe9c8'); V.box(0, .9, -.15, 1.4, .03, .3, '#d2ab5e'); for (const s of [-.92, .92]) V.box(s, .2, -.31, .02, 2.9, .02, '#d2ab5e');
    V.pivot([0, .93, -.15, 2.2]); ITEM[pick(r, ['vase', 'teaset', 'flower', 'lamp'])](V, 0, .93, -.15, r); V.pivot(null);
    return {};}
  if (kind === 'plant') {
    V.box(0, 0, -.5, 1.4, .55, .9, '#8f877d'); V.box(0, .55, -.5, 1.3, .06, .8, '#4a3c30'); V.box(0, .55, -.5, 1.44, .03, .94, '#d2ab5e');
    V.cyl(0, .6, -.5, .06, 1.4, '#6b4a32', 6); for (let i = 0; i < 7; i++) V.ball((r() - .5) * .7, 1.8 + r() * .7, -.5 + (r() - .5) * .5, .32 + r() * .15, pick(r, ['#4f8a42', '#3f7a3a', '#5a9a48']));
    V.cyl(.9, 0, -.4, .18, .75, '#5a5550', 10); V.cyl(.9, .75, -.4, .19, .03, '#d2ab5e', 10);   // 垃圾桶
    return {blk: [.2, -.5, 2.0, 1.0]};}
  return {};
}

// ================= 做完的店 =================
// o：{V, w: {mx, mz, tx, tz, nx, nz}, y0, hw, D, Hc, name, blk(u, v, wu, dv), r, glowPanel(u0,u1,y0,y1,v, 文字图)}
// 通用店内的配色：每个业态三套（地面、地面花纹、墙、柜子、包边、收银台、灯），同层同业态挨着的两家不用同一套；三家招牌店单独一套
// ---- B1 吃喝店、花店、书店用：小类、配色（每类三套）、地面 + 墙 + 顶灯 ----
const subOf = o => {const n = o.name + ' ' + (o.type || '');
  if (o.cat === 'cake') return /饼|烘焙|面包/.test(n) ? 'bakery' : 'dessert';
  if (o.cat === 'drink') return /咖啡|TIMS/i.test(n) ? 'coffee' : /果汁|Juicy|鲜果/i.test(n) ? 'juice' : 'tea';
  if (o.cat === 'dine') return /面/.test(n) ? 'noodle' : 'diner'; return o.cat;};
const goodsM = o => (o.goods || []).map(g => g.m).filter(m => m && ITEM[m.t]);
const BOOKC = ['#8c2f2f', '#2f4a6b', '#d9b26a', '#3c6b4a', '#e8e1d2', '#5a3b6b', '#c8643c', '#2a2b2f', '#a8865a'];
const P_ = (floor, fl2, wall, wood, top, trim, counter, glow, accent) => ({floor, fl2, wall, wood, top, trim, counter, glow, accent});
const PALF = {
  dessert: [P_('#f6ece6', '#f2c6d2', '#fbeef0', '#e8d0c0', '#ffffff', '#d8a0a8', '#f8f2ee', '#fff4f2', '#f2c6d2'), P_('#eef3ee', '#cfe6da', '#f2f8f4', '#c9e2d4', '#ffffff', '#7ab89a', '#ffffff', '#f2fff8', '#9fd8c0'), P_('#ece6f2', '#d8c8e8', '#f6f0fa', '#d8c8e8', '#ffffff', '#a890c8', '#f8f4fc', '#f8f2ff', '#c8b4e0')],
  bakery: [P_('#c9a77e', '#a88660', '#f2e6d4', '#8a6a48', '#e8d8c0', '#c9a35a', '#6b4a32', '#fff1d6', '#c98d5e'), P_('#3a2a22', '#5a4030', '#b85a3a', '#4a3020', '#d8c0a0', '#e8c890', '#2a1e18', '#ffe8c0', '#8a3a2a'), P_('#eef0f2', '#c9d6e0', '#f8f8f6', '#d8dcd8', '#ffffff', '#3d6a8a', '#ffffff', '#f4f8ff', '#9fb4c8')],
  coffee: [P_('#8e8e8a', '#7a7a76', '#b8b6b0', '#8a6a48', '#c9a77e', '#1d1d1f', '#2a2b2f', '#fff3dc', '#5a4a3a'), P_('#e6dccb', '#c9b8a0', '#f6f3ee', '#c9a77e', '#f4efe6', '#8a6a48', '#f4efe6', '#fff8ec', '#8a9a7a'), P_('#2f3a34', '#3e4a42', '#2f4a3e', '#6b4a32', '#d8c8a8', '#c9a35a', '#1d2a24', '#fff1d6', '#c9a35a')],
  juice: [P_('#fff3e0', '#ffb347', '#fff8ee', '#ffd27a', '#ffffff', '#ff8a2a', '#ffffff', '#fff6e0', '#ff9a3a'), P_('#e6f2e0', '#7cc242', '#f2faee', '#a8d890', '#ffffff', '#3f8a3a', '#ffffff', '#f4fff0', '#7cc242'), P_('#d9d7d2', '#f6d06a', '#fffbe8', '#f6d06a', '#ffffff', '#e8a020', '#2a2b2f', '#fffbe6', '#f2c64a')],
  tea: [P_('#c9a77e', '#a88660', '#efe6d8', '#6b4a32', '#e8d8c0', '#2f4a3a', '#2f4a3a', '#fff3dc', '#2f5a48'), P_('#eef0ec', '#c9d6c8', '#f8f8f4', '#c9d0c0', '#ffffff', '#5e8f6c', '#ffffff', '#f4fff6', '#8ab89a'), P_('#d8c8a0', '#b8a070', '#f2ead8', '#a88a5a', '#efe2c4', '#6b5a3a', '#8a6a48', '#fff4dc', '#a8865a')],
  diner: [P_('#c9a77e', '#a88660', '#f4ecd8', '#8a6a48', '#e8d8c0', '#e8a020', '#5a3b2a', '#fff3dc', '#f2c64a'), P_('#eef2f6', '#9fb4c8', '#f8fafc', '#c9d6e0', '#ffffff', '#2f6bc8', '#ffffff', '#f4f8ff', '#6a9ad8'), P_('#c98d5e', '#a86a3e', '#f2e2d2', '#6b4a32', '#efe2d4', '#2f4a3a', '#6b4a32', '#ffe8c8', '#c8643c')],
  noodle: [P_('#5a4030', '#3a2a22', '#e8dcc8', '#4a3020', '#c9a77e', '#b5482d', '#3a2a22', '#fff0d0', '#b5482d'), P_('#e8e8e4', '#2a2b2f', '#f4f4f2', '#2a2b2f', '#e8e4dc', '#c8102e', '#2a2b2f', '#ffffff', '#c8102e'), P_('#c9b08a', '#a88a5a', '#efe6d4', '#8a6a48', '#e8d8b8', '#3d4a5a', '#6b5a3a', '#fff4dc', '#3d6a8a')],
  flower: [P_('#e6e6e2', '#c9ccc8', '#f4f6f2', '#c9a77e', '#e8dcc8', '#5e8f6c', '#ffffff', '#f4fff4', '#9ab8a0'), P_('#9a9a96', '#7a7a76', '#d8dcd8', '#6b5a48', '#c9c0b0', '#2a2b2f', '#3a3d40', '#f8f8f4', '#6f8a7a'), P_('#f2e8e6', '#e8c8c8', '#fbf2f2', '#d8b8a8', '#ffffff', '#c27a8a', '#ffffff', '#fff4f4', '#e8a0b0')],
  book: [P_('#c9a77e', '#a88660', '#efe6d8', '#a07a52', '#d9c4a8', '#5a3b2a', '#5a3b2a', '#fff3dc', '#7a8a5a'), P_('#3a2e26', '#4a3a30', '#2f4a3a', '#4a3020', '#c9a77e', '#c9a35a', '#2a1e18', '#fff1d6', '#8a3a2a'), P_('#f2f2ee', '#d8d8d4', '#ffffff', '#e8e4dc', '#ffffff', '#2a2b2f', '#2a2b2f', '#ffffff', '#c8643c')],
};
// 地面（pal 0 顺纹木地板、1 大方砖、2 水磨石）+ 后墙底 + 两侧墙 + 顶上一圈灯
// 椅子、沙发（总策划 12-23：桌椅别是方块）。a = 从桌子指向椅子的方向（本地 u, v），椅背在外侧；vkit 盒子 x 轴转到 (cos ry, −sin ry)，所以 ry = −a
const lumC = c => {const n = parseInt(String(c).slice(1, 7), 16); return ((n >> 16 & 255) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114) / 255;};
const fP = (u, v, a) => (f, s) => [u + Math.cos(a) * f - Math.sin(a) * s, v + Math.sin(a) * f + Math.cos(a) * s];
export const CHAIR = {
  wood(V, u, v, a, c, c2) {const P = fP(u, v, a); for (const [f, q] of [[-.16, -.16], [.16, -.16], [.16, .16], [-.16, .16]]) {const [x, z] = P(f, q); V.box(x, 0, z, .035, .44, .035, c2);}
    V.box(u, .44, v, .4, .04, .4, c, -a); for (const q of [-.16, .16]) {const [x, z] = P(.18, q); V.box(x, .48, z, .035, .42, .035, c2);} {const [x, z] = P(.18, 0); V.box(x, .74, z, .035, .17, .38, c, -a); V.box(x, .58, z, .03, .05, .34, c, -a);}},
  bistro(V, u, v, a, c, c2) {const P = fP(u, v, a); for (const [f, q] of [[-.14, -.14], [.14, -.14], [.14, .14], [-.14, .14]]) {const [x, z] = P(f, q); V.cyl(x, 0, z, .012, .45, c2, 4);}
    V.cyl(u, .45, v, .2, .035, c, 12); V.cyl(u, .44, v, .18, .012, c2, 12); for (const q of [-.13, 0, .13]) {const [x, z] = P(.17, q); V.cyl(x, .48, z, .011, .36, c2, 4);} {const [x, z] = P(.17, 0); V.box(x, .82, z, .03, .07, .36, c, -a);}},
  tub(V, u, v, a, c, c2) {const P = fP(u, v, a); for (const [f, q] of [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]]) {const [x, z] = P(f, q); V.cyl(x, 0, z, .018, .16, c2, 4);}
    V.box(u, .16, v, .5, .16, .5, c, -a); {const [x, z] = P(-.02, 0); V.box(x, .32, z, .42, .06, .42, shadeC(c, .12), -a);} {const [x, z] = P(.21, 0); V.box(x, .32, z, .1, .42, .5, c, -a);}
    for (const q of [-.22, .22]) {const [x, z] = P(0, q); V.box(x, .32, z, .46, .2, .07, c, -a);}},
  bar(V, u, v, a, c, c2) {const P = fP(u, v, a); V.cyl(u, 0, v, .17, .02, c2, 10); V.cyl(u, 0, v, .025, .74, c2, 5); V.cyl(u, .3, v, .15, .02, c2, 10); V.cyl(u, .74, v, .18, .05, c, 12);
    for (const q of [-.1, .1]) {const [x, z] = P(.15, q); V.cyl(x, .78, z, .01, .22, c2, 4);} {const [x, z] = P(.15, 0); V.box(x, .96, z, .03, .08, .28, c, -a);}}};
// 沙发 / 卡座：a = 靠背朝的方向；长 len 沿靠背
export function sofa(V, u, v, len, a, c, c2) {const P = fP(u, v, a), n = Math.max(1, Math.round(len / .65));
  for (const q of [-len / 2 + .08, len / 2 - .08]) for (const f of [-.3, .3]) {const [x, z] = P(f, q); V.box(x, 0, z, .05, .1, .05, c2);}
  V.box(u, .1, v, .78, .16, len, shadeC(c, -.1), -a); for (let i = 0; i < n; i++) {const q = -len / 2 + .12 + (i + .5) * (len - .24) / n, [x, z] = P(-.06, q); V.box(x, .26, z, .6, .13, (len - .24) / n - .03, c, -a);
    const [bx, bz] = P(.24, q); V.box(bx, .39, bz, .14, .36, (len - .24) / n - .03, shadeC(c, .08), -a);}
  {const [x, z] = P(.33, 0); V.box(x, .1, z, .12, .78, len, shadeC(c, -.1), -a);} for (const q of [-len / 2 + .06, len / 2 - .06]) {const [x, z] = P(0, q); V.box(x, .1, z, .78, .42, .12, shadeC(c, -.1), -a);}}
// 超市货品：一件一件做出瓶、罐、袋、盒（面朝走道 s = ±1）
const GOOD = {
  box: (V, u, y, v, c, s) => {V.box(u, y, v, .08, .26, .17, c); V.box(u + s * .041, y + .1, v, .004, .1, .12, '#f4f1ea');},
  bag: (V, u, y, v, c, s) => {V.boxR(u, y + .1, v, .06, .2, .14, c, 0, 0, s * .08); V.box(u + s * .031, y + .08, v, .004, .06, .1, '#f6d06a');},
  bottle: (V, u, y, v, c) => {V.cyl(u, y, v, .032, .16, c, 5); V.cyl(u, y + .16, v, .014, .06, '#f4f1ea', 3);},
  can: (V, u, y, v, c) => V.cyl(u, y, v, .03, .11, c, 5),
  jar: (V, u, y, v, c) => {V.cyl(u, y, v, .042, .1, '#e8dcc0', 5); V.box(u, y + .1, v, .07, .025, .07, c);},
  carton: (V, u, y, v, c, s) => {V.box(u, y, v, .07, .17, .07, '#f8f8f4'); V.box(u + s * .036, y + .04, v, .004, .08, .06, c); V.boxR(u, y + .19, v, .05, .05, .07, '#f8f8f4', 0, 0, .785);}};
const GSTEP = {box: .19, bag: .17, bottle: .1, can: .08, jar: .11, carton: .09};
// 门口留路（生图建模 12-23：窗边吧台原来横在门里，人进不去）：[a, b] 去掉门 du ± g 那一段
const gapSegs = (a, b, du, g = 1.0) => du === undefined ? [[a, b]] : [[a, Math.min(b, du - g)], [Math.max(a, du + g), b]].filter(([x, y]) => y - x > .5);
const nearDoor = (o, u, v, r = 1.3, vm = 3.0) => o.doorU !== undefined && Math.abs(u - o.doorU) < r && v < vm;
function room(o, Q, pal) {const {V, hw, D, Hc, r} = o;
  V.box(0, 0, D / 2, hw * 2 - .1, .035, D - .1, Q.floor);
  if (pal === 0) for (let u = -hw + .3; u < hw; u += .3) V.box(u, .035, D / 2, .012, .004, D - .1, Q.fl2);
  else if (pal === 1) {for (let u = -hw + .9; u < hw; u += .9) V.box(u, .035, D / 2, .015, .004, D - .1, Q.fl2); for (let v = .9; v < D; v += .9) V.box(0, .035, v, hw * 2 - .1, .004, .015, Q.fl2);}
  else for (let i = 0; i < hw * D * 1.4; i++) V.box((r() - .5) * (hw * 2 - .3), .035, .15 + r() * (D - .3), .05 + r() * .05, .004, .04 + r() * .04, pick(r, [Q.fl2, shadeC(Q.floor, -.12), shadeC(Q.floor, .2)]));
  for (const s of [-1, 1]) V.box(s * (hw - .06), 0, D / 2 + .3, .06, Hc - .2, D - .8, Q.wall);
  V.box(0, Hc - .12, D / 2, hw * 2 - .2, .04, .08, Q.trim); for (let v = 1.5; v < D - .8; v += 2.2) V.glowH(-hw + .5, hw - .5, v - .08, v + .08, Hc - .1, Q.glow);
  if (lumC(Q.wall) > .8) {const wc = Q.wood || Q.shelf || shadeC(Q.wall, -.3), tl = shadeC(Q.wall, -.09);   // 白墙（总策划 12-23）：下半截木护墙板 + 腰线，上半截方砖缝
    for (const s of [-1, 1]) {const su = s * (hw - .1); V.box(su, 0, D / 2 + .3, .03, 1.0, D - .8, wc); V.box(su - s * .02, 1.0, D / 2 + .3, .03, .05, D - .8, Q.trim);
      for (let v = 1.0; v < D - .2; v += .45) V.box(su - s * .016, .08, v, .006, .84, .012, shadeC(wc, -.15));
      for (let y = 1.35; y < Math.min(2.9, Hc - .4); y += .3) V.box(su - s * .03, y, D / 2 + .3, .004, .012, D - .8, tl); for (let v = .9; v < D - .2; v += .6) V.box(su - s * .03, 1.05, v, .004, Math.min(1.85, Hc - 1.45), .012, tl);}}
  if (lumC(Q.floor) > .8) {V.box(0, .036, D * .45, Math.min(hw * 2 - 1.4, 5), .006, D * .5, shadeC(Q.floor, -.28)); V.box(0, .037, D * .45, Math.min(hw * 2 - 1.4, 5) - .3, .006, D * .5 - .3, shadeC(Q.floor, -.18));}
  if (lumC(Q.wall) > .8 || lumC(Q.floor) > .8) for (let v = 2.2; v < D - 1.5; v += 2.4) for (const e of [-1, 1]) {const u = e * hw * .42; V.cyl(u, Hc - 1.0, v, .006, 1.0, '#2a2b2f', 3); V.cone(u, Hc - 1.25, v, .2, .26, Q.trim, 12); V.ball(u, Hc - 1.24, v, .07, '#fff6dc');}}
const PAL3 = {
  wear: [{floor: '#c9a77e', fl2: '#a88660', wall: '#efe6d8', shelf: '#8a6a48', trim: '#c9a35a', counter: '#2a2b2f', glow: '#fff3dc'}, {floor: '#d8d8d4', fl2: '#b8b8b4', wall: '#e4e6e8', shelf: '#4a4e54', trim: '#9aa0a8', counter: '#3a3e44', glow: '#eef4ff'}, {floor: '#e6d2bc', fl2: '#c98d5e', wall: '#f2e2d2', shelf: '#b8734a', trim: '#5a3b2a', counter: '#5a3b2a', glow: '#ffe8c8'}],
  bag: [{floor: '#d9c4a8', fl2: '#b89a78', wall: '#f3e9da', shelf: '#8a5a3a', trim: '#c9a35a', counter: '#3a2a20', glow: '#fff1d6'}, {floor: '#2e3440', fl2: '#4a5262', wall: '#dfe3ea', shelf: '#1f2a3a', trim: '#c9ccd0', counter: '#1f2a3a', glow: '#f2f6ff'}, {floor: '#e8e4da', fl2: '#9aa88a', wall: '#e6ebe0', shelf: '#6f7f62', trim: '#d2ab5e', counter: '#4a5640', glow: '#fbf6e6'}],
  jewel: [{floor: '#d9cfc2', fl2: '#b8a898', wall: '#3a2a30', shelf: '#2b2428', trim: '#d8b26a', counter: '#2b2428', glow: '#fff3e0'}, {floor: '#f2efea', fl2: '#d8d2ca', wall: '#f6f3ee', shelf: '#e8e2d8', trim: '#c9a35a', counter: '#ffffff', glow: '#fff8ec'}, {floor: '#e6dfd2', fl2: '#2f4a3a', wall: '#23382e', shelf: '#1d2e26', trim: '#d8b26a', counter: '#1d2e26', glow: '#f4ffe8'}],
  glasses: [{floor: '#e6e6e2', fl2: '#c9ccc8', wall: '#eef0ee', shelf: '#c9ccc8', trim: '#2a2b2f', counter: '#2a2b2f', glow: '#f4f8ff'}, {floor: '#c9a77e', fl2: '#a88660', wall: '#f0ebe2', shelf: '#a07a52', trim: '#3d4a5a', counter: '#5a3b2a', glow: '#fff3dc'}, {floor: '#dfe6ec', fl2: '#9fb4c8', wall: '#e8eff5', shelf: '#3d6a8a', trim: '#f4f4f2', counter: '#2a4a6a', glow: '#eef6ff'}],
  beauty: [{floor: '#f2eeea', fl2: '#e6d8d4', wall: '#f7e7e6', shelf: '#ffffff', trim: '#c27a8a', counter: '#ffffff', glow: '#fff0f0'}, {floor: '#2a2628', fl2: '#4a4246', wall: '#e8e0dc', shelf: '#1d1a1c', trim: '#d8b26a', counter: '#1d1a1c', glow: '#fff4e8'}, {floor: '#eef3ee', fl2: '#cfe0d6', wall: '#e6f2ec', shelf: '#f8fbf8', trim: '#5e8f6c', counter: '#ffffff', glow: '#f2fff6'}],
  home: [{floor: '#d8c3a2', fl2: '#b8a07a', wall: '#efe9df', shelf: '#8a6a48', trim: '#6f8a7a', counter: '#5a4a3a', glow: '#fff3dc'}, {floor: '#ece6dc', fl2: '#d2c8b8', wall: '#f6f3ee', shelf: '#d8ccb8', trim: '#2a2b2f', counter: '#2a2b2f', glow: '#fffaf0'}, {floor: '#c98d5e', fl2: '#a86a3e', wall: '#ece2d2', shelf: '#6b5a3a', trim: '#8a9a6a', counter: '#6b5a3a', glow: '#ffe8c8'}],
};
const SIG = {
  mk: {floor: '#f4f2ee', fl2: '#d8d2c8', wall: '#ffffff', shelf: '#f6f4f0', trim: '#c9a35a', counter: '#f6f4f0', glow: '#fff8ec', fp: 1, lay: 1},   // 白漆 + 抛光金
  tb: {floor: '#f2ece0', fl2: '#2f5a48', wall: '#2f5a48', shelf: '#f4efe6', trim: '#e0673a', counter: '#2f5a48', glow: '#fff6e6', fp: 3, lay: 2},   // 墨绿漆墙 + 珊瑚色 + 棋盘地
  ea: {floor: '#3a3a3c', fl2: '#2a2a2c', wall: '#8e8e8a', shelf: '#1d1d1f', trim: '#1d1d1f', counter: '#1d1d1f', glow: '#f0f0f0', fp: 1, lay: 0},   // 清水混凝土灰 + 黑钢
};
export const SIG_OF = {'Michael Kors': 'mk', 'Tory Burch': 'tb', 'Emporio Armani': 'ea'};
// 服装店分主题（12-23）：女装、男装、运动、童装、设计师，各三套配色 + 自己的一套陈设（陈设只放在地面、墙上高处、吊顶，不占通道）
const WT = {
  '女装': [{floor: '#e8d8cc', fl2: '#d2bcae', wall: '#f6e6e4', shelf: '#f4ece6', trim: '#c9909a', counter: '#f4ece6', glow: '#fff1ea'}, {floor: '#c9a77e', fl2: '#a88660', wall: '#f3ede0', shelf: '#e8dcc8', trim: '#c9a35a', counter: '#f4efe6', glow: '#fff3dc'}, {floor: '#e6e2ea', fl2: '#cac4d2', wall: '#e8e0f0', shelf: '#f2eff6', trim: '#9a80b0', counter: '#f2eff6', glow: '#f6f0ff'}],
  '男装': [{floor: '#6a5040', fl2: '#54402f', wall: '#3a4152', shelf: '#4a3424', trim: '#c9a35a', counter: '#2a2b2f', glow: '#ffe8c4'}, {floor: '#3e4044', fl2: '#303236', wall: '#d8d4cc', shelf: '#2a2b2f', trim: '#8a6a48', counter: '#2a2b2f', glow: '#fff1d6'}, {floor: '#8a6a4a', fl2: '#6e5238', wall: '#40503e', shelf: '#3a2a1e', trim: '#d8b26a', counter: '#3a2a1e', glow: '#ffeccc'}],
  '运动': [{floor: '#4a4e56', fl2: '#3a3d44', wall: '#eef0f2', shelf: '#2a2b2f', trim: '#e8743a', counter: '#2a2b2f', glow: '#f4f8ff'}, {floor: '#c98d5e', fl2: '#a8744a', wall: '#26304a', shelf: '#f4f4f0', trim: '#b8e04a', counter: '#f4f4f0', glow: '#f4f8ff'}, {floor: '#d8dce0', fl2: '#c0c4c8', wall: '#eaf2f6', shelf: '#4a6a8a', trim: '#2a9ac8', counter: '#2a2b2f', glow: '#f0f8ff'}],
  '童装': [{floor: '#f4ecd8', fl2: '#e8dcc0', wall: '#cdebf2', shelf: '#ffffff', trim: '#f0806a', counter: '#f6d06a', glow: '#fff6e6'}, {floor: '#e8f0dc', fl2: '#d4e0c4', wall: '#fde0d0', shelf: '#ffffff', trim: '#5ab0a0', counter: '#9fd8c0', glow: '#fff6e6'}, {floor: '#f2e4ee', fl2: '#e2ccdc', wall: '#fff2b8', shelf: '#ffffff', trim: '#8a80d0', counter: '#c8b8ee', glow: '#fff6e6'}],
  '设计师': [{floor: '#b8b4ac', fl2: '#a09c94', wall: '#d6d2ca', shelf: '#1d1d1f', trim: '#1d1d1f', counter: '#1d1d1f', glow: '#f4f2ec'}, {floor: '#2e2c2a', fl2: '#201f1d', wall: '#b0aca4', shelf: '#8a6a48', trim: '#b5482d', counter: '#8a6a48', glow: '#fff0d8'}, {floor: '#e4e2dc', fl2: '#cfccc4', wall: '#f0eee8', shelf: '#6a6e6a', trim: '#2f5a48', counter: '#2f5a48', glow: '#f8f8f2'}],
};
const TOY_PAL = [{floor: '#2a2438', fl2: '#40365a', wall: '#4a3a6a', shelf: '#f4f0fa', trim: '#ffd23a', counter: '#f4f0fa', glow: '#fff0c8'}, {floor: '#f2eef6', fl2: '#ded6ea', wall: '#e8dcf4', shelf: '#ffffff', trim: '#e86aa0', counter: '#8a6ab0', glow: '#fff2fa'}, {floor: '#dce8f0', fl2: '#c4d6e2', wall: '#c8e4f4', shelf: '#ffffff', trim: '#2a78c8', counter: '#2a78c8', glow: '#f0f8ff'}];
function themeDeco(V, o, Q, kind) {const {hw, D, Hc, r} = o, side = (fn) => {for (const s of [-1, 1]) fn(s, s * (hw - .13));}, y0 = Math.min(2.55, Hc - 1.4), v1 = D - 1.1, n = Math.max(2, Math.floor((v1 - 1.8) / 1.5)), at = i => 1.8 + (i + .5) * (v1 - 1.8) / n;
  const hang = (u, v, drop) => V.cyl(u, Hc - drop, v, .006, drop, '#8a8e92', 3);
  if (kind === '女装') {V.cyl(0, .036, D * .4, Math.min(1.3, hw * .55), .006, Q.trim, 28); V.cyl(0, .037, D * .4, Math.min(1.3, hw * .55) - .14, .006, Q.wall, 28);
    side((s, u) => {for (let i = 0; i < n; i++) {const v = at(i); V.box(u, y0 - .1, v, .03, .5, .5, Q.shelf); V.cylR(u - s * .012, y0 + .4, v, .25, .03, Q.shelf, 0, Math.PI / 2, 0, 16); V.box(u - s * .02, y0 - .05, v, .006, .44, .4, '#dfeaf0'); V.cylR(u - s * .022, y0 + .39, v, .2, .006, '#dfeaf0', 0, Math.PI / 2, 0, 16);}});
    for (const [u, v] of [[-hw * .35, D * .3], [hw * .35, D * .55]]) {hang(u, v, .9); V.torus(u, Hc - .95, v, .28, .012, Q.trim, Math.PI / 2); V.ball(u, Hc - 1.0, v, .13, Q.glow, 1);}}
  else if (kind === '男装') {V.box(0, .036, D * .45, Math.min(hw * 1.3, 3.6), .006, D * .42, '#26304a'); V.box(0, .037, D * .45, Math.min(hw * 1.3, 3.6) - .22, .006, D * .42 - .22, '#323a56');
    side((s, u) => {for (let v = 1.9; v < v1; v += .22) V.box(u, y0 - .15, v, .025, Math.min(1.1, Hc - y0 - .15), .08, Q.shelf); for (let i = 0; i < n; i++) {const v = at(i); V.box(u - s * .03, y0, v, .02, .62, .46, Q.trim); V.box(u - s * .045, y0 + .03, v, .008, .56, .4, '#efe9df'); V.box(u - s * .052, y0 + .08, v, .004, .3, .26, '#3a3d46'); V.ball(u - s * .056, y0 + .45, v, .055, '#3a3d46', 1);}});
    for (const v of [D * .3, D * .62]) {hang(-.5, v, .7); hang(.5, v, .7); V.box(0, Hc - .76, v, 1.3, .06, .14, '#1d1d1f'); V.glowH(-.6, .6, v - .05, v + .05, Hc - .77, '#ffd9a0');}}
  else if (kind === '运动') {for (const u of [-.55, .55]) {V.box(u, .036, D * .5, .5, .006, D - 1.2, '#b8483a'); for (const e of [-.26, .26]) V.box(u + e, .037, D * .5, .03, .006, D - 1.2, '#f4f4f0');}
    side((s, u) => {for (let i = 0; i < n; i++) {const v = at(i); for (let j = 0; j < 3; j++) {V.boxR(u - s * .01 * j, y0 + .18, v - .16 + j * .18, .02, .62, .08, j === 1 ? '#f4f4f0' : Q.trim, 0, .5, 0);}}});
    {const s = -1, u = s * (hw - .2); V.box(u, y0 - .05, D * .4, .04, .7, 1.0, '#f8f8f4'); V.box(u + .03, y0 + .08, D * .4, .01, .28, .36, '#c8402a'); V.torus(u + .24, y0 + .1, D * .4, .2, .018, '#e8603a', Math.PI / 2);}
    for (const [u, v, c] of [[-hw * .4, D * .35, '#e8743a'], [hw * .4, D * .5, '#f4f4f0'], [0, D * .66, '#b8e04a']]) {hang(u, v, .7); V.ball(u, Hc - .84, v, .15, c, 1); V.torus(u, Hc - .84, v, .152, .006, '#2a2b2f', Math.PI / 2);}}
  else if (kind === '童装') {const DOT = ['#f0806a', '#f6c23a', '#5ab0a0', '#6aa8e8', '#c890e0']; for (let i = 0; i < 6; i++) V.cyl((i % 2 ? .28 : -.28), .036 + i * .0004, 1.5 + i * .5, .24, .006, DOT[i % 5], 18);
    side((s, u) => {for (let i = 0; i < n * 2; i++) V.cylR(u, y0 + .1 + (i % 3) * .24, 1.9 + i * (v1 - 2) / (n * 2), .1 + (i % 2) * .07, .02, DOT[(i + (s > 0 ? 2 : 0)) % 5], 0, Math.PI / 2, 0, 16);});
    for (const [u, v] of [[-hw * .45, D * .3], [hw * .45, D * .45], [0, D * .66]]) {for (let j = 0; j < 3; j++) {const du = (j - 1) * .16, c = DOT[(j + Math.round(v)) % 5]; V.ball(u + du, Hc - .62 - (j === 1 ? -.12 : .05), v, .15, c, 1.2); V.cyl(u + du * .5, Hc - 1.3, v, .003, .55, '#8a8e92', 3);}}
    for (let i = 0; i < 4; i++) V.torus(hw * .5, y0 + .55, D - .2, .34 + i * .08, .035, DOT[i], 0);}
  else if (kind === '设计师') {V.box(0, .036, D * .5, .12, .006, D - 1.2, '#1d1d1f');
    side((s, u) => {for (let v = 1.8, i = 0; v < v1; v += .9, i++) V.box(u, .05, v, .012, Hc - .35, .018, Q.fl2);});
    for (let i = 0; i < 7; i++) {const u = -hw + .5 + i * (hw * 2 - 1) / 6; if (Math.abs(u) < .7) continue; const len = .9 + (i % 3) * .35; V.box(u, Hc - .15 - len, D - .7 - (i % 2) * .15, .24, len, .012, i % 2 ? '#1d1d1f' : '#efe9df');}
    hang(0, D * .45, .55); V.torus(0, Hc - 1.05, D * .45, .5, .025, Q.trim, 1.15); V.torus(0, Hc - 1.05, D * .45, .36, .02, '#d8d4cc', -.7);}
  else if (kind === '潮玩') {const C = ['#8a6ab0', '#e87a8a', '#5a9ad8', '#f6c23a']; side((s, u) => {for (let i = 0; i < n * 3; i++) {const v = 1.85 + i * (v1 - 2) / (n * 3), j = (i + (s > 0 ? 1 : 0)) % 4; V.box(u - s * .06, y0 + (i % 2) * .34, v, .18, .28, .28, C[j]); V.box(u - s * .16, y0 + (i % 2) * .34 + .1, v, .006, .1, .1, '#ffffff');}});
    for (const [u, v] of [[-hw * .4, D * .35], [hw * .4, D * .55]]) {hang(u, v, .6); V.ball(u, Hc - .88, v, .28, '#f4f0fa', 1); V.ball(u, Hc - .58, v, .17, '#f4f0fa', 1); for (const e of [-1, 1]) {V.ball(u + e * .13, Hc - .45, v, .07, '#f4f0fa', 1); V.ball(u + e * .08, Hc - .56, v - .15, .025, '#2a2b2f', 1);}}}}
export const SHOP2 = {
  // 通用：按业态摆店（服装、皮具、美妆、珠宝、眼镜、生活馆）。o.look = {lay 布局 0~2, pal 配色 0~2}（mall_core.js 排，同业态相邻不重样）；
  // o.goods = 这家店菜单上的商品（mall_menus.js），店里摆的就是它们（款式、颜色对得上）。o.room / o.mirror 回传试衣间、镜子的位置给 mall_play.js
  *gen(o) {const {V, hw, D, Hc, r} = o, cat = o.cat, F = () => V.frame(Object.assign({y0: o.y0}, o.w)); F();
    const ISL = Math.max(o.hw * .4, 1.75);   // 中岛两张台子之间至少留 1.3 米给门进来（窄店原来两张台子连成一排把门堵了）
    const sig = o.look && o.look.sig, lay = o.look ? o.look.lay : 0, pl = o.look ? o.look.pal : 0, isW = cat === 'wear', TK = sig ? null : isW && WT[o.type] ? o.type : cat === 'toy' ? '潮玩' : null, Q = sig ? SIG[sig] : TK === '潮玩' ? TOY_PAL[pl] : TK ? WT[TK][pl] : (PAL3[cat] || PAL3.home)[pl], MS = o.type === '童装' ? .68 : 1;
    const GM = (o.goods || []).map(g => g.m).filter(m => m && ITEM[m.t]), its = ITEMS_OF[cat] || ['vase'], md = (i, n) => ((Math.floor(i) % n) + n) % n;
    const gar = GM.filter(m => m.t === 'garment'), gm = i => gar.length ? gar[md(i, gar.length)] : {t: 'garment', k: 'shirt', c: '#d9c4a8'};
    const sm = GM.filter(m => m.t !== 'garment'), it = i => sm.length ? ((V2, u, y, v, rr) => {const m = sm[md(i, sm.length)]; ITEM[m.t](V2, u, y, v, rr, m);}) : ITEM[its[md(i, its.length)]];
    const sc = cat === 'glasses' ? .8 : cat === 'home' ? 1.1 : cat === 'bag' ? .85 : .9;
    const put = (i, u, y, v, s = sc) => {V.pivot([u, y, v, s]); it(i)(V, u, y, v, r); V.pivot(null);};
    const fold = (u, y, v, c) => {for (let j = 0; j < 3; j++) V.box(u, y + j * .045, v, .3, .045, .26, j === 1 ? shadeC(c, .12) : c);};
    const hang = (u, y, v, i, side) => ITEM.garment(V, u, y, v, r, gm(i), side);
    // ---- 地面（三种花样：顺纹木地板、大方砖、水磨石点点）、后墙、吊顶灯带 ----
    V.box(0, 0, D / 2, hw * 2 - .1, .035, D - .1, Q.floor);
    const fp = sig ? SIG[sig].fp : o.look ? o.look.pal : 0;
    if (fp === 3) {for (let u = -hw + .3, i = 0; u < hw - .1; u += .6, i++) for (let v = .35, j = 0; v < D - .1; v += .6, j++) if ((i + j) % 2) V.box(u, .035, v, .6, .004, .6, Q.fl2);}   // 棋盘格
    else if (fp === 0) for (let u = -hw + .3; u < hw; u += .3) V.box(u, .035, D / 2, .012, .004, D - .1, Q.fl2);
    else if (fp === 1) {for (let u = -hw + 1.2; u < hw; u += 1.2) V.box(u, .035, D / 2, .015, .004, D - .1, Q.fl2); for (let v = 1.2; v < D; v += 1.2) V.box(0, .035, v, hw * 2 - .1, .004, .015, Q.fl2);}
    else for (let i = 0; i < hw * D * 1.6; i++) V.box((r() - .5) * (hw * 2 - .3), .035, .15 + r() * (D - .3), .05 + r() * .05, .004, .04 + r() * .04, pick(r, [Q.fl2, shadeC(Q.floor, -.12), shadeC(Q.floor, .2)]));
    if (lay === 2) {V.box(0, 0, D * .5, hw * 1.3, .046, D * .45, Q.fl2); V.box(0, 0, D * .5, hw * 1.3 - .2, .05, D * .45 - .2, shadeC(Q.floor, .1));}
    V.box(0, 0, D - .12, hw * 2 - .1, Hc - .1, .06, Q.wall); V.box(0, Hc - .5, D - .16, hw * 2 - .1, .04, .04, Q.trim);
    if (lay === 1) for (let u = -hw + 1; u <= hw - 1; u += 2.2) V.glowH(u - .7, u + .7, D * .2, D * .8, Hc - .08, Q.glow);
    else if (lay === 2) for (let v = 1.4; v < D - .8; v += 1.6) V.glowH(-hw + .6, hw - .6, v - .12, v + .12, Hc - .08, Q.glow);
    else for (let v = 1.5; v < D - .8; v += 2) for (let u = -hw + 1.2; u <= hw - 1.2; u += 2) {V.cyl(u, Hc - .1, v, .16, .04, Q.glow, 10); }
    yield; F();
    // ---- 后墙 ----
    const bw = hw * 2 - 1.2, BV = D - .4;
    if (lay === 0) {
      if (isW) {for (const s of [-1, 1]) {const cu = s * (bw / 4 + .3), rl = bw / 2 - .8; if (rl < .5) continue; V.cylR(cu, 1.75, BV, .015, rl, Q.trim, 0, Math.PI / 2, 0, 6); for (const e of [-1, 1]) V.box(cu + e * rl / 2, .02, BV, .03, 1.75, .03, Q.trim);
          for (let x = -rl / 2 + .12, i = 0; x < rl / 2 - .05; x += .16, i++) {if (i && i % 18 === 0) {yield; F();} hang(cu + x, 1.78, BV, i + (s > 0 ? 3 : 0), true);}}
        V.glowV(-.5, .5, .5, 2.6, D - .2, Q.glow); V.pivot([0, .02, D - .7, MS]); ITEM.mann(V, 0, .02, D - .7, r); V.pivot(null); o.blk(0, BV, bw, .8);}
      else if (cat === 'jewel') {const cw = 1.2; for (let u = -hw + .9, ni = 0; u <= hw - .9; u += cw + .15, ni++) {if (ni) {yield; F();} V.box(u, 0, D - .25, cw + .15, .9, .4, Q.shelf);
          for (let k = 0; k < 3; k++) {const y = 1.05 + k * .6; V.glowV(u - cw / 2, u + cw / 2, y, y + .52, D - .1, Q.glow); V.box(u, y - .03, D - .25, cw, .03, .36, Q.trim); put(ni * 3 + k, u, y, D - .3, 1);}
          for (const s of [-1, 1]) V.box(u + s * (cw / 2 + .04), .9, D - .25, .07, 1.9, .4, Q.shelf);}
        o.blk(0, D - .25, hw * 2, .45);}
      else {const rows = cat === 'home' ? 3 : 4, gap = cat === 'home' || cat === 'bag' ? .55 : .42; V.box(0, 0, D - .32, bw, .7, .4, Q.shelf);
        for (let k = 0; k < rows; k++) {const y = .85 + k * gap; V.box(0, y - .03, D - .32, bw, .03, .36, '#f4f4f2'); V.glowV(-bw / 2, bw / 2, y, y + gap - .08, D - .17, Q.glow);
          const step = cat === 'glasses' ? .32 : cat === 'home' || cat === 'bag' ? .55 : .26; for (let u = -bw / 2 + step / 2, i = 0; u < bw / 2; u += step, i++) put(i + k * 2, u, y, D - .36);
          yield; F();}
        o.blk(0, D - .32, bw, .45);}}
    else if (lay === 1) {   // 一格一格的发光展位，格间立柱
      const n = Math.max(1, Math.floor(bw / 1.15)), cw = bw / n;
      for (let j = 0; j < n; j++) {const u = -bw / 2 + cw * (j + .5); V.glowV(u - cw / 2 + .06, u + cw / 2 - .06, .3, 2.6, D - .16, Q.glow); V.box(u - cw / 2, 0, D - .3, .08, 2.8, .36, Q.shelf);
        if (isW) {hang(u, 2.2, D - .45, j, false); V.box(u, .9, D - .36, cw - .2, .03, .32, Q.shelf); fold(u - .18, .93, D - .36, gm(j + 1).c); fold(u + .18, .93, D - .36, gm(j + 2).c); V.box(u, 0, D - .36, cw - .2, .5, .34, Q.shelf);}
        else for (let k = 0; k < 3; k++) {const y = .7 + k * .62; V.box(u, y - .03, D - .34, cw - .14, .03, .3, Q.trim); put(j * 3 + k, u - .16, y, D - .38); if (cw > .9) put(j * 3 + k + 1, u + .2, y, D - .38);}
        if (j % 2) {yield; F();}}
      V.box(bw / 2, 0, D - .3, .08, 2.8, .36, Q.shelf); V.box(0, 2.8, D - .3, bw + .1, .1, .4, Q.shelf); o.blk(0, D - .35, bw, .5);}
    else {   // 方格柜：四层开放格，每格一样东西（服装：叠好的一摞；最上一排正挂）
      const cols = Math.max(2, Math.floor(bw / .62)), cw = bw / cols, rowsN = isW ? 3 : 4;
      V.box(0, 0, D - .32, bw + .06, .12, .44, Q.shelf);
      for (let k = 0; k <= rowsN; k++) V.box(0, .12 + k * .5, D - .32, bw + .06, .03, .42, Q.shelf);
      for (let j = 0; j <= cols; j++) V.box(-bw / 2 + j * cw, .12, D - .32, .03, rowsN * .5, .42, Q.shelf);
      V.glowV(-bw / 2, bw / 2, .14, .12 + rowsN * .5, D - .12, Q.glow);
      for (let k = 0; k < rowsN; k++) {for (let j = 0; j < cols; j++) {const u = -bw / 2 + cw * (j + .5), y = .15 + k * .5; if (isW) fold(u, y, D - .32, gm(j + k).c); else put(j + k * 3, u, y, D - .34, sc * .9);} yield; F();}
      if (isW) for (let j = 0; j < cols; j += 2) hang(-bw / 2 + cw * (j + .5) + cw / 2, 2.95, D - .5, j, false);
      o.blk(0, D - .32, bw, .5);}
    yield; F();
    // ---- 两侧墙（服装店试衣间那一侧的挂衣杆停在试衣间前面） ----
    o.mirror = null; const hasRoom = isW && hw > 2.6 && D > 4, RS = lay === 1 ? 1 : -1, RN = lay === 2 ? 1 : 2, RV = D - 1.9 - (RN - 1) * 1.3 - .7;
    if (hw > 1.5) for (const s of [-1, 1]) {const v0 = 1.7, v1 = hasRoom && s === RS ? RV - .2 : D - 1.0; if (v1 - v0 < 1.2) break; const vm = (v0 + v1) / 2, L2 = v1 - v0;
      V.box(s * (hw - .08), 0, vm, .06, Hc - .2, L2 + .4, Q.wall);
      if (lay === 1 && s < 0) {   // 左墙：落地镜 + 长凳（服装），别的业态一面发光墙 + 一条浮板
        V.box(s * (hw - .13), .1, vm, .04, 2.2, Math.min(2.4, L2 * .6), '#d8e2e8'); V.box(s * (hw - .12), .08, vm, .06, 2.26, Math.min(2.4, L2 * .6) + .08, Q.trim); o.mirror = [s * (hw - 1.6), vm];
        if (!isW) {V.box(s * (hw - .3), 1.3, vm + Math.min(2.4, L2 * .6) / 2 + .7, .4, .04, 1.2, Q.trim); put(1, s * (hw - .3), 1.34, vm + Math.min(2.4, L2 * .6) / 2 + .5);}
        V.box(s * (hw - .55), 0, vm, .4, .42, 1.2, Q.shelf); o.blk(s * (hw - .5), vm, .5, 1.3); continue;}
      if (lay === 2) {   // 矮柜 + 上面一排小画框
        V.box(s * (hw - .32), 0, vm, .5, .85, L2, Q.shelf); V.box(s * (hw - .32), .85, vm, .54, .03, L2 + .04, Q.trim);
        for (let v = v0 + .4, i = 0; v < v1 - .3; v += .7, i++) {if (isW) fold(s * (hw - .32), .88, v, gm(i).c); else put(i * 2 + (s > 0 ? 1 : 0), s * (hw - .32), .88, v);}
        for (let v = v0 + .6; v < v1 - .4; v += 1.3) {V.box(s * (hw - .13), 1.5, v, .03, .7, .55, Q.trim); V.box(s * (hw - .15), 1.55, v, .02, .6, .45, pick(r, ['#e8d8c0', '#c9d6d0', '#d8c0c8', '#c0c8d8']));}
        o.blk(s * (hw - .32), vm, .55, L2); yield; F(); continue;}
      if (isW) {const ru = s * (hw - .38); V.box(ru, 1.72, vm, .03, .03, L2, Q.trim); for (const e of [v0, v1]) V.box(ru, 0, e, .03, 1.75, .03, Q.trim);
        for (let v = v0 + .14, i = 0; v < v1 - .1; v += .17, i++) {if (i && i % 18 === 0) {yield; F();} hang(ru, 1.75, v, i + (s > 0 ? 2 : 0), false);}
        o.blk(ru, vm, .6, L2);}
      else {const su = s * (hw - .32), dv = cat === 'home' ? .6 : cat === 'bag' ? .5 : cat === 'jewel' ? .45 : .34;
        V.box(su, 0, vm, .5, .62, L2, Q.shelf); V.box(su, 2.32, vm, .5, .06, L2, Q.trim);
        for (let k = 0; k < 3; k++) {const y = .8 + k * .52; V.box(su, y - .03, vm, .46, .03, L2, '#f4f4f2'); V.box(s * (hw - .1), y + .02, vm, .02, .4, L2, Q.glow);
          for (let v = v0 + .25, i = 0; v < v1 - .15; v += dv, i++) put(i + k * 2 + (s > 0 ? 1 : 0), su, y, v);
          yield; F();}
        o.blk(su, vm, .55, L2);}}
    yield; F();
    // ---- 中间 ----
    const tv = Math.min(D * .5, D - 2.2);
    if (lay === 1 && D > 4.5 && hw > 1.8) {   // 中间一条长台（顺着进深）
      const v0 = 1.9, v1 = Math.max(v0 + 1.5, D - 2.2), vm = (v0 + v1) / 2, L2 = v1 - v0, tw = cat === 'jewel' || cat === 'beauty' ? .9 : 1.1, th = cat === 'jewel' ? .95 : .82;
      V.box(0, 0, vm, tw, th, L2, cat === 'jewel' ? Q.counter : Q.shelf); V.box(0, th, vm, tw + .06, .03, L2 + .06, Q.trim); if (cat === 'jewel') V.glowH(-tw / 2 + .05, tw / 2 - .05, v0 + .1, v1 - .1, th - .02, Q.glow);
      for (let v = v0 + .35, i = 0; v < v1 - .2; v += isW ? .6 : .45, i++) {if (isW) fold(-.22 + (i % 2) * .44, th + .03, v, gm(i).c); else put(i, (i % 2 ? .2 : -.2), th + .03, v);}
      if (cat === 'jewel' || cat === 'beauty') for (const s of [-1, 1]) for (let v = v0 + .5; v < v1; v += 1.3) V.cyl(s * (tw / 2 + .45), 0, v, .18, .5, Q.trim, 12);
      if (isW) for (const s of [-1, 1]) {V.pivot([s * 1.0, 0, v0 - .4, MS]); ITEM.mann(V, s * 1.0, 0, v0 - .4, r); V.pivot(null); o.blk(s * 1.0, v0 - .4, .5, .5);}
      o.blk(0, vm, tw + .2, L2 + .2);}
    else if (lay === 2 && hw > 1.8) {   // 圆台：服装是圆形挂衣架，别的业态高低几个圆展台
      const spots = hw > 3.5 ? [[-hw * .42, tv], [hw * .42, tv]] : [[0, tv]]; if (D > 8 && hw > 2.5) spots.push([0, D * .72]);
      for (const [u, v] of spots) {
        if (isW) {V.cyl(u, 0, v, .06, 1.4, Q.trim, 8); V.torus(u, 1.4, v, .55, .015, Q.trim, Math.PI / 2); V.cyl(u, 0, v, .35, .03, Q.trim, 14);
          for (let a = 0, i = 0; a < 6.28; a += .55, i++) ITEM.garment(V, u + Math.sin(a) * .55, 1.45, v + Math.cos(a) * .55, r, gm(i), false);   // 一圈正挂
          o.blk(u, v, 1.4, 1.4);}
        else {for (const [du, dv, h, rr] of [[0, 0, .9, .42], [.55, .35, .6, .3], [-.5, .4, .45, .28]]) {V.cyl(u + du, 0, v + dv, rr, h, Q.shelf, 18); V.cyl(u + du, h, v + dv, rr + .02, .03, Q.trim, 18); put(md(u * 7 + du * 13, 9), u + du, h + .03, v + dv);}
          o.blk(u, v + .2, 1.5, 1.3);}
        yield; F();}}
    else if (isW) {for (const u of [-ISL, ISL]) if (Math.abs(u) > .8 && ISL + .85 < hw) {V.box(u, 0, tv, 1.5, .78, .8, Q.shelf); V.box(u, .78, tv, 1.54, .03, .84, '#efe6d8');
        for (let i = 0; i < 4; i++) fold(u - .54 + i * .36, .81, tv, gm(i + (u > 0 ? 2 : 0)).c); o.blk(u, tv, 1.6, .9);}
      for (const s of [-1, 1]) {const u = s * (hw - .8); if (hw > 2.5) {V.pivot([u, 0, 1.4, MS]); ITEM.mann(V, u, 0, 1.4, r); V.pivot(null); o.blk(u, 1.4, .5, .5);}}}
    else if (cat === 'beauty') {for (const u of [-ISL, ISL]) if (Math.abs(u) > .8 && ISL + .85 < hw) {V.box(u, 0, tv, 1.6, .9, .9, Q.counter); V.box(u, .9, tv, 1.64, .03, .94, Q.trim); V.glowV(u - .7, u + .7, .2, .85, tv - .46, Q.glow);
        for (let i = 0; i < 5; i++) put(i + (u > 0 ? 2 : 0), u - .6 + i * .3, .93, tv, 1.2);
        for (const s of [-1, 1]) {V.box(u + s * .5, .93, tv + .2, .3, .4, .02, '#e8eef0'); V.cyl(u + s * .5, 0, tv - .75, .17, .62, Q.trim, 12);} o.blk(u, tv, 1.7, 1.0);}}
    else if (cat === 'glasses') {for (const u of [-ISL, ISL]) if (Math.abs(u) > .8 && ISL + .85 < hw) {V.box(u, 0, tv, 1.4, .8, .7, Q.counter); V.box(u, .8, tv, 1.44, .03, .74, '#f4f4f2');
        for (let i = 0; i < 4; i++) put(i + (u > 0 ? 1 : 0), u - .5 + i * .33, .83, tv); V.box(u, .83, tv + .25, .36, .5, .03, '#d8e2e8'); o.blk(u, tv, 1.5, .8);}}
    else if (cat === 'jewel') {for (const v of [2.2, Math.min(4.0, D - 2.2)]) for (const u of [-hw * .5, hw * .5]) if (Math.abs(u) > 1 && v > 1.5) {if (u > 0) {yield; F();}
        V.box(u, 0, v, 1.8, .9, .6, Q.counter); V.box(u, .9, v, 1.84, .03, .64, Q.trim); V.glowH(u - .85, u + .85, v - .25, v + .25, .88, Q.glow);
        for (let i = 0; i < 4; i++) put(i + (v > 3 ? 2 : 0), u - .66 + i * .44, .91, v, 1); for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) V.box(u + du * .9, .9, v + dv * .3, .02, .3, .02, Q.trim);
        for (const s of [-.4, .4]) V.cyl(u + s, 0, v - .7, .18, .46, '#8a3a40', 12); o.blk(u, v, 1.9, .7);}}
    else {for (const u of [-ISL, ISL]) if (Math.abs(u) > .8 && ISL + .85 < hw) {V.box(u, 0, tv, 1.6, .74, .9, Q.shelf); V.box(u, .74, tv, 1.64, .04, .94, Q.trim);
        for (let i = 0; i < 3; i++) put(i + (u > 0 ? 3 : 0), u - .5 + i * .5, .78, tv, sc * 1.2); o.blk(u, tv, 1.7, 1.0);}
      if (hw > 3 && cat === 'home') {const su = -hw + 1.3; V.box(su, 0, D - 1.6, 1.8, .42, .8, Q.trim); V.box(su, .42, D - 1.25, 1.8, .4, .14, Q.trim); o.blk(su, D - 1.6, 1.9, .9);}
      if (cat === 'bag') for (const s of [-1, 1]) if (hw > 2.5) {const u = s * (hw - .9); V.box(u, 0, 1.5, .5, .42, 1.0, Q.shelf); V.box(u, .42, 1.5, .52, .06, 1.02, Q.trim); o.blk(u, 1.5, .6, 1.1);}}   // 试鞋凳
    yield; F();
    // ---- 服装：试衣间（布局 0 后左、1 后右、2 左墙中段），帘子 + 镜子 ----
    o.room = null;
    if (hasRoom) {const fu = RS * (hw - 1.0);
      for (let i = 0; i < RN; i++) {const v = D - 1.9 - i * 1.3;
        V.box(fu + .55, 0, v, .05, 2.3, 1.2, Q.shelf); V.box(fu - .55, 0, v, .05, 2.3, 1.2, Q.shelf); V.box(fu, 2.3, v, 1.15, .05, 1.25, Q.shelf);
        V.box(fu, .1, v - .6, 1.0, 2.1, .03, i ? shadeC(Q.trim, .3) : '#e8dcc8'); V.cylR(fu, 2.22, v - .6, .012, 1.1, Q.trim, 0, Math.PI / 2, 0, 6); o.blk(fu, v, 1.2, 1.3);}
      o.room = [fu, D - 1.9 - .95];}
    // ---- 招牌店的记号：MK 顶上一串金环，TB 圆地毯 + 珊瑚色漆柜，EA 中间一条黑色 T 台三个模特 ----
    if (sig === 'mk') {for (let v = 2; v < D - .8; v += 2.4) V.torus(0, Hc - .45, v, .75, .03, Q.trim, Math.PI / 2); V.box(0, Hc - .7, D - .14, hw * 2 - .2, .06, .04, Q.trim);}
    if (sig === 'tb') {V.cyl(0, .036, Math.min(2.6, D * .35), 1.1, .01, Q.trim, 24); V.cyl(0, .037, Math.min(2.6, D * .35), .9, .01, '#f4efe6', 24);}
    if (sig === 'ea' && hw > 2.4 && D > 5) {const v0 = 1.9, v1 = D - 1.6; V.box(0, 0, (v0 + v1) / 2, .9, .18, v1 - v0, '#1d1d1f'); V.glowH(-.42, .42, v0 + .1, v1 - .1, .185, '#3a3a3c');
      for (let i = 0; i < 3; i++) {const v = v0 + .6 + i * (v1 - v0 - 1.2) / 2; V.pivot([0, .18, v, 1]); ITEM.mann(V, 0, .18, v, r); V.pivot(null);} o.blk(0, (v0 + v1) / 2, 1.0, v1 - v0);}
    yield; F();
    if (TK) {themeDeco(V, o, Q, TK); yield; F();}
    // ---- 收银台 + 招牌字 + 绿植 ----
    const cu = lay === 1 ? -hw + 1.1 : hw - 1.1; V.box(cu, 0, 1.1, 1.2, 1.0, .5, Q.counter); V.box(cu, 1.0, 1.1, 1.24, .03, .54, Q.trim); V.box(cu - .3, 1.03, 1.1, .26, .16, .2, '#2a2b2f');
    if (hw > 2.4) o.plant(-Math.sign(cu) * (hw - .5), 1.0);
    o.blk(cu, 1.1, 1.3, .6); o.staff.push([cu, 1.6]); if (D > 4) o.staff.push([0, D * .5 - 1]); o.guest.push([-hw * .4, tv - .8]); if (r() < .6) o.guest.push([hw * .4, tv - .8]);
    yield; F(); o.neon(o.name, 0, Math.min(3.0, Hc - .45), D - .18, Math.min(2.4, hw * 1.2), lay === 1 ? '#ffffff' : '#fff2dc');},
  // ======== B1（生图建模 12-23）：吃喝店（甜品、烘焙、咖啡、果汁、茶、餐室、面馆）一个生成器，按名字分小类；同小类三套配色 × 三种座位 ========
  // 小类定后墙和吧台上摆什么；o.look.lay：0 方桌双人座 + 窗边高桌，1 圆桌三凳，2 中间长桌 + 一侧卡座；o.look.pal 选配色
  *eat(o) {const {V, hw, D, Hc, r} = o, F = () => V.frame(Object.assign({y0: o.y0}, o.w)); F();
    const sk = subOf(o), lay = o.look ? o.look.lay : 0, pal = o.look ? o.look.pal : 0, Q = PALF[sk][pal], GM = goodsM(o), md = (i, n) => ((Math.floor(i) % n) + n) % n;
    const put = (i, u, y, v, s = 1) => {const m = GM.length ? GM[md(i, GM.length)] : null; V.pivot([u, y, v, s]); if (m) ITEM[m.t](V, u, y, v, r, m); else ITEM[{dessert: 'cake', bakery: 'bread', coffee: 'drink', juice: 'drink', tea: 'drink', diner: 'dish', noodle: 'dish'}[sk]](V, u, y, v, r); V.pivot(null);};
    room(o, Q, pal); yield; F();
    // ---- 后墙：每个小类一样「招牌墙」 ----
    const bw = hw * 2 - .5, BV = D - .2;
    if (sk === 'coffee') {V.box(0, 0, BV, bw, Hc - .3, .06, Q.wall); for (let k = 0; k < 3; k++) {const y = 1.55 + k * .42; V.box(0, y, BV - .12, bw * .8, .03, .24, Q.wood); for (let u = -bw * .38; u < bw * .38; u += .3) {V.cyl(u, y + .03, BV - .12, .07, .2, k % 2 ? '#c9a37a' : '#2a2b2f', 8); V.box(u, y + .12, BV - .2, .06, .05, .002, '#f4f1ea');}}
      V.glowV(-bw * .4, bw * .4, 1.5, 2.85, BV - .03, Q.glow);}
    else if (sk === 'juice') {V.box(0, 0, BV, bw, Hc - .3, .06, Q.wall); const cols = Math.max(2, Math.floor(bw / .7)); for (let j = 0; j < cols; j++) for (let k = 0; k < 3; k++) {const u = -bw / 2 + (j + .5) * bw / cols, y = 1.3 + k * .5;
        V.box(u, y, BV - .2, bw / cols - .06, .36, .34, '#c9a37a'); for (let i = 0; i < 3; i++) V.ball(u - .14 + i * .14, y + .32, BV - .2, .08, ['#ff9a2a', '#f2687a', '#7cc242', '#ffd24a', '#c84a7a'][(j + k + i) % 5]);}}
    else if (sk === 'tea') {V.box(0, 0, BV, bw, Hc - .3, .06, Q.wall); const cols = Math.max(3, Math.floor(bw / .45)); for (let k = 0; k < 4; k++) {const y = 1.3 + k * .4; V.box(0, y, BV - .14, bw * .9, .025, .26, Q.wood);
        for (let j = 0; j < cols; j++) {const u = -bw * .45 + (j + .5) * bw * .9 / cols; V.cyl(u, y + .025, BV - .14, .075, .24, (j + k) % 3 ? Q.accent : '#f4f1ea', 10); V.cyl(u, y + .265, BV - .14, .077, .03, '#2a2b2f', 10);}}}
    else if (sk === 'bakery') {V.box(0, 0, BV, bw, Hc - .3, .06, Q.wall); for (let k = 0; k < 4; k++) {const y = .95 + k * .45; V.box(0, y, BV - .22, bw * .9, .03, .42, Q.wood); for (let u = -bw * .42, i = 0; u < bw * .42; u += .45, i++) ITEM.bread(V, u, y + .03, BV - .22, r, {k: (i + k) % 4});}
      for (let u = -bw * .45; u <= bw * .45 + .01; u += bw * .3) V.box(u, 0, BV - .22, .05, 2.8, .44, Q.wood);}
    else if (sk === 'dessert') {V.box(0, 0, BV, bw, Hc - .3, .06, Q.wall); const n = Math.max(2, Math.floor(bw / 1.1)); for (let j = 0; j < n; j++) {const u = -bw / 2 + (j + .5) * bw / n; V.glowV(u - .38, u + .38, 1.4, 2.4, BV - .04, Q.glow); V.box(u, 1.4, BV - .15, .8, .03, .22, Q.trim); put(j, u, 1.43, BV - .16, 1.4);}}
    else {// 餐室、面馆：明档厨房（不锈钢灶台、汤锅、抽油烟罩、出餐台）
      V.box(0, 0, BV, bw, Hc - .3, .06, sk === 'noodle' ? '#f4f2ec' : Q.wall);
      V.box(0, 0, BV - .45, bw, .9, .6, '#c9ccd0'); V.box(0, .9, BV - .45, bw + .02, .04, .62, '#e8eaec');
      for (let u = -bw / 2 + .6, i = 0; u < bw / 2 - .4; u += 1.0, i++) {if (i % 2) {V.cyl(u, .94, BV - .45, .22, .32, '#b8bcc0', 12); V.cyl(u, 1.26, BV - .45, .2, .02, sk === 'noodle' ? '#e8d8b0' : '#c8643c', 12); V.cylR(u + .2, 1.2, BV - .45, .012, .3, '#8a6a48', 0, .5, 0, 4);}
        else {V.cyl(u, .94, BV - .45, .16, .04, '#2a2b2f', 10); V.cyl(u, .98, BV - .45, .14, .1, '#3a3d40', 10); V.cylR(u + .22, 1.03, BV - .45, .015, .22, '#8a8e92', 0, Math.PI / 2, 0, 4);}}
      V.box(0, 2.1, BV - .5, bw, .5, .7, '#b8bcc0'); V.glowH(-bw / 2 + .2, bw / 2 - .2, BV - .8, BV - .2, 2.09, '#fff6e6');
      yield* kitchenWall(V, -bw / 2 + .05, bw / 2 - .05, .94, 2.1, BV - .03, BV - .86, 2.06, {band: sk === 'noodle' ? '#c8102e' : '#2f6bc8', F});}
    yield; F();
    // ---- 吧台（点单 / 出餐）：lay 0 居中、1 偏左、2 偏右 ----
    const bl = Math.min(hw * 2 - 1.4, 5.4), bu = lay === 1 ? -hw + .7 + bl / 2 : lay === 2 ? hw - .7 - bl / 2 : 0, bv = D - 1.7, eatIn = sk === 'diner' || sk === 'noodle';
    V.box(bu, 0, bv, bl, 1.0, .65, Q.counter); V.box(bu, 1.0, bv, bl + .06, .04, .71, Q.trim); V.glowV(bu - bl / 2, bu + bl / 2, .1, .16, bv - .34, Q.glow); o.blk(bu, bv, bl, .7);
    for (let i = 0; i < 3; i++) {const mu = bu + (i - 1) * Math.min(1.5, bl / 3); V.box(mu, 2.0, BV - .1, Math.min(1.3, bl / 3 - .1), .8, .04, '#1d1d1f'); o.menu(i, mu, 2.4, BV - .13, Math.min(1.2, bl / 3 - .2), .7);}
    const T1 = 1.04, x0 = bu - bl / 2;
    V.box(x0 + .35, T1, bv, .34, .24, .3, '#1d1d1f'); V.glowV(x0 + .22, x0 + .48, T1 + .1, T1 + .22, bv - .16, '#9fd8ff');   // 收银机
    if (sk === 'dessert' || sk === 'bakery') {const cl = bl - 1.0, cu = bu + .4;   // 玻璃点心柜：亮灯，两层摆菜单上的东西
      for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) V.box(cu + du * cl / 2, T1, bv - .05 + dv * .27, .025, .5, .025, Q.trim); V.box(cu, T1 + .25, bv - .05, cl, .015, .5, '#e8eef0'); V.glowH(cu - cl / 2 + .05, cu + cl / 2 - .05, bv - .3, bv + .2, T1 + .02, Q.glow);
      for (let k = 0; k < 2; k++) for (let u = cu - cl / 2 + .25, i = 0; u < cu + cl / 2 - .1; u += .42, i++) put(i + k * 3, u, T1 + .03 + k * .26, bv - .05 + (k ? .12 : -.12), .9);
      V.box(cu, T1 + .5, bv - .05, cl, .02, .55, '#dfe8ec');}
    else if (sk === 'coffee') {const u1 = bu + .3; V.box(u1, T1, bv + .1, .9, .45, .5, '#c9ccd0'); V.box(u1, T1 + .45, bv + .1, .94, .05, .54, '#2a2b2f'); for (const e of [-.25, .25]) {V.cyl(u1 + e, T1 + .14, bv - .17, .03, .1, '#8a8e92', 6); V.cyl(u1 + e, T1, bv - .2, .04, .06, '#f8f6f2', 8);}
      V.cyl(u1 + .8, T1, bv + .1, .1, .3, '#2a2b2f', 10); V.cone(u1 + .8, T1 + .3, bv + .1, .12, .18, '#c9ccd0', 10); for (let j = 0; j < 4; j++) V.cyl(u1 - .9, T1 + j * .06, bv + .1, .05, .06, '#f8f6f2', 10);
      for (let i = 0; i < 3; i++) put(i, bu + bl / 2 - .4 - i * .32, T1, bv - .15, .9);}
    else if (sk === 'juice') {for (let i = 0; i < 3; i++) {const u = bu - .2 + i * .55; V.cyl(u, T1, bv + .1, .1, .2, '#e8eaec', 10); V.cyl(u, T1 + .2, bv + .1, .08, .22, '#dff0f4', 10); V.cyl(u, T1 + .21, bv + .1, .07, .12, ['#ff9a2a', '#7cc242', '#f2687a'][i], 10);}
      for (let i = 0; i < 3; i++) {V.box(bu + bl / 2 - .45 - i * .4, T1, bv - .12, .34, .1, .26, '#c9a37a'); for (let j = 0; j < 3; j++) V.ball(bu + bl / 2 - .55 - i * .4 + j * .1, T1 + .14, bv - .12, .05, ['#ff9a2a', '#ffd24a', '#7cc242'][i]);}}
    else if (sk === 'tea') {for (let i = 0; i < 3; i++) {const u = bu + .1 + i * .4; V.cyl(u, T1, bv + .1, .12, .4, '#d6d9dc', 12); V.cyl(u, T1 + .4, bv + .1, .13, .03, '#2a2b2f', 12);} V.box(bu + bl / 2 - .5, T1, bv, .3, .42, .3, '#e8e8e8');
      for (let i = 0; i < 3; i++) put(i, bu - .6 - i * .32, T1, bv - .15, .9);}
    else {for (let i = 0; i < 4; i++) {const u = bu - bl / 2 + 1.0 + i * (bl - 1.4) / 3; put(i, u, T1, bv - .12, 1.1);}   // 出餐台上排着几份菜
      if (eatIn) for (let u = bu - bl / 2 + .5; u < bu + bl / 2 - .3; u += .62) {V.cyl(u, 0, bv - .7, .17, .72, Q.wood, 10); V.cyl(u, .72, bv - .7, .2, .05, Q.accent, 10);}}   // 吧台凳
    yield; F();
    // ---- 座位区（门口到吧台之间） ----
    const v0 = 1.5, v1 = bv - (eatIn ? 1.4 : 1.1), area = [-hw + .7, hw - .7];
    const CHS = ['wood', 'bistro', 'tub'][(pal + lay + o.name.length) % 3];   // 每家店一种椅子
    const hasQ = !eatIn && (o.name.charCodeAt(0) + o.name.length) % 2 === 0, qu = x0 + .5, inQ = (u, v, r = 1.4) => hasQ && Math.abs(u - qu) < r && v > bv - 3.0;   // 排队那一列别摆桌子
    const table = (u, v, round, n, i) => {if (round) {V.cyl(u, 0, v, .04, .74, '#2a2b2f', 6); V.cyl(u, 0, v, .22, .02, '#2a2b2f', 10); V.cyl(u, .74, v, .38, .03, Q.top, 16);} else {V.box(u, 0, v, .05, .74, .05, '#2a2b2f'); V.box(u, .74, v, .72, .03, .72, Q.top);}
      for (let k = 0; k < n; k++) {const a = k * 6.283 / n + (round ? .5 : 0), cu = u + Math.cos(a) * .62, cv = v + Math.sin(a) * .62; CHAIR[CHS](V, cu, cv, a, CHS === 'tub' ? (Q.accent || Q.wood) : Q.wood, '#2a2b2f');}
      put(i, u - .1, .77, v, .85); if (eatIn || i % 2) put(i + 1, u + .14, .77, v + .05, .85); o.blk(u, v, 1.6, 1.6);};
    if (v1 - v0 > 1.2) {
      if (lay === 2 && hw > 2.4) {const tu = hw > 3.6 ? -hw * .2 : 0, ve = hasQ && Math.abs(tu - qu) < 1.8 ? Math.min(v1, bv - 3.0) : v1, L2 = Math.max(1.2, ve - v0 - .4), vm = (v0 + ve) / 2;   // 中间一条长桌 + 两排凳；一侧墙卡座
        V.box(tu, .74, vm, .9, .05, L2, Q.top); for (const e of [-1, 1]) V.box(tu, 0, vm + e * (L2 / 2 - .2), .7, .74, .06, '#2a2b2f'); for (const s of [-1, 1]) {V.box(tu + s * .7, .41, vm, .32, .05, L2 - .1, Q.wood); for (const e of [-1, 1]) for (const q of [-.12, .12]) V.box(tu + s * .7 + q, 0, vm + e * (L2 / 2 - .25), .04, .41, .04, '#2a2b2f'); V.box(tu + s * .7, .14, vm, .26, .03, L2 - .5, '#2a2b2f');}
        for (let v = vm - L2 / 2 + .4, i = 0; v < vm + L2 / 2 - .2; v += .7, i++) put(i, tu + (i % 2 ? .18 : -.18), .79, v, .85); o.blk(tu, vm, 2.0, L2 + .2);
        if (hw > 3.6) {const su = hw - .45; sofa(V, su - .05, vm, L2, 0, Q.accent, '#2a2b2f'); for (let v = vm - L2 / 2 + .5; v < vm + L2 / 2 - .3; v += 1.3) {V.box(su - .6, 0, v, .05, .74, .05, '#2a2b2f'); V.box(su - .6, .74, v, .6, .03, .9, Q.top); put(md(v * 3, 9), su - .6, .77, v, .85);} o.blk(su - .2, vm, 1.3, L2);}}
      else {const sx = lay === 1 ? 2.5 : 2.3, sv = lay === 1 ? 2.4 : 2.2, n = lay === 1 ? 3 : 2; let i = 0;
        for (let v = v0 + .4; v < v1 - .3; v += sv) for (let u = area[0] + .55; u < area[1] - .45; u += sx) {if ((Math.abs(u - bu) < .6 && v > v1 - 1.2) || inQ(u, v) || nearDoor(o, u, v)) continue; if (i && i % 4 === 0) {yield; F();} table(u, v, lay === 1, n, i++);}}}
    if (lay !== 2) for (const [a, b] of gapSegs(-hw * .7, hw * .7, o.doorU)) {const m = (a + b) / 2, Lb = b - a; V.box(m, 1.05, .42, Lb, .04, .36, Q.top); for (const e of [a + .15, b - .15]) V.box(e, 0, .42, .05, 1.05, .05, '#2a2b2f'); for (let u = a + .35; u < b - .2; u += .75) CHAIR.bar(V, u, .92, Math.PI / 2, Q.wood, '#2a2b2f'); o.blk(m, .6, Lb, .6);}
    yield; F();
    // ---- 侧墙：一侧挂画 + 灯，一侧层架摆菜单上的东西（带走的） ----
    {const s = lay === 1 ? 1 : -1, su = s * (hw - .14), vm = (v0 + v1) / 2, L2 = Math.max(1, v1 - v0);
      for (let v = v0 + .5, i = 0; v < v1; v += 1.4, i++) {V.box(su, 1.4, v, .03, .7, .9, Q.trim); V.box(su - s * .02, 1.46, v, .02, .58, .78, ['#e8d8c0', '#c9d6d0', '#f2c6d2', '#d8c0a8'][(i + pal) % 4]);}
      const ou = -s * (hw - .3); if (!(lay === 2 && hw > 3.6 && -s > 0)) {V.box(ou, 0, vm, .44, .8, L2, Q.wood); for (let k = 0; k < 2; k++) {if (k) {yield; F();} const y = 1.2 + k * .5; V.box(ou, y, vm, .4, .03, L2, Q.trim); for (let v = vm - L2 / 2 + .3, i = 0; v < vm + L2 / 2 - .2; v += .45, i++) put(i + k, ou, y + .03, v, .9);} o.blk(ou, vm, .5, L2);}}
    yield; F();   // 每步不超过 6 毫秒（换层分帧搭）
    for (let u = -hw + 1.2; u < hw - .8; u += 2.2) {V.cyl(u, Hc - .9, D * .45, .005, .9, '#2a2b2f', 4); V.cyl(u, Hc - 1.1, D * .45, .18, .22, Q.trim, 12, .06); V.ball(u, Hc - 1.1, D * .45, .07, '#fff6dc');}   // 吊灯
    if (hw > 2.4) {o.plant(-hw + .55, 1.0); o.plant(hw - .55, bv - 1.0);}
    yield; F(); o.neon(o.name, bu, Math.min(3.2, Hc - .4), D - .16, Math.min(2.4, bl * .6), Q.glow);
    o.staff.push([bu - bl / 4, bv + .6], [bu + bl / 4, bv + .6]); o.guest.push([area[0] + .6, v0 + .2], [area[1] - .6, (v0 + v1) / 2]);
    o.queue = []; if (hasQ) for (let j = 0; j < 3; j++) {const v = bv - .75 - j * .7; if (v > 1.2) o.queue.push([x0 + .5 + (j % 2 ? .06 : -.06), v]);}},
  // 花店：后墙玻璃冷柜（亮）、两侧三级花架摆一桶桶花、中间木头包花台（牛皮纸卷、丝带、正在包的一束）、顶上倒挂干花、门口地上几桶
  *flora(o) {const {V, hw, D, Hc, r} = o, F = () => V.frame(Object.assign({y0: o.y0}, o.w)); F();
    const lay = o.look ? o.look.lay : 0, pal = o.look ? o.look.pal : 0, Q = PALF.flower[pal], GM = goodsM(o).filter(m => m.t === 'flower'), fm = i => GM.length ? GM[((i % GM.length) + GM.length) % GM.length] : {k: i % 4};
    const bucket = (u, y, v, i, s = 1) => {V.cyl(u, y, v, .13 * s, .3 * s, ['#c9ccd0', '#8a8e92', '#e8e4dc'][i % 3], 10, .11 * s); V.pivot([u, y, v, s * 1.2]); ITEM.flower(V, u, y + .05, v, r, fm(i)); V.pivot(null);};
    const LOD0 = V.lod; V.lod = 8;   // 花一朵朵是小球：店里默认 16 段太费，花店压到 8
    room(o, Q, pal); yield; F();
    const bw = hw * 2 - .5, BV = D - .3; V.box(0, 0, BV, bw, Hc - .3, .06, Q.wall);
    {const n = Math.max(2, Math.floor(bw / 1.0)), cw = bw / n; V.box(0, 0, BV - .3, bw, .3, .6, '#c9ccd0'); V.box(0, 2.4, BV - .3, bw, .3, .6, '#c9ccd0');
      for (let j = 0; j < n; j++) {const u = -bw / 2 + (j + .5) * cw; V.glowV(u - cw / 2 + .04, u + cw / 2 - .04, .3, 2.4, BV - .05, '#eef8ff'); V.box(u - cw / 2, .3, BV - .58, .04, 2.1, .04, '#8a8e92');
        for (let k = 0; k < 2; k++) {V.box(u, .9 + k * .8, BV - .3, cw - .1, .02, .5, '#dfe8ec'); bucket(u + (k ? .15 : -.15) * cw, .92 + k * .8, BV - .3, j * 2 + k, .75);}}
      o.blk(0, BV - .3, bw, .7);}
    yield; F();
    const v0 = 1.4, v1 = D - 1.3;
    for (const s of [-1, 1]) {const su = s * (hw - .55), L2 = v1 - v0, vm = (v0 + v1) / 2; if (L2 < 1) continue;
      for (let k = 0; k < 3; k++) V.box(su + s * k * .18, 0, vm, .9 - k * .3, .3 + k * .32, L2, Q.wood);
      for (let k = 0; k < 3; k++) {for (let v = v0 + .3 + k * .2, i = 0; v < v1 - .2; v += .62, i++) bucket(su - s * .28 + s * k * .3, .3 + k * .32, v, i + k * 2 + (s > 0 ? 3 : 0), .85); yield; F();}
      o.blk(su, vm, 1.0, L2); yield; F();}
    {const tv = D * .5, tl = Math.min(2.6, hw * 2 - 3.2); if (tl > 1) {V.box(0, 0, tv, tl, .86, 1.0, Q.wood); V.box(0, .86, tv, tl + .06, .05, 1.06, Q.top);
        for (let i = 0; i < 3; i++) V.cylR(-tl / 2 + .3, .97 + i * .02, tv - .3 + i * .3, .06, .5, ['#c9a37a', '#f4f1ea', '#e8d0d8'][i], 0, Math.PI / 2, 0, 10);
        V.boxR(.2, .93, tv, .7, .01, .5, '#c9a37a', .3, 0, 0); V.pivot([.2, .93, tv, 1.6]); ITEM.flower(V, .2, .91, tv, r, fm(0)); V.pivot(null); for (let i = 0; i < 3; i++) V.cyl(tl / 2 - .3, .91, tv - .25 + i * .25, .05, .04, ['#d16b86', '#f6d06a', '#ffffff'][i], 10);
        o.blk(0, tv, tl + .2, 1.2);}}
    for (let u = -hw + 1; u < hw - .8; u += .7) {V.cyl(u, Hc - .7, D * .35, .004, .7, '#8a6a48', 4); for (let j = 0; j < 4; j++) V.ball(u + (r() - .5) * .1, Hc - .78 - j * .07, D * .35, .04, ['#c98d5e', '#d8b8a0', '#a86a3e'][j % 3]);}
    for (let i = 0; i < Math.floor(hw); i++) bucket(-hw + 1.2 + i * .5, 0, .55, i + 5, 1.1); o.blk(-hw + 1.2 + (Math.floor(hw) - 1) * .25, .55, Math.floor(hw) * .5, .4);
    const cu = lay === 1 ? -hw + 1.3 : hw - 1.3; V.box(cu, 0, 1.3, 1.2, .95, .55, Q.counter); V.box(cu, .95, 1.3, 1.26, .04, .6, Q.trim); V.box(cu - .3, .99, 1.3, .26, .16, .2, '#2a2b2f'); o.blk(cu, 1.3, 1.3, .65);
    V.lod = LOD0; yield; F(); o.neon(o.name, 0, Math.min(3.0, Hc - .45), D - .2, Math.min(2.2, hw), Q.glow);
    o.staff.push([cu, 1.85], [0, D * .5 + .8]); o.guest.push([-hw * .4, D * .5 - 1.0], [hw * .3, v0 + .4]);},
  // 书店 / 文具店：两侧通高书架（书脊一本本不同色）、后墙（书房：书架 + 阅读角扶手椅落地灯；文具：洞洞板挂本子、笔架）、中间平台摆书或文具、收银台
  *bookshop(o) {const {V, hw, D, Hc, r} = o, F = () => V.frame(Object.assign({y0: o.y0}, o.w)); F();
    const lay = o.look ? o.look.lay : 0, pal = o.look ? o.look.pal : 0, Q = PALF.book[pal], GM = goodsM(o), stat = /文具/.test(o.name + (o.type || ''));
    const put = (i, u, y, v, s = 1) => {const m = GM.length ? GM[((i % GM.length) + GM.length) % GM.length] : {t: 'books'}; V.pivot([u, y, v, s]); ITEM[m.t](V, u, y, v, r, m); V.pivot(null);};
    const spines = (su, s, v0, v1, y0, rows) => {for (let k = 0; k < rows; k++) {const y = y0 + k * .42; V.box(su, y - .02, (v0 + v1) / 2, .3, .02, v1 - v0, Q.wood);
      for (let v = v0 + .04; v < v1 - .08;) {const w = .03 + r() * .05, h = .24 + r() * .1; V.box(su + s * .02, y, v + w / 2, .22, h, w - .005, pick(r, BOOKC)); v += w;}}};
    room(o, Q, pal); yield; F();
    const v0 = 1.3, v1 = D - .9;
    for (const s of [-1, 1]) {const su = s * (hw - .25), L2 = v1 - v0; if (L2 < 1) continue; V.box(su + s * .1, 0, (v0 + v1) / 2, .1, 2.7, L2, Q.wood); V.box(su, 2.6, (v0 + v1) / 2, .34, .06, L2, Q.wood);
      if (stat && s > 0) {for (let k = 0; k < 4; k++) {const y = .5 + k * .5; V.box(su, y - .02, (v0 + v1) / 2, .3, .02, L2, Q.wood); for (let v = v0 + .25, i = 0; v < v1 - .15; v += .3, i++) put(i + k, su, y, v, .9);}}
      else spines(su, s, v0, v1, .3, 6);
      o.blk(su, (v0 + v1) / 2, .45, L2); yield; F();}
    {const bw = hw * 2 - .9, BV = D - .25; V.box(0, 0, BV + .1, bw + .4, Hc - .3, .06, Q.wall);
      if (stat) {V.box(0, .9, BV, bw * .8, 1.5, .03, '#c9a37a'); for (let u = -bw * .38; u < bw * .38; u += .1) for (let y = 1.0; y < 2.35; y += .1) V.box(u, y, BV - .02, .012, .012, .01, '#8a6a48');
        for (let i = 0; i < Math.floor(bw * .8 / .4); i++) for (let k = 0; k < 3; k++) {const u = -bw * .38 + .2 + i * .4, y = 1.1 + k * .42; V.box(u, y, BV - .05, .26, .34, .03, pick(r, ['#c8643c', '#2f4a6b', '#3c6b4a', '#c9a37a', '#e8e1d2', '#d16b86']));}
        V.box(0, 0, BV - .3, bw * .8, .85, .5, Q.wood); for (let i = 0; i < 5; i++) put(i, -bw * .3 + i * bw * .15, .85, BV - .3, 1);}
      else {V.box(0, 0, BV - .15, bw, .02, .3, Q.wood); for (let k = 0; k < 6; k++) {const y = .3 + k * .42; V.box(0, y - .02, BV - .15, bw, .02, .3, Q.wood); for (let u = -bw / 2 + .04; u < bw / 2 - .08;) {const w = .03 + r() * .05; V.box(u + w / 2, y, BV - .15, w - .005, .24 + r() * .1, .22, pick(r, BOOKC)); u += w;}}
        if (hw > 2.4) {const au = lay === 1 ? hw - 1.1 : -hw + 1.1, av = BV - 1.1; V.box(au, 0, av, .8, .42, .75, Q.accent); V.box(au, .42, av + .3, .8, .5, .15, Q.accent); for (const e of [-1, 1]) V.box(au + e * .38, .42, av, .1, .22, .75, Q.accent);
          V.cyl(au + .7, 0, av + .2, .12, .02, '#2a2b2f', 10); V.cyl(au + .7, 0, av + .2, .012, 1.5, '#2a2b2f', 4); V.cone(au + .7, 1.4, av + .2, .2, .22, '#f4efe6', 12); V.ball(au + .7, 1.42, av + .2, .05, '#fff2c8'); o.blk(au + .2, av, 1.3, .9);}}
      o.blk(0, BV - .2, bw, .4);}
    yield; F();
    {const tv = Math.min(D * .5, D - 2.6), spots = hw > 3.5 ? [-hw * .35, hw * .35] : [0];
      for (const u of spots) {const tl = Math.min(1.8, hw * .6); V.box(u, 0, tv, tl, .78, 1.0, Q.wood); V.box(u, .78, tv, tl + .04, .04, 1.04, Q.top);
        for (let i = 0; i < 6; i++) put(i + (u > 0 ? 2 : 0), u - tl / 2 + .25 + (i % 3) * (tl - .5) / 2, .82, tv - .25 + Math.floor(i / 3) * .5, 1);
        o.blk(u, tv, tl + .2, 1.2);}
      if (D > 7.5) {const u = 0, v = tv + 2.0; if (v < D - 1.8) {V.cyl(u, 0, v, .5, .7, Q.wood, 16); V.cyl(u, .7, v, .52, .03, Q.top, 16); for (let i = 0; i < 4; i++) put(i + 3, u + Math.cos(i * 1.57) * .28, .73, v + Math.sin(i * 1.57) * .28, .9); o.blk(u, v, 1.1, 1.1);}}}
    const cu = lay === 1 ? -hw + 1.1 : hw - 1.1; V.box(cu, 0, 1.15, 1.1, .95, .5, Q.counter); V.box(cu, .95, 1.15, 1.16, .04, .55, Q.trim); V.box(cu - .28, .99, 1.15, .26, .16, .2, '#2a2b2f'); o.blk(cu, 1.15, 1.2, .6);
    for (let u = -hw + 1.2; u < hw - .8; u += 2.0) for (let v = 2; v < D - 1; v += 2.4) V.cyl(u, Hc - .1, v, .15, .04, Q.glow, 10);
    yield; F(); o.neon(o.name, 0, Math.min(3.0, Hc - .45), D - .2, Math.min(2.2, hw), Q.glow);
    o.staff.push([cu, 1.65]); o.guest.push([-hw * .35, D * .5 - .9], [hw - .9, D * .65]);},
  // 超市：后墙一排冷柜（玻璃门透光）、一侧果蔬斜架、一侧面包零食、中间一排排货架（顶上挂分区牌）、门口收银台 + 自助结账 + 购物车
  *market(o) {const {V, hw, D, Hc, r} = o, F = () => V.frame(Object.assign({y0: o.y0}, o.w)); F(); const lod0 = V.lod; V.lod = 6;   // 货品成千件：圆的都用低段数
    const GM = goodsM(o), PK = ['#e94b3c', '#f6d06a', '#2f6bc8', '#7cc242', '#f4f1ea', '#ff8a3d', '#8e5cc4', '#2f4a3a', '#c8643c'];
    V.box(0, 0, D / 2, hw * 2 - .1, .035, D - .1, '#e6e8e4'); for (let u = -hw + .6; u < hw; u += .6) V.box(u, .035, D / 2, .012, .004, D - .1, '#cfd2ce'); for (let v = .6; v < D; v += .6) V.box(0, .035, v, hw * 2 - .1, .004, .012, '#cfd2ce');
    for (let u = -hw + 1.5; u < hw - 1; u += 3) V.glowH(u - 1.2, u + 1.2, 1.4, D - 1.2, Hc - .08, '#f4fbff');
    yield; F();
    {const bw = hw * 2 - .4, BV = D - .4; V.box(0, 0, BV + .2, bw, Hc - .2, .06, '#eef2ea'); const n = Math.floor(bw / .75), cw = bw / n;
      for (let j = 0; j < n; j++) {const u = -bw / 2 + (j + .5) * cw; V.box(u, 0, BV, cw, .2, .6, '#d8dcd8'); V.glowV(u - cw / 2 + .04, u + cw / 2 - .04, .25, 2.0, BV - .31, '#eaf6ff'); V.box(u - cw / 2, .2, BV - .3, .03, 1.85, .03, '#8a8e92');
        for (let k = 0; k < 4; k++) {V.box(u, .28 + k * .45, BV - .1, cw - .06, .02, .34, '#c9ccd0'); const kind = ['carton', 'jar', 'bottle', 'can'][(k + j) % 4], st = GSTEP[kind];
          for (let x = u - cw / 2 + .06, i = 0; x < u + cw / 2 - .04; x += st, i++) GOOD[kind](V, x, .3 + k * .45, BV - .12, PK[(j + k + (i >> 1)) % PK.length], -1);}
        if (j % 4 === 0) {yield; F();}}
      V.box(0, 2.05, BV, bw, .5, .6, '#2f7a4a'); for (const e of [-1, 1]) V.glowV(e > 0 ? 1.5 : -bw / 2, e > 0 ? bw / 2 : -1.5, 2.3, 2.5, BV - .31, '#ffffff'); o.neon('饮料 · 粮油', 0, 2.3, BV - .31, 2.6); o.blk(0, BV, bw, .7);}
    yield; F();
    const v0 = 3.0, v1 = D - 1.6, L2 = v1 - v0, vm = (v0 + v1) / 2;
    const tag = (u, text) => {const v = v0 + .1, yb = Math.min(2.35, Hc - .7); V.box(u, yb, v, 1.4, .42, .05, '#2f7a4a', 0, false); V.box(u, yb + .42, v, 1.44, .03, .07, '#f4f1ea', 0, false);
      for (const e of [-.55, .55]) V.cyl(u + e, yb + .45, v, .006, Hc - yb - .45, '#8a8e92', 3); o.neon(text, u, yb + .21, v - .03, 1.28);};
    {const su = -hw + .7; for (let k = 0; k < 2; k++) {V.boxR(su + k * .5, .5 + k * .3, vm, .55, .05, L2, '#c9a37a', 0, 0, -.35); for (let v = v0 + .1, i = 0; v < v1 - .55; v += .6, i++) {const x = su + k * .5, y0 = .55 + k * .3, kind = (i + k * 2) % 5; V.box(x, y0, v + .27, .46, .12, .56, '#b8895a'); V.box(x, y0 + .02, v + .27, .4, .1, .5, '#8a6a48');
          if (kind === 2) for (let j = 0; j < 4; j++) for (let q = 0; q < 3; q++) V.cylR(x - .12 + q * .12, y0 + .16, v + .1 + j * .12, .025, .2, '#f6d06a', .3, Math.PI / 2, 0, 5);
          else if (kind === 4) for (let j = 0; j < 7; j++) for (let q = 0; q < 2; q++) V.cylR(x - .08 + q * .16, y0 + .15, v + .06 + j * .065, .018, .22, '#f08a2d', 0, Math.PI / 2, 0, 5);
          else {const rr = kind === 3 ? .1 : .05, col = ['#d8342c', '#f39a1e', '', '#8cc35a'][kind]; for (let j = 0; j < Math.floor(.5 / (rr * 2)); j++) for (let q = 0; q < Math.floor(.4 / (rr * 2)); q++) V.ball(x - .2 + rr + q * rr * 2, y0 + .12 + rr, v + .02 + rr + j * rr * 2, rr, col); }
          V.cyl(x + .22, y0, v + .5, .008, .2, '#8a8e92', 3); V.box(x + .22, y0 + .2, v + .5, .02, .09, .14, '#f6d06a', 0, false);}}
      V.box(su + .25, 0, vm, 1.1, .5, L2, '#8a6a48'); o.blk(su + .3, vm, 1.3, L2); tag(su + .5, '果蔬');}
    yield; F();
    const gon = (u, gi) => {V.box(u, 0, vm, .9, .12, L2, '#c9ccd0'); V.box(u, 0, vm, .06, 1.8, L2, '#e8eaec');
      for (let k = 0; k < 4; k++) {const y = .15 + k * .42; V.box(u, y, vm, .9, .02, L2, '#d8dcd8');
        for (const s of [-1, 1]) {const kind = ['box', 'bag', 'bottle', 'can', 'jar'][(k + gi + (s > 0 ? 2 : 0)) % 5], st = GSTEP[kind]; V.box(u + s * .455, y - .03, vm, .01, .045, L2, '#f4f1ea');
          for (let v = v0 + .12, i = 0; v < v1 - .1; v += st, i++) {GOOD[kind](V, u + s * .3, y + .02, v, PK[((i / 3 | 0) + k * 3 + gi + (s > 0 ? 4 : 0)) % PK.length], s); if (i % 5 === 0) V.box(u + s * .462, y - .025, v, .004, .03, .06, '#f6d06a');}}}
      tag(u, ['零食', '粮油调味', '日用百货', '饮料酒水'][gi % 4]); o.blk(u, vm, 1.0, L2 + .1);};
    // 鲜食岛：中间一条换成低矮冷柜（便当、沙拉、寿司盒，上面一层玻璃罩、价签）
    const fresh = u => {V.box(u, 0, vm, 1.2, .78, L2 - .4, '#f4f6f4'); V.box(u, .78, vm, 1.24, .04, L2 - .36, '#c9ccd0'); V.glowH(u - .5, u + .5, vm - L2 / 2 + .4, vm + L2 / 2 - .4, .8, '#e8f8ff');
      for (let v = vm - L2 / 2 + .5, i = 0; v < vm + L2 / 2 - .4; v += .3, i++) for (const e of [-1, 1]) {const x = u + e * .25; V.box(x, .82, v, .36, .05, .22, '#2a2b2f'); for (let j = 0; j < 3; j++) V.ball(x - .1 + j * .1, .88, v, .045, ['#f08a5d', '#7cc242', '#f6d06a', '#e94b3c', '#f4f1ea'][(i + j + (e > 0 ? 2 : 0)) % 5], .6); if (i % 4 === 0) V.box(x + e * .3, .7, v, .004, .04, .07, '#f6d06a');}
      for (const e of [-1, 1]) V.box(u + e * .55, .82, vm, .02, .32, L2 - .5, '#dff3ff'); V.box(u, 1.14, vm, 1.12, .02, L2 - .5, '#dff3ff'); o.blk(u, vm, 1.4, L2 - .2); tag(u, '冷藏鲜食');};
    {let gi = 0; const us = []; for (let u = -hw + 3.0; u < hw - 3.6; u += 2.4) us.push(u); const fi = us.length >= 3 ? us.length >> 1 : -1; for (const u of us) {if (gi === fi) fresh(u); else gon(u, gi); gi++; yield; F();}}
    {const su = hw - .45; V.box(su, 0, vm, .6, 1.9, L2, '#c9a37a'); for (let k = 0; k < 4; k++) {const y = .3 + k * .42; V.box(su - .05, y, vm, .56, .02, L2, '#a07a52'); for (let v = v0 + .25, i = 0; v < v1 - .2; v += .45, i++) {V.pivot([su - .1, y + .02, v, 1.3]); const m = GM.length ? GM[(i + k) % GM.length] : null; ITEM[m && ITEM[m.t] ? m.t : 'groc'](V, su - .1, y + .02, v, r, m || {}); V.pivot(null);}}
      o.blk(su, vm, .7, L2);}
    yield; F();
    // 门口：三条收银台（传送带、收银机、隔板）+ 两台自助结账 + 一排购物车、一摞篮子
    o.checkout = [];
    for (let i = 0; i < 3; i++) {const u = hw - 2.2 - i * 2.4; if (u < -hw + 6) break; V.box(u, 0, 1.9, .7, .85, 1.6, '#3a3d40'); V.box(u, .85, 1.75, .5, .02, 1.2, '#1d1d1f'); V.box(u, .87, 2.4, .3, .25, .3, '#1d1d1f'); V.glowV(u - .12, u + .12, .97, 1.1, 2.24, '#9fd8ff');
      V.cyl(u + .55, 0, 1.4, .02, 1.6, '#c9ccd0', 4); V.box(u + .55, 1.6, 1.4, .64, .24, .03, '#2f7a4a', 0, false); o.neon('收银 ' + (i + 1), u + .55, 1.72, 1.385, .58); o.blk(u, 1.9, .8, 1.7); o.staff.push([u + .7, 2.2]); o.checkout.push([u - .6, 1.6]);}
    for (let i = 0; i < 2; i++) {const u = -hw + 4.2 + i * 1.1; V.box(u, 0, 2.0, .6, 1.0, .5, '#e8eaec'); V.boxR(u, 1.25, 1.95, .5, .35, .04, '#1d1d1f', 0, -.3, 0); V.glowV(u - .2, u + .2, 1.12, 1.38, 1.9, '#9fd8ff'); V.box(u + .3, .95, 1.9, .3, .02, .4, '#c9ccd0'); o.blk(u, 2.0, .7, .6);}
    for (let i = 0; i < 5; i++) {const u = -hw + 1.0, v = 1.0 + i * .28; V.box(u, .2, v, .5, .4, .8, '#c9ccd0'); V.box(u, .6, v - .38, .5, .25, .03, '#e94b3c'); V.cyl(u - .2, 0, v + .3, .04, .08, '#2a2b2f', 6);} o.blk(-hw + 1.0, 1.6, .7, 1.8);
    for (let k = 0; k < 6; k++) V.box(-hw + 2.0, k * .1, .9, .5, .1, .35, '#e94b3c'); o.blk(-hw + 2.0, .9, .6, .45);
    yield; F(); o.neon(o.name, 0, Math.min(3.1, Hc - .4), D - .25, 3.0, '#ffffff');
    o.staff.push([-hw + 4.7, 2.6]); o.guest.push([-hw + 1.8, vm], [-hw + 4.2, vm + .5], [hw - 1.4, vm - .4], [0, D - 1.2]);
    V.lod = lod0; o.queue = []; const q0 = o.checkout[0]; if (q0) for (let j = 0; j < 3; j++) o.queue.push([q0[0] - .25, q0[1] + .9 + j * .7]);},
  // 腕表珠宝：深色丝绒 + 香槟金，四周发光壁柜，两排玻璃柜台，中间表王展台，后面贵宾沙发区
  *watch(o) {const {V, hw, D, Hc, r} = o; V.frame(Object.assign({y0: o.y0}, o.w));
    const CH = '#d9c7a6', DK = '#3a2c2e', GLW = '#fff1d8';
    V.box(0, 0, D * .55, hw * 1.5, .045, D * .6, '#6b4a46'); V.box(0, 0, D * .55, hw * 1.5 + .12, .035, D * .6 + .12, '#d2ab5e');   // 中间一块酒红地毯（金边）
    for (let u = -hw + 1; u <= hw - 1; u += 2.4) V.glowH(u - .8, u + .8, D * .25, D * .75, Hc - .08, '#fff1d6');   // 吊顶灯带
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 后墙：开放式壁龛，背后发光，表和首饰放在前面
    const cw = 1.3; for (let u = -hw + .9, ni = 0; u <= hw - .9; u += cw + .15, ni++) {if (ni && ni % 2 === 0) {yield; V.frame(Object.assign({y0: o.y0}, o.w));}V.box(u, 0, D - .25, cw + .15, .9, .4, DK); V.box(u, .9, D - .25, cw + .15, .03, .42, '#d2ab5e');
      for (let k = 0; k < 3; k++) {const y = 1.05 + k * .62; V.glowV(u - cw / 2, u + cw / 2, y, y + .55, D - .1, GLW); V.box(u, y, D - .27, cw, .025, .36, CH); (k === 1 ? ITEM.bust : ITEM.watch)(V, u, y + .025, D - .3, r);}
      for (const s of [-1, 1]) V.box(u + s * (cw / 2 + .04), .9, D - .25, .07, 1.95, .4, CH); V.box(u, 2.85, D - .25, cw + .15, .08, .42, CH);}
    V.box(0, 2.93, D - .25, hw * 2 - .2, .05, .44, '#d2ab5e');
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 玻璃柜台：深色柜身 + 金边 + 柜里灯，台面上摆表（细框代表玻璃罩）
    for (const v of [2.3, 4.2]) for (const u of [-hw * .55, 0, hw * .55]) {{yield; V.frame(Object.assign({y0: o.y0}, o.w));}if (Math.abs(u) > hw - 1.4 || v > D - 1.6) continue;
      V.box(u, 0, v, 2.0, .86, .62, DK); V.box(u, .86, v, 2.06, .04, .68, '#d2ab5e'); V.glowH(u - .95, u + .95, v - .28, v + .28, .905, '#fff6e6');
      for (let i = 0; i < 5; i++) ITEM.watch(V, u - .76 + i * .38, .91, v, r);
      for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) V.box(u + du * .99, .9, v + dv * .3, .02, .3, .02, '#e0c27a'); V.box(u, 1.2, v, 2.0, .015, .62, '#e8eef0');
      o.blk(u, v, 2.0, .62); for (const s of [-.45, .45]) {V.cyl(u + s, 0, v - .75, .2, .46, '#8a3a40', 12); V.cyl(u + s, .46, v - .75, .21, .04, '#d2ab5e', 12);}}
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 门口两侧：发光立柜
    for (const s of [-1, 1]) {const u = s * (hw - .6); V.box(u, 0, 1.4, .7, .5, .5, DK); V.box(u, 2.2, 1.4, .7, .1, .5, CH); for (const e of [-1, 1]) V.box(u + e * .33, .5, 1.4, .04, 1.7, .5, CH);
      for (let k = 0; k < 3; k++) {V.glowV(u - .3, u + .3, .55 + k * .55, 1.0 + k * .55, 1.62, GLW); V.box(u, .52 + k * .55, 1.4, .62, .02, .44, CH); ITEM.watch(V, u, .54 + k * .55, 1.35, r);} o.blk(u, 1.4, .7, .5);}
    yield; V.frame(Object.assign({y0: o.y0}, o.w)); 
    // 贵宾区：两张沙发 + 茶几；吊灯（一圈小灯球）
    if (hw > 6) for (const s of [-1, 1]) {const u = s * (hw - 2.2); V.box(u, 0, D - 1.6, 1.8, .42, .8, '#e6d8c2'); V.box(u, .42, D - 1.25, 1.8, .42, .16, '#e6d8c2'); V.cyl(u - s * 1.4, 0, D - 1.6, .32, .45, '#d2ab5e', 14); o.blk(u, D - 1.6, 1.9, .9);}
    for (const u of [-hw * .5, hw * .5]) {V.cyl(u, Hc - .5, D * .5, .005, .45, '#d2ab5e', 4); V.torus(u, Hc - .55, D * .5, .45, .02, '#d2ab5e', Math.PI / 2); for (let i = 0; i < 10; i++) {const a = i / 10 * 6.283; V.ball(u + Math.cos(a) * .45, Hc - .62, D * .5 + Math.sin(a) * .45, .05, '#fff4d6');}}
    yield; V.frame(Object.assign({y0: o.y0}, o.w)); o.neon(o.name, 0, 3.25, D - .44, Math.min(3.2, hw), '#ffd99a');
    o.staff.push([hw * .55, 2.9], [-hw * .55, 2.9]); o.guest.push([0, 1.5], [-hw * .4, 1.6]);},
  // 喜茶：黑白灰极简，长吧台在后面，背墙三块亮菜单，取茶架，靠窗高桌，中间圆桌
  *tea(o) {const {V, hw, D, Hc, r} = o; V.frame(Object.assign({y0: o.y0}, o.w));
    V.box(0, 0, D / 2, hw * 2 - .1, .035, D - .1, '#d9d7d2'); for (let i = 0; i < 60; i++) V.box((r() - .5) * (hw * 2 - .4), .035, .3 + r() * (D - .6), .05, .004, .05, r() < .5 ? '#bdbab4' : '#efede8');   // 水磨石
    // 背墙：白墙 + 三块亮菜单 + 店名；吧台上方一条长灯箱
    V.box(0, 0, D - .1, hw * 2 - .1, Hc - .1, .06, '#ebe8e2');
    // 操作台后面一整面深灰小方砖（白缝），菜单下面一条木饰面，顶上一圈灯带
    {const bw = hw * 2 - .3; V.box(0, .9, D - .17, bw, 1.08, .03, '#34373a'); for (let u = -bw / 2 + .15; u < bw / 2; u += .15) V.box(u, .9, D - .19, .008, 1.08, .01, '#8d9195'); for (let y = 1.0; y < 1.98; y += .075) V.box(0, y, D - .19, bw, .006, .01, '#8d9195');
      V.box(0, 1.98, D - .17, bw, .04, .05, '#c9a35a'); V.box(0, 2.95, D - .15, bw, .1, .08, '#b08a62'); V.glowV(-bw / 2, bw / 2, Hc - .25, Hc - .2, D - .2, '#fff3d6');}
    const mw = Math.min(1.6, (hw * 2 - 1) / 3.4); for (let i = -1; i <= 1; i++) {V.box(i * mw * 1.15, 2.0, D - .16, mw, .9, .04, '#1d1d1f'); o.menu(i, i * mw * 1.15, 2.45, D - .19, mw - .1, .8);}
    V.glowH(-hw + .8, hw - .8, D - 1.6, D - 1.0, Hc - .35, '#ffffff'); V.box(0, Hc - .35, D - 1.3, hw * 2 - 1.5, .3, .64, '#1d1d1f');
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 吧台：灰色石材 + 黑色台面 + 台下一条灯，上面封口机、雪克杯、茶桶
    const bl = hw * 2 - 1.2; V.box(0, 0, D - 1.3, bl, 1.05, .7, '#cfcfcc'); V.box(0, 1.05, D - 1.3, bl + .06, .04, .76, '#1d1d1f'); V.glowV(-bl / 2, bl / 2, .95, 1.0, D - 1.67, '#ffffff'); o.blk(0, D - 1.3, bl, .75);
    for (let i = 0; i < Math.floor(bl / .9); i++) {const u = -bl / 2 + .45 + i * .9; if (i % 3 === 0) {V.box(u, 1.09, D - 1.25, .32, .42, .34, '#e8e8e8'); V.glowV(u - .1, u + .1, 1.3, 1.42, D - 1.43, '#7fd3ff');}
      else if (i % 3 === 1) for (let k = 0; k < 3; k++) V.cyl(u - .2 + k * .2, 1.09, D - 1.2, .07, .26, '#d6d9dc', 12); else {V.cyl(u, 1.09, D - 1.25, .1, .36, '#2a2b2f', 12); V.cyl(u, 1.45, D - 1.25, .06, .06, '#d6d9dc', 10);}}
    // 取茶架（门口一侧）：黑框层板，一格格杯子
    const pu = hw - .8; for (const e of [-1, 1]) V.box(pu + e * .4, 0, 1.6, .04, 1.9, .45, '#1d1d1f'); for (let k = 0; k < 4; k++) {V.box(pu, .5 + k * .45, 1.6, .82, .03, .45, '#f4f4f2'); for (let i = 0; i < 3; i++) ITEM.drink(V, pu - .28 + i * .28, .53 + k * .45, 1.6, r);} V.glowV(pu - .38, pu + .38, .5, 1.9, 1.84, '#ffffff'); o.blk(pu, 1.6, .85, .5);
    // 侧墙：木条墙 + 一幅画
    {const su = -hw + .08; for (let v = .6; v < D - 1.9; v += .12) V.box(su, 0, v, .05, Hc - .5, .06, '#b08a62'); V.box(su + .05, 1.3, D * .38, .03, 1.2, 1.6, '#1d1d1f'); 
      V.boxR(su + .07, 1.9, D * .38, .02, 1.0, 1.4, '#9ccfb4', 0, 0, 0);}
    // 排队栏杆
    for (const v of [1.6, 2.6, 3.6]) V.cyl(-.6, 0, v, .03, .95, '#2a2b2f', 8); V.box(-.6, .86, 2.6, .02, .05, 2.0, '#1d1d1f');
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 圆桌 + 凳子 + 吊灯
    for (const [u, v] of [[-hw + 1.6, 2.0], [-hw + 1.6, 4.0], [hw * .3, 3.4], [hw * .3 + 1.8, 3.4]]) {if (Math.abs(u) > hw - .9 || v > D - 2.1 || nearDoor(o, u, v, 1.4, 2.6)) continue; V.cyl(u, 0, v, .04, .72, '#2a2b2f', 6); V.cyl(u, .72, v, .42, .03, '#f4f4f2', 18);
      for (let k = 0; k < 3; k++) {const a = k * 2.1; V.cyl(u + Math.cos(a) * .65, 0, v + Math.sin(a) * .65, .18, .45, '#bdbdb8', 10);} ITEM.drink(V, u, .75, v, r); o.blk(u, v, 1.6, 1.6);
      V.cyl(u, 2.3, v, .005, Hc - 2.3, '#1d1d1f', 4); V.cyl(u, 2.1, v, .16, .2, '#1d1d1f', 12, .05); V.ball(u, 2.1, v, .07, '#fff6dc');}
    // 靠窗高桌
    for (const [a, b] of gapSegs(-hw * .6, hw * .6, o.doorU)) {const m = (a + b) / 2, Lb = b - a; V.box(m, 1.0, .45, Lb, .04, .4, '#1d1d1f'); V.box(m, 0, .45, .06, 1.0, .06, '#2a2b2f'); for (let u = a + .3; u < b - .15; u += .7) V.cyl(u, 0, .95, .16, .72, '#bdbdb8', 10); o.blk(m, .55, Lb, .5);}
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 后墙操作台：不锈钢台面，上面泡茶机、制冰机、果料桶、茶叶罐；台下冷柜（玻璃门透光）
    const wl = hw * 2 - .8; V.box(0, 0, D - .45, wl, .88, .55, '#d9dcde'); V.box(0, .88, D - .45, wl + .04, .04, .58, '#b8bcc0');
    for (let u = -wl / 2 + .45; u < wl / 2 - .3; u += .9) {V.box(u, .12, D - .73, .8, .62, .01, '#3a3d40'); V.glowV(u - .36, u + .36, .16, .7, D - .74, '#dff3ff');}
    for (let i = 0; i < Math.floor(wl / .62); i++) {const u = -wl / 2 + .35 + i * .62, k = i % 5;
      if (k === 0) {V.box(u, .92, D - .45, .5, .62, .44, '#c9ccd0'); V.box(u, 1.2, D - .68, .3, .14, .01, '#1d1d1f'); V.glowV(u - .12, u + .12, 1.22, 1.32, D - .69, '#7fd3ff'); for (const e of [-.1, .1]) V.cyl(u + e, 1.0, D - .7, .02, .12, '#8a8e92', 6);}   // 泡茶机
      else if (k === 1) for (let j = 0; j < 3; j++) {V.cyl(u - .18 + j * .18, .92, D - .45, .08, .32, '#f4f4f2', 12); V.cyl(u - .18 + j * .18, 1.24, D - .45, .085, .03, ['#ff8a3d', '#8e5cc4', '#e94b3c'][j], 12);}   // 果料桶
      else if (k === 2) {V.box(u, .92, D - .45, .54, .7, .46, '#e8eaec'); V.box(u, 1.36, D - .69, .4, .18, .01, '#3a3d40');}   // 制冰机
      else if (k === 3) for (let j = 0; j < 4; j++) {V.box(u - .21 + j * .14, .92, D - .48, .12, .2, .3, ['#ffb347', '#7cc242', '#e94b3c', '#8e5cc4'][j]); V.box(u - .21 + j * .14, 1.12, D - .48, .12, .02, .3, '#ffffff');}   // 切好的水果盒
      else for (let j = 0; j < 3; j++) V.cyl(u - .16 + j * .16, .92, D - .4, .065, .26, '#1d1d1f', 10);}   // 茶叶罐
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 菜单上面一条层板：成排茶叶罐 + 一块灯箱
    V.box(0, 3.05, D - .2, wl, .04, .26, '#1d1d1f'); for (let u = -wl / 2 + .2; u < wl / 2; u += .28) V.cyl(u, 3.09, D - .2, .08, .24, r() < .5 ? '#f4f4f2' : '#2a2b2f', 10);
    // 右侧墙：整面杯架（白杯、杯盖、纸袋），背后透光
    {const su = hw - .2; V.box(su, 0, D * .55, .3, .9, 2.2, '#1d1d1f'); for (let k = 0; k < 4; k++) {const y = 1.05 + k * .42; V.box(su, y, D * .55, .32, .025, 2.2, '#f4f4f2');
        for (let j = 0; j < 7; j++) {const v = D * .55 - .95 + j * .32; V.cyl(su, y + .025, v, .045, .14, '#ffffff', 10, .036); V.cyl(su, y + .165, v, .048, .02, k % 2 ? '#1d1d1f' : '#d6d9dc', 10);}}
      V.boxR(su + .14, 1.9, D * .55, .02, 1.8, 2.24, '#f7f7f5', 0, 0, 0); o.blk(su, D * .55, .4, 2.2);}
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 点心柜：门口右边，玻璃柜里亮灯，三层小蛋糕、蛋挞
    {const cu = hw - 1.25, cv = 3.35; V.box(cu, 0, cv, .7, .85, 1.5, '#1d1d1f'); V.glowH(cu - .3, cu + .3, cv - .7, cv + .7, .86, '#fff6e6');
      for (let k = 0; k < 3; k++) {const y = .88 + k * .26; V.box(cu, y, cv, .66, .015, 1.46, '#e8eef0'); for (let j = 0; j < 5; j++) ITEM.cake(V, cu + (k % 2 ? .1 : -.1), y + .015, cv - .56 + j * .28, r);}
      for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) V.box(cu + du * .34, .85, cv + dv * .74, .02, .8, .02, '#d6d9dc'); V.box(cu, 1.65, cv, .7, .02, 1.5, '#e8eef0'); o.blk(cu, cv, .7, 1.5);}
    // 吧台上：收银机、杯盖、吸管筒、外卖袋
    {const bv = D - 1.3; V.box(-bl / 2 + .5, 1.09, bv, .34, .26, .3, '#1d1d1f'); V.boxR(-bl / 2 + .5, 1.42, bv - .05, .3, .22, .02, '#2a2b2f', 0, -.3, 0); V.glowV(-bl / 2 + .38, -bl / 2 + .62, 1.33, 1.5, bv - .07, '#9fd8ff');
      for (let j = 0; j < 4; j++) V.cyl(-bl / 2 + 1.1 + j * .12, 1.09, bv + .1, .045, .3 + j * .05, '#ffffff', 10); V.cyl(-bl / 2 + 1.7, 1.09, bv, .06, .22, '#1d1d1f', 10);
      for (let j = 0; j < 3; j++) V.box(bl / 2 - .5 - j * .32, 1.09, bv + .15, .26, .34, .14, '#f4f1ea');}
    yield; V.frame(Object.assign({y0: o.y0}, o.w)); o.plant(-hw + .6, D - 2.4); o.plant(hw - .5, D - 2.4); o.neon(o.name, 0, Math.min(3.3, Hc - .4), D - .14, 1.8, '#ffffff');
    o.staff.push([-bl / 4, D - 1.95], [bl / 4, D - 1.95]); o.guest.push([hw * .3 + .6, 3.4], [-hw + 1.6, 2.75]);
    o.queue = []; for (let j = 0; j < 5; j++) {const v = D - 2.75 - j * .7; if (v > 1.2) o.queue.push([-bl / 4 + (j % 2 ? .08 : -.06), v]);}},   // 收银台前排队
  // Coach：暖木地板、奶油色墙，背墙 4×3 发光格子摆包，两侧层架，中间两张展台、一个圆台主推款，沙发和镜子
  *bag(o) {const {V, hw, D, Hc, r} = o; V.frame(Object.assign({y0: o.y0}, o.w));
    V.box(0, 0, D / 2, hw * 2 - .1, .035, D - .1, '#b8865a'); for (let u = -hw + .4; u < hw; u += .4) V.box(u, .035, D / 2, .01, .004, D - .1, '#8a5f3c');
    for (let u = -hw + 1; u <= hw - 1; u += 2) V.glowH(u - .6, u + .6, 1, D - 1, Hc - .08, '#fff3dc');
    V.box(0, 0, D - .12, hw * 2 - .1, Hc - .1, .06, '#efe4d2');
    for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) {const u = (c - 1.5) * Math.min(1.3, (hw * 2 - 1) / 4), y = .7 + k * .78; V.box(u, y - .05, D - .3, 1.12, .05, .4, '#7a5236'); V.box(u, y + .62, D - .3, 1.12, .05, .4, '#7a5236'); for (const e of [-.54, .54]) V.box(u + e, y - .05, D - .3, .04, .72, .4, '#7a5236'); V.glowV(u - .52, u + .52, y, y + .62, D - .16, '#fff0d4'); V.pivot([u, y, D - .32, 1.5]); ITEM.bag(V, u, y, D - .32, r); V.pivot(null);}
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    for (const s of [-1, 1]) {const u = s * (hw - .35); V.box(u + s * .22, 0, D / 2, .06, 2.6, D - 2.2, '#efe4d2'); V.box(u, 0, D / 2, .5, .4, D - 2.2, '#7a5236'); for (let k = 0; k < 3; k++) {V.box(u, .9 + k * .62, D / 2, .5, .03, D - 2.3, '#7a5236'); for (let v = 1.6; v < D - 1.4; v += .5) {const y = k === 0 ? .4 : .3 + k * .62 + .03; V.pivot([u - s * .02, y, v, 1.3]); (k === 0 ? ITEM.shoe : ITEM.bag)(V, u - s * .02, y, v, r); V.pivot(null);}} o.blk(u, D / 2, .5, D - 2.2);}
    for (const u of [-hw * .35, hw * .35]) {V.box(u, 0, D * .45, 1.6, .78, .8, '#7a5236'); V.box(u, .78, D * .45, 1.64, .03, .84, '#efe4d2'); for (let i = 0; i < 3; i++) {V.pivot([u - .5 + i * .5, .81, D * .45, 1.4]); ITEM.bag(V, u - .5 + i * .5, .81, D * .45, r); V.pivot(null);} o.blk(u, D * .45, 1.6, .8);}
    V.cyl(0, 0, D * .7, .6, .55, '#efe4d2', 24); V.cyl(0, .55, D * .7, .62, .03, '#c9a35a', 24); V.pivot([0, .58, D * .7, 1.8]); ITEM.bag(V, 0, .58, D * .7, r); V.pivot(null); o.blk(0, D * .7, 1.3, 1.3);
    V.box(-hw + 1.4, 0, 1.2, 1.6, .42, .7, '#c9b8a0'); V.box(-hw + 1.4, .42, 1.5, 1.6, .38, .14, '#c9b8a0'); o.blk(-hw + 1.4, 1.2, 1.7, .8);
    V.box(hw - 1.2, 0, 1.0, .9, 1.0, .5, '#2a2b2f'); V.box(hw - 1.2, 1.0, 1.0, .94, .03, .54, '#efe4d2'); V.box(hw - 1.4, 1.03, 1.0, .26, .16, .2, '#1d1d1f'); o.blk(hw - 1.2, 1.0, .9, .5);
    yield; V.frame(Object.assign({y0: o.y0}, o.w)); o.plant(hw - .7, D - 1.2); o.neon(o.name, 0, Math.min(3.1, Hc - .45), D - .18, 2.0, '#fff2dc');
    o.staff.push([hw - 1.2, 1.6], [0, D * .7 - 1.0]); o.guest.push([-hw * .35, D * .45 - .8], [hw * .35 + .3, D * .45 - .8]);},
};
