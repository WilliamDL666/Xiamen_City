// ---------- 新增四座商场：店面、橱窗、公共区摆设、做完的店（生图建模 12-23，任务书 docs/任务书_1223_新增四座商场.md）----------
// mall_core.js 搭楼的时候调；这里不碰 three 的场景，只往「顶点色批」里加几何（一层一批，一次绘制）。
// 做法照万象城 retail_accents.js：顶点色 + 烤进去的明暗、不受光（MeshBasic、toneMapped:false），所以白天晚上一样亮，不跟外面天色走。
// 坐标：每个摆件在一个「框」里摆：u 沿店面（−hw～hw），y 从这层地面往上，v 往店里（0 = 店面那条线）；框 = {mx, mz, tx, tz, nx, nz, y0}（n 朝走道）
// 品牌：只写店名文字，不画任何标志、图案、吉祥物。

// ================= 顶点色批 =================
export function vkit(T) {
  const P = [], C = [], col = new T.Color(), U = {box: new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: n => new T.CylinderGeometry(.5, .5, 1, n).toNonIndexed(), ball: new T.IcosahedronGeometry(.5, 0).toNonIndexed(), ball1: new T.IcosahedronGeometry(.5, 1).toNonIndexed(), cone: n => new T.ConeGeometry(.5, 1, n).toNonIndexed()};
  const cylC = {}, coneC = {};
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
    torus: (u, y, v, r, t, c, rx = 0, ry = 0) => {const g = new T.TorusGeometry(r, t, V.lod > 8 ? 5 : 3, V.lod > 8 ? 14 : 8).toNonIndexed(); add(g, c, u, y, v, 1, 1, 1, ry, rx, 0); g.dispose();},
    // 竖直面板（u0..u1，v 固定），不受光：灯箱、亮背板
    glowV: (u0, u1, y0, y1, v, c) => add(U.box, c, (u0 + u1) / 2, (y0 + y1) / 2, v, Math.abs(u1 - u0), y1 - y0, .02, 0, 0, 0, false),
    glowH: (u0, u1, v0, v1, y, c) => add(U.box, c, (u0 + u1) / 2, y, (v0 + v1) / 2, Math.abs(u1 - u0), .02, v1 - v0, 0, 0, 0, false),
    count: () => P.length / 3,
    geometry() {if (!P.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      // 包围球：扫一遍包围盒，用盒的外接球（比 computeBoundingSphere 的两遍快，略大一点不碍事）
      let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 3) {const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;}
      g.boundingSphere = new T.Sphere(new T.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); P.length = 0; C.length = 0; return g;},
    dispose() {U.box.dispose(); U.ball.dispose(); U.ball1.dispose(); for (const g of [...Object.values(cylC), ...Object.values(coneC)]) g.dispose();},
  };
  return V;
}

