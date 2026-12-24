// ---------- 湖里万达广场 室内（生图建模 12-24）：先出布局和数据——一层步行街、三个圆中庭、正门四间两头开门的沿街店 ----------
// 外壳：tripo:wanda（tools/v2/mall_wanda_shell.py）；本地坐标和 docs/会话笔记/商场沿街店尺寸.json 一套，+z 朝北（主门，对仙岳路）、+x 朝西
// 这个文件只放数据；画法、碰撞、按需加载在 mall_core.js。主色正红加橙
// 公开资料只查到：一二层服饰化妆、三层整层餐饮、场内有多个编号中庭（本地宝 2026 春节活动提到 1 号、5 号中庭）。
//   店名照任务书（2011～2022 年资料）；具体楼层、位置、中庭个数和动线都是自排。不画任何真商标图形
// 平面：主门（北广场，宽 24）→ 门厅 → 一号中庭 → 二号中庭（西门通道从这里出去）→ 南北直街 → 三号中庭 → 金街门
//   门厅两侧是朝街开门的沿街店 S03～S06（和外壳招牌一致），背面一条 7 米宽的北横廊接门厅
// 楼层：L1 0、L2 5.5、L3 10.5，屋面 16（外壳高 37，上面两层和屋顶影城以后做）

const ALL = [0, 1, 2], UP = [1, 2];

// ---- 外墙：门面线（地编量的门和沿街店都在这几条线上）往里收 0.3，相邻两条求交点 ----
const WALL = [
  [[-58.6, 143.27], [38.5, 138.03]],     // 0 北
  [[39.36, 137.55], [70.54, 91.46]],     // 1 西北斜面
  [[70.78, 90.46], [50.93, -58.06]],     // 2 西
  [[48.64, -74.1], [35.66, -105.29]],    // 3 西南斜面
  [[34.9, -105.8], [-55.7, -106.49]],    // 4 南
  [[-56.62, -106.09], [-73.68, -87.2]],  // 5 东南斜面
  [[-74.06, -86.25], [-79.93, 123.25]],  // 6 东
  [[-79.55, 124.18], [-59.55, 142.93]],  // 7 东北斜面
];
const IN = WALL.map(([a, b]) => {const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); let nx = -dz / l, nz = dx / l; if (nx * (-10 - a[0]) + nz * (20 - a[1]) < 0) {nx = -nx; nz = -nz;}
  return {p: [a[0] + nx * .3, a[1] + nz * .3], d: [dx / l, dz / l], n: [nx, nz]};});
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const meet = (u, v) => {const w = [v.p[0] - u.p[0], v.p[1] - u.p[1]], t = cross(w, v.d) / cross(u.d, v.d); return [+(u.p[0] + u.d[0] * t).toFixed(3), +(u.p[1] + u.d[1] * t).toFixed(3)];};
const SHELL = IN.map((e, i) => meet(IN[(i + IN.length - 1) % IN.length], e));
const on = (i, q) => {const e = IN[i], t = (q[0] - e.p[0]) * e.d[0] + (q[1] - e.p[1]) * e.d[1]; return [+(e.p[0] + e.d[0] * t).toFixed(3), +(e.p[1] + e.d[1] * t).toFixed(3)];};   // 点投到内墙线上
const zN = x => {const e = IN[0]; return +(e.p[1] + e.d[1] * (x - e.p[0]) / e.d[0]).toFixed(3);};                                                                           // 北内墙在 x 处的 z

// ---- 中庭：圆洞口 ----
const circle = (cx, cz, r, n = 40) => Array.from({length: n}, (_, i) => {const a = i / n * Math.PI * 2; return [+(cx + r * Math.sin(a)).toFixed(2), +(cz + r * Math.cos(a)).toFixed(2)];});
const A1 = circle(-18, 107, 11), A2 = circle(-18, 62, 12), A3 = circle(-18, -45, 11);

// ---- 主街两边的铺位：[z0, z1, 西侧门头 x, 东侧门头 x]，进深 12；+x = 西 ----
const COL = [
  [-92, -83, -10, -26], [-83, -73, -10, -26], [-73, -63, -10, -26],
  [-63, -54, 0, -36], [-54, -45, 0, -36], [-45, -36, 0, -36], [-36, -27, 0, -36],
  [-27, -18, -10, -26], [-18, -9, -10, -26], [-9, 0, -10, -26], [0, 9, -10, -26], [9, 18, -10, -26], [18, 27, -10, -26], [27, 35.5, -10, -26], [35.5, 44, -10, -26],
  [44, 53, 1, -37], [53, 62, 1, -37], [62, 71, null, -37], [71, 80, null, -37],     // 二号中庭西侧 62～76 是西门通道
  [80, 90, -10, -26],
  [90, 98.5, 0, -36], [98.5, 107, 0, -36], [107, 115.5, 0, -36], [115.5, 124, 0, -36],
];
const id = (s, i) => s + String(i + 1).padStart(2, '0');
const SIDE = COL.flatMap(([z0, z1, w, e], i) => [
  ...(w === null ? [] : [{id: id('W', i), rect: [w, w + 12, z0, z1], front: {x: w}, k: ALL}]),
  {id: id('E', i), rect: [e - 12, e, z0, z1], front: {x: e}, k: ALL}]);

