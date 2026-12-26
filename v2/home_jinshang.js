import {freePix} from './freepix.js?v=1012';
import {homeMirror} from './home_mirror.js?v=1012';
// ---------- 金尚小区 · 简装老房（生图建模 · 装修玩法第一批，2026-12-11）----------
// 现实：金尚小区在湖里金尚路，1998 年左右建成，74 栋 1～7 层楼梯房，一梯两户、南北通透，66～96 ㎡ 的两房和小三房（安居客、房天下挂牌）。
// 位置：卫星图核对过，游戏里这片是一排排板楼；换掉小区标签南边那栋（原来错猜成 55.7 米高的楼块）。
// 楼：两个单元、7 层，长 41.9 × 深 8.4 米，长边偏 13°。1 单元西户 A（两房 65 ㎡）、东户 D（三房 89 ㎡）；2 单元西户 B（两房大客厅 75 ㎡）、东户 C（小三房 79 ㎡）。
// 卖的是 3 楼：买下以后选一户（= 选户型），选定后那一户就是你家；另外三户还空着，可以进去看。
// 室内是毛坯：水泥地、白腻子墙、灯泡吊在电线上；卫生间有坐便和淋浴、厨房有水泥台和水槽，主卧地上一张床垫（买下选定以后才有），能睡。
// 进出：北面两个单元门按 F「上楼」（过场）到 3 楼楼梯间；楼梯间按 F 下楼。
// 对外：ctx.homeJinshang = {fl, UNITS, pick(), choose(k), openPicker(), SITE, Y3, L2W, W2L}；装修（第二批起）按 UNITS[k] 的房间摆家具。
import {makeFlat, makeWinLights, makeYardLights, FURN} from './home_flat.js?v=1012';
import {JS_K, jsWarp, jsFurn} from './home_plans.js?v=1012';
import {sharedUI} from './mall_act.js?v=1012';
import {SLOTS, TYPES, STYLES, STYLE_ORDER, slotPrice} from './decor_data.js?v=1012';
import {makeAppl} from './decor_appl.js?v=1012';
import {makePetParcels} from './decor_pet.js?v=1012';
import {makeDecorKit, FURN as DFURN, APPL, parcel, accentWall, curtains, ceilingLamp} from './decor_furn.js?v=1012';

const A = -13 * Math.PI / 180;   // 朝向（长边朝东偏南 13°）
const K = JS_K;   // 生图建模 v781：×1.25（总策划 12-12；?oldhome 看放大前）
// v786：放大后南侧两头压进弯路、东头整段压着一条路（地编核对：3 条车道穿楼）。楼心顺楼的朝向往北挪 7 米、往西挪 5 米：
// 离车行道 0.8 米，人行道只擦到 1.9 ㎡，占地里没有树、灯、停车位（data/c/22_-24 算过）；?oldhome 还在原位
const NS = K > 1 ? 7 : 0, EW = K > 1 ? -5 : 0, C0 = {x: 5676.2 - NS * Math.sin(A) + EW * Math.cos(A), z: -5906.5 - NS * Math.cos(A) - EW * Math.sin(A)};   // 楼中心
const L = 41.9 * K, D = 8.4 * K, FH = K > 1 ? 3.15 : 2.9, HI = K > 1 ? 2.95 : 2.75, BASE = .45, NF = 7, FLOOR = 2;   // 楼长、楼深、层高、室内净高、勒脚、层数、卖的是第 3 层（下标 2）
const ca = Math.cos(A), sa = Math.sin(A);
export const SITE = {x: C0.x - (L / 2 * ca - D / 2 * sa), z: C0.z - (-L / 2 * sa - D / 2 * ca), a: A};   // 楼的西南角（阳台不算）

