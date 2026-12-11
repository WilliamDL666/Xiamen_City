// ---------- 地图北边界外：远处的对岸和山（地编 2026-12-05，总策划：机场三面是海，飞机爬升、进近往下看不能是白地）----------
// 海本身是 main.js 的大海面（岸线贴图范围外已改成深海）。这里只加远处很简单的对岸剪影：
//   · 北岸：集美—翔安方向（2026-12-10 北扩后机场北边约 2.5 公里），前面一条平平的岸、后面起伏的山；北边那座跨海桥（world.json decks[147]）的桥头落在这条岸上
//   · 西岸：海沧方向（地图西边界外 4～5 公里）
// 顺带断头收尾：车行高架在地图北界外停在半空的端头（从 world.json decks 里找）→ 加桥墩、防撞墩、封路牌；跨海桥北头加桥台。
// 山是一张顶点色网格（雾里慢慢淡掉），不挡人不挡车。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeFarShore(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  const G = [], col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.color) {const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));} return g;};
  const hash = n => {const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v);};
  // 一条岸：path（岸线，从一头到另一头）、back（往陆地里的方向）、H（山高）
  function shore(path, back, H, seed) {
    const bl = Math.hypot(...back), bx = back[0] / bl, bz = back[1] / bl;
    const S = []; for (let i = 0; i + 1 < path.length; i++) {const a = path[i], b = path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 80); for (let k = 0; k < n; k++) S.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);} S.push(path[path.length - 1]);
    const D = [[-30, -2], [0, 1.2], [140, 2], [260, .12], [450, .5], [650, 1], [900, .7], [1200, .3], [1600, .05]];   // 往里多少米、高（小于 3 的是米；其余是山高的比例）
    const lowC = new THREE.Color('#8fa184'), midC = new THREE.Color('#7a9488'), hiC = new THREE.Color('#7f97a6'), beachC = new THREE.Color('#cdbf9c');
    const pos = [], colA = [];
    const pt = (i, j) => {const [x, z] = S[i], [d, f] = D[j], hs = H * (.45 + .55 * Math.abs(Math.sin(i * .21 + seed) * Math.cos(i * .07 + seed * 2))) * (.8 + .4 * hash(i + seed * 100)), y = j <= 2 ? f : f * hs + 2;
      const c = j <= 1 ? beachC : j === 2 ? lowC : y > hs * .6 ? hiC : midC; return [[x + bx * d, y, z + bz * d], c];};
    for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < D.length; j++) {const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      for (const k of [0, 1, 2, 0, 2, 3]) {pos.push(...q[k][0]); colA.push(q[k][1].r, q[k][1].g, q[k][1].b);}}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) {const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t);} g.computeVertexNormals();}
    G.push(g);
  }
  // 北岸（集美—翔安）：经过跨海桥北头 (5795, −11517) 的南边一点，让桥头落在岸上
  shore([[-7000, -12700], [-2500, -12250], [2000, -11850], [5800, -11460], [9500, -11150], [13500, -10450], [17500, -9300]], [0, -1], 240, 1.3);
  // 西岸（海沧）
  shore([[-8500, 4500], [-8900, 500], [-9200, -3500], [-9000, -7500], [-8300, -11800]], [-1, 0], 300, 4.1);

  // ---- 断头收尾 ----
  const box = (w, h, d, x, y, z, ry, c) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); G.push(col(g, c));};
  const BLK = [];
  // 车行高架在地图北界外停在半空的端头（2026-12-10 北扩后从数据里找：world.json decks 里车行桥面、端头在北界以北、离地 4 米以上、没有别的桥面接着）：
  //   端头下面加桥墩 + 盖梁，桥面上一排红白防撞墩 + 一根封路牌杆，挡车。原来写死的 decks[184] / decks[1] 两个端头，北扩后已经接上北边的高架了
  {const D = (ctx.W && ctx.W.decks) || [], NB = ctx.W && ctx.W.bounds ? ctx.W.bounds[1] : -7961, E = [];
    for (const d of D) E.push(d.p[0], d.p[d.p.length - 1]);
    for (const d of D) {if (d.k !== 'car' || d.p.length < 2) continue;
      for (const [e, f] of [[d.p[d.p.length - 1], d.p[d.p.length - 2]], [d.p[0], d.p[1]]]) {const y = e[2] || 0;
        if (e[1] > NB + 60 || e[1] < -11000 || y < 4 || E.some(q => q !== e && Math.hypot(q[0] - e[0], q[1] - e[1]) < 3)) continue;
        const [x, z] = e, l = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, ux = (e[0] - f[0]) / l, uz = (e[1] - f[1]) / l, ry = Math.atan2(ux, uz), w = Math.max(6, d.w || 8), nb = Math.ceil(w / 2.1), hw = nb * 2.1 / 2;
        box(w, y - .9, 2.4, x - ux * 1.5, (y - .9) / 2, z - uz * 1.5, ry, '#b9b4a8'); box(w + 2, 1.2, 3.2, x - ux * 1.5, y - .5, z - uz * 1.5, ry, '#a9a498');   // 桥墩 + 盖梁
        for (let k = 0; k < nb; k++) box(2.1, 1.1, .7, x - ux * .6 + (-uz) * (-hw + 1.05 + k * 2.1), y + .55, z - uz * .6 + ux * (-hw + 1.05 + k * 2.1), ry, k % 2 ? '#ffffff' : '#d9342b');
        box(.12, 2.2, .12, x - ux * 1.2 + (-uz) * (hw + .4), y + 1.1, z - uz * 1.2 + ux * (hw + .4), 0, '#5d6266');
        BLK.push({x: x - ux * .6, z: z - uz * .6, ux, uz, w: hw, y0: y - 1.1});}}}
  // 跨海桥北头：桥台（从岸到桥面）
  {const x = 5794.8, z = -11517.3, h = 14.55; box(16, h, 10, x, h / 2, z - 4, 0, '#b9b4a8');}
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const b of BLK) {if (y < b.y0) continue; const dx = x - b.x, dz = z - b.z, a = dx * b.ux + dz * b.uz, t = dx * -b.uz + dz * b.ux; if (Math.abs(a) < .6 && Math.abs(t) < b.w) return true;} return false;});

  // 城区北缘护岸线、机场原点（和 airport.js 的 A0 一样）、连城海堤（和 airport_road.js 的 CAUSEWAY 一样）。2026-12-10 北扩返修：
  //   北界外是海——north_merge.py 把 z −7960 以北的地形压到海底、地块里的路面树木裁掉，护岸就沿 z −7960 一条直线
  const ZEDGE = -7960, AO = [2755.9, -8812.4], CW = {a: [-149.3, 470], b: [-297.1, 902.7], hw: 24};   // 和 airport_road.js 同步（12-10 岛顺海堤往外挪 75 米）
  // ---- 护岸（12-05，总策划：城区北缘、机场岛四周那条 2 米直边）：往海里 5 米的灰色斜坡石块护岸，顶上一道矮栏，挡人挡车 ----
  const WALLS = [];   // [x0, z0, x1, z1]
  const seawall = (pts, ox, oz, gapFn) => {   // pts：沿岸折线（地面 2 米那条边），(ox, oz)：往海的方向
    for (let i = 0; i + 1 < pts.length; i++) {const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; if (gapFn && (gapFn(ax, az) || gapFn(bx, bz))) continue;
      const q = (x, z, d, y) => [x + ox * d, y, z + oz * d], A = [q(ax, az, 0, 2), q(bx, bz, 0, 2), q(bx, bz, 5, -1.2), q(ax, az, 5, -1.2)], B = [q(ax, az, -.6, 2.05), q(bx, bz, -.6, 2.05), q(bx, bz, 0, 2.05), q(ax, az, 0, 2.05)];
      for (const [Q, c] of [[A, '#8d8a83'], [B, '#b8b3a8']]) {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...Q[0], ...Q[1], ...Q[2], ...Q[0], ...Q[2], ...Q[3]], 3)); g.computeVertexNormals();
        if (g.attributes.normal.getY(0) < 0) g.setAttribute('position', new THREE.Float32BufferAttribute([...Q[0], ...Q[2], ...Q[1], ...Q[0], ...Q[3], ...Q[2]], 3)); g.computeVertexNormals(); G.push(col(g, c));}
      const l = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2 - ox * .3, mz = (az + bz) / 2 - oz * .3;
      box(.06, .06, l + .02, mx, 2.85, mz, ry, '#e8e6e0'); box(.1, .85, .1, ax - ox * .3, 2.42, az - oz * .3, 0, '#9a9a94');
      WALLS.push([ax - ox * .3, az - oz * .3, bx - ox * .3, bz - oz * .3]);}};
  // 城区北缘：z = ZEDGE（2026-12-10 北扩返修；原来是地形块北界 −6400），只在地面高过海、地形块存在的地方；连城海堤那段留口
  {const CK = ctx.city && ctx.city.CK, CH = ctx.W ? ctx.W.chunk : 256, ZE = ZEDGE, ROW = Math.floor(ZE / CH); let run = [];
    // 往外 5 米落在机场岛或连城海堤上的不做
    const O = AO, rl = Math.hypot(.766, -.643), rx = .766 / rl, rz = -.643 / rl, nx = -rz, nz = rx, onAirport = (x, z) => {const dx = x - O[0], dz = z - O[1], r = dx * rx + dz * rz, n = dx * nx + dz * nz; if (r > -640 && r < 640 && n > -120 && n < 470) return true;
      const {a, b, hw} = CW, er = b[0] - a[0], en = b[1] - a[1], t = ((r - a[0]) * er + (n - a[1]) * en) / (er * er + en * en); return t > -.05 && t < 1.05 && Math.hypot(r - a[0] - er * t, n - a[1] - en * t) < hw + 1;};
    // 地编 12-12 空气墙返修：护岸线正好压在沿海路上的那几段（附近 5 米内有东西走向的车道）不建 —— 原来栏杆和碰撞都压在路面上，
    //   沿海路开车走路被一道看不见的墙挡住（路面上栏杆被树挡着看不清）。往北穿过护岸线的路照旧挡（再往北游戏里是海），那里栏杆横在路上看得见
    const SD = await (ctx.streetData || Promise.resolve(null)).catch(() => null), ALONG = new Map();
    if (SD && SD.lanes && !/[?&]oldseawall\b/.test(location.search)) for (const l of SD.lanes) {const p = l.p;
      for (let k = 0; k < p.length; k++) {if (Math.abs(p[k][1] - ZE) > 6) continue; const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1;
        if (Math.abs(dz) / d < .6) {const key = Math.floor(p[k][0] / 8); ALONG.set(key, (ALONG.get(key) || []).concat([p[k]]));}}}
    const along = (x, z) => {for (let a = -1; a <= 1; a++) for (const q of ALONG.get(Math.floor(x / 8) + a) || []) if (Math.hypot(q[0] - x, q[1] - z) < 5) return true; return false;};
    let nAlong = 0;
    // 往北穿过护岸线、到地图边界断头的路：照旧挡，路口加一排红白水马，看得出路到头了（不是空气墙）
    if (SD && SD.lanes && !/[?&]oldseawall\b/.test(location.search)) {const ends = [];
      for (const l of SD.lanes) {const p = l.p; for (const k of [0, p.length - 1]) {const q = p[k], r = p[k === 0 ? Math.min(1, p.length - 1) : Math.max(0, p.length - 2)];
        if (Math.abs(q[1] - ZE) > 3) continue; const dx = q[0] - r[0], dz = q[1] - r[1], d = Math.hypot(dx, dz) || 1; if (Math.abs(dz) / d < .6) continue;
        if (ctx.ground(q[0], ZE + 3) <= 1 || ends.some(e => Math.abs(e - q[0]) < 7)) continue; ends.push(q[0]);}}
      for (const x0 of ends) for (let i = -2; i <= 2; i++) {const x = x0 + i * 1.25, y = ctx.ground(x, ZE + 2.2); box(1.15, .8, .5, x, y + .4, ZE + 2.2, 0, i % 2 ? '#f2f2ee' : '#d8352a');}
      ctx._seawallEnds = ends.length;}
    const flush = () => {if (run.length > 1) seawall(run, 0, -1, (x, z) => onAirport(x, ZE - 5) || (along(x, z) && ++nAlong)); run = [];};
    for (let x = -4096; x <= 10752; x += 6) {const land = ctx.ground(x, ZE + 5) > 1 && (!CK || CK.get(Math.floor(x / CH) + ',' + ROW)); if (land) run.push([x, ZE]); else flush();} flush();}
  // 机场岛四周 + 连城海堤两边（照 airport.js 的机场坐标系；北缘护岸线以南的那段在城里，不做）
  {const O = AO, rl = Math.hypot(.766, -.643), rx = .766 / rl, rz = -.643 / rl, nx = -rz, nz = rx, P = (r, n) => [O[0] + rx * r + nx * n, O[1] + rz * r + nz * n];
    const line = (r0, n0, r1, n1, sr, sn, step = 4) => {const L = Math.hypot(r1 - r0, n1 - n0), k = Math.max(1, Math.round(L / step)), pts = []; for (let i = 0; i <= k; i++) pts.push(P(r0 + (r1 - r0) * i / k, n0 + (n1 - n0) * i / k));
      const ox = rx * sr + nx * sn, oz = rz * sr + nz * sn; seawall(pts.filter(([x, z]) => z < ZEDGE - 2), ox, oz);};
    line(-640, -120, 640, -120, 0, -1); line(640, -120, 640, 470, 1, 0); {const {a, b, hw} = CW, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ur = (b[0] - a[0]) / l, un = (b[1] - a[1]) / l, pr = un, pn = -ur;   // (pr, pn)：海堤东侧
      const side = k => {const r0 = a[0] + k * pr * hw, n0 = a[1] + k * pn * hw, t = (470 - n0) / un; return [r0 + ur * t, 470, b[0] + k * pr * hw, b[1] + k * pn * hw];};   // 两侧边从岛南边 n = 470 起
      const E = side(1), Wd = side(-1); line(640, 470, E[0], 470, 0, 1); line(Wd[0], 470, -640, 470, 0, 1); line(...E, pr, pn); line(...Wd, -pr, -pn);} line(-640, 470, -640, -120, -1, 0);
  }
  const segD = (x, z, w) => {const dx = w[2] - w[0], dz = w[3] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(w[0] + dx * t - x, w[1] + dz * t - z);};
  const WG = new Map(); for (const w of WALLS) {const k = Math.floor((w[0] + w[2]) / 2 / 64) + ',' + Math.floor((w[1] + w[3]) / 2 / 64); if (!WG.has(k)) WG.set(k, []); WG.get(k).push(w);}
  ctx.blockers.push((x, z, y) => {if (y > 5 || z > ZEDGE + 100) return false; const i = Math.floor(x / 64), j = Math.floor(z / 64); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const w of WG.get((i + a) + ',' + (j + b)) || []) if (segD(x, z, w) < .4) return true; return false;});

  const m = new THREE.MeshLambertMaterial({vertexColors: true}); m.userData.noToy = true;
  const me = new THREE.Mesh(mergeGeometries(G.map(g => col(g))), m); me.name = 'farshore'; me.receiveShadow = false; me.castShadow = false; me.frustumCulled = false; scene.add(me);
  console.log(`远处对岸：北岸、西岸、断头收尾 2 处、护岸 ${WALLS.length} 段（压在沿海路上让开 ${typeof nAlong === 'number' ? nAlong : 0} 处）`);
  return me;
}
