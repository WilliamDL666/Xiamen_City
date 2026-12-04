// ---------- 养猫：鼓浪屿的橘猫「小橘」，喂熟了领养回帝景苑（玩法设计 2026-12-05，总策划第三期第 3 批 ⑥）----------
// 猫：生图建模 v2/cat.js（makeCat(ctx, {home | at}) → {root, play, walkTo, update, auto, setNight, state, pos}；带骨骼动作 idle / walk / sit / lie / sleep / eat / play / rub / jump）
// 猫用品：shop_items.json 的 cat（猫粮三斤装 cat_kibble、羽毛逗猫棒 cat_wand 进背包；猫爬架、猫窝 life.js 直接摆进家，cat.js 会自己跳上去）
// 流程：
//   ① 鼓浪屿海天堂构（红砖老房）大门台阶上趴着一只橘猫晒太阳，07:00–19:00 在（夜里不在）。走近按 F 喂它：要背包里有猫粮（一袋 10 顿），每顿隔 3 小时（游戏时间）。
//   ② 喂满 3 顿，它会跟你亲近；有家（帝景苑）时按 F「带小橘回家」→ 领养，以后在帝景苑一楼自己溜达（cat.js auto：走、坐、趴、跳上沙发 / 猫爬架 / 猫窝，夜里多睡、近了蹭脚）。
//   ③ 家里走近小橘按 F 弹一个小菜单：1 喂食（猫粮一顿，隔 4 小时）、2 逗猫（要逗猫棒，不消耗，隔 2 小时）、3 摸摸（隔 30 分钟）。
//   亲密度 0～100：喂 +6、逗 +8、摸 +2；一整天没喂 -5。30 会蹭你、60 黏人、100 最亲。
//   帝景苑原来那只程序小猫「沙茶」在小橘进家以后藏起来（penthouse.js 看 ctx.pet.home）。
// 事件：cat_adopt（领养）、cat_feed、cat_play、cat_love（亲密度变了，带数值）、cat_love100（到 100）→ achv.js。存档 xm.pet。对外 ctx.pet = {state(), home, adopted(), cat}
import {makeCat} from './cat.js?v=642';

