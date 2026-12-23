// 四座新商场的样板店内装（任务书 12-23 风格统一）：墙地顶、家具、陈列全部用 SM / 万象城现成的做法——
// finish_carve.js（圆角截面、招牌）、finish_objects.js（画框、花毯、瓶罐）、finish_boutique.js（软包椅、购物袋）、retail_food.js（护墙板、梁、彩色吊灯、茶点）、retail_wear.js（人台、衣服）
// STYLES[类型](O, T)：O 和 mall_kit2.js 的 SHOP2 一样（u 沿门头、v 往店里），回传 {group, verts, free}，并填好 O.staff / guest / queue / room / blk
import {carve} from './finish_carve.js?v=1012';
import {gold, shell, blue, jade, red, amber, oak, tea, pearl, printWall, carpet, bottle, readingLamp} from './finish_objects.js?v=1012';
import {paddedSeat, saleBag} from './finish_boutique.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {studio} from './retail_wear.js?v=1012';

export const wine = '#872b37', royal = '#193958', ebony = '#392737', cream = '#ffeac6', light = '#fff3ca', milk = '#fff6e4', ink = '#263344', wood = '#89462b', woodL = '#c98a52';
export const PI = Math.PI, LIFT = .34;

// 店内坐标 → carve 坐标（+Z 朝门外）：x = f·u，z = −v
export function room(O, T, name, draw, lift = 0) {
  const {w, hw, D} = O, f = w.nz * w.tx - w.nx * w.tz > 0 ? 1 : -1, H = Math.min(O.Hc - .25, 4.3), parent = new T.Group(), extra = [], glows = [];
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
      glow: (u, y, v, wu, h, paint) => {const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / wu); paint(cv.getContext('2d'), cv.width, cv.height); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;   // 发光招牌：不受光，朝门口
        const m = new T.Mesh(new T.PlaneGeometry(wu, h), new T.MeshBasicMaterial({map: t, toneMapped: false, transparent: true, depthWrite: false})); m.position.set(f * u, y, -v); glows.push(m);},
      mesh: m => extra.push(m)};                                                                                     // 餐饮、服装件（x = u、z = v）挂进来
    draw(R);
  }, {x: w.mx, z: w.mz, y: O.y0, yaw: Math.atan2(w.nx, w.nz)});
  if (!root) return null;
  // 明度：样板对照要求不低于九成。室内没有直射光，受光材质整体加一点自发光（顶点属性 lamp，不改 finish_carve.js）
  root.traverse(o => {const a = o.isMesh && o.geometry.attributes.lamp; if (a) for (let i = 0; i < a.count; i++) a.array[i] += LIFT + lift;});
  for (const m of glows) root.add(m);
  for (const m of extra) if (m) {m.scale.set(f, 1, -1); root.add(m);}
  let verts = 0; parent.traverse(o => {if (o.isMesh) {verts += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; o.geometry.computeBoundingSphere();}});
  const free = () => parent.traverse(o => {if (!o.isMesh) return; o.geometry.dispose(); const m = o.material; if (m && !m.userData.noFinish) {if (m.map) m.map.dispose(); m.dispose();}});
  return {group: parent, verts, free};
}

