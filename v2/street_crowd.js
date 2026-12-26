// 路人怎么走（生图建模 2026-12-18，任务书_1218_路人动作.md 第 4～7 条）：左右散开、迎面让一下、两个人并排边走边说、路边长椅坐一会儿、步子和样子
// 只改「人站在路的哪一侧、朝哪、步子走到哪」，不增加人数；路线、红灯、躲车、撞人仍归 street.js / street_rhythm.js / pedestrian_impact.js。动作本身在 street_walk.js
// p 上的字段：off 想走的横向位置，lat 现在的横向位置，dodge 临时让开，ph 步子走到哪（0～2π，和近处骨骼人同一个算法），move 走动程度，sty 样子，st 样子的份量，mate / lead 并排的两个人，sit 坐长椅
import {gaitOf, stepGait, RIG_GAIT, STYLE} from './street_walk.js?v=1012';
const {abs, min, max, hypot, sin, cos, atan2, sign, floor, random, exp, PI} = Math, TAU = PI * 2, turn = (a, b) => {const d = a - b; return d - TAU * Math.round(d / TAU);}, len = (a, b) => Math.sqrt(a * a + b * b), clamp = (v, a, b) => max(a, min(b, v));
// 近处骨骼人（street_people.js）也会坐、看手机、驼背了。改成 false：没人去坐长椅，走近时先收掉这些样子
export const RIG_READY = true;

// 迎面或者前面慢的人挡着：该往哪边让。返回想去的横向位置，null = 不用让。lo / hi 这条路左右能走到哪
export function sidestep(p, list, lo, hi) {
  let best = 3.8, hit = null; const me = p.off + (p.dodge || 0);
  for (const q of list) {if (q === p || q.mate === p || q.lead === p || q.sit) continue; const ahead = (q.s - p.s) * p.dir, face = q.dir !== p.dir, slow = q.v < p.v - .12 || (q.move ?? 1) < .4; if (ahead <= .05 || ahead >= best || !face && !slow) continue; if (abs((q.lat ?? q.off) - me) < (q.mate || p.mate ? 1.05 : .66)) {best = ahead; hit = q;}}
  if (!hit) return null; const w = hit.lat ?? hit.off, gap = p.mate || hit.mate ? 1.1 : .74, d = me - w;
  let side = abs(d) > .2 ? sign(d) : -p.dir, to = w + side * gap;   // 正对着就各自往自己右手边让
  if (to < lo || to > hi) {to = w - side * gap; if (to < lo || to > hi) to = clamp(w + side * gap, lo, hi);}
  return to;
}
// 一条路上左右错开：试几个位置，挑离别人最远的
export function spreadOff(list, lo, hi, rnd = random) {let to = 0, far = -1; for (let k = 0; k < 5; k++) {const o = lo + (hi - lo) * rnd(); let d = 9; for (const q of list) d = min(d, abs((q.off ?? 0) - o)); if (d > far) {far = d; to = o;}} return to;}