// 四户：k、户型名、在楼里的 u 起点、宽、在哪个室内（J1 = 1 单元，J2 = 2 单元）、门在哪面墙；房间、内墙（门洞 [a, b, 开向]）、南北窗、山墙窗、阳台、床垫、卫生间、厨房
// 坐标都是这一户自己的（u 从这户西墙算起，v 从南墙算起）
export const UNITS = {
  A: {k: 'A', n: 'A 户型 · 两房两厅', area: 65, u0: 0, W: 7.8, J: 'J1', door: {side: 'E', v: [4.2, 5.1]},
    rooms: [['客餐厅', 0, 0, 4.4, 5.8], ['主卧', 4.4, 0, 7.8, 4.0], ['过道', 4.4, 4.0, 7.8, 5.4], ['', 4.4, 5.4, 5.2, 5.8], ['次卧', 0, 5.8, 3.0, 8.4], ['厨房', 3.0, 5.8, 5.2, 8.4], ['卫生间', 5.2, 5.4, 7.8, 8.4], ['阳台', 0, -1.3, 4.4, 0]],
    iw: [[4.4, 0, 4.4, 4.0], [4.4, 4.0, 7.8, 4.0, [[5.0, 5.9, 1]]], [0, 5.8, 3.0, 5.8, [[1.8, 2.6, 1]]], [3.0, 5.8, 3.0, 8.4], [3.0, 5.8, 5.2, 5.8, [[3.4, 4.2, 1]]], [5.2, 5.4, 5.2, 8.4], [5.2, 5.4, 7.8, 5.4, [[5.5, 6.3, 1]]]],
    S: [[.5, 3.9, 0, 2.3, 'slide'], [5.0, 7.2, .9, 2.3, 'win']], N: [[.7, 2.3, .9, 2.3, 'bar'], [3.6, 4.8, 1.0, 2.3, 'bar'], [6.0, 6.8, 1.5, 2.2, 'frost']], G: [[1.2, 3.4, .9, 2.3, 'win'], [6.4, 7.6, .9, 2.3, 'bar']],
    bal: [0, 4.4], bed: [6.1, 1.9], wc: [7.68, 7.5, 'W'], sh: [5.7, 0], kit: [4.1, 'S', 2.0], light: [[2.2, 2.6], [6.1, 2.0], [6.1, 4.7], [1.5, 7.1], [4.1, 7.1], [6.5, 6.9]]},
  D: {k: 'D', n: 'D 户型 · 三房两厅', area: 89, u0: 10.4, W: 10.6, J: 'J1', door: {side: 'W', v: [4.5, 5.4]},
    rooms: [['主卧', 0, 0, 3.8, 4.2], ['走廊', 0, 4.2, 3.8, 5.8], ['次卧', 0, 5.8, 3.0, 8.4], ['卫生间', 3.0, 5.8, 4.8, 8.4], ['客厅', 3.8, 0, 7.6, 5.8], ['次卧', 7.6, 0, 10.6, 4.2], ['餐厅', 7.6, 4.2, 10.6, 5.8], ['厨房', 4.8, 5.8, 7.2, 8.4], ['书房', 7.2, 5.8, 10.6, 8.4], ['阳台', 3.8, -1.3, 7.6, 0]],
    iw: [[3.8, 0, 3.8, 4.2], [0, 4.2, 3.8, 4.2, [[2.6, 3.4, 1]]], [0, 5.8, 10.6, 5.8, [[.5, 1.3, 1], [3.2, 3.8, 1], [5.2, 6.0, 1], [8.4, 9.2, 1]]], [3.0, 5.8, 3.0, 8.4], [4.8, 5.8, 4.8, 8.4], [7.2, 5.8, 7.2, 8.4], [7.6, 0, 7.6, 4.2], [7.6, 4.2, 10.6, 4.2, [[8.0, 8.8, 1]]]],
    S: [[.8, 3.0, .9, 2.3, 'win'], [4.2, 7.2, 0, 2.3, 'slide'], [8.0, 10.0, .9, 2.3, 'win']], N: [[.7, 2.3, .9, 2.3, 'bar'], [3.6, 4.2, 1.5, 2.2, 'frost'], [5.4, 6.6, 1.0, 2.3, 'bar'], [8.0, 9.8, .9, 2.3, 'bar']], G: null,
    bal: [3.8, 7.6], bed: [1.9, 2.0], wc: [4.68, 7.6, 'W'], sh: [3.45, 0], kit: [6.0, 'S', 2.2], light: [[1.9, 2.1], [1.9, 5.0], [1.5, 7.1], [3.9, 7.1], [5.7, 2.9], [9.1, 2.1], [9.1, 5.0], [6.0, 7.1], [8.9, 7.1]]},
  B: {k: 'B', n: 'B 户型 · 两房大客厅', area: 75, u0: 21.0, W: 8.9, J: 'J2', door: {side: 'E', v: [4.3, 5.2]},
    rooms: [['客餐厅', 0, 0, 5.0, 6.0], ['主卧', 5.0, 0, 8.9, 4.2], ['过道', 5.0, 4.2, 8.9, 5.6], ['', 5.0, 5.6, 5.6, 6.0], ['次卧', 0, 6.0, 3.2, 8.4], ['厨房', 3.2, 6.0, 5.6, 8.4], ['卫生间', 5.6, 5.6, 7.6, 8.4], ['洗衣间', 7.6, 5.6, 8.9, 8.4], ['阳台', 0, -1.3, 5.0, 0]],
    iw: [[5.0, 0, 5.0, 4.2], [5.0, 4.2, 8.9, 4.2, [[5.7, 6.6, 1]]], [0, 6.0, 3.2, 6.0, [[2.0, 2.8, 1]]], [3.2, 6.0, 3.2, 8.4], [3.2, 6.0, 5.6, 6.0, [[3.6, 4.4, 1]]], [5.6, 5.6, 5.6, 8.4], [5.6, 5.6, 8.9, 5.6, [[5.9, 6.7, 1], [7.8, 8.6, 1]]], [7.6, 5.6, 7.6, 8.4]],
    S: [[.5, 4.5, 0, 2.3, 'slide'], [5.8, 8.2, .9, 2.3, 'win']], N: [[.8, 2.4, .9, 2.3, 'bar'], [3.8, 5.0, 1.0, 2.3, 'bar'], [6.2, 7.0, 1.5, 2.2, 'frost'], [7.9, 8.6, 1.2, 2.3, 'bar']], G: null,
    bal: [0, 5.0], bed: [6.95, 2.0], wc: [7.48, 7.5, 'W'], sh: [6.05, 0], kit: [4.4, 'S', 2.2], wash: [8.25, 8.28], light: [[2.5, 3.0], [6.95, 2.1], [6.9, 4.9], [1.6, 7.2], [4.4, 7.2], [6.6, 7.0], [8.25, 7.0]]},
  C: {k: 'C', n: 'C 户型 · 小三房', area: 79, u0: 32.5, W: 9.4, J: 'J2', door: {side: 'W', v: [4.4, 5.3]},
    rooms: [['主卧', 0, 0, 3.8, 4.0], ['走廊', 0, 4.0, 3.8, 5.8], ['书房', 0, 5.8, 2.6, 8.4], ['卫生间', 2.6, 5.8, 4.4, 8.4], ['厨房', 4.4, 5.8, 6.6, 8.4], ['次卧', 6.6, 5.8, 9.4, 8.4], ['客餐厅', 3.8, 0, 9.4, 5.8], ['阳台', 3.8, -1.3, 9.4, 0]],
    iw: [[3.8, 0, 3.8, 4.0], [0, 4.0, 3.8, 4.0, [[2.6, 3.4, 1]]], [0, 5.8, 9.4, 5.8, [[.6, 1.4, 1], [2.9, 3.6, 1], [4.8, 5.6, 1], [7.6, 8.4, 1]]], [2.6, 5.8, 2.6, 8.4], [4.4, 5.8, 4.4, 8.4], [6.6, 5.8, 6.6, 8.4]],
    S: [[.8, 3.0, .9, 2.3, 'win'], [4.4, 8.8, 0, 2.3, 'slide']], N: [[.6, 2.0, .9, 2.3, 'bar'], [3.2, 3.8, 1.5, 2.2, 'frost'], [5.0, 6.1, 1.0, 2.3, 'bar'], [7.2, 8.8, .9, 2.3, 'bar']], G: [[1.2, 3.4, .9, 2.3, 'win'], [6.6, 7.8, .9, 2.3, 'bar']],
    bal: [3.8, 9.4], bed: [1.9, 1.9], wc: [4.28, 7.5, 'W'], sh: [3.05, 0], kit: [5.5, 'S', 2.0], light: [[1.9, 2.0], [1.9, 4.9], [1.3, 7.1], [3.5, 7.1], [5.5, 7.1], [8.0, 7.1], [6.6, 2.9]]},
};
const CORE = {J1: 7.8 * K, J2: 8.9 * K}, CW = 2.6 * K;   // 楼梯间在各自室内里的 u 起点、宽
const JOFF = {J1: 0, J2: 21.0 * K}, JW = {J1: 21.0 * K, J2: 20.9 * K};
// 放大：UNITS 和装修家具位（decor_data.js 的 SLOTS，宠物、家电也读它）原地换成放大后的坐标；home_plans.js 的户型图同一套 jsWarp / jsFurn
for (const k in UNITS) {const U = UNITS[k]; U.D = D; if (K === 1) continue; const Wp = jsWarp(U.rooms, U.W, 8.4), R0 = U.rooms, pu = x => Wp.u(x), pv = x => Wp.v(x);
  U.rooms = R0.map(([n, a, b, c, d]) => {const [A, C] = Wp.eu(a, c), [B2, D2] = Wp.ev(b, d); return [n, A, B2, C, D2];});
  U.iw = U.iw.map(([a, b, c, d, ops]) => [pu(a), pv(b), pu(c), pv(d), ops && ops.map(([x, y, sd]) => [...Wp.door(x, y, b === d ? 'u' : 'v'), sd])]);
  U.S = U.S.map(w => Wp.op(w, 'u')); U.N = U.N.map(w => Wp.op(w, 'u')); if (U.G) U.G = U.G.map(w => Wp.op(w, 'v'));
  U.door = {side: U.door.side, v: Wp.door(U.door.v[0], U.door.v[1], 'v')}; U.bal = Wp.eu(U.bal[0], U.bal[1]);
  U.bed = [pu(U.bed[0]), pv(U.bed[1])]; U.wc = [pu(U.wc[0]), pv(U.wc[1]), U.wc[2]]; U.sh = [pu(U.sh[0]), U.sh[1]]; U.kit = [pu(U.kit[0]), U.kit[1], U.kit[2]];
  if (U.wash) U.wash = [pu(U.wash[0]), pv(U.wash[1])]; U.light = U.light.map(([a, b]) => [pu(a), pv(b)]);
  U.area = Math.round(U.area * K * K); U.u0 = +(U.u0 * K).toFixed(3); U.W = +(U.W * K).toFixed(3);
  const SL = SLOTS[k] || [], fo = jsFurn(Wp, R0, SL.map(q => ({t: q[2], u: q[3], v: q[4], f: q[5]}))); SL.forEach((q, i) => {q[3] = +fo[i][0].toFixed(3); q[4] = +fo[i][1].toFixed(3);});}
const ORDER = ['A', 'B', 'C', 'D'];

