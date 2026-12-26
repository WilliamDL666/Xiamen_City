// 生图建模 12-17：新主线《阿嬷的明信片》的界面和接线（任务书 docs/任务书_1217_主线和玩法串联.md 第一节）
//   规则在 story_core.js，专门的小任务和章末场面在 story_scenes.js，台词、奖励、顺序只改 data/content/story.json
//   这里管：对话卡、走近说话、到没到地方、功能一个个亮起来、手机「任务」「设置」里加的几行
// quest.js 建任务系统时调 makeStory；剧本没读到就返回 null，quest.js 照旧走老主线。地址带 ?oldquest 也走老主线
// 对外 ctx.story = {core, cur(), say(o), busy, showAll(on), replay(id), where(who)}
import {makeStoryCore} from './story_core.js?v=1012';
import {makeToy} from './toy.js?v=1012';
import {makeStoryAlbum} from './story_album.js?v=1012';
import {NPC_ART} from './ui_art.js?v=1012';

const DATA = /[?&]oldquest\b/.test(globalThis.location?.search || '') ? null
  : await fetch(new URL('./data/content/story.json?v=1012', import.meta.url), {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null);

// F 键先问主线：这个监听在模块载入时就登记，排在所有系统前面，站在民宿门口搬桌子才不会变成进屋睡觉
const takeF = [];
addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return; for (const f of takeF) if (f()) {e.preventDefault(); e.stopImmediatePropagation(); return;}}, true);

const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ls = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
// 说话的人：头像（assets/ui/npc/<art>.webp，没有就用色块字）、颜色、没有现成的人时的长相
const CAST = {
  pian: {art: 'pian', a: '琴', c: '#7a6a52', look: {shirt: '#5b5348', pants: '#33302c', hairStyle: 'elder', hair: '#b9b6b0', age: 'elder'}},
  me: {a: '我', c: '#ff7a45'}, lin: {art: 'ferry', a: '林', c: '#16a6a0'}, qin: {art: 'qin', a: '琴', c: '#c8553d'}, chen: {art: 'chen', a: '陈', c: '#2f8fe0', look: {shirt: '#3d6f9f', pants: '#2f3440', hair: '#2a2420'}},
  cai: {art: 'cai', a: '财', c: '#6f8a5a', look: {shirt: '#6f8a5a', pants: '#3a3a3a', hairStyle: 'elder', hair: '#cfcfcf', age: 'elder'}, at: [-2056, -1986]},
  hai: {art: 'hai', a: '海', c: '#3f6f9f', look: {shirt: '#35597c', pants: '#4a4436', hairStyle: 'elder', hair: '#e2e2de', age: 'elder'}, at: '沙坡尾'},
  min: {art: 'min', a: '敏', c: '#d9785f', look: {shirt: '#f0d9b0', pants: '#39506a', hair: '#3a241c'}, at: [-739.3, 211.2]},
  zhou: {art: 'zhou', a: '周', c: '#8a5fa8', look: {shirt: '#8a5fa8', pants: '#2c2c34', hair: '#231a18'}, at: [3186, -6676]}, shen: {art: 'shen', a: '沈', c: '#7a6a52', look: {shirt: '#5b5348', pants: '#33302c', hairStyle: 'elder', hair: '#b9b6b0', age: 'elder'}},
};
// 还没开放的：底栏按钮和手机图标先不显示（快捷键照样能用）。键是 story.json 的 unlock
const LOCK = {
  map_lines: ['#bar [data-m=fly]'], bike: ['#bar [data-m=bike]', 'job'], drive: ['#bar [data-m=drive]'], garage: ['#bar [data-gar]', 'garage'], play: ['#bar [data-qs]', '#bar [data-play]', '#bar [data-moves]', '#bar .tod', '#bar .sep', 'play'],
  camera: ['photos'], work: ['work'], sport: ['sport'], shop: ['eshop'], metro: ['metro'], trade: ['trade'], news: ['news'], biz: ['biz']};
const KIND = {eat: 'eat', taxi_done: 'taxi', food_done: 'food', ferry: 'ferry', vehicle_buy: 'vehicle_buy'};   // 手机任务页、教学提示认得的老目标名