export async function makePet(ctx) {
  const PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const G = () => ctx.game;
  const clock = () => G() && G().clock ? G().clock() : 0, mday = () => ((clock() % 1440) + 1440) % 1440;
  const LS = 'xm.pet', S = (() => {try {return Object.assign({fed: 0, lastFeed: -1e9, adopted: false, love: 0, kib: 0, lastPlay: -1e9, lastPet: -1e9, lastDay: null, name: '小橘'}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {fed: 0, lastFeed: -1e9, adopted: false, love: 0, kib: 0, lastPlay: -1e9, lastPet: -1e9, lastDay: null, name: '小橘'};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const owns = h => {try {return ctx.homes && ctx.homes.state().owned.includes(h);} catch (e) {return false;}};
  const love = d => {const o = S.love; S.love = Math.max(0, Math.min(100, S.love + d)); save(); if (S.love !== o) emit('cat_love', S.love); if (o < 100 && S.love >= 100) emit('cat_love100', 1);
    for (const [k, t] of [[30, '会蹭你的腿了'], [60, '开始黏着你了'], [100, '最亲你了']]) if (o < k && S.love >= k) toast(`${S.name}${t}`, `亲密度 ${S.love}`);};
  const hm = m => `${Math.floor(m / 60)} 小时${m % 60 ? ' ' + Math.round(m % 60) + ' 分' : ''}`;

  // ---- 猫粮：背包里一袋 = 10 顿；先吃开着的那袋 ----
  const kibble = () => S.kib + ((G() && G().countItem ? G().countItem('cat_kibble') : 0) * 10);
  function eatKibble() {if (S.kib <= 0) {if (!(G() && G().useItem && G().useItem('cat_kibble'))) return false; S.kib = 10;} S.kib--; save(); return true;}

  // ---- 两处：鼓浪屿门口（领养前）、帝景苑（领养后）----
  const spot = re => (ctx.spots || []).find(q => re.test(q.name));
  let stray = null, strayAt = null, homeCat = null, loading = false;
  // 门口：趴在海天堂构大门前的台阶边上晒太阳（floorAt：脚下最高的那层面，有台阶就趴台阶上）
  const floorAt = (x, z, yh) => {let y = ctx.ground(x, z); for (const f of ctx.surfaces || []) {let v = null; try {v = f(x, z, yh);} catch (e) {} if (v != null && isFinite(v) && v <= yh + .6 && v > y) y = v;} return y;};
  function strayPos() {const s = spot(/海天堂构/) || spot(/^八卦楼/); if (!s) return null;
    // 真的大门：地编入口表（ctx.doorFront 给 {e: {door: [x, z], yaw}}，yaw 是朝楼的方向）；没有就用景点落脚点往楼里 3 米
    const D = ctx.doorFront ? ctx.doorFront(s.x, s.z, {R: 60}) : null, yaw = D ? D.yaw : (s.yaw || 0), fx = Math.sin(yaw), fz = Math.cos(yaw);
    const [dx, dz] = D && D.e && D.e.door ? D.e.door : [s.x + fx * 3, s.z + fz * 3];
    const x = dx - fx * .6 + fz * .8, z = dz - fz * .6 - fx * .8, y0 = ctx.ground(x, z);   // 门前 0.6 米、往旁边让 0.8 米，别挡门
    return {x, z, y: floorAt(x, z, y0 + 2), yaw: yaw + PI};}   // 头朝外，晒太阳
  async function ensure() {if (loading) return; const P = ctx.__P; if (!P) return;
    if (!S.adopted) {if (!strayAt) strayAt = strayPos(); if (!strayAt) return;
      const d = Math.hypot(P.x - strayAt.x, P.z - strayAt.z);
      if (!stray && d < 160) {loading = true; try {stray = await makeCat(ctx, {at: {x: strayAt.x, y: strayAt.y, z: strayAt.z, yaw: strayAt.yaw}, auto: false}); stray.root.userData.noFarCull = true; stray.play('lie');} catch (e) {console.warn('养猫：猫模型', e);} loading = false;}
      return;}
    if (!homeCat && ctx.homeGrid && ctx.homeGrid[S.home || 'dijing']) {loading = true;
      try {homeCat = await makeCat(ctx, {home: S.home || 'dijing', getPlayer: () => ctx.__P}); homeCat.root.userData.noFarCull = true; homeCat.root.name = 'pet_cat';} catch (e) {console.warn('养猫：家里的猫', e);} loading = false;}
  }
  function adopt() {S.adopted = true; S.home = 'dijing'; S.dayFed = S.lastDay = Math.floor(clock() / 1440); save();   // 领养当天不算「没喂」 if (stray) {stray.dispose(); stray = null;} emit('cat_adopt', 1); love(10);
    toast(`${S.name}跟你回家了`, '在帝景苑一楼 · 走近按 F 喂食、逗猫、摸摸'); ensure();}

  // ---- 家里的小菜单（1 / 2 / 3）----
  const menu = document.createElement('div'); menu.className = 'panel';
  menu.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:12px 18px;border-radius:16px;background:rgba(255,250,240,.96);font:15px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.2);display:none;text-align:center;line-height:1.9';
  document.body.appendChild(menu);
  let menuOn = false;
  function openMenu() {const now = clock(), w = (t, cd) => Math.max(0, cd - (now - t));
    const f = w(S.lastFeed, 240), p = w(S.lastPlay, 120), q = w(S.lastPet, 30), wand = G() && G().countItem && G().countItem('cat_wand') > 0;
    menu.innerHTML = `<b>🐱 ${S.name} · 亲密度 ${S.love}</b><br><kbd>1</kbd> 喂食${f ? `（还饱着，${hm(f)}后）` : kibble() ? `（猫粮还有 ${kibble()} 顿）` : '（没猫粮了，网购里买）'}　<kbd>2</kbd> 逗猫${!wand ? '（要逗猫棒）' : p ? `（玩累了，${hm(p)}后）` : ''}　<kbd>3</kbd> 摸摸${q ? '（刚摸过）' : ''}<br><small>Esc 走开</small>`;
    menu.style.display = 'block'; menuOn = true; if (window.xmUI && xmUI.hold) xmUI.hold('pet');}
  function closeMenu() {menu.style.display = 'none'; menuOn = false; if (window.xmUI && xmUI.release) xmUI.release('pet');}
  let busyT = 0;
  async function doAct(k) {closeMenu(); const c = homeCat; if (!c) return; const now = clock(), P = ctx.__P;
    const near = async () => {if (P) {const dx = P.x - c.pos.x, dz = P.z - c.pos.z, d = Math.hypot(dx, dz) || 1; if (d > .9) await c.walkTo(P.x - dx / d * .6, P.z - dz / d * .6).catch(() => {});}};
    if (k === 1) {if (now - S.lastFeed < 240) {toast(`${S.name}还饱着`, '过一会儿再喂'); return;} if (!eatKibble()) {toast('没猫粮了', '手机「网购」→ 猫用品 → 猫粮三斤装 ¥88'); return;}
      S.lastFeed = now; S.dayFed = Math.floor(now / 1440); save(); busyT = 5; await near(); c.play('eat'); love(6); emit('cat_feed', 1); toast(`${S.name}埋头吃起来`, `亲密度 ${S.love} · 猫粮还有 ${kibble()} 顿`);
      setTimeout(() => {c.auto(true);}, 4000);}
    else if (k === 2) {if (!(G() && G().countItem && G().countItem('cat_wand') > 0)) {toast('要一根逗猫棒', '手机「网购」→ 猫用品 → 羽毛逗猫棒 ¥32'); return;} if (now - S.lastPlay < 120) {toast(`${S.name}玩累了`, '趴着不理你'); return;}
      S.lastPlay = now; save(); busyT = 6; await near(); c.play('play'); love(8); emit('cat_play', 1); toast(`${S.name}扑着羽毛转圈`, `亲密度 ${S.love}`); setTimeout(() => {c.play('jump'); setTimeout(() => c.auto(true), 1200);}, 3500);}
    else if (k === 3) {if (now - S.lastPet < 30) {toast(`${S.name}眯着眼`, '刚摸过，让它歇会儿'); return;} S.lastPet = now; save(); busyT = 4; c.play('sit'); love(2); toast(S.name + '：喵～', S.love >= 60 ? '蹭了蹭你的手' : '尾巴竖起来了'); setTimeout(() => c.auto(true), 3000);}
  }
  addEventListener('keydown', e => {if (!menuOn) return; const m = /^(?:Digit|Numpad)([123])$/.exec(e.code);
    if (m) {e.stopImmediatePropagation(); e.preventDefault(); doAct(+m[1]);} else if (e.code === 'Escape' || e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); closeMenu();}}, true);

  // ---- 走近按 F ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', near = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || menuOn || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault(); show();
    if (near === 'home') {openMenu(); return;}
    // 门口那只
    const now = clock();
    if (S.fed >= 3 && owns('dijing')) {adopt(); return;}
    if (S.fed >= 3) {toast(`${S.name}想跟你走`, '先在「房产」里买下帝景苑，再来接它'); return;}
    if (now - S.lastFeed < 180) {toast(`${S.name}刚吃过`, `舔着爪子 · ${hm(180 - (now - S.lastFeed))}后再来`); return;}
    if (!eatKibble()) {toast(`${S.name}眼巴巴看着你`, '包里没猫粮 · 手机「网购」→ 猫用品 → 猫粮三斤装 ¥88'); return;}
    S.fed++; S.lastFeed = now; S.dayFed = Math.floor(now / 1440); save(); emit('cat_feed', 1); if (stray) {stray.play('eat'); setTimeout(() => stray && stray.play(S.fed >= 3 ? 'rub' : 'sit'), 3500);}
    toast(S.fed >= 3 ? `${S.name}吃完蹭了蹭你` : `${S.name}小口小口吃起来`, S.fed >= 3 ? (owns('dijing') ? '再按 F 带它回帝景苑' : '买下帝景苑就能带它回家') : `喂了 ${S.fed} / 3 顿 · 隔 3 小时再来`);
  }, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); const P = ctx.__P; if (!P) return;
    // 猫每帧动（离得远就不算）
    if (stray) {const on = mday() >= 420 && mday() < 1140; stray.root.visible = on; if (on && Math.hypot(P.x - strayAt.x, P.z - strayAt.z) < 120) stray.update(dt);}
    if (homeCat && Math.hypot(P.x - homeCat.pos.x, P.z - homeCat.pos.z) < 150 && Math.abs(P.y - homeCat.pos.y) < 30) homeCat.update(dt);
    if (busyT > 0) busyT -= dt;
    look -= dt; if (look > 0) return; look = .25;
    ensure();
    // 一整天没喂：亲密度 -5（领养后才算）
    const day = Math.floor(clock() / 1440); if (S.lastDay == null) {S.lastDay = day; save();}
    if (day > S.lastDay) {if (S.adopted && (S.dayFed == null || S.dayFed < day - 1)) love(-5 * Math.min(3, day - S.lastDay)); S.lastDay = day; save();}
    near = null;
    if (menuOn || !(ctx.getMode && ctx.getMode() === 'walk')) {show(); return;}
    if (!S.adopted && stray && stray.root.visible && Math.hypot(P.x - strayAt.x, P.z - strayAt.z) < 2.2) {near = 'stray';
      show(S.fed >= 3 ? (owns('dijing') ? `带${S.name}回家` : `${S.name}想跟你走`) : `喂橘猫 · ${S.name}`, S.fed >= 3 ? (owns('dijing') ? '领养回帝景苑' : '先买下帝景苑') : `用一顿猫粮 · 已喂 ${S.fed} / 3`);}
    else if (S.adopted && homeCat && Math.hypot(P.x - homeCat.pos.x, P.z - homeCat.pos.z) < 1.8 && Math.abs(P.y - homeCat.pos.y) < 2.5) {near = 'home'; show(`${S.name} · 亲密度 ${S.love}`, '喂食 · 逗猫 · 摸摸');}
    else show();
  });
  setTimeout(() => {const p = strayPos(); if (p && ctx.spots && !ctx.spots.some(s => s.name === '鼓浪屿 · 橘猫小橘')) {const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); ctx.spots.push({name: '鼓浪屿 · 橘猫小橘', sub: '海天堂构门口台阶上的橘猫 · 07:00–19:00', x: p.x + fx * 2.2, z: p.z + fz * 2.2, yaw: p.yaw + PI});}}, 5000);
  return ctx.pet = {state: () => JSON.parse(JSON.stringify(S)), get home() {return S.adopted ? (S.home || 'dijing') : null;}, adopted: () => !!S.adopted, get cat() {return homeCat || stray;}};
}
