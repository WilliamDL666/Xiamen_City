import {invincible,setInvincible} from './protection.js?v=1012';
import './bus_system.js?v=1012';   // 线路公交：站台、乘车和查询
import {ENTRANCES} from './entrances.js?v=1012';
import './mediaui.js?v=1012';   // 影城选片 / KTV 点歌 / 歌词 / 播放控制条（xmUI.mediaPicker、karaoke、lyrics、playbar）
import './metroui.js?v=1012';   // 地铁界面（线路图、到站屏、闸机选站、报站条、跨海横幅、手机地铁 App：xmUI.metro）
import './phone_ui.js?v=1012';   // 手机界面（机身外壳、新主屏、任务 App、设置、追踪卡下一步 / 折叠）
// 界面公共层（UI设计会话）：样式在 ui.css。
// 1) 右侧一列 HUD（小地图、钱包时间、体力、任务卡、接单卡）放进 #hudR，自动往下排，窗口矮了也不叠。
// 2) 各模块的 <style> 是运行时才插进 <head> 的，会排在 ui.css 后面把它盖掉，所以模块加载完后把 ui.css 挪到最后。
const RIGHT = ['mini', 'hudw', 'gst', 'qtrack', 'rcard'];
let col = null;
function layout() {
  if (!col) {col = document.createElement('div'); col.id = 'hudR'; document.body.appendChild(col);}
  let n = 0;
  for (const id of RIGHT) {const e = document.getElementById(id); if (!e) continue; n++; if (e.parentNode !== col) col.appendChild(e);}
  for (const id of RIGHT) {const e = document.getElementById(id); if (e) col.appendChild(e);}   // 保证顺序
  const link = document.querySelector('link[href^="ui.css"]');
  if (link && link !== document.head.lastElementChild) document.head.appendChild(link);
  return n;
}
let tries = 0;
const t = setInterval(() => {tries++; const n = layout(); if ((n === RIGHT.length && window.__v2) || tries > 120) clearInterval(t);}, 500);
// 之后才进的场景（帝景苑、商场……）也会插样式，过一阵再挪一次
for (const ms of [5000, 12000, 30000]) setTimeout(layout, ms);

// 3) 速度表刻度数字：表盘从左下 225° 顺时针转 270°，满格 = 汽车 40 m/s（144 km/h）/ 电动车 9 m/s（约 32 km/h），和 main.js 的 --p 一致
let numsFor = '';
setInterval(() => {
  const sp = document.getElementById('speed'), v = window.__v2; if (!sp || !v || !v.drive) return;
  const bike = v.drive.vehicle === 'bike', key = bike ? 'bike' : 'car'; if (key === numsFor) return; numsFor = key;
  let box = sp.querySelector('.nums'); if (!box) {box = document.createElement('div'); box.className = 'nums'; sp.appendChild(box);}
  const max = bike ? 32.4 : 144, marks = bike ? [0, 10, 20, 30] : [0, 20, 40, 60, 80, 100, 120, 140];
  box.innerHTML = marks.map(k => {const a = (225 + 270 * k / max) * Math.PI / 180, r = 50; return `<span style="left:calc(50% + ${(Math.sin(a) * r).toFixed(1)}px);top:calc(50% - ${(Math.cos(a) * r).toFixed(1)}px)">${k}</span>`;}).join('');
}, 1000);

