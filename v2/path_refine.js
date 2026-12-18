// 道路精修，通用生成（地编 2026-12-18，任务书 docs/任务书_1218_小路精修.md；样板页 tools/v2/qa_path.html 用的也是这份）
// 一条路 = data/refine_paths.json 里一项（tools/v2/refine_data.mjs 给中线和类型自动量出来）：
//   street：车道沥青 → 路缘石 → 设施带（绿带、树、灯、街具）→ 人行道加盲道 → 绿篱 / 楼前铺装 → 草；中间有分隔带就种三角梅
//   sea：海堤压顶和栏杆 → 5 米石板带 → 绿带 → 步道（路缘石、大板）→ 草、树
// 只换样子和地面高度：车道、车流、导航、楼和护栏的挡人位置不动。两头 3 米处横一条石条收口，外面是旧路。?oldpath 看原来的
import * as PK from './path_kit.js?v=983';
import {paintLevel} from './anime.js?v=983';
import {groundFill} from './ground_fill.js?v=983';
const FADE = 6, WALK_W = 4, FLAT = 6.3, SLOPE = .75;   // 人行道 4 米 + 绿篱 1.3 米 + 1 米过渡是平的，再往外山坡按 37° 草坡起
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, {min, max, abs, floor, round, sin, cos, hypot, PI} = Math;
const mark = P => {const U = P[P.length - 1].u; for (const p of P) p.f = min(1, p.u / FADE, (U - p.u) / FADE); return P;};
const acc0 = () => ({pos: [], nrm: [], puv: [], part: [], fa: [], ix: []}), runs = (P, ok) => {const out = []; let r = null; P.forEach((p, i) => {if (ok(p, i)) {if (!r) out.push(r = []); r.push(p);} else r = null;}); return out.filter(q => q.length > 2);};

