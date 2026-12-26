// ---------- 宠物用品纸箱（生图建模 · 2026-12-11，总策划：装修接口第②种接法）----------
// 流程：网购「宠物」页签下单 → 扣钱 → 30～60 游戏分钟后纸箱送到「下单时设定的家」，放在进门往里一点的空地上 → 走过去按 F 拆箱 → 调 onUnbox(item)
// 家是哪一套都行：民宿、康莱德、莲坂、国贸上城、湖畔润璟、巴厘香墅、金尚小区（选好的那一户）、帝景苑
// 对外（home_jinshang.js 挂到 ctx.decor 上）：
//   order({kind: 'pet', id, n, price, icon, onUnbox}) → true | 「为什么不行」的提示文字
//   addPetItems([{id, n, price, icon, sub, onUnbox}]) 注册商品（网购「宠物」页签列出来）；petItems() / petShip() / petBoxes()；petSpot(home) 调试用
// 拆箱：onUnbox(item)，item = {...注册时的字段, id, n, price, icon, home, at: {x, z, y}}；同时发 ctx.emit('petUnbox', item)
//   onUnbox 不存档：刷新以后按 id 去 addPetItems 注册的商品里找；两边都找不到就先不拆，纸箱留着
// 存档 xm.petbox = {ship: [{id, n, p, icon, home, due}], box: [{id, n, p, icon, home, t}]}
import {sharedUI} from './mall_act.js?v=1012';

