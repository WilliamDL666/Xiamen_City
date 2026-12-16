// 厨房近景只持有一个 WebGL 上下文。几何、材质、纹理随面板关闭统一释放。
const up = 0.8,
  depth = 0.6;
export function kitchenKit(T) {
  if (
    !T ||
    navigator.deviceMemory <= 2 ||
    navigator.hardwareConcurrency <= 2 ||
    new URLSearchParams(location.search).has('flatKitchen')
  )
    return null;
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
    canvas.width = canvas.height = 1;
  }
  return {
    T,
    dispose,
    canvas,
    renderer,
    scene,
    camera,
    mats,
    geos,
    textures,
    V,
    axis,
    mat,
    group,
    mesh,
    ball,
    cyl,
    block,
    ring,
    lathe,
    stick,
    steel,
    steelDark,
    charcoal,
    iron,
    wood,
    bamboo,
    porcelain,
    blue,
    fist,
    shade,
    batch,
  };
}
