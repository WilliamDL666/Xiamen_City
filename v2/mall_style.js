// 四座新商场的样板店内装（任务书 12-23 风格统一）：墙地顶、家具、陈列全部用 SM / 万象城现成的做法——
// finish_carve.js（圆角截面、招牌）、finish_objects.js（画框、花毯、瓶罐）、finish_boutique.js（软包椅、购物袋）、retail_food.js（护墙板、梁、彩色吊灯、茶点）、retail_wear.js（人台、衣服）
// STYLES[类型](O, T)：O 和 mall_kit2.js 的 SHOP2 一样（u 沿门头、v 往店里），回传 {group, verts, free}，并填好 O.staff / guest / queue / room / blk
import {shopLight} from './mall_showcase_atrium.js?v=1012';
export {installAtrium} from './mall_showcase_atrium.js?v=1012';
import {dressShowcase} from './mall_showcase.js?v=1012';
import {carve} from './finish_carve.js?v=1012';
import {gold, shell, blue, jade, red, amber, oak, tea, pearl, carpet, bottle, readingLamp} from './finish_objects.js?v=1012';
import {paddedSeat, saleBag} from './finish_boutique.js?v=1012';
import {kitchen} from './retail_food.js?v=1012';
import {studio} from './retail_wear.js?v=1012';

export const wine = '#872b37', royal = '#193958', ebony = '#392737', cream = '#ffeac6', light = '#fff3ca', milk = '#fff6e4', ink = '#263344', wood = '#89462b', woodL = '#c98a52';
export const PI = Math.PI, LIFT = .34;

