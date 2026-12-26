import {signature} from './island_cast.js?v=1012';
import {collection} from './tailor.js?v=1012';
// ---------- 玩家自己的小人：捏脸 + 换装的部件目录和拼装（单机一期「捏脸换装」） ----------
// 和 toy.js 的 Q 版小人同一套尺寸和做法（大头半径 0.3、短身子、圆角体块；小部件用 1 段圆角 RBp），朝 +z。
// toy.js 的 chibi(look) 碰到 look.av 就转到这里的 build(look)：骑手（wear.js 套到电动车 / 摩托上）、上下车动画的小人、海上项目、运动场里的你，都会是捏好的这一个。
// 老的换装值（swim 泳衣、bare 光膀子、trunks 泳裤、swimcap 泳帽、goggles 泳镜、jersey 运动背心……）照样认，looks.js 的 SETS 成套还能用。
// look 字段：
//   捏脸  face 脸型 / eyes 眼睛 / brows 眉毛 / mouth 嘴 / blush 腮红 / freckles 雀斑 / hairStyle 发型 / hairColor 发色 / skin 肤色 / k 身高 / w 胖瘦
//   换装  top / bottom / shoe / hat / glasses / bag / acc 七个部位，各自配 xxxColor
// 对外：FACE、HAIR_COLORS10、SKINS6、WEAR、AV_DEFAULT、normLook(look)、randomLook()、makeAvatarParts(THREE).build(look)、makeStage(THREE, opts)、countTris(obj)
import {bindFigure, oldAvatar} from './avatar_rig.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------------- 目录 ----------------
import {faceNames} from './figure_profiles.js?v=1012';
export const FACE = {
  face: faceNames,
  eyes: {dot: '豆豆眼', big: '大眼睛', round: '圆眼睛', smile: '笑眼', sleepy: '眯眯眼', lash: '睫毛眼', cat: '上挑眼', droop: '下垂眼'},
  brows: {short: '短眉', thick: '粗眉', arch: '弯眉', sharp: '剑眉', worried: '八字眉', none: '淡眉'},
  mouth: {smile: '微笑', grin: '大笑', o: '嘟嘴', flat: '抿嘴', cat: '猫咪嘴', tongue: '吐舌头'},
  hairStyle: {short: '短发', side: '侧分', mid: '中分', buzz: '寸头', spiky: '刺刺头', curly: '卷发', bob: '齐耳短发', long: '长直发', pony: '马尾', twin: '双马尾', bun: '丸子头', twinbun: '双丸子', braid: '麻花辫'},
};
export const HAIR_COLORS10 = [['黑色', '#1d1a18'], ['深棕', '#3a2a20'], ['栗色', '#6b3a24'], ['蜜茶', '#a06a3a'], ['亚麻', '#b8956a'], ['奶奶灰', '#b9b8b4'], ['银白', '#e4e2dc'], ['酒红', '#6e2430'], ['雾蓝', '#4a5a7a'], ['樱粉', '#d99aa6']];
export const SKINS6 = [['白皙', '#fbe0cc'], ['自然', '#f6d2b8'], ['暖调', '#efc5a5'], ['小麦', '#e8b996'], ['蜜色', '#dcaa84'], ['古铜', '#b9825a']];
// 换装：部位 → 款式 → {n 中文名, c 可选颜色}；hat / glasses / bag / acc 另有「不戴 / 不背」
export const WEAR = {
  top: {tee: {n: 'T 恤', c: ['#ff8a5c', '#f4f2ea', '#2b3a55', '#5a8f7a']}, shirt: {n: '衬衫', c: ['#f4f2ea', '#8fb3d9', '#c9b48f', '#d398a6']}, polo: {n: 'POLO 衫', c: ['#2b3a55', '#3f8a5f', '#7a2e33', '#f4f2ea']},
    hoodie: {n: '连帽卫衣', c: ['#7d8790', '#2b2d31', '#e8b4b8', '#6b7a4a']}, sweater: {n: '毛衣', c: ['#e8d7b8', '#c0503f', '#4f74b8', '#8a6a9a']}, jacket: {n: '夹克', c: ['#3a4a6a', '#6b7a4a', '#9a6a4a', '#2b2d31']},
    stripe: {n: '海魂衫', c: ['#2b3a55', '#c0392f', '#2b2d31', '#3f8a5f']}, coat: {n: '风衣', c: ['#c9a77a', '#2b2d31', '#7d8790', '#8a4a3a']}, tank: {n: '背心', c: ['#f4f2ea', '#2b2d31', '#4f74b8', '#d9b04a']},
    jersey: {n: '运动背心', c: ['#c0392f', '#2b5fb5', '#f2f2ee', '#e8a530']}},
  bottom: {pants: {n: '长裤', c: ['#3a5a9a', '#3a3f47', '#c4ae86', '#6e747a']}, jeans: {n: '牛仔裤', c: ['#4a6a9a', '#2f4468', '#8aa4c8']}, wide: {n: '阔腿裤', c: ['#e8e4da', '#2b2d31', '#a8b89a', '#c9a77a']},
    shorts: {n: '短裤', c: ['#c4ae86', '#3a4a6a', '#6b7a4a', '#e8e4da']}, sportshorts: {n: '运动短裤', c: ['#2b2d31', '#2b3a55', '#c0392f', '#f2f2ee']}, skirt: {n: '半身裙', c: ['#2b2d31', '#c4ae86', '#d398a6', '#5a6f8f']},
    pleated: {n: '百褶裙', c: ['#2b3a55', '#7a2e33', '#c9b48f', '#8a9a7a']}, longskirt: {n: '长裙', c: ['#e8d7b8', '#5a6f8f', '#7a2e33', '#2b2d31']}, overalls: {n: '背带裤', c: ['#4a6a9a', '#c4ae86', '#d398a6', '#6b7a4a']}},
  shoe: {sneaker: {n: '运动鞋', c: ['#f4f4f2', '#2b2d31', '#7d8790', '#4f74b8']}, canvas: {n: '帆布鞋', c: ['#f4f2ea', '#2b2d31', '#2b3a55', '#c0503f']}, hightop: {n: '高帮鞋', c: ['#c0392f', '#2b2d31', '#f4f4f2', '#d9b04a']},
    loafer: {n: '乐福鞋', c: ['#6b4a32', '#2b2d31', '#9a6a4a']}, boots: {n: '短靴', c: ['#6b4a32', '#2b2d31', '#c9a77a', '#7a2e33']}, rainboots: {n: '雨靴', c: ['#e8c43a', '#c0392f', '#2b6fb5', '#3f8a5f']},
    sandal: {n: '凉鞋', c: ['#9a6a4a', '#2b2d31', '#e8d7b8']}, flipflop: {n: '人字拖', c: ['#2b2d31', '#4f74b8', '#c0503f', '#d9b04a']}},
  hat: {none: {n: '不戴'}, cap: {n: '鸭舌帽', c: ['#2b3a55', '#2b2d31', '#f4f2ea', '#7a2e33']}, bucket: {n: '渔夫帽', c: ['#c9b48f', '#2b2d31', '#f4f2ea', '#6b7a4a']}, straw: {n: '草帽', c: ['#d9bf7f', '#e8d7a8', '#c9a060']},
    beanie: {n: '毛线帽', c: ['#c0503f', '#e8d7b8', '#2b3a55', '#d9b04a']}, beret: {n: '贝雷帽', c: ['#7a2e33', '#2b2d31', '#c9a77a', '#4f74b8']}, visor: {n: '遮阳帽', c: ['#f4f2ea', '#ff8a5c', '#4fb3f2', '#2b2d31']},
    bow: {n: '蝴蝶结', c: ['#e8616a', '#2b2d31', '#f4f2ea', '#ffc93c']}, headband: {n: '发箍', c: ['#2b2d31', '#e8616a', '#c9a24a', '#4fb3f2']}},
  glasses: {none: {n: '不戴'}, frame: {n: '黑框眼镜', c: ['#2b2d31', '#8a5a3a', '#7a2e33']}, round: {n: '圆框眼镜', c: ['#2b2d31', '#c9a24a', '#b0b4ba']}, gold: {n: '细边眼镜', c: ['#c9a24a', '#b0b4ba', '#c98a6a']},
    half: {n: '半框眼镜', c: ['#2b2d31', '#8a5a3a', '#b0b4ba']}, sun: {n: '墨镜', c: ['#15171a', '#4a3a2a', '#2a3a4a']}, aviator: {n: '蛤蟆镜', c: ['#3a5a3a', '#5a4a2a', '#2a3a5a', '#c06a8a']},
    tint: {n: '彩色镜片', c: ['#f2a0b8', '#f2c86a', '#8ac0f0', '#a8e0b0']}, goggles: {n: '泳镜', c: ['#2b6fb5', '#c0392f', '#2b2d31']}},
  bag: {none: {n: '不背'}, backpack: {n: '双肩包', c: ['#3a4a6a', '#2b2d31', '#c0503f', '#6b7a4a']}, tote: {n: '帆布袋', c: ['#e6dcc4', '#2b2d31', '#c9b48f']}, crossbody: {n: '斜挎包', c: ['#9a6a4a', '#2b2d31', '#d398a6', '#f4f2ea']},
    waist: {n: '腰包', c: ['#2b2d31', '#6b7a4a', '#c0503f']}, messenger: {n: '邮差包', c: ['#6b4a32', '#3a4a6a', '#7d8790']}, handbag: {n: '手提包', c: ['#7a2e33', '#2b2d31', '#e8d7b8', '#d398a6']},
    drawstring: {n: '抽绳包', c: ['#2b2d31', '#4f74b8', '#e8a530']}, bucketbag: {n: '水桶包', c: ['#c9a77a', '#2b2d31', '#7a2e33']}},
  acc: {none: {n: '不戴'}, scarf: {n: '围巾', c: ['#c0392f', '#e8d7b8', '#2b3a55', '#6b7a4a']}, necklace: {n: '项链', c: ['#c9a24a', '#b0b4ba', '#f4f2ea']}, tie: {n: '领带', c: ['#7a2e33', '#2b3a55', '#2b2d31', '#3f8a5f']},
    bowtie: {n: '领结', c: ['#c0392f', '#2b2d31', '#2b3a55', '#d9b04a']}, watch: {n: '手表', c: ['#2b2d31', '#c9a24a', '#b0b4ba', '#c0503f']}, earrings: {n: '耳环', c: ['#c9a24a', '#b0b4ba', '#e8616a']},
    headphones: {n: '头戴耳机', c: ['#2b2d31', '#f4f2ea', '#ff8a5c', '#4fb3f2']}, flower: {n: '头花', c: ['#e8616a', '#ffc93c', '#f4f2ea', '#c08ad8']}},
};
Object.assign(WEAR.top,signature,collection);
WEAR.hat.hardhat={n:'工程帽',c:['#ffc430','#fbf2da','#ed6b27','#2982aa']};
FACE.hairStyle.isle='海风高马尾';
FACE.eyes.calm='丹凤眼';
Object.assign(FACE.hairStyle,{slick:'偏分背头',wave:'蓬松碎发'});
Object.assign(WEAR.bottom,{cargo:{n:'工装裤',c:['#617561','#887151','#3c4b63']},jog:{n:'束脚运动裤',c:['#293950','#9c3928','#176e65']}});
export const SLOT_COLOR = {top: 'topColor', bottom: 'bottomColor', shoe: 'shoeColor', hat: 'hatColor', glasses: 'glassesColor', bag: 'bagColor', acc: 'accColor'};
// 默认形象：和原来开局的橙色 T 恤小人一样
export const AV_DEFAULT = {av: 1, face: 'round', eyes: 'dot', brows: 'short', mouth: 'smile', blush: true, freckles: false, hairStyle: 'short', hairColor: '#3a2a20', skin: '#f6d2b8', k: 1, w: 1,
  jaw:0,chin:0,eyeGap:0,eyeSize:0,eyeTilt:0,browY:0,smile:0,iris:null,watch:false,chain:false,phones:false,jewel:null,stubble:false,lining:null,top: 'tee', topColor: '#ff8a5c', bottom: 'pants', bottomColor: '#3a5a9a', shoe: 'sneaker', shoeColor: '#f4f4f2', hat: null, hatColor: null, glasses: null, glassesColor: null, bag: null, bagColor: null, acc: null, accColor: null};
