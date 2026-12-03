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
