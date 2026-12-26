import {crafted} from './finish_carve.js?v=1012';
import {sleepTrim,sofaTrim} from './finish_home.js?v=1012';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { coast } from './residence_finish.js?v=1012';
export const renewed = !new URLSearchParams(location.search).has('oldrooms');
const gold = '#d7a76b',
  light = '#ffe0a1',
  oak = '#73442c',
  ink = '#1b1a23',
  cream = '#fff6e8',
  pi = Math.PI;
// 构件在自身坐标系烘焙面光、织物起伏及暗部，整套合批，不给每盏壁灯分配实时光源。
export function studio(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const root = new T.Group();
  root.position.set(x, y, z);
  root.rotation.y = yaw;
  parent.add(root);
  const parts = [],
    col = new T.Color(),
    v = new T.Vector3();
  function put(g, c, x, y, z, ry = 0, rx = 0, rz = 0) {
    g.rotateX(rx);
    g.rotateZ(rz);
    g.rotateY(ry);
    g.translate(x, y, z);
    const n = g.attributes.normal,
      p = g.attributes.position,
      a = new Float32Array(n.count * 3);
    col.set(c);
    for (let i = 0; i < n.count; i++) {
      v.fromBufferAttribute(n, i);
      const lum =
        c === light
          ? 1.65
          : 0.48 +
            0.43 * Math.max(-0.6, v.y) +
            0.16 * v.z -
            0.12 * v.x +
            0.12 * Math.pow(Math.max(0, v.y * 0.75 + v.z * 0.65), 12);
      const s = lum * (c === gold ? 0.97 + 0.35 * Math.sin(7 * p.getX(i) + 3 * p.getY(i)) : 1);
      a[i * 3] = col.r * s;
      a[i * 3 + 1] = col.g * s;
      a[i * 3 + 2] = col.b * s;
    }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    parts.push(g.index ? g.toNonIndexed() : g);
  }
  const box = (x, y, z, w, h, d, c, r = 0, ry = 0, rx = 0, rz = 0) =>
    put(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, ry, rx, rz);
  const cyl = (x, y, z, r, h, c, rx = 0, n = 16, top = r) =>
    put(new T.CylinderGeometry(top, r, h, n), c, x, y, z, 0, rx);
  const orb = (x, y, z, w, h, d, c) => put(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z);
  function finish() {
    if (parts.length) {
      const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, side: T.DoubleSide });
      mat.userData.toy = true;
      mat.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <opaque_fragment>',
          'outgoingLight = outgoingLight * 0.46 + diffuseColor.rgb * 0.72;\n#include <opaque_fragment>',
        );
      };
      const mesh = new T.Mesh(mergeGeometries(parts), mat);
      root.add(mesh);
      parts.length = 0;
    }
    return root;
  }
  return { root, put, box, cyl, orb, finish };
}
function mural(root, x, y, z, w, h, style, film = false) {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const q = cv.getContext('2d');
  coast(q, 1024, 512, style);
  if (film) {
    const gr = q.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#18112555');
    gr.addColorStop(0.5, '#28162c11');
    gr.addColorStop(1, '#101327ec');
    q.fillStyle = gr;
    q.fillRect(0, 0, 1024, 512);
    q.fillStyle = '#fff3d4';
    q.textAlign = 'center';
    q.font = '500 48px Microsoft YaHei';
    q.fillText('鹭  岛  私  影', 512, 389);
    q.font = '22px Georgia';
    q.fillText('A M O Y     /     C I N E M A', 512, 437);
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
  mesh.position.set(x, y, z);
  root.add(mesh);
  return mesh;
}
// 床头在 z=0，沿 +z 展开。软被两侧和尾部沿床垫边缘自然下垂。
export function bedroom(
  parent,
  x,
  y,
  z,
  angle,
  { w = 1.8, l = 2.1, h = 0.54, head = oak, sheet = cream, turn = '#987254', wall = 0 } = {},
) {
  const { box: b, root, put, finish } = studio(parent, x, y, z, angle);
  const width = w + 0.085;
  b(0, 0.12, l * 0.5, w - 0.18, 0.2, l - 0.16, ink, 0.05);
  b(0, 0.196, l * 0.5, w, 0.024, l - 0.03, light);
  b(0, 0.27, l * 0.5, width, 0.16, l, head, 0.06);
  b(0, (h + 0.31) / 2, l * 0.5 + 0.05, w, Math.max(0.12, h - 0.31), l - 0.1, cream, 0.07);
  if (wall) {
    const wide = w + 1.72;
    b(0, wall / 2, 0.028, wide, wall, 0.055, '#493027');
    for (let s of [-1, 1]) {
      for (let i = 0; i < 11; i++)
        b(s * (w / 2 + 0.19 + 0.06 * i), wall / 2, 0.08, 0.039, wall - 0.05, 0.065, oak);
      b(s * (w / 2 + 0.12), wall / 2, 0.08, 0.034, wall - 0.1, 0.028, light);
    }
    b(0, wall / 2, 0.066, w + 0.18, wall, 0.06, '#c4a98c');
    b(0, wall * 0.657, 0.11, w * 0.86, w * 0.415, 0.055, gold);
    mural(root, 0, wall * 0.657, 0.14, w * 0.83, w * 0.39, 2);
  }
  b(0, 0.69, 0.106, width, 1.29, 0.16, head, 0.055);
  b(0, 1.329, 0.115, width, 0.025, 0.145, gold);
  for (let i = 0; i < 8; i++) b(((i - 3.5) * w) / 8, 0.865, 0.17, w / 8 - 0.009, 0.84, 0.135, head, 0.055);
  if (crafted) sleepTrim(root,w,l,h,head,sheet,turn);
  else for (const s of w < 1.3 ? [0] : [-1, 1]) {
    const px = s * w * 0.241,
      pw = s ? w * 0.48 : w * 0.74;
    b(px, h + 0.24, 0.33, pw, 0.5, 0.22, cream, 0.108, 0, -0.26, 0.032 * s);
    b(px, h + 0.186, 0.527, pw * 0.94, 0.36, 0.21, sheet, 0.099, 0, -0.42, -s * 0.04);
    b(px * 0.86, h + 0.17, 0.665, pw * 0.59, 0.326, 0.156, turn, 0.074, 0, -0.26, 0.09 * s);
    b(px * 0.86, h + 0.184, 0.746, pw * 0.47, 0.018, 0.01, gold, 0, 0, 0, 0.09 * s);
  }
  function quilt(start, end, c, lift, drop) {
    const g = new T.PlaneGeometry(1, 1, 44, 20),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i) * 2,
        t = 0.5 - p.getY(i),
        u = Math.abs(a),
        v = start + t * (end - start);
      const side = Math.max(0, (u - 0.84) / 0.16),
        foot = drop ? Math.max(0, (t - 0.85) / 0.15) : 0;
      const xx = (a - Math.sign(a) * side * side * 0.116) * w * 0.544;
      const fold =
        0.013 * Math.sin(a * 19 + v * 4) + 0.008 * Math.cos(a * 31 - 5 * v) + 0.005 * Math.sin(a * 49 + v * 6);
      p.setXYZ(
        i,
        xx,
        h + lift + 0.052 * (1 - u * u) + fold - 0.26 * side ** 1.5 - 0.19 * foot ** 1.5,
        v - 0.17 * foot ** 2 + fold * 0.37,
      );
    }
    g.computeVertexNormals();
    put(g, c, 0, 0, 0);
  }
  quilt(0.64, l + 0.225, sheet, 0.086, true);
  quilt(0.675, 0.872, cream, 0.111, false);
  quilt(l - 0.575, l - 0.218, turn, 0.106, false);
  for (let v of [l - 0.55, l - 0.52, l - 0.281, l - 0.251]) quilt(v, v + 0.012, gold, 0.109, false);
  return finish();
}
export function lounge(parent, x, y, z, ry, w, d, c, pil) {
  const { box: b, root, finish } = studio(parent, x, y, z, ry);
  if(crafted) sofaTrim(root,w,d,c,pil);
  b(0, 0.11, d / 2, w - 0.17, 0.15, d - 0.11, oak, 0.049);
  b(0, 0.213, d / 2, w, 0.18, d, c, 0.077);
  b(0, 0.52, 0.12, w, 0.63, 0.225, c, 0.11);
  const n = Math.max(1, Math.round(w / 0.88)),
    step = (w - 0.29) / n;
  for (let i = 0; i < n; i++) {
    const a = (i - (n - 1) / 2) * step;
    b(a, 0.37, d * 0.56, step - 0.009, 0.212, d * 0.85, c, 0.086);
    b(a, 0.661, 0.282, step - 0.019, 0.49, 0.235, c, 0.108, 0, -0.2);
  }
  for (let s of [-1, 1]) {
    b(s * (w / 2 - 0.081), 0.422, d / 2, 0.17, 0.46, d, c, 0.08);
    if (!crafted && (w > 1 || s === 1))
      b(s * (w / 2 - 0.347), 0.63, 0.461, 0.387, 0.385, 0.159, pil[s > 0 ? 0 : 1], 0.077, 0, -0.27, -s * 0.24);
  }
  return finish();
}
export function cinema(parent, x, z, ry, width, height, depth, rows, screenY, w, h, privateBox = false) {
  const { root, box: b, cyl, finish } = studio(parent, x, 0, z, ry);
  const red = privateBox ? '#365166' : '#842c36',
    wine = privateBox ? '#192836' : '#451c2a';
  const half = width / 2;
  b(0, screenY, -0.07, w + 0.21, h + 0.19, 0.105, ink, 0.045);
  b(0, screenY, -0.014, w + 0.048, h + 0.048, 0.008, gold);
  const standby = mural(root, 0, screenY, -0.005, w, h, privateBox ? 1 : 3, true);
  for (let s of [-1, 1]) {
    const a = half - 0.11;
    for (let i = 0; i < 14; i++) {
      const loc = w / 2 + 0.16 + (i * (half - w / 2 - 0.34)) / 14;
      cyl(s * loc, height / 2, 0.06, 0.084, height - 0.08, i % 2 ? wine : red, 0, 9);
    }
    const speaker = s * (w / 2 + 0.44);
    b(speaker, 0.892, 0.43, 0.46, 1.75, 0.425, ink, 0.07);
    for (let y of [0.38, 0.8, 1.21, 1.55]) {
      const r = y > 1.4 ? 0.08 : 0.162;
      cyl(speaker, y, 0.647, r, 0.036, gold, pi / 2, 22);
      cyl(speaker, y, 0.67, r * 0.918, 0.03, '#101116', pi / 2, 22);
      cyl(speaker, y, 0.694, r * 0.45, 0.025, '#565160', pi / 2, 18, r * 0.66);
    }
    const count = privateBox ? 5 : 8,
      step = (depth - 0.4) / count;
    for (let i = 0; i < count; i++) {
      const dz = 0.34 + (i + 0.5) * step;
      if (!privateBox && s === 1 && dz > depth - 2.7) continue;
      // 帝景苑西侧通往厨房，东侧通往主卧，整块软包不能跨过门洞。
      if (privateBox && (s===1 ? i===2 || i===3 : i<2)) continue;
      b(s * a, height / 2, dz, 0.16, height - 0.05, step - 0.022, i % 2 ? '#3b3140' : '#4d3840', 0.054);
      for (let j = 0; j < 5; j++)
        b(s * (a - 0.103), height / 2, dz - step * 0.43 + j * 0.059, 0.075, height - 0.14, 0.038, oak);
      b(s * (a - 0.132), height / 2, dz - 0.267, 0.016, height - 0.24, 0.021, gold);
      b(s * (a - 0.128), height * 0.59, dz + 0.135, 0.117, 1.28, 0.26, ink, 0.05);
      for (let j = -1; j <= 1; j++)
        cyl(s * (a - 0.228), height * 0.59, dz + 0.135 + j * 0.065, 0.025, 0.85 - Math.abs(j) * 0.22, light);
      for (let j of [-1, 1])
        b(s * (a - 0.185), height * 0.59 + 0.478 * j, dz + 0.135, 0.135, 0.077, 0.285, gold, 0.022);
      b(s * (a - 0.137), 0.18, dz, 0.037, 0.032, step - 0.06, light);
    }
    b(s * (half - 0.48), height - 0.17, depth / 2, 0.85, 0.3, depth, '#342733');
    for (let i = 0; i < 3; i++)
      b(
        s * (half - 0.94 - i * 0.12),
        height - 0.238 + 0.069 * i,
        depth / 2,
        0.087,
        0.059,
        depth,
        i === 1 ? gold : light,
      );
    for (let i = 0; i < 9; i++)
      cyl(s * (half - 0.557), height - 0.333, ((i + 0.5) * depth) / 9, 0.084, 0.03, light);
  }
  for (let i = 0; i < 3; i++)
    b(0, height - 0.21 + 0.046 * i, 0.26 + 0.133 * i, width - 0.6, 0.061, 0.099, i === 1 ? light : oak);
  b(0, 0.143, 0.4, w + 0.15, 0.25, 0.67, ink, 0.042);
  b(0, 0.112, 0.746, w, 0.024, 0.016, light);
  b(0, 0.346, 0.5, 1.98, 0.13, 0.22, '#29272b', 0.052);
  for (const [cx, y, dz, total, step] of rows) {
    for (let i = 0; i < total; i++) {
      const px = cx + (i - (total - 1) / 2) * step;
      b(px, y + 0.19, dz, step - 0.06, 0.28, 0.93, ink, 0.084);
      b(px, y + 0.415, dz - 0.078, step - 0.22, 0.233, 0.83, red, 0.101);
      b(px, y + 0.36, dz - 0.519, step - 0.224, 0.369, 0.158, wine, 0.069, 0, 0.18);
      b(px, y + 0.793, dz + 0.31, step - 0.16, 1.075, 0.278, wine, 0.12, 0, 0.118);
      b(px, y + 0.827, dz + 0.173, step - 0.32, 0.648, 0.22, red, 0.101, 0, 0.128);
      for (let s of [-1, 1])
        b(px + s * (step / 2 - 0.177), y + 0.816, dz + 0.105, 0.146, 0.64, 0.24, red, 0.067, 0, 0.13);
      b(px, y + 1.219, dz + 0.235, step - 0.235, 0.319, 0.305, red, 0.133, 0, 0.12);
      b(px, y + 1.215, dz + 0.075, step - 0.495, 0.021, 0.02, gold);
      for (let s of i ? [1] : [-1, 1]) {
        const a = px + s * step * 0.5;
        b(a, y + 0.402, dz, 0.2, 0.65, 1.075, wine, 0.082);
        b(a, y + 0.713, dz, 0.225, 0.145, 1.04, red, 0.069);
        cyl(a, y + 0.79, dz - 0.289, 0.083, 0.018, gold);
        cyl(a, y + 0.804, dz - 0.289, 0.066, 0.012, ink);
        b(a, y + 0.313, dz - 0.541, 0.071, 0.028, 0.02, light);
      }
    }
  }
  finish();
  return standby;
}

