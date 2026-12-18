import {mini} from './scene_icons.js?v=984';
// 生活类手机 App（UI设计 · 2026-12-05，总策划第三期第 2 批）：「网购」「家居」（含摆放模式）「我的店」。
// 只做界面：买东西、摆家具、盘店升级都只调回调，钱和规则由玩法设计接（ctx.life）。商品数据读 data/content/shop_items.json。
// 样式在 ui.css「生活 App」一节；用法见「UI设计-组件用法.md」第 11 节。
//
// 玩法设计提供 ctx.life（缺哪个都不报错：没有就显示「示意」数据，按钮弹一句「还没接上」）：
//   owned()  → [{id, placed, home}]          已买的家具（id 对 shop_items.furniture）；placed 已经摆在家里
//   onBuy(item) → true / false / '提示文字'     下单，一行一次：item = 商品数据 + {kind: 'online'|'furniture'|'cat'|'car'|'sea', qty}；只调回调，不扣钱
//   onPlace(item, spot)                       摆放模式里左键放下：spot = {home, c, r, rot(0~3), w, d, x, y, z, yaw}
//   onStow(id)                                家居里点「收起」
//   biz(id)  → {owned, canBuy, need, level, staff: [下标…], today: {t, pct, income 今天进账, rev 营业额}, income, days, reviews: [{t, good}]}
//   onBizBuy(id) / onBizUpgrade(id) / onBizHire(id, k)    盘店、升下一档、雇第 k 种员工
// 状态变了请 ctx.emit('life')，开着的页面会重画。
// 摆放模式也能单独调：xmUI.placeMode({home, item, onPlace(spot), onCancel()}) → {close()}
import {LIFE_ART} from './ui_art.js?v=984';
import {parts} from './vehicle_tune.js?v=984';
import {renoHTML, renoClick, renoReset} from './decor_shop.js?v=984';   // 生图建模 12-11：「装修」「家电」页签（金尚小区）
const xmUI = window.xmUI = window.xmUI || {};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const C = () => window.__v2 && window.__v2.ctx;
const L = () => {const c = C(); return c && c.life;};
const yuan = n => '¥' + Number(n || 0).toLocaleString('zh-CN');
const call = (fn, ...a) => {try {return fn(...a);} catch (e) {console.error('生活 App 回调', e); return false;}};

// ---------- 商品数据 ----------
let DATA = null;
fetch(new URL('./data/content/shop_items.json?v=984', import.meta.url)).then(r => r.json()).then(d => {DATA = d; rerender();}).catch(e => console.error('商品数据', e));
const ITEMS = () => {const A = []; if (DATA) for (const k of ['online', 'furniture', 'cat', 'car', 'sea']) for (const o of DATA[k] || []) A.push(Object.assign({kind: k}, o)); return A;};
const byId = id => ITEMS().find(o => o.id === id);
// 页签：网购的 5 类 + 家具、猫用品、改车、海上体验
const TABS = [['snack', '零食', '🍪'], ['collect', '收藏', '🎁'], ['music', '唱片', '💿'], ['plant', '盆栽', '🪴'], ['daily', '生活用品', '🧴'],
  ['reno', '装修', '🔨'], ['appl', '家电', '📺'], ['furniture', '家具', '🛋️'], ['cat', '猫用品', '🐱'], ['pet', '宠物', '🐾'], ['car', '改车', '🚗'], ['sea', '海上体验', '🛥️']];
const tabOf = o => o.kind === 'online' ? o.cat : o.kind;
// 占位图：每类一个底色 + emoji（GPT 的商品图到了就换：assets/ui/life/items/<id>.webp）
const PH = {snack: ['#ffd9a8', '🍪'], collect: ['#ffd1dc', '🎁'], music: ['#d6d0ff', '💿'], plant: ['#c9f0d4', '🪴'], daily: ['#cfe9ff', '🧴'],
  sofa: ['#f5dcc0', '🛋️'], lamp: ['#fff0b8', '💡'], deco: ['#ffd8c4', '🖼️'], table: ['#ead7c0', '🪑'], bed: ['#dfe3ff', '🛏️'], rug: ['#f8d0c8', '🟫'], aquarium: ['#c8ecff', '🐠'],
  food: ['#ffe2b8', '🥣'], toy: ['#ffd1e8', '🧶'], home: ['#f2e0cc', '🐾'], paint: ['#e8e8ee', '🎨'], wheel: ['#d8dde4', '🛞'], sticker: ['#ffe6a8', '⭐'], spoiler: ['#d8e4ee', '🏎️'], sea: ['#c4ecff', '🌊']};
