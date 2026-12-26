// ---------- 世茂商场里能走进去的店（地编 S1，2026-11-30）----------
// 店单 SHOPS 给 mall.js 挑铺位：每家挑「同一层、外圈直的那段、离 (x, z) 最近」的那间 8 米铺位（商场本地坐标，店面线在外圈内缩 10.8 米那条线上）；
//   mall.js 把那间铺位的店内贴图、旧招牌拿掉，橱窗中间开 1.9~2.9 米门洞，店里地面和碰撞放开（MALL.WALK）
// buildShops(H, SHOPF) 由 mall_more.js 调：H 是 mall_more 的建模 / 挡人 / 交互小工具，SHOPF[id] = {F, w}
//   每家店：两侧墙 + 后墙 + 吊顶灯带 + 地面、门头石材带 + 灯箱招牌、门框、货架陈设、收银台、店员（toyfolk）、橱窗里的陈列
//   原来走廊里的玩法搬进店里的部分（泡泡玛特盲盒机、城市书摊、闽南小吃档口）还在 mall_more.js 原来那几段，用 SHOPF 换了摆放位置
// 店内坐标：每家店自己的小坐标系 F（mall_more 的 at）——原点在店面线中点，+v 往店里（0 = 店面线，D = 后墙），u 沿店面（-hw ~ hw），高度从本层地面算
// 店名依据：百度地图「海峡世茂广场 / 世茂Emall」店铺列表（2026-11-30 查）；核不到的用业态名
import {retailAccents} from './retail_accents.js?v=1012';
import {wearStore} from './retail_wear.js?v=1012';
export const SHOPS = [
  {id: 'popmart', name: '泡泡玛特', en: 'POP MART', k: 0, x: -48, z: -41.2, kind: 'toy', biz: '潮玩盲盒', col: ['#1b1b1b', '#ffffff'],
    basis: '百度地图：泡泡玛特POPMART(世茂Emall店)，厦门海峡世茂广场 F1；原来西边核心筒南面那两台机器人商店（盲盒机）搬进店里', check: true},
  {id: 'heytea', name: '喜茶', en: 'HEYTEA', k: 0, x: 26, z: -41.2, kind: 'tea', biz: '茶饮', col: ['#2b2b2b', '#ffffff'],
    basis: '百度地图：喜茶(厦门世茂双子塔店)，演武西路 182 号海峡世茂广场 L104（一楼）；放在一楼正门东边', check: true},
  {id: 'liangliang', name: '两两书吧', en: 'BOOKS · CAFE', k: 0, x: -40, z: 35.2, kind: 'book', biz: '书店', col: ['#3a2a20', '#f3dca0'],
    basis: '百度地图：两两书吧(世茂Emall店)，世茂海峡大厦 A 座 1 层 A101；A 塔在西边，放一楼北侧西段；原来 2F 走廊的城市书摊和阅读椅搬进店里', check: true},
  {id: 'lwinsea', name: 'LWINSEA 为系', en: '女装 · 新品', k: 1, x: -34, z: 35.2, kind: 'cloth', biz: '服装', col: ['#3a3d42', '#f4efe6'],
    basis: '百度地图：LWINSEA为系(世茂Emall店)，厦门海峡世茂广场 F2', check: true},
  {id: 'lawson', name: '罗森', en: 'LAWSON', k: 1, x: 40, z: -41.2, kind: 'cvs', biz: '便利店', col: ['#2a6fbf', '#ffffff'],
    basis: '百度地图：罗森便利店(世茂双子塔店)，演武西路 180-188 号世茂Emall（地图上没写几楼，放 2F 南侧）', check: false},
  {id: 'minnan', name: '闽南小吃', en: '沙茶面 · 海蛎煎 · 土笋冻', k: 2, x: 45, z: -41.2, kind: 'food', biz: '闽南小吃', col: ['#7e1d17', '#f6dc8f'],
    basis: '实景核不到具体哪家，用业态名（百度地图上 3F 有南浦拌饭等餐饮）；原来 3F 走廊的闽南小吃档口搬进店里，美食广场桌椅留在店门口走廊', check: false},
  // 生图建模 12-12（总策划派活：商场餐饮店精修）：3F 北侧新开的店，店里的东西在 mall_food.js；店名照品类起，不用真实商标
  {id: 'yakiniku', name: '炭火烤肉', en: '自助取肉 · 按份计价', k: 2, x: -30, z: 35.2, kind: 'yakiniku', biz: '烤肉', col: ['#2b1a14', '#f4c66a'],
    basis: '业态店：百度地图上世茂 3F 是餐饮楼层；店里自助冷柜取肉、桌上炭炉自己烤（mall_food.js）', check: false},
  {id: 'hotpot', name: '川味火锅', en: '鸳鸯锅底 · 自选菜品', k: 2, x: -10, z: 35.2, kind: 'hotpot', biz: '火锅', col: ['#7a1410', '#ffd27a'],
    basis: '业态店：世茂 3F 餐饮楼层；坐下点锅底、菜品柜自取、汤面翻滚下菜（mall_food.js）', check: false},
  // 生图建模 v784 餐饮第 ③ 批（mall_food3.js）：名字避开 Codex 中山路的「鹭岛茶语」「月华沙茶面」和万象城的鹭江、海风前缀
  {id: 'chuanr', name: '老街烤串', en: '炭槽自烤 · 孜然辣椒', k: 2, x: 10, z: 35.2, kind: 'chuanr', biz: '烤串', col: ['#3a1a10', '#ffcf70'],
    basis: '业态店：世茂 3F 餐饮楼层；冷柜取串、炭槽桌上自己烤、撒孜然（mall_food3.js）', check: false},
  {id: 'teadiy', name: '椰风茶铺', en: 'DIY · 自己摇一杯', k: 2, x: 30, z: 35.2, kind: 'teadiy', biz: '茶饮', col: ['#2f8f8a', '#ffffff'],
    basis: '业态店：世茂 3F；前台拿杯、DIY 吧台自己加小料冰茶奶糖、封口摇匀（mall_food3.js）', check: false},
  {id: 'shacha', name: '八市沙茶面', en: '老汤现烫 · 自己烫', k: 2, x: -50, z: 35.2, kind: 'shacha', biz: '闽南小吃', col: ['#8a1c14', '#f2c46a'],
    basis: '业态店：世茂 3F；玻璃柜选面和料、自助烫面台竹篓烫、浇沙茶汤（mall_food3.js）', check: false},
];
// ?oldfood：3F 餐饮新店不开（对比测试用，铺位回到原来的普通店面）
if (typeof location !== 'undefined' && /[?&]oldfood\b/.test(location.search)) for (let i = SHOPS.length - 1; i >= 0; i--) if (['yakiniku', 'hotpot', 'chuanr', 'teadiy', 'shacha'].includes(SHOPS[i].kind)) SHOPS.splice(i, 1);
export const shopById = id => SHOPS.find(s => s.id === id);

