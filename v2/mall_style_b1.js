// 磐基 B1 店内（生图建模 12-23 铺开）：饮品甜品烘焙、面馆餐室、花店、书店文具、超市；美妆、眼镜用 mall_style.js 的通用店
// 和 mall_style.js 同一套部件；每家主色、后墙、摆法、招牌货都不一样
import {gold, shell, jade, amber, oak, tea, printWall, carpet, bottle, book, cup, penCup, readingLamp} from './finish_objects.js?v=1012';
import {paddedSeat} from './finish_boutique.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {room, floorCeil, sideWalls, counter, pendant, stand, blocker, bunch as posy_, wine, PI, PALG} from './mall_style.js?v=1012';

const ebony = '#392737', cream = '#ffeac6', light = '#fff3ca', ink = '#263344', wood = '#89462b', woodL = '#c98a52', steel = '#c9ccd0';
const lum = c => {const n = parseInt(c.slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255;};
const inkOn = c => lum(c) > .62 ? ink : light;
const priceList = (O, n) => (O.goods || []).filter(g => g.p).slice(0, n).map(g => [g.n.replace(/（.*）/, ''), '¥' + g.p]);
// 头顶：店名大招牌 + 价目牌
function topBoard(R, O, cfg, cw) {
  const {B, D, H, hw} = R, c = cfg.c, sw = Math.min(3.0, 2 * hw - .7);
  B(c, 0, 0, D - .08, 2 * hw - .1, H, .08); B(gold, 0, H - .3, D - .14, 2 * hw - .14, .05, .06);
  R.sign(0, H - .92, D - .19, sw, .58, O.name, cfg.en, c, inkOn(c)); for (const e of [-1, 1]) B(light, e * (sw / 2 + .11), H - .95, D - .17, .045, .62, .04, .01, 1.2);
  const items = priceList(O, 4), bw = Math.min(1.25, (cw + .2) / Math.max(1, items.length) - .06);
  if (bw > .6) items.forEach(([n, p], i) => R.sign((i - (items.length - 1) / 2) * (bw + .08), H - 1.27, D - .19, bw, .26, n + '  ' + p, '', ebony, cream));
}
// 同业态的另两种后墙（w = 1、2）：招牌货和摆法分开
const hoopB = (R, u, y, v, r, col, th, n = 14) => R.k.line(col, Array.from({length: n}, (_, i) => [R.f * (u + r * Math.cos(i / n * 6.2832)), y + r * Math.sin(i / n * 6.2832), -v]), th, 4, 0, true);
const face = (R, u, y, v, rx, ry, col, seg = 20) => R.k.ball(col, R.f * u, y, -v, rx, ry, .02, seg);
function cafeBackVar(R, kt, k3, w, cfg, span, top) {
  const {B, D, k, f} = R, z = D - .14, zs = D - .28, row = (step, m, fn) => {for (let u = -span / 2 + m, i = 0; u <= span / 2 - m + .01; u += step, i++) fn(u, i);};
  if (k3 === 'tea' && w === 1) {   // 冷泡茶：木墙 + 滴滤塔 + 一排冷泡瓶
    B(woodL, 0, .95, z, span, top - .95, .03); B(oak, 0, 1.36, zs, span, .045, .3, .01);
    row(.34, .2, (u, i) => R.pot(['#c8782a', '#8a9a2a', '#a8481e'][i % 3], u, 1.0, zs, [[0, .075], [.2, .08], [.25, .035], [.31, .035, 1, cream]], 10));
    row(.95, .45, (u, i) => {for (const e of [-.2, .2]) B(gold, u + e, 1.4, zs, .028, .86, .028); B(gold, u, 2.24, zs, .48, .035, .16); R.ball('#d8f0f6', u, 2.07, zs, .14); R.pot(['#c8782a', '#8a9a2a'][i % 2], u, 1.66, zs, [[0, .02], [.1, .1], [.22, .09], [.24, .02]], 12); R.pot('#a8581e', u, 1.41, zs, [[0, .1], [.14, .12], [.18, .06]], 12);});
    return true;}
  if (k3 === 'tea' && w === 2) {   // 云间：三个圆月窗里摆茶壶，上下几团云
    B(cream, 0, .95, z, span, top - .95, .03);
    const n = Math.max(2, Math.floor(span / 1.5));
    for (let j = 0; j < n; j++) {const u = -span / 2 + (j + .5) * span / n, r = Math.min(.52, span / n / 2 - .1), y = 1.68; face(R, u, y, D - .17, r, r, cfg.c, 28); hoopB(R, u, y, D - .2, r, gold, .026, 24);
      B(oak, u, y - r * .5, D - .27, r * 1.6, .035, .2, .006);
      for (const [e, c] of [[-.45, cream], [0, gold], [.45, '#f4d6c0']]) {const x = u + e * r, y0 = y - r * .5 + .035; R.pot(c, x, y0, D - .27, [[0, .05], [.05, .09], [.11, .085], [.15, .03], [.18, .025]], 12); B(c, x + .11, y0 + .07, D - .27, .07, .022, .022);}}
    row(.55, .2, (u, i) => {for (const [du, dv, r] of [[0, 0, .14], [.13, -.02, .1], [-.13, -.02, .095]]) R.ball('#fdfaf2', u + du, (i % 2 ? 1.04 : top - .1) + dv, D - .2, r);});
    return true;}
  if (k3 === 'dessert' && w === 1) {   // 整只蛋糕墙
    B(cream, 0, .95, z, span, top - .95, .03);
    for (const [j, y] of [1.12, 1.72].entries()) {B(gold, 0, y, zs, span, .028, .3, .006);
      row(.6, .32, (u, i) => {const c = ['#f4a0b4', '#6a3a24', '#fff1d8', '#9ac86a', '#f2b84a'][(i + j * 2) % 5]; R.disk(shell, u, y + .05, zs, .2, .022, 16); R.pot(c, u, y + .072, zs, [[0, .16], [.15, .16, 1, shell], [.19, .15], [.2, .01]], 16); R.ball('#d8342c', u, y + .31, zs, .045); for (let q = 0; q < 6; q++) R.ball(shell, u + .11 * Math.cos(q * 1.047), y + .275, zs + .11 * Math.sin(q * 1.047), .028);});}
    return true;}
  if (k3 === 'dessert' && w === 2) {   // 海浪纹 + 一排冰淇淋桶
    B('#bfe4ee', 0, .95, z, span, top - .95, .03);
    for (const [j, c] of ['#2a7a9a', '#ffffff', '#4fa8c0'].entries()) {const y = 1.82 + j * .17; k.line(c, Array.from({length: 33}, (_, i) => {const u = -span / 2 + i / 32 * span; return [f * u, y + Math.sin(i * .9 + j) * .06, -(D - .18)];}), .032, 4);}
    B(shell, 0, 1.2, zs, span, .045, .32, .008);
    row(.42, .22, (u, i) => {const c = ['#f4a0b4', '#8ac8a0', '#f6d06a', '#8a5a3a', '#fff1d8', '#c890d8'][i % 6]; R.pot(i % 2 ? '#2a7a9a' : shell, u, 1.245, zs, [[0, .11], [.22, .14], [.24, .15, 1, gold]], 14); R.ball(c, u, 1.52, zs, .12); R.ball(c, u + .05, 1.62, zs, .075);});
    return true;}
  if (k3 === 'bakery' && w === 1) {   // 砖炉
    B('#b8603a', 0, .95, z, span, top - .95, .03); for (let y = 1.08, q = 0; y < top - .05; y += .15, q++) {B('#e8c8a8', 0, y, D - .158, span, .012, .005); for (let u = -span / 2 + (q % 2 ? .2 : .42); u < span / 2; u += .46) B('#e8c8a8', u, y, D - .158, .012, .15, .005);}
    const r = .6, cy = 1.45; face(R, 0, cy, D - .18, r + .1, r + .02, cream, 28); face(R, 0, cy, D - .21, r, r - .08, '#3a1a10', 28); B(cream, 0, .95, D - .25, 1.6, .28, .2, .02);
    for (let i = 0; i < 7; i++) R.ball(['#ff7a1a', '#ffb02a', '#ffd86a'][i % 3], -.3 + i * .1, 1.32 + (i % 2) * .08, D - .24, .085 - Math.abs(i - 3) * .008);
    for (const s of [-1, 1]) {const x0 = 1.1, x1 = span / 2 - .1; if (x1 - x0 < .5) continue; for (const y of [1.15, 1.7]) {B(oak, s * (x0 + x1) / 2, y, zs, x1 - x0, .045, .32, .008); for (let u = x0 + .2, i = 0; u < x1 - .1; u += .34, i++) R.pot(['#d89a4a', '#c07a32', '#e8b860'][i % 3], s * u, y + .045, zs, [[0, .1], [.07, .13], [.13, .09], [.16, .01]], 10);}}
    return true;}
  if (k3 === 'bakery' && w === 2) {   // 条纹小棚 + 藤篮法棍
    B(cream, 0, .95, z, span, top - .95, .03); row(.28, .14, (u, i) => {B(i % 2 ? cream : cfg.c, u, top - .16, D - .27, .28, .15, .26, .004); R.ball(i % 2 ? cream : cfg.c, u, top - .16, D - .39, .075);});
    row(.66, .36, (u, i) => {for (const [j, y] of [1.0, 1.55].entries()) {R.pot(woodL, u, y, zs, [[0, .18], [.2, .24], [.23, .25, 1, wood]], 12);
      if ((i + j) % 2) for (let q = 0; q < 5; q++) R.pot(q % 2 ? '#d89a4a' : '#c07a32', u - .14 + q * .07, y + .1, zs + (q % 2) * .06 - .03, [[0, .02], [.05, .035], [.32, .035], [.38, .012]], 8);
      else for (let q = 0; q < 5; q++) R.ball(q % 2 ? '#e8b860' : '#c98a3a', u + [-.12, .12, 0, -.06, .07][q], y + [.24, .24, .27, .33, .34][q], zs, .085);}});
    return true;}
  if (k3 === 'coffee' && w === 1) {   // 豆仓玻璃筒
    B('#2f5a4a', 0, .95, z, span, top - .95, .03); B(oak, 0, 1.12, zs, span, .06, .34, .01); B(oak, 0, top - .12, zs, span, .06, .34, .01);
    row(.4, .22, (u, i) => {const h = .3 + ((i * 7) % 5) * .1, c = ['#5a3320', '#7a4a26', '#3f2416', '#8a5a2a'][i % 4]; R.pot(gold, u, 1.18, zs, [[0, .13], [.07, .12]], 14); R.pot(c, u, 1.25, zs, [[0, .11], [h, .11, 1, '#dff0ee'], [.78, .11], [.8, .01]], 14); R.pot(gold, u, 2.03, zs, [[0, .125], [.07, .1], [.1, .02]], 14);});
    return true;}
  if (k3 === 'coffee' && w === 2) {   // 甜甜圈架
    B(cream, 0, .95, z, span, top - .95, .03);
    for (const [j, y] of [1.22, 1.68, 2.14].entries()) {if (y > top - .08) break; B(oak, 0, y - .17, zs, span, .035, .2, .006); B(gold, 0, y + .01, D - .22, span, .018, .018);
      row(.36, .2, (u, i) => {const c = ['#f4a0b4', '#6a3a24', '#fff1d8', '#f6d06a', '#d89a4a'][(i + j * 2) % 5]; hoopB(R, u, y, D - .25, .09, '#d89a4a', .048, 12); hoopB(R, u, y, D - .285, .09, c, .032, 12);});}
    return true;}
  return false;
}
// 后墙（招牌和价目下面 0.95～2.85 米）按小类
function cafeBack(R, kt, k3, cw, hw, cfg) {
  const {B, D, H, k, f} = R, top = H - 1.34, span = Math.min(2 * hw - .6, 8);
  if (cfg.w && cafeBackVar(R, kt, k3, cfg.w, cfg, span, top)) return;
  if (k3 === 'coffee') {B(tea, 0, .95, D - .14, span, top - .95, .03);
    for (const [j, y] of [1.45, 2.05].entries()) {B(oak, 0, y, D - .3, span, .045, .28, .01); for (let u = -span / 2 + .18, i = j; u < span / 2 - .1; u += .26, i++) {if (i % 5 === 4) {R.pot(gold, u, y + .045, D - .3, [[0, .08], [.2, .085], [.22, .03], [.26, .03]], 8);} else {B(PALG[i % 8], u, y + .045, D - .3, .17, .24, .11, .02); B(cream, u, y + .11, D - .362, .11, .08, .008);}}}}
  else if (k3 === 'tea') {B(cream, 0, .95, D - .14, span, top - .95, .03);
    for (let y = 1.2; y < top - .3; y += .42) {B(oak, 0, y, D - .28, span, .04, .24, .008); for (let u = -span / 2 + .22, i = Math.round(y * 5); u < span / 2 - .12; u += .34, i++) R.pot(i % 3 ? wood : gold, u, y + .04, D - .28, [[0, .1], [.03, .115], [.24, .115], [.26, .09], [.3, .09, 1, gold], [.32, .03]], 10);}}
  else if (k3 === 'juice') {const n = Math.max(2, Math.floor(span / .9)); for (let j = 0; j < n; j++) {const u = -span / 2 + (j + .5) * span / n, wu = span / n - .1; for (let q = 0; q < 3; q++) {const y = 1.0 + q * .5; if (y > top - .4) break; B(woodL, u, y, D - .28, wu, .2, .3, .02);
        const col = ['#ff9a2a', '#f2687a', '#7cc242', '#ffd24a', '#c84a7a'][(j + q) % 5]; for (let i = 0; i < 3; i++) R.ball(col, u - wu * .28 + i * wu * .28, y + .27, D - .3, .09);}}}
  else if (k3 === 'bakery') {B(tea, 0, .95, D - .14, span, top - .95, .03);
    for (let y = 1.05; y < top - .35; y += .45) {B(oak, 0, y, D - .34, span, .045, .38, .01); B(light, 0, y + .38, D - .17, span - .2, .02, .02, 0, 1.3); for (let u = -span / 2 + .2, i = Math.round(y * 4); u < span / 2 - .15; u += .32, i++) B(['#d89a4a', '#c07a32', '#e8b860', '#a8642a'][i % 4], u, y + .045, D - .36, i % 3 ? .24 : .1, i % 3 ? .13 : .28, .2, .06);}
    for (let u = -span / 2; u <= span / 2 + .01; u += span / Math.max(2, Math.round(span / 2))) B(gold, u, .95, D - .38, .035, top - .95, .34, .006);}
  else {const n = Math.max(1, Math.floor(span / 1.3)); for (let j = 0; j < n; j++) {const u = -span / 2 + (j + .5) * span / n, aw = Math.min(1.0, span / n - .2), r = aw / 2, cy = top - r - .05;   // 甜品：拱形亮龛
      B(cream, u, .95, D - .14, aw, cy - .95, .03); for (let q = 0; q < 6; q++) {const a = q / 6; B(cream, u, cy + a * r, D - .14, aw * Math.sqrt(1 - a * a), r / 6 + .004, .03);}
      for (const e of [-1, 1]) B(gold, u + e * (r + .02), .95, D - .17, .035, cy - .95, .035);
      for (let q = 0; q < 2; q++) {const y = 1.25 + q * .55; if (y > cy) break; B(oak, u, y, D - .24, aw * .8, .035, .2, .006); for (let i = 0; i < 2; i++) kt.pastry(u - aw * .2 + i * aw * .4, y + .035, D - .24, (j + q + i) % 2 === 0);}}}
}
// 椅子下面的实心底座 + 金线（原来只有坐垫和靠背，像浮着）
const seatBase = (R, u, v, col) => {R.B(col, u, .02, v, .34, .43, .36); R.B(gold, u, .05, v, .36, .028, .38); R.B(ink, u, 0, v, .3, .02, .32);};
// ================= 饮品 · 甜品 · 烘焙 =================
function* cafeShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, k3 = cfg.k, narrow = hw < 2.3, cv = D - 1.95, cw = Math.max(1.5, Math.min(5.4, 2 * hw - (narrow ? 1.3 : 2.4)));
  const Z = blocker(O), tables = [], du = O.doorU || 0, hasQ = (O.name.charCodeAt(0) + O.name.length) % 2 === 0 && !narrow;
  const cafe = k3 === 'coffee' || k3 === 'tea' || k3 === 'juice';
  if (narrow) {for (let v = 2.0; v < cv - 1.5; v += 1.5) tables.push([-hw + .5, v, 1]);}
  else {const us = hw > 4.5 ? [-hw + 1.4, -hw + 3.4, hw - 3.4, hw - 1.4] : [-hw + 1.3, hw - 1.3];
    for (let v = cfg.b === 1 ? 2.3 : 1.9, row = 0; v < cv - 1.3; v += 1.85, row++) for (const [i, u] of us.entries()) {if (hasQ && Math.abs(u + cw / 4) < 1.3 && v > cv - 2.9) continue; if (v < 2.2 && Math.abs(u - du) < 1.2) continue; tables.push([u, v, (i + row + cfg.b) % 2]);}}
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R, kt = kitchen(T);
    floorCeil(R, {plank: cafe ? '#ffd597' : '#ffe6bc', seam: cafe ? {wood: true, c: '#e8ac66'} : {c: '#efcf98'}, rug: cfg.c2, rugW: Math.min(1.9, hw * .8), rugTo: cv - .75});
    sideWalls(R, {trim: cfg.b === 1 ? '#a85c34' : wood, from: .4});
    topBoard(R, O, cfg, cw); cafeBack(R, kt, k3, cw, hw, cfg);
    counter(R, 0, cv, cw, 1.06, .7, cfg.c, cfg.label, cfg.sub2);
    if (k3 === 'dessert' || k3 === 'bakery') {const cl = Math.min(cw - .3, 2.6), cu = -cw / 2 + cl / 2 + .15;   // 台面玻璃点心柜
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(gold, cu + a * cl / 2, 1.06, cv + b * .25, .022, .42, .022);
      B(gold, cu, 1.46, cv - .25, cl + .03, .025, .025); B(gold, cu, 1.46, cv + .25, cl + .03, .025, .025); B(shell, cu, 1.27, cv, cl, .018, .46);
      for (let q = 0; q < 2; q++) for (let u = cu - cl / 2 + .22, i = q; u < cu + cl / 2 - .1; u += .36, i++) kt.pastry(u, 1.065 + q * .21, cv - .02, i % 2 === 0);}
    else {if (k3 === 'coffee') kt.machine(-cw * .18, 1.06, cv + .06); else for (let i = 0; i < 3; i++) R.pot(k3 === 'tea' ? gold : '#dff0f4', -cw * .25 + i * .34, 1.06, cv + .06, [[0, .11], [.34, .12], [.37, .13, 1, wood], [.4, .03]], 12);
      for (let i = 0; i < Math.min(5, Math.floor(cw)); i++) kt.tea(cw * .1 + i * .3, 1.06, cv - .16, (i + cfg.b) % 6);}
    B(ink, cw / 2 - .3, 1.06, cv + .08, .28, .2, .04, .008);
    for (const [u, v, style] of tables) {
      if (narrow) {R.disk(cream, u, .74, v, .3, .04, 20); B(ink, u, .06, v, .06, .68, .06, .015); R.disk(ink, u, .05, v, .2, .025, 14); paddedSeat(k, f * (u + .05), -(v - .55), PI, cfg.c, 0); seatBase(R, u + .05, v - .55, woodL); kt.tea(u, .78, v, 1);}
      else {if (style) {B(woodL, u, .72, v, .86, .045, .66, .02); B(gold, u, .715, v, .88, .012, .68);} else {R.disk(cream, u, .755, v, .42, .045, 24); R.ring(gold, u, .755, v, .422);} B(ink, u, .06, v, .07, .68, .07, .015); R.disk(ink, u, .05, v, .24, .03, 16);
        for (const s of [-1, 1]) {paddedSeat(k, f * (u + s * .66), -v, -s * f * PI / 2, cfg.c, style); seatBase(R, u + s * .66, v, woodL);}
        R.shade(u, v, 1.1, .8); if (cafe) {kt.tea(u - .14, .78, v - .04, 2); kt.tea(u + .15, .78, v + .06, 4);} else {kt.pastry(u - .12, .78, v - .05, style === 1); kt.tea(u + .16, .78, v + .05, 3);}}}
    if (!narrow) for (const s of [-1, 1]) pendant(R, s * (hw - 1.3), 2.0, cfg.c, 2.6);
    pendant(R, -cw / 4, cv - .1, amber, 2.75); pendant(R, cw / 4, cv - .1, amber, 2.75);
    R.mesh(kt.mesh(true));
    stand(R, O, -cw / 4, cv + .66, .34); if (cw > 2.4) stand(R, O, cw / 4, cv + .66, .34);
  });
  for (const [u, v] of tables) Z.blk(u, v, narrow ? .7 : 1.6, narrow ? 1.1 : .75);
  Z.blk(0, cv, cw, .72); Z.blk(0, D - .25, 2 * hw - .2, .4);
  Z.guest(narrow ? .5 : -hw + 2.6, Math.max(1.6, cv - 1.3)); if (!narrow) Z.guest(hw - 2.6, 2.6);
  O.queue = []; if (hasQ) for (let j = 0; j < 3; j++) {const v = cv - .8 - j * .7; if (v > 1.2) O.queue.push([-cw / 4 + (j % 2 ? .06 : -.06), v]);}
  return res;
}
// ================= 面馆 · 餐室 =================
function* dinerShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, noodle = cfg.k === 'noodle', narrow = hw < 2.3, pv = D - 1.75, bl = Math.min(5.4, 2 * hw - 1.2), Z = blocker(O), booths = [], mids = [];
  if (narrow) {for (let v = 2.0; v < pv - 1.4; v += 1.3) booths.push([-1, v]);}
  else {for (const s of [-1, 1]) for (let v = 2.1; v < pv - 1.2; v += 1.7) booths.push([s, v]); if (hw > 3.4) for (let v = 2.4; v < pv - 1.6; v += 1.9) mids.push([(O.doorU || 0) > .5 ? -.9 : .9, v]);}
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R, kt = kitchen(T);
    floorCeil(R, {plank: '#ffd597', seam: {wood: true, c: '#e8ac66'}, rug: cfg.c2, rugW: Math.min(1.5, hw * .6), rugTo: pv - 1.0});
    sideWalls(R, {skip: (s, v) => narrow && s < 0, trim: '#a85c34', from: .4});
    topBoard(R, O, cfg, bl);
    // 明档厨房：瓷砖墙、不锈钢灶台、汤锅、抽油烟罩、出餐台
    const span = 2 * hw - .5; B(noodle ? '#d8862f' : cream, 0, .95, D - .13, span, H - 2.3, .03); for (let y = 1.15; y < H - 1.4; y += .22) B(noodle ? '#b4621c' : '#d8c8b0', 0, y, D - .148, span, .008, .005); for (let u = -span / 2 + .3; u < span / 2; u += .42) B('#d8c8b0', u, .95, D - .148, .008, H - 2.3, .005);
    if (cfg.w === 1) {B('#7a4a2a', 0, .95, D - .155, span, H - 2.3, .02); for (let y = 1.12; y < H - 1.4; y += .2) B('#5a341c', 0, y, D - .17, span, .012, .005);
      for (const u of [-span * .3, span * .3]) {face(R, u, 1.72, D - .19, .36, .36, '#4fa8d0', 24); face(R, u, 1.6, D - .2, .3, .14, '#2a6a9a', 16); B(shell, u - .03, 1.72, D - .22, .022, .24, .012); B(shell, u + .06, 1.76, D - .22, .14, .16, .012); B(wood, u, 1.68, D - .225, .3, .06, .012); hoopB(R, u, 1.72, D - .23, .38, gold, .042, 24);}
      hoopB(R, 0, 1.72, D - .24, .32, woodL, .04, 24); face(R, 0, 1.72, D - .25, .08, .08, gold, 12); for (let i = 0; i < 4; i++) {const a = i * .7854, c = Math.cos(a) * .43, sn = Math.sin(a) * .43; R.k.line(woodL, [[-c, 1.72 - sn, -(D - .24)], [c, 1.72 + sn, -(D - .24)]], .022, 4);}}
    B(steel, 0, 0, D - .5, span, .9, .6, .02); B('#e8eaec', 0, .9, D - .5, span + .02, .035, .62);
    for (let u = -span / 2 + .55, i = 0; u < span / 2 - .35; u += .95, i++) {if (i % 2) {R.pot('#b8bcc0', u, .935, D - .5, [[0, .2], [.3, .22], [.32, .23, 1, ink], [.34, .2, 1, noodle ? '#e8d8b0' : '#c8643c']], 14);} else {R.disk(ink, u, .94, D - .5, .17, .05, 14); R.disk('#3a3d40', u, .99, D - .5, .14, .07, 14); B('#8a8e92', u + .25, 1.02, D - .5, .24, .025, .04);}}
    B('#b8bcc0', 0, H - 1.55, D - .55, Math.min(span, 5.5), .2, .7, .03); B('#fff6e6', 0, H - 1.565, D - .55, Math.min(span, 5.5) - .3, .012, .5, 0, 1.3);
    // 出餐台（吧台）+ 菜
    counter(R, 0, pv, bl, 1.0, .5, cfg.c, narrow ? '' : cfg.label, cfg.sub2);
    for (let i = 0; i < Math.max(2, Math.floor(bl / .8)); i++) {const u = -bl / 2 + .4 + i * .8; if (u > bl / 2 - .3) break; if (noodle) kt.noodles(u, 1.0, pv - .05, false); else if (i % 3 === 0) kt.noodles(u, 1.0, pv - .05, true); else if (i % 3 === 1) kt.dim(u, 1.0, pv - .05); else kt.seafood(u, 1.0, pv - .05);}
    // 卡座：靠墙软包长椅 + 桌
    for (const [s, v] of booths) {const u = s * (hw - .72);
      B(cfg.c, s * (hw - .2), .06, v, .2, 1.05, 1.3, .06); B(cfg.c2, s * (hw - .42), .3, v, .42, .16, 1.24, .06); B(tea, s * (hw - .42), .04, v, .36, .26, 1.2, .02); B(gold, s * (hw - .3), 1.11, v, .06, .03, 1.34);
      B(woodL, u - s * .12, .72, v, .62, .045, .92, .02); B(ink, u - s * .12, .06, v, .07, .66, .07, .015);
      paddedSeat(k, f * (u - s * .66), -v, s * f * PI / 2, cfg.c, 1); seatBase(R, u - s * .66, v, woodL);
      if (noodle) kt.noodles(u - s * .12, .765, v - .16, false); else kt.noodles(u - s * .12, .765, v - .16, true); kt.tea(u - s * .12, .765, v + .24, 3);}
    for (const [u, v] of mids) {R.disk(woodL, u, .73, v, .46, .045, 24); R.ring(gold, u, .73, v, .462); B(ink, u, .06, v, .08, .67, .08, .015); R.disk(ink, u, .05, v, .26, .03, 16); for (const s of [-1, 1]) {paddedSeat(k, f * u, -(v + s * .68), s > 0 ? 0 : PI, cfg.c, 0); seatBase(R, u, v + s * .68, woodL);} kt.noodles(u, .775, v, false); R.shade(u, v, 1.1, 1.1);}
    for (let v = 2.2, i = 0; v < pv - .8; v += 2.0, i++) {const u = narrow ? .3 : 0; B(ink, u, H - .75, v, .012, .7, .012); R.pot('#c8342c', u, H - 1.12, v, [[0, .07, 1, gold], [.04, .1], [.14, .19], [.24, .1], [.3, .07, 1, gold], [.34, .03]], 14); R.ball(light, u, H - .98, v, .07, 1.5);}
    R.mesh(kt.mesh(true));
    stand(R, O, -bl / 4, pv + .52, .3); if (bl > 2.6) stand(R, O, bl / 4, pv + .52, .3);
  });
  for (const [s, v] of booths) Z.blk(s * (hw - .7), v, 1.35, 1.35);
  for (const [u, v] of mids) Z.blk(u, v, 1.2, 1.7);
  Z.blk(0, pv, bl, .55); Z.blk(0, D - .5, 2 * hw - .2, .65);
  Z.guest(narrow ? .5 : 0, Math.max(1.6, pv - .95)); if (!narrow) Z.guest(-.8, 2.2);
  O.queue = [];
  return res;
}
// ================= 花店 =================
function flowerWall(R, cfg, bw, col, bunch) {
  const {B, D} = R, z = D - .15;
  if (cfg.w === 1) {   // 小屋檐 + 倒挂干花 + 陶盆层架
    B('#f3e2c4', 0, 0, z, bw, 2.55, .03);
    B(wood, 0, 2.3, D - .3, bw, .09, .3, .01); B('#4a5a66', 0, 2.39, D - .28, bw + .1, .16, .34, .02); for (let u = -bw / 2 + .12; u < bw / 2; u += .22) {R.ball('#5a6a78', u, 2.56, D - .36, .07); R.ball('#5a6a78', u, 2.39, D - .45, .07);}
    for (let u = -bw / 2 + .35, i = 0; u < bw / 2 - .2; u += .48, i++) {B(ink, u, 2.0, D - .3, .008, .3, .008); for (let j = 0; j < 7; j++) R.ball(['#c98d5e', '#b8607a', '#d8b06a', '#8a6a9a'][(i + (j > 3)) % 4], u + [-.07, .07, 0, -.1, .1, -.04, .04][j], 1.82 + [.08, .08, .11, 0, 0, -.06, -.06][j], D - .3, .058);}
    for (const [q, y] of [.3, .95].entries()) {B(woodL, 0, y, D - .36, bw, .05, .4, .008); for (let u = -bw / 2 + .3, i = q * 3; u < bw / 2 - .2; u += .52, i++) {R.pot('#c8703a', u, y + .05, D - .36, [[0, .09], [.2, .14], [.23, .15, 1, '#a85a2a']], 12); bunch(u, y + .14, D - .36, i, .75);}}}
  else {   // 绿植墙 + 三个枫叶花环
    B('#3f6a32', 0, 0, z, bw, 2.55, .04);
    for (let u = -bw / 2 + .12, i = 0; u < bw / 2; u += .34) for (let y = .2; y < 2.5; y += .34, i++) R.ball(['#5a9a48', '#4f8a3a', '#6aaa4a', '#3f7a36'][(i * 7) % 4], u + ((i * 5) % 3) * .035, y + ((i * 3) % 4) * .03, D - .19, .16);
    for (const [j, u] of [-bw * .3, 0, bw * .3].entries()) {const r = j === 1 ? .46 : .34, y = 1.55; hoopB(R, u, y, D - .34, r, wood, .035, 20);
      for (let q = 0; q < 22; q++) {const a = q / 22 * 6.2832; R.ball(['#e8502a', '#f28a2a', '#d8342c', '#f6c04a'][(q + j) % 4], u + r * Math.cos(a), y + r * Math.sin(a), D - .36, .072);}}
    for (let u = -bw / 2 + .35, i = 1; u < bw / 2 - .2; u += .6, i++) {R.pot(wood, u, 0, D - .45, [[0, .13], [.34, .18], [.37, .19, 1, gold]], 12); bunch(u, .24, D - .45, i, 1.0);}}
}
function* florist(O, T) {
  const {hw, D} = O, cfg = O.cfg, Z = blocker(O), cu = (cfg.b ? -1 : 1) * (hw - 1.25), tv = Math.min(D * .5, D - 2.6);
  const FL = ((O.goods || []).map(g => g.m && g.m.c).filter(Boolean)); const col = i => (FL.length ? FL : PALG)[i % (FL.length || 8)];
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R;
    const bunch = (u, y, v, i, s = 1) => {R.pot(i % 3 ? steel : cream, u, y, v, [[0, .1 * s], [.26 * s, .13 * s], [.28 * s, .14 * s, 1, gold]], 10); posy_(R, u, y + .2 * s, v, col(i), i, 1.7 * s);};
    floorCeil(R, {plank: '#ffe6bc', seam: {c: '#dfe8c8'}, rug: cfg.c2, rugW: Math.min(2.0, hw), rugTo: D - 1.6});
    sideWalls(R, {skip: () => true, trim: '#8a9a6a'});
    B(cfg.c, 0, 0, D - .08, 2 * hw - .1, H, .08); const sw = Math.min(3.0, 2 * hw - .7); R.sign(0, H - .9, D - .19, sw, .58, O.name, cfg.en, cream, ink); B(gold, 0, H - .93, D - .15, sw + .1, .64, .03);
    // 后墙玻璃冷柜：亮底，两层花桶
    const bw = 2 * hw - .6, n = Math.max(2, Math.floor(bw / 1.1)), wu = bw / n; if (!cfg.w) {B(steel, 0, 0, D - .42, bw, .3, .55, .02); B(steel, 0, 2.55, D - .42, bw, .22, .55, .02);}
    if (cfg.w) flowerWall(R, cfg, bw, col, bunch); else for (let j = 0; j < n; j++) {const u = -bw / 2 + (j + .5) * wu; B('#eef8ff', u, .3, D - .17, wu - .06, 2.25, .03, 0, .5); B(steel, u - wu / 2, .3, D - .68, .035, 2.25, .035);
      for (let q = 0; q < 2; q++) {B('#dfe8ec', u, .98 + q * .78, D - .42, wu - .08, .02, .46); bunch(u + (q ? .14 : -.14) * wu, 1.0 + q * .78, D - .42, j * 2 + q, .8);}}
    // 两侧三级花架
    for (const s of [-1, 1]) {const v0 = 1.5, v1 = D - 1.3; if (v1 - v0 < 1) continue;
      for (let q = 0; q < 3; q++) B(cfg.b ? woodL : oak, s * (hw - .55 + q * .17), 0, (v0 + v1) / 2, .86 - q * .28, .28 + q * .3, v1 - v0, .02);
      for (let q = 0; q < 3; q++) for (let v = v0 + .3 + q * .2, i = q * 2 + (s > 0 ? 3 : 0); v < v1 - .2; v += .74, i++) bunch(s * (hw - .82 + q * .3), .28 + q * .3, v, i, .85);}
    // 包花台
    const tl = Math.min(2.4, 2 * hw - 3.4);
    if (tl > .9) {B(oak, 0, 0, tv, tl, .84, .9, .04); B(shell, 0, .84, tv, tl + .06, .045, .96, .015); for (let i = 0; i < 3; i++) B(['#c9a37a', '#f4f1ea', '#e8d0d8'][i], -tl / 2 + .3, .885 + i * .04, tv - .25 + i * .25, .1, .04, .5, .02); bunch(tl / 2 - .3, .885, tv, 4, .7); posy_(R, 0, .885, tv, col(1), 2, 2.0); R.shade(0, tv, tl, 1.1);}
    for (let u = -hw + .9; u < hw - .7; u += .8) {B(ink, u, H - .5, D * .35, .008, .5, .008); for (let j = 0; j < 3; j++) R.ball(['#c98d5e', '#d8b8a0', '#b8a070'][j], u + (j - 1) * .04, H - .56 - j * .08, D * .35, .05);}
    counter(R, cu, 1.3, 1.2, .95, .52, cfg.c, '包 花 台', 'FLOWERS'); B(ink, cu - .28, .95, 1.34, .26, .16, .04, .008);
    stand(R, O, cu, 1.9, .26);
  });
  for (const s of [-1, 1]) if (D - 2.8 > 1) Z.blk(s * (hw - .55), (1.5 + D - 1.3) / 2, .95, D - 2.8);
  const tl = Math.min(2.4, 2 * hw - 3.4); if (tl > .9) Z.blk(0, tv, tl + .1, 1.0);
  Z.blk(cu, 1.3, 1.25, .56); Z.blk(0, D - .42, 2 * hw - .3, .6);
  Z.guest(-cu * .4, Math.max(1.5, tv - 1.1)); Z.guest(hw * .3, D - 1.6);
  return res;
}
// ================= 书店 · 文具 =================
function* bookStore(O, T) {
  const {hw, D} = O, cfg = O.cfg, stat = cfg.k === 'stationery', Z = blocker(O), cu = (cfg.b ? -1 : 1) * (hw - 1.15), tables = [];
  const BK = ['#e2574c', '#f2b134', '#2f7d73', '#3d5a9a', '#f6e8cf', '#c2547a', '#8a5a3a', '#4f8a44'];
  for (let v = 2.7; v < D - 2.0; v += 2.1) for (const u of hw > 8 ? [-hw * .62, -hw * .27, hw * .27, hw * .62] : hw > 3.6 ? [-hw * .34, hw * .34] : [0]) tables.push([u, v]);
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R;
    floorCeil(R, {plank: '#ffd597', seam: {wood: true, c: '#e8ac66'}, rug: cfg.c2, rugW: Math.min(1.8, hw), rugTo: D - 1.8});
    for (const s of [-1, 1]) {const v0 = 1.5, v1 = D - .9, m = (v0 + v1) / 2, L = v1 - v0; B(cream, s * (hw - .06), 0, D / 2, .06, H, D - .1); if (L < 1) continue;
      B(cfg.c, s * (hw - .12), .1, m, .06, 2.6, L, .01); B(oak, s * (hw - .28), 2.7, m, .36, .07, L + .06, .012);
      for (let q = 0; q < 5; q++) {const y = .28 + q * .47; B(oak, s * (hw - .28), y - .04, m, .32, .04, L, .006);
        let i = q * 3 + (s > 0 ? 2 : 0); for (let v = v0 + .1; v < v1 - .12; i++) {if (stat && s > 0) {if (i % 3 === 0) penCup(k, f * s * (hw - .28), y, -v, BK[i % 8]); else if (i % 3 === 1) {for (let z = 0; z < 3; z++) B(BK[(i + z) % 8], s * (hw - .28), y + z * .05, v, .22, .048, .2, .006);} else cup(k, f * s * (hw - .28), y, -v, .9, BK[i % 8], 0); v += .34;}
          else {const w = .05 + (i * 7 % 3) * .022; B(BK[(i * 5 + q) % 8], s * (hw - .28), y, v + w / 2, .2, .28 + (i * 3 % 4) * .025, w - .006); v += w + (i % 11 === 10 ? .2 : 0);}}}
      for (let v = v0; v <= v1 + .01; v += L / Math.max(1, Math.round(L / 1.8))) B(gold, s * (hw - .44), .06, v, .03, 2.66, .03, .004);}
    B(cfg.c, 0, 0, D - .08, 2 * hw - .1, H, .08); const sw = Math.min(3.0, 2 * hw - 1.0); R.sign(0, H - .9, D - .19, sw, .58, O.name, cfg.en, cfg.c, inkOn(cfg.c)); for (const e of [-1, 1]) B(light, e * (sw / 2 + .11), H - .93, D - .17, .045, .62, .04, .01, 1.2);
    // 后墙：主推书封面朝外（文具：洞洞板挂本子）
    const span = Math.min(2 * hw - 1.0, 5);
    B(stat ? woodL : tea, 0, .85, D - .14, span, H - 2.15, .03);
    for (let y = .95, q = 0; y < H - 1.75; y += .62, q++) {B(oak, 0, y, D - .25, span, .04, .22, .006); for (let u = -span / 2 + .28, i = q * 2; u < span / 2 - .2; u += .44, i++) {B(BK[(i + q) % 8], u, y + .04, D - .22, .3, .42, .05, .01); B(cream, u, y + .2, D - .252, .2, .14, .006);}}
    // 宽店后墙（言几又这类 7 米以上的）：中间主推架两边补到顶的书柜，不然一大面空墙（12-24）
    if (hw > 3.8) for (const e of [-1, 1]) {const a0 = span / 2 + .45, a1 = hw - .5, w = a1 - a0; if (w < 1) continue; const n = Math.ceil(w / 1.5), bw = w / n;
      for (let c = 0; c < n; c++) {const uc = e * (a0 + bw * (c + .5)); B('#' + [1, 3, 5].map(i => Math.round(parseInt(cfg.c.slice(i, i + 2), 16) * .84 + 255 * .16).toString(16).padStart(2, '0')).join(''), uc, .1, D - .16, bw - .06, 2.55, .06, .008); B(gold, uc, 2.66, D - .2, bw - .04, .05, .16, .008);
        for (let q = 0; q < 5; q++) {const y = .22 + q * .48; B(oak, uc, y - .04, D - .24, bw - .08, .035, .2);
          let u = uc - bw / 2 + .1; for (let i = q + c * 3; u < uc + bw / 2 - .14; i++) {const t = .09 + (i * 7 % 3) * .03; B(BK[(i * 5 + q + c) % 8], u + t / 2, y, D - .22, t - .012, .28 + (i * 3 % 4) * .028, .16); u += t + (i % 9 === 8 ? .22 : 0);}}}}
    for (const [j, [u, v]] of tables.entries()) {B(cfg.c, u, .05, v, 1.3, .68, .8, .04); B(gold, u, .02, v, 1.22, .04, .72, .008); B(shell, u, .73, v, 1.4, .045, .9, .015);
      for (let i = 0; i < 6; i++) {const bu = u - .46 + (i % 3) * .46, bv = v - .2 + Math.floor(i / 3) * .4; for (let z = 0; z < 1 + ((i + j) % 3); z++) B(BK[(i + j * 3 + z) % 8], bu, .775 + z * .05, bv, .3, .046, .24, .006);}
      R.shade(u, v, 1.3, .9); pendant(R, u, v, amber, 2.7);}
    // 阅读角
    if (hw > 2.6 && D > 5) {const su = -Math.sign(cu) * (hw - 1.15), sv = D - 1.25; B(cfg.c2, su, .1, sv, .8, .32, .7, .1); B(cfg.c2, su, .42, sv + .28, .8, .55, .16, .08); for (const e of [-1, 1]) B(cfg.c2, su + e * .36, .42, sv, .14, .2, .66, .06); readingLamp(k, f * (su + .1), .42, -(sv - .1), 1.0);}
    counter(R, cu, 1.15, 1.2, .98, .5, cfg.c, '收 银 台', 'CASHIER'); B(ink, cu - .28, .98, 1.18, .26, .17, .04, .008); penCup(k, f * (cu + .3), .98, -1.1, BK[1]);
    stand(R, O, cu, 1.76, .28);
  });
  for (const s of [-1, 1]) if (D - 2.4 > 1) Z.blk(s * (hw - .28), (1.5 + D - .9) / 2, .42, D - 2.4);
  for (const [u, v] of tables) Z.blk(u, v, 1.42, .92);
  if (hw > 2.6 && D > 5) Z.blk(-Math.sign(cu) * (hw - 1.15), D - 1.25, .9, .75);
  Z.blk(cu, 1.15, 1.24, .55);
  Z.guest(-cu * .5, Math.min(2.0, D - 1.5)); Z.guest(hw * .2, D - 1.3);
  return res;
}
// ================= 超市：货按区做出形状（瓶、罐、袋、盒、果蔬筐），冰鲜岛 + 收银台（总策划 12-23，参考沃尔玛 / Ole） =================
function* superm(O, T) {
  const {hw, D} = O, cfg = O.cfg, Z = blocker(O), v0 = 3.7, v1 = D - 1.7, L = v1 - v0, vm = (v0 + v1) / 2, rows = [];
  for (let u = -hw + 3.2; u < hw - 2.4; u += 2.5) rows.push(u);
  const lanes = []; for (let i = 0; i < 3; i++) {const u = hw - 2.0 - i * 2.4; if (u < 1.2) break; lanes.push(u);}
  const PK = ['#e94b3c', '#f6c02a', '#2f6bc8', '#4f9a3a', '#fff4dc', '#ff8a3d', '#8e5cc4', '#c8643c'], iu = -Math.min(4.2, hw * .4);
  const res = room(O, T, O.name, R => {
    const {B, H, k, f} = R;
    const bottle_ = (u, y, v, c, s = 1) => R.pot(c, u, y, v, [[0, .055 * s], [.17 * s, .055 * s], [.22 * s, .02 * s], [.27 * s, .02 * s, 1, '#fff4dc']], 6);
    const can = (u, y, v, c, s = 1) => {R.pot(c, u, y, v, [[0, .065 * s], [.14 * s, .065 * s, 1, '#d8dce0'], [.15 * s, .06 * s]], 8);};
    const jar = (u, y, v, c) => R.pot(c, u, y, v, [[0, .06], [.1, .072], [.13, .05, 1, '#c8342c'], [.165, .05]], 6);
    const bag = (u, y, v, c, ry = 0) => {B(c, u, y, v, .1, .17, .16, .04); B(c, u, y + .17, v, .05, .05, .16); B('#fff4dc', u, y + .06, v, .108, .05, .1);};
    const box_ = (u, y, v, c, h = .22) => {B(c, u, y, v, .1, h, .17); B('#fff4dc', u, y + h * .35, v, .106, h * .26, .12);};
    const goods = [bag, (u, y, v, c, i) => i % 2 ? box_(u, y, v, c, .24) : bottle_(u, y, v, '#f2b82a', 1.2), (u, y, v, c, i) => i % 2 ? can(u, y, v, c, 1.1) : box_(u, y, v, c, .16), (u, y, v, c) => bottle_(u, y, v, c, 1.15), (u, y, v, c, i) => i % 2 ? jar(u, y, v, c) : bottle_(u, y, v, '#5a2a18', .95)];
    floorCeil(R, {plank: '#fff6e0', seam: {c: '#efe2c2'}, rug: null, rugTo: 2});
    B('#fff0d2', 0, 0, D - .08, 2 * hw - .1, H, .08);
    // 后墙冷柜：牛奶、果汁、酸奶分格摆
    const bw = 2 * hw - .6, n = Math.floor(bw / 1.1), wu = bw / n; B('#2f7a4a', 0, 2.25, D - .42, bw, .42, .6, .02);
    for (let j = 0; j < n; j++) {const u = -bw / 2 + (j + .5) * wu; B('#d8dcd8', u, 0, D - .42, wu, .25, .6, .01); B('#eaf6ff', u, .25, D - .18, wu - .08, 2.0, .03, 0, .6); B(steel, u - wu / 2, .25, D - .72, .04, 2.0, .04);
      for (let q = 0; q < 4; q++) {const y = .3 + q * .48; B(steel, u, y - .02, D - .42, wu - .08, .02, .4); for (let x = u - wu / 2 + .16, i = 0; x < u + wu / 2 - .1; x += .2, i++) {const c = PK[(j + q * 3) % 8];
        if (j % 3 === 0) {B('#fff4f0', x, y, D - .5, .12, .24, .12); B(c, x, y + .07, D - .5, .126, .08, .126); B(c, x, y + .24, D - .5, .08, .05, .08);} else if (j % 3 === 1) bottle_(x, y, D - .5, PK[(j + q + (i >> 2)) % 8], 1.25); else can(x, y, D - .5, c, 1.2);}}}
    R.sign(0, 2.72, D - .74, Math.min(3.2, 2 * hw - 1), .5, O.name, cfg.en, '#2f7a4a', light);
    // 货架：五个区各摆各的形状
    for (const [gi, u] of rows.entries()) {B(oak, u, 0, vm, .9, .12, L, .01); B('#fff4dc', u, 0, vm, .07, 1.7, L); for (const e of [v0, v1]) B(oak, u, 0, e, .92, 1.74, .05);
      const kind = gi % 5;
      for (let q = 0; q < 4; q++) {const y = .14 + q * .4; B(oak, u, y - .015, vm, .9, .025, L);
        for (const s of [-1, 1]) for (let v = v0 + .2, i = 0; v < v1 - .15; v += .25, i++) goods[kind](u + s * .29, y + .012, v, PK[((i / 3 | 0) + q * 3 + gi + (s > 0 ? 4 : 0)) % 8], i);}
      const tg = ['零 食', '粮 油', '日 用', '饮 料', '调 味'][kind]; R.sign(u, 2.35, v0 + .1, 1.2, .36, tg, '', '#2f7a4a', light); B(steel, u, 2.71, v0 + .1, .012, H - 2.75, .012);}
    B('#fff0d2', -hw + .06, 0, D / 2, .06, H, D - .1); B('#fff0d2', hw - .06, 0, D / 2, .06, H, D - .1);
    for (const s of [-1, 1]) B('#2f7a4a', s * (hw - .1), 2.5, D / 2, .03, .22, D - .2);
    // 左墙果蔬：木斜架上一格一种藤筐
    for (let v = v0, i = 0; v < v1 - .2; v += .9, i++) {B(oak, -hw + .55, 0, v + .4, .85, .45, .84, .02);
      for (const [q, du, y] of [[0, .72, .45], [1, .34, .72]]) {if (q) B(woodL, -hw + .34, .45, v + .4, .42, .27, .84, .02); B('#c89a5a', -hw + du, y, v + .4, .36, .1, .72, .03);
        const kind = (i * 2 + q) % 5, c = ['#d8342c', '#f39a1e', '#8cc35a', '#f6d06a', '#7a3a8a'][kind];
        for (let b = 0; b < 4; b++) for (let a = 0; a < 2; a++) {const x = -hw + du - .08 + a * .16, z = v + .15 + b * .17;
          if (kind === 3) {B(c, x, y + .1, z, .05, .045, .16, .02); B('#8a6a2a', x, y + .12, z + .09, .02, .02, .03);} else if (kind === 2) {R.ball(c, x, y + .15, z, .085); R.ball('#b8dc7a', x, y + .2, z, .05);} else R.ball(c, x, y + .14, z, kind === 4 ? .06 : .078);}}}
    R.sign(-hw + .8, 2.35, v0 + .1, 1.2, .36, '果 蔬', 'FRESH', '#2f7a4a', light);
    // 右墙面包柜：长棍、圆包、吐司
    for (let q = 0; q < 4; q++) {const y = .3 + q * .45; B(oak, hw - .35, y, vm, .55, .03, L, .006);
      for (let v = v0 + .25, i = q; v < v1 - .2; v += .34, i++) {if (q % 3 === 0) R.pot('#d89a4a', hw - .35, y + .03, v, [[0, .09], [.07, .13], [.13, .09], [.155, .01]], 8); else if (q % 3 === 1) for (const e of [-.07, .07]) B('#c8822e', hw - .35, y + .03, v + e, .4, .07, .08, .035); else {B('#e8b860', hw - .35, y + .03, v, .3, .16, .24, .05); B('#fff4dc', hw - .35, y + .09, v, .31, .05, .12);}}}
    R.sign(hw - .8, 2.35, v0 + .1, 1.2, .36, '面 包', 'BAKERY', '#2f7a4a', light);
    // 冰鲜岛：冰面上鱼、虾、贝
    B('#2f7a4a', iu, 0, 2.0, 2.3, .72, 1.1, .08); B(gold, iu, .72, 2.0, 2.36, .04, 1.16, .012); B('#eaf8ff', iu, .76, 2.0, 2.16, .09, .96, .04, .4);
    for (let i = 0; i < 5; i++) {const x = iu - .85 + i * .2; B(i % 2 ? '#8aa8c0' : '#c8d4dc', x, .85, 1.82, .09, .06, .34, .03); B('#5a7890', x, .86, 2.02, .12, .04, .06);}
    for (let i = 0; i < 12; i++) R.ball(i % 2 ? '#f07a4a' : '#f89a6a', iu + .25 + (i % 4) * .2, .88, 1.68 + Math.floor(i / 4) * .14, .055);
    for (let i = 0; i < 10; i++) R.ball(['#e8c89a', '#c8a878'][i % 2], iu - .75 + (i % 5) * .2, .87, 2.22 + Math.floor(i / 5) * .16, .065);
    for (let i = 0; i < 4; i++) B('#f6d06a', iu + .3 + i * .2, .85, 2.3, .14, .05, .14, .03);
    R.sign(iu, 2.35, 2.0, 1.2, .36, '冰 鲜', 'SEAFOOD', '#2f6a9a', light); B(steel, iu, 2.71, 2.0, .012, H - 2.75, .012);
    // 收银台：传送带、扫码屏、购物袋架
    for (const [i, u] of lanes.entries()) {B('#2f7a4a', u, 0, 2.4, .7, .82, 1.5, .04); B('#fff4dc', u, .82, 2.4, .74, .04, 1.54, .012); B(ink, u, .86, 2.2, .44, .012, .9); B(ink, u - .2, .86, 2.95, .26, .2, .05, .008); B(steel, u + .3, .86, 2.95, .02, .5, .02); B(i ? '#4fc87a' : '#ffb03a', u + .3, 1.36, 2.95, .1, .1, .1, .02);
      can(u - .1, .875, 1.95, PK[i * 2 % 8]); bottle_(u + .1, .875, 2.15, PK[(i * 2 + 3) % 8], 1.1); box_(u - .05, .875, 2.45, PK[(i * 2 + 5) % 8], .18);
      for (let j = 0; j < 3; j++) B('#e8c890', u + .1, .86 + j * .012, 2.95 - .0, .2, .012, .2);}
    // 购物车和篮子
    for (let i = 0; i < 4; i++) {const u = -hw + 1.0, v = 1.0 + i * .28; B(steel, u, .24, v, .5, .36, .7, .04); B('#e94b3c', u, .62, v - .34, .52, .04, .04); for (const e of [-.2, .2]) B(ink, u + e, 0, v + .26, .06, .1, .06, .02);}
    for (let q = 0; q < 5; q++) B('#e94b3c', -hw + 2.0, q * .09, .9, .48, .085, .34, .02);
    for (const u of [-hw * .4, hw * .4]) pendant(R, u, 2.4, '#2f7a4a', 2.9);
    for (const u of lanes) stand(R, O, u - .75, 2.7, .2);
  });
  for (const u of rows) Z.blk(u, vm, 1.0, L + .1);
  Z.blk(-hw + .6, vm, 1.0, L); Z.blk(hw - .35, vm, .65, L); Z.blk(iu, 2.0, 2.4, 1.2);
  for (const u of lanes) Z.blk(u, 2.4, .8, 1.6);
  Z.blk(-hw + 1.0, 1.45, .6, 1.6); Z.blk(-hw + 2.0, .9, .55, .42); Z.blk(0, D - .42, 2 * hw - .2, .65);
  Z.guest(-hw + 2.0, vm); Z.guest(0, D - 1.25); Z.guest(hw - 1.3, vm - .5);
  O.queue = []; const q = lanes[0]; if (q != null) for (let j = 0; j < 3; j++) O.queue.push([q - .55, 3.4 + j * .7]);
  return res;
}
// ================= 潮玩（L2 奇物+）：盲盒墙、手办展台、大白鹭 =================
function* toyShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, Z = blocker(O), pods = [], cu = -(hw - 1.3);
  const TC = ['#f4a0b4', '#8ac8f0', '#f6d06a', '#9ad890', '#c8a0f0', '#ff9a5a', '#f6f4ee'];
  for (let v = 2.6; v < D - 2.0; v += D > 11 ? 3.6 : 2.0) for (const u of [-hw * .34, hw * .34]) pods.push([u, v]);   // 进深大的铺摆件拉开，免得面数太高
  const res = room(O, T, O.name, R => {
    const {B, H, k, f} = R;
    const doll = (u, y, v, i, s = 1) => {const c = TC[i % 7]; R.ball(c, u, y + .07 * s, v, .07 * s); R.ball(i % 2 ? '#ffe2c4' : c, u, y + .19 * s, v, .065 * s); for (const e of [-1, 1]) {R.ball(c, u + e * .045 * s, y + (i % 3 ? .26 : .31) * s, v, (i % 3 ? .026 : .018) * s); R.ball(ink, u + e * .022 * s, y + .2 * s, v - .06 * s, .008 * s);}};
    floorCeil(R, {plank: '#ffe6bc', seam: {c: '#efcf98'}, rug: cfg.c2, rugW: Math.min(1.8, hw), rugTo: D - 2.0});
    B(cfg.c, 0, 0, D - .08, 2 * hw - .1, H, .08); const sw = Math.min(3.4, 2 * hw - .8); R.sign(0, H - .95, D - .19, sw, .66, O.name, cfg.en, cfg.c2, ink); for (const e of [-1, 1]) B(light, e * (sw / 2 + .12), H - .98, D - .17, .05, .7, .04, .01, 1.2);
    // 后墙盲盒格子墙：每格一盒，隔一格摆出一个拆开的
    const span = Math.min(2 * hw - .8, 9), n = Math.floor(span / .42); for (let q = 0; q < 4; q++) {const y = .45 + q * .48; B('#fff4dc', 0, y - .03, D - .26, span, .03, .3);
      for (let i = 0; i < n; i++) {const u = -span / 2 + (i + .5) * span / n; if ((i + q) % 3 === 1) doll(u, y, D - .28, i + q * 2, 1.15); else {const c = TC[(i * 2 + q) % 7]; B(c, u, y, D - .26, .24, .3, .18); B('#fff', u, y + .09, D - .355, .14, .12, .004); B(cfg.c, u, y + .12, D - .36, .06, .06, .004);}}}
    for (const s of [-1, 1]) {B('#fff0d8', s * (hw - .06), 0, D / 2, .06, H, D - .1); const a = 2.2, b = D - 1.0, m = (a + b) / 2, L = b - a; if (L < 1) continue;
      for (const [q, y] of [.7, 1.4, 2.1].entries()) {B(cfg.c, s * (hw - .28), y - .05, m, .34, .05, L, .01); for (let v = a + .25, i = q * 2 + (s > 0 ? 3 : 0); v < b - .2; v += D > 11 ? .8 : .42, i++) {if (i % 4 === 3) B(TC[i % 7], s * (hw - .28), y, v, .2, .3, .22, .02); else doll(s * (hw - .28), y, v, i, 1.1);}}}
    for (const [j, [u, v]] of pods.entries()) {R.pot(cfg.c, u, .03, v, [[0, .5], [.08, .52, 1, gold], [.12, .44], [.6, .4], [.64, .52, 1, gold], [.7, .52, 1, '#fff4dc'], [.72, .46, 1, '#fff4dc']], 20);
      if (j === 1) {R.ball('#f6f4ee', u, 1.02, v, .26); R.ball('#f6f4ee', u, 1.42, v, .16); R.ball('#f2a52a', u, 1.39, v - .17, .055); for (const e of [-1, 1]) {R.ball('#f6f4ee', u + e * .25, 1.05, v, .1); R.ball(ink, u + e * .06, 1.47, v - .14, .022);}} else for (let i = 0; i < 4; i++) doll(u - .24 + i * .16, .75, v + (i % 2 ? .12 : -.1), i + j * 3, 1.3);
      pendant(R, u, v, TC[j % 6], 2.8);}
    counter(R, cu, 1.15, 1.4, 1.0, .55, cfg.c, '拆 盲 盒', 'BLIND BOX'); for (let i = 0; i < 3; i++) B(TC[i + 1], cu - .3 + i * .3, 1.0, 1.1, .18, .2, .18, .02);
    stand(R, O, cu, 1.78, .3);
  });
  for (const [u, v] of pods) Z.blk(u, v, 1.1, 1.1);
  for (const s of [-1, 1]) Z.blk(s * (hw - .28), (2.2 + D - 1.0) / 2, .45, D - 3.2);
  Z.blk(cu, 1.15, 1.45, .6); Z.blk(0, D - .3, 2 * hw - .2, .5);
  Z.guest(0, 2.0); Z.guest(0, D - 1.4);
  return res;
}
// ================= L3（12-24）：数码、琴行 =================
// 一件数码小物（桌上、架上都用）：0 立着的手机 1 笔记本 2 头戴耳机 3 小相机
function gadget(R, u, y, v, k, c) {const {B} = R;
  if (k === 0) {B(steel, u, y, v, .12, .02, .1, .006); B(ink, u, y + .02, v + .01, .13, .24, .016, .01); B(c, u, y + .04, v - .002, .11, .2, .004, 0, .9);}
  else if (k === 1) {B(steel, u, y, v, .34, .014, .23, .004); B(steel, u, y + .014, v + .12, .34, .22, .012, .006); B(c, u, y + .03, v + .112, .3, .19, .003, 0, .8);}
  else if (k === 2) {for (const s of [-1, 1]) {B(c, u + s * .09, y, v, .05, .12, .09, .02); B(ink, u + s * .09, y + .12, v, .018, .09, .02, .004);} B(ink, u, y + .2, v, .2, .02, .03, .008);}
  else {B(c, u, y, v, .2, .13, .1, .02); B(ink, u - .03, y + .13, v, .06, .03, .05, .006); R.ball(ink, u + .02, y + .065, v - .05, .042); R.ball('#8ac8f0', u + .02, y + .065, v - .08, .018);}}
function* techShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, Z = blocker(O), tables = [], cu = (cfg.b ? 1 : -1) * (hw - 1.3);
  for (let v = 2.5; v < D - 2.2; v += 1.9) for (const u of hw > 3.6 ? [-hw * .34, hw * .34] : [0]) tables.push([u, v]);
  const SC = ['#5a8cff', '#7a5cff', '#2fc2ff', '#ff7a5a', '#5ad1a0'];
  const res = room(O, T, O.name, R => {
    const {B, H} = R;
    floorCeil(R, {plank: '#f8ecd2', seam: {c: '#e4d0a8'}, rug: cfg.c2, rugW: Math.min(1.6, hw), rugTo: D - 2.0});
    // 后墙：一整面大屏（渐变色块）+ 店名
    B(cfg.c, 0, 0, D - .08, 2 * hw - .1, H, .08); const sw = Math.min(5.6, 2 * hw - 1.0); B(ink, 0, .75, D - .15, sw + .12, 1.75, .04, .02);
    for (let i = 0; i < 10; i++) B(SC[(i + cfg.b) % 5], -sw / 2 + (i + .5) * sw / 10, .82, D - .175, sw / 10 - .02, .5 + ((i * 7) % 5) * .22, .006, 0, 1);
    R.sign(0, H - .95, D - .19, Math.min(3.4, 2 * hw - .8), .66, O.name, cfg.en, cfg.c2, ink);
    B(oak, 0, .42, D - .42, sw, .05, .4, .01); for (let u = -sw / 2 + .3, i = 0; u < sw / 2 - .2; u += .55, i++) gadget(R, u, .47, D - .42, (i + 1) % 4, SC[i % 5]);
    // 两侧墙：浅色墙板 + 三层架子，架上是带色带的包装盒和样机
    for (const s of [-1, 1]) {B('#fff0d8', s * (hw - .06), 0, D / 2, .06, H, D - .1); const a = 1.9, b = D - .9, m = (a + b) / 2, L = b - a; if (L < 1) continue;
      for (const [q, y] of [.75, 1.45, 2.15].entries()) {B(oak, s * (hw - .27), y - .05, m, .36, .05, L, .01); B(light, s * (hw - .1), y - .07, m, .02, .016, L - .1, 0, 1.2);
        for (let v = a + .25, i = q * 2 + (s > 0 ? 1 : 0); v < b - .15; v += .48, i++) {if (i % 3 === 0) gadget(R, s * (hw - .28), y, v, i % 4, SC[i % 5]); else {B('#f6f4ee', s * (hw - .28), y, v, .2, .24 + (i % 2) * .05, .3, .015); B(SC[i % 5], s * (hw - .28), y + .08, v, .206, .06, .3, .004);}}}}
    // 中间体验桌：浅木长桌，每张摆三样
    for (const [j, [u, v]] of tables.entries()) {B(woodL, u, .76, v, 1.3, .06, .7, .02); for (const s of [-1, 1]) B(steel, u + s * .55, .03, v, .06, .73, .5, .01); B(cfg.c, u, .72, v, 1.2, .03, .6, .006);
      for (let i = 0; i < 3; i++) gadget(R, u - .4 + i * .4, .82, v + (i % 2 ? .1 : -.1), (i + j) % 4, SC[(i + j * 2) % 5]);
      pendant(R, u, v, cfg.c, 2.8);}
    counter(R, cu, 1.15, 1.5, 1.0, .55, cfg.c2, '动 手 装 机', 'BUILD IT'); B(ink, cu - .35, 1.0, 1.15, .26, .42, .34, .02); B(SC[1], cu - .35, 1.08, .975, .18, .03, .004, 0, 1.3); B(SC[2], cu - .35, 1.18, .975, .18, .03, .004, 0, 1.3); gadget(R, cu + .3, 1.0, 1.15, 1, SC[0]);
    stand(R, O, cu, 1.78, .3);
  });
  for (const [u, v] of tables) Z.blk(u, v, 1.35, .75);
  for (const s of [-1, 1]) Z.blk(s * (hw - .28), (1.9 + D - .9) / 2, .42, D - 2.8);
  Z.blk(cu, 1.15, 1.55, .6); Z.blk(0, D - .4, 2 * hw - .2, .65);
  Z.guest(0, 2.0); Z.guest(0, D - 1.5);
  return res;
}
// 一把挂着的琴（尤克里里 / 吉他）
function uke(R, u, y, v, s, c) {const {B, ball, k, f} = R; ball(c, u, y + .16 * s, v, .16 * s); ball(c, u, y + .37 * s, v, .12 * s); ball('#3a2618', u, y + .24 * s, v - .14 * s, .05 * s);
  B('#5a3a22', u, y + .46 * s, v, .06 * s, .4 * s, .035, .008); B('#3a2618', u, y + .86 * s, v, .1 * s, .1 * s, .04, .012);
  for (const e of [-1, 1]) B('#f4f1ea', u + e * .014 * s, y + .14 * s, v - .165 * s, .004, .72 * s, .004);}
function* musicShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, Z = blocker(O), px = -(hw - .75), pv = Math.min(D - 2.2, 3.2), cu = hw - 1.3;
  const WD = ['#b5703a', '#e8c48a', '#a83a4a', '#3a6a8a', '#8a4a22', '#2f5a4a'];
  const res = room(O, T, O.name, R => {
    const {B, H, k, f, ball} = R;
    floorCeil(R, {plank: '#f0c47e', seam: {wood: true, c: '#d8a256'}, rug: cfg.c2, rugW: Math.min(1.8, hw), rugTo: D - 2.0});
    // 后墙：木条吸音墙 + 两排挂琴
    B('#f4e0b8', 0, 0, D - .08, 2 * hw - .1, H, .08); for (let u = -hw + .2; u < hw - .15; u += .24) B(wood, u, 0, D - .14, .07, H - 1.25, .04, .008);
    R.sign(0, H - .95, D - .19, Math.min(3.4, 2 * hw - .8), .66, O.name, cfg.en, cfg.c, light);
    for (let u = -hw + .7, i = 0; u < hw - .6; u += .72, i++) {uke(R, u, 1.35, D - .24, .95, WD[i % 6]); if (i % 2 === 0) uke(R, u + .36, .38, D - .24, .75, WD[(i + 3) % 6]);}
    // 两侧墙
    for (const s of [-1, 1]) {B('#fff0d8', s * (hw - .06), 0, D / 2, .06, H, D - .1); B(cfg.c, s * (hw - .1), 0, D / 2, .03, 1.0, D - .2, .006); B(gold, s * (hw - .12), 1.0, D / 2, .02, .03, D - .2, .004);
      for (let v = 2.2, i = s > 0 ? 3 : 0; v < D - 1.0; v += .85, i++) {B(ink, s * (hw - .12), 1.45, v, .03, .7, .62, .006); B(WD[i % 6], s * (hw - .14), 1.5, v, .02, .6, .52, .004); ball(ink, s * (hw - .16), 1.8, v, .06);}}
    // 立式钢琴（靠左墙）+ 琴凳
    B('#2a1a14', px - .28, .03, pv, .5, 1.18, 1.5, .03); B('#3a241a', px - .28, 1.21, pv, .56, .06, 1.56, .012); B('#2a1a14', px + .06, .68, pv, .3, .08, 1.44, .01);
    for (let i = 0; i < 17; i++) B('#f8f6f0', px + .1, .76, pv - .68 + i * .085, .2, .016, .078, .002); for (let i = 0; i < 12; i++) B('#1d1d1f', px + .05, .776, pv - .64 + i * .12 + (i % 5 > 1 ? .042 : 0), .11, .018, .045, .002);
    B(gold, px - .02, 1.0, pv, .02, .03, .5, .004); B(wood, px + .55, .42, pv, .34, .07, .8, .03); for (const e of [-1, 1]) B(ink, px + .55, .03, pv + e * .32, .06, .4, .06, .01);
    // 中间：手鼓和黑胶箱
    for (const [u, v, i] of [[hw * .12, D * .55, 0], [hw * .34, D * .55 + .35, 1]]) {R.pot(WD[i + 2], u, .03, v, [[0, .2], [.18, .23], [.42, .2], [.46, .22, 1, gold], [.48, .2, 1, '#f4f1ea']], 14);}
    B(woodL, 0, .03, D - 1.45, 1.3, .55, .5, .02); for (let i = 0; i < 8; i++) B(WD[i % 6], -.52 + i * .15, .58, D - 1.45, .03, .3, .34, .004);
    pendant(R, 0, D * .5, cfg.c, 2.8); pendant(R, px + .3, pv, cfg.c2, 2.6);
    counter(R, cu, 1.15, 1.4, 1.0, .55, cfg.c, '来 弹 一 段', 'TRY A TUNE'); gadget(R, cu - .35, 1.0, 1.15, 0, WD[3]); B(WD[1], cu + .25, 1.0, 1.15, .34, .06, .22, .015);
    stand(R, O, cu, 1.78, .3);
  });
  Z.blk(px - .1, pv, .9, 1.6); Z.blk(px + .55, pv, .4, .85); Z.blk(hw * .23, D * .55 + .17, .95, .8); Z.blk(0, D - 1.45, 1.35, .55); Z.blk(cu, 1.15, 1.45, .6); Z.blk(0, D - .25, 2 * hw - .2, .35);
  Z.guest(0, 2.0); Z.guest(hw * .5, D - 2.4);
  return res;
}
export const STYLES = {cafe: cafeShop, diner: dinerShop, florist, books: bookStore, superm, toy: toyShop, tech: techShop, music: musicShop};
// B1 各店：t 业态，k 小类，c 主色，c2 地毯色，b 式样，en 副名
const e = (t, k, c, c2, b, en, label = '', sub2 = '') => ({t, k, c, c2, b, m: b % 3, en, label, sub2});
export const STYLED = {
  '澜庭甜品': e('cafe', 'dessert', '#b4527a', '#6a2a48', 1, 'LANTING SWEETS', '甜 品', 'DESSERT'), '梧桐甜品': {...e('cafe', 'dessert', '#7a5aa0', '#4a3060', 0, 'WUTONG DESSERT', '甜 品 台', 'DESSERT'), w: 1},
  '潮汐甜品': {...e('cafe', 'dessert', '#2a7a9a', '#1a4a60', 1, 'TIDE CAKES', '海 盐 甜 品', 'CAKES'), w: 2}, '万石饼屋': e('cafe', 'bakery', '#a85c24', '#6a3a18', 0, 'WANSHI BAKERY', '现 烤 出 炉', 'BAKERY'),
  '龙眼烘焙': {...e('cafe', 'bakery', '#8a6a1c', '#5a4210', 1, 'LONGAN BAKERY', '现 烤', 'BAKERY'), w: 1}, '桃溪饼屋': {...e('cafe', 'bakery', '#b8483a', '#7a2a22', 0, 'PEACH BAKERY', '面 包 坊', 'BAKERY'), w: 2},
  '山海咖啡': e('cafe', 'coffee', '#2f4a63', '#7a4a2a', 0, 'SHANHAI COFFEE', '手 冲 咖 啡', 'COFFEE'), '燕尾咖啡': {...e('cafe', 'coffee', '#4a2f26', '#2f5a4a', 1, 'SWALLOW COFFEE', '燕 尾 特 调', 'COFFEE'), w: 1},
  'TIMS 咖啡': {...e('cafe', 'coffee', '#a81e2a', '#4a2a20', 0, 'COFFEE & BAKE', '点 单 取 餐', 'ORDER'), w: 2}, 'Juicy Supply': e('cafe', 'juice', '#e8762a', '#4f8a2a', 0, 'FRESH JUICE', '鲜 榨', 'JUICE'),
  'BASAO': {...e('cafe', 'tea', '#3a5a3a', '#6a4a2a', 0, 'COLD BREW TEA', '冷 泡 茶', 'TEA BAR'), w: 1}, '茶理宜世': e('cafe', 'tea', '#1d5a62', '#123c42', 1, 'CHALI TEA', '茶 理 特 调', 'MILK TEA'),
  '云间茶饮': {...e('cafe', 'tea', '#5a6ab0', '#3a4478', 0, 'CLOUD TEA', '云 雾 现 泡', 'TEA BAR'), w: 2},
  '柚子餐室': e('diner', 'diner', '#8a9a1c', '#c8781e', 0, 'YUZU KITCHEN', '柚 子 简 餐', 'KITCHEN'), '行舟小馆': {...e('diner', 'diner', '#1f3f6a', '#a8382c', 0, 'SAILING BISTRO', '闽 南 小 馆', 'BISTRO'), w: 1},
  '雪松面馆': e('diner', 'noodle', '#8a2a20', '#2a4a3a', 0, 'CEDAR NOODLES', '现 煮 面', 'NOODLES'),
  '云裳花艺': e('florist', 'flower', '#c96a86', '#5a7a3a', 0, 'CLOUD FLORIST'), '檐下花艺': {...e('florist', 'flower', '#5a8a6a', '#b85a6a', 1, 'EAVES FLORIST'), w: 1}, '枫林花房': {...e('florist', 'flower', '#b4522e', '#6a7a2a', 0, 'MAPLE FLORIST'), w: 2},
  '晴川文具': e('books', 'stationery', '#2f7ab0', '#e8a02a', 0, 'SUNNY STATIONERY'), '初雪书房': e('books', 'book', '#3a3f66', '#8a2f3a', 1, 'FIRST SNOW BOOKS'),
  '精品超市': e('superm', 'market', '#2f7a4a', '#2f7a4a', 0, 'PREMIUM MARKET'),
  '闲庭香氛': {...e('shop', 'beauty', '#6a5a8a', '#3a2f55', 1, 'QUIET GARDEN'), nv: 1}, '月白美妆': {...e('shop', 'beauty', '#7a9ab8', '#3a5a7a', 0, 'MOON WHITE'), nv: 2}, '水岸香氛': e('shop', 'beauty', '#2a6a66', '#8a6a3a', 2, 'WATERSIDE'),
  '芒果眼镜': e('shop', 'glasses', '#d89a1e', '#4a3a1a', 1, 'MANGO OPTIC'), '海盐视界': e('shop', 'glasses', '#3a7a8a', '#2a3a4a', 0, 'SALT OPTIC')};
