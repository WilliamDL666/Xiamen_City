import {appIcon,appHeader} from './wave_art.js?v=1012';
import {installEgret,egretApp} from './egret_phone.js?v=1012-lu1';
import {invincible,setInvincible} from './protection.js?v=1012';
// 手机界面（UI设计 · 2026-12-03，用户：「打开手机就是手机的界面，然后委托就是有任务系统啥的」）
// 手机的开关、钱包 / 接单 / 印章这些页面的内容仍然在 game.js；任务数据和规则在 quest.js（玩法设计）。这里只管「长得像一部手机」：
//   · 机身外壳：挖孔摄像头、状态栏（游戏时间、信号、5G、电量）、底部横条（点了回主屏）、打开滑入 / 收起滑出、背后变暗虚化（不暂停游戏）
//   · 新主屏（ctx.phonePages.home）：时间小组件、追踪任务和应用图标
//   · 任务 App（ctx.phonePages.task）：主线 / 支线 / 每日委托 / 已完成 四个页签；每条任务有发布人、描述、步骤打勾、奖励、地点距离、「追踪」「前往」
//   · 设置 App（ctx.phonePages.settings）：声音、无限体力、无限金钱、昼夜
//   · 右侧追踪卡的「下一步」（xmUI.questNext）和折叠
// 样式在 ui.css「手机」一节。
import {NPC_ART} from './ui_art.js?v=1012';   // 发布人头像（assets/ui/npc/<key>.webp），没有的照旧用色块字
import {workHTML, workClick, workReset} from './workui.js?v=1012';   // 打工 App、上班提示、记分牌、下班结算（xmUI.workIn / workHud / workResult）
import {sportsHTML, sportsClick, sportsReset} from './sportsui.js?v=1012';
import {LIFE_PAGES, lifeClick, lifeReset} from './lifeui.js?v=1012';   // 第三期：网购、家居（摆放模式）、我的店（xmUI.placeMode），规则接 ctx.life   // 运动：计时牌、点球、投篮、节奏条、成绩弹窗（xmUI.sport*），手机「运动」App
const xmUI = window.xmUI = window.xmUI || {};
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const V = () => window.__v2, C = () => V() && V().ctx;
const hhmm = m => {m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');};
const clock = () => {const v = V(); return v && v.ride && v.ride.G ? v.ride.G.min : 480;};
const fmtD = d => d > 1000 ? (d / 1000).toFixed(1) + ' 公里' : Math.round(d) + ' 米';
const ls = {get(k, d) {try {const v = localStorage.getItem('xm.ui.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.ui.' + k, JSON.stringify(v));} catch (e) {}}};

// ================= 任务的展示数据：发布人、步骤 =================
// 发布人（占位头像：一个圆，里面一个字）。只是展示，不影响任务规则
const NPC = {
  guide: {n: '阿鹭', r: '新手向导', a: '鹭', c: '#ff7a45'}, chen: {n: '老陈', r: '鹭约车车队长', a: '陈', c: '#2f8fe0'}, qiang: {n: '阿强', r: '外卖站站长', a: '强', c: '#f5b81d'},
  ferry: {n: '林阿姨', r: '轮渡售票员', a: '林', c: '#16a6a0'}, car: {n: '小林', r: '车行店长', a: '车', c: '#6a5a9a'}, food: {n: '吃货小吴', r: '美食博主', a: '吴', c: '#e8612d'},
  qin: {n: '阿琴', r: '鼓浪屿导游', a: '琴', c: '#c8553d'}, gift: {n: '黄老板', r: '手信店老板', a: '黄', c: '#b07a2a'}, cable: {n: '小周', r: '索道站站务', a: '周', c: '#3a9be8'},
  fort: {n: '老许', r: '炮台讲解员', a: '许', c: '#5d6b7a'}, metro: {n: '地铁客服', r: '厦门地铁 1 号线', a: '铁', c: '#ff7300'}, city: {n: '小鹭', r: '城市生活委托', a: '委', c: '#21b38e'},
  stamp: {n: '小鹭', r: '文旅打卡活动', a: '章', c: '#d8473a'}, pc: {n: '阿杰', r: '帝景苑电竞房', a: '杰', c: '#7f5ae0'}, shop: {n: '店员', r: '世茂商场', a: '店', c: '#ff9a4d'}};
for (const k in NPC) NPC[k].k = k;   // 头像文件名 = 键名
const npcOf = (type, o) => {
  if (o && o.who && NPC[o.who]) return NPC[o.who];   // 外包文案：每日委托指定发布人
  if (type === 'main') {const k = (o.g && o.g.k) || ''; return k === 'taxi' ? NPC.chen : k === 'food' ? NPC.qiang : k === 'ferry' ? NPC.ferry : k === 'vehicle_buy' ? NPC.car : NPC.guide;}
  if (type === 'side') return {foodie: NPC.food, gly: NPC.qin, driver: NPC.chen, rider: NPC.qiang, gift: NPC.gift, cable: NPC.cable, fort: NPC.fort}[o.id] || NPC.city;
  const k = o.k; return {taxi: NPC.chen, food: NPC.qiang, ferry: NPC.ferry, cable: NPC.cable, eat: NPC.food, buy: NPC.gift, stamp: NPC.stamp, metro: NPC.metro, pcscore: NPC.pc}[k] || (/商场|为系|喜茶|罗森|泡泡玛特|书吧/.test(o.t) ? NPC.shop : NPC.city);
};
const avatar = p => NPC_ART.has(p.k) ? `<span class="av img" style="--c:${p.c}"><img src="../assets/ui/npc/${p.k}.webp" alt="${esc(p.n)}"></span>` : `<span class="av" style="--c:${p.c}">${esc(p.a)}</span>`;
// 目标步骤：按目标类型拆成 2–3 步，前面几步在有进度时打勾，最后一步显示 c / n
function stepsOf(k, place, c, n, done, near) {   // near：人已经在目的地附近（80 米内），「前往」那一步算打勾
  const go = place ? `前往${place}` : '', fin = (t) => ({t: n > 1 ? `${t}（${Math.min(c, n)} / ${n}）` : t, ok: done || c >= n});
  const pre = (...ts) => ts.filter(Boolean).map(t => ({t, ok: done || c > 0 || (near && t === go)}));
  switch (k) {
    case 'arrive': return [{t: go || '前往目的地', ok: done || c >= n}];
    case 'eat': return [...pre(go || '去小吃店', '走到店门口按 F 进店'), fin('点一份尝尝')];
    case 'eat_kinds': return [...pre('在中山路、曾厝垵找小吃店'), fin('吃到不同的厦门小吃')];
    case 'taxi': return [...pre('按 3 叫车，走过去按 F 上车', '按 Tab 打开手机，在「接单」里上线'), fin('完成网约车订单')];
    case 'food': return [...pre('按 4 骑上电动车', '在「接单」里上线接外卖'), fin('按时把餐送到')];
    case 'ferry': return [...pre(go || '去轮渡码头', '在售票窗口买票，按 F 上船'), fin('坐船到对岸')];
    case 'cable': return [...pre(go || '去钟鼓索道', '买票上缆车'), fin('坐完一趟索道')];
    case 'vehicle_buy': return [...pre('按 C 打开车库'), fin('买下一辆新车')];
    case 'stamp_cat': return [...pre(go), fin('在景点附近盖章')];
    case 'stamp': return [...pre(go), fin('走到景点附近盖章')];
    case 'buy': case 'gift_kinds': return [...pre(go || '去手信店或商场'), fin('买下手信')];
    case 'metro': return [...pre(go ? `去${place}闸机刷码进站` : '去地铁站刷码进站'), fin('坐到目的地站下车')];
    default: return [...pre(go), fin('完成委托')];
  }
}
// 一条任务统一成展示用的对象
function itemsAll() {
  const c = C(), q = c && c.quests; if (!q) return null;
  const G = c.game, tl = G && G.S && G.S.tasks ? G.S.tasks.list : [], P = here();
  const dist = at => at && P ? Math.hypot(at.x - P.x, at.z - P.z) : null;
  const main = [], side = [], daily = [], done = [];
  q.MAIN.forEach((m, i) => {
    const cur = i === q.Q.main, fin = i < q.Q.main; if (!cur && !fin) return;
    const at = q.toDoor ? q.toDoor(m.g.at || m.at) : (m.g.at || m.at), n = q.goalN ? q.goalN(m.g) : (m.g.n || 1), cc = fin ? n : q.Q.mc;
    const o = {type: 'main', key: 'main', tab: fin ? 'done' : 'main', head: m.ch, t: m.t, d: m.d, c: cc, n, r: m.r, extra: m.unlock ? '解锁警车' : '', at, dist: dist(at), done: fin, npc: npcOf('main', m),
      steps: stepsOf(m.g.k, (m.g.at || m.at) && (m.g.at || m.at).n, cc, n, fin, dist(at) != null && dist(at) < 80)};
    (fin ? done : main).push(o);
  });
  if (q.MAIN[q.Q.main]) {   // 主线后面几章先露个标题（锁着）
    q.MAIN.slice(q.Q.main + 1, q.Q.main + 3).forEach(m => main.push({type: 'main', locked: true, head: m.ch, t: m.t, r: m.r, npc: npcOf('main', m)}));
  }
  q.SIDE.forEach(s => {
    const st = q.sideS ? q.sideS(s.id) : (q.Q.side[s.id] || {c: 0, done: false}), n = q.goalN ? q.goalN(s.g) : (s.g.n || 1), at0 = s.g.at || s.at, at = at0 && q.toDoor ? q.toDoor(at0) : at0;
    const o = {type: 'side', key: 'side:' + s.id, tab: st.done ? 'done' : 'side', head: '支线', t: s.t, d: s.d, c: st.done ? n : st.c, n, r: s.r, at, dist: dist(at), done: st.done, npc: npcOf('side', s),
      steps: stepsOf(s.g.k, at0 && at0.n, st.done ? n : st.c, n, st.done, dist(at) != null && dist(at) < 80)};
    (st.done ? done : side).push(o);
  });
  tl.forEach((t, i) => {
    const at = c.daily ? c.daily.destination(t) : q.placeOf ? q.placeOf(t.atn, t.door) : null;
    const o = {type: 'daily', key: 'daily:' + i, tab: t.done ? 'done' : 'daily', head: '每日委托', t: t.t, d: t.d || '', c: t.done ? t.n : t.c, n: t.n, r: t.r, at, dist: dist(at), done: t.done, npc: npcOf('daily', t),
      steps: stepsOf(t.k, t.atn, t.done ? t.n : t.c, t.n, t.done, dist(at) != null && dist(at) < 80)};
    (t.done ? done : daily).push(o);
  });
  return {main, side, daily, done, tracked: q.tracked && q.tracked()};
}
const here = () => {const v = V(); if (!v || !v.ctx) return null; const m = v.ctx.getMode && v.ctx.getMode(); return m === 'drive' ? v.drive && v.drive.S : m === 'walk' ? v.P : null;};
// 追踪卡的「下一步」：当前追踪这一条里第一个没打勾的步骤
xmUI.questNext = t => {
  if (!t) return ''; if (t.nav) return t.d || '走到大门口';   // 玩法设计 12-05：带路卡的下一步用 navTo 传的说明（「按 F 过安检」这种），和顶部提示一致
  const k = t.g ? t.g.k : t.k; if (!k) return '';
  const place = t.g ? (t.g.at || (t.main && t.main.at) || (t.side && t.side.at) || {}).n : t.daily && t.daily.atn;
  const P = here(), near = !!(P && t.at && Math.hypot(t.at.x - P.x, t.at.z - P.z) < 80);
  const st = stepsOf(k, place, t.c, t.n, false, near), nx = st.find(s => !s.ok); return nx ? nx.t : '';
};

// ================= 任务 App =================
let tab = null, prevPg = null;
const TABS = [['main', '主线'], ['side', '支线'], ['daily', '每日委托'], ['tp', '任务点'], ['done', '已完成']];   // 任务点：单机一期 taskpoints.js
function taskHTML() {
  const A = itemsAll(); if (!A) return '<div class="card tip">任务系统还没准备好</div>';
  const trk = A.tracked ? A.tracked.key : '';
  if (!tab) tab = trk.startsWith('side') ? 'side' : trk.startsWith('daily') ? 'daily' : 'main';
  const cnt = {main: A.main.filter(o => !o.locked).length, side: A.side.length, daily: A.daily.length, done: A.done.length, tp: C() && C().taskpoints ? C().taskpoints.count() : 0};
  let h = `<div class="xp-tabs">${TABS.map(([k, n]) => `<button data-xp="tab:${k}" class="${tab === k ? 'on' : ''}">${n}<i>${cnt[k]}</i></button>`).join('')}</div>`;
  if (tab === 'tp') return h + (C() && C().taskpoints ? C().taskpoints.phoneHTML() : '<div class="card tip">任务点还在加载</div>');   // 单机一期：任务点分类（taskpoints.js）
  const daily = C() && C().daily;
  if (daily) {if (tab === 'daily') return h + daily.phoneHTML(); h = daily.summaryHTML() + h;}
  if (tab === 'daily') {   // 每日委托：刷新倒计时（游戏时间；游戏里 1 分钟 = 现实 1 秒）
    const m = clock(), left = 1440 - (((m % 1440) + 1440) % 1440);
    h += `<div class="xp-cd"><span>⏱ 还有 <b>${Math.floor(left / 60)} 小时 ${Math.floor(left % 60)} 分</b>（游戏时间）刷新</span><small>约现实 ${Math.ceil(left / 60)} 分钟 · 每个游戏日 3 条</small></div>`;
  }
  const list = A[tab];
  if (!list.length) h += `<div class="card tip">${tab === 'done' ? '还没有完成的任务，先去追踪一条吧' : tab === 'daily' ? '今天的委托都做完了，明天再来' : '这里的任务都做完了'}</div>`;
  for (const o of list) {
    if (o.locked) {h += `<div class="xq lock">${avatar(o.npc)}<div class="xq-b"><span class="xq-h">${esc(o.head)} · 未解锁</span><b>${esc(o.t)}</b></div><span class="xq-lk">${appIcon('lock')}</span></div>`; continue;}
    const on = o.key === trk && !o.done, pct = Math.round(Math.min(1, o.c / o.n) * 100);
    h += `<div class="xq${on ? ' on' : ''}${o.done ? ' fin' : ''}">
<div class="xq-top">${avatar(o.npc)}<div class="xq-p"><b>${esc(o.npc.n)}</b><small>${esc(o.npc.r)}</small></div>${on ? '<span class="xq-tag">追踪中</span>' : o.done ? '<span class="xq-tag ok">已完成</span>' : `<span class="xq-tag k">${esc(o.head)}</span>`}</div>
<div class="xq-t">${esc(o.t)}</div>${(() => {const C = window.xmContent, L = C && C.npcLine ? C.npcLine(o.npc.n, o.npc.r, o.done, (o.t || '').length) : ''; return L ? `<div class="xq-d">「${esc(L)}」</div>` : '';})()}${o.d ? `<div class="xq-d">${esc(o.d)}</div>` : ''}
<ul class="xq-s">${o.steps.map(s => `<li class="${s.ok ? 'ok' : ''}"><i></i>${esc(s.t)}</li>`).join('')}</ul>
<div class="xq-pg"><i><b style="width:${pct}%"></b></i><span>${Math.min(o.c, o.n)} / ${o.n}</span></div>
<div class="xq-f"><span class="xq-r">${appIcon('coin')} ¥${o.r}${o.extra ? ` · ${esc(o.extra)}` : ''}</span>${o.at ? `<span class="xq-at">${appIcon('pin')} ${esc(o.at.n || '')}${o.dist != null ? ' · ' + fmtD(o.dist) : ''}</span>` : ''}</div>
${o.done ? `<div class="xq-btn"><span class="xq-paid">✓ 奖励已到账 +¥${o.r}</span></div>` : `<div class="xq-btn">${on ? '<button class="b2" disabled>正在追踪</button>' : `<button class="b2" data-xp="track:${o.key}">追踪</button>`}${o.at ? `<button class="b1" data-xp="go:${o.key}">前往 ›</button>` : ''}</div>`}
</div>`;
  }
  h += `<div class="card tip">完成后奖励自动到账（钱包里能看到）。「前往」会直接传送到目的地大门前。</div>`;
  return h;
}

// ================= 新主屏 =================
// 总策划 12-07：成就分类徽章（外包任务书 41 第 4 节），每类成就标题前一枚
const ACHV_BADGE = {'生活':'xp:living','娱乐':'play','交通':'car','出游':'xp:guide','逛':'eshop','美食':'food','收集':'collect','接单':'job'};
const APPS = [['xp:living','生活'],['homes','房产'],['decor','家居'],['xp:market','大商超'],['xp:call','打车'],['xp:parcel','收快递'],['job','接单'], ['work','鹭岛兼职'], ['action','风浪乐园'], ['lenses','城市机位'], ['sport','运动'], ['play','去玩'], ['clock','时间'], ['task','任务'], ['wallet','钱包'], ['map','地图'],
  ['stamp','印章'], ['food','美食'], ['bag','背包'], ['garage','车库'], ['xp:avatar','形象'], ['xp:idcard','证件'],
  ['metro','地铁'], ['bus','公交'], ['xp:guide','导览'], ['eshop','网购'], ['biz','我的店'], ['trade','行情'], ['links','街坊'], ['news','早报'], ['photos','相册'], ['achv','成就'], ['settings','设置']];
// 地编 天气第 ④ 步：主屏天气预报卡（今天、明天，早 / 午 / 晚三段，火烧云也报）
const wxCard = c => {const X = c && c.weather; if (!X || !X.forecast) return ''; let F; try {F = X.forecast();} catch (e) {return '';}
  return `<div class="xp-wx" style="margin:8px 0 2px;padding:8px 12px;border-radius:14px;background:rgba(255,255,255,.62);font-size:12.5px;line-height:1.75"><b style="font-size:13px">天气预报</b>${F.map(f => `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span style="min-width:2.6em;font-weight:600">${f.label}</span>${f.segs.map((g, i) => `<span title="${g.seg} ${g.name}">${'早午晚'[i]} ${g.img || g.icon}</span>`).join('')}${f.fire.dawn ? '<span style="color:#d0552a">'+appIcon('dawn')+' 日出火烧云</span>' : ''}${f.fire.dusk ? '<span style="color:#d0552a">'+appIcon('dusk')+' 傍晚火烧云</span>' : ''}</div>`).join('')}</div>`;};
function homeHTML() {
  const c = C(), m = clock(), d = Math.floor(m / 1440) + 1, A = itemsAll(), t = A && A.tracked, W = c && c.wallet, G = c && c.game;
  const tod = document.documentElement.dataset.tod || 'day', w = c && c.weather ? (g => (g.kind === 'sunny' && tod === 'night' ? appIcon('night') : (g.img || g.icon)) + ' ' + g.name)(c.weather.get()) : appIcon(tod)+' '+({day:'晴',dusk:'傍晚',night:'夜'}[tod]||'晴');   // 地编 天气：主屏显示当前天气
  const nSt = G && G.S ? Object.keys(G.S.stamps || {}).length : 0, gd = V() && V().guide, nAll = (gd && gd.items ? gd.items.filter(o => !o.nostamp).length : 0) || 43;
  const daily = A ? A.daily.length : 0;
  const trkO = A && t ? [...A.main, ...A.side, ...A.daily].find(o => o.key === t.key) : null, trkNpc = trkO && trkO.npc;   // 主屏追踪卡的发布人头像
  return `<div class="xp-home">
<div class="xp-wid"><div class="xp-clock">${hhmm(m)}</div><div class="xp-date">第 ${d} 天 · 厦门 · ${w}</div>
<div class="xp-mini"><span>${appIcon('wallet')} ${W && W.infinite ? '∞' : '¥ ' + (W ? W.money.toLocaleString('zh-CN') : 0)}</span><span>${appIcon('stamp')} 印章 ${nSt} / ${nAll}</span><span>${appIcon('task')} 委托 ${daily}</span></div></div>
${wxCard(c)}
${t ? `<button class="xp-trk${trkNpc ? ' hasav' : ''}" data-go="task">${trkNpc ? avatar(trkNpc) : ''}<span class="k">${esc(t.lb)}</span><b>${esc(t.t)}</b><small>下一步：${esc(xmUI.questNext(t) || t.d || '')}</small><i>›</i></button>` : ''}
<div class="xp-apps">${egretApp(c)}${APPS.map(([go,nm]) => `<button class="xp-app" ${go.startsWith('xp:') ? `data-xp="${go.slice(3)}"` : `data-go="${go}"`}>${appIcon(go)}<span>${nm}</span>${go === 'task' && daily ? `<em>${daily}</em>` : ''}${go === 'xp:avatar' && c && c.avatar && c.avatar.hint() ? '<em>!</em>' : ''}</button>`).join('')}</div>
</div>`;
}

// ================= 设置 App =================
function settingsHTML() {
  const c = C(), snd = document.getElementById('snd'), sOn = snd && snd.classList.contains('on');
  // 地编 天气：手动切天气（测试用；「自动」回到按日期安排）
  const wxRow = c => {const X = c && c.weather; if (!X) return ''; const g = X.get(); return `<div class="xs-tod" style="flex-wrap:wrap;margin-top:6px">${[['auto', '自动'], ...X.kinds.map(k => [k, (X.img ? X.img(k, 16) : X.icons[k]) + ' ' + X.names[k]])].map(([k, n]) => `<button style="flex:1 0 22%" data-xp="wx:${k}" class="${(k === 'auto' ? !g.manual : g.manual && g.kind === k) ? 'on' : ''}">${n}</button>`).join('')}</div>`;};
  const inf = c && c.infStamina ? c.infStamina.on() : true, W = c && c.wallet, mon = W ? W.infinite : false, tod = document.documentElement.dataset.tod || 'day';
  const sw = (k, on, t, s) => `<div class="xs-row"><span><b>${t}</b><small>${s}</small></span><button class="xs-sw${on ? ' on' : ''}" data-xp="set:${k}"><i></i><em>${on ? '开' : '关'}</em></button></div>`;
  return `<div class="card">${sw('snd', sOn, '声音', '街道、脚步、车厢、海浪与雨声')}${sw('shield', invincible(), '无敌模式', '免摔伤、车祸伤和感冒，仍可救助路人')}${sw('inf', inf, '无限体力', '跑步、跳跃、接单都不扣体力')}${sw('money', mon, '无限金钱', '测试用：花钱不扣，挣的钱照常记')}</div>
<div class="wave">${c?.action?.quality?.()||''}</div>
<div class="card"><div class="xs-h">时间和天色</div><div class="xs-tod">${[['day', '白天'], ['dusk', '黄昏'], ['night', '夜晚']].map(([k, n]) => `<button data-xp="tod:${k}" class="${tod === k ? 'on' : ''}">${n}</button>`).join('')}</div>${wxRow(c)}</div>
<button class="xs-link" data-go="help">${appIcon('book')} 操作说明<i>›</i></button>
<div class="card tip">Tab 打开 / 收起手机 · Esc 关闭 · 点底部横条回主屏</div>`;
}

// ================= 房产 App（玩法设计 homes.js 的 ctx.homes，v=553）：三档住处，参观、购买、设为家、回家；H 键打开 =================
// 效果图：assets/ui/home/home_<id>.jpg（缺图清单第 6 类），没有图时用渐变占位
const HOME_LOOK = {bnb: ['#f2c27a', '#d9824a', 'lantern'], conrad: ['#7cc4f2', '#2f6db5', 'wave'], dijing: ['#c9a6f2', '#6a4fc8', 'skyline'], lianban: ['#d8cdb8', '#8a7a62', 'block'], shangcheng: ['#c8d0d8', '#5a6a7a', 'apartment'], hupan: ['#cfe0e4', '#4a7a86', 'dawn']};
let homeMsg = null;   // {id, t, bad}：买房没成之类的提示，显示在那张卡片上
function homesHTML() {
  const c = C(), H = c && c.homes; if (!H) return '<div class="card tip">房产系统还没准备好</div>';
  const st = H.state(), cur = st.cur && H.byId ? H.byId(st.cur) : null, W = c.wallet, money = W ? (W.infinite ? '∞' : '¥ ' + W.money.toLocaleString('zh-CN')) : '';
  let h = `<div class="xh-top"><div><small>我的家</small><b>${cur ? esc(cur.n) : '还没有家'}</b><span>${cur ? esc(cur.where) : '买下一套房，就能设为家：开局在家门口，按 H 随时回家'}</span></div>${cur ? '<button class="b1" data-xp="home:go">'+appIcon('homes')+' 回家</button>' : ''}</div>
<div class="xh-money">余额 <b>${money}</b><small>价格是游戏内示意价</small></div>`;
  for (const o of H.HOMES) {
    const own = st.owned.includes(o.id), isCur = st.cur === o.id, [c1, c2, ic] = HOME_LOOK[o.id] || ['#ffb35c', '#e8612d', 'homes'];
    const poor = !own && W && !W.infinite && W.money < o.price, msg = homeMsg && homeMsg.id === o.id ? homeMsg : null;
    h += `<div class="xhm${isCur ? ' cur' : own ? ' own' : ''}">
<div class="xhm-pic" style="--c1:${c1};--c2:${c2}"><span class="ph">${appIcon(ic)}</span><img src="../assets/ui/home/home_${o.id}.jpg" alt="" onerror="this.remove()"><i class="tier">${'★'.repeat(o.tier)}</i>${isCur ? '<em class="tg cur">当前的家</em>' : own ? '<em class="tg own">已拥有</em>' : o.id === 'dijing' ? '<em class="tg show">样板间可参观</em>' : ''}</div>
<div class="xhm-b"><div class="xhm-n"><b>${esc(o.n)}</b><span class="pr${own ? ' ok' : ''}">${own ? '已购' : '¥ ' + o.price.toLocaleString('zh-CN')}</span></div>
<div class="xhm-w">${appIcon('pin')} ${esc(o.where)}</div><p>${esc(o.desc)}</p>${(() => {const pl = H.plan && H.plan(o.id); return pl ? `<div class="xhm-plan" style="margin:6px 0;border-radius:10px;overflow:hidden;background:#ffffff">${[pl.url, ...(pl.more || [])].map(u => `<img src="${u}" alt="户型图" title="点一下放大" style="display:block;border-bottom:1px solid #eee;width:100%;height:auto;cursor:zoom-in" onclick="(s=>{const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;cursor:zoom-out';const i=new Image();i.src=s;i.style.cssText='max-width:94vw;max-height:94vh;border-radius:8px;background:#fff';d.appendChild(i);d.onclick=e=>{e.stopPropagation();d.remove();};document.body.appendChild(d);})(this.src)">`).join('')}<div style="font-size:11px;opacity:.75;padding:3px 8px">户型图 · ${esc(pl.real)} · ${esc(pl.area)} · ${esc(pl.sub)}</div></div>` : '';})()}
<ul>${(o.perks || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
${msg ? `<div class="xhm-msg${msg.bad ? ' bad' : ''}">${esc(msg.t)}</div>` : ''}
<div class="xhm-btn"><button class="b2" data-xp="home:visit:${o.id}">${own ? '去看看' : o.id === 'dijing' || o.flat ? '参观样板间' : '去看看'}</button>${!own ? `<button class="b1${poor ? ' poor' : ''}" data-xp="home:buy:${o.id}">买下 ¥${o.price.toLocaleString('zh-CN')}</button>` : isCur ? '<button class="b1" data-xp="home:go">回家</button>' : `<button class="b1" data-xp="home:set:${o.id}">设为家</button>`}</div></div></div>`;
  }
  h += `<div class="card tip">买了更高一档会自动设为家，低档的留着，随时能改回去 · 在自己家的床上睡觉不收钱 · 按 H 打开这里</div>`;
  return h;
}

// ================= 相册 App（外包任务书 2；任务书 9：网格只读 320 缩略图，点开大图才读原图） =================
// 照片在 IndexedDB（photo.js 的 xm_photos 库）：photos 存原图，thumbs 存缩略图 + 地名 / 时间 / 滤镜。
// 网格只读 thumbs（打开相册时不再搬几十 MB 的原图）；点开某一张才按 id 读那一张原图。旧照片的缩略图由 photo.js 自动补做。
let phList = [], phId = null, phBusy = false, phArm = 0, phLoaded = false, phBig = null, phBigId = null, phFilling = false;
// phList：网格用的缩略图记录；phId：正在看大图的 id；phArm：删除二次确认的 id；phLoaded：是否已经读过一次库
// phBig / phBigId：正在看的那一张原图（单独读完才换上去）；phFilling：正在给旧照片补缩略图
const phTime = t => {const d = new Date(t || Date.now()), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;};
const phFN = o => '厦门_' + String(o.where || '风景').replace(/[\\/:*?"<>|]/g, '') + '_' + phTime(o.time).replace(/[-: ]/g, '') + '.jpg';
function phRedraw() {const c = C(); if (c && c.phoneUI && c.phoneUI.open && c.phoneUI.page === 'photos') c.phoneUI.render();}
function loadPhotos(done) {
  const c = C(), PH = c && c.photo;
  if (!PH) {phList = []; phBusy = false; return done && done();}
  phBusy = true;
  const p = PH.album ? PH.album() : PH.all().then(a => a.sort((x, y) => y.id - x.id));   // album：id + 缩略图，不读原图
  p.then(a => {
    phList = a; phBusy = false; done && done();
    if (PH.ensureThumbs && !phFilling) {   // 旧照片没有缩略图的：photo.js 一张一张补，补完再刷新网格（下次打开就快了）
      phFilling = true;
      PH.ensureThumbs().then(n => {phFilling = false; if (n > 0) loadPhotos(phRedraw);}).catch(() => {phFilling = false;});
    }
  }).catch(() => {phList = []; phBusy = false; done && done();});
}
function photosHTML() {const p=C()?.postcards;return (p?.tabs()||'')+(p?.viewing()?p.html():photosBodyHTML());}
function photosBodyHTML() {
  const c = C(), PH = c && c.photo;
  if (!PH) return '<div class="card tip">相册还没准备好</div>';
  if (!phLoaded) {phLoaded = true; loadPhotos(phRedraw);}   // 第一次打开先读库（只有缩略图），读完自动重画
  const F = PH.FILTERS || [], fname = k => (F.find(f => f.k === k) || {}).n || '原图';
  if (phId != null) {   // 看大图：这时候才按 id 去读那一张原图；读出来之前先拿缩略图顶着
    const meta = phList.find(o => o.id === phId) || {};
    const big = phBigId === phId ? phBig : null, info = big || meta, armed = phArm === phId;
    return `<div class="xphv"><img class="xphv-pic" src="${big ? big.data : (meta.data || '')}" alt="">
<div class="xphv-m"><b>${esc(info.where || '厦门')}</b><span>${info.time ? phTime(info.time) : ''}${big && big.gameTime ? ' · ' + esc(big.gameTime) : ''} · ${fname(info.filter)}</span></div>
<div class="xphv-b"><a class="b1${big ? '' : ' off'}" download="${esc(phFN(info))}" href="${big ? big.data : '#'}">下载</a><button class="b2${armed ? ' arm' : ''}" data-xp="photo:del:${phId}">${armed ? '再点一次删除' : '删除'}</button><button class="b2" data-xp="photo:back">返回</button></div></div>`;
  }
  if (phBusy) return '<div class="card tip">照片读取中…</div>';
  if (!phList.length) return '<div class="xph-none"><span style="display:flex;width:58px;height:58px;opacity:1">'+appIcon('photos')+'</span><b>还没有照片</b><small>出门按 K 拍一张吧</small></div>';
  return `<div class="card tip">共 ${phList.length} 张 · 在外面按 K 拍照${phList.length >= PH.MAX ? ' · 满了会自动删最旧的' : ''}</div>
<div class="xph-grid">${phList.map(o => `<button class="xph-i" data-xp="photo:open:${o.id}">${o.data ? `<img src="${o.data}" alt="">` : '<span class="xph-wait">补图中…</span>'}<i>${esc(fname(o.filter))}</i></button>`).join('')}</div>`;
}

// ================= 成就 App（外包任务书 5）：数据在 achv.js（ctx.achv），按分类分组，隐藏成就解锁前只显示「？？？」 =================
const ACHV_CATS = ['美食', '逛', '接单', '交通', '出游', '生活', '娱乐', '收集'];   // 和 achv.js 的分类顺序一致
function achvHTML() {
  const c = C(), A = c && c.achv;
  if (!A) return '<div class="card tip">成就系统还没准备好</div>';
  const L = A.list(), st = A.stats();
  let h = `<div class="xa-hd"><span class="xa-medal">${appIcon('achv')}</span><div class="xa-hb"><b>已解锁 ${st.done} / ${st.total}</b><small>逛吃逛吃，把厦门收进成就里</small></div><i class="xa-pct">${st.pct}<em>%</em></i></div>
<div class="xa-bar"><i style="width:${st.pct}%"></i></div>`;
  for (const cat of ACHV_CATS) {
    const arr = L.filter(a => a.cat === cat); if (!arr.length) continue;
    const dn = arr.filter(a => a.done).length;
    h += `<div class="xa-cat">${appIcon(ACHV_BADGE[cat])}<b>${cat}</b><span>${dn} / ${arr.length}</span></div>`;
    for (const a of arr) {
      const hl = a.hid && !a.done, pct = Math.round(a.c / a.goal * 100);
      h += `<div class="xa${a.done ? ' ok' : ''}${hl ? ' hid' : ''}">
<span class="xa-ic">${hl ? appIcon('help') : a.art ? `<img src="${a.art}" alt="" style="width:100%;height:100%;object-fit:contain">` : a.ic}</span>
<div class="xa-bd"><div class="xa-t"><b>${hl ? '？？？' : esc(a.n)}</b>${a.done ? '<i class="xa-ck">✓</i>' : `<span class="xa-rw">${appIcon('coin')} ${hl ? '？' : a.r}</span>`}</div>
<small>${hl ? '隐藏成就 · 解锁后揭晓' : esc(a.d)}</small>
<div class="xa-pg"><i><b style="width:${hl ? 0 : pct}%"></b></i><span>${hl ? '秘密' : Math.min(a.c, a.goal) + ' / ' + a.goal}</span></div></div></div>`;
    }
  }
  h += `<div class="card tip">解锁时会弹提示，有奖励的直接进钱包 · 进度自动保存，刷新不丢</div>`;
  return h;
}

// ================= 操作说明 App：和左下角「?」同一份内容，一行一个场景 =================
function helpHTML() {
  const h = document.getElementById('help'), rows = h ? h.innerHTML.split(/<br\s*\/?>/i) : [];
  return `<div class="card">${rows.map(r => {const [k, ...rest] = r.split('：'); return rest.length ? `<div class="xh-r"><b>${k}</b><span>${rest.join('：')}</span></div>` : `<div class="xh-r"><span>${r}</span></div>`;}).join('')}</div><div class="card tip">开始界面的「操作说明」里有按场景分组的键位表</div>`;
}

// ================= 外壳、事件 =================
function install() {
  const c = C(), ph = document.getElementById('gphone'); if (!c || !c.phoneUI || !ph) return false;
  // 打工页：从别的页进来先回到岗位列表（prevPg 由下面盯 .bd 的观察器记）
  c.phonePages = Object.assign(c.phonePages || {}, {work: {title: '鹭岛兼职', html: () => {if (prevPg !== 'work') workReset(); return workHTML();}}, sport: {title: '运动', html: () => {if (prevPg !== 'sport') sportsReset(); return sportsHTML();}}});
  for (const k in LIFE_PAGES) c.phonePages = Object.assign(c.phonePages || {}, {[k]: {title: LIFE_PAGES[k].title, html: () => {if (prevPg !== k) lifeReset(k); return LIFE_PAGES[k].html();}}});
  c.phonePages = Object.assign(c.phonePages || {}, {home: {title: '', html: homeHTML}, task: {title: '任务', html: taskHTML}, settings: {title: '设置', html: settingsHTML}, help: {title: '操作说明', html: helpHTML}, homes: {title: '房产', html: homesHTML}, photos: {title: '相册', html: photosHTML}, achv: {title: '成就', html: achvHTML}});
  // 房产：状态变了（买房、设为家）就刷新；H 键由 homes.js 调 ctx.homes.openApp 打开这里
  try { installEgret(c,ph); } catch (e) { console.error('小鹭暂时离线', e); }
  if (c.on) c.on('homes', () => {if (c.phoneUI.open && c.phoneUI.page === 'homes') c.phoneUI.render();});
  // 成就：解锁时发 ctx.emit('achv', id)（achv.js），正开着「成就」页就重画一下
  // 打工：ctx.emit('work')（上下班、升级、整点营业状态变了），开着打工页就重画
  if (c.on) c.on('work', () => {if (c.phoneUI.open && c.phoneUI.page === 'work') c.phoneUI.render();});
  if (c.on) c.on('sports', () => {if (c.phoneUI.open && c.phoneUI.page === 'sport') c.phoneUI.render();});
  if (c.on) c.on('achv', () => {if (c.phoneUI.open && c.phoneUI.page === 'achv') c.phoneUI.render();});
  if (c.homes) c.homes.openApp = () => {const p = c.phoneUI; if (p.open && p.page === 'homes') {p.toggle(false); return;} if (!p.open) p.toggle(true); homeMsg = null; p.page = 'homes'; p.render();};
  ph.classList.add('xp');
  // 状态栏（挖孔摄像头在中间）、底部横条
  const sb = document.createElement('div'); sb.className = 'xp-sb'; sb.innerHTML = '<span class="t"></span><i class="cam"></i><span class="ic"><i class="sig"><b></b><b></b><b></b><b></b></i><em>5G</em><i class="bat"><b></b></i></span>';
  ph.insertBefore(sb, ph.firstChild);
  const hb = document.createElement('button'); hb.className = 'xp-hb'; hb.title = '回主屏'; hb.innerHTML = '<i></i>'; ph.appendChild(hb);
  hb.addEventListener('click', () => {c.phoneUI.page = 'home'; c.phoneUI.render();});
  const tick = () => {sb.querySelector('.t').textContent = hhmm(clock());}; tick(); setInterval(tick, 1000);
  // 各应用独立渲染，仅在切页时插入一次封面。
  const bd=ph.querySelector('.bd');
  if (bd) new MutationObserver(() => {prevPg = c.phoneUI.page; const hero=appHeader(prevPg);
    if (!hero || bd.firstElementChild?.classList.contains('xp-hd')) return;
    if(c.phoneUI.page==='photos'&&!bd.querySelector('.xph-none'))return;
    if(c.phoneUI.page==='decor'&&!bd.querySelector('.xl-empty'))return;
    const d = document.createElement('div'); d.className = 'xp-hd'; d.style.backgroundImage = `url("${hero}")`; bd.insertBefore(d, bd.firstChild);}).observe(bd, {childList: true});
  // 背后变暗虚化（点空白处收起手机）
  const bg = document.createElement('div'); bg.id = 'xphbg'; document.body.appendChild(bg);
  bg.addEventListener('click', () => c.phoneUI.toggle(false));
  // 打开：CSS 滑入；收起：拍一张快照滑出去（game.js 直接把手机 display:none，这里不改它的开关逻辑）
  let was = getComputedStyle(ph).display !== 'none';
  new MutationObserver(() => {
    const now = ph.style.display !== 'none' && getComputedStyle(ph).display !== 'none';
    document.body.classList.toggle('xphone', now);
    // 手机开着时弹窗（新任务、盖章、新的一天……）和教学卡先排着，收起手机再出（ui.js 的 xmUI.hold；打卡上班提示带 pass 照出）
    if (now !== was && xmUI.hold) {if (now) xmUI.hold('phone'); else xmUI.release('phone');}
    if (was && !now) {const g = ph.cloneNode(true); g.classList.add('xp-ghost'); g.classList.remove('xp-in'); /* 留着 id 让样式照旧生效（只存在 0.26 秒，game.js 取到的还是排在前面的原件） */ g.style.display = 'flex'; document.body.appendChild(g); setTimeout(() => g.remove(), 260);}
    if (!was && now) {ph.classList.remove('xp-in'); void ph.offsetWidth; ph.classList.add('xp-in'); tick();}
    was = now;
  }).observe(ph, {attributes: true, attributeFilter: ['style']});
  // 手机里自己的按钮：页签、追踪、前往、设置开关、导览、轮渡
  ph.addEventListener('click', e => {
    const w = e.target.closest('[data-xw]'); if (w) {e.stopPropagation(); workClick(w.dataset.xw, w); return;}
    const sp = e.target.closest('[data-xsp]'); if (sp) {e.stopPropagation(); sportsClick(sp.dataset.xsp); return;}
    const xl = e.target.closest('[data-xl]'); if (xl) {e.stopPropagation(); lifeClick(xl.dataset.xl); return;}
    const b = e.target.closest('[data-xp]'); if (!b) return; e.stopPropagation();
    const [k, a] = b.dataset.xp.split(/:(.*)/), q = c.quests, v = V();
    if(['living','market','call','parcel','pantry'].includes(k)){
      c.phoneUI.toggle(false);
      if(k==='call')return c.taxi?.open()??(c.taxi?undefined:c.toast?.('车辆调度准备中'));
      if(k==='market'&&c.hypermarket)return c.hypermarket.open();
      return c.living?.open(({parcel:'orders',market:'shop',pantry:'bag'})[k]||'today');
    }
    if (k === 'tab') {tab = a; c.phoneUI.render(); ph.querySelector('.bd').scrollTop = 0;}
    else if (k === 'track') {q.setTrack(a); flash(b, '已接取 · 开始追踪'); c.phoneUI.render();}
    else if (k === 'go') {   // 前往：先切到追踪这一条，再传送到目的地大门正前方（借导览的落点规则 ctx.doorFront），收起手机
      if (a.startsWith('daily:') && c.daily) {c.daily.go(+a.split(':')[1]); return;}
      if (!a.startsWith('main') || !q.nav) q.setTrack(a);
      const A = itemsAll(), o = A && [...A.main, ...A.side, ...A.daily].find(x => x.key === a); if (!o || !o.at) return;
      const f = c.doorFront ? c.doorFront(o.at.x, o.at.z, {R: 60}) : null;
      c.phoneUI.toggle(false); v.setMode && v.setMode('walk');
      if (f) v.walkAt(f.x, f.z, f.yaw); else v.walkAt(o.at.x, o.at.z, 0);
      if (xmUI.tip) xmUI.tip({title: '到了附近', text: `${o.at.n || o.t} · 光柱指着的就是目标`, ms: 3500});
    }
    else if (k === 'avatar') {c.phoneUI.toggle(false); if (c.openCharCreate) c.openCharCreate();}   // 单机一期：「形象」App → 捏脸换装界面（charcreate.js）
    else if (k === 'idcard') {c.phoneUI.toggle(false); if (c.idcard) c.idcard.open();}   // 单机一期：「证件」App → 鹭岛居民证（idcard.js），点卡片翻面
    else if (k === 'guide') {c.phoneUI.toggle(false); const g = v.guide || c.guide; if (g && g.toggle) g.toggle(true);}
    else if (k === 'set') {
      if (a === 'snd') {const s = document.getElementById('snd'); if (s) s.click();}
      else if (a === 'shield') setInvincible(!invincible());
      else if (a === 'inf' && c.infStamina) {c.infStamina.set(!c.infStamina.on()); dispatchEvent(new Event('xm-infstamina'));}
      else if (a === 'money') {const on = c.wallet && c.wallet.infinite; try {localStorage.setItem('xm.infMoney', JSON.stringify(!on));} catch (er) {}}
      c.phoneUI.render();
    }
    else if (k === 'tod') {v.setTod(a); c.phoneUI.render();}
    else if (k === 'wx') {c.weather && c.weather.set(a); c.phoneUI.render();}   // 地编 天气
    else if (k === 'home') {   // 房产：home:go / home:visit:id / home:buy:id / home:set:id
      const H = c.homes; if (!H) return; const [act, id] = a.split(':'); homeMsg = null; const rc = b.getBoundingClientRect();   // 先记下按钮位置：买房会触发 'homes' 事件马上重绘，按钮就不在了
      if (act === 'go') {c.phoneUI.toggle(false); H.goHome();}
      else if (act === 'visit') {c.phoneUI.toggle(false); H.visit(id);}
      else if (act === 'buy') {const r = H.buy(id); homeMsg = {id, t: r.ok ? '买下了！' : r.msg, bad: !r.ok}; if (r.ok) flash(rc, '已买下房子'); c.phoneUI.render();}
      else if (act === 'set') {const r = H.setHome(id); if (r.ok) flash(rc, '已设为家'); else homeMsg = {id, t: r.msg, bad: true}; c.phoneUI.render();}
    }
    else if (k === 'photo') {   // 相册：photo:open:id / photo:back / photo:del:id（第一次点进入待确认，再点才删）
      const PH = c.photo; if (!PH) return;
      const [act, id] = a.split(':');
      if (act === 'open') {   // 网格里只有缩略图：先切到大图（缩略图顶着），再单独读这一张原图
        phId = +id; phArm = 0; phBig = null; phBigId = null; c.phoneUI.render();
        PH.get(phId).then(o => {if (phId === +id && o) {phBig = o; phBigId = +id; phRedraw();}}).catch(() => {});
      }
      else if (act === 'back') {phId = null; phArm = 0; phBig = null; phBigId = null; c.phoneUI.render();}
      else if (act === 'del') {
        const n = +id;
        if (phArm !== n) {phArm = n; c.phoneUI.render(); return;}
        PH.del(n).then(() => {phArm = 0; phId = null; phBig = null; phBigId = null; loadPhotos(phRedraw);});   // 原图 + 缩略图一起删
      }
    }
  }, true);
  // 追踪卡：右上角 ▾ 折叠 / 展开（记住），点卡片别的地方照旧打开任务 App
  const qt = document.getElementById('qtrack');
  if (qt) {
    qt.classList.toggle('mini', !!ls.get('qmini', false));
    qt.addEventListener('click', e => {if (e.target.closest('.qx')) {e.stopPropagation(); const m = !qt.classList.contains('mini'); qt.classList.toggle('mini', m); ls.set('qmini', m); return;} tab = null;}, true);
  }
  if (c.quests && c.quests.renderTrack) c.quests.renderTrack();
  return true;
}
function flash(b, t) {const r = b.getBoundingClientRect ? b.getBoundingClientRect() : b; if (xmUI.float) xmUI.float(t, {at: [r.left + r.width / 2, r.top], kind: 'up'});}
{const t = setInterval(() => {try {if (install()) clearInterval(t);} catch (e) {console.error('手机界面', e); clearInterval(t);}}, 300);}
