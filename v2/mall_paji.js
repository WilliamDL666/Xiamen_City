// ---------- 磐基中心（磐基名品中心）室内（生图建模 12-23，任务书 docs/任务书_1223_新增四座商场.md 第 1 座，样板）----------
// 外壳：assets/tripo/out/paji.glb（tripo_lm.js 摆在 2585, -4666，face -0.1745；原点 = 底面中心，正门朝本地 +z）
//   裙房 x ±60、z −40.3～前弧，高 20 米；前面是一道外凸的长弧墙（圆心本地 (0, −95.3)，半径 129.4），中间是正门
//   右后角（x 29.6～59.4、z −39.7～−8.8）是塔楼（写字楼）落地的核心筒，商场不占
//   磐基希尔顿是商场南偏东约 100 米的独立楼（Codex，kempinski_*.js，中心世界 (2642.7, −4579.6) ≈ 本地 (72, 75)）：L1 东侧门出去沿室外步道走过去
// 这个文件只放数据：楼层、公共走道、铺位、中庭、扶梯、直梯、下沉花园；画法、碰撞、按需加载全在 mall_core.js
// 平面：全部按前弧的同心圆排——前排铺位（贴着弧墙）、弧形长廊、内排铺位、弧形大中庭（B1 到 L4 通高，B1 是中庭活动区）、后廊、后排大店
//   坐标：sec = [内半径, 外半径, 起角, 止角]（角度从 +z 往 +x 量，圆心 pc），rect = [x0, x1, z0, z1]
// 楼层：B1 −5.6、L1 0、L2 5、L3 10、L4 15，屋面 20（外壳裙房顶 19.8～20）
// 下沉花园：东墙外 x 59.4～98、z −12～26，地面和 B1 一样高；B1 的弧形长廊一直通到东墙的玻璃门，走出去就是花园；东头一道大台阶上到街面

