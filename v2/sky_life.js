import { quad } from './drone.js?v=1012';
import * as T from 'three';
// 沿岸有固定放飞点，纸鸢与牵线共用一个锚点，各条尾带分别随风起伏。
const pi = Math.PI;
function fabric(style) {
  const v = [],
    c = [],
    col = new T.Color(),
    ribbons = [];
  const tri = (color, ...points) => {
    col.set(color);
    for (const [x, y, z = 0] of points) {
      v.push(x, y, z);
      c.push(col.r, col.g, col.b);
    }
  };
  const [ink, hot, main, cream] = [
    ['#143451', '#ffb63f', '#e42d48', '#fff6ce'],
    ['#272455', '#46ddd7', '#086eb0', '#fffbe4'],
    ['#892538', '#ffee42', '#ff6d17', '#fff4e1'],
  ][style];
  const ribbon = (x, y, len, w, tone, phase) => {
    const start = v.length / 3,
      N = 24;
    for (let i = 0; i < N; i++)
      for (let j of [0, 1, 2, 1, 3, 2]) {
        const y0 = (i + (j >> 1)) / N;
        v.push(x + ((j % 2) - 0.5) * w, y - y0 * len, 0);
        col.set(i % 6 === 5 ? cream : tone);
        c.push(col.r, col.g, col.b);
      }
    ribbons.push({ start, N, phase });
  };
  const dot = (x, y, R, color) => {
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6,
        b = ((i + 1) * pi) / 6;
      tri(
        color,
        [x, y, 0.134],
        [x + R * Math.cos(a), y + R * Math.sin(a), 0.134],
        [x + R * Math.cos(b), y + R * Math.sin(b), 0.134],
      );
    }
  };
  const top = [0, 1.35, 0.09],
    center = [0, 0.21, 0.265],
    base = [0, -1.14, 0.08];
  for (const s of [-1, 1]) {
    if (style === 0) {
      const tip = [s * 1.38, 0.415],
        knee = [s * 0.78, -0.371];
      tri(ink, top, tip, [s * 0.94, 0.36]);
      tri(main, top, [s * 0.94, 0.36], center);
      tri(hot, [s * 0.94, 0.36], center, tip);
      tri(cream, tip, center, knee);
      tri(s < 0 ? hot : main, knee, center, base);
      tri(ink, base, [s * 0.4, -0.382], center);
      ribbon(s * 0.12, -1.04, 4.7 + s * 0.42, 0.111, s > 0 ? main : hot, s);
    } else if (style === 1) {
      const tip = [s * 2.34, 1.05, -0.39],
        notch = [s * 1.53, -0.067],
        knee = [s * 0.64, -0.275];
      tri(ink, top, tip, [s * 0.73, 0.74]);
      tri(hot, [s * 0.73, 0.74], tip, [s * 1.87, 0.378]);
      tri(main, [s * 0.73, 0.74], [s * 1.87, 0.378], center);
      tri(cream, [s * 1.87, 0.378], notch, center);
      tri(ink, notch, knee, center);
      tri(main, knee, center, base);
      tri(hot, knee, base, [s * 1.194, -1.39]);
      tri(cream, top, [s * 0.73, 0.74], center);
      dot(0.42 * s, 0.83, 0.137, ink);
      dot(0.42 * s, 0.86, 0.045, cream);
      ribbon(s * 1.182, -1.32, 3.41, 0.088, s > 0 ? hot : cream, s);
    } else {
      const g = [s * 0.84, 0.58],
        a = [s * 0.927, 0.041],
        b = [s * 0.397, -1.098];
      tri(main, top, g, center);
      tri(hot, g, a, center);
      tri(main, a, center, b);
      tri(cream, b, base, center);
      tri(hot, base, [s * 0.915, -1.81], b);
      tri(main, a, [1.4 * s, -0.652], b);
      dot(0.433 * s, 0.637, 0.16, cream);
      dot(0.429 * s, 0.663, 0.087, ink);
      ribbon(0.89 * s, -1.787, 2.286, 0.12, s > 0 ? hot : main, s);
    }
  }
  const g = new T.BufferGeometry(),
    a = new T.Float32BufferAttribute(v, 3);
  g.setAttribute('position', a);
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  function wave(time) {
    for (const { start, N, phase } of ribbons)
      for (let j = 0; j < N * 6; j++) {
        const i = start + j,
          q = (Math.floor(j / 6) + [0, 0, 1, 0, 1, 1][j % 6]) / N,
          t = q * 8 - time * 3.7 + phase;
        a.setXYZ(
          i,
          v[i * 3] + q * (Math.sin(t) * 0.426 + 0.52),
          v[i * 3 + 1] + q * (Math.cos(t) * 0.132 + 0.675),
          q * (1.78 + 0.251 * Math.cos(t)),
        );
      }
    a.needsUpdate = true;
  }
  return { mesh, wave };
}
function kites(root, ctx) {
  const g = new T.Group();
  root.add(g);
  g.name = '环岛路 · 纸鸢';
  const strings = new T.BufferGeometry(),
    line = new T.Float32BufferAttribute(new Float32Array(3 * 18 * 2 * 3), 3);
  strings.setAttribute('position', line);
  const thread = new T.LineSegments(
    strings,
    new T.LineBasicMaterial({ color: '#49435a', transparent: true, opacity: 0.48 }),
  );
  thread.frustumCulled = false;
  g.add(thread);
  const scout = quad(g);
  scout.root.name = '滨海航拍';
  const shapes = [fabric(0), fabric(1), fabric(2)];
  for (const k of shapes) g.add(k.mesh);
  const spots = [
    [976, 1074],
    [2260, 1430],
    [3065, 1680],
    [9005, -3060],
    [-111, -3750],   // 白鹭洲北侧草坪。原锚点在水湾中央，风筝线穿过雕像。
  ];
  let idx = -1,
    anchors = [];
  return (t, p, ok) => {
    const j = ok ? spots.findIndex(([x, z]) => Math.hypot(x - p.x, z - p.z) < 460 && p.y < 300) : -1;
    g.visible = j >= 0;
    if (!g.visible) return;
    if (j !== idx) {
      idx = j;
      const [x, z] = spots[j];
      g.position.set(x, 0, z);
      anchors = [-14, 5, 28].map((dx, i) => [dx, Math.max(0, ctx.ground(x + dx, z - 2 * i)) + 0.12, -2 * i]);
    }
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = anchors[i],
        { mesh, wave } = shapes[i],
        s = t * 0.54 + 2.37 * i;
      mesh.position.set(
        x + (i - 1) * 5 + 3.23 * Math.sin(s),
        y + [20, 29, 24][i] + 1.3 * Math.sin(0.55 * s),
        z + 18 + i * 4 + 1.6 * Math.cos(s),
      );
      mesh.rotation.set(-0.66 + 0.104 * Math.cos(s), 0.28 * Math.sin(s * 0.59), 0.21 * Math.sin(s * 1.435));
      wave(t + i);
      for (let k = 0; k < 36; k++) {
        const a = Math.floor((k + 1) / 2) / 18;
        line.setXYZ(
          i * 36 + k,
          T.MathUtils.lerp(x, mesh.position.x, a),
          T.MathUtils.lerp(y, mesh.position.y, a) - 2.8 * a * (1 - a),
          T.MathUtils.lerp(z, mesh.position.z, a),
        );
      }
    }
    scout.root.visible = !ctx.photo?.drone?.active;
    if (scout.root.visible) {
      const a = t * 0.18;
      scout.root.position.set(17 * Math.cos(a), 9 + 1.32 * Math.sin(t * 0.45), 9 + 10 * Math.sin(a));
      scout.root.rotation.set(-0.091, -a + pi, 0.085);
      scout.spin(t);
    }
    line.needsUpdate = true;
  };
}

