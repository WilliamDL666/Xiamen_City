import {guideGroup} from './ui_icons.js?v=1012';
import {guideArt,spotPic} from './wave_art.js?v=1012';
// 景点导览（参考「城市沙盘」那种做法）：左边分片区的景点列表 + 搜索，点一个镜头飞过去，右边出景点卡片；
// 俯瞰时地标上方浮着带编号的白色标签，点标签也能打开卡片。
// 坐标都来自 OSM（地图数据里的地名点）或游戏里已有的落脚点；简介只写公开的常识性事实，不放照片。
import {makeCityDays} from './city_days.js?v=1012';
import {matches,shortcuts} from './outings.js?v=1012';
import {ENTRANCES} from './entrances.js?v=1012';
import {SPOT_ART} from './ui_art.js?v=1012';   // UI设计 12-03：用户生成的景点卡图（assets/ui/spot/<缩写>.jpg）
export function makeGuide(ctx, api) {
  const {THREE, W, ground} = ctx;
  const spot = n => (ctx.spots || []).find(s => s.name === n);
  // [名称, 片区, x, z, 简介, 落脚点名（步行/开车从这里进）, 镜头距离]
  const RAW = [
    ['日光岩', '鼓浪屿', -2812, -180, '鼓浪屿的最高点，海拔约 93 米。山顶由几块巨大的花岗岩叠成，能俯瞰全岛的红屋顶和对岸的厦门岛。', '日光岩', 300],
    ['菽庄花园', '鼓浪屿', -2581, 178, '1913 年建成的海滨园林，依着海岸布置亭台和曲桥，园里有钢琴博物馆。', '菽庄花园', 280],
    ['皓月园 · 郑成功塑像', '鼓浪屿', -1880, -100, '鼓浪屿东南角的纪念园，海边礁石上立着郑成功的花岗岩巨像，面朝大海。', '郑成功塑像', 260],
    ['龙头路', '鼓浪屿', -2343, -460, '鼓浪屿的商业街，窄窄的巷子两边是小店和小吃，一头连着钢琴码头。', '鼓浪屿龙头路', 260],
    ['钢琴码头', '鼓浪屿', -2179, -661, '鼓浪屿东岸的客运码头，隔着鹭江正对中山路和鹭江道。', '钢琴码头', 300],
    ['八卦楼', '鼓浪屿', -2705, -788, '鼓浪屿上最显眼的老建筑：红色大圆顶坐在白色八角鼓座上，下面四面都是通高的白色巨柱廊；后来做过博物馆，也做过风琴博物馆。', '八卦楼', 300],
    ['协和礼拜堂', '鼓浪屿', -2281, -404, '浅黄色的希腊复兴式小教堂，正面是六根白柱的门廊和三角山花，是鼓浪屿上最早的西式教堂之一。', '协和礼拜堂', 200],
    ['海天堂构', '鼓浪屿', -2251, -287, '几栋别墅围成的建筑群；正中的中楼是西式楼身，顶上却是中式重檐翘角屋顶。', '海天堂构', 220],
    ['黄荣远堂', '鼓浪屿', -2192, -346, '白色三层洋楼，正面中间是一个半圆形的通高巨柱廊。', '黄荣远堂', 200],
    ['鼓浪屿天主堂', '鼓浪屿', -2253, -380, '鹿礁路边的白色哥特式小教堂：尖拱大门、玫瑰圆窗、一圈细尖塔，后面是多边形后殿。', '鼓浪屿天主堂', 200],
    ['前日本领事馆', '鼓浪屿', -2244, -444, '两层红砖老楼，一排排白边半圆拱窗，底层是拱廊，正中门楼顶上一个小方塔。', '前日本领事馆', 220],
    ['中山路步行街', '老城 · 鹭江', -1490, -1505, '厦门最老的商业街之一，两旁是南洋风格的骑楼，廊下连成一条遮雨避阳的长廊，一直通到鹭江边。', '中山路', 360],
    ['中华城', '老城 · 鹭江', -1195, -1314, '思明南路边的大商场：米白石材的骑楼立面，二层一排宝瓶栏杆，上面是巨柱夹着的通高大窗；屋顶两片橄榄形玻璃顶，南区围着一个内院。', '中华城', 320],
    ['鹭江道', '老城 · 鹭江', -2284, -1905, '沿着鹭江的滨海大道，一边是老城的楼群，一边隔水望着鼓浪屿。', '鹭江道', 420],
    ['鹭江宾馆', '老城 · 鹭江', -2061, -1476, '鹭江道 54 号的老饭店：七层红砖楼配米白窗套和一列列白栏杆阳台，檐口一圈琉璃瓦坡檐，临海直墙转进一大段圆弧，正门是石柱托着的翘角瓦顶门廊。', '鹭江宾馆', 260],
    ['厦门海关大楼', '老城 · 鹭江', -2074, -1582, '鹭江道、海后路口的老海关钟楼：白石竖墩夹一条通高蓝玻璃，塔顶往外挑的白色“帽子”挂着海关关徽，最顶上白板片挂方框大钟；现在是海关缉私局。', '厦门海关大楼', 320],
    ['厦门轮渡码头', '老城 · 鹭江', -2209, -1590, '鹭江道 15 号：岸边一长条灰白候船楼，一排白顶有盖栈桥斜着伸到两座白顶趸船上，对岸就是鼓浪屿。', null, 320],
    ['沙坡尾', '老城 · 鹭江', -720, 200, '厦门港边的老渔港，围着避风坞的旧厂房和老街，现在多是小店和艺术空间。', '沙坡尾', 320],
    ['中山公园', '老城 · 鹭江', -556, -2043, '老城区的大公园，建于上世纪二三十年代，园里有湖、桥和纪念建筑。', '中山公园', 420],
    ['厦门大学 · 上弦场', '厦大 · 南普陀', 279, 758, '陈嘉庚先生 1921 年创办的大学。上弦场北面是一整片花岗岩阶梯看台，看台上方就是建南大会堂。', '厦门大学', 420],
    ['厦门大学 · 西校门', '厦大 · 南普陀', -146, 346, '演武路、群贤路口的厦大西校门，进门顺着群贤路往东就是群贤楼群；一整堵粗凿花岗岩大门墙，门楣上是金色的校名。', '厦门大学西校门', 260],
    ['嘉庚楼群 · 颂恩楼', '厦大 · 南普陀', 252, 307, '芙蓉湖北岸的一组楼，中间的主楼颂恩楼是厦大校园里最高的楼，两侧是红砖角楼的嘉庚楼。', null, 480],
    ['芙蓉湖', '厦大 · 南普陀', 386, 413, '厦大校园中心的湖，环湖是步道和草坪，北岸正对嘉庚楼群。', null, 420],
    ['南普陀寺', '厦大 · 南普陀', 182, -46, '五老峰下的闽南佛寺，紧挨着厦门大学。', null, 360],
    ['演武大桥', '厦大 · 南普陀', -331, 879, '贴着海面修的滨海高架桥，连着厦大一带和鹭江道，桥下就是海。', '演武大桥', 520],
    ['华侨博物院', '厦大 · 南普陀', -472, -161, '陈嘉庚倡办的博物馆，展示华侨出洋谋生、回乡建设的历史。', null, 300],
    ['世茂海峡大厦', '海边 · 环岛路', W.towers ? W.towers.x : -638, W.towers ? W.towers.z : 514, '演武大桥边的一对帆形双子塔，高约 300 米，是厦门海边天际线上最显眼的地标。', '世茂广场', 900],
    ['双子塔灯光秀观景点', '海边 · 环岛路', 300, 748, '厦大上弦场，从这里看世茂海峡大厦两座塔左右并排。楼体灯光秀每晚（游戏时间）17:20—22:00 开播：「厦门」大字、白鹭、琴键、白海豚、花砖三角梅、烟花，两座塔拼成一幅画。画面切到「夜晚」也会播。', '双子塔灯光秀观景点', 1100],   // UI设计：大屏第二轮
    ['白城沙滩', '海边 · 环岛路', 976, 1074, '厦大白城校门外的海滩，环岛路从这里沿着海岸往东延伸。', null, 380],
    ['胡里山炮台', '海边 · 环岛路', 1170, 1310, '清末修建的海防炮台，伸进海里的岬角上还保存着当年的大炮。', '胡里山', 360],
    ['珍珠湾', '海边 · 环岛路', 2300, 1450, '环岛路边一段弯弯的沙滩海湾，路和海之间是一条沙带。', null, 520],
    ['曾厝垵', '海边 · 环岛路', 3065, 1680, '环岛路边的老渔村，现在巷子里满是民宿、小吃和小店。', '曾厝垵', 420],
    ['会展中心', '海边 · 环岛路', 9005, -3060, '岛东南海边的国际会议展览中心，正对着大海。', '会展中心', 700],
    ['海峡大剧院', '海边 · 环岛路', 9285, -3136, '会展中心旁的大剧院：四周一圈白色细长柱廊，顶上一片四角上翘的大屋盖，夜里檐口亮成金色。', '海峡大剧院', 600],
    ['筼筜湖', '城区', 906, -4620, '本岛中心的内湖，原来是一片海湾，筑堤之后成了城市湖泊，湖边是步道和公园。', '筼筜湖', 1400],
    ['白鹭洲公园', '城区', 266, -3977, '筼筜湖中间的岛式公园，有草坪、广场和喷泉；湖边礁石上是汉白玉的白鹭女神像。', '白鹭洲公园', 600],
    ['筼筜书院', '城区', 243, -4232, '筼筜湖边的闽南式书院：白墙灰瓦、燕尾脊，红砖天井，前檐一排深色木柱。', '筼筜书院', 260],
    ['厦门站', '城区', 2102, -3059, '本岛的火车站，站前是交通枢纽。', '厦门站', 520],
    ['凯宾斯基大酒店', '城区', 567, -3569, '筼筜湖边的蓝色玻璃塔楼，像一片竖起来的帆，下面是米黄色的欧式裙楼。', '凯宾斯基大酒店', 600],
    ['佰翔澜悦酒店', '城区', 1717, -5689, '仙岳路边的翔业大厦，2026 年 3 月起是佰翔澜悦酒店：几块玻璃体切削、扭转，像折纸一样上宽下窄斜着往上长，楼顶往上翘，外号「纸飞机」。', '佰翔澜悦酒店', 550],   // 地编 2026-12-03：用户定改名（原威斯汀，2025 年和万豪解约，2026-03-20 改名开业）
    ['东渡邮轮中心', '城区', -1968.1, -4674.5, '从正门进候船厅，值机、安检后去南头登船。也可以在北侧码头乘观景电梯，上廊桥看邮轮。', '东渡邮轮中心', 650],
    ['园林植物园', '城区', 1116, -952, '万石山上的植物园，山谷里是湖、温室和各种植物专类园。', '园林植物园', 700],
  ];
  const CATS = ['鼓浪屿', '老城 · 鹭江', '厦大 · 南普陀', '海边 · 环岛路', '城区'];   // 有地铁时后面再加「地铁 1 号线」
  const ART = n => '../assets/ui/img/' + n + '.png';
  const CIMG = {'鼓浪屿': 'cat_gly', '老城 · 鹭江': 'cat_lc', '厦大 · 南普陀': 'cat_xd', '海边 · 环岛路': 'newday', '城区': 'cat_lc'}, SIMG = {'日光岩': 'spot_rgy'};
  // 景点 → 附近能进的大门（U6）：A 塔电梯这种在室内的，换成它要先进的那个门；600 米内最近的一个
  const doorOf = o => {
    if(o.daySite)return null;
    if(o.outing){
      const d=o.outing;
      return {name:d.via,door:[d.x,d.z],hint:d.hint,r:5};
    }
    let best = null, bd = 600; for (const e0 of ENTRANCES) {if (o.doorPre && !e0.id.startsWith(o.doorPre)) continue;const e = e0.kind === 'lift' ? ENTRANCES.find(q => q.id === e0.via) || e0 : e0; const d = Math.hypot(e.door[0] - o.x, e.door[1] - o.z); if (d < bd) {bd = d; best = e;}} return best;};
  // 地编 2026-12-03（用户：「我传送到大门就是刚好要到大门那，不用再走那么远」）：传送落点 = 入口大门正前方 3 米（挡着就试 2、4、5 米，再不行用登记的 stand），脸朝门
  //   门的朝外方向：stand → 门的反方向（stand 就站在门外正对大门）；stand 和门重合的（上船点）用 yaw 反推。R：离目标多远以内的门才算它的门
  const doorFront = (e, back = [3, 2, 4, 5]) => {const [dx0, dz0] = e.door, sx = e.stand ? e.stand[0] - dx0 : 0, sz = e.stand ? e.stand[1] - dz0 : 0, L = Math.hypot(sx, sz);
    const [ox, oz] = L > .5 ? [sx / L, sz / L] : e.yaw != null ? [-Math.sin(e.yaw), -Math.cos(e.yaw)] : [0, 1];
    for (const b of back) {const x = dx0 + ox * b, z = dz0 + oz * b; if (!(ctx.blocked && ctx.blocked(x, z, ctx.ground(x, z) + .1))) return {x, z, yaw: Math.atan2(dx0 - x, dz0 - z), e, back: b};}
    return e.stand ? {x: e.stand[0], z: e.stand[1], yaw: Math.atan2(dx0 - e.stand[0], dz0 - e.stand[1]), e, back: L} : null;};
  ctx.doorFront = (x, z, {R = 250, pre = null, noMetro = false} = {}) => {let best = null, bd = R; for (const e0 of ENTRANCES) {if (e0.built === false || (pre && !e0.id.startsWith(pre)) || (noMetro && e0.id.startsWith('metro_'))) continue; const e = e0.kind === 'lift' ? ENTRANCES.find(q => q.id === e0.via) || e0 : e0; const d = Math.hypot(e.door[0] - x, e.door[1] - z); if (d < bd) {bd = d; best = e;}} return best ? doorFront(best) : null;};
  // 导览景点的落点：这个景点自己的门（地铁站只找本站的口 doorPre；其它找离景点中心或传送点 250 米内最近的门），没有门的照旧落在传送点
  //   不是地铁站的：门要在 40 米内，或者门名里有景点名的前两个字（世茂、厦门站、钢琴码头…）——不然会把「前日本领事馆」落到 200 米外的钢琴码头
  const landOf = o => {const s = o.sp ? spot(o.sp) : null, x = s ? s.x : o.x, z = s ? s.z : o.z;
    if (o.landing) return o.landing;
    if (o.doorPre) return ctx.doorFront(x, z, {R: 600, pre: o.doorPre});
    {const own = ENTRANCES.find(e => e.kind === 'gate' && e.name.startsWith(o.n + ' · ')); if (own) return doorFront(own);}   // 地编 2026-12-03：entrances.js 里登记了这个景点自己的大门 / 主入口（kind: gate）
    const f = ctx.doorFront(x, z, {R: 250, noMetro: true}); if (!f) return null;   // 景点不落到地铁口（中山公园原来会落到中山公园站 3A 号口）
    const d = Math.hypot(f.e.door[0] - x, f.e.door[1] - z), key = o.n.replace(/^厦门/, '').slice(0, 2);
    return d <= 40 || f.e.name.includes(key) ? f : null;};
  ctx.guideLand = landOf;
  // 地编 2026-12-03：威斯汀改名佰翔澜悦酒店——印章、任务、打卡记录是按景点名存的，旧存档里的「威斯汀酒店」改记到新名下，章不丢（game.js 读存档在这之后）
  try {for (const k of ['xm.stamps', 'xm.tasks', 'xm.log']) {const v = localStorage.getItem(k); if (v && v.includes('威斯汀酒店')) localStorage.setItem(k, v.split('威斯汀酒店').join('佰翔澜悦酒店'));}} catch (e) {}
  const stamped = () => (ctx.game && ctx.game.S && ctx.game.S.stamps) || {};
  const CC = {'鼓浪屿': '#c8553d', '老城 · 鹭江': '#b07a2a', '厦大 · 南普陀': '#2f7a55', '海边 · 环岛路': '#2f6f9f', '城区': '#6a5a9a'};
  // 有模型摆放数据的地标，用模型的真实中心
  const LM = W.lmk || {};
  for (const r of RAW) {if (r[0] === '厦门站' && LM.station) {r[2] = LM.station.c[0]; r[3] = LM.station.c[1];}}
  const IT = RAW.map(([n, cat, x, z, d, sp, dist], k) => ({k, no: String(k + 1).padStart(2, '0'), n, cat, x, z, d, sp, dist}));
  // 地铁 1 号线（玩法设计 · 地铁第二部分）：8 个站做导航目的地（不算印章 nostamp，「带我去大门」只找这一站的出入口）；跨海段到集美学村是一个要坐车才盖的印章（manual）
  if (ctx.metro) {const MS = ctx.metro.stations, add = o => IT.push(Object.assign({k: IT.length, no: String(IT.length + 1).padStart(2, '0'), cat: '地铁 1 号线', sp: null, dist: 320}, o));
    ctx.metro.publicStations.forEach(st => add({station:st,cat:'地铁 '+st.no+' 号线',n: st.name.endsWith('站')?st.name:st.name + '站', x: st.x, z: st.z, nostamp: true, doorPre: 'metro_' + st.id + '_',
      d: `厦门地铁 ${st.connections.join(" / ")} 号线（${st.en}），${st.ENTS.length} 个出入口（${st.ENTS.map(e => e.ref).join('、')} 号口）。顺着楼梯下到站厅，闸机前按 F 刷码进站，再下到站台等车。`}));
    const L = MS.find(st=>st.name==="火炬园")||MS[7]; add({n: '地铁跨海 · 集美学村', x: L.x, z: L.z, manual: true, doorPre: 'metro_' + L.id + '_', d: '乘 1 号线往岩内，经高崎后驶上跨海桥。到达集美学村可以下车，也可以继续前往厦门北站。'});
    for(const l of ctx.metro.lines){const name='地铁 '+l.no+' 号线'; CATS.push(name); CC[name]=l.color;}}
  // 地编：白鹭洲音乐喷泉（fountain.js）——看满一首曲子才盖章（manual，fountain.js 调 game.stampAt）
  if (ctx.fountain) {const [x, z] = ctx.fountain.view; IT.push({k: IT.length, no: String(IT.length + 1).padStart(2, '0'), n: '白鹭洲音乐喷泉', cat: '城区', x, z, sp: '白鹭洲音乐喷泉', dist: 420, manual: true,
    d: '白鹭洲西园的钥匙孔形水池，110 个喷头、池底彩色水下灯，中心水柱最高 40 米。每晚（游戏时间）20:00 开演，一场三首曲子约 9 分钟：直线排浪、扇形、旋转、水拱、欢乐花篮、高喷，跟着音乐节拍跳；画面切到「夜晚」时走到跟前也会开演。在池边看满一首曲子盖章。'});}
  // 玩法设计 12-03：坐邮轮「鼓浪屿号」绕鼓浪屿一整趟才盖章（manual，cruise_ride.js 靠港时调 game.stampAt）；单独一个片区「海上」，只有这一个章，集齐 +¥100
  if (LM.cruise && LM.cruise.c) {const [x, z] = LM.cruise.c; IT.push({k: IT.length, no: String(IT.length + 1).padStart(2, '0'), n: '邮轮 · 环鼓浪屿', cat: '海上', x, z, sp: '东渡邮轮中心', dist: 420, manual: true,
    d: '东渡邮轮中心值机柜台买船票（环鼓浪屿海上观光 ¥128：10:00 / 14:00 / 16:30；鹭江夜游 ¥168：19:30 / 21:00），过安检从登船口上「鼓浪屿号」。船绕鼓浪屿开一圈，经过海沧大桥、日光岩、菽庄花园、皓月园、鹭江，每到一处停下来广播讲解。坐完一整趟、回到东渡码头盖章。'});
    CATS.push('海上'); CC['海上'] = '#1f6fb2';}

  // 定位点只用于导览，不改变已有城区集章总数。
  IT.push({k:IT.length,no:'浪',n:'风浪冒险乐园',cat:'城区',x:6309,z:-7908,dist:214,nostamp:true,landing:spot('风浪冒险乐园'),d:'枋湖的彩虹双塔和飞艇，入夜有烟花。到各区门架按 F 参加真人 CS、水上闯关、跑酷、攀岩和飞行计时赛。手机里还可以试驾。'});
  if(!/[?&](oldcivic|notyzx)\b/.test(location.search)) IT.push({k:IT.length,no:'体',n:'厦门市体育中心',cat:'城区',x:1380.6,z:-5082.7,dist:366,nostamp:true,landing:{x:1414,z:-4969,yaw:-2.854},d:'从南侧马拉松门进入田径场，穿过跑道到足球场。东边是综合健身馆，西侧广场晚上可以跳舞。'});
  // 地编 12-23 第四轮：三座新商场（中华城上面已有）。landing = v2/entrances.js 的 gate_* 落脚点
  IT.push({k:IT.length,no:'磐',n:'磐基中心',cat:'城区',x:2585,z:-4666,dist:260,nostamp:true,landing:{x:2577.3,z:-4622.4,yaw:2.967},d:'莲岳路边的名品商场，楼上是磐基希尔顿酒店。正门进去到 B1 下沉花园，地库口在楼西侧。'});
  IT.push({k:IT.length,no:'宝',n:'宝龙一城',cat:'城区',x:7953,z:-5034,dist:320,nostamp:true,landing:{x:7960.7,z:-4985.3,yaw:-2.984},d:'金山路和吕岭路口的商场，地铁岭兜站就在旁边，裙楼上立着两座玻璃塔楼。南门外是水幕广场，晚上水幕和喷泉亮灯。'});
  IT.push({k:IT.length,no:'万',n:'湖里万达广场',cat:'城区',x:8370.7,z:-7099.1,dist:340,nostamp:true,landing:{x:8318.1,z:-7254.8,yaw:0.374},d:'仙岳路边的万达广场：北门前是广场和大屏，西门对着万达西站，南门出去是金街和闽南石牌坊。'});
  if(ctx.civic) IT.push({k:IT.length,no:'文',n:'厦门文化艺术中心',cat:'城区',x:1422,z:-5496,dist:490,nostamp:true,landing:{x:1552,z:-5533,yaw:-1.294},d:'体育路 95 号，沿东西向白色连廊散步，看看图书馆、博物馆、文化馆与科技馆。馆内暂未开放。'});
  if(!new URLSearchParams(location.search).has('oldbeach'))IT.push({k:IT.length,no:'椰',n:'椰风寨',cat:'海边 · 环岛路',x:7503,z:-796,dist:225,nostamp:true,landing:{x:7503,z:-796,yaw:.802-Math.PI},d:'沿海滩散步，在潮汐咖啡点一份椰香拿铁。在咖啡厅旁借电动车或沙滩摩托，沿木栈桥走到尽头按 F 登艇。'});
  for(const [no,n,x,z,d] of [
    ['阅','厦大 · 图书馆',190,234,'从南门走进地方文献阅览室，在桌边按 F 自习。'],
    ['食','厦大 · 南光餐厅',481.36,601.84,'进门沿中央过道到窗口打饭。'],
    ['宿','厦大 · 芙蓉二宿舍',534.57,414.42,'四人间的 4 号床可以午睡，桌前可以自习。'],
    ['课','厦大 · 嘉庚三教室',182,385.69,'进入阶梯教室，走到座位边上课。']
  ]){
    const doorway=ctx.xmuRooms?.DOORS.find(a=>Math.hypot(x-a.x,z-a.z)<5);
    const [px,pz]=doorway?doorway.out(0,-3.2):[x,z];
    IT.push({k:IT.length,no,n,x:px,z:pz,d,cat:'厦大 · 南普陀',dist:160,nostamp:true,
      landing:{x:px,z:pz,yaw:Math.PI+(doorway?.a||0)}});
  }
  for(const s of ctx.atlas?.sites||[])if(!s.exterior)IT.push({k:IT.length,no:s.tag,n:s.title,cat:s.cat||'城区',x:s.x,z:s.z,dist:160,nostamp:true,landing:s.land,d:s.desc});
  for(const [n,id] of [['园林植物园','wan'],['白鹭洲公园','egret']]){
    const o=IT.find(a=>a.n===n),s=ctx.atlas?.sites.find(a=>a.id===id);
    if(o&&s){o.landing=s.land;o.x=s.x;o.z=s.z;o.d+=' '+s.desc;}
  }
  const destinations=ctx.outings.choices.map(outing=>{
    const {id,name:n,x,z,landing,info:d,tag:no}=outing;
    // 复用一中原条目，位置和步行入口保持一致。三园专线独立于集章任务。
    let item=IT.find(it=>it.n===n);
    if(!item){item={k:IT.length,cat:'城区',nostamp:true};IT.push(item);}
    return Object.assign(item,{outing,n,no,x,z,landing,d,dist:id==='school'?165:225});
  });
  const days=makeCityDays(ctx);
  CATS.splice(1,0,'城市活动'); CC['城市活动']='#087768';
  for(const s of days.sites)IT.push({k:IT.length,no:s.no,n:s.title,cat:'城市活动',x:s.x,z:s.z,
    d:s.tip+' 到达后按 F 开始，Esc 退出。',dist:120,nostamp:true,landing:s.landing,daySite:s});
  const cardFor=o=>{
    const tile=o.outing?.art||SPOT_ART[o.n];
    return guideArt(o)||(tile&&spotPic(tile))||ART(SIMG[o.n]||CIMG[o.cat]||'newday')
  };
  const lookup=new Map(IT.map(o=>[o.n,o]));
  ctx.guidePic=n=>{const o=lookup.get(n)||lookup.get(n+'站');return o?cardFor(o):null};
  // ---------------- 样式 ----------------
  const st = document.createElement('style');
  st.textContent = `
#guide{position:fixed;left:16px;top:96px;bottom:76px;width:286px;z-index:7;display:flex;flex-direction:column;background:rgba(250,248,242,.94);color:#2b2a26;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.25);overflow:hidden;transition:transform .3s,opacity .3s}
#guide.off{transform:translateX(-110%);opacity:0;pointer-events:none}
#guide .hd{padding:14px 16px 10px;border-bottom:1px solid rgba(0,0,0,.07)}
#guide .hd .t{font-size:18px;font-weight:700;letter-spacing:.04em;color:#223}
#guide .hd .s{font-size:12px;color:#8a857a;margin-top:2px}
#guide .hd .x{position:absolute;right:12px;top:12px;border:0;background:none;font-size:16px;color:#999;cursor:pointer}
#guide input{margin-top:10px;width:100%;height:34px;border:1px solid rgba(0,0,0,.1);border-radius:8px;padding:0 10px;font:inherit;font-size:13px;background:#fff;color:#222;outline:none}
#guide .ls{flex:1;overflow-y:auto;padding:6px 8px 12px}
#guide .cat{font-size:11px;color:#8a857a;letter-spacing:.12em;margin:12px 8px 4px;display:flex;align-items:center;gap:6px}
#guide .cat i{width:7px;height:7px;border-radius:50%;display:inline-block}
#guide .it{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;font-size:14px}
#guide .ls .it{gap:6px!important;line-height:1.26;padding:5px 7px!important}
#guide .ls .it b,#guide .ls .ar{flex:none}
#guide .guide-mini{width:40px;height:31px;object-fit:cover;border-radius:7px;flex:none;background:var(--ui-paper2)}
#guide .guide-mini+span{font-size:13px;min-width:0}
#guide .it:hover{background:rgba(0,0,0,.05)}
#guide .it.on{background:#e7efe9;color:#1f5a3e;font-weight:600}
#guide .it b{font-size:11px;color:#a29c8f;font-weight:600;width:18px}
#guide .it .ar{margin-left:auto;color:#bbb;font-size:12px}
#gcard{position:fixed;right:16px;top:260px;width:300px;z-index:7;background:rgba(250,248,242,.96);color:#2b2a26;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.28);padding:16px 18px;display:none}
#gcard .no{font-size:26px;font-weight:800;color:#b9a46a;font-family:Georgia,serif;margin-right:8px}
#gcard .nm{font-size:20px;font-weight:700;color:#1f2a24}
#gcard .cg{display:inline-block;margin:6px 0 10px;font-size:11px;padding:2px 8px;border-radius:10px;color:#fff}
#gcard .ex{margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(47,107,79,.07);font-size:12px;line-height:1.6;color:#3d4a42}
#gcard .ex i{display:block;font-style:normal}
#gcard .ex em{display:block;margin-top:4px;font-style:normal;color:#8a6a2a}
#gcard .ds{font-size:13px;line-height:1.75;color:#4a463e}
#gcard .bt{display:flex;gap:8px;margin-top:14px}
#gcard .bt button{flex:1;height:34px;border-radius:8px;border:1px solid rgba(0,0,0,.12);background:#fff;font:inherit;font-size:13px;color:#333;cursor:pointer}
#gcard .bt button.p{background:#2f6b4f;border-color:#2f6b4f;color:#fff}
#gcard .bt button:hover{filter:brightness(.96)}
#gcard .x{position:absolute;right:10px;top:8px;border:0;background:none;font-size:16px;color:#aaa;cursor:pointer}
#gpins{position:fixed;inset:0;z-index:4;pointer-events:none;overflow:hidden}
#gpins .pin{position:absolute;transform:translate(-50%,-100%);pointer-events:auto;cursor:pointer;display:flex;flex-direction:column;align-items:center;transition:opacity .2s}
#gpins .pin .tg{display:flex;align-items:center;gap:6px;background:rgba(255,255,255,.95);color:#2b2a26;border-radius:6px;padding:3px 8px 3px 4px;font-size:12px;font-weight:600;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25)}
#gpins .pin .tg i{font-style:normal;font-size:10px;color:#fff;border-radius:4px;padding:1px 4px}
#gpins .pin .st{width:2px;height:22px;background:rgba(255,255,255,.9);box-shadow:0 0 3px rgba(0,0,0,.3)}
#gpins .pin .dt{width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.25)}
#gpins .pin.on .tg{background:#2f6b4f;color:#fff}
@media (max-width:900px){#guide{width:240px}#gcard{width:260px;top:180px}}
@media (max-width:700px){#gcard{left:16px;right:16px;width:auto;top:auto;bottom:80px}}`;
  document.head.appendChild(st);

  // ---------------- 左边面板 ----------------
  const pan = document.createElement('div');
  pan.id = 'guide';
  pan.innerHTML = `<div class="hd" style="position:relative"><div class="t">厦门 · 山海之间</div><div class="s">${IT.filter(o => !o.nostamp).length} 个景点</div><button class="x" title="收起（G）">✕</button><input placeholder="搜索景点" spellcheck="false"></div><div class="ls"></div>`;
  shortcuts(pan.querySelector('.hd'),ctx.outings.choices,o=>select(destinations.find(d=>d.outing===o)));
  document.body.appendChild(pan);
  const ls = pan.querySelector('.ls'), inp = pan.querySelector('input');
  const rows = [];
  function list(q = '') {
    ls.innerHTML = ''; rows.length = 0; const stp = stamped();
    for (const c of CATS) {
      const its = IT.filter(o => o.cat === c && (!q || o.n.includes(q) || o.d.includes(q) || o.outing && matches(o.outing,q)));
      if (!its.length) continue;
      const h = document.createElement('div'); h.className = 'cat'; const all = IT.filter(o => o.cat === c && !o.nostamp); h.innerHTML = `${guideGroup(c)}<span>${c}</span><em>${all.filter(o => stp[o.n]).length} / ${all.length}</em>`; if(!all.length)h.querySelector('em').textContent=its.length+(c.startsWith('地铁')?' 站':' 项');ls.appendChild(h);
      for (const o of its) {
        const r = document.createElement('div'); r.className = 'it' + (cur === o ? ' on' : '') + (stp[o.n] ? ' got' : ''); r.innerHTML = `<b>${o.no}</b><img loading="lazy" class="guide-mini" alt="" src="${cardFor(o)}"><span></span><span class="ar"></span>`; r.querySelector('span').textContent = o.n;
        r.addEventListener('click', () => select(o)); ls.appendChild(r); rows.push([o, r]);
      }
    }
  }
  inp.addEventListener('input', () => list(inp.value.trim()));
  inp.addEventListener('keydown', e => e.stopPropagation());
  inp.addEventListener('keyup', e => e.stopPropagation());
  pan.querySelector('.x').addEventListener('click', () => toggle(false));

  // ---------------- 右边卡片 ----------------
  const card = document.createElement('div');
  card.id = 'gcard';
  card.innerHTML = `<button class="x">✕</button><img class="pic" alt=""><div><span class="no"></span><span class="nm"></span></div><span class="cg"></span><div class="ds"></div><div class="ex"></div>
    <div class="bt"><button class="door" data-a="door">带我去大门</button><button class="p" data-a="walk">步行进入</button><button data-a="drive">开车前往</button><button data-a="next">下一个 ›</button></div>`;
  document.body.appendChild(card);
  card.querySelector('.x').addEventListener('click', () => {card.style.display = 'none'; cur = null; mark();});
  card.querySelectorAll('.bt button').forEach(b => b.addEventListener('click', () => {
    if (!cur) return;
    if(cur.daySite&&b.dataset.a==='walk'){
      const f=cur.landing;api.walkAt(f.x,f.z,f.yaw);
      card.style.display='none';toggle(false);return;
    }
    if(cur.outing&&b.dataset.a==='walk'){
      if(ctx.outings.enter(cur.outing)){
        card.style.display='none';toggle(false);
      }
      return;
    }
    const s = cur.sp ? spot(cur.sp) : null, x = s ? s.x : cur.x, z = s ? s.z : cur.z;
    if (b.dataset.a === 'door') {const e = doorOf(cur); if (e && ctx.quests && ctx.quests.navTo) {ctx.quests.navTo({x: e.door[0], z: e.door[1], n: e.name, d: e.hint, r: e.r || 8}); card.style.display = 'none'; ctx.toast && ctx.toast('开始带路：' + e.name, ctx.getMode && ctx.getMode() === 'fly' ? '按 2 步行或 3 开车，跟着顶部箭头和光柱走' : '跟着顶部箭头和光柱走');} return;}
    if (b.dataset.a === 'walk') {const f = landOf(cur); if (f) api.walkAt(f.x, f.z, f.yaw); else api.walkAt(x, z, s ? s.yaw : 0); card.style.display = 'none';}   // 地编：有大门的落在门前
    else if (b.dataset.a === 'drive') {api.drive(x, z); card.style.display = 'none';}
    else next();
  }));

  // ---------------- 地标标签 ----------------
  const pinsEl = document.createElement('div');
  pinsEl.id = 'gpins';
  document.body.appendChild(pinsEl);
  const PINS = IT.map(o => {
    const e = document.createElement('div'); e.className = 'pin';
    e.innerHTML = `<div class="tg"><i style="background:${CC[o.cat]}">${o.no}</i><span></span></div><div class="st"></div><div class="dt"></div>`;
    e.querySelector('span').textContent = o.n;
    e.addEventListener('click', ev => {ev.stopPropagation(); select(o);});
    pinsEl.appendChild(e);
    return {o,e,y:null,half:Math.ceil(28+6.3*o.n.length)};
  });

  let cur = null, open = false;   // UI设计 2026-12-01：进游戏默认收起，只在点「导览」或按 G 时打开（新老玩家都不自动弹）
  pan.classList.toggle('off', !open);
  const help = document.getElementById('help');
  if (help) help.style.display = open ? 'none' : '';
  function mark() {for (const [o, r] of rows) r.classList.toggle('on', o === cur); for (const p of PINS) p.e.classList.toggle('on', p.o === cur);}
  function select(o, fly = true) {
    cur = o;
    card.querySelector('.no').textContent = o.no; card.querySelector('.nm').textContent = o.n; card.querySelector('.ds').textContent = o.d;
    {const m = ctx.content && ctx.content.guideMore ? ctx.content.guideMore(o.n) : null, ex = card.querySelector('.ex'), es = s => String(s).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'})[c]);   // 外包文案第二批：看点 3 条 + 小贴士
      ex.innerHTML = m ? (m.see || []).map(s => `<i>· ${es(s)}</i>`).join('') + (m.tip ? `<em>💡 ${es(m.tip)}</em>` : '') : ''; ex.style.display = m ? '' : 'none';}
    const cg = card.querySelector('.cg'); cg.textContent = o.cat; cg.style.background = CC[o.cat];
    card.classList.toggle('trip',!!o.outing);
    card.querySelector('[data-a="walk"]').textContent=o.outing?ctx.outings.action(o.outing):o.daySite?'前往体验':'步行进入';
    card.querySelector('[data-a="drive"]').textContent=o.outing?.id==='park'?'开车去车站':'开车前往';
    card.querySelector('.pic').src = cardFor(o);
    const de = doorOf(o), db = card.querySelector('[data-a="door"]'); db.style.display = de && !(o.outing && (ctx.firstSchool?.active||ctx.parks?.active())) ? '' : 'none'; db.title = de ? de.name : '';
    db.textContent=o.outing?'导航到'+o.outing.via:'带我去大门';
    card.style.display = 'block';
    mark();
    if (fly && !(o.outing && (ctx.firstSchool?.active||ctx.parks?.active()))) api.flyTo(o.x, o.z, o.dist || 360, 36, 20);
  }
  function next() {select(IT[cur ? (cur.k + 1) % IT.length : 0]);}
  function toggle(v) {
    open = v === undefined ? !open : v;
    pan.classList.toggle('off', !open);
    if (help) help.style.display = open ? 'none' : '';
    if (open) {inp.blur(); list(inp.value.trim());}                 // 重新列一遍：打卡进度会变
  }
  list();

  const v = new THREE.Vector3();
  return {
    items: IT, select, next, toggle,
    update(dt, mode, hgt) {
      const cam = api.camera, show = mode === 'fly' && hgt > 70;
      pinsEl.style.display = show ? '' : 'none';
      if (!show) return;
      const W_ = innerWidth, H_ = innerHeight, cp = cam.position;
      // 选中的地点优先。使用估算宽度，避免逐帧强制浏览器排版。
      const candidates=[],placed=[];
      const maxPins=W_<660?7:W_<1130?15:26;
      const left=open&&W_>=680?292:0,right=W_>=900?238:0;
      for (const p of PINS) {
        if (p.y === null) p.y = Math.max(0, ground(p.o.x, p.o.z)) + 28;
        v.set(p.o.x, p.y, p.o.z);
        const d = v.distanceTo(cp);
        v.project(cam);
        const vis = v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1 && d < Math.max(2500, hgt * 4.5);
        p.sx=(v.x+1)*.5*W_;p.sy=(1-v.y)*.5*H_;p.d=d;
        if(!vis||v.z< -1||p.sx<p.half||p.sx>W_-p.half||p.sy<57||p.sy>H_-73||
          (p.o!==cur&&(p.sx-p.half<left||(p.sx+p.half>W_-right&&p.sy<555)))){
          p.e.style.display='none';continue;
        }
        p.rank=p.o===cur?-1:d+(p.o.nostamp?24:0)-(p.active?42:0);
        candidates.push(p);
      }
      candidates.sort((a,b)=>a.rank-b.rank);
      for(const p of candidates){
        p.active=placed.length<maxPins&&!placed.some(t=>Math.abs(t.sx-p.sx)<t.half+p.half+4&&Math.abs(t.sy-p.sy)<56);
        if(!p.active){p.e.style.display='none';continue;}
        placed.push(p);
        const d=p.d;
        p.e.style.display='';
        p.e.style.left=Math.round(p.sx)+'px';p.e.style.top=Math.round(p.sy)+'px';
        p.e.style.zIndex = String(10000 - Math.round(d / 10));
        p.e.style.opacity = String(p.o === cur ? 1 : Math.max(.45, Math.min(1, 1.6 - d / Math.max(2500, hgt * 4.5))));
      }
    },
  };
}
