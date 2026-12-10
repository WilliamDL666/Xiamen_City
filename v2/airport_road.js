// ---------- 进机场岛的车道（地编 2026-12-05，总策划「存着的问题」第 10 条）----------
// 纯数据，不画东西：main.js 拉 street.json 时把这里的车道并进同一份数据（车流 street.js、导航 ride.js 都读它），小地图读 ctx.mapRoads / ctx.mapLand，路面由 airport.js 画。
// 路线：城里那条南北主路（2026-12-10 北扩后是 OSM 机场路，车道 r=2781 往北、r=2782 往南；原来是 r=211 / 2019）在北边界外断头，从断头处接着往北进岛（双向 4 车道，进岛 60 米内从主路的车道位置慢慢并到标准车道），
//   到航站楼西南角进一圈单行环路（2 车道）：先沿后面往东 → 绕到航站楼门口往西（门口那条右手边就是楼：出发层落客车道）→ 回到路口出岛。环路中间是停车场。
// 坐标照 airport.js 的机场坐标系（原点、跑道方向两处一样）：r 沿跑道往东北、n 往东南朝航站楼 / 城里。
export const AIRPORT_FRAME = {O: [2755.9, -8812.4], RD: [.766, -.643]};   // 12-10 再挪：顺着海堤往外 75 米（往北 70、往西 27），西南角离城区护岸 81 米   // 2026-12-10 地图北扩：机场岛从 (3000, −6950) 挪到这里
// street.json：OSM 机场路往北两条车道（r 2781）的终点、往南两条车道（r 2782）的起点（北扩拼接 tools/v2/north_merge.py 在 z −8247 截断）；各自靠路中间的那条在前
const MAIN_IN = [[2990.3, -8245.8], [2994.9, -8244.3]], MAIN_OUT = [[2982.8, -8244.9], [2979.4, -8243.3]];
// 连城海堤（2026-12-10 北扩返修：北界外是海，岛和城区之间是一条顺着 OSM 机场路的海堤）：机场坐标里中线 a → b、半宽 hw；a 在岛南边 n = 470，b 伸进城区北界（z −7960）里 30 米
export const CAUSEWAY = {a: [-149.3, 470], b: [-297.1, 902.7], hw: 24};   // 岛顺着海堤挪了，b 在城里那头世界坐标不变（换算到新原点）
// 点 (r, n) 在不在海堤上（pad：往外多算几米）；t 是沿中线的位置 0…1
export function inCauseway(r, n, pad = 0) {const {a, b, hw} = CAUSEWAY, dx = b[0] - a[0], dn = b[1] - a[1], l2 = dx * dx + dn * dn, t = ((r - a[0]) * dx + (n - a[1]) * dn) / l2;
  if (t < -.02 || t > 1) return false; const px = a[0] + dx * t, pn = a[1] + dn * t; return Math.hypot(r - px, n - pn) <= hw + pad;}

