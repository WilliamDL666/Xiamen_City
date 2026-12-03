// ---------- 家里的置物架（玩法设计 2026-12-03，《玩法设计-背包物品用途方案》第三节，总策划拍板：摆件先用名牌）----------
// 在自己买下的家里（帝景苑大平层 / 康莱德套房 / 民宿门口）按 L：在面前摆一个两层木置物架；再按 L 搬到新位置。每个家各一个架子，架上的东西大家共用（换住处跟着搬）。
// 走到架子前按 F：把背包里的玩偶、纪念品、证书、邮轮模型……摆上去，或者拿回背包。
// 摆件现在是带名字的小名牌（小木座 + 卡片）。每个格子是一个空组 shelf_slot_<i>（userData.itemId = 摆的东西），以后生图建模做了小模型，
//   直接往格子里换模型就行：ctx.shelf.MODELS[物品 id] = 一个返回 Object3D 的函数，有就用模型，没有就用名牌。
// 摆满一层（6 样）发 shelf_full（成就「我的厦门小屋」）。存档 xm.shelf = {pos: {家 id: {x, y, z, yaw}}, slots: [物品 id | null] × 12}
const N = 12, PER = 6, SW = 2.6, SD = .42, SH = 1.7;   // 12 格，两层各 6 格；架子宽 2.6、深 0.42、高 1.7 米

