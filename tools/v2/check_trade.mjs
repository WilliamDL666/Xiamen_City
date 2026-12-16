// 交易行规则回归（地编 12-17）：node tools/v2/check_trade.mjs
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {makeTradeCore, carSlots, blankState} from '../../v2/trade_core.js';
const root = new URL('../../', import.meta.url), DATA = JSON.parse(fs.readFileSync(new URL('v2/data/content/trade.json', root), 'utf8'));
const ID = DATA.places.map(p => p.id), G = DATA.goods.map(g => g.id); let pass = 0;
const test = (n, f) => {f(); pass++; console.log('  通过  ' + n);};
const purse = m => ({money: m, log: [], spend(n, t) {if (n < 0 || this.money < n) return false; this.money -= n; this.log.push([-n, t]); return true;}, add(n, t) {assert(n >= 0); this.money += n; this.log.push([n, t]);}});
const near = (a, b, e = 1e-9) => assert(Math.abs(a - b) <= e, `${a} ≠ ${b}`), T = d => d * 1440 + 600;

test('数值和 sim_trade.mjs 一致', () => {
  const src = fs.readFileSync(new URL('tools/v2/sim_trade.mjs', root), 'utf8');
  for (const g of DATA.goods) {const m = new RegExp(g.n + ':\\[(\\d+),\\[([^\\]]+)\\],(\\d)\\]').exec(src); assert(m, g.n); assert.equal(+m[1], g.p); assert.deepEqual(m[2].split(',').map(Number), g.k); assert.equal(+m[3], g.s);}
  for (const [k, v] of [['BUY=', DATA.rule.buy], ['SELL=', DATA.rule.sell], ['CLAMP=', DATA.rule.clamp]]) assert.equal(+new RegExp(k + '([.\\d]+)').exec(src)[1], v);
  for (const [k, v] of [['IMP', DATA.rule.impact], ['REC', DATA.rule.recover], ['SP', DATA.rule.spread], ['STOCK', DATA.rule.stock]]) assert.equal(+new RegExp('process\\.env\\.' + k + '\\|\\|([.\\d]+)').exec(src)[1], v);
});
test('同一存档同一天价格一样，读档不变，换存档不一样', () => {
  const a = makeTradeCore(DATA, blankState(77)), b = makeTradeCore(DATA, JSON.parse(JSON.stringify(a.S))), c = makeTradeCore(DATA, blankState(78)); let diff = 0;
  for (let d = 20; d >= 0; d--) for (const p of ID) for (const g of G) {near(a.price(p, g, d), b.price(p, g, d)); if (Math.abs(a.price(p, g, d) - c.price(p, g, d)) > .01) diff++;}
  assert(diff > 900);
});
test('价格封顶 0.5～1.8 倍，波动和行情量级对', () => {
  const a = makeTradeCore(DATA, blankState(5)); let mx = 0, s = 0, n = 0, ev = 0;
  for (let d = 0; d < 400; d++) {if (a.news(d).length) ev++; for (const p of ID) for (const g of DATA.goods) {const v = a.price(p, g.id, d) / g.p; assert(v >= .5 && v <= 1.8); const z = a.noise(p, g.id, d); mx = Math.max(mx, Math.abs(z)); s += z * z; n++;}}
  assert(mx < .25, '波动太大 ' + mx); assert(Math.sqrt(s / n) > .03); assert(ev > 220 && ev < 380);
});
test('买一件涨 2%，卖一件跌 2%，每天恢复一半，最多 ±25%', () => {
  const a = makeTradeCore(DATA, blankState(9)), w = purse(1e6);
  assert(a.buy({p: 'sm', g: 'niuzhatang', n: 5, to: 'car', cap: 36, now: T(3), wallet: w}).ok); near(a.push('sm', 'niuzhatang', 3), .1); near(a.push('sm', 'niuzhatang', 4), .05); near(a.push('sm', 'niuzhatang', 6), .0125);
  a.S.car = [{g: 'niuzhatang', n: 36, c: 30, t: 0, at: 'sm'}]; a.sell({p: 'airport', g: 'niuzhatang', n: 36, from: 'car', now: T(3), wallet: w}); near(a.push('airport', 'niuzhatang', 3), -.25); near(a.push('airport', 'niuzhatang', 2), 0);
});
test('原地买了马上卖一定亏', () => {
  for (let seed = 1; seed < 30; seed++) for (const p of ID) for (const g of G) {const a = makeTradeCore(DATA, blankState(seed)), w = purse(10000), n = 4; a.buy({p, g, n, to: 'car', cap: 36, now: T(8), wallet: w}); a.sell({p, g, n, from: 'car', now: T(8), wallet: w}); assert(w.money < 10000);}
});
test('每天每种货最多买 8 件，第二天恢复', () => {
  const a = makeTradeCore(DATA, blankState(9)), w = purse(1e6), o = {p: 'bashi', g: 'xianyu', to: 'car', cap: 36, wallet: w};
  assert(a.buy({...o, n: 6, now: T(1)}).ok); assert.equal(a.buy({...o, n: 3, now: T(1)}).why, 'stock'); assert(a.buy({...o, n: 2, now: T(1)}).ok); assert.equal(a.buy({...o, n: 1, now: T(1)}).why, 'stock'); assert.equal(a.left('bashi', 'xianyu', 2), 8); assert(a.buy({...o, n: 8, now: T(2)}).ok);
});
test('钱不够买不成，钱不会变负，货也不会多', () => {
  const a = makeTradeCore(DATA, blankState(9)), w = purse(50); assert.equal(a.buy({p: 'bashi', g: 'heijiao', n: 1, to: 'cart', cap: 8, now: T(1), wallet: w}).why, 'money'); assert.equal(w.money, 50); assert.equal(a.S.cart.length, 0); assert.equal(a.left('bashi', 'heijiao', 1), 8); near(a.push('bashi', 'heijiao', 1), 0);
  for (const n of [0, -3, NaN, 1.2e9]) assert(!a.buy({p: 'bashi', g: 'shuiguo', n, to: 'cart', cap: 8, now: T(1), wallet: w}).ok); assert(!a.sell({p: 'bashi', g: 'shuiguo', n: 1, from: 'cart', now: T(1), wallet: w}).ok); assert.equal(w.money, 50);
});
test('货舱格数：步行 8，两处合起来不超过车的格数', () => {
  const a = makeTradeCore(DATA, blankState(9)), w = purse(1e6), o = {p: 'sm', now: T(1), wallet: w};
  assert(a.buy({...o, g: 'shuma', n: 4, to: 'cart', cap: 8, total: 16}).ok); assert.equal(a.buy({...o, g: 'niuzhatang', n: 1, to: 'cart', cap: 8, total: 16}).why, 'cap'); assert(a.buy({...o, g: 'niuzhatang', n: 8, to: 'car', cap: 16, total: 16}).ok); assert.equal(a.buy({...o, g: 'chaowan', n: 1, to: 'car', cap: 16, total: 16}).why, 'cap');
  assert.deepEqual([{id: 'mint', n: '薄荷小圆车'}, {id: 'van', n: '厢式货车'}, {id: 'pickup', n: '皮卡'}, {id: 'bigsuv', n: '中大型 SUV'}, {id: 'offroad', n: '硬派越野'}, {id: 'moto_sport', moto: true}, {id: 'bike', bike: true}].map(carSlots), [16, 36, 24, 24, 24, 10, 10]);
});
test('鲜鱼、水果满一天后每天掉 25%，别的不变', () => {
  const a = makeTradeCore(DATA, blankState(9)), k = h => a.rotK({g: 'xianyu', t: 600}, 600 + h * 60); near(k(23), 1); near(k(24), .75); near(k(49), .5); near(k(99), 0); near(k(400), 0); near(a.rotK({g: 'heijiao', t: 0}, 1e6), 1);
});
test('寄存：8 格免费，多的每格每天 1 元；没钱也能从货款里扣', () => {
  const a = makeTradeCore(DATA, blankState(9)), w = purse(0); a.S.car = [{g: 'tieguanyin', n: 12, c: 50, t: T(1), at: 'zengcuoan'}];
  assert(a.stash({p: 'airport', g: 'tieguanyin', n: 12, from: 'car', now: T(1)}).ok); assert.equal(a.S.car.length, 0); assert.equal(a.storeOwe('airport', T(1)), 0); assert.equal(a.storeOwe('airport', T(4)), 12); assert.equal(a.storeOwe('airport', T(4)), 12);
  assert.equal(a.unstash({p: 'airport', g: 'tieguanyin', n: 2, to: 'cart', cap: 8, now: T(4), wallet: w}).why, 'money'); const r = a.sellStored({p: 'airport', g: 'tieguanyin', n: 2, now: T(4), wallet: w}); assert(r.ok && r.fee === 12 && w.money === r.total); assert(a.unstash({p: 'airport', g: 'tieguanyin', n: 8, to: 'cart', cap: 8, now: T(4), wallet: w}).ok); assert.equal(a.S.store.airport.lots[0].n, 2);
});
test('带货传送拦得住；走路、上下船不误拦；空手随便去', () => {
  const a = makeTradeCore(DATA, blankState(9)), at = {x: 0, z: 0}; assert(!a.blocks(at, 5000, 0)); a.S.cart = [{g: 'shuiguo', n: 1, c: 20, t: 0, at: 'bashi'}]; assert(a.blocks(at, 5000, 0)); assert(a.blocks(at, 61, 0)); assert(!a.blocks(at, 20, 0)); assert(!a.blocks(at, 150, 0, true)); assert(a.blocks(at, 900, 0, true)); a.S.cart = []; a.S.car = [{g: 'shuma', n: 1, c: 100, t: 0, at: 'sm'}]; assert(a.blocks(at, 5000, 0));
  assert(a.leaveBehind(['car'], {x: 3, z: 4})); assert.equal(a.S.car.length, 0); assert.equal(a.S.drop.lots[0].n, 1); assert(!a.loaded()); assert.equal(a.pickUp('cart', 8), 1); assert.equal(a.S.drop, null);
});
test('坏存档能修好', () => {
  for (const bad of [null, 3, 'x', [], {}, {cart: 'no', push: {a: 1}}, {seed: 4, cart: [{g: '金条', n: 5}, {g: 'xianyu', n: 1e9, c: -4, t: NaN}, {g: 'shuma', n: -2}], push: {'sm.shuma': {v: 99, d: 2}, 'sm.xianyu': {v: NaN, d: 1}}, stock: {'sm.shuma': {d: 2, n: -5}}, store: {sm: {lots: [{g: 'shuiguo', n: 999}], owe: -50, d: 'q'}, 火星: {}}, drop: {x: NaN, z: 1, lots: []}, tut: 99, fish: {d: 1, n: {a: 1e9}}}]) {
    const a = makeTradeCore(DATA, bad, 3), w = purse(100); assert(a.usedOf(a.S.cart) <= 8); for (const p of ID) for (const g of G) {assert(Number.isFinite(a.price(p, g, 2))); assert(a.left(p, g, 2) >= 0 && a.left(p, g, 2) <= 8);} assert(a.storeOwe('sm', T(5)) >= 0); assert(a.factor('鲜鱼', T(2)) >= .8); assert(w.money === 100);
  }
});
test('影响全城的系数在 0.8～1.25；认中文名和 id；没有的货当 1', () => {
  const a = makeTradeCore(DATA, blankState(6)); let lo = 9, hi = 0; for (let d = 0; d < 400; d++) for (const g of DATA.goods) {const v = a.factor(g.n, T(d)); near(v, a.factor(g.id, T(d))); lo = Math.min(lo, v); hi = Math.max(hi, v);} assert(lo >= .8 && hi <= 1.25 && hi > 1.15 && lo < .9, lo + ' ' + hi); assert.equal(a.factor('金条', T(1)), 1);
});
test('同一种鱼当天每卖一条再跌 8%，第二天恢复', () => {const a = makeTradeCore(DATA, blankState(6)), k = a.fishK('shiban', T(3)); a.fishSold('shiban', T(3)); near(a.fishK('shiban', T(3)), k * .92); near(a.fishK('heidiao', T(3)), k); near(a.fishK('shiban', T(4)), DATA.rule.fishBase * (1 + (a.factor('xianyu', T(4)) - 1) / 2));});

