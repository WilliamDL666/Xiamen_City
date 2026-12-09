// ---------- SM 新生活广场（二期）：能走进去的店、蓝楼影城 / 电玩城、红楼美食街、天桥通道（生图建模 2026-12-10，总策划）----------
// 用户：「二期的店也接着做，一二期用之前做的廊桥连在一起，要有烤肉店、火锅店、特色菜店、电玩城、电影院，按真实店铺」
// 店名照 docs/会话笔记/SM店铺清单.md（网上公开资料，多为 2016～2019 年旧文）。真实楼层在游戏里对不上的写在清单里。
// 由 sm2_in.js 调用（坐标 = 圆楼本地，原点 = 圆心，z = w 轴，正门在 +z）：
//   L2（LV[1]）：30° 那段店面让出来做天桥通道，一直通到圆楼外墙（外观模型开了门洞），接 v2/sm_bridge_in.js
//   L3（LV[2]）：210° 那段 → 往 −x 的通道进红楼「美食街」（不念·山海肴、宫绣、二爷饕锅、陶陶居、西贝能进，另 6 家门面）；
//                330° 那段 → 玻璃连廊进蓝楼：万达影城（售票台、爆米花柜台、海报墙、检票口、阶梯影厅）+ 电玩城
//   L4（LV[3]）：60° 那段 → 新陶乡火锅
// 接口：buildSm2More(H) → {skipSeg(k, deg), facade(k, i), heights(x, z), block(x, z, yr), inArea(x, z), nameM, BRIDGE}

// 能走进去的店
export const SM2_SHOPS = [
  {id: 's2_buniam', name: '不念·山海肴', en: '闽菜 · 海鲜', kind: 'seafood', col: ['#14485f', '#f3e3b5']},
  {id: 's2_gongxiu', name: '宫绣', en: '韩国料理 · 烤肉', kind: 'bbq', col: ['#2a2a2a', '#f0c674']},
  {id: 's2_erye', name: '二爷饕锅', en: '火锅', kind: 'hotpot', col: ['#9b1b1b', '#ffe2a8']},
  {id: 's2_taotaoju', name: '陶陶居', en: '粤式茶楼 · 点心', kind: 'tea', col: ['#5a1f17', '#f1cf8a']},
  {id: 's2_xibei', name: '西贝莜面村', en: '西北菜 · I ♥ 莜', kind: 'nw', col: ['#c8102e', '#ffffff']},
  {id: 's2_xintaoxiang', name: '新陶乡', en: '火锅', kind: 'hotpot', col: ['#7a2a14', '#ffd27a']},
  {id: 's2_wanda', name: '万达影城', en: 'WANDA CINEMAS', kind: 'cinema', col: ['#b3122e', '#ffffff']},
  {id: 's2_arcade', name: '电玩城', en: 'GAME CENTER', kind: 'arcade', col: ['#2a1450', '#7ef9ff']},
];
// 圆楼各层门面（只做门面，[店名, 店内图格子]）；红楼美食街门面
const RING = [
  [['POLO RALPH LAUREN', 7], ['TOMMY HILFIGER', 7], ['PANDORA', 8], ['SEPHORA 丝芙兰', 13], ['Apple', 12], ['星巴克', 6], ['纪梵希', 13]],
  [['ZARA', 7], ['Bershka', 7], ['Stradivarius', 7], ['ZARA HOME', 9], ['MUJI 无印良品', 9], ['玩具反斗城', 0], ['香港传奇', 2]],
  [['CoCoNiNi', 14], ['苏喱士国际咖喱馆', 14], ['禾绿回转寿司', 14], ['L.F.V 火山情', 14], ['晶汤匙泰式主题餐厅', 14], ['盡膳口福跷脚牛肉', 14]],
  [['川也·灵感川菜', 14], ['古山烧鸟居酒屋', 14], ['花潮料理艺食馆', 14], ['奶茶', 11], ['面包', 2], ['甜品', 1], ['咖啡', 6]],
];
const RED_FACADE = [['搭饍', 14], ['宴遇', 14], ['湖碟轩', 14], ['珍珍珍拉面', 14], ['大丰收李家', 14], ['王品牛排', 14]];

