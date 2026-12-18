import {marketArt} from './market_art.js?v=982';
import { FOOD_HD } from './ui_art.js?v=982';
// 只使用磁盘上确有对应文件的 ID。未知旧存档条目保留背包图标。
const life = new Set([
  'mall_toothbrush',
  'mall_tissue',
  'cft_bead',
  'cft_pig',
  'cft_bangle',
  'cft_pearl',
  'sm_book_map',
  'sm_book_minnan',
  'sm_book_cat',
  'sm_notebook',
  'sm_bookmark',
  'sm_book_coffee',
  'sm_earbuds',
  'sm_phonecase',
  'sm_powerbank',
  'sm_watch',
  'sm_keyboard',
  'sm_tablet',
  'sm_kid_tee',
  'sm_kid_overall',
  'sm_kid_boots',
  'sm_kid_hat',
  'sm_kid_plush',
  'sm_j_bracelet',
  'sm_j_pendant',
  'sm_j_watch',
  'sm_j_rings',
  'sm_b_lipstick',
  'sm_b_perfume',
  'sm_b_cream',
  'sm_b_eyeshadow',
  'sm_b_handcream',
  'sm_s_runner',
  'sm_s_hoops',
  'sm_s_jersey',
  'sm_s_socks',
  'sm_s_ball',
  'sm_s_bag',
  'sm_candle',
  'sm_cushion',
  'sm_lamp',
  'sm_plant',
  'sm_basket',
  'aquarium',
  'badge_set',
  'bed_double',
  'cat_bed',
  'cat_kibble',
  'cat_tree',
  'cat_wand',
  'catbag',
  'cup_porcelain',
  'deco_gramophone',
  'deco_shell_mirror',
  'dogbed',
  'dogfood',
  'figure_egret',
  'hat_straw',
  'jet_ski',
  'lamp_floor',
  'lamp_lantern',
  'leash',
  'litterbox',
  'night_boat',
  'paint_black',
  'paint_champagne',
  'paint_ocean',
  'paint_pearl',
  'petcomb',
  'plant_bougainvillea',
  'plant_succulent',
  'postcard_set',
  'rug_round',
  'sailing_lesson',
  'snack_beef',
  'snack_peanut',
  'snack_pie',
  'sofa_modern',
  'sofa_rattan',
  'spoiler_carbon',
  'stamp_album',
  'sticker_egret',
  'table_tea',
  'tennisball',
  'toybasket',
  'umbrella_fold',
  'vinyl_night',
  'vinyl_summer',
  'wheel_bronze',
  'wheel_silver',
  'yacht_tour',
]);
const fish = {
  黄鳍鲷: 'huangqi',
  黑鲷: 'heidiao',
  鲈鱼: 'luyu',
  小黄鱼: 'xiaohuangyu',
  马鲛: 'majiao',
  石斑: 'shiban',
  带鱼: 'daiyu',
  虎鱼: 'huyu',
  真鲷: 'zhendiao',
  金鼓鱼: 'jingu',
};
const raw = {
  小管: 'raw_squid',
  鲳鱼: 'raw_fish',
  活虾: 'raw_shrimp',
  花蛤: 'raw_clam',
  五花肉: 'raw_pork',
  鸡蛋: 'raw_egg',
  番茄: 'raw_tomato',
  地瓜叶: 'raw_greens',
  上海青: 'raw_qingcai.png',
  葱: 'raw_cong.png',
  姜: 'raw_jiang.png',
  蒜: 'raw_suan.png',
  九层塔: 'basil',
  紫菜: 'raw_seaweed',
  油面: 'raw_noodle',
  沙茶酱: 'shacha',
  酱油: 'soy',
  油葱酥: 'youcong.png',
};
const base = '../assets/ui/';
const foodNames = {
  烧肉粽:'rz', 蚝仔煎:'hlj', 韭菜盒:'jch', 红茶馅饼:'xb', 凤梨酥:'fls',
  铁观音: 'tea',
  花生汤: 'hst',
  沙茶面: 'scm',
  四果汤: 'sgt',
  馅饼: 'xb',
  土笋冻: 'tsd',
  海蛎煎: 'hlj',
  鱼丸汤: 'ywt',
  肉粽: 'rz',
  花生冰淇淋: 'ice',
  冰淇淋: 'ice',
  矿泉水: 'water',
  薄饼: 'bb',
  明信片: 'card',
  姜母鸭: 'jmy',
  面线糊: 'mxh',
  茶饮: 'tea',
};
export const dishes = {
  五花肉: 'yaki_pork_belly.png',
  牛舌: 'yaki_tongue.png',
  雪花牛肉: 'bbq_xuehua.png',
  石锅拌饭: 'bbq_bibimbap.png',
  大酱汤: 'bbq_dajiang.png',
  冷面: 'bbq_lengmian.png',
  鸳鸯锅底: 'hotpot_yuanyang.png',
  鲜毛肚: 'hotpot_maodu.png',
  手切嫩牛肉: 'hotpot_nenniu.png',
  虾滑: 'hotpot_xiahua.png',
  手擀面: 'hotpot_shougan.png',
  酸梅汤: 'hotpot_suanmei.png',
  菌汤锅底: 'hotpot_qingtang.png',
  肥牛卷: 'hotpot_feiniu.png',
  鸭血: 'hotpot_yaxue.png',
  腐竹: 'hotpot_fuzhu.png',
  冬瓜: 'hotpot_donggua.png',
  清蒸石斑: 'seafood_shiban.png',
  虾饺皇: 'dimsum_xiajiao.png',
  叉烧包: 'dimsum_chashao.png',
  流沙包: 'dimsum_liusha.png',
  豉汁凤爪: 'dimsum_fengzhua.png',
  鲜虾肠粉: 'dimsum_changfen.png',
  '菊普茶（茶位）': 'dimsum_jupu.png',
  莜面窝窝: 'nw_wowo.png',
  牛大骨: 'nw_niudagu.png',
  黄米凉糕: 'nw_lianggao.png',
  羊肉串: 'kebab_yangrou.png',
  酸奶: 'nw_suannai.png',
  巨无霸套餐: 'burger_set.png',
  麦辣鸡腿堡: 'burger_chicken.png',
  '薯条（中）': 'burger_fries.png',
  '麦乐鸡 5 块': 'burger_nuggets.png',
  可口可乐: 'burger_cola.png',
  麦旋风: 'burger_flurry.png',
  美式咖啡: 'cafe_americano.png',
  拿铁: 'cafe_latte.png',
  可颂: 'cafe_croissant.png',
  芝士蛋糕: 'cafe_cheesecake.png',
  肉松小贝: 'cafe_xiaobei.png',
  '焦糖爆米花（大）': 'popcorn_big.png',
  '可乐（大）': 'burger_cola.png',
  '爆米花 + 可乐套餐': 'popcorn_combo.png',
  热狗: 'popcorn_hotdog.png',
  薯片: 'market_chips.png',
  方便面: 'market_noodle.png',
  牛奶: 'market_milk.png',
};
// 同一菜名跨店使用同一插图。自助冷柜里成串、成盘的原料由 food_props 按店区分。
const localPlates={
  海盐拿铁:'seasalt',海风椰青:'coconut',桂花冷萃:'cold',拌面:'peanutnoodle',椰子酥:'coco',
  茉莉鲜奶:'jasmine',青柠冷泡:'lime',芋圆烧仙草:'herb',芋泥冰沙:'taro',杏仁茶:'almond',
  黄油曲奇:'cookies',乳酪卷:'roll',奶油卷:'creamroll',海鲜面:'seafood',虾面:'prawn',鱼丸面:'ballnoodle',
  芝麻麻糍:'taroSesame',花生麻糍:'peanuts',椰子饼:'coco',绿豆馅饼:'taroPie',香芋酥:'purple',
  烧仙草:'herb',芋圆冰:'iceherb',红豆双皮奶:'beans',虾仁炒饭:'fried',椰香拿铁:'icedlatte',
  鲜果挞:'tart',卤肉饭套餐:'mince',鲜椰青:'coconut',冰椰青:'coconut',海鲜饭:'seafoodrice',
  金汤海鲜面:'seafood',西瓜汁:'melon',鸡肉串:'chicken',牛乳甜筒:'cone',草莓双球:'pinkice',
  薯条可乐餐:'friescola',招牌双层汉堡:'doubleburger',白毫银针:'white',大红袍:'black',茶点礼盒:'gift'
};
const specialty={
  牛角包:'menu/cafe_croissant.png',海盐可颂:'menu/cafe_croissant.png',手冲咖啡:'menu/cafe_americano.png',
  草莓千层蛋糕:'menu/seat/cake.webp',炙烧三文鱼寿司:'menu/seat/sushi.webp',厚切牛排:'menu/seat/steak.webp',
  蛋挞:'food_hd/home_tart.webp',酥脆鸡腿堡:'menu/burger_chicken.png',清蒸鱼:'minigame/home/dish_fish.webp',
  奶茶:'minigame/milktea/done_milk.webp',珍珠奶茶:'food_hd/heytea_boba.webp',乌龙茶:'menu/tea_hongcha.png',
  罗森美式:'menu/cafe_americano.png',功夫茶:'food_hd/home_tea.webp',手作鱼丸:'menu/hotpot_yuwan.png'
};
const cakeNames = {
  状元饼: 'food_hd/cake_zhuangyuan.webp',
  对堂饼: 'food_hd/cake_duitang.webp',
  三红饼: 'food_hd/cake_sanhong.webp',
  四进饼: 'food_hd/cake_sijin.webp',
  二举饼: 'food_hd/cake_erju.webp',
  一秀饼: 'food_hd/cake_yixiu.webp',
};
const plush = [
  'minigame/claw/plush_bear.webp',
  'minigame/claw/plush_bunny.webp',
  'minigame/claw/plush_dino.webp',
  'minigame/claw/plush_dolphin.webp',
  'minigame/claw/plush_duck.webp',
  'minigame/claw/plush_panda.webp',
];
const aliases = { sm_j_pearl: 'cft_pearl', sm_mug: 'cup_porcelain', mall_umbrella: 'umbrella_fold' };
export function itemArt(id, name) {
  if (Object.hasOwn(localPlates,name)) return base+'menu/local/'+localPlates[name]+'.webp';
  if (Object.hasOwn(specialty,name)) return base+specialty[name];
  const extra = marketArt(id);
  if (extra) return base + extra;
  if (Object.hasOwn(dishes, name)) return base + 'menu/' + dishes[name];
  if (Object.hasOwn(cakeNames, id)) return base + cakeNames[id];
  if (Object.hasOwn(aliases, id)) id = aliases[id];
  if (/^plush_[0-5]$/.test(id)) return base + plush[Number(id.slice(-1))];
  if (typeof id !== 'string') return '';
  if (Object.hasOwn(foodNames, name) && !FOOD_HD.has(id) && !life.has(id))
    return base + 'food_hd/' + foodNames[name] + '.webp';
  if (FOOD_HD.has(id)) return base + 'food_hd/' + id + '.webp';
  if (life.has(id)) return base + 'life/items/' + id + '.webp';
  if (id.startsWith('鲜鱼·') && Object.hasOwn(fish, id.slice(3)))
    return base + 'fish/fish_' + fish[id.slice(3)] + '.webp';
  if (id.startsWith('家常菜·清蒸')) return base + 'minigame/home/dish_fish.webp';
  if (id === '菜·豆腐') return base + 'menu/hotpot_doufu.png';
  if (id === '菜·鱼丸') return base + 'menu/hotpot_yuwan.png';
  if (id.startsWith('菜·') && Object.hasOwn(raw, id.slice(2))) {
    const k = raw[id.slice(2)];
    return base + 'minigame/home/' + k + (k.includes('.') ? '' : '.webp');
  }
  return '';
}
export function itemPic(id, size = 0, name) {
  const src = itemArt(id, name);
  const style = size
    ? ' style="width:' +
      size +
      'px;height:' +
      size +
      'px;object-fit:contain;vertical-align:middle;margin-right:8px;flex:none"'
    : '';
  return src ? '<img src="' + src + '" alt=""' + style + '>' : '';
}
