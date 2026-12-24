// ---------- 万达专门店样式（生图建模 12-24，总策划：正红加橙，照 SM、万象城的精细度；只用普通字写店名，不画真商标）----------
// wds：正门两侧四间两头开门的沿街店（珠宝 / 咖啡 / 甜品 / 鞋），中间 2.5 米通道直穿
// wdbig：优衣库、ZARA、H&M 三间大店（门面 18 米），各自一套陈列：叠衣格架与长桌 / 深色画廊式长衣杆 / 圆衣架与配饰岛
// 坐标：u 沿门头、v 从门头（0）往店里（D）。数据里写 styled: {}, plus: 'mall_style_wd' 就生效；货品在 mall_wanda_goods.js
import {room, blocker, stand, item, goodsColors, PALG} from './mall_style.js?v=1012';
import {gold, shell} from './finish_objects.js?v=1012';
import {studio} from './retail_wear.js?v=1012';

export const RED = '#d8392f', DEEP = '#96241f', OR = '#f08a35', AMBER = '#ffc84f', CREAM = '#fff0d2', WHITE = '#fff8ec', FLOOR = '#f7e6c8', WOOD = '#a8603a', WOODL = '#d59a5c', INK = '#2a2b2f', LIGHT = '#fff3cf', GLASS = '#cfe6ee', PI = Math.PI;

// ---- 共用底子：米色地面加正红边、橙色引线；奶白墙加红墙裙、橙腰线；顶上红橙相间的飘带灯 ----
export function base(R, {floor = FLOOR, wall = WHITE, foot = RED, band = OR, ribbons = true, lane = 2.5} = {}) {
  const {B, hw, D, H} = R;
  B(floor, 0, .012, D / 2, 2 * hw - .06, .02, D - .06);
  for (const s of [-1, 1]) {B(RED, s * (hw - .2), .03, D / 2, .14, .004, D - .2); if (lane) B(OR, s * lane / 2, .03, D / 2, .07, .004, D - .2);}
  for (let v = 1.1; v < D - .6; v += 1.6) B('#f0d9b0', 0, .031, v, lane ? lane - .2 : 2 * hw - .6, .003, .03);
  for (const s of [-1, 1]) {const u = s * (hw - .05);
    B(wall, u, 0, D / 2, .05, H - .02, D - .1); B(foot, u - s * .035, 0, D / 2, .025, .34, D - .14); B(band, u - s * .035, H - .62, D / 2, .025, .2, D - .14); B(gold, u - s * .05, H - .4, D / 2, .012, .03, D - .14);}
  B('#fff4e0', 0, H, D / 2, 2 * hw, .05, D, 0, .42);
  if (ribbons) for (let v = .9, i = 0; v < D - .5; v += 1.15, i++) {B(i % 2 ? OR : RED, 0, H - .16, v, 2 * hw - .5, .14, .12); B(LIGHT, 0, H - .175, v, 2 * hw - .9, .015, .05, 0, 1.3);}
  else for (const u of [-hw * .55, 0, hw * .55]) for (let v = 1.6; v < D - .8; v += 2.4) {R.disk(INK, u, H - .1, v, .09, .1, 8); R.disk('#fff7dc', u, H - .112, v, .07, .012, 8, 1.4);}
}
// 玻璃柜：红底座、金腰线、玻璃罩（四根细框 + 顶框，看得见里面）、里面红绒垫
export function caseBox(R, u, v, wu, d, h = .78, col = RED) {
  const {B} = R; B(col, u, .03, v, wu, h - .03, d, .03); B(gold, u, h - .06, v, wu + .02, .025, d + .02); B('#7a1f26', u, h, v, wu - .06, .03, d - .06);
  for (const a of [-1, 1]) for (const b of [-1, 1]) B(gold, u + a * (wu / 2 - .015), h, v + b * (d / 2 - .015), .02, .34, .02);
  for (const b of [-1, 1]) {B(gold, u, h + .34, v + b * (d / 2 - .015), wu, .018, .02); B(gold, u + b * (wu / 2 - .015), h + .34, v, .02, .018, d);}
  B(GLASS, u, h + .352, v, wu - .05, .006, d - .05, 0, .35);
}
export function cup(R, u, y, v, col = CREAM) {R.pot(col, u, y, v, [[0, .032], [.07, .044], [.075, .046]], 8); R.disk('#6a3a22', u, y + .068, v, .038, .006, 8);}
export function stool(R, u, v, col = RED) {R.disk(col, u, .44, v, .19, .08, 12); R.disk(gold, u, .02, v, .15, .025, 12); R.B(gold, u, .02, v, .045, .42, .045);}
export function table(R, u, v, r = .33) {R.disk(WOODL, u, .72, v, r, .04, 16); R.disk(gold, u, .715, v, r + .012, .012, 16); R.B(INK, u, .02, v, .055, .7, .055); R.disk(INK, u, .02, v, .22, .025, 12);}
export function register(R, u, v, y) {const {B} = R; B(INK, u, y, v, .26, .03, .2, .006); B(INK, u, y + .03, v + .04, .045, .12, .03); B('#3a4a60', u, y + .15, v + .04, .24, .17, .025, .006, .4);}