// ---- 正门两侧朝街开门的店（用户 12-24「直接走进去」）：门头两条，朝街一条、朝北横廊一条 ----
export const STREET = ['S03', 'S04', 'S05', 'S06'];
const SX = {S03: [-43.12, -36.48], S04: [-35.38, -28.74], S05: [8.3, 15.03], S06: [16.13, 22.85]};
export const STREET_SEG = Object.fromEntries(STREET.map(k => [k, SX[k].map(x => [x, zN(x)])]));
export const STREET_Z = 131;

const door = (i, a, b, name) => ({k: 0, seg: [on(i, a), on(i, b)], to: 'out', name});
const DOORS = [door(0, [-22.4, 141.32], [1.96, 140.01], '主门 · 北广场'), door(2, [69.22, 78.81], [66.65, 59.58], '西门'), door(4, [-16.25, -106.19], [-36.85, -106.35], '金街门')];
// 门槛：走道到门线、再往外十几厘米
const SILL = DOORS.map(({seg: [a, b]}, i) => {const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * .8, (b[0] - a[0]) / L * .8];
  return {id: 'sill' + i, k: [0], poly: [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]]};});

export const DEF = {
  id: 'wanda', name: '湖里万达广场', short: '万达',
  frame: {face: -2.77},
  levels: [{n: 'L1', y: 0, sub: '潮流服饰 · 快餐'}, {n: 'L2', y: 5.5, sub: '亲子 · 家电'}, {n: 'L3', y: 10.5, sub: '餐饮 · 电玩 · KTV'}],
  top: 16, slab: .35, ground: 0,
  shell: {poly: SHELL},
  bbox: {x0: -82, x1: 74, z0: -109, z1: 146},
  // 地形挖洞只挖墙里面：三块矩形 [中心 x, 中心 z, 半宽, 半长, 转角]
  pits: [[-19, 20, 50, 105, 0], [-19, -94, 38, 11, 0], [-15, 132, 40, 6, 0]],
  style: {floor: '#f7ead0', vein: '#fff6e0', vein2: '#ecd4a8', joint: '#dcbd88', wall: '#fbe9cc', wall2: '#f4d8a4', ceil: '#fff0e0', gold: '#e2a84c',
          sign: '#96241f', inlay: '#c8482a', inlayVein: '#e8733c', inlayJoint: '#e2a84c', fascia: '#a8271f', lampRing: '#d99c46', lift: 1.14},
  theme: {key: 'wanda', levels: [0, 1], main: '#d8392f', deep: '#96241f', cream: '#fff0d2', gold: '#e2a84c', ceil: '#fff0cf'},
  voids: [{id: 'V1', poly: A1, k: UP, name: '一号中庭', sky: 'glass'}, {id: 'V2', poly: A2, k: UP, name: '二号中庭', sky: 'glass'}, {id: 'V3', poly: A3, k: UP, name: '三号中庭', sky: 'glass'}],
  atrium: A2,
  public: [
    ...SILL,
    {id: 'street', rect: [-26, -10, -106.5, 124], k: ALL, name: '室内步行街'},
    {id: 'south', rect: [-39, -8, -108, -94], k: ALL, name: '金街门厅'},
    {id: 'a1', rect: [-36, 0, 90, 124], k: ALL, name: '一号中庭'},
    {id: 'a2', rect: [-37, 1, 44, 80], k: ALL, name: '二号中庭'},
    {id: 'a3', rect: [-36, 0, -63, -27], k: ALL, name: '三号中庭'},
    {id: 'west', rect: [1, 72, 62, 76], k: [0], name: '西门通道'},
    {id: 'door', rect: [-24, 4, 124, 146], k: ALL, name: '主门门厅'},
    {id: 'north', rect: [-45, 24, 124, STREET_Z], k: [0], name: '北横廊'},
  ],
  // 两侧大片后场不做内部，走道边上没铺位的地方用实心块封住（mall_core 会把核心筒的边砌成墙）：[x0, x1, z0, z1, 楼层]
  core: [
    [-50, -26, -94, -92, ALL], [-10, 2, -94, -92, ALL], [-50, -39, -105.9, -94, ALL], [-8, 4, -97.2, -94, ALL], [-8, 4, -105.9, -102.8, ALL],     // 金街门厅（中间空一段给南直梯）
    [1, 13, 76, 80, [0]], [1, 13, 62, 80, UP],                                                                                                  // 二号中庭西侧
    [-28.74, -24, 131, 139.5, ALL], [4, 8.3, 131, 132.4, ALL], [4, 8.3, 137.6, 139.2, ALL], [-45, -24, 124, 131, UP], [4, 24, 124, 131, UP],   // 主门门厅两侧
    [12, 30, 112, 124, [0]], [22.85, 30, 124, 138, [0]], [15.03, 16.13, 131, 138, [0]], [-36.48, -35.38, 131, 140, [0]], [-45, -43.12, 131, 140, [0]], [-51, -45, 124, 131, [0]],   // 北横廊两头和沿街店之间
  ].map(([x0, x1, z0, z1, k]) => ({rect: [x0, x1, z0, z1], k, name: '后场'})).concat(
    [{poly: [[13, 56], [65.8, 56], [66.6, 62], [13, 62]], k: [0], name: '后场'}, {poly: [[13, 76], [68.4, 76], [69.1, 82], [13, 82]], k: [0], name: '后场'}]),   // 西门通道两边（跟着斜外墙）
  plots: [
    ...SIDE,
    ...STREET.map(k => ({id: k, rect: [...SX[k], STREET_Z, 146], front: {seg: STREET_SEG[k], also: {z: STREET_Z}}, k: [0]})),
  ],
  // 大店用 merge 并铺位。真名在 mall_names.js 的 wanda 一栏（带备用名）
  shops: {
    'L1:S03': {key: 'manji', in: 1},
    'L1:W09': {key: 'uniqlo', big: 1, in: 1, merge: ['W10']}, 'L1:E09': {key: 'hm', big: 1, in: 1, merge: ['E10']},
    'L1:E22': {key: 'zara', big: 1, in: 1, merge: ['E23']}, 'L1:W13': {key: 'edwin', in: 1}, 'L1:W21': {key: 'starbucks', in: 1},
    'L1:W01': {key: 'mcd', in: 1}, 'L1:E01': {key: 'kfc', in: 1}, 'L1:W03': {key: 'pizzahut', in: 1}, 'L1:W17': {key: 'mannings', in: 1},
    'L2:E09': {key: 'gome', big: 1, in: 1, merge: ['E10']}, 'L2:W04': {key: 'kidscity', big: 1, in: 1, merge: ['W05']},
    'L3:W09': {key: 'dawanjia', big: 1, in: 1, merge: ['W10', 'W11']}, 'L3:E09': {key: 'dagexing', big: 1, in: 1, merge: ['E10', 'E11']},
    'L3:E04': {key: 'guohui', big: 1, in: 1, merge: ['E05']}, 'L3:W06': {key: 'bingzhou', in: 1}, 'L3:W22': {key: 'xinkejia', in: 1},
  },
  // 外壳招牌上是自拟店名的两头开门店
  own: {'L1:S04': ['鹭岛金店', '珠宝'], 'L1:S05': ['咖啡工坊', '咖啡'], 'L1:S06': ['潮流鞋包', '鞋履']},
  ready: [], openLv: ['L1'],     // 一层全开门；二三层先是关着的门头
  fill: [
    ['女装', '男装', '鞋履', '配饰', '美妆', '运动', '甜品', '眼镜'],
    ['童装', '玩具', '家居', '文具', '数码', '书店'],
    ['火锅', '闽南菜', '日料', '烤肉', '茶馆', '面馆'],
  ],
  // 扶梯在一号、三号中庭洞口两边（长 = 层高 × 1.732 + 3.5）
  esc: [107, -45].flatMap((cz, i) => [
    {k: 0, p: [-31.5, cz - 6.5], dir: 'z+', len: 13, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}], name: i ? '三号中庭东' : '一号中庭东'},
    {k: 1, p: [-4.5, cz - 6.5], dir: 'z+', len: 12.2, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}], name: i ? '三号中庭西' : '一号中庭西'}]),
  lifts: [
    {at: [4, 135], face: 'x-', hw: 2.6, cars: [-1.1, 1.1], title: '湖里万达 · 北直梯', note: 'L1 ～ L3 每层停'},
    {at: [-8, -100], face: 'x-', hw: 2.8, cars: [-1.2, 1.2], title: '湖里万达 · 南直梯', note: 'L1 ～ L3 每层停'},
  ],
  doors: [...DOORS, ...STREET.map(k => ({k: 0, seg: STREET_SEG[k], to: 'shop', name: '沿街店 ' + k}))],
  cols: ['V1', 'V2', 'V3'].map(v => ({around: v, off: 1.2, step: 7.5, k: ALL, kind: 'round'})),
  guide: [{at: [-13, 92], k: [0]}, {at: [-18, 30], k: ALL}, {at: [-18, -78], k: [0]}],
};
