// 用法：游戏页面开着，fetch 这个文件 eval，然后 WT.run()（生图建模 2026-12-01）
// 地铁口走通测试：照 main.js walkUpdate 的规则（blocked + 身体四周 0.28 米 + floorAt + 一步最多掉 2.5 米），每个口沿中线从门外 5 米走到楼梯底，再走回门外
window.WT = (() => {
  const V = __v2, C = V.ctx, G = V.ground;
  const inHole = (x, z) => {for (const h of C.groundHoles || []) {const dx = x - h.x, dz = z - h.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const a = dx * h.c - dz * h.s, b = dx * h.s + dz * h.c; if (Math.abs(a) < h.hw && Math.abs(b) < h.hl) return true;} return false;};
  const floorAt = (x, z, yNow) => {let best = -1e9; for (const s of C.surfaces) {const h = s(x, z, yNow); if (h !== null && h !== undefined && h <= yNow + .7 && h > best) best = h;} const g = G(x, z); if (g > .45 && g <= yNow + .7 && g > best && !inHole(x, z)) best = g; return best;};
  const who = (x, z, y, noObs) => {   // 谁挡的
    const r = [];
    (C.blockers || []).forEach((f, i) => {try {if (f(x, z, y)) r.push('blocker#' + i + ':' + f.toString().slice(0, 60).replace(/\s+/g, ' '));} catch (e) {}});
    if (!noObs && C.obsIn && C.obsIn(x - 1, z - 1, x + 1, z + 1, (ox, oz, rr, h) => {if ((ox - x) ** 2 + (oz - z) ** 2 >= (rr + .22) ** 2) return false; const gb = G(ox, oz); const hit = y > gb - 1.5 && y < gb + Math.min(h ?? 6, 3.5); if (hit) r.push('obs@' + ox.toFixed(1) + ',' + oz.toFixed(1) + ' r' + rr.toFixed(2)); return false;})) {}
    if (C.blockedB(x, z, y) && !r.length) r.push('building/CB');
    return r;
  };
  function tryMove(P, nx, nz) {
    if (C.blocked(nx, nz, P.y) && !C.blocked(P.x, P.z, P.y)) return {ok: false, why: 'blocked', at: [nx, nz], who: who(nx, nz, P.y)};
    for (const [ox, oz] of [[.28, 0], [-.28, 0], [0, .28], [0, -.28]]) if (C.blockedB(nx + ox, nz + oz, P.y) && !C.blockedB(P.x + ox, P.z + oz, P.y)) return {ok: false, why: 'body', at: [nx + ox, nz + oz], who: who(nx + ox, nz + oz, P.y, true)};
    const f = floorAt(nx, nz, P.y);
    if (f < -1e8) return {ok: false, why: 'nofloor', at: [nx, nz]};
    if (f < P.y - 2.5) return {ok: false, why: 'drop', at: [nx, nz], f};
    P.x = nx; P.z = nz; P.y = f; return {ok: true};
  }
  function walk(P, tx, tz, maxSteps = 3000) {P.dodge = 0;   // 朝目标走（每步 2.2/30 米，和走路速度一样；失败时照游戏先试 x、再试 z 滑动）
    const st = .0733; let last = null;
    for (let k = 0; k < maxSteps; k++) {const dx = tx - P.x, dz = tz - P.z, L = Math.hypot(dx, dz); if (L < .15) return {ok: true};
      const sx = dx / L * Math.min(st, L), sz = dz / L * Math.min(st, L);
      const r = tryMove(P, P.x + sx, P.z + sz); if (r.ok) continue;
      last = r; const ox = P.x, oz = P.z; if (!tryMove(P, P.x + sx, P.z).ok) tryMove(P, P.x, P.z + sz);
      if (Math.hypot(P.x - ox, P.z - oz) < 1e-4) {   // 卡住：像真人一样往左 / 右横挪 0.9 米绕一下（最多 3 次）
        P.dodge = (P.dodge || 0) + 1; if (P.dodge > 3) return {ok: false, stuck: r};
        const nx = -dz / L, nz = dx / L; let moved = false;
        for (const sgn of [1, -1]) {const s0 = {x: P.x, z: P.z, y: P.y}; let okAll = true; for (let j = 0; j < 12 && okAll; j++) okAll = tryMove(P, P.x + nx * sgn * .075, P.z + nz * sgn * .075).ok; if (okAll) {moved = true; break;} P.x = s0.x; P.z = s0.z; P.y = s0.y;}
        if (!moved) return {ok: false, stuck: r};}}
    return {ok: false, stuck: last || {why: 'timeout'}};
  }
  function run() {
    const out = [];
    for (const st of C.metro.stations) for (const E of st.ENTS) for (const off of [-1.5, 0, 1.5]) {   // 中线和左右各偏 1.5 米三条线
      const dx = Math.sin(E.yaw), dz = Math.cos(E.yaw), gy = E.gy ?? st.G;
      const loc = (x, z) => {const rx = x - E.x, rz = z - E.z; return [+(rx * dx + rz * dz).toFixed(2), +(rx * dz - rz * dx).toFixed(2)];};   // [沿楼梯往里, 横向]
      const ox = dz * off, oz = -dx * off;
      const P = {x: E.x - dx * 5 + ox, z: E.z - dz * 5 + oz, y: 0}; P.y = floorAt(P.x, P.z, gy + 1.5); if (P.y < -1e8) P.y = gy;
      const bot = [E.x + dx * 13.8 + ox, E.z + dz * 13.8 + oz], botC = [E.x + dx * 13.8, E.z + dz * 13.8], door = st.L2W(E.tu, E.tv), hall = E.hallI >= 0 ? door : st.L2W(E.tu - Math.sign(E.tu) * 2.5, E.tv), hall2 = E.hallI >= 0 ? door : st.L2W(E.tu - Math.sign(E.tu) * 3, E.tv * .6);   // 楼梯底中线 → 通道接站厅的门洞 → 站厅里 3 米（顺着地编的通道走）   // 楼梯底（14 米长）→ 站厅 / 换乘厅接口
      let down = walk(P, bot[0], bot[1]); const yb = P.y; for (const q of [botC, door]) if (down.ok) down = walk(P, q[0], q[1]); if (down.ok) {const s0 = {...P}; const a = walk(P, hall[0], hall[1]); if (!a.ok) {Object.assign(P, s0); down = walk(P, hall2[0], hall2[1]);}}   // 进门后先直走 2.5 米，挡着就往站厅中间拐（像真人绕开售票机）
      const res = {k: st.name + E.ref + (off ? (off > 0 ? ' 右' : ' 左') : ' 中'), down: down.ok ? 'ok' : (down.stuck.why + ' @' + JSON.stringify(loc(...down.stuck.at || [P.x, P.z])) + ' ' + (down.stuck.who || []).join('|')), yBottom: +(yb - st.G).toFixed(2)};
      if (down.ok) {let up = {ok: true}; for (const q of [door, botC, bot, [E.x - dx * 5 + ox, E.z - dz * 5 + oz]]) if (up.ok) up = walk(P, q[0], q[1]); res.up = up.ok ? 'ok' : (up.stuck.why + ' @' + JSON.stringify(loc(...up.stuck.at || [P.x, P.z])) + ' ' + (up.stuck.who || []).join('|'));}
      out.push(res);
    }
    return out;
  }
  // 地编 2026-12-02：站厅 ↔ 站台。每站两组（u = −8 → −20.6、8 → 20.6），楼梯（v = −1.2）、扶梯（v = +1.2）两条线：
  //   付费区站厅（楼梯顶外 3 米）→ 楼梯顶 → 楼梯底外 2 米（站台）→ 原路回到站厅；到站台时看脚下高度是不是站台面
  function runPlat() {
    const out = [];
    for (const st of C.metro.stations) for (const [topU, botU] of [[-8, -20.6], [8, 20.6]]) for (const [lane, v] of [['楼梯', -1.2], ['扶梯', 1.2]]) {
      const dir = Math.sign(botU - topU), at = (u, vv = v) => st.L2W(u, vv);
      const [sx, sz] = at(topU - dir * 3), P = {x: sx, z: sz, y: st.G - 7};
      let r = {ok: true}; for (const q of [at(topU - dir * .3), at(topU + dir * 1), at(botU + dir * 2)]) if (r.ok) r = walk(P, q[0], q[1]);
      const yPlat = +(P.y - st.G).toFixed(2), down = r.ok && Math.abs(yPlat - (-14)) < .3;   // 站台面 HP = −14、站厅 HC = −7（相对站中心地面 G，metro.js）
      const res = {k: st.name + ' ' + (topU < 0 ? '西' : '东') + lane, down: down ? 'ok' : r.ok ? '没到站台面 y=' + yPlat : r.stuck.why + ' ' + (r.stuck.who || []).join('|'), yPlat};
      if (down) {let u = {ok: true}; for (const q of [at(botU), at(topU + dir * 1), at(topU - dir * .3), [sx, sz]]) if (u.ok) u = walk(P, q[0], q[1]); res.up = u.ok && Math.abs(P.y - st.G - (-7)) < .3 ? 'ok' : (u.ok ? '没回到站厅 y=' + (P.y - st.G).toFixed(2) : u.stuck.why + ' ' + (u.stuck.who || []).join('|'));}
      out.push(res);
    }
    return out;
  }
  return {run, runPlat, floorAt, who};
})();
