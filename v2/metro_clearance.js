// 地铁楼梯净空：加载时给按材质合并的几何开井，保留贴图、顶点色和扶手，不增加绘制批次。
// ?oldmetroclearance 对照修正前。保护高度按人头 1.8 米 + 向上 2.5 米 + 台阶余量计算。
export const METRO_CLEARANCE = !/oldmetroclearance/.test(location.search);
export const METRO_HEADROOM = 4.8;

// a、b 是站内 X=v、Z=u 坐标；保护体沿坡道，侧边不含栏杆所在位置。
export function rampVolume(a, b, y0, y1, hw) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, px = -tz, pz = tx, slope = (y1 - y0) / len;
  return {a, b, y0, y1, hw, tx, tz, px, pz, len, slope};
}
export function stationVolumes(RAMP, G, W2L) {
  // 总策划 12-06：只给站厅→站台的楼梯开井；地面出入口楼梯不切（切了以后顶板悬空、后墙漏空，用户「每个站都穿模挡住然后空掉」）
  const out = RAMP.filter(r => !r.world).map(r => rampVolume([0, r.top], [0, r.bot], r.ya - G, r.yb - G, 2.35));
  // 地编 12-10：出入口楼梯从车站顶板底下穿过的（将军祠 3 号口、吕厝 4A 口），头会穿过站厅吊顶和顶板 → 只开一条窄井：
  //   宽 = 楼梯宽 − 两边各 0.15（墙、栏杆不碰），高 = 台阶面上 0.35～2.4 米（不往下切，吊顶不整列掏空），楼梯底最后 0.8 米不切（门头那面墙留着）
  //   别的口楼梯上方本来没有车站几何，这条井切不到东西，模型不变
  for (const r of RAMP) if (r.world) {
    const w = r.world, a = W2L(w.ax, w.az), b = W2L(w.bx, w.bz), L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(0, (L - .8) / L), e = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    out.push(Object.assign(rampVolume([a[1], a[0]], [e[1], e[0]], r.ya - G, r.ya - G + (r.yb - r.ya) * k, w.w / 2 - .15), {head: 2.4, noRoof: true}));
  }
  return out;
}

// 三角形减去凸保护体；相交边插值所有属性，不能整面丢弃，否则长顶板会被误删。
export function cutClearance(THREE, geometry, volumes, roof = false, keepRails = false) {
  if (!METRO_CLEARANCE || !volumes?.length) return geometry;
  const g = geometry.index ? geometry.toNonIndexed() : geometry, attrs = Object.entries(g.attributes), sizes = attrs.map(([, a]) => a.itemSize), offsets = []; let stride = 0;
  for (const s of sizes) {offsets.push(stride); stride += s;} const pi = offsets[attrs.findIndex(([k]) => k === 'position')], result = [], eps = 1e-6;
  const val = (p, n) => p[pi] * n[0] + p[pi + 1] * n[1] + p[pi + 2] * n[2] + n[3];
  const clip = (poly, n, sign) => {const out = []; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {const a = poly[j], b = poly[i], da = val(a, n) * sign, db = val(b, n) * sign, ina = da >= -eps, inb = db >= -eps;
      if (ina !== inb) {const t = da / (da - db); out.push(a.map((v, k) => v + (b[k] - v) * t));} if (inb) out.push(b);} return out;};
  const planes = volumes.map(v => {const {a, tx, tz, px, pz, len, hw, slope, y0} = v, t0 = tx * a[0] + tz * a[1], s0 = px * a[0] + pz * a[1]; return [
    [tx, 0, tz, -t0], [-tx, 0, -tz, len + t0], [px, 0, pz, hw - s0], [-px, 0, -pz, hw + s0],
    [-slope * tx, 1, -slope * tz, slope * t0 - y0 - (roof && !v.noRoof ? -100 : .35)], [slope * tx, -1, slope * tz, y0 + (v.head ?? METRO_HEADROOM) - slope * t0]];});
  let changed = false;
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    let polys = [Array.from({length: 3}, (_, j) => attrs.flatMap(([, a]) => Array.from({length: a.itemSize}, (_, k) => a.array[(i + j) * a.itemSize + k])))];
    for (let vi = 0; vi < volumes.length && polys.length; vi++) {const v = volumes[vi], next = [];
      for (const poly of polys) {if (planes[vi].some(n => poly.every(p => val(p, n) <= eps))) {next.push(poly); continue;}
        if (keepRails && poly.every(p => p[pi + 1] - v.y0 - v.slope * ((p[pi] - v.a[0]) * v.tx + (p[pi + 2] - v.a[1]) * v.tz) < 1.4)) {next.push(poly); continue;}
        let inside = poly; const outside = []; for (const n of planes[vi]) {if (inside.length < 3) break; const part = clip(inside, n, -1); if (part.length >= 3) outside.push(part); inside = clip(inside, n, 1);}
        if (inside.length >= 3) {changed = true; next.push(...outside); if (v.noRoof) {const R = v.rec || (v.rec = {t0: 1e9, t1: -1e9, bins: {}}); for (const p of inside) {const t = (p[pi] - v.a[0]) * v.tx + (p[pi + 2] - v.a[1]) * v.tz, y = p[pi + 1]; if (y < v.y0 + v.slope * t + 1.2) continue; R.t0 = Math.min(R.t0, t); R.t1 = Math.max(R.t1, t); const k = Math.floor(t / .5); R.bins[k] = Math.min(R.bins[k] ?? 1e9, y);}}} else next.push(poly);
      } polys = next;
    }
    for (const poly of polys) for (let j = 1; j < poly.length - 1; j++) {const tri = [poly[0], poly[j], poly[j + 1]], a = tri[0], b = tri[1], c = tri[2], ab = [b[pi] - a[pi], b[pi + 1] - a[pi + 1], b[pi + 2] - a[pi + 2]], ac = [c[pi] - a[pi], c[pi + 1] - a[pi + 1], c[pi + 2] - a[pi + 2]];
      if (Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]) > 1e-8) result.push(...tri);}
  }
  if (!changed) {if (g !== geometry) g.dispose(); return geometry;}
  const out = new THREE.BufferGeometry(); attrs.forEach(([name, a], i) => {const data = new Float32Array(result.length * a.itemSize); result.forEach((v, j) => {for (let k = 0; k < a.itemSize; k++) data[j * a.itemSize + k] = v[offsets[i] + k];}); out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize, a.normalized));});
  out.computeBoundingBox(); out.computeBoundingSphere(); if (g !== geometry) g.dispose(); geometry.dispose(); return out;
}

