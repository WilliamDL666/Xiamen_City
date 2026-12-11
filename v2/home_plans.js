// ---------- 房地产户型数据（生图建模 · 房地产一期，2026-12-10）----------
// 「房产」App 里的户型图（homes.js planURL 画）和 home_<id>.js 建模共用这一份：房间矩形 (u, v)，u 往右、v 往里（北），米
// 资料来源见 docs/会话笔记/房地产-一期方案.md
export const PLANS = {
  lianban: {W: 7.8, D: 8, real: '莲坂小区 · 2 室 1 厅 1 卫', area: '建面约 62 ㎡', sub: '1990 年代 6 层楼梯房 · 4 楼 · 南北通透',
    rooms: [
      ['主卧', 0, 0, 3.6, 3.6], ['客厅', 3.6, 0, 7.8, 3.6], ['过道', 0, 3.6, 7.8, 4.8],
      ['次卧', 0, 4.8, 2.9, 8], ['厨房', 2.9, 4.8, 5.1, 8], ['卫生间', 5.1, 4.8, 6.8, 8], ['储物', 6.8, 4.8, 7.8, 8],
      ['阳台', .3, -1.2, 3.3, 0]],
    win: [[.5, 0, 2.0, 0], [4.4, 0, 7.0, 0], [.7, 8, 2.2, 8], [3.4, 8, 4.6, 8], [5.6, 8, 6.3, 8]],
    doors: [[2.3, 0, 3.2, 0, 0, -1], [7.8, 3.7, 7.8, 4.7, 0, -1], [2.45, 3.6, 3.35, 3.6, 1, -1], [4.2, 3.6, 7.2, 3.6, 0, 0], [1.55, 4.8, 2.45, 4.8, 0, 1], [3.15, 4.8, 4.05, 4.8, 0, 1], [5.35, 4.8, 6.15, 4.8, 1, 1]],
    furn: [['bed', 1.05, 2.0, 1.5, 2.0, 'W'], ['nightstand', .28, .95, .42, .4, 'W'], ['nightstand', .28, 3.05, .42, .4, 'W'], ['wardrobe', 3.27, 1.7, 1.6, .58, 'E'],
      ['sofa', 4.05, 1.8, 1.8, .75, 'W'], ['table', 4.85, 1.8, .9, .5, 'W'], ['tv', 7.55, 1.8, 1.2, .42, 'E'], ['dining', 6.4, .75, .8, .8, 'S'], ['fridge', 7.45, 3.25, .6, .6, 'E'], ['plant', 3.95, 3.2, .4, .4, 'N'],
      ['bed', 1.05, 7.3, 1.2, 2.0, 'W'], ['desk', 2.6, 5.6, 1.0, .5, 'E'], ['counter', 4.0, 7.65, 2.1, .6, 'N'], ['sink', 3.5, 7.65, .7, .6, 'N'], ['stove', 4.75, 6.4, .75, .6, 'E'],
      ['toilet', 5.95, 7.6, .4, .65, 'N'], ['basin', 5.4, 5.6, .5, .42, 'W'], ['washer', .65, -.6, .6, .6, 'W']],
    door: [7.8, 4.2, 'E']},   // 入户门：东墙，对着楼梯间
  shangcheng: {W: 11.6, D: 8.6, real: '中海·国贸上城 · 3 室 2 厅 2 卫', area: '建面约 110 ㎡', sub: '30 层电梯高层 · 18 楼 · 精装 · 五开间朝南 · 客厅落地窗',
    ref: '吉屋网 中海国贸上城 D 户型 110㎡（东西镜像）',
    shell: [[1.2, 0], [10.6, 0], [10.6, 6.0], [11.6, 6.0], [11.6, 8.6], [0, 8.6], [0, 6.0], [1.2, 6.0]],
    rooms: [
      ['主卧', 7.4, 0, 10.6, 4.1], ['客厅', 4.0, 0, 7.4, 5.6], ['次卧', 1.2, 0, 4.0, 3.6], ['公卫', 1.2, 3.6, 2.8, 6.0], ['过道', 2.8, 3.6, 4.0, 6.0, null, null, null, 1],
      ['过道', 7.4, 4.1, 8.6, 6.0, null, null, null, 1], ['主卫', 8.6, 4.1, 10.6, 6.0], ['儿童房', 0, 6.0, 4.0, 8.6], ['餐厅', 4.0, 5.6, 7.4, 8.6], ['玄关', 7.4, 6.0, 9.0, 8.6], ['厨房', 9.0, 6.0, 11.6, 8.6]],
    win: [[1.6, 0, 3.6, 0], [4.4, 0, 7.0, 0], [7.8, 0, 10.2, 0], [0, 6.4, 0, 8.2], [.6, 8.6, 2.8, 8.6], [4.4, 8.6, 7.0, 8.6], [9.6, 8.6, 11.2, 8.6]],
    doors: [[7.75, 8.6, 8.75, 8.6, 0, -1], [2.9, 3.6, 3.8, 3.6, 1, -1], [2.8, 4.6, 2.8, 5.4, 0, 1], [2.9, 6.0, 3.8, 6.0, 0, 1], [4.0, 3.8, 4.0, 5.8, 0, 0],
      [7.5, 4.1, 8.4, 4.1, 1, -1], [8.6, 4.4, 8.6, 5.2, 0, 1], [9.0, 6.5, 9.0, 8.1, 0, 's']],
    furn: [['bed', 9.5, 1.9, 1.8, 2.0, 'E'], ['nightstand', 10.29, .75, .45, .42, 'E'], ['nightstand', 10.29, 3.05, .45, .42, 'E'], ['wardrobe', 9.45, 3.75, 2.0, .6, 'N'],
      ['basin', 9.3, 5.7, .8, .5, 'N'], ['toilet', 10.13, 5.4, .4, .65, 'E'], ['shower', 10.03, 4.6, .9, .85, 'E'],
      ['tv', 7.15, 2.4, 2.0, .42, 'E'], ['sofa', 4.5, 2.4, 2.4, .9, 'W'], ['table', 5.55, 2.4, 1.1, .6, 'W'], ['plant', 7.0, .45, .4, .4, 'S'],
      ['dining', 5.7, 7.0, 1.6, .9, 'S'], ['counter', 5.7, 8.25, 1.6, .4, 'N'], ['wardrobe', 8.78, 7.95, .85, .34, 'E'],
      ['bed', 2.3, 1.5, 1.5, 2.0, 'W'], ['nightstand', 1.51, .45, .42, .4, 'W'], ['wardrobe', 2.05, 3.28, 1.5, .55, 'N'],
      ['bed', 1.0, 7.5, 1.5, 2.0, 'N'], ['wardrobe', 2.85, 8.22, 2.0, .55, 'N'], ['desk', 3.7, 7.4, 1.0, .5, 'E'],
      ['basin', 1.6, 5.3, .7, .5, 'W'], ['toilet', 2.2, 5.62, .4, .65, 'N'], ['shower', 1.75, 4.1, .9, .8, 'W'],
      ['counter', 9.97, 8.15, 1.65, .6, 'N'], ['sink', 9.97, 8.15, .7, .6, 'N'], ['counter', 11.15, 7.72, 1.45, .6, 'E'], ['stove', 11.15, 7.72, .75, .6, 'E'], ['fridge', 11.12, 6.5, .9, .66, 'E'], ['washer', 9.75, 6.35, .6, .6, 'S']],
    open: [[4.0, 5.6, 7.4, 5.6], [7.4, 4.1, 7.4, 8.6], [7.4, 6.0, 8.6, 6.0]],
    door: [8.25, 8.6, 'N']},   // 入户门：北墙，对着连廊
  hupan: {W: 16, D: 9.75, real: '湖畔润璟 · 4 室 2 厅 3 卫', area: '建面约 170 ㎡', sub: '32 层电梯高层 · 25 楼 · 南面湖景横厅 · 南北双阳台 · 双套房',
    ref: '吉屋网 华润建发湖畔润璟 E 户型 170㎡（东西镜像）',
    shell: [[0, 0], [3.8, 0], [3.8, 2.0], [6.9, 2.0], [6.9, 0], [16, 0], [16, 6.3], [14, 6.3], [14, 7.6], [12.3, 7.6], [12.3, 9.75], [0, 9.75]],
    rooms: [
      ['客厅', 6.9, 0, 13.3, 6.3], ['餐厅', 6.9, 6.3, 9.9, 9.75], ['厨房', 9.9, 6.3, 12.3, 9.75], ['玄关', 12.3, 6.3, 14, 7.6, 12.95, 7.25, null, 1], ['主卧', 0, 0, 3.8, 6.3], ['南阳台', 3.8, 0, 6.9, 2.0],
      ['儿童房', 3.8, 2.0, 6.9, 5.2], ['过道', 3.8, 5.2, 6.9, 6.3, null, null, null, 1], ['次卧', 2.45, 6.3, 5.2, 9.75], ['衣帽间', 0, 6.3, 2.45, 7.5, null, null, null, 1], ['主卫', 0, 7.5, 2.45, 9.75],
      ['公卫', 5.2, 6.3, 6.9, 9.75], ['次卧套房', 13.3, 0, 16, 4.3], ['过道', 13.3, 4.3, 14.3, 6.3, null, null, null, 1], ['次卫', 14.3, 4.3, 16, 6.3],
      ['北阳台', 6.9, 9.75, 10.5, 10.7], ['阳台', 2.45, 9.75, 4.1, 10.5, null, null, null, 1]],
    win: [[.5, 0, 3.3, 0], [7.3, 0, 12.9, 0], [13.7, 0, 15.6, 0], [0, .3, 0, 1.8], [0, 8.4, 0, 9.3], [4.25, 9.75, 5.05, 9.75], [5.6, 9.75, 6.4, 9.75], [10.4, 9.75, 12.0, 9.75]],
    doors: [[14, 6.45, 14, 7.45, 0, -1], [3.8, 5.3, 3.8, 6.2, 1, -1], [5.85, 5.2, 6.75, 5.2, 1, -1], [3.85, 6.3, 4.75, 6.3, 0, 1], [5.6, 6.3, 6.4, 6.3, 0, 1], [1.4, 6.3, 2.2, 6.3, 0, 1],
      [13.3, 5.25, 13.3, 6.15, 0, 1], [14.3, 4.6, 14.3, 5.4, 1, -1], [6.9, .2, 6.9, 1.8, 0, 's'], [4.2, 2.0, 6.0, 2.0, 0, 's'], [2.5, 9.75, 4.1, 9.75, 0, 's'], [7.3, 9.75, 9.5, 9.75, 0, 's'], [10.2, 6.3, 12.0, 6.3, 0, 's']],
    furn: [['tv', 7.19, 3.2, 2.6, .42, 'W'], ['sofa', 10.13, 3.2, 3.0, .95, 'E'], ['table', 8.95, 3.2, 1.3, .7, 'E'], ['counter', 10.8, 3.2, 2.0, .36, 'E'], ['sofa', 12.3, 1.53, .9, .85, 'N'],
      ['plant', 7.4, 2.45, .45, .45, 'S'], ['plant', 13.03, 4.2, .45, .45, 'E'],
      ['dining', 8.6, 7.9, 1.6, .9, 'E'], ['counter', 7.16, 8.0, 1.6, .42, 'W'], ['table', 9.9, 10.2, .5, .5, 'N'], ['plant', 7.4, 10.25, .45, .45, 'N'],
      ['counter', 11.95, 8.1, 2.0, .6, 'E'], ['stove', 11.95, 8.2, .75, .6, 'E'], ['counter', 11.3, 9.35, 1.5, .6, 'N'], ['sink', 11.3, 9.35, .7, .6, 'N'], ['fridge', 10.28, 8.05, .9, .66, 'W'],
      ['counter', 12.9, 7.38, 1.1, .35, 'N'],
      ['bed', 4.15, 7.95, 1.5, 2.0, 'E'], ['nightstand', 4.94, 6.78, .45, .42, 'E'], ['nightstand', 4.94, 9.0, .45, .42, 'E'],
      ['wardrobe', .43, 6.9, 1.1, .55, 'W'], ['tub', .53, 8.58, 1.75, .75, 'W'], ['basin', 1.6, 9.35, 1.3, .5, 'N'], ['toilet', 2.08, 8.2, .4, .65, 'E'],
      ['bed', 1.15, 3.0, 1.8, 2.0, 'W'], ['nightstand', .36, 1.85, .45, .42, 'W'], ['nightstand', .36, 4.15, .45, .42, 'W'], ['plant', .45, 5.68, .45, .45, 'N'], ['desk', 2.7, .4, 1.2, .55, 'S'],
      ['bed', 4.85, 3.75, 1.2, 1.9, 'W'], ['desk', 6.58, 2.9, 1.0, .55, 'E'], ['wardrobe', 4.7, 4.9, 1.5, .5, 'N'], ['washer', 4.25, .55, .6, .6, 'W'], ['washer', 4.85, .36, .6, .6, 'S'],
      ['bed', 14.95, 2.4, 1.5, 2.0, 'E'], ['nightstand', 15.74, 3.45, .45, .42, 'E'], ['wardrobe', 13.63, 1.0, 1.4, .55, 'W'],
      ['basin', 15.7, 5.85, .7, .5, 'E'], ['toilet', 15.63, 4.8, .4, .65, 'E'], ['shower', 14.75, 5.85, .8, .8, 'W'],
      ['basin', 6.6, 7.2, .8, .5, 'E'], ['toilet', 5.57, 8.0, .4, .65, 'W'], ['shower', 5.68, 9.2, .9, .85, 'W']],
    open: [[6.9, 6.3, 9.9, 6.3], [12.3, 6.3, 13.3, 6.3], [6.9, 5.2, 6.9, 6.3], [13.3, 4.3, 14.3, 4.3], [0, 7.5, 2.45, 7.5]],
    door: [14, 6.95, 'E']},   // 入户门：玄关东墙，对着电梯厅
  taiwan: {W: 14, D: 10.5, real: '台湾山庄 · 巴厘香墅独栋 · 一层', area: '405 ㎡ + 地下室 147 ㎡', sub: '5 室 3 厅 4 卫 · 客厅挑高两层 · 车库 · 前后院',
    ref: '照挂牌 405 ㎡ 自排', more: ['taiwan_2f', 'taiwan_3f', 'taiwan_b1'],
    shell: [[0, 0], [14, 0], [14, 10.5], [0, 10.5]],
    rooms: [['客厅（挑高）', 0, 0, 6, 6.4], ['门厅', 6, 0, 9.8, 2.6], ['楼梯', 7.4, 2.6, 9.8, 6.4, null, null, null, 1], ['走廊', 6, 2.6, 7.4, 10.5, null, null, null, 1], ['', 7.4, 6.4, 9.8, 7.6, null, null, null, 1],
      ['餐厅', 0, 6.4, 3.6, 10.5], ['厨房', 3.6, 6.4, 6, 10.5], ['洗衣房', 7.4, 7.6, 9.8, 10.5], ['车库', 9.8, 0, 14, 6.4], ['客房', 9.8, 6.4, 14, 10.5, 11.0, 7.6, 12.8], ['客卫', 12, 8.3, 14, 10.5],
      ['门廊', 6.4, -1.6, 9.0, 0, null, null, null, 1], ['木平台', 0, 10.5, 9.0, 13.5, null, null, null, 1]],
    win: [[.4, 0, 5.6, 0], [4.0, 10.5, 5.6, 10.5], [8.2, 10.5, 9.2, 10.5], [10.4, 10.5, 11.8, 10.5], [12.6, 10.5, 13.6, 10.5], [0, 1.0, 0, 3.4], [0, 4.6, 0, 5.9], [0, 7.4, 0, 9.6], [14, 2.2, 14, 3.6], [14, 6.8, 14, 8.0], [14, 9.0, 14, 9.8]],
    doors: [[7.2, 0, 8.2, 0, 0, 1], [10.4, 0, 13.4, 0, 0, 0], [.6, 10.5, 3.0, 10.5, 0, 's'], [6.2, 10.5, 7.2, 10.5, 0, 's'], [3.6, 8.0, 3.6, 9.8, 0, 's'], [6, 6.5, 6, 7.4, 1, -1],
      [7.4, 8.4, 7.4, 9.2, 0, 1], [9.8, 1.0, 9.8, 1.9, 0, 1], [9.8, 6.55, 9.8, 7.45, 1, -1], [12.3, 8.3, 13.1, 8.3, 0, 1]],
    furn: [['tv', 5.74, 3.6, 1.6, .42, 'E'], ['sofa', 1.68, 3.6, 3.0, .95, 'W'], ['table', 3.0, 3.6, 1.3, .7, 'W'], ['sofa', 3.4, 1.43, .9, .85, 'S'], ['plant', .5, .5, .5, .5, 'S'], ['plant', 5.5, .5, .5, .5, 'S'],
      ['counter', 9.56, .55, .8, .38, 'E'], ['stair', 8.6, 4.5, 2.4, 3.8, 'S'],
      ['dining', 1.8, 8.4, 1.9, .95, 'E'], ['wardrobe', 3.33, 7.0, 1.0, .45, 'E'], ['counter', 5.65, 8.9, 2.6, .6, 'E'], ['stove', 5.65, 8.7, .75, .6, 'E'], ['counter', 4.4, 10.08, 1.4, .6, 'N'], ['sink', 4.4, 10.08, .7, .6, 'N'], ['fridge', 4.2, 6.8, .9, .7, 'S'],
      ['washer', 8.0, 10.08, .6, .6, 'N'], ['washer', 8.7, 10.08, .6, .6, 'N'], ['counter', 9.48, 8.6, .9, .55, 'E'], ['car', 11.9, 3.1, 1.9, 4.4, 'N'], ['counter', 13.68, 5.7, 1.2, .4, 'E'],
      ['bed', 11.1, 7.46, 1.5, 2.0, 'S'], ['nightstand', 10.05, 6.67, .45, .42, 'S'], ['nightstand', 12.15, 6.67, .45, .42, 'S'], ['wardrobe', 11.68, 9.4, 1.6, .55, 'E'],
      ['toilet', 13.56, 8.9, .4, .65, 'E'], ['basin', 12.6, 10.13, .7, .5, 'N'], ['shower', 13.45, 9.95, .85, .85, 'E'], ['counter', 8.1, 13.0, 1.4, .6, 'N'], ['table', 3.3, 12.1, 2.2, 1.2, 'N']],
    open: [[6, 0, 6, 2.6], [0, 6.4, 3.6, 6.4], [6, 2.6, 7.4, 2.6], [7.4, 2.6, 9.8, 2.6], [7.4, 6.4, 7.4, 7.6]],
    door: [7.7, 0, 'S']},
  taiwan_2f: {W: 14, D: 10.5, real: '台湾山庄 · 巴厘香墅独栋 · 二层', area: '405 ㎡ + 地下室 147 ㎡', sub: '主卧套房（卧室 21.8 ㎡ · 衣帽间 · 主卫浴缸 · 南阳台）· 两间儿童房 · 家庭厅',
    ref: '照挂牌 405 ㎡ 自排',
    shell: [[0, 0], [14, 0], [14, 10.5], [0, 10.5]],
    rooms: [['客厅挑空', 0, 0, 6, 4.2], ['走廊', 6, 0, 9.8, 2.6, null, null, null, 1], ['楼梯', 7.4, 2.6, 9.8, 6.4, null, null, null, 1], ['', 6, 2.6, 7.4, 10.5, null, null, null, 1], ['家庭厅', 0, 4.2, 6, 6.4],
      ['儿童房', 0, 6.4, 3, 10.5], ['儿童房', 3, 6.4, 6, 10.5], ['儿童卫', 7.4, 6.4, 9.8, 10.5], ['主卧', 9.8, 0, 14, 5.2], ['主卫', 9.8, 5.2, 11.6, 10.5], ['衣帽间', 11.6, 5.2, 14, 10.5], ['阳台', 9.8, -1.4, 14, 0]],
    win: [[.4, 0, 5.6, 0], [6.6, 0, 9.2, 0], [.6, 10.5, 2.4, 10.5], [3.6, 10.5, 5.4, 10.5], [6.3, 10.5, 7.1, 10.5], [8.2, 10.5, 9.2, 10.5], [10.2, 10.5, 11.2, 10.5], [12.2, 10.5, 13.6, 10.5], [0, 1, 0, 3.4], [0, 4.6, 0, 5.9], [0, 7.0, 0, 8.6], [14, 1.6, 14, 3.8]],
    doors: [[10.4, 0, 13.4, 0, 0, 's'], [1.0, 6.4, 1.9, 6.4, 0, 1], [4.8, 6.4, 5.7, 6.4, 0, 1], [7.4, 8.4, 7.4, 9.2, 0, 1], [9.8, 1.0, 9.8, 1.9, 0, 1], [12.2, 5.2, 13.1, 5.2, 0, 1], [11.6, 6.0, 11.6, 6.8, 1, -1]],
    furn: [['sofa', 3.2, 5.89, 2.4, .9, 'N'], ['table', 3.2, 5.03, 1.0, .55, 'S'], ['stair', 8.6, 4.5, 2.4, 3.8, 'S'], ['plant', 9.4, .6, .45, .45, 'S'],
      ['bed', 1.12, 9.8, 1.2, 2.0, 'W'], ['desk', 2.68, 8.0, 1.0, .55, 'E'], ['wardrobe', 2.4, 6.73, 1.0, .55, 'S'],
      ['bed', 4.94, 9.8, 1.2, 2.0, 'E'], ['desk', 3.33, 8.0, 1.0, .55, 'W'], ['wardrobe', 3.6, 6.73, 1.0, .55, 'S'],
      ['basin', 8.7, 6.71, .8, .5, 'S'], ['toilet', 9.43, 7.7, .4, .65, 'E'], ['shower', 9.3, 9.9, .9, .9, 'E'],
      ['bed', 10.86, 3.9, 1.8, 2.0, 'W'], ['nightstand', 10.07, 2.65, .45, .42, 'W'], ['nightstand', 10.07, 4.98, .45, .42, 'W'], ['sofa', 13.48, 1.0, .85, .8, 'E'], ['counter', 13.66, 4.5, 1.0, .45, 'E'],
      ['wardrobe', 13.6, 8.0, 4.4, .55, 'E'], ['wardrobe', 12.3, 10.1, 1.2, .55, 'N'], ['tub', 10.24, 9.39, 1.95, .75, 'W'], ['basin', 10.11, 6.3, 1.2, .5, 'W'], ['toilet', 10.19, 7.65, .4, .65, 'W']],
    open: [[0, 4.2, 6, 4.2], [6, 0, 6, 4.2], [6, 4.2, 6, 6.4], [6, 2.6, 7.4, 2.6], [7.4, 2.6, 9.8, 2.6]]},
  taiwan_3f: {W: 14, D: 10.5, real: '台湾山庄 · 巴厘香墅独栋 · 三层', area: '405 ㎡ + 地下室 147 ㎡', sub: '书房 · 长辈房 · 茶室（功夫茶）· 健身房 · 西露台',
    ref: '照挂牌 405 ㎡ 自排',
    shell: [[1.6, 0], [14, 0], [14, 10.5], [1.6, 10.5]],
    rooms: [['露台', 0, 0, 1.6, 10.5], ['楼梯厅', 6, 0, 9.8, 2.6], ['楼梯', 7.4, 2.6, 9.8, 6.4, null, null, null, 1], ['', 6, 2.6, 7.4, 10.5, null, null, null, 1], ['书房', 1.6, 0, 6, 5], ['长辈房', 1.6, 5, 6, 10.5],
      ['卫生间', 7.4, 6.4, 9.8, 10.5], ['茶室', 9.8, 0, 14, 5.2], ['健身房', 9.8, 5.2, 14, 10.5]],
    win: [[2.4, 0, 5.2, 0], [6.6, 0, 9.2, 0], [10.4, 0, 13.2, 0], [2.8, 10.5, 5.0, 10.5], [8.2, 10.5, 9.2, 10.5], [10.6, 10.5, 13.2, 10.5], [1.6, 6.8, 1.6, 9.2], [14, 1.6, 14, 3.6], [14, 6.6, 14, 8.6]],
    doors: [[1.6, 1.0, 1.6, 3.0, 0, 's'], [6, .6, 6, 1.5, 1, -1], [6, 5.4, 6, 6.3, 1, -1], [7.4, 8.4, 7.4, 9.2, 0, 1], [9.8, 1.0, 9.8, 1.9, 0, 1], [10.4, 5.2, 11.3, 5.2, 0, 1]],
    furn: [['desk', 3.8, .42, 1.6, .6, 'S'], ['counter', 3.8, 4.78, 3.0, .34, 'N'], ['sofa', 5.54, 3.4, .85, .8, 'E'], ['stair', 8.6, 4.5, 2.4, 3.8, 'S'],
      ['bed', 3.8, 6.06, 1.5, 2.0, 'S'], ['nightstand', 2.6, 5.27, .45, .42, 'S'], ['nightstand', 5.0, 5.27, .45, .42, 'S'], ['wardrobe', 5.67, 8.8, 1.6, .55, 'E'], ['table', 3.0, 10.08, .9, .6, 'N'],
      ['table', 11.9, 2.6, 1.2, .6, 'S'], ['counter', 12.0, 4.97, 3.0, .34, 'N'], ['counter', 12.95, 7.1, 2.2, 1.1, 'E'], ['counter', 13.68, 9.6, 1.2, .4, 'E'],
      ['basin', 8.7, 6.71, .8, .5, 'S'], ['toilet', 9.43, 7.7, .4, .65, 'E'], ['shower', 9.3, 9.9, .9, .9, 'E'], ['sofa', .2, 6.2, 1.6, .8, 'W'], ['sofa', .2, 8.4, 1.6, .8, 'W'], ['plant', .4, .3, .5, .5, 'S']],
    open: [[6, 2.6, 7.4, 2.6], [7.4, 2.6, 8.6, 2.6]]},
  taiwan_b1: {W: 14, D: 10.5, real: '台湾山庄 · 巴厘香墅独栋 · 地下室', area: '地下室 147 ㎡', sub: '家庭影院（阶梯沙发 · 星空顶 · 能选片）· 电竞房 · 吧台休息区',
    ref: '照挂牌 405 ㎡ 自排',
    shell: [[0, 0], [14, 0], [14, 10.5], [0, 10.5]],
    rooms: [['家庭影院', 0, 0, 6, 10.5], ['楼梯厅', 6, 0, 9.8, 2.6], ['楼梯', 7.4, 2.6, 9.8, 6.4, null, null, null, 1], ['', 6, 2.6, 7.4, 6.4, null, null, null, 1], ['吧台休息区', 6, 6.4, 9.8, 10.5], ['电竞房', 9.8, 0, 14, 10.5]],
    win: [],
    doors: [[6, .8, 6, 1.8, 0, 1], [9.8, .9, 9.8, 1.8, 1, -1], [9.8, 6.5, 9.8, 8.1, 0, 's']],
    furn: [['sofa', 2.5, .7, 4.2, 1.0, 'S'], ['sofa', 2.5, 3.0, 4.2, 1.0, 'S'], ['sofa', 2.5, 4.85, 4.2, 1.0, 'S'], ['tv', 3.0, 10.2, 4.9, .3, 'N'], ['stair', 8.6, 4.5, 2.4, 3.8, 'S'],
      ['counter', 8.65, 8.6, 2.1, .6, 'S'], ['counter', 8.67, 10.13, 2.2, .5, 'N'], ['sofa', 6.46, 8.6, 1.8, .8, 'W'],
      ['desk', 13.47, 2.4, 1.6, .78, 'E'], ['desk', 13.47, 5.0, 1.6, .78, 'E'], ['desk', 13.47, 7.6, 1.6, .78, 'E'], ['counter', 10.12, 3.85, 2.0, .45, 'W'], ['counter', 11.6, .46, .72, .64, 'S'], ['sofa', 11.9, 9.9, 2.2, .85, 'N']],
    open: [[6, 2.6, 7.4, 2.6], [7.4, 2.6, 9.8, 2.6], [6, 6.4, 7.4, 6.4]]},
  // 生图建模 12-11 装修玩法：金尚小区 3 楼四种户型（家具是装修后的家具位，home_jinshang.js / decor_data.js 同一份坐标）
  jinshang: {W: 7.8, D: 8.4, real: '金尚小区 · A 户型 · 两房两厅', area: '建面约 65 ㎡', sub: '1998 年 7 层楼梯房 · 3 楼 · 一梯两户 · 南北通透 · 毛坯可装修',
    ref: '安居客 / 房天下 金尚小区挂牌户型（自排）', more: ['jinshang_b', 'jinshang_c', 'jinshang_d'],
    rooms: [['客餐厅', 0, 0, 4.4, 5.8], ['主卧', 4.4, 0, 7.8, 4], ['过道', 4.4, 4, 7.8, 5.4], ['次卧', 0, 5.8, 3, 8.4], ['厨房', 3, 5.8, 5.2, 8.4], ['卫生间', 5.2, 5.4, 7.8, 8.4], ['阳台', 0, -1.3, 4.4, 0]],
    win: [[0.5, 0, 3.9, 0], [5, 0, 7.2, 0], [0.7, 8.4, 2.3, 8.4], [3.6, 8.4, 4.8, 8.4], [6, 8.4, 6.8, 8.4], [0, 1.2, 0, 3.4], [0, 6.4, 0, 7.6]],
    doors: [[7.8, 4.2, 7.8, 5.1, 0, -1], [5, 4, 5.9, 4, 0, 1], [1.8, 5.8, 2.6, 5.8, 0, 1], [3.4, 5.8, 4.2, 5.8, 0, 1], [5.5, 5.4, 6.3, 5.4, 0, 1], [0.5, 0, 3.9, 0, 0, 's']],
    furn: [['sofa', 0.5, 2.6, 2.1, 0.88, 'W'], ['table', 1.45, 2.6, 1, 0.55, 'W'], ['counter', 4.19, 2.6, 1.7, 0.42, 'E'], ['dining', 2.4, 4.85, 1.3, 0.8, 'S'], ['washer', 4, -0.65, 0.6, 0.6, 'E'], ['bed', 6.73, 2, 1.5, 2.05, 'E'], ['nightstand', 7.56, 0.82, 0.45, 0.4, 'E'], ['nightstand', 7.56, 3.18, 0.45, 0.4, 'E'], ['wardrobe', 4.79, 2, 1.6, 0.58, 'W'], ['bed', 1.06, 7.6, 1.2, 2, 'W'], ['desk', 2.72, 6.75, 1, 0.55, 'E'], ['counter', 4.1, 8, 2, 0.6, 'N'], ['fridge', 3.37, 7.05, 0.62, 0.65, 'W'], ['basin', 5.48, 7, 0.6, 0.48, 'W'], ['toilet', 7.43, 7.5, 0.4, 0.65, 'E'], ['shower', 5.7, 7.9, 0.8, 0.8, 'N']],
    door: [7.8, 4.2, 'E']},
  jinshang_b: {W: 8.9, D: 8.4, real: '金尚小区 · B 户型 · 两房大客厅', area: '建面约 75 ㎡', sub: '1998 年 7 层楼梯房 · 3 楼 · 一梯两户 · 南北通透 · 毛坯可装修',
    ref: '安居客 / 房天下 金尚小区挂牌户型（自排）',
    rooms: [['客餐厅', 0, 0, 5, 6], ['主卧', 5, 0, 8.9, 4.2], ['过道', 5, 4.2, 8.9, 5.6], ['次卧', 0, 6, 3.2, 8.4], ['厨房', 3.2, 6, 5.6, 8.4], ['卫生间', 5.6, 5.6, 7.6, 8.4], ['洗衣间', 7.6, 5.6, 8.9, 8.4], ['阳台', 0, -1.3, 5, 0]],
    win: [[0.5, 0, 4.5, 0], [5.8, 0, 8.2, 0], [0.8, 8.4, 2.4, 8.4], [3.8, 8.4, 5, 8.4], [6.2, 8.4, 7, 8.4], [7.9, 8.4, 8.6, 8.4]],
    doors: [[8.9, 4.3, 8.9, 5.2, 0, -1], [5.7, 4.2, 6.6, 4.2, 0, 1], [2, 6, 2.8, 6, 0, 1], [3.6, 6, 4.4, 6, 0, 1], [5.9, 5.6, 6.7, 5.6, 0, 1], [7.8, 5.6, 8.6, 5.6, 0, 1], [0.5, 0, 4.5, 0, 0, 's']],
    furn: [['sofa', 0.5, 2.5, 2.3, 0.88, 'W'], ['table', 1.5, 2.5, 1, 0.55, 'W'], ['counter', 4.79, 2.4, 1.9, 0.42, 'E'], ['dining', 2.6, 5, 1.5, 0.8, 'S'], ['bed', 7.83, 2.1, 1.5, 2.05, 'E'], ['nightstand', 8.66, 0.92, 0.45, 0.4, 'E'], ['nightstand', 8.66, 3.28, 0.45, 0.4, 'E'], ['wardrobe', 5.39, 2.1, 1.6, 0.58, 'W'], ['bed', 1.06, 7.6, 1.2, 2, 'W'], ['desk', 2.92, 6.9, 1, 0.55, 'E'], ['counter', 4.4, 8, 2.2, 0.6, 'N'], ['fridge', 3.57, 7.15, 0.62, 0.65, 'W'], ['basin', 7.32, 6.35, 0.6, 0.48, 'E'], ['washer', 8.25, 7.95, 0.6, 0.6, 'N'], ['toilet', 7.23, 7.5, 0.4, 0.65, 'E'], ['shower', 6.05, 7.9, 0.8, 0.8, 'N']],
    door: [8.9, 4.3, 'E']},
  jinshang_c: {W: 9.4, D: 8.4, real: '金尚小区 · C 户型 · 小三房', area: '建面约 79 ㎡', sub: '1998 年 7 层楼梯房 · 3 楼 · 一梯两户 · 南北通透 · 毛坯可装修',
    ref: '安居客 / 房天下 金尚小区挂牌户型（自排）',
    rooms: [['主卧', 0, 0, 3.8, 4], ['走廊', 0, 4, 3.8, 5.8], ['书房', 0, 5.8, 2.6, 8.4], ['卫生间', 2.6, 5.8, 4.4, 8.4], ['厨房', 4.4, 5.8, 6.6, 8.4], ['次卧', 6.6, 5.8, 9.4, 8.4], ['客餐厅', 3.8, 0, 9.4, 5.8], ['阳台', 3.8, -1.3, 9.4, 0]],
    win: [[0.8, 0, 3, 0], [4.4, 0, 8.8, 0], [0.6, 8.4, 2, 8.4], [3.2, 8.4, 3.8, 8.4], [5, 8.4, 6.1, 8.4], [7.2, 8.4, 8.8, 8.4], [9.4, 5, 9.4, 7.2], [9.4, 0.6000000000000005, 9.4, 1.8000000000000007]],
    doors: [[0, 4.4, 0, 5.3, 0, 1], [2.6, 4, 3.4, 4, 0, 1], [0.6, 5.8, 1.4, 5.8, 0, 1], [2.9, 5.8, 3.6, 5.8, 0, 1], [4.8, 5.8, 5.6, 5.8, 0, 1], [7.6, 5.8, 8.4, 5.8, 0, 1], [4.4, 0, 8.8, 0, 0, 's']],
    furn: [['bed', 1.07, 1.9, 1.5, 2.05, 'W'], ['nightstand', 0.24, 0.72, 0.45, 0.4, 'W'], ['nightstand', 0.24, 3.08, 0.45, 0.4, 'W'], ['wardrobe', 3.51, 2, 1.6, 0.58, 'E'], ['desk', 1.3, 8, 1.2, 0.55, 'N'], ['wardrobe', 0.22, 6.9, 0.9, 0.35, 'W'], ['basin', 4.15, 6.35, 0.6, 0.48, 'E'], ['counter', 5.5, 8, 2, 0.6, 'N'], ['fridge', 6.27, 7, 0.62, 0.65, 'E'], ['bed', 8.38, 7.4, 1.2, 2, 'E'], ['desk', 6.88, 7.4, 1, 0.55, 'W'], ['sofa', 8.95, 2.4, 2.3, 0.88, 'E'], ['table', 7.9, 2.4, 1, 0.55, 'E'], ['counter', 4.01, 2.2, 1.9, 0.42, 'W'], ['dining', 6.3, 4.85, 1.5, 0.8, 'S'], ['washer', 9, -0.65, 0.6, 0.6, 'E'], ['toilet', 4.03, 7.5, 0.4, 0.65, 'E'], ['shower', 3.05, 7.9, 0.8, 0.8, 'N']],
    door: [0, 4.4, 'W']},
  jinshang_d: {W: 10.6, D: 8.4, real: '金尚小区 · D 户型 · 三房两厅', area: '建面约 89 ㎡', sub: '1998 年 7 层楼梯房 · 3 楼 · 一梯两户 · 南北通透 · 毛坯可装修',
    ref: '安居客 / 房天下 金尚小区挂牌户型（自排）',
    rooms: [['主卧', 0, 0, 3.8, 4.2], ['走廊', 0, 4.2, 3.8, 5.8], ['次卧', 0, 5.8, 3, 8.4], ['卫生间', 3, 5.8, 4.8, 8.4], ['客厅', 3.8, 0, 7.6, 5.8], ['次卧', 7.6, 0, 10.6, 4.2], ['餐厅', 7.6, 4.2, 10.6, 5.8], ['厨房', 4.8, 5.8, 7.2, 8.4], ['书房', 7.2, 5.8, 10.6, 8.4], ['阳台', 3.8, -1.3, 7.6, 0]],
    win: [[0.8, 0, 3, 0], [4.2, 0, 7.2, 0], [8, 0, 10, 0], [0.7, 8.4, 2.3, 8.4], [3.6, 8.4, 4.2, 8.4], [5.4, 8.4, 6.6, 8.4], [8, 8.4, 9.8, 8.4]],
    doors: [[0, 4.5, 0, 5.4, 0, 1], [2.6, 4.2, 3.4, 4.2, 0, 1], [0.5, 5.8, 1.3, 5.8, 0, 1], [3.2, 5.8, 3.8, 5.8, 0, 1], [5.2, 5.8, 6, 5.8, 0, 1], [8.4, 5.8, 9.2, 5.8, 0, 1], [8, 4.2, 8.8, 4.2, 0, 1], [4.2, 0, 7.2, 0, 0, 's']],
    furn: [['bed', 1.07, 2, 1.5, 2.05, 'W'], ['nightstand', 0.24, 0.82, 0.45, 0.4, 'W'], ['nightstand', 0.24, 3.18, 0.45, 0.4, 'W'], ['wardrobe', 3.51, 2.1, 1.6, 0.58, 'E'], ['bed', 1.06, 7.6, 1.2, 2, 'W'], ['desk', 2.72, 6.85, 1, 0.55, 'E'], ['basin', 4.55, 6.35, 0.6, 0.48, 'E'], ['sofa', 4.3, 2.6, 2.1, 0.88, 'W'], ['table', 5.3, 2.6, 1, 0.55, 'W'], ['counter', 7.39, 2.6, 1.7, 0.42, 'E'], ['washer', 7.2, -0.65, 0.6, 0.6, 'E'], ['bed', 9.58, 2.1, 1.2, 2, 'E'], ['desk', 7.88, 1.2, 1, 0.55, 'W'], ['dining', 9.1, 5, 1.4, 0.8, 'S'], ['counter', 6, 8, 2.2, 0.6, 'N'], ['fridge', 6.87, 7, 0.62, 0.65, 'E'], ['desk', 8.9, 8, 1.4, 0.55, 'N'], ['wardrobe', 10.4, 7, 0.9, 0.35, 'E'], ['toilet', 4.43, 7.6, 0.4, 0.65, 'E'], ['shower', 3.45, 7.9, 0.8, 0.8, 'N']],
    door: [0, 4.5, 'W']},
};

