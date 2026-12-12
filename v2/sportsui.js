// 体育运动界面（UI设计 · 2026-12-04，总策划《体育运动设计》）：跑步 HUD、倒计时、点球方向和蓄力、投篮角度、成绩弹窗、手机「运动」App。
// 游泳、广场舞的节奏条是外包任务书 29 的 v2/rhythm.js，不在这里。
// 只管界面和按键判定，玩法、计时、成绩存档在玩法设计那边。样式在 ui.css「运动」一节；用法见「UI设计-组件用法.md」第 10 节。
//   xmUI.sportMode(on)                                   运动期间藏掉不需要的 HUD（body.xsport）并让弹窗排队（xmUI.hold('sport')）
//   xmUI.countdown(n, onGo)                              正中大字 3、2、1、开跑
//   xmUI.sportHud({icon, title}) → {set({...}), close()}  顶部正中计时牌：大字时间、圈速、最好成绩、体力条
//   xmUI.dirPick({cols, rows, onPick}) → {close()}       点球：选方向（球门格子）
//   xmUI.charge({label, speed, sweet, onRelease}) → {close()}   按住蓄力、松开出力（0~1 来回涨落）
//   xmUI.angle({label, min, max, sweet, speed, onLock}) → {close()}   摆针选角度，按一下锁定
//   xmUI.sportResult({icon, title, main, sub, rows, record, prize, line, onClose})   成绩弹窗（破纪录有彩纸、印章）
const xmUI = window.xmUI = window.xmUI || {};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mk = (cls, html, parent = document.body) => {const d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; parent.appendChild(d); return d;};
const now = () => performance.now() / 1000;
// 秒 → 「1:05.3」；不到一分钟「42.7」
export const fmtTime = s => {if (s == null || !isFinite(s)) return '—'; s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m ? `${m}:${r.toFixed(1).padStart(4, '0')}` : r.toFixed(1);};
xmUI.fmtTime = fmtTime;
// 一个按帧跑的小循环（关掉就停）
function loop(fn) {let on = true, last = now(); const f = () => {if (!on) return; const t = now(), dt = Math.min(.05, t - last); last = t; fn(dt, t); requestAnimationFrame(f);}; requestAnimationFrame(f); return () => {on = false;};}

// ================= 运动模式：藏 HUD、弹窗排队 =================
let sportOn = false;
xmUI.sportMode = function (on) {
  on = !!on; if (on === sportOn) return; sportOn = on;
  document.body.classList.toggle('xsport', on);
  if (on) {if (xmUI.hold) xmUI.hold('sport');} else if (xmUI.release) xmUI.release('sport');
};

