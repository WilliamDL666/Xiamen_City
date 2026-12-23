// ---------- 中华城：外壳和室内接起来（地编 12-23）----------
// tripo_lm.js 摆好外壳（tripo:zhonghua，tools/v2/mall_zhonghua_shell.py）以后调 mountZhonghua(ctx, lod)。这里管四件事：
//   1. 调 mall_core.js 的 mountMall 搭室内（250 米内搭、400 米外拆）
//   2. 室内显示时，把外壳里那套「看个样子」的内院（材质名 zy_*：楼板、回廊、平面店面、红砖）和假玻璃门藏掉；室内没显示时再放回来
//   3. 五个外门：每个门四扇玻璃，中间两扇是自动门，人走近 4.5 米就往两边滑开；外侧两扇固定、挡人
//   4. 门口和内院的摆件（mall_zhonghua_front.js）；院子里的在室内栅格里标成挡人（室内显示时不认外壳的碰撞）
// 坐标：室内本地 (x, z)，和 v2/mall_zhonghua.js 一样；原点是占地中心 fp.c（外壳 lod 的位置是外框中心，差 0.1 米，所以不用它的 x、z）
const C0 = [-1195.6, -1310.3];
// 内院和门口的摆件（喷泉、树、灯、花盆、长椅）在 mall_zhonghua_front.js，挡人的清单 YARD_FURN 也从那里来
const DOOR_H = 3.68, DOOR_TOP = 4.6, OUT = .24;   // 门扇高、上亮子顶（和外壳一样）、门扇在店面线外多少

