import { finishKit } from './finish_kit.js?v=877';
export const renew = !new URLSearchParams(location.search).has('oldspace');
export const court = { x0: -4.6, x1: 4.6, z0: 2, z1: 14.5 };
export function mallSpace(T, parent, base, type, L, DEC) {
  if (!renew) return null;
  const {
    box: B,
    beam,
    face,
    plant,
    ring: R,
    disk: D,
    sign,
    finish,
  } = finishKit(T, parent, 'gallery_' + type, base);
  const pi = Math.PI,
    tau = pi * 2,
    brass = '#b78e56',
    ivory = '#fff7e8',
    amber = '#ffe6ac',
    teal = '#185164',
    ink = '#313942',
    wood = '#a56840',
    m = 'metal',
    g = 'lit',
    s = Math.sin,
    c = Math.cos;
  function rail(x, z, y, w, ry) {
    const b = (col, dy, h, d, k) => B(col, x, y + dy, z, w, h, d, ry, k);
    b('#95cedc', 0.57, 0.96, 0.035, 'glass');
    b(brass, 1.1, 0.075, 0.074, m);
    b(ink, 0.054, 0.108, 0.11);
    b(teal, -0.26, 0.43, 0.14);
    b(amber, -0.37, 0.045, 0.16, g);
    for (let j = -w / 2; j < w / 2; j += w / Math.ceil(w / 1.48))
      B(brass, x + c(ry) * j, y + 0.55, z - s(ry) * j, 0.043, 1.1, 0.055, ry, m);
  }
  function corona(x, y, z, r, col) {
    R(col, x, y, z, r, r, 0, 0.15, m);
    R(amber, x, y - 0.01, z, r, r, -0.14, 0, g);
    R(brass, x, y, z, r - 0.14, r - 0.14, 0, 0.15, m);
  }
  function pot(x, y, z, r) {
    D(ink, x, y, z, r, 0.18);
    D(ivory, x, y + 0.18, z, r, 0.34, m);
    D(brass, x, y + 0.52, z, r + 0.02, 0.05, m);
    D('#303629', x, y + 0.57, z, r - 0.07, 0.02);
    for (let i = 0; i < 13; i++) {
      let a = i * 2.4;
      plant(x + c(a) * r * 0.71, y + 0.58, z + s(a) * r * 0.71, r * 0.32, 0.32 + (0.37 * (i % 3)) / 2);
    }
  }
  function board(x, y, z, w, a, label, small, bg) {
    B(ink, x, y - 0.79, z, w + 0.08, 0.83, 0.12, a);
    for (let d of [-1, 1]) {
      B(ink, x + c(a) * d * w * 0.39, y - 0.21, z - s(a) * d * w * 0.39, 0.037, 0.43, 0.035, a);
      sign(label, small, x + s(a) * 0.066 * d, y - 0.79, z + c(a) * 0.066 * d, w, 0.78, a + (d < 0 ? pi : 0), bg);
    }
  }
  if (type === 'sm1') {
    const tints = [teal, '#16588c', '#934533', '#4d8066'];
    for (let [k, y] of L.entries()) {
      const top = k === 3 ? 15.1 : L[k + 1] - 0.55,
        col = tints[k];
      // 扶梯侧留出完整的斜井和回转区，另一侧连续包木吊顶。
      for (let x = -84; x <= 84; x += 6) {
        const near = x >= 12 && x <= 36;
        const z = near ? -8.18 : -10,
          d = near ? 3.6 : 7.6;
        B('#bba489', x, top - 0.052, z, 0.34, 0.096, d);
        B(amber, x, top - 0.11, z, 0.129, 0.025, d, 0, g);
        if (!near)
          for (let i = -2; i <= 2; i++)
            B(i === 0 ? col : wood, x + 3, top - 0.06, -10 + i * 0.19, 5.71, 0.128, 0.114);
        if (x % 36 === 0 && !near)
          board(
            x + 1,
            top,
            -9.8,
            3.28,
            pi / 2,
            ['B1    旺街 · 超市', 'L1    城市广场', 'L2    连廊 · 二期', 'L3    家居 · 亲子'][k],
            ['MARKET   /   SM', 'SM   CITY   XIAMEN', 'SM   LIFESTYLE', 'FAMILY   /   HOME'][k],
            col,
          );
        if (!near && Math.abs(x) > 5)
          for (let d of [-1, 1]) {
            B(col, x, y + 0.017, -10 + d * 3.26, 5.94, 0.008, 0.138);
            B(brass, x, y + 0.016, -10 + d * 3.04, 5.94, 0.01, 0.04, 0, m);
          }
      }
      for (let d of [-1, 1]) {
        for (let i = 0; i < 5; i++)
          B(i === 0 ? col : wood, d * (4.99 + i * 0.154), top - 0.087, 9.2, 0.11, 0.174, 29.8);
        for (let z of [-3, 1, 5, 9, 13, 17, 21]) B(amber, d * 6.84, top - 0.058, z, 0.24, 0.085, 2.84, 0, g);
        if (k > 1) {
          rail(d * 4.6, 8.25, y, 12.5, pi / 2);
          rail(0, 8.25 + d * 6.25, y, 9.2, 0);
        }
      }
      if (k > 0)
        board(
          0,
          top,
          18.2,
          4.4,
          0,
          ['', 'SM 城市广场    01', '时尚服饰    02', '亲子生活    03'][k],
          'XIAMEN    /    SM CITY',
          col,
        );
    }
    const x = 0,
      y = L[1],
      z = 8.25;
    B('#d7eeff', 0, 15.04, z, 9.18, 0.06, 12.48, 0, g);
    for (let i = -3; i <= 3; i++)
      for (let a of [0, 1])
        B(ivory, a ? 0 : i * 1.43, 14.94, z + (a ? i * 1.81 : 0), a ? 9.2 : 0.11, 0.18, a ? 0.11 : 12.5);
    for (let i = 0; i < 4; i++) corona(0, 11 - i * 1.53, z, 3.6 - i * 0.65, i % 2 ? brass : teal);
    for (let i = 0; i < 32; i++) {
      const a = (tau * i) / 32,
        r = 2.3 + 1.22 * c((i * pi) / 2),
        h = 5.23 + s(a * 3) * 1.25;
      const u = c(a) * r,
        v = z + s(a) * r;
      beam(brass, [u, 15, v], [u, h, v], 0.012);
      R(i % 2 ? amber : '#c2f1ff', u, h, v, 0.087, 0.087, 0, 0.8, g, 7);
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let r = [3.3, 2.65, 2, 1.35][i] + 0.3,
          a = (pi * j) / 2;
        beam(brass, [r * c(a), 14.96, z + r * s(a)], [r * c(a), 11 - i * 1.53, z + r * s(a)], 0.018);
      }
    R('#2c5064', x, y + 0.021, z, 4, 4, 0.3, 0);
    R(brass, x, y + 0.023, z, 3.72, 3.72, 0.078, 0, m);
    D(ink, x, y, z, 2.97, 0.31);
    D(wood, x, y + 0.31, z, 3.07, 0.11);
    pot(x, y + 0.42, z, 2.42);
    plant(x, y + 0.95, z, 1.89, 3.16, true);
    DEC.push({ x, z, k: 1, r: 3.35 });
  } else if (type === 'sm2') {
    const gems = ['#1f6687', '#a04448', '#ab772d'],
      names = ['蓝宝石', '红宝石', '黄宝石'];
    for (let k = 0; k < 4; k++) {
      const y = L[k],
        top = k < 3 ? L[k + 1] - 0.55 : 20.3;
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3 + pi / 6,
          tint = gems[j];
        for (let i = 0; i < 4; i++)
          R(
            i === 2 ? brass : tint,
            0,
            top - 0.075,
            0,
            11.5 + i * 0.38,
            11.5 + i * 0.38,
            0.245,
            0,
            m,
            30,
            a - pi / 3,
            (pi * 2) / 3 - 0.015,
          );
        R(tint, 0, top - 0.15, 0, 10.866, 10.866, 0, 0.494, m, 28, a - pi / 3, (pi * 2) / 3 - 0.008);
        R(amber, 0, top - 0.155, 0, 10.83, 10.83, 0, 0.064, g, 28, a - pi / 3, (pi * 2) / 3 - 0.008);
        if (k < 3) {
          let x = c(a) * 10.54,
            z = s(a) * 10.54,
            r = -a - pi / 2;
          B(brass, x, top + 0.266, z, 4.23, 1.05, 0.2, r, m);
          sign(
            names[j] + '    L' + (k + 2),
            ['SAPPHIRE', 'RUBY', 'TOPAZ'][j] + '    /    SM',
            x - c(a) * 0.108,
            top + 0.266,
            z - s(a) * 0.108,
            4.1,
            0.95,
            r,
            tint,
          );
        }
        for (let t = -4; t < 5; t++) {
          const b = a + t * 0.224;
          B(brass, c(b) * 14.2, top - 0.071, s(b) * 14.2, 0.121, 0.136, 2.6, -b + pi / 2, m);
        }
      }
      R(amber, 0, top - 0.086, 0, 12.93, 12.93, 0.14, 0, g, 72);
      R(brass, 0, y + 0.018, 0, 11.48, 11.48, 0.088, 0, m, 84);
      R('#6d6865', 0, y + 0.017, 0, 11.76, 11.76, 0.36, 0, m, 84);
    }
    for (let j = 0; j < 36; j++)
      R(j % 2 ? '#cfbdaf' : '#b4b5b6', 0, 0.065, 0, 8.65, 8.65, 1.98, 0, m, 5, (j * tau) / 36, 0.165);
    for (let [x, z] of [
      [-4.2, 2.2],
      [4, -2.6],
    ]) {
      R(ink, x, 0.059, z, 3.028, 3.028, 0, 0.09, m);
      R(amber, x, 0.149, z, 3.04, 3.04, 0, 0.036, g);
    }
    // 六面环屏及悬挑切面玻璃，保留地面车展的视线。
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3 + pi / 2,
        ry = pi / 2 - a;
      B(gems[i % 3], 2.52 * c(a), 6.42, 2.52 * s(a), 2.98, 1.39, 0.145, ry, m);
      sign(
        i % 2 ? 'SM 新生活广场' : '城市之心',
        'XIAMEN   /   LIFESTYLE',
        2.6 * c(a),
        6.42,
        2.6 * s(a),
        2.8,
        1.12,
        ry,
        gems[i % 3],
      );
      beam(brass, [2.52 * c(a), 6.89, 2.52 * s(a)], [2.52 * c(a), 20.24, 2.52 * s(a)], 0.025);
    }
    for (let y of [5.66, 7.08]) R(amber, 0, y, 0, 3, 3, 0, 0.1, g, 6);
    for (let j = 0; j < 88; j++) {
      const a = j * 2.4,
        r = 3.58 + (j % 9) * 0.59,
        x = c(a) * r,
        z = s(a) * r,
        y = 8.45 + (5.85 * (j % 13)) / 13 + 2.55 * s(a * 2),
        w = 0.18 + (j % 4) * 0.061;
      beam(brass, [x, 20.27, z], [x, y, z], 0.009);
      R(gems[j % 3], x, y, z, w, w, -w, 0.33, m, 5);
      R(j % 4 ? amber : ivory, x, y, z, w, w, -w, -0.54, g, 5);
    }
    for (let i = 0; i < 4; i++) corona(0, 19 - i * 2.46, 0, 8 - i * 1.4, brass);
  } else {
    // 岛式铺位仅有展示窗，外圈可进店的门口保持净宽。
    for (const [j, [u, v, a, title, sub, col]] of [
      [-15, -27, 0, 'LUCE', '珠 宝 工 坊', '#162e32'],
      [-19, 16, pi, 'SOIE', '丝 绸 工 艺', '#6d453c'],
      [-48, -9, pi / 2, 'ATELIER', '皮 具 艺 术', '#352f2a'],
      [15, -5, -pi / 2, 'LUMIÈRE', '香 氛 美 学', '#674f40'],
      [25, 10, 0, 'VOYAGE', '旅 行 精 品', '#293849'],
    ].entries()) {
      for (let k = 0; k < 2; k++) {
        let h = L[k];
        const b = (color, t, q, e, w, H, d, kind) =>
          B(color, u + c(a) * t + s(a) * e, h + q, v - s(a) * t + c(a) * e, w, H, d, a, kind);
        b(col, 0, 4.5, 0.15, 15.6, 1.63, 0.16, m);
        b(amber, 0, 3.7, 0.246, 15.62, 0.056, 0.045, g);
        for (let i = -3; i <= 3; i++) {
          for (let t of [-0.19, 0.19]) b(brass, i * 2.52 + t, 2.64, 0.195, 0.118, 5.26, 0.13, m);
          b(col, i * 2.52, 2.64, 0.164, 0.29, 5.26, 0.114);
          if (i !== 3 && i !== -1 && i !== 0) {
            for (let f = -2; f <= 2; f++)
              b(f % 2 ? brass : '#8c7454', i * 2.52 + 1.26 + f * 0.445, 4.51, 0.26, 0.205, 1.44, 0.096, m);
          }
        }
        b(col, 0, 0.18, 0.133, 15.56, 0.32, 0.14, m);
        sign(title, sub, u + 0.27 * s(a), h + 4.51, v + 0.27 * c(a), 4.31, 1.32, a, col, ivory);
      }
    }
    // 万象城双中庭以渐变的海浪曲面与镂空白鹭群串联，主中庭地面保留原有环形通行半径。
    const x = -15,
      z = -4,
      y = 0.7;
    for (const [u, v, w, d] of [
      [x, z, 17, 10.5],
      [22, 30, 7.5, 6.5],
    ]) {
      for (let h of [6.5, 12.3, 18.1, 23.9]) {
        for (let i = 0; i < 96; i++) {
          const a = (tau * i) / 96,
            b = a + tau / 96;
          const pt = (t, bottom) => [
            u + (w - 0.415) * c(t),
            h - (bottom ? 0.84 + 0.21 * s(3 * t + h) : 0.12),
            v + (d - 0.415) * s(t),
          ];
          face(i % 5 === 0 ? '#ac8754' : '#d2b47d', pt(a, 0), pt(b, 0), pt(b, 1), pt(a, 1), m);
          beam(amber, pt(a, 1), pt(b, 1), 0.044, g, 4);
        }
        for (let i = 0; i < 2; i++) {
          let t = i * pi;
          B('#50443a', u, h - 0.42, v + (d - 0.59) * c(t), 4.22, 1.14, 0.18, pi + t, m);
          sign(
            'MIXC    ' + (1 + Math.round((h - 0.7) / 5.8)) + 'F',
            'XIAMEN    /    万 象 城',
            u,
            h - 0.42,
            v + (d - 0.69) * c(t),
            4.12,
            1.045,
            pi + t,
            '#332d2b',
          );
        }
      }
      for (let i = 0; i < 55; i++) {
        const t = (i * tau) / 55;
        R(i % 3 ? '#c8b596' : '#635b57', u, y + 0.019, v, w * 0.62, d * 0.64, 0.34, 0, m, 3, t, 0.105);
      }
    }
    D(ink, x, y, z, 5.19, 0.16, m, 72);
    D('#d9ba82', x, y + 0.16, z, 5.04, 0.27, m, 72);
    D('#326876', x, y + 0.43, z, 4.88, 0.035, m, 72);
    for (let i = 0; i < 11; i++)
      R(i % 2 ? amber : '#99cbd1', x, y + 0.47, z, 2.36 + i * 0.224, 2.36 + i * 0.224, 0.026, 0, g, 58);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      R(wood, x, y + 0.49, z, 4.67, 4.67, 0.65, 0, 'stone', 16, a, 0.93);
      R(ink, x, y + 0.14, z, 5.27, 5.27, 0, 0.35, m, 16, a, 0.93);
    }
    pot(x, y + 0.45, z, 1.98);
    // 以流线金属折板组合浪峰，主景在两层挑空内。
    for (let j = 0; j < 21; j++) {
      const angle = (j * tau) / 21,
        top = 2.4 + 3.6 * (1 + s(angle * 2)) * 0.5;
      function pt(t, d) {
        const a = angle + t * 0.95 + d * (0.14 - 0.13 * t),
          r = 1.23 + t * t * 2.44 - 0.58 * s(t * pi);
        return [x + r * c(a), 1.35 + t * top, z + r * s(a)];
      }
      for (let b = 0; b < 12; b++) {
        const t = b / 12,
          h = t + 1 / 12;
        face(['#287985', '#5faba3', '#e8ca88'][j % 3], pt(t, -1), pt(t, 1), pt(h, 1), pt(h, -1), m);
        beam(brass, pt(t, 1), pt(h, 1), 0.027);
      }
    }
    for (let i = 0; i < 90; i++) {
      const a = i * 2.4,
        r = 0.25 + (i % 13) * 0.052,
        u = x + 15 * r * c(a),
        v = z + 9 * r * s(a),
        h = 7.66 + (i % 12) * 1.25 + 2 * c(a),
        size = 0.57 + (i % 6) * 0.107;
      beam(brass, [u, h, v], [u, 28.9, v], 0.007);
      const p = (q, b, w) => [u + size * (q * c(a) - w * s(a)), h + size * b, v + size * (q * s(a) + w * c(a))];
      for (let d of [-1, 1]) {
        face(
          i % 4 ? ivory : brass,
          p(0, 0, 0.38),
          p(d * 0.49, 0.23, 0.04),
          p(d * 1.18, 0.87, -0.61),
          p(d * 0.58, 0.04, -0.25),
          g,
        );
        face('#d4af76', p(0, 0, 0.38), p(d * 0.58, 0.04, -0.25), p(0, -0.15, -0.37), null, m);
      }
    }
  }
  return finish();
}
