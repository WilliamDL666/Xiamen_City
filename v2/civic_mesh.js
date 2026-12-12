// 本地米制建模。共享顶点色批次、夜景灯带和标识图集，不按窗格或文字单独提交绘制。
export function civicMesh(ctx, name, x, y, z, angle = 0) {
  const T = ctx.THREE,
    root = new T.Group(),
    co = Math.cos(angle),
    si = Math.sin(angle);
  root.position.set(x, y, z);
  root.rotation.y = angle;
  root.name = name;
  const world = (u, v) => [x + co * u + si * v, z - si * u + co * v];
  const local = (a, b) => [(a - x) * co - (b - z) * si, (a - x) * si + (b - z) * co];
  const parts = new Map(),
    palette = new Map(),
    signs = [];
  function quad(a, b, c, d, color, kind = 'stone') {
    if (!parts.has(kind)) parts.set(kind, { p: [], colors: [], indices: [] });
    const { p, colors, indices } = parts.get(kind),
      i = p.length / 3;
    if (!palette.has(color)) palette.set(color, new T.Color(color));
    const col = palette.get(color);
    p.push(...a, ...b, ...c, ...d);
    for (let j = 0; j < 4; j++) colors.push(col.r, col.g, col.b);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function box(u, h, v, w, H, d, c, ang = 0, k) {
    const ax = (Math.cos(ang) * w) / 2,
      az = (-Math.sin(ang) * w) / 2,
      bx = (Math.sin(ang) * d) / 2,
      bz = (Math.cos(ang) * d) / 2;
    const corners = (t) =>
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([a, b]) => [u + a * ax + b * bx, h + (t * H) / 2, v + a * az + b * bz]);
    const top = corners(1),
      bot = corners(-1);
    quad(...top, c, k);
    quad(...[...bot].reverse(), c, k);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(bot[i], bot[j], top[j], top[i], c, k);
    }
  }
  function rod(a, b, r, c, k, n = 5) {
    const axis = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u = new T.Vector3(0, 1, 0);
    if (Math.abs(axis.y) > 0.98) u.set(1, 0, 0);
    u.cross(axis).normalize().multiplyScalar(r);
    const v = axis.clone().cross(u);
    const point = (p, i) => {
      const t = (i * Math.PI * 2) / n;
      return p.map((m, j) => m + Math.cos(t) * u.getComponent(j) + Math.sin(t) * v.getComponent(j));
    };
    for (let i = 0; i < n; i++) quad(point(a, i), point(a, i + 1), point(b, i + 1), point(b, i), c, k);
  }
  function label(text, u, h, v, w, H, angle, bg = '#174459', fg = '#fff8de') {
    signs.push({ text, u, h, v, w, H, angle, bg, fg });
  }
  function done(near, far) {
    const lights = [];
    for (const [k, { p, indices, colors }] of parts) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      const lit = k === 'lit' || k === 'pane';
      const mat = lit
        ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
        : new T.MeshStandardMaterial({
            vertexColors: true,
            roughness: k === 'glass' ? 0.26 : 0.69,
            metalness: k === 'glass' ? 0.28 : 0.04,
            side: T.DoubleSide,
          });
      mat.userData.noToy = true;
      if (lit) lights.push([k, mat]);
      const m = new T.Mesh(g, mat);
      m.name = name + '_' + k;
      m.receiveShadow = !lit;
      root.add(m);
    }
    if (signs.length) {
      const a = document.createElement('canvas');
      a.width = 1024;
      a.height = 128 * signs.length;
      const q = a.getContext('2d'),
        p = [],
        uv = [];
      signs.forEach(({ text, u, h, v, w, H, angle, bg, fg }, i) => {
        q.fillStyle = bg;
        q.fillRect(0, i * 128, 1024, 128);
        q.fillStyle = fg;
        q.textAlign = 'center';
        q.textBaseline = 'middle';
        q.font = 'bold 86px Microsoft YaHei, sans-serif';
        q.fillText(text, 512, i * 128 + 64, 965);
        for (const [s, t] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          p.push(u + (s - 0.5) * w * Math.cos(angle), h + (t - 0.5) * H, v - (s - 0.5) * w * Math.sin(angle));
          uv.push(0.01 + 0.98 * s, 1 - (i + 0.98 - 0.96 * t) / signs.length);
        }
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      const map = new T.CanvasTexture(a);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      const m = new T.Mesh(g, new T.MeshBasicMaterial({ map }));
      m.name = 'signs';
      root.add(m);
    }
    const setLights = (t) => {
      for (const [k, m] of lights) {
        if (k === 'pane') m.color.set('#477080').lerp(new T.Color('#ffce83'), t.night || 0);
        else m.color.setScalar(0.75 + 1.8 * (t.night || 0));
      }
    };
    ctx.onTod.push(setLights);
    setLights({ night: ctx.getTod?.() === 'night' ? 1 : 0 });
    ctx.scene.add(root);
    let timer = 0;
    const update = (dt) => {
      timer -= dt;
      if (timer > 0) return;
      timer = 0.25;
      const p = ctx.camera.position,
        d = Math.hypot(p.x - x, p.z - z, p.y - y);
      root.visible = d < far;
      if (root.visible) for (const m of root.children) m.visible = m.userData.close ? d < near : true;
    };
    ctx.onFrame.push(update);
    update(0);
    return root;
  }
  return { root, quad, box, rod, label, local, world, done };
}
