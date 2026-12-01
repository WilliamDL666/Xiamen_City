// 影音内容表（玩法设计）：游戏自带的开放授权影片和伴奏，文件在 assets/media/（用户 2026-11-30 同意下载）
// 影片：Blender 基金会开源短片（CC BY 4.0）；伴奏：Kevin MacLeod（incompetech.com，CC BY 4.0）
// KTV 歌词是我们原创的厦门主题中文歌词，配在纯器乐伴奏上；曲名、作者照原样署名
// 下载时的原始文件名记在 src 里，方便以后核对

// ---------------- 影片 ----------------
export const FILMS = [
  {id: 'wingit', title: '飞吧！', en: 'Wing It!', year: 2023, file: 'wingit-480.mp4', dur: 238, w: 854, h: 480, where: 'mall',
    sub: '狗狗和猫咪的火箭试飞闹剧 · 3 分 58 秒', author: 'Blender Foundation', license: 'CC BY 4.0',
    credit: 'Wing It! · (CC) Blender Foundation | studio.blender.org · CC BY 4.0',
    src: 'https://video.blender.org/download/web-videos/bd0084a5-1d26-4816-ab5e-1bad9e2fb990-480.mp4'},
  {id: 'caminandes3', title: '羊驼 3：好朋友', en: 'Caminandes 3: Llamigos', year: 2016, file: 'caminandes3-720.mp4', dur: 150, w: 1280, h: 720, where: 'mall',
    sub: '雪地里羊驼和小企鹅抢果子 · 2 分 30 秒', author: 'Blender Foundation', license: 'CC BY 4.0',
    credit: 'Caminandes 3: Llamigos · (CC) Blender Foundation | studio.blender.org · CC BY 4.0',
    src: 'https://video.blender.org/download/web-videos/23f3ef79-15dc-44c5-aa45-cf92e78a4509-720.mp4'},
  {id: 'caminandes2', title: '羊驼 2：大羊驼', en: 'Caminandes 2: Gran Dillama', year: 2013, file: 'caminandes2-720.mp4', dur: 146, w: 1280, h: 720, where: 'home',
    sub: '羊驼想翻过电网围栏 · 2 分 26 秒', author: 'Blender Foundation', license: 'CC BY 4.0',
    credit: 'Caminandes 2: Gran Dillama · (CC) Blender Foundation | studio.blender.org · CC BY 4.0',
    src: 'https://video.blender.org/download/web-videos/fb70d459-48d2-4db5-adba-813c84f9200a-720.mp4'},
  {id: 'dailydweebs', title: '每日小狗', en: 'The Daily Dweebs', year: 2017, file: 'dailydweebs-720.mp4', dur: 60, w: 1280, h: 720, where: 'home',
    sub: '后院里小狗和大白鸡抢饭盆 · 1 分钟', author: 'Blender Foundation', license: 'CC BY 4.0',
    credit: 'The Daily Dweebs · (CC) Blender Foundation | studio.blender.org · CC BY 4.0',
    src: 'https://video.blender.org/download/web-videos/7b2eff2a-35f2-4403-9d88-d0dd6e4b5ba1-720.mp4'},
];

// ---------------- KTV 伴奏 + 原创歌词 ----------------
// lines：一句一行；intro / outro：前奏、尾奏秒数。逐行时间按「前奏后到尾奏前平均分」自动排（伴奏没有人声，歌词跟着节奏走即可）
const KM = (name, isrc) => ({author: 'Kevin MacLeod', license: 'CC BY 4.0', orig: name,
  credit: `"${name}" Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0 · https://creativecommons.org/licenses/by/4.0/`,
  page: 'https://incompetech.com/music/royalty-free/index.html?isrc=' + isrc});
