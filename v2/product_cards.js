import {productArt, stockPic} from './life_catalog.js?v=1012';

// 散装/包装商品按货号，餐饮及临时柜台按菜名。顺序与原画每张 5×5 的切片一致。
// 货架和菜单共用的商品直接走 productArt，无需另存一份。
const sheets = {
  17:'沙茶面 海蛎煎 炭火肉串 土笋冻 四果汤 花生汤 手摇奶茶 鱼丸汤 五香卷 蒜蓉烤生蚝 芒果冰 姜母鸭 烧仙草 满煎糕 韭菜盒 花生麻糍 乌龙茶 茶点礼盒 海鲜面 手冲咖啡 海盐拿铁 奶油卷 虾面 鱼丸面 铁观音',
  18:'石锅拌饭 大酱汤 冷面 鸳鸯锅底 鲜毛肚 手擀面 菌汤锅底 鸭血 腐竹 清蒸石斑 虾饺皇 叉烧包 流沙包 豉汁凤爪 菊普茶（茶位） 莜面窝窝 牛大骨 黄米凉糕 羊肉串 酸奶 巨无霸套餐 麦辣鸡腿堡 薯条（中） 麦乐鸡5块 可口可乐',
  19:'麦旋风 面线糊 厚切牛排 美式咖啡 拿铁 焦糖爆米花（大） 可乐（大） 爆米花可乐套餐 热狗 薯片 方便面 牛奶 鸡翅 大虾 香菇 玉米 年糕 红油锅 清汤锅 土豆片 鲜牛肉串 羊肉串烤档 馒头串 烤肠串 金针菇串',
  20:'鸡翅串 鱿鱼串 韭菜串 中杯 大杯 红茶拿铁 椰风奶茶 乌龙鲜奶 珍珠椰果 芋圆布丁 碱面 米粉 面线 大肠 鱿鱼 猪肝 豆干 虾仁 瘦肉片 芒果 抹茶 海盐椰子 花生（厦门风味） 多肉葡萄 芝芝莓莓',
  21:'烤黑糖波波牛乳 纯绿妍茶后 奶茶 冰棍 关东煮一杯 包子 白毫银针 大红袍 花砖磁贴 海风明信片 骑楼手账 厦门手绘地图 岛屿诗集 口袋笔记本 绿豆馅饼 芋圆冰 红豆双皮奶 清蒸鱼 蚝仔煎 海鲜沙茶面 手打鱼丸汤 香煎牛排 香煎三文鱼 手作点心 窑烤披萨',
  22:'烤牛排 海鲜冷盘 三文鱼刺身 黑森林蛋糕 莓果芝士塔 鲜榨柳橙汁 鲜切水果 田园沙拉 双层下午茶 咖啡蛋糕套餐 海鲜粥 炸五香 椰子水 邮轮模型 船长帽 白鹭冰箱贴 酥脆鸡腿堡 薯条可乐餐 招牌双层汉堡 功夫茶 海鲜饭 金汤海鲜面 鲜椰青 草莓双球 牛乳甜筒',
  23:'手作鱼丸 鸡肉串 西瓜汁 冰椰青 椰香拿铁 海盐可颂 厦门馅饼 闽南茶礼 芋包 叶氏麻糍 鸭肉粥 桂花冷萃 白桃气泡水 闽南功夫茶 榛果卡布奇诺 柚香冰美式 拌面 椰子酥 茉莉鲜奶 青柠冷泡 芋圆烧仙草 芋泥冰沙 杏仁茶 乳酪卷 焗龙虾',
  24:'牙刷 抽纸3包 足金转运珠 小金猪吊坠 足金手镯 珍珠耳钉 跑鞋（白） 跑鞋（黑） 运动背心 运动短裤 连帽卫衣 鸭舌帽 基础T恤（白） 牛津衬衫 POLO衫 直筒牛仔裤 半身裙 帆布鞋 海洋球+滑梯30分钟 蹦床20分钟 旋转木马一圈 10个币 25个币 60个币（送5个） 海风椰青',
  25:'《厦门地图册》 闽南语入门 绘本·鼓浪屿的猫 笔记本 书签套装 手冲咖啡（店里喝） 小黄鸭T恤 背带裤 雨靴 遮阳帽 毛绒玩具 925银手链 金吊坠·白鹭 机械腕表 情侣对戒 口红 香水·海盐鼠尾草 面霜 眼影盘 护手霜三支装 跑鞋 篮球鞋 球衣 运动袜三双 篮球',
  26:'双肩包 抱枕 陶瓷马克杯 绿植·龟背竹 收纳篮 细条纹衫 轻纱裙 亚麻外套 洋桔梗 小苍兰 三角梅 厦门明信片 海岛手账 鼓浪屿画册 毛绒熊 迷你公仔 鹭岛纪念熊 榕树叶 白茶 橙花 旅行音箱 掌上相机 小陶罐 青瓷香薰瓶 双耳花器',
  27:'古厝插画集 厦门影集 风景速写本 向日葵 小雏菊 郁金香 翻领上衣 短袖衫 条纹裙 柚子 柠檬草 蓝风铃 软糖小熊 鹭岛拼装车 环岛积木套装 牛角包 蛋挞 花生冰淇淋 冰淇淋 二楼自助餐 花生 方便面杯面 绿豆冰棍 闽南馅饼礼盒 古早包子',
  28:'榛子摩卡 蓝莓果挞 桂花冷萃茶 炭焙铁观音 芒果雪花冰 石花冻 芋泥小方 海盐卷 厚切吐司 热牛奶 冻柠茶 荔枝冰沙 冰滴咖啡 白桃奶盖 香草泡芙 黑巧慕斯 蓝莓奶昔 花生汤与馅饼 桂花乌龙茶 拿铁与可颂 柚香咖啡 鲜虾面线糊 芒果酸奶 闽南茶点 鲜果拼盘',
  29:'开壳海鲜 现煮汤面 岛屿甜品 广式蒸点 热炒饭档 烘焙甜品 南洋汤面 果挞甜点 闽南面档 蒸笼小点 焙烤西点 虾饺烧卖 酥皮蛋挞 鲜菌汤锅 黄油牛排 海鲜焖饭 闽南沙茶面 黄金蒸笼 手工鲜虾面 海盐芝士蛋糕 冰柠红茶 柠檬水 温热牛奶 邮轮自助餐 柚香冰茶',
};
const byName = new Map();
for(const [sheet,row] of Object.entries(sheets)){
  row.split(' ').forEach((name,index)=>byName.set(name,'p'+sheet+'_'+index));
}
const aliases = new Map(Object.entries({
  '罗森美式':'美式咖啡','关东煮':'关东煮一杯','馅饼礼盒':'闽南馅饼礼盒',
  '爆米花+可乐套餐':'爆米花可乐套餐', '加珍珠/椰果':'珍珠椰果', '加芋圆/布丁':'芋圆布丁', '馅饼':'闽南馅饼礼盒',
  '厦门薄饼':'薄饼', '明信片':'postcard_set', '鸳鸯锅':'鸳鸯锅底', '毛肚':'鲜毛肚',
  '肥牛':'肥牛卷',
}));
const byCode = new Map(Object.entries({
  cruise_buffet:'邮轮自助餐',cruise_coffee:'拿铁',cruise_tart:'蛋挞',cruise_vend:'orangejuice',
  xmn_pie:'厦门馅饼',xmn_pineapple:'凤梨酥',xmn_tea:'闽南茶礼',gaoqi4_1:'花生汤',gaoqi4_2:'手冲咖啡',
  mall_drink_water:'water',mall_drink_coffee:'美式咖啡',mall_drink_tea:'乌龙茶',mall_popcorn:'焦糖爆米花（大）',
  lawson_oden:'关东煮一杯',lawson_coffee:'美式咖啡',wy_tea:'冰柠红茶',wy_fruit:'鲜果拼盘',
  hotel_coffee:'拿铁',home_water:'water',home_tart:'蛋挞',home_tea:'功夫茶',home_latte:'拿铁',home_snack:'薯片',
  scm:'沙茶面', hst:'花生汤', tsd:'土笋冻', hlj:'海蛎煎',
  ywt:'鱼丸汤', rz:'烧肉粽', mxh:'面线糊', jmy:'姜母鸭',
  bb:'薄饼', jch:'韭菜盒', yb:'芋包', sgt:'四果汤',
  zwx:'炸五香', mc:'叶氏麻糍', mjg:'满煎糕', hxz:'海鲜粥',
  yrz:'鸭肉粥', xb:'闽南馅饼礼盒', yp:'鱼皮花生', tea:'铁观音',
  card:'postcard_set', nzt:'牛轧糖', fls:'凤梨酥', water:'矿泉水',
  tea2:'奶茶', ice:'绿豆冰棍', bun:'古早包子', mall_icecream_mango:'芒果',
  mall_icecream_matcha:'抹茶', mall_icecream_coco:'海盐椰子', mall_icecream_peanut:'花生（厦门风味）', heytea_grape:'多肉葡萄',
  heytea_berry:'芝芝莓莓', heytea_boba:'烤黑糖波波牛乳', heytea_tea:'纯绿妍茶后', lawson_onigiri:'金枪鱼饭团',
  lawson_bento:'照烧鸡腿便当', zeng_noodle:'沙茶面', zeng_oyster:'海蛎煎', zeng_skewer:'炭火肉串',
  zeng_ice:'土笋冻', zeng_fruit:'四果汤', zeng_peanut:'花生汤', zeng_tea:'手摇奶茶',
  zeng_soup:'鱼丸汤', zeng_roll:'五香卷', zeng_sea:'蒜蓉烤生蚝', zeng_juice:'芒果冰',
  zeng_duck:'姜母鸭', zeng_jelly:'烧仙草', zeng_pancake:'满煎糕', cruise_zhou:'海鲜粥',
  cruise_scm:'沙茶面', cruise_wuxiang:'炸五香', cruise_siguo:'四果汤', cruise_drink:'椰子水',
  xmu_shacha:'沙茶面', xmu_oyster:'海蛎煎', xmu_lurou:'卤肉饭套餐', xmu_peanut:'花生汤',
  mall_toothbrush:'牙刷', mall_tissue:'抽纸3包', mall_umbrella:'折叠雨伞', cft_bead:'足金转运珠',
  cft_pig:'小金猪吊坠', cft_bangle:'足金手镯', cft_pearl:'珍珠耳钉', sm_book_map:'《厦门地图册》',
  sm_book_minnan:'闽南语入门', sm_book_cat:'绘本·鼓浪屿的猫', sm_notebook:'笔记本', sm_bookmark:'书签套装',
  sm_book_coffee:'手冲咖啡（店里喝）', sm_earbuds:'无线耳机', sm_phonecase:'手机壳', sm_powerbank:'充电宝',
  sm_watch:'智能手表', sm_keyboard:'机械键盘', sm_tablet:'平板电脑', sm_kid_tee:'小黄鸭T恤',
  sm_kid_overall:'背带裤', sm_kid_boots:'雨靴', sm_kid_hat:'遮阳帽', sm_kid_plush:'毛绒玩具',
  sm_j_bracelet:'925银手链', sm_j_pearl:'珍珠耳钉', sm_j_pendant:'金吊坠·白鹭', sm_j_watch:'机械腕表',
  sm_j_rings:'情侣对戒', sm_b_lipstick:'口红', sm_b_perfume:'香水·海盐鼠尾草', sm_b_cream:'面霜',
  sm_b_eyeshadow:'眼影盘', sm_b_handcream:'护手霜三支装', sm_s_runner:'跑鞋', sm_s_hoops:'篮球鞋',
  sm_s_jersey:'球衣', sm_s_socks:'运动袜三双', sm_s_ball:'篮球', sm_s_bag:'双肩包',
  sm_candle:'香薰蜡烛', sm_cushion:'抱枕', sm_mug:'陶瓷马克杯', sm_lamp:'台灯',
  sm_plant:'绿植·龟背竹', sm_basket:'收纳篮', s2_toys0:'软糖小熊', s2_toys1:'鹭岛拼装车',
  s2_toys2:'环岛积木套装',
}));
function find(value){
  const key=String(value||'').replace(/\s+/g,'');
  const name=aliases.get(key)||key;
  const card=byName.get(name);
  return card?stockPic(card):productArt(name);
}
export function menuPicture(id,name){
  // 柜台 id 随位置变化，按品名匹配。售出的打包食品有时只保留了短码。
  return (name && find(name)) || find(byCode.get(id)||id);
}
