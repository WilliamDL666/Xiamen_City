// 地铁楼梯净空：加载时给按材质合并的几何开井，保留贴图、顶点色和扶手，不增加绘制批次。
// ?oldmetroclearance 对照修正前。保护高度按人头 1.8 米 + 向上 2.5 米 + 台阶余量计算。
export const METRO_CLEARANCE = !/oldmetroclearance/.test(location.search);
export const METRO_HEADROOM = 4.8;
export const entryLift = y => !METRO_CLEARANCE ? y : y >= 2.2 ? y + 2.1 : y > 0 ? y * (4.3 / 2.2) : y;

// a、b 是站内 X=v、Z=u 坐标；保护体沿坡道，侧边不含栏杆所在位置。
export function rampVolume(a, b, y0, y1, hw) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, px = -tz, pz = tx, slope = (y1 - y0) / len;
  return {a, b, y0, y1, hw, tx, tz, px, pz, len, slope};
}
export function stationVolumes(RAMP, G, W2L) {
  return RAMP.map(r => {if (!r.world) return rampVolume([0, r.top], [0, r.bot], r.ya - G, r.yb - G, 2.35);
    const w = r.world, a = W2L(w.ax, w.az), b = W2L(w.bx, w.bz); return rampVolume([a[1], a[0]], [b[1], b[0]], r.ya - G, r.yb - G, w.w / 2 - .05);});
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
    [-slope * tx, 1, -slope * tz, slope * t0 - y0 - (roof ? -100 : .35)], [slope * tx, -1, slope * tz, y0 + METRO_HEADROOM - slope * t0]];});
  let changed = false;
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    let polys = [Array.from({length: 3}, (_, j) => attrs.flatMap(([, a]) => Array.from({length: a.itemSize}, (_, k) => a.array[(i + j) * a.itemSize + k])))];
    for (let vi = 0; vi < volumes.length && polys.length; vi++) {const v = volumes[vi], next = [];
      for (const poly of polys) {if (planes[vi].some(n => poly.every(p => val(p, n) <= eps))) {next.push(poly); continue;}
        if (keepRails && poly.every(p => p[pi + 1] - v.y0 - v.slope * ((p[pi] - v.a[0]) * v.tx + (p[pi + 2] - v.a[1]) * v.tz) < 1.4)) {next.push(poly); continue;}
        let inside = poly; const outside = []; for (const n of planes[vi]) {if (inside.length < 3) break; const part = clip(inside, n, -1); if (part.length >= 3) outside.push(part); inside = clip(inside, n, 1);}
        if (inside.length >= 3) {changed = true; next.push(...outside);} else next.push(poly);
      } polys = next;
    }
    for (const poly of polys) for (let j = 1; j < poly.length - 1; j++) {const tri = [poly[0], poly[j], poly[j + 1]], a = tri[0], b = tri[1], c = tri[2], ab = [b[pi] - a[pi], b[pi + 1] - a[pi + 1], b[pi + 2] - a[pi + 2]], ac = [c[pi] - a[pi], c[pi + 1] - a[pi + 1], c[pi + 2] - a[pi + 2]];
      if (Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]) > 1e-8) result.push(...tri);}
  }
  if (!changed) {if (g !== geometry) g.dispose(); return geometry;}
  const out = new THREE.BufferGeometry(); attrs.forEach(([name, a], i) => {const data = new Float32Array(result.length * a.itemSize); result.forEach((v, j) => {for (let k = 0; k < a.itemSize; k++) data[j * a.itemSize + k] = v[offsets[i] + k];}); out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize, a.normalized));});
  out.computeBoundingBox(); out.computeBoundingSphere(); if (g !== geometry) g.dispose(); geometry.dispose(); return out;
}
