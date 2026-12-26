// 道路精修，通用生成（地编 2026-12-18，任务书 docs/任务书_1218_小路精修.md；样板页 tools/v2/qa_path.html 用的也是这份）
// 一条路 = data/refine_paths.json 里一项（tools/v2/refine_data.mjs 给中线和类型自动量出来）：
//   street：车道沥青 → 路缘石 → 设施带（绿带、树、灯、街具）→ 人行道加盲道 → 绿篱 / 楼前铺装 → 草；中间有分隔带就种三角梅
//   sea：海堤压顶和栏杆 → 5 米石板带 → 绿带 → 步道（路缘石、大板）→ 草、树
// 只换样子和地面高度：车道、车流、导航、楼和护栏的挡人位置不动。两头 3 米处横一条石条收口，外面是旧路。?oldpath 看原来的
import * as PK from './path_kit.js?v=1012';
import {paintLevel} from './anime.js?v=1012';
import {groundFill} from './ground_fill.js?v=1012';
const FADE = 6, WALK_W = 4, FLAT = 6.3, SLOPE = .75;   // 人行道 4 米 + 绿篱 1.3 米 + 1 米过渡是平的，再往外山坡按 37° 草坡起
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, {min, max, abs, floor, round, sin, cos, hypot, PI} = Math;
const mark = (P, a = 1, b = 1) => {const U = P[P.length - 1].u; for (const p of P) p.f = min(1, a ? p.u / FADE : 1, b ? (U - p.u) / FADE : 1); return P;};   // 两头收口；全城那批切成段的，段和段接着的那头不收
const TR_R = .25, LAMP_R = .15, FU_R = .3;   // 盲道躲东西时当它们多粗（qa_tactile.mjs 用同一套）
const acc0 = () => ({pos: [], nrm: [], puv: [], part: [], fa: [], ix: []}), runs = (P, ok) => {const out = []; let r = null; P.forEach((p, i) => {if (ok(p, i)) {if (!r) out.push(r = []); r.push(p);} else r = null;}); return out.filter(q => q.length > 2);};

// ---------- 量好的线变成能查的：离哪条路缘多远、地面削到多平 ----------
export function layout(D, raw) {
  const L = {D, type: D.type};
  if (D.type === 'street') {
    L.sides = D.sides.map(s => {const fwd = s.sd > 0, ca = (fwd ? D.capA : D.capB) ?? 1, cb = (fwd ? D.capB : D.capA) ?? 1, P = mark(PK.line(fwd ? s.p : [...s.p].reverse(), 1), ca, cb), o = fwd ? s.o : [...s.o].reverse(); P.forEach(p => {p.o = o[min(o.length - 1, round(p.u / 2))]; if (D.auto && p.o[2] === 'C' && p.o[1] < 1.5) p.kr = min(1, (p.o[0] + p.o[1] - .08) / 4);});   // 窄岛：整条断面按岛宽收窄，不压到对面车道
      if (D.auto) {const K = P.map(p => p.kr ?? 1); for (let i = 1; i < K.length; i++) K[i] = min(K[i], K[i - 1] + .05); for (let i = K.length - 2; i >= 0; i--) K[i] = min(K[i], K[i + 1] + .05); P.forEach((p, i) => {if (K[i] < 1) p.kr = K[i];});}
      const find = PK.nearest(P, 15), U = P[P.length - 1].u, Y = P.map(p => raw(p.x, p.z)); for (let k = 0; k < 2; k++) for (let i = 1; i + 1 < Y.length; i++) Y[i] = (Y[i - 1] + 2 * Y[i] + Y[i + 1]) / 4; return {P, U, find, Y, fa: ca ? FADE : -3, fb: cb ? FADE : -3};});
    L.roads = D.roads.map(r => ({w: r.w, P: mark(PK.line(r.p, 1))})); L.med = D.med && {P: mark(PK.line(D.med.p, 1)), h: D.med.h}; L.foot = (D.foot || []).map(f => mark(PK.line(f, 1)));
    const q = {};
    // 削平：只管人行道、设施带、绿篱这一条；高出来的往外收成草坡，低下去的填平不超过 0.5 米。两头 10 米慢慢放开
    L.flat = (x, z, h) => {for (const s of L.sides) {const r = s.find(x, z, q); if (!r || r.v < -.6) continue; const e = min(1, r.u / 10, (s.U - r.u) / 10); if (e <= 0) continue; const c = s.Y[r.i] + .02 * min(r.v, 5), out = max(0, r.v - FLAT) * SLOPE, t = c + out, b = c - .04 - max(0, r.v - 4.6) * SLOPE;
      if (h > t) h += (t - h) * e; else if (h < b && r.v < 9) h += min(.5, b - h) * e;} return h;};
    if (D.auto) L.flat = (x, z, h) => h;   // 全城那批边走边建，地形早就建好了，不削
    const v0 = D.auto ? -.8 : -9, v1 = D.auto ? 6 : 11;   // 全城那批只管人行道这一条，车道、分隔带上的树不动
    L.ours = (x, z, a = 0) => L.sides.some(s => {const r = s.find(x, z, q); return r && r.u > a && r.u < s.U - a && r.v > v0 && r.v < v1;});
    L.cut = (x, z) => L.sides.some(s => {const r = s.find(x, z, q); return r && r.u > s.fa + 2.5 && r.u < s.U - s.fb - 2.5 && r.v > -.7 && r.v < (D.auto ? max(4.4, s.P[r.i].o[0] + .3) * (s.P[r.i].kr ?? 1) : 4.4);});
  } else if (D.type === 'sea' && !D.quay) {   // 全城那批海边步道：只有步道，海堤、栏杆不动
    L.path = mark(PK.line(D.path, 1), D.capA ?? 1, D.capB ?? 1); L.fp = PK.nearest(L.path, 27); L.flat = (x, z, h) => h; L.ours = L.cut = L.quayCut = () => false; L.sink = () => null;
  } else if (D.type === 'sea') {
    L.quay = mark(PK.line(D.quay, 1)); L.path = mark(PK.line(D.path, 1)); const fq = PK.nearest(L.quay, 8), fp = PK.nearest(L.path, 27), UQ = L.quay[L.quay.length - 1].u, q = {}; L.fq = fq; L.fp = fp;
    L.flat = (x, z, h) => h;
    L.ours = (x, z) => !!fp(x, z, q); L.cut = () => false;
    L.quayCut = (x, z) => {const r = fq(x, z, q); return !!r && r.d < 1.5 && r.u > 3.2 && r.u < UQ - 3.2;};                  // 旧的栏杆、石板带、压顶让开（墙和挡人的不动）
    // 地形网格跨过海堤的三角形会从墙里戳出来（白三角）：离墙 2.6 米内的顶点收到水下，上面有 5 米石板带盖着
    L.sink = (x, z) => {const r = fq(x, z, q); return r && r.d < 2.6 && r.u > -3 && r.u < UQ + 3 ? -1.22 : null;};
  } else {L.flat = (x, z, h) => h; L.ours = L.cut = () => false;}   // lane、park（Codex 的 path_refine_lanes.js）：有 prep(D, raw, L) 就让它补
  const BL = (D.bld || []).map(p => [p, p.reduce((b, [x, z]) => [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)], [1e9, 1e9, -1e9, -1e9])]);
  // 离楼不到 m 米（楼里面也算）
  L.built = (x, z, m = 0) => BL.some(([p, b]) => {if (x < b[0] - m || z < b[1] - m || x > b[2] + m || z > b[3] + m) return false; let c = false, d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [x0, z0] = p[i], [x1, z1] = p[j], dx = x1 - x0, dz = z1 - z0, t = max(0, min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x0 + dx * t - x, z0 + dz * t - z)); if ((z0 > z) !== (z1 > z) && x < dx * (z - z0) / dz + x0) c = !c;} return c || d < m;});
  // 步道半宽 2.6 米碰到墙的地方，那一侧收到墙根外 10 厘米，前后慢慢放开
  if (L.path) for (const [k, sd] of [['kl', -1], ['kr', 1]]) {const P = L.path, K = P.map(p => {for (let v = .9; v < 2.75; v += .05) if (L.built(p.x + p.nx * v * sd, p.z + p.nz * v * sd, .1)) return min(1, (v - .05) / 2.6); return 1;}); for (let i = 1; i < K.length; i++) K[i] = min(K[i], K[i - 1] + .08); for (let i = K.length - 2; i >= 0; i--) K[i] = min(K[i], K[i + 1] + .08); P.forEach((p, i) => {p[k] = K[i];});}
  const pts = D.line || D.path, bb = pts.reduce((b, [x, z]) => [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)], [1e9, 1e9, -1e9, -1e9]); L.box = [bb[0] - 30, bb[1] - 30, bb[2] + 30, bb[3] + 30]; L.mid = [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 24];
  return L;
}

