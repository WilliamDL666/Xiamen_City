// 外包文案接入（总策划 2026-12-03）：读 v2/data/content/ 下 4 个 JSON，挂到 ctx.content 和 window.xmContent
//   1_邮轮广播稿.json → cruise_broadcast.json：ctx.content.cruise（给以后的邮轮玩法 cruise_ride.js 用）
//   2_美食小故事.json → food_story.json：美食图鉴卡片显示小故事；第一次吃到时弹一条小提示
//   3_任务人物.json  → npc.json：手机任务 App 里发布人说一句台词
//   4_每日委托.json  → daily_extra.json：每天多抽 1 条进每日委托池
// 第二批（12-03）：tips.json 加载小知识（index.html 自己读）；metro_intro.json 地铁报站「下一站」的车站介绍 + 换乘；guide_more.json 景点卡片的看点和小贴士
// 文件不存在或格式不对：什么都不做，游戏照旧（只在控制台打一行提示）
const BASE = 'data/content/';
const load = name => fetch(BASE + name, {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null);
const EAT_OK = /^(scm|hst|tsd|hlj|ywt|rz|mxh|jmy|bb|jch|yb|sgt|zwx|mc|mjg|hxz|yrz)$/;   // 每日委托「吃」只认小吃店卖的
const BUY_OK = /^(xb|yp|tea|nzt|fls|card)$/;
const MS = ['镇海路', '中山公园', '将军祠', '文灶', '湖滨东路', '莲坂', '莲花路口', '吕厝'];
const clip = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n) : s;

export function makeContent(ctx) {
  const C = {cruise: null, food: {}, npc: {}, daily: [], metro: {}, guide: {}, ready: false};
  ctx.content = C; window.xmContent = C;

  // 美食小故事：id → {story, how, shops}
  C.foodStory = id => C.food[id] || null;
  // 地铁：车站介绍按游戏天数轮换（同一站同一天固定一句，报站时不会闪）；换乘只写真实线路
  const gameDay = () => {const G = window.__v2 && window.__v2.ride && window.__v2.ride.G; return G && typeof G.min === 'number' ? Math.floor(G.min / 1440) : 0;};
  C.metroIntro = name => {const o = C.metro[name], L = o && o.intro; return Array.isArray(L) && L.length ? clip(L[(gameDay() + name.length) % L.length], 26) : '';};
  C.metroTransfer = name => {const o = C.metro[name]; return o && o.transfer ? clip(o.transfer, 12) : '';};
  // 景点卡片：{see: [3 条], tip}
  C.guideMore = n => C.guide[n] || null;
  // 任务人物台词：按名字 + 身份找（「小鹭」有两个身份）；done = 任务已完成用 done 台词，否则用 give
  C.npcLine = (name, role, done, seed = 0) => {
    const p = Object.values(C.npc).find(x => x && x.name === name && (!role || x.role === role)) || Object.values(C.npc).find(x => x && x.name === name);
    const L = p && (done ? p.done : p.give);
    return Array.isArray(L) && L.length ? clip(L[Math.abs(seed) % L.length], 40) : '';
  };
  // 每日委托：rnd(k) 是当天固定的随机数，stamped = 已盖过的章（跳过）；返回 0～1 条，形状和 game.js 里的委托一样
  C.dailyPick = (rnd, stamped = {}) => {
    const ok = C.daily.filter(o => !(o.k === 'stamp' && stamped[o.target]));
    if (!ok.length) return [];
    const o = ok[Math.floor(rnd(31) * ok.length) % ok.length];
    return [o];
  };

  function normDaily(o) {
    if (!o || typeof o !== 'object' || !o.t) return null;
    const base = {t: clip(o.t, 18), d: clip(o.d, 40), r: Math.max(10, Math.min(100, +o.r || 30)), who: o.who || ''};
    switch (o.k) {
      case 'taxi': case 'food': return Object.assign(base, {k: o.k, n: Math.max(1, Math.min(4, +o.n || 2))});
      case 'cable': case 'ferry': return Object.assign(base, {k: o.k, n: 1});
      case 'eat': return EAT_OK.test(o.target) ? Object.assign(base, {k: 'eat', target: o.target, n: 1}) : null;
      case 'buy': return BUY_OK.test(o.target) ? Object.assign(base, {k: 'buy', target: o.target, n: Math.max(1, Math.min(3, +o.n || 1))}) : null;
      case 'stamp': return o.target ? Object.assign(base, {k: 'stamp', target: o.target, n: 1, atn: o.target}) : null;
      case 'metro': {
        const [a, b] = String(o.target || '').split('→'), ia = MS.indexOf(a), ib = MS.indexOf(b);
        return ia >= 0 && ib >= 0 && Math.abs(ia - ib) >= 2 ? Object.assign(base, {k: 'metro', target: a + '→' + b, n: 1, atn: a + '站'}) : null;
      }
    }
    return null;
  }

  Promise.all(['cruise_broadcast.json', 'food_story.json', 'npc.json', 'daily_extra.json', 'metro_intro.json', 'guide_more.json'].map(load)).then(([cr, fs, np, dl, mt, gd]) => {
    if (cr && typeof cr === 'object') C.cruise = cr;
    if (Array.isArray(fs)) for (const f of fs) if (f && f.id) C.food[f.id] = {name: clip(f.name, 8), story: clip(f.story, 90), how: clip(f.how, 45), shops: Array.isArray(f.shops) ? f.shops.slice(0, 3) : []};
    if (np && typeof np === 'object') C.npc = np;
    if (Array.isArray(dl)) C.daily = dl.map(normDaily).filter(Boolean);
    if (mt && typeof mt === 'object') C.metro = mt;
    if (gd && typeof gd === 'object') for (const [k, v] of Object.entries(gd)) if (v && Array.isArray(v.see)) C.guide[k] = {see: v.see.slice(0, 3).map(x => clip(x, 24)), tip: clip(v.tip, 30)};
    C.ready = true;
    console.log('外包文案', {邮轮: !!C.cruise, 美食: Object.keys(C.food).length, 人物: Object.keys(C.npc).length, 委托: C.daily.length, 地铁站: Object.keys(C.metro).length, 景点看点: Object.keys(C.guide).length});
    ctx.emit && ctx.emit('content');
  });

  // 第一次吃到某样东西：弹一条小故事（每样只弹一次，记在 xm.storySeen）
  const seen = (() => {try {return JSON.parse(localStorage.getItem('xm.storySeen') || '{}');} catch (e) {return {};}})();
  ctx.on && ctx.on('eat', id => {
    const s = C.food[id];
    if (!s || !s.story || seen[id]) return;
    seen[id] = 1; try {localStorage.setItem('xm.storySeen', JSON.stringify(seen));} catch (e) {}
    if (ctx.toast) ctx.toast('📖 ' + (s.name || '美食小故事'), s.story);
  });
  return C;
}