const KEYS = Object.keys(AV_DEFAULT);
// 补齐字段、认老存档（xm.look 的 hairStyle: 'cap'、'none'、hair / shirt 这些老名字）
export function normLook(o) {
  o = Object.assign({}, AV_DEFAULT, o || {});
  if (!Object.hasOwn(faceNames,o.face)) o.face='round';
  if (o.hairStyle === 'cap') {o.hairStyle = 'short'; if (!o.hat) o.hat = 'cap';}
  if (o.hairStyle!=='isle' && !FACE.hairStyle[o.hairStyle] && o.hairStyle !== 'elder') o.hairStyle = 'short';
  for (const s of ['hat', 'glasses', 'bag', 'acc']) if (o[s] === 'none' || o[s] === false) o[s] = null;
  if (o.glasses === true) o.glasses = 'gold';
  o.k = Math.max(.9, Math.min(1.1, +o.k || 1)); o.w = Math.max(.88, Math.min(1.15, +o.w || 1));
  for (const key of ['jaw','chin','eyeGap','eyeSize','eyeTilt','browY','smile'])o[key]=Math.max(-1,Math.min(1,Number(o[key])||0));
  if(!/^#[a-f0-9]{6}$/i.test(o.iris))o.iris=null;
  o.av = 1; const r = {}; for (const k of KEYS) r[k] = o[k];
  return r;
}
// 随机一个：发色多半是自然色，帽子 / 眼镜 / 包 / 配饰有一定概率不戴
export function randomLook(rnd = Math.random) {
  const pick = a => a[Math.floor(rnd() * a.length)], keys = o => Object.keys(o).filter(k => k !== 'none');
  const o = {av: 1, face: pick(keys(FACE.face)), eyes: pick(keys(FACE.eyes)), brows: pick(keys(FACE.brows)), mouth: pick(keys(FACE.mouth)), blush: rnd() < .7, freckles: rnd() < .25,
    hairStyle: pick(keys(FACE.hairStyle)), hairColor: (rnd() < .65 ? pick(HAIR_COLORS10.slice(0, 5)) : pick(HAIR_COLORS10))[1], skin: pick(SKINS6)[1],
    k: +(.92 + rnd() * .16).toFixed(2), w: +(.9 + rnd() * .2).toFixed(2)};
  const odds = {hat: .4, glasses: .3, bag: .45, acc: .35};
  for (const s in WEAR) {
    const ck = SLOT_COLOR[s];
    if (odds[s] !== undefined && rnd() > odds[s]) {o[s] = null; o[ck] = null; continue;}
    let k = pick(keys(WEAR[s])); if (s === 'glasses' && k === 'goggles') k = 'frame'; if (s === 'top' && k === 'jersey') k = 'tee';
    o[s] = k; o[ck] = pick(WEAR[s][k].c);
  }
  return normLook(o);
}
// 数三角面（汇报和自测用）
export function countTris(obj) {let n = 0; obj.traverse(m => {if (m.isMesh && m.geometry) {const g = m.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3;}}); return Math.round(n);}

// ---------------- 拼装 ----------------
// 身材（2026-12-10 收窄）：身子横向 SX、前后 SZ、竖向 SY，头 HS，胳膊自然下垂外张 ARMZ 弧度；NECK 是身子顶（脖子）原来的高度
//   站着：宽（含手）约 0.55 米，头宽 0.47 米，身高（到头发顶）约 1.64 米 × 身高系数 k
export const SX = .74, SZ = .85, SY = 1.13, HS = .78, ARMZ = .07, NECK = 1.03;
const CACHE = new WeakMap();
export function makeAvatarParts(THREE) {
  if (CACHE.has(THREE)) return CACHE.get(THREE);
  const mats = new Map();
  const M = (c, o = {}) => {const k = c + JSON.stringify(o); if (!mats.has(k)) {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .62, metalness: 0}, o)); m.userData.toy = true; mats.set(k, m);} return mats.get(k);};
  const RB = (w, h, d, r, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001));
  const RBp = (w, h, d, r) => RB(w, h, d, r, 1);   // 小部件：圆角只切 1 段（toy.js 同款）
  const S = (r, w = 10, h = 8, ...a) => new THREE.SphereGeometry(r, w, h, ...a);
  const Cy = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
  const Ca = (r, l, rs = 8) => new THREE.CapsuleGeometry(r, l, 3, rs);
  const To = (R, t, rs, ts, arc) => new THREE.TorusGeometry(R, t, rs, ts, arc);
  const put = (grp, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => {const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); me.castShadow = true; me.receiveShadow = true; grp.add(me); return me;};
  const shade = (c, f) => {const k = new THREE.Color(c); k.r = Math.min(1, k.r * f); k.g = Math.min(1, k.g * f); k.b = Math.min(1, k.b * f); return '#' + k.getHexString();};
  const PI = Math.PI;

  function build(o0 = {}) {
    const o = Object.assign({}, o0);
    for (const s of ['hat', 'glasses', 'bag', 'acc']) if (o[s] === 'none') o[s] = null;
    if (o.hairStyle === 'cap') {o.hairStyle = 'short'; if (!o.hat) o.hat = 'cap';}
    const g = new THREE.Group();
    const skinC = o.skin || '#f6d2b8', skin = M(skinC, {roughness: .7});
    const topC = o.topColor || o.shirt || '#ff8a5c', botC = o.bottomColor || o.pants || '#3a5a9a', shoeC = o.shoeColor || o.shoes || '#f4f4f2', hairC = o.hairColor || o.hair || '#3a2a20';
    const shirt = M(topC), pants = M(botC), shoes = M(shoeC), hair = M(hairC, {roughness: .8});
    const white = M('#f4f2ec', {roughness: .55}), dark = M('#2b2d31', {roughness: .5});
    const sit = !!o.sit, top = o.top || 'tee', bot = o.bottom || 'pants', shoe = o.shoe || 'sneaker';
    const hatK = o.helmet ? null : o.hat || null, hatC = o.hatColor || (WEAR.hat[hatK] && WEAR.hat[hatK].c ? WEAR.hat[hatK].c[0] : hatK === 'swimcap' ? '#f2f2ee' : '#2b3a55');
    const covered = !!o.helmet || ['cap', 'bucket', 'straw', 'beanie', 'beret', 'swimcap','hardhat'].includes(hatK);   // 罩住头顶的帽子：刘海、丸子、刺刺收起来
    const accK = !oldAvatar&&['headphones','watch','necklace'].includes(o.acc)?null:o.acc||null, accM = M(o.accColor || (WEAR.acc[accK] && WEAR.acc[accK].c ? WEAR.acc[accK].c[0] : '#c9a24a'), {roughness: .45});
    const bagK = o.bag || null, bagM = M(o.bagColor || (WEAR.bag[bagK] && WEAR.bag[bagK].c ? WEAR.bag[bagK].c[0] : '#3a4a6a'), {roughness: .75});

    // ---- 腿 + 鞋（每条腿一组，原点在胯；走路时整组绕胯摆） ----
    const parts = {shoes:[],wrist:[],headwear:[],covered};
    const legs = [];
    for (const sd of [-1, 1]) {
      const leg = new THREE.Group(); leg.position.set(sd * .11, .56, 0); g.add(leg);
      if (bot === 'pants' || bot === 'jeans' || bot === 'overalls') {put(leg, Ca(.095, .3, 10), pants, 0, -.22, 0); if (bot === 'jeans') put(leg, Cy(.1, .1, .05, 10), M(shade(botC, 1.3)), 0, -.37, 0);}   // 牛仔裤：裤脚卷边
      else if (bot === 'wide') put(leg, Cy(.105, .15, .42, 12), pants, 0, -.22, 0);
      else {
        put(leg, Ca(.085, .3, 8), skin, 0, -.24, 0);
        if (bot === 'shorts' || bot === 'sportshorts') put(leg, Cy(.11, .115, .2, 12), pants, 0, -.08, 0);
        if (bot === 'sportshorts') put(leg, RBp(.012, .2, .05, .004), white, sd * .112, -.08, 0);
        if (bot === 'trunks') put(leg, Cy(.1, .1, .08, 12), pants, 0, -.04, 0);
      }
      parts.shoes.push(leg.children.length);
      if (shoe === 'canvas') {put(leg, RBp(.17, .05, .28, .02), white, 0, -.5, .05); put(leg, RBp(.16, .08, .26, .05), shoes, 0, -.45, .05); put(leg, RBp(.1, .012, .1, .005), white, 0, -.405, .09);}
      else if (shoe === 'sneaker') {put(leg, RBp(.18, .06, .3, .03), white, 0, -.5, .05); put(leg, RBp(.17, .1, .28, .06), shoes, 0, -.44, .05); put(leg, RBp(.175, .02, .12, .01), white, 0, -.45, -.02);}
      else if (shoe === 'hightop') {put(leg, RBp(.18, .06, .3, .03), white, 0, -.5, .05); put(leg, RBp(.17, .11, .28, .05), shoes, 0, -.44, .05); put(leg, Cy(.1, .1, .13, 10), shoes, 0, -.37, -.01); put(leg, RBp(.13, .05, .07, .02), white, 0, -.46, .17);}
      else if (shoe === 'loafer') {put(leg, RBp(.17, .03, .28, .012), dark, 0, -.515, .05); put(leg, RBp(.16, .07, .27, .03), shoes, 0, -.47, .05); put(leg, RBp(.1, .016, .045, .006), M(shade(shoeC, .7)), 0, -.432, .11);}
      else if (shoe === 'boots') {put(leg, RBp(.18, .04, .29, .015), dark, 0, -.51, .05); put(leg, RBp(.17, .1, .28, .05), shoes, 0, -.45, .05); put(leg, Cy(.105, .11, .2, 10), shoes, 0, -.34, -.01);}
      else if (shoe === 'rainboots') {put(leg, RBp(.18, .1, .29, .05), shoes, 0, -.47, .05); put(leg, Cy(.115, .115, .3, 10), shoes, 0, -.31, 0); put(leg, Cy(.12, .12, .03, 10), white, 0, -.165, 0);}
      else if (shoe === 'sandal') {put(leg, RBp(.16, .035, .28, .015), shoes, 0, -.515, .05); put(leg, RBp(.12, .07, .22, .035), skin, 0, -.47, .05); for (const z of [.12, -.01]) put(leg, RBp(.135, .02, .03, .008), shoes, 0, -.455, z);}
      else if (shoe === 'flipflop') {put(leg, RBp(.15, .03, .27, .015), shoes, 0, -.515, .05); put(leg, RBp(.12, .07, .2, .035), skin, 0, -.47, .05); put(leg, RBp(.13, .012, .02, .006), shoes, 0, -.44, .1);}
      else put(leg, RB(.17, .12, .28, .06, 2), shoes, 0, -.47, .05);
      if (sit) leg.rotation.x = -1.35;
      legs.push(leg);
    }

    // ---- 身子 + 上衣 ----
    parts.torso = put(g, RB(.46, .46, .3, .13), top === 'bare' ? skin : top === 'stripe' ? white : shirt, 0, .8, 0);
    if (top === 'stripe') for (const y of [.66, .78, .9]) put(g, RBp(.468, .035, .308, .017), shirt, 0, y, 0);                          // 海魂衫：白底三道横条
    else if (top === 'sweater') {put(g, To(.12, .04, 6, 14), M(shade(topC, .88)), 0, 1.02, 0, PI / 2, 0, 0); put(g, RBp(.47, .06, .31, .03), M(shade(topC, .88)), 0, .6, 0);}   // 毛衣：粗领口 + 下摆罗纹
    else if (top === 'jacket') {put(g, RBp(.12, .42, .02, .01), white, 0, .8, .152); put(g, RBp(.012, .42, .01, .004), M(shade(topC, .7)), .068, .8, .158);   // 夹克：敞开的前襟露出里面白 T + 拉链
      for (const sd of [-1, 1]) {put(g, RBp(.12, .03, .11, .012), shirt, sd * .09, 1.03, .09, .5, 0, sd * .35); put(g, RBp(.1, .07, .015, .01), M(shade(topC, .85)), sd * .14, .66, .155);}}   // 立领 + 两个口袋
    else if (top === 'coat') {put(g, Cy(.245, .3, .3, 14), shirt, 0, .5, 0).scale.set(1, 1, .8); put(g, RBp(.49, .045, .33, .02), M(shade(topC, .7)), 0, .63, 0);   // 风衣：下摆盖过胯 + 腰带
      for (const sd of [-1, 1]) put(g, RBp(.08, .2, .02, .01), M(shade(topC, .85)), sd * .065, .92, .155, 0, 0, -sd * .35); for (let k = 0; k < 2; k++) put(g, S(.016, 6, 4), dark, .09, .78 - k * .1, .158);}
    else if (top === 'shirt' || top === 'polo') {for (const sd of [-1, 1]) put(g, RBp(.13, .025, .1, .01), top === 'shirt' ? white : shirt, sd * .07, 1.02, .12, .35, 0, sd * .5);
      const n = top === 'shirt' ? 4 : 2; for (let k = 0; k < n; k++) put(g, S(.014, 6, 4), top === 'shirt' ? white : dark, 0, .98 - k * .1, .155);}
    else if (top === 'hoodie') {put(g, To(.17, .065, 8, 16), shirt, 0, 1.04, -.04, PI / 2 + .25, 0, 0); put(g, RBp(.3, .12, .04, .02), shirt, 0, .66, .145); for (const sd of [-1, 1]) put(g, Cy(.008, .008, .16, 5), white, sd * .05, .93, .155);}
    else if (top === 'tank' || top === 'jersey' || top === 'swim') {put(g, RBp(.3, .05, .02, .01), skin, 0, 1.0, .145);
      if (top === 'jersey') {put(g, RBp(.2, .16, .01, .01), white, 0, .78, .152); put(g, RBp(.08, .1, .012, .004), M(o.numColor || '#2b2d31'), 0, .78, .156); for (const sd of [-1, 1]) put(g, RBp(.02, .2, .31, .01), white, sd * .232, .9, 0);}}
    else if (top === 'tee') put(g, To(.075, .012, 5, 12), shirt, 0, 1.03, .1, PI / 2, 0, 0);
    parts.front=g.children.slice(g.children.indexOf(parts.torso)+1);
    // ---- 下装挂在身子上的部分（裙子、裤腰、背带） ----
    if (bot === 'skirt') put(g, Cy(.24, .31, .3, 16), pants, 0, .52, 0).scale.set(1, 1, .8);
    else if (bot === 'pleated') put(g, Cy(.24, .34, .28, 12), M(botC, {flatShading: true}), 0, .5, 0).scale.set(1, 1, .82);   // 百褶裙：12 条棱的平面着色，像一道道褶
    else if (bot === 'longskirt') put(g, Cy(.24, .34, .46, 16), pants, 0, .42, 0).scale.set(1, 1, .82);
    else if (bot === 'overalls') {put(g, RBp(.45, .09, .3, .035), pants, 0, .59, 0); put(g, RBp(.26, .2, .03, .012), pants, 0, .74, .152); for (const sd of [-1, 1]) {put(g, RBp(.045, .24, .02, .01), pants, sd * .1, .92, .152); put(g, S(.016, 6, 4), M('#c9a24a', {metalness: .4, roughness: .35}), sd * .1, .82, .17);}}
    else if (bot !== 'pants' && bot !== 'jeans' && bot !== 'wide' && bot !== 'cargo' && bot !== 'jog') put(g, RBp(.44, .1, .29, .04), pants, 0, .55, 0);   // 短裤 / 泳裤 / 泳衣下摆的裤腰

    // ---- 胳膊（每条一组，原点在肩） ----
    const arms = [], bareArm = ['tank', 'jersey', 'swim', 'bare'].includes(top), shortSl = top === 'tee' || top === 'polo';
    for (const sd of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(sd * .27, .97, 0); g.add(arm);
      if (bareArm) put(arm, Ca(.062, .22, 8), skin, 0, -.15, 0);
      else if (shortSl) {put(arm, Ca(.062, .22, 8), skin, 0, -.16, 0); put(arm, Cy(.085, .09, .14, 10), shirt, 0, -.05, 0);}
      else {put(arm, Ca(.072, .22, 8), top === 'stripe' ? white : shirt, 0, -.15, 0);
        if (top === 'stripe') for (const y of [-.08, -.18]) put(arm, Cy(.076, .076, .035, 10), shirt, 0, y, 0);
        if (top === 'sweater') put(arm, Cy(.076, .076, .05, 10), M(shade(topC, .88)), 0, -.26, 0);}
      put(arm, S(.075, 10, 8), skin, 0, -.32, 0);
      parts.wrist.push(arm.children.length);
      if (sd < 0 && accK === 'watch') {put(arm, Cy(.078, .078, .035, 10), accM, 0, -.265, 0); put(arm, Cy(.03, .03, .02, 10), white, 0, -.265, .075, PI / 2, 0, 0);}   // 手表戴左手
      if (sd < 0 && bagK === 'handbag') {put(arm, RBp(.2, .15, .08, .03), bagM, 0, -.48, .02); put(arm, To(.045, .01, 4, 10, PI), bagM, 0, -.405, .02);}          // 手提包拎在左手
      if (sd > 0 && bagK === 'bucketbag') {put(arm, Cy(.08, .065, .16, 12), bagM, 0, -.48, 0); put(arm, To(.05, .01, 4, 10, PI), bagM, 0, -.4, 0, 0, PI / 2, 0);}   // 水桶包拎在右手
      arm.rotation.z = sd * ARMZ;
      arms.push(arm);
    }

    // ---- 包（背在身上的） ----
    const packStart=g.children.length;
    if (bagK === 'backpack') {put(g, RBp(.36, .38, .16, .06), bagM, 0, .82, -.23); put(g, RBp(.26, .12, .06, .03), bagM, 0, .7, -.32); for (const sd of [-1, 1]) put(g, RBp(.05, .4, .03, .015), bagM, sd * .12, .83, .155);}
    else if (bagK === 'tote') {put(g, RBp(.06, .3, .26, .02), bagM, -.3, .5, .02); put(g, RBp(.02, .5, .03, .01), bagM, -.22, .85, .05, 0, 0, -.35);}
    else if (bagK === 'crossbody') {put(g, RBp(.035, .515, .02, .01), bagM, -.014, .82, .182, 0, 0, -.765); put(g, RBp(.17, .13, .06, .03), bagM, -.24, .56, .11); put(g, RBp(.17, .05, .065, .02), M(shade(o.bagColor || '#9a6a4a', .8)), -.24, .61, .112);}
    else if (bagK === 'messenger') {put(g, RBp(.035, .6, .02, .01), bagM, .02, .8, .158, 0, 0, -.8); put(g, RBp(.07, .24, .3, .03), bagM, .29, .54, 0); put(g, RBp(.075, .1, .3, .02), M(shade(o.bagColor || '#6b4a32', .8)), .292, .62, 0);}
    else if (bagK === 'waist') {put(g, To(.25, .014, 4, 20), bagM, 0, .6, 0, PI / 2, 0, 0).scale.set(1, .66, 1); put(g, RBp(.2, .1, .07, .035), bagM, 0, .6, .17);}
    else if (bagK === 'drawstring') {put(g, RBp(.32, .36, .05, .02), bagM, 0, .82, -.18); for (const sd of [-1, 1]) put(g, Cy(.008, .008, .42, 4), dark, sd * .12, .82, .155);}

    if(bagK==='backpack')parts.pack=g.children.slice(packStart);
    // ---- 配饰（脖子上的） ----
    if (accK === 'scarf') {put(g, To(.15, .055, 8, 16), accM, 0, 1.03, 0, PI / 2, 0, 0).scale.set(1, .85, 1); put(g, RBp(.09, .22, .04, .02), accM, .08, .88, .16, 0, 0, .1);}
    else if (accK === 'necklace') {put(g, To(.14, .009, 4, 18), accM, 0, .99, .03, 1.2, 0, 0); put(g, S(.025, 8, 6), accM, 0, .925, .158);}
    else if (accK === 'tie') {put(g, RBp(.05, .045, .03, .01), accM, 0, 1.0, .16); put(g, RBp(.06, .26, .02, .01), accM, 0, .85, .158);}
    else if (accK === 'bowtie') {for (const sd of [-1, 1]) put(g, RBp(.07, .06, .03, .015), accM, sd * .045, 1.0, .16, 0, 0, sd * .3); put(g, S(.02, 6, 4), accM, 0, 1.0, .175);}

    // ---- 头 ----
    const head = new THREE.Group(); head.position.set(0, 1.32, 0); g.add(head);
    const fc = o.face || 'round';
    put(head, S(.3, 20, 14), skin, 0, 0, 0).scale.set(...(fc === 'oval' ? [.93, 1.0, .95] : fc === 'square' ? [1.02, .94, .95] : fc === 'heart' ? [.95, 1.0, .95] : [1, .96, .95]));
    if (fc === 'square') put(head, RB(.5, .26, .44, .12, 2), skin, 0, -.13, -.01);                    // 方脸：下巴两角方一点
    else if (fc === 'heart') put(head, S(.15, 12, 8), skin, 0, -.17, .1).scale.set(1, .9, .9);          // 瓜子脸：尖一点的下巴
    // 头发
    const hs = hatK === 'swimcap' ? 'buzz' : o.hairStyle || 'short', tufts = !covered;
    if (!oldAvatar) head.clear();
    if (o.helmet) {
      const hm = M(o.helmet, {roughness: .35});
      put(head, S(.345, 20, 12, 0, PI * 2, 0, PI * .55), hm, 0, .02, -.01).rotation.x = -.25;
      put(head, To(.33, .035, 8, 24, PI), M('#f4f4f2', {roughness: .3}), 0, .02, .03);
      put(head, RB(.5, .05, .06, .02, 1), hm, 0, -.07, .27);
    } else if (hs === 'buzz' || hs === 'elder') {
      put(head, S(.307, 20, 12, 0, PI * 2, 0, PI * (hs === 'buzz' ? .47 : .5)), hair, 0, .015, -.02).rotation.x = -.38;
      if (hs === 'elder') for (const sd of [-1, 1]) put(head, S(.07, 8, 6), hair, sd * .27, -.02, -.06);
    } else {
      if (oldAvatar) put(head, S(.315, 20, 12, 0, PI * 2, 0, PI * .52), hair, 0, .02, -.02).rotation.x = -.35;
      if (oldAvatar && (hs === 'bob' || hs === 'long')) put(head, S(.33, 20, 12, PI / 2 + .95, PI * 2 - 1.9, 0, PI * (hs === 'long' ? .7 : .66)), hair, 0, -.01, -.05).rotation.x = -.12;
      if (oldAvatar && hs === 'long') {put(head, RB(.5, .42, .12, .06, 2), hair, 0, -.3, -.17); for (const sd of [-1, 1]) put(head, RBp(.07, .36, .12, .035), hair, sd * .27, -.24, -.03);}   // 长直发：后背一片 + 两边垂到肩
      if (oldAvatar && hs === 'mid') {if (tufts) for (const sd of [-1, 1]) put(head, S(.15, 12, 8), hair, sd * .13, .17, .13).scale.set(1, .7, .75); for (const sd of [-1, 1]) put(head, S(.1, 10, 8), hair, sd * .26, -.02, .02).scale.set(.6, 1.3, 1);}
      else if (hs === 'curly') {for (let k = 0; k < 9; k++) {const a = k / 9 * PI * 2, r = .27, y = .12 + .08 * Math.sin(a * 2); if (!tufts && Math.sin(a) > .2) continue; put(head, S(.085, 8, 6), hair, Math.cos(a) * r, y, Math.sin(a) * r * .9 - .02);} if (tufts) put(head, S(.12, 10, 8), hair, 0, .24, .05);}
      else if (oldAvatar && hs === 'side') {if (tufts) put(head, S(.17, 12, 8), hair, -.07, .19, .14, 0, 0, .25).scale.set(1.5, .6, .8); put(head, S(.1, 10, 8), hair, .26, -.02, .03).scale.set(.6, 1.3, 1);}   // 侧分：一大绺往一边梳
      else if (oldAvatar && hs === 'spiky') {if (tufts) {const up = new THREE.Vector3(0, 1, 0); for (let k = 0; k < 8; k++) {const a = k / 8 * PI * 2, p = k % 2 ? .55 : .35, d = new THREE.Vector3(Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a) - .25).normalize();   // 刺刺头：一圈小尖
        const m = put(head, new THREE.ConeGeometry(.075, .19, 6), hair, d.x * .3, d.y * .3 + .02, d.z * .3 - .02); m.quaternion.setFromUnitVectors(up, d);}}}
      else if (oldAvatar && tufts) {put(head, S(.12, 10, 8), hair, .1, .2, .14); put(head, S(.11, 10, 8), hair, -.12, .21, .12);}
      if (hs === 'pony') {put(head, Ca(.075, .2, 8), hair, 0, -.06, -.33).rotation.x = .45; put(head, S(.055, 8, 6), M(o.band || '#c0503f'), 0, .08, -.3);}
      if (hs === 'twin') for (const sd of [-1, 1]) {put(head, Ca(.07, .22, 8), hair, sd * .32, -.13, -.12, 0, 0, sd * .3); put(head, S(.045, 8, 6), M(o.band || '#e8616a'), sd * .27, .02, -.12);}   // 双马尾
      if (hs === 'bun' && tufts) put(head, S(.13, 12, 10), hair, 0, .29, -.1);
      if (hs === 'twinbun' && tufts) for (const sd of [-1, 1]) put(head, S(.1, 10, 8), hair, sd * .2, .24, -.06);
      if (hs === 'braid') {const P = [[.18, -.1, -.24, .075], [.22, -.2, -.2, .07], [.25, -.3, -.14, .065], [.26, -.4, -.08, .06], [.26, -.49, -.03, .055]];   // 麻花辫：从脑后绕到右肩前
        for (const [x, y, z, r] of P) put(head, S(r, 8, 6), hair, x, y, z); put(head, S(.035, 6, 4), M(o.band || '#e8616a'), .26, -.55, 0);}
    }
    // 帽子
    const hatStart=head.children.length;
    if (hatK) {
      const hm = M(hatC, {roughness: hatK === 'straw' ? .9 : .7});
      if (hatK === 'cap') {put(head, S(.33, 20, 10, 0, PI * 2, 0, PI * .42), hm, 0, .03, -.01).rotation.x = -.18; put(head, RBp(.34, .035, .2, .015), hm, 0, .13, .27).rotation.x = .12;}
      else if (hatK === 'bucket') {put(head, Cy(.25, .3, .2, 18), hm, 0, .24, -.01); put(head, Cy(.42, .44, .025, 22), hm, 0, .135, -.01).rotation.x = -.06;}
      else if (hatK === 'swimcap') put(head, S(.322, 20, 12, 0, PI * 2, 0, PI * .52), hm, 0, .02, -.02).rotation.x = -.3;
      else if (hatK === 'straw') {put(head, Cy(.22, .28, .17, 16), hm, 0, .25, -.01); put(head, Cy(.58, .6, .02, 24), hm, 0, .155, -.01); put(head, Cy(.285, .285, .05, 16), M(o.ribbon || '#3a3f47'), 0, .19, -.01);}
      else if (hatK === 'beanie') {put(head, S(.33, 18, 10, 0, PI * 2, 0, PI * .5), hm, 0, .04, -.02).rotation.x = -.22; put(head, To(.31, .045, 6, 20), M(shade(hatC, .85)), 0, .06, -.02, PI / 2 - .22, 0, 0); put(head, S(.075, 8, 6), M(shade(hatC, 1.15)), 0, .37, -.1);}   // 毛线帽：翻边 + 毛球
      else if (hatK === 'beret') {put(head, S(.33, 18, 8), hm, .03, .2, -.03, 0, 0, -.2).scale.set(1.08, .36, 1.05); put(head, S(.022, 6, 4), hm, .0, .32, -.02);}
      else if (hatK === 'visor') {put(head, To(.31, .022, 4, 22), hm, 0, .12, -.01, PI / 2 - .15, 0, 0); put(head, RBp(.34, .025, .19, .01), hm, 0, .15, .32, .15, 0, 0);}
      else if (hatK === 'bow') {for (const sd of [-1, 1]) put(head, RBp(.1, .085, .04, .03), hm, .15 + sd * .055, .25, .1, 0, 0, sd * .35); put(head, S(.025, 6, 4), hm, .15, .25, .12);}   // 蝴蝶结发夹
      else if (hatK === 'headband') put(head, To(.322, .022, 5, 20, PI), hm, 0, .03, .03, -.35, 0, 0);   // 发箍：从左耳上到右耳上
    }
    if(hatK==='cap')parts.capPieces=head.children.slice(hatStart);
    parts.headwear.push(...head.children);
    if (oldAvatar) {
    // 五官：眼睛
    const eyeM = M('#1d1a18', {roughness: .3}), hl = M('#ffffff'), ey = o.eyes || 'dot';
    for (const sd of [-1, 1]) {
      const x = sd * .1;
      if (ey === 'big') {put(head, S(.054, 12, 8), eyeM, x, 0, .272).scale.set(1, 1.25, .5); put(head, S(.017, 6, 5), hl, x + .015, .025, .295); put(head, S(.008, 5, 4), hl, x - .012, -.018, .294);}
      else if (ey === 'round') {put(head, S(.054, 12, 8), hl, x, 0, .268).scale.set(1, 1, .4); put(head, S(.034, 10, 8), eyeM, x, -.005, .284).scale.set(1, 1.1, .5); put(head, S(.01, 5, 4), hl, x + .011, .012, .3);}
      else if (ey === 'smile') put(head, To(.034, .011, 5, 10, PI), eyeM, x, -.012, .283);
      else if (ey === 'sleepy') put(head, RBp(.075, .016, .02, .007), eyeM, x, -.005, .283, 0, 0, -sd * .08);
      else if (ey === 'cat' || ey === 'droop') {put(head, S(.045, 10, 8), eyeM, x, 0, .275, 0, 0, sd * (ey === 'cat' ? .4 : -.4)).scale.set(1.2, 1, .5); put(head, S(.012, 6, 5), hl, x + .012, .016, .292);}
      else {put(head, S(.042, 10, 8), eyeM, x, 0, .275).scale.set(1, 1.25, .5); put(head, S(.012, 6, 5), hl, x + .012, .02, .292);
        if (ey === 'lash') {put(head, RBp(.032, .01, .01, .004), eyeM, x + sd * .04, .045, .282, 0, 0, sd * .6); put(head, RBp(.028, .01, .01, .004), eyeM, x + sd * .048, .022, .282, 0, 0, sd * .2);}}
      // 眉毛（发色）
      const br = o.brows || 'short';
      if (br === 'short') put(head, RBp(.07, .016, .02, .007), hair, x, .1, .262, -.3, 0, 0);
      else if (br === 'thick') put(head, RBp(.09, .032, .022, .012), hair, x, .1, .26, -.3, 0, 0);
      else if (br === 'arch') put(head, To(.045, .009, 4, 8, PI), hair, x, .07, .264, -.3, 0, 0);
      else if (br === 'sharp') put(head, RBp(.09, .02, .02, .008), hair, x + sd * .005, .1, .262, -.3, 0, sd * .28);
      else if (br === 'worried') put(head, RBp(.08, .018, .02, .008), hair, x, .1, .262, -.3, 0, -sd * .3);
      // 腮红、雀斑
      if (o.blush !== false) put(head, new THREE.CircleGeometry(.04, 12), M('#ff9a9a', {transparent: true, opacity: .55}), sd * .17, -.08, .262).rotation.y = sd * .5;
      if (o.freckles) for (const [dx, dy] of [[.12, -.04], [.15, -.055], [.135, -.07]]) put(head, S(.008, 5, 4), M('#a0603a', {roughness: .8}), sd * dx, dy, Math.sqrt(Math.max(0, .09 - dx * dx - dy * dy)) * .95 + .004);
    }
    // 嘴
    const lip = M('#c8463a'), mo = o.mouth || 'smile';
    if (mo === 'grin') {put(head, S(.055, 12, 6, 0, PI * 2, PI / 2, PI / 2), M('#a8343a'), 0, -.095, .262, -.3, 0, 0).scale.set(1, 1, .7); put(head, RBp(.07, .015, .012, .005), hl, 0, -.1, .287);}
    else if (mo === 'o') put(head, To(.02, .009, 5, 10), lip, 0, -.105, .284);
    else if (mo === 'flat') put(head, RBp(.06, .012, .015, .005), lip, 0, -.105, .283);
    else if (mo === 'cat') for (const sd of [-1, 1]) put(head, To(.018, .006, 4, 8, PI), lip, sd * .018, -.095, .284, 0, 0, PI);
    else {put(head, S(.04, 10, 6, 0, PI * 2, PI / 2, PI / 2), lip, 0, -.1, .27, -.3, 0, 0); if (mo === 'tongue') put(head, S(.022, 8, 6), M('#f08a9a'), 0, -.128, .28).scale.set(1, .7, .6);}
    }
    const glassStart = head.children.length;
    // 眼镜
    const gK = o.glasses, gC = o.glassesColor || (WEAR.glasses[gK] && WEAR.glasses[gK].c ? WEAR.glasses[gK].c[0] : '#2b2d31'), gm = M(gC, {roughness: .4});
    if (gK === 'frame') {for (const sd of [-1, 1]) {put(head, RBp(.13, .1, .02, .02), gm, sd * .1, 0, .292); put(head, RBp(.1, .07, .022, .015), M('#d8e4ea', {roughness: .1}), sd * .1, 0, .294);} put(head, RBp(.06, .015, .015, .006), gm, 0, .02, .298);}
    else if (gK === 'round' || gK === 'gold') {const t = gK === 'gold' ? .006 : .01; for (const sd of [-1, 1]) put(head, To(.058, t, 5, 14), gK === 'gold' ? M(gC, {roughness: .3, metalness: .5}) : gm, sd * .1, 0, .29); put(head, RBp(.06, .012, .012, .005), gm, 0, .01, .296);}
    else if (gK === 'half') {for (const sd of [-1, 1]) {put(head, RBp(.13, .025, .02, .01), gm, sd * .1, .035, .292); put(head, RBp(.11, .06, .012, .02), M('#d8e4ea', {roughness: .1}), sd * .1, .005, .292);} put(head, RBp(.06, .015, .015, .006), gm, 0, .03, .298);}
    else if (gK === 'sun') {for (const sd of [-1, 1]) put(head, RBp(.14, .1, .025, .04), M(gC, {roughness: .1, metalness: .3}), sd * .1, 0, .292); put(head, RBp(.07, .02, .02, .008), dark, 0, .03, .298);}
    else if (gK === 'aviator') {for (const sd of [-1, 1]) put(head, S(.065, 12, 8), M(gC, {roughness: .1, metalness: .3}), sd * .1, -.008, .286).scale.set(1.1, .95, .35); put(head, RBp(.2, .01, .01, .004), M('#c9a24a', {metalness: .5, roughness: .3}), 0, .04, .3);}
    else if (gK === 'tint') {for (const sd of [-1, 1]) put(head, RBp(.13, .09, .02, .035), M(gC, {roughness: .15}), sd * .1, 0, .292); put(head, RBp(.06, .015, .015, .006), M('#f4f2ec'), 0, .02, .298);}
    else if (gK === 'goggles') {const m2 = M(o.goggleColor || gC || '#2b6fb5', {roughness: .15, metalness: .2}); for (const sd of [-1, 1]) put(head, RBp(.11, .07, .03, .03), m2, sd * .09, .01, .29); put(head, To(.305, .01, 4, 24), dark, 0, .01, -.01, PI / 2, 0, 0);}
    else if (gK) {const m2 = M('#2b2d31', {roughness: .4}); for (const sd of [-1, 1]) put(head, To(.058, .009, 5, 12), m2, sd * .1, 0, .29); put(head, RBp(.06, .012, .012, .005), m2, 0, .01, .295);}
    parts.glasses = head.children.slice(glassStart);
    // 配饰（头上的）：戴头盔时不戴
    if (!o.helmet) {
      if (accK === 'earrings') for (const sd of [-1, 1]) {put(head, S(.018, 6, 4), accM, sd * .29, -.08, .02); put(head, To(.028, .007, 4, 10), accM, sd * .292, -.12, .02, 0, PI / 2, 0);}
      else if (accK === 'headphones') {put(head, To(.335, .025, 6, 18, PI), accM, 0, .02, 0); for (const sd of [-1, 1]) put(head, Cy(.085, .085, .07, 12), accM, sd * .31, 0, 0, 0, 0, PI / 2);}
      else if (accK === 'flower') {const c = new THREE.Vector3(-.18, .2, .15); for (let k = 0; k < 5; k++) {const a = k / 5 * PI * 2; put(head, S(.04, 8, 6), accM, c.x + Math.cos(a) * .045, c.y + Math.sin(a) * .045, c.z + .01);} put(head, S(.03, 6, 4), M('#ffc93c'), c.x, c.y, c.z + .03);}
    }
    // 收窄（地编 2026-12-10，过渡版，以后人物重做）：原来宽 0.83 米（大头 + 粗胳膊），和屋里 0.8 米的门一样宽。
    //   头以外的部分装进 inner：横向 × SX、前后 × SZ、竖向 × SY（坐着不拉长，坐垫高度照旧）；头整体 × HS，搁在拉高后的脖子上。
    //   胳膊、腿、包、配饰都在 inner 里一起缩，别处改胳膊的局部位置（wear.js 骑手）照样对得上
    const sy = sit ? 1 : SY, inner = new THREE.Group(); inner.name = 'avBody';
    for (const c of [...g.children]) if (c !== head) inner.add(c);
    inner.scale.set(SX, sy, SZ); g.add(inner);
    head.scale.setScalar(HS); head.position.y = NECK * sy + .29 * HS;
    // 年龄（路人那套；玩家一般用不到）
    if (o.age === 'kid') {g.scale.setScalar(.7); head.scale.setScalar(HS * 1.12); head.position.y = NECK * sy + .31 * HS;}
    else if (o.age === 'elder') g.scale.setScalar(.95);
    g.userData = {arms, legs, head, look: o, av: true, inner};
    if (!oldAvatar) {
      parts.headwear.push(...head.children.slice(glassStart));
      return bindFigure(THREE,g,parts,{...normLook(o),child:o.age==='kid',sit,helmet:o.helmet,topColor:topC,bottomColor:botC,hairColor:hairC,skin:skinC});
    }
    return g;
  }
  const api = {build, M};
  CACHE.set(THREE, api);
  return api;
}

