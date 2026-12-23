// 四座新商场（mall_core.js）的店内商品：每家店自己一张表（菜单、店里摆的、图标都从这里来），不写真实品牌名；生图建模 12-23
// 商品：{n 名字, p 价格, kind:'bag' 进背包 / 'food' 当场吃喝, id, d 一句说明, wear 买了当场穿上, m 店里摆的样子 {t: mall_kit2.js 的 ITEM 名, k 款式, c 颜色…}}
// shopMenu(o, title, extra) 在 mall_act.js 的 MENUS 里登记一张「pj_层_铺位」表，extra 是放在最前面的动手互动
import {MENUS} from './mall_act.js?v=1012';

const G = (n, p, d, id, m) => ({n, p, kind: 'bag', id: 'pj_' + id, d, m});
const W = (n, p, wear, m, d = '') => ({n, p, wear, m, d});
const T = (n, p, st, id, m) => ({n, p, st, dish: 'drink', kind: 'food', id: 'pj_' + id, m});   // 点单走 mall_play.js 的 serve：端上带盖、分层、插吸管的奶茶杯
const top = (n, p, k, c) => W(n, p, {top: k, topColor: c}, {t: 'garment', k, c});
const bot = (n, p, k, c) => W(n, p, {bottom: k, bottomColor: c}, {t: 'garment', k, c});
const bagW = (n, p, k, wk, c) => W(n, p, {bag: wk, bagColor: c}, {t: 'bag', k, c});
const shoeW = (n, p, k, wk, c) => W(n, p, {shoe: wk, shoeColor: c}, {t: 'shoe', k, c});
const watch = (n, p, d, id, k, strap, cs, face) => G(n, p, d, id, {t: 'watch', k, strap, cs, face});
const bust = (n, p, d, id, k, c, gem) => G(n, p, d, id, {t: 'bust', k, c, gem});
const btl = (n, p, d, id, k, c, cap) => G(n, p, d, id, {t: 'bottle', k, c, cap});
const gl = (n, p, k, c, wk) => W(n, p, {glasses: wk}, {t: 'glasses', k, c});
const glG = (n, p, d, id, k, c) => G(n, p, d, id, {t: 'glasses', k, c});

