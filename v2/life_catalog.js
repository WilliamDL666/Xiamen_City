// 鹭岛生活商超。每行依次为稳定编号、商品名、单价、可选规格、用途覆盖、保鲜天数。
// 20 个八市编号原样复用，包规 qty 表示可拆的库存单位，未拆分的包装按一整份入库。
// 游戏价格、保鲜时间和餐后数值仅用于玩法。
const sections = [
['veg','蔬菜','斤','raw','cook',2,'洗净切配，炒菜或煮汤',`
fanqie 番茄 5
diguaye 地瓜叶 4 把
qingcai 上海青 5
doufu 豆腐 3 块 cook 1
cong 葱 2 把
jiang 姜 3 块 cook 7
suan 蒜 3 头 cook 7
jiucengta 九层塔 2 把
chilli 红辣椒 5 150克
pepper 青椒 7
cucumber 黄瓜 5
corn 甜玉米 4 根
potato 土豆 4
carrot 胡萝卜 5
onion 紫洋葱 4
eggplant 紫茄子 6
shiitake 鲜香菇 9 250克
enoki 金针菇 4 200克
cabbage 娃娃菜 6 包
daikon 白萝卜 4
broccoli 西兰花 8 颗
pumpkin 贝贝南瓜 7 颗
melon_wax 冬瓜 4
`],
['fruit','水果','斤','food','eat',4,'洗净即食，适合运动后补充体力',`
apple 红富士苹果 9
pear 雪梨 7
orange 脐橙 8
banana 香蕉 6
mango 水仙芒 12
strawberry 草莓 22 盒
durian 金枕榴莲 59 盒
cherry 车厘子 39 盒
grape 巨峰葡萄 16
melon 西瓜 12 半个
peach 水蜜桃 10
kiwi 猕猴桃 12 盒
blueberry 蓝莓 15 盒
lemon 柠檬 3 个
lychee 荔枝 15
green_grape 阳光玫瑰 23
coconut 青椰 12 个
avocado 牛油果 9 个
tangerine 砂糖橘 9
pomelo 红心柚 18 个
`],
['meat','肉类','500克','raw','cook',0.25,'冷藏保存，回家烹饪',`
wuhua 五花肉 22 斤
beef 手切嫩牛肉 42
tongue 牛舌 35 200克
ribeye 雪花牛肉 69 250克
steak 菲力牛排 55 200克
short_rib 牛肋条 38 350克
beef_roll 肥牛卷 29 350克
lamb_roll 羊肉卷 32 350克
chicken_wing 鸡翅中 22
pork_ribs 猪小排 25
chicken 鸡胸肉 13
pork_loin 猪里脊 18
duck_leg 鸭腿 16
pork_mince 猪肉馅 13 300克
chop 猪排 21
chicken_leg 鸡腿 14
pork_neck 梅花肉 24
sausage 德式香肠 23 盒
`],
['seafood','海鲜','斤','raw','cook',0.25,'当天鲜货，可清蒸、白灼或煮汤',`
xiaoguan 小管 38
changyu 鲳鱼 32 条
xia 活虾 58
huage 花蛤 12
yuwan 鱼丸 18 斤 cook 0.5
oyster 海蛎 22 250克
prawnpaste 虾滑 22 150克
sea_bass 鲈鱼 29 条
sea_grouper 石斑鱼 69 条
sea_bream 真鲷 39 条
sea_croaker 小黄鱼 26
sea_mackerel 马鲛鱼 42
sea_ribbon 带鱼 24
crab 梭子蟹 52
salmon 三文鱼柳 45 200克
scallop 扇贝 22 6只
lobster 波士顿龙虾 129 只
abalone 鲜鲍鱼 39 6只
`],
['frozen','冷冻','袋','meal','heat',14,'冷冻保存，回家加热后享用',`
dumpling 猪肉白菜水饺 19 500克
shrimp_dumpling 虾仁蒸饺 29 350克
tangyuan 黑芝麻汤圆 12 400克
wonton 鲜肉小馄饨 17 360克
fish_ball 墨鱼丸 18 300克
meatball 牛筋丸 26 300克
springroll 蔬菜春卷 14
fries 细薯条 18 500克
nuggets 香酥鸡块 25 500克
pizza 芝士牛肉披萨 29 盒
toast_bun 奶香小馒头 10
scallion_pie 葱油饼 15 5片
frozen_bun 鲜肉包 18 6个
sweet_bun 豆沙包 14 6个
ice_cream 香草冰淇淋 16 桶 eat
popsicle 红豆冰棒 6 根 eat
`],
['meal','料理包','双人份','meal','heat',7,'调料已配好，回家快速烹制',`
meal_fish 金汤酸菜鱼 32
meal_chicken 黄焖鸡 23
meal_curry 咖喱牛肉 27
meal_mala 麻辣香锅 28
meal_pork 红烧肉 26
meal_duck 姜母鸭料理包 36
meal_tofu 麻婆豆腐 15
meal_mince 卤肉饭料理包 18
meal_pepper 黑椒牛柳 25
meal_bass 烤鱼料理包 39
meal_tomato 番茄牛腩 29
meal_shrimp 油焖大虾 32
meal_soup 菌菇鸡汤 23
meal_squid 酱油水小管 29
meal_ribs 糖醋小排 28
meal_rice 菠萝炒饭 16
meal_noodle 沙茶面料理包 19
meal_wine 花雕醉鸡 29
`],
['spice','调味品','瓶','raw','cook',0,'厨房调味，按配方加入菜品',`
shacha 沙茶酱 15 罐
jiangyou 酱油 12
youcong 油葱酥 8 罐
salt 海盐 4 400克
sugar 白砂糖 6 500克
vinegar 永春老醋 14
oyster_sauce 蚝油 13
chilli_sauce 蒜蓉辣椒酱 10 罐
bean_paste 郫县豆瓣酱 12 罐
peanut 花生酱 15 罐
sesame 芝麻酱 16 罐
sesame_oil 香油 17
peppermill 黑胡椒 11 罐
cumin 孜然粉 8 罐
hotpot_red 麻辣火锅底料 16 包
hotpot_green 菌汤火锅底料 13 包
hotpot_tomato 番茄火锅底料 14 包
ketchup 番茄沙司 9
wine 料酒 12
honey 蜂蜜 32 罐
`],
['staple','粮油','袋','raw','cook',0,'收进橱柜，搭配生鲜做主食',`
zicai 紫菜 10 包
youmian 油面 6 斤 cook 2
rice 东北大米 39 5千克
thai_rice 茉莉香米 29 2千克
black_rice 黑米 13 500克
brown_rice 糙米 12 500克
sticky_rice 糯米 9 500克
millet 小米 12 500克
oat 燕麦片 21 罐
flour 高筋面粉 13 1千克
cakeflour 低筋面粉 10 1千克
noodle 鸡蛋挂面 8
rice_noodle 新竹米粉 14
pasta 意大利面 16 500克
oil 花生油 35 1升
olive_oil 橄榄油 49 500毫升
corn_oil 玉米油 26 1升
soybean 黄豆 9 500克
greenbean 绿豆 10 500克
redbean 红豆 12 500克
`],
['deli','熟食','份','food','eat',1,'出炉即食，可打包作正餐',`
roast_chicken 迷迭香烤鸡 38 只
roast_duck 广式烤鸭 29 半只
sushi 炙烧三文鱼寿司 32 盒
salad 鸡胸肉沙拉 18 盒
bento 照烧鸡腿便当 19 盒
lunch 卤肉饭套餐 18 盒
rice_ball 金枪鱼饭团 8 个
bowl_oden 关东煮 13 杯
duck_neck 香辣鸭脖 15 盒
chashao 蜜汁叉烧 29 盒
bacon 猪肉脯 22 盒
fried_rice 虾仁炒饭 19
corn_done 黄油玉米 6 根
spareribs 豉汁排骨 28 盒
slicedbeef 五香酱牛肉 32 盒
rice_roll 鲜虾肠粉 15
`],
['bakery','烘焙','个','food','eat',2,'当天烘焙，适合早餐或下午茶',`
mochi 恐龙蛋麻薯 19 盒
butter 黄油曲奇 21 盒
croissant 可颂 9
toast 北海道吐司 18 条
baguette 法棍 12 根
bagel 蓝莓贝果 8
cake 草莓千层蛋糕 22 块
cheesecake 芝士蛋糕 18 块
puff 奶油泡芙 14 盒
scone 蔓越莓司康 11
tart 葡式蛋挞 6
floss 肉松小贝 15 盒
swiss 芝士乳酪卷 17 条
pretzel 碱水结 9
donut 巧克力甜甜圈 8
pineapple 菠萝包 7
bag_pizza 海鲜披萨 35 盒
fruit_tart 鲜果挞 13
`],
['snack','零食','包','food','eat',14,'放进随身背包，饿时拆封',`
chips 薄盐薯片 8
cracker 海苔米饼 9
biscuits 苏打饼干 8
nuts 每日坚果 25 盒
popcorn 焦糖爆米花 12 桶
chocolate 黑巧克力 18 条
jelly 芒果果冻 8 杯
pumpkin_seed 南瓜子 11
almonds 扁桃仁 21 罐
cashew 盐焗腰果 24 罐
pistachio 开心果 32 罐
cookies 夹心曲奇 11 盒
gum 薄荷口香糖 6 盒
pudding 焦糖布丁 8 杯
dried_mango 芒果干 16
pine_nut 松子 22
`],
['drink','饮品','瓶','food','eat',7,'打开饮用，补充体力',`
water 矿泉水 2
sparkling 青柠气泡水 6
tea 无糖乌龙茶 6
green_tea 茉莉绿茶 5
cola 可乐 4 罐
soda 橘子汽水 5 罐
coffee 冰美式咖啡 12 杯
latte 拿铁咖啡 15 杯
milk_tea 珍珠奶茶 16 杯
juice 鲜榨西瓜汁 11 杯
orangejuice 橙汁 9
peachjuice 白桃汁 9
sports 电解质水 7
energy 维生素饮料 8 罐
lime 青柠冷泡 12 杯
plum 酸梅汤 7 杯
coco_milk 椰汁 7 罐
soy_milk 黑豆浆 5 杯
`],
['local','厦门特产','盒','food','eat',7,'厦门伴手礼，拆开即可品尝',`
snack_pie 鼓浪屿馅饼 36
snack_beef 沙茶牛肉干 28 袋
snack_peanut 鱼皮花生 22 袋
nougat 牛轧糖 25
gift_pie 红茶馅饼 16
pineapplecake 凤梨酥 29
peanut_soup 花生汤 8 碗
zongzi 烧肉粽 12 个
coco_cake 椰子饼 14
taro_cake 香芋酥 22
sesame_cake 芝麻麻糍 12 份
bamboo 土笋冻 12 份
springcake 薄饼 10 份
sweetsoup 四果汤 9 杯
roll 五香卷 14 份
pancake 满煎糕 8 块
`],
['daily','日用品','件','item','wash',0,'居家洗漱与日常护理',`
tissue 抽纸 10 3包 clean
toothbrush 软毛牙刷 8 支
umbrella_fold 折叠雨伞 39 把 umbrella
bodywash 白茶沐浴露 24 瓶
shampoo 海盐洗发水 34 瓶
conditioner 山茶护发素 26 瓶
toothpaste 薄荷牙膏 13 支
cleanser 洁面泡沫 32 瓶
soap 牛奶香皂 8 块
handsoap 洗手液 15 瓶
sunscreen 防晒霜 59 支
handcream 护手霜 18 支
cream 保湿面霜 68 罐
razor 剃须刀 36 把
toiletpaper 卷纸 22 提 clean
wipes 湿巾 9 包 clean
`],
['clean','家庭清洁','件','item','clean',0,'清洁房间和厨房',`
detergent 洗衣液 32 瓶 laundry
laundry_powder 洗衣粉 15 袋 laundry
fabric_softener 衣物柔顺剂 26 瓶 laundry
laundry_capsule 洗衣凝珠 42 盒 laundry
dishsoap 洗洁精 13 瓶
glass_cleaner 玻璃清洁剂 18 瓶
floor_cleaner 地板清洁剂 28 瓶
stain_remover 衣物去渍剂 19 瓶 laundry
sponge 海绵擦 8 3块
mop 平板拖把 49 把
broom 扫把 22 把
dishcloth 厨房抹布 10 3条
binliner 垃圾袋 11 3卷
kitchen_towel 厨房纸 16 2卷
spray 厨房去油喷雾 22 瓶
toilet_cleaner 洁厕液 14 瓶
`],
['kitchen','厨具','件','item','tool',0,'厨房备菜与烹饪用具',`
airfryer 空气炸锅 399 台
ricecooker 电饭煲 279 台
wok 铁炒锅 118 口
knife 菜刀 69 把
chopboard 竹砧板 29 块
spatula 木锅铲 16 把
pot 汤锅 119 口
steamer 竹蒸笼 39 套
pan 平底煎锅 99 口
bowl 陶瓷饭碗 9 只
plate 白瓷餐盘 15 只
kettle 烧水壶 99 把
ladle 不锈钢汤勺 19 把
cup 白瓷茶杯 16 只
chopsticks 竹筷 12 5双
mixer 迷你料理机 179 台
oven 台式烤箱 499 台
lunchbox 保鲜饭盒 26 只
`],
['home','家居','件','item','decor',0,'带回家布置房间',`
mattress 乳胶床垫 850 张 sleep
pillow 慢回弹枕 129 只 sleep
quilt 轻柔冬被 359 床 sleep
linen_set 纯棉四件套 229 套 sleep
towel 纯棉毛巾 16 条 wash
bath_towel 浴巾 45 条 wash
slippers 居家拖鞋 28 双
bouquet 鲜花花束 39 束 gift
lamp_floor 落地灯 380 盏
plant_succulent 多肉盆栽 29 盆
candle 香薰蜡烛 46 只
pillow_deco 沙发靠垫 58 只
rug_round 圆形地毯 160 张
lamp_desk 台灯 129 盏
basket 藤编收纳篮 58 只
mirror 贝壳镜 99 面
`],
['pet','宠物','件','item','pet',0,'给宠物喂食、护理或陪玩',`
cat_kibble 猫粮 88 袋
dogfood 狗粮 79 袋
cat_can 金枪鱼猫罐头 12 罐
dog_can 牛肉狗罐头 15 罐
cat_snack 三文鱼猫条 16 包
dog_snack 鸡肉干 26 包
cat_litter 豆腐猫砂 32 袋
cat_tree 猫爬架 299 套
cat_wand 逗猫棒 22 根
cat_bed 藤编猫窝 108 个
litterbox 猫砂盆 68 个
dogbed 软垫狗窝 129 个
petcomb 宠物梳 24 把
leash 牵引绳 39 条
tennisball 互动网球 12 个
catbag 透气猫包 138 个
`],
['digital','数码','件','item','decor',0,'家用电子设备和随身配件',`
speaker 蓝牙音响 229 台 music
headphone 头戴式耳机 339 副 music
earbuds 无线耳机 169 副 music
powerbank 充电宝 129 个
phonecase 手机壳 39 个
keyboard 机械键盘 259 把
mouse 电竞鼠标 119 只
tablet 平板电脑 1699 台
watch 智能手表 599 块
monitor 显示器 1099 台
camera 拍立得相机 549 台
turntable 黑胶唱机 650 台 music
gamepad 游戏手柄 199 个
projector 便携投影仪 1299 台
charger 快充充电头 69 只
fan 桌面风扇 89 台
`],
['dairy','乳品蛋类','盒','food','eat',5,'早餐搭配，开封即享',`
jidan 鸡蛋 8 6枚 cook 3
milk 纯牛奶 5
freshmilk 巴氏鲜奶 16 瓶
skim 低脂牛奶 6
choco_milk 巧克力牛奶 7
oat_milk 燕麦奶 12
yogurt 原味酸奶 7 杯
greek 希腊酸奶 12 杯
berries 草莓酸奶 8 杯
peachmilk 黄桃酸奶 9 杯
cheese 芝士片 19 袋
butter_block 无盐黄油 28 块 cook
cheesestick 奶酪棒 15 袋
pudding_milk 牛奶布丁 8 杯
cream_cheese 奶油奶酪 26 盒 cook
duck_egg 咸鸭蛋 12 盒
`]
];