test('小推车和车上的货能一起卖，价钱和一处卖一样；头一单稳赚', () => {
  const a = makeTradeCore(DATA, blankState(6)), b = makeTradeCore(DATA, blankState(6)), w = purse(0), v = purse(0), L = n => ({g: 'tieguanyin', n, c: 50, t: T(1), at: 'zengcuoan'}); a.S.cart = [L(3)]; a.S.car = [L(5)]; b.S.car = [L(8)];
  const r = a.sell({p: 'airport', g: 'tieguanyin', n: 7, from: ['cart', 'car'], now: T(2), wallet: w}); b.sell({p: 'airport', g: 'tieguanyin', n: 7, from: 'car', now: T(2), wallet: v}); assert(r.ok); assert.equal(w.money, v.money); assert.equal(a.S.cart.length, 0); assert.equal(a.S.car[0].n, 1); assert.equal(a.sell({p: 'airport', g: 'tieguanyin', n: 2, from: ['cart', 'car'], now: T(2), wallet: w}).why, 'none');
  for (const [t, c] of [[60, 90], [140, 100], [400, 100]]) assert(t + a.firstJobPay(t, c) - c >= 55);
});

test('跑一趟：A 点进货到 B 点卖满 4 件报一次，同一批不重复，原地买卖不报', () => {
  let a = makeTradeCore(DATA, blankState(6)); const w = purse(1e6), o = {cap: 36, wallet: w}, buy = (p, g, n, t) => assert(a.buy({p, g, n, to: 'car', now: T(t), ...o}).ok), sell = (p, g, n, t) => {const r = a.sell({p, g, n, from: 'car', now: T(t), wallet: w}); assert(r.ok); return r;};
  buy('bashi', 'haixian', 6, 1); assert.deepEqual(sell('bashi', 'haixian', 1, 1).trips, []);   // 原地卖
  buy('bashi', 'tieguanyin', 5, 1); const r1 = sell('sm', 'haixian', 3, 1); assert.deepEqual(r1.trips, []);
  a = makeTradeCore(DATA, JSON.parse(JSON.stringify(a.S)));   // 中途存档再读
  const r2 = sell('sm', 'tieguanyin', 2, 1); assert.equal(r2.trips.length, 1); const e = r2.trips[0]; assert.deepEqual([e.from, e.to, e.n], ['bashi', 'sm', 5]); assert(Math.abs(e.profit - r1.gain - r2.gain) <= 2);
  a = makeTradeCore(DATA, JSON.parse(JSON.stringify(a.S))); assert.deepEqual(sell('sm', 'haixian', 2, 1).trips, []); assert.deepEqual(sell('airport', 'tieguanyin', 3, 1).trips, []);   // 同一批剩下的
  assert.deepEqual(a.S.trip, {}); buy('bashi', 'haixian', 4, 2); assert.equal(sell('sm', 'haixian', 4, 2).trips.length, 1);   // 新的一批
  buy('bashi', 'haixian', 4, 3); sell('sm', 'haixian', 2, 3); assert.deepEqual(sell('airport', 'haixian', 2, 3).trips, []);   // 分两处各 2 件不算
  buy('bashi', 'haixian', 4, 4); assert(a.stash({p: 'sm', g: 'haixian', n: 4, from: 'car', now: T(4)}).ok); assert.equal(a.sellStored({p: 'sm', g: 'haixian', n: 4, now: T(5), wallet: w}).trips.length, 1);   // 寄存后再卖
  a.S.car = [{g: 'haixian', n: 8, c: 22, t: T(5), at: 'bashi'}]; assert.equal(sell('sm', 'haixian', 8, 6).trips.length, 1);   // 旧存档里没有批号的货
});

