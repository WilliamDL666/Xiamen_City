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
export function makePlay(ctx) {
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
  const CRUISE_DEPS = [600, 840, 990, 1170, 1260];
  const cruiseNext = () => {const m = Math.floor(mday()); let best = null; for (const d of CRUISE_DEPS) {const w = ((d - m) % 1440 + 1440) % 1440; if (!best || w < best.w) best = {d, w};} return best;};
  const jobState = id => () => {const W = ctx.work, o = W && W.jobs && W.jobs().find(j => j.id === id); if (!o) return {open: false, txt: '还没开张'}; return o.open ? {open: true, txt: `营业中 · ${hm(o.hours[0])}–${hm(o.hours[1])}`} : {open: false, txt: `${hm(o.hours[0])} 开门`, wake: o.hours[0]};};
  const jobSpot = id => () => {const W = ctx.work, j = W && W.JOBS && W.JOBS.find(q => q.id === id); if (!j) return null; const s = (ctx.spots || []).find(q => q.name === j.shop + ' · ' + j.title); if (!s) return null;
    const at = (W.state().pos || {})[id] || j.st0; return {x: s.x, z: s.z, y: at && at.y != null ? at.y : undefined, yaw: s.yaw};};
  const ACTS = [
    // 出游
    // 坐邮轮：站到值机柜台前、往旁边让开 1.6 米（柜台正前面排着队）
    {cat: '出游', id: 'cruise', ic: '🛳️', n: '坐邮轮', d: '环鼓浪屿海上观光 ¥128 · 鹭江夜游 ¥168', where: '东渡邮轮中心 · 值机柜台', cruise: true,
      resolve: () => {const T = ctx.cruiseTerm; if (!T || !T.IA) return SPOT(/东渡邮轮中心/)(); const ck = T.IA.find(q => {try {return /船票|值机/.test(q.label()[0]);} catch (e) {return false;}}) || T.IA[1]; const [x, z] = T.toW(ck.s + 1.6, ck.t - 2), [fx, fz] = T.toW(ck.s, ck.t); return {x, z, y: T.g, yaw: Math.atan2(fx - x, fz - z)};},
      state: () => {const n = cruiseNext(); return n.w <= 75 ? {open: true, txt: `下一班 ${hm(n.d)} 开船 · 现在去值机`} : {open: false, txt: `下一班 ${hm(n.d)}（还有 ${Math.floor(n.w / 60)} 小时 ${n.w % 60} 分）`, wake: (n.d - 45 + 1440) % 1440};}},
    {cat: '出游', id: 'ferry', ic: '⛴️', n: '坐轮渡', d: '过鹭江去鼓浪屿（钢琴码头）', where: '轮渡码头', resolve: () => {const F = ctx._ferry; if (!F || !F.FST) return SPOT(/轮渡码头/)(); const [x, z] = F.FST[0].c; return {x, z, yaw: 0};}, state: () => ({open: true, txt: '05:45 首班 · 00:30 末班'})},
    {cat: '出游', id: 'cable', ic: '🚡', n: '坐索道', d: '钟鼓索道，坐缆车看海', where: '钟鼓索道下站', resolve: SPOT(/钟鼓索道/), state: () => ({open: true, txt: '随时能坐'})},
    {cat: '出游', id: 'metro', ic: '🚇', n: '坐地铁跨海', d: '地铁 1 号线，进闸下到站台等车', where: '最近的地铁站 · 站厅', resolve: () => {const P = ctx.__P, L = (ctx.metro && ctx.metro.stations) || []; let b = null, bd = 1e9; for (const t of L) {const d = P ? Math.hypot(t.x - P.x, t.z - P.z) : 0; if (d < bd) {bd = d; b = t;}} return b ? {x: b.x, z: b.z, y: b.HC, yaw: b.yaw || 0, n: b.name + '站'} : null;}, state: () => ({open: true, txt: '06:00–23:00'})},
    {cat: '出游', id: 'fountain', ic: '⛲', n: '白鹭洲音乐喷泉', d: '看满一首曲子能盖章', where: '白鹭洲公园', resolve: () => {const f = ctx.fountain; if (f && f.view) return {x: f.view[0], z: f.view[1], yaw: 0}; return SPOT(/白鹭洲/)();}, state: () => ({open: true, txt: '晚上最好看'})},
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
    {cat: '运动', id: 'run', ic: '🏃', n: '跑圈计时', d: '400 / 800 米，Shift 冲刺扣体力', where: '厦大上弦场 · 起跑线', resolve: SPOT(/跑道起跑线/)},
    {cat: '运动', id: 'pk', ic: '⚽', n: '点球大战', d: '5 个点球，守门员越到后面越会猜', where: '上弦场足球场 · 点球点', resolve: SPOT(/点球点/)},
  ];
  const val = v => typeof v === 'function' ? v() : v;
  const stateOf = a => {const s = a.state ? a.state() : {open: true, txt: ''}; if (a.home && !owned(a.home)) return Object.assign({}, s, {open: false, txt: '要先买下帝景苑', needHome: true}); return s;};

  // ---- 正在忙别的：先结束 ----
  function busy() {
    const m = ctx.getMode ? ctx.getMode() : 'walk';
    if (m === 'drive' || m === 'bike') return '先停车下车（停稳按 F）';
    const MR = ctx.metroRide; if (MR && MR.R && MR.R.aboard) return '正在坐地铁，先到站下车';
    if (ctx.work && ctx.work.cur && ctx.work.cur()) return '正在上班，先下班（Esc）';
    if (ctx.sport && ctx.sport.busy && ctx.sport.busy()) return '正在运动，先结束（Esc）';
    const CR = ctx.cruiseRide; if (CR && CR.state && (() => {const s = CR.state(); return s.onboard && s.st !== 'dock';})()) return '船正在开，靠港了再下船';
    if (document.body.classList.contains('xscene')) return '先把手上的小游戏玩完（Esc）';
    return null;
  }

  // ---- 传送 ----
  function teleport(t) {
    const sm = ctx.setMode || (window.__v2 && window.__v2.setMode); if (ctx.getMode && ctx.getMode() !== 'walk' && sm) sm('walk');
    const P = ctx.__P; if (!P) return;
    // 楼里、楼上、地下的点（帝景苑、商场、双子塔、地铁站厅）直接放过去：ctx.teleport 落在楼里会往外找空地，就被挪到楼外了
    if (t.y != null) {P.x = t.x; P.z = t.z; P.y = t.y; let n = 0; const keep = () => {if (++n > 10) return; if (Math.hypot(P.x - t.x, P.z - t.z) < .5) P.y = t.y; requestAnimationFrame(keep);}; requestAnimationFrame(keep);}
    else {if (ctx.teleport) ctx.teleport(t.x, t.z, t.yaw); P.y = ctx.ground(P.x, P.z);}
    P.yaw = t.yaw || 0; P.pitch = 0;
  }

  // 邮轮：值机 → 安检 → 登船口，地上光柱（任务指路 navTo）一路指过去
  let cruiseGuide = null;
  function guideCruise() {
    const T = ctx.cruiseTerm, Q = ctx.quests; if (!T || !Q || !Q.navTo) return;
    const pt = re => {const o = T.IA.find(q => {try {return re.test(q.label()[0]) || re.test(q.label()[1] || '');} catch (e) {return false;}}); return o ? T.toW(o.s, o.t) : null;};
    const ck = pt(/船票|值机/), sc = pt(/安检/), gate = pt(/^登船$/) || pt(/登船/);
    let step = -1; clearInterval(cruiseGuide);
    cruiseGuide = setInterval(() => {const s = T.state ? T.state() : {}, CR = ctx.cruiseRide, on = CR && CR.state && CR.state().onboard;
      const k = on ? 3 : s.cleared ? 2 : s.pass || (CR && CR.R && CR.R.tk) ? 1 : 0;
      if (k === step) return; step = k;
      if (k === 0 && ck) Q.navTo({x: ck[0], z: ck[1], n: '邮轮 · 值机柜台', d: '按 F 买船票、拿登船牌', r: 4});
      else if (k === 1 && sc) {Q.navTo({x: sc[0], z: sc[1], n: '邮轮 · 安检', d: '跟着光柱走，按 F 过安检', r: 4}); toast('下一步：安检', '跟着地上的光柱走，到 X 光机前按 F');}
      else if (k === 2 && gate) {Q.navTo({x: gate[0], z: gate[1], n: '邮轮 · 登船口 GATE 1', d: '南头登船口，按 F 上船', r: 4}); toast('下一步：登船口 GATE 1', '往南头走，到玻璃门前按 F 上船');}
      else if (k === 3) {Q.navTo(null); clearInterval(cruiseGuide); cruiseGuide = null; toast('上船啦', '甲板上有沙狐球、观景台、望远镜');}}, 500);
  }
  function arrive(a) {
    if (a.cruise) {guideCruise(); toast(`到了 · ${a.n}`, a.id === 'shuffle' ? '先在值机柜台买船票，上船后沙狐球在甲板上' : '值机柜台按 F 买船票 → 跟着光柱过安检 → 南头登船口');}
    else if (a.job) toast(`到了 · ${val(a.n)}`, '站进地上的黄圈按 F 打卡上班');
    else toast(`到了 · ${a.n}`, '按 F 开始');
  }
  function go(id, opts = {}) {
    const a = ACTS.find(q => q.id === id); if (!a) return;
    const b = busy(); if (b) {toast('先结束当前的事', b); return;}
    const st = stateOf(a);
    if (st.needHome && !opts.bought) {ask(`花 ¥6000 买下帝景苑？`, `${a.n}在帝景苑大平层里，买下就是你的家，钢琴、KTV、博饼都能玩`, [['买下帝景苑', () => {const r = ctx.homes && ctx.homes.buy('dijing'); if (r && r.ok) go(id, {bought: true}); else toast('没买成', (r && r.msg) || '钱不够');}], ['先不买', null]]); return;}
    if (!st.open && st.wake != null && !opts.now) {ask(`${a.n} · ${st.txt}`, '现在去还没开门，要不要等一等？', [[`等到开门（快进到 ${hm(st.wake)}）`, () => {const G0 = G(); if (G0 && G0.advance) G0.advance(until(st.wake)); go(id, {now: true});}], ['先过去看看', () => go(id, {now: true})]]); return;}
    const t = a.resolve && a.resolve(); if (!t) {toast(`${a.n}还找不到`, '那边还在搭，过一会儿再来'); return;}
    if (cruiseGuide && !a.cruise) {clearInterval(cruiseGuide); cruiseGuide = null; if (ctx.quests && ctx.quests.navTo) ctx.quests.navTo(null);}   // 换去别处：邮轮的带路光柱收掉
    close(); teleport(t); setTimeout(() => arrive(a), 400);
  }

  // =================== 界面（简单样式，和打工 App 一个风格）===================
  const st = document.createElement('style'); st.textContent = `#xplay{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:45;width:min(560px,94vw);max-height:86vh;display:none;flex-direction:column;border-radius:18px;background:rgba(255,250,240,.97);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 12px 36px rgba(0,0,0,.3);overflow:hidden}
#xplay h3{margin:14px 16px 6px;font-size:18px}#xplay .list,.xplay-ph{overflow:auto;padding:0 12px 12px}#xplay .list{flex:1}
.xpl-sec{margin:12px 4px 6px;font-weight:800;color:#c8553d}.xpl-it{display:flex;align-items:center;gap:10px;padding:10px 12px;margin-bottom:8px;border-radius:14px;background:#fff;box-shadow:0 2px 6px rgba(120,80,40,.08)}
.xpl-it .ic{font-size:26px;width:34px;text-align:center}.xpl-it .tx{flex:1;min-width:0}.xpl-it b{font-size:15px}.xpl-it small{display:block;color:#8a7a6a;font-size:12px;line-height:1.5}
.xpl-it em{font-style:normal;font-size:12px;padding:1px 8px;border-radius:9px;background:#e4f5ea;color:#2f7a55;margin-left:6px}.xpl-it em.off{background:#f6e7dc;color:#b0592e}
.xpl-it button{border:0;border-radius:12px;padding:8px 12px;font:inherit;font-weight:700;cursor:pointer;background:#e8612d;color:#fff;white-space:nowrap}
#xplay .ft{display:flex;justify-content:flex-end;padding:10px 12px;border-top:1px solid #eadfcc}#xplay .ft button{border:0;border-radius:12px;padding:8px 16px;font:inherit;font-weight:700;cursor:pointer;background:#f1e6d2;color:#6a4a2a}
#xplask{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;width:min(420px,90vw);padding:16px;border-radius:18px;background:#fffaf0;font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 12px 36px rgba(0,0,0,.35);display:none}
#xplask b{font-size:16px}#xplask p{color:#7a6a5a;margin:6px 0 12px}#xplask .bt{display:flex;flex-direction:column;gap:8px}#xplask button{border:0;border-radius:12px;padding:10px;font:inherit;font-weight:700;cursor:pointer;background:#e8612d;color:#fff}#xplask button.g{background:#f1e6d2;color:#6a4a2a}`;
  document.head.appendChild(st);
  const panel = document.createElement('div'); panel.id = 'xplay'; panel.className = 'panel'; document.body.appendChild(panel);
  const askEl = document.createElement('div'); askEl.id = 'xplask'; document.body.appendChild(askEl);
  let askActs = [];
  function ask(title, sub, opts) {askActs = opts; askEl.innerHTML = `<b>${title}</b><p>${sub}</p><div class="bt">${opts.map(([t], i) => `<button data-ask="${i}" class="${i ? 'g' : ''}">${t}</button>`).join('')}</div>`; askEl.style.display = 'block'; if (document.pointerLockElement) document.exitPointerLock();}
  askEl.addEventListener('click', e => {const b = e.target.closest('[data-ask]'); if (!b) return; e.stopPropagation(); askEl.style.display = 'none'; const f = askActs[+b.dataset.ask] && askActs[+b.dataset.ask][1]; if (f) f();});
  function listHTML() {
    let h = '', cat = '';
    for (const a of ACTS) {if (a.cat !== cat) {cat = a.cat; h += `<div class="xpl-sec">${cat}</div>`;}
      const s = stateOf(a); h += `<div class="xpl-it"><span class="ic">${a.ic}</span><div class="tx"><b>${val(a.n)}</b><em class="${s.open ? '' : 'off'}">${s.txt || (s.open ? '能玩' : '')}</em><small>${val(a.d)}</small><small>📍 ${val(a.where)}</small></div><button data-play-go="${a.id}">带我去</button></div>`;}
    return h;
  }
  function draw() {panel.innerHTML = `<h3>🎡 去玩 · 点「带我去」直接到能玩的地方</h3><div class="list">${listHTML()}</div><div class="ft"><button data-play-x="1">关上（Y / Esc）</button></div>`;}
  panel.addEventListener('click', e => {const b = e.target.closest('[data-play-go],[data-play-x]'); if (!b) return; e.stopPropagation(); if (b.dataset.playGo) go(b.dataset.playGo); else close();});
  let isOpen = false;
  function open() {if (isOpen) return; isOpen = true; draw(); panel.style.display = 'flex'; if (document.pointerLockElement) document.exitPointerLock(); if (window.xmUI && xmUI.hold) xmUI.hold('play');}
  function close() {if (!isOpen) return; isOpen = false; panel.style.display = 'none'; askEl.style.display = 'none'; if (window.xmUI && xmUI.release) xmUI.release('play');}
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && (isOpen || askEl.style.display === 'block')) {e.stopImmediatePropagation(); e.preventDefault(); if (askEl.style.display === 'block') askEl.style.display = 'none'; else close(); return;}
    if (e.code !== 'KeyY' || e.repeat) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    e.preventDefault(); isOpen ? close() : open();}, true);
  // 底栏按钮：放在「导览」后面
  (function addBtn(n = 0) {const bar = document.querySelector('#bar .grp [data-go]'); if (!bar) {if (n < 60) setTimeout(() => addBtn(n + 1), 500); return;}
    const b = document.createElement('button'); b.dataset.play = '1'; b.innerHTML = '<img src="../assets/ui/icons/star.png" alt="">去玩<kbd>Y</kbd>'; bar.after(b);
    b.addEventListener('click', e => {e.stopPropagation(); isOpen ? close() : open();});})();
  // 手机「去玩」App（主屏图标在 phone_ui.js 的 APPS 里）
  ctx.phonePages = Object.assign(ctx.phonePages || {}, {play: {title: '去玩', html: () => `<div class="xplay-ph">${listHTML()}</div>`}});
  (function hookPhone(n = 0) {const ph = document.getElementById('gphone'); if (!ph) {if (n < 60) setTimeout(() => hookPhone(n + 1), 500); return;}
    ph.addEventListener('click', e => {const b = e.target.closest('[data-play-go]'); if (!b) return; e.stopPropagation(); if (ctx.phoneUI && ctx.phoneUI.open) ctx.phoneUI.toggle(false); go(b.dataset.playGo);}, true);})();

  return ctx.play = {open, close, go, list: () => ACTS.map(a => ({id: a.id, cat: a.cat, n: val(a.n), state: stateOf(a)}))};
}
