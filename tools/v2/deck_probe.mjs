// 看某处高架前后：node tools/v2/deck_probe.mjs x,z [半径]。列出附近每条路最近点和两头的高度（旧 → 新），离地多少
import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url))), W = R('world.json'), G = W.grid, H = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0));
await terrain(W, H);
const ground = (x, z) => {const i = Math.max(0, Math.min(G.nx - 1, Math.round((x - G.x0) / G.cell))), j = Math.max(0, Math.min(G.nz - 1, Math.round((z - G.z0) / G.cell))); return H[j * G.nx + i] / 10;};
const run = SMOOTH => viaductCore({W, SMOOTH, META: R('deck_meta.json'), DESIGN: new Map((R('viaduct_design.json').roads || []).map(q => [q.id, q])), NOISE: R('deck_noise.json'), ground, Q: SMOOTH ? '' : '?oldsmooth'});
const [a, b] = [run(null), run(R('deck_smooth.json'))], [X, Z] = process.argv[2].split(',').map(Number), RR = +(process.argv[3] || 14), f = v => v.toFixed(1);
for (const w of a.ways) {const i = w.pts.reduce((m, p, k) => Math.hypot(p.x - X, p.z - Z) < m[0] ? [Math.hypot(p.x - X, p.z - Z), k] : m, [RR, -1])[1]; if (i < 0) continue; const id = w.m.id, v = b.ways.find(q => q.m.id === id && Math.hypot(q.pts[0].x - w.pts[0].x, q.pts[0].z - w.pts[0].z) < 8), n = w.pts.length - 1, g = p => f(ground(p.x, p.z));
  const at = k => {const p = w.pts[k], q = v?.pts.reduce((m, o) => Math.hypot(o.x - p.x, o.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? o : m); return `${k}(${p.x | 0},${p.z | 0}) 地${g(p)} ${f(p.y)}→${q ? f(q.y) : '无'}`;};
  console.log(id, w.m.nm || w.m.hw, w.foot ? '步行' : '', n + 1, '|', at(0), '|', [-2, -1, 0, 1, 2].map(d => i + d).filter(k => k >= 0 && k <= n).map(at).join(' , '), '|', at(n));}
