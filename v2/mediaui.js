// 影城选片 / KTV 点歌 / 歌词滚动 / 播放控制条（UI设计 · v=369）
// 只管界面，不管播放：播放逻辑在 media.js（玩法设计）。四个组件都挂在 window.xmUI 上，样式在 ui.css「影音界面」一节，昼夜主题自动生效。
// 用法详见共享笔记「UI设计-组件用法.md」第 7 节。
//   xmUI.mediaPicker(list, onPick, opts)  选片卡（影城、影音室）
//   xmUI.karaoke(songs, opts)             KTV 点歌台（歌单、已点队列、切歌、暂停）
//   xmUI.lyrics(opts)                     大屏歌词滚动（画在 canvas 上，可直接当 three.js CanvasTexture）
//   xmUI.playbar(opts)                    播放控制条（暂停 / 继续 / 音量 / 切歌 / 退出）
import {SONG_ART} from './ui_art.js?v=1012';
const xmUI = window.xmUI = window.xmUI || {};
const songCv = (s, c = 'cv') => SONG_ART.has(s.id) ? `<img class="${c}" src="../assets/ui/media/song_${s.id}.webp" alt="" onerror="this.remove()">` : '';   // KTV 歌曲封面
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const mmss = s => {s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');};
const durTxt = s => {s = Math.round(s || 0); const m = Math.floor(s / 60), r = s % 60; return m ? (r ? `${m} 分 ${r} 秒` : `${m} 分钟`) : `${r} 秒`;};
const mk = (html, parent = document.body) => {const d = document.createElement('div'); d.innerHTML = html.trim(); const n = d.firstChild; parent.appendChild(n); return n;};
const unlock = () => {try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}};
// 封面占位：按 id 取一组暖色渐变，中间放片名首字和胶片图标
const COVERS = [['#ff9a4d', '#e8612d'], ['#4fb3f2', '#2f6db5'], ['#3fd0a6', '#178a6d'], ['#ffc93c', '#e08a00'], ['#f2665a', '#b8443b'], ['#a98be8', '#6b4fc8']];
const hash = s => {let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h;};
function cover(it, cls = '') {
  const id = {wingit:'fly',caminandes2:'alpaca2',caminandes3:'alpaca3',dailydweebs:'puppy'}[it.id];
  if (id && !it.cover) it = {...it,cover:'../assets/ui/media/film_'+id+'.webp'};
  if (it.cover) return `<div class="xm-cover ${cls}"><img src="${esc(it.cover)}" alt=""></div>`;
  const [a, b] = COVERS[hash(it.id || it.title) % COVERS.length];
  return `<div class="xm-cover ph ${cls}" style="--c1:${a};--c2:${b}"><i>🎬</i><b>${esc((it.title || '?').replace(/[《》]/g, '').slice(0, 2))}</b></div>`;
}
// 键盘：面板打开时接管 ↑↓ / 回车 / Esc（捕获阶段，拦住游戏自己的按键）
function keys(map) {
  const h = e => {const f = map[e.code]; if (!f) return; e.preventDefault(); e.stopPropagation(); f(e);};
  window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true);
}

