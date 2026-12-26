import {appIcon} from './ui_icons.js?v=1012';
// ---------- 时间自己调（玩法设计 2026-12-06，用户反馈，总策划派 ②）----------
// 手机「时间」App（主屏图标在 phone_ui.js 的 APPS 里，页面 ctx.phonePages.clock）：
//   · 跳到某个时刻：早上 07:00、中午 12:00、黄昏 17:30、夜里 20:00，或者拨到具体几点（半小时一格）再「跳过去」。
//     只往后跳（跳到下一个这个钟点：现在 15:00 选「早上」= 明天 07:00），免得每日委托、店铺结账这些按天算的倒回去。
//   · 时间流速：暂停、慢速 1 秒 = 10 秒、正常 1 秒 = 1 分钟、快速 1 秒 = 5 分钟。存 xm.timeRate。
// 游戏时钟在 ride.js 每帧 G.min += dt × ctx.timeScale()；这里给 timeScale：放烟花 / 无人机的时候固定 1 秒 = 1 秒（节目单 5 分钟就是 5 分钟），其余按玩家选的流速。
// 天色：showtime.js 看时钟跨过 05:30 / 17:00 / 19:00 自动换；跳过烟花开场：showtime.js 看到时钟一下跳很多，把跳过去的场次算放过了，不补放。
export function makeTimeCtl(ctx) {
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const G = () => ctx.game;
  const clock = () => G() && G().clock ? G().clock() : 0, mday = () => ((clock() % 1440) + 1440) % 1440;
  const hm = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m) % 60).padStart(2, '0')}`;
  const RATES = [['pause', '⏸', '暂停', 0], ['slow', '🐢', '慢速 · 1 秒 = 10 秒', 1 / 6], ['normal', '▶', '正常 · 1 秒 = 1 分钟', 1], ['fast', '⏩', '快速 · 1 秒 = 5 分钟', 5]];
  let rate = (() => {try {return localStorage.getItem('xm.timeRate') || 'normal';} catch (e) {return 'normal';}})();
  if (!RATES.some(r => r[0] === rate)) rate = 'normal';
  const rateV = () => (RATES.find(r => r[0] === rate) || RATES[2])[3];
  ctx.timeScale=()=>{
    if(rate==='pause')return 0;
    const T=ctx.showtime;
    return T?.sky?.playing&&!T.playing?.()?.ambient?1/60:rateV();
  };   // 主秀按真实时长，短场沿用玩家选择的流速。
  function setRate(k) {if (!RATES.some(r => r[0] === k)) return; rate = k; try {localStorage.setItem('xm.timeRate', k);} catch (e) {} badge(); const r = RATES.find(q => q[0] === k); toast(`时间 · ${r[2]}`, k === 'pause' ? '时钟停了，天色不变；手机「时间」里恢复' : '');}
  // m：分钟数（420 = 07:00），也收 '07:00' / '7:30' 这种字符串；别的一律不跳（以前传空值会把时钟弄成 NaN）
  function jumpTo(m) {if (typeof m === 'string') {const t = /^(\d{1,2}):(\d{2})$/.exec(m.trim()); m = t ? +t[1] * 60 + +t[2] : NaN;}
    if (typeof m !== 'number' || !isFinite(m)) {console.warn('timeCtl.jumpTo 要分钟数或 HH:MM', m); return false;} m = ((Math.round(m) % 1440) + 1440) % 1440;
    const now = clock(), cur = mday(); let d = (m - cur + 1440) % 1440; if (d < 1) d = 1440;   // 只往后跳：到下一个这个钟点
    if (G() && G().advance) G().advance(d); void now; const C = ctx.calendar; toast(`跳到 ${hm(m)}`, `${C ? C.text() : ''}${d >= 720 ? ' · 过了 ' + Math.round(d / 60) + ' 小时' : ''}`); badge(); return true;}

  // ---- 屏幕右上：暂停 / 快慢的时候一个小标签（正常不显示）----
  const bd = document.createElement('div');
  bd.style.cssText = 'position:fixed;right:18px;top:8px;z-index:31;padding:3px 10px;border-radius:10px;background:rgba(20,30,50,.78);color:#fff;font:bold 12px "Microsoft YaHei",sans-serif;display:none;pointer-events:none';
  document.body.appendChild(bd);
  function badge() {const r = RATES.find(q => q[0] === rate); if (rate === 'normal') {bd.style.display = 'none'; return;} bd.style.display = 'block'; bd.textContent = `${r[1]} ${rate === 'pause' ? '时间暂停' : r[2]}`;}
  badge();

  // ---- 手机「时间」页 ----
  let dial = Math.round(mday() / 30) * 30 % 1440;
  const btn = (k, v, t, on) => `<button data-tc="${k}:${v}" style="border:0;border-radius:12px;padding:9px 10px;margin:3px;font:inherit;font-weight:700;cursor:pointer;background:${on ? 'var(--acc,#e8612d)' : 'var(--chip,#f1e6d2)'};color:${on ? '#fff' : 'var(--cink,#4a3426)'}">${t}</button>`;
  function html() {
    const C = ctx.calendar, T = ctx.showtime, nf = T && T.next && T.next('fireworks'), nd = T && T.next && T.next('drones');
    const live=T?.playing?.();
    const where=s=>s.where==='seaworld'?'海上世界':'鹭江';
    const subtitle=live?(rate==='pause'?' · 演出暂停':live.ambient?' · 海湾短场':' · 主场演出按真实时长播放'):'';
    return `<div style="padding:6px 4px;font:14px 'Microsoft YaHei',sans-serif;color:var(--cink,#4a3426)">
