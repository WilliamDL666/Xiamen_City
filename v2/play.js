import {appIcon,activityIcon} from './ui_icons.js?v=1012';
// ---------- 「去玩」：一张清单，点「带我去」直接传送到能玩的那个点（玩法设计 2026-12-04，总策划插队）----------
// 用户原话：「我的邮轮要在哪里上，我还是找不到，然后烤串游戏在哪我也不知道，这些能不能做好一点，或者我直接点小游戏按钮就能到那边玩」
// 入口：底栏「去玩」按钮（快捷键 Y）、手机主屏「去玩」App。清单按「出游 / 小游戏 / 打工 / 运动」分组，每行：图标、名字、一句说明、在哪、现在开没开、「带我去」。
// 带我去：
//   · 传送到能玩的那个点（值机柜台前、员工位黄圈前、座位 / 起点前），到了提示「按 F 开始」；
//   · 坐邮轮：到值机柜台前，之后地上光柱（任务指路）一路指到安检、南头登船口 GATE 1；
//   · 帝景苑里的（功夫茶、KTV、博饼、钢琴）没买房先问「花 ¥6000 买下帝景苑？」；
//   · 时间不对（夜市烤串 17:00 才开、邮轮下一班还早）：「等到开门（时间快进）」「先过去看看」；
//   · 开车、坐地铁、打工、正在玩别的时：先提示「先结束当前的事」。
// 界面先用简单样式（UI设计 待命），和打工 App 一个风格。对外：ctx.play = {open(), close(), list(), go(id)}。
// 设计依据：现有电脑版原生DOM菜单，暖色卡纸、现有图标和橙色操作钮；沿用原场地、角色和声音；小游戏练习计分由mini_games补齐。
import {makePlayHistory, recommendPlay, playBestText} from './play_history.js?v=1012';
import {makeMiniGames} from './mini_games.js?v=1012';
import {MINI_RULES} from './mini_results.js?v=1012';
import {makeHeliTour} from './heli_tour.js?v=1012';
export function makePlay(ctx) {
  makeHeliTour(ctx,()=>busy());
  const history = makePlayHistory(ctx);
  makeMiniGames(ctx);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const G = () => ctx.game, clock = () => (G() && G().clock ? G().clock() : 0), mday = () => ((clock() % 1440) + 1440) % 1440;
  const hm = m => String(Math.floor(((m % 1440) + 1440) % 1440 / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  const spot = re => (ctx.spots || []).find(s => re.test(s.name));
  const owned = id => {const H = ctx.homes; try {return !!(H && H.state && H.state().owned.includes(id));} catch (e) {return false;}};
  const open_ = (a, b) => {const m = mday(); return a <= b ? m >= a && m < b : m >= a || m < b;};
  const until = a => ((a - mday()) % 1440 + 1440) % 1440;

  // ---- 每样玩法：怎么找到那个点（resolve → {x, z, y?, yaw}）、现在开没开（state → {open, txt, wait 分钟, wake 快进到的时刻}）----
  // 帝景苑里的点：penthouse.js / penthouse_up.js 的互动（局部坐标，lv 1 是二楼）
  const PH = id => () => {const ph = ctx.penthouse; if (!ph || !ph.IA) return null; const o = ph.IA.find(q => q.id === id); if (!o) return null; const [x, z] = ph.L2W(o.x, o.z), y = ph.Yf + (o.lv ? (ph.UP && ph.UP.U) || 0 : 0);
    const [cx, cz] = ph.L2W(0, -2); return {x, z, y, yaw: Math.atan2(cx - x, cz - z)};};
  // 商场（世茂 Emall）里的点：mall_more.js 的互动（商场局部坐标，k 是第几层）
  const MALL = re => () => {const M = ctx.mallMore; if (!M || !M.IA || !M.MALL) return null; const o = M.IA.find(q => {try {return re.test(q.label()[0]);} catch (e) {return false;}}); if (!o) return null;
    const [x, z] = M.MALL.toW(o.x, o.z); return {x, z, y: M.MALL.Y0 + M.MALL.LV[o.k], yaw: 0};};
  // 双子塔 A 塔里的点：tower.js 的互动（f 是楼层）
  const TOWER = (fk, re) => () => {const T = ctx.towerA; if (!T || !T.IA) return null; const o = T.IA.find(q => q.f && q.f.k === fk && (!re || (() => {try {return re.test(q.label()[0]);} catch (e) {return false;}})())); if (!o) return null;
    const w = T.L2W(o.x, o.z), [x, z] = Array.isArray(w) ? w : [w.x, w.z]; return {x, z, y: o.f.y, yaw: 0};};
  const SPOT = re => () => {const s = spot(re); return s ? {x: s.x, z: s.z, yaw: s.yaw || 0} : null;};
  const jobState = id => () => {const W = ctx.work, o = W && W.jobs && W.jobs().find(j => j.id === id); if (!o) return {open: false, txt: '还没开张'}; return o.open ? {open: true, txt: `营业中 · ${hm(o.hours[0])}–${hm(o.hours[1])}`} : {open: false, txt: `${hm(o.hours[0])} 开门`, wake: o.hours[0]};};
  const jobSpot = id => () => {const W = ctx.work, j = W && W.JOBS && W.JOBS.find(q => q.id === id); if (!j) return null; const s = (ctx.spots || []).find(q => q.name === j.shop + ' · ' + j.title); if (!s) return null;
    const at = (W.state().pos || {})[id] || j.st0; return {x: s.x, z: s.z, y: at && at.y != null ? at.y : undefined, yaw: s.yaw};};
  const icHTML=a=>activityIcon(a.id,a.ic);
  const ACTS = [
    // 出游
    {cat:'出游',id:'heli',ic:'直升机',n:'直升机环岛游',d:'¥680 · 约2分半 · 鼓浪屿、双子塔、演武大桥、环岛路',where:'会展海岸 · 游戏观光停机坪',resolve:()=>ctx.heliTour?.entry(),state:()=>{const h=ctx.heliTour,m=mday();return {open:!!h?.ready()&&m>=480&&m<1200,txt:h?.ready()?'08:00–20:00 · 到票牌前按 F':'停机坪准备中',wake:480};}},
    // 坐邮轮：站到值机柜台前、往旁边让开 1.6 米（柜台正前面排着队）
    {cat: '出游', id: 'cruise', ic: '🛳️', n: '坐邮轮', d: '环鼓浪屿 ¥128 · 鹭江夜游 ¥168 · 金厦海域 ¥158', where: '东渡邮轮中心 · 值机柜台', cruise: true,
      resolve: () => {const T = ctx.cruiseTerm; if (!T || !T.IA) return SPOT(/东渡邮轮中心/)(); const st = cruiseStep(); const lab = (o, re) => {try {return re.test(o.label()[0]);} catch (e) {return false;}};
        if (st === 2) {const b = nearestGate(); if (b) {const [x, z] = T.toW(b.s - 1.2, b.t); return {x, z, y: T.g, yaw: Math.atan2(b.x - x, b.z - z)};}}   // 已经值机、过了安检：直接到最近的登船口前
        if (st === 1) {const o = T.IA.find(q => lab(q, /安检/)); if (o) {const [x, z] = T.toW(o.s - 2, o.t), [fx, fz] = T.toW(o.s, o.t); return {x, z, y: T.g, yaw: Math.atan2(fx - x, fz - z)};}}
        const ck = T.IA.find(q => lab(q, /船票|值机/)) || T.IA[1]; const [x, z] = T.toW(ck.s + 1.6, ck.t - 2), [fx, fz] = T.toW(ck.s, ck.t); return {x, z, y: T.g, yaw: Math.atan2(fx - x, fz - z)};},
      state: () => ({open: true, txt: ctx.cruiseRide?.passText() || '全天可选班次 · 可候船或跳到开船'})},
    {cat: '出游', id: 'ferry', ic: '⛴️', n: '坐轮渡', d: '过鹭江去鼓浪屿（钢琴码头）', where: '轮渡码头', resolve: () => {const F = ctx._ferry; if (!F || !F.FST) return SPOT(/轮渡码头/)(); const [x, z] = F.FST[0].c; return {x, z, yaw: 0};}, state: () => ({open: true, txt: '05:45 首班 · 00:30 末班'})},
    {cat: '出游', id: 'cable', ic: '🚡', n: '坐索道', d: '钟鼓索道，坐缆车看海', where: '钟鼓索道下站', resolve: SPOT(/钟鼓索道/), state: () => ({open: true, txt: '随时能坐'})},
    {cat: '小游戏', id: 'cat_find', ic: '🐈', n: '找小橘', d: '鼓浪屿海天堂构门口晒太阳的橘猫 · 用猫粮喂 3 顿能领养', where: '鼓浪屿 · 海天堂构', hide: () => !!(ctx.pet && ctx.pet.adopted()),
      resolve: () => {const s = (ctx.spots || []).find(q => q.name === '鼓浪屿 · 橘猫小橘'); return s ? {x: s.x, z: s.z, yaw: s.yaw} : null;}},
    {cat: '小游戏', id: 'cat', ic: '🐱', n: '撸猫', d: '小橘在帝景苑 · 喂食、逗猫、摸摸', where: '帝景苑大平层', hide: () => !(ctx.pet && ctx.pet.adopted()),
      resolve: () => {const P = ctx.pet, c = P && P.adopted() && P.cat; return c ? {x: c.pos.x + 1.2, z: c.pos.z + 1.2, y: c.pos.y, yaw: 0} : null;}},
    ...[['fireworks', '🎆', '看烟花', 'seaworld', '海上世界或鹭江观赏台阶'], ['drones', '✨', '看无人机秀', 'lujiang', '鹭江边观赏台阶']].map(([k, ic, n, w, where]) => ({cat: '出游', id: 'show_' + k, ic, n, where,
      d: () => {const T = ctx.showtime, s = T && T.next(k); return s ? `${s.p.n} · ${T.whenText(s)}` : '节目单还没到';},
      resolve: () => {const V = ctx.showtime?.venueFor?.(k) || ctx.showtime?.venue(w); if (!V) return null; const s = V.seats[Math.floor(V.seats.length / 2)] || V.stand; return {x: s.x, z: s.z, y: s.y, yaw: V.face};},
      state: () => {const T = ctx.showtime, pl = T && T.playing(); if (pl && pl.kind === k) return {open: true, txt: '正在放 · ' + pl.n}; const s = T && T.next(k); if (!s) return {open: false, txt: '没排期'}; const now = ctx.game.clock(), t = s.d * 1440 + s.start;
        return now >= t - 60 ? {open: true, txt: now >= t ? '马上开始' : `${Math.ceil(t - now)} 分钟后开始`} : {open: false, txt: T.whenText(s), wake: s.d === Math.floor(now / 1440) ? s.start - 50 : undefined};}})),
    {cat: '出游', id: 'sea', ic: '🛥️', n: '海上体验', d: '游艇出海 · 海上摩托 · 帆船课 · 夜游小艇', where: '海上世界 · 游艇码头', resolve: () => {const A = ctx.places && ctx.places.seaworld && ctx.places.seaworld.marina; return A ? {x: A.pier.x, z: A.pier.z, yaw: A.pier.yaw} : null;},
      state: () => {const m = Math.floor(mday()); return m >= 540 && m < 1080 ? {open: true, txt: '游艇、摩托、帆船 · 18:00 前'} : m >= 1140 && m < 1380 ? {open: true, txt: '夜游小艇 · 23:00 前'} : {open: false, txt: '09:00 开', wake: 540};}},
    // 任务书 40 · P1 海边钓鱼：三处钓点，站过去按 F 开钓（fishing.js）
    {cat: '出游', id: 'fish_lujiang', ic: '🎣', n: '海边钓鱼 · 鹭江道', d: '轮渡码头护栏边 · 黄鳍鲷、黑鲷、鲈鱼、小黄鱼，稀有金鼓鱼', where: '鹭江道 · 轮渡码头', resolve: () => {const F = ctx.fishing, s = F && F.spots.find(q => q.id === 'lujiang'); return s ? {x: s.px, z: s.pz, yaw: s.yaw} : null;}},
    {cat: '出游', id: 'fish_yanwu', ic: '🎣', n: '海边钓鱼 · 演武大桥', d: '观景平台 · 黑鲷、鲈鱼、马鲛、石斑，夜里出带鱼、虎鱼', where: '演武大桥 · 观景平台', resolve: () => {const F = ctx.fishing, s = F && F.spots.find(q => q.id === 'yanwu'); return s ? {x: s.px, z: s.pz, yaw: s.yaw} : null;}},
    {cat: '出游', id: 'fish_seaworld', ic: '🎣', n: '海边钓鱼 · 海上世界', d: '码头栈桥 · 黄鳍鲷、马鲛、真鲷（稀有）', where: '海上世界 · 码头栈桥', resolve: () => {const F = ctx.fishing, s = F && F.spots.find(q => q.id === 'seaworld'); return s ? {x: s.px, z: s.pz, yaw: s.yaw} : null;}},
    {cat: '出游', id: 'flight', ic: '✈️', n: '坐飞机', d: '高崎机场观光航班 ¥480 · 绕厦门岛一圈', where: '高崎机场 · 值机柜台', resolve: () => {const A = ctx.places && ctx.places.airport, c = A && A.checkin && A.checkin[0]; return c ? {x: c.x, z: c.z, y: c.y, yaw: c.yaw} : null;},
      state: () => {const m = Math.floor(mday()); return m >= 360 && m < 1320 ? {open: true, txt: '值机中 · 06:00–22:00'} : {open: false, txt: '06:00 开始值机', wake: 360};}},
    {cat: '出游', id: 'ferris', ic: '🎡', n: '坐摩天轮', d: '海上世界 · 一圈约 2 分钟 · 白天 ¥60 / 晚上 ¥80', where: '海上世界摩天轮 · 售票处', resolve: () => {const F = ctx.places && ctx.places.seaworld && ctx.places.seaworld.ferris; return F ? {x: F.ticket.x, z: F.ticket.z, yaw: F.ticket.yaw} : null;},
      state: () => {const m = Math.floor(mday()); return m >= 540 && m < 1380 ? {open: true, txt: '营业中 · 09:00–23:00'} : {open: false, txt: '09:00 开门', wake: 540};}},
    {cat: '出游', id: 'metro', ic: '🚇', n: '坐地铁跨海', d: '地铁 1 号线，进闸下到站台等车', where: '最近的地铁站 · 站厅', resolve: () => {const P = ctx.__P, L = (ctx.metro && ctx.metro.stations) || []; let b = null, bd = 1e9; for (const t of L) {const d = P ? Math.hypot(t.x - P.x, t.z - P.z) : 0; if (d < bd) {bd = d; b = t;}} return b ? {x: b.x, z: b.z, y: b.HC, yaw: b.yaw || 0, n: b.name + '站'} : null;}, state: () => ({open: true, txt: '06:00–23:00'})},
    {cat: '出游', id: 'fountain', ic: '⛲', n: '白鹭洲音乐喷泉', d: '看满一首曲子能盖章', where: '白鹭洲公园', resolve: () => {const f = ctx.fountain; if (f && f.view) return {x: f.view[0], z: f.view[1], yaw: 0}; return SPOT(/白鹭洲/)();}, state: () => ({open: true, txt: '晚上最好看'})},
    {cat: '出游', id: 'nightmarket', ic: '🍢', n: '逛曾厝垵夜市', d: '主巷散步，看灯串和小吃摊；烤串打工在「打工」分类', where: '曾厝垵 · 国办街主巷', resolve: () => ctx.workShops?.nightmarket ? {x: 2993.3, z: 1681.5, yaw: 0} : null,
      state: () => ({open: open_(1020, 1350), txt: '17:00–22:30 出摊', wake: 1020})},
    {cat: '出游', id: 'obs', ic: '🏙️', n: '双子塔观光厅', d: '55F 云上厦门 · 360° 看海看城', where: '世茂海峡大厦 A 塔 55F', resolve: TOWER('obs'), state: () => ({open: true, txt: '营业中'})},
    {cat: '出游', id: 'drop', ic: '🪂', n: '高空速降', d: '从 250 米往下速降到广场（先穿安全装备）', where: 'A 塔 58F 空中步道', resolve: TOWER('sky', /安全装备|储物/), state: () => ({open: true, txt: '营业中'})},
    // 小游戏
    {cat: '小游戏', id: 'tea', ic: '🍵', n: '功夫茶', d: '烫杯、高冲、低斟，泡得越好体力加得越多', where: '帝景苑大平层 · 茶桌', home: 'dijing', resolve: PH('tea')},
    {cat: '小游戏', id: 'shuffle', ic: '🥌', n: '沙狐球', d: '邮轮甲板上，和电脑比三回合', where: '「鼓浪屿号」甲板（先买船票上船）', cruise: true, resolve: () => ACTS[0].resolve(), state: () => ACTS[0].state()},
    {cat: '小游戏', id: 'ktv', ic: '🎤', n: 'KTV', d: '厦门原创歌词，点歌就唱', where: '帝景苑 2F · KTV', home: 'dijing', resolve: PH('ktv')},
    {cat: '小游戏', id: 'bobing', ic: '🎲', n: '博饼', d: '中秋博饼，六颗骰子博状元', where: '帝景苑 2F · 台球博饼', home: 'dijing', resolve: PH('bobing')},
    {cat: '小游戏', id: 'claw', ic: '🧸', n: '抓娃娃', d: '¥10 一次', where: '世茂商场 1F', resolve: MALL(/抓/)},
    {cat: '小游戏', id: 'hoop', ic: '🏀', n: '投篮机', d: '¥5 一局，一分换一张彩票', where: '世茂商场 2F 电玩', resolve: MALL(/投篮机/)},
    {cat: '小游戏', id: 'cinema', ic: '🎬', n: '电影', d: '万达影城，先在售票机买票', where: '世茂商场 3F', resolve: MALL(/检票/)},
    {cat: '小游戏', id: 'piano', ic: '🎹', n: '钢琴', d: '数字键 1~8 弹 do re mi', where: '帝景苑大平层', home: 'dijing', resolve: PH('piano')},
    // 打工
    ...[['milktea', '🧋', '摇奶茶'], ['cook', '🥢', '后厨'], ['waiter', '🍜', '服务员'], ['courier', '📦', '快递'], ['tour', '🚩', '鼓浪屿导游'], ['stall', '🍢', '夜市烤串']].map(([id, ic, n]) => ({cat: '打工', id: 'job_' + id, job: id, ic, n,
      d: (() => {const W = ctx.work, o = W && W.jobs && W.jobs().find(j => j.id === id); return o ? `${o.shop} · 底薪 ¥${o.pay.base}${o.pay.per ? ` + 每${o.pay.unit} ¥${o.pay.per}` : ''}` : '';}),
      where: () => {const W = ctx.work, o = W && W.jobs && W.jobs().find(j => j.id === id); return o ? `${o.where} · 员工位黄圈` : '';}, resolve: jobSpot(id), state: jobState(id)})),
    // 运动
    {cat:'运动',id:'basketballCity',ic:'🏀',n:'篮球约战',d:'在场内按 F，打半场、单挑或练三分。按 M 可选其他球场。',where:'厦大演武篮球场',resolve:()=>ctx.courts?.find('xmu_yw_0s')},
    {cat:'运动',id:'shuttleCity',ic:'🏸',n:'羽毛球',d:'在球网两侧按 F，选择单打、双打或多球训练。按 M 可选其他球场。',where:'湖滨南路羽毛球场',resolve:()=>ctx.courts?.find('hubin-s')},
    {cat:'运动',id:'football',ic:'⚽',n:'11 人足球赛',d:'中圈按 F 开赛，上下半场各 150 秒。获胜奖金 ¥80 起。',where:'厦门体育中心 · 足球场中圈',resolve:SPOT(/体育中心足球赛/)},
    {cat: '运动', id: 'run', ic: '🏃', n: '跑圈计时', d: '400 / 800 米，Shift 冲刺扣体力', where: '厦大上弦场 · 起跑线', resolve: SPOT(/跑道起跑线/)},
    {cat: '运动', id: 'hoop60', ic: '🏀', n: '60 秒投篮', d: '罚球线每球 2 分、三分线每球 3 分', where: '厦门体育中心 · 体育馆', resolve: () => {const H = (ctx.sports && ctx.sports.hoops) || [], h = H.find(q => q.indoor) || H[0]; if (!h || !h.ft) return null;
      return {x: h.ft.x, z: h.ft.z, y: h.indoor ? h.y - 3.05 : undefined, yaw: Math.atan2(h.x - h.ft.x, h.z - h.ft.z)};}},
    {cat: '运动', id: 'pk', ic: '⚽', n: '点球大战', d: '5 个点球，守门员越到后面越会猜', where: '上弦场足球场 · 点球点', resolve: SPOT(/点球点/)},
    {cat: '运动', id: 'swim', ic: '🏊', n: '游泳', d: '50 / 100 米，← → 轮流按踩拍点', where: '厦门市游泳馆（文园路）· 出发台', resolve: () => {const s = spot(/游泳馆 · 出发台/); return s ? {x: s.x, z: s.z, y: s.y, yaw: s.yaw || 0} : null;}},
    {cat: '运动', id: 'dance', ic: '💃', n: '广场舞', d: '跟阿姨们跳一支，按箭头方向键', where: '厦门体育中心广场', resolve: SPOT(/广场 · 广场舞/),
      state: () => {const m = Math.floor(mday()); return m >= 1140 && m < 1260 ? {open: true, txt: '阿姨们在跳 · 21:00 散场'} : {open: false, txt: '19:00 – 21:00 才有人跳', wake: 1140};}},
  ];
  for (const item of ACTS) if (MINI_RULES[item.id]) item.d = MINI_RULES[item.id][1] + " · " + MINI_RULES[item.id][2];
  // 厦大已建成的校园导览：沿用同一套忙碌检查与起身规则。
  const campusPoint = id => ctx.xmuTour?.stops.find(s => s.id === id);
  ACTS.push(
    {cat:'出游',id:'xmu_tour',ic:'🎓',n:'厦大校园导览',d:'跟着导览卡逐站游校园，点下一站继续',where:'厦门大学 · 推荐路线',campus:'tour',resolve:()=>ctx.xmuTour?.stops[0]},
    ...[['jiannan','建南大会堂看演出','建南大会堂'],['furong_lake','芙蓉湖喂黑天鹅','芙蓉湖'],['lecture','阶梯教室答题','阶梯教室']].map(([id,n,where])=>({cat:'小游戏',id:'xmu_'+id,ic:'🎓',n,d:'直达校园互动点，到了按 F 开始',where:'厦门大学 · '+where,campus:id,resolve:()=>campusPoint(id)}))
  );
  const val = v => typeof v === 'function' ? v() : v;
  ACTS.push(...(ctx.cityDays?.playItems()||[]));
  const stateOf = a => {const s = typeof a.state === 'function' ? a.state() : (a.state || {open: true, txt: ''}), reason = ctx.weather?.closed(a.id); if (reason) {const closed = {...s, open: false, txt: reason, weatherClosed: true}; delete closed.wake; return closed;} if (a.home && !owned(a.home)) return Object.assign({}, s, {open: false, txt: '要先买下帝景苑', needHome: true}); return s;};

  // ---- 正在忙别的：先结束 ----
  function busy() {
    if(ctx.heliTour?.busy())return '正在直升机上，返回观光坪后再出发';
    if(ctx.cityBus?.riding)return '正在公交车上，先按下车铃到站下车';
    const m = ctx.getMode ? ctx.getMode() : 'walk';
    if (m === 'drive' || m === 'bike') {   // 玩法设计 12-06：车停稳了直接下车传送（车停在原地，回来还能开）；开着或车上有乘客才拦
      const S = ctx.drive && ctx.drive.S, RR = window.__v2 && window.__v2.ride && window.__v2.ride.R;
      if (S && Math.abs(S.v) > 1.5) return '先把车停稳';
      if (RR && (RR.st === 'trip' || (RR.st === 'pickup' && RR.boarded))) return '车上有乘客，先把人送到';}
    // 地铁上：当提前下车（票进闸时已经扣了），在 teleport 里下车（总策划 12-06）
    if (ctx.cruiseRide?.bookingBusy()) return '先关掉邮轮选票面板（Esc）';
    if (ctx.fishing && ctx.fishing.busy()) return '正在钓鱼，先收竿（Esc）';
    if (ctx.fishCook && ctx.fishCook.busy()) return '正在做饭，先收起厨房面板（Esc）';
    if (ctx.work && ctx.work.cur && ctx.work.cur()) return '正在上班，先下班（Esc）';
    if (ctx.sport && ctx.sport.busy && ctx.sport.busy()) return '正在运动，先结束（Esc）';
    if (ctx.myboat && ctx.myboat.busy()) return '正在开船，靠码头按 F 下船（连按两次 Esc 叫拖船）';
    if (ctx.sea && ctx.sea.busy()) return '正在海上（Esc 回码头）';
    if (ctx.flight && ctx.flight.busy()) return '正在坐飞机（Esc 跳到降落）';
    if (ctx.ferrisRide && ctx.ferrisRide.busy()) return '正在坐摩天轮，转到底下才能走（Esc 提前下）';
    const CR = ctx.cruiseRide; if (CR && CR.state && (() => {const s = CR.state(); return s.onboard && s.st !== 'dock';})()) return '船正在开，靠港了再下船';
    if (document.body.classList.contains('xscene')) return '先把手上的小游戏玩完（Esc）';
    try {if ((ctx.penthouse && ctx.penthouse.state().fx) || (ctx.cruiseTerm && ctx.cruiseTerm.state().fx)) return '正在坐电梯 / 上下船，等一下';} catch (e) {}
    return null;
  }

  // ---- 传送 ----
  function teleport(t) {
    ctx._skipAutoHome = true;
    {const MR = ctx.metroRide; if (MR && MR.R && MR.R.aboard && MR.leave) {MR.leave(); ctx.toast && ctx.toast('提前下了地铁', '票进闸时已经扣过了');}}   // homes.js 开局自动回家：去玩传送过就不再拉回家（第一次去玩总回帝景苑的原因）
    const sm = ctx.setMode || (window.__v2 && window.__v2.setMode); if (ctx.getMode && ctx.getMode() !== 'walk' && sm) sm('walk');
    const P = ctx.__P; if (!P) return;
    // 先站起来：坐在帝景苑沙发 / 茶桌、商场座位、邮轮甲板座位上时，那边每帧会把人按回座位，传送不过去
    for (const o of [ctx.penthouse, ctx.mallMore, ctx.towerA, ctx.cruiseTerm]) {try {const st = o && o.state && o.state(); if (st && (st.st || st.sit) && o.getUp) o.getUp();} catch (e) {}}
    try {const CR = ctx.cruiseRide; if (CR && CR.R && CR.R.seat && CR.getUp) CR.getUp(); else if (CR && CR.R) CR.R.seat = null;} catch (e) {}
    // 楼里、楼上、地下的点（帝景苑、商场、双子塔、地铁站厅）直接放过去：ctx.teleport 落在楼里会往外找空地，就被挪到楼外了
    if (t.y != null) {P.x = t.x; P.z = t.z; P.y = t.y; let n = 0; const keep = () => {if (++n > 10) return; if (Math.hypot(P.x - t.x, P.z - t.z) < .5) P.y = t.y; requestAnimationFrame(keep);}; requestAnimationFrame(keep);}
    else {if (ctx.teleport) ctx.teleport(t.x, t.z, t.yaw); P.y = ctx.ground(P.x, P.z);}
    P.yaw = t.yaw || 0; P.pitch = 0;
  }

  // ===== 邮轮候船厅带路（总策划 12-04 急，用户：「登船口1在哪，根本找不到」）=====
  // 进候船厅弹一次「先去中间的值机柜台办登船牌」；值机以后：地上光柱（navTo）+ 一串地面箭头 + 顶部「下一步：安检（还有 XX 米）」，
  //   过了安检再指到最近的登船口（GATE 1、2 号、3 号，ctx.cruiseHall.board）；上了船都收掉
  const cruiseStep = () => {const T = ctx.cruiseTerm, CR = ctx.cruiseRide, s = T && T.state ? T.state() : {}; if (CR && CR.state && CR.state().onboard) return 3; if (s.cleared) return 2; return s.pass ? 1 : 0;};   // 只认 cruise.js 自己的登船牌：重新加载后船票还在、登船牌没了，要回值机柜台再按一次（不再收钱）
  function nearestGate(from) {const T = ctx.cruiseTerm, H = ctx.cruiseHall; let L = H && H.board && H.board.length ? H.board : null;
    if (!L && T) {const g1 = T.IA.find(o => {try {return o.label()[0] === '登船';} catch (e) {return false;}}); if (g1) {const [x, z] = T.toW(g1.s, g1.t); L = [{n: '登船口 GATE 1', s: g1.s, t: g1.t, x, z}];}}
    if (!L) return null; const P = from || ctx.__P; let b = null, bd = 1e9; for (const o of L) {const d = P ? Math.hypot(o.x - P.x, o.z - P.z) : 0; if (d < bd) {bd = d; b = o;}} return b;}
  const hintEl = document.createElement('div'); hintEl.className = 'panel';
  hintEl.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:29;padding:8px 18px;border-radius:16px;background:rgba(255,250,240,.95);font:bold 16px "Microsoft YaHei",sans-serif;color:#c8553d;box-shadow:0 6px 18px rgba(0,0,0,.18);display:none;white-space:nowrap';
  document.body.appendChild(hintEl);
  // 地面箭头：一串黄色箭头从脚下指向下一个目标，每 2.2 米一个
  const ARW = new ctx.THREE.Group(); ARW.name = 'cruise_arrows'; ARW.userData.noFarCull = true; ctx.scene.add(ARW);   // noFarCull：组在原点、箭头跟着人挪，perf.js 的远处小物件剔除会按旧包围盒把它藏掉
  {const sh = new ctx.THREE.Shape(); sh.moveTo(0, .55); sh.lineTo(.42, .05); sh.lineTo(.16, .05); sh.lineTo(.16, -.45); sh.lineTo(-.16, -.45); sh.lineTo(-.16, .05); sh.lineTo(-.42, .05); sh.lineTo(0, .55);
    const geo = new ctx.THREE.ShapeGeometry(sh).rotateX(PI / 2), mat = new ctx.THREE.MeshBasicMaterial({color: '#ffcf3a', transparent: true, opacity: .9, depthWrite: false, side: ctx.THREE.DoubleSide});   // 箭头尖朝 +z，再按 yaw 转向目标 mat.userData.toy = true;
    for (let k = 0; k < 14; k++) {const m = new ctx.THREE.Mesh(geo, mat); m.renderOrder = 4; m.visible = false; ARW.add(m);}}
  let hallIn = false, navKey = '', at0 = 0;
  const lab = (o, re) => {try {return re.test(o.label()[0]);} catch (e) {return false;}};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    at0 -= dt || 0; if (at0 > 0) return; at0 = .2;
    const T = ctx.cruiseTerm, P = ctx.__P, Q = ctx.quests; if (!T || !P || !T.toL) return;
    if (ARW.parent !== ctx.scene) ctx.scene.add(ARW);
    const [s, t] = T.toL(P.x, P.z), r = T.tR ? T.tR(s) : null;
    const inside = ctx.getMode && ctx.getMode() === 'walk' && Math.abs(P.y - T.g) < 3 && s > T.s0 - 2 && s < T.s1 + 2 && r && t > r[0] - 1 && t < r[1] + 1;
    const off = () => {hintEl.style.display = 'none'; for (const m of ARW.children) m.visible = false; if (navKey && Q && Q.navTo) Q.navTo(null); navKey = '';};
    if (!inside) {if (hallIn) off(); hallIn = false; return;}
    const step = cruiseStep();
    if (!hallIn) {hallIn = true; if (step === 0) toast('先去中间的值机柜台办登船牌', '值机 → 安检 → 登船口 · 不知道怎么走就问问询台');}
    if (step === 0 || step === 3) {off(); return;}
    let tx, tz, name;
    if (step === 1) {let b = null, bd = 1e9; for (const o of T.IA) if (lab(o, /安检/)) {const [x, z] = T.toW(o.s, o.t), d = Math.hypot(x - P.x, z - P.z); if (d < bd) {bd = d; b = [x, z];}} if (!b) {off(); return;} [tx, tz] = b; name = '安检';}
    else {const g = nearestGate(); if (!g) {off(); return;} tx = g.x; tz = g.z; name = g.n;}
    const d = Math.hypot(tx - P.x, tz - P.z);
    hintEl.textContent = d < 3 ? (step === 1 ? '按 F 过安检' : `按 F 登船 · ${name}`) : `下一步：${step === 1 ? '安检' : '登船口 · ' + name}（还有 ${Math.round(d)} 米）`; hintEl.style.display = 'block';
    const key = step + name; if (key !== navKey && Q && Q.navTo) {navKey = key; Q.navTo({x: tx, z: tz, n: step === 1 ? '安检' : '登船口 · ' + name, d: step === 1 ? '去安检，跟着地上的箭头走' : `去登船口 · ${name}，到了按 F 登船`, r: 3});}
    // 箭头沿路线摆：去安检时人还在值机岛前面（t < 20），先横着走到最近的两个值机岛之间的空当，再往里走，免得箭头穿过柜台
    const pts = [[P.x, P.z]];
    if (step === 1) {const [, tt] = T.toL(tx, tz), ck = T.IA.find(o => lab(o, /船票|值/)), ct = ck ? ck.t : null;   // 值机岛那一排的 t（本地坐标，可能是负的）
      if (ct != null && (t - ct) * (tt - ct) < 0) {const gaps = [-47, -30, -9, 12, 29].map(o => T.smid + o), gs = gaps.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a); pts.push(T.toW(gs, t), T.toW(gs, ct + (tt - ct) * .55));}}
    pts.push([tx, tz]);
    const segs = []; let tot = 0; for (let i = 1; i < pts.length; i++) {const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push([pts[i - 1], pts[i], tot, L]); tot += L;}
    const at = dd => {for (const [a, b, s0, L] of segs) if (dd <= s0 + L) {const f = (dd - s0) / (L || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(b[0] - a[0], b[1] - a[1])];} return null;};
    const ph = performance.now() / 600 % 1;
    ARW.children.forEach((m, k) => {const dd = 1.6 + (k + ph) * 2.2, q = dd < tot - 1.2 ? at(dd) : null; if (!q) {m.visible = false; return;} m.visible = true; m.position.set(q[0], T.g + .08, q[1]); m.rotation.y = q[2];});
  });
  function guideCruise() {at0 = 0; hallIn = false;}   // 「去玩」传送过来：下一帧重新判断，进厅提示再弹一次
  function arrive(a) {
    if(a.id==='heli'){toast('会展海岸 · 直升机观光坪','走近票牌按 F 买票，¥680 · 约2分半');return;}
    if (a.cruise) {guideCruise(); if (a.id === 'shuffle') toast('沙狐球在邮轮甲板上', '先在值机柜台买船票，上船后去甲板');}   // 坐邮轮：进候船厅的提示和顶部「下一步」会接着说
    else if (a.job) toast(`到了 · ${val(a.n)}`, '站进地上的黄圈按 F 打卡上班');
    else toast(`到了 · ${a.n}`, '按 F 开始');
  }
  function go(id, opts = {}) {
    const a = ACTS.find(q => q.id === id); if (!a) return false;
    const b = busy(); if (b) {toast('先结束当前的事', b); return false;}
    const st = stateOf(a);
    if (st.weatherClosed) {toast(`${a.n} · 暂停营业`, st.txt); return false;}
    if (st.needHome && !opts.bought) {ask(`花 ¥6000 买下帝景苑？`, `${a.n}在帝景苑大平层里，买下就是你的家，钢琴、KTV、博饼都能玩`, [['买下帝景苑', () => {const r = ctx.homes && ctx.homes.buy('dijing'); if (r && r.ok) go(id, {bought: true}); else toast('没买成', (r && r.msg) || '钱不够');}], ['先不买', null]]); return true;}
    if (!st.open && st.wake != null && !opts.now) {ask(`${a.n} · ${st.txt}`, '现在去还没开门，要不要等一等？', [[`等到开门（快进到 ${hm(st.wake)}）`, () => {const G0 = G(); if (G0 && G0.advance) G0.advance(until(st.wake)); go(id, {now: true});}], ['先过去看看', () => go(id, {now: true})]]); return true;}
    const t = a.resolve && a.resolve(); if (!t) {toast(`${a.n}还找不到`, '那边还在搭，过一会儿再来'); return false;}
    close(); teleport(t);
    if (a.campus) {const tour = ctx.xmuTour; if (a.campus === 'tour') tour.start(); else {tour.stop(); tour.go(a.campus);} return true;}
    setTimeout(() => arrive(a), 400); return true;
  }

  // 每日委托的地标／小吃摊落点：复用去玩同一套忙碌检查、起身与传送规则。
  function goTo(t) {
    const b = busy(); if (b) {toast('先结束当前的事', b); return false;}
    if (!t || !Number.isFinite(t.x) || !Number.isFinite(t.z)) return false;
    close(); teleport(t); return true;
  }

  // =================== 界面（简单样式，和打工 App 一个风格）===================
  const st = document.createElement('style'); st.textContent = `#xplay{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:45;width:min(560px,94vw);max-height:86vh;display:none;flex-direction:column;border-radius:18px;background:rgba(255,250,240,.97);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 12px 36px rgba(0,0,0,.3);overflow:hidden}
#xplay h3{margin:14px 16px 6px;font-size:18px}#xplay .list,.xplay-ph{overflow:auto;padding:0 12px 12px}#xplay .list{flex:1}
.xpl-sec{margin:12px 4px 6px;font-weight:800;color:#c8553d}.xpl-it{display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:8px;border-radius:14px;background:#fff;box-shadow:0 2px 6px rgba(120,80,40,.08)}
.xpl-it .ic{font-size:26px;width:44px;flex:none;text-align:center}.xpl-it .ic img{display:block;width:44px;height:44px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(80,50,20,.18))}.xpl-it .tx{flex:1;min-width:0}.xpl-it b{font-size:15px}.xpl-it small{display:block;color:#8a7a6a;font-size:12px;line-height:1.5}
.xpl-it em{font-style:normal;font-size:12px;padding:1px 8px;border-radius:9px;background:#e4f5ea;color:#2f7a55;margin-left:6px}.xpl-it em.off{background:#f6e7dc;color:#b0592e}
.xpl-it button{border:0;border-radius:12px;padding:8px 12px;font:inherit;font-weight:700;cursor:pointer;background:#e8612d;color:#fff;white-space:nowrap}
#xplay .ft{display:flex;justify-content:flex-end;padding:10px 12px;border-top:1px solid #eadfcc}#xplay .ft button{border:0;border-radius:12px;padding:8px 16px;font:inherit;font-weight:700;cursor:pointer;background:#f1e6d2;color:#6a4a2a}
#xplask{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(420px,90vw);padding:16px;border-radius:18px;background:#fffaf0;font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 12px 36px rgba(0,0,0,.35);display:none}
#xplask b{font-size:16px}#xplask p{color:#7a6a5a;margin:6px 0 12px}#xplask .bt{display:flex;flex-direction:column;gap:8px}#xplask button{border:0;border-radius:12px;padding:10px;font:inherit;font-weight:700;cursor:pointer;background:#e8612d;color:#fff}#xplask button.g{background:#f1e6d2;color:#6a4a2a}`;
  document.head.appendChild(st);
  const extra = document.createElement('style'); extra.textContent = `
#xplay .list{min-height:0}.xplay-ph{overflow:visible;padding:0}
.xpl-it{border:1px solid var(--xpl-rim,#eadfcc);align-items:flex-start}.xpl-it .tx{overflow-wrap:anywhere}.xpl-it .tx b{display:block}.xpl-it .tx em{display:table;margin:4px 0;font-style:normal;max-width:100%;box-sizing:border-box;overflow-wrap:anywhere}
.xpl-it small{color:var(--xpl-muted,#6d5b49)}.xpl-actions{display:flex;flex:none;flex-direction:column;align-items:flex-end;gap:8px}.xpl-count{font-size:11px;font-weight:700;color:var(--xpl-muted,#6d5b49);white-space:nowrap}.xpl-best{font-weight:700}
.xpl-it button{min-height:40px;box-shadow:0 3px 0 #a54320}.xpl-it button:active{transform:translateY(3px);box-shadow:none}.xpl-it button:focus-visible,.xpl-group summary:focus-visible{outline:3px solid #2f7a55;outline-offset:3px}
.xpl-today{margin:10px 0 16px;padding:10px;border:2px solid var(--xpl-rim,#dfbd85);border-radius:14px;background:var(--xpl-paper,#fff4dc)}.xpl-today h4{margin:0 0 4px;font-size:16px}.xpl-today>p{font-size:12px;color:var(--xpl-muted,#6d5b49);margin:0 0 8px}.xpl-today .xpl-it{padding:8px;margin-bottom:6px}.xpl-today .xpl-it:last-child{margin-bottom:0}.xpl-reason{color:#865023!important}
.xpl-group{margin-bottom:8px}.xpl-group summary{cursor:pointer;min-height:40px;box-sizing:border-box;padding:10px 6px;font-weight:800;color:#a33e28;border-bottom:1px solid var(--xpl-rim,#eadfcc);margin-bottom:8px}.xpl-group summary small{font-size:12px;font-weight:400;margin-left:8px;color:var(--xpl-muted,#6d5b49)}
.xplay-ph .xpl-it{gap:6px;padding:8px}.xplay-ph .xpl-it .ic,.xplay-ph .xpl-it .ic img{width:32px;height:32px}.xplay-ph .xpl-it b{font-size:13px}.xplay-ph .xpl-it button{font-size:12px;padding:8px}.xplay-ph .xpl-today{padding:8px}`;
  document.head.appendChild(extra);
  const panel = document.createElement('div'); panel.id = 'xplay'; panel.className = 'panel'; document.body.appendChild(panel);
  const askEl = document.createElement('div'); askEl.id = 'xplask'; document.body.appendChild(askEl);
  let askActs = [];
  function ask(title, sub, opts) {askActs = opts; askEl.innerHTML = `<b>${title}</b><p>${sub}</p><div class="bt">${opts.map(([t], i) => `<button data-ask="${i}" class="${i ? 'g' : ''}">${t}</button>`).join('')}</div>`; askEl.style.display = 'block'; if (document.pointerLockElement) document.exitPointerLock();}
  askEl.addEventListener('click', e => {const b = e.target.closest('[data-ask]'); if (!b) return; e.stopPropagation(); askEl.style.display = 'none'; const f = askActs[+b.dataset.ask] && askActs[+b.dataset.ask][1]; if (f) f();});
  // 船上那一组（cruise_ride.js 的甲板导览）：在船上时「去玩」最上面显示；甲板导览指示牌只显示这一组
  const onShip = () => {const CR = ctx.cruiseRide; try {return !!(CR && CR.state && CR.state().onboard);} catch (e) {return false;}};
  function deckHTML() {const CR = ctx.cruiseRide; if (!CR || !CR.deckList) return ''; return `<div class="xpl-sec">${liftOnly ? '邮轮电梯 · 选择目的楼层' : '船上 · 甲板与船内导览'}</div>` + CR.deckList(liftOnly).map(o => `<div class="xpl-it"><span class="ic">${o.art?`<img src="${o.art}" alt="">`:o.ic}</span><div class="tx"><b>${o.n}</b><small>${o.d}</small></div><button data-deck-go="${o.k}">${liftOnly ? '到这一层' : '带我去'}</button></div>`).join('');}
  let deckOnly = false, liftOnly = false;
  let folded = {};
  try {const saved = JSON.parse(localStorage.getItem('xm.playUI') || '{}'); if (saved && typeof saved === 'object') folded = saved;} catch {}
  function rowHTML(a, reason = '') {
    const s = stateOf(a), record = a.id==='heli'?{count:ctx.heliTour?.state().trips||0,best:{}}:history.get(a.id), best = playBestText(a.id, record);
    return `<div class="xpl-it" data-play-item="${a.id}"><span class="ic">${icHTML(a)}</span><div class="tx"><b>${esc(val(a.n))}</b>${reason ? `<small class="xpl-reason">${esc(reason)}</small>` : ''}<em class="${s.open ? '' : 'off'}">${esc(s.txt || (s.open ? '能玩' : ''))}</em>${reason ? '' : `<small>${esc(val(a.d))}</small><small>${esc(val(a.where))}</small>`}${best ? `<small class="xpl-best">${esc(best)}</small>` : ''}</div><div class="xpl-actions"><span class="xpl-count">玩过 ${record.count} 次</span><button data-play-go="${a.id}" aria-label="带我去${esc(val(a.n))}">带我去</button></div></div>`;
  }
  function recommendations(items) {
    const rows = items.map(a => ({...a, available: !!a.resolve?.(), state: stateOf(a)})).filter(a => !a.state.weatherClosed);
    const records = Object.fromEntries(items.map(a => [a.id,a.id==='heli'?{count:ctx.heliTour?.state().trips||0,best:{}}:history.get(a.id)]));
    const picks = recommendPlay(rows, records, clock());
    return `<section class="xpl-today"><h4>今日推荐 · 第${Math.floor(clock() / 1440) + 1}天</h4><p>${mday() >= 1140 || mday() < 360 ? '夜晚：夜游、烟花和夜市' : '白天：海上和户外'} · 优先没玩过的项目</p>${picks.map(a => rowHTML(a, a.reason)).join('') || '<p>城市玩法还在准备，请稍后再打开。</p>'}</section>`;
  }
  function listHTML(phone = false) {
    if (deckOnly && !phone) return deckHTML();
    const items = ACTS.filter(a => !a.hide?.());
    let h = (ctx.bay ? '<button type="button" data-bay-hub style="display:flex;align-items:center;justify-content:space-between;width:100%;border:0;background:linear-gradient(108deg,#093f60,#008782);padding:14px 16px;color:white;box-shadow:inset 0 -3px #0002;border-radius:14px;font:bold 16px system-ui;cursor:pointer">鹭岛八景　<span style="font-size:13px">限定体验　'+ctx.bay.count()+'/8　›</span></button>' : '') + recommendations(items) + (onShip() ? deckHTML() : '');
    for (const cat of ['出游', '小游戏', '打工', '运动']) {const rows = items.filter(a => a.cat === cat); h += `<details class="xpl-group" data-play-cat="${cat}"${folded[cat] ? '' : ' open'}><summary>${cat}<small>${rows.length}项 · 展开／收起</small></summary>${rows.map(a => rowHTML(a)).join('')}</details>`;}
    return h;
  }
  document.addEventListener('toggle', e => {const d = e.target; if (!d.matches?.('[data-play-cat]')) return; folded[d.dataset.playCat] = !d.open; try {localStorage.setItem('xm.playUI', JSON.stringify(folded));} catch {}}, true);
  function draw() {panel.innerHTML = `<h3>${deckOnly ? (liftOnly ? '↕️ 邮轮电梯 · 选择楼层' : '🛳️ 甲板与船内导览 · 点一项直接过去') : '🎡 去玩 · 点「带我去」直接到能玩的地方'}</h3><div class="list">${listHTML()}</div><div class="ft"><button data-play-x="1">关上（Y / Esc）</button></div>`;}
  panel.addEventListener('click', e => {const b = e.target.closest('[data-play-go],[data-play-x],[data-deck-go]'); if (!b) return; e.stopPropagation();
    if (b.dataset.deckGo) {close(); ctx.cruiseRide && ctx.cruiseRide.deckGo(b.dataset.deckGo);} else if (b.dataset.playGo) go(b.dataset.playGo); else close();});
  document.addEventListener('click',e=>{
    if(!e.target.closest?.('[data-bay-hub]'))return;
    e.stopPropagation();close();if(ctx.phoneUI?.open)ctx.phoneUI.close();ctx.bay.open();
  },true);
  let isOpen = false;
  function open(o = {}) {deckOnly = !!o.deck; liftOnly = !!o.lift; if (isOpen) {draw(); return;} isOpen = true; draw(); panel.style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock(); if (window.xmUI && xmUI.hold) xmUI.hold('play');}
  function close() {if (!isOpen) return; isOpen = false; panel.style.display = 'none'; askEl.style.display = 'none'; if (window.xmUI && xmUI.release) xmUI.release('play');}
  addEventListener('keydown', e => {
    if (ctx.cruiseRide?.bookingBusy()) return;
    if (e.code === 'Tab' && (isOpen || askEl.style.display === 'block')) {
      e.stopImmediatePropagation();
      const root = askEl.style.display === 'block' ? askEl : panel;
      const keys = [...root.querySelectorAll('button,summary')].filter(n => n.getClientRects().length && !n.disabled), i = keys.indexOf(document.activeElement);
      if (keys.length && (i < 0 || (e.shiftKey ? i === 0 : i === keys.length - 1))) {e.preventDefault(); keys[e.shiftKey ? keys.length - 1 : 0].focus();}
      return;
    }
    if (e.code === 'Escape' && (isOpen || askEl.style.display === 'block')) {e.stopImmediatePropagation(); e.preventDefault(); if (askEl.style.display === 'block') askEl.style.display = 'none'; else close(); return;}
    if (e.code !== 'KeyY' || e.repeat) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault(); isOpen ? close() : open();}, true);
  // 底栏按钮：放在「导览」后面
  (function addBtn(n = 0) {const bar = document.querySelector('#bar .grp [data-go]'); if (!bar) {if (n < 60) setTimeout(() => addBtn(n + 1), 500); return;}
    const b = document.createElement('button'); b.dataset.play = '1'; b.innerHTML = appIcon('play')+'去玩<kbd>Y</kbd>'; bar.after(b);
    b.addEventListener('click', e => {e.stopPropagation(); isOpen ? close() : open();});})();
  // 手机「去玩」App（主屏图标在 phone_ui.js 的 APPS 里）
  ctx.phonePages = Object.assign(ctx.phonePages || {}, {play: {title: '去玩', html: () => `<div class="xplay-ph">${listHTML(true)}</div>`}});
  (function hookPhone(n = 0) {const ph = document.getElementById('gphone'); if (!ph) {if (n < 60) setTimeout(() => hookPhone(n + 1), 500); return;}
    ph.addEventListener('click', e => {const b = e.target.closest('[data-play-go],[data-deck-go]'); if (!b) return; e.stopPropagation(); if (ctx.phoneUI && ctx.phoneUI.open) ctx.phoneUI.toggle(false); if (b.dataset.deckGo) {ctx.cruiseRide && ctx.cruiseRide.deckGo(b.dataset.deckGo); return;} go(b.dataset.playGo);}, true);})();

  return ctx.play = {open, close, go, goTo, resolve: id => {const a = ACTS.find(a => a.id === id), t = a && a.resolve && a.resolve(); return t ? Object.assign({n: val(a.where) || val(a.n)}, t) : null;}, list: () => ACTS.map(a => ({id: a.id, cat: a.cat, n: val(a.n), state: stateOf(a)}))};
}
