// 高架竖曲线求解（地编 2026-12-18）：离线把定高结果的折坡磨圆，写 v2/data/deck_smooth.json。node tools/v2/deck_smooth.mjs [只算不写]
// 做法：二次规划，挪动总量最小；坡度、坡度变化（每米最多变 K）当约束，够不着时少量超；落地端、海沧大桥、BRT、交叉净空、地面是硬条件
import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import {viaductCore, nodeHash} from '../../v2/viaduct_core.js';
import {solveQP} from './qp_sparse.mjs';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url))), W = R('world.json'), Gd = W.grid, H = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + Gd.bin, import.meta.url)).buffer.slice(0));
await terrain(W, H);
const ground = (x, z) => {const i = (x - Gd.x0) / Gd.cell, j = (z - Gd.z0) / Gd.cell, a0 = Math.max(0, Math.min(Gd.nx - 2, Math.floor(i))), b0 = Math.max(0, Math.min(Gd.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - a0)), b = Math.min(1, Math.max(0, j - b0)), k = b0 * Gd.nx + a0; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + Gd.nx] * (1 - a) + H[k + Gd.nx + 1] * a) * b) / 10;};
let unl = 0;
const K = .0019, SWEEPS = +(process.argv.find(a => /^--n=/.test(a)) || '--n=6000').slice(4);
let out = null;
// 平面：每个点拐的角度不超过「附近 ±18 米平均弯度的 1.3 倍」或本类路的上限，挪动最小；落地端、海沧大桥不动，BRT 和主线比匝道难挪
const mvx = {};
function plan({NN, NX, NZ, NW, car, brt, isLink}) {
  mvx.h = nodeHash(NX, NZ); const X0 = Float64Array.from(NX), Z0 = Float64Array.from(NZ), w = new Float64Array(NN).fill(1), D = (a, b) => Math.max(.3, Math.hypot(X0[a] - X0[b], Z0[a] - Z0[b])), rows = [];
  const turn = (a, b, c) => {const ux = X0[b] - X0[a], uz = Z0[b] - Z0[a], vx = X0[c] - X0[b], vz = Z0[c] - Z0[b]; return Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);};
  const row = (a, b, c, k, cost) => {const L1 = D(a, b), L2 = D(b, c), t = L1 / (L1 + L2), s = 1 / Math.max(.004, k / 2 * L1 * L2); rows.push({i: [a, b, c], a: [-(1 - t) * s, s, -t * s], l: -1, u: 1, c: cost, r: .3});};
  const seq = car.map(q => {const s = []; for (const p of q.pts) if (!s.length || s[s.length - 1] !== p.n) s.push(p.n); return s;}), inc = new Map();
  car.forEach((q, i) => {const s = seq[i], k0 = brt(q) ? 1 / 60 : isLink(q) || q.w < 6 ? 1 / 60 : 1 / 160, th = s.map((n, k) => k && k + 1 < s.length ? turn(s[k - 1], n, s[k + 1]) : 0), A = [0]; for (let k = 1; k < s.length; k++) A.push(A[k - 1] + D(s[k - 1], s[k]));
    for (const n of s) if (/海沧大桥/.test(q.m.nm || '')) w[n] = 1e7; else if (!isLink(q)) w[n] = Math.max(w[n], brt(q) ? 10 : 4);
    for (let k = 1; k + 1 < s.length; k++) {let t = 0; for (let j = k; j > 0 && A[k] - A[j] < 18; j--) t += th[j]; for (let j = k + 1; j < s.length && A[j] - A[k] < 18; j++) t += th[j]; row(s[k - 1], s[k], s[k + 1], Math.max(k0, Math.abs(t) / 36 * 1.3), 200);}
    if (s.length > 1) for (const [e, o] of [[s[0], s[1]], [s[s.length - 1], s[s.length - 2]]]) {if (!inc.has(e)) inc.set(e, []); inc.get(e).push([o, k0]);}});
  for (const [e, l] of inc) {if (NW[e].size < 2) {w[e] = 1e7; continue;} const J = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {const a = Math.abs(turn(l[i][0], e, l[j][0])) * 57.3; if (a < 40) J.push([a, l[i], l[j]]);} J.sort((a, b) => a[0] - b[0]).forEach(([a, p, q], i) => row(p[0], e, q[0], Math.max(p[1], q[1]), i ? 20 : 200));}
  for (let n = 0; n < NN; n++) w[n] *= .05;
  const lim = C0 => {for (let n = 0; n < NN; n++) rows[base + n] = {i: [n], a: [1], l: C0[n] - 3, u: C0[n] + 3, c: Infinity, r: 1};}, base = rows.length;
  const put = (C, v) => v.forEach((q, n) => {C[n] = q;}); lim(X0); put(NX, solveQP(NN, X0, w, rows, 5000)); lim(Z0); put(NZ, solveQP(NN, Z0, w, rows, 5000));
  let mx = 0, at = 0, c1 = 0; for (let n = 0; n < NN; n++) {const d = Math.hypot(NX[n] - X0[n], NZ[n] - Z0[n]); if (d > 1) c1++; if (d > mx) {mx = d; at = n;}} console.log('平面挪动最大', mx.toFixed(2), '@', X0[at] | 0, Z0[at] | 0, ' 超过 1 米的点', c1, '/', NN);
  mvx.x = Array.from(NX, (v, n) => Math.round((v - X0[n]) * 1000)); mvx.z = Array.from(NZ, (v, n) => Math.round((v - Z0[n]) * 1000)); for (let n = 0; n < NN; n++) {NX[n] = X0[n] + mvx.x[n] / 1000; NZ[n] = Z0[n] + mvx.z[n] / 1000;}
}
function solve({NN, Y, NX, NZ, NG, NW, PIN, FIX, HCLB, SLAVE, SEP, car, CLR, ADJ, interior, HR}) {
  const t0 = Date.now(), Y0 = Float64Array.from(Y), G1 = (x, z) => Math.max(ground(x, z), 0);
  // 端点：只连一条路的路头落在地上的，固定；中间那些「贴地」的点可以在地面上 3 厘米～0.9 米之间动
  const ends = new Uint8Array(NN), hard = new Uint8Array(NN), tri = [], slopes = [];
  for (const w of car) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) if (NW[p.n].size === 1 && PIN[p.n]) ends[p.n] = 1;
  for (let n = 0; n < NN; n++) if (ends[n] || !isNaN(FIX[n])) hard[n] = 1;
  const seq = car.map(w => {const s = []; for (const p of w.pts) if (!s.length || s[s.length - 1] !== p.n) s.push(p.n); return s;}), D = (a, b) => Math.max(.05, Math.hypot(NX[a] - NX[b], NZ[a] - NZ[b]));
  car.forEach((w, i) => {const s = seq[i]; for (let k = 1; k < s.length; k++) slopes.push([s[k - 1], s[k], D(s[k - 1], s[k]), w.g]); for (let k = 1; k + 1 < s.length; k++) tri.push([s[k - 1], s[k], s[k + 1]]);});
  // 接口：两条路首尾相接、或从主线中段岔出去，顺着走的每一对都要顺
  {const inc = new Map(); car.forEach((w, i) => {const s = seq[i]; s.forEach((n, k) => {if (NW[n].size < 2) return; if (!inc.has(n)) inc.set(n, []); if (k) inc.get(n).push([s[k - 1], i]); if (k + 1 < s.length) inc.get(n).push([s[k + 1], i]);});});
    for (const [n, l] of inc) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) {if (l[a][1] === l[b][1]) continue; const A = l[a][0], B = l[b][0], c = ((NX[A] - NX[n]) * (NX[B] - NX[n]) + (NZ[A] - NZ[n]) * (NZ[B] - NZ[n])) / (D(A, n) * D(B, n)); if (c < -.8) tri.push([A, n, B]);}}
  // 落地：路头再往外 8 米是地面，坡也要顺过去
  const extra = []; car.forEach((w, i) => {const s = seq[i]; if (s.length < 2) return; for (const [e, q] of [[s[0], s[1]], [s[s.length - 1], s[s.length - 2]]]) if (ends[e]) {const L = D(e, q), X = NX[e] + (NX[e] - NX[q]) / L * 8, Z = NZ[e] + (NZ[e] - NZ[q]) / L * 8; extra.push([q, e, L, G1(X, Z) + .05]);}});
  const T = tri.map(([a, b, c]) => {const L1 = D(a, b), L2 = D(b, c); return {a, b, c, t: L1 / (L1 + L2), m: K / 2 * L1 * L2};});
  const sep = SEP.filter(s => !SLAVE.has(s.n)).map(s => ({n: s.n, p: s.B.pts[s.kb].n, q: s.B.pts[s.kb + 1].n, t: s.t})), sepS = SEP.filter(s => SLAVE.has(s.n)).map(s => {const m = SLAVE.get(s.n); return {n: m.t < .5 ? m.B.pts[m.kb].n : m.B.pts[m.kb + 1].n, p: s.B.pts[s.kb].n, q: s.B.pts[s.kb + 1].n, t: s.t};});
  for (const s of [...sep, ...sepS]) s.g = Math.min(6.6, Y[s.n] - (Y[s.p] * (1 - s.t) + Y[s.q] * s.t)); const SP = [...sep, ...sepS].filter(s => s.g > 5);   // 原来高差不到 5 米的是在合流，不算净空
  const lo = new Float64Array(NN), hi = new Float64Array(NN).fill(1e9); for (let n = 0; n < NN; n++) {lo[n] = Math.max(Math.min(Y[n], NG[n] + .05), NG[n] + .03); if (PIN[n]) hi[n] = Math.max(Y[n] + .6, NG[n] + (HR[n] < -.3 ? 8 : 1.6)); if (HCLB[n] > -1e8) lo[n] = Math.max(lo[n], Math.min(Y[n], HCLB[n] - .6));}
  // 桥头钻进陡坎的：往前 20 米内地面最高到哪，桥面就许抬到哪（再加 0.6 米），不然只能在坎底下折一下
  for (const s of seq) for (let k = 0; k < s.length; k++) {const n = s[k]; if (!PIN[n]) continue; let m = -1e9; for (const d of [-1, 1]) for (let j = k, L = 0; j >= 0 && j < s.length && L < 20; j += d) {m = Math.max(m, NG[s[j]]); if (s[j + d] != null) L += D(s[j], s[j + d]);} hi[n] = Math.max(hi[n], m + .6);}
  // 两条匝道在地面上头碰头接着的点：那儿是路口，地面路也接进来，不许抬离地面（不然落地处一道坎）
  {let k = 0; for (const w of car) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) {const n = p.n; if (hard[n] || Y0[n] - NG[n] > .2 || HCLB[n] > -1e8 && HCLB[n] > Y0[n]) continue; hi[n] = Math.min(hi[n], Math.max(NG[n] + .1, Y0[n])); lo[n] = Math.min(lo[n], hi[n]); k++;} console.log('地面路口不许抬的端点', k);}
  // BRT 主线的高度不动（车站、公交、灯带按它摆）：自己折的地方最多挪 0.3 米
  for (const w of car) if (w.g === .068) for (const p of w.pts) {const n = p.n; if (hard[n] || HR[n] < 10) continue; lo[n] = Math.max(lo[n], Y[n] - .3); hi[n] = Math.min(hi[n], Y[n] + .3);}
  // 首尾相接的两条：后一条的点投影在前一条端点上（超出了它的范围），锁成同高等于在坡中间硬铺一小段平的，去掉
  for (const [n, s] of [...SLAVE]) {const P = s.B.pts, e = s.kb === 0 && s.t < 1e-6 ? P[0].n : s.kb === P.length - 2 && s.t > 1 - 1e-6 ? P[P.length - 1].n : -1; if (e >= 0 && [...NW[n]].some(w => NW[e].has(w))) {SLAVE.delete(n); unl++;}}
  console.log('去掉多余的锁', unl);
  const sl = [...SLAVE].map(([n, s]) => [n, s.B.pts[s.kb].n, s.B.pts[s.kb + 1].n, s.t]).filter(q => !hard[q[0]]), isS = new Uint8Array(NN); for (const q of sl) isS[q[0]] = 1;
  // 约束都按「1 = 正好到限」归一：坡度变化、坡度可以超（超得越多代价越大），锁定、净空、地面是硬的
  const rows = [], w = new Float64Array(NN); for (let n = 0; n < NN; n++) w[n] = hard[n] ? 1e7 : isS[n] ? .02 : 1;
  for (const q of T) {const s = 1 / Math.max(q.m, 1e-3); rows.push({i: [q.a, q.b, q.c], a: [-(1 - q.t) * s, s, -q.t * s], l: -1, u: 1, c: 200, r: .3});}
  for (const [a, b, L, g] of slopes) {const s = 1 / (g * L); rows.push({i: [a, b], a: [-s, s], l: -1, u: 1, c: 2000, r: 3});}
  for (const [q, e, L, yg] of extra) {const t = L / (L + 8), m = K * L * 8 + .02; rows.push({i: [e, q], a: [1 / m, -(1 - t) / m], l: yg * t / m - 1, u: yg * t / m + 1, c: 60, r: .3});}
  for (const s of SP) rows.push({i: [s.n, s.p, s.q], a: [1, -(1 - s.t), -s.t], l: s.g, u: 1e9, c: Infinity, r: 60});
  for (const [n, p, q, t] of sl) rows.push({i: [n, p, q], a: [1, -(1 - t), -t], l: 0, u: 0, c: Infinity, r: 1000});
  for (let n = 0; n < NN; n++) if (!hard[n]) rows.push({i: [n], a: [1], l: lo[n], u: hi[n], c: Infinity, r: 30});
  Y.set(solveQP(NN, Y0, w, rows, SWEEPS, SWEEPS / 5 | 0));
  for (let r = 0; r < 3; r++) for (const [n, p, q, t] of sl) Y[n] = Y[p] * (1 - t) + Y[q] * t;
  // 结果
  const J = T.map(q => {const L1 = D(q.a, q.b), L2 = D(q.b, q.c); return [Math.abs((Y[q.c] - Y[q.b]) / L2 - (Y[q.b] - Y[q.a]) / L1), q, (L1 + L2) / 2];}), J0 = T.map(q => Math.abs((Y0[q.c] - Y0[q.b]) / D(q.b, q.c) - (Y0[q.b] - Y0[q.a]) / D(q.a, q.b)));
  const cnt = v => J.filter(q => q[0] > v).length, cnt0 = v => J0.filter(q => q > v).length; console.log('折坡 >3%', cnt0(.03), '→', cnt(.03), ' >1.5%', cnt0(.015), '→', cnt(.015), ' 用时', Date.now() - t0, 'ms');
  const sv = slopes.map(([a, b, L, g]) => Math.abs(Y[b] - Y[a]) / L); console.log('坡度 >7%', sv.filter(v => v > .07).length, ' >9%', sv.filter(v => v > .09).length, '最大', (Math.max(...sv) * 100).toFixed(1) + '%', ' 原来 >7%', slopes.filter(([a, b, L]) => Math.abs(Y0[b] - Y0[a]) / L > .07).length);
  let mxd = 0, mean = 0; for (let n = 0; n < NN; n++) {const d = Math.abs(Y[n] - Y0[n]); mxd = Math.max(mxd, d); mean += d;} console.log('挪动 最大', mxd.toFixed(2), '平均', (mean / NN).toFixed(2), ' 净空少了', SP.filter(s => Y[s.n] - Y[s.p] * (1 - s.t) - Y[s.q] * s.t < s.g - .1).length, '/', SP.length);
  const seen = new Set(); console.log(J.sort((a, b) => b[0] - a[0]).filter(([v, q]) => {const k = Math.round(NX[q.b] / 60) + ',' + Math.round(NZ[q.b] / 60); return v > .025 && !seen.has(k) && seen.add(k);}).slice(0, 24).map(([v, q]) => `${NX[q.b] | 0},${NZ[q.b] | 0} ${(v * 100).toFixed(0)}% ${hard[q.b] ? '端' : ''}${PIN[q.b] ? '地' : ''}${isS[q.b] ? '锁' : ''}${[...NW[q.b]].map(w => w.m.hw.slice(0, 9)).join('+')}`).join(' | '), '共', seen.size, '处');
  // 陡坡按路归拢：--steep
  if (process.argv.includes('--steep')) car.map((w, i) => {const s = seq[i]; let m0 = 0, m1 = 0, l0 = 0, l1 = 0, at = 0; for (let k = 1; k < s.length; k++) {const L = D(s[k - 1], s[k]), a = Math.abs(Y0[s[k]] - Y0[s[k - 1]]) / L, b = Math.abs(Y[s[k]] - Y[s[k - 1]]) / L; if (L < 1) continue; if (a > .07) l0 += L; if (b > .07) l1 += L; m0 = Math.max(m0, a); if (b > m1) {m1 = b; at = s[k];}} return {w, m0, m1, l0, l1, at};}).filter(q => q.l1 > 0).sort((a, b) => b.l1 * b.m1 - a.l1 * a.m1).slice(0, 26).forEach(q => console.log(q.w.i, q.w.m.nm || q.w.m.hw, '长', q.w.len | 0, '端', [q.w.pts[0].n, q.w.pts[q.w.pts.length - 1].n].map(n => `${(Y0[n] - NG[n]).toFixed(1)}${hard[n] ? 'H' : ''}`).join('→'), '最陡', (q.m0 * 100).toFixed(0), '→', (q.m1 * 100).toFixed(0), '% 超7%米数', q.l0 | 0, '→', q.l1 | 0, '@', NX[q.at] | 0, NZ[q.at] | 0));
  // 看剖面：--at=x,z
  for (const arg of process.argv) {const m = /^--at=(-?\d+),(-?\d+)/.exec(arg); if (!m) continue; let B = 1e9, n0; for (let n = 0; n < NN; n++) {const d = Math.hypot(NX[n] - m[1], NZ[n] - m[2]); if (d < B) {B = d; n0 = n;}}
    for (const w of NW[n0]) {const s = seq[car.indexOf(w)], i = s.indexOf(n0); console.log('路', w.i, w.m.id, w.m.nm || w.m.hw, '宽', w.w, '长', w.len | 0, '第', i, '/', s.length); console.log(s.slice(Math.max(0, i - 12), i + 13).map((n, k, a) => `${k ? D(a[k - 1], n).toFixed(0) : ''}m 地${NG[n].toFixed(1)} 据${HR[n]?.toFixed(1)} 原${Y0[n].toFixed(1)} 新${Y[n].toFixed(1)}${PIN[n] ? 'P' : ''}${hard[n] ? 'H' : ''}${isS[n] ? 'S' + SLAVE.get(n).B.i : ''}${n === n0 ? '*' : ''}`).join(' | '));}}
  for (const arg of process.argv) {const m = /^--way=(\d+)/.exec(arg); if (!m) continue; const w = car.find(w => w.i === +m[1]), s = seq[car.indexOf(w)], st = Math.max(1, Math.floor(s.length / 26)); console.log('整条', w.i, w.m.nm || w.m.hw, '长', w.len | 0, w.g); console.log(s.filter((n, k) => k % st === 0 || k === s.length - 1 || NW[n].size > 1).map(n => {const c = SP.filter(q => q.n === n || q.p === n || q.q === n).map(q => (q.n === n ? '上' : '下') + (Y[q.n] - Y[q.p] * (1 - q.t) - Y[q.q] * q.t - q.g).toFixed(1)); return `${NX[n] | 0},${NZ[n] | 0} 地${NG[n].toFixed(0)} 据${HR[n].toFixed(0)} 原${Y0[n].toFixed(1)} 新${Y[n].toFixed(1)}${PIN[n] ? 'P' : ''}${isS[n] ? 'S' + SLAVE.get(n).B.i : ''}${c.length ? '(' + c.slice(0, 2) + ')' : ''}${NW[n].size > 1 ? '<' + [...NW[n]].map(w => w.i) + '>' : ''}`;}).join(' | '));}
  const y = []; let v = 0; for (let n = 0; n < NN; n++) {const q = Math.round(Y[n] * 1000); y.push(q - v); v = q;} out = {n: NN, h: mvx.h, x: mvx.x, z: mvx.z, y}; return NN;
}
viaductCore({W, META: R('deck_meta.json'), DESIGN: new Map((R('viaduct_design.json').roads || []).map(q => [q.id, q])), NOISE: R('deck_noise.json'), ground, SMOOTH: {solve, plan}});
if (process.argv[2] !== 'x') {const f = new URL('../../v2/data/deck_smooth.json', import.meta.url); fs.writeFileSync(f, JSON.stringify(out)); console.log('写好', (fs.statSync(f).size / 1024).toFixed(0), 'KB');}
