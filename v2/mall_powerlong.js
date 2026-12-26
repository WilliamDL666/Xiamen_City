// ---------- 宝龙一城 室内（生图建模 12-24）：南门、沿街鲜芋仙和三层环廊店铺 ----------
// 外壳：tripo:powerlong（tools/v2/mall_powerlong_shell.py）；本地坐标和 v2/data/tripo_landmarks.json 那一座配套，+z 朝南（正门）
//   门和沿街铺位的位置：docs/会话笔记/商场门洞和沿街店尺寸.md（地编）。墙面 x ±56、z ±41，室内外墙往里收 0.3
// 这个文件只放数据；画法、碰撞、按需加载在 mall_core.js。统一风格：湖蓝加金
// 平面：南大门（宽 12.2）→ 门厅 → 南走道 → 中庭（L2、L3 挖洞，屋顶采光）；中庭一圈回廊，回廊外一圈铺位
//   南面 S40～S45 门头朝街（背面到南走道留 1.4 米，给地编做立体橱窗）；样板只开 S43，其余是关着的门头，用户看过再铺开
// 楼层：L1 0、L2 5.5、L3 10.5，屋面 15.5（外壳高 24，上面不做室内）

const ALL = [0, 1, 2], UP = [1, 2];

// 圆角矩形（外墙内侧）：半长 hx、hz，圆角半径 r
const round = (hx, hz, r, n = 6) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], q) => Array.from({length: n + 1}, (_, i) => {
  const a = (q * 90 + i * 90 / n) * Math.PI / 180; return [+(sx * (hx - r) + r * Math.cos(a)).toFixed(2), +(sz * (hz - r) + r * Math.sin(a)).toFixed(2)];}));
// 中庭洞口：两头半圆的长条，中心 (cx, cz)，总长 L、宽 W
const capsule = (cx, cz, L, W, n = 10) => [1, -1].flatMap(s => Array.from({length: n + 1}, (_, i) => {
  const a = (-90 + i * 180 / n) * Math.PI / 180; return [+(cx + s * (L / 2 - W / 2 + Math.cos(a) * W / 2)).toFixed(2), +(cz + s * Math.sin(a) * W / 2).toFixed(2)];}));

// 南面沿街铺位（隔墙落在外面两间店面之间的柱子上）
export const STREET = ['S43'];
const SOUTH = [['S40', -30, -22.5], ['S41', -22.5, -15], ['S42', -15, -7.5], ['S43', 7.5, 15], ['S44', 15, 22.5], ['S45', 22.5, 30]];
export const STREET_SEG = {S43: [[8.05, 40.7], [14.45, 40.7]]};

const box = (id, x0, x1, z0, z1, front, extra = {}) => ({id, rect: [x0, x1, z0, z1], front, k: ALL, ...extra});

