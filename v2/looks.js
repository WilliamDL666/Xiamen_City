// ---------- Q 版小人的「长相」表（生图建模 2026-12-04，总策划：街上和室内的小人重复感很重） ----------
// 照现实的颜色（不要糖果色）：上衣、下装分开从色板随机；发色黑、深棕为主，老人白发 / 花白；肤色几档；
// 发型 6 种（短发、马尾、丸子头、寸头、戴帽子、齐耳短发）+ 老人短发；大人、老人、小孩；k = 高矮、w = 胖瘦（摆放时按实例缩放）
// makeLooks(n, seed, {kids, sit}) → [{shirt, pants, shoes, hair, skin, hairStyle, cap, band, collar, glasses, age, k, w}]，同一个 seed 每次结果一样
export const SKINS = ['#f6d2b8', '#efc5a5', '#e8b996', '#dcaa84'];
export const SHIRTS = ['#f4f2ea', '#2b3a55', '#7d8790', '#2b2d31', '#c9b48f', '#8fb3d9', '#6b7a4a', '#7a2e33', '#c0503f', '#d9b04a', '#5a8f7a', '#d398a6', '#4f74b8', '#3f8a5f', '#e8e0d0', '#9a6a4a'];
export const PANTS = ['#3a4a6a', '#2b2d31', '#5a6f8f', '#6e747a', '#c4ae86', '#3a3f47', '#4a3a30', '#e8e4da'];
export const SHOES = ['#f4f4f2', '#2b2d31', '#6b4a32', '#3a3f47', '#d8d2c6'];
export const HAIR = {black: '#1d1a18', dark: '#2a201b', brown: '#4a3428', white: '#dedbd4', grey: '#a19e97'};
export const CAPS = ['#2b3a55', '#c9b48f', '#2b2d31', '#f4f2ea', '#7a2e33', '#6b7a4a'];

export function makeLooks(n, seed = 1, {kids = true, sit = false} = {}) {
  let s = seed * 9301 + 49297; const rnd = () => {s = (s * 9301 + 49297) % 233280; return s / 233280;};
  const pick = a => a[Math.floor(rnd() * a.length)];
  const STY = ['short', 'pony', 'bun', 'buzz', 'cap', 'bob'];
  const out = []; let lastShirt = -1;
  for (let i = 0; i < n; i++) {
    // 大约 8 个人里 1 个老人、1 个小孩（坐着的小孩少一点）
    const age = i % 8 === 3 ? 'elder' : (kids && i % 8 === 6 && !(sit && i % 16 === 6)) ? 'kid' : 'adult';
    let si; do si = Math.floor(rnd() * SHIRTS.length); while (si === lastShirt); lastShirt = si;
    const o = {shirt: SHIRTS[si], pants: pick(PANTS), shoes: pick(SHOES), skin: pick(SKINS), age};
    if (age === 'elder') {o.hairStyle = rnd() < .25 ? 'cap' : 'elder'; o.hair = rnd() < .6 ? HAIR.white : HAIR.grey; o.glasses = rnd() < .5; o.k = 1; o.w = 1 + rnd() * .08;}
    else if (age === 'kid') {o.hairStyle = pick(['short', 'pony', 'bun', 'cap']); o.hair = rnd() < .75 ? HAIR.black : HAIR.dark; o.k = .9 + rnd() * .2; o.w = 1;}
    else {o.hairStyle = STY[(i + Math.floor(rnd() * 2)) % STY.length]; const r = rnd(); o.hair = r < .55 ? HAIR.black : r < .9 ? HAIR.dark : HAIR.brown; o.k = .94 + rnd() * .12; o.w = .92 + rnd() * .18;}
    if (o.hairStyle === 'cap') o.cap = pick(CAPS);
    if (o.hairStyle === 'pony') o.band = pick(['#c0503f', '#2b2d31', '#d398a6', '#4f74b8']);
    if (age === 'adult' && rnd() < .3) o.collar = true;
    out.push(o);
  }
  return out;
}

