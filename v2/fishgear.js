// 钓鱼装备与处理渔获：沿用 xm.fish，不改旧图鉴和卖鱼累计；纯规则可独立回归。
export const BAITS = [
  {id: 'shrimp', n: '虾', pack: 5, price: 10, consume: true, hint: '更容易钓到黄鳍鲷、黑鲷、石斑', fish: ['huangqi', 'heidiao', 'shiban']},
  {id: 'worm', n: '沙蚕', pack: 5, price: 12, consume: true, hint: '更容易钓到小黄鱼、真鲷、金鼓鱼', fish: ['xiaohuangyu', 'zhendiao', 'jingu']},
  {id: 'lure', n: '路亚假饵', pack: 1, price: 40, consume: false, hint: '可重复使用，更容易钓到鲈鱼、马鲛、带鱼、虎鱼', fish: ['luyu', 'majiao', 'daiyu', 'huyu']}
];
export const RODS = [
  {n: '基础竿', lo: .28, hi: .82, speed: .34, price: 0},
  {n: '进阶竿', lo: .22, hi: .86, speed: .42, price: 120},
  {n: '专业竿', lo: .16, hi: .90, speed: .50, price: 300}
];
export const fishBagId = name => '鲜鱼·' + name;
export const fishMealId = name => '家常菜·清蒸' + name;
export function makeFishGear(ctx, DB, save) {
  if (!DB.gear || typeof DB.gear !== 'object') DB.gear = {rod: 0, bait: 'shrimp', stock: {shrimp: 5, worm: 0, lure: 0}};
  const G = DB.gear; G.rod = Math.max(0, Math.min(2, G.rod | 0)); G.stock = G.stock || {};
  for (const b of BAITS) G.stock[b.id] = Math.max(0, G.stock[b.id] | 0);
  if (!BAITS.some(b => b.id === G.bait)) G.bait = 'shrimp'; save();
  const bait = () => BAITS.find(b => b.id === G.bait), rod = () => RODS[G.rod];
  const have = id => G.stock[id] || 0;
  function buy(id) {
    const b = BAITS.find(b => b.id === id); if (!b) return {ok: false, msg: '没有这种鱼饵'};
    if (!b.consume && have(id)) return {ok: false, msg: '路亚假饵可反复使用，已有一枚就够了'};
    if (!ctx.wallet || !ctx.wallet.spend(b.price, '钓具小铺 · ' + b.n)) return {ok: false, msg: '钱不够，先卖几条鱼再来'};
    G.stock[id] += b.pack; save(); return {ok: true, msg: `买了${b.n} ×${b.pack}`};
  }
  function upgrade() {
    const next = RODS[G.rod + 1]; if (!next) return {ok: false, msg: '已经是专业竿了'};
    if (!ctx.wallet || !ctx.wallet.spend(next.price, '钓竿升级 · ' + next.n)) return {ok: false, msg: `升级需要 ¥${next.price}，卖鱼的钱会进钱包`};
    G.rod++; save(); return {ok: true, msg: `升级为${next.n}：绿区变宽、收线更快`};
  }
  function select(id) {if (!BAITS.some(b => b.id === id) || !have(id)) return false; G.bait = id; save(); return true;}
  function cast() {const b = bait(); if (!have(b.id)) return false; if (b.consume) {G.stock[b.id]--; save();} return true;}
  function weight(f) {return (f.rar === 0 ? 10 : f.rar === 1 ? 4 : 1) * (bait().fish.includes(f.id) ? 2.5 : 1);}
  function settle(c, mode) {
    if (!c || c.trash || !c.f || c.settled || !['sell', 'take', 'release'].includes(mode)) return false;
    const game = ctx.game;
    if (mode === 'take' && (!game || !game.addItem)) return false;
    if (mode === 'sell' && (!ctx.wallet || !ctx.wallet.add)) return false;
    c.settled = true;
    if (mode === 'take') game.addItem(fishBagId(c.n));
    if (mode === 'sell') {const amount = Math.round(c.price); DB.money += amount; save(); ctx.wallet.add(amount, '卖鱼 · ' + c.n); ctx.trade?.fishSold(c.f.id);}
    return true;
  }
  return {bait, rod, have, buy, upgrade, select, cast, weight, settle, state: () => JSON.parse(JSON.stringify(G))};
}
