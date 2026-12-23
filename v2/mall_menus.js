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
// 吃喝（当场端上来，mall_play.js 的 serve 照 m 画）：dish = 端上来的样子 cake 甜品 / bread 面包 / drink 饮料 / meal 正餐
const E = (n, p, st, id, m, dish) => ({n, p, st, dish, kind: 'food', id: 'pj_' + id, m});
const ck = (n, p, id, k, c, top) => E(n, p, 8, id, {t: 'cake', k, c, top}, 'cake'), br = (n, p, id, k) => E(n, p, 10, id, {t: 'bread', k}, 'bread');
const dr = (n, p, id, k, c) => E(n, p, 8, id, {t: 'drink', k, c}, 'drink'), ds = (n, p, id, k, c, top) => E(n, p, 25, id, {t: 'dish', k, c, top}, 'meal');
const fl = (n, p, d, id, k, c) => G(n, p, d, id, {t: 'flower', k, c}), bk = (n, p, d, id, k, c) => G(n, p, d, id, {t: 'books', k, c});
const nt = (n, p, d, id, k, c) => G(n, p, d, id, {t: 'note', k, c}), gr = (n, p, d, id, k, c) => G(n, p, d, id, {t: 'groc', k, c});

// 店名 → 六样商品（每家都不重样）
export const PJ_SHOPS = {
  // ========== L2（12-23）服装 · 好物：女装、男装、运动、童装、设计师各三家，配饰、家居、鞋履、文创、潮玩 ==========
  // 女装
  '日光衣舍': [top('日光黄雪纺衫', 259, 'shirt', '#f2c84a'), bot('奶白缎面半裙', 329, 'skirt', '#f2ece0'), W('碎花连衣裙', 459, {top: 'tank', topColor: '#d98a8a', bottom: 'skirt', bottomColor: '#d98a8a'}, {t: 'garment', k: 'dress', c: '#d98a8a'}),
    top('浅蓝条纹衬衫', 239, 'shirt', '#a8c4de'), bot('米色直筒裤', 299, 'pants', '#e0d2b8'), top('粉橘短袖针织', 189, 'tee', '#f0a888')],
  '演武服饰': [W('海风蓝长裙', 489, {top: 'tank', topColor: '#3d6a9a', bottom: 'skirt', bottomColor: '#3d6a9a'}, {t: 'garment', k: 'dress', c: '#3d6a9a'}), top('白色泡泡袖衬衫', 279, 'shirt', '#f8f6f0'), bot('牛仔 A 字裙', 269, 'skirt', '#5a7aa0'),
    top('珊瑚红背心', 129, 'tank', '#e8604a'), bot('灰粉阔腿裤', 319, 'pants', '#d8b4b0'), W('燕麦风衣', 689, {top: 'coat', topColor: '#cdb894'}, {t: 'garment', k: 'coat', c: '#cdb894'})],
  '清和衣橱': [top('青瓷绿真丝衫', 399, 'shirt', '#9ac4b0'), bot('墨黑百褶裙', 349, 'skirt', '#2a2b2f'), W('格纹西装外套', 599, {top: 'coat', topColor: '#8a7a6a'}, {t: 'garment', k: 'coat', c: '#8a7a6a'}),
    top('奶咖针织背心', 169, 'tank', '#c8a888'), bot('雾紫烟管裤', 289, 'pants', '#9a8ab0'), W('黑色小礼服', 529, {top: 'tank', topColor: '#1d1d1f', bottom: 'skirt', bottomColor: '#1d1d1f'}, {t: 'garment', k: 'dress', c: '#1d1d1f'})],
  // 男装
  '栖木衣橱': [W('深灰羊毛西装', 1290, {top: 'coat', topColor: '#4a4d52'}, {t: 'garment', k: 'coat', c: '#4a4d52'}), top('白色牛津衬衫', 299, 'shirt', '#f4f4f0'), bot('藏青西裤', 459, 'pants', '#26304a'),
    top('浅蓝细条纹衬衫', 329, 'shirt', '#b0c8e0'), top('驼色针织 POLO', 389, 'polo', '#b8946a'), G('真丝领带（酒红）', 199, '斜纹', 'qm_tie', {t: 'scarf', c: '#7a2a32'})],
  '贝壳衣舍': [top('海军蓝 POLO', 229, 'polo', '#26304a'), bot('卡其休闲裤', 289, 'pants', '#b89a6e'), top('亚麻白衬衫', 269, 'shirt', '#ece4d4'),
    W('工装夹克（军绿）', 499, {top: 'coat', topColor: '#5a6a48'}, {t: 'garment', k: 'coat', c: '#5a6a48'}), bot('沙色短裤', 179, 'shorts', '#d8c4a0'), top('灰色圆领 T 恤', 99, 'tee', '#9a9ea4')],
  '莲花服饰': [W('黑色立领夹克', 659, {top: 'coat', topColor: '#1d1d1f'}, {t: 'garment', k: 'coat', c: '#1d1d1f'}), top('藏蓝中式盘扣衫', 389, 'shirt', '#2a3a5a'), bot('炭灰九分裤', 329, 'pants', '#3a3d42'),
    top('米白棉麻衬衫', 279, 'shirt', '#ece6d8'), top('墨绿卫衣', 299, 'hoodie', '#2f4a3a'), bot('深棕灯芯绒裤', 349, 'pants', '#5a3a28')],
  // 运动
  '云顶服饰': [top('速干跑步 T 恤（荧光绿）', 159, 'tee', '#b8e04a'), bot('跑步短裤（黑）', 139, 'shorts', '#1d1d1f'), shoeW('缓震跑鞋（白橙）', 699, 0, 'sneaker', '#e8762a'),
    top('连帽训练卫衣（灰）', 329, 'hoodie', '#8a8e92'), G('篮球（7 号）', 189, '室内外通用', 'yd_ball', {t: 'ball'}), bot('束脚运动裤（藏青）', 259, 'pants', '#26304a')],
  '橘颂衣舍': [top('网球 POLO（白）', 199, 'polo', '#f8f8f4'), bot('网球裙（橘）', 179, 'skirt', '#f08a3a'), shoeW('网球鞋（白绿）', 599, 0, 'sneaker', '#eef4ea'),
    top('骑行背心（橘）', 149, 'tank', '#f08a3a'), G('运动水壶', 89, '一升', 'jq_bottle', {t: 'bottle', k: 1, c: '#f08a3a', cap: '#2a2b2f'}), top('防风外套（雾蓝）', 459, 'hoodie', '#8aa8c8')],
  '小满衣舍': [top('瑜伽背心（雾粉）', 159, 'tank', '#e8b8c0'), bot('瑜伽裤（黑）', 229, 'pants', '#2a2b2f'), shoeW('训练鞋（灰）', 529, 0, 'sneaker', '#c9ccd0'),
    top('拉链运动外套（薄荷）', 359, 'hoodie', '#9fd8c0'), G('瑜伽垫（紫）', 199, '6 毫米', 'xm_mat', {t: 'cushion', c: '#8a6ab0'}), bot('运动短裤（雾蓝）', 129, 'shorts', '#9ab0c8')],
  // 童装
  '鸢尾衣舍': [top('小黄鸭 T 恤', 89, 'tee', '#f6d64a'), bot('背带短裤（牛仔）', 129, 'shorts', '#6a8ab0'), W('公主纱裙（粉）', 199, {top: 'tank', topColor: '#f4b8c8', bottom: 'skirt', bottomColor: '#f4b8c8'}, {t: 'garment', k: 'dress', c: '#f4b8c8'}),
    top('条纹海魂衫', 99, 'tee', '#f4f4f0'), shoeW('魔术贴小童鞋', 159, 0, 'sneaker', '#ff8a6a'), G('小熊玩偶', 69, '可以抱着睡', 'yw_bear', {t: 'toy'})],
  '丁香服饰': [top('恐龙卫衣（绿）', 139, 'hoodie', '#7cc242'), bot('松紧运动裤（灰）', 99, 'pants', '#9a9ea4'), W('小雨衣（黄）', 119, {top: 'coat', topColor: '#ffd23a'}, {t: 'garment', k: 'coat', c: '#ffd23a'}),
    top('格子小衬衫', 109, 'shirt', '#c86a5a'), shoeW('小雨靴（蓝）', 89, 2, 'canvas', '#4a8ad8'), G('恐龙书包', 129, '背着上幼儿园', 'dx_bag', {t: 'bag', k: 4, c: '#5ab04a'})],
  '白鹭衣舍': [top('白鹭印花 T 恤', 89, 'tee', '#f4f6f4'), W('背心连衣裙（薄荷）', 159, {top: 'tank', topColor: '#a8dcc8', bottom: 'skirt', bottomColor: '#a8dcc8'}, {t: 'garment', k: 'dress', c: '#a8dcc8'}), bot('灯芯绒小裤（驼）', 119, 'pants', '#c8a070'),
    top('小开衫（米）', 149, 'shirt', '#efe2c8'), G('遮阳渔夫帽', 59, '可折叠', 'bl_hat', {t: 'scarf', c: '#f2d07a'}), shoeW('学步鞋（白）', 139, 0, 'sneaker', '#f6f4f0')],
  // 设计师
  '溪岸衣舍': [W('解构白衬衫裙', 890, {top: 'tank', topColor: '#f6f4ee', bottom: 'skirt', bottomColor: '#f6f4ee'}, {t: 'garment', k: 'dress', c: '#f6f4ee'}), top('不对称黑衬衫', 690, 'shirt', '#1d1d1f'), bot('宽摆羊毛裤', 790, 'pants', '#5a5650'),
    W('茧形大衣（灰）', 1690, {top: 'coat', topColor: '#8a8680'}, {t: 'garment', k: 'coat', c: '#8a8680'}), top('手绘 T 恤', 390, 'tee', '#e8e2d4'), bot('褶皱长裙', 860, 'skirt', '#3d4a5a')],
  '归帆服饰': [top('扎染靛蓝衫', 590, 'shirt', '#3a5a8a'), bot('靛蓝阔裤', 690, 'pants', '#2a3a6a'), W('帆布工装外套', 1190, {top: 'coat', topColor: '#c8b48a'}, {t: 'garment', k: 'coat', c: '#c8b48a'}),
    top('手织背心（燕麦）', 490, 'tank', '#d8c8a8'), W('亚麻长袍（白）', 980, {top: 'tank', topColor: '#ece6d8', bottom: 'skirt', bottomColor: '#ece6d8'}, {t: 'garment', k: 'dress', c: '#ece6d8'}), G('靛染方巾', 260, '手工扎染', 'gf_scarf', {t: 'scarf', c: '#2f4a7a'})],
  '半夏服饰': [W('印花丝绒裙（墨绿）', 1290, {top: 'tank', topColor: '#2f4a3a', bottom: 'skirt', bottomColor: '#2f4a3a'}, {t: 'garment', k: 'dress', c: '#2f4a3a'}), top('立体剪裁 T 恤', 420, 'tee', '#c8643c'), bot('高腰裁片裙', 760, 'skirt', '#8a2f3a'),
    W('拼接西装（米灰）', 1580, {top: 'coat', topColor: '#bdb4a6'}, {t: 'garment', k: 'coat', c: '#bdb4a6'}), top('镂空针织衫', 680, 'shirt', '#e8d8b8'), bot('褶裥短裤', 520, 'shorts', '#3a3d42')],
  'COS': [top('廓形白衬衫', 650, 'shirt', '#f6f6f2'), bot('羊毛直筒裤（炭灰）', 890, 'pants', '#3a3d42'), W('极简羊绒大衣（驼）', 2290, {top: 'coat', topColor: '#b8946a'}, {t: 'garment', k: 'coat', c: '#b8946a'}),
    top('圆领针织衫（雾蓝）', 590, 'tee', '#9ab0c8'), W('无袖长裙（黑）', 990, {top: 'tank', topColor: '#1d1d1f', bottom: 'skirt', bottomColor: '#1d1d1f'}, {t: 'garment', k: 'dress', c: '#1d1d1f'}), bot('褶皱半裙（燕麦）', 690, 'skirt', '#d8c8a8')],
  // 鞋履
  '鹭江皮具': [shoeW('手工皮鞋（棕）', 899, 3, 'canvas', '#6a3a22'), G('切尔西靴（黑）', 1090, '侧松紧', 'lj_boot', {t: 'shoe', k: 2, c: '#1d1d1f'}), bagW('皮质公文包', 1290, 1, 'tote', '#4a2a1a'),
    G('乐福鞋（酒红）', 790, '流苏', 'lj_loafer', {t: 'shoe', k: 3, c: '#7a2a32'}), shoeW('德训鞋（米白）', 599, 0, 'sneaker', '#efe6d4'), G('牛皮腰带', 299, '针扣', 'lj_belt', {t: 'scarf', c: '#5a3a22'})],
  '环岛包铺': [bagW('沙滩草编包', 259, 0, 'tote', '#d8b878'), shoeW('人字拖（海蓝）', 79, 0, 'canvas', '#3a8ac8'), G('凉鞋（驼）', 329, '一字带', 'hd_sandal', {t: 'shoe', k: 1, c: '#c8a070'}),
    bagW('防水双肩包（橘）', 389, 4, 'backpack', '#f08a3a'), G('帆布腰包', 159, '斜挎', 'hd_waist', {t: 'bag', k: 5, c: '#3d5a7a'}), shoeW('洞洞鞋（薄荷）', 199, 0, 'sneaker', '#9fd8c0')],
  '凤凰木鞋履': [G('红底高跟鞋', 690, '8 厘米', 'fh_heel', {t: 'shoe', k: 1, c: '#c8102e'}), shoeW('玛丽珍鞋（黑）', 459, 3, 'canvas', '#1d1d1f'), G('芭蕾平底鞋（粉）', 399, '软底', 'fh_flat', {t: 'shoe', k: 3, c: '#e8b8c0'}),
    shoeW('厚底板鞋（白）', 429, 0, 'sneaker', '#f6f4f0'), G('短靴（凤凰红）', 789, '粗跟', 'fh_boot', {t: 'shoe', k: 2, c: '#c8402a'}), bagW('小方包（红）', 499, 1, 'tote', '#c8402a')],
  // 配饰（帽子、围巾、腰带、首饰盒、墨镜都用现成的样子摆）
  '朝露器物': [G('真丝方巾（朝露）', 329, '手卷边', 'cl_scarf', {t: 'scarf', c: '#9ac4d8'}), glG('猫眼墨镜', 399, '防晒', 'cl_sun', 2, '#2a2b2f'), G('珍珠发夹', 89, '一对', 'cl_clip', {t: 'bust', k: 1, c: '#f4efe6', gem: '#f6f2ea'}),
    G('羊毛贝雷帽（红）', 199, '可折叠', 'cl_beret', {t: 'scarf', c: '#a83a3a'}), G('细皮腰带（白）', 159, '金扣', 'cl_belt', {t: 'scarf', c: '#f2ede2'}), G('首饰收纳盒', 239, '绒面', 'cl_box', {t: 'vase', k: 3, c: '#3d4a5a'})],
  '麦田器物': [G('麦穗编织帽', 169, '透气', 'mt_hat', {t: 'scarf', c: '#d8b878'}), G('格纹羊绒围巾', 459, '暖和', 'mt_wool', {t: 'scarf', c: '#8a6a48'}), glG('复古圆墨镜', 329, '茶色片', 'mt_sun', 0, '#8a6a48'),
    G('木珠手串', 129, '檀木', 'mt_bead', {t: 'bust', k: 2, c: '#8a5a3a', gem: '#5a3a22'}), G('帆布腰带（军绿）', 99, '扣环', 'mt_belt', {t: 'scarf', c: '#5a6a48'}), G('皮质钥匙扣', 79, '刻字免费', 'mt_key', {t: 'scarf', c: '#a0622e'})],
  '海湾家居': [G('海浪纹围巾', 269, '薄款', 'hw_scarf', {t: 'scarf', c: '#3a7aa8'}), G('贝壳耳环', 149, '一对', 'hw_ear', {t: 'bust', k: 0, c: '#f4efe6', gem: '#f2e4d8'}), glG('偏光墨镜（海蓝）', 459, '开车用', 'hw_sun', 1, '#2a4a6a'),
    G('草编遮阳帽', 189, '宽檐', 'hw_hat', {t: 'scarf', c: '#e0c890'}), G('帆布零钱包', 69, '印海鸥', 'hw_coin', {t: 'bag', k: 3, c: '#e8e2d4'}), G('贝壳相框', 119, '六寸', 'hw_frame', {t: 'vase', k: 1, c: '#e8e4dc'})],
  // 家居
  '素白家居': [G('白瓷餐盘套装', 299, '四只', 'sb_plate', {t: 'teaset', k: 0, c: '#f4f1ea'}), G('亚麻桌布', 189, '米白', 'sb_cloth', {t: 'cushion', c: '#ece4d4'}), G('白陶花瓶', 159, '高 30 厘米', 'sb_vase', {t: 'vase', k: 1, c: '#f2efe8'}),
    G('无香白蜡烛', 59, '三支', 'sb_candle', {t: 'candle', k: 1, c: '#f8f6f0'}), G('纸灯笼吊灯', 259, '直径 45 厘米', 'sb_lamp', {t: 'lamp', k: 1, c: '#f6f2e8'}), G('棉麻抱枕', 119, '奶白', 'sb_cushion', {t: 'cushion', c: '#f0e8da'})],
  '茉莉生活馆': [G('茉莉香薰蜡烛', 158, '玻璃罐', 'ml_candle', {t: 'candle', k: 0, c: '#f2f4ea'}), G('茉莉花茶礼盒', 128, '福州茉莉', 'ml_tea', {t: 'teaset', k: 1, c: '#c9d6d0'}), G('香薰扩香石', 89, '白陶', 'ml_stone', {t: 'vase', k: 0, c: '#efe9df'}),
    G('碎花靠垫', 139, '小茉莉', 'ml_cushion', {t: 'cushion', c: '#e8eedc'}), G('绿釉花器', 239, '手作', 'ml_vase', {t: 'vase', k: 2, c: '#6f9a7a'}), G('藤编台灯', 359, '暖光', 'ml_lamp', {t: 'lamp', k: 3, c: '#d8b878'})],
  '墨方家居': [G('黑陶茶具', 498, '一壶四杯', 'mf_tea', {t: 'teaset', k: 2, c: '#2a2b2f'}), G('胡桃木托盘', 229, '整木', 'mf_tray', {t: 'cushion', c: '#6a4a32'}), G('铁艺烛台', 189, '三头', 'mf_holder', {t: 'candle', k: 2, c: '#3a3d40'}),
    G('水墨挂画', 399, '六十厘米', 'mf_art', {t: 'vase', k: 3, c: '#3d4a5a'}), G('黄铜台灯', 689, '可调光', 'mf_lamp', {t: 'lamp', k: 2, c: '#c9a35a'}), G('黑色羊毛毯', 459, '一米五', 'mf_throw', {t: 'cushion', c: '#2a2b2f'})],
  // 文创（书和文具 → 书店那套样子）
  '有你好物': [nt('厦门插画明信片', 39, '十二张', 'yn_post', 0, '#5a8ab0'), nt('鼓浪屿手账本', 49, '点阵内页', 'yn_note', 1, '#c8643c'), bk('厦门老街图册', 98, '手绘', 'yn_book', 0, '#2f4a6b'),
    G('凤凰花帆布袋', 69, '加厚', 'yn_tote', {t: 'bag', k: 0, c: '#c8402a'}), nt('印章套装', 88, '六枚', 'yn_stamp', 2, '#3c6b4a'), G('城市冰箱贴', 29, '骑楼', 'yn_mag', {t: 'vase', k: 0, c: '#e8a84a'})],
  // 潮玩（拆盲盒）
  '奇物+': [G('盲盒 · 海岛动物系列', 59, '随机一只', 'qw_blind1', {t: 'toy'}), G('盲盒 · 骑楼小人', 69, '随机一款', 'qw_blind2', {t: 'toy'}), G('大号公仔（白鹭）', 399, '三十厘米', 'qw_big', {t: 'toy'}),
    G('积木（钟楼）', 259, '六百片', 'qw_brick', {t: 'toy'}), G('徽章套装', 49, '五枚', 'qw_pin', {t: 'toy'}), G('展示盒', 89, '亚克力', 'qw_case', {t: 'vase', k: 3, c: '#dfe8ee'})],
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
  // ======== B1（生图建模 12-23）：甜品烘焙、咖啡果汁茶、餐厅、花艺、书和文具、超市、下沉花园露营烧烤 ========
  // 吃喝的 m：cake {k 0 两层蛋糕 1 切块 2 杯子蛋糕 3 马卡龙塔, c 蛋糕体, top 奶油}、bread {k 0 圆面包 1 法棍 2 可颂 3 吐司}、drink {k 0 带盖杯 1 玻璃瓶 2 马克杯 3 水果杯 4 玻璃杯冰饮, c}、
  //   dish {k 0 一盘 1 汤面 2 盖饭 3 串, c 主料, top 浇头}；端上桌的画法（mall_menus.js 的 foodArt）和菜单图标是同一幅
  '澜庭甜品': [ck('草莓奶油两层蛋糕', 268, 'lt_berry', 0, '#fff3e0', '#ffffff'), ck('提拉米苏（切块）', 42, 'lt_tira', 1, '#8a5a3a', '#f4e6d0'), ck('抹茶千层（切块）', 38, 'lt_matcha', 1, '#c9e2c4', '#f4f1ea'),
    ck('伯爵茶杯子蛋糕', 22, 'lt_cup', 2, '#e8c4a0', '#f6d6dc'), ck('玫瑰马卡龙塔', 128, 'lt_mac', 3, '#f6c6d2', '#ffffff'), dr('热可可', 28, 'lt_cocoa', 2, '#6b3a24')],
  '万石饼屋': [br('老面红豆包', 9, 'ws_bun', 0), br('黄油可颂', 14, 'ws_cro', 2), br('全麦法棍', 18, 'ws_bag', 1), br('北海道吐司', 26, 'ws_toast', 3),
    ck('肉松小贝（切块）', 12, 'ws_rs', 1, '#f6d06a', '#e8c890'), dr('鲜牛奶', 12, 'ws_milk', 1, '#f8f6f0')],
  '龙眼烘焙': [br('龙眼干欧包', 22, 'ly_ou', 0), br('桂圆核桃吐司', 28, 'ly_toast', 3), br('海盐可颂', 15, 'ly_cro', 2), ck('龙眼芝士挞（切块）', 26, 'ly_tart', 1, '#f2d24a', '#fff3d6'),
    ck('桂圆红枣杯子蛋糕', 16, 'ly_cup', 2, '#a8683a', '#f4e6d0'), dr('桂圆红枣茶', 16, 'ly_tea', 4, '#a8502a')],
  '梧桐甜品': [ck('芒果班戟（切块）', 32, 'wt_mango', 1, '#ffd24a', '#ffffff'), ck('杨枝甘露蛋糕', 228, 'wt_yz', 0, '#ffe0a0', '#ffb347'), ck('椰子冻杯子蛋糕', 20, 'wt_coco', 2, '#f4f1ea', '#ffffff'),
    ck('彩虹马卡龙塔', 118, 'wt_mac', 3, '#a8d0f0', '#ffffff'), ck('黑森林（切块）', 36, 'wt_bf', 1, '#3a1e14', '#f4f1ea'), dr('杨枝甘露', 26, 'wt_drink', 3, '#ffb347')],
  '桃溪饼屋': [br('奶酥菠萝包', 10, 'tx_bun', 0), br('蒜香法棍', 16, 'tx_bag', 1), br('巧克力可颂', 16, 'tx_cro', 2), br('蜂蜜厚切吐司', 24, 'tx_toast', 3),
    ck('蜜桃乳酪（切块）', 30, 'tx_peach', 1, '#f8c4a8', '#fff3e0'), dr('冰美式', 18, 'tx_cof', 4, '#3a2418')],
  '潮汐甜品': [ck('海盐芝士两层蛋糕', 238, 'cx_cake', 0, '#cfe6ee', '#ffffff'), ck('蓝莓芝士（切块）', 34, 'cx_blue', 1, '#7a6ab8', '#f4f1ea'), ck('海盐焦糖杯子蛋糕', 22, 'cx_cup', 2, '#d9a66a', '#cfe6ee'),
    ck('薄荷马卡龙塔', 108, 'cx_mac', 3, '#9fd8c0', '#ffffff'), ck('椰奶冻（切块）', 24, 'cx_coco', 1, '#f8f6f0', '#cfe6ee'), dr('海盐柠檬水', 16, 'cx_lemon', 4, '#e8f0a0')],
  '山海咖啡': [dr('鲜果美式（橙）', 26, 'sh_orange', 4, '#e8843a'), dr('生椰拿铁', 28, 'sh_coco', 0, '#e8d8c0'), dr('澳白', 26, 'sh_flat', 2, '#c89a6a'),
    dr('冰滴咖啡', 32, 'sh_drip', 4, '#3a2418'), dr('百香果气泡美式', 28, 'sh_pf', 3, '#f2b134'), ck('咖啡核桃（切块）', 26, 'sh_cake', 1, '#8a5a3a', '#f4e6d0')],
  'Juicy Supply': [dr('鲜榨橙汁', 22, 'js_orange', 1, '#ff9a2a'), dr('西瓜椰子水', 24, 'js_melon', 1, '#f2687a'), dr('羽衣甘蓝苹果汁', 28, 'js_green', 1, '#7cc242'),
    dr('芒果奶昔', 26, 'js_mango', 3, '#ffd24a'), dr('莓果酸奶杯', 28, 'js_berry', 3, '#c84a7a'), dr('胡萝卜姜汁', 22, 'js_carrot', 4, '#f07a2a')],
  'BASAO': [dr('冷泡单丛（瓶）', 32, 'bs_dc', 1, '#c89a5a'), dr('冷泡白茶（瓶）', 32, 'bs_white', 1, '#e8d890'), dr('茉莉气泡茶', 26, 'bs_jasmine', 4, '#f0ecb0'),
    dr('热岩茶（杯）', 28, 'bs_rock', 2, '#8a4a2a'), dr('柚子冷泡乌龙', 28, 'bs_yuzu', 4, '#f2c64a'), ck('茶香磅蛋糕（切块）', 22, 'bs_cake', 1, '#d9b870', '#f4f1ea')],
  '茶理宜世': [dr('桂花乌龙鲜奶茶', 22, 'cl_osm', 0, '#d9a060'), dr('山茶花鲜奶茶', 22, 'cl_cam', 0, '#e8c8b0'), dr('伯牙绝弦', 19, 'cl_by', 0, '#c88a4a'),
    dr('声声乌龙', 21, 'cl_ss', 3, '#e8b46a'), dr('柠檬绿妍', 16, 'cl_lemon', 4, '#d8e070'), dr('热红茶拿铁', 20, 'cl_hot', 2, '#a86a40')],
  '云间茶饮': [dr('云雾绿茶（热）', 18, 'yj_green', 2, '#b8c870'), dr('白桃乌龙', 24, 'yj_peach', 3, '#f8c4a8'), dr('芋泥波波', 22, 'yj_taro', 0, '#b8a0d8'),
    dr('黑糖珍珠鲜奶', 20, 'yj_brown', 0, '#8a5a3a'), dr('青提茉莉', 24, 'yj_grape', 3, '#a8d070'), dr('冻柠茶', 16, 'yj_lemon', 4, '#d8a040')],
  '燕尾咖啡': [dr('燕尾拿铁', 26, 'yw_latte', 2, '#c89a6a'), dr('冰燕麦拿铁', 28, 'yw_oat', 4, '#d9c0a0'), dr('手冲耶加雪菲', 38, 'yw_pour', 2, '#5a2a18'),
    dr('脏脏咖啡', 30, 'yw_dirty', 4, '#4a2a1a'), br('杏仁可颂', 18, 'yw_cro', 2), ck('巴斯克芝士（切块）', 32, 'yw_basque', 1, '#6b3a24', '#f6d06a')],
  'TIMS 咖啡': [dr('经典拿铁', 22, 'tm_latte', 2, '#c89a6a'), dr('冰摇美式', 20, 'tm_ice', 4, '#3a2418'), dr('枫糖燕麦拿铁', 26, 'tm_maple', 0, '#d9a66a'),
    dr('抹茶拿铁', 24, 'tm_matcha', 0, '#9ac070'), br('贝果（芝麻）', 16, 'tm_bagel', 2), ck('甜甜圈杯子蛋糕', 14, 'tm_donut', 2, '#e8a060', '#f6c6d2')],
  '柚子餐室': [ds('柚子鸡排饭', 42, 'yz_chicken', 2, '#f3d0a0', '#e8a040'), ds('番茄牛腩饭', 48, 'yz_beef', 2, '#c84a3a', '#8a3a2a'), ds('奶油蘑菇意面', 46, 'yz_pasta', 0, '#f4e6c0', '#a8865a'),
    ds('照烧三文鱼', 58, 'yz_salmon', 0, '#f08a5a', '#6b3a24'), ds('柚香凯撒沙拉', 36, 'yz_salad', 0, '#8ac06a', '#f4f1ea'), dr('柚子蜂蜜茶', 18, 'yz_tea', 4, '#f2c64a')],
  '行舟小馆': [ds('沙茶面', 28, 'xz_sacha', 1, '#c8643c', '#e8c46a'), ds('海蛎煎', 38, 'xz_oyster', 0, '#e8d0a0', '#8ac06a'), ds('姜母鸭饭', 52, 'xz_duck', 2, '#8a4a2a', '#c98d5e'),
    ds('土笋冻（一盘）', 26, 'xz_jelly', 0, '#d8d0c0', '#c8643c'), ds('烤五香卷（串）', 22, 'xz_roll', 3, '#c98d5e', '#a8683a'), dr('四果汤', 16, 'xz_soup', 3, '#f4efe6')],
  '雪松面馆': [ds('红烧牛肉面', 38, 'xs_beef', 1, '#b5482d', '#8a3a2a'), ds('葱油拌面', 22, 'xs_scallion', 1, '#e8c890', '#4a8a3a'), ds('番茄鸡蛋面', 26, 'xs_tomato', 1, '#e8643c', '#f6d06a'),
    ds('酸菜鱼面', 36, 'xs_fish', 1, '#f2e8a0', '#f4f1ea'), ds('卤肉饭', 24, 'xs_lu', 2, '#8a4a2a', '#f2d24a'), dr('酸梅汤', 10, 'xs_plum', 4, '#7a2a2a')],
  '云裳花艺': [fl('粉玫瑰一束', 199, '十一枝 · 牛皮纸包', 'ys_rose', 0, '#f4a0b4'), fl('白郁金香', 168, '九枝', 'ys_tulip', 1, '#ffffff'), fl('洋桔梗手捧', 158, '奶白紫边', 'ys_lisi', 0, '#d8c0e8'),
    fl('尤加利枝', 68, '一把', 'ys_euc', 2, '#9ab8a0'), fl('多肉小盆', 39, '陶盆', 'ys_succ', 3, '#8ab07a'), G('玻璃花瓶', 88, '直筒', 'ys_vase', {t: 'vase', k: 0, c: '#d8e6ec'})],
  '檐下花艺': [fl('向日葵一束', 129, '五枝', 'yx_sun', 0, '#f6d06a'), fl('黄郁金香', 158, '九枝', 'yx_tulip', 1, '#f2c64a'), fl('龙眼枝干花', 78, '一把', 'yx_dry', 2, '#c98d5e'),
    fl('三角梅一盆', 88, '闽南人家门口的那种', 'yx_bgv', 3, '#d8407a'), fl('橙色非洲菊', 99, '十枝', 'yx_gerb', 0, '#ff8a5a'), G('陶土花器', 128, '粗陶', 'yx_pot', {t: 'vase', k: 1, c: '#c98d5e'})],
  '枫林花房': [fl('红枫枝', 98, '两枝', 'fl_maple', 2, '#c8402a'), fl('紫色绣球', 148, '三朵', 'fl_hyd', 0, '#a890d8'), fl('香槟玫瑰', 219, '十一枝', 'fl_rose', 0, '#f4d8b8'),
    fl('白色铃兰', 168, '一小束', 'fl_lily', 1, '#f8f8f0'), fl('文竹小盆', 45, '瓷盆', 'fl_fern', 3, '#6f9a5a'), G('细颈花瓶', 98, '雾灰', 'fl_vase', {t: 'vase', k: 2, c: '#9aa0a8'})],
  '晴川文具': [nt('方格手账本', 45, 'A5 · 布面', 'qc_note', 0, '#c8643c'), nt('针管笔六支', 58, '0.05～0.8', 'qc_pen', 1, '#2a2b2f'), nt('木头印章（帆船）', 32, '配印泥', 'qc_stamp', 2, '#c98d5e'),
    nt('和纸胶带三卷', 36, '海浪、花、格子', 'qc_tape', 3, '#9fc8e0'), nt('牛皮纸信封', 18, '十个', 'qc_env', 4, '#c9a37a'), bk('城市速写本', 39, '空白内页', 'qc_sketch', 3, '#2f4a6b')],
  '初雪书房': [bk('厦门老街散步', 68, '城市随笔', 'cx_walk', 0, '#8c2f2f'), bk('海边的植物图鉴', 88, '彩色手绘', 'cx_plant', 1, '#3c6b4a'), bk('闽南小吃手记', 58, '一本菜谱', 'cx_food', 3, '#c8643c'),
    bk('给孩子的星空书', 49, '立体书', 'cx_star', 2, '#2f4a6b'), bk('诗集（布面精装）', 72, '', 'cx_poem', 3, '#e8e1d2'), nt('藏书票一套', 28, '六张', 'cx_plate', 4, '#d9b26a')],
  '闲庭香氛': [btl('庭院白茶香薰', 280, '200 毫升 · 藤条', 'xt_reed', 1, '#e8e4d0', '#2a2b2f'), btl('桂花淡香水', 680, '50 毫升', 'xt_osm', 3, '#f6d06a', '#d8b26a'), btl('雪松护手霜', 120, '50 毫升', 'xt_hand', 0, '#d9b8a0', '#e8ecf0'),
    G('香薰蜡烛（檀木）', 198, '玻璃罐', 'xt_candle', {t: 'candle', k: 0, c: '#d9b8a0'}), btl('枕边喷雾', 160, '薰衣草', 'xt_spray', 0, '#c8b8e0', '#e8ecf0'), btl('茶香身体乳', 220, '250 毫升', 'xt_body', 1, '#c9d6b0', '#d8b26a')],
  '月白美妆': [btl('月白粉底液', 320, '自然色', 'yb_found', 0, '#f2dcc8', '#2a2b2f'), btl('珠光腮红', 220, '蜜桃色', 'yb_blush', 2, '#f4b0a8', '#d8b26a'), btl('唇膏三支装', 360, '豆沙、枫叶、正红', 'yb_lip', 4, '#c8102e', '#2a2b2f'),
    btl('卸妆油', 180, '200 毫升', 'yb_oil', 3, '#f6e6a0', '#e8ecf0'), btl('眉笔', 90, '灰棕', 'yb_brow', 3, '#8a6a48', '#2a2b2f'), btl('定妆喷雾', 150, '100 毫升', 'yb_set', 0, '#e8f0f4', '#e8ecf0')],
  '水岸香氛': [btl('海岸淡香水', 760, '海盐、无花果', 'sa_edt', 3, '#cfe6ee', '#d8b26a'), btl('雨后香薰', 260, '藤条', 'sa_reed', 1, '#c8e0d0', '#2a2b2f'), G('浮木香薰蜡烛', 220, '铁盒', 'sa_candle', {t: 'candle', k: 3, c: '#9aa8a0'}),
    btl('海藻沐浴露', 140, '400 毫升', 'sa_wash', 0, '#8ab8b0', '#e8ecf0'), btl('车载香片', 80, '两片', 'sa_car', 2, '#d8e6ec', '#2a2b2f'), btl('晨雾身体喷雾', 180, '', 'sa_mist', 0, '#e8eef4', '#d8b26a')],
  '芒果眼镜': [gl('琥珀色圆框（配好度数）', 520, 0, '#c98d3a', 'frame'), gl('芒果黄墨镜', 680, 3, '#f2b134', 'sun'), glG('细金属框', 760, '钛 · 超轻', 'mg_ti', 2, '#d8b26a'),
    gl('黑框猫眼（配好度数）', 620, 2, '#2a2b2f', 'frame'), glG('防蓝光平光镜', 280, '看手机不累', 'mg_blue', 1, '#8a9aa8'), glG('儿童运动镜', 360, '硅胶鼻托', 'mg_kid', 1, '#4da6ff')],
  '海盐视界': [gl('雾蓝方框（配好度数）', 580, 1, '#7a9ab8', 'frame'), gl('偏光墨镜（海钓）', 980, 3, '#2a3a4a', 'sun'), glG('透明 TR 框', 420, '韧、轻', 'hy_tr', 0, '#e8ecf0'),
    gl('玳瑁圆框（配好度数）', 640, 0, '#8a5a3a', 'frame'), glG('泳镜（近视度数）', 260, '防雾', 'hy_swim', 3, '#4a8ab8'), glG('老花镜（折叠）', 220, '带小盒', 'hy_read', 1, '#c9a35a')],
  '精品超市': [gr('一盒芒果', 39, '四个 · 熟了', 'mk_mango', 0, '#ffb030'), gr('鲜牛奶 950 毫升', 22, '冷藏', 'mk_milk', 1, '#f8f8f4'), gr('海苔脆片', 16, '原味', 'mk_nori', 2, '#2f4a3a'),
    gr('一把青菜', 6, '上海青', 'mk_veg', 3, '#5a9a48'), gr('矿泉水六瓶', 15, '550 毫升', 'mk_water', 4, '#9fd8ff'), gr('一袋花生酥', 18, '闽南特产', 'mk_peanut', 2, '#e8c46a')],
  '下沉花园露营烧烤': [ds('烤羊肉串（五串）', 30, 'bbq_lamb', 3, '#a8502a', '#c98d5e'), ds('烤鱿鱼（一串）', 18, 'bbq_squid', 3, '#f4e6c0', '#c8643c'), ds('烤玉米', 10, 'bbq_corn', 3, '#f2d24a', '#c98d5e'),
    ds('烤鸡翅（两只）', 16, 'bbq_wing', 3, '#c98d3a', '#8a4a2a'), ds('锡纸金针菇', 12, 'bbq_mush', 0, '#f4e6c0', '#c0c4c8'), dr('冰镇汽水', 6, 'bbq_soda', 1, '#e8f4ff')],
};