// ---------- 量好的线变成能查的：离哪条路缘多远、地面削到多平 ----------
export function layout(D, raw) {
  const L = {D, type: D.type};
  if (D.type === 'street') {
    L.sides = D.sides.map(s => {const fwd = s.sd > 0, P = mark(PK.line(fwd ? s.p : [...s.p].reverse(), 1)), o = fwd ? s.o : [...s.o].reverse(); P.forEach(p => {p.o = o[min(o.length - 1, round(p.u / 2))];});
      const find = PK.nearest(P, 15), U = P[P.length - 1].u, Y = P.map(p => raw(p.x, p.z)); for (let k = 0; k < 2; k++) for (let i = 1; i + 1 < Y.length; i++) Y[i] = (Y[i - 1] + 2 * Y[i] + Y[i + 1]) / 4; return {P, U, find, Y};});
    L.roads = D.roads.map(r => ({w: r.w, P: mark(PK.line(r.p, 1))})); L.med = D.med && {P: mark(PK.line(D.med.p, 1)), h: D.med.h}; L.foot = (D.foot || []).map(f => mark(PK.line(f, 1)));
    const q = {};
    // 削平：只管人行道、设施带、绿篱这一条；高出来的往外收成草坡，低下去的填平不超过 0.5 米。两头 10 米慢慢放开
    L.flat = (x, z, h) => {for (const s of L.sides) {const r = s.find(x, z, q); if (!r || r.v < -.6) continue; const e = min(1, r.u / 10, (s.U - r.u) / 10); if (e <= 0) continue; const c = s.Y[r.i] + .02 * min(r.v, 5), out = max(0, r.v - FLAT) * SLOPE, t = c + out, b = c - .04 - max(0, r.v - 4.6) * SLOPE;
      if (h > t) h += (t - h) * e; else if (h < b && r.v < 9) h += min(.5, b - h) * e;} return h;};
    L.ours = (x, z, a = 0) => L.sides.some(s => {const r = s.find(x, z, q); return r && r.u > a && r.u < s.U - a && r.v > -9 && r.v < 11;});
    L.cut = (x, z) => L.sides.some(s => {const r = s.find(x, z, q); return r && r.u > FADE + 2.5 && r.u < s.U - FADE - 2.5 && r.v > -.7 && r.v < 4.4;});
  } else {
    L.quay = mark(PK.line(D.quay, 1)); L.path = mark(PK.line(D.path, 1)); const fq = PK.nearest(L.quay, 8), fp = PK.nearest(L.path, 27), UQ = L.quay[L.quay.length - 1].u, q = {}; L.fq = fq; L.fp = fp;
    L.flat = (x, z, h) => h;
    L.ours = (x, z) => !!fp(x, z, q); L.cut = () => false;
    L.quayCut = (x, z) => {const r = fq(x, z, q); return !!r && r.d < 1.5 && r.u > 3.2 && r.u < UQ - 3.2;};                  // 旧的栏杆、石板带、压顶让开（墙和挡人的不动）
    // 地形网格跨过海堤的三角形会从墙里戳出来（白三角）：离墙 2.6 米内的顶点收到水下，上面有 5 米石板带盖着
    L.sink = (x, z) => {const r = fq(x, z, q); return r && r.d < 2.6 && r.u > -3 && r.u < UQ + 3 ? -1.22 : null;};
  }
  const BL = (D.bld || []).map(p => [p, p.reduce((b, [x, z]) => [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)], [1e9, 1e9, -1e9, -1e9])]);
  // 离楼不到 m 米（楼里面也算）
  L.built = (x, z, m = 0) => BL.some(([p, b]) => {if (x < b[0] - m || z < b[1] - m || x > b[2] + m || z > b[3] + m) return false; let c = false, d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [x0, z0] = p[i], [x1, z1] = p[j], dx = x1 - x0, dz = z1 - z0, t = max(0, min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); d = min(d, hypot(x0 + dx * t - x, z0 + dz * t - z)); if ((z0 > z) !== (z1 > z) && x < dx * (z - z0) / dz + x0) c = !c;} return c || d < m;});
  // 步道半宽 2.6 米碰到墙的地方，那一侧收到墙根外 10 厘米，前后慢慢放开
  if (L.path) for (const [k, sd] of [['kl', -1], ['kr', 1]]) {const P = L.path, K = P.map(p => {for (let v = .9; v < 2.75; v += .05) if (L.built(p.x + p.nx * v * sd, p.z + p.nz * v * sd, .1)) return min(1, (v - .05) / 2.6); return 1;}); for (let i = 1; i < K.length; i++) K[i] = min(K[i], K[i - 1] + .08); for (let i = K.length - 2; i >= 0; i--) K[i] = min(K[i], K[i + 1] + .08); P.forEach((p, i) => {p[k] = K[i];});}
  const pts = D.line || D.path, bb = pts.reduce((b, [x, z]) => [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)], [1e9, 1e9, -1e9, -1e9]); L.box = [bb[0] - 30, bb[1] - 30, bb[2] + 30, bb[3] + 30]; L.mid = [(bb[0] + bb[2]) / 2, (bb[1] + bb[3]) / 2, hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + 24];
  return L;
}

