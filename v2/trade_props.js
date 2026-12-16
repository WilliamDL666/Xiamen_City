// 生图建模 12-17：交易行的摊位模型（任务书 docs/任务书_1217_新闻和交易行.md）
//   makeTradeProps(THREE, kind) → Group；脚底 y = 0，正面朝 +z，单位米
//   kind：board 行情牌、stall 掌柜摊位、cart 小推车、crate_fish / crate_dry / crate_fruit / crate_box / crate_old 五种货箱
// 省绘制：每种模型合成一块几何体、颜色写在顶点上，所有模型共用一份材质 → 一件一次绘制；行情牌多一块 screen
// 几何体和材质是全局共用的：从场景拿掉时只 remove，不要 dispose（screen 的材质每块牌子各一份，可以自己换、自己 dispose）
// 给接的人用的位置（都在 group.userData 里，相对模型自己）：
//   board.screen   行情牌那块平面（mesh，名字也叫 screen），1.28 × 0.96，UV 0～1，直接换 material.map
//   stall.keeper   掌柜站的位置 [x, y, z]，面朝 +z；stall.ask 玩家站的位置
//   cart.slots     8 个放货箱的位置 [[x, y, z]…]，箱子不用缩放；cart.grip 把手高度和位置（人站在 −z 那头往前推）
//   tris           三角面数
const PI = Math.PI;
const CACHE = new WeakMap();      // 每份 THREE 一套
export const TRADE_KINDS = ['board', 'stall', 'cart', 'crate_fish', 'crate_dry', 'crate_fruit', 'crate_box', 'crate_old'];
export const CRATE = {w: .46, d: .35, h: .3};      // 货箱占地，五种一样大，能叠能码

const WOOD = '#b9824f', WOOD2 = '#a06c3e', WOOD3 = '#d2a06a', RED = '#d1543f', CREAM = '#fbf0dc', IRON = '#4a4e55', TILE = '#c4583a';