// ---------- 建 ----------
// 建一段是一个生成器：中间 yield 几次，全城那批每帧只走几毫秒（install 里排队）；样板路、样板页一口气走完
let MDC = null, INAME = new Map(); const run = it => {let r; while (!(r = it.next()).done); return r.value;}, seedOf = D => {const p = (D.line || D.path)?.[0]; return D.auto && p ? 1 + abs(round(p[0] * 7 + p[1] * 13)) % 99991 : 0;};   // 全城那批：面多的小件（单车、雨水箅、井盖）用实例化，一种模型只存一份
function tools(E, L, seed) {
  const {THREE, ctx, ground} = E, g = new THREE.Group(), st = new PK.Stuff(THREE), MD = MDC || (MDC = PK.models(THREE), INAME = new Map([['bikeA', '单车'], ['bikeB', '单车 2'], ['drain', '雨水箅'], ['cover', '井盖']].map(([k, n]) => [MDC[k], n])), MDC), R = rng(seed), o = new THREE.Object3D(); g.name = '精修 · ' + L.D.name; const obs = [], lights = [], benches = [];
  const T = {g, st, MD, R, obs, lights, benches, old: [], I: new Map(), keep: (x, z, r = 0) => L.D.keep.some(k => hypot(k[1] - x, k[2] - z) < k[3] + r),
    mesh(geo, m, name, cast = false) {const q = new THREE.Mesh(geo, m); q.name = name; q.receiveShadow = true; q.castShadow = cast; g.add(q); return q;},
    inst(geo, m, arr, name, set, sh = true) {if (!arr.length) return; const im = new THREE.InstancedMesh(geo, m, arr.length); arr.forEach((a, i) => {o.rotation.set(0, 0, 0); set(a, i, im, o); o.updateMatrix(); im.setMatrixAt(i, o.matrix);}); im.castShadow = sh; im.receiveShadow = true; im.name = name; im.computeBoundingSphere(); g.add(im); return im;},
    merge(l) {const n = l.reduce((a, q) => a + q.attributes.position.count, 0), A = ['position', 'normal', 'color'].map(k => [k, new Float32Array(n * 3)]), I = []; let b = 0; for (const q of l) {for (const [k, a] of A) a.set(q.attributes[k].array, b * 3); for (const i of q.index.array) I.push(i + b); b += q.attributes.position.count;} const m = new THREE.BufferGeometry(); for (const [k, a] of A) m.setAttribute(k, new THREE.BufferAttribute(a, 3)); m.setIndex(I); return m;},
    // 摆一件：P 线上 u 处往外 v 米；ob 是挡人的半径、高度
    put(m, P, u, v, dy = 0, turn = 0, ob = null) {const q = PK.at(P, u, v); if (T.keep(q.x, q.z) || T.old.some(t => hypot(t[0] - q.x, t[1] - q.z) < 1.3) || L.built(q.x, q.z, .6)) return null; const nm = L.D.auto && INAME.get(m); if (nm) (T.I.get(m) || T.I.set(m, []).get(m)).push([q.x, T.y(q.x, q.z) + dy, q.z, q.a + turn]); else st.stamp(m, q.x, T.y(q.x, q.z) + dy, q.z, q.a + turn); if (ob) obs.push([q.x, q.z, ...ob]); return q;}, y: ground,
    grass(tufts, flowers) {const tm = PK.tuftMat(ctx), col = new THREE.Color(), tp = ([x, z, s], q) => {q.position.set(x, ground(x, z), z); q.rotation.set(0, (x * 13 + z * 7) % 6.28, 0); q.scale.setScalar(s);}, PET = ['#ffffff', '#ffe27a', '#ffb3cf'];
      T.inst(PK.tuftGeo(THREE), tm, tufts, '草丛', (a, i, im, q) => {tp(a, q); const b = .82 + .36 * R(); im.setColorAt(i, col.setRGB(b, b, b));}, false); T.inst(PK.tuftGeo(THREE, true), tm, flowers, '小花', (a, i, im, q) => {tp(a, q); im.setColorAt(i, col.set(PET[i % 3]));}, false);},
  }; return T;
}
// 这一段旁边原来的树、街具（city.js 的地块数据；树按它的规矩先筛掉不长的）
let CMAP = null;
function oldStuff(ctx, L) {
  const out = {trees: [], fu: []}, b = L.box, CH = ctx.W?.chunk || 256, C = ctx.city?.chunks; if (!C) return out; CMAP ||= new Map(C.map(c => [c.i + '_' + c.j, c]));
  for (let i = floor(b[0] / CH); i <= floor(b[2] / CH); i++) for (let j = floor(b[1] / CH); j <= floor(b[3] / CH); j++) {const d = CMAP.get(i + '_' + j)?.d; if (!d) continue;
    for (const t of d.t || []) if (t[0] > b[0] && t[0] < b[2] && t[1] > b[1] && t[1] < b[3] && !ctx.noTree?.(t[0], t[1], t[3] || 1)) out.trees.push(t);
    for (const f of d.fu || []) if (f[0] > b[0] && f[0] < b[2] && f[1] > b[1] && f[1] < b[3]) out.fu.push(['杂物', f[0], f[1], .9]);}
  return out;
}
export const buildStreet = (E, L) => run(streetSteps(E, L));
export function* streetSteps(E, L) {
  // 全城那批：数据本来就是 2 米一个点，断面、绿篱也按 2 米拉（面数减半）；种植带的土面不再切 8 份
  const thin = P => L.D.auto && P.length > 3 ? P.filter((p, i) => i % 2 === 0 || i === P.length - 1) : P, sweep = (P, prof, y, acc) => PK.sweep(thin(P), prof, y, acc), BEDA = L.D.auto ? PK.BED(.3, 1.32).map((q, i) => i === 3 ? [...q.slice(0, 5), 2] : q) : PK.BED(.3, 1.32);
  const {THREE, ctx, ground, ink} = E, T = tools(E, L, 4242 + seedOf(L.D)), {R, MD, put, keep} = T, D = L.D, acc = acc0(), accR = acc0(), accF = acc0(), greens = [], covers = [], blooms = [], trees = [], tufts = [], flowers = [];
  // 全城那批：旧行道树、旧路边杂物都留着（远处、近处是同一批，不会走近了才换），不再种新树；人行道中间的旧树补一个方树池，新的小件躲开它们
  if (D.auto) {const o = oldStuff(ctx, L); D.keep = [...(D.keep0 ||= D.keep), ...o.fu]; T.old = o.trees; T.fu = o.fu;}
  for (const r of L.roads) sweep(r.P, [[-r.w / 2 - .02, .016, r.w / 2 + .02, .016, 4, 6]], ground, accR);
  // 步行线在哪几处横穿绿带、绿篱：那里断开
  const gap = s => {const bed = new Uint8Array(s.P.length), hedge = new Uint8Array(s.P.length), q = {}; for (const p of D.peds) {let a = null; for (let i = 1; i < p.p.length; i++) {const [x0, z0] = p.p[i - 1], [x1, z1] = p.p[i], n = max(1, round(hypot(x1 - x0, z1 - z0) * 2)); for (let k = 0; k <= n; k++) {const r = s.find(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, q); if (!r) {a = null; continue;} if (a && abs(r.v - a[0]) > .45 * abs(r.u - a[1]) + .02) for (const [m, lo, hi] of [[bed, -.5, 1.8], [hedge, 3.6, 7]]) if (r.v > lo && r.v < hi) for (let j = max(0, r.i - 2); j <= min(m.length - 1, r.i + 2); j++) m[j] = 1; a = [r.v, r.u];}}}
    s.P.forEach((p, i) => {for (const [m, v] of [[bed, .8], [hedge, 5]]) if (keep(p.x + p.nx * v, p.z + p.nz * v) || p.u < s.fa + 1 || p.u > s.U - s.fb - 1) m[i] = 1;}); return {bed, hedge};};
  for (const [si, s] of L.sides.entries()) {
    const {P, U} = s, G = gap(s), seed = 11 + si * 36, q0 = {};
    // 全城那批：盲道离旧树、灯杆、杂物不到 0.6 米的那一段绕开（能挪的旧东西 refine_auto 已挪到设施带，见 city.js 的 moves）
    if (D.auto) {const ob = [], add = (x, z, r) => {const q = s.find(x, z, {}); if (q && q.d < 8 && q.u > 0 && q.u < U) ob.push({u: q.u, v: q.v, r});}; for (const t of T.old) add(t[0], t[1], TR_R); for (const l of D.lamps) add(l[0], l[1], LAMP_R); for (const f of T.fu) add(f[1], f[2], FU_R);
      PK.tacShift(P, ob); sweep(P, PK.WALK0, ground, acc); PK.sweepTac(thin(P), ground, acc);} else sweep(P, PK.WALK, ground, acc);
    for (const i of [s.fa > 0 ? 4 : -1, s.fb > 0 ? P.length - 7 : -1]) if (i >= 0) sweep(P.slice(i, i + 3), [[2.4, .176, 3, .176, 6]], ground, acc);
    // 设施带：灯杆和街具站在留口里，留口之间是连续绿带，每段两棵树（间距约 7 米）
    yield; const lamps = D.lamps.map(l => [s.find(l[0], l[1], {}), l]).filter(([r]) => r && r.d < 3.4).map(([r]) => r.u).sort((a, b) => a - b), ls = lamps.length ? lamps : [U / 2], M = []; for (let u = ls[0]; u > -20; u -= 15.6) M.unshift(u);
    for (let i = 1; i <= ls.length; i++) {const a = ls[i - 1], b = ls[i] ?? a + 31.2, n = max(1, round((b - a) / 15.6)); for (let k = 1; k <= n; k++) M.push(a + (b - a) * k / n);} while (M[M.length - 1] < U) M.push(M[M.length - 1] + 15.6);
    M.forEach((m, i) => {
      for (const p of runs(P, (p, k) => p.u > m + 1.7 && p.u < (M[i + 1] ?? m + 15.6) - 1.7 && !G.bed[k])) {const a = p[0].u, b = p[p.length - 1].u; if (b - a < 3) continue; sweep(p, BEDA, ground, acc); covers.push(PK.hedge(THREE, thin(p), .81, .74, (x, z) => ground(x, z) + .18, .34, seed + i));
        if (!D.auto) for (const u of b - a > 9 ? [a + 2.4, b - 2.4] : [(a + b) / 2]) trees.push([P, u, .81, .98 + R() * .16]);}
      if (m < s.fa + 1 || m > U - s.fb - 1 || G.bed[round(m)]) return; const y = .17;
      if (ls.some(l => abs(l - m) < .5)) i % 2 ? put(MD.bin, P, m + 1.05, .85, y, PI, [.4, 1.1]) : put(MD.hydrant, P, m + 1.05, .85, y, PI, [.25, .8]); else if (i % 2) put(MD.cabinet, P, m, .82, y, PI, [.45, 1.5]); else for (let k = -1; k < 2; k++) put(k ? MD.bikeA : MD.bikeB, P, m + k * .8, .78, y, .72, [.35, 1.1]);});
    yield; for (let u = 9; u < U - 8; u += 23) put(MD.drain, P, u, -.26, .03); for (let u = 13; u < U - 8; u += 37) put(MD.cover, P, u, -2.1, .02);
    // 人行道外侧：靠楼铺到墙根，其余矮路缘加绿篱；平的地方隔一段开口放树池和长椅
    const pocket = new Map(); yield; for (let u = max(FADE, s.fa) + 6; u < U - max(FADE, s.fb) - 6; u += 19) {const k = round(u), a = PK.at(P, u, 4), b = PK.at(P, u, 7); if ([-2, -1, 0, 1, 2].every(j => !G.hedge[k + j] && P[k + j].o[2] !== 'B' && P[k + j].o[1] > 3.2) && abs(E.raw(a.x, a.z) - E.raw(b.x, b.z)) < .3) pocket.set(k, u);}
    const inP = i => [-2, -1, 0, 1, 2].some(j => pocket.has(i + j));
    if (D.auto) for (const p of runs(P, p => p.o[0] > 4.3 && p.o[2] !== 'C' && p.u > 1 && p.u < U - 1)) {const w = min(...p.map(q => q.o[0])); sweep(p, [[4, .17, w, .17, 5, 2], [w, .17, w, -.1, 1]], ground, acc);}   // 比 4 米宽的人行道铺满
    for (const p of runs(P, (p, k) => p.o[2] === 'B' && p.o[1] < 7 && p.o[1] > .4 && p.u > 1 && p.u < U - 1)) {const e = min(...p.map(q => q.o[1])), w = D.auto ? max(4, min(...p.map(q => q.o[0] > 4.3 ? q.o[0] : 4))) : 4; sweep(p, [[w, .165, w + e + .25, .165, 9, 2]], ground, acc);}
    for (const p of runs(P, (p, k) => !G.hedge[k] && p.o[2] !== 'B' && p.o[1] + p.o[3] > 1.4 && !inP(k) && !(D.auto && p.o[0] > 4.3))) {   // 宽人行道已铺满，外侧不再种绿篱（不占人走的地方）
     if (p.length < 4) continue; sweep(p, [[4.12, -.1, 4.12, .14, 1], [4.12, .14, 4.24, .14, 1], [4.24, .14, 4.24, -.1, 1]], ground, acc); greens.push(PK.hedge(THREE, thin(p), 4.78, .8, ground, .78, p[0].u));}
    for (const [k, u] of pocket) {sweep(P.slice(k - 2, k + 3), [[4, .13, 7, .13, 9, 2], [7, .13, 7, -.1, 1]], ground, acc); const q = put(MD.bench, P, u + .6, 5.7, .13, PI, [.5, .95]); if (q) T.benches.push([q.x, q.z, q.a + PI, ground(q.x, q.z) + .13]); if (!D.auto) {put(MD.square, P, u - 1.1, 6.1, .12); trees.push([P, u - 1.1, 6.1, .9]);}}
    // 后面草地上的树，离楼、步道远一点
    if (!D.auto) for (let u = 12; u < U - 8; u += 13) {const v = 8.6 + R() * 2, q = PK.at(P, u, v), w = P[round(u)].o; if (w[2] === 'B' && w[1] < v + 3.5 || w[1] + w[3] + 1 < v || L.foot.some(F => F.some(f => hypot(f.x - q.x, f.z - q.z) < 3.2)) || keep(q.x, q.z, 1) || L.built(q.x, q.z, 2.6)) continue; trees.push([P, u, v, .95 + R() * .3]);}
    yield; const tuft = (u, v, sc, f) => {const k = round(u); if (G.hedge[k] || P[k]?.o[2] === 'B' || D.auto && (P[k]?.o[0] > 4.3 || P[k]?.o[2] === 'C' || P[k]?.kr < 1)) return; const q = PK.at(P, u, v); for (const F of L.foot) for (const p of F) if (hypot(p.x - q.x, p.z - q.z) < 1.5) return; (f ? flowers : tufts).push([q.x, q.z, sc]);};   // 窄岛外侧是车道，不长草
    for (let u = 8; u < U - 8; u += .22) if (R() < .6 && !inP(round(u))) tuft(u, 4.32 + (R() < .5 ? R() * .12 : .85 + R() * .4), .55 + R() * .5, R() < .06);
    for (const t of T.old) {const r = s.find(t[0], t[1], q0); if (r && r.v > 1.45 && r.v < 4.1 && r.u > 0 && r.u < U) T.st.stamp(MD.square, t[0], ground(t[0], t[1]) + .12, t[1], PK.at(P, r.u, 0).a);}
    if (!D.auto) for (let k = 0; k < U * 5; k++) {const u = 8 + R() * (U - 16), v = 5.6 + R() * 9, q = PK.at(P, u, v); if (v < P[round(u)].o[1] + P[round(u)].o[3] + 4 && sin(q.x * .31) + sin(q.z * .37 + 1) > .3) tuft(u, v, .5 + R() * .5, R() < .16);}
    yield;
  }
  if (L.med) {const {P, h} = L.med, w = u => h[min(h.length - 1, round(u / 2))] || 0; let n = 0; for (const p of runs(P, p => w(p.u) > .5 && !keep(p.x, p.z) && p.u > 1 && p.u < P[P.length - 1].u - 1)) {const b = min(...p.map(q => w(q.u))) - .05; sweep(p, [[-b, .168, b, .168, 7]], ground, acc);} for (const p of runs(P, p => w(p.u) > .78 && !keep(p.x, p.z) && p.u > FADE + 1 && p.u < P[P.length - 1].u - FADE - 1 && p.u % 21 > 1.2)) {if (p.length < 5) continue; const b = min(...p.map(q => w(q.u))) - .16; sweep(p, PK.BED(-b, b, .3, 0), ground, acc); blooms.push(PK.hedge(THREE, thin(p.slice(1), -1), 0, b * 1.5, (x, z) => ground(x, z) + .22, .72, n++));}}
  for (const F of L.foot) {sweep(F, PK.ROAD(1.35), ground, accF); for (const sd of [-1, 1]) for (let u = 0; u < F[F.length - 1].u; u += .2) if (R() > .35) {const q = PK.at(F, u, sd * (1.42 + R() * R() * .5)), r = L.sides.some(s => {const a = s.find(q.x, q.z, {}); return a && a.v < 4.4;}); if (!r) (R() < .06 ? flowers : tufts).push([q.x, q.z, .5 + R() * .55]);}}
  yield; const mat = PK.paveMat(ctx, ink, {value: 3.5}); mat.polygonOffset = false;   // 沥青只高出一点点，要偏移；人行道高出 17 厘米，不要
  T.mesh(PK.paveGeo(THREE, acc), mat, '街道断面'); if (accR.pos.length) T.mesh(PK.paveGeo(THREE, accR), PK.paveMat(ctx, ink, {value: L.roads[0].w / 2}), '沥青'); if (accF.pos.length) T.mesh(PK.paveGeo(THREE, accF), PK.paveMat(ctx, ink, {value: 1.35}), '步道');
  const leaf = PK.leafMat(ctx, {color: '#5d963c'}); if (greens.length + covers.length) T.mesh(T.merge([...greens, ...covers]), leaf, '绿篱', true); if (blooms.length) T.mesh(T.merge(blooms), PK.leafMat(ctx, {color: '#5a9040', bloom: ['#dc3f92', .58]}), '三角梅', true);
  yield; const kd = PK.crown(THREE, 5), set = ([P, u, v, s], i, im, o) => {const q = PK.at(P, u, v); o.position.set(q.x, ground(q.x, q.z) + (v < 5 ? .14 : 0), q.z); o.rotation.set(0, u * 2.4 + v, 0); o.scale.setScalar(s);}; T.inst(kd.leaf, leaf, trees, '树冠', set); T.inst(PK.barkGeo(THREE, kd.bark, '#8f7a62'), PK.stuffMat(ctx, {tree: true, white: true}), trees, '树干', set);
  for (const [P, u, v, s] of trees) {const q = PK.at(P, u, v); T.obs.push([q.x, q.z, .34 * s, 6 * s]);}
  for (const [m, arr] of T.I) T.inst(m, PK.stuffMat(ctx), arr, INAME.get(m), ([x, y, z, a], i, im, o) => {o.position.set(x, y, z); o.rotation.set(0, a, 0);});
  yield; if (T.st.l.length) T.mesh(T.st.join(), PK.stuffMat(ctx), '街具', true); T.grass(tufts, flowers);
  if (!D.auto) for (const [x, z, r] of D.lamps) if (L.ours(x, z, 4)) T.lights.push([x + sin(r) * 1.6, z + cos(r) * 1.6, 10.5, '255,226,186', .8]);
  // 能站的高度：和画出来的一样。树带 0.2、人行道 0.17、口袋 0.13、路面 0.02
  const q = {}; T.floor = (x, z) => {for (const s of L.sides) {const r = s.find(x, z, q); if (r && r.v > 0 && r.v < 4.02 && r.u > 0 && r.u < s.U) return ground(x, z) + .17;} return null;};
  // 地块贴图：人行道外侧那片空灰地补成草；两头宽度慢慢收，不留直边
  T.splat = (g1, sc, x0, z0) => {g1.save(); g1.globalCompositeOperation = 'lighten'; g1.fillStyle = '#0000c8'; for (const s of L.sides) {const e = (p, v) => [(p.x + p.nx * v - x0) * sc, (p.z + p.nz * v - z0) * sc], far = s.P.map(p => {const [, a, n, f] = p.o; return 4 + (n === 'B' ? (a > .4 && a < 7 ? 0 : max(0, a - 1.2)) : n === 'f' ? a + f + 1 : n === 'g' ? min(10, a + 1) : min(10, a)) * min(1, p.u / 14, (s.U - p.u) / 14);}); for (let k = 0; k < 4; k++) for (let i = 1; i + 1 < far.length; i++) far[i] = min(far[i], (far[i - 1] + 2 * far[i] + far[i + 1]) / 4);
    g1.beginPath(); s.P.forEach((p, i) => g1[i ? 'lineTo' : 'moveTo'](...e(p, 3.9))); for (let i = s.P.length - 1; i >= 0; i--) g1.lineTo(...e(s.P[i], far[i])); g1.closePath(); g1.fill();} g1.restore();};
  return T;
}
export const buildSea = (E, L) => run(seaSteps(E, L));
// 简化人行道面：路缘 + 设施带小方砖 + 人行道（盲道照样有），只用于 320 米外到近景细节边缘那一圈；比正式的矮 5～7 厘米，建好的盖在上面不闪
export function* liteSteps(E, L) {
  const {THREE, ground} = E, acc = acc0(); let S1 = performance.now();
  for (const s of L.sides) {const a = s.fa + 2.5, b = s.U - s.fb - 2.5, P = s.P.filter((p, i) => p.u >= a - 1 && p.u <= b + 1 && (i % 2 === 0 || i === s.P.length - 1)); if (P.length < 2) continue;
    const H = P.map(p => {const W = max(4.4, p.o[0] + .3), k = p.kr ?? 1; return [[.02, -.05, .02, .12, 1], [.02, .12, .15, .12, 1], [.15, .1, 1.4, .1, 7], [1.4, .1, W, .1, 5]].map(([v0, h0, v1, h1, part]) => [v0 * k, h0, v1 * k, h1, part, v0, v1]);});
    for (let g = 0; g < 4; g++) {const base = acc.pos.length / 3;
      for (let i = 0; i < P.length; i++) {const p = P[i], [w0, h0, w1, h1, part, v0, v1] = H[i][g], nu = g === 0 ? 0 : 1, nh = g === 0 ? -1 : 0;
        for (const [w, h, v] of [[w0, h0, v0], [w1, h1, v1]]) {const x = p.x + p.nx * w, z = p.z + p.nz * w; acc.pos.push(x, ground(x, z) + h, z); acc.nrm.push(p.nx * nh, nu, p.nz * nh); acc.puv.push(p.u, v); acc.part.push(part); acc.fa.push(1);}
        if (i) {const q = base + i * 2; acc.ix.push(q - 2, q - 1, q, q - 1, q + 1, q);}
        if ((i & 15) === 15 && performance.now() - S1 > 2) {yield; S1 = performance.now();}}}}
  return acc.pos.length ? PK.paveGeo(THREE, acc) : null;
}
export function* seaSteps(E, L) {
  const {THREE, ctx, ground, ink} = E, T = tools(E, L, 977), {R, MD, put} = T, {path, quay, fp, fq} = L, HW = 2.6, acc = PK.sweep(path, PK.ROAD(HW), ground, acc0()), qy = (x, z) => max(2, ground(x, z)), U1 = path[path.length - 1].u, UQ = quay[quay.length - 1].u, trees = [], palms = [], shrubs = [], q0 = {};
  PK.sweep(quay, PK.QUAY, qy, acc); T.mesh(PK.paveGeo(THREE, acc), PK.paveMat(ctx, ink, {value: HW}), '步道和石板带');
  const onQ = fn => {T.y = qy; fn(); T.y = ground;}, putQ = (...a) => {const y = T.y; const q = PK.at(a[1], a[2], a[3]); if (T.keep(q.x, q.z)) return null; T.st.stamp(a[0], q.x, qy(q.x, q.z) + (a[4] || 0), q.z, q.a + (a[5] || 0)); if (a[6]) T.obs.push([q.x, q.z, ...a[6]]); return q;};
  const seat = (q, y) => q && T.benches.push([q.x, q.z, q.a + PI, y + .03]);
  for (let u = 9; u < U1 - 6; u += 24) {const q = put(MD.lamp, path, u, (round(u / 24) % 2 ? 1 : -1) * (HW + .45), 0, 0, [.16, 3.6]); if (q) T.lights.push([q.x, q.z, 9, '255,222,178', .55]);}
  for (let u = 18, k = 0; u < U1 - 8; u += 48, k++) {const q = put(MD.bench, path, u, HW + .6, .03, PI, [.5, .95]); seat(q, q && ground(q.x, q.z)); if (k % 2 === 0) put(MD.bin, path, u + 2.1, HW + .6, 0, PI, [.4, 1.1]);}
  for (let u = 34, k = 0; u < UQ - 8; u += 40, k++) {const q = putQ(MD.bench, quay, u, 4.05, .03, PI, [.5, .95]); seat(q, q && qy(q.x, q.z)); if (k % 2) putQ(MD.bin, quay, u + 2, 4.1, .03, PI, [.4, 1.1]);}
  for (let u = 0; u < UQ; u += 2) putQ(MD.post, quay, u, .18, .34); for (let u = 8; u < UQ - 4; u += 12) {const q = putQ(MD.low, quay, u, 5.45, 0, 0, [.12, .6]); if (q) T.lights.push([q.x, q.z, 5, '255,222,178', .3]);}
  {const y0 = qy(quay[5].x, quay[5].z) + .34, WH = '#f1eee6'; for (const [r, h, c] of [[.045, .86, WH], [.022, .56, '#c9d3d8'], [.022, .28, '#c9d3d8']]) PK.rail(THREE, T.st, quay, .18, y0, r, h, c);}
  for (let u = 12, k = 0; u < U1 - 4; u += 17, k++) trees.push([u, HW + 3.4 + R() * 2.4, .86 + R() * .3, k % 3 === 1]); for (let u = 22; u < U1 - 4; u += 29) trees.push([u, HW + 13 + R() * 5, .9 + R() * .3, R() < .3]);
  const ok = ([u, v]) => {const q = PK.at(path, u, v); return !T.keep(q.x, q.z, 1.5) && ground(q.x, q.z) > 1.5 && !L.built(q.x, q.z, 2.2);}, strip = u => {const q = PK.at(path, u, 0), c = fqFar(q.x, q.z); return c - HW - 5.14;}, fqFar = (x, z) => {let b = 1e9; for (const p of quay) b = min(b, hypot(p.x - x, p.z - z)); return b;};
  for (let u = 5; u < U1 - 3; u += 14) if (strip(u) > 2.2) palms.push([u, -HW - min(2, strip(u) * .5), .86 + R() * .18]);
  for (let u = 7; u < U1 - 7; u += 1.25) {const w = strip(u); if (w < 1.6 || floor(u / 7) % 2) continue; shrubs.push([u + R() * .4, -HW - w * .5 - .25 + (R() - .5) * .5, .8 + R() * .4, R()]);}
  yield; const tr = trees.filter(ok), pl = palms.filter(ok), set = ([u, v, s], i, im, o) => {const q = PK.at(path, u, v); o.position.set(q.x, ground(q.x, q.z), q.z); o.rotation.set(0, u * 2.4, 0); o.scale.setScalar(s);}, bark = PK.stuffMat(ctx, {tree: true});
  for (const bl of [true, false]) {const a = tr.filter(t => t[3] === bl), kd = PK.crown(THREE, bl ? 5 : 23); T.inst(kd.leaf, PK.leafMat(ctx, bl ? {color: '#5f9a3e', bloom: ['#f291b4', .5]} : {color: '#5f9a3e'}), a, bl ? '花树冠' : '树冠', set); T.inst(PK.barkGeo(THREE, kd.bark, '#a58467'), bark, a, '树干', set);}
  T.inst(PK.palm(THREE), PK.stuffMat(ctx, {tree: true, two: true}), pl, '椰子树', set); T.inst(PK.shrubGeo(THREE), PK.leafMat(ctx, {color: '#4f8f3c', bloom: ['#ffc4da', .13]}), shrubs.filter(ok), '灌木', set);
  for (const [u, v, s] of tr) {const q = put(MD.pit, path, u, v); if (q) T.obs.push([q.x, q.z, .34 * s, 6 * s]);} for (const [u, v] of pl) {const q = put(MD.pit, path, u, v); if (q) T.obs.push([q.x, q.z, .22, 6]);}
  if (T.st.l.length) T.mesh(T.st.join(), PK.stuffMat(ctx), '路边小件', true); yield;
  const tufts = [], flowers = [], tuft = (x, z, s, f) => {const c = fp(x, z, q0); if (!c || abs(c.v) < HW + .03 || L.built(x, z, .2)) return; const q = fq(x, z, q0); if (q && q.v < 5.17) return; (f ? flowers : tufts).push([x, z, s]);};
  for (const sd of [-1, 1]) for (let u = 0; u < U1; u += .2) if (R() > .34) {const q = PK.at(path, u, sd * (HW + .05 + R() * R() * .55)); tuft(q.x, q.z, .55 + R() * .6, R() < .055);}
  for (let u = 0; u < UQ; u += .26) if (R() > .4) {const q = PK.at(quay, u, 5.2 + R() * R() * .5); tuft(q.x, q.z, .5 + R() * .55, R() < .05);}
  for (const [u, v] of [...tr, ...pl]) {const q = PK.at(path, u, v); for (let k = 0; k < 20; k++) {const a = R() * 6.28, r = 1.2 + R() * .35; tuft(q.x + cos(a) * r, q.z + sin(a) * r, .6 + R() * .6, R() < .12);}}
  for (let k = 0; k < 900; k++) {const q = PK.at(path, R() * U1, HW + .6 + R() * 15); if (sin(q.x * .31) + sin(q.z * .37 + 1) > .35) tuft(q.x, q.z, .5 + R() * .5, R() < .16);}
  T.grass(tufts, flowers);
  T.floor = (x, z) => {const r = fq(x, z, q0); if (r && r.v > .4 && r.v < 5.1 && r.u > 0 && r.u < UQ) return qy(x, z) + .03; const c = fp(x, z, q0); return c && abs(c.v) < HW && c.u > 0 && c.u < U1 ? ground(x, z) + .03 : null;};
  // 步道两侧的空隙补成草，草铺到路缘脚下；旧的步道色块擦掉，两头 5 米留着
  T.splat = (g1, sc, x0, z0, g2) => {const ln = (g, a, b) => {g.beginPath(); path.forEach(p => {if (p.u >= a && p.u <= U1 - b) g.lineTo((p.x - x0) * sc, (p.z - z0) * sc);}); g.stroke();}; g1.save(); g1.globalCompositeOperation = 'lighten'; g1.strokeStyle = '#0000c8'; g1.lineWidth = 11 * sc; g1.lineJoin = g1.lineCap = 'round'; ln(g1, 5, 5); g1.restore(); g2.save(); g2.globalCompositeOperation = 'source-over'; g2.strokeStyle = '#000'; g2.lineWidth = 4.6 * sc; ln(g2, FADE, FADE); g2.strokeStyle = '#ff0000'; g2.lineWidth = 5.3 * sc; ln(g2, 0, U1 - FADE - 1); ln(g2, U1 - FADE - 1, 0); g2.restore();};
  return T;
}
// 全城那批海边步道：5.2 米步道、两边矮路缘；碰到墙收窄（layout 里的 kl、kr）。旧树留着，压在步道上的补树池；新添的只有椅子、垃圾桶、灌木和草
export function* seaWalkSteps(E, L) {
  const {THREE, ctx, ground, ink} = E, T = tools(E, L, 977 + seedOf(L.D)), {R, MD, put} = T, {path, fp} = L, HW = 2.6, U1 = path[path.length - 1].u, q0 = {}, shrubs = [], tufts = [], flowers = [];
  const o = oldStuff(ctx, L); L.D.keep = [...(L.D.keep0 ||= L.D.keep), ...o.fu]; T.old = o.trees;
  const acc = PK.sweep(path.filter((p, i) => i % 2 === 0 || i === path.length - 1), PK.ROAD(HW), ground, acc0()); for (const i of [L.D.capA ?? 1 ? 3 : -1, L.D.capB ?? 1 ? path.length - 6 : -1]) if (i >= 0) PK.sweep(path.slice(i, i + 3), [[-HW, .1, HW, .1, 6]], ground, acc);
  T.mesh(PK.paveGeo(THREE, acc), PK.paveMat(ctx, ink, {value: HW}), '海边步道'); yield;
  for (const t of T.old) {const r = fp(t[0], t[1], q0); if (r && abs(r.v) < HW + .4 && r.u > 0 && r.u < U1) T.st.stamp(MD.pit, t[0], ground(t[0], t[1]) + .02, t[1], 0);}
  const seat = q => q && T.benches.push([q.x, q.z, q.a + PI, ground(q.x, q.z) + .06]);
  for (let u = 18, k = 0; u < U1 - 8; u += 48, k++) {const sd = k % 2 ? 1 : -1, q = put(MD.bench, path, u, sd * (HW + .6), .03, sd > 0 ? PI : 0, [.5, .95]); seat(q); if (k % 2 === 0) put(MD.bin, path, u + 2.1, sd * (HW + .6), 0, PI, [.4, 1.1]);}
  const free = (x, z, r = 1.6) => !ctx.conradDrive?.(x,z) && !T.keep(x, z, r) && !T.old.some(t => hypot(t[0] - x, t[1] - z) < r + .6) && !L.built(x, z, 1.2) && ground(x, z) > 1.2;
  for (let u = 7; u < U1 - 7; u += 1.3) {if (floor(u / 9) % 3 === 2) continue; for (const sd of [-1, 1]) {const v = sd * (HW + .9 + R() * .6), q = PK.at(path, u + R() * .4, v); if (free(q.x, q.z)) shrubs.push([q.x, q.z, .7 + R() * .35]);}}
  T.inst(PK.shrubGeo(THREE), PK.leafMat(ctx, {color: '#4f8f3c', bloom: ['#ffc4da', .13]}), shrubs, '灌木', ([x, z, s], i, im, q) => {q.position.set(x, ground(x, z), z); q.rotation.set(0, x * 1.7 + z, 0); q.scale.setScalar(s);});
  if (T.st.l.length) T.mesh(T.st.join(), PK.stuffMat(ctx), '路边小件', true); yield;
  for (const sd of [-1, 1]) for (let u = 0; u < U1; u += .2) if (R() > .34) {const q = PK.at(path, u, sd * ((sd < 0 ? path[min(path.length - 1, round(u))].kl : path[min(path.length - 1, round(u))].kr) ?? 1) * (HW + .05 + R() * R() * .55)); if (!ctx.conradDrive?.(q.x,q.z) && !L.built(q.x, q.z, .2)) (R() < .055 ? flowers : tufts).push([q.x, q.z, .55 + R() * .6]);}
  T.grass(tufts, flowers);
  T.floor = (x, z) => {const c = fp(x, z, q0); return c && abs(c.v) < HW && c.u > 0 && c.u < U1 ? ground(x, z) + .03 : null;};
  return T;
}
export const build = (E, L) => (L.type === 'sea' ? buildSea : buildStreet)(E, L);

