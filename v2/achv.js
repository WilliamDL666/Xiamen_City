import {iconURL} from './ui_icons.js?v=1012';
// 成就系统（外包任务书 5 · 2026-12-03）
//   数据只从游戏已有事件来：用 ctx.on(事件名, 回调) 监听，不改别的文件的游戏逻辑。
//   进度存 localStorage 的 xm.achv；解锁时弹提示、发奖励、发 ctx.emit('achv', id)，每个成就只解锁一次。
//   给手机「成就」App 的接口：ctx.achv = {list(), stats(), reset()}
//   count：'times' 按次数数；'unique' 按不同参数去重
//     （eat / buy / stamp 用 id 或名字，photo 用拍照地点，metro_ride 用线路，pcscore 用游戏 id）
//   可选字段：arg（只认这个参数）、fn（额外判断，比如鼓浪屿的章、夜里拍照）、hid（隐藏成就，解锁前只显示「？？？」）
// 与入口使用同一枚图标，按成就编号分配。隐藏成就由列表在解锁前盖上问号。
const BADGES={
 eat_first:'food',eat_10kind:'chopsticks',eat_20kind:'hotpot',eat_scm5:'food',eat_scm20:'food',eat_hlj8:'oyster',eat_30:'takeout',
 st_first:'pin',st_5:'mailbox',st_10:'compass',st_20:'map',st_gly5:'ferry',st_gly_all:'piano',
 taxi_1:'job',taxi_10:'wheel',taxi_30:'achv',taxi_100:'xp:call',food_1:'scooter',food_30:'courier',
 ferry_1:'ferry',ferry_10:'wave',cable_1:'cable',metro_3:'metro',metro_sea3:'bridge',cruise_1:'cruise',cruise_night:'skyline',
 favor_xu:'links',favor_all:'links',job_first:'work',job_milktea100:'milktea',job_cook100:'cook',job_waiter5:'waiter',
 job_tour:'tour',job_tour_full:'xmu_tour',job_stall50:'stall',job_courier100:'courier',
 sport_run10:'run',sport_three:'hoop',sport_swim100:'swim',sport_dance90:'dance',sport_pk5:'pk',
 ferris_ride:'ferris',ferris_night:'ferris',flight_tour:'flight',flight_night:'nightFlight',carmod_first:'tune',carmod_full:'wheel',
 cat_adopt:'cat',cat_play10:'feather',cat_love100:'catHeart',sea_first:'yacht',sea_all:'sailboat',show_fireworks:'fireworks',show_drones:'drones',
 boat_buy:'sailboat',shelf_6:'teddy',cruise_photog:'camera',buy_1:'eshop',buy_10:'cart',car_1:'car',car_3:'garage',home_1:'homes',sleep_1:'hotel',
 ktv_1:'ktv',ktv_10:'music',bobing_1:'bobing',bobing_10:'cup',claw_1:'claw',fish_1:'fish',movie_1:'cinema',movie_3:'popcorn',pc_1:'net',pc_10:'controller',
 angling_first:'rod',angling_5kinds:'reef',angling_rare:'fish',angling_big:'fish',angling_3spots:'rod',
 photo_1:'camera',photo_20:'photos',photo_5spot:'walk',photo_12spot:'lenses',photo_100:'star',hid_night:'night',hid_ferry:'dawn',hid_supper:'nightmarket'
};
const badge=a=>iconURL(BADGES[a.id]||'achv');

