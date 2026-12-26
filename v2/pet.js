// ---------- 养猫：鼓浪屿的橘猫「小橘」，喂熟了领养回帝景苑（玩法设计 2026-12-05，总策划第三期第 3 批 ⑥）----------
// 猫：生图建模 v2/cat.js（makeCat(ctx, {home | at}) → {root, play, walkTo, update, auto, setNight, state, pos}；带骨骼动作 idle / walk / sit / lie / sleep / eat / play / rub / jump）
// 猫用品：shop_items.json 的 cat（猫粮三斤装 cat_kibble、羽毛逗猫棒 cat_wand 进背包；猫爬架、猫窝 life.js 直接摆进家，cat.js 会自己跳上去）
// 流程：
//   ① 鼓浪屿海天堂构（红砖老房）大门台阶上趴着一只橘猫晒太阳，07:00–19:00 在（夜里不在）。走近按 F 喂它：要背包里有猫粮（一袋 10 顿），每顿隔 3 小时（游戏时间）。
//   ② 喂满 3 顿，它会跟你亲近；有家（帝景苑）时按 F「带小橘回家」→ 领养，以后在帝景苑一楼自己溜达（cat.js auto：走、坐、趴、跳上沙发 / 猫爬架 / 猫窝，夜里多睡、近了蹭脚）。
//   ③ 家里走近小橘按 F 弹一个小菜单：1 喂食（猫粮一顿，隔 4 小时）、2 逗猫（要逗猫棒，不消耗，隔 2 小时）、3 摸摸（隔 30 分钟）。
//   亲密度 0～100：喂 +6、逗 +8、摸 +2；一整天没喂 -5。30 会蹭你、60 黏人、100 最亲。
//   帝景苑原来那只程序小猫「沙茶」在小橘进家以后藏起来（penthouse.js 看 ctx.pet.home）。
//   【12-11 地编 宠物系统】领养以后交给 pets.js：小橘变成 xm.pets 里的一只橘猫（免费），住进你的家（不止帝景苑）；家里的菜单、需要、性格都在 pets.js。
//   这里只管鼓浪屿门口那只和领养这一步。
// 事件：cat_adopt（领养）、cat_feed、cat_play、cat_love（亲密度变了，带数值）、cat_love100（到 100）→ achv.js。存档 xm.pet。对外 ctx.pet = {state(), home, adopted(), cat}
import {makeCat} from './cat.js?v=1012';
import {makePets} from './pets.js?v=1012';

