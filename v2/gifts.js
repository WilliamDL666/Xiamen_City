import {itemPic} from './item_art.js?v=993';
// ---------- 送手信给熟人（玩法设计 2026-12-03，《玩法设计-背包物品用途方案》第二节，总策划拍板）----------
// 城里四个有固定地点的熟人：林阿姨（轮渡码头售票口）、小周（钟鼓索道下站）、老许（胡里山炮台门口）、阿琴（鼓浪屿龙头路口）。
// 走近按 F「送手信」→ 从背包里挑一样手信送出：
//   · 回礼：你买它实付价的一半现金（地编 12-17：原来按原价 1.2～2 倍，行情低时买来送是稳赚）；送到他最爱的那样好感多涨。每人每天只收一次。
//   · 好感：送一次 +1 颗心，最爱的 +2，满 5 颗心解锁好处（台词用外包文案 v2/data/content/npc.json：ferry / cable / fort / qin）：
//       林阿姨 → 每天第一张轮渡单程免费；小周 → 索道票半价；老许 → 讲一段克虏伯大炮的故事 + 成就「老许的讲解」；阿琴 → 「带我逛」：领你去鼓浪屿还没盖的章
// 能送的：街边手信六样（馅饼、鱼皮花生、铁观音、明信片、牛轧糖、凤梨酥）、博饼博到的饼。
// 事件：gift {npc, id}（每日委托「带一份手信给某人」）、favor_max 人物 id（成就）。存档 xm.favor。
// 对外：ctx.gifts = {NPC, favor(id), ticketDeal(o), state(), give(npc, itemId)}；game.js 的售票窗口调 ticketDeal
import {makeToy} from './toy.js?v=993';

const NPC = [
  {id: 'lin', n: '林阿姨', role: '轮渡售票员', key: 'ferry', spot: '轮渡码头 · 林阿姨', fav: 'xb', favN: '馅饼', shirt: '#3f7faf', pants: '#2b3a55', hair: '#2a2220',
    perk: '每天第一张轮渡单程票免费', perkLine: '以后来坐船，每天第一张单程票阿姨请你！'},
  {id: 'zhou', n: '小周', role: '索道站务', key: 'cable', spot: '钟鼓索道 · 小周', fav: 'tea', favN: '铁观音', shirt: '#e2a54c', pants: '#3a3a3a', hair: '#1f1a18',
    perk: '钟鼓索道票半价', perkLine: '熟人了，索道票给你打对折。'},
  {id: 'xu', n: '老许', role: '炮台讲解员', key: 'fort', spot: '胡里山炮台 · 老许', fav: 'nzt', favN: '牛轧糖', shirt: '#4f6b3a', pants: '#2f2a24', hair: '#bdbdbd',
    perk: '听老许讲克虏伯大炮的故事', perkLine: '来，坐，我给你讲讲这门炮。'},
  {id: 'qin', n: '阿琴', role: '鼓浪屿导游', key: 'qin', spot: '龙头路 · 阿琴', fav: 'card', favN: '明信片', shirt: '#c8553d', pants: '#3a2f45', hair: '#2a1d18',
    perk: '「带我逛」：领你去鼓浪屿还没盖的章', perkLine: '下次想逛哪儿，喊我一声，我带你去！'},
];
const XU_STORY = '这门是 1893 年从德国克虏伯厂买来的大炮，炮身 13.9 米，口径 280 毫米，当年最远能打 1.9 万米。1937 年它还朝日本军舰开过炮。现在它是世界上现存最大、最古老的海岸炮之一——你摸摸这炮管，一百多年了。';
const MAXF = 5;