// ---------- 建 ----------
function tools(E, L, seed) {
  const {THREE, ctx, ground} = E, g = new THREE.Group(), st = new PK.Stuff(THREE), MD = PK.models(THREE), R = rng(seed), o = new THREE.Object3D(); g.name = '精修 · ' + L.D.name; const obs = [], lights = [], benches = [];
  const T = {g, st, MD, R, obs, lights, benches, keep: (x, z, r = 0) => L.D.keep.some(k => hypot(k[1] - x, k[2] - z) < k[3] + r),
    mesh(geo, m, name, cast = false) {const q = new THREE.Mesh(geo, m); q.name = name; q.receiveShadow = true; q.castShadow = cast; g.add(q); return q;},
    inst(geo, m, arr, name, set, sh = true) {if (!arr.length) return; const im = new THREE.InstancedMesh(geo, m, arr.length); arr.forEach((a, i) => {o.rotation.set(0, 0, 0); set(a, i, im, o); o.updateMatrix(); im.setMatrixAt(i, o.matrix);}); im.castShadow = sh; im.receiveShadow = true; im.name = name; im.computeBoundingSphere(); g.add(im); return im;},
    merge(l) {const n = l.reduce((a, q) => a + q.attributes.position.count, 0), A = ['position', 'normal', 'color'].map(k => [k, new Float32Array(n * 3)]), I = []; let b = 0; for (const q of l) {for (const [k, a] of A) a.set(q.attributes[k].array, b * 3); for (const i of q.index.array) I.push(i + b); b += q.attributes.position.count;} const m = new THREE.BufferGeometry(); for (const [k, a] of A) m.setAttribute(k, new THREE.BufferAttribute(a, 3)); m.setIndex(I); return m;},
    // 摆一件：P 线上 u 处往外 v 米；ob 是挡人的半径、高度
    put(m, P, u, v, dy = 0, turn = 0, ob = null) {const q = PK.at(P, u, v); if (T.keep(q.x, q.z) || L.built(q.x, q.z, .6)) return null; st.stamp(m, q.x, T.y(q.x, q.z) + dy, q.z, q.a + turn); if (ob) obs.push([q.x, q.z, ...ob]); return q;}, y: ground,
    grass(tufts, flowers) {const tm = PK.tuftMat(ctx), col = new THREE.Color(), tp = ([x, z, s], q) => {q.position.set(x, ground(x, z), z); q.rotation.set(0, (x * 13 + z * 7) % 6.28, 0); q.scale.setScalar(s);}, PET = ['#ffffff', '#ffe27a', '#ffb3cf'];
      T.inst(PK.tuftGeo(THREE), tm, tufts, '草丛', (a, i, im, q) => {tp(a, q); const b = .82 + .36 * R(); im.setColorAt(i, col.setRGB(b, b, b));}, false); T.inst(PK.tuftGeo(THREE, true), tm, flowers, '小花', (a, i, im, q) => {tp(a, q); im.setColorAt(i, col.set(PET[i % 3]));}, false);},
  }; return T;
}
export function buildStreet(E, L) {
  const {THREE, ctx, ground, ink} = E, T = tools(E, L, 4242), {R, MD, put, keep} = T, D = L.D, acc = acc0(), accR = acc0(), accF = acc0(), greens = [], covers = [], blooms = [], trees = [], tufts = [], flowers = [];
  for (const r of L.roads) PK.sweep(r.P, [[-r.w / 2 - .02, .016, r.w / 2 + .02, .016, 4, 6]], ground, accR);
  // 步行线在哪几处横穿绿带、绿篱：那里断开
  const gap = s => {const bed = new Uint8Array(s.P.length), hedge = new Uint8Array(s.P.length), q = {}; for (const p of D.peds) {let a = null; for (let i = 1; i < p.p.length; i++) {const [x0, z0] = p.p[i - 1], [x1, z1] = p.p[i], n = max(1, round(hypot(x1 - x0, z1 - z0) * 2)); for (let k = 0; k <= n; k++) {const r = s.find(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n, q); if (!r) {a = null; continue;} if (a && abs(r.v - a[0]) > .45 * abs(r.u - a[1]) + .02) for (const [m, lo, hi] of [[bed, -.5, 1.8], [hedge, 3.6, 7]]) if (r.v > lo && r.v < hi) for (let j = max(0, r.i - 2); j <= min(m.length - 1, r.i + 2); j++) m[j] = 1; a = [r.v, r.u];}}}
    s.P.forEach((p, i) => {for (const [m, v] of [[bed, .8], [hedge, 5]]) if (keep(p.x + p.nx * v, p.z + p.nz * v) || p.u < FADE + 1 || p.u > s.U - FADE - 1) m[i] = 1;}); return {bed, hedge};};
  L.sides.forEach((s, si) => {
    const {P, U} = s, G = gap(s), seed = 11 + si * 36, q0 = {};
    PK.sweep(P, PK.WALK, ground, acc); for (const i of [4, P.length - 7]) PK.sweep(P.slice(i, i + 3), [[2.4, .176, 3, .176, 6]], ground, acc);
    // 设施带：灯杆和街具站在留口里，留口之间是连续绿带，每段两棵树（间距约 7 米）
    const lamps = D.lamps.map(l => [s.find(l[0], l[1], {}), l]).filter(([r]) => r && r.d < 3.4).map(([r]) => r.u).sort((a, b) => a - b), ls = lamps.length ? lamps : [U / 2], M = []; for (let u = ls[0]; u > -20; u -= 15.6) M.unshift(u);
    for (let i = 1; i <= ls.length; i++) {const a = ls[i - 1], b = ls[i] ?? a + 31.2, n = max(1, round((b - a) / 15.6)); for (let k = 1; k <= n; k++) M.push(a + (b - a) * k / n);} while (M[M.length - 1] < U) M.push(M[M.length - 1] + 15.6);
    M.forEach((m, i) => {
      for (const p of runs(P, (p, k) => p.u > m + 1.7 && p.u < (M[i + 1] ?? m + 15.6) - 1.7 && !G.bed[k])) {const a = p[0].u, b = p[p.length - 1].u; if (b - a < 3) continue; PK.sweep(p, PK.BED(.3, 1.32), ground, acc); covers.push(PK.hedge(THREE, p, .81, .74, (x, z) => ground(x, z) + .18, .34, seed + i));
        for (const u of b - a > 9 ? [a + 2.4, b - 2.4] : [(a + b) / 2]) trees.push([P, u, .81, .98 + R() * .16]);}
      if (m < FADE + 1 || m > U - FADE - 1 || G.bed[round(m)]) return; const y = .17;
      if (ls.some(l => abs(l - m) < .5)) i % 2 ? put(MD.bin, P, m + 1.05, .85, y, PI, [.4, 1.1]) : put(MD.hydrant, P, m + 1.05, .85, y, PI, [.25, .8]); else if (i % 2) put(MD.cabinet, P, m, .82, y, PI, [.45, 1.5]); else for (let k = -1; k < 2; k++) put(k ? MD.bikeA : MD.bikeB, P, m + k * .8, .78, y, .72, [.35, 1.1]);});
    for (let u = 9; u < U - 8; u += 23) put(MD.drain, P, u, -.26, .03); for (let u = 13; u < U - 8; u += 37) put(MD.cover, P, u, -2.1, .02);
    // 人行道外侧：靠楼铺到墙根，其余矮路缘加绿篱；平的地方隔一段开口放树池和长椅
    const pocket = new Map(); for (let u = FADE + 6; u < U - FADE - 6; u += 19) {const k = round(u), a = PK.at(P, u, 4), b = PK.at(P, u, 7); if ([-2, -1, 0, 1, 2].every(j => !G.hedge[k + j] && P[k + j].o[2] !== 'B' && P[k + j].o[1] > 3.2) && abs(E.raw(a.x, a.z) - E.raw(b.x, b.z)) < .3) pocket.set(k, u);}
    const inP = i => [-2, -1, 0, 1, 2].some(j => pocket.has(i + j));
    for (const p of runs(P, (p, k) => p.o[2] === 'B' && p.o[1] < 7 && p.o[1] > .4 && p.u > 1 && p.u < U - 1)) {const e = min(...p.map(q => q.o[1])); PK.sweep(p, [[4, .165, 4 + e + .25, .165, 9, 2]], ground, acc);}
    for (const p of runs(P, (p, k) => !G.hedge[k] && p.o[2] !== 'B' && p.o[1] + p.o[3] > 1.4 && !inP(k))) {if (p.length < 4) continue; PK.sweep(p, [[4.12, -.1, 4.12, .14, 1], [4.12, .14, 4.24, .14, 1], [4.24, .14, 4.24, -.1, 1]], ground, acc); greens.push(PK.hedge(THREE, p, 4.78, .8, ground, .78, p[0].u));}
    for (const [k, u] of pocket) {PK.sweep(P.slice(k - 2, k + 3), [[4, .13, 7, .13, 9, 2], [7, .13, 7, -.1, 1]], ground, acc); const q = put(MD.bench, P, u + .6, 5.7, .13, PI, [.5, .95]); if (q) T.benches.push([q.x, q.z, q.a + PI, ground(q.x, q.z) + .13]); put(MD.square, P, u - 1.1, 6.1, .12); trees.push([P, u - 1.1, 6.1, .9]);}
    // 后面草地上的树，离楼、步道远一点
    for (let u = 12; u < U - 8; u += 13) {const v = 8.6 + R() * 2, q = PK.at(P, u, v), w = P[round(u)].o; if (w[2] === 'B' && w[1] < v + 3.5 || w[1] + w[3] + 1 < v || L.foot.some(F => F.some(f => hypot(f.x - q.x, f.z - q.z) < 3.2)) || keep(q.x, q.z, 1) || L.built(q.x, q.z, 2.6)) continue; trees.push([P, u, v, .95 + R() * .3]);}
    const tuft = (u, v, sc, f) => {const k = round(u); if (G.hedge[k] || P[k]?.o[2] === 'B') return; const q = PK.at(P, u, v); for (const F of L.foot) for (const p of F) if (hypot(p.x - q.x, p.z - q.z) < 1.5) return; (f ? flowers : tufts).push([q.x, q.z, sc]);};
    for (let u = 8; u < U - 8; u += .22) if (R() < .6 && !inP(round(u))) tuft(u, 4.32 + (R() < .5 ? R() * .12 : .85 + R() * .4), .55 + R() * .5, R() < .06);
    for (let k = 0; k < U * 5; k++) {const u = 8 + R() * (U - 16), v = 5.6 + R() * 9, q = PK.at(P, u, v); if (v < P[round(u)].o[1] + P[round(u)].o[3] + 4 && sin(q.x * .31) + sin(q.z * .37 + 1) > .3) tuft(u, v, .5 + R() * .5, R() < .16);}
  });
  if (L.med) {const {P, h} = L.med, w = u => h[min(h.length - 1, round(u / 2))] || 0; let n = 0; for (const p of runs(P, p => w(p.u) > .5 && !keep(p.x, p.z) && p.u > 1 && p.u < P[P.length - 1].u - 1)) {const b = min(...p.map(q => w(q.u))) - .05; PK.sweep(p, [[-b, .168, b, .168, 7]], ground, acc);} for (const p of runs(P, p => w(p.u) > .78 && !keep(p.x, p.z) && p.u > FADE + 1 && p.u < P[P.length - 1].u - FADE - 1 && p.u % 21 > 1.2)) {if (p.length < 5) continue; const b = min(...p.map(q => w(q.u))) - .16; PK.sweep(p, PK.BED(-b, b, .3, 0), ground, acc); blooms.push(PK.hedge(THREE, p.slice(1, -1), 0, b * 1.5, (x, z) => ground(x, z) + .22, .72, n++));}}
  for (const F of L.foot) {PK.sweep(F, PK.ROAD(1.35), ground, accF); for (const sd of [-1, 1]) for (let u = 0; u < F[F.length - 1].u; u += .2) if (R() > .35) {const q = PK.at(F, u, sd * (1.42 + R() * R() * .5)), r = L.sides.some(s => {const a = s.find(q.x, q.z, {}); return a && a.v < 4.4;}); if (!r) (R() < .06 ? flowers : tufts).push([q.x, q.z, .5 + R() * .55]);}}
  const mat = PK.paveMat(ctx, ink, {value: 3.5}); mat.polygonOffset = false;   // 沥青只高出一点点，要偏移；人行道高出 17 厘米，不要
  T.mesh(PK.paveGeo(THREE, acc), mat, '街道断面'); T.mesh(PK.paveGeo(THREE, accR), PK.paveMat(ctx, ink, {value: L.roads[0].w / 2}), '沥青'); if (accF.pos.length) T.mesh(PK.paveGeo(THREE, accF), PK.paveMat(ctx, ink, {value: 1.35}), '步道');
  const leaf = PK.leafMat(ctx, {color: '#5d963c'}); if (greens.length + covers.length) T.mesh(T.merge([...greens, ...covers]), leaf, '绿篱', true); if (blooms.length) T.mesh(T.merge(blooms), PK.leafMat(ctx, {color: '#5a9040', bloom: ['#dc3f92', .58]}), '三角梅', true);
  const kd = PK.crown(THREE, 5), set = ([P, u, v, s], i, im, o) => {const q = PK.at(P, u, v); o.position.set(q.x, ground(q.x, q.z) + (v < 5 ? .14 : 0), q.z); o.rotation.set(0, u * 2.4 + v, 0); o.scale.setScalar(s);}; T.inst(kd.leaf, leaf, trees, '树冠', set); T.inst(PK.barkGeo(THREE, kd.bark, '#8f7a62'), PK.stuffMat(ctx, {tree: true, white: true}), trees, '树干', set);
  for (const [P, u, v, s] of trees) {const q = PK.at(P, u, v); T.obs.push([q.x, q.z, .34 * s, 6 * s]);}
  T.mesh(T.st.join(), PK.stuffMat(ctx), '街具', true); T.grass(tufts, flowers);
  for (const [x, z, r] of D.lamps) if (L.ours(x, z, 4)) T.lights.push([x + sin(r) * 1.6, z + cos(r) * 1.6, 10.5, '255,226,186', .8]);
  // 能站的高度：和画出来的一样。树带 0.2、人行道 0.17、口袋 0.13、路面 0.02
  const q = {}; T.floor = (x, z) => {for (const s of L.sides) {const r = s.find(x, z, q); if (r && r.v > 0 && r.v < 4.02 && r.u > 0 && r.u < s.U) return ground(x, z) + .17;} return null;};
  // 地块贴图：人行道外侧那片空灰地补成草；两头宽度慢慢收，不留直边
  T.splat = (g1, sc, x0, z0) => {g1.save(); g1.globalCompositeOperation = 'lighten'; g1.fillStyle = '#0000c8'; for (const s of L.sides) {const e = (p, v) => [(p.x + p.nx * v - x0) * sc, (p.z + p.nz * v - z0) * sc], far = s.P.map(p => {const [, a, n, f] = p.o; return 4 + (n === 'B' ? (a > .4 && a < 7 ? 0 : max(0, a - 1.2)) : n === 'f' ? a + f + 1 : n === 'g' ? min(10, a + 1) : min(10, a)) * min(1, p.u / 14, (s.U - p.u) / 14);}); for (let k = 0; k < 4; k++) for (let i = 1; i + 1 < far.length; i++) far[i] = min(far[i], (far[i - 1] + 2 * far[i] + far[i + 1]) / 4);
    g1.beginPath(); s.P.forEach((p, i) => g1[i ? 'lineTo' : 'moveTo'](...e(p, 3.9))); for (let i = s.P.length - 1; i >= 0; i--) g1.lineTo(...e(s.P[i], far[i])); g1.closePath(); g1.fill();} g1.restore();};
  return T;
}
export function buildSea(E, L) {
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
  const tr = trees.filter(ok), pl = palms.filter(ok), set = ([u, v, s], i, im, o) => {const q = PK.at(path, u, v); o.position.set(q.x, ground(q.x, q.z), q.z); o.rotation.set(0, u * 2.4, 0); o.scale.setScalar(s);}, bark = PK.stuffMat(ctx, {tree: true});
  for (const bl of [true, false]) {const a = tr.filter(t => t[3] === bl), kd = PK.crown(THREE, bl ? 5 : 23); T.inst(kd.leaf, PK.leafMat(ctx, bl ? {color: '#5f9a3e', bloom: ['#f291b4', .5]} : {color: '#5f9a3e'}), a, bl ? '花树冠' : '树冠', set); T.inst(PK.barkGeo(THREE, kd.bark, '#a58467'), bark, a, '树干', set);}
  T.inst(PK.palm(THREE), PK.stuffMat(ctx, {tree: true, two: true}), pl, '椰子树', set); T.inst(PK.shrubGeo(THREE), PK.leafMat(ctx, {color: '#4f8f3c', bloom: ['#ffc4da', .13]}), shrubs.filter(ok), '灌木', set);
  for (const [u, v, s] of tr) {const q = put(MD.pit, path, u, v); if (q) T.obs.push([q.x, q.z, .34 * s, 6 * s]);} for (const [u, v] of pl) {const q = put(MD.pit, path, u, v); if (q) T.obs.push([q.x, q.z, .22, 6]);}
  T.mesh(T.st.join(), PK.stuffMat(ctx), '路边小件', true);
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
export const build = (E, L) => (L.type === 'sea' ? buildSea : buildStreet)(E, L);

// ---------- 接进游戏：main.js 在建城之前调 install，各模块只问 ctx 上这几个口 ----------
export async function install(ctx, GF) {
  if (/[?&]oldpath\b/.test(location.search)) return null; const data = await fetch('data/refine_paths.json?v=983').then(r => r.ok ? r.json() : null).catch(() => null); if (!data) return null; ctx.gnd = await groundFill(ctx);
  const {THREE, scene, ground} = ctx, raw = (x, z) => ground(x, z), LS = data.map(D => layout(D, raw)), inB = (b, x, z) => x > b[0] && z > b[1] && x < b[2] && z < b[3], any = f => (x, z, a) => {for (const L of LS) if (inB(L.box, x, z) && f(L, x, z, a)) return true; return false;};
  const K = {on: {value: 1}, way: {value: 0}, win: {value: new THREE.Vector3(0, 0, 1)}, tex: {value: null}, hw: {value: 2.6}, area: {value: Array.from({length: 4}, (_, i) => new THREE.Vector3(...(LS[i]?.mid || [1e7, 1e7, 1]))) }}, h0 = (x, z) => {const f = GF.f; GF.f = null; const h = ground(x, z); GF.f = f; return h;};
  GF.f = (x, z, h) => {for (const L of LS) if (inB(L.box, x, z)) h = L.flat(x, z, h); return h;};
  ctx.refine = {K, LS, edge: s => PK.edgeShader(s, K), area: {uPk: K.on, uPkA: K.area}, AREA: PK.AREA, cut: any((L, x, z) => L.cut(x, z)), ours: any((L, x, z) => L.ours(x, z)), lamp: any((L, x, z) => L.type === 'street' && L.ours(x, z, 4)), quay: any((L, x, z) => L.quayCut?.(x, z)), sink: (x, z) => {for (const L of LS) if (L.sink && inB(L.box, x, z)) {const y = L.sink(x, z); if (y !== null) return y;} return null;},
    fine: (i, j, CH) => LS.some(L => L.box[0] < (i + 1) * CH && L.box[2] > i * CH && L.box[1] < (j + 1) * CH && L.box[3] > j * CH), splat: (g1, g2, s, x0, z0, SZ) => {for (const q of built) {const b = q.L.box; if (b[0] < x0 + SZ && b[2] > x0 && b[1] < z0 + SZ && b[3] > z0) q.splat(g1, s, x0, z0, g2);}},
    paint: (sh, U) => {Object.assign(sh.uniforms, {tLight: U.tLight, uLB: U.uLB, uPk: K.on, uPkA: K.area}); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPk;').replace('#include <project_vertex>', '#include <project_vertex>\nvPk=(modelMatrix*vec4(transformed,1.)).xz;');
      sh.fragmentShader = `uniform float uNight,uPk;uniform sampler2D tLight;uniform vec4 uLB;varying vec2 vPk;${PK.AREA}\n` + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uNight*(vec3(.086,.081,.071)+uPk*pkArea(vPk)*(.07+.62*texture2D(tLight,(vPk-uLB.xy)/uLB.zw).rgb));');}};
  // 旧人行道的三角形：靠近精修段的切成 2 米以内的小块，贴着削平后的地，压在新铺装底下的去掉
  ctx.refine.split = (a, b, c) => {const R = ctx.refine, M = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]; if (![a, b, c, M].some(p => R.ours(p[0], p[1]))) return [[a, b, c]]; const out = [], go = (a, b, c) => {const l = [[a, b, c], [b, c, a], [c, a, b]].map(t => [hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]), t]).sort((p, q) => q[0] - p[0])[0];
    if (l[0] < 2) {if (!R.cut((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)) out.push([a, b, c]); return;} const [p, q, r] = l[1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; go(p, m, r); go(m, q, r);}; go(a, b, c); return out;};
  const prev = ctx.noTree; ctx.noTree = (x, z, r) => ctx.refine.ours(x, z) || !!prev?.(x, z, r);
  const built = [], E = {THREE, ctx, ground, raw: h0, ink: paintLevel(ctx)};
  for (const L of LS) {const T = build(E, L); T.L = L; built.push(T); scene.add(T.g); (ctx.lights ||= []).push(...T.lights); ctx.surfaces.push((x, z, y) => inB(L.box, x, z) ? T.floor(x, z) : null);}
  ctx.refine.built = built;
  // 路人的线路原来离路缘 2.2 米、左右各散 1.4 米，会踩进绿带：精修段里往外挪 0.5 米，走在铺装中间，两头 8 米慢慢回到原位
  if (ctx.streetData) ctx.streetData = ctx.streetData.then(d => {const q = {}; for (const l of d?.peds || []) if (!l.cross && l.w > 1.2) for (const p of l.p) for (const L of LS) if (L.sides && inB(L.box, p[0], p[1])) for (const s of L.sides) {const r = s.find(p[0], p[1], q); if (!r || r.v < 1.5 || r.v > 2.75) continue; const e = max(0, min(1, r.u / 8, (s.U - r.u) / 8)), n = s.P[r.i], k = (2.72 - r.v) * e; p[0] += n.nx * k; p[1] += n.nz * k; break;} return d;});
  ctx.refine.ready = () => {for (const T of built) {for (const o of T.obs) ctx.addObs?.(...o); for (const b of T.benches) ctx.streetCrowd?.bench(...b);}};
  // 走远了整段不画
  let t = 0; (ctx.onFrame ||= []).push(dt => {t -= dt || .016; if (t > 0) return; t = .4; const c = ctx.camera.position; for (const T of built) {const d = hypot(c.x - T.L.mid[0], c.z - T.L.mid[1]) - T.L.mid[2]; T.g.visible = d + max(0, c.y - 60) * .5 < 420; for (const m of T.g.children) if (/草丛|小花/.test(m.name)) m.visible = d < 40;}});
  return ctx.refine;
}