// ---- 壳子：地面、花毯、顶（筒灯、轨道射灯） ----
export function floorCeil(R, {plank, seam, rug, rugW = 1.9, rugTo, ceil = '#fff0cf'}) {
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
export function sideWalls(R, {skip = () => false, trim = wood, from = .5} = {}) {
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
export function backWall(R, {main, name, en, slats = true, signY = 3.0, signW = 3.2}) {
  const {B, hw, D, H} = R;
  B(main, 0, 0, D - .08, 2 * hw - .1, H, .08);
  if (slats) for (const s of [-1, 1]) {const c = s * (hw * .62), wu = Math.min(2.2, hw * .5); B(tea, c, .95, D - .14, wu, 2.0, .03); for (let x = -wu / 2 + .06; x < wu / 2; x += .17) B(woodL, c + x, .95, D - .18, .06, 2.0, .05, .015); for (const h of [.93, 2.93]) B(gold, c, h, D - .2, wu + .06, .035, .09);}
  B(gold, 0, H - .3, D - .14, 2 * hw - .14, .06, .07); B(wood, 0, 0, D - .13, 2 * hw - .12, .14, .05);
  if (name) {R.sign(0, signY - .33, D - .19, signW, .66, name, en, main, light); for (const s of [-1, 1]) B(light, s * (signW / 2 + .14), signY - .36, D - .17, .05, .72, .04, .01, 1.2);}
}
// ---- 分类牌柜台：主色台身、竖条、金边、台面 ----
export function counter(R, u, v, wu, h, d, col, label, sub, top = shell) {
  const {B} = R; B(col, u, .06, v, wu, h - .12, d, .05); B(gold, u, .02, v, wu - .08, .06, d - .06, .02);
  for (let x = -wu / 2 + .16; x < wu / 2 - .1; x += .22) if (!label || Math.abs(x) > Math.min(.82, wu * .3)) B(woodL, u + x, .14, v - d / 2 - .006, .045, h - .3, .018, .008);
  B(gold, u, h - .09, v, wu + .03, .035, d + .03, .012); B(top, u, h - .055, v, wu + .08, .055, d + .08, .022);
  if (label) R.sign(u, h * .28, v - d / 2 - .022, Math.min(1.5, wu * .56), h * .4, label, sub, col, cream);
  R.shade(u, v, wu * .72, d * 1.1, .3);
}
// ---- 彩色吊灯 ----
export function pendant(R, u, v, col, y = 2.55) {
  R.B(ink, u, y + .3, v, .016, R.H - y - .3, .016); R.pot(col, u, y, v, [[0, .26], [.04, .27], [.06, .25, 1, gold], [.2, .17], [.28, .08], [.34, .05, 1, gold]], 16); R.ball(light, u, y + .04, v, .1, 1.5);
}
// 店员站台：柜台后垫一块木台（高 dy），店员的胸口露出台面；回传 [u, v, dy]
export function stand(R, O, u, v, dy) {R.B(woodL, u, .03, v, .7, dy - .05, .5, .03); R.B(gold, u, dy - .02, v, .74, .022, .54, .008); O.staff.push([u, v, dy]);}

// ================= 茶饮（喜茶）：青绿主色 =================
function* teaShop(O, T) {
  const {hw, D} = O, cv = D - 2.05, cw = Math.min(5.4, hw * 2 - 4);
  const tables = [[-hw + 1.75, 1.8], [-hw + 1.75, 3.55], [hw - 1.75, 1.8], [hw - 1.75, 3.55], [2.05, 2.6]].filter(([u, v]) => v < cv - 1.0);
  const res = room(O, T, O.name, R => {
    const {k, B, H} = R;
    floorCeil(R, {plank: '#ffd597', seam: {wood: true, c: '#e8ac66'}, rug: jade, rugW: 2.0, rugTo: cv - .75});
    for (const s of [-1, 1]) B('#ffe4bd', s * (hw - .05), 3.1, D / 2, .06, H - 3.1, D - .1);
    B(jade, 0, 0, D - .05, 2 * hw - .1, H, .05);
    // 深色菜单牌 + 店名
    B(ebony, 0, 3.02, D - .2, cw + .3, H - 3.1, .05, .02);
    [['多肉葡萄', '¥19'], ['芝芝莓莓', '¥23'], ['生打椰椰', '¥18'], ['茉莉绿妍', '¥15']].forEach(([n, p], i) => R.sign(-1.98 + i * 1.32, 3.2, D - .24, 1.22, .28, n + '  ' + p, '', ebony, cream));
    const sh = Math.min(.74, H - 3.46), sy = 3.38 + sh / 2, sw = sh * 4.1;
    B(gold, 0, sy - sh / 2 - .04, D - .25, sw + .1, sh + .08, .05, .03); B('#fff6dc', 0, sy - sh / 2, D - .28, sw, sh, .03, .02, 1.2);
    R.glow(0, sy, D - .31, sw, sh, (g, W, Hp) => {const r = g.createLinearGradient(0, 0, 0, Hp); r.addColorStop(0, '#fffdf4'); r.addColorStop(1, '#ffedb8'); g.fillStyle = r; g.fillRect(0, 0, W, Hp);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#146a5c'; g.font = `900 ${Math.round(Hp * .68)}px "Microsoft YaHei",sans-serif`; g.fillText(O.name, W * .4, Hp * .52); g.font = `700 ${Math.round(Hp * .26)}px "Microsoft YaHei",sans-serif`; g.fillText('HEYTEA', W * .76, Hp * .62);});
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
    pendant(R, -hw + 1.75, 2.65, jade); pendant(R, hw - 1.75, 2.65, jade); pendant(R, -cw / 2 - .45, cv - .1, amber, 2.75); pendant(R, cw / 2 + .45, cv - .1, amber, 2.75);
    // 餐饮件：护墙板、木梁、后墙木格栅和杯架、盆栽、茶和点心（万象城咖啡店同一套）
    const kt = kitchen(T); kt.dress('mall4tea', hw, D);
    tables.forEach(([u, v], i) => {kt.tea(u - .14, .78, v - .06, i % 6); kt.pastry(u + .14, .78, v + .02, i % 2 === 0);});
    for (let i = 0; i < 5; i++) kt.tea(.15 + i * .34, 1.06, cv - .18, i);
    kt.machine(-.55, 1.06, cv + .08);
    for (let i = 0; i < 3; i++) kt.pastry(-cw / 2 + .36 + i * .34, 1.12, cv - .05, i % 2 === 0);
    R.mesh(kt.mesh(true));
    stand(R, O, -cw / 4, cv + .68, .34); stand(R, O, cw / 4, cv + .68, .34);
  }, .27);
  for (const [u, v] of tables) O.blk(u, v, 1.7, .8);
  O.blk(0, cv, cw, .75);
  O.guest.push([hw - 1.9, cv - .32], [-hw + 2.9, 2.7]);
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

// ================= L1 其余的店（12-23 铺开）：按业态一套摆法，每家主色、后墙、中间陈列都不一样 =================
// O.cfg = {t: 业态, c: 主色, c2: 地毯色, b: 后墙式样 0 层板龛 / 1 拱窗 / 2 木格栅画框, m: 中间摆法 0 两侧展台 / 1 中央圆台 / 2 一条长台, en: 副名}
const lum = c => {const n = parseInt(c.slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255;};
export const PALG = ['#e2574c', '#f2b134', '#2f7d73', '#3d5a9a', '#f6e8cf', '#c2547a', '#8a5a3a', '#4f8a44'];
function goodsColors(O) {const c = (O.goods || []).map(g => g.m && g.m.c).filter(Boolean); return c.length ? c : PALG;}
// 客人站位：落在挡块里就前后左右挪一挪，实在没空处就不放
export function blocker(O) {const list = []; return {
  blk: (u, v, wu, dv) => {list.push([u - wu / 2 - .3, u + wu / 2 + .3, v - dv / 2 - .3, v + dv / 2 + .3]); O.blk(u, v, wu, dv);},
  guest: (u, v) => {for (const [du, dv] of [[0, 0], [0, -.8], [0, .8], [-.7, 0], [.7, 0], [0, -1.4], [0, 1.4], [-1.3, 0], [1.3, 0]]) {const x = u + du, y = v + dv;
    if (Math.abs(x) < O.hw - .4 && y > .5 && y < O.D - .6 && !list.some(([a, b, c, e]) => x > a && x < b && y > c && y < e)) {O.guest.push([x, y]); return;}}}};}
// 低面数小件（finish 里的首饰架、花束、水壶一个就 1700～2600 个三角形，摆几十个吃不消）
export function bunch(R, u, y, v, col, i = 0, s = 1) {const {B, k, f} = R;
  for (let j = 0; j < 7; j++) {const a = j * 2.4 + i, r = j ? .052 * s : 0, x = u + Math.cos(a) * r, z = v + Math.sin(a) * r, h = y + (.15 + (j % 3) * .022) * s; B('#4f8a42', x, y, z, .007, h - y, .007); k.ball(j % 4 === 3 ? '#fff3d6' : col, f * x, h + .018 * s, -z, .034 * s, .03 * s, .034 * s, 6);}
  for (let j = 0; j < 3; j++) B('#5a9a48', u + Math.cos(j * 2.1) * .05 * s, y + .05 * s, v + Math.sin(j * 2.1) * .05 * s, .07 * s, .012, .03 * s);}
// 首饰四样（照万象城珠宝店）：项链托、戒指盒、耳环架、手镯台；腕表店隔一件换成手表。丝绒底配金，一眼认得出
const VEL = ['#9c2f4e', '#1d4f8c', '#3a2448'], GEM = ['#e8485a', '#2f8fe0', '#2fb487', '#f4f8ff'];
function hoop(R, u, y, v, r, col = gold, th = .008, n = 10) {R.k.line(col, Array.from({length: n}, (_, i) => [R.f * (u + Math.cos(i * 2 * PI / n) * r), y + Math.sin(i * 2 * PI / n) * r, -v]), th, 4, 0, true);}
function jewelPiece(R, u, y, v, i, s = 1, watch = false) {const {B, k, f} = R, j = i % 4, vel = VEL[(i + (i >> 2)) % 3], gem = GEM[i % 4];
  const bit = (col, du, dy, dv, r, lit = 0) => k.ball(col, f * (u + du * s), y + dy * s, -(v + dv * s), r * s, r * s, r * s, 6, 0, lit);
  if (watch && j % 2 === 0) {B(vel, u, y, v, .13 * s, .045 * s, .1 * s); B('#2a2230', u, y + .045 * s, v, .05 * s, .19 * s, .022 * s, .006);
    k.ball(gold, f * u, y + .14 * s, -(v - .016 * s), .056 * s, .056 * s, .012 * s, 12); k.ball('#f8f4ea', f * u, y + .14 * s, -(v - .026 * s), .044 * s, .044 * s, .006 * s, 12, 0, .25);
    B(ink, u, y + .14 * s, v - .034 * s, .006 * s, .032 * s, .002); B(ink, u + .012 * s, y + .137 * s, v - .034 * s, .026 * s, .006 * s, .002); B(gold, u + .06 * s, y + .134 * s, v - .012 * s, .012 * s, .014 * s, .01);}
  else if (j === 0) {   // 项链托：丝绒颈肩托上挂一条金链和吊坠
    B(vel, u, y, v, .21 * s, .04 * s, .09 * s); B(vel, u, y + .04 * s, v, .16 * s, .065 * s, .065 * s); B(vel, u, y + .105 * s, v, .082 * s, .09 * s, .055 * s);
    k.line(gold, [[-.046, .19], [-.044, .14], [-.028, .098], [0, .078], [.028, .098], [.044, .14], [.046, .19]].map(([du, dy]) => [f * (u + du * s), y + dy * s, -(v - .046 * s)]), .006 * s, 5);
    bit(gem, 0, .062, -.05, .02, .2);}
  else if (j === 1) {   // 戒指盒：掀开的盖子、奶白衬里、竖着的钻戒
    B(vel, u, y, v, .14 * s, .06 * s, .12 * s); B(cream, u, y + .06 * s, v, .118 * s, .008 * s, .1 * s); B(vel, u, y + .06 * s, v + .058 * s, .14 * s, .125 * s, .022 * s); B(cream, u, y + .078 * s, v + .045 * s, .11 * s, .09 * s, .006);
    hoop(R, u, y + .11 * s, v, .042 * s, gold, .009 * s); bit('#e8f8ff', 0, .162, 0, .024, .35); B(gold, u, y + .14 * s, v, .02 * s, .012 * s, .016);}
  else if (j === 2) {   // 耳环架：金色小横杆挂三对耳坠
    B(vel, u, y, v, .23 * s, .025 * s, .08 * s); for (const e of [-.105, .105]) B(gold, u + e * s, y + .025 * s, v, .012 * s, .2 * s, .012 * s); B(gold, u, y + .22 * s, v, .23 * s, .012 * s, .014 * s);
    for (const [q, e] of [-.064, 0, .064].entries()) {B(gold, u + e * s, y + .17 * s, v - .008 * s, .005, .05 * s, .005); hoop(R, u + e * s, y + .155 * s, v - .008 * s, .017 * s, gold, .0045 * s, 8); bit(GEM[(i + q) % 4], e, .118, -.008, .022, .15);}}
  else {   // 手镯台：两级丝绒台，竖着三只金镯
    B(vel, u, y, v, .23 * s, .045 * s, .11 * s); B(vel, u, y + .045 * s, v + .03 * s, .23 * s, .05 * s, .05 * s);
    for (const e of [-.055, .055]) {hoop(R, u + e * s, y + .1 * s, v - .026 * s, .052 * s, gold, .01 * s); bit(gem, e, .155, -.026, .014, .2);} hoop(R, u, y + .15 * s, v + .03 * s, .05 * s, '#e8eef4', .009 * s);}}
function pot_(R, u, y, v, col, s = 1) {R.pot(col, u, y, v, [[0, .07 * s], [.03 * s, .1 * s], [.12 * s, .095 * s], [.15 * s, .05 * s, 1, gold], [.175 * s, .02 * s, 1, gold]], 10);
  R.B(col, u + .12 * s, y + .08 * s, v, .07 * s, .022 * s, .022 * s); R.B(col, u - .115 * s, y + .05 * s, v, .022 * s, .09 * s, .022 * s);}
// 一件商品：台面 (u, y, v)，第 i 件
function item(R, t, i, u, y, v, col, big = 1) {
  const {B, k, f} = R, s = big * (t === 'jewel' ? 1.45 : t === 'beauty' ? 1.3 : 1);
  if (t === 'beauty') {const j = i % 3;
    if (j === 0) {R.pot(col, u, y, v, [[0, .05 * s], [.14 * s, .05 * s], [.16 * s, .024 * s], [.2 * s, .024 * s, 1, gold], [.23 * s, .02 * s, 1, gold]], 10);}
    else if (j === 1) {R.pot(col, u, y, v, [[0, .085 * s], [.07 * s, .09 * s], [.075 * s, .09 * s, 1, gold], [.1 * s, .084 * s, 1, gold]], 12);}
    else {B(gold, u, y, v, .045 * s, .08 * s, .045 * s, .008); B(col, u, y + .08 * s, v, .032 * s, .075 * s, .032 * s, .012);}
  } else if (t === 'jewel') {jewelPiece(R, u, y, v, i, s, R.watch);
  } else if (t === 'glasses') {for (const q of [-.075, .075]) {B(col, u + q * s, y + .06 * s, v, .12 * s, .014 * s, .016); B(col, u + q * s, y, v, .12 * s, .014 * s, .016); for (const e of [-.053, .053]) B(col, u + (q + e) * s, y, v, .014 * s, .074 * s, .016); B('#a9cfe0', u + q * s, y + .012 * s, v + .004, .096 * s, .05 * s, .006, 0, .12);}
    B(col, u, y + .05 * s, v, .04 * s, .012, .014); for (const e of [-.14, .14]) B(col, u + e * s, y + .05 * s, v + .06, .012, .012, .13);
  } else if (t === 'home') {const j = i % 4;
    if (j === 0) pot_(R, u, y, v, col, s); else if (j === 1) {R.pot(cream, u, y, v, [[0, .05 * s], [.1 * s, .06 * s], [.11 * s, .045 * s, 1, gold]], 8); bunch(R, u, y + .08 * s, v, col, i, .9 * s);}
    else if (j === 2) {for (let n = 0; n < 3; n++) B(PALG[(i + n) % 8], u, y + n * .045 * s, v, .24 * s, .042 * s, .18 * s, .008);} else readingLamp(k, f * u, y, -v, .8 * s);
  } else if (t === 'shoe') {for (const q of [-.075, .075]) {B('#f4efe6', u + q * s, y, v, .11 * s, .035 * s, .27 * s); B(col, u + q * s, y + .035 * s, v + .005, .105 * s, .065 * s, .24 * s, .03); B(col, u + q * s, y + .07 * s, v + .07 * s, .095 * s, .08 * s, .1 * s); B(ink, u + q * s, y + .1 * s, v - .02 * s, .05 * s, .012, .07 * s);}
  } else if (t === 'bag') saleBag(k, f * u, y, -v, col, s, 0, '鹭岛');
}
const WORD = {beauty: ['彩 妆 台', '香 氛', '护 肤'], home: ['生 活 好 物', '厨 房 小 件', '软 装'], jewel: ['臻 选 珠 宝', '腕 表', '定 制'], glasses: ['镜 架', '太 阳 镜', '验 光'], bag: ['手 袋', '配 件', '新 品'], shoe: ['男 鞋', '女 鞋', '试 鞋']};
// 后墙
function rearWall(R, O, t, cfg, cols) {
  const {B, k, hw, D, H, f} = R, main = cfg.c, inkC = lum(main) > .62 ? ink : light, W = hw * 2;
  B(main, 0, 0, D - .08, W - .1, H, .08);
  B(gold, 0, H - .3, D - .14, W - .14, .06, .07); B(wood, 0, 0, D - .13, W - .12, .14, .05);
  const sw = Math.min(4.0, W - .8);
  R.sign(0, H - 1.06, D - .19, sw, .74, O.name, cfg.en, main, inkC); for (const e of [-1, 1]) B(light, e * (sw / 2 + .12), H - 1.08, D - .17, .05, .76, .04, .01, 1.2);
  const top = H - 1.12, span = Math.min(W - .7, 11);
  if (cfg.b === 0) {   // 层板龛
    B(cream, 0, .62, D - .14, span, top - .62, .03);
    for (let y = .78; y < top - .35; y += .6) {B(oak, 0, y, D - .34, span, .05, .34, .012); B(light, 0, y + .5, D - .19, span - .2, .025, .03, 0, 1.3);
      for (let u = -span / 2 + .28, i = Math.round(y * 3); u < span / 2 - .2; u += t === 'glasses' ? .42 : t === 'home' || t === 'bag' || t === 'shoe' ? .56 : .36, i++) item(R, t, i, u, y + .05, D - .33, cols[i % cols.length]);}
    const n = Math.max(2, Math.round(span / 2.2)); for (let i = 0; i <= n; i++) B(gold, -span / 2 + i * span / n, .6, D - .36, .035, top - .58, .36, .008);
  } else if (cfg.b === 1) {   // 一排拱窗：浅底、拱顶、台座上一件主推
    const n = Math.max(1, Math.floor(span / 1.45)), wu = span / n;
    for (let i = 0; i < n; i++) {const u = -span / 2 + (i + .5) * wu, aw = Math.min(1.05, wu - .24), r = aw / 2, cy = top - r - .05;
      B(cream, u, .55, D - .14, aw, cy - .55, .03); for (let j = 0; j < 8; j++) {const a = j / 8, hh = r / 8, ww = 2 * r * Math.sqrt(1 - a * a); B(cream, u, cy + a * r, D - .14, ww, hh + .004, .03);}
      for (const e of [-1, 1]) B(gold, u + e * (r + .02), .55, D - .17, .04, cy - .55, .04); B(gold, u, .52, D - .24, aw + .14, .06, .22, .012); B(light, u, cy + r * .45, D - .18, r * .9, .03, .03, 0, 1.4);
      B(main, u, .58, D - .28, aw * .5, .34, .2, .02); B(gold, u, .92, D - .28, aw * .54, .025, .23, .006); item(R, t, i, u, .945, D - .28, cols[i % cols.length], t === 'jewel' ? 1.25 : 1.5);
      item(R, t, i + 1, u, 1.55, D - .24, cols[(i + 2) % cols.length], 1.1); B(oak, u, 1.51, D - .22, aw * .7, .035, .18, .006);}
  } else {   // 木格栅 + 画框 + 矮柜
    for (const e of [-1, 1]) {const c = e * span * .33, wu = Math.min(2.4, span * .3); B(tea, c, .95, D - .14, wu, top - 1.0, .03); for (let x = -wu / 2 + .06; x < wu / 2; x += .17) B(woodL, c + x, .95, D - .18, .06, top - 1.0, .05, .012); for (const h of [.93, top - .06]) B(gold, c, h, D - .2, wu + .06, .04, .05);}
    printWall(k, 0, 1.75, -(D - .17), Math.min(1.5, span * .3), Math.min(1.3, top - 1.2), 0, O.name.length % 4, gold);
    B(oak, 0, .1, D - .36, span, .72, .42, .03); B(gold, 0, .82, D - .36, span + .03, .03, .45, .008);
    for (let u = -span / 2 + .3, i = 0; u < span / 2 - .2; u += .5, i++) item(R, t, i, u, .85, D - .36, cols[i % cols.length]);
  }
}
// 一张展台：台身主色、金边、台面上 3～4 件
function plinth(R, t, u, v, wu, dv, col, cols, i0, label) {
  const {B} = R, th = t === 'jewel' ? .92 : t === 'shoe' || t === 'bag' ? .72 : .82;
  B(col, u, .06, v, wu, th - .1, dv, .05); B(gold, u, .02, v, wu - .08, .05, dv - .06, .012); B(gold, u, th - .05, v, wu + .03, .03, dv + .03, .008); B(shell, u, th - .02, v, wu + .08, .045, dv + .08, .016);
  if (label) R.sign(u, th * .3, v - dv / 2 - .02, Math.min(1.1, wu * .7), th * .34, label, '', col, lum(col) > .62 ? ink : cream);
  const n = Math.max(2, Math.floor(wu / (t === 'jewel' ? .5 : .4)));
  for (let j = 0; j < n; j++) item(R, t, i0 + j, u - wu / 2 + (j + .5) * wu / n, th + .025, v + (j % 2 ? .12 : -.1), cols[(i0 + j) % cols.length], t === 'jewel' ? 1.3 : 1);
  if (t === 'jewel') {for (const e of [-1, 1]) for (const g of [-1, 1]) B(gold, u + e * (wu / 2 - .03), th + .02, v + g * (dv / 2 - .03), .018, .44, .018); for (const g of [-1, 1]) {B(gold, u, th + .46, v + g * (dv / 2 - .03), wu - .04, .018, .02); B(gold, u + g * (wu / 2 - .03), th + .46, v, .02, .018, dv - .04);}}
  R.shade(u, v, wu * .8, dv * 1.2, .3);
}
function* boutiqueShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, t = cfg.t, lift = cfg.lift || 0, cols = goodsColors(O), W = hw * 2;
  const narrow = hw < 2.3, shallow = D < 4.5, cu = (cfg.b === 1 ? -1 : 1) * (hw - (narrow ? .72 : 1.25)), cwu = narrow ? 1.05 : 1.4, words = WORD[t];
  const Z = blocker(O), spots = [];   // 中间的展台 [u, v, wu, dv, 标签]
  if (!shallow) {
    const v0 = 2.6, v1 = D - 1.7;
    if (narrow) {if (v1 - v0 > 1.2) spots.push([-(Math.sign(cu)) * (hw - .5), (v0 + v1) / 2, .62, Math.min(2.6, v1 - v0), '']);}
    else {const usable = Math.min(W - 2.6, 18), n = Math.max(1, Math.min(4, Math.floor(usable / 2.5))), vs = D > 8.5 ? [D * .34, D * .63] : [Math.min(v1, D * .52)];
      for (const [r, v] of vs.entries()) for (let i = 0; i < n; i++) {const u = (i - (n - 1) / 2) * (usable / n); if (n % 2 && i === (n - 1) / 2) continue; spots.push([u, v, Math.min(1.6, usable / n - .9), .85, words[(i + r) % 3]]);}
      if (n % 2) spots.push([0, Math.min(v1, D * .55), cfg.m === 2 ? .9 : 1.3, cfg.m === 2 ? Math.min(2.6, D - 4) : 1.3, '']);}
  }
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R; R.watch = !!cfg.watch;
    floorCeil(R, {plank: cfg.b === 2 ? '#ffd597' : '#ffe6bc', seam: cfg.b === 2 ? {wood: true, c: '#e8ac66'} : {c: '#efcf98'}, rug: cfg.c2, rugW: Math.min(2.2, W * .4), rugTo: Math.max(1.8, D - 2.0)});
    rearWall(R, O, t, cfg, cols);
    // 侧墙：一边护墙板画框，另一边一组发光层架（窄店两边都挂画）
    const shelfS = -Math.sign(cu), a = 1.7, b = D - .9;
    sideWalls(R, {skip: (s, v) => !narrow && s === shelfS && v > a - .4, trim: cfg.b === 1 ? '#a85c34' : wood, from: .4});
    if (!narrow && b - a > 1) {const u = shelfS * (hw - .3), m = (a + b) / 2, L = b - a;
      B(cfg.c, shelfS * (hw - .12), .5, m, .05, 2.45, L, .01);
      for (const [j, y] of [.62, 1.36, 2.1].entries()) {B(oak, u, y, m, .36, .05, L, .012); B(light, shelfS * (hw - .16), y + .66, m, .03, .025, L - .1, 0, 1.3);
        const step = t === 'glasses' ? .46 : t === 'home' || t === 'bag' || t === 'shoe' ? .6 : .42;
        for (let v = a + .3, i = 0; v < b - .2 && i < 14; v += step, i++) item(R, t, i + j * 2, u, y + .05, v, cols[(i + j * 2) % cols.length]);}
      for (let v = a; v <= b + .01; v += L / Math.max(1, Math.round(L / 2.4))) B(gold, shelfS * (hw - .32), .06, v, .4, 2.75, .03, .006);}
    let i = 0;
    for (const [u, v, wu, dv, label] of spots) {
      if (cfg.m === 1 && !label && !narrow) {R.pot(cfg.c, u, .03, v, [[0, .56], [.06, .6, 1, gold], [.1, .54], [.46, .5], [.5, .56, 1, gold], [.56, .56, 1, cream], [.58, .5, 1, cream]], 24); for (let j = 0; j < 3; j++) item(R, t, j, u - .26 + j * .26, .61, v + (j === 1 ? .16 : -.08), cols[j % cols.length], 1.25); R.shade(u, v, .9, .9);}
      else if (narrow) {B(cfg.c, u, .06, v, wu, .76, dv, .04); B(shell, u, .82, v, wu + .06, .04, dv + .06, .012); for (let w = v - dv / 2 + .24; w < v + dv / 2 - .12; w += .42, i++) item(R, t, i, u, .86, w, cols[i % cols.length]);}
      else plinth(R, t, u, v, wu, dv, cfg.m === 2 && !label ? wood : cfg.c, cols, i += 3, label);}
    // 试妆镜 / 试戴镜：美妆、眼镜、珠宝在展台上立小圆镜
    if (t === 'beauty' || t === 'glasses' || t === 'jewel') for (const [u, v, wu, , label] of spots.slice(0, 2)) if (label) {R.pot(gold, u + wu / 2 - .12, t === 'jewel' ? .95 : .85, v + .2, [[0, .07], [.015, .075], [.02, .012], [.2, .012]], 10); R.ball('#cfe4ee', u + wu / 2 - .12, (t === 'jewel' ? .95 : .85) + .31, v + .2, .11, .12);}
    // 生活馆：左后角一张小沙发和落地灯
    if (t === 'home' && hw > 2.6 && D > 5) {const su = -Math.sign(cu) * (hw - 1.45), sv = D - 1.35; B(cfg.c, su, .1, sv, 1.7, .3, .7, .1); B(cfg.c, su, .4, sv + .28, 1.7, .5, .18, .08); for (const e of [-1, 1]) B(cfg.c, su + e * .8, .4, sv, .18, .24, .68, .07); for (const e of [-1, 1]) B(PALG[e > 0 ? 1 : 4], su + e * .42, .42, sv + .08, .42, .34, .16, .07); R.shade(su, sv, 1.9, .9);}
    // 鞋店：试鞋长凳和地上的试鞋镜
    if (t === 'shoe' && hw > 2.3) for (const e of [-1, 1]) if (D > 4.5) {const u = e * Math.min(hw - 1.4, 2.2); B(cfg.c2, u, .2, 1.75, 1.2, .24, .48, .1); B(gold, u, .16, 1.75, 1.22, .04, .5, .008); for (const x of [-.5, .5]) B(tea, u + x, .03, 1.75, .09, .14, .42, .012);}
    // 收银台
    counter(R, cu, 1.15, cwu, 1.02, .52, cfg.c, narrow ? '' : '收 银 台', 'CASHIER'); B(ink, cu + .2, 1.02, 1.2, .24, .19, .03, .008); item(R, t, 1, cu - .3, 1.02, 1.1, cols[0]);
    stand(R, O, cu, 1.78, .3);
    for (const [u, v] of spots.slice(0, 3)) pendant(R, u, v, cfg.b === 1 ? '#c2547a' : amber, 2.75);
    if (!spots.length || shallow) for (const u of [-hw * .5, hw * .5]) pendant(R, u, Math.min(1.8, D * .5), amber, 2.75);
  }, .05 + lift);
  for (const [u, v, wu, dv] of spots) Z.blk(u, v, cfg.m === 1 && wu === 1.3 ? 1.25 : wu + .1, cfg.m === 1 && dv === 1.3 ? 1.25 : dv + .1);
  Z.blk(cu, 1.15, cwu + .05, .58); Z.blk(0, D - .28, W - .2, .5);
  if (!narrow && D - .9 > 2.7) Z.blk(-Math.sign(cu) * (hw - .3), (1.7 + D - .9) / 2, .55, D - 2.6);
  if (t === 'home' && hw > 2.6 && D > 5) Z.blk(-Math.sign(cu) * (hw - 1.45), D - 1.35, 1.9, .8);
  if (t === 'shoe' && hw > 2.3 && D > 4.5) for (const e of [-1, 1]) Z.blk(e * Math.min(hw - 1.4, 2.2), 1.75, 1.25, .55);
  Z.guest(narrow ? 0 : -Math.sign(cu) * .7, Math.min(2.6, D - 1.2));
  if (W > 9) {Z.guest(2.2, D * .46); Z.guest(-2.2, D * .7);}
  return res;
}
// 服装店：挂衣架 + 人台 + 叠衣台 + 试衣间；m 决定中间摆法，b 决定后墙
// 男装模特：长裤、板鞋，毛衣 / 运动衫 / 衬衫打领带，不背女包（retail_wear.js 的模特带裙子和挎包）
const MAN = ['#2f3f66', '#5a6b3a', '#d8d2c4', '#b88a52', '#3f6f9a', '#8a3a2a', '#4a4a56', '#2f6a5a'], PANT = ['#23283a', '#5a5040', '#2f4a6a', '#55555e'];
function manMannequin(S, x, y, z, a, sc, id) {S.local(x, y, z, a, sc, () => {const c = MAN[id % 8], pant = PANT[(id + 1) % 4], bone = '#efe6da', kind = [0, 2, 3, 2][id % 4];
  for (const e of [-1, 1]) {const w = e * .04; S.form(pant, [[.1, .074, .078, e * .108, w], [.52, .082, .09, e * .098, w], [.94, .106, .104, e * .092]], 10);
    S.local(e * .114, 0, w - .022, PI * .5 + e * .17, .9, () => S.runner(id % 2 ? '#3a2a24' : '#e8e4dc', c, true));
    S.form(bone, [[.741, .03, .034, e * .3, -.073], [.863, .046, .04, e * .312, -.05], [1.025, .045, .048, e * .297, .005], [1.288, .06, .068, e * .246, 0]], 7);}
  S.shirt(c, kind); S.disc(0, .93, 0, .205, .06, '#3a2a24'); S.disc(0, 1.456, 0, .06, .124, bone); S.oval(0, 1.661, -.014, .113, .148, .116, bone, 12);
  if (kind === 2) S.box(0, .99, -.162, .042, .42, .008, id % 3 ? '#a83040' : '#24406a');});}
function* apparelShop(O, T) {
  const {hw, D} = O, cfg = O.cfg, PAL = goodsColors(O).concat(PALG).slice(0, 8), main = cfg.c, W = hw * 2;
  const room_ = hw > 2.6 && D > 4.5, RS = cfg.b === 1 ? -1 : 1, fu = RS * (hw - 1.15), fv = D - 2.45, cu = -RS * (hw - 1.3);
  const tv = Math.min(D * .46, D - 2.6), tables = [];
  if (D > 4.8) {const usable = Math.min(W - 3.4, 16), n = Math.max(0, Math.min(4, Math.floor(usable / 2.3)));
    for (let i = 0; i < n; i++) {const u = (i - (n - 1) / 2) * (usable / n); tables.push([u, tv + (D > 8.5 && i % 2 ? 1.4 : 0)]);}}
  const Z = blocker(O), racks = [];
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R, S = studio(T), M = (u, v, y, a, sc, id) => cfg.men ? manMannequin(S, u, y, v, a, sc, id) : S.mannequin(u, y, v, a, sc, id, PAL), inkC = lum(main) > .62 ? ink : light;
    floorCeil(R, {plank: cfg.b === 2 ? '#ffd597' : '#ffe6bc', seam: cfg.b === 2 ? {wood: true, c: '#e8ac66'} : {c: '#efcf98'}, rug: cfg.c2, rugW: Math.min(2.2, W * .4), rugTo: Math.max(1.8, D - 2.3)});
    sideWalls(R, {skip: (s, v) => v > 1.6 && v < D - 2.6, trim: cfg.b === 1 ? '#a85c34' : wood, from: -.5});
    if (hw > 1.6) for (const s of [-1, 1]) {const a = 2.0, b = s === RS && room_ ? fv - .25 : D - 1.6, m = (a + b) / 2, L = b - a, u = s * (hw - .42); if (L < 1) continue; racks.push([u, m, L]);
      B(oak, u, .04, m, .6, .12, L + .1, .02); B(gold, u - s * .3, .06, m, .016, .03, L + .1); B(oak, u, 2.06, m, .5, .08, L + .14, .02); B(light, u - s * .22, 2.035, m, .025, .02, L, 0, 1.3);
      for (const v of [a, b]) B(gold, u + s * .18, .16, v, .035, 1.9, .035); B(gold, u, 1.62, m, .03, .03, L);
      for (let v = a + .28, i = 0; v < b - .15 && i < 14; v += .48, i++) {B(gold, u, 1.5, v, .014, .14, .014); S.local(u, .1, v, -s * PI / 2, 1.0, () => S.shirt(PAL[(i + (s > 0 ? 4 : 0)) % 8], i % 4 === 3 ? 2 : 0));}
      for (let v = a + .4, i = 0; v < b - .3 && i < 6; v += .66, i++) B(PAL[(i * 3 + 1) % 8], u, 2.14, v, .34, .2, .4, .04);}
    B(main, 0, 0, D - .08, W - .1, H, .08); B(gold, 0, H - .3, D - .14, W - .14, .06, .07);
    const sw = Math.min(4.0, W - .8); R.sign(0, H - 1.06, D - .19, sw, .74, O.name, cfg.en, main, inkC); for (const e of [-1, 1]) B(light, e * (sw / 2 + .12), H - 1.08, D - .17, .05, .76, .04, .01, 1.2);
    const span = Math.min(W - 1.0, 9), nm = Math.max(1, Math.min(4, Math.floor(span / 1.1)));
    B(cream, 0, .03, D - .95, span, .2, .9, .08); B(gold, 0, .14, D - 1.4, span, .03, .02);
    for (let i = 0; i < nm; i++) {const u = (i - (nm - 1) / 2) * (span / nm);
      if (cfg.b === 1) {const r = .42, cy = 1.95; B(cream, u, .55, D - .14, r * 2, cy - .55, .03); for (let j = 0; j < 6; j++) {const a = j / 6; B(cream, u, cy + a * r, D - .14, 2 * r * Math.sqrt(1 - a * a), r / 6 + .004, .03);} for (const e of [-1, 1]) B(gold, u + e * (r + .02), .25, D - .17, .035, cy - .25, .035);}
      else if (cfg.b === 2) {B(tea, u, .3, D - .14, .9, 2.3, .03); for (let x = -.38; x <= .39; x += .15) B(woodL, u + x, .3, D - .18, .055, 2.3, .045, .012);}
      else printWall(k, f * u, 1.85, -(D - .18), .84, 1.45, 0, i, gold);
      M(u, D - .95, .23, (i - (nm - 1) / 2) * -.14, .95, i + (cfg.m * 2) % 5);}
    if (room_) {for (const x of [-.95, .95]) B(oak, fu + x, 0, fv + .9, .07, 2.45, 1.8, .02);
      B(oak, fu, 2.45, fv, 1.96, .16, .08, .02); B(gold, fu, 2.43, fv - .045, 1.96, .025, .015); R.sign(fu, 2.66, fv - .05, 1.1, .3, '试 衣 间', 'FITTING', main, inkC);
      for (let i = 0; i < 6; i++) B(i % 2 ? cfg.c2 : main, fu + RS * (.34 + i * .1), .12, fv + .02, .11, 2.28, .05, .025);}
    for (const [j, [u, v]] of tables.entries()) {
      if (cfg.m === 1) {R.pot(gold, u, .03, v, [[0, .3], [.04, .3], [.06, .025], [1.42, .025], [1.46, .05]], 12); R.ring(gold, u, 1.45, v, .5, .018); for (let a = 0, i = 0; a < 6.2; a += .63, i++) S.local(u + Math.sin(a) * .5, .1, v + Math.cos(a) * .5, a, .96, () => S.shirt(PAL[(i + j) % 8], i % 3 === 2 ? 2 : 0));}
      else {counter(R, u, v, 1.45, .8, .9, main, j % 2 ? '基 础 款' : '本 季 新 品', j % 2 ? 'BASIC' : 'NEW IN');
        for (let i = 0; i < 3; i++) for (let q = 0; q < 2; q++) for (let n = 0; n < 3 - ((i + q) % 2); n++) B(PAL[(i * 2 + q * 3 + n + j) % 8], u - .44 + i * .44, .8 + n * .065, v - .2 + q * .4, .35, .06, .3, .02);}
      pendant(R, u, v, amber, 2.75);}
    if (W > 4.4) for (const s of [-1, 1]) {const u = s * (hw - 1.55); if (s === -RS) continue; B(cream, u, .03, .85, .8, .14, .6, .06); B(gold, u, .1, .55, .8, .025, .015); M(u, .85, .17, s * .28, .95, s > 0 ? 3 : 5); Z.blk(u, .85, .85, .65);}
    counter(R, cu, 2.45, Math.min(1.4, W * .34), 1.02, .54, main, W > 4.4 ? '收 银 台' : '', 'CASHIER'); B(ink, cu - .24, 1.02, 2.5, .24, .19, .03, .008); saleBag(k, f * (cu + .3), 1.02, -2.42, cream, .75, .15, '鹭岛');
    stand(R, O, cu, 3.08, .3);
    R.mesh(S.finish());
  }, .08 + (cfg.lift || 0));
  for (const [u, m, L] of racks) Z.blk(u, m, .65, L);
  for (const [u, v] of tables) Z.blk(u, v, cfg.m === 1 ? 1.25 : 1.55, cfg.m === 1 ? 1.25 : 1.0);
  Z.blk(0, D - .95, Math.min(W - 1.0, 9), .9); Z.blk(cu, 2.45, Math.min(1.4, W * .34) + .05, .6);
  if (room_) {Z.blk(fu - .95, fv + .9, .15, 1.8); Z.blk(fu + .95, fv + .9, .15, 1.8); O.room = [fu, fv];}
  Z.guest(0, Math.min(2.4, D - 1.6)); if (W > 9) {Z.guest(2.4, D * .4); Z.guest(-2.4, D * .62);}
  return res;
}
export const STYLES = {tea: teaShop, bag: bagShop, wear: wearShop, shop: boutiqueShop, cloth: apparelShop};