// ---------- 房子放大（生图建模 12-12）：makeWarp 见下面；户型图跟建模用同一套墙线换算 ----------
// ?oldhome：看放大前的样子（对比图用）
export const OLDHOME = typeof location !== 'undefined' && /[?&]oldhome\b/.test(location.search);
export function makeWarp(k = 1, LU = [], LV = [], R = .5) {
  if (OLDHOME) k = 1;
  let RIG = null;
  const near = (x, L) => {let best = null, bd = R; for (const w of L) {const d = Math.abs(x - w); if (d < bd) {bd = d; best = w;}} return best;};
  const pt = (x, L, i) => {if (RIG && RIG[i] !== null) return x + RIG[i]; const w = near(x, L); return w === null ? x * k : x + w * (k - 1);};
  const ext = (a, b, L, i) => {const lo = Math.min(a, b), hi = Math.max(a, b); let A, B;
    if (RIG && RIG[i] !== null) {A = lo + RIG[i]; B = hi + RIG[i];}
    else {const wa = near(lo, L), wb = near(hi, L);
      if (wa !== null && wb !== null) {A = lo + wa * (k - 1); B = hi + wb * (k - 1);}
      else if (wa !== null) {A = lo + wa * (k - 1); B = A + hi - lo;}
      else if (wb !== null) {B = hi + wb * (k - 1); A = B - (hi - lo);}
      else {const c = (lo + hi) / 2 * k; A = c - (hi - lo) / 2; B = c + (hi - lo) / 2;}}
    return a <= b ? [A, B] : [B, A];};
  const W = {k, LU, LV, u: x => pt(x, LU, 0), v: x => pt(x, LV, 1), eu: (a, b) => ext(a, b, LU, 0), ev: (a, b) => ext(a, b, LV, 1),
    // 门洞：不拉长，至少 0.9 宽，加宽时往离墙远的那边加
    door: (a, b, axis) => {if (k === 1 && !RIG) return [a, b]; const L = axis === 'u' ? LU : LV, i = axis === 'u' ? 0 : 1, w = b - a, nw = Math.max(w, .9);
      if (RIG && RIG[i] !== null) return [a + RIG[i], a + RIG[i] + nw];
      const wa = near(a, L), wb = near(b, L), [A, B] = ext(a, b, L, i);
      if (wa !== null && (wb === null || Math.abs(a - wa) <= Math.abs(b - wb))) {const a2 = a + wa * (k - 1); return [a2, a2 + nw];}
      if (wb !== null) {const b2 = b + wb * (k - 1); return [b2 - nw, b2];}
      const c = (A + B) / 2; return [c - nw / 2, c + nw / 2];},
    // 墙上的洞 [a, b, y0, y1, 类型, ...]：门（带门扇或窄于 1.4）→ door；窗、宽门洞 → 按比例
    op: (o, axis) => {const [a, b, y0, y1, kind] = o, r = o.slice(); if (k === 1 && !RIG) return r;
      if ((kind === 'door' && (o[5] || b - a < 1.4))) {[r[0], r[1]] = W.door(a, b, axis); if (y1 >= 1.9 && y1 < 2.1) r[3] = 2.1;}
      else if (RIG && RIG[axis === 'u' ? 0 : 1] !== null) {const d = RIG[axis === 'u' ? 0 : 1]; r[0] = a + d; r[1] = b + d;}
      else {r[0] = a * k; r[1] = b * k;}
      return r;},
    // ax：'uv' 两个方向都整组平移；'u' / 'v' 只锁这个方向（另一个方向照常放大，比如楼梯：宽度跟着放大，踏步方向不拉开）
    rigid: (u, v, fn, ax = 'uv') => {if (RIG) return fn(); RIG = [ax.includes('u') ? pt(u, LU, 0) - u : null, ax.includes('v') ? pt(v, LV, 1) - v : null]; try {return fn();} finally {RIG = null;}}};
  return W;
}

