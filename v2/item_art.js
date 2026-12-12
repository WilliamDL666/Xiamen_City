import { FOOD_HD } from './ui_art.js?v=832';
// 只使用磁盘上确有对应文件的 ID。未知旧存档条目保留背包图标。
const life = new Set([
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
  铁观音: 'tea2',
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
export function itemArt(id, name) {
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
