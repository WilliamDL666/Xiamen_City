// 每种表面只生成一张无缝纹理，重复进屋、换装修和跨楼层共用。保留已有图案和反射探针。
export const crafted = !/[?&](oldcraft|oldresfinish)\b/.test(location.search);
const maps = new Map();
function surface(T, kind) {
  if (maps.has(kind)) return maps.get(kind);
  const N = 256,
    data = new Uint8Array(N * N * 4);
  let seed = 491;
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = (x / N) * Math.PI * 2,
        v = (y / N) * Math.PI * 2;
      const noise = (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
      const w = v + 0.064 * Math.sin(u * 2 + v) + 0.042 * Math.cos(u * 3 - v * 2);
      let a;
      switch (kind) {
        case 'wood':
          a =
            230 +
            10 * Math.sin(19 * w) +
            7 * Math.sin(43 * w + Math.sin(3 * u)) +
            5 * Math.sin(89 * w) +
            noise * 15;
          break;
        case 'fabric':
          a =
            232 + 8 * Math.sin(84 * u) * Math.cos(78 * v) + 8 * Math.sin(48 * v + Math.sin(32 * u)) + noise * 33;
          break;
        case 'metal':
          a = 235 + 9 * Math.sin(94 * v + Math.cos(u)) + noise * 18;
          break;
        case 'stone':
          a =
            246 -
            41 *
              Math.pow(
                0.5 + 0.5 * Math.cos(4 * u + 7 * v + Math.sin(3 * w) * 2 + Math.cos(3 * u) + noise * 0.4),
                27,
              ) +
            noise * 9;
          break;
        default:
          a = 249 + noise * 12;
      }
      data[i++] = Math.min(255, a);
      data[i++] = Math.min(255, a);
      data[i++] = Math.min(255, a - (kind === 'wood' ? 6 : 0));
      data[i++] = 255;
    }
  const t = new T.DataTexture(data, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  maps.set(kind, t);
  return t;
}

export function finish(T, kind, ...materials) {
  if (!crafted) return;
  for (const m of materials) {
    if (!m?.isMeshStandardMaterial || m.transparent || m.userData.crafted) continue;
    m.userData.crafted = kind;
    // 现有图案沿用原贴图。无图材质才采样一次共享纹理。
    if (!m.map && kind !== 'lacquer') m.map = surface(T, kind);
    m.roughness = { wood: 0.42, fabric: 0.86, metal: 0.26, stone: 0.27, lacquer: 0.47 }[kind];
    if (kind === 'metal') m.metalness = Math.max(0.48, m.metalness);
  }
}

// 按实例使用的原几何、色相、厚度分批，墙体、门窗、灯具和已有贴图仍走原管线。
export function partKind(unit, geo, mat, w, h, d) {
  if (geo === unit.pad) return 'fabric';
  if (mat.metalness > 0.3) return 'metal';
  if (geo !== unit.box || Math.max(w, d) > 3.6 || h > 2.5 || h <= 0) return '';
  const { r, g, b } = mat.color;
  if (r > g * 1.18 && g > b * 1.23 && g > 0.026 && r < g * 3.7) return 'wood';
  if (r > 0.44 && b > 0.28 && Math.min(w, d) > 0.24 && h < 0.09) return 'stone';
  return 'lacquer';
}

export function chairTrim(f, x, z) {
  const c = f.luxe ? '#8b7362' : '#b7a486';
  f.pad(x - 0.194, x + 0.194, 0.48, 0.529, z - 0.194, z + 0.154, c);
  f.pad(x - 0.173, x + 0.173, 0.57, 0.872, z + 0.123, z + 0.16, c);
  for (const a of [-0.17, 0.17])
    for (const b of [-0.17, 0.17])
      f.B(x + a - 0.021, x + a + 0.021, 0.015, 0.051, z + b - 0.021, z + b + 0.021, f.trim);
}
export function drawers(f, w, d, h) {
  const n = Math.max(1, Math.round(w / 0.57)),
    len = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + i * len;
    f.B(x + 0.006, x + len - 0.006, 0.098, h - 0.072, d - 0.02, d - 0.016, f.luxe ? '#7a5240' : '#ebdfc9');
    if (f.luxe)
      for (let k = 1; k < 9; k++)
        f.B(
          x + (len * k) / 9 - 0.004,
          x + (len * k) / 9 + 0.004,
          0.115,
          h - 0.19,
          d - 0.016,
          d - 0.011,
          '#513727',
        );
    const mid = x + len / 2;
    f.B(mid - 0.09, mid + 0.09, h - 0.143, h - 0.127, d - 0.007, d + 0.012, f.trim);
    for (const t of [-0.079, 0.079])
      f.B(mid + t - 0.006, mid + t + 0.006, h - 0.145, h - 0.125, d - 0.016, d - 0.006, f.trim);
  }
  f.B(-w / 2, w / 2, h - 0.066, h - 0.059, d - 0.014, d, f.trim);
}

export function teaTrim(f, d) {
  const y = d / 2;
  for (const x of [0.02, 0.09])
    for (const z of [y + 0.07, y - 0.06]) {
      f.C(x, z, 0.032, 0.46, 0.464, '#bf9a61', 8);
      f.C(x, z, 0.0225, 0.489, 0.493, '#d7aa60', 8);
      f.C(x, z, 0.019, 0.493, 0.494, '#874624', 8);
    }
  f.C(-0.12, y, 0.039, 0.521, 0.527, f.trim, 12);
  f.S(-0.12, 0.554, y, 0.011, f.trim);
  for (const a of [-1, 1]) f.B(-0.25, 0.2, 0.46, 0.468, y + a * 0.145 - 0.004, y + a * 0.145 + 0.004, f.trim);
}

export function salon(f, w, d) {
  // 乳白玻璃吊灯，单层住宅限定，别墅挑空保留原有大吊灯。
  if (f.single && f.H > 2.6) {
    const y = f.H - 0.39;
    f.C(0, d / 2, 0.14, f.H - 0.052, f.H, f.trim, 12);
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.201,
        z = d / 2 + 0.094 * (i % 2),
        h = y + 0.056 * Math.abs(i);
      f.C(x, z, 0.008, h, f.H, f.trim, 8);
      f.C(x, z, 0.036, h + 0.073, h + 0.128, f.trim, 8);
      f.S(x, h, z, 0.092, f.lit, 1.12);
    }
    f.B(-0.46, 0.46, f.H - 0.036, f.H - 0.012, d / 2 - 0.13, d / 2 + 0.13, f.trim);
  }
  if (w < 1.12) return;
  // 矮口陶瓶和三枝花，给茶盘、果盘、遥控器留出位置。
  const x = -w / 2 + 0.15,
    z = d * 0.68,
    glaze = '#496568';
  f.S(x, 0.51, z, 0.092, glaze, 1);
  f.C(x, z, 0.045, 0.56, 0.65, glaze, 12);
  f.C(x, z, 0.049, 0.639, 0.652, f.trim, 12);
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 0.039,
      b = 0.83 - 0.064 * i;
    f.C(a, z, 0.004, 0.65, b, '#556339', 8);
    f.E(a + 0.03, b - 0.067, z, 0.083, 0.025, 0.05, '#5d7950');
    for (let k = 0; k < 5; k++)
      f.S(
        a + 0.032 * Math.cos(k * 1.257),
        b + 0.014 * (k % 2),
        z + 0.032 * Math.sin(k * 1.257),
        0.031,
        i ? '#f6dec9' : '#cb7b51',
        0.79,
      );
  }
}
