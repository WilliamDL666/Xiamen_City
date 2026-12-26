import {appIcon} from './ui_icons.js?v=1012';
// 地铁界面（UI设计 · v=437）：1 号线线路图画法、门上 LED 到站屏、闸机选站面板、顶部报站条、跨海横幅、手机「地铁」App
// 只管画面；坐车逻辑、时刻表、票价都在 metro_ride.js（玩法设计），站点数据在 metro.js（地编）。
// metro.js / metro_ride.js 直接 import 画图函数（不依赖加载顺序），其余挂在 window.xmUI.metro 上。
import {routeStrip, stationLabel} from './metro_network.js?v=1012';
export const LINE = '#FF7300';
const LINE0 = LINE;
const FONT = '"PingFang SC","Microsoft YaHei","HarmonyOS Sans SC",sans-serif';
const JM = {name: '集美学村', en: 'Jimei Xuecun', jm: true};
const ctxOf = () => window.__v2 && window.__v2.ctx;
const stationsOf = list => {const s = list || (ctxOf() && ctxOf().metro && ctxOf().metro.stations) || []; return s.map(x => ({name: x.name, en: x.en || ''}));};
const rr = (g, x, y, w, h, r) => {g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);};
const css = (k, d) => {try {const v = getComputedStyle(document.documentElement).getPropertyValue(k).trim(); return v || d;} catch (e) {return d;}};
// 界面主题色（手机、闸机面板里的线路图跟着昼夜变；站厅墙和车厢屏固定白天配色）
const PAL = themed => themed ? {bg: css('--ui-paper', '#fffaf1'), ink: css('--ui-ink', '#2b3242'), dim: css('--ui-dim', '#7d7466'), dot: css('--ui-white', '#ffffff'), rim: css('--ui-rim', '#f3dfc2'), mint: css('--ui-mint', '#21b38e'), sea: '#4fb3f2'}
  : {bg: '#fffaf1', ink: '#2b3242', dim: '#7d7466', dot: '#ffffff', rim: '#f3dfc2', mint: '#21b38e', sea: '#4fb3f2'};
function pill(g, t, x, y, size, bg, fg, align = 'center') {
  g.font = `900 ${size}px ${FONT}`; const w = g.measureText(t).width + size * 1.3, h = size * 1.75, x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.fillStyle = bg; rr(g, x0, y - h / 2, w, h, h / 2); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x0 + w / 2, y + 1); return w;
}
function badge(g, x, y, r, t = '1', col = LINE) {g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${r * 1.25}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y + r * .06);}
function waves(g, x0, x1, y, amp, col, lw = 3) {g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let x = x0; x <= x1; x += 2) {const yy = y + Math.sin((x - x0) / 14) * amp; x === x0 ? g.moveTo(x, yy) : g.lineTo(x, yy);} g.stroke();}