export function makePetParcels(ctx, {clock, toast, emitL}) {
  const T = ctx.THREE, UI = sharedUI(ctx), KEY = 'xm.petbox';
  const ST = (() => {let s = null; try {s = JSON.parse(localStorage.getItem(KEY));} catch (e) {} s = s && typeof s === 'object' ? s : {}; s.ship = s.ship || []; s.box = s.box || []; return s;})();
  const save = () => {try {localStorage.setItem(KEY, JSON.stringify(ST));} catch (e) {}};
  const ITEMS = [], CB = {};
  const homeName = id => {try {const h = ctx.homes && ctx.homes.byId(id); return h ? h.n : id;} catch (e) {return id;}};
  const curHome = () => {try {return ctx.homes ? ctx.homes.state().cur : null;} catch (e) {return null;}};
  const free = (x, z, y) => !(ctx.blocked && ctx.blocked(x, z, y + .05));

  // ---- 每套家：门口（世界坐标）、门外一点（避免放到楼道里）、地面高度、这一点能不能放 ----
  function flatSpot(f, away = 'down') {if (!f || !f.built || !f.built() || !f.findIA) return null; const d = f.findIA('door'); if (!d) return null; const a = f.findIA(away);
    return {y: f.Y, door: f.L2W(d.u, d.v), away: a ? f.L2W(a.u, a.v) : null, ok: (x, z) => f.inside(x, z, f.Y + .1) && free(x, z, f.Y)};}
  const SPOT = {
    lianban: () => flatSpot(ctx.homeLianban && ctx.homeLianban.fl),
    shangcheng: () => flatSpot(ctx.homeShangcheng && ctx.homeShangcheng.fl),
    hupan: () => flatSpot(ctx.homeHupan && ctx.homeHupan.fl),
    taiwan: () => flatSpot(ctx.homeTaiwan && ctx.homeTaiwan.fl && ctx.homeTaiwan.fl[1], 'garage'),
    jinshang: () => {const J = ctx.homeJinshang; if (!J || !J.pick) return null; const k = J.pick(), U = k && J.UNITS[k], f = U && J.fl[U.J]; if (!f || !f.built()) return null;
      const e = U.door.side === 'E', u = e ? U.u0 + U.W : U.u0, vm = (U.door.v[0] + U.door.v[1]) / 2, y = J.Y3;
      return {y, door: J.L2W(u, vm), away: J.L2W(u + (e ? 1.5 : -1.5), vm), ok: (x, z) => {const [lu] = J.W2L(x, z); return lu > U.u0 + .1 && lu < U.u0 + U.W - .1 && f.inside(x, z, y + .1) && free(x, z, y);}};},
    dijing: () => frameSpot('dijing'), conrad: () => frameSpot('conrad'),
    bnb: () => {const G = ctx.homeGrid && ctx.homeGrid.bnb; if (!G) return null; const d = G.at(4, 0);
      const hd = ctx.homes && ctx.homes.byId('bnb').door;   // 门口 2.6 米内按 F 是「进屋睡一觉」（homes.js），纸箱放到 4 米外，人站在纸箱跟前也不会被它抢走 F
      return {y: G.y, door: [d.x, d.z], away: null, rMax: 6.5, avoid: hd ? [hd.x, hd.z, 4] : null, ok: (x, z) => {const c = G.cell(x, z); return G.get(c.c, c.r) === 0;}};}};
  function frameSpot(id) {const F = ctx.homeFrames && ctx.homeFrames[id]; if (!F || !F.door) return null;
    return {y: F.y, door: F.L2W(F.door[0], F.door[1]), away: null, ok: (x, z) => F.inside(...F.W2L(x, z)) && free(x, z, F.y)};}
  // 门口 1～2.5 米内找一块 0.6 米见方的空地，离门 1.5 米最好；别和别的纸箱挤一起；比门口离楼道更远（在屋里那一侧）
  function findSpot(home, taken) {const S = SPOT[home] && SPOT[home](); if (!S) return null; const [dx, dz] = S.door; let best = null, bs = 1e9;
    const dA = S.away ? Math.hypot(dx - S.away[0], dz - S.away[1]) : 0;
    const N = Math.ceil((S.rMax || 3.5) / .25); for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {const x = dx + i * .25, z = dz + j * .25, r = Math.hypot(x - dx, z - dz); if (r < 1 || r > (S.rMax || 3.5)) continue; if (S.avoid && Math.hypot(x - S.avoid[0], z - S.avoid[1]) < S.avoid[2]) continue;
      if (S.away && Math.hypot(x - S.away[0], z - S.away[1]) < dA + .3) continue; if (taken.some(t => Math.hypot(t.x - x, t.z - z) < .75)) continue;
      const sc = Math.abs(r - 1.5); if (sc >= bs) continue;
      if (!S.ok(x, z) || !S.ok(x - .32, z - .32) || !S.ok(x + .32, z - .32) || !S.ok(x - .32, z + .32) || !S.ok(x + .32, z + .32)) continue; best = {x, z, y: S.y, yaw: Math.atan2(dx - x, dz - z)}; bs = sc;}
    return best;}

  // ---- 纸箱模型：牛皮纸箱 + 封箱胶带 + 一张贴纸（画上商品的图标）----
  const M = {};
  const mat = (c, map) => M[c + (map ? map.uuid : '')] || (M[c + (map ? map.uuid : '')] = new T.MeshStandardMaterial({color: c, roughness: .9, map: map || null}));
  const label = icon => {const cv = document.createElement('canvas'); cv.width = cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = '#f6f3ea'; q.fillRect(0, 0, 128, 128);
    q.fillStyle = '#e07b39'; q.fillRect(0, 0, 128, 18); q.font = '72px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#333'; q.fillText(icon || '🐾', 64, 74);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;};
  function boxMesh(b) {const g = new T.Group(), w = .5, h = .36, d = .4, add = (sx, sy, sz, x, y, z, m) => {const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o;};
    add(w, h, d, 0, h / 2, 0, mat('#c89a62')); add(.08, .004, d + .004, 0, h + .002, 0, mat('#d9c79a')); add(.08, h * .4, .004, 0, h * .8, d / 2 + .002, mat('#d9c79a'));
    const lb = new T.Mesh(new T.PlaneGeometry(.17, .17), new T.MeshStandardMaterial({map: label(b.icon), roughness: .8})); lb.position.set(.13, h * .45, d / 2 + .003); g.add(lb);
    g.name = 'petbox_' + b.id; return g;}
  const live = new Map();   // 纸箱 → {g, at}
  function drop(b) {const L = live.get(b); if (!L) return; L.g.parent && L.g.parent.remove(L.g); L.g.traverse(o => {if (o.geometry) o.geometry.dispose();}); live.delete(b);}

  // ---- 下单、注册、拆箱 ----
  function order(o) {if (!o || !o.id || !o.n) return '商品信息不全（要有 id 和 n）'; const p = Math.max(0, Math.round(+o.price || 0)), home = curHome();
    if (!home) return '还没有家：先在「房产」里设一个家，纸箱才知道送哪儿'; if (!SPOT[home]) return `${homeName(home)}收不了快递`;
    if (home === 'jinshang' && !(ctx.homeJinshang && ctx.homeJinshang.pick && ctx.homeJinshang.pick())) return '金尚小区还没选好哪一户：先进屋在主卧床垫那里按 F 选';
    const W = ctx.wallet; if (W && p && !W.spend(p, `宠物用品 · ${o.n}`)) return `钱不够：${o.n}要 ¥${p}`;
    if (typeof o.onUnbox === 'function') CB[o.id] = o.onUnbox;
    ST.ship.push({id: String(o.id), n: String(o.n), p, icon: o.icon || '🐾', home, due: clock() + 30 + Math.floor(Math.random() * 31)}); save(); emitL(); return true;}
  function addPetItems(list) {for (const it of [].concat(list || [])) {if (!it || !it.id) continue; const i = ITEMS.findIndex(q => q.id === it.id); if (i >= 0) ITEMS[i] = it; else ITEMS.push(it);} emitL(); return ITEMS.length;}
  function unbox(b) {const reg = ITEMS.find(q => q.id === b.id) || {}, fn = CB[b.id] || reg.onUnbox, L = live.get(b);
    if (typeof fn !== 'function') {toast('这箱还拆不开', `${b.n} · 宠物店还没开张，纸箱先放着`); return false;}
    const item = {...reg, id: b.id, n: b.n, price: b.p, icon: b.icon, home: b.home, at: L ? {x: L.at.x, z: L.at.z, y: L.at.y} : null}; delete item.onUnbox;
    ST.box = ST.box.filter(x => x !== b); drop(b); save(); emitL(); toast(`拆开了 · ${b.n}`, homeName(b.home));
    try {fn(item);} catch (e) {console.error('宠物用品 onUnbox 出错', e);} try {ctx.emit && ctx.emit('petUnbox', item);} catch (e) {} return true;}

  // ---- 每帧：到货、摆纸箱、按 F ----
  let tShip = 0, tPlace = 0, near = null;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  (ctx.fTake = ctx.fTake || []).push(() => !!near && walkMode());
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = dt || .016;
    if ((tShip -= dt) <= 0 && ST.ship.length) {tShip = 2; const now = clock(), due = ST.ship.filter(x => x.due <= now);
      if (due.length) {ST.ship = ST.ship.filter(x => x.due > now); for (const x of due) ST.box.push({...x, t: now}); save(); emitL();
        const hs = [...new Set(due.map(x => x.home))].map(homeName).join('、'); toast('宠物用品到了', `${due.map(x => x.n).join('、')} · 纸箱放在${hs}进门的地上，回家按 F 拆开`);}}
    if ((tPlace -= dt) <= 0) {tPlace = .5; for (const b of ST.box) if (!live.has(b)) {const taken = [...live.entries()].filter(([q]) => q.home === b.home).map(([, L]) => L.at), at = findSpot(b.home, taken); if (!at) continue;
      const g = boxMesh(b); g.position.set(at.x, at.y, at.z); g.rotation.y = at.yaw; (ctx.scene || ctx.world).add(g); live.set(b, {g, at});}
      for (const b of [...live.keys()]) if (!ST.box.includes(b)) drop(b);}
    const P = ctx.__P; let n = null, nd = 1.15; if (P && walkMode() && !UI.busy()) for (const [b, L] of live) {const r = Math.hypot(P.x - L.at.x, P.z - L.at.z); if (r < nd && Math.abs(P.y - L.at.y) < 1.3) {n = b; nd = r;}}
    if (n !== near) {near = n; UI.prompt('petbox', n ? '按 F · 拆开纸箱' : '', n ? `${n.icon || ''} ${n.n}` : '');}});
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !near || !walkMode() || UI.busy()) return; e.stopImmediatePropagation(); e.preventDefault(); const b = near; near = null; UI.prompt('petbox', ''); unbox(b);}, true);

  return {order, addPetItems, items: () => ITEMS.slice(), ship: () => ST.ship.slice(), boxes: () => ST.box.slice(), spot: home => findSpot(home, []), homeName, curHome, unbox};
}
