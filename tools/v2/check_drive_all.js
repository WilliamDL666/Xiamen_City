// 全城高架自动开车（地编 Claude 2026-12-06，高架统一重做验收）：每条车行桥面沿中线正反各开一遍
// 用法：游戏页面开着（__v2 加载完），fetch 这个文件 eval，然后 DA.start()；跑完 window.DAR = {runs, stuck, fell, jump}
//   DA.start(opt)  opt.wide = true 先换最宽的车（奔驰 G，碰撞半宽 1.13 米，见 check_drive_deck.js 的 DD.widest）
//   一条一条跑，每跑几条让出一下主线程（不卡页面）；进度在 DA.prog
//   记：卡住（速度 < 0.5 连续 2 秒）、掉下去（比路面低 2 米）、跳变（相邻两帧车身高度差 > 0.45 米）
//   开法和 check_drive_deck.js 的 DD.deck 一样：用 ctx.drive.update(dt, {KeyW}) 推进，方向瞄前方 5 米
window.DA = (() => {
  const v = __v2, C = v.ctx, D = C.drive;
  const prog = {i: 0, n: 0};
  function one(wi, rev) {
    const L = C._deckSegs.filter(s => s.wi === wi && !s.fill && !s.gore); if (!L.length) return null;
    const pts = [[L[0].ax, L[0].az, L[0].ay]]; for (const s of L) pts.push([s.bx, s.bz, s.by]); if (rev) pts.reverse();
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const total = cum[cum.length - 1];
    if (total < 15) return null;
    const at = d => {let i = 0; while (i < pts.length - 2 && cum[i + 1] < d) i++; const t = Math.max(0, Math.min(1, (d - cum[i]) / ((cum[i + 1] - cum[i]) || 1))); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t];};
    let hint = 0; const proj = (x, z) => {let best = [1e9, 0, 0]; for (let i = Math.max(0, hint - 6); i < Math.min(pts.length - 1, hint + 12); i++) {const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best[0]) best = [d, cum[i] + (cum[i + 1] - cum[i]) * t, i];} hint = best[2]; return best;};
    v.setMode('drive'); const p0 = at(3), p1 = at(9); D.S.x = p0[0]; D.S.z = p0[1]; D.S.y = p0[2]; D.S.yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); D.S.v = 8; D.S.on = true;
    let prog_ = 0, stuck = 0, why = null, fell = false, lastY = D.S.y, jump = 0, jat = null;
    const maxF = Math.ceil(total / 8 * 30) + 600; for (let f = 0; f < maxF; f++) {   // 按长度给帧数（车速 10 米/秒上下）
      const [, s] = proj(D.S.x, D.S.z); prog_ = s; if (s > total - 6) break;
      const tg = at(s + 5), want = Math.atan2(tg[0] - D.S.x, tg[1] - D.S.z); D.S.yaw += Math.atan2(Math.sin(want - D.S.yaw), Math.cos(want - D.S.yaw)) * .6;
      D.update(1 / 30, {KeyW: D.S.v < 10});
      if (D.S.v < .5) {if (++stuck > 60) {why = D.lastHit || 'stuck'; break;}} else stuck = 0;
      if (D.S.y < at(s)[2] - 2) {fell = true; why = 'fell'; break;}
      if (f > 10) {const dj = Math.abs(D.S.y - lastY); if (dj > jump) {jump = dj; jat = [+D.S.x.toFixed(1), +D.S.z.toFixed(1)];}} lastY = D.S.y;}
    const W_ = C._deckWays[wi], m = (W_ && W_.m) || {};
    return {wi, name: (m.nm || m.hw || '') + ' #' + (m.id || ''), rev, len: Math.round(total), prog: Math.round(prog_), done: prog_ > total - 7 && !fell && !why, why: why && String(why), at: why ? [+D.S.x.toFixed(1), +D.S.z.toFixed(1)] : null, jump: +jump.toFixed(2), jat};
  }
  async function start(opt = {}) {
    if (opt.wide && window.DD) await DD.widest();
    const W = C._deckWays, list = []; W.forEach((w, wi) => {if (!w.foot) list.push(wi);});
    const runs = []; prog.n = list.length * 2; prog.i = 0; window.DAR = null;
    for (const wi of list) {for (const rev of [false, true]) {const r = one(wi, rev); if (r) runs.push(r); prog.i++;} if (prog.i % 8 === 0) await new Promise(r => setTimeout(r, 0));}
    if (opt.wide && window.DD) await DD.restore();
    const stuck = runs.filter(r => !r.done && r.why !== 'fell'), fell = runs.filter(r => r.why === 'fell'), jump = runs.filter(r => r.jump > .45);
    window.DAR = {runs: runs.length, stuck: stuck.map(r => `${r.name}${r.rev ? '（反）' : ''} ${r.prog}/${r.len} 米 ${r.why} @ ${r.at}`), fell: fell.map(r => `${r.name}${r.rev ? '（反）' : ''} ${r.prog}/${r.len} 米 @ ${r.at}`), jump: jump.map(r => `${r.name}${r.rev ? '（反）' : ''} 跳 ${r.jump} 米 @ ${r.jat}`), all: runs};
    return {runs: runs.length, stuck: stuck.length, fell: fell.length, jump: jump.length};
  }
  return {start, one, prog};
})();
