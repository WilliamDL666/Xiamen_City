// ---------- 传送修补：页面重开后回到刚才的位置（地编 12-11，总策划派活：用户「每次一按去玩都传送回家，并且很卡」）----------
// 原因：传送几次以后页面 JS 堆涨到 2.6～3 GB（上限 4.4 GB），内存紧的电脑上页面会崩掉，重新加载后 homes.js「开局在家门口」又把人送回家。
// 做法：
//   · 走路时每 2 秒把位置记进 sessionStorage（只在这个标签页里有效：刷新、崩了重开还在；关掉标签页重新打开就照常从家门口开始）；
//   · 页面加载时，30 分钟内有记录：先挡掉开局回家（ctx._skipAutoHome），等世界能走了把人放回原处，提示「回到刚才的位置」；
//   · 任何一帧里人一下挪了 150 米以上（去玩、手机「前往」、地图、导览各种传送）也挡掉开局回家，免得刚传走又被拉回家。
// 地址带 ?nohome 或 ?noresume 时不恢复（测试用）。
// 卡（记一笔，没在这里改）：传送后最长的一下是第一次看到新地标时现编着色器（CPU 采样 0.6～1.3 秒）。试过关 three 的报错检查 + renderer.compileAsync 预热：
//   这个浏览器里编译等待只是换了个地方，预热自己还扫整个场景 0.58 秒，更卡，撤了。要根治得在加载画面里预编译，或者各模块合并材质变体。
const KEY = 'xm.resume', MAXAGE = 30 * 60 * 1000;
export function makeTeleportFix(ctx) {
  let rec = null;
  try {rec = JSON.parse(sessionStorage.getItem(KEY) || 'null');} catch (e) {rec = null;}
  const fresh = rec && Number.isFinite(rec.x) && Number.isFinite(rec.z) && Date.now() - (rec.t || 0) < MAXAGE && !/[?&](nohome|noresume)\b/.test(location.search);
  if (fresh) ctx._skipAutoHome = true;
  const walk = () => ctx.getMode && ctx.getMode() === 'walk';
  let placed = !fresh, lx = null, lz = null, acc = 0, keepN = 0, n = 0;
  const place = () => {
    const P = ctx.__P; if (!P) return;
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
  return ctx.teleportFix = {clear: () => {try {sessionStorage.removeItem(KEY);} catch (e) {}}, restored: fresh};
}
