import * as T from 'three';
import {hangPrint} from './stay_prints.js?v=1012';
import { studio, lounge } from './room_studio.js?v=1012';

const gold = '#c79e67',
  pearl = '#f4e7d1',
  linen = '#e3ccac',
  teal = '#236169',
  walnut = '#57301d',
  ink = '#281e1c',
  glow = '#fff0bc',
  wood = '#976341',
  green = '#4a714d',
  pi = Math.PI;
// 厦门海岸层叠山影、岛屿、白帆与潮纹。按墙面尺寸绘制，三幅共用材质。
function estuary() {
  const cv = document.createElement('canvas');
  cv.width = 1536;
  cv.height = 512;
  const q = cv.getContext('2d');
  const bg = q.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#a4c6c8');
  bg.addColorStop(0.52, '#fff1d6');
  bg.addColorStop(1, '#407c87');
  q.fillStyle = bg;
  q.fillRect(0, 0, 1536, 512);
  q.fillStyle = '#ffeabc';
  q.beginPath();
  q.arc(1060, 141, 74, 0, 7);
  q.fill();
  for (let i = 0; i < 6; i++) {
    q.fillStyle = ['#9fb6b2', '#7f9fa2', '#628c92', '#476f7d', '#255063', '#173c4b'][i];
    q.beginPath();
    for (let x = -5; x <= 1544; x += 4) {
      const h =
        133 +
        i * 48 +
        86 * Math.sin(x * 0.004 + 2 * i) +
        12 * Math.cos(x * 0.025 + 3 * i) +
        6 * Math.sin(x * 0.058 + i) +
        3 * Math.sin(x * 0.107);
      q.lineTo(x, h);
    }
    q.strokeStyle = '#f4d395';
    q.lineWidth = 3;
    q.stroke();
    q.lineTo(1540, 530);
    q.lineTo(-5, 530);
    q.fill();
  }
  for (let i = 0; i < 72; i++) {
    q.strokeStyle = i % 4 ? '#ebcf8d' : '#fbecbf';
    q.lineWidth = (i % 3) + 1;
    const x = 60 + ((i * 163) % 1400),
      y = 279 + ((i * 53) % 230);
    q.beginPath();
    q.moveTo(x, y);
    q.lineTo(x + 20 + (i % 19) * 3, y);
    q.stroke();
  }
  for (const [x, y, h] of [
    [366, 353, 98],
    [465, 366, 64],
    [1023, 418, 52],
    [1247, 427, 86],
  ]) {
    q.fillStyle = '#fbe2a2';
    q.beginPath();
    q.moveTo(x, y - h);
    q.lineTo(x, y);
    q.lineTo(x + 0.54 * h, y);
    q.fill();
    q.fillStyle = '#fff4dd';
    q.beginPath();
    q.moveTo(x - 5, y - 0.77 * h);
    q.lineTo(x - 5, y);
    q.lineTo(x - h * 0.32, y);
    q.fill();
  }
  let seed = 112;
  for (let i = 0; i < 75000; i++) {
    seed = (seed * 16807) % 2147483647;
    q.fillStyle = i % 2 ? '#fff8da24' : '#15354821';
    q.fillRect(seed % 1536, Math.floor(seed / 1536) % 512, 1.8, 2.5);
  }
  const map = new T.CanvasTexture(cv);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map, toneMapped: false });
}