// ================= 1. 选片卡 =================
// list：[{id, title 中文名, en 英文原名, dur 秒, sub 简介, cover 封面图（可省）, price 票价（0 或不写 = 免费）, tag 小标签（可省）}]
// onPick(item)：点「开始放映 / 买票」时调用；返回 false 表示没成（比如钱不够），面板不关，可配合 picker.msg('钱不够') 提示
// opts：{title 标题胶囊, where 副标题, money 当前余额（显示在右上角）, sel 默认选中 id, onClose}
// 返回 {el, close(), msg(text, bad), select(id), update(list)}
xmUI.mediaPicker = function (list, onPick, opts = {}) {
  xmUI._picker && xmUI._picker.close(true);
  unlock();
  let items = list || [], sel = Math.max(0, items.findIndex(i => i.id === opts.sel)), closed = false;
  const el = mk(`<div class="xmedia xpick panel"><div class="hd"><h2></h2></div><button class="x" title="关闭（Esc）">✕</button><div class="mn"></div><div class="bd"><div class="ls"></div><div class="dt"></div></div><div class="ft"><span class="msg"></span><span class="ks"><kbd>↑</kbd><kbd>↓</kbd> 选片 · <kbd>回车</kbd> 放映 · <kbd>Esc</kbd> 离开</span></div></div>`);
  el.querySelector('.hd h2').textContent = opts.title || '今日排片';
  const mn = el.querySelector('.mn'); if (opts.money != null) mn.textContent = '¥ ' + opts.money; else mn.remove();
  const ls = el.querySelector('.ls'), dt = el.querySelector('.dt'), msgEl = el.querySelector('.msg');
  const btnTxt = it => it.price ? `买票 ¥${it.price}` : '开始放映';
  function render() {
    if (!items.length) {ls.innerHTML = ''; dt.innerHTML = `<div class="empty">今天还没有排片<br><small>片子还在路上，过两天再来</small></div>`; return;}
    ls.innerHTML = items.map((it, i) => `<div class="it${i === sel ? ' on' : ''}" data-i="${i}">${cover(it, 'sm')}<div class="tx"><b>${esc(it.title)}</b><small>${esc(it.en || '')}</small><span class="chip">⏱ ${durTxt(it.dur)}</span></div></div>`).join('');
    const it = items[sel];
    dt.innerHTML = `${cover(it, 'lg')}<div class="nm"><b>${esc(it.title)}</b>${it.tag ? `<span class="chip gr">${esc(it.tag)}</span>` : ''}</div><div class="en">${esc(it.en || '')}</div>
<div class="meta"><span class="chip">⏱ ${durTxt(it.dur)}</span>${it.author ? `<span class="chip">${esc(it.author)}</span>` : ''}${it.price ? `<span class="pr">¥ ${it.price}</span>` : '<span class="chip gr">免费</span>'}</div>
<p class="ds">${esc(it.sub || '')}</p><button class="go">${btnTxt(it)}</button>`;
    dt.querySelector('.go').addEventListener('click', pick);
  }
  ls.addEventListener('click', e => {const r = e.target.closest('.it'); if (r) {sel = +r.dataset.i; msg(''); render();}});
  ls.addEventListener('dblclick', e => {if (e.target.closest('.it')) pick();});
  function pick() {const it = items[sel]; if (!it) return; let ok; try {ok = onPick && onPick(it);} catch (e) {console.error('选片', e);} if (ok !== false) close();}
  function msg(t, bad = true) {msgEl.textContent = t || ''; msgEl.className = 'msg' + (t ? (bad ? ' bad' : ' ok') : '');}
  const offKeys = keys({ArrowUp: () => {if (sel > 0) {sel--; render();}}, ArrowDown: () => {if (sel < items.length - 1) {sel++; render();}}, Enter: pick, Escape: () => close()});
  function close(silent) {if (closed) return; closed = true; offKeys(); el.remove(); if (xmUI._picker === api) xmUI._picker = null; if (!silent && opts.onClose) opts.onClose();}
  el.querySelector('.x').addEventListener('click', () => close());
  render();
  const api = {el, close, msg, select(id) {const i = items.findIndex(x => x.id === id); if (i >= 0) {sel = i; render();}}, update(l) {items = l || []; sel = Math.min(sel, Math.max(0, items.length - 1)); render();}, setMoney(m) {const e = el.querySelector('.mn'); if (e) e.textContent = '¥ ' + m;}};
  return xmUI._picker = api;
};