// ================= 倒计时 =================
xmUI.countdown = function (n = 3, onGo, goText = '开跑！') {
  const el = mk('xsp-count'); let k = n;
  const show = (t, go) => {el.innerHTML = `<b class="${go ? 'go' : ''}">${esc(t)}</b>`; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');};
  show(k);
  const id = setInterval(() => {k--; if (k > 0) show(k); else if (k === 0) {show(goText, true); try {onGo && onGo();} catch (e) {console.error('倒计时 onGo', e);}} else {clearInterval(id); el.remove();}}, 800);
  return {close() {clearInterval(id); el.remove();}};
};

// ================= 计时牌（跑步、游泳、投篮挑战） =================
let hud = null;
xmUI.sportHud = function ({icon = '🏃', title = ''} = {}) {
  if (hud) hud.close();
  const el = mk('xsp-hud', `<div class="hd"><span class="ic">${esc(icon)}</span><b>${esc(title)}</b></div><div class="tm">0.0</div><div class="sub"></div><div class="st"><i></i><em>体力</em></div><div class="ex"></div>`);
  const $ = s => el.querySelector(s);
  const api = {
    set(o = {}) {
      if (o.time != null) $('.tm').textContent = fmtTime(o.time);
      if (o.pace) {$('.tm').classList.toggle('ahead', o.pace === 'ahead'); $('.tm').classList.toggle('behind', o.pace === 'behind');}
      const parts = [];
      if (o.laps) parts.push(`第 <b>${Math.min(o.lap || 1, o.laps)}</b> / ${o.laps} 圈`);
      if (o.lapTimes && o.lapTimes.length) parts.push(`上圈 <b>${fmtTime(o.lapTimes[o.lapTimes.length - 1])}</b>`);
      if (o.best !== undefined) parts.push(`最好 <b>${o.best == null ? '—' : fmtTime(o.best)}</b>`);
      if (parts.length) $('.sub').innerHTML = parts.join('<i>·</i>');
      if (o.stamina != null) {const v = clamp(o.stamina, 0, 1); $('.st i').style.height = (v * 100) + '%'; $('.st').classList.toggle('low', v < .25); $('.st').classList.toggle('sprint', !!o.sprint); el.classList.add('hasst');}
      if (o.extra) $('.ex').innerHTML = o.extra.map(([k, v]) => `<span>${esc(k)} <b>${esc(v)}</b></span>`).join('');
    },
    close() {el.remove(); if (hud === api) hud = null;},
  };
  hud = api; return api;
};

// ================= 点球：选方向 =================
xmUI.dirPick = function ({cols = 3, rows = 2, onPick, hint = '方向键选位置，空格射这里'} = {}) {
  const el = mk('xsp-dir', `<div class="goal" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr)">${Array.from({length: cols * rows}, (_, i) => `<button data-i="${i}"><i></i></button>`).join('')}</div><p>${esc(hint)}</p>`);
  let cur = Math.floor(cols / 2) + (rows - 1) * cols, done = false;   // 默认下中
  const paint = () => el.querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.i === cur));
  const pick = i => {if (done) return; done = true; cur = i; paint(); el.classList.add('locked'); setTimeout(() => api.close(), 260); try {onPick && onPick(i);} catch (e) {console.error('点球 onPick', e);}};
  const key = e => {
    const c = cur % cols, r = Math.floor(cur / cols); let hit = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') cur = r * cols + Math.max(0, c - 1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') cur = r * cols + Math.min(cols - 1, c + 1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') cur = Math.max(0, r - 1) * cols + c;
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') cur = Math.min(rows - 1, r + 1) * cols + c;
    else if (e.code === 'Space' || e.code === 'Enter') pick(cur); else hit = false;
    if (hit) {e.preventDefault(); e.stopImmediatePropagation(); paint();}
  };
  el.addEventListener('pointerover', e => {const b = e.target.closest('button'); if (b && !done) {cur = +b.dataset.i; paint();}});
  el.addEventListener('click', e => {const b = e.target.closest('button'); if (b) pick(+b.dataset.i);});
  addEventListener('keydown', key, true); paint();
  const api = {close() {removeEventListener('keydown', key, true); el.remove();}};
  return api;
};

// ================= 蓄力条：按住空格 / 左键，松开出力 =================
xmUI.charge = function ({label = '力度', speed = .9, sweet = [.6, .85], onRelease, hint = '按住空格蓄力，松开射出'} = {}) {
  const el = mk('xsp-bar', `<div class="lb">${esc(label)}</div><div class="track"><i class="sweet" style="left:${sweet[0] * 100}%;width:${(sweet[1] - sweet[0]) * 100}%"></i><i class="fill"></i><i class="cap"></i></div><p>${esc(hint)}</p>`);
  const fill = el.querySelector('.fill'), cap = el.querySelector('.cap');
  let v = 0, dir = 1, holding = false, done = false;
  const stopLoop = loop(dt => {if (!holding || done) return; v += dir * speed * dt; if (v >= 1) {v = 1; dir = -1;} if (v <= 0) {v = 0; dir = 1;} fill.style.width = (v * 100) + '%'; cap.style.left = (v * 100) + '%'; el.classList.toggle('in', v >= sweet[0] && v <= sweet[1]);});
  const down = e => {if (done || (e.type === 'keydown' && (e.code !== 'Space' || e.repeat))) return; if (e.type === 'keydown') {e.preventDefault(); e.stopImmediatePropagation();} holding = true; el.classList.add('hold');};
  const up = e => {if (done || !holding || (e.type === 'keyup' && e.code !== 'Space')) return; if (e.type === 'keyup') {e.preventDefault(); e.stopImmediatePropagation();} holding = false; done = true; el.classList.add('locked');
    setTimeout(() => api.close(), 380); try {onRelease && onRelease(v);} catch (er) {console.error('蓄力 onRelease', er);}};
  addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('pointerdown', down, true); addEventListener('pointerup', up, true);
  const api = {close() {stopLoop(); removeEventListener('keydown', down, true); removeEventListener('keyup', up, true); removeEventListener('pointerdown', down, true); removeEventListener('pointerup', up, true); el.remove();}, value: () => v};
  return api;
};