// 地编 12-10：出入口窄井切过的地方补面（不然从楼梯上能透过顶板切口看到天、看到外面的楼）：
//   井顶一块斜板（台阶面上 head 米）、两侧各一面立墙（从切掉的最低处到井顶）、楼梯下端那头一面端墙。站内坐标（X=v、Z=u、Y 相对站中心地面），面都朝井里
export function clearanceCaps(THREE, volumes) {
  const pos = [];
  const P = (v, t, s, y) => [v.a[0] + v.tx * t + v.px * s, y, v.a[1] + v.tz * t + v.pz * s];
  const top = (v, t) => v.y0 + v.slope * t + v.head;
  const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (const v of volumes || []) {
    const R = v.rec; if (!v.noRoof || !R || R.t1 - R.t0 < .05) continue;
    const t0 = Math.max(0, R.t0), t1 = Math.min(v.len, R.t1), hw = v.hw;
    quad(P(v, t0, -hw, top(v, t0)), P(v, t0, hw, top(v, t0)), P(v, t1, hw, top(v, t1)), P(v, t1, -hw, top(v, t1)));   // 井顶
    // 两侧立墙：底边一条水平线（各 0.5 米段切掉的最低处取上四分位 ≈ 吊顶底面；v700 按段取最低处，底边高低不齐像一排白板往外支），顶到井顶
    const lows = Object.values(R.bins).sort((a, b) => a - b), lo = lows[Math.min(lows.length - 1, Math.floor(lows.length * .75))];
    const tb = v.slope < 0 ? Math.max(t0, Math.min(t1, (lo - v.y0 - v.head) / v.slope)) : t1;   // 往下走井顶越来越低，低过底边以后不用补
    if (tb - t0 > .02) for (const sg of [-1, 1]) {const s = sg * hw, a = P(v, t0, s, lo), b = P(v, tb, s, lo), c = P(v, tb, s, Math.max(lo, top(v, tb))), d = P(v, t0, s, top(v, t0));
      if (sg < 0) quad(a, b, c, d); else quad(b, a, d, c);}
    if (lo < top(v, t1) - .02) quad(P(v, t1, hw, lo), P(v, t1, -hw, lo), P(v, t1, -hw, top(v, t1)), P(v, t1, hw, top(v, t1)));   // 下端端墙（只封切口那一截）
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}