// ---------- 拼几何体的小工具：只收位置、法线、颜色 ----------
function maker(T) {
  const pos = [], nor = [], col = [], c = new T.Color(), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
  function add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo; m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz)); g.applyMatrix4(m); c.set(color);
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b);}
    g.dispose(); if (g !== geo) geo.dispose();
  }
  // 直角小方块 12 面；(x, y, z) 是底面中心
  const box = (w, h, d, color, x, y, z, rx, ry, rz) => {const g = new T.BoxGeometry(w, h, d); g.translate(0, h / 2, 0); add(g, color, x, y, z, rx, ry, rz);};
  // 切角方块 44 面：六个面往里收一点，棱和角补斜面，比直角的圆润；(x, y, z) 是底面中心
  const cbox = (w, h, d, color, x, y, z, rx, ry, rz, r = .015) => {
    const X = w / 2, Y = h / 2, Z = d / 2, v = [], a = [X, Y, Z]; r = Math.min(r, X * .45, Y * .45, Z * .45);
    const pt = (sg, ax) => [0, 1, 2].map(i => sg[i] * (i === ax ? a[i] : a[i] - r));     // 角 sg 上、落在 ax 面的那个点
    const tri = (A, B, C, n) => {const u = B.map((k, i) => k - A[i]), w_ = C.map((k, i) => k - A[i]), cr = [u[1] * w_[2] - u[2] * w_[1], u[2] * w_[0] - u[0] * w_[2], u[0] * w_[1] - u[1] * w_[0]];
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) v.push(...A, ...C, ...B); else v.push(...A, ...B, ...C);};
    for (let ax = 0; ax < 3; ax++) for (const k of [1, -1]) {                            // 六个面
      const b = (ax + 1) % 3, d_ = (ax + 2) % 3, S = (i, j) => {const o = [0, 0, 0]; o[ax] = k; o[b] = i; o[d_] = j; return pt(o, ax);}, n = [0, 0, 0]; n[ax] = k;
      tri(S(1, 1), S(-1, 1), S(-1, -1), n); tri(S(1, 1), S(-1, -1), S(1, -1), n);
      for (const j of [1, -1]) {                                                         // 这个面和下一个轴的面之间的棱
        const E = t => {const o = [0, 0, 0]; o[ax] = k; o[b] = j; o[d_] = t; return o;}, n2 = [0, 0, 0]; n2[ax] = k; n2[b] = j;
        tri(pt(E(1), ax), pt(E(-1), ax), pt(E(-1), b), n2); tri(pt(E(1), ax), pt(E(-1), b), pt(E(1), b), n2);
      }
    }
    for (const i of [1, -1]) for (const j of [1, -1]) for (const k of [1, -1]) tri(pt([i, j, k], 0), pt([i, j, k], 1), pt([i, j, k], 2), [i, j, k]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); g.translate(0, Y, 0); add(g, color, x, y, z, rx, ry, rz);
  };
  // 圆柱：中心在 (x, y, z)，默认竖着
  const cyl = (r, h, color, x, y, z, rx, ry, rz, seg = 10, r2 = r) => add(new T.CylinderGeometry(r2, r, h, seg), color, x, y, z, rx, ry, rz);
  const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0, a = 8, b = 6) => add(new T.SphereGeometry(r, a, b), color, x, y, z, 0, ry, rz, sx, sy, sz);
  const torus = (R, r, color, x, y, z, rx, ry, rz, a = 5, b = 14, arc = PI * 2) => add(new T.TorusGeometry(R, r, a, b, arc), color, x, y, z, rx, ry, rz);
  // 两点之间一根方杆
  const bar = (A, B, w, color) => {const d = new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(), g = new T.BoxGeometry(w, L, w);
    const qq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); g.applyQuaternion(qq); add(g, color, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);};
  const out = () => {const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeBoundingSphere(); g.computeBoundingBox(); return g;};
  return {add, box, cbox, cyl, ball, torus, bar, out};
}

// ---------- 木条箱：四角立柱 + 每面两道木条 + 底板 ----------
function slatCrate(k, w, h, d, c1 = WOOD3, c2 = WOOD, rows = 2) {
  k.box(w - .02, .02, d - .02, c2, 0, 0, 0);
  for (const i of [1, -1]) for (const j of [1, -1]) k.box(.03, h, .03, c2, i * (w / 2 - .03), 0, j * (d / 2 - .03));
  const sh = (h - .02) / rows - .02;
  for (let r = 0; r < rows; r++) {const y = .015 + r * (sh + .025);
    for (const j of [1, -1]) k.box(w, sh, .018, c1, 0, y, j * (d / 2 - .009));
    for (const i of [1, -1]) k.box(.018, sh, d - .036, c1, i * (w / 2 - .009), y, 0);}
}

const BUILD = {
  // 行情牌：木框大牌、两根立柱、闽南红瓦小檐，底下一道搁板放粉笔和算盘
  board(k) {
    for (const i of [1, -1]) {k.cbox(.09, 2.06, .09, WOOD2, i * .74, 0, 0); k.cbox(.13, .07, .56, WOOD2, i * .74, 0, 0); k.bar([i * .74, .07, .22], [i * .74, .42, .03], .05, WOOD2); k.bar([i * .74, .07, -.22], [i * .74, .42, -.03], .05, WOOD2);}
    k.cbox(1.4, 1.08, .045, '#7c5331', 0, .79, -.012);                                                        // 背板
    k.cbox(1.46, .08, .1, WOOD, 0, .75, .01); k.cbox(1.46, .08, .1, WOOD, 0, 1.81, .01);                       // 上下框
    for (const i of [1, -1]) k.cbox(.08, .98, .1, WOOD, i * .69, .83, .01);                                    // 左右框
    k.cbox(1.3, .035, .16, WOOD3, 0, .69, .09);                                                               // 搁板
    k.cyl(.012, .09, '#ffffff', -.5, .737, .12, 0, .3, PI / 2, 6); k.cyl(.012, .07, '#f2c14e', -.36, .737, .13, 0, -.2, PI / 2, 6); k.cbox(.12, .035, .05, '#e8d9c0', .48, .725, .11);
    // 小檐：前后两坡，一条条瓦垄，檐口一排圆瓦当
    for (const j of [1, -1]) {k.cbox(1.86, .035, .34, TILE, 0, 2.04, j * .14, j * .5, 0, 0);
      for (let i = 0; i < 9; i++) k.box(.045, .03, .34, '#d8704f', -.84 + i * .21, 2.06, j * .145, j * .5, 0, 0);}
    for (let i = 0; i < 9; i++) k.cyl(.03, .02, '#e8a07e', -.84 + i * .21, 1.99, .3, PI / 2, 0, 0, 8);
    k.cyl(.045, 1.9, '#a8462c', 0, 2.15, 0, 0, 0, PI / 2, 8); for (const i of [1, -1]) k.ball(.065, '#a8462c', i * .95, 2.17, 0, 1, 1, 1, 0, 0, 7, 5);
  },

  // 掌柜摊位：条纹遮阳棚、木柜台、后面两层货架；掌柜站在柜台和货架之间
  stall(k) {
    const W = 2.4;
    for (const i of [1, -1]) {k.box(.07, 2.12, .07, WOOD2, i * (W / 2 - .06), 0, .74); k.box(.07, 2.42, .07, WOOD2, i * (W / 2 - .06), 0, -.86);}
    // 柜台：台面 + 竖板 + 米色腰线
    k.cbox(W - .1, .06, .56, WOOD3, 0, .86, .62); k.box(W - .24, .86, .4, WOOD, 0, 0, .6);
    for (let i = 0; i < 5; i++) k.box(.03, .6, .012, WOOD2, -.86 + i * .43, .12, .803);
    k.box(W - .24, .09, .02, RED, 0, .74, .803);
    // 遮阳棚：八条红白相间，前低后高，前沿一排圆角垂片
    const n = 8, w = (W + .3) / n, ang = Math.atan2(.36, 2.0), L = 2.06;
    for (let i = 0; i < n; i++) {const x = -(W + .3) / 2 + w * (i + .5), c = i % 2 ? CREAM : RED;
      k.box(w, .03, L, c, x, 2.29, .02, ang, 0, 0); k.box(w, .12, .02, c, x, 2.0, 1.04); 
      for (const a of [0, PI]) k.add(new k.T.CircleGeometry(w / 2, 7, PI, PI), c, x, 2.0, a ? 1.03 : 1.05, 0, a, 0);}
    // 后货架：两层板，摆小布袋、茶叶罐、纸盒
    k.box(W - .24, 1.5, .04, '#c99a66', 0, .3, -.88); for (const y of [.78, 1.3]) k.box(W - .26, .035, .28, WOOD2, 0, y, -.74);
    const box3 = ['#e9b44c', '#5f9e6e', '#d9785f', '#6f9fc4', '#f0dcb4'];
    for (let i = 0; i < 5; i++) {k.box(.2, .17 + (i % 2) * .05, .18, box3[i], -.82 + i * .41, .815, -.73); if (i % 2) k.ball(.1, '#c9ab7c', -.82 + i * .41, 1.42, -.73, 1, 1.05, .85, 0, 0, 7, 5); else {k.cyl(.065, .18, box3[(i + 1) % 5], -.82 + i * .41, 1.425, -.73, 0, 0, 0, 7); k.cyl(.068, .03, '#d9b65c', -.82 + i * .41, 1.53, -.73, 0, 0, 0, 7);}}
    // 台面：盘秤、账本、算盘、小竹筐
    k.box(.2, .05, .18, '#5f8f7a', .68, .92, .62); k.cyl(.012, .09, IRON, .68, 1.01, .62, 0, 0, 0, 6); k.cyl(.1, .02, '#d8dde0', .68, 1.06, .62, 0, 0, 0, 12, .13); k.cyl(.055, .015, CREAM, .68, .945, .715, PI / 2, 0, 0, 10);
    k.box(.26, .025, .19, '#3f6f9e', -.05, .92, .62, 0, .15, 0); k.box(.24, .008, .17, '#fffaf0', -.05, .945, .62, 0, .15, 0);
    for (const i of [1, -1]) {k.box(.26, .025, .018, WOOD2, .32, .92, .62 + i * .055); k.box(.018, .025, .12, WOOD2, .32 + i * .12, .92, .62);} for (let i = 0; i < 3; i++) k.box(.03, .025, .06, '#2f3136', .25 + i * .07, .925, .62 + (i % 2) * .02);
    k.cyl(.12, .1, '#d8b377', -.68, .97, .62, 0, 0, 0, 10, .15); for (let i = 0; i < 4; i++) k.ball(.06, i % 2 ? '#f39a3d' : '#f7b548', -.68 + Math.cos(i * 1.571) * .065, 1.04, .62 + Math.sin(i * 1.571) * .065, 1, 1, 1, 0, 0, 6, 4);
    // 两只小红灯笼
    for (const i of [1, -1]) {k.ball(.1, '#e2493a', i * .9, 1.72, .9, 1, 1.1, 1, 0, 0, 7, 5); k.cyl(.045, .03, '#e5b84f', i * .9, 1.83, .9, 0, 0, 0, 6); k.box(.012, .3, .012, IRON, i * .9, 1.84, .9); k.box(.025, .1, .025, '#e5b84f', i * .9, 1.52, .9);}
  },

  // 小推车：木板车斗、两只大轮、后面一根横把手；人站 −z 那头推，车斗正好码 8 箱
  cart(k) {
    const y = .36, W = 1.0, D = .78;
    for (let i = 0; i < 5; i++) k.box(W - .02, .035, D / 5 - .008, i % 2 ? WOOD3 : '#c8935c', 0, y - .035, -D / 2 + D / 5 * (i + .5));
    for (const i of [1, -1]) {k.cbox(.04, .14, D + .04, WOOD, i * (W / 2 + .005), y - .03, 0); k.cbox(.05, .05, D + .12, WOOD2, i * .38, y - .085, -.03);}     // 侧挡板、两根长梁
    for (const j of [1, -1]) k.cbox(W, .12, .035, WOOD, 0, y - .03, j * (D / 2 + .01));
    k.cyl(.02, W + .2, IRON, 0, .24, .04, 0, 0, PI / 2, 8);
    for (const i of [1, -1]) {const x = i * (W / 2 + .09);                                                  // 木辐条轮：胎、轮圈、八根辐条、轮毂
      k.torus(.214, .026, '#34373c', x, .24, .04, 0, PI / 2, 0, 6, 18); k.torus(.185, .014, RED, x, .24, .04, 0, PI / 2, 0, 5, 18);
      for (let a = 0; a < 4; a++) k.add(new k.T.BoxGeometry(.02, .37, .026), '#e7c48f', x, .24, .04, a * PI / 4, 0, 0); k.cyl(.04, .07, '#d9b65c', x, .24, .04, 0, 0, PI / 2, 10);
      k.bar([i * .38, y - .06, -.4], [i * .38, .004, -.46], .04, WOOD2);                                      // 停车的支脚
      k.bar([i * .38, y - .06, -.4], [i * .38, .93, -.72], .045, WOOD2);}                                  // 往上抬的把手杆
    k.cyl(.022, .9, IRON, 0, .93, -.72, 0, 0, PI / 2, 8); for (const i of [1, -1]) k.cyl(.031, .16, RED, i * .37, .93, -.72, 0, 0, PI / 2, 10);
  },

  // 鲜鱼：蓝边白泡沫箱，碎冰上三条鱼
  crate_fish(k) {
    const {w, d} = CRATE, h = .22;
    k.cbox(w, .03, d, '#eef4f6', 0, 0, 0); for (const j of [1, -1]) k.cbox(w, h, .035, '#f4f8fa', 0, 0, j * (d / 2 - .0175)); for (const i of [1, -1]) k.cbox(.035, h, d - .06, '#f4f8fa', i * (w / 2 - .0175), 0, 0);
    for (const j of [1, -1]) k.box(w + .006, .035, .04, '#4f9fd0', 0, .13, j * (d / 2 - .0175)); for (const i of [1, -1]) k.box(.04, .035, d - .05, '#4f9fd0', i * (w / 2 - .0175), .13, 0);
    k.box(w - .07, .02, d - .07, '#cfe6ef', 0, .145, 0);
    for (let i = 0; i < 18; i++) {const a = (i * 37 % 100) / 100, b = (i * 61 % 100) / 100; k.box(.045, .035, .04, i % 3 ? '#e3f2f8' : '#ffffff', (a - .5) * (w - .12), .155, (b - .5) * (d - .12), i * .7, i * 1.3, .3);}
    [['#7f9db0', '#dfe8ea', -.09, .05], ['#e58a78', '#f7d9cf', .0, -.12], ['#8fa89a', '#e6ece2', .1, .1]].forEach(([c, belly, z, ry], i) => {
      const x = (i - 1) * .02, y = .205 + (i === 1 ? .012 : 0), cs = Math.cos(ry), sn = Math.sin(ry), at = (u, v = 0) => [x + u * cs + v * sn, z - u * sn + v * cs];
      k.ball(.1, c, x, y, z, 1.35, .42, .5, ry, 0, 10, 7); k.ball(.095, belly, x, y - .009, z, 1.25, .36, .515, ry, 0, 8, 6);
      let [tx, tz] = at(-.15); k.add(new k.T.ConeGeometry(.055, .08, 4), c, tx, y + .004, tz, 0, ry, -PI / 2, 1, 1, .9); [tx, tz] = at(-.01, 0); k.add(new k.T.ConeGeometry(.05, .035, 4), c, tx, y + .045, tz, 0, ry, 0, 1, 1, .2);
      for (const s of [1, -1]) {[tx, tz] = at(.1, s * .026); k.ball(.0095, '#23262b', tx, y + .018, tz, 1, 1, 1, 0, 0, 6, 4);}});
  },

  // 海鲜干货：木条箱垫麻布，虾干、鱿鱼干、干贝
  crate_dry(k) {
    const {w, d, h} = CRATE; slatCrate(k, w, .22, d);
    k.box(w - .05, .03, d - .05, '#d9bf8f', 0, .17, 0);
    for (const i of [1, -1]) {k.box(.06, .012, d - .05, '#e8d3a8', i * (w / 2 - .022), .22, 0); k.add(new k.T.BoxGeometry(.012, .075, d - .05), '#e8d3a8', i * (w / 2 + .012), .193, 0, 0, 0, i * .12);}      // 翻在箱沿上的麻布
    for (let i = 0; i < 15; i++) {const a = (i * 47 % 100) / 100, b = (i * 29 % 100) / 100; k.torus(.024, .0105, i % 2 ? '#e88a4e' : '#dc7440', -.15 + a * .13, .212 + (i % 3) * .012, (b - .5) * .24, PI / 2 + .3, 0, i * 1.1, 4, 6, 4.2);}   // 虾干
    for (let i = 0; i < 3; i++) {const x = .022, z = .075 - i * .062, y = .204 + i * .01, c = i % 2 ? '#e3bb84' : '#edcb98', t = (i - 1) * .12;       // 身子、三角鳍、须
      k.box(.07, .012, .12, c, x, y, z, .05, t, 0); k.add(new k.T.ConeGeometry(.07, .06, 4), c, x - .08 * t, y + .009, z - .078, -PI / 2, 0, 0, 1, 1, .12); for (const q of [-1, 0, 1]) k.box(.011, .007, .06, '#d7a56c', x + q * .021 + .08 * t, y - .002, z + .08, .05, q * .25, 0);}   // 鱿鱼干
    for (let i = 0; i < 11; i++) {const a = i * 2.4, r = .018 * Math.sqrt(i) * 1.1; k.cyl(.026, .024, i % 2 ? '#e6b45e' : '#d99f4a', .15 + Math.cos(a) * r, .21 + (i < 4 ? .022 : 0), Math.sin(a) * r * 1.6, .2 * (i % 3 - 1), 0, .15, 8, .023);}   // 干贝
    k.box(.1, .06, .008, CREAM, 0, .08, d / 2 + .004);
  },

  // 水果：木条箱，橙子、芒果、火龙果、葡萄
  crate_fruit(k) {
    const {w, d} = CRATE; slatCrate(k, w, .22, d, '#e0b27a', '#b98650');
    k.box(w - .05, .03, d - .05, '#86b36a', 0, .13, 0);
    [[-.16, -.09], [-.16, .02], [-.07, -.1], [-.07, .0], [-.12, -.04, 1]].forEach(([x, z, up], i) => {const y = up ? .262 : .195; k.ball(.052, i % 2 ? '#f79a33' : '#f28a24', x, y, z, 1, .95, 1, 0, 0, 8, 6); if (i > 2) k.box(.013, .008, .013, '#5c8a3c', x, y + .046, z);});
    [[.07, -.1, .3], [.155, -.07, 1.2], [.1, -.02, -.3]].forEach(([x, z, r], i) => k.ball(.055, ['#f6c445', '#f2b035', '#f5cf5a'][i], x, .2 + i * .018, z, 1.3, .82, .86, r, .1, 8, 6));
    [[-.13, .105], [.0, .1]].forEach(([x, z]) => {k.ball(.055, '#e0457b', x, .205, z, 1.15, 1, 1, .4, 0, 8, 6); for (let i = 0; i < 5; i++) {const a = i * 1.256; k.add(new k.T.ConeGeometry(.014, .045, 3), '#8fbf55', x + Math.cos(a) * .042, .232, z + Math.sin(a) * .036, Math.sin(a) * .7, 0, -Math.cos(a) * .7);}});
    for (let i = 0; i < 11; i++) {const a = i * 2.4, r = .021 * Math.sqrt(i); k.ball(.025, i % 2 ? '#7c4a9c' : '#69408c', .14 + Math.cos(a) * r, .205 + (i < 5 ? .028 : 0), .09 + Math.sin(a) * r, 1, 1, 1, 0, 0, 6, 4);} k.bar([.14, .24, .09], [.15, .285, .08], .009, '#6f8a3e');
  },

  // 纸箱：大箱叠小箱，封箱胶带、侧面标签和提手孔（数码、潮玩、手信都能用）
  crate_box(k) {
    const {w, d} = CRATE, A = '#cf9f67', B = '#dcb27c', tape = '#f0dfb8';
    k.cbox(w, .19, d, A, 0, 0, 0, 0, 0, 0, .01); k.box(.06, .004, d + .004, tape, 0, .189, 0); for (const j of [1, -1]) k.box(.06, .06, .003, tape, 0, .13, j * (d / 2));
    k.box(.11, .075, .004, '#fff8ea', .13, .05, d / 2); k.box(.075, .01, .003, '#8d99a5', .13, .1, d / 2 + .003); k.box(.055, .01, .003, '#8d99a5', .12, .08, d / 2 + .003); for (const i of [1, -1]) k.box(.004, .028, .09, '#7d5834', i * w / 2, .115, 0);
    k.cbox(.27, .105, .24, B, -.06, .19, -.02, 0, .12, 0, .008); k.box(.045, .004, .243, tape, -.06, .294, -.02, 0, .12, 0);
    k.cbox(.12, .085, .13, '#6fb0a6', .15, .19, .06, 0, -.2, 0, .008); k.box(.122, .02, .132, '#f4c95d', .15, .225, .06, 0, -.2, 0);
  },

  // 黑胶旧物：深色旧木箱，一排唱片封套竖着插，一张露出半张黑胶，旁边小收音机
  crate_old(k) {
    const {w, d} = CRATE; slatCrate(k, w, .2, d, '#9a6b43', '#7b5232');
    const cov = ['#e08a4a', '#5d8fa8', '#e9c46a', '#b8524a', '#6b9b7a', '#efe1c4', '#7a6aa0'];
    for (let i = 0; i < 7; i++) k.box(.016, .25 + (i * 3 % 4) * .006, .25, cov[i], -.185 + i * .031, .025, -.01, 0, 0, -.06 + (i % 3) * .03);
    k.cyl(.115, .006, '#26272b', -.04, .19, .06, 0, 0, PI / 2 - .02, 22); k.cyl(.038, .009, '#e08a4a', -.04, .19, .06, 0, 0, PI / 2 - .02, 14);
    k.box(.18, .02, .25, '#8a5e3a', .12, .13, 0);
    k.cbox(.16, .12, .1, '#c96f4a', .12, .15, .03, 0, -.12, 0); k.cyl(.036, .012, '#f2e3c2', .085, .215, .087, PI / 2, 0, 0, 12); k.cyl(.02, .014, '#57402e', .085, .215, .089, PI / 2, 0, 0, 10);
    k.box(.06, .03, .006, '#f2e3c2', .155, .222, .09, 0, -.12, 0); for (const i of [0, 1]) k.cyl(.011, .016, '#d9b65c', .14 + i * .034, .19, .093, PI / 2, 0, 0, 8); k.bar([.18, .27, .02], [.215, .36, .0], .006, '#c8ccd0');
    k.torus(.042, .006, '#57402e', .12, .268, .03, 0, -.12, 0, 4, 8, PI);
  },
};

function kit(T) {
  let K = CACHE.get(T); if (K) return K;
  K = {geo: {}, mat: new T.MeshStandardMaterial({vertexColors: true, roughness: .72, metalness: 0, side: T.FrontSide}), screen: null}; K.mat.name = 'trade_props'; CACHE.set(T, K); return K;
}

export function makeTradeProps(THREE, kind) {
  const K = kit(THREE), g = new THREE.Group(); g.name = 'trade_' + kind;
  if (!BUILD[kind]) {console.warn('trade_props 没有这一种：', kind); return g;}
  if (!K.geo[kind]) {const k = maker(THREE); k.T = THREE; BUILD[kind](k); K.geo[kind] = k.out();}
  const me = new THREE.Mesh(K.geo[kind], K.mat); me.name = 'body'; me.castShadow = me.receiveShadow = true; g.add(me);
  const u = g.userData; u.kind = kind; u.tris = K.geo[kind].attributes.position.count / 3;
  if (kind === 'board') {
    const s = new THREE.Mesh(K.screen || (K.screen = new THREE.PlaneGeometry(1.28, .96)), new THREE.MeshStandardMaterial({color: '#2f5347', roughness: .85}));
    s.name = 'screen'; s.position.set(0, 1.32, .014); s.receiveShadow = true; g.add(s); u.screen = s; u.tris += 2;
  }
  if (kind === 'stall') {u.keeper = [0, 0, -.08]; u.ask = [0, 0, 1.5];}
  if (kind === 'cart') {u.slots = []; for (const y of [.36, .67]) for (const z of [.19, -.19]) for (const x of [-.24, .24]) u.slots.push([x, y, z]); u.grip = [0, .93, -.72];}
  return g;
}
