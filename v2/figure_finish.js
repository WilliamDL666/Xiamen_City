// 绑定时统一变换身体、衣物和骨骼。脚踝以下保留原鞋底，头部以颈骨为支点。
export const softFigure = !new URLSearchParams(globalThis.location?.search).has('figure803');
export const stretch = softFigure ? 1.128 : 1;
export const bodyHeight = (y) => (y <= 0.106 ? y : 0.106 + (y - 0.106) * stretch);
export const shoulder = softFigure ? 0.178 : 0.196;

// 沿弧线放样饱满的发束，截面向梢部渐收。和脸、服饰放入同一个蒙皮网格。
export function locks(T, head, style, hair, cy, cap, add, oval, tint) {
  const bob = style === 'bob' || style === 'long',
    long = style === 'long';
  const curl = (pts, r, depth, tone = 1) => {
    const path = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y + cy, z)));
    const geo = new T.TubeGeometry(path, 9, 1, 8, false),
      p = geo.attributes.position;
    for (let j = 0; j <= 9; j++) {
      const t = j / 9,
        c = path.getPointAt(t);
      const f = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.51) * (1.13 - 0.25 * t);
      for (let k = 0; k <= 8; k++) {
        const i = j * 9 + k;
        p.setXYZ(
          i,
          c.x + (p.getX(i) - c.x) * r * f,
          c.y + (p.getY(i) - c.y) * r * f,
          c.z + (p.getZ(i) - c.z) * depth * f,
        );
      }
    }
    geo.computeVertexNormals();
    add(geo, tint(hair, tone), head);
  };
  if (!cap && style === 'twinbun') {
    for (const sign of [-1, 1]) {
      oval(head, hair, sign * 0.188, cy + 0.189, -0.055, 0.09, 0.095, 0.085);
      oval(head, tint(hair, 1.12), sign * 0.195, cy + 0.206, -0.015, 0.074, 0.065, 0.064);
    }
  }
  if (bob) {
    const low = long ? -0.41 : -0.284;
    oval(head, hair, 0, cy + (long ? -0.101 : -0.039), -0.119, 0.219, long ? 0.308 : 0.211, 0.129);
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.057;
      curl(
        [
          [x * 0.52, 0.174, -0.112],
          [x, 0.03, -0.176 + 0.003 * j * j],
          [x * 1.11, low * 0.67, -0.184 + 0.003 * j * j],
          [x * 0.93, low, -0.139],
        ],
        0.073,
        0.084,
        1.01 + 0.038 * Math.cos(j * 2),
      );
    }
    for (const s of [-1, 1]) {
      curl(
        [
          [s * 0.117, 0.158, -0.06],
          [s * 0.197, 0.031, -0.052],
          [s * 0.227, low * 0.62, -0.069],
          [s * 0.151, low, -0.087],
        ],
        0.075,
        0.131,
        0.96,
      );
      curl(
        [
          [s * 0.128, 0.123, 0.082],
          [s * 0.184, 0.04, 0.04],
          [s * 0.228, low * 0.53, -0.058],
          [s * 0.167, low, -0.035],
        ],
        0.047,
        0.063,
        1.11,
      );
    }
  }
  if (cap || ['buzz', 'elder', 'spiky'].includes(style)) return;
  if (bob || style === 'mid') {
    const part = bob ? 0.052 : 0;
    for (const s of [-1, 1]) {
      const end = bob ? -0.085 : -0.01;
      curl(
        [
          [part, 0.166, 0.085],
          [s * 0.078, 0.173, 0.128],
          [s * 0.166, 0.098, 0.122],
          [s * 0.204, end, 0.028],
        ],
        0.055,
        0.061,
        1.07,
      );
      curl(
        [
          [part, 0.159, 0.108],
          [s * 0.056, 0.151, 0.155],
          [s * 0.134, 0.098, 0.154],
          [s * 0.192, 0.049, 0.083],
        ],
        0.037,
        0.046,
        1.15,
      );
    }
  } else if (style !== 'curly') {
    const side = style === 'side';
    for (let i = 0; i < 4; i++) {
      const x = 0.159 - i * 0.067;
      curl(
        [
          [x * 0.57, 0.181, -0.109],
          [x * 0.68, 0.217 - i * 0.002, 0.027],
          [x - 0.039, 0.17, 0.123],
          [x - (side ? 0.149 : 0.094), 0.095 + 0.025 * Math.sin(i * 4), 0.168 - 0.029 * Math.abs(i - 1)],
        ],
        0.058,
        0.06,
        1.05 + 0.07 * (i % 2),
      );
    }
    for (const s of [-1, 1]) {
      curl(
        [
          [s * 0.05, 0.209, 0.024],
          [s * 0.142, 0.152, 0.078],
          [s * 0.181, 0.103, 0.074],
          [s * 0.191, -0.006, 0.071],
        ],
        0.045,
        0.064,
        1.02,
      );
      curl(
        [
          [s * 0.066, 0.2, -0.019],
          [s * 0.153, 0.137, -0.107],
          [s * 0.18, 0.06, -0.114],
          [s * 0.182, -0.04, -0.089],
        ],
        0.049,
        0.056,
        1.09,
      );
    }
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.069;
      curl(
        [
          [x * 0.55, 0.197, 0],
          [x * 0.83, 0.156, -0.119],
          [x, 0.058, -0.182 + i * i * 0.012],
          [x * 0.78, -0.104, -0.153 + i * i * 0.01],
        ],
        0.059,
        0.047,
        1.06 + 0.036 * Math.sin(i * 3.8),
      );
    }
  }
}

export function mitten(hand, x, s, skin, form, oval, tint) {
  form(hand, skin, x, 0, [
    [0.556, 0, 0.001, 0.017],
    [0.561, 0.017, 0.029, 0.015],
    [0.578, 0.029, 0.047, 0.012],
    [0.61, 0.035, 0.054, 0.008],
    [0.641, 0.038, 0.056, 0.006],
    [0.666, 0.039, 0.05, 0.003],
    [0.687, 0.034, 0.039],
    [0.714, 0.039, 0.04],
    [0.72, 0],
  ]);
  oval(hand, skin, x - s * 0.025, 0.637, 0.048, 0.024, 0.05, 0.023, -s * 0.36, 0, -0.48);
  oval(hand, skin, x - s * 0.038, 0.609, 0.065, 0.018, 0.023, 0.018, 0, 0, -0.3);
  form(hand, tint(skin, 0.86), x, 0, [
    [0.682, 0.034, 0.041],
    [0.685, 0.036, 0.042],
    [0.689, 0.035, 0.041],
  ]);
}
