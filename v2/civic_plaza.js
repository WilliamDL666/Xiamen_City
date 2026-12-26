import { finishKit } from './finish_kit.js?v=1012';
// 馆牌、格栅及廊内的公共艺术。与原场馆同一局部坐标，步行碰撞也使用这里的实体占地。
export function plaza(ctx, root, solid, pos, panels) {
  const { box: b, face, beam, ring, disk, plant, sign, finish } = finishKit(ctx.THREE, root, '四馆步行轴');
  const ivory = '#fff7e6',
    steel = '#8e9d9e',
    blue = '#1b445b',
    oak = '#ab7047',
    gold = '#c8965e',
    lamp = '#ffe8b4',
    glow = 'lit',
    met = 'metal',
    pi = Math.PI;
  const colors = ['#046d87', '#864638', '#a26231', '#206456'],
    eng = ['SCIENCE & TECHNOLOGY', 'XIAMEN MUSEUM', 'CULTURAL CENTRE', 'XIAMEN LIBRARY'],
    events = ['星海探索', '海上丝路', '南音雅集', '书香鹭岛'];
  function palm(x, z) {
    beam('#987050', [x, 0.78, z], [x, 6.87, z], 0.225, 'stone', 9);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        h = (j % 3) * 0.6;
      const p = (t, b) => [
        x + 3.64 * Math.cos(a) * t - Math.sin(a) * b,
        6.82 + 4.77 * t - 5.76 * t * t + h * t - 0.88 * Math.abs(b),
        z + 3.64 * Math.sin(a) * t + Math.cos(a) * b,
      ];
      for (let k = 0; k < 7; k++) {
        const f = k / 7;
        const w = 0.45 * Math.sin(f * pi);
        face(
          j % 2 ? '#408456' : '#6b904e',
          p(f, -w),
          p(f, w),
          p(f + 1 / 7, 0.43 * Math.sin((f + 1 / 7) * pi)),
          p(f + 1 / 7, -0.43 * Math.sin((f + 1 / 7) * pi)),
        );
      }
    }
  }
  // 双侧廊道采光条、格构梁和悬挂的环灯。索膜保持原有曲面和柱位。
  for (let u = -150; u <= 150; u += 10) {
    const p = (j, k) => {
      let pt = pos(u, j / 4);
      pt[1] -= k;
      return pt;
    };
    for (let j = -4; j < 4; j++) {
      beam(steel, p(j, 0.96), p(j + 1, 0.96), 0.071);
      beam(ivory, p(j, j % 2 ? 0.96 : 0.11), p(j + 1, j % 2 ? 0.11 : 0.96), 0.073);
      if (u % 20 === 0) beam(lamp, p(j, 1.06), p(j + 1, 1.06), 0.048, glow);
    }
    if (Math.abs(u) < 90 && u % 20 === 0) {
      const y = 10.48 + Math.cos(u * 0.08) * 0.71;
      for (let d of [-1, 1]) beam(steel, [u, y, d * 1.78], p(d, 0.91), 0.022);
      ring(gold, u, y, 0, 1.8, 1.8, 0, 0.23, met);
      ring(lamp, u, y - 0.021, 0, 1.85, 1.85, -0.35, 0, glow);
    }
  }
  // 西侧与东广场对应的入口铺装，预留中间 10 米宽通路。
  b('#c9c4bb', -137, 0.014, 0, 76, 0.093, 57);
  for (let j = -7; j <= 7; j++) b('#999e9e', -137, 0.064, j * 4, 76, 0.006, 0.056);
  for (let i = -174; i < -100; i += 4) b('#999e9e', i, 0.064, 0, 0.055, 0.006, 56);
  for (let d of [-1, 1]) {
    for (let q of [-1, 1]) b('#85684b', 0, 0.089, d * 5.99 + 0.35 * q, 344, 0.015, 0.087, 0, met);
    for (let x of [-151, -127, -109]) {
      let z = d * 14;
      b('#e6dfcf', x, 0.45, z, 9.56, 0.72, 3.25);
      b('#544838', x, 0.836, z, 9.24, 0.066, 3.03);
      for (let j = 0; j < 8; j++) plant(x - 4 + j * 1.13, 0.88, z, 1.2, 1.14);
      for (let j of [-1, 1]) palm(x + 2.76 * j, z);
      for (let j = 0; j < 5; j++) b(oak, x, 0.56, z - d * (1.68 + j * 0.127), 6.98, 0.1, 0.113);
      for (let j of [-1, 1]) b(blue, x + 2.72 * j, 0.32, z - d * 1.88, 0.23, 0.53, 0.74);
      solid(x, z - d * 0.28, 9.62, 3.96);
    }
    for (let x = -164; x <= 164; x += 4) {
      let flag = (x / 4) % 3 === 0;
      b(flag ? gold : '#5c7071', x, 0.091, 4.66 * d, 0.48, 0.012, 0.48, pi / 4);
      b(ivory, x, 0.101, 4.66 * d, 0.24, 0.011, 0.24, pi / 4);
    }
  }
  for (let [n, [s, t, title]] of panels.entries()) {
    let col = colors[n],
      a = t === 1 ? pi : 0,
      u = 58 * s;
    // 四馆用不同的釉面砖、活动海报和双语眉牌。压住原来的空白侧墙。
    for (let x of [14 * s, 90 * s]) {
      for (let i = -11; i <= 11; i++) {
        b(i % 4 ? steel : ivory, x + i * 0.53, 10.62, 10.987 * t, 0.134, 16.28, 0.284, 0, met);
      }
      b(col, x, 9.58, 10.74 * t, 7.26, 11.56, 0.36);
      sign('0' + (n + 1), eng[n], x, 13.11, 10.52 * t, 6.48, 2.35, a, col, ivory);
      sign(events[n], title, x, 6.28, 10.52 * t, 6.48, 2.12, a, col, ivory);
      for (let j = -5; j <= 5; j++) {
        let y = 9.48 + Math.sin(j * 0.64 + n) * 0.84;
        b(j % 2 ? gold : ivory, x + j * 0.47, y, 10.48 * t, 0.29, 1.39, 0.127, 0, met);
      }
    }
    for (let i = -8; i <= 8; i++) b(steel, u, 8.17 + 0.19 * (i + 8), 11.87 * t, 34, 0.078, 0.67, 0, met);
    b(col, u, 3.73, 7.45 * t, 33.81, 0.57, 0.25, 0, met);
    for (let j = -6; j <= 6; j++) {
      b(lamp, u + 2.53 * j, 3.956, 9.61 * t, 0.128, 0.05, 3.7, 0, glow);
      if (Math.abs(j) === 6) beam(ivory, [u + j * 2.59, 4.22, 7.79 * t], [u + j * 2.59, 8.05, 12 * t], 0.075);
    }
    sign(eng[n], '', u, 3.72, 7.303 * t, 6.47, 0.53, a, col, ivory);
    // 沿中庭轴的休憩岛与原创展陈灯箱。
    for (let x of [27 * s, 80 * s]) {
      let z = t * 8.17;
      b('#384f59', x, 0.29, z, 7.1, 0.4, 1.94);
      b(ivory, x, 0.53, z, 7.46, 0.26, 2.11);
      for (let j = 0; j < 4; j++) b(oak, x, 0.683, z - t * (0.56 + j * 0.15), 7.5, 0.05, 0.133);
      for (let j = -4; j <= 4; j++) plant(x + j * 0.73, 0.66, z + t * 0.28, 0.7, 0.9);
      plant(x, 0.64, z + t * 0.25, 1.84, 4.87, true);
      solid(x, z, 7.55, 2.25);
    }
    let xx = 35 * s,
      zz = 7.78 * t;
    b(blue, xx, 1.72, zz, 0.72, 3.32, 2.71);
    solid(xx, zz, 0.76, 2.82);
    for (let d of [-1, 1]) {
      let f = xx + 0.383 * d;
      sign(title, eng[n], f, 2.52, zz, 2.61, 0.79, (d * pi) / 2, col, ivory);
      sign(events[n], '主题展陈', f, 0.95, zz, 2.61, 0.76, (d * pi) / 2, col, ivory);
      for (let i = -3; i <= 3; i++)
        b(i % 2 ? gold : ivory, f, 1.68, zz + i * 0.306, 0.035, 0.39 + 0.24 * Math.cos(i + n), 0.114);
    }
  }
  // 交叉口两侧的折板雕塑置于凹处，不占四向通道。
  for (let d of [-1, 1]) {
    const x = 9.72 * d,
      z = 8.15 * d;
    disk('#48575a', x, 0.09, z, 2.14, 0.31, met);
    disk(ivory, x, 0.4, z, 1.99, 0.29);
    solid(x, z, 4.21, 4.21);
    for (let i = 0; i < 12; i++) {
      let a = (i * pi) / 6;
      const p = (t, q) => [
        x + Math.cos(a + t * 2 + q * 0.117) * (1.44 + 0.72 * Math.sin(6 * t)),
        0.69 + t * (4.72 + Math.sin(a * 2) * 1.47),
        z + Math.sin(a + t * 2 + q * 0.117) * (1.44 + 0.72 * Math.sin(6 * t)),
      ];
      for (let j = 0; j < 8; j++)
        face(i % 2 ? '#b95e39' : gold, p(j / 8, -1), p(j / 8, 1), p((j + 1) / 8, 1), p((j + 1) / 8, -1), met);
    }
  }
  const stat = finish();
  stat.group.userData.close = true;
  return stat;
}