export function makeCrowd(ctx, {lanes, ground, posAt, peds, looks, rig = RIG_READY}) {
  let camX = 0, camZ = 0, clock = 0, next = 0, budget = 0, wait = null; const benches = [], groups = new Map(), G = 24;
  // 车道网格：路宽要往外放时先看离车道够不够远
  let grid = null; const key = (x, z) => floor(x / G) * 100003 + floor(z / G);
  function laneGrid() {grid = new Map(); for (const l of lanes) for (let s = 0; s <= l.len; s += 6) {const [x, z] = posAt(l, s), k = key(x, z); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(x, z);}}
  const nearLane = (x, z, r) => {const i = floor(x / G), j = floor(z / G); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {const L = grid.get((i + a) * 100003 + j + b); if (L) for (let k = 0; k < L.length; k += 2) if ((L[k] - x) ** 2 + (L[k + 1] - z) ** 2 < r * r) return true;} return false;};
  // 这条路左右各能走多宽：原来的半宽起，离车道远、没挡、地面平才往外放，最多 1.9 米。每帧只算几条，没算到先用原来的
  function limits(P) {
    if (P.hi !== undefined) return P; const w = P.w || .5; if (budget <= 0) return {lo: -w, hi: w}; budget--; P.lo = -w; P.hi = w;
    if (P.cross || P.role || P.ys || P.y !== undefined || P.len < 3 || w < .6) return P; if (!grid) laneGrid();
    const at = [.15, .5, .85].map(t => posAt(P, P.len * t)); for (const sd of [-1, 1]) for (let o = w + .4; o <= 1.95; o += .4) {let ok = true;
      for (const [x, z, a] of at) {const u = x + cos(a) * o * sd, v = z - sin(a) * o * sd, y = ground(u, v); if (y < .6 || abs(y - ground(x, z)) > .1 || nearLane(u, v, 4.2) || ctx.blocked?.(u, v, y + .15)) {ok = false; break;}}
      if (!ok) break; if (sd < 0) P.lo = -o; else P.hi = o;}
    return P;
  }
  const on = P => peds.filter(q => q.p === P);
  function dress(p) {
    p.mate = p.lead = p.sit = null; p.ex = p.ez = p.phx = p.fw = p.dodge = p.dodgeT = p.lat = 0; p.dodgeTo = null; p.s0 = p.s; p.near = true; p.bearing = undefined;
    const o = looks[p.m], age = o.age, n = p.person ?? 0; p.big = p.sc * (o.w || 1) * (age === 'kid' ? .81 : age === 'elder' ? .95 : 1); p.skirt = /skirt|pleated/.test(o.distantBottom || ''); p.long = o.distantBottom === 'longskirt' ? 8 : 0;
    p.sty = age === 'elder' ? STYLE.elder : age === 'kid' ? STYLE.kid : p.bag || n % 5 === 2 ? STYLE.bag : n % 9 === 4 ? STYLE.phone : n % 7 === 3 ? STYLE.hurry : STYLE.plain; p.want = p.sty; p.st = 1; p.seed = (n % 97) * .37;
    if (!p.p.cross) p.v *= p.sty === STYLE.elder ? .7 : p.sty === STYLE.hurry ? 1.14 : p.sty === STYLE.phone ? .84 : 1;
    p.ph = random() * PI * 2; p.move = 1; p.wg = gaitOf(p.big, p.v, p.sty, p.skirt); p.sitAt = clock + 6 + random() * 50;
  }
  // 新来一个人：左右找空一点的位置；偶尔跟上一个人凑成一对（人数不变，只是走到一起）
  function born(p) {
    dress(p); const P = p.p, L = limits(P), age = looks[p.m].age;
    if (!P.cross && !P.role) {p.off = spreadOff(on(P).filter(q => q !== p), L.lo + .1, L.hi - .1);
      if (wait && wait.m !== p.m && peds.includes(wait) && !wait.mate && !wait.sit && !wait.impact && age !== 'elder') {join(wait, p); wait = null;} else if (age === 'adult' && p.sty !== STYLE.phone && p.sty !== STYLE.hurry && L.hi - L.lo > 1.4 && P.len > 12 && (p.person ?? 0) % 6 === 1) wait = p;}
    p.lat = p.off; p.dodge = 0; p.dodgeTo = null; const [x, z, a] = posAt(p.p, p.s); p.x = x + cos(a) * p.lat; p.z = z - sin(a) * p.lat;
  }
  function join(a, b) {const L = limits(a.p); b.p.occupied?.delete(b.slot); b.p = a.p; const oc = a.p.occupied ??= new Set(); let i = 0; while (oc.has(i)) i++; oc.add(i); b.slot = i;   // 换到同一条路上；person、长相不变
    a.mate = b; b.lead = a; b.s = a.s; b.dir = a.dir; b.v = a.v; a.off = clamp(a.off, L.lo + .05, L.hi - .95); a.lat = a.off; b.off = a.off + .84; b.lat = b.off; b.wg = gaitOf(b.big, b.v, b.sty, b.skirt); talk(a, b);}
  // 说话的样子：同伴在自己身子的哪一侧
  function talk(a, b) {for (const [p, q] of [[a, b], [b, a]]) if (looks[p.m].age === 'adult') p.want = (q.off - p.off) * p.dir > 0 ? STYLE.talkL : STYLE.talkR;}
  function part(p) {const q = p.mate || p.lead; if (!q) return; for (const o of [p, q]) {o.mate = o.lead = null; const a = looks[o.m].age; o.want = a === 'elder' ? STYLE.elder : a === 'kid' ? STYLE.kid : STYLE.plain;} q.sitAt = clock + 30;}
  const gone = p => {part(p); if (p.sit) {p.sit.b.by[p.sit.i] = null; p.sit = null;} if (wait === p) wait = null;};

  // ---- 长椅：street.js 摆路边家具时登记 ----
  const bench = (x, z, yaw, y) => {if (!benches.some(b => abs(b.x - x) < .3 && abs(b.z - z) < .3)) {benches.push({x, z, yaw, y, by: [null, null]}); if (benches.length > 400) benches.shift();}};
  function seat(p) {
    if (!rig || p.mate || p.lead || p.p.cross || p.p.ys || p.impact || ctx.weather?.rain > .1 || ctx.streetPeople?.chat?.talking === p) return;
    for (const b of benches) {if (abs(b.x - p.x) > 3.2 || abs(b.z - p.z) > 3.2 || abs(b.y - p.y) > .4) continue; const i = b.by[0] ? 1 : 0; if (b.by[i]) continue; const u = i ? .42 : -.42, fx = sin(b.yaw), fz = cos(b.yaw), sx = b.x + fz * u, sz = b.z - fx * u;
      if (ctx.blocked?.(sx + fx * .75, sz + fz * .75, p.y)) continue; b.by[i] = p; p.sit = {b, i, st: 0, t: 0, x: sx, z: sz, fx, fz, yaw: b.yaw, long: 14 + random() * 20}; return;}
  }
  // 走过去 0 → 坐下 1 → 起身走回路线 2。返回 true = 位置由这里定
  function seated(p, dt, x, z) {
    const q = p.sit; if (!q) return false; if (p.impact) {gone(p); return false;} q.t += dt; if (ctx.streetPeople?.chat?.talking === p) q.t = min(q.t, q.long - 4); let tx, tz;
    if (q.st === 1) {q.down = min(1, (q.down || 0) + dt * 1.8); const k = q.down * q.down * (3 - 2 * q.down), far = .46 - .42 * k; p.x = q.x + q.fx * far; p.z = q.z + q.fz * far; if (q.t > q.long || ctx.weather?.rain > .1) {q.st = 2; q.t = 0;} p.bearing += turn(q.yaw, p.bearing) * min(1, dt * 9); return true;}
    if (q.st === 2 && q.down > 0) {q.down = max(0, q.down - dt * 1.8); const k = q.down * q.down * (3 - 2 * q.down), far = .46 - .42 * k; p.x = q.x + q.fx * far; p.z = q.z + q.fz * far; return true;}
    if (q.st === 0) {tx = q.x + q.fx * .46; tz = q.z + q.fz * .46;} else {tx = x; tz = z;}
    const dx = tx - p.x, dz = tz - p.z, d = hypot(dx, dz), go = min(d, .95 * dt); if (d < .06 || q.t > 9) {if (q.st === 0 && d < .06) {q.st = 1; q.t = 0;} else {q.b.by[q.i] = null; p.sit = null; p.sitAt = clock + 70 + random() * 90;} return true;}
    p.x += dx / d * go; p.z += dz / d * go; p.bearing += turn(atan2(dx, dz), p.bearing) * min(1, dt * 8); return true;
  }

  function begin(dt) {
    clock += dt; budget = 4; const cam = ctx.camera?.position || ctx.__P; if (cam) {camX = cam.x; camZ = cam.z;} if (clock < next) return; next = clock + .16; groups.clear(); const c = ctx.camera?.position || ctx.__P, me = ctx.__P, foot = ctx.getMode?.() === 'walk'; if (!c) return;
    for (const p of peds) if (abs(p.x - c.x) < 60 && abs(p.z - c.z) < 60) {let g = groups.get(p.p); if (!g) groups.set(p.p, g = []); g.push(p);}
    for (const [P, g] of groups) {const L = limits(P); for (const p of g) {if (p.lead || p.impact || p.sit || p.ph === undefined) continue; const hi = L.hi - (p.mate ? .84 : 0); let to = g.length > 1 ? sidestep(p, g, L.lo, max(L.lo, hi)) : null;
        if (to === null && foot && me && abs(me.y - p.y) < 1.5) {const dx = me.x - p.x, dz = me.z - p.z, h = p.bearing || 0, f = dx * sin(h) + dz * cos(h), r = dx * cos(h) - dz * sin(h); if (f > .3 && f < 2.6 && abs(r) < .6) to = clamp(p.off + (p.dodge || 0) - (r >= 0 ? 1 : -1) * p.dir * .75, L.lo, hi);}   // 玩家站在前面：绕一下
        if (to !== null) {p.dodgeTo = to; p.dodgeT = clock + 1.1;} else if (clock > (p.dodgeT || 0)) p.dodgeTo = null;
        if (clock > p.sitAt && !p.atCurb) {p.sitAt = clock + 4; if (benches.length && random() < .4) seat(p);}}}
  }
  // 横着挪：每秒最多 0.6 米，往前走着才挪（fw：往前走得多快，0～1）；停下说话、等灯时不许动，不然就是站着滑
  function lateral(p, dt) {const u = p.x - camX, w = p.z - camZ; p.near = u * u + w * w < 4900; p.fw = dt > 0 ? min(1, abs(p.s - p.s0) / dt / .45) : 0; p.s0 = p.s; if (p.lead) {p.lat = p.lead.lat + .84; return p.lat;} const L = p.p, to = p.dodgeTo ?? clamp(p.off, L.lo ?? -9, (L.hi ?? 9) - (p.mate ? .84 : 0)), d = to - p.lat; p.dodge = p.dodgeTo === null || p.dodgeTo === undefined ? 0 : p.dodgeTo - p.off; p.lat += clamp(d, -.6 * dt, .6 * dt) * p.fw; return p.lat;}
  const P2 = [0, 0];
  // 路线拐角、两段接缝会让人横跳一下：把跳的那一截记下来，慢慢走掉
  function smooth(p, x, z, dt, v) {const out = P2; if (p.x === undefined || p.impact || !p.near) {p.ex = p.ez = 0; out[0] = x; out[1] = z; return out;} let ex = p.ex || 0, ez = p.ez || 0; const jx = x + ex - p.x, jz = z + ez - p.z, j = len(jx, jz), ok = (v + .5) * dt + .005; if (j > ok && j < 3.5) {const k = ok / j; ex = p.x + jx * k - x; ez = p.z + jz * k - z;} else if (j >= 3.5) ex = ez = 0; const e = len(ex, ez), cut = min(e, .7 * dt * p.fw); if (e > 0) {ex -= ex / e * cut; ez -= ez / e * cut;} p.ex = ex; p.ez = ez; out[0] = x + ex; out[1] = z + ez; return out;}
  // 位置定了以后：朝向跟着真正走的方向转，步子按真正走过的路程推
  function step(p, x0, z0, dt, path) {
    const dx = p.x - x0, dz = p.z - z0, distance=len(dx,dz);
    const ds=p.impact||p.sit?.down>0||distance>max(.3,dt*7)?0:min(distance,3.2*dt);
    const v=dt>0?ds/dt:0;
    if (!p.near && !p.sit) p.bearing = path; else if (!p.sit && !p.impact) {const to = v > .35 ? atan2(dx, dz) : path; p.bearing = p.bearing === undefined ? path : p.bearing + turn(to, p.bearing) * min(1, dt * 7);}
    // 用实际前进距离累加。折返时不切换脚，绕行或去长椅也不在地面上滑动。
    p.wg.cyc=(p.hurry?.292:RIG_GAIT)*TAU*p.big;
    stepGait(p,p.wg,ds,dt);
    const code = p.sit ? STYLE.plain : p.pauseKind === 'phone' && v < .1 && p.want === STYLE.plain ? STYLE.phone : p.want; if (code !== p.sty) {p.st -= dt * 4; if (p.st <= 0) {p.st = 0; p.sty = code;}} else if (p.st < 1) p.st = min(1, p.st + dt * 4);
  }
  // 骨骼人还没有的样子（驼背、看手机、边走边比划），走近到 17 米前先收掉，切换时不跳（w）
  // 写进实例数据：x 走动（负数 = 坐下的程度），y 半步长，z 样子 + 份量，w 种子
  function write(attr, i, p) {const A = attr.array, k = i * 4, odd = p.sty === STYLE.elder || p.sty === STYLE.phone || p.sty >= STYLE.talkL && p.sty <= STYLE.talkR, w = rig || !odd || !p.near ? 1 : clamp((len(p.x - camX, p.z - camZ) - 17) / 7, 0, 1); A[k] = p.sit?.down > 0 ? -p.sit.down : p.move; A[k + 1] = min(p.wg.half, .32); A[k + 2] = p.sty + p.long + p.st * .9 * w; A[k + 3] = p.seed;}
  return {born, gone, begin, bench, lateral, smooth, seated, step, write, limits, part, benches, get clock() {return clock;}};
}
