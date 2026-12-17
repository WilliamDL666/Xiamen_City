// ---------- 传送修补：页面重开后回到刚才的位置（地编 12-11，总策划派活：用户「每次一按去玩都传送回家，并且很卡」）----------
// 原因：传送几次以后页面 JS 堆涨到 2.6～3 GB（上限 4.4 GB），内存紧的电脑上页面会崩掉，重新加载后 homes.js「开局在家门口」又把人送回家。
// 做法：
//   · 走路时每 2 秒把位置记进 sessionStorage（只在这个标签页里有效：刷新、崩了重开还在；关掉标签页重新打开就照常从家门口开始）；
//   · 页面加载时，30 分钟内有记录：先挡掉开局回家（ctx._skipAutoHome），等世界能走了把人放回原处，提示「回到刚才的位置」；
//   · 任何一帧里人一下挪了 150 米以上（去玩、手机「前往」、地图、导览各种传送）也挡掉开局回家，免得刚传走又被拉回家。
// 地址带 ?nohome 或 ?noresume 时不恢复（测试用）。
// 卡（记一笔，没在这里改）：传送后最长的一下是第一次看到新地标时现编着色器（CPU 采样 0.6～1.3 秒）。试过关 three 的报错检查 + renderer.compileAsync 预热：
//   这个浏览器里编译等待只是换了个地方，预热自己还扫整个场景 0.58 秒，更卡，撤了。要根治得在加载画面里预编译，或者各模块合并材质变体。
//
// 地编 12-17：显卡掉线后重新打开（gl_guard.js）那一次另有一条记录 xm.glpos，比上面的优先，读一次就删：
//   · 掉线时在户外步行、脚下地面能站人 → 记位置和朝向，重开后放回原处，高度按地面重新算；
//   · 在车船公交地铁上、室内、楼上、玩法或剧情里、水里、楼里 → 记「回家」，这次不用上面那条 30 分钟的记录，按开局回家门口走。
//   平时自己刷新、崩了重开，还是走上面那条老路，没有改。
const KEY = 'xm.resume', MAXAGE = 30 * 60 * 1000, ONCE = 'xm.glpos';

