// ---------- 厦门体育中心（思明区体育路，地编 2026-12-04，总策划：体育运动「新建厦门体育中心」）----------
// 依据：ESRI 卫星图（z17 / z18）+ OSM（体育场 way 165644302、场内足球场 160424907、室外篮球场 12 块、网球场 160425282 / 160425283、网球馆 404672658、
//   东侧白色大楼 1347536889、东南粉红屋顶长楼 539711827）。外包任务书 27 的实景资料还没到，下面几条是按卫星图判读的，到了再核对：
//   · 体育场：外圈近乎正圆（半径约 110 米，外圈是一圈米色铺地），里面 8 道红色跑道 + 天然草足球场；看台两侧宽、两头窄，
//     西、东两侧看台上方各一片白色膜结构顶棚（锯齿状尖顶）；照明灯塔按常见做法放在四个斜角（卫星图看不清，待核实）
//   · 东侧白色大楼（长约 180 米）当「体育馆」：南半边是比赛馆（室内木地板篮球场 + 两侧看台），北半边训练馆、中间连廊只做外壳
//   · 东南那栋狭长的粉红屋顶楼（约 107 × 48 米）当「游泳馆」：形状正好放下 50 米池 + 跳水池（跳台 3 / 5 / 7.5 / 10 米、1 米 / 3 米跳板）
//     ——这两栋哪个是哪个没有实景依据，资料到了如果反了就对调
//   · 体育场南面一排室外篮球场（绿场地红边）、西面网球场（蓝色），都用铁丝网围着；西边体育场外的铺地广场当「广场舞」场地
// 对玩法设计：ctx.sports 里登记 tracks（tyzx 跑道）、pitches（体育场足球场）、hoops（篮筐：馆内 2 个 + 室外每块 2 个）、pool（50 米池泳道）、dance（广场舞）
// 人：广场舞阿姨 19:00–21:00；踢毽子的早上、傍晚；体育场外圈早晚有人跑步
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=689';
import {loadProp, placeProp} from './sportprops.js?v=689';

const C0 = [1380.6, -5082.7], U = [.2831, .9591];                // 体育场中心、长轴（朝南略偏东）
const STAD = [[1275.1, -5052.9], [1270.9, -5079.1], [1273.1, -5107.5], [1283.9, -5138.0], [1311.6, -5170.4], [1339.9, -5187.5], [1371.0, -5193.8], [1394.3, -5191.1], [1414.7, -5182.9], [1449.1, -5166.4], [1470.8, -5146.5], [1484.5, -5119.7], [1484.3, -5080.9], [1476.0, -5050.4], [1458.3, -5016.7], [1439.0, -4990.9], [1415.4, -4976.0], [1391.0, -4970.9], [1366.0, -4972.3], [1337.4, -4978.3], [1309.5, -4991.4], [1290.1, -5007.3], [1279.4, -5023.9], [1275.1, -5052.9]];
const BASKET = [[1301.3, -4925.2, 1319.9, -4930.9, 1309.8, -4964.1, 1291.4, -4959.2], [1291.4, -4959.2, 1272.4, -4954.0, 1283.0, -4919.5, 1301.3, -4925.2],
  [1415.0, -4951.9, 1433.5, -4957.5, 1444.7, -4921.3, 1426.2, -4915.6], [1396.5, -4946.3, 1415.0, -4951.9, 1426.2, -4915.6, 1407.7, -4910.0], [1359.5, -4935.1, 1378.0, -4940.7, 1389.2, -4904.4, 1370.7, -4898.8],
  [1378.0, -4940.7, 1396.5, -4946.3, 1407.7, -4910.0, 1389.2, -4904.4], [1341.0, -4929.5, 1359.5, -4935.1, 1370.7, -4898.8, 1352.1, -4893.2], [1470.5, -4968.7, 1489.0, -4974.3, 1500.2, -4938.1, 1481.7, -4932.5],
  [1322.5, -4923.9, 1341.0, -4929.5, 1352.1, -4893.2, 1333.6, -4887.6], [1452.0, -4963.1, 1470.5, -4968.7, 1481.7, -4932.5, 1463.2, -4926.9], [1304.0, -4918.3, 1322.5, -4923.9, 1333.6, -4887.6, 1315.1, -4882.0],
  [1433.5, -4957.5, 1452.0, -4963.1, 1463.2, -4926.9, 1444.7, -4921.3]];
const TENNIS = [[[1185.4, -5125.6], [1173.4, -5164.0], [1225.9, -5180.3], [1238.0, -5141.8]], [[1224.7, -5189.5], [1259.9, -5200.0], [1269.5, -5165.8], [1234.6, -5155.4]], [[1180.3, -5116.2], [1192.0, -5072.9], [1235.1, -5084.4], [1223.4, -5127.7]]];
const LS = 84.39, RIN = 36.5, LW = 1.22, NL = 8, ROUT = RIN + NL * LW;