import {shopFinish} from './finish_street.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
export function buildShops(H, SHOPF) {
  const {THREE, texM, signC, cvs, fit, FONT, blk, blkC, ia, standP, sitP, say, PI, rr, rn, LV, mats} = H;
  // 店里的材质一律自己建、标 toy（不让 toyfy 再往亮里提，不然白墙白柜糊成一片），自发光压低，靠颜色分层次
  const texT = (c, e) => {const m = texM(c, e); m.userData.toy = true; return m;};   // 招牌、菜单：标 toy，toyfy 不会把字糊掉（它给带贴图的材质加 mip 偏移模糊）
  // 纯色（不发光、不透明）的标 shopVC：mall_more 合并时把颜色烘进顶点色、按粗糙度/金属度并成几块网格，六家店几十种颜色只多几次绘制
  const M = (c, o = {}) => H.M(c, Object.assign({emissiveIntensity: .06}, o, {userData: {toy: true, shopVC: !o.emissive && !o.transparent}}));
  const whiteM = M('#f4f1ea', {roughness: .4}), woodM = M('#b07a4a', {roughness: .7}), woodD = M('#6b4a32', {roughness: .7}), steelM = M('#b9bfc4', {metalness: .6, roughness: .3}), darkM = M('#2a2b2f'), glassM = mats.glassM;
  const FL = ['1F', '2F', '3F'];
  const lightM = M('#fff8ec', {emissive: '#fff1d6', emissiveIntensity: 1.6});        // 吊顶灯带
  const frameM = M('#3a3d42', {metalness: .6, roughness: .35, emissiveIntensity: .15});
  const stoneM = M('#f1eee8', {roughness: .45, emissiveIntensity: .35});              // 门头石材带（和别家门头一个色）
  const out = {};
  for (const id in SHOPF) {
    const {F, w} = SHOPF[id], S = w.spec, k = w.k, hw = w.hw, D = w.D, Hc = w.y1 - w.y0, Hg = w.yg - w.y0, dh = w.dh;
    const P = (u, v, w_, h, d, y0, m, ry) => F.b(u, v, w_, h, d, y0, m, ry);
    const blkL = (u, v, wu, dv) => blk(k, ...F.p(u, v), wu, dv, F.r);     // 店里的家具挡人（u 宽、v 深）
    retailAccents({H,S,F,w,hw,D,Hc,dh,k});
    shopFinish(F,S,hw,D);
    const pal = {toy: ['#f7f4ef', '#fdfbf8'], tea: ['#c9c6bf', '#e3e0d9'], book: ['#b98a5e', '#f3ead8'], cloth: ['#c9ad85', '#efe4d4'], cvs: ['#e6e8ea', '#f7f8f9'], food: ['#c98d5e', '#f4e9d8'], yakiniku: ['#4a3022', '#e9dcc6'], hotpot: ['#5a1a14', '#efe2cc'], chuanr: ['#2e2a28', '#3a2620'], teadiy: ['#d8c4a0', '#f7f5f0'], shacha: ['#9a4a34', '#f4f1ea']}[S.kind];
    const feat = {toy: '#f9dbe6', tea: '#4a4a4c', book: '#6b4a32', cloth: '#d9c4a8', cvs: '#2a6fbf', food: '#b8332a', yakiniku: '#3a2418', hotpot: '#7a1410', chuanr: '#3a2620', teadiy: '#2f8f8a', shacha: '#8a1c14'}[S.kind];   // 后墙主题色
    const floorM = M(pal[0], {roughness: .5, emissiveIntensity: .1}), wallM = M(pal[1], {roughness: .7, emissiveIntensity: .12}), featM = M(feat, {roughness: .7, emissiveIntensity: .12});
    // ---- 壳子：地面、两侧墙、后墙、吊顶 + 三条灯带 ----
    P(0, D / 2 + .1, 2 * hw - .2, .02, D - .1, .003, floorM);
    for (const sg of [-1, 1]) P(sg * (hw - .08), D / 2 + .15, .16, Hc, D - .1, 0, wallM);
    P(0, D + .06, 2 * hw, Hc, .14, 0, featM);
    P(0, D / 2 + .1, 2 * hw - .2, .05, D, Hc - .05, M('#f4f1ea', {emissiveIntensity: .25}));
    for (const v of [2.4, 5.2]) P(0, v, 2 * hw - 2.2, .03, .18, Hc - .09, lightM);
    for (const u of [-1.6, 1.6]) {P(u, D / 2 + .3, .06, .05, D - 1.0, Hc - .14, darkM); for (let i = 0; i < 4; i++) {const v = 1.3 + i * 1.65; F.c(u, v, .07, .09, Hc - .42, Hc - .16, darkM, 10); F.c(u, v, .06, .06, Hc - .44, Hc - .42, lightM, 10);}}   // 两条黑色轨道射灯（和橱窗图里的店一样）
    // ---- 门头：石材带 + 灯箱招牌（两倍分辨率画布，8:1），门框 + 门槛 + 地垫 ----
    P(0, -.1, 2 * hw + .05, Hc - Hg + .02, .1, Hg - .01, stoneM);
    // 1F 走廊靠店面那一圈吊顶下沿离地约 5.28 米（商场外壳模型），灯箱顶要压在它下面，不然上半截被挡；2F、3F 没有这道下沿
    const lbW = Math.min(5.6, 2 * hw - 1.6), lbH = .7, lbY = Math.min(Hg + (Hc - Hg - lbH) / 2, k === 0 ? 5.18 - lbH - .04 : 99);
    // 灯箱挑出店面 0.45~0.65 米：1F 店面线外 0.38 米处有一条商场外壳模型的奶油色横带（离地 5.2 米往上），挂在它后面会被挡掉上半截；两根支架挂回门头
    P(0, -.55, lbW + .1, lbH + .08, .2, lbY - .04, M(S.col[0], {roughness: .4, emissiveIntensity: .2}));
    for (const sg of [-1, 1]) P(sg * (lbW / 2 - .4), -.28, .06, .06, .36, lbY + lbH / 2, frameM);
    const lbC = cvs(1280, 160, (q, W, Hh) => {q.fillStyle = S.col[0]; q.fillRect(0, 0, W, Hh); q.fillStyle = S.col[1]; q.textAlign = 'center'; q.textBaseline = 'alphabetic';   // 灯箱画布 1280×160（8:1）：店名 + 下面一行小字
      fit(q, S.name, W * .86, 84, W / 2, 98); q.globalAlpha = .8; fit(q, S.en, W * .8, 30, W / 2, 142, ''); q.globalAlpha = 1;});
    F.pl(0, -.655, lbW, lbH, lbY + lbH / 2, texT(lbC, .95), PI);
    for (const sg of [-1, 1]) P(sg * (dh + .05), .06, .1, Hg, .16, 0, frameM);
    P(0, .06, 2 * dh + .2, .1, .16, Hg - .1, frameM);
    P(0, .1, 2 * dh, .012, .36, 0, steelM);
    P(0, .9, Math.min(2.2, 2 * dh), .015, 1.0, .01, M('#4a4a4e', {roughness: .95, emissiveIntensity: .1}));
    // ---- 收银台（统一：门边一侧，店员面朝门口站在台子后面）----
    const cashier = (u, v, m, top) => {P(u, v, 1.5, 1.0, .65, 0, m); P(u, v, 1.6, .05, .72, 1.0, top || M('#ffffff', {roughness: .25}));
      P(u - .35, v - .05, .32, .22, .26, 1.05, darkM); P(u - .35, v - .12, .3, .2, .02, 1.3, M('#1a2a3a', {emissive: '#3a7fc0', emissiveIntensity: .9}));   // 收银机 + 屏
      P(u + .4, v, .18, .12, .18, 1.05, M('#e9e9e9')); blkL(u, v, 1.7, .9); standP(k, F, u, v + .7, PI, 1, S.col[0]);};
    // ---- 各家陈设 ----
    if (S.kind === 'toy') {           // 泡泡玛特：白色格子墙柜（一格一个盲盒）+ 中间展台 + 橱窗里一只大号小海鸥公仔
      const C5 = ['#f29bb8', '#7cc3f0', '#f6cf5a', '#8fdcc0', '#c9a0e8'];
      for (const sg of [-1, 1]) {const u = sg * (hw - .4); P(u + sg * .2, 3.95, .08, 2.5, 4.9, 0, M('#f9dbe6', {emissiveIntensity: .15})); for (const dv of [-2.45, 2.45]) P(u, 3.95 + dv, .5, 2.5, .05, 0, whiteM); P(u, 3.95, .52, .06, 4.95, 2.5, M('#1b1b1b'));   // 开放格子柜：粉色背板 + 白隔板
        for (let row = 0; row < 5; row++) {P(u, 3.95, .48, .03, 4.8, .43 + row * .42, whiteM); P(u - sg * .23, 3.95, .02, .025, 4.8, .45 + row * .42, M('#fff1d0', {emissive: '#ffd9a0', emissiveIntensity: 1.2})); for (let c = 0; c < 12; c++) P(u - sg * .05, 1.75 + c * .4, .2, .24, .2, .47 + row * .42, M(C5[(c + row + (sg > 0 ? 2 : 0)) % 5], {roughness: .45}));}
        blkL(u, 3.95, .7, 5.0);}
      P(0, 3.4, 1.9, .82, 1.1, 0, whiteM); P(0, 3.4, 2.0, .05, 1.2, .82, M('#1b1b1b'));
      for (let i = 0; i < 14; i++) P(-.75 + (i % 7) * .25, 3.15 + Math.floor(i / 7) * .5, .2, .24, .2, .87, M(C5[i % 5], {roughness: .45}));
      blkL(0, 3.4, 2.2, 1.4);
      for (const sg of [-1, 1]) {const u = sg * (dh + 1.3); P(u, .7, 1.2, .5, .9, 0, whiteM);                        // 橱窗：两个台子，各坐一只大号鹭岛小海鸥（游戏里自编的公仔）
        F.s(u, 1.0, .7, .32, M('#ffffff', {roughness: .5}), 1, .9, 1); F.s(u, 1.42, .7, .22, M('#ffffff', {roughness: .5})); F.s(u, 1.42, .52, .07, M('#f6cf5a'), 1, .6, 1.4);
        for (const e of [-.08, .08]) F.s(u + e, 1.47, .5, .03, M('#1b1b1b')); F.s(u, 1.2, .38, .09, M(C5[sg > 0 ? 0 : 1]), 1.4, .5, .5); blkL(u, .7, 1.3, 1.0);}
      cashier(hw - 1.55, D - 1.5, whiteM, M('#1b1b1b', {roughness: .3}));   // 收银台在后墙边（门口两边是橱窗台子、两侧是格子柜）
      standP(k, F, -1.2, 2.6, -PI / 2); standP(k, F, 1.0, 4.6, PI / 2, .9);
    } else if (S.kind === 'tea') {   // 喜茶：灰白极简，后墙一整排吧台 + 灯箱菜单、两台萃茶机、出杯；门口两张高桌
      const ctrM = M('#d8d6d1', {roughness: .35}), cupT = ['#f3d9a0', '#e8a6b6', '#c9e0a5', '#f0c27a'];
      P(0, D - .95, 2 * hw - 1.0, 1.05, .8, 0, ctrM); P(0, D - 1.36, 2 * hw - 1.0, .9, .02, .08, M('#b88a5a', {roughness: .6}));   // 吧台正面一溜木饰面
      for (const sg of [-1, 1]) {const u = sg * (hw - .6); F.c(u, D - 2.2, .28, .22, 0, .55, M('#2b2b2b'), 14); F.s(u, 1.05, D - 2.2, .5, M('#4f8f45', {roughness: .9, flatShading: true}), 1, 1.3, 1); blkC(k, ...F.p(u, D - 2.2), .4);} P(0, D - .95, 2 * hw - .9, .05, .9, 1.05, M('#2b2b2b', {roughness: .3}));
      for (const u of [-2.2, -1.5]) {P(u, D - 1.05, .45, .55, .45, 1.1, steelM); P(u, D - 1.3, .3, .06, .1, 1.45, darkM);}
      if(!crafted)for (let i = 0; i < 6; i++) {const u = .2 + i * .36; F.c(u, D - 1.2, .07, .055, 1.1, 1.32, M('#f7f7f5', {transparent: true, opacity: .55, roughness: .1})); F.c(u, D - 1.2, .062, .05, 1.1, 1.26, M(cupT[i % 4], {roughness: .6}));}
      P(0, D - .25, 2 * hw - 1.2, .04, .3, 1.75, ctrM); for (let i = 0; i < 18; i++) F.c(-3 + i * .35, D - .25, .06, .05, 1.79, 1.95, M('#ffffff', {roughness: .3}));   // 后墙杯架
      const menu = cvs(1024, 256, q => {q.fillStyle = '#2b2b2b'; q.fillRect(0, 0, 1024, 256); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.textBaseline = 'middle';
        [['多肉葡萄', '¥19'], ['芝芝莓莓', '¥19'], ['烤黑糖波波', '¥16'], ['纯绿妍茶后', '¥9']].forEach(([n, p], i) => {const x = 128 + i * 256; fit(q, n, 220, 40, x, 100); q.globalAlpha = .7; fit(q, p, 200, 34, x, 170, ''); q.globalAlpha = 1;});});
      F.pl(0, D - .02, 4.2, 1.05, 2.75, texT(menu, .9), PI);
      blkL(0, D - .95, 2 * hw - .8, 1.1);
      standP(k, F, -1.8, D - .45, PI, 1, '#2b2b2b'); standP(k, F, 1.0, D - .45, PI, 1, '#2b2b2b');
      for (const sg of [-1, 1]) {const u = sg * (hw - 1.1); F.c(u, 1.6, .38, .38, 1.02, 1.06, M('#f4f4f2', {roughness: .3}), 24); F.c(u, 1.6, .04, .04, 0, 1.02, steelM, 8); F.c(u, 1.6, .22, .25, 0, .02, steelM, 16);
        for (const dv of [-.7, .7]) {F.c(u, 1.6 + dv, .17, .17, .72, .76, M('#2b2b2b'), 16); F.c(u, 1.6 + dv, .025, .025, 0, .72, steelM, 6);} blkC(k, ...F.p(u, 1.6), .5);}
      standP(k, F, hw - 1.1, 2.25, PI);                                 // 窗边高桌旁站着喝的客人
      standP(k, F, -.4, D - 2.2, 0);                                   // 吧台前等单的客人
    } else if (S.kind === 'book') {  // 两两书吧：两侧 + 后墙通顶木书架（成排的书脊块），门边收银台；中间的「城市书摊」和阅读椅由 mall_more 搬进来
      const bc = ['#c0392b', '#2f6fc0', '#e8a33d', '#3f8f45', '#ece6da', '#5a4a8a', '#1d1d20', '#d86f97', '#b88f5f', '#6fb7a8'];
      const shelf = (u, v, wu, dv, along, bu, bv) => {   // 空心书柜：背板（贴墙那面）+ 两头侧板 + 顶板，书摆在层板上（bu、bv：背板在哪一边）
        if (along === 'v') {P(u + bu * (wu / 2 - .03), v, .06, 2.7, dv, 0, woodD); for (const e of [-1, 1]) P(u, v + e * dv / 2, wu, 2.7, .05, 0, woodD);}
        else {P(u, v + bv * (dv / 2 - .03), wu, 2.7, .06, 0, woodD); for (const e of [-1, 1]) P(u + e * wu / 2, v, .05, 2.7, dv, 0, woodD);}
        P(u, v, wu, .05, dv, 2.68, woodD); for (let row = 0; row < 6; row++) {const y = .12 + row * .44; P(u, v, wu + .02, .04, dv + .02, y, woodM);
          let s = -(along === 'v' ? dv : wu) / 2 + .05; const L = (along === 'v' ? dv : wu) / 2 - .05; while (s < L) {const g = Math.min(L - s, rr(.18, .42)), h = rr(.26, .36), m = M(bc[Math.floor(rn() * bc.length)], {roughness: .8});
            if (along === 'v') P(u, v + s + g / 2, wu - .08, h, g - .015, y + .04, m); else P(u + s + g / 2, v, g - .015, h, dv - .08, y + .04, m); s += g;}}};
      for (const sg of [-1, 1]) {shelf(sg * (hw - .38), 4.0, .42, 4.8, 'v', sg, 0); blkL(sg * (hw - .38), 4.0, .6, 4.9);}
      shelf(0, D - .3, 2 * hw - 1.4, .42, 'u', 0, 1); blkL(0, D - .3, 2 * hw - 1.2, .6);
      cashier(-(hw - 1.4), 1.15, woodD, woodM);
      F.c(hw - 1.1, 1.4, .3, .35, 0, .5, M('#ece6da'), 14); F.s(hw - 1.1, 1.0, 1.4, .45, M('#4f8f45', {roughness: .9, flatShading: true}));   // 门边一盆绿植
      blkC(k, ...F.p(hw - 1.1, 1.4), .45);
      standP(k, F, 2.2, 6.4, 0, 1); standP(k, F, -2.3, 2.8, -PI / 2, .95);
    } else if (S.kind === 'cloth' && !wearStore({T:THREE,S,F,hw,D,Hc,dh,blk:blkL,standP,k})) { // LWINSEA 为系：两侧墙挂衣杆、中间叠衣台、橱窗两个模特、后角试衣间 + 落地镜
      const C6 = ['#f2e4d0', '#d9b99b', '#9fb7a8', '#e8c4c4', '#3a3d42', '#c9b27a', '#ffffff', '#a8b8d8'];
      for (const sg of [-1, 1]) {const u = sg * (hw - .45); P(u, 3.6, .04, .04, 4.6, 1.65, steelM); for (const dv of [-2.2, 2.2]) P(u, 3.6 + dv, .04, 1.7, .04, 0, steelM);
        for (let i = 0; i < 26; i++) {const v = 1.45 + i * .17; P(u, v, .42, .72, .05, .88, M(C6[(i + (sg > 0 ? 3 : 0)) % C6.length], {roughness: .9})); P(u, v, .06, .1, .02, 1.6, steelM);}
        blkL(u, 3.6, .65, 4.7);}
      for (const v0 of [2.7, 4.7]) {P(0, v0, 1.6, .75, .9, 0, woodM); P(0, v0, 1.7, .04, 1.0, .75, M('#f7f2ea'));
        for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) P(-.6 + i * .3, v0 - .25 + j * .25, .26, .05, .2, .79 + (i % 2) * .05, M(C6[(i + j * 2) % C6.length], {roughness: .9}));
        blkL(0, v0, 1.9, 1.1);}
      for (const sg of [-1, 1]) {const u = sg * (dh + 1.25), m = M(C6[sg > 0 ? 2 : 3], {roughness: .9}); P(u, .75, .7, .12, .7, 0, M('#f7f2ea'));   // 橱窗模特
        F.c(u, .75, .02, .02, .12, 1.0, steelM, 6); F.c(u, .75, .2, .16, 1.0, 1.65, m, 14); F.c(u, .75, .23, .2, .55, 1.0, m, 14); F.s(u, 1.82, .75, .13, M('#f7f2ea')); blkL(u, .75, .9, .9);}
      P(hw - 1.0, D - .7, 1.4, 2.3, 1.2, 0, M('#e9dfd0'));                  // 试衣间
      P(hw - 1.0, D - 1.31, 1.2, 1.9, .03, .2, M('#c9b27a', {roughness: .95}));
      P(-(hw - .9), D - .2, .9, 1.9, .05, .1, M('#cfe6f0', {emissive: '#9fc8de', emissiveIntensity: .35, roughness: .05}));   // 落地镜
      blkL(hw - 1.0, D - .7, 1.5, 1.3);
      cashier(-(hw - 1.6), D - 1.6, M('#f7f2ea'), woodM);
      standP(k, F, 1.4, 3.6, PI / 2); standP(k, F, -1.0, 1.6, 0, .95);
    } else if (S.kind === 'cvs') {   // 罗森：后墙一排冷柜（亮灯玻璃门 + 饮料）、两排货架、门边收银台（关东煮锅、咖啡机）；墙上一圈罗森蓝
      const blue = M('#2a6fbf', {emissiveIntensity: .25}), PC = ['#e8463c', '#f6cf5a', '#3f8f45', '#2f6fc0', '#f29bb8', '#ff8a3a', '#8a5a3a', '#ffffff'];
      for (const sg of [-1, 1]) P(sg * (hw - .17), D / 2 + .2, .02, .35, D - .2, Hc - .7, blue);
      P(0, D - .17, 2 * hw - .4, .35, .02, Hc - .7, blue);
      const frM = M('#e8ecef', {metalness: .3, roughness: .4}); P(0, D - .12, 2 * hw - .6, 2.2, .08, 0, frM); P(0, D - .45, 2 * hw - .6, .3, .75, 1.9, frM); P(0, D - .45, 2 * hw - .6, .25, .75, 0, frM);
      for (const sg of [-1, 1]) P(sg * (hw - .34), D - .45, .08, 2.2, .75, 0, frM); for (let row = 0; row < 4; row++) P(0, D - .45, 2 * hw - .7, .02, .65, .3 + row * .44, M('#ffffff', {roughness: .3}));
      P(0, D - .84, 2 * hw - .8, 1.8, .02, .25, M('#dff3ff', {emissive: '#cfeaff', emissiveIntensity: 1.1, transparent: true, opacity: .55, roughness: .05}));
      for (let row = 0; row < 4; row++) for (let i = 0; i < 20; i++) F.c(-(hw - .8) + i * ((2 * hw - 1.6) / 19), D - .6, .045, .045, .32 + row * .44, .58 + row * .44, M(PC[(i + row) % PC.length], {roughness: .4}), 8);
      blkL(0, D - .45, 2 * hw - .4, .95);
      for (const u of [-1.35, 1.35]) {P(u, 4.0, .08, 1.45, 3.0, 0, whiteM); P(u, 4.0, .9, .12, 3.0, 0, blue); P(u, 4.0, .9, .03, 3.0, 1.42, whiteM);
        for (let row = 0; row < 3; row++) P(u, 4.0, .86, .025, 3.0, .14 + row * .44, whiteM);
        if(!crafted)for (const side of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) P(u + side * .25, 2.65 + i * .33, .2, .24, .24, .165 + row * .44, M(PC[(i * 3 + row + (side > 0 ? 1 : 0)) % PC.length], {roughness: .6}));
        blkL(u, 4.0, 1.1, 3.2);}
      cashier(-(hw - 1.1), 1.6, whiteM, blue);
      const su = -(hw - 1.1); P(su, 0.85, 1.4, 1.0, .6, 0, whiteM); P(su, 0.85, 1.5, .05, .66, 1.0, blue); blkL(su, 0.85, 1.6, .8);   // 收银台靠门口那头接一段副台：关东煮 + 咖啡机
      P(su - .25, 0.85, .5, .2, .38, 1.05, steelM); for (let i = 0; i < 6; i++) F.s(su - .4 + (i % 3) * .15, 1.27, 0.77 + Math.floor(i / 3) * .15, .045, M(['#f2e0b0', '#e8c070', '#ffffff'][i % 3]));
      P(su + .4, 0.85, .35, .5, .35, 1.05, darkM);
      standP(k, F, 1.35, 6.0, -PI / 2, .95); standP(k, F, -.1, 3.0, PI, 1);
    } else if (S.kind === 'food') {  // 闽南小吃：红灯笼、白瓷砖墙裙、木长凳；档口（后墙那一排）和店里两张桌子由 mall_more 搬进来
      for (const sg of [-1, 1]) {P(sg * (hw - .17), D / 2 + .2, .02, 1.1, D - .2, 0, M('#ffffff', {roughness: .2})); P(sg * (hw - .17), D / 2 + .2, .025, .06, D - .2, 1.1, M('#7e1d17'));}
      for (const [u, v] of [[-2.2, 1.6], [0, 1.6], [2.2, 1.6], [-2.2, 3.6], [2.2, 3.6]]) {F.c(u, v, .004, .004, Hc - .8, Hc - .05, steelM, 4); F.s(u, Hc - 1.05, v, .26, M('#d2382f', {emissive: '#ff3a1a', emissiveIntensity: .7}), 1, 1.1, 1);
        F.c(u, v, .1, .1, Hc - .78, Hc - .72, M('#e8c23a'), 10); F.c(u, v, .1, .1, Hc - 1.38, Hc - 1.32, M('#e8c23a'), 10);}
      for (const sg of [-1, 1]) {P(sg * (hw - .5), 1.4, .45, .45, 1.6, 0, woodM); blkL(sg * (hw - .5), 1.4, .6, 1.7); if (sg > 0) sitP(k, {p: F.p, r: F.r - PI / 2}, hw - .55, 1.4);}   // 长凳上坐一位，朝店中间
    }
    // ---- 每家一个「进店看看」：店名、楼层、业态（S2 玩法设计在这上面加正式交互）----
    ia(k, F, 0, 1.3, 1.5, () => [`逛逛${S.name}`, `${FL[k]} · ${S.biz}`], () => say(`欢迎光临${S.name}`, `${FL[k]} · ${S.biz} · 随便看看`));
    out[id] = {F, w, k, hw, D, Hc};
  }
  return out;
}