const ITEM_ART = new Set((LIFE_ART && LIFE_ART.items) || []);
function icon(o, cls = 'xl-ic') {
  const k = o.kind === 'car' ? o.slot : o.kind === 'sea' ? 'sea' : o.cat, [bg, em] = PH[k] || ['#eee', '📦'];
  const sw = o.kind === 'car' && o.slot === 'paint' && o.color ? `<i class="sw" style="background:${esc(o.color)}"></i>` : '';
  return `<span class="${cls}" style="--bg:${bg}">${ITEM_ART.has(o.id) ? `<img src="../assets/ui/life/items/${esc(o.id)}.webp" alt="">` : `<em>${em}</em>${sw}`}</span>`;
}
const money = () => {const W = C() && C().wallet; return W ? (W.infinite ? '∞' : yuan(W.money)) : '—';};
function note(t, bad) {msg = {t, bad, at: performance.now()}; rerender();}
let msg = null;
const msgHTML = () => msg && performance.now() - msg.at < 6000 ? `<div class="xl-msg${msg.bad ? ' bad' : ''}">${esc(msg.t)}</div>` : '';
function rerender() {const c = C(); if (c && c.phoneUI && c.phoneUI.open && ['eshop', 'decor', 'biz'].includes(c.phoneUI.page)) c.phoneUI.render();}
const scrollTop = () => {const bd = document.querySelector('#gphone .bd'); if (bd) bd.scrollTop = 0;};

// ================= 网购 =================
let tab = 'snack', cart = [], showCart = false;   // cart: [{id, qty}]
const cartN = () => cart.reduce((s, x) => s + x.qty, 0), cartSum = () => cart.reduce((s, x) => {const o = byId(x.id); return s + (o ? o.p * x.qty : 0);}, 0);
const WHERE = {online: '30～60 分钟送到家门口，按 F 拆箱', furniture: '送到家里，去「家居」摆放', cat: '30～60 分钟送到家门口', car: '送到车库，开车库换上', sea: '到海上世界码头出示订单'};
export function shopHTML() {
  if (!DATA) return '<div class="card tip">商品还在上架……</div>';
  const top = `<div class="xl-top"><div><small>鹭岛优选 · 网购</small><b>余额 ${money()}</b></div><button class="xl-cartb${cartN() ? ' has' : ''}" data-xl="cart">🛒<span>购物车</span>${cartN() ? `<em>${cartN()}</em>` : ''}</button></div>`;
  if (showCart) {
    if (!cart.length) return top + `<button class="xs-link" data-xl="cart"><span>‹ 继续逛</span><i></i></button><div class="card tip">购物车是空的</div>${msgHTML()}`;
    return top + `<button class="xs-link" data-xl="cart"><span>‹ 继续逛</span><i></i></button>
<div class="card xl-cart">${cart.map(x => {const o = byId(x.id); if (!o) return ''; return `<div class="xl-cl">${icon(o, 'xl-ic s')}<div class="n"><b>${esc(o.n)}</b><small>${yuan(o.p)} · ${esc(WHERE[o.kind] || '')}</small></div>
<div class="q"><button data-xl="qty:${o.id}:-1">−</button><span>${x.qty}</span><button data-xl="qty:${o.id}:1">＋</button></div></div>`;}).join('')}</div>
<div class="xl-sum"><span>共 ${cartN()} 件</span><b>${yuan(cartSum())}</b></div>${msgHTML()}
<button class="xl-buy" data-xl="order">下单</button><div class="card tip">零食、收藏、猫用品过 30～60 分钟由快递小哥送到家门口；家具送进家里，改车配件送到车库。</div>`;
  }
  if (tab === 'reno' || tab === 'appl' || tab === 'pet') return top + `<div class="xl-tabs">${TABS.map(([k, n, e]) => `<button data-xl="tab:${k}" class="${tab === k ? 'on' : ''}"><i>${mini('../assets/ui/life/tab_'+k+'.png',23)}</i>${n}</button>`).join('')}</div>${msgHTML()}` + renoHTML(tab);
  const list = ITEMS().filter(o => tabOf(o) === tab);
  const cm=C()?.carmodUI,car=C()?.garage?.byId(C()?.garage?.G.cur);
  return top + `<div class="xl-tabs">${TABS.map(([k, n, e]) => `<button data-xl="tab:${k}" class="${tab === k ? 'on' : ''}"><i>${mini('../assets/ui/life/tab_'+k+'.png',23)}</i>${n}</button>`).join('')}</div>${msgHTML()}
${tab==='car'&&car?'<button class="xl-buy" style="margin:0 0 12px" data-xl="trycar">配件商城 · 3D 试装 · '+esc(car.n)+'</button>':''}
<div class="xl-grid">${list.map(o => {const reason=o.kind==='car'&&cm?.can(car?.id,o.id);const inC = cart.find(x => x.id === o.id);
    const meta = o.size ? `${o.size[0]}×${o.size[1]} 格` : o.mins ? `${o.mins} 分钟` : o.kind === 'car' ? parts.find(a=>a[0]===o.slot)?.[1] || '' : '';
    return `<div class="xl-it">${icon(o)}<b>${esc(o.n)}</b><small>${esc(o.d)}</small><div class="pf"><span class="pr">${yuan(o.p)}</span>${meta ? `<span class="mt">${esc(meta)}</span>` : ''}</div>
${o.kind==='car'?'<button class="add" style="margin-bottom:4px;background:#212e43;color:white" data-xl="trycar:'+o.id+'">'+(reason?'查看适用车型':'上车试装')+'</button>':''}
<button ${reason?'disabled title="'+esc(reason)+'"':''} class="add${inC ? ' in' : ''}" data-xl="add:${o.id}">${reason?'当前车型不适用':inC ? `已加 ${inC.qty} · 再加` : '加入购物车'}</button></div>`;}).join('') || '<div class="card tip">这一类还没上架</div>'}</div>`;
}
function shopClick(k, a, b) {
  if (k === 'tab') {tab = a; msg = null; rerender(); scrollTop(); return;}
  if (k === 'cart') {showCart = !showCart; msg = null; rerender(); scrollTop(); return;}
  if (k === 'add') {const x = cart.find(y => y.id === a); if (x) x.qty++; else cart.push({id: a, qty: 1}); const o = byId(a); note(`已加入购物车：${o ? o.n : a}`); return;}
  if (k === 'qty') {const x = cart.find(y => y.id === a); if (!x) return; x.qty += +b; if (x.qty <= 0) cart = cart.filter(y => y !== x); rerender(); return;}
  if (k === 'order') {
    const l = L(); if (!l || !l.onBuy) {note('网购还没接上（玩法设计接 ctx.life.onBuy）', true); return;}
    const ok = [], bad = [];
    for (const x of cart.slice()) {const o = byId(x.id); if (!o) continue; const r = call(l.onBuy, Object.assign({}, o, {qty: x.qty}));
      if (r === false || typeof r === 'string') bad.push(typeof r === 'string' ? r : `${o.n} 没买成`); else {ok.push(o.n); cart = cart.filter(y => y !== x);}}
    if (ok.length) {if (!cart.length) showCart = false; note(`下单成功：${ok.join('、')}${bad.length ? '；' + bad.join('；') : ''}`, !!bad.length);}
    else note(bad.join('；') || '没买成', true);
  }
}

