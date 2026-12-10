// 网购 App 里的「装修」「家电」两个页签（生图建模 · 2026-12-11，装修第三批）
// 流程：选房间 → 选家具位 → 四种风格卡片 → 下单；30～60 游戏分钟后纸箱送进家里，走过去按 F 拆箱安装；换风格旧的退一半钱
// 只管界面，规则都在 home_jinshang.js 的 ctx.decor（order / install / price …）
const C = () => window.__v2 && window.__v2.ctx;
const D = () => {const c = C(); return c && c.decor;};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const yuan = n => '¥' + Number(n || 0).toLocaleString('zh-CN');
const ICON = {finish: '🧱', bed2: '🛏️', bed1: '🛏️', nightstand: '🗄️', wardrobe: '🚪', sofa: '🛋️', ctable: '☕', tvstand: '📺', dining: '🍽️', desk: '✍️', shelf: '📚', kitchen: '🍳', vanity: '🚿',
  tv: '📺', console: '🎮', fridge: '🧊', ac: '❄️', washer: '🫧', vacuum: '🤖', heater: '♨️'};
const ROOMI = {客餐厅: '🛋️', 客厅: '🛋️', 餐厅: '🍽️', 主卧: '🛏️', 次卧: '🛏️', 书房: '📚', 厨房: '🍳', 卫生间: '🚿', 洗衣间: '🫧'};
const STYLE_SUB = {modern: '白灰黑 · 细金属腿 · 悬空柜', wood: '浅橡木 · 圆腿 · 棉麻', chinese: '胡桃木 · 回纹格栅 · 宫灯', luxe: '大理石 · 金边 · 丝绒'};
let room = null, slot = null, msg = null;
const note = (t, bad) => {msg = {t, bad, at: performance.now()}; render();};
const msgHTML = () => msg && performance.now() - msg.at < 6000 ? `<div class="xl-msg${msg.bad ? ' bad' : ''}">${esc(msg.t)}</div>` : '';
function render() {const c = C(); if (c && c.phoneUI && c.phoneUI.open && c.phoneUI.page === 'eshop') c.phoneUI.render();}
const top = () => {const bd = document.querySelector('#gphone .bd'); if (bd) bd.scrollTop = 0;};
const ic = (e, bg = '#f2e0cc', cls = 'xl-ic s') => `<span class="${cls}" style="--bg:${bg}"><em>${e}</em></span>`;
const swatch = c => `<span class="xl-ic" style="--bg:${c.main}"><em style="display:flex;gap:4px;font-style:normal">${[c.dark, c.wood, c.soft, c.accent].map(x => `<i style="display:inline-block;width:13px;height:30px;border-radius:4px;background:${x};box-shadow:0 0 0 1px rgba(0,0,0,.12)"></i>`).join('')}</em></span>`;

// 某个家具位现在的状态
function stat(d, id) {const sel = d.state(), now = d.clock(), sh = d.ship().find(x => x.id === id), bx = d.boxes().find(x => x.id === id);
  return {cur: sel[id], sh, bx, left: sh ? Math.max(1, Math.round(sh.due - now)) : 0};}
const stName = (d, st) => st === 'std' ? '' : (d.STYLES[st] ? d.STYLES[st].n : '');
function line(d, s) {const t = d.TYPES[s[2]], q = stat(d, s[0]);
  const now = q.bx ? `<b style="color:#d65a31">纸箱到了 · 回家按 F 安装</b>` : q.sh ? `${stName(d, q.sh.st)}${t.n}在路上 · 还有 ${q.left} 分钟` : q.cur ? `已装 · ${stName(d, q.cur) || '已装好'}` : t.kind === 'finish' ? '水泥地白墙' : '空着';
  return now;}

