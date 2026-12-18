// 新路铺全城的数据（地编 2026-12-18，任务书 docs/任务书_1218_新路铺全城.md）：主路、次路两边的人行道，自动量出来
// node tools/v2/refine_auto.mjs [--box x0,z0,x1,z1]   → v2/data/refine/index.json + v2/data/refine/<i>_<j>.json（按 256 米地块分，边走边读）
// 做法：street.json 里限速 ≥ 11 的车道（主路、次路），每 2 米往左右两边扫：脚下是车行道、4.6 米内到路缘、外面有 ≥ 2.6 米人行道，
// 那一边就是「最外侧车道 → 路缘」。路缘线和人行道、外侧空地、楼的量法和 refine_data.mjs 的 street() 一样（o = [人行道宽, 外侧空地宽, 再外面是什么, 步道宽]）。
// 一侧一条，切成 ≤ 150 米一段（段与段首尾相接，只有真正的头尾收口）。跳过：高架上的车道、邮轮码头一带和北部机场（Codex 做）、两段样板路。
import fs from 'fs';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url))), S = R('street.json'), W = R('world.json'), CH = W.chunk, C = new Map();
const OUT = new URL('../../v2/data/refine/', import.meta.url), arg = process.argv.indexOf('--box'), BOX = arg > 0 ? process.argv[arg + 1].split(',').map(Number) : null;
export const SKIP = [
  ['邮轮码头一带（Codex）', -2600, -5800, -1500, -4300],
  ['北部机场（Codex）', -1e5, -1e5, 1e5, -7900],
  ['样板 · 思明南路', -1135, -905, -1015, -752],
  ['样板 · 沙坡尾外海堤', -1009.5, 198, -892, 330],
];
const r2 = v => Math.round(v * 100) / 100, r1 = v => Math.round(v * 10) / 10, hyp = Math.hypot;
const ch = (i, j) => {const k = i + '_' + j; if (!C.has(k)) {let d = null; try {d = R(`c/${k}.json`);} catch {} if (d) d.bb = {car: bbs(d.car), side: bbs(d.side), foot: bbs(d.foot), b: (d.b || []).map(b => b.p ? bb1(b.p) : null)}; C.set(k, d);} return C.get(k);};
const bb1 = r => r.reduce((b, [x, z]) => [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)], [1e9, 1e9, -1e9, -1e9]), bbs = l => (l || []).map(p => bb1(p[0] || []));
const inR = (rs, x, z) => {let c = false; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [a, b] = r[i], [d, e] = r[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c;} return c;};
const inB = (b, x, z) => b && x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3];
const hit = (l, bb, x, z) => {if (!l) return false; for (let i = 0; i < l.length; i++) if (inB(bb[i], x, z) && inR(l[i], x, z)) return true; return false;};
// 地面分类：B 楼、C 车行道、s 人行道、f 步道、. 别的
const cls = (x, z) => {const d = ch(Math.floor(x / CH), Math.floor(z / CH)); if (!d) return ' '; for (let i = 0; i < d.b.length; i++) if (inB(d.bb.b[i], x, z) && inR([d.b[i].p], x, z)) return 'B'; return hit(d.car, d.bb.car, x, z) ? 'C' : hit(d.side, d.bb.side, x, z) ? 's' : hit(d.foot, d.bb.foot, x, z) ? 'f' : '.';};
export function resample(P, step) {const out = [P[0]]; let left = step; for (let i = 1; i < P.length; i++) {let [ax, az] = P[i - 1]; const [bx, bz] = P[i]; let L = hyp(bx - ax, bz - az); while (L >= left) {const t = left / L; ax += (bx - ax) * t; az += (bz - az) * t; out.push([ax, az]); L = hyp(bx - ax, bz - az); left = step;} left -= L;} return out;}
// 网格索引（点）
const grid = (pts, g = 32) => {const M = new Map(); pts.forEach((p, i) => {const k = Math.floor(p[0] / g) + ',' + Math.floor(p[1] / g); (M.get(k) || M.set(k, []).get(k)).push(i);}); return {g, M, near(x, z, r) {const o = []; for (let i = Math.floor((x - r) / g); i <= Math.floor((x + r) / g); i++) for (let j = Math.floor((z - r) / g); j <= Math.floor((z + r) / g); j++) for (const q of M.get(i + ',' + j) || []) o.push(q); return o;}};};
const DECK = []; for (const d of W.decks || []) for (const p of d.p || []) if (p[2] > 2.5) DECK.push(p); const GD = grid(DECK, 16);
const LAMP = grid(S.lamps), BUS = grid(S.bus || []);
const PEDP = []; S.peds.forEach((p, i) => p.p.forEach((a, k) => PEDP.push([a[0], a[1], i, k]))); const GP = grid(PEDP);
let TASK = []; try {const seen = new Set(), walk = o => {if (!o || typeof o !== 'object') return; const x = o.x ?? (Array.isArray(o) && typeof o[0] === 'number' ? o[0] : undefined), z = o.z ?? (Array.isArray(o) && typeof o[1] === 'number' ? o[1] : undefined); if (typeof x === 'number' && typeof z === 'number') {const k = (x | 0) + ',' + (z | 0); if (!seen.has(k)) {seen.add(k); TASK.push([x, z]);}} for (const v of Object.values(o)) walk(v);}; walk(R('content/taskpoints.json'));} catch {}
const GT = grid(TASK);
const skipAt = (x, z) => SKIP.some(([, a, b, c, d]) => x > a && z > b && x < c && z < d) || (BOX && !(x > BOX[0] && z > BOX[1] && x < BOX[2] && z < BOX[3]));
const elevated = (x, z) => GD.near(x, z, 9).some(i => hyp(DECK[i][0] - x, DECK[i][1] - z) < 9);
// 往一侧扫：返回 {b 路缘离车道中线多远, s 人行道宽, e 外侧空地宽, n 再外面, f 步道宽}；不像最外侧车道就 null
function scan(x, z, nx, nz) {
  let s = ''; for (let d = 0; d < 30; d += .2) s += cls(x + nx * d, z + nz * d);
  if (s[0] !== 'C') return null; let c1 = 0; while (c1 < s.length && s[c1] === 'C') c1++;
  if (c1 * .2 > 4.6 || c1 * .2 < 1.2) return null; const m = /^(s*)(\.*)(.)/.exec(s.slice(c1)); if (!m || m[1].length * .2 < 2.6) return null;
  return {b: c1 * .2, s: m[1].length * .2, e: m[2].length * .2, n: m[3], f: ((/^s*\.*(f+)/.exec(s.slice(c1)) || [, ''])[1].length) * .2};
}
const med = (a, k) => {const l = a.slice(Math.max(0, k - 3), k + 4).filter(v => v != null).sort((p, q) => p - q); return l.length ? l[l.length >> 1] : null;};
// ---- 量 ----
const t0 = Date.now(), runs = [], CURB = new Map(), ck = (x, z) => Math.floor(x / 1.5) + ',' + Math.floor(z / 1.5);
const taken = (x, z) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (CURB.has((Math.floor(x / 1.5) + i) + ',' + (Math.floor(z / 1.5) + j))) return true; return false;};
let nLane = 0, nPt = 0;
for (const lane of S.lanes) {
  if (lane.v < 11) continue; const line = resample(lane.p, 2), N = line.length; if (N < 12) continue;
  if (!line.some(p => !skipAt(p[0], p[1]))) continue; nLane++;
  const nrm = line.map((_, k) => {const a = line[Math.max(0, k - 2)], b = line[Math.min(N - 1, k + 2)], L = hyp(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];});
  // 哪一边是路缘：每 8 个点试一下，多的那边
  let vote = [0, 0]; for (let k = 0; k < N; k += 8) for (const [i, sd] of [[0, 1], [1, -1]]) if (scan(line[k][0], line[k][1], nrm[k][0] * sd, nrm[k][1] * sd)) vote[i]++;
  const best = vote[0] >= vote[1] ? 0 : 1; if (vote[best] < 2) continue; const sd = best ? -1 : 1;
  const L = line.map((p, k) => skipAt(p[0], p[1]) || elevated(p[0], p[1]) ? null : scan(p[0], p[1], nrm[k][0] * sd, nrm[k][1] * sd)); nPt += N;
  const B = L.map((_, k) => med(L.map(o => o && o.b), k));
  let run = null; const ok = k => L[k] && B[k] != null && Math.abs(L[k].b - B[k]) < .8;
  for (let k = 0; k < N; k++) {
    const good = ok(k), cx = good ? line[k][0] + nrm[k][0] * sd * B[k] : 0, cz = good ? line[k][1] + nrm[k][1] * sd * B[k] : 0;
    if (good && !taken(cx, cz)) {if (!run) runs.push(run = {sd, p: [], o: [], v: lane.v}); run.p.push([r2(cx), r2(cz)]); const o = L[k]; run.o.push([r1(o.s), r1(o.e), o.n, r1(o.f)]);}
    else run = null;
  }
  // 这条车道量完才登记路缘，同一条车道自己不挡自己
  // 两条车道中间的窄岛（人行道外面紧接着又是车行道）：对面那条车道再量就是同一条岛，把岛的对边也登记上，对面不再量（不然两段叠在一起闪）
  for (const r of runs.slice(-50)) if (!r.reg) {r.p.forEach(([x, z], k) => {CURB.set(ck(x, z), 1); const o = r.o[k]; if (o[2] === 'C' && o[1] < 1.5) {const a = r.p[Math.max(0, k - 1)], b = r.p[Math.min(r.p.length - 1, k + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, w = o[0] + o[1]; CURB.set(ck(x - (b[1] - a[1]) / l * r.sd * w, z + (b[0] - a[0]) / l * r.sd * w), 1);}}); r.reg = 1;}
}
// 路缘线的方向：人行道在前进方向的哪一侧由 sd 定。这里统一成「路缘往外是人行道」= 左手法线朝外（与 layout() 的 s.sd > 0 约定一致：p 顺着走，nx,nz 指向人行道）
const good = runs.filter(r => r.p.length >= 12);
// ---- 切段、配上周围的东西 ----
const tiles = new Map(); let km = 0, nPiece = 0;
const around = (line, Rr) => {
  const out = {keep: [], lamps: [], peds: [], bld: []}, seenK = new Set(), near = (x, z, r) => line.some(p => hyp(p[0] - x, p[1] - z) < r);
  const cs = new Set(); for (const p of line) for (const a of [-30, 30]) for (const b of [-30, 30]) cs.add(Math.floor((p[0] + a) / CH) + '_' + Math.floor((p[1] + b) / CH));
  for (const k of cs) {const [i, j] = k.split('_').map(Number), d = ch(i, j); for (const z of d?.z || []) if (near(z[0], z[1], Rr)) out.keep.push(['斑马线', r2(z[0]), r2(z[1]), 6]);
    for (const b of d?.b || []) if (b.p && b.p.some((p, i) => {const q = b.p[(i + 1) % b.p.length]; return near(p[0], p[1], Rr + 6) || near((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Rr + 6);})) out.bld.push(b.p.map(p => p.map(r1)));}
  const seen = new Set(); for (const p of line) {
    for (const i of BUS.near(p[0], p[1], Rr + 2)) if (!seen.has('b' + i) && hyp(S.bus[i][0] - p[0], S.bus[i][1] - p[1]) < Rr + 2) {seen.add('b' + i); out.keep.push(['公交站', r2(S.bus[i][0]), r2(S.bus[i][1]), 9]);}
    for (const i of GT.near(p[0], p[1], Rr)) if (!seen.has('t' + i) && hyp(TASK[i][0] - p[0], TASK[i][1] - p[1]) < Rr) {seen.add('t' + i); out.keep.push(['任务点', r2(TASK[i][0]), r2(TASK[i][1]), 4]);}
    for (const i of LAMP.near(p[0], p[1], 14)) if (!seen.has('l' + i) && hyp(S.lamps[i][0] - p[0], S.lamps[i][1] - p[1]) < 14) {seen.add('l' + i); out.lamps.push(S.lamps[i]);}
  }
  const pk = new Map(); for (const p of line) for (const i of GP.near(p[0], p[1], Rr)) {const [x, z, pi, k] = PEDP[i]; if (hyp(x - p[0], z - p[1]) < Rr) {const e = pk.get(pi) || [k, k]; pk.set(pi, [Math.min(e[0], k), Math.max(e[1], k)]);}}
  for (const [pi, [a, b]] of pk) {const P = S.peds[pi]; const l = P.p.slice(Math.max(0, a - 6), b + 7); if (l.length > 1) out.peds.push({w: P.w, p: l.map(q => q.map(r2))});}
  return out;
};
for (const r of good) {
  const N = r.p.length; for (let i = 1; i < N; i++) km += hyp(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1]) / 1000;
  const parts = Math.max(1, Math.round(N / 75)), step = Math.ceil(N / parts);
  for (let a = 0; a < N - 1; a += step) {
    const b = Math.min(N, a + step + 1), p = r.p.slice(a, b), o = r.o.slice(a, b); if (p.length < 4) continue;
    const mid = p[p.length >> 1], key = Math.floor(mid[0] / CH) + '_' + Math.floor(mid[1] / CH);
    const piece = {name: '主路次路', type: 'street', auto: 1, capA: a === 0 ? 1 : 0, capB: b >= N ? 1 : 0, line: p, sides: [{sd: r.sd, p, o}], roads: [], med: null, ...around(p, 20), foot: []};
    (tiles.get(key) || tiles.set(key, []).get(key)).push(piece); nPiece++;
  }
}
// ---- 海边步道：沿着海岸线走的步行小路（street.json peds 里 w < 1.2 的线），在岸线陆地一侧 7.5～30 米的那几段 ----
// 海堤、栏杆、5 米石板带是 landmarks.js 开局就建好的，这里不动；只铺步道本身（5.2 米宽、两边矮路缘）和路边的灯、椅子、灌木
const SEAP = []; W.coast.forEach((c, ci) => {for (let i = 0; i + 1 < c.length; i++) {const [x0, z0] = c[i], [x1, z1] = c[i + 1], L = hyp(x1 - x0, z1 - z0); if (L < .01) continue; for (let d = 0; d < L; d += 2) SEAP.push([x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L, (z1 - z0) / L, -(x1 - x0) / L]);}});
// 湖（筼筜湖等，data/lake_edge.json）：护岸、栏杆是 lake_edge.js 的；陆地一侧 = 往外 2 米不在水里的那一侧
for (const lk of R('lake_edge.json').lakes || []) {const rs = lk.r.map(r => r.p); for (const ring of rs) for (let i = 0; i < ring.length; i++) {const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % ring.length], L = hyp(x1 - x0, z1 - z0); if (L < .01) continue; let nx = (z1 - z0) / L, nz = -(x1 - x0) / L;
  if (inR(rs, (x0 + x1) / 2 + nx * 2, (z0 + z1) / 2 + nz * 2)) {nx = -nx; nz = -nz;} for (let d = 0; d < L; d += 2) SEAP.push([x0 + (x1 - x0) * d / L, z0 + (z1 - z0) * d / L, nx, nz]);}}
const GS = grid(SEAP, 32); let seaKm = 0, nSea = 0;
const landV = (x, z) => {let best = null, bd = 30; for (const i of GS.near(x, z, 30)) {const p = SEAP[i], d = hyp(p[0] - x, p[1] - z); if (d < bd) {bd = d; best = p;}} return best ? (x - best[0]) * best[2] + (z - best[1]) * best[3] : null;};
for (const ped of S.peds) {
  if (ped.w >= 1.2) continue; const line = resample(ped.p, 2); let run = []; const flush = () => {
    if (run.length >= 40) {const N = run.length; for (let i = 1; i < N; i++) seaKm += hyp(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]) / 1000; const parts = Math.max(1, Math.round(N / 75)), step = Math.ceil(N / parts);
      for (let a = 0; a < N - 1; a += step) {const b = Math.min(N, a + step + 1), p = run.slice(a, b); if (p.length < 4) continue; const mid = p[p.length >> 1], key = Math.floor(mid[0] / CH) + '_' + Math.floor(mid[1] / CH);
        const pc = {name: '海边步道', type: 'sea', auto: 1, capA: a === 0 ? 1 : 0, capB: b >= N ? 1 : 0, path: p.map(q => q.map(r2)), ...around(p, 24), foot: []}; pc.peds = pc.peds.filter(q => q.w > 1.2);
        (tiles.get(key) || tiles.set(key, []).get(key)).push(pc); nSea++;}}
    run = [];};
  for (const p of line) {const v = skipAt(p[0], p[1]) || taken(p[0], p[1]) ? null : landV(p[0], p[1]); if (v !== null && v > 7.5) run.push(p); else flush();} flush();
}
console.log(`海边步道 ${seaKm.toFixed(1)} 公里、${nSea} 段`); nPiece += nSea; km += seaKm;
// ---- 路人的线路：原来离路缘 2.2 米、左右各散 1.4 米，会踩进设施带：离路缘 1.5～2.75 米的点挪到 2.72 米（和样板路一样），两头 8 米慢慢回到原位 ----
const CP = []; for (const r of good) {const N = r.p.length, U = []; let u = 0; for (let k = 0; k < N; k++) {if (k) u += hyp(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1]); U.push(u);}
  for (let k = 0; k < N; k++) {const a = r.p[Math.max(0, k - 1)], b = r.p[Math.min(N - 1, k + 1)], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l; CP.push([r.p[k][0], r.p[k][1], -tz * r.sd, tx * r.sd, tx, tz, Math.min(1, U[k] / 8, (u - U[k]) / 8)]);}}