const base = '../assets/ui/';
// 商品卡使用一套独立插画。3D 建模仍按旧的素材分组选择几何体，不能依赖卡片的路径。
export const stockPic = id=>base+'stock9/'+id+'.jpg';
const onlineExtras = new Set('postcard_set figure_egret stamp_album badge_set vinyl_night vinyl_summer plant_bougainvillea hat_straw cup_porcelain sofa_rattan sofa_modern table_tea bed_double lamp_lantern deco_gramophone deco_shell_mirror aquarium paint_pearl paint_ocean paint_black paint_champagne paint_platinum wheel_silver wheel_bronze paint_citrus paint_sunset sticker_surf aero_club carbon_kit tyre_semi tyre_rain brake_orange lamp_matrix glow_aqua seat_bucket helm_club cabin_ice power_city power_sport stop_sport grip_sport sticker_egret spoiler_carbon yacht_tour jet_ski sailing_lesson night_boat toybasket pass_ferry'.split(' '));
const paths = Object.create(null);
export const modelArt = id=>paths[id] || base+'goods/'+id+'.webp';
function art(folder, data, ext = 'webp'){
  data.trim().split(/\s+/).forEach(entry => {
    const [id,file=id] = entry.split(':');
    paths[id] = base+folder+'/'+file+'.'+ext;
  });
}
art('minigame/home','xiaoguan:raw_squid changyu:raw_fish xia:raw_shrimp huage:raw_clam wuhua:raw_pork jidan:raw_egg fanqie:raw_tomato diguaye:raw_greens jiucengta:basil zicai:raw_seaweed youmian:raw_noodle shacha jiangyou:soy salt sugar oil wok knife chopboard:board spatula pot steamer bowl plate');
art('minigame/home','qingcai:raw_qingcai cong:raw_cong jiang:raw_jiang suan:raw_suan youcong','png');
art('minigame/cook','doufu:ing_tofu ladle');
art('minigame/tea','kettle');
art('menu','yuwan:hotpot_yuwan potato:hotpot_tudou cabbage:hotpot_wawacai enoki:hotpot_jinzhengu shiitake:yaki_shiitake melon_wax:hotpot_donggua beef:hotpot_nenniu tongue:yaki_tongue ribeye:bbq_xuehua short_rib:yaki_short_rib beef_roll:hotpot_feiniu lamb_roll:hotpot_yangrou chicken_wing:yaki_wing oyster:shacha_haili prawnpaste:hotpot_xiahua rice_roll:dimsum_changfen chips:market_chips popcorn:popcorn_big croissant:cafe_croissant cheesecake:cafe_cheesecake floss:cafe_xiaobei coffee:cafe_americano latte:cafe_latte plum:hotpot_suanmei milk:market_milk yogurt:nw_suannai','png');
art('menu/seat','cake sushi');
art('fish','sea_bass:fish_luyu sea_grouper:fish_shiban sea_bream:fish_zhendiao sea_croaker:fish_xiaohuangyu sea_mackerel:fish_majiao sea_ribbon:fish_daiyu');
art('food_hd','bento:lawson_bento rice_ball:lawson_onigiri bowl_oden:lawson_oden tart:home_tart water energy:home_edrink milk_tea:heytea_boba nougat:nzt gift_pie:xb pineapplecake:fls peanut_soup:hst zongzi:rz bamboo:tsd springcake:bb sweetsoup:sgt roll:zwx pancake:mjg');
art('menu/local','coconut lunch:mince fried_rice:fried butter:cookies swiss:roll fruit_tart:tart juice:melon lime coco_cake:coco taro_cake:purple sesame_cake:taroSesame');
art('life/items','snack_pie snack_beef snack_peanut tissue:mall_tissue toothbrush:mall_toothbrush umbrella_fold handcream:sm_b_handcream cream:sm_b_cream cup:cup_porcelain lamp_floor plant_succulent candle:sm_candle pillow_deco:sm_cushion rug_round lamp_desk:sm_lamp basket:sm_basket mirror:deco_shell_mirror cat_kibble dogfood cat_tree cat_wand cat_bed litterbox dogbed petcomb leash tennisball catbag earbuds:sm_earbuds powerbank:sm_powerbank phonecase:sm_phonecase keyboard:sm_keyboard tablet:sm_tablet watch:sm_watch turntable:deco_gramophone paint_black paint_champagne paint_ocean paint_pearl wheel_bronze wheel_silver sticker_egret spoiler_carbon');
art('goods','paint_platinum paint_citrus paint_sunset sticker_surf aero_club carbon_kit tyre_semi tyre_rain brake_orange lamp_matrix glow_aqua seat_bucket helm_club cabin_ice power_city power_sport stop_sport grip_sport');
const effects = {umbrella:'下雨时撑伞出行',sleep:'布置卧室，睡眠时使用',gift:'送给街坊，表达心意',music:'在家放音乐放松心情',laundry:'清洗衣物，保持清新',clean:'清洁桌面或房间',wash:'洗漱与日常护理'};
const nutrition = {fruit:[10,12,4],frozen:[28,35,5],meal:[36,46,7],deli:[32,42,6],bakery:[17,23,6],snack:[8,10,4],drink:[10,6,5],local:[16,20,7],dairy:[13,14,4]};
const tuned = {coffee:[22,5,4],milk_tea:[15,10,12],water:[5,2,1],ice_cream:[9,9,8],popsicle:[7,5,6],roast_chicken:[45,60,8],energy:[26,4,3],peanut_soup:[10,12,5],sports:[17,4,3],bento:[36,48,6]};
export const DEPARTMENTS = sections.map(([id,n])=>({id,n}));
export const CATALOG = sections.flatMap(([dept,,spec,category,action,shelf,detail,lines])=>
  lines.trim().split('\n').map(line=>{
    const [id,n,price,unit=spec,use=action,life=shelf] = line.trim().split(/\s+/);
    const kind = use==='cook'?'raw':use==='eat'?'food':category;
    const [st,full,mood] = kind==='raw'||kind==='item'?[0,0,0]:(tuned[id]||nutrition[dept]);
    const desc = effects[use] || (use!==action?(use==='cook'?'搭配其他食材烹饪':'即食甜品，拆开享用'):detail);
    const pic = stockPic(id);
    return {id,n,dept,cat:dept,kind,p:+price,unit,qty:id==='jidan'?6:1,days:+life,use,st,full,mood,d:desc,desc,pic,modelPic:modelArt(id)};
  })
);
export const BY_ID = new Map(CATALOG.map(o=>[o.id,o]));
const byName = new Map(CATALOG.map(o=>[o.n,o]));
export function productArt(o){
  const id = typeof o==='string'?o:o?.id;
  return BY_ID.get(id)?.pic || byName.get(id)?.pic || (onlineExtras.has(id)?stockPic(id):'');
}