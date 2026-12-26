// 会找你的人（生图建模 2026-12-17，任务书_1217_新闻和交易行.md 第三批）。规则 contacts_core.js，内容 data/content/contacts.json，存档 xm.contacts
// 认识（主线走到那一步，或者自由玩时走近打招呼）→ 来电话 / 当面派活 → 手机「街坊」里接、看进度、退 → 步骤借 taskpoints.js 跑 → 这里发钱、加信用、送纪念品
// 人物只有一份：位置、长相、头像都问 ctx.story（阿财伯是交易行掌柜、林阿姨和阿琴在 gifts.js，阿敏、周姐、老陈、海生伯、沈先生由 story.js 摆出来）
// 开车、坐船、玩别的、看剧情时不响铃，先进消息，空下来提示一次
// 对外：ctx.contacts = {core, offer(id), accept(id), drop(id), state()}；消息 contact_done {id, who, money, credit}、trade_contract {id}（主线「谈一份供货」认它）
import {makeContacts, CR, left} from './contacts_core.js?v=1012';
const KEY = 'xm.contacts', NEAR = 4;
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])), yen = v => '¥' + Math.round(v).toLocaleString('en-US');

export async function startContacts(ctx) {
  let D; try {D = await (await fetch('./data/content/contacts.json?v=1012', {cache: 'no-cache'})).json();} catch (e) {console.error('联系人没读到', e); return null;}
  for (let n = 0; n < 200 && !(ctx.game?.clock && ctx.wallet && ctx.on && ctx.taskpoints?.ext && ctx.story && ctx.phonePages?.links && ctx.trade?.core); n++) await new Promise(r => setTimeout(r, 400));
  const G = ctx.game, TP = ctx.taskpoints?.ext, ST = ctx.story; if (!G?.clock || !TP || !ST) return null;
  let raw = null; try {raw = JSON.parse(localStorage.getItem(KEY) || 'null');} catch (e) {}
  const C = makeContacts(D, raw), S = C.S, PEO = D.people, now = () => G.clock(), day = () => Math.floor(now() / 1440), P = () => ctx.__P, walking = () => ctx.getMode?.() === 'walk', toast = (a, b = '') => ctx.toast?.(a, b);
  const save = () => {try {localStorage.setItem(KEY, JSON.stringify(S));} catch (e) {}}, credit = () => ctx.taskpoints.credit();
  const addCredit = n => {try {localStorage.setItem('xm.credit', JSON.stringify(Math.max(0, credit() + n)));} catch (e) {}};
  const redraw = () => {if (ctx.phoneUI?.open && /^(links|task)$/.test(ctx.phoneUI.page)) ctx.phoneUI.render();}, where = w => {const a = ST.where(w); return a && (!PEO[w].own || a.av) ? a : {x: PEO[w].at[0], z: PEO[w].at[1]};};   // 自己站的人：没摆出来之前按 contacts.json 的地方
  const hour = () => ((now() % 1440) + 1440) % 1440 / 60, shift = w => {const h = PEO[w].hours; return !h || hour() >= h[0] && hour() < h[1];};

  // ================= 活交给任务点引擎跑 =================
  const ID = id => 'ct:' + id, good = g => ctx.trade?.core?.good(g)?.n || g;
  for (const j of D.jobs) {const p = PEO[j.who]; TP.add({id: ID(j.id), n: j.t, area: p.n, at: p.at.slice(), npc: {n: p.n, role: p.role, say: j.say, done: j.done}, reward: j.r, who: j.who,
    steps: j.steps.map(s => s.goods ? {...s, goodsN: Object.fromEntries(Object.keys(s.goods).map(g => [g, good(g)]))} : s), left: () => {const h = S.hand.find(x => x.id === j.id); return h ? left(h.due, now()) : '';}, onFinish: () => finish(j.id), onDrop: () => drop(j.id)});}
  for (const id of TP.ids()) if (!S.hand.some(h => ID(h.id) === id)) TP.stop(id);   // 两边存档对一遍：以联系人这边为准
  for (const h of S.hand) if (!TP.has(ID(h.id))) TP.start(ID(h.id), false);
  save();

  function accept(id) {
    const why = C.can(id); if (why) {toast(why === 'full' ? `手上已经有 ${CR.hand} 件` : why === 'hand' ? '先把这个人的活做完' : '这件事已经过去了', why === 'full' ? '做完一件再接' : ''); return false;}
    const j = C.by.get(id), h = C.accept(id, now()); if (!h) return false; place(); TP.start(ID(id)); save(); hideCall(); toast(`接下了 · ${j.t}`, TP.text(ID(id)) + ' · ' + left(h.due, now())); redraw(); return true;
  }
  function finish(id) {
    const r = C.finish(id, now()); if (!r) {toast('来晚了', '这件事已经过了时间'); sweep(); return;}
    const j = r.job, p = PEO[j.who]; addCredit(r.credit); save();   // 先记完成，再发钱
    ctx.wallet.add(r.money, `${p.n} · ${j.t}`); if (r.gift) G.addItem?.(r.gift); if ((j.who === 'lin' || j.who === 'qin') && !j.rep) ctx.gifts?.warm?.(j.who);
    const end = () => {ctx.quests?.banner?.(`${p.n}的活做完了`, j.t, r.money, `信用分 +${r.credit}${r.gift ? ` · 收到「${r.gift}」，放进背包了` : ''}`); if (C.done(j.who) && r.gift) toast(`和${p.n}熟了`, p.perk);};
    if (r.scene) {for (const [who, text] of r.scene) ST.say({who, text, talk: true}); ST.say({kind: 'run', f: end});} else {if (walking()) ST.say({who: j.who, text: j.done, ms: 4}); end();}
    ctx.emit?.('contact_done', {id, who: j.who, n: j.t, money: r.money, credit: r.credit}); if (j.contract) ctx.emit?.('trade_contract', {id}); redraw();
  }
  let arm = '', armT = 0;
  function drop(id) {
    const j = C.by.get(id); if (j.contract && !(arm === id && performance.now() - armT < 5000)) {arm = id; armT = performance.now(); toast('再点一次就退掉', `供货合同退掉要扣 ${CR.fail} 点信用分`); return false;}
    const r = C.drop(id, now()); if (!r) return false; TP.stop(ID(id)); if (r.credit) addCredit(r.credit); save(); toast('退掉了 · ' + j.t, r.credit ? `信用分 ${r.credit}` : '不扣信用，明天还会再问你'); redraw(); return true;
  }
  function sweep() {for (const r of C.expire(now())) {TP.stop(ID(r.job.id)); if (r.credit) addCredit(r.credit); toast('过时了 · ' + r.job.t, r.credit ? `没送到，信用分 ${r.credit}` : `${PEO[r.job.who].n}自己处理了`); save(); redraw();}}
  // 供货合同只认从别处运来的货：数卖出前后少了几件外地货，发 supply_sell {p, g, away}（不改交易行的文件）
  const TC = ctx.trade?.core || null;
  if (TC) for (const f of ['sell', 'sellStored']) {const old = TC[f]; if (typeof old !== 'function') continue;
    TC[f] = q => {const hs = f === 'sell' ? [].concat(q.from) : [q.p], cnt = () => hs.reduce((s, h) => s + TC.hold(h).reduce((t, l) => t + (l.g === q.g && l.at && l.at !== q.p ? l.n : 0), 0), 0), a = cnt(), r = old(q); if (r?.ok) {const away = a - cnt(); if (away > 0) ctx.emit?.('supply_sell', {p: q.p, g: q.g, away});} return r;};}
  // 人的位置会变（林阿姨、掌柜加载完才有准数），「回去找他」跟着走
  function place() {for (const j of D.jobs) if (C.mine(j.who) || C.offer(j.who)) {const p = ctx.taskpoints.ext.get(ID(j.id)), a = where(j.who); if (p) {p.hx = a.x; p.hz = a.z;}}}

  // ================= 来电卡 =================
  const css = document.createElement('style'); css.textContent = `
#ctCall{position:fixed;left:50%;bottom:118px;transform:translate(-50%,14px);z-index:13;box-sizing:border-box;width:min(470px,calc(100vw - 24px));display:none;padding:12px 14px;border-radius:24px;background:var(--ui-cream,#fff8ec);color:var(--ui-ink,#3a3f4b);border:3px solid var(--ui-rim2,#f0d6b8);box-shadow:0 10px 30px rgba(30,40,70,.28);font:15px/1.55 var(--ui-font,"Microsoft YaHei",sans-serif)}
#ctCall.on{display:block;animation:ctIn .3s cubic-bezier(.3,1.4,.5,1) forwards}@keyframes ctIn{from{opacity:0;transform:translate(-50%,20px)}to{opacity:1;transform:translate(-50%,0)}}
#ctCall .hd{display:flex;gap:10px;align-items:center}.ct-av{flex:none;width:48px;height:48px;border-radius:50%;overflow:hidden;background:#8a7a6a;color:#fff;font-weight:900;font-size:20px;display:flex;align-items:center;justify-content:center;border:3px solid #fff}.ct-av img{width:100%;height:100%;object-fit:cover}
#ctCall.ring .ct-av{animation:ctRing .5s ease-in-out 6}@keyframes ctRing{25%{transform:rotate(-9deg)}75%{transform:rotate(9deg)}}@media(prefers-reduced-motion:reduce){#ctCall.on,#ctCall.ring .ct-av{animation-duration:.01s;animation-iteration-count:1}}
#ctCall .hd b{font-size:16px;font-weight:900}#ctCall small{color:var(--ui-dim,#7d7466);font-weight:700;font-size:12.5px}#ctCall .k{margin-left:auto;align-self:flex-start;font-size:12px;font-weight:900;color:var(--ui-orange-d,#c9714c)}
#ctCall p{margin:7px 2px 4px;font-weight:700}#ctCall .bs{display:flex;gap:10px;margin-top:9px}#ctCall button{flex:1;min-height:40px;border-radius:999px;font:900 14.5px var(--ui-font,"Microsoft YaHei",sans-serif);cursor:pointer;border:2px solid var(--ui-rim2,#f0d6b8);background:var(--ui-hi,#fff3ea);color:var(--ui-ink,#3a3f4b)}#ctCall button.m{border-color:transparent;background:#d9542c;color:#fff}
body.xphone #ctCall,body.st-scene #ctCall{display:none!important}body:has(#ctCall.on) .xprompt{bottom:330px!important}@media(max-width:700px){#ctCall{bottom:calc(92px + env(safe-area-inset-bottom))}}
.ct h4{margin:14px 2px 6px;font-size:13px;color:var(--ui-dim,#7d7466)}.ct .it{background:var(--ui-cream2,#fff2de);border-radius:14px;padding:11px 12px;margin:8px 0;font-size:13.5px;line-height:1.55}.ct .it.on{outline:2px solid var(--ui-orange,#ff7a45)}.ct .rw{display:flex;gap:10px;align-items:center}.ct .rw>div{flex:1;min-width:0}.ct .it b{font-size:14.5px}.ct .it small{color:var(--ui-dim,#7d7466)}.ct .ct-av{width:42px;height:42px;font-size:17px}
.ct .pay{float:right;font-weight:900;color:var(--ui-orange-d,#c9714c)}.ct .bs{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.ct .bs button{border:0;border-radius:999px;min-height:36px;padding:0 15px;background:var(--ui-chip,#f5d9c8);color:var(--ui-ink,#3a3f4b);font:800 13px var(--ui-font,sans-serif);cursor:pointer}.ct .bs button.m{background:#d9542c;color:#fff}
:root[data-tod="night"] .ct .it{background:rgba(255,255,255,.08)}#ctCall button:focus-visible,.ct button:focus-visible{outline:3px solid #4fb3f2}
#gphone .xp-app[data-go="links"]{position:relative}`; document.head.appendChild(css);
  const av = w => {const u = ST.art?.(w); return `<span class="ct-av" style="background:${ST.tint?.(w) || '#8a7a6a'}">${u ? `<img src="${esc(u)}" alt="">` : esc(PEO[w].n[0])}</span>`;};
  const pay = j => `${yen(j.r.money)} · 信用分 +${j.r.credit} · ${j.days} 天内${j.contract ? ` · 没送到扣 ${CR.fail} 分` : ''}`;
  const box = document.createElement('div'); box.id = 'ctCall'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); let call = null;
  const hideCall = () => {call = null; box.className = '';};
  function showCall(id, src = 'call') {const j = C.by.get(id), p = PEO[j.who]; call = {id, t: 22, src}; box.innerHTML = `<div class="hd">${av(j.who)}<div><b>${esc(p.n)}</b><br><small>${esc(p.role)}</small></div><span class="k">${src === 'call' ? '来电话了' : '正好碰到你'}</span></div><p>${esc(j.say)}</p><small>${pay(j)}</small><div class="bs"><button class="m" data-ct="yes">接下（Enter）</button><button data-ct="later">先放着（Esc）</button></div>`; box.className = 'on' + (src === 'call' ? ' ring' : '');}
  const later = () => {if (!call) return; hideCall(); toast('先放着', '手机「街坊」里随时能接，明天就过了');};
  box.addEventListener('click', e => {const b = e.target.closest('[data-ct]'); if (!b || !call) return; e.stopPropagation(); if (b.dataset.ct === 'yes') accept(call.id); else later();});

  // ================= 手机「街坊」最上面 =================
  let acts = []; const b = (t, f, m = '') => {acts.push(f); return `<button class="${m}" data-ctp="${acts.length - 1}">${t}</button>`;};
  const lead = w => {const a = where(w); ctx.quests?.navTo?.({x: a.x, z: a.z, n: PEO[w].n, d: `${PEO[w].where} · ${PEO[w].role}`, r: 5}); ctx.phoneUI?.toggle(false);};
  function tomorrow(at = 'bashi', nm = '八市') {   // 阿财伯：八市明天的价；阿琴：鼓浪屿商行
    const T = ctx.trade?.core; if (!T) return ''; const d = day(), L = T.GD.map(g => ({n: g.n, a: T.price(at, g.id, d), z: T.price(at, g.id, d + 1)})).map(o => ({...o, k: o.z / o.a - 1})).sort((x, y) => Math.abs(y.k) - Math.abs(x.k)).slice(0, 4);
    return `<br><small>${nm}明天：${L.map(o => `${esc(o.n)} ${yen(o.z)}（${o.k >= 0 ? '涨' : '跌'} ${Math.abs(Math.round(o.k * 100))}%）`).join('，')}</small>`;}
  // 沈先生：今天那件旧物
  const today = d => S.tip === d && S.got !== d ? C.findOf(d) : null;
  const findLine = d => {const f = today(d); return f ? `<br><small>今天的旧物：${esc(f.where)}有一件${esc(f.n)}</small>` : S.got === d ? '<br><small>今天的旧物已经拿到了</small>' : '';};
  const findBtn = d => {const f = today(d); return f ? b('去拿旧物', () => {ctx.quests?.navTo?.({x: f.at[0], z: f.at[1], n: f.n, d: '沈先生说的旧物 · ' + f.where, r: 3}); ctx.phoneUI?.toggle(false);}) : '';};
  function html() {
    acts = []; C.seen(); save(); const d = day(), cr = credit(), trk = ctx.quests?.Q?.track; let h = '<div class="ct">';
    if (S.offers.length) h += '<h4>等你回话</h4>' + S.offers.map(f => {const j = C.by.get(f.id); return `<div class="it"><div class="rw">${av(j.who)}<div><b>${esc(PEO[j.who].n)} · ${esc(j.t)}</b><br>${esc(j.say)}<br><small>${pay(j)}</small></div></div><div class="bs">${b('接下', () => accept(j.id), 'm')}${b('这次不做', () => {C.refuse(j.id); if (call?.id === j.id) hideCall(); save(); redraw();})}</div></div>`;}).join('');
    h += `<h4>手上的活 ${S.hand.length} / ${CR.hand}</h4>`; if (!S.hand.length) h += '<div class="it"><small>现在没有活。认识的人每天会打一两个电话来。</small></div>';
    for (const q of S.hand) {const j = C.by.get(q.id), on = trk === 'tp:' + ID(j.id); h += `<div class="it${on ? ' on' : ''}"><span class="pay">${yen(j.r.money)}</span><b>${esc(j.t)}</b><br><small>${esc(PEO[j.who].n)} · ${left(q.due, now())}</small><br>${esc(TP.text(ID(j.id)))}<div class="bs">${b(on ? '正在带路' : '带路', () => {ctx.quests?.setTrack?.('tp:' + ID(j.id)); ctx.phoneUI?.toggle(false);}, 'm')}${b('退掉', () => drop(j.id))}</div></div>`;}
    if(ctx.egret)h += '<div class="bs"><button class="m" data-eg-list>小鹭 · 给街坊发消息</button></div>';
    h += `<h4>联系人 · 信用分 ${cr}</h4>`;
    for (const w of C.WHO) {const p = PEO[w], n = S.step[w] || 0, why = C.why(w, d, cr), j = C.plan(w, S, d); if (!C.met(w)) {if (open()) h += `<div class="it"><div class="rw">${av(w)}<div><b>${esc(p.n)}</b><br><small>还没认识 · ${esc(p.where)}${p.hours ? ` · ${p.hours[0]}:00～${p.hours[1]}:00` : ''}</small></div></div><div class="bs">${b('去打个招呼', () => lead(w))}</div></div>`; continue;}
      const t = C.offer(w) ? '等你回话' : why === 'hand' ? '有活在你手上' : why === 'credit' ? `下一件${j.contract ? '是供货合同' : '要信用分'}，信用分到 ${j.need} 才给` : why === 'wait' ? `${S.next[w] - d} 天后再找你` : '想找活，去当面问一声';
      h += `<div class="it"><div class="rw">${av(w)}<div><b>${esc(p.n)}</b> <small>${esc(p.role)} · ${esc(p.where)}</small><br><small>做完 ${n} / ${C.main[w].length} 件 · ${t}</small>${C.done(w) ? `<br><small>熟人好处：${esc(p.perk)}</small>${w === 'cai' ? tomorrow() : w === 'qin' ? tomorrow('gulangyu', '鼓浪屿商行') : w === 'shen' ? findLine(d) : ''}` : ''}</div></div><div class="bs">${b('去找人', () => lead(w))}${w === 'shen' && C.done(w) ? findBtn(d) : ''}</div></div>`;}
    if (S.msgs.length) h += '<h4>消息</h4>' + S.msgs.slice(-6).reverse().map(m => `<div class="it"><b>${esc(PEO[m.who].n)}</b> <small>第 ${Math.floor(m.at / 1440) + 1} 天 ${String(Math.floor(m.at % 1440 / 60)).padStart(2, '0')}:${String(Math.floor(m.at % 60)).padStart(2, '0')}</small><br>${esc(m.t)}</div>`).join('');
    return h + '</div>';
  }
  const open = () => ST.core.S.all, pg = ctx.phonePages.links, old = pg.html; pg.html = () => html() + (open() || ST.core.opened().has('play') ? old() : '');
  const gp = document.getElementById('gphone'); gp?.addEventListener('click', e => {const q = e.target.closest('[data-ctp]'); if (!q) return; e.stopPropagation(); acts[+q.dataset.ctp]?.();});
  const badge = () => {const a = gp?.querySelector('.xp-app[data-go="links"]'); if (!a) return; const n = C.unread() + S.offers.length; let e = a.querySelector('em'); if (!n) {e?.remove(); return;} if (!e) {e = document.createElement('em'); a.appendChild(e);} if (e.textContent !== String(n)) e.textContent = n;};

  // ================= 走近说话（阿敏、周姐、老陈、海生伯、沈先生）；阿财伯、林阿姨、阿琴那里 F 是买卖和送手信，派活就直接弹出来 =================
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.style.display = 'none'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr); let near = null, nearF = null, nearP = null, prK = '';
  const show = (a, c = '') => {const k = a ? a + '|' + c : ''; if (k === prK) return; prK = k; pr.style.display = a ? 'flex' : 'none'; if (a) {pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = c;}};
  function talk(w) {const p = PEO[w]; ST.face?.(w); if (!C.met(w)) {C.meet(w, now()); save(); ST.say({who: w, text: p.hi, talk: true}); return;}
    const j = C.bump(w, now(), credit()); save(); if (j) {showCall(j.id, 'meet'); return;}
    const why = C.why(w, day(), credit()); ST.say({who: w, text: why === 'hand' ? '手上那件先做完，不急。' : why === 'credit' ? `大单要看信用分，你现在 ${credit()} 分，到 ${C.plan(w, S, day()).need} 分我就给你。` : p.idle[day() % p.idle.length], talk: true, ms: 5});}
  (ctx.fTake = ctx.fTake || []).push(() => !!(near || nearF || nearP));
  addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '') || e.repeat) return;
    if (call && getComputedStyle(box).display !== 'none' && (e.code === 'Enter' || e.code === 'Escape')) {e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Enter') accept(call.id); else later(); return;}
    if (e.code !== 'KeyF' || !(near || nearF || nearP) || !walking() || ctx.cutscene || ctx.phoneUI?.open) return; e.preventDefault(); e.stopImmediatePropagation(); if (nearF) {grab(); return;} if (nearP) {lift(); return;} const w = near; near = null; show(); talk(w);}, true);

  // ================= 沈先生说的旧物：走到 120 米内摆一只小木箱，头上一颗星；走近按 F 捡 =================
  const T3 = ctx.THREE; let fobj = null;
  function findMesh() {const g = new T3.Group(), m = (geo, c, y, basic) => {const o = new T3.Mesh(geo, basic ? new T3.MeshBasicMaterial({color: c}) : new T3.MeshStandardMaterial({color: c, roughness: .8})); o.position.y = y; o.castShadow = !basic; g.add(o); return o;};
    m(new T3.BoxGeometry(.5, .3, .4), '#8a5a32', .15); m(new T3.BoxGeometry(.54, .06, .44), '#6b4325', .33); m(new T3.OctahedronGeometry(.14), '#ffd34d', .8, true).name = 'star'; g.name = 'ct_find'; return g;}
  const dropFind = () => {if (!fobj) return; ctx.scene.remove(fobj.g); fobj.g.traverse(o => {if (o.isMesh) {o.geometry.dispose(); o.material.dispose();}}); fobj = null;};
  function tendFind(p, d) {const f = today(d), want = f && Math.hypot(p.x - f.at[0], p.z - f.at[1]) < 120 ? f : null; if (!want || T3 === undefined) {dropFind(); return null;}
    if (!fobj || fobj.f !== want) {dropFind(); const g = findMesh(); g.position.set(want.at[0], ctx.ground(want.at[0], want.at[1]), want.at[1]); ctx.scene.add(g); fobj = {g, f: want};} return want;}
  function grab() {const f = C.pick(now()); nearF = null; show(); if (!f) return; dropFind(); G.addItem?.(f.n); C.say('shen', `拿到${f.n}了？这种东西，现在不好找了。`, now()); save(); toast(`捡到「${f.n}」`, '放进背包了，回家能摆上置物架'); redraw();}
  // ================= 要动手拿的货（步骤 ev: ct_pick，item 是拿到的东西，只用来提示，不进任务小背包）：在 at 摆一只货箱，boat 给了就在水边靠一条舢板；走近按 F 拿起 =================
  let pobj = null;
  function boatMesh() {const g = new T3.Group(), wood = new T3.MeshStandardMaterial({color: '#7a5434', roughness: .9}), dark = new T3.MeshStandardMaterial({color: '#4a3020', roughness: .9}), m = (w, h, d, x, y, z, mt) => {const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), mt); o.position.set(x, y, z); g.add(o); return o;};
    m(1.3, .3, 4.2, 0, .15, 0, wood); m(.08, .45, 4.2, -.65, .38, 0, dark); m(.08, .45, 4.2, .65, .38, 0, dark); m(1.3, .45, .08, 0, .38, -2.1, dark); m(1.1, .06, .5, 0, .5, .6, dark); g.name = 'ct_boat'; return g;}
  const dropPick = () => {if (!pobj) return; for (const g of pobj.gs) {ctx.scene.remove(g); g.traverse(o => {if (o.isMesh) {o.geometry.dispose(); o.material.dispose();}});} pobj = null;};
  function tendPick(p) {let want = null;
    for (const h of S.hand) {const j = C.by.get(h.id), s = j?.steps.find(x => x.ev === 'ct_pick'); if (s && Math.hypot(p.x - s.at[0], p.z - s.at[1]) < 120 && ctx.taskpoints.ext.text(ID(j.id)) === s.t) {want = {j, s}; break;}}
    if (!want) {dropPick(); return null;}
    if (!pobj || pobj.s !== want.s) {dropPick(); const s = want.s, c = findMesh(), gs = [c]; c.position.set(s.at[0], ctx.ground(s.at[0], s.at[1]), s.at[1]); ctx.scene.add(c);
      if (s.boat) {const b = boatMesh(); b.position.set(s.boat[0], .2, s.boat[1]); b.rotation.y = s.boat[2] || 0; ctx.scene.add(b); gs.push(b);} pobj = {gs, s: want.s, j: want.j};}
    return want;}
  function lift() {const w = nearP; nearP = null; show(); if (!w) return; dropPick(); ctx.emit('ct_pick', w.j.id); toast((w.s.who || '') + '：', (w.s.say || '') + (w.s.item ? ` · 拿到「${w.s.item}」` : ''));}
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (fobj) fobj.g.getObjectByName('star').rotation.y += dt * 2; if (pobj) pobj.gs[0].getObjectByName('star').rotation.y += dt * 2;});

  // ================= 每帧 =================
  // 忙着：开车、坐船坐车、玩别的、看剧情、开着手机，都不响铃
  const onBoard = () => !!(ctx._ferry?.ride || ctx.cityBus?.state?.()?.riding || ctx.metroRide?.R?.aboard || ctx.cruiseRide?.sailing?.() || ctx.sharedBike?.active);
  const busy = () => !walking() || onBoard() || !!ctx.cutscene || !!ctx.phoneUI?.open || ST.busy || ST.speaking || !!ctx.avatar?.busy?.() || !!ctx.work?.cur?.() || !!ctx.sport?.busy?.() || !!ctx.fishing?.busy?.() || !!ctx.trade?.state?.()?.cur || !!document.getElementById('xtitle') || !!document.getElementById('load') || !!window.xmUI?.popupBusy?.() || document.body.classList.contains('xhold');
  let slow = 0, hold = 0, tell = false, told = '', hint = 12; const popped = new Set();
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    if (call && (call.t -= dt) <= 0) later(); slow -= dt; if (slow > 0) return; slow = .5; const p = P(), t = now(); if (!p || !Number.isFinite(t)) return; const bz = busy(); hold = bz ? 0 : hold + .5; if (hint > 0) {hint -= .5; return;}
    for (const w of C.WHO) if (!C.met(w) && PEO[w].met.some(s => ST.core.S.done[s])) {C.meet(w, t); save(); tell = true;}
    sweep(); place(); if (ctx.phoneUI?.open) badge();
    for (const w of C.WHO) if (PEO[w].own) ST.stand(w, (C.met(w) || open()) && (shift(w) || !!C.mine(w)), PEO[w].at);
    if (hour() >= 7 && C.tip(t)) {save(); tell = true; redraw();}   // 沈先生熟了：每天一条旧物的消息
    const r = C.tick({now: t, credit: credit(), quiet: hold < 2}); if (r) {save(); if (r.ring) showCall(r.job.id); else tell = true; redraw();}
    if (C.done('min')) {const q = ctx.news?.core?.S.days[day()], m = t % 1440, f = q?.flash?.filter(x => !x.out).sort((a, c) => a.m - c.m)[0], k = day() + ':' + f?.m; if (f && m >= f.m - 30 && m < f.m && told !== k) {told = k; const x = ctx.news.core.by.get(f.id); C.say('min', `先透个风：半小时后${x.where}那边有事，「${x.t.split('，')[0]}」。`, t); save(); tell = true;}}
    if (tell && hold > 2) {tell = false; if (C.unread()) toast(`${C.unread()} 条新消息`, '手机「街坊」里看');}
    if (call && (ctx.cutscene || ST.busy || !walking())) hideCall();   // 响到一半上车、进剧情：留在消息里
    near = null; nearF = null; nearP = null; const fd = tendFind(p, day()), pk = tendPick(p); if (!walking() || ctx.cutscene || ctx.phoneUI?.open || call || ST.busy || ST.mute?.()) {show(); return;}
    if (fd && Math.hypot(p.x - fd.at[0], p.z - fd.at[1]) < 2.2) {nearF = fd; show(`捡起${fd.n}`, '沈先生说的那件老东西'); return;}
    if (pk && Math.hypot(p.x - pk.s.at[0], p.z - pk.s.at[1]) < 2.2) {nearP = pk; show(`拿起${pk.s.item || '货箱'}`, pk.s.who || pk.j.t); return;}
    for (const w of C.WHO) {const a = where(w), q = Math.hypot(p.x - a.x, p.z - a.z); if (q > NEAR) continue;
      if (PEO[w].own) {if (a.av && q < 2.6) near = w;} else if (hold > 1) {if (!C.met(w)) {if (open()) {C.meet(w, t); save(); ST.say({who: w, text: PEO[w].hi, talk: true});} continue;} const j = C.bump(w, t, credit()); if (j && !popped.has(j.id + S.asked[w])) {popped.add(j.id + S.asked[w]); save(); showCall(j.id, 'meet');}}}
    if (near) {const o = C.offer(near) || !C.why(near, day(), credit(), true) && (S.asked[near] !== day() || C.plan(near, S, day(), true)?.perk); show(!C.met(near) ? `和${PEO[near].n}打个招呼` : o ? `${PEO[near].n}有事找你` : `和${PEO[near].n}聊两句`, PEO[near].role);} else show();
  });
  console.log(`会找你的人：${C.WHO.length} 位，认识 ${C.WHO.filter(C.met).length} 位，手上 ${S.hand.length} 件`);
  return ctx.contacts = {core: C, offer: showCall, accept, drop, lead,
    askJob(w,id) {
      if (!C.WHO.includes(w)||!C.met(w)||C.mine(w)) return false;
      if (!C.offer(w) && C.plan(w,S,day(),true)?.id===id) {C.bump(w,now(),credit());save();}
      return C.offer(w)?.id===id && accept(id);
    },
    open: () => {if (!ctx.phoneUI) return; ctx.phoneUI.toggle(true); ctx.phoneUI.page = 'links'; ctx.phoneUI.render();}, state: () => JSON.parse(JSON.stringify(S))};
}
