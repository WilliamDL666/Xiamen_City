import * as T from 'three';
import { studio } from './room_studio.js?v=1012';
const pine = '#105d4f',
  dark = '#143e38',
  bone = '#f6e8c8',
  gold = '#f4ad24',
  steel = '#90a7a7';
function sign(root, x, y, z, w, h, ry, a, b, fill = pine) {
  const cv = document.createElement('canvas');
  cv.width = 768;
  cv.height = Math.round((768 * h) / w);
  const q = cv.getContext('2d'),
    H = cv.height;
  q.fillStyle = fill;
  q.fillRect(0, 0, 768, H);
  q.strokeStyle = '#e5c997';
  q.lineWidth = 6;
  q.strokeRect(9, 9, 750, H - 18);
  q.textAlign = 'center';
  q.textBaseline = 'middle';
  q.fillStyle = '#fffce6';
  q.font = 'bold ' + H * 0.46 + 'px "Microsoft YaHei"';
  q.fillText(a, 384, H * 0.378, 704);
  q.font = 'bold ' + H * 0.2 + 'px "Microsoft YaHei"';
  q.fillStyle = '#ffdb8a';
  q.fillText(b, 384, H * 0.77, 704);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  m.position.set(x, y, z);
  m.rotation.y = ry;
  root.add(m);
}
export function stop(ctx, s, yaw) {
  const { cx, cz, out, fl } = s,
    a = yaw + (out > 0 ? Math.PI : 0),
    ss = Math.sin(a),
    cc = Math.cos(a);
  const W = (x, z, y) => [cx + x * cc + z * ss, y, cz - x * ss + z * cc];
  const at = (x, z) => {
    const [X, , Z] = W(x, z);
    return ctx.ground(X, Z);
  };
  const local = (x, z) => [(x - cx) * cc - (z - cz) * ss, (x - cx) * ss + (z - cz) * cc];
  const { root, box: b, orb, cyl, finish } = studio(ctx.scene, cx, 0, cz, a);
  root.name = '钟鼓索道 · 游客服务和步行入口';
  const seat = -9.6;
  let base = 0;
  for (let z = -23; z <= -15; z++) for (let x = -14; x <= -7; x++) base = Math.max(base, at(x, z));
  base = Math.min(fl, base + 0.17);
  const low = at(-16.5, -18) + 0.09;
  const N = Math.max(1, Math.ceil((fl - base) / 0.166));
  const raised = fl - base > 0.3;
  const height = (x, z) => {
    if (x >= -16.5 && x < -14 && Math.abs(z + 18) <= 2) return low + ((base - low) * (x + 16.5)) / 2.5;
    if (x >= -14 && x <= -7 && z >= -23 && z <= -15) return base;
    if (Math.abs(x - seat) <= 1.92 && z >= -15 && z < -3) return base + ((fl - base) * (z + 15)) / 12;
    if (x >= -11.66 && x <= -5.49 && Math.abs(z) <= 3) return fl;
    if (Math.abs(x) <= 5.5 && Math.abs(z) <= 11) return fl;
    return null;
  };
  const nearby = (x, z) => Math.abs(x - cx) < 26 && Math.abs(z - cz) < 26;
  ctx.surfaces.push((x, z) => (nearby(x, z) ? height(...local(x, z)) : null));
  // 同一份尺寸用于墙、护栏和可走面。只允许从入口及两侧检票缺口通过。
  ctx.blockers.push((X, Z, Y) => {
    if (!nearby(X, Z) || Y > fl + 4 || Y < low - 2) return false;
    const [x, z] = local(X, Z);
    if (Math.abs(x) < 5.73 && Math.abs(z) < 11.24) {
      if (Math.abs(z) > 10.74 || x > 5.13 || Math.abs(x) < 3.48) return true;
      if (x < -5.12 && Math.abs(z) > 2.15) return true;
    }
    if (Math.abs(x - seat) < 2.18 && z > -15 && z < -3 && Math.abs(x - seat) > 1.75) return true;
    if (x > -11.9 && x < -5.49 && z >= -3.15 && z < 3.15 && (x < -11.48 || z > 2.78 || (z < -2.78 && x > -7.7)))
      return true;
    if (x > -14.18 && x < -6.85 && z > -23.18 && z < -14.95) {
      if (z < -22.76 || x > -7.18 || (x < -13.86 && Math.abs(z + 18) > 1.94)) return true;
      if (z <= -20.18 && Math.abs(x + 10.5) < 2.18) return true;
      if (z > -15.2 && Math.abs(x - seat) > 1.76) return true;
    }
    if (Math.abs(x + 15.25) < 1.4 && Math.abs(Math.abs(z + 18) - 2) < 0.1) return true;
    return false;
  });
  const old = ctx.noTree,
    prop = ctx.noProp;
  const occupied = (x, z) => {
    if (!nearby(x, z)) return false;
    const [u, v] = local(x, z);
    return u > -16.7 && u < 6.4 && v > -24 && v < 12;
  };
  ctx.noTree = (x, z, ...r) => occupied(x, z) || !!old?.(x, z, ...r);
  ctx.noProp = (x, z, ...r) => occupied(x, z) || !!prop?.(x, z, ...r);
  const baseBox = (x, z, w, d, y, c) => {
    b(x, y - 3.2, z, w, 6.37, d, c);
    b(x, y - 0.054, z, w, 0.108, d, '#d9c9ae');
  };
  baseBox(-10.5, -19, 7, 8, base, '#c4b59c');
  baseBox(-8.58, 0, 6.16, 6, fl, '#a69881');
  function hand(x, z, X, Z, y, Y) {
    const l = Math.hypot(x - X, z - Z),
      n = Math.ceil(l / 1.46);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      cyl(x + (X - x) * t, y + (Y - y) * t + 0.53, z + (Z - z) * t, 0.043, 1.08, pine, 0, 8);
    }
    for (const h of [0.4, 0.71, 1.05])
      b(
        (x + X) / 2,
        (y + Y) / 2 + h,
        (z + Z) / 2,
        0.082,
        0.076,
        Math.hypot(l, Y - y) + 0.06,
        h === 1.05 ? gold : pine,
        0.019,
        Math.atan2(X - x, Z - z),
        -Math.atan2(Y - y, l),
      );
  }
  // 路口的短坡道，山侧双扶手长阶，黄色踏步前沿。
  const steps = (x, z, X, Z, w, h, H, n, across = false) => {
    const ds = Math.hypot(X - x, Z - z) / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        y = h + ((i + 1) / n) * (H - h),
        u = x + (X - x) * t,
        v = z + (Z - z) * t;
      b(u, y - 3.12, v, across ? ds : w, 6.24, across ? w : ds, i % 2 ? '#ccc1ac' : '#e0d5c0');
      b(
        u - (across ? ds * 0.36 : 0),
        y + 0.006,
        v - (across ? 0 : ds * 0.36),
        across ? 0.04 : w,
        0.012,
        across ? w : 0.04,
        i === 0 || i === n - 1 ? gold : '#99836a',
      );
    }
  };
  steps(-16.5, -18, -14, -18, 4, low, base, 10, true);
  steps(seat, -15, seat, -3, 3.83, base, fl, raised ? N : 12);
  for (const k of [-1, 1]) {
    hand(-16.5, -18 + 1.99 * k, -14, -18 + 1.99 * k, low, base);
    hand(seat + 1.92 * k, -15, seat + 1.92 * k, -3, base, fl);
    hand(seat + 1.92 * k, -15, k === -1 ? -14 : -7, -15, base, base);
    for (let z = -14; z <= -4; z += 2) {
      const h = base + ((fl - base) * (z + 15)) / 12;
      b(seat + 1.922 * k, h + 0.22, z, 0.086, 0.114, 0.35, '#fff4cc');
    }
  }
  hand(-11.57, -3, -11.57, 3, fl, fl);
  hand(-11.57, 3, -5.5, 3, fl, fl);
  hand(-7.68, -3, -5.5, -3, fl, fl);
  hand(-7, -23, -7, -15, base, base);
  hand(-14, -23, -14, -20, base, base);
  hand(-14, -16, -14, -15, base, base);
  // 红瓦、石勒脚、百叶、售票窗口、取票机、铜字。
  b(-10.5, base + 1.48, -21.65, 4.24, 2.96, 2.62, bone, 0.06);
  b(-10.5, base + 0.47, -20.32, 4.28, 0.9, 0.11, pine);
  b(-10.5, base + 1.58, -20.299, 3.3, 1.23, 0.085, '#284452');
  for (let j = -2; j <= 2; j++) b(-10.5 + j * 0.818, base + 1.58, -20.23, 0.055, 1.25, 0.06, steel);
  b(-10.5, base + 0.96, -20.14, 3.9, 0.088, 0.57, '#af7950', 0.026);
  b(-10.5, base + 2.98, -21.38, 4.95, 0.21, 3.8, '#873f2b', 0.045);
  for (let j = -14; j <= 14; j++)
    b(-10.5 + j * 0.17, base + 3.15, -21.4, 0.135, 0.14, 3.88, j % 2 ? '#b1583d' : '#ca6f46', 0.044, 0, 0.048);
  for (const k of [-1, 1]) {
    b(-10.5 + 2.02 * k, base + 1.44, -20.22, 0.18, 2.9, 0.2, pine);
    b(-10.5 + 1.94 * k, base + 2.12, -20.04, 0.125, 0.34, 0.092, '#fff3b0', 0.035);
  }
  sign(root, -10.5, base + 2.55, -20.12, 3.64, 0.65, 0, '钟鼓索道  ·  售票处', 'TICKETS    /    购票  ·  取票');
  sign(root, -10.5, base + 0.51, -20.244, 2.48, 0.54, 0, 'F    窗口购票', '单程     ·     往返');
  sign(root, -11.98, base + 1.43, -20.22, 0.53, 0.65, 0, '票务', 'TICKETS', '#85472c');
  for (const z of [-20.02, -15.98]) {
    b(-14.04, base + 1.63, z, 0.23, 3.24, 0.22, pine);
    b(-14.04, base + 2.46, z, 0.27, 0.12, 0.26, gold);
  }
  b(-14, base + 3.22, -18, 0.32, 0.92, 4.52, dark, 0.05);
  sign(
    root,
    -14.18,
    base + 3.22,
    -18,
    4.4,
    0.86,
    -Math.PI / 2,
    out < 0 ? '钟鼓索道  ·  虎园路站' : '钟鼓索道  ·  南站',
    'ZHONGGU  CABLEWAY    /    售票  ↑',
  );
  for (let j = 0; j < 6; j++) {
    const z = -16.4 + j * 2.55,
      y = z < -15 ? base : base + ((fl - base) * (z + 15)) / 12;
    for (const k of [-1, 1]) b(seat + 0.14 * k, y + 0.147, z, 0.12, 0.018, 0.46, gold, 0, -k * 0.64, -0.35);
  }
  for (const z of [-2.1, 2.1]) {
    b(-6.66, fl + 0.49, z, 0.46, 0.98, 0.73, pine, 0.05);
    b(-6.66, fl + 1, z, 0.47, 0.064, 0.74, gold, 0.03);
  }
  b(-6.66, fl + 2.85, 0, 0.14, 0.82, 4.11, pine);
  for (const z of [-1.97, 1.97]) b(-6.66, fl + 1.69, z, 0.11, 1.52, 0.11, steel);
  sign(root, -6.74, fl + 2.85, 0, 4.04, 0.8, -Math.PI / 2, '乘车处  ↑  检票', 'BOARDING   /   站在黄线内按 F');
  for (const k of [-1, 1]) {
    b(-4.36, fl + 0.05, k * 1.21, 1.44, 0.026, 0.098, gold);
    b(-4.36 + k * 0.706, fl + 0.05, 0, 0.088, 0.026, 2.4, gold);
  }
  for (let i = 0; i < 6; i++) {
    const z = -10 + i * 1.93;
    b(-5.525, (fl + base) / 2, z, 0.09, fl - base + 0.28, 1.9, i % 2 ? '#bc9679' : '#ba8c67');
    b(-5.61, (fl + base) / 2, z, 0.09, fl - base + 0.28, 0.12, dark);
  }
  finish();
  const entry = W(-16.23, -18, low),
    booth = W(-10.5, -19, base),
    board = W(-4.26, 0, fl);
  Object.assign(s, {
    entry,
    booth,
    board,
    exit: W(-8.1, 0, fl),
    host: W(-12.96, -15.82, base),
    local,
    path: [
      entry,
      W(-10.5, -18, base),
      booth,
      W(seat, -17, base),
      W(seat, -15, base),
      W(seat, -3, fl),
      W(seat, 0, fl),
      board,
    ],
  });
}