// ================= 家居 =================
const FURN_DEMO = () => [];   // 玩法没接上时：没有已买家具
export function decorHTML() {
  const c = C(), l = L(), H = c && c.homes, st = H && H.state ? H.state() : null, cur = st && st.cur && H.byId ? H.byId(st.cur) : null;
  const own = l && l.owned ? (call(l.owned) || []) : FURN_DEMO(), grid = cur && c.homeGrid ? c.homeGrid[cur.id] : null;
  let h = `<div class="xl-top home"><div><small>我的家</small><b>${cur ? esc(cur.n) : '还没有家'}</b><span>${grid ? `能摆家具的地方 ${grid.free} 格` : cur ? '这里的格子还没准备好' : '先在「房产」里买一套、设为家'}</span></div><span class="xl-em">🏠</span></div>${msgHTML()}`;
  if (!own.length) return h + `<div class="card xl-empty"><b>还没有家具</b><span>在「网购」的家具页挑几件，送到后回这里摆</span><button class="xl-buy s" data-xl="goshop">去网购家具 ›</button></div>
<div class="card tip">摆放：选一件家具 → 跟着鼠标走，绿色能放、红色不能放 → R 旋转、左键放下、Esc 取消。</div>`;
  const placed = own.filter(x => x.placed).length;
  h += `<div class="lb xl-lb">已买 ${own.length} 件 · 摆好 ${placed} 件</div>`;
  for (const x of own) {const o = byId(x.id) || {id: x.id, n: x.id, d: '', kind: 'furniture', cat: 'deco'};
    h += `<div class="xl-fu${x.placed ? ' on' : ''}">${icon(Object.assign({kind: 'furniture'}, o), 'xl-ic s')}<div class="n"><b>${esc(o.n)}</b><small>${o.size ? `占 ${o.size[0]}×${o.size[1]} 格` : ''}${x.placed ? ' · 已摆在家里' : ' · 还没摆'}</small></div>
${x.placed ? `<button class="b2" data-xl="stow:${esc(x.id)}">收起</button>` : `<button class="b1" data-xl="place:${esc(x.id)}">摆放</button>`}</div>`;}
  return h + `<div class="card tip">摆放时：绿色能放、红色不能放；R 旋转，左键放下，Esc 取消。要在家里才能摆。</div>`;
}
function decorClick(k, a) {
  const c = C(), l = L();
  if (k === 'goshop') {tab = 'furniture'; showCart = false; msg = null; c.phoneUI.page = 'eshop'; c.phoneUI.render(); scrollTop(); return;}
  if (k === 'stow') {if (!l || !l.onStow) {note('收起还没接上（ctx.life.onStow）', true); return;} call(l.onStow, a); rerender(); return;}
  if (k === 'place') {
    const H = c.homes, st = H && H.state ? H.state() : null, home = st && st.cur;
    if (!home) {note('先在「房产」里买一套房、设为家', true); return;}
    if (!c.homeGrid || !c.homeGrid[home]) {note('家里的格子还没准备好，稍等一下', true); return;}
    const o = byId(a) || {id: a, n: a, size: [1, 1]};
    c.phoneUI.toggle(false);
    xmUI.placeMode({home, item: o, onPlace: spot => {if (l && l.onPlace) call(l.onPlace, o, spot); else console.log('摆放（ctx.life.onPlace 还没接）', o.id, spot);}});
  }
}

