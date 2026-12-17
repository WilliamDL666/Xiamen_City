import {makePierRoute} from './pier_route.js?v=974';
// 任务系统：主线「鹭岛新生活」一章接一章 + 支线（长期目标）+ 每日委托（game.js 里那三个）
// 屏幕左上角任务追踪卡、目标点上一道光柱、画面上方一个指路箭头；手机「任务」里切换追踪哪一个
// 奖励都是游戏内示意数值
import {makeStory} from './story.js?v=974';   // 生图建模 12-17：主线换成《阿嬷的明信片》（八章 40 步），老主线留在下面，剧本没读到或者 ?oldquest 时用
import {doorOf} from './places.js?v=974';   // 地点名 → 真实大门（G8）
export function makeQuests(ctx, api) {
  const {THREE, scene, ground} = ctx, W = ctx.wallet;
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
  const P = (n, x, z) => ({n, x, z});
  const PL = {ferry: P('厦门轮渡码头', -2209, -1590), zsl: P('中山路步行街', -1490, -1505), xmu: P('厦门大学 · 上弦场', 279, 758), rgy: P('日光岩', -2812, -180), zca: P('曾厝垵', 3065, 1680), hls: P('胡里山炮台', 1170, 1310), cable: P('钟鼓索道', -92, -1378), gly: P('鼓浪屿龙头路', -2343, -460), ljd: P('鹭江道', -2284, -1905)};
  // ---------------- 主线 ----------------
  let MAIN = [
    {ch: '第一章 · 落脚', t: '去轮渡码头看看', d: '刚到厦门，先去鹭江道边的轮渡码头转转，海对面就是鼓浪屿。', g: {k: 'arrive', at: PL.ferry}, r: 30},
    {ch: '第一章 · 落脚', t: '吃一碗沙茶面', d: '中山路骑楼底下小吃店多，走到店门口按 F 进店。', g: {k: 'eat', id: 'scm'}, at: PL.zsl, r: 40},
    {ch: '第二章 · 开工', t: '接一单网约车', d: '按 3 叫车，走过去按 F 上车；Tab 拿出手机上线，有人叫车按 E 接单。', g: {k: 'taxi', n: 1}, r: 60},
    {ch: '第二章 · 开工', t: '去厦大上弦场', d: '开车沿演武路往南，厦大建南大会堂前面就是上弦场。', g: {k: 'arrive', at: PL.xmu}, r: 50},
    {ch: '第二章 · 开工', t: '送两单外卖', d: '按 4 骑上电动车，Tab 上线接外卖：到店取餐，限时送到，别摔车。', g: {k: 'food', n: 2}, r: 80},
    {ch: '第三章 · 上岛', t: '坐轮渡去鼓浪屿', d: '在轮渡码头买票上船（按 F），船上按住 Shift 快进。', g: {k: 'ferry', n: 1}, at: PL.ferry, r: 50},
    {ch: '第三章 · 上岛', t: '爬上日光岩', d: '鼓浪屿最高处，岛上不能开车，走上去。', g: {k: 'arrive', at: PL.rgy}, r: 60},
    {ch: '第四章 · 换车', t: '买一辆新车', d: '按 C 打开车库。出租车多挣车费，SUV 皮实，跑车最快。', g: {k: 'vehicle_buy', n: 1}, r: 100},
    {ch: '第四章 · 换车', t: '沿环岛路开到曾厝垵', d: '从胡里山往东，一路椰子树和海。', g: {k: 'arrive', at: PL.zca}, r: 80},
    {ch: '终章 · 鹭岛司机', t: '再接三单网约车', d: '成为一名真正的鹭岛司机。完成后解锁警车。', g: {k: 'taxi', n: 3}, r: 150, unlock: 'police'}];
  // ---------------- 支线 ----------------
  const SIDE = [
    {id: 'foodie', t: '美食家', d: '吃遍四种厦门小吃', g: {k: 'eat_kinds', n: 4}, r: 120},
    {id: 'gly', t: '鼓浪屿漫步', d: '在鼓浪屿盖 5 个景点印章', g: {k: 'stamp_cat', cat: '鼓浪屿', n: 5}, r: 100, at: PL.gly},
    {id: 'driver', t: '金牌司机', d: '累计完成 10 单网约车', g: {k: 'taxi', n: 10}, r: 300},
    {id: 'rider', t: '外卖骑手', d: '累计送 8 单外卖', g: {k: 'food', n: 8}, r: 240},
    {id: 'gift', t: '手信达人', d: '买 3 种不同的手信', g: {k: 'gift_kinds', n: 3}, r: 80},
    {id: 'cable', t: '索道看海', d: '坐一趟钟鼓索道', g: {k: 'cable', n: 1}, r: 30, at: PL.cable},
    {id: 'fort', t: '炮台怀古', d: '去胡里山炮台看看', g: {k: 'arrive', at: PL.hls}, r: 40}];
  const Q = store.get('quests', {main: 0, mc: 0, side: {}, track: 'main', eat: [], gift: []});
  Q.side = Q.side || {}; Q.eat = Q.eat || []; Q.gift = Q.gift || [];
  const save = () => store.set('quests', Q);
  const sideS = id => (Q.side[id] = Q.side[id] || {c: 0, done: false});
  let ST = null;                                              // 新主线（story.js）；有它时老的 Q.main、Q.mc 只读不动
  const curMain = () => ST ? ST.legacy[ST.core.index] || null : MAIN[Q.main] || null;

  // ---------------- 进度 ----------------
  function goalN(g) {return g.n || 1;}
  function bump(g, ev, arg, cur) {    // 返回新的计数（不变就原样返回）
    switch (g.k) {
      case 'taxi': case 'food': case 'ferry': case 'cable': case 'vehicle_buy': return ev === g.k ? cur + 1 : cur;
      case 'eat': return ev === 'eat' && arg === g.id ? 1 : cur;
      case 'eat_kinds': return ev === 'eat' ? Q.eat.length : cur;
      case 'gift_kinds': return ev === 'buy' ? Q.gift.length : cur;
      case 'stamp_cat': {if (ev !== 'stamp') return cur; const its = (api.guide.items || []).filter(o => o.cat === g.cat); const st = api.game.S.stamps; return its.filter(o => st[o.n]).length;}
      case 'arrive': return ev === 'arrive' && arg === g.at.n ? 1 : cur;
    }
    return cur;
  }
  function on(ev, arg) {
    // 「美食家」只算厦门小吃（game.FOOD），「手信达人」只算手信（game.GIFT）；酒店咖啡、冰箱饮料、娃娃奖品不算
    const isSnack = id => (api.game.FOOD || []).some(f => f.id === id), isGift = id => (api.game.GIFT || []).some(f => f.id === id);
    if (ev === 'eat' && isSnack(arg) && !Q.eat.includes(arg)) Q.eat.push(arg);
    if (ev === 'buy' && isGift(arg) && !Q.gift.includes(arg)) Q.gift.push(arg);
    const m = ST ? null : curMain();
    if (m) {const c = bump(m.g, ev, arg, Q.mc); if (c !== Q.mc) {Q.mc = c; if (c >= goalN(m.g)) finishMain();}}
    for (const s of SIDE) {const st = sideS(s.id); if (st.done) continue; const c = bump(s.g, ev, arg, st.c); if (c !== st.c) {st.c = c; if (c >= goalN(s.g)) {st.done = true; W.add(s.r, '支线完成 · ' + s.t); banner('支线完成', s.t, s.r); if (Q.track === 'side:' + s.id) Q.track = 'main';}}}
    save(); renderTrack(); if (ctx.phoneUI && ctx.phoneUI.open) ctx.phoneUI.render();
  }
  function finishMain() {
    const m = curMain(); W.add(m.r, '主线完成 · ' + m.t);
    let extra = '';
    if (m.unlock && api.garage) {api.garage.unlock(m.unlock); extra = '解锁：' + api.garage.byId(m.unlock).n;}
    banner(MAIN[Q.main + 1] ? '主线完成' : '主线通关！', m.t, m.r, extra);
    if (pier && m===MAIN[0]) {
      if (!api.game.S.stamps[PL.ferry.n]) api.game.stampAt(PL.ferry.n);
      if (api.game.S.stamps[PL.ferry.n]) pier.complete();
    }
    Q.main++; Q.mc = 0;
    const n = curMain(); if (n) {if (window.xmUI && window.xmUI.popup) banner('新任务', n.t, 0, n.ch); else setTimeout(() => banner('新任务', n.t, 0, n.ch), 3600);}
  }
  for (const ev of ['taxi_done', 'food_done']) ctx.on(ev, () => on(ev.replace('_done', '')));
  for (const ev of ['stamp', 'eat', 'buy', 'cable', 'ferry', 'vehicle_buy']) ctx.on(ev, a => on(ev, a));

  // ---------------- 当前追踪的目标 ----------------
  // 地点名 → 光柱 / 箭头指向的位置（G8）：能进的楼、码头、索道站先指真实大门的落脚点（places.js + 地编的入口登记表，有几个门就指最近的），
  // 再找传送点 ctx.spots（大多就站在门口），最后用导览景点的中心。到达判定还是按原来的地点算，只改指向
  const ALIAS = {'世茂海峡大厦': '世茂广场'};
  const here = () => {const m = api.getMode(); return m === 'drive' ? api.drive.S : m === 'walk' ? api.P : null;};
  function placeOf(n, eid) {
    if (!n) return null;
    const d = doorOf(eid || n, here()); if (d) return d;
    const sn = ALIAS[n] || n, sp = (ctx.spots || []).find(o => o.name === sn) || (ctx.spots || []).find(o => o.name && o.name.includes(sn));
    if (sp) return {n, x: sp.x, z: sp.z};
    const it = (api.guide.items || []).find(o => o.n === n);
    return it ? {n, x: it.x, z: it.z} : null;
  }
  // 「带路」目标（UI设计 U6）：导览卡「带我去大门」用，借任务的光柱、顶部箭头、追踪卡指过去；走到门口自动结束，换追踪别的任务也会结束
  let nav = null;
  const toDoor = at => (at && doorOf(at.n, here())) || at;   // 主线、支线的地点：是能进的楼 / 码头 / 索道站就改指大门
  function navTo(o) {nav = o ? {x: o.x, z: o.z, n: o.n, d: o.d || '', r0: o.r || 8} : null; lastHTML = ''; renderTrack(); if (ctx.phoneUI && ctx.phoneUI.open) ctx.phoneUI.render();}
  const pier = new URLSearchParams(location.search).has('oldpier') ? null : makePierRoute(ctx,api,()=>renderTrack());
  function tracked() {
    // UI设计 12-03：多带 key（追踪键）、g / k（目标类型，手机任务 App 和追踪卡「下一步」用）；每日委托可以追踪某一条（daily:序号）
    if (nav) return {lb: '带路', t: '去 ' + nav.n, d: nav.d, c: 0, n: 1, at: {x: nav.x, z: nav.z, n: nav.n}, r: 0, nav: true, key: 'nav'};
    if (Q.track && Q.track.startsWith('tp:') && ctx.taskpoints) {const o = ctx.taskpoints.tracked(Q.track); if (o) return o;}   // 单机一期：城里的任务点（taskpoints.js）
    if (Q.track && Q.track.startsWith('side:')) {const s = SIDE.find(x => 'side:' + x.id === Q.track), st = s && sideS(s.id); if (s && !st.done) return {lb: '支线', t: s.t, d: s.d, c: st.c, n: goalN(s.g), at: toDoor(s.g.at || s.at), r: s.r, key: Q.track, g: s.g, side: s};}
    if (Q.track && Q.track.startsWith('daily')) {const tl = api.game.S.tasks ? api.game.S.tasks.list : [], i = +(Q.track.split(':')[1]), pick = Number.isInteger(i) && tl[i] && !tl[i].done ? i : tl.findIndex(x => !x.done), t = tl[pick]; if (t) return {lb: '每日委托', t: t.t, d: t.d || '', c: t.c, n: t.n, at: ctx.daily ? ctx.daily.destination(t) : placeOf(t.atn, t.door), r: t.r, key: 'daily:' + pick, k: t.k, daily: t};}
    const m = curMain();
    if (ST && !(pier && m && m===MAIN[0])) return ST.tracked();
    if (pier && m===MAIN[0]) return {lb:m.ch,t:m.t,c:ST?0:Q.mc,n:1,key:'main',g:m.g,main:m,pier:true,...pier.next()};
    if (m) return {lb: m.ch, t: m.t, d: m.d, c: Q.mc, n: goalN(m.g), at: toDoor(m.g.at || m.at), r: m.r, key: 'main', g: m.g, main: m};
    return null;
  }

  // ---------------- 界面：追踪卡、指路箭头、完成横幅 ----------------
  const css = document.createElement('style');
  css.textContent = `
#qtrack{position:fixed;right:14px;top:350px;z-index:6;width:240px;padding:12px 14px;display:none;flex-direction:column;gap:6px;pointer-events:auto;cursor:pointer}
#qtrack .lb{font-size:11px;font-weight:800;letter-spacing:.12em;color:var(--acc)}
#qtrack .tt{font-size:16px;font-weight:900;line-height:1.3}
#qtrack .dd{font-size:12px;color:var(--dim);line-height:1.5}
#qtrack .pg{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dim)}
#qtrack .pg i{flex:1;height:6px;border-radius:3px;background:var(--track);overflow:hidden}#qtrack .pg i b{display:block;height:100%;background:var(--acc2);border-radius:3px}
#qtrack .ds{font-size:12px;font-weight:800;color:var(--acc2)}
#qarrow{position:fixed;left:50%;top:58px;z-index:6;width:46px;height:46px;margin-left:-23px;display:none;pointer-events:none;filter:drop-shadow(0 3px 6px rgba(30,40,70,.35))}
#qdone{position:fixed;left:50%;top:24%;transform:translate(-50%,-10px) scale(.9);z-index:11;pointer-events:none;opacity:0;transition:opacity .35s,transform .45s cubic-bezier(.3,1.6,.5,1);text-align:center;background:var(--card);color:var(--cink);border-radius:24px;padding:16px 30px 18px;box-shadow:0 18px 50px rgba(30,40,70,.3);min-width:280px}
#qdone.on{opacity:1;transform:translate(-50%,0) scale(1)}
#qdone .k{font-size:12px;font-weight:900;letter-spacing:.25em;color:var(--acc)}#qdone .t{font-size:24px;font-weight:900;margin-top:4px}
#qdone .r{display:inline-block;margin-top:8px;font-size:15px;font-weight:900;color:#fff;background:var(--acc2);border-radius:999px;padding:4px 14px}
#qdone .x{font-size:13px;color:var(--cdim);margin-top:6px}`;
  document.head.appendChild(css);
  const mk = h => {const d = document.createElement('div'); d.innerHTML = h.trim(); const n = d.firstChild; document.body.appendChild(n); return n;};
  const trackEl = mk(`<div id="qtrack" class="panel" title="点一下打开任务列表"></div>`);
  const arrowEl = mk(`<div id="qarrow" class="panel"><svg class="ar" viewBox="0 0 46 46"><circle cx="23" cy="23" r="21" fill="#fff1e2"/><path d="M23 7l11 24-11-6-11 6z" fill="#ff7a45" stroke="#e8612d" stroke-width="1.5" stroke-linejoin="round"/></svg><span class="tx"><small>前往目的地</small><b></b></span></div>`);
  const doneEl = mk(`<div id="qdone"><div class="k"></div><div class="t"></div><div class="r"></div><div class="x"></div></div>`);
  trackEl.addEventListener('click', () => {if (ctx.phoneUI) {ctx.phoneUI.toggle(true); ctx.phoneUI.page = 'task'; ctx.phoneUI.render();}});
  let doneT = 0;
  // 弹窗排队（UI设计 v=369）：有 xmUI.popup 就排队一张一张出（点一下跳过），没有就照旧直接出
  function banner(k, t, r, x) {const P = window.xmUI && window.xmUI.popup; if (P) P({el: doneEl, ms: k === '新任务' ? 3000 : 2800, show: () => banner0(k, t, r, x), hide: () => doneEl.classList.remove('on')}); else {banner0(k, t, r, x); doneT = 3.2;}}
  function banner0(k, t, r, x) {doneEl.querySelector('.k').textContent = k; doneEl.querySelector('.t').textContent = t; const re = doneEl.querySelector('.r'); re.textContent = r ? '+¥' + r : ''; re.style.display = r ? 'inline-block' : 'none'; doneEl.querySelector('.x').textContent = x || ''; doneEl.classList.add('on');}
  let lastHTML = '';
  let lastPierStep='';
  function renderTrack() {
    const t = tracked();
    if (!t) {trackEl.style.display = 'none'; return;}
    lastPierStep=t.pier?t.d:'';
    trackEl.style.display = 'flex';
    // UI设计 12-03：追踪卡精简成「当前追踪这一条 + 下一步」，右上角可以折叠（折叠状态由 phone_ui.js 记）；描述放到手机任务 App 里
    const nx = t.nx || (t.pier ? t.d : window.xmUI && window.xmUI.questNext ? window.xmUI.questNext(t) : '');
    const h = `<span class="lb">${t.lb}${t.pier ? pier.button : ''}<button class="qx" title="折叠 / 展开">▾</button></span><span class="tt">${t.t}</span>${nx ? `<span class="nx">下一步：${nx}</span>` : t.d ? `<span class="dd">${t.d}</span>` : ''}<span class="pg"><i><b style="width:${Math.round(Math.min(1, t.c / t.n) * 100)}%"></b></i>${Math.min(t.c, t.n)} / ${t.n}</span><span class="ds"></span>`;
    if (h !== lastHTML) {trackEl.innerHTML = h; lastHTML = h;}
  }
  renderTrack();
  // 光柱：目标点上一根半透明的橙色光柱 + 顶上一个转着的菱形
  const beam = new THREE.Group();
  {const m = new THREE.MeshBasicMaterial({color: '#ffb35c', transparent: true, opacity: .32, depthWrite: false, fog: false}); const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 160, 20, 1, true), m); c.position.y = 80; beam.add(c); beam.userData.cyl = c;
    const d = new THREE.Mesh(new THREE.OctahedronGeometry(3.2), new THREE.MeshStandardMaterial({color: '#ff7a45', emissive: '#ff7a45', emissiveIntensity: .6})); d.position.y = 14; d.material.userData.toy = true; beam.add(d); beam.userData.dia = d;
    const ring = new THREE.Mesh(new THREE.RingGeometry(6, 7.4, 40), new THREE.MeshBasicMaterial({color: '#ffb35c', transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false})); ring.rotation.x = -Math.PI / 2; ring.position.y = .4; beam.add(ring); beam.userData.ring = ring;}
  beam.visible = false; scene.add(beam);

  // ---------------- 每帧：到达判定、箭头、距离 ----------------
  let arrT = 0, t0 = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    t0 += dt;
    if (doneT > 0) {doneT -= dt; if (doneT <= 0) doneEl.classList.remove('on');}
    const mode = api.getMode(), p = mode === 'drive' ? api.drive.S : mode === 'walk' ? api.P : null;
    // 到达类目标：主线 + 支线都查
    arrT -= dt;
    if (arrT < 0 && p) {arrT = .5;
      const m = ST ? null : curMain();
      // 出生点就在原判定圈内。第一站须步行到候船楼，路过公交与开车经过不算到达。
      if (pier && m && m===MAIN[0]) {
        if (mode==='walk' && !ctx.cityBus?.riding && !ctx.tutorial?.active && Math.hypot(p.x-pier.goal.x,p.z-pier.goal.z)<14) on('arrive',m.g.at.n);
      } else if (m && m.g.k === 'arrive' && Math.hypot(p.x - m.g.at.x, p.z - m.g.at.z) < 70) on('arrive', m.g.at.n);
      for (const s of SIDE) if (s.g.k === 'arrive' && !sideS(s.id).done && Math.hypot(p.x - s.g.at.x, p.z - s.g.at.z) < 70) on('arrive', s.g.at.n);
    }
    if (nav && p && Math.hypot(p.x - nav.x, p.z - nav.z) < nav.r0) {const n = nav.n; navTo(null); banner('到了', n, 0, '大门就在眼前');}
    const t = tracked(), at = t && t.at;
    if(t?.pier && lastPierStep!==t.d) renderTrack();
    beam.visible = !!at;
    if (at) {beam.position.set(at.x, Math.max(0, ground(at.x, at.z)), at.z); beam.userData.dia.rotation.y += dt * 1.5; beam.userData.dia.position.y = 14 + Math.sin(t0 * 2) * 1.2; const s = 1 + (t0 * .8 % 1) * .6; beam.userData.ring.scale.set(s, s, 1); beam.userData.ring.material.opacity = .6 * (1 - (t0 * .8 % 1));
      // 玩法设计 12-03（用户反馈：人站进光柱，满屏染成半透明橙色）：镜头离光柱越近越淡，25 米处开始变淡，5 米内完全不画；地上的圈和顶上的菱形照旧
      const cp = api.camera.position, cd = Math.hypot(cp.x - at.x, cp.z - at.z), cy = beam.userData.cyl; cy.material.opacity = .32 * Math.max(0, Math.min(1, (cd - 5) / 20)); cy.visible = cd > 5;}
    // 指路箭头（步行 / 开车）：相对镜头朝向
    if (at && p && mode !== 'fly') {
      const cam = api.camera, dir = new THREE.Vector3(); cam.getWorldDirection(dir);
      const hd = Math.atan2(dir.x, dir.z), tg = Math.atan2(at.x - p.x, at.z - p.z), rel = tg - hd;
      const d = Math.hypot(at.x - p.x, at.z - p.z);
      arrowEl.style.display = d > 40 ? 'block' : 'none'; arrowEl.querySelector('.ar').style.transform = `rotate(${-rel}rad)`; arrowEl.querySelector('b').textContent = d > 1000 ? (d / 1000).toFixed(1) + ' 公里' : Math.round(d) + ' 米';
      const ds = trackEl.querySelector('.ds'); if (ds) ds.textContent = (d > 1000 ? (d / 1000).toFixed(1) + ' 公里' : Math.round(d) + ' 米') + ' · ' + at.n;
    } else {arrowEl.style.display = 'none'; const ds = trackEl.querySelector('.ds'); if (ds) ds.textContent = at ? at.n : '';}
  });

  // ---------------- 手机里的「任务」页 ----------------
  function phoneHTML() {
    const m = curMain(), tl = api.game.S.tasks ? api.game.S.tasks.list : [];
    const trk = k => Q.track === k ? '<span class="chip ok">追踪中</span>' : `<button class="chip" data-track="${k}" style="border:0;cursor:pointer;font:inherit;font-size:11px">追踪</button>`;
    let h = `<div class="card"><div class="row"><span class="lb or">主线 · 鹭岛新生活</span><span class="lb">${Math.min(Q.main, MAIN.length)} / ${MAIN.length}</span></div>`;
    if (m) h += `<div style="font-size:12px" class="lb">${m.ch}</div><div class="row"><span style="font-size:15px;font-weight:800">${m.t}</span>${trk('main')}</div><span class="lb" style="line-height:1.5">${m.d}</span><div class="bar"><i style="width:${Math.round(Math.min(1, Q.mc / goalN(m.g)) * 100)}%"></i></div><div class="row"><span class="lb">${Math.min(Q.mc, goalN(m.g))} / ${goalN(m.g)}</span><span class="or" style="font-weight:800">¥${m.r}${m.unlock ? ' · 解锁警车' : ''}</span></div>`;
    else h += `<span class="gr" style="font-weight:800">主线全部完成！警车已经在车库里了</span>`;
    if (pier && m===MAIN[0]) h += pier.button;
    h += `</div><div class="card"><div class="row"><span class="lb or">每日委托</span>${tl.some(t => !t.done) ? trk('daily') : ''}</div>` + tl.map(t => `<div class="row"><span>${t.done ? '✓ ' : ''}${t.t}</span><span class="${t.done ? 'gr' : 'or'}" style="font-weight:800">${t.done ? '已完成' : Math.min(t.c, t.n) + '/' + t.n + ' · ¥' + t.r}</span></div>`).join('') + `<span class="lb">每个游戏日（现实 24 分钟）刷新</span></div>`;
    h += `<div class="card"><span class="lb or">支线</span>` + SIDE.map(s => {const st = sideS(s.id); return `<div style="padding:6px 0;border-top:1px solid var(--line2)"><div class="row"><span style="font-weight:800">${st.done ? '✓ ' : ''}${s.t}</span>${st.done ? '<span class="gr" style="font-weight:800">已完成</span>' : trk('side:' + s.id)}</div><div class="row"><span class="lb">${s.d}</span><span class="lb">${Math.min(st.c, goalN(s.g))}/${goalN(s.g)} · ¥${s.r}</span></div></div>`;}).join('') + `</div>`;
    return h;
  }
  function setTrack(k) {Q.track = k; nav = null; save(); lastHTML = ''; renderTrack();}
  // 手机、教学、码头路线读的是 Q.main / Q.mc：有新主线时换成新主线的位置，存档里老的数字不动
  const view = {get main() {return ST ? ST.core.index : Q.main;}, get mc() {return ST ? ST.core.progress().c : Q.mc;}, get side() {return Q.side;}, get track() {return Q.track;}, set track(k) {Q.track = k;}, get eat() {return Q.eat;}, get gift() {return Q.gift;}};
  ctx.quests = {phoneHTML, setTrack, on, Q: view, get MAIN() {return MAIN;}, SIDE, tracked, banner, placeOf, navTo, get nav() {return nav;}, goalN, sideS, toDoor, renderTrack: () => {lastHTML = ''; renderTrack();}};   // goalN / sideS / toDoor / renderTrack：手机任务 App 用（UI设计 12-03）
  ST = makeStory(ctx, api, {banner, placeOf, pier, refresh: () => {lastHTML = ''; renderTrack(); if (ctx.phoneUI && ctx.phoneUI.open && ctx.phoneUI.page === 'task') ctx.phoneUI.render();}});
  if (ST) {MAIN = ST.legacy; lastHTML = ''; renderTrack();}
  import('./taskpoints.js?v=974').then(m => m.makeTaskPoints(ctx, api)).catch(e => console.warn('任务点没加载', e));   // 单机一期：城里的任务点
  return ctx.quests;
}