export function airportRoads() {
  const {O, RD} = AIRPORT_FRAME, rl = Math.hypot(...RD), rx = RD[0] / rl, rz = RD[1] / rl, nx = -rz, nz = rx;
  const W = (r, n) => [O[0] + rx * r + nx * n, O[1] + rz * r + nz * n];
  const L = (x, z) => {const dx = x - O[0], dz = z - O[1]; return [dx * rx + dz * rz, dx * nx + dz * nz];};
  // 折线按 1 米重采样（拐角倒圆）
  const dense = (pts, fil = 14) => {const P = [pts[0]];
    for (let k = 1; k < pts.length - 1; k++) {const a = pts[k - 1], b = pts[k], c = pts[k + 1], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), t = Math.min(fil, l1 / 2, l2 / 2);
      const p1 = [b[0] + (a[0] - b[0]) / l1 * t, b[1] + (a[1] - b[1]) / l1 * t], p2 = [b[0] + (c[0] - b[0]) / l2 * t, b[1] + (c[1] - b[1]) / l2 * t];
      for (let j = 0; j <= 10; j++) {const u = j / 10, w0 = (1 - u) ** 2, w1 = 2 * u * (1 - u), w2 = u * u; P.push([w0 * p1[0] + w1 * b[0] + w2 * p2[0], w0 * p1[1] + w1 * b[1] + w2 * p2[1]]);}}
    P.push(pts[pts.length - 1]);
    const out = [P[0]]; let acc = 0; for (let k = 1; k < P.length; k++) {const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = 1 - acc; while (s <= l) {out.push([a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]); s += 1;} acc = (acc + l) % 1;}
    if (Math.hypot(out[out.length - 1][0] - P[P.length - 1][0], out[out.length - 1][1] - P[P.length - 1][1]) > .3) out.push(P[P.length - 1]); return out;};
  // 沿中线偏移：lat(i) 正 = 行进方向右手边（机场坐标里右手 = 方向顺时针转 90°：(dr, dn) → (−dn, dr)）
  const offset = (C, lat) => C.map((p, i) => {const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dr = (b[0] - a[0]) / l, dn = (b[1] - a[1]) / l, o = typeof lat === 'function' ? lat(i, C.length) : lat; return [p[0] - dn * o, p[1] + dr * o];});
  const sm = (a, b, x) => {const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t);};

  // ---- 进岛路中线（机场坐标）：从主路断头往北，拐进航站楼西南角的路口 J ----
  const J = [-140, 418];
  const S0 = [L(...MAIN_IN[0]), L(...MAIN_IN[1]), L(...MAIN_OUT[0]), L(...MAIN_OUT[1])];
  const start = [(S0[0][0] + S0[1][0] + S0[2][0] + S0[3][0]) / 4, (S0[0][1] + S0[1][1] + S0[2][1] + S0[3][1]) / 4];
  const ACC = dense([start, [-158, 488], [-148, 455], J], 16);
  // 每条车道起点在主路车道上的横向位置（相对进岛路中线，右手为正）
  const latOf = p => {const a = ACC[0], b = ACC[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dr = (b[0] - a[0]) / l, dn = (b[1] - a[1]) / l; return (p[0] - a[0]) * (-dn) + (p[1] - a[1]) * dr;};
  const LANES = [];
  const lane = (pts, v, r) => LANES.push({p: pts.map(([a, b]) => W(a, b).map(q => +q.toFixed(2))), v, r});
  // 进岛（往北）两条：从主路车道终点接上，60 米内并到 1.75 / 5.25
  [[S0[0], 1.75], [S0[1], 5.25]].forEach(([p, std], k) => {const l0 = latOf(p); lane([p, ...offset(ACC, (i) => l0 + (std - l0) * sm(0, 60, i)).slice(2)], 11, 990001 + k);});
  // 出岛（往南）两条：反着走，最后 60 米并回主路往南车道的起点
  {const R = ACC.slice().reverse(); [[S0[2], 1.75], [S0[3], 5.25]].forEach(([p, std], k) => {const l0 = -latOf(p), n = R.length; const pts = offset(R, (i) => std + (l0 - std) * sm(n - 60, n - 1, i)); pts.splice(pts.length - 2, 2, p); lane(pts, 11, 990003 + k);});}
  // ---- 单行环路（从路口 J 起，后面往东 → 东头绕下来 → 门口往西 → 回路口）----
  const LOOP = dense([J, [-110, 420], [95, 420], [118, 400], [112, 368], [85, 356], [-80, 356], [-112, 372], [-136, 404], J], 12);
  for (const o of [-1.75, 1.75]) lane(offset(LOOP, o), 6, o < 0 ? 990005 : 990006);
  // 停车场里一条通道（给导航：开到停车场）
  const PARK = {r0: -62, r1: 62, n0: 366, n1: 408};
  const AISLE = dense([[-100, 420], [-100, 387], [70, 387], [70, 420]], 6);
  lane(AISLE, 4, 990007);

  // ---- 小地图：路（等级照 map.json：1 主干、2 次干、3 支路、4 小路）、机场岛陆地 ----
  const toW = C => C.filter((_, i) => i % 3 === 0 || i === C.length - 1).map(([a, b]) => W(a, b).map(q => Math.round(q)));
  const mapRoads = [[2, toW(ACC)], [3, toW(LOOP)], [4, toW(AISLE)]];
  const ring = [[-640, -120], [640, -120], [640, 470], [-640, 470]].map(([a, b]) => W(a, b).map(q => Math.round(q)));
  const {a: ca, b: cb, hw} = CAUSEWAY, cl = Math.hypot(cb[0] - ca[0], cb[1] - ca[1]), pr = -(cb[1] - ca[1]) / cl * hw, pn = (cb[0] - ca[0]) / cl * hw;
  const cring = [[ca[0] + pr, ca[1] + pn - 12], [cb[0] + pr, cb[1] + pn], [cb[0] - pr, cb[1] - pn], [ca[0] - pr, ca[1] - pn - 12]].map(([a, b]) => W(a, b).map(q => Math.round(q)));
  const mapLand = [[ring], [cring]];
  return {frame: {O, r: [rx, rz], n: [nx, nz]}, W, L, ACC, LOOP, AISLE, PARK, J, lanes: LANES, mapRoads, mapLand, causeway: CAUSEWAY, inCauseway, curb: {n0: 352, n1: 355.5, r0: -62, r1: 62}};
}