// ---------- 接进游戏：main.js 在建城之前调 install，各模块只问 ctx 上这几个口 ----------
export async function install(ctx, GF) {
  if (/[?&]oldpath\b/.test(location.search)) return null; const data = await fetch('data/refine_paths.json?v=1012').then(r => r.ok ? r.json() : null).catch(() => null); if (!data) return null; ctx.gnd = await groundFill(ctx);
  const {THREE, scene, ground} = ctx, raw = (x, z) => ground(x, z), LS = data.map(D => layout(D, raw)), inB = (b, x, z) => x > b[0] && z > b[1] && x < b[2] && z < b[3], any = f => (x, z, a) => {for (const L of LS) if (inB(L.box, x, z) && f(L, x, z, a)) return true; return false;};
  const K = {on: {value: 1}, way: {value: 0}, win: {value: new THREE.Vector3(0, 0, 1)}, tex: {value: null}, hw: {value: 2.6}, area: {value: Array.from({length: 4}, (_, i) => new THREE.Vector3(...(LS[i]?.mid || [1e7, 1e7, 1]))) }}, h0 = (x, z) => {const f = GF.f; GF.f = null; const h = ground(x, z); GF.f = f; return h;};
  GF.f = (x, z, h) => {for (const L of LS) if (inB(L.box, x, z)) h = L.flat(x, z, h); return h;};
  ctx.refine = {K, LS, edge: s => PK.edgeShader(s, K), area: {uPk: K.on, uPkA: K.area}, AREA: PK.AREA, cut: any((L, x, z) => L.cut(x, z)), ours: any((L, x, z) => L.ours(x, z)), lamp: any((L, x, z) => L.type === 'street' && L.ours(x, z, 4)), quay: any((L, x, z) => L.quayCut?.(x, z)), sink: (x, z) => {for (const L of LS) if (L.sink && inB(L.box, x, z)) {const y = L.sink(x, z); if (y !== null) return y;} return null;},
    fine: (i, j, CH) => LS.some(L => L.box[0] < (i + 1) * CH && L.box[2] > i * CH && L.box[1] < (j + 1) * CH && L.box[3] > j * CH), splat: (g1, g2, s, x0, z0, SZ) => {for (const q of built) {const b = q.L.box; if (b[0] < x0 + SZ && b[2] > x0 && b[1] < z0 + SZ && b[3] > z0) q.splat(g1, s, x0, z0, g2);}},
    paint: (sh, U) => {Object.assign(sh.uniforms, {tLight: U.tLight, uLB: U.uLB, uPk: K.on, uPkA: K.area}); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPk;').replace('#include <project_vertex>', '#include <project_vertex>\nvPk=(modelMatrix*vec4(transformed,1.)).xz;');
      sh.fragmentShader = `uniform float uNight,uPk;uniform sampler2D tLight;uniform vec4 uLB;varying vec2 vPk;${PK.AREA}\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uNight*(vec3(.086,.081,.071)+uPk*pkArea(vPk)*(.07+.62*texture2D(tLight,(vPk-uLB.xy)/uLB.zw).rgb));');}};
  // 旧人行道的三角形：靠近精修段的切成 2 米以内的小块，贴着削平后的地，压在新铺装底下的去掉
  ctx.refine.split = (a, b, c) => {const R = ctx.refine, M = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; if (![a, b, c, M].some(p => R.ours(p[0], p[1]) || R.near(p[0], p[1]))) return [[a, b, c]]; const out = [], go = (a, b, c) => {const l = [[a, b, c], [b, c, a], [c, a, b]].map(t => [hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]), t]).sort((p, q) => q[0] - p[0])[0];
    // 全城那批以后几乎每块地都有新路：整块都切的直接扔、整块都不切的（边短于 4 米）整块留，只有跨边界的才往下切（原来一律切到 2 米，近景细节重建一次几百毫秒）
    const k = (R.cut(a[0], a[1]) ? 1 : 0) + (R.cut(b[0], b[1]) ? 1 : 0) + (R.cut(c[0], c[1]) ? 1 : 0) + (R.cut((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3) ? 1 : 0);
    if (k === 4 && l[0] < 8) return; if (!k && l[0] < 4) {out.push([a, b, c]); return;}
    if (l[0] < 1.5) {if (k < 2) out.push([a, b, c]); return;} const [p, q, r] = l[1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; go(p, m, r); go(m, q, r);}; go(a, b, c); return out;};
  ctx.refine.near = () => false;   // 全城那批（stream 里换掉）：只用来切旧人行道，不让树、街具让开
  const prev = ctx.noTree; ctx.noTree = (x, z, r) => ctx.refine.ours(x, z) || !!prev?.(x, z, r);
  const built = [], E = {THREE, ctx, ground, raw: h0, ink: paintLevel(ctx)};
  for (const L of LS) {const T = build(E, L); T.L = L; built.push(T); scene.add(T.g); (ctx.lights ||= []).push(...T.lights); ctx.surfaces.push((x, z, y) => inB(L.box, x, z) ? T.floor(x, z) : null);}
  ctx.refine.built = built;
  // 路人的线路原来离路缘 2.2 米、左右各散 1.4 米，会踩进绿带：精修段里往外挪 0.5 米，走在铺装中间，两头 8 米慢慢回到原位
  if (ctx.streetData) ctx.streetData = ctx.streetData.then(d => {const q = {}; for (const l of d?.peds || []) if (!l.cross && l.w > 1.2) for (const p of l.p) for (const L of LS) if (L.sides && inB(L.box, p[0], p[1])) for (const s of L.sides) {const r = s.find(p[0], p[1], q); if (!r || r.v < 1.5 || r.v > 2.75) continue; const e = max(0, min(1, r.u / 8, (s.U - r.u) / 8)), n = s.P[r.i], k = (2.72 - r.v) * e; p[0] += n.nx * k; p[1] += n.nz * k; break;} return d;});
  ctx.refine.ready = () => {for (const T of built) {for (const o of T.obs) ctx.addObs?.(...o); for (const b of T.benches) ctx.streetCrowd?.bench(...b);}};
  // 走远了整段不画
  let t = 0; (ctx.onFrame ||= []).push(dt => {t -= dt || .016; if (t > 0) return; t = .4; const c = ctx.camera.position; for (const T of built) {const d = hypot(c.x - T.L.mid[0], c.z - T.L.mid[1]) - T.L.mid[2]; T.g.visible = d + max(0, c.y - 60) * .5 < 420; for (const m of T.g.children) if (/草丛|小花/.test(m.name)) m.visible = d < 40;}});
  stream(ctx, E);
  return ctx.refine;
}

// ---------- 全城：边走边建边卸（地编 12-18，任务书 docs/任务书_1218_新路铺全城.md）----------
// 数据：data/refine/index.json + <i>_<j>.json（tools/v2/refine_auto.mjs，主路次路、海边步道）＋ data/refine_lanes.json（Codex：老城街巷、公园、小区…，类型 lane、park）
// 两圈：700 米内量好（layout；city.js 建近景细节时旧人行道、旧路缘石按它切掉）；320 米内建网格，建好的并进全城共用的池子（同名同材质一个池子 = 一次绘制）
// 草丛、小花只在 80 米内放进池子。走远了反过来卸。远处不变：还是地块贴图上画的人行道
const QS = new URLSearchParams(typeof location !== 'undefined' ? location.search : ''), RB = 700, RC = 320, RT = 80, HY = 60, BUDGET = +QS.get('pathbud') || 2;   // 试性能用：?pathbud=毫秒 每帧预算，?pathhide 建好不画；页面里 pathStream.nosurf=true 不接地面高度
// 地面高度按 1 米格子记下来、双线性插值（地形本来就是格子插值）：湖边、海边 main.js 的 ground 要查岸线多边形，一次几十微秒；
// 建之前先沿着这一段把要用的格子分几帧算好（每帧 3 毫秒就停），建完扔掉，之后站人的高度还用原来的 ground
let S0 = 0;
const cacheG = g => {const M = new Map(); let off = false; const at = (i, j) => {const k = i * 65536 + j; let h = M.get(k); if (h === undefined) M.set(k, h = g(i, j)); return h;};
  const f = (x, z) => {if (off) return g(x, z); const i = floor(x), j = floor(z), fx = x - i, fz = z - j; return (at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fz) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fz;};
  f.warm = function* (P, v0, v1) {for (const p of P) {for (let v = v0; v <= v1 + .01; v += .9) f(p.x + p.nx * v, p.z + p.nz * v); if (performance.now() - S0 > 3) yield;}};
  f.drop = () => {off = true; M.clear();}; return f;};
const take = (F, n) => {for (let k = 0; k < F.length; k++) {const f = F[k]; if (f[1] >= n) {const s = f[0]; f[0] += n; f[1] -= n; if (!f[1]) F.splice(k, 1); return s;}} return -1;};
const give = (F, s, n) => {F.push([s, n]); F.sort((a, b) => a[0] - b[0]); for (let k = F.length - 1; k > 0; k--) if (F[k - 1][0] + F[k - 1][1] === F[k][0]) {F[k - 1][1] += F[k][1]; F.splice(k, 1);}};
const trim = (F, top) => {const f = F[F.length - 1]; if (f && f[0] + f[1] === top) {F.pop(); return f[0];} return top;};
const upd = (a, o, n) => {if (a.addUpdateRange) a.addUpdateRange(o, n); a.needsUpdate = true;};
const keep = o => {o.frustumCulled = false; o.receiveShadow = true; o.userData.noFarCull = o.userData.metroKeep = true; return o;};
// 普通网格的池子：顶点、下标各一段一段分出去，卸掉的那段下标清零（退化三角形）、留给下一段用
class MeshPool {
  constructor(THREE, scene, m) {this.T = THREE; this.at = Object.entries(m.geometry.attributes).map(([k, a]) => [k, a.itemSize]); this.fv = []; this.fi = []; this.tv = this.ti = this.cv = this.ci = 0;
    this.mesh = keep(new THREE.Mesh(new THREE.BufferGeometry(), m.material)); this.mesh.name = '新路 · ' + m.name; this.mesh.castShadow = false; this.mesh.visible = !QS.has('pathhide'); scene.add(this.mesh);}   // 全城那批不投影：阴影那一遍面数省一半
  grow() {const T = this.T, g0 = this.mesh.geometry, g = new T.BufferGeometry(); let v = this.cv || 16384, i = this.ci || 32768; while (v < this.tv) v = Math.ceil(v * 1.6); while (i < this.ti) i = Math.ceil(i * 1.6);
    for (const [k, n] of this.at) {const a = new Float32Array(v * n), o = g0.attributes[k]; if (o) a.set(o.array); g.setAttribute(k, new T.BufferAttribute(a, n).setUsage(T.DynamicDrawUsage));}
    const I = new Uint32Array(i); if (g0.index) I.set(g0.index.array); g.setIndex(new T.BufferAttribute(I, 1).setUsage(T.DynamicDrawUsage)); this.mesh.geometry = g; g0.dispose(); this.cv = v; this.ci = i;}
  add(geo) {const n = geo.attributes.position.count, idx = geo.index?.array, m = idx ? idx.length : n; let v0 = take(this.fv, n), i0 = take(this.fi, m);
    if (v0 < 0) {v0 = this.tv; this.tv += n;} if (i0 < 0) {i0 = this.ti; this.ti += m;} if (this.tv > this.cv || this.ti > this.ci) this.grow();
    const g = this.mesh.geometry; for (const [k, s] of this.at) {const a = g.attributes[k], src = geo.attributes[k]; if (src && src.itemSize === s) a.array.set(src.array.length > n * s ? src.array.subarray(0, n * s) : src.array, v0 * s); else a.array.fill(k === 'fa' ? 1 : 0, v0 * s, (v0 + n) * s); upd(a, v0 * s, n * s);}
    const I = g.index.array; if (idx) for (let t = 0; t < m; t++) I[i0 + t] = idx[t] + v0; else for (let t = 0; t < m; t++) I[i0 + t] = v0 + t; upd(g.index, i0, m); g.setDrawRange(0, this.ti); return [v0, n, i0, m];}
  remove([v0, n, i0, m]) {const g = this.mesh.geometry; g.index.array.fill(0, i0, i0 + m); upd(g.index, i0, m); give(this.fv, v0, n); give(this.fi, i0, m); this.tv = trim(this.fv, this.tv); this.ti = trim(this.fi, this.ti); g.setDrawRange(0, this.ti);}
  get bytes() {return this.cv * this.at.reduce((a, [, n]) => a + n * 4, 0) + this.ci * 4;}
}
// 实例化的池子（树干、草丛、小花…）：卸掉的那段矩阵清零
class InstPool {
  constructor(THREE, scene, m) {this.T = THREE; this.scene = scene; this.src = m; this.F = []; this.top = this.cap = 0; this.col = !!m.instanceColor; this.im = null;}
  grow() {const T = this.T, o = this.im; let c = this.cap || 512; while (c < this.top) c = Math.ceil(c * 1.6); const im = keep(new T.InstancedMesh(this.src.geometry, this.src.material, c)); im.name = '新路 · ' + this.src.name; im.castShadow = false; im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.instanceMatrix.array.fill(0);
    if (this.col) {im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(c * 3), 3); im.instanceColor.setUsage(T.DynamicDrawUsage);}
    if (o) {im.instanceMatrix.array.set(o.instanceMatrix.array); if (this.col) im.instanceColor.array.set(o.instanceColor.array); this.scene.remove(o); o.dispose();} im.visible = !QS.has('pathhide'); this.scene.add(im); this.im = im; this.cap = c;}
  add(M, C) {const n = M.length / 16; let s = take(this.F, n); if (s < 0) {s = this.top; this.top += n; if (this.top > this.cap) this.grow();} const im = this.im; im.instanceMatrix.array.set(M, s * 16); upd(im.instanceMatrix, s * 16, n * 16);
    if (this.col) {if (C) im.instanceColor.array.set(C, s * 3); else im.instanceColor.array.fill(1, s * 3, (s + n) * 3); upd(im.instanceColor, s * 3, n * 3);} im.count = this.top; return [s, n];}
  remove([s, n]) {const im = this.im; im.instanceMatrix.array.fill(0, s * 16, (s + n) * 16); upd(im.instanceMatrix, s * 16, n * 16); give(this.F, s, n); this.top = trim(this.F, this.top); im.count = this.top;}
  get bytes() {return this.cap * (64 + (this.col ? 12 : 0));}
}
const matKey = m => [m.customProgramCacheKey?.() ?? '', m.type, m.color?.getHexString?.() ?? '', m.userData.bloom?.value?.toArray?.().join() ?? '', m.userData.hw ?? '', m.side, m.vertexColors].join('|');
function stream(ctx, E) {
  const {THREE, scene} = ctx, R = ctx.refine, pools = new Map(), cells = new Map(), CS = 64, live = [], jobs = [], tiles = new Map(), prof = ctx.pathProf = {built: 0, km: 0, jobs: 0, ms: 0, max: 0, steps: 0, log: []};
  let LMOD = null, benchQ = [], acc = 0, inflight = 0, dirty = [], lastRe = 0;   // dirty：刚建好或刚卸掉的段，让 city.js 重建压着的近景细节（旧人行道、旧路缘只在新路建好的地方切，不会露出一圈光地面）
  const S = ctx.pathStream = {pools, live, tiles, jobs, prof, RC, RT};
  const cellKeys = b => {const o = []; for (let i = floor(b[0] / CS); i <= floor(b[2] / CS); i++) for (let j = floor(b[1] / CS); j <= floor(b[3] / CS); j++) o.push(i * 65536 + j); return o;};
  const at = (x, z) => cells.get(floor(x / CS) * 65536 + floor(z / CS));   // 数字键：这个每帧查很多次
  const inB = (b, x, z) => x > b[0] && z > b[1] && x < b[2] && z < b[3];
  R.near = (x, z) => {const s = at(x, z); if (s) for (const pc of s) if (pc.L && inB(pc.L.box, x, z) && pc.L.ours(x, z)) return true; return false;};
  const cut0 = R.cut; R.cut = (x, z) => cut0(x, z) || (() => {const s = at(x, z); if (s) for (const pc of s) if (pc.L && inB(pc.L.box, x, z) && pc.L.cut(x, z)) return true; return false;})();
  ctx.surfaces.push((x, z) => {if (S.nosurf) return null; const s = at(x, z); if (s) for (const pc of s) if (pc.floor && inB(pc.L.box, x, z)) {const y = pc.floor(x, z); if (y !== null) return y;} return null;});
  const dist = (b, x, z) => hypot(max(0, b[0] - x, x - b[2]), max(0, b[1] - z, z - b[3]));
  const addPiece = (D, tile) => {const bb = (D.line || D.path || D.quay || []).reduce((b, [x, z]) => [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)], [1e9, 1e9, -1e9, -1e9]); if (bb[0] > bb[2]) return; const pc = {D, tile, b: bb, lv: 0, busy: false}; live.push(pc); return pc;};
  // 量：layout，登记格子；旧人行道、旧路缘从这时起就切（700 米，近景细节多半还没建，不用反复重建）。320 米外先铺一条简化人行道面（liteSteps）补上
  const layoutOf = pc => {const L = layout(pc.D, E.raw); if (!['street', 'sea'].includes(pc.D.type)) {const f = LMOD?.prep; if (f) Object.assign(L, f(pc.D, E.raw, L) || {});} return L;};
  const open = pc => {pc.L = layoutOf(pc); pc.keys = cellKeys(pc.L.box); for (const k of pc.keys) (cells.get(k) || cells.set(k, new Set()).get(k)).add(pc); pc.lv = 1; dirty.push(pc.L.box);};
  const close = pc => {if (pc.lite) {pc.lite[0].remove(pc.lite[1]); pc.lite = null;} pc.li = null; for (const k of pc.keys || []) {const s = cells.get(k); s?.delete(pc); if (s && !s.size) cells.delete(k);} pc.L = null; pc.keys = null; pc.lv = 0; pc.it = null;};
  const steps = (L) => L.type === 'street' || L.type === 'sea' ? (function* () {const gr = cacheG(E.ground), E2 = {...E, ground: gr};
      if (L.sides) for (const s of L.sides) yield* gr.warm(s.P, -.6, 8); if (L.path) yield* gr.warm(L.path, -4.6, 4.6);
      const T = yield* (L.type === 'street' ? streetSteps(E2, L) : L.D.quay ? seaSteps(E2, L) : seaWalkSteps(E2, L)); gr.drop(); return T;})() : (function* () {const f = L.type === 'park' ? LMOD?.buildPark : LMOD?.buildLane; if (!f) return null; const r = f(E, L); return r && typeof r.next === 'function' ? yield* r : r;})();
  // 建好的一段：网格按「名字 + 材质 + 顶点格式」并进池子；挡人的、长椅只登记一次（重建出来的是同一批）
  const stash = (pc, T) => {pc.h = []; pc.tuft = []; pc.floor = T.floor || null;
    for (const m of T.g.children) {
      if (m.isInstancedMesh) {if (!m.count) continue; const key = 'i|' + m.name + '|' + m.geometry.attributes.position.count + '|' + matKey(m.material) + (m.instanceColor ? '|c' : ''), M = m.instanceMatrix.array.slice(0, m.count * 16), C = m.instanceColor ? m.instanceColor.array.slice(0, m.count * 3) : null;
        let P = pools.get(key); if (!P) pools.set(key, P = new InstPool(THREE, scene, m)); if (/草丛|小花/.test(m.name)) pc.tuft.push([P, M, C]); else pc.h.push([P, P.add(M, C)]);}
      else if (m.isMesh && m.geometry.attributes.position?.count) {const g = m.geometry, key = 'm|' + m.name + '|' + matKey(m.material) + '|' + Object.entries(g.attributes).map(([k, a]) => k + a.itemSize).join() + (m.castShadow ? '|s' : '');
        let P = pools.get(key); if (!P) pools.set(key, P = new MeshPool(THREE, scene, m)); pc.h.push([P, P.add(g)]);}}
    if (!pc.once) {pc.once = true; for (const o of T.obs) ctx.addObs?.(...o); benchQ.push(...T.benches);}
    pc.lv = 2; prof.built++;};
  // 卸：只拿掉新路，简化面留着
  const unbuild = pc => {for (const [P, x] of pc.h || []) P.remove(x); for (const t of pc.tuft || []) if (t[3]) {t[0].remove(t[3]); t[3] = null;} pc.h = pc.tuft = null; pc.floor = null; pc.lv = 1;};
  // 简化面并进「街道断面」那个池子（同一种材质），不多绘制次数
  let liteMat = null; const liteStash = (pc, g) => {liteMat ||= Object.assign(PK.paveMat(ctx, E.ink, {value: 3.5}), {polygonOffset: false}); const m = new THREE.Mesh(g, liteMat); m.name = '街道断面';
    const key = 'm|' + m.name + '|' + matKey(liteMat) + '|' + Object.entries(g.attributes).map(([k, a]) => k + a.itemSize).join(); let P = pools.get(key); if (!P) pools.set(key, P = new MeshPool(THREE, scene, m)); pc.lite = [P, P.add(g)]; g.dispose();};
  // 每帧最多 BUDGET 毫秒：先量后建，近的先来
  const work = () => {const t0 = performance.now(); let n = 0;
    while (jobs.length && performance.now() - t0 < BUDGET) {const pc = jobs[0];
      if (pc.want < 1 || pc.gone) {jobs.shift(); pc.busy = false; pc.it = null; continue;}
      const s0 = performance.now(), log = k => {const t = performance.now() - s0; prof.log.push([k, +t.toFixed(2)]); if (prof.log.length > 400) prof.log.shift();};
      if (pc.lv === 0) {try {open(pc); if (pc.D.auto && pc.L.sides) pc.li = liteSteps(E, pc.L);} catch (e) {console.error('新路铺全城：量这一段出错', pc.D.name, pc.b, e); close(pc); pc.dead = true; jobs.shift(); pc.busy = false; continue;} n++; log('量'); continue;}
      if (pc.li) {let r; S0 = performance.now(); try {r = pc.li.next();} catch (e) {console.error('新路铺全城：简化面出错', pc.D.name, e); r = {done: true};} n++; log('简'); if (r.done) {pc.li = null; if (r.value) liteStash(pc, r.value);} continue;}
      if (pc.lv === 1 && pc.want < 2) {jobs.shift(); pc.busy = false; continue;}
      if (pc.lv === 1 && pc.want >= 2) {pc.it ||= steps(pc.L); let r; S0 = performance.now(); try {r = pc.it.next();} catch (e) {console.error('新路铺全城：建这一段出错', pc.D.name, pc.b, e); r = {done: true, value: null};} n++; log('建'); if (r.done) {pc.it = null; jobs.shift(); pc.busy = false; const s1 = performance.now(); if (r.value) stash(pc, r.value); else pc.dead = true; prof.log.push(['并', +(performance.now() - s1).toFixed(2)]);} continue;}
      jobs.shift(); pc.busy = false;}
    if (dirty.length && performance.now() - lastRe > 1500) {lastRe = performance.now(); for (const b of dirty) prof.redetail = (prof.redetail || 0) + (ctx.city?.redetail?.(b[0], b[1], b[2], b[3]) || 0); dirty = [];}
    const ms = performance.now() - t0; prof.ms = prof.ms * .95 + ms * .05; prof.sum = (prof.sum || 0) + ms; prof.max = max(prof.max * .995, ms); prof.steps += n; prof.jobs = jobs.length;};
  const tick = () => {const c = ctx.camera.position, x = c.x, z = c.z, lift = max(0, c.y - 60) * .5;
    for (const [k, t] of tiles) {const d = dist(t.b, x, z);
      if (!t.st && d < RB + 150 && inflight < 3) {t.st = 1; inflight++; fetch(`data/refine/${k}.json?v=1012`).then(r => r.ok ? r.json() : []).catch(() => []).then(l => {inflight--; t.st = 2; t.pcs = l.map(D => addPiece(D, t)).filter(Boolean);});}
      else if (t.st === 2 && d > RB + 450) {for (const pc of t.pcs) {if (pc.lv === 2) unbuild(pc); if (pc.lv) close(pc); pc.gone = true; pc.want = 0;} t.st = 0; t.pcs = null;}}
    for (let i = live.length - 1; i >= 0; i--) if (live[i].gone) live.splice(i, 1);
    for (const pc of live) {if (pc.dead) continue; const d = dist(pc.b, x, z) + lift, w = d < RC ? 2 : d < RB ? 1 : 0; pc.d = d;
      // 往上（量、建）马上排队；往下（卸）多留 HY 米免得来回
      const want = w >= pc.lv ? w : d > (pc.lv === 2 ? RC : RB) + HY ? w : pc.lv; pc.want = want;
      if (want < pc.lv && !pc.busy) {if (pc.lv === 2) unbuild(pc); if (want === 0 && pc.lv === 1) close(pc);}
      else if (want > pc.lv && !pc.busy) {pc.busy = true; jobs.push(pc);}
      if (pc.lv === 2) for (const t of pc.tuft) {if (d < RT && !t[3]) t[3] = t[0].add(t[1], t[2]); else if (d > RT + 20 && t[3]) {t[0].remove(t[3]); t[3] = null;}}}
    jobs.sort((a, b) => a.d - b.d);
    if (benchQ.length && ctx.streetCrowd) {for (const b of benchQ) ctx.streetCrowd.bench(...b); benchQ = [];}
    prof.km = live.reduce((a, pc) => a + (pc.lv === 2 ? (pc.D.line || pc.D.path)?.length || 0 : 0), 0) * 2 / 1000;};
  (async () => {
    const [idx, lanes] = await Promise.all(['data/refine/index.json', 'data/refine_lanes.json'].map(u => fetch(u + '?v=1012').then(r => r.ok ? r.json() : null).catch(() => null)));
    if (lanes?.length) {LMOD = await import('./path_refine_lanes.js?v=1012').catch(e => {console.warn('新路铺全城：path_refine_lanes.js', e); return null;}); for (const D of lanes) addPiece(D, null);}
    for (const [k, v] of Object.entries(idx?.tiles || {})) tiles.set(k, {b: v.slice(1), st: 0, pcs: null});
    S.index = idx;
    (ctx.onFrame ||= []).push(dt => {prof.fr = (prof.fr || 0) + 1; acc -= dt || .016; if (acc <= 0) {acc = .25; tick();} if (jobs.length || dirty.length) work();});
  })();
  // 路人的线路：refine_auto.mjs 量好的挪法（离路缘 1.5～2.75 米的点挪到 2.72 米）
  if (ctx.streetData) {const pp = fetch('data/refine/peds.json?v=1012').then(r => r.ok ? r.json() : null).catch(() => null);
    ctx.streetData = ctx.streetData.then(async d => {const P = await pp; if (P && d?.peds) for (const [i, l] of Object.entries(P)) {const ped = d.peds[i]; if (ped) for (const [k, dx, dz] of l) {const p = ped.p[k]; if (p) {p[0] += dx; p[1] += dz;}}} return d;});}
}