// ================= 角度：摆针来回摆，按一下锁定 =================
xmUI.angle = function ({label = '角度', min = 35, max = 70, sweet = [50, 58], speed = .8, onLock, hint = '摆到绿区按空格锁定'} = {}) {
  const span = max - min, a0 = (sweet[0] - min) / span, a1 = (sweet[1] - min) / span;
  const el = mk('xsp-ang', `<div class="lb">${esc(label)}</div><div class="dial"><svg viewBox="0 0 200 110"><path class="arc" d="M10 100 A90 90 0 0 1 190 100"/><path class="sw" d=""/></svg><i class="needle"></i><b class="deg"></b></div><p>${esc(hint)}</p>`);
  const pt = f => {const a = Math.PI * (1 - f); return [100 + Math.cos(a) * 90, 100 - Math.sin(a) * 90];};   // f 0~1 对应左到右
  {const [x0, y0] = pt(a0), [x1, y1] = pt(a1); el.querySelector('.sw').setAttribute('d', `M${x0} ${y0} A90 90 0 0 1 ${x1} ${y1}`);}
  const nd = el.querySelector('.needle'), dg = el.querySelector('.deg');
  let f = 0, dir = 1, done = false;
  const stopLoop = loop(dt => {if (done) return; f += dir * speed * dt; if (f >= 1) {f = 1; dir = -1;} if (f <= 0) {f = 0; dir = 1;}
    nd.style.transform = `rotate(${-90 + f * 180}deg)`; const deg = Math.round(min + f * span); dg.textContent = deg + '°'; el.classList.toggle('in', f >= a0 && f <= a1);});
  const lock = e => {if (done) return; if (e.type === 'keydown') {if (e.code !== 'Space' || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation();} done = true; el.classList.add('locked');
    setTimeout(() => api.close(), 420); try {onLock && onLock(min + f * span);} catch (er) {console.error('角度 onLock', er);}};
  addEventListener('keydown', lock, true); addEventListener('pointerdown', lock, true);
  const api = {close() {stopLoop(); removeEventListener('keydown', lock, true); removeEventListener('pointerdown', lock, true); el.remove();}};
  return api;
};

// ================= 成绩弹窗 =================
let resEl = null;
xmUI.sportResult = function (r = {}) {
  if (hud) hud.close();
  if (!resEl) {resEl = mk('xsp-res'); resEl.id = 'xspres';}
  let closed = false;
  const close = () => {if (closed) return; closed = true; resEl.classList.remove('on'); removeEventListener('keydown', key, true); setTimeout(() => {if (!resEl.classList.contains('on')) resEl.innerHTML = '';}, 300); try {r.onClose && r.onClose();} catch (e) {console.error('成绩 onClose', e);}};
  const key = e => {if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'Space') {e.preventDefault(); e.stopImmediatePropagation(); close();}};
  const conf = r.record ? Array.from({length: 46}, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 9) * .09}s;--r:${(i * 53) % 360}deg;--c:${['#ffcf4a', '#ff7a59', '#5cc6ff', '#7bd88f', '#c98bff'][i % 5]}"></i>`).join('') : '';
  resEl.innerHTML = `<div class="conf">${conf}</div><div class="card">
<div class="k">${esc(r.icon || '🏅')} ${esc(r.title || '成绩')}</div>
${r.record ? '<div class="seal">新纪录</div>' : ''}
<div class="main">${esc(r.main || '')}</div>${r.sub ? `<div class="sub">${esc(r.sub)}</div>` : ''}
${r.rows && r.rows.length ? `<div class="bill">${r.rows.map(([k, v]) => `<div class="r"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
<div class="prize">本局获得 <b>¥${esc(r.prize || 0)}</b></div><p class="line">各项目首次建立纪录后，首次破纪录仅奖一次¥20；之后不重复发钱。</p>
${r.line ? `<p class="line">${esc(r.line)}</p>` : ''}
<button class="ok">好的</button></div>`;
  resEl.querySelector('.ok').addEventListener('click', close);
  try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
  resEl.classList.remove('on'); void resEl.offsetWidth; resEl.classList.add('on', ...(r.record ? ['rec'] : [])); if (!r.record) resEl.classList.remove('rec');
  addEventListener('keydown', key, true);
  return {close};
};

// ================= 手机「运动」App =================
let sel = null;
function sportIcon(o) {
  const k = o.id.replace(/^(run|swim)\d+$/, '$1');
  if (!['run','pk','hoop60','swim','dance'].includes(k)) return esc(o.icon);
  return '<img src="../assets/ui/play/play_'+k+'.webp" width="42" height="42" style="object-fit:contain;max-width:100%;max-height:100%" alt="">';
}
export function sportsHTML() {
  const c = window.__v2 && window.__v2.ctx, S = c && c.sports && c.sports.stats; if (!S) return '<div class="card tip">运动记录还没准备好</div>';
  let L = []; try {L = c.sports.stats() || [];} catch (e) {console.error('运动 stats()', e);}
  if (sel && !L.some(o => o.id === sel)) sel = null;
  if (sel) {const o = L.find(x => x.id === sel);
    return `<button class="xs-link xw-back" data-xsp="back"><span>‹ 全部项目</span><i></i></button>
<div class="xsp-top"><span class="ic">${sportIcon(o)}</span><div><small>${esc(o.place || '')}</small><b>${esc(o.n)}</b><span>最好 ${esc(o.best || '还没成绩')} · 玩过 ${o.times || 0} 次</span></div></div>
<div class="card"><div class="lb">排行榜 · 厦大同学</div><ol class="xsp-board">${(o.board || []).map((b, i) => `<li class="${b.me ? 'me' : ''}"><i>${i + 1}</i><span>${esc(b.n)}</span><b>${esc(b.v)}</b></li>`).join('')}</ol></div>
${o.tip ? `<div class="card tip">${esc(o.tip)}</div>` : ''}`;}
  const tot = L.reduce((s, o) => s + (o.times || 0), 0);
  return `<div class="xsp-top"><span class="ic">🏟️</span><div><small>上弦场 · 厦门体育中心</small><b>${tot ? `一共运动了 ${tot} 次` : '去运动一下吧'}</b><span>破纪录有奖金 · 运动完神清气爽，体力上限 +10</span></div></div>
${L.map(o => `<button class="xsp-it" data-xsp="open:${esc(o.id)}"><span class="ic">${sportIcon(o)}</span><div><b>${esc(o.n)}</b><small>${esc(o.place || '')}</small></div><div class="bs"><b>${esc(o.best || '—')}</b><small>${o.times ? `${o.times} 次` : '还没玩过'}${o.rank ? ` · 第 ${o.rank} 名` : ''}</small></div><i>›</i></button>`).join('')}`;
}
export function sportsClick(a) {
  const c = window.__v2 && window.__v2.ctx; if (!c) return; const [k, id] = a.split(':');
  if (k === 'open') sel = id; else if (k === 'back') sel = null;
  c.phoneUI.render(); const bd = document.querySelector('#gphone .bd'); if (bd) bd.scrollTop = 0;
}
export function sportsReset() {sel = null;}
