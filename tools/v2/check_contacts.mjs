// 会找你的人检查：node tools/v2/check_contacts.mjs
// 查数据（每人 5 件 + 2 件普通活、坐标由 check_taskpoints.mjs --contacts 查）、规则（电话、在手、期限、门槛、不重复领钱、坏存档）、每分钟收入 10～20 元
import fs from 'fs';
import {makeContacts, CR} from '../../v2/contacts_core.js';
const C0 = () => makeContacts(JSON.parse(fs.readFileSync(new URL('../../v2/data/content/contacts.json', import.meta.url), 'utf8')));
const read = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/content/' + p, import.meta.url), 'utf8')), D = read('contacts.json'), ST = read('story.json'), TR = read('trade.json');
const must = (v, t) => {if (!v) {console.error('✗ ' + t); process.exitCode = 1;}}, copy = x => JSON.parse(JSON.stringify(x)), at = (d, h, m = 0) => d * 1440 + h * 60 + m;

// ---- 数据 ----
const ids = new Set(), steps = new Set(ST.chapters.flatMap(c => c.steps.map(s => s.id)));
for (const w in D.people) {const p = D.people[w], J = D.jobs.filter(j => j.who === w);
  must((ST.who[w] || '').startsWith(p.n + ' · ' + p.role), `${p.n} 的名字或身份和主线不一样`); must(p.met.every(s => steps.has(s)), p.n + ' 认识的那一步主线里没有');
  must(J.filter(j => !j.rep && !j.perk).length === CR.main && J.filter(j => j.rep).length === 2 && J.filter(j => j.perk).length <= 1, p.n + ' 不是 5 件活加 2 件普通活'); const z = J.filter(j => !j.rep && !j.perk).at(-1); must(z.gift && z.scene?.length >= 3 && z.scene.every(l => l[0] === 'me' || l[0] === w), p.n + ' 最后一件缺剧情或纪念品');}
for (const j of D.jobs) {must(!ids.has(j.id), '编号重复 ' + j.id); ids.add(j.id); must(j.say && j.done && j.t && j.days > 0 && j.r.money > 0 && j.r.credit > 0, j.id + ' 缺内容'); must(!j.contract || j.need >= CR.gates.contract, j.id + ' 合同没设门槛');
  const bag = new Set(); for (const s of j.steps) {must(s.t && (s.k === 'back' || Array.isArray(s.at)), j.id + ' 步骤缺说明或坐标'); if (s.need) {must(bag.has(s.need), `${j.id} 要交「${s.need}」，前面没拿到`); bag.delete(s.need);} if (s.get) bag.add(s.get);} must(!bag.size, j.id + ' 有东西没交出去');}

// ---- 每分钟收入：路程直线 × 1.35；跑步 5.2 米/秒、开车 12.5 米/秒、轮渡另加 3 分钟、扣单程票 35；每一步加操作时间。从找上门的地方算起，起头那段路按走 400 米 / 开 1 公里算 ----
const V = {walk: 5.2, car: 12.5, ferry: 5.2}, OP = {go: .25, back: .25, find: 1, photo: .5, ev: .5}, SM = TR.places.find(p => p.id === 'sm'), R = TR.rule, rows = [];
const unit = (g, p) => {const G = TR.goods.find(x => x.id === g), i = TR.places.findIndex(x => x.id === p); return G.p * Math.max(R.lo, Math.min(R.hi, 1 + (G.k[i] - 1) * R.spread));};
for (const j of D.jobs) {
  let p = null, m = (j.by === 'car' ? 1000 / 12.5 : 400 / 5.2) / 60, side = 0; const home = D.people[j.who].at, v = V[j.by];
  for (const s of j.steps) {let q = s.k === 'back' ? home : s.at;
    if (s.min) {m += s.min; side += s.side;} else if (s.goods) {const f = TR.places.find(x => x.id === s.from), d = Math.hypot(f.x - SM.x, f.z - SM.z) * 1.35 / 12.5 / 60; m += d + 1.5; for (const g in s.goods) for (let k = 0; k < s.goods[g]; k++) side += unit(g, 'sm') * (1 - R.impact * k) * R.sell - unit(g, s.from) * (1 + R.impact * k) * R.buy;}
    else {if (p) m += Math.hypot(q[0] - p[0], q[1] - p[1]) * 1.35 / v / 60; m += OP[s.k]; if (s.items) {let a = q, L = s.items.map(i => i.at); m += L.reduce((t, b) => {const r = Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; return t + r * 1.2 / 5.2 / 60;}, 0); q = a;}}
    p = q;}
  if (j.by === 'ferry') side -= 35, m += 3 - Math.hypot(130, 1100) * 1.35 / 5.2 / 60; const rate = (j.r.money + side) / m; rows.push(`${j.id.padEnd(7)} ${m.toFixed(1).padStart(5)} 分  ¥${String(j.r.money).padStart(3)}${side ? ' + 货 ' + Math.round(side) : ''} → 每分钟 ${rate.toFixed(1)}`); must(rate >= 10 && rate <= 20, `${j.id} 每分钟 ${rate.toFixed(1)} 元，不在 10～20`);
  if (j.contract && j.steps[0].goods) {const b = Object.entries(j.steps[0].goods).reduce((t, [g, n]) => t + unit(g, 'sm') * n * .2, 0); must(j.r.money >= b * .75 && j.r.money <= b * 1.35 + 25, `${j.id} 补贴 ${j.r.money}，两成应该约 ${b.toFixed(0)}`);}
}
if (process.argv.includes('-v')) console.log(rows.join('\n'));

