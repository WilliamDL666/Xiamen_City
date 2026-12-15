// 同一份地图数据，只替换绘制用的颜色、纹理和共享树网格。
export const refinedStreet = !/[?&]oldstreetfinish\b/.test(location.search);

// 树冠上部受光，底部和靠树干处颜色深。一次写入共享顶点，所有实例复用。
export function leafShade(T, g, y0, height, amount) {
  const p = g.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const n = Math.sin(x * 4.7 + y * 2.1 + z * 0.9) * Math.cos(z * 2.57 - y * 0.82);
    const t = Math.min(1, Math.max(0, (y - y0) / height)),
      a = 0.49 + 0.6 * t + 0.094 * n;
    p.setXYZ(i, x * (1 + n * amount), y + n * amount * 1.2, z * (1 + n * amount));
    c.push(a * (0.79 + t * 0.35), a, a * (1.22 - t * 0.24));
  }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
}

// 用一张带叶脉和裂隙的小图替代逐根建立的叶片。远景只需保留轮廓。
export function palmTexture(cv, ctex) {
  const [el, g] = cv(128, 384);
  g.translate(64, 384);
  g.scale(1, -1);
  for (let s of [-1, 1]) {
    for (let i = 0; i < 29; i++) {
      const t = i / 29,
        y = 12 + 331 * t,
        tip = 46 + 23 * Math.sin(t * Math.PI) - 17 * t;
      const w = s * (8 + 51 * Math.sin(0.19 + t * 2.94) ** 0.67) * (0.925 + 0.075 * Math.sin(i * 63 + s));
      g.fillStyle = ['#97ac62', '#486f43', '#82a958', '#588040', '#638e4b'][(i + (s + 1)) % 5];
      g.beginPath();
      g.moveTo(0, y);
      g.quadraticCurveTo(w * 0.7, y + 8, w, y + tip);
      g.quadraticCurveTo(w * 0.48, y + 16, 0, y + 10);
      g.fill();
    }
  }
  g.fillStyle = '#adba6c';
  g.beginPath();
  g.moveTo(-3, 0);
  g.lineTo(3, 0);
  g.lineTo(0, 384);
  g.fill();
  const texture = ctex(el, false);
  texture.anisotropy = 1;
  return texture;
}

export function archFrond(geometry, k, far) {
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getY(i) / 5,
      x = pos.getX(i);
    const height = (k % 3) * 0.82 - 0.24;
    pos.setXYZ(
      i,
      x * (far ? 0.45 + 0.53 * Math.sin(t * Math.PI) : 1),
      t * (height + 2.65) - 3.46 * t * t - Math.abs(x) * 0.3,
      t * (4.6 - 0.48 * (k % 3)),
    );
  }
}

// 一米一块的浅灰花岗岩路沿。侧面和顶面沿同一条路沿展开，纵缝穿过倒角。
export function graniteCurb(cv, ctex) {
  const [el, g] = cv(256, 128),
    image = g.createImageData(256, 128);
  let seed = 17;
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 256; x++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const grain = ((seed >>> 24) - 128) * 0.22,
        i = (y * 256 + x) * 4;
      const base = y < 64 ? 181 : 169 - (y - 64) * 0.93;
      const v = x < 2 ? 92 : base + grain + (x === 2 || y === 62 ? 22 : 0) - (y === 64 ? 18 : 0);
      image.data[i] = v + 3;
      image.data[i + 1] = v + 2;
      image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
  g.putImageData(image, 0, 0);
  return ctex(el);
}

// 地铁、地下室等开口按加载顺序追加。只需检测到与本地块相交的最后一个洞。
// 用外接圆的包围盒保守判断，跨地块的入口两边都保留，精确裁切仍由原着色器做。
export function chunkHoleCount(holes, x, z, size) {
  let checked = -1,
    count = 0;
  return {
    get value() {
      if (checked === holes.n.value) return count;
      checked = holes.n.value;
      count = 0;
      for (let i = checked - 1; i >= 0; i--) {
        const a = holes.A.value[i],
          b = holes.B.value[i];
        const r = Math.hypot(b.x, b.y) + 0.1;
        if (a.x + r < x || a.x - r > x + size || a.y + r < z || a.y - r > z + size) continue;
        count = i + 1;
        break;
      }
      return count;
    },
  };
}

