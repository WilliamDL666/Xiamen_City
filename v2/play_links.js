// 小游戏串起来（地编 2026-12-17，任务书 docs/任务书_1217_主线和玩法串联.md 第二节「先做这六条」）
//   钓鱼 → 做菜 → 送人；手艺 → 自己的店；球赛 → 街坊队；拍照 → 早报；钢琴、KTV → 街头演出；抓娃娃 → 集齐一套
// 各玩法原来的消息在这里换成统一的 play_done {id, kind, score, stars, win, where, run}，原来的不动。规则在 play_links_core.js。
// 对外：ctx.playLinks = {core, craftK, dishK, dollPrice, sellDolls, press: {today(), list()}, card(o), open()}；消息 play_done、link_done {id, money}
import {makeLinks, convert, DOLLS, RULE} from './play_links_core.js?v=1012';
import {makeToy} from './toy.js?v=1012';
const KEY = 'xm.links', MEAL = '家常菜·清蒸', FRESH = '鲜鱼·';
// 早报会点的题材：导览里有的名字才用
const SUBJECTS = /中山路|双子塔|世茂|中山公园|胡里山|环岛路|沙坡尾|演武大桥|白鹭洲|南普陀|厦门大学|日光岩|菽庄|八卦楼|风琴|音乐喷泉|五缘|集美|鼓浪屿|体育中心|曾厝垵|筼筜/;