test('囤货费：放满 3 天以后每格每天 2 元，卖时扣，扣到 0 为止', () => {
  const a = makeTradeCore(DATA, blankState(6)), L = (g, n, d) => [{g, n, c: 10, t: T(d), at: 'bashi'}], q = (g, n, d) => a.quote('sm', g, n, 'sell', T(d), L(g, n, 1));
  assert.equal(q('haixian', 4, 4).fee, 0); assert.equal(q('haixian', 4, 6).fee, 4 * 2 * 2); assert.equal(q('shuma', 3, 5).fee, 3 * 2 * 2); assert.equal(q('haixian', 4, 6).days, 5);
  const z = q('mingxinpian', 2, 60); assert.equal(z.total, 0); assert(z.fee <= 40); a.S.car = L('haixian', 4, 1); const w = purse(0), p = q('haixian', 4, 8), r = a.sell({p: 'sm', g: 'haixian', n: 4, from: 'car', now: T(8), wallet: w}); assert.equal(w.money, p.total); assert.equal(r.hold, 4 * 2 * 4);
  a.S.store.sm = {lots: L('mingxinpian', 2, 1), d: 1, owe: 0}; assert(a.sellStored({p: 'sm', g: 'mingxinpian', n: 2, now: T(90), wallet: w}).ok); assert.equal(w.money, p.total);
  a.S.car = []; for (const d of [1, 2]) assert(a.buy({p: 'bashi', g: 'haixian', n: 1, to: 'car', cap: 16, now: T(d), wallet: purse(99)}).ok); assert.equal(a.S.car.length, 2);   // 隔天进的不并在一起
});

