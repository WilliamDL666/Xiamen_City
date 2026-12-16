// 小游戏串起来 · 纯规则（地编 2026-12-17，任务书 docs/任务书_1217_主线和玩法串联.md 第二节）
// 不碰页面和场景，tools/v2/check_play_links.mjs 直接跑。存档 xm.links。
export const RULE = {
  full: 3, part: 3, partK: .3, cap: 1.5,                 // 同一玩法每天前 3 次全额，第 4～6 次三成，之后不给钱；加成相乘封顶 1.5
  firstWin: 30, satWin: 60, teamWins: 3,                 // 球类每天首胜、周六街坊队的比赛、几胜进队
  photo: [40, 80], tip: [20, 60], gig: [1140, 1350],     // 早报收稿、街头演出打赏、演出时间 19:00～22:30
  craft: {3: .05, 4: .10, 5: .15}, dishK: .05, dishN: 3, // 手艺等级给自己同类店的加成；三道不同的三星菜上了自己的店再加 5%
  dollK: 2.5};                                             // 一套娃娃按几件「童装潮玩」收
export const DOLLS = ['小白鹭', '鼓浪屿小猫', '沙茶面团子', '小海龟'];
export const PALS = ['阿楷', '小江', '大鹏', '阿宽', '晓晴', '老陆'];
const num = (v, d = 0) => Number.isFinite(v) ? v : d, int = (v, lo = 0, hi = 1e6) => Math.max(lo, Math.min(hi, Math.floor(num(v)))), obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const pct = (v, a) => v >= a[2] ? 3 : v >= a[1] ? 2 : v >= a[0] ? 1 : 0;
export function hash(a, b) {let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296;}
export function blankLinks(seed = 1) {return {v: 1, seed, runs: [], pay: {d: -1, n: {}}, dish: {}, best: {}, ball: {wins: 0, team: false, first: -1, sat: -1}, music: 0, gig: {d: -1, best: 0}, press: [], msgs: [], told: {}};}

// ---- 把各玩法原来的消息换成统一的一条 {id, kind, score, stars, win, where}；不算一局的返回 null ----
const JOB_KIND = {driver: 'race', courier: 'city'};
export function convert(ev, v) {
  v = obj(v); const r = (kind, id, stars, o = {}) => ({id, kind, score: num(v.score), stars: int(stars, 0, 3), win: null, where: v.where || '', ...o});
  if (v.quit || v.training) return null;
  if (ev === 'sport') {
    if (typeof v.win === 'boolean' || v.win === null && Array.isArray(v.scores)) {const [a, b] = Array.isArray(v.scores) ? v.scores : [0, 0]; return r('ball', v.id, v.win ? a - b >= 2 ? 3 : 2 : v.win === null ? 1 : 0, {win: v.win, scores: [num(a), num(b)], versus: true});}
    if (v.id === 'run') return r('ball', 'run', pct(num(v.dist) / Math.max(1, num(v.time, 1e9)), [2.5, 3.6, 4.5]), {score: num(v.time)});
    if (v.id === 'swim') return r('water', 'swim', pct(num(v.acc), [.4, .7, .9]), {score: num(v.time)});
    if (v.id === 'dance') return r('music', 'dance', pct(num(v.acc), [.4, .7, .9]));
    if (v.id === 'pk') return r('ball', 'pk', pct(num(v.goals), [1, 3, 4]), {score: num(v.goals)});
    if (v.id === 'hoop') return r('ball', 'hoop', /free|feed/.test(v.kind || '') ? 0 : pct(num(v.makes), [4, 8, 12]), {practice: /free|feed/.test(v.kind || '')});
    return r('ball', v.id || 'sport', 0, {practice: true});   // 羽毛球多球练习
  }
  if (ev === 'city_race') return r('race', 'race_' + v.id, v.place === 1 ? 3 : v.place === 2 ? 2 : 1, {score: num(v.time), win: v.place === 1});
  if (ev === 'city_activity') return r('city', 'city_' + v.id, 2);
  if (ev === 'home_cook') return r('cook', 'home_cook', v.stars, {dish: String(v.fish || '')});
  if (ev === 'play_result') {const music = /^(piano|ktv)$/.test(v.id); return r(music ? 'music' : v.id === 'tea' ? 'craft' : 'arcade', v.id, v.id === 'shuffle' ? pct(num(v.score), [1, 10, 20]) : pct(num(v.score), [40, 70, 90]));}
  if (ev === 'fish_catch') return r('water', 'fish', int(v.rar, 0, 2) + 1, {where: v.spot || '', fish: String(v.name || '')});
  if (ev === 'job_shift') return r(JOB_KIND[v.id] || 'craft', 'job_' + v.id, v.stars);
  if (ev === 'claw_result') return r('arcade', 'claw', v.win ? 3 : 0, {win: !!v.win, doll: String(v.name || '')});
  if (ev === 'pcscore') return r('arcade', 'pc_' + v.id, 1, {score: num(v.sc)});
  return null;
}