// 平面（圆楼本地）
const RED = {x0: -163, x1: -33, z0: -39, z1: -5}, BLUE = {x0: 46, x1: 104, z0: -71, z1: -13};
const RC = {x0: -156, x1: -11.5, z0: -12, z1: -6};                 // 红楼 L3 通道
const LOBBY = {x0: 46.2, x1: 73, z0: -40, z1: -14}, ARC = {x0: 46.2, x1: 73, z0: -70.5, z1: -40.6}, AUD = {x0: 76, x1: 103.5, z0: -56, z1: -20}, GATE = {x0: 72.5, x1: 76.6, z0: -24, z1: -20.4};
export const SM2_BRIDGE = {deg: 30, k: 1, hw: 2.35, door: [38 * Math.cos(Math.PI / 6), 38 * Math.sin(Math.PI / 6)]};   // L2 天桥门（圆楼本地），通道沿 30° 方向

export function buildSm2More(H) {
  const {T, cv, ctex, put, box, quad, cyl, ico, MS, LV, ceilY, FONT, AP, U, DEC} = H;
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
  const zone = (F, u0, u1, v0, v1, y) => ZONES.push({F, u0, u1, v0, v1, y: typeof y === 'function' ? y : () => y});
  const zoneXZ = (x0, x1, z0, z1, y) => zone(XZ, z0, z1, x0, x1, typeof y === 'function' ? (u, v) => y(v, u) : y);
  const obs = (F, u0, u1, v0, v1, y) => OBS.push({F, u0, u1, v0, v1, y});
  const obsXZ = (x0, x1, z0, z1, y) => obs(XZ, z0, z1, x0, x1, y);
  const inZ = (Z, x, z) => {const [u, v] = UVof(Z.F, x, z); return u >= Z.u0 && u <= Z.u1 && v >= Z.v0 && v <= Z.v1 ? [u, v] : null;};
  function heights(x, z) {const out = []; for (const Z of ZONES) {const q = inZ(Z, x, z); if (q) out.push(Z.y(q[0], q[1]));} return out;}
  function block(x, z, yr) {let hit = false; for (const Z of ZONES) {const q = inZ(Z, x, z); if (q && Math.abs(yr - Z.y(q[0], q[1])) < 1.3) {hit = true; break;}} if (!hit) return null;
    for (const O of OBS) {if (Math.abs(yr - O.y) > 1.6) continue; const [u, v] = UVof(O.F, x, z); if (u > O.u0 && u < O.u1 && v > O.v0 && v < O.v1) return true;} return false;}
  const inR = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  const FB = Fr(AP * U[11][0], AP * U[11][1], U[11][0], U[11][1]);   // 330° 连廊（去蓝楼）
  const inArea = (x, z) => inR(RED, x, z) || inR(BLUE, x, z) || (() => {const [u, v] = UVof(FB, x, z); return Math.abs(u) < 3.4 && v > 0 && v < 38;})();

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
    else {fbox(F, vcM, u, y, v, .12, .72, .12, '#3a3a3a'); fbox(F, vcM, u, y + .72, v, w, .05, d, c);}
    const sx = o.round ? o.round + .35 : w / 2 - .3, n = o.round ? 4 : 2;
    if (o.round) for (let i = 0; i < 4; i++) {const a = i * Math.PI / 2 + .4; fbox(F, vcM, u + Math.cos(a) * (o.round + .3), y, v + Math.sin(a) * (o.round + .3), .42, .45, .42, o.cc || '#6b4a32');}
    else for (const s of [-1, 1]) for (let j = 0; j < n; j++) fbox(F, vcM, u - sx + j * 2 * sx / Math.max(1, n - 1) * (n > 1 ? 1 : 0), y, v + s * (d / 2 + .3), .42, .45, .42, o.cc || '#6b4a32');
    const R = o.round ? o.round + .55 : Math.max(w, 1.2) / 2 + .1, D2 = o.round ? R : d / 2 + .55;
    obs(F, u - R, u + R, v - D2, v + D2, y);};

  // ---- 一间能走进去的店：门面（玻璃 + 门洞 + 招牌）、墙、地、吊顶、店里按业态布置 ----
  // F：原点在店面中点、n 往店里；W 开间、D 进深；y0 地面、yc 吊顶
  function room(S, F, W, D, y0, yc, o = {}) {const hw = W / 2, dw = o.dw || 1.1, yg = yc - (o.hd || 1.0);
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
      for (const u of [-hw / 2, hw / 2]) for (let v = 2.6; v < D - 2.2; v += 2.6) {table(F, u, v, y0, {w: 1.2, d: .9, c: '#2b2b2b', cc: '#8a6a48'});
        fcyl(F, vcM, u, y0 + .775, v, .3, .3, .02, 20, '#55575a'); fcyl(F, vcM, u, y0 + .79, v, .24, .24, .015, 20, '#1a1a1a'); for (let i = -2; i <= 2; i++) fbox(F, steelM, u + i * .09, y0 + .8, v, .02, .01, .44);
        fcyl(F, steelM, u, y0 + 1.75, v, .32, .12, .22, 16); fcyl(F, steelM, u, y0 + 1.97, v, .12, .12, yc - y0 - 1.97, 12);}   // 排烟罩 + 排烟管
      fbox(F, vcM, 0, y0, D - .9, 3, 1.05, .7, '#3a2a1e'); fbox(F, vcM, 0, y0 + 1.05, D - .9, 3.1, .05, .8, '#c9a46a'); obs(F, -1.7, 1.7, D - 1.4, D, y0);
      fquad(F, glowM, [[-1.6, y0 + 1.9, D - .03], [1.6, y0 + 1.9, D - .03], [1.6, y0 + 2.7, D - .03], [-1.6, y0 + 2.7, D - .03]], undefined, '#f4d9a0');}
    else if (k === 'hotpot') {   // 火锅：桌上锅（红汤白汤）、旁边调料台、红灯笼
      for (const u of [-hw / 2 + .3, hw / 2 + .3]) for (let v = 2.4; v < D - 1.6; v += 2.5) {table(F, u, v, y0, {w: 1.3, d: .9, c: '#e9e4dc', cc: '#7a2a20'});
        fcyl(F, steelM, u, y0 + .77, v, .3, .27, .16, 20); fcyl(F, vcM, u - .1, y0 + .93, v, .2, .2, .005, 16, '#c3301c'); fcyl(F, vcM, u + .13, y0 + .931, v, .12, .12, .005, 12, '#f2ead8');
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

  // ================= L4：新陶乡（60° 那段）=================
  {const j = 2, F = Fr(AP * U[j][0], AP * U[j][1], U[j][0], U[j][1]); room(SM2_SHOPS[5], F, 8.8, 11, L4, ceilY(3), {dw: 1.2});}

  // ================= L2：天桥通道（30° 那段，到外墙门洞）=================
  {const j = 1, F = Fr(AP * U[j][0], AP * U[j][1], U[j][0], U[j][1]), hw = SM2_BRIDGE.hw, v1 = Math.sqrt(38 * 38 - hw * hw) - AP, yc = 9.0;
    zone(F, -hw + .05, hw - .05, -.2, v1 + .6, L2);
    fflat(F, floorM, -hw, hw, -.2, v1 + .2, L2 + .002); fquad(F, ceilM, [[-hw, yc, 0], [hw, yc, 0], [hw, yc, v1], [-hw, yc, v1]], [[0, 0], [2, 0], [2, 9], [0, 9]]);
    for (const s of [-1, 1]) {fwall(F, whiteM, s * hw, 0, s * hw, v1 + .3, L2, yc); fbox(F, coveM, s * (hw - .4), yc - .03, v1 / 2, .08, .02, v1 - 1);}
    const L = 2 * 17 * Math.sin(Math.PI / 12); for (const s of [-1, 1]) fwall(F, whiteM, s * hw, 0, s * L / 2, 0, L2, ceilY(1)); fquad(F, whiteM, [[-hw, yc, 0], [hw, yc, 0], [hw, ceilY(1), 0], [-hw, ceilY(1), 0]]);
    const [c, g] = cv(512, 128); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 46px ${FONT}`; g.fillText('天桥 → SM城市广场', 256, 52); g.font = `24px ${FONT}`; g.fillText('一期 · 沃尔玛 · 地铁乌石浦站', 256, 100);
    const t = ctex(c, false), bm = MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55}); const [cx, cz] = P(F, 0, .3); panel(bm, cx, cz, -F.nx, -F.nz, 3.6, yc - .8, yc - .1);}

  // ================= L3：红楼美食街（210° 那段往 −x）=================
  {const y = L3, yc = YC3;
    zoneXZ(RC.x0 + .3, RC.x1, RC.z0 + .3, RC.z1 - .3, y);
    quad(floorM, [[RC.x0, y + .002, RC.z0], [RC.x1, y + .002, RC.z0], [RC.x1, y + .002, RC.z1], [RC.x0, y + .002, RC.z1]], [[RC.x0 / 3.2, RC.z0 / 3.2], [RC.x1 / 3.2, RC.z0 / 3.2], [RC.x1 / 3.2, RC.z1 / 3.2], [RC.x0 / 3.2, RC.z1 / 3.2]]); quad(ceilM, [[RC.x0, yc, RC.z0], [RC.x1, yc, RC.z0], [RC.x1, yc, RC.z1], [RC.x0, yc, RC.z1]], [[0, 0], [60, 0], [60, 2.5], [0, 2.5]]);
    const wz = (z, x0, x1, m = whiteM, y1 = yc) => quad(m, [[x0, y, z], [x1, y, z], [x1, y1, z], [x0, y1, z]], [[x0 / 6, 0], [x1 / 6, 0], [x1 / 6, y1 / 6 - y / 6], [x0 / 6, y1 / 6 - y / 6]]);
    wz(RC.z1, -37.5, -15.5); wz(RC.z0, -38, -12);                                                   // 圆楼里那段两边白墙
    quad(whiteM, [[-16.42, y, -4.4], [-15.5, y, -6], [-15.5, ceilY(2), -6], [-16.42, ceilY(2), -4.4]]);   // 210° 那段剩下的一小截
    quad(whiteM, [[-15.5, yc, -6], [-12, yc, -12], [-12, ceilY(2), -12], [-15.5, ceilY(2), -6]]);         // 通道口上方
    wz(RC.z1, RC.x0, -37.5, whiteM, y + 1.0); wz(RC.z1, RC.x0, -37.5, glassM);                          // 北边：矮墙 + 玻璃（看得见外面）
    for (let x = -40; x > RC.x0; x -= 4) box(frameM, x, y, RC.z1 - .05, .08, yc - y, .08);
    quad(whiteM, [[RC.x0, y, RC.z0], [RC.x0, y, RC.z1], [RC.x0, yc, RC.z1], [RC.x0, yc, RC.z0]]);        // 尽端墙
    for (let x = RC.x1 - 4; x > RC.x0; x -= 3) box(coveM, x, yc - .02, (RC.z0 + RC.z1) / 2, 1.6, .02, .14);
    for (const x of [-60, -100, -140]) {DEC.push({x, z: -7.2, r: .7, k: 2}); cyl(vcM, x, y, -7.2, .45, .35, .6, 10, '#f2f2f0'); ico(vcM, x, y + 1.3, -7.2, .7, '#3f8f4a', 1); obsXZ(x - .8, x + .8, -8, -6.4, y);}
    // 南边一排店：能进的 12 米、门面 10 米
    const SEQ = [['s2_buniam', 12], ['搭饍', 10], ['s2_gongxiu', 12], ['宴遇', 10], ['s2_erye', 12], ['湖碟轩', 10], ['s2_taotaoju', 12], ['珍珍珍拉面', 10], ['s2_xibei', 12], ['大丰收李家', 10], ['王品牛排', 8]];
    let x = -38; for (const [id, W] of SEQ) {const cx = x - W / 2, F = Fr(cx, RC.z0, 0, -1), S = SM2_SHOPS.find(s => s.id === id);
      if (S) room(S, F, W, 12, y, yc, {dw: 1.4}); else facade(F, W, y, yc, id, (RED_FACADE.find(r => r[0] === id) || [0, 14])[1]);
      box(whiteM, x, y, RC.z0 + .05, .4, yc - y, .3); x -= W;}
    wz(RC.z0, RC.x0, x);
    {const [c, g] = cv(512, 128); g.fillStyle = '#b23a3c'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 44px ${FONT}`; g.fillText('红宝石 · 美食街', 256, 52); g.font = `22px ${FONT}`; g.fillText('烤肉 · 火锅 · 闽菜海鲜 · 茶楼', 256, 100);
      const t = ctex(c, false), bm = MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55}); panel(bm, -20, -9, 1, 0, 3.6, yc - .75, yc - .08); panel(bm, -20.02, -9, -1, 0, 3.6, yc - .75, yc - .08);}}

  // ================= L3：去蓝楼的玻璃连廊（330° 那段）=================
  {const F = FB, y = L3, yc = YC3, hw = 2.4, vb = (BLUE.x0 - F.ox) / F.nx, vw = Math.sqrt(38 * 38 - hw * hw) - AP;
    zone(F, -hw + .05, hw - .05, -.2, vb + 1.5, y);
    fflat(F, floorM, -hw, hw, -.2, vb + .3, y + .002); fquad(F, ceilM, [[-hw, yc, 0], [hw, yc, 0], [hw, yc, vb + .3], [-hw, yc, vb + .3]], [[0, 0], [2, 0], [2, 15], [0, 15]]);
    for (const s of [-1, 1]) {fwall(F, whiteM, s * hw, 0, s * hw, vw, y, yc); fwall(F, whiteM, s * hw, vw, s * hw, vb, y, y + .9); fwall(F, glassM, s * hw, vw, s * hw, vb, y + .9, yc);
      for (let v = vw; v < vb; v += 2.5) fbox(F, frameM, s * hw, y, v, .08, yc - y, .08); fbox(F, coveM, s * (hw - .4), yc - .03, vb / 2, .08, .02, vb - 1);}
    const L = 2 * 17 * Math.sin(Math.PI / 12); for (const s of [-1, 1]) fwall(F, whiteM, s * hw, 0, s * L / 2, 0, y, ceilY(2)); fquad(F, whiteM, [[-hw, yc, 0], [hw, yc, 0], [hw, ceilY(2), 0], [-hw, ceilY(2), 0]]);
    const [cx, cz] = P(F, 0, .3), r = NAMES.findIndex(n => n.name === '万达影城'); panel(nameM, cx, cz, -F.nx, -F.nz, 3.6, yc - .75, yc - .08, rowUV(r));}

  // ================= 蓝楼 L3：万达影城大堂 + 影厅 + 电玩城 =================
  {const y = L3, ycL = y + 5.2;
    const fl = (r, m, yy, c) => quad(m, [[r.x0, yy, r.z0], [r.x1, yy, r.z0], [r.x1, yy, r.z1], [r.x0, yy, r.z1]], [[r.x0 / 3.2, r.z0 / 3.2], [r.x1 / 3.2, r.z0 / 3.2], [r.x1 / 3.2, r.z1 / 3.2], [r.x0 / 3.2, r.z1 / 3.2]], c);
    const wx = (x, z0, z1, y0, y1, m = whiteM, c) => quad(m, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [[z0 / 6, y0 / 6], [z1 / 6, y0 / 6], [z1 / 6, y1 / 6], [z0 / 6, y1 / 6]], c);
    const wz = (z, x0, x1, y0, y1, m = whiteM, c) => quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[x0 / 6, y0 / 6], [x1 / 6, y0 / 6], [x1 / 6, y1 / 6], [x0 / 6, y1 / 6]], c);
    // 大堂
    const Lb = LOBBY; zoneXZ(Lb.x0 + .3, Lb.x1 - .3, Lb.z0 + .3, Lb.z1 - .3, y); fl(Lb, floorM, y + .002); fl(Lb, ceilM, ycL);
    const zl = FB.oz + (BLUE.x0 - FB.ox) / FB.nx * FB.nz;   // 连廊进大堂的位置（z）
    wx(Lb.x0, Lb.z0, zl - 2.4, y, ycL); wx(Lb.x0, zl + 2.4, Lb.z1, y, ycL); wx(Lb.x0, zl - 2.4, zl + 2.4, YC3, ycL);
    wz(Lb.z1, Lb.x0, Lb.x1, y, ycL); wx(Lb.x1, Lb.z0, GATE.z0, y, ycL); wx(Lb.x1, GATE.z1, Lb.z1, y, ycL); wx(Lb.x1, GATE.z0, GATE.z1, y + 3.2, ycL);
    wz(Lb.z0, Lb.x0, 52, y, ycL); wz(Lb.z0, 64, Lb.x1, y, ycL); wz(Lb.z0, 52, 64, y + 3.4, ycL);
    for (let x = Lb.x0 + 3; x < Lb.x1; x += 4) box(coveM, x, ycL - .02, (Lb.z0 + Lb.z1) / 2, .14, .02, Lb.z1 - Lb.z0 - 3);
    // 售票台（北墙前）+ 排片屏 + 万达招牌
    box(vcM, 57, y, Lb.z1 - 1.6, 10, 1.05, .8, 0, '#b3122e'); box(vcM, 57, y + 1.05, Lb.z1 - 1.6, 10.2, .06, .9, 0, '#f2f2f2'); obsXZ(51.6, 62.4, Lb.z1 - 2.2, Lb.z1, y);
    for (const x of [53, 57, 61]) {box(vcM, x, y + 1.11, Lb.z1 - 1.5, .5, .32, .04, 0, '#222'); box(vcM, x, y, Lb.z1 - .7, .5, 1.3, .5, 0, '#333');}
    panel(boardM, 57, Lb.z1 - .05, 0, -1, 4.4, y + 1.7, y + 3.9);
    {const r = NAMES.findIndex(n => n.name === '万达影城'); panel(nameM, 57, Lb.z1 - .06, 0, -1, 8, y + 4.05, y + 5.0, rowUV(r, .1, .9));}
    // 爆米花柜台
    box(vcM, 68.5, y, Lb.z1 - 1.6, 7, 1.05, .8, 0, '#2a2a2a'); box(vcM, 68.5, y + 1.05, Lb.z1 - 1.6, 7.2, .06, .9, 0, '#ffcf4a'); obsXZ(64.8, 72.6, Lb.z1 - 2.2, Lb.z1, y);
    box(glassM, 66.4, y + 1.11, Lb.z1 - 1.6, .9, .9, .6); for (let i = 0; i < 14; i++) ico(vcM, 66.05 + (i % 5) * .17, y + 1.2 + Math.floor(i / 5) * .12, Lb.z1 - 1.6 + (i % 3 - 1) * .12, .07, '#ffe9a6');
    for (let i = 0; i < 4; i++) {cyl(vcM, 68 + i * .6, y + 1.11, Lb.z1 - 1.55, .12, .09, .3, 10, i % 2 ? '#c8102e' : '#f2f2f2'); ico(vcM, 68 + i * .6, y + 1.43, Lb.z1 - 1.55, .1, '#ffe9a6');}
    panel(menuM, 69, Lb.z1 - .05, 0, -1, 4.2, y + 2.2, y + 4.3);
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
    {const r = NAMES.findIndex(n => n.name === '电玩城'); panel(nameM, 58, Lb.z0 + .06, 0, 1, 8, y + 3.45, y + 4.4, rowUV(r, .12, .88));}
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

  // 圆楼门面：k 层第 i 间（按出现顺序）
  const facadeOf = (k, i) => {const pool = RING[k], [name, cell] = pool[i % pool.length]; return {row: NAMES.findIndex(n => n.name === name), cell};};
  const SKIP = [[3, 60], [1, 30], [2, 210], [2, 330]];
  const skipSeg = (k, d) => SKIP.some(([a, b]) => a === k && b === d);
  return {skipSeg, facade: facadeOf, heights, block, inArea, nameM, rowUV, NR, BRIDGE: SM2_BRIDGE, zones: ZONES, obs: OBS};
}