// 莲坂 ×1.3、上城 ×1.3、湖畔 ×1.12（总策划 12-12）；墙线和 home_<id>.js 里的一样（室内那部分）。门宽至少 0.9
export const SCALE = {
  lianban: {k: 1.3, u: [0, 2.9, 3.6, 5.1, 6.8, 7.8, 10.6], v: [-1.2, 0, 3.4, 3.6, 4.8, 5.4, 8], area: '建面约 105 ㎡（放大后）'},
  shangcheng: {k: 1.3, u: [0, 1.2, 2.8, 4.0, 7.4, 8.6, 9.0, 10.6, 11.6, 15.6], v: [0, 3.6, 4.1, 6.0, 8.6, 10.0], area: '建面约 185 ㎡（放大后）'},
  hupan: {k: 1.25, u: [0, 2.45, 3.8, 5.2, 6.9, 9.9, 12.3, 13.3, 14, 14.3, 16, 20, 22], v: [0, 2.0, 4.3, 5.2, 6.3, 7.6, 9.75, 10.5, 10.7], area: '建面约 265 ㎡（放大后）'},
};
for (const id in SCALE) {const P = PLANS[id], C = SCALE[id]; if (!P || OLDHOME) continue; const Wp = makeWarp(C.k, C.u, C.v);
  P.W = Wp.u(P.W); P.D = Wp.v(P.D); P.area = C.area;
  P.rooms = P.rooms.map(([n, u0, v0, u1, v1, ...r]) => {const [a, b] = Wp.eu(u0, u1), [c, d] = Wp.ev(v0, v1); return [n, a, c, b, d, ...r];});
  P.win = (P.win || []).map(([u0, v0, u1, v1]) => v0 === v1 ? [u0 * C.k, Wp.v(v0), u1 * C.k, Wp.v(v1)] : [Wp.u(u0), v0 * C.k, Wp.u(u1), v1 * C.k]);
  P.doors = (P.doors || []).map(([u0, v0, u1, v1, ...r]) => {const wide = r[1] === 0 || r[1] === 's';
    if (v0 === v1) {const [a, b] = wide ? [u0 * C.k, u1 * C.k] : Wp.door(u0, u1, 'u'); return [a, Wp.v(v0), b, Wp.v(v1), ...r];}
    const [a, b] = wide ? [v0 * C.k, v1 * C.k] : Wp.door(v0, v1, 'v'); return [Wp.u(u0), a, Wp.u(u1), b, ...r];});
  P.furn = (P.furn || []).map(([t, u, v, ...r]) => [t, Wp.u(u), Wp.v(v), ...r]);}

