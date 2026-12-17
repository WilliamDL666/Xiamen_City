// 高架平面折角普查（地编 2026-12-18）：node tools/v2/check_deck_plan.mjs [oldsmooth]。量两种：一条路中间一个点拐多少度；首尾相接的两条路接口拐多少度、宽度差多少
import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url))), W = R('world.json'), G = W.grid, H = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0));
await terrain(W, H);
const ground = (x, z) => {const i = Math.max(0, Math.min(G.nx - 1, Math.round((x - G.x0) / G.cell))), j = Math.max(0, Math.min(G.nz - 1, Math.round((z - G.z0) / G.cell))); return H[j * G.nx + i] / 10;};
const r = viaductCore({W, SMOOTH: R('deck_smooth.json'), META: R('deck_meta.json'), DESIGN: new Map((R('viaduct_design.json').roads || []).map(q => [q.id, q])), NOISE: R('deck_noise.json'), ground, Q: process.argv[2] || ''});
const ang = (a, b, c) => {const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - b.x, vz = c.z - b.z; return Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)) * 180 / Math.PI;};
const car = r.ways.filter(w => !w.foot), mid = [], join = [], E = new Map();
for (const w of car) {const P = w.pts; for (let k = 1; k + 1 < P.length; k++) {const a = ang(P[k - 1], P[k], P[k + 1]); if (a > 4) mid.push([a, P[k], w]);}
  for (const [e, q] of [[P[0], P[1]], [P[P.length - 1], P[P.length - 2]]]) {const k = Math.round(e.x * 2) + ',' + Math.round(e.z * 2); if (!E.has(k)) E.set(k, []); E.get(k).push([e, q, w]);}}
for (const l of E.values()) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {const [e, q, w] = l[i], [e2, q2, v] = l[j], a = ang(q, e, q2); if (a < 40) join.push([a, e, w, Math.abs(e.hw - e2.hw) * 2]);}
const n = (l, v) => l.filter(q => q[0] > v).length, top = l => l.sort((a, b) => b[0] - a[0]).slice(0, 14).map(([a, p, w]) => `${p.x | 0},${p.z | 0} ${a.toFixed(0)}° ${w.m.nm || w.m.hw}`).join(' | ');
console.log('路中间 >4°', n(mid, 4), ' >8°', n(mid, 8), ' >15°', n(mid, 15)); console.log(top(mid)); console.log('接口', join.length, ' >4°', n(join, 4), ' >8°', n(join, 8), ' >15°', n(join, 15), ' 宽度差>0.3米', join.filter(q => q[3] > .3).length); console.log(top(join));