// 人在这里按地面高度站不站得住：不在水里，人身子四周都不在楼里、墙里
export function canStand(ctx, x, z) {
  const g = ctx.ground(x, z); if (!(g > .45)) return false;
  for (const [a, b] of [[0, 0], [.28, 0], [-.28, 0], [0, .28], [0, -.28]]) if (ctx.blocked?.(x + a, z + b, g)) return false;
  return true;
}
// 是不是在户外步行，手上没有别的事
export function strolling(ctx) {
  const P = ctx.__P, B = document.body.classList, on = f => {try {return !!f();} catch (e) {return false;}};
  if (!P || ![P.x, P.y, P.z].every(Number.isFinite) || ctx.getMode?.() !== 'walk' || document.getElementById('load')) return false;
  const ride = [() => ctx.sharedBike?.active, () => ctx.cityBus?.state().riding, () => ctx.metroRide?.R?.aboard, () => ctx.cruiseRide?.state().onboard, () => ctx.lagoonTrip?.active(), () => ctx._cable?.ride, () => ctx._ferry?.ride, () => ctx.cityBus?.riding, () => ctx.seaSwim?.active,
    ...['myboat', 'sea', 'flight', 'heliTour', 'ferrisRide'].map(k => () => ctx[k]?.busy())];
  const inside = [() => ctx.indoor?.state().on, () => Object.values(ctx.homeFlats || {}).some(f => f.inside(P)), () => (ctx.freeZones || []).some(f => f(P.x, P.z, P.y)), () => P.y < ctx.ground(P.x, P.z) - 1.5];
  const doing = [() => ctx.cutscene, () => B.contains('xscene') || B.contains('xsea') || B.contains('xwear'), () => document.querySelector('.xtut, #xtut, #xcc'), () => ctx.story?.busy || ctx.story?.speaking, () => ctx.skyLifts?.busy,
    () => ctx.work?.cur(), () => ctx.trade?.loaded(), () => ctx.penthouse?.state().st || ctx.penthouse?.state().fx, () => ctx.mallMore?.state().game, () => ctx.cruiseTerm?.state().fx,
    ...['sport', 'fishing', 'fishCook', 'vehicleEnergy', 'garage'].map(k => () => ctx[k]?.busy()),
    () => window.xmUI?.held?.() && !ctx.phoneUI?.open && !document.getElementById('bigmap')?.classList.contains('on')];   // 有面板让游戏暂停着（只开着手机、地图不算）
  return ![...ride, ...inside, ...doing].some(on);
}
export const snapshot = ctx => strolling(ctx) && canStand(ctx, ctx.__P.x, ctx.__P.z) ? {x: +ctx.__P.x.toFixed(2), z: +ctx.__P.z.toFixed(2), yaw: +(ctx.__P.yaw || 0).toFixed(3)} : {home: 1};
// 读一次就删。没有记录给 null；坏数据当「回家」
export function takeOnce(store = sessionStorage) {
  try {const s = store.getItem(ONCE); if (s == null) return null; store.removeItem(ONCE);
    const r = JSON.parse(s); return r && Number.isFinite(r.x) && Number.isFinite(r.z) ? {x: r.x, z: r.z, yaw: Number.isFinite(r.yaw) ? r.yaw : 0} : {home: 1};
  } catch (e) {return {home: 1};}
}
export function makeTeleportFix(ctx) {
  let rec = null, wrote = false; const once = takeOnce();
  try {rec = JSON.parse(sessionStorage.getItem(KEY) || 'null');} catch (e) {rec = null;}
  const off = /[?&](nohome|noresume)\b/.test(location.search);
  if (once) rec = once.home ? null : {...once, y: ctx.ground(once.x, once.z), t: Date.now()};
  const fresh = rec && Number.isFinite(rec.x) && Number.isFinite(rec.z) && Date.now() - (rec.t || 0) < MAXAGE && !off;
  if (fresh) ctx._skipAutoHome = true;
  const walk = () => ctx.getMode && ctx.getMode() === 'walk';
  let placed = !fresh, lx = null, lz = null, acc = 0, keepN = 0, n = 0;
  const place = () => {
    const P = ctx.__P; if (!P) return;
    if (once && !canStand(ctx, rec.x, rec.z)) {placed = true; if (ctx.homes?.state().cur) ctx.homes.goHome(); return;}   // 落点不能站人：回家门口（开局回家已经挡掉了，这里补一次）
    Object.assign(P, {x: rec.x, z: rec.z, y: rec.y, yaw: rec.yaw || 0, pitch: 0, vy: 0, air: false});
    keepN = 20; lx = P.x; lz = P.z; placed = true;
    try {ctx.toast && ctx.toast('回到刚才的位置', '页面重新加载了，接着刚才的地方玩');} catch (e) {}
  };
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const P = ctx.__P; if (!P) return;
    if (!placed) {   // 等世界能走了（加载画面没了、在走路）再放回去；等太久（60 秒）就算了
      n++; if (walk() && !document.getElementById('load')) place(); else if (n > 3600) placed = true;
      return;
    }
    if (keepN > 0) {keepN--; if (Math.hypot(P.x - rec.x, P.z - rec.z) < .5 && P.y < rec.y - .3) P.y = rec.y;}   // 室内地板、楼上这几帧还没搭好时先托住
    if (lx != null && Math.hypot(P.x - lx, P.z - lz) > 150) ctx._skipAutoHome = true;
    lx = P.x; lz = P.z;
    acc += dt || 0; if (acc < 2) return; acc = 0;
    if (!walk() || !Number.isFinite(P.x) || !Number.isFinite(P.y)) return;
    try {sessionStorage.setItem(KEY, JSON.stringify({x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), yaw: +(P.yaw || 0).toFixed(3), t: Date.now()}));} catch (e) {}
  });
  // 掉线时由 gl_guard.js 的存档叫一次；这一页只记第一次，免得后面再存时把掉线那一刻的盖掉
  const remember = () => {if (wrote || off) return; wrote = true; try {sessionStorage.setItem(ONCE, JSON.stringify(snapshot(ctx)));} catch (e) {}};
  return ctx.teleportFix = {remember, clear: () => {try {sessionStorage.removeItem(KEY);} catch (e) {}}, restored: fresh};
}
