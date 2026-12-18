// 桥上车流（地编 2026-12-18，任务书_1218_高架顺滑和灯带 D）
// 高架主线（不含匝道、BRT、人行）按方向切成车道，交给 street.js 的车流一起跑：同一批车（总数不变），镜头附近随机放，
// 落地的桥头和地面车道首尾相接（高差 1.5 米内才接，桥下的地面车道不会接到头顶的桥上）。
// 车的高度跟着顺滑后的桥面（viaduct_core 算好的 pts.y），桥上不看红绿灯和斑马线行人。?olddecktraffic 退回（桥上没车）
export function deckLanes(ctx, ground) {
  const W = ctx._deckWays;
  if (!W || /[?&]olddecktraffic\b/.test(location.search)) return [];
  const brt = w => w.m.svc === 'bus' || (w.m.hw === 'service' && w.w <= 5.3), link = w => /_link/.test(w.m.hw || '');
  const out = [];
  for (const w of W) {
    if (w.foot || !w.pts || w.pts.length < 2 || brt(w) || link(w) || /^(service|living_street)/.test(w.m.hw || '')) continue;
    const m = w.m, P = w.pts, wd = w.stdLanes ? w.stdLanes * 3.5 + (w.stdEmg || 0) : w.w - 1;
    if (wd < 5) continue;
    const one = w.stdLanes ? w.stdOne : m.one === 'yes' || m.one === '-1' || w.main;
    const n = w.stdLanes || (one ? Math.max(1, Math.round(wd / 3.4)) : Math.max(2, 2 * Math.round(wd / 6.8)));
    const v = /^(motorway|trunk)/.test(m.hw || '') || w.main ? 16 : 13;   // 主线 58 km/h，其他 47 km/h
    // 车道中心：相对路中心往行车方向右手边偏多少（pts 的 n 就是顺着 pts 走的右手边）
    const C = [];
    if (one) {const sd = m.one === '-1' ? -1 : 1, emg = w.stdEmg || 0, lw = (wd - emg) / n; for (let k = 0; k < n; k++) C.push([sd, sd * (-wd / 2 + lw * (k + .5))]);}
    else {const per = Math.max(1, n >> 1), lw = (wd / 2) / per; for (let k = 0; k < per; k++) {C.push([1, lw * (k + .5)]); C.push([-1, -lw * (k + .5)]);}}
    for (const [dir, off] of C) {
      const p = [], y = [];
      for (const q of P) {p.push([q.x + q.nx * off, q.z + q.nz * off]); y.push(q.y);}
      if (dir < 0) {p.reverse(); y.reverse();}
      // 太短的、整条贴着地的（地面车道本来就有）不要
      let L = 0; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
      if (L < 12) continue;
      let hi = 0; for (let k = 0; k < p.length; k += Math.max(1, p.length >> 3)) hi = Math.max(hi, y[k] - ground(p[k][0], p[k][1]));
      if (hi < 1.2) continue;
      out.push({p, v, deck: y, wi: w.i});
    }
  }
  ctx._deckLanes = out.length;
  return out;
}
// 车道上第 s 米处的桥面高度（l 是 street.js 里带 L 的车道）
export function deckY(l, s) {
  const L = l.L, y = l.deck; let lo = 0, hi = L.length - 1;
  while (lo < hi) {const m = (lo + hi + 1) >> 1; if (L[m] <= s) lo = m; else hi = m - 1;}
  const k = Math.min(lo, L.length - 2), t = Math.max(0, Math.min(1, (s - L[k]) / ((L[k + 1] - L[k]) || 1)));
  return y[k] + (y[k + 1] - y[k]) * t;
}
// 车道头尾的高度（接车道时比高差用）
export const laneEndY = (l, ground, end) => l.deck ? (end ? l.deck[l.deck.length - 1] : l.deck[0]) : (q => ground(q[0], q[1]))(end ? l.p[l.p.length - 1] : l.p[0]);