// ================= 沿街四间 =================
function* wdStreet(O, T) {
  const {hw, D} = O, cfg = O.cfg, kind = cfg.kind, mid = D / 2, cols = goodsColors(O), Z = blocker(O), blks = [];
  const a = 1.25, b = D - 1.25, L = b - a, wallU = hw - .26;
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]); base(R);
    // 两面侧墙高处发光店名，朝着通道
    for (const s of [-1, 1]) {R.sign(s * (hw - .13), 2.55, mid, Math.min(2.9, D - 2.2), .66, O.name, cfg.en, RED, LIGHT, -s * f * PI / 2);
      for (const e of [-1, 1]) B(LIGHT, s * (hw - .12), 2.55, mid + e * (Math.min(2.9, D - 2.2) / 2 + .1), .03, .66, .04, 0, 1.2);}
    // 墙上层板（不挡地面）：橙色背板 + 三层小货
    const shelves = (s, v0, v1, type, ys = [1.0, 1.45, 1.9]) => {const u = s * wallU; B(CREAM, s * (hw - .09), .9, (v0 + v1) / 2, .03, 1.28, v1 - v0);
      for (const v of [v0, (v0 + v1) / 2, v1]) B(OR, u + s * .02, .9, v, .4, 1.3, .05);
      for (const [j, y] of ys.entries()) {B(WOODL, u, y, (v0 + v1) / 2, .36, .035, v1 - v0 - .06); B(LIGHT, u + s * .13, y - .012, (v0 + v1) / 2, .025, .012, v1 - v0 - .12, 0, 1.3);
        for (let v = v0 + .24, i = j * 3; v < v1 - .18; v += type === 'bean' ? .3 : .4, i++) if (Math.abs(v - (v0 + v1) / 2) > .12) {
          if (type === 'bean') {B(cols[i % cols.length], u, y + .035, v, .17, .22, .11, .015); B(CREAM, u - s * .09, y + .1, v, .006, .08, .075);}
          else if (type === 'jar') {R.pot(cols[i % cols.length], u, y + .035, v, [[0, .07], [.13, .075], [.16, .045], [.19, .05]], 8); R.disk(RED, u, y + .225, v, .055, .025, 8);}
          else item(R, type, i, u, y + .035, v, cols[i % cols.length]);}}};
    // 两头门边的矮展台（货朝门外）
    const ends = (draw, wu = 1.2) => {for (const v of [.62, D - .62]) for (const s of [-1, 1]) {const u = s * (hw - .2 - wu / 2); draw(u, v, wu, v < mid ? -1 : 1, s); blk(u, v, wu, .46);}};

    if (kind === 'jewel') {
      for (const s of [-1, 1]) {shelves(s, a, b, 'jewel', [1.55, 1.95]);
        const len = s > 0 ? L * .62 : L, v0 = s > 0 ? b - len : a, n = Math.max(2, Math.round(len / 1.15)), w = len / n;
        for (let i = 0; i < n; i++) {const v = v0 + (i + .5) * w, u = s * (hw - .68); caseBox(R, u, v, .58, w - .07);
          for (let q = -1; q <= 1; q++) item(R, 'jewel', i * 3 + q + 4, u, .81, v + q * (w * .26), cols[(i + q + 6) % cols.length]);
          blk(u, v, .62, w);}}
      // 收银台在右墙靠街的一头
      const cv = a + .55; B(DEEP, hw - .7, .03, cv, .5, .92, 1.0, .03); B(shell, hw - .7, .95, cv, .58, .05, 1.08); B(gold, hw - .7, .88, cv, .53, .03, 1.03); register(R, hw - .72, cv + .2, 1.0); stand(R, O, hw - .28, cv, .3); blk(hw - .5, cv, .9, 1.1);
      ends((u, v, wu, out) => {B(RED, u, .03, v, wu, .62, .42, .03); B(gold, u, .6, v, wu + .03, .025, .45); B('#7a1f26', u, .65, v, wu - .08, .03, .36);
        for (let q = 0; q < 3; q++) item(R, 'jewel', q + (out > 0 ? 3 : 0), u + (q - 1) * wu * .3, .68, v, cols[q % cols.length], 1.15);});
    } else if (kind === 'coffee') {
      // 右墙吧台：咖啡机、磨豆机、点心柜，墙上菜单板
      const u = hw - .95, v0 = a + .1, v1 = b - .1, c = (v0 + v1) / 2, len = v1 - v0;
      B(RED, u, .03, c, .56, .98, len, .04); for (let v = v0 + .14; v < v1 - .08; v += .2) B(WOOD, u - .29, .14, v, .016, .74, .07); B(shell, u - .02, 1.01, c, .66, .05, len + .08); B(gold, u, .96, c, .59, .03, len + .02);
      B('#c9ccd0', u + .06, 1.06, c + .5, .4, .36, .62, .05); B(INK, u - .12, 1.1, c + .5, .08, .06, .5); B(RED, u + .06, 1.42, c + .5, .36, .05, .58, .02); for (const e of [-.16, .16]) {R.disk(gold, u - .15, 1.15, c + .5 + e, .025, .08, 8); cup(R, u - .15, 1.06, c + .5 + e);}
      B(INK, u + .08, 1.06, c - .06, .2, .24, .2, .03); R.pot('#6a4a32', u + .08, 1.3, c - .06, [[0, .06], [.16, .1], [.17, .1]], 10);
      caseBox(R, u + .02, c - .72, .46, .74, 1.06, DEEP); for (let q = 0; q < 6; q++) {const x = u - .09 + (q % 2) * .2, v = c - .98 + Math.floor(q / 2) * .26; R.disk(WHITE, x, 1.095, v, .085, .012, 10); R.disk(['#c8823a', '#e2a452', '#8a4a2a'][q % 3], x, 1.11, v, .06, .05, 10);}
      register(R, u - .08, v0 + .2, 1.06);
      for (const [i, v] of [c - .9, c, c + .9].entries()) {R.sign(hw - .1, 1.85, v, .82, .56, ['拿铁 · 28', '手冲 · 32', '可颂 · 16'][i], ['LATTE', 'DRIP', 'CROISSANT'][i], DEEP, LIGHT, -f * PI / 2);}
      stand(R, O, hw - .36, c - .2, .3); blk(hw - .6, c, 1.25, len);
      // 左墙：小圆桌和红坐垫凳，墙上豆架
      shelves(-1, a + .3, b - .3, 'bean', [1.35, 1.8]);
      for (const v of [a + .55, mid, b - .55]) {const tu = -(hw - .9); table(R, tu, v, .3); cup(R, tu + .08, .76, v - .06); cup(R, tu - .1, .76, v + .08, RED); stool(R, tu - .02, v - .46); stool(R, tu - .02, v + .46, OR); blk(tu, v, .66, 1.3);}
      ends((x, v, wu, out) => {B(WOOD, x, .03, v, wu, .5, .42, .03); B(shell, x, .53, v, wu + .04, .03, .46);
        for (let q = 0; q < 4; q++) {B(q % 2 ? RED : OR, x - wu * .33 + q * wu * .22, .56, v + out * .08, .16, .2, .11, .015); cup(R, x - wu * .33 + q * wu * .22, .56, v - out * .1);}});
    } else if (kind === 'dessert') {
      // 右墙：糖水冷柜 + 台面上一排碗
      const u = hw - .95, v0 = a + .1, v1 = b - .1, c = (v0 + v1) / 2, len = v1 - v0;
      B(WHITE, u, .03, c, .56, .86, len, .04); B(RED, u - .29, .1, c, .016, .3, len - .1); B(OR, u - .29, .44, c, .016, .12, len - .1); B(gold, u, .87, c, .59, .03, len + .02);
      caseBox(R, u, c - .1, .54, len - .9, .9, RED);
      const FR = ['#ffb02e', '#ff6a5a', '#8ac850', '#c23a6a', '#f6e2a0', '#6a3a8a'];
      for (let v = v0 + .65, i = 0; v < v1 - .65; v += .3, i++) for (const [q, x] of [u - .12, u + .12].entries()) {R.pot(WHITE, x, .93, v, [[0, .05], [.05, .09], [.075, .1]], 10); R.disk('#fbe4b0', x, .995, v, .086, .006, 10);
        for (let k = 0; k < 3; k++) R.ball(FR[(i + q * 2 + k) % 6], x + Math.cos(k * 2.1) * .035, 1.01, v + Math.sin(k * 2.1) * .035, .025);}
      register(R, u, v0 + .22, .9); stand(R, O, hw - .36, c, .3); blk(hw - .6, c, 1.25, len);
      R.sign(hw - .1, 1.85, c - 1.0, 1.5, .5, '招牌糖水', '每日现做', DEEP, LIGHT, -f * PI / 2); R.sign(hw - .1, 1.85, c + 1.0, 1.5, .5, '芒果系列', '冰 / 热', OR, WHITE, -f * PI / 2);
      // 左墙：两组卡座
      for (const v of [a + .85, b - .85]) {const x = -(hw - .34); B(RED, x, .03, v, .44, .42, 1.5, .05); B(OR, x - .17, .45, v, .12, .6, 1.5, .05); B(gold, x - .17, 1.05, v, .14, .03, 1.52);
        const tu = -(hw - 1.0); table(R, tu, v, .34); for (const e of [-.13, .13]) {R.pot(WHITE, tu, .76, v + e, [[0, .045], [.045, .075], [.065, .08]], 10); R.disk(e < 0 ? '#ffb02e' : '#c23a6a', tu, .815, v + e, .068, .008, 10);}
        stool(R, -(hw - 1.55), v, OR); blk(-(hw - .95), v, 1.6, 1.5);}
      shelves(-1, mid - .7, mid + .7, 'jar', [1.45, 1.85]);
      ends((x, v, wu, out) => {B(RED, x, .03, v, wu, .56, .42, .03); B(shell, x, .59, v, wu + .04, .03, .46);
        for (let q = 0; q < 3; q++) {const z = x + (q - 1) * wu * .3; R.disk(WHITE, z, .62, v, .14, .02, 14); R.disk('#f6d9a0', z, .64, v, .11, .09, 14); R.disk(q === 1 ? '#c23a6a' : '#ffb02e', z, .73, v, .1, .025, 14); R.ball('#d8392f', z, .77, v, .028);}});
    } else {   // shoe
      for (const s of [-1, 1]) {const u = s * wallU, len = s > 0 ? L * .68 : L, v0 = s > 0 ? b - len : a;
        B(RED, s * (hw - .09), .34, v0 + len / 2, .03, 2.0, len);
        for (const [j, y] of [.42, .9, 1.38, 1.86].entries()) {B(WHITE, u, y, v0 + len / 2, .36, .035, len - .06); B(LIGHT, u + s * .13, y - .012, v0 + len / 2, .025, .012, len - .12, 0, 1.3);
          for (let v = v0 + .3, i = j * 2; v < v0 + len - .24; v += .46, i++) item(R, j === 3 && i % 2 ? 'bag' : 'shoe', i, u, y + .035, v, cols[i % cols.length]);}
        for (const v of [v0, v0 + len]) B(gold, u, .03, v, .38, 2.3, .03); blk(u, v0 + len / 2, .42, len);}
      // 试鞋长凳、落地镜、收银台
      for (const v of [mid - .9, mid + .9]) {const x = -(hw - 1.15); B(OR, x, .28, v, .48, .16, 1.2, .06); B(gold, x, .03, v, .4, .25, 1.0); item(R, 'shoe', v > mid ? 1 : 2, x + .5, .03, v + .2, cols[1 % cols.length]); blk(x, v, .55, 1.25);}
      B(gold, -(hw - .5), .03, mid, .05, 1.5, .52); B('#e8f4f8', -(hw - .47), .09, mid, .012, 1.38, .44, 0, .25);
      const cv = a + .5; B(DEEP, hw - .7, .03, cv, .5, .92, .96, .03); B(shell, hw - .7, .95, cv, .58, .05, 1.04); register(R, hw - .72, cv + .18, 1.0); stand(R, O, hw - .28, cv, .3); blk(hw - .5, cv, .9, 1.05);
      ends((x, v, wu, out) => {for (const [q, h] of [.3, .55, .42].entries()) {const z = x + (q - 1) * wu * .33; B(q === 1 ? OR : RED, z, .03, v, .32, h, .34, .03); item(R, q === 1 ? 'bag' : 'shoe', q, z, h + .03, v + out * .02, cols[q % cols.length], 1.1);}});
    }
    // 两头门内的圆环吊灯
    for (const v of [1.2, D - 1.2]) {B(INK, 0, H - .55, v, .012, .4, .012); R.ring(AMBER, 0, H - .56, v, .42, .03); R.ring(LIGHT, 0, H - .59, v, .42, .016);}
  }, .05 + (cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(-1.6, mid - 1.4); Z.guest(.6, 2.4); Z.guest(-.6, D - 2.2);
  return res;
}