// 店内坐标 → carve 坐标（+Z 朝门外）：x = f·u，z = −v
export function room(O, T, name, draw, lift = 0) {
  const {w, hw, D} = O, f = w.nz * w.tx - w.nx * w.tz > 0 ? 1 : -1, H = Math.min(O.Hc - .25, 4.3), parent = new T.Group(), extra = [], glows = [];
  const root = carve(parent, '样板店内 · ' + name, k => {
    const R = {k, f, H, hw, D, shop: O.name, art: artKind(O), main: O.cfg && O.cfg.c,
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
    dressShowcase(R,O,T);
  }, {x: w.mx, z: w.mz, y: O.y0, yaw: Math.atan2(w.nx, w.nz)});
  if (!root) return null;
  shopLight(root,.67+.77*(LIFT+lift));
  for (const m of glows) root.add(m);
  for (const m of extra) if (m) {m.scale.set(f, 1, -1); root.add(m);}
  let verts = 0; parent.traverse(o => {if (o.isMesh) {verts += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; o.geometry.computeBoundingSphere();}});
  const free = () => parent.traverse(o => {if (!o.isMesh) return; if(o.isInstancedMesh)o.dispose(); o.geometry.dispose(); const m = o.material; if (m && !m.userData.noFinish) {if (m.map) m.map.dispose(); m.dispose();}});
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
// ---------- 墙上的小画：按业态画立体小物件，每类两幅（总策划 12-23：不能家家都是日落和月亮） ----------
const ART_BG = ['#fff1d8', '#e4f0ea', '#ffe3d6', '#e6ecf8'];
function artKind(O) {const c = O.cfg; if (c && c.line === 'sport') return 'sport'; if (c && c.line === 'kids') return 'toy'; const t = !c ? '' : typeof c === 'string' ? c : c.t === 'cafe' || c.t === 'diner' || c.t === 'books' ? c.k : c.t === 'florist' ? 'flower' : c.t; return t === 'wear' ? 'cloth' : t;}
function artDraw(k, kind, v, main) {
  const bx = (x, y, w, h, col, z = 0) => k.box(col, x, y, z, w, h, .024), disc = (x, y, rx, ry, col, z = 0, n = 7) => k.ball(col, x, y, z, rx, ry, .016, rx > .15 ? 9 : 6), ln = (pts, col, th = .014, closed = false) => k.line(col, pts.map(([x, y]) => [x, y, .016]), th, 3, 0, closed);
  const hoop = (x, y, rx, ry, col, th = .02, n = 9) => ln(Array.from({length: n}, (_, i) => [x + rx * Math.cos(i / n * 6.2832), y + ry * Math.sin(i / n * 6.2832)]), col, th, true);
  const wood = '#8a5a34', dark = '#3a2a24', white = '#fffaf0', gold = '#e2a84c', red = '#d8483a', green = '#4f8a42', pink = '#e8849c', blue = '#3f78b0', yellow = '#f2c04a';
  const A = {
    coffee: [() => {bx(0, -.24, .6, .06, wood); bx(-.03, -.07, .34, .28, main, 0, .06); hoop(.2, -.07, .08, .09, main, .024); disc(-.03, .08, .16, .03, dark, .012); for (const x of [-.11, 0, .09]) ln([[x, .14], [x + .04, .2], [x - .02, .27], [x + .02, .34]], '#b8a898', .012);},
      () => {for (const [x, y, q] of [[-.17, .14, 1], [.13, .19, -1], [-.03, -.05, -1], [-.2, -.21, -1], [.19, -.14, 1]]) {disc(x, y, .085, .125, '#6a3a20', 0); ln([[x + q * .03, y + .09], [x - q * .02, y], [x + q * .01, y - .09]], '#c89a6a', .01);}}],
    tea: [() => {disc(0, -.08, .22, .19, main, 0); ln([[.18, -.08], [.28, -.02], [.33, .1]], main, .03); hoop(-.23, -.06, .08, .09, main, .024); bx(0, .11, .2, .045, gold); disc(0, .17, .04, .04, gold); bx(0, -.3, .3, .04, wood);},
      () => {bx(0, -.08, .3, .44, '#d8a878', 0, .05); bx(0, .17, .36, .05, white); ln([[.02, .15], [.12, .38]], red, .022); for (const [x, y] of [[-.08, -.25], [0, -.23], [.08, -.26], [-.04, -.17], [.05, -.16]]) disc(x, y, .033, .033, dark, .016, 8); bx(0, .02, .31, .09, main, .006);}],
    juice: [() => {disc(0, 0, .31, .31, '#f28a1a', 0); disc(0, 0, .26, .26, '#ffd48a', .006); for (let i = 0; i < 8; i++) {const a = i * .7854; ln([[0, 0], [.26 * Math.cos(a), .26 * Math.sin(a)]], '#f28a1a', .012);} disc(0, 0, .035, .035, white, .022);},
      () => {bx(-.02, -.08, .28, .42, '#ffb03a', 0, .04); bx(-.02, .14, .28, .04, white); ln([[0, .1], [.12, .36]], green, .022); disc(.14, .12, .11, .11, '#ffe060', .012); disc(.14, .12, .08, .08, '#fff4c0', .018);}],
    dessert: [() => {bx(0, -.27, .62, .05, white); for (const [y, col] of [[-.19, '#c8883a'], [-.11, white], [-.03, pink], [.05, white], [.13, '#c8883a']]) bx(0, y, .42, .078, col); bx(0, .2, .44, .05, pink); disc(0, .28, .06, .06, red, .01);},
      () => {for (let i = 0; i < 5; i++) bx(0, -.34 + i * .072, .05 + i * .05, .074, '#d89a4a'); disc(-.08, .08, .13, .13, pink, .004); disc(.09, .09, .13, .13, '#f2e0b0', .008); disc(0, .22, .12, .12, '#8ac8a0', .012); disc(.02, .34, .035, .035, red, .016);}],
    bakery: [() => {bx(0, -.24, .66, .06, wood); for (const [x, y, rx] of [[-.17, -.11, .16], [.17, -.11, .15], [0, .09, .19]]) {disc(x, y, rx, rx * .68, '#c8822e', 0); for (const e of [-.5, 0, .5]) ln([[x + e * rx - .02, y - .03], [x + e * rx + .03, y + .06]], '#f2c878', .014);}},
      () => {for (let i = 0; i < 7; i++) {const a = .35 + i * .41; disc(.24 * Math.cos(a), -.14 + .24 * Math.sin(a), .1 - Math.abs(i - 3) * .015, .1 - Math.abs(i - 3) * .015, i % 2 ? '#d8923a' : '#c47a28', i * .002);} bx(0, -.26, .62, .08, '#d89a4a', 0, .03);}],
    noodle: [() => {disc(0, -.08, .33, .2, main, 0); bx(0, .01, .68, .2, k.__bg, .012); bx(0, -.075, .66, .035, white, .02); for (let i = 0; i < 5; i++) ln([[-.22 + i * .09, -.05], [-.18 + i * .09, .02], [-.23 + i * .09, .06]], '#f2d06a', .014); ln([[-.05, .03], [.32, .28]], wood, .014); ln([[.04, .02], [.37, .22]], wood, .014); disc(-.14, .04, .07, .05, white, .02); disc(-.14, .04, .03, .024, yellow, .03); bx(0, -.3, .22, .05, main);},
      () => {bx(0, -.16, .6, .16, '#c89a5a', 0, .03); for (const y of [-.21, -.12]) ln([[-.3, y], [.3, y]], wood, .012); for (const [x, y] of [[-.18, -.02], [0, .01], [.18, -.02], [-.09, .13], [.09, .13]]) {disc(x, y, .095, .075, '#fbe6c0', .01); disc(x, y + .06, .022, .026, '#e8c890', .02);} for (const x of [-.1, .06]) ln([[x, .24], [x + .04, .3], [x, .36]], '#b8a898', .011);}],
    diner: [() => {disc(0, -.04, .38, .3, white, 0); hoop(0, -.04, .34, .26, main, .012); disc(-.04, -.04, .2, .11, '#e8843a', .012); ln([[.14, -.04], [.26, .07], [.26, -.15]], '#e8843a', .022, true); disc(-.16, -.02, .022, .022, dark, .03); for (const x of [-.06, .03, .1]) ln([[x, .04], [x - .03, -.11]], green, .01);},
      () => {for (const y of [-.24, -.06, .12]) {bx(0, y, .5, .15, '#c89a5a', 0, .03); ln([[-.25, y + .03], [.25, y + .03]], wood, .012);} disc(0, .22, .25, .06, '#c89a5a', .006); disc(0, .29, .04, .04, wood, .01);}],
    flower: [() => {for (const [x, y] of [[-.22, .2], [-.04, .31], [.17, .24], [-.11, .06], [.11, .07]]) {ln([[x, y], [x * .2, -.24]], green, .012); disc(x, y, .085, .085, [pink, yellow, red, white, '#a878c8'][Math.round((x + .25) * 9) % 5], .02); disc(x, y, .03, .03, yellow, .032, 8);} bx(0, -.24, .22, .2, main, .026, .04); ln([[-.14, -.17], [.14, -.17]], gold, .016);},
      () => {for (let i = 0; i < 6; i++) {const a = i * 1.047; disc(.17 * Math.cos(a), .06 + .17 * Math.sin(a), .13, .13, i % 2 ? pink : '#f2a0b4', i * .003);} disc(0, .06, .1, .1, yellow, .03); ln([[0, -.12], [0, -.38]], green, .022); disc(-.11, -.27, .1, .045, green, .01); disc(.11, -.21, .1, .045, green, .01);}],
    book: [() => {bx(0, -.33, .72, .05, wood); for (const [x, h, col] of [[-.23, .54, main], [0, .62, red], [.23, .5, blue]]) {bx(x, -.3 + h / 2, .2, h, col); bx(x, -.3 + h * .72, .14, .07, white, .016); disc(x, -.3 + h * .34, .05, .05, gold, .016);}},
      () => {for (const e of [-1, 1]) {bx(e * .18, -.02, .34, .46, white, 0, .03); for (let i = 0; i < 6; i++) bx(e * .18, .15 - i * .066, .24, .016, '#9a8a7a', .014);} bx(0, -.27, .74, .05, main); bx(0, -.02, .016, .46, main, .014);}],
    stationery: [() => {for (const [i, col] of [red, yellow, green, blue, '#a868b0'].entries()) {const x = -.26 + i * .13, h = .4 + (i % 3) * .07; bx(x, -.3 + h / 2, .08, h, col); bx(x, -.3 + h + .035, .05, .07, '#e8c890'); bx(x, -.3 + h + .085, .022, .04, dark);} bx(0, -.33, .72, .05, wood);},
      () => {bx(0, -.02, .46, .6, main, 0, .04); for (let i = 0; i < 8; i++) disc(-.23, .24 - i * .074, .032, .024, '#c9c4ba', .02, 8); bx(.04, .1, .26, .14, white, .016); disc(.04, -.14, .09, .09, yellow, .016);}],
    beauty: [() => {bx(0, -.3, .7, .05, gold); for (const [x, w, h, col] of [[-.21, .16, .32, pink], [0, .18, .44, main], [.22, .14, .26, '#9ac8d0']]) {bx(x, -.27 + h / 2, w, h, col, 0, .05); bx(x, -.25 + h, w * .5, .05, gold); disc(x, -.2 + h, w * .26, w * .26, gold, .008); bx(x, -.27 + h * .42, w * .66, h * .22, white, .016);}},
      () => {for (const [x, h, col] of [[-.2, .2, red], [0, .28, '#b8305a'], [.2, .16, '#e8705a']]) {bx(x, -.18, .13, .24, dark, 0, .02); bx(x, -.02, .11, .09, gold); bx(x, .025 + h / 2, .09, h, col, 0, .04); disc(x, .03 + h, .045, .055, col);} disc(0, .33, .06, .06, pink, .004);}],
    cloth: [() => {ln([[0, .36], [0, .29], [-.2, .2], [.2, .2], [0, .29]], dark, .012); for (let i = 0; i < 6; i++) bx(0, .14 - i * .1, .2 + (i > 1 ? (i - 1) * .075 : i * -.02 + .06), .105, main); bx(0, -.06, .23, .04, gold, .016); for (const e of [-.13, .13]) disc(e, .15, .055, .07, main, .006);},
      () => {bx(-.14, .12, .24, .34, blue, 0, .03); for (const e of [-1, 1]) bx(-.14 + e * .16, .18, .09, .22, blue); bx(-.14, .26, .08, .07, white, .016); bx(.2, -.02, .2, .08, '#4a3a2a'); for (const e of [-.052, .052]) bx(.2 + e, -.22, .09, .34, '#c8a878');}],
    jewel: [() => {ln([[-.28, .3], [-.24, .08], [-.14, -.08], [0, -.14], [.14, -.08], [.24, .08], [.28, .3]], gold, .02); disc(0, -.22, .085, .105, main, .012); disc(0, -.22, .035, .045, '#e8f8ff', .028); for (const [x, y] of [[-.24, .08], [-.14, -.08], [.14, -.08], [.24, .08]]) disc(x, y, .034, .034, white, .022);},
      () => {hoop(0, -.1, .2, .2, gold, .04); disc(0, .15, .1, .085, '#bfeaff', .012, 8); disc(-.02, .17, .035, .03, white, .028); for (const [x, y] of [[-.2, .24], [.21, .27], [.27, .06]]) {ln([[x - .045, y], [x + .045, y]], gold, .008); ln([[x, y - .045], [x, y + .045]], gold, .008);}}],
    bag: [() => {hoop(0, .1, .15, .17, dark, .024); bx(0, -.12, .52, .36, main, .008, .07); bx(0, -.0, .5, .08, dark, .02); disc(0, -.04, .045, .045, gold, .034);},
      () => {hoop(0, .25, .08, .07, dark, .022); bx(0, -.04, .44, .54, main, 0, .14); bx(0, -.15, .3, .22, yellow, .014, .06); ln([[-.11, -.06], [.11, -.06]], dark, .01);}],
    shoe: [() => {bx(.01, -.2, .66, .09, white, 0, .04); bx(-.07, -.08, .46, .17, main, .006, .06); disc(.2, -.11, .13, .085, main, .014); bx(-.19, .05, .18, .12, main, .01, .04); for (let i = 0; i < 4; i++) ln([[-.09 + i * .07, .04 - i * .022], [-.05 + i * .07, -.04 - i * .02]], white, .012);},
      () => {bx(-.08, .07, .26, .42, '#8a4a28', 0, .05); bx(.05, -.19, .5, .17, '#8a4a28', .006, .07); bx(.03, -.3, .54, .07, dark); bx(-.08, .25, .28, .06, gold, .014);}],
    glasses: [() => {for (const e of [-1, 1]) {hoop(e * .18, 0, .14, .12, main, .026); disc(e * .18, 0, .12, .1, '#cfe8f4', -.008);} ln([[-.05, .03], [0, .07], [.05, .03]], main, .018); ln([[-.32, .03], [-.38, .12]], main, .016); ln([[.32, .03], [.38, .12]], main, .016);},
      () => {for (const e of [-1, 1]) {disc(e * .18, -.02, .15, .13, dark, 0); disc(e * .18 - .04, .02, .035, .05, '#8ab8d8', .016); hoop(e * .18, -.02, .15, .13, gold, .016);} ln([[-.05, .06], [.05, .06]], gold, .016); disc(.23, .28, .08, .08, yellow);}],
    home: [() => {disc(0, -.17, .16, .19, main, 0); bx(0, .02, .12, .08, main); bx(0, -.36, .28, .04, wood); for (const [x, y] of [[-.19, .24], [.05, .34], [.2, .18]]) {ln([[0, .04], [x, y]], green, .01); disc(x, y, .065, .04, green, .008); disc(x * .6, y * .72, .04, .028, green, .012);}},
      () => {for (let i = 0; i < 4; i++) bx(0, .28 - i * .065, .22 + i * .085, .068, yellow); bx(0, -.09, .035, .34, gold); bx(0, -.29, .26, .05, gold); disc(.25, -.23, .08, .07, main, .006); bx(0, -.35, .7, .05, wood);}],
    sport: [() => {disc(0, 0, .31, .31, '#e8762a', 0); ln([[-.31, 0], [.31, 0]], dark, .012); ln([[0, -.31], [0, .31]], dark, .012); for (const e of [-1, 1]) ln([[e * .22, .22], [e * .1, .08], [e * .08, -.08], [e * .2, -.23]], dark, .012);},
      () => {bx(0, -.18, .6, .1, white, 0, .04); bx(-.06, -.06, .44, .18, main, .006, .06); disc(.19, -.09, .12, .08, main, .014); ln([[-.3, .12], [-.08, .12]], dark, .016); ln([[-.34, .2], [-.04, .2]], dark, .016); ln([[-.27, .28], [-.1, .28]], dark, .016);}],
    acc: [() => {disc(0, -.14, .36, .07, main, 0); disc(0, -.04, .19, .2, main, .006); bx(0, -.15, .46, .1, k.__bg, -.004); disc(0, -.14, .36, .05, main, .002); bx(0, -.08, .37, .06, '#fff4dc', .022);},
      () => {ln([[-.24, .32], [-.05, .1], [.05, -.1], [-.02, -.34]], main, .06); ln([[.24, .32], [.05, .1], [-.02, -.05], [.14, -.32]], pink, .06); disc(0, .1, .09, .08, gold, .02);}],
    toy: [() => {const c = '#c8823a'; disc(0, -.14, .17, .19, c, 0); disc(0, .15, .15, .14, c, .01); for (const e of [-1, 1]) {disc(e * .12, .28, .065, .065, c, .004); disc(e * .18, -.09, .07, .1, c, .008); disc(e * .11, -.31, .08, .07, c, .012); disc(e * .05, .18, .016, .02, dark, .03, 8);} disc(0, .11, .06, .05, '#f2d8b0', .026); disc(0, .13, .02, .016, dark, .04, 8); ln([[-.09, .02], [.09, .02]], red, .024);},
      () => {for (const [x, y, col] of [[-.17, -.21, red], [.1, -.21, blue], [-.03, .05, yellow]]) {bx(x, y, .25, .25, col, 0, .03); disc(x, y, .055, .055, white, .016);} disc(.21, .2, .09, .09, green, .006); ln([[-.03, .18], [-.03, .34], [.09, .29], [-.03, .24]], red, .014);}],
    market: [() => {for (const [x, y, col] of [[-.17, .0, red], [0, .06, '#f39a1e'], [.17, .0, green], [-.08, .16, yellow], [.1, .17, red]]) disc(x, y, .105, .105, col, x * .02 + .006); bx(0, -.17, .58, .24, '#c89a5a', .024, .06); for (const y of [-.12, -.22]) ln([[-.28, y], [.28, y]], wood, .012); hoop(0, -.04, .29, .3, wood, .016);},
      () => {for (const [x, a] of [[-.14, .1], [.12, -.1]]) {for (let i = 0; i < 6; i++) disc(x + a * i * .12, .1 - i * .08, .085 - i * .011, .06, '#f08a1e', i * .002); for (const e of [-.08, 0, .08]) ln([[x, .13], [x + e, .32]], green, .018);}}]};
  (A[kind] || A.home)[v % 2]();
}
// 画框：u、v 是店内坐标，yaw 和原来的 printWall 一样
export function wallArt(R, u, y, v, w, h, yaw, i = 0) {const {k, f} = R, bg = ART_BG[((i % 4) + 4) % 4];
  k.at(f * u, y, -v, yaw, 1, () => {k.box('#e2a84c', 0, 0, .02, w + .09, h + .09, .04); k.box(bg, 0, 0, .046, w, h, .014);
    const s = Math.min(w, h) * 1.02; k.__bg = bg; k.at(0, 0, .064, 0, s, () => artDraw(k, R.art, i, R.main || '#2f7d73'));});}
// ---------- 侧墙四种：0 护墙板、1 整面陈列架、2 花砖 / 砖墙、3 素墙加壁灯；相邻两家不同（按铺位位置排好的表），颜色跟店的主色走 ----------
const mix = (a, b, t) => {const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = q => Math.round((x >> q & 255) * (1 - t) + (y >> q & 255) * t).toString(16).padStart(2, '0'); return '#' + m(16) + m(8) + m(0);};
const WALL = {"万石饼屋":0,"云裳花艺":1,"山海咖啡":2,"Juicy Supply":3,"柚子餐室":0,"闲庭香氛":1,"芒果眼镜":2,"晴川文具":3,"梧桐甜品":1,"潮汐甜品":0,"枫林花房":2,"燕尾咖啡":3,"澜庭甜品":1,"龙眼烘焙":0,"檐下花艺":2,"BASAO":3,"茶理宜世":0,"云间茶饮":1,"行舟小馆":2,"月白美妆":3,"海盐视界":0,"初雪书房":1,"桃溪饼屋":2,"雪松面馆":0,"TIMS 咖啡":3,"水岸香氛":1,"精品超市":2,"Tory Burch":3,"南风珠宝":0,"乌龙美妆":1,"鹿鸣衣舍":2,"Michael Kors":0,"沙坡珠宝":1,"秋水包铺":3,"北辰视界":2,"月影美妆":3,"方寸生活馆":0,"杨桃衣橱":1,"书院包铺":3,"渡口眼镜":2,"蒲草护肤":0,"松风美妆":1,"星河生活馆":2,"海风护肤":3,"腕表珠宝":0,"石间衣橱":1,"Emporio Armani":2,"日光衣舍":3,"栖木衣橱":0,"云顶服饰":1,"朝露器物":2,"鹭江皮具":3,"鸢尾衣舍":0,"溪岸衣舍":1,"茉莉生活馆":2,"莲花服饰":0,"贝壳衣舍":3,"小满衣舍":1,"海湾家居":2,"素白家居":0,"演武服饰":3,"橘颂衣舍":1,"有你好物":2,"奇物+":3,"麦田器物":0,"环岛包铺":1,"丁香服饰":2,"归帆服饰":3,"墨方家居":0,"清和衣橱":1,"凤凰木鞋履":3,"白鹭衣舍":2,"半夏服饰":0,"COS":1,"钟鼓生活馆":2,"青屿数码":3,"木棉制衣":0,"栀子玩具":1,"纸鸢书房":2,"浮光家居":3,"珍珠食堂":0,"拾贝烘焙":1,"石板数码":3,"繁花烘焙":2,"林间家居":0,"素履数码":1,"芦苇甜品":3,"听雨生活馆":2,"西窗制衣":0,"兰亭玩具":1,"琴巢":2,"青柠书房":3,"茅庐川菜":0,"大秦小宴":1,"同仁四季椰子鸡":2,"汀兰生活馆":3,"微澜餐室":0,"花间制衣":2,"暖阳玩具":1,"拾光书房":3,"言几又":0};
const shade = (c, t) => {const n = parseInt(c.slice(1), 16), m = x => Math.round(t >= 0 ? x + (255 - x) * t : x * (1 + t)); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(x => m(x).toString(16).padStart(2, '0')).join('');};
// 样式 1 架子上的一件货：甜品店摆甜品盒、小蛋糕、马卡龙；美妆店摆香水、精华瓶、面霜罐；别的业态摆罐子和贴标纸盒。(x, y 架面, z)，s = 哪一面墙
function shelfGood(R, x, y, z, s, t, w, c) {const {B, pot} = R, front = x - s * .048, cream_ = '#fff4dc', art = R.art;
  if (art === 'dessert' || art === 'cake' || art === 'bakery') {
    if (w === 0) {B(cream_, x, y, z, .14, .1, .18, .012); B(c, x, y + .1, z, .15, .025, .19, .008); B(c, front - s * .024, y, z, .006, .1, .03); for (const e of [-1, 1]) B(c, x, y + .125, z + e * .03, .045, .028, .045, .008);}   // 系丝带的蛋糕盒
    else if (w === 1) {pot('#e8c48a', x, y, z, [[0, .065], [.075, .065], [.08, .072, 1, cream_], [.11, .06, 1, cream_], [.125, .02, 1, cream_]], 8); pot('#c8203a', x, y + .125, z, [[0, .012], [.02, .02], [.04, .008]], 6); pot('#d9c4a8', x, y - .002, z, [[0, .085], [.012, .085]], 8);}   // 小蛋糕配托盘
    else {const MC = ['#f4a8b8', '#b8d890', '#f6d06a', '#c8a8e8', '#e8a878']; for (const [k, dz] of [[0, -.055], [1, .055]]) for (let h = 0; h < 2; h++) pot(MC[(t + h + k) % 5], x, y + h * .048, z + dz, [[0, .044], [.022, .036, 1, cream_], [.042, .044]], 6);}}   // 两摞马卡龙
  else if (art === 'beauty') {
    if (w === 0) {B(c, x, y, z, .075, .15, .11, .022); B(cream_, front + s * .006, y + .04, z, .006, .06, .07); pot('#e2a84c', x, y + .15, z, [[0, .016], [.03, .016], [.032, .034], [.07, .034], [.085, .012]], 8);}   // 香水
    else if (w === 1) {for (const dz of [-.05, .05]) pot(dz < 0 ? c : cream_, x, y, z + dz, [[0, .038], [.13, .038], [.155, .016], [.17, .016, 1, '#e2a84c'], [.2, .018, 1, '#4a342a'], [.235, .008, 1, '#4a342a']], 8);}   // 滴管精华两瓶
    else {pot(cream_, x, y, z, [[0, .068], [.065, .072], [.068, .074, 1, '#e2a84c'], [.1, .07, 1, '#e2a84c'], [.108, .04, 1, '#e2a84c']], 10); pot(c, x, y + .108, z, [[0, .05], [.055, .05], [.06, .052, 1, cream_], [.082, .045, 1, cream_]], 10);}}   // 两层面霜罐
  else if (w !== 2) pot(c, x, y, z, [[0, .055], [.18 + (t % 2) * .08, .055], [.27 + (t % 2) * .08, .018, 1, '#4a342a']], 6);
  else {const h = .14 + (t % 3) * .04; B(c, x, y, z, .09, h + .04, .17); B(cream_, front, y + h * .3, z, .006, h * .45, .11);}}
export function sideWalls(R, {skip = () => false, trim = wood, from = .5} = {}) {
  const {B, hw, D, H, f} = R, st = R.main ? (WALL[R.shop] || 0) : 0, main = R.main || trim, PI_ = Math.PI;
  for (const s of [-1, 1]) {const u = s * (hw - .06), L = D - .12;
    const arts = (y, h) => {let n = 0; for (let v = from + 1.3; v < D - 1.0; v += 3.2, n++) if (!skip(s, v)) wallArt(R, u - s * .09, y, v, .92, h, -s * f * PI_ / 2, n + (s > 0 ? 1 : 0));};
    if (st === 0) {const tc = R.main ? shade(main, -.12) : trim;
      B('#ffe4bd', u, 0, D / 2, .06, H, D - .1); B(tc, u - s * .035, 0, D / 2, .03, 1.04, L);
      for (const h of [.1, 1.04, H - .28]) B(gold, u - s * .06, h, D / 2, .022, .034, D - .14);
      arts(2.05, 1.0);
      for (let v = from + 1.1; v < D - 1.0; v += 2.3) if (!skip(s, v)) for (let j = 0; j < 3; j++) B(tc, u - s * .045, 1.08, v + .82 + j * .12, .03, H - 1.36, .048);}
    else if (st === 1) {B('#ffedd0', u, 0, D / 2, .06, H, D - .1); B(shade(main, -.1), u - s * .035, 0, D / 2, .03, .2, L);
      const PK = [main, shade(main, .45), '#fff4dc', '#e2a84c', shade(main, -.25)];
      for (let v = from + .55, j = 0; v < D - 1.0; v += 1.0, j++) {if (skip(s, v)) continue;
        B(shade(main, .72), u - s * .036, .24, v, .012, 2.5, .94);
        for (const [q, y] of [.55, 1.25, 1.95].entries()) {B(oak, u - s * .12, y, v, .17, .035, .96);
          for (let i = 0; i < 3; i++) {const t = (i + j * 2 + q) % 5, z = v - .3 + i * .3, c = PK[t];
            shelfGood(R, u - s * .12, y + .035, z, s, t, (q + j + i) % 3, c);}}
        B(gold, u - s * .12, .24, v + .5, .18, 2.3, .022);}}
    else if (st === 2) {const brick = R.shop.length % 2 === 1;
      B(shade(main, brick ? .5 : .68), u, 0, D / 2, .06, 2.62, D - .1); B('#ffedd0', u, 2.62, D / 2, .06, H - 2.62, D - .1); B(gold, u - s * .05, 2.6, D / 2, .03, .05, L);
      const gl = shade(main, brick ? .82 : .3);
      if (brick) for (let y = .17, q = 0; y < 2.6; y += .19, q++) {B(gl, u - s * .033, y, D / 2, .006, .016, L); for (let v = .3 + (q % 2) * .23; v < D - .2; v += .46) B(gl, u - s * .033, y - .17, v, .006, .17, .016);}
      else {for (let y = .45; y < 2.6; y += .45) B(gl, u - s * .033, y, D / 2, .006, .012, L); for (let v = .45; v < D - .2; v += .45) B(gl, u - s * .033, .02, v, .006, 2.56, .012);
        for (let y = .225, q = 0; y < 2.5; y += .45, q++) for (let v = .675 + (q % 2) * .45; v < D - .3; v += .9) B(gl, u - s * .036, y - .07, v, .006, .14, .14);}
      arts(1.85, .92);}
    else {B(mix(main, '#ffe0b0', .9), u, 0, D / 2, .06, H, D - .1); B(shade(main, -.05), u - s * .035, 0, D / 2, .025, .24, L); B(gold, u - s * .05, .24, D / 2, .02, .025, L);
      arts(1.9, .95);
      for (let v = from + 2.25; v < D - .9; v += 2.3) {if (skip(s, v)) continue; B(gold, u - s * .06, 1.86, v, .03, .34, .1); B(gold, u - s * .12, 1.98, v, .14, .025, .025); R.ball('#fff1c4', u - s * .19, 2.08, v, .1, 1); B(shade(main, -.1), u - s * .19, 2.15, v, .18, .05, .18); B('#fff6da', u - s * .04, 2.2, v, .008, .5, .3, 0, .6);}}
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
    for (let v = 2.2, i = 0; v < D - 1.2; v += 1.55, i++) wallArt(R, hw - .16, 3.0, v, .9, .8, -f * PI / 2, i + 1);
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
    for (const [u, i] of [[-hw * .62, 1], [-hw * .28, 2]]) wallArt(R, u, 1.95, D - .18, .92, 1.5, 0, i);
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
    for (const s of [-1, 1]) for (let v = 2.5, i = 0; v < (s > 0 ? fv - .6 : D - 2.2); v += 1.6, i++) wallArt(R, s * (hw - .16), 3.05, v, .9, .8, -s * f * PI / 2, i + (s > 0 ? 1 : 0));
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
export function goodsColors(O) {const c = (O.goods || []).map(g => g.m && g.m.c).filter(Boolean); return c.length ? c : PALG;}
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
export function item(R, t, i, u, y, v, col, big = 1) {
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
  } else if (t === 'acc') {const j = i % 4;
    if (j === 0) {R.disk(col, u, y + .012, v, .12 * s, .02, 14); R.pot(col, u, y + .02, v, [[0, .072 * s], [.07 * s, .066 * s], [.095 * s, .03 * s]], 12); R.ring('#fff4dc', u, y + .035, v, .074 * s, .012);}
    else if (j === 1) {for (let q = 0; q < 3; q++) B(q === 1 ? '#fff4dc' : col, u + q * .012, y + q * .028 * s, v, .2 * s, .026 * s, .17 * s);}
    else if (j === 2) item(R, 'glasses', i, u, y, v, col, big); else saleBag(k, f * u, y, -v, col, s * .6, 0, '鹭岛');
  } else if (t === 'shoe') {for (const q of [-.075, .075]) {B('#f4efe6', u + q * s, y, v, .11 * s, .035 * s, .27 * s); B(col, u + q * s, y + .035 * s, v + .005, .105 * s, .065 * s, .24 * s, .03); B(col, u + q * s, y + .07 * s, v + .07 * s, .095 * s, .08 * s, .1 * s); B(ink, u + q * s, y + .1 * s, v - .02 * s, .05 * s, .012, .07 * s);}
  } else if (t === 'bag') saleBag(k, f * u, y, -v, col, s, 0, '鹭岛');
}
const WORD = {acc: ['帽 子', '丝 巾', '墨 镜'], beauty: ['彩 妆 台', '香 氛', '护 肤'], home: ['生 活 好 物', '厨 房 小 件', '软 装'], jewel: ['臻 选 珠 宝', '腕 表', '定 制'], glasses: ['镜 架', '太 阳 镜', '验 光'], bag: ['手 袋', '配 件', '新 品'], shoe: ['男 鞋', '女 鞋', '试 鞋']};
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
    wallArt(R, 0, 1.75, D - .17, Math.min(1.5, span * .3), Math.min(1.3, top - 1.2), 0, O.name.length % 4);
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
  const narrow = hw < 2.3, shallow = D < 4.5, nv = narrow ? cfg.nv || 0 : 0, cu = (cfg.b === 1 ? -1 : 1) * (nv ? -1 : 1) * (hw - (narrow ? .72 : 1.25)), cwu = narrow ? 1.05 : 1.4, words = WORD[t];
  const Z = blocker(O), spots = [];   // 中间的展台 [u, v, wu, dv, 标签]
  if (!shallow) {
    const v0 = 2.6, v1 = D - 1.7;
    if (nv === 1) {if (D > 4.8) spots.push([0, Math.min(v1, D * .56), .8, .8, '']);}
    else if (nv === 2) {}
    else if (narrow) {if (v1 - v0 > 1.2) spots.push([-(Math.sign(cu)) * (hw - .5), (v0 + v1) / 2, .62, Math.min(2.6, v1 - v0), '']);}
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
      if (nv === 1) {R.pot(cfg.c, u, .03, v, [[0, .36], [.06, .4, 1, gold], [.1, .35], [.7, .3], [.74, .42, 1, gold], [.8, .42, 1, cream], [.82, .36, 1, cream]], 20); for (let j = 0; j < 3; j++) item(R, t, j, u - .22 + j * .22, .85, v + (j === 1 ? .14 : -.06), cols[j % cols.length], 1.1); R.pot(gold, u, .85, v + .02, [[0, .03], [.55, .02], [.57, .12], [.6, .02]], 10); R.ball(light, u, 1.5, v + .02, .09, 1); R.shade(u, v, .9, .9);}
      else if (cfg.m === 1 && !label && !narrow) {R.pot(cfg.c, u, .03, v, [[0, .56], [.06, .6, 1, gold], [.1, .54], [.46, .5], [.5, .56, 1, gold], [.56, .56, 1, cream], [.58, .5, 1, cream]], 24); for (let j = 0; j < 3; j++) item(R, t, j, u - .26 + j * .26, .61, v + (j === 1 ? .16 : -.08), cols[j % cols.length], 1.25); R.shade(u, v, .9, .9);}
      else if (narrow) {B(cfg.c, u, .06, v, wu, .76, dv, .04); B(shell, u, .82, v, wu + .06, .04, dv + .06, .012); for (let w = v - dv / 2 + .24; w < v + dv / 2 - .12; w += .42, i++) item(R, t, i, u, .86, w, cols[i % cols.length]);}
      else plinth(R, t, u, v, wu, dv, cfg.m === 2 && !label ? wood : cfg.c, cols, i += 3, label);}
    if (nv === 2 && D > 4.2) {const s = -Math.sign(cu), x = s * (hw - .34), a = 2.4, b = D - .9, m = (a + b) / 2, L = b - a;   // 到顶货柜
      B(cfg.c, x, 0, m, .46, .62, L, .02); B(gold, x, .62, m, .5, .03, L + .02); B(cfg.c, s * (hw - .12), .62, m, .05, 2.75, L);
      for (const [j, y] of [.66, 1.28, 1.9, 2.52].entries()) {if (j) B(oak, x, y - .05, m, .4, .045, L); let i = j * 2; for (let v = a + .25; v < b - .15; v += .46, i++) item(R, t, i, x, y, v, cols[i % cols.length]); B(light, s * (hw - .16), y + .5, m, .02, .022, L - .1, 0, 1.3);}
      for (let v = a; v <= b + .01; v += L / Math.max(1, Math.round(L / 1.3))) B(gold, s * (hw - .55), 0, v, .03, 3.37, .03);
      B(cfg.c, x, 3.34, m, .5, .2, L + .04, .02);}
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
  Z.blk(cu, 1.15, cwu + .05, .58); Z.blk(0, D - .28, W - .2, .5); if (nv === 2 && D > 4.2) Z.blk(-Math.sign(cu) * (hw - .34), (2.4 + D - .9) / 2, .56, D - 3.3);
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
  const tv = Math.min(D * .46, D - 2.6), tables = [], line = cfg.line || '', shallow = D < 4.5, cuv = shallow ? 1.2 : 2.45, mv = shallow ? D - .6 : D - .95, md = shallow ? .5 : .9, msc = line === 'kids' ? .68 : .95;
  if (D > 4.8) {const usable = Math.min(W - 3.4, 16), n = Math.max(0, Math.min(4, Math.floor(usable / 2.3)));
    for (let i = 0; i < n; i++) {const u = (i - (n - 1) / 2) * (usable / n); tables.push([u, tv + (D > 8.5 && i % 2 ? 1.4 : 0)]); if (D > 11 && line) tables.push([u, tv + 3.6]);}}
  const Z = blocker(O), racks = [], fx = (line === 'sport' || line === 'design') && hw > 2.6 && D > 6.4 ? [-RS * (hw - 1.05), D - 2.5] : null;
  const res = room(O, T, O.name, R => {
    const {k, B, H, f} = R, S = studio(T), M = (u, v, y, a, sc, id) => cfg.men ? manMannequin(S, u, y, v, a, sc, id) : S.mannequin(u, y, v, a, sc, id, PAL), inkC = lum(main) > .62 ? ink : light;
    floorCeil(R, {plank: cfg.b === 2 ? '#ffd597' : '#ffe6bc', seam: cfg.b === 2 ? {wood: true, c: '#e8ac66'} : {c: '#efcf98'}, rug: cfg.c2, rugW: Math.min(2.2, W * .4), rugTo: Math.max(1.8, D - 2.3)});
    sideWalls(R, {skip: (s, v) => v > 1.6 && v < D - 2.6, trim: cfg.b === 1 ? '#a85c34' : wood, from: -.5});
    if (hw > 1.6) for (const s of [-1, 1]) {const a = 2.0, b = s === RS && room_ ? fv - .25 : fx && s === -RS ? D - 3.3 : D - 1.6, m = (a + b) / 2, L = b - a, u = s * (hw - .42); if (L < 1) continue; racks.push([u, m, L]);
      B(oak, u, .04, m, .6, .12, L + .1, .02); B(gold, u - s * .3, .06, m, .016, .03, L + .1); B(oak, u, 2.06, m, .5, .08, L + .14, .02); B(light, u - s * .22, 2.035, m, .025, .02, L, 0, 1.3);
      for (const v of [a, b]) B(gold, u + s * .18, .16, v, .035, 1.9, .035); B(gold, u, 1.62, m, .03, .03, L);
      for (let v = a + .28, i = 0; v < b - .15 && i < 14; v += .48, i++) {B(gold, u, 1.5, v, .014, .14, .014); S.local(u, .1, v, -s * PI / 2, 1.0, () => S.shirt(PAL[(i + (s > 0 ? 4 : 0)) % 8], i % 4 === 3 ? 2 : 0));}
      for (let v = a + .4, i = 0; v < b - .3 && i < 6; v += .66, i++) B(PAL[(i * 3 + 1) % 8], u, 2.14, v, .34, .2, .4, .04);}
    B(main, 0, 0, D - .08, W - .1, H, .08); B(gold, 0, H - .3, D - .14, W - .14, .06, .07);
    const sw = Math.min(4.0, W - .8); R.sign(0, H - 1.06, D - .19, sw, .74, O.name, cfg.en, main, inkC); for (const e of [-1, 1]) B(light, e * (sw / 2 + .12), H - 1.08, D - .17, .05, .76, .04, .01, 1.2);
    const span = Math.min(W - 1.0, 9), nm = Math.max(1, Math.min(4, Math.floor(span / 1.1)));
    B(cream, 0, .03, mv, span, .2, md, .08); B(gold, 0, .14, mv - md / 2, span, .03, .02);
    for (let i = 0; i < nm; i++) {const u = (i - (nm - 1) / 2) * (span / nm);
      if (cfg.b === 1) {const r = .42, cy = 1.95; B(cream, u, .55, D - .14, r * 2, cy - .55, .03); for (let j = 0; j < 6; j++) {const a = j / 6; B(cream, u, cy + a * r, D - .14, 2 * r * Math.sqrt(1 - a * a), r / 6 + .004, .03);} for (const e of [-1, 1]) B(gold, u + e * (r + .02), .25, D - .17, .035, cy - .25, .035);}
      else if (cfg.b === 2) {B(gold, u, .3, D - .14, .96, 2.36, .03); B('#fff0d6', u, .34, D - .165, .88, 2.28, .012); B(gold, u, 2.3, D - .185, .7, .025, .016);}
      else wallArt(R, u, 1.85, D - .18, .84, 1.45, 0, i);
      M(u, mv, .23, (i - (nm - 1) / 2) * -.14, msc, line === 'sport' ? i * 4 + 2 : i + (cfg.m * 2) % 5);}
    if (room_) {for (const x of [-.95, .95]) B(oak, fu + x, 0, fv + .9, .07, 2.45, 1.8, .02);
      B(oak, fu, 2.45, fv, 1.96, .16, .08, .02); B(gold, fu, 2.43, fv - .045, 1.96, .025, .015); R.sign(fu, 2.66, fv - .05, 1.1, .3, '试 衣 间', 'FITTING', main, inkC);
      for (let i = 0; i < 6; i++) B(i % 2 ? cfg.c2 : main, fu + RS * (.34 + i * .1), .12, fv + .02, .11, 2.28, .05, .025);}
    for (const [j, [u, v]] of tables.entries()) {
      if (cfg.m === 1) {R.pot(gold, u, .03, v, [[0, .3], [.04, .3], [.06, .025], [1.42, .025], [1.46, .05]], 12); R.ring(gold, u, 1.45, v, .5, .018); for (let a = 0, i = 0; a < 6.2; a += .63, i++) S.local(u + Math.sin(a) * .5, .1, v + Math.cos(a) * .5, a, .96, () => S.shirt(PAL[(i + j) % 8], i % 3 === 2 ? 2 : 0));}
      else if (line === 'sport') {counter(R, u, v, 1.45, .8, .9, main, j % 2 ? '运 动 装 备' : '跑 鞋 专 区', j % 2 ? 'GEAR' : 'RUNNING');
        for (let i = 0; i < 3; i++) {const x = u - .44 + i * .44, c = PAL[(i + j * 2) % 8]; if (j % 2) {if (i === 1) {R.ball('#e8762a', x, .97, v, .17); R.ring(ink, x, .97, v, .172, .008);} else for (let q = 0; q < 3; q++) R.pot(PAL[(i + q + j) % 8], x - .1 + q * .1, .8, v, [[0, .045], [.34 - q * .04, .045], [.36 - q * .04, .015]], 8);} else {B('#fff4ea', x, .8, v, .16, .05, .4, .02); B(c, x, .85, v + .02, .15, .09, .36, .04); B(c, x, .9, v + .12, .13, .09, .13, .03);}}}
      else if (line === 'kids') {counter(R, u, v, 1.45, .6, .9, main, j % 2 ? '玩 具 角' : '小 小 衣 橱', j % 2 ? 'PLAY' : 'KIDS');
        for (let i = 0; i < 3; i++) {const x = u - .44 + i * .44, c = PAL[(i * 2 + j) % 8]; if (i === 1) {const bear = '#c8823a'; R.ball(bear, x, .76, v, .13); R.ball(bear, x, .97, v, .11); for (const e of [-1, 1]) {R.ball(bear, x + e * .08, 1.06, v, .045); R.ball(bear, x + e * .09, .65, v - .09, .05);} R.ball('#f2d8b0', x, .95, v - .09, .045);} else for (const [dx, dy, q] of [[-.08, 0, 0], [.09, 0, 3], [0, .14, 5]]) B(PAL[(i + q) % 8], x + dx, .6 + dy, v, .14, .14, .14, .02);}}
      else {counter(R, u, v, 1.45, .8, .9, main, j % 2 ? '基 础 款' : '本 季 新 品', j % 2 ? 'BASIC' : 'NEW IN');
        for (let i = 0; i < 3; i++) for (let q = 0; q < 2; q++) for (let n = 0; n < 3 - ((i + q) % 2); n++) B(PAL[(i * 2 + q * 3 + n + j) % 8], u - .44 + i * .44, .8 + n * .065, v - .2 + q * .4, .35, .06, .3, .02);}
      pendant(R, u, v, amber, 2.75);}
    if (W > 4.4 && !shallow) for (const s of [-1, 1]) {const u = s * (hw - 1.55); if (s === -RS) continue; B(cream, u, .03, .85, .8, .14, .6, .06); B(gold, u, .1, .55, .8, .025, .015); M(u, .85, .17, s * .28, msc, s > 0 ? 3 : 5); Z.blk(u, .85, .85, .65);}
    if (fx && line === 'sport') {const [x, v] = fx;   // 店里的投篮机
      B('#2a2b2f', x, 0, v, 1.0, .5, 1.2, .04); for (const e of [-.47, .47]) B(main, x + e, .5, v, .05, 1.55, 1.2); B('#f4f6f8', x, 1.35, v + .5, .86, .62, .04, .01); B('#d8342c', x, 1.45, v + .47, .3, .22, .01); R.ring('#ff7a1a', x, 1.44, v + .28, .17, .018); for (let a = 0; a < 6.2; a += .785) k.line('#f4f4f4', [[f * (x + .17 * Math.cos(a)), 1.44, -(v + .28 + .17 * Math.sin(a))], [f * (x + .09 * Math.cos(a + .4)), 1.18, -(v + .28 + .09 * Math.sin(a + .4))]], .006, 3); for (const [e, d] of [[-.22, -.3], [.05, -.38], [.28, -.24]]) {R.ball('#e8762a', x + e, .64, v + d, .13); R.ring(ink, x + e, .64, v + d, .132, .006);} R.sign(x, 2.2, v - .5, .9, .26, '投 篮 机', 'SHOOT', main, inkC); for (const e of [-.47, .47]) B(main, x + e, 2.02, v - .5, .05, .3, .05);}
    if (fx && line === 'design') {const [x, v] = fx;   // 印 T 恤台
      B(oak, x, 0, v, 1.1, .78, 1.0, .03); B(shell, x, .78, v, 1.16, .04, 1.06, .012); B('#3a3d40', x - .2, .82, v + .05, .5, .09, .56, .03); B('#3a3d40', x - .2, 1.02, v + .34, .5, .34, .09, .03); B(gold, x - .2, 1.36, v + .3, .3, .03, .03); S.local(x - .2, .93, v + .02, 0, .42, () => S.shirt('#f6f4ee', 0)); for (let q = 0; q < 4; q++) B(PAL[q], x + .34, .82 + q * .05, v - .1, .36, .046, .32, .012); R.sign(x, 2.05, v + .3, 1.0, .28, '印 T 恤', 'PRINT', main, inkC); for (const e of [-.4, .4]) B(ink, x + e, 2.19, v + .3, .01, H - 2.2, .01);}
    counter(R, cu, cuv, Math.min(1.4, W * .34), 1.02, .54, main, W > 4.4 ? '收 银 台' : '', 'CASHIER'); B(ink, cu - .24, 1.02, cuv + .05, .24, .19, .03, .008); saleBag(k, f * (cu + .3), 1.02, -(cuv - .03), cream, .75, .15, '鹭岛');
    stand(R, O, cu, cuv + .63, .3);
    R.mesh(S.finish());
  }, .08 + (cfg.lift || 0));
  for (const [u, m, L] of racks) Z.blk(u, m, .65, L);
  for (const [u, v] of tables) Z.blk(u, v, cfg.m === 1 ? 1.25 : 1.55, cfg.m === 1 ? 1.25 : 1.0);
  Z.blk(0, mv, Math.min(W - 1.0, 9), md); if (fx) Z.blk(fx[0], fx[1], 1.2, 1.3); Z.blk(cu, cuv, Math.min(1.4, W * .34) + .05, .6);
  if (room_) {Z.blk(fu - .95, fv + .9, .15, 1.8); Z.blk(fu + .95, fv + .9, .15, 1.8); O.room = [fu, fv];}
  Z.guest(0, Math.min(2.4, D - 1.6)); if (W > 9) {Z.guest(2.4, D * .4); Z.guest(-2.4, D * .62);}
  return res;
}
export const STYLES = {tea: teaShop, bag: bagShop, wear: wearShop, shop: boutiqueShop, cloth: apparelShop};
