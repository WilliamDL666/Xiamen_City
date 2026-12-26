import {ruby} from './ruby_hall.js?v=1012';
// ---------- SM 新生活广场（二期）：能走进去的店、蓝楼影城 / 电玩城、红楼美食街、天桥通道（生图建模 2026-12-10，总策划）----------
// 用户：「二期的店也接着做，一二期用之前做的廊桥连在一起，要有烤肉店、火锅店、特色菜店、电玩城、电影院，按真实店铺」
// 店名照 docs/会话笔记/SM店铺清单.md（网上公开资料，多为 2016～2019 年旧文）。真实楼层在游戏里对不上的写在清单里。
// 由 sm2_in.js 调用（坐标 = 圆楼本地，原点 = 圆心，z = w 轴，正门在 +z）：
//   L2（LV[1]）：30° 那段店面让出来做天桥通道，一直通到圆楼外墙（外观模型开了门洞），接 v2/sm_bridge_in.js
//   L3（LV[2]）：210° 那段 → 往 −x 的通道进红楼「美食街」（不念·山海肴、宫绣、二爷饕锅、陶陶居、西贝能进，另 6 家门面）；
//                330° 那段 → 玻璃连廊进蓝楼：万达影城（售票台、爆米花柜台、海报墙、检票口、阶梯影厅）+ 电玩城
//   L4（LV[3]）：60° 那段 → 新陶乡火锅
// 接口：buildSm2More(H) → {skipSeg(k, deg), facade(k, i), heights(x, z), block(x, z, yr), inArea(x, z), nameM, BRIDGE}
// 12-10 第三轮：按 OSM 真实轮廓重摆——圆楼本地 +x = 东轴（顺嘉禾路）、−w = 北轴，正门朝南；蓝楼在北边（L2 天桥从蓝楼东墙进来，穿蓝楼 L2、玻璃连廊走进圆楼扶梯湾），
//   L3 从扶梯湾后墙走连廊进影城大堂；红楼在西边（L3 从圆楼 210° 出去拐向西，进红楼美食街）

import {retailAccents} from './retail_accents.js?v=1012';
import {wearStore} from './retail_wear.js?v=1012';
import {SHOPKIT} from './sm_shopkit.js?v=1012';   // 地编 12-12 第 ③ 批：二期主力店的店内摆法（书店 / 数码 / 童装，和一期同一套）

// 能走进去的店
export const SM2_SHOPS = [
  {id: 's2_buniam', name: '不念·山海肴', en: '闽菜 · 海鲜', kind: 'seafood', col: ['#14485f', '#f3e3b5']},
  {id: 's2_gongxiu', name: '宫绣', en: '韩国料理 · 烤肉', kind: 'bbq', col: ['#2a2a2a', '#f0c674']},
  {id: 's2_erye', name: '二爷饕锅', en: '火锅', kind: 'hotpot', col: ['#9b1b1b', '#ffe2a8']},
  {id: 's2_taotaoju', name: '陶陶居', en: '粤式茶楼 · 点心', kind: 'tea', col: ['#5a1f17', '#f1cf8a']},
  {id: 's2_xibei', name: '西贝莜面村', en: '西北菜 · I ♥ 莜', kind: 'nw', col: ['#c8102e', '#ffffff']},
  {id: 's2_xintaoxiang', name: '新陶乡', en: '火锅', kind: 'hotpot', col: ['#7a2a14', '#ffd27a']},
  {id: 's2_wanda', name: '万达影城', en: 'WANDA CINEMAS', kind: 'cinema', col: ['#b3122e', '#ffffff']},
  {id: 's2_arcade', name: '卡通尼', en: 'GAME CENTER', kind: 'arcade', col: ['#2a1450', '#7ef9ff']},
  // 地编 12-12 第 ③ 批（生图建模同意）：圆楼 L2 150°、L3 120°、L4 150° 各让一段做主力店，自拟店名
  {id:'s2_toys',name:'玩具反斗城',en:'TOYS',kind:'toy',col:['#165286','#ffe593'],seg:[1,210]},
  {id:'s2_smart',name:'光屿影音',en:'SOUND',kind:'digital',col:['#154476','#e7fff4'],seg:[0,0]},
  {id:'s2_nest',name:'鹿岛家居',en:'LIVING',kind:'home',col:['#854c37','#fce5c1'],seg:[2,30]},
  {id: 's2_kidswear', name: '海豚童装', en: 'KIDS WEAR', kind: 'kidswear', col: ['#2ec4b6', '#ffffff'], seg: [1, 150]},
  {id: 's2_book', name: '潮汐书房', en: 'BOOKS · CAFE', kind: 'book', col: ['#1f3d5a', '#f2e6c8'], seg: [2, 120]},
  {id: 's2_digital', name: '蓝湾数码', en: 'DIGITAL · 手机 电脑', kind: 'digital', col: ['#0f2a4a', '#7fd3ff'], seg: [3, 150]},
];
// 圆楼各层门面（只做门面，[店名, 店内图格子]）；红楼美食街门面
import {toyRoom} from './sm_wings.js?v=1012';
const RING = [
  [['POLO RALPH LAUREN', 7], ['TOMMY HILFIGER', 7], ['PANDORA', 8], ['SEPHORA 丝芙兰', 13], ['Apple', 12], ['星巴克', 6], ['纪梵希', 13]],
  [['ZARA', 7], ['Bershka', 7], ['Stradivarius', 7], ['ZARA HOME', 9], ['MUJI 无印良品', 9], ['玩具反斗城', 0], ['香港传奇', 2]],
  [['CoCoNiNi', 14], ['苏喱士国际咖喱馆', 14], ['禾绿回转寿司', 14], ['L.F.V 火山情', 14], ['晶汤匙泰式主题餐厅', 14], ['盡膳口福跷脚牛肉', 14]],
  [['川也·灵感川菜', 14], ['古山烧鸟居酒屋', 14], ['花潮料理艺食馆', 14], ['奶茶', 11], ['面包', 2], ['甜品', 1], ['咖啡', 6]],
];
const RED_FACADE = [['搭饍', 14], ['宴遇', 14], ['湖碟轩', 14], ['珍珍珍拉面', 14], ['大丰收李家', 14], ['王品牛排', 14]];

// 平面（圆楼本地）
const RED = {x0: -163, x1: -33, z0: -39, z1: -5}, BLUE = {x0: 46, x1: 104, z0: -71, z1: -13};
const RC = {x0: -156, x1: -34, z0: -12, z1: -6};                    // 红楼 L3 通道（红楼老坐标）
const LOBBY = {x0: 46.2, x1: 73, z0: -40, z1: -14}, ARC = {x0: 46.2, x1: 73, z0: -70.5, z1: -40.6}, AUD = {x0: 76, x1: 103.5, z0: -56, z1: -20}, GATE = {x0: 72.5, x1: 76.6, z0: -24, z1: -20.4};
// 12-10 第三轮（总策划：按 OSM 真实轮廓摆）：蓝楼、红楼还按老坐标画（RED / BLUE / LOBBY… 都是老坐标），画的时候整组转到真实位置（XF）
//   三栋顺着嘉禾路：东轴 EA = 圆楼本地 0°、北轴 NA = 270°；EN(e, n) = 圆楼本地点。蓝楼东墙 e 40（接真天桥）、南墙 n 44.8；红楼东墙 e −55
const D2R = Math.PI / 180, UA = a => [Math.cos(a * D2R), Math.sin(a * D2R)];
const EA = [1, 0], NA = [0, -1], EN = (e, n) => [e * EA[0] + n * NA[0], e * EA[1] + n * NA[1]];
const EB = 40, NDOOR = 61.89;
const XF_BLUE = {th: 0, t: [-64, -31.8]}, XF_RED = {th: -90, t: [-50, -78]};   // 老坐标 → 圆楼本地：转 th 度再平移 t（和 b_sm2.py 的 xform 一样）
export const SM2_BRIDGE = {k: 1, hw: 2.35, door: EN(EB, NDOOR), deg: 0};
export const SM2_BAYDOOR = {x0: 2.6, x1: 7.4, yc: [3.6, 9.0, 10.45 + 3.15, null]};   // L1 通往花园广场   // 扶梯湾后墙（z −27.5）上开的口：L2 去天桥、L3 去影城（sm2_in.js 画墙时让开）
const BX = 5;   // 那条通道的 x   // L2 天桥门（圆楼本地，蓝楼东墙上），往外 = EA   // L2 天桥门（圆楼本地），通道沿 30° 方向

