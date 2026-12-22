// 四座新商场（mall_core.js）的店内菜单：按业态，不写真实品牌名；生图建模 12-23
// 往 mall_act.js 的 MENUS 里补 pj_* 几张表（照 sm_shopkit.js 的写法），makeMallAct 的 spot.menu 用这些键
// 商品：{n 名字, p 价格（元）, kind:'bag' 进背包 / 'food' 当场吃喝（st 体力）, id, d 一句说明}；带 wear 的买了当场穿上
import {MENUS} from './mall_act.js?v=1012';

const G = (n, p, d, id) => ({n, p, kind: 'bag', id: 'pj_' + id, d});
const W = (n, p, wear) => ({n, p, wear});
const D_ = (n, p, st, id) => ({n, p, st, dish: 'drink', kind: 'food', id: 'pj_' + id});

export const PJ_MENUS = {
  pj_tea: {title: '茶饮 · 点单', items: [D_('芝芝金凤茶王', 23, 10, 'tea_cheese'), D_('多肉葡萄', 29, 12, 'tea_grape'), D_('烤黑糖波波牛乳', 19, 12, 'tea_boba'),
    D_('满杯红柚', 25, 10, 'tea_grapefruit'), D_('纯绿妍茶后', 13, 8, 'tea_green'), G('芒果芝士蛋糕（打包）', 26, '带走当下午茶', 'tea_cake')]},
  pj_wear: {title: '服装 · 试穿就穿上', items: [W('亚麻衬衫', 299, {top: 'shirt', topColor: '#e8e2d6'}), W('海军蓝 POLO', 239, {top: 'polo', topColor: '#2b3a55'}),
    W('连帽卫衣（燕麦色）', 359, {top: 'hoodie', topColor: '#d9c4a8'}), W('高腰半身裙', 329, {bottom: 'skirt', bottomColor: '#7a2e33'}),
    W('烟灰直筒裤', 399, {bottom: 'pants', bottomColor: '#6e747a'}), W('白色 T 恤', 129, {top: 'tee', topColor: '#f4f2ea'})]},
  pj_bag: {title: '皮具鞋履', items: [W('帆布托特（米色）', 299, {bag: 'tote', bagColor: '#e6dcc4'}), W('通勤双肩包', 899, {bag: 'backpack', bagColor: '#2b2d31'}),
    G('翻盖链条包', 2680, '小羊皮 · 金色链条', 'bag_flap'), G('水桶包', 1980, '抽绳 · 焦糖色', 'bag_bucket'), W('白色运动鞋', 699, {shoe: 'sneaker', shoeColor: '#f4f4f2'}),
    W('帆布鞋（黑）', 329, {shoe: 'canvas', shoeColor: '#2b2d31'}), G('皮质卡包', 480, '六个卡位', 'cardcase')]},
  pj_jewel: {title: '珠宝腕表', items: [G('自动机械表（钢带）', 12800, '蓝盘 · 40 毫米', 'watch_steel'), G('小方表（皮带）', 6800, '白盘 · 酒红表带', 'watch_square'),
    G('计时码表', 18800, '三眼 · 黑盘', 'watch_chrono'), G('足金手镯', 6880, '素圈 · 约 20 克', 'gold_bangle'), G('珍珠项链', 2380, '淡水珍珠 · 45 厘米', 'pearl'),
    G('钻石戒指', 9800, '30 分 · 铂金', 'ring')]},
  pj_beauty: {title: '美妆香水', items: [G('口红（正红）', 320, '丝绒雾面', 'lipstick'), G('香水 · 海盐鼠尾草', 980, '50 毫升', 'perfume_sea'), G('粉底液', 460, '自然色 30 毫升', 'foundation'),
    G('精华液', 890, '50 毫升', 'serum'), G('护手霜三支装', 150, '白茶、柚子、玫瑰', 'handcream'), G('眼影盘', 520, '九色大地色', 'eyeshadow')]},
  pj_glasses: {title: '眼镜 · 验光配镜', items: [W('黑框眼镜（配好度数）', 680, {glasses: 'frame'}), W('墨镜', 1280, {glasses: 'sun'}),
    G('圆框钛架', 1580, '超轻 · 金色', 'glasses_round'), G('防蓝光平光镜', 398, '看屏幕不累', 'glasses_blue'), G('隐形眼镜（月抛 6 片）', 168, '含验光', 'contacts'), G('眼镜清洁套装', 39, '喷雾 + 布', 'lenscare')]},
  pj_home: {title: '生活配饰', items: [G('香薰蜡烛', 168, '白茶味', 'candle'), G('陶瓷花瓶', 228, '哑光米白', 'vase'), G('亚麻抱枕', 129, '燕麦色', 'cushion'),
    G('丝巾', 580, '凤凰木花', 'scarf'), G('黄铜书签', 88, '鼓浪屿钢琴', 'bookmark'), G('旅行茶具', 368, '一壶两杯', 'teaset')]},
};
Object.assign(MENUS, PJ_MENUS);

// 业态（mall_kit2.js 的 catOf）→ [act, 菜单键, 图标]
export const PJ_KIND = {drink: ['menu', 'pj_tea', '🧋'], cake: ['menu', 'cafe', '🍰'], dine: ['menu', 'food', '🍜'], wear: ['shop', 'pj_wear', '👕'], bag: ['shop', 'pj_bag', '👜'],
  jewel: ['shop', 'pj_jewel', '💍'], beauty: ['shop', 'pj_beauty', '💄'], glasses: ['shop', 'pj_glasses', '👓'], home: ['shop', 'pj_home', '🕯'],
  book: ['shop', 'book', '📚'], tech: ['shop', 'digital', '📱'], market: ['shop', 'market', '🛒']};