// ---------- 菜单图标：按商品的样子画（96 像素，扁平画法，和店里摆的颜色一致） ----------
// ---------- B1 的吃喝和杂货：96×96 里画一样东西。菜单图标、端上桌的那一幅（mall_play.js serve 放大三倍）都用它 ----------
export function foodArt(g, m) {const c = m.c || '#c98d5e', top = m.top || '#ffffff', k = m.k || 0;
  g.lineJoin = g.lineCap = 'round'; const R = (x, y, w, h, r, f) => {g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill();}, C = (x, y, r, f, sy = 1) => {g.beginPath(); g.ellipse(x, y, r, r * sy, 0, 0, 7); g.fillStyle = f; g.fill();};
  const poly = (pts, f) => {g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = f; g.fill();}, ln = (pts, w, s) => {g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = s; g.stroke();};
  const plate = (y = 78, w = 40) => {C(48, y, w, '#e8e4dc', .28); C(48, y - 2, w - 6, '#f8f6f2', .24);};
  if (m.t === 'cake') {plate(84, 38);
    if (k === 0) {R(20, 50, 56, 32, 4, c); R(20, 50, 56, 7, 3, top); R(28, 26, 40, 26, 4, c); R(28, 26, 40, 7, 3, top); for (let i = 0; i < 5; i++) C(32 + i * 8, 25, 3.4, '#c8102e'); C(48, 16, 5, '#c8102e'); ln([[48, 12], [50, 6]], 2, '#4a7a3a');}
    else if (k === 1) {poly([[16, 76], [80, 64], [80, 44], [16, 54]], c); poly([[16, 54], [80, 44], [60, 36], [16, 46]], top); poly([[16, 66], [80, 56], [80, 58], [16, 68]], top); C(52, 40, 5, '#c8102e'); poly([[16, 46], [16, 76], [10, 72], [10, 44]], shade(c, -.15));}
    else if (k === 2) {for (const x of [30, 66]) {poly([[x - 14, 56], [x + 14, 56], [x + 10, 82], [x - 10, 82]], '#e8c4a0'); for (let i = 0; i < 4; i++) ln([[x - 9 + i * 6, 58], [x - 7 + i * 5, 80]], 1.5, 'rgba(0,0,0,.15)');
      C(x, 50, 16, top, .6); C(x, 42, 11, top, .7); C(x, 34, 6, top); C(x, 28, 3.5, '#c8102e');} C(48, 62, 0, c);}
    else for (let i = 0; i < 5; i++) {const w = 30 - i * 5, y = 80 - i * 14; R(48 - w, y - 8, w * 2, 8, 4, c); R(48 - w + 2, y - 11, w * 2 - 4, 4, 2, top); R(48 - w, y - 15, w * 2, 6, 3, shade(c, .2));}}
  else if (m.t === 'bread') {R(12, 72, 72, 10, 4, '#b07a4a'); const cs = ['#c98d5e', '#d9a66a', '#a8683a'];
    if (k === 0) for (let i = 0; i < 3; i++) {C(26 + i * 22, 62, 13, cs[i % 3], .8); ln([[20 + i * 22, 58], [32 + i * 22, 56]], 2, 'rgba(255,240,210,.7)');}
    else if (k === 1) for (let i = 0; i < 2; i++) {g.save(); g.translate(48, 52 + i * 12); g.rotate(-.35); R(-38, -7, 76, 14, 7, cs[i]); for (let j = 0; j < 4; j++) ln([[-24 + j * 16, -4], [-16 + j * 16, 4]], 2.5, '#f4e0b0'); g.restore();}
    else if (k === 2) {for (let i = 0; i < 5; i++) {const t = (i - 2) / 2; C(48 + t * 26, 58 - Math.abs(t) * 2, 12 - Math.abs(t) * 3, i % 2 ? cs[0] : cs[1], .9);} ln([[30, 52], [66, 52]], 1.5, 'rgba(255,240,210,.6)');}
    else {R(22, 44, 52, 30, 4, '#e8c890'); C(48, 44, 26, '#c98d5e', .5); R(26, 48, 44, 4, 2, 'rgba(255,255,255,.3)');}}
  else if (m.t === 'drink') {
    if (k === 0) {poly([[28, 24], [68, 24], [62, 88], [34, 88]], '#f4f2ec'); poly([[29, 36], [67, 36], [63, 86], [33, 86]], c); R(24, 18, 48, 8, 3, '#f4f2ec'); ln([[52, 18], [58, 2]], 4, '#2a2b2f'); R(36, 54, 24, 14, 2, 'rgba(255,255,255,.75)');}
    else if (k === 1) {R(34, 30, 28, 58, 7, c); R(40, 16, 16, 16, 3, c); R(39, 8, 18, 9, 2, '#2a2b2f'); R(34, 30, 28, 58, 7, 'rgba(255,255,255,.18)'); R(36, 50, 24, 20, 2, '#f8f6f0'); ln([[40, 34], [40, 82]], 3, 'rgba(255,255,255,.5)');}
    else if (k === 2) {R(20, 34, 48, 48, 8, '#f8f6f2'); g.lineWidth = 6; g.strokeStyle = '#f8f6f2'; g.beginPath(); g.arc(70, 56, 12, -1.3, 1.3); g.stroke(); C(44, 36, 22, c, .3); C(44, 36, 9, '#f8f0e0', .28); C(44, 36, 4, c, .3);
      C(44, 86, 34, '#e8e4dc', .14); for (let i = 0; i < 3; i++) ln([[34 + i * 10, 22], [37 + i * 10, 12], [34 + i * 10, 4]], 2, 'rgba(160,160,160,.5)');}
    else if (k === 3) {poly([[24, 30], [72, 30], [64, 88], [32, 88]], 'rgba(220,235,240,.6)'); poly([[26, 40], [70, 40], [64, 86], [32, 86]], c); for (let i = 0; i < 6; i++) C(34 + (i % 3) * 14, 50 + Math.floor(i / 3) * 18, 5, shade(c, .4)); C(66, 30, 12, '#ffe14d'); C(66, 30, 8, '#fff6a0'); ln([[44, 30], [52, 6]], 4, '#2a9a5a');}
    else {poly([[26, 22], [70, 22], [66, 88], [30, 88]], 'rgba(220,235,240,.55)'); poly([[28, 34], [68, 34], [65, 86], [31, 86]], c); for (let i = 0; i < 4; i++) R(32 + (i % 2) * 16, 38 + Math.floor(i / 2) * 16, 13, 13, 3, 'rgba(255,255,255,.55)'); ln([[50, 22], [58, 4]], 4, '#f4f2ec');}}
  else if (m.t === 'dish') {
    if (k === 0) {plate(66, 42); C(48, 58, 24, c, .5); C(42, 54, 9, top, .5); C(56, 56, 7, top, .5); for (let i = 0; i < 4; i++) C(30 + i * 12, 64 - (i % 2) * 4, 3, '#4a8a3a');}
    else if (k === 1) {poly([[12, 46], [84, 46], [70, 82], [26, 82]], '#f4f1ea'); R(12, 44, 72, 6, 3, '#c8643c'); C(48, 46, 34, '#f2d8a0', .22); for (let i = 0; i < 7; i++) ln([[22 + i * 8, 44], [26 + i * 8, 48]], 2, '#e8c070');
      C(48, 44, 30, c, .16); C(36, 42, 7, top, .5); C(58, 42, 6, top, .5); for (let i = 0; i < 6; i++) C(30 + i * 7, 46 - (i % 2) * 3, 2, '#4a9a3a'); ln([[56, 40], [86, 8]], 3, '#8a5a3a'); ln([[62, 42], [90, 14]], 3, '#8a5a3a');}
    else if (k === 2) {poly([[14, 50], [82, 50], [70, 84], [26, 84]], '#f4f1ea'); R(14, 48, 68, 5, 2, '#2f4a6b'); C(48, 50, 33, '#fbf8f0', .25); for (let i = 0; i < 12; i++) C(22 + (i % 6) * 10, 48 + Math.floor(i / 6) * 4, 3, '#ffffff');
      C(48, 46, 22, c, .3); C(40, 42, 8, top, .4); C(60, 46, 5, '#4a8a3a', .6);}
    else {R(10, 70, 76, 10, 4, '#e8e4dc'); for (let i = 0; i < 3; i++) {const x = 26 + i * 22; ln([[x - 10, 76], [x + 10, 12]], 3, '#c9a35a'); for (let j = 0; j < 3; j++) C(x - 4 + j * 4.5, 56 - j * 14, 7, j === 1 ? top : c, .85);}}}
  else if (m.t === 'flower') {const leaf = '#4a8a3a';
    if (k === 3) {poly([[30, 62], [66, 62], [60, 88], [36, 88]], '#c98d5e'); for (let i = 0; i < 7; i++) {const a = -1.4 + i * .47; poly([[48, 62], [48 + Math.cos(a - .2) * 26, 62 - Math.abs(Math.sin(a)) * 30 - 6], [48 + Math.cos(a + .2) * 24, 62 - Math.abs(Math.sin(a)) * 26]], i % 2 ? c : shade(c, .2));}}
    else {poly([[30, 52], [66, 52], [56, 90], [40, 90]], k === 0 ? '#c9a37a' : '#e8e4dc'); for (let i = 0; i < 5; i++) ln([[48, 76], [26 + i * 11, k === 2 ? 10 + (i % 2) * 8 : 32]], 2.5, leaf);
      for (let i = 0; i < 5; i++) {const x = 26 + i * 11;
        if (k === 0) {C(x, 30 - (i % 2) * 6, 10, c); C(x, 30 - (i % 2) * 6, 5, shade(c, -.15));}
        else if (k === 1) poly([[x - 7, 34], [x - 7, 22], [x - 3, 26], [x, 18], [x + 3, 26], [x + 7, 22], [x + 7, 34]], c);
        else for (let j = 0; j < 4; j++) C(x + (j % 2) * 4 - 2, 12 + (i % 2) * 8 + j * 9, 4.5, c);}
      poly([[30, 52], [48, 66], [66, 52], [60, 60], [48, 72], [36, 60]], k === 0 ? '#a8865a' : '#d8d2c8');}}
  else if (m.t === 'books') {const cs = [c, '#e8e1d2', shade(c, .35), '#2a2b2f'];
    if (k === 0) for (let i = 0; i < 4; i++) {R(18 + (i % 2) * 4, 70 - i * 15, 60, 13, 2, cs[i]); R(70 + (i % 2) * 4, 72 - i * 15, 4, 9, 1, '#f4f1ea');}
    else if (k === 1) {R(18, 14, 60, 74, 4, c); C(48, 40, 14, '#f4f1ea'); for (let i = 0; i < 3; i++) poly([[36 + i * 9, 72], [40 + i * 9, 54], [44 + i * 9, 72]], '#7cc242'); R(22, 80, 52, 4, 2, '#f4f1ea');}
    else if (k === 2) {poly([[48, 30], [12, 22], [12, 78], [48, 86]], '#f8f6f0'); poly([[48, 30], [84, 22], [84, 78], [48, 86]], '#f4f1ea'); for (let i = 0; i < 6; i++) C(58 + (i % 3) * 9, 36 + Math.floor(i / 3) * 18, 2.5, '#f6d06a'); poly([[24, 70], [36, 44], [42, 70]], c);}
    else {R(20, 12, 56, 76, 4, c); R(26, 12, 4, 76, 1, 'rgba(0,0,0,.2)'); R(36, 28, 32, 10, 2, '#f4f1ea'); R(36, 44, 24, 4, 2, 'rgba(255,255,255,.6)');}}
  else if (m.t === 'note') {
    if (k === 0) {R(20, 12, 56, 76, 4, c); for (let i = 0; i < 7; i++) C(20, 20 + i * 10, 3, '#c9ccd0'); R(32, 24, 34, 18, 2, '#f4f1ea'); ln([[60, 60], [70, 86]], 4, '#2a2b2f');}
    else if (k === 1) for (let i = 0; i < 6; i++) {R(18 + i * 11, 14, 8, 64, 3, ['#2a2b2f', '#c8102e', '#2f4a6b', '#3c6b4a', '#8a6a48', '#5a3b6b'][i]); poly([[18 + i * 11, 78], [26 + i * 11, 78], [22 + i * 11, 88]], '#c9ccd0');}
    else if (k === 2) {R(34, 16, 28, 40, 8, c); R(28, 54, 40, 12, 3, shade(c, -.2)); R(24, 66, 48, 16, 3, '#8a2f2f'); poly([[38, 80], [48, 70], [58, 80]], '#f4f1ea');}
    else if (k === 3) for (let i = 0; i < 3; i++) {const x = 26 + i * 22, y = 40 + (i % 2) * 22; C(x, y, 18, [c, '#f4a0b4', '#f6d06a'][i]); C(x, y, 8, '#f8f6f0');}
    else for (let i = 0; i < 3; i++) {R(14 + i * 6, 26 + i * 8, 60, 40, 3, shade(c, i * .12)); poly([[14 + i * 6, 26 + i * 8], [44 + i * 6, 46 + i * 8], [74 + i * 6, 26 + i * 8]], shade(c, i * .12 - .1));}}
  else if (m.t === 'groc') {
    if (k === 0) {R(14, 54, 68, 30, 4, '#c9a37a'); for (let i = 0; i < 4; i++) C(26 + i * 15, 50, 11, c, .85); ln([[14, 64], [82, 64]], 2, '#a07a52');}
    else if (k === 1) {poly([[30, 30], [66, 30], [66, 88], [30, 88]], c); poly([[30, 30], [48, 14], [66, 30]], shade(c, -.08)); R(44, 8, 8, 8, 2, '#2f6bc8'); R(34, 50, 28, 20, 3, '#2f6bc8'); C(48, 60, 6, '#f8f8f4');}
    else if (k === 2) {poly([[22, 20], [74, 20], [78, 86], [18, 86]], c); R(22, 16, 52, 8, 2, shade(c, .2)); C(48, 52, 14, '#f6d06a'); R(30, 72, 36, 6, 2, 'rgba(255,255,255,.5)');}
    else if (k === 3) {for (let i = 0; i < 5; i++) {C(30 + i * 9, 34, 11, i % 2 ? c : shade(c, .15), 1.4);} R(28, 52, 40, 34, 4, '#f4f1ea'); R(28, 60, 40, 6, 2, '#c8643c');}
    else for (let i = 0; i < 3; i++) {R(18 + i * 22, 26, 18, 60, 6, c); R(22 + i * 22, 16, 10, 12, 2, '#2f6bc8'); R(18 + i * 22, 48, 18, 14, 1, '#f8f8f4');}}
  else return false;
  return true;}
