// 山海步道底下的旧步道普查（总策划 2026-12-18）：trail.js 接管以外、又贴着新步道平行走的通用人行桥
// 用法：node tools/v2/check_old_trail.mjs [距离，默认 30 米]
import fs from 'fs';
import {decks, lines} from '../../v2/trail_data.js';
const R = p => JSON.parse(fs.readFileSync(new URL('../../v2/data/' + p, import.meta.url)));
const W = R('world.json'), M = R('deck_meta.json'), TH = +(process.argv[2] || 30), own = new Set(decks);
// lines：[类型, [x, z, y, 差值…]]，单位分米
const flat = lines.map(([, q]) => {const o = []; let x = 0, z = 0; for (let i = 0; i + 2 < q.length; i += 3) {x += q[i]; z += q[i + 1]; o.push([x / 10, z / 10]);} return o;});
const S = []; for (const l of flat) for (let i = 0; i + 1 < l.length; i++) S.push([l[i][0], l[i][1], l[i + 1][0], l[i + 1][1]]);
const near = (x, z) => {let b = 1e9, dir = null; for (const [a, c, e, f] of S) {const dx = e - a, dz = f - c, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - c) * dz) / L)), d = Math.hypot(a + dx * t - x, c + dz * t - z); if (d < b) {b = d; dir = [dx / Math.sqrt(L), dz / Math.sqrt(L)];}} return [b, dir];};
console.log('新步道线', flat.length, '条，接管的旧桥', own.size, '座，全图人行桥', W.decks.filter(d => d.k === 'foot').length);
const out = []; W.decks.forEach((d, i) => {if (d.k !== 'foot' || own.has(i)) return; let L = 0, N = 0; const y = []; for (let k = 0; k + 1 < d.p.length; k++) {const [x, z, h] = d.p[k], [u, v] = d.p[k + 1], l = Math.hypot(u - x, v - z); if (!l) continue; y.push(h); const [b, dir] = near((x + u) / 2, (z + v) / 2); L += l; if (b < TH && Math.abs(dir[0] * (u - x) + dir[1] * (v - z)) / l > .8) N += l;}
  if (N > 25) out.push({i, id: (M[i] || {}).id, nm: (M[i] || {}).nm || '', hw: (M[i] || {}).hw, L: Math.round(L), N: Math.round(N), pct: Math.round(100 * N / L), w: d.w, x: Math.round(d.p[d.p.length >> 1][0]), z: Math.round(d.p[d.p.length >> 1][1])});});
out.sort((a, b) => b.N - a.N); console.log('贴着新步道平行的旧桥', out.length, '座，共', out.reduce((s, o) => s + o.N, 0), '米'); for (const o of out.slice(0, 40)) console.log(JSON.stringify(o));
