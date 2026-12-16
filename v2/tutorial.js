import {compact} from './travel_hud.js?v=970';
import {runTutorial} from './tutorial_native.js?v=970';
// 新手教学 + 开局（G6，玩法设计）
// · 清档开局（没有存档）：步行模式，站在鹭江道轮渡码头前，面朝中山路；不弹景点列表
// · 开始界面收起后三步教学：走路 → 进店买东西 → 打开手机看任务；做完接上主线第 2 步「吃一碗沙茶面」
// · 之后第一次遇到叫车、开车接单、骑车送外卖、车库、进室内，各弹一张小提示卡（每张只弹一次）
// · 教学卡优先用 UI 的组件 ctx.ui / window.xmUI 的 teach、tip（U1，ui.js），还没有就用这里的占位卡（id 用 xtut0，不和 UI 的 #xtut 样式冲突）
// 进度存在 localStorage 的 xm.tut：{step, done, tips:{}}；教学没做完时刷新，还是从码头开始、接着上次那一步
export function makeTutorial(ctx, api) {
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
  // 出生点：鹭江道人行道上、轮渡码头候船楼东侧，面朝中山路口（yaw = atan2(dx, dz)）。地编 D2 已核对位置和朝向；以后要改就改这里，或者由 ctx.spawnPoint 覆盖
  // 离候船楼中心 60 米：出了轮渡「按 F 买船票」的 45 米范围（免得和教学第 2 步「按 F 进店」混淆），又在主线第 1 步「去轮渡码头看看」的 70 米到达范围内
  // 朝向：顺着鹭江道看向东南约 210 米的中山路西口（鹭江宾馆路口，约 (-2006, -1437)），地编核过实景
  // 往西北挪了 3 米：原来那个点正好站在一棵行道树后面，镜头被树干挡住
  const SPAWN0 = {x: -2151, z: -1588, yaw: 0.75, n: '厦门轮渡码头'};
  const spawn = () => Object.assign({}, SPAWN0, ctx.spawnPoint || {});
  let T = store.get('tut', null);
  const fresh = T === null && store.get('money', null) === null;          // 真正的新存档：没教过、也没挣过花过钱
  if (fresh) {T = {step: 0, done: false, tips: {}}; store.set('tut', T);}
  if (!T) T = {step: 3, done: true, tips: {}};                              // 老存档：不走教学，只弹提示卡
  T.tips = T.tips || {};
  const save = () => store.set('tut', T);
  const active = () => !T.done;

  // ---------------- 占位卡片（U1 组件出来后自动换成 ctx.ui.teach / tip） ----------------
  const css = document.createElement('style');
  css.textContent = `
#xtut0{position:fixed;left:24px;bottom:110px;z-index:8;width:340px;padding:16px 18px 14px;border-radius:20px;background:var(--card,#fffdf8);color:var(--cink,#2b2a33);box-shadow:0 14px 40px rgba(30,40,70,.28);display:none;flex-direction:column;gap:8px;font-size:14px;line-height:1.6;transition:transform .35s cubic-bezier(.3,1.5,.5,1),opacity .3s}
#xtut0.in{display:flex}#xtut0.ok{transform:scale(1.04)}
#xtut0 .hd{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:800;letter-spacing:.14em;color:var(--acc,#ff7a45)}
#xtut0 .tt{font-size:19px;font-weight:900;color:var(--cink,#2b2a33)}
#xtut0 .tx{color:var(--cdim,#6b6a75)}
#xtut0 .ks{display:flex;flex-wrap:wrap;gap:6px}
#xtut0 kbd{min-width:30px;height:30px;padding:0 8px;border-radius:8px;background:var(--soft,#f1ece2);border-bottom:3px solid var(--line2,#d9d2c4);font-weight:800;font-size:14px;font-family:inherit;display:inline-flex;align-items:center;justify-content:center;color:var(--cink,#2b2a33)}
#xtut0 .ft{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--cdim,#8a8794)}
#xtut0 .sk{border:0;background:none;color:var(--cdim,#8a8794);font:inherit;font-size:12px;cursor:pointer;text-decoration:underline}
#xtut0 .dots{display:flex;gap:5px}#xtut0 .dots i{width:8px;height:8px;border-radius:50%;background:var(--track,#e6e0d4)}#xtut0 .dots i.on{background:var(--acc2,#4cc2a0)}
#xtut0 .gd{color:var(--acc2,#2ea383);font-weight:800}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'xtut0'; document.body.appendChild(el);
  let hideT = 0, onSkip = null;
  const kbd = ks => ks && ks.length ? `<div class="ks">${ks.map(k => `<kbd>${k}</kbd>`).join('')}</div>` : '';
  function card(o) {      // {step, total, title, text, keys, auto(秒), skip}
    // UI 的正式组件（ui.js 的 xmUI.teach / tip，也挂在 ctx.ui 上）：它会转义 HTML，所以先把 <b>、<br> 去掉；tip 的自动关闭时间用毫秒
    const U = ctx.ui || window.xmUI, f = U && (o.step ? U.teach : U.tip);
    if (f) {try {const plain = Object.assign({}, o, {text: String(o.text || '').replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, ''), ms: (o.auto || 12) * 1000}); el.classList.remove('in'); return f.call(U, plain);} catch (e) {console.error('教学卡', e);}}
    el.innerHTML = `<div class="hd"><span>${o.step ? `新手教学 · 第 ${o.step} / ${o.total} 步` : '小提示'}</span>${o.step ? `<span class="dots">${Array.from({length: o.total}, (_, i) => `<i class="${i < o.step ? 'on' : ''}"></i>`).join('')}</span>` : ''}</div>
<div class="tt">${o.title}</div><div class="tx">${o.text}</div>${kbd(o.keys)}
<div class="ft"><span class="st"></span>${o.skip ? '<button class="sk">跳过教学</button>' : '<span>Esc 关闭</span>'}</div>`;
    el.classList.add('in'); el.classList.remove('ok'); el.style.opacity = 1;
    const sk = el.querySelector('.sk'); onSkip = o.skip || null; if (sk) sk.onclick = () => o.skip();
    hideT = o.auto || 0;
    return {
      close() {el.classList.remove('in'); hideT = 0; onSkip = null;},
      done(msg) {el.classList.add('ok'); const s = el.querySelector('.st'); if (s) {s.className = 'st gd'; s.textContent = msg || '✓ 完成';} hideT = 1.2;},
    };
  }
  addEventListener('keydown', e => {if (e.code === 'Escape' && el.classList.contains('in') && !onSkip) {el.classList.remove('in'); hideT = 0;}});

  // ---------------- 三步教学 ----------------
  const STEPS = [
    {title: '走一走', text: '按 <b>W A S D</b> 走路，按住 <b>Shift</b> 跑（跑步耗体力）。<br>点一下画面就能用鼠标转视角，按 Esc 放开鼠标。', keys: ['W', 'A', 'S', 'D', 'Shift'], ok: '✓ 会走了', k: 'walk'},
    {title: '进店买点吃的', text: '往前就是中山路，骑楼底下都是小店。走到店门口，看到「进店」提示时按 <b>F</b>，随便买一样——吃东西能回体力。', keys: ['F'], ok: '✓ 买到了', k: 'buy'},
    {title: '打开手机', text: '按 <b>Tab</b> 拿出手机，点「<b>任务</b>」，看看今天的委托和主线。', keys: ['Tab'], ok: '✓ 看到了', k: 'phone'}].filter(s => !(ctx.story && s.k === 'buy'));   // 新主线第一章自己会带着去吃沙茶面，教学里不重复
  let cur = null, sx = 0, sz = 0, started = false, gotBuy = false, waitT = 0;
  function show(i) {
    const s = STEPS[i]; if (!s) return finish();
    if (i === 0) {const p = ctx.__P; sx = p ? p.x : 0; sz = p ? p.z : 0;}
    cur = card({step: i + 1, total: STEPS.length, title: s.title, text: s.text, keys: s.keys, skip: () => {T.done = true; save(); cur && cur.close(); cur = null;}});
  }
  function next() {
    const s = STEPS[T.step]; if (cur && cur.done) cur.done(s && s.ok); cur = null;
    T.step++; save(); waitT = 1.6;                        // 完成的勾停 1.6 秒再出下一张
  }
  function finish() {
    T.done = true; save(); tipT = 10;                     // 完成卡先看 10 秒，再轮到小提示卡
    if (ctx.story) {card({title: '教学完成！', text: '跟着屏幕上方的<b>箭头</b>走，先去看海。手机「任务」里随时能看下一步。', auto: 8}); return;}
    card({title: '教学完成！', text: '接下来跟着屏幕上方的<b>箭头</b>走主线。手机里每天有 3 个委托，做完都有奖励。<br>钱不够了就开网约车（按 3）、骑电动车送外卖（按 4）。', auto: 9});
  }
  ctx.on && ctx.on('eat', () => {gotBuy = true;}); ctx.on && ctx.on('buy', () => {gotBuy = true;});

  // ---------------- 第一次遇到时的小提示卡 ----------------
  const TIPS = {
    call: {title: '叫车', text: '按 <b>3</b> 叫车：车会开到你旁边的路边，走过去按 <b>F</b> 上车。按 <b>4</b> 是外卖电动车。', keys: ['3', 'F', '4']},
    job: {title: '开网约车', text: '按 <b>Tab</b> 打开手机，点「上线接单」。有人叫车时按 <b>E</b> 接单、<b>Q</b> 不接；路边招手的人，停稳后按 <b>F</b> 直接接。开到目的地停稳按 <b>F</b> 结算——开得稳小费多。', keys: ['Tab', 'E', 'Q', 'F']},
    bike: {title: '送外卖', text: '按 <b>Tab</b> 上线，来单按 <b>E</b> 抢。先到店停稳按 <b>F</b> 取餐，再在限时内送到。摔一下餐会洒，扣钱。', keys: ['Tab', 'E', 'F']},
    garage: {title: '车库', text: '按 <b>C</b> 打开车库买车、换车：出租车多挣车费，货车送外卖报酬高，SUV 皮实，跑车最快。', keys: ['C']},
    indoor: {title: '进到室内了', text: '走近东西，看到「按 F」就能用；出菜单时按<b>数字键</b>选，<b>Esc</b> 关掉。要走就走回大门，或者坐电梯下楼。', keys: ['F', '1', '2', 'Esc']}};
  let tipCard = null, tipT = 0;
  function tip(k) {
    if (T.tips[k] || active() || tipT > 0) return false;
    T.tips[k] = 1; save(); tipT = 10; tipCard = card(Object.assign({auto: 12}, TIPS[k])); return true;
  }
  const mainStep = () => {const q = ctx.quests; return q && q.MAIN ? q.MAIN[q.Q.main] : null;};
  // 室内场景（商场、双子塔、邮轮）的「按 F」提示都是 .xprompt；它们是 position:fixed，offsetParent 永远是 null，所以用 getClientRects 判断看不看得见
  const xpromptShown = () => {for (const e of document.querySelectorAll('.xprompt')) if (e.id !== 'gprompt' && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0) return true; return false;};
  const cheapest = () => {const g = ctx.garage; if (!g || !g.CAT) return 600; const ps = g.CAT.filter(c => c.price > 0 && !(g.G.owned || []).includes(c.id)).map(c => c.price); return ps.length ? Math.min(...ps) : 1e9;};

  // ---------------- 每帧 ----------------
  let tt = 0, quietT = 1.5;
  // 开局会连着弹「盖章」「主线完成」「新任务」几个弹窗；等它们都消失、安静 1.5 秒后再出教学卡，免得叠在一起
  const popupOn = () => {const q = document.getElementById('qdone'), g = document.getElementById('gstamp'); return !!(ctx.story && ctx.story.speaking) || (q && q.classList.contains('on')) || (g && +getComputedStyle(g).opacity > .05);};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    if (hideT > 0) {hideT -= dt; if (hideT <= 0) el.classList.remove('in');}
    if (tipT > 0) tipT -= dt;
    tt -= dt; if (tt > 0) return; tt = .25;
    const blocking = document.getElementById('load') || document.getElementById('xtitle');
    if (blocking) return;                                  // 等加载画面、开始界面收起
    const mode = ctx.getMode ? ctx.getMode() : 'fly';
    if (active()) {
      if (popupOn()) {quietT = 1.5; return;}
      if (quietT > 0) {quietT -= .25; return;}
      if (!started) {started = true; api.guide && api.guide.toggle && api.guide.toggle(false); gotBuy = false; show(T.step); return;}
      if (waitT > 0) {waitT -= .25; if (waitT <= 0) show(T.step); return;}
      if (!cur) return;
      const p = ctx.__P;
      const k = STEPS[T.step] && STEPS[T.step].k;
      if (k === 'walk' && mode === 'walk' && p && Math.hypot(p.x - sx, p.z - sz) > 20) next();
      else if (k === 'buy' && gotBuy) next();
      else if (k === 'phone' && ctx.phoneUI && ctx.phoneUI.open && ctx.phoneUI.page === 'task') next();
      return;
    }
    // 小提示卡
    const m = mainStep(), veh = ctx.drive && ctx.drive.vehicle;
    if (mode === 'walk' && m && m.g.k === 'taxi') tip('call');
    if (mode === 'drive' && veh === 'car' && (!compact || api.ride?.G.online || api.ride?.R.st==='trip')) tip('job');
    if (mode === 'drive' && veh === 'bike') tip('bike');
    if ((m && m.g.k === 'vehicle_buy') || (ctx.wallet && ctx.wallet.money >= cheapest())) tip('garage');
    if (mode === 'walk' && xpromptShown()) tip('indoor');
  });

  // ---------------- 开局：新存档 / 教学没做完 → 在加载画面里先读码头一带，步行站到码头前 ----------------
  async function prepare(onp) {
    if (!active()) return false;
    const s = spawn();
    try {if (api.city && api.city.loadAround) await api.city.loadAround(s.x, s.z, 700, onp);} catch (e) {console.error('出生点加载', e);}
    api.setMode && api.setMode('walk'); api.walkAt && api.walkAt(s.x, s.z, s.yaw);
    api.guide && api.guide.toggle && api.guide.toggle(false);
    return true;
  }
  const tut = {prepare, get active() {return active();}, get state() {return JSON.parse(JSON.stringify(T));}, spawn, tip, skip: () => {T.done = true; save(); cur && cur.close(); cur = null;},
    reset: () => {T = {step: 0, done: false, tips: {}}; save(); started = false;}, fresh};
  tut.run = runTutorial;
  ctx.tutorial = tut;
  return tut;
}
