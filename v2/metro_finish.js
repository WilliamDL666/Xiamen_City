import * as T from 'three';
import { studio } from './room_studio.js?v=1012';
import { cutClearance } from './metro_clearance.js?v=1012';
const ink = '#203141',
  brass = '#e1b373',
  steel = '#9baeb7',
  white = '#fff8dd',
  tile = '#ad4229';
function panel(root, w, h, x, y, z, angle, paint, W = 1024, H = 256) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d');
  const t = (str, x, y, size, c = '#fff', max = W * 0.96, align = 'center') => {
    g.font = 'bold ' + size + 'px "Microsoft YaHei",sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = align;
    g.fillStyle = c;
    g.fillText(str, x, y, max);
  };
  paint(g, t);
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }));
  o.position.set(x, y, z);
  o.rotation.y = angle;
  root.add(o);
  return o;
}
export function embellishEntrance(ctx, a, { HW: w, cant }) {
  const { st, E } = a,
    { root, box: b, cyl, orb, finish } = studio(ctx.scene, E.x, E.gy, E.z, E.yaw);
  const c = ctx.metro.lines[st.no - 1].color;
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 8; k++)
      b(
        (k - 3.5) * 0.706,
        -0.04,
        -(j + 0.5) * 0.752,
        0.702,
        0.214,
        0.748,
        ['#aaacae', '#b2b4b2', '#adb2b5'][(k + j * 3) % 3],
      );
  // 叠檐、包边、格栅与收边灯。保留原有玻璃墙与楼梯净宽。
  const end = 8.46,
    d = end + cant,
    z = (end - cant) / 2;
  b(0, 4.01, z, w * 2 + 0.1, 0.09, d + 0.1, '#8c291c');
  b(0, 4.072, z, w * 2 + 0.16, 0.045, d + 0.14, brass);
  for (let i = 0; i < 32; i++) {
    const x = ((i - 15.5) * w) / 16,
      h = 0.08 + 0.27 * Math.pow(Math.abs(x) / w, 4);
    b(x, 4.08 + h * 0.5, z, w / 16 + 0.01, h, d + 0.02, i % 2 ? '#b44127' : '#bf492a');
    b(x, 4.08 + h, z, w / 16 + 0.01, 0.05, d + 0.12, '#78301f');
    b(x, 3.64, -cant - 0.035, 0.035, 0.53, 0.06, '#c23e25');
  }
  b(0, 3.36, -cant - 0.055, w * 2 + 0.04, 0.065, 0.08, brass);
  b(0, 3.295, -cant + 0.03, w * 2 - 0.12, 0.04, 0.086, white);
  b(0, 2.535, -0.095, 5, 0.045, 0.075, c);
  for (const s of [-1, 1]) {
    b(s * 2.37, 1.26, -0.085, 0.22, 2.51, 0.11, '#2c4051');
    b(s * 2.35, 1.24, -0.154, 0.034, 2.45, 0.02, brass);
    for (let j = 0; j < 5; j++) b(s * 2.47, 1.79, 0.4 + j * 1.9, 0.075, 2.82, 0.052, steel);
    b(s * 2.46, 0.76, 4, 0.06, 0.062, 7.98, brass);
    b(s * 2.13, 0.77, -0.53, 0.057, 0.055, 1.15, steel);
    cyl(s * 2.13, 0.385, -1.07, 0.035, 0.77, steel);
    for (let k = 0; k < 6; k++) b(s * (0.1 + k * 0.39), 0.087, -0.43, 0.376, 0.034, 0.48, '#ffbf42');
    for (let j = 0; j < 3; j++) b(s * (1.14 + j * 0.092), 0.087, -3.3, 0.054, 0.037, 5.1, '#edb33c');
  }
  // 双语侧向导视、釉面红砖花基。与楼梯方向错开，保留门前通道。
  const px = -2.9,
    pz = -cant + 0.48;
  b(px, 1.35, pz, 1.08, 2.7, 0.26, ink, 0.055);
  b(px, 0.18, pz, 1.15, 0.36, 0.34, steel, 0.04);
  b(px, 2.68, pz, 1.1, 0.065, 0.29, brass);
  panel(
    root,
    0.985,
    2.31,
    px,
    1.47,
    pz - 0.14,
    Math.PI,
    (g, t) => {
      g.fillStyle = ink;
      g.fillRect(0, 0, 384, 896);
      g.fillStyle = c;
      g.fillRect(0, 0, 384, 264);
      t(E.ref, 142, 125, 178, '#fff', 210);
      t('入口', 300, 100, 51);
      t('Entry', 300, 166, 34);
      t(st.name, 192, 348, 72, 'white', 344);
      t(st.en, 192, 414, 30, '#cedce6', 345);
      t('厦门地铁', 192, 539, 52);
      t('XIAMEN METRO', 192, 595, 29, '#e1b373');
      t('↘', 192, 750, 132, '#ffd072');
    },
    384,
    896,
  );
  for (let j = 0; j < 5; j++) {
    const zz = 0.32 + j * 1.43;
    b(-2.88, 0.24, zz, 0.73, 0.49, 1.417, j % 2 ? tile : '#ad5232');
    b(-2.88, 0.488, zz, 0.79, 0.06, 1.427, '#e4cdb4');
    for (let k = 0; k < 3; k++)
      orb(
        -2.88 + 0.11 * Math.sin(j * 4 + k),
        0.64,
        zz + 0.43 * (k - 1),
        0.345,
        0.23 + 0.19 * Math.sin(j + k) ** 2,
        0.35,
        ['#48763d', '#648b44', '#316249'][k],
      );
  }
  const tree = finish();
  tree.userData.noFarCull = true;
  const inv = a.m.clone().invert(),
    v = new T.Vector3();
  a.occupied = (x, y, z) => {
    v.set(x, y, z).applyMatrix4(inv);
    return Math.abs(v.x - px) < 0.61 && (Math.abs(v.z - pz) < 0.25 || (v.z > -0.48 && v.z < 6.9));
  };
  return tree;
}
import {metroFurniture} from './finish_transit.js?v=1012';
export function embellishStation(ctx, st, color) {
  const { box: b, root, finish } = studio(st.grp);
  metroFurniture(st);
  const wood = st.no === 1 ? '#b6754c' : st.no === 2 ? '#6faaa3' : '#6b9dba';
  const shade = st.no === 1 ? '#753824' : st.no === 2 ? '#296465' : '#245574';
  // 人字梁、波浪吊顶与翼状肋条。按实际楼梯净空裁切。
  for (let i = -12; i <= 12; i++) {
    const u = i * 2.4,
      h = -2.42 - (st.no === 2 ? 0.22 * Math.cos(i * 0.68) : 0);
    for (const s of [-1, 1]) {
      const angle = (st.no === 3 ? -0.13 : -0.085) * s;
      b(s * 4.8, h, u, 9.64, 0.15, 0.1, i % 4 ? wood : shade, 0, 0, 0, angle);
      if (i % 4 === 0) b(s * 4.8, h - 0.115, u, 9.64, 0.047, 0.1, white, 0, 0, 0, angle);
    }
  }
  for (const s of [-1, 1]) {
    for (const v of [2.4, 5.6, 8.6]) {
      b(s * v, -2.96, 0, 0.33, 0.078, 60, ink);
      b(s * v, -3.012, 0, 0.17, 0.042, 59.9, white);
    }
    for (let i = 0; i < 8; i++) {
      const x = -5.25 + 1.5 * i;
      b(x, -6.23, s * 23, 0.422, 0.11, 1.77, steel, 0.034);
      b(x, -6.1, s * 23, 0.426, 0.17, 1.76, ink, 0.025);
      b(x, -6.085, s * 23.89, 0.27, 0.076, 0.025, i === 0 ? '#eb5539' : '#60ecaa');
      b(x, -5.986, s * 23.54, 0.26, 0.04, 0.35, '#7bbad6');
    }
    // 候车分流标线与不锈钢收口。
    for (const u of st.DOORS[s])
      for (const k of [-1, 1]) {
        b(4.94 * s, -13.96, u + k * 0.85, 0.78, 0.012, 0.065, color);
        b(4.56 * s, -13.96, u + k * 1.05, 0.065, 0.012, 0.46, color);
      }
    b(5.71 * s, -11.13, 0, 0.42, 0.12, 119, ink);
    b(5.48 * s, -11.14, 0, 0.048, 0.062, 119, white);
    for (let j = 0; j < 4; j++) {
      const x = (2.1 + j * 0.96) * s;
      b(x, -9.2 - 0.085 * j, 0, 0.18, 0.15, 118, j % 2 ? shade : wood);
      if (j % 2) b(x, -9.294 - 0.085 * j, 0, 0.104, 0.04, 118, white);
    }
    for (let u = -58; u <= 58; u += 4) b(3.7 * s, -9.77, u, 4.16, 0.14, 0.105, wood, 0, 0, 0, -s * 0.064);
    b(5.19 * s, -13.968, 0, 0.055, 0.013, 118, '#e1c890');
  }
  const cut = finish().children[0];
  cut.geometry = cutClearance(T, cut.geometry, st.clearanceVolumes);
  // 中央导向灯箱，两端进闸都能看见。橙黄出站、线色换乘。
  for (const s of [-1, 1]) {
    panel(
      root,
      6.28,
      0.97,
      0,
      -3.8,
      s * 5.2,
      s < 0 ? Math.PI : 0,
      (g, t) => {
        g.fillStyle = '#132639';
        g.fillRect(0, 0, 1280, 200);
        g.fillStyle = color;
        g.fillRect(0, 0, 138, 200);
        t(st.no, 69, 100, 102);
        t('↓  乘车', 300, 78, 62);
        t('To Trains', 300, 147, 31, '#dceaff');
        const ch = st.change;
        g.fillStyle = ch ? ctx.metro.lines[ch.no - 1].color : '#eeb446';
        g.fillRect(526, 24, 7, 152);
        t(
          ch ? '换乘  ' + ch.no + ' 号线' : '出口  ' + st.ENTS.map((e) => e.ref).join('  ·  '),
          890,
          78,
          62,
          ch ? '#fff' : '#ffce56',
          660,
        );
        t(ch ? 'Transfer     ·     F  站厅换乘' : 'Exit    /    ' + st.en, 890, 148, 32, '#cde1ee', 660);
      },
      1280,
      200,
    );
  }
}
