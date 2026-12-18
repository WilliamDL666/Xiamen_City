// 会找你的人 · 纯规则（生图建模 2026-12-17，任务书_1217_新闻和交易行.md 第三批）。不碰页面，tools/v2/check_contacts.mjs 直接跑。存档 xm.contacts
// 认识以后才来电话；每天最多 2 个电话，同时最多 3 件在手，一个人同时只派一件。每人 5 件活按顺序来，做完最后一件送纪念品；以后每 3 天一件普通活
// 期限按游戏时间算：days 天 = 从接下那一刻起 days × 24 小时。供货合同（contract）没送到或自己退掉都扣 2 分；普通活退掉不扣，第二天能再接
// 发钱只有一条路：finish 先把这件从手上划掉再返回数目，所以刷新、过期、退掉以后都领不到第二次
// 时间一律用游戏分钟 now（= 第几天 × 1440 + 当天几分）
export const CR = {hand: 3, calls: 2, from: 500, to: 1230, gap: 150, rest: 1, again: 3, fail: 2, main: 5, msgs: 20, gates: {plain: 0, contract: 30, charter: 60, freight: 100}};
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, int = (v, d = 0, lo = 0, hi = 1e9) => Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d, arr = v => Array.isArray(v) ? v : [];
const dayOf = now => Math.floor(now / 1440), minOf = now => ((now % 1440) + 1440) % 1440;
export const left = (due, now) => {const m = Math.max(0, Math.ceil(due - now)); return m >= 1440 ? `还有 ${Math.floor(m / 1440)} 天 ${Math.floor(m % 1440 / 60)} 小时` : m >= 60 ? `还有 ${Math.floor(m / 60)} 小时` : `只剩 ${m} 分钟`;};

