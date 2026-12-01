// ---------- 入口登记表（地编 D5）：所有能进的室内、能上的交通工具的大门 ----------
// 坐标：世界坐标 (x 东, z 南)，单位米，和 ctx.spots / ctx.ground 同一套；高度不写，运行时用 ctx.ground(x, z)（地面已统一 2 米，见地编-交接.md）
// 字段：
//   id      唯一编号（英文）
//   name    中文名（门头招牌、提示、地图标注都用这个）
//   kind    'door'  地面上的大门（商场、站房走进去；A 塔 3号入口、帝景苑是在门口按 F 坐电梯）
//           'lift'  按 F 坐电梯 / 选楼层（在另一个室内里面，via 指明在哪个门后面）
//           'board' 按 F 买票 / 上船上缆车（不是室内，是交通工具的上车点；r 为可按 F 的半径）
//   scene   进去后对应的场景 / 模块：mall（mall.js + mall_more.js）、towerA（tower.js）、penthouse（penthouse.js + penthouse_up.js）、
//           cruise（cruise.js）、station（station.js）、ferry（xmmarks.js 轮渡）、cable（xmmarks.js 钟鼓索道）、metro（metro.js 地铁 1 号线：出入口楼梯 → 站厅 → 站台，见 地编-地铁交接.md）
//   door    大门中心点（立面上的位置）[x, z]
//   stand   门外落脚点（离门 1.5 ~ 30 米，人站这儿正对大门）[x, z]
//   yaw     站在 stand 面朝大门的朝向（弧度，atan2(dx, dz)，和 P.yaw、ctx.spots[].yaw 同一套）；落脚点就在上车点上的为 null
//   width   门洞宽度（米），门头招牌、地面引导按这个宽度做；board 类为 null
//   via     lift 类：要先进哪个门（id）
//   r       board 类：离 door 多远以内能按 F
//   hint    按 F / 走进去后会发生什么（给 UI 提示和玩法用）
//   basis   位置依据；check：true = 对照过实景照片 / 地图，false = 沿用模型推定，还要找照片核
//   built   false = 实景有这个门、游戏里还没做出来（UI 带路、玩法先跳过这类）；不写 = 已经能用
// 店铺（game.js 的临街小店，按 F 进店）是按街道动态生成的，不在这张表里。
export const ENTRANCES = [
  {id: 'mall_main', name: '世茂广场 · 商场正门', kind: 'door', scene: 'mall', door: [-596.4, 486.5], stand: [-591.6, 481.7], yaw: -0.785, width: 16,
    hint: '直接走进商场一楼门厅；三层走廊、中庭、扶梯，A 塔电梯在西核心筒朝中庭那面',
    basis: '商场模型门厅（mall.js door：本地 x -3~13、z -56~-40），door 取外立面那条线（本地 z=-55.2）；正门朝东北、对着大学路方向；2026-11-30 核：OSM 没有商场入口点，高德/百度在内置浏览器打不开，找不到正门实景照片，保持推定', check: false},
  {id: 'towerA_lift', name: '双子塔 A 塔电梯', kind: 'lift', scene: 'towerA', via: 'mall_main', door: [-654.7, 511.8], stand: [-654.0, 513.0], yaw: -2.669, width: 6,
    hint: '按 F 选楼层：37F 康莱德酒店大堂 · 45F 海景套房（要房卡）· 55F 云上厦门观光厅 · 58F 户外空中步道',
    basis: '商场一楼西核心筒朝中庭那面的电梯厅（mall.js MALL.LIFT，tower.js 按它摆电梯门）', check: false},
  {id: 'towerA_ground', name: '双子塔 A 塔 · 3号入口（康莱德酒店 / 写字楼）', kind: 'door', scene: 'towerA', door: [-692.0, 534.0], stand: [-693.0, 535.0], yaw: 2.356, width: 4.4,
    hint: 'A 塔朝海那面的地面落客入口（外环路边），门口按 F 坐 A 塔电梯：37F 康莱德空中大堂 · 55F 云上厦门 · 58F 空中步道',
    basis: '高德地图（2026-11-30）：世茂双子塔 A 座朝海那面标「3号入口」，紧挨商场外环路；位置按地图标注估的（误差约 10 米）；落脚点在外环路和外墙之间 1.6 米的落客人行道上', check: true},
  {id: 'dijing_lobby', name: '帝景苑 · 大堂', kind: 'door', scene: 'penthouse', door: [-1443.9, -2979.7], stand: [-1447.0, -2978.9], yaw: 1.836, width: 4,
    hint: '大堂门口按 F 坐电梯，上最高那栋顶层整层大平层（两层，屋里很多东西能按 F 互动）',
    basis: '最高那栋裙楼朝海那面（penthouse.js 楼下大堂入口）；帝景苑缺实景照片，门的具体位置是推定；2026-11-30 核：门在 OSM「帝景苑」小区范围（way 1249982736）里，但 OSM 没有大堂入口点，保持推定', check: false},
  {id: 'cruise_main', name: '厦门国际邮轮中心 · 正门', kind: 'door', scene: 'cruise', door: [-1968.1, -4674.5], stand: [-1962.2, -4675.7], yaw: -1.381, width: 13,
    hint: '走进候船厅：值机拿登船牌 → 安检 → 南头登船口按 F 上邮轮顶层甲板',
    basis: '维基共享资源照片 Xiamen International Cruise Terminal - DSCF9296（正门棕红石材门头、门前三根旗杆）；cruise.js DOORS[0]', check: true},
  {id: 'cruise_north', name: '厦门国际邮轮中心 · 北侧门', kind: 'door', scene: 'cruise', door: [-1993.1, -4804.5], stand: [-1987.2, -4805.7], yaw: -1.381, width: 6,
    hint: '候船厅北头的侧门', basis: 'cruise.js DOORS[1]（陆侧玻璃幕墙上的侧门，照片里看得到一排门，具体哪扇是推定）；2026-11-30 核：OSM 没有候船楼入口点，保持推定', check: false},
  {id: 'cruise_south', name: '厦门国际邮轮中心 · 南侧门', kind: 'door', scene: 'cruise', door: [-1943.9, -4548.4], stand: [-1938.0, -4549.6], yaw: -1.381, width: 6,
    hint: '候船厅南头的侧门，离登船廊道最近', basis: 'cruise.js DOORS[2]（同上）；2026-11-30 核：OSM 没有候船楼入口点，保持推定', check: false},
  {id: 'station_south', name: '厦门站 · 南广场进站口', kind: 'door', scene: 'station', door: [2196.8, -2956.5], stand: [2216.1, -2933.5], yaw: -2.444, width: 12,
    hint: '进站楼门厅 → 两侧坡道上二楼高架候车厅 → 检票口楼梯下站台',
    basis: '站房南立面正中（station.js，按实景照片做的南北两个进站口）；OSM「厦门」站点正好在南北两门中间', check: true},
  {id: 'station_north', name: '厦门站 · 北广场进站口', kind: 'door', scene: 'station', door: [2074.8, -3102.1], stand: [2055.5, -3125.1], yaw: 0.697, width: 12,
    hint: '同南广场进站口', basis: '站房北立面正中（同上）', check: true},
  {id: 'ferry_xiamen', name: '厦门轮渡码头', kind: 'board', scene: 'ferry', door: [-2208.7, -1588.7], stand: [-2204.7, -1595.6], yaw: -0.524, width: null, r: 45,
    hint: '按 F 买船票 / 上船，去鼓浪屿钢琴码头（船上按住 Shift 快进，靠岸自动下船）',
    basis: '鹭江道 15 号轮渡码头候船楼（xmmarks.js 轮渡 FST[0]，guide.js 同一位置）', check: true},
  {id: 'ferry_gulangyu', name: '鼓浪屿钢琴码头', kind: 'board', scene: 'ferry', door: [-2177.6, -660.0], stand: [-2181.6, -653.1], yaw: 2.618, width: null, r: 45,
    hint: '按 F 买船票 / 上船，回厦门轮渡码头', basis: '鼓浪屿钢琴码头（xmmarks.js 轮渡 FST[1]）', check: true},
  {id: 'cable_huyuan', name: '钟鼓索道 · 虎园路下站', kind: 'board', scene: 'cable', door: [-88.5, -1363.8], stand: [-92.0, -1378.0], yaw: 0.102, width: null, r: 12,
    hint: '按 F 买票坐缆车，翻过钟鼓山到南站', basis: 'OSM aerialway=station 站房 way 308159965（虎园路植物园西门，离这里 2 米）；xmmarks.js 钟鼓索道 stations[0] 就是照它建的（2026-11-30 核）', check: true},
  {id: 'cable_south', name: '钟鼓索道 · 南站', kind: 'board', scene: 'cable', door: [9.0, -414.0], stand: [9.0, -414.0], yaw: null, width: null, r: 12,
    hint: '按 F 买票坐缆车回虎园路下站', basis: 'OSM aerialway=station 站房 way 308159966（南普陀后山上站，离这里 3 米）；xmmarks.js 钟鼓索道 stations[1] 就是照它建的（2026-11-30 核）', check: true},
  // ---- 地铁 1 号线出入口（tools/v2/metro.py 生成，别手改）----
  {id: 'metro_m1_1_1', name: '地铁 1 号线 · 镇海路站 1 号口', kind: 'door', scene: 'metro', door: [-1306.2, -1093.5], stand: [-1308.4, -1092.2], yaw: 2.098, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「镇海路 1」', check: true},
  {id: 'metro_m1_2_1', name: '地铁 1 号线 · 中山公园站 1 号口', kind: 'door', scene: 'metro', door: [-517.1, -1686.7], stand: [-518.7, -1684.8], yaw: 2.441, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「中山公园 1」；原位置（-506.3, -1684.8）雨棚压在车道或楼里，挪 11.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_2_3A', name: '地铁 1 号线 · 中山公园站 3A 号口', kind: 'door', scene: 'metro', door: [-546.7, -1793.9], stand: [-548.9, -1795.1], yaw: 1.063, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「中山公园 3A」', check: true},
  {id: 'metro_m1_3_1', name: '地铁 1 号线 · 将军祠站 1 号口', kind: 'door', scene: 'metro', door: [469.1, -2254.8], stand: [466.9, -2253.7], yaw: 2.033, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「将军祠 1」', check: true},
  {id: 'metro_m1_3_2', name: '地铁 1 号线 · 将军祠站 2 号口', kind: 'door', scene: 'metro', door: [510.0, -2233.5], stand: [509.5, -2231.1], yaw: 2.923, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「将军祠 2」', check: true},
  {id: 'metro_m1_3_3', name: '地铁 1 号线 · 将军祠站 3 号口', kind: 'door', scene: 'metro', door: [514.7, -2281.6], stand: [516.4, -2283.4], yaw: -0.741, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「将军祠 3」；原位置（512.6, -2276.0）雨棚压在车道或楼里，挪 6.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_3_4', name: '地铁 1 号线 · 将军祠站 4 号口', kind: 'door', scene: 'metro', door: [559.4, -2274.6], stand: [558.8, -2272.2], yaw: 2.901, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「将军祠 4」；原位置（557.5, -2275.3）雨棚压在车道或楼里，挪 2.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_4_1', name: '地铁 1 号线 · 文灶站 1 号口', kind: 'door', scene: 'metro', door: [970.4, -2886.1], stand: [972.2, -2884.3], yaw: -2.347, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「文灶 1」', check: true},
  {id: 'metro_m1_5_1A', name: '地铁 1 号线 · 湖滨东路站 1A 号口', kind: 'door', scene: 'metro', door: [1446.7, -3703.5], stand: [1444.3, -3702.9], yaw: 1.799, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「湖滨东路 1A」；原位置（1445.0, -3704.5）雨棚压在车道或楼里，挪 2.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_5_1B', name: '地铁 1 号线 · 湖滨东路站 1B 号口', kind: 'door', scene: 'metro', door: [1515.2, -3686.9], stand: [1512.9, -3686.0], yaw: 1.94, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「湖滨东路 1B」；原位置（1502.9, -3720.7）雨棚压在车道或楼里，挪 36.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_5_4', name: '地铁 1 号线 · 湖滨东路站 4 号口', kind: 'door', scene: 'metro', door: [1571.0, -3694.6], stand: [1568.9, -3693.3], yaw: 2.118, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「湖滨东路 4」', check: true},
  {id: 'metro_m1_5_5B', name: '地铁 1 号线 · 湖滨东路站 5B 号口', kind: 'door', scene: 'metro', door: [1573.7, -3903.3], stand: [1572.9, -3905.7], yaw: 0.34, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「湖滨东路 5B」', check: true},
  {id: 'metro_m1_5_6', name: '地铁 1 号线 · 湖滨东路站 6 号口', kind: 'door', scene: 'metro', door: [1691.1, -3664.8], stand: [1691.0, -3662.3], yaw: 3.105, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「湖滨东路 6」；原位置（1700.0, -3666.4）雨棚压在车道或楼里，挪 9.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_6_2', name: '地铁 1 号线 · 莲坂站 2 号口', kind: 'door', scene: 'metro', door: [2328.8, -3910.2], stand: [2327.6, -3908.0], yaw: 2.643, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「莲坂 2」；原位置（2320.1, -3929.0）雨棚压在车道或楼里，挪 20.7 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_6_4', name: '地铁 1 号线 · 莲坂站 4 号口', kind: 'door', scene: 'metro', door: [2413.1, -3939.7], stand: [2415.6, -3939.8], yaw: -1.522, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: 'OSM railway=subway_entrance「莲坂 4」；原位置（2408.2, -3947.1）雨棚压在车道或楼里，挪 8.9 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_7_1A', name: '地铁 1 号线 · 莲花路口站 1A 号口', kind: 'door', scene: 'metro', door: [2814.4, -4802.3], stand: [2812.0, -4802.9], yaw: 1.318, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：1A 通往莲岳路、东方明珠广场、新港龙花园、磐基名品中心；OSM 没有莲花路口站的出入口点，放嘉禾路西北侧（东方明珠广场、磐基在这一侧）、靠莲岳路口那头（高德、百度地图在内置浏览器打不开，位置待核）', check: false},
  {id: 'metro_m1_7_1B', name: '地铁 1 号线 · 莲花路口站 1B 号口', kind: 'door', scene: 'metro', door: [2822.8, -4809.5], stand: [2821.2, -4811.4], yaw: 0.691, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：1B 有无障碍电梯；OSM 没有莲花路口站的出入口点，和 1A 同一侧、紧挨着（高德、百度地图在内置浏览器打不开，位置待核）；原位置（2822.1, -4811.4）雨棚压在车道或楼里，挪 2.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: false},
  {id: 'metro_m1_7_2', name: '地铁 1 号线 · 莲花路口站 2 号口', kind: 'door', scene: 'metro', door: [2864.1, -4760.4], stand: [2865.6, -4758.4], yaw: -2.507, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：2 通往嘉禾路、庐山大酒店、东区开发公司、北方大厦；OSM 没有莲花路口站的出入口点，放嘉禾路东南侧、靠路口那头（那几座楼 OSM 没有，按排除法；放在路边护栏外的人行道上）（高德、百度地图在内置浏览器打不开，位置待核）', check: false},
  {id: 'metro_m1_7_3', name: '地铁 1 号线 · 莲花路口站 3 号口', kind: 'door', scene: 'metro', door: [2856.7, -4871.2], stand: [2855.3, -4873.3], yaw: 0.596, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：3 通往东方明珠广场、华天花园、巴黎春天；OSM 没有莲花路口站的出入口点，放嘉禾路西北侧、站的另一头（往外挪到楼梯不压楼的地方）（高德、百度地图在内置浏览器打不开，位置待核）', check: false},
  {id: 'metro_m1_7_4', name: '地铁 1 号线 · 莲花路口站 4 号口', kind: 'door', scene: 'metro', door: [2915.6, -4821.6], stand: [2917.8, -4820.5], yaw: -2.034, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：4 通往阜康大厦、凯裕美爵酒店、御园、香江花园；OSM 没有莲花路口站的出入口点，放嘉禾路东南侧、站的另一头（按排除法；路边护栏外的人行道上）（高德、百度地图在内置浏览器打不开，位置待核）', check: false},
  {id: 'metro_m1_8_1', name: '地铁 1 号线 · 吕厝站 1 号口', kind: 'door', scene: 'metro', door: [3302.0, -5676.6], stand: [3299.9, -5677.9], yaw: 1.034, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：1 号口通往太平洋广场、牡丹园、汇腾大厦（厦门汇腾天虹）；位置是 OSM railway=subway_entrance 点 7149187492（没写编号）；点就在 OSM 天虹商场门口（32 米），编号能确定；原位置（3306.3, -5679.1）雨棚压在车道或楼里，挪 5.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: true},
  {id: 'metro_m1_8_3', name: '地铁 1 号线 · 吕厝站 3 号口', kind: 'door', scene: 'metro', door: [3318.7, -5455.3], stand: [3318.2, -5457.8], yaw: 0.187, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：3 号口通往宏益大厦、锦绣广场、湖滨北路；位置是 OSM railway=subway_entrance 点 7149187500（没写编号）；在嘉禾路—湖滨北路路口西北角，编号按方位推定；原位置（3326.6, -5453.9）雨棚压在车道或楼里，挪 8.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: false},
  {id: 'metro_m1_8_4A', name: '地铁 1 号线 · 吕厝站 4A 号口', kind: 'door', scene: 'metro', door: [3385.7, -5528.7], stand: [3386.2, -5526.2], yaw: -2.954, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：4A 通往吕岭路、福隆国际；位置是 OSM railway=subway_entrance 点 7149187502（没写编号）；在嘉禾路东侧、吕岭路北边，编号按方位推定；OSM 点（3401.3, −5533.2）压在一个小楼块里走不进去，往东挪 10 米到空地；原位置（3411.3, -5533.2）雨棚压在车道或楼里，挪 26.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: false},
  {id: 'metro_m1_8_5', name: '地铁 1 号线 · 吕厝站 5 号口', kind: 'door', scene: 'metro', door: [3225.3, -5431.7], stand: [3224.8, -5434.2], yaw: 0.187, width: 4.4,
    hint: '顺着楼梯走下去：地下通道 → 站厅（售票机、客服中心、闸机）→ 楼梯 / 扶梯下站台（屏蔽门、6 节编组）', basis: '维基出口表：5 号口通往锦绣广场；位置是 OSM railway=subway_entrance 点 7149187499（没写编号）；湖滨北路北侧、离 OSM 锦绣广场最近（107 米），编号按方位推定；原位置（3228.0, -5424.2）雨棚压在车道或楼里，挪 8.0 米到最近不压车道、不压楼的地方（tools/v2/metro_pads.py）', check: false},
  // ---- 地铁 1 号线出入口 完 ----
];
export const entranceById = id => ENTRANCES.find(e => e.id === id);
export default ENTRANCES;