export async function makePlayLinks(ctx) {
  for (let n = 0; n < 160 && !(ctx.game?.countItem && ctx.on && ctx.wallet && ctx.spots); n++) await new Promise(r => setTimeout(r, 400));
  const G = ctx.game, {THREE, scene} = ctx; if (!G?.countItem) return null;
  let raw = null; try {raw = JSON.parse(localStorage.getItem(KEY) || 'null');} catch (e) {}
  const C = makeLinks(raw, Math.floor(Math.random() * 1e9) + 1), S = C.S; const save = () => {try {localStorage.setItem(KEY, JSON.stringify(S));} catch (e) {}};
  const now = () => G.clock(), day = () => Math.floor(now() / 1440), min = () => Math.floor(now() % 1440), sat = (d = day()) => (ctx.calendar?.weekday ? ctx.calendar.weekday(d) : (d + 5) % 7) === 6;
  const yen = v => '¥' + Math.round(v).toLocaleString('zh-CN'), esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const P = () => ctx.__P, mode = () => ctx.getMode?.(), toast = (a, b = '') => ctx.toast?.(a, b), items = () => window.__v2?.guide?.items || [];
  const say = (from, t) => {C.msg(day(), min(), from, t); save();}, earn = (v, t) => {if (v > 0) ctx.wallet.add(v, t);};
  const spot = re => {const a = (ctx.spots || []).find(s => re.test(s.name)) || items().find(o => re.test(o.n)); return a && Number.isFinite(a.x) ? {x: a.x, z: a.z, n: a.name || a.n} : null;};
  const go = (o, d) => {if (!o) {toast('还找不到地方', '走近一点再试'); return;} ctx.quests?.navTo?.({x: o.x, z: o.z, n: o.n, d, r: o.r || 8}); toast('标好了 · ' + o.n, '跟着箭头走'); if (ctx.phoneUI?.open) ctx.phoneUI.toggle(false);};

  // ================= 卡片：一局完了能拿它做什么，最多三个按钮 =================
  const css = document.createElement('style'); css.textContent = `
.xl{--xb:#f1e2cb;--xc:#fffdf7;--xg:#2f6f62}:root[data-tod="night"] .xl{--xb:#46557a;--xc:rgba(255,255,255,.08);--xg:#7fd0bd}
#xlCard{position:fixed;left:16px;bottom:150px;z-index:24;width:min(310px,calc(100vw - 32px));box-sizing:border-box;display:none;padding:12px 14px;border-radius:16px;font:14px/1.5 var(--ui-font,"Microsoft YaHei",sans-serif);color:var(--ui-ink)}
#xlCard.on{display:block}#xlCard b.t{display:block;padding-right:26px;font-size:15px}#xlCard .x{position:absolute;right:8px;top:8px;width:28px;height:28px;border:0;border-radius:50%;background:var(--xb);color:inherit;cursor:pointer}
.xl .bs{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.xl .bs button{border:0;border-radius:999px;min-height:34px;padding:0 13px;background:var(--xb);color:var(--ui-ink);font:700 13px var(--ui-font,sans-serif);cursor:pointer}.xl .bs button:focus-visible{outline:3px solid #4fb3f2}
.xl .ln{background:var(--xc);border-radius:14px;padding:10px 12px;margin:8px 0;font-size:13.5px;line-height:1.55}.xl .ln b{font-size:14.5px}.xl .ln small{color:var(--ui-dim)}.xl h4{margin:12px 0 2px;font-size:14px}
@media(max-width:700px){#xlCard{left:8px;bottom:236px;width:calc(100vw - 16px)}}`; document.head.appendChild(css);
  const cardEl = document.createElement('div'); cardEl.id = 'xlCard'; cardEl.className = 'panel xl'; cardEl.setAttribute('role', 'status'); document.body.appendChild(cardEl); let last = null, cardT = 0;
  const btns = (o, a) => o.b?.length ? `<div class="bs">${o.b.slice(0, 3).map((b, i) => `<button data-xl="${a}:${i}">${esc(b[0])}</button>`).join('')}</div>` : '';
  function card(o) {last = o; cardT = 15; cardEl.innerHTML = `<b class="t">${esc(o.t)}</b><span>${esc(o.s || '')}</span>${btns(o, 'c')}<button class="x" data-xl="x" aria-label="关掉">×</button>`; cardEl.classList.add('on');}
  const hide = () => {cardT = 0; cardEl.classList.remove('on');}, click = e => {const b = e.target.closest('[data-xl]'); if (!b) return; e.stopPropagation(); const [a, i] = b.dataset.xl.split(':'); if (a === 'x') hide(); else if (a === 'c') {last?.b?.[+i]?.[1](); hide();} else if (a === 'p') acts[+i]?.();};
  cardEl.addEventListener('click', click);

  // ================= 统一消息 =================
  for (const ev of ['sport', 'city_race', 'city_activity', 'home_cook', 'play_result', 'fish_catch', 'job_shift', 'claw_result', 'pcscore']) ctx.on(ev, v => {const r = convert(ev, v); if (r) ctx.emit('play_done', {...r, run: `${r.id}@${r.where}@${Math.floor(now())}`});});
  ctx.on('play_done', v => {if (!v || v.practice || !C.once(v.run || `${v.id}@${Math.floor(now())}`)) return; try {LINK[v.kind]?.(v);} catch (e) {console.error('串联', e);} save();});
  const done = (id, money = 0) => ctx.emit('link_done', {id, money});
  const NPCS = () => (ctx.gifts?.NPC || []).filter(o => o.av);
  const LINK = {
    water(v) {if (v.id === 'fish' && v.fish) fishWait = {n: v.fish, t: 40};},
    cook(v) {
      C.trimDish(v.dish, G.countItem(MEAL + v.dish) - 1); const was = C.signature(), n = C.cook(v.dish, v.stars), L = [...NPCS()].sort((a, b) => Math.hypot(a.x - P().x, a.z - P().z) - Math.hypot(b.x - P().x, b.z - P().z)).slice(0, 3);
      card({t: `清蒸${v.dish} · ${'★'.repeat(v.stars)}${'☆'.repeat(3 - v.stars)}`, s: v.stars >= 3 ? '三星菜送人，好感加倍。' : '可以自己吃，也可以打包送人。', b: L.map(o => ['送给' + o.n, () => go({x: o.x, z: o.z, n: o.n, r: 4}, '走近按 F 送菜')])});
      if (was < RULE.dishN && n >= RULE.dishN) {say('阿海', '你那三道三星菜我都听说了。开面店、烤串摊的话，写进菜单，每天能多赚一点。'); toast('三道拿手菜齐了', '上了自己的面店、烤串摊，每天多赚 5%'); done('dish_menu');}
    },
    ball(v) {
      if (!v.versus || v.win === null) return; const r = C.ball(v.win, day(), sat()); if (!v.win) return; const n = S.ball.wins, at = {...P(), n: '这片球场'}, N = {football: '足球', hoop: '篮球', badminton: '羽毛球'}[v.id] || '球';
      earn(r.money, r.sat ? '街坊队 · 周六比赛奖金' : '球赛 · 今天首胜');
      if (r.sat) say('阿楷', `周六这场赢得漂亮！奖金 ${yen(r.money)} 大家都说该给你。`); else if (r.joined) say('阿楷', '三场都赢了，进街坊队吧！每个周六有比赛，随便哪片球场，赢一场拿奖金。'); else if (r.pal) say(r.pal, `${N}打得不错，留个电话，明天还来不来？`);
      card({t: r.sat ? `街坊队赢了 · +${yen(r.money)}` : r.joined ? '你进街坊队了' : r.first ? `今天首胜 · +${yen(r.money)}` : `赢了 · 一共 ${n} 胜`, s: r.joined ? `${r.money ? `今天首胜 ${yen(r.money)}。` : ''}每个周六有比赛，赢一场 ${yen(RULE.satWin)}。` : S.ball.team ? '周六再来打街坊队的比赛。' : `${r.pal ? r.pal + '想跟你做球友。' : ''}再赢 ${Math.max(0, RULE.teamWins - n)} 场进街坊队。`, b: [['约下一场', () => {say(r.pal || '阿楷', `行，明天还在这里打${N}。`); toast('约好了', '明天首胜还有 ' + yen(RULE.firstWin));}], ['记住这片球场', () => go({x: at.x, z: at.z, n: '约好的球场'}, '走近按 F 开打')]]}); done(r.sat ? 'team_match' : r.joined ? 'team_join' : 'ball_win', r.money);
    },
    music(v) {if (!/^(piano|ktv)$/.test(v.id)) return; if (C.learn(v.stars)) {say('阿琴', '听说你会弹会唱？晚上七点到十点半，中山路口有位子，来演一场，路人会打赏。'); done('gig_open');}
      if (S.music && S.gig.d !== day()) card({t: '练得不错', s: '晚上 19:00～22:30 能去街头演一场，路人会打赏。', b: [['去中山路口', () => go(gigs[0], '晚上走近按 F 开演')]]});},
    arcade(v) {if (v.id !== 'claw' || !v.win) return; const L = C.dollsLeft(G.countItem); if (L.length) card({t: `一套娃娃 · ${4 - L.length}/4`, s: `还差：${L.join('、')}。四台机子各抓一种。`}); else {card({t: '一套娃娃集齐了', s: '可以摆家里，也可以拿去交易行按童装潮玩卖。', b: [['去交易行卖', () => go(tradeBest(), '找掌柜按 F')], ['先留着', () => {}]]}); done('doll_set');}}
  };
  let fishWait = null;
  const tradeBest = () => {const T = ctx.trade, L = (T?.points || []).slice().sort((a, b) => T.core.unit(b.id, 'chaowan', 'sell', now() - 1440) - T.core.unit(a.id, 'chaowan', 'sell', now() - 1440)); return L[0] && {x: L[0].x, z: L[0].z, n: L[0].p.n, r: 5};};

  // ① 送菜
  const meal = k => String(k).startsWith(MEAL) ? String(k).slice(MEAL.length) : '', dishK = k => {const n = meal(k); if (!n) return 1; C.trimDish(n, G.countItem(k)); return C.dishStars(n) >= 3 ? 2 : 1;};
  ctx.on('gift', v => {const n = meal(v?.id); if (!n) return; const s = C.takeDish(n), o = NPCS().find(q => q.id === v.npc); const t = s >= 3 ? `你做的清蒸${n}，${o?.n || '街坊'}吃了两碗饭` : `${o?.n || '街坊'}把清蒸${n}吃光了`; setTimeout(() => toast(t, s >= 3 ? '三星菜，好感加倍' : '做到三星，好感加倍'), 2800); say(o?.n || '街坊', s >= 3 ? `那条${n}蒸得真嫩，下次还要！` : `${n}我吃了，谢谢你。`); done('dish_gift'); save();});

  // ④ 早报收稿：每天一个题材，第二天给钱。早报做好后从 press.list() 取照片编号登出来
  let subL = null; const subject = () => {subL = subL || items().filter(o => SUBJECTS.test(o.n) && !/地铁/.test(o.cat || '') && Number.isFinite(o.x)); const o = C.subject(subL, day()); return o && {n: o.n, x: o.x, z: o.z, dusk: o.dusk};};
  const duskNow = () => min() >= 1020 && min() <= 1140, v3 = new THREE.Vector3();
  ctx.on('photo', v => {if (!v || typeof v !== 'object') return; const o = subject(), cam = ctx.camera; if (!o) return; const dx = o.x - cam.position.x, dz = o.z - cam.position.z, d = Math.hypot(dx, dz); cam.getWorldDirection(v3); const c = (v3.x * dx + v3.z * dz) / (d * Math.hypot(v3.x, v3.z) || 1);
    if (d > 260 || d > 12 && c < .55) {if (C.tell('photo', day())) card({t: `早报今天要：${o.n}`, s: `拍到它就能投稿，${yen(RULE.photo[0])}～${yen(RULE.photo[1])}，明天给钱。`, b: [['带我去', () => go(o, '对着它按 K 拍一张')]]}); save(); return;}
    const aim = c > .9 && d > 15, time = o.dusk ? duskNow() : min() >= 420 && min() < 1110, pay = C.photoPay({aim, time}), r = C.submit(day(), o.n, pay, v.id ?? null); if (!r) return; save();
    card({t: `早报收了这张 · 明天给 ${yen(pay)}`, s: [aim ? '' : '对正一点、站远一点更值钱', time ? '' : o.dusk ? '傍晚五点到七点拍更值钱' : '白天拍更值钱'].filter(Boolean).join('；') || '构图和光线都好，就用它了。'}); done('photo_submit');});
  // 稿费随第二天 7 点的早报给（news.js 来调）；早报没载入才自己给
  function payPress() {const L = C.due(day()); if (!L.length) return null; const v = L.reduce((s, p) => s + p.pay, 0); earn(v, '早报稿费 · ' + L.map(p => p.n).join('、')); say('早报编辑小林', `「${L[L.length - 1].n}」那张今天登了，稿费 ${yen(v)} 已经打过去。`); toast(`你的照片登报了 · +${yen(v)}`, L[L.length - 1].n); done('photo_paid', v); save(); return {...L[L.length - 1], pay: v};}

  // ⑤ 街头演出：两个位子，头一个在中山路口，演到三星后龙头路也来请
  const gigs = [{id: 'zsl', n: '中山路口演出位', x: -1476, z: -1511, yaw: Math.PI}, {id: 'isle', n: '龙头路演出位', x: -2346, z: -458, yaw: .39, isle: true}]; let playing = null;
  const TOY = makeToy(THREE), LOOK = [   // 六个看热闹的人：脸型、发型、衣服、身高都不一样
    {face: 'long', hairStyle: 'side', hairColor: '#1d1a18', eyes: 'smile', glasses: 'frame', top: 'shirt', topColor: '#8fb3d9', bottomColor: '#3a3f47', shoe: 'loafer', shoeColor: '#6b4a32', k: 1.05},
    {face: 'heart', hairStyle: 'long', hairColor: '#6b3a24', eyes: 'lash', mouth: 'grin', top: 'sweater', topColor: '#e8d7b8', bottom: 'longskirt', bottomColor: '#7a2e33', k: .97},
    {face: 'round', hairStyle: 'curly', hairColor: '#b9b8b4', eyes: 'sleepy', glasses: 'gold', top: 'jacket', topColor: '#9a6a4a', bottomColor: '#6e747a', skin: '#efc5a5', k: .94, w: 1.06},
    {face: 'oval', hairStyle: 'pony', hairColor: '#3a2a20', eyes: 'round', mouth: 'o', top: 'stripe', topColor: '#2b3a55', bottom: 'shorts', bottomColor: '#c4ae86', hat: 'visor', hatColor: '#ff8a5c', k: .98},
    {face: 'square', hairStyle: 'buzz', hairColor: '#1d1a18', brows: 'thick', skin: '#dcaa84', top: 'tank', topColor: '#d9b04a', bottom: 'jeans', bottomColor: '#4a6a9a', shoe: 'flipflop', k: 1.06, w: 1.05},
    {face: 'bun', hairStyle: 'twinbun', hairColor: '#1d1a18', eyes: 'big', mouth: 'tongue', top: 'hoodie', topColor: '#e8b4b8', bottom: 'overalls', bottomColor: '#4a6a9a', k: .86}].map(o => ({av: 1, ...o}));
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({color: c, roughness: .7, ...o}), bx = (g, w, h, d, x, y, z, m) => {const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q;};
  function keyboard() {const g = new THREE.Group(), dk = M('#2c2a30'), wh = M('#f7f3ea'), rd = M('#c9472f'); g.name = 'gig_keys'; bx(g, 1.16, .09, .34, 0, .82, 0, rd); bx(g, 1.06, .03, .17, 0, .875, -.06, wh); for (let i = 0; i < 10; i++) if (i % 7 !== 2 && i % 7 !== 6) bx(g, .035, .025, .1, -.48 + i * .105, .9, -.02, dk); for (const s of [-1, 1]) {const a = bx(g, .05, .95, .05, 0, .4, s * .1, dk); a.rotation.z = s * .75;} bx(g, .42, .1, .28, .95, .05, .25, M('#8a5a34')); bx(g, .36, .02, .22, .95, .105, .25, M('#e9c46a')); return g;}
  for (const g of gigs) {g.g = keyboard(); g.g.visible = false; scene.add(g.g);}
  // 夜里人会黑成一团：只把这几个人的本色调亮，不加灯（灯数变了要重编译）；颜色在顶点上，用自发光会糊成灰的
  const lit = a => {a.traverse(o => {if (!o.isMesh || Array.isArray(o.material) || !o.material?.emissive) return; const m = o.material = o.material.clone(); m.userData.gig = true; m.color.multiplyScalar(3);}); return a;};
  const unlit = G0 => {G0.traverse(o => {if (o.material?.userData?.gig) o.material.dispose();}); for (const a of G0.children) try {a.userData.disposeRig?.();} catch (e) {}};
  const place = g => {if (g.set) return true; const free = (x, z) => ctx.ground(x, z) > .3 && !ctx.blocked?.(x, z, ctx.ground(x, z) + .5); if (!(ctx.ground(g.x, g.z) > .3)) return false; for (let r = 0; r < 9; r += 1) for (let a = 0; a < 12; a++) {const x = g.x + Math.cos(a * Math.PI / 6) * r, z = g.z + Math.sin(a * Math.PI / 6) * r; if (free(x, z) && free(x + Math.sin(g.yaw) * 2.5, z + Math.cos(g.yaw) * 2.5) && free(x - Math.sin(g.yaw) * 2, z - Math.cos(g.yaw) * 2)) {g.x = x; g.z = z; g.y = ctx.ground(x, z); g.set = true; g.g.position.set(x + Math.sin(g.yaw) * .55, g.y, z + Math.cos(g.yaw) * .55); g.g.rotation.y = g.yaw + Math.PI; return true;}} return false;};
  const gigOn = g => !g.isle || S.gig.best >= 3;
  async function perform(g) {
    const why = C.gigOpen(day(), min()); if (why || playing) {toast(why === 'learn' ? '先练会一首' : why === 'time' ? '晚上才有人听' : '今晚演过了', why === 'learn' ? '弹钢琴或唱 KTV 拿到一星再来' : why === 'time' ? '19:00～22:30 开演' : '明晚再来'); return;}
    playing = {g, d: day(), crowd: new THREE.Group()}; show(); hide(); window.xmUI?.sportMode?.(true); window.xmUI?.hold?.('gig'); playing.crowd.name = 'gig_crowd'; scene.add(playing.crowd);
    LOOK.forEach((l, i) => {const a = lit(TOY.chibi(l)), t = (i - 2.5) * .42, r = 3.1 + (i % 2) * .75, x = g.x + Math.sin(g.yaw + t) * r, z = g.z + Math.cos(g.yaw + t) * r; a.position.set(x, ctx.ground(x, z), z); a.rotation.y = Math.atan2(g.x - x, g.z - z); a.userData.y = a.position.y; playing.crowd.add(a);});
    const me = lit(TOY.chibi(ctx.wear?.look?.() || {})); me.position.set(g.x, g.y, g.z); me.rotation.y = g.yaw; me.userData.y = g.y; me.userData.me = true; playing.crowd.add(me);
    const sx = Math.sin(g.yaw), cz = Math.cos(g.yaw), cam = [g.x - sx * 2.1 - cz * 1.1, g.z - cz * 2.1 + sx * 1.1], hold = p => {p.x = cam[0]; p.z = cam[1]; p.y = g.y; p.yaw = g.yaw + .2; p.pitch = -.13;};   // 镜头在身后偏一侧：看得见自己、琴和观众
    (ctx.onWalk = ctx.onWalk || []).push(hold);
    const end = () => {ctx.onWalk = (ctx.onWalk || []).filter(f => f !== hold); scene.remove(playing.crowd); unlit(playing.crowd); playing = null; Object.assign(P(), {x: g.x, y: g.y, z: g.z, yaw: g.yaw, pitch: 0}); window.xmUI?.sportMode?.(false); window.xmUI?.release?.('gig');};
    try {const {openRhythm} = await import('./rhythm.js?v=1012'); let ui = null; ui = openRhythm({_native: true, mode: 'dance', song: g.isle ? '海边小调' : '骑楼小夜曲', bpm: g.isle ? 112 : 104, length: 48, debug: /[?&]gigdbg\b/.test(location.search), onEnd(res) {const d = playing.d; try {ui?.close();} catch (e) {} end(); if (res.quit) {toast('今晚先不演了', '不算数，想演再来'); return;}
      const r = C.gig(Math.round((res.accuracy || 0) * 100), d, !!g.isle); if (!r) return; earn(r.money, '街头演出打赏 · ' + g.n); card({t: r.money ? `路人打赏 +${yen(r.money)} · ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}` : '今晚没什么人听', s: r.money ? '每晚能演一场，跟得越准打赏越多。' : '多跟着拍子按方向键，明晚再来。', b: r.invite ? [['去龙头路看看', () => go(gigs[1], '明晚走近按 F 开演')]] : []});
      if (r.invite) say('阿琴', '鼓浪屿音乐周缺人，明晚来龙头路演一场？那边打赏多。'); done('gig', r.money); save();}});} catch (e) {console.error('街头演出', e); end(); toast('演出没开成', '等一下再试');}
  }

  // ⑥ 一套娃娃
  const dollPrice = unit => C.dollsLeft(G.countItem).length ? 0 : C.dollPrice(unit, day());
  function sellDolls(v, where) {if (C.dollsLeft(G.countItem).length || !(v > 0)) return false; for (const n of DOLLS) G.useItem('娃娃·' + n); C.pay('dolls', v, day()); earn(v, `${where} · 一套娃娃`); done('doll_sold', v); save(); return true;}

  // ================= 手机「街坊」 =================
  let acts = [];
  function phoneHTML() {
    acts = []; const b = (t, f) => {acts.push(f); return `<button data-xl="p:${acts.length - 1}">${t}</button>`;}, ln = (t, s, bs = '') => `<div class="ln"><b>${t}</b><br><small>${s}</small>${bs ? `<div class="bs">${bs}</div>` : ''}</div>`, d = day(), o = subject(), sent = S.press.find(p => p.d === d), L = C.dollsLeft(G.countItem), why = C.gigOpen(d, min()), jobs = ctx.work?.jobs?.() || [], lv = Math.max(1, ...['milktea', 'cook', 'stall'].map(k => jobs.find(j => j.id === k)?.lv || 1));
    let h = '<div class="xl">'; if (last) h += `<h4>刚才</h4><div class="ln"><b>${esc(last.t)}</b><br><small>${esc(last.s || '')}</small>${btns(last, 'c')}</div>`;
    h += '<h4>今天能做</h4>';
    if (o && !ctx.news) h += ln(`早报收稿：${esc(o.n)}`, sent ? `已经投了，明天给 ${yen(sent.pay)}。拍得更好可以换。` : `${o.dusk ? '傍晚' : '白天'}拍最值钱，${yen(RULE.photo[0])}～${yen(RULE.photo[1])}，明天给钱。`, b('带路', () => go(o, '对着它按 K 拍一张')));
    h += ln('街坊队', S.ball.team ? (sat(d) && S.ball.sat !== d ? `今天周六有比赛，赢一场 ${yen(RULE.satWin)}。` : `已经入队，一共 ${S.ball.wins} 胜。周六有比赛。`) : `足球、篮球、羽毛球都算，${S.ball.wins}/${RULE.teamWins} 胜进队。每天首胜 ${yen(RULE.firstWin)}。`, b('去体育中心', () => go(spot(/体育中心/), '走近球场按 F')));
    h += ln('街头演出', why === 'learn' ? '先弹钢琴或唱 KTV，拿到一星就有人请。' : why === 'done' ? '今晚演过了，明晚再来。' : `19:00～22:30，每晚一场，打赏 ${yen(RULE.tip[0])}～${yen(RULE.tip[1])}。`, why === 'learn' ? '' : gigs.filter(gigOn).map(g => b(g.isle ? '龙头路' : '中山路口', () => go(g, '晚上走近按 F 开演'))).join(''));
    h += ln(`拿手菜 ${Math.min(C.signature(), RULE.dishN)}/${RULE.dishN}`, '钓到的鱼带回帝景苑厨房清蒸。三星菜送熟人，好感加倍；三种都做到三星，自己的面店、烤串摊每天多赚 5%。');
    h += ln(`一套娃娃 ${4 - L.length}/4`, L.length ? `还差：${L.join('、')}。世茂商场四台机子各抓一种。` : '齐了，交易行按童装潮玩收。', L.length ? b('去世茂商场', () => go(spot(/世茂/), '商场里抓娃娃')) : b('去交易行', () => go(tradeBest(), '找掌柜按 F')));
    h += ln(`手艺 Lv${lv}`, '奶茶、后厨、烤串练到三级、四级、五级，自己的同类店每天多赚 5%、10%、15%。');
    if (S.msgs.length) h += '<h4>消息</h4>' + S.msgs.slice(-6).reverse().map(m => ln(esc(m.from), `第 ${m.d + 1} 天 ${String(Math.floor(m.m / 60)).padStart(2, '0')}:${String(m.m % 60).padStart(2, '0')}<br>${esc(m.t)}`)).join('');
    return h + '</div>';
  }
  ctx.phonePages = Object.assign(ctx.phonePages || {}, {links: {title: '街坊', html: phoneHTML}}); document.getElementById('gphone')?.addEventListener('click', click);

  // ================= 每帧 =================
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.style.display = 'none'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr); let near = null, prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; pr.style.display = a ? 'flex' : 'none'; if (a) {pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;}};
  (ctx.fTake = ctx.fTake || []).push(() => !!near || !!playing);
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || !near || playing || mode() !== 'walk' || ctx.cutscene || ctx.phoneUI?.open) return; e.stopImmediatePropagation(); e.preventDefault(); perform(near);}, true);
  let slow = 0, dayK = -1, T = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    T += dt; if (cardT > 0) {const cut = !!ctx.cutscene; cardEl.style.visibility = cut ? 'hidden' : ''; if (!cut && !ctx.phoneUI?.open && (cardT -= dt) <= 0) hide();} if (playing) playing.crowd.children.forEach((a, i) => {a.position.y = a.userData.y + Math.abs(Math.sin(T * 3.4 + i)) * (a.userData.me ? .03 : .07); const A = a.userData.arms; if (a.userData.me && A) A.forEach((q, j) => {q.rotation.x = -1.15 + Math.sin(T * 9 + j * 2.4) * .16;});});
    slow -= dt; if (slow > 0) return; slow = .3; if (cardT > 0) {const q = document.getElementById('stCard'), b = q && getComputedStyle(q).display !== 'none' ? q.getBoundingClientRect() : null; cardEl.style.bottom = b?.height ? Math.round(innerHeight - b.top + 8) + 'px' : '';} const p = P(); if (!p) return; near = null; const on = mode() === 'walk' && !playing && !ctx.cutscene && !ctx.phoneUI?.open, d = day();
    for (const g of gigs) {const r = Math.hypot(p.x - g.x, p.z - g.z), v = r < 140 && gigOn(g) && place(g); g.g.visible = v; if (g.g.parent !== scene) scene.add(g.g); if (v && on && r < 2.2 && Math.abs(p.y - g.y) < 2) near = g;}
    if (near) {const w = C.gigOpen(d, min()); show('街头演出', w === 'learn' ? '先弹钢琴或唱 KTV 拿到一星' : w === 'time' ? '19:00～22:30 才开演' : w === 'done' ? '今晚演过了' : '跟着箭头按方向键 · 约 50 秒');} else show();
    if (fishWait && (fishWait.t -= .3) > 0) {if (!ctx.fishing?.busy?.()) {if (G.countItem(FRESH + fishWait.n) && C.tell('fish', d)) {card({t: `${fishWait.n}带上了`, s: '回帝景苑厨房清蒸，自己吃回体力，送熟人涨好感。', b: ctx.homes?.state?.().owned?.includes('dijing') ? [['回家做菜', () => go(spot(/帝景苑/), '上楼到厨房按 F')]] : []}); save();} fishWait = null;}} else if (fishWait) fishWait = null;
    if (!ctx.news && T > 90) payPress(); if (d !== dayK) {dayK = d; if (S.ball.team && sat(d) && C.tell('sat', d)) say('阿楷', `今天周六，街坊队有比赛，赢一场 ${yen(RULE.satWin)}，哪片球场都行。`); const o = subject(); if (o && S.press.length && C.tell('subject', d)) say('早报编辑小林', `今天想要一张「${o.n}」，${o.dusk ? '傍晚' : '白天'}拍最好。`); save();}
  });
  ctx.playLinks = {core: C, craftK: (lv, cookShop, others) => C.craftK(lv, cookShop, others), dishK, dollPrice, sellDolls, card, gigs, perform, press: {today: subject, list: () => S.press.map(p => ({...p})), pay: payPress}, open: () => {if (!ctx.phoneUI) return; ctx.phoneUI.toggle(true); ctx.phoneUI.page = 'links'; ctx.phoneUI.render();}};
  console.log('小游戏串联：六条接上了');
  return ctx.playLinks;
}