export function makeContacts(D, raw) {
  const WHO = Object.keys(D.people), by = new Map(D.jobs.map(j => [j.id, j])), main = {}, rep = {}, PK = {}, FIND = D.finds || [];
  for (const w of WHO) {main[w] = D.jobs.filter(j => j.who === w && !j.rep && !j.perk); rep[w] = D.jobs.filter(j => j.who === w && j.rep && !j.perk); PK[w] = D.jobs.find(j => j.who === w && j.perk) || null;}
  // 熟人好处（perk）：做完五件以后，PK[w] 那件按自己的节奏来——every 隔几天一件、daily 一天最多几件；pk[w] = {d 哪天做的, n 那天做了几件}。沈先生每天一条旧物提示：tip 哪天说过、got 哪天捡到了
  // met 认识的日子、step 做完几件、reps 以后的普通活做了几件、next 哪天起再派、asked 哪天问过、offers 等你回的、hand 手上的、calls 今天打了几个、msgs 消息、read 读到第几条、kept 送过的纪念品
  const S = fix(raw);
  function fix(s) {
    s = obj(s); const o = {v: 1, met: {}, step: {}, reps: {}, next: {}, asked: {}, offers: [], hand: [], calls: {d: -1, n: 0, m: -1}, msgs: [], mid: int(s.mid), read: int(s.read), kept: {}, pk: {}, tip: int(s.tip, -1, -1), got: int(s.got, -1, -1)}, per = k => {for (const w of WHO) if (Number.isInteger(obj(s[k])[w])) o[k][w] = Math.max(0, s[k][w]);};
    for (const k of ['met', 'step', 'reps', 'next', 'asked']) per(k);
    for (const w of WHO) {if (o.step[w] > main[w].length) o.step[w] = main[w].length; if (obj(s.kept)[w] && (o.step[w] || 0) >= main[w].length) o.kept[w] = 1; const k = obj(obj(s.pk)[w]); if (Number.isInteger(k.d)) o.pk[w] = {d: k.d, n: int(k.n, 0, 0, 99)};}
    const used = new Set(), ok = x => {const j = by.get(obj(x).id); if (!j || used.has(j.who) || o.met[j.who] === undefined || (j.perk ? (o.step[j.who] || 0) < main[j.who].length : j !== plan(j.who, o))) return null; return j;};
    for (const x of arr(s.hand)) {const j = ok(x); if (!j || o.hand.length >= CR.hand || !Number.isFinite(x.due) || !Number.isFinite(x.t)) continue; used.add(j.who); o.hand.push({id: j.id, t: x.t, due: Math.min(x.due, x.t + (j.days || 1) * 1440)});}
    for (const x of arr(s.offers)) {const j = ok(x); if (!j || !Number.isInteger(x.d)) continue; used.add(j.who); o.offers.push({id: j.id, d: x.d, src: x.src === 'meet' ? 'meet' : 'call'});}
    const c = obj(s.calls); if (Number.isInteger(c.d)) o.calls = {d: c.d, n: int(c.n, CR.calls), m: int(c.m, -1, -1, 1439)};
    o.msgs = arr(s.msgs).filter(x => WHO.includes(obj(x).who) && typeof x.t === 'string' && Number.isFinite(x.at)).map(x => ({i: int(x.i), at: x.at, who: x.who, t: x.t})).slice(-CR.msgs);
    for (const x of o.msgs) o.mid = Math.max(o.mid, x.i); o.read = Math.min(o.read, o.mid); return o;
  }
  // 熟人好处那件今天能不能派（d 不给就不算）
  function perkOK(w, d, s = S) {const j = PK[w]; if (!j || d === undefined || (s.step[w] || 0) < main[w].length) return false; const k = s.pk[w]; return !k || (k.d === d ? k.n < (j.perk.daily || 1) : d - k.d >= (j.perk.every || 1));}
  // 这个人下一件该派什么（不管现在能不能派）；给了 d：隔几天才有一件的好处活（every ≥ 2，老陈）到了就先给；天天有的（海生伯）当面碰到先给，打电话等普通活没到日子、或今天已经问过一次再给
  function plan(w, s = S, d, meet = false) {if (perkOK(w, d, s) && (meet || PK[w].perk.every >= 2 || (s.next[w] ?? -1) > d || s.asked[w] === d)) return PK[w]; const n = s.step[w] || 0; return n < main[w].length ? main[w][n] : rep[w].length ? rep[w][(s.reps[w] || 0) % rep[w].length] : null;}
  const done = w => (S.step[w] || 0) >= main[w].length, met = w => S.met[w] !== undefined, mine = w => S.hand.find(h => by.get(h.id).who === w), offer = w => S.offers.find(f => by.get(f.id).who === w);
  const say = (w, t, now) => {S.msgs.push({i: ++S.mid, at: now, who: w, t}); if (S.msgs.length > CR.msgs) S.msgs.shift();};
  function meet(w, now) {if (!D.people[w] || met(w)) return false; S.met[w] = dayOf(now); say(w, D.people[w].hi, now); return true;}
  // 现在能不能派：'' 能；否则是原因
  function why(w, d, credit, meet = false) {const j = plan(w, S, d, meet); return !met(w) ? 'met' : mine(w) ? 'hand' : !j ? 'none' : !j.perk && (S.next[w] ?? -1) > d ? 'wait' : credit < (j.need || 0) ? 'credit' : '';}
  function put(w, d, src, now) {const j = plan(w, S, d, src === 'meet'); S.offers.push({id: j.id, d, src}); if (!j.perk) S.asked[w] = d; /* 好处活不算问过：不接，当天还能问普通活 */ say(w, j.say, now); return j;}
  // 来电话：隔一会儿问一次。quiet = 正在开车、坐船、玩别的、看剧情，只进消息不响铃。返回 {job, ring} 或 null
  function tick({now, credit, quiet = false}) {
    const d = dayOf(now), m = minOf(now); S.offers = S.offers.filter(f => d - f.d <= 1);
    if (S.calls.d !== d) S.calls = {d, n: 0, m: -1};
    if (S.calls.n >= CR.calls || m < CR.from || m > CR.to || S.hand.length >= CR.hand || (S.calls.m >= 0 && m - S.calls.m < CR.gap)) return null;
    const L = WHO.filter(w => !why(w, d, credit) && !offer(w) && S.asked[w] !== d && S.met[w] !== d).sort((a, b) => (S.asked[a] ?? -1) - (S.asked[b] ?? -1)); if (!L.length) return null;
    S.calls.n++; S.calls.m = m; return {job: put(L[0], d, 'call', now), ring: !quiet};
  }
  // 当面碰到：不算电话，但同一个人一天只问一次
  function bump(w, now, credit) {const d = dayOf(now), p = plan(w, S, d, true); let f = offer(w); if (f && p?.perk && !by.get(f.id).perk && !why(w, d, credit, true)) {S.offers = S.offers.filter(o => o !== f); f = null;}   // 当面碰到：电话里那件普通活先放一边，先给好处活
    if (f) return by.get(f.id); if (why(w, d, credit, true) || (S.asked[w] === d && !p.perk) || S.hand.length >= CR.hand) return null; return put(w, d, 'meet', now);}   // 熟人好处那件一天能有几件，当面可以再问
  const can = id => {const j = by.get(id); return !j || !S.offers.some(f => f.id === id) ? 'gone' : S.hand.length >= CR.hand ? 'full' : mine(j.who) ? 'hand' : '';};
  function accept(id, now) {if (can(id)) return null; const j = by.get(id), h = {id, t: now, due: now + (j.days || 1) * 1440}; S.offers = S.offers.filter(f => f.id !== id); S.hand.push(h); return h;}
  const refuse = id => {const f = S.offers.find(o => o.id === id), j = by.get(id); if (!f) return false; S.offers = S.offers.filter(o => o.id !== id); if (j.perk) S.pk[j.who] = {d: f.d, n: 99}; return true;};   // 好处活不接：这一轮不再问
  const off = id => {const i = S.hand.findIndex(h => h.id === id); return i < 0 ? null : S.hand.splice(i, 1)[0];};
  function finish(id, now) {
    const h = S.hand.find(x => x.id === id); if (!h || now > h.due) return null; off(id);
    const j = by.get(id), w = j.who, d = dayOf(now), o = {job: j, money: j.r.money, credit: j.r.credit, gift: '', scene: null};
    if (j.perk) {const k = S.pk[w]; S.pk[w] = {d, n: k && k.d === d ? k.n + 1 : 1};} else if (j.rep) {S.reps[w] = (S.reps[w] || 0) + 1; S.next[w] = d + CR.again;} else {S.step[w] = (S.step[w] || 0) + 1; S.next[w] = d + (done(w) ? CR.again : CR.rest); o.scene = j.scene || null; if (done(w) && j.gift && !S.kept[w]) {S.kept[w] = 1; o.gift = j.gift;}}
    say(w, j.done, now); return o;
  }
  // 自己退掉
  const rest = (j, now) => {if (j.perk) S.pk[j.who] = {d: dayOf(now), n: 99}; else S.next[j.who] = dayOf(now) + CR.rest;};   // 熟人好处那件退了、过期了，当天不再给
  function drop(id, now) {if (!off(id)) return null; const j = by.get(id); rest(j, now); return {job: j, credit: j.contract ? -CR.fail : 0};}
  // 过期的一次收掉
  function expire(now) {const L = S.hand.filter(h => now > h.due); return L.map(h => {off(h.id); const j = by.get(h.id); rest(j, now); say(j.who, j.contract ? '货没等到，这次扣你一点信用。下回接得下再接。' : '没等到你，我自己处理了，不要紧。', now); return {job: j, credit: j.contract ? -CR.fail : 0};});}
  // 沈先生熟了以后：每天一件旧物，按日子挑地方；先说（tip），说过才能捡（pick），一天一件
  const findOf = d => FIND.length ? FIND[((d * 2654435761) >>> 0) % FIND.length] : null;
  function tip(now) {const d = dayOf(now), f = findOf(d); if (!f || !done('shen') || S.tip === d) return null; S.tip = d; say('shen', `今天${f.where}那边有一件${f.n}，我腿脚慢，你先去拿。去晚了就让人捡走了。`, now); return f;}
  function pick(now) {const d = dayOf(now), f = findOf(d); if (!f || !done('shen') || S.tip !== d || S.got === d) return null; S.got = d; return f;}
  const unread = () => S.msgs.filter(x => x.i > S.read).length, seen = () => {S.read = S.mid;};
  return {S, D, by, WHO, main, rep, PK, FIND, findOf, tip, pick, perkOK, plan, why, done, met, mine, offer, meet, say, tick, bump, can, accept, refuse, finish, drop, expire, unread, seen};
}