export async function makeShelf(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  for (let n = 0; n < 120 && !(ctx.game && ctx.game.countItem && ctx.homes && ctx.homes.inHome); n++) await new Promise(r => setTimeout(r, 500));
  const G = ctx.game, H = ctx.homes; if (!G || !H || !H.inHome) return null;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const LS = 'xm.shelf', S = (() => {try {const o = JSON.parse(localStorage.getItem(LS)) || {}; return {pos: o.pos || {}, slots: Array.from({length: N}, (_, i) => (o.slots || [])[i] || null), full: o.full || 0};} catch (e) {return {pos: {}, slots: Array(N).fill(null), full: 0};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  // 能摆的：背包里除了吃的、券、衣服、手信以外的东西（玩偶、盲盒、周边、证书、模型、冰箱贴、音乐盒、书……）
  const GIFT = new Set((G.GIFT || []).map(g => g.id));
  const displayable = k => !GIFT.has(k) && !/券|停车|为系·/.test(k) && !(G.cakeSt && G.cakeSt(k)) && !/^(xb|tea)$/.test(k);
  const MODELS = {};

  // ---- 架子：木框 + 两层板 + 背板（合成一个网格）；格子是空组 ----
  const woodM = new THREE.MeshStandardMaterial({color: '#a87a4e', roughness: .75}); woodM.userData.toy = true;
  const backM = new THREE.MeshStandardMaterial({color: '#efe3cc', roughness: .9}); backM.userData.toy = true;
  const shelves = {};   // 家 id → {g, slots: [Group]}
  const plate = (name) => {const [cv, q] = ctx.cv(256, 128); q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#c8553d'; q.fillRect(0, 0, 256, 16); q.strokeStyle = '#d9c7a8'; q.lineWidth = 6; q.strokeRect(3, 3, 250, 122);
    q.fillStyle = '#3a2a20'; q.textAlign = 'center'; q.textBaseline = 'middle'; const t = name.replace(/^(娃娃|盲盒|泡泡玛特周边|泡泡玛特)·/, ''); let fs = 40; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`; while (q.measureText(t).width > 230 && fs > 18) {fs -= 2; q.font = `bold ${fs}px "Microsoft YaHei",sans-serif`;}
    q.fillText(t, 128, 72); const m = new THREE.MeshStandardMaterial({map: ctx.ctex(cv, false), roughness: .6}); m.userData.toy = true;
    const g = new THREE.Group(), card = new THREE.Mesh(new THREE.PlaneGeometry(.36, .18), m); card.position.set(0, .13, 0); card.rotation.x = -.22; g.add(card);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(.3, .04, .1), woodM); foot.position.set(0, .02, -.03); g.add(foot); return g;};
  function fill(sh) {sh.slots.forEach((sl, i) => {const id = S.slots[i]; if (sl.userData.itemId === id) return; sl.clear(); sl.userData.itemId = id; if (!id) return; sl.add(MODELS[id] ? MODELS[id]() : plate(G.itemName(id)));});}
  function build(h) {
    const p = S.pos[h]; if (!p) return; if (shelves[h]) scene.remove(shelves[h].g);
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.yaw; g.name = 'shelf_' + h;
    const box = (w, hh, d, x, y, z, m = woodM) => {const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b);};
    for (const sx of [-1, 1]) box(.06, SH, SD, sx * (SW / 2 - .03), SH / 2, 0);                          // 两侧立板
    for (const y of [.12, .82, SH - .03]) box(SW, .05, SD, 0, y, 0);                                    // 底板、中板、顶板
    box(SW, SH, .02, 0, SH / 2, -SD / 2 + .01, backM);                                                     // 背板
    const slots = []; for (let i = 0; i < N; i++) {const s = new THREE.Group(); s.name = 'shelf_slot_' + i; const row = Math.floor(i / PER), col = i % PER; s.position.set(-SW / 2 + SW / PER * (col + .5), row ? .845 : .145, .04); g.add(s); slots.push(s);}
    scene.add(g); shelves[h] = {g, slots, p}; fill(shelves[h]);
  }
  for (const h in S.pos) build(h);
  const refresh = () => {for (const h in shelves) fill(shelves[h]);};

  // ---- L：在面前摆 / 搬架子 ----
  addEventListener('keydown', e => {
    if (e.code !== 'KeyL' || e.repeat || /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '') || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    const h = H.inHome(), P = ctx.__P; if (!P) return;
    if (!h) {toast('置物架只能摆在自己家里', '买下的房子里按 L：民宿门口、康莱德 45F 套房、帝景苑大平层'); return;}
    const fx = Math.sin(P.yaw), fz = Math.cos(P.yaw), x = P.x + fx * 1.7, z = P.z + fz * 1.7;
    const moved = !!S.pos[h]; S.pos[h] = {x, y: P.y, z, yaw: Math.atan2(-fx, -fz)}; save(); build(h);
    toast(moved ? '置物架搬好了' : '摆了一个置物架', '走到架子前按 F：把背包里的玩偶、纪念品摆上去 · 再按 L 换位置'); e.stopImmediatePropagation();
  }, true);

  // ---- F：架子前的菜单 ----
  const mEl = document.createElement('div'); mEl.className = 'panel xmenu'; document.body.appendChild(mEl); let menu = null;
  const closeMenu = () => {menu = null; mEl.style.display = 'none';};
  mEl.addEventListener('click', e => {const r = e.target.closest('[data-i]'); if (!r || !menu) return; const it = menu.items[+r.dataset.i]; closeMenu(); it && it.act();});
  function openMenu() {
    const items = [], free = S.slots.indexOf(null);
    if (free >= 0) for (const k of Object.keys(G.S.bag).filter(k => G.S.bag[k] > 0 && displayable(k))) items.push({n: '摆上：' + G.itemName(k), sub: `背包里有 ${G.S.bag[k]} 个`, act: () => put(k)});
    S.slots.forEach((id, i) => {if (id) items.push({n: '拿回背包：' + G.itemName(id), sub: `${i < PER ? '下' : '上'}层第 ${i % PER + 1} 格`, act: () => take(i)});});
    if (!items.length) {toast('架子是空的，背包里也没有能摆的东西', '商场的抓娃娃、盲盒、大转盘，观光厅、邮轮的纪念品都能摆'); return;}
    menu = {items: items.slice(0, 9)};
    const used = S.slots.filter(Boolean).length;
    mEl.innerHTML = `<div class="mhd">置物架 · 摆了 ${used} / ${N}</div>` + menu.items.map((q, i) => `<div class="mi" data-i="${i}"><b>${i + 1}</b><span>${q.n}<small>${q.sub || ''}</small></span><i>›</i></div>`).join('') + `<div class="mft">摆满一层 6 样有成就 · 按数字键或点击 · <kbd>Esc</kbd> 关闭</div>`;
    mEl.style.display = 'block'; try {document.exitPointerLock();} catch (e) {}
  }
  function put(k) {const i = S.slots.indexOf(null); if (i < 0) {toast('架子摆满了', '先拿回一样'); return;} if (!G.useItem(k)) return; S.slots[i] = k; save(); refresh(); toast('摆上了 · ' + G.itemName(k), `${i < PER ? '下' : '上'}层第 ${i % PER + 1} 格`); checkFull();}
  function take(i) {const k = S.slots[i]; if (!k) return; S.slots[i] = null; save(); refresh(); G.addItem(k); toast('拿回背包 · ' + G.itemName(k));}
  function checkFull() {for (let r = 0; r < 2; r++) if (S.slots.slice(r * PER, r * PER + PER).every(Boolean) && !S.full) {S.full = 1; save(); ctx.emit && ctx.emit('shelf_full', r); setTimeout(() => toast('一层摆满了！', '这下真有家的样子了'), 1800);}}
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let near = false, prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {
    if (menu) {const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (m) {const it = menu.items[+m[1] - 1]; closeMenu(); it && it.act(); e.stopImmediatePropagation(); e.preventDefault(); return;} if (e.code === 'Escape') {closeMenu(); e.stopImmediatePropagation();} return;}
    if (e.code === 'KeyF' && near && !e.repeat) {openMenu(); e.stopImmediatePropagation(); e.preventDefault();}
  }, true);
  let hinted = null;
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const P = ctx.__P; near = false;
    for (const h in shelves) if (shelves[h].g.parent !== scene) scene.add(shelves[h].g);   // 被城市地块卸载时一起摘掉的话挂回去（同 gifts.js）
    if (!P || menu || !(ctx.getMode && ctx.getMode() === 'walk')) {show(); return;}
    for (const h in shelves) {const p = shelves[h].p; if (Math.hypot(P.x - p.x, P.z - p.z) < 2.3 && Math.abs(P.y - p.y) < 2) near = true;}
    if (near) show('置物架', `摆了 ${S.slots.filter(Boolean).length} / ${N} · 按 F 摆东西或拿回来`); else show();
    // 第一次进自己家（还没摆架子）提示一次
    const h = H.inHome(); if (h && h !== hinted && !S.pos[h] && !(window.xmUI && xmUI.held && xmUI.held())) {   // 功夫茶、打工面板开着时先不提示，放开后再说
     hinted = h; toast('家里可以摆个置物架', '按 L 在面前摆一个，把玩偶、纪念品摆上去');}
  });
  return ctx.shelf = {S, MODELS, build, refresh, put, take, displayable, close: closeMenu};
}
