// 高架灯检查（地编 2026-12-18）：灯槽伸进车道多长、离桥边多远，路灯间距和挡路。node tools/v2/check_deck_lights.mjs
import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import {viaductCore} from '../../v2/viaduct_core.js';
import {plan, deckSurf, isBrt, POLE} from '../../v2/deck_lights.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url)));
const W = R('world.json'), G = W.grid, H = new Int16Array(fs.readFileSync(new URL('../../v2/data/' + G.bin, import.meta.url)).buffer.slice(0));
await terrain(W, H);
const ground = (x, z) => {const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell, a0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), b0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j))), a = Math.min(1, Math.max(0, i - a0)), b = Math.min(1, Math.max(0, j - b0)), k = b0 * G.nx + a0; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + G.nx] * (1 - a) + H[k + G.nx + 1] * a) * b) / 10;};
const r = viaductCore({W, SMOOTH: R('deck_smooth.json'), META: R('deck_meta.json'), DESIGN: new Map((R('viaduct_design.json').roads || []).map(q => [q.id, q])), NOISE: R('deck_noise.json'), ground, Q: ''});
const t0 = performance.now(), car = r.segs.filter(s => s.wi == null || !r.ways[s.wi].foot), D = plan(r.BC, r.ways, r.segs, ground), surf = deckSurf(car); let L = 0, inn = 0; const bad = new Map();
for (const {pts} of D.strips) for (let i = 1; i < pts.length; i++) {const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]); L += l; const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
  if (surf(x, z, y, y - .6, y + .6, 1.2) != null) {inn += l; const k = Math.round(x / 50) * 50 + ',' + Math.round(z / 50) * 50; bad.set(k, (bad.get(k) || 0) + l);}}
console.log('灯槽', (L / 1000).toFixed(1), 'km，伸进车道 1.2 米以上', inn.toFixed(0), 'm', [...bad].sort((a, b) => b[1] - a[1]).slice(0, 8).map(q => q[0] + ' ' + q[1].toFixed(0) + 'm').join(' | '));
let gap = [], hit = 0; D.poles.forEach((p, i) => {let m = 1e9; D.poles.forEach((q, j) => {if (i !== j && Math.abs(p[1] - q[1]) < 4) m = Math.min(m, Math.hypot(p[0] - q[0], p[2] - q[2]));}); gap.push(m); if (surf(p[0], p[2], p[1], p[1] - 1, p[1] + POLE.h, .2) != null) hit++;}); gap.sort((a, b) => a - b);
console.log('路灯', D.poles.length, '根，最近一根的距离 最小/中位/九成', [0, .5, .9].map(q => gap[Math.floor(gap.length * q)].toFixed(0)).join('/'), '站进路面或顶到上层桥', hit, '用时', (performance.now() - t0).toFixed(0), 'ms');
const main = [...new Set(r.ways.filter(w => w.main).map(w => w.m?.nm))], brt = r.ways.filter(isBrt).length; console.log('不立杆的主线', main.join('、'), ' BRT', brt, '段');
