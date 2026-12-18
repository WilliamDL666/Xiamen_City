// 盲道检查（地编 12-18，总策划：旧行道树压着盲道）
// 全城那批新路（v2/data/refine/ 里 auto 的 street 段）：数离盲道（人行道中间 v 2.5～2.9）不到 0.6 米的旧树、灯杆、杂物。
//   node tools/v2/qa_tactile.mjs          只数：照现在的 moves.json 挪过以后，还压着几处、盲道绕开几处、绕不开几处
//   node tools/v2/qa_tactile.mjs --fix    先算挪法：旧树、旧杂物挪到同一位置设施带那条线（v 0.81）上，那里 1 米内没别的东西才挪；写 v2/data/refine/moves.json
// 灯杆（street.json lamps，别的模块也用）不挪，盲道绕开。盲道绕开的算法和游戏里是同一份（path_kit.js 的 tacShift）。
// 没算水里的树（city.js 加载时会滤掉），所以树的个数可能略多。
import fs from 'fs'; import os from 'os'; import path from 'path'; import {pathToFileURL} from 'url';
const ROOT = new URL('../../v2/', import.meta.url), R = p => JSON.parse(fs.readFileSync(new URL('data/' + p, ROOT)));
// path_kit.js 在浏览器里 import three；这里只要纯函数，去掉 import 行再载
const src = fs.readFileSync(new URL('path_kit.js', ROOT), 'utf8').replace(/^import .*$/mg, '').replace(/^/, 'const mergeGeometries = null, groundGLSL = "";\n');
const tmp = path.join(os.tmpdir(), 'qa_tactile_pk.mjs'); fs.writeFileSync(tmp, src); const PK = await import(pathToFileURL(tmp).href);
const FIX = process.argv.includes('--fix'), TR_R = .25, LAMP_R = .15, FU_R = .3, BED_V = .81;
const W = R('world.json'), CH = W.chunk, S = R('street.json'), idx = R('refine/index.json');
// 地块：树（含 ground_fill 补的）和杂物
const GI = new Set((() => {try {return R('g/index.json');} catch {return [];}})()), GF = new Map(), CK = new Map();
const chunk = (i, j) => {const k = i + '_' + j; if (CK.has(k)) return CK.get(k); let d = null; try {d = R('c/' + k + '.json');} catch {}
  if (d) {const b = Math.floor(i / 4) + '_' + Math.floor(j / 4); if (GI.has(b)) {if (!GF.has(b)) {let g = {}; try {g = R('g/' + b + '.json');} catch {} GF.set(b, g);} const q = GF.get(b)[k]; if (q) for (let n = 0; n < q.t.length; n += 4) (d.t ||= []).push([i * CH + q.t[n] / 10, j * CH + q.t[n + 1] / 10, q.t[n + 2], q.t[n + 3] / 100]);}}
  CK.set(k, d); return d;};
// 挪法（只数时照现在的文件挪）
const MV = !FIX && fs.existsSync(new URL('data/refine/moves.json', ROOT)) ? R('refine/moves.json') : {};
const grid = new Map(), G = 8, gk = (x, z) => Math.floor(x / G) * 65536 + Math.floor(z / G), put = o => {const k = gk(o.x, o.z); (grid.get(k) || grid.set(k, []).get(k)).push(o);};
const near = (x, z, r) => {const o = []; for (let i = Math.floor((x - r) / G); i <= Math.floor((x + r) / G); i++) for (let j = Math.floor((z - r) / G); j <= Math.floor((z + r) / G); j++) for (const q of grid.get(i * 65536 + j) || []) if (Math.hypot(q.x - x, q.z - z) < r) o.push(q); return o;};
// 新路段
const pieces = []; for (const k of Object.keys(idx.tiles)) for (const D of R('refine/' + k + '.json')) if (D.type === 'street' && D.auto) pieces.push(D);
const need = new Set(); for (const D of pieces) for (const [x, z] of D.line) for (const a of [-20, 20]) for (const b of [-20, 20]) need.add(Math.floor((x + a) / CH) + '_' + Math.floor((z + b) / CH));
for (const k of need) {const [i, j] = k.split('_').map(Number), d = chunk(i, j); if (!d) continue; const mv = MV[k];
  for (const [kind, arr, r] of [['树', d.t, TR_R], ['杂物', d.fu, FU_R]]) for (const t of arr || []) {const o = {kind, x: t[0], z: t[1], r, ck: k}; const m = mv?.[kind === '树' ? 't' : 'fu']?.find(q => Math.abs(q[0] - t[0]) < .06 && Math.abs(q[1] - t[1]) < .06); if (m) {o.x = m[2]; o.z = m[3]; o.moved = 1;} o.x0 = t[0]; o.z0 = t[1]; put(o);}}