import {presidentialFinish} from './finish_tower.js?v=1012';
export function presidential(ctx, f, L2W, angle, blk, mirrorSources) {
  const [cx, cz] = f.c,
    [x, z] = L2W(cx, cz);
  const { root, box: b, cyl, orb, put, finish } = studio(ctx.scene, x, f.y, z, angle);
  root.name = '康莱德 · 海景总统套房';
  const obstacle = (X, Z, w, d) => blk(f, cx + X - w / 2, cx + X + w / 2, cz + Z - d / 2, cz + Z + d / 2);
  const paint = estuary();
  function art(x, y, z, w, h, a = 0) {
    const s = Math.sin(a),
      c = Math.cos(a);
    b(x, y, z, w + 0.16, h + 0.16, 0.085, walnut, 0.028, a);
    b(x + 0.05 * s, y, z + 0.05 * c, w + 0.08, h + 0.08, 0.045, gold, 0, a);
    if(a===-pi/2)return hangPrint(T,root,'conrad',x+.078*s,y,z+.078*c,w,h,a);
    const pic = new T.Mesh(new T.PlaneGeometry(w, h), paint);
    pic.rotation.y = a;
    pic.position.set(x + 0.078 * s, y, z + 0.078 * c);
    root.add(pic);
  }
  const torus = (x, y, z, r, t, c, rx = pi / 2) => put(new T.TorusGeometry(r, t, 6, 32), c, x, y, z, 0, rx);
  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = shadeCanvas.height = 128;
  const q = shadeCanvas.getContext('2d'),
    gr = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, a] of [
    [0, 0.45],
    [0.45, 0.35],
    [0.72, 0.17],
    [1, 0],
  ])
    gr.addColorStop(k, 'rgba(35,19,9,' + a + ')');
  q.fillStyle = gr;
  q.fillRect(0, 0, 128, 128);
  const shadow = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(shadeCanvas),
    transparent: true,
    depthWrite: false,
  });
  function contact(x, z, w, d, y = 0.027) {
    const plane = new T.Mesh(new T.PlaneGeometry(w, d), shadow);
    plane.position.set(x, y, z);
    plane.rotation.x = -pi / 2;
    root.add(plane);
  }
  function tray(x, z, w, d) {
    b(x, 3.92, z, w, 0.1, d, ink);
    b(x, 3.842, z, w - 0.17, 0.084, d - 0.17, glow);
    b(x, 3.792, z, w - 0.46, 0.074, d - 0.46, pearl);
    for (const k of [-1, 1]) {
      for (const inset of [0.02, 0.21]) {
        b(x + k * (w * 0.5 - inset), 3.75, z, 0.048, 0.12, d - inset * 2, gold);
        b(x, 3.75, z + k * (d * 0.5 - inset), w - inset * 2, 0.12, 0.048, gold);
      }
      for (let j = -2; j <= 2; j++)
        cyl(x + k * (w * 0.5 - 0.57), 3.737, z + (j * (d - 1.4)) / 4, 0.078, 0.048, glow, 0, 12);
    }
  }
  function chandelier(x, z, n, r) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * pi * 2,
        X = x + r * Math.sin(a),
        Z = z + 0.62 * r * Math.cos(a),
        h = 2.38 + 0.3 * Math.sin(2 * a) + ((0.21 * i) % 0.31);
      cyl(X, (3.78 + h) / 2, Z, 0.009, 3.78 - h, gold, 0, 6);
      cyl(X, h, Z, 0.043, 0.21, gold, 0, 10);
      orb(X, h - 0.115, Z, 0.082, 0.148, 0.082, glow);
    }
    torus(x, 3.691, z, r, 0.018, gold);
  }
  function vase(x, y, z, r) {
    cyl(x, y + 0.08, z, r, 0.15, teal, 0, 22, r * 0.94);
    orb(x, y + 0.19, z, r * 1.1, 0.16, r * 1.1, teal);
    cyl(x, y + 0.32, z, 0.069, 0.15, gold, 0, 14);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        h = 0.42 + 0.12 * Math.cos(a * 3),
        X = x + 0.185 * Math.sin(a),
        Z = z + 0.155 * Math.cos(a);
      const path = new T.LineCurve3(new T.Vector3(x, y + 0.35, z), new T.Vector3(X, y + h + 0.31, Z));
      put(new T.TubeGeometry(path, 1, 0.005, 5, false), green, 0, 0, 0);
      orb(X, y + h + 0.31, Z, 0.068, 0.065, 0.066, i % 4 ? '#fff4e0' : '#ce8c81');
    }
  }
  // 私人卧室。整面软包床头，顶灯与床边灯各自落在独立的灯槽里。
  tray(-14.26, -6.45, 7.5, 6.8);
  b(-11.23, 1.89, -6.45, 0.245, 3.78, 7.1, walnut);
  obstacle(-11.23, -6.45, 0.32, 7.1);
  for (let j = -12; j <= 12; j++) {
    b(
      -11.38,
      1.81,
      -6.45 + j * 0.28,
      0.09,
      3.61,
      0.254,
      Math.abs(j) < 7 ? '#a88562' : j % 2 ? wood : walnut,
      0.035,
    );
    if (Math.abs(j) > 6) b(-11.454, 1.81, -6.45 + j * 0.28, 0.035, 3.61, 0.027, gold);
  }
  for (const y of [0.23, 3.5]) b(-11.45, y, -6.45, 0.054, 0.034, 7, glow);
  // 床头双弧勾边，床前以半透木格界出靠海的休息角。
  for(const side of [-1,1]){
    for(let j=0;j<10;j++){
      const u=side*(2.45+.08*j);
      b(-11.54,1.78,-6.45+u,.29,.48+2.94*Math.cos(j*.172),.053,j%3?walnut:gold,.017);
    }
    for(let j=0;j<4;j++)b(-11.55,2.17+j*.112,-6.45+side*1.98,.16,.032,.61,glow);
  }
  art(-11.5, 2.345, -6.45, 3.4, 1.49, -pi / 2);
  for(let i=0;i<12;i++){
    const u=-11.4-i*.18;
    b(u,1.878,-9.83,.068,3.736,.158,i%4?wood:gold);
    b(u,3.642,-6.47,.068,.073,6.75,i%4?wood:gold);
  }
  obstacle(-12.39,-9.83,2.14,.18);
  const loungeSeat=lounge(root,-14.85,.035,-3.64,pi,2.056,.83,'#e0c8a0','#9e593d');
  mirrorSources.push(...loungeSeat.children);
  obstacle(-14.85,-3.64,2.074,.826);
  contact(-14.85,-3.64,2.992,1.416,.062);
  vase(-16.395,.056,-3.64,.47);
  art(-11.08, 1.8, -6.45, 4.12, 1.64, pi / 2);
  b(-14, 0.008, -6.45, 5.42, 0.021, 6.72, '#c5ab80');
  b(-14, 0.022, -6.45, 5.24, 0.013, 6.48, '#8b7764');
  for(let i=0;i<76;i++)b(-16.536+i*.066,.032,-6.45,.017,.005,6.08,i%2?'#b39a7d':'#d7c39d');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      b(-14 + s * (2.52 - i * 0.084), 0.032, -6.45, 0.023, 0.008, 6.21, linen);
      b(-14, 0.032, -6.45 + s * (3.11 - i * 0.084), 5.05, 0.008, 0.023, linen);
    }
    const Z = -6.45 + s * 1.78;
    cyl(-12.12, 1.99, Z, 0.012, 3.59, gold, 0, 8);
    for (const y of [1.47, 1.68, 1.89]) {
      orb(-12.12, y, Z, 0.117, 0.14, 0.117, glow);
      torus(-12.12, y, Z, 0.11, 0.016, gold);
    }
    b(-12.5, 3.52, -6.45 + s * 3.31, 2.4, 0.5, 0.17, walnut);
  }
  contact(-13.2, -6.45, 5, 4, 0.042);
  for (let j = 0; j < 17; j++) b(-14.64, 0.26, -7.41 + j * 0.12, 0.505, 0.29, 0.104, wood, 0.014);
  b(-14.64, 0.49, -6.45, 0.61, 0.16, 2.13, '#c4a47b', 0.07);
  obstacle(-14.64, -6.45, 0.62, 2.14);
  // 玄关与穿过客厅、餐区的石材拼花，留出电话、送餐车、电梯的位置。
  tray(0, 9.65, 9.25, 7.8);
  chandelier(0, 10.6, 15, 1.07);
  for (let j = 0; j < 11; j++) {
    b(0, 0.008, 5.03 + j * 0.94, 10.64, 0.013, 0.932, j % 2 ? '#eadcc6' : '#efe3d1');
  }
  for (const s of [-1, 1])
    for (const u of [4.68, 4.86, 5.15]) b(u * s, 0.022, 9.73, 0.036, 0.011, 10.33, u === 4.86 ? walnut : gold);
  b(-0.1, 0.258, 12.42, 3.02, 0.43, 0.78, walnut, 0.075);
  b(-0.1, 0.747, 12.42, 2.45, 0.54, 0.5, wood, 0.04);
  b(-0.1, 1.05, 12.42, 3.3, 0.09, 0.9, pearl, 0.033);
  for (const k of [-1, 1]) torus(k * 0.78, 1.375, 12.42, 0.282, 0.036, gold, 0);
  vase(-0.1, 1.091, 12.42, 0.176);
  obstacle(-0.1, 12.42, 3.31, 0.92);
  // 会客厅。以整墙电视柜和吧台分隔起居室、备餐间。
  tray(12, -6.12, 8.6, 7.9);
  chandelier(12, -5.3, 19, 1.12);
  const sofa = lounge(root, 12, 0.02, -7.77, 0, 3.89, 1.02, '#e5d3b9', teal);
  mirrorSources.push(...sofa.children);
  contact(12, -7.28, 5.75, 2.03, 0.055);
  for (const u of [8.63, 15.37]) {
    for (let i = 0; i < 8; i++) b(u + 0.105 * (i - 3.5), 1.8, -2.215, 0.068, 3.6, 0.42, i % 2 ? wood : walnut);
    b(u, 3.61, -2.22, 0.98, 0.03, 0.53, gold);
  }
  b(12, 3.52, -2.234, 7.72, 0.42, 0.42, walnut);
  b(12, 3.293, -2.414, 7.62, 0.034, 0.084, glow);
  b(12, 1.86, -2.085, 7.55, 3.68, 0.17, walnut);
  obstacle(12, -2.18, 7.72, 0.46);
  for (const k of [-1, 1]) {
    b(12 + 1.897 * k, 1.71, -2.35, 0.108, 2.53, 0.15, gold);
    b(12 + 2.063 * k, 1.71, -2.345, 0.158, 2.53, 0.15, linen);
  }
  // 备餐区，实体柜体与灶台共轴。下柜分缝、吊柜、抽屉、杯架、酒瓶和水槽。
  b(12, 0.486, -1.56, 7.5, 0.93, 0.78, walnut, 0.03);
  b(12, 0.973, -1.55, 7.6, 0.055, 0.88, pearl, 0.019);
  b(12, 1.63, -1.96, 7.4, 1.17, 0.035, '#d6b899');
  obstacle(12, -1.55, 7.55, 0.87);
  b(12, 2.55, -1.762, 7.46, 0.92, 0.52, wood);
  b(12, 2.075, -1.518, 7.44, 0.04, 0.08, glow);
  for (let i = 0; i < 12; i++) {
    const X = 8.59 + i * 0.62;
    b(X, 0.51, -1.152, 0.605, 0.813, 0.043, i % 2 ? '#8d5e43' : '#85573f', 0.013);
    b(X, 0.763, -1.105, 0.29, 0.021, 0.035, gold);
    b(X, 2.55, -1.49, 0.607, 0.91, 0.07, linen, 0.026);
    b(X + 0.235, 2.55, -1.431, 0.02, 0.31, 0.042, gold);
  }
  b(11.32, 1.012, -1.52, 1.05, 0.026, 0.59, '#161817', 0.017);
  for (const u of [11.1, 11.54]) torus(u, 1.032, -1.52, 0.168, 0.011, '#9c9180');
  b(12.7, 1.15, -1.36, 0.82, 2.27, 0.615, '#596366', 0.042);
  for (const y of [0.45, 1.538]) b(12.7, y, -1.033, 0.78, y < 1 ? 0.82 : 1.29, 0.08, '#b9c4c4', 0.025);
  b(12.98, 1.53, -0.973, 0.034, 0.74, 0.044, gold);
  b(9.76, 1.007, -1.54, 0.85, 0.028, 0.47, '#625d55', 0.012);
  cyl(9.76, 1.118, -1.808, 0.029, 0.23, gold);
  const bend = new T.CatmullRomCurve3(
    [
      [9.76, 1.218, -1.81],
      [9.76, 1.337, -1.78],
      [9.76, 1.362, -1.65],
      [9.76, 1.307, -1.564],
      [9.76, 1.227, -1.563],
    ].map((p) => new T.Vector3(...p)),
  );
  put(new T.TubeGeometry(bend, 14, 0.023, 8, false), gold, 0, 0, 0);
  cyl(9.76, 1.228, -1.563, 0.029, 0.039, ink);
  for (const t of [-1, 1]) cyl(9.76 + t * 0.184, 1.062, -1.793, 0.045, 0.095, gold);
  b(12, 3.255, -1.788, 7.58, 0.355, 0.526, walnut);
  for (let j = -12; j <= 12; j++) b(12 + 0.292 * j, 3.244, -1.513, 0.034, 0.323, 0.048, gold);
  for (const u of [8.255, 15.745]) b(u, 1.65, -1.56, 0.113, 3.28, 0.85, wood);
  // 金属细格与透光木屏把床头和洗浴动线分开。
  for (let j = 0; j < 16; j++) {
    b(-11.26 - j * 0.152, 1.92, -2.938, 0.053, 3.84, 0.13, j % 4 === 0 ? gold : wood, 0, 0.42);
  }
  obstacle(-12.42, -2.938, 2.45, 0.16);
  for (const y of [0.078, 3.76]) b(-12.42, y, -2.938, 2.5, 0.085, 0.162, walnut);
  b(-14, 3.407, 5.66, 0.17, 1.14, 8.2, '#e6d6bf');
  b(-14.123, 3.164, 5.66, 0.072, 0.047, 8.21, glow);
  for (const s of [-1, 1]) b(-14.49, 0.88, 6.14 + s * 1.63, 0.74, 0.057, 0.67, wood, 0.022);
  for (let i = 0; i < 7; i++) {
    const X = 13.65 + i * 0.24;
    cyl(X, 1.16, -1.73, 0.068, 0.33, i % 2 ? teal : '#5d3925', 0, 10);
    cyl(X, 1.36, -1.73, 0.031, 0.112, gold, 0, 8);
    cyl(X, 1.18, -1.73, 0.07, 0.118, pearl, 0, 10);
  }
  vase(14.28, 1.006, -1.32, 0.123);
  // 六席正式餐厅与波纹吊灯。
  const dx = 11.55,
    dz = 6.83;
  tray(dx, dz, 7.8, 6.73);
  chandelier(dx, dz, 26, 1.35);
  b(dx, 0.008, dz, 6.4, 0.023, 5.1, '#a08b6e');
  b(dx, 0.021, dz, 6.23, 0.019, 4.93, '#254e54');
  for (const s of [-1, 1]) {
    b(dx, 0.035, dz + s * 2.3, 5.96, 0.006, 0.03, gold);
    b(dx + s * 2.965, 0.035, dz, 0.03, 0.006, 4.61, gold);
    b(dx + s * 0.96, 0.42, dz, 0.38, 0.78, 1.05, walnut, 0.065);
    b(dx + s * 0.96, 0.08, dz, 0.55, 0.073, 1.19, gold, 0.037);
  }
  b(dx, 0.774, dz, 3.91, 0.1, 1.52, walnut, 0.046);
  b(dx, 0.849, dz, 3.96, 0.076, 1.57, pearl, 0.033);
  for (const s of [-1, 1])
    for (const j of [-1, 0, 1]) {
      const X = dx + j * 1.21,
        Z = dz + s * 1.229;
      for (const m of [-1, 1])
        for (const n of [-1, 1]) b(X + m * 0.246, 0.24, Z + n * 0.254, 0.055, 0.43, 0.055, walnut);
      b(X, 0.456, Z, 0.685, 0.177, 0.635, '#cfb79a', 0.076);
      b(X, 0.824, Z + s * 0.285, 0.687, 0.786, 0.151, '#b99065', 0.068);
      b(X, 0.88, Z + s * 0.369, 0.603, 0.033, 0.023, gold);
      const P = dz + s * 0.445;
      for (const [r, h, col] of [
        [0.233, 0.898, gold],
        [0.212, 0.915, '#fcfaf0'],
        [0.151, 0.931, pearl],
      ])
        cyl(X, h, P, r, 0.017, col, 0, 24);
      b(X, 0.957, P, 0.111, 0.039, 0.29, teal, 0.016);
      for (const k of [-1, 1]) b(X + 0.281 * k, 0.904, P, 0.027, 0.021, 0.318, gold, 0.006);
      const U = X + 0.296 * s,
        V = P - 0.241 * s;
      cyl(U, 0.906, V, 0.063, 0.014, linen);
      cyl(U, 0.965, V, 0.008, 0.114, gold);
      cyl(U, 1.054, V, 0.047, 0.096, '#b0c2b8', 0, 12, 0.063);
    }
  contact(dx, dz, 5.9, 4.34, 0.048);
  vase(dx, 0.89, dz, 0.114);
  // 干湿分区的铜包边、主卫暗槽和海景画。
  for (const y of [0.15, 2.7]) b(-14.11, y, 5.77, 0.047, 0.042, 7.94, gold);
  for (let i = 0; i < 9; i++) b(-14.12, 2.955, 1.95 + i * 0.85, 0.224, 0.25, 0.81, wood);
  art(-13.854, 1.693, 5.76, 3.73, 1.34, pi / 2);
  for (const k of [-1, 1]) {
    const Z = 6.14 + k * 1.63;
    for (let j = 0; j < 3; j++) b(-14.49, 0.935 + j * 0.085, Z, 0.381, 0.078, 0.306, pearl, 0.035);
  }
  // 在弧形窗的玻璃内侧悬挂亚麻帘，沿着楼板实际曲线布置帘褶。
  let gap = 0;
  for (let i = 0; i < f.walk.length; i++) {
    const [ax, az] = f.walk[i],
      [bx, bz] = f.walk[(i + 1) % f.walk.length],
      len = Math.hypot(bx - ax, bz - az),
      a = Math.atan2(az - bz, bx - ax);
    for (let t = gap; t < len; t += 5.47) {
      const X = (ax + ((bx - ax) * t) / len - cx) * 0.986,
        Z = (az + ((bz - az) * t) / len - cz) * 0.986;
      for (let k = -4; k <= 4; k++) {
        const u = k * 0.095;
        b(
          X + u * Math.cos(a),
          1.819,
          Z - u * Math.sin(a),
          0.088,
          3.56,
          0.148,
          k % 2 ? '#bd9d7e' : '#ead3ad',
          0.022,
          a + 0.28 * (k % 2 ? 1 : -1),
        );
      }
    }
    gap = (gap - len + 54.7) % 5.47;
  }
  finish();
  presidentialFinish(root, f);
  mirrorSources.push(...root.children.filter((o) => o.isMesh && !o.material.transparent));
  return root;
}