// ================= 1 号线线路图（横版：站厅墙、闸机面板）=================
// o：{stations, here 你在这里（下标；'jm' = 集美学村）, from / to 委托的上车、下车站（下标）, title, themed 跟昼夜主题, wall 站厅墙版式}
export function drawMetroMap(g, W, H, o = {}) {
  if (o.no>1 || o.stations?.length>8) return routeStrip(g,W,H,o);
  const S = stationsOf(o.stations), n = S.length, P = PAL(o.themed), s = H / 256;
  // 站厅墙上的版本会被场景灯光和调色提亮：底色、橙线都压深一点，看上去才是 #FF7300 和奶油白
  const LINE = o.themed ? LINE0 : '#e25500'; if (!o.themed) {P.bg = '#efe2cc'; P.rim = '#e0c49c'; P.dim = '#6a6152';}
  g.save(); g.clearRect(0, 0, W, H);
  if (o.wall !== false) {g.fillStyle = P.bg; rr(g, 0, 0, W, H, 18 * s); g.fill(); g.strokeStyle = P.rim; g.lineWidth = 6 * s; rr(g, 3 * s, 3 * s, W - 6 * s, H - 6 * s, 16 * s); g.stroke();}
  // 标题（compact：闸机面板里不画标题，线往上提）
  const cp = !!o.compact;
  if (!cp) {badge(g, 46 * s, 44 * s, 22 * s, '1', LINE);
  g.fillStyle = P.ink; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `900 ${32 * s}px ${FONT}`; g.fillText(o.title || '厦门地铁 1 号线', 80 * s, 40 * s);
  g.font = `700 ${17 * s}px ${FONT}`; g.fillStyle = P.dim; g.fillText('Xiamen Metro Line 1 · 镇海路 ⇄ 吕厝 · 跨海段开往集美学村', 82 * s, 72 * s);}
  // 线：岛内 8 站等距，吕厝之后虚线 + 海浪表示跨海段，末端集美学村
  const x0 = 70 * s, xL = W - 330 * s, xJ = W - 78 * s, y = (cp ? 96 : 138) * s, dx = n > 1 ? (xL - x0) / (n - 1) : 0, X = i => i === 'jm' ? xJ : x0 + i * dx;
  g.lineCap = 'round';
  g.strokeStyle = LINE; g.lineWidth = 16 * s; g.beginPath(); g.moveTo(x0, y); g.lineTo(xL, y); g.stroke();
  g.setLineDash([22 * s, 14 * s]); g.beginPath(); g.moveTo(xL, y); g.lineTo(xJ, y); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(79,179,242,.16)'; rr(g, xL + 28 * s, y + 18 * s, xJ - xL - 56 * s, 46 * s, 14 * s); g.fill();
  waves(g, xL + 40 * s, xJ - 40 * s, y + 34 * s, 4 * s, P.sea, 3 * s); waves(g, xL + 52 * s, xJ - 52 * s, y + 48 * s, 3 * s, P.sea, 2.5 * s);
  g.fillStyle = P.dim; g.font = `800 ${16 * s}px ${FONT}`; g.textAlign = 'center'; g.fillText('乌石浦 … 高崎 · 跨海段', (xL + xJ) / 2, y - 26 * s);
  g.fillStyle = '#2f8fe0'; g.font = `900 ${17 * s}px ${FONT}`; g.fillText('高集海峡', (xL + xJ) / 2, y + 82 * s);
  // 委托：上车 → 下车那一段加一道薄荷绿
  if (o.from != null && o.to != null && o.from !== o.to) {const a = X(o.from), b = X(o.to); g.strokeStyle = P.mint; g.lineWidth = 7 * s; g.beginPath(); g.moveTo(Math.min(a, b), y); g.lineTo(Math.max(a, b), y); g.stroke();}
  const all = [...S.map((st, i) => [i, st]), ['jm', JM]];
  for (const [i, st] of all) {
    const x = X(i), here = o.here === i, isT = i === o.from || i === o.to, r = (here ? 17 : i === 'jm' ? 14 : 12) * s;
    if (here) {g.fillStyle = 'rgba(255,115,0,.22)'; g.beginPath(); g.arc(x, y, r + 12 * s, 0, 7); g.fill();}
    g.fillStyle = here ? LINE : P.dot; g.strokeStyle = isT ? P.mint : LINE; g.lineWidth = 6 * s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    if (here) {g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6 * s, 0, 7); g.fill();}
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = here ? LINE : P.ink; g.font = `${here ? 900 : 800} ${(here ? 26 : 23) * s}px ${FONT}`; g.fillText(st.name, x, y + 52 * s);
    g.fillStyle = P.dim; g.font = `700 ${13 * s}px ${FONT}`; g.fillText(st.en, x, y + 72 * s);
    if (here) pill(g, '你在这里', x, y - 46 * s, 16 * s, LINE, '#fff');
    else if (i === o.from) pill(g, '上车', x, y - 42 * s, 15 * s, P.mint, '#fff');
    else if (i === o.to) pill(g, '下车', x, y - 42 * s, 15 * s, P.mint, '#fff');
  }
  g.restore();
}