const GC = grid(CP, 8), PEDS = {}; let nShift = 0;
S.peds.forEach((l, pi) => {if (l.w <= 1.2) return; const sh = []; l.p.forEach(([x, z], k) => {let best = null, bd = 9; for (const i of GC.near(x, z, 3.5)) {const c = CP[i], dx = x - c[0], dz = z - c[1], al = Math.abs(dx * c[4] + dz * c[5]), v = dx * c[2] + dz * c[3]; if (al < 1.6 && v > 1.5 && v < 2.75 && al < bd) {bd = al; best = [c, v];}}
  if (best) {const [c, v] = best, e = (2.72 - v) * Math.max(0, c[6]); if (e > .02) {sh.push([k, r2(c[2] * e), r2(c[3] * e)]); nShift++;}}}); if (sh.length) PEDS[pi] = sh;});
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(new URL('peds.json', OUT), JSON.stringify(PEDS));
console.log(`路人线路挪了 ${nShift} 个点（${Object.keys(PEDS).length} 条线）`);
for (const f of fs.readdirSync(OUT)) if (/^-?\d+_-?\d+\.json$/.test(f)) fs.unlinkSync(new URL(f, OUT));
const index = {v: 1, chunk: CH, skip: SKIP, km: +km.toFixed(1), pieces: nPiece, tiles: {}};
let bytes = 0; for (const [k, l] of tiles) {const s = JSON.stringify(l); bytes += s.length; fs.writeFileSync(new URL(k + '.json', OUT), s); const bb = l.reduce((b, q) => (q.line || q.path).reduce((c, [x, z]) => [Math.min(c[0], x), Math.min(c[1], z), Math.max(c[2], x), Math.max(c[3], z)], b), [1e9, 1e9, -1e9, -1e9]); index.tiles[k] = [l.length, ...bb.map(Math.round)];}
fs.writeFileSync(new URL('index.json', OUT), JSON.stringify(index));
console.log(`车道 ${nLane} 条、点 ${nPt}；路缘 ${good.length} 条、${km.toFixed(1)} 公里、${nPiece} 段、${tiles.size} 个地块、${(bytes / 1048576).toFixed(1)} MB；${((Date.now() - t0) / 1000).toFixed(0)} 秒`);
