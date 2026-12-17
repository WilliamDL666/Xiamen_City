// 道路精修的数据（地编 2026-12-18）：给一条路的中线和类型，自动量出路缘、人行道、外侧空地、分隔带、车道中线，写 v2/data/refine_paths.json（v2/path_refine.js 读）
// node tools/v2/refine_data.mjs [--show]。要加路就在 ROADS 里加一条：{name, type: 'street' | 'sea', line: 中线 [[x,z]…]（或 lanes：street.json 里相邻两条车道线，取中间）, clip: [x0,z0,x1,z1]}
import fs from 'fs';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url))), S = R('street.json'), W = R('world.json'), CH = W.chunk, C = new Map(), SHOW = process.argv.includes('--show');
const ROADS = [
  {name: '思明南路', type: 'street', lanes: [2228, 3523], clip: [-1135, -905, -1015, -752]},
  {name: '沙坡尾外海堤', type: 'sea', coast: 4, clip: [-1009.5, 198, -892, 330]},
];
const ch = (i, j) => {const k = i + '_' + j; if (!C.has(k)) {let d = null; try {d = R(`c/${k}.json`);} catch {} C.set(k, d);} return C.get(k);};
const inR = (rs, x, z) => {let c = false; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [a, b] = r[i], [d, e] = r[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c;} return c;}, hit = (l, x, z) => (l || []).some(p => inR(p, x, z));
const cls = (x, z) => {const d = ch(Math.floor(x / CH), Math.floor(z / CH)); return !d ? ' ' : d.b.some(b => b.p && inR([b.p], x, z)) ? 'B' : hit(d.car, x, z) ? 'C' : hit(d.side, x, z) ? 's' : hit(d.foot, x, z) ? 'f' : ['park', 'grass', 'wood', 'open'].some(k => hit(d.green?.[k], x, z)) ? 'g' : '.';};
const r2 = v => Math.round(v * 100) / 100, hyp = Math.hypot;
export function resample(P, step) {const out = [P[0]]; let left = step; for (let i = 1; i < P.length; i++) {let [ax, az] = P[i - 1]; const [bx, bz] = P[i]; let L = hyp(bx - ax, bz - az); while (L >= left) {const t = left / L; ax += (bx - ax) * t; az += (bz - az) * t; out.push([ax, az]); L -= left; left = step;} left -= L;} return out;}
const inC = (c, [x, z]) => x > c[0] && x < c[2] && z > c[1] && z < c[3], nearest = (P, [x, z]) => P.reduce((m, p) => hyp(p[0] - x, p[1] - z) < hyp(m[0] - x, m[1] - z) ? p : m);
const med5 = (a, k) => a.slice(Math.max(0, k - 3), k + 4).filter(v => v != null).sort((p, q) => p - q), median = l => l.length ? l[l.length >> 1] : null;
// 留空的地方：斑马线、公交站、任务点；穿过绿带的步行线（步行线的点），外侧的步道
function around(out, line, R, foot) {
  const nr = ([x, z], d) => line.some(p => hyp(p[0] - x, p[1] - z) < d), cs = new Set(line.flatMap(p => [-30, 30].flatMap(a => [-30, 30].map(b => Math.floor((p[0] + a) / CH) + '_' + Math.floor((p[1] + b) / CH))))); out.keep = [];
  for (const k of cs) {const [i, j] = k.split('_').map(Number), d = ch(i, j); for (const z of d?.z || []) if (nr(z, R)) out.keep.push(['斑马线', r2(z[0]), r2(z[1]), 6]);}
  for (const b of S.bus || []) if (nr(b, R + 2)) out.keep.push(['公交站', r2(b[0]), r2(b[1]), 9]);
  try {const seen = new Set(), walk = o => {if (!o || typeof o !== 'object') return; const x = o.x ?? (Array.isArray(o) && typeof o[0] === 'number' ? o[0] : undefined), z = o.z ?? (Array.isArray(o) && typeof o[1] === 'number' ? o[1] : undefined); if (typeof x === 'number' && typeof z === 'number' && nr([x, z], R)) {const k = (x | 0) + ',' + (z | 0); if (!seen.has(k)) {seen.add(k); out.keep.push(['任务点', r2(x), r2(z), 4]);}} for (const v of Object.values(o)) walk(v);}; walk(R('content/taskpoints.json'));} catch {}
  out.peds = S.peds.filter(p => p.p.some(a => nr(a, R))).map(p => {const l = p.p, i0 = l.findIndex(a => nr(a, R + 12)), i1 = l.length - 1 - [...l].reverse().findIndex(a => nr(a, R + 12)); return {w: p.w, p: l.slice(i0, i1 + 1)};}).filter(p => p.p.length > 1);
  out.bld = [...cs].flatMap(k => (C.get(k)?.b || []).filter(b => b.p?.some((p, i) => {const q = b.p[(i + 1) % b.p.length]; return nr(p, R + 6) || nr([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], R + 6);})).map(b => b.p.map(p => p.map(v => Math.round(v * 10) / 10))));   // 近旁的楼：树、椅子、灌木避开
  if (foot) {const f = out.peds.filter(p => p.w < 1.2 && p.p.length > 20).sort((a, b) => b.p.length - a.p.length)[0]; out.foot = f ? [f.p] : [];}
}
// 海边：海岸线哪几段（第几条线、起止序号，按走的方向）＋ 岸边步道
function sea(q) {
  let c = resample(W.coast[q.coast], 1).filter(p => inC(q.clip, p)).reverse(); const ped = S.peds.filter(p => p.w < 1.2 && p.p.filter(a => inC(q.clip, a)).length > 30).sort((a, b) => b.p.length - a.p.length)[0], path = resample(ped.p.filter(a => inC(q.clip, a)), 1);
  const out = {name: q.name, type: 'sea', quay: c.map(p => p.map(r2)), path: path.map(p => p.map(r2))}; around(out, path, 24, 0); out.peds = out.peds.filter(p => p.w > 1.2 || !p.p.some(a => hyp(a[0] - path[20][0], a[1] - path[20][1]) < 3)); return out;
}
function street(q) {
  const line = resample(q.line || S.lanes[q.lanes[0]].p.filter(p => inC(q.clip, p)).map(p => {const o = nearest(S.lanes[q.lanes[1]].p, p); return [(p[0] + o[0]) / 2, (p[1] + o[1]) / 2];}), 2), N = line.length;
  const nrm = line.map((_, k) => {const a = line[Math.max(0, k - 2)], b = line[Math.min(N - 1, k + 2)], L = hyp(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];});
  const out = {name: q.name, type: 'street', line: line.map(p => p.map(r2)), sides: [], roads: [], med: null};
  const scan = [1, -1].map(sd => line.map((p, k) => {let s = ''; for (let d = 0; d < 34; d += .1) s += cls(p[0] + nrm[k][0] * sd * d, p[1] + nrm[k][1] * sd * d);
    const c0 = s.search('C'); if (c0 < 0 || c0 > 60) return null; let c1 = c0; while (c1 < 340 && /C/.test(s.slice(c1, c1 + 12))) c1 += s[c1] === 'C' ? 1 : s.slice(c1).search('C'); const r = s.slice(c1), m = /^(s*)(\.*)(.)/.exec(r); if (!m) return null;
    return {a: c0 / 10, b: c1 / 10, s: m[1].length / 10, e: m[2].length / 10, n: m[3], f: ((/^s*\.*(f+)/.exec(r) || [, ''])[1].length) / 10};}));
  for (const [i, sd] of [[0, 1], [1, -1]]) {const L = scan[i], B = L.map((_, k) => median(med5(L.map(o => o && o.b), k))), A = L.map((_, k) => median(med5(L.map(o => o && o.a), k)));
    if (SHOW) console.log(q.name, sd > 0 ? '右' : '左', L.map((o, k) => k % 3 ? '' : `${line[k][1] | 0}:` + (o ? `${o.a}/${o.b}/${o.s}/${o.e}${o.n}${o.f}` : '×')).filter(Boolean).join(' '));
    let run = null; const ok = k => L[k] && L[k].s > 2.6 && Math.abs(L[k].b - B[k]) < .8; for (let k = 0; k < N; k++) {if (ok(k)) {if (!run) out.sides.push(run = {sd, p: [], o: []}); run.p.push([line[k][0] + nrm[k][0] * sd * B[k], line[k][1] + nrm[k][1] * sd * B[k]].map(r2)); const o = L[k]; run.o.push([o.s, o.e, o.n, o.f]);} else if (run && !ok(k + 1)) run = null; else if (run) {const o = L[k - 1]; run.p.push([line[k][0] + nrm[k][0] * sd * B[k], line[k][1] + nrm[k][1] * sd * B[k]].map(r2)); run.o.push([o.s, o.e, o.n, o.f]);}}
    out.roads.push({w: r2(median(B.map((b, k) => b == null ? null : b - A[k]).filter(v => v != null).sort((a, b) => a - b))), p: line.map((p, k) => B[k] == null ? null : [p[0] + nrm[k][0] * sd * (A[k] + B[k]) / 2, p[1] + nrm[k][1] * sd * (A[k] + B[k]) / 2].map(r2)).filter(Boolean), a: r2(median(A.filter(v => v != null).sort((a, b) => a - b)))});
  }
  out.sides = out.sides.filter(s => s.p.length > 8); if (out.roads[0].a > .5) out.med = {w: r2(out.roads[0].a + out.roads[1].a), p: out.line};
  if (out.med) out.med.h = scan[0].map((o, k) => o && scan[1][k] ? r2(Math.min(o.a, scan[1][k].a)) : 0);   // 分隔带每处半宽
  out.lamps = S.lamps.filter(p => line.some(q => hyp(p[0] - q[0], p[1] - q[1]) < 14)); around(out, line, 20, 1);
  return out;
}
const out = ROADS.map(q => q.type === 'sea' ? sea(q) : street(q));
if (SHOW) for (const o of out) if (o.type === 'sea') console.log(o.name, '岸线', o.quay.length, o.quay[0], o.quay[o.quay.length - 1], '步道', o.path.length, o.path[0], o.path[o.path.length - 1], '步行线', o.peds.map(p => p.w + ':' + p.p.length), JSON.stringify(o.keep)); else console.log(o.name, '长', o.line.length * 2, '侧', o.sides.map(s => s.sd + ':' + s.p.length * 2 + 'm'), '路面宽', o.roads.map(r => r.w), '分隔带', o.med?.w, '灯', o.lamps.length, '步行线', o.peds.map(p => p.w + ':' + p.p.length).join(), '步道', o.foot.map(f => f.length), '留空', JSON.stringify(o.keep));
else fs.writeFileSync(new URL('../../v2/data/refine_paths.json', import.meta.url), JSON.stringify(out));
