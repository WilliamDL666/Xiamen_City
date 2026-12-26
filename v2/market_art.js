// 各场景用存档 id，实体店菜单还会传入完整商品名。只分配路径，不在启动时解码。
const refs = new Map();
function group(image, ...ids) {
  for (const id of ids) refs.set(id, image);
}
group('life/items/sea_tee.webp', '海风蓝T恤', '为系·海风蓝T恤');
group('life/items/linen.webp', '亚麻白衬衫', '为系·亚麻白衬衫');
group('life/items/suncoat.webp', '燕麦色防晒衣', '为系·燕麦色防晒衣');
group('life/items/hoodie.webp', '凤凰花红卫衣', '为系·凤凰花红卫衣');
group('food_hd/heytea_grape.webp', 'heytea_grape', '多肉葡萄');
group('food_hd/heytea_berry.webp', 'heytea_berry', '芝芝莓莓');
group('food_hd/heytea_boba.webp', 'heytea_boba', '烤黑糖波波牛乳');
group('food_hd/heytea_tea.webp', 'heytea_tea', '纯绿妍茶后');
group('food_hd/lawson_onigiri.webp', 'lawson_onigiri', '金枪鱼饭团');
group('food_hd/lawson_bento.webp', 'lawson_bento', '照烧鸡腿便当');
group('food_hd/lawson_oden.webp', 'lawson_oden', '关东煮', '关东煮一杯');
group('food_hd/mall_icecream_mango.webp', 'mall_icecream_mango', '芒果');
group('food_hd/mall_icecream_matcha.webp', 'mall_icecream_matcha', '抹茶');
group('food_hd/mall_icecream_coco.webp', 'mall_icecream_coco', '海盐椰子');
group('food_hd/mall_icecream_peanut.webp', 'mall_icecream_peanut', '花生');
group('food_hd/hotel_bar.webp', 'hotel_bar', 'home_juice');
group(
  'food_hd/hotel_minibar.webp',
  'hotel_minibar',
  'home_fridge',
  'home_coco',
  'mall_drink_coco',
);
group('menu/local/coconut.webp','cruise_drink');
group('food_hd/hxz.webp','cruise_zhou');
group('food_hd/zwx.webp','cruise_wuxiang');
group('food_hd/hotel_suite_meal.webp', 'hotel_suite_meal', 'cruise_buffet');
group('food_hd/hotel_roomsvc.webp', 'hotel_roomsvc');
group('food_hd/home_wine.webp', 'home_wine');
group('food_hd/home_ytz.webp', 'home_ytz');
group('food_hd/home_tart.webp', 'home_tart', 'cruise_tart');
group('food_hd/home_fruit.webp', 'home_fruit');
group('food_hd/home_edrink.webp', 'home_edrink');
group('food_hd/home_mojito.webp', 'home_mojito', 'home_mocktail');
group('food_hd/home_soda.webp', 'home_soda', 'cruise_vend', 'mall_drink_orange');
group('food_hd/home_bbq.webp', 'home_bbq');
group('food_hd/home_tea.webp', 'home_tea');
group('life/items/scarf.webp', '丝巾');
group('life/items/ship_model.webp', '邮轮模型');
group('life/items/captain.webp', '船长帽');
group('life/items/egret_magnet.webp', '白鹭冰箱贴');
group('life/items/tea_ticket.webp', '喜茶 5 元券');
group('life/items/ice_ticket.webp', '冰淇淋券');
group('life/items/parking.webp', '停车 2 小时');
group('life/items/egret.webp', '小白鹭玩偶', '大号白鹭玩偶', '娃娃·小白鹭');
group('life/items/isle_cat.webp', '娃娃·鼓浪屿小猫');
group('life/items/noodle_toy.webp', '娃娃·沙茶面团子');
group('life/items/turtle.webp', '娃娃·小海龟');
group('life/items/gull.webp', '泡泡玛特·小海鸥全家福立牌');
group('life/items/keychain.webp', '小白鹭钥匙扣', '小海鸥钥匙扣', '泡泡玛特周边·小海鸥钥匙扣');
group('life/items/magnet.webp', '鼓浪屿冰箱贴', '小海鸥冰箱贴', '泡泡玛特周边·小海鸥冰箱贴');
group('life/items/musicbox.webp', '钢琴码头小八音盒');
group('life/items/book_food.webp', '《鹭岛小吃地图》');
group('life/items/book_arcade.webp', '《海风吹过骑楼》');
group('life/items/book_boat.webp', '《渡轮上的五分钟》');
group('life/items/post_island.webp', '鼓浪屿明信片');
group('life/items/post_tower.webp', '双子塔夜景明信片');
group('life/items/chime.webp', '贝壳风铃');
group('life/items/skiff.webp', '小船摆件');
group('life/items/paper_cut.webp', '剪纸 · 福');
group('life/items/paper_bird.webp', '剪纸 · 白鹭');
group('life/items/seagull_bag.webp', '小海鸥帆布袋', '泡泡玛特周边·小海鸥帆布袋');
group('life/items/certificate.webp', '登顶证书');
group('life/items/sm_b_perfume.webp', '香水');
group('life/items/sm_book_minnan.webp', '《闽南话 30 句》');
group('life/items/sm_book_cat.webp', '《给猫写的信》');
group('life/items/sm_book_map.webp', '《我在环岛路骑车》');
group('life/items/sm_bookmark.webp', '《凤凰花开的时候》');
group('food_hd/tea.webp', '铁观音');
group('food_hd/nzt.webp', '牛轧糖');
group('food_hd/xb.webp', '馅饼礼盒');
group('food_hd/tea2.webp', '奶茶');
group('food_hd/water.webp', '矿泉水', 'mall_drink_water', 'home_water');
group('food_hd/ice.webp', '冰棍');
group('food_hd/cake_zhuangyuan.webp', 'home_mooncake');
group('food_hd/scm.webp', 'home_scm', 'cruise_scm');
group('food_hd/jmy.webp', 'home_jmy');
group('food_hd/mxh.webp', 'home_mxh');
group('food_hd/sgt.webp', 'cruise_siguo');
group('food_hd/card.webp', '明信片');
group('menu/cafe_latte.png', 'cruise_coffee', 'hotel_coffee', 'home_latte');
group('menu/market_chips.png', 'home_snack');
group('menu/cafe_americano.png', 'lawson_coffee', '美式咖啡', 'mall_drink_coffee');
group('menu/tea_hongcha.png', 'mall_drink_tea');
group('menu/popcorn_big.png', 'mall_popcorn');
group('minigame/home/dish_egg.webp', 'home_egg');
group('minigame/home/dish_greens.webp', 'home_greens');
group('minigame/home/dish_soup.webp', 'home_soup');
group('minigame/home/dish_squid.webp', 'home_squid');
group('minigame/home/dish_noodle.webp', 'home_noodle');
group('minigame/home/dish_fish.webp', 'home_fish');
group('minigame/home/dish_clam.webp', 'home_clam');
group('minigame/home/dish_shrimp.webp', 'home_shrimp');
group('stamp/twin_37.png', '37F 康莱德');
group('stamp/twin_45.png', '45F 海景套房');
group('stamp/twin_55.png', '55F 云上厦门');
group('stamp/twin_58.png', '58F 空中步道');
export function marketArt(id) {
  if (typeof id !== 'string') return '';
  if (id.startsWith('盲盒·鹭岛小海鸥')) return 'life/items/gull.webp';
  return refs.get(id) || '';
}
