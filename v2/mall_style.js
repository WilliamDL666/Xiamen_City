// 四座新商场的样板店内装（任务书 12-23 风格统一）：墙地顶、家具、陈列全部用 SM / 万象城现成的做法——
// finish_carve.js（圆角截面、招牌）、finish_objects.js（画框、花毯、瓶罐）、finish_boutique.js（软包椅、购物袋）、retail_food.js（护墙板、梁、彩色吊灯、茶点）、retail_wear.js（人台、衣服）
// STYLES[类型](O, T)：O 和 mall_kit2.js 的 SHOP2 一样（u 沿门头、v 往店里），回传 {group, verts, free}，并填好 O.staff / guest / queue / room / blk
import {carve} from './finish_carve.js?v=1012';
import {gold, shell, blue, jade, red, amber, oak, tea, pearl, printWall, carpet, bottle} from './finish_objects.js?v=1012';
import {paddedSeat, saleBag} from './finish_boutique.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {studio} from './retail_wear.js?v=1012';

const wine = '#872b37', royal = '#193958', ebony = '#392737', cream = '#ffeac6', light = '#fff3ca', milk = '#fff6e4', ink = '#263344', wood = '#89462b', woodL = '#c98a52';
const PI = Math.PI, LIFT = .24;

// 店内坐标 → carve 坐标（+Z 朝门外）：x = f·u，z = −v
function room(O, T, name, draw) {
  const {w, hw, D} = O, f = w.nz * w.tx - w.nx * w.tz > 0 ? 1 : -1, H = Math.min(O.Hc - .25, 4.3), parent = new T.Group(), extra = [];
  const root = carve(parent, '样板店内 · ' + name, k => {
    const R = {k, f, H, hw, D,
      B: (col, u, y, v, wu, h, d, r = 0, lit = 0) => k.box(col, f * u, y + h / 2, -v, wu, h, d, r, 0, lit),        // y 是底
      sign: (u, y, v, wu, h, title, sub = '', bg = ink, inkC = cream, yaw = 0, flat = false) => k.sign(f * u, y, -v, wu, h, title, sub, bg, inkC, yaw, flat),
      pot: (col, u, y, v, prof, n = 12, lit = 0) => k.pot(col, f * u, y, -v, prof, n, 1, lit),
      disk: (col, u, y, v, r, h, n = 20, lit = 0) => k.disk(col, f * u, y, -v, r, h, n, lit),
      ball: (col, u, y, v, r, lit = 0) => k.ball(col, f * u, y, -v, r, r, r, 12, 0, lit),
      ring: (col, u, y, v, r, th = .012) => k.ring(col, f * u, y, -v, r, r, th),
      shade: (u, v, rw, rd, s = .24) => k.shade(f * u, .036, -v, rw, rd, s),
      at: (u, y, v, yaw, s, fn) => k.at(f * u, y, -v, yaw, s, fn),
      mesh: m => extra.push(m)};                                                                                     // 餐饮、服装件（x = u、z = v）挂进来
    draw(R);
  }, {x: w.mx, z: w.mz, y: O.y0, yaw: Math.atan2(w.nx, w.nz)});
  if (!root) return null;
  // 明度：样板对照要求不低于九成。室内没有直射光，受光材质整体加一点自发光（顶点属性 lamp，不改 finish_carve.js）
  root.traverse(o => {const a = o.isMesh && o.geometry.attributes.lamp; if (a) for (let i = 0; i < a.count; i++) a.array[i] += LIFT;});
  for (const m of extra) if (m) {m.scale.set(f, 1, -1); root.add(m);}
  let verts = 0; parent.traverse(o => {if (o.isMesh) {verts += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; o.geometry.computeBoundingSphere();}});
  const free = () => parent.traverse(o => {if (!o.isMesh) return; o.geometry.dispose(); const m = o.material; if (m && !m.userData.noFinish) {if (m.map) m.map.dispose(); m.dispose();}});
  return {group: parent, verts, free};
}

// ---- 壳子：地面、花毯、顶（筒灯、轨道射灯） ----
function floorCeil(R, {plank, seam, rug, rugW = 1.9, rugTo, ceil = '#fff0cf'}) {
  const {k, B, hw, D, H} = R;
  B(plank, 0, .012, D / 2, 2 * hw - .06, .02, D - .06);
  if (seam.wood) for (let u = -hw + .4, i = 0; u < hw - .1; u += .34, i++) {B(seam.c, u, .03, D / 2, .012, .003, D - .1); for (let v = 1 + (i % 3) * .5; v < D - .3; v += 1.7) B(seam.c, u + .17, .03, v, .34, .003, .014);}
  else {for (let u = -hw + 1.2; u < hw - .3; u += 1.2) B(seam.c, u, .03, D / 2, .012, .003, D - .1); for (let v = 1.2; v < D - .3; v += 1.2) B(seam.c, 0, .03, v, 2 * hw - .1, .003, .012);}
  if (rug) carpet(k, 0, .034, -(rugTo + .15) / 2, rugW, rugTo - .15, rug, gold);
  B(ceil, 0, H, D / 2, 2 * hw, .05, D, 0, .42);
  for (let u = -hw + .8; u < hw - .5; u += 1.35) for (let v = .9; v < D - .5; v += 1.35) R.disk('#fff7dc', u, H - .012, v, .055, .012, 10, 1.4);
  for (const s of [-1, 1]) {const u = s * hw * .46; B(ink, u, H - .1, D / 2, .07, .06, D - 1.4); for (let v = 1.4; v < D - 1; v += 1.6) {B(ink, u, H - .2, v, .04, .1, .04); R.pot(gold, u, H - .36, v, [[0, .085], [.02, .09], [.15, .06], [.17, .03]], 10); R.disk(light, u, H - .362, v, .062, .006, 10, 1.6);}}
}
// ---- 侧墙：奶油墙 + 护墙板 + 金线 + 竖条 + 画框 ----
function sideWalls(R, {skip = () => false, trim = wood, from = .5} = {}) {
  const {k, B, hw, D, H, f} = R;
  for (const s of [-1, 1]) {const u = s * (hw - .06);
    B('#ffe4bd', u, 0, D / 2, .06, H, D - .1); B(trim, u - s * .035, 0, D / 2, .03, 1.04, D - .12);
    for (const h of [.1, 1.04, H - .28]) B(gold, u - s * .06, h, D / 2, .022, .034, D - .14);
    let n = 0; for (let v = from + 1.1; v < D - 1.0; v += 2.3, n++) {if (skip(s, v)) continue;
      printWall(k, f * (u - s * .09), 2.05, -v, .92, 1.0, -s * f * PI / 2, n + (s > 0 ? 1 : 0), gold);
      for (let j = 0; j < 3; j++) B(trim, u - s * .045, 1.08, v + .82 + j * .12, .03, H - 1.36, .048);}
  }
}
// ---- 后墙：主色 + 木格栅 + 发光店名 ----
function backWall(R, {main, name, en, slats = true, signY = 3.0, signW = 3.2}) {
  const {B, hw, D, H} = R;
  B(main, 0, 0, D - .08, 2 * hw - .1, H, .08);
  if (slats) for (const s of [-1, 1]) {const c = s * (hw * .62), wu = Math.min(2.2, hw * .5); B(tea, c, .95, D - .14, wu, 2.0, .03); for (let x = -wu / 2 + .06; x < wu / 2; x += .17) B(woodL, c + x, .95, D - .18, .06, 2.0, .05, .015); for (const h of [.93, 2.93]) B(gold, c, h, D - .2, wu + .06, .035, .09);}
  B(gold, 0, H - .3, D - .14, 2 * hw - .14, .06, .07); B(wood, 0, 0, D - .13, 2 * hw - .12, .14, .05);
  if (name) {R.sign(0, signY - .33, D - .19, signW, .66, name, en, main, light); for (const s of [-1, 1]) B(light, s * (signW / 2 + .14), signY - .36, D - .17, .05, .72, .04, .01, 1.2);}
}
// ---- 分类牌柜台：主色台身、竖条、金边、台面 ----
function counter(R, u, v, wu, h, d, col, label, sub, top = shell) {
  const {B} = R; B(col, u, .06, v, wu, h - .12, d, .05); B(gold, u, .02, v, wu - .08, .06, d - .06, .02);
  for (let x = -wu / 2 + .16; x < wu / 2 - .1; x += .22) if (!label || Math.abs(x) > Math.min(.82, wu * .3)) B(woodL, u + x, .14, v - d / 2 - .006, .045, h - .3, .018, .008);
  B(gold, u, h - .09, v, wu + .03, .035, d + .03, .012); B(top, u, h - .055, v, wu + .08, .055, d + .08, .022);
  if (label) R.sign(u, h * .28, v - d / 2 - .022, Math.min(1.5, wu * .56), h * .4, label, sub, col, cream);
  R.shade(u, v, wu * .72, d * 1.1, .3);
}
// ---- 彩色吊灯 ----
function pendant(R, u, v, col, y = 2.55) {
  R.B(ink, u, y + .3, v, .016, R.H - y - .3, .016); R.pot(col, u, y, v, [[0, .26], [.04, .27], [.06, .25, 1, gold], [.2, .17], [.28, .08], [.34, .05, 1, gold]], 16); R.ball(light, u, y + .04, v, .1, 1.5);
}
// 店员站台：柜台后垫一块木台（高 dy），店员的胸口露出台面；回传 [u, v, dy]
function stand(R, O, u, v, dy) {R.B(woodL, u, .03, v, .7, dy - .05, .5, .03); R.B(gold, u, dy - .02, v, .74, .022, .54, .008); O.staff.push([u, v, dy]);}