// 收翅滑翔、下拍和翼尖滞后分别计算。每群共用一份动态顶点缓冲。
function flock(root, ctx, phase) {
  const geo = new T.BufferGeometry(),
    buf = new T.Float32BufferAttribute(new Float32Array(9 * 20 * 8), 3),
    colors = new T.Float32BufferAttribute(new Float32Array(buf.array.length), 3);
  geo.setAttribute('position', buf);
  geo.setAttribute('color', colors);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.name = '鹭岛 · 鸥群';
  mesh.frustumCulled = false;
  root.add(mesh);
  let base = null,
    age = 0;
  const white = new T.Color('#fffaf1'),
    wing = new T.Color('#b8cbd3'),
    tip = new T.Color('#263a4c'),
    beak = new T.Color('#ffa32c');
  return (t, p, day) => {
    mesh.visible = false;
    if (!day || p.y > 420) return;
    if (!base || Math.hypot(base.x - p.x, base.z - p.z) > 380 || t - age > 41) {
      age = t;
      const a = 0.39 * phase + age * 0.13;
      base = {
        x: p.x + Math.sin(a) * 48,
        z: p.z + Math.cos(a) * 48,
        y: Math.max(0, p.y, ctx.ground(p.x, p.z)) + 19 + phase * 6,
      };
    }
    const a = (t - age) * 0.108 + phase,
      x = base.x + Math.cos(a) * 68,
      z = base.z + Math.sin(a) * 68;
    mesh.position.set(x, Math.max(base.y, ctx.ground(x, z) + 20), z);
    mesh.rotation.y = -a;
    if (ctx.camBlocked?.(x, z, mesh.position.y)) return;
    mesh.visible = true;
    let k = 0;
    for (let i = 0; i < 8; i++) {
      const s = i % 2 === 0 ? 1 : -1,
        dx = s * (i * 1.84 + Math.sin(i + t * 0.8)),
        dy = Math.sin(t * 0.93 + i * 7) * 0.84 + 0.48 * i,
        dz = -i * 1.57 + Math.sin(t + i) * 1.66;
      const tri = (col, ...a) => {
        for (const [x, y, z] of a) {
          buf.setXYZ(k, x + dx, y + dy, z + dz);
          colors.setXYZ(k++, col.r, col.g, col.b);
        }
      };
      const nose = [0, 0.043, 0.319],
        breast = [0, -0.116, 0.061],
        tail = [0, 0.044, -0.41],
        f = t * 8.5 + i * 5,
        u = T.MathUtils.smoothstep(Math.cos(t * 1.42 + i), -0.32, 0.44);
      tri(beak, nose, [0, 0.02, 0.455], [0, -0.022, 0.251]);
      for (const sign of [-1, 1]) {
        const h = [0.106 * sign, 0.038, -0.054],
          el = [0.52 * sign, 0.112 + 0.223 * Math.sin(f) * u, 0.132],
          w = [0.502 * sign, el[1], -0.084],
          end = [sign * (0.946 - 0.092 * u), 0.034 + 0.492 * Math.sin(f - 0.7) * u, -0.191];
        tri(white, nose, h, breast);
        tri(wing, tail, breast, h);
        tri(white, h, tail, [0.175 * sign, 0.066, -0.512]);
        tri(white, h, nose, el);
        tri(white, h, el, w);
        tri(wing, h, w, [0.198 * sign, 0.022, -0.172]);
        const edge = [0.744 * sign, 0.45 * el[1] + 0.55 * end[1], 0.024];
        tri(wing, el, edge, w);
        tri(tip, w, edge, end);
      }
    }
    geo.setDrawRange(0, k);
    buf.needsUpdate = true;
    if (!geo.userData.painted) {
      colors.needsUpdate = true;
      geo.userData.painted = true;
    }
  };
}
export function dayLife(ctx, root) {
  const k = kites(root, ctx),
    a = flock(root, ctx, 0),
    b = flock(root, ctx, 2.89);
  let check = 0,
    clear = true,
    next = 0,
    active = null;
  return (time, day) => {
    const p = ctx.camera.position;
    if (time >= check) {
      check = time + 0.5;
      clear = !/storm|seafog|drizzle|rain|thunder/.test(ctx.weather?.get?.().kind || '') && !ctx.indoor?.state?.().on;
    }
    const ok = day && clear && !(ctx.weather?.rain > 0.12);
    if (ok === active && time < next) return;
    next = time + 1 / 30;
    active = ok;
    k(time, p, ok);
    a(time, p, ok);
    b(time, p, ok);
  };
}

// 高空航迹用渐隐条带，不发射逐帧粒子。
export function addWake(plane) {
  const points = [],
    colors = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 14; i++)
      for (const k of [0, 1, 2, 1, 3, 2]) {
        const age = (i + (k >> 1)) / 14;
        points.push(
          side * (7.2 + age * 1.1) + ((k % 2) - 0.5) * (1.42 + age * 8),
          -2.06 + age * 1.62,
          -7 - age * 181,
        );
        colors.push(1, 1, 1, 0.46 * Math.sin(Math.PI * Math.pow(age, 0.57)) * (1 - age));
      }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  const me = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false }),
  );
  me.name = '高空航迹';
  plane.add(me);
}
