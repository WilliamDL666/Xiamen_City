// ---------- 金尚小区 · 简装老房（生图建模 · 装修玩法第一批，2026-12-11）----------
// 现实：金尚小区在湖里金尚路，1998 年左右建成，74 栋 1～7 层楼梯房，一梯两户、南北通透，66～96 ㎡ 的两房和小三房（安居客、房天下挂牌）。
// 位置：卫星图核对过，游戏里这片是一排排板楼；换掉小区标签南边那栋（原来错猜成 55.7 米高的楼块）。
// 楼：两个单元、7 层，长 41.9 × 深 8.4 米，长边偏 13°。1 单元西户 A（两房 65 ㎡）、东户 D（三房 89 ㎡）；2 单元西户 B（两房大客厅 75 ㎡）、东户 C（小三房 79 ㎡）。
// 卖的是 3 楼：买下以后选一户（= 选户型），选定后那一户就是你家；另外三户还空着，可以进去看。
// 室内是毛坯：水泥地、白腻子墙、灯泡吊在电线上；卫生间有坐便和淋浴、厨房有水泥台和水槽，主卧地上一张床垫（买下选定以后才有），能睡。
// 进出：北面两个单元门按 F「上楼」（过场）到 3 楼楼梯间；楼梯间按 F 下楼。
// 对外：ctx.homeJinshang = {fl, UNITS, pick(), choose(k), openPicker(), SITE, Y3, L2W, W2L}；装修（第二批起）按 UNITS[k] 的房间摆家具。
import {makeFlat, makeWinLights, makeYardLights, FURN} from './home_flat.js?v=712';
import {sharedUI} from './mall_act.js?v=712';

