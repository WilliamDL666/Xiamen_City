import * as T from 'three';
import { valley } from './zhonggu_grove.js?v=1012';
import { studio } from './room_studio.js?v=1012';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const pi = Math.PI,
  cream = '#faf5e6',
  steel = '#abbac1',
  green = '#126153',
  ink = '#1d3137',
  gold = '#f6b838';
const colors = ['#0871cd', '#d91523', '#127457'];
// 保留地形算得的关键高点，最长的跨度从中间分开。站内在回转轮高度走平。
export function towers(sup, ropeY, L) {
  while (sup.length < 11) {
    let j = 0;
    for (let i = 1; i < sup.length - 1; i++) if (sup[i + 1][0] - sup[i][0] > sup[j + 1][0] - sup[j][0]) j = i;
    const t = (sup[j][0] + sup[j + 1][0]) * 0.5;
    sup.splice(j + 1, 0, [t, ropeY(t) + Math.min(1.3, L * 0.002)]);
  }
}
function tube(points, r) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))),
    Math.max(6, points.length * 3),
    r,
    7,
    false,
  );
}
function banner(label, w, h, bg = '', front = true) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 192;
  const q = cv.getContext('2d');
  q.textAlign = 'center';
  q.fillStyle = bg || '#00000000';
  q.fillRect(0, 0, 512, 192);
  q.fillStyle = 'white';
  if (bg) {
    q.font = 'bold 91px Microsoft YaHei';
    q.fillText(label, 256, 105, 464);
    q.font = 'bold 34px system-ui';
    q.fillText(front ? 'ZHONGGU  ROPEWAY' : 'XIAMEN    /    ZHONGGU', 256, 160, 450);
  } else {
    const title = '厦门钟鼓索道';
    q.font = 'bold 41px Microsoft YaHei';
    [...title].forEach((s, i) => {
      let t = (i - 2.5) * 0.13;
      q.save();
      q.translate(256 + 510 * Math.sin(t), 44 + 510 * (1 - Math.cos(t)));
      q.rotate(t);
      q.fillText(s, 0, 0);
      q.restore();
    });
    q.font = 'bold 127px Arial';
    q.fillText(label, 256, 171);
  }
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, transparent: !bg, depthWrite: !!bg }),
  );
}
// 低细节吊厢按车身和金属两批实例化，近处才挂座椅、门锁和车号。
function shell() {
  const ring = new T.Shape();
  ring.moveTo(-0.59, 0.55);
  ring.lineTo(0.59, 0.55);
  ring.quadraticCurveTo(0.72, 0.55, 0.72, 0.41);
  ring.lineTo(0.72, -0.41);
  ring.quadraticCurveTo(0.72, -0.55, 0.59, -0.55);
  ring.lineTo(-0.59, -0.55);
  ring.quadraticCurveTo(-0.72, -0.55, -0.72, -0.41);
  ring.lineTo(-0.72, 0.41);
  ring.quadraticCurveTo(-0.72, 0.55, -0.59, 0.55);
  const p = ring.getPoints(3),
    v = [];
  function a(i, k) {
    const f = p[i];
    return [f.x * (k ? 1 : 0.825), k ? 0.775 : 0.058, f.y * (k ? 1 : 0.82)];
  }
  for (let i = 1; i < p.length; i++)
    v.push(...a(i - 1, 0), ...a(i, 0), ...a(i, 1), ...a(i - 1, 0), ...a(i, 1), ...a(i - 1, 1));
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
export function makeBaskets(scene, n, hang) {
  const root = new T.Group();
  root.name = '钟鼓索道 · 敞篷双人吊厢';
  root.userData.noFarCull = true;
  scene.add(root);
  const panels = [
    shell(),
    new T.BoxGeometry(1.53, 0.053, 1.29).translate(0, 1.912, 0),
    new T.BoxGeometry(1.22, 0.054, 0.92).translate(0, 0.05, 0),
  ];
  const fittings = [
    tube(
      [
        [0, 1.93, 0],
        [0.35, 2.01, 0],
        [0.41, 2.22, 0],
        [0.12, 3.25, 0],
        [0, hang, 0],
      ],
      0.044,
    ),
    new T.BoxGeometry(0.165, 0.125, 0.42).translate(0, hang, 0),
  ];
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      panels.push(new T.BoxGeometry(0.048, 1.21, 0.043).rotateZ(0.123 * i).translate(i * 0.619, 1.32, j * 0.491));
    }
  const make = (parts, metalness) => {
    const g = mergeGeometries(
      parts.map((p) => {
        p.deleteAttribute('uv');
        return p.index ? p.toNonIndexed() : p;
      }),
    );
    const mesh = new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({
        color: metalness ? '#a8b6ba' : 'white',
        side: T.DoubleSide,
        metalness,
        roughness: 0.43,
      }),
      n,
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const paint = make(panels, 0),
    metal = make(fittings, 0.32);
  for (let i = 0; i < n; i++) paint.setColorAt(i, new T.Color(colors[i % 3]));
  const { box, cyl, put, finish } = studio(new T.Group());
  box(0, 0.105, 0, 1.16, 0.06, 0.9, '#485054');
  for (let i = -5; i <= 5; i++) box(i * 0.097, 0.139, 0, 0.022, 0.01, 0.83, '#262f33');
  for (const i of [-1, 1]) {
    box(0, 0.785, 0.548 * i, 1.38, 0.042, 0.049, ink, 0.015);
    box(0, 0.974, 0.515 * i, 1.33, 0.033, 0.038, steel);
    box(0.687 * i, 0.79, 0, 0.05, 0.04, 1.06, ink);
    box(0.672 * i, 1.045, 0, 0.032, 0.032, 1.03, steel);
    box(i * 0.291, 0.496, -0.233, 0.564, 0.108, 0.427, '#384955', 0.047);
    box(i * 0.291, 0.707, -0.414, 0.564, 0.368, 0.085, '#485765', 0.04, 0, -0.1);
    box(i * 0.291, 0.456, -0.224, 0.56, 0.022, 0.437, steel);
    box(i * 0.49, 0.281, -0.233, 0.036, 0.31, 0.34, ink);
    box(0, 1.874, i * 0.493, 1.13, 0.044, 0.052, ink);
    box(i * 0.548, 1.872, 0, 0.045, 0.034, 1.05, steel);
    box(i * 0.673, 1.025, 0.355, 0.068, 0.138, 0.14, ink, 0.01);
    box(i * 0.715, 1.055, 0.33, 0.026, 0.052, 0.214, gold);
    for (const j of [-1, 1]) {
      box(0.684 * i, 0.833, 0.493 * j, 0.07, 0.125, 0.059, steel);
      cyl(0.685 * i, 0.855, 0.53 * j, 0.012, 0.016, cream, pi / 2, 8);
    }
    box(0.054 * i, hang - 0.058, 0, 0.035, 0.119, 0.37, ink);
  }
  box(0, 1.868, 0, 1.44, 0.02, 1.18, cream);
  box(0, 1.956, 0, 0.67, 0.05, 0.52, ink);
  box(0, 0.947, 0.514, 0.21, 0.105, 0.046, gold, 0.012);
  put(
    tube(
      [
        [0.684, 0.793, -0.452],
        [0.711, 0.45, -0.425],
        [0.627, 0.16, -0.395],
      ],
      0.014,
    ),
    steel,
    0,
    0,
    0,
  );
  const template = finish().children[0],
    pool = [];
  function set(i, o, camera) {
    paint.setMatrixAt(i, o.matrix);
    metal.setMatrixAt(i, o.matrix);
    let detail = pool[i];
    const nearby = o.position.distanceToSquared(camera.position) < 74 * 74;
    if (nearby && !detail) {
      detail = pool[i] = new T.Group();
      root.add(detail);
      detail.add(new T.Mesh(template.geometry, template.material));
      const num = banner(String(i + 1).padStart(2, '0'), 1.15, 0.508);
      num.rotation.x = 0.137;
      num.position.set(0, 0.451, 0.514);
      detail.add(num);
      const back = new T.Mesh(num.geometry, num.material);
      back.position.set(0, 0.451, -0.514);
      back.rotation.set(-0.137, pi, 0);
      detail.add(back);
    }
    if (detail && (detail.visible = nearby)) {
      detail.position.copy(o.position);
      detail.quaternion.copy(o.quaternion);
    }
  }
  return {
    set,
    flush() {
      paint.instanceMatrix.needsUpdate = metal.instanceMatrix.needsUpdate = true;
    },
  };
}
export function support(scene, x, z, y, ground, yaw) {
  const { box, cyl, put, finish } = studio(scene, x, y, z, yaw),
    h = y - ground;
  cyl(0, -h + 0.98, 0, 0.75, 0.32, green);
  cyl(0, -h + 1.25, 0, 0.577, 0.235, gold);
  for (let j = 2; j < h - 1; j += 4.2) cyl(0, -j, 0, 0.527, 0.112, '#496b6b');
  for (const i of [-1, 1]) {
    box(0.235 * i, -h / 2, 0.546, 0.043, h + 1, 0.047, steel);
    box(1.34 * i, -0.21, 0, 0.163, 2.97, 0.17, green, 0, 0, 0, -0.84 * i);
    box(i * 1.57, 0.765, 0, 3.1, 0.12, 0.636, green);
    for (let j = -1; j <= 1; j++) box(i * 2.403, 1.21, j * 1.26, 0.046, 0.91, 0.048, steel);
    box(i * 2.403, 1.68, 0, 0.051, 0.053, 2.61, gold);
    for (let j = -1; j <= 1; j++)
      for (let k = 0; k < 2; k++) {
        const z = (j * 2 + k - 0.5) * 0.495;
        put(new T.CylinderGeometry(0.218, 0.218, 0.136, 14), ink, i * 2.4, 0.241, z, 0, 0, pi / 2);
        put(new T.CylinderGeometry(0.123, 0.123, 0.174, 12), steel, i * 2.4, 0.241, z, 0, 0, pi / 2);
      }
    box(i * 2.541, 0.331, 0, 0.089, 0.23, 3.09, green);
    box(i * 2.399, 0.998, 0, 0.53, 0.08, 3.29, green);
  }
  for (let j = 0; j < h - 0.8; j += 0.362) box(0, -j, 0.557, 0.5, 0.039, 0.052, steel);
  finish().name = '钟鼓山 · 托索轮组';
}
export function stationDetail(scene, cx, cz, fl, ry, yaw, out) {
  const { box, cyl, finish } = studio(scene, cx, fl, cz, yaw),
    h = ry - fl;
  const signs = [],
    pine = '#185844';
  for (const i of [-1, 1]) {
    // 琉璃绿的双坡屋面、白色纵肋、檐下钢桁架
    box(i * 3, h + 3.12, 0, 6.34, 0.15, 21.78, pine, 0, 0, 0, -0.229 * i);
    for (let j = -10; j <= 10; j += 0.5)
      box(i * 3, h + 3.205, j, 6.23, 0.055, 0.052, '#49816b', 0, 0, 0, -0.229 * i);
    for (let z = -9; z <= 9; z += 6) {
      box(i * 3, h + 3.24, z, 6.72, 0.31, 0.41, cream, 0, 0, 0, -0.229 * i);
      box(i * 3.024, h + 1.881, z, 5.9, 0.139, 0.226, cream);
      for (let j = 0; j < 4; j++) {
        const x = j * 1.2 + 0.65,
          f = 1.5 - 0.22 * x;
        box(
          x * i,
          h + 1.96 + f * 0.5,
          z,
          0.099,
          Math.hypot(f, 1.2),
          0.11,
          cream,
          0,
          0,
          0,
          Math.atan2(1.2, f) * (j % 2 ? 1 : -1) * i,
        );
      }
      box(i * 5, 1.04, z, 0.398, 2.06, 0.39, pine);
      box(i * 5, 1.965, z, 0.405, 0.16, 0.414, gold);
    }
    box(i * 6.13, h + 2.376, 0, 0.21, 0.38, 21.92, cream);
    box(i * 4.84, 2.77, 0, 0.051, 0.22, 18.4, green);
    box(i * 3.41, 0.024, 0, 0.16, 0.026, 18, gold);
    box(i * 3.575, 0.024, 0, 0.046, 0.021, 18, cream);
    for (let j = -10; j <= 10; j++) {
      box(i * 4.26, 0.018, j, 2.425, 0.019, 0.021, '#777674');
      if (Math.abs(j) < 8) box(i * 3.405, 0.039, j, 0.155, 0.012, 0.46, ink, 0, 0.28);
      if (Math.abs(j) > 2) {
        box(i * 5.35, 0.543, j, 0.056, 1.08, 0.056, steel);
        if (Math.abs(j) !== 10) box(i * 5.35, 1.071, j + Math.sign(j) * 0.5, 0.084, 0.076, 1.02, green);
      }
    }
    for (const z of [-6, 0, 6]) {
      box(i * 4.45, h + 1.66, z, 0.33, 0.101, 1.98, ink);
      box(i * 4.45, h + 1.59, z, 0.28, 0.05, 1.88, '#ffe0a1');
    }
    box(i * 1.44, 0.286, 0, 0.081, 0.56, 15, green);
    box(i * 1.44, 0.583, 0, 0.083, 0.04, 15.09, cream);
    box(i * 5.42, -0.14, 0, 0.135, 0.31, 22, green);
  }
  // 机房收进回转轮中心，给两边 1.45 米宽的吊厢让出完整回转净空。
  const Z = out * 7.51;
  box(0, 1.525, Z, 2.17, 3.05, 3.42, '#e4dfcb');
  for (const i of [-1, 1]) {
    box(i * 1.092, 1.79, Z, 0.046, 1.34, 3.179, '#245065');
    box(i * 1.143, 1.102, Z, 0.204, 0.08, 3.42, green);
    for (let j = -1; j <= 1; j++) box(i * 1.13, 1.79, Z + j, 0.076, 1.34, 0.059, cream);
  }
  box(0, 3.14, Z, 2.495, 0.21, 3.64, green);
  cyl(0, h + 0.29, 8.5 * out, 2.55, 0.096, green, 0, 42);
  cyl(0, h + 0.4, 8.5 * out, 0.56, 0.71, '#304542');
  box(0, h + 1.24, 8.5 * out, 1.284, 0.931, 1.63, green);
  for (const z of [-1, 1]) {
    box(0, h + 1.98, 10.83 * z, 6.65, 1.78, 0.188, cream);
    const sign = banner(
      z === out ? '钟 鼓 索 道' : out < 0 ? '虎园路站' : '南 站',
      6.46,
      1.623,
      green,
      z === out,
    );
    sign.position.set(0, h + 1.98, 10.94 * z);
    sign.rotation.y = z < 0 ? pi : 0;
    sign.name = '索道站名';
    sign.userData.metroKeep = true;
    sign.renderOrder = 1; // 离开站房一面显示站名
    // 站名随站房旋转
    box(0, h + 1.046, 10.83 * z, 6.61, 0.079, 0.212, gold);
    signs.push(sign);
    const reverse = banner(z === out ? '下 客 区' : '上 客 区', 6.46, 1.623, green, false);
    reverse.position.set(0, h + 1.98, 10.72 * z);
    reverse.rotation.y = z > 0 ? pi : 0;
    signs.push(reverse);
  }
  const root = finish();
  root.add(...signs);
  root.name = '钟鼓索道 · 绿顶钢架站台';
}
// 山谷中的常绿乔木与零星三角梅。只在山坡放置，留出索道净空。
export function hillside(ctx, A, ux, uz, L, ropeY) {
  if (!new URLSearchParams(location.search).has('oldpv976')) return valley(ctx, A, ux, uz, L, ropeY);
  const root = new T.Group();
  root.name = '钟鼓山 · 山林';
  ctx.scene.add(root);
  let seed = 312;
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const g = new T.DodecahedronGeometry(1, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(i, x + 0.125 * Math.sin(7 * y + 3 * z), y + 0.085 * Math.cos(x * 4), z + 0.094 * Math.sin(5 * x));
  }
  const o = new T.Object3D(),
    col = new T.Color();
  for (let n = 0; n < 5; n++) {
    const trees = new T.InstancedMesh(g, new T.MeshLambertMaterial({ flatShading: true }), 660);
    let k = 0;
    for (let j = 0; j < 220; j++) {
      const t = 0.074 + n * 0.135 + rnd() * 0.135,
        d = (rnd() - 0.5) * 196,
        x = A[0] + ux * t * L - uz * d,
        z = A[1] + uz * t * L + ux * d,
        y = ctx.ground(x, z);
      if (y < 14 || ctx.camBlocked(x, z, y + 3)) continue;
      const h = 2.1 + rnd() * 3.8;
      if (Math.abs(d) < 10 && y + h * 1.8 > ropeY(t) - 6) continue;
      const pink = rnd() < 0.045;
      for (let b = 0; b < 3; b++) {
        const w = h * (b ? 0.65 : 0.89);
        o.position.set(
          x + (b === 1 ? 2 : b === 2 ? -1.9 : 0),
          y + (b ? h * 0.44 : h * 0.65) - 0.5,
          z + rnd() * 2,
        );
        o.scale.set(w, h * (b ? 0.68 : 1), w * 0.942);
        o.rotation.y = rnd() * 6.28;
        o.updateMatrix();
        trees.setMatrixAt(k, o.matrix);
        col.setHSL(
          pink ? 0.92 + rnd() * 0.052 : 0.232 + rnd() * 0.092,
          pink ? 0.54 : 0.33 + rnd() * 0.18,
          pink ? 0.4 + rnd() * 0.18 : 0.065 + rnd() * 0.139,
        );
        trees.setColorAt(k++, col);
      }
    }
    trees.count = k;
    if (k) root.add(trees);
  }
}
