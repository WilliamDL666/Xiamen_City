// 鹭岛早报 · 纯规则（地编 2026-12-17，任务书 docs/任务书_1217_新闻和交易行.md 第二批）。不碰页面，tools/v2/check_news.mjs 直接跑。存档 xm.news
// 每天 7:00 出三条：两条大新闻（能做任务，至少一条动行情）+ 一条短讯（台风 / 读者来图 / 行情 / 天气）；白天 10 点后 1～2 条突发，只管 4～5 个钟头
// env = {plan(d) → [早, 午, 晚] 天气, typhoon(d) → 那天有没有台风, weekday(d), market(d) → [{g 货, text}]（当天大新闻说过的货不再说，免得打架）, near(item) → 离玩家多远}
export const NR = {at: 420, gap: 5, flash: [600, 930], flash2: .4, rideCap: 1.6, keep: 12};
const int = (v, d = -1) => Number.isInteger(v) ? v : d, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
export function hash(a, b) {let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x632be5ab, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296;}
const WET = new Set(['drizzle', 'rain', 'storm', 'thunder']), HEAVY = new Set(['rain', 'storm', 'thunder']), SEG = ['早上', '下午', '晚上'];

export function makeNews(items, raw, seed, env) {
  const by = new Map(items.map(x => [x.id, x])), S = fix(raw);
  function fix(s) {s = obj(s); const o = {v: 1, seed: int(s.seed, seed), days: {}, task: null, done: {}, read: int(s.read)};
    for (const k in obj(s.days)) {const d = +k, q = obj(s.days[k]); if (!Number.isInteger(d) || !Array.isArray(q.main)) continue; o.days[d] = {main: q.main.filter(i => by.has(i)), brief: obj(q.brief).t ? {k: String(q.brief.k || ''), t: String(q.brief.t), b: String(q.brief.b || ''), id: q.brief.id ?? null} : null, flash: (Array.isArray(q.flash) ? q.flash : []).filter(f => f && by.has(f.id) && int(f.m) >= 0).map(f => ({id: f.id, m: f.m, out: !!f.out, ...(f.t ? {t: String(f.t)} : {})}))};}
    const t = obj(s.task), it = by.get(t.id); if (it?.steps && Number.isInteger(t.d)) o.task = {id: t.id, d: t.d, s: Math.max(0, Math.min(it.steps.length - 1, int(t.s, 0))), c: Array.isArray(t.c) ? t.c.filter(Number.isInteger) : [], win: !!t.win};
    for (const k in obj(s.done)) if (by.has(k) && Number.isInteger(s.done[k])) o.done[k] = s.done[k]; return o;}
  const usedAt = id => {let m = -99; for (const d in S.days) {const q = S.days[d]; if ((q.main.includes(id) || q.flash.some(f => f.id === id)) && +d > m) m = +d;} return m;};
  const fits = (x, d) => (!x.days || x.days.includes(env.weekday(d))) && (x.wx === 'typhoon' ? !!env.typhoon(d + 1) : x.wx === 'rain' ? HEAVY.has(env.plan(d)[1]) && !env.typhoon(d) : !env.typhoon(d) || x.kind !== 'flash');
  const pool = (flash, d) => items.filter(x => (x.kind === 'flash') === flash && d - usedAt(x.id) >= NR.gap && fits(x, d)).map(x => [hash(S.seed + d * 31, [...x.id].reduce((a, c) => a * 33 + c.charCodeAt(0) | 0, 7)), x]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  function weather(d) {const p = env.plan(d), N = {sunny: '晴', cloudy: '多云', overcast: '阴', drizzle: '小雨', rain: '中雨', storm: '暴雨', thunder: '雷雨', seafog: '海雾'}, wet = p.findIndex(k => WET.has(k));
    return {k: 'wx', t: wet < 0 ? `今天${N[p[1]] || '多云'}，${p.includes('sunny') ? '出门正好' : '不用带伞'}` : `${SEG[wet]}有${N[p[wet]]}，出门带伞`, b: `早上${N[p[0]] || '多云'}，下午${N[p[1]] || '多云'}，晚上${N[p[2]] || '多云'}。`};}
  // 出当天的报纸：只出一次，进存档；pic = 昨天投稿登出来的 {n, id, pay}
  function publish(d, pic = null) {
    if (S.days[d]) return null; const L = pool(false, d), main = [], first = L.find(x => x.wx) || L.find(x => x.fx?.length); if (first) main.push(first.id); for (const x of L) if (main.length < 2 && !main.includes(x.id)) main.push(x.id);
    const said = new Set(main.flatMap(i => (by.get(i).fx || []).map(e => e.g))), mk = (env.market?.(d) || []).filter(e => !said.has(e.g)).map(e => e.text), brief = env.typhoon(d) ? {k: 'wx', t: '台风今天到，少出门', b: '风雨几点来还说不准，海边少去，门窗关好。'} : pic ? {k: 'pic', t: `读者来图：${pic.n}`, b: `稿费 ¥${pic.pay} 已经打给你。今天还收照片。`, id: pic.id ?? null} : mk.length && hash(S.seed + 5, d) < .5 ? {k: 'market', t: mk[0], b: '带货前先看一眼手机「行情」。'} : weather(d);
    const flash = []; const F = pool(true, d), n = 1 + (hash(S.seed + 9, d) < NR.flash2 ? 1 : 0);
    for (let i = 0; i < n && F[i]; i++) {const [a, b] = F[i].hours || [10, 18], lo = Math.max(NR.flash[0] + i * 200, a * 60), hi = Math.max(lo + 1, Math.min(NR.flash[1] + i * 60, b * 60 - 120)); flash.push({id: F[i].id, m: Math.floor(lo + hash(S.seed + 13 + i, d) * (hi - lo)), out: false});}
    brief.id ??= null; S.days[d] = {main, brief, flash}; for (const k in S.days) if (+k < d - NR.keep) delete S.days[k]; return S.days[d];}
  // 快到点的突发：离得近的先出（同一天两条时，近的换到前面）
  function dueFlash(d, m) {const q = S.days[d]; if (!q) return null; const L = q.flash.filter(f => !f.out); if (L.length > 1 && env.near && env.near(by.get(L[1].id)) < env.near(by.get(L[0].id))) {const t = L[0].id; L[0].id = L[1].id; L[1].id = t;} const f = L.find(f => m >= f.m); if (!f) return null; f.out = true; return by.get(f.id);}
  // 主线白天才定下台风日子，当天的报纸早出过了：补一条突发，管到半夜。之前报过又往后挪的，标题换一句
  function typhoonAlert(d, m) {const q = S.days[d], x = items.find(i => i.wx === 'typhoon'); if (!q || !x || !env.typhoon(d + 1) || q.main.includes(x.id) || q.flash.some(f => f.id === x.id)) return null;
    const late = d - usedAt(x.id) <= 3; q.flash.push({id: x.id, m: Math.floor(m), out: true, ...(late ? {t: '台风慢了，改明天才到'} : {})}); return {x, t: late ? '台风慢了，改明天才到' : x.t};}
  const until = (x, d, f) => f ? (x.kind === 'flash' ? f.m + (x.last || 5) * 60 : 1440) : (x.hours?.[1] ?? 18) * 60;
  // 此刻有效的新闻 [{x, end}]
  function live(d, m) {const q = S.days[d], o = []; if (!q) return o; for (const id of q.main) {const x = by.get(id), e = until(x, d); if (m < e) o.push({x, end: e});} for (const f of q.flash) if (f.out) {const x = by.get(f.id), e = until(x, d, f); if (m >= f.m && m < e) o.push({x, end: e});} return o;}
  const opens = (x, m) => m >= (x.kind === 'flash' ? 0 : (x.hours?.[0] ?? 7) * 60);
  // 给交易行：第 d 天有哪些行情影响（突发出来以后才算）
  function effects(d) {const o = []; for (let b = 0; b < 3; b++) {const q = S.days[d - b]; if (!q) continue; for (const id of [...q.main, ...q.flash.filter(f => f.out).map(f => f.id)]) for (const e of by.get(id).fx || []) if (e.k[b]) o.push({g: e.g, p: e.p, k: e.k[b], text: '早报：' + by.get(id).t});} return o;}
  // 附近车费、外卖费倍数；total 是已有的车辆加成，相乘封顶 1.6
  function rideK(kind, x, z, d, m, total = 1) {let k = 1; for (const {x: n} of live(d, m)) if (n.ride?.kind === kind && Math.hypot(x - n.at[0], z - n.at[1]) < n.ride.r) k = Math.max(k, n.ride.k); return Math.min(Math.max(total, NR.rideCap), total * k);}
  // ---- 现场任务：一次一件；当天做过的不能再做；到点没接的收掉，接了的做到当天 24 点 ----
  const can = (x, d, m) => !!x.steps && !S.task && S.done[x.id] !== d && opens(x, m) && live(d, m).some(q => q.x === x);
  const accept = (id, d, m) => {const x = by.get(id); if (!x || !can(x, d, m)) return false; S.task = {id, d, s: 0, c: [], win: false}; return true;};
  const step = () => S.task && by.get(S.task.id).steps[S.task.s];
  function advance(i = null) {const t = S.task, s = step(); if (!s) return null; if (s.k === 'each') {if (i == null || i < 0 || i >= s.n || t.c.includes(i)) return null; t.c.push(i); if (t.c.length < s.n) return 'part';}
    const x = by.get(t.id); t.c = []; if (++t.s < x.steps.length) return 'next'; S.done[t.id] = t.d; S.task = null; return {x, money: x.r.money + (t.win ? x.steps.find(q => q.win)?.win || 0 : 0), credit: x.r.credit || 0};}
  const expire = d => {if (!S.task || S.task.d === d) return null; const x = by.get(S.task.id); S.task = null; return x;}, drop = () => {S.task = null;};
  return {S, by, publish, dueFlash, typhoonAlert, live, effects, rideK, can, accept, step, advance, expire, drop, opens, pool, weather};
}
