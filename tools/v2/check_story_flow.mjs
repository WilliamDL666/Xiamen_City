// 用假消息把主线 40 步从头走到尾：新存档、旧存档、坏存档、从头体验、五种结局。有一步卡住就报错
// 用法：node tools/v2/check_story_flow.mjs
import {readFileSync} from 'node:fs';
import {makeStoryCore, repair, flatten} from '../../v2/story_core.js';
const D = JSON.parse(readFileSync(new URL('../../v2/data/content/story.json', import.meta.url), 'utf8')), STEPS = flatten(D), SUM = STEPS.reduce((a, s) => a + s.r, 0);
const bad = [], must = (c, t) => {if (!c) bad.push(t);}, PRICE = {bnb: 600, conrad: 3000};
// 每种目标对应的「假玩家动作」；ev 的参数照真实玩法发的样子
const ARG = {eat: 'scm', photo: {where: '鹭江道', filter: 'none'}, job_shift: {id: 'tour', served: 3, stars: 2, total: 60}, bus: {type: 'board'}, gift: {npc: 'lin', id: 'xb'}, outfit: 'a1', fish_catch: {id: 'lu'}, home_buy: 'conrad', vehicle_buy: 'suv', job_level: 'milktea:3', biz_buy: 'bbq', sport: {id: 'pk', goals: 3}};
function act(c, g) {
  if (g.k === 'any') return act(c, g.of.at(-1)); if (g.k === 'all') return g.of.forEach(x => act(c, x));
  if (g.k === 'arrive') c.arrive(g.at); else if (g.k === 'talk') c.talk(g.who); else if (g.k === 'scene') c.scene(g.id);
  else for (let i = 0; i < (g.n || 1); i++) c.event(g.ev, ARG[g.ev]);
}
function run(name, raw, {hooks = {}, setup, expect} = {}) {
  let mem = raw, paid = 0; const log = [], opened = [];
  const mk = () => makeStoryCore(D, mem, Object.assign({save: S => {mem = JSON.parse(JSON.stringify(S));}, pay: n => {paid += n;}, price: id => PRICE[id] || 0, onDone: (s, o) => log.push(s.id + (o.auto ? '*' : '')), onEnd: e => log.push('结局：' + e.n)}, hooks));
  let c = mk(); if (setup) setup(c); c.settle();
  for (let n = 0; c.cur() && n < 60; n++) {
    const id = c.cur().id; act(c, c.cur().g);
    if (c.cur() && c.cur().id === id) {bad.push(`${name}：卡在 ${id} ${c.cur().t}`); break;}
    c = mk(); c.settle(); opened.push(c.opened().size);          // 每一步后都当作刷新了一次网页
  }
  if (!c.cur()) {must(Object.keys(mem.done).length === 40, `${name}：只做完 ${Object.keys(mem.done).length} 步`); must(mem.at === 'END', `${name}：结尾位置不对`);}
  must(opened.every((v, i) => !i || v >= opened[i - 1]), name + '：开放的功能变少了');
  if (expect) expect({c, paid, log, mem});
  console.log(`${name}：走了 ${log.length} 条，发奖 ¥${paid}，自动算过 ${log.filter(x => x.endsWith('*')).length} 步`);
  return {paid, mem, log};
}
const full = run('新存档', null, {expect: ({paid, log}) => {must(paid === SUM, `新存档：奖励 ${paid}，应为 ${SUM}`); must(log.filter(x => x.endsWith('*')).length === 0, '新存档不该有自动算过的');}});
// 旧存档：有房有车、坐过轮渡、盖过章
const old = {has: (ev, m) => ev === 'home_buy' ? !m.min_price : ev === 'vehicle_buy', did: g => (g.k === 'arrive' && /码头|日光岩/.test(g.at)) || g.ev === 'ferry'};
run('旧存档 · 跳过做过的', null, {hooks: old, setup: c => c.markOld(), expect: ({paid, log, mem}) => {must(paid === SUM, '旧存档：奖励要照给一次，实发 ' + paid); for (const k of ['c1a', 'c3d', 'c4a', 'c4b', 'c5b']) must(log.includes(k + '*'), '旧存档：' + k + ' 该自动算过'); must(mem.all, '旧存档该全部显示');}});
// 走完再从头体验：奖励不重发，买过的房和车不会卡住
run('旧存档 · 从头体验', full.mem, {hooks: old, setup: c => {c.S.old = true; c.choose('fresh');}, expect: ({paid, log}) => {must(paid === 0, '从头体验：重复发了 ¥' + paid); must(!log.includes('c1a*'), '从头体验：第一步不该跳过'); must(log.includes('c3d*'), '从头体验：有房了 c3d 该直接过');}});
// 坏存档：从有记录的最后一步往后接
const upto = n => Object.fromEntries(STEPS.slice(0, n).map(s => [s.id, 1]));
for (const [n, raw, at] of [
  ['不是对象', 'abc', 'c1a'], ['空对象', {}, 'c1a'], ['数组', [1, 2], 'c1a'], ['位置丢了', {v: 1, done: upto(7), rewarded: upto(7)}, STEPS[7].id], ['位置是乱的', {at: 'zzz', done: upto(12), count: {g: NaN}}, STEPS[12].id],
  ['位置已做完', {at: 'c1b', done: upto(5), rewarded: {}}, STEPS[5].id], ['说做完了其实没有', {at: 'END', done: upto(20)}, STEPS[20].id], ['计数是负的', {at: 'c2b', done: upto(6), count: {g: -3}}, 'c2b'], ['记录里有不认识的步骤', {at: 'c1c', done: {c1a: 1, c1b: 1, x9: 1}}, 'c1c']]) {
  const S = repair(raw, STEPS); must(S.at === at, `坏存档（${n}）：接到 ${S.at}，应为 ${at}`);
  const done0 = Object.keys(S.rewarded).reduce((a, k) => a + STEPS.find(s => s.id === k).r, 0);
  run('坏存档 · ' + n, raw, {expect: ({paid}) => must(paid === SUM - done0, `坏存档（${n}）：发了 ${paid}，应为 ${SUM - done0}`)});
}
// 不该算数的消息
{const c = makeStoryCore(D, {at: 'c1c', done: upto(2)}, {}); c.event('eat', 'ms'); must(c.cur().id === 'c1c', '吃面线糊不该算沙茶面');}
{const c = makeStoryCore(D, {at: 'c3b', done: upto(11)}, {}); c.event('outfit', null); must(c.cur().id === 'c3b', '换回原来的衣服不该算买衣服');}
{const c = makeStoryCore(D, {at: 'c7a', done: upto(30)}, {}); c.event('job_level', 'milktea:2'); must(c.cur().id === 'c7a', '二级不该算三级');}
{const c = makeStoryCore(D, {at: 'c8a', done: upto(35)}, {price: id => PRICE[id]}); c.event('home_buy', 'bnb'); must(c.cur().id === 'c8a', '600 的小屋不该算大房子');}
// 发奖时钱包又触发消息，不能重入后重复发
{let n = 0, c; c = makeStoryCore(D, {at: 'c2b', done: upto(6)}, {pay: () => {n++; c.event('taxi_done');}}); c.event('food_done'); c.event('food_done'); must(n === 2 && c.cur().id === 'c2d', `重入：发了 ${n} 次，停在 ${c.cur()?.id}`);}
// 五种结局：做什么最多就是什么；通关后还能换主业，纪念品每样只给一次
for (const [id, ev, v] of [['driver', 'taxi_done'], ['boss', 'biz_buy', 'noodle'], ['trader', 'trade_trip', {}], ['guide', 'job_tour_done'], ['player', 'sport', {id: 'hoop'}]]) {
  const ends = [], all = upto(39), c = makeStoryCore(D, {at: STEPS[39].id, done: all}, {onEnd: (e, o) => ends.push(e.id + (o.shift ? '+' : ''))});
  for (let i = 0; i < 30; i++) c.event(ev, v); c.scene('last_postcard'); must(ends.join() === id, `结局 ${id}：得到 ${ends}`); must(D.endings.find(e => e.id === id).gift, '结局没有纪念品 ' + id); must(c.keep(id) && !c.keep(id), '纪念品会重复给 ' + id);
  const b = makeStoryCore(D, JSON.parse(JSON.stringify(c.S)), {onEnd: (e, o) => ends.push(e.id + (o.shift ? '+' : ''))}), to = id === 'trader' ? 'driver' : 'trader'; for (let i = 0; i < 400; i++) b.event(to === 'driver' ? 'taxi_done' : 'trade_trip', {}); must(ends[1] === to + '+' && ends.length === 2, `换主业 ${id}→${to}：${ends}`);
}
// 补贴：老沈垫招牌钱、街坊送礼金、林阿姨请船票。只在那一步给一次，刷新、读旧档、从头体验都不能再领
{const at = id => STEPS.findIndex(s => s.id === id), step = id => STEPS[at(id)], reload = c => makeStoryCore(D, JSON.parse(JSON.stringify(c.S)), {});
  must(step('c7c').help === 1500 && step('c7e').r === 1000 && step('c8d').help === 168, '补贴数目不对');
  for (const id of ['c7c', 'c8d']) {
    const i = at(id), mk = o => makeStoryCore(D, Object.assign({at: id, done: upto(i)}, o), {}), full = step(id).help;
    let c = mk(); must(c.help(id) === full && c.help(id) === full, id + '：只看一眼不该用掉');
    c = reload(c); must(c.takeHelp(id) === full, id + '：刷新后没用过的还在'); must(c.help(id) === 0 && c.takeHelp(id) === 0, id + '：能领两次');
    c = reload(c); must(c.cur().id === id && c.takeHelp(id) === 0, id + '：刷新后又能领'); c.choose('fresh'); must(reload(c).takeHelp(id) === 0, id + '：从头体验又能领');
    must(makeStoryCore(D, {at: STEPS[i - 1].id, done: upto(i - 1)}, {}).help(id) === 0, id + '：还没走到就给了');
    const old = makeStoryCore(D, {at: STEPS[i + 1].id, done: upto(i + 1)}, {}); must(old.takeHelp(id) === 0, id + '：老存档过了这步还补发'); old.choose('fresh');
    for (let k = 0; k < i; k++) {old.S.done[STEPS[k].id] = 1;} old.S.at = id; must(old.cur().id === id && old.takeHelp(id) === 0, id + '：领过这步奖励的从头体验又能领');
    must(makeStoryCore(D, {at: id, done: upto(i), helped: {zzz: 1, [id]: true}}, {}).help(id) === 0, id + '：用掉的记录读不回来');
  }
  let paid = 0; const p = {pay: n => {paid += n;}}, a = makeStoryCore(D, {at: 'c7e', done: upto(at('c7e'))}, p); a.scene('shop_opening'); must(paid === 1000, '礼金应为 1000，实发 ' + paid);
  const b = makeStoryCore(D, JSON.parse(JSON.stringify(a.S)), p); b.choose('fresh'); b.S.at = 'c7e'; b.scene('shop_opening'); must(paid === 1000, '礼金重复发了');
  // 船票：真走一遍买票的代码
  globalThis.addEventListener ||= () => {}; const {makeCruiseBooking} = await import('../../v2/cruise_booking.js'), core = makeStoryCore(D, {at: 'c8d', done: upto(at('c8d'))}, {});
  let money = 300; const ctx = {story: {core}, wallet: {get money() {return money;}, spend: n => money >= n && (money -= n, true)}}, R = {st: 'dock', tk: null}, K = makeCruiseBooking(ctx, {R, now: () => 1100, save() {}});
  must(K.buy('A', 1440 + 600).ok && money === 172, '请的是夜游，环岛票要照收'); R.tk = null;
  must(K.buy('B', 1170).ok && money === 172 && R.tk.gift, '夜游票没免'); must(K.buy('B', 1170).reused, '有票还能再领'); R.tk = null;
  must(K.buy('B', 1260).ok && money === 4, '第二张夜游票应照收 168');}
const used = new Set(STEPS.flatMap(s => s.unlock || []).concat('play', 'biz')); for (const u of used) must(D.unlocks?.[u]?.s, 'story.json 的 unlocks 缺 ' + u);
for (const u of Object.keys(D.unlocks || {})) must(D.unlocks[u].s.length <= 30, 'unlocks 太长 ' + u);
if (bad.length) {console.error(bad.join('\n')); process.exit(1);}
console.log('主线流程检查通过');