// ================= 2. KTV 点歌台 =================
// songs：[{id, title 原创歌名, orig 原曲名, author 原曲作者, dur 秒, lyrics: [[秒, '歌词'], …]}]
// opts：{title, onPlay(song) 开始唱这首（玩法去 player.play）, onPause(), onResume(), onStop() 队列唱完 / 关掉伴奏, onClose() 只是收起点歌台（歌继续）}
// 返回控制器 ctl：
//   ctl.add(id) 点歌 · ctl.top(id) 置顶 · ctl.remove(id) 删掉 · ctl.next() 切歌 · ctl.toggle() 暂停 / 继续
//   ctl.ended() 一首放完时玩法调用（自动接下一首） · ctl.now 正在唱 · ctl.queue 已点 · ctl.paused
//   ctl.open() / ctl.close() 打开、收起点歌台（队列和正在唱的保留）
xmUI.karaoke = function (songs, opts = {}) {
  const S = {now: null, queue: [], paused: false, filter: ''};
  const byId = id => songs.find(s => s.id === id);
  let el = null, offKeys = null;
  const call = (f, ...a) => {try {return f && f(...a);} catch (e) {console.error('KTV', e);}};
  function play(song) {S.now = song; S.paused = false; if (song) call(opts.onPlay, song); else call(opts.onStop); render();}
  const ctl = {
    get now() {return S.now;}, get queue() {return S.queue.slice();}, get paused() {return S.paused;}, get isOpen() {return !!el;},
    add(id) {const s = byId(id); if (!s) return; if (!S.now) play(s); else {S.queue.push(s); render();} flash(id);},
    top(id) {const i = S.queue.findIndex(s => s.id === id); if (i > 0) {S.queue.unshift(S.queue.splice(i, 1)[0]); render();}},
    remove(id) {const i = S.queue.findIndex(s => s.id === id); if (i >= 0) {S.queue.splice(i, 1); render();}},
    next() {play(S.queue.shift() || null);},
    ended() {ctl.next();},
    toggle() {if (!S.now) return; S.paused = !S.paused; call(S.paused ? opts.onPause : opts.onResume); render();},
    stop() {S.queue = []; play(null);},
    open, close,
  };
  function flash(id) {if (!el) return; const r = el.querySelector(`.song[data-id="${CSS.escape(id)}"]`); if (r) {r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit');}}
  function open() {
    if (el) return ctl; unlock();
    el = mk(`<div class="xmedia xktv panel"><div class="hd"><h2></h2></div><button class="x" title="收起（Esc）">✕</button>
<div class="bd"><div class="lib"><div class="srch"><input placeholder="搜歌名、原曲、作者"></div><div class="ls"></div></div>
<div class="side"><div class="now"></div><div class="qh"><b>已点</b><span class="qn"></span></div><div class="q"></div>
<div class="ctl"><button class="pp"></button><button class="nx">⏭ 切歌</button></div></div></div>
<div class="ft"><span>点一下「点歌」加进队列 · 唱完自动接下一首</span><span class="ks"><kbd>空格</kbd> 暂停 · <kbd>N</kbd> 切歌 · <kbd>Esc</kbd> 收起</span></div></div>`);
    el.querySelector('.hd h2').textContent = opts.title || 'KTV 点歌台';
    el.querySelector('.x').addEventListener('click', close);
    const inp = el.querySelector('.srch input'); inp.addEventListener('input', () => {S.filter = inp.value.trim().toLowerCase(); render();});
    inp.addEventListener('keydown', e => e.stopPropagation());
    el.addEventListener('click', e => {
      const b = e.target.closest('button[data-a]'); if (!b) return; const id = b.dataset.id;
      if (b.dataset.a === 'add') ctl.add(id); else if (b.dataset.a === 'top') ctl.top(id); else if (b.dataset.a === 'rm') ctl.remove(id);
    });
    el.querySelector('.pp').addEventListener('click', ctl.toggle); el.querySelector('.nx').addEventListener('click', ctl.next);
    offKeys = keys({Space: e => {if (e.target.tagName !== 'INPUT') ctl.toggle();}, KeyN: e => {if (e.target.tagName !== 'INPUT') ctl.next();}, Escape: close});
    render(); return ctl;
  }
  function close() {if (!el) return; offKeys && offKeys(); el.remove(); el = null; call(opts.onClose);}
  function render() {
    if (!el) return;
    const f = S.filter, list = songs.filter(s => !f || (s.title + s.orig + s.author).toLowerCase().includes(f));
    const inQ = id => S.queue.some(s => s.id === id), isNow = id => S.now && S.now.id === id;
    el.querySelector('.lib .ls').innerHTML = list.map((s, i) => `<div class="song${isNow(s.id) ? ' cur' : ''}" data-id="${esc(s.id)}"><span class="no">${String(songs.indexOf(s) + 1).padStart(2, '0')}</span>${songCv(s)}<div class="tx"><b>${esc(s.title)}</b><small>原曲 ${esc(s.orig || '')} · ${esc(s.author || '')}</small></div><span class="du">${mmss(s.dur)}</span>${isNow(s.id) ? '<span class="chip gr">正在唱</span>' : inQ(s.id) ? '<span class="chip">已点</span>' : `<button data-a="add" data-id="${esc(s.id)}">点歌</button>`}</div>`).join('') || '<div class="empty">没找到这首歌</div>';
    const n = S.now;
    el.querySelector('.now').innerHTML = n ? `${songCv(n, 'cv big')}<div class="eq${S.paused ? ' off' : ''}"><i></i><i></i><i></i><i></i></div><div class="tx"><small>${S.paused ? '已暂停' : '正在唱'}</small><b>${esc(n.title)}</b><span>原曲 ${esc(n.orig || '')} · ${esc(n.author || '')}</span></div>` : `<div class="tx idle"><small>还没点歌</small><b>从左边挑一首吧</b></div>`;
    el.querySelector('.qn').textContent = S.queue.length ? `${S.queue.length} 首` : '';
    el.querySelector('.q').innerHTML = S.queue.map((s, i) => `<div class="qi"><span class="no">${i + 1}</span><div class="tx"><b>${esc(s.title)}</b><small>${mmss(s.dur)}</small></div>${i ? `<button data-a="top" data-id="${esc(s.id)}" title="置顶">↑</button>` : ''}<button data-a="rm" data-id="${esc(s.id)}" title="删掉">✕</button></div>`).join('') || '<div class="empty">队列是空的</div>';
    const pp = el.querySelector('.pp'); pp.textContent = S.paused ? '▶ 继续' : '⏸ 暂停'; pp.disabled = !n; el.querySelector('.nx').disabled = !n;
  }
  if (opts.open !== false) open();
  return ctl;
};

// ================= 3. 大屏歌词滚动 =================
// 画在一张 canvas 上（默认 1280×720），玩法可以直接 new THREE.CanvasTexture(ly.canvas) 贴到 KTV 大屏，每帧 ly.update(秒) 后把 texture.needsUpdate = true。
// opts：{w, h, dom: true 时另外放一个浮层预览（调试 / 没有大屏时用）}
// 返回 {canvas, set(song), update(t), clear(), remove()}；song.lyrics = [[开始秒, '一行歌词'], …]，按时间排好
// 当前行逐字变色（按到下一行开始的时间算进度），下一行小一号预告；前奏、间奏显示倒计时圆点
xmUI.lyrics = function (opts = {}) {
  const W = opts.w || 1280, H = opts.h || 720, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const F = '"PingFang SC","Microsoft YaHei",sans-serif';
  let song = null, wrap = null, lastKey = '';
  if (opts.dom) {wrap = mk(`<div class="xmedia xlyr panel"></div>`); wrap.appendChild(cv);}
  function bg(t) {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#2a2f6e'); gr.addColorStop(.55, '#5a3a8c'); gr.addColorStop(1, '#c2557a'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'lighter';                       // 包房氛围：几颗慢慢飘的光斑
    for (let k = 0; k < 7; k++) {const x = (k * 233 + t * 18 * (1 + k % 3)) % (W + 300) - 150, y = H * (.2 + .6 * ((k * 37) % 10) / 10), r = 120 + (k % 3) * 60;
      const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, ['rgba(255,154,77,.22)', 'rgba(79,179,242,.2)', 'rgba(63,208,166,.18)'][k % 3]); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);}
    g.restore();
  }
  function pill(t, x, y, size, col, fg) {g.font = `900 ${size}px ${F}`; const w = g.measureText(t).width + size * 1.6, h = size * 1.9; g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); g.fillStyle = fg; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(t, x + size * .8, y + h / 2 + 1); return w;}
  function line(t, y, size, p, dim) {     // p：0–1 已唱进度（逐字变色）；dim：预告行
    g.font = `900 ${size}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const w = g.measureText(t).width, x0 = W / 2 - w / 2;
    g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = dim ? 'rgba(30,20,60,.55)' : '#2b2148'; g.strokeText(t, W / 2, y);
    g.fillStyle = dim ? 'rgba(255,255,255,.72)' : '#ffffff'; g.fillText(t, W / 2, y);
    if (p > 0) {g.save(); g.beginPath(); g.rect(x0, y - size * 1.2, w * Math.min(1, p), size * 1.6); g.clip(); const gr = g.createLinearGradient(0, y - size, 0, y); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(1, '#ff9a4d'); g.fillStyle = gr; g.fillText(t, W / 2, y); g.restore();}
  }
  const api = {
    canvas: cv,
    set(s) {song = s; lastKey = ''; api.update(0, true);},
    clear() {song = null; lastKey = ''; api.update(0, true);},
    // 返回 true 表示画面变了（玩法据此决定要不要 needsUpdate）
    update(t = 0, force) {
      const L = song && song.lyrics || [], dur = song && song.dur || 0;
      let i = -1; for (let k = 0; k < L.length; k++) if (L[k][0] <= t) i = k; else break;
      const cur = L[i], nx = L[i + 1], end = nx ? nx[0] : Math.min(dur || (cur ? cur[0] + 5 : 0), cur ? cur[0] + 8 : 0);
      const p = cur ? Math.min(1, (t - cur[0]) / Math.max(.5, (end - cur[0]) * .85)) : 0;
      const key = (song ? song.id : '-') + '|' + i + '|' + Math.round(p * 40) + '|' + Math.floor(t * 4);
      if (!force && key === lastKey) return false; lastKey = key;
      bg(t);
      if (!song) {g.fillStyle = '#fff'; g.font = `900 ${H * .09}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎤 点一首歌开唱吧', W / 2, H / 2); return true;}
      // 左上：歌名 + 原曲署名
      const s = H / 720;
      pill('♪ ' + song.title, 40 * s, 36 * s, 30 * s, 'rgba(255,255,255,.92)', '#2b3242');
      g.font = `700 ${20 * s}px ${F}`; g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(`原曲 ${song.orig || ''} · ${song.author || ''}`, 44 * s, 132 * s);
      // 右上：时间
      g.textAlign = 'right'; g.font = `800 ${22 * s}px ${F}`; g.fillText(`${mmss(t)} / ${mmss(dur)}`, W - 44 * s, 72 * s);
      // 前奏 / 间奏：倒计时圆点
      const gapTo = !cur ? (L[0] ? L[0][0] : 0) : (nx && t > cur[0] + Math.max(4, (nx[0] - cur[0]) * .9) ? nx[0] : 0);
      if (gapTo && gapTo - t > 0 && gapTo - t < 4) {for (let k = 0; k < 4; k++) {g.fillStyle = k < Math.ceil(gapTo - t) ? '#ffc93c' : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(W / 2 - 54 * s + k * 36 * s, H * .38, 11 * s, 0, 7); g.fill();}}
      else if (!cur) {g.font = `800 ${34 * s}px ${F}`; g.fillStyle = 'rgba(255,255,255,.85)'; g.textAlign = 'center'; g.fillText('— 前奏 —', W / 2, H * .4);}
      if (cur) line(cur[1], H * .58, 64 * s, p, false);
      if (nx) line(nx[1], H * .76, 40 * s, 0, true);
      // 底部进度条
      if (dur) {g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.roundRect(80 * s, H - 44 * s, W - 160 * s, 10 * s, 5 * s); g.fill(); g.fillStyle = '#ff9a4d'; g.beginPath(); g.roundRect(80 * s, H - 44 * s, (W - 160 * s) * Math.min(1, t / dur), 10 * s, 5 * s); g.fill();}
      return true;
    },
    remove() {if (wrap) wrap.remove(); wrap = null;},
  };
  api.update(0, true);
  return api;
};