// ================= 1 号线线路图（竖版：手机 App）=================
export function drawMetroMapV(g, W, H, o = {}) {
  const S = stationsOf(o.stations), n = S.length, P = PAL(o.themed !== false), s = W / 560;
  g.clearRect(0, 0, W, H);
  if (n>8) {
    const step=(H-120*s)/n;
    g.textBaseline='middle';g.textAlign='left';
    for(let i=0;i<n;i++){
      let y=52*s+step*i,x=54*s,here=o.here===i,stop=S[i];
      if(i){g.strokeStyle=i===13?'#188ec4':LINE; g.lineWidth=11*s;g.beginPath();g.moveTo(x,y-step+9*s);g.lineTo(x,y-8*s);g.stroke();}
      badge(g,x,y,here?25*s:21*s,i+1,here?'#0a8c72':LINE);
      g.textAlign='left';g.fillStyle=here?'#0a8c72':P.ink;g.font='bold '+28*s+'px '+FONT;
      g.fillText(stop.name,x+42*s,y-10*s);g.fillStyle=P.dim;g.font=17*s+'px '+FONT;g.fillText(stop.en,x+43*s,y+18*s);
      const mark=here?o.hereText||'本站':i===o.from?'上车':i===o.to?'下车':i===13?'跨海':i===22?'高铁':i>10?'仅站内':i===8?'SM':'';
      if(mark)pill(g,mark,465*s,y,18*s,here?'#0a8c72':i===13?'#188ec4':P.dim,'white');
    }
    return;
  }
  const x = 96 * s, y0 = 50 * s, yL = H - 250 * s, yJ = H - 60 * s, dy = n > 1 ? (yL - y0) / (n - 1) : 0, Y = i => i === 'jm' ? yJ : y0 + i * dy;
  g.lineCap = 'round';
  g.strokeStyle = LINE; g.lineWidth = 18 * s; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, yL); g.stroke();
  g.setLineDash([20 * s, 14 * s]); g.beginPath(); g.moveTo(x, yL); g.lineTo(x, yJ); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(79,179,242,.16)'; rr(g, x + 36 * s, yL + 40 * s, W - x - 60 * s, yJ - yL - 80 * s, 18 * s); g.fill();
  waves(g, x + 50 * s, W - 40 * s, (yL + yJ) / 2 - 8 * s, 5 * s, P.sea, 3.5 * s); waves(g, x + 64 * s, W - 54 * s, (yL + yJ) / 2 + 12 * s, 4 * s, P.sea, 3 * s);
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#2f8fe0'; g.font = `900 ${24 * s}px ${FONT}`; g.fillText('跨海段 · 高集海峡', x + 54 * s, yL + 64 * s);
  g.fillStyle = P.dim; g.font = `700 ${19 * s}px ${FONT}`; g.fillText('乌石浦 … 高崎（图外，不停）', x + 54 * s, yJ - 60 * s);
  if (o.from != null && o.to != null && o.from !== o.to) {const a = Y(o.from), b = Y(o.to); g.strokeStyle = P.mint; g.lineWidth = 8 * s; g.beginPath(); g.moveTo(x, Math.min(a, b)); g.lineTo(x, Math.max(a, b)); g.stroke();}
  const all = [...S.map((st, i) => [i, st]), ['jm', JM]];
  for (const [i, st] of all) {
    const y = Y(i), here = o.here === i, isT = i === o.from || i === o.to, r = (here ? 19 : 14) * s;
    if (here) {g.fillStyle = 'rgba(255,115,0,.25)'; g.beginPath(); g.arc(x, y, r + 13 * s, 0, 7); g.fill();}
    g.fillStyle = here ? LINE : P.dot; g.strokeStyle = isT ? P.mint : LINE; g.lineWidth = 7 * s; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
    if (here) {g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 7 * s, 0, 7); g.fill();}
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = here ? LINE : P.ink; g.font = `${here ? 900 : 800} ${(here ? 33 : 30) * s}px ${FONT}`; g.fillText(st.name, x + 40 * s, y + 4 * s);
    const nw = g.measureText(st.name).width;
    g.fillStyle = P.dim; g.font = `700 ${18 * s}px ${FONT}`; g.fillText(st.en, x + 40 * s, y + 28 * s);
    const tx = x + 56 * s + nw;
    if (here) pill(g, o.hereText || '你在这里', tx, y - 6 * s, 20 * s, LINE, '#fff', 'left');
    else if (i === o.from) pill(g, '委托 · 上车', tx, y - 6 * s, 19 * s, P.mint, '#fff', 'left');
    else if (i === o.to) pill(g, '委托 · 下车', tx, y - 6 * s, 19 * s, P.mint, '#fff', 'left');
  }
  // 左边标「1」
  badge(g, 40 * s, y0, 24 * s);
}

