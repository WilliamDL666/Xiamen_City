// 开车实测高架（地编 2026-12-03）：用 ctx.drive 的接口开（drive.update(dt, {KeyW})，不模拟按键）
// 用法：游戏页面开着（__v2 加载完），fetch 这个文件 eval，然后：
//   DD.rails(40)          离地 5 米以上的高架随机取 n 段，两边各横着冲一次，看会不会掉下去（y 掉 2 米以上算掉）
//   await DD.gaps()       普查（check_viaducts.js 的 VDR，没有就先跑 VD.run）里每处 d2 缺口，从桥面中线朝缺口冲出去
//   await DD.ramps()      一头落地、最高 5 米以上的匝道（_link）从落地那头开上去，方向自动对准前方 8 米；记开到哪、撞了什么
window.DD = (() => {
  const v = __v2, C = v.ctx, D = C.drive;
  const segsAll = () => C._deckSegs.filter(s => !s.fill && !s.gore);
  const drop = (x, z, y, yaw, frames = 90) => {v.setMode('drive'); D.S.x = x; D.S.z = z; D.S.y = y; D.S.yaw = yaw; D.S.v = 6; D.S.on = true; for (let f = 0; f < frames; f++) D.update(1 / 30, {KeyW: true}); return D.S.y < y - 2;};
  function rails(n = 40) {const el = segsAll().filter(s => s.hw > 2 && Math.hypot(s.bx - s.ax, s.bz - s.az) > 3 && s.ay - Math.max(v.ground(s.ax, s.az), 0) > 5); let fell = 0; const ex = [];
    for (let i = 0; i < n; i++) {const s = el[(i * 7919) % el.length], mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2, my = (s.ay + s.by) / 2, L = Math.hypot(s.bx - s.ax, s.bz - s.az), nx = -(s.bz - s.az) / L, nz = (s.bx - s.ax) / L;
      for (const sg of [1, -1]) if (drop(mx, mz, my, Math.atan2(nx * sg, nz * sg))) {fell++; ex.push([+mx.toFixed(1), +mz.toFixed(1)]);}}
    return {tests: n * 2, fell, ex};}
  async function gaps() {if (!window.VDR) await VD.run(); const segs = segsAll(), L = VDR.list.filter(q => q.sub === 'd2'); let fell = 0; const ex = [];
    for (const q of L) {let b = null; for (const s of segs) {const dx = s.bx - s.ax, dz = s.bz - s.az, t = Math.max(0, Math.min(1, ((q.x - s.ax) * dx + (q.z - s.az) * dz) / (dx * dx + dz * dz || 1))), px = s.ax + dx * t, pz = s.az + dz * t, d = Math.hypot(px - q.x, pz - q.z); if (!b || d < b[0]) b = [d, px, pz, s.ay + (s.by - s.ay) * t];}
      const [, px, pz, py] = b, ox = q.x - px, oz = q.z - pz, ol = Math.hypot(ox, oz) || 1; if (drop(px, pz, py, Math.atan2(ox / ol, oz / ol))) {fell++; ex.push([q.x, q.z, q.road.split(' w')[0]]);}}
    return {d2: L.length, fell, ex};}
  async function ramps() {const meta = await fetch('data/deck_meta.json').then(r => r.json()), low = new Set(C._lowFootDecks || []), DI = []; C.W.decks.forEach((d, i) => {if (!low.has(i)) DI.push(i);});
    const segs = segsAll(), byW = new Map(); for (const s of segs) {if (!byW.has(s.wi)) byW.set(s.wi, []); byW.get(s.wi).push(s);}
    const out = [];
    for (const [wi, L] of byW) {const m = meta[DI[wi]] || {}; if (!/_link$/.test(m.hw || '') || C.W.decks[DI[wi]].k === 'foot') continue;
      const a = L[0], b = L[L.length - 1], ga = a.ay - Math.max(v.ground(a.ax, a.az), 0), gb = b.by - Math.max(v.ground(b.bx, b.bz), 0), top = Math.max(...L.map(s => s.ay)); if (!(top > 5 && (ga < .3 || gb < .3))) continue;
      const pts = [[a.ax, a.az, a.ay]]; for (const s of L) pts.push([s.bx, s.bz, s.by]); if (ga > .3) pts.reverse();
      const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const total = cum[cum.length - 1];
      const at = d => {let i = 0; while (i < pts.length - 2 && cum[i + 1] < d) i++; const t = Math.max(0, Math.min(1, (d - cum[i]) / ((cum[i + 1] - cum[i]) || 1))); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t];};
      const proj = (x, z) => {let best = [1e9, 0]; for (let i = 0; i + 1 < pts.length; i++) {const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best[0]) best = [d, cum[i] + t * (cum[i + 1] - cum[i])];} return best;};
      v.setMode('drive'); const p0 = at(3), p1 = at(9); D.S.x = p0[0]; D.S.z = p0[1]; D.S.y = p0[2]; D.S.yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); D.S.v = 8; D.S.on = true;
      let maxOff = 0, maxJump = 0, lastY = D.S.y, prog = 0, stuck = 0, why = null;
      for (let f = 0; f < 3000; f++) {const [, s] = proj(D.S.x, D.S.z); prog = s; if (s > total - 6) break; const tg = at(s + 5), want = Math.atan2(tg[0] - D.S.x, tg[1] - D.S.z); D.S.yaw += Math.atan2(Math.sin(want - D.S.yaw), Math.cos(want - D.S.yaw)) * .6;   // 瞄前方 5 米（像人开车一样沿中线走，弯道不切内弯）
        D.update(1 / 30, {KeyW: D.S.v < 10}); if (D.S.v < .5) {if (++stuck > 60) {why = D.lastHit; break;}} else stuck = 0;
        const yw = at(s)[2]; if (f > 20) {maxOff = Math.max(maxOff, Math.abs(D.S.y - yw)); maxJump = Math.max(maxJump, Math.abs(D.S.y - lastY));} lastY = D.S.y;}
      out.push({name: (m.nm || m.hw) + ' #' + m.id, wi, len: Math.round(total), prog: Math.round(prog), done: prog > total - 7, maxOff: +maxOff.toFixed(2), maxJump: +maxJump.toFixed(2), why, at: why ? [+D.S.x.toFixed(1), +D.S.z.toFixed(1)] : null});}
    return out;}
  return {rails, gaps, ramps};
})();
