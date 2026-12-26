// 设计依据：现有 Three.js 网页游戏、原生 DOM 手机任务页；沿用奶油厚边卡片、橙色行动按钮和简体中文，不新增声音或角色。
// 每日委托唯一规则入口：沿用 xm.tasks / game.S.tasks，兼容旧存档；完成判断只监听已有玩法事件。
export function makeDaily(ctx, api) {
  const {S, save, clock, ITEMS, FOOD} = api, W = ctx.wallet, BONUS = 60;
  const day = () => Math.floor(clock() / 1440), esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  let notice = '';
  // ---------------- 每日委托：每个游戏日 3 个，完成就发钱 ----------------
  const MALL_DOLLS = ['小白鹭', '鼓浪屿小猫', '沙茶面团子', '小海龟'].map(n => '娃娃·' + n);   // 世茂商场 4 台抓娃娃机的娃娃（mall_more.js）
  const INDOOR = [
    // door = 光柱指向哪个地点的大门（places.js）：商场的事去商场正门，观光厅去 A 塔 3号入口
    {k: 'claw', r: 30, t: '在世茂商场抓到一只娃娃', atn: '世茂海峡大厦', door: '世茂商场'},
    {k: 'blind', r: 30, t: '在世茂商场拆一个泡泡玛特盲盒', atn: '世茂海峡大厦', door: '世茂商场'},
    {k: 'skycafe', r: 30, t: '上云上厦门观光厅喝杯咖啡', atn: '世茂海峡大厦', door: '云上厦门观光厅'},
    {k: 'cruise', r: 40, t: '去东渡邮轮中心登一次船', atn: '东渡邮轮中心'},
    {k: 'bobing', r: 20, t: '回帝景苑博一次饼', atn: '帝景苑'},
    // 电竞房：四个电脑游戏任意一个过达标线（中等难度）就算；电脑游戏本身不给钱
    {k: 'pcscore', r: 30, t: '去帝景苑电竞房，任意一个游戏打出好成绩', atn: '帝景苑', d: '达标线：环岛路狂飙 2000 米 · 鼓浪屿琴键 6000 分 · 沙茶面快送 900 分 · 白鹭飞飞 200 分'}];
  // 商场店铺委托（S2）：每天必挂一条，从这几家里按日子轮；只认对应店里买 / 吃的 id（mall_more.js S2 那段）
  const MALLSHOP = [
    {k: 'm_heytea', r: 20, t: '去世茂商场 1F 喜茶喝一杯', d: '吧台点单，出杯口取茶', ev: 'eat', re: /^heytea_/},
    {k: 'm_lawson', r: 15, t: '去世茂商场 2F 罗森买个饭团', d: '冷柜里有金枪鱼饭团 ¥8', ev: 'eat', re: /^lawson_onigiri$/},
    {k: 'm_lwinsea', r: 30, t: '去世茂商场 2F 为系挑一件新衣服', d: '叠衣台挑，试衣间换上', ev: 'buy', re: /^为系·/},
    {k: 'm_book', r: 20, t: '去世茂商场 1F 两两书吧买一本书', d: '收银台在门边', ev: 'buy', re: /^《/},
    {k: 'm_popmart', r: 20, t: '去世茂商场 1F 泡泡玛特买个小海鸥周边', d: '收银台在后墙边', ev: 'buy', re: /^泡泡玛特周边·/}].map(o => Object.assign({atn: '世茂海峡大厦', door: '世茂商场'}, o));
  const PC_GOAL = {racer: 2000, piano: 6000, rider: 900, egret: 200};   // 每个电脑游戏的达标线（实测：赛车满速 90 秒约 4000 米；琴键全打约 1.5 万分；快送一局约 1700 分；白鹭顺利飞完约 350 分）
  function newTasks() {
    const d = day(), rnd = (k) => {const x = Math.sin(d * 91.7 + k * 13.3) * 43758.5; return x - Math.floor(x);};
    const free = ITEMS.filter(o => !S.stamps[o.n]), pool = [];
    pool.push({k: 'taxi', n: 2 + Math.floor(rnd(1) * 2), r: 50, t: '开网约车载客'});
    pool.push({k: 'food', n: 2 + Math.floor(rnd(2) * 2), r: 45, t: '骑电动车送外卖'});
    if (free.length) {const o = free[Math.floor(rnd(3) * free.length)]; pool.push({k: 'stamp', target: o.n, n: 1, r: 60, t: '去「' + o.n + '」打卡', atn: o.n});}
    {const fresh = FOOD.filter(f => f.id !== 'hlj' && !S.food[f.id]), f = fresh[Math.floor(rnd(4) * fresh.length)]; if (f) pool.push({k: 'eat', target: f.id, n: 1, r: 20, t: '尝一份没吃过的' + f.n, atn: '中山路沙茶面摊', d: '到中山路小吃摊按 F 点单，这份小吃还没记进你的美食图鉴'});}
    pool.push({k: 'cable', n: 1, r: 25, t: '坐一趟钟鼓索道'});
    pool.push({k: 'ferry', n: 1, r: 25, t: '坐轮渡去一趟鼓浪屿'});
    // 邮轮（玩法设计 12-03，cruise_ride.js）：坐完一整趟（环岛、夜游都算）；在船上拍照（拍照点、望远镜都算）
    pool.push({k: 'cruise_trip', n: 1, r: 40, t: '坐一趟「鼓浪屿号」邮轮', atn: '东渡邮轮中心', d: '值机柜台买票（环岛 ¥128 / 夜游 ¥168），坐完一整趟回到东渡码头就算；船上按住 Shift 能快进'});
    // 新玩法只监听现有完成事件，work 是界面刷新通知，三星必须认 job_shift 的结算。
    const fishSpot = ['lujiang', 'yanwu', 'seaworld'][d % 3], fishName = ['鹭江道', '演武大桥', '海上世界'][d % 3];
    pool.push({k: 'fish', target: fishSpot, n: 1, r: 30, t: `在${fishName}钓到一条鱼`, atn: fishName + '钓点', play: 'fish_' + fishSpot, d: '按 F 开钓，蓄力抛竿、等咬钩，再控制张力收线；钓上来就算'});
    const photoName = ['中山路步行街', '世茂海峡大厦', '中山公园'][d % 3];
    pool.push({k: 'photo', target: photoName, n: 1, r: 25, t: `在${photoName}拍一张照`, atn: photoName, d: '到目标地点附近，按 K 进入拍照，再按空格保存照片；别处拍的不算'});
    pool.push({k: 'job3', n: 1, r: 45, t: '在鹭岛茶语打工拿到三星', atn: '鹭岛茶语 · 奶茶店员', play: 'job_milktea', d: '按 F 上班，照订单做奶茶；结算拿到三星，普通上下班通知不计数'});
    pool.push({k: 'sea', n: 1, r: 35, t: '在海上世界完成一次海上体验', atn: '海上世界', play: 'sea', d: '去游艇码头选一个海上项目，完整结束才算，提前回来不计数'});
    // 送手信（玩法设计 12-03，gifts.js）：按日子轮到四个熟人里的一个
    {const NP = [['lin', '林阿姨', '轮渡码头售票口', '轮渡码头 · 林阿姨'], ['zhou', '小周', '钟鼓索道下站', '钟鼓索道 · 小周'], ['xu', '老许', '胡里山炮台门口', '胡里山炮台 · 老许'], ['qin', '阿琴', '鼓浪屿龙头路口', '龙头路 · 阿琴']], o = NP[d % 4];   // atn = gifts.js 登记的落脚点名
      pool.push({k: 'gift', target: o[0], n: 1, r: 30, t: `带一份手信给${o[1]}`, atn: o[3], d: `${o[1]}在${o[2]}，走近按 F 送手信（馅饼、铁观音、牛轧糖、明信片……都行）`});}
    // 打工（玩法设计 12-03，jobs.js）：按日子轮到一个开放的岗位；atn = jobs.js 登记的落脚点名（店名 · 岗位名）
    {const JB = [['milktea', '鹭岛茶语', '奶茶店员'], ['cook', '月华沙茶面', '后厨']].concat(ctx.work && ctx.work.B && ctx.work.B.waiter ? [['waiter', '月华沙茶面', '服务员']] : []).concat(ctx.work && ctx.work.B && ctx.work.B.courier ? [['courier', '鹭岛快递驿站', '快递员']] : []).concat(ctx.work && ctx.work.B && ctx.work.B.tour ? [['tour', '三丘田码头', '鼓浪屿导游']] : []).concat([['stall', '阿海烧烤', '夜市烤串']]), o = JB[d % JB.length];
      pool.push({k: 'job', target: o[0], n: 1, r: 30, t: `今天去${o[1]}上一个班（${o[2]}）`, atn: o[1] + ' · ' + o[2], d: '到店里的员工位（地上黄色圆牌）按 F 打卡上班，上完一个班就算'});}
    // 运动（玩法设计 12-04，sports.js 发 sport 事件）：上弦场 400 米 2 分钟内、点球大战进 3 个
    pool.push({k: 'run2min', n: 1, r: 30, t: '去上弦场跑一圈，2 分钟以内', atn: '厦大上弦场 · 跑道起跑线', d: '站上起跑线按 F 选 400 米；Shift 冲刺扣体力，体力 8 以下跑不动，要省着用'});
    pool.push({k: 'hoop10', n: 1, r: 30, t: '去体育馆投进 10 个球', atn: '体育馆篮球场 · 罚球线', d: '站到罚球线按 F：60 秒里先锁角度、再按住空格蓄力，进 10 个就算'});
    pool.push({k: 'swim50', n: 1, r: 30, t: '去厦门市游泳馆游一趟 50 米', atn: '厦门市游泳馆 · 出发台', d: '站到出发台旁按 F 选 50 米：← → 轮流按，踩在拍点上越游越快'});
    pool.push({k: 'dance1', n: 1, r: 25, t: '晚上去体育中心广场跳一支广场舞', atn: '体育中心广场 · 广场舞', d: '19:00 – 21:00 阿姨们在跳，站到最后一排后面按 F，跟着箭头按方向键'});
    pool.push({k: 'pk3', n: 1, r: 30, t: '在上弦场点球大战踢进 3 个', atn: '上弦场足球场 · 点球点', d: '站到点球点按 F：选格子，按住空格蓄力，在绿区松开'});
    pool.push({k: 'cruise_photo', n: 3, r: 30, t: '在邮轮上拍 3 张照片', atn: '东渡邮轮中心', d: '船头、观景台船名牌、船尾救生圈墙、两舷望远镜，走近按 F'});
    // 地铁 1 号线（地铁第二部分）：从 A 站坐到 B 站（至少隔一站），在 A 站上车、B 站下车就算
    {const MS = ['镇海路', '中山公园', '将军祠', '文灶', '湖滨东路', '莲坂', '莲花路口', '吕厝'], a = Math.floor(rnd(7) * MS.length), cand = MS.map((_, i) => i).filter(i => Math.abs(i - a) >= 2), b = cand[Math.floor(rnd(8) * cand.length)];
      pool.push({k: 'metro', target: MS[a] + '→' + MS[b], n: 1, r: 30, t: `坐地铁从${MS[a]}站到${MS[b]}站`, atn: MS[a] + '站', d: `在${MS[a]}站闸机刷码进站，到${MS[b]}站下车`});}
    pool.push({k: 'buy', target: 'xb', n: 2, r: 30, t: '买两盒馅饼当手信'});
    if (ctx.content && ctx.content.dailyPick) pool.push(...ctx.content.dailyPick(rnd, S.stamps));   // 外包文案：每日委托扩充
    // 室内场景委托：只用各场景已经发出的事件。每天只放 1 条候选进池子（和打卡委托一样），大约三天抽中一次（atn = 目标地点名，任务追踪拿它找光柱位置）
    pool.push(Object.assign({n: 1, indoor: true}, INDOOR[Math.floor(rnd(5) * INDOOR.length)]));
    const pick = [Object.assign({c: 0, done: false, n: 1}, MALLSHOP[Math.floor(rnd(6) * MALLSHOP.length)])]; const idx = pool.map((_, i) => i); for (let j = idx.length - 1; j > 0; j--) {const k = Math.floor(rnd(100 + j) * (j + 1)); [idx[j], idx[k]] = [idx[k], idx[j]];}
    for (const i of idx) {if (pick.length < 3 && !pick.some(p => p.k === pool[i].k) && !(pool[i].indoor && pick.some(p => p.indoor)) && !(pool[i].door === '世茂商场' && pick.some(p => p.door === '世茂商场'))) pick.push(Object.assign({c: 0, done: false}, pool[i]));}
    notice = ''; S.tasks = {d, list: pick, bonus: BONUS, bonusPaid: false}; save();
  }
  function refresh() {
    if (!S.tasks || S.tasks.d !== day() || !Array.isArray(S.tasks.list) || S.tasks.list.length !== 3) newTasks();
    if (S.tasks.bonus == null) {S.tasks.bonus = BONUS; S.tasks.bonusPaid = false; save();}   // 沿用今天旧委托、已到账的单条奖励和进度。
    return S.tasks;
  }
  function tick() {
    const s = refresh(); if (s.bonusPaid || !s.list.every(t => t.done)) return;
    s.bonusPaid = true; save(); W.add(BONUS, '今日委托 · 全部完成奖励');
    notice = '今日三条委托已完成 · 额外奖励 ¥' + BONUS; ctx.toast && ctx.toast('今日委托全部完成！', notice);
  }
  function notify(t, bonus) {
    const title = bonus ? '今日委托全部完成！' : '今日委托完成！', text = `${t.t} · 奖励 ¥${t.r}` + (bonus ? ` · 全部完成额外 +¥${BONUS}` : '');
    notice = text;
    if (ctx.quests && ctx.quests.banner) ctx.quests.banner(title, t.t, t.r + (bonus ? BONUS : 0), bonus ? '三条都完成了，明天再来逛厦门' : '奖励已到账，手机任务里能看下一条');
    else if (ctx.toast) ctx.toast(title, text);   // 完成只出一张通知，避免大字toast叠在橙色标题上。
  }
  function progress(k, target) {
    const tasks = refresh(), paid = [];
    for (const t of tasks.list) {
      if (t.done || t.k !== k || (t.target && t.target !== target)) continue;
      t.c = Math.min(t.n, (t.c || 0) + 1); if (t.c >= t.n) {t.done = true; paid.push(t);}
    }
    const bonus = paid.length && !tasks.bonusPaid && tasks.list.every(t => t.done);
    if (bonus) tasks.bonusPaid = true;
    save();   // 先记完成标记，钱包记账会同步刷新手机，不能重入后重复发钱。
    for (const t of paid) W.add(t.r, '委托完成 · ' + t.t);
    if (bonus) W.add(BONUS, '今日委托 · 全部完成奖励');
    for (let i = 0; i < paid.length; i++) notify(paid[i], !!bonus && i === paid.length - 1);
    if (paid.length) ctx.emit && ctx.emit('daily_done', {day: tasks.d, count: tasks.list.filter(t => t.done).length, bonus: !!bonus});
    if (ctx.quests && ctx.quests.renderTrack) ctx.quests.renderTrack();
    if (ctx.phoneUI && ctx.phoneUI.open && ctx.phoneUI.page === 'task') ctx.phoneUI.render();
  }
  refresh();
  ctx.on('taxi_done', () => progress('taxi')); ctx.on('food_done', () => progress('food')); ctx.on('stamp', n => progress('stamp', n));
  ctx.on('eat', id => progress('eat', id)); ctx.on('cable', () => progress('cable')); ctx.on('metro', id => progress('metro', id)); ctx.on('ferry', () => progress('ferry')); ctx.on('buy', id => progress('buy', id));
  ctx.on('buy', id => {if (MALL_DOLLS.includes(id)) progress('claw'); else if (/^盲盒·/.test(id)) progress('blind');});
  ctx.on('eat', id => {if (id === 'hotel_coffee') progress('skycafe');});
  for (const ev of ['eat', 'buy']) ctx.on(ev, id => {for (const m of MALLSHOP) if (m.ev === ev && m.re.test(id)) progress(m.k);});
  ctx.on('gift', o => progress('gift', o && o.npc));
  ctx.on('job_shift', o => {if (!o||o.quit||o.training||o.practice) return; progress('job', o.id); if (o.id === 'milktea' && o.stars >= 3) progress('job3');});
  ctx.on('sport', o => {if (!o) return; if (o.id === 'run' && o.dist === 400 && o.time <= 120) progress('run2min'); if (o.id === 'pk' && o.goals >= 3) progress('pk3'); if (o.id === 'hoop' && o.makes >= 10) progress('hoop10'); if (o.id === 'swim' && o.dist === 50) progress('swim50'); if (o.id === 'dance') progress('dance1');});
  ctx.on('cruise', a => {if (a === 'board') progress('cruise'); else if (a === 'voyage') progress('cruise_trip'); else if (a === 'photo') progress('cruise_photo');}); ctx.on('home', id => {if (id === 'bobing') progress('bobing');});
  ctx.on('pcscore', o => {if (o && PC_GOAL[o.id] && o.sc >= PC_GOAL[o.id]) progress('pcscore');});

  ctx.on('fish_catch', o => {if (o && o.id) progress('fish', o.spot);});
  ctx.on('photo', o => {if (!o || typeof o.where !== 'string') return; for (const t of refresh().list) if (t.k === 'photo' && o.where.includes(t.target)) progress('photo', t.target);});
  ctx.on('sea_trip', () => progress('sea'));

  const PLAY = {ferry: 'ferry', cable: 'cable', cruise: 'cruise', cruise_trip: 'cruise', cruise_photo: 'cruise', claw: 'claw', bobing: 'bobing', skycafe: 'obs', run2min: 'run', pk3: 'pk', hoop10: 'hoop60', swim50: 'swim', dance1: 'dance'};
  function playOf(t) {return t.play || (t.k === 'job' ? 'job_' + t.target : PLAY[t.k]);}
  function destination(t) {
    const id = playOf(t), p = id && ctx.play && ctx.play.resolve && ctx.play.resolve(id); if (p) return p;
    const kind = t.k === 'eat' ? 0 : t.k === 'buy' ? 1 : null;
    if (kind != null) {const s = (ctx.stalls || []).find(s => s.kind === kind); if (s) return {x: s.x, z: s.z, yaw: s.yaw || 0, n: s.name};}
    const at = ctx.quests && ctx.quests.placeOf && ctx.quests.placeOf(t.atn, t.door); if (at) return at;
    if (t.k === 'taxi' || t.k === 'food') return {x: -1490, z: -1505, n: '中山路步行街'};
    return null;
  }
  function go(index) {
    const t = refresh().list[index], P = ctx.play; if (!t) return false;
    if (!P) {ctx.toast && ctx.toast('去玩入口还在准备', '稍等片刻再点「带我去」'); return false;}
    const id = playOf(t);
    if (id) {if (!P.go(id)) return false; if (ctx.quests) ctx.quests.setTrack('daily:' + index); if (ctx.phoneUI) ctx.phoneUI.toggle(false); return true;}
    const at = destination(t); if (!at) {ctx.toast && ctx.toast('暂时找不到目的地', '稍等场景载入后再试，委托进度会保留'); return false;}
    if (!P.goTo(at)) return false;
    if (ctx.quests) ctx.quests.setTrack('daily:' + index);
    if (ctx.phoneUI) ctx.phoneUI.toggle(false);
    ctx.toast && ctx.toast('到了 · ' + (at.n || t.atn), t.k === 'taxi' ? '按 3 叫车，上车后手机「接单」里上线' : t.k === 'food' ? '按 4 骑电动车，手机「接单」里上线送外卖' : t.d || '按 F 交互，完成后奖励自动到账');
    return true;
  }
  function mapEntries(){const s=refresh();return s.list.flatMap((t,i)=>{const at=!t.done&&destination(t);return at?[{id:'daily:'+s.d+':'+i,x:at.x,z:at.z,n:'每日委托 · '+t.t,d:t.d||'按提示完成委托，奖励自动到账',reward:`金钱 · ¥${t.r}（${Math.min(t.c||0,t.n)} / ${t.n}）`,kind:'money',go:()=>{const now=refresh();return now.d===s.d&&!now.list[i]?.done&&go(i);}}]:[];});}
  function summaryHTML() {
    const s = refresh(), n = s.list.filter(t => t.done).length;
    return `<button class="xd-summary" data-xp="tab:daily"><span><b>今日委托</b><small>每日三件小事，逛逛厦门</small></span><strong>${n} / 3<small>全部完成额外 ¥${BONUS}</small></strong></button>`;
  }
  function phoneHTML() {
    const s = refresh(), n = s.list.filter(t => t.done).length, left = 1440 - ((clock() % 1440 + 1440) % 1440);
    return `<section class="xdaily" aria-label="今日委托"><div class="xd-head"><span><b>今日委托</b><small>第 ${s.d + 1} 天 · ${Math.floor(left / 60)} 小时 ${Math.floor(left % 60)} 分后刷新</small></span><strong>${n} / 3</strong></div>
<div class="xd-bonus${s.bonusPaid ? ' ok' : ''}"><b>${s.bonusPaid ? '✓ 全部完成奖励已到账' : '完成三条，再领一份奖励'}</b><strong>+¥${BONUS}</strong></div>
${notice ? `<div class="xd-notice" role="status">${esc(notice)}</div>` : ''}
${s.list.map((t, i) => `<article class="xq${t.done ? ' fin' : ''}"><div class="xq-top"><span class="xq-tag ${t.done ? 'ok' : 'k'}">${t.done ? '✓ 已完成' : '委托 ' + (i + 1)}</span><span class="xq-r">奖励 ¥${t.r}</span></div><h3 class="xq-t">${esc(t.t)}</h3><p class="xq-d">${esc(t.d || '按提示到目的地完成，奖励自动到账。')}</p><div class="xq-pg"><i><b style="width:${Math.min(100, (t.c || 0) / t.n * 100)}%"></b></i><span>${Math.min(t.c || 0, t.n)} / ${t.n}</span></div><div class="xq-f"><span class="xq-at">${esc(t.atn || (t.k === 'taxi' || t.k === 'food' ? '中山路 · 接单出发' : '厦门城市生活'))}</span></div><div class="xq-btn">${t.done ? `<span class="xq-paid">✓ 已到账 +¥${t.r}</span>` : `<button class="b2" data-xp="track:daily:${i}">追踪</button>`}<button class="b1" data-daily-go="${i}" aria-label="带我去：${esc(t.t)}">带我去 ›</button></div></article>`).join('')}
<div class="card tip">每个游戏日刷新三条；刷新网页不会重抽，奖励自动进钱包。完成的委托会留在这里，直到新的一天。</div></section>`;
  }
  const css = document.createElement('style'); css.textContent = `
#gphone .bd:has(>.xdaily)>.xp-hd{display:none}
.xd-summary,.xd-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}.xd-summary{width:100%;box-sizing:border-box;border:2px solid var(--ui-rim2);border-radius:var(--ui-r-s);background:var(--ui-cream);padding:12px;margin-bottom:12px;text-align:left;color:var(--ui-ink);font:inherit;cursor:pointer;box-shadow:0 3px 0 var(--ui-rim2)}
.xd-summary span,.xd-head span{min-width:0}.xd-summary b,.xd-head b{display:block;font-size:18px}.xd-summary small,.xd-head small{display:block;font-size:11px;line-height:1.5;color:var(--ui-text2)}.xd-summary strong{font-size:20px;text-align:right;flex-shrink:0}.xd-head{margin:12px 2px}.xd-head strong{font-size:26px;color:var(--ui-orange-t)}
.xd-bonus{display:flex;align-items:center;justify-content:space-between;gap:8px;border:2px solid var(--ui-rim2);border-radius:var(--ui-r-s);padding:12px;margin-bottom:12px;background:var(--ui-cream2);font-size:12px}.xd-bonus strong{font-size:20px;color:var(--ui-orange-t);white-space:nowrap}.xd-bonus.ok strong{color:var(--ui-mint-t)}.xd-notice{padding:10px;margin-bottom:12px;border:2px solid var(--ui-mint);border-radius:var(--ui-r-s);background:var(--ui-cream);font-size:12px;line-height:1.5}
.xdaily .xq-t{margin:8px 0;font-size:16px;overflow-wrap:anywhere}.xdaily .xq-d{margin:6px 0;color:var(--ui-text2)}.xdaily .xq-top{justify-content:space-between}.xdaily .xq-btn{align-items:center;flex-wrap:wrap}.xdaily button{min-height:40px;touch-action:manipulation}.xdaily button:focus-visible,.xd-summary:focus-visible{outline:3px solid var(--ui-sky);outline-offset:3px}.xd-summary:active{transform:translateY(3px);box-shadow:none}
@media(max-width:700px){#gphone.xp:has(.xdaily){right:12px;left:12px;width:auto;max-width:352px;margin:auto;bottom:12px;height:calc(100dvh - 24px)}}`;
  document.head.appendChild(css);
  // 手机重画时用委托序号（当天列表不重排）；所有传送都走去玩模块的忙碌检查和落点规则。
  const phone = document.getElementById('gphone');
  if (phone) phone.addEventListener('click', e => {const b = e.target.closest('[data-daily-go]'); if (!b) return; e.stopPropagation(); go(+b.dataset.dailyGo);}, true);
  return ctx.daily = {refresh, tick, progress, go, destination, mapEntries, phoneHTML, summaryHTML, state: () => JSON.parse(JSON.stringify(refresh()))};
}
