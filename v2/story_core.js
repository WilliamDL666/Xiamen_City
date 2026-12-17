// 主线《阿嬷的明信片》的规则（任务书 docs/任务书_1217_主线和玩法串联.md 第一节，剧本 data/content/story.json）
// 这里只管「到哪一步、算不算做到、奖励发没发、开放了什么」，不碰界面和场景，node 里能直接用假消息走完 40 步（tools/v2/check_story_flow.mjs）
//
// 存档 xm.story：{v, at 现在哪一步, count 这一步做了几次, done 做完的, rewarded 领过奖的, helped 用掉的帮忙钱, choice 'skip' | 'fresh', all 全部显示, old 以前玩过, tally 结局用的次数, seen 看过的章末}
// 目标 g.k：arrive 走到、talk 说话、ev 玩法消息、any 一个就行、all 都要、scene 专门的一小段
const END = 'END';
export const CHAPTER_OPEN = {c2: ['play'], c7: ['biz']};                     // 章节一开始就开放的（不挂在某一步上）
const STATE = new Set(['home_buy', 'vehicle_buy', 'biz_buy', 'job_level']);   // 「已经有了」就不能再做一遍的，什么时候都直接算过，不然会卡死
const TALLY = {driver: {taxi_done: 1, food_done: 1}, boss: {job_shift: 1.5, biz_buy: 12}, trader: {trade_trip: 2}, guide: {stamp: .4, job_tour_done: 3, postcard: 1}, player: {sport: 1.5}};
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

export function flatten(data) {
  const out = []; data.chapters.forEach((c, ci) => c.steps.forEach((s, si) => out.push(Object.assign({}, s, {ch: c.n, cid: c.id, ci, si, first: si === 0, last: si === c.steps.length - 1})))); return out;
}
// 坏了也能接着玩：认得的步骤留下，「现在哪一步」不对就从有记录的最后一步往后接
export function repair(raw, steps) {
  const ids = new Set(steps.map(s => s.id)), keep = o => {const r = {}; if (isObj(o)) for (const k of Object.keys(o)) if (ids.has(k) && o[k]) r[k] = 1; return r;};
  const S = {v: 1, at: steps[0].id, count: {}, done: {}, rewarded: {}, helped: {}, choice: 'skip', all: false, old: false, tally: {}, seen: {}, fin: '', kept: {}};
  if (!isObj(raw)) return S;
  S.done = keep(raw.done); S.rewarded = Object.assign(keep(raw.rewarded), S.done);          // 做完过的一律当领过，宁可少发不重发
  S.helped = keep(raw.helped);
  S.choice = raw.choice === 'fresh' ? 'fresh' : 'skip'; S.all = raw.all === true; S.old = raw.old === true;
  if (isObj(raw.tally)) for (const k of Object.keys(TALLY)) if (raw.tally[k] > 0 && isFinite(raw.tally[k])) S.tally[k] = +raw.tally[k];
  if (typeof raw.fin === 'string') S.fin = raw.fin; if (isObj(raw.kept)) for (const k of Object.keys(raw.kept)) if (raw.kept[k]) S.kept[k] = 1;
  if (isObj(raw.seen)) for (const k of Object.keys(raw.seen)) if (raw.seen[k]) S.seen[k] = 1;
  let last = -1; steps.forEach((s, i) => {if (S.done[s.id]) last = i;});
  const next = last + 1 < steps.length ? steps[last + 1].id : END;
  if (raw.at === END ? last === steps.length - 1 : ids.has(raw.at) && !S.done[raw.at]) S.at = raw.at; else S.at = next;
  if (S.at === raw.at && isObj(raw.count)) for (const k of Object.keys(raw.count)) if (raw.count[k] > 0 && isFinite(raw.count[k])) S.count[k] = Math.floor(raw.count[k]);
  return S;
}

