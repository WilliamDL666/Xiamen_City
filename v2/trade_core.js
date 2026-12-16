// ---------- 交易行纯规则（地编 2026-12-17，任务书_1217_新闻和交易行.md 第一批）----------
// 不碰页面、不碰 three，node 里能直接跑：tools/v2/check_trade.mjs 回归，数值照 tools/v2/sim_trade.mjs。
// 价格 = 基准价 × 地点系数 × 每日波动 × 行情消息 × 你自己的影响；买价 ×1.02，卖价 ×0.96。
//   地点、波动、消息合起来封顶 0.5～1.8 倍；你自己的影响每件 ±2%，最多 ±25%，每个游戏日恢复一半。
//   每日波动、行情消息只由「存档号 + 日期」算出来，不存档，读档重来还是同一个价。
// 货舱两处：cart 小推车（跟着人，8 格）、car 车上（按车型）；另有 store 各点寄存、drop 落在半路的货。
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = (v, d = 0) => typeof v === 'number' && Number.isFinite(v) ? v : d;
// 32 位散列 → 0～1
function h01(...a) {let h = 2166136261; for (const v of a) {h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;} h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h ^= h >>> 16; return (h >>> 0) / 4294967296;}

export const HOLDS = ['cart', 'car'], TRIP_N = 4;   // TRIP_N：卖满几件算跑了一趟
export function carSlots(c) {   // 车型（garage.js 的 CAT 一项）→ 几格
  if (!c) return 16;
  if (c.bike || c.moto) return 10;
  const id = String(c.id || ''), n = String(c.n || '');
  if (/van|truck|lorry/.test(id) || /货车|卡车|面包车/.test(n)) return 36;
  if (/suv|pickup|offroad|benz_g/.test(id) || /SUV|皮卡|越野|G 级/.test(n)) return 24;
  return 16;
}
export function blankState(seed) {return {v: 1, seed: seed | 0, push: {}, stock: {}, cart: [], car: [], carPos: null, cartPos: null, drop: null, store: {}, seen: {}, paid: {}, fish: {d: -1, n: {}}, tut: 0, stat: {trips: 0, profit: 0}, batch: {id: 0, at: null, open: false}, trip: {}};}

