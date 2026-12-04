// ---------- 家里摆家具的地面格子（地编 2026-12-05，总策划第三期第 2 节「家居」：ctx.homeGrid[homeId]）----------
// 三处住处：帝景苑大平层（一楼）、康莱德海景套房（45F）、沙坡尾民宿（没有室内，门口一块 8 × 6 米的院子）。
// 1 格 = 1 米，格子顺着房子自己的方向排。每格：0 能摆；1 不能摆（墙外、已有家具、障碍、马路边）；2 要留空（门口、灶台冰箱前面、门口到它们的通道）。
// 判断「已有家具 / 墙」用游戏自己的挡人规则（ctx.blocked + 各住处登记的室内范围 ctx.homeFrames），所以以后屋里加东西，格子重算就跟着变。
// 对外：ctx.homeGrid[id] = {id, n, y, w, h, size, cells（w × h，按行）, origin, ax, az, yaw, at(c, r), cell(x, z), get(c, r), can(c, r, sw, sh), refresh()}
//   家具尺寸照 shop_items.json 的 size [宽, 深]（格数）；转 90° 时宽深对调。?homegrid 显示格子（绿能摆、红不能、黄留空）。

export async function makeHomeGrid(ctx) {
  const {THREE, scene} = ctx;
  for (let n = 0; n < 300 && !(ctx.homeFrames && ctx.homeFrames.dijing && ctx.homeFrames.conrad && ctx.homeKitchens && ctx.homeKitchens.bnb); n++) await new Promise(r => setTimeout(r, 500));
  const HF = ctx.homeFrames || {}, HK = ctx.homeKitchens || {};
  const sd = await (ctx.streetData || fetch('data/street.json').then(r => r.json())).catch(() => null);
  const lanesNear = (x, z, r) => {if (!sd) return false; for (const ln of sd.lanes) for (const q of ln.p) if (Math.abs(q[0] - x) < r && Math.abs(q[1] - z) < r && Math.hypot(q[0] - x, q[1] - z) < r) return true; return false;};
  const OUT = {};

  // F: {L2W, W2L, y, inside(lx, lz), box: [x0, x1, z0, z1], door: [lx, lz]}；keep：要留空的点（世界坐标）
  function build(id, n, F, keep, extraBlock) {
    const [x0, x1, z0, z1] = F.box, w = Math.ceil(x1 - x0), h = Math.ceil(z1 - z0);
    const o = F.L2W(x0, z0), ex = F.L2W(x0 + 1, z0), ez = F.L2W(x0, z0 + 1), ax = [ex[0] - o[0], ex[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]];
    const G = {id, n, y: F.y, w, h, size: 1, cells: new Array(w * h).fill(1), origin: {x: o[0], z: o[1]}, ax, az, yaw: Math.atan2(az[0], az[1])};
    G.at = (c, r) => {const [x, z] = F.L2W(x0 + c + .5, z0 + r + .5); return {x, z, y: F.y};};
    G.cell = (x, z) => {const [lx, lz] = F.W2L(x, z); return {c: Math.floor(lx - x0), r: Math.floor(lz - z0)};};
    G.get = (c, r) => c < 0 || r < 0 || c >= w || r >= h ? 1 : G.cells[r * w + c];
    G.can = (c, r, sw = 1, sh = 1) => {for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (G.get(c + i, r + j) !== 0) return false; return true;};
    G.refresh = () => {
      for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
        const lx = x0 + c + .5, lz = z0 + r + .5; let v = 0;
        for (const [dx, dz] of [[0, 0], [-.42, -.42], [.42, -.42], [-.42, .42], [.42, .42]]) {
          if (!F.inside(lx + dx, lz + dz)) {v = 1; break;}
          const [x, z] = F.L2W(lx + dx, lz + dz); if ((ctx.blocked && ctx.blocked(x, z, F.y + .05)) || (extraBlock && extraBlock(x, z))) {v = 1; break;}}
        G.cells[r * w + c] = v;}
      // 留空：门口 1.5 米、每个互动点那格和四周一格，再从门口找一条到它们的路（只走能摆 / 留空的格）
      const mark = (c, r) => {if (c >= 0 && r >= 0 && c < w && r < h && G.cells[r * w + c] === 0) G.cells[r * w + c] = 2;};
      const dc = F.door ? {c: Math.floor(F.door[0] - x0), r: Math.floor(F.door[1] - z0)} : null;
      if (dc) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) mark(dc.c + i, dc.r + j);
      const goals = keep.map(p => G.cell(p.x, p.z));
      // 人站的那格（门口、灶台冰箱前）只看格子中心：中心能站就算留空（四角可能碰到台面边）
      const force = (c, r) => {if (c < 0 || r < 0 || c >= w || r >= h) return; const lx = x0 + c + .5, lz = z0 + r + .5, [x, z] = F.L2W(lx, lz); if (F.inside(lx, lz) && !(ctx.blocked && ctx.blocked(x, z, F.y + .05))) G.cells[r * w + c] = 2;};
      if (dc) force(dc.c, dc.r); for (const g of goals) force(g.c, g.r);
      for (const g of goals) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) mark(g.c + i, g.r + j);
      if (dc) for (const g of goals) {const prev = new Map(), Q = [[dc.c, dc.r]], key = (c, r) => r * w + c; prev.set(key(dc.c, dc.r), -1);
        while (Q.length) {const [c, r] = Q.shift(); if (c === g.c && r === g.r) break; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {const nc = c + dx, nr = r + dz; if (nc < 0 || nr < 0 || nc >= w || nr >= h) continue; const k = key(nc, nr); if (prev.has(k) || G.cells[k] === 1) continue; prev.set(k, key(c, r)); Q.push([nc, nr]);}}
        let k = prev.has(key(g.c, g.r)) ? key(g.c, g.r) : -1; while (k >= 0) {if (G.cells[k] === 0) G.cells[k] = 2; k = prev.get(k);}}
      G.free = G.cells.filter(v => v === 0).length; return G;};
    G.refresh();
    OUT[id] = G; return G;
  }
  const kp = h => h ? [h.stove, h.fridge].filter(Boolean) : [];
  if (HF.dijing) build('dijing', '帝景苑大平层（一楼）', HF.dijing, kp(HK.dijing));
  if (HF.conrad) build('conrad', '康莱德海景套房', HF.conrad, kp(HK.conrad));
  // 民宿：门口往外的院子，8 米（沿墙）× 6 米（往外）；离车道 4 米内不能摆
  {const BNB = {x: -692.7, z: 261.3, nx: -.878, nz: -.479}, ux = -BNB.nz, uz = BNB.nx;          // u 沿墙
    const F = {y: ctx.ground(BNB.x + BNB.nx * 3, BNB.z + BNB.nz * 3), box: [-4, 4, .3, 6.3], door: [0, .6],
      L2W: (a, d) => [BNB.x + ux * a + BNB.nx * d, BNB.z + uz * a + BNB.nz * d], W2L: (x, z) => {const dx = x - BNB.x, dz = z - BNB.z; return [dx * ux + dz * uz, dx * BNB.nx + dz * BNB.nz];}, inside: () => true};
    build('bnb', '沙坡尾民宿 · 门口小院', F, [], (x, z) => lanesNear(x, z, 4) || Math.abs(ctx.ground(x, z) - F.y) > .3);}

  // 调试显示：?homegrid
  if (/homegrid/.test(location.search)) for (const G of Object.values(OUT)) {const pos = [], colA = [], C = [new THREE.Color('#3fb950'), new THREE.Color('#e5534b'), new THREE.Color('#f0c419')];
    for (let r = 0; r < G.h; r++) for (let c = 0; c < G.w; c++) {const v = G.cells[r * G.w + c], q = (i, j) => {const x = G.origin.x + G.ax[0] * (c + i) + G.az[0] * (r + j), z = G.origin.z + G.ax[1] * (c + i) + G.az[1] * (r + j); return [x, G.y + .08, z];};
      const a = q(.06, .06), b = q(.94, .06), d = q(.94, .94), e = q(.06, .94); pos.push(...a, ...b, ...d, ...a, ...d, ...e); for (let k = 0; k < 6; k++) colA.push(C[v].r, C[v].g, C[v].b);}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3));
    const m = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'homegrid_' + G.id; me.renderOrder = 5; scene.add(me);}
  ctx.homeGrid = Object.assign(ctx.homeGrid || {}, OUT);
  console.log('摆家具格子：' + Object.values(OUT).map(G => `${G.n} ${G.w}×${G.h}，能摆 ${G.free} 格`).join('；'));
  return ctx.homeGrid;
}