// 店名 → 六样商品（每家都不重样）
export const PJ_SHOPS = {
  // ---------- 服装 ----------
  '银杏服饰': [top('银杏黄针织背心', 269, 'tank', '#d9a93a'), top('奶白法式衬衫', 329, 'shirt', '#f2ede2'), bot('碎花半身裙', 359, 'skirt', '#c97a6a'),
    bot('卡其阔腿裤', 389, 'pants', '#b89a6e'), top('浅杏 T 恤', 149, 'tee', '#efd2b8'), bot('高腰牛仔短裤', 229, 'shorts', '#5a7aa0')],
  'Tory Burch': [top('海军条纹衬衫', 1290, 'shirt', '#2b3a6a'), top('橙红针织 POLO', 1590, 'polo', '#d8552e'), bot('百褶长裙', 2190, 'skirt', '#1f2a4a'),
    top('奶油色无袖背心', 890, 'tank', '#f1e3c4'), bot('白色七分裤', 1390, 'pants', '#f4f2ec'), top('印花 T 恤', 790, 'tee', '#e8a84a')],
  '石间衣橱': [top('石墨灰卫衣', 299, 'hoodie', '#4a4d52'), top('苔绿工装衬衫', 339, 'shirt', '#6b7a4e'), bot('炭黑束脚裤', 319, 'pants', '#2a2b2f'),
    top('燕麦 T 恤', 139, 'tee', '#d9cbb0'), bot('橄榄短裤', 199, 'shorts', '#7a7a4a'), top('砖红 POLO', 229, 'polo', '#9a4a3a')],
  '杨桃衣橱': [top('杨桃黄 T 恤', 129, 'tee', '#f2d24a'), top('薄荷绿背心', 119, 'tank', '#9fd8c0'), bot('白色网球裙', 239, 'skirt', '#f4f4f0'),
    top('天蓝条纹 POLO', 199, 'polo', '#7ab0d8'), bot('浅灰运动短裤', 169, 'shorts', '#b8bcc0'), top('奶黄连帽卫衣', 289, 'hoodie', '#f2e0a0')],
  '鹿鸣衣舍': [top('鹿棕灯芯绒衬衫', 369, 'shirt', '#8a5a3a'), top('雾蓝牛津衬衫', 329, 'shirt', '#8aa4c0'), bot('深棕直筒裤', 399, 'pants', '#4a3426'),
    top('米白粗针背心', 259, 'tank', '#ece4d4'), top('墨绿卫衣', 319, 'hoodie', '#2f4a3a'), bot('驼色百褶裙', 299, 'skirt', '#b08a5a')],
  'Emporio Armani': [top('黑色立领衬衫', 2890, 'shirt', '#1d1d1f'), top('雾灰针织 POLO', 1990, 'polo', '#9a9ca0'), bot('藏青西装裤', 2490, 'pants', '#1f2a3a'),
    top('白色基础 T 恤', 990, 'tee', '#f4f4f2'), top('深灰连帽卫衣', 2290, 'hoodie', '#3a3c40'), bot('黑色半身裙', 2190, 'skirt', '#202022')],
  // ---------- 包和鞋 ----------
  'Coach': [bagW('马车纹托特', 2650, 0, 'tote', '#c9a37a'), G('马鞍包（焦糖）', 3850, '可调肩带', 'coach_saddle', {t: 'bag', k: 5, c: '#a0622e'}), G('翻盖链条包（酒红）', 4250, '金色链条', 'coach_flap', {t: 'bag', k: 1, c: '#7a2a32'}),
    bagW('通勤双肩包（黑）', 3290, 4, 'backpack', '#2a2b2f'), shoeW('皮面休闲鞋', 1890, 0, 'sneaker', '#efe6d6'), shoeW('短靴（深棕）', 2390, 2, 'canvas', '#4a3020')],
  'Michael Kors': [bagW('大号购物托特（米）', 2290, 0, 'tote', '#e6d4b0'), G('金扣水桶包', 2890, '抽绳', 'mk_bucket', {t: 'bag', k: 2, c: '#3a2a22'}), G('晚宴手拿包（金）', 1990, '亮片', 'mk_clutch', {t: 'bag', k: 3, c: '#c9a050'}),
    bagW('旅行双肩包（藏青）', 2590, 4, 'backpack', '#26304a'), shoeW('厚底运动鞋（白）', 1590, 0, 'sneaker', '#f6f4f0'), G('细跟高跟鞋（裸色）', 1790, '7 厘米', 'mk_heel', {t: 'shoe', k: 1, c: '#e0b8a0'})],
  '秋水包铺': [bagW('帆布托特（秋水蓝）', 289, 0, 'tote', '#7a9ab8'), G('相机包（米灰）', 459, '双拉链', 'qs_camera', {t: 'bag', k: 5, c: '#c4bcae'}), bagW('轻便双肩包（雾绿）', 399, 4, 'backpack', '#8aa08a'),
    G('迷你水桶包（白）', 369, '编织纹', 'qs_bucket', {t: 'bag', k: 2, c: '#f0ece2'}), shoeW('帆布鞋（雾蓝）', 239, 0, 'canvas', '#9ab0c8'), G('乐福鞋（棕）', 529, '软底', 'qs_loafer', {t: 'shoe', k: 3, c: '#7a4a2a'})],
  '书院包铺': [bagW('学院风托特（墨绿）', 329, 0, 'tote', '#2f4a3a'), bagW('书包式双肩包（红）', 429, 4, 'backpack', '#a83a3a'), G('信封手拿包（黑）', 299, '磁扣', 'sy_clutch', {t: 'bag', k: 3, c: '#2a2b2f'}),
    G('翻盖邮差包（棕）', 489, '皮扣', 'sy_flap', {t: 'bag', k: 1, c: '#8a5a3a'}), shoeW('白色板鞋', 359, 0, 'sneaker', '#f4f4f2'), G('马丁靴（黑）', 659, '八孔', 'sy_boot', {t: 'shoe', k: 2, c: '#1d1d1f'})],
  // ---------- 珠宝腕表 ----------
  '腕表珠宝': [watch('自动机械表（钢带蓝盘）', 12800, '40 毫米', 'w_steel', 0, '#c9ccd0', '#e8ecf0', '#1d2a3a'), watch('小方表（酒红皮带）', 6800, '白盘', 'w_square', 1, '#8a2f3a', '#d8b26a', '#f4efe6'),
    watch('三眼计时码表', 18800, '黑盘', 'w_chrono', 3, '#1d1d1f', '#e8ecf0', '#1d1d1f'), watch('酒桶形腕表', 15800, '玫瑰金', 'w_tonneau', 2, '#5a3b2a', '#c9a07a', '#f4efe6'),
    watch('八角钢表（绿盘）', 22800, '一体链带', 'w_octa', 4, '#c9ccd0', '#e8ecf0', '#2f4a3a'), bust('钻石项链', 9800, '30 分 · 铂金', 'w_necklace', 0, '#e8ecf0', '#ffffff')],
  '沙坡珠宝': [bust('珍珠项链', 2380, '淡水珍珠 45 厘米', 'sp_pearl', 0, '#f4efe6', '#ffffff'), bust('红宝石耳坠', 4680, '18K 金', 'sp_ruby', 1, '#d8b26a', '#c8102e'), bust('三环叠戴戒指', 1980, '玫瑰金', 'sp_rings', 2, '#e8c4a8', '#ffffff'),
    bust('足金素圈手镯', 6880, '约 20 克', 'sp_bangle', 3, '#d8b26a', '#d8b26a'), bust('祖母绿吊坠', 5880, '白金', 'sp_emerald', 0, '#e8ecf0', '#2fa36b'), bust('白鹭银耳钉', 380, '925 银', 'sp_egret', 1, '#e8ecf0', '#ffffff')],
  '南风珠宝': [bust('蓝宝石戒指', 7980, '铂金', 'nf_sapphire', 2, '#e8ecf0', '#2f5ac8'), bust('古法金手镯', 8680, '约 25 克', 'nf_bangle', 3, '#d8a84a', '#d8a84a'), bust('海浪银项链', 680, '925 银', 'nf_wave', 0, '#e8ecf0', '#7ab0d8'),
    bust('珊瑚红耳环', 1680, '18K 金', 'nf_coral', 1, '#d8b26a', '#e8684a'), bust('素圈对戒', 3980, '可刻字', 'nf_couple', 2, '#d8b26a', '#ffffff'), bust('转运珠红绳手链', 1280, '足金', 'nf_bead', 3, '#c8102e', '#d8b26a')],
  // ---------- 美妆香水 ----------
  '松风美妆': [btl('丝绒唇釉 · 枫叶红', 280, '雾面', 'sf_lip', 4, '#f2c6d2', '#2a2b2f'), btl('松风淡香水', 880, '松针、雪松', 'sf_edt', 1, '#d8e8d0', '#d8b26a'), btl('气垫粉底', 420, '自然色', 'sf_cushion', 2, '#f4e0d0', '#e8ecf0'),
    btl('卸妆油', 260, '200 毫升', 'sf_oil', 3, '#f6e6b0', '#2a2b2f'), btl('定妆喷雾', 220, '100 毫升', 'sf_mist', 0, '#e8f0f4', '#e8ecf0'), btl('腮红 · 蜜桃', 240, '单色', 'sf_blush', 2, '#f6b8a8', '#d8b26a')],
  '海风护肤': [btl('海盐洁面乳', 180, '120 毫升', 'hf_wash', 0, '#cfe6ee', '#e8ecf0'), btl('补水精华', 690, '50 毫升', 'hf_serum', 3, '#a8d4e0', '#d8b26a'), btl('海藻面霜', 580, '50 克', 'hf_cream', 2, '#e8f4f0', '#2a2b2f'),
    btl('防晒乳 SPF50', 260, '50 毫升', 'hf_sun', 0, '#fff0c0', '#e8ecf0'), btl('海风淡香水', 760, '海盐、柑橘', 'hf_edt', 1, '#c8e0f4', '#e8ecf0'), btl('润唇膏三支装', 120, '无色', 'hf_balm', 4, '#e8ecf0', '#e8ecf0')],
  '月影美妆': [btl('月光高光盘', 360, '香槟色', 'yy_glow', 2, '#e8dcc8', '#d8b26a'), btl('夜幕眼影盘', 520, '十二色', 'yy_shadow', 1, '#3a3050', '#d8b26a'), btl('哑光唇膏 · 豆沙', 300, '', 'yy_lip', 4, '#d8d0f0', '#2a2b2f'),
    btl('夜间修护精华', 980, '30 毫升', 'yy_night', 3, '#2a2b3a', '#d8b26a'), btl('紫罗兰香水', 1080, '50 毫升', 'yy_violet', 1, '#c8b0e0', '#e8ecf0'), btl('纤长睫毛膏', 220, '防水', 'yy_lash', 0, '#1d1d1f', '#d8b26a')],
  '乌龙美妆': [btl('乌龙茶香水', 960, '乌龙、无花果', 'wl_edt', 1, '#c89a5a', '#2a2b2f'), btl('茶多酚面膜', 260, '五片', 'wl_mask', 0, '#d8c8a0', '#e8ecf0'), btl('奶茶色唇釉', 260, '', 'wl_lip', 4, '#c8a080', '#d8b26a'),
    btl('茶籽卸妆膏', 230, '100 克', 'wl_balm', 2, '#e8d8b0', '#2a2b2f'), btl('焦糖修容盘', 330, '两色', 'wl_contour', 2, '#a87a5a', '#d8b26a'), btl('身体乳 · 茶香', 190, '250 毫升', 'wl_body', 3, '#f0e4cc', '#e8ecf0')],
  '蒲草护肤': [btl('蒲草爽肤水', 210, '200 毫升', 'pc_toner', 0, '#e0ecd0', '#e8ecf0'), btl('积雪草修护霜', 360, '50 克', 'pc_cica', 2, '#d0e4c8', '#2a2b2f'), btl('草本精油', 450, '15 毫升', 'pc_oil', 3, '#c8d890', '#d8b26a'),
    btl('青草淡香水', 680, '青草、薄荷', 'pc_edt', 1, '#d8ecc0', '#e8ecf0'), btl('艾草护手霜', 98, '', 'pc_hand', 0, '#e8f0d8', '#2a2b2f'), btl('茶麸洗发露', 160, '400 毫升', 'pc_shampoo', 3, '#b0c890', '#e8ecf0')],
  // ---------- 眼镜 ----------
  '北辰视界': [gl('黑色方框（配好度数）', 680, 1, '#2a2b2f', 'frame'), gl('飞行员墨镜', 1280, 3, '#c9a35a', 'sun'), glG('玳瑁圆框', 980, '板材', 'bc_tort', 0, '#8a5a3a'),
    glG('钛金半框', 1580, '超轻', 'bc_titan', 1, '#c9ccd0'), glG('猫眼框（酒红）', 880, '', 'bc_cat', 2, '#a83a4a'), glG('防蓝光平光镜', 398, '看屏幕不累', 'bc_blue', 1, '#e8ecf0')],
  '渡口眼镜': [gl('透明圆框（配好度数）', 580, 0, '#e8e4dc', 'frame'), gl('渐变墨镜（茶色）', 980, 3, '#8a5a3a', 'sun'), glG('金属细圆框', 760, '金色', 'dk_gold', 0, '#d8b26a'),
    glG('大方框（黑）', 520, '', 'dk_big', 1, '#1d1d1f'), glG('偏光运动镜', 1180, '骑车开车', 'dk_sport', 3, '#2a3a4a'), glG('老花镜', 199, '+1.5', 'dk_read', 1, '#8a5a3a')],
  // ---------- 生活馆 ----------
  '星河生活馆': [G('星河香薰蜡烛', 168, '白茶味 · 玻璃罐', 'xh_candle', {t: 'candle', k: 0, c: '#e8eef4'}), G('哑光陶瓶', 228, '米白', 'xh_vase', {t: 'vase', k: 0, c: '#e8e4dc'}), G('亚麻靠垫', 129, '燕麦色', 'xh_cushion', {t: 'cushion', c: '#d9c4a8'}),
    G('球形夜灯', 199, '暖光', 'xh_lamp', {t: 'lamp', k: 1, c: '#fff2c8'}), G('旅行茶具', 368, '一壶两杯', 'xh_tea', {t: 'teaset', k: 0, c: '#e8e4dc'}), G('凤凰木丝巾', 580, '真丝', 'xh_scarf', {t: 'scarf', c: '#c8643c'})],
  '方寸生活馆': [G('柱形蜡烛（鼠尾草）', 98, '无烟', 'fc_pillar', {t: 'candle', k: 1, c: '#c9d6d0'}), G('细颈花器', 268, '雾蓝', 'fc_vase', {t: 'vase', k: 2, c: '#6f8a9a'}), G('方罩台灯', 459, '可调光', 'fc_lamp', {t: 'lamp', k: 2, c: '#e8d0a8'}),
    G('铁盒蜡烛', 68, '雪松', 'fc_tin', {t: 'candle', k: 3, c: '#d9b8a0'}), G('格纹抱枕', 159, '灰蓝', 'fc_cushion', {t: 'cushion', c: '#5a6a80'}), G('黑陶茶壶', 298, '手作', 'fc_pot', {t: 'teaset', k: 2, c: '#2a2b2f'})],
  // ---------- 茶饮 ----------
  '喜茶': [T('芝芝金凤波波茶', 23, 10, 'tea_cheese', {t: 'cup', c: '#d58e43'}), T('多肉葡萄', 29, 12, 'tea_grape', {t: 'cup', c: '#a05bb7'}), T('烤黑糖波波牛乳', 19, 12, 'tea_boba', {t: 'cup', c: '#8a5a3a'}),
    T('满杯红柚特调', 25, 10, 'tea_grapefruit', {t: 'cup', c: '#e8684a'}), T('清爽青柠果茶', 13, 8, 'tea_lime', {t: 'cup', c: '#8ec952'}), T('芝芝莓莓', 27, 11, 'tea_berry', {t: 'cup', c: '#ec8594'})],
};