const ACHV = [
  // ---------------- 美食 ----------------
  {id: 'eat_first', cat: '美食', n: '开饭啦', d: '吃下第一样厦门小吃', ic: '🍜', goal: 1, r: 20, on: 'eat', count: 'unique'},
  {id: 'eat_10kind', cat: '美食', n: '吃货入门', d: '吃过 10 种不同的厦门小吃', ic: '🥢', goal: 10, r: 50, on: 'eat', count: 'unique'},
  {id: 'eat_20kind', cat: '美食', n: '厦门胃', d: '吃过 20 种不同的厦门小吃', ic: '🍲', goal: 20, r: 100, on: 'eat', count: 'unique'},
  {id: 'eat_scm5', cat: '美食', n: '沙茶面一级爱好者', d: '吃 5 次沙茶面', ic: '🍜', goal: 5, r: 40, on: 'eat', count: 'times', arg: 'scm'},
  {id: 'eat_scm20', cat: '美食', n: '沙茶面终身成就', d: '吃 20 次沙茶面', ic: '🍜', goal: 20, r: 120, on: 'eat', count: 'times', arg: 'scm'},
  {id: 'eat_hlj8', cat: '美食', n: '海蛎煎行家', d: '吃 8 次海蛎煎', ic: '🦪', goal: 8, r: 50, on: 'eat', count: 'times', arg: 'hlj'},
  {id: 'eat_30', cat: '美食', n: '中山路常客', d: '一共吃 30 次小吃', ic: '🥡', goal: 30, r: 70, on: 'eat', count: 'times'},
  // ---------------- 逛：盖章、景点 ----------------
  {id: 'st_first', cat: '逛', n: '第一枚印章', d: '盖下第一个景点章', ic: '📍', goal: 1, r: 20, on: 'stamp', count: 'times'},
  {id: 'st_5', cat: '逛', n: '盖章新手', d: '集齐 5 个不同景点的章', ic: '📮', goal: 5, r: 30, on: 'stamp', count: 'unique'},
  {id: 'st_10', cat: '逛', n: '打卡达人', d: '集齐 10 个不同景点的章', ic: '🧭', goal: 10, r: 50, on: 'stamp', count: 'unique'},
  {id: 'st_20', cat: '逛', n: '厦门活地图', d: '集齐 20 个不同景点的章', ic: '🗺️', goal: 20, r: 100, on: 'stamp', count: 'unique'},
  {id: 'st_gly5', cat: '逛', n: '鼓浪屿漫游者', d: '盖 5 个鼓浪屿的章', ic: '⛴️', goal: 5, r: 60, on: 'stamp', count: 'unique', fn: n => glySpot(n)},
  {id: 'st_gly_all', cat: '逛', n: '琴岛走透透', d: '盖满鼓浪屿 11 个景点的章', ic: '🎹', goal: 11, r: 120, on: 'stamp', count: 'unique', fn: n => glySpot(n)},
  // ---------------- 开车接单 ----------------
  {id: 'taxi_1', cat: '接单', n: '第一单网约车', d: '完成 1 单网约车', ic: '🚕', goal: 1, r: 20, on: 'taxi_done', count: 'times'},
  {id: 'taxi_10', cat: '接单', n: '老司机上路', d: '完成 10 单网约车', ic: '🚕', goal: 10, r: 60, on: 'taxi_done', count: 'times'},
  {id: 'taxi_30', cat: '接单', n: '金牌司机', d: '完成 30 单网约车', ic: '🏅', goal: 30, r: 120, on: 'taxi_done', count: 'times'},
  {id: 'taxi_100', cat: '接单', n: '鹭约车传说', d: '完成 100 单网约车', ic: '🚖', goal: 100, r: 200, on: 'taxi_done', count: 'times'},
  {id: 'food_1', cat: '接单', n: '第一单外卖', d: '送完 1 单外卖', ic: '🛵', goal: 1, r: 20, on: 'food_done', count: 'times'},
  {id: 'food_30', cat: '接单', n: '风里雨里', d: '送完 30 单外卖', ic: '🍱', goal: 30, r: 100, on: 'food_done', count: 'times'},
  // ---------------- 交通 ----------------
  {id: 'ferry_1', cat: '交通', n: '轮渡初体验', d: '坐 1 趟轮渡', ic: '⛴️', goal: 1, r: 20, on: 'ferry', count: 'times'},
  {id: 'ferry_10', cat: '交通', n: '海上通勤', d: '坐 10 趟轮渡', ic: '🌊', goal: 10, r: 70, on: 'ferry', count: 'times'},
  {id: 'cable_1', cat: '交通', n: '空中散步', d: '坐 1 趟钟鼓索道', ic: '🚡', goal: 1, r: 20, on: 'cable', count: 'times'},
  {id: 'metro_3', cat: '交通', n: '地铁达人', d: '坐 3 趟地铁', ic: '🚇', goal: 3, r: 30, on: 'metro_ride', count: 'times'},
  {id: 'metro_sea3', cat: '交通', n: '跨海通勤', d: '坐 3 次地铁跨海段', ic: '🌉', goal: 3, r: 60, on: 'metro_ride', count: 'times', fn: v => !!(v && v.sea)},
  {id: 'cruise_1', cat: '交通', n: '出海看厦门', d: '登一次东渡邮轮', ic: '🛳️', goal: 1, r: 60, on: 'cruise', count: 'times'},
  // 邮轮（玩法设计 12-03，cruise_ride.js 发 cruise_voyage = 航线 'A' / 'B'、cruise_photo = 拍照点 id）；原来记在 xm.cruise.ach，旧存档在 makeAchv 里迁过来、不重复发奖
  {id: 'cruise_night', cat: '交通', n: '夜游鹭江', d: '坐完一趟鹭江夜游，看到双子塔灯光秀', ic: '🌃', goal: 1, r: 30, on: 'cruise_voyage', count: 'times', arg: 'B'},
  // 送手信（玩法设计 12-03，gifts.js 好感满 5 颗心发 favor_max = 人物 id）；奖励总额要压在 3000 以内：30 + 20
  {id: 'favor_xu', cat: '逛', n: '老许的讲解', d: '和胡里山炮台的老许成了熟人，听他讲完克虏伯大炮的故事', ic: '💣', goal: 1, r: 30, on: 'favor_max', count: 'times', arg: 'xu'},
  // 打工（玩法设计 12-03，jobs.js 发 job_shift / job_unit 岗位 id / job_level 'id:lv'）：奖励总额已到 3000 上限，这几个只给称号
  {id: 'job_first', cat: '生活', n: '打工人', d: '在厦门的店里上完第一个班', ic: '💼', goal: 1, r: 0, on: 'job_shift', count: 'times'},
  {id: 'job_milktea100', cat: '生活', n: '奶茶 100 杯', d: '在鹭岛茶语摇出 100 杯奶茶', ic: '🧋', goal: 100, r: 0, on: 'job_unit', count: 'times', arg: 'milktea'},
  {id: 'job_cook100', cat: '生活', n: '沙茶面 100 碗', d: '在月华沙茶面后厨烫出 100 碗面', ic: '🍜', goal: 100, r: 0, on: 'job_unit', count: 'times', arg: 'cook'},
  {id: 'job_waiter5', cat: '生活', n: '金牌服务员', d: '月华沙茶面服务员升到 5 级', ic: '🍽️', goal: 1, r: 0, on: 'job_level', count: 'times', arg: 'waiter:5'},
  {id: 'job_tour', cat: '生活', n: '带团出发', d: '在鼓浪屿从三丘田码头带团，一路讲到钢琴码头', ic: '🚩', goal: 1, r: 0, on: 'job_tour_done', count: 'times'},
  {id: 'job_tour_full', cat: '生活', n: '鼓浪屿活地图', d: '带完一趟全岛经典线（12 个讲解点）', ic: '🗺️', goal: 1, r: 0, on: 'job_tour_done', count: 'times', arg: 'full'},
  {id: 'job_stall50', cat: '生活', n: '阿海的接班人', d: '在曾厝垵阿海烧烤出 50 单烤串', ic: '🍢', goal: 50, r: 0, on: 'job_unit', count: 'times', arg: 'stall'},
  {id: 'sport_run10', cat: '生活', n: '上弦场常客', d: '在跑道上跑完 10 次计时跑', ic: '🏃', goal: 10, r: 0, on: 'sport_run', count: 'times'},
  {id: 'sport_three', cat: '生活', n: '三分手', d: '在三分线投进 30 个球（60 秒投篮）', ic: '🏀', goal: 30, r: 0, on: 'sport_three', count: 'times'},
  {id: 'sport_swim100', cat: '生活', n: '浪里白条', d: '100 米游泳游进 90 秒', ic: '🏊', goal: 1, r: 0, on: 'sport_swim100', count: 'times'},
  {id: 'sport_dance90', cat: '生活', n: '广场舞 C 位', d: '一支广场舞准确率 90% 以上', ic: '💃', goal: 1, r: 0, on: 'sport_dance90', count: 'times'},
  {id: 'ferris_ride', cat: '出游', n: '海上看厦门', d: '在海上世界坐完一圈摩天轮', ic: '🎡', goal: 1, r: 0, on: 'ferris_ride', count: 'times'},
  {id: 'ferris_night', cat: '出游', n: '灯海里转一圈', d: '晚上七点以后坐一圈摩天轮', ic: '🌃', goal: 1, r: 0, on: 'ferris_night', count: 'times'},
  {id: 'flight_tour', cat: '出游', n: '鹭岛上空', d: '坐一班观光航班，绕厦门岛飞一圈', ic: '✈️', goal: 1, r: 0, on: 'flight_tour', count: 'times'},
  {id: 'flight_night', cat: '出游', n: '夜航', d: '晚上七点以后坐一班观光航班', ic: '🌙', goal: 1, r: 0, on: 'flight_night', count: 'times'},
  {id: 'carmod_first', cat: '交通', n: '改装入门', d: '给自己的车装上第一件改装件', ic: '🔧', goal: 1, r: 0, on: 'carmod', count: 'times'},
  {id: 'carmod_full', cat: '交通', n: '全副武装', d: '一台车车漆、轮毂、车贴、尾翼四样都装上', ic: '🏎️', goal: 1, r: 0, on: 'carmod_full', count: 'times'},
  {id: 'cat_adopt', cat: '生活', n: '有猫了', d: '把鼓浪屿的橘猫小橘领回家', ic: '🐱', goal: 1, r: 0, on: 'cat_adopt', count: 'times'},
  {id: 'cat_play10', cat: '生活', n: '逗猫高手', d: '用逗猫棒陪小橘玩 10 次', ic: '🪶', goal: 10, r: 0, on: 'cat_play', count: 'times'},
  {id: 'cat_love100', cat: '生活', n: '猫奴', d: '小橘的亲密度到 100', ic: '💛', goal: 1, r: 0, on: 'cat_love100', count: 'times'},
  {id: 'sea_first', cat: '出游', n: '出海', d: '玩一次海上体验（游艇、海上摩托、帆船、夜游小艇随便哪个）', ic: '🛥️', goal: 1, r: 0, on: 'sea_trip', count: 'times'},
  {id: 'sea_all', cat: '出游', n: '海上玩家', d: '四种海上体验都玩过', ic: '⛵', goal: 4, r: 0, on: 'sea_trip', count: 'unique'},
  {id: 'show_fireworks', cat: '出游', n: '看烟花', d: '在观赏台阶上看完一场烟花', ic: '🎆', goal: 1, r: 0, on: 'show_fw', count: 'times'},
  {id: 'show_drones', cat: '出游', n: '看无人机秀', d: '在鹭江边看完一场无人机灯光秀', ic: '✨', goal: 1, r: 0, on: 'show_dr', count: 'times'},
  {id: 'boat_buy', cat: '出游', n: '船长', d: '买下一条自己的船', ic: '⚓', goal: 1, r: 0, on: 'boat_buy', count: 'times'},
  {id: 'sport_pk5', cat: '生活', n: '点球王', d: '点球大战 5 罚全中', ic: '⚽', goal: 1, r: 0, on: 'sport_pk5', count: 'times'},
  {id: 'job_courier100', cat: '生活', n: '快递 100 件', d: '在鹭岛快递驿站送出 100 件快递', ic: '📦', goal: 100, r: 0, on: 'job_unit', count: 'times', arg: 'courier'},
  {id: 'shelf_6', cat: '生活', n: '我的厦门小屋', d: '在家里的置物架上摆满一层（6 样）', ic: '🧸', goal: 1, r: 0, on: 'shelf_full', count: 'times'},   // 奖励总额已经到 3000 上限，这个只给成就不给钱（shelf.js）
  {id: 'favor_all', cat: '逛', n: '厦门有熟人', d: '林阿姨、小周、老许、阿琴，四个熟人的好感都满了', ic: '🤝', goal: 4, r: 20, on: 'favor_max', count: 'unique'},
  {id: 'cruise_photog', cat: '收集', n: '邮轮摄影师', d: '在「鼓浪屿号」上把船头、船名牌、救生圈墙、两台望远镜都拍一遍', ic: '🛳️', goal: 5, r: 50, on: 'cruise_photo', count: 'unique'},
  // ---------------- 生活 ----------------
  {id: 'buy_1', cat: '生活', n: '买买买', d: '买下第一样手信', ic: '🛍️', goal: 1, r: 20, on: 'buy', count: 'unique'},
  {id: 'buy_10', cat: '生活', n: '手信达人', d: '买过 10 种不同的东西', ic: '🎁', goal: 10, r: 70, on: 'buy', count: 'unique'},
  {id: 'car_1', cat: '生活', n: '有车一族', d: '买下第一辆车', ic: '🚗', goal: 1, r: 40, on: 'vehicle_buy', count: 'unique'},
  {id: 'car_3', cat: '生活', n: '车库收藏家', d: '买 3 辆不同的车', ic: '🏎️', goal: 3, r: 80, on: 'vehicle_buy', count: 'unique'},
  {id: 'home_1', cat: '生活', n: '安家厦门', d: '买下第一套房', ic: '🏠', goal: 1, r: 100, on: 'home_buy', count: 'unique'},
  {id: 'sleep_1', cat: '生活', n: '睡个好觉', d: '在家睡 1 觉', ic: '😴', goal: 1, r: 20, on: 'sleep', count: 'times'},
  // ---------------- 娱乐 ----------------
  {id: 'ktv_1', cat: '娱乐', n: '麦霸上线', d: '唱 1 次 KTV', ic: '🎤', goal: 1, r: 20, on: 'ktv', count: 'times'},
  {id: 'ktv_10', cat: '娱乐', n: '厦门麦霸', d: '唱 10 次 KTV', ic: '🎶', goal: 10, r: 70, on: 'ktv', count: 'times'},
  {id: 'bobing_1', cat: '娱乐', n: '博饼初体验', d: '博 1 次饼', ic: '🎲', goal: 1, r: 20, on: 'bobing', count: 'times'},
  {id: 'bobing_10', cat: '娱乐', n: '博饼状元梦', d: '博 10 次饼', ic: '🏆', goal: 10, r: 80, on: 'bobing', count: 'times'},
  {id: 'claw_1', cat: '娱乐', n: '抓娃娃', d: '玩 1 次抓娃娃机', ic: '🧸', goal: 1, r: 20, on: 'claw', count: 'times'},
  {id: 'fish_1', cat: '娱乐', n: '喂鱼', d: '喂 1 次鱼', ic: '🐠', goal: 1, r: 20, on: 'fish', count: 'times'},
  {id: 'movie_1', cat: '娱乐', n: '看一场电影', d: '看完 1 部电影', ic: '🎬', goal: 1, r: 20, on: 'movie_done', count: 'unique'},
  {id: 'movie_3', cat: '娱乐', n: '影迷', d: '看完 3 部不同的电影', ic: '🍿', goal: 3, r: 60, on: 'movie_done', count: 'unique'},
  {id: 'pc_1', cat: '娱乐', n: '电竞房初体验', d: '玩 1 局电竞小游戏', ic: '🖥️', goal: 1, r: 20, on: 'pcscore', count: 'times'},
  {id: 'pc_10', cat: '娱乐', n: '电竞房常客', d: '玩 10 局电竞小游戏', ic: '🎮', goal: 10, r: 60, on: 'pcscore', count: 'times'},
  // ---------------- 收集：照片 ----------------
  // 钓鱼进阶：总奖励预算已满，这五项给成就称号，不额外增加经济奖励。
  {id: 'angling_first', cat: '生活', n: '海钓第一竿', d: '钓到第一条海鱼', ic: '🎣', goal: 1, r: 0, on: 'fish_catch', count: 'times', fn: v => !!(v && v.id)},
  {id: 'angling_5kinds', cat: '收集', n: '近海识鱼人', d: '钓到5种不同的海鱼', ic: '🐟', goal: 5, r: 0, on: 'fish_catch', count: 'unique', key: v => v && v.id},
  {id: 'angling_rare', cat: '收集', n: '稀客上钩', d: '钓到一条稀有海鱼', ic: '✨', goal: 1, r: 0, on: 'fish_catch', count: 'times', fn: v => !!(v && v.id && v.rar === 2)},
  {id: 'angling_big', cat: '收集', n: '大鱼来啦', d: '钓到单条超过60厘米的海鱼', ic: '📏', goal: 1, r: 0, on: 'fish_catch', count: 'times', fn: v => !!(v && v.id && v.size > 60)},
  {id: 'angling_3spots', cat: '生活', n: '厦门海钓行家', d: '在鹭江道、演武大桥、海上世界都钓到鱼', ic: '🌊', goal: 3, r: 0, on: 'fish_catch', count: 'unique', key: v => v && ['lujiang', 'yanwu', 'seaworld'].includes(v.spot) ? v.spot : null},
  {id: 'photo_1', cat: '收集', n: '随手拍', d: '拍下第一张照片', ic: '📷', goal: 1, r: 20, on: 'photo', count: 'times'},
  {id: 'photo_20', cat: '收集', n: '百万摄影师', d: '拍 20 张照片', ic: '📸', goal: 20, r: 60, on: 'photo', count: 'times'},
  {id: 'photo_5spot', cat: '收集', n: '走拍厦门', d: '在 5 个不同地方拍照', ic: '🚶', goal: 5, r: 60, on: 'photo', count: 'unique'},
  {id: 'photo_12spot', cat: '收集', n: '厦门影像志', d: '在 12 个不同地方拍照', ic: '🌆', goal: 12, r: 100, on: 'photo', count: 'unique'},
  {id: 'photo_100', cat: '收集', n: '快门杀手', d: '拍 100 张照片', ic: '🌟', goal: 100, r: 120, on: 'photo', count: 'times'},
  // ---------------- 隐藏成就：解锁前只显示「？？？」 ----------------
  {id: 'hid_night', cat: '收集', n: '夜猫子', d: '在游戏时间 0:00～4:00 之间拍一张照', ic: '🌙', goal: 1, r: 60, on: 'photo', count: 'times', hid: true, fn: () => inHour(0, 4)},
  {id: 'hid_ferry', cat: '交通', n: '第一班船', d: '在游戏时间 5:00～7:00 之间坐一趟轮渡', ic: '🌅', goal: 1, r: 60, on: 'ferry', count: 'times', hid: true, fn: () => inHour(5, 7)},
  {id: 'hid_supper', cat: '美食', n: '深夜食堂', d: '在游戏时间 0:00～4:00 之间吃点东西', ic: '🍢', goal: 1, r: 60, on: 'eat', count: 'times', hid: true, fn: () => inHour(0, 4)},
];

