// ---------- 厦大上弦场（地编 2026-12-04，总策划：体育运动第一批，「上弦场补跑道、足球场、球门、看台上的人」）----------
// 依据：ESRI 卫星图（z18，约 0.54 米/像素）对 OSM 足球场（way 1485932619）和建南大礼堂描出来的，外包任务书 27 的实景资料还没到，到了再核对细节：
//   · 红色塑胶跑道一圈：直道 84.39 米、弯道半径 36.5 米（标准 400 米），6 道，每道 1.22 米；外沿拟合卫星图误差 2～5 米。长轴偏 5°（东头略往南）
//   · 中间天然草足球场：两个球门在 x ≈ 222 和 322（卫星图看到的门），场地 100 × 64 米，中心比跑道中心偏西 4 米；西头弯道里两块草三角
//   · 跑道东头外面一块人工草七人制小球场（约 40 × 60 米，长边南北向），再往东是沙土空地
//   · 北边一长条、东头一个大半圆的花岗岩台阶看台（月牙形，「上弦」）：顶边、底边照卫星图描点；两道走道（x ≈ 276 北面正中、东北角）
//   · 西头是浅色铺地的空场
// 游戏地面是平的（实景看台顶上和建南门前一样高），这里看台做 14 级、高 4.5 米，两头渐渐矮下去接地；背后是花岗岩挡墙 + 白栏杆，
//   两道走道在背后各接一段贴墙往下的楼梯，从北边路上能走上看台。
// 对玩法设计：ctx.sports.tracks / pitches 照 sports.js 的格式登记（加载时就登记，sports.js 读到的就是这里的跑道和球门）。
// 人：看台上零星坐着学生（白天多、半夜没人）；跑道上跑步的人早 6–8 点、晚 18–21 点多，白天少，半夜一两个。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';
import {loadProp, placeProp} from './sportprops.js?v=1012';

const C0 = [276.4, 756.7], ANG = 5 * Math.PI / 180, LS = 84.39, RIN = 36.5, LW = 1.22, NL = 6, ROUT = RIN + NL * LW;
// 看台顶边（挨着北边的路）、底边（挨着跑道 / 小球场 / 沙地），从西头到东南头
const TOP = [[158, 703], [200, 693], [250, 691], [300, 699], [340, 705], [380, 712], [410, 724], [430, 742], [440, 760], [444, 780], [440, 795], [432, 802]];
const BOT = [[163, 724], [200, 712], [250, 710], [300, 716], [340, 721], [369, 728], [395, 731], [410, 735], [415, 756], [414, 783], [410, 798], [405, 803]];
const AISLES = [[276, 703], [400, 737]];
const NROW = 14, RISE = .32, F_APRON = 1.2, F_TOP = 2.6;