export function buildSm2More(H) {
  const {T, cv, ctex, put, MS, LV, ceilY, FONT, AP, U, DEC} = H;
  let XF = null;   // 正在画的那一组的变换（null = 圆楼本地）
  const xp = (x, z) => {if (!XF) return [x, z]; const c = Math.cos(XF.th * D2R), s = Math.sin(XF.th * D2R); return [x * c - z * s + XF.t[0], x * s + z * c + XF.t[1]];};
  const xv = (x, z) => {if (!XF) return [x, z]; const c = Math.cos(XF.th * D2R), s = Math.sin(XF.th * D2R); return [x * c - z * s, x * s + z * c];};
  const xinv = (X, x, z) => {const c = Math.cos(X.th * D2R), s = Math.sin(X.th * D2R), dx = x - X.t[0], dz = z - X.t[1]; return [dx * c + dz * s, -dx * s + dz * c];};
  const box = (m, x, y, z, w, h, d, ry = 0, c) => {const [a, b] = xp(x, z); return H.box(m, a, y, b, w, h, d, ry - (XF ? XF.th * D2R : 0), c);};
  const quad = (m, pts, uv, c) => H.quad(m, pts.map(([x, y, z]) => {const [a, b] = xp(x, z); return [a, y, b];}), uv, c);
  const cyl = (m, x, y, z, ...r) => {const [a, b] = xp(x, z); return H.cyl(m, a, y, b, ...r);};
  const ico = (m, x, y, z, ...r) => {const [a, b] = xp(x, z); return H.ico(m, a, y, b, ...r);};
  const pushDec = (x, z, r, k) => {const [a, b] = xp(x, z); DEC.push({x: a, z: b, r, k});};
  const {floorM, ceilM, whiteM, glassM, shopGlassM, steelM, frameM, vcM, coveM, inM} = H.mats;
  const L2 = LV[1], L3 = LV[2], L4 = LV[3], YC3 = L3 + 3.15;   // 红楼、连廊吊顶（连廊玻璃盒子 9.85～14.45）
  const glowM = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}); glowM.userData.toy = true;   // 自己发光的：灯箱、霓虹、屏幕
  const BM = t => {const m = new T.MeshBasicMaterial({map: t, side: T.DoubleSide}); m.userData.toy = true; return m;};
  const arcM = MS({vertexColors: true, roughness: .7, emissive: '#262046', emissiveIntensity: .8});
  const darkM = MS({vertexColors: true, roughness: .8, emissive: '#2a2430', emissiveIntensity: .8});
  let rs = 97531; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647;

  // ---- 坐标框：原点 O、往里 n、横向 t（站外面往里看，t 是右手边）----
  const Fr = (ox, oz, nx, nz) => ({ox, oz, nx, nz, tx: -nz, tz: nx});
  const XZ = Fr(0, 0, 1, 0);   // 轴对齐区域：u = z、v = x
  const P = (F, u, v) => [F.ox + u * F.tx + v * F.nx, F.oz + u * F.tz + v * F.nz];
  const UVof = (F, x, z) => {const dx = x - F.ox, dz = z - F.oz; return [dx * F.tx + dz * F.tz, dx * F.nx + dz * F.nz];};
  const ryF = F => Math.atan2(-F.tz, F.tx);
  const fbox = (F, m, u, y, v, w, h, d, c) => {const [x, z] = P(F, u, v); return box(m, x, y, z, w, h, d, ryF(F), c);};
  const fcyl = (F, m, u, y, v, r0, r1, h, seg, c) => {const [x, z] = P(F, u, v); return cyl(m, x, y, z, r0, r1, h, seg, c);};
  const fico = (F, m, u, y, v, r, c, det = 0) => {const [x, z] = P(F, u, v); return ico(m, x, y, z, r, c, det);};
  const fquad = (F, m, pts, uv, c) => quad(m, pts.map(([u, y, v]) => {const [x, z] = P(F, u, v); return [x, y, z];}), uv, c);
  const fwall = (F, m, u0, v0, u1, v1, y0, y1, c) => {const L = Math.hypot(u1 - u0, v1 - v0); fquad(F, m, [[u0, y0, v0], [u1, y0, v1], [u1, y1, v1], [u0, y1, v0]], [[0, y0 / 6], [L / 6, y0 / 6], [L / 6, y1 / 6], [0, y1 / 6]], c);};
  const fflat = (F, m, u0, u1, v0, v1, y, c, s = 3.2) => fquad(F, m, [[u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1]], [[u0 / s, v0 / s], [u1 / s, v0 / s], [u1 / s, v1 / s], [u0 / s, v1 / s]], c);
  // 朝 (nx, nz) 的面板（站在那一侧看过去字是正的）
  const panel = (m, cx, cz, nx, nz, w, y0, y1, uv = [0, 0, 1, 1], c) => {const rx = nz, rz = -nx, L = [cx - rx * w / 2, cz - rz * w / 2], R = [cx + rx * w / 2, cz + rz * w / 2];
    return quad(m, [[L[0], y0, L[1]], [R[0], y0, R[1]], [R[0], y1, R[1]], [L[0], y1, L[1]]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]], c);};

  // ---- 能走的区域、挡人的家具 ----
  const ZONES = [], OBS = [];
  const xF = F => {if (!XF) return F; const [ox, oz] = xp(F.ox, F.oz), [nx, nz] = xv(F.nx, F.nz); return Fr(ox, oz, nx, nz);};
  const zone = (F, u0, u1, v0, v1, y) => ZONES.push({F: xF(F), u0, u1, v0, v1, y: typeof y === 'function' ? y : () => y});
  const zoneXZ = (x0, x1, z0, z1, y) => zone(XZ, z0, z1, x0, x1, typeof y === 'function' ? (u, v) => y(v, u) : y);
  const obs = (F, u0, u1, v0, v1, y) => OBS.push({F: xF(F), u0, u1, v0, v1, y});
  const obsXZ = (x0, x1, z0, z1, y) => obs(XZ, z0, z1, x0, x1, y);
  const inZ = (Z, x, z) => {const [u, v] = UVof(Z.F, x, z); return u >= Z.u0 && u <= Z.u1 && v >= Z.v0 && v <= Z.v1 ? [u, v] : null;};
  function heights(x, z) {const out = []; for (const Z of ZONES) {const q = inZ(Z, x, z); if (q) out.push(Z.y(q[0], q[1]));} return out;}
  function block(x, z, yr) {let hit = false; for (const Z of ZONES) {const q = inZ(Z, x, z); if (q && Math.abs(yr - Z.y(q[0], q[1])) < 1.3) {hit = true; break;}} if (!hit) return null;
    for (const O of OBS) {if (Math.abs(yr - O.y) > 1.6) continue; const [u, v] = UVof(O.F, x, z); if (u > O.u0 && u < O.u1 && v > O.v0 && v < O.v1) return true;} return false;}
  const inR = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  const inBlue = (x, z) => {const q = xinv(XF_BLUE, x, z); return inR(BLUE, q[0], q[1]);}, inRed = (x, z) => {const q = xinv(XF_RED, x, z); return inR(RED, q[0], q[1]);};
  const inArea = (x, z) => inBlue(x, z) || inRed(x, z) || ZONES.some(Z => inZ(Z, x, z));

  // ---- 店名招牌图集（一行一家）----
  const NAMES = []; const row = (name, sub, bg, fg) => {let i = NAMES.findIndex(n => n.name === name); if (i < 0) {NAMES.push({name, sub, bg, fg}); i = NAMES.length - 1;} return i;};
  SM2_SHOPS.forEach(s => row(s.name, s.en, s.col[0], s.col[1]));
  const ACC = ['#e94b3c', '#2f7fd1', '#2fa36b', '#f2b134', '#8e5cc4', '#ff7a3d'];
  RING.flat().concat(RED_FACADE).forEach(([n]) => row(n, '', '#34383d', '#ffffff'));
  const RH = 96, NR = NAMES.length;
  const nameM = (() => {const [c, g] = cv(1024, RH * NR); NAMES.forEach((n, k) => {const y = k * RH; g.fillStyle = n.bg; g.fillRect(0, y, 1024, RH);
      if (!n.sub) {g.fillStyle = ACC[k % ACC.length]; g.fillRect(0, y + RH - 8, 1024, 5);}
      g.fillStyle = n.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = n.sub ? 54 : 60; g.font = `bold ${px}px ${FONT}`; while (g.measureText(n.name).width > 960 && px > 20) {px -= 2; g.font = `bold ${px}px ${FONT}`;}
      g.fillText(n.name, 512, y + (n.sub ? 36 : RH / 2 - 2)); if (n.sub) {g.font = `22px ${FONT}`; g.fillText(n.sub, 512, y + 76);}});
    const t = ctex(c, false); t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, roughness: .45}, .25);})();
  const rowUV = (i, a = .02, b = .98) => [a, 1 - (i + 1) / NR + .0006, b, 1 - i / NR - .0006];

  // ---- 普通贴图（海报、银幕、菜单）----
  const posterM = (() => {const W = 256, Hh = 384, [c, g] = cv(W * 4, Hh);
    const P4 = [['#1e3d6b', '#ffcf4a', '鹭岛奇遇', '冒险 · 动画'], ['#6b1e2e', '#ffffff', '海上烟火', '爱情 · 喜剧'], ['#1e5b3a', '#e8f7a0', '玩具总动员城', '合家欢'], ['#2a2440', '#7ef9ff', '星际快递员', '科幻 · IMAX']];
    P4.forEach(([bg, fg, t, s], i) => {const x = i * W; const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, bg); gr.addColorStop(1, '#0d0d12'); g.fillStyle = gr; g.fillRect(x, 0, W, Hh);
      g.fillStyle = fg; g.globalAlpha = .25; g.beginPath(); g.arc(x + W / 2, 150, 90, 0, 7); g.fill(); g.globalAlpha = 1; g.textAlign = 'center'; g.font = `bold 40px ${FONT}`; g.fillText(t, x + W / 2, 290); g.font = `20px ${FONT}`; g.fillText(s, x + W / 2, 330); g.fillText('12.24 全国上映', x + W / 2, 360);});
    return BM(ctex(c, false));})();
  const screenM = (() => {const [c, g] = cv(512, 220); const gr = g.createLinearGradient(0, 0, 0, 220); gr.addColorStop(0, '#9fd3ff'); gr.addColorStop(1, '#eaf6ff'); g.fillStyle = gr; g.fillRect(0, 0, 512, 220);
    g.fillStyle = '#fff'; for (const [x, y, r] of [[90, 60, 26], [120, 55, 30], [150, 62, 22], [380, 50, 20], [405, 46, 26]]) {g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();}
    g.fillStyle = '#6cc06a'; g.fillRect(0, 170, 512, 50); g.fillStyle = '#f2f2f2'; g.fillRect(230, 110, 60, 60); g.fillStyle = '#d94a3a'; g.beginPath(); g.moveTo(222, 112); g.lineTo(260, 80); g.lineTo(298, 112); g.fill();
    g.fillStyle = '#1d3a6b'; g.font = `bold 30px ${FONT}`; g.textAlign = 'center'; g.fillText('鹭岛奇遇', 256, 40); return BM(ctex(c, false));})();
  const boardM = (() => {const [c, g] = cv(512, 256); g.fillStyle = '#111'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#ffcf4a'; g.font = `bold 26px ${FONT}`; g.textAlign = 'left';
    g.fillText('今日排片', 20, 36); g.fillStyle = '#fff'; g.font = `20px ${FONT}`; [['鹭岛奇遇', '10:30  13:15  16:00  19:40'], ['海上烟火', '11:00  14:20  18:30  21:10'], ['玩具总动员城', '09:50  12:40  15:30'], ['星际快递员 IMAX', '13:00  17:20  20:30']].forEach(([a, b], i) => {g.fillText(a, 20, 80 + i * 44); g.fillStyle = '#7ef9ff'; g.fillText(b, 230, 80 + i * 44); g.fillStyle = '#fff';});
    return BM(ctex(c, false));})();
  const menuM = (() => {const [c, g] = cv(512, 256); g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#ffd25a'; g.font = `bold 28px ${FONT}`; g.textAlign = 'center'; g.fillText('爆米花 · 可乐', 256, 40);
    g.fillStyle = '#fff'; g.font = `22px ${FONT}`; ['单人套餐  ¥39', '双人套餐  ¥59', '大桶爆米花  ¥32', '可乐（中）  ¥15'].forEach((s, i) => g.fillText(s, 256, 90 + i * 40)); return BM(ctex(c, false));})();

  // ---- 桌椅小件 ----
  const table = (F, u, v, y, o = {}) => {const w = o.w || 1.3, d = o.d || .8, c = o.c || '#5a3c28';
    if (o.round) {fcyl(F, vcM, u, y, v, .08, .2, .72, 8, '#3a3a3a'); fcyl(F, vcM, u, y + .72, v, o.round, o.round, .05, 20, c);}
    else {fbox(F, vcM, u, y, v, .12, .72, .12, '#3a3a3a'); fbox(F, vcM, u, y + .72, v, w + (o.rim || 0), .05, d, c);}
    const sx = o.round ? o.round + .35 : w / 2 - .3, n = o.round ? 4 : 2;
    if (o.round) for (let i = 0; i < 4; i++) {const a = i * Math.PI / 2 + .4; fbox(F, vcM, u + Math.cos(a) * (o.round + .3), y, v + Math.sin(a) * (o.round + .3), .42, .45, .42, o.cc || '#6b4a32');}
    else for (const s of [-1, 1]) for (let j = 0; j < n; j++) fbox(F, vcM, u - sx + j * 2 * sx / Math.max(1, n - 1) * (n > 1 ? 1 : 0), y, v + s * (d / 2 + .3), .42, .45, .42, o.cc || '#6b4a32');
    const R = o.round ? o.round + .55 : Math.max(w, 1.2) / 2 + .1, D2 = o.round ? R : d / 2 + .55;
    obs(F, u - R, u + R, v - D2, v + D2, y);};

  // ---- 一间能走进去的店：门面（玻璃 + 门洞 + 招牌）、墙、地、吊顶、店里按业态布置 ----
  // F：原点在店面中点、n 往店里；W 开间、D 进深；y0 地面、yc 吊顶
  // 12-10 店里交互（mall_act.js）：ACTS 交互区、FXL 烤盘 / 火锅位置（全是圆楼本地坐标）
  const ACTS = [], FXL = [], fxP = (kind, F, u, v, y) => {const [a, b] = xp(...P(F, u, v)); FXL.push({kind, x: a, z: b, y});};
  const actXZ = (x0, x1, z0, z1, y, o) => ACTS.push(Object.assign({F: xF(XZ), u0: z0, u1: z1, v0: x0, v1: x1, y}, o));
  const MENU_OF = {seafood: 'seafood', bbq: 'bbq', hotpot: 'hotpot', tea: 'tea', nw: 'nw'}, ICON_OF = {seafood: '🦞', bbq: '🥩', hotpot: '🍲', tea: '🥟', nw: '🍢'};
  function room(S, F, W, D, y0, yc, o = {}) {const hw = W / 2, dw = o.dw || 1.1, yg = yc - (o.hd || 1.0);
    if (MENU_OF[S.kind]) ACTS.push({shop: {id: S.id, name: S.name, kind: S.kind}, F: xF(F), y: y0, u0: -hw, u1: hw, v0: -1.2, v1: D, act: 'menu', menu: S.id === 's2_xintaoxiang' ? 'hotpot2' : MENU_OF[S.kind], icon: ICON_OF[S.kind]});
    const pal = {seafood: ['#d8cbb3', '#f1ece2', '#e8e2d6'], bbq: ['#4b3526', '#e8d9c0', '#c9b291'], hotpot: ['#7a6a5e', '#f3e6d6', '#b5302a'], tea: ['#6a4a34', '#efe4cf', '#8a5a3a'], nw: ['#b9a385', '#f6efe2', '#c8102e']}[S.kind] || ['#bbb', '#eee', '#ddd'];
    fflat(F, vcM, -hw, hw, 0, D, y0 + .003, pal[0]);
    fquad(F, ceilM, [[-hw, yc, 0], [hw, yc, 0], [hw, yc, D], [-hw, yc, D]], [[0, 0], [W / 2.4, 0], [W / 2.4, D / 2.4], [0, D / 2.4]]);
    for (const s of [-1, 1]) {fwall(F, vcM, s * hw, 0, s * hw, D, y0, yc, pal[1]); fwall(F, vcM, s * (hw - .02), 0, s * (hw - .02), D, y0, y0 + 1.0, pal[2]);}
    fwall(F, vcM, -hw, D, hw, D, y0, yc, pal[1]);
    // 门面：两边玻璃到门楣，中间门洞；门楣深色 + 招牌
    for (const [a, b] of [[-hw, -dw], [dw, hw]]) {fquad(F, shopGlassM, [[a, y0, .02], [b, y0, .02], [b, yg, .02], [a, yg, .02]]); fbox(F, frameM, (a + b) / 2, y0, .02, b - a, .1, .06);}
    for (const u of [-hw, -dw, dw, hw]) fbox(F, frameM, u, y0, .02, .1, yg - y0, .1);
    fquad(F, frameM, [[-hw, yg, -.02], [hw, yg, -.02], [hw, yc, -.02], [-hw, yc, -.02]]);
    {const [cx, cz] = P(F, 0, -.08), sw = Math.min(W - 1.2, 6.4), r = NAMES.findIndex(n => n.name === S.name); panel(nameM, cx, cz, -F.nx, -F.nz, sw, yg + .08, yc - .08, rowUV(r));}
    zone(F, -hw + .3, hw - .3, .2, D - .3, y0); zone(F, -dw + .2, dw - .2, -.6, .6, y0);
    const k = S.kind;
    if (k === 'bbq') {   // 宫绣：桌上嵌烤盘、头顶排烟管；后面收银台 + 菜单
      for (const u of [-hw / 2, hw / 2]) for (let v = 2.6; v < D - 2.2; v += 2.6) {table(F, u, v, y0, {w: 2, d: 1.07, rim: .16, c: '#2b2b2b', cc: '#8a6a48'});
        fcyl(F, vcM, u, y0 + .775, v, .3, .3, .02, 20, '#55575a'); fcyl(F, vcM, u, y0 + .79, v, .24, .24, .015, 20, '#1a1a1a'); for (let i = -2; i <= 2; i++) fbox(F, steelM, u + i * .09, y0 + .8, v, .02, .01, .44); fxP('grill', F, u, v, y0 + .81);
        fcyl(F, steelM, u, y0 + 1.75, v, .32, .12, .22, 16); fcyl(F, steelM, u, y0 + 1.97, v, .12, .12, yc - y0 - 1.97, 12);}   // 排烟罩 + 排烟管
      fbox(F, vcM, 0, y0, D - .9, 3, 1.05, .7, '#3a2a1e'); fbox(F, vcM, 0, y0 + 1.05, D - .9, 3.1, .05, .8, '#c9a46a'); obs(F, -1.7, 1.7, D - 1.4, D, y0);
      fquad(F, glowM, [[-1.6, y0 + 1.9, D - .03], [1.6, y0 + 1.9, D - .03], [1.6, y0 + 2.7, D - .03], [-1.6, y0 + 2.7, D - .03]], undefined, '#f4d9a0');}
    else if (k === 'hotpot') {   // 火锅：桌上锅（红汤白汤）、旁边调料台、红灯笼
      for (const u of [-hw / 2 + .3, hw / 2 + .3]) for (let v = 2.4; v < D - 1.6; v += 2.5) {table(F, u, v, y0, {w: 2, d: 1.07, rim: .16, c: '#e9e4dc', cc: '#7a2a20'});
        fcyl(F, steelM, u, y0 + .77, v, .3, .27, .16, 20); fcyl(F, vcM, u - .1, y0 + .93, v, .2, .2, .005, 16, '#c3301c'); fcyl(F, vcM, u + .13, y0 + .931, v, .12, .12, .005, 12, '#f2ead8'); fxP('pot', F, u, v, y0 + .93);
        fico(F, vcM, u, y0 + 2.4, v, .22, '#d6281e', 1); fcyl(F, vcM, u, y0 + 2.6, v, .01, .01, yc - y0 - 2.6, 3, '#222');}
      const su = -hw + .45; fbox(F, vcM, su, y0, D / 2, .7, .9, D - 3, '#ece7df'); obs(F, -hw, su + .5, 1.5, D - 1.5, y0);   // 调料台（靠一边墙）
      for (let v = 2; v < D - 2; v += .32) fico(F, vcM, su, y0 + .95, v, .09, ['#c3301c', '#3a7d2c', '#e8c547', '#6b3b1f', '#f4f0e6'][Math.floor(rnd() * 5)], 0);
      fquad(F, glowM, [[-hw + .02, y0 + 1.5, 2], [-hw + .02, y0 + 1.5, D - 2], [-hw + .02, y0 + 2.1, D - 2], [-hw + .02, y0 + 2.1, 2]], undefined, '#ffcf6a');}
    else if (k === 'seafood') {   // 不念·山海肴：后墙一排海鲜缸、圆桌白桌布、木格屏风
      for (let u = -hw + 1; u < hw - .8; u += 1.6) {fbox(F, vcM, u, y0, D - .55, 1.5, .8, .9, '#2b3a44'); fbox(F, glowM, u, y0 + .8, D - .55, 1.4, 1.2, .8, '#4fb4d8');
        for (let i = 0; i < 3; i++) fico(F, vcM, u - .4 + i * .4, y0 + 1.1 + rnd() * .6, D - .55, .08, ['#ff7a3d', '#e94b3c', '#f2b134'][i], 0);}
      obs(F, -hw, hw, D - 1.1, D, y0);
      for (const u of [-hw / 2, hw / 2]) for (let v = 2.6; v < D - 2.4; v += 3) table(F, u, v, y0, {round: .75, c: '#f6f4ee', cc: '#8a5a3a'});
      for (let v = 1.5; v < D - 2; v += .5) fbox(F, frameM, 0, y0, v, .06, 2.2, .06);}
    else if (k === 'tea') {   // 陶陶居：木圆桌白布、点心车（竹蒸笼）、红灯笼、木格窗
      for (const u of [-hw / 2, hw / 2]) for (let v = 2.5; v < D - 1.8; v += 2.9) {table(F, u, v, y0, {round: .7, c: '#f6f4ee', cc: '#5a3a26'}); for (let i = 0; i < 2; i++) fcyl(F, vcM, u + i * .25 - .1, y0 + .77 + i * .02, v, .13, .13, .09, 12, '#d9b77a');
        fico(F, vcM, u, y0 + 2.3, v, .25, '#c8281e', 1); fcyl(F, vcM, u, y0 + 2.52, v, .01, .01, yc - y0 - 2.52, 3, '#222');}
      fbox(F, steelM, 0, y0, D - 1.6, .9, .8, .55); for (let i = 0; i < 3; i++) fcyl(F, vcM, -.2 + i * .2, y0 + .8, D - 1.6, .12, .12, .2 + i * .02, 12, '#d9b77a'); obs(F, -.6, .6, D - 2, D - 1.2, y0);
      for (const s of [-1, 1]) for (let v = 1; v < D - .5; v += .35) fbox(F, vcM, s * (hw - .05), y0 + 1.1, v, .04, 1.6, .05, '#6a3e24');}
    else if (k === 'nw') {   // 西贝：长木桌红格桌布、长凳、后面明档厨房
      for (const u of [-hw / 2 + .2, hw / 2 - .2]) for (let v = 2.4; v < D - 2.4; v += 2.6) {fbox(F, vcM, u, y0, v, .1, .72, .1, '#3a3a3a'); fbox(F, vcM, u, y0 + .72, v, 1.8, .05, .85, '#c8102e'); fbox(F, vcM, u, y0 + .775, v, 1.5, .003, .6, '#f6f6f6');
        for (const s of [-1, 1]) fbox(F, vcM, u, y0, v + s * .75, 1.7, .45, .32, '#8a6a48'); obs(F, u - 1, u + 1, v - 1, v + 1, y0);}
      fbox(F, steelM, 0, y0, D - .9, W - 1.2, 1.0, .6); fquad(F, glowM, [[-hw + .6, y0 + 1.6, D - .03], [hw - .6, y0 + 1.6, D - .03], [hw - .6, y0 + 2.6, D - .03], [-hw + .6, y0 + 2.6, D - .03]], undefined, '#ffe7a8'); obs(F, -hw, hw, D - 1.3, D, y0);}
    for (let v = 1.6; v < D; v += 2.4) fbox(F, coveM, 0, yc - .02, v, W - 1.4, .02, .12);}

  // 门面（不能进）：店内图 + 玻璃 + 门楣招牌
  const TU = .25, TV = .25, IN = .002;
  function facade(F, W, y0, yc, name, cellI) {const hw = W / 2, yg = yc - 1.0, col = cellI % 4, rowI = Math.floor(cellI / 4), u0 = col * TU, v0 = 1 - (rowI + 1) * TV, vt = Math.min(1, (yg - y0) / 4.5) * TV;
    fquad(F, inM, [[-hw, y0, .45], [hw, y0, .45], [hw, yg, .45], [-hw, yg, .45]], [[u0 + IN, v0 + IN], [u0 + TU - IN, v0 + IN], [u0 + TU - IN, v0 + vt - IN], [u0 + IN, v0 + vt - IN]]);
    fflat(F, floorM, -hw, hw, 0, .45, y0 - .004); fquad(F, shopGlassM, [[-hw, y0, .02], [hw, y0, .02], [hw, yg, .02], [-hw, yg, .02]]);
    fquad(F, frameM, [[-hw, yg, -.02], [hw, yg, -.02], [hw, yc, -.02], [-hw, yc, -.02]]); for (const u of [-hw, 0, hw]) fbox(F, frameM, u, y0, .02, .08, yg - y0, .08);
    const [cx, cz] = P(F, 0, -.08), r = NAMES.findIndex(n => n.name === name); panel(nameM, cx, cz, -F.nx, -F.nz, Math.min(W - 1.2, 6), yg + .12, yc - .12, rowUV(r));}

  // ---- 折线通道（圆楼本地，等宽，拐角斜接）：圆楼、蓝楼、红楼里面是白墙，楼和楼之间是矮墙 + 玻璃 ----
  const outdoor = (x, z) => Math.hypot(x, z) > 38.3 && !inBlue(x, z) && !inRed(x, z);
  function path(pts, hw, y, yc, o = {}) {const n = pts.length, dir = [], Lp = [], Rp = [];
    for (let i = 0; i < n - 1; i++) {const dx = pts[i + 1][0] - pts[i][0], dz = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dz); dir.push([dx / l, dz / l, l]);}
    for (let i = 0; i < n; i++) {const a = dir[Math.max(0, i - 1)], b = dir[Math.min(n - 2, i)]; let mx = -(a[1] + b[1]), mz = a[0] + b[0]; const ml = Math.hypot(mx, mz); mx /= ml; mz /= ml;
      const k = hw / (-mx * b[1] + mz * b[0]); Lp.push([pts[i][0] + mx * k, pts[i][1] + mz * k]); Rp.push([pts[i][0] - mx * k, pts[i][1] - mz * k]);}
    for (let i = 0; i < n - 1; i++) {const [dx, dz, l] = dir[i], F = Fr(pts[i][0], pts[i][1], dx, dz);
      zone(F, -hw + .05, hw - .05, i === 0 ? (o.v0 ?? -.2) : -hw, l + (i === n - 2 ? (o.v1 ?? .6) : hw), y);
      const P4 = [Rp[i], Rp[i + 1], Lp[i + 1], Lp[i]];
      quad(floorM, P4.map(([x, z]) => [x, y + .002, z]), P4.map(([x, z]) => [x / 3.2, z / 3.2])); quad(ceilM, P4.map(([x, z]) => [x, yc, z]), P4.map(([x, z]) => [x / 2.4, z / 2.4]));
      for (const S of [Lp, Rp]) {const A = S[i], B = S[i + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), m = Math.max(1, Math.round(len / 2.5));
        for (let j = 0; j < m; j++) {const p = [A[0] + (B[0] - A[0]) * j / m, A[1] + (B[1] - A[1]) * j / m], q = [A[0] + (B[0] - A[0]) * (j + 1) / m, A[1] + (B[1] - A[1]) * (j + 1) / m];
          const wq = (mm, y0, y1) => quad(mm, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [[0, y0 / 6], [len / m / 6, y0 / 6], [len / m / 6, y1 / 6], [0, y1 / 6]]);
          if (outdoor((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) {wq(whiteM, y, y + .9); wq(glassM, y + .9, yc); box(frameM, q[0], y, q[1], .08, yc - y, .08);} else wq(whiteM, y, yc);}}
      box(coveM, (pts[i][0] + pts[i + 1][0]) / 2, yc - .03, (pts[i][1] + pts[i + 1][1]) / 2, .14, .02, Math.max(.5, l - 1.2), Math.atan2(dx, dz));}}
  // 圆楼那段店面让出来当通道口：两边补白墙、通道吊顶以上补到楼层吊顶；吊牌（朝圆楼里）
  function mouth(j, hw, y, yc, k, sign) {const F = Fr(AP * U[j][0], AP * U[j][1], U[j][0], U[j][1]), L = 2 * 17 * Math.sin(Math.PI / 12);
    for (const s of [-1, 1]) fwall(F, whiteM, s * hw, 0, s * L / 2, 0, y, ceilY(k)); fquad(F, whiteM, [[-hw, yc, 0], [hw, yc, 0], [hw, ceilY(k), 0], [-hw, ceilY(k), 0]]);
    if (sign) {const [cx, cz] = P(F, 0, .3); panel(sign.m, cx, cz, -F.nx, -F.nz, 3.6, yc - .78, yc - .08, sign.uv);}}
  const blueSign = (t1, t2, bg = '#1f5fb8') => {const [c, g] = cv(512, 128); g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 44px ${FONT}`; g.fillText(t1, 256, 52); g.font = `24px ${FONT}`; g.fillText(t2, 256, 100);
    const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55});};

  // ================= L1：蓝楼、红楼一楼（12-10 用户：「SM二期三个楼都要一楼可以进去的」）=================
  // 蓝楼：东墙朝环路 / 嘉禾路开门（圆楼本地 x 40，z −49.8），门厅 x −15.6～39.8、z −72～−45.6；南墙中间大门通向广场；西墙直达电梯上 L3 影城
  // 红楼：西墙朝环路开门（x −89，z 0）→ 横廊 → 一楼长厅（红楼东侧 x −62～−56，正好在 L3 美食街下面）；长厅东墙开门到花园广场；南头直达电梯上 L3 美食街
  const LIFTS = [];
  // 灯箱海报（竖版，渐变底 + 大字）
  const poster = (t1, t2, c1, c2) => {const [c, g] = cv(256, 384); const gr = g.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, 256, 384);
    g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 6; i++) {g.beginPath(); g.arc(40 + i * 37, 120 + (i % 3) * 40, 26 + (i % 2) * 14, 0, 7); g.fill();}
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `bold 40px ${FONT}`; g.fillText(t1, 128, 290); g.font = `20px ${FONT}`; g.fillText(t2, 128, 330); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 368);
    const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6});};
  {const y = LV[0], yc = 4.2, yo = y + 3.4;
    function hall(x0, x1, z0, z1, gaps, skip = []) {zoneXZ(x0 + .3, x1 - .3, z0 + .3, z1 - .3, y);
      quad(floorM, [[x0, y + .002, z0], [x1, y + .002, z0], [x1, y + .002, z1], [x0, y + .002, z1]], [[x0 / 3.2, z0 / 3.2], [x1 / 3.2, z0 / 3.2], [x1 / 3.2, z1 / 3.2], [x0 / 3.2, z1 / 3.2]]);
      quad(ceilM, [[x0, yc, z0], [x1, yc, z0], [x1, yc, z1], [x0, yc, z1]], [[x0 / 2.4, z0 / 2.4], [x1 / 2.4, z0 / 2.4], [x1 / 2.4, z1 / 2.4], [x0 / 2.4, z1 / 2.4]]);
      for (let x = x0 + 3; x < x1 - 1; x += 4) box(coveM, x, yc - .02, (z0 + z1) / 2, .14, .02, Math.max(1, z1 - z0 - 3));
      const side = (k, A, B, wall) => {if (skip.includes(k)) return; const g = (gaps[k] || []).slice().sort((p, q) => p[0] - q[0]); let c = A;
        for (const [a, b, top] of g) {if (a > c) wall(c, a, y, yc); wall(a, b, top ?? yo, yc); c = b;} if (c < B) wall(c, B, y, yc);};
      side('x0', z0, z1, (a, b, y0, y1) => quad(whiteM, [[x0, y0, a], [x0, y0, b], [x0, y1, b], [x0, y1, a]], [[a / 6, y0 / 6], [b / 6, y0 / 6], [b / 6, y1 / 6], [a / 6, y1 / 6]]));
      side('x1', z0, z1, (a, b, y0, y1) => quad(whiteM, [[x1, y0, a], [x1, y0, b], [x1, y1, b], [x1, y1, a]], [[a / 6, y0 / 6], [b / 6, y0 / 6], [b / 6, y1 / 6], [a / 6, y1 / 6]]));
      side('z0', x0, x1, (a, b, y0, y1) => quad(whiteM, [[a, y0, z0], [b, y0, z0], [b, y1, z0], [a, y1, z0]], [[a / 6, y0 / 6], [b / 6, y0 / 6], [b / 6, y1 / 6], [a / 6, y1 / 6]]));
      side('z1', x0, x1, (a, b, y0, y1) => quad(whiteM, [[a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1]], [[a / 6, y0 / 6], [b / 6, y0 / 6], [b / 6, y1 / 6], [a / 6, y1 / 6]]));}
    const doorFrame = (x, z, alongZ) => {for (const s of [-1, 1]) box(frameM, alongZ ? x : x + s * 2.25, y, alongZ ? z + s * 2.25 : z, .16, yo - y, .16); box(frameM, x, yo - .08, z, alongZ ? .16 : 4.66, .16, alongZ ? 4.66 : .16);};
    // ---- 蓝楼一楼 ----
    path([[BX,-27.5],[BX,-37.63]],2.4,y,3.6,{v0:-1,v1:.14});
    zoneXZ(3.65,6.35,-46.2,-44.8,y);
    hall(-15.6, 39.8, -72, -45.6, {z0:[[0,10,3.7]],x0: [[-71.4, -68.2, yc]], x1: [[-52, -47.6]], z1: [[BX - 2.4, BX + 2.4, 3.6]]});
    doorFrame(39.8, -49.8, true); zoneXZ(39, 42, -51.9, -47.7, y);   // 门槛（门厅边到外墙外）
    panel(blueSign('万达影城 · 卡通尼电玩城', '请乘电梯到 L3', '#b3122e'), -15.55, -63.5, 1, 0, 5.2, yc - 1.5, yc - .2);
    panel(blueSign('SM新生活广场 · 蓝宝石', '影城 · 电玩 · 健身'), 39.75, -56.5, -1, 0, 5.2, yc - 1.5, yc - .2);
    panel(blueSign('花园广场','出门直行至黄宝石'),BX,-45.77,0,-1,3.6,3.12,3.93);
    for (const [x, z] of [[9.4, -60], [21, -60], [9.4, -52], [21, -52]]) {cyl(vcM, x, y, z, .6, .5, .7, 12, '#f2f2f0'); ico(vcM, x, y + 1.5, z, .9, '#3f8f4a', 1); obsXZ(x - .8, x + .8, z - .8, z + .8, y);}
    zoneXZ(-15.62, -14.8, -71.4, -68.2, y);   // 电梯门口的地面一直铺到门线
    {const P = [['星际远航', 'IMAX 热映', '#0d1b4a', '#3a6fd8'], ['海岛夏天', '本周上映', '#0f6b6b', '#f2b84b'], ['熊猫快跑', '合家欢动画', '#1d5a2a', '#9bd16a'], ['卡通尼', '电玩 · 抓娃娃', '#6a1b7a', '#f06aa8'], ['午夜追踪', '悬疑 · 预售中', '#1a1a1a', '#b3122e']];
      P.forEach((q, i) => {const x = -6 + i * 8.5; if(x>0&&x<10)return;panel(poster(...q), x, -71.95, 0, 1, 1.6, .6, 3.0); box(frameM, x, .6, -71.9, 1.8, .06, .1);});
      P.slice(0, 4).forEach((q, i) => {const x = -2 + i * 9; if(x>2&&x<8)return;panel(poster(...P[(i + 2) % 5]), x, -45.65, 0, -1, 1.6, .6, 3.0);});
      for (const x of [-4, .4, 26]) {box(vcM, x, y, -58.8, 2.4, .45, .6, 0, '#8b5a3c'); obsXZ(x - 1.3, x + 1.3, -59.2, -58.4, y);}}   // 候场长凳
    LIFTS.push({hall: {x: -15.6, z: -69.8, tx: 0, tz: 1, nx: 1, nz: 0, hw: 1.6, cars: [0]}, ks:[0,1,2],yc:[4.2,9.25,L3+5.2],title:'蓝楼 · 直达电梯',note:'L1 门厅 · L2 天桥 · L3 影城',sub:['门厅 · 海岸食集','生活馆 · 一期天桥', '万达影城 · 卡通尼电玩城']});
    // ---- 红楼一楼 ----
    path([[AP*U[7][0],AP*U[7][1]],[38.38*U[7][0],38.38*U[7][1]]],2.4,y,3.6,{v1:.13});
    zoneXZ(-56.53,-55,-21.85,-19.15,y);
    mouth(7, 2.4, y, 3.6, 0, {m: blueSign('花园广场', '出门对面 · 红宝石', '#b23a3c')});
    const zr = 41 * U[7][1];
    hall(-62, -56, -41.8, 2, {x1: [[zr - 2.4, zr + 2.4, 3.6]], x0: [[-3, 3, yc]]}, ['z0']);
    hall(-89, -62, -3, 3, {x0: [[-2.2, 2.2]],z0:[[-78,-71,3.67]],z1:[[-78,-66,4.1]]}, ['x1']);
    doorFrame(-89, 0, true); zoneXZ(-92, -88.5, -2.1, 2.1, y);
    panel(blueSign('红宝石 · 美食街', '请乘电梯到 L3', '#b23a3c'), -61.95, -30, 1, 0, 4.4, yc - 1.5, yc - .2);
    panel(blueSign('红宝石 · 长中庭', '对面入口 · 运动潮流 / 展车', '#b23a3c'), -74.5, -2.95, 0, 1, 5.2, yc - .52, yc - .06);
    zoneXZ(-62, -56, -41.82, -41, y); zoneXZ(-63, -61, -2.7, 2.7, y);   // 电梯门口；横廊接长厅
    {const P = [['沙茶面', '厦门老味道', '#7a2a12', '#e8a03c'], ['海蛎煎', '现煎 · 外酥里嫩', '#3a2a1a', '#d97a2a'], ['土笋冻', '闽南小吃', '#4a3a2a', '#c9b48a'], ['花生汤', '甜品 · 糖水', '#6a3a1a', '#f2d49b']];
      P.forEach((q, i) => {const z = -34 + i * 8; panel(poster(...q), -61.95, z, 1, 0, 1.6, .6, 3.0); panel(poster(...P[(i + 1) % 4]), -56.05, z + 2, -1, 0, 1.6, .6, 3.0);});}
    LIFTS.push({hall: {x: -59, z: -41.8, tx: 1, tz: 0, nx: 0, nz: 1, hw: 3, cars: [0]}, ks:[0,1,2,3],yc:[4.2,9.25,YC3,19.65],title:'红楼 · 直达电梯',note:'L1 至 L4 每层停靠',sub:['花园小街 · 南廊','潮流馆','红宝石美食街','阅享馆']});
  }

  // ================= L4：新陶乡（60° 那段）=================
  {const j = 2, F = Fr(AP * U[j][0], AP * U[j][1], U[j][0], U[j][1]); room(SM2_SHOPS[5], F, 8.8, 11, L4, ceilY(3), {dw: 1.2});}

  // ================= 地编 12-12 第 ③ 批：三家主力店（店壳照 room()，店内摆法用 sm_shopkit.js，按 E 买东西）=================
  const toys=SM2_SHOPS.find(s=>s.id==='s2_toys'),D=U[7],Ftoy=Fr(AP*D[0],AP*D[1],...D);
  room(toys,Ftoy,8.8,11,L2,ceilY(1),{dw:1.47});
  toyRoom(T,H.inner,H.BASE,toys,Ftoy,L2,obs,ACTS);
  for (const S of SM2_SHOPS.filter(s => s.seg && SHOPKIT[s.kind])) {const [k, deg] = S.seg, j = deg / 30, F = Fr(AP * U[j][0], AP * U[j][1], U[j][0], U[j][1]), y0 = LV[k], yc = ceilY(k), W = 8.8, D = 11;
    room(S, F, W, D, y0, yc, {dw: 1.2});
    ACTS.push({shop: {id: S.id, name: S.name, kind: S.kind}, F: xF(F), y: y0, u0: -W / 2, u1: W / 2, v0: -1.2, v1: D, act: 'shop', menu: S.kind, icon: {book: '📚', digital: '📱', kidswear: '🧸', home: '🛋'}[S.kind]});
    if (H.BASE && H.ctx) try {const supply=o=>{retailAccents(o);return wearStore(o);};const fit=supply({T,S,ctx:H.ctx,BASE:H.BASE,y0,hw:W/2,D,Hc:yc-y0,w:{mx:F.ox,mz:F.oz,tx:F.tx,tz:F.tz,nx:-F.nx,nz:-F.nz},P:(u,v)=>P(F,u,v),blk:(u,v,wu,dv)=>obs(F,u-wu/2,u+wu/2,v-dv/2,v+dv/2,y0)});
      if(!fit)SHOPKIT[S.kind]({T, S, ctx: H.ctx, BASE: H.BASE, y0, hw: W / 2, D, Hc: yc - y0, w: {mx: F.ox, mz: F.oz, tx: F.tx, tz: F.tz, nx: -F.nx, nz: -F.nz},
      P: (u, v) => P(F, u, v), blk: (u, v, wu, dv) => obs(F, u - wu / 2, u + wu / 2, v - dv / 2, v + dv / 2, y0)});} catch (e) {console.warn('SM 二期主力店', S.id, e);}}

  // ================= L2：天桥通道（扶梯湾后墙 → 玻璃连廊 → 蓝楼 L2 往北 → 拐向东 → 蓝楼东墙天桥门）=================
  {path([EN(BX, 27.5), EN(BX, 45.74)], SM2_BRIDGE.hw, L2, 9.0, {v0: -1, v1: .8});
    panel(blueSign('天桥 → SM城市广场', '一期 · 沃尔玛 · 地铁乌石浦站'), BX, -27.4, 0, 1, 3.6, 9.0 - .78, 9.0 - .08);}

  // ================= L3：红楼美食街（圆楼 210° 出去，拐向西，从红楼北墙中段进通道）=================
  {const y = L3, yc = YC3, J = [41 * U[7][0], 41 * U[7][1]];
    path([[AP * U[7][0], AP * U[7][1]], J, [-56, J[1]]], 2.4, y, yc, {v1: 1.2});
    {const bm = blueSign('红宝石 · 美食街', '烤肉 · 火锅 · 闽菜海鲜 · 茶楼', '#b23a3c'); mouth(7, 2.4, y, yc, 2, {m: bm});}}
  XF = XF_RED;
  {const y = L3, yc = YC3, LX0 = -57.5 - 2.4, LX1 = -57.5 + 2.4;   // 连廊进红楼的口（老坐标 x）
    zoneXZ(RC.x0 + .3, RC.x1 - .3, RC.z0 + .3, RC.z1 - .3, y);
    quad(floorM, [[RC.x0, y + .002, RC.z0], [RC.x1, y + .002, RC.z0], [RC.x1, y + .002, RC.z1], [RC.x0, y + .002, RC.z1]], [[RC.x0 / 3.2, RC.z0 / 3.2], [RC.x1 / 3.2, RC.z0 / 3.2], [RC.x1 / 3.2, RC.z1 / 3.2], [RC.x0 / 3.2, RC.z1 / 3.2]]); quad(ceilM, [[RC.x0, yc, RC.z0], [RC.x1, yc, RC.z0], [RC.x1, yc, RC.z1], [RC.x0, yc, RC.z1]], [[0, 0], [60, 0], [60, 2.5], [0, 2.5]]);
    const wz = (z, x0, x1, m = whiteM, y1 = yc) => quad(m, [[x0, y, z], [x1, y, z], [x1, y1, z], [x0, y1, z]], [[x0 / 6, 0], [x1 / 6, 0], [x1 / 6, y1 / 6 - y / 6], [x0 / 6, y1 / 6 - y / 6]]);
    wz(RC.z0, -38, RC.x1); quad(whiteM, [[RC.x1, y, RC.z0], [RC.x1, y, RC.z1], [RC.x1, yc, RC.z1], [RC.x1, yc, RC.z0]]);   // 东头：一小截南墙 + 尽端墙
    for (const [a, b] of [[RC.x0, LX0], [LX1, RC.x1]]) {wz(RC.z1, a, b, whiteM, y + 1.0); wz(RC.z1, a, b, glassM);}   // 北边：矮墙 + 玻璃（看得见外面），中段开口接连廊
    for (let x = -38; x > RC.x0; x -= 4) if (x < LX0 - .2 || x > LX1 + .2) box(frameM, x, y, RC.z1 - .05, .08, yc - y, .08);
    quad(whiteM, [[RC.x0, y, RC.z0], [RC.x0, y, RC.z1], [RC.x0, yc, RC.z1], [RC.x0, yc, RC.z0]]);        // 尽端墙
    for (let x = RC.x1 - 4; x > RC.x0; x -= 3) box(coveM, x, yc - .02, (RC.z0 + RC.z1) / 2, 1.6, .02, .14);
    for (const x of [-80, -125, -145]) {pushDec(x, -7.2, .7, 2); cyl(vcM, x, y, -7.2, .45, .35, .6, 10, '#f2f2f0'); ico(vcM, x, y + 1.3, -7.2, .7, '#3f8f4a', 1); obsXZ(x - .8, x + .8, -8, -6.4, y);}
    // 南边一排店：能进的 12 米、门面 10 米
    const SEQ = [['s2_buniam', 12], ['搭饍', 10], ['s2_gongxiu', 12], ['宴遇', 10], ['s2_erye', 12], ['湖碟轩', 10], ['s2_taotaoju', 12], ['珍珍珍拉面', 10], ['s2_xibei', 12], ['大丰收李家', 10], ['王品牛排', 8]];
    let x = -38; for (const [id, W] of SEQ) {// 南段餐饮改在挑空西侧。原坐标 z 轴朝东，-31.2 对应圆楼局部 x=-81.2。
      const cx = x-W/2, shifted=ruby&&cx<=-88, front=shifted?-31.2:RC.z0, F = Fr(cx,front,0,-1), S = SM2_SHOPS.find(s => s.id === id);
      if (S) room(S, F, W, shifted?7.36:12, y, yc, {dw: 1.4}); else facade(F, W, y, yc, id, (RED_FACADE.find(r => r[0] === id) || [0, 14])[1]);
      box(whiteM, x, y, front + .05, .4, yc - y, .3); x -= W;}
    wz(ruby?-31.2:RC.z0, RC.x0, x);
    if(ruby){
      quad(whiteM, [[-82,y,-31.2],[-82,y,RC.z0],[-82,yc,RC.z0],[-82,yc,-31.2]]);
      box(whiteM,-119,yc+.002,-31.2,74,.94,.07);
    }
  }
  XF = null;

  // ================= L3：去蓝楼的玻璃连廊（扶梯湾后墙 → 蓝楼南墙 → 影城大堂）=================
  {const r = NAMES.findIndex(n => n.name === '万达影城'); path([EN(BX, 27.5), EN(BX, 45.8)], 2.4, L3, YC3, {v0: -1, v1: 1.5}); panel(nameM, BX, -27.4, 0, 1, 3.6, YC3 - .75, YC3 - .08, rowUV(r));}

  // ================= 蓝楼 L3：万达影城大堂 + 影厅 + 电玩城（老坐标，XF_BLUE 平移到真实位置；连廊从大堂北墙 x 69 进来）=================
  XF = XF_BLUE;
  {const y = L3, wd = {id: 's2_wanda', name: '万达影城', kind: 'cinema'}, ar = {id: 's2_arcade', name: '卡通尼电玩城', kind: 'arcade'};   // 蓝楼 L3：影城、电玩城的交互区（老坐标）
    actXZ(48.3, 51.6, -26.2, -15.8, y, {shop: wd, act: 'ticket', icon: '🎬', hintSub: '售票台'});
    actXZ(48.3, 51.6, -35.6, -27, y, {shop: wd, act: 'menu', menu: 'popcorn', icon: '🍿', hintSub: '爆米花柜台'});
    {const [sx, sz] = xp(76.3, -39.6), [cx, cz] = xp(90, -39.6); actXZ(83, 103.3, -55.8, -20.2, y + 3.2, {dy: 4.2, shop: wd, act: 'film', icon: '🎬', hintSub: '影厅 · 找个座位', screen: {x: sx, z: sz, y: y + 6.3, w: 23.4, h: 9.2, cam: [cx, y + 3.6, cz]}});}
    actXZ(57, 63.2, -47.2, -43.4, y, {shop: ar, act: 'coin', menu: 'coin', icon: '🪙', hintSub: '前台'});
    actXZ(47.5, 56.6, -44.2, -40.8, y, {shop: ar, act: 'claw', icon: '🧸', hintSub: '抓娃娃机 · 2 个币'});
    actXZ(50.8, 59.2, -57.6, -52.4, y, {shop: ar, act: 'claw', icon: '🧸', hintSub: '抓娃娃机 · 2 个币'});
    actXZ(47.5, 57.5, -69.2, -66.4, y, {shop: ar, act: 'racer', icon: '🏎', hintSub: '街机 · 3 个币'});
    actXZ(62.4, 71.2, -66.2, -61.6, y, {shop: ar, act: 'racer', icon: '🏎', hintSub: '赛车机 · 3 个币'});}
  {const y = L3, ycL = y + 5.2;
    const fl = (r, m, yy, c) => quad(m, [[r.x0, yy, r.z0], [r.x1, yy, r.z0], [r.x1, yy, r.z1], [r.x0, yy, r.z1]], [[r.x0 / 3.2, r.z0 / 3.2], [r.x1 / 3.2, r.z0 / 3.2], [r.x1 / 3.2, r.z1 / 3.2], [r.x0 / 3.2, r.z1 / 3.2]], c);
    const wx = (x, z0, z1, y0, y1, m = whiteM, c) => quad(m, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [[z0 / 6, y0 / 6], [z1 / 6, y0 / 6], [z1 / 6, y1 / 6], [z0 / 6, y1 / 6]], c);
    const wz = (z, x0, x1, y0, y1, m = whiteM, c) => quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[x0 / 6, y0 / 6], [x1 / 6, y0 / 6], [x1 / 6, y1 / 6], [x0 / 6, y1 / 6]], c);
    // 大堂
    const Lb = LOBBY; zoneXZ(Lb.x0 + .3, Lb.x1 - .3, Lb.z0 + .3, Lb.z1 - .3, y); fl(Lb, floorM, y + .002); fl(Lb, ceilM, ycL);
    wx(Lb.x0, Lb.z0, Lb.z1, y, ycL);
    // 12-10 蓝楼直达电梯（一楼门厅 ↔ 影城大堂）：西墙前凸出一个电梯井（老坐标 x 46.2～48.4、z −39.6～−36.4），门在 x 48.4
    wz(-39.6, Lb.x0, 48.4, y, ycL); wz(-36.4, Lb.x0, 48.4, y, ycL); obsXZ(Lb.x0, 48.4, -39.8, -39.4, y); obsXZ(Lb.x0, 48.4, -36.6, -36.2, y);
    wz(Lb.z1, Lb.x0, 66.6, y, ycL); wz(Lb.z1, 71.4, Lb.x1, y, ycL); wz(Lb.z1, 66.6, 71.4, YC3, ycL);   // 北墙：中间开口接连廊 wx(Lb.x1, Lb.z0, GATE.z0, y, ycL); wx(Lb.x1, GATE.z1, Lb.z1, y, ycL); wx(Lb.x1, GATE.z0, GATE.z1, y + 3.2, ycL);
    wz(Lb.z0, Lb.x0, 52, y, ycL); wz(Lb.z0, 64, Lb.x1, y, ycL); wz(Lb.z0, 52, 64, y + 3.4, ycL);
    for (let x = Lb.x0 + 3; x < Lb.x1; x += 4) box(coveM, x, ycL - .02, (Lb.z0 + Lb.z1) / 2, .14, .02, Lb.z1 - Lb.z0 - 3);
    // 售票台（西墙前）+ 排片屏 + 万达招牌
    const XW = Lb.x0 + 1.6;
    box(vcM, XW, y, -21, .8, 1.05, 10, 0, '#b3122e'); box(vcM, XW, y + 1.05, -21, .9, .06, 10.2, 0, '#f2f2f2'); obsXZ(Lb.x0, Lb.x0 + 2.2, -26.4, -15.6, y);
    for (const z of [-25, -21, -17]) {box(vcM, XW + .1, y + 1.11, z, .04, .32, .5, 0, '#222'); box(vcM, Lb.x0 + .7, y, z, .5, 1.3, .5, 0, '#333');}
    panel(boardM, Lb.x0 + .05, -21, 1, 0, 4.4, y + 1.7, y + 3.9);
    {const r = NAMES.findIndex(n => n.name === '万达影城'); panel(nameM, Lb.x0 + .06, -21, 1, 0, 8, y + 4.05, y + 5.0, rowUV(r, .1, .9));}
    // 爆米花柜台（西墙前，售票台南边）
    box(vcM, XW, y, -31.3, .8, 1.05, 7, 0, '#2a2a2a'); box(vcM, XW, y + 1.05, -31.3, .9, .06, 7.2, 0, '#ffcf4a'); obsXZ(Lb.x0, Lb.x0 + 2.2, -35.4, -27.2, y);
    box(glassM, XW, y + 1.11, -29.2, .6, .9, .9); for (let i = 0; i < 14; i++) ico(vcM, XW + (i % 3 - 1) * .12, y + 1.2 + Math.floor(i / 5) * .12, -29.55 + (i % 5) * .17, .07, '#ffe9a6');
    for (let i = 0; i < 4; i++) {cyl(vcM, XW - .05, y + 1.11, -30.8 - i * .6, .12, .09, .3, 10, i % 2 ? '#c8102e' : '#f2f2f2'); ico(vcM, XW - .05, y + 1.43, -30.8 - i * .6, .1, '#ffe9a6');}
    panel(menuM, Lb.x0 + .05, -31.3, 1, 0, 4.2, y + 2.2, y + 4.3);
    // 海报墙（东墙，灯箱）
    for (let i = 0; i < 4; i++) {const z = Lb.z0 + 2.8 + i * 3.1; box(frameM, Lb.x1 - .12, y + .9, z, .12, 3.6, 2.6); panel(posterM, Lb.x1 - .2, z, -1, 0, 2.3, y + 1.05, y + 4.35, [i / 4 + .003, 0, (i + 1) / 4 - .003, 1]);}
    // 检票口（去影厅）：两个立柱 + 屏 + 牌子
    for (const z of [GATE.z0 + .3, GATE.z1 - .3]) {box(steelM, GATE.x0 + .5, y, z, .5, 1.0, .5); obsXZ(GATE.x0 + .2, GATE.x0 + .8, z - .3, z + .3, y);}
    {const [c, g] = cv(256, 64); g.fillStyle = '#b3122e'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#fff'; g.font = `bold 30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('检票口  1 号厅', 128, 33);
      const t = ctex(c, false); panel(BM(t), Lb.x1 - .05, (GATE.z0 + GATE.z1) / 2, -1, 0, 3.2, y + 2.4, y + 3.15);}
    zoneXZ(GATE.x0, GATE.x1, GATE.z0 + .25, GATE.z1 - .25, y); fl(GATE, floorM, y + .003); fl(GATE, ceilM, y + 3.2); wz(GATE.z0, GATE.x0, GATE.x1, y, y + 3.2); wz(GATE.z1, GATE.x0, GATE.x1, y, y + 3.2);
    // 大堂中间几张长凳
    for (const [x, z] of [[55, -30], [62, -30], [55, -35], [62, -35]]) {box(vcM, x, y, z, 2.4, .45, .6, 0, '#3a3a3a'); obsXZ(x - 1.4, x + 1.4, z - .5, z + .5, y);}
    // 影厅：前面平地 + 阶梯（往 +x 升高）；北边一条台阶过道；大银幕在西墙
    const A = AUD, ycA = y + 11.5, X0 = 83, RW = 1.25, NRW = Math.floor((A.x1 - X0) / RW), tierY = x => x < X0 ? y : y + .4 * Math.min(NRW, Math.floor((x - X0) / RW) + 1);
    zoneXZ(A.x0 + .3, A.x1 - .3, A.z0 + .3, A.z1 - .3, tierY);
    fl({x0: A.x0, x1: X0, z0: A.z0, z1: A.z1}, darkM, y + .002, '#3a2f38');
    for (let i = 0; i < NRW; i++) {const xa = X0 + i * RW, xb = xa + RW, yy = y + .4 * (i + 1); fl({x0: xa, x1: xb, z0: A.z0, z1: A.z1}, darkM, yy, '#3a2f38'); quad(darkM, [[xa, yy - .4, A.z0], [xa, yy - .4, A.z1], [xa, yy, A.z1], [xa, yy, A.z0]], undefined, '#2c242b');
      box(glowM, xa + .05, yy - .38, A.z1 - 1.8, .04, .03, 2.8, 0, '#ffb24a');
      for (let z = A.z0 + .9; z < A.z1 - 3.6; z += .62) {box(vcM, xa + .55, yy, z, .5, .42, .52, 0, '#b3122e'); box(vcM, xa + .9, yy + .42, z, .12, .55, .52, 0, '#9a0f27');}
      obsXZ(xa + .2, xa + 1.05, A.z0, A.z1 - 3.4, yy);}
    quad(darkM, [[A.x1, y, A.z0], [A.x1, y, A.z1], [A.x1, ycA, A.z1], [A.x1, ycA, A.z0]], undefined, '#2c242b');
    for (const z of [A.z0, A.z1]) quad(darkM, [[A.x0, y, z], [A.x1, y, z], [A.x1, ycA, z], [A.x0, ycA, z]], undefined, '#3d3340');
    wx(A.x0, GATE.z0, A.z1, y + 3.2, ycA, darkM, '#1c181e');
    quad(darkM, [[A.x0, ycA, A.z0], [A.x1, ycA, A.z0], [A.x1, ycA, A.z1], [A.x0, ycA, A.z1]], undefined, '#221d24');
    for (let i = 0; i < 40; i++) ico(glowM, A.x0 + 3 + rnd() * (A.x1 - A.x0 - 4), ycA - .05, A.z0 + 1 + rnd() * (A.z1 - A.z0 - 2), .05, '#fff3d0');
    panel(screenM, A.x0 + .15, (A.z0 + A.z1) / 2 - 1.6, 1, 0, 24, y + 1.6, y + 11.0); box(frameM, A.x0 + .05, y + 1.5, (A.z0 + A.z1) / 2 - 1.6, .1, 9.6, 24.4);
    // 影厅门（检票口进来那面墙的门洞）
    wx(A.x0, A.z0, GATE.z0, y, ycA, darkM, '#1c181e');
    // 电玩城（大堂南边，宽门口）：深色地毯、霓虹灯带、抓娃娃机、街机、跳舞机、赛车
    const R = ARC, ycR = y + 4.6; zoneXZ(R.x0 + .3, R.x1 - .3, R.z0 + .3, R.z1 + .7, y); zoneXZ(52.3, 63.7, R.z1 - .5, Lb.z0 + .6, y);
    fl(R, arcM, y + .002, '#3a3266'); fl(R, arcM, ycR, '#1e1a38'); fl({x0: 52, x1: 64, z0: R.z1, z1: Lb.z0}, floorM, y + .002);
    wz(R.z0, R.x0, R.x1, y, ycR, arcM, '#3e3470'); wx(R.x0, R.z0, R.z1, y, ycR, arcM, '#3e3470'); wx(R.x1, R.z0, R.z1, y, ycR, arcM, '#3e3470');
    wz(R.z1, R.x0, 52, y, ycR, arcM, '#3e3470'); wz(R.z1, 64, R.x1, y, ycR, arcM, '#3e3470'); wz(R.z1, 52, 64, y + 3.4, ycR, arcM, '#3e3470');
    for (const x of [52, 64]) {wx(x, R.z1, Lb.z0, y, y + 3.4); }
    {const r = NAMES.findIndex(n => n.name === '卡通尼'); panel(nameM, 58, Lb.z0 + .06, 0, 1, 8, y + 3.45, y + 4.4, rowUV(r, .12, .88));}
    const NEON = ['#ff3fb4', '#3ff6ff', '#ffe23f', '#8cff5a'];
    for (let i = 0; i < 4; i++) {box(glowM, (R.x0 + R.x1) / 2, ycR - .05, R.z0 + 2 + i * 7.3, R.x1 - R.x0 - 2, .04, .08, 0, NEON[i]); box(glowM, R.x0 + .06, y + 3, (R.z0 + R.z1) / 2, .04, .06, R.z1 - R.z0 - 1, 0, NEON[(i + 1) % 4]);}
    box(glowM, R.x1 - .06, y + 3, (R.z0 + R.z1) / 2, .04, .06, R.z1 - R.z0 - 1, 0, '#ff3fb4');
    const CAB = ['#2b3f9c', '#a02a6a', '#2a7a8c'];
    for (let i = 0; i < 10; i++) {const x = 47.2, z = R.z1 - 5 - i * 2.2;   // 西墙：篮球机
      box(vcM, x, y, z, 1.6, 1.0, 2, 0, '#e8702a'); box(vcM, x - .6, y + 1, z, .3, 2.2, 2, 0, '#1d1d28'); box(glowM, x - .4, y + 2.4, z, .05, .5, .6, 0, '#ff9a3d'); cyl(glowM, x - .3, y + 2.1, z, .23, .23, .03, 16, '#ff5a3d'); ico(vcM, x + .3, y + 1.15, z, .12, '#d9631f');
      obsXZ(x - .9, x + .9, z - 1, z + 1, y);}
    for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) {const x = 52 + i * 1.5, z = -55 + sz * .65, c = NEON[(i + (sz > 0 ? 1 : 3)) % 4];   // 中间一岛抓娃娃机（两面）
      box(vcM, x, y, z, 1.2, .9, 1.1, 0, '#f2f2f6'); box(glassM, x, y + .9, z, 1.15, 1.1, 1.05); box(glowM, x, y + 2.0, z, 1.2, .3, 1.1, 0, c);
      for (let p = 0; p < 6; p++) ico(vcM, x - .35 + (p % 3) * .35, y + 1.0 + Math.floor(p / 3) * .2, z - .2 + (p % 2) * .3, .14, ['#ff8fb1', '#ffd84a', '#7fd3ff', '#9cff8a', '#ffffff', '#c39bff'][(p + i) % 6], 1);}
    obsXZ(51.2, 58.8, -56.4, -53.6, y);
    {const x = 60, z = -45; box(vcM, x, y, z, 5, 1.05, .8, 0, '#ffcf4a'); box(vcM, x, y + 1.05, z, 5.2, .06, .9, 0, '#fff'); box(glassM, x, y + 1.1, z - .1, 4.8, .8, .5); for (let p = 0; p < 12; p++) ico(vcM, x - 2.2 + p * .4, y + 1.35, z - .1, .14, ['#ff8fb1', '#7fd3ff', '#ffd84a'][p % 3], 1); obsXZ(x - 2.7, x + 2.7, z - .6, z + .6, y);}   // 兑奖台
    const PLUSH = ['#ff8fb1', '#ffd84a', '#7fd3ff', '#9cff8a', '#ffffff', '#c39bff'];
    for (let i = 0; i < 7; i++) {const x = 48.5 + i * 1.5, z = R.z1 - 2.2, c = NEON[i % 4];   // 一排抓娃娃机
      box(vcM, x, y, z, 1.2, .9, 1.1, 0, '#f2f2f6'); box(glassM, x, y + .9, z, 1.15, 1.1, 1.05); box(glowM, x, y + 2.0, z, 1.2, .3, 1.1, 0, c); box(steelM, x, y + 1.72, z, .08, .2, .08);
      for (let p = 0; p < 6; p++) ico(vcM, x - .35 + (p % 3) * .35, y + 1.0 + Math.floor(p / 3) * .2, z - .2 + (p % 2) * .3, .14, PLUSH[(p + i) % 6], 1);
      obsXZ(x - .7, x + .7, z - .7, z + .7, y);}
    for (let i = 0; i < 6; i++) {const x = 48.5 + i * 1.6, z = R.z0 + 1;   // 一排街机
      box(vcM, x, y, z, 1.0, 1.9, .9, 0, CAB[i % 3]); panel(glowM, x, z + .46, 0, 1, .8, y + 1.0, y + 1.6, undefined, ['#3f8cff', '#ff5a5a', '#5aff9c'][i % 3]); box(glowM, x, y + 1.9, z, 1.0, .3, .9, 0, NEON[(i + 2) % 4]); box(vcM, x, y + .8, z + .55, .9, .1, .3, 0, '#333');
      obsXZ(x - .6, x + .6, z - .5, z + 1, y);}
    for (let i = 0; i < 2; i++) {const x = 64 + i * 4, z = -52;   // 跳舞机
      box(vcM, x, y, z, 2.2, .18, 2.2, 0, '#20202a'); for (const [a, b, c] of [[-.5, 0, '#ff3fb4'], [.5, 0, '#3ff6ff'], [0, -.5, '#ffe23f'], [0, .5, '#8cff5a']]) box(glowM, x + a, y + .19, z + b, .4, .01, .4, 0, c);
      box(vcM, x, y, z - 1.6, 2.2, 2.6, .7, 0, CAB[i % 3]); panel(glowM, x, z - 1.24, 0, 1, 1.6, y + 1.3, y + 2.3, undefined, '#ff7ae0'); obsXZ(x - 1.2, x + 1.2, z - 2, z - 1.2, y);}
    for (let i = 0; i < 3; i++) {const x = 64 + i * 2.6, z = -64;   // 赛车机
      box(vcM, x, y, z, 1.4, .5, 1.8, 0, '#d61f2c'); box(vcM, x, y + .5, z + .4, .9, .7, .4, 0, '#111'); box(vcM, x, y, z - 1.2, 1.4, 1.9, .6, 0, CAB[i % 3]); panel(glowM, x, z - .89, 0, 1, 1.2, y + 1.0, y + 1.7, undefined, '#5ac8ff');
      obsXZ(x - .8, x + .8, z - 1.6, z + 1, y);}}
  XF = null;

  // 圆楼门面：k 层第 i 间（按出现顺序）
  const facadeOf = (k, i) => {const pool = k===1?RING[k].filter(p=>p[0]!=='玩具反斗城'):RING[k], [name, cell] = pool[i % pool.length]; return {row: NAMES.findIndex(n => n.name === name), cell};};
  const SKIP = [[3, 60], [2, 210], [0, 210], ...SM2_SHOPS.filter(s => s.seg).map(s => s.seg)];   // 地编 12-12：加上三家主力店让出的段
  const skipSeg = (k, d) => SKIP.some(([a, b]) => a === k && b === d);
  return {acts: ACTS, fx: FXL, lifts: LIFTS, bayDoor: SM2_BAYDOOR, skipSeg, facade: facadeOf, heights, block, inArea, nameM, rowUV, NR, BRIDGE: SM2_BRIDGE, zones: ZONES, obs: OBS};
}
