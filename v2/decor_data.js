// ---------- 装修数据（生图建模 · 装修玩法，2026-12-11）----------
// 金尚小区四种户型的固定家具位、四种风格、价钱。home_jinshang.js（摆家具）、「网购」的装修 / 家电页签、户型图共用这一份。
// 家具位：[id, 房间, 类型, u, v, 靠哪面墙（W/E/S/N = 背靠西/东/南/北墙）, 宽（可省，默认看类型）]；坐标是这一户自己的（u 从西墙、v 从南墙算起，米）
// 价钱：家具 = 类型底价 × 风格倍数；硬装 = 房间面积 × 每平米底价 × 风格倍数；家电不分风格，一口价。
// 宠物用品以后也走这套：TYPES 里加 kind: 'pet' 的类型，SLOTS 里不用写（不占家具位），下单走同一个 ctx.decor.order。

export const STYLES = {
  modern: {n: '现代', mult: 1.0, sub: '白、灰、黑 · 直线条 · 细金属腿', c: {main: '#e9e9e6', dark: '#2b2d30', wood: '#8f8f8c', soft: '#9aa0a6', metal: '#1c1c1c', accent: '#d65a31'}},
  wood: {n: '原木', mult: .85, sub: '浅橡木 · 圆角 · 棉麻', c: {main: '#d8bc94', dark: '#9b7650', wood: '#c9a575', soft: '#e8dfcf', metal: '#b08860', accent: '#7c9a6a'}},
  chinese: {n: '中式', mult: 1.3, sub: '深胡桃木 · 回纹格栅 · 圈椅', c: {main: '#5a3424', dark: '#3a1f14', wood: '#6b3e26', soft: '#c8b48a', metal: '#b08a3e', accent: '#a8322a'}},
  luxe: {n: '轻奢', mult: 1.8, sub: '大理石 · 金边 · 丝绒 · 曲线', c: {main: '#f2efea', dark: '#23262d', wood: '#3b3f48', soft: '#2f5a5a', metal: '#c9a45a', accent: '#7a2f45'}},
};
export const STYLE_ORDER = ['modern', 'wood', 'chinese', 'luxe'];

// 类型：n 名字、p 底价（现代）、w/d 尺寸、plan 户型图里画成什么、kind：furn 家具（分风格）/ app 家电（不分风格）/ finish 硬装
export const TYPES = {
  finish: {n: '硬装', kind: 'finish', p: 4, per: '㎡', sub: '地面 + 墙面 + 吊灯 + 窗帘'},
  bed2: {n: '双人床', kind: 'furn', p: 110, w: 1.5, d: 2.05, plan: 'bed'},
  bed1: {n: '单人床', kind: 'furn', p: 75, w: 1.2, d: 2.0, plan: 'bed'},
  nightstand: {n: '床头柜', kind: 'furn', p: 18, w: .45, d: .4, plan: 'nightstand'},
  wardrobe: {n: '衣柜', kind: 'furn', p: 85, w: 1.6, d: .58, plan: 'wardrobe'},
  sofa: {n: '沙发', kind: 'furn', p: 120, w: 2.1, d: .88, plan: 'sofa'},
  ctable: {n: '茶几', kind: 'furn', p: 35, w: 1.0, d: .55, plan: 'table'},
  tvstand: {n: '电视柜', kind: 'furn', p: 45, w: 1.7, d: .42, plan: 'counter'},
  dining: {n: '餐桌椅', kind: 'furn', p: 70, w: 1.3, d: .8, plan: 'dining'},
  desk: {n: '书桌椅', kind: 'furn', p: 55, w: 1.1, d: .55, plan: 'desk'},
  shelf: {n: '书架', kind: 'furn', p: 40, w: .9, d: .35, plan: 'wardrobe'},
  kitchen: {n: '橱柜', kind: 'furn', p: 130, w: 2.0, d: .6, plan: 'counter', sub: '台面 + 灶台 + 油烟机'},
  vanity: {n: '浴室柜', kind: 'furn', p: 60, w: .7, d: .48, plan: 'basin', sub: '洗手盆 + 镜柜'},
  // 家电：on 装在哪个家具位上（没有就自己占一个位）；用法在第四批接上
  tv: {n: '电视', kind: 'app', p: 160, on: 'tvstand', sub: '能看节目'},
  console: {n: '游戏机', kind: 'app', p: 120, on: 'tvstand', sub: '接电视打游戏'},
  fridge: {n: '冰箱', kind: 'app', p: 130, w: .62, d: .65, plan: 'fridge', sub: '放菜市场买的食材'},
  ac: {n: '空调', kind: 'app', p: 90, w: .9, d: .22, sub: '开了有风有声音'},
  washer: {n: '洗衣机', kind: 'app', p: 90, w: .6, d: .6, plan: 'washer', sub: '洗衣服会转'},
  vacuum: {n: '扫地机器人', kind: 'app', p: 70, w: .35, d: .35, sub: '自己在屋里跑'},
  heater: {n: '热水器', kind: 'app', p: 55, w: .45, d: .4, sub: '热水澡多加体力'},
};

