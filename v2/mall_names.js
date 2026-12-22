// ---------- 新增四座商场的店名表（生图建模 12-23，任务书 docs/任务书_1223_新增四座商场.md）----------
// 真名只在这一张表里。每条：[真名, 自拟备用名, 业态, 备注（资料年份、楼层是否自排）]
// ?plainnames：全部换成备用名（以后公开上线要避开真品牌时，只改这张表）
// 招牌只用普通字体写字，不画商标、图形标、吉祥物，也不照抄品牌的专有花纹和包装（规矩见任务书「店名和招牌」）
export const NAMES = {
  paji: {
    cinema:  ['博纳影城', '星幕影城', '影院', 'L4（资料写 L4～L6，本楼裙房只有四层，按 L4 做，厅高两层）'],
    market:  ['精品超市', '精品超市', '超市', '资料只写「精品超市」，B1'],
    books:   ['言几又', '拾页书店', '书店', '楼层自排 L3'],
    watch:   ['腕表珠宝', '腕表珠宝', '腕表珠宝', '腕表珠宝区，楼层自排 L1'],
    xlb:     ['小笼包', '小笼包', '中餐', '鼎泰丰 2024-09 已撤，改用业态名；楼层自排 L4'],
    xinye:   ['欣叶', '台菜小馆', '中餐', '楼层自排 L4'],
    gml:     ['桂满陇', '湖畔杭帮菜', '中餐', '楼层自排 L4'],
    dqxy:    ['大秦小宴', '秦味小宴', '中餐', '楼层自排 L3'],
    maolu:   ['茅庐川菜', '草堂川菜', '中餐', '楼层自排 L3'],
    coco:    ['同仁四季椰子鸡', '四季椰子鸡', '中餐', '楼层自排 L3'],
    heytea:  ['喜茶', '鲜果茶', '茶饮', '楼层自排 L1'],
    basao:   ['BASAO', '原叶茶铺', '茶饮', '楼层自排 B1'],
    chali:   ['茶理宜世', '茶理小铺', '茶饮', '楼层自排 B1'],
    tims:    ['TIMS 咖啡', '枫叶咖啡', '咖啡', '楼层自排 B1'],
    juicy:   ['Juicy Supply', '鲜榨果汁', '果汁', '楼层自排 B1'],
    coach:   ['Coach', '皮具馆', '皮具', '楼层自排 L1'],
    mk:      ['Michael Kors', '手袋馆', '皮具', '楼层自排 L1'],
    tb:      ['Tory Burch', '女装鞋包', '女装', '楼层自排 L1'],
    cos:     ['COS', '简约衣橱', '服装', '楼层自排 L2'],
    ea:      ['Emporio Armani', '意式男装', '服装', '楼层自排 L1'],
    youni:   ['有你好物', '好物杂货', '文创', '楼层自排 L2'],
    qiwu:    ['奇物+', '奇物玩具', '潮玩', '楼层自排 L2'],
    qinchao: ['琴巢', '琴房', '乐器', '楼层自排 L3'],
  },
};
// 没在表里的铺位用业态名（女装、鞋履……），不是真名，也就不用备用名
export const PLAIN = typeof location !== 'undefined' && /[?&]plainnames\b/.test(location.search);
export function shopName(mall, key) {const r = NAMES[mall]?.[key]; return r ? (PLAIN ? r[1] : r[0]) : null;}
export function shopKind(mall, key) {return NAMES[mall]?.[key]?.[2] || '';}

// 没在表里的铺位：自拟店名（字号 + 业态词），全商场不重名；招牌小字写业态（总策划 12-23：灰铺位不要直接写「女装」「内衣」）
const WORD = ('青屿 栖木 澜庭 素白 云裳 鹭影 朝露 星屿 闲庭 南风 晴川 鹿鸣 一隅 拾贝 野径 微澜 初见 浮光 清和 叶语 小满 春山 秋水 观澜 栖霞 汀兰 海盐 月白 竹里 檐下 '
  + '墨方 方寸 素履 锦时 繁花 拾味 麦田 白鹭 渔光 暖阳 鼓浪 沙坡 厝边 凤凰木 榕荫 红砖 燕尾 海风 潮汐 灯塔 渡口 石板 茶山 莲花 五缘 环岛 演武 钟鼓 溪岸 木棉 '
  + '鹭江 万石 云顶 山海 日光 柚子 荔枝 芒果 杨桃 龙眼 乌龙 琴岛 书院 风铃 纸鸢 船帆 珍珠 贝壳 浪花 海湾 南山 北辰 东篱 西窗 半夏 初雪 听雨 观云 行舟 归帆 '
  + '花间 林间 云间 水岸 石间 拾光 晨光 余晖 星河 月影 松风 竹影 兰亭 梧桐 银杏 枫林 橘颂 桃溪 杏坛 梨花 雪松 青柠 薄荷 海棠 栀子 茉莉 丁香 鸢尾 芦苇 蒲草').split(' ');
const NOUN = {wear: ['衣舍', '服饰', '衣橱', '制衣'], bag: ['皮具', '包铺', '鞋履'], jewel: ['珠宝', '金饰'], glasses: ['眼镜', '视界'], beauty: ['香氛', '美妆', '护肤'],
  cake: ['烘焙', '甜品', '饼屋'], drink: ['茶饮', '果茶', '咖啡'], dine: ['小馆', '食堂', '餐室', '面馆'], flower: ['花房', '花艺'], home: ['家居', '生活馆', '器物'],
  book: ['书房', '文具'], toy: ['玩具', '潮玩'], tech: ['数码'], music: ['琴行'], market: ['市集']};
export function inventName(key, cat, used) {
  let h = 2166136261; for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const nouns = NOUN[cat] || NOUN.home;
  for (let i = 0; i < WORD.length * nouns.length; i++) {const w = WORD[(h + i * 7) % WORD.length], n = nouns[((h >>> 8) + used.size) % nouns.length], name = w + n;
    if (!used.has(name) && ![...used].some(u => u.startsWith(w))) {used.add(name); return name;}}
  for (let i = 2; ; i++) {const name = WORD[h % WORD.length] + nouns[0] + i; if (!used.has(name)) {used.add(name); return name;}}
}