// hooks：save(存档)、has(ev, match) 已经有了吗、did(g) 以前做过吗、price(房子) 价格、
//        pay(钱, 步骤)、onDone(步骤, {auto})、onStep(步骤)、onEnd(结局, {shift})：通关时叫一次；通关后换了主业再叫一次（shift）
export function makeStoryCore(data, raw, hooks = {}) {
  const steps = flatten(data), idx = new Map(steps.map((s, i) => [s.id, i])), S = repair(raw, steps), H = hooks;
  const call = (k, ...a) => {try {return H[k] ? H[k](...a) : undefined;} catch (e) {console.error('主线 · ' + k, e);}};
  const save = () => call('save', S), cur = () => S.at === END ? null : steps[idx.get(S.at)] || null;

  function match(g, v) {
    const m = g.match;
    if (g.ev === 'outfit' && v == null) return false;             // 换回原来的衣服也会发一次空的
    if (!m) return true;
    return Object.keys(m).every(k => k === 'arg' ? v === m.arg : k === 'min_lv' ? +String(v).split(':')[1] >= m.min_lv : k === 'min_price' ? +call('price', v) >= m.min_price : isObj(v) && v[k] === m[k]);
  }
  // 目标树里每个叶子一个计数，键是它的位置（单个目标是 'g'，of 里的是 'g0'、'g1'）
  const each = (g, f, p = 'g') => g.of ? g.of.forEach((x, i) => each(x, f, p + i)) : f(g, p);
  const need = g => g.k === 'ev' ? g.n || 1 : 1;
  function leafOK(g, p) {
    if ((S.count[p] || 0) >= need(g)) return true;
    if (g.k === 'ev' && STATE.has(g.ev) && call('has', g.ev, g.match || {})) return true;
    return S.choice === 'skip' && S.old && !!call('did', g);
  }
  const ok = (g, p = 'g') => g.k === 'all' ? g.of.every((x, i) => ok(x, p + i)) : g.k === 'any' ? g.of.some((x, i) => ok(x, p + i)) : leafOK(g, p);
  // 给追踪卡看的进度
  function progress(s = cur()) {
    if (!s) return {c: 0, n: 1}; const g = s.g;
    if (g.k === 'all') return {c: g.of.filter((x, i) => ok(x, 'g' + i)).length, n: g.of.length};
    if (g.k === 'any') {let b = {c: 0, n: 1}; g.of.forEach((x, i) => {const o = {c: Math.min(need(x), S.count['g' + i] || 0), n: need(x)}; if (!i || o.c / o.n > b.c / b.n) b = o;}); return b;}
    return {c: Math.min(need(g), S.count.g || 0), n: need(g)};
  }
  // 现在该做的那个叶子（all 里第一个没做到的；any 里第一个）
  function leaf(s = cur()) {
    if (!s) return null; let g = s.g, p = 'g';
    while (g.of) {const i = g.k === 'all' ? Math.max(0, g.of.findIndex((x, j) => !ok(x, p + j))) : 0; p += i; g = g.of[i];}
    return g;
  }
  let busy = false;
  function settle() {                                             // 一步做到了就往后接；后面的也已经做到的一起过
    if (busy) return; busy = true;
    const passed = [];
    try {
      for (let guard = 0; guard < steps.length + 1; guard++) {
        const s = cur(); if (!s || !ok(s.g)) break;
        const auto = !Object.keys(S.count).length, i = idx.get(s.id), pay = !S.rewarded[s.id];
        S.done[s.id] = 1; S.rewarded[s.id] = 1; S.count = {}; S.at = i + 1 < steps.length ? steps[i + 1].id : END;
        save();                                                   // 先记完成再发钱：钱包记账会刷新手机，不能重入后重复发
        if (pay && s.r) call('pay', s.r, s);
        passed.push(s); call('onDone', s, {auto, paid: pay ? s.r : 0});
        if (S.at === END) {S.fin = ending().id; save(); call('onEnd', ending(), {shift: false});}
      }
    } finally {busy = false;}
    if (passed.length && cur()) call('onStep', cur(), {passed});
    return passed;
  }
  function hit(f) {
    const s = cur(); if (!s) return false; let ch = false;
    each(s.g, (g, p) => {if ((S.count[p] || 0) < need(g) && f(g)) {S.count[p] = (S.count[p] || 0) + 1; ch = true;}});
    if (ch) {save(); if (!ok(s.g)) call('onCount', s, progress(s)); settle();}
    return ch;
  }
  function ending() {let b = data.endings[0], bv = -1; for (const e of data.endings) {const v = S.tally[e.id] || 0; if (v > bv) {bv = v; b = e;}} return b;}

  const opened = () => {const s = new Set(); const i = S.at === END ? steps.length : idx.get(S.at);
    steps.forEach((x, k) => {if ((k <= i || S.done[x.id]) && x.unlock) x.unlock.forEach(u => s.add(u)); if (k <= i && x.first) (CHAPTER_OPEN[x.cid] || []).forEach(u => s.add(u));}); return s;};
  // 帮忙钱（story.json 的 help：老沈垫招牌钱、林阿姨请船票）：只在走到那一步时有，用一次就没了；以前领过这步奖励的、从头体验的都不再给
  const help = id => {const s = cur(); return s && s.id === id && s.help > 0 && !S.rewarded[id] && !S.helped[id] ? s.help : 0;};
  const takeHelp = id => {const n = help(id); if (n) {S.helped[id] = 1; save();} return n;};
  return {
    steps, S, cur, help, takeHelp, leaf, progress, settle, ending, opened,
    get index() {return S.at === END ? steps.length : idx.get(S.at);},
    event(ev, v) {for (const k of Object.keys(TALLY)) if (TALLY[k][ev]) {S.tally[k] = (S.tally[k] || 0) + TALLY[k][ev]; if (!busy) save();}
      if (S.at === END && S.fin && ending().id !== S.fin) {S.fin = ending().id; save(); call('onEnd', ending(), {shift: true});}   // 通关以后换了主业
      return hit(g => g.k === 'ev' && g.ev === ev && match(g, v));},
    arrive: n => hit(g => g.k === 'arrive' && g.at === n),
    talk: who => hit(g => g.k === 'talk' && g.who === who),
    scene: id => hit(g => g.k === 'scene' && g.id === id),
    wants(k) {const r = []; const s = cur(); if (s) each(s.g, (g, p) => {if (g.k === k && !leafOK(g, p)) r.push(g);}); return r;},
    showAll(on) {S.all = !!on; save();},
    seen(id) {S.seen[id] = 1; save();},
    keep(id) {if (S.kept[id]) return false; S.kept[id] = 1; save(); return true;},                    // 纪念品每样只给一次
    markOld() {S.old = true; S.all = true; save();},
    choose(c) {                                                   // 老玩家：fresh 从头体验（奖励不重发）、skip 跳过做过的
      S.choice = c === 'fresh' ? 'fresh' : 'skip';
      if (c === 'fresh') {S.at = steps[0].id; S.done = {}; S.count = {};}
      save(); if (!settle()?.length && cur()) call('onStep', cur(), {passed: []});
    },
  };
}
