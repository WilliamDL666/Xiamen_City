import { civicMesh } from './civic_mesh.js?v=1012';

// 看台、马拉松门和膜棚共用原碰撞面的极坐标截面。球场和跑道的位置不变。
export function stadiumDetail(ctx, out, base, depth, rise) {
  const T = ctx.THREE,
    {
      C: [x, z],
      u: [ux, uz],
      bowl,
      arena,
    } = out;
  const { root, box, rod, quad, label, done } = civicMesh(ctx, 'tyzx_detail', x, base, z);
  const point = (s, r, h) => [(s.ca * ux - s.cb * uz) * r, h, (s.ca * uz + s.cb * ux) * r];
  const N = bowl.length,
    white = '#f3f2e9',
    navy = '#154059',
    rail = '#a5b9bd';
  const places = [],
    palette = ['#218596', '#287e97', '#4ca4a7', '#347d95'];
  for (let i = 0; i < N; i++) {
    const a = bowl[i],
      b = bowl[(i + 1) % N];
    if (a.gate || b.gate) continue;
    const p = (s, off, h) => point(s, s.rout + off, h);
    const panel = (off, m, n, c, k) => quad(p(a, off, m), p(b, off, m), p(b, off, n), p(a, off, n), c, k);
    const low = Math.min(a.H, b.H);
    // 入口上方连续窗带、腰线与竖向遮阳板
    if (low > 4) {
      panel(0.11, 0.3, 3.46, '#385667', 'glass');
      panel(0.13, 3.46, 3.8, navy);
      if (i % 3) panel(0.15, 2.56, 3.28, white, 'pane');
      rod(p(a, 0.18, 0.05), p(a, 0.18, 3.82), 0.11, white);
      if (low > 10) {
        panel(0.13, 5.3, 7.55, '#3c606f', 'glass');
        panel(0.18, 7.56, 7.79, white);
        panel(0.22, 5.2, 5.34, '#ffdfa4', 'lit');
        rod(p(a, 0.24, 5.2), p(a, 0.24, low), 0.085, white);
      }
    }
    // 主通道留空。分区塑料椅用一组实例，近看才显示。
    if (i % 12 !== 0)
      for (let j = 0; j < Math.min(a.n, b.n); j++) {
        const h = (j + 1) * rise + 0.065,
          pa = point(a, a.rin + (j + 0.52) * depth, h),
          pb = point(b, b.rin + (j + 0.52) * depth, h);
        const n = Math.max(1, Math.floor(((a.rin + (j + 0.5) * depth) * 2 * Math.PI) / N / 0.54));
        for (let l = 0; l < n; l++) {
          const t = (l + 0.5) / n,
            u = pa[0] + (pb[0] - pa[0]) * t,
            v = pa[2] + (pb[2] - pa[2]) * t;
          places.push([
            u,
            h,
            v,
            Math.atan2(-u, -v),
            j === 9 || j === 10 ? '#e2ebde' : palette[(Math.floor(i / 12) + Math.floor(j / 7)) % 4],
          ]);
        }
      }
    if (i % 12 === 0) {
      const end = a.rin + (Math.min(a.n, b.n) - 0.4) * depth;
      rod(point(a, a.rin + 0.4, 0.98), point(a, end, a.H + 0.75), 0.045, rail);
      for (let j = 0; j < a.n; j += 4)
        rod(
          point(a, a.rin + (j + 0.6) * depth, (j + 1) * rise),
          point(a, a.rin + (j + 0.6) * depth, (j + 1) * rise + 0.84),
          0.042,
          rail,
        );
    }
    if (Math.abs(a.cb) > 0.73) {
      const tip = p(a, -22, a.H + 5.5);
      rod(tip, p(b, -22, b.H + 5.5), 0.125, white);
      if (i % 4 === 0) {
        const mast = p(a, 0.2, a.H + 12.97),
          foot = p(a, -0.23, a.H + 2);
        rod(mast, tip, 0.078, rail);
        rod(foot, tip, 0.145, white);
        for (const j of [-2, 2]) {
          const q = bowl[(i + j + N) % N];
          rod(mast, p(q, -6, q.H + 4.2), 0.062, rail);
        }
        rod(p(a, -21.9, a.H + 4.97), p(b, -21.9, b.H + 4.97), 0.12, '#fff0c0', 'lit');
      }
    }
  }
  // 前缘加弧度的坐垫和向后倾斜的椅背。每张椅子六个三角面。
  const positions = [],
    profile = [
      [0.23, 0],
      [0.15, 0.047],
      [-0.16, 0.06],
      [-0.22, 0.416],
    ];
  for (let i = 0; i < 3; i++)
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const [v, y] = profile[i + t];
      positions.push(s * (i + t === 3 ? 0.193 : 0.227), y, v);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  const seats = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.56 }),
    places.length,
  );
  seats.name = 'tyzx_seats';
  seats.userData.close = true;
  const matrix = new T.Matrix4(),
    color = new T.Color();
  places.forEach(([u, y, v, ang, c], i) => {
    seats.setMatrixAt(i, matrix.makeRotationY(ang).setPosition(u, y, v));
    seats.setColorAt(i, color.set(c));
  });
  root.add(seats);
  out.seats = seats;
  for (const sign of [-1, 1]) {
    const s = bowl[sign === 1 ? 0 : N / 2],
      ang = Math.atan2(ux * sign, uz * sign);
    const element = (u, r, h, w, H, d, c, k) => {
      const [a, , b] = point(s, r, h);
      box(a + u * Math.cos(ang), h, b - u * Math.sin(ang), w, H, d, c, ang, k);
    };
    const put = (t, r, h, w, H, back = false) => {
      const [a, , b] = point(s, r, h);
      label(t, a, h, b, w, H, ang + (back ? Math.PI : 0));
    };
    for (const u of [-7.6, 7.6]) {
      element(u, 102.5, 4.5, 1.38, 9, 2.1, white);
      element(u, 103.65, 4.5, 0.6, 8.5, 0.22, navy);
      element(u, 103.79, 4.5, 0.1, 8, 0.06, '#ffe0af', 'lit');
      element(u, 100, 11, 0.52, 7, 0.5, navy);
    }
    element(0, 103, 7.16, 19.8, 2.64, 1.8, navy);
    element(0, 104.2, 5.73, 21, 0.25, 4, white);
    element(0, 106.24, 5.7, 20.9, 0.1, 0.08, '#ffdd98', 'lit');
    put('厦 门 市 体 育 中 心', 103.94, 7.16, 17.4, 2.25);
    element(0, 100, 14, 18, 7, 0.72, '#20313f');
    // 计分屏背面朝入口，包银色铝板、散热格栅与发光门区号。
    element(0, 100.4, 14, 18.05, 7.06, 0.15, '#d1dcda');
    for (const v of [-1, 1])
      for (let j = 0; j < 13; j++) element(v * 6.8, 100.53, 11.4 + j * 0.43, 3.54, 0.135, 0.16, '#6a858d');
    element(0, 100.54, 14, 9.62, 6.24, 0.18, navy);
    put(sign === 1 ? '南  门' : '北  门', 100.68, 14.75, 8.3, 2.8);
    put('XIAMEN   ·   STADIUM', 100.69, 12.57, 8.63, 1.27);
    for (const v of [-1, 1]) element(0, 100.67, 14 + v * 2.86, 9.47, 0.079, 0.03, '#9fe5ef', 'lit');
    element(0, 114, 0.039, 11, 0.025, 20, '#c3bcb2');
    for (const v of [-1, 1]) element(v * 4.8, 114, 0.055, 0.2, 0.01, 20, white);
    put('厦 门 体 育 场     /     ' + (sign === 1 ? '南' : '北') + ' 区', 99.58, 15.74, 17.22, 2.5, true);
    put('田径     ·     足球     ·     全民健身', 99.58, 12.63, 17.2, 2.33, true);
  }
  const ang = Math.atan2(arena.tx, arena.tz);
  for (let u = -42; u <= 42; u += 3) {
    const [a, b] = arena.P(u, 30.42);
    box(a - x, 9, b - z, 0.17, 8, 0.45, white, ang);
  }
  const [ax, az] = arena.P(0, 30.82);
  label('厦 门 市 体 育 中 心    ·    综 合 健 身 馆', ax - x, 7.2, az - z, 24, 2.65, ang);
  return done(225, 670);
}
