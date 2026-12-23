// 新增四座商场：自动走一遍（生图建模 12-23）。node tools/v2/check_mall4.mjs [paji zhonghua …]（不带参数查全部做好的）
// 在 mall_core.js 的栅格上从正门开始逐格走（扶梯、直梯当成楼层之间的连线），查：
//   每家店的店门、每部扶梯上下口、每层电梯厅、所有出入口（正门、侧门、往酒店、往下沉花园）、花园台阶底 都走得到
// 不开浏览器，几秒跑完；任何一处走不到就列出来，退出码 1
import {layout, pip} from '../../v2/mall_core.js';
import {readdirSync, readFileSync} from 'node:fs';
// 不带参数：查全部做好的商场（v2/mall_<id>.js 里有 export const DEF 的）
const V2 = new URL('../../v2/', import.meta.url), ids = process.argv.slice(2).length ? process.argv.slice(2)
  : readdirSync(V2).filter(f => /^mall_\w+\.js$/.test(f) && /export const DEF\b/.test(readFileSync(new URL(f, V2), 'utf8'))).map(f => f.slice(5, -3)).sort((a, b) => (a !== 'paji') - (b !== 'paji') || a.localeCompare(b));
let bad = 0;
for (const id of ids) {
  const t0 = Date.now(), {DEF} = await import(`../../v2/mall_${id}.js`), L = layout(DEF), R = L.raster, {W, H} = R, D2R = Math.PI / 180;
  const ok = (k, i, j) => i >= 0 && j >= 0 && i < W && j < H && (R.lv[k][j * W + i] & 3) === 1;
  const cell = (x, z) => [Math.floor((x - R.x0) / .25), Math.floor((z - R.z0) / .25)];
  // 一个点附近 0.4 米内找一格能站的
  const near = (k, x, z) => {const [i, j] = cell(x, z); for (let r = 0; r <= 2; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (ok(k, i + di, j + dj)) return [k, i + di, j + dj]; return null;};
  // 楼层之间的连线
  const links = [];
  for (const e of L.esc) {const a = e.pt(-.8, 0), b = e.pt(e.len + .8, 0); links.push({name: `扶梯 ${DEF.levels[e.k].n}↔${DEF.levels[e.k + 1].n}`, a: [e.k, ...a], b: [e.k + 1, ...b]});}
  for (const lf of L.lifts) {const p = [lf.hx + lf.nx * 1.2, lf.hz + lf.nz * 1.2]; for (let k = 0; k + 1 < L.NL; k++) links.push({name: `直梯 ${DEF.levels[k].n}↔${DEF.levels[k + 1].n}`, a: [k, ...p], b: [k + 1, ...p]});}
  // 逐格走
  const seen = L.levels.map(() => new Uint8Array(W * H)), Q = [];
  const push = c => {if (!c) return; const [k, i, j] = c; if (seen[k][j * W + i]) return; seen[k][j * W + i] = 1; Q.push(c);};
  // 门线朝外的法向（外墙多边形外面那一侧）
  const SP = L.G.shellPoly, outN = d => {const m = [(d.seg[0][0] + d.seg[1][0]) / 2, (d.seg[0][1] + d.seg[1][1]) / 2], tx = d.seg[1][0] - d.seg[0][0], tz = d.seg[1][1] - d.seg[0][1], tl = Math.hypot(tx, tz); let nx = tz / tl, nz = -tx / tl; if (pip(SP, m[0] + nx * .5, m[1] + nz * .5)) {nx = -nx; nz = -nz;} return [m, nx, nz];};
  const d0 = L.doors.find(d => d.to === 'out' && d.k === DEF.ground), [m0, n0x, n0z] = d0 ? outN(d0) : [[0, 0], 0, 0];
  const start = DEF.shell.arcR ? near(DEF.ground, ...L.G.polar(131, 0)) || near(DEF.ground, ...L.G.polar(126, 0)) : near(DEF.ground, m0[0] + n0x * 1.5, m0[1] + n0z * 1.5) || near(DEF.ground, m0[0] - n0x * 1.5, m0[1] - n0z * 1.5);   // 磐基照旧从前弧外站起
  if (!start) {console.log(`${DEF.name}：正门口站不住`); bad++; continue;}
  push(start);
  const linkAt = links.map(l => ({l, a: near(...l.a), b: near(...l.b)}));
  for (let q = 0; q < Q.length; q++) {const [k, i, j] = Q[q];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok(k, i + di, j + dj)) push([k, i + di, j + dj]);
    if (q % 4000 === 0 || q === Q.length - 1) for (const x of linkAt) {if (!x.a || !x.b) continue; const sa = seen[x.a[0]][x.a[2] * W + x.a[1]], sb = seen[x.b[0]][x.b[2] * W + x.b[1]]; if (sa && !sb) push(x.b); if (sb && !sa) push(x.a);}}
  const reach = (k, x, z) => {const c = near(k, x, z); return c && seen[c[0]][c[2] * W + c[1]];};
  const miss = [];
  // 店门：门外 0.7 米
  let nd = 0;
  for (const lv of L.levels) for (const o of lv.plots) for (const d of o.doors) {nd++; let nx = d.x - o.c[0], nz = d.z - o.c[1]; const sg = o.fronts[d.seg], tx = sg[1][0] - sg[0][0], tz = sg[1][1] - sg[0][1], tl = Math.hypot(tx, tz), px = -tz / tl, pz = tx / tl, s = px * nx + pz * nz >= 0 ? 1 : -1;
    if (!reach(lv.k, d.x + px * s * .7, d.z + pz * s * .7)) miss.push(`${lv.name} ${o.id} ${o.name} 的店门`);}
  for (const x of linkAt) {if (!x.a || !reach(...x.l.a)) miss.push(`${x.l.name} 下口`); if (!x.b || !reach(...x.l.b)) miss.push(`${x.l.name} 上口`);}
  for (const d of L.doors) {const m = [(d.seg[0][0] + d.seg[1][0]) / 2, (d.seg[0][1] + d.seg[1][1]) / 2], [, onx, onz] = outN(d), c = DEF.shell.arcR ? [m[0] * .985 + L.G.polar(100, 0)[0] * .015, m[1] * .985 + L.G.polar(100, 0)[1] * .015] : [m[0] - onx * .9, m[1] - onz * .9];
    const inside = d.to === 'garden' ? [m[0] - .8, m[1]] : c;
    if (!reach(d.k, ...inside)) miss.push(`${DEF.levels[d.k].n} ${d.name}（里面）`);
    if (d.to === 'garden' && !reach(d.k, m[0] + .8, m[1])) miss.push(`${d.name}（门外花园）`);}
  if (L.garden) for (const s of L.garden.stairs) {const [x0, , z0, z1] = s.rect; if (!reach(L.garden.k, x0 - .8, (z0 + z1) / 2)) miss.push(`花园${s.name}底`);}
  const count = v => (v & 3) === 1 && (!DEF.shell.poly || v & 4);   // 斜外壳（中华城）只统计室内格子：外墙外 0.6 米那圈归城市
  let walk = 0, got = 0; for (let k = 0; k < L.NL; k++) for (let q = 0; q < W * H; q++) if (count(R.lv[k][q])) {walk++; if (seen[k][q]) got++;}
  console.log(`${DEF.name}：${L.NL} 层，店门 ${nd} 个，扶梯 ${L.esc.length} 部，直梯 ${(DEF.lifts || []).length} 组，能站的地方 ${Math.round(walk / 16)} ㎡，走到 ${Math.round(got / 16)} ㎡（${(got / walk * 100).toFixed(1)}%），${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
  if (miss.length) {bad++; console.log('  走不到：' + miss.slice(0, 30).join('；') + (miss.length > 30 ? ` …共 ${miss.length} 处` : ''));}
  // 走不到的能站区域（孤岛）
  if (got < walk) {const isl = []; for (let k = 0; k < L.NL; k++) {let n = 0, ex = null; for (let q = 0; q < W * H; q++) if (count(R.lv[k][q]) && !seen[k][q]) {n++; if (!ex) ex = [R.x0 + (q % W) * .25, R.z0 + Math.floor(q / W) * .25];} if (n > 16) isl.push(`${DEF.levels[k].n} ${Math.round(n / 16)} ㎡（如 ${ex.map(v => v.toFixed(1)).join(', ')}）`);} if (isl.length) console.log('  孤岛：' + isl.join('；'));}
}
process.exit(bad ? 1 : 0);