export async function makeSportsCenter(ctx) {
  const {THREE} = ctx, PI = Math.PI;
  const ux = U[0], uz = U[1], vx = -uz, vz = ux;                           // u 沿长轴朝南，v 朝西
  const P = (a, b) => [C0[0] + ux * a + vx * b, C0[1] + uz * a + vz * b];
  const AB = (x, z) => {const dx = x - C0[0], dz = z - C0[1]; return [dx * ux + dz * uz, dx * vx + dz * vz];};
  const rOf = (a, b) => {const p = Math.abs(a) - LS / 2; return p <= 0 ? Math.abs(b) : Math.hypot(p, b);};
  const y0 = ctx.ground(C0[0], C0[1]);
  const yawOf = (dx, dz) => Math.atan2(dx, dz);
  // 一般的局部坐标系（楼、球场用）：原点 o，s 轴方向 (sx, sz)，t 轴 = s 轴顺时针转 90°（从上往下看）
  const frame = (o, sx, sz) => {const l = Math.hypot(sx, sz); sx /= l; sz /= l; const tx = -sz, tz = sx; return {o, sx, sz, tx, tz, P: (s, t) => [o[0] + sx * s + tx * t, o[1] + sz * s + tz * t], L: (x, z) => {const dx = x - o[0], dz = z - o[1]; return [dx * sx + dz * sz, dx * tx + dz * tz];}};};

  // ===== 点位（先登记，玩法设计读）=====
  const R = RIN + .3, START = 2 * LS + PI * R;                                // 起终点：东直道北头
  const FL = 105, FW = 68;
  const goalS = P(FL / 2, 0), spotS = P(FL / 2 - 11, 0);
  ctx.sports = ctx.sports || {}; ctx.sports.tracks = ctx.sports.tracks || []; ctx.sports.pitches = ctx.sports.pitches || [];
  ctx.sports.tracks.push({id: 'tyzx', n: '厦门体育中心体育场', cx: C0[0], cz: C0[1], y: y0, ax: ux, az: uz, L: LS, R, laneW: LW, lanes: NL, start: START});
  ctx.sports.pitches.push({id: 'tyzx', n: '体育中心足球场', spot: {x: spotS[0], z: spotS[1], y: y0, yaw: yawOf(ux, uz)}, goal: {x: goalS[0], z: goalS[1], y: y0, yaw: yawOf(-ux, -uz), w: 7.32, h: 2.44}});
  ctx.sports.hoops = ctx.sports.hoops || [];

  // 城市里原地的楼块（看台被当成两栋长楼、两座馆的体块）藏掉，场地上不长树
  if (ctx.city && ctx.city.hideAt) {ctx.city.hideAt(C0[0], C0[1], 112); for (const [x, z] of [[1569, -5121], [1544, -5170], [1600, -5060], [1610, -4992]]) ctx.city.hideAt(x, z, 40);}
  const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};

  // ===== 体育场看台：沿从中心出发的射线分 240 个截面；内沿 = 跑道外 2.5 米，外沿 = 椭圆（两头 103、两侧 93）=====
  const NT = 240, RS = ROUT + 2.5, OA = 103, OB = 93, DEP = .9, RISE = .45, MAXR = 40;
  const SEC = [];
  for (let k = 0; k < NT; k++) {
    const th = k / NT * PI * 2, ca = Math.cos(th), cb = Math.sin(th);
    let lo = 0, hi = 200; for (let it = 0; it < 40; it++) {const m = (lo + hi) / 2; if (rOf(ca * m, cb * m) < RS) lo = m; else hi = m;}
    const rin = lo, rout = 1 / Math.sqrt((ca / OA) ** 2 + (cb / OB) ** 2), w = rout - rin, n = Math.max(0, Math.min(MAXR, Math.floor(w / DEP)));
    const gate = Math.abs(Math.sin(th)) < .055;                                // 两头（长轴上）各一个马拉松门，宽约 10 米
    SEC.push({th, ca, cb, rin, rout, n, H: n * RISE, gate});
  }
  const secAt = th => {const u = ((th / (PI * 2)) % 1 + 1) % 1 * NT; return SEC[Math.floor(u) % NT];};
  const bowlAt = (x, z) => {const [a, b] = AB(x, z), r = Math.hypot(a, b); if (!(r >= RS - 1 && r <= 106)) return null;   // NaN（没给坐标）也返回 null
    const S = secAt(Math.atan2(b, a)); if (S.gate) return null;
    if (r < S.rin || r > S.rout) return null; const k = Math.floor((r - S.rin) / DEP); return y0 + (k < S.n ? (k + 1) * RISE : S.H);};

  // ===== 体育馆、游泳馆：楼的坐标系 =====
  // 体育馆：比赛馆沿长轴 a 15～105、b −222～−162（60 米宽）；训练馆 a −75～−25；中间连廊
  const AR = frame(P(60, -192), ux, uz);                                     // s 沿长轴（朝南），t = s 顺时针 90°（朝东）……下面统一用 AR.P(s, t)
  const ARL = 45, ARW = 30, ARH = 17;                                        // 半长、半宽、高
  // 游泳馆：a 128～176、b −141～−248 → 长边沿 b（东西向）
  const PO = frame(P(152, -194.5), vx, vz);                                  // s 沿 v（朝西），t 朝……
  const POL = 53.5, POW = 24, POH = 12.5, DECK = 1.3, WATER = 1.0;
  const inBox = (F, hl, hw, x, z, m = 0) => {const [s, t] = F.L(x, z); return Math.abs(s) < hl + m && Math.abs(t) < hw + m;};
  // 墙：线段 + 门洞，挡人
  const WALLS = [];
  const wallSeg = (F, s0, t0, s1, t1, h, doors = []) => {   // doors: [[中心沿墙距离, 宽]]
    const L = Math.hypot(s1 - s0, t1 - t0); let cuts = [[0, L]];
    for (const [c, w] of doors) cuts = cuts.flatMap(([a, b]) => c - w / 2 > a && c + w / 2 < b ? [[a, c - w / 2], [c + w / 2, b]] : [[a, b]]);
    for (const [a, b] of cuts) {const p0 = F.P(s0 + (s1 - s0) * a / L, t0 + (t1 - t0) * a / L), p1 = F.P(s0 + (s1 - s0) * b / L, t0 + (t1 - t0) * b / L); WALLS.push({p0, p1, h});}
    return cuts;};
  const segD = (x, z, p0, p1) => {const dx = p1[0] - p0[0], dz = p1[1] - p0[1], t = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p0[0] + dx * t - x, p0[1] + dz * t - z);};
  const ARDOOR = [[ARL, 8]], PODOOR = [[2 * POL - 12, 6]];   // 门洞位置按「从墙起点量的距离」：体育馆西墙正中，游泳馆南墙东头
  wallSeg(AR, -ARL, -ARW, ARL, -ARW, ARH); wallSeg(AR, -ARL, ARW, ARL, ARW, ARH, ARDOOR); wallSeg(AR, -ARL, -ARW, -ARL, ARW, ARH); wallSeg(AR, ARL, -ARW, ARL, ARW, ARH);
  const NWA = WALLS.length;
  wallSeg(PO, -POL, -POW, POL, -POW, POH, PODOOR); wallSeg(PO, -POL, POW, POL, POW, POH); wallSeg(PO, -POL, -POW, -POL, POW, POH); wallSeg(PO, POL, -POW, POL, POW, POH);
  // 比赛馆里两侧看台：沿 s 方向的长条，t = ±(7.5 + 4) 往外 12 级
  const AST = {t0: 11.5, n: 12, dep: .85, rise: .45, s: 30};
  const arenaStand = (x, z) => {if (!inBox(AR, ARL, ARW, x, z)) return null; const [s, t] = AR.L(x, z); if (Math.abs(s) > AST.s) return null; const d = Math.abs(t) - AST.t0; if (d < 0) return null; const k = Math.floor(d / AST.dep); return y0 + Math.min(AST.n, k + 1) * AST.rise;};
  // 游泳馆：池岸抬高 1.3 米（门口一段坡道），50 米池、跳水池里水面 1.0 米，站在池里按 0.75 米算（玩法设计接游泳）
  const POOL = {s0: -36, s1: 14, t0: -12.5, t1: 12.5}, DIVE = {s0: 19, s1: 44, t0: -10.5, t1: 10.5}, POST = {t0: -24, t1: -15, n: 8};
  const inR = (s, t, r) => s > r.s0 && s < r.s1 && t > r.t0 && t < r.t1;
  const poolAt = (x, z) => {if (!inBox(PO, POL, POW, x, z)) return null; const [s, t] = PO.L(x, z);
    if (inR(s, t, POOL) || inR(s, t, DIVE)) return y0 + .75;
    if (t < -POW + 6 && Math.abs(s - (POL - 12)) < 3.2 && t < POST.t0 + 1) return null;   // 门口坡道另算
    if (t > POST.t0 - .01 && t < POST.t1 && s > -36 && s < 14) {const k = Math.floor((t - POST.t0) / 1.1); return y0 + DECK + Math.min(POST.n, POST.n - k) * .4;}
    return y0 + DECK;};
  const rampAt = (x, z) => {const [s, t] = PO.L(x, z); if (Math.abs(s - (POL - 12)) > 3 || t < -POW - 4.5 || t > -POW + 6.5) return null; return y0 + DECK * Math.max(0, Math.min(1, (t + POW + 4.5) / 6));};
  ctx.surfaces.push(bowlAt, arenaStand, poolAt, rampAt);
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (Math.abs(x - 1450) > 260 || Math.abs(z + 5080) > 220) return false;
    for (const w of WALLS) if (y < y0 + w.h - .5 && segD(x, z, w.p0, w.p1) < .45) return true;
    const h = bowlAt(x, z); if (h != null && h > y + .75) return true;
    return false;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z) => inBox(AR, ARL - .3, ARW - .3, x, z) || inBox(PO, POL - .3, POW - .3, x, z));
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {const [a, b] = AB(x, z); return Math.hypot(a, b) < 116 || inBox(AR, ARL + 2, ARW + 2, x, z) || inBox(PO, POL + 2, POW + 2, x, z) || !!(prev && prev(x, z, sc));};}

  // 馆内篮筐、泳道、广场舞点位
  const hoopsIn = [-1, 1].map(sg => {const rim = AR.P(sg * (14 - 1.575), 0), ft = AR.P(sg * (14 - 5.8), 0), tp = AR.P(sg * (14 - 1.575 - 6.75), 0); return {id: 'tyzx_in' + (sg > 0 ? 'S' : 'N'), n: '体育馆篮球场', x: rim[0], z: rim[1], y: y0 + 3.05, yaw: Math.atan2(-AR.sx * sg, -AR.sz * sg), ft: {x: ft[0], z: ft[1]}, tp: {x: tp[0], z: tp[1]}, indoor: true};});
  ctx.sports.hoops.push(...hoopsIn);
  const LANES = []; for (let k = 0; k < 10; k++) {const t = POOL.t0 + 2.5 * (k + .5), a = PO.P(POOL.s0, t), b = PO.P(POOL.s1, t); LANES.push({x0: a[0], z0: a[1], x1: b[0], z1: b[1]});}
  ctx.sports.pool = {id: 'tyzx', n: '体育中心游泳馆', y: y0 + WATER, len: 50, laneW: 2.5, lanes: LANES, deck: y0 + DECK};
  const DANCE = P(0, 128); ctx.sports.dance = {id: 'tyzx', n: '体育中心广场', x: DANCE[0], z: DANCE[1], y: y0, yaw: yawOf(-vx, -vz), hours: [1140, 1260], r: 9};

  const out = {C: C0, u: U, bowl: SEC, arena: AR, pool: PO, walls: WALLS, bowlAt, arenaStand, poolAt};
  ctx.sportsCenter = out;
  build().catch(e => console.error('体育中心', e));
  return out;

  async function build() {
    // 生图建模的运动道具（球门、篮球架、分道线、出发台）：到了就用模型，没到用下面代码拼的几何体
    const [hg, hh, hr, hb] = await Promise.all(['sport_soccer_goal', 'sport_basket_hoop', 'sport_lane_rope_25m', 'sport_start_block'].map(n => loadProp(ctx, n)));
    const HAS = {goal: !!hg, hoop: !!hh, rope: !!hr, block: !!hb}, PROPS = {goal: [], hoop: [], rope: [], block: []};
    const scene = ctx.scene, G = [], GI = [], GL = [], GN = [];   // GN：夜里才亮的（灯塔灯盘、外墙顶灯带、广场路灯头）                       // G 室外（不发光），GI 室内（带一点自发光免得黑），GL 灯
    const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals(); const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
    let TGT = G; const push = (g, c) => TGT.push(col(g, c));
    const flat = (pts, y, c) => {const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); g.translate(0, y, 0); push(g, c);};
    const tri = (arr, c) => {for (let i = 0; i < arr.length; i += 9) {const ax = arr[i + 3] - arr[i], ay = arr[i + 4] - arr[i + 1], az = arr[i + 5] - arr[i + 2], bx = arr[i + 6] - arr[i], by = arr[i + 7] - arr[i + 1], bz = arr[i + 8] - arr[i + 2], nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1;
      if (ny / l < -.3) for (let k = 0; k < 3; k++) {const t = arr[i + 3 + k]; arr[i + 3 + k] = arr[i + 6 + k]; arr[i + 6 + k] = t;}}   // 朝下的面翻过来
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); push(g, c);};
    const quad = (p0, p1, p2, p3, c) => tri([...p0, ...p1, ...p2, ...p0, ...p2, ...p3], c);
    const quad2 = (p0, p1, p2, p3, c) => {quad(p0, p1, p2, p3, c); quad(p0, p3, p2, p1, c);};
    const box = (w, h, d, x, y, z, ry, c) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); push(g, c);};
    const fbox = (F, s, t, w, d, y, h, c) => {const [x, z] = F.P(s, t); box(w, h, d, x, y + h / 2, z, Math.atan2(F.sx, F.sz), c);};   // w 沿 t、d 沿 s
    const stad = (r, n = 64) => {const o = []; for (let i = 0; i <= n; i++) {const th = -PI / 2 + i / n * PI; o.push(P(LS / 2 + r * Math.cos(th), r * Math.sin(th)));}
      for (let i = 0; i <= n; i++) {const th = PI / 2 + i / n * PI; o.push(P(-LS / 2 + r * Math.cos(th), r * Math.sin(th)));} return o;};
    const strip = (L, w, y, c, closed = true) => {const n = L.length, arr = [];
      const nrm = i => {let a = L[(i - 1 + n) % n], b = L[(i + 1) % n]; if (!closed && i === 0) a = L[0]; if (!closed && i === n - 1) b = L[n - 1]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l];};
      for (let i = 0; i < (closed ? n : n - 1); i++) {const j = (i + 1) % n, ni = nrm(i), nj = nrm(j), h = w / 2;
        const p0 = [L[i][0] - ni[0] * h, y, L[i][1] - ni[1] * h], p1 = [L[i][0] + ni[0] * h, y, L[i][1] + ni[1] * h], p2 = [L[j][0] + nj[0] * h, y, L[j][1] + nj[1] * h], p3 = [L[j][0] - nj[0] * h, y, L[j][1] - nj[1] * h];
        arr.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2);}
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) {const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) {const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t);} g.computeVertexNormals();}
      push(g, c);};
    const cvs = (w, h) => {const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')];};
    const texOf = c => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
    const plane = (F, s, t, Ls, Lt, y, tex, emi = 0) => {const m = new THREE.MeshStandardMaterial({map: tex, roughness: .9}); if (emi) {m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = tex; m.emissiveIntensity = emi;} m.userData.noToy = true;
      const g = new THREE.PlaneGeometry(Ls, Lt); g.rotateX(-PI / 2); const me = new THREE.Mesh(g, m); const [x, z] = F.P(s, t); me.position.set(x, y, z); me.rotation.y = Math.atan2(F.sx, F.sz) - PI / 2; me.receiveShadow = true; scene.add(me); return me;};
    const FS = frame(C0, ux, uz);                                            // 体育场的局部系（s = a，t = −b）
    // ---- 足球场草皮贴图（同上弦场）----
    const grassTex = (Lm, Wm, field) => {const k = 10, [c, q] = cvs(Lm * k, Wm * k);
      for (let i = 0; i < 14; i++) {q.fillStyle = i % 2 ? '#4a8a3e' : '#427f37'; q.fillRect(i * Lm * k / 14, 0, Lm * k / 14 + 1, Wm * k);}
      for (let i = 0; i < 2500; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '20,50,15' : '120,170,90'},.08)`; q.fillRect(Math.random() * Lm * k, Math.random() * Wm * k, 3, 3);}
      const [fl, fw] = field, ox = (Lm - fl) / 2 * k, oy = (Wm - fw) / 2 * k, X = m => ox + m * k, Yy = m => oy + m * k;
      q.strokeStyle = '#f6f6f0'; q.fillStyle = '#f6f6f0'; q.lineWidth = 2.2; q.strokeRect(X(0), Yy(0), fl * k, fw * k); q.beginPath(); q.moveTo(X(fl / 2), Yy(0)); q.lineTo(X(fl / 2), Yy(fw)); q.stroke();
      q.beginPath(); q.arc(X(fl / 2), Yy(fw / 2), 9.15 * k, 0, PI * 2); q.stroke(); q.beginPath(); q.arc(X(fl / 2), Yy(fw / 2), 3, 0, PI * 2); q.fill();
      for (const s of [0, 1]) {q.strokeRect(X(s ? fl - 16.5 : 0), Yy(fw / 2 - 20.16), 16.5 * k, 40.32 * k); q.strokeRect(X(s ? fl - 5.5 : 0), Yy(fw / 2 - 9.16), 5.5 * k, 18.32 * k);
        const px = s ? fl - 11 : 11; q.beginPath(); q.arc(X(px), Yy(fw / 2), 3, 0, PI * 2); q.fill(); const a = Math.acos(5.5 / 9.15); q.beginPath(); if (s) q.arc(X(px), Yy(fw / 2), 9.15 * k, PI - a, PI + a); else q.arc(X(px), Yy(fw / 2), 9.15 * k, -a, a); q.stroke();}
      for (const [cx_, cy_, a0] of [[0, 0, 0], [fl, 0, PI / 2], [fl, fw, PI], [0, fw, PI * 1.5]]) {q.beginPath(); q.arc(X(cx_), Yy(cy_), k, a0, a0 + PI / 2); q.stroke();}
      return texOf(c);};
    // ---- 球门（同上弦场）----
    const NETS = [];
    const goal = (gx, gz, fx, fz, w, h, dep) => {if (HAS.goal) {PROPS.goal.push({x: gx, y: y0, z: gz, ry: Math.atan2(fx, fz), sx: w / 7.32, sy: h / 2.44, sz: dep / 2}); return;}
      const rx = -fz, rz = fx, ry = Math.atan2(rx, rz), at = (s, d) => [gx + rx * s - fx * d, gz + rz * s - fz * d];
      for (const s of [-w / 2, w / 2]) {const [x, z] = at(s, 0); box(.12, h, .12, x, y0 + h / 2, z, ry, '#f7f6f0'); const [xb, zb] = at(s, dep); box(.06, h * .75, .06, xb, y0 + h * .375, zb, ry, '#dcdcd4');}
      {const [x, z] = at(0, 0); box(w + .12, .12, .12, x, y0 + h, z, ry, '#f7f6f0'); const [xb, zb] = at(0, dep); box(w, .06, .06, xb, y0 + h * .75, zb, ry, '#dcdcd4');}
      const c = (s, d, y) => [at(s, d)[0], y0 + y, at(s, d)[1]];
      NETS.push([c(-w / 2, 0, h), c(w / 2, 0, h), c(w / 2, dep, h * .75), c(-w / 2, dep, h * .75), w, dep], [c(-w / 2, dep, h * .75), c(w / 2, dep, h * .75), c(w / 2, dep, 0), c(-w / 2, dep, 0), w, h * .75]);
      for (const s of [-w / 2, w / 2]) NETS.push([c(s, 0, h), c(s, dep, h * .75), c(s, dep, 0), c(s, 0, 0), dep, h]);};
    const meshTex = (op = .95) => {const [c, q] = cvs(64, 64); q.strokeStyle = `rgba(255,255,255,${op})`; q.lineWidth = 3; for (let i = 0; i <= 64; i += 16) {q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 64); q.stroke(); q.beginPath(); q.moveTo(0, i); q.lineTo(64, i); q.stroke();} const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;};
    // 篮球架（单柱悬臂，篮板朝球场）：底座在 (bx, bz)，篮筐在朝场内 fx, fz 方向
    const hoop = (rimX, rimZ, fx, fz, base) => {if (HAS.hoop) {PROPS.hoop.push({x: rimX - fx * .375, y: base, z: rimZ - fz * .375, ry: Math.atan2(fx, fz)}); return;}
      const ry = Math.atan2(fx, fz), bx = rimX - fx * (1.575 + 1.2), bz = rimZ - fz * (1.575 + 1.2);
      box(.2, 3.3, .2, bx, base + 1.65, bz, ry, '#2d5a8c'); box(.12, .12, 1.4, bx + fx * .6, base + 3.25, bz + fz * .6, ry, '#2d5a8c');
      const px = rimX - fx * .375 - fx * .05, pz = rimZ - fz * .375 - fz * .05;
      const g = new THREE.BoxGeometry(1.8, 1.05, .05); g.rotateY(ry); g.translate(px - fx * .03, base + 3.425, pz - fz * .03); push(g, '#f4f4f2');
      const g2 = new THREE.BoxGeometry(.59, .45, .055); g2.rotateY(ry); g2.translate(px, base + 3.3, pz); push(g2, '#e8612d');
      const tr = new THREE.TorusGeometry(.23, .02, 6, 18); tr.rotateX(PI / 2); tr.translate(rimX, base + 3.05, rimZ); push(tr, '#e8612d');
      const nt = new THREE.CylinderGeometry(.23, .15, .4, 12, 1, true); nt.translate(rimX, base + 2.85, rimZ); push(nt, '#f2f2f2');};
    // 球场画线贴图（篮球 / 网球）
    const courtTex = (kind, bg, ln, sur) => {const k = 20, Lm = kind === 'bb' ? 37.6 : 36, Wm = kind === 'bb' ? 19.2 : 18, [c, q] = cvs(Lm * k, Wm * k); q.fillStyle = sur; q.fillRect(0, 0, Lm * k, Wm * k);
      const X = m => (Lm / 2 + m) * k, Y = m => (Wm / 2 + m) * k; q.strokeStyle = ln; q.lineWidth = 2.5;
      if (kind === 'bb') {q.fillStyle = bg; q.fillRect(X(-14), Y(-7.5), 28 * k, 15 * k); q.strokeRect(X(-14), Y(-7.5), 28 * k, 15 * k); q.beginPath(); q.moveTo(X(0), Y(-7.5)); q.lineTo(X(0), Y(7.5)); q.stroke(); q.beginPath(); q.arc(X(0), Y(0), 1.8 * k, 0, PI * 2); q.stroke();
        for (const s of [-1, 1]) {const bx = s * 14, rx = s * (14 - 1.575); q.strokeRect(Math.min(X(bx), X(bx - s * 5.8)), Y(-2.45), 5.8 * k, 4.9 * k); q.beginPath(); q.arc(X(bx - s * 5.8), Y(0), 1.8 * k, 0, PI * 2); q.stroke();
          q.beginPath(); q.moveTo(X(bx), Y(-6.6)); q.lineTo(X(rx - s * Math.sqrt(6.75 ** 2 - 6.6 ** 2)), Y(-6.6)); const a = Math.asin(6.6 / 6.75); q.arc(X(rx), Y(0), 6.75 * k, s > 0 ? PI + a : -a, s > 0 ? PI - a : a, s > 0); q.lineTo(X(bx), Y(6.6)); q.stroke();}}
      else {q.fillStyle = bg; q.fillRect(X(-11.885), Y(-5.485), 23.77 * k, 10.97 * k); q.strokeRect(X(-11.885), Y(-5.485), 23.77 * k, 10.97 * k); q.strokeRect(X(-11.885), Y(-4.115), 23.77 * k, 8.23 * k);
        q.beginPath(); for (const s of [-1, 1]) {q.moveTo(X(s * 6.4), Y(-4.115)); q.lineTo(X(s * 6.4), Y(4.115));} q.moveTo(X(-6.4), Y(0)); q.lineTo(X(6.4), Y(0)); q.stroke();}
      return [texOf(c), Lm, Wm];};
    // 铁丝网：沿闭合折线，高 h，立柱每 3 米
    const FENCE = [];
    const fence = (pts, h) => {for (let i = 0; i < pts.length; i++) {const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); FENCE.push([a, b, h]);
      for (let s = 0; s < L; s += 3) {const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L; box(.07, h, .07, x, y0 + h / 2, z, 0, '#6f7a72');}
      const g = new THREE.BoxGeometry(.05, .05, L); g.rotateY(Math.atan2(b[0] - a[0], b[1] - a[1])); g.translate((a[0] + b[0]) / 2, y0 + h, (a[1] + b[1]) / 2); push(g, '#6f7a72');}};

    // ===================== 1. 体育场 =====================
    flat(STAD, y0 + .03, '#d8c9b0');                                         // 外圈米色铺地
    flat(stad(ROUT + .5), y0 + .05, '#a2443a');                              // 跑道一整块红（两头半圆也是红）
    for (let k = 0; k <= NL; k++) strip(stad(RIN + k * LW, 72), k === 0 ? .2 : .07, y0 + .062, k === 0 ? '#eeeae0' : '#f4f1ea');
    {const a0 = P(-LS / 2, -RIN), a1 = P(-LS / 2, -ROUT); strip([a0, a1], .12, y0 + .064, '#ffffff', false); const b0 = P(LS / 2, RIN), b1 = P(LS / 2, ROUT); strip([b0, b1], .08, y0 + .064, '#f4f1ea', false);}
    plane(FS, 0, 0, 106, 69, y0 + .07, grassTex(106, 69, [FL, FW]));
    goal(...P(-FL / 2, 0), ux, uz, 7.32, 2.44, 2.2); goal(...P(FL / 2, 0), -ux, -uz, 7.32, 2.44, 2.2);
    // 看台
    const SEAT = ['#3f7f8c', '#478a97'], AISLE = '#a9adaa', RISERC = '#8e979b';
    const PT = (S, r, y) => {const [x, z] = P(S.ca * r, S.cb * r); return [x, y0 + y, z];};
    for (let k = 0; k < NT; k++) {
      const A = SEC[k], B = SEC[(k + 1) % NT]; if (A.gate || B.gate) continue;
      const ais = k % 12 === 0, nmin = Math.min(A.n, B.n), nmax = Math.max(A.n, B.n);
      quad(PT(A, A.rin - 2.4, .02), PT(B, B.rin - 2.4, .02), PT(B, B.rin, .02), PT(A, A.rin, .02), '#c9c3b6');   // 跑道外的一圈平沿
      for (let r = 0; r < nmax; r++) {
        const ra0 = A.rin + r * DEP, ra1 = Math.min(A.rout, A.rin + (r + 1) * DEP), rb0 = B.rin + r * DEP, rb1 = Math.min(B.rout, B.rin + (r + 1) * DEP), h = (r + 1) * RISE, h0 = r * RISE;
        if (r >= A.n || r >= B.n) continue;
        quad(PT(A, ra0, h), PT(A, ra1, h), PT(B, rb1, h), PT(B, rb0, h), ais ? AISLE : SEAT[r % 2]);
        quad(PT(A, ra0, h0), PT(A, ra0, h), PT(B, rb0, h), PT(B, rb0, h0), RISERC);
      }
      // 顶上一圈平台 + 外墙 + 女儿墙
      const ha = A.H, hb = B.H, ra = A.rin + A.n * DEP, rb = B.rin + B.n * DEP;
      quad(PT(A, ra, ha), PT(A, A.rout, ha), PT(B, B.rout, hb), PT(B, rb, hb), '#c8c4ba');
      quad(PT(A, A.rout, -.3), PT(B, B.rout, -.3), PT(B, B.rout, hb + 1.1), PT(A, A.rout, ha + 1.1), k % 8 < 4 ? '#ece6da' : '#e3dccd');
      quad(PT(A, A.rout - .25, ha), PT(A, A.rout - .25, ha + 1.1), PT(B, B.rout - .25, hb + 1.1), PT(B, B.rout - .25, hb), '#e3dccd');
      {const T0 = TGT; TGT = GN; quad(PT(A, A.rout + .06, ha + .75), PT(B, B.rout + .06, hb + .75), PT(B, B.rout + .06, hb + 1.0), PT(A, A.rout + .06, ha + 1.0), '#ffffff'); TGT = T0;}   // 外墙顶一圈灯带
      if (k % 6 === 0) {const [x, z] = P(A.ca * (A.rout + .4), A.cb * (A.rout + .4)); box(.8, ha + 1.6, .8, x, y0 + (ha + 1.6) / 2, z, Math.atan2(A.ca * ux + A.cb * vx, A.ca * uz + A.cb * vz), '#f2eee6');}   // 外墙竖肋
    }
    // 马拉松门：两侧墙 + 门楣
    for (const k0 of [0, NT / 2]) {let k1 = k0, k2 = k0; while (SEC[(k1 - 1 + NT) % NT].gate) k1--; while (SEC[(k2 + 1) % NT].gate) k2++;
      for (const S of [SEC[(k1 - 1 + NT) % NT], SEC[(k2 + 1) % NT]]) {quad(PT(S, S.rin, 0), PT(S, S.rout, 0), PT(S, S.rout, S.H + 1.1), PT(S, S.rin, S.H), '#cfc9bd'); quad(PT(S, S.rin, S.H), PT(S, S.rout, S.H + 1.1), PT(S, S.rout, 0), PT(S, S.rin, 0), '#cfc9bd');}
      const S = SEC[k0], [x, z] = P(S.ca * (S.rout - 1), S.cb * (S.rout - 1)), w = 2 * S.rout * Math.sin((k2 - k1 + 2) / NT * PI); box(w, 2, 1.2, x, y0 + 5.5, z, Math.atan2(S.ca * ux + S.cb * vx, S.ca * uz + S.cb * vz), '#d8d2c6');}
    // 西、东两片白色膜顶棚：外沿在看台顶上 3 米，往里伸 22 米，每 4 个截面一根桅杆、膜在桅杆处拉成尖顶
    {const MEM = [], memP = (S, r, h) => {const [x, z] = P(S.ca * r, S.cb * r); return [x, y0 + h, z];};
      for (let k = 0; k < NT; k++) {const A = SEC[k], B = SEC[(k + 1) % NT], sb = Math.abs(A.cb); if (sb < .72 || A.gate) continue;
        const pk = i => Math.abs(Math.cos(PI * (i % 4) / 4)), Hn = Math.max(A.H, B.H);
        for (let f = 0; f < 4; f++) {const f0 = f / 4, f1 = (f + 1) / 4, hA = q => Hn + 3 + 9 * pk(k) * (1 - q) ** 2 + 2.5 * q, hB = q => Hn + 3 + 9 * pk(k + 1) * (1 - q) ** 2 + 2.5 * q;
          const p0 = memP(A, A.rout - 22 * f0, hA(f0)), p1 = memP(A, A.rout - 22 * f1, hA(f1)), p2 = memP(B, B.rout - 22 * f1, hB(f1)), p3 = memP(B, B.rout - 22 * f0, hB(f0)); MEM.push(p0, p1, p2, p3);}
        if (k % 4 === 0) {const [x, z] = P(A.ca * (A.rout + .2), A.cb * (A.rout + .2)); box(.45, Hn + 13, .45, x, y0 + (Hn + 13) / 2, z, 0, '#f4f4f0');}}
      const arr = []; for (let i = 0; i < MEM.length; i += 4) {const [p0, p1, p2, p3] = MEM.slice(i, i + 4); arr.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);}
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({color: '#f7f5ef', roughness: .6, side: THREE.DoubleSide}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; me.name = 'tyzx_membrane'; scene.add(me);}
    // 四座照明灯塔（斜角，塔高 48 米，灯盘朝场内）
    const LAMPS = [];
    for (const th of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) {const S = secAt(th), r = S.rout + 7, [x, z] = P(S.ca * r, S.cb * r), fx = C0[0] - x, fz = C0[1] - z, ry = Math.atan2(fx, fz);
      for (let i = 0; i < 6; i++) {const h0 = i * 7.5, w = 2.2 - i * .22; box(w, 7.6, w, x, y0 + h0 + 3.8, z, ry, i % 2 ? '#c9ccce' : '#d5d8da');}
      box(9, 6, .6, x + Math.sin(ry) * .6, y0 + 48, z + Math.cos(ry) * .6, ry, '#5d6266'); LAMPS.push([x + Math.sin(ry) * 1, z + Math.cos(ry) * 1, ry]);}

    // ===================== 2. 体育馆（东侧白楼）=====================
    {
      // 训练馆（北）、连廊：只做外壳
      fbox(AR, -ARL - 20, 0, 60, 40, y0, 9, '#e9e6df'); fbox(AR, -ARL - 20, 0, 61, 41, y0 + 9, .5, '#f7f6f2');
      fbox(AR, -ARL - 65, 0, 58, 50, y0, 14, '#ebe8e1'); fbox(AR, -ARL - 65, 0, 59.5, 51.5, y0 + 14, .6, '#f7f6f2');
      for (let i = 0; i < 8; i++) fbox(AR, -ARL - 65 - 21 + i * 6, 30.1, .3, 3, y0 + 4, 8, '#8fb3c7');      // 训练馆西墙一排高窗
      // 比赛馆：外墙米白 + 一圈玻璃带，屋顶白；墙按 WALLS（西墙开大门）
      for (const w of WALLS.slice(0, NWA)) {const L = Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]), ry = Math.atan2(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]), mx = (w.p0[0] + w.p1[0]) / 2, mz = (w.p0[1] + w.p1[1]) / 2;
        box(.5, w.h, L, mx, y0 + w.h / 2, mz, ry, '#ece8df'); box(.55, 2.2, L, mx, y0 + 9.5, mz, ry, '#7fa6bd');}
      // 门洞上方补墙（门高 4.2 米）
      {const [x, z] = AR.P(0, ARW); box(.5, ARH - 4.2, 8.2, x, y0 + 4.2 + (ARH - 4.2) / 2, z, Math.atan2(AR.sx, AR.sz), '#ece8df');}
      fbox(AR, 0, 0, 2 * ARW + 1.5, 2 * ARL + 1.5, y0 + ARH, .7, '#f6f5f0');
      {const [x, z] = AR.P(0, ARW + 1.8); box(3.5, .3, 10, x, y0 + 4.6, z, Math.atan2(AR.sx, AR.sz), '#d9d4c8');}   // 门口雨棚
      // ---- 馆内 ----
      TGT = GI;
      const [ct, CL, CW] = courtTex('bb', '#c98d55', '#ffffff', '#b77a46');
      {const pl = plane(AR, 0, 0, CL, CW, y0 + .06, ct, .15); pl.rotation.y += 0;}
      fbox(AR, 0, 0, 2 * ARW - 1, 2 * ARL - 1, y0, .04, '#8b6a4c');                                    // 馆里地面（木地板外圈深一点）
      for (const sg of [-1, 1]) hoop(...AR.P(sg * (14 - 1.575), 0), -AR.sx * sg, -AR.sz * sg, y0);
      const SC = ['#c0392b', '#d35400'];
      for (const sg of [-1, 1]) for (let k = 0; k < AST.n; k++) {const t = sg * (AST.t0 + (k + .5) * AST.dep), h = (k + 1) * AST.rise; fbox(AR, 0, t, AST.dep + .01, 2 * AST.s, y0, h, k % 2 ? SC[0] : SC[1]);
        fbox(AR, 0, sg * (AST.t0 + k * AST.dep + .1), .2, 2 * AST.s, y0 + h, .02, '#7a2a20');}
      for (const sg of [-1, 1]) fbox(AR, 0, sg * (AST.t0 + AST.n * AST.dep + 1.2), 2.4, 2 * AST.s, y0, AST.n * AST.rise, '#9b9b96');
      // 中间吊着的记分屏
      fbox(AR, 0, 0, 4, 4, y0 + 10, 2.4, '#2a2d33');
      TGT = GL; for (let i = -3; i <= 3; i++) for (const t of [-12, 0, 12]) fbox(AR, i * 11, t, 3, 3, y0 + ARH - .6, .2, '#ffffff');
      for (const sg of [-1, 1]) for (const ss of [-1, 1]) {const [x, z] = AR.P(ss * 1.2, sg * 2.05), ry = Math.atan2(AR.tx * sg, AR.tz * sg); box(2, 1.6, .05, x, y0 + 11.2, z, ry, '#ffb340');}
      TGT = G;
      // 馆名牌（中文）
      {const [c, q] = cvs(512, 96); q.fillStyle = '#1d4f91'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#ffffff'; q.font = 'bold 64px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('体育馆', 256, 50);
        const m = new THREE.MeshStandardMaterial({map: texOf(c), roughness: .6, emissive: '#ffffff', emissiveMap: texOf(c), emissiveIntensity: .25}); m.userData.noToy = true; const g = new THREE.PlaneGeometry(12, 2.25); const me = new THREE.Mesh(g, m); const [x, z] = AR.P(-14, ARW + .3);
        me.position.set(x, y0 + 13.2, z); me.rotation.y = Math.atan2(AR.tx, AR.tz); scene.add(me);}
    }

    // ===================== 3. 游泳馆（东南粉红屋顶长楼）=====================
    {for (const w of WALLS.slice(NWA)) {const L = Math.hypot(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]), ry = Math.atan2(w.p1[0] - w.p0[0], w.p1[1] - w.p0[1]), mx = (w.p0[0] + w.p1[0]) / 2, mz = (w.p0[1] + w.p1[1]) / 2;
        box(.5, w.h, L, mx, y0 + w.h / 2, mz, ry, '#efe7dc'); box(.55, 3.2, L, mx, y0 + 7.4, mz, ry, '#8ab8cf');}
      {const [x, z] = PO.P(POL - 12, -POW); box(.5, POH - 3.6, 6.2, x, y0 + 3.6 + (POH - 3.6) / 2, z, Math.atan2(PO.sx, PO.sz), '#efe7dc');}
      // 粉红坡屋顶（两坡，屋脊沿长边）
      {const e = 1, a = [-POL - e, POL + e], hR = y0 + POH + 3.5, hE = y0 + POH; const p = (s, t, y) => {const [x, z] = PO.P(s, t); return [x, y, z];};
        quad(p(a[0], -POW - e, hE), p(a[1], -POW - e, hE), p(a[1], 0, hR), p(a[0], 0, hR), '#d98b72'); quad(p(a[0], 0, hR), p(a[1], 0, hR), p(a[1], POW + e, hE), p(a[0], POW + e, hE), '#cf7f66');
        quad(p(a[0], 0, hR), p(a[0], POW + e, hE), p(a[0], -POW - e, hE), p(a[0], 0, hR), '#e0d6c8'); tri([...p(a[0], -POW, hE), ...p(a[0], POW, hE), ...p(a[0], 0, hR)], '#e8dfd2'); tri([...p(a[1], POW, hE), ...p(a[1], -POW, hE), ...p(a[1], 0, hR)], '#e8dfd2');}
      // 门口坡道
      {const p = (s, t, y) => {const [x, z] = PO.P(s, t); return [x, y, z];}, s0 = POL - 15, s1 = POL - 9; quad(p(s0, -POW - 4.5, y0 + .03), p(s1, -POW - 4.5, y0 + .03), p(s1, -POW + 1.5, y0 + DECK), p(s0, -POW + 1.5, y0 + DECK), '#cfc6b8');}
      TGT = GI;
      // 池岸（抬高 1.3 米的台子，挖掉两个池子）
      {const p = (s, t) => PO.P(s, t), hole = r => [p(r.s0, r.t0), p(r.s1, r.t0), p(r.s1, r.t1), p(r.s0, r.t1)];
        const sh = new THREE.Shape([p(-POL + .3, -POW + .3), p(POL - .3, -POW + .3), p(POL - .3, POW - .3), p(-POL + .3, POW - .3)].map(([x, z]) => new THREE.Vector2(x, -z)));
        for (const r of [POOL, DIVE]) sh.holes.push(new THREE.Path(hole(r).map(([x, z]) => new THREE.Vector2(x, -z))));
        const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); g.translate(0, y0 + DECK, 0); push(g, '#e9e4da');
        for (const r of [POOL, DIVE]) {const c = hole(r); for (let i = 0; i < 4; i++) {const a = c[i], b = c[(i + 1) % 4]; quad([a[0], y0 + .05, a[1]], [b[0], y0 + .05, b[1]], [b[0], y0 + DECK, b[1]], [a[0], y0 + DECK, a[1]], '#5fb7d4'); quad([a[0], y0 + DECK, a[1]], [b[0], y0 + DECK, b[1]], [b[0], y0 + .05, b[1]], [a[0], y0 + .05, a[1]], '#5fb7d4');}
          flat(c, y0 + .06, '#4aa7c9');}}
      // 池岸外沿：台子侧面（门口那段是坡道）
      // 泳道线（池底深蓝线）+ 分道浮标（红白蓝相间）
      for (let k = 0; k < 10; k++) {const t = POOL.t0 + 2.5 * (k + .5); fbox(PO, (POOL.s0 + POOL.s1) / 2, t, .25, 46, y0 + .07, .01, '#1d4f7a'); for (const s of [POOL.s0 + 2, POOL.s1 - 2]) fbox(PO, s, t, 1, .25, y0 + .07, .01, '#1d4f7a');}
      const rRy = Math.atan2(-PO.sz, PO.sx);   // 分道线模型沿 +X
      if (HAS.rope) for (let k = 1; k < 10; k++) {const t = POOL.t0 + 2.5 * k, [x0, z0] = PO.P(POOL.s0, t), [x1, z1] = PO.P(POOL.s1, t); PROPS.rope.push({x: x0, y: y0 + WATER, z: z0, ry: rRy}, {x: x1, y: y0 + WATER, z: z1, ry: rRy + PI});}
      else for (let k = 1; k < 10; k++) {const t = POOL.t0 + 2.5 * k; for (let s = POOL.s0 + .3; s < POOL.s1; s += .6) {const d = Math.min(s - POOL.s0, POOL.s1 - s), c = d < 5 ? '#d63b2f' : (Math.floor(s / .6) % 2 ? '#f3f3f0' : '#2f6fb8'); const [x, z] = PO.P(s, t), g = new THREE.SphereGeometry(.1, 5, 3); g.translate(x, y0 + WATER + .02, z); push(g, c);}}
      // 出发台（池东头 s1 那边）
      if (HAS.block) for (let k = 0; k < 10; k++) {const [x, z] = PO.P(POOL.s1, POOL.t0 + 2.5 * (k + .5)); PROPS.block.push({x, y: y0 + DECK, z, ry: Math.atan2(-PO.sx, -PO.sz)});}
      else for (let k = 0; k < 10; k++) {const t = POOL.t0 + 2.5 * (k + .5); fbox(PO, POOL.s1 + .4, t, .55, .7, y0 + DECK, .7, '#f4f4f2'); fbox(PO, POOL.s1 + .4, t, .58, .73, y0 + DECK + .7, .08, k % 2 ? '#2f6fb8' : '#d63b2f');}
      // 跳台塔（跳水池东头）：3 / 5 / 7.5 / 10 米台，1 米 / 3 米跳板
      {const sT = DIVE.s1 + 3.2; fbox(PO, sT, 0, 7, 4, y0 + DECK, 10.6, '#e8e5de');
        for (const [h, t, len] of [[3, -2.5, 4], [5, 2.5, 5], [7.5, -1.5, 5.5], [10, 1.5, 6]]) {fbox(PO, sT - 2 - len / 2, t, 2.2, len, y0 + DECK + h - .3, .3, '#f1eee8'); fbox(PO, sT - 2 - len + .05, t, 2.2, .1, y0 + DECK + h, 1, '#cfd3d6');}
        for (const [h, t] of [[1, -7.5], [3, 7.5]]) {fbox(PO, DIVE.s1 + 1.5, t, .6, 1.2, y0 + DECK, h, '#d8d8d4'); fbox(PO, DIVE.s1 - 1.8, t, .5, 4.8, y0 + DECK + h, .08, '#2f6fb8');}}
      // 南侧（门那边）看台 8 级
      for (let k = 0; k < POST.n; k++) {const t = POST.t1 - (k + .5) * 1.1, h = (k + 1) * .4; fbox(PO, -11, t, 1.11, 50, y0 + DECK, h, k % 2 ? '#2f6fb8' : '#3d82c9');}
      fbox(PO, 0, 0, 2 * POW - .4, 2 * POL - .4, y0 + POH - .25, .2, '#e6e3dc');                     // 吊顶
      TGT = GL; for (let i = -4; i <= 4; i++) for (const t of [-8, 8]) fbox(PO, i * 11, t, 2, 6, y0 + POH - .4, .15, '#ffffff');
      TGT = G;
      // 水面（半透明，单独一个网格）
      {const m = new THREE.MeshStandardMaterial({color: '#59c3e6', transparent: true, opacity: .62, roughness: .08, metalness: .1, emissive: '#0d5f86', emissiveIntensity: .25}); m.userData.noToy = true;
        const gs = [POOL, DIVE].map(r => {const g = new THREE.PlaneGeometry(r.s1 - r.s0, r.t1 - r.t0); g.rotateX(-PI / 2); g.rotateY(Math.atan2(PO.sx, PO.sz) - PI / 2); const [x, z] = PO.P((r.s0 + r.s1) / 2, (r.t0 + r.t1) / 2); g.translate(x, y0 + WATER, z); return g;});
        const me = new THREE.Mesh(mergeGeometries(gs), m); me.name = 'tyzx_water'; scene.add(me);}
      {const [c, q] = cvs(512, 96); q.fillStyle = '#0f6e8c'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#ffffff'; q.font = 'bold 64px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('游泳馆', 256, 50);
        const m = new THREE.MeshStandardMaterial({map: texOf(c), roughness: .6, emissive: '#ffffff', emissiveMap: texOf(c), emissiveIntensity: .25}); m.userData.noToy = true; const me = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.9), m); const [x, z] = PO.P(POL - 25, -POW - .3);
        me.position.set(x, y0 + 9.3, z); me.rotation.y = Math.atan2(-PO.tx, -PO.tz); scene.add(me);}
    }

    // ===================== 4. 室外篮球场（12 块）、网球场 =====================
    const [bbT, bbL, bbW] = courtTex('bb', '#3f7d58', '#f4f4ee', '#b3583f');
    const courtFrames = [];
    for (const q of BASKET) {const pts = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]]; const cx = (q[0] + q[2] + q[4] + q[6]) / 4, cz = (q[1] + q[3] + q[5] + q[7]) / 4;
      const e1 = [q[2] - q[0], q[3] - q[1]], e2 = [q[4] - q[2], q[5] - q[3]], Lg = Math.hypot(...e2) > Math.hypot(...e1) ? e2 : e1;
      const F = frame([cx, cz], Lg[0], Lg[1]); courtFrames.push({F, pts});
      plane(F, 0, 0, bbL, bbW, y0 + .06, bbT);
      for (const sg of [-1, 1]) {const [rx, rz] = F.P(sg * (14 - 1.575), 0); hoop(rx, rz, -F.sx * sg, -F.sz * sg, y0); ctx.sports.hoops.push({id: 'tyzx_out' + courtFrames.length + (sg > 0 ? 'b' : 'a'), n: '体育中心室外篮球场', x: rx, z: rz, y: y0 + 3.05, yaw: Math.atan2(-F.sx * sg, -F.sz * sg), ft: (([x, z]) => ({x, z}))(F.P(sg * (14 - 5.8), 0)), tp: (([x, z]) => ({x, z}))(F.P(sg * (14 - 1.575 - 6.75), 0))});}}
    // 铁丝网：按相邻关系分组，每组外框一圈
    {const groups = []; for (const c of courtFrames) {let g = groups.find(G_ => G_.some(o => Math.hypot(o.F.o[0] - c.F.o[0], o.F.o[1] - c.F.o[1]) < 22)); if (g) g.push(c); else groups.push([c]);}
      for (const g of groups) {const F = g[0].F; let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9; for (const c of g) for (const [x, z] of c.pts) {const [s, t] = F.L(x, z); s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t);}
        fence([F.P(s0, t0), F.P(s1, t0), F.P(s1, t1), F.P(s0, t1)], 3.6);}}
    const [tnT, tnL, tnW] = courtTex('tn', '#2f6fb0', '#f4f4ee', '#3f7f6a');
    TENNIS.forEach((pts, gi) => {const e1 = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], e2 = [pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]], l1 = Math.hypot(...e1), l2 = Math.hypot(...e2);
      const cx = pts.reduce((a, p) => a + p[0], 0) / 4, cz = pts.reduce((a, p) => a + p[1], 0) / 4, along = l1 > l2 ? e1 : e2, Lw = Math.max(l1, l2), Ls_ = Math.min(l1, l2), n = Math.max(1, Math.floor(Lw / 17.5));
      const F = frame([cx, cz], along[0], along[1]);
      for (let k = 0; k < n; k++) {const s = -Lw / 2 + (k + .5) * Lw / n, Fk = frame(F.P(s, 0), F.tx, F.tz); plane(Fk, 0, 0, Math.min(36, Ls_), Math.min(18, Lw / n), y0 + .06, tnT);
        for (const t of [-6.4, 6.4]) {const [x, z] = Fk.P(0, t); box(.1, 1.07, .1, x, y0 + .53, z, 0, '#555');} const [x, z] = Fk.P(0, 0); const g = new THREE.BoxGeometry(12.8, .9, .03); g.rotateY(Math.atan2(Fk.sx, Fk.sz)); g.translate(x, y0 + .5, z); push(g, '#e8e8e8');}
      fence(pts, 4);
      if (gi === 2) {for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]]) {const [x, z] = F.P(s * (Lw / 2 - 1), t * (Ls_ / 2 - 1)); box(.35, 9, .35, x, y0 + 4.5, z, 0, '#c9cdd0');}   // 网球馆：钢架顶棚（四面敞开）
        fbox(F, 0, 0, Ls_ + 1, Lw + 1, y0 + 9, .4, '#dfe3e6');}});

    const DF = frame(DANCE, -vx, -vz);
    // 广场四角的路灯（灯头夜里亮，跟灯塔一个材质）
    {const T0 = TGT; for (const [s_, t_] of [[-9, -7], [-9, 7], [5, -7], [5, 7]]) {const [x, z] = DF.P(s_, t_); TGT = G; box(.16, 5, .16, x, y0 + 2.5, z, 0, '#3d4246'); TGT = GN; const g = new THREE.SphereGeometry(.32, 10, 6); g.translate(x, y0 + 5.2, z); GN.push(g);} TGT = T0;}
    // ===================== 5. 合并 =====================
    {const mk = (arr, mat, name) => {if (!arr.length) return null; const gm = mergeGeometries(arr); const me = new THREE.Mesh(gm, mat); me.name = name; me.receiveShadow = true; me.castShadow = name !== 'tyzx_lamps'; scene.add(me); return me;};
      const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, side: THREE.DoubleSide}); m.userData.noToy = true; out.mesh = mk(G, m, 'tyzx');
      const mi = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .12}); mi.userData.noToy = true; out.inner = mk(GI, mi, 'tyzx_in');
      // 馆里的灯：顶上灯盘一直亮一点；体育场灯塔的灯盘夜里亮
      const ml = new THREE.MeshStandardMaterial({color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: .9}); ml.userData.noToy = true; mk(GL, ml, 'tyzx_hall_lights');
      {const pos = []; for (const [x, z, ry] of LAMPS) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {const g = new THREE.BoxGeometry(1.6, 1.3, .25); g.translate(-3.2 + i * 2.13, -1.8 + j * 1.8, .4); g.rotateY(ry); g.translate(x, y0 + 48, z); pos.push(g);}
        for (const g of GN) pos.push(g);
        for (let i = 0; i < pos.length; i++) {let g = pos[i].index ? pos[i].toNonIndexed() : pos[i]; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); pos[i] = g;}
        const lm = new THREE.MeshStandardMaterial({color: '#f6f3ea', emissive: '#fff4d6', emissiveIntensity: 0}); lm.userData.noToy = true; const me = mk(pos, lm, 'tyzx_lamps');
        (ctx.onTod = ctx.onTod || []).push(tt => {lm.emissiveIntensity = 1.6 * (tt.night || 0);});}
      for (const [k, n] of [['goal', 'sport_soccer_goal'], ['hoop', 'sport_basket_hoop'], ['rope', 'sport_lane_rope_25m'], ['block', 'sport_start_block']]) placeProp(ctx, n, PROPS[k], {shadow: k !== 'rope'});
      {const pos = [], uv = []; for (const [p0, p1, p2, p3, uw, vh] of NETS) {const U_ = uw / .12, V_ = vh / .12; pos.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2); uv.push(0, V_, U_, 0, U_, V_, 0, V_, 0, 0, U_, 0);}
        for (const [a, b, h] of FENCE) {const L = Math.hypot(b[0] - a[0], b[1] - a[1]), p0 = [a[0], y0, a[1]], p1 = [b[0], y0, b[1]], p2 = [b[0], y0 + h, b[1]], p3 = [a[0], y0 + h, a[1]]; pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3); uv.push(0, 0, L / .4, 0, L / .4, h / .4, 0, 0, L / .4, h / .4, 0, h / .4);}
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
        const m2 = new THREE.MeshStandardMaterial({map: meshTex(.9), transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .8, color: '#d9ddd6'}); m2.userData.noToy = true; const me = new THREE.Mesh(g, m2); me.name = 'tyzx_nets'; scene.add(me);}}
    // 铁丝网挡人
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (Math.abs(x - 1330) > 220 || Math.abs(z + 5040) > 190 || y > y0 + 4) return false; for (const [a, b] of FENCE) if (segD(x, z, a, b) < .35) return true; return false;});
    // 球场的门：每圈铁丝网在朝路那边留一个 2 米的口（挡人时跳过）
    // （简单做法：上面的挡人对线段中点 ±1 米不挡）
    {const old = ctx.blockers.pop(); ctx.blockers.push((x, z, y) => {if (Math.abs(x - 1330) > 220 || Math.abs(z + 5040) > 190 || y > y0 + 4) return false; for (const [a, b] of FENCE) {if (segD(x, z, a, b) >= .35) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (Math.hypot(x - mx, z - mz) < 1.1) continue; return true;} return false;});}

    // ===================== 6. 人 =====================
    const FK = makeFolk(THREE), hash = n => {const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s);};
    const mday = () => {const c = ctx.game && ctx.game.clock ? ctx.game.clock() : null; return c == null ? 12 * 60 : ((c % 1440) + 1440) % 1440;};
    // 广场舞：4 × 4，前面一个领舞、一个音箱
    const dancers = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {const [x, z] = DF.P(-2 - i * 1.6, (j - 1.5) * 1.6); dancers.push({x, y: y0, z, ry: Math.atan2(DF.sx, DF.sz), v: 100 + i * 4 + j});}
    {const [x, z] = DF.P(2.5, 0); dancers.push({x, y: y0, z, ry: Math.atan2(-DF.sx, -DF.sz), v: 140});}
    const DC = FK.crowd(scene, dancers, 'stand');
    {const [x, z] = DF.P(3.6, 2.2); const g = new THREE.BoxGeometry(.5, .8, .4); g.translate(x, y0 + .4, z); const m = new THREE.MeshStandardMaterial({color: '#2b2b2b'}); m.userData.noToy = true; const sp = new THREE.Mesh(g, m); sp.name = 'tyzx_speaker'; scene.add(sp); out.speaker = sp;}
    // 踢毽子：三个人围一圈
    const JZ = P(-30, 124), jz = [0, 1, 2].map(i => {const a = i / 3 * PI * 2; return {x: JZ[0] + Math.cos(a) * 1.6, y: y0, z: JZ[1] + Math.sin(a) * 1.6, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), v: 150 + i};});
    const JC = FK.crowd(scene, jz, 'stand');
    // 外圈跑步：沿看台外墙外 6 米一圈
    const NR = 12, RU = []; for (let i = 0; i < NR; i++) RU.push({x: C0[0], y: y0 - 8, z: C0[1], ry: 0, v: 160 + i * 3});
    const RC = FK.crowd(scene, RU, 'stand'), RS = RU.map((_, i) => ({ph: hash(i) * PI * 2, sp: (2.3 + hash(i + 5) * 1.3) / 108, act: hash(i + 9), on: false, bob: hash(i + 2) * 6}));
    let acc = 0, tAll = 0;
    (ctx.onFrame = ctx.onFrame || []).push(dt => {
      dt = Math.min(dt || 0, .1); tAll += dt; const cam = ctx.camera && ctx.camera.position; if (!cam || Math.abs(cam.x - C0[0]) > 700 || Math.abs(cam.z - C0[1]) > 700) return;
      const m = mday(); acc -= dt;
      const danceOn = m >= 1140 && m < 1260, jzOn = (m >= 420 && m < 600) || (m >= 960 && m < 1140), runW = m >= 360 && m < 480 ? .9 : m >= 1080 && m < 1290 ? .9 : m >= 480 && m < 1080 ? .25 : .05;
      if (acc <= 0) {acc = 1; RS.forEach(r => {r.on = r.act < runW;}); for (const im of DC.ims) im.visible = danceOn; for (const im of JC.ims) im.visible = jzOn; if (out.speaker) out.speaker.visible = danceOn;}
      if (danceOn) dancers.forEach((d, i) => {const beat = tAll * 2.2 + (i === 16 ? 0 : .1), sw = Math.sin(beat * PI) * .35; DC.set(i, d.x + Math.sin(beat * PI * .5) * .25 * DF.tx, y0 + Math.abs(Math.sin(beat * PI)) * .06, d.z + Math.sin(beat * PI * .5) * .25 * DF.tz, d.ry + sw);});
      if (jzOn) jz.forEach((d, i) => JC.set(i, d.x, y0 + Math.max(0, Math.sin(tAll * 4 + i * 2)) * .12, d.z, d.ry + Math.sin(tAll * 2 + i) * .3));
      RS.forEach((r, i) => {if (!r.on) {if (r.shown !== false) {RC.set(i, C0[0], y0 - 8, C0[1], 0, .01); r.shown = false;} return;}
        r.ph += r.sp * dt; r.bob += dt * 7; const th = r.ph, ca = Math.cos(th), cb = Math.sin(th), rr = 1 / Math.sqrt((ca / (OA + 6)) ** 2 + (cb / (OB + 6)) ** 2), [x, z] = P(ca * rr, cb * rr), [x2, z2] = P(Math.cos(th + .01) * rr, Math.sin(th + .01) * rr);
        RC.set(i, x, y0 + .04 + Math.abs(Math.sin(r.bob)) * .07, z, Math.atan2(x2 - x, z2 - z)); r.shown = true;});
    });
    ctx.spots && ctx.spots.push({name: '厦门体育中心', sub: '体育场 · 体育馆 · 游泳馆', x: P(0, 150)[0], z: P(0, 150)[1], yaw: Math.atan2(ux * 0 + vx * -1, uz * 0 + vz * -1)});
    console.log(`体育中心：体育场看台 ${NT} 截面、膜顶棚 2 片、灯塔 4 座、体育馆、游泳馆（50 米池 10 道 + 跳水池）、室外篮球场 ${BASKET.length} 块、网球场 ${TENNIS.length} 组、篮筐 ${ctx.sports.hoops.length} 个`);
  }
}
