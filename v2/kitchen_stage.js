// 单锅近景。以锅口半径为世界单位，正交投影与 2D 操作层共用同一组 CSS 像素坐标。
const clamp = (x) => Math.max(0, Math.min(1, x));
const TAU = Math.PI * 2,
  up = 0.8,
  depth = 0.6;
export function cookStage(T, dish, fresh) {
  if (!T) return null;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50);
  camera.position.set(0, up * 10, depth * 10);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xfff3e3, 0xe4ba95, 1.8));
  for (const [x, y, z, col, power] of [
    [-3, 6, 2, 0xffedd7, 2.2],
    [3, 2, -4, 0xddecff, 1.8],
  ]) {
    const light = new T.DirectionalLight(col, power);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const mats = new Map(),
    geos = new Set(),
    textures = [];
  const V = (...v) => new T.Vector3(...v),
    axis = V(0, 1, 0);
  function mat(color, shine = 18) {
    if (typeof color === 'object') return color;
    const key = color + '/' + shine;
    if (!mats.has(key))
      mats.set(
        key,
        new T.MeshPhongMaterial({
          color,
          shininess: shine,
          specular: shine > 60 ? 0x949699 : shine > 26 ? 0x4c3b30 : 0x161311,
          side: T.DoubleSide,
        }),
      );
    return mats.get(key);
  }
  function group(parent, x = 0, y = 0, z = 0) {
    const node = new T.Group();
    parent.add(node);
    node.position.set(x, y, z);
    return node;
  }
  function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
    geos.add(geo);
    const node = new T.Mesh(geo, mat(m));
    node.position.set(x, y, z);
    parent.add(node);
    return node;
  }
  const sphere = new T.SphereGeometry(1, 18, 12),
    rod = new T.CylinderGeometry(1, 1, 1, 28),
    box = new T.BoxGeometry(1, 1, 1);
  function ball(p, m, x, y, z, w, h, d) {
    const o = mesh(p, sphere, m, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function cyl(p, m, x, y, z, r, h) {
    const o = mesh(p, rod, m, x, y, z);
    o.scale.set(r, h, r);
    return o;
  }
  function block(p, m, x, y, z, w, h, d) {
    const o = mesh(p, box, m, x, y, z);
    o.scale.set(w, h, d);
    return o;
  }
  function ring(p, m, y, r, t = 0.012) {
    const o = mesh(p, new T.TorusGeometry(r, t, 8, 72), m, 0, y);
    o.rotation.x = Math.PI / 2;
    return o;
  }
  function lathe(p, m, profile, n = 64) {
    return mesh(
      p,
      new T.LatheGeometry(
        profile.map((a) => new T.Vector2(...a)),
        n,
      ),
      m,
    );
  }
  function stick(p, m, a, b, r, r2 = r) {
    const delta = V(...b).sub(V(...a)),
      o = mesh(p, r2 === r ? rod : new T.CylinderGeometry(r2 / r, 1, 1, 20), m);
    o.position
      .copy(delta)
      .multiplyScalar(0.5)
      .add(V(...a));
    o.scale.set(r, delta.length(), r);
    o.quaternion.setFromUnitVectors(axis, delta.normalize());
    return o;
  }
  const steel = mat(0xc0c6c8, 85),
    steelDark = mat(0x62697a, 74),
    charcoal = mat(0x30343c, 34),
    iron = mat(0x1d2027, 28);
  const wood = mat(0x9b5125, 35),
    bamboo = mat(0xd89a5c),
    porcelain = mat(0xfff5e6, 50),
    blue = mat(0x316f8e, 40);
  const fish = dish === 'fish',
    pot = ['soup', 'noodle', 'shrimp'].includes(dish);
  const base = group(scene),
    pan = group(scene),
    ingredients = group(pan),
    hands = group(scene);
  // 嵌入式燃气灶的钢圈、搪瓷支架与蓝色火圈。
  cyl(base, iron, 0, -0.345, 0, 1.165, 0.09);
  ring(base, steelDark, -0.308, 1.145, 0.034);
  cyl(base, charcoal, 0, -0.28, 0, 1.1, 0.047);
  ring(base, steel, -0.25, 0.87, 0.024);
  const flames = group(base);
  for (let i = 0; i < 8; i++) {
    const g = group(base);
    g.rotation.y = ((i + 0.5) * TAU) / 8;
    block(g, iron, 0, -0.199, 0.95, 0.075, 0.147, 0.41);
    block(g, charcoal, 0, -0.12, 0.95, 0.075, 0.012, 0.41);
  }
  const flame = mat(0x188eea);
  flame.emissive.setHex(0x1075da);
  const core = mat(0x85ddff);
  core.emissive.setHex(0x57a4f5);
  for (let i = 0; i < 32; i++) {
    const g = group(flames);
    g.rotation.y = (i * TAU) / 32;
    ball(g, flame, 0, -0.15, 0.876, 0.04, 0.126, 0.04);
    ball(g, core, 0, -0.169, 0.903, 0.024, 0.093, 0.024);
  }
  if (fish) {
    lathe(pan, bamboo, [
      [0, -0.14],
      [0.97, -0.14],
      [1, -0.13],
      [1, 0.29],
      [0.95, 0.29],
      [0.93, 0.03],
      [0, 0.03],
    ]);
    for (const y of [-0.11, 0.13, 0.288]) ring(pan, wood, y, 0.991, 0.016);
    for (let k = -9; k <= 9; k++)
      block(pan, 0xe5b77c, 0, 0.047, k * 0.094, 1.86 * Math.sqrt(1 - (k * 0.1) ** 2), 0.035, 0.077);
    const plate = group(pan, 0, 0.065, 0);
    plate.scale.z = 0.68;
    lathe(plate, porcelain, [
      [0, 0],
      [0.76, 0],
      [0.96, 0.12],
      [0.95, 0.134],
      [0.74, 0.051],
      [0, 0.051],
    ]);
    ring(plate, blue, 0.122, 0.915, 0.009);
  } else if (pot) {
    lathe(pan, steelDark, [
      [0, -0.15],
      [0.91, -0.15],
      [0.975, -0.105],
      [0.995, 0.34],
      [0.99, 0.38],
      [0.955, 0.38],
      [0.926, -0.055],
      [0, -0.055],
    ]);
    ring(pan, steel, 0.38, 0.98, 0.026);
    ring(pan, steel, 0.05, 0.98, 0.01);
    for (const side of [-1, 1]) {
      for (const z of [-0.237, 0.237]) stick(pan, steel, [side * 0.945, 0.18, z], [side * 1.22, 0.2, z], 0.039);
      stick(pan, wood, [side * 1.22, 0.2, -0.264], [side * 1.22, 0.2, 0.264], 0.08);
      for (const z of [-0.265, 0.265]) ball(pan, wood, side * 1.22, 0.2, z, 0.08, 0.08, 0.05);
    }
  } else {
    lathe(pan, iron, [
      [0, -0.135],
      [0.47, -0.135],
      [0.66, -0.088],
      [0.82, 0.006],
      [0.934, 0.162],
      [1, 0.327],
      [1, 0.353],
      [0.973, 0.35],
      [0.905, 0.176],
      [0.794, 0.033],
      [0.652, -0.058],
      [0.43, -0.087],
      [0, -0.087],
    ]);
    ring(pan, steelDark, 0.352, 0.99, 0.018);
    ring(pan, charcoal, 0.315, 0.988, 0.014);
    for (const z of [-0.17, 0.17]) {
      stick(pan, steelDark, [0.95, 0.27, z], [1.184, 0.365, z], 0.033);
      ball(pan, steel, 0.918, 0.27, z, 0.032, 0.032, 0.032);
    }
    stick(pan, charcoal, [1.18, 0.365, -0.225], [1.18, 0.365, 0.225], 0.066);
  }
  // 柄朝向近端。手心、弯曲的指节和拇指都固定在柄的局部坐标系。
  const skin = mat(0xe49870),
    finger = mat(0xffb78a),
    nail = mat(0xffd2af, 29);
  function fist(parent, side, z) {
    const g = group(parent, 0, 0, z);
    ball(g, skin, side * 0.068, 0.005, 0.04, 0.218, 0.153, 0.252);
    for (let i = 0; i < 4; i++) {
      const f = group(g, side * (0.008 + i * 0.009), 0.015, i * 0.101 - 0.15);
      const k = 1 - i * 0.043;
      ball(f, finger, -side * 0.115, 0.011, 0, 0.065 * k, 0.088, 0.058);
      ball(f, finger, -side * 0.048, 0.081, 0, 0.123 * k, 0.061, 0.06).rotation.z = side * 0.28;
      ball(f, skin, side * 0.055, 0.08, 0, 0.09, 0.074, 0.061);
    }
    const thumb = group(g, side * 0.075, 0.14, -0.115);
    thumb.rotation.y = -side * 0.86;
    ball(thumb, finger, 0, 0, 0, 0.082, 0.068, 0.172);
    ball(thumb, nail, 0, 0.058, -0.078, 0.046, 0.012, 0.056);
    ball(g, skin, side * 0.018, -0.014, 0.255, 0.168, 0.121, 0.245);
    stick(g, 0xffefd4, [0, -0.01, 0.315], [0, -0.01, 0.475], 0.196, 0.216);
    stick(g, 0xdda35d, [0, -0.01, 0.34], [0, -0.01, 0.36], 0.206);
    stick(g, 0x227d7c, [0, -0.01, 0.452], [0, -0.01, 5.12], 0.225, 0.527);
    stick(g, 0x369591, [0, -0.01, 0.461], [0, -0.01, 0.51], 0.235);
    return g;
  }
  const left = group(pan);
  if (pot) {
    left.position.set(-1.22, 0.2, 0);
    const grip = fist(left, -1, 0);
    grip.rotation.y = -0.51;
  } else if (!fish) {
    left.rotation.y = -0.895;
    left.rotation.x = -0.144;
    left.position.y = 0.107;
    stick(left, steelDark, [0, 0, 0.93], [0, 0, 1.22], 0.09, 0.068);
    stick(left, wood, [0, 0, 1.19], [0, 0, 2.08], 0.087, 0.112);
    stick(left, steel, [0, 0, 1.18], [0, 0, 1.27], 0.097);
    stick(left, 0x47281b, [0, 0, 2.065], [0, 0, 2.095], 0.108);
    fist(left, -1, 1.722);
  }
  const tool = group(hands);
  const blade = group(tool);
  blade.rotation.x = -0.24;
  // 镂空铲面，实际贯通的槽而非涂黑线条。
  const outline = new T.Shape();
  outline.moveTo(-0.168, -0.22);
  outline.quadraticCurveTo(-0.212, -0.22, -0.212, -0.16);
  outline.lineTo(-0.182, 0.093);
  outline.quadraticCurveTo(-0.177, 0.194, -0.071, 0.222);
  outline.lineTo(0.071, 0.222);
  outline.quadraticCurveTo(0.177, 0.194, 0.182, 0.093);
  outline.lineTo(0.212, -0.16);
  outline.quadraticCurveTo(0.212, -0.22, 0.168, -0.22);
  outline.closePath();
  for (const x of [-0.094, 0, 0.094]) {
    const h = new T.Path();
    h.absarc(x, -0.127, 0.021, Math.PI, TAU);
    h.absarc(x, 0.078, 0.021, 0, Math.PI);
    h.closePath();
    outline.holes.push(h);
  }
  const shovel = mesh(
    blade,
    new T.ExtrudeGeometry(outline, {
      depth: 0.014,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 6,
    }),
    steel,
  );
  shovel.rotation.x = Math.PI / 2;
  const shaft = group(tool, 0, 0.028, 0.136);
  shaft.rotation.x = -0.28;
  stick(shaft, steel, [0, 0, 0], [0, 0, 1.235], 0.032);
  stick(shaft, steelDark, [0, 0, 1.08], [0, 0, 1.204], 0.066);
  stick(shaft, wood, [0, 0, 1.19], [0, 0, 2.04], 0.065, 0.078);
  stick(shaft, bamboo, [0, 0, 1.24], [0, 0, 1.29], 0.068);
  fist(shaft, 1, 1.67);

  // 台面小碗，有青边、圈足和真实凹腔。
  function bowl(c) {
    const g = group(scene);
    lathe(
      g,
      porcelain,
      [
        [0, 0],
        [0.149, 0],
        [0.154, 0.026],
        [0.22, 0.069],
        [0.271, 0.128],
        [0.304, 0.218],
        [0.283, 0.218],
        [0.254, 0.137],
        [0.194, 0.085],
        [0, 0.065],
      ],
      32,
    );
    ring(g, blue, 0.217, 0.294, 0.012);
    ring(g, blue, 0.177, 0.286, 0.007);
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        d = 0.218 * Math.sqrt(i / 32);
      const piece = block(g, c[i % 3], Math.sin(a) * d, 0.204 - d * 0.31, Math.cos(a) * d, 0.07, 0.052, 0.063);
      piece.rotation.set(a * 0.6, a * 0.41, a * 0.3);
    }
    return g;
  }
  const scallion = bowl([0x3d7e32, 0x66b23d, 0xb5db5b]),
    garlic = bowl([0xf4c773, 0xffe8a8, 0xffda88]);
  const bottles = [
    [0x502213, 0xb83221],
    [0xf7eee7, 0x25818a],
    [0xeccfa2, 0xe08b45],
    [0x9f3918, 0x693523],
    [0xeab136, 0xb7421f],
  ].map(([c, cap]) => {
    const jar = group(scene);
    lathe(
      jar,
      mat(c, 72),
      [
        [0, 0],
        [0.1, 0],
        [0.115, 0.02],
        [0.115, 0.39],
        [0.11, 0.425],
        [0.071, 0.478],
        [0.065, 0.525],
        [0, 0.525],
      ],
      28,
    );
    cyl(jar, cap, 0, 0.552, 0, 0.076, 0.076);
    cyl(jar, 0xfff4cd, 0, 0.216, 0, 0.116, 0.244);
    ring(jar, cap, 0.118, 0.116, 0.01);
    ring(jar, cap, 0.314, 0.116, 0.01);
    ball(jar, cap, 0, 0.218, 0.116, 0.067, 0.065, 0.007);
    ball(jar, 0xf9d88c, 0, 0.218, 0.124, 0.034, 0.034, 0.005);
    return jar;
  });
  const pouring = group(scene);
  fist(pouring, 1, 0);
  // 用原有图集作锅底纹理，保留所钓鱼种和食材细节。仅在火候跨档时重新生成。
  const image = document.createElement('canvas');
  image.width = image.height = 512;
  const g = image.getContext('2d'),
    tex = new T.CanvasTexture(image);
  tex.colorSpace = T.SRGBColorSpace;
  textures.push(tex);
  const foodMat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.025 });
  mats.set('food', foodMat);
  const food = mesh(ingredients, fish ? new T.PlaneGeometry(2, 2) : new T.CircleGeometry(1, 64), foodMat);
  food.rotation.x = -Math.PI / 2;
  food.scale.set(fish ? 0.88 : pot ? 0.963 : 0.746, fish ? 0.59 : pot ? 0.963 : 0.746, 1);
  food.position.y = fish ? 0.146 : pot ? 0.237 : 0.033;
  const broth = pot ? cyl(pan, mat(dish === 'noodle' ? 0xb8581d : 0xa6c2b8, 65), 0, 0.211, 0, 0.975, 0.033) : null;
  let previous = '';
  function cook(S, q) {
    const band = Math.round(q * 18),
      k = S.act.k;
    const key = [band, k, S.se.cnt.shacha || 0, S.se.cnt.soy || 0, fresh.hasPans, fresh.ready].join('/');
    if (key === previous) return;
    g.clearRect(0, 0, 512, 512);
    if (fish) {
      if (!fresh.draw(g, 'fish', 256, 256, 450, q > 0.7 ? 2 : 1)) return;
      if (k === 'season') fresh.draw(g, 'minced', 250, 249, 190);
      foodMat.color.setScalar(Math.min(1, Math.max(0.28, 1 - (q - 1.15) * 0.95)));
    } else {
      if (!fresh.hasPans) return;
      const w = 512 / (pot ? 0.692 : 0.66),
        h = 512 / (pot ? 0.459 : 0.5);
      fresh.cook(g, { x: 256 - w / 2, y: 256 - h * (pot ? 0.384 : 0.54), cx: 256, w, h }, S, pot);
      if (broth)
        broth.material.color.setHex(dish === 'noodle' && (k !== 'season' || S.se.cnt.shacha) ? 0xb8581d : 0xa6c2b8);
    }
    previous = key;
    tex.needsUpdate = true;
  }
  // 一块食材一条弧线，翻面时短暂露出背面，落回锅底后不再漂浮。
  const pieces = [];
  for (let i = 0; i < (fish || dish === 'shrimp' ? 0 : 19); i++) {
    const p = group(ingredients);
    const a = i * 2.39996,
      r = 0.595 * Math.sqrt((i + 0.5) / 19),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const green = [0x77b13d, 0x328834, 0x498926][i % 3];
    if ((dish === 'egg' && i % 3 !== 0) || (dish === 'soup' && i % 2 === 0)) {
      for (let j = 0; j < 4; j++)
        ball(
          p,
          [0xffbf36, 0xffd95b, 0xffd356][j % 3],
          Math.cos(j * 1.8) * 0.058,
          j * 0.006,
          Math.sin(j * 1.8) * 0.05,
          0.079,
          0.052,
          0.072,
        );
    } else if (dish === 'egg') {
      ball(p, mat(0xd73617, 52), 0, 0, 0, 0.152, 0.074, 0.095);
      ball(p, 0xfc6739, 0, 0.043, 0.012, 0.124, 0.043, 0.074);
      for (let j = -1; j <= 1; j++) ball(p, 0xffb453, j * 0.044, 0.086, 0.012, 0.011, 0.006, 0.017);
    } else if (dish === 'squid') {
      const m = i % 3 === 0 ? 0xd99575 : 0xfce0be;
      ring(p, mat(m, 36), 0, 0.089, 0.032);
      ring(p, mat(m, 36), 0.044, 0.089, 0.031);
    } else if (dish === 'clam') {
      ball(p, mat(0xbb8265, 40), 0, 0.004, 0, 0.119, 0.054, 0.103);
      ball(p, 0xffeed4, 0, 0.024, 0, 0.11, 0.045, 0.095);
      ball(p, 0xe4a363, 0, 0.063, 0, 0.073, 0.026, 0.063);
      ball(p, 0xc69575, 0, 0.09, -0.075, 0.121, 0.035, 0.087).rotation.x = 0.92;
    } else if (dish === 'noodle' && i % 3) {
      ring(p, 0xf4c674, 0, 0.083, 0.017);
      ring(p, 0xfad486, 0.031, 0.073, 0.015);
    } else {
      ball(p, dish === 'soup' ? 0x303830 : green, 0, 0, 0, 0.094, 0.033, 0.156).rotation.x = 0.17;
      stick(p, 0xb5ca63, [0, 0.026, -0.13], [0, 0.038, 0.157], 0.009);
    }
    if (i % 3 === 1) block(p, green, 0.061, 0.076, 0.04, 0.045, 0.03, 0.062).rotation.y = a;
    pieces.push({ p, x, z, a, r });
  }
  function shade(ctx, x, y, w, h, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const gradient = ctx.createRadialGradient(0, 0, 0.07, 0, 0, 1);
    gradient.addColorStop(0, 'rgba(51,25,9,' + opacity + ')');
    gradient.addColorStop(0.66, 'rgba(51,25,9,' + opacity * 0.58 + ')');
    gradient.addColorStop(1, 'rgba(51,25,9,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // 固定件按几何、材质合批，手与翻锅食材仍保持独立运动。
  function batch(root) {
    const buckets = new Map();
    root.updateWorldMatrix(true, true);
    const inverse = root.matrixWorld.clone().invert();
    root.traverse((o) => {
      if (!o.isMesh) return;
      const key = o.geometry.uuid + o.material.uuid;
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(o);
    });
    for (const list of buckets.values()) {
      if (list.length < 3) continue;
      const { geometry, material } = list[0];
      const instances = new T.InstancedMesh(geometry, material, list.length);
      list.forEach((node, i) => {
        instances.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, node.matrixWorld));
        node.removeFromParent();
      });
      root.add(instances);
    }
  }
  for (const g of [flames, scallion, garlic, left, shaft, pouring]) batch(g);
  let next = 0,
    lastStep = null,
    lastPour = null,
    lastFire = -1;
  function draw(ctx, S, L, W, H) {
    const { cx, cy, w } = L.hero,
      R = w * 0.5,
      k = S.act.k,
      fold = k === 'fold',
      m = S.motion;
    const heat = k === 'heat',
      q = heat ? S.h.cook / S.act.secs : S.pan.cook || 1;
    function place(o, x, y) {
      o.position.set((x - cx) / R, 0, (y - cy) / (up * R));
    }
    const scale = Math.min(1, 1460 / W, 850 / H),
      rw = Math.round(W * scale),
      rh = Math.round(H * scale);
    if (canvas.width !== rw || canvas.height !== rh || lastStep !== S.act) {
      renderer.setSize(rw, rh, false);
      Object.assign(camera, { left: -cx / R, right: (W - cx) / R, top: cy / R, bottom: (cy - H) / R });
      camera.updateProjectionMatrix();
      lastStep = S.act;
      next = 0;
    }
    shade(ctx, cx + R * 0.048, cy + R * 0.24, R * 1.39, R * 1.06, 0.78);
    const phasePour = S.pour && k === 'season' ? (S.t - S.pour.start) / 0.56 : 1;
    pouring.visible = phasePour < 1;
    for (const [i, { box: b }] of L.bottles.entries()) {
      const y = b.y + b.h * 0.8,
        jar = bottles[i];
      const held = pouring.visible && S.pour.id === L.bottles[i].id;
      jar.rotation.set(0, 0, 0);
      place(jar, b.cx, y);
      jar.scale.x = jar.scale.z = Math.min(1, (b.w * 0.36) / (R * 0.115));
      jar.scale.y = ((i === 1 || i === 2 || i === 3 ? 0.84 : 1.28) * b.h * 0.91) / R;
      if (held) {
        const shake = Math.sin(phasePour * TAU * 3);
        // 瓶口和撒料粒子都投到同一屏幕位置，粒子落点跟随锅心。
        const tip = V(0.043, 0.79, (depth * 0.79 - 0.126 - Math.min(115, L.hero.h * 0.54) / R) / up);
        const dir = V(-0.799, -0.56 + shake * 0.1, -0.091).normalize();
        jar.quaternion.setFromUnitVectors(axis, dir);
        jar.scale.set(1.14, 1.27, 1.14);
        jar.position.copy(tip).addScaledVector(dir, -0.586 * jar.scale.y);
        pouring.position.copy(tip).addScaledVector(dir, -0.483);
        pouring.position.x += 0.058;
        pouring.position.y += 0.013;
        pouring.rotation.set(0.52, 0.563 + shake * 0.03, -0.136);
      } else shade(ctx, b.cx + R * 0.018, y + 0.017 * R, b.w * 0.56, 0.119 * R, 0.52);
    }
    for (const [b, x, y] of [
      [scallion, W * 0.079, H * 0.568],
      [garlic, W * 0.188, H * 0.488],
    ]) {
      place(b, x, y);
      shade(ctx, x + 0.02 * R, y + 0.014 * R, R * 0.36, R * 0.2, 0.51);
    }
    if (!pot && !fish) shade(ctx, cx - R * 1.34, cy + R * 0.928, R * 0.523, R * 0.23, 0.29);
    const now = performance.now();
    if (now >= next || lastPour !== S.pour || lastFire !== S.h.fire) {
      lastPour = S.pour;
      lastFire = S.h.fire;
      const phase = clamp((S.t - (m.toss ?? -4)) / 0.52),
        leap = fold ? Math.sin(phase * Math.PI) : 0;
      const turn = fold ? m.rotation : 0,
        toss = pot ? 0 : leap;
      pan.rotation.x = toss * 0.127;
      pan.rotation.z = turn * 0.126;
      pan.position.y = toss * 0.108;
      flames.visible = heat && S.h.fire >= 0;
      if (flames.visible) flames.scale.y = 0.86 + S.h.fire * 0.12 + 0.04 * Math.sin(S.t * 12);
      hands.visible = fold;
      if (fold) {
        tool.position.set(turn * 1.28, (pot ? 0.29 : 0.121) + leap * 0.34, 0.22 + 0.06 * Math.sin(turn * 6));
        tool.rotation.y = 0.72 - turn * 0.27;
        tool.rotation.z = turn * 0.4;
        shaft.rotation.x = -0.258 + leap * 0.16;
        blade.rotation.z = -turn * 0.53;
      }
      cook(S, q);
      ingredients.rotation.y = turn * 0.41;
      for (const { p, x, z, a, r } of pieces) {
        const jump = leap * (pot ? 0.12 : 0.58 + 0.4 * Math.cos(a) ** 2);
        p.visible = fold && leap > 0.005;
        if (!p.visible) continue;
        p.position.set(
          x + jump * (0.083 * Math.sin(a) - turn * 0.53),
          food.position.y + 0.031 + jump,
          z - jump * 0.23,
        );
        p.scale.setScalar(Math.min(1, leap * 4) * (0.86 + r * 0.48));
        p.rotation.set(Math.sin(a) * jump * 3, a + leap * 1.68, Math.cos(a) * jump * 2);
      }
      renderer.render(scene, camera);
      next = now + (fold || pouring.visible ? 32 : flames.visible ? 52 : 150);
    }
    ctx.drawImage(canvas, 0, 0, W, H);
  }
  function dispose() {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose();
    });
    renderer.dispose();
    renderer.forceContextLoss();
    scene.clear();
    canvas.width = canvas.height = image.width = image.height = 1;
  }
  return { draw, dispose };
}