// ---- 没认识不来电话；每天最多两个；忙的时候只进消息 ----
{const C = makeContacts(D); for (let m = at(1, 0); m < at(2, 0); m += 5) must(!C.tick({now: m, credit: 999}), '没认识就来电话');
  for (const w of C.WHO) must(C.meet(w, at(1, 12)) && !C.meet(w, at(1, 13)), '认识应该只算一次'); must(C.unread() === C.WHO.length, '打招呼的消息没进来'); C.seen(); must(!C.unread(), '看过还显示没看');
  for (let m = at(1, 12); m < at(2, 0); m += 5) must(!C.tick({now: m, credit: 999}), '刚认识当天就来电话');
  for (let d = 2; d < 9; d++) {let n = 0, t = -999; for (let m = at(d, 0); m < at(d + 1, 0); m += 5) {const r = C.tick({now: m, credit: 999, quiet: d % 2 === 0}); if (!r) continue; n++; const h = m % 1440; must(h >= CR.from && h <= CR.to, '半夜来电话'); must(m - t >= CR.gap, '两个电话挨太近'); t = m; must(r.ring === (d % 2 !== 0), '忙的时候还响铃'); must(C.offer(r.job.who).id === r.job.id, '来电没进列表');} must(n <= CR.calls, `第 ${d} 天来了 ${n} 个电话`); must(n > 0, `第 ${d} 天没人找`);}}

// ---- 同时最多三件；一个人同时只派一件；接了的不能再接 ----
{const C = makeContacts(D); for (const w of C.WHO) C.meet(w, at(0, 9)); const now = at(1, 9), J = C.WHO.map(w => C.bump(w, now, 0)); must(J.every(Boolean), '当面没有派活'); must(C.bump('cai', now, 0) === J[0], '当面再问应该还是同一件');
  for (let i = 0; i < 3; i++) must(C.accept(J[i].id, now), '接不了'); must(C.can(J[3].id) === 'full' && !C.accept(J[3].id, now), '第四件也接下了'); must(!C.accept(J[0].id, now), '同一件接了两次'); must(C.S.hand.length === 3, '在手件数不对');
  must(!C.tick({now: at(2, 9), credit: 999}), '手上满了还来电话');}

// ---- 做完领一次；刷新（存档来回）不能再领；退掉、过期都没有钱 ----
{let C = makeContacts(D), paid = 0; C.meet('cai', at(0, 9)); const j = C.bump('cai', at(1, 9), 0); C.accept(j.id, at(1, 9)); const mid = copy(C.S); C = makeContacts(D, mid); must(C.S.hand.length === 1, '读档以后手上的活没了');
  const r = C.finish(j.id, at(1, 10)); paid += r.money; must(!C.finish(j.id, at(1, 10)), '同一件领了两次'); C = makeContacts(D, copy(C.S)); must(!C.finish(j.id, at(1, 10)) && !C.accept(j.id, at(1, 10)), '刷新以后又能领'); must(paid === j.r.money && C.S.step.cai === 1, '钱或进度不对');
  must(!C.bump('cai', at(1, 11), 0), '当天又派一件'); const k = C.bump('cai', at(2, 9), 0); must(k.id === 'cai2', '第二天应该派下一件'); C.accept(k.id, at(2, 9)); const q = C.drop(k.id, at(2, 10)); must(q.credit === 0 && !C.finish(k.id, at(2, 10)), '退掉以后还能领'); must(C.bump('cai', at(3, 9), 0).id === 'cai2', '退掉的活第二天没再来');
  C.accept('cai2', at(3, 9)); must(!C.expire(at(4, 8)).length, '没到期就收掉'); must(!C.finish('cai2', at(4, 10)), '过期还能领'); const e = C.expire(at(4, 10)); must(e.length === 1 && e[0].credit === 0 && !C.expire(at(4, 11)).length, '过期应该只收一次');}