export function makeStory(ctx, api, ui) {
  if (!DATA || !DATA.chapters) return null;
  const {THREE, scene} = ctx, W = () => ctx.wallet, mode = () => api.getMode(), me = () => mode() === 'drive' ? api.drive.S : mode() === 'walk' ? api.P : null;
  const raw = ls.get('story', null), q0 = ls.get('quests', null) || {}, homes = () => ls.get('homes', null)?.owned || [], cars = () => (ls.get('garage', null)?.owned || []).filter(id => !/^(mint|bike|police)$/.test(id));
  const stamps = () => api.game?.S?.stamps || ls.get('stamps', {}) || {}, who = k => {const [n, r] = String(DATA.who[k] || k).split(' · '); return {n, r: r || ''};};
  const SC = {scenes: {}, ends: {}};                                             // story_scenes.js 填进来
  const guideAt = n => (api.guide?.items || []).find(o => o.n === n) || null;
  const price = id => (ctx.homes?.HOMES || []).find(h => h.id === id)?.price || 0;

  const core = makeStoryCore(DATA, raw, {
    save: S => ls.set('story', S), price,
    has(ev, m) {
      if (ev === 'home_buy') return homes().some(id => !m.min_price || price(id) >= m.min_price);
      if (ev === 'vehicle_buy') return cars().length > 0;
      if (ev === 'biz_buy') return Object.keys(ls.get('life', null)?.biz || {}).length > 0;
      if (ev === 'job_level') return (ctx.work?.jobs?.() || []).some(j => (j.lv || 1) >= (m.min_lv || 1));
      return false;
    },
    did(g) {                                                                     // 老玩家以前做过的
      if (g.k === 'arrive') return !!stamps()[g.at];
      if (g.k !== 'ev') return false;
      if (g.ev === 'ferry') return (q0.main || 0) > 5 || !!ls.get('achv', null)?.p?.ferry_1 || !!ls.get('achv', null)?.u?.ferry_1;
      return g.ev === 'eat' && (q0.eat || []).includes(g.match?.arg);
    },
    pay: (n, s) => W()?.add(n, '主线完成 · ' + s.t),
    onDone: finished, onStep: begin, onCount: () => ui.refresh(),
    onEnd(e, {shift}) {                                                          // 五种结局：称号写在居民证上，纪念品进背包（能摆上置物架）
      queue.push({kind: 'banner', k: shift ? '换了主业' : '主线通关', t: e.n, x: e.line});
      if (core.keep(e.id)) queue.push({kind: 'run', f: () => {ctx.game?.addItem?.(e.gift); ctx.toast?.('收到纪念品 · ' + e.gift, '放进背包了，在家里的置物架上能摆出来');}});
    },
  });
  // 以前玩过的（做完教学、盖过几个章、买过车房、做过主线，任意一样；新档一开局脚下就会自动盖一两个，不算）：全部显示，从第一章开始，做过的直接算
  if (raw === null && ((q0.main || 0) > 0 || Object.values(q0.side || {}).some(x => x?.done) || ls.get('tut', null)?.done || Object.keys(stamps()).length > 3 || homes().length || cars().length)) core.markOld();

  // ---------------- 对话卡 ----------------
  const css = document.createElement('style');
  css.textContent = `
#stCard{position:fixed;left:50%;bottom:118px;transform:translate(-50%,14px);z-index:12;box-sizing:border-box;width:min(520px,calc(100vw - 28px));display:flex;gap:12px;align-items:center;padding:12px 16px 12px 12px;border-radius:24px;background:var(--ui-cream,#fff8ec);color:var(--ui-ink,#3a3f4b);border:3px solid var(--ui-rim2,#f0d6b8);box-shadow:0 10px 30px rgba(30,40,70,.24);font:15px/1.6 var(--ui-font,"Microsoft YaHei",sans-serif);opacity:0;pointer-events:none;transition:opacity .25s,transform .3s cubic-bezier(.3,1.4,.5,1);cursor:pointer}
#stCard.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
#stCard .av{flex:none;width:60px;height:60px;border-radius:50%;overflow:hidden;background:var(--c);color:#fff;font-weight:900;font-size:24px;display:flex;align-items:center;justify-content:center;border:3px solid #fff;box-shadow:0 2px 0 rgba(0,0,0,.1)}
#stCard .av img{width:100%;height:100%;object-fit:cover}
#stCard .bd{flex:1;min-width:0}#stCard .hd{display:flex;gap:8px;align-items:baseline}#stCard .hd b{font-size:15px;font-weight:900}#stCard .hd small{font-size:12px;font-weight:700;color:var(--ui-dim,#7d7466)}
#stCard .sy{font-size:15.5px;font-weight:700;margin-top:1px}#stCard .go{display:inline-block;margin-top:4px;font-size:12.5px;font-weight:900;color:var(--ui-orange-d,#c9714c)}
#stCard .x{align-self:flex-start;font-size:11px;font-weight:800;color:var(--ui-dim,#7d7466);white-space:nowrap}
#stCard.sub{bottom:128px;width:auto;max-width:min(640px,calc(100vw - 28px));padding:7px 18px;border-radius:999px;border:0;background:rgba(24,30,44,.72);color:#fff;pointer-events:none}#stCard.sub .av,#stCard.sub .x,#stCard.sub .go,#stCard.sub small{display:none}#stCard.sub .bd{display:flex;gap:10px;align-items:baseline}#stCard.sub .sy{margin:0;font-size:15px}
body.xphone #stCard{display:none!important}   /* 手机开着：对话等手机收了再出 */
body:has(#stCard.on) #qdone{top:13%!important}
body:has(#stCard.on:not(.sub)) :is(#stDo,#stPrompt){bottom:228px!important}   /* 有人说话时，按 F 的提示挪到对话卡上面 */
@media (min-width:701px) and (max-width:1120px){#stCard{left:68px;transform:translate(0,14px);width:min(520px,calc(100vw - 350px))}#stCard.on{transform:none}}
@media (max-width:700px){#stCard{bottom:calc(92px + env(safe-area-inset-bottom));padding:9px 12px 9px 9px}#stCard .av{width:46px;height:46px;font-size:19px}#stCard .sy{font-size:14px;line-height:1.45}#stCard .x{display:none}}
body.st-near .xprompt:not(#stPrompt):not(#stDo),body.st-near #gprompt,body.st-near .xhint,body.st-near .xfish-prompt,body.xphone .xfish-prompt,body:has(#stCard.on.talk) .xfish-prompt,body:has(#stCard.on.talk) .xprompt,body:has(#stCard.on.talk) .xhint{display:none!important}
body.st-scene #hudR,body.st-scene #bar,body.st-scene #qarrow,body.st-scene #where,body.st-scene #brand,body.st-scene #help,body.st-scene .xprompt,body.st-scene #xent{opacity:0!important;pointer-events:none!important}
body.xdrive #stSkip{bottom:172px!important}#stSkip{position:fixed;right:18px;bottom:112px;z-index:11;min-height:38px;padding:0 16px;border-radius:999px;border:2px solid var(--ui-rim2,#f0d6b8);background:var(--ui-cream,#fff8ec);color:var(--ui-dim,#7d7466);font:800 13px var(--ui-font,"Microsoft YaHei",sans-serif);cursor:pointer;box-shadow:0 4px 14px rgba(30,40,70,.18)}body.st-scene #stSkip{display:none!important}
.st-row{display:flex;gap:8px;margin-top:8px}.st-row button{flex:1;min-height:36px;border-radius:999px;border:2px solid var(--ui-rim2,#f0d6b8);background:var(--ui-hi,#fff3ea);color:var(--ui-ink,#3a3f4b);font:800 13px var(--ui-font,"Microsoft YaHei",sans-serif);cursor:pointer}.st-row button.on{background:var(--ui-orange,#ff7a45);border-color:var(--ui-orange,#ff7a45);color:#fff}`;
  document.head.appendChild(css);
  const lockCSS = document.createElement('style'); document.head.appendChild(lockCSS);
  const el = document.createElement('div'); el.id = 'stCard'; el.setAttribute('role', 'status'); document.body.appendChild(el);
  const pr = document.createElement('div'); pr.id = 'stPrompt'; pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);

  const queue = []; let now = null, left = 0, gap = 0, scening = null;
  const textMs = t => Math.min(11, 2.6 + String(t).length * .13);
  const say = o => {queue.push(Object.assign({kind: 'say'}, o)); return o;};
  // 自己说话：用玩家现在的样子和名字
  let face = '', faceOf = ''; const myFace = () => {try {const k = JSON.stringify(ctx.avatar.get()); if (k !== faceOf) {faceOf = k; face = ctx.avatar.snapshot({w: 128, h: 128, frame: 'face', bg: '#ffe3cf'}) || '';}} catch (e) {} return face;};
  // 别人的头像：有画好的用画，没有就照他的长相拍一张
  const shots = new Map(); const artOf = c => {if (c === CAST.me) return myFace(); if (c.art && NPC_ART.has(c.art)) return `../assets/ui/npc/${c.art}.webp`; if (!c.look) return ''; if (!shots.has(c)) {let u = ''; try {u = ctx.avatar.snapshot({w: 128, h: 128, frame: 'face', bg: '#f3e6cf', look: c.look}) || '';} catch (e) {} if (!u) return ''; shots.set(c, u);} return shots.get(c);};
  function showCard(o) {
    const c = CAST[o.who] || CAST.me, w = who(o.who), drv = mode() === 'drive', mine = c === CAST.me, img = drv ? '' : artOf(c); if (mine) w.n = ctx.avatar?.profile?.()?.name || '我';
    el.className = (drv ? 'sub' : '') + (o.talk ? ' talk' : ''); el.style.setProperty('--c', c.c);
    el.innerHTML = `<span class="av">${img ? `<img src="${img}" alt="">` : esc(c.a)}</span><div class="bd"><div class="hd"><b>${esc(w.n)}</b><small>${esc(w.r)}</small></div><div class="sy">${esc(o.text)}</div>${o.go ? `<span class="go">▸ ${esc(o.go)}</span>` : ''}</div><span class="x">${o.talk ? 'F 继续' : 'Enter 收起'}</span>`;
    void el.offsetWidth; el.classList.add('on');
  }
  const hide = () => {el.classList.remove('on'); now = null; gap = .35;};
  const popOn = () => !!window.xmUI?.popupBusy?.();
  // 别的「按 F」（买票、委托）先来问一声：主线的人在跟前、正在说话、弹窗没出完时让开。按了 F 就当是收起这句话
  const talking = () => now?.kind === 'say';                                    // ui.js 的弹窗队：我在说话时先排着
  let asked = 0; const mute = () => {if (!near && now?.kind !== 'say' && !popOn() && !(queue.length && gap > 0)) return false; asked = performance.now(); return true;};
  el.addEventListener('click', hide);
  addEventListener('keydown', e => {if (e.code === 'Enter' && now?.kind === 'say' && !/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '') && !document.querySelector('#tpCard[style*="block"],dialog[open]')) hide();});
  // 屏幕当中开着大窗口（小吃摊、商店、证件……）：主线先不插话，等关了再说
  let winT = 0, win = false;
  const bigWin = () => {
    const n = performance.now(); if (n - winT < 250) return win; winT = n; win = false;
    for (let e = document.elementFromPoint(innerWidth / 2, innerHeight * .45); e && e !== document.body; e = e.parentElement) {
      if (e.tagName === 'CANVAS' || e.id === 'app' || /^st[A-Z]/.test(e.id)) return false;
      if (getComputedStyle(e).position === 'fixed') {const r = e.getBoundingClientRect(); return win = r.width * r.height > innerWidth * innerHeight * .2;}
    }
    return false;
  };
  const blocked = () => !!document.getElementById('load') || !!document.getElementById('xtitle') || ctx.phoneUI?.open || !!ctx.cutscene || document.body.classList.contains('xhold') || bigWin();
  // 人在室内时外面的楼是收起来的，拍不了章末场面：先存着，出了门、没人说话时再放
  const indoors = () => {try {return !!ctx.indoor?.state?.()?.on;} catch (e) {return false;}}; let later = '';
  let popWait = 0, open = 4;                                                    // open：一进来等别的提示条（居民证收好了）收掉再开口，最多 4 秒
  function pump(dt) {
    if (later && !now && gap <= 0 && !queue.length && !scening && !blocked() && !indoors()) {const id = later; later = ''; playEnd(id); return;}
    if (gap > 0) gap -= dt;
    if (now) {if (now.kind === 'say' && blocked()) {queue.unshift(now); hide(); return;} left -= dt; if (left <= 0) hide(); return;}
    if (popOn() && popWait < 15) {popWait += dt; return;}                        // 盖章、新的一天还没出完：等它
    popWait = 0; if (gap > 0 || !queue.length || blocked() || (scening && queue[0].kind !== 'say')) return;   // 小任务进行中只放对话
    if (open > 0 && +document.getElementById('toast')?.style.opacity > .5) {open -= dt; return;} open = 0;
    const o = queue.shift();
    if (o.kind === 'say') {now = o; left = o.ms || textMs(o.text); showCard(o);}
    else if (o.kind === 'banner') {ui.banner(o.k, o.t, o.r || 0, o.x || ''); gap = .5;}   // 横幅收了（popOn）再接着说话
    else if (o.kind === 'end') {if (indoors()) {later = o.id; core.seen(o.id);} else playEnd(o.id);}
    else if (o.kind === 'run') o.f();
  }

  // ---------------- 一步做完、下一步开始 ----------------
  let shown = new Set(core.opened());
  function finished(s, {auto, paid}) {
    if (s.unlock?.includes('police')) api.garage?.unlock('police');
    if (s.id === 'c1a' && ui.pier) {if (!stamps()[ui.pier.goal.n]) api.game.stampAt(ui.pier.goal.n); if (stamps()[ui.pier.goal.n] && !auto) ui.pier.complete();}
    if (auto) {say({who: s.who, text: `「${s.t}」以前做过，直接算完成。`, ms: 3.2}); return;}
    if (s.g.k === 'talk') say({who: s.g.who, text: s.say, talk: true});
    say({who: s.dw || (s.g.k === 'talk' ? s.g.who : s.who), text: s.done, talk: s.g.k === 'talk'});   // dw：做完那句是谁说的（人不在跟前就自己说）
    queue.push({kind: 'banner', k: '主线完成', t: s.t, r: paid, x: s.last ? s.ch + ' · 完成' : ''});
    if (s.last && s.end) queue.push({kind: 'end', id: s.end});
  }
  // 第六章的台风定在哪天：一进第六章就定在明天，拖着没做就往后挪；早报（news.js）按 ctx.typhoonDay 提前一天登。做完系船送饭以后不再动
  const TD = 'xm.typhoonDay'; {const n = parseInt(localStorage.getItem(TD), 10); if (n >= 0) ctx.typhoonDay = n;}
  function typhoon(s) {
    const now = api.game.clock?.(); if (!s || !/^c6[a-d]$/.test(s.id) || !isFinite(now)) return; const d = Math.floor(now / 1440);
    if (ctx.typhoonDay >= d) return; ctx.typhoonDay = d + 1; try {localStorage.setItem(TD, d + 1);} catch (e) {} ctx.emit?.('typhoon', {day: d + 1});
  }
  function begin(s, {passed = []} = {}) {
    applyLocks(); ui.refresh(); typhoon(s);
    const ch = DATA.chapters[s.ci]; if (s.first) queue.push({kind: 'banner', k: s.ch, t: ch.line, x: '明信片 · ' + ch.card});
    for (const u of core.opened()) if (!shown.has(u)) {shown.add(u); const o = DATA.unlocks?.[u]; if (o && !core.S.all && u !== 'police') queue.push({kind: 'run', f: () => ctx.toast?.('可以用了 · ' + o.n, o.s)});}
    intro(s); void passed;
  }
  // 要当面说的那一步，开头不抢着说，只提示去找谁；其余的先说一句
  function intro(s) {if (s.g.k === 'talk') say({who: 'me', text: s.t + '。', go: nextText(s)}); else say({who: s.who, text: s.say, go: s.t});}

  // ---------------- 去哪儿、下一步怎么做 ----------------
  const SPOT_EV = {outfit: '世茂海峡大厦', home_buy: '沙坡尾'};
  function person(k) {                                                           // 现成的人在哪：林阿姨、阿琴（gifts.js），阿财伯（任务点 / 交易行），其余自己摆
    const n = (k === 'lin' || k === 'qin') && ctx.gifts?.NPC?.find(o => o.id === k && o.av);   // 只认这两位：gifts.js 的 zhou 是索道站小周，不是 SM 的周姐
    if (n) return {x: n.x, z: n.z, y: n.y, n: n.n};
    if (k === 'lin' || k === 'qin') {const s = ctx.spots?.find(o => o.name === (k === 'lin' ? '轮渡码头 · 林阿姨' : '龙头路 · 阿琴')); if (s) return {x: s.x, z: s.z, n: who(k).n};}
    if (k === 'cai') {const w = ctx.spots?.find(o => o.name === '八市货栈'); if (w) return {x: w.x, z: w.z, n: '阿财伯', shown: true};   // 交易行的掌柜就是他，白天晚上都在
      const p = ctx.taskpoints?.list?.find(o => o.npc?.n === '阿财伯'); if (p) return {x: p.hx, z: p.hz, n: '阿财伯', shown: !!(p.giver && p.giver.visible && p.giver.parent)};}
    const own = extras.get(k); if (own) return own;
    const c = CAST[k], b = c && (Array.isArray(c.at) ? {x: c.at[0], z: c.at[1]} : c.at && ui.placeOf(c.at)); return b ? {x: b.x + (c.off?.[0] || 0), z: b.z + (c.off?.[1] || 0), n: who(k).n, base: true} : null;
  }
  // 自己摆的人：走到 120 米内才摆，走远了收掉
  const TOY = makeToy(THREE), extras = new Map(), stands = new Map();   // stands：会找你的人（contacts.js）要常站着的，值是站的地方（没给就用 CAST 的）
  const free = (x, z) => {for (let r = 0; r < 18; r++) for (let a = 0; a < 12; a++) {const px = x + Math.cos(a / 6 * Math.PI) * r, pz = z + Math.sin(a / 6 * Math.PI) * r, g = ctx.ground(px, pz); if (g > .3 && !(ctx.blocked && ctx.blocked(px, pz, g + .5))) return [px, pz]; if (!r) break;} return [x, z];};
  function put(k, x, z, yaw = 0) {
    drop(k); const [px, pz] = free(x, z), y = ctx.ground(px, pz), av = TOY.chibi(CAST[k]?.look || {}); av.name = 'story_' + k; av.position.set(px, y, pz); av.rotation.y = yaw; av.traverse(m => {if (m.isMesh) m.castShadow = true;}); scene.add(av);
    const o = {x: px, z: pz, y, n: who(k).n, av, k}; extras.set(k, o); return o;
  }
  function drop(k) {const o = extras.get(k); if (o) {scene.remove(o.av); extras.delete(k);}}
  function tendPeople() {
    const s = core.cur(), P = me(), need = new Set(); const g = s && core.leaf(s);
    if (g?.k === 'talk' && P) {const p = person(g.who); if (p && Math.hypot(P.x - p.x, P.z - p.z) < 120 && CAST[g.who]?.look && (p.base || p.av || p.shown === false)) {need.add(g.who); if (!extras.has(g.who)) put(g.who, p.x, p.z, Math.atan2(P.x - p.x, P.z - p.z));}}
    if (P && !scening) for (const [k, s] of stands) {const c = CAST[k], a = s || c?.at; if (!c?.look || !Array.isArray(a) || Math.hypot(P.x - a[0], P.z - a[1]) > 120) continue; need.add(k); if (!extras.has(k)) put(k, a[0], a[1], Math.atan2(P.x - a[0], P.z - a[1]));}
    for (const [k, o] of extras) {if (o.keep || need.has(k)) {if (o.av.parent !== scene) scene.add(o.av); continue;} if (!P || Math.hypot(P.x - o.x, P.z - o.z) > 45) drop(k);}
  }
  function target(s = core.cur()) {
    if (!s) return null; const g = core.leaf(s);
    if (g.k === 'talk') {const p = person(g.who); if (p) return {x: p.x, z: p.z, n: who(g.who).n};}
    if (g.k === 'scene' && SC.scenes[g.id]?.at) {const p = SC.scenes[g.id].at(); if (p) return p;}
    if (g.ev === 'home_buy' && g.match?.min_price) return null;   // 换大房在手机里挑，别把箭头指到沙坡尾的小屋
    if (g.ev === 'trade_trip' && !ctx.trade?.loaded?.()) {const L = ctx.trade?.points || [], P = me(), far = p => P ? Math.hypot(p.x - P.x, p.z - P.z) : 0, p = (ctx.trade?.state?.()?.tut ?? 0) < 3 ? L.find(q => q.id === 'bashi') : L.filter(q => q.id !== 'gulangyu' || far(q) < 700).sort((a, b) => far(a) - far(b))[0]; if (p) return {x: p.x, z: p.z, n: p.p?.n || '八市货栈'};}   // 手里没货就指去货栈；有货时交易行自己带路
    if (g.ev === 'gift') {const p = person('lin'); if (p) return {x: p.x, z: p.z, n: who('lin').n};}
    if (g.ev === 'fish_catch') {const P = me() || {x: -720, z: 200}; let b = null, bd = 1e9; for (const t of ctx.fishing?.spots || []) {const x = t.px ?? t.x, z = t.pz ?? t.z, d = Math.hypot(x - P.x, z - P.z); if (d < bd) {bd = d; b = {x, z, n: t.n || t.name || '钓点'};}} if (b) return b;}
    const n = g.at || s.at || (g.k === 'ev' && s.g.of ? s.g.of.find(x => x.at)?.at : null) || SPOT_EV[g.ev]; return n ? ui.placeOf(n) : null;
  }
  function nextText(s = core.cur()) {
    if (!s) return ''; const g = core.leaf(s);
    if (g.k === 'arrive') return '前往' + g.at; if (g.k === 'talk') return `找到${who(g.who).n}，按 F 说话`; if (g.k === 'scene') {const c = SC.scenes[g.id], n = c?.at?.()?.n || g.at; return c?.drive ? `开车到${n}，就能出发` : `到${n}，按 F 开始`;}
    return s.hint && /^(home_buy|trade_trip|biz_buy)$/.test(g.ev) ? s.hint : DATA.how?.[g.ev] || s.t;
  }

  // ---------------- 每帧：到没到、走近说话、小任务入口 ----------------
  let t = 0, slow = 0, near = null, hint0 = '', parted = true;
  function look() {
    near = null; const s = core.cur(), P = me(); if (!s || !P || scening || ctx.phoneUI?.open || ctx.cutscene) return;
    const m = mode(), g = core.leaf(s);
    for (const a of core.wants('arrive')) {
      if (s.id === 'c1a' && ui.pier) {if (m === 'walk' && !ctx.cityBus?.riding && !ctx.tutorial?.active && Math.hypot(P.x - ui.pier.goal.x, P.z - ui.pier.goal.z) < 14) {core.arrive(a.at); return;} continue;}
      const c = guideAt(a.at), d = ui.placeOf(a.at); if ((c && Math.hypot(P.x - c.x, P.z - c.z) < 70) || (d && Math.hypot(P.x - d.x, P.z - d.z) < 30)) {core.arrive(a.at); return;}
    }
    if (m === 'drive' && g.k === 'scene' && SC.scenes[g.id]?.drive && !ctx.work?.cur?.()) {   // 开着车到了起点，直接开始；放下过一次要先离开再回来
      const p = target(s), d = p ? Math.hypot(P.x - p.x, P.z - p.z) : 1e9; if (d > 200) parted = true; else if (d < (SC.scenes[g.id].r || 60) && parted) {parted = false; runScene(g.id, s);} return;
    }
    if (m !== 'walk' || ctx.cityBus?.riding || ctx.work?.cur?.()) return;
    if (g.k === 'talk') {const p = person(g.who); if (p && Math.hypot(P.x - p.x, P.z - p.z) < 3.4) near = {t: '和' + who(g.who).n + '说话', s: who(g.who).r, f: () => {const p1 = extras.get(g.who); if (p1) p1.av.rotation.y = Math.atan2(P.x - p1.x, P.z - p1.z); core.talk(g.who);}};}
    else if (g.k === 'scene') {const p = target(s), r = SC.scenes[g.id]?.r || 30; if (p && Math.hypot(P.x - p.x, P.z - p.z) < r) near = {t: s.t, s: '按 F 开始', f: () => runScene(g.id, s)};}
  }
  takeF.push(() => {if (!near || scening || ctx.photo?.on || document.body.classList.contains('xhold')) return false; const f = near.f; near = null; prompt(); if (now?.kind === 'say') hide(); f(); return true;});
  takeF.push(() => {if (now?.kind !== 'say' || blocked() || !(now.talk || performance.now() - asked < 400)) return false; hide(); return true;});   // 当面说话时 F 一句一句往下翻
  (ctx.fTake = ctx.fTake || []).push(() => !!near);
  let prK = ''; function prompt() {const k = near ? near.t + near.s : ''; if (!scening) document.body.classList.toggle('st-near', !!near); if (k === prK) return; prK = k; document.body.classList.toggle('st-near', !!near); pr.style.display = near ? 'flex' : 'none'; if (near) {pr.querySelector('span').textContent = near.t; pr.querySelector('small').textContent = near.s;}}
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    pump(dt); if (scening?.tick) {try {scening.tick(dt);} catch (e) {console.error('主线小任务', e); endScene(true);}}
    t -= dt; if (t <= 0) {t = .3; look(); prompt(); tendPeople(); const h = scening?.hint ? scening.hint() : ''; if (h !== hint0) {hint0 = h; ui.refresh();}}
    slow -= dt; if (slow <= 0) {slow = 2; if (window.xmUI) window.xmUI.talking = talking; core.settle(); patchPhone();}
  });

  // ---------------- 专门的小任务、章末场面（story_scenes.js）。还没做的用占位：说一句就算完，不会卡住 ----------------
  function runScene(id, s) {
    const d = SC.scenes[id]; if (!d?.start) {say({who: s.who, text: s.say}); core.scene(id); return;}
    queue.length = 0; if (now) hide(); scening = {id}; ui.refresh(); skipBtn(id);
    try {scening = Object.assign({id, finish: () => endScene(false, id), quit: () => endScene(true)}, d.start({finish: () => endScene(false, id), quit: () => endScene(true), step: s}) || {});} catch (e) {console.error('主线小任务没开起来', e); scening = null; core.scene(id);}
  }
  // 小任务都能跳过：进行中右下角有一个按钮，点两下才算，免得误点
  const sk = document.createElement('button'); sk.id = 'stSkip'; sk.type = 'button'; sk.style.display = 'none'; document.body.appendChild(sk); let skId = '', skT = 0;
  function skipBtn(id) {skId = id || ''; skT = 0; sk.textContent = '跳过这一段'; sk.style.display = id ? '' : 'none';}
  sk.onclick = e => {e.stopPropagation(); sk.blur(); if (performance.now() - skT > 4000) {skT = performance.now(); sk.textContent = '再点一次，直接算完成'; setTimeout(() => {if (skId) sk.textContent = '跳过这一段';}, 4000); return;} if (scening) endScene(false, skId, true);};
  function endScene(quit, id, cut) {const c = scening; scening = null; skipBtn(''); try {c?.stop?.();} catch (e) {console.error(e);} queue.length = 0; if ((quit || cut) && now) hide();   /* 小任务里没说完的话不带到外面 */ if (!quit && id) core.scene(id); ui.refresh();}
  function playEnd(id) {const d = SC.ends[id]; core.seen(id); if (!d) return; try {d.play();} catch (e) {console.error('章末场面', e);}}

  // ---------------- 功能一个个亮起来：只是先不显示，快捷键照样能用 ----------------
  function applyLocks() {
    const on = core.S.all ? null : core.opened(), hide = []; if (on) for (const k in LOCK) if (!on.has(k)) for (const x of LOCK[k]) hide.push(x[0] === '#' ? x : `#gphone .xp-app[data-go="${x}"]`);
    lockCSS.textContent = hide.length ? hide.join(',') + '{display:none!important}' : '';
  }
  applyLocks();
  const showAll = on => {core.showAll(on); applyLocks(); if (ctx.phoneUI?.open) ctx.phoneUI.render();};

  // ---------------- 手机：任务页加主线进度和老玩家的两个选择，设置页加「全部显示」 ----------------
  function storyHTML() {
    const i = core.index, s = core.cur(), n = core.steps.length; let h = `<div class="card"><div class="row"><span class="lb or">主线 · ${esc(DATA.title)}</span><span class="lb">${i} / ${n}</span></div><div class="bar"><i style="width:${Math.round(i / n * 100)}%"></i></div>`;
    h += s ? `<div class="lb" style="line-height:1.6">${esc(DATA.chapters[s.ci].line)}</div>` : `<div class="lb" style="line-height:1.6">${esc(core.ending().n)}：${esc(core.ending().line)}</div>`;
    if (core.S.old) h += `<div class="st-row"><button data-st="skip" class="${core.S.choice === 'skip' ? 'on' : ''}">跳过已经做过的</button><button data-st="fresh" class="${core.S.choice === 'fresh' ? 'on' : ''}">${arm ? '再点一次，从第一章重来' : '从头体验'}</button></div><div class="lb" style="line-height:1.6">从头体验不会动你的钱、车和房子，领过的奖励不再发。</div>`;
    return h + '</div>';
  }
  const album = makeStoryAlbum(ctx, api, {core, data: DATA, placeOf: ui.placeOf, esc, replay: id => {if (indoors()) {ctx.phoneUI?.toggle(false); ctx.toast?.('先到屋外', '出了门再看这一段。'); return;} SC.ends[id]?.play();}});
  // 任务卡里换成剧本里说话的人和那句话（手机原来按目标类型配街坊）
  const recast = h => h.split(/(?=<div class="xq[ "])/).map(b => {
    const t = b.match(/<div class="xq-t">([^<]*)<\/div>/), s = t && core.steps.find(x => esc(x.t) === t[1]); if (!s) return b;
    const c = CAST[s.who] || CAST.me, w = who(s.who), img = artOf(c), fin = !!core.S.done[s.id], line = fin ? s.done : s.g.k === 'talk' ? '' : s.say;
    b = b.replace(/<span class="av[^>]*>[\s\S]*?<\/span>/, `<span class="av${img ? ' img' : ''}" style="--c:${c.c}">${img ? `<img src="${img}" alt="">` : esc(c.a)}</span>`).replace(/(<div class="xq-p"><b>)[^<]*(<\/b><small>)[^<]*/, (m, a, d) => a + esc(c === CAST.me ? ctx.avatar?.profile?.()?.name || '我' : w.n) + d + esc(w.r || '阿嬷的明信片'));
    return b.replace(/<div class="xq-d">「[^<]*」<\/div>/, () => line ? `<div class="xq-d">「${esc(line)}」</div>` : '').replace('完成委托', () => esc(s === core.cur() ? nextText(s) : s.t));
  }).join('');
  let arm = false, patched = false;
  function patchPhone() {
    const P = ctx.phonePages; if (patched || !P?.task || !P?.settings || !P?.photos || !ctx.postcards) return; patched = true; album.patch(P.photos);
    const task = P.task.html, set = P.settings.html;
    P.task.html = () => {const h = recast(task()); return /data-xp="tab:main" class="on"/.test(h) ? h.replace(/<div class="xp-tabs">[\s\S]*?<\/div>/, x => x + storyHTML()) : h;};
    P.settings.html = () => set().replace('</div></div>', `</div><div class="xs-row"><span><b>全部显示</b><small>主线还没开放的按钮和手机图标也显示出来</small></span><button class="xs-sw${core.S.all ? ' on' : ''}" data-st="all"><i></i><em>${core.S.all ? '开' : '关'}</em></button></div></div>`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-st]'); if (!b) return; const k = b.dataset.st; e.stopPropagation();
    if (k === 'all') {showAll(!core.S.all); return;}
    if (k === 'fresh' && !arm) {arm = true; ctx.phoneUI?.render(); setTimeout(() => {arm = false;}, 5000); return;}
    arm = false; if (k === 'fresh' || k === 'skip') {queue.length = 0; shown = new Set(core.opened()); core.choose(k); ui.refresh(); ctx.phoneUI?.render();}
  }, true);

  // ---------------- 玩法消息 ----------------
  const EVS = new Set(); const walk = g => g.of ? g.of.forEach(walk) : g.k === 'ev' && EVS.add(g.ev); core.steps.forEach(s => walk(s.g));
  for (const ev of [...EVS, 'stamp']) ctx.on(ev, v => {if (ev !== 'outfit' || v) core.event(ev, v);});   // 脱下衣服也会发 outfit（空的），不算买

  // 老主线的样子（手机任务页、教学、码头路线还按这个读）
  const placeStub = n => n ? {get n() {return n;}, get x() {return ui.placeOf(n)?.x ?? 0;}, get z() {return ui.placeOf(n)?.z ?? 0;}} : undefined;
  const legacy = core.steps.map(s => {const g = s.g.of ? s.g.of[0] : s.g, at = placeStub(s.g.at || s.at || s.g.of?.find(x => x.at)?.at);
    return {id: s.id, ch: s.ch, t: s.t, d: s.hint || DATA.how?.[g.ev] || '', g: {k: g.k === 'arrive' ? 'arrive' : KIND[g.ev] || 'story', id: g.match?.arg, at, n: g.k === 'ev' ? g.n || 1 : 1}, at, r: s.r, unlock: s.unlock?.includes('police') ? 'police' : undefined, who: CAST[s.who]?.art || 'guide'};});

  import('./story_scenes.js?v=1012').then(m => m.makeStoryScenes(ctx, api, {SC, say, takeF, put, drop, person, who, core, target, placeOf: ui.placeOf, textMs})).catch(e => console.warn('主线场面没加载', e));
  // 进游戏先说一句现在该做什么（开始界面收起以后）；老玩家先把做过的过掉
  if (!core.settle()?.length && core.cur()) {const s = core.cur(); if (s.id === 'c1a' && !raw) queue.push({kind: 'banner', k: s.ch, t: DATA.chapters[0].line, x: '明信片 · ' + DATA.chapters[0].card}); intro(s);}
  typhoon(core.cur()); setInterval(() => typhoon(core.cur()), 5000);   // 没有「过了一天」的消息，隔几秒看一眼
  import('./contacts.js?v=1012').then(m => m.startContacts(ctx)).catch(e => console.warn('联系人没加载', e));   // 会找你的人
  return ctx.story = {
    palLook: k => CAST[k]?.look,
    art: k => artOf(CAST[k] || CAST.me), tint: k => CAST[k]?.c, stand: (k, on, at) => {if (on) stands.set(k, at || null); else stands.delete(k);}, face: k => {const o = extras.get(k), P = me(); if (o && P) o.av.rotation.y = Math.atan2(P.x - o.x, P.z - o.z);},
    core, data: DATA, legacy, album, target, nextText, say, showAll, where: person, SC, who,
    cur: () => core.cur(), replay: id => {const d = SC.ends[id]; if (d) d.play();}, runScene: id => runScene(id, core.cur() || core.steps[0]),
    ending: () => core.ending(), title: () => core.S.fin ? core.ending().n : '',
    mute, get speaking() {return !!now || queue.length > 0;}, get talking() {return talking();}, get busy() {return !!scening;},
    tracked() {const s = core.cur(); if (!s) return null; const p = core.progress(); const m = legacy[core.index]; return {lb: s.ch, t: s.t, d: s.hint || '', nx: scening?.hint ? scening.hint() : nextText(s), c: p.c, n: p.n, at: scening?.at ? scening.at() : target(s), r: s.r, key: 'main', g: m.g, main: m};},
  };
}