export async function makePet(ctx) {
  const PETS = makePets(ctx);
  try {(await import('./pet_shop.js?v=1012')).makePetShop(ctx);} catch (e) {console.warn('宠物店', e);}
  const PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const G = () => ctx.game;
  const clock = () => G() && G().clock ? G().clock() : 0, mday = () => ((clock() % 1440) + 1440) % 1440;
  const LS = 'xm.pet', S = (() => {try {return Object.assign({fed: 0, lastFeed: -1e9, adopted: false, love: 0, kib: 0, lastPlay: -1e9, lastPet: -1e9, lastDay: null, name: '小橘'}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {fed: 0, lastFeed: -1e9, adopted: false, love: 0, kib: 0, lastPlay: -1e9, lastPet: -1e9, lastDay: null, name: '小橘'};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const owns = h => {try {return ctx.homes && ctx.homes.state().owned.includes(h);} catch (e) {return false;}};
  const hm = m => `${Math.floor(m / 60)} 小时${m % 60 ? ' ' + Math.round(m % 60) + ' 分' : ''}`;

  // ---- 猫粮：背包里一袋 = 10 顿；先吃开着的那袋 ----
  const kibble = () => PETS.kibble(), eatKibble = () => PETS.eatKibble();   // 猫粮跟家里的猫共用（pets.js）
  const mine = () => PETS.list().find(p => p.from === 'stray');
  if (S.adopted && !mine()) S.adopted = false;   // 旧档迁移失败 / 存档被清：门口重新出现

  // ---- 两处：鼓浪屿门口（领养前）、帝景苑（领养后）----
  const spot = re => (ctx.spots || []).find(q => re.test(q.name));
  let stray = null, strayAt = null, loading = false;
  const hasHome = () => !!PETS.pickHome(), menuOn = false;
  // 门口：趴在海天堂构大门前的台阶边上晒太阳（floorAt：脚下最高的那层面，有台阶就趴台阶上）
  const floorAt = (x, z, yh) => {let y = ctx.ground(x, z); for (const f of ctx.surfaces || []) {let v = null; try {v = f(x, z, yh);} catch (e) {} if (v != null && isFinite(v) && v <= yh + .6 && v > y) y = v;} return y;};
  function strayPos() {const s = spot(/海天堂构/) || spot(/^八卦楼/); if (!s) return null;
    // 真的大门：地编入口表（ctx.doorFront 给 {e: {door: [x, z], yaw}}，yaw 是朝楼的方向）；没有就用景点落脚点往楼里 3 米
    const D = ctx.doorFront ? ctx.doorFront(s.x, s.z, {R: 60}) : null, yaw = D ? D.yaw : (s.yaw || 0), fx = Math.sin(yaw), fz = Math.cos(yaw);
    const [dx, dz] = D && D.e && D.e.door ? D.e.door : [s.x + fx * 3, s.z + fz * 3];
    // 门前 0.6 米、往旁边让开（别挡门）；12-11：海天堂构门口站着任务 NPC（阿琳写生），两边 F 会抢 → 往旁边挪到离 NPC 4.5 米外
    let npcs = []; try {const L = ctx.taskpoints && (typeof ctx.taskpoints.list === 'function' ? ctx.taskpoints.list() : ctx.taskpoints.list) || []; npcs = L.filter(q => q && q.at && q.npc).map(q => q.at);} catch (e) {}
    const far = (x, z) => npcs.every(([nx, nz]) => Math.hypot(nx - x, nz - z) >= 4.5);
    const yd = floorAt(dx - fx * .6, dz - fz * .6, ctx.ground(dx, dz) + 2); let x = dx - fx * .6 + fz * .8, z = dz - fz * .6 - fx * .8;
    found: for (const out of [.6, 1.2, 2.4]) for (const sd of [.8, -.8, 1.8, -1.8, 3, -3, 4.2, -4.2, 5.4, -5.4]) {const cx = dx - fx * out + fz * sd, cz = dz - fz * out - fx * sd;
      const fy = floorAt(cx, cz, yd + 1); if (far(cx, cz) && fy - yd < .5 && yd - fy < 2.2 && !(ctx.blocked && ctx.blocked(cx, cz, fy + .05))) {x = cx; z = cz; break found;}}   // 台阶上或台阶下的街面都行，别跑到草坡、墙头上
    const y0 = ctx.ground(x, z);
    return {x, z, y: floorAt(x, z, y0 + 2), yaw: yaw + PI, np: !!ctx.taskpoints};}   // 头朝外，晒太阳
  async function ensure() {if (loading) return; const P = ctx.__P; if (!P) return;
    if (!S.adopted) {if (!strayAt || (!strayAt.np && ctx.taskpoints)) {strayAt = strayPos(); if (stray && strayAt) stray.place(strayAt.x, strayAt.y, strayAt.z, strayAt.yaw);} if (!strayAt) return;   // 任务 NPC 读进来以后重算一次（要避开它）
      const d = Math.hypot(P.x - strayAt.x, P.z - strayAt.z);
      if (!stray && d < 160) {loading = true; try {stray = await makeCat(ctx, {at: {x: strayAt.x, y: strayAt.y, z: strayAt.z, yaw: strayAt.yaw}, auto: false}); stray.root.userData.noFarCull = true; stray.play('lie');} catch (e) {console.warn('养猫：猫模型', e);} loading = false;}
      return;}
  }
  function adopt() {const p = PETS.add({breed: 'orange', name: S.name, from: 'stray', love: 10, traits: {cling: .7, greedy: .85, naughty: .5, vocal: .45, brave: .6}});
    if (!p) {toast(`${S.name}想跟你走`, '家里已经住满三只了，换一套家再来接它'); return;}
    S.adopted = true; S.home = p.home; save(); if (stray) {stray.dispose(); stray = null;} emit('cat_adopt', 1);
    toast(`${S.name}跟你回家了`, `住进${PETS.homeName(p.home)} · 走近按 F 添猫粮、逗猫、摸摸、梳毛`); ensure();}

  // ---- 走近按 F ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', near = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || menuOn || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault(); show();
    // 门口那只
    const now = clock();
    if (S.fed >= 3 && hasHome()) {adopt(); return;}
    if (S.fed >= 3) {toast(`${S.name}想跟你走`, '先在「房产」里买一套房（民宿、小区、帝景苑都行），再来接它'); return;}
    if (now - S.lastFeed < 180) {toast(`${S.name}刚吃过`, `舔着爪子 · ${hm(180 - (now - S.lastFeed))}后再来`); return;}
    if (!eatKibble()) {toast(`${S.name}眼巴巴看着你`, '包里没猫粮 · 手机「网购」→ 猫用品 → 猫粮三斤装 ¥88'); return;}
    S.fed++; S.lastFeed = now; S.dayFed = Math.floor(now / 1440); save(); emit('cat_feed', 1); if (stray) {stray.play('eat'); setTimeout(() => stray && stray.play(S.fed >= 3 ? 'rub' : 'sit'), 3500);}
    toast(S.fed >= 3 ? `${S.name}吃完蹭了蹭你` : `${S.name}小口小口吃起来`, S.fed >= 3 ? (hasHome() ? '再按 F 带它回家' : '有了自己的房子就能带它回家') : `喂了 ${S.fed} / 3 顿 · 隔 3 小时再来`);
  }, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); const P = ctx.__P; if (!P) return;
    // 猫每帧动（离得远就不算）
    if (stray) {const on = mday() >= 420 && mday() < 1140; stray.root.visible = on; if (on && Math.hypot(P.x - strayAt.x, P.z - strayAt.z) < 120) stray.update(dt);}
    look -= dt; if (look > 0) return; look = .25;
    ensure();
    // 一整天没喂：亲密度 -5（领养后才算）
    const day = Math.floor(clock() / 1440); if (S.lastDay == null) {S.lastDay = day; save();}
    if (day > S.lastDay) {S.lastDay = day; save();}
    near = null;
    if (menuOn || !(ctx.getMode && ctx.getMode() === 'walk')) {show(); return;}
    if (!S.adopted && stray && stray.root.visible && Math.hypot(P.x - strayAt.x, P.z - strayAt.z) < 2.2) {near = 'stray';
      show(S.fed >= 3 ? (hasHome() ? `带${S.name}回家` : `${S.name}想跟你走`) : `喂橘猫 · ${S.name}`, S.fed >= 3 ? (hasHome() ? `领养回${PETS.homeName(PETS.pickHome())}` : '先买一套房') : `用一顿猫粮 · 已喂 ${S.fed} / 3`);}
    else show();
  });
  setTimeout(() => {const p = strayPos(); if (p && ctx.spots && !ctx.spots.some(s => s.name === '鼓浪屿 · 橘猫小橘')) {const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw); ctx.spots.push({name: '鼓浪屿 · 橘猫小橘', sub: '海天堂构门口台阶上的橘猫 · 07:00–19:00', x: p.x + fx * 2.2, z: p.z + fz * 2.2, yaw: p.yaw + PI});}}, 5000);
  return ctx.pet = {state: () => JSON.parse(JSON.stringify(S)), get home() {const p = mine(); return p ? p.home : null;}, adopted: () => !!mine(), get cat() {const p = mine(); return (p && PETS.body(p.id)) || stray;}};
}