export function renoHTML(tab) {const d = D(), c = C();
  if (!d) return '<div class="card tip">装修还没准备好……</div>';
  const k = d.unit();
  if (!d.owned() || !k) return `<div class="card xl-empty"><b>${d.owned() ? '还没选户型' : '还没有能装修的房子'}</b><span>${d.owned() ? '去金尚小区 3 楼，在主卧床垫那里按 F 选一户' : '金尚小区的简装老房可以从毛坯一件件装起来：在「房产」里买下（¥1200），进屋选一户'}</span></div>`;
  const U = c.homeJinshang.UNITS[k], S = d.SLOTS[k], head = `<div class="lb xl-lb">金尚小区 · ${esc(U.n)} · ${U.area} ㎡</div>`;
  if (tab === 'appl') {   // 家电：一张清单，不分风格
    let h = head + msgHTML();
    for (const s of S.filter(s => d.TYPES[s[2]].kind === 'app')) {const t = d.TYPES[s[2]], q = stat(d, s[0]), busy = q.sh || q.bx;
      h += `<div class="xl-fu${q.cur ? ' on' : ''}">${ic(ICON[s[2]] || '📦', '#dfe9f2')}<div class="n"><b>${esc(t.n)} · ${esc(s[1])}</b><small>${yuan(d.price(s[0], 'std'))} · ${esc(t.sub || '')}</small><small>${line(d, s)}</small></div>
${q.cur ? '<button class="b2" disabled>已装</button>' : busy ? '<button class="b2" disabled>等送货</button>' : `<button class="b1" data-xl="dkbuy:${s[0]}:std">下单</button>`}</div>`;}
    return h + '<div class="card tip">家电 30～60 分钟送到家，纸箱放在要装的位置；走过去按 F 拆箱就装好。电视、冰箱、洗衣机怎么用，下一批接上。</div>';
  }
  if (slot) {   // 第三层：四种风格
    const s = S.find(q => q[0] === slot); if (!s) {slot = null; return renoHTML(tab);}
    const t = d.TYPES[s[2]], q = stat(d, s[0]), paid = (q.cur && d.paid) ? d.paid(s[0]) : 0;
    let h = `<button class="xs-link" data-xl="dkback"><span>‹ ${esc(s[1])}</span><i></i></button>${head}<div class="card tip"><b>${esc(t.n)}</b>${t.sub ? ' · ' + esc(t.sub) : ''}${t.kind === 'finish' ? ` · ${d.area(s[0])} ㎡` : ''}${q.cur ? ` · 现在是${esc(stName(d, q.cur))}${paid ? `，换掉退 ${yuan(Math.round(paid / 2))}` : ''}` : ''}</div>${msgHTML()}<div class="xl-grid">`;
    for (const st of d.STYLE_ORDER) {const S2 = d.STYLES[st], on = q.cur === st, way = (q.sh && q.sh.st === st) || (q.bx && q.bx.st === st);
      h += `<div class="xl-it">${swatch(S2.c)}<b>${esc(S2.n)}</b><small>${esc(STYLE_SUB[st] || '')}</small><div class="pf"><span class="pr">${yuan(d.price(s[0], st))}</span>${on ? '<span class="mt">已装</span>' : ''}</div>
<button class="add${on || way ? ' in' : ''}" ${on || q.sh || q.bx ? 'disabled' : ''} data-xl="dkbuy:${s[0]}:${st}">${on ? '现在用的' : way ? (q.bx ? '纸箱到了' : '在路上') : q.sh || q.bx ? '等上一单' : '下单'}</button></div>`;}
    return h + '</div>';
  }
  if (room) {   // 第二层：这间房的家具位
    let h = `<button class="xs-link" data-xl="dkback"><span>‹ 全部房间</span><i></i></button>${head}${msgHTML()}`;
    for (const s of S.filter(s => s[1] === room && d.TYPES[s[2]].kind !== 'app')) {const t = d.TYPES[s[2]], q = stat(d, s[0]);
      h += `<div class="xl-fu${q.cur ? ' on' : ''}">${ic(ICON[s[2]] || '📦')}<div class="n"><b>${esc(t.n)}</b><small>${line(d, s)}</small></div><button class="${q.cur ? 'b2' : 'b1'}" data-xl="dkslot:${s[0]}">${q.cur ? '换风格' : '选风格'}</button></div>`;}
    return h + '<div class="card tip">每件都能单独选风格：现代、原木、中式、轻奢。换风格时旧的折价退一半钱。</div>';
  }
  // 第一层：房间
  const sel = d.state(); let all = 0, done = 0, h = head + msgHTML();
  for (const r of d.rooms(k)) {const L = S.filter(s => s[1] === r && d.TYPES[s[2]].kind !== 'app'); if (!L.length) continue; const n = L.filter(s => sel[s[0]]).length, w = L.filter(s => stat(d, s[0]).sh || stat(d, s[0]).bx).length; all += L.length; done += n;
    h += `<div class="xl-fu${n === L.length ? ' on' : ''}">${ic(ROOMI[r] || '🏠')}<div class="n"><b>${esc(r)}</b><small>已装 ${n} / ${L.length}${w ? ` · ${w} 件在路上或待安装` : ''}</small></div><button class="b1" data-xl="dkroom:${esc(r)}">选家具</button></div>`;}
  return h.replace(head, head + `<div class="card tip">全屋已装 ${done} / ${all} 件 · 先选房间，再选家具和风格</div>`);
}
export function renoClick(k, a, b) {const d = D(); if (!d) return;
  if (k === 'dkroom') {room = a; slot = null; msg = null; render(); top(); return;}
  if (k === 'dkslot') {slot = a; msg = null; render(); top(); return;}
  if (k === 'dkback') {if (slot) slot = null; else room = null; msg = null; render(); top(); return;}
  if (k === 'dkbuy') {const r = d.order(a, b); if (r === true) {const s = d.slotOf(a), t = d.TYPES[s[2]]; note(`下单成功：${stName(d, b)}${t.n} · 30～60 分钟送到家`);} else note(r || '没买成', true);}
}
export function renoReset() {msg = null;}