// ================= 茶饮（喜茶）：青绿主色 =================
function* teaShop(O, T) {
  const {hw, D} = O, cv = D - 2.05, cw = Math.min(5.4, hw * 2 - 4);
  const tables = [[-hw + 1.75, 1.8], [-hw + 1.75, 3.55], [hw - 1.75, 1.8], [hw - 1.75, 3.55], [2.05, 2.6]].filter(([u, v]) => v < cv - 1.1);
  const res = room(O, T, O.name, R => {
    const {k, B, H} = R;
    floorCeil(R, {plank: '#ffc680', seam: {wood: true, c: '#dd9a58'}, rug: jade, rugW: 2.0, rugTo: cv - .75});
    for (const s of [-1, 1]) B('#ffe4bd', s * (hw - .05), 3.1, D / 2, .06, H - 3.1, D - .1);
    B(jade, 0, 0, D - .05, 2 * hw - .1, H, .05);
    // 深色菜单牌 + 店名
    B(ebony, 0, 3.22, D - .2, cw + .3, H - 3.34, .05, .02); R.sign(-1.75, H - .66, D - .24, 1.5, .52, '喜茶', 'HEYTEA', ebony, light);
    [['多肉葡萄', '¥19'], ['芝芝莓莓', '¥23'], ['生打椰椰', '¥18'], ['茉莉绿妍', '¥15']].forEach(([n, p], i) => R.sign(.05 + (i % 2) * 1.45, H - .46 - Math.floor(i / 2) * .36, D - .24, 1.3, .3, n + '  ' + p, '', ebony, cream));
    counter(R, 0, cv, cw, 1.06, .72, jade, '灵感现萃', 'FRESH TEA  /  BAKERY');
    for (let i = 0; i < 6; i++) bottle(k, R.f * (cw / 2 - .25 - i * .16), 1.06, -(cv + .12), [wine, jade, amber][i % 3], 1.15);
    // 点心玻璃柜
    B(oak, -cw / 2 + .7, 1.06, cv, 1.1, .05, .56, .02); for (const x of [-.53, .53]) B(gold, -cw / 2 + .7 + x, 1.11, cv - .25, .022, .42, .022); B(gold, -cw / 2 + .7, 1.52, cv - .25, 1.12, .025, .025);
    for (const [u, v] of tables) {
      R.disk(cream, u, .755, v, .46, .045, 28); R.ring(gold, u, .755, v, .462); R.B(ink, u, .06, v, .07, .68, .07, .02); R.disk(ink, u, .05, v, .26, .03, 20);
      for (const s of [-1, 1]) {paddedSeat(k, R.f * (u + s * .76), -v, -s * R.f * PI / 2, '#356d62', 1); B(woodL, u + s * .76, .05, v, .38, .38, .4, .03); B(gold, u + s * .76, .08, v, .4, .025, .42, .006);}
      R.shade(u, v, 1.15, .8);
      R.sign(u - .2, .87, v + .2, .13, .16, '茶', '', jade, cream);
    }
    pendant(R, -hw + 1.75, 2.65, jade); pendant(R, hw - 1.75, 2.65, jade); pendant(R, -1.6, cv - .1, amber, 2.75); pendant(R, 1.6, cv - .1, amber, 2.75);
    // 餐饮件：护墙板、木梁、后墙木格栅和杯架、盆栽、茶和点心（万象城咖啡店同一套）
    const kt = kitchen(T); kt.dress('mall4tea', hw, D);
    tables.forEach(([u, v], i) => {kt.tea(u - .14, .78, v - .06, i % 6); kt.pastry(u + .14, .78, v + .02, i % 2 === 0);});
    for (let i = 0; i < 5; i++) kt.tea(.15 + i * .34, 1.06, cv - .18, i);
    kt.machine(-.55, 1.06, cv + .08);
    for (let i = 0; i < 3; i++) kt.pastry(-cw / 2 + .36 + i * .34, 1.12, cv - .05, i % 2 === 0);
    R.mesh(kt.mesh(true));
    stand(R, O, -cw / 4, cv + .68, .34); stand(R, O, cw / 4, cv + .68, .34);
  });
  for (const [u, v] of tables) O.blk(u, v, 1.7, .8);
  O.blk(0, cv, cw, .75);
  O.guest.push([hw - 1.9, cv - .5], [-hw + 2.9, 2.7]);
  O.queue = []; for (let j = 0; j < 4; j++) {const v = cv - .85 - j * .66; if (v > 1.0) O.queue.push([-cw / 4 + (j % 2 ? .08 : -.06), v]);}
  return res;
}