// ================= 4. 播放控制条 =================
// opts：{title, sub, getTime() 当前秒, getDur() 总秒, paused 初始, volume 0–1, skip: true 显示「切歌」,
//        onToggle(paused), onVolume(v), onSkip(), onExit(), exitText 退出按钮文字（默认「离场」）}
// 返回 {el, update({title, sub, paused}), setPaused(b), close()}；每 0.25 秒自己读 getTime 刷新进度
xmUI.playbar = function (opts = {}) {
  xmUI._playbar && xmUI._playbar.close();
  let paused = !!opts.paused, vol = opts.volume ?? 1, closed = false;
  const el = mk(`<div class="xmedia xbar panel"><button class="pp"></button><div class="mid"><div class="tt"><b></b><small></small></div><div class="pg"><span class="t0">0:00</span><div class="tr"><i></i></div><span class="t1">0:00</span></div></div>
<label class="vol" title="音量"><span class="vi">🔊</span><input type="range" min="0" max="100"></label>${opts.skip ? '<button class="sk">⏭ 切歌</button>' : ''}<button class="ex"></button></div>`);
  const $ = s => el.querySelector(s), range = $('.vol input');
  $('.ex').textContent = opts.exitText || '离场'; range.value = Math.round(vol * 100);
  const call = (f, ...a) => {try {return f && f(...a);} catch (e) {console.error('控制条', e);}};
  function setPaused(b) {paused = b; $('.pp').textContent = paused ? '▶' : '⏸'; $('.pp').title = paused ? '继续' : '暂停'; el.classList.toggle('paused', paused);}
  function setVolIcon() {$('.vi').textContent = vol <= 0 ? '🔇' : vol < .5 ? '🔉' : '🔊'; range.style.setProperty('--v', (vol * 100) + '%');}
  function update(o = {}) {if (o.title != null) $('.tt b').textContent = o.title; if (o.sub != null) $('.tt small').textContent = o.sub; if (o.paused != null) setPaused(o.paused); tick();}
  function tick() {const t = call(opts.getTime) || 0, d = call(opts.getDur) || 0; $('.t0').textContent = mmss(t); $('.t1').textContent = mmss(d); $('.tr i').style.width = (d ? Math.min(100, t / d * 100) : 0) + '%';}
  $('.pp').addEventListener('click', () => {setPaused(!paused); call(opts.onToggle, paused);});
  range.addEventListener('input', () => {vol = range.value / 100; setVolIcon(); call(opts.onVolume, vol);});
  range.addEventListener('keydown', e => e.stopPropagation());
  $('.vi').addEventListener('click', e => {e.preventDefault(); vol = vol > 0 ? 0 : 1; range.value = vol * 100; setVolIcon(); call(opts.onVolume, vol);});
  if (opts.skip) $('.sk').addEventListener('click', () => call(opts.onSkip));
  $('.ex').addEventListener('click', () => {call(opts.onExit); close();});
  const iv = setInterval(tick, 250);
  function close() {if (closed) return; closed = true; clearInterval(iv); el.remove(); if (xmUI._playbar === api) xmUI._playbar = null;}
  setPaused(paused); setVolIcon(); update({title: opts.title || '', sub: opts.sub || ''});
  const api = {el, update, setPaused, close, get paused() {return paused;}, get volume() {return vol;}};
  return xmUI._playbar = api;
};
