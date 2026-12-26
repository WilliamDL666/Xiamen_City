import {styledItem,finishHome} from './finish_home.js?v=1012';
import * as T from 'three';
import { studio } from './room_studio.js?v=1012';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const fitted = !new URLSearchParams(location.search).has('oldinteriors');
const ink = '#26252a',
  steel = '#b1bdbe',
  bronze = '#bc864e',
  gold = '#d7a76b',
  cream = '#fff7e9',
  walnut = '#643b29',
  wood = '#965f40',
  lit = '#ffe0a1',
  sea = '#387776',
  pi = Math.PI;
const work = new WeakMap();
// 所有零件落在原家具局部坐标系，不动原来的门、碰撞与互动点。按父级合并静态几何体。
export function seal(g) {
  finishHome(g);
  const a = work.get(g);
  if (!a) return;
  const m = new T.Mesh(mergeGeometries(a.parts), a.mat);
  m.name = '宅内陈设';
  g.add(m);
  work.delete(g);
}
export function fit(g, x, y, z, ry, what, o = {}) {
  styledItem(g,x,y,z,ry,what,o);
  const { root, box: b, cyl: c, orb, put, finish } = studio(g, x, y, z, ry);
  const { w = 1, d = 0.6, h = 0.85 } = o;
  function pipe(pts, r = 0.016, tone = bronze) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 12, r, 7, false),
      tone,
      0,
      0,
      0,
    );
  }
  function pot(X, Y, Z, r, leaf = sea) {
    c(X, Y + r * 0.555, Z, r * 0.68, r * 1.11, cream, 0, 12, r);
    c(X, Y + r * 1.119, Z, r * 0.88, 0.019, walnut);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.39;
      put(
        new T.SphereGeometry(1, 7, 5).scale(0.29 * r, 0.67 * r, 0.12 * r),
        j % 2 ? leaf : '#718b55',
        X + Math.sin(a) * r * 0.53,
        Y + r * (1.55 + j * 0.063),
        Z + Math.cos(a) * r * 0.53,
        a,
        0.33 + j * 0.083,
      );
    }
  }
  function bottle(X, Y, Z, r, H, tone) {
    c(X, Y + H * 0.375, Z, r, H * 0.75, tone, 0, 12);
    c(X, Y + H * 0.806, Z, r, H * 0.122, tone, 0, 12, r * 0.4);
    c(X, Y + H * 0.934, Z, r * 0.435, H * 0.144, gold, 0, 10);
    c(X, Y + H * 0.4, Z, r + 0.001, H * 0.252, cream, 0, 12);
  }
  function flowers(X, Y, Z, R = 0.102) {
    orb(X, Y + R, Z, R, 0.94 * R, R, '#94b5aa');
    c(X, Y + R * 1.87, Z, R * 0.45, 0.62 * R, bronze);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        q = j % 3 === 0 ? 0.46 : 1,
        r = R * q,
        s = Math.sin(a),
        f = Math.cos(a),
        H = (2.57 + 0.9 * (1 - q) + 0.22 * (j % 3)) * R;
      b(X + r * s * 0.46, Y + H * 0.5, Z + r * f * 0.46, 0.008, H, 0.008, '#366442', 0, a, 0.29 * q);
      orb(X + r * s, Y + H, Z + r * f, 0.46 * R, 0.393 * R, 0.48 * R, [cream, '#fa997d', '#f6b84e'][j % 3]);
    }
  }
  function setting(X, Y, Z, S, side) {
    const at = (a, b) => [X + side * a * S, Z + side * b * S];
    b(X, Y + 0.006, Z, 0.484 * S, 0.01, 0.324 * S, '#815d40', 0.004);
    b(X, Y + 0.012, Z, 0.468 * S, 0.003, 0.308 * S, '#c59f6c');
    for (const [height, r, r2, color] of [
      [0.019, 0.122, 0.141, ink],
      [0.029, 0.116, 0.14, gold],
      [0.038, 0.115, 0.133, cream],
      [0.049, 0.067, 0.105, cream],
      [0.057, 0.095, 0.097, '#c6dfd6'],
    ])
      c(X, Y + height * S, Z, r * S, 0.012 * S, color, 0, 20, r2 * S);
    for (let i = 0; i < 2; i++) b(X + side * (0.175 + 0.017 * i) * S, Y + 0.022, Z, 0.008, 0.009, 0.269 * S, ink);
    b(X + 0.183 * S * side, Y + 0.021, Z + 0.084 * S * side, 0.054, 0.014, 0.02, gold);
    let [u, v] = at(-0.18, -0.073);
    c(u, Y + 0.055, v, 0.04 * S, 0.084, cream, 0, 12, 0.048 * S);
    c(u, Y + 0.099, v, 0.042 * S, 0.004, '#8f4722', 0, 12);
    [u, v] = at(-0.177, 0.065);
    b(u, Y + 0.023, v, 0.073 * S, 0.012, 0.109 * S, cream, 0.005);
    b(u, Y + 0.031, v, 0.076 * S, 0.006, 0.025 * S, bronze);
  }
  function dinner(X, Y, Z, W, D, cols) {
    for (let i = 0; i < cols; i++)
      for (let side of [-1, 1])
        setting(
          X + (W * (i - (cols - 1) / 2)) / cols,
          Y,
          Z + side * (D * 0.5 - 0.216),
          Math.min(1, D / 0.88),
          side,
        );
    if (D > 0.85 && cols % 2 === 0) flowers(X, Y, Z);
  }
  function rug(X, Z, W, D, color) {
    for (let i = 0; i < 5; i++)
      b(X, 0.021 + i * 0.002, Z, W - 0.065 * i, 0.01, D - 0.065 * i, [color, cream, color, bronze, color][i]);
    for (const side of [-1, 1])
      for (let j = -3; j < 4; j++) {
        b(X + 0.081 * j, 0.032, Z + side * (D * 0.5 - 0.21), 0.048, 0.004, 0.048, cream, 0, pi * 0.25);
      }
  }
  function cabinets(X, Z, W, D, H) {
    const n = Math.max(2, Math.round(W / 0.54)),
      a = W / n;
    b(X, 0.062, Z + D * 0.43, W - 0.074, 0.119, D * 0.821, ink);
    b(X, H * 0.5 + 0.035, Z + D * 0.469, W - 0.014, H - 0.126, D * 0.932, walnut);
    for (let i = 0; i < n; i++) {
      const dx = X + (i - (n - 1) * 0.5) * a;
      const color = i % 2 ? '#966241' : '#8a5334';
      for (const [bottom, top] of [
        [0.116, H - 0.254],
        [H - 0.236, H - 0.07],
      ]) {
        b(dx, (bottom + top) * 0.5, Z + D - 0.021, a - 0.015, top - bottom, 0.043, color, 0.008);
        b(dx, top - 0.041, Z + D + 0.011, Math.min(0.24, a * 0.55), 0.012, 0.027, gold);
      }
      for (const j of [-1, 1])
        b(dx + j * (a * 0.5 - 0.031), H * 0.5 - 0.06, Z + D + 0.002, 0.006, H - 0.422, 0.009, '#71452f');
    }
    b(X, H - 0.051, Z + D * 0.49, W + 0.014, 0.016, D + 0.01, bronze);
    b(X, H - 0.023, Z + D * 0.5, W + 0.027, 0.046, D + 0.038, o.top || '#eee1c9', 0.011);
  }
  function tap(X, Y, Z) {
    c(X, Y + 0.022, Z, 0.037, 0.048, bronze);
    pipe(
      [
        [X, Y + 0.032, Z],
        [X, Y + 0.234, Z],
        [X, Y + 0.32, Z + 0.065],
        [X, Y + 0.305, Z + 0.155],
        [X, Y + 0.223, Z + 0.186],
      ],
      0.017,
      gold,
    );
    c(X, Y + 0.224, Z + 0.186, 0.024, 0.043, steel);
    b(X + 0.052, Y + 0.052, Z, 0.086, 0.018, 0.023, bronze);
  }
  switch (what) {
    case 'counter':
      cabinets(0, 0, w, d, h);
      break;
    case 'sink': {
      const { u, v } = o;
      b(u, h + 0.011, v, 0.583, 0.026, 0.392, steel, 0.013);
      b(u, h + 0.024, v, 0.531, 0.008, 0.348, '#45565d', 0.004);
      b(u, h + 0.03, v, 0.491, 0.009, 0.306, '#93a1a6');
      c(u, h + 0.038, v, 0.036, 0.008, ink);
      tap(u, h, v - 0.222);
      bottle(u + 0.313, h, v - 0.135, 0.026, 0.115, sea);
      break;
    }
    case 'stove': {
      const { u, v } = o;
      b(u, h + 0.017, v, 0.722, 0.036, 0.418, '#14171b', 0.014);
      for (const i of [-1, 1]) {
        const dx = u + i * 0.166;
        c(dx, h + 0.037, v, 0.136, 0.008, steel);
        c(dx, h + 0.043, v, 0.132, 0.009, ink);
        c(u + i * 0.056, h + 0.05, v + 0.164, 0.026, 0.033, steel);
        b(u + i * 0.056, h + 0.068, v + 0.164, 0.004, 0.003, 0.029, ink);
        if (o.pots) {
          c(dx, h + 0.105, v, 0.106, 0.114, i > 0 ? '#cf6435' : '#38474a', 0, 22, 0.132);
          for (const side of [-1, 1]) b(dx + side * 0.137, h + 0.137, v, 0.036, 0.026, 0.093, ink, 0.008);
          c(dx, h + 0.161, v, 0.134, 0.012, steel);
          orb(dx, h + 0.166, v, 0.128, 0.04, 0.128, i > 0 ? '#e48847' : '#516365');
          c(dx, h + 0.214, v, 0.027, 0.031, gold);
        }
      }
      break;
    }
    case 'hood': {
      const { u, Y } = o;
      b(u, Y + 0.346, 0.16, w * 0.666, 0.628, 0.288, ink);
      for (let i = -5; i <= 5; i++) b(u + i * 0.035, Y + 0.521, 0.309, 0.016, 0.149, 0.012, '#4a5055');
      b(u, Y + 0.146, 0.236, w * 0.645, 0.231, 0.324, steel, 0.017);
      b(u, Y + 0.057, 0.265, w, 0.114, 0.5, ink, 0.022);
      b(u, Y + 0.046, 0.517, w - 0.015, 0.017, 0.014, gold);
      for (let i = -2; i <= 2; i++)
        c(u + 0.042 * i, Y + 0.08, 0.519, 0.009, 0.009, i === 0 ? lit : steel, pi / 2, 8);
      b(u, Y - 0.009, 0.36, w * 0.77, 0.018, 0.043, lit);
      break;
    }
    case 'wall': {
      const cy = (o.y0 + o.y1) / 2,
        hh = o.y1 - o.y0,
        n = Math.max(2, Math.round(w / 0.48));
      b(0, cy, 0.141, w, hh, 0.281, walnut);
      for (let j = 0; j < n; j++) {
        const x = (w * (j - (n - 1) * 0.5)) / n;
        b(x, cy, 0.316, w / n - 0.012, hh - 0.012, 0.064, '#eee2cd', 0.012);
        b(x, o.y0 + 0.066, 0.355, 0.128, 0.01, 0.021, bronze);
      }
      b(0, o.y0 - 0.012, 0.244, w * 0.945, 0.023, 0.039, lit);
      break;
    }
    case 'dinner':
      dinner(0, h, d * 0.5, w, d, w > 2.13 ? 3 : 2);
      break;
    case 'chair': {
      const { u, v } = o;
      for (const i of [-1, 1])
        for (const j of [-1, 1]) {
          b(u + i * 0.167, 0.222, v + j * 0.174, 0.033, 0.444, 0.037, walnut, 0, 0, -j * 0.088, i * 0.058);
          c(u + i * 0.18, 0.017, v + j * 0.19, 0.021, 0.035, bronze, 0, 8);
        }
      b(u, 0.437, v, 0.442, 0.061, 0.431, walnut, 0.019);
      b(u, 0.49, v, 0.452, 0.092, 0.437, o.c, 0.038);
      for (const i of [-1, 1]) b(u + 0.165 * i, 0.66, v + 0.195, 0.031, 0.412, 0.034, walnut, 0.008, 0, 0.086);
      b(u, 0.774, v + 0.211, 0.46, 0.233, 0.07, o.c, 0.03, 0, 0.093);
      b(u, 0.897, v + 0.226, 0.439, 0.019, 0.057, gold, 0.008);
      break;
    }
    case 'washer': {
      b(0, 0.429, 0.28, 0.594, 0.842, 0.547, o.c, 0.021);
      b(0, 0.741, 0.553, 0.556, 0.131, 0.016, ink, 0.007);
      b(-0.185, 0.744, 0.567, 0.137, 0.085, 0.022, steel, 0.008);
      b(-0.185, 0.765, 0.579, 0.092, 0.012, 0.004, ink);
      c(-0.038, 0.74, 0.576, 0.048, 0.036, steel, pi / 2, 16);
      for (let i = 0; i < 4; i++)
        b(0.064 + 0.049 * i, 0.74, 0.568, 0.031, 0.01, 0.009, i === 2 ? '#5cd1f4' : steel);
      for (const [r, z, color] of [
        [0.231, 0.555, steel],
        [0.212, 0.57, ink],
        [0.186, 0.575, '#344453'],
        [0.147, 0.579, '#263644'],
      ])
        c(0, 0.371, z, r, 0.032, color, pi / 2, 28);
      put(new T.TorusGeometry(0.153, 0.007, 6, 16, 1.8), steel, 0, 0.373, 0.6, 0, 0, 0.55);
      b(0, 0.093, 0.552, 0.549, 0.022, 0.008, steel);
      break;
    }
    case 'wc': {
      b(0, 0.491, 0.098, 0.364, 0.554, 0.174, cream, 0.04);
      b(0, 0.782, 0.098, 0.376, 0.048, 0.189, cream, 0.014);
      c(0, 0.812, 0.093, 0.037, 0.014, steel);
      orb(0, 0.244, 0.35, 0.166, 0.264, 0.224, '#e6e3dc');
      orb(0, 0.357, 0.389, 0.205, 0.122, 0.268, '#fdfbf6');
      orb(0, 0.438, 0.389, 0.205, 0.024, 0.268, '#c7c8c6');
      orb(0, 0.462, 0.389, 0.209, 0.025, 0.269, cream);
      break;
    }
    case 'vanity': {
      cabinets(0, 0, w, 0.489, h);
      for (let i = 0; i < o.n; i++) {
        const x = ((i - (o.n - 1) / 2) * w) / o.n;
        put(
          new T.LatheGeometry(
            [
              [0, 0],
              [0.136, 0.004],
              [0.176, 0.036],
              [0.191, 0.109],
              [0.178, 0.118],
              [0.15, 0.048],
              [0, 0.034],
            ].map(([x, y]) => new T.Vector2(x, y)),
            26,
          ).scale(1.21, 1, 0.874),
          cream,
          x,
          h,
          0.279,
        );
        c(x, h + 0.039, 0.279, 0.024, 0.009, bronze);
        tap(x, h, 0.046);
      }
      bottle(w * 0.5 - 0.066, h, 0.071, 0.034, 0.125, '#d19049');
      bottle(w * 0.5 - 0.139, h, 0.076, 0.032, 0.159, sea);
      break;
    }
    case 'mirror':
      for (let side of [-1, 1]) {
        b(side * (w * 0.5 + 0.042), (o.y0 + o.y1) * 0.5, 0.106, 0.052, h - 0.011, 0.065, bronze, 0.013);
        b(side * (w * 0.5 + 0.042), (o.y0 + o.y1) * 0.5, 0.14, 0.027, h - 0.072, 0.033, lit, 0.009);
        b(0, (o.y0 + o.y1 + side * h) * 0.5, 0.115, w + 0.052, 0.029, 0.065, gold);
      }
      break;
    case 'bath': {
      // 椭圆薄壁浴缸，水面比缸沿低 10 厘米。
      const shape = [
        [0, 0],
        [0.316, 0.018],
        [0.371, 0.061],
        [0.459, 0.453],
        [0.47, 0.54],
        [0.454, 0.58],
        [0.418, 0.578],
        [0.388, 0.467],
        [0.312, 0.168],
        [0, 0.163],
      ];
      put(
        new T.LatheGeometry(
          shape.map((p) => new T.Vector2(...p)),
          38,
        ).scale(1, 1, 1.827),
        cream,
        0,
        0,
        0,
      );
      orb(0, 0.458, 0, 0.391, 0.012, 0.71, '#8eccc8');
      b(0, 0.604, 0.239, 1.023, 0.035, 0.215, wood, 0.015);
      for (let i = -2; i <= 2; i++) b(0, 0.625, 0.239 + i * 0.04, 0.9, 0.007, 0.009, bronze);
      c(0.219, 0.68, 0.241, 0.047, 0.12, cream);
      c(0.219, 0.743, 0.241, 0.026, 0.028, lit);
      b(-0.22, 0.683, 0.233, 0.208, 0.096, 0.199, cream, 0.018);
      b(-0.22, 0.707, 0.233, 0.211, 0.012, 0.201, '#dfbb8b');
      pipe(
        [
          [-0.21, 0, -0.851],
          [-0.21, 0.75, -0.851],
          [-0.21, 0.798, -0.741],
          [-0.21, 0.717, -0.593],
        ],
        0.022,
        gold,
      );
      pot(0.287, 0, -0.868, 0.162);
      rug(0.822, 0.083, 0.607, 1.432, '#9b856e');
      break;
    }
    case 'laundry':
      b(0, 0.891, 0.312, 1.588, 0.071, 0.622, '#e2d4ba', 0.022);
      b(0, 1.399, 0.095, 1.55, 0.052, 0.185, wood, 0.01);
      for (let j = 0; j < 4; j++)
        bottle(-0.53 + j * 0.151, 0.93, 0.209, 0.061, 0.192 + 0.036 * j, [cream, sea, '#b36a30', cream][j]);
      for (let j = 0; j < 3; j++)
        b(0.438, 0.98 + j * 0.087, 0.321, 0.4, 0.083, 0.344, j % 2 ? sea : cream, 0.024);
      for (let i = 0; i < 3; i++) bottle(-0.462 + i * 0.19, 1.43, 0.108, 0.046, 0.148 + 0.017 * i, cream);
      pot(0.463, 1.425, 0.111, 0.087);
      rug(0, 1.014, 1.68, 0.652, '#685f51');
      break;
    case 'tv':
      b(0, 1.62, 0.016, 3.698, 3.209, 0.029, '#54301f');
      b(0, 1.68, 0.036, 2.197, 2.85, 0.012, '#dbc6ae');
      for (let s of [-1, 1]) {
        for (let i = 0; i < 11; i++) b(s * (1.153 + i * 0.063), 1.62, 0.05, 0.033, 3.21, 0.06, wood);
        b(s * 1.11, 1.65, 0.063, 0.026, 2.961, 0.031, lit);
        b(s * 1.252, 0.33, 0.207, 0.709, 0.353, 0.377, walnut, 0.015);
        b(s * 1.252, 0.508, 0.207, 0.74, 0.028, 0.398, bronze);
        b(s * 1.252, 0.334, 0.402, 0.642, 0.295, 0.012, wood);
        b(s * 1.252, 0.384, 0.419, 0.219, 0.012, 0.023, gold);
      }
      b(0, 0.599, 0.089, 1.253, 0.085, 0.095, ink, 0.019);
      flowers(1.246, 0.53, 0.204, 0.128);
      pot(-1.29, 0.526, 0.209, 0.129);
      break;
    case 'child': {
      const color = o.pink ? '#d1877c' : '#5b859e';
      for (const [j, r] of [1.024, 0.937, 0.905, 0.836].entries())
        c(0, 0.018 + 0.003 * j, 0, r, 0.009, [color, cream, color, '#e6cf9f'][j], 0, 36);
      for (let i = 0; i < 10; i++) {
        const a = i * pi * 0.2;
        c(0.736 * Math.sin(a), 0.037, 0.736 * Math.cos(a), 0.041, 0.006, color, 0, 10);
      }
      c(0, 0.041, 0, 0.471, 0.007, cream, 0, 24);
      for (const s of [-1, 1]) {
        c(0.312 * s, 0.041, -0.314, 0.175, 0.012, cream);
        c(0.312 * s, 0.052, -0.314, 0.111, 0.007, color);
        c(s * 0.185, 0.053, -0.018, 0.037, 0.009, ink);
      }
      c(0, 0.054, 0.123, 0.065, 0.01, walnut);
      for (let j = 0; j < 3; j++)
        b(0.743, 0.111 + 0.137 * j, 0.663, 0.15, 0.131, 0.153, [color, '#eaaf58', sea][j], 0.017, 0.438 * j);
      break;
    }
    case 'office':
      rug(0, 1.341, 2.466, 1.902, '#4f6969');
      b(0, 0.771, 0.336, 0.56, 0.019, 0.362, ink, 0.007);
      for (let j = 0; j < 4; j++) b(0, 0.781, 0.234 + j * 0.032, 0.462, 0.004, 0.022, steel);
      b(0, 0.956, 0.155, 0.553, 0.358, 0.023, ink, 0.01, 0, -0.14);
      b(0, 0.959, 0.17, 0.526, 0.316, 0.007, '#34516b', 0, 0, -0.14);
      for (let j = 0; j < 4; j++)
        b(-0.041, 0.887 + j * 0.042, 0.18 - j * 0.0058, 0.31 - 0.045 * j, 0.009, 0.003, j % 2 ? steel : gold);
      pot(0.612, 0.768, 0.18, 0.098);
      break;
    case 'balcony':
      for (const s of [-1, 1]) {
        b(s * 1.616, 0.222, 0.204, 0.476, 0.389, 0.418, walnut, 0.022);
        pot(s * 1.616, 0.413, 0.209, 0.228);
      }
      break;
    case 'tea':
      rug(0, 0.357, 2.36, 1.647, '#9d704f');
      flowers(0.436, 0.603, 0.29, 0.077);
      break;
    case 'study':
      pot(0.698, 0, 0, 0.218);
      rug(0, 1.27, 2.533, 1.511, '#9a7151');
      break;
    case 'hotel':
      rug(0, 1.164, 4.69, 3.384, '#85604c');
      c(-1.834, 0.292, 0.522, 0.108, 0.574, bronze);
      c(-1.834, 0.597, 0.522, 0.278, 0.051, walnut);
      flowers(-1.834, 0.628, 0.522, 0.108);
      break;
    case 'island':
      for (let i = -4; i <= 4; i++) {
        b(0.566 * i, 0.457, 0.815, 0.553, 0.758, 0.039, i % 2 ? walnut : '#71432c', 0.009);
        b(0.566 * i, 0.742, 0.845, 0.29, 0.018, 0.032, gold);
        b(0.566 * i, 0.428, 0.837, 0.549, 0.02, 0.012, ink);
      }
      b(0, 0.861, 0.822, 5.193, 0.021, 0.023, lit);
      for (let i = -1; i <= 1; i++) setting(i * 1.51, 0.943, 0.632, 0.964, 1);
      b(-1.826, 0.965, -0.144, 0.746, 0.036, 0.538, wood, 0.017);
      for (let i = 0; i < 3; i++)
        bottle(-2.01 + 0.181 * i, 0.985, -0.14, 0.072, 0.269 + i * 0.082, [sea, '#b5542e', ink][i]);
      c(1.052, 0.965, -0.226, 0.39, 0.034, steel);
      c(1.052, 0.986, -0.226, 0.357, 0.016, '#4b5256');
      tap(1.052, 1.005, -0.674);
      break;
    case 'banquet':
      dinner(0, 0.78, 0, 5.594, 2.146, 4);
      rug(0, 0, 6.992, 4.393, '#8c6552');
      for (let side of [-1, 1]) {
        flowers(1.71 * side, 0.788, 0, 0.141);
        for (let i = 0; i < 3; i++) {
          c(side * (0.76 + 0.174 * i), 0.893, 0, 0.045, 0.231, bronze);
          c(side * (0.76 + 0.174 * i), 1.064, 0, 0.035, 0.124 + i * 0.03, lit);
        }
      }
      break;
    case 'spa':
      rug(1.165, 0, 1.033, 2.055, '#b59473');
      b(0.119, 0.651, 0.382, 1.217, 0.041, 0.289, walnut, 0.016);
      for (let j = 0; j < 3; j++) c(0.295 + j * 0.092, 0.76, 0.379, 0.041, 0.16 - j * 0.035, cream);
      flowers(-0.273, 0.671, 0.394, 0.084);
      break;
    case 'gallery':
      // 长书墙在每层书格内增加线性层灯、书挡和下柜拉手。
      for (let i = 1; i <= 5; i++) {
        b(0, i * 0.72 - 0.024, 0.416, 10.84, 0.024, 0.044, lit);
        if (i === 5) continue;
        for (let j = 0; j < 10; j++) {
          const x = (j - 4.5) * 1.1;
          b(x, 0.53, 0.514, 0.254, 0.017, 0.028, gold);
          if ((i + j) % 3 === 0) continue;
          for (let k = 0; k < 3; k++) {
            const hh = 0.326 + ((i + j + k) % 3) * 0.051;
            b(
              x + 0.238 + 0.075 * k,
              i * 0.72 + 0.051 + hh * 0.5,
              0.346,
              0.064,
              hh,
              0.161,
              [sea, wood, cream, walnut][(j + k) % 4],
            );
            b(x + 0.238 + 0.075 * k, i * 0.72 + 0.152, 0.428, 0.066, 0.027, 0.01, gold);
          }
        }
      }
      break;
    case 'salon':
      for (const s of [-1, 1]) {
        const x = s * 3.62,
          z = -0.592;
        c(x, 0.266, z, 0.129, 0.504, bronze);
        c(x, 0.513, z, 0.356, 0.057, walnut);
        c(x, 0.544, z, 0.342, 0.012, gold);
        if (s === 1) flowers(x, 0.56, z, 0.114);
        else {
          b(x, 0.59, z, 0.284, 0.06, 0.211, cream, 0.009, 0.16);
          b(x, 0.636, z, 0.247, 0.036, 0.202, sea, 0.008, -0.239);
        }
      }
      break;
    case 'audio':
      for (const i of [-1, 1]) {
        b(i * 0.586, 1.269, 0.274, 0.038, 0.757, 0.037, o.tone);
        b(i * 0.596, 0.784, 0.491, 0.196, 0.031, 0.333, ink, 0.012);
        for (let j = 0; j < 6; j++) b(i * 0.596, 0.801, 0.39 + 0.037 * j, 0.131, 0.004, 0.017, o.tone);
      }
      rug(0, 1.475, 1.89, 1.464, '#302f3f');
      break;
    case 'shower':
      b(0, 0.134, 0.082, w, 0.114, 0.163, bronze, 0.009);
      for (let i = 0; i < 3; i++)
        bottle((i - 1) * 0.137, 0.191, 0.088, 0.042, 0.15 + 0.023 * i, [sea, cream, walnut][i]);
      break;
    case 'wardrobe':
      for (let i of [-1, 1]) {
        b(i * (w * 0.5 - 0.046), h * 0.511, d + 0.014, 0.022, h * 0.952, 0.026, bronze);
        b(i * (w * 0.5 - 0.089), h * 0.511, d + 0.016, 0.012, h * 0.952, 0.025, wood);
      }
      b(0, h - 0.042, d + 0.013, w - 0.067, 0.017, 0.019, bronze);
      break;
  }
  const tmp = finish().children[0];
  if (tmp) {
    root.updateMatrix();
    tmp.geometry.applyMatrix4(root.matrix);
    let data = work.get(g);
    if (!data) {
      data = { parts: [], mat: tmp.material };
      work.set(g, data);
    } else tmp.material.dispose();
    data.parts.push(tmp.geometry);
  }
  g.remove(root);
}