export function makeLinks(raw, seed = 1) {
  const R = RULE, S = fix(raw);
  function fix(s) {const o = blankLinks(seed); s = obj(s); if (Number.isInteger(s.seed)) o.seed = s.seed;
    if (Array.isArray(s.runs)) o.runs = s.runs.filter(x => typeof x === 'string').slice(-60);
    const p = obj(s.pay); if (Number.isInteger(p.d)) {o.pay.d = p.d; for (const k in obj(p.n)) o.pay.n[k] = int(p.n[k], 0, 99);}
    for (const k in obj(s.dish)) if (Array.isArray(s.dish[k])) o.dish[k] = s.dish[k].map(x => int(x, 0, 3)).slice(-20); for (const k in obj(s.best)) o.best[k] = int(s.best[k], 0, 3);
    const b = obj(s.ball); o.ball = {wins: int(b.wins), team: !!b.team || int(b.wins) >= R.teamWins, first: Number.isInteger(b.first) ? b.first : -1, sat: Number.isInteger(b.sat) ? b.sat : -1};
    o.music = int(s.music, 0, 3); const g = obj(s.gig); o.gig = {d: Number.isInteger(g.d) ? g.d : -1, best: int(g.best, 0, 3)};
    if (Array.isArray(s.press)) o.press = s.press.filter(x => x && Number.isInteger(x.d) && typeof x.n === 'string').map(x => ({d: x.d, n: x.n, pay: int(x.pay, 0, R.photo[1]), id: x.id ?? null, paid: !!x.paid})).slice(-14);
    if (Array.isArray(s.msgs)) o.msgs = s.msgs.filter(x => x && typeof x.t === 'string').map(x => ({d: int(x.d), m: int(x.m, 0, 1439), from: String(x.from || ''), t: x.t})).slice(-20);
    for (const k in obj(s.told)) if (Number.isInteger(s.told[k])) o.told[k] = s.told[k]; return o;}

  // 同一局只结算一次（编号进存档，读档也不会重来）
  const once = run => {if (!run || S.runs.includes(run)) return false; S.runs.push(run); if (S.runs.length > 60) S.runs.splice(0, S.runs.length - 60); return true;};
  const left = (id, day) => {const n = S.pay.d === day ? S.pay.n[id] || 0 : 0; return n < R.full ? 1 : n < R.full + R.part ? R.partK : 0;};
  function pay(id, base, day, k = 1) {if (day !== S.pay.d) S.pay = {d: day, n: {}}; const f = left(id, day); S.pay.n[id] = (S.pay.n[id] || 0) + 1; return Math.round(Math.max(0, base) * Math.max(0, Math.min(R.cap, k)) * f);}

  // ① 做菜 → 送人：记住每道菜几星，先送出去最好的
  function cook(name, stars) {stars = int(stars, 0, 3); (S.dish[name] = S.dish[name] || []).push(stars); S.dish[name] = S.dish[name].slice(-20); S.best[name] = Math.max(S.best[name] || 0, stars); return signature();}
  // 菜可能已经自己吃掉：记录只留背包里还有的份数，先当吃掉的是星少的
  function trimDish(name, have) {const L = S.dish[name]; if (!L) return; L.sort((a, b) => b - a); L.length = Math.min(L.length, int(have)); if (!L.length) delete S.dish[name];}
  const dishStars = name => Math.max(0, ...(S.dish[name] || [0])), signature = () => Object.values(S.best).filter(x => x >= 3).length;
  function takeDish(name) {const L = S.dish[name] || [], b = dishStars(name), i = L.indexOf(b); if (i >= 0) L.splice(i, 1); if (!L.length) delete S.dish[name]; return b;}
  // ② 手艺 → 自己的店；others = 别处已经算好的加成，乘起来不超过 1.5
  const craftK = (lv, cookShop = false, others = 1) => {const k = (1 + (R.craft[Math.min(5, int(lv))] || 0)) * (cookShop && signature() >= R.dishN ? 1 + R.dishK : 1); return Math.min(k, Math.max(1, R.cap / Math.max(.01, others)));};
  // ③ 球赛 → 街坊队
  function ball(win, day, saturday) {const b = S.ball, o = {money: 0, first: false, sat: false, joined: false, pal: ''}; if (!win) return o;
    b.wins++; if (b.wins <= PALS.length) o.pal = PALS[b.wins - 1];
    if (b.team && saturday && b.sat !== day) {b.sat = day; o.sat = true; o.money += R.satWin;} else if (b.first !== day) {b.first = day; o.first = true; o.money += R.firstWin;}
    if (!b.team && b.wins >= R.teamWins) {b.team = true; o.joined = true;} return o;}
  // ④ 拍照 → 早报：每天一个题材；先记稿，第二天给钱；同一天只算最好的一张
  const subject = (list, day) => list.length ? {...list[Math.floor(hash(S.seed + 7, day) * list.length)], dusk: hash(S.seed + 8, day) < .4} : null;
  const photoPay = ({aim, time}) => R.photo[0] + (aim ? 20 : 0) + (time ? 20 : 0);
  function submit(day, n, price, id = null) {const x = S.press.find(p => p.d === day); if (x) {if (x.paid || price <= x.pay) return null; Object.assign(x, {pay: price, id, n}); return x;} const p = {d: day, n, pay: Math.min(R.photo[1], price), id, paid: false}; S.press.push(p); if (S.press.length > 14) S.press.shift(); return p;}
  const due = day => {const L = S.press.filter(p => !p.paid && p.d < day); for (const p of L) p.paid = true; return L;};
  // ⑤ 钢琴、KTV → 街头演出：练出一星才有人来请；每晚一场
  function learn(stars) {const a = S.music; S.music = Math.max(a, int(stars, 0, 3)); return !a && S.music > 0;}
  const gigOpen = (day, min) => !S.music ? 'learn' : min < R.gig[0] || min >= R.gig[1] ? 'time' : S.gig.d === day ? 'done' : '';
  function gig(score, day, isle = false) {if (S.gig.d === day) return null; S.gig.d = day; const stars = pct(score, [40, 70, 90]), was = S.gig.best; S.gig.best = Math.max(was, stars); const lo = isle ? 40 : R.tip[0];
    return {stars, money: score < 20 ? 0 : Math.round(lo + (R.tip[1] - lo) * Math.min(1, score / 100)), invite: was < 3 && stars >= 3};}
  // ⑥ 抓娃娃 → 集齐一套
  const dollsLeft = count => DOLLS.filter(n => !(count('娃娃·' + n) > 0)), dollPrice = (unit, day) => Math.round(unit * R.dollK * left('dolls', day));
  const msg = (d, m, from, t) => {S.msgs.push({d, m, from, t}); if (S.msgs.length > 20) S.msgs.shift();};
  const tell = (k, day) => {if (S.told[k] === day) return false; S.told[k] = day; return true;};
  return {S, R, once, left, pay, cook, trimDish, dishStars, takeDish, signature, craftK, ball, subject, photoPay, submit, due, learn, gigOpen, gig, dollsLeft, dollPrice, msg, tell};
}