// ---------------- 小舞台：单独一个小画布拍小人（捏脸界面的预览、身份证照片） ----------------
// makeStage(THREE, {w, h, bg}) → {renderer, scene, camera, holder, setLook(look), aim(kind, k), render(), dispose()}
//   bg 不给就是透明底；aim('full') 全身、aim('face') 脸部特写、aim('bust') 正脸半身（证件照）
export function makeStage(THREE, {w = 300, h = 380, bg = null, canvas = null, pr = 0, pedestal = false} = {}) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: !bg, preserveDrawingBuffer: true, canvas: canvas || undefined});
  renderer.setPixelRatio(pr || Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (bg) renderer.setClearColor(bg, 1); else renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff6ef', '#d9c6c6', 1.87));
  const key = new THREE.DirectionalLight('#fff1dc', 2.2); key.position.set(1.6, 3.2, 3); key.castShadow = true; key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, {left: -1.2, right: 1.2, top: 2.2, bottom: -.3, near: .5, far: 10}); key.shadow.normalBias=.014; key.shadow.bias = -.0016; scene.add(key);
  const edge = new THREE.DirectionalLight('#ffdfad', 2.1); edge.position.set(-1.5,2.4,-1.9); scene.add(edge);
  const fill = new THREE.DirectionalLight('#dbe9ff', .87); fill.position.set(-2.5, 1.5, 1.2); scene.add(fill);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(.62, 32), new THREE.ShadowMaterial({opacity: .22})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  let ped = null; if (pedestal) {ped = new THREE.Mesh(new THREE.CylinderGeometry(.66, .7, .1, 40), new THREE.MeshStandardMaterial({color: '#ffdcae', roughness: .7})); ped.position.y = -.051; ped.receiveShadow = true; scene.add(ped);}   // 捏脸界面：小人站在一个奶油色圆台上
  const camera = new THREE.PerspectiveCamera(28, w / h, .1, 40);
  const holder = new THREE.Group(); scene.add(holder);
  const parts = makeAvatarParts(THREE);
  let body = null;
  const disposeBody = () => {if (!body) return; holder.remove(body); if (body.userData.disposeRig) body.userData.disposeRig(); else body.traverse(m => {if (m.isMesh && m.geometry) m.geometry.dispose();}); body = null;};
  function setLook(look) {disposeBody(); const L = normLook(look); body = parts.build(L); body.scale.set(L.w, L.k, L.w); holder.add(body); return body;}
  // 镜头：kind 取景（全身 / 脸 / 半身），k 身高缩放
  const tgt = new THREE.Vector3(), pos = new THREE.Vector3();
  function aim(kind = 'full', k = 1, rate = 1) {
    const hc = 1.46 * k;   // 头中心高
    const fr = kind === 'face' ? [hc, .64, .68] : kind === 'bust' ? [hc - .14 * k, .98, .8] : [.84 * k, 2.08*k, .95];   // [看哪儿, 要装下的高, 要装下的宽]
    const t = Math.tan(camera.fov * Math.PI / 360), d = Math.max(fr[1] / 2 / t, fr[2] / 2 / (t * camera.aspect)) + .3;
    tgt.lerp(new THREE.Vector3(0, fr[0], 0), rate); pos.lerp(new THREE.Vector3(0, fr[0] + .08, d), rate);
    camera.position.copy(pos); camera.lookAt(tgt);
  }
  aim('full', 1, 1);
  function resize(W, H) {renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();}
  return {renderer, scene, camera, holder, setLook, aim, resize, get body() {return body;},
    render() {renderer.render(scene, camera);},
    dispose() {disposeBody(); floor.geometry.dispose(); floor.material.dispose(); if (ped) {ped.geometry.dispose(); ped.material.dispose();} renderer.dispose(); try {renderer.forceContextLoss();} catch (e) {}}};
}