const KEY = 'xm.achv';                                       // 存档键名（localStorage）
const CATS = ['美食', '逛', '接单', '交通', '生活', '娱乐', '收集'];   // 手机 App 的分类顺序
const TOTAL_R = ACHV.reduce((s, a) => s + a.r, 0);           // 奖励总额（验收要求不超过 3000）
// 鼓浪屿的 11 个景点（v2/guide.js 里片区为「鼓浪屿」的那些），导览还没加载时当兜底
const GLY = ['日光岩', '菽庄花园', '皓月园 · 郑成功塑像', '龙头路', '钢琴码头', '八卦楼', '协和礼拜堂', '海天堂构', '黄荣远堂', '鼓浪屿天主堂', '前日本领事馆'];

// 这个章是不是鼓浪屿的：优先查导览的真实数据，查不到再用上面的名单
function glySpot(name) {
  try {
    const g = window.__v2 && window.__v2.guide, it = g && g.items;
    if (it) {const o = it.find(x => x.n === name); if (o) return o.cat === '鼓浪屿';}
  } catch (e) {}
  return GLY.indexOf(name) >= 0;
}
// 现在的游戏时间（分钟，0～1439）；读不到就返回 null
function gameMin() {
  try {
    const v = window.__v2, m = v && v.ride && v.ride.G && v.ride.G.min;
    return typeof m === 'number' ? ((m % 1440) + 1440) % 1440 : null;
  } catch (e) {return null;}
}
// 游戏时间在不在 [a, b) 点之间（隐藏成就用）
function inHour(a, b) {const m = gameMin(); return m != null && m >= a * 60 && m < b * 60;}

