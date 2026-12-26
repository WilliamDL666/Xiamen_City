// ---------- 中华城沿街样板店（生图建模 12-24）：砖橙 + 厦门花砖的骑楼风，两头开门（街上、室内主街）----------
// 坐标：u 沿门头、v 从街面（0）到室内门（D）。中间 2.5 米通道直穿；高柜只贴两侧墙；收银台在右侧墙中段，上面是发光店名；
// 两头靠门两侧只放 1.1 米以下的矮展台。数据里写 styled: {}, plus: 'mall_style_zh' 就生效（mall_core.js 会把 STYLED 并进去）。
// 面数：每间要在 4.5 万以内（总策划），小货品全用低面数画法，不用球。
import {pastry} from './mall_showcase.js?v=1012';
import {room, blocker, stand, goodsColors} from './mall_style.js?v=1012';
import {gold, shell} from './finish_objects.js?v=1012';

const BRICK = '#c8593a', GREEN = '#2f6b58', TILE = '#fff1d6', WOOD = '#9a6238', WOODL = '#c08850', WICKER = '#b8874a', INK = '#2a2b2f', LIGHT = '#fff3cf', CEIL = '#fbebcc';

// 小货品：kind = jewel 首饰架 / watch 表枕 / bakery 面包 / beauty 瓶子
function ware(R, kind, i, u, y, v, col, strap) {
  const {B} = R, k = i % 3;
  if (kind === 'jewel') {R.pot(k === 1 ? '#7a2438' : '#3a4a5a', u, y, v, [[0, .06], [.035, .028], [.13, .075], [.18, .024]], 8);
    B(gold, u, y + .125, v - .076, .085, .008, .006); B(col, u, y + .095, v - .08, .03, .03, .012); for (const e of [-1, 1]) B(gold, u + e * .042, y + .133, v - .068, .008, .045, .006);}
  else if (kind === 'watch') {B('#f2e2c4', u, y, v, .1, .065, .09); B(strap || INK, u, y + .065, v, .04, .014, .15); R.disk(k ? gold : '#d8dce0', u, y + .079, v, .045, .012, 8); R.disk('#fdf8ec', u, y + .091, v, .033, .003, 8);}
  else if (kind === 'bakery' && Math.abs(u)<R.hw-.45)pastry(R,i,u,y,v);
  else if (kind === 'bakery') {
    if (k === 0) {B('#b8742e', u, y, v, .2, .07, .12); B('#e2a452', u, y + .07, v, .16, .045, .095);}
    else if (k === 1) {for (const e of [-.055, .055]) R.pot('#d8944a', u + e, y, v, [[0, .045], [.03, .062], [.07, .042], [.085, .008]], 8);}
    else {B('#c8883e', u, y, v, .065, .06, .26); for (const e of [-.075, 0, .075]) B('#f2cc84', u, y + .06, v + e, .048, .008, .022);}}
  else {R.pot(col, u, y, v, [[0, .042], [.12 + k * .03, .042], [.145 + k * .03, .018]], 8); B(gold, u, y + .143 + k * .03, v, .032, .045, .032); B(TILE, u, y + .045, v - .043, .045, .045, .004);}
}
// 花砖：米底，砖橙菱花隔行换深浅，四角绿色小方块
function tiles(R) {
  const {B, hw, D} = R, nu = Math.round(2 * hw / .62), nv = Math.round(D / .62), su = (2 * hw - .08) / nu, sv = (D - .08) / nv, r = Math.min(su, sv);
  B(TILE, 0, .012, D / 2, 2 * hw - .06, .022, D - .06);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {const u = -hw + .04 + su * (i + .5), v = .04 + sv * (j + .5);
    R.disk((i + j) % 2 ? BRICK : '#d8743f', u, .0342, v, r * .34, .0008, 4); if (i && j) R.disk(GREEN, u - su / 2, .0342, v - sv / 2, r * .13, .001, 4);}
}
const lantern = (R, u, v, y = 2.74) => {R.B('#3a2a24', u, y + .4, v, .014, R.H - y - .42, .014);
  R.pot('#e8663c', u, y, v, [[0, .07], [.04, .12], [.2, .23], [.34, .13], [.4, .05]], 10, .75);
  R.B(gold, u, y - .02, v, .15, .025, .15); R.B(gold, u, y + .4, v, .11, .025, .11); R.B(BRICK, u, y - .2, v, .025, .18, .025);};