// ================= L2 服装 · 好物（27 家） =================
const w = (line, c, c2, b, m, en, more = {}) => ({t: 'cloth', line, c, c2, b, m, en, ...more}), g = (t, c, c2, b, m, en, more = {}) => ({t, c, c2, b, m, en, ...more});
Object.assign(STYLED, {
  '日光衣舍': w('women', '#d89a1e', '#8a4a2a', 0, 0, 'SUNLIGHT'), '演武服饰': w('women', '#3d6a9a', '#1f3a5a', 1, 1, 'YANWU LADIES'), '清和衣橱': w('women', '#4a8a76', '#2f4a5a', 2, 0, 'QINGHE'),
  '栖木衣橱': w('men', '#6a5040', '#2a3a4a', 2, 0, 'PERCH MENSWEAR', {men: 1}), '莲花服饰': w('men', '#2f3f72', '#6a2a2a', 0, 1, 'LOTUS MENSWEAR', {men: 1}), '贝壳衣舍': w('men', '#2a7084', '#6a5a3a', 1, 0, 'SHELL CASUAL', {men: 1}),
  '云顶服饰': w('sport', '#c84a22', '#2a2a44', 0, 0, 'SUMMIT SPORT', {men: 1}), '橘颂衣舍': w('sport', '#d87416', '#3f6a3a', 2, 0, 'TANGERINE ACTIVE', {men: 1}), '小满衣舍': w('sport', '#2a8a6a', '#7a3a5a', 1, 1, 'XIAOMAN YOGA'),
  '鸢尾衣舍': w('kids', '#7a5ab8', '#c87a2a', 1, 0, 'IRIS KIDS'), '丁香服饰': w('kids', '#c85a8a', '#4a7ab8', 0, 0, 'LILAC KIDS'), '白鹭衣舍': w('kids', '#2f86c0', '#c89a22', 2, 0, 'EGRET KIDS'),
  '溪岸衣舍': w('design', '#3a3a48', '#a8442a', 0, 1, 'CREEKSIDE ATELIER'), '归帆服饰': w('design', '#2a4a7a', '#8a6a44', 2, 0, 'HOMEBOUND DYE'), '半夏服饰': w('design', '#5a7a3a', '#5a2a4a', 1, 0, 'MIDSUMMER'),
  'COS': w('women', '#8a5a3a', '#2f4a44', 2, 1, 'COS'),
  '素白家居': g('home', '#a8946c', '#5a5040', 0, 0, 'PLAIN WHITE', {nv: 1}), '茉莉生活馆': g('home', '#5f8442', '#b8764a', 1, 1, 'JASMINE LIVING'), '墨方家居': g('home', '#34343c', '#8a2a24', 2, 2, 'INK SQUARE'), '海湾家居': g('home', '#22708c', '#c8884a', 0, 1, 'BAY HOME'),
  '朝露器物': g('acc', '#a84462', '#4a2a44', 1, 0, 'MORNING DEW'), '麦田器物': g('acc', '#a87a1c', '#55662a', 2, 1, 'WHEAT FIELD'),
  '鹭江皮具': g('shoe', '#6a3a22', '#34343a', 1, 0, 'LUJIANG LEATHER'), '环岛包铺': g('bag', '#1a7c7c', '#b85a32', 0, 1, 'ISLAND BAGS'), '凤凰木鞋履': g('shoe', '#b83424', '#3a2a22', 0, 0, 'FLAME TREE', {nv: 2}),
  '有你好物': {t: 'books', k: 'stationery', c: '#2f6c5e', c2: '#b8422a', b: 1, m: 0, en: 'WITH YOU GOODS'},
  '奇物+': {t: 'toy', c: '#6a3cb0', c2: '#ffd070', b: 0, m: 0, en: 'WONDER PLUS'}});
