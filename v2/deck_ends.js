// 高架收边（地编 2026-12-18，任务书 C「空洞补上」）：护栏线头做斜坡收头、低的那截桥身做成挡墙接到地面。?oldsmooth 回到原来的
// 只算数，node 里也能跑（tools/v2/check_deck_gap.mjs）；viaduct.js 拿去建网格、挂碰撞
export const TAPER = 7, LOWEND = .12, WALL = 3.2;
const K = (x, z, c) => Math.floor(x / c) * 8192 + Math.floor(z / c);
const L2 = c => Math.hypot(c.p1[0] - c.p0[0], c.p1[1] - c.p0[1]);
// 护栏线头：接着别的护栏、悬在 1.6 米以上的不动；落地的、并进别的桥面的，最后 7 米从 1.06 米斜着降到 0.13 米。给每段写上 ka / kb（两头的高度倍数）
// beside(x, z, y, wi)：线头外面紧挨着别的桥面（两幅并排，高差刚拉开）
export function tapers(kept, ground, beside = () => null) {
  const runs = []; for (const c of kept) {c.ka = c.kb = 1; const l = runs[runs.length - 1], p = l && l[l.length - 1]; if (p && !c.first && Math.hypot(p.p1[0] - c.p0[0], p.p1[1] - c.p0[1]) < .08 && Math.abs(p.b.y - c.a.y) < .05) l.push(c); else runs.push([c]);}
  const G = new Map(); runs.forEach((l, i) => l.forEach((c, j) => {const m = [(c.p0[0] + c.p1[0]) / 2, (c.p0[1] + c.p1[1]) / 2], k = K(m[0], m[1], 12); if (!G.has(k)) G.set(k, []); G.get(k).push([i, j, c]);}));
  const meet = (x, z, y, i, j) => {for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [i2, j2, c] of G.get(K(x, z, 12) + a * 8192 + b) || []) {if (i2 === i && Math.abs(j2 - j) < 4) continue;
    const dx = c.p1[0] - c.p0[0], dz = c.p1[1] - c.p0[1], t = Math.max(0, Math.min(1, ((x - c.p0[0]) * dx + (z - c.p0[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(c.p0[0] + dx * t - x, c.p0[1] + dz * t - z) < 1.1 && Math.abs(c.a.y + (c.b.y - c.a.y) * t - y) < .5) return true;} return false;};
  let n = 0; const left = [];
  runs.forEach((l, i) => {const tot = l.reduce((a, c) => a + L2(c), 0), T = Math.min(TAPER, tot / 2), cut = (end) => {const c = end ? l[l.length - 1] : l[0], [x, z] = end ? c.p1 : c.p0, q = end ? c.b : c.a;
      if (meet(x, z, q.y, i, end ? l.length - 1 : 0)) return; if (q.y - Math.max(ground(x, z), 0) > 1.6 && ![.4, .9, 1.5].some(u => beside(x + q.nx * u, z + q.nz * u, q.y, c.wi))) {left.push([x, z, q.y, c.wi]); return;} n++;
      let s = 0; const f = d => LOWEND + (1 - LOWEND) * Math.min(1, d / T); for (let j = 0; j < l.length && s < T; j++) {const e = end ? l[l.length - 1 - j] : l[j], s1 = s + L2(e); if (end) {e.kb = Math.min(e.kb, f(s)); e.ka = Math.min(e.ka, f(s1));} else {e.ka = Math.min(e.ka, f(s)); e.kb = Math.min(e.kb, f(s1));} s = s1;}};
    cut(0); cut(1);});
  return {ends: n, left, runs: runs.length};
}
// 挡墙：桥面离地 3.2 米以内的桥边，侧面一直做到地下 0.4 米；从高到低过 3.2 米的地方横着封一面桥台。压到地面车道、人行线的那几段不做
export function walls(BC, ways, ground, lanes, peds, under) {
  const LG = new Map(), put = (l, r) => {const p = l.p; for (let k = 0; k + 1 < p.length; k++) {const a = p[k], b = p[k + 1], key = K((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 12); if (!LG.has(key)) LG.set(key, []); LG.get(key).push([a[0], a[1], b[0], b[1], r]);}};
  for (const l of lanes) put(l, 1.3); for (const l of peds) put(l, .45);
  const o = (a, b, c, d, e, f) => (c - a) * (f - b) - (d - b) * (e - a), pd = (x, z, s) => {const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(s[0] + dx * t - x, s[1] + dz * t - z);};
  const hit = (ax, az, bx, bz) => {for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of LG.get(K((ax + bx) / 2, (az + bz) / 2, 12) + i * 8192 + j) || []) {if (o(ax, az, bx, bz, s[0], s[1]) * o(ax, az, bx, bz, s[2], s[3]) < 0 && o(s[0], s[1], s[2], s[3], ax, az) * o(s[0], s[1], s[2], s[3], bx, bz) < 0) return true; const r = s[4]; if (pd(ax, az, s) < r || pd(bx, bz, s) < r || pd((ax + bx) / 2, (az + bz) / 2, s) < r) return true;} return false;};
  const tri = [], box = [], g = (x, z) => Math.max(ground(x, z), 0); let len = 0, skip = 0, ab = 0;
  const wall = (x0, z0, y0, x1, z1, y1) => {const b0 = g(x0, z0) - .4, b1 = g(x1, z1) - .4, t0 = Math.max(b0, y0 - .05), t1 = Math.max(b1, y1 - .05); tri.push(x0, b0, z0, x1, t1, z1, x0, t0, z0, x0, b0, z0, x1, b1, z1, x1, t1, z1); box.push([x0, z0, y0, x1, z1, y1]);};
  for (const c of BC) {const [x0, z0] = c.p0, [x1, z1] = c.p1, u0 = c.a.y - g(x0, z0), u1 = c.b.y - g(x1, z1); if (Math.max(u0, u1) < .5 || Math.min(u0, u1) > WALL) continue; const l = L2(c);
    if (under(x0, z0, c.a.y, c.wi) || under(x1, z1, c.b.y, c.wi)) continue; if (Math.min(u0, u1) > .9 && hit(x0, z0, x1, z1)) {skip += l; continue;} wall(x0, z0, c.a.y, x1, z1, c.b.y); len += l;}
  for (const w of ways) {if (w.foot) continue; const P = w.pts, up = P.map(p => p.y - g(p.x, p.z)); for (let k = 0; k + 1 < P.length; k++) {if ((up[k] > WALL) === (up[k + 1] > WALL)) continue; const p = up[k] > WALL ? P[k + 1] : P[k], h = p.hw - .02, ax = p.x + p.nx * h, az = p.z + p.nz * h, bx = p.x - p.nx * h, bz = p.z - p.nz * h;
    if (p.y - g(p.x, p.z) < 1.2 || under(p.x, p.z, p.y, w.i)) continue; let bad = false; for (let t = 0; t < 4; t++) {const f = t / 4, e = f + .25; bad ||= hit(ax + (bx - ax) * f, az + (bz - az) * f, ax + (bx - ax) * e, az + (bz - az) * e);} if (bad) {skip += 2 * h; continue;} wall(ax, az, p.y, bx, bz, p.y); ab++;}}
  return {tri, box, len, skip, ab};
}
// 贴着地面的车行桥面（匝道落地那截，和地面高差 0.5 米以内）：on 问一个点在不在上面；split 把地面的三角形剪掉压在下面的部分（切到 0.8 米）
export function grade(segs, ways, G0) {
  const G = new Map(), C = 12; for (const s of segs) {if (s.ay == null || s.wi != null && ways[s.wi]?.foot) continue; if (s.ay - G0(s.ax, s.az) > 1.5 && s.by - G0(s.bx, s.bz) > 1.5) continue; const h = s.hw + (s.gore || s.aux ? 0 : .45), q = [s.ax, s.az, s.bx - s.ax, s.bz - s.az, h, s.ay, s.by - s.ay];
    for (let a = Math.floor((Math.min(s.ax, s.bx) - h) / C); a <= Math.floor((Math.max(s.ax, s.bx) + h) / C); a++) for (let b = Math.floor((Math.min(s.az, s.bz) - h) / C); b <= Math.floor((Math.max(s.az, s.bz) + h) / C); b++) {const k = a * 8192 + b; if (!G.has(k)) G.set(k, []); G.get(k).push(q);}}
  const on = (x, z) => {const l = G.get(Math.floor(x / C) * 8192 + Math.floor(z / C)); if (!l) return false; let g = null; for (const q of l) {const t = Math.max(0, Math.min(1, ((x - q[0]) * q[2] + (z - q[1]) * q[3]) / (q[2] * q[2] + q[3] * q[3] || 1))); if (Math.hypot(q[0] + q[2] * t - x, q[1] + q[3] * t - z) > q[4]) continue; g ??= G0(x, z); if (Math.abs(q[5] + q[6] * t - g) < .5) return true;} return false;};
  const box = (...P) => {const X = P.map(p => p[0]), Z = P.map(p => p[1]); for (let a = Math.floor(Math.min(...X) / C); a <= Math.floor(Math.max(...X) / C); a++) for (let b = Math.floor(Math.min(...Z) / C); b <= Math.floor(Math.max(...Z) / C); b++) if (G.has(a * 8192 + b)) return true; return false;};
  const H2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const split = (a, b, c) => {if (!box(a, b, c)) return [[a, b, c]]; const out = []; let cut = false;
    const go = (a, b, c) => {const l = [[a, b, c], [b, c, a], [c, a, b]].reduce((p, q) => H2(q[0], q[1]) > H2(p[0], p[1]) ? q : p), e = H2(l[0], l[1]), o = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3], h = m(l[0], l[1]), k = [a, b, c, o, h].reduce((n, p) => n + on(p[0], p[1]), 0);
      if (k === 5 && e < 6) {cut = true; return;} if (!k && e < 5 || !box(a, b, c)) {out.push([a, b, c]); return;} if (e < .8) {if (on(o[0], o[1])) cut = true; else out.push([a, b, c]); return;} go(l[0], h, l[2]); go(h, l[1], l[2]);};
    go(a, b, c); return cut ? out : [[a, b, c]];};
  return {on, split};
}