function loadState() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}');
    return {p: o.p || {}, k: o.k || {}, u: o.u || {}};    // p：次数进度；k：unique 去重过的参数；u：已解锁
  } catch (e) {return {p: {}, k: {}, u: {}};}
}
function saveState(S) {
  try {localStorage.setItem(KEY, JSON.stringify(S));} catch (e) {}
}

export function makeAchv(ctx) {
  if (!ctx || typeof ctx.on !== 'function') {console.error('成就：ctx.on 还没准备好，跳过'); return null;}
  const S = loadState();
  // 玩法设计 12-03：邮轮的两个成就原来记在 xm.cruise（ach.photog 当时已经发过 ¥50）。旧存档直接记成已解锁，不弹提示、不再发钱
  try {const oc = JSON.parse(localStorage.getItem('xm.cruise') || '{}'), oa = oc.ach || {}; let mv = false;
    if (oa.photog && !S.u.cruise_photog) {S.u.cruise_photog = 1; mv = true;}
    if (oa.night && !S.u.cruise_night) {S.u.cruise_night = 1; mv = true;}
    if (oc.photos && !S.u.cruise_photog) {const ks = Object.keys(oc.photos); if (ks.length) {S.k.cruise_photog = Array.from(new Set([...(S.k.cruise_photog || []), ...ks])); mv = true;}}   // 拍过的拍照点也带上
    if (mv) saveState(S);} catch (e) {}
  const byEv = {};                                          // 事件名 → 监听这个事件的成就
  for (const a of ACHV) (byEv[a.on] = byEv[a.on] || []).push(a);

  function countOf(a) {return a.count === 'unique' ? ((S.k[a.id] && S.k[a.id].length) || 0) : (S.p[a.id] || 0);}
  // unique 成就的去重键：不同的事件取不同的「参数身份」
  function keyOf(ev, v) {
    if (ev === 'photo') return v && v.where != null ? String(v.where) : null;
    if (ev === 'metro_ride') return v && v.from != null ? v.from + '→' + v.to : null;
    if (ev === 'pcscore') return v && v.id != null ? String(v.id) : null;
    return v == null ? null : String(v);
  }
  // 解锁：弹提示 → 发奖励 → 发事件，同一个成就只走一次
  function unlock(a) {
    if (S.u[a.id]) return;
    S.u[a.id] = 1;
    saveState(S);
    // 盖章、主线横幅还没出完就等一等，别叠在一起（最多等 12 秒）
    const show = () => {try {
      const art = badge(a);
      ctx.toast?.((art ? '' : '🏅 ') + '成就解锁：' + a.n, a.d);
      // toast 每次用 textContent 写入新消息，所以下一条普通提示会自动移除徽章。
      const title = ctx.toast && art && typeof document !== 'undefined' && document.querySelector('#toast .a');
      if (title) {
        const icon = new Image(40, 40);
        icon.alt = '';
        icon.src = art;
        icon.style.cssText = 'vertical-align:middle;margin-right:8px;object-fit:contain;border-radius:24%';
        title.prepend(icon);
      }
    } catch (e) { console.warn("成就提示显示失败", e); }};
    let left = 30; const wait = () => {if (typeof window !== 'undefined' && window.xmUI?.popupBusy?.() && left-- > 0) setTimeout(wait, 400); else show();};
    if (typeof window !== 'undefined' && window.xmUI) setTimeout(wait, 300); else show();
    try {if (a.r > 0 && ctx.wallet && ctx.wallet.add) ctx.wallet.add(a.r);} catch (e) {}
    try {ctx.emit && ctx.emit('achv', a.id);} catch (e) {}
  }
  // 记一次进度
  function add(a, v) {
    if (S.u[a.id]) return;
    let c = countOf(a);
    if (c >= a.goal) return;
    if (a.count === 'unique') {
      const key = a.key ? a.key(v) : keyOf(a.on, v);
      if (key == null) return;
      const arr = S.k[a.id] || (S.k[a.id] = []);
      if (arr.indexOf(key) >= 0) return;                    // 同一个参数不重复记
      arr.push(key);
      c = arr.length;
    } else {
      S.p[a.id] = c + 1;
      c = S.p[a.id];
    }
    saveState(S);
    if (c >= a.goal) unlock(a);
  }
  // 事件入口：出错只打日志，绝不影响游戏本身
  function hit(ev, v) {
    try {
      for (const a of byEv[ev] || []) {
        if (S.u[a.id]) continue;
        if (a.arg != null && v !== a.arg) continue;
        if (a.fn && !a.fn(v)) continue;
        add(a, v);
      }
    } catch (e) {console.error('成就 · ' + ev, e);}
  }

  // 只监听成就表里用到的事件（都是游戏里已有的事件）
  for (const ev of Object.keys(byEv)) ctx.on(ev, v => hit(ev, v));
  // 别名：KTV / 博饼 / 抓娃娃 / 喂鱼 / 睡觉在游戏里是 ctx.emit('home', 'ktv') 这种，转成成就表里的事件名
  const HOME_ALIAS = {ktv: 'ktv', bobing: 'bobing', claw: 'claw', fish: 'fish', cfish: 'fish', sleep: 'sleep'};
  ctx.on('home', id => {const ev = HOME_ALIAS[id]; if (ev) hit(ev);});
  // 世茂商场的抓娃娃机抓到娃娃只发 buy（'娃娃·…'），也算一次抓娃娃
  ctx.on('buy', id => {if (typeof id === 'string' && id.indexOf('娃娃·') === 0) hit('claw');});

  // 给手机「成就」App 用：每个成就的当前进度和是否解锁
  function list() {
    return ACHV.map(a => ({id: a.id, art: badge(a), cat: a.cat, n: a.n, d: a.d, ic: a.ic, goal: a.goal, r: a.r, on: a.on, count: a.count,
      hid: !!a.hid, c: Math.min(countOf(a), a.goal), done: !!S.u[a.id]}));
  }
  // 汇总：总数、已解锁、总进度、已发出的奖励
  function stats() {
    let done = 0, money = 0;
    for (const a of ACHV) if (S.u[a.id]) {done++; money += a.r;}
    return {total: ACHV.length, done, pct: ACHV.length ? Math.round(done / ACHV.length * 100) : 0, money};
  }
  // 调试接口：清空进度，重新解锁（测试用）
  function reset() {
    S.p = {}; S.k = {}; S.u = {};
    saveState(S);
    try {ctx.toast && ctx.toast('成就进度已清空', '测试用：所有成就重新开始');} catch (e) {}
    try {if (ctx.phoneUI && ctx.phoneUI.open && ctx.phoneUI.page === 'achv' && ctx.phoneUI.render) ctx.phoneUI.render();} catch (e) {}
    return stats();
  }

  const api = {list, stats, reset};
  ctx.achv = api;
  console.log('成就系统就绪：' + ACHV.length + ' 个成就 · ' + CATS.length + ' 类 · 奖励总额 ¥' + TOTAL_R);
  return api;
}
