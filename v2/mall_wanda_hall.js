// ---------- 万达首层的中庭主景和西门通道摆设（生图建模 12-24）----------
// 一号中庭（北，主门进来）迎客；二号中庭（中，最大）活动舞台；三号中庭（南）亲子和休息；西门通道吊灯、花箱、橱窗、指引牌
// 用法同 mall_powerlong_hall.js：挂载脚本在室内搭好后调 dressWanda(ctx, M, B, vkit, lv)，并用 HALL_FURN 标挡人。本地坐标和 v2/mall_wanda.js 一样
const RED = '#d8392f', DEEP = '#96241f', OR = '#f08a35', AM = '#ffc84f', GOLD = '#dfa44c', CREAM = '#fff0d2', WHITE = '#fff8ec', WOOD = '#a8603a', GREEN = '#3f8a4a', INK = '#2a2b2f', WARM = '#fff0c4', PI = Math.PI;
const A1 = [-18, 107], A2 = [-18, 62], A3 = [-18, -45], TOP = 15.6;

// 挡人的东西：['round', x, z, 半径] 或 ['poly', 点, 点, …]
const rect = (x0, x1, z0, z1) => ['poly', [x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const HALL_FURN = [
  ['round', A1[0], A1[1], 1.9], ...[95, 119].flatMap(z => [-25.45, -10.55].map(x => ['round', x, z, .42])),
  ['round', A2[0], A2[1], 4.7], rect(-22.2, -19, 51.6, 55.6), rect(-17, -13.8, 51.6, 55.6),
  ['round', A3[0], A3[1], 2.5], ['round', -21.6, -48, .9], ['round', -14.2, -42.4, .9], rect(-22.6, -20.4, -43, -41),
  ...[[-18, -52.2, 1], [-18, -37.8, 1], [-25, -45, 0], [-11, -45, 0]].map(([x, z, h]) => h ? rect(x - 1.1, x + 1.1, z - .35, z + .35) : rect(x - .35, x + .35, z - 1.1, z + 1.1)),
  ...[23, 33, 43, 53].flatMap(x => [rect(x - .9, x + .9, 61.4, 61.95), rect(x - .9, x + .9, 76.05, 76.6)]),
];

export function dressWanda(ctx, M, B, vkit, lv) {
  const T = ctx.THREE, own = B.own, vm = new T.MeshBasicMaterial({vertexColors: true}); vm.userData.toy = true;
  const add = (geo, mat, name, ring) => {own.geo.push(geo); const me = new T.Mesh(geo, mat); me.matrixAutoUpdate = false; me.name = name; me.userData.lv = lv; me.userData.ring = ring; B.lvMesh.push(me); B.root.add(me); me.updateMatrixWorld(true); return me;};
  // 普通字的牌子：双面
  const sign = (x, y, z, w, h, text, sub, ry, bg = RED) => {const cv = document.createElement('canvas'); cv.width = 768; cv.height = Math.max(64, Math.round(768 * h / w)); const g = cv.getContext('2d'), H = cv.height;
    g.fillStyle = bg; g.fillRect(0, 0, 768, H); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(6, 6, 756, H - 12); g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${Math.round(H * (sub ? .46 : .6))}px "Microsoft YaHei", sans-serif`; g.fillText(text, 384, H * (sub ? .39 : .52), 720); if (sub) {g.font = `${Math.round(H * .22)}px sans-serif`; g.fillText(sub, 384, H * .76, 700);}
    const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; (own.tex || []).push(tx);
    const m = new T.MeshBasicMaterial({map: tx, toneMapped: false}); m.userData.toy = true;
    for (const [a, o] of [[ry, .03], [ry + PI, -.03]]) {const q = new T.PlaneGeometry(w, h); q.rotateY(a); q.translate(x + Math.sin(ry) * o, y, z + Math.cos(ry) * o); add(q, m, '万达牌子', true);}};
  const group = (name, draw, ring = true) => {const V = vkit(T); V.frame({mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0}); V.lod = 16; draw(V); const q = V.geometry(); if (q) add(q, vm, name, ring); V.dispose();};
  // 地面圆形拼花
  const medal = (V, x, z, r, rings) => {for (const [i, [k, c]] of rings.entries()) V.cyl(x, 0, z, r * k, .006 + i * .003, c, 16);};
  const bench = (V, x, z, along) => {const [w, d] = along ? [2.0, .5] : [.5, 2.0]; V.box(x, .36, z, w, .1, d, OR); V.box(x, 0, z, w * (along ? .9 : .7), .36, d * (along ? .7 : .9), WOOD);};
  const pot = (V, x, z, r, fl, n = 7) => {V.cyl(x, 0, z, r * .7, .5, CREAM, 12, r); V.torus(x, .5, z, r, .045, GOLD, PI / 2); V.cyl(x, .47, z, r * .9, .05, '#6b4a33', 12);
    for (let i = 0; i < n; i++) {const a = i * 2.4, q = i ? r * .62 : 0, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; V.cyl(X, .5, Z, .02, .3 + (i % 3) * .08, GREEN, 5); V.ball(X, .86 + (i % 3) * .08, Z, .13, fl[i % fl.length], .8); V.ball(X + .1, .62, Z, .12, GREEN, .5);}};

  // ===== 一号中庭：迎客 =====
  group('万达一号中庭·迎客', V => {const [x, z] = A1;
    medal(V, x, z, 6.2, [[1, GOLD], [.95, '#f7dcae'], [.66, OR], [.6, CREAM], [.36, RED]]);
    // 三层花塔
    for (const [r, y, h] of [[1.8, 0, .55], [1.25, .55, .5], [.75, 1.05, .45]]) {V.cyl(x, y, z, r, h, CREAM, 20); V.torus(x, y + h, z, r, .06, GOLD, PI / 2); V.cyl(x, y + h * .35, z, r + .02, h * .25, RED, 20);
      const n = Math.round(r * 11); for (let i = 0; i < n; i++) {const a = i / n * PI * 2, X = x + Math.cos(a) * (r - .2), Z = z + Math.sin(a) * (r - .2); V.ball(X, y + h + .14, Z, .17, [RED, OR, AM, '#ff8fa8'][i % 4], .8); V.ball(X + .12, y + h + .06, Z + .08, .14, GREEN, .6);}}
    // 金杆 + 两条盘旋彩带 + 顶上大灯笼
    V.cyl(x, 1.5, z, .09, 10.2, GOLD, 8);
    for (let i = 0; i < 90; i++) {const t = i / 90, a = t * PI * 9, r = 1.5 - t * .9, y = 2.0 + t * 8.6; for (const [o, c] of [[0, RED], [PI, OR]]) V.box(x + Math.cos(a + o) * r, y, z + Math.sin(a + o) * r, .42, .16, .06, c, -a - o - PI / 2);}
    V.ball(x, 12.4, z, 1.05, RED, .85); for (const y of [11.55, 13.25]) V.cyl(x, y - .1, z, .45, .22, GOLD, 14); V.cyl(x, 13.3, z, .025, TOP - 13.3, INK, 5); for (let i = 0; i < 9; i++) V.box(x - .36 + i * .09, 10.7, z, .035, .8, .035, AM);
    // 两道迎宾门（跨步行街）
    for (const az of [95, 119]) {for (const ax of [-25.45, -10.55]) {V.cyl(ax, 0, az, .3, .35, GOLD, 12); V.cyl(ax, .35, az, .2, 3.9, RED, 12); V.torus(ax, 2.2, az, .22, .045, GOLD, PI / 2);}
      V.box(-18, 4.2, az, 15.3, .62, .34, RED); V.box(-18, 4.82, az, 15.4, .09, .42, GOLD); V.box(-18, 4.14, az, 15.4, .07, .42, GOLD);
      for (let i = 0; i < 24; i++) V.ball(-24.9 + i * .6, 4.05, az, .09, i % 2 ? AM : WARM);}
    // 上空垂下的圆片串
    for (let i = 0; i < 16; i++) {const a = i / 16 * PI * 2, X = x + Math.cos(a) * 7.2, Z = z + Math.sin(a) * 7.2, y0 = 8.2 + (i % 4) * .9; V.cyl(X, y0, Z, .012, TOP - y0, GOLD, 4);
      for (let k = 0; k < 4; k++) V.cylR(X, y0 + k * .55, Z, .26 - k * .03, .05, [RED, OR, AM][(i + k) % 3], PI / 2, 0, a, 10);}
  });
  for (const az of [95, 119]) sign(-18, 4.5, az + (az < 107 ? -.2 : .2), 4.6, .56, '欢迎光临万达广场', '', az < 107 ? PI : 0);

  // ===== 二号中庭：活动舞台 =====
  group('万达二号中庭·舞台', V => {const [x, z] = A2;
    medal(V, x, z, 7.4, [[1, GOLD], [.96, '#f7dcae'], [.72, DEEP], [.69, CREAM]]);
    V.cyl(x, 0, z, 4.5, .42, OR, 32); V.cyl(x, .42, z, 4.62, .08, GOLD, 32); V.cyl(x, .5, z, 4.5, .012, '#b8322a', 32); medal2(V, x, .512, z);
    for (let i = 0; i < 28; i++) {const a = i / 28 * PI * 2; V.ball(x + Math.cos(a) * 4.56, .22, z + Math.sin(a) * 4.56, .085, i % 2 ? AM : WARM);}
    for (let s = 0; s < 2; s++) V.box(x, 0, z - 4.75 - s * .3, 2.6, .32 - s * .16, .32, WOOD);
    // 背景板 + 灯架
    for (let i = -4; i <= 4; i++) {const u = x + i * .72, dz = 3.35 - Math.abs(i) * Math.abs(i) * .045; V.box(u, .5, z + dz, .76, 3.3 - Math.abs(i) * .16, .14, i % 2 ? RED : DEEP, i * .055); V.box(u, 3.8 - Math.abs(i) * .16, z + dz, .78, .1, .2, GOLD, i * .055);}
    for (const e of [-1, 1]) {const u = x + e * 3.75; for (const du of [-.14, .14]) V.box(u + du, .5, z + 1.6, .05, 4.1, .05, INK); for (let y = .7; y < 4.5; y += .35) V.box(u, y, z + 1.6, .3, .035, .035, INK);
      V.box(u, .5, z - .2, .55, 1.0, .45, INK); for (const y of [.75, 1.2]) V.cylR(u, y, z - .44, .15, .03, '#4a4c52', PI / 2, 0, 0, 12);}
    V.box(x, 4.55, z + 1.6, 7.8, .14, .14, INK); for (let i = 0; i < 9; i++) {const u = x - 3.2 + i * .8; V.cyl(u, 4.28, z + 1.52, .13, .26, INK, 10); V.glowH(u - .09, u + .09, z + 1.43, z + 1.61, 4.27, [WARM, '#ffd0c0', '#ffe39a'][i % 3]);}
    // 立麦、架子鼓、气球
    V.cyl(x, .5, z - 1.6, .2, .04, INK, 12); V.cyl(x, .5, z - 1.6, .022, 1.35, '#c9ccd0', 6); V.ball(x, 1.9, z - 1.6, .075, INK);
    V.cylR(x - 1.7, .98, z + 1.3, .46, .5, RED, PI / 2, 0, 0, 16); for (const [u, y, r] of [[-2.35, 1.15, .24], [-1.05, 1.15, .22], [-1.7, 1.5, .18]]) {V.cyl(x + u, y - .28, z + 1.1, r, .28, CREAM, 12); V.cyl(x + u, .5, z + 1.1, .02, y - .78, '#c9ccd0', 5);}
    for (const [u, c] of [[-2.55, GOLD], [-.85, GOLD]]) {V.cyl(x + u, .5, z + 1.55, .02, 1.3, '#c9ccd0', 5); V.cyl(x + u, 1.8, z + 1.55, .3, .02, c, 14);}
    for (const e of [-1, 1]) for (let i = 0; i < 9; i++) V.ball(x + e * (3.1 + (i % 3) * .25), .8 + i * .24, z + 2.5 - (i % 2) * .2, .22, [RED, OR, AM, WHITE][i % 4], 1.15);
    // 观众凳：左右两块，中间过道
    for (const bx of [-20.6, -15.4]) for (const bz of [52.1, 53.6, 55.1]) for (let i = -1; i <= 1; i++) {const u = bx + i * 1.05; V.cyl(u, 0, bz, .12, .4, INK, 8); V.cyl(u, .4, bz, .27, .09, (i + (bz > 53 ? 1 : 0)) % 2 ? RED : OR, 12);}
    // 上空：一大圈红灯笼 + 中心吊环
    for (let i = 0; i < 14; i++) {const a = i / 14 * PI * 2, X = x + Math.cos(a) * 8, Z = z + Math.sin(a) * 8, y = i % 2 ? 9.2 : 10.6; V.cyl(X, y + .55, Z, .012, TOP - y - .55, GOLD, 4); V.ball(X, y, Z, .55, i % 2 ? OR : RED, .85);
      for (const e of [-.5, .5]) V.cyl(X, y + e - .07, Z, .22, .14, GOLD, 10); V.box(X, y - .95, Z, .05, .4, .05, AM);}
    for (const [r, y] of [[3.6, 11.8], [2.5, 12.6], [1.4, 13.4]]) {V.torus(x, y, z, r, .09, GOLD, PI / 2); V.torus(x, y - .16, z, r, .06, WARM, PI / 2);
      for (let i = 0; i < 4; i++) {const a = i / 4 * PI * 2 + r; V.cyl(x + Math.cos(a) * r, y, z + Math.sin(a) * r, .012, TOP - y, INK, 4);}}
  });
  sign(A2[0], 3.05, A2[1] + 3.2, 4.4, .9, '周末欢乐舞台', 'WEEKEND STAGE', PI);

  // ===== 三号中庭：亲子和休息 =====
  group('万达三号中庭·亲子', V => {const [x, z] = A3;
    medal(V, x, z, 6.4, [[1, OR], [.95, '#ffe7b8']]);
    for (let i = 0; i < 22; i++) {const a = i * 2.4, r = 2.8 + (i * .73 % 2.8); V.cyl(x + Math.cos(a) * r, .012, z + Math.sin(a) * r, .35 + (i % 3) * .14, .006, [RED, AM, '#6ab8d8', '#8ac86a', '#ff9fb0'][i % 5], 14);}
    // 一棵灯树 + 树下一圈坐凳
    V.cyl(x, 0, z, 2.3, .4, WOOD, 28); V.cyl(x, .4, z, 2.42, .09, OR, 28); V.cyl(x, .49, z, 1.25, .12, GREEN, 20);
    V.cyl(x, .5, z, .46, 3.2, WOOD, 12, .3); for (let i = 0; i < 6; i++) {const a = i / 6 * PI * 2; V.cylR(x + Math.cos(a) * .7, 3.8, z + Math.sin(a) * .7, .12, 1.7, WOOD, Math.sin(a) * .7, -Math.cos(a) * .7, 0, 8);}
    V.lod = 8; for (let i = 0; i < 46; i++) {const a = i * 2.39996, t = i / 46, r = 2.7 * Math.sqrt(1 - (t * 1.7 - .8) ** 2 * .9), y = 3.8 + t * 2.6; V.ball(x + Math.cos(a) * r * .8, y, z + Math.sin(a) * r * .8, .62 - t * .15, [GREEN, '#5aa85a', OR, '#76b85a', AM][i % 5], .8);}
    for (let i = 0; i < 40; i++) {const a = i * 2.39996 + 1, r = 1.2 + (i % 5) * .34; V.ball(x + Math.cos(a) * r, 3.2 + (i % 4) * .28, z + Math.sin(a) * r, .07, WARM);}
    // 小滑梯
    const sx = -21.6, sz = -48; V.box(sx, 0, sz - .35, .9, .9, .5, RED); V.boxR(sx, .5, sz + .35, .6, .07, 1.25, AM, 0, .72, 0); for (const e of [-.34, .34]) V.boxR(sx + e, .62, sz + .35, .07, .16, 1.25, OR, 0, .72, 0); V.box(sx, .9, sz - .35, .9, .07, .5, AM);
    // 大积木和球池
    for (const [u, y, v, s, c] of [[-.3, 0, -.3, .7, '#6ab8d8'], [.45, 0, -.1, .55, RED], [-.1, 0, .5, .6, AM], [-.15, .7, -.2, .45, '#8ac86a'], [.05, 1.15, -.15, .32, OR]]) V.box(-14.2 + u, y, -42.4 + v, s, s, s, c, u);
    V.box(-21.5, 0, -42, 2.2, .06, 2.0, '#6ab8d8'); for (const [dx, dz, w, d] of [[-1.08, 0, .12, 2.0], [1.08, 0, .12, 2.0], [0, -.98, 2.2, .12], [0, .98, 2.2, .12]]) V.box(-21.5 + dx, 0, -42 + dz, w, .42, d, OR);
    for (let i = 0; i < 70; i++) V.ball(-22.45 + (i % 10) * .21 + (i % 3) * .03, .15 + (i % 4) * .05, -42.85 + Math.floor(i / 10) * .28, .11, [RED, AM, '#6ab8d8', '#8ac86a', '#ff9fb0', WHITE][i % 6]);
    // 外圈家长长椅和小花盆
    bench(V, x, -52.2, true); bench(V, x, -37.8, true); bench(V, -25, z, false); bench(V, -11, z, false);
    V.lod = 16;
    // 上空风筝和气球
    V.lod = 8; for (let i = 0; i < 18; i++) {const a = i / 18 * PI * 2, r = 4.5 + (i % 3) * 1.6, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y = 7.4 + (i % 5) * 1.15, c = [RED, OR, AM, '#6ab8d8', '#8ac86a', '#ff9fb0'][i % 6];
      V.cyl(X, y, Z, .008, TOP - y, INK, 3); if (i % 2) V.ball(X, y, Z, .36, c, 1.2); else {V.boxR(X, y, Z, .56, .56, .03, c, -a, 0, PI / 4); for (let k = 1; k <= 3; k++) V.box(X, y - .4 - k * .22, Z, .12, .08, .02, [AM, RED, WHITE][k - 1], -a);}}
  });
  sign(-14.2, 2.0, -40.9, 1.9, .5, '亲子乐园', '请家长陪同', PI, OR);

  // ===== 西门通道：吊灯串、花箱、两段橱窗、指引牌 =====
  group('万达西门通道', V => {
    for (let x = 6; x < 64; x += 5) {V.box(x, 4.62, 69, .025, .025, 13.6, GOLD); for (const [i, z] of [64.6, 69, 73.4].entries()) {const y = 4.05 - (i === 1 ? .18 : 0); V.cyl(x, y + .28, z, .008, 4.62 - y - .28, GOLD, 4);
      V.ball(x, y, z, .28, (i + x) % 2 ? RED : OR, .85); for (const e of [-.25, .25]) V.cyl(x, y + e - .03, z, .11, .06, GOLD, 8); V.box(x, y - .48, z, .03, .2, .03, AM);}}
    for (const x of [23, 33, 43, 53]) for (const [z, s] of [[61.68, 1], [76.32, -1]]) {V.box(x, 0, z, 1.8, .5, .5, RED); V.box(x, .5, z, 1.86, .05, .56, GOLD); V.lod = 8;
      for (let i = 0; i < 9; i++) {const u = x - .72 + i * .18; V.cyl(u, .52, z, .015, .3 + (i % 3) * .08, GREEN, 4); V.ball(u, .86 + (i % 3) * .08, z + (i % 2 ? .08 : -.08) * s, .12, [OR, AM, '#ff8fa8', WHITE][i % 4], .85); V.ball(u + .08, .66, z, .12, GREEN, .5);} V.lod = 16;}
    // 东头两面墙上的橱窗（那一段背后没有店）
    for (const [z, s] of [[62, 1], [76, -1]]) for (const x of [4.2, 9.8]) {V.box(x, .35, z + s * .08, 4.2, 3.0, .08, DEEP); V.box(x, .6, z + s * .13, 3.8, 2.5, .03, CREAM);
      for (const y of [.35, 3.35]) V.box(x, y, z + s * .2, 4.3, .1, .32, GOLD); for (const e of [-2.12, 2.12]) V.box(x + e, .35, z + s * .2, .1, 3.0, .32, GOLD); V.glowH(x - 1.9, x + 1.9, z + s * .17 - .06, z + s * .17 + .06, 3.3, WARM);
      for (const [i, du] of [-1.2, 0, 1.2].entries()) {const h = [.5, .75, .4][i]; V.box(x + du, .6, z + s * .28, .8, h, .3, i === 1 ? OR : RED); V.box(x + du, .6 + h, z + s * .28, .86, .05, .36, GOLD);
        if (i === 0) {V.ball(x + du, 1.34, z + s * .28, .2, '#c8823a'); V.ball(x + du, 1.64, z + s * .28, .14, '#c8823a'); for (const e of [-.1, .1]) V.ball(x + du + e, 1.77, z + s * .28, .055, '#c8823a');}
        else if (i === 1) {V.cyl(x + du, 1.4, z + s * .28, .14, .5, WHITE, 12, .22); for (let k = 0; k < 5; k++) V.ball(x + du + Math.cos(k * 1.26) * .16, 2.05 + (k % 2) * .1, z + s * .28 + Math.sin(k * 1.26) * .08, .11, [RED, AM, '#ff8fa8'][k % 3]);}
        else {for (const [y, w, c] of [[1.05, .5, AM], [1.35, .36, RED], [1.57, .24, WHITE]]) V.box(x + du, y, z + s * .28, w, y === 1.05 ? .3 : .22, .24, c);}}}
    // 立式指引牌两块
    for (const x of [8, 56]) {V.cyl(x, 0, 66.2, .26, .06, INK, 12); V.cyl(x, 0, 66.2, .05, 1.5, GOLD, 8); V.box(x, 1.5, 66.2, .1, .78, 1.5, DEEP);}
  }, false);
  for (const x of [8, 56]) sign(x, 1.9, 66.2, 1.36, .6, '中庭舞台 ▶▶', 'ATRIUM · STAGE', PI / 2);
  for (const [z, ry] of [[62.3, 0], [75.7, PI]]) sign(4.2, 2.9, z, 2.2, .4, '本周上新', '', ry, OR);
  // 通道两头横挂的指引
  sign(12, 3.75, 69, 4.2, .5, '中庭舞台 · 直街', '', PI / 2, DEEP);
}

// 舞台台面的星形拼花
function medal2(V, x, y, z) {for (let i = 0; i < 8; i++) V.box(x, y + i * .001, z, 6.2, .004, .22, i % 2 ? '#e8a84a' : '#c8482a', i * Math.PI / 8); V.cyl(x, y + .01, z, 1.1, .004, '#f2c060', 16);}