// ---- 用真正的规则跑 300 天，和 sim_trade.mjs 一样按真实路程算用时：直线 × 1.35 ÷ 12.5 米/秒 + 装卸 1.5 分钟；鼓浪屿只能带 8 格、多 4 分钟、付船票 ----
const XY = DATA.places.map(p => [p.x, p.z]), mins = (a, b) => {const [i, j] = [a, b].map(x => ID.indexOf(x)); return (a === 'gulangyu' || b === 'gulangyu' ? 4 : 0) + Math.hypot(XY[i][0] - XY[j][0], XY[i][1] - XY[j][1]) * 1.35 / 12.5 / 60 + 1.5;};
function run(cap0, mode, days = 300, seed = 41) {
  const a = makeTradeCore(DATA, blankState(seed)), w = purse(1e7); let r = seed, at = 'bashi', used = 0, now = 1440; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  while (now < (days + 1) * 1440) {const to = ID.filter(p => p !== at), d = a.day(now);
    const plan = (p, only) => {const isle = p === 'gulangyu' || at === 'gulangyu', cap = isle ? 8 : cap0; let left = cap, v = isle ? -a.R.ferry : 0; const load = {}; while (left > 0) {let b = null; for (const g of G) {if (only && g !== only) continue; const s = a.good(g).s, n = load[g] || 0; if (s > left || n >= a.left(at, g, d)) continue; const gain = a.quote(p, g, n + 1, 'sell', now).raw - a.quote(p, g, n, 'sell', now).raw - (a.quote(at, g, n + 1, 'buy', now).raw - a.quote(at, g, n, 'buy', now).raw); if ((only || gain > 0) && (!b || gain / s > b.r)) b = {g, r: gain / s, s, gain};} if (!b) break; load[b.g] = (load[b.g] || 0) + 1; left -= b.s; v += b.gain;} return {p, load, v, cap, isle};};
    const k = mode === '乱买' ? plan(to[Math.floor(R() * 4)], G[Math.floor(R() * G.length)]) : to.map(p => plan(p)).sort((x, y) => y.v / mins(at, y.p) - x.v / mins(at, x.p))[0], m = mins(at, k.p);
    for (const g in k.load) assert(a.buy({p: at, g, n: k.load[g], to: 'car', cap: k.cap, now, wallet: w}).ok); if (k.isle) assert(w.spend(a.R.ferry, '船票')); now += m * 60; used += m; for (const g in k.load) assert(a.sell({p: k.p, g, n: k.load[g], from: 'car', now, wallet: w}).ok); at = k.p;}
  return (w.money - 1e7) / used;
}
test('从步行到货车，会看行情的每分钟 8～22 元，乱买会亏', () => {for (const [n, c] of [['步行', 8], ['小车', 16], ['皮卡', 24], ['货车', 36]]) {const s = [41, 42, 43].map(x => run(c, '行情', 200, x)).reduce((p, q) => p + q) / 3, b = run(c, '乱买'); console.log(`        ${n} ${c} 格：会看行情 ¥${s.toFixed(1)}／分，乱买 ¥${b.toFixed(1)}／分`); assert(s >= 8 && s <= 22, n); assert(b < 0);}});
// 只记数、不判对错：守着一种货反复跳日子等高价，一趟能多赚多少
{const a = makeTradeCore(DATA, blankState(41)), W1 = 16; let best = 0; for (let d = 1; d < 200; d++) {let v = 0; for (const g of G) {const n = Math.floor(W1 / a.good(g).s / 2); for (const p of ID) for (const q of ID) if (p !== q) v = Math.max(v, a.quote(q, g, n, 'sell', T(d + 10), [{g, n, c: 0, t: T(d), at: p}]).raw - a.quote(p, g, n, 'buy', T(d)).raw);} best += v;} console.log('  记录  囤一种货 10 天后去最好的地方卖，平均赚 ¥' + Math.round(best / 199));}
console.log(`交易行规则：${pass} 项全过`);
