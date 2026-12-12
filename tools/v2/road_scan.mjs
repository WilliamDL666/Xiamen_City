// 全城路面扫描（地编 12-13）：用 main.js 里同一份 ground()（地形网格 + 水边修正），
// 按近处地形网格（每块 256 米、64 格 = 4 米一格）算出画在地上的路面实际高度，找出：
//   A 路面台阶/尖：车道上 4 米内高低差折出一道棱（地形尖、陡坎）
//   B 路面陡坡：车道上横跨 4 米坡度 > 20%（像被抬起来、侧面露墙）
//   C 人行道悬空 / 被地形穿出：人行道每 5 米取一点贴地 +0.15 米，中间地形比它高或低太多
//   D 树池悬空 / 陷进地里：1.5 米树池四角地面和中心差 > 0.17 米
// 用法：node tools/v2/road_scan.mjs [输出 json 路径]   结果按 20 米一格合并成「处」，列数量和最严重的几处
import fs from 'node:fs';
const root = new URL('../../v2/', import.meta.url);
const rd = p => fs.readFileSync(new URL(p, root));
const W = JSON.parse(rd('data/world.json')), SHORE0 = JSON.parse(rd('data/shore.json'));
const G = W.grid, GI = new Int16Array(rd('data/' + G.bin).buffer.slice(0)), GH = new Float32Array(GI.length);
for (let i = 0; i < GH.length; i++) GH[i] = GI[i] / 10;
// 从 main.js 原样取 groundRaw / 水边修正 / ground
const src = fs.readFileSync(new URL('main.js', root), 'utf8');
let body = src.slice(src.indexOf('function groundRaw'), src.indexOf('const [BX0, BZ0'));
body = body.replace(/const SHORE = await [^\n]*\n/, 'const SHORE = SHORE0;\n');
const ground = new Function('W', 'G', 'GH', 'SHORE0', body + '\nreturn ground;')(W, G, GH, SHORE0);

const CH = W.chunk, N = 64, S = CH / N;
// 近处地形网格的高度（PlaneGeometry 三角形：对角线从 (ix, iy+1) 到 (ix+1, iy)）
const vcache = new Map();
const vtx = (x, z) => {const k = x + ',' + z; let v = vcache.get(k); if (v === undefined) {v = ground(x, z); vcache.set(k, v);} return v;};
function mesh(x, z) {
  const fx = Math.floor(x / S), fz = Math.floor(z / S), u = x / S - fx, v = z / S - fz;
  const x0 = fx * S, z0 = fz * S, a = vtx(x0, z0), b = vtx(x0, z0 + S), c = vtx(x0 + S, z0 + S), d = vtx(x0 + S, z0);
  return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v);
}
function pip(rings, x, z) {let ins = false; for (const r of rings) for (let k = 0, m = r.length - 1; k < r.length; m = k++) {const [xi, zi] = r[k], [xj, zj] = r[m]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;} return ins;}
function samples(polys, step) {
  const out = [];
  for (const rings of polys) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of rings[0]) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
    for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) for (let z = Math.ceil(z0 / step) * step; z <= z1; z += step) if (pip(rings, x, z)) out.push([x, z]);
  }
  return out;
}
const hits = {A: new Map(), B: new Map(), C_up: new Map(), C_float: new Map(), D: new Map()};
const put = (m, x, z, val) => {const k = Math.floor(x / 20) + ',' + Math.floor(z / 20); const o = m.get(k); if (!o || o.v < val) m.set(k, {x: Math.round(x), z: Math.round(z), v: +val.toFixed(2)});};
let nRoad = 0, nSide = 0, nTree = 0;
const files = fs.readdirSync(new URL('data/c/', root));
for (const f of files) {
  const d = JSON.parse(fs.readFileSync(new URL('data/c/' + f, root)));
  if (d.car && d.car.length) for (const [x, z] of samples(d.car, 2)) {
    nRoad++;
    const m0 = mesh(x, z);
    for (const [ex, ez] of [[1, 0], [0, 1], [.7071, .7071], [.7071, -.7071]]) {
      const p = mesh(x + ex * 2, z + ez * 2), q = mesh(x - ex * 2, z - ez * 2);
      const kink = Math.abs(p + q - 2 * m0), slope = Math.abs(p - q) / 4;
      if (kink > .5) put(hits.A, x, z, kink);
      if (slope > .2) put(hits.B, x, z, slope);
    }
  }
  if (d.side && d.side.length) for (const [x, z] of samples(d.side, 2.5)) {
    nSide++;
    const m0 = mesh(x, z);
    for (const [ex, ez] of [[1, 0], [0, 1]]) {
      const s = (ground(x + ex * 2.5, z + ez * 2.5) + ground(x - ex * 2.5, z - ez * 2.5)) / 2 + .15;
      if (m0 > s + .02) put(hits.C_up, x, z, m0 - s);
      if (s - m0 > .5) put(hits.C_float, x, z, s - m0);
    }
  }
  for (const [x, z, ty] of d.t || []) {
    if (ty !== 1 && ty !== 3) continue; nTree++;
    const g0 = ground(x, z); let hi = 0, lo = 0;
    for (const [a, b] of [[.75, .75], [-.75, .75], [.75, -.75], [-.75, -.75]]) {const g = mesh(x + a, z + b) - g0; hi = Math.max(hi, g); lo = Math.min(lo, g);}
    if (hi > .17 || lo < -.17) put(hits.D, x, z, Math.max(hi, -lo));
  }
}
const top = m => [...m.values()].sort((a, b) => b.v - a.v);
const res = {samples: {road2m: nRoad, side2_5m: nSide, treePits: nTree}};
const label = {A: '路面台阶/尖（4 米内折角 > 0.5 米）', B: '路面陡坡（> 20%）', C_up: '地形穿出人行道', C_float: '人行道悬空 > 0.5 米', D: '树池悬空或陷地 > 0.17 米'};
for (const k in hits) {const t = top(hits[k]); res[k] = {label: label[k], places: t.length, worst: t.slice(0, 12), all: t};}
const out = process.argv[2];
if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1));
for (const k in hits) console.log(label[k] + '：' + res[k].places + ' 处；最严重 ' + res[k].worst.slice(0, 4).map(o => `(${o.x},${o.z}) ${o.v}`).join(' '));
console.log('采样点', JSON.stringify(res.samples));