// ================= 皮具（Coach）：焦糖橙墙 + 绛紫花毯 =================
function* bagShop(O, T) {
  const {hw, D} = O, COL = ['#c9a37a', '#a0622e', wine, royal, '#2a2b2f', '#e6d4b0', '#3f7d6e', '#c6573f'];
  const tv = D * .46, tu = Math.min(2.15, hw - 2.0), cu = hw - 1.3;
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R;
    floorCeil(R, {plank: '#ffe2ae', seam: {c: '#efc98c'}, rug: ebony, rugW: 2.3, rugTo: D * .68});
    sideWalls(R, {skip: (s, v) => s < 0 && v > 1.6, from: .4});
    // 左墙：三层发光陈列架
    const a = 2.0, b = D - 1.2, L = b - a;
    B(tea, -hw + .14, .5, (a + b) / 2, .05, 2.5, L, .01);
    for (const [j, y] of [.55, 1.33, 2.11].entries()) {B(oak, -hw + .34, y, (a + b) / 2, .4, .06, L, .02); B(gold, -hw + .545, y + .01, (a + b) / 2, .016, .036, L); B(light, -hw + .18, y + .7, (a + b) / 2, .03, .03, L - .1, 0, 1.3);
      for (let v = a + .34, i = 0; v < b - .25; v += .56, i++) saleBag(k, f * (-hw + .34), y + .06, -v, COL[(i + j * 3) % 8], 1.02, f * PI / 2, 'COACH');}
    for (let v = a; v <= b + .01; v += L / 3) B(gold, -hw + .36, .06, v, .42, 2.98, .035, .008);
    backWall(R, {main: '#b4642e', name: 'COACH', en: 'NEW YORK  ·  皮具', signY: 3.42, signW: 2.8});
    // 后墙中间：包展示龛
    B(ebony, 0, .9, D - .16, 2.9, 1.95, .05, .02); for (const y of [.98, 1.62, 2.26]) {B(gold, 0, y, D - .34, 2.86, .045, .34, .012); B(light, 0, y + .57, D - .2, 2.7, .025, .03, 0, 1.3); for (let i = 0; i < 5; i++) saleBag(k, f * (-1.1 + i * .55), y + .045, -(D - .34), COL[(i * 3 + Math.round(y * 2)) % 8], .98, 0, 'COACH');}
    counter(R, 0, D - .72, 3.2, .72, .5, wine, '秋 冬 系 列', 'COLLECTION', cream);
    // 两张分类展台
    for (const [s, label, sub] of [[-1, '经 典 系 列', 'ICONS'], [1, '本 季 新 品', 'NEW IN']]) {counter(R, s * tu, tv, 1.55, .86, .9, s < 0 ? wine : royal, label, sub);
      for (let i = 0; i < 3; i++) saleBag(k, f * (s * tu - .48 + i * .48), .86, -(tv + (i % 2 ? .2 : -.14)), COL[(i + (s > 0 ? 3 : 0)) % 8], 1.12, (i - 1) * .2, 'COACH');
      B(gold, s * tu, .86, tv + .06, .3, .2, .24, .04); saleBag(k, f * s * tu, 1.06, -(tv + .06), COL[s > 0 ? 1 : 6], 1.0, 0, 'COACH');}
    // 中央圆台：主推款
    const hv = D * .68 + .35; R.pot(wine, 0, .03, hv, [[0, .56], [.06, .6, 1, gold], [.1, .54], [.46, .5], [.5, .56, 1, gold], [.56, .56, 1, cream], [.58, .5, 1, cream]], 28); saleBag(k, 0, .58, -hv, '#a0622e', 1.9, 0, 'COACH'); R.shade(0, hv, .9, .9);
    // 右墙：落地试背镜
    B(gold, hw - .13, .12, 2.9, .06, 2.3, 1.14, .02); B('#cfe2ea', hw - .165, .18, 2.9, .02, 2.18, 1.02, 0, .2);
    // 收银台
    counter(R, cu, 1.15, 1.45, 1.02, .56, wine, '礼 盒 包 装', 'GIFT');
    B(ink, cu + .3, 1.02, 1.2, .26, .2, .03, .01); saleBag(k, f * (cu - .36), 1.02, -1.12, cream, .8, -.15, 'COACH');
    // 长凳
    B(wine, -hw + 1.55, .2, 1.15, 1.5, .24, .52, .1); B(gold, -hw + 1.55, .16, 1.15, 1.52, .045, .54, .012); for (const x of [-.62, .62]) B(tea, -hw + 1.55 + x, .03, 1.15, .1, .14, .46, .02);
    for (const [u, v, c] of [[-tu, tv, amber], [tu, tv, amber]]) pendant(R, u, v, c, 2.65);
    stand(R, O, cu, 1.8, .3);
    for (let v = 2.2, i = 0; v < D - 1.2; v += 1.55, i++) printWall(k, f * (hw - .16), 3.0, -v, .9, .8, -f * PI / 2, i + 1, gold);
  });
  O.blk(-tu, tv, 1.6, .95); O.blk(tu, tv, 1.6, .95); O.blk(0, D * .68 + .35, 1.25, 1.25); O.blk(cu, 1.15, 1.5, .6); O.blk(-hw + 1.55, 1.15, 1.55, .6); O.blk(-hw + .4, (2.0 + D - 1.2) / 2, .55, D - 3.2); O.blk(0, D - .6, 3.3, .8);
  O.staff.push([1.1, D * .68 + .35]); O.guest.push([-tu, tv - .95], [tu + .35, tv - .95]);
  return res;
}