// 四种户型的家具位（u, v 是这一户自己的坐标，和 home_jinshang.js 的 UNITS 一致）
export const SLOTS = {
  A: [
    ['a_lv_f', '客餐厅', 'finish', 2.2, 2.9], ['a_sofa', '客餐厅', 'sofa', .5, 2.6, 'W'], ['a_ct', '客餐厅', 'ctable', 1.45, 2.6, 'W'], ['a_tvs', '客餐厅', 'tvstand', 4.19, 2.6, 'E'], ['a_din', '客餐厅', 'dining', 2.4, 4.85, 'S'],
    ['a_ac1', '客餐厅', 'ac', 4.29, 1.0, 'E'], ['a_vac', '客餐厅', 'vacuum', .3, 5.5, 'W'], ['a_tv', '客餐厅', 'tv', 4.19, 2.6, 'E'], ['a_gm', '客餐厅', 'console', 4.19, 2.6, 'E'], ['a_wash', '阳台', 'washer', 4.0, -.65, 'E'],
    ['a_mb_f', '主卧', 'finish', 6.1, 2.0], ['a_bed', '主卧', 'bed2', 6.73, 2.0, 'E'], ['a_ns1', '主卧', 'nightstand', 7.56, .82, 'E'], ['a_ns2', '主卧', 'nightstand', 7.56, 3.18, 'E'], ['a_wr', '主卧', 'wardrobe', 4.79, 2.0, 'W'], ['a_ac2', '主卧', 'ac', 7.69, 2.0, 'E'],
    ['a_sb_f', '次卧', 'finish', 1.5, 7.1], ['a_bed2', '次卧', 'bed1', 1.06, 7.6, 'W'], ['a_desk', '次卧', 'desk', 2.72, 6.75, 'E', 1.0],
    ['a_kt_f', '厨房', 'finish', 4.1, 7.1], ['a_kit', '厨房', 'kitchen', 4.1, 8.0, 'N'], ['a_fr', '厨房', 'fridge', 3.37, 7.05, 'W'],
    ['a_ba_f', '卫生间', 'finish', 6.5, 6.9], ['a_van', '卫生间', 'vanity', 5.48, 7.0, 'W', .6], ['a_ht', '卫生间', 'heater', 7.6, 6.2, 'E'],
  ],
  B: [
    ['b_lv_f', '客餐厅', 'finish', 2.5, 3.0], ['b_sofa', '客餐厅', 'sofa', .5, 2.5, 'W', 2.3], ['b_ct', '客餐厅', 'ctable', 1.5, 2.5, 'W'], ['b_tvs', '客餐厅', 'tvstand', 4.79, 2.4, 'E', 1.9], ['b_din', '客餐厅', 'dining', 2.6, 5.0, 'S', 1.5],
    ['b_ac1', '客餐厅', 'ac', 4.89, .9, 'E'], ['b_vac', '客餐厅', 'vacuum', .3, 5.6, 'W'], ['b_tv', '客餐厅', 'tv', 4.79, 2.4, 'E'], ['b_gm', '客餐厅', 'console', 4.79, 2.4, 'E'],
    ['b_mb_f', '主卧', 'finish', 6.95, 2.1], ['b_bed', '主卧', 'bed2', 7.83, 2.1, 'E'], ['b_ns1', '主卧', 'nightstand', 8.66, .92, 'E'], ['b_ns2', '主卧', 'nightstand', 8.66, 3.28, 'E'], ['b_wr', '主卧', 'wardrobe', 5.39, 2.1, 'W'], ['b_ac2', '主卧', 'ac', 8.79, 2.1, 'E'],
    ['b_sb_f', '次卧', 'finish', 1.6, 7.2], ['b_bed2', '次卧', 'bed1', 1.06, 7.6, 'W'], ['b_desk', '次卧', 'desk', 2.92, 6.9, 'E', 1.0],
    ['b_kt_f', '厨房', 'finish', 4.4, 7.2], ['b_kit', '厨房', 'kitchen', 4.4, 8.0, 'N', 2.2], ['b_fr', '厨房', 'fridge', 3.57, 7.15, 'W'],
    ['b_ba_f', '卫生间', 'finish', 6.6, 7.0], ['b_van', '卫生间', 'vanity', 7.32, 6.35, 'E', .6], ['b_ht', '卫生间', 'heater', 5.7, 6.6, 'W'],
    ['b_ld_f', '洗衣间', 'finish', 8.25, 7.0], ['b_wash', '洗衣间', 'washer', 8.25, 7.95, 'N'],
  ],
  C: [
    ['c_mb_f', '主卧', 'finish', 1.9, 2.0], ['c_bed', '主卧', 'bed2', 1.07, 1.9, 'W'], ['c_ns1', '主卧', 'nightstand', .24, .72, 'W'], ['c_ns2', '主卧', 'nightstand', .24, 3.08, 'W'], ['c_wr', '主卧', 'wardrobe', 3.51, 2.0, 'E'], ['c_ac2', '主卧', 'ac', .11, 1.9, 'W'],
    ['c_st_f', '书房', 'finish', 1.3, 7.1], ['c_desk', '书房', 'desk', 1.3, 8.0, 'N', 1.2], ['c_shelf', '书房', 'shelf', .22, 6.9, 'W'],
    ['c_ba_f', '卫生间', 'finish', 3.5, 7.1], ['c_van', '卫生间', 'vanity', 4.15, 6.35, 'E', .6], ['c_ht', '卫生间', 'heater', 2.7, 6.6, 'W'],
    ['c_kt_f', '厨房', 'finish', 5.5, 7.1], ['c_kit', '厨房', 'kitchen', 5.5, 8.0, 'N'], ['c_fr', '厨房', 'fridge', 6.27, 7.0, 'E'],
    ['c_sb_f', '次卧', 'finish', 8.0, 7.1], ['c_bed2', '次卧', 'bed1', 8.38, 7.4, 'E'], ['c_desk2', '次卧', 'desk', 6.88, 7.4, 'W', 1.0],
    ['c_lv_f', '客餐厅', 'finish', 6.6, 2.9], ['c_sofa', '客餐厅', 'sofa', 8.95, 2.4, 'E', 2.3], ['c_ct', '客餐厅', 'ctable', 7.9, 2.4, 'E'], ['c_tvs', '客餐厅', 'tvstand', 4.01, 2.2, 'W', 1.9], ['c_din', '客餐厅', 'dining', 6.3, 4.85, 'S', 1.5],
    ['c_ac1', '客餐厅', 'ac', 9.29, .9, 'E'], ['c_vac', '客餐厅', 'vacuum', 4.1, 5.5, 'W'], ['c_tv', '客餐厅', 'tv', 4.01, 2.2, 'W'], ['c_gm', '客餐厅', 'console', 4.01, 2.2, 'W'], ['c_wash', '阳台', 'washer', 9.0, -.65, 'E'],
  ],
  D: [
    ['d_mb_f', '主卧', 'finish', 1.9, 2.1], ['d_bed', '主卧', 'bed2', 1.07, 2.0, 'W'], ['d_ns1', '主卧', 'nightstand', .24, .82, 'W'], ['d_ns2', '主卧', 'nightstand', .24, 3.18, 'W'], ['d_wr', '主卧', 'wardrobe', 3.51, 2.1, 'E'], ['d_ac2', '主卧', 'ac', .11, 2.0, 'W'],
    ['d_sb_f', '次卧', 'finish', 1.5, 7.1], ['d_bed2', '次卧', 'bed1', 1.06, 7.6, 'W'], ['d_desk', '次卧', 'desk', 2.72, 6.85, 'E', 1.0],
    ['d_ba_f', '卫生间', 'finish', 3.9, 7.1], ['d_van', '卫生间', 'vanity', 4.55, 6.35, 'E', .6], ['d_ht', '卫生间', 'heater', 3.1, 6.6, 'W'],
    ['d_lv_f', '客厅', 'finish', 5.7, 2.9], ['d_sofa', '客厅', 'sofa', 4.3, 2.6, 'W'], ['d_ct', '客厅', 'ctable', 5.3, 2.6, 'W'], ['d_tvs', '客厅', 'tvstand', 7.39, 2.6, 'E'], ['d_ac1', '客厅', 'ac', 7.49, 1.0, 'E'],
    ['d_vac', '客厅', 'vacuum', 4.1, 5.45, 'W'], ['d_tv', '客厅', 'tv', 7.39, 2.6, 'E'], ['d_gm', '客厅', 'console', 7.39, 2.6, 'E'], ['d_wash', '阳台', 'washer', 7.2, -.65, 'E'],
    ['d_s2_f', '次卧', 'finish', 9.1, 2.1], ['d_bed3', '次卧', 'bed1', 9.58, 2.1, 'E'], ['d_desk3', '次卧', 'desk', 7.88, 1.2, 'W', 1.0],
    ['d_dn_f', '餐厅', 'finish', 9.1, 5.0], ['d_din', '餐厅', 'dining', 9.1, 5.0, 'S', 1.4],
    ['d_kt_f', '厨房', 'finish', 6.0, 7.1], ['d_kit', '厨房', 'kitchen', 6.0, 8.0, 'N', 2.2], ['d_fr', '厨房', 'fridge', 6.87, 7.0, 'E'],
    ['d_sd_f', '书房', 'finish', 8.9, 7.1], ['d_desk2', '书房', 'desk', 8.9, 8.0, 'N', 1.4], ['d_shelf', '书房', 'shelf', 10.4, 7.0, 'E'],
  ],
};

// 房间面积（硬装按面积算钱）：从 home_jinshang.js 的 UNITS.rooms 算，这里只要名字 → 面积，外面传进来
export function slotPrice(slot, style, area = 0) {const t = TYPES[slot[2]]; if (!t) return 0; if (t.kind === 'app') return t.p; const m = STYLES[style] ? STYLES[style].mult : 1;
  return Math.round((t.kind === 'finish' ? t.p * area : t.p) * m);}
// 全屋装满（全部用一种风格 + 全部家电）的总价；roomArea(slot) 给这个硬装位所在房间的面积
export function fullPrice(k, style, roomArea) {let furn = 0, app = 0; for (const s of SLOTS[k] || []) {const t = TYPES[s[2]]; const p = slotPrice(s, style, t.kind === 'finish' ? roomArea(s) : 0); if (t.kind === 'app') app += p; else furn += p;}
  return {furn, app, total: furn + app};}
