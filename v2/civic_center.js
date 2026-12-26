import {plaza} from './civic_plaza.js?v=1012';
// 厦门文化艺术中心。以馆区十字轴线交点为原点，u 向东偏北，v 向南偏东。
// 据 Esri 影像定位，四馆为外壳，中央通廊和东西广场开放。参考来源见 docs/会话笔记/文体中心实景.md。
import { civicMesh } from './civic_mesh.js?v=1012';

export function makeCivicCenter(ctx) {
  const x = 1422,
    z = -5496,
    y = ctx.ground(x, z);
  const { root, world, local, box, quad, rod, label, done } = civicMesh(ctx, '厦门文化艺术中心', x, y, z, 0.277);
  const pearl = '#e9e8dc',
    white = '#fffdf1',
    charcoal = '#313e47',
    metal = '#879797',
    tile = '#cfcac1',
    light = '#ffe5af',
    glass = '#326176',
    blue = '#133a51';
  const half = Math.PI / 2;
  const restore = !new URLSearchParams(location.search).has('oldplaza');
  const solids = [];
  const solid = (u, v, w, d) => solids.push([u - w / 2, v - d / 2, u + w / 2, v + d / 2]);
  const panels = [
    [-1, -1, '厦门科技馆'],
    [1, -1, '厦门市博物馆'],
    [-1, 1, '厦门市文化馆'],
    [1, 1, '厦门市图书馆'],
  ];
  for (const [s, t, title] of panels) {
    const u = s * 52,
      v = t * 90.5,
      Y = 20;
    solid(u, v, 91.6, 156);
    box(u, Y / 2 - 0.48, v, 90, Y + 1, 155, pearl);
    box(u, 1.7, v, 90.5, 4.1, 155.5, charcoal);
    box(u, Y, v, 93, 0.68, 157, metal);
    box(u, Y + 0.44, v, 93.2, 0.26, 157.3, '#c4c5c1');
    // 外侧立面：底层通高玻璃门廊、二层陶板、水平分层，背阴面有金属竖向格栅。
    for (const a of [1, -1]) {
      const face = u + a * 45.31;
      box(face, 3.9, v, 0.22, 6.3, 154.9, glass, 0, 'glass');
      for (const h of [8.15, 15.82]) box(face, h, v, 0.23, 3.4, 154.9, glass, 0, 'glass');
      for (const h of [6.5, 10.2, 14, 17.65]) box(face + a * 0.46, h, v, 1.48, 0.33, 155.4, white);
      for (let i = -15; i <= 15; i++) {
        const b = v + i * 5;
        box(face + a * 0.24, 9.92, b, 0.58, 19.5, 0.37, white);
        if ((i + 17) % 3 !== 0) box(face + a * 0.135, 3.65, b, 0.12, 4.88, 4.45, white, 0, 'pane');
        box(face + a * 0.32, 4.38, b, 0.26, 0.15, 4.9, metal);
        for (const dx of [-1, 1]) box(face + a * 0.33, 3.25, b + dx * 1.43, 0.22, 5.94, 0.09, metal);
        if (a === s)
          for (let j = 0; j < 4; j++) box(face + a * 0.32, 7.2 + j * 0.54, b, 0.61, 0.08, 4.72, '#b1bbc0');
        if (i % 2 === 0) box(face + a * 0.34, 15.88, b + 2.47, 0.41, 3.26, 0.122, metal);
        if (a === s && i % 3 === 0) box(face + a * 0.65, 10.75, b, 0.12, 17.4, 0.15, light, 0, 'lit');
      }
      box(face + a * 0.5, 19.42, v, 1, 0.14, 155.6, light, 0, 'lit');
    }
    const fy = t * 12.76,
      back = t * 168.1;
    for (const [a, side] of [
      [fy, -t],
      [back, t],
    ]) {
      box(u, 9.8, a, 90.15, 18, 0.37, glass, 0, 'glass');
      for (let i = -11; i <= 11; i++) {
        const b = u + i * 3.91;
        if ((i + 22) % 4 < 2) box(b, 10.45, a + 0.21 * side, 3.73, 12.15, 0.1, '#e4f2ec', 0, 'pane');
        box(b - 1.92, 9.85, a + 0.35 * side, 0.18, 19.5, 0.44, white);
      }
      for (const h of [4.26, 7.2, 10.33, 13.45, 16.7, 19]) box(u, h, a + 0.29 * side, 90.45, 0.2, 0.87, pearl);
      for (const b of [-38, 38]) {
        box(u + b, 9.6, a + 0.8 * side, 12.6, 19.23, 1.42, tile);
        for (let j = 0; j < 8; j++) box(u + b, 1.2 + j * 2.38, a + 1.54 * side, 12.55, 0.045, 0.062, '#a9a6a1');
      }
    }
    // 向中央通廊开的标识和门组。光带低于雨棚，不遮挡主通道。
    const nameX = u + s * 6;
    box(nameX, 6.07, t * 11.72, 33, 3.46, 0.85, blue);
    label(title, nameX, 6.1, t * 11.25, 24.3, 3.17, t < 0 ? 0 : Math.PI);
    box(nameX, 4.2, t * 10.33, 34, 0.35, 5.6, pearl);
    box(nameX, 4.01, t * 7.56, 33, 0.1, 0.1, light, 0, 'lit');
    for (let i = -3; i <= 3; i++) {
      const a = nameX + i * 3.24;
      box(a, 1.99, t * 12.17, 3.18, 3.88, 0.19, '#193d4b', 0, 'glass');
      for (const b of [-1, 1]) {
        box(a + 1.56 * b, 1.98, t * 12.04, 0.1, 3.98, 0.18, metal);
        box(a + 0.145 * b, 1.25, t * 11.96, 0.047, 0.86, 0.09, white);
      }
    }
    // 朝外的副馆牌。
    box(s * 98.1, 11.99, t * 38, 1, 3.68, 34, blue);
    label(title, s * 98.65, 12, t * 38, 28, 3.29, s * half);
    // 通廊橱窗的海报框、条形顶灯和入口分缝。
    for (const side of [-1, 1]) {
      const px = nameX + side * 13.65;
      box(px, 2.08, t * 12.1, 3.87, 3.63, 0.34, charcoal);
      box(px, 2.08, t * 11.91, 3.55, 3.28, 0.06, side > 0 ? '#338895' : '#c77749');
      for (let j = 0; j < 8; j++) {
        const hx = px - 1.42 + j * 0.405,
          ht = 1 + 0.77 * Math.sin(j * 0.79 + s * t);
        box(hx, 0.69 + ht / 2, t * 11.85, 0.354, ht, 0.083, white);
      }
      for (let j = 0; j < 3; j++)
        box(px, 3.43 - j * 0.22, t * 11.855, 2.81 - j * 0.38, 0.066, 0.064, light, 0, 'lit');
    }
    box(nameX, 4.002, t * 9.83, 31, 0.075, 0.222, light, 0, 'lit');
    // 卫星图能看见的采光带、屋顶小机组和两块南馆采光窗。
    for (let i = -7; i <= 7; i++) box(u, 20.6, v + 10 * i, 92, 0.047, 0.095, metal);
    for (const j of [-1, 1])
      for (let i = -2; i <= 2; i++) {
        const a = u + j * 23,
          b = v + i * 26;
        box(a, 21.05, b, 3.5, 0.93, 4.9, metal);
        box(a, 21.56, b, 3.65, 0.16, 5.11, white);
        for (const l of [-1, 1]) rod([a, 21.6, b + l * 1.26], [a, 21.72, b + l * 1.26], 0.93, charcoal, null, 10);
      }
    if (t > 0) {
      const w = s > 0 ? 19 : 32,
        d = s > 0 ? 58 : 18;
      box(u, 20.82, v, w, 0.3, d, '#315361', 0, 'glass');
      for (let i = -w / 2; i <= w / 2; i += 2.8) box(u + i, 21, v, 0.095, 0.14, d, white);
      for (let i = -d / 2; i <= d / 2; i += 3.4) box(u, 21, v + i, w, 0.14, 0.095, pearl);
    }
  }
  for (const t of [-1, 1]) {
    box(0, 18.68, t * 90, 14, 0.37, 155, '#46737c', 0, 'glass');
    for (let k = 0; k < 30; k++) box(0, 18.94, t * (14 + k * 5.2), 14, 0.22, 0.24, metal);
  }
  // 横贯广场的白色张拉顶棚，中央玻璃天窗、两头收尖，斜拉索落在主道以外。
  const width = (u) => Math.min(13, 1.25 + (165 - Math.abs(u)) * 0.226);
  const pos = (u, t) => [
    u,
    20.82 - 0.028 * Math.abs(u) + 0.82 * Math.cos(u * 0.094) + t * t * 2.06,
    t * width(u),
  ];
  for (let i = -33; i < 33; i++) {
    const a = i * 5,
      b = a + 5;
    for (let j = -4; j < 4; j++) {
      const l = j / 4,
        r = (j + 1) / 4,
        window = Math.abs(a + 2.5) > 20 && Math.abs(a + 2.5) < 82 && j >= -3 && j < 3;
      quad(pos(a, l), pos(a, r), pos(b, r), pos(b, l), window ? '#87a9b1' : white, window ? 'glass' : 'stone');
      if (i % 2 === 0) rod(pos(a, l), pos(a, r), 0.18, pearl);
    }
    for (const side of [-1, 1]) {
      rod(pos(a, side), pos(b, side), 0.25, white);
      rod(pos(a, side * 0.82), pos(b, side * 0.82), 0.127, light, 'lit');
    }
  }
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const base = [s * 100, 0, t * 11.2],
        mast = [s * 116, 28, t * 10];
      rod(base, mast, 0.39, white, null, 10);
      rod([s * 100, 1, t * 11.2], pos(79 * s, t), 0.265, metal);
      solid(s * 101, t * 11.2, 3, 1.25);
      for (const r of [66, 99, 130, 155]) rod(mast, pos(r * s, t), 0.085, white);
      for (const u of [19, 86]) {
        rod([s * u, 0.05, t * 10.45], pos(s * u, t), 0.36, white);
        solid(s * u, t * 10.45, 0.84, 0.84);
      }
    }
  // 入口横梁和双面馆名
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) solid(s * 98, t * 10.48, 1, 1);
    box(s * 98, 12.2, 0, 1.1, 3.6, 22, blue);
    label('厦门文化艺术中心', s * 98.61, 12.2, 0, 21.78, 3.04, s * half);
    box(s * 98, 10.34, 0, 1.24, 0.16, 22, light, 0, 'lit');
    for (const t of [-1, 1]) box(s * 98, 6, t * 10.48, 0.98, 12, 1, white);
  }
  // 石材拼缝、长凳、绿化带和暖光矮柱。
  box(0, 0.028, 0, 347, 0.085, 25.4, tile);
  box(141, 0.023, 0, 78, 0.086, 104, '#c8c1b6');
  for (let k = -5; k <= 5; k++) box(0, 0.075, k * 2.4, 344, 0.009, 0.043, '#aaa79f');
  for (let k = -42; k <= 42; k++) box(k * 4, 0.075, 0, 0.049, 0.008, 25.2, '#aaa79f');
  for (const t of [-1, 1]) {
    box(0, 0.077, t * 6, 344, 0.01, 0.58, metal);
    for (let i = -8; i <= 8; i++) {
      const u = i * 19;
      if (Math.abs(u) > 96 || Math.abs(u) < 25) continue;
      box(u, 1.35, t * 7, 0.24, 2.6, 0.24, blue);
      box(u, 2.75, t * 7, 0.38, 0.45, 0.38, light, 0, 'lit');
    }
    for (const u of [112, 132, 152, 169]) {
      const v = 14 * t;
      box(u, 0.44, v, 12, 0.78, 2.8, pearl);
      box(u, 0.86, v, 11.6, 0.12, 2.5, '#68503b');
      box(u, 1.04, v, 11.4, 0.46, 2.36, '#60804c');
      box(u, 0.48, v - t * 1.7, 8, 0.14, 0.79, '#926544');
      solid(u, v, 12, 4.2);
      for (const dx of [-3, 3]) {
        const a = u + dx;
        rod([a, 0.92, v], [a, 6.55, v], 0.21, '#806349', null, 8);
        for (let m = 0; m < 10; m++)
          rod([a, 1.28 + 0.51 * m, v], [a, 1.34 + 0.51 * m, v], 0.227, '#654631', null, 8);
        for (let j = 0; j < 12; j++) {
          const b = j * 2.4,
            h = 6.5 + (j % 3) * 0.32;
          const leaf = (len, dy, side) => [
            a + Math.sin(b) * len + Math.cos(b) * side,
            dy,
            v + Math.cos(b) * len - Math.sin(b) * side,
          ];
          const c = j % 3 === 0 ? '#78983e' : '#49794d';
          const at = (k, s) =>
            leaf(k * 3.35, 6.55 + (h - 6.55) * k + 3.8 * k - 4.88 * k * k, s * 0.48 * Math.sin(k * Math.PI));
          for (let h0 = 0; h0 < 4; h0++) {
            const lo = h0 / 4,
              hi = (h0 + 1) / 4;
            quad(at(lo, -1), at(hi, -1), at(hi, 1), at(lo, 1), c);
          }
        }
      }
    }
  }
  // 少量地面分格与入口索引牌。只挡实体基座，游客仍可穿过大厅之间的通道。
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) box(141, 0.07, side * (15 + i * 4), 77.8, 0.005, 0.048, '#aca499');
    for (let i = 0; i < 19; i++) box(105 + 4 * i, 0.07, side * 32, 0.046, 0.005, 38, '#aca499');
    for (const u of [-109, 109]) {
      const v = side * 7.5,
        sign = Math.sign(u);
      solid(u, v, 0.54, 3.63);
      box(u, 1.49, v, 0.46, 2.95, 3.55, blue);
      box(u, 3.03, v, 0.56, 0.11, 3.72, '#c5a16b');
      box(u, 2.86, v, 0.49, 0.053, 3.42, light, 0, 'lit');
      const names = side > 0 ? ['图书馆', '文化馆'] : ['博物馆', '科技馆'];
      for (let i = 0; i < 2; i++)
        label(
          '↑  ' + names[sign === 1 ? i : 1 - i],
          u + 0.239 * sign,
          2.19 - i * 0.78,
          v,
          3.24,
          0.66,
          sign * half,
        );
    }
  }
  // 每块旧楼只按原始轮廓顶点均值清除，避免清掉东西邻楼和工人体育馆。
  for (const [cx, cz] of [
    [1350, -5407],
    [1407, -5644],
    [1451, -5488],
    [1414, -5587],
    [1391, -5484],
    [1380, -5497],
    [1503, -5569],
    [1442, -5540],
    [1492, -5548],
    [1384, -5461],
    [1432, -5563],
    [1427, -5514],
    [1392, -5549],
    [1521, -5524],
    [1512, -5492],
  ])
    ctx.city.hideAt(cx, cz, 2);
  if (restore) {
    // 原图块 5_-22 的无名楼恰好横在西广场，按楼块中心处理，不波及相邻街道。
    ctx.city.hideAt(1309.52, -5459.9, 1);
    ctx.plazaDetail = plaza(ctx, root, solid, pos, panels);
  }
  const prev = ctx.noTree;
  ctx.noTree = (a, b, r) => {
    if (Math.abs(a - x) < 200 && Math.abs(b - z) < 210) {
      const [u, v] = local(a, b);
      if ((Math.abs(u) < 101 && Math.abs(v) < 170) || (Math.abs(v) < 17 && Math.abs(u) < 177)) return true;
    }
    return !!prev?.(a, b, r);
  };
  const blocked = (a, b, h) => {
    if (Math.abs(a - x) > 200 || Math.abs(b - z) > 210 || h > y + 21 || h < y - 2) return false;
    const [u, v] = local(a, b);
    return solids.some(([l, n, r, s]) => u > l && u < r && v > n && v < s);
  };
  (ctx.blockers ||= []).push(blocked);
  root.userData.civicPlan = { blocked, world };
  ctx.civic = done(460, 2300);
  return root;
}