export async function makeXianchang(ctx) {
  const {THREE} = ctx, PI = Math.PI;
  const ux = Math.cos(ANG), uz = Math.sin(ANG), vx = -uz, vz = ux;            // u 沿长轴朝东，v 朝南
  const P = (a, b) => [C0[0] + ux * a + vx * b, C0[1] + uz * a + vz * b];
  const AB = (x, z) => {const dx = x - C0[0], dz = z - C0[1]; return [dx * ux + dz * uz, dx * vx + dz * vz];};
  const rOf = (a, b) => {const p = Math.abs(a) - LS / 2; return p <= 0 ? Math.abs(b) : Math.hypot(p, b);};
  const y0 = ctx.ground(C0[0], C0[1]);
  // 球场：中心偏西 4 米，100 × 64
  const FA = -4, FL = 100, FW = 64;
  // ---- 给玩法设计的点位（同步登记）----
  const R = RIN + .3, START = 2 * LS + PI * R;                                // 丈量线；起终点在北直道西头（看台正前方那条直道跑完）
  const goalE = P(FA + FL / 2, 0), spotE = P(FA + FL / 2 - 11, 0);
  ctx.sports = ctx.sports || {tracks: [], pitches: []};
  ctx.sports.tracks = ctx.sports.tracks || []; ctx.sports.pitches = ctx.sports.pitches || [];
  ctx.sports.tracks.push({id: 'xsc', n: '厦大上弦场', cx: C0[0], cz: C0[1], y: y0, ax: ux, az: uz, L: LS, R, laneW: LW, lanes: NL, start: START});
  ctx.sports.pitches.push({id: 'xsc', n: '上弦场足球场', spot: {x: spotE[0], z: spotE[1], y: y0, yaw: Math.atan2(ux, uz)}, goal: {x: goalE[0], z: goalE[1], y: y0, yaw: Math.atan2(-ux, -uz), w: 7.32, h: 2.44}});

  // ---- 看台：顶边、底边按弧长重采样成一样多的点，一一对应 ----
  const resample = (L, n) => {const cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    const out = []; for (let k = 0; k < n; k++) {const s = cum[cum.length - 1] * k / (n - 1); let i = 0; while (i < L.length - 2 && cum[i + 1] < s) i++; const f = (s - cum[i]) / (cum[i + 1] - cum[i] || 1); out.push([L[i][0] + (L[i + 1][0] - L[i][0]) * f, L[i][1] + (L[i + 1][1] - L[i][1]) * f]);} return out;};
  const NS = 170, T = resample(TOP, NS), B = resample(BOT, NS);
  for (let i = 0; i < NS; i++) {   // 底边不许压跑道：离跑道外沿至少 0.8 米
    for (let k = 0; k < 40; k++) {const [a, b] = AB(...B[i]); if (rOf(a, b) >= ROUT + .8) break; const dx = T[i][0] - B[i][0], dz = T[i][1] - B[i][1], l = Math.hypot(dx, dz); B[i] = [B[i][0] + dx / l * .3, B[i][1] + dz / l * .3];}
  }
  // 顶边（背后挡墙）不许压北边的路：离车道中线至少 5.5 米（半条车道 + 人行道，背后楼梯也落在人行道上），不够就往底边收
  try {const sd = await ctx.streetData, LS_ = [];
    for (const ln of sd.lanes) for (let k = 1; k < ln.p.length; k++) {const a = ln.p[k - 1], b = ln.p[k]; if (Math.max(a[0], b[0]) < 140 || Math.min(a[0], b[0]) > 470 || Math.max(a[1], b[1]) < 670 || Math.min(a[1], b[1]) > 830) continue; LS_.push([a[0], a[1], b[0], b[1]]);}
    const dl = (x, z) => {let m = 1e9; for (const [ax, az, bx, bz] of LS_) {const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z));} return m;};
    for (let i = 0; i < NS; i++) for (let k = 0; k < 40 && dl(...T[i]) < 5.5; k++) {const dx = B[i][0] - T[i][0], dz = B[i][1] - T[i][1], l = Math.hypot(dx, dz); if (l < 8) break; T[i] = [T[i][0] + dx / l * .25, T[i][1] + dz / l * .25];}
    for (let r = 0; r < 3; r++) for (let i = 1; i < NS - 1; i++) {const a = AB(...T[i]); T[i] = [(T[i - 1][0] + 2 * T[i][0] + T[i + 1][0]) / 4, (T[i - 1][1] + 2 * T[i][1] + T[i + 1][1]) / 4]; if (dl(...T[i]) < 5.3) T[i] = P(...a);}
  } catch (e) {console.warn('上弦场：没读到车道', e);}
  const tt = i => i / (NS - 1);
  const sm = (e0, e1, x) => {const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t);};
  const HM = NROW * RISE, H0f = t => HM * sm(0, .09, t) * sm(1, .93, t);   // 两头渐矮接地
  const fr = i => {const w = Math.hypot(T[i][0] - B[i][0], T[i][1] - B[i][1]); return [Math.min(.15, F_APRON / w), 1 - Math.min(.3, F_TOP / w), w];};
  // 每个截面的总高：台阶坡度固定（每级高 : 深 = 0.32 : 0.85），看台被路收窄的地方就矮一点；再顺一顺免得前后突变
  const HS = []; for (let i = 0; i < NS; i++) {const [f0, f1, w] = fr(i); HS.push(Math.min(H0f(tt(i)), (f1 - f0) * w * RISE / .85));}
  for (let r = 0; r < 4; r++) for (let i = 1; i < NS - 1; i++) HS[i] = Math.min(HS[i], (HS[i - 1] + 2 * HS[i] + HS[i + 1]) / 4);
  const Hof = t => {const u = Math.max(0, Math.min(NS - 1, t * (NS - 1))), i = Math.min(NS - 2, Math.floor(u)); return HS[i] + (HS[i + 1] - HS[i]) * (u - i);};
  const rowH = (k, t) => Hof(t) * (k + 1) / NROW;                           // 第 k 级（0 起）台面高
  const lerp = (p, q, f) => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  const aisleI = AISLES.map(([x, z]) => {let bi = 0, bd = 1e9; for (let i = 0; i < NS; i++) {const m = lerp(B[i], T[i], .5), d = Math.hypot(m[0] - x, m[1] - z); if (d < bd) {bd = d; bi = i;}} return bi;});
  const inAisle = i => aisleI.some(a => Math.abs(i - a) <= 1);
  // 看台上某点的高度（走上看台、挡人都用）：找最近的采样截面，按「从底边往顶边走了几成」算第几级
  const SG = new Map(), SGK = (x, z) => Math.floor(x / 8) + ',' + Math.floor(z / 8);
  for (let i = 0; i < NS; i++) for (let f = 0; f <= 1; f += .1) {const [x, z] = lerp(B[i], T[i], f), k = SGK(x, z); if (!SG.has(k)) SG.set(k, new Set()); SG.get(k).add(i);}
  let sbb = [1e9, 1e9, -1e9, -1e9]; for (const p of [...T, ...B]) sbb = [Math.min(sbb[0], p[0]), Math.min(sbb[1], p[1]), Math.max(sbb[2], p[0]), Math.max(sbb[3], p[1])];
  function bandAt(x, z) {   // → [截面 i, 从底边往顶边的几成 f]，不在看台这条带上返回 null
    if (x < sbb[0] - 6 || x > sbb[2] + 6 || z < sbb[1] - 6 || z > sbb[3] + 6) return null;
    const cand = new Set(); for (let ox = -1; ox <= 1; ox++) for (let oz = -1; oz <= 1; oz++) {const s = SG.get((Math.floor(x / 8) + ox) + ',' + (Math.floor(z / 8) + oz)); if (s) for (const i of s) cand.add(i);}
    // 点落在相邻两截面 i、i+1 之间（两截面线的有向距离异号），f 按距离在两截面之间插
    const sd = (i, x, z) => {const ax = T[i][0] - B[i][0], az = T[i][1] - B[i][1], l = Math.hypot(ax, az); return ((x - B[i][0]) * az - (z - B[i][1]) * ax) / l;};
    const fo = (i, x, z) => {const ax = T[i][0] - B[i][0], az = T[i][1] - B[i][1]; return ((x - B[i][0]) * ax + (z - B[i][1]) * az) / (ax * ax + az * az);};
    for (const i0 of cand) for (const i of [i0 - 1, i0]) {
      if (i < 0 || i >= NS - 1) continue; const d0 = sd(i, x, z), d1 = sd(i + 1, x, z); if (d0 === 0 && d1 === 0) continue; if ((d0 > 0) === (d1 > 0) && d0 !== 0) continue;
      const w = d0 / (d0 - d1), f = fo(i, x, z) * (1 - w) + fo(i + 1, x, z) * w;
      if (f < -.02 || f > 1.02) continue;
      return [i + w, f];
    }
    return null;
  }
  function standAt(x, z) {
    const best = bandAt(x, z); if (!best) return null;
    const [u, f] = best, i = Math.round(u), [f0, f1] = fr(i), t = u / (NS - 1);
    if (u < .5 || u > NS - 1.5) return null;
    if (f < f0) return null;
    if (f >= f1) return y0 + Hof(t);
    return y0 + rowH(Math.min(NROW - 1, Math.floor((f - f0) / (f1 - f0) * NROW)), t);
  }
  // 背后的楼梯：从走道顶上贴着挡墙往东下，宽 1.8 米、每级 0.3 米
  const STAIRS = aisleI.map(i => {const j = Math.min(NS - 1, i + 2), dx = T[j][0] - T[i][0], dz = T[j][1] - T[i][1], l = Math.hypot(dx, dz), sx = dx / l, sz = dz / l;
    let ox = sz, oz = -sx; if (ox * (T[i][0] - B[i][0]) + oz * (T[i][1] - B[i][1]) < 0) {ox = -ox; oz = -oz;}   // 垂直于挡墙、朝外
    const H = Hof(tt(i)), n = Math.max(2, Math.round(H / RISE)); return {x: T[i][0] + ox * .25, z: T[i][1] + oz * .25, sx, sz, ox, oz, H, n, run: .3, w: 1.8};});
  const stairAt = (x, z) => {for (const s of STAIRS) {const dx = x - s.x, dz = z - s.z, a = dx * s.sx + dz * s.sz, o = dx * s.ox + dz * s.oz;
    if (o < 0 || o > s.w || a < -.3 || a > s.n * s.run) continue; const k = Math.min(s.n - 1, Math.max(0, Math.floor(a / s.run))); return y0 + s.H * (1 - (k + 1) / s.n) + (k === s.n - 1 ? 0 : 0);} return null;};
  ctx.surfaces.push(standAt, stairAt);
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (x < sbb[0] - 6 || x > sbb[2] + 6 || z < sbb[1] - 6 || z > sbb[3] + 6) return false; if (stairAt(x, z) != null) return false; const h = standAt(x, z); return h != null && h > y + .75;});

  // 跑道、球场、看台上不长树（城市地块里的行道树 / 绿地树）
  const SMALL = {a: 107.6, b: 1.6, L: 58, W: 38};                             // 七人制：长边南北（沿 v）
  const inSite = (x, z) => {if (x < sbb[0] - 10 || x > sbb[2] + 10 || z < sbb[1] - 10 || z > C0[1] + 60) return false; const [a, b] = AB(x, z);
    if (rOf(a, b) < ROUT + 3) return true; if (Math.abs(a - SMALL.a) < 24 && Math.abs(b - SMALL.b) < 34) return true; if (a < -40 && a > -120 && b > -30 && b < 20) return true; const q = bandAt(x, z); return !!q && q[1] > -.05 && q[1] < 1.02;};
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => (x>161&&x<429&&z>712&&z<799)||inSite(x, z) || !!(prev && prev(x, z, sc));}
  const out = {C: C0, ang: ANG, track: {L: LS, R: RIN, lanes: NL, laneW: LW}, field: {a: FA, L: FL, W: FW}, stand: {rows: NROW, rise: RISE, T, B, aisles: aisleI}, standAt, stairAt, stairs: STAIRS};
  ctx.xianchang = out;
  build().catch(e => console.error('上弦场', e));
  return out;

  async function build() {
    const HAS = {goal: !!(await loadProp(ctx, 'sport_soccer_goal'))}, GOALS = [];   // 生图建模的球门模型（到了就用，没到用下面的几何体）
    const scene = ctx.scene, G = [];
    const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals(); const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
    const push = (g, c) => G.push(col(g, c));
    const flat = (pts, y, c) => {const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); g.translate(0, y, 0); push(g, c);};
    const tri = (arr, c) => {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); push(g, c);};
    const quad = (p0, p1, p2, p3, c) => tri([...p0, ...p1, ...p2, ...p0, ...p2, ...p3], c);   // 逆时针（从法线那边看）
    const box = (w, h, d, x, y, z, ry, c) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); push(g, c);};
    // 跑道外沿一圈（b>0 南）
    const stad = (r, n = 64) => {const o = []; for (let i = 0; i <= n; i++) {const th = -PI / 2 + i / n * PI; o.push(P(LS / 2 + r * Math.cos(th), r * Math.sin(th)));}
      for (let i = 0; i <= n; i++) {const th = PI / 2 + i / n * PI; o.push(P(-LS / 2 + r * Math.cos(th), r * Math.sin(th)));} return o;};
    const strip = (L, w, y, c, closed = true) => {const n = L.length, arr = [];
      const nrm = i => {const a = L[(i - 1 + n) % n], b = L[(i + 1) % n]; let dx = b[0] - a[0], dz = b[1] - a[1]; if (!closed && i === 0) {dx = L[1][0] - L[0][0]; dz = L[1][1] - L[0][1];} if (!closed && i === n - 1) {dx = L[n - 1][0] - L[n - 2][0]; dz = L[n - 1][1] - L[n - 2][1];} const l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l];};
      for (let i = 0; i < (closed ? n : n - 1); i++) {const j = (i + 1) % n, ni = nrm(i), nj = nrm(j), h = w / 2;
        const p0 = [L[i][0] - ni[0] * h, y, L[i][1] - ni[1] * h], p1 = [L[i][0] + ni[0] * h, y, L[i][1] + ni[1] * h], p2 = [L[j][0] + nj[0] * h, y, L[j][1] + nj[1] * h], p3 = [L[j][0] - nj[0] * h, y, L[j][1] - nj[1] * h];
        arr.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2);}
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) {const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) {const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t);} g.computeVertexNormals();}
      push(g, c);};

    // ===== 1. 铺地：看台底边以内、跑道南边外 2 米、西头空场（浅色水泥）=====
    {const S = []; for (let a = 126; a >= -42.2; a -= 12) S.push(P(a, 45.5)); for (let k = 0; k <= 6; k++) {const th = k / 6 * PI / 2; S.push(P(-LS / 2 - 45.5 * Math.sin(th), 45.5 * Math.cos(th)));} S.push(P(-108, 10));
      flat([...B, ...S], y0 + .03, '#d8d0bf');}
    // ===== 2. 跑道（连同两头弯道里的半圆）一整块红 =====
    flat(stad(ROUT + .4), y0 + .05, '#a2443a');
    // 分道线（白）、内沿白色路牙、起终点线
    for (let k = 0; k <= NL; k++) strip(stad(RIN + k * LW, 72), k === 0 ? .2 : .07, y0 + .062, k === 0 ? '#eeeae0' : '#f4f1ea');
    {const [x0_, z0_] = P(-LS / 2, -RIN), [x1_, z1_] = P(-LS / 2, -ROUT); strip([[x0_, z0_], [x1_, z1_]], .12, y0 + .064, '#ffffff', false);}
    // 200 米起点（南直道西头）也画一道
    {const [x0_, z0_] = P(LS / 2, RIN), [x1_, z1_] = P(LS / 2, ROUT); strip([[x0_, z0_], [x1_, z1_]], .08, y0 + .064, '#f4f1ea', false);}
    // 西头弯道里两块草三角（卫星图）
    for(const side of [-1,1])flat([P(-56.3,side*5.1),P(-56.3,side*25.3),P(-69.5,side*5.1)],y0+.076,'#4a8a3e');

    // ===== 3. 草皮：贴图画修剪条纹和场地线 =====
    const grassTex = (Lm, Wm, field, art) => {const k = 19, [c, q] = ctx.cv ? ctx.cv(Lm * k, Wm * k) : (() => {const c = document.createElement('canvas'); c.width = Lm * k; c.height = Wm * k; return [c, c.getContext('2d')];})();
      const ns = art ? 1 : 14; for (let i = 0; i < ns; i++) {q.fillStyle = art ? '#3c7a3c' : (i % 2 ? '#4a8a3e' : '#427f37'); q.fillRect(i * Lm * k / ns, 0, Lm * k / ns + 1, Wm * k);}
      for (let i = 0; i < 2500; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '20,50,15' : '120,170,90'},.08)`; q.fillRect(Math.random() * Lm * k, Math.random() * Wm * k, 3, 3);}
      const [fl, fw] = field, ox = (Lm - fl) / 2 * k, oy = (Wm - fw) / 2 * k, X = m => ox + m * k, Yy = m => oy + m * k;
      q.strokeStyle = '#f6f6f0'; q.lineWidth = 3.15;
      q.strokeRect(X(0), Yy(0), fl * k, fw * k); q.beginPath(); q.moveTo(X(fl / 2), Yy(0)); q.lineTo(X(fl / 2), Yy(fw)); q.stroke();
      const cr = art ? 6 : 9.15; q.beginPath(); q.arc(X(fl / 2), Yy(fw / 2), cr * k, 0, PI * 2); q.stroke();
      q.fillStyle = '#f6f6f0'; q.beginPath(); q.arc(X(fl / 2), Yy(fw / 2), 3, 0, PI * 2); q.fill();
      const pa = art ? [9, 24] : [16.5, 40.32], ga = art ? [3, 10] : [5.5, 18.32], ps = art ? 8 : 11;
      for (const s of [0, 1]) {const x0 = s ? fl - pa[0] : 0; q.strokeRect(X(x0), Yy(fw / 2 - pa[1] / 2), pa[0] * k, pa[1] * k);
        const x1 = s ? fl - ga[0] : 0; q.strokeRect(X(x1), Yy(fw / 2 - ga[1] / 2), ga[0] * k, ga[1] * k);
        const px = s ? fl - ps : ps; q.beginPath(); q.arc(X(px), Yy(fw / 2), 3, 0, PI * 2); q.fill();
        if (!art) {const a = Math.acos((pa[0] - ps) / 9.15); q.beginPath(); if (s) q.arc(X(px), Yy(fw / 2), 9.15 * k, PI - a, PI + a); else q.arc(X(px), Yy(fw / 2), 9.15 * k, -a, a); q.stroke();}}
      for (const [cx_, cy_, a0] of [[0, 0, 0], [fl, 0, PI / 2], [fl, fw, PI], [0, fw, PI * 1.5]]) {q.beginPath(); q.arc(X(cx_), Yy(cy_), 1 * k, a0, a0 + PI / 2); q.stroke();}
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
    const grassPlane = (Lm, Wm, field, art, a, b, rotLong) => {const m = new THREE.MeshStandardMaterial({map: grassTex(Lm, Wm, field, art), roughness: .95}); m.userData.noToy = true;
      const g = new THREE.PlaneGeometry(Lm, Wm); g.rotateX(-PI / 2); const me = new THREE.Mesh(g, m); const [x, z] = P(a, b); me.name = art ? "上弦场 · 七人制" : "上弦场 · 十一人制"; me.position.set(x, y0 + .075, z); me.rotation.y = -ANG + (rotLong ? -PI / 2 : 0); me.receiveShadow = true; scene.add(me); return me;};
    grassPlane(103, 67, [FL, FW], false, FA, 0, false);
    flat([[-20,-31],[20,-31],[20,31],[-20,31]].map(([a,b])=>P(SMALL.a+a,SMALL.b+b)), y0 + .055, '#3c7a3c');
    grassPlane(61, 40, [SMALL.L, SMALL.W], true, SMALL.a, SMALL.b, true);

    // ===== 4. 球门：白门柱 + 后撑 + 网 =====
    const NETS = [];
    const goal = (a, b, dirA, dirB, w, h, dep) => {   // (dirA, dirB)：从球门朝场内的方向（a、b 坐标里）
      const [gx, gz] = P(a, b), fx = ux * dirA + vx * dirB, fz = uz * dirA + vz * dirB, rx = -fz, rz = fx, ry = Math.atan2(rx, rz);
      if (HAS.goal) {GOALS.push({x: gx, y: y0, z: gz, ry: Math.atan2(fx, fz), sx: w / 7.32, sy: h / 2.44, sz: dep / 2}); return {x: gx, z: gz};}
      const at = (s, d) => [gx + rx * s - fx * d, gz + rz * s - fz * d];
      for (const s of [-w / 2, w / 2]) {const [x, z] = at(s, 0); box(.12, h, .12, x, y0 + h / 2, z, ry, '#f7f6f0'); const [xb, zb] = at(s, dep); box(.06, h * .75, .06, xb, y0 + h * .375, zb, ry, '#dcdcd4');
        const [xm, zm] = at(s, dep / 2); const g = new THREE.BoxGeometry(.06, .06, Math.hypot(dep, h * .25)); g.rotateX(Math.atan2(h * .25, dep)); g.rotateY(Math.atan2(-fx, -fz)); g.translate(xm, y0 + h * .875, zm); push(g, '#dcdcd4');
        const [xg, zg] = at(s, dep / 2); const g2 = new THREE.BoxGeometry(.05, .05, dep); g2.rotateY(Math.atan2(-fx, -fz)); g2.translate(xg, y0 + .03, zg); push(g2, '#dcdcd4');}
      {const [x, z] = at(0, 0); box(w + .12, .12, .12, x, y0 + h, z, ry, '#f7f6f0'); const [xb, zb] = at(0, dep); box(w, .06, .06, xb, y0 + h * .75, zb, ry, '#dcdcd4'); box(w, .05, .05, xb, y0 + .03, zb, ry, '#dcdcd4');}
      // 网：顶、后、两边（世界坐标四边形，一起合成一个半透明网格）
      const c = (s, d, y) => [...at(s, d).slice(0, 1), y0 + y, at(s, d)[1]];
      const Q = (p0, p1, p2, p3, uw, vh) => NETS.push([p0, p1, p2, p3, uw, vh]);
      Q(c(-w / 2, 0, h), c(w / 2, 0, h), c(w / 2, dep, h * .75), c(-w / 2, dep, h * .75), w, dep);
      Q(c(-w / 2, dep, h * .75), c(w / 2, dep, h * .75), c(w / 2, dep, 0), c(-w / 2, dep, 0), w, h * .75);
      for (const s of [-w / 2, w / 2]) Q(c(s, 0, h), c(s, dep, h * .75), c(s, dep, 0), c(s, 0, 0), dep, h);
      return {x: gx, z: gz};};
    goal(FA - FL / 2, 0, 1, 0, 7.32, 2.44, 2.2); goal(FA + FL / 2, 0, -1, 0, 7.32, 2.44, 2.2);
    goal(SMALL.a, SMALL.b - SMALL.L / 2, 0, 1, 5, 2, 1.5); goal(SMALL.a, SMALL.b + SMALL.L / 2, 0, -1, 5, 2, 1.5);
    if (GOALS.length) placeProp(ctx, 'sport_soccer_goal', GOALS);
    if (NETS.length) {const [c, q] = (() => {const c = document.createElement('canvas'); c.width = c.height = 64; return [c, c.getContext('2d')];})();
      q.clearRect(0, 0, 64, 64); q.strokeStyle = 'rgba(255,255,255,.95)'; q.lineWidth = 3; for (let i = 0; i <= 64; i += 16) {q.beginPath(); q.moveTo(i, 0); q.lineTo(i, 64); q.stroke(); q.beginPath(); q.moveTo(0, i); q.lineTo(64, i); q.stroke();}
      const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      const pos = [], uv = []; for (const [p0, p1, p2, p3, uw, vh] of NETS) {const U = uw / .12, V = vh / .12; pos.push(...p0, ...p2, ...p1, ...p0, ...p3, ...p2); uv.push(0, V, U, 0, U, V, 0, V, 0, 0, U, 0);}
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const m = new THREE.MeshStandardMaterial({map: tx, transparent: true, alphaTest: .3, side: THREE.DoubleSide, roughness: .8}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'xsc_nets'; scene.add(me);}

    // ===== 5. 看台 =====
    const P3 = (p, y) => [p[0], y0 + y, p[1]];
    const STONE = ['#e8dfcc', '#e6d8c1', '#e0d3c3', '#eddfc9'], WALK = '#cab9a0', AIS = '#f4d498';
    const nosing = [];
    const riser = ['#d9c8b2','#ebd6bd','#e4ceba','#efdcc6'];
    for (let i = 0; i < NS - 1; i++) {
      const j = i + 1, [fa0, fb0] = fr(i), [fa1, fb1] = fr(j), ti = tt(i), tj = tt(j), ais = inAisle(i) && inAisle(j);
      // 跑道边的平沿
      quad(P3(B[i], .02), P3(B[j], .02), P3(lerp(B[j], T[j], fa1), .02), P3(lerp(B[i], T[i], fa0), .02), '#cbc3b1');
      for (let k = 0; k < NROW; k++) {
        const gi0 = fa0 + (fb0 - fa0) * k / NROW, gi1 = fa0 + (fb0 - fa0) * (k + 1) / NROW, gj0 = fa1 + (fb1 - fa1) * k / NROW, gj1 = fa1 + (fb1 - fa1) * (k + 1) / NROW;
        const hi = rowH(k, ti), hj = rowH(k, tj), hi0 = k ? rowH(k - 1, ti) : 0, hj0 = k ? rowH(k - 1, tj) : 0;
        const a0 = lerp(B[i], T[i], gi0), a1 = lerp(B[j], T[j], gj0), b0 = lerp(B[i], T[i], gi1), b1 = lerp(B[j], T[j], gj1);
        quad(P3(a0, hi), P3(a1, hj), P3(b1, hj), P3(b0, hi), ais ? AIS : STONE[(3 * k + Math.floor(i / 3)) % 4]);         // 台面
        // 石阶上沿较浅。顶边随两端高度同比收窄，避免退到地面以下。
        const grain = ((i >> 1) + k + Math.floor(i / 5)) % 4;
        const v0 = hi - (hi - hi0) * .19, v1 = hj - (hj - hj0) * .19;
        quad(P3(a0, hi0), P3(a1, hj0), P3(a1, v1), P3(a0, v0), ais ? '#cc9949' : riser[grain]);
        nosing.push(...P3(a0,v0),...P3(a1,v1),...P3(a1,hj),...P3(a0,v0),...P3(a1,hj),...P3(a0,hi));
      }
      const c0 = lerp(B[i], T[i], fb0), c1 = lerp(B[j], T[j], fb1), H0 = Hof(ti), H1 = Hof(tj);
      quad(P3(c0, H0), P3(c1, H1), P3(T[j], H1), P3(T[i], H0), WALK);                          // 顶上走道
      quad(P3(T[i], H0), P3(T[j], H1), P3(T[j], -.3), P3(T[i], -.3), '#b9b09c');              // 背后挡墙（朝外）
      // 白栏杆：两道横杆 + 每 2 米一根立柱
      if (H0 > .6 || H1 > .6) {const o = (p, q, d) => {const dx = p[0] - q[0], dz = p[1] - q[1], l = Math.hypot(dx, dz); return [p[0] - dx / l * d, p[1] - dz / l * d];};
        const r0 = o(T[i], B[i], .15), r1 = o(T[j], B[j], .15), L = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]), ry = Math.atan2(r1[0] - r0[0], r1[1] - r0[1]), mx = (r0[0] + r1[0]) / 2, mz = (r0[1] + r1[1]) / 2, Hm = (H0 + H1) / 2;
        if (!(inAisle(i) && Math.abs(i - aisleI.find(a => Math.abs(i - a) <= 1)) === 0)) {const g = new THREE.BoxGeometry(.07, .07, L + .05); g.rotateY(ry); g.translate(mx, y0 + Hm + 1.0, mz); push(g, '#f2efe8'); const g2 = new THREE.BoxGeometry(.06, .06, L + .05); g2.rotateY(ry); g2.translate(mx, y0 + Hm + .5, mz); push(g2, '#f2efe8');}
        if (i % 2 === 0) box(.09, 1.05, .09, r0[0], y0 + H0 + .52, r0[1], ry, '#f2efe8');}
    }
    tri(nosing,'#fff5e5');
    // 两头的端面（渐矮到 0，补个侧封）
    // 走道：中间一根扶手
    for (const ai of aisleI) {for (let k = 0; k < NROW; k++) {const [fa, fb] = fr(ai), f = fa + (fb - fa) * (k + .5) / NROW, p = lerp(B[ai], T[ai], f), h = rowH(k, tt(ai)); box(.06, .9, .06, p[0], y0 + h + .45, p[1], 0, '#9aa0a6');}
      {const p0 = lerp(B[ai], T[ai], fr(ai)[0]), p1 = lerp(B[ai], T[ai], fr(ai)[1]), H = Hof(tt(ai)), L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], H), g = new THREE.BoxGeometry(.05, .05, L);
        g.rotateX(-Math.atan2(H, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]))); g.rotateY(Math.atan2(p1[0] - p0[0], p1[1] - p0[1])); g.translate((p0[0] + p1[0]) / 2, y0 + H / 2 + .9, (p0[1] + p1[1]) / 2); push(g, '#9aa0a6');}}
    // 背后的楼梯
    for (const s of STAIRS) {const ry = Math.atan2(s.sx, s.sz);
      for (let k = 0; k < s.n; k++) {const h = s.H * (1 - (k + 1) / s.n) + .001, cx = s.x + s.sx * (k + .5) * s.run + s.ox * s.w / 2, cz = s.z + s.sz * (k + .5) * s.run + s.oz * s.w / 2; if (h > .01) box(s.w, h, s.run + .02, cx, y0 + h / 2, cz, ry, k % 2 ? '#c6bfad' : '#cfc8b7');}
      const L = s.n * s.run, cx = s.x + s.sx * L / 2 + s.ox * (s.w + .05), cz = s.z + s.sz * L / 2 + s.oz * (s.w + .05), g = new THREE.BoxGeometry(.06, .06, Math.hypot(L, s.H)); g.rotateX(Math.atan2(s.H, L)); g.rotateY(ry); g.translate(cx, y0 + s.H / 2 + .9, cz); push(g, '#f2efe8');}

    {const gm = mergeGeometries(G); const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85}); m.userData.noToy = true; const me = new THREE.Mesh(gm, m); me.name = 'xianchang'; me.receiveShadow = true; me.castShadow = true; scene.add(me); out.mesh = me;}
    // 原地城市里的小楼块压在看台上的藏掉
    if (ctx.city && ctx.city.hideAt) for (let i = 4; i < NS; i += 8) {const m = lerp(B[i], T[i], .5); ctx.city.hideAt(m[0], m[1], 9);}

    // ===== 6. 人 =====
    const FK = makeFolk(THREE), hash = n => {const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s);};
    // 看台上坐着的学生：两三个一伙，面朝球场
    const sitters = [];
    for (let g = 0; g < 34; g++) {
      const i = Math.floor(10 + hash(g) * (NS - 20)); if (aisleI.some(a => Math.abs(i - a) < 4)) continue;
      const k = 1 + Math.floor(hash(g + 50) * (NROW - 3)), n = 1 + Math.floor(hash(g + 90) * 3);
      for (let q = 0; q < n; q++) {const ii = Math.min(NS - 2, i + q * .35 | 0) + 0, [fa, fb] = fr(ii), f = fa + (fb - fa) * (k + .42) / NROW, base = lerp(B[ii], T[ii], f), dx = T[ii + 1][0] - T[ii][0], dz = T[ii + 1][1] - T[ii][1], dl = Math.hypot(dx, dz);
        const x = base[0] + dx / dl * q * .75, z = base[1] + dz / dl * q * .75, h = rowH(k, tt(ii)); if (h < 1) continue;
        sitters.push({x, y: y0 + h - .46, z, ry: Math.atan2(C0[0] - x, C0[1] - z) + (hash(g * 7 + q) - .5) * .5, v: g * 3 + q});}
    }
    const SIT = sitters.length ? FK.crowd(scene, sitters, 'sit') : null;
    // 跑步的人
    const NR = 26, RUN = []; for (let i = 0; i < NR; i++) RUN.push({x: C0[0], y: y0 - 5, z: C0[1], ry: 0, v: 60 + i * 5});
    const RC = FK.crowd(scene, RUN, 'stand');
    const RS = RUN.map((_, i) => ({s: hash(i + 3) * 400, lat: .4 + Math.floor(hash(i + 7) * 4) * LW + hash(i + 9) * .5, sp: 2.4 + hash(i + 11) * 1.6, ph: hash(i) * 6, on: false, act: hash(i + 13)}));
    const lap = (s, r) => {const Pr = 2 * LS + 2 * PI * r; s = ((s % Pr) + Pr) % Pr;   // 同 sports.js：南直道往东跑，逆时针
      if (s < LS) return [P(-LS / 2 + s, r), [ux, uz]];
      if (s < LS + PI * r) {const th = (s - LS) / r; return [P(LS / 2 + r * Math.sin(th), r * Math.cos(th)), [ux * Math.cos(th) - vx * Math.sin(th), uz * Math.cos(th) - vz * Math.sin(th)]];}
      if (s < 2 * LS + PI * r) return [P(LS / 2 - (s - LS - PI * r), -r), [-ux, -uz]];
      const th = (s - 2 * LS - PI * r) / r; return [P(-LS / 2 - r * Math.sin(th), -r * Math.cos(th)), [-ux * Math.cos(th) + vx * Math.sin(th), -uz * Math.cos(th) + vz * Math.sin(th)]];};
    const mday = () => {const c = ctx.game && ctx.game.clock ? ctx.game.clock() : null; return c == null ? 12 * 60 : ((c % 1440) + 1440) % 1440;};
    const want = m => m >= 360 && m < 480 ? .8 : m >= 1080 && m < 1260 ? .85 : m >= 480 && m < 1080 ? .25 : m >= 1260 && m < 1380 ? .3 : .05;
    const sitWant = m => m >= 420 && m < 1290 ? 1 : m >= 1290 && m < 1380 ? .4 : 0;
    let acc = 0, lastSit = -1, tAll = 0;
    (ctx.onFrame = ctx.onFrame || []).push(dt => {
      dt = Math.min(dt || 0, .1); tAll += dt; const cam = ctx.camera && ctx.camera.position; if (!cam) return;
      if (Math.abs(cam.x - C0[0]) > 600 || Math.abs(cam.z - C0[1]) > 600) return;
      acc -= dt; const m = mday();
      if (acc <= 0) {acc = 1; const w = want(m); RS.forEach(r => {r.on = r.act < w;});
        const sw = sitWant(m) > 0; if (SIT && (sw ? 1 : 0) !== lastSit) {lastSit = sw ? 1 : 0; for (const im of SIT.ims) im.visible = sw;}}
      RS.forEach((r, i) => {if (!r.on) {if (r.shown !== false) {RC.set(i, C0[0], y0 - 8, C0[1], 0, .01); r.shown = false;} return;}
        r.s += r.sp * dt; r.ph += r.sp * dt * 2.3; const [[x, z], [dx, dz]] = lap(r.s, RIN + r.lat);
        RC.set(i, x, y0 + .06 + Math.abs(Math.sin(r.ph)) * .07, z, Math.atan2(dx, dz)); r.shown = true;});
    });
    out.people = {sit: sitters.length, run: NR, RS, RC, SIT};
    console.log(`上弦场：跑道 6 道 400 米、球场 ${FL}×${FW}、七人制 1 块、球门 4 个、看台 ${NROW} 级（截面 ${NS}）、坐着的学生 ${sitters.length}、跑步的人 ${NR}`);
  }
}