// ================= 服装（银杏服饰）：绯红主色 + 银杏黄 =================
function* wearShop(O, T) {
  const {hw, D} = O, PAL = ['#d9a93a', '#f2ede2', '#c6573f', '#254866', '#266f64', '#e8a890', '#872b37', '#efd2b8'];
  const fu = hw - 1.15, fv = D - 2.45, tv = D * .44, tu = Math.min(2.0, hw - 2.2), cu = -hw + 1.3;
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R, S = studio(T), M = (u, v, y, a, s, id) => S.mannequin(u, y, v, a, s, id, PAL);
    floorCeil(R, {plank: '#ffe2ae', seam: {c: '#efc98c'}, rug: wine, rugW: 2.2, rugTo: D - 2.3});
    sideWalls(R, {skip: (s, v) => v > 1.6 && v < D - 2.6, from: -.5});
    // 两侧挂衣架：顶板 + 金杆 + 朝过道的衣服
    for (const s of [-1, 1]) {const a = 2.0, b = s > 0 ? fv - .25 : D - 1.9, m = (a + b) / 2, L = b - a, u = s * (hw - .42);
      B(oak, u, .04, m, .6, .12, L + .1, .02); B(gold, u - s * .3, .06, m, .016, .03, L + .1); B(oak, u, 2.06, m, .5, .08, L + .14, .02); B(light, u - s * .22, 2.035, m, .025, .02, L, 0, 1.3);
      for (const v of [a, b]) B(gold, u + s * .18, .16, v, .035, 1.9, .035); B(gold, u, 1.62, m, .03, .03, L);
      for (let v = a + .28, i = 0; v < b - .15; v += .46, i++) {B(gold, u, 1.5, v, .014, .14, .014); S.local(u, .1, v, -s * PI / 2, 1.0, () => S.shirt(PAL[(i + (s > 0 ? 4 : 0)) % 8], i % 4 === 3 ? 2 : 0));}
      for (let v = a + .4, i = 0; v < b - .3; v += .62, i++) B(PAL[(i * 3 + 1) % 8], u, 2.14, v, .34, .2, .4, .05);}
    backWall(R, {main: wine, name: O.name, en: 'GINKGO  ·  厦门', signY: 3.45, slats: false});
    for (const [u, i] of [[-hw * .62, 1], [-hw * .28, 2]]) printWall(k, f * u, 1.95, -(D - .18), .92, 1.5, 0, i, gold);
    // 后墙前的展台和三个人台
    B(cream, -.7, .03, D - .95, 3.3, .2, .9, .08); B(gold, -.7, .14, D - 1.4, 3.3, .03, .02);
    for (let i = 0; i < 3; i++) M(-1.75 + i * 1.05, D - .95, .23, (1 - i) * .16, .95, i + 1);
    // 试衣间
    for (const x of [-.95, .95]) B(oak, fu + x, 0, fv + .9, .07, 2.45, 1.8, .02);
    B(oak, fu, 2.45, fv, 1.96, .16, .08, .02); B(gold, fu, 2.43, fv - .045, 1.96, .025, .015); R.sign(fu, 2.66, fv - .05, 1.1, .3, '试 衣 间', 'FITTING', wine, cream);
    for (let i = 0; i < 6; i++) B(i % 2 ? '#a83c48' : wine, fu + .34 + i * .1, .12, fv + .02, .11, 2.28, .05, .025);
    // 两张分类展台：叠好的衣服
    for (const [s, label, sub] of [[-1, '本 季 新 品', 'NEW IN'], [1, '经 典 系 列', 'BASIC']]) {counter(R, s * tu, tv, 1.5, .8, .95, wine, label, sub);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (let n = 0; n < 3 - ((i + j) % 2); n++) {const c = PAL[(i * 2 + j * 3 + n + (s > 0 ? 2 : 0)) % 8]; B(c, s * tu - .46 + i * .46, .8 + n * .065, tv - .22 + j * .42, .36, .06, .3, .025); B(shell, s * tu - .46 + i * .46, .826 + n * .065, tv - .375 + j * .42, .1, .012, .012);}}
    // 门口两侧人台
    for (const [s, id] of [[-1, 5], [1, 3]]) {const u = s * (hw - 1.55); B(cream, u, .03, .85, .8, .14, .6, .06); B(gold, u, .1, .55, .8, .025, .015); M(u, .85, .17, s * .28, .95, id);}
    // 收银台（左前，店员站在里面）
    counter(R, cu, 2.45, 1.4, 1.02, .56, wine, '收 银 台', 'CASHIER'); B(ink, cu - .28, 1.02, 2.5, .26, .2, .03, .01); saleBag(k, f * (cu + .34), 1.02, -2.42, cream, .8, .15, '银杏');
    for (const [u, v, c] of [[-tu, tv, amber], [tu, tv, amber]]) pendant(R, u, v, c, 2.7);
    stand(R, O, cu, 3.1, .3);
    for (const s of [-1, 1]) for (let v = 2.5, i = 0; v < (s > 0 ? fv - .6 : D - 2.2); v += 1.6, i++) printWall(k, f * s * (hw - .16), 3.05, -v, .9, .8, -s * f * PI / 2, i + (s > 0 ? 1 : 0), gold);
    R.mesh(S.finish());
  });
  for (const s of [-1, 1]) {const a = 2.0, b = s > 0 ? fv - .25 : D - 1.9; O.blk(s * (hw - .42), (a + b) / 2, .65, b - a); O.blk(s * (hw - 1.55), .85, .85, .65); O.blk(s * tu, tv, 1.55, 1.0);}
  O.blk(-.7, D - .95, 3.3, .9); O.blk(fu - .95, fv + .9, .15, 1.8); O.blk(fu + .95, fv + .9, .15, 1.8); O.blk(cu, 2.45, 1.45, .6);
  O.room = [fu, fv]; O.guest.push([-tu + .2, tv - 1.0], [tu - .2, tv + 1.0]);
  return res;
}

export const STYLES = {tea: teaShop, bag: bagShop, wear: wearShop};
