// 游戏系统（照设计稿）：手机（接单 / 钱包 / 打卡 / 美食 / 委托 / 背包 / 地图）、钱包收支、体力、小店、景点印章、每日委托
// 价格、奖励都是游戏内示意数值，可调
import {nearDoorOf} from './places.js?v=652';
import {FOOD_HD, STAMP_ART, SHOP_ART} from './ui_art.js?v=652';   // UI设计 12-03：用户生成的高清美食图、印章图（tools/v2/ui_art_export.py 导出）   // 打卡：站在景点大门口也算到了（G8）
export function makeGame(ctx, api) {
  const {ground} = ctx;
  const ride = api.ride, guide = api.guide;
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}},
    set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
  const W = ctx.wallet;
  const S = {st: store.get('stamina', 100), stamps: store.get('stamps', {}), food: store.get('foodbook', {}), bag: store.get('bag', {}), log: store.get('log', []), tasks: store.get('tasks', null)};
  const save = () => {store.set('stamina', Math.round(S.st)); store.set('stamps', S.stamps); store.set('foodbook', S.food); store.set('bag', S.bag); store.set('log', S.log); store.set('tasks', S.tasks);};
  const clock = () => ride.G.min, day = () => Math.floor(clock() / 1440), hhmm = m => {m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');};
  const toast = (a, b) => ctx.toast && ctx.toast(a, b || '');

  // ---------------- 事件、钱包收支 ----------------
  const L = {};
  ctx.on = (ev, f) => {(L[ev] = L[ev] || []).push(f);};
  ctx.emit = (ev, d) => {for (const f of L[ev] || []) f(d);};
  W.note = (amt, text) => {S.log.unshift({t: hhmm(clock()), d: day(), amt, text}); if (S.log.length > 60) S.log.length = 60; save(); if (phone.open) render();};
  const spend0 = W.spend.bind(W), add0 = W.add.bind(W);
  W.spend = (n, text) => {const ok = spend0(n); if (ok && text) W.note(-n, text); return ok;};
  W.add = (n, text) => {add0(n); if (text) W.note(n, text);};

  // ---------------- 界面：样式都在 ui.css（照 参考图/UI 的效果图） ----------------
  const UI = '../assets/ui/', IMG = n => `<img src="${UI}icons/${n}.png" alt="">`, ART = n => `${UI}img/${n}.png`;
  // 生图建模 12-03：美食 3D 图标（tools/v2/bld/food/food_all.py 渲染，256×256 透明底），点单、美食图鉴都用这个
  const FOODPIC = /^(scm|hst|tsd|hlj|ywt|rz|xb|yp|tea|water|tea2|ice|bun|mxh|jmy|bb|jch|yb|sgt|zwx|mc|nzt|fls|mjg|hxz|yrz)$/, FOODART = id => FOOD_HD.has(id) ? `${UI}food_hd/${id}.webp` : `${UI}food/${id}.png`;   // 有高清插画用插画，没有用 3D 小图标
  const money = n => n.toLocaleString('zh-CN');
  const pbar = (c, n, cls = '') => `<div class="pbar ${cls}"><i style="width:${Math.round(Math.min(1, n ? c / n : 0) * 100)}%"></i><span>${Math.min(c, n)} / ${n}</span></div>`;
  const el = h => {const d = document.createElement('div'); d.innerHTML = h.trim(); const n = d.firstChild; document.body.appendChild(n); return n;};
  const stEl = el(`<div id="gst" class="panel"><span>体力</span><div class="b"><i></i></div><span>100</span></div>`);
  const stampEl = el(`<div id="gstamp" class="panel"><div class="hd">盖章！</div><div class="s"><b></b></div><div class="t"></div><div class="pb"><i></i></div></div>`);
  const dayEl = el(`<div id="gday" class="panel"><div class="hd">新的一天</div><img src="${ART('newday')}" alt=""><div class="t"></div></div>`);
  const promptEl = el(`<div id="gprompt" class="panel"><kbd>F</kbd><div><span></span><small></small></div></div>`);
  const shopEl = el(`<div id="gshop" class="panel"></div>`);
  const phoneEl = el(`<div id="gphone"><div class="top"><button class="bk" aria-label="返回">‹</button><span class="tt"></span><span class="tm"></span></div><div class="bd"></div><div class="nav"><button data-go="home">${IMG('home')}<span>首页</span></button><button data-go="stamp">${IMG('stamp')}<span>打卡</span></button><button data-go="wallet">${IMG('wallet')}<span>钱包</span></button><button data-go="task">${IMG('task')}<span>任务</span></button><button data-go="map">${IMG('map')}<span>地图</span></button></div><div class="ft">Tab 收起手机 · Esc 关闭</div></div>`);
  if (ride.phone) ride.phone.remove();                                 // 旧的接单小卡片换成整部手机

  // ---------------- 体力 ----------------
  ctx.canRun = () => S.st > 8;
  // 体力上限：平时 100；运动完「神清气爽」（玩法设计 12-04，sports.js 调 fresh(分钟)）那段游戏时间里 110
  const stCap = () => 100 + ((S.fresh || 0) > clock() ? 10 : 0), fresh = mins => {S.fresh = Math.max(S.fresh || 0, clock() + mins); save();};
  const STAND_RATE = .6, STAND_CAP = 100, STAND_WAIT = 2;   // 站着不动：停下 2 秒后每秒 +0.6，一直回到 100（从 0 回满约 2 分 50 秒）
  let stillT = 0;
  {const c2 = document.createElement('style'); c2.textContent = '#gst.regen .b i{animation:xregen 1.2s ease-in-out infinite}@keyframes xregen{50%{filter:brightness(1.35) saturate(1.25)}}#gst.regen .b{box-shadow:0 0 0 2px rgba(47,191,134,.45),0 0 10px rgba(47,191,134,.55)}#gst.regen>span:last-child::after{content:"↑";margin-left:2px;color:#2fbf86;font-weight:900}'; document.head.appendChild(c2);}   // 「正在恢复」：条发亮 + 小箭头（样式之后交给 UI 美化）
  const REST_RATE = 1.5, REST_CAP = 80;        // 坐着休息（按摩椅、沙发、桑拿……）：每秒最多 +1.5，最多回到 80
  let lastP = null, stSave = 0, seaT = 0, seaNear = false;
  // 无限体力开关（用户要求，2026-11-30）：默认打开，存 xm.infStamina；网址带 ?stamina=normal 临时关掉（测试用）。
  // 打开时每帧把体力补满：跑步、跳跃、接单扣的都马上补回，「太累了」的判断也不会触发；体力数值和规则本身不改
  const INF_URL_OFF = /[?&]stamina=normal\b/.test(location.search);
  let infC = !INF_URL_OFF && store.get('infStamina', true) !== false;
  const infOn = () => infC;
  const infSet = v => {store.set('infStamina', !!v); infC = !INF_URL_OFF && !!v; infMark();};
  addEventListener('xm-infstamina', () => {infC = !INF_URL_OFF && store.get('infStamina', true) !== false; infMark();});   // 开始界面「设置」里切换后发这个事件
  ctx.infStamina = {on: infOn, set: infSet};
  const infEl = document.createElement('em'); infEl.textContent = '∞'; infEl.title = '无限体力：点一下切换';
  infEl.style.cssText = 'font-style:normal;font-weight:900;font-size:17px;line-height:1;color:#f08a2e;margin:0 2px 0 4px;cursor:pointer;pointer-events:auto';
  stEl.insertBefore(infEl, stEl.querySelector('span:last-child'));   // 放在数字前面（数字那个 span 要保持是最后一个）
  function infMark() {infEl.style.display = INF_URL_OFF ? 'none' : ''; infEl.style.opacity = infC ? 1 : .3; infEl.title = infC ? '无限体力：开（点一下关掉）' : '无限体力：关（点一下打开）';}
  infMark();
  infEl.addEventListener('click', e => {e.stopPropagation(); infSet(!infC); toast(infC ? '无限体力：开' : '无限体力：关', infC ? '跑步、跳跃、接单都不扣体力' : '体力照常消耗，站着歇、吃东西能回');});
  function stamina(dt) {
    const mode = ctx.getMode ? ctx.getMode() : 'fly';
    if (mode === 'walk' && ctx.__P) {
      const P = ctx.__P, cr = ctx.metroRide ? ctx.metroRide.R.carry : [0, 0], v = lastP ? Math.hypot(P.x - lastP[0] - cr[0], P.z - lastP[1] - cr[1]) / Math.max(dt, 1e-3) : 0; lastP = [P.x, P.z]; cr[0] = cr[1] = 0;   // 坐地铁时被车带着走的那段不算人在走（metro_ride.js 记的 carry）
      // 站着歇：停下满 2 秒后开始回，每秒 +0.6 回到 100；跑步扣、慢走微扣；在空中（跳跃）不算停下
      const still = v <= .5 && !P.air && !P.jT; stillT = still ? stillT + dt : 0;
      if (v > 4) S.st -= 2.6 * dt; else if (v > .5) S.st -= .06 * dt; else if (stillT >= STAND_WAIT && S.st < STAND_CAP) S.st = Math.min(STAND_CAP, S.st + STAND_RATE * dt);
      stEl.classList.toggle('regen', stillT >= STAND_WAIT && S.st < stCap());
    } else {lastP = null; stillT = 0; if (mode !== 'fly') S.st += .05 * dt;
      // 敞篷车海边兜风（玩法设计 2026-11-30）：离海 150 米内、车速 30 km/h 以上，每秒 +0.4，回到 90 为止；离海判断每秒算一次（周围 8 个点有没有海）
      const fx = mode === 'drive' && ctx.carFx ? ctx.carFx() : null, DS = ctx.drive && ctx.drive.S; let breeze = false;
      if (fx && fx.breeze && DS && Math.abs(DS.v) > 8.3) {seaT -= dt; if (seaT <= 0) {seaT = 1; seaNear = false; for (let k = 0; k < 8 && !seaNear; k++) {const a = k / 8 * 6.283; if (ctx.ground(DS.x + Math.cos(a) * 150, DS.z + Math.sin(a) * 150) < .3) seaNear = true;}}
        if (seaNear && S.st < 90) {S.st = Math.min(90, S.st + .4 * dt); breeze = true;}}
      stEl.classList.toggle('regen', breeze);}
    const cap = stCap(); S.st = Math.max(0, Math.min(cap, S.st));
    if (infC) {S.st = cap; stEl.classList.remove('regen');}   // 无限体力：保持满格
    stEl.querySelector('i').style.width = (S.st / cap * 100) + '%'; stEl.title = cap > 100 ? '神清气爽：体力上限 +10' : ''; stEl.querySelector('.b').classList.toggle('low', S.st < 20);
    stEl.querySelector('span:last-child').textContent = Math.round(S.st);
    stSave += dt; if (stSave > 5) {stSave = 0; save();}
  }

  // ---------------- 景点印章：走到导览里的景点附近自动盖章；盖满一个片区发奖金 ----------------
  const ITEMS = (guide.items || []).filter(o => !o.nostamp);   // 地铁站只做导航目的地，不算印章（nostamp）
  const CATS = [...new Set(ITEMS.map(o => o.cat))];
  let stampT = 0, stampShow = 0;
  // 弹窗排队（UI设计 v=369）：有 xmUI.popup 就排队一张一张出（点一下跳过），没有就照旧直接出
  const pop = (o, fb) => {const P = window.xmUI && window.xmUI.popup; if (P) P(o); else fb();};
  function showStamp(name, sub, got, all) {
    const run = () => {const sa = STAMP_ART[name], se = stampEl.querySelector('.s'); se.classList.toggle('img', !!sa); se.style.backgroundImage = sa ? `url(${UI}stamp/${sa}.png)` : '';   /* UI设计：有印章图就盖图 */ stampEl.querySelector('.s b').textContent = name.length > 6 ? name.slice(0, 6) : name; stampEl.querySelector('.t').textContent = sub; stampEl.querySelector('.pb i').style.width = Math.round((got || 0) / (all || 1) * 100) + '%';
      stampEl.style.opacity = 1; stampEl.classList.remove('on'); void stampEl.offsetWidth; stampEl.classList.add('on');};
    pop({el: stampEl, ms: 2600, show: run, hide: () => {stampEl.style.opacity = 0;}}, () => {run(); stampShow = 3.2;});}
  let dayShow = 0;
  function showDay() {const run = () => {dayEl.querySelector('.t').innerHTML = `第 <b class="n1">${day() + 1}</b> 天 · 手机里有 <b class="n2">${S.tasks ? S.tasks.list.length : 3}</b> 个新委托`; dayEl.classList.add('on');};
    pop({el: dayEl, key: 'day', ms: 3400, show: run, hide: () => dayEl.classList.remove('on')}, () => {run(); dayShow = 4;});}
  function stampStep(dt) {
    if (stampShow > 0) {stampShow -= dt; if (stampShow <= 0) stampEl.style.opacity = 0;}
    if (dayShow > 0) {dayShow -= dt; if (dayShow <= 0) dayEl.classList.remove('on');}
    stampT -= dt; if (stampT > 0) return; stampT = 1;
    const mode = ctx.getMode ? ctx.getMode() : 'fly'; if (mode === 'fly') return;
    const p = mode === 'drive' ? ctx.drive.S : ctx.__P; if (!p) return;
    for (const o of ITEMS) {
      if (S.stamps[o.n] || o.manual) continue;   // manual：要做完某件事才盖（比如坐地铁跨海段），不靠走到附近
      if (Math.hypot(p.x - o.x, p.z - o.z) > 90 && !nearDoorOf(o.n, p.x, p.z)) continue;   // 大楼的门口可能离楼中心超过 90 米（厦门站南门约 170 米），站在门口也算
      S.stamps[o.n] = day() + 1;
      const inCat = ITEMS.filter(q => q.cat === o.cat), got = inCat.filter(q => S.stamps[q.n]).length;
      showStamp(o.n, `${o.cat}  ${got} / ${inCat.length}`, got, inCat.length);
      W.add(10 * (ctx.stampMul ? ctx.stampMul() : 1), '景点打卡 · ' + o.n);   // 复古小圆车：打卡奖励翻倍
      if (got === inCat.length) {W.add(100, '集齐片区 · ' + o.cat); pop({ms: 2400, show: () => toast('集齐 ' + o.cat + '！', '奖励 ¥100')}, () => setTimeout(() => toast('集齐 ' + o.cat + '！', '奖励 ¥100'), 2600));}
      ctx.emit('stamp', o.n); save(); if (phone.open) render();
      break;
    }
  }

  // 手动盖章（地铁跨海段到集美学村时调）：和走到景点自动盖章一样发钱、算片区、发 stamp 事件
  function stampAt(n) {const o = ITEMS.find(q => q.n === n); if (!o || S.stamps[n]) return false; S.stamps[n] = day() + 1;
    const inCat = ITEMS.filter(q => q.cat === o.cat), got = inCat.filter(q => S.stamps[q.n]).length; showStamp(o.n, `${o.cat}  ${got} / ${inCat.length}`, got, inCat.length); W.add(10 * (ctx.stampMul ? ctx.stampMul() : 1), '景点打卡 · ' + o.n);
    if (got === inCat.length) {W.add(100, '集齐片区 · ' + o.cat); pop({ms: 2400, show: () => toast('集齐 ' + o.cat + '！', '奖励 ¥100')}, () => setTimeout(() => toast('集齐 ' + o.cat + '！', '奖励 ¥100'), 2600));}
    ctx.emit('stamp', o.n); save(); if (phone.open) render(); return true;}

  // ---------------- 小店：走到临街店面门口按 F 进店 ----------------
  const FOOD = [
    {id: 'scm', n: '沙茶面', m: '面', d: '沙茶汤底，加大肠、鱿鱼', st: 35, p: 25, c: '#c8622e'},
    {id: 'hst', n: '花生汤', m: '汤', d: '花生炖到入口即化，甜', st: 15, p: 8, c: '#c49a62'},
    {id: 'tsd', n: '土笋冻', m: '冻', d: '配酱油、芥末、蒜蓉', st: 10, p: 10, c: '#8d8a72'},
    {id: 'hlj', n: '海蛎煎', m: '煎', d: '海蛎、鸡蛋、地瓜粉', st: 25, p: 20, c: '#c08a3a'},
    {id: 'ywt', n: '鱼丸汤', m: '丸', d: '鲨鱼丸，汤清', st: 15, p: 12, c: '#5f8f9f'},
    {id: 'rz', n: '烧肉粽', m: '粽', d: '五花肉、香菇、蛋黄', st: 30, p: 15, c: '#7a7a3a'},
    // 生图建模 12-03：补齐厦门代表小吃（都有 3D 模型和图标，assets/bld/food/、assets/ui/food/）；价格照街边常见价
    {id: 'mxh', n: '面线糊', m: '糊', d: '米灰的糊，加油条、大肠、醋肉', st: 20, p: 10, c: '#d8c7a2'},
    {id: 'jmy', n: '姜母鸭', m: '鸭', d: '砂锅焖的，姜片多，油亮', st: 40, p: 38, c: '#5a2c16'},
    {id: 'bb', n: '厦门薄饼', m: '卷', d: '薄饼皮卷包菜、豆干、虾仁、浒苔', st: 20, p: 10, c: '#f1e6c8'},
    {id: 'jch', n: '韭菜盒', m: '盒', d: '油炸的圆饼，韭菜馅', st: 12, p: 5, c: '#d4923c'},
    {id: 'yb', n: '芋包', m: '芋', d: '芋头皮，蒸的，蘸甜辣酱', st: 15, p: 8, c: '#a99aa6'},
    {id: 'sgt', n: '四果汤', m: '冰', d: '冰沙糖水，石花、果冻、红豆', st: 12, p: 12, c: '#e3cf9a'},
    {id: 'zwx', n: '炸五香', m: '卷', d: '腐皮卷肉，炸得金黄', st: 22, p: 15, c: '#b8742e'},
    {id: 'mc', n: '叶氏麻糍', m: '糍', d: '滚满黑芝麻粉、花生粉', st: 12, p: 10, c: '#55504a'},
    {id: 'mjg', n: '满煎糕', m: '糕', d: '厚煎饼对折，夹花生糖', st: 15, p: 6, c: '#c8883a'},
    {id: 'hxz', n: '海鲜粥', m: '粥', d: '白粥，虾、花蛤、芹菜', st: 30, p: 28, c: '#f1ead8'},
    {id: 'yrz', n: '鸭肉粥', m: '粥', d: '鸭肉片、炸葱酥，配油条', st: 25, p: 15, c: '#e4d2ac'}];
  const GIFT = [
    {id: 'xb', n: '馅饼', m: '饼', d: '一盒六个，绿豆馅', p: 30, c: '#c8964a'},
    {id: 'yp', n: '鱼皮花生', m: '花', d: '一袋，外脆里香', p: 18, c: '#b07a40'},
    {id: 'tea', n: '铁观音', m: '茶', d: '一罐', p: 60, c: '#4f7a3a'},
    {id: 'card', n: '明信片', m: '信', d: '鼓浪屿风景一套', p: 15, c: '#3f7faf'},
    {id: 'nzt', n: '牛轧糖', m: '糖', d: '一盒，花生牛轧', p: 35, c: '#f4efe4'},
    {id: 'fls', n: '凤梨酥', m: '酥', d: '一盒八个', p: 40, c: '#e2a54c'}];
  const SNACK = [
    {id: 'water', n: '矿泉水', m: '水', d: '一瓶', st: 6, p: 3, c: '#4fa8d8'},
    {id: 'tea2', n: '奶茶', m: '奶', d: '珍珠奶茶，少糖', st: 12, p: 15, c: '#b98a6a'},
    {id: 'ice', n: '冰棍', m: '冰', d: '绿豆冰棍', st: 8, p: 4, c: '#7cc8a8'},
    {id: 'bun', n: '包子', m: '包', d: '两个肉包', st: 18, p: 6, c: '#d8b88a'}];
  const SHOPK = [{n: '小吃店', items: FOOD}, {n: '手信店', items: GIFT}, {n: '便利店', items: SNACK}];
  let shopNear = null, shopT = 0, shopOpen = null;
  const segD = (px, pz, ax, az, bx, bz) => {const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)); return [Math.hypot(ax + dx * t - px, az + dz * t - pz), t];};
  function findShop(P) {
    // 固定的小吃摊（stalls.js，比如主线沙茶面的中山路摊）先查：站在摊前就是它
    for (const s of ctx.stalls || []) if (Math.hypot(P.x - s.x, P.z - s.z) < s.r) return {key: s.key, kind: s.kind, where: s.where, name: s.name};
    let best = null, bd = 2.8;
    for (const c of ctx.city.chunks || []) {
      if (!c.d || Math.abs(c.cx - P.x) > 200 || Math.abs(c.cz - P.z) > 200) continue;
      for (const b of c.d.b || []) {
        if (!b.f || !b.f.length || b.h < 6.5) continue;
        const p = b.p, n = p.length; if (Math.abs(p[0][0] - P.x) > 80 || Math.abs(p[0][1] - P.z) > 80) continue;
        let cx = 0, cz = 0; for (const q of p) {cx += q[0]; cz += q[1];} cx /= n; cz /= n;
        for (const k of b.f) {
          const [ax, az] = p[k], [bx, bz] = p[(k + 1) % n], [d] = segD(P.x, P.z, ax, az, bx, bz);
          if (d >= bd) continue;
          const mx = (ax + bx) / 2, mz = (az + bz) / 2; if ((P.x - mx) * (mx - cx) + (P.z - mz) * (mz - cz) < 0) continue;   // 要站在店门外那一侧
          bd = d; best = {key: Math.round(b.k * 1000) + ':' + k, kind: Math.floor(b.k * 977 + k) % 3, where: ctx.whereAmI ? ctx.whereAmI(mx, mz).split(' · ')[0] : ''};
        }
      }
    }
    return best;
  }
  function shopStep(dt) {
    const mode = ctx.getMode ? ctx.getMode() : 'fly';
    if (mode !== 'walk' || !ctx.__P) {shopNear = null; if (!shopOpen) promptEl.style.display = 'none'; return;}
    shopT -= dt; if (shopT < 0) {shopT = .25; shopNear = findShop(ctx.__P);}
    if (shopOpen) {if (!shopNear || shopNear.key !== shopOpen.key) closeShop(); promptEl.style.display = 'none'; return;}
    if (shopNear) {const K = SHOPK[shopNear.kind]; promptEl.style.display = 'flex'; promptEl.querySelector('span').textContent = shopNear.name ? '点单：' + shopNear.name : '进店：' + K.n; promptEl.querySelector('small').textContent = K.items.slice(0, 3).map(i => i.n).join('、') + '……';}
    else promptEl.style.display = 'none';
  }
  function openShop() {
    if (!shopNear) return; shopOpen = shopNear; const K = SHOPK[shopNear.kind];
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    const pic = i => FOODPIC.test(i.id) || FOOD_HD.has(i.id) ? `<img class="pic" src="${FOODART(i.id)}" alt="">` : `<span class="ic" style="background:${i.c}">${i.m}</span>`;
    const SB = ['shop_snack', 'shop_gift', 'shop_conv'][shopNear.kind], hasB = SHOP_ART.has(SB); shopEl.classList.toggle('bn', hasB);   // UI设计：小吃店 / 手信店 / 便利店门头横幅（assets/ui/shop/），没有就用条纹遮阳篷
    shopEl.innerHTML = `<button class="back">‹ 返回</button><div class="aw${hasB ? ' img' : ''}"${hasB ? ` style="background-image:url(../assets/ui/shop/${SB}.webp)"` : ''}></div><div class="hd"><h2>${shopNear.name || K.n + ' · ' + (shopNear.where || '街边')}</h2></div><div class="mn">¥ ${money(W.money)}</div>
<div class="grid">${K.items.map(i => `<div class="it">${i.st && !S.food[i.id] ? '<span class="new">新</span>' : ''}${pic(i)}<div class="tx"><div class="nm">${i.n}</div><div class="ds">${i.d}</div><span class="ef ${i.st ? '' : 'bag'}">${i.st ? '体力 +' + i.st : '放进背包'}</span></div><div class="by"><span class="pr">¥ ${i.p}</span><button class="bb" data-id="${i.id}">买</button></div></div>`).join('')}</div>
<div class="ft"><span class="msg"></span><span>${shopNear.kind === 1 ? '带点什么回去' : '来点什么'} · 价格是游戏内示意价 · <kbd>Esc</kbd> 离开</span></div>`;
    shopEl.querySelector('.back').addEventListener('click', closeShop);
    shopEl.style.display = 'flex';
    shopEl.querySelectorAll('.bb').forEach(b => b.addEventListener('click', () => buy(K.items.find(i => i.id === b.dataset.id), K.n)));
  }
  function closeShop() {shopOpen = null; shopEl.style.display = 'none';}
  function buy(it, shopName) {
    const msg = shopEl.querySelector('.msg');
    if (!W.spend(it.p, shopName + ' · ' + it.n)) {msg.className = 'msg bad'; msg.textContent = `钱不够：要 ¥${it.p}，手里 ¥${W.money}`; return;}
    msg.className = 'msg ok';
    if (it.st) {const first = !S.food[it.id]; S.food[it.id] = (S.food[it.id] || 0) + 1; S.st = Math.min(stCap(), S.st + it.st); msg.textContent = `${it.n}，好吃！体力 +${it.st}` + (first ? ' · 记进美食图鉴' : ''); ctx.emit('eat', it.id);}
    else {S.bag[it.id] = (S.bag[it.id] || 0) + 1; msg.textContent = `${it.n} 放进背包了（共 ${S.bag[it.id]} 份）`; ctx.emit('buy', it.id);}
    shopEl.querySelector('.mn').textContent = '¥ ' + money(W.money); save();
  }

  // ---------------- 每日委托：每个游戏日 3 个，完成就发钱 ----------------
  const ALLF = [...FOOD, ...SNACK];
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
    {const f = FOOD[Math.floor(rnd(4) * FOOD.length)]; pool.push({k: 'eat', target: f.id, n: 1, r: 20, t: '尝一尝' + f.n});}
    pool.push({k: 'cable', n: 1, r: 25, t: '坐一趟钟鼓索道'});
    pool.push({k: 'ferry', n: 1, r: 25, t: '坐轮渡去一趟鼓浪屿'});
    // 邮轮（玩法设计 12-03，cruise_ride.js）：坐完一整趟（环岛、夜游都算）；在船上拍照（拍照点、望远镜都算）
    pool.push({k: 'cruise_trip', n: 1, r: 40, t: '坐一趟「鼓浪屿号」邮轮', atn: '东渡邮轮中心', d: '值机柜台买票（环岛 ¥128 / 夜游 ¥168），坐完一整趟回到东渡码头就算；船上按住 Shift 能快进'});
    // 送手信（玩法设计 12-03，gifts.js）：按日子轮到四个熟人里的一个
    {const NP = [['lin', '林阿姨', '轮渡码头售票口', '轮渡码头 · 林阿姨'], ['zhou', '小周', '钟鼓索道下站', '钟鼓索道 · 小周'], ['xu', '老许', '胡里山炮台门口', '胡里山炮台 · 老许'], ['qin', '阿琴', '鼓浪屿龙头路口', '龙头路 · 阿琴']], o = NP[d % 4];   // atn = gifts.js 登记的落脚点名
      pool.push({k: 'gift', target: o[0], n: 1, r: 30, t: `带一份手信给${o[1]}`, atn: o[3], d: `${o[1]}在${o[2]}，走近按 F 送手信（馅饼、铁观音、牛轧糖、明信片……都行）`});}
    // 打工（玩法设计 12-03，jobs.js）：按日子轮到一个开放的岗位；atn = jobs.js 登记的落脚点名（店名 · 岗位名）
    {const JB = [['milktea', '鹭岛茶语', '奶茶店员'], ['cook', '月华沙茶面', '后厨']].concat(ctx.work && ctx.work.B && ctx.work.B.waiter ? [['waiter', '月华沙茶面', '服务员']] : []).concat(ctx.work && ctx.work.B && ctx.work.B.courier ? [['courier', '鹭岛快递驿站', '快递员']] : []).concat(ctx.work && ctx.work.B && ctx.work.B.tour ? [['tour', '三丘田码头', '鼓浪屿导游']] : []).concat([['stall', '阿海烧烤', '夜市烤串']]), o = JB[d % JB.length];
      pool.push({k: 'job', target: o[0], n: 1, r: 30, t: `今天去${o[1]}上一个班（${o[2]}）`, atn: o[1] + ' · ' + o[2], d: '到店里的员工位（地上黄色圆牌）按 F 打卡上班，上完一个班就算'});}
    // 运动（玩法设计 12-04，sports.js 发 sport 事件）：上弦场 400 米 2 分钟内、点球大战进 3 个
    pool.push({k: 'run2min', n: 1, r: 30, t: '去上弦场跑一圈，2 分钟以内', atn: '厦大上弦场 · 跑道起跑线', d: '站上起跑线按 F 选 400 米；Shift 冲刺扣体力，体力 8 以下跑不动，要省着用'});
    pool.push({k: 'hoop10', n: 1, r: 30, t: '去体育馆投进 10 个球', atn: '体育馆篮球场 · 罚球线', d: '站到罚球线按 F：60 秒里先锁角度、再按住空格蓄力，进 10 个就算'});
    pool.push({k: 'swim50', n: 1, r: 30, t: '去体育中心游泳馆游一趟 50 米', atn: '体育中心游泳馆 · 出发台', d: '站到出发台旁按 F 选 50 米：← → 轮流按，踩在拍点上越游越快'});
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
    const pick = [Object.assign({c: 0, done: false, n: 1}, MALLSHOP[Math.floor(rnd(6) * MALLSHOP.length)])]; const idx = pool.map((_, i) => i).sort((a, b) => rnd(10 + a) - rnd(10 + b));
    for (const i of idx) {if (pick.length < 3 && !pick.some(p => p.k === pool[i].k) && !(pool[i].indoor && pick.some(p => p.indoor)) && !(pool[i].door === '世茂商场' && pick.some(p => p.door === '世茂商场'))) pick.push(Object.assign({c: 0, done: false}, pool[i]));}
    S.tasks = {d, list: pick}; save();
  }
  if (!S.tasks || S.tasks.d !== day()) newTasks();
  function progress(k, target) {
    if (!S.tasks) return;
    for (const t of S.tasks.list) {
      if (t.done || t.k !== k || (t.target && t.target !== target)) continue;
      t.c++;
      if (t.c >= t.n) {t.done = true; W.add(t.r, '委托完成 · ' + t.t); pop({ms: 2400, show: () => toast('委托完成！', t.t + ' · 奖励 ¥' + t.r)}, () => setTimeout(() => toast('委托完成！', t.t + ' · 奖励 ¥' + t.r), 1200));}
    }
    save(); if (phone.open) render();
  }
  ctx.on('taxi_done', () => progress('taxi')); ctx.on('food_done', () => progress('food')); ctx.on('stamp', n => progress('stamp', n));
  ctx.on('eat', id => progress('eat', id)); ctx.on('cable', () => progress('cable')); ctx.on('metro', id => progress('metro', id)); ctx.on('ferry', () => progress('ferry')); ctx.on('buy', id => progress('buy', id));
  ctx.on('buy', id => {if (MALL_DOLLS.includes(id)) progress('claw'); else if (/^盲盒·/.test(id)) progress('blind');});
  ctx.on('eat', id => {if (id === 'hotel_coffee') progress('skycafe');});
  for (const ev of ['eat', 'buy']) ctx.on(ev, id => {for (const m of MALLSHOP) if (m.ev === ev && m.re.test(id)) progress(m.k);});
  ctx.on('gift', o => progress('gift', o && o.npc));
  ctx.on('job_shift', o => progress('job', o && o.id));
  ctx.on('sport', o => {if (!o) return; if (o.id === 'run' && o.dist === 400 && o.time <= 120) progress('run2min'); if (o.id === 'pk' && o.goals >= 3) progress('pk3'); if (o.id === 'hoop' && o.makes >= 10) progress('hoop10'); if (o.id === 'swim' && o.dist === 50) progress('swim50'); if (o.id === 'dance') progress('dance1');});
  ctx.on('cruise', a => {if (a === 'board') progress('cruise'); else if (a === 'voyage') progress('cruise_trip'); else if (a === 'photo') progress('cruise_photo');}); ctx.on('home', id => {if (id === 'bobing') progress('bobing');});
  ctx.on('pcscore', o => {if (o && PC_GOAL[o.id] && o.sc >= PC_GOAL[o.id]) progress('pcscore');});

  // ---------------- 统一消费 / 休息 / 睡觉：商场、酒店、豪宅、邮轮等所有场景都走这里 ----------------
  // consume({n 名称, p 价格, st 体力, kind 'food'|'bag', id, d 描述, where 记账前缀, key 限额键, daily 每天几次, cd 冷却(游戏分钟), mins 花掉的游戏分钟, cap 体力上限})
  //   → {ok, why: 'money'|'daily'|'cd', msg, gain, count}；先查限额，再扣钱，最后加体力 / 记图鉴 / 进背包 / 发事件
  // rest(dt, rate)：坐着持续回体力（rate<0 是健身消耗），每秒最多 +REST_RATE，最多回到 REST_CAP
  // sleep()：体力回满，游戏时钟推进到第二天 07:30（夜里睡）或当天 18:30（白天午睡）；睡完 6 小时内睡不着
  const ITEMX = store.get('itemx', {});            // 场景里出现的新吃食 / 物品：id → {n, d, st}，图鉴和背包页拿来显示名字
  const LIM = store.get('limits', {d: -1, n: {}, t: {}});
  const limSave = () => store.set('limits', LIM);
  const limDay = () => {if (LIM.d !== day()) {LIM.d = day(); LIM.n = {};}};
  const isNight = () => {const h = (((clock() % 1440) + 1440) % 1440) / 60; return h >= 19 || h < 5;};
  const advance = mins => {if (typeof mins !== 'number' || !isFinite(mins)) {console.warn('game.advance 收到非数字，忽略', mins); return;} ride.G.min += mins; try {localStorage.setItem('xm.clock', JSON.stringify(ride.G.min));} catch (e) {}};
  function limCheck(o) {
    const k = o.key || ((o.where || '') + '·' + o.n); limDay();
    if (o.daily && (LIM.n[k] || 0) >= o.daily) return {ok: false, why: 'daily', msg: o.dailyMsg || `「${o.n}」今天的份用完了，明天再来`};
    if (o.cd && LIM.t[k] !== undefined && clock() - LIM.t[k] < o.cd) {const left = Math.ceil(o.cd - (clock() - LIM.t[k])); return {ok: false, why: 'cd', msg: o.cdMsg || `「${o.n}」歇一会儿再来（还要 ${left} 分钟）`};}
    return {ok: true, k};
  }
  function consume(o) {
    const c = limCheck(o); if (!c.ok) return c;
    const p = o.p || 0;
    if (p > 0 && !W.spend(p, (o.where ? o.where + ' · ' : '') + o.n)) return {ok: false, why: 'money', msg: `钱不够：要 ¥${p}，手里只有 ¥${W.money} · 去开网约车、送外卖挣点吧`};
    LIM.n[c.k] = (LIM.n[c.k] || 0) + 1; LIM.t[c.k] = clock(); limSave();
    if (o.mins) advance(o.mins);
    let gain = 0;
    if (o.st) {const cap = o.cap || stCap(), b = S.st; S.st = o.st > 0 ? Math.max(b, Math.min(cap, b + o.st)) : Math.max(0, b + o.st); gain = S.st - b;}
    let count = 0;
    if (o.id && (o.kind === 'food' || o.kind === 'bag') && !ITEM[o.id] && !ITEMX[o.id]) {ITEMX[o.id] = {n: o.n, d: o.d || '', st: o.st || 0}; store.set('itemx', ITEMX);}
    if (o.kind === 'food' && o.id) {count = S.food[o.id] = (S.food[o.id] || 0) + 1; ctx.emit('eat', o.id);}
    else if (o.kind === 'bag' && o.id) {count = S.bag[o.id] = (S.bag[o.id] || 0) + 1; ctx.emit('buy', o.id);}
    save(); if (phone.open) render();
    return {ok: true, gain: Math.round(gain), count, first: count === 1};
  }
  function rest(dt, rate) {
    const b = S.st;
    if (rate < 0) S.st = Math.max(0, b + rate * dt);
    else if (b < REST_CAP) S.st = Math.min(REST_CAP, b + Math.min(rate, REST_RATE) * dt);
    return S.st - b;
  }
  function sleep(o = {}) {
    if (LIM.sleep !== undefined && clock() - LIM.sleep < 360) return {ok: false, why: 'cd', msg: o.cdMsg || '刚睡醒，还不困（睡完 6 个小时后才能再睡）'};
    // 住处（homes.js，玩法设计 12-03）：帝景苑样板间没买不能过夜；康莱德套房没包下，睡一晚 ¥388
    const gate = ctx.homes && ctx.homes.sleepGate ? ctx.homes.sleepGate() : null;
    if (gate && !gate.ok) return {ok: false, why: gate.why, msg: gate.msg};
    if (gate && gate.pay && !W.spend(gate.pay, gate.text)) return {ok: false, why: 'money', msg: `住一晚要 ¥${gate.pay}，手里只有 ¥${W.money}`};
    const night = isNight(), m = ((clock() % 1440) + 1440) % 1440;
    const to = night ? (m >= 300 ? 1440 - m + 450 : 450 - m) : (m < 1110 ? 1110 - m : 180);   // 夜里 → 次日 07:30；白天 → 18:30（太晚就睡 3 小时）
    advance(to); LIM.sleep = clock(); limSave();
    S.st = stCap(); save();
    // 画面昼夜跟着换；o.lateTod = true 时不马上换，交给场景在过场黑屏中间调用返回的 applyTod()
    const cur = ctx.getTod && ctx.getTod(), next = night ? 'day' : (m < 1110 ? 'dusk' : 'night');
    const applyTod = () => {if (ctx.setTod && cur !== 'sand') ctx.setTod(next);};
    if (!o.lateTod) applyTod();
    if (phone.open) render();
    return {ok: true, morning: night, hours: Math.round(to / 60), tod: next, applyTod};
  }
  const ITEM = {};
  for (const f of ALLF) ITEM[f.id] = {n: f.n, d: f.d, st: f.st};
  for (const g of GIFT) ITEM[g.id] = {n: g.n, d: g.d};
  const itemName = k => (ITEM[k] || ITEMX[k] || {n: k}).n;

  // ---------------- 手机 ----------------
  const phone = {open: false, page: 'home'};
  const TITLE = {home: '', job: '接单', wallet: '我的钱包', stamp: '打卡', food: '美食图鉴', task: '任务', bag: '背包', metro: '地铁 1 号线'};
  const TK_IC = {taxi: 'car', food: 'scooter', stamp: 'stamp', eat: 'food', cable: 'cable', ferry: 'ferry', buy: 'bag'};
  const recIcon = t => /^网约车/.test(t) ? 'car' : /^外卖/.test(t) ? 'scooter' : /打卡|集齐/.test(t) ? 'stamp' : /轮渡/.test(t) ? 'ferry' : /索道/.test(t) ? 'cable' : /委托|任务|主线|支线/.test(t) ? 'task' : /小吃|便利|吃|面|汤|茶|咖啡|餐/.test(t) ? 'food' : /手信|背包/.test(t) ? 'bag' : /车库|买车/.test(t) ? 'garage' : 'wallet';
  const sec = (ic, t, right = '') => `<div class="sec"><i>${IMG(ic)}</i><b>${t}</b>${right ? `<span class="pill">${right}</span>` : ''}</div>`;
  function home() {
    const nSt = Object.keys(S.stamps).length, tl = S.tasks ? S.tasks.list : [], todo = tl.find(t => !t.done);
    const earnToday = S.log.filter(l => l.d === day() && l.amt > 0).reduce((s, l) => s + l.amt, 0);
    const q = ctx.quests && ctx.quests.tracked();
    return `<div class="hero"><img src="${ART('banner')}" alt=""><div class="ht"><b>厦门</b><span>海风 · 城市 · 生活 · 收集</span></div></div>
<div class="two"><div class="card mini" data-go="wallet"><i class="coin">¥</i><div><span class="lb">钱包</span><span class="big">¥ ${money(W.money)}</span><span class="chip gr">今天 +¥${earnToday}</span></div></div>
<div class="card mini" data-go="stamp"><img class="stp" src="${ART('stamp')}" alt=""><div><span class="lb">印章</span><span class="big">${nSt} / ${ITEMS.length}</span><span class="chip">体力 ${Math.round(S.st)}</span></div></div></div>
<div class="apps">${[['job', 'car', '接单'], ['task', 'task', '任务'], ['garage', 'garage', '车库'], ['wallet', 'wallet', '钱包'], ['stamp', 'stamp', '打卡'], ['food', 'food', '美食'], ['bag', 'bag', '背包'], ['map', 'map', '地图'], ['metro', 'metro', '地铁']].map(([pg, ic, nm]) => `<button class="app" data-go="${pg}">${IMG(ic)}<span>${nm}</span></button>`).join('')}</div>
${q ? `<div class="card qc" data-go="task"><span class="qi">${IMG('task')}</span><div class="qb"><span class="tag">${q.lb}</span><b>${q.t}</b>${pbar(q.c, q.n)}${q.r ? `<span class="lb">奖励 ¥${q.r}</span>` : ''}</div></div>` : ''}
${todo ? `<div class="card qc" data-go="task"><span class="qi">${IMG(TK_IC[todo.k] || 'task')}</span><div class="qb"><span class="tag">今天的委托 · ${tl.filter(t => t.done).length} / ${tl.length}</span><b>${todo.t}</b>${pbar(todo.c, todo.n)}<span class="lb">完成奖励 ¥${todo.r}</span></div></div>` : `<div class="card tip">今天的委托都做完了</div>`}`;
  }
  function job() {
    const mode = ctx.getMode ? ctx.getMode() : 'fly', veh = ctx.drive.vehicle, on = ride.G.online;
    const inCar = mode === 'drive' && veh === 'car', onBike = mode === 'drive' && veh === 'bike';
    const app = onBike ? '外卖 · 骑手' : '鹭约车 · 司机';
    const taxiN = S.log.filter(l => l.d === day() && /^网约车/.test(l.text)).length, foodN = S.log.filter(l => l.d === day() && /^外卖/.test(l.text)).length;
    let body = `<div class="two"><div class="card mini"><span class="qi">${IMG('car')}</span><div><span class="lb">今天载客</span><span class="big">${taxiN} 单</span></div></div><div class="card mini"><span class="qi">${IMG('scooter')}</span><div><span class="lb">今天送餐</span><span class="big">${foodN} 单</span></div></div></div>`;
    if (inCar || onBike) body += `<div class="card">${sec(onBike ? 'scooter' : 'car', app, on ? '在线' : '')}<p>${on ? (onBike ? '在线中，附近店里出餐会推单，按 E 抢单。' : '在线中，附近有人叫车会推单，按 E 接单；路边招手的人停车按 F 也能接。') : (onBike ? '上线接外卖单：到店取餐，限时送到，摔车会洒餐。' : '上线接网约车单。不上线也能接路边招手的乘客。')}</p></div><button class="act ${on ? 'off' : ''}" data-do="online">${on ? '下线' : '上线接单'}</button>`;
    else body += `<div class="card tip">接单得在车上。开小车载客，骑电动车送外卖。</div><button class="act" data-do="car">${IMG('car')}开车接网约车（3）</button><button class="act" data-do="bike">${IMG('scooter')}骑车送外卖（4）</button>`;
    return body;
  }
  function wallet() {
    const d0 = day(), inc = [...Array(7)].map((_, k) => {const d = d0 - 6 + k; return {d, v: S.log.filter(l => l.d === d && l.amt > 0).reduce((s, l) => s + l.amt, 0)};});
    const mx = Math.max(50, ...inc.map(x => x.v)), sum = inc.reduce((s, x) => s + x.v, 0);
    const dl = d => d === d0 ? '今天' : d === d0 - 1 ? '昨天' : '第 ' + (d + 1) + ' 天';
    return `<div class="card wal"><img src="${ART('purse')}" alt=""><div><span class="tag">钱包余额</span><span class="huge">¥ ${money(W.money)}</span></div></div>
<div class="card">${sec('day', '近 7 天收入', '¥ ' + money(sum))}<div class="chart">${inc.map(x => `<div class="col ${x.d === d0 ? 'now' : ''}"><small>${x.v ? '¥' + x.v : ''}</small><i style="height:${Math.round(x.v / mx * 100)}%"></i><span>${x.d < 0 ? '—' : x.d === d0 ? '今天' : '第' + (x.d + 1) + '天'}</span></div>`).join('')}</div></div>
<div class="card">${sec('task', '交易记录', '最近 30 笔')}${S.log.length ? S.log.slice(0, 30).map(l => `<div class="rec"><span class="ri">${IMG(recIcon(l.text))}</span><span class="rt"><b>${l.text}</b><small>${dl(l.d)} ${l.t}</small></span><span class="amt ${l.amt > 0 ? 'gr' : 'rd'}">${l.amt > 0 ? '+' : '−'}¥${Math.abs(l.amt)}</span></div>`).join('') : '<p>还没有收支</p>'}</div>`;
  }
  function stampPg() {
    return `<div class="hero sm"><img src="${ART('banner')}" alt=""><div class="ht"><span class="tag">厦门城市景点印章收集册</span></div></div>` + CATS.map(c => {
      const its = ITEMS.filter(o => o.cat === c), got = its.filter(o => S.stamps[o.n]).length;
      return `<div class="card book"><div class="bh"><span class="cat">${c}</span>${pbar(got, its.length, 'gr')}</div><div class="stamps">${its.map(o => {const a = STAMP_ART[o.n], on = S.stamps[o.n]; return a ? `<span class="st img ${on ? 'on' : ''}" title="${o.n}${on ? '' : ' · 还没盖'}"><img src="${UI}stamp/${a}.png" alt=""><b>${o.n}</b></span>` : `<span class="st ${on ? 'on' : ''}"><b>${o.n}</b></span>`;}).join('')}</div></div>`;
    }).join('') + `<div class="card tip">走到景点附近自动盖章，每个 +¥10；集齐一个片区再奖 ¥100</div>`;
  }
  function foodPg() {
    const more = Object.keys(S.food).filter(k => S.food[k] > 0 && !ALLF.some(f => f.id === k) && ITEMX[k]);
    const pic = f => FOODPIC.test(f.id) ? `<img class="pic" src="${FOODART(f.id)}" alt="">` : `<span class="ic" style="background:${f.c}">${f.m}</span>`;
    return `<div class="card tip">在小吃店、便利店、商场、酒店里吃到的东西都记在这里</div><div class="fgrid">` + ALLF.map(f => `<div class="card fd ${S.food[f.id] ? '' : 'lock'}">${pic(f)}<b>${S.food[f.id] ? f.n : '？？？'}</b>${S.food[f.id] && ctx.content && ctx.content.foodStory(f.id) ? `<small class="fstory">${ctx.content.foodStory(f.id).story.replace(/[<>&]/g, '')}</small>` : ''}<span class="chip ${S.food[f.id] ? 'gr' : ''}">${S.food[f.id] ? '吃过 ' + S.food[f.id] + ' 次' : '还没吃过'}</span></div>`).join('') + '</div>'
      + (more.length ? `<div class="card">${sec('food', '别处吃到的')}${more.map(k => `<div class="row"><span>${ITEMX[k].n}</span><span class="chip gr">吃过 ${S.food[k]} 次</span></div>`).join('')}</div>` : '');
  }
  function taskPg() {
    if (ctx.quests) return ctx.quests.phoneHTML();
    const tl = S.tasks ? S.tasks.list : [];
    return `<div class="card tip">每个游戏日（现实 24 分钟）刷新 3 个委托</div>` + tl.map(t => `<div class="card qc"><span class="qi">${IMG(TK_IC[t.k] || 'task')}</span><div class="qb"><span class="tag">${t.done ? '已完成' : '奖励 ¥' + t.r}</span><b>${t.t}</b>${pbar(t.c, t.n)}</div></div>`).join('');
  }
  // ---- 背包物品用途（玩法设计 12-03，《玩法设计-背包物品用途方案》）：券到店抵用、手信送熟人（gifts.js）、玩偶纪念品摆家里置物架（shelf.js）、博饼的饼能吃 ----
  const countItem = id => S.bag[id] || 0;
  function useItem(id, n = 1) {if ((S.bag[id] || 0) < n) return false; S.bag[id] -= n; if (S.bag[id] <= 0) delete S.bag[id]; save(); if (phone.open) render(); return true;}
  function addItem(id, n = 1) {S.bag[id] = (S.bag[id] || 0) + n; save(); if (phone.open) render();}   // 置物架上拿回来、退回背包用（不算买，不发 buy）
  const CAKE = {状元饼: 40, 对堂饼: 25, 三红饼: 20, 四进饼: 18, 二举饼: 15, 一秀饼: 15};   // 博饼的饼：吃掉加体力（按名字前缀认）
  const cakeSt = k => {for (const c in CAKE) if (k.indexOf(c) >= 0) return CAKE[c]; return /饼/.test(k) && /博|状元|对堂|三红|四进|二举|一秀/.test(k) ? 15 : 0;};
  const GIFT_IDS = GIFT.map(g => g.id);
  const useHint = k => /^菜·/.test(k) && ctx.grocery ? ctx.grocery.hint(k) : /喜茶.*券/.test(k) ? '到世茂商场 1F 喜茶点单自动减 ¥5' : /冰淇淋券/.test(k) ? '到世茂商场 2F 冰淇淋车免费换一个' : /停车/.test(k) ? '开车到世茂商场 / 双子塔一带下车，抵 ¥10 停车费'
    : GIFT_IDS.includes(k) || cakeSt(k) ? '可以送给熟人（林阿姨、小周、老许、阿琴），按 F 送手信' : /娃娃|玩偶|盲盒|周边|证书|模型|冰箱贴|音乐盒|立牌|船长帽|《/.test(k) ? '可以摆到家里的置物架上' : '';
  function bagPg() {
    const ks = Object.keys(S.bag).filter(k => S.bag[k] > 0);
    return ks.length ? `<div class="fgrid">` + ks.map(k => {const g = ITEM[k] || ITEMX[k] || {n: k, d: ''}, h = useHint(k), st = cakeSt(k);
      return `<div class="card fd"><span class="qi">${FOOD_HD.has(k) ? `<img src="${FOODART(k)}" alt="">` : IMG('bag')}</span><b>${g.n}</b><span class="chip">× ${S.bag[k]}</span><small>${g.d}</small>${h ? `<small style="color:#2f7a55">${h}</small>` : ''}${st ? `<button class="act" data-do="eat" data-id="${k}" style="margin-top:4px;padding:4px 10px">吃掉 · 体力 +${st}</button>` : ''}</div>`;}).join('') + '</div>' : `<div class="card tip">背包是空的。手信店里能买馅饼、鱼皮花生、铁观音、明信片。</div>`;
  }
  function render() {
    if (!phone.open) return;
    const EXT = ctx.phonePages || {};   // UI设计 12-03：phone_ui.js 提供的新主屏 / 任务 App / 设置等页面（{页名: {title, html()}}），没有就用下面原来的
    phoneEl.querySelector('.tt').textContent = (EXT[phone.page] && EXT[phone.page].title) || TITLE[phone.page] || ''; phoneEl.querySelector('.bk').style.visibility = phone.page === 'home' ? 'hidden' : 'visible';
    phoneEl.querySelector('.tm').textContent = '第 ' + (day() + 1) + ' 天 ' + hhmm(clock());
    const f = EXT[phone.page] ? EXT[phone.page].html : {home, job, wallet, stamp: stampPg, food: foodPg, task: taskPg, bag: bagPg, metro: () => window.xmUI && window.xmUI.metro ? window.xmUI.metro.phoneHTML() : ''}[phone.page] || home;   // 地铁 App：UI设计 metroui.js
    phoneEl.querySelector('.bd').innerHTML = f();
    phoneEl.querySelectorAll('.nav button').forEach(b => b.classList.toggle('on', b.dataset.go === phone.page));
    phoneEl.dataset.page = phone.page;
  }
  phoneEl.addEventListener('click', e => {
    const b = e.target.closest('button,[data-go]'); if (!b) return;
    if (b.classList.contains('bk')) {phone.page = 'home'; render(); return;}
    if (b.dataset.go === 'map') {toggle(false); api.openMap && api.openMap(); return;}
    if (b.dataset.go === 'garage') {toggle(false); ctx.garage && ctx.garage.toggle(true); return;}
    if (b.dataset.track && ctx.quests) {ctx.quests.setTrack(b.dataset.track); render(); return;}
    if (b.dataset.go) {phone.page = b.dataset.go; render(); return;}
    if (b.dataset.do === 'online') {ride.setOnline(!ride.G.online); render();}
    if (b.dataset.do === 'car') {api.setMode('drive'); render();}
    if (b.dataset.do === 'bike') {api.setMode('bike'); render();}
    if (b.dataset.do === 'eat' && b.dataset.id) {const k = b.dataset.id, st = cakeSt(k); if (st && useItem(k)) {const b0 = S.st; S.st = Math.min(stCap(), S.st + st); save(); toast('吃掉了' + itemName(k), `体力 +${Math.round(S.st - b0)}`); ctx.emit('eat', 'bobing_cake'); render();}}
  });
  function toggle(v) {
    phone.open = v === undefined ? !phone.open : v; phoneEl.style.display = phone.open ? 'flex' : 'none';
    if (phone.open) {phone.page = 'home'; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {} render();}
  }
  phone.toggle = toggle; phone.render = render;
  let renderT = 0;

  // ---------------- 通用售票窗口（轮渡等）：单程 / 往返，付钱后记票 ----------------
  const tkEl = el(`<div id="gtk" class="panel"></div>`);
  let tkOpt = null;
  function tkOpen(o) {
    if (ctx.gifts && ctx.gifts.ticketDeal) o = ctx.gifts.ticketDeal(o);   // 熟人福利（gifts.js）：林阿姨 → 每天第一张轮渡单程免费；小周 → 索道半价
    tkOpt = o; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    const ic = o.key === 'cable' ? 'cable' : 'ferry';
    const b = (k, nm, p, sub, on) => `<button data-k="${k}" class="tkt ${on ? 'on' : ''}"><span class="ti">${IMG(ic)}${k === 'round' ? IMG(ic) : ''}</span><b class="nm">${nm}</b><span class="pr">¥${p}</span>${sub ? `<span class="chip gr">${sub}</span>` : '<span class="chip">单程一张</span>'}</button>`;
    tkEl.innerHTML = `<div class="roof"></div><div class="hd"><h2>${o.title}</h2></div><div class="route">${o.sub}</div><div class="mn">¥ ${money(W.money)}</div>
<div class="tks">${b('one', '单程', o.one, '', true)}${b('round', '往返', o.round, '回程不用再买', false)}</div>
<div class="msg"></div>
<div class="ft">按 <kbd>1</kbd> / <kbd>2</kbd> 购买 · <kbd>Esc</kbd> 离开${o.note ? `<small>${o.note}</small>` : ''}</div>`;
    tkEl.style.display = 'flex';
    tkEl.querySelectorAll('button[data-k]').forEach(x => x.addEventListener('click', () => tkBuy(x.dataset.k)));
  }
  function tkClose() {tkOpt = null; tkEl.style.display = 'none';}
  function tkBuy(k) {
    const o = tkOpt; if (!o) return; const n = k === 'round' ? 2 : 1, p = k === 'round' ? o.round : o.one;
    if (!W.spend(p, o.title + ' · ' + (n === 2 ? '往返票' : '单程票'))) {tkEl.querySelector('.msg').textContent = `钱不够：要 ¥${p}，手里只有 ¥${W.money}。去开网约车、送外卖挣点吧`; return;}
    W.addTicket(o.key, n); if (o.onBuy) o.onBuy(k); tkClose(); toast('出票了', (n === 2 ? '往返票 · 两程' : '单程票') + ' · ' + (o.after || '按 F 上车'));
  }
  addEventListener('keydown', e => {
    if (!tkOpt) return;
    if (e.code === 'Digit1' || e.code === 'Numpad1') {tkBuy('one'); e.stopImmediatePropagation(); e.preventDefault();}
    else if (e.code === 'Digit2' || e.code === 'Numpad2') {tkBuy('round'); e.stopImmediatePropagation(); e.preventDefault();}
    else if (e.code === 'Escape') {tkClose(); e.stopImmediatePropagation();}
  }, true);
  ctx.ticketUI = {open: tkOpen, close: tkClose, get isOpen() {return !!tkOpt;}};

  // ---------------- 按键、每帧 ----------------
  addEventListener('keydown', e => {
    if (e.code === 'KeyF' && shopNear && !shopOpen && (ctx.getMode && ctx.getMode() === 'walk')) openShop();
    else if (e.code === 'Escape') {if (shopOpen) closeShop(); if (phone.open) toggle(false);}
  });
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    stamina(dt); stampStep(dt); shopStep(dt);
    if (S.tasks && S.tasks.d !== day()) {newTasks(); showDay();}
    renderT -= dt; if (phone.open && renderT < 0) {renderT = 1; render();}
  });
  ctx.phoneUI = phone;
  import('./homes.js?v=652').then(m => m.makeHomes(ctx)).catch(e => console.error('住处', e));   // 玩法设计 12-03：住处成长线（买房、设为家、回家、在家睡觉）
  import('./stalls.js?v=652').then(m => m.makeStalls(ctx)).catch(e => console.error('小吃摊', e));   // 玩法设计 12-03：中山路沙茶面摊（主线「吃一碗沙茶面」的交互点）
  import('./content.js?v=652').then(m => m.makeContent(ctx)).catch(e => console.error('外包文案', e));   // 外包文案：邮轮广播、美食小故事、人物台词、每日委托
  import('./photo.js?v=652').then(m => m.makePhoto(ctx)).catch(e => console.error('拍照', e));   // 外包任务书 2：拍照模式（K 进入、1-4 滤镜、空格拍照、存 IndexedDB；手机「相册」读它）
  import('./achv.js?v=652').then(m => m.makeAchv(ctx)).catch(e => console.error('成就', e));   // 外包任务书 5：成就系统（手机「成就」App 看进度）
  // clock()：游戏时钟（分钟，从第 1 天 0 点算，1 秒 = 1 分钟）；advance(分钟)：往前拨并存档；hhmm(分钟) → 'HH:MM'（玩法设计 12-03，邮轮开船时刻 / Shift 快进用）
  return {S, fresh, stCap, stampAt, phone, openShop, closeShop, findShop, progress, newTasks, FOOD, GIFT, SNACK, consume, rest, sleep, isNight, itemName, REST_CAP, STAND_CAP, clock, advance, hhmm, day, countItem, useItem, addItem, cakeSt};
}