// 烘焙共用网格，只做一次。保留树冠已有的顶点明暗，实例矩阵及商场清树标记不变。
function tintedPart(T, geometry, tint) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  g.deleteAttribute('uv');
  const pos = g.attributes.position,
    c = g.attributes.color;
  const rgb = new Float32Array(pos.count * 3);
  for (let k = 0; k < pos.count; k++) {
    rgb[k * 3] = tint.r * (c ? c.getX(k) : 1);
    rgb[k * 3 + 1] = tint.g * (c ? c.getY(k) : 1);
    rgb[k * 3 + 2] = tint.b * (c ? c.getZ(k) : 1);
  }
  g.setAttribute('color', new T.BufferAttribute(rgb, 3));
  return g;
}

export function treeBatch(T, merge, tree, bark, crown) {
  // 共用树冠材质，抵消它在树干处的底色。棕榈近景需要镂空贴图，单独保留。
  const tint = new T.Color(bark.r / crown.r, bark.g / crown.g, bark.b / crown.b);
  return merge([tintedPart(T, tree.bark, tint), tintedPart(T, tree.leaf, new T.Color(1, 1, 1))]);
}

export function lampBatch(T, merge, post, lens) {
  // 灯杆和灯罩共享一次绘制，单独标记灯罩的发光区域。
  return merge([tintedPart(T, post, new T.Color('#a6b0b1')), tintedPart(T, lens, new T.Color('#fff6dc'))]);
}

export function lampMaterial(T, night) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.54, metalness: 0.15 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLampNight = night;
    sh.fragmentShader =
      'uniform float uLampNight;\n' +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += step(.9,vColor.r)*uLampNight*vec3(3.,2.08,1.05);',
      );
  };
  m.customProgramCacheKey = () => 'streetLampLens';
  return m;
}

// 远景没有商铺分层，每条非退化边恰好生成一面墙。按外环和内院边数一次分配，
// 直接填 GPU 所需的交错数组，避免合块时六个 JS 数组反复扩容再拷贝到显存缓冲。
export function farWalls(T, buildings, atticEdges=0) {
  let edges = atticEdges;
  for (const b of buildings) {
    edges += b.p.length;
    if (b.hl) for (const r of b.hl) edges += r.length;
  }
  const stride = 15,
    data = new Float32Array(edges * 4 * stride);
  let offset = 0;
  function vertex(x, y, z, u, v, nx, nz, tint, bh, layer) {
    data[offset++] = x;
    data[offset++] = y;
    data[offset++] = z;
    data[offset++] = nx;
    data[offset++] = 0;
    data[offset++] = nz;
    data[offset++] = u;
    data[offset++] = v;
    data[offset++] = tint[0];
    data[offset++] = tint[1];
    data[offset++] = tint[2];
    data[offset++] = tint[3];
    data[offset++] = bh[0];
    data[offset++] = bh[1];
    data[offset++] = layer;
  }
  return {
    quad(ax, az, bx, bz, y0, y1, u0, u1, v0, v1, nx, nz, tint, bh, layer) {
      vertex(ax, y0, az, u0, v0, nx, nz, tint, bh, layer);
      vertex(bx, y1, bz, u1, v1, nx, nz, tint, bh, layer);
      vertex(bx, y0, bz, u1, v0, nx, nz, tint, bh, layer);
      vertex(ax, y1, az, u0, v1, nx, nz, tint, bh, layer);
    },
    finish(geo) {
      if (offset > data.length) throw new RangeError('远景墙面数量超过轮廓边数');
      const buf = new T.InterleavedBuffer(data.subarray(0, offset), stride);
      for (const [name, size, start] of [
        ['position', 3, 0],
        ['normal', 3, 3],
        ['uv', 2, 6],
        ['tint', 4, 8],
        ['bh', 2, 12],
        ['lay', 1, 14],
      ])
        geo.setAttribute(name, new T.InterleavedBufferAttribute(buf, size, start));
      return buf.count;
    },
  };
}