// ---- 信用分门槛、合同扣分 ----
{const C = makeContacts(D, {met: {zhou: 0}, step: {zhou: 2}}); must(C.why('zhou', 1, 29) === 'credit' && !C.bump('zhou', at(1, 10), 29), '29 分就给合同'); const j = C.bump('zhou', at(1, 10), 30); must(j?.contract, '30 分没给合同'); C.accept(j.id, at(1, 10)); must(C.drop(j.id, at(1, 11)).credit === -CR.fail, '退合同没扣分');
  C.bump('zhou', at(2, 10), 30); C.accept(j.id, at(2, 10)); const e = C.expire(at(4, 11)); must(e[0].credit === -CR.fail, '合同过期没扣分');}

// ---- 每人从头做到尾：五件、纪念品一次，之后每三天一件普通活（熟人好处那件另算）----
for (const w of Object.keys(D.people)) {let C = makeContacts(D), got = [], gifts = [], d = 1; C.meet(w, at(0, 9)); for (; d < 40; d++) {C = makeContacts(D, copy(C.S)); let j = C.bump(w, at(d, 9), 100); if (j?.perk) {C.refuse(j.id); j = C.bump(w, at(d, 10), 100);} if (!j) continue; must(C.accept(j.id, at(d, 9)), '接不了 ' + j.id); const r = C.finish(j.id, at(d, 12)); got.push([d, j.id]); if (r.gift) {gifts.push(r.gift); must(r.scene, '最后一件没有剧情');}}
  must(got.slice(0, 5).map(g => g[1]).join() === C.main[w].map(j => j.id).join(), w + ' 五件顺序不对'); must(gifts.length === 1, w + ' 纪念品应该一件'); must(C.done(w), w + ' 没算熟人'); for (let i = 5; i < got.length; i++) {must(C.PK[w] ? got[i][0] - got[i - 1][0] >= CR.again : got[i][0] - got[i - 1][0] === CR.again, w + ' 普通活不是三天一件'); must(C.by.get(got[i][1]).rep, w + ' 后面派的不是普通活');} if (C.PK[w]) must(got.length > 6, w + ' 好处活不接，普通活也不来了');}