for (const l of S.lamps) put({kind: '灯杆', x: l[0], z: l[1], r: LAMP_R});
// 每段每侧：和 path_refine.js layout 一样拉出 P（2 米一个 o）
const sides = []; for (const D of pieces) for (const s of D.sides) {const fwd = s.sd > 0, P = PK.line(fwd ? s.p : [...s.p].reverse(), 1), o = fwd ? s.o : [...s.o].reverse();
  P.forEach(p => {p.o = o[Math.min(o.length - 1, Math.round(p.u / 2))]; if (p.o[2] === 'C' && p.o[1] < 1.5) p.kr = Math.min(1, (p.o[0] + p.o[1] - .08) / 4);});
  const K = P.map(p => p.kr ?? 1); for (let i = 1; i < K.length; i++) K[i] = Math.min(K[i], K[i - 1] + .05); for (let i = K.length - 2; i >= 0; i--) K[i] = Math.min(K[i], K[i + 1] + .05); P.forEach((p, i) => {p.kr = K[i] < 1 ? K[i] : undefined;});
  if (P.length > 2) sides.push({D, P, U: P[P.length - 1].u, find: PK.nearest(P, 15)});}
const hitsOf = sd => {const out = []; const seen = new Set(); for (const p of sd.P) for (const o of near(p.x, p.z, 6)) {if (seen.has(o)) continue; seen.add(o); const q = sd.find(o.x, o.z, {}); if (!q || q.d > 8 || q.u <= 0 || q.u >= sd.U) continue; const k = sd.P[q.i].kr ?? 1; if (Math.abs(q.v - PK.TAC * k) < .2 * k + .6 + o.r) out.push({o, u: q.u, v: q.v, i: q.i});} return out;};
const count = () => {const c = {树: 0, 灯杆: 0, 杂物: 0}; const all = new Set(); for (const sd of sides) for (const h of hitsOf(sd)) if (!all.has(h.o)) {all.add(h.o); c[h.o.kind]++;} return [all.size, c];};
const [n0, c0] = count(); console.log(`${FIX ? '挪之前' : '现在'}：${sides.length} 条人行道里，离盲道不到 0.6 米的 ${n0} 处`, JSON.stringify(c0));
if (FIX) {const out = {}; let nm = 0; const taken = [];
  for (const sd of sides) for (const h of hitsOf(sd)) {const o = h.o; if (o.kind === '灯杆' || o.moved) continue; let x, z; for (const du of [0, 1, -1, 2, -2]) {const p = sd.P[Math.max(0, Math.min(sd.P.length - 1, h.i + du))], k = p.kr ?? 1, a = p.x + p.nx * BED_V * k, b = p.z + p.nz * BED_V * k;
      if (!near(a, b, 1).some(q => q !== o) && !taken.some(t => Math.hypot(t[0] - a, t[1] - b) < 1) && Math.hypot(a - o.x, b - o.z) < 3.5) {x = a; z = b; break;}}
    if (x === undefined) continue;
    const e = out[o.ck] ||= {t: [], fu: []}; e[o.kind === '树' ? 't' : 'fu'].push([+o.x0.toFixed(2), +o.z0.toFixed(2), +x.toFixed(2), +z.toFixed(2)]); taken.push([x, z]); o.x = x; o.z = z; o.moved = 1; nm++;}
  // 挪过的要重排格子
  const all = [...grid.values()].flat(); grid.clear(); all.forEach(put);
  fs.writeFileSync(new URL('data/refine/moves.json', ROOT), JSON.stringify(out)); console.log(`挪到设施带：${nm} 个，写进 v2/data/refine/moves.json（${Object.keys(out).length} 个地块）`);}
// 挪完以后：还压着的让盲道绕开（和游戏里一样）
const [n1, c1] = count(); let bad = 0, det = 0; const WHY = {}, LIST = [];
for (const sd of sides) {const hs = hitsOf(sd); if (!hs.length) continue; const ob = []; for (const p of sd.P) for (const o of near(p.x, p.z, 8)) {const q = sd.find(o.x, o.z, {}); if (q && q.d < 8 && q.u > 0 && q.u < sd.U && !ob.some(b => b.o === o)) ob.push({o, u: q.u, v: q.v, r: o.r});}
  PK.tacShift(sd.P, ob); det += hs.length;
  for (const h of hs) {const p = sd.P[h.i], k = p.kr ?? 1; if (PK.tacNeed(PK.TAC * k + p.td, {v: h.v, r: h.o.r})) {const key = h.o.kind + (Math.abs(h.v - PK.TAC * k) < .35 ? '·正压' : '·两边都有'); WHY[key] = (WHY[key] || 0) + 1; bad++; if (LIST.length < 400) LIST.push([h.o.kind, +h.o.x.toFixed(1), +h.o.z.toFixed(1)]);}}}
console.log(`挪完还挨着盲道 ${n1} 处`, JSON.stringify(c1), `→ 盲道绕开 ${det - bad} 处，绕不开 ${bad} 处`, JSON.stringify(WHY));
if (process.argv.includes('--list')) console.log(JSON.stringify(LIST.slice(0, 20)));
fs.rmSync(tmp, {force: true});
