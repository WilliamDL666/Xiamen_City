import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { finishKit } from './finish_kit.js?v=1012';
// 乘车时独占现有渲染器，镜头和城市分离。线路是按体验时长压缩的连续立体布景，回程沿原路反向。
export function expressView(ctx) {
  const T = ctx.THREE,
    scene = new T.Scene(),
    eye = new T.PerspectiveCamera(66, 1, 0.032, 470),
    renderer = ctx.renderer;
  const cab = new T.Group(),
    world = new T.Group(),
    north = new T.Group();
  scene.add(cab, world, north);
  const sky = new T.HemisphereLight(0xfffcf5, 0xffefdf, 1.82),
    sun = new T.DirectionalLight(0xffedce, 2.12);
  sun.position.set(24, 31, 27);
  scene.add(sky, sun);
  scene.background = new T.Color('#addcf6');
  scene.fog = new T.Fog('#c4e5f3', 106, 385);
  const pi = Math.PI,
    white = '#fffdf3',
    slate = '#344a60',
    deep = '#163551',
    grey = '#a8b2ba',
    metal = 'metal',
    light = 'lit',
    warm = '#fff2c1',
    gold = '#e6be77',
    ocean = '#328f9d',
    green = '#1b725f';
  let seed = 113,
    random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 带圆角的软座和沉头枕使用实例，保持两边行李架下的走道畅通。
  function seats(parent, arr) {
    const shapes = new Map();
    function part(w, h, d, r, color, x, y, z, a = 0) {
      const key = [w, h, d, r].join(',');
      if (!shapes.has(key)) shapes.set(key, { geo: new RoundedBoxGeometry(w, h, d, 2, r), items: [] });
      const tr = new T.Matrix4().makeRotationX(a);
      tr.setPosition(x, y, z);
      shapes.get(key).items.push([tr, color]);
    }
    for (const [x, z, i] of arr) {
      let fabric = ['#365373', '#405e80', '#425f78'][i % 3];
      part(0.449, 0.14, 0.457, 0.049, fabric, x, 0.454, z);
      part(0.454, 0.751, 0.137, 0.066, fabric, x, 0.866, z + 0.22, 0.139);
      part(0.4, 0.213, 0.192, 0.063, '#263f62', x, 1.197, z + 0.258, 0.141);
      part(0.291, 0.207, 0.209, 0.028, '#faf7f0', x, 1.223, z + 0.251, 0.14);
      if (Math.abs(z) > 0.83 && Math.sin(z * 18 + x * 47) > 0.33) {
        const hair = ['#35271e', '#191718', '#5a4130'][i % 3];
        part(
          0.302,
          0.372,
          0.177,
          0.077,
          ['#24686a', '#c16e3b', '#e4caa6', '#6287a1'][i % 4],
          x,
          0.927,
          z + 0.036,
        );
        part(0.31, 0.317, 0.279, 0.125, '#efba94', x, 1.245, z - 0.03);
        part(0.334, 0.205, 0.297, 0.096, hair, x, 1.349, z - 0.013);
        part(0.324, 0.215, 0.133, 0.063, hair, x, 1.272, z + 0.089);
        for (let t of [-1, 1]) part(0.03, 0.046, 0.032, 0.01, '#221d1c', x + t * 0.066, 1.246, z - 0.171);
      }
      part(0.324, 0.239, 0.033, 0.015, '#bcc4be', x, 0.91, z + 0.308, 0.14);
      for (let d of [-1, 1]) part(0.05, 0.064, 0.426, 0.024, slate, x + 0.221 * d, 0.695, z);
    }
    for (let { geo, items } of shapes.values()) {
      const mesh = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.83 }), items.length);
      items.forEach(([tr, c], i) => {
        mesh.setMatrixAt(i, tr);
        mesh.setColorAt(i, new T.Color(c));
      });
      parent.add(mesh);
    }
  }
  const K = finishKit(T, cab, '海湾列车'),
    b = K.box;
  b('#556479', 0, -0.045, 0, 3.43, 0.086, 21);
  b('#837f7c', 0.188, 0.001, 0, 0.53, 0.008, 20.6);
  b(white, 0, 2.427, 0, 3.49, 0.11, 21);
  for (let d of [-1, 1]) {
    const x = d * 1.679;
    b('#eee6dc', x, 0.368, 0, 0.096, 0.737, 21);
    b(white, x, 2.084, 0, 0.096, 0.643, 21);
    b('#989f9f', x * 0.979, 0.767, 0, 0.124, 0.073, 21, 0, metal);
    for (let i = -4; i <= 4; i++) {
      const z = i * 2.32;
      b('#e8e6df', x, 1.25, z + 1.16, 0.119, 1.065, 0.48);
      const w = z - 0.025;
      for (let s of [-1, 1]) {
        b('#555d69', x, 1.26, w + s * 0.925, 0.133, 1.023, 0.056);
        b('#454e5b', x, 1.26 + s * 0.498, w, 0.139, 0.044, 1.91);
      }
      b('#f9f6e9', x * 0.989, 1.746, w, 0.152, 0.094, 1.9);
      b('#d5cebf', x * 0.975, 1.677, w, 0.041, 0.049, 1.9);
      b('#e7e5de', d * 1.379, 1.948, z, 0.482, 0.074, 2.312);
      b(slate, d * 1.487, 2.134, z + 0.76, 0.298, 0.24, 0.702);
      b([ocean, '#893e37', '#b08d6a'][Math.abs(i) % 3], d * 1.424, 2.125, z + 0.031, 0.339, 0.274, 0.584);
      for (let q of [-0.18, 0.18]) b(grey, d * 1.249, 2.133, z + 0.031 + q, 0.024, 0.223, 0.037, 0, metal);
      b('#536477', d * 1.424, 2.219, z + 0.031, 0.318, 0.043, 0.286, 0, metal);
      b(white, d * 1.151, 1.97, z + 0.76, 0.022, 0.046, 0.131);
      b(grey, d * 1.186, 2.156, z + 1.15, 0.072, 0.401, 0.074, 0, metal);
    }
    b('#bfc8c8', d * 1.134, 1.96, 0, 0.084, 0.141, 21, 0, metal);
    b(warm, d * 1.247, 1.9, 0, 0.117, 0.029, 21, 0, light);
    b(warm, d * 0.675, 2.351, 0, 0.171, 0.033, 21, 0, light);
    b(grey, d * 0.541, 2.351, 0, 0.067, 0.038, 21, 0, metal);
    for (let j = -8; j <= 8; j++) {
      b('#f4f3ef', d * 1.36, 1.873, j * 1.16 + 0.562, 0.34, 0.068, 0.19);
      for (let f of [-1, 1]) b(slate, d * 1.352 + f * 0.092, 1.829, j * 1.16 + 0.562, 0.055, 0.019, 0.101);
    }
  }
  let rows = [];
  for (let j = -6; j < 9; j++) {
    const z = 0.29 + j * 1.16;
    for (let [i, x] of [-1.33, -0.85, -0.37, 0.735, 1.218].entries()) {
      rows.push([x, z, i]);
      b('#434d5b', x, 0.008, z, 0.382, 0.009, 0.48);
      b(grey, x, 0.219, z, 0.078, 0.445, 0.146, 0, metal);
      b('#778295', x, 0.869, z + 0.322, 0.163, 0.028, 0.018);
    }
  }
  seats(cab, rows);
  for (let d of [-1, 1]) {
    const z = d * (d > 0 ? 10.2 : 8.1);
    b('#e4dccc', 0, 1.23, z, 3.45, 2.53, 0.116);
    b('#494a46', 0, 1.034, z - d * 0.075, 1.29, 2.107, 0.087);
    b('#665647', 0, 1.021, z - d * 0.13, 1.142, 2.052, 0.068);
    b('#314e60', 0, 1.297, z - d * 0.18, 0.874, 1.22, 0.04);
    b(grey, 0, 1.297, z - d * 0.21, 0.022, 1.274, 0.04);
    K.sign('05   鹭岛号', '', 0, 2.245, z - d * 0.132, 1.14, 0.232, d > 0 ? pi : 0, deep, warm);
  }
  for (let j = -6; j <= 6; j++) {
    b('#c7c9c5', 0, 2.362, j * 1.161, 1.124, 0.026, 0.026);
    for (let d of [-1, 1]) b('#fdf9e3', 0.683 * d, 2.348, j * 1.161, 0.113, 0.027, 0.926, 0, light);
  }
  K.finish();
  // 车窗外景。远山、跨海桥、低层建筑和近处接触网共用一套空间坐标，近景位移快于远景。
  // 蓝色渐变天幕、薄云和海面反光都由三维几何组成，远景随相机方向变化。
  const domeGeo = new T.SphereGeometry(423, 36, 32),
    positions = domeGeo.attributes.position,
    skyColors = [];
  for (let i = 0; i < positions.count; i++) {
    let h = Math.min(1, Math.max(0, positions.getY(i) / 230)),
      tone = new T.Color('#fff2d6').lerp(new T.Color('#518fdc'), Math.pow(h, 0.64));
    skyColors.push(tone.r, tone.g, tone.b);
  }
  domeGeo.setAttribute('color', new T.Float32BufferAttribute(skyColors, 3));
  const dome = new T.Mesh(domeGeo, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true, fog: false }));
  scene.add(dome);
  const puffs = [];
  for (let i = 0; i < 39; i++) {
    const a = i * 2.4,
      h = 27 + random() * 47;
    for (let j = 0; j < 5; j++) {
      const f = (j - 2) * 0.091,
        r = 11 + random() * 12;
      puffs.push(
        new T.Matrix4()
          .makeScale(r, random() * 5 + 3, r)
          .setPosition(226 * Math.cos(a + f), h + random() * 6, 226 * Math.sin(a + f)),
      );
    }
  }
  const clouds = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({ color: '#fff9ee' }),
    puffs.length,
  );
  puffs.forEach((m, i) => clouds.setMatrixAt(i, m));
  scene.add(clouds);

  const L = 1220,
    land = finishKit(T, world, '沿途'),
    B = land.box;
  // 静态水色从桥下深蓝过渡到近岸青绿，不使用额外反射通道。
  for (let i = -31; i <= 31; i++) {
    const hue = new T.Color('#358896').lerp(new T.Color('#78cace'), 0.13 + 0.79 * Math.exp(-0.037 * i * i));
    B('#' + hue.getHexString(), i * 9.4, -5, 0, 9.403, 0.22, L + 780);
  }
  for (let d of [-1, 1]) {
    for (let i = 0; i < 518; i++) {
      let u = 10 + random() * 44,
        z = random() * 430 - 215;
      B(i % 5 ? '#82cdd0' : '#d1f1e5', d * u, -4.862, z, 0.14, 0.012, 0.28 + random() * 2.98, 0, light);
    }
    for (let f of [-1, 1])
      for (let j = 0; j < 20; j++) {
        let z = f * (223 + random() * 423),
          x = d * (j % 2 ? 18.12 : 21.67);
        B([white, slate, '#d36841', '#baccd1'][j % 4], x, 0.08, z, 1.6, 0.64, 4.31);
        B('#496372', x, 0.586, z + 0.127, 1.404, 0.463, 2.62);
        B('#dddede', x, 0.847, z + 0.12, 1.423, 0.065, 2.571);
      }
    for (let i = -6; i <= 6; i++) {
      const x = d * (142 + random() * 26),
        h = 6 + random() * 11,
        z = i * 13;
      B(i % 3 ? '#f2e7d6' : '#ced4cb', x, h / 2 - 5, z, 10, h, 11);
      for (let u = 0; u < h / 3; u++) B('#7794a3', x - d * 5.1, u * 2.6 - 3, z, 0.095, 1.12, 8.72);
    }
  }
  for (let j = 0; j < 1250; j++) {
    const x = (random() - 0.5) * 380,
      z = (random() - 0.5) * (L + 370),
      w = 0.67 + random() * 6;
    B(j % 3 ? '#9be0dc' : '#f3fff7', x, -4.858, z, 0.18, 0.009, w, 0, light);
  }
  for (let d of [-1, 1]) {
    for (let i = 0; i < 53; i++) {
      let z = random() * (L + 258) - (L + 258) * 0.5,
        x = d * (172 + random() * 83),
        r = 20 + random() * 45;
      land.ring(i % 2 ? '#619785' : '#598375', x, -5.1, z, r * 1.1, r, -r, 6 + random() * 19, 'stone', 11);
    }
    for (let j = 0; j < 2; j++) {
      let q = j ? 1 : -1;
      B('#98b472', d * 74, -3.26, q * 453, 144, 5.51, 505);
      for (let i = 0; i < 64; i++) {
        const x = d * (25 + random() * 78),
          z = q * (229 + random() * 442),
          w = 5.6 + random() * 6.3,
          h = q > 0 ? 7 + random() * 22 : 4 + random() * 12;
        B(['#ede0b8', '#e1b995', '#b6c9ce', '#f3ece0'][i % 4], x, (h - 0.7) * 0.5, z, w, h + 0.7, w * 0.85);
        B(i % 3 ? '#bb684d' : '#706e6b', x, h + 0.07, z, w + 0.32, 0.25, w * 0.9);
        for (let f = 1; f < h * 0.31; f++)
          B(i % 2 ? '#548192' : '#41596c', x - d * (w * 0.5 + 0.03), f * 3, z, 0.086, 1.42, w * 0.74);
      }
      for (let j = 0; j < 29; j++)
        land.plant(d * (10 + random() * 8), -0.54, q * (206 + random() * 369), 2.3, 4 + random() * 4, true);
    }
    // 海堤外能看见并行跨海桥，桥墩落水。
    for (let i = -13; i <= 13; i++) {
      const z = 22 * i,
        x = d * (65 + 14 * Math.sin(z * 0.01));
      B('#dad8cb', x, 1.4, z, 6.3, 0.95, 22.48, -d * Math.cos(z * 0.01) * 0.14);
      B('#abbabd', x, -1.76, z, 2.48, 6.13, 2.62);
      if (i % 5 === 0) {
        for (let t of [-1, 1]) land.beam(white, [x, 1, z + t * 2], [x, 16, z + t * 0.45], 0.61);
        for (let j = 1; j <= 5; j++)
          for (let f of [-1, 1]) land.beam(white, [x, 16 - 1.44 * j, z], [x, 1.84, z + f * 8 * j], 0.086);
      }
    }
    // 轨道两侧的接触网柱和道床栏杆。
    B('#d8d8cc', d * 3.7, -0.36, 0, 0.223, 0.68, L + 94);
    for (let y of [0, 0.56]) B('#81919a', d * 3.7, y, 0, 0.077, 0.076, L + 91);
    for (let j = -37; j <= 37; j++) {
      const z = j * 17;
      B('#516472', d * 3.7, 0.25, z, 0.089, 0.65, 0.12);
      if (j % 2 === 0) {
        B('#46566a', d * 4.1, 2.33, z, 0.144, 6.1, 0.25);
        B(grey, d * 3.33, 5.19, z, 2.74, 0.138, 0.176);
      }
    }
  }

  for (let d of [1, -1]) {
    const z = (d * L) / 2;
    for (let side of [-1, 1]) {
      B('#cdcabb', side * 7, -0.12, z, 10.42, 0.164, 79);
      B('#ead07b', side * 3, -0.017, z, 0.3, 0.022, 79);
      B(white, side * 7, 5.605, z, 11, 0.343, 79);
      for (let j = -3; j <= 3; j++) {
        B(white, side * 8, 2.82, z + j * 12, 0.31, 5.66, 0.31);
        B(white, side * 8, 3.32, z + j * 12 - 5.8, 0.19, 1.21, 4.99);
        land.sign(
          d > 0 ? '厦门站' : '厦门北站',
          d > 0 ? 'XIAMEN' : 'XIAMEN NORTH',
          side * 7.86,
          3.32,
          z + j * 12 - 5.8,
          4.86,
          1.08,
          (-side * pi) / 2,
          deep,
          white,
        );
      }
    }
  }
  // 海水近处带条状波纹，湾内停靠着小艇，桥面用栏杆、路灯和阴影收边。
  for (let d of [-1, 1]) {
    for (let j = -225; j < 226; j += 22) {
      let x = d * (65 + 14 * Math.sin(j * 0.01)),
        ang = -d * Math.cos(j * 0.01) * 0.14;
      B('#83959c', x, 2.23, j, 0.082, 0.83, 22.46, ang);
      for (let i of [-1, 1]) {
        B(white, x + i * 2.77, 2.17, j, 0.15, 0.55, 22.53, ang);
        B('#829e9f', x + i * 2.71, 1.11, j, 0.16, 0.23, 22.53, ang);
      }
      B('#8f999a', x, 4.2, j, 0.122, 4.61, 0.14);
      B('#f5f0c2', x, 6.47, j, 2.01, 0.19, 0.14);
      B('#498e99', x, -4.878, j, 4.01, 0.012, 21.3, ang);
    }
    for (let j = 0; j < 7; j++) {
      const x = d * (28 + random() * 24),
        z = -176 + j * 57 + random() * 16;
      B('#244f66', x, -4.56, z, 1.96, 0.69, 6.68);
      B('#fff5cb', x, -4.176, z, 2.13, 0.166, 6.76);
      B('#b58248', x, -1.12, z, 0.089, 6.35, 0.097);
      land.face(white, [x, -4.09, z + 0.24], [x, 2.27, z + 0.24], [x, -4.09, z + 3]);
      land.face(j % 2 ? '#e6754b' : warm, [x, -4.09, z - 0.14], [x, 1.83, z - 0.14], [x, -4.09, z - 2.61]);
    }
    // 两岸小片红瓦坡屋顶，外围棕榈和道路。
    for (let f of [-1, 1]) {
      const q = f * 441;
      B('#686f75', d * 19.9, -0.438, q, 6.6, 0.09, 469);
      for (let j = -28; j <= 28; j++) B(white, d * 19.9, -0.378, q + j * 8, 0.106, 0.033, 4.04);
      for (let j = -16; j < 17; j++) {
        let x = d * (36 + random() * 18),
          z = q + j * 14;
        B('#ffdfb4', x, 3.29, z, 9.22, 7.63, 8.7);
        for (let side of [-1, 1]) {
          land.face(
            side > 0 ? '#c56340' : '#a94830',
            [x - 5, 7, z + 4.68 * side],
            [x - 5, 9.1, z],
            [x + 5, 9.1, z],
            [x + 5, 7, z + 4.68 * side],
          );
          land.face(
            '#fed9ac',
            [x + side * 4.61, 7, z - 4.47],
            [x + side * 4.61, 9.15, z],
            [x + side * 4.61, 7, z + 4.47],
          );
        }
        for (let i = -1; i <= 1; i++)
          for (let h of [1.58, 5.47]) B('#405566', x - d * 4.63, h, z + 2.55 * i, 0.09, 1.66, 1.5);
      }
    }
  }

  land.finish();
  // 北站以站内换乘为界。候车席、检票闸机和地铁方向均落在独立站厅里。
  const N = finishKit(T, north, '厦门北站换乘层'),
    B2 = N.box;
  B2('#decebb', 0, -0.14, 0, 102, 0.24, 85);
  for (let i = -18; i <= 18; i++) {
    B2('#999f9e', i * 2.3, 0, 0, 0.035, 0.008, 78);
    B2('#999f9e', 0, 0.005, i * 2.3, 94, 0.008, 0.035);
  }
  for (let j of [-1, 1]) {
    B2('#738189', 2.91 * j, 0.01, 0, 0.22, 0.016, 81);
    B2('#99bbd3', 0, 7, j * 39, 110, 15, 0.1);
    for (let i = -11; i <= 11; i++) B2(white, i * 4, 7, j * 38.8, 0.114, 14, 0.24);
    for (let i = -3; i <= 3; i++) {
      const x = j * 18,
        z = i * 9;
      N.disk(white, x, 0, z, 0.41, 10.2, metal, 14);
      for (let e of [-1, 1]) N.beam(white, [x, 7.29, z], [x + 3.84 * e, 11, z], 0.14);
    }
    for (let i = -5; i <= 5; i++) N.beam('#985941', [j * 15, 10, i * 7], [0, 15, i * 7], 0.39);
    for (let i = 0; i < 18; i++) {
      const x = i * j,
        z = 0;
      B2(i % 3 ? white : '#9acde6', x, 15.23 - i * 0.325, z, 1.12, 0.19, 76);
      if (i % 3 === 0) B2(warm, x, 14.77 - i * 0.325, z, 0.166, 0.128, 76, 0, light);
    }
    for (let x = 5; x <= 10; x += 5) {
      N.disk(white, j * (x + 0.5), 0, 0.4, 0.63, 0.75);
      N.plant(j * (x + 0.5), 0.79, 0.4, 0.82, 1.63);
    }
  }
  let waiting = [];
  for (let d of [-1, 1])
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 9; j++) {
        let x = d * (4.88 + i * 0.69),
          z = 2.4 * j - 7;
        waiting.push([x, z, i % 3]);
        B2(slate, x, 0.22, z, 0.081, 0.445, 0.146);
      }
  seats(north, waiting);
  B2(deep, 0, 6.4, -11, 17.6, 3.84, 0.46);
  N.sign('厦门北站', 'XIAMEN NORTH', 0, 6.39, -10.74, 17.35, 3.57, 0, deep, white);
  for (let d of [-1, 1]) B2(grey, d * 6, 10, -11, 0.086, 5.54, 0.086);

  for (let i = -3; i <= 3; i++) {
    B2(grey, 1.1 * i, 0.58, -10, 0.326, 1.166, 1.45);
    B2(green, 1.1 * i, 1.157, -10.25, 0.297, 0.041, 0.4);
  }
  for (let d of [-1, 1]) {
    B2(deep, 10.16 * d, 3.6, -9.24, 7.16, 1.56, 0.22);
    N.sign(
      d < 0 ? '← 地铁 1 号线' : '厦门站   →',
      d < 0 ? 'METRO   /   LINE 1' : 'DEPARTURES',
      10.16 * d,
      3.6,
      -9.101,
      6.88,
      1.48,
      0,
      d > 0 ? green : deep,
      white,
    );
    for (let f of [-1, 1]) B2(grey, 10.16 * d + 2.31 * f, 7.57, -9.24, 0.075, 6.43, 0.08);
  }
  // 北站候车背景
  for (let d of [-1, 1]) {
    const x = d * 15;
    B2('#e5d6bf', x, 5.2, -25, 25.5, 10.5, 2.2);
    B2('#315264', x, 2.04, -23.75, 25, 4.16, 0.19);
    for (let i = -5; i <= 5; i++) B2(white, x + i * 2.22, 2.14, -23.56, 0.117, 4.3, 0.14);
    B2('#9c7956', x, 4.46, -23.49, 25, 0.88, 0.34);
    B2(warm, x, 4.04, -23.34, 25, 0.069, 0.091, 0, light);
    for (let i = -3; i <= 3; i++) B2('#496976', x + i * 3.53, 7.18, -23.48, 3.33, 3.96, 0.19);
    for (let j = -3; j <= 3; j++) B2(white, d * 21, 6.21, j * 7.4, 0.28, 12.41, 0.34);
    B2('#a9c3cc', d * 21.6, 6.12, 0, 0.32, 12.24, 79);
    N.sign(d < 0 ? '便民服务' : '铁路服务', '', x, 4.48, -23.285, 5.94, 0.85, 0, slate, white);
    for (let x of [3.68, 7.48, 11.28]) {
      N.disk('#b2875e', x * d, 0.02, -8.2, 0.41, 0.68);
      N.plant(x * d, 0.73, -8.2, 0.77, 1.42);
    }
  }
  B2('#e1dfd3', 0, 7.14, -24, 5, 14.28, 1);
  for (let i = -3; i <= 3; i++) B2('#8b9da0', i * 0.64, 6.41, -23.42, 0.37, 12.82, 0.16);
  for (let i = -3; i <= 3; i++) B2('#115770', 1.1 * i, 1.17, -9.42, 0.31, 0.081, 0.27);

  N.finish();
  function render(mode, t, seat, view, returning, look, progress) {
    const atHall = mode === 'north';
    north.visible = atHall;
    cab.visible = world.visible = !atHall;
    const aspect = ctx.camera.aspect,
      night = ctx.U.uNight?.value || 0;
    scene.background.set('#acdffd').lerp(new T.Color('#182c50'), night);
    scene.fog.color.copy(scene.background);
    sun.intensity = 2.06 - night * 1.86;
    dome.material.color.setRGB(1 - night * 0.95, 1 - night * 0.91, 1 - night * 0.81);
    clouds.material.color.setRGB(1 - night * 0.93, 0.977 - night * 0.87, 0.918 - night * 0.76);
    sky.intensity = 1.82 - night * 0.59;
    eye.aspect = aspect;
    let x,
      y,
      z,
      az,
      el = 0;
    if (atHall) {
      x = 0;
      y = 1.62;
      z = 9 - Math.min(1, t) * 3;
      az = 0;
      el = 0.143;
      eye.fov = aspect < 1 ? 78 : 66;
      if (mode === 'north' && progress > 0) z -= progress * 11;
    } else {
      // 一侧三席、另一侧两席。A/F 靠窗，C/D 靠通道。
      const d = seat === 'F' || seat === 'D' ? 1 : -1;
      const p = 0.5 - 0.5 * Math.cos(pi * t);
      world.position.z = (p - 0.5) * L;
      world.rotation.y = returning ? pi : 0;
      y = 1.185 + 0.006 * Math.sin(t * 154);
      z = 0.257;
      x = { A: -1.33, C: -0.37, D: 0.735, F: 1.218 }[seat] ?? 1.218;
      az = d * 0.73;
      eye.fov = aspect < 1 ? 84 : 69;
      if (view === 1) {
        az = d * 1.36;
        x = d * 1.128;
        z = 0.04;
        el = -0.038;
        eye.fov = aspect < 1 ? 86 : 64;
      }
      if (view === 2) {
        az = 0;
        x = 0.19;
        y = 1.565;
        z = 4.9;
        eye.fov = aspect < 1 ? 82 : 69;
        el = -0.115;
      }
    }
    eye.position.set(x, y, z);
    eye.rotation.set(el + look.y, -az - look.x, 0, 'YXZ');
    eye.updateProjectionMatrix();
    renderer.render(scene, eye);
  }
  function dispose() {
    const set = new Set();
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
      if (o.geometry) set.add(o.geometry);
      if (o.material) {
        set.add(o.material);
        if (o.material.map) set.add(o.material.map);
      }
    });
    for (const o of set) o.dispose();
  }
  return { render, dispose };
}