// ================= 业态 → 橱窗类别、配色 =================
const CAT = [
  [/女装|男装|设计师|内衣|运动|童装|服装|服饰|衣/, 'wear'], [/皮具|手袋|鞋/, 'bag'], [/腕表|珠宝|首饰|金/, 'jewel'], [/眼镜/, 'glasses'],
  [/美妆|香水|香氛|护肤/, 'beauty'], [/蛋糕|甜品|烘焙|面包/, 'cake'], [/茶饮|果汁|鲜果|咖啡|饮/, 'drink'], [/中餐|日料|西餐|面馆|轻食|茶馆|酒吧|餐/, 'dine'],
  [/花/, 'flower'], [/家居|茶具/, 'home'], [/书|文具|文创/, 'book'], [/玩具|潮玩/, 'toy'], [/数码/, 'tech'], [/乐器|琴/, 'music'], [/超市/, 'market'], [/影城/, 'cinema'],
];
export const catOf = type => {for (const [re, c] of CAT) if (re.test(type || '')) return c; return 'home';};
// 背板（店里透出来的那面墙）、台面、点缀
export const PAL = {
  wear: ['#efe6d8', '#d9c9b0', '#b8875a'], bag: ['#f3e9da', '#cbb59b', '#8a5a3a'], jewel: ['#2b2428', '#3a2a30', '#d8b26a'], glasses: ['#eef0ee', '#c9ccc8', '#2a2b2f'],
  beauty: ['#f7e7e6', '#f1d2d4', '#c27a8a'], cake: ['#fbeee0', '#f3d9c0', '#d98a6a'], drink: ['#f4f1ea', '#dfe9e0', '#5e8f6c'], dine: ['#e8d6bc', '#8a5a3a', '#b5482d'],
  flower: ['#eef3e8', '#cfe0c2', '#d16b86'], home: ['#efe9df', '#c8b8a0', '#6f8a7a'], book: ['#efe4d0', '#8a6a48', '#2f4a3a'], toy: ['#fff3dc', '#ffd27a', '#4da6ff'],
  tech: ['#eceff3', '#cfd6de', '#2b6cff'], music: ['#2d2a28', '#6b4a32', '#d9b26a'], market: ['#eef2ea', '#d8e6cf', '#2f7a4a'], cinema: ['#2a2238', '#3a2a4a', '#e8c46a'],
};
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ================= 橱窗里的东西（台面上，u 是中心，y 台面高） =================
const ITEM = {
  bag(V, u, y, v, r) {const c = pick(r, ['#7a4a2a', '#2a2b2f', '#c9a37a', '#8a2f3a', '#e8dcc8', '#3d4a5a']); V.box(u, y, v, .36, .26, .14, c); V.box(u, y + .2, v - .072, .34, .07, .01, '#000000'); V.box(u, y + .14, v - .075, .05, .04, .01, '#d8b26a'); V.torus(u, y + .3, v, .11, .012, c, 0, 0);},
  shoe(V, u, y, v, r) {const c = pick(r, ['#2a2b2f', '#c9a37a', '#e8e2d6', '#8a2f3a']); V.box(u, y, v, .1, .07, .26, c); V.box(u, y + .07, v + .06, .09, .06, .1, c); V.box(u, y, v + .1, .05, .1, .04, c);},
  watch(V, u, y, v, r) {V.cyl(u, y, v, .08, .12, '#efe6d6', 14); V.cyl(u, y + .12, v, .03, .08, '#d2ab5e', 8); V.cylR(u, y + .24, v - .01, .07, .03, pick(r, ['#d8b26a', '#e8ecf0']), Math.PI / 2, 0, 0, 16); V.cylR(u, y + .24, v - .028, .058, .006, pick(r, ['#f4efe6', '#1d2a3a', '#2f4a3a']), Math.PI / 2, 0, 0, 16);},
  bust(V, u, y, v, r) {V.cyl(u, y, v, .07, .03, '#1c1a1d'); V.cyl(u, y + .03, v, .025, .22, '#1c1a1d', 8); V.cone(u, y + .25, v, .12, .22, '#26222a', 12); V.ball(u, y + .5, v, .06, '#26222a'); V.torus(u, y + .38, v - .03, .07, .006, '#d8b26a', Math.PI / 2.4); V.ball(u, y + .32, v - .1, .018, pick(r, ['#ffffff', '#c8102e', '#2fa36b']));},
  glasses(V, u, y, v, r) {V.box(u, y, v, .2, .14, .06, '#e8e4dc'); const c = pick(r, ['#2a2b2f', '#8a5a3a', '#c9a35a']); for (const s of [-1, 1]) V.torus(u + s * .045, y + .2, v - .04, .035, .006, c); V.box(u, y + .2, v - .04, .03, .008, .008, c);},
  bottle(V, u, y, v, r) {const c = pick(r, ['#f2c6d2', '#ffffff', '#e8b4a0', '#d8d0f0', '#ffd8a8', '#c8e6d8']); const h = .12 + r() * .1; V.cyl(u, y, v, .04, h, c, 10); V.box(u, y + h, v, .04, .04, .04, '#d8b26a');},
  cake(V, u, y, v, r) {V.cyl(u, y, v, .03, .1, '#e8e4dc', 8); V.cyl(u, y + .1, v, .16, .02, '#f4f1ea', 16); const c = pick(r, ['#f6d6dc', '#fff3e0', '#6b3a24', '#c9e2c4', '#ffe0a0']); V.cyl(u, y + .12, v, .12, .08, c, 16); V.cyl(u, y + .2, v, .09, .06, pick(r, ['#ffffff', '#f6d6dc', '#ffe0a0']), 16); V.ball(u, y + .29, v, .025, '#c8102e');},
  bread(V, u, y, v, r) {V.box(u, y, v, .4, .06, .28, '#b07a4a'); for (let i = 0; i < 3; i++) V.ball(u - .12 + i * .12, y + .1, v, .07, pick(r, ['#c98d5e', '#d9a66a', '#a8683a']), .7);},
  drink(V, u, y, v, r) {for (let i = 0; i < 3; i++) {const x = u - .1 + i * .1; V.cyl(x, y, v, .035, .16, pick(r, ['#f3d0a0', '#c84a5a', '#e8d070', '#8ac06a', '#f4efe6', '#6a3a2a']), 10, .042); V.cyl(x, y + .16, v, .044, .015, '#ffffff', 10); V.cyl(x + .01, y + .17, v, .005, .1, '#2a2b2f', 4);}},
  dish(V, u, y, v, r) {V.cyl(u, y, v, .15, .02, '#f4f1ea', 18); V.ball(u, y + .05, v, .08, pick(r, ['#c8643c', '#e8c46a', '#8ac06a', '#b5482d', '#f3d0a0']), .5); V.cyl(u + .22, y, v, .05, .08, '#f4f1ea', 10);},
  flower(V, u, y, v, r) {V.cyl(u, y, v, .07, .24, pick(r, ['#e8e4dc', '#c9d6d0', '#2a2b2f']), 10, .05); for (let i = 0; i < 6; i++) {const a = i * 1.05; V.cyl(u + Math.cos(a) * .04, y + .24, v + Math.sin(a) * .04, .006, .16, '#4a7a3a', 4); V.ball(u + Math.cos(a) * .07, y + .42 + (i % 2) * .05, v + Math.sin(a) * .07, .045, pick(r, ['#f4a0b4', '#ffffff', '#f6d06a', '#d16b86', '#c8a0e0']));}},
  vase(V, u, y, v, r) {V.cyl(u, y, v, .08, .2, pick(r, ['#e8e4dc', '#6f8a7a', '#c98d5e', '#3d4a5a']), 12, .05); V.ball(u, y + .22, v, .05, '#e8e4dc');},
  lamp(V, u, y, v, r) {V.cyl(u, y, v, .07, .02, '#2a2b2f'); V.cyl(u, y, v, .01, .32, '#c9a35a', 6); V.cone(u, y + .3, v, .11, .14, pick(r, ['#f4efe6', '#e8d0a8']), 12); V.ball(u, y + .32, v, .03, '#fff2c8');},
  books(V, u, y, v, r) {let h = y; for (let i = 0; i < 4 + Math.floor(r() * 3); i++) {const t = .03 + r() * .02; V.box(u + (r() - .5) * .03, h, v, .2, t, .15, pick(r, ['#8c2f2f', '#2f4a6b', '#d9b26a', '#3c6b4a', '#e8e1d2', '#5a3b6b', '#c8643c'])); h += t;} V.box(u + .24, y, v, .16, .22, .03, pick(r, ['#2f4a3a', '#c8643c', '#e8e1d2']), -.2);},
  toy(V, u, y, v, r) {const c = pick(r, ['#ff5a5a', '#ffa64d', '#ffe14d', '#5ad16b', '#4da6ff', '#9a6bff', '#ff7aa2']); V.ball(u, y + .1, v, .1, c); V.ball(u, y + .25, v, .075, c); for (const s of [-1, 1]) V.ball(u + s * .055, y + .31, v, .028, c); V.ball(u, y + .25, v - .07, .015, '#2a2b2f'); V.box(u + .2, y, v, .1, .1, .1, pick(r, ['#ffe14d', '#4da6ff', '#ff5a5a']));},
  tech(V, u, y, v, r) {V.box(u, y, v, .2, .03, .14, '#d9dde2'); V.boxR(u, y + .14, v, .18, .26, .012, '#1f2328', 0, -.25, 0); V.glowV(u - .08, u + .08, y + .04, y + .25, v - .03, pick(r, ['#5a8cff', '#7a5cff', '#2fc2ff']));},
  music(V, u, y, v, r) {const c = pick(r, ['#b5703a', '#2a2b2f', '#e8c48a']); V.box(u, y, v, .05, .5, .05, '#2a2b2f'); V.boxR(u, y + .3, v - .02, .34, .3, .08, c, 0, 0, .15); V.boxR(u - .05, y + .62, v - .02, .05, .4, .03, '#3a2618', 0, 0, .15);},
  teaset(V, u, y, v, r) {V.cyl(u, y, v, .2, .02, '#6b4a32', 16); V.ball(u, y + .09, v, .07, '#e8e4dc', .85); V.cylR(u + .08, y + .1, v, .012, .08, '#e8e4dc', 0, -.9); for (const s of [-1, 1]) V.cyl(u + s * .14, y + .02, v + .06, .025, .03, '#e8e4dc', 8);},
  fruit(V, u, y, v, r) {V.cyl(u, y, v, .16, .06, '#b07a4a', 14, .12); for (let i = 0; i < 6; i++) V.ball(u + (r() - .5) * .16, y + .1 + (i > 3 ? .05 : 0), v + (r() - .5) * .12, .045, pick(r, ['#e94b3c', '#f2b134', '#7cc242', '#ff8a3d', '#ffe14d']));},
  mann(V, u, y, v, r) {const c = pick(r, ['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#2a2b2f', '#7a8b6a', '#c9a35a', '#f4efe6', '#8a2f3a']);
    V.cyl(u, y, v, .16, .03, '#2a2b2f', 14); V.cyl(u, y + .03, v, .015, .62, '#c9a35a', 6);
    if (r() < .5) V.cyl(u, y + .62, v, .26, .62, c, 12, .12); else {for (const s of [-1, 1]) V.cyl(u + s * .07, y + .62, v, .055, .62, pick(r, ['#2a2b2f', '#3d4a5a', '#d9c4a8']), 8);}
    V.cyl(u, y + 1.22, v, .13, .5, c, 12, .17); V.ball(u, y + 1.72, v, .09, '#efe6da'); V.cyl(u, y + 1.62, v, .035, .08, '#efe6da', 8);
    for (const s of [-1, 1]) V.boxR(u + s * .19, y + 1.38, v, .07, .42, .07, c, 0, 0, s * .12);},
  poster(V, u, y, v, r) {V.box(u, y, v, .5, .7, .03, '#2a2b2f'); V.glowV(u - .22, u + .22, y + .04, y + .66, v - .02, pick(r, ['#e8c46a', '#c84a5a', '#5a8cff', '#7a5cff']));},
};
const ITEMS_OF = {wear: ['mann', 'bag', 'mann'], bag: ['bag', 'bag', 'shoe'], jewel: ['watch', 'bust', 'watch'], glasses: ['glasses'], beauty: ['bottle', 'bottle', 'bottle'], cake: ['cake', 'bread', 'cake'],
  drink: ['drink', 'fruit'], dine: ['dish', 'teaset'], flower: ['flower', 'vase'], home: ['vase', 'lamp', 'teaset'], book: ['books'], toy: ['toy'], tech: ['tech'], music: ['music'], market: ['fruit', 'bread'], cinema: ['poster']};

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
export const SHOP2 = {
  // 腕表珠宝：深色丝绒 + 香槟金，四周发光壁柜，两排玻璃柜台，中间表王展台，后面贵宾沙发区
  *watch(o) {const {V, hw, D, Hc, r} = o; V.frame(Object.assign({y0: o.y0}, o.w));
    const CH = '#d9c7a6', DK = '#3a2c2e', GLW = '#fff1d8';
    V.box(0, 0, D * .55, hw * 1.5, .02, D * .6, '#6b4a46'); V.box(0, 0, D * .55, hw * 1.5 + .12, .015, D * .6 + .12, '#d2ab5e');   // 中间一块酒红地毯（金边）
    for (let u = -hw + 1; u <= hw - 1; u += 2.4) V.glowH(u - .8, u + .8, D * .25, D * .75, Hc - .08, '#fff1d6');   // 吊顶灯带
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 后墙：开放式壁龛，背后发光，表和首饰放在前面
    const cw = 1.3; for (let u = -hw + .9, ni = 0; u <= hw - .9; u += cw + .15, ni++) {if (ni && ni % 3 === 0) {yield; V.frame(Object.assign({y0: o.y0}, o.w));}V.box(u, 0, D - .25, cw + .15, .9, .4, DK); V.box(u, .9, D - .25, cw + .15, .03, .42, '#d2ab5e');
      for (let k = 0; k < 3; k++) {const y = 1.05 + k * .62; V.glowV(u - cw / 2, u + cw / 2, y, y + .55, D - .1, GLW); V.box(u, y, D - .27, cw, .025, .36, CH); (k === 1 ? ITEM.bust : ITEM.watch)(V, u, y + .025, D - .3, r);}
      for (const s of [-1, 1]) V.box(u + s * (cw / 2 + .04), .9, D - .25, .07, 1.95, .4, CH); V.box(u, 2.85, D - .25, cw + .15, .08, .42, CH);}
    V.box(0, 2.93, D - .25, hw * 2 - .2, .05, .44, '#d2ab5e');
    yield; V.frame(Object.assign({y0: o.y0}, o.w));
    // 玻璃柜台：深色柜身 + 金边 + 柜里灯，台面上摆表（细框代表玻璃罩）
    for (const v of [2.3, 4.2]) for (const u of [-hw * .55, 0, hw * .55]) {if (u === 0) {yield; V.frame(Object.assign({y0: o.y0}, o.w));}if (Math.abs(u) > hw - 1.4 || v > D - 1.6) continue;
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
    V.box(0, 0, D / 2, hw * 2 - .1, .02, D - .1, '#d9d7d2'); for (let i = 0; i < 60; i++) V.box((r() - .5) * (hw * 2 - .4), .021, .3 + r() * (D - .6), .05, .002, .05, r() < .5 ? '#bdbab4' : '#efede8');   // 水磨石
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
    for (const [u, v] of [[-hw + 1.6, 2.0], [-hw + 1.6, 4.0], [hw * .3, 3.4], [hw * .3 + 1.8, 3.4]]) {if (Math.abs(u) > hw - .9 || v > D - 2.1) continue; V.cyl(u, 0, v, .04, .72, '#2a2b2f', 6); V.cyl(u, .72, v, .42, .03, '#f4f4f2', 18);
      for (let k = 0; k < 3; k++) {const a = k * 2.1; V.cyl(u + Math.cos(a) * .65, 0, v + Math.sin(a) * .65, .18, .45, '#bdbdb8', 10);} ITEM.drink(V, u, .75, v, r); o.blk(u, v, 1.6, 1.6);
      V.cyl(u, 2.3, v, .005, Hc - 2.3, '#1d1d1f', 4); V.cyl(u, 2.1, v, .16, .2, '#1d1d1f', 12, .05); V.ball(u, 2.1, v, .07, '#fff6dc');}
    // 靠窗高桌
    V.box(0, 1.0, .45, hw * 1.2, .04, .4, '#1d1d1f'); V.box(0, 0, .45, .06, 1.0, .06, '#2a2b2f');
    for (let i = 0; i < 4; i++) V.cyl(-hw * .5 + i * hw * .33, 0, .95, .16, .72, '#bdbdb8', 10); o.blk(0, .55, hw * 1.2, .5);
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
    o.staff.push([-bl / 4, D - 1.95], [bl / 4, D - 1.95]); o.guest.push([-.2, 2.0], [-.2, 2.8], [hw * .3 + .6, 3.4], [-hw + 1.6, 2.75]);},
  // Coach：暖木地板、奶油色墙，背墙 4×3 发光格子摆包，两侧层架，中间两张展台、一个圆台主推款，沙发和镜子
  *bag(o) {const {V, hw, D, Hc, r} = o; V.frame(Object.assign({y0: o.y0}, o.w));
    V.box(0, 0, D / 2, hw * 2 - .1, .025, D - .1, '#b8865a'); for (let u = -hw + .4; u < hw; u += .4) V.box(u, .025, D / 2, .01, .002, D - .1, '#8a5f3c');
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