// ================= 门上 LED 到站屏（车厢里，1024×192）=================
// o：{l1 主行（下一站 / 前方到站 / 到了）, l2 副行（英文 + 开门侧）, hi 高亮站（下标，'jm' 或 n = 集美学村）, stations}
export function drawMetroLed(g, W, H, o = {}) {
  if (o.no>1 || o.stations?.length>8) return routeStrip(g,W,H,o);
  const S = stationsOf(o.stations), n = S.length, s = H / 192, hi = o.hi === 'jm' ? n : o.hi;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#16213a'); bg.addColorStop(1, '#0b1222'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,.04)'; for (let yy = 0; yy < H; yy += 4 * s) g.fillRect(0, yy, W, 1.5 * s);   // LED 扫描线质感
  badge(g, 44 * s, 46 * s, 28 * s);
  // 主行：「下一站 / 前方到站 / 到了」白字，站名橙黄
  const m = /^(下一站|前方到站|跨海段 · 前方到站|跨海段 · 下一站)\s*(.*)$/.exec(o.l1 || ''), m2 = /^(.*?)\s+(到了)$/.exec(o.l1 || '');
  g.textAlign = 'left'; g.textBaseline = 'middle'; let x = 88 * s;
  const seg = (t, col, sz, wt = 900) => {g.font = `${wt} ${sz * s}px ${FONT}`; g.fillStyle = col; g.fillText(t, x, 48 * s, W - x - 20 * s); x += g.measureText(t).width + 14 * s;};
  if (m) {seg(m[1], '#ffffff', 40); seg(m[2], '#ffb547', 56);}
  else if (m2) {seg(m2[1], '#ffb547', 56); seg(m2[2], '#ffffff', 40);}
  else seg(o.l1 || '', '#ffffff', 46);
  g.font = `700 ${25 * s}px ${FONT}`; g.fillStyle = '#9fb6d6'; g.fillText(o.l2 || '', 90 * s, 100 * s, W - 110 * s);
  // 线路：圆点 + 站名，当前站橙色大圈
  const xa = 46 * s, xb = W - 46 * s, ly = 146 * s, N = n + 1, dx = (xb - xa) / (N - 1);
  g.strokeStyle = LINE; g.lineWidth = 7 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(xa, ly); g.lineTo(xa + (n - 1) * dx, ly); g.stroke();
  g.setLineDash([10 * s, 8 * s]); g.beginPath(); g.moveTo(xa + (n - 1) * dx, ly); g.lineTo(xb, ly); g.stroke(); g.setLineDash([]);
  for (let i = 0; i < N; i++) {const xx = xa + i * dx, on = i === hi, nm = i < n ? S[i].name : JM.name;
    if (on) {g.fillStyle = 'rgba(255,181,71,.3)'; g.beginPath(); g.arc(xx, ly, 17 * s, 0, 7); g.fill();}
    g.fillStyle = on ? '#ffb547' : '#ffffff'; g.beginPath(); g.arc(xx, ly, (on ? 11 : 6.5) * s, 0, 7); g.fill();
    g.textAlign = 'center'; g.font = `${on ? 900 : 700} ${(on ? 19 : 16) * s}px ${FONT}`; g.fillStyle = on ? '#ffb547' : '#8a9bb5'; g.fillText(nm, xx, ly + 30 * s);}
}

// ================= 下面是 DOM 组件，挂在 window.xmUI.metro =================
const xmUI = window.xmUI = window.xmUI || {};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const mk = h => {const d = document.createElement('div'); d.innerHTML = h.trim(); const e = d.firstChild; document.body.appendChild(e); return e;};