export function salonWall(g, x, z) {
  const { box: b, root, cyl, orb, finish } = studio(g, x, 0, z);
  b(0, 1.65, 0.052, 2.91, 3.3, 0.095, '#4d3229');
  for (let s of [-1, 1]) {
    for (let i = 0; i < 8; i++) b(s * (0.958 + i * 0.061), 1.65, 0.115, 0.037, 3.25, 0.08, oak);
    b(s * 0.911, 1.65, 0.113, 0.022, 3.19, 0.029, light);
    b(s * 0.706, 0.48, 0.275, 1.401, 0.679, 0.459, oak, 0.027);
    for (let i = 0; i < 2; i++) {
      b(s * (0.355 + 0.697 * i), 0.49, 0.508, 0.68, 0.616, 0.04, '#412c26', 0.012);
      b(s * (0.355 + 0.697 * i), 0.68, 0.545, 0.14, 0.027, 0.029, gold);
    }
  }
  b(0, 0.85, 0.283, 2.891, 0.081, 0.506, '#e1d4bf', 0.023);
  b(0, 1.986, 0.111, 1.706, 1.13, 0.063, gold);
  mural(root, 0, 1.986, 0.152, 1.656, 1.08, 1);
  for (const [x, h] of [
    [-0.91, 0.27],
    [-1.125, 0.381],
    [1.1, 0.215],
  ]) {
    orb(x, 0.89 + h * 0.39, 0.3, 0.096, h * 0.41, 0.096, x < 0 ? cream : '#254d57');
    cyl(x, 0.89 + h * 0.845, 0.3, 0.05, h * 0.31, gold);
  }
  finish();
}
