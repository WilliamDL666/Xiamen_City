// 静态建筑细部按表面合批。尺寸单位为米，box 以中心定位，标牌朝向局部 +Z。
import {freePix} from './freepix.js?v=1012';
export function finishKit(T, parent, name, base) {
  const group = new T.Group();
  group.name = name;
  parent.add(group);
  if (base) group.applyMatrix4(base);
  const buckets = new Map(),
    colors = new Map(),
    labels = new Map(),
    pi = Math.PI,
    tau = pi * 2;
  let atlas, g;
  function face(c, a, b, d, e, kind = 'stone', uv = null) {
    let B = buckets.get(kind);
    if (!B) {
      B = { p: [], c: [], u: [], idx: [] };
      buckets.set(kind, B);
    }
    if (!colors.has(c)) colors.set(c, new T.Color(c).toArray());
    const rgb = colors.get(c),
      start = B.p.length / 3;
    for (const v of [a, b, d]) {
      B.p.push(...v);
      B.c.push(...rgb);
    }
    B.idx.push(start, start + 1, start + 2);
    if (e) {
      B.p.push(...e);
      B.c.push(...rgb);
      B.idx.push(start, start + 2, start + 3);
    }
    if (uv) B.u.push(...uv);
  }
  function box(c, x, y, z, w, h, d, ry = 0, k) {
    const s = Math.sin(ry),
      t = Math.cos(ry),
      p = (i, j, l) => [x + (t * i * w + s * l * d) * 0.5, y + j * h * 0.5, z + (-s * i * w + t * l * d) * 0.5];
    const A = p(-1, -1, 1),
      B = p(1, -1, 1),
      C = p(1, 1, 1),
      D = p(-1, 1, 1),
      E = p(-1, -1, -1),
      F = p(1, -1, -1),
      G = p(1, 1, -1),
      H = p(-1, 1, -1);
    face(c, A, B, C, D, k);
    face(c, F, E, H, G, k);
    face(c, B, F, G, C, k);
    face(c, E, A, D, H, k);
    face(c, D, C, G, H, k);
    face(c, E, F, B, A, k);
  }
  function beam(c, a, b, r, k = 'metal', n = 5) {
    const v = new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u = new T.Vector3(Math.abs(v.y) > 0.95 ? 1 : 0, Math.abs(v.y) > 0.95 ? 0 : 1, 0).cross(v).normalize(),
      w = v.clone().cross(u);
    const pt = (q, i) =>
      new T.Vector3()
        .fromArray(q)
        .addScaledVector(u, r * Math.cos((i * tau) / n))
        .addScaledVector(w, r * Math.sin((i * tau) / n))
        .toArray();
    for (let i = 0; i < n; i++) face(c, pt(a, i), pt(a, i + 1), pt(b, i + 1), pt(b, i), k);
  }
  // 扫描椭圆截面，可作环廊、盘面和锥体。
  function ring(c, x, y, z, rx, rz, dr, h, k, n = 48, start = 0, arc = tau) {
    const pt = (i, j) => {
      let a = start + (i * arc) / n;
      return [x + (rx + j * dr) * Math.cos(a), y + h * j, z + (rz + j * dr) * Math.sin(a)];
    };
    for (let i = 0; i < n; i++)
      face(c, pt(i, 0), pt(i, 1), pt(i + 1, 1), Math.abs(rx) + Math.abs(rz) < 1e-6 ? null : pt(i + 1, 0), k);
  }
  function disk(c, x, y, z, r, h = 0, k, n = 36, rt = r) {
    if (h) ring(c, x, y, z, r, r, rt - r, h, k, n);
    ring(c, x, y + h, z, 0, 0, rt, 0, k, n);
  }
  function sign(title, sub, x, y, z, w, h, ry = 0, bg = '#1b3541', ink = '#ffefd0') {
    const key = [title, sub, bg, ink].join('|');
    if (!atlas) {
      atlas = document.createElement('canvas');
      atlas.width = atlas.height = 1536;
      g = atlas.getContext('2d');
    }
    if (!labels.has(key)) {
      if (labels.size >= 36) throw Error(name + ' 标牌图集已满');
      const i = labels.size;
      labels.set(key, i);
      g.save();
      g.translate((i % 3) * 512, Math.floor(i / 3) * 128);
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 128);
      g.strokeStyle = ink;
      g.globalAlpha = 0.55;
      g.lineWidth = 2;
      g.strokeRect(9, 8, 494, 112);
      g.globalAlpha = 1;
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'bold ' + (sub ? 55 : 69) + 'px "Microsoft YaHei",sans-serif';
      g.fillText(title, 256, sub ? 48 : 66, 456);
      if (sub) {
        g.font = '600 25px Arial,"Microsoft YaHei",sans-serif';
        g.fillText(sub, 256, 94, 460);
      }
      g.restore();
    }
    const i = labels.get(key),
      u = (i % 3) / 3,
      v = 1 - Math.floor(i / 3) / 12,
      U = u + 1 / 3 - 0.002,
      V = v - 1 / 12 + 0.002;
    const p = (t, a) => [x + Math.cos(ry) * w * t * 0.5, y + h * a * 0.5, z - Math.sin(ry) * w * t * 0.5];
    face(0xffffff, p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), 'sign', [
      u + 0.002,
      V,
      U,
      V,
      U,
      v - 0.002,
      u + 0.002,
      v - 0.002,
    ]);
  }
  function plant(x, y, z, r, h, palm = false) {
    if (palm) beam('#886449', [x, y, z], [x, y + h * 0.86, z], r * 0.068, 'stone', 8);
    for (let i = 0; i < (palm ? 16 : 30); i++) {
      const a = i * 2.4,
        s = Math.sin(a),
        c = Math.cos(a),
        p = (d, b, l) => [x + r * (d * c - b * s), y + h * l, z + r * (d * s + b * c)];
      const q = p(0.01, 0, palm ? 0.84 : 0),
        v = 0.5 + ((i * 13) % 17) / 33,
        w = palm ? 0.127 : 0.155;
      const m = p(v * 0.54, 0, palm ? 0.99 : v * 0.94),
        end = p(v, 0, palm ? 0.62 + v * 0.23 : 1.4 - v),
        col = ['#3a7255', '#659349', '#265f52', '#a1b360'][i % 4];
      for (let side of [-1, 1]) face(col, q, p(v * 0.53, w * side, palm ? 0.94 : v * 0.72), end, m);
    }
  }
  function finish() {
    let tris = 0;
    for (const [k, B] of buckets) {
      const geo = new T.BufferGeometry();
      geo.setIndex(B.idx);
      geo.setAttribute('position', new T.Float32BufferAttribute(B.p, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(B.c, 3));
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mat = { side: T.DoubleSide, vertexColors: true };
      let m;
      if (k === 'sign') {
        const map = new T.CanvasTexture(atlas);
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 4;
        freePix(map, '标牌图集');
        geo.setAttribute('uv', new T.Float32BufferAttribute(B.u, 2));
        m = new T.MeshBasicMaterial({ ...mat, map, toneMapped: false, side: T.FrontSide });
      } else if (k === 'lit') m = new T.MeshBasicMaterial({ ...mat, toneMapped: false });
      else if (k === 'glass')
        m = new T.MeshBasicMaterial({
          ...mat,
          transparent: true,
          opacity: 0.29,
          depthWrite: false,
          forceSinglePass: true,
        });
      else
        m = new T.MeshStandardMaterial({
          ...mat,
          roughness: k === 'metal' ? 0.28 : 0.68,
          metalness: k === 'metal' ? 0.26 : 0.025,
        });
      const mesh = new T.Mesh(geo, m);
      mesh.name = name + '_' + k;
      group.add(mesh);
      tris += B.idx.length / 3;
    }
    buckets.clear();
    const count = labels.size;
    labels.clear(); atlas = null;   // 图集传进显卡后会放掉：以后再写字就另起一张
    return { group, tris, calls: group.children.length, labels: count };
  }
  return { face, box, beam, ring, disk, plant, sign, finish };
}