// ================= 三间大店 =================
function* wdBig(O, T) {
  const {hw, D} = O, cfg = O.cfg, brand = cfg.brand, mid = D / 2, Z = blocker(O), blks = [];
  const PAL = goodsColors(O).concat(PALG).slice(0, 8), zara = brand === 'zara', uni = brand === 'uniqlo';
  const main = zara ? DEEP : RED, door = hw / 2;   // 两扇门大约在 ±hw/2
  const res = room(O, T, O.name, R => {
    const {B, H, f} = R, S = studio(T), blk = (u, v, wu, dv) => blks.push([u, v, wu, dv]);
    base(R, zara ? {floor: '#e8d2b4', wall: '#f4e6d4', foot: DEEP, band: DEEP, ribbons: false, lane: 0} : {floor: uni ? '#fbf0da' : FLOOR, lane: 0, ribbons: !uni});
    if (uni) for (let u = -hw + 1.2; u < hw - .9; u += 2.4) {B(RED, u, H - .12, mid, .16, .1, D - .8); B(LIGHT, u, H - .135, mid, .09, .014, D - 1.0, 0, 1.3);}
    // 后墙：店名大字 + 各家的墙面陈列
    B(zara ? '#3a2422' : CREAM, 0, 0, D - .07, 2 * hw - .12, H - .02, .06);
    const sw = 5.2; B(main, 0, H - 1.0, D - .13, sw + .5, .86, .05); R.sign(0, H - .96, D - .18, sw, .76, O.name, cfg.en, main, LIGHT); for (const e of [-1, 1]) B(LIGHT, e * (sw / 2 + .34), H - .96, D - .16, .06, .76, .05, .01, 1.3);
    // 试衣间（后墙左角三间）
    const fx = -hw + 2.0;
    for (let i = 0; i <= 3; i++) B(WOODL, fx - 1.65 + i * 1.1, 0, D - .75, .07, 2.3, 1.3, .02);
    for (let i = 0; i < 3; i++) {const u = fx - 1.1 + i * 1.1; for (let j = 0; j < (i === 1 ? 3 : 8); j++) B(j % 2 ? OR : main, u - .42 + j * .12, .14, D - 1.4, .13, 1.96, .05, .025); B(gold, u, 2.12, D - 1.4, 1.02, .035, .035);
      if (i === 1) B('#e8f4f8', u + .18, .3, D - .14, .5, 1.6, .012, 0, .25);}
    B(main, fx, 2.3, D - 1.4, 3.4, .36, .1, .02); R.sign(fx, 2.33, D - 1.47, 1.5, .3, '试 衣 间', 'FITTING', main, LIGHT); blk(fx, D - .75, 3.45, 1.35);
    // 后墙其余部分
    const w0 = fx + 1.9, w1 = hw - .25, wc = (w0 + w1) / 2, wl = w1 - w0;
    if (uni) {   // 到顶的叠衣格架
      const n = Math.floor(wl / .52), cw = wl / n;
      for (let i = 0; i <= n; i++) B(WOODL, w0 + i * cw, .08, D - .32, .035, 2.6, .44);
      for (let j = 0; j <= 5; j++) B(WOODL, wc, .08 + j * .52, D - .32, wl, .035, .46);
      for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) {const u = w0 + (i + .5) * cw, c = PAL[(i + j * 3) % 8]; for (let k = 0; k < 4; k++) B(c, u, .12 + j * .52 + k * .085, D - .34, cw - .1, .072, .34);}
      blk(wc, D - .32, wl, .5);
    } else {     // 两层挂衣杆（ZARA 疏、H&M 密）
      for (const y of zara ? [1.72] : [1.3, 2.5]) {B(gold, wc, y, D - .42, wl, .03, .03); for (let u = w0 + .25, i = 0; u < w1 - .15; u += zara ? .5 : .52, i++) {B(gold, u, y - .12, D - .42, .012, .12, .012); S.local(u, y - 1.56, D - .42, PI / 2, 1.0, () => S.shirt(zara ? ['#2a2b2f', '#f4efe6', '#8a2a2a', '#c8a878'][(i >> 2) % 4] : PAL[(i >> 1) % 8], i % 4 === 3 ? 1 : 0));}}
      if (zara) for (let u = w0 + 1.0; u < w1 - .5; u += 2.2) {B(gold, u, .12, D - .16, 1.5, .05, .12); wallLight(R, u, 2.42, D - .2);}
      blk(wc, D - .42, wl, .62);
    }
    // 两侧墙：长挂杆 + 上层叠放
    for (const s of [-1, 1]) {const u = s * (hw - .46), a = 1.0, b = s < 0 ? D - 1.9 : D - 1.1, m = (a + b) / 2, L = b - a;
      B(zara ? INK : WOODL, u, .03, m, .62, .12, L, .02); B(gold, u, 1.66, m, .03, .03, L); for (const v of [a, m, b]) B(gold, u + s * .2, .12, v, .035, 1.95, .035);
      for (let v = a + .22, i = s > 0 ? 3 : 0; v < b - .15; v += zara ? .56 : .54, i++) {B(gold, u, 1.52, v, .012, .14, .012); S.local(u, .1, v, -s * PI / 2, 1.0, () => S.shirt(zara ? ['#f4efe6', '#2a2b2f', '#c8a878', '#8a2a2a'][(i >> 2) % 4] : PAL[(i >> 1) % 8], i % 5 === 4 ? 1 : 0));}
      B(zara ? INK : WOODL, u, 2.08, m, .5, .05, L); B(LIGHT, u - s * .2, 2.06, m, .025, .02, L - .2, 0, 1.3);
      for (let v = a + .3, i = 0; v < b - .25; v += .52, i++) {if (zara && i % 2) item(R, 'bag', i, u, 2.13, v, PAL[i % 8], 1.1); else for (let k = 0; k < 3; k++) B(PAL[(i * 3 + 1) % 8], u, 2.13 + k * .07, v, .34, .06, .34);}
      R.sign(s * (hw - .1), 2.52, mid, 2.2, .46, uni ? (s < 0 ? '男 装' : '女 装') : zara ? (s < 0 ? 'MAN' : 'WOMAN') : (s < 0 ? '少 年 装' : '新 品'), '', main, LIGHT, -s * f * PI / 2);
      blk(u, m, .66, L);}
    // 中间场地
    if (uni) for (const u of [-6, -2.1, 2.1, 6]) for (const v of [3.6, 6.8]) {   // 叠衣长桌
      B(WOODL, u, .7, v, 1.5, .06, .95, .02); for (const e of [-1, 1]) B(WOOD, u + e * .68, .03, v, .07, .67, .85); B(WOOD, u, .28, v, 1.36, .04, .8);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {const x = u - .54 + i * .36, z = v - .22 + j * .44, c = PAL[(i + j * 4 + Math.round(u + v) + 16) % 8]; for (let k = 0; k < 3 + (i + j) % 2; k++) B(c, x, .76 + k * .05, z, .3, .044, .34);}
      B(PAL[(Math.round(u) + 8) % 8], u, .32, v, 1.1, .12, .6, .02); R.sign(u, .98, v - .02, .5, .2, v < 5 ? '基 础 款' : '本 季 新 品', '', RED, LIGHT); B(gold, u, .76, v, .02, .24, .02); blk(u, v, 1.5, .95);}
    else if (zara) {const set = ['#2a2b2f', '#c8a878', '#8a2a2a', '#f4efe6']; for (const u of [-5.4, -1.9, 1.9, 5.4]) {const v0 = 3.4, v1 = 6.6, m = (v0 + v1) / 2;   // 长衣杆
        for (const v of [v0, v1]) {B(INK, u, .03, v, .5, .03, .05); B(INK, u, .06, v, .03, 1.62, .03);} B(gold, u, 1.66, m, .028, .028, v1 - v0);
        const c = set[Math.round(u / 3.6 + 2) % 4];
        for (let v = v0 + .25, i = 0; v < v1 - .1; v += .46, i++) {B(gold, u, 1.52, v, .012, .14, .012); S.local(u, .1, v, PI / 2, 1.04, () => S.shirt(i % 7 === 6 ? '#f4efe6' : c, i % 3 ? 0 : 1));} blk(u, m, .65, v1 - v0);}
      for (const [u, v] of [[0, 4.2], [0, 6.4]]) {B('#2a2b2f', u, .03, v, 1.6, .36, .8, .03); B(gold, u, .39, v, 1.64, .02, .84); for (let i = 0; i < 3; i++) item(R, i === 1 ? 'shoe' : 'bag', i, u - .5 + i * .5, .41, v, set[i], 1.15); blk(u, v, 1.65, .85);}}
    else {for (const u of [-5.6, -2.2, 2.2, 5.6]) for (const v of [3.8, 7.0]) {   // 圆衣架
        const r = .62; R.ring(gold, u, 1.36, v, r, .018); B(INK, u, .03, v, .05, 1.5, .05); R.disk(INK, u, .02, v, .3, .03, 12); R.disk(AMBER, u, 1.52, v, .13, .03, 10);
        for (let i = 0; i < 8; i++) {const g = i / 8 * PI * 2; S.local(u + Math.sin(g) * r, -.2, v + Math.cos(g) * r, g + PI / 2, 1.0, () => S.shirt(PAL[(i + Math.round(u + v) + 20) % 8], 0));} blk(u, v, 1.5, 1.5);}
      for (const [u, v] of [[0, 4.4], [0, 7.2]]) {B(OR, u, .03, v, 1.3, .72, 1.3, .12); B(shell, u, .75, v, 1.36, .04, 1.36, .02);   // 配饰岛
        for (let i = 0; i < 9; i++) item(R, i % 3 === 0 ? 'bag' : i % 3 === 1 ? 'acc' : 'glasses', i, u - .38 + (i % 3) * .38, .79, v - .38 + Math.floor(i / 3) * .38, PAL[i % 8]); blk(u, v, 1.4, 1.4);}}
    // 门口两侧和正中的模特台
    for (const [u, n] of [[-hw + 1.7, 1], [0, 3], [hw - 1.7, 1]]) {const wu = n === 3 ? 2.6 : 1.2; B(zara ? INK : CREAM, u, .03, 1.2, wu, .18, .9, .05); B(main, u, .21, 1.2, wu - .1, .02, .8);
      for (let i = 0; i < n; i++) {const x = u + (i - (n - 1) / 2) * .82; S.mannequin(x, .23, 1.2, (i - (n - 1) / 2) * -.2, .92, i + (u > 0 ? 3 : u < 0 ? 1 : 5), PAL);} blk(u, 1.2, wu, .9);}
    // 收银台（后区偏右）
    const cu = hw - 3.2, cv = D - 2.5, cl = 3.0; B(main, cu, .03, cv, cl, .98, .6, .05); B(shell, cu, 1.01, cv, cl + .1, .05, .72, .02); B(gold, cu, .95, cv, cl + .04, .03, .63);
    for (let x = -cl / 2 + .2; x < cl / 2 - .1; x += .22) if (Math.abs(x) > .62) B(WOODL, cu + x, .14, cv - .31, .05, .72, .018, .008);
    R.sign(cu, .4, cv - .32, 1.1, .34, '收 银 台', 'CASHIER', main, LIGHT);
    for (const e of [-1, 1]) {register(R, cu + e * .8, cv, 1.06); stand(R, O, cu + e * .7, cv + .66, .3);} blk(cu, cv + .3, cl + .1, 1.3);
    // 吊牌
    for (const [u, t, s] of uni ? [[-4, '舒 适 内 衣', 'INNERWEAR'], [4, '轻 薄 羽 绒', 'DOWN']] : zara ? [[-3.6, '本 周 上 新', 'NEW IN'], [3.6, '皮 具 · 鞋', 'BAGS & SHOES']] : [[-4, '牛 仔 专 区', 'DENIM'], [4, '配 饰', 'ACCESSORIES']]) {
      for (const e of [-.6, .6]) B(INK, u + e, H - .5, 5.2, .012, .5, .012); R.sign(u, H - .86, 5.2, 1.6, .36, t, s, main, LIGHT);}
    R.mesh(S.finish());
  }, .06 + (cfg.lift || 0));
  for (const q of blks) Z.blk(...q);
  Z.guest(-door, 2.6); Z.guest(door, 2.6); Z.guest(-4, 5.2); Z.guest(4, 5.2); Z.guest(0, 8.4);
  return res;
}
// 墙上小射灯
function wallLight(R, u, y, v) {R.B(INK, u, y, v, .12, .06, .12); R.B(LIGHT, u, y - .012, v - .02, .08, .012, .08, 0, 1.4);}

export const STYLES = {wds: wdStreet, wdbig: wdBig};
const st = (kind, en) => ({t: 'wds', c: RED, c2: OR, kind, en}), bg = (brand, en) => ({t: 'wdbig', c: brand === 'zara' ? DEEP : RED, c2: OR, brand, en});
export const STYLED = {
  '满记甜品': st('dessert', 'DESSERT'), '满记糖水铺': st('dessert', 'DESSERT'), '鹭岛金店': st('jewel', 'GOLD & JADE'), '咖啡工坊': st('coffee', 'COFFEE ROASTERY'), '潮流鞋包': st('shoe', 'SHOES & BAGS'),
  '优衣库': bg('uniqlo', 'EVERYDAY WEAR'), '简衣库': bg('uniqlo', 'EVERYDAY WEAR'), 'H&M': bg('hm', 'FASHION'), '潮衣工场': bg('hm', 'FASHION'), 'ZARA': bg('zara', 'COLLECTION'), '都会衣橱': bg('zara', 'COLLECTION'),
};