export const STYLES = {
  *zh(O, T) {
    const {hw, D} = O, cfg = O.cfg, kind = cfg.kind, W = 2 * hw, cols = goodsColors(O), Z = blocker(O), lift = .05 + (cfg.lift || 0), mid = D / 2;
    const a = 1.15, b = D - 1.15, L = b - a, gap = 1.0;   // 侧墙高柜从 a 到 b；收银台那一段（mid ± gap）不做底柜
    const isles = [], stands = [];
    const res = room(O, T, O.name, R => {
      const {B, H} = R; let n = 0;
      tiles(R);
      B(CEIL, 0, H, mid, W, .05, D, 0, .42);
      for (const u of [-hw * .5, hw * .5]) for (const v of [2, mid, D - 2]) R.disk('#fff7dc', u, H - .012, v, .1, .012, 8, 1.4);
      // 两侧墙高柜
      for (const s of [-1, 1]) {const u = s * (hw - .24);
        B(cfg.c, s * (hw - .05), 0, mid, .05, 2.78, D - .1);
        const parts = s > 0 ? [[a, mid - gap], [mid + gap, b]] : [[a, b]];
        for (const [p, q] of parts) {B(WOOD, u, .03, (p + q) / 2, .36, .55, q - p); B(shell, u, .58, (p + q) / 2, .39, .03, q - p);
          for (let v = p + .2; v < q - .1; v += .38) ware(R, kind, n++, u, .61, v, cols[n % cols.length], cfg.strap);
          for (const y of [1.14, 1.7]) {B(WOODL, u, y, (p + q) / 2, .34, .04, q - p); for (let v = p + .2; v < q - .1; v += .38) ware(R, kind, n++, u, y + .04, v, cols[n % cols.length], cfg.strap);}}
        for (const v of [a, mid - gap, mid + gap, b]) B(WOOD, u, .03, v, .38, 2.26, .045);
        B(BRICK, s * (hw - .26), 2.29, mid, .44, .1, L + .1); B(LIGHT, s * (hw - .1), 2.24, mid, .03, .03, L - .2, 0, 1.2);
        for (let v = a + .1; v < b; v += .2) B(v % .4 < .2 ? WOOD : WOODL, s * (hw - .085), 2.42, v, .03, .85, .08);}
      // 收银台：右侧墙中段，店员站在台后
      B(cfg.c, hw - .84, .06, mid, .5, .9, 1.7, .04); B(shell, hw - .84, .96, mid, .58, .05, 1.78); B(gold, hw - .84, .9, mid, .53, .035, 1.73);
      for (let v = mid - .7; v < mid + .75; v += .2) B(WOODL, hw - 1.095, .16, v, .016, .66, .05);
      B(INK, hw - .8, 1.01, mid + .45, .2, .2, .24); ware(R, kind, 1, hw - .84, 1.01, mid - .5, cols[0], cfg.strap);
      stand(R, O, hw - .36, mid, .3);
      // 发光店名：两面侧墙高处各一块，朝着通道
      for (const s of [-1, 1]) {const yaw = -s * R.f * Math.PI / 2; R.sign(s * (hw - .13), 2.45, mid, 2.6, .62, O.name, cfg.en, cfg.c, LIGHT, yaw);
        for (const e of [-1, 1]) B(LIGHT, s * (hw - .12), 2.44, mid + e * 1.4, .03, .64, .04, 0, 1.2);}
      // 四个中岛：通道两边各两个
      for (const s of [-1, 1]) for (const v of [2.4, D - 2.4]) {const u = s * 1.78; isles.push([u, v]);
        B(BRICK, u, .03, v, .92, .7, 1.04, .03); B(shell, u, .73, v, 1.0, .04, 1.12); B(gold, u, .03, v, .95, .05, 1.07); B(TILE, u, .77, v, .4, .17, .52);
        for (const du of [-.34, .34]) for (const dv of [-.36, 0, .36]) ware(R, kind, n++, u + du, .77, v + dv, cols[n % cols.length], cfg.strap);
        for (const dv of [-.15, .15]) ware(R, kind, n++, u, .94, v + dv, cols[n % cols.length], cfg.strap);
        if (kind === 'bakery') for (const dv of [-.36, .36]) R.pot(WICKER, u - .34, .7, v + dv, [[0, .08], [.09, .13], [.1, .12]], 10);}
      // 两头门边的矮展台（货朝门外）
      for (const v of [.55, D - .55]) for (const s of [-1, 1]) {const wu = 1.4, u = s * (hw - .25 - wu / 2), out = v < mid ? -1 : 1; stands.push([u, v, wu]);
        B(BRICK, u, .03, v, wu, .46, .42); B(shell, u, .49, v, wu + .06, .035, .48); B(TILE, u, .525, v - out * .1, wu - .2, .16, .18);
        for (let x = -wu / 2 + .2; x <= wu / 2 - .18; x += .33) {ware(R, kind, n++, u + x, .525, v + out * .1, cols[n % cols.length], cfg.strap); ware(R, kind, n++, u + x, .685, v - out * .1, cols[n % cols.length], cfg.strap);}}
      // 红灯笼：两头门内各两盏
      for (const v of [1.0, D - 1.0]) for (const s of [-1, 1]) lantern(R, s * hw * .42, v);
    }, lift);
    for (const [u, v] of isles) Z.blk(u, v, 1.0, 1.12);
    for (const [u, v, wu] of stands) Z.blk(u, v, wu, .46);
    for (const s of [-1, 1]) Z.blk(s * (hw - .24), mid, .4, L);
    Z.blk(hw - .56, mid, 1.1, 1.8);
    Z.guest(-2.9, mid); Z.guest(.7, 3.3); Z.guest(-.7, D - 2.9);
    return res;},
};
const zh = o => ({t: 'zh', c2: GREEN, ...o});
export const STYLED = {
  '珠宝': zh({kind: 'jewel', c: '#b9502f', en: 'GOLD & JADE'}),
  '腕表': zh({kind: 'watch', c: '#8f3a24', en: 'WATCHES', strap: '#5a3424'}),
  '面包店': zh({kind: 'bakery', c: '#c8683a', en: 'ARCADE BAKERY'}),
  '筼筜美妆': zh({kind: 'beauty', c: BRICK, en: 'YUNDANG BEAUTY'}),
};