// 金尚 ×1.25（总策划 12-12）：一户一户按自己的墙线放大（阳台进深 1.3 不变）；home_jinshang.js 的 UNITS、decor_data.js 的 SLOTS、这里的户型图同一套换算
export const JS_K = OLDHOME ? 1 : 1.25;
export function jsWarp(rooms, W, D) {const U = new Set([0, W]), V = new Set([-1.3, 0, D]); for (const r of rooms) {U.add(r[1]); U.add(r[3]); V.add(r[2]); V.add(r[4]);}
  return makeWarp(JS_K, [...U].sort((a, b) => a - b), [...V].sort((a, b) => a - b));}
// 家具位 [{t, u, v, f}] → [[u, v]]：背后那面墙 1.3 米以内的贴着墙走（离墙距离不变），床头柜跟着最近的床走，其余照常放大
const JFC = {W: [1, 0], E: [-1, 0], S: [0, 1], N: [0, -1]};
export function jsFurn(Wp, rooms, items) {
  const inR = (r, u, v) => u >= r[1] - 1e-6 && u <= r[3] + 1e-6 && v >= r[2] - 1e-6 && v <= r[4] + 1e-6;
  const out = items.map(({u, v, f}) => {const F = JFC[f], r = F && rooms.find(q => q[0] !== '阳台' && inR(q, u, v)); let nu = Wp.u(u), nv = Wp.v(v);
    if (r) {if (F[0]) {const e = F[0] > 0 ? r[1] : r[3]; if (Math.abs(u - e) <= 1.3) nu = Wp.u(e) + u - e;} else {const e = F[1] > 0 ? r[2] : r[4]; if (Math.abs(v - e) <= 1.3) nv = Wp.v(e) + v - e;}}
    return [nu, nv];});
  items.forEach((x, i) => {if (x.t !== 'nightstand') return; let b = -1, bd = 9; items.forEach((y, j) => {if (/bed/.test(y.t)) {const d = Math.hypot(y.u - x.u, y.v - x.v); if (d < bd) {bd = d; b = j;}}});
    if (b >= 0) out[i] = [out[b][0] + x.u - items[b].u, out[b][1] + x.v - items[b].v];});
  return out;}