// ================= L3 书店 · 餐饮（27 家） =================
const h = (c, c2, b, en, more = {}) => g('home', c, c2, b, b % 3, en, more), x = (t, k, c, c2, b, en, more = {}) => ({t, k, c, c2, b, m: b % 3, en, ...more});
Object.assign(STYLED, {
  '芦苇甜品': e('cafe', 'dessert', '#8a9a3a', '#5a6a22', 0, 'REED SWEETS', '甜 品', 'DESSERT'), '拾贝烘焙': {...e('cafe', 'bakery', '#2a7a8a', '#1a4a58', 1, 'SHELL BAKERY', '现 烤', 'BAKERY'), w: 1}, '繁花烘焙': {...e('cafe', 'bakery', '#c04a72', '#7a2a48', 0, 'BLOSSOM BAKERY', '花 酥', 'PASTRY'), w: 2},
  '钟鼓生活馆': h('#8a2a22', '#3a2a22', 1, 'BELL & DRUM'), '浮光家居': h('#c8862a', '#3a4a6a', 0, 'GLIMMER HOME'), '听雨生活馆': h('#2f5a8a', '#22405a', 2, 'RAIN ROOM', {nv: 1}), '汀兰生活馆': h('#6a4a9a', '#3a5a3a', 0, 'ORCHID BANK', {nv: 2}), '林间家居': h('#3f6a3a', '#7a4a2a', 2, 'FOREST HOME'),
  '青屿数码': x('tech', 'tech', '#1f6a72', '#8ac8c8', 0, 'GREEN ISLET TECH'), '石板数码': x('tech', 'tech', '#44485a', '#c8ccda', 1, 'SLATE DIGITAL'), '素履数码': x('tech', 'tech', '#6a3cb0', '#c8b0f0', 0, 'PLAIN STEP GEAR'),
  '木棉制衣': w('women', '#b83a24', '#5a2a22', 0, 1, 'KAPOK TAILOR'), '西窗制衣': w('design', '#2f4a7a', '#8a6a44', 1, 0, 'WEST WINDOW'), '花间制衣': w('kids', '#c8688a', '#5a7a3a', 2, 0, 'AMONG FLOWERS'),
  '栀子玩具': x('toy', 'toy', '#2f7a5a', '#f2c84a', 0, 'GARDENIA TOYS'), '兰亭玩具': x('toy', 'toy', '#8a5a22', '#e8a84a', 1, 'ORCHID PAVILION'), '暖阳玩具': x('toy', 'toy', '#d8762a', '#f6d06a', 2, 'SUNNY TOYS'),
  '纸鸢书房': x('books', 'book', '#2f6a9a', '#b8422a', 0, 'PAPER KITE BOOKS'), '青柠书房': x('books', 'book', '#5a7a22', '#c8a02a', 1, 'LIME BOOKS'), '言几又': x('books', 'book', '#4a2a22', '#2f5a4a', 0, 'BOOKS & COFFEE'), '拾光书房': x('books', 'book', '#3a3458', '#8a5a2a', 1, 'GLEANING LIGHT'),
  '珍珠食堂': {...e('diner', 'diner', '#b8862a', '#7a4a1a', 0, 'PEARL CANTEEN', '珍 珠 食 堂', 'CANTEEN'), w: 2}, '茅庐川菜': {...e('diner', 'diner', '#a82a1a', '#5a2018', 1, 'THATCHED HUT', '川 味 小 炒', 'SICHUAN'), w: 1}, '大秦小宴': e('diner', 'noodle', '#3a2a22', '#8a3a22', 0, 'QIN FEAST', '手 工 面', 'NOODLES'),
  '同仁四季椰子鸡': e('diner', 'diner', '#2f6a4a', '#8a6a2a', 0, 'COCONUT POT', '椰 子 鸡', 'HOTPOT'), '微澜餐室': {...e('diner', 'diner', '#24566a', '#b85a32', 1, 'RIPPLE DINING', '西 式 简 餐', 'DINING'), w: 1},
  '琴巢': x('music', 'music', '#6a2a3a', '#2f4a5a', 0, 'NEST OF STRINGS')});
// 通用店（shop）用 t = 业态
for (const v of Object.values(STYLED)) if (v.t === 'shop') v.t = v.k;