// 4) 开始界面（照 UI_13）：加载完盖在画面上，点「开始 / 继续游戏」收起。
//    同一个标签页里刷新不再弹（sessionStorage），网址带 ?notitle 也不弹；
//    别的会话用 window.__v2 调试（walk、snap……）时自动收起，免得挡截图。
(function title() {
  let ss = null; try {ss = sessionStorage.getItem('xm.titled');} catch (e) {}
  if (ss || /[?&]notitle\b/.test(location.search) || new URLSearchParams(location.search).get('bay')) return;
  const saved = (() => {try {return localStorage.getItem('xm.money') !== null || !!localStorage.getItem('xm.avatar');} catch (e) {return false;}})();
  const el = document.createElement('div'); el.id = 'xtitle';
  // 夜里进游戏用夜景开始界面：有存档看存档里的游戏时钟（xm.clock，分钟），没存档看电脑本地时间；19 点到 5 点算夜里（和 game.js isNight 一样）
  const night = (() => {let m = null; try {m = JSON.parse(localStorage.getItem('xm.clock'));} catch (e) {} const h = typeof m === 'number' ? ((m % 1440) + 1440) % 1440 / 60 : new Date().getHours(); return h >= 19 || h < 5;})();
  if (night) el.classList.add('night');
  // 背景是去掉了旧 Logo / 按钮的插画（tools/ui/clean_title_bg.py），Logo、按钮按窗口大小缩放
  el.innerHTML = `<img class="bg" src="../assets/ui/img/${night ? 'bg_title_night' : 'bg_title_clean'}.jpg" alt=""><div class="side"><img class="logo" src="../assets/ui/img/xmonline.webp" alt="厦门 Online">
<div class="btns"><button class="go"><i>▶</i>${saved ? '继续游戏' : '开始游戏'}</button><button class="hp"><i>?</i>操作说明</button><button class="st"><i>⚙</i>设置</button></div></div>
<div class="dim"></div><div class="pop" hidden></div>`;
  const pop = el.querySelector('.pop');
  let gone = false;
  const close = () => {if (gone) return; gone = true; window.xmStartChoice?.(); try {sessionStorage.setItem('xm.titled', '1');} catch (e) {} el.classList.add('out'); setTimeout(() => el.remove(), 500);};
  // 弹窗（操作说明 / 设置）：居中盖在按钮上面，按钮列淡出让开（.popon），Esc / 回车 / 「好的」关掉
  const hidePop = () => {pop.hidden = true; el.classList.remove('popon');};
  const show = (html, cls = '') => {pop.className = 'pop ' + cls; pop.innerHTML = html + '<button class="ok">好的</button>'; pop.hidden = false; el.classList.add('popon'); pop.querySelector('.ok').onclick = hidePop;};
  el.addEventListener('pointerdown', e => {if (!pop.hidden && e.target === el.querySelector('.dim')) hidePop();});
  el.querySelector('.go').onclick = close;
  // 操作说明：按场景分组的键位表（和游戏里左下角「?」的内容对应；新加了 V 切视角、空格跳、无限体力）
  const K = (...ks) => ks.map(k => `<kbd>${k}</kbd>`).join('');
  const HELP = [
    ['步行', [[K('W', 'A', 'S', 'D'), '走路'], [K('Shift'), '按住跑（耗体力）'], [K('空格'), '跳一下'], ['点画面', '锁定鼠标转头 · ' + K('Esc') + ' 放开'], [K('F'), '互动 · 进门 · 上下车']]],
    ['开车 / 骑车', [[K('3') + K('4'), '叫车 / 骑电动车'], [K('V'), '切换视角（车后 / 驾驶座）'], [K('Tab'), '网约车上线'], [K('E'), '接单'], [K('C'), '车库换车']]],
    ['导览 / 任务', [[K('G'), '景点列表'], [K('T'), '下一个景点'], [K('J'), '任务列表'], [K('M'), '大地图'], [K('Tab'), '手机（步行时）']]],
    ['俯瞰', [['左键拖', '平移'], ['右键拖', '旋转'], ['滚轮', '缩放']]],
  ];
  el.querySelector('.hp').onclick = () => show(`<h3>操作说明</h3><div class="hgrid">${HELP.map(([t, rows]) => `<div class="hg"><b>${t}</b>${rows.map(([k, d]) => `<div class="hr"><span class="k">${k}</span><span>${d}</span></div>`).join('')}</div>`).join('')}</div>
<p class="note">体力：跑步、跳跃会扣体力，站着歇、吃东西能回。「设置」里可以打开<b>无限体力</b>，体力条旁边的 ∞ 也能直接点。</p>`, 'wide');
  el.querySelector('.st').onclick = () => {
    const sb = document.getElementById('snd'), on = () => window.xmStartChoice ? localStorage.getItem('xm.citySound')!=='0' : sb && sb.classList.contains('on');
    // 无限体力（玩法设计 2026-11-30，用户要求）：默认开，存 xm.infStamina；game.js 听 xm-infstamina 事件
    const infOn = () => {try {return localStorage.getItem('xm.infStamina') !== 'false';} catch (e) {return true;}};
    const swH = v => `<i></i><em>${v ? '开' : '关'}</em>`, swSet = (b, v) => {b.classList.toggle('on', !!v); b.innerHTML = swH(v);};
    show(`<h3>设置</h3><div class="row"><span><b>声音</b><small>街道、脚步、车厢、海浪与雨声</small></span><button class="sw sw-snd"></button></div><div class="row"><span><b>无敌模式</b><small>免受摔伤、车祸和感冒影响，仍可救助行人</small></span><button class="sw sw-safe" aria-label="无敌模式"></button></div><div class="row"><span><b>无限体力</b><small>跑步、跳跃、接单都不扣体力；体力条旁的 ∞ 也能切换</small></span><button class="sw sw-inf"></button></div><div class="row"><span><b>无限金钱</b><small>买东西、买车、坐车都不扣钱（测试用）</small></span><button class="sw sw-money"></button></div>`);
    const bs = pop.querySelector('.sw-snd'), bi = pop.querySelector('.sw-inf'); swSet(bs, on()); swSet(bi, infOn());
    bs.onclick = () => {if(window.xmStartChoice) localStorage.setItem('xm.citySound',on()?'0':'1'); else if (sb) sb.click(); swSet(bs, on());};
    const safe=pop.querySelector('.sw-safe');
    swSet(safe,invincible());
    safe.onclick=()=>{setInvincible(!invincible());swSet(safe,invincible());};
    const moneyOn = () => {try {return localStorage.getItem('xm.infMoney') !== 'false';} catch (e) {return true;}}, bm = pop.querySelector('.sw-money'); swSet(bm, moneyOn());
    bm.onclick = () => {const v = !moneyOn(); try {localStorage.setItem('xm.infMoney', JSON.stringify(v));} catch (err) {} swSet(bm, v); dispatchEvent(new Event('xm-infmoney'));};
    bi.onclick = () => {const v = !infOn(); try {localStorage.setItem('xm.infStamina', JSON.stringify(v));} catch (err) {} swSet(bi, v); dispatchEvent(new Event('xm-infstamina'));};
  };
  addEventListener('keydown', e => {if (gone || !document.body.contains(el)) return;
    if (!pop.hidden) {if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space') {hidePop(); e.preventDefault();} return;}   // 弹窗开着时回车 / 空格只关弹窗，不直接开始游戏
    if (e.code === 'Enter' || e.code === 'Space') {close(); e.preventDefault();}}, true);
  if(window.xmStartChoice){
    el.style.zIndex='200';
    document.body.appendChild(el);
    return;
  }
  // 等加载画面淡出再出现
  const wait = setInterval(() => {
    if (document.getElementById('load')) return;
    clearInterval(wait); if (gone) return; document.body.appendChild(el);
    const v = window.__v2;
    if (v) for (const k of Object.keys(v)) if (typeof v[k] === 'function') {const f = v[k]; v[k] = function () {close(); return f.apply(this, arguments);};}
  }, 200);
})();

// 5) 公共组件：教学卡、浮字（U1，给玩法设计做新手教学用）。挂在 window.xmUI 上，其他模块直接调用。
//    用法写在共享笔记「UI设计-组件用法.md」。
const xmUI = window.xmUI = window.xmUI || {};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const KEYCODE = {W: 'KeyW', A: 'KeyA', S: 'KeyS', D: 'KeyD', E: 'KeyE', F: 'KeyF', G: 'KeyG', J: 'KeyJ', M: 'KeyM', C: 'KeyC', Q: 'KeyQ', R: 'KeyR', T: 'KeyT', H: 'KeyH', B: 'KeyB',
  Tab: 'Tab', Shift: 'ShiftLeft|ShiftRight', 空格: 'Space', Space: 'Space', Esc: 'Escape', 回车: 'Enter', '↑': 'ArrowUp', '↓': 'ArrowDown', '←': 'ArrowLeft', '→': 'ArrowRight',
  1: 'Digit1', 2: 'Digit2', 3: 'Digit3', 4: 'Digit4'};
const keyHit = (k, code) => (KEYCODE[k] || '').split('|').includes(code);

// ---- 教学卡 ----
// xmUI.tutorial(steps, opts) → 控制器 {next(), prev(), go(i), close(), get step()}
//   steps: [{title, text, keys: ['W','A','S','D'], need: 'any'|'all'（按下就自动下一步）, until: () => bool（条件满足自动下一步）, btn: '知道了'}]
//   opts:  {id（填了就只播一次，记在 localStorage xm.tut.<id>）, onDone(), onSkip(), skip: true（显示「跳过教学」）}
xmUI.tutorial = function (steps, opts = {}) {
  const key = opts.id ? 'xm.tut.' + opts.id : null;
  try {if (key && localStorage.getItem(key)) return null;} catch (e) {}
  if (xmUI._tut) xmUI._tut.close(true);
  const el = document.createElement('div'); el.id = 'xmtut'; el.className = 'panel'; document.body.appendChild(el);
  let i = 0, hit = new Set(), poll = 0, closed = false;
  const finish = skipped => {try {if (key) localStorage.setItem(key, '1');} catch (e) {} ctl.close(); (skipped ? opts.onSkip : opts.onDone) && (skipped ? opts.onSkip : opts.onDone)();};
  function render() {
    const s = steps[i]; hit = new Set();
    el.innerHTML = `<div class="th"><span class="tg">新手教学 · ${i + 1} / ${steps.length}</span>${opts.skip !== false ? '<button class="sk">跳过教学</button>' : ''}</div>
<div class="tt">${esc(s.title || '')}</div>${s.text ? `<div class="tx">${esc(s.text)}</div>` : ''}
${s.keys && s.keys.length ? `<div class="ks">${s.keys.map(k => `<kbd data-k="${esc(k)}">${esc(k)}</kbd>`).join('')}</div>` : ''}
<div class="tf"><span class="dots">${steps.map((_, k) => `<i class="${k === i ? 'on' : k < i ? 'ok' : ''}"></i>`).join('')}</span>${s.need || s.until ? '<span class="wait">完成上面的操作就会继续</span>' : `<button class="nx">${esc(s.btn || (i === steps.length - 1 ? '开始玩吧' : '下一步'))}</button>`}</div>`;
    const sk = el.querySelector('.sk'); if (sk) sk.onclick = () => finish(true);
    const nx = el.querySelector('.nx'); if (nx) nx.onclick = () => ctl.next();
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  const onKey = e => {if (xmUI.held && xmUI.held()) return;   // 暂停中（打工 / 小游戏面板）按的键不算教学进度
    if (closed) return; const s = steps[i]; if (!s || !s.keys) return;
    for (const k of s.keys) if (keyHit(k, e.code)) {hit.add(k); const kb = el.querySelector(`kbd[data-k="${CSS.escape(k)}"]`); if (kb) {kb.classList.add('hit'); kb.classList.remove('press'); void kb.offsetWidth; kb.classList.add('press');}}
    if (s.need === 'any' && hit.size) setTimeout(() => ctl.next(), 450);
    if (s.need === 'all' && s.keys.every(k => hit.has(k))) setTimeout(() => ctl.next(), 450);
  };
  addEventListener('keydown', onKey, true);
  poll = setInterval(() => {const s = steps[i]; if (!closed && s && s.until) {try {if (s.until()) ctl.next();} catch (e) {}}}, 250);
  const ctl = {
    get step() {return i;},
    next() {if (closed) return; if (i >= steps.length - 1) finish(false); else {i++; render();}},
    prev() {if (!closed && i > 0) {i--; render();}},
    go(k) {if (!closed && steps[k]) {i = k; render();}},
    close(silent) {if (closed) return; closed = true; clearInterval(poll); removeEventListener('keydown', onKey, true); el.classList.add('out'); setTimeout(() => el.remove(), 300); if (xmUI._tut === ctl) xmUI._tut = null;},
  };
  xmUI._tut = ctl; render(); return ctl;
};
xmUI.resetTutorial = id => {try {localStorage.removeItem('xm.tut.' + id);} catch (e) {}};

// ---- 浮字 ----
// xmUI.float(text, {at: 'wallet'|'stamina'|'center'|元素|[x,y], kind: 'gain'|'cost'|'up'|'down'|'info'})
// xmUI.money(+40) / xmUI.money(-25)：在钱包旁边飘「+¥40」「−¥25」
// xmUI.stamina(+35) / xmUI.stamina(-5)：在体力条旁边飘「体力 +35」
// xmUI.autoMoney = true（默认）：钱包余额一变就自动飘字，玩法里就不用再调 money()；要自己控制就设成 false
xmUI.float = function (text, o = {}) {
  let x = innerWidth / 2, y = innerHeight * .42;
  const at = o.at || 'center', pick = id => document.getElementById(id);
  const tgt = at === 'wallet' ? document.querySelector('#hudw .m') : at === 'stamina' ? pick('gst') : at instanceof Element ? at : null;
  if (tgt) {const r = tgt.getBoundingClientRect(); x = r.left - 8; y = r.top + r.height / 2;} else if (Array.isArray(at)) [x, y] = at;
  const f = document.createElement('div'); f.className = 'xfloat ' + (o.kind || 'info') + (tgt ? ' side' : ''); f.textContent = text;
  f.style.left = x + 'px'; f.style.top = y + 'px'; document.body.appendChild(f);
  setTimeout(() => f.remove(), 1700); return f;
};
xmUI.money = n => n && xmUI.float((n > 0 ? '+¥' : '−¥') + Math.abs(Math.round(n)), {at: 'wallet', kind: n > 0 ? 'gain' : 'cost'});
xmUI.stamina = n => n && xmUI.float('体力 ' + (n > 0 ? '+' : '−') + Math.abs(Math.round(n)), {at: 'stamina', kind: n > 0 ? 'up' : 'down'});
if (xmUI.autoMoney === undefined) xmUI.autoMoney = true;
{let last = null; setInterval(() => {const v = window.__v2, m = v && v.ride && v.ride.G ? v.ride.G.money : null; if (m === null) return; if (last !== null && m !== last && xmUI.autoMoney) xmUI.money(m - last); last = m;}, 300);}

// 6) 给玩法设计的简化接口（G6 新手教学）：步骤由调用方自己管，组件只负责显示。
//    ctx.ui 和 window.xmUI 是同一个对象。
// xmUI.teach({step, total, title, text, keys, skip: () => {}}) → {close(), done()}
//   keys 按到就变绿（不会自动翻页）；done() 打勾动画后自动关；skip 传了函数就显示「跳过教学」
xmUI.teach = function (o = {}) {
  if (xmUI._tut) xmUI._tut.close(true);
  const el = document.createElement('div'); el.id = 'xmtut'; el.className = 'panel pop'; document.body.appendChild(el);
  const n = o.total || 1, k = o.step || 1;
  el.innerHTML = `<div class="th"><span class="tg">新手教学 · ${k} / ${n}</span>${o.skip ? '<button class="sk">跳过教学</button>' : ''}</div>
<div class="tt">${esc(o.title || '')}</div>${o.text ? `<div class="tx">${esc(o.text)}</div>` : ''}
${o.keys && o.keys.length ? `<div class="ks">${o.keys.map(x => `<kbd data-k="${esc(x)}">${esc(x)}</kbd>`).join('')}</div>` : ''}
<div class="tf"><span class="dots">${Array.from({length: n}, (_, i) => `<i class="${i === k - 1 ? 'on' : i < k - 1 ? 'ok' : ''}"></i>`).join('')}</span><span class="wait">完成上面的操作就会继续</span></div><div class="ok">✓</div>`;
  let closed = false;
  const onKey = e => {if (closed || !o.keys || (xmUI.held && xmUI.held())) return; for (const x of o.keys) if (keyHit(x, e.code)) {const kb = el.querySelector(`kbd[data-k="${CSS.escape(x)}"]`); if (kb) {kb.classList.add('hit'); kb.classList.remove('press'); void kb.offsetWidth; kb.classList.add('press');}}};
  addEventListener('keydown', onKey, true);
  const ctl = {
    close() {if (closed) return; closed = true; removeEventListener('keydown', onKey, true); el.classList.add('out'); setTimeout(() => el.remove(), 300); if (xmUI._tut === ctl) xmUI._tut = null;},
    done() {if (closed) return; el.classList.add('done'); setTimeout(() => ctl.close(), 750);},
  };
  const sk = el.querySelector('.sk'); if (sk) sk.onclick = () => {ctl.close(); o.skip();};
  xmUI._tut = ctl; return ctl;
};
// xmUI.tip({title, text, keys, ms}) → {close()}：一次性小提示卡，ms 毫秒后自动关（默认 5000），按 Esc 也关
xmUI.tip = function (o = {}) {
  const old = document.getElementById('xtip'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'xtip'; el.className = 'panel';
  el.innerHTML = `${o.title ? `<b>${esc(o.title)}</b>` : ''}${o.text ? `<span>${esc(o.text)}</span>` : ''}${o.keys && o.keys.length ? `<div class="ks">${o.keys.map(x => `<kbd>${esc(x)}</kbd>`).join('')}</div>` : ''}<small>Esc 关闭</small>`;
  document.body.appendChild(el);
  let closed = false;
  const onKey = e => {if (e.code === 'Escape') ctl.close();};
  const ctl = {close() {if (closed) return; closed = true; clearTimeout(t); removeEventListener('keydown', onKey, true); el.classList.add('out'); setTimeout(() => el.remove(), 300);}};
  const t = setTimeout(() => ctl.close(), o.ms || 5000);
  addEventListener('keydown', onKey, true);
  return ctl;
};
// 挂到 ctx.ui（main.js 建好 window.__v2 之后）
{const hook = setInterval(() => {const v = window.__v2; if (v && v.ctx) {v.ctx.ui = xmUI; clearInterval(hook);}}, 100);}

// ---------- 界面昼夜主题：跟着 setTod 在 <html> 上写 data-tod，ui.css 里的颜色变量 1.6 秒渐变过去 ----------
//    沙盘算白天。天气预留：xmUI.setWeather('rain') 变灰、对比度低一点，xmUI.setWeather('') 恢复。
xmUI.setTheme = function (k) {document.documentElement.dataset.tod = k === 'night' || k === 'dusk' ? k : 'day';};
xmUI.setWeather = function (w) {const r = document.documentElement; if (w) r.dataset.weather = w; else delete r.dataset.weather;};
{const hook = setInterval(() => {const c = window.__v2 && window.__v2.ctx; if (!c || !c.onTod) return; clearInterval(hook);
  const apply = t => xmUI.setTheme(t && t.sand ? 'day' : t && t.night >= 1 ? 'night' : t && t.night > 0 ? 'dusk' : (c.getTod ? c.getTod() : 'day'));
  c.onTod.push(apply); const k = c.getTod && c.getTod(); xmUI.setTheme(k === 'sand' ? 'day' : k);}, 100);}


// 7) 入口引导（U6）：走到能进的大门 150 米内，屏幕上出现「XX · 入口 · 35 米」：
//    大门在画面里就浮在门上方（下面一个小三角），不在画面里就贴着屏幕边缘、箭头指过去；进了门（站到门里侧）、到了门口或走远就消失。
//    A 塔电梯这种在室内的不提示（它的「门」是商场正门）。数据：v2/entrances.js（地编 D5）。
{
  const ENT = ENTRANCES.filter(e => e.kind !== 'lift');
  const el = document.createElement('div'); el.id = 'xent'; el.className = 'panel';
  el.innerHTML = '<svg class="ar" viewBox="0 0 24 24"><path d="M5 12h12M12 6l6 6-6 6" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="tx"><small>入口</small><b></b></span><i class="dn"></i>';
  document.body.appendChild(el);
  const nmEl = el.querySelector('b'), arEl = el.querySelector('.ar');
  let V3 = null, lastTxt = '';
  const hide = () => {if (el.style.display !== 'none') el.style.display = 'none';};
  hide();
  function tick() {
    requestAnimationFrame(tick);
    const v = window.__v2; if (!v || !v.ctx || !v.camera || document.getElementById('xtitle')) return hide();
    const mode = v.ctx.getMode && v.ctx.getMode(); if (mode !== 'walk' && mode !== 'drive') return hide();
    const P = mode === 'drive' ? v.drive && v.drive.S : v.P; if (!P) return hide();
    const gnd = v.ground || v.ctx.ground; const g0 = gnd ? gnd(P.x, P.z) : 0;
    if (mode === 'walk' && P.y !== undefined && P.y - g0 > 6) return hide();          // 在楼上（室内楼层、观光厅）
    if (v.ctx.metroRide && v.ctx.metroRide.R.aboard) return hide();                    // 坐在地铁车厢里（玩法设计）
    // 开车时（UI设计 2026-12-01）：只提示当前追踪任务的目的地那个入口，别的入口不出，免得标签浮在路中间挡视线
    let only = null;
    if (mode === 'drive') {const q = v.ctx.quests, t = q && q.tracked && q.tracked(); only = t && t.at; if (!only) return hide();}
    let best = null, bd = 150;
    for (const e of ENT) {
      if (only && Math.hypot(e.door[0] - only.x, e.door[1] - only.z) > 40) continue;
      const dx = P.x - e.door[0], dz = P.z - e.door[1], d = Math.hypot(dx, dz); if (d >= bd) continue;
      if (e.kind === 'door') {const ox = e.stand[0] - e.door[0], oz = e.stand[1] - e.door[1]; if (dx * ox + dz * oz < -1 * Math.hypot(ox, oz) && d < 90) {if (d < 60) {best = null; break;} continue;}}   // 在门里侧、离门不远 = 进去了（在楼背后的外面不算）
      bd = d; best = e;
    }
    if (!best || bd < (best.kind === 'board' ? Math.min(best.r || 12, 12) : 4)) return hide();   // 到门口了，交给「按 F」提示 / 走进去
    if (!V3) V3 = v.camera.position.clone();
    const gy = gnd ? gnd(best.door[0], best.door[1]) : 0;
    V3.set(best.door[0], gy + 4, best.door[1]).project(v.camera);
    const W = innerWidth, H = innerHeight;
    let sx = (V3.x + 1) / 2 * W, sy = (1 - V3.y) / 2 * H; const behind = V3.z > 1;
    if (behind) {sx = W - sx; sy = H - sy;}
    const txt = best.name + '|' + Math.round(bd);
    if (txt !== lastTxt) {lastTxt = txt; nmEl.textContent = `${best.name} · ${Math.round(bd)} 米`;}
    el.style.display = 'flex';
    const hr = document.getElementById('hudR'), mxL = 150, mxR = hr ? W - hr.getBoundingClientRect().left + 140 : 150, myT = 96, myB = 140;   // 右边让开小地图那一列
    const inView = !behind && sx > mxL && sx < W - mxR + 110 && sy > myT && sy < H - myB;
    if (inView) {el.classList.add('on'); el.classList.remove('edge'); el.style.left = sx + 'px'; el.style.top = sy + 'px';}
    else {
      // 贴边：从屏幕中心朝目标方向射出去，和安全框求交
      const cx = W / 2, cy = H / 2; let dx = sx - cx, dy = sy - cy; if (!dx && !dy) dy = -1;
      const k = Math.min((dx > 0 ? W - mxR - cx : mxL - cx) / dx || Infinity, (dy > 0 ? H - myB - cy : myT - cy) / dy || Infinity);
      const ex = cx + dx * Math.abs(k), ey = cy + dy * Math.abs(k);
      el.classList.add('edge'); el.classList.remove('on'); el.style.left = ex + 'px'; el.style.top = ey + 'px';
      arEl.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
    }
  }
  requestAnimationFrame(tick);
}

// ---------- 弹窗排队（v=369）：盖章、任务完成、新任务、新的一天、委托完成……一张一张出，不再叠在一起 ----------
//    xmUI.popup({el, show, hide, ms, key})：el 是弹窗元素（点一下跳过），show() 显示、hide() 收起，ms 停留毫秒。
//    排到它时才调用 show；ms 到了或被点掉就 hide，隔 0.45 秒（等淡出）再出下一张。同 key 的还没出就合并成最新那张。
//    有弹窗时给 <body> 加 .xpop：教学卡、小提示先让开（淡出），弹窗都出完再回来。xmUI.popupBusy() 查询是否还有弹窗。
{
  const Q = []; let cur = null, timer = 0;
  const done = () => {if (!cur) return; const c = cur; cur = null; clearTimeout(timer);
    try {c.hide && c.hide();} catch (e) {console.error('弹窗收起', e);}
    if (c.el) {c.el.style.pointerEvents = ''; c.el.removeEventListener('pointerdown', c.skip); c.el.classList.remove('xskip');}
    timer = setTimeout(next, 450);};
  const next = () => {
    timer = 0; if (cur) return; if (Q.length && !Q.some(q => q.pass) && xmUI.talking?.()) {timer = setTimeout(next, 300); return;}   // 主线正在说话（story.js）：等它说完再出，一次只出一样
    const qi = H.size ? Q.findIndex(q => q.pass) : 0, c = qi >= 0 ? Q.splice(qi, 1)[0] : null;   // 暂停中只出带 pass 的
    if (!c) {if (!Q.length) document.body.classList.remove('xpop'); return;}
    cur = c; document.body.classList.add('xpop');
    try {c.show && c.show();} catch (e) {console.error('弹窗显示', e); cur = null; return next();}
    if (c.el) {c.skip = e => {e.stopPropagation(); done();}; c.el.style.pointerEvents = 'auto'; c.el.classList.add('xskip'); c.el.addEventListener('pointerdown', c.skip);}
    timer = setTimeout(done, c.ms || 3000);
  };
  xmUI.popup = function (o) {
    if (o.key) {const i = Q.findIndex(q => q.key === o.key); if (i >= 0) Q.splice(i, 1);}
    Q.push(o); document.body.classList.add('xpop'); if (!cur && !timer) next();   // 正在等上一张淡出时，淡出完会自己接着出
  };
  xmUI.popupBusy = () => !!cur || Q.length > 0;
  // 暂停 / 恢复（12-03，总策划：打工、功夫茶、沙狐球这类 C 模式面板上，别让教学卡、新的一天、盖章压在上面）
  //   xmUI.hold(key)：开始暂停（key 随便起，比如 'job'；几处同时暂停，全部 release 才恢复）。正在出的弹窗先收起，放回队首，恢复后重出
  //   xmUI.release(key)：恢复，排着的弹窗接着出；xmUI.held()：现在是不是暂停中
  //   暂停期间：弹窗只出带 pass: true 的（打卡上班提示 workIn 就带）；教学卡、小提示藏起来，按键也不算教学进度。body 带 .xhold
  const H = new Set();
  xmUI.hold = (key = 'x') => {const was = H.size; H.add(key); document.body.classList.add('xhold');
    if (!was && cur && !cur.pass) {const c = cur; clearTimeout(timer); cur = null; try {c.hide && c.hide();} catch (e) {} if (c.el) {c.el.style.pointerEvents = ''; c.el.removeEventListener('pointerdown', c.skip); c.el.classList.remove('xskip');} Q.unshift(c); timer = 0;}};
  xmUI.release = (key = 'x') => {H.delete(key); if (H.size) return; document.body.classList.remove('xhold'); if (!cur && !timer) timer = setTimeout(next, 450);};
  xmUI.held = () => H.size > 0;
  // 网约车等候条只压住其它提示，不接管步行的镜头和人物。
  xmUI.heldExcept = key => H.size > (H.has(key) ? 1 : 0);
  xmUI.popupSkip = () => done();
}

// ---------- 状态标记（UI设计 2026-12-01）：开车 body.xdrive、驾驶座视角 body.xcockpit，ui.css 据此挪速度表、收小教学卡 ----------
setInterval(() => {const v = window.__v2, b = document.body; if (!v || !v.ctx || !b) return;
  const drive = v.ctx.getMode && v.ctx.getMode() === 'drive'; let cam = null; if (drive) {try {cam = localStorage.getItem('xm.camMode');} catch (e) {}}
  b.classList.toggle('xdrive', !!drive); b.classList.toggle('xcockpit', !!drive && cam === 'cockpit');}, 200);
