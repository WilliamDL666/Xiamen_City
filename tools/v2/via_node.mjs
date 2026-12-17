// 高架统一流程（v2/viaduct_core.js）在 node 里跑一遍，看统计、残留，调参用（地编 Claude 2026-12-06）
// 用法：node tools/v2/via_node.mjs        地面高度只用地形网格（没有 main.js 里的海岸 / 湖岸修正，和游戏里差一点）
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url)));
const W = R('world.json'), META = R('deck_meta.json'), DES = R('viaduct_design.json'), NOISE = R('deck_noise.json');
const G = W.grid, GI = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0)), GH = Float32Array.from(GI, v => v / 10);
const ground = (x, z) => {const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell, i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
  return GH[k] * (1 - a) * (1 - b) + GH[k + 1] * a * (1 - b) + GH[k + G.nx] * (1 - a) * b + GH[k + G.nx + 1] * a * b;};
const t0 = Date.now();
const r = viaductCore({W, SMOOTH: R('deck_smooth.json'), META, DESIGN: new Map((DES.roads || []).map(q => [q.id, q])), NOISE, ground, Q: process.argv[2] || ''});
const {OVL, conv, ...st} = r.ST; console.log('conv', JSON.stringify((conv || []).slice(-6))); console.log('ms', Date.now() - t0, JSON.stringify(st));
console.log('tris top', r.top.length / 9, 'side', r.side.length / 9, 'rail segs', r.BC.length, 'piers', r.piers.length, 'gore', r.GORE.length, 'bad', r.BAD.length);
const nm = i => {const w = r.ways[i]; return (w.m.nm || w.m.hw) + '#' + w.m.id;};
const seen = new Set(); for (const b of [...r.BAD, ...(r.ST.OVL || [])]) {const k = Math.round(b[1] / 40) + ',' + Math.round(b[2] / 40); if (seen.has(k)) continue; seen.add(k); console.log(b[0], b[1], b[2], 'dy', b[3], nm(b[4]), 'over', nm(b[5]), b[6] || '', b[7] || '');}