if (JS_K !== 1) for (const id of ['jinshang', 'jinshang_b', 'jinshang_c', 'jinshang_d']) {const P = PLANS[id]; if (!P) continue; const k = JS_K, R0 = P.rooms, Wp = jsWarp(R0, P.W, P.D);
  P.W = +(P.W * k).toFixed(3); P.D = +(P.D * k).toFixed(3); P.area = P.area.replace(/(\d+)\s*㎡/, (m, a) => `${Math.round(a * k * k)} ㎡（放大后）`);
  P.rooms = R0.map(([n, u0, v0, u1, v1, ...r]) => {const [a, b] = Wp.eu(u0, u1), [c, d] = Wp.ev(v0, v1); return [n, a, c, b, d, ...r];});
  P.win = (P.win || []).map(([u0, v0, u1, v1]) => v0 === v1 ? [u0 * k, Wp.v(v0), u1 * k, Wp.v(v1)] : [Wp.u(u0), v0 * k, Wp.u(u1), v1 * k]);
  P.doors = (P.doors || []).map(([u0, v0, u1, v1, ...r]) => {const wide = r[1] === 0 || r[1] === 's';
    if (v0 === v1) {const [a, b] = wide ? [u0 * k, u1 * k] : Wp.door(u0, u1, 'u'); return [a, Wp.v(v0), b, Wp.v(v1), ...r];}
    const [a, b] = wide ? [v0 * k, v1 * k] : Wp.door(v0, v1, 'v'); return [Wp.u(u0), a, Wp.u(u1), b, ...r];});
  const fo = jsFurn(Wp, R0, (P.furn || []).map(x => ({t: x[0], u: x[1], v: x[2], f: x[5]}))); P.furn = (P.furn || []).map((x, i) => [x[0], fo[i][0], fo[i][1], ...x.slice(3)]);
  if (P.door) P.door = [Wp.u(P.door[0]), Wp.door(P.door[1], P.door[1] + .9, 'v')[0], ...P.door.slice(2)];}