// ---------- 菜单图标：按商品的样子画（96 像素，扁平画法，和店里摆的颜色一致） ----------
const ICON = new Map();
function icon(m) {if (!m) return ''; const key = JSON.stringify(m); if (ICON.has(key)) return ICON.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'), c = m.c || '#c9a37a';
  g.lineJoin = g.lineCap = 'round'; const R = (x, y, w, h, r, f) => {g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill();}, C = (x, y, r, f) => {g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill();};
  const ln = (pts, w, s) => {g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = s; g.stroke();};
  const poly = (pts, f) => {g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = f; g.fill();};
  const dk = 'rgba(0,0,0,.25)', GD = '#d8b26a';
  if (m.t === 'garment') {const k = m.k; ln([[48, 8], [48, 14]], 3, '#999'); ln([[24, 22], [48, 14], [72, 22]], 3, '#8a6a48');
    if (k === 'pants' || k === 'shorts') {const L = k === 'pants' ? 70 : 34; poly([[28, 20], [68, 20], [70, 20 + L], [52, 20 + L], [48, 34], [44, 20 + L], [26, 20 + L]], c);}
    else if (k === 'skirt') poly([[32, 22], [64, 22], [78, 80], [18, 80]], c);
    else {const L = k === 'dress' ? 82 : 66, sl = k === 'tee' || k === 'polo' ? 1 : k === 'tank' || k === 'dress' ? 0 : 2;
      if (sl) for (const s of [-1, 1]) poly(sl === 1 ? [[48 + s * 20, 22], [48 + s * 34, 30], [48 + s * 28, 42], [48 + s * 18, 36]] : [[48 + s * 20, 22], [48 + s * 32, 30], [48 + s * 34, 76], [48 + s * 24, 76], [48 + s * 18, 36]], c);
      if (k === 'dress') poly([[36, 22], [60, 22], [62, 44], [78, 90], [18, 90], [34, 44]], c); else poly([[30, 22], [66, 22], [68, 22 + L], [28, 22 + L]], c);
      if (k === 'shirt' || k === 'polo') {poly([[40, 22], [48, 32], [44, 34]], '#f4f2ec'); poly([[56, 22], [48, 32], [52, 34]], '#f4f2ec'); ln([[48, 32], [48, 22 + L - 4]], 2, dk);}
      if (k === 'hoodie') {C(48, 22, 12, c); R(36, 62, 24, 14, 4, dk);} if (k === 'coat') {ln([[42, 22], [46, 50]], 3, dk); ln([[54, 22], [50, 50]], 3, dk);}}}
  else if (m.t === 'bag') {const k = m.k;
    if (k === 0) {poly([[22, 40], [74, 40], [70, 86], [26, 86]], c); for (const s of [-1, 1]) ln([[48 + s * 18, 40], [48 + s * 14, 20], [48 + s * 6, 20], [48 + s * 4, 40]], 3, c);}
    else if (k === 4) {R(26, 30, 44, 56, 14, c); R(32, 56, 32, 24, 6, dk); ln([[40, 30], [40, 18], [56, 18], [56, 30]], 4, c);}
    else if (k === 3) {R(16, 40, 64, 32, 6, c); poly([[16, 44], [80, 44], [48, 60]], dk); C(48, 58, 3, GD);}
    else if (k === 2) {poly([[30, 34], [66, 34], [72, 86], [24, 86]], c); ln([[30, 40], [66, 40]], 3, dk); ln([[30, 36], [48, 14], [66, 36]], 3, '#2a2b2f');}
    else if (k === 5) {R(22, 40, 52, 40, 8, c); C(48, 60, 10, '#1d1d1f'); ln([[24, 42], [48, 14], [72, 42]], 2, '#2a2b2f');}
    else {R(20, 42, 56, 40, 6, c); poly([[20, 44], [76, 44], [74, 62], [22, 62]], dk); R(44, 56, 8, 6, 2, GD); ln([[22, 44], [48, 16], [74, 44]], 2, GD);}}
  else if (m.t === 'shoe') {const k = m.k;
    if (k === 1) {poly([[14, 60], [60, 58], [80, 38], [84, 44], [72, 72], [16, 72]], c); ln([[78, 44], [80, 86]], 4, c);}
    else if (k === 2) poly([[46, 14], [70, 14], [72, 62], [84, 70], [84, 82], [14, 82], [16, 64], [46, 58]], c);
    else {poly([[12, 56], [44, 46], [62, 40], [80, 54], [84, 72], [12, 72]], c); R(12, 70, 72, 8, 3, k === 3 ? '#5a3b2a' : '#f4f4f2'); if (k === 0) for (let i = 0; i < 3; i++) ln([[44 + i * 6, 48], [50 + i * 6, 54]], 2, dk);}}
  else if (m.t === 'watch') {R(38, 6, 20, 84, 6, m.strap); const cs = m.cs, f = m.face;
    if (m.k === 1) {R(26, 30, 44, 44, 8, cs); R(31, 35, 34, 34, 5, f);} else if (m.k === 2) {R(29, 24, 38, 50, 14, cs); R(34, 29, 28, 40, 10, f);}
    else if (m.k === 4) {g.beginPath(); for (let i = 0; i < 8; i++) {const a = i * Math.PI / 4 + Math.PI / 8; g.lineTo(48 + Math.cos(a) * 24, 52 + Math.sin(a) * 24);} g.fillStyle = cs; g.fill(); C(48, 52, 18, f);}
    else {C(48, 52, 23, cs); C(48, 52, 18, f); if (m.k === 3) for (const [x, y] of [[-8, 0], [8, 0], [0, 8]]) C(48 + x, 52 + y, 4, f === '#f4efe6' ? '#1d1d1f' : '#f4efe6');}
    const light = f === '#f4efe6' || f === '#e8ecf0'; ln([[48, 52], [48, 38]], 2.5, light ? '#1d1d1f' : '#f4efe6'); ln([[48, 52], [58, 56]], 2.5, GD);}
  else if (m.t === 'bust') {const k = m.k;
    if (k === 0) {poly([[30, 90], [36, 30], [60, 30], [66, 90]], '#26222a'); g.beginPath(); g.arc(48, 34, 20, .3, Math.PI - .3); g.lineWidth = 3; g.strokeStyle = m.c; g.stroke(); C(48, 56, 6, m.gem);}
    else if (k === 1) for (const s of [-1, 1]) {ln([[48 + s * 16, 14], [48 + s * 16, 50]], 2, m.c); C(48 + s * 16, 58, 8, m.gem); C(48 + s * 16, 14, 4, m.c);}
    else if (k === 2) {g.lineWidth = 7; g.strokeStyle = m.c; g.beginPath(); g.arc(48, 56, 22, 0, 7); g.stroke(); C(48, 32, 9, m.gem); g.lineWidth = 2; g.strokeStyle = '#999'; g.stroke();}
    else {g.lineWidth = 12; g.strokeStyle = m.c; g.beginPath(); g.ellipse(48, 52, 30, 18, 0, 0, 7); g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(48, 48, 28, 14, 0, 3.6, 5.8); g.stroke();}}
  else if (m.t === 'glasses') {const k = m.k; ln([[40, 46], [56, 46]], 3, m.c);
    for (const s of [-1, 1]) {const x = 48 + s * 20; g.lineWidth = 4; g.strokeStyle = m.c; g.beginPath();
      if (k === 1) g.roundRect(x - 15, 34, 30, 24, 4); else if (k === 3) g.ellipse(x, 48, 16, 13, 0, 0, 7); else g.arc(x, 48, 14, 0, 7);
      if (k === 3) {g.fillStyle = 'rgba(40,50,60,.65)'; g.fill();} g.stroke(); if (k === 2) ln([[x + s * 10, 36], [x + s * 18, 30]], 4, m.c);}}
  else if (m.t === 'bottle') {const k = m.k, cap = m.cap || GD;
    if (k === 0) {R(34, 30, 28, 58, 6, c); R(38, 16, 20, 16, 3, cap);} else if (k === 1) {R(24, 38, 48, 46, 8, c); R(42, 26, 12, 12, 2, cap); R(36, 14, 24, 14, 3, cap); R(32, 54, 32, 14, 2, 'rgba(255,255,255,.5)');}
    else if (k === 2) {C(48, 58, 28, c); R(40, 22, 16, 12, 3, cap);} else if (k === 3) {R(36, 30, 24, 60, 8, c); R(44, 16, 8, 14, 2, cap); R(44, 12, 22, 6, 2, cap);}
    else for (let i = 0; i < 3; i++) {R(24 + i * 18, 40, 14, 46, 3, cap); R(26 + i * 18, 22, 10, 20, 4, ['#c8102e', '#e86a7a', c][i]);}}
  else if (m.t === 'candle') {if (m.k === 2) for (const s of [-1, 1]) {R(48 + s * 12 - 5, 20, 10, 62, 4, c); C(48 + s * 12, 14, 4, '#ffb030');} else {R(26, 36, 44, 50, 8, m.k === 0 ? '#dfe8ea' : m.k === 3 ? '#8a8e92' : c); R(30, 46, 36, 36, 6, c); if (m.k === 0) R(24, 30, 48, 8, 3, GD); C(48, 26, 5, '#ffb030');}}
  else if (m.t === 'vase') {if (m.k === 2) poly([[40, 86], [56, 86], [64, 62], [52, 40], [52, 14], [44, 14], [44, 40], [32, 62]], c); else if (m.k === 1) {C(48, 60, 26, c); R(40, 20, 16, 20, 3, c);} else poly([[30, 20], [66, 20], [60, 88], [36, 88]], c);}
  else if (m.t === 'lamp') {R(46, 40, 4, 44, 2, '#c9a35a'); R(30, 82, 36, 6, 3, '#2a2b2f'); if (m.k === 1) C(48, 40, 22, c); else if (m.k === 2) R(28, 18, 40, 30, 3, c); else poly([[30, 48], [66, 48], [58, 18], [38, 18]], c);}
  else if (m.t === 'teaset') {C(48, 54, 24, c); R(30, 26, 36, 10, 4, c); ln([[72, 50], [86, 38]], 5, c); R(10, 70, 16, 14, 4, c); R(70, 70, 16, 14, 4, c);}
  else if (m.t === 'cushion') {R(14, 22, 68, 56, 16, c); R(26, 34, 44, 32, 10, 'rgba(255,255,255,.25)');}
  else if (m.t === 'scarf') {poly([[16, 30], [80, 22], [74, 70], [22, 78]], c); C(48, 50, 10, 'rgba(255,240,220,.7)'); ln([[22, 78], [16, 90]], 3, c); ln([[74, 70], [80, 84]], 3, c);}
  else if (m.t === 'cup') {poly([[28, 28], [68, 28], [62, 90], [34, 90]], '#f4f2ec'); poly([[29, 40], [67, 40], [63, 88], [33, 88]], c); poly([[32, 70], [64, 70], [63, 88], [33, 88]], '#fff3d6');
    for (let i = 0; i < 6; i++) C(38 + i * 4, 84, 2.5, '#5a2a1a'); R(24, 22, 48, 8, 3, '#f4f2ec'); ln([[52, 22], [58, 4]], 4, '#c23728');}
  else if (m.t === 'play') {C(48, 48, 40, m.c || '#e86a3a'); g.fillStyle = '#fff'; g.font = '700 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(m.g || '✋', 48, 50);}
  const url = cv.toDataURL(); ICON.set(key, url); return url;}

// 登记菜单：键「pj_层_铺位」。extra：最前面的动手互动 {n, sub, d, act, m}
// itemAct(it)：可选，给某件商品换成自己的流程（喜茶：端上一杯带盖吸管杯，不进堂食桌）
export function shopMenu(o, title, extra, itemAct) {const goods = PJ_SHOPS[o.name]; if (!goods) return null;
  const key = 'pj_' + o.lk.replace(':', '_'), items = goods.map(it => {const a = itemAct && itemAct(it), x = Object.assign({}, it, {art: icon(it.m)}); if (a) x.act = a; return x;});
  if (extra) items.unshift(Object.assign({p: 0}, extra, {art: icon(extra.m || {t: 'play'})}));
  MENUS[key] = {title, items}; return key;}
export const goodsOf = name => PJ_SHOPS[name] || null;
export {icon as goodsIcon};

// 业态（mall_kit2.js 的 catOf）→ [act, 菜单标题, 图标]
export const PJ_KIND = {drink: ['menu', '茶饮 · 点单', '🧋'], wear: ['shop', '服装', '👕'], bag: ['shop', '皮具鞋履', '👜'], jewel: ['shop', '珠宝腕表', '💍'],
  beauty: ['shop', '美妆香水', '💄'], glasses: ['shop', '眼镜 · 验光配镜', '👓'], home: ['shop', '生活配饰', '🕯']};