<div class="card" style="text-align:center;padding:14px"><div style="font-size:40px;font-weight:900;letter-spacing:1px">${hm(mday())}</div><div style="opacity:.75">${C ? C.text() : ''}</div>
<div style="margin-top:4px;font-size:12px;opacity:.7">${RATES.find(r => r[0] === rate)[2]}${subtitle}</div></div>
<div class="lb" style="margin:12px 4px 4px;font-weight:900">跳到</div><div>${[[420,'dawn','早上 07:00'],[720,'day','中午 12:00'],[1050,'dusk','黄昏 17:30'],[1200,'night','夜里 20:00']].map(([m,ic,t])=>btn('jump',m,appIcon(ic)+' '+t,false)).join('')}</div>
<div style="display:flex;align-items:center;gap:6px;margin:6px 4px">${btn('dial', -30, '−', false)}<b style="font-size:22px;min-width:70px;text-align:center">${hm(dial)}</b>${btn('dial', 30, '＋', false)}${btn('jump', dial, '跳过去', true)}</div>
<div style="font-size:12px;opacity:.7;margin:0 4px">只往后跳：选的钟点今天已经过了就是明天的。跳过的烟花、无人机场次不补放。</div>
<div class="lb" style="margin:12px 4px 4px;font-weight:900">时间流速</div><div>${RATES.map(([k,,t]) => btn('rate',k,appIcon(k==='normal'?'resume':k)+' '+t,k===rate)).join('')}</div>
${nf || nd ? `<div style="font-size:12px;line-height:1.8;opacity:.82;margin:10px 4px">
${[nf,nd].filter(Boolean).map(s=>`<div>${appIcon(s.kind==='fireworks'?'fireworks':'drones')} ${where(s)} · ${s.p.n}　${live?.kind===s.kind?'演出中':T.whenText(s)}</div>`).join('')}
${nf&&!live&&nf.t-clock()>2&&nf.t-clock()<1440?btn('jump',nf.start-1,'到烟花开场前 1 分钟',false):''}
</div>` : ''}</div>`;

  }
  ctx.phonePages = Object.assign(ctx.phonePages || {}, {clock: {title: '时间', html}});
  const rerender = () => {const U = ctx.phoneUI; if (U && U.open && U.page === 'clock') U.render();};
  (function hook(n = 0) {const ph = document.getElementById('gphone'); if (!ph) {if (n < 60) setTimeout(() => hook(n + 1), 500); return;}
    ph.addEventListener('click', e => {const b = e.target.closest('[data-tc]'); if (!b) return; e.stopPropagation(); const [k, v] = b.dataset.tc.split(':');
      if (k === 'jump') jumpTo(+v); else if (k === 'dial') dial = ((dial + +v) % 1440 + 1440) % 1440; else if (k === 'rate') setRate(v);
      rerender();});})();
  let rt = 0; (ctx.onFrame = ctx.onFrame || []).push(dt => {rt -= dt || 0; if (rt > 0) return; rt = 1; rerender();});   // 开着「时间」页时每秒刷新钟
  return ctx.timeCtl = {jumpTo, setRate, rate: () => rate, scale: ctx.timeScale};
}