// ---- 熟人好处：做完五件才有；老陈隔两天一件、海生伯一天最多两件；退掉当天不再给；刷新不能多领 ----
for (const w of C0().WHO) {const j = C0().PK[w]; if (!j) continue; must(j.perk.every >= 1 && j.perk.daily >= 1 && !j.contract, j.id + ' 好处活缺节奏');
  let C = makeContacts(D, {met: {[w]: 0}, step: {[w]: 4}}); must(!C.perkOK(w, 1) && C.bump(w, at(1, 9), 100)?.id !== j.id, w + ' 没熟就给了好处活');
  C = makeContacts(D, {met: {[w]: 0}, step: {[w]: CR.main}, next: {[w]: 99}}); const done = [];
  for (let d = 1; d < 15; d++) for (const h of [9, 11, 13, 15]) {C = makeContacts(D, copy(C.S)); const k = C.bump(w, at(d, h), 100); if (!k) continue; must(k.id === j.id, w + ' 熟了以后在等普通活的日子派了别的'); C.accept(k.id, at(d, h)); const r = C.finish(k.id, at(d, h + 1)); must(r && r.money === j.r.money, '好处活钱不对'); must(!C.finish(k.id, at(d, h + 1)), '好处活领了两次'); done.push(d);}
  const per = {}; for (const d of done) per[d] = (per[d] || 0) + 1; must(Object.values(per).every(n => n <= j.perk.daily), w + ' 一天超过上限'); const ds = Object.keys(per).map(Number); for (let i = 1; i < ds.length; i++) must(ds[i] - ds[i - 1] >= j.perk.every, w + ' 好处活来得太勤'); must(ds.length >= Math.floor(14 / j.perk.every) - 1, w + ' 好处活来得太少');
  {const E = makeContacts(D, {met: {[w]: 0}, step: {[w]: CR.main}, next: {[w]: 0}}), a = E.tick({now: at(1, 9), credit: 100})?.job; if (j.perk.every >= 2) must(a?.id === j.id, w + ' 隔几天的好处活到了应该先打电话'); else {must(a?.rep, w + ' 打电话应该先给到了日子的普通活'); must(E.bump(w, at(1, 10), 100)?.id === j.id && !E.offer(w)?.id?.endsWith('_a'), w + ' 当面碰到应该先给好处活'); E.refuse(j.id); must(!E.bump(w, at(1, 11), 100)?.perk, w + ' 好处活不接当天又给');}}
  C = makeContacts(D, {met: {[w]: 0}, step: {[w]: CR.main}, next: {[w]: 99}}); const k = C.bump(w, at(1, 9), 100); C.accept(k.id, at(1, 9)); C.drop(k.id, at(1, 10)); must(!C.bump(w, at(1, 11), 100), w + ' 退掉当天又给');}
// ---- 沈先生的旧物：熟了才说，一天一件，说过才能捡，读档不能再捡 ----
{must(D.finds?.length >= 5, '旧物点不到五个'); for (const f of D.finds) must(f.n && f.where && Array.isArray(f.at), '旧物缺内容 ' + f.n);
  let C = makeContacts(D, {met: {shen: 0}, step: {shen: 4}}); must(!C.tip(at(1, 8)) && !C.pick(at(1, 9)), '没熟就说旧物');
  C = makeContacts(D, {met: {shen: 0}, step: {shen: CR.main}}); must(!C.pick(at(1, 8)), '没说就能捡'); const f = C.tip(at(1, 8)); must(f && !C.tip(at(1, 9)), '一天说了两次'); must(C.pick(at(1, 9)) === f, '捡不到'); C = makeContacts(D, copy(C.S)); must(!C.pick(at(1, 10)), '读档以后又能捡'); must(C.tip(at(2, 8)), '第二天没有新的');
  const seen = new Set(); for (let d = 0; d < 60; d++) seen.add(C.findOf(d).n); must(seen.size >= 5, '旧物地点老是那几个');}

// ---- 要动手拿的货（ct_pick）：有地点、事件只认自己这件活 ----
for (const j of D.jobs) for (const s of j.steps) if (s.ev === 'ct_pick') must(Array.isArray(s.at) && s.eq === j.id && s.item && !s.get, j.id + ' 拿货那步写得不对');

// ---- 坏存档 ----
for (const bad of [null, 7, 'x', [], {hand: 'no', offers: 3, msgs: {}, met: [], calls: 'x'}, {met: {cai: 1, ghost: 2}, step: {cai: 99}, hand: [{id: 'cai1', t: 0, due: 1e9}, {id: 'nope'}]}, {met: {cai: 0, lin: 0, min: 0, zhou: 0}, hand: ['cai1', 'cai1', 'cai5', 'lin1', 'min1', 'zhou1'].map(id => ({id, t: 0, due: 9e9}))}, {met: {cai: 0}, step: {cai: -4}, hand: [{id: 'cai1', t: NaN, due: null}], offers: [{id: 'cai1', d: 'x'}], msgs: [{who: 'cai'}, null]}]) {
  const C = makeContacts(D, bad); must(C.S.hand.length <= CR.hand, '坏存档在手超过三件'); must(new Set(C.S.hand.map(h => C.by.get(h.id).who)).size === C.S.hand.length, '坏存档同一个人两件'); for (const h of C.S.hand) must(h.due - h.t <= 1440 * 3, '坏存档期限太长'); C.tick({now: at(3, 9), credit: 0}); C.expire(at(90, 0)); must(!C.S.hand.length, '坏存档清不掉'); JSON.stringify(C.S);}

if (!process.exitCode) console.log(`会找你的人检查通过：${Object.keys(D.people).length} 位，${D.jobs.length} 件活`);