// ================= 摆放模式（叠在 3D 场景上） =================
let placing = null;
xmUI.placeMode = function ({home, item, onPlace, onCancel}) {
  if (placing) placing.close(true);
  const c = C(), G = c && c.homeGrid && c.homeGrid[home], T = c && c.THREE; if (!G || !T || !c.camera) {console.warn('摆放模式：缺 homeGrid / THREE / camera'); return null;}
  const size = item.size || [1, 1], cv = c.renderer && c.renderer.domElement;
  let rot = 0, mouse = null, cur = null, alive = true;
  if (xmUI.hold) xmUI.hold('place');
  document.body.classList.add('xplace');
  {const t = document.getElementById('toast'); if (t) t.style.opacity = 0;}   // 刚收起家具马上又摆：上一条「收起来了」的大字先淡出，不挡着正中选位置（地编 2026-12-17）
  // 3D：整片格子（淡）、脚印（绿 / 红）、半透明体块和朝向箭头
  const grp = new T.Group(); grp.name = 'xl_place'; grp.renderOrder = 6; c.scene.add(grp);
  const P = (cc, rr, y = .06) => {const x = G.origin.x + G.ax[0] * cc + G.az[0] * rr, z = G.origin.z + G.ax[1] * cc + G.az[1] * rr; return [x, G.y + y, z];};
  const mat = (col, op) => {const m = new T.MeshBasicMaterial({color: col, transparent: true, opacity: op, side: T.DoubleSide, depthWrite: false}); m.userData.noToy = true; return m;};
  {const pos = [], col = [], CL = [new T.Color('#ffffff'), new T.Color('#e5534b'), new T.Color('#f0c419')];
    for (let r = 0; r < G.h; r++) for (let cc = 0; cc < G.w; cc++) {const v = G.get(cc, r); if (v === 1) continue; const a = P(cc + .05, r + .05, .04), b = P(cc + .95, r + .05, .04), d = P(cc + .95, r + .95, .04), e = P(cc + .05, r + .95, .04);
      pos.push(...a, ...b, ...d, ...a, ...d, ...e); for (let k = 0; k < 6; k++) col.push(CL[v].r, CL[v].g, CL[v].b);}
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    const m = mat('#ffffff', .22); m.vertexColors = true; const me = new T.Mesh(g, m); me.renderOrder = 6; grp.add(me);}
  const footG = new T.BufferGeometry(), footM = mat('#3fb950', .55), foot = new T.Mesh(footG, footM); foot.renderOrder = 7; grp.add(foot);
  const boxM = mat('#3fb950', .22), box = new T.Mesh(new T.BoxGeometry(1, 1, 1), boxM); box.renderOrder = 7; grp.add(box);
  const edge = new T.LineSegments(new T.EdgesGeometry(box.geometry), new T.LineBasicMaterial({color: '#3fb950', transparent: true, opacity: .9})); edge.material.userData.noToy = true; box.add(edge);
  const arrG = new T.BufferGeometry(), arr = new T.Mesh(arrG, mat('#ffffff', .9)); arr.renderOrder = 8; grp.add(arr);
  for (const m of [footM, boxM, edge.material, arr.material]) m.depthTest = false;   // 碰到家具、墙的时候也看得见（红色体块不会被埋在柜子里）
  // 界面：底部操作条
  const hud = document.createElement('div'); hud.className = 'xl-place';
  hud.innerHTML = `<div class="it">${icon(Object.assign({kind: 'furniture'}, item), 'xl-ic s')}<div><small>摆放家具 · ${esc(G.n)}</small><b>${esc(item.n)}</b></div></div>
<div class="st"><i></i><span>移动鼠标选位置</span></div>
<div class="ks"><span><kbd>左键</kbd>放下</span><span><kbd>R</kbd>旋转</span><span><kbd>Esc</kbd>取消</span></div>
<div class="bt"><button data-k="rot">↻ 旋转</button><button data-k="cancel">取消</button></div>`;
  document.body.appendChild(hud);
  const stEl = hud.querySelector('.st');
  hud.addEventListener('click', e => {const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.k === 'rot') rotate(); else close(false);});
  if (document.pointerLockElement && document.exitPointerLock) {try {document.exitPointerLock();} catch (e) { /* 忽略 */ }}
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -G.y), hit = new T.Vector3(), v2 = new T.Vector2();
  function rotate() {rot = (rot + 1) % 4; update();}
  function spot() {
    if (!cur) return null; const sw = rot % 2 ? size[1] : size[0], sd = rot % 2 ? size[0] : size[1];
    const cx = cur.c + sw / 2, cz = cur.r + sd / 2, [x, , z] = P(cx, cz, 0);
    return {home, c: cur.c, r: cur.r, rot, w: sw, d: sd, x, y: G.y, z, yaw: G.yaw + rot * Math.PI / 2, ok: G.can(cur.c, cur.r, sw, sd)};
  }
  function update() {
    if (!alive) return;
    const locked = cv && document.pointerLockElement === cv;
    if (locked) v2.set(0, 0); else if (mouse && cv) {const R = cv.getBoundingClientRect(); v2.set((mouse[0] - R.left) / R.width * 2 - 1, -((mouse[1] - R.top) / R.height) * 2 + 1);} else {grp.visible = false; return;}
    ray.setFromCamera(v2, c.camera); if (!ray.ray.intersectPlane(plane, hit)) {grp.visible = false; return;}
    const sw = rot % 2 ? size[1] : size[0], sd = rot % 2 ? size[0] : size[1], ce = G.cell(hit.x, hit.z);
    const nc = Math.round(ce.c - (sw - 1) / 2), nr = Math.round(ce.r - (sd - 1) / 2);
    if (nc < -sw || nr < -sd || nc > G.w || nr > G.h) {grp.visible = true; foot.visible = box.visible = arr.visible = false; cur = null; stEl.className = 'st'; stEl.querySelector('span').textContent = '把鼠标移到家里的地面上'; return;}
    grp.visible = foot.visible = box.visible = arr.visible = true; cur = {c: nc, r: nr};
    const ok = G.can(nc, nr, sw, sd), col = ok ? '#3fb950' : '#e5534b';
    footM.color.set(col); boxM.color.set(col); edge.material.color.set(col);
    const pos = []; for (let j = 0; j < sd; j++) for (let i = 0; i < sw; i++) {const a = P(nc + i + .04, nr + j + .04, .07), b = P(nc + i + .96, nr + j + .04, .07), d = P(nc + i + .96, nr + j + .96, .07), e = P(nc + i + .04, nr + j + .96, .07); pos.push(...a, ...b, ...d, ...a, ...d, ...e);}
    footG.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); footG.computeBoundingSphere();
    const s = spot(); box.position.set(s.x, G.y + .4, s.z); box.rotation.set(0, G.yaw, 0); box.scale.set(sw * .96, .8, sd * .96);
    // 朝向箭头：家具「正面」朝哪边（rot 0 = 格子行增加的方向）
    const fw = [[0, 1], [-1, 0], [0, -1], [1, 0]][rot], half = [sw / 2, sd / 2], cx = nc + half[0], cz = nr + half[1], tip = [cx + fw[0] * (half[0] + .55), cz + fw[1] * (half[1] + .55)], bse = [cx + fw[0] * (Math.abs(fw[0]) ? half[0] + .1 : 0), cz + fw[1] * (Math.abs(fw[1]) ? half[1] + .1 : 0)];
    const side = [-fw[1] * .35, fw[0] * .35], A = P(tip[0], tip[1], .09), B = P(bse[0] + side[0], bse[1] + side[1], .09), D = P(bse[0] - side[0], bse[1] - side[1], .09);
    arrG.setAttribute('position', new T.Float32BufferAttribute([...A, ...B, ...D], 3)); arrG.computeBoundingSphere();
    stEl.className = 'st ' + (ok ? 'ok' : 'no'); stEl.querySelector('span').textContent = ok ? '能放 · 左键放下' : '放不下：碰到墙、家具或要留的通道';
  }
  const onMove = e => {mouse = [e.clientX, e.clientY];};
  const onDown = e => {
    if (e.target instanceof Node && hud.contains(e.target)) return;
    if (e.button === 2) {e.preventDefault(); e.stopImmediatePropagation(); close(false); return;}
    if (e.button !== 0 || (cv && e.target !== cv && document.pointerLockElement !== cv)) return;
    e.preventDefault(); e.stopImmediatePropagation(); update(); const s = spot();
    if (!s) return;
    if (!s.ok) {hud.classList.remove('shake'); void hud.offsetWidth; hud.classList.add('shake'); return;}
    delete s.ok; close(true); try {onPlace && onPlace(s);} catch (er) {console.error('摆放 onPlace', er);}
  };
  const eat = e => {if (cv && (e.target === cv || document.pointerLockElement === cv) && !(e.target instanceof Node && hud.contains(e.target))) {e.preventDefault(); e.stopImmediatePropagation();}};
  const onKey = e => {
    if (e.code === 'KeyR') {e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) rotate();}
    else if (e.code === 'Escape') {e.preventDefault(); e.stopImmediatePropagation(); close(false);}
  };
  addEventListener('pointermove', onMove, true); addEventListener('pointerdown', onDown, true); addEventListener('click', eat, true); addEventListener('contextmenu', eat, true); addEventListener('keydown', onKey, true);
  const loop = () => {if (!alive) return; update(); requestAnimationFrame(loop);}; requestAnimationFrame(loop);
  function close(done) {
    if (!alive) return; alive = false; placing = null;
    removeEventListener('pointermove', onMove, true); removeEventListener('pointerdown', onDown, true); removeEventListener('click', eat, true); removeEventListener('contextmenu', eat, true); removeEventListener('keydown', onKey, true);
    c.scene.remove(grp); grp.traverse(o => {if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose();});
    hud.remove(); document.body.classList.remove('xplace'); if (xmUI.release) xmUI.release('place');
    if (!done) try {onCancel && onCancel();} catch (er) {console.error('摆放 onCancel', er);}
  }
  placing = {close: (silent) => close(!!silent), rotate, spot};
  return placing;
};