// ---- 闸机选站面板 ----
// opts：{station 本站名, here 本站下标, items: [{name, en, km, fare, dir 'N'/'S', sea}], money, onPick(k), onClose}
// 键盘（数字键、F / Esc）由 metro_ride.js 自己处理；这里只负责点击和画面。返回 {el, close()}
function gate(o) {
  const el = mk(`<div class="xmgate panel"><div class="hd"><h2><i style="background:${o.line.color}">${o.line.no}</i>厦门地铁 · ${esc(stationLabel(o.station))}</h2></div><button class="x" title="取消（F / Esc）">✕</button>
<div class="sub"><b>刷码进站 · 选目的地</b><span class="mn">余额 ¥ ${esc(o.money)}</span></div><div style="display:flex;gap:8px;padding:5px 12px 10px">${o.lines.map(l=>`<button data-route="${l.no}" style="background:${l===o.line?l.color:'#fffaf0'};color:${l===o.line?'white':'#283849'};border:2px solid ${l.color};border-radius:10px;flex:1;padding:7px 2px;font-weight:800;cursor:pointer">${l.no} 号线</button>`).join('')}</div><canvas class="mp" width="1600" height="220"></canvas><div class="grid"></div>
<div class="ft"><span>按里程分段计价 · 起步 4 公里 2 元 · 出站不再扣</span><span><kbd>1</kbd>–<kbd>${Math.min(o.items.length,9)}</kbd> 或点选 · <kbd>F</kbd> / <kbd>Esc</kbd> 取消</span></div></div>`);
  el.querySelector('.grid').innerHTML = o.items.map((it, k) => `<button class="st${it.sea ? ' sea' : ''}${o.money != null && it.fare > o.money ? ' poor' : ''}" data-k="${k}"><kbd>${k<9?k + 1:'·'}</kbd><span class="tx"><b>${esc(it.name)}</b><small>${esc(it.en)} · ${it.resort?'一站直达':it.km.toFixed(1)+' 公里'}</small></span>${it.sea ? '<span class="tag sea">跨海观光</span>' : `<span class="tag">${esc(it.tag)}</span>`}<span class="fare">¥${it.fare}</span></button>`).join('');
  if(o.items.at(-1)?.resort){
    const grid=el.querySelector('.grid'),btn=grid.lastElementChild;
    btn.style.background='#ffe3ae';grid.prepend(btn);
  }
  const cv = el.querySelector('.mp'); drawMetroMap(cv.getContext('2d'), cv.width, cv.height, {stations:o.line.stations,no:o.line.no,color:o.line.color,here: o.here, themed: true, wall: false, compact: true});
  el.querySelector('.grid').style.overflowY='auto';
  el.style.maxHeight='88dvh'; el.style.overflowY='auto'; el.style.top='48dvh';
  el.querySelector('.hd').style.top='0px';
  el.querySelector('.hd h2').style.cssText='font-size:clamp(13px,2.7vw,18px);padding:5px 14px';
  el.querySelector('.hd i').style.color='#fff';
  el.querySelector('.grid').style.minHeight='94px';
    el.addEventListener('click', e => {const tab=e.target.closest('[data-route]'); if(tab){o.select(+tab.dataset.route);return}const b = e.target.closest('[data-k]'); if (b) {o.onPick && o.onPick(+b.dataset.k); return;} if (e.target.closest('.x')) o.onClose && o.onClose();});
  try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
  return {el, close() {el.remove();}};
}

// ---- 顶部报站条 + 跨海横幅 ----
// ann(a, b, key)：a 主句、b 副句；key 是 metro_ride.js 的报站键（next3 / near3 / arr3 / close3 / term / org / lc / jm / stage* / outN / st）
// 空字符串 a = 收起。跨海段（stage* / outN）改出大横幅。站名自动配英文。
let annEl = null, seaEl = null, annK = '';
function ann(a, b = '', key = '', line) {
  const no = line?.no || 1;
  if (!annEl) {
    annEl = mk(`<div id="xmann" class="panel"><i class="ln">1</i><div class="tx"><span class="k"></span><b></b><small></small></div><span class="side"></span><span class="ff">▶▶ 快进 ×6</span></div>`);
    seaEl = mk(`<div id="xmsea"><div class="wv"></div><i class="ln">1</i><div class="tx"><small></small><b></b><span></span></div></div>`);
  }
  const k2 = no + '|' + a + '|' + b + '|' + key; if (k2 === annK) return; annK = k2;
  const ff = /▶▶\s*快进/.test(a); a = a.replace(/\s*▶▶\s*快进\s*×\d+/, ''); b = b.replace(/\s*·\s*按住 Shift 快进/, '');
  const sea = /^(stage|outN)/.test(key);
  annEl.classList.toggle('ffon', ff); seaEl.classList.toggle('ffon', ff);
  if (!a) {annEl.classList.remove('on'); seaEl.classList.remove('on'); document.body.classList.remove('xmann'); return;}
  document.body.classList.add('xmann');
  if (sea) {
    annEl.classList.remove('on'); seaEl.classList.add('on');
    const back = /返回厦门岛/.test(a), m = /(前方到站|下一站)\s*(\S+)/.exec(a);
    seaEl.querySelector('small').textContent = key === 'outN' ? '前方是跨海段' : back ? '跨海段 · 返回厦门岛' : '跨海段 · 高集海峡';
    seaEl.querySelector('b').textContent = key === 'outN' ? '列车即将驶出地下' : back ? '列车正在返回厦门岛' : '列车正在通过高集海峡';
    seaEl.querySelector('span').textContent = key === 'outN' ? '本次列车开往 集美学村 · 请欣赏窗外的海景' : m ? `${m[1]} ${m[2]} · ${m[2] === '集美学村' ? 'Jimei Xuecun' : enOf(m[2])}` : b;
    return;
  }
  seaEl.classList.remove('on'); annEl.classList.add('on');
  const kind = /^near/.test(key) ? 'hot' : /^arr|^lc|^jm|^org/.test(key) ? 'arr' : /^close/.test(key) ? 'warn' : /^term/.test(key) ? 'end' : key === 'st' || !key ? 'info' : 'next';
  annEl.className = 'panel on ' + kind + (ff ? ' ffon' : '');
  const lab = {hot: '前方到站', arr: '到站', warn: '注意', end: '终点站', info: `地铁 ${no} 号线`, next: '下一站'}[kind];
  const badge = annEl.querySelector('.ln'), label = annEl.querySelector('.k');
  badge.textContent = no;
  const color = kind === 'warn' ? '' : line?.color || LINE;
  badge.style.background = color;
  badge.style.boxShadow = color ? '0 2px 0 color-mix(in srgb, ' + color + ' 75%, black)' : '';
  label.style.color = color;
  label.textContent = lab;
  // 站名配英文：主句里出现站名就在副句前面加「Next: Wenzao」之类
  const names = stationsOf(line?.stations);
  if (no === 1) names.push(JM);
  const nm = names.find(s => a.includes(s.name)), en = nm && kind !== 'info' ? nm.en : '';
  annEl.querySelector('b').textContent = a;
  annEl.querySelector('small').innerHTML = (en ? `<em>${esc(en)}</em>` : '') + esc(b);
  const side = /左侧开门|开左侧门/.test(a + b) ? '<span class="door l">◀ 左侧开门</span>' : /右侧开门|开右侧门/.test(a + b) ? '<span class="door r">右侧开门 ▶</span>' : '';
  const xfer = /换乘/.test(a + b) ? '<span class="xfer">换乘</span>' : /继续开往集美学村/.test(b) ? '<span class="xfer sea">继续跨海</span>' : '';
  annEl.querySelector('.side').innerHTML = side + xfer;
}
const enOf = name => {const s = stationsOf().find(x => x.name === name); return s ? s.en : '';};

