import {terrain} from './terrain_node.mjs';
import fs from 'fs';
import { viaductCore } from '../../v2/viaduct_core.js';
const R = (p) => JSON.parse(fs.readFileSync('v2/data/' + p)),
  W = R('world.json'),
  META = R('deck_meta.json'),
  DES = R('viaduct_design.json'),
  NOISE = R('deck_noise.json');
const G = W.grid,
  H = new Int16Array(fs.readFileSync('v2/data/grid.bin').buffer);
await terrain(W, H);
function ground(x, z) {
  let i = (x - G.x0) / 10,
    j = (z - G.z0) / 10,
    a = i | 0,
    b = j | 0,
    n = a + b * G.nx;
  return H[n] * 0.1 || 0;
}
const run = (Q) => viaductCore({ W, SMOOTH: R('deck_smooth.json'), META, DESIGN: new Map(DES.roads.map((d) => [d.id, d])), NOISE, ground, Q });

import assert from 'node:assert/strict';
const r = run(''),
  other = run('oldpaint');
assert(r.ST.seams > 0);
console.log('seams, extra triangles', r.ST.seams, (r.top.length - other.top.length) / 9);
const between = (x, z) => {
  const p = r.top;
  for (let i = 0; i < p.length; i += 9) {
    if (p[i] < -815 || p[i] > -590 || p[i + 2] < 428 || p[i + 2] > 759) continue;
    const c = (k, j) => (p[i + k] - x) * (p[i + j + 2] - z) - (p[i + j] - x) * (p[i + k + 2] - z);
    const a = c(0, 3),
      b = c(3, 6),
      d = c(6, 0);
    if (a * b >= 0 && b * d >= 0 && a * d >= 0 && Math.abs(a + b + d) > 0.0001) return true;
  }
  return false;
};
const first = r.car.find((w) => w.m.nm === '演武大桥' && Math.abs(w.pts[0].x + 651) < 2),
  second = r.car.find((w) => w.m.nm === '演武大桥' && Math.abs(w.pts[0].x + 763) < 2);
let checked = 0,
  bad = 0;
for (const a of first.pts.filter((q) => q.x >= -750 && q.x < -653)) {
  const b = second.pts.reduce((m, q) =>
    Math.hypot(q.x - a.x, q.z - a.z) < Math.hypot(m.x - a.x, m.z - a.z) ? q : m,
  );
  for (let s = 0.3; s <= 0.7; s += 0.01) {
    checked++;
    if (!between(a.x + (b.x - a.x) * s, a.z + (b.z - a.z) * s)) bad++;
  }
}
console.log({ checked, bad });
assert(checked > 500);
assert.equal(bad, 0);