const ALL = [0, 1, 2, 3, 4];
export const DEF = {
  id: 'paji', name: '磐基中心', short: '磐基',
  pc: [0, -95.3],                                  // 前弧圆心
  levels: [{n: 'B1', y: -5.6, sub: '精品超市 · 下沉花园'}, {n: 'L1', y: 0, sub: '腕表珠宝 · 名品'}, {n: 'L2', y: 5, sub: '服装 · 好物'}, {n: 'L3', y: 10, sub: '书店 · 餐饮'}, {n: 'L4', y: 15, sub: '影城 · 餐饮'}],
  top: 19.8, slab: .35, ground: 1,                 // ground：街面那一层的序号（L1）
  // 外墙内侧：后墙 z −39.7、两侧 x ±59.4、前弧半径 129
  shell: {x0: -59.4, x1: 59.4, z0: -39.7, arcR: 129},
  bbox: {x0: -60.5, x1: 60.5, z0: -41, z1: 41},   // 外壳包围盒（含前面雨棚、树），里面不认城市楼块的碰撞
  core: [{rect: [29.6, 59.4, -39.7, -8.8], k: ALL, name: '写字楼核心筒'}],   // 不属于商场的实心块（塔楼落地）
  // 中庭：B1 到 L4 通高（L1～L4 楼板挖洞），两头圆角；B1 是中庭地面
  voids: [{sec: [85, 99, -12, 12], cap: true, k: [1, 2, 3, 4]}],
  skylight: {sec: [83, 101, -14, 14]},
  // 公共走道（能走的地方）
  public: [
    {id: 'prom', sec: [112, 120.5, -31, 31], k: ALL, name: '弧形长廊', deco: {band: .7, medal: [0, -19.5, 19.5], cove: 1.6}},   // 地面中线拼花带、和横廊交口的圆形拼花、吊顶两条灯槽
    {id: 'gal', sec: [79, 105, -21, 22], k: ALL, name: '中庭回廊'},
    {id: 'back', sec: [71, 79, -36, 24], k: ALL, name: '后廊', clip: [{x1: 29.6}]},
    {id: 'cC', sec: [104, 113, -3, 3], k: ALL},
    {id: 'cW', sec: [104, 113, -21, -17.5], k: ALL},
    {id: 'cE', sec: [104, 113, 17.5, 22], k: ALL},
    {id: 'west', rect: [-47, -41, -39.7, 20], k: ALL, name: '西廊', clip: [{disk: 112.5}]},
    {id: 'door', sec: [120, 130, -3.2, 3.2], k: [1], name: '正门门厅'},
    {id: 'doorW', sec: [120, 130, -24, -18.5], k: [1], name: '西侧门门厅'},          // 侧门门厅占前排一整格（L1 的 F1、F8 不做铺）
    {id: 'doorE', sec: [120, 130, 18.5, 24], k: [1], name: '东侧门门厅（往磐基希尔顿）'},
  ],
  // 铺位：shape 之后按 clip 裁（shell 总会裁），front = 朝走道那条边（r 某半径的弧、a 某角度的径向边、x/z 某值的直边）
  plots: [
    // 前排（贴弧墙）
    ...[[-31, -24], [-24, -18.5], [-18.5, -13], [-13, -8], [-8, -3.2], [3.2, 8], [8, 13], [13, 18.5], [18.5, 24], [24, 31]].map(([a0, a1], i) => ({id: 'F' + i, sec: [120.5, 130, a0, a1], front: {r: 120.5}, k: i === 1 || i === 8 ? [0, 2, 3, 4] : ALL})),
    {id: 'FC', sec: [120.5, 130, -3.2, 3.2], front: {r: 120.5}, k: [0, 2, 3, 4]},   // 正门上面几层是铺
    // 内排（长廊和中庭回廊之间）
    {id: 'I0', sec: [105, 112, -17.5, -10.2], front: {r: 112}, k: ALL}, {id: 'I1', sec: [105, 112, -10.2, -3], front: {r: 112}, k: ALL},
    {id: 'I2', sec: [105, 112, 3, 10.2], front: {r: 112}, k: ALL}, {id: 'I3', sec: [105, 112, 10.2, 17.5], front: {r: 112}, k: ALL},
    // 西岛（西廊和中庭回廊之间）、东岛（回廊东边，塔楼前面那一小块，按角度分两间）
    {id: 'WI0', sec: [79, 95.5, -40, -21], front: {a: -21}, clip: [{x0: -41}], k: ALL}, {id: 'WI1', sec: [95.5, 112, -40, -21], front: {a: -21}, clip: [{x0: -41}], k: ALL},
    {id: 'EI0', sec: [79, 112, 22, 28.5], front: {a: 22}, clip: [{z0: -8.8}], k: ALL}, {id: 'EI1', sec: [79, 112, 28.5, 45], front: {r: 112}, clip: [{z0: -8.8}], k: ALL},
    // 西排（贴西墙，朝西廊）
    ...[[-39.7, -30.5], [-30.5, -21.5], [-21.5, -12.5], [-12.5, -3.5], [-3.5, 20]].map(([z0, z1], i) => ({id: 'W' + i, rect: [-59.4, -47, z0, z1], front: {x: -47}, clip: [{disk: 112}], k: ALL})),
    // 后排大店（朝后廊），中间一格是电梯厅和洗手间
    {id: 'BW', sec: [40, 71, -36, -14], front: {r: 71}, clip: [{x0: -41}], k: ALL}, {id: 'BM', sec: [40, 71, -14, -2.6], front: {r: 71}, k: ALL},
    {id: 'BS', sec: [40, 71, -2.6, 2.6], front: {r: 71}, k: ALL, kind: 'svc', label: '电梯 · 洗手间'},
    {id: 'BN', sec: [40, 71, 2.6, 14], front: {r: 71}, k: ALL}, {id: 'BE', sec: [40, 71, 14, 30], front: {r: 71}, clip: [{x1: 29.6}], k: ALL},
  ],
  // 铺位 → 店（mall_names.js 的键）；没写的按 fill 给业态名。big：大店；in：能进的店；其余只做门头和橱窗
  shops: {
    'B1:BW': {key: 'market', big: 1, merge: ['BM']}, 'B1:BN': {key: 'tims', in: 1}, 'B1:I1': {key: 'basao'}, 'B1:I2': {key: 'chali'}, 'B1:F4': {key: 'juicy'},
    // 第二次交的样板段（L1 中庭南边那条主走廊）：腕表珠宝（I0+I1）、喜茶（I2）、Coach（F3），三家能走进去
    'L1:I0': {key: 'watch', big: 1, merge: ['I1']}, 'L1:I2': {key: 'heytea', in: 1}, 'L1:F3': {key: 'coach', in: 1},
    'L1:BW': {key: 'ea', big: 1, merge: ['BM']}, 'L1:F5': {key: 'mk'}, 'L1:F6': {key: 'tb'},
    'L2:BN': {key: 'cos', in: 1, merge: ['BE']}, 'L2:I1': {key: 'youni', in: 1}, 'L2:I2': {key: 'qiwu', in: 1},
    'L3:BW': {key: 'books', big: 1, merge: ['BM']}, 'L3:WI0': {key: 'maolu', in: 1}, 'L3:EI0': {key: 'coco', in: 1}, 'L3:I2': {key: 'qinchao', in: 1}, 'L3:WI1': {key: 'dqxy'},
    'L4:BW': {key: 'cinema', big: 1, merge: ['BM', 'BN', 'BE']}, 'L4:WI0': {key: 'xlb', in: 1}, 'L4:EI0': {key: 'gml', in: 1}, 'L4:WI1': {key: 'xinye'},
  },
  ready: ['watch', 'heytea', 'coach'], midDoor: ['COS'], tier: {nearMax: 5, other: 12}, plus: 'mall_style_b1', theme: {key: 'paji', levels: [0, 1, 2, 3], main: '#7a1f38', deep: '#4b1424', cream: '#fbe7c6', gold: '#e2a84c', ceil: '#f3d9a8'},   // theme：走廊按 SM / 万象城样板（导览牌、长椅花箱、金柱、店招底板）
  style: {floor: '#f9e4bd', vein: '#fff4da', vein2: '#ebd0a2', joint: '#e3bf88', wall: '#f7e8c9', wall2: '#e9d0a4', ceil: '#fbebcc', gold: '#e0a94f', sign: '#5a1830', inlay: '#7a2a3e', inlayVein: '#a4505f', inlayJoint: '#d8a65a', fascia: '#5a1c30', lampRing: '#d99c46', lift: 1.14},
  styled: {'喜茶': 'tea', 'Coach': 'bag', '银杏服饰': 'wear',
    // L1 其余的店：t 业态、c 主色、c2 地毯色、b 后墙式样、m 中间摆法（mall_style.js）
    '松风美妆': {t: 'beauty', c: '#2f6a5a', c2: '#1f4a40', b: 2, m: 0, en: 'PINE BEAUTY'}, '海风护肤': {t: 'beauty', c: '#2b6a8a', c2: '#254866', b: 0, m: 0, en: 'SEA BREEZE', nv: 1},
    '月影美妆': {t: 'beauty', c: '#8250b0', c2: '#b03a70', b: 1, m: 1, en: 'MOONLIGHT'}, '乌龙美妆': {t: 'beauty', c: '#8a5a22', c2: '#5a3a2a', b: 0, m: 2, en: 'OOLONG PARFUM'},
    '蒲草护肤': {t: 'beauty', c: '#5d7a3a', c2: '#37522a', b: 2, m: 0, en: 'CATTAIL CARE', nv: 1}, '星河生活馆': {t: 'home', c: '#223a6a', c2: '#2f7d73', b: 0, m: 1, en: 'GALAXY LIVING'},
    '方寸生活馆': {t: 'home', c: '#b4562e', c2: '#6a3a2a', b: 2, m: 2, en: 'SQUARE LIVING'}, '沙坡珠宝': {t: 'jewel', c: '#8a2440', c2: '#4a1a28', b: 1, m: 0, en: 'SHAPO JEWELRY', lift: .07},
    '腕表珠宝': {t: 'jewel', c: '#2a5a9a', c2: '#1f4578', b: 0, m: 0, en: 'WATCH & JEWEL', watch: 1}, '南风珠宝': {t: 'jewel', c: '#1f5a52', c2: '#123c36', b: 2, m: 1, en: 'SOUTH WIND'},
    '北辰视界': {t: 'glasses', c: '#2a3a7a', c2: '#1f2a55', b: 0, m: 0, en: 'POLARIS OPTIC'}, '渡口眼镜': {t: 'glasses', c: '#2f6a7a', c2: '#5a3a2a', b: 2, m: 2, en: 'FERRY OPTIC'},
    'Michael Kors': {t: 'bag', c: '#b8935a', c2: '#3a2a22', b: 1, m: 1, en: 'NEW YORK'}, '秋水包铺': {t: 'shoe', c: '#7a4a2a', c2: '#4a3020', b: 0, m: 0, en: 'AUTUMN SHOES'},
    '书院包铺': {t: 'shoe', c: '#8a3a30', c2: '#5a2a22', b: 2, m: 0, en: 'ACADEMY SHOES', nv: 2}, 'Tory Burch': {t: 'cloth', c: '#c8482a', c2: '#1f2a4a', b: 1, m: 0, en: 'NEW YORK'},
    '石间衣橱': {t: 'cloth', c: '#2f78a8', c2: '#1f4a70', b: 2, m: 2, en: 'STONE MENSWEAR', men: 1}, '杨桃衣橱': {t: 'cloth', c: '#5f8a2e', c2: '#3f5e22', b: 0, m: 1, en: 'CARAMBOLA'},
    '鹿鸣衣舍': {t: 'cloth', c: '#2a4a3a', c2: '#6a4a2a', b: 2, m: 0, en: 'DEERSONG'}, 'Emporio Armani': {t: 'cloth', c: '#4a5890', c2: '#8a6a9a', b: 0, m: 2, en: 'MILANO'}},   // styled：按 SM / 万象城样板重做的店（mall_style.js）
  openLv: ['L1', 'B1', 'L2', 'L3'],   // openLv：这些楼层的店全部开门（按楼层铺店）   // 店里做完、能走进去的店（mall_kit2.js 的 SHOP2）
  fill: [   // 其余铺位按楼层轮流给的业态名
    ['烘焙', '甜品', '花店', '鲜果', '轻食', '香氛', '眼镜', '文具'],
    ['女装', '珠宝', '香水', '男装', '鞋履', '眼镜', '美妆', '配饰'],
    ['女装', '男装', '运动', '配饰', '鞋履', '童装', '设计师', '家居'],
    ['家居', '数码', '童装', '玩具', '文具', '茶具', '轻食', '甜品'],
    ['甜品', '茶馆', '轻食', '日料', '西餐', '酒吧', '咖啡', '面馆'],
  ],
  // 扶梯：k 从这层上到 k+1；沿径向（a 角那条半径线），s 从半径 r0 往外走 len 米；两条道（偏 off 米，up = 往上走）
  esc: [
    {k: 0, a: -18.6, r0: 86, len: 12.2, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}]},
    {k: 2, a: -18.6, r0: 86, len: 12.2, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}]},
    {k: 1, a: 18.8, r0: 86, len: 11.9, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}]},
    {k: 3, a: 18.8, r0: 86, len: 11.9, lanes: [{off: -.75, up: 1}, {off: .75, up: 0}]},
  ],
  // 直梯（v2/lift.js）：电梯厅门线在后廊那一边（r 71），两部
  lifts: [{a: 0, r: 71, hw: 3.4, cars: [-1.25, 1.25], title: '磐基中心 · 直梯', note: 'B1 ～ L4 每层停'}],
  // 门：k 层、at 门线中点（本地）、w 宽、to 去哪儿
  doors: [
    {k: 1, sec: [129, 129, -3.2, 3.2], to: 'out', name: '正门'},
    {k: 1, sec: [129, 129, -22.75, -19.75], to: 'out', name: '西侧门'},
    {k: 1, sec: [129, 129, 19.75, 22.75], to: 'hotel', name: '东侧门 · 往磐基希尔顿'},   // 出门往东北（世界里南偏东）沿步道约 60 米到酒店大堂
    {k: 0, seg: [[59.4, 6.5], [59.4, 14]], to: 'garden', name: '下沉花园'},
  ],
  // 下沉花园：地面 = B1；四周挡土墙；东头大台阶上街面
  garden: {rect: [59.4, 98, -12, 26], k: 0, stairs: [{rect: [86, 98, 1, 13], dir: 'x+', name: '东台阶'}]},
};