export function makeTradeCore(DATA, raw, seed = 1) {
  const R = DATA.rule, PL = DATA.places, GD = DATA.goods, pi = new Map(PL.map((p, i) => [p.id, i])), gi = new Map(GD.map((g, i) => [g.id, i]));
  for (const p of PL) pi.set(p.s, pi.get(p.id)); for (const g of GD) gi.set(g.n, gi.get(g.id));   // 中文名也认
  const place = p => PL[pi.get(p)], good = g => GD[gi.get(g)];

  // ---- 坏存档修复：认不出来的丢掉，数不对的归到合法范围 ----
  function fix(s) {
    const o = blankState(seed); if (!s || typeof s !== 'object' || Array.isArray(s)) return o;
    if (Number.isInteger(s.seed) && s.seed) o.seed = s.seed;
    const lots = (L, max) => {const out = []; let used = 0; for (const l of Array.isArray(L) ? L : []) {const g = l && good(l.g); if (!g) continue;
      const n = Math.min(Math.floor(fin(l.n)), Math.floor((max - used) / g.s)); if (n < 1) continue; used += n * g.s;
      out.push({g: g.id, n, c: clamp(fin(l.c), 0, g.p * 3), t: Math.max(0, fin(l.t)), at: place(l.at) ? place(l.at).id : null, b: Math.max(0, Math.floor(fin(l.b)))});} return out;};
    const pos = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) ? {x: p.x, z: p.z} : null;
    o.cart = lots(s.cart, R.walk); o.car = lots(s.car, 36); o.carPos = pos(s.carPos); o.cartPos = pos(s.cartPos);
    if (s.drop && pos(s.drop)) {const l = lots(s.drop.lots, 44); if (l.length) o.drop = {...pos(s.drop), lots: l};}
    for (const p of PL) {const q = s.store && s.store[p.id]; if (q && typeof q === 'object') {const l = lots(q.lots, R.storeMax); if (l.length || fin(q.owe) > 0) o.store[p.id] = {lots: l, d: Math.max(0, Math.floor(fin(q.d))), owe: clamp(Math.floor(fin(q.owe)), 0, 9999)};}
      if (s.seen && Number.isInteger(s.seen[p.id])) o.seen[p.id] = s.seen[p.id];
      for (const g of GD) {const k = p.id + '.' + g.id, a = s.push && s.push[k], b = s.stock && s.stock[k];
        if (a && Number.isFinite(a.v) && Number.isInteger(a.d)) o.push[k] = {v: clamp(a.v, -R.clamp, R.clamp), d: a.d, y: clamp(fin(a.y), -R.clamp, R.clamp)};
        if (b && Number.isInteger(b.d) && b.n > 0) o.stock[k] = {d: b.d, n: clamp(Math.floor(fin(b.n)), 0, R.stock)};}}
    if (s.paid && typeof s.paid === 'object') for (const k in s.paid) if (fin(s.paid[k], -1) >= 0) o.paid[k] = s.paid[k];
    if (s.fish && Number.isInteger(s.fish.d) && s.fish.n && typeof s.fish.n === 'object') {o.fish.d = s.fish.d; for (const k in s.fish.n) o.fish.n[k] = clamp(Math.floor(fin(s.fish.n[k])), 0, 999);}
    o.tut = clamp(Math.floor(fin(s.tut)), 0, 4); if (s.stat) {o.stat.trips = Math.max(0, Math.floor(fin(s.stat.trips))); o.stat.profit = Math.round(fin(s.stat.profit));}
    if (s.batch && Number.isInteger(s.batch.id) && s.batch.id > 0) o.batch = {id: s.batch.id, at: place(s.batch.at) ? place(s.batch.at).id : null, open: !!s.batch.open};
    if (s.trip && typeof s.trip === 'object') for (const k in s.trip) {const q = s.trip[k]; if (!q || typeof q !== 'object') continue; const to = {}; for (const p of PL) {const e = q.to && q.to[p.id]; if (e && fin(e.n) >= 1) to[p.id] = {n: Math.floor(fin(e.n)), profit: fin(e.profit)};} o.trip[k] = {done: !!q.done, to};}
    return o;
  }
  const S = fix(raw);

  // ---- 每日波动：惯性 0.6 的随机游走，写成前 14 天的加权和，任意一天都能直接算 ----
  const bell = (g, p, d) => (h01(S.seed, 11, g, p, d) + h01(S.seed, 12, g, p, d) + h01(S.seed, 13, g, p, d) - 1.5) / 1.5;
  const noise = (g, p, d) => {let s = 0, k = 1; for (let i = 0; i < 14; i++) {s += k * bell(g, p, d - i); k *= R.keep;} return s * R.noise;};
  // ---- 行情消息：每天六成机会来一条，管 1～2 天；六成只影响一个地方 ----
  const evCache = new Map(); let extra = () => [];   // 第二批早报：setNews 换掉 / 追加
  function eventAt(d) {if (evCache.has(d)) return evCache.get(d); let e = null;
    if (d >= 0 && h01(S.seed, 21, d) < R.eventChance) {const up = h01(S.seed, 25, d) < .6, g = Math.floor(h01(S.seed, 22, d) * GD.length), p = h01(S.seed, 23, d) < R.eventLocal ? Math.floor(h01(S.seed, 24, d) * PL.length) : -1,
      T = DATA.events[(up ? 'up' : 'down') + (p < 0 ? 'All' : '')]; e = {g, p, k: up ? R.up : R.down, from: d, to: d + Math.floor(h01(S.seed, 26, d) * 2)}; e.text = T[Math.floor(h01(S.seed, 27, d) * T.length)].replace('{p}', p < 0 ? '' : PL[p].s).replace('{g}', GD[g].n);}
    if (evCache.size > 200) evCache.clear(); evCache.set(d, e); return e;}
  const news = d => {const a = [eventAt(d), eventAt(d - 1)].filter(e => e && e.to >= d); for (const e of extra(d) || []) {const g = gi.get(e.g); if (g !== undefined) a.push({...e, g, p: e.p == null ? -1 : pi.get(e.p) ?? -1});} return a;};
  const newsK = (g, p, d) => {let k = 1; for (const e of news(d)) if (e.g === g && (e.p < 0 || e.p === p)) k *= e.k; return k;};

  // ---- 你自己的影响：每过一天减半 ----
  const pushOf = (g, p, d) => {const r = S.push[PL[p].id + '.' + GD[g].id]; if (!r) return 0; if (d < r.d) return d === r.d - 1 ? r.y || 0 : 0; return r.v * Math.pow(1 - R.recover, d - r.d);};
  function addPush(g, p, d, dv) {const k = PL[p].id + '.' + GD[g].id, cur = pushOf(g, p, d), r = S.push[k], y = r && r.d === d ? r.y : pushOf(g, p, d - 1); S.push[k] = {v: clamp(cur + dv, -R.clamp, R.clamp), d, y};}
  const raw_ = (g, p, d) => clamp((1 + (GD[g].k[p] - 1) * R.spread) * (1 + noise(g, p, d)) * newsK(g, p, d), R.lo, R.hi) * GD[g].p;
  const mid = (g, p, d, dp = 0) => raw_(g, p, d) * (1 + clamp(pushOf(g, p, d) + dp, -R.clamp, R.clamp));

  const day = m => Math.floor(m / 1440);
  const left = (p, g, d) => {const r = S.stock[place(p).id + '.' + good(g).id]; return R.stock - (r && r.d === d ? r.n : 0);};
  const rotK = (l, now) => {const g = good(l.g); if (!g.rot) return 1; return Math.max(0, 1 - R.rot * Math.max(0, Math.floor((now - l.t) / 1440)));};   // 买来满一天开始掉，每天 25%
  // 囤货费：一批货放满 3 天以后，每格每天 2 元，卖的时候从货款里扣，扣到 0 为止
  const heldDays = (l, now) => Math.max(0, Math.floor((now - l.t) / 1440)), holdOf = (l, now) => Math.max(0, heldDays(l, now) - R.holdFree) * R.holdFee * good(l.g).s;
  const usedOf = L => L.reduce((s, l) => s + l.n * good(l.g).s, 0);
  const countOf = (L, g) => L.reduce((s, l) => s + (l.g === good(g).id ? l.n : 0), 0);
  const hold = k => k === 'cart' || k === 'car' ? S[k] : (S.store[k] = S.store[k] || {lots: [], d: 0, owe: 0}).lots;
  // 同一种货：会坏的按「同一小时进的」并一堆，不会坏的按「同一天进的」并（囤货费要看放了几天），成本取平均
  function put(L, lot) {const g = good(lot.g), same = L.find(l => l.g === lot.g && l.at === lot.at && (l.b || 0) === (lot.b || 0) && Math.floor(l.t / (g.rot ? 60 : 1440)) === Math.floor(lot.t / (g.rot ? 60 : 1440)));
    if (same) {same.c = (same.c * same.n + lot.c * lot.n) / (same.n + lot.n); same.n += lot.n; same.t = Math.min(same.t, lot.t);} else L.push({...lot});}
  // 取 n 件：先取最旧的
  function take(L, g, n) {const id = good(g).id, out = []; const a = L.filter(l => l.g === id).sort((x, y) => x.t - y.t); for (const l of a) {if (n <= 0) break; const m = Math.min(n, l.n); out.push({...l, n: m}); l.n -= m; n -= m;} for (let i = L.length - 1; i >= 0; i--) if (L[i].n <= 0) L.splice(i, 1); return out;}

  // ---- 报价：n 件一件一件算，买一件涨 2%、卖一件跌 2% ----
  function quote(p, g, n, side, now, lots) {
    const P = pi.get(p), G = gi.get(g), d = day(now); let s = 0, k = 0, fee = 0, days = 0;
    if (side === 'buy') {for (; k < n; k++) s += mid(G, P, d, R.impact * k) * R.buy; return {n, total: Math.ceil(s - 1e-9), raw: s};}
    const L = lots || [{g: GD[G].id, n, t: now}]; for (const l of L) for (let i = 0, h = holdOf(l, now); i < l.n && k < n; i++, k++) {s += mid(G, P, d, -R.impact * k) * R.sell * rotK(l, now); fee += h; days = Math.max(days, heldDays(l, now));}
    fee = Math.min(fee, Math.floor(s + 1e-9)); s -= fee; return {n: k, total: Math.floor(s + 1e-9), raw: s, fee, days};
  }
  const unit = (p, g, side, now) => mid(gi.get(g), pi.get(p), day(now)) * (side === 'buy' ? R.buy : R.sell);
  // 相对「平时」（基准价 × 地点系数）涨跌多少
  const change = (p, g, d) => {const P = pi.get(p), G = gi.get(g); return mid(G, P, d) / (GD[G].p * clamp(1 + (GD[G].k[P] - 1) * R.spread, R.lo, R.hi)) - 1;};

  // ---- 买 / 卖：钱包由外面给 {money, spend(n, 说明), add(n, 说明)}；cap = 这一处能装几格，total = 两处加起来最多几格 ----
  function buy({p, g, n, to, cap, total = cap, now, wallet}) {
    const P = place(p), G = good(g), d = day(now); n = Math.floor(n); if (!P || !G || !(n >= 1) || !HOLDS.includes(to)) return {ok: false, why: 'bad', msg: '没有这样货'};
    const l = left(p, g, d); if (l <= 0) return {ok: false, why: 'stock', msg: `${G.n}今天只有 ${R.stock} ${G.u}，已经拿完了`}; if (n > l) return {ok: false, why: 'stock', msg: `今天只剩 ${l} ${G.u}`};
    if (usedOf(S[to]) + n * G.s > cap || usedOf(S.cart) + usedOf(S.car) + n * G.s > total) return {ok: false, why: 'cap', msg: '装不下了，先卖掉或寄存一些'};
    const q = quote(p, g, n, 'buy', now); if (!(wallet.money >= q.total) || !wallet.spend(q.total, `${P.n} · 进货 ${G.n} ×${n}`)) return {ok: false, why: 'money', msg: `钱不够：要 ¥${q.total}`};
    put(S[to], {g: G.id, n, c: q.total / n, t: now, at: P.id, b: batchAt(P.id)}); addPush(gi.get(g), pi.get(p), d, R.impact * n);
    const k = P.id + '.' + G.id; S.stock[k] = {d, n: R.stock - l + n}; return {ok: true, total: q.total, n};
  }
  // ---- 一趟货（trade_trip）：在同一个点连着进的算一批，到别处开卖以后再进就是新的一批 ----
  function batchAt(at) {const b = S.batch; if (!b.open || b.at !== at) S.batch = {id: b.id + 1, at, open: true}; return S.batch.id;}
  const tripKey = l => (l.b || 0) + '.' + l.at;
  // 卖出一笔后记账：同一批货在同一个别的点累计卖满 4 件，报一次；这批以后不再报
  function tally(P, lots, raw, total) {
    const out = []; let n = 0, got = 0;
    lots.forEach((l, i) => {n += l.n; const sum = i === lots.length - 1 ? total : raw(n), rev = sum - got; got = sum; if (!l.at || l.at === P.id) return;
      if ((l.b || 0) === S.batch.id) S.batch.open = false; const t = S.trip[tripKey(l)] = S.trip[tripKey(l)] || {done: false, to: {}}; if (t.done) return;
      const e = t.to[P.id] = t.to[P.id] || {n: 0, profit: 0}; e.n += l.n; e.profit += rev - l.c * l.n; if (!out.some(o => o.t === t)) out.push({t, e, from: l.at});});
    const trips = out.filter(o => o.e.n >= TRIP_N).map(o => {o.t.done = true; o.t.to = {}; return {from: o.from, to: P.id, n: o.e.n, profit: Math.round(o.e.profit)};});
    const live = new Set(); for (const L of [S.cart, S.car, S.drop ? S.drop.lots : [], ...Object.values(S.store).map(q => q.lots)]) for (const l of L) live.add(tripKey(l));
    const cur = S.batch.id + '.' + S.batch.at; for (const k in S.trip) if (!live.has(k) && !(S.batch.open && k === cur)) delete S.trip[k]; return trips;}
  // from 可以是一处，也可以是几处（[cart, car]，按顺序先出前面的）
  const froms = f => Array.isArray(f) ? f : [f];
  function peek(g, n, from) {const id = good(g).id, out = []; for (const h of froms(from)) for (const l of hold(h).filter(l => l.g === id).sort((x, y) => x.t - y.t)) {if (n <= 0) return out; const m = Math.min(n, l.n); out.push({...l, n: m}); n -= m;} return out;}
  function sell({p, g, n, from, now, wallet}) {
    const P = place(p), G = good(g), d = day(now); n = Math.floor(n); if (!P || !G || !(n >= 1)) return {ok: false, why: 'bad', msg: '没有这样货'};
    const lots = peek(g, n, from); if (lots.reduce((s, l) => s + l.n, 0) < n) return {ok: false, why: 'none', msg: `手里没有这么多${G.n}`};
    const q = quote(p, g, n, 'sell', now, lots), cost = lots.reduce((s, l) => s + l.c * l.n, 0); let k = n; for (const h of froms(from)) k -= take(hold(h), g, Math.min(k, countOf(hold(h), g))).reduce((s, l) => s + l.n, 0);
    const trips = tally(P, lots, m => quote(p, g, m, 'sell', now, lots).raw, q.total); wallet.add(q.total, `${P.n} · 出货 ${G.n} ×${n}${q.fee ? `（扣囤货费 ¥${q.fee}）` : ''}`); addPush(gi.get(g), pi.get(p), d, -R.impact * n); const gain = Math.round(q.total - cost); S.stat.profit += gain;
    return {ok: true, total: q.total, n, gain, cost, hold: q.fee, away: lots.some(l => l.at && l.at !== P.id), trips};
  }
  // 头一单（八市 4 包干货 → 鼓浪屿）：船票免掉，陈老板补到「本钱 + 55」，卖得比这还好就不补
  const firstJobPay = (total, cost) => Math.max(0, Math.ceil(cost + 55 - total));
  // ---- 搬货：小推车 ⇄ 车上 ⇄ 寄存 ----
  function move({g, n, from, to, cap}) {const G = good(g); n = Math.floor(n); if (!G || !(n >= 1) || from === to) return {ok: false, msg: '搬不了'};
    const A = hold(from), B = hold(to); n = Math.min(n, countOf(A, g), Math.floor((cap - usedOf(B)) / G.s)); if (n < 1) return {ok: false, why: 'cap', msg: '那边装不下了'}; for (const l of take(A, g, n)) put(B, l); return {ok: true, n};}
  // 寄存费：超过 8 格的，每格每天 1 元；按天累计，取货或卖货时一起结
  function storeOwe(p, now) {const id = place(p).id, q = S.store[id]; if (!q) return 0; const d = day(now), u = usedOf(q.lots); if (d > q.d) q.owe = Math.min(9999, q.owe + Math.max(0, u - R.storeFree) * R.storeFee * (d - q.d)); q.d = d; return q.owe;}
  function stash({p, g, n, from, now}) {storeOwe(p, now); const id = place(p).id; hold(id); S.store[id].d = day(now); return move({g, n, from, to: id, cap: R.storeMax});}
  function unstash({p, g, n, to, cap, total = cap, now, wallet}) {const id = place(p).id, o = storeOwe(p, now), G = good(g), room = Math.floor((total - usedOf(S.cart) - usedOf(S.car)) / G.s); n = Math.min(n, room); if (n < 1) return {ok: false, why: 'cap', msg: '装不下了，先卖掉一些'};
    if (o > 0) {if (!(wallet.money >= o) || !wallet.spend(o, `${place(p).n} · 寄存费`)) return {ok: false, why: 'money', msg: `要先付寄存费 ¥${o}。钱不够可以直接卖寄存的货，从货款里扣`}; S.store[id].owe = 0;}
    const r = move({g, n, from: id, to, cap}); if (!S.store[id].lots.length && !S.store[id].owe) delete S.store[id]; return {...r, fee: o};}
  function sellStored({p, g, n, now, wallet}) {const id = place(p).id, o = storeOwe(p, now); let fee = 0; const r = sell({p, g, n, from: id, now, wallet: {add(v, t) {fee = Math.min(o, v); wallet.add(v - fee, t + (fee ? `（扣寄存费 ¥${fee}）` : ''));}}});
    if (r.ok) {S.store[id].owe = o - fee; r.fee = fee; r.total -= fee; if (!S.store[id].lots.length && !S.store[id].owe) delete S.store[id];} return r;}

  // ---- 带货传送：x, z 离「上一刻所在」超过 60 米就拦；坐公交、地铁、轮渡上下车放宽到 400 米 ----
  const loaded = () => S.cart.length > 0 || S.car.length > 0;
  const blocks = (from, x, z, transit = false) => loaded() && !!from && Math.hypot(x - from.x, z - from.z) > (transit ? 400 : 60);
  // 兜底：有的玩法直接改人的坐标，拦不到。货不跟着走，留在原地等人回来取
  function leaveBehind(which, at) {const lots = []; for (const k of which) {lots.push(...S[k]); S[k] = [];} if (!lots.length) return false; if (S.drop) for (const l of S.drop.lots) put(lots, l); S.drop = {x: at.x, z: at.z, lots}; return true;}
  function pickUp(to, cap, total = cap) {if (!S.drop) return 0; let n = 0; for (const l of S.drop.lots) {const G = good(l.g), m = Math.min(l.n, Math.floor((cap - usedOf(S[to])) / G.s), Math.floor((total - usedOf(S.cart) - usedOf(S.car)) / G.s)); if (m > 0) {put(S[to], {...l, n: m}); l.n -= m; n += m;}} S.drop.lots = S.drop.lots.filter(l => l.n > 0); if (!S.drop.lots.length) S.drop = null; return n;}

  // ---- 影响全城：只看波动、消息和你的影响，不看地点差价；0.8～1.25 ----
  function factor(g, now, p) {const G = gi.get(g); if (G === undefined) return 1; const d = day(now), one = P => (1 + noise(G, P, d)) * newsK(G, P, d) * (1 + pushOf(G, P, d)); const P = p == null ? undefined : pi.get(p);
    const v = P !== undefined ? one(P) : PL.reduce((s, _, i) => s + one(i), 0) / PL.length; return clamp(fin(v, 1), .8, 1.25);}
  // 钓鱼卖鱼：行情按一半算；同一种鱼当天每卖一条再跌 8%。fishBase：整体打个折，把钓鱼压到每分钟 15～20 元（原来 60～115）
  const fishK = (id, now) => {const d = day(now), n = S.fish.d === d ? S.fish.n[id] || 0 : 0; return R.fishBase * (1 + (factor('xianyu', now) - 1) / 2) * Math.pow(.92, n);};
  const fishSold = (id, now) => {const d = day(now); if (S.fish.d !== d) S.fish = {d, n: {}}; S.fish.n[id] = (S.fish.n[id] || 0) + 1;};

  // 带 n 件从这里到别处，按昨天的行情估一估
  function estimate(p, g, n, to, now) {const q = quote(p, g, n, 'buy', now), P = pi.get(to), G = gi.get(g), d = day(now) - 1; let s = 0; for (let k = 0; k < n; k++) s += mid(G, P, d, -R.impact * k) * R.sell; return Math.round(s - q.raw);}
  const history = (p, g, now, n = 7) => {const P = pi.get(p), G = gi.get(g), d = day(now); return Array.from({length: n}, (_, i) => {const q = d - n + 1 + i; return {d: q, v: mid(G, P, q)};});};
  function why(p, g, now) {const P = pi.get(p), G = gi.get(g), d = day(now), out = news(d).filter(e => e.g === G && (e.p < 0 || e.p === P)).map(e => e.text), u = pushOf(G, P, d); if (u > .03) out.push('你最近在这里买得多，掌柜把价抬上去了'); else if (u < -.03) out.push('你最近在这里卖得多，价被压下来了'); if (!out.length) {const n = noise(G, P, d); out.push(n > .03 ? '买的人多一点，价稍微高些' : n < -.03 ? '货比较足，价稍微低些' : '和平时差不多');} return out;}

  return {S, DATA, R, PL, GD, place, good, day, noise: (g, p, d) => noise(gi.get(g), pi.get(p), d), news, setNews: f => {extra = f;}, price: (p, g, d) => mid(gi.get(g), pi.get(p), d), unit, quote, change, left, rotK, heldDays, holdOf, usedOf, countOf, hold, put, peek, firstJobPay, buy, sell, move, stash, unstash, sellStored, storeOwe, loaded, blocks, leaveBehind, pickUp, factor, fishK, fishSold, estimate, history, why, push: (p, g, d) => pushOf(gi.get(g), pi.get(p), d), fix};
}