// ================= 我的店 =================
const BIZ = {cart: {n: '四果汤小摊', e: '🍧', c1: '#ffe3ea', c2: '#e0708c', job: ''}, milktea: {n: '奶茶店', e: '🧋', c1: '#ffd6a8', c2: '#f08a4b', job: '奶茶店打工'}, bbq: {n: '烤串摊', e: '🍢', c1: '#ffcf9e', c2: '#d9542c', job: '烤串摊打工'}, noodle: {n: '沙茶面店', e: '🍜', c1: '#ffe0a0', c2: '#c97a1c', job: '沙茶面后厨打工'}};
function businessIcon(id,m) {
  if (id === 'cart') return '<img src="../assets/ui/food_hd/sgt.webp" width="46" height="46" style="object-fit:contain;max-width:100%;max-height:100%" alt="">';
  const k = {milktea:'milktea',bbq:'skewer',noodle:'noodle'}[id];
  return k ? '<img src="../assets/ui/work/work_'+k+'.webp" width="46" height="46" style="object-fit:contain;max-width:100%;max-height:100%" alt="">' : m.e;
}
let bizSel = null;
function bizSt(id) {const l = L(); const s = l && l.biz ? call(l.biz, id) : null; return s || {owned: false, demo: true, level: 0, staff: []};}
export function bizHTML() {
  if (!DATA || !DATA.biz) return '<div class="card tip">店铺资料还在整理……</div>';
  const B = DATA.biz;
  if (bizSel && B[bizSel]) return bizDetail(bizSel, B[bizSel], bizSt(bizSel));
  let tot = 0, nOwn = 0; for (const id in B) {const s = bizSt(id); if (s.owned) {nOwn++; tot += s.today && s.today.income != null ? s.today.income : s.income || 0;}}
  let h = `<div class="xl-top biz"><div><small>我的店 · 当老板</small><b>${nOwn ? `今天营业额 ${yuan(tot)}` : '还没有自己的店'}</b><span>${nOwn ? `${nOwn} 家店在营业 · 每天早上到账` : '先摆个小摊，打工到 Lv3 再盘大店'}</span></div><span class="xl-em">🏪</span></div>${msgHTML()}`;
  for (const id in B) {const b = B[id], s = bizSt(id), m = BIZ[id] || {n: id, e: '🏪', c1: '#eee', c2: '#999'};
    h += `<button class="xl-shop${s.owned ? ' own' : ''}" data-xl="bsel:${id}" style="--c1:${m.c1};--c2:${m.c2}"><span class="pic">${businessIcon(id,m)}</span><div class="n"><b>${m.n}</b>
<small>${s.owned ? b.levels.length ? `第 ${s.level || 0} / ${b.levels.length} 档装修 · 员工 ${(s.staff || []).length} 人` : '中山路 · 有人帮你看摊' : `盘店 ${yuan(b.buy)}${s.aid ? `，老沈垫 ${yuan(s.aid)}` : ''}${s.need && !s.canBuy ? ' · ' + esc(s.need) : s.canBuy === false ? '' : ''}`}</small></div>
${s.owned ? `<span class="inc">${s.today && s.today.income != null ? '+' + yuan(s.today.income) : '营业中'}<i>今天</i></span>` : `<span class="xtag${s.canBuy ? ' ok' : ''}">${s.canBuy ? '可以盘下' : '未解锁'}</span>`}<i class="go">›</i></button>`;}
  return h + `<div class="card tip">盘下后每天早上收到营业额；升级装修、雇员工都能让生意更好。</div>`;
}
function bizDetail(id, b, s) {
  const m = BIZ[id] || {n: id, e: '🏪', c1: '#eee', c2: '#999'}, lv = s.level || 0, staff = s.staff || [];
  let h = `<button class="xs-link" data-xl="bsel:"><span>‹ 全部店铺</span><i></i></button>
<div class="xl-bhd" style="--c1:${m.c1};--c2:${m.c2}"><span class="pic">${businessIcon(id,m)}</span><div><small>${s.owned ? '我的店' : '可以盘下的店'}</small><b>${s.owned && s.name ? esc(s.name) : m.n}</b><span>${s.owned ? `开张第 ${s.days || 1} 天${b.levels.length ? ` · 第 ${lv} 档装修` : ''}` : `盘店价 ${yuan(b.buy)}`}</span></div></div>${msgHTML()}`;
  // 玩法设计 12-06：改店名（招牌跟着变，最多 8 个字）
  if (s.owned) h += `<div class="card" style="padding:8px 10px"><div style="display:flex;gap:6px;align-items:center;text-align:left"><span style="font-size:12px;opacity:.7;white-space:nowrap">店名</span><input id="xl-bname-${id}" maxlength="8" value="${esc(s.name || '')}" spellcheck="false" style="flex:1;min-width:0;border:1px solid rgba(0,0,0,.15);border-radius:8px;padding:6px 8px;font:inherit"><button class="b1" data-xl="bname:${id}" style="white-space:nowrap">改店名</button></div></div>`;
  if (!s.owned) {
    h += `<div class="card xl-own"><div class="r"><span>盘店价</span><b>${yuan(b.buy)}</b></div>${s.aid ? `<div class="r"><span>老沈垫一半招牌钱（只这一次）</span><b>−${yuan(s.aid)}</b></div>` : ''}<div class="r"><span>条件</span><b>${esc(s.need || `${m.job} Lv5`)}</b></div>
<button class="xl-buy${s.canBuy ? '' : ' off'}" data-xl="bbuy:${id}">${s.canBuy ? s.aid ? `老沈垫 ${yuan(s.aid)}，你付 ${yuan(b.buy - s.aid)}` : `盘下这家店 · ${yuan(b.buy)}` : '还没解锁'}</button></div>`;
  } else {
    const t = s.today || {};
    h += `<div class="card xl-today"><div class="lb">今天进账</div><div class="xl-amt">${t.income != null ? '+' + yuan(t.income) : '—'}<small>${t.rev != null ? '营业额 ' + yuan(t.rev) : '营业额'}</small></div>${t.t ? `<p class="ev${t.pct < 0 ? ' bad' : ''}">📌 ${esc(t.t)}${t.pct ? `<b>${t.pct > 0 ? '+' : ''}${t.pct}%</b>` : ''}</p>` : '<p class="ev">今天风平浪静，照常营业</p>'}</div>`;
  }
  if (b.levels.length) h += `<div class="lb xl-lb">升级装修 · ${lv} / ${b.levels.length}</div><div class="xl-ups">${b.levels.map((u, i) => {const done = i < lv, next = i === lv && s.owned;
    return `<div class="xl-up${done ? ' done' : next ? ' next' : ''}"><i class="no">${done ? '✓' : i + 1}</i><div class="n"><b>${esc(u.n)}</b><small>${esc(u.d)} · 每天 +${u.income}%</small></div>
${done ? '<span class="ok">已装好</span>' : next ? `<button class="b1" data-xl="bup:${id}">升级 ${yuan(u.p)}</button>` : `<span class="pr">${yuan(u.p)}</span>`}</div>`;}).join('')}</div>`;
  if (b.staff.length) h += `<div class="lb xl-lb">员工 · ${staff.length} / ${b.staff.length}</div><div class="xl-staff">${b.staff.map((p, k) => {const on = staff.includes(k);
    return `<div class="xl-st${on ? ' on' : ''}"><span class="av">${mini('../assets/ui/npc/staff_'+(k%3+1)+'.webp',43)}</span><div class="n"><b>${esc(p.n)}</b><small>${esc(p.d)}</small><em>${esc(p.effect)} · 日薪 ${yuan(p.wage)}</em></div>
${on ? '<span class="ok">在岗</span>' : s.owned ? `<button class="b1" data-xl="bhire:${id}:${k}">雇用 ${yuan(p.p)}</button>` : `<span class="pr">${yuan(p.p)}</span>`}</div>`;}).join('')}</div>`;
  const rv = s.owned ? (s.reviews || []) : (b.reviews || []).slice(0, 3);
  if (rv.length) h += `<div class="lb xl-lb">${s.owned ? '顾客评价' : '这家店的口碑'}</div><div class="card xl-rv">${rv.slice(0, 6).map(r => `<div class="${r.good === false ? 'bad' : ''}"><i>${r.good === false ? '👎' : '👍'}</i><span>${esc(r.t)}</span></div>`).join('')}</div>`;
  return h;
}
function bizClick(k, a, b) {
  const l = L();
  if (k === 'bsel') {bizSel = a || null; msg = null; rerender(); scrollTop(); return;}
  if (k === 'bname') {const inp = document.getElementById('xl-bname-' + a); if (!l || !l.onBizRename) {note('改店名还没接上', true); return;} const r = call(l.onBizRename, a, inp ? inp.value : ''); if (typeof r === 'string') note(r, true); else {note('店名改好了，招牌跟着换'); rerender();} return;}
  const fn = {bbuy: 'onBizBuy', bup: 'onBizUpgrade', bhire: 'onBizHire'}[k]; if (!fn) return;
  if (!l || !l[fn]) {note(`开店还没接上（ctx.life.${fn}）`, true); return;}
  const r = call(l[fn], a, b != null ? +b : undefined);
  if (typeof r === 'string') note(r, true); else if (r === false) note('没办成', true); else {msg = null; rerender();}
}

// ---------- 对外：给 phone_ui.js 用 ----------
export const LIFE_PAGES = {eshop: {title: '网购', html: shopHTML}, decor: {title: '家居', html: decorHTML}, biz: {title: '我的店', html: bizHTML}};
export function lifeClick(s) {
  const [k, a, b] = s.split(':');
  if(k==='trycar'){C()?.carmodUI?.open(C().garage.G.cur,a);return;}
  if (k.startsWith('dk')) renoClick(k, a, b);
  else if (['tab', 'cart', 'add', 'qty', 'order'].includes(k)) shopClick(k, a, b);
  else if (['goshop', 'stow', 'place'].includes(k)) decorClick(k, a);
  else bizClick(k, a, b);
}
export function lifeReset(pg) {msg = null; renoReset(); if (pg === 'eshop') showCart = false; if (pg === 'biz') bizSel = null;}
{const t = setInterval(() => {const c = C(); if (!c || !c.on) return; clearInterval(t); c.on('life', rerender);}, 500);}
