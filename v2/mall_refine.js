// 只改变既有铺面和入口的渲染，沿用各楼层和门洞的本地坐标及原合批材质。
export const mallDetail = !/[?&]oldmallrefine\b/.test(location.search);
const tau = Math.PI * 2;
function mineral(ctx, warm) {
  const [el, q] = ctx.cv(512, 512);
  let seed = warm ? 991 : 303;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      q.save();
      q.translate(128 * i, 128 * j);
      q.beginPath();
      q.rect(0, 0, 128, 128);
      q.clip();
      q.fillStyle = (warm ? ['#eee6d7', '#eae0cf', '#eee4d2'] : ['#d4d6d5', '#dbdddc', '#dfe0df'])[
        (i + j * 2) % 3
      ];
      q.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 11; k++) {
        let x = r() * 235 - 110;
        q.beginPath();
        for (let y = 0; y < 133; y += 3) {
          x += 2.3 + r() * 4 - 2;
          q.lineTo(x + 3 * Math.sin(y * 0.097 + k), y);
        }
        q.strokeStyle = k % 2 ? '#85664a12' : '#ffffff41';
        q.lineWidth = k % 3 ? 1 : 5;
        q.stroke();
      }
      for (let k = 0; k < 340; k++) {
        q.fillStyle = k % 2 ? '#77695c25' : '#ffffff55';
        q.fillRect(129 * r(), 129 * r(), r() * 2, r() * 1.4);
      }
      q.strokeStyle = '#57555373';
      q.lineWidth = 1.45;
      q.strokeRect(0, 0, 128, 128);
      q.strokeStyle = '#fffdfc99';
      q.strokeRect(1, 1, 126, 126);
      q.restore();
    }
  const tex = ctx.ctex(el, true);
  tex.anisotropy = 2;
  return tex;
}
export function surfaces(ctx, id, floor, ceiling, frame, glass, window, steel, band) {
  const warm = id === 'mixc';
  floor.map = mineral(ctx, warm);
  floor.color.set(warm ? '#fffdfa' : '#f8f8f6');
  floor.roughness = warm ? 0.21 : 0.2;
  floor.emissiveIntensity *= 0.58;
  ceiling.emissiveIntensity *= 0.86;
  steel.color.set(warm ? '#cdb28b' : '#acb7bf');
  frame.color.set(warm ? '#594330' : '#353e4a');
  glass.opacity = warm ? 0.16 : 0.18;
  glass.color.set('#a8c7cd');
  window.opacity = warm ? 0.098 : 0.105;
  if (band) {
    band.color.set('#aebbc0');
    band.emissiveIntensity *= 0.45;
  }
  // 原外壳图集的高饱和蓝玻璃保留明暗和反射分区，改成灰蓝幕墙。
  const root = ctx.scene.getObjectByName('tripo:' + id);
  const seen = new Set();
  root?.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!m?.isMeshStandardMaterial || seen.has(m)) continue;
      seen.add(m);
      const name = m.name.replace(/(?:\.\d+)?_lo$/, '');
      if (/^(sm_atrium|glass_mixc|glass_light|glass_shop|sm2_clear|sm2_blue)$/.test(name)) {
        m.roughness = 0.22;
        m.metalness = 0.23;
        m.emissive.set('#8a9fa8');
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, r) => {
          prev.call(m, sh, r);
          sh.fragmentShader = sh.fragmentShader.replace(
            '#include <map_fragment>',
            '#include <map_fragment>\nfloat paneLum=dot(diffuseColor.rgb,vec3(.24,.57,.19));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.87,1.)*(.07+paneLum*.87),.77);',
          );
        };
        m.customProgramCacheKey = () => 'xmMallWindow';
      } else if (/^(portal|sign_gold|sm2_gold|metal|sm_frame|sm_band|stone_mixc)$/.test(name)) {
        m.roughness = name === 'stone_mixc' ? 0.49 : 0.3;
        m.metalness = name === 'stone_mixc' ? 0.08 : 0.45;
        if (name === 'portal' || name === 'sign_gold') {
          m.color.set('#e2c18b');
          m.map = null;
          m.emissive.set('#ffe6bd');
        }
      } else if (name === 'leaf') {
        m.color.set('#c0c7a3');
        m.roughness = 0.86;
      } else continue;
      m.needsUpdate = true;
    }
  });
}
// 门楣、吊顶缝、竖向格栅包在原门口两边，净宽和坡道不变。
export function entry(id, box, mat, rail, glow) {
  const [x, z, hw, base, top] = {
    sm1: [0, 44.5, 8, 0.05, 6.85],
    sm2: [0, 42.4, 7, 0.05, 6.85],
    mixc: [22, 64.78, 6.84, 0.21, 10.8],
  }[id];
  const warm = id === 'mixc',
    primary = warm ? '#c2a071' : '#657d92',
    dark = warm ? '#473a32' : '#233b51';
  for (const side of [-1, 1]) {
    const px = x + side * (hw + 0.28);
    box(mat, px, base, z, 0.61, top - base, 0.29, 0, dark);
    for (let j = -2; j <= 2; j++)
      box(mat, px + 0.111 * j, base + 0.19, z + 0.167, 0.057, top - base - 0.25, 0.115, 0, primary);
    box(rail, px, base, z + 0.013, 0.69, 0.24, 0.42);
    box(glow, px - side * 0.295, base + 0.25, z + 0.128, 0.031, top - base - 0.3, 0.04);
  }
  box(mat, x, top - 0.36, z + 0.07, 2 * hw, 0.39, 0.32, 0, dark);
  box(rail, x, top, z + 0.06, 2 * hw + 1.4, 0.11, 0.5);
  box(glow, x, top - 0.354, z + 0.25, 2 * hw, 0.045, 0.053);
  if (!warm) {
    for (const side of [-1, 1])
      for (let j = 0; j < 6; j++) {
        const u = x + side * (hw - 0.05),
          v = z - 1.38 - j * 2.53;
        box(mat, u, base, v, 0.07, top - base - 0.06, 2.43, 0, j % 2 ? '#d0d7d9' : '#e0e4e5');
        box(rail, u - side * 0.055, base + 0.1, v - 1.23, 0.07, top - base - 0.17, 0.071);
        box(mat, u - side * 0.05, base, v, 0.12, 0.23, 2.5, 0, dark);
      }
    for (let j = 0; j < 5; j++) box(glow, x, top - 0.07, z - 1.4 - j * 2.8, hw * 1.72, 0.056, 0.12);
  }
}
// 店窗按实际分段贴合，横压条不会伸到独立可进入店的门洞。
export function reveal(quad, a, b, y0, yg, frame, glow) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz);
  if (len < 0.5) return;
  // 原有店面外沿已经按朝向偏移到走廊侧，沿用其顶点绕序。每条只保留正面两个三角形。
  const point = (u, y) => [a[0] + dx * u, y, a[1] + dz * u];
  const strip = (mat, l, r, h, t) => quad(mat, [point(l, h), point(r, h), point(r, t), point(l, t)]);
  strip(frame, 0, 1, y0 + 0.008, y0 + 0.12);
  strip(glow, 0, 1, yg - 0.072, yg - 0.04);
  if (len > 3.6)
    for (const u of [0.28, 0.72]) strip(frame, u - 0.018 / len, u + 0.018 / len, y0 + 0.12, yg - 0.08);
}
// 羽状叶片替换绿球，沿叶脉折叠成面，沿用现有顶点色材质。
export function leaves(T, x, y, z, s, n = 19) {
  const xyz = [],
    uv = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      t = i / n,
      b = 0.72 - 0.41 * t;
    function pt(u, v) {
      const w = u * 0.159 * Math.sin(v * Math.PI),
        r = v * b;
      const h = (0.36 + 1.67 * t) * v + Math.sin(Math.PI * v) * (0.65 - 0.4 * t) - Math.abs(w) * 0.63;
      xyz.push(
        x + s * (Math.sin(a) * r + Math.cos(a) * w),
        y + s * h,
        z + s * (Math.cos(a) * r - Math.sin(a) * w),
      );
      uv.push((1 + u) * 0.5, v);
    }
    for (const u of [-1, 1]) {
      for (const [l, h] of [
        [0, 0.45],
        [0.45, 1],
      ]) {
        if (l === 0) {
          pt(0, 0);
          pt(u, h);
          pt(0, h);
          pt(0, h);
          pt(u, h);
          pt(0, 0);
        } else {
          pt(0, l);
          pt(u, l);
          pt(0, 1);
          pt(0, 1);
          pt(u, l);
          pt(0, l);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// 现有节日展台。每层松枝为一圈有折面、垂梢和背面的连续网格。
export function evergreen(T, x, y, z, R, H, emit) {
  const N = 56;
  for (let j = 0; j < 10; j++) {
    const t = j / 10,
      r = (1 - t * 0.93) * R,
      verts = [],
      uv = [];
    function pt(k, row) {
      const a = (k / N) * tau + j * 0.71;
      const jitter = Math.sin((k % N) * 5.1 + j) * 0.032;
      const d = row ? r * (k % 2 ? 0.79 : 0.99 + jitter) : j === 9 ? 0 : r * 0.39;
      const h = y + H * (t * 0.93 + (row ? (k % 2 ? 0.029 : 0) + jitter * 0.27 : j === 9 ? 0.163 : 0.177));
      verts.push(x + d * Math.cos(a), h, z + d * Math.sin(a));
      uv.push(k / N, row);
    }
    for (let k = 0; k < N; k++) {
      pt(k, 0);
      pt(k + 1, 1);
      pt(k, 1);
      if (j !== 9) {
        pt(k, 0);
        pt(k + 1, 0);
        pt(k + 1, 1);
      }
      pt(k, 1);
      pt(k + 1, 1);
      pt(k, 0);
      if (j !== 9) {
        pt(k + 1, 1);
        pt(k + 1, 0);
        pt(k, 0);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    emit(g, ['#184838', '#275a43', '#24543b'][j % 3]);
  }
}
export function parcel(box, m, x, y, z, s, a, c) {
  box(m, x, y, z, s, s, s, a, c);
  box(m, x, y + s * 0.85, z, s * 1.04, s * 0.15, s * 1.04, a, c);
  for (let i = 0; i < 2; i++) box(m, x, y, z, s * 0.112, s * 1.017, s * 1.054, a + i * Math.PI * 0.5, '#cbac70');
}

// 二期展示车沿水平截面放样。沿用展台位置、漆面与顶点色批次，不另加载行驶车辆。
export function exhibit(T, P, y0, ry, color, box, paint, put, lacquer, trim) {
  const shape = (sections, tone) => {
    const xyz = [],
      n = 24;
    function point([y, back, front, w], i) {
      const t = (tau * i) / n,
        curve = (u) => Math.sign(u) * Math.pow(Math.abs(u), 0.48);
      const [x, z] = P((back + front + (front - back) * curve(Math.cos(t))) / 2, w * curve(Math.sin(t)));
      xyz.push(x, y + y0, z);
    }
    for (let j = 1; j < sections.length; j++) {
      const a = sections[j - 1],
        b = sections[j];
      for (let i = 0; i < n; i++) {
        point(a, i);
        point(b, i);
        point(a, i + 1);
        point(a, i + 1);
        point(b, i);
        point(b, i + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.computeVertexNormals();
    put(lacquer, paint(g, tone));
  };
  const high = color === '#16181b',
    roof = high ? 1.77 : 1.55,
    rear = high ? -1.78 : -1.27;
  shape(
    [
      [0.34, 0, 0, 0],
      [0.35, -2.14, 2.19, 0.85],
      [0.5, -2.35, 2.35, 0.96],
      [0.85, -2.31, 2.29, 0.95],
      [1.01, -2.2, 1.78, 0.91],
      [1.09, -1.92, 1.23, 0.89],
      [1.1, 0, 0, 0],
    ],
    color,
  );
  shape(
    [
      [1.05, -2.02, 1.37, 0.903],
      [roof - 0.08, rear, 0.54, 0.752],
      [roof - 0.04, 0, 0, 0],
    ],
    '#1d3444',
  );
  shape(
    [
      [roof - 0.086, rear - 0.02, 0.56, 0.768],
      [roof - 0.025, rear + 0.095, 0.48, 0.714],
      [roof, 0, 0, 0],
    ],
    color,
  );
  box(2.326, 0.5, 0, 0.04, 0.187, 1.16, '#1d222b', trim);
  box(-2.309, 0.74, 0, 0.04, 0.075, 1.41, '#af2233', trim);
  for (const side of [-1, 1]) {
    box(2.26, 0.776, 0.568 * side, 0.08, 0.086, 0.42, '#ddf2ff', trim);
    box(-0.04, 0.367, 0.906 * side, 2.28, 0.065, 0.06, '#262b30', trim);
    box(0.88, 1.032, side * 0.97, 0.22, 0.103, 0.244, color);
    for (const u of [-0.98, 0.08]) box(u, 0.936, 0.936 * side, 0.21, 0.036, 0.026, '#a4abb1', trim);
    for (const u of [-1.46, 1.48]) {
      for (const [r, v, depth, tone] of [
        [0.37, 0.907, 0.232, '#1a1e22'],
        [0.26, 1.023, 0.019, '#b1b4b6'],
        [0.2, 1.037, 0.016, '#34393e'],
        [0.091, 1.048, 0.015, '#d9d9d9'],
      ]) {
        const [x, z] = P(u, side * v),
          g = new T.CylinderGeometry(r, r, depth, 16).toNonIndexed();
        g.rotateX(Math.PI / 2);
        g.rotateY(ry);
        g.translate(x, y0 + 0.49, z);
        put(trim, paint(g, tone));
      }
    }
  }
}