// ---------- 玩家换装目录（生图建模 12-04，总策划「换装理发」；玩法设计接存档、服装店「鹭岛衣铺」、理发店「老街理发」、衣柜）----------
// 用法：const look = {...PLAYER_DEFAULT, top: 'hoodie', topColor: OUTFIT.top.hoodie.colors[2]}; TOY.setLook(avatar, look)
// 每类：key → {n 中文名, colors 可选颜色（照现实，不要荧光色）}；hairColor 单独一张表（理发店染发用）
export const HAIR_COLORS = {black: {n: '黑色', c: '#1d1a18'}, dark: {n: '深棕', c: '#3a2a20'}, chestnut: {n: '栗色', c: '#6b3a24'}, flax: {n: '亚麻', c: '#b8956a'}, grey: {n: '奶奶灰', c: '#b9b8b4'}};
export const OUTFIT = {
  hairStyle: {short: {n: '短发'}, pony: {n: '马尾'}, bun: {n: '丸子头'}, buzz: {n: '寸头'}, bob: {n: '齐耳短发'}, mid: {n: '中分'}, curly: {n: '卷发'}},
  top: {
    tee: {n: 'T 恤', colors: ['#f4f2ea', '#2b2d31', '#7d8790', '#2b3a55', '#c0503f', '#5a8f7a']},
    shirt: {n: '衬衫', colors: ['#f4f2ea', '#8fb3d9', '#c9b48f', '#2b3a55', '#d398a6']},
    hoodie: {n: '连帽卫衣', colors: ['#7d8790', '#2b2d31', '#6b7a4a', '#7a2e33', '#e8e0d0']},
    tank: {n: '背心', colors: ['#f4f2ea', '#2b2d31', '#4f74b8', '#d9b04a']},
    polo: {n: 'POLO 衫', colors: ['#2b3a55', '#f4f2ea', '#3f8a5f', '#7a2e33', '#c9b48f']},
    jersey: {n: '运动背心', colors: ['#c0392f', '#2b5fb5', '#f2f2ee', '#2b2d31', '#e8a530'], sport: true},
    swim: {n: '连体泳衣', colors: ['#2b2d31', '#2b3a55', '#c0392f', '#2b6fb5'], swim: true},
    bare: {n: '光膀子（配泳裤）', swim: true},
  },
  bottom: {
    pants: {n: '长裤', colors: ['#3a4a6a', '#2b2d31', '#5a6f8f', '#c4ae86', '#6e747a']},
    shorts: {n: '短裤', colors: ['#3a4a6a', '#c4ae86', '#2b2d31', '#6b7a4a', '#e8e4da']},
    skirt: {n: '半身裙', colors: ['#2b2d31', '#c4ae86', '#7a2e33', '#5a6f8f', '#d398a6']},
    sportshorts: {n: '运动短裤', colors: ['#2b2d31', '#2b3a55', '#c0392f', '#f2f2ee'], sport: true},
    trunks: {n: '泳裤', colors: ['#2b2d31', '#2b3a55', '#2b6fb5', '#c0392f'], swim: true},
    swim: {n: '连体泳衣（下摆）', colors: ['#2b2d31', '#2b3a55', '#c0392f', '#2b6fb5'], swim: true},
  },
  shoe: {
    canvas: {n: '帆布鞋', colors: ['#f4f2ea', '#2b2d31', '#2b3a55', '#c0503f']},
    sneaker: {n: '运动鞋', colors: ['#f4f4f2', '#2b2d31', '#7d8790', '#4f74b8']},
    flipflop: {n: '人字拖', colors: ['#2b2d31', '#4f74b8', '#c0503f', '#d9b04a']},
  },
  hat: {none: {n: '不戴'}, bucket: {n: '渔夫帽', colors: ['#c9b48f', '#2b2d31', '#f4f2ea', '#6b7a4a']}, cap: {n: '鸭舌帽', colors: ['#2b3a55', '#2b2d31', '#f4f2ea', '#7a2e33']}, straw: {n: '草帽', colors: ['#d9bf7f', '#e8d7a8']}, swimcap: {n: '泳帽', colors: ['#f2f2ee', '#2b2d31', '#2b6fb5', '#c0392f'], swim: true}},
  glasses: {none: {n: '不戴'}, frame: {n: '黑框眼镜'}, sun: {n: '墨镜'}, goggles: {n: '泳镜', swim: true}},
  bag: {none: {n: '不背'}, backpack: {n: '双肩包', colors: ['#3a4a6a', '#2b2d31', '#c0503f', '#6b7a4a']}, tote: {n: '帆布袋', colors: ['#e6dcc4', '#2b2d31', '#c9b48f']}},
};
// 玩家默认（开局）：和原来的橙色短袖小人一样配色
export const PLAYER_DEFAULT = {hairStyle: 'short', hairColor: '#3a2a20', top: 'tee', topColor: '#ff8a5c', bottom: 'pants', bottomColor: '#3a5a9a', shoe: 'sneaker', shoeColor: '#f4f4f2', hat: null, glasses: null, bag: null};
// 成套（总策划《体育运动设计》：跑步 / 球类换运动服，游泳换泳衣）：在玩家当前 look 上叠加，换回来时用原来的 look
export const SETS = {
  sport: {n: '运动服', look: {top: 'jersey', topColor: '#c0392f', bottom: 'sportshorts', bottomColor: '#2b2d31', shoe: 'sneaker', shoeColor: '#f4f4f2', hat: null, bag: null}},
  swim: {n: '连体泳衣', look: {top: 'swim', topColor: '#2b3a55', bottom: 'swim', bottomColor: '#2b3a55', shoe: 'flipflop', shoeColor: '#2b2d31', hat: 'swimcap', hatColor: '#f2f2ee', glasses: 'goggles', bag: null}},
  trunks: {n: '泳裤', look: {top: 'bare', bottom: 'trunks', bottomColor: '#2b3a55', shoe: 'flipflop', shoeColor: '#2b2d31', hat: 'swimcap', hatColor: '#2b2d31', glasses: 'goggles', bag: null}},
};