const shade = (h, k) => {const n = parseInt(h.slice(1, 7), 16), f = x => Math.max(0, Math.min(255, Math.round(k < 0 ? x * (1 + k) : x + (255 - x) * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;};
const ICON = new Map();
function icon(m) {if (!m) return ''; const key = JSON.stringify(m); if (ICON.has(key)) return ICON.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = 96; const g = cv.getContext('2d'), c = m.c || '#c9a37a';
  g.lineJoin = g.lineCap = 'round'; const R = (x, y, w, h, r, f) => {g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = f; g.fill();}, C = (x, y, r, f) => {g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill();};
  const ln = (pts, w, s) => {g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.lineWidth = w; g.strokeStyle = s; g.stroke();};
  const poly = (pts, f) => {g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p); g.closePath(); g.fillStyle = f; g.fill();};
  const dk = 'rgba(0,0,0,.25)', GD = '#d8b26a';
  if (foodArt(g, m)) {}
  else if (m.t === 'garment') {const k = m.k; ln([[48, 8], [48, 14]], 3, '#999'); ln([[24, 22], [48, 14], [72, 22]], 3, '#8a6a48');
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
export const PJ_KIND = {cake: ['menu', '甜品烘焙 · 点单', '🍰'], dine: ['menu', '餐厅 · 点菜', '🍜'], flower: ['shop', '花艺', '💐'], book: ['shop', '书 · 文具', '📚'], market: ['shop', '超市', '🛒'], bbq: ['menu', '露营烧烤 · 点单', '🍢'],
  drink: ['menu', '饮品 · 点单', '🧋'], wear: ['shop', '服装', '👕'], bag: ['shop', '皮具鞋履', '👜'], jewel: ['shop', '珠宝腕表', '💍'],
  beauty: ['shop', '美妆香水', '💄'], glasses: ['shop', '眼镜 · 验光配镜', '👓'], home: ['shop', '生活配饰', '🕯'], toy: ['shop', '潮玩 · 盲盒', '🧸']};