export async function makeGifts(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  for (let n = 0; n < 120 && !(ctx.game && ctx.game.countItem && ctx.spots && ctx.W); n++) await new Promise(r => setTimeout(r, 500));
  const G = ctx.game; if (!G || !G.countItem) return null;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const LS = 'xm.favor', S = (() => {try {return Object.assign({f: {}, day: {}, free: -1}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {f: {}, day: {}, free: -1};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const favor = id => S.f[id] || 0, today = () => G.day ? G.day() : Math.floor(G.clock() / 1440);
  const lines = k => (ctx.content && ctx.content.npc && ctx.content.npc[k]) || null;
  const pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';
  // 能送的东西：手信六样按原价；博饼的饼按 ¥20 算
  const PRICE = {}; for (const g of G.GIFT || []) PRICE[g.id] = g.p;
  // 实付价：背包里同一种手信按平均价记；没记过的（别处拿来的、老存档）按原价
  const backOf = k => Math.floor((S.paid && S.paid[k] >= 0 ? S.paid[k] : PRICE[k] || 20) / 2);
  const paid = (k, p, had) => {S.paid = S.paid || {}; const o = S.paid[k] >= 0 ? S.paid[k] : PRICE[k] || p; S.paid[k] = +((o * had + p) / (had + 1)).toFixed(2); save();};
  const giftable = () => Object.keys(G.S.bag).filter(k => G.S.bag[k] > 0 && (PRICE[k] || (G.cakeSt && G.cakeSt(k)))).map(k => ({k, n: G.itemName(k), c: G.S.bag[k], p: PRICE[k] || 20}));

  // ---- 摆人：落脚点往前 3 米、偏 1.6 米，找一块能站的地；人朝着落脚点（玩家过来的方向）----
  const TOY = makeToy(THREE), L = ctx.W.lmk || {};
  const base = {lin: L.lundu ? {x: L.lundu.c[0] + 12, z: L.lundu.c[1], yaw: PI / 2} : null};   // 轮渡码头楼中心往东（岸上）12 米：玻璃幕墙外面（9 米还在玻璃墙里，玻璃不挡人检测不出来）
  for (const nm of [['zhou', '钟鼓索道'], ['xu', '胡里山'], ['qin', '鼓浪屿龙头路']]) {const s = ctx.spots.find(o => o.name === nm[1]); if (s) base[nm[0]] = s;}
  const free = (x, z) => {for (let r = 0; r < 14; r += 1) for (let a = 0; a < 12; a++) {const px = x + Math.cos(a / 12 * 2 * PI) * r, pz = z + Math.sin(a / 12 * 2 * PI) * r, g = ctx.ground(px, pz); if (g > -.5 && !(ctx.blocked && ctx.blocked(px, pz, g + .5))) return [px, pz]; if (!r) break;} return [x, z];};
  const tagM = [];
  for (const o of NPC) {
    const b = base[o.id]; if (!b) continue;
    const fy = b.yaw || 0, fx = Math.sin(fy), fz = Math.cos(fy), sx = Math.cos(fy), sz = -Math.sin(fy);
    const host=o.id==='zhou'&&ctx._cable?.stations[0]?.host;
    const [x,z]=host?[host[0],host[2]]:o.id==='lin'?free(b.x,b.z):free(b.x+fx*3+sx*1.6,b.z+fz*3+sz*1.6),y=host?host[1]:ctx.ground(x,z);
    const av = TOY.chibi({shirt: o.shirt, pants: o.pants, hair: o.hair}); av.position.set(x, y, z); av.rotation.y = o.id === 'lin' ? fy : Math.atan2(b.x - x, b.z - z);   // 林阿姨站在售票口外面朝马路；其他人朝着落脚点 av.traverse(m => {if (m.isMesh) m.castShadow = true;}); scene.add(av);
    // 头顶名牌：名字 + 好感心
    const [cv, q] = ctx.cv(384, 112), tex = ctx.ctex(cv, false), sm = new THREE.SpriteMaterial({map: tex, depthTest: true, transparent: true}); sm.userData.toy = true;
    const tag = new THREE.Sprite(sm); tag.scale.set(1.6, .47, 1); tag.position.set(x, y + 1.95, z); scene.add(tag);
    o.draw = () => {q.clearRect(0, 0, 384, 112); q.fillStyle = 'rgba(255,253,245,.92)'; q.beginPath(); q.roundRect ? q.roundRect(6, 6, 372, 100, 22) : q.rect(6, 6, 372, 100); q.fill();
      q.fillStyle = '#3a2a20'; q.textAlign = 'center'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.fillText(o.n + ' · ' + o.role, 192, 48, 350);
      q.font = '30px "Segoe UI Symbol","Microsoft YaHei",sans-serif'; q.fillStyle = '#e0463c'; q.fillText('♥'.repeat(Math.min(MAXF, favor(o.id))) + '♡'.repeat(Math.max(0, MAXF - favor(o.id))), 192, 90); tex.needsUpdate = true;};
    o.draw(); o.x = x; o.z = z; o.y = y; o.av = av; o.tag = tag; tagM.push(tag);
    if (ctx.addObs) ctx.addObs(x, z, .3, 1.6);
    // 落脚点（每日委托「带一份手信给某人」的光柱按这个名字找）：站在人面前 1.6 米
    const lx = x + Math.sin(av.rotation.y) * 1.6, lz = z + Math.cos(av.rotation.y) * 1.6;
    if (!ctx.spots.find(s => s.name === o.spot)) ctx.spots.push({name: o.spot, sub: `${o.role} · 走近按 F 送手信`, x: lx, z: lz, yaw: av.rotation.y + PI});
  }

  // ---- 送礼菜单 ----
  const css = document.createElement('style');
  css.textContent = `#gfMenu{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:25;display:none;width:min(420px,92vw);padding:16px 18px;border-radius:18px;background:var(--card,#fffdf6);color:var(--cink,#33281f);box-shadow:0 14px 40px rgba(30,40,70,.35);font:14px "Microsoft YaHei",sans-serif}
#gfMenu h3{margin:0 0 4px;font-size:18px}#gfMenu .say{margin:0 0 10px;color:#7a5a3a}#gfMenu button{display:flex;justify-content:space-between;width:100%;margin:6px 0;padding:9px 12px;border:0;border-radius:12px;background:#f3ece0;font:14px "Microsoft YaHei",sans-serif;cursor:pointer}
#gfMenu button:hover{background:#ffe6b8}#gfMenu button b{font-weight:700}#gfMenu .ft{margin-top:8px;font-size:12px;color:#8a7a6a}`;
  document.head.appendChild(css);
  const menu = document.createElement('div'); menu.id = 'gfMenu'; document.body.appendChild(menu);
  let menuFor = null, items = [];
  const closeMenu = () => {menu.style.display = 'none'; menuFor = null;};
  function openMenu(o) {
    const L_ = lines(o.key), done = S.day[o.id] === today(), g = giftable();
    items = [];
    let html = `<h3>${o.n} · ${o.role}　<span style="color:#e0463c">${'♥'.repeat(favor(o.id))}${'♡'.repeat(Math.max(0, MAXF - favor(o.id)))}</span></h3>`;
    html += `<p class="say">「${done ? pick(L_ && L_.idle) || '今天已经收过啦，明天再来坐坐。' : pick(L_ && L_.give) || '哎，你来啦！'}」</p>`;
    if (!done) {if (!g.length) html += `<p>背包里没有能送的手信（馅饼、铁观音、牛轧糖、明信片……街边手信店能买）。${o.n}最爱<b>${o.favN}</b>。</p>`;
      else g.forEach(it => {const fav = it.k === o.fav, cash = backOf(it.k), up = (fav ? 2 : 1) * (ctx.playLinks?.dishK(it.k) || 1); items.push(() => give(o, it.k)); html += `<button data-i="${items.length - 1}"><span>${itemPic(it.k,38,it.n)}${items.length}. ${it.n}${fav ? ' ❤ 最爱' : ''}（有 ${it.c}）</span><b>回礼 ¥${cash} · ♥+${up}</b></button>`;});}
    if (o.id === 'qin' && favor('qin') >= MAXF) {items.push(() => {closeMenu(); tour();}); html += `<button data-i="${items.length - 1}"><span>${items.length}. 带我逛鼓浪屿</span><b>领你去没盖的章</b></button>`;}
    if (o.id === 'xu' && favor('xu') >= MAXF) {items.push(() => {closeMenu(); toast('老许讲克虏伯大炮', XU_STORY);}); html += `<button data-i="${items.length - 1}"><span>${items.length}. 再听老许讲讲大炮</span><b></b></button>`;}
    html += `<div class="ft">${favor(o.id) >= MAXF ? '好感满了 · ' + o.perk : `满 ${MAXF} 颗心：${o.perk}`} · 每天收一次 · 按数字键选 · Esc 关</div>`;
    menu.innerHTML = html; menu.style.display = 'block'; menuFor = o;
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    menu.querySelectorAll('button[data-i]').forEach(b => b.addEventListener('click', () => items[+b.dataset.i] && items[+b.dataset.i]()));
  }
  function give(o, k) {
    if (S.day[o.id] === today()) {toast(o.n + '今天收过了', '明天再来'); return false;}
    const dk = ctx.playLinks?.dishK(k) || 1; if (!G.useItem(k)) return false;   // 先看这道菜几星，再从背包里扣
    const fav = k === o.fav, cash = backOf(k), f0 = favor(o.id), up = (fav ? 2 : 1) * dk;
    S.f[o.id] = Math.min(MAXF, f0 + up); S.day[o.id] = today(); save(); o.draw();
    ctx.wallet && ctx.wallet.add(cash, `${o.n}的回礼 · ${G.itemName(k)}`);
    const L_ = lines(o.key); closeMenu();
    toast(`送给${o.n}一份${G.itemName(k)}${fav ? '（最爱！）' : ''}`, `「${pick(L_ && L_.done) || '哎呀，太客气了！'}」 · 回礼 ¥${cash} · 好感 ${'♥'.repeat(S.f[o.id])}`);
    ctx.emit && ctx.emit('gift', {npc: o.id, id: k});
    if (f0 < MAXF && S.f[o.id] >= MAXF) setTimeout(() => {toast(`和${o.n}成了熟人！`, `「${o.perkLine}」 · ${o.perk}`); ctx.emit && ctx.emit('favor_max', o.id); if (o.id === 'xu') setTimeout(() => toast('老许讲克虏伯大炮', XU_STORY), 3200);}, 2600);
    return true;
  }
  // 阿琴：带去鼓浪屿还没盖的章（最近的一个），用任务追踪的「带路」光柱
  function tour() {
    const P = ctx.__P, it = (window.__v2 && window.__v2.guide && window.__v2.guide.items) || [], st = (G.S && G.S.stamps) || {};
    const left = it.filter(o => o.cat === '鼓浪屿' && !st[o.n]);
    if (!left.length) {toast('阿琴：', '鼓浪屿的章你都盖齐啦！厉害！'); return;}
    left.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)); const o = left[0];
    if (ctx.quests && ctx.quests.navTo) ctx.quests.navTo({x: o.x, z: o.z, n: o.n, d: '阿琴带你去 · 还差 ' + left.length + ' 个鼓浪屿的章'});
    toast('阿琴：跟我来！', `先去「${o.n}」· 跟着光柱走 · 鼓浪屿还差 ${left.length} 个章`);
  }
  addEventListener('keydown', e => {
    if (!menuFor) return;
    if (e.code === 'Escape') {closeMenu(); e.stopImmediatePropagation(); return;}
    const m = /^(Digit|Numpad)(\d)$/.exec(e.code); if (m && items[+m[2] - 1]) {items[+m[2] - 1](); e.stopImmediatePropagation(); e.preventDefault();}
  }, true);

  // ---- F 提示 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let cur = null, prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || menuFor || !cur || !(ctx.getMode && ctx.getMode() === 'walk')) return; openMenu(cur); e.stopImmediatePropagation();}, true);
  let tt = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    tt += dt; const P = ctx.__P; cur = null;
    for (const o of NPC) if (o.av) {o.av.position.y = o.y + Math.abs(Math.sin(tt * 2 + o.x)) * .02;   // 站着轻轻晃
      if (o.av.parent !== scene) scene.add(o.av); if (o.tag && o.tag.parent !== scene) scene.add(o.tag);}   // 加载时城市地块会把同一时间加进场景的东西当成自己的、卸地块时一起删掉：被摘掉就挂回去
    if (!P || menuFor || !(ctx.getMode && ctx.getMode() === 'walk')) {show(); if (menuFor && P && Math.hypot(P.x - menuFor.x, P.z - menuFor.z) > 4) closeMenu(); return;}
    let bd = 2.6; for (const o of NPC) {if (!o.av) continue; const d = Math.hypot(P.x - o.x, P.z - o.z); if (d < bd && Math.abs(P.y - o.y) < 2) {bd = d; cur = o;}}
    if (cur) show(S.day[cur.id] === today() ? `和${cur.n}聊两句` : `送手信给${cur.n}`, `${cur.role} · 最爱${cur.favN} · ${'♥'.repeat(favor(cur.id))}${'♡'.repeat(Math.max(0, MAXF - favor(cur.id)))}`); else show();
  });

  // ---- 售票窗口的熟人福利（game.js tkOpen 调）----
  function ticketDeal(o) {
    if (o.key === 'ferry' && favor('lin') >= MAXF && S.free !== today()) return Object.assign({}, o, {one: 0, note: (o.note ? o.note + ' · ' : '') + '林阿姨：今天第一张单程我请！', onBuy: k => {if (k === 'one') {S.free = today(); save();}}});
    if (o.key === 'cable' && favor('zhou') >= MAXF) return Object.assign({}, o, {one: Math.ceil(o.one / 2), round: Math.ceil(o.round / 2), note: (o.note ? o.note + ' · ' : '') + '小周给你打了对折'});
    return o;
  }
  console.log('送手信：熟人 ' + NPC.filter(o => o.av).map(o => o.n).join('、'));
  // 帮熟人做完一件事（contacts.js）：多一颗心
  function warm(id) {const o = NPC.find(q => q.id === id), f0 = favor(id); if (!o || f0 >= MAXF) return; S.f[id] = f0 + 1; save(); o.draw?.(); if (S.f[id] >= MAXF) setTimeout(() => {toast(`和${o.n}成了熟人！`, `「${o.perkLine}」 · ${o.perk}`); ctx.emit && ctx.emit('favor_max', id);}, 3200);}
  return ctx.gifts = {NPC, favor, paid, warm, ticketDeal, give: (id, k) => {const o = NPC.find(q => q.id === id); return o ? give(o, k) : false;}, state: () => JSON.parse(JSON.stringify(S)), open: id => {const o = NPC.find(q => q.id === id); if (o) openMenu(o);}, close: closeMenu};
}