export function makeJinshang(ctx) {
  const {THREE: T, scene} = ctx;
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  const g0 = ctx.ground(...L2W(L / 2, D / 2)), Y3 = g0 + BASE + FLOOR * FH, yT = BASE + NF * FH;
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const owned = () => {try {return !!(ctx.homes && ctx.homes.state().owned.includes('jinshang'));} catch (e) {return false;}};
  const LS = 'xm.jinshang', ST = (() => {try {return JSON.parse(localStorage.getItem(LS)) || {};} catch (e) {return {};}})();
  const saveST = () => {try {localStorage.setItem(LS, JSON.stringify(ST));} catch (e) {}};
  const pick = () => owned() && UNITS[ST.pick] ? ST.pick : null;

  // 换掉城市里原来那栋楼块
  {const [x, z] = L2W(L / 2, D / 2); const r = K > 1 ? 12 : 8; if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(x, z, r); else (ctx.cityHide = ctx.cityHide || []).push({x, z, r});}   // 挪过以后原来那栋 55.7 米的楼心离这里 7.9 米，放到 12 米（14 米内没有别的楼）

  // ---- 窗户（整栋楼每层一样）：楼的 u 坐标 ----
  const southW = [], northW = [];
  for (const k of ORDER) {const U = UNITS[k]; for (const w of U.S) southW.push([U.u0 + w[0], U.u0 + w[1], w[2], w[3], w[4]]); for (const w of U.N) northW.push([U.u0 + w[0], U.u0 + w[1], w[2], w[3], w[4]]);}
  for (const c of [CORE.J1, JOFF.J2 + CORE.J2]) {northW.push([c + .7 * K, c + 1.9 * K, 1.3, 2.4, 'win']); southW.push([c + 1.0 * K, c + 1.6 * K, 1.4, 2.0, 'win']);}   // 楼梯间：北面大窗、南面小窗
  const PX = 64;
  const strip = (wins, len) => {const c = document.createElement('canvas'); c.width = Math.round(len * PX); c.height = FH * PX; const q = c.getContext('2d');
    q.fillStyle = '#ddd6c8'; q.fillRect(0, 0, c.width, c.height); q.strokeStyle = 'rgba(150,140,125,.2)'; q.lineWidth = 1;
    for (let x = 0; x < c.width; x += 6) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x, c.height); q.stroke();} for (let y = 0; y < c.height; y += 6) {q.beginPath(); q.moveTo(0, y); q.lineTo(c.width, y); q.stroke();}
    for (let i = 0; i < 260; i++) {q.fillStyle = `rgba(110,95,80,${Math.random() * .12})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 6, 10 + Math.random() * 30);}   // 雨水流痕
    q.fillStyle = '#c4baa8'; q.fillRect(0, c.height - .15 * PX, c.width, .15 * PX);
    for (const [a, b, y0, y1, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1 * PX, t1 = c.height - y0 * PX;
      q.fillStyle = k === 'frost' ? '#b9c4c8' : k === 'slide' ? '#3e4a52' : '#46525b'; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'frost') {q.fillStyle = 'rgba(200,220,230,.2)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .45, t0); q.lineTo(x0 + (x1 - x0) * .7, t0); q.lineTo(x0 + (x1 - x0) * .25, t1); q.fill();}
      q.strokeStyle = '#b8bcb8'; q.lineWidth = 3; q.strokeRect(x0, t0, x1 - x0, t1 - t0); if (b - a > 1.1) {q.beginPath(); q.moveTo((x0 + x1) / 2, t0); q.lineTo((x0 + x1) / 2, t1); q.stroke();}
      q.fillStyle = '#d0c8b8'; q.fillRect(x0 - 3, t1, x1 - x0 + 6, 4);
      if (k === 'bar') {q.strokeStyle = 'rgba(90,96,94,.95)'; q.lineWidth = 2; for (let x = x0 - 6; x <= x1 + 6; x += 8) {q.beginPath(); q.moveTo(x, t0 - 8); q.lineTo(x, t1 + 10); q.stroke();}
        for (const y of [t0 - 8, (t0 + t1) / 2, t1 + 10]) {q.lineWidth = 3; q.beginPath(); q.moveTo(x0 - 6, y); q.lineTo(x1 + 6, y); q.stroke();}}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / len, 1 / FH); t.anisotropy = 4; return freePix(t, '小区外墙');};
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .88}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(southW, L)}), northM = MAT({map: strip(northW, L)}), westM = MAT({map: strip(UNITS.A.G, D)}), eastM = MAT({map: strip(UNITS.C.G.map(w => [D - w[1], D - w[0], w[2], w[3], w[4]]), D)});
  const roofM = MAT({color: '#9e988e'}), paintM = MAT({color: '#e8e2d6'}), baseM = MAT({color: '#8f8a82'}), parM = MAT({color: '#d4ccbe'});

  // ---- 外壳（米制 uv 的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北]）----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; shell.userData.homeShell = 'jinshang'; scene.add(shell);
  const FAC = [eastM, westM, roofM, roofM, southM, northM];
  function sbox(u0, u1, y0, y1, v0, v1, mats = FAC) {const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
    for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm;
      if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - BASE); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - BASE); else U.setXY(i, x, z);}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; shell.add(m); return m;}
  const B = (u0, u1, y0, y1, v0, v1, m) => {const o = new T.Mesh(new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), m); o.position.set((u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2); o.castShadow = true; o.receiveShadow = true; shell.add(o); return o;};
  const y2 = BASE + FLOOR * FH, y3 = y2 + FH;
  sbox(-.12, L + .12, 0, BASE, -.12, D + .12, Array(6).fill(baseM));                 // 勒脚
  sbox(0, L, BASE, y2, 0, D);                                                       // 1～2 层
  const ph = [sbox(0, JOFF.J2, y2, y3, 0, D), sbox(JOFF.J2, L, y2, y3, 0, D)];            // 3 层占位：室内搭好、看得见的时候藏掉
  sbox(0, L, y3, yT, 0, D);                                                         // 4～7 层
  B(0, L, yT, yT + .9, 0, .15, parM); B(0, L, yT, yT + .9, D - .15, D, parM); B(0, .15, yT, yT + .9, 0, D, parM); B(L - .15, L, yT, yT + .9, 0, D, parM);   // 女儿墙
  {const tankM = MAT({color: '#eeeeea'}), panelM = MAT({color: '#2a3a5a', roughness: .3, metalness: .4});
    for (const u of [9.1 * K, 31.2 * K]) {const t = new T.Mesh(new T.CylinderGeometry(.75, .75, 1.6, 16), tankM); t.position.set(u, yT + 1.4, -6 * K); shell.add(t); B(u - .8, u + .8, yT, yT + .6, 6 * K - .8, 6 * K + .8, parM);}
    for (const u of [3, 15, 25, 38]) {const p = new T.Mesh(new T.BoxGeometry(2, .05, 1.2), panelM); p.position.set(u * K, yT + 1.0, -3.5 * K); p.rotation.x = -.5; shell.add(p);}}
  // 南阳台：每层四户各一个（水泥栏板 + 晾衣杆 + 衣服）；3 层自己那几户的地面、栏杆碰撞在室内里
  const clothC = ['#c8574a', '#3f6a9a', '#e8e2d4', '#d8b04a', '#6a8a5a', '#f0f0f0', '#8a5a8a'], rodM = MAT({color: '#8a8a86', metalness: .4, roughness: .5});
  for (let f = 0; f < NF; f++) for (const k of ORDER) {const U = UNITS[k], a = U.u0 + U.bal[0] + .1, b = U.u0 + U.bal[1] - .1, yb = BASE + f * FH;
    B(a, b, yb - .12, yb + .02, -1.3, 0, parM); B(a, b, yb, yb + 1.05, -1.3, -1.18, parM); B(a, a + .12, yb, yb + 1.05, -1.3, 0, parM); B(b - .12, b, yb, yb + 1.05, -1.3, 0, parM);
    if (f === NF - 1) B(a, b, yb + FH - .12, yb + FH, -1.3, 0, parM);
    B(a + .1, b - .1, yb + 2.3, yb + 2.32, -.9, -.88, rodM);
    if (f !== FLOOR && (f + ORDER.indexOf(k)) % 2 === 0) for (let i = 0; i < 4; i++) {const u = a + .5 + i * .7; if (u > b - .4) break; B(u - .2, u + .2, yb + 1.6, yb + 2.3, -.91, -.87, MAT({color: clothC[(f * 3 + i + ORDER.indexOf(k)) % clothC.length]}));}}
  // 空调外机（自己那层不挂，等装修装了空调再挂）
  {const acM = MAT({color: '#ecebe6'}); for (let f = 0; f < NF; f++) {if (f === FLOOR) continue; const yb = BASE + f * FH; for (const k of ORDER) {const U = UNITS[k]; if ((f + ORDER.indexOf(k)) % 3 === 2) continue;
    const u = U.u0 + (U.S[U.S.length - 1][0] + U.S[U.S.length - 1][1]) / 2; B(u - .4, u + .4, yb + .25, yb + .8, -.42, 0, acM);}}}
  // 单元门（北面）：墨绿铁门、雨棚、门牌
  const doorM = MAT({map: (() => {const [c, q] = ctx.cv(256, 300); q.fillStyle = '#2f5a48'; q.fillRect(0, 0, 256, 300); q.strokeStyle = '#1f3a30'; q.lineWidth = 6; q.strokeRect(6, 6, 244, 288); q.beginPath(); q.moveTo(128, 6); q.lineTo(128, 294); q.stroke();
    for (let y = 40; y < 140; y += 12) {q.beginPath(); q.moveTo(20, y); q.lineTo(236, y); q.stroke();} q.fillStyle = '#c8a040'; q.fillRect(110, 160, 8, 30); q.fillRect(138, 160, 8, 30); return ctx.ctex(c, false);})()});
  const sign = n => MAT({map: (() => {const [c, q] = ctx.cv(512, 160); q.fillStyle = '#1d4f8a'; q.fillRect(0, 0, 512, 160); q.strokeStyle = '#f4f4f0'; q.lineWidth = 6; q.strokeRect(8, 8, 496, 144); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle';
    q.font = 'bold 56px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText(`金尚小区 · ${n} 单元`, 256, 62); q.font = '30px "Microsoft YaHei","PingFang SC",sans-serif'; q.fillText('1～7 层 · 101～702', 256, 122); return ctx.ctex(c, false);})()});
  const ENT = [9.1 * K, 31.2 * K];
  ENT.forEach((du, i) => {B(du - 1.0, du + 1.0, BASE, BASE + 2.35, D, D + .02, MAT({color: '#5a5650'})); const d = new T.Mesh(new T.PlaneGeometry(1.6, 2.1), doorM); d.position.set(du, BASE + 1.05, -(D + .03)); d.rotation.y = Math.PI; shell.add(d);
    B(du - 1.3, du + 1.3, BASE + 2.45, BASE + 2.58, D, D + 1.1, parM); const sg = new T.Mesh(new T.PlaneGeometry(1.3, .4), sign(i + 1)); sg.position.set(du, BASE + 2.85, -(D + .02)); sg.rotation.y = Math.PI; shell.add(sg);
    B(du - 1.4, du + 1.4, 0, BASE, D, D + 1.4, baseM); B(du - 2.5, du + 2.5, 0, .04, D, D + 4, MAT({color: '#b8b2a6', roughness: .95}));});

  // ---- 夜里窗户亮灯（3 层自己那几户在室内时不画）----
  const fl = {};
  {const WL = []; for (let f = 0; f < NF; f++) for (const [list, south] of [[southW, true], [northW, false]]) for (const [a, b, y0, y1, k] of list) {const um = (a + b) / 2, stair = (um > CORE.J1 && um < CORE.J1 + CW) || (um > JOFF.J2 + CORE.J2 && um < JOFF.J2 + CORE.J2 + CW);
    const off = f === FLOOR ? .12 : .03; WL.push({x: um, y: BASE + f * FH + (y0 + y1) / 2, z: south ? off : -(D + off), ry: south ? 0 : Math.PI, w: b - a - .02, h: y1 - y0 - .02, k: stair ? 'stair' : k === 'bar' ? 'bar' : 'win'});}
    makeWinLights(ctx, shell, WL, {id: 'jinshang', seed: 21, hide: () => {const P = ctx.__P; return !!(P && Math.abs(P.y - Y3) < 2 && ((fl.J1 && fl.J1.built() && fl.J1.inside(P.x, P.z, P.y)) || (fl.J2 && fl.J2.built() && fl.J2.inside(P.x, P.z, P.y))));}});}
  makeYardLights(ctx, shell, [{u: 9.1, v: D + .6, y: BASE + 2.42, k: 'down'}, {u: 31.2, v: D + .6, y: BASE + 2.42, k: 'down'}, {u: -3, v: D + 4, k: 'post'}, {u: L + 3, v: D + 4, k: 'post'}, {u: 20 * K, v: D + 6, k: 'post'}, {u: -3, v: -4, k: 'post'}, {u: L + 3, v: -4, k: 'post'}, {u: 12 * K, v: -3, k: 'garden'}, {u: 30 * K, v: -3, k: 'garden'}]);

  // ---- 外壳碰撞（3 层室内、单元门前台阶除外）----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + yT + 1.5) return false; const [u, v] = W2L(x, z); if (u < -.15 || u > L + .15 || v < -1.35 || v > D + .15) return false;
    if (v > D && y < g0 + BASE + .5) return false;
    for (const j of ['J1', 'J2']) if (fl[j] && fl[j].built() && fl[j].inside(x, z, y)) return false; return true;});

  // ---- 3 层室内：两个单元各一个（两户 + 中间楼梯间）----
  const STY = {paint: '#f3e9da', frame: '#b8bcb8', bar: '#5f6664', door: '#9a8f80', doorFrame: '#8a8070', sill: '#c8c2b6', wallTile: '#d8d6d0', skirting: '#bdb8ae', age: .035, rod: '#8a8a86'};
  const CONC = ['#b9ab97', '#8f8474', 2.4];
  const noLit = m => {const c = m.clone(); c.userData.homeLit = true; c.userData.toy = true; return c;};   // 3 楼外墙皮：不吃室内灯（不然夜里整层外墙发亮）
  const OUT = {S: noLit(southM), N: noLit(northM), W: noLit(westM), E: noLit(eastM)};
  const mats = {};   // 床垫：一户一个，选定这户才显示
  const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
  function buildJ(f, j) {
    const {B: b, Cy, Sp, floor, ceiling, wall, lightAt, addWalk, addSolid, addIA, KIT, fr, one} = f, W = JW[j], c0 = CORE[j], c1 = c0 + CW;
    const ks = ORDER.filter(k => UNITS[k].J === j);
    const ext = {t: .2, h: FH};
    // 楼梯间：北半是平台（能走），南半是上下两跑楼梯（看得见、不能走）
    floor(c0, 3.6 * K, c1, D, 'terr', ['#bdb6a8']); ceiling(c0, 0, c1, D, '#efe6d6', FH - .02); addWalk(c0, 3.6 * K, c1, D);
    wall(c0, D, c1, D, [[c0 + .7 * K, c0 + 1.9 * K, 1.3, 2.4, 'win']], {...ext, out: 'N', outer: OUT.N}); wall(c0, 0, c1, 0, [[c0 + 1.0 * K, c0 + 1.6 * K, 1.4, 2.0, 'win']], {...ext, out: 'S', outer: OUT.S});
    floor(c0, 0, c1, 3.6 * K, 'terr', ['#b4ad9f']);
    {const m = c0 + CW / 2; for (let i = 0; i < 9; i++) {const v = 3.6 * K - (i + 1) * .32 * K; b(m + .04, c1 - .08, 0, (i + 1) * FH / 18, v, v + .32 * K, i % 2 ? '#c4bdae' : '#bcb5a6');}   // 往 4 楼的那一跑（东半）
      b(m - .04, m + .04, 0, 1.0, .7 * K, 3.6 * K, '#d8d2c6'); b(m - .05, m + .05, 1.0, 1.05, .7 * K, 3.6 * K, '#6a6e6c'); b(c0 + .1, m - .04, 0, .95, 3.6 * K - .05, 3.6 * K, '#6a6e6c'); addSolid(c0, 0, c1, 3.6 * K + .02, 0, 1.6);}   // 往下那跑在栏杆后面
    lightAt(c0 + CW / 2, 6.0 * K, 3.0, 2.6); Cy(c0 + CW / 2, 6.0 * K, .005, 2.45, FH - .02, '#2a2a2a', 4); Sp(c0 + CW / 2, 2.4, 6.0 * K, .06, f.lampM, 1);
    addIA({id: 'down', u: c0 + CW / 2, v: 7.6 * K, r: .75, label: () => ['下楼', '金尚小区 · 回到楼下'], act: () => goDown(j)});
    // 两户
    for (const k of ks) {const U = UNITS[k], o = U.u0 - JOFF[j], R = (u0, v0, u1, v1) => [o + u0, v0, o + u1, v1];
      for (const [n, u0, v0, u1, v1] of U.rooms) {const r = R(u0, v0, u1, v1); floor(...r, n === '阳台' ? 'terr' : 'cement', n === '阳台' ? ['#b8b2a6'] : CONC); if (n !== '阳台') ceiling(...r, '#f2e8d8'); addWalk(...r);}
      // 外墙：南、北，山墙（A 西、C 东），和隔壁那户之间的墙（D 东、B 西各砌一半厚）
      wall(o, 0, o + U.W, 0, U.S.map(w => [o + w[0], o + w[1], w[2], w[3], w[4]]), {...ext, out: 'S', outer: OUT.S});
      wall(o, D, o + U.W, D, U.N.map(w => [o + w[0], o + w[1], w[2], w[3], w[4]]), {...ext, out: 'N', outer: OUT.N});
      if (k === 'A') wall(0, 0, 0, D, U.G.map(w => [w[0], w[1], w[2], w[3], w[4]]), {...ext, out: 'W', outer: OUT.W});
      if (k === 'C') wall(W, 0, W, D, U.G.map(w => [w[0], w[1], w[2], w[3], w[4]]), {...ext, out: 'E', outer: OUT.E});
      if (k === 'D') wall(W - .05, 0, W - .05, D, [], {t: .1, h: FH}); if (k === 'B') wall(.05, 0, .05, D, [], {t: .1, h: FH});
      // 入户门（对着楼梯间那面墙）
      {const u = U.door.side === 'E' ? o + U.W : o; wall(u, 0, u, D, [[U.door.v[0], U.door.v[1], 0, 2.1, 'door', U.door.side === 'E' ? -1 : 1]], {t: .2, h: FH});}
      // 内墙
      for (const w of U.iw) {const [u0, v0, u1, v1, ops] = w, horiz = v0 === v1; wall(o + u0, v0, o + u1, v1, (ops || []).map(([a, c, s]) => [horiz ? o + a : a, horiz ? o + c : c, 0, 2.1, 'door', s]), {t: .12});}
      // 阳台栏板碰撞（样子在外壳里）
      {const a = o + U.bal[0], c = o + U.bal[1]; addSolid(a, -1.32, c, -1.16, 0, 1.05); addSolid(a, -1.3, a + .14, 0, 0, 1.05); addSolid(c - .14, -1.3, c, 0, 0, 1.05);}
      // 毛坯的东西：灯泡吊在电线上、卫生间坐便 + 淋浴、厨房水泥台 + 水槽、墙上电线盒
      const RU = UF[k] = {f, o, grp: new T.Group(), sol: [], bulbs: []}; f.g.add(RU.grp);
      for (const [u, v] of U.light) {const w = one(new T.CylinderGeometry(.006, .006, FH - .02 - 2.35, 4), f.M('#1e1e1e'), o + u, (2.35 + FH - .02) / 2, v), bl = one(new T.SphereGeometry(.055, 12, 8), f.lampM, o + u, 2.3, v); bl.scale.y = 1.2;
        RU.bulbs.push({u, v, m: [w, bl]}); lightAt(o + u, v, 3.4, 2.3);}   // 灯泡：装了吊灯的房间藏掉
      FURN.toilet(fr(o + U.wc[0], U.wc[1], U.wc[2]), {c: '#f2f2ee'}); FURN.shower(fr(o + U.sh[0], D - .12, 'S'), {curtain: null, w: .8, d: .8});
      {const kc = fr(o + U.kit[0], D - .12, U.kit[1]); kc.solid(-U.kit[2] / 2, U.kit[2] / 2, 0, .6);}   // 水泥台（样子在 rebuild 里画，装了橱柜就换掉）
      if (U.wash) {const wc = fr(o + U.wash[0], U.wash[1], 'S'); wc.B(-.3, .3, 0, .06, 0, .5, '#9d9a93');}
      for (const [n, u0, v0, u1, v1] of U.rooms) if (n && n !== '阳台' && n !== '过道' && n !== '走廊') {b(o + u0 + .3, o + u0 + .38, .3, .38, v0 + .13, v0 + .135, '#f2f0ea');}   // 插座面板
      // 床垫（选定这一户才有）
      {const [mu, mv] = U.bed, g = new T.Group(); f.g.add(g); const m1 = one(new T.BoxGeometry(1.5, .2, 2.0), f.M('#f0ece2', {r: .95}), o + mu, .1, mv); const m2 = one(new T.BoxGeometry(1.2, .1, .4), f.M('#ffffff', {r: .95}), o + mu, .25, mv + .7);
        const m3 = one(new T.BoxGeometry(1.45, .05, 1.2), f.M('#8aa4c0', {r: .95}), o + mu, .23, mv - .35); mats[k] = [m1, m2, m3];
        RU.matIA = addIA({id: 'mat' + k, u: o + mu, v: mv - 1.3, r: 1.0, label: () => pick() === k ? (RU.bed ? [night() ? '上床睡到天亮' : '上床睡一觉', `${STYLES[RU.bed].n}风格双人床 · 体力回满`] : [night() ? '在床垫上睡到天亮' : '在床垫上睡一觉', '还没装修 · 先打地铺 · 体力回满']) : ['空房', `${U.n} · ${U.area} ㎡ · 主卧`],
          act: () => {if (pick() === k) KIT.sleep(); else if (!owned()) toast('金尚小区 · 简装房', '先在「房产」里买下，再选这一户'); else if (!pick()) openPicker(); else toast('这户不是你家', `你选的是 ${UNITS[pick()].n}`);}});}
      addIA({id: 'sh' + k, u: o + U.sh[0], v: D - 1.25, r: .6, label: () => ['冲个热水澡', pick() === k ? (A.heaterOn(k) ? '热水器开着 · 体力 +45' : '体力 +30') : '这户不是你家'], act: () => {if (pick() === k) {if (A.heaterOn(k)) hotShower(f, [o + U.sh[0], D - .5]); else KIT.shower([o + U.sh[0], D - .5]);} else toast('这户不是你家', '买下以后选这户才能用');}});
      addIA({id: 'look' + k, u: o + (U.door.side === 'E' ? U.W - .8 : .8), v: (U.door.v[0] + U.door.v[1]) / 2, r: .7, label: () => [pick() === k ? '你家' : '看看户型', `${U.n} · ${U.area} ㎡`],
        act: () => toast(`${U.n} · ${U.area} ㎡`, pick() === k ? decorSummary(k) : owned() && !pick() ? '还没选户型 · 床垫那里按 F 选这一户' : '金尚小区 3 楼 · 水泥地白墙，等你来装修')});
      RU.boxIA = {}; for (const s of SLOTS[k]) {const id = s[0]; RU.boxIA[id] = addIA({id: 'box' + id, u: 0, v: 0, r: 0, label: () => {const b = boxOf(id), t = TYPES[s[2]]; return [`拆箱安装 · ${b && STYLES[b.st] ? STYLES[b.st].n : ''}${t.n}`, (((ST.decor || {})[k] || {})[id] ? '换上新的，旧的折价退一半钱' : s[1] + ' · 装好就能用')];}, act: () => install(id)});}
      A.unit(f, k, o); RU.appIA = {}; for (const s of SLOTS[k]) if (TYPES[s[2]].kind === 'app') {const id = s[0]; RU.appIA[id] = addIA({id: 'app' + id, u: 0, v: 0, r: 0, label: () => A.label(k, id), act: () => {if (pick() === k) A.act(k, id);}});}
      rebuild(k);
    }
  }
  const UF = {};
  const kit = makeDecorKit(ctx, {lampM: null});
  // 家电用起来（第四批）：decor_appl.js
  const A = makeAppl(ctx, {SLOTS, TYPES, FACE: {W: [1, 0], E: [-1, 0], S: [0, 1], N: [0, -1]}, toast, hang: (k, s) => {const U = UNITS[k], F = FACE[s[5]], t = TYPES[s[2]], d = t.d || (t.on ? TYPES[t.on].d : .3), line = F[0] ? 'u' : 'v', c = line === 'u' ? s[3] - F[0] * d / 2 : s[4] - F[1] * d / 2; return half(U, line, c) + .035;}, rects: (k, s) => {const U = UNITS[k], o = UF[k].o, r = roomOf(U, s[3], s[4]); if (!r) return [];
    const rs = [r]; if (LIVING[r[0]]) for (const q of U.rooms) if (q[0] === '过道' || q[0] === '走廊' || q[0] === '') rs.push(q); return rs.map(q => [o + q[1], q[2], o + q[3], q[4]]);}});
  // 热水器开着：热水澡体力 +45
  const hotShower = (f, at) => {const gm = ctx.game; if (!gm || !gm.consume) return; const r = gm.consume({n: '冲个热水澡', st: 45, mins: 15, cd: 120, cdMsg: '刚洗过，过一会儿再洗', where: '金尚小区', key: '金尚小区·热水澡'}); if (!r.ok) {toast(r.msg); return;}
    f.puff(at[0], 1.8, at[1], 10); f.cut('哗啦啦…', '热水器的水够热 · 体力 +45', null, null, 2200);};
  // ======== 装修（第二批）：家具位按存档摆家具，整户一起重建 ========
  // 存档：xm.jinshang.decor = {A: {家具位 id: 风格}}；只有选定的那一户才摆
  const FACE = {W: [1, 0], E: [-1, 0], S: [0, 1], N: [0, -1]};   // 靠哪面墙 → 正面朝哪
  const SOLIDT = {bed2: 1, bed1: 1, wardrobe: 1, sofa: 1, ctable: 1, tvstand: 1, dining: 1, desk: 1, shelf: 1, kitchen: 1, vanity: 1};
  const WET = {厨房: 1, 卫生间: 1, 洗衣间: 1}, LIVING = {客餐厅: 1, 客厅: 1};
  const roomOf = (U, u, v) => U.rooms.find(r => r[0] && r[0] !== '阳台' && u >= r[1] - 1e-6 && u <= r[3] + 1e-6 && v >= r[2] - 1e-6 && v <= r[4] + 1e-6);
  // 一户墙上的窗和门：{line: 'u' 竖墙（u = c）/ 'v' 横墙（v = c）, c, a, b, y0, y1, full}
  function openings(U) {const L = [];
    for (const w of U.S) L.push({line: 'v', c: 0, a: w[0], b: w[1], y0: w[2], y1: w[3], full: w[2] < .5});
    for (const w of U.N) L.push({line: 'v', c: D, a: w[0], b: w[1], y0: w[2], y1: w[3], full: w[2] < .5});
    if (U.G) for (const w of U.G) U.k === 'A' ? L.push({line: 'u', c: 0, a: w[0], b: w[1], y0: w[2], y1: w[3]}) : L.push({line: 'u', c: U.W, a: D - w[1], b: D - w[0], y0: w[2], y1: w[3]});
    L.push({line: 'u', c: U.door.side === 'E' ? U.W : 0, a: U.door.v[0], b: U.door.v[1], y0: 0, y1: 2.1, full: true});
    for (const [u0, v0, u1, v1, ops] of U.iw) for (const [a, b] of ops || []) L.push(v0 === v1 ? {line: 'v', c: v0, a, b, y0: 0, y1: 2.1, full: true} : {line: 'u', c: u0, a, b, y0: 0, y1: 2.1, full: true});
    return L;}
  const half = (U, line, c) => (line === 'u' ? (c < .01 || c > U.W - .01) : (c < .01 || c > D - .01)) ? .1 : .06;   // 外墙 / 户墙厚 0.2、内墙 0.12
  function finish(K, U, o, s, st, R) {const r = roomOf(U, s[3], s[4]); if (!r) return; const wet = !!WET[r[0]], H = HI;
    const rs = [r]; if (LIVING[r[0]]) for (const q of U.rooms) if (q[0] === '过道' || q[0] === '走廊' || q[0] === '') rs.push(q);
    for (const q of rs) K.floor(o + q[1], q[2], o + q[3], q[4], st, wet);
    for (const b of R.bulbs) if (rs.some(q => b.u >= q[1] && b.u <= q[3] && b.v >= q[2] && b.v <= q[4])) {b.hide = true; K.at(o + b.u, b.v, [0, 1]); ceilingLamp(K, wet ? 'modern' : st, H);}
    const ops = openings(U);
    // 窗帘：这间房边上的窗（门不算；推拉门算落地窗帘）
    if (!wet) for (const w of ops) {if (w.y1 === 2.1 && w.y0 === 0) continue; const onR = w.line === 'v' ? (Math.abs(w.c - r[2]) < .01 || Math.abs(w.c - r[4]) < .01) && w.a >= r[1] - .01 && w.b <= r[3] + .01 : (Math.abs(w.c - r[1]) < .01 || Math.abs(w.c - r[3]) < .01) && w.a >= r[2] - .01 && w.b <= r[4] + .01; if (!onR) continue;
      const m = (w.a + w.b) / 2, h = half(U, w.line, w.c), F = w.line === 'v' ? (w.c < r[2] + .01 ? [0, 1] : [0, -1]) : (w.c < r[1] + .01 ? [1, 0] : [-1, 0]); K.at(o + (w.line === 'v' ? m : w.c + F[0] * h), w.line === 'v' ? w.c + F[1] * h : m, F); curtains(K, st, w.b - w.a, w.y1, w.full);}
    // 主题墙：这间房主要家具（床 / 电视柜 / 书桌 / 浴室柜）背后那面墙，避开门窗
    const main = SLOTS[U.k].find(q => roomOf(U, q[3], q[4]) === r && ['bed2', 'bed1', 'tvstand', 'desk', 'vanity'].includes(q[2])); if (!main) return;
    const t = TYPES[main[2]], F = FACE[main[5]], line = F[0] ? 'u' : 'v', c = line === 'u' ? main[3] - F[0] * t.d / 2 : main[4] - F[1] * t.d / 2, wc = line === 'u' ? (F[0] > 0 ? r[1] : r[3]) : (F[1] > 0 ? r[2] : r[4]);
    let a = line === 'u' ? r[2] : r[1], b = line === 'u' ? r[4] : r[3], top = wet ? 2.4 : 2.6; const at = line === 'u' ? main[4] : main[3];
    for (const w of ops) {if (w.line !== line || Math.abs(w.c - wc) > .01 || w.b < a || w.a > b) continue; if (w.full || w.y0 < .5) {if (w.b <= at) a = Math.max(a, w.b + .05); else if (w.a >= at) b = Math.min(b, w.a - .05);} else top = Math.min(top, w.y0 - .05);}
    if (b - a < .6 || top < .8) return; const h = half(U, line, wc), m = (a + b) / 2; K.at(o + (line === 'u' ? wc + F[0] * (h + .002) : m), line === 'u' ? m : wc + F[1] * (h + .002), F); accentWall(K, st, b - a - .04, top, wet);}
  function rebuild(k) {const R = UF[k]; if (!R) return; const {f, o, grp} = R, U = UNITS[k];
    for (const c of [...grp.children]) {grp.remove(c); c.geometry && c.geometry.dispose();}
    for (const x of R.sol) {const i = f.solids.indexOf(x); if (i >= 0) f.solids.splice(i, 1);} R.sol = []; for (const b of R.bulbs) b.hide = false; R.bed = null;
    const sel = pick() === k ? ((ST.decor || {})[k] || {}) : {}, K = kit.begin(); let hasKit = false;
    for (const s of SLOTS[k]) {const st = sel[s[0]], t = TYPES[s[2]]; if (!st || !t) continue;
      if (t.kind === 'app') {if (!APPL[s[2]]) continue; const on = t.on ? TYPES[t.on] : {}, w = t.w || on.w, d = t.d || on.d, F = FACE[s[5]], base = t.on ? SLOTS[k].find(q => q[2] === t.on && sel[q[0]]) : null;
        const G = A.geo(o, s, k), [gu, gv] = G.at(0, 0); K.at(gu, gv, F); APPL[s[2]](K, w, d, {base: base ? sel[base[0]] : null, dock: true});
        if (s[2] === 'fridge' || s[2] === 'washer') {const du = F[0] ? d / 2 : w / 2, dv = F[0] ? w / 2 : d / 2, x = [o + s[3] - du, s[4] - dv, o + s[3] + du, s[4] + dv, 0, 1.8]; f.solids.push(x); R.sol.push(x);} continue;}
      if (!STYLES[st]) continue;
      if (t.kind === 'finish') {finish(K, U, o, s, st, R); continue;}
      const w = s[6] || t.w, d = t.d, F = FACE[s[5]]; let bu = o + s[3] - F[0] * d / 2, bv = s[4] - F[1] * d / 2;
      // 卫生间砌墙和硬装的内表面比旧柜背靠前，C、D 户型会把反射镜完全埋住。
      if(s[2]==='vanity'){
        const r=roomOf(U,s[3],s[4]);
        if(r&&F[0]){
          const wall=F[0]>0?r[1]:r[3];
          bu=o+wall+F[0]*(half(U,'u',wall)+.019);
        }else if(r){
          const wall=F[1]>0?r[2]:r[4];
          bv=wall+F[1]*(half(U,'v',wall)+.019);
        }
      }
      K.at(bu,bv,F);
      let opt; if (s[2] === 'kitchen') {const line = F[0] ? 'u' : 'v', wc = line === 'u' ? bu - o : bv; opt = {gaps: openings(U).filter(q => q.line === line && Math.abs(q.c - wc) < .2 && !q.full).map(q => {const a = line === 'u' ? (q.a - bv) * F[0] : -(q.a - (bu - o)) * F[1], b = line === 'u' ? (q.b - bv) * F[0] : -(q.b - (bu - o)) * F[1]; return [Math.min(a, b) - .05, Math.max(a, b) + .05, q.y0];})};}
      DFURN[s[2]](K, st, w, d, opt);
      if(s[2]==='vanity'){
        const [depth,y,mw,mh] = st==='modern'?[.024,1.475,w,.75]:st==='wood'?[.035,1.5,.54,.54]:
          st==='chinese'?[.039,1.45,w-.14,.7]:[.024,1.375+(w-.1)/4,w-.1,.55+(w-.1)/2];
        homeMirror(ctx,grp,bu+F[0]*depth,y,-bv-F[1]*depth,Math.atan2(F[0],-F[1]),mw,mh,
          {root:f.g,circle:st==='wood',arch:!['modern','wood','chinese'].includes(st)});
      }
      if (SOLIDT[s[2]]) {const du = F[0] ? d / 2 : w / 2, dv = F[0] ? w / 2 : d / 2, u = bu+F[0]*d/2, v = bv+F[1]*d/2, x = [u-du, v-dv, u+du, v+dv, 0, s[2] === 'wardrobe' || s[2] === 'shelf' ? 2.3 : 1.0]; f.solids.push(x); R.sol.push(x);}
      if (s[2] === 'kitchen') hasKit = true; if (s[2] === 'bed2') {R.bed = st; R.matIA.u = o + s[3] + F[0] * (d / 2 + .45); R.matIA.v = s[4] + F[1] * (d / 2 + .45);}}
    if (!R.bed) {R.matIA.u = o + U.bed[0]; R.matIA.v = U.bed[1] - 1.3;}
    if (!hasKit) {const kw = U.kit[2]; K.at(o + U.kit[0], D - .06, [0, -1]); K.box(-kw / 2, kw / 2, 0, .82, 0, .58, '#9d9a93'); K.box(-kw / 2 - .02, kw / 2 + .02, .82, .86, -.02, .6, '#b4b1aa'); K.box(-kw / 4 - .25, -kw / 4 + .25, .8, .861, .12, .46, '#8a9092', 'k'); K.cyl(-kw / 4, .08, .012, .86, 1.1, '#b8bec0', 'k', 8);}
    // 送到的纸箱：放在要装的位置上（已经有东西就放在它前面），走过去按 F 拆箱
    for (const id in R.boxIA) R.boxIA[id].r = 0;
    const used = {}; if (pick() === k) for (const b of ST.box || []) {const s = SLOTS[k].find(q => q[0] === b.id); if (!s) continue; const t = TYPES[s[2]], [bw, bh, bd] = BOXSZ[s[2]] || [.55, .4, .45];
      let bu, bv, F = FACE[s[5]] || [0, 1]; if (t.kind === 'finish') {bu = o + s[3]; bv = s[4];} else {const on = t.on ? TYPES[t.on] : {}, d = t.d || on.d || .4, occ = !!sel[s[0]] || (t.on && SLOTS[k].some(q => q[2] === t.on && sel[q[0]])) || t.on, off = (occ ? d + .12 : 0) + bd / 2 + .06; bu = o + s[3] - F[0] * d / 2 + F[0] * off; bv = s[4] - F[1] * d / 2 + F[1] * off;}
      const key = Math.round(bu * 2) + ',' + Math.round(bv * 2), n = used[key] = (used[key] || 0) + 1; if (n > 1) {const sh = (n % 2 ? 1 : -1) * Math.ceil((n - 1) / 2) * .7; bu += -F[1] * sh; bv += F[0] * sh;}
      K.at(bu, bv, F); parcel(K, bw, bh, bd); const ia = R.boxIA[b.id]; ia.u = bu; ia.v = bv; ia.r = 1.1;}
    kit.MATS.e = f.lampM; for (const m of K.flush(grp)) {[].concat(m.material).forEach(x => x && f.litPatch(x)); m.frustumCulled = false;}
    for (const b of R.bulbs) for (const m of b.m) m.visible = !b.hide;
    A.place(k, R, sel);
    if (mats[k]) for (const m of mats[k]) m.visible = pick() === k && !R.bed;}
  const BOXSZ = {bed2: [1.0, .42, .8], bed1: [.9, .38, .7], wardrobe: [.9, .6, .5], sofa: [1.0, .55, .7], kitchen: [1.0, .5, .6], dining: [.8, .5, .6], desk: [.7, .45, .5], shelf: [.6, .45, .4],
    tvstand: [.9, .35, .45], finish: [.7, .6, .6], tv: [.9, .6, .2], fridge: [.62, 1.1, .62], washer: [.6, .7, .6], ac: [.8, .32, .35], heater: [.6, .35, .4]};
  const decorSummary = k => {const sel = (ST.decor || {})[k] || {}, n = Object.keys(sel).filter(id => TYPES[(slotOf(id) || [])[2]] && TYPES[slotOf(id)[2]].kind !== 'app').length, all = SLOTS[k].filter(s => TYPES[s[2]].kind !== 'app').length; return n ? `已装 ${n} / ${all} 个家具位 · 在「网购」里继续装修` : '还是毛坯 · 在「网购」里选家具装修';};
  const unitOfSlot = id => ORDER.find(k => SLOTS[k].some(s => s[0] === id));
  const slotOf = id => {for (const k of ORDER) {const s = SLOTS[k].find(q => q[0] === id); if (s) return s;} return null;};
  const boxOf = id => (ST.box || []).find(b => b.id === id), shipOf = id => (ST.ship || []).find(b => b.id === id);
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0, emitL = () => {try {ctx.emit && ctx.emit('life');} catch (e) {}};
  // 硬装按这间房的面积算钱（客厅连带过道、走廊）
  function area(id) {const k = unitOfSlot(id), U = UNITS[k], s = slotOf(id), r = U && roomOf(U, s[3], s[4]); if (!r) return 0; let a = (r[3] - r[1]) * (r[4] - r[2]);
    if (LIVING[r[0]]) for (const q of U.rooms) if (q[0] === '过道' || q[0] === '走廊' || q[0] === '') a += (q[3] - q[1]) * (q[4] - q[2]); return Math.round(a * 10) / 10;}
  const price = (id, st) => {const s = slotOf(id); return s ? slotPrice(s, st, TYPES[s[2]].kind === 'finish' ? area(id) : 0) : 0;};
  // 下单：扣钱，30～60 游戏分钟后纸箱送进家里
  function order(id, st) {const k = unitOfSlot(id), s = slotOf(id); if (!s) return '没有这个家具位'; const t = TYPES[s[2]]; if (t.kind === 'app') st = 'std'; else if (!STYLES[st]) return '没有这种风格';
    if (!owned()) return '先在「房产」里买下金尚小区的房子'; if (k !== pick()) return '这不是你选的那一户';
    if ((((ST.decor || {})[k]) || {})[id] === st) return `${t.n}已经是这个${t.kind === 'app' ? '' : '风格'}了`; if (shipOf(id)) return `${t.n}已经有一单在路上`; if (boxOf(id)) return `${t.n}的纸箱还没拆，先回家按 F 安装`;
    const p = price(id, st), W = ctx.wallet, nm = `${t.kind === 'app' ? '' : STYLES[st].n}${t.n}`; if (W && !W.spend(p, `装修 · ${nm}`)) return `钱不够：${nm}要 ¥${p}`;
    (ST.ship = ST.ship || []).push({id, st, p, due: clock() + 30 + Math.floor(Math.random() * 31)}); saveST(); emitL(); return true;}
  // 拆箱：装上新的，旧的退一半钱
  function install(id) {const b = boxOf(id), k = unitOfSlot(id), s = slotOf(id); if (!b || !s) return false; if (k !== pick()) {toast('不是这一户的', '纸箱送错门了？'); return false;}
    const t = TYPES[s[2]], old = (((ST.decor || {})[k]) || {})[id], paid = ST.paid = ST.paid || {}, back = old ? Math.round((paid[id] || 0) / 2) : 0;
    ST.box = ST.box.filter(x => x !== b); paid[id] = b.p; if (back && ctx.wallet) ctx.wallet.add(back, `装修 · 旧${t.n}折价`);
    decor.set(id, b.st); emitL(); toast(`装好了 · ${t.kind === 'app' ? '' : STYLES[b.st].n}${t.n}`, back ? `旧的折价退回 ¥${back}` : t.kind === 'app' ? (t.sub || '') + ' · 走到跟前按 F 就能用' : s[1] + ' · 换风格就在「网购」→「装修」里再下单'); return true;}
  let shipT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {shipT -= dt || .016; if (shipT > 0 || !(ST.ship || []).length) return; shipT = 2; const now = clock(), due = ST.ship.filter(x => x.due <= now); if (!due.length) return;
    ST.ship = ST.ship.filter(x => x.due > now); (ST.box = ST.box || []).push(...due); saveST(); for (const q of ORDER) rebuild(q); emitL();
    toast('装修包裹到了', due.map(x => {const t = TYPES[slotOf(x.id)[2]]; return (t.kind === 'app' ? '' : STYLES[x.st].n) + t.n;}).join('、') + ' · 纸箱放在金尚小区家里，走过去按 F 拆箱安装');});
  // 对外：ctx.decor（第三批「网购」装修页签调这个；宠物用品以后也挂这里）
  const decor = {SLOTS, TYPES, STYLES, STYLE_ORDER, unit: () => pick(), state: () => JSON.parse(JSON.stringify(((ST.decor || {})[pick()]) || {})),
    area, price, order, install, owned, paid: id => (ST.paid || {})[id] || 0, rooms: k => [...new Set(SLOTS[k || pick()].map(s => s[1]))], ship: () => (ST.ship || []).slice(), boxes: () => (ST.box || []).slice(), clock, slotOf,
    set(id, st) {const k = unitOfSlot(id); if (!k || k !== pick()) return false; const D2 = ST.decor = ST.decor || {}, S2 = D2[k] = D2[k] || {}; if (st && (STYLES[st] || (st === 'std' && TYPES[slotOf(id)[2]].kind === 'app'))) S2[id] = st; else delete S2[id]; saveST(); rebuild(k); ctx.emit && ctx.emit('decor', {id, st}); return true;},
    fill(st, kinds = ['furn', 'finish']) {const k = pick(); if (!k) return false; const S2 = ((ST.decor = ST.decor || {})[k] = {}); for (const s of SLOTS[k]) if (kinds.includes(TYPES[s[2]].kind)) S2[s[0]] = TYPES[s[2]].kind === 'app' ? 'std' : st; saveST(); rebuild(k); return true;},
    clear() {const k = pick(); if (!k) return false; (ST.decor = ST.decor || {})[k] = {}; saveST(); rebuild(k); return true;}};
  ctx.decor = Object.assign(ctx.decor || {}, decor);
  // 宠物用品（第②种接法，地编调）：order({kind: 'pet', …}) 送到当前设定的家；addPetItems 注册商品给网购「宠物」页签
  {const PET = makePetParcels(ctx, {clock, toast, emitL}), order0 = decor.order;
    Object.assign(ctx.decor, {order: (id, st) => id && typeof id === 'object' ? PET.order(id) : order0(id, st), addPetItems: PET.addPetItems, petItems: PET.items, petShip: PET.ship, petBoxes: PET.boxes, petSpot: PET.spot, petHome: PET.curHome, homeName: PET.homeName});}
  fl.J1 = makeFlat(ctx, {id: 'jinshang_1', home: 'jinshang', name: '金尚小区 · 1 单元 3 楼', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y3}, W: JW.J1, D, H: HI, bb: [-.2, -1.4, JW.J1, D + .2], style: STY, build: f => buildJ(f, 'J1')});
  {const [x, z] = L2W(JOFF.J2, 0); fl.J2 = makeFlat(ctx, {id: 'jinshang_2', home: 'jinshang', name: '金尚小区 · 2 单元 3 楼', O: {x, z, a: SITE.a, y: Y3}, W: JW.J2, D, H: HI, bb: [0, -1.4, JW.J2 + .2, D + .2], style: STY, build: f => buildJ(f, 'J2')});}

  // ---- 选户型（买下以后选一户；选定前可以改，第二批装修开始后锁定）----
  function choose(k) {if (!owned()) return false; ST.pick = k; saveST(); for (const q of ORDER) rebuild(q); syncDoor(); toast(`选好了 · ${UNITS[k].n}`, `金尚小区 ${UNITS[k].J === 'J1' ? 1 : 2} 单元 3 楼 · 主卧地上有张床垫`); ctx.emit && ctx.emit('jinshang', k); return true;}
  function openPicker() {const f = fl.J1; if (!owned()) {toast('金尚小区 · 简装房', '先在「房产」里买下'); return;}
    f.menu('金尚小区 · 选户型', '3 楼四户任选一户 · 户型图在「房产」里看', ORDER.map(k => ({n: `${UNITS[k].n} · ${UNITS[k].area} ㎡${ST.pick === k ? ' ✓' : ''}`, sub: {A: `客餐厅朝南带阳台 · 主卧 ${Math.round(13.6 * K * K)} ㎡ · 适合一两个人`, B: `${Math.round(30 * K * K)} ㎡ 大客餐厅 · 单独洗衣间`, C: '主卧 + 次卧 + 书房 · 客厅东面山墙也有窗', D: `三房两厅 · 主卧 ${Math.round(16 * K * K)} ㎡ · 南面三个房间`}[k], act: () => choose(k)})));}
  const syncDoor = () => {try {const h = ctx.homes && ctx.homes.byId && ctx.homes.byId('jinshang'); const k = pick(); if (h && k) {const s = stand(UNITS[k].J); h.door = {x: s.x, z: s.z, yaw: s.yaw};}} catch (e) {}};
  if (ctx.on) ctx.on('home_buy', id => {if (id === 'jinshang') setTimeout(() => {syncDoor(); if (!pick()) openPicker();}, 600);});
  setTimeout(syncDoor, 3000);

  // ---- 进出：楼下单元门 ↔ 3 楼楼梯间 ----
  const stand = j => {const du = j === 'J1' ? ENT[0] : ENT[1], [x, z] = L2W(du, D + 2.2), [tx, tz] = L2W(du, D); return {x, z, yaw: Math.atan2(tx - x, tz - z)};};
  const P_ = () => ctx.__P;
  function goUp(j) {const f = fl[j]; f.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    const cu = JOFF[j] + CORE[j] + CW / 2; f.cut('🚶 爬楼梯…', '一楼、二楼……到 3 楼', () => {const [x, z] = L2W(cu, 6.6 * K), [tx, tz] = L2W(cu, 3.6 * K); P.x = x; P.z = z; P.y = Y3; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => {const k = pick(); toast(`金尚小区 · ${j === 'J1' ? 1 : 2} 单元 3 楼`, k ? (UNITS[k].J === j ? `${UNITS[k].n} 是你家` : '你家在另一个单元') : owned() ? '还没选户型 · 进屋在主卧床垫那里按 F 选' : '四户都空着 · 随便进去看');}, 2000);}
  function goDown(j) {const P = P_(); if (!P) return; const s = stand(j); fl[j].cut('🚶 下楼…', '三楼、二楼……', () => {if (ctx.teleport) ctx.teleport(s.x, s.z); P.x = s.x; P.z = s.z; P.y = ctx.ground(s.x, s.z); P.vy = 0; P.yaw = s.yaw + Math.PI;}, () => toast('金尚小区', '金尚路 · 楼下就是小区花园'), 1600);}
  let nearDoor = null;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => !!nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return;
    for (const [i, j] of [[0, 'J1'], [1, 'J2']]) {const v = fl[j].built() && fl[j].g.visible; if (ph[i].visible === v) ph[i].visible = !v;}
    const k = pick(); for (const kk of ORDER) if (mats[kk]) {const on = kk === k && !(UF[kk] && UF[kk].bed); if (mats[kk][0].visible !== on) for (const m of mats[kk]) m.visible = on;}
    const [u, v] = W2L(P.x, P.z); let n = null; if (walkMode() && !UI.busy() && v > D && v < D + 3.2 && Math.abs(P.y - g0) < 2.5) {if (Math.abs(u - ENT[0]) < 1.4) n = 'J1'; else if (Math.abs(u - ENT[1]) < 1.4) n = 'J2';}
    if (n !== nearDoor) {nearDoor = n; UI.prompt('jinshang_door', n ? '按 F · 上楼' : '', n ? `金尚小区 · ${n === 'J1' ? 1 : 2} 单元 · 3 楼` : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); const j = nearDoor; nearDoor = null; UI.prompt('jinshang_door', ''); goUp(j);}, true);
  return ctx.homeJinshang = {fl, UNITS, JOFF, D, pick, choose, openPicker, SITE, Y3, g0, L2W, W2L, stand, goUp, goDown, decor, rebuild, appl: A};
}