export const DEF = {
  id: 'powerlong', name: '宝龙一城', short: '宝龙',
  frame: {face: 0.157},
  levels: [{n: 'L1', y: 0, sub: '潮流服饰 · 甜品'}, {n: 'L2', y: 5.5, sub: '亲子 · 生活'}, {n: 'L3', y: 10.5, sub: '餐饮'}],
  top: 15.5, slab: .35, ground: 0,
  shell: {poly: round(55.7, 40.7, 26.2)},
  bbox: {x0: -57.5, x1: 57.5, z0: -43, z1: 43},
  // 地形挖洞只挖墙里面（不写的话按外包矩形挖，大圆角外面会露出坑）。[中心 x, 中心 z, 半宽, 半长, 转角]
  pits: [[0, 0, 55.5, 14.4, 0], [0, 0, 29.4, 40.5, 0], [0, 0, 47.9, 32.9, 0]],
  style: {floor: '#f7ecd2', vein: '#fff6e0', vein2: '#e6d6ae', joint: '#d8c092', wall: '#fbf0d8', wall2: '#e6dcc0', ceil: '#f6f1e2', gold: '#e2a84c',
          sign: '#1c4d66', inlay: '#2a7f98', inlayVein: '#4aa0b4', inlayJoint: '#d8a65a', fascia: '#1c4d66', lampRing: '#d99c46', lift: 1.14},
  theme: {key: 'powerlong', levels: [0, 1], main: '#1f7f9e', deep: '#1c4d66', cream: '#fff0d2', gold: '#e2a84c', ceil: '#eef3ea'},
  voids: [{id: 'V1', poly: capsule(0, 4, 36, 18), k: UP, name: '中庭', sky: 'glass'}],
  atrium: capsule(0, 4, 36, 18),   // 一楼中庭地面：休息区、快闪台、花树座摆在这里面
  public: [
    {id: 'gal', rect: [-26, 26, -14, 31.3], k: ALL, name: '中庭回廊'},
    {id: 'door', rect: [-6.5, 6.5, 30, 40.7], k: [0], name: '南门厅'},
    {id: 'sills', rect: [-6.09, 6.09, 40, 41.4], k: [0]},
    {id: 'east', rect: [26, 55.7, 2.75, 9.25], k: [0], name: '东门通道'}, {id: 'sille', rect: [55, 56.4, 4, 8], k: [0]},
    {id: 'west', rect: [-55.7, -26, -9.25, -2.75], k: [0], name: '西门通道'}, {id: 'sillw', rect: [-56.4, -55, -8, -4], k: [0]},
    {id: 'north', rect: [-3.5, 3.5, -40.7, -14], k: [0], name: '北门通道'}, {id: 'silln', rect: [-2.34, 2.34, -41.4, -40], k: [0]},
  ],
  plots: [
    ...SOUTH.map(([id, x0, x1]) => STREET.includes(id) ? box(id, x0, x1, 31.3, 40.7, {z: 40.7, also: {z: 31.3}}, {k: [0]}) : box(id, x0, x1, 32.7, 40.7, {z: 40.7}, {k: [0]})),   // 样板店两头开门：街上、中庭回廊
    box('N0', -26, -12, -26, -14, {z: -14}), box('BS', -12, -3.5, -26, -14, {z: -14}, {kind: 'svc', label: '电梯 · 洗手间'}),
    box('N1', 3.5, 15, -26, -14, {z: -14}), box('N2', 15, 26, -26, -14, {z: -14}),
    box('W0', -40, -26, -2.75, 12, {x: -26}), box('W1', -40, -26, 12, 26, {x: -26}),
    box('E0', 26, 40, -14, 2.75, {x: 26}), box('E1', 26, 40, 9.25, 26, {x: 26}),
  ],
  shops: {'L1:S43': {key: 'meetfresh', in: 1}},
  ready: ['meetfresh'],
  // 三层环廊由项目中已有的虚构店铺开设分店，匹配原货品、店员和互动。外街仍照原来的橱窗。
  openOwn: true,
  own: {
    'L1:N0':['清和衣橱','女装'], 'L1:N1':['鹭江皮具','皮具'], 'L1:N2':['海盐视界','眼镜'],
    'L1:W0':['水岸香氛','香氛'], 'L1:W1':['山海咖啡','咖啡'], 'L1:E0':['贝壳衣舍','男装'], 'L1:E1':['云裳花艺','花店'],
    'L2:N0':['暖阳玩具','玩具'], 'L2:N1':['有你好物','文具'], 'L2:N2':['青屿数码','数码'],
    'L2:W0':['琴巢','乐器'], 'L2:W1':['初雪书房','书店'], 'L2:E0':['素白家居','家居'], 'L2:E1':['纸鸢书房','书店'],
    'L3:N0':['微澜餐室','轻食'], 'L3:N1':['潮汐甜品','甜品'], 'L3:N2':['雪松面馆','面馆'],
    'L3:W0':['龙眼烘焙','烘焙'], 'L3:W1':['行舟小馆','中餐'], 'L3:E0':['云间茶饮','茶饮'], 'L3:E1':['珍珠食堂','中餐'],
  },
  tier: {nearMax: 5, other: 10}, plus: 'mall_style_bl',
  styled: {'鲜芋仙': {t: 'taro', k: 'dessert', c: '#6a4a8a', c2: '#3a2a5a', b: 1, m: 1, en: 'TARO DESSERT', label: '芋 圆 甜 品', sub2: 'DESSERT'}},
  openLv: [],
  fill: [
    ['女装', '男装', '鞋履', '配饰', '美妆', '眼镜'],
    ['童装', '玩具', '家居', '文具', '运动', '数码'],
    ['甜品', '茶馆', '面馆', '轻食', '西餐', '日料'],
  ],
  esc: [
    {k: 0, p: [-22.6, -9], dir: 'z+', len: 12, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}], name: '中庭西'},
    {k: 1, p: [22.6, -9], dir: 'z+', len: 11.2, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}], name: '中庭东'},
  ],
  lifts: [{at: [-7.75, -14], face: 'z+', hw: 3.2, cars: [-1.2, 1.2], title: '宝龙一城 · 直梯', note: 'L1 ～ L3 每层停'}],
  doors: [
    {k: 0, seg: [[-6.09, 40.7], [6.09, 40.7]], to: 'out', name: '南门'},
    {k: 0, seg: [[55.7, 8], [55.7, 4]], to: 'out', name: '东门'},
    {k: 0, seg: [[-55.7, -8], [-55.7, -4]], to: 'out', name: '西门'},
    {k: 0, seg: [[2.34, -40.7], [-2.34, -40.7]], to: 'out', name: '北门'},
    ...STREET.map(id => ({k: 0, seg: STREET_SEG[id], to: 'shop', name: '沿街店 ' + id})),   // 只是把外墙敞开，门和玻璃由铺位自己的门头画
  ],
  cols: [{around: 'V1', off: 1.2, step: 7.5, k: ALL, kind: 'round'}],
  guide: [{at: [-5.4, 24], k: [0]}, {at: [0, -11], k: ALL}],
};