// ---------- 户型图（照贝壳 / 链家 / 安居客挂牌户型图的画法）----------
// 白底；粗黑实心墙（外墙厚、内墙薄）；窗是墙上留空 + 细三线；门画门扇 + 开启弧线，推拉门画两条错开的细框；阳台浅蓝底 + 外沿栏杆双线；
// 家具用简笔图标；每间写房间名 + 面积；四周标尺寸线（毫米）；右上指北针；底部写户型、建筑面积
// 数据（PLANS[id]）：rooms 房间矩形；win 窗 [u0, v0, u1, v1]；doors [u0, v0, u1, v1, 合页端 0/1, 开向 ±1 | 0 门洞 | 's' 推拉]；furn [类型, 中心 u, v, 宽, 深, 靠哪面墙 'N'|'S'|'E'|'W']
const CACHE = {};
const WET = /卫|厨|洗衣|储/, BAL = /阳台|露台|门廊|平台/, VOID = /挑空/;
function fmt(m) {return String(Math.round(m * 1000 / 10) * 10);}
export function planURL(id, title = '') {
  if (CACHE[id]) return CACHE[id];
  const P = PLANS[id]; if (!P) return '';
  const R = P.rooms, all = R.map(r => r.slice(1));
  const u0 = Math.min(0, ...all.map(r => r[0])), v0 = Math.min(0, ...all.map(r => r[1])), u1 = Math.max(P.W, ...all.map(r => r[2])), v1 = Math.max(P.D, ...all.map(r => r[3]));
  const Wc = 760, Hc = 700, padL = 78, padR = 82, padT = 132, padB = 122;
  const k = Math.min((Wc - padL - padR) / (u1 - u0), (Hc - padT - padB) / (v1 - v0));
  const ox = padL + ((Wc - padL - padR) - (u1 - u0) * k) / 2, oy = padT + ((Hc - padT - padB) - (v1 - v0) * k) / 2;
  const X = u => ox + (u - u0) * k, Y = v => oy + (v1 - v) * k;   // 北在上
  const c = document.createElement('canvas'); c.width = Wc; c.height = Hc; const q = c.getContext('2d');
  const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
  q.fillStyle = '#ffffff'; q.fillRect(0, 0, Wc, Hc);
  // 地面：木地板（卧室、客餐厅）浅木色带板缝；厨卫浅灰带砖缝；阳台浅蓝
  for (const [n, a, b, cc, d] of R) {const x = X(a), y = Y(d), w = (cc - a) * k, h = (d - b) * k;
    if (BAL.test(n)) {q.fillStyle = '#e3eff6'; q.fillRect(x, y, w, h); continue;}
    if (VOID.test(n)) {q.fillStyle = '#ffffff'; q.fillRect(x, y, w, h); q.strokeStyle = '#9a9a9a'; q.lineWidth = 1; q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y + h); q.moveTo(x + w, y); q.lineTo(x, y + h); q.stroke(); continue;}   // 挑空：画叉
    if (WET.test(n)) {q.fillStyle = '#eceeee'; q.fillRect(x, y, w, h); q.strokeStyle = 'rgba(0,0,0,.06)'; q.lineWidth = 1; const g = .6 * k; for (let t = x + g; t < x + w; t += g) {q.beginPath(); q.moveTo(t, y); q.lineTo(t, y + h); q.stroke();} for (let t = y + g; t < y + h; t += g) {q.beginPath(); q.moveTo(x, t); q.lineTo(x + w, t); q.stroke();} continue;}
    q.fillStyle = '#f6ecdc'; q.fillRect(x, y, w, h); q.strokeStyle = 'rgba(150,110,60,.09)'; q.lineWidth = 1; const g = .18 * k; for (let t = y + g; t < y + h; t += g) {q.beginPath(); q.moveTo(x, t); q.lineTo(x + w, t); q.stroke();}}
  // 墙：内墙（每间外框）薄，外墙（整户外轮廓）厚；阳台只画栏杆
  const ln0 = (x0, y0, x1, y1) => {q.beginPath(); q.moveTo(x0, y0); q.lineTo(x1, y1); q.stroke();};
  const tin = Math.max(4, .12 * k), tout = Math.max(7, .22 * k);
  q.strokeStyle = '#1e1e1e'; q.lineWidth = tin; q.lineCap = 'square';
  for (const [n, a, b, cc, d] of R) if (!BAL.test(n)) q.strokeRect(X(a), Y(d), (cc - a) * k, (d - b) * k);
  const isOutF = () => (a, b, cc, d) => EDG.some(([[x0, y0], [x1, y1]]) => b === d ? y0 === y1 && y0 === b && a >= Math.min(x0, x1) - 1e-6 && cc <= Math.max(x0, x1) + 1e-6 : x0 === x1 && x0 === a && b >= Math.min(y0, y1) - 1e-6 && d <= Math.max(y0, y1) + 1e-6);
  const SH = P.shell || [[0, 0], [P.W, 0], [P.W, P.D], [0, P.D]], EDG = SH.map((p, i) => [p, SH[(i + 1) % SH.length]]);   // 外墙轮廓（可以是带缩进的多边形）
  q.lineWidth = tout; q.lineJoin = 'miter'; q.beginPath(); SH.forEach(([u, v], i) => i ? q.lineTo(X(u), Y(v)) : q.moveTo(X(u), Y(v))); q.closePath(); q.stroke();
  const isOut = isOutF();
  for (const [n, a, b, cc, d] of R) if (BAL.test(n)) {   // 栏杆：不贴着户外墙的那几条边画细双线（第二条往阳台里收 4 像素）
    const onEnv = (p0, q0, p1, q1) => isOut(Math.min(p0, p1), Math.min(q0, q1), Math.max(p0, p1), Math.max(q0, q1));
    const cx = X((a + cc) / 2), cy = Y((b + d) / 2); q.strokeStyle = '#1e1e1e'; q.lineWidth = 1.4;
    for (const [p0, q0, p1, q1] of [[a, b, cc, b], [a, d, cc, d], [a, b, a, d], [cc, b, cc, d]]) {if (onEnv(p0, q0, p1, q1)) continue;
      const xa = X(p0), ya = Y(q0), xb = X(p1), yb = Y(q1), ix = q0 === q1 ? 0 : Math.sign(cx - xa) * 4, iy = q0 === q1 ? Math.sign(cy - ya) * 4 : 0;
      ln0(xa, ya, xb, yb); ln0(xa + ix, ya + iy, xb + ix, yb + iy);}}
  // 敞开的分界（客餐厅、过道）：把那段内墙用地板色抹掉
  for (const [a, b, cc, d] of P.open || []) {q.fillStyle = '#f6ecdc'; const t = tin + 2; if (b === d) q.fillRect(X(a) + tin / 2, Y(b) - t / 2, (cc - a) * k - tin, t); else q.fillRect(X(a) - t / 2, Y(d) + tin / 2, t, (d - b) * k - tin);}
  // 开洞：先用白色把墙抹掉一段，再画窗 / 门
  const gap = (a, b, cc, d, t) => {q.fillStyle = '#ffffff'; if (b === d) q.fillRect(X(a), Y(b) - t / 2 - 1, (cc - a) * k, t + 2); else q.fillRect(X(a) - t / 2 - 1, Y(d), t + 2, (d - b) * k);};
  for (const [a, b, cc, d] of P.win || []) {const t = isOut(a, b, cc, d) ? tout : tin; gap(a, b, cc, d, t); q.strokeStyle = '#1e1e1e'; q.lineWidth = 1.3;
    for (const o of [-t / 2, 0, t / 2]) {q.beginPath(); if (b === d) {q.moveTo(X(a), Y(b) + o); q.lineTo(X(cc), Y(b) + o);} else {q.moveTo(X(a) + o, Y(b)); q.lineTo(X(a) + o, Y(d));} q.stroke();}
    q.lineWidth = 2; q.beginPath(); if (b === d) {q.moveTo(X(a), Y(b) - t / 2); q.lineTo(X(a), Y(b) + t / 2); q.moveTo(X(cc), Y(b) - t / 2); q.lineTo(X(cc), Y(b) + t / 2);} else {q.moveTo(X(a) - t / 2, Y(b)); q.lineTo(X(a) + t / 2, Y(b)); q.moveTo(X(a) - t / 2, Y(d)); q.lineTo(X(a) + t / 2, Y(d));} q.stroke();}
  for (const [a, b, cc, d, hinge, side] of P.doors || []) {const t = isOut(a, b, cc, d) ? tout : tin; gap(a, b, cc, d, t); q.strokeStyle = '#1e1e1e';
    const hz = b === d, len = (hz ? cc - a : d - b) * k;
    if (side === 's') {q.lineWidth = 1.4; for (const [s0, s1, o] of [[0, .55, -t / 4], [.45, 1, t / 4]]) {q.beginPath(); if (hz) {q.rect(X(a) + len * s0, Y(b) + o - 2, len * (s1 - s0), 4);} else {q.rect(X(a) + o - 2, Y(d) + len * s0, 4, len * (s1 - s0));} q.stroke();} continue;}
    if (!side) continue;
    // 合页点、门扇方向（屏幕坐标里：v 往北 = y 变小）
    const hx = hz ? X(hinge ? cc : a) : X(a), hy = hz ? Y(b) : Y(hinge ? d : b), dirx = hz ? (hinge ? -1 : 1) : 0, diry = hz ? 0 : (hinge ? 1 : -1), px = hz ? 0 : side, py = hz ? -side : 0;
    q.lineWidth = 2; q.beginPath(); q.moveTo(hx, hy); q.lineTo(hx + px * len, hy + py * len); q.stroke();
    const a0 = Math.atan2(diry, dirx), a1 = Math.atan2(py, px); let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    q.lineWidth = 1; q.setLineDash([4, 3]); q.beginPath(); q.arc(hx, hy, len, a0, a1, da < 0); q.stroke(); q.setLineDash([]);}
  // 家具简笔图标：局部坐标里靠墙那边在上（y 从 0 到 d），再按靠哪面墙转
  const ROT = {N: 0, E: Math.PI / 2, S: Math.PI, W: -Math.PI / 2};
  const ln = (pts, close) => {q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); if (close) q.closePath(); q.stroke();};
  const rr = (x, y, w, h, r) => {q.beginPath(); q.roundRect ? q.roundRect(x, y, w, h, r) : q.rect(x, y, w, h); q.stroke();};
  const ICON = {
    bed: (w, d) => {rr(-w / 2, 0, w, d, 3); const n = w > 1.3 * k ? 2 : 1, pw = (w - 12) / n; for (let i = 0; i < n; i++) rr(-w / 2 + 6 + i * pw + 2, 6, pw - 4, d * .14, 4); ln([[-w / 2, d * .32], [w / 2, d * .32]]); ln([[-w / 2, d * .32], [w / 2 - w * .3, d * .45], [w / 2, d * .32]]);},
    sofa: (w, d) => {rr(-w / 2, 0, w, d, 4); ln([[-w / 2 + d * .2, d * .3], [w / 2 - d * .2, d * .3]]); ln([[-w / 2 + d * .2, d * .3], [-w / 2 + d * .2, d]]); ln([[w / 2 - d * .2, d * .3], [w / 2 - d * .2, d]]); const n = Math.max(1, Math.round(w / (.7 * k))); for (let i = 1; i < n; i++) {const x = -w / 2 + d * .2 + (w - d * .4) * i / n; ln([[x, d * .3], [x, d]]);}},
    dining: (w, d) => {rr(-w / 2, 0, w, d, 2); const cw = .42 * k, n = Math.max(1, Math.round(w / (.75 * k))); for (let i = 0; i < n; i++) {const x = -w / 2 + w * (i + .5) / n - cw / 2; rr(x, -cw * .9, cw, cw * .7, 3); rr(x, d + cw * .2, cw, cw * .7, 3);}},
    table: (w, d) => rr(-w / 2, 0, w, d, 3),
    tv: (w, d) => {q.fillStyle = '#1e1e1e'; q.fillRect(-w / 2, 0, w, Math.max(3, d * .25)); rr(-w / 2, 0, w, d, 1);},
    toilet: (w, d) => {rr(-w / 2, 0, w, d * .32, 2); q.beginPath(); q.ellipse(0, d * .32 + d * .32, w * .4, d * .32, 0, 0, Math.PI * 2); q.stroke();},
    basin: (w, d) => {rr(-w / 2, 0, w, d, 3); const n = w > .95 * k ? 2 : 1; for (let i = 0; i < n; i++) {q.beginPath(); q.ellipse(-w / 2 + w * (i + .5) / n, d * .55, Math.min(w / n * .32, d * .38), d * .3, 0, 0, Math.PI * 2); q.stroke();}},
    shower: (w, d) => {rr(-w / 2, 0, w, d, 1); ln([[-w / 2, 0], [w / 2, d]]); ln([[w / 2, 0], [-w / 2, d]]); q.beginPath(); q.arc(0, d / 2, Math.min(w, d) * .14, 0, Math.PI * 2); q.stroke();},
    tub: (w, d) => {rr(-w / 2, 0, w, d, 4); rr(-w / 2 + 5, 5, w - 10, d - 10, Math.min(w, d) * .3);},
    stove: (w, d) => {rr(-w / 2, 0, w, d, 1); for (const x of [-.18 * k, .18 * k]) {q.beginPath(); q.arc(x, d * .5, Math.min(.11 * k, d * .3), 0, Math.PI * 2); q.stroke();}},
    sink: (w, d) => {rr(-w / 2, 0, w, d, 1); rr(-.25 * k, d * .2, .5 * k, d * .6, 4);},
    counter: (w, d) => rr(-w / 2, 0, w, d, 1),
    wardrobe: (w, d) => {rr(-w / 2, 0, w, d, 1); ln([[-w / 2, 0], [w / 2, d]]); q.setLineDash([3, 3]); ln([[-w / 2, d / 2], [w / 2, d / 2]]); q.setLineDash([]);},
    fridge: (w, d) => {rr(-w / 2, 0, w, d, 2); ln([[-w / 2, 0], [w / 2, d]]); ln([[w / 2, 0], [-w / 2, d]]);},
    washer: (w, d) => {rr(-w / 2, 0, w, d, 2); q.beginPath(); q.arc(0, d * .55, Math.min(w, d) * .3, 0, Math.PI * 2); q.stroke();},
    desk: (w, d) => {rr(-w / 2, 0, w, d, 1); rr(-.22 * k, d + .1 * k, .44 * k, .4 * k, 4);},
    nightstand: (w, d) => {rr(-w / 2, 0, w, d, 1); q.beginPath(); q.arc(0, d / 2, Math.min(w, d) * .25, 0, Math.PI * 2); q.stroke();},
    plant: (w, d) => {q.beginPath(); q.arc(0, d / 2, w / 2, 0, Math.PI * 2); q.stroke(); for (let i = 0; i < 6; i++) {const a = i * Math.PI / 3; ln([[0, d / 2], [Math.cos(a) * w * .45, d / 2 + Math.sin(a) * w * .45]]);}},
    stair: (w, d) => {rr(-w / 2, 0, w, d, 1); const n = Math.round(d / (.27 * k)); for (let i = 1; i < n; i++) ln([[-w / 2, d * i / n], [w / 2, d * i / n]]); if (w > 1.8 * k) {q.fillStyle = '#4a4a4a'; q.fillRect(-.1 * k, 0, .2 * k, d * .75);}},   // 楼梯：踏步线，双跑中间一道隔墙
    car: (w, d) => {rr(-w / 2, 0, w, d, w * .25); rr(-w / 2 + w * .1, d * .28, w * .8, d * .42, 6); ln([[-w / 2 + w * .1, d * .4], [w / 2 - w * .1, d * .4]]);},
    island: (w, d) => {rr(-w / 2, 0, w, d, 2); for (const x of [-w / 3, 0, w / 3]) {q.beginPath(); q.arc(x, d + .28 * k, .17 * k, 0, Math.PI * 2); q.stroke();}},
  };
  q.strokeStyle = '#4a4a4a'; q.lineWidth = 1.2;
  for (const [t, u, v, w, d, back] of P.furn || []) {const f = ICON[t]; if (!f) continue; q.save(); q.translate(X(u), Y(v)); q.rotate(ROT[back || 'N']); q.translate(0, -d * k / 2); q.fillStyle = '#ffffff'; q.fillRect(-w * k / 2, 0, w * k, d * k); f(w * k, d * k); q.restore();}
  // 房间名 + 面积
  q.textAlign = 'center'; q.textBaseline = 'middle';
  for (const [n, a, b, cc, d, lu, lv, ov, bare] of R) {const cx = X(lu != null ? lu : (a + cc) / 2), cy = Y(lv != null ? lv : (b + d) / 2), ar = ov || (cc - a) * (d - b), small = bare || Math.min(cc - a, d - b) * k < 78;
    if (bare) {q.fillStyle = '#6a6a6a'; q.font = `12px ${FONT}`; q.fillText(n, cx, cy); continue;}
    const t1 = n, t2 = ar.toFixed(1) + '㎡'; q.font = `600 ${small ? 13 : 16}px ${FONT}`; const tw = Math.max(q.measureText(t1).width, 40) + 10;
    q.fillStyle = 'rgba(255,255,255,.78)'; q.fillRect(cx - tw / 2, cy - (small ? 17 : 20), tw, small ? 33 : 40);
    q.fillStyle = '#1e1e1e'; q.fillText(t1, cx, cy - (small ? 7 : 8)); q.fillStyle = '#6a6a6a'; q.font = `${small ? 11 : 13}px ${FONT}`; q.fillText(t2, cx, cy + (small ? 9 : 11));}
  // 尺寸线：上下按碰到外墙的房间分段，左右同理，最外再标总长（毫米）
  q.strokeStyle = '#7a7a7a'; q.fillStyle = '#5a5a5a'; q.lineWidth = 1; q.font = `11px ${FONT}`;
  const inR = R.filter(r => !BAL.test(r[0]));
  const ovl = (p0, p1, q0, q1) => Math.min(p1, q1) - Math.max(p0, q0) > 1e-6;
  const brk = (edge) => {const s = new Set(); for (const r of inR) {const [, a, b, cc, d] = r;
      const hid = inR.some(o => o !== r && (edge === 'N' ? o[2] >= d - 1e-6 && ovl(a, cc, o[1], o[3]) : edge === 'S' ? o[4] <= b + 1e-6 && ovl(a, cc, o[1], o[3]) : edge === 'W' ? o[3] <= a + 1e-6 && ovl(b, d, o[2], o[4]) : o[1] >= cc - 1e-6 && ovl(b, d, o[2], o[4])));
      if (hid) continue; if (edge === 'N' || edge === 'S') {s.add(a); s.add(cc);} else {s.add(b); s.add(d);}}
    return [...s].sort((x, y) => x - y);};
  const dimH = (xs, y, tick) => {for (let i = 0; i < xs.length; i++) {q.beginPath(); q.moveTo(X(xs[i]), y - tick); q.lineTo(X(xs[i]), y + tick); q.stroke();} q.beginPath(); q.moveTo(X(xs[0]), y); q.lineTo(X(xs[xs.length - 1]), y); q.stroke();
    for (let i = 0; i + 1 < xs.length; i++) if ((xs[i + 1] - xs[i]) * k > 26) q.fillText(fmt(xs[i + 1] - xs[i]), (X(xs[i]) + X(xs[i + 1])) / 2, y - 8);};
  const dimV = (vs, x, tick) => {for (const v of vs) {q.beginPath(); q.moveTo(x - tick, Y(v)); q.lineTo(x + tick, Y(v)); q.stroke();} q.beginPath(); q.moveTo(x, Y(vs[0])); q.lineTo(x, Y(vs[vs.length - 1])); q.stroke();
    for (let i = 0; i + 1 < vs.length; i++) if ((vs[i + 1] - vs[i]) * k > 26) {q.save(); q.translate(x - 8, (Y(vs[i]) + Y(vs[i + 1])) / 2); q.rotate(-Math.PI / 2); q.fillText(fmt(vs[i + 1] - vs[i]), 0, 0); q.restore();}};
  const yN = Y(v1) - 22, yS = Y(v0) + 22, xW = X(u0) - 22, xE = X(u1) + 22;
  dimH(brk('N'), yN, 4); dimH([0, P.W], yN - 22, 4); dimH(brk('S'), yS, 4); dimH([0, P.W], yS + 22, 4);
  dimV(brk('W'), xW, 4); dimV([0, P.D], xW - 22, 4); dimV(brk('E'), xE + 14, 4); dimV([0, P.D], xE + 36, 4);
  // 入户：门里面画一个往里指的红箭头 + 「入户」
  if (P.door) {const [du, dv, side] = P.door, dx = side === 'E' ? -1 : side === 'W' ? 1 : 0, dy = side === 'S' ? -1 : side === 'N' ? 1 : 0, x = X(du) + dx * 10, y = Y(dv) + dy * 10, L = 24;
    q.fillStyle = '#c0392b'; q.strokeStyle = '#c0392b'; q.lineWidth = 3; q.beginPath(); q.moveTo(x, y); q.lineTo(x + dx * L, y + dy * L); q.stroke();
    q.beginPath(); q.moveTo(x + dx * (L + 9), y + dy * (L + 9)); q.lineTo(x + dx * L - dy * 7, y + dy * L + dx * 7); q.lineTo(x + dx * L + dy * 7, y + dy * L - dx * 7); q.fill();
    q.font = `600 12px ${FONT}`; q.fillText('入户', x + dx * (L + 4) + (dy ? 24 : 0), y + dy * (L + 4) + (dx ? 16 : 0));}
  // 指北针（右上）
  {const cx = Wc - 40, cy = 44, r = 20; q.strokeStyle = '#1e1e1e'; q.lineWidth = 1.5; q.beginPath(); q.arc(cx, cy, r, 0, Math.PI * 2); q.stroke();
    q.fillStyle = '#1e1e1e'; q.beginPath(); q.moveTo(cx, cy - r + 3); q.lineTo(cx - 7, cy + 8); q.lineTo(cx, cy + 3); q.closePath(); q.fill(); q.fillStyle = '#ffffff'; q.beginPath(); q.moveTo(cx, cy - r + 3); q.lineTo(cx + 7, cy + 8); q.lineTo(cx, cy + 3); q.closePath(); q.fill(); q.strokeStyle = '#1e1e1e'; q.lineWidth = 1; q.stroke();
    q.fillStyle = '#1e1e1e'; q.font = `700 13px ${FONT}`; q.fillText('N', cx, cy - r - 9);}
  // 标题、底部信息栏
  q.textAlign = 'left'; q.fillStyle = '#1e1e1e'; q.font = `700 20px ${FONT}`; q.fillText(title || P.real.split(' · ')[0], 22, 30); q.font = `13px ${FONT}`; q.fillStyle = '#6a6a6a'; q.fillText(P.sub, 22, 54);
  q.fillStyle = '#f4f4f4'; q.fillRect(0, Hc - 46, Wc, 46); q.fillStyle = '#1e1e1e'; q.font = `700 16px ${FONT}`; const rt = (P.real.split(' · ')[1] || '');
  q.fillText(rt, 22, Hc - 23); const w1 = q.measureText(rt).width; q.fillStyle = '#c0392b'; q.fillText(P.area, 22 + w1 + 20, Hc - 23);
  q.textAlign = 'right'; q.fillStyle = '#8a8a8a'; q.font = `11px ${FONT}`; q.fillText(P.ref ? '参考：' + P.ref : '户型示意，以实际为准', Wc - 18, Hc - 23);
  return CACHE[id] = c.toDataURL('image/png');
}
