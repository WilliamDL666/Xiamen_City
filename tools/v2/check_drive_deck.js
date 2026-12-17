// 开车实测高架（地编 2026-12-03）：用 ctx.drive 的接口开（drive.update(dt, {KeyW})，不模拟按键）
// 用法：游戏页面开着（__v2 加载完），fetch 这个文件 eval，然后：
//   DD.rails(40)          离地 5 米以上的高架随机取 n 段，两边各横着冲一次，看会不会掉下去（y 掉 2 米以上算掉）
//   await DD.gaps()       普查（check_viaducts.js 的 VDR，没有就先跑 VD.run）里每处 d2 缺口，从桥面中线朝缺口冲出去
//   await DD.ramps()      一头落地、最高 5 米以上的匝道（_link）从落地那头开上去，方向自动对准前方 8 米；记开到哪、撞了什么
//   await DD.all()        规矩（总策划 12-04）：开车普查一律用最宽的车（奔驰 G，碰撞半宽 1.13 米）跑——先换上 benz_g（只换车模，不动存档 / 车库），
//                         跑 rails(80) + gaps() + ramps()，跑完换回原来的车。验收：全城匝道 31/31、缺口 0 掉、护栏 0 掉
//   await DD.widest() / await DD.restore()   单独换上 / 换回
//   DD.deck(wi, rev)      沿一条桥面中线开到头（rev 反着开），记开到哪、撞了什么、掉没掉
//   await DD.intrude()    护栏拐进车道：护栏中点离自己桥面中线比半宽近 0.5 米以上的列出来，这些桥面正反各开一遍（DD.all 里也跑）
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
    for (const [wi, L] of byW) {const wy = C._deckWays && C._deckWays[wi], m = (wy && wy.m) || meta[DI[wi]] || {}; if (!/_link$/.test(m.hw || '') || (wy ? wy.foot : C.W.decks[DI[wi]].k === 'foot')) continue;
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
  // 沿一条桥面（wi）中线开：rev 反着开；返回开到哪、撞了什么（和 ramps 同一套开法）
  function deck(wi, rev = false) {const L = segsAll().filter(s => s.wi === wi); if (!L.length) return null;
    const pts = [[L[0].ax, L[0].az, L[0].ay]]; for (const s of L) pts.push([s.bx, s.bz, s.by]); if (rev) pts.reverse();
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const total = cum[cum.length - 1];
    const at = d => {let i = 0; while (i < pts.length - 2 && cum[i + 1] < d) i++; const t = Math.max(0, Math.min(1, (d - cum[i]) / ((cum[i + 1] - cum[i]) || 1))); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * t];};
    const proj = (x, z) => {let best = [1e9, 0]; for (let i = 0; i + 1 < pts.length; i++) {const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best[0]) best = [d, cum[i] + t * (cum[i + 1] - cum[i])];} return best;};
    v.setMode('drive'); const p0 = at(3), p1 = at(9); D.S.x = p0[0]; D.S.z = p0[1]; D.S.y = p0[2]; D.S.yaw = Math.atan2(p1[0] - p0[0], p1[1] - p0[1]); D.S.v = 8; D.S.on = true;
    let prog = 0, stuck = 0, why = null, fell = false;
    for (let f = 0; f < 4000; f++) {const [, s] = proj(D.S.x, D.S.z); prog = s; if (s > total - 6) break; const tg = at(s + 5), want = Math.atan2(tg[0] - D.S.x, tg[1] - D.S.z); D.S.yaw += Math.atan2(Math.sin(want - D.S.yaw), Math.cos(want - D.S.yaw)) * .6;
      D.update(1 / 30, {KeyW: D.S.v < 10}); if (D.S.v < .5) {if (++stuck > 60) {why = D.lastHit; break;}} else stuck = 0;
      if (D.S.y < at(s)[2] - 2) {fell = true; why = 'fell'; break;}}
    const W_ = C._deckWays && C._deckWays[wi], m = (W_ && W_.m) || {};
    return {wi, name: (m.nm || m.hw || '') + ' #' + (m.id || ''), rev, len: Math.round(total), prog: Math.round(prog), done: prog > total - 7 && !fell, why, at: why ? [+D.S.x.toFixed(1), +D.S.z.toFixed(1)] : null};}
  // 护栏拐进车道：桥面护栏（landmarks.js 的 BAR）中点离自己那条桥面中线比半宽近 0.5 米以上、高度差不多（同一层）的 → 列出来，并把这些桥面正反各开一遍
  async function intrude(th = .5) {const BAR = C._deckBAR || [], segs = segsAll(), by = new Map(); for (const s of segs) {if (!by.has(s.wi)) by.set(s.wi, []); by.get(s.wi).push(s);}
    const dseg = (px, pz, s) => {const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (pz - s.az) * dz) / L2)); return [Math.hypot(px - s.ax - dx * t, pz - s.az - dz * t), t];};
    const hits = [];
    for (let i = 0; i < BAR.length; i++) {const [x0, z0, y0, x1, z1, y1, wi] = BAR[i], L = by.get(wi); if (!L) continue; const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let best = null;
      for (const s of L) {const [d, t] = dseg(mx, mz, s); if (t > .02 && t < .98 && (!best || d < best[0])) best = [d, s];}
      if (best && best[1].hw - best[0] > th && Math.abs((y0 + y1) / 2 - (best[1].ay + best[1].by) / 2) < 1.2) hits.push({bar: i, wi, x: +mx.toFixed(1), z: +mz.toFixed(1), into: +(best[1].hw - best[0]).toFixed(2)});}
    const W = [...new Set(hits.map(h => h.wi))], runs = [];
    for (const wi of W) for (const rev of [false, true]) runs.push(deck(wi, rev));
    return {bars: hits.length, decks: W.length, hits, runs, stuck: runs.filter(r => r && !r.done)};}
  // 最宽的车：奔驰 G（新车模碰撞半宽 1.13 米，比原来的车宽 0.2~0.3 米，护栏拐进车道、宽车过不去的地方它最先卡）
  let prevCar = null;
  async function widest(id = 'benz_g') {const g = C.garage; if (!g || !g.model) return false; const c = g.byId(id); if (!c) return false;
    if (prevCar === null) prevCar = g.G && g.G.cur; const m = await g.model(id); D.setCarModel(m, c.st); D.setVehicle('car'); return id;}
  async function restore() {const g = C.garage; if (!g || prevCar === null) return; const c = g.byId(prevCar); if (c && !c.bike) {const m = await g.model(prevCar); D.setCarModel(m, c.st); D.setVehicle('car');} else if (c && c.bike) D.setVehicle('bike'); prevCar = null;}
  async function all() {const car = await widest(); const r = rails(80), g = await gaps(), rp = await ramps(), it = await intrude(); await restore();
    const bad = rp.filter(x => !x.done);
    return {car, rails: r.fell, gaps: g.fell, ramps: `${rp.length - bad.length}/${rp.length}`, bad: bad.map(x => `${x.name} 开到 ${x.prog}/${x.len} 米，${x.why || '?'} @ ${x.at}`), gapsAt: g.ex, railsAt: r.ex,
      intrude: {bars: it.bars, decks: it.decks, drives: it.runs.length, stuck: it.stuck.map(x => `${x.name}${x.rev ? '（反）' : ''} 开到 ${x.prog}/${x.len} 米，${x.why} @ ${x.at}`)}};}
  return {rails, gaps, ramps, deck, intrude, widest, restore, all};
})();
