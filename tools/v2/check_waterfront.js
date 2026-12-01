// 检查：全城水边地面、海堤、湖面高度对不对得上（地编 水边返修，2026-11-30）
// 用法：游戏页面开着（__v2 已加载），fetch 这个文件 eval；结果在 window.WFCHECK（Promise）
// 1) 海水露到岸上：沿海岸线（W.coast，海堤那一圈）每 2 米，往陆地一侧 1、2、4、6、8、10 米取点，地面比海面（0 米）低 = 海水从岸里露出来
// 2) 海堤顶和岸上地面：海堤顶（栏杆脚）应该比岸上 3 米处的地面高 0.3 米，差出 5 厘米以上的算对不上
//    （有 ctx._seawallPosts 就用它；v=376 前没有，按当时 landmarks.js 的算法：顶 = max(1.1, 岸线上的地面) + 0.3）
// 3) 湖面浮在岸上：data/shore.json 里每个城区湖沿岸每 8 米、往湖外 3 米取点，湖面（v=377 起 1.4 米；之前按数据 1.7 米）比这点地面高 5 厘米以上 = 水像板子浮在地上
window.WFCHECK = (async () => {
  // window.WF_RAW = true：按 v=376 前的样子算（地面直接用地形网格 grid.bin 插值、海堤顶按当时的算法、湖面 1.7 米），不用换回旧文件就能得到「改前」的数字
  const C = __v2.ctx, W = C.W, RAW = !!window.WF_RAW;
  let g = C.ground; if (RAW) {const G = W.grid, GI = new Int16Array(await (await fetch('data/' + G.bin)).arrayBuffer());
    g = (x, z) => {const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell, i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
      return (GI[k] * (1 - a) * (1 - b) + GI[k + 1] * a * (1 - b) + GI[k + G.nx] * (1 - a) * b + GI[k + G.nx + 1] * a * b) / 10;};}
  let n1 = 0, b1 = 0; const e1 = [];
  // 这点离别的岸线段比离本段还近（窄堤、防波堤对面那条岸）：本段的「陆地 d 米」已经出了这块地，停
  const CS = new Map(); for (const line of W.coast) for (let k = 0; k + 1 < line.length; k++) {const s = [...line[k], ...line[k + 1]]; for (let i = Math.floor((Math.min(s[0], s[2]) - 12) / 20); i <= Math.floor((Math.max(s[0], s[2]) + 12) / 20); i++) for (let j = Math.floor((Math.min(s[1], s[3]) - 12) / 20); j <= Math.floor((Math.max(s[1], s[3]) + 12) / 20); j++) {const kk = i + ',' + j; if (!CS.has(kk)) CS.set(kk, []); CS.get(kk).push(s);}}
  const nearestOther = (x, z, d0, ax, az, bx, bz) => {for (const s of CS.get(Math.floor(x / 20) + ',' + Math.floor(z / 20)) || []) {if (s[0] === ax && s[1] === az && s[2] === bx && s[3] === bz) continue; const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z) < d0 - .3) return true;} return false;};
  // 陆地在哪边：两边 8 米外的地面谁高；两边都是水（不到 16 米宽的小礁石）的段不算（返回 null）
  // 陆地在哪边：W.coast 海岸线方向一致，陆地在 (dz, −dx) 那一侧（OSM 海岸线；拿地形网格核过 987:20）；只查往陆地 1~10 米、离这段岸线比离别的岸线都近的点（窄堤另一边的海不算）
  const land = (ax, az, bx, bz) => {const L = Math.hypot(bx - ax, bz - az) || 1; return [(bz - az) / L, -(bx - ax) / L];};
  for (const line of W.coast) for (let k = 0; k + 1 < line.length; k++) {const [ax, az] = line[k], [bx, bz] = line[k + 1], L = Math.hypot(bx - ax, bz - az), [nx, nz] = land(ax, az, bx, bz);
    if (Math.max(g(ax, az), g(bx, bz)) > 6) continue;
    for (let s = 0; s < L; s += 2) {const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; for (const d of [1, 2, 4, 6, 8, 10]) {const px = x + nx * d, pz = z + nz * d; if (nearestOther(px, pz, d, ax, az, bx, bz)) break; n1++; const h = g(px, pz); if (h < .05) {b1++; if (e1.length < 6) e1.push([Math.round(x), Math.round(z), d, +h.toFixed(2)]);}}}}
  let n2 = 0, b2 = 0; const e2 = [];
  const posts = (!RAW && C._seawallPosts) || (() => {const p = []; for (const line of W.coast) for (let k = 0; k + 1 < line.length; k++) {const [ax, az] = line[k], [bx, bz] = line[k + 1], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L / 4));
    for (let s = 0; s < m; s++) {const x = ax + (bx - ax) * s / m, z = az + (bz - az) * s / m, y0 = Math.max(1.1, g(x, z)); if (y0 > 6) continue; p.push([x, y0 + .3, z, 0, ax, az, bx, bz]);}} return p;})();
  // 每根栏杆脚找它那段海岸线，往陆地 3 米看地面
  const segOf = []; for (const line of W.coast) for (let k = 0; k + 1 < line.length; k++) segOf.push([...line[k], ...line[k + 1]]);
  const SG = new Map(); for (const s of segOf) {const k = Math.floor((s[0] + s[2]) / 40) + ',' + Math.floor((s[1] + s[3]) / 40); if (!SG.has(k)) SG.set(k, []); SG.get(k).push(s);}
  for (const p of posts) {const [x, y, z] = p; let best = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of SG.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z); if (d < bd) {bd = d; best = s;}}
    if (!best) continue; const [nx, nz] = land(...best); n2++; const want = g(x + nx * 3, z + nz * 3) + .3; if (Math.abs(y - want) > .05) {b2++; if (e2.length < 6) e2.push([Math.round(x), Math.round(z), +(y - want).toFixed(2)]);}}
  let n3 = 0, b3 = 0; const e3 = [];
  const SH = await (await fetch('data/shore.json?t=' + Date.now())).json(), newLv = !RAW && !!C._seawallPosts;
  const pip = (rings, x, z) => {let ins = false; for (const r of rings) for (let k = 0, m = r.length - 1; k < r.length; m = k++) {const [xi, zi] = r[k], [xj, zj] = r[m]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;} return ins;};
  for (const [wl, rings] of SH.lakes) {const lv = newLv ? wl : 1.7; for (const r of rings) for (let k = 0; k < r.length; k++) {const [ax, az] = r[k], [bx, bz] = r[(k + 1) % r.length], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L;
    for (let s = 0; s < L; s += 8) {const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; let ox = x + nx * 3, oz = z + nz * 3; if (pip(rings, ox, oz)) {ox = x - nx * 3; oz = z - nz * 3;} const h = g(ox, oz); if (h < 0) continue; n3++; if (lv > h + .05) {   /* 湖外是海（湖口）：水接水，不算 */b3++; if (e3.length < 6) e3.push([Math.round(x), Math.round(z), +(lv - h).toFixed(2)]);}}}}
  return {coastSeaOnLand: {n: n1, bad: b1, ex: e1}, seawallTop: {n: n2, bad: b2, ex: e2}, lakeAboveShore: {n: n3, bad: b3, ex: e3}};
})();