export async function mountZhonghua(ctx, lod) {
  const T = ctx.THREE, [{mountMall}, {DEF}, {zhonghuaFront, YARD_FURN: FURN}] = await Promise.all([import('./mall_core.js?v=1012'), import('./mall_zhonghua.js?v=1012'), import('./mall_zhonghua_front.js?v=1012')]);
  let front = null; try {front = zhonghuaFront(ctx, lod.position.y);} catch (e) {console.error('中华城门前', e);}
  const face = DEF.frame.face, cf = Math.cos(face), sf = Math.sin(face), Y0 = lod.position.y;
  const toW = (x, z) => [C0[0] + x * cf + z * sf, C0[1] - x * sf + z * cf];
  // 圆形拼花贴着地（y 0.05），mall_core 会把外壳占地里的底面三角形删掉：先给它打上「删过了」的记号
  const yard = [], doors = []; let doorMat = null;
  lod.traverse(o => {if (!o.isMesh) return; const nm = ([].concat(o.material)[0].name || '').replace(/\.\d+$/, '');
    if (nm === 'zh_yard') o.geometry.userData.m4Cut = true;
    if (/^zy_/.test(nm)) yard.push(o);
    if (nm === 'zh_door') {doors.push(o); doorMat = doorMat || o.material;}});
  const M = await mountMall(ctx, 'zhonghua', {x: C0[0], z: C0[1], face, y: Y0, shell: lod}) || ctx.malls4?.zhonghua;
  if (!M) return null;

  // ---- 自动玻璃门 ----
  const G = new T.Group(); G.name = 'zhonghua:doors'; G.position.set(C0[0], Y0, C0[1]); G.rotation.y = face; G.visible = false; ctx.scene.add(G);
  // 一扇门：正反两面，贴图取玻璃门那张的下面 DOOR_H 一段（上亮子取上面一段）
  const leaf = (w, h, v0, v1) => {const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (v0 + uv.getY(i) * (v1 - v0)));
    const b = g.clone().rotateY(Math.PI), n = g.attributes.position.count, ix = [...g.index.array, ...[...b.index.array].map(i => i + n)], q = new T.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) {const a = g.attributes[k], c = b.attributes[k], arr = new Float32Array(a.array.length * 2); arr.set(a.array); arr.set(c.array, a.array.length); q.setAttribute(k, new T.BufferAttribute(arr, a.itemSize));}
    q.setIndex(ix); g.dispose(); b.dispose(); return q;};
  const D = [];
  if (doorMat) for (const d of DEF.doors) {const [a, b] = d.seg, w = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / w, tz = (b[1] - a[1]) / w, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    // 朝外的法线：离占地中间远的那边（南区两个门离内院中心远的那边）
    const ref = mx > 40 ? [70, 7] : [-40, -8]; let nx = -tz, nz = tx; if ((mx - ref[0]) * nx + (mz - ref[1]) * nz < 0) {nx = -nx; nz = -nz;}
    const lw = w / 4, g1 = leaf(lw - .02, DOOR_H, 0, DOOR_H / DOOR_TOP), g2 = leaf(lw, DOOR_TOP - DOOR_H, DOOR_H / DOOR_TOP, 1), ry = Math.atan2(nx, nz), E = {x: mx, z: mz, tx, tz, nx, nz, lw, open: 0, slide: []};
    for (let i = 0; i < 4; i++) {const u = (i - 1.5) * lw, mid = i === 1 || i === 2, o = OUT + (mid ? -.07 : 0);
      const m = new T.Mesh(g1, doorMat); m.position.set(mx + tx * u + nx * o, DOOR_H / 2, mz + tz * u + nz * o); m.rotation.y = ry; G.add(m); if (mid) E.slide.push({m, s: i === 1 ? -1 : 1, x: m.position.x, z: m.position.z});
      const t = new T.Mesh(g2, doorMat); t.position.set(mx + tx * u + nx * OUT, (DOOR_H + DOOR_TOP) / 2, mz + tz * u + nz * OUT); t.rotation.y = ry; G.add(t);}
    D.push(E);}
  const dt0 = d => {const p = ctx.__P || ctx.camera.position, dx = p.x - C0[0], dz = p.z - C0[1], lx = dx * cf - dz * sf, lz = dx * sf + dz * cf, near = Math.abs(p.y - Y0) < 3;
    for (const E of D) {const want = near && Math.hypot(lx - E.x, lz - E.z) < 4.5 ? 1 : 0; if (E.open === want) continue; const s = Math.min(.1, d || .016) / .7; E.open = want ? Math.min(1, E.open + s) : Math.max(0, E.open - s);
      const k = E.open * E.open * (3 - 2 * E.open) * (E.lw - .06); for (const q of E.slide) {q.m.position.x = q.x + E.tx * q.s * k; q.m.position.z = q.z + E.tz * q.s * k;}}};

  // ---- 挡人：喷泉、花坛、长椅、树池，还有五个门外侧两扇固定玻璃（写进室内栅格，路人也绕着走）----
  const mark = R => {const a = R.lv[1], r = .25, seg = (x, z, p, q) => {const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] + t * dx - x, p[1] + t * dz - z);};
    const area = (x0, x1, z0, z1, f) => {for (let j = Math.floor((z0 - R.z0) / .25); j <= (z1 - R.z0) / .25; j++) for (let i = Math.floor((x0 - R.x0) / .25); i <= (x1 - R.x0) / .25; i++) if (i >= 0 && j >= 0 && i < R.W && j < R.H && f(R.x0 + (i + .5) * .25, R.z0 + (j + .5) * .25)) a[j * R.W + i] |= 2;};
    for (const f of FURN) {if (f[0] === 'round') {const [, x, z, q] = f, k = q + r; area(x - k, x + k, z - k, z + k, (u, v) => Math.hypot(u - x, v - z) < k);}
      else {const P = f.slice(1), xs = P.map(p => p[0]), zs = P.map(p => p[1]); area(Math.min(...xs) - r, Math.max(...xs) + r, Math.min(...zs) - r, Math.max(...zs) + r, (u, v) => {let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c || P.some((p, i) => seg(u, v, p, P[(i + 1) % P.length]) < r);});}}
    for (const E of D) for (const s of [-1, 1]) {const p = [E.x + E.tx * s * E.lw * 1.05 + E.nx * OUT, E.z + E.tz * s * E.lw * 1.05 + E.nz * OUT], q = [p[0] + E.tx * s * E.lw * .95, p[1] + E.tz * s * E.lw * .95];
      area(Math.min(p[0], q[0]) - r, Math.max(p[0], q[0]) + r, Math.min(p[1], q[1]) - r, Math.max(p[1], q[1]) + r, (u, v) => seg(u, v, p, q) < .2);}};

  let was = null, done = null;
  (ctx.onFrame = ctx.onFrame || []).push(d => {const on = M.state === 'built' && !!M.built && M.built.root.visible;
    if (M.state === 'built' && M.L.raster && done !== M.L.raster) {done = M.L.raster; mark(done);}
    if (on !== was) {was = on; for (const o of yard) o.visible = !on; for (const o of doors) o.visible = !on || !D.length; G.visible = on;}
    if (on) dt0(d);});
  return {M, doors: D, group: G, front, yard};
}
