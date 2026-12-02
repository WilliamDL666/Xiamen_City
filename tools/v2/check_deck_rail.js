// 检查：高架护栏和桥面的高差、车道里有没有挡车的东西（地编 高架返修，2026-11-30）
// 用法：游戏页面开着（__v2 已加载），把整段贴进浏览器控制台运行；结果在 window.DECKCHECK
// 1) 墙底高差：沿每段护栏（ctx._deckBAR：护栏中线 + 墙底高度）每 1 米取点，看这点上「路面」有多高——
//    路面 = 盖住这点的所有车行桥面里（离桥中线 < 半宽）、高度和墙底差不到 1.5 米的那些里最高的；路面比墙底高出 5 厘米以上 = 墙陷进路面
// 2) 车道障碍：沿每条车行桥面中线每 3 米摆一辆车（朝着桥面方向、车宽 2 米），用 drive.js 的碰撞（__v2.drive.hit）看会不会撞上东西
//    （只查已经加载的城市块：先用 __v2.view 把镜头挪过去等几秒再跑，下面 run() 会自己挪）
window.DECKCHECK = (async () => {
  const C = __v2.ctx, D = C.W.decks, BAR = C._deckBAR || [];
  const segs = [];
  // 有 ctx._deckSegs（v=372 起：找平、补缝之后的桥面段）就用它，没有就用原始数据（v=371 前桥面没改过，原始数据就是画出来的样子）
  if (C._deckSegs) for (const s of C._deckSegs) {if (s.wi >= 0 && D[s.wi] && D[s.wi].k === 'foot') continue; segs.push({i: s.wi, ax: s.ax, az: s.az, ay: s.ay, bx: s.bx, bz: s.bz, by: s.by, hw: s.fill ? .8 : s.hw + .45});}   // 补缝路面画出来 1.6 米宽
  else D.forEach((d, i) => {if (d.k === 'foot') return; for (let k = 0; k + 1 < d.p.length; k++) {const [ax, az, ay] = d.p[k], [bx, bz, by] = d.p[k + 1]; segs.push({i, ax, az, ay, bx, bz, by, hw: d.w / 2});}});
  const G = new Map(); for (const s of segs) {const r = s.hw + 1; for (let a = Math.floor((Math.min(s.ax, s.bx) - r) / 20); a <= Math.floor((Math.max(s.ax, s.bx) + r) / 20); a++) for (let b = Math.floor((Math.min(s.az, s.bz) - r) / 20); b <= Math.floor((Math.max(s.az, s.bz) + r) / 20); b++) {const kk = a + ',' + b; if (!G.has(kk)) G.set(kk, []); G.get(kk).push(s);}}
  // road(x, z, y0, 不算哪条)：墙是按自己那条桥面的边建的、本来就贴着，量的是「别的桥面」盖到墙上、比墙底高的情况（同一条桥面相邻小段在弯道、坡道上互相量会差几厘米，是量法误差，不算）
  const road = (x, z, y0, skip = -9) => {let best = null; for (const s of G.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []) {if (s.i === skip) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) > s.hw) continue; const y = s.ay + (s.by - s.ay) * t; if (Math.abs(y - y0) < 1.5 && (best === null || y > best)) best = y;} return best;};
  let wn = 0, wbad = 0; const wex = [];
  for (const q of BAR) {const L = Math.hypot(q[3] - q[0], q[4] - q[1]), m = Math.max(1, Math.round(L)); for (let j = 0; j <= m; j++) {const t = j / m, x = q[0] + (q[3] - q[0]) * t, z = q[1] + (q[4] - q[1]) * t, y = q[2] + (q[5] - q[2]) * t; wn++;
    const r = road(x, z, y, q[6]); if (r !== null && r - y > .05) {wbad++; if (wex.length < 8) wex.push([+x.toFixed(1), +z.toFixed(1), +(r - y).toFixed(2), q[6]]);}}}
  if (window.DECK_NOLANE) return {wall: {n: wn, bad: wbad, ex: wex}};
  // 车道障碍：分几片挪镜头加载城市块
  const samp = []; D.forEach((d, i) => {if (d.k === 'foot') return; for (let k = 0; k + 1 < d.p.length; k++) {const [ax, az, ay] = d.p[k], [bx, bz, by] = d.p[k + 1], L = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az); for (let s = 0; s < L; s += 3) {const t = s / L; samp.push([i, ax + (bx - ax) * t, az + (bz - az) * t, ay + (by - ay) * t, yaw]);}}});
  const LOWF = new Set(C._lowFootDecks || []), R2D = []; {let c = 0; D.forEach((d, i) => {if (!LOWF.has(i)) R2D[i] = c++;});}
  const ownY = (x, z, wd) => {let best = null; for (const s of segs) {if (s.i !== wd) continue; const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(s.ax + dx * t - x, s.az + dz * t - z); if (!best || d < best[0]) best = [d, s.ay + (s.by - s.ay) * t];} return best && best[0] < 3 ? best[1] : null;};
  const cells = new Map(); for (const p of samp) {const k = Math.floor(p[1] / 3000) + ',' + Math.floor(p[2] / 3000); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p);}
  let cn = 0, cbad = 0; const by = {}, cex = [];
  for (const arr of cells.values()) {const cx = arr.reduce((a, p) => a + p[1], 0) / arr.length, cz = arr.reduce((a, p) => a + p[2], 0) / arr.length; __v2.view(cx, cz, 300); await new Promise(r => setTimeout(r, 6000));
    for (const [i, x, z, y0, yaw] of arr) {cn++; const wd = R2D[i], own = wd == null ? null : ownY(x, z, wd), r0 = own ?? road(x, z, y0), y = r0 === null ? y0 : r0;   // 地编 2026-12-03：按画出来的编号取这条桥面求解后的高度（v=542 去掉矮天桥后编号错开，v=541 起桥面高度重新求过，原始高度会把车摆到桥下半空）   // 车摆在真正的路面高度上（找平以后可能比原始数据高）
      if (wd == null || y - __v2.ground(x, z) < .6) {cn--; continue;}   // 地编 2026-12-03：不画的桥面（矮天桥、重复匝道，ctx._lowFootDecks）不查；离地 < 0.6 米的段就是地面马路（原来 0.3）   // 贴着地面的那段（离地 < 0.3 米）是普通马路，归街道系统管（双向路的 OSM 中线正好压在中央隔离栏上），不算桥上车道
      if (__v2.drive.hit(x, z, yaw, y)) {cbad++; const h = __v2.drive.lastHit; by[h] = (by[h] || 0) + 1; if (cex.length < 10) cex.push([i, +x.toFixed(1), +z.toFixed(1), h]);}}}
  return {wall: {n: wn, bad: wbad, ex: wex}, lane: {n: cn, bad: cbad, by, ex: cex}};
})();
