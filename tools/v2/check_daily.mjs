// 每日委托回归：真实模块 + 存档、事件、钱包夹具；不启动整座城市，不访问用户存档。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source = readFileSync(new URL('../../v2/daily.js', import.meta.url), 'utf8');
const doc = {head: {appendChild() {}}, createElement: () => ({}), getElementById: () => null};
const makeDaily = new Function('document', source.replace('export function makeDaily', 'function makeDaily') + ';return makeDaily;')(doc);
const checks = [];
function check(name, f) {f(); checks.push(name);}
const task = (k, extra = {}) => ({k, t: k, n: 1, c: 0, done: false, r: 25, ...extra});
function setup(list, opts = {}) {
  let now = opts.now ?? 480, saved = opts.saved || null, render = 0, wallet = 0, adds = [], calls = [], listeners = {};
  const S = saved ? JSON.parse(saved) : {food: {}, stamps: {}, tasks: list ? {d: Math.floor(now / 1440), list} : null};
  const ctx = {on: (k, f) => (listeners[k] ||= []).push(f), emit: (k, d) => {for (const f of listeners[k] || []) f(d);},
    wallet: {add: (n, t) => {wallet += n; adds.push([n, t]); if (opts.reentrant) ctx.daily?.phoneHTML();}}, toast: () => {},
    phoneUI: {open: true, page: 'task', render: () => render++, toggle: v => calls.push(['phone', v])},
    play: {go: k => {calls.push(['go', k]); return !opts.busy;}, goTo: p => {calls.push(['goTo', p]); return !opts.busy;}},
    quests: {placeOf: n => n ? {x: 12, z: 34, n} : null, setTrack: k => calls.push(['track', k]), renderTrack() {}, banner() {}},
    stalls: [{kind: 0, x: 8, z: 9, name: '中山路沙茶面摊'}, {kind: 1, x: 10, z: 11, name: '中山路手信铺'}]};
  const daily = makeDaily(ctx, {S, save: () => saved = JSON.stringify(S), clock: () => now, ITEMS: [{n: '日光岩'}], FOOD: [{id: 'scm', n: '沙茶面'}, {id: 'hlj', n: '海蛎煎'}]});
  return {ctx, S, daily, adds, calls, emit: ctx.emit, setClock: n => now = n, saved: () => saved, money: () => wallet, renders: () => render};
}
check('中途离岗与练习都不能交整班委托', () => {
  const q=setup([task('job',{target:'milktea'}),task('job3'),task('ferry')]);
  const done={id:'milktea',stars:3,served:2};
  for(const k of ['quit','practice','training'])q.emit('job_shift',{...done,[k]:true});
  assert.equal(q.money(),0);q.emit('job_shift',done);assert.equal(q.money(),50);
});
check('旧存档当天三条和进度保留', () => {const list = [task('taxi', {c: 1, n: 3}), task('eat', {done: true, c: 1}), task('ferry')], q = setup(list); assert.deepEqual(q.daily.state().list, list); assert.equal(q.money(), 0);});
check('旧版已全完成仅补发一次额外奖励', () => {const q = setup([task('taxi', {done: true}), task('eat', {done: true}), task('ferry', {done: true})]); q.daily.tick(); q.daily.tick(); assert.equal(q.money(), 60); const r = setup(null, {saved: q.saved()}); r.daily.tick(); assert.equal(r.money(), 0);});
check('部分进度、错误事件、首次结算和重复事件', () => {const q = setup([task('taxi', {n: 2}), task('food'), task('ferry')]); q.emit('work'); q.emit('taxi_done'); assert.equal(q.daily.state().list[0].c, 1); assert.equal(q.money(), 0); q.emit('taxi_done'); q.emit('taxi_done'); assert.equal(q.money(), 25); assert.equal(q.daily.state().list[0].c, 2);});
check('三条完成发单条奖励和一次额外奖励，渲染重入不重复', () => {const q = setup([task('taxi'), task('food'), task('ferry')], {reentrant: true}); for (const ev of ['taxi_done', 'food_done', 'ferry', 'ferry']) q.emit(ev); q.daily.tick(); assert.equal(q.money(), 135); assert.equal(q.adds.length, 4); assert.equal(q.daily.state().bonusPaid, true); assert(q.renders() > 0); const r = setup(null, {saved: q.saved()}); r.emit('ferry'); r.daily.tick(); assert.equal(r.money(), 0);});
check('刷新保留部分进度且不重抽', () => {const q = setup([task('taxi', {n: 3}), task('ferry'), task('food')]); q.emit('taxi_done'); const r = setup(null, {saved: q.saved()}); assert.deepEqual(q.daily.state(), r.daily.state()); r.emit('taxi_done'); assert.equal(r.daily.state().list[0].c, 2);});
check('鱼只认正确钓点和有效鱼，不认错误事件', () => {const q = setup([task('fish', {target: 'lujiang'}), task('ferry'), task('food')]); q.emit('fish_catch', {id: 'a', spot: 'yanwu'}); q.emit('fish_catch', {spot: 'lujiang'}); assert.equal(q.money(), 0); q.emit('fish_catch', {id: 'b', spot: 'lujiang'}); assert.equal(q.money(), 25);});
check('拍照按事件地点匹配，别处不计', () => {const q = setup([task('photo', {target: '中山公园'}), task('food'), task('ferry')]); q.emit('photo', {where: '鹭江道'}); q.emit('photo'); assert.equal(q.money(), 0); q.emit('photo', {where: '中山公园 · 公园东路'}); assert.equal(q.money(), 25);});
check('三星只认奶茶结算，不认work、其他岗位或二星', () => {const q = setup([task('job3'), task('food'), task('ferry')]); q.emit('work'); q.emit('job_shift', {id: 'cook', stars: 3}); q.emit('job_shift', {id: 'milktea', stars: 2}); assert.equal(q.money(), 0); q.emit('job_shift', {id: 'milktea', stars: 3}); assert.equal(q.money(), 25);});
check('邮轮只有完整航程事件完成航程委托', () => {const q = setup([task('cruise_trip'), task('food'), task('ferry')]); q.emit('cruise', 'board'); q.emit('cruise', 'depart'); assert.equal(q.money(), 0); q.emit('cruise', 'voyage'); assert.equal(q.money(), 25);});
check('旧商场吃喝及购买事件继续生效', () => {const q = setup([task('m_heytea'), task('m_book'), task('eat', {target: 'scm'})]); q.emit('eat', 'lawson_onigiri'); assert.equal(q.money(), 0); q.emit('eat', 'heytea_milk'); q.emit('buy', '《厦门》'); q.emit('eat', 'scm'); assert.equal(q.money(), 135);});
check('跨天首个事件先刷新，不把新一天进度记到昨天', () => {const q = setup([task('taxi'), task('food'), task('ferry')]); q.setClock(1441); q.emit('taxi_done'); const s = q.daily.state(); assert.equal(s.d, 1); assert(!s.list.find(t => t.k === 'ferry')?.done); assert(!q.adds.some(a => a[1] === '委托完成 · taxi'));});
check('100天稳定三条、种类不重复、当天不重抽、候选包括新玩法', () => {const seen = new Set(); for (let d = 0; d < 100; d++) {const q = setup(null, {now: d * 1440 + 480}), a = q.daily.state(); assert.equal(a.list.length, 3); assert.equal(new Set(a.list.map(t => t.k)).size, 3); assert.deepEqual(a, q.daily.state()); assert(a.list.every(t => t.target !== 'hlj')); for (const t of a.list) seen.add(t.k);} for (const k of ['fish', 'photo', 'job3', 'sea']) assert(seen.has(k), k);});
check('新一天清空旧完成提示、进度和额外奖励标记', () => {const q = setup([task('taxi'), task('food'), task('ferry')]); q.emit('taxi_done'); assert(q.daily.phoneHTML().includes('role="status"')); q.setClock(2000); assert(!q.daily.phoneHTML().includes('role="status"')); assert(!q.daily.state().bonusPaid);});
check('去玩入口复用和小吃摊正确落点', () => {const q = setup([task('fish', {play: 'fish_lujiang'}), task('eat'), task('food')]); assert(q.daily.go(0)); assert(q.calls.some(a => a[0] === 'go' && a[1] === 'fish_lujiang')); assert(q.daily.go(1)); assert(q.calls.some(a => a[0] === 'goTo' && a[1].x === 8)); assert(!q.daily.go(9));});
check('忙碌拦截后不关闭手机', () => {const q = setup([task('fish', {play: 'fish_lujiang'}), task('eat'), task('food')], {busy: true}); assert(!q.daily.go(0)); assert(!q.daily.go(1)); assert(!q.calls.some(a => a[0] === 'phone'));});
check('标题描述正确转义，三条已完成仍留在列表', () => {const q = setup([task('taxi', {t: '<img onerror=x>', d: '<script>'}), task('food'), task('ferry')]); const html = q.daily.phoneHTML(); assert(!html.includes('<img onerror')); assert(html.includes('&lt;img')); q.emit('taxi_done'); q.emit('food_done'); q.emit('ferry'); assert.equal((q.daily.phoneHTML().match(/<article/g) || []).length, 3);});
check('追踪复用去玩解析坐标并保留室内高度', () => {const q = setup([task('fish', {play: 'fish_lujiang'}), task('food'), task('ferry')]); q.ctx.play.resolve = () => ({x: 20, z: 30, y: 7, n: '鹭江道钓点'}); assert.deepEqual(q.daily.destination(q.daily.state().list[0]), {x: 20, z: 30, y: 7, n: '鹭江道钓点'});});
console.log(JSON.stringify({passed: checks.length, checks}, null, 2));