// ---- 手机「地铁」App（game.js 的 phone 页面调用，返回 HTML；线路图缓存成图片）----
let mapCache = {k: '', url: ''};
function phoneHTML() {
  const c = ctxOf(), S = stationsOf(), MR = c && c.metroRide, P = c && c.__P;
  let here = null, hereText = '你在这里', status = '', near = null;
  const st = MR && MR.state ? MR.state() : null;
  const network=c?.metro?.lines||[], running=network[(st?.line||1)-1]?.stations||S;
  if (st && st.aboard && st.seg) {const to = st.seg.to; here = st.seg.k === 'dwell' ? (st.seg.st != null ? st.seg.st : 'jm') : to; hereText = st.seg.k === 'dwell' ? '列车在站' : '下一站';
    status = st.seg.k === 'dwell' ? `在车上 · 停在 ${here === 'jm' ? '集美学村' : running[here] ? running[here].name : ''}` : `在车上 · 下一站 ${to === 'jm' ? '集美学村' : running[to] ? running[to].name : ''}`;}
  else if (c && c.metro && P) {
    const ins = c.metro.inside && c.metro.inside(P); const all = c.metro.publicStations || [];
    if (ins) {here = all.indexOf(ins); status = `你在 ${stationLabel(ins.name)} · 地下`;}
    else {let bd = 1e9, bi = -1; all.forEach((s2, i) => {const d = Math.hypot(s2.x - P.x, s2.z - P.z); if (d < bd) {bd = d; bi = i;}}); if (bi >= 0) {near = bi; status = `离你最近：${stationLabel(all[bi].name)} · 约 ${bd < 1000 ? Math.round(bd / 10) * 10 + ' 米' : (bd / 1000).toFixed(1) + ' 公里'}`;}}
  }
  const networkHere=st?.aboard ? running[here] : c?.metro?.inside?.(P);
  here=networkHere?.no===1?networkHere.idx:null;
  const extras=network.slice(1).map(line=>`<div class="card xmmetro"><div class="mh"><i class="ln" style="background:${line.color}">${line.no}</i><div><b>厦门地铁 ${line.no} 号线</b><small>${line.stations[0].name} ⇄ ${line.stations.at(-1).name}</small></div></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px">${line.stations.map(s=>{
    const id=c.metro.publicStations.indexOf(s.deep?s.change:s);
    return `<button data-xmnav="${id}" style="cursor:pointer;padding:9px 4px;text-align:left;background:${s===networkHere?'#ffda99':'#fff7e6'};border:0;border-radius:6px;border-left:4px solid ${line.color};font-weight:bold;color:#273345">${esc(s.name)}${s.change?' ⇄ '+s.change.no:''}</button>`
  }).join('')}</div></div>`).join('');
  // 今天的地铁委托
  const G = c && c.game, tl = G && G.S && G.S.tasks ? G.S.tasks.list : [], mt = tl.filter(t => t.k === 'metro');
  const td = mt.find(t => !t.done) || mt[0]; let from = null, to = null;
  if (td && td.target) {const [a, b] = td.target.split('→'); from = S.findIndex(s => s.name === a); to = S.findIndex(s => s.name === b); if (from < 0) from = null; if (to < 0) to = null;}
  const tod = document.documentElement.dataset.tod || 'day', key = [here, hereText, from, to, tod, S.length].join('|');
  if (key !== mapCache.k) {const cv = document.createElement('canvas'); cv.width = 560; cv.height = S.length>8?2048:1080; drawMetroMapV(cv.getContext('2d'), cv.width, cv.height, {here, hereText, from, to}); mapCache = {k: key, url: cv.toDataURL()};}
  const baseFare = MR?.tables?.[0]?.fare;
  const fare = baseFare && S.length ? `镇海路 → ${S.at(-1).name} ¥${baseFare(0, S.length - 1)} · 到集美学村 ¥${baseFare(0, 'jm')}` : '';
  return `<div class="card xmmetro"><div class="mh"><i class="ln">1</i><div><b>厦门地铁 1 号线</b><small>镇海路 ⇄ ${esc(S.at(-1)?.name||'吕厝')} · 经集美学村</small></div></div>
<div class="ms"><span class="dot"></span><span>${esc(status || `地铁 1 号线 · 全线 ${S.length} 站`)}</span>${near != null ? `<button data-xmnav="${near}">带我去</button>` : ''}</div></div>
<div class="card xmmap">${S.length>8?'<div style="padding:10px">乌石浦 2 号口往 SM 方向。殿前至岩内开放站内乘降，可往镇海路方向回城。</div>':''}<img src="${mapCache.url}" alt="1 号线线路图"></div>
${td ? `<div class="card qc"><span class="qi">${appIcon('metro')}</span><div class="qb"><span class="tag">${td.done ? '今天的地铁委托 · 已完成' : '今天的地铁委托 · 奖励 ¥' + td.r}</span><b>${esc(td.t)}</b><span class="lb">${esc(td.d || '')}</span></div></div>` : ''}
${extras}<div class="card tip">点站名可导航到最近站口。换乘站刷码后在站厅付费区按 F 即可换线。进站：站厅闸机前按 F 刷码、选目的地 · 起步 4 公里 2 元${fare ? ' · ' + fare : ''} · 车里按 F 坐下，按住 Shift 快进</div>`;
}
// 「带我去」：导航到这一站离你最近的地铁口
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-xmnav]'); if (!b) return;
  const c = ctxOf(), st = c && c.metro && c.metro.publicStations[+b.dataset.xmnav], P = c && c.__P; if (!st || !P) return;
  import('./entrances.js?v=1012').then(({ENTRANCES}) => {
    const pos = x => x.stand || x.door || [x.x, x.z];
    const es = (ENTRANCES || []).filter(x => x.scene === 'metro' && x.id?.startsWith('metro_' + st.id + '_'));
    let best = null, bd = 1e9; for (const x of es) {const [ex, ez] = pos(x), d = Math.hypot(ex - P.x, ez - P.z); if (d < bd) {bd = d; best = x;}}
    const [tx, tz] = best ? pos(best) : [st.x, st.z];
    if (c.quests && c.quests.navTo) c.quests.navTo({x: tx, z: tz, n: best ? best.name.replace(/^地铁 \d 号线 · /, '') : stationLabel(st.name), r: 8});
    try {c.phoneUI && c.phoneUI.toggle(false);} catch (er) {}
  });
});

xmUI.metro = {LINE, drawMap: drawMetroMap, drawMapV: drawMetroMapV, drawLed: drawMetroLed, gate, ann, phoneHTML};
