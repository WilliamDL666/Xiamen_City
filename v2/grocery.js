// ---------- 八市买菜（玩法设计 2026-12-04，总策划《买菜做饭和换装设计》第一节；这一版只做「买」：食材、菜篮、新鲜度、冰箱；做饭面板等外包 37 号）----------
// 食材 20 样（价格先按厦门菜市场常见价估，外包 23 号资料到了再对）：海鲜、肉买回来 6 个游戏小时内要做掉或放冰箱（冰箱里放 2 天）；蔬菜放 2 天、冰箱 5 天；干货调料不会坏。
// 菜篮进背包：背包里显示成「菜·小管」这样一份一份的；新鲜度另记在 xm.grocery（每一份自己的剩余时间），过期就坏掉、从背包里扔掉。
// 摊位：地编的 ctx.market.stalls（[{id, n 摊名, kind: 'sea'|'meat'|'veg'|'dry', x, z, y, yaw}]）到了就用；没有就在第八市场（poi -2056, -1986）旁边摆两个占位摊（海鲜肉摊、菜摊杂货）。
//   摊号、货品和营业时间跟随场景。第八市场尚未就绪时只使用备用营业时间。
// 冰箱：帝景苑大平层的冰箱（penthouse.js 的 fridge）按 F → 放菜、取菜，照样能拿椰子水。另外两处住处的冰箱等地编给点位。
// 对外：ctx.grocery = {GOODS, buy(k), items(), basket(), fridgeItems(home), fridge(home, extra), have(k, n), take(k, n), hint(bagId), open(stall)}；变了发 ctx.emit('grocery')。
export function makeGrocery(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const G = () => ctx.game, W = () => ctx.wallet;
  const clock = () => (G() && G().clock ? G().clock() : 0), mday = () => ((clock() % 1440) + 1440) % 1440;

  // ---- 食材：k、名字、类、单位、价钱、放在外面能放几小时（null 不会坏）、冰箱里几小时 ----
  const GOODS = [
    ['xiaoguan', '小管', 'sea', '斤', 38, 6, 48, '小鱿鱼，酱油水小管的主角'], ['changyu', '鲳鱼', 'sea', '条', 32, 6, 48, '清蒸最好吃'], ['xia', '活虾', 'sea', '斤', 58, 6, 48, '白灼要活的'],
    ['huage', '花蛤', 'sea', '斤', 12, 6, 48, '回家先泡水吐沙'], ['yuwan', '鱼丸', 'sea', '斤', 18, 12, 72, '煮汤、沙茶面都能放'],
    ['wuhua', '五花肉', 'meat', '斤', 22, 6, 48, '肥瘦相间'], ['jidan', '鸡蛋', 'meat', '6 个', 8, 72, 240, '番茄炒蛋、紫菜蛋花汤'],
    ['fanqie', '番茄', 'veg', '斤', 5, 48, 120, '自然熟的'], ['diguaye', '地瓜叶', 'veg', '把', 4, 48, 120, '闽南家常青菜'], ['qingcai', '上海青', 'veg', '斤', 5, 48, 120, '炒、下面都行'],
    ['doufu', '豆腐', 'veg', '块', 3, 24, 72, '水豆腐'], ['cong', '葱', 'veg', '把', 2, 48, 120, ''], ['jiang', '姜', 'veg', '块', 3, 168, 336, ''], ['suan', '蒜', 'veg', '头', 3, 168, 336, ''],
    ['jiucengta', '九层塔', 'veg', '把', 2, 48, 120, '炒花蛤要放'],
    ['zicai', '紫菜', 'dry', '包', 10, null, null, '紫菜蛋花汤'], ['youmian', '油面', 'dry', '斤', 6, 48, 120, '黄色的碱水面'], ['shacha', '沙茶酱', 'dry', '罐', 15, null, null, '厦门味道'],
    ['jiangyou', '酱油', 'dry', '瓶', 12, null, null, '酱油水的「酱油」'], ['youcong', '油葱酥', 'dry', '罐', 8, null, null, '拌面、炒青菜撒一点'],
  ].map(([k, n, kind, unit, price, life, fl, d]) => ({k, n, kind, unit, price, life, fl, d}));
  // 交易行（地编 12-17）：海鲜跟鲜鱼的行情走、干货跟海鲜干货走，幅度按一半算；肉和菜不动
  const cost = g => {const f = g.kind === 'sea' ? '鲜鱼' : g.kind === 'dry' ? '海鲜干货' : ''; return Math.max(1, Math.round(g.price * (f ? 1 + ((ctx.trade?.factor(f) ?? 1) - 1) / 2 : 1)));};
  const byK = k => GOODS.find(g => g.k === k), bagId = g => '菜·' + g.n;
  // v793 货单、冰箱每样东西前面放图（生图建模）：GPT A 批新到 5 张（上海青、葱、姜、蒜、油葱酥），其余用做菜小游戏现成的 home/raw_*、cook 插画
  const IMG_BASE = new URL('../assets/ui/minigame/', import.meta.url).href;
  const IMG = {xiaoguan: 'home/raw_squid.webp', changyu: 'home/raw_fish.webp', xia: 'home/raw_shrimp.webp', huage: 'home/raw_clam.webp', yuwan: 'cook/ing_fishball.webp',
    wuhua: 'home/raw_pork.webp', jidan: 'home/raw_egg.webp', fanqie: 'home/raw_tomato.webp', diguaye: 'home/raw_greens.webp', qingcai: 'home/raw_qingcai.png',
    doufu: 'cook/ing_tofu.webp', cong: 'home/raw_cong.png', jiang: 'home/raw_jiang.png', suan: 'home/raw_suan.png', jiucengta: 'home/basil.webp',
    zicai: 'home/raw_seaweed.webp', youmian: 'home/raw_noodle.webp', shacha: 'home/shacha.webp', jiangyou: 'home/soy.webp', youcong: 'home/youcong.png'};
  const pic = k => IMG[k] ? `<img class="gi" src="${IMG_BASE + IMG[k]}" alt="" onerror="this.style.visibility='hidden'">` : '<span class="gi"></span>';
  const KIND = {sea: '海鲜', meat: '肉蛋', veg: '蔬菜', dry: '干货调料'};
  const HOURS = {sea: [360, 780], meat: [360, 780], veg: [360, 1080], dry: [360, 1080]};
  const shopKinds = s => s.mob ? ['mob'] : s.kinds;
  const available = s => shopKinds(s).some(k => {
    if (ctx.market?.hours?.[k] && ctx.market.open) return ctx.market.open(k);
    const [a,b] = HOURS[k] || HOURS.veg, m = mday();
    return m >= a && m < b;
  });
  const schedule = s => {
    const clockText = m => String(Math.floor(m/60)).padStart(2,'0') + ':' + String(m%60).padStart(2,'0');
    const [a,b] = ctx.market?.hours?.[shopKinds(s)[0]] || HOURS[shopKinds(s)[0]] || HOURS.veg;
    return '营业时间 ' + clockText(a) + '–' + clockText(b);
  };

  // ---- 存档：每一份食材 {k, life 还能放几分钟（游戏时间；null 不会坏）, home 放在哪个家的冰箱（null 在菜篮里）} ----
  const LS = 'xm.grocery', S = (() => {try {return Object.assign({items: [], last: null}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {items: [], last: null};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const basket = () => S.items.filter(i => !i.home), fridgeItems = h => S.items.filter(i => i.home === h);
  const hoursLeft = i => i.life == null ? null : Math.max(0, i.life / 60);
  // 新鲜度：每秒按游戏时间往下走（睡觉、快进一下子过好几个小时也照算）；冰箱里按「冰箱能放多久」折算慢下来
  function tick() {
    const now = clock(); if (S.last == null) {S.last = now; save(); return;}
    const dt = now - S.last; if (dt <= 0) {S.last = now; return;} S.last = now;
    const bad = [];
    for (const i of S.items) {const g = byK(i.k); if (!g || i.life == null) continue; i.life -= dt * (i.home && g.fl ? g.life / g.fl : 1); if (i.life <= 0) bad.push(i);}
    if (bad.length) {S.items = S.items.filter(i => !bad.includes(i));
      for (const i of bad) if (!i.home && G() && G().useItem) G().useItem(bagId(byK(i.k)));
      const names = [...new Set(bad.map(i => byK(i.k).n))].join('、'); toast('有菜放坏了', `${names} 不新鲜了，只好扔掉 · 海鲜、肉买回来 6 小时内要做或者放冰箱`); emit('grocery');}
    // 背包里的「菜·×」被别处用掉了（比如以后做饭），菜篮这边也对上
    if (G() && G().S && G().S.bag) for (const g of GOODS) {const inBag = G().S.bag[bagId(g)] || 0, mine = basket().filter(i => i.k === g.k); if (mine.length > inBag) {const drop = mine.sort((a, b) => (a.life ?? 1e9) - (b.life ?? 1e9)).slice(0, mine.length - inBag); S.items = S.items.filter(i => !drop.includes(i));}}
    save();
  }
  setInterval(tick, 1000);

  function buy(k) {const g = byK(k); if (!g) return {ok: false, msg: '没有这样东西'};
    const w = W(), p = cost(g); if (w && !w.spend(p, '八市 · ' + g.n)) return {ok: false, msg: `钱不够：要 ¥${p}`};
    S.items.push({k, life: g.life == null ? null : g.life * 60, home: null}); save(); if (G() && G().addItem) G().addItem(bagId(g)); emit('grocery'); emit('buy', bagId(g));
    return {ok: true, msg: `${g.n} ${g.unit} · ¥${p}`};}
  const have = (k, n = 1) => basket().filter(i => i.k === k).length >= n;
  // 用掉（以后做饭用）：先用最快坏的那份
  function take(k, n = 1) {const L = basket().filter(i => i.k === k).sort((a, b) => (a.life ?? 1e9) - (b.life ?? 1e9)).slice(0, n); if (L.length < n) return false;
    S.items = S.items.filter(i => !L.includes(i)); const g = byK(k); if (G() && G().useItem) G().useItem(bagId(g), n); save(); emit('grocery'); return true;}
  // 背包里「菜·×」的说明：还能放多久
  function hint(id) {const g = GOODS.find(x => bagId(x) === id); if (!g) return ''; const L = basket().filter(i => i.k === g.k);
    if (g.life == null) return '干货调料，放多久都不会坏 · 回家做饭用';
    const h = Math.min(...L.map(i => hoursLeft(i) ?? 1e9)); return `${KIND[g.kind]} · 最快那份还能放 ${h >= 1 ? Math.floor(h) + ' 小时' : Math.ceil(h * 60) + ' 分钟'} · 回家放冰箱能放更久`;}

  // =================== 面板（简单样式，UI设计 待命，以后精修）===================
  const panel = document.createElement('div'); panel.className = 'panel'; panel.id = 'xgroc';
  panel.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;width:min(520px,94vw);max-height:84vh;display:none;flex-direction:column;border-radius:18px;background:rgba(255,250,240,.97);font:14px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 12px 36px rgba(0,0,0,.3);overflow:hidden';
  document.body.appendChild(panel);
  const st = document.createElement('style'); st.textContent = `#xgroc h3{margin:14px 16px 2px;font-size:17px}#xgroc .sub{margin:0 16px 8px;color:#8a7a6a;font-size:12px}#xgroc .list{overflow:auto;padding:4px 12px 10px;flex:1}
#xgroc .row{display:flex;align-items:center;gap:8px;padding:8px 10px;margin-bottom:6px;border-radius:12px;background:#fff}#xgroc .row b{min-width:64px}#xgroc .row .gi{width:46px;height:46px;flex:none;object-fit:contain;display:inline-block;filter:drop-shadow(0 2px 2px rgba(80,50,20,.18))}#xgroc .row small{flex:1;color:#8a7a6a}
#xgroc .row button,#xgroc .ft button{border:0;border-radius:10px;padding:6px 12px;font:inherit;font-weight:700;cursor:pointer;background:#e8612d;color:#fff}#xgroc .row button.g{background:#f1e6d2;color:#6a4a2a}
#xgroc .sec{margin:8px 4px 4px;font-weight:700;color:#7a5a3a}#xgroc .ft{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #eadfcc;align-items:center}#xgroc .ft span{flex:1;color:#8a7a6a;font-size:12px}#xgroc .msg{margin:0 16px 6px;min-height:18px;color:#2f7a55}`;
  document.head.appendChild(st);
  let view = null;   // {type: 'stall', stall} | {type: 'fridge', home, extra}
  const freshTxt = i => {const h = hoursLeft(i); return h == null ? '不会坏' : h >= 1 ? `还能放 ${Math.floor(h)} 小时` : `只剩 ${Math.ceil(h * 60)} 分钟`;};
  function draw(msg = '') {
    if (!view) return;
    if (view.type === 'stall') {const s = view.stall, goods = GOODS.filter(g => s.kinds.includes(g.kind)), b = basket();
      panel.innerHTML = `<h3>🧺 ${s.n}</h3><div class="sub">${s.line || (s.street ? s.street + ' · ' + schedule(s) : '新鲜的，看看要什么')} · 背包里有 ${b.length} 份菜</div><div class="msg">${msg}</div>
<div class="list">${s.kinds.map(kd => `<div class="sec">${KIND[kd]}</div>` + goods.filter(g => g.kind === kd).map(g => `<div class="row">${pic(g.k)}<b>${g.n}</b><small>¥${cost(g)} / ${g.unit}${g.life ? ` · 放 ${g.life} 小时${g.fl ? `（冰箱 ${g.fl / 24 >= 1 ? Math.round(g.fl / 24) + ' 天' : g.fl + ' 小时'}）` : ''}` : ' · 不会坏'}${g.d ? ' · ' + g.d : ''}</small><button data-gbuy="${g.k}">买一份</button></div>`).join('')).join('')}</div>
<div class="ft"><span>海鲜、肉买回来 6 小时内要做，或者回家放冰箱</span><button data-gdo="close">走了（Esc）</button></div>`;}
    else {const f = fridgeItems(view.home), b = basket().filter(i => byK(i.k).life != null);
      panel.innerHTML = `<h3>🧊 冰箱</h3><div class="sub">海鲜、肉在冰箱里能放 2 天，蔬菜 5 天</div><div class="msg">${msg}</div><div class="list">
<div class="sec">冰箱里（${f.length} 份）</div>${f.length ? f.map((i, n) => `<div class="row">${pic(i.k)}<b>${byK(i.k).n}</b><small>${freshTxt(i)}</small><button class="g" data-gout="${S.items.indexOf(i)}">拿出来</button></div>`).join('') : '<div class="row"><small>空的</small></div>'}
<div class="sec">菜篮里会坏的（${b.length} 份）</div>${b.length ? b.map(i => `<div class="row">${pic(i.k)}<b>${byK(i.k).n}</b><small>${freshTxt(i)}</small><button data-gin="${S.items.indexOf(i)}">放进去</button></div>`).join('') : '<div class="row"><small>没有要冰的</small></div>'}
</div><div class="ft">${view.extra ? `<button data-gdo="drink">${view.extra.label}</button>` : ''}${b.length ? '<button data-gdo="all">全部放进去</button>' : ''}<span></span><button data-gdo="close">关上（Esc）</button></div>`;}
  }
  panel.addEventListener('click', e => {const t = e.target.closest('[data-gbuy],[data-gin],[data-gout],[data-gdo]'); if (!t || !view) return; e.stopPropagation();
    if (t.dataset.gbuy) {if (view.type === 'stall' && !available(view.stall)) {draw('收摊了，' + schedule(view.stall)); return;} const r = buy(t.dataset.gbuy); draw(r.ok ? '买了 ' + r.msg : r.msg); return;}
    if (t.dataset.gin != null && t.dataset.gin !== undefined && t.dataset.gin !== '') {const i = S.items[+t.dataset.gin]; if (i && !i.home) {i.home = view.home; G() && G().useItem && G().useItem(bagId(byK(i.k))); save(); emit('grocery');} draw('放进冰箱了'); return;}
    if (t.dataset.gout) {const i = S.items[+t.dataset.gout]; if (i && i.home) {i.home = null; G() && G().addItem && G().addItem(bagId(byK(i.k))); save(); emit('grocery');} draw('拿出来了，在背包里'); return;}
    const d = t.dataset.gdo;
    if (d === 'all') {for (const i of basket()) if (byK(i.k).life != null) {i.home = view.home; G() && G().useItem && G().useItem(bagId(byK(i.k)));} save(); emit('grocery'); draw('都放进冰箱了');}
    else if (d === 'drink') {const x = view.extra; close(); x.act();}
    else if (d === 'close') close();});
  const key = e => {if (view && e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); close();}};
  addEventListener('keydown', key, true);
  function show(v) {view = v; panel.style.display = 'flex'; draw(); if (document.pointerLockElement) document.exitPointerLock(); if (window.xmUI && xmUI.hold) xmUI.hold('grocery');}
  function close() {if (!view) return; view = null; panel.style.display = 'none'; if (window.xmUI && xmUI.release) xmUI.release('grocery');}
  const fridge = (home, extra) => show({type: 'fridge', home, extra});

  // =================== 摊位 ===================
  const MK = new THREE.Group(); MK.name = 'grocery_stalls'; scene.add(MK);
  function placeholders() {
    const c = [-2056.2, -1985.5], out = [];
    // 第八市场 poi 旁边找两块能站人的空地，相隔 6 米
    const free = (x, z) => !ctx.blocked(x, z, ctx.ground(x, z) + .5) && ctx.ground(x, z) > .3;
    let base = null; for (let r = 0; r <= 30 && !base; r += 2) for (let a = 0; a < 16 && !base; a++) {const x = c[0] + Math.cos(a / 16 * 2 * PI) * r, z = c[1] + Math.sin(a / 16 * 2 * PI) * r; if (free(x, z) && free(x + 6, z)) base = [x, z];}
    if (!base) base = c;
    out.push({id: 'sea', n: '阿财海鲜（占位摊）', kinds: ['sea', 'meat'], line: '刚上岸的，看看！小管很鲜', x: base[0], z: base[1], yaw: 0, fb: true});
    out.push({id: 'veg', n: '秀英菜摊（占位摊）', kinds: ['veg', 'dry'], line: '青菜早上刚摘的', x: base[0] + 6, z: base[1], yaw: 0, fb: true});
    return out;
  }
  let STALLS = null;
  function stalls() {
    const M = ctx.market && ctx.market.stalls && ctx.market.stalls.length ? ctx.market.stalls : null;
    if (M && (!STALLS || STALLS.fb)) {STALLS = M.map(s => Object.assign({kinds: s.kinds || [s.kind || 'veg'], line: s.line || ''}, s)); while (MK.children.length) MK.remove(MK.children[0]);}   // 地编的摊位到了：占位摊拆掉
    if (!STALLS) {STALLS = placeholders(); STALLS.fb = true; for (const s of STALLS) MK.add(stallMesh(s));}
    return STALLS;
  }
  function stallMesh(s) {const g = new THREE.Group(), y = ctx.ground(s.x, s.z); g.position.set(s.x, y, s.z); g.rotation.y = s.yaw || 0;
    const m = c => {const mm = new THREE.MeshStandardMaterial({color: c, roughness: .7}); mm.userData.toy = true; return mm;};
    const box = (w, h, d, x, yy, z, c) => {const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.set(x, yy, z); b.castShadow = b.receiveShadow = true; g.add(b); return b;};
    box(2.2, .9, .9, 0, .45, 0, '#8a6a4a'); box(2.3, .06, 1, 0, .93, 0, '#d9d2c4');
    for (const sx of [-1.05, 1.05]) box(.06, 2.2, .06, sx, 1.1, -.4, '#7d8790');
    box(2.5, .08, 1.5, 0, 2.25, -.1, s.kinds.includes('sea') ? '#2f6fb3' : '#3f8a5f');
    // 货：海鲜摊几个泡沫箱 + 蓝盆，菜摊一堆堆青菜、番茄
    if (s.kinds.includes('sea')) {for (const x of [-.7, 0, .7]) {box(.55, .25, .5, x, 1.08, 0, '#f4f4f2'); box(.48, .05, .42, x, 1.2, 0, '#8fb3d9');}}
    else {const col = ['#3f8a5f', '#c0503f', '#d9b04a', '#5a8f7a']; for (let k = 0; k < 6; k++) box(.3, .14, .3, -.85 + k * .34, 1.03, 0, col[k % col.length]);}
    const [cv, q] = ctx.cv(512, 128), tex = ctx.ctex(cv, false); q.fillStyle = '#fff8ea'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#c23b2c'; q.font = 'bold 64px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s.n.replace('（占位摊）', ''), 256, 66);
    const sm = new THREE.MeshBasicMaterial({map: tex}); sm.userData.toy = true; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .45), sm); sign.position.set(0, 2.55, .65); g.add(sign);
    const sign2 = sign.clone(); sign2.rotation.y = PI; sign2.position.z = .63; g.add(sign2);
    return g;}
  // 走到摊前按 F
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', near = null;
  const showPr = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {look -= dt || 0; if (look > 0) return; look = .25;
    if (MK.parent !== scene) scene.add(MK);
    const P = ctx.__P; near = null;
    if (view || !P || !(ctx.getMode && ctx.getMode() === 'walk') || (ctx.work && ctx.work.cur && ctx.work.cur())) {showPr(); return;}
    if (Math.hypot(P.x + 2056, P.z + 1986) > 400) {showPr(); return;}
    let best = 2.6;
    for (const s of stalls()) {
      const d = Math.hypot(P.x - s.x, P.z - s.z);
      if (d < best && Math.abs(P.y - (s.y ?? P.y)) < 2.5 && (!s.mob || available(s))) {
        near = s; best = d;
      }
    }
    if (near) showPr(available(near) ? `买菜 · ${near.n.replace('（占位摊）', '')}` : `${near.n.replace('（占位摊）', '')} · 收摊了`, available(near) ? `${near.kinds.map(k => KIND[k]).join('、')} · 背包里 ${basket().length} 份菜` : schedule(near));
    else showPr();});
  const visit = e => {if (e.repeat || !near || view) return; e.stopImmediatePropagation(); e.preventDefault();
    if (!available(near)) {toast(near.n.replace('（占位摊）', '') + '收摊了',schedule(near)); return;}
    showPr(); show({type: 'stall', stall: near});
  };
  addEventListener('keydown', e => {if (e.code === 'KeyF') visit(e);}, true);
  pr.style.pointerEvents='auto';pr.style.cursor='pointer';
  pr.addEventListener('click', visit);
  // 第八市场进落脚点（导览、以后每日委托找）
  setTimeout(() => {if (!ctx.spots) return; const s = stalls()[0]; if (s && !ctx.spots.some(o => o.name === '第八市场 · 买菜')) ctx.spots.push({name: '第八市场 · 买菜', sub: '八市 · 走到摊前按 F 买菜', x: s.x, z: s.z + 2.5, yaw: PI});}, 3000);

  function takeForMeal(k,home){
    tick();
    const row=S.items.filter(x=>x.k===k&&(!x.home||x.home===home)).sort((a,b)=>(a.life??1e9)-(b.life??1e9))[0];
    if(!row)return null;
    S.items.splice(S.items.indexOf(row),1);if(!row.home)G()?.useItem(bagId(byK(k)));save();emit('grocery');return row;
  }
  return ctx.grocery = {takeForMeal,GOODS, buy, items: () => S.items.map(i => Object.assign({}, i)), basket, fridgeItems, fridge, have, take, hint, open: s => show({type: 'stall', stall: s || stalls()[0]}), close};
}
