// 任务、装修、商店与甲板图，均从本地加载，未知类别沿用原来的文字提示。
const findArt = {
  橘猫阿福: 'cat',
  花猫咪咪: 'cat',
  黑白猫皮蛋: 'cat',
  一串钥匙: 'keys',
  老花镜: 'glasses',
  挂号信: 'letter',
  '「溪岸」门牌': 'tag',
  '「后河」门牌': 'tag',
  '「玄妙」门牌': 'tag',
  日光岩明信片: 'postcard',
  八卦楼明信片: 'postcard',
  钢琴码头明信片: 'postcard',
  小黑: 'cat',
  三花: 'cat',
  大白: 'cat',
  学生证: 'studentcard',
  饭卡: 'mealcard',
  耳机: 'earphones',
  粉贝壳: 'conch',
  小海螺: 'conch',
  海星: 'starfish',
  手电筒: 'flashlight',
  保温杯: 'thermos',
  帐篷钉: 'tentpeg',
  '灰鸽「闪电」': 'pigeon',
  '白鸽「雪球」': 'pigeon',
  '花鸽「阿福」': 'pigeon',
  小汽车: 'toycar',
  小恐龙: 'dino',
  小熊: 'bear',
  行李牌: 'tag',
  护照套: 'passport',
  遮阳帽: 'sunhat',
};
export function findURL(name) {
  return Object.hasOwn(findArt, name) ? '../assets/ui/find/' + findArt[name] + '.png' : '';
}
export function mini(src, w = 28) {
  return src
    ? '<img src="' +
        src +
        '" alt="" style="vertical-align:middle;width:' +
        w +
        'px;height:' +
        w +
        'px;max-width:100%;object-fit:contain;flex:none">'
    : '';
}
// 进行到归还步骤时，任务引擎已清空本步计数，但交还前仍携带这些物品。
function collected(p, progress) {
  const index = p?.steps.findIndex((s) => s.k === 'find') ?? -1;
  if (index < 0 || !progress) return [];
  if (progress.s > index) return p.steps[index].items.map((_, i) => i);
  return progress.s === index ? progress.f || [] : [];
}
export function finds(p, progress) {
  const found = collected(p, progress);
  const objects = p?.steps.find((s) => s.k === 'find')?.items;
  return !objects
    ? ''
    : '<div class="find-objects" style="display:flex;gap:5px;flex-wrap:wrap;margin:6px 0">' +
        objects
          .map(
            (o, i) =>
              '<span style="display:inline-flex;align-items:center;gap:3px;border-radius:10px;background:#fff5e1;padding:3px 7px;font-size:12px">' +
              mini(findURL(o.n), 33) +
              (found.includes(i) ? '✓ ' : '') +
              o.n +
              '</span>',
          )
          .join('') +
        '</div>';
}
export function taskBag(ctx) {
  const t = ctx.taskpoints;
  if (!t) return '';
  const { acc } = t.state();
  const rows = [];
  for (const [id, a] of Object.entries(acc)) {
    const point = t.list.find((p) => p.id === id);
    const step = point?.steps.find((s) => s.k === 'find');
    for (const i of collected(point, a)) {
      const it = step?.items[i];
      if (it)
        rows.push(
          '<div class="row"><span>' + mini(findURL(it.n), 37) + ' ' + it.n + '</span><span>任务物品</span></div>',
        );
    }
  }
  return rows.length ? '<div class="card">' + rows.join('') + '</div>' : '';
}
const rooms = {
  客餐厅: 'living_dining',
  客厅: 'living',
  餐厅: 'dining',
  主卧: 'master',
  次卧: 'second',
  书房: 'study',
  厨房: 'kitchen',
  卫生间: 'bath',
  洗衣间: 'laundry',
  硬装: 'hard',
  全屋硬装: 'hard',
};
export function roomArt(room) {
  return rooms[room]
    ? '<span class="xl-ic s" style="--bg:#f9edda">' +
        mini('../assets/ui/decor/room_' + rooms[room] + '.png', 48) +
        '</span>'
    : '';
}
const shopKeys = new Set(
  'bbq hotpot seafood tea nw burger food cafe popcorn market jewel sport cloth kids coin'.split(' '),
);
export function shopArt(kind, type) {
  const key =
    {
      hotpot2: 'hotpot',
      sport2: 'sport',
      kidswear: 'cloth',
      cinema: 'popcorn',
      jewelry: 'jewel',
      arcade: 'coin',
      restaurant: 'food',
      fast_food: 'burger',
    }[kind] || kind;
  const art = shopKeys.has(key)
    ? key
    : type === '吃'
      ? 'food'
      : type === '玩'
        ? 'kids'
        : type === '买'
          ? 'market'
          : '';
  return art ? '../assets/ui/shop/k_' + art + '.png' : '';
}
const decks = new Set([
  'ia_lift_top',
  'ia_lobby',
  'ia_cabin',
  'ia_dining',
  'ia_theatre',
  'ia_buffet',
  'ia_bar',
  'ia_pool',
  'ia_shuffle',
  'ia_shop',
  'ia_photo_bow',
  'ia_photo_name',
  'ia_scope_l',
  'lift',
  'exit',
]);
export function deckArt(key) {
  if (key === 'ia_hottub_1') key = 'ia_pool';
  if (key === 'ia_lounge_1') key = 'ia_lift_top';
  if (key === '_depart') return '../assets/ui/map/ent_boat.png';
  const name = key === '_off' ? 'exit' : key.startsWith('_lift_') ? 'lift' : key;
  return decks.has(name) ? '../assets/ui/cruise/deck_' + name + '.png' : '';
}