export const SONGS = [
  Object.assign(KM('Carefree', 'USUAN1400037'), {id: 'shacha', title: '沙茶面之歌', file: 'km-carefree.mp3', dur: 205, intro: 9, outro: 10, mood: '轻快 · 尤克里里',
    lines: [
      '清早的中山路 骑楼下排起长队', '老板娘一声喊 大肠鱿鱼多一勺', '沙茶汤红又香 热气扑上了眼镜', '吸一口面条 整条街都在笑',
      '沙茶面 沙茶面 一碗就把心填满', '加个蛋 加豆干 今天也要好好干', '沙茶面 沙茶面 厦门的味道在舌尖', '吃饱了再出发 风吹向海边',
      '下班的路口 小摊亮起了黄灯', '一张小板凳 坐下就不想起身', '隔壁桌阿伯 讲着古早的事情', '汤底咕嘟咕嘟 熬着一整座城',
      '沙茶面 沙茶面 一碗就把心填满', '加个蛋 加豆干 今天也要好好干', '沙茶面 沙茶面 厦门的味道在舌尖', '吃饱了再出发 风吹向海边',
      '吃饱了再出发 风吹向海边']}),
  Object.assign(KM('Life of Riley', 'USUAN1400054'), {id: 'rider', title: '骑车送外卖', file: 'km-life-of-riley.mp3', dur: 235, intro: 8, outro: 10, mood: '欢快 · 流行',
    lines: [
      '戴上头盔 电动车擦得发亮', '手机叮一声 订单就在前方', '穿过思明南路 绕过红绿灯口', '保温箱里 装着热乎的牵挂',
      '一路骑 一路送 鹭岛的街我都懂', '准时到 说声谢谢 五颗星挂在天空', '一路骑 一路送 海风陪我在路中', '下一单在哪里 我已经冲',
      '雨下得再大 也要把餐护好', '阿婆在楼上 挥手说辛苦了', '城市的灯 一盏一盏为我亮起', '明天的太阳 照样从海上升起',
      '一路骑 一路送 鹭岛的街我都懂', '准时到 说声谢谢 五颗星挂在天空', '一路骑 一路送 海风陪我在路中', '下一单在哪里 我已经冲',
      '一路骑 一路送 一路都有好风']}),
  Object.assign(KM('Island Meet and Greet', 'USUAN2000004'), {id: 'gulangyu', title: '鼓浪屿的下午', file: 'km-island-meet-and-greet.mp3', dur: 217, intro: 10, outro: 10, mood: '海岛 · 钢鼓',
    lines: [
      '坐上轮渡 几分钟就到对岸', '钢琴码头 海鸥绕着船舷', '龙头路上 馅饼香飘过小巷', '老别墅的墙 爬满三角梅',
      '鼓浪屿的下午 慢慢走不着急', '日光岩上看海 风把烦恼带离', '鼓浪屿的下午 琴声从窗里飘出', '我在转角等你 一起数浪花',
      '菽庄花园 桥在海上弯弯', '鱼丸汤一碗 坐在石阶旁边', '夕阳把八卦楼 染成橘子色', '末班船的汽笛 说该回家了',
      '鼓浪屿的下午 慢慢走不着急', '日光岩上看海 风把烦恼带离', '鼓浪屿的下午 琴声从窗里飘出', '我在转角等你 一起数浪花']}),
  Object.assign(KM('Beachfront Celebration', 'USUAN1200022'), {id: 'huandao', title: '环岛路兜风', file: 'km-beachfront-celebration.mp3', dur: 187, intro: 8, outro: 9, mood: '海滩派对',
    lines: [
      '摇下车窗 椰子树一排排闪过', '白城沙滩 浪花追着脚印跑', '胡里山的炮台 守着百年的海', '曾厝垵的灯 已经亮成一片',
      '环岛路 环岛路 一边是城一边是海', '油门轻一点 让风吹进心里来', '环岛路 环岛路 从日落开到星光', '副驾驶的你 笑得比海还亮',
      '演武大桥上 双子塔亮起了灯', '骑单车的少年 唱着走调的歌', '停在珍珠湾 买一杯冰奶茶', '这条路很长 我们慢慢开',
      '环岛路 环岛路 一边是城一边是海', '油门轻一点 让风吹进心里来', '环岛路 环岛路 从日落开到星光', '副驾驶的你 笑得比海还亮']}),
  Object.assign(KM('There is Romance', 'USUAN1100044'), {id: 'lujiang', title: '鹭江夜色', file: 'km-there-is-romance.mp3', dur: 198, intro: 10, outro: 12, mood: '抒情 · 钢琴',
    lines: [
      '鹭江的夜 灯火落在水面', '对岸的岛 像一艘不睡的船', '轮渡的笛声 一声一声很轻', '我在江边 等风把你吹来',
      '鹭江的夜色 温柔得刚刚好', '走过中山路 骑楼下影子很长', '鹭江的夜色 把思念慢慢摇', '你若也想我 就看看这片海',
      '海堤上的灯 一盏接着一盏', '白鹭睡在 筼筜湖的树梢', '城市安静了 只剩潮水在唱', '明天醒来 还是这片温柔的光',
      '鹭江的夜色 温柔得刚刚好', '走过中山路 骑楼下影子很长', '鹭江的夜色 把思念慢慢摇', '你若也想我 就看看这片海']}),
  Object.assign(KM('Shenyang', 'USUAN1600066'), {id: 'nanputuo', title: '南普陀的钟声', file: 'km-shenyang.mp3', dur: 151, intro: 7, outro: 8, mood: '中国风 · 二胡琵琶',
    lines: [
      '五老峰下 红墙映着晨光', '寺里的钟声 敲醒了海湾', '一缕清烟 飘过池塘边上', '素饼的香 留在手心里',
      '钟声悠悠 越过厦大的湖', '芙蓉湖畔 白鹭轻轻飞过', '钟声悠悠 心也慢了下来', '愿你平安 在这海风里',
      '钟声悠悠 越过厦大的湖', '芙蓉湖畔 白鹭轻轻飞过', '钟声悠悠 心也慢了下来', '愿你平安 在这海风里']}),
];
// 自动排逐行时间：[[开始秒, 歌词], ...]
for (const s of SONGS) {const n = s.lines.length, span = s.dur - s.intro - s.outro; s.lyrics = s.lines.map((l, i) => [+(s.intro + i * span / n).toFixed(2), l]); s.lineDur = span / n;}

// 致谢行：每部片、每首曲一行（index.html 的致谢 / 「关于」页用）
export const MEDIA_CREDITS = [...FILMS.map(f => `影片《${f.title}》${f.credit}`), ...SONGS.map(s => `KTV《${s.title}》伴奏：${s.credit}（歌词为游戏原创）`)];