const C0 = {x: 5676.2, z: -5906.5}, A = -13 * Math.PI / 180;   // 楼中心、朝向（长边朝东偏南 13°）
const L = 41.9, D = 8.4, FH = 2.9, BASE = .45, NF = 7, FLOOR = 2;   // 楼长、楼深、层高、勒脚、层数、卖的是第 3 层（下标 2）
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
const CORE = {J1: 7.8, J2: 8.9};   // 楼梯间在各自室内里的 u 起点（宽 2.6）
const JOFF = {J1: 0, J2: 21.0}, JW = {J1: 21.0, J2: 20.9};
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
  {const [x, z] = L2W(L / 2, D / 2); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(x, z, 8); else (ctx.cityHide = ctx.cityHide || []).push({x, z, r: 8});}

  // ---- 窗户（整栋楼每层一样）：楼的 u 坐标 ----
  const southW = [], northW = [];
  for (const k of ORDER) {const U = UNITS[k]; for (const w of U.S) southW.push([U.u0 + w[0], U.u0 + w[1], w[2], w[3], w[4]]); for (const w of U.N) northW.push([U.u0 + w[0], U.u0 + w[1], w[2], w[3], w[4]]);}
  for (const c of [7.8, 29.9]) {northW.push([c + .7, c + 1.9, 1.3, 2.4, 'win']); southW.push([c + 1.0, c + 1.6, 1.4, 2.0, 'win']);}   // 楼梯间：北面大窗、南面小窗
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
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / len, 1 / FH); t.anisotropy = 4; return t;};
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .88}, o)); m.userData.toy = true; return m;};
  const southM = MAT({map: strip(southW, L)}), northM = MAT({map: strip(northW, L)}), westM = MAT({map: strip(UNITS.A.G, D)}), eastM = MAT({map: strip(UNITS.C.G.map(w => [D - w[1], D - w[0], w[2], w[3], w[4]]), D)});
  const roofM = MAT({color: '#9e988e'}), paintM = MAT({color: '#e8e2d6'}), baseM = MAT({color: '#8f8a82'}), parM = MAT({color: '#d4ccbe'});

  // ---- 外壳（米制 uv 的盒子；mats 顺序 [东, 西, 顶, 底, 南, 北]）----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; scene.add(shell);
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
  const ph = [sbox(0, 21.0, y2, y3, 0, D), sbox(21.0, L, y2, y3, 0, D)];            // 3 层占位：室内搭好、看得见的时候藏掉
  sbox(0, L, y3, yT, 0, D);                                                         // 4～7 层
  B(0, L, yT, yT + .9, 0, .15, parM); B(0, L, yT, yT + .9, D - .15, D, parM); B(0, .15, yT, yT + .9, 0, D, parM); B(L - .15, L, yT, yT + .9, 0, D, parM);   // 女儿墙
  {const tankM = MAT({color: '#eeeeea'}), panelM = MAT({color: '#2a3a5a', roughness: .3, metalness: .4});
    for (const u of [9.1, 31.2]) {const t = new T.Mesh(new T.CylinderGeometry(.75, .75, 1.6, 16), tankM); t.position.set(u, yT + 1.4, -6); shell.add(t); B(u - .8, u + .8, yT, yT + .6, 5.2, 6.8, parM);}
    for (const u of [3, 15, 25, 38]) {const p = new T.Mesh(new T.BoxGeometry(2, .05, 1.2), panelM); p.position.set(u, yT + 1.0, -3.5); p.rotation.x = -.5; shell.add(p);}}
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
  const ENT = [9.1, 31.2];
  ENT.forEach((du, i) => {B(du - 1.0, du + 1.0, BASE, BASE + 2.35, D, D + .02, MAT({color: '#5a5650'})); const d = new T.Mesh(new T.PlaneGeometry(1.6, 2.1), doorM); d.position.set(du, BASE + 1.05, -(D + .03)); d.rotation.y = Math.PI; shell.add(d);
    B(du - 1.3, du + 1.3, BASE + 2.45, BASE + 2.58, D, D + 1.1, parM); const sg = new T.Mesh(new T.PlaneGeometry(1.3, .4), sign(i + 1)); sg.position.set(du, BASE + 2.85, -(D + .02)); sg.rotation.y = Math.PI; shell.add(sg);
    B(du - 1.4, du + 1.4, 0, BASE, D, D + 1.4, baseM); B(du - 2.5, du + 2.5, 0, .04, D, D + 4, MAT({color: '#b8b2a6', roughness: .95}));});

  // ---- 夜里窗户亮灯（3 层自己那几户在室内时不画）----
  const fl = {};
  {const WL = []; for (let f = 0; f < NF; f++) for (const [list, south] of [[southW, true], [northW, false]]) for (const [a, b, y0, y1, k] of list) {const um = (a + b) / 2, stair = (um > 7.8 && um < 10.4) || (um > 29.9 && um < 32.5);
    const off = f === FLOOR ? .12 : .03; WL.push({x: um, y: BASE + f * FH + (y0 + y1) / 2, z: south ? off : -(D + off), ry: south ? 0 : Math.PI, w: b - a - .02, h: y1 - y0 - .02, k: stair ? 'stair' : k === 'bar' ? 'bar' : 'win'});}
    makeWinLights(ctx, shell, WL, {id: 'jinshang', seed: 21, hide: () => {const P = ctx.__P; return !!(P && Math.abs(P.y - Y3) < 2 && ((fl.J1 && fl.J1.built() && fl.J1.inside(P.x, P.z, P.y)) || (fl.J2 && fl.J2.built() && fl.J2.inside(P.x, P.z, P.y))));}});}
  makeYardLights(ctx, shell, [{u: 9.1, v: D + .6, y: BASE + 2.42, k: 'down'}, {u: 31.2, v: D + .6, y: BASE + 2.42, k: 'down'}, {u: -3, v: D + 4, k: 'post'}, {u: L + 3, v: D + 4, k: 'post'}, {u: 20, v: D + 6, k: 'post'}, {u: -3, v: -4, k: 'post'}, {u: L + 3, v: -4, k: 'post'}, {u: 12, v: -3, k: 'garden'}, {u: 30, v: -3, k: 'garden'}]);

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
    const {B: b, Cy, Sp, floor, ceiling, wall, lightAt, addWalk, addSolid, addIA, KIT, fr, one} = f, W = JW[j], c0 = CORE[j], c1 = c0 + 2.6;
    const ks = ORDER.filter(k => UNITS[k].J === j);
    const ext = {t: .2, h: FH};
    // 楼梯间：北半是平台（能走），南半是上下两跑楼梯（看得见、不能走）
    floor(c0, 3.6, c1, D, 'terr', ['#bdb6a8']); ceiling(c0, 0, c1, D, '#efe6d6', FH - .02); addWalk(c0, 3.6, c1, D);
    wall(c0, D, c1, D, [[c0 + .7, c0 + 1.9, 1.3, 2.4, 'win']], {...ext, out: 'N', outer: OUT.N}); wall(c0, 0, c1, 0, [[c0 + 1.0, c0 + 1.6, 1.4, 2.0, 'win']], {...ext, out: 'S', outer: OUT.S});
    floor(c0, 0, c1, 3.6, 'terr', ['#b4ad9f']);
    {const m = c0 + 1.3; for (let i = 0; i < 9; i++) {const v = 3.6 - (i + 1) * .32; b(m + .04, c1 - .08, 0, (i + 1) * .16, v, v + .32, i % 2 ? '#c4bdae' : '#bcb5a6');}   // 往 4 楼的那一跑（东半）
      b(m - .04, m + .04, 0, 1.0, .7, 3.6, '#d8d2c6'); b(m - .05, m + .05, 1.0, 1.05, .7, 3.6, '#6a6e6c'); b(c0 + .1, m - .04, 0, .95, 3.55, 3.6, '#6a6e6c'); addSolid(c0, 0, c1, 3.62, 0, 1.6);}   // 往下那跑在栏杆后面
    lightAt(c0 + 1.3, 6.0, 3.0, 2.6); Cy(c0 + 1.3, 6.0, .005, 2.45, FH - .02, '#2a2a2a', 4); Sp(c0 + 1.3, 2.4, 6.0, .06, f.lampM, 1);
    addIA({id: 'down', u: c0 + 1.3, v: 7.6, r: .75, label: () => ['下楼', '金尚小区 · 回到楼下'], act: () => goDown(j)});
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
      for (const [u, v] of U.light) {Cy(o + u, v, .006, 2.35, FH - .02, '#1e1e1e', 4); Sp(o + u, 2.3, v, .055, f.lampM, 1.2); lightAt(o + u, v, 3.4, 2.3);}
      FURN.toilet(fr(o + U.wc[0], U.wc[1], U.wc[2]), {c: '#f2f2ee'}); FURN.shower(fr(o + U.sh[0], D - .12, 'S'), {curtain: null, w: .8, d: .8});
      {const kc = fr(o + U.kit[0], D - .12, U.kit[1]); kc.B(-U.kit[2] / 2, U.kit[2] / 2, 0, .82, 0, .58, '#9d9a93'); kc.B(-U.kit[2] / 2 - .02, U.kit[2] / 2 + .02, .82, .86, -.02, .6, '#b4b1aa'); FURN.sink(kc, -U.kit[2] / 4, .3); kc.solid(-U.kit[2] / 2, U.kit[2] / 2, 0, .6);}
      if (U.wash) {const wc = fr(o + U.wash[0], U.wash[1], 'S'); wc.B(-.3, .3, 0, .06, 0, .5, '#9d9a93');}
      for (const [n, u0, v0, u1, v1] of U.rooms) if (n && n !== '阳台' && n !== '过道' && n !== '走廊') {b(o + u0 + .3, o + u0 + .38, .3, .38, v0 + .13, v0 + .135, '#f2f0ea');}   // 插座面板
      // 床垫（选定这一户才有）
      {const [mu, mv] = U.bed, g = new T.Group(); f.g.add(g); const m1 = one(new T.BoxGeometry(1.5, .2, 2.0), f.M('#f0ece2', {r: .95}), o + mu, .1, mv); const m2 = one(new T.BoxGeometry(1.2, .1, .4), f.M('#ffffff', {r: .95}), o + mu, .25, mv + .7);
        const m3 = one(new T.BoxGeometry(1.45, .05, 1.2), f.M('#8aa4c0', {r: .95}), o + mu, .23, mv - .35); mats[k] = [m1, m2, m3];
        addIA({id: 'mat' + k, u: o + mu, v: mv - 1.3, r: 1.0, label: () => pick() === k ? [night() ? '在床垫上睡到天亮' : '在床垫上睡一觉', '还没装修 · 先打地铺 · 体力回满'] : ['空房', `${U.n} · ${U.area} ㎡ · 主卧`],
          act: () => {if (pick() === k) KIT.sleep(); else if (!owned()) toast('金尚小区 · 简装房', '先在「房产」里买下，再选这一户'); else if (!pick()) openPicker(); else toast('这户不是你家', `你选的是 ${UNITS[pick()].n}`);}});}
      addIA({id: 'sh' + k, u: o + U.sh[0], v: D - 1.25, r: .6, label: () => ['冲个热水澡', pick() === k ? '体力 +30' : '这户不是你家'], act: () => {if (pick() === k) KIT.shower([o + U.sh[0], D - .5]); else toast('这户不是你家', '买下以后选这户才能用');}});
      addIA({id: 'look' + k, u: o + (U.door.side === 'E' ? U.W - .8 : .8), v: (U.door.v[0] + U.door.v[1]) / 2, r: .7, label: () => [pick() === k ? '你家' : '看看户型', `${U.n} · ${U.area} ㎡`],
        act: () => toast(`${U.n} · ${U.area} ㎡`, pick() === k ? '还是毛坯 · 第二批装修上线后在「网购」里选家具' : owned() && !pick() ? '还没选户型 · 床垫那里按 F 选这一户' : '金尚小区 3 楼 · 水泥地白墙，等你来装修')});
    }
  }
  fl.J1 = makeFlat(ctx, {id: 'jinshang_1', home: 'jinshang', name: '金尚小区 · 1 单元 3 楼', O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y3}, W: JW.J1, D, H: 2.75, bb: [-.2, -1.4, JW.J1, D + .2], style: STY, build: f => buildJ(f, 'J1')});
  {const [x, z] = L2W(JOFF.J2, 0); fl.J2 = makeFlat(ctx, {id: 'jinshang_2', home: 'jinshang', name: '金尚小区 · 2 单元 3 楼', O: {x, z, a: SITE.a, y: Y3}, W: JW.J2, D, H: 2.75, bb: [0, -1.4, JW.J2 + .2, D + .2], style: STY, build: f => buildJ(f, 'J2')});}

  // ---- 选户型（买下以后选一户；选定前可以改，第二批装修开始后锁定）----
  function choose(k) {if (!owned()) return false; ST.pick = k; saveST(); syncDoor(); toast(`选好了 · ${UNITS[k].n}`, `金尚小区 ${UNITS[k].J === 'J1' ? 1 : 2} 单元 3 楼 · 主卧地上有张床垫`); ctx.emit && ctx.emit('jinshang', k); return true;}
  function openPicker() {const f = fl.J1; if (!owned()) {toast('金尚小区 · 简装房', '先在「房产」里买下'); return;}
    f.menu('金尚小区 · 选户型', '3 楼四户任选一户 · 户型图在「房产」里看', ORDER.map(k => ({n: `${UNITS[k].n} · ${UNITS[k].area} ㎡${ST.pick === k ? ' ✓' : ''}`, sub: {A: '客餐厅朝南带阳台 · 主卧 13.6 ㎡ · 适合一两个人', B: '30 ㎡ 大客餐厅 · 单独洗衣间', C: '主卧 + 次卧 + 书房 · 客厅东面山墙也有窗', D: '三房两厅 · 主卧 16 ㎡ · 南面三个房间'}[k], act: () => choose(k)})));}
  const syncDoor = () => {try {const h = ctx.homes && ctx.homes.byId && ctx.homes.byId('jinshang'); const k = pick(); if (h && k) {const s = stand(UNITS[k].J); h.door = {x: s.x, z: s.z, yaw: s.yaw};}} catch (e) {}};
  if (ctx.on) ctx.on('home_buy', id => {if (id === 'jinshang') setTimeout(() => {syncDoor(); if (!pick()) openPicker();}, 600);});
  setTimeout(syncDoor, 3000);

  // ---- 进出：楼下单元门 ↔ 3 楼楼梯间 ----
  const stand = j => {const du = j === 'J1' ? ENT[0] : ENT[1], [x, z] = L2W(du, D + 2.2), [tx, tz] = L2W(du, D); return {x, z, yaw: Math.atan2(tx - x, tz - z)};};
  const P_ = () => ctx.__P;
  function goUp(j) {const f = fl[j]; f.ensure(); const P = P_(); if (!P) return; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    const cu = JOFF[j] + CORE[j] + 1.3; f.cut('🚶 爬楼梯…', '一楼、二楼……到 3 楼', () => {const [x, z] = L2W(cu, 6.6), [tx, tz] = L2W(cu, 3.6); P.x = x; P.z = z; P.y = Y3; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;},
      () => {const k = pick(); toast(`金尚小区 · ${j === 'J1' ? 1 : 2} 单元 3 楼`, k ? (UNITS[k].J === j ? `${UNITS[k].n} 是你家` : '你家在另一个单元') : owned() ? '还没选户型 · 进屋在主卧床垫那里按 F 选' : '四户都空着 · 随便进去看');}, 2000);}
  function goDown(j) {const P = P_(); if (!P) return; const s = stand(j); fl[j].cut('🚶 下楼…', '三楼、二楼……', () => {if (ctx.teleport) ctx.teleport(s.x, s.z); P.x = s.x; P.z = s.z; P.y = ctx.ground(s.x, s.z); P.vy = 0; P.yaw = s.yaw + Math.PI;}, () => toast('金尚小区', '金尚路 · 楼下就是小区花园'), 1600);}
  let nearDoor = null;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => !!nearDoor && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = P_(); if (!P) return;
    for (const [i, j] of [[0, 'J1'], [1, 'J2']]) {const v = fl[j].built() && fl[j].g.visible; if (ph[i].visible === v) ph[i].visible = !v;}
    const k = pick(); for (const kk of ORDER) if (mats[kk]) {const on = kk === k; if (mats[kk][0].visible !== on) for (const m of mats[kk]) m.visible = on;}
    const [u, v] = W2L(P.x, P.z); let n = null; if (walkMode() && !UI.busy() && v > D && v < D + 3.2 && Math.abs(P.y - g0) < 2.5) {if (Math.abs(u - ENT[0]) < 1.4) n = 'J1'; else if (Math.abs(u - ENT[1]) < 1.4) n = 'J2';}
    if (n !== nearDoor) {nearDoor = n; UI.prompt('jinshang_door', n ? '按 F · 上楼' : '', n ? `金尚小区 · ${n === 'J1' ? 1 : 2} 单元 · 3 楼` : '');}
  });
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !nearDoor || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); const j = nearDoor; nearDoor = null; UI.prompt('jinshang_door', ''); goUp(j);}, true);
  return ctx.homeJinshang = {fl, UNITS, pick, choose, openPicker, SITE, Y3, g0, L2W, W2L, stand, goUp, goDown};
}
