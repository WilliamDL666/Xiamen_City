// 在仓库根运行。Node 22+，依赖 three@0.160.0，可将本文件复制到装好 three 的临时目录运行。
// 建模单位 cm。合并顶点色，输出米制、底部对齐、正面 +Z 的静态网格。
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { writeFileSync } from 'node:fs';
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const pi = Math.PI,
  half = pi / 2,
  V = (...v) => new T.Vector3(...v),
  tau = 2 * pi;
const ivory = 0xfff5dc,
  white = 0xfafafa,
  gold = 0xe8ae4c,
  silver = 0xbac6d2,
  coal = 0x202431,
  blue = 0x306a9f,
  teal = 0x288978,
  berry = 0xb93849,
  blush = 0xf3b1a6,
  wood = 0x915332,
  moss = 0x5e9c46,
  orange = 0xff9921;
const K = {},
  metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.32, roughness: 0.31 }),
  soft = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73 }),
  polish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34 });
let lo,
  parts,
  lights,
  lit = false;
function item(kind, name, f) {
  const root = (K[kind] ??= new T.Scene());
  for (lo of [false, true]) {
    parts = [];
    lights = [];
    f();
    let merge = (arr) => mergeVertices(mergeGeometries(arr), 1e-5);
    const geo = merge(parts);
    geo.computeBoundingBox();
    const min = geo.boundingBox.min.y;
    const adjust = (g) => g.translate(0, -min, 0).scale(0.01, 0.01, 0.01);
    const mesh = new T.Mesh(
      adjust(geo),
      kind === 'jewel' ? metal : ['cloth', 'book', 'sport'].includes(kind) ? soft : polish,
    );
    mesh.name = name + (lo ? '_lo' : '');
    if (lights.length) {
      const screen = new T.Mesh(
        adjust(merge(lights)),
        new T.MeshStandardMaterial({ vertexColors: true, emissive: 0x224075 }),
      );
      screen.name = mesh.name + '_light';
      mesh.add(screen);
    }
    root.add(mesh);
  }
}
function put(g, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
  let rgb = new T.Color(col).toArray(),
    a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set(rgb, i);
  g.setAttribute('color', new T.BufferAttribute(a, 3));
  (lit ? lights : parts).push(g);
}
function box(c, x, y, z, w, h, d, r = 0, rz = 0, rx = 0, ry = 0) {
  put(!lo && r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
}
function cyl(c, x, y, z, r, h, b = r, rx = 0, rz = 0, n = 18) {
  put(new T.CylinderGeometry(r, b, h, lo ? 7 : n), c, x, y, z, rx, 0, rz);
}
function oval(c, x, y, z, w, h = w, d = w, rz = 0) {
  put(new T.SphereGeometry(1, lo ? 7 : 11, lo ? 4 : 7).scale(w, h, d), c, x, y, z, 0, 0, rz);
}
function hoop(c, x, y, z, r, t, rx = 0, ry = 0, rz = 0, arc = tau) {
  put(new T.TorusGeometry(r, t, lo ? 3 : 5, lo ? 9 : 20, arc), c, x, y, z, rx, ry, rz);
}
function lathe(c, p, x = 0, y = 0, z = 0) {
  put(
    new T.LatheGeometry(
      p.map(([r, h]) => new T.Vector2(r, h)),
      lo ? 7 : 20,
    ),
    c,
    x,
    y,
    z,
  );
}
function wire(c, r, ...p) {
  put(
    new T.TubeGeometry(
      new T.CatmullRomCurve3(p.map((v) => V(...v))),
      lo ? 4 : Math.max(10, p.length * 2),
      r,
      lo ? 3 : 5,
    ),
    c,
  );
}
function line(c, r, p, q) {
  const a = V(...p),
    b = V(...q),
    v = b.clone().sub(a),
    g = new T.CylinderGeometry(r, r, v.length(), lo ? 4 : 7);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()));
  put(g, c, ...a.lerp(b, 0.5).toArray());
}
const detail = (f) => {
  if (!lo) f();
};
const sides = (f) => {
  f(-1);
  f(1);
};
const colors = [gold, silver, 0xe39a77, 0x59606d],
  gems = [0x7edaff, 0xb82247, 0x29bd90, 0xe1dbff];
function jewel(c, x, y, z, r) {
  put(new T.OctahedronGeometry(r), c, x, y, z);
  detail(() => {
    cyl(c, x, y + 0.27 * r, z, 0.54 * r, 0.47 * r, 0.88 * r, 0, 0, 8);
    oval(white, x - 0.2 * r, y + 0.46 * r, z + 0.47 * r, 0.13 * r);
  });
}
function watch(i, smart = false) {
  const band = [0x4f3029, 0x193f4d, berry, coal][i],
    metal = colors[i],
    face = [ivory, 0x153849, 0x3d2933, coal][i];
  box(band, 0, 0.35, 0, 2.2, 0.54, 16, 0.26);
  if (smart) {
    box(silver, 0, 0.71, 0, 4, 0.84, 4.6, 0.7);
    box(coal, 0, 1.16, 0, 3.84, 0.28, 4.4, 0.28);
  } else {
    cyl(metal, 0, 0.76, 0, 2.35, 0.91);
    cyl(face, 0, 1.25, 0, 2.03, 0.12);
  }
  detail(() => {
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6;
      box(metal, 1.68 * Math.sin(a), 1.34, 1.68 * Math.cos(a), 0.1, 0.1, j % 3 ? 0.22 : 0.42, 0, 0, 0, a);
    }
    line(smart ? white : gold, 0.08, [0, 1.45, 0], [1.14, 1.45, -0.65]);
    line(smart ? blush : berry, 0.07, [0, 1.47, 0], [-0.93, 1.47, -0.45]);
    cyl(gold, 0, 1.53, 0, 0.15, 0.12);
    cyl(metal, 2.39, 0.74, 0, 0.23, 0.35, 0.23, 0, half);
    for (let j = 0; j < 5; j++) {
      cyl(coal, 0, 0.64, 3 + j, 0.11, 0.05);
      box(metal, 0, 0.63, -3.1 - j, 2.13, 0.15, 0.14);
    }
    sides((s) => box(gold, s * 0.94, 0.62, 0, 0.04, 0.04, 15.7));
  });
}
for (let i = 0; i < 4; i++) {
  item('jewel', 'ring' + (i + 1), () => {
    let c = colors[i];
    hoop(c, 0, 1.15, 0, 1.05, 0.15 + i * 0.035);
    if (i === 2) hoop(gold, 0, 1.15, 0.28, 1.05, 0.09);
    if (i !== 3) jewel(gems[i], 0, 2.42, 0, 0.52 - i * 0.07);
    detail(() => {
      for (let j = -4; j <= 4; j++) {
        let a = j * 0.23;
        oval(i === 3 ? ivory : c, Math.sin(a) * 1.1, 1.15 + Math.cos(a) * 1.1, 0.17, 0.108);
      }
    });
  });
  item('jewel', 'watch' + (i + 1), () => watch(i));
}
for (let i = 0; i < 3; i++)
  item('jewel', 'necklace' + (i + 1), () => {
    let c = colors[i],
      path = [];
    for (let j = 0; j <= 24; j++) {
      let a = (tau * j) / 24;
      path.push([7 * Math.sin(a), 11 + 9 * Math.cos(a), 0]);
      if (i === 2 && !lo) oval(ivory, ...path[j], 0.48);
    }
    wire(c, 0.18, ...path);
    hoop(c, 0, 1.9, 0, 0.6, 0.17);
    if (i === 1) {
      hoop(gold, 0, 0.5, 0, 1, 0.24);
      oval(white, 0, 0.46, 0, 0.47);
    } else jewel(gems[i], 0, 0.58, 0, 1.14);
  });
item('jewel', 'earrings', () =>
  sides((s) => {
    hoop(gold, 1.45 * s, 2, 0, 0.83, 0.135);
    oval(ivory, 1.45 * s, 0.68, 0, 0.54, 0.69, 0.54);
    detail(() => jewel(gems[0], 1.45 * s, 2.75, 0, 0.35));
  }),
);
item('jewel', 'velvet_tray', () => {
  box(gold, 0, 0.9, 0, 34, 1.8, 23, 0.8);
  box(0x4a1832, 0, 1.84, 0, 33, 0.7, 22, 0.32);
  detail(() => {
    for (let x = -14; x <= 14; x += 4) box(0x681f3b, x, 2.2, 0, 3.8, 1.4, 21, 0.65);
  });
});
item('jewel', 'ring_stand', () => {
  cyl(coal, 0, 0.6, 0, 3, 1.2);
  cyl(gold, 0, 1.2, 0, 3, 0.2);
  cyl(0x283438, 0, 3.6, 0, 0.25, 4.8, 1.45);
});
item('jewel', 'necklace_stand', () => {
  lathe(coal, [
    [0, 0],
    [7, 0],
    [7, 1],
    [5, 3],
    [5, 6],
    [11, 15],
    [10, 18],
    [5, 21],
    [4.6, 26],
    [0, 26],
  ]);
  detail(() => cyl(gold, 0, 1, 0, 7, 0.32));
});
item('jewel', 'watch_pillow', () => {
  box(0x432c34, 0, 2.5, 0, 7, 5, 8, 2.4);
  detail(() => sides((s) => box(gold, s * 3.25, 2.5, 0, 0.14, 3, 6, 0.05)));
});
// 针织品和成衣
for (const [k, swatches] of Object.entries({
  tee: [0xfce9cd, 0xcf6460, 0x3e8079],
  sweater: [0xc19264, 0x763e47, 0x537389],
  jeans: [0x273957, 0x49759b, 0x749bb5],
})) {
  swatches.forEach((c, i) =>
    item('cloth', k + (i + 1), () => {
      let h = k === 'sweater' ? 6 : 4.5;
      box(c, 0, h * 0.5, 0, 30, h, 24, h * 0.42);
      detail(() => {
        const trim = new T.Color(c).multiplyScalar(0.58);
        box(trim, 0, h * 0.48, 11.93, 26, 0.23, 0.2);
        if (k === 'jeans') {
          box(trim, 0, h, -8, 29, 0.32, 3);
          sides((s) => {
            box(trim, s * 7.6, h, 0.4, 10, 0.3, 9, 0.14);
            box(c, s * 7.6, h + 0.2, 0.4, 9.3, 0.3, 8.3, 0.13);
            box(gold, s * 10, h + 0.45, -8, 2.7, 0.4, 3.2);
          });
          box(trim, 0, h, 1, 0.27, 0.2, 19);
        } else {
          oval(trim, 0, h, -7, 5, 0.42, 3.7);
          hoop(c, 0, h + 0.29, -7, 4.2, 0.55, half);
          box(ivory, 0, h + 0.85, -9, 3, 0.15, 1.75);
          sides((s) => box(trim, 12 * s, h, -8, 0.22, 0.25, 7, 0, 0, 0, -0.7 * s));
          if (k === 'sweater') for (let j = -12; j <= 12; j++) box(trim, j, h, 9, 0.32, 0.21, 3);
        }
      });
    }),
  );
}
function hanger(y) {
  sides((s) => line(wood, 0.86, [0, y, 0], [s * 21, y - 6, 0]));
  line(wood, 0.64, [-21, y - 6, 0], [21, y - 6, 0]);
  hoop(silver, 0, y + 3, 0, 2.4, 0.34, 0, 0, -1, 4.8);
}
item('cloth', 'hanger', () => hanger(6));
function top(c, coat, jersey = false) {
  hanger(68);
  box(c, 0, 32, 0, 39, 62, 6, 2.4);
  sides((s) => {
    box(c, s * 23, coat ? 37 : 54, 0, 12, coat ? 52 : 18, 6, 2, s * (coat ? 0.15 : 0.52));
    detail(() => {
      box(ivory, s * 4.7, 61, 3.2, 5, 8, 1, 0.38, s * 0.74);
      box(coat ? wood : ivory, coat ? s * 26 : s * 27, coat ? 12 : 47, 0, 11, 2, 6.3, 0.7, s * (coat ? 0.15 : 0.52));
    });
  });
  detail(() => {
    if (!jersey) {
      box(ivory, 0, 31, 3.15, 0.45, 58, 0.3);
      for (let j = 0; j < 6; j++) oval(gold, 1.3, 10 + 9 * j, 3.45, 0.57);
      box(coat ? wood : ivory, 10, coat ? 18 : 46, 3.35, 10, 2, 0.6);
    } else {
      sides((s) => box(ivory, s * 15, 31, 3.2, 2, 56, 0.3));
      box(ivory, 0, 42, 3.3, 5, 17, 0.4);
    }
  });
}
item('cloth', 'shirt', () => top(0x81abba, false));
item('cloth', 'coat', () => top(0xb27745, true));
item('cloth', 'skirt', () => {
  hanger(53);
  put(new T.CylinderGeometry(16, 30, 45, lo ? 8 : 24).scale(1, 1, 0.44), berry, 0, 22.5, 0);
  box(coal, 0, 45, 0, 33, 4, 13, 1.9);
  detail(() => {
    for (let i = -6; i <= 6; i++) {
      let a = i * 0.23;
      line(blush, 0.35, [16 * Math.sin(a), 44, 7.2 * Math.cos(a)], [30 * Math.sin(a), 0, 13.3 * Math.cos(a)]);
    }
  });
});
for (const full of [true, false])
  item('cloth', full ? 'mannequin' : 'torso', () => {
    cyl(coal, 0, 1.8, 0, 22, 3.6);
    const y = full ? 94 : 36;
    if (!full) cyl(gold, 0, 19, 0, 2, 34);
    put(
      new T.LatheGeometry(
        [
          [0, 0],
          [17, 0],
          [19, 9],
          [14, 22],
          [20, 43],
          [20, 50],
          [6, 56],
          [6, 64],
          [0, 64],
        ].map((p) => new T.Vector2(...p)),
        lo ? 7 : 18,
      ).scale(1, 1, 0.64),
      ivory,
      0,
      y,
      0,
    );
    if (full) {
      oval(ivory, 0, y + 73, 0, 9, 12, 10);
      sides((s) => {
        line(ivory, 7.3, [s * 10, y + 3, 0], [s * 11, 46, 1]);
        line(ivory, 5.4, [s * 11, 47, 1], [s * 11, 9, 0]);
        oval(ivory, s * 11, 7, 4, 5.4, 5, 11);
        line(ivory, 4.5, [s * 18, y + 48, 0], [s * 25, y - 5, 2]);
        oval(ivory, s * 25, y - 8, 3, 4, 8, 3);
      });
    }
  });

// 鞋底和鞋面沿鞋长分段放样，鞋跟、足弓、鞋尖有独立截面。
const shoes = [
  ['runner', 0x298993, 0xffb62f],
  ['runner', 0xe25835, ivory],
  ['runner', 0x384361, 0x82dbe1],
  ['court', 0x3b61b0, white],
  ['court', berry, coal],
  ['court', ivory, 0x2f8465],
  ['skate', coal, ivory],
  ['skate', 0xc79769, 0x38283e],
];
shoes.forEach(([k, c, trim], i) =>
  item('sport', k + (i + 1), () => {
    const tall = k === 'court',
      flat = k === 'skate',
      a = tall ? 15 : flat ? 8 : 10;
    function loft(color, rows) {
      let pos = [],
        ix = [],
        n = lo ? 6 : 12;
      rows.forEach(([x, w, b, h], j) => {
        for (let t = 0; t < n; t++) {
          let p = (tau * t) / n;
          pos.push(x, b + (h * (1 + Math.sin(p))) / 2, w * Math.cos(p));
          if (j) {
            let u = (j - 1) * n + t,
              v = (j - 1) * n + ((t + 1) % n);
            ix.push(u, u + n, v, v, u + n, v + n);
          }
        }
      });
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
      put(g, color);
    }
    const rows = [
      [-14, 0, 1, 0.1],
      [-13, 3, 0.4, 3],
      [-10, 4.8, 0, 3.3],
      [-5, 4.7, 0.2, 3.1],
      [0, 4.3, flat ? 0 : 0.55, 2.8],
      [6, 5.4, 0, 2.6],
      [10, 5, 0, 2.7],
      [13, 3.4, 0.6, 2.3],
      [14, 0, 2, 0.1],
    ];
    loft(white, rows);
    loft(
      c,
      rows.map(([x, w, b, h], j) => [x, w * 0.96, b + h * 0.55, [0, a * 0.72, a, a * 0.91, a * 0.68, 4.6, 4, 2, 0][j]]),
    );
    oval(coal, -7, a + 1, 0, 4, 0.75, 3.15);
    detail(() => {
      for (let j = 0; j < 5; j++)
        line(
          white,
          0.21,
          [-1.4 + 1.6 * j, a * 0.78 + 2 - ((a * 0.78 - 4) * j) / 4, -2.1],
          [-1 + 1.6 * j, a * 0.78 + 2 - ((a * 0.78 - 4) * j) / 4, 2.1],
        );
      sides((s) => {
        wire(trim, 0.39, [-11, 4, s * 4.25], [-4, 5, s * 4.56], [0, 3.8, s * 4.31], [6, 3.1, s * 5]);
        line(trim, 0.48, [-5, 4, s * 4.5], [-2, a * 0.7, s * 3.6]);
        line(coal, 0.19, [5, 1.1, s * 5], [10, 1, s * 4.6]);
      });
      for (let j = -11; j <= 11; j += 2) box(coal, j, 0.31 + (Math.abs(j) < 4 ? 0.36 : 0), 0, 1.1, 0.45, 7, 0.14);
      box(trim, -12.5, a - 0.5, 0, 1, 3, 1.7, 0.42);
    });
  }),
);
item('sport', 'basketball', () => {
  oval(0xce5825, 0, 12, 0, 12);
  detail(() => {
    for (let a = 0; a < 4; a++) hoop(coal, 0, 12, 0, 12, 0.21, a === 3 ? half : 0, (a * pi) / 3);
  });
});
item('sport', 'football', () => {
  oval(white, 0, 11, 0, 11);
  detail(() => {
    let v = new T.IcosahedronGeometry(11, 0).attributes.position;
    let seen = new Set();
    for (let i = 0; i < v.count; i++) {
      let u = V().fromBufferAttribute(v, i);
      if (seen.has(u.toArray().join())) continue;
      seen.add(u.toArray().join());
      let g = new T.CylinderGeometry(2.9, 3.6, 0.55, 5);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), u.clone().normalize()));
      u.multiplyScalar(0.989);
      put(g, coal, u.x, 11 + u.y, u.z);
    }
  });
});
item('sport', 'jersey', () => top(berry, false, true));
item('sport', 'shoebox', () => {
  box(orange, 0, 6, 0, 34, 12, 22, 0.5);
  box(coal, 0, 12, 0, 35, 3, 23, 0.4);
  detail(() => {
    box(ivory, -9, 6, 11.1, 10, 6, 0.3);
    for (let i = 0; i < 12; i++) box(coal, -13 + i * 0.62, 6, 11.3, 0.1 + 0.1 * (i % 3), 3, 0.1);
  });
});
const covers = [0x324565, 0xb8463c, 0x377a6a, 0xd99b3e, 0x96657e];
covers.forEach((c, i) =>
  item('book', 'spine' + (i + 1), () => {
    const w = 2 + i * 0.6,
      h = 22 + i;
    box(c, 0, h / 2, 0, w, h, 16, 0.36);
    detail(() => {
      box(ivory, 0, h / 2, -0.31, w - 0.32, h - 0.46, 15.7);
      for (const y of [2, 2.6, h - 2.3, h - 3]) box(gold, 0, y, 8.01, w * 0.92, 0.14, 0.09);
      for (let j = 0; j < 4; j++) box(ivory, 0, h - 6 - j, 8.06, w * (j === 3 ? 0.25 : 0.48), 0.44, 0.1);
      box(blush, 0, 5, 8.06, 0.93, 0.93, 0.1, 0, 0.78);
    });
  }),
);
item('book', 'stack', () => {
  for (let i = 0; i < 4; i++) {
    box(covers[i], 0, 1.5 + i * 3, 0, 18, 3, 23, 0.28, 0, 0, 0.08 * i);
    detail(() => box(ivory, 0, 1.5 + i * 3, 0.3, 17.7, 2.45, 22.8, 0, 0, 0, 0.08 * i));
  }
});
item('book', 'magazine', () => {
  box(teal, 0, 14, 0, 20, 28, 1, 0.18);
  detail(() => {
    cyl(gold, 3, 16, 0.57, 5, 0.12, 5, half);
    box(blue, 0, 6, 0.7, 20, 12, 0.2);
    for (let i = 0; i < 4; i++) box(ivory, -4, 24 - i * 1.5, 0.61, 9 - i, 0.6, 0.2);
  });
});
item('book', 'bookend', () => {
  box(gold, 0, 0.4, 0, 12, 0.8, 15, 0.25);
  box(teal, -5.6, 8, 0, 0.8, 16, 15, 0.24);
  detail(() => line(gold, 0.46, [-5, 14, 7], [5, 1, 7]));
});
// 消费电子，发光屏单独保留 emissive 材质
for (let i = 0; i < 4; i++)
  item('digital', i === 3 ? 'tablet' : 'phone' + (i + 1), () => {
    const w = [7.1, 7.6, 8, 18][i],
      h = [14.4, 15.1, 16, 24][i];
    box([coal, silver, blue, silver][i], 0, 0.45, 0, w, 0.9, h, 0.43);
    lit = !lo;
    box([blue, teal, 0x6a49b1, 0x304795][i], 0, 0.93, 0, w - 0.56, 0.1, h - 0.64, 0.05);
    lit = false;
    detail(() => {
      cyl(blush, 0, 1.02, -1, w * 0.34, 0.07);
      cyl(0x488bbe, w * 0.08, 1.08, 0.4, w * 0.32, 0.05);
      box(coal, 0, 1.03, -h * 0.45, 1.6, 0.1, 0.39, 0.05);
      for (let j = 0; j < 4; j++)
        box([white, orange, moss, berry][j], w * (j - 1.5) * 0.2, 1.07, h * 0.36, w * 0.13, 0.12, w * 0.13, 0.06);
      box(silver, w / 2, 0.44, 1, 0.18, 0.3, 2.2, 0.08);
    });
  });
item('digital', 'laptop', () => {
  box(silver, 0, 0.8, 0, 34, 1.6, 23, 0.7);
  box(coal, 0, 12, -12, 34, 22, 0.92, 0.38, 0, -0.09);
  lit = !lo;
  box(blue, 0, 12, -11.48, 32, 20, 0.17, 0, 0, -0.09);
  lit = false;
  detail(() => {
    box(coal, 0, 1.63, -3, 29, 0.1, 12);
    for (let x = -6; x <= 6; x++)
      for (let y = 0; y < 5; y++) box(0x495363, x * 2.13, 1.73, -7.4 + y * 2.15, 1.9, 0.15, 1.85);
    box(0x8f9ba7, 0, 1.65, 7, 11, 0.13, 6, 0.06);
    box(0x99d7f9, 0, 7, -10.85, 32, 9, 0.1, 0, 0, -0.09);
    cyl(0xffd26f, 7, 14, -11.38, 4, 0.2, 4, half - 0.09);
    for (let i = 0; i < 4; i++) box(ivory, -12, 19 - i * 2, -11.73 + i * 0.18, 2, 1.5, 0.12, 0, 0, -0.09);
  });
});
item('digital', 'headphones', () => {
  hoop(coal, 0, 9, 0, 9, 1, 0, 0, 0, pi);
  sides((s) => {
    box(silver, s * 9, 7, 0, 1, 6, 2, 0.5);
    oval(coal, s * 8, 4, 0, 2.4, 4.3, 4);
    detail(() => cyl(blue, s * 10, 4, 0, 2.8, 0.49, 2.8, 0, half));
  });
});
item('digital', 'smartwatch', () => watch(3, true));
item('digital', 'charger', () => {
  box(white, 0, 2, 0, 4, 4, 4, 1);
  sides((s) => box(silver, s * 0.71, 2, -2.9, 0.23, 1, 2));
  detail(() => box(coal, 0, 2, 2, 1.5, 0.49, 0.16, 0.08));
});
item('digital', 'stand', () => {
  box(silver, 0, 0.4, 0, 10, 0.8, 9, 0.4);
  box(silver, 0, 5, -2, 6, 10, 0.6, 0.2, 0, -0.27);
  box(coal, 0, 1.5, 1, 7, 1, 3, 0.34);
});
for (let i = 0; i < 4; i++)
  item('beauty', 'perfume' + (i + 1), () => {
    const c = [0xe5a695, 0x6da2a6, 0xb792cc, 0xe29136][i];
    if (i % 2) box(c, 0, 4, 0, 6.7, 8, 4, i === 1 ? 0.6 : 1.88);
    else oval(c, 0, 4, 0, i === 0 ? 4 : 3.1, 4, 2.8);
    cyl(gold, 0, 8, 0, 1.15, 1.2);
    if (i === 1) box(coal, 0, 9.56, 0, 3, 2.4, 2.6, 0.28);
    else cyl(i === 3 ? gold : coal, 0, 9.53, 0, 1.68, 2.1);
    detail(() => {
      let z = i % 2 ? 2.08 : 2.83;
      box(ivory, 0, 4, z, 3.2, 3.18, 0.16, 0.07);
      box(gold, 0, 4.47, z + 0.11, 0.94, 0.94, 0.12, 0, 0.78);
      box(coal, 0, 3.4, z + 0.11, 2, 0.16, 0.12);
      cyl(gold, 0, 9, 0, 1.74, 0.16);
      cyl(gold, 0, 0.46, 0, 2, 0.42);
    });
  });
item('beauty', 'lipstick', () => {
  cyl(coal, 0, 2.6, 0, 1.2, 5.2);
  cyl(gold, 0, 6.2, 0, 1.04, 2.3);
  cyl(berry, 0, 8, 0, 0.83, 2.18);
  detail(() => {
    cyl(gold, 0, 4.7, 0, 1.23, 0.31);
    oval(berry, 0, 9, 0, 0.81, 0.51, 0.85, -0.52);
  });
});
item('beauty', 'cream', () => {
  cyl(ivory, 0, 2, 0, 4, 4, 3.65);
  cyl(gold, 0, 4, 0, 4, 0.34);
  cyl(blush, 0, 4.83, 0, 4, 1.4);
  detail(() => box(gold, 0, 2, 3.91, 2.4, 0.67, 0.1));
});
item('beauty', 'serum', () => {
  lathe(wood, [
    [0, 0],
    [2, 0],
    [2, 5],
    [1, 6],
    [1, 7],
    [0, 7],
  ]);
  cyl(gold, 0, 7, 0, 1.3, 1.8);
  oval(white, 0, 8.5, 0, 0.72, 1.4, 0.72);
  detail(() => cyl(ivory, 0, 3, 0, 2.03, 3));
});
item('beauty', 'powder', () => {
  cyl(coal, 0, 0.7, 0, 4, 1.4);
  cyl(blush, 0, 1.4, 0, 3.6, 0.14);
  cyl(gold, 0, 5, -4, 4, 0.64, 4, half);
  detail(() => cyl(silver, 0, 5, -3.65, 3.6, 0.2, 3.6, half));
});
item('beauty', 'brush', () => {
  cyl(coal, 0, 5, 0, 0.74, 10, 0.52);
  cyl(gold, 0, 11, 0, 1.3, 3, 0.75);
  oval(wood, 0, 14, 0, 1.79, 2.64, 1.79);
  detail(() => oval(0xd49674, 0, 15.3, 0, 1.61, 1.54, 1.61));
});
item('beauty', 'mirror', () => {
  cyl(gold, 0, 0.45, 0, 6, 0.9);
  cyl(gold, 0, 7, 0, 0.48, 14);
  cyl(silver, 0, 19, 0, 8, 0.56, 8, half);
  hoop(gold, 0, 19, 0, 8, 0.5);
  detail(() => box(white, -3, 21, 0.31, 0.62, 8, 0.1, 0, -0.55));
});

function label(y, z) {
  detail(() => {
    box(ivory, 0, y, z, 4, 4, 0.21, 0.09);
    cyl(orange, 0, y + 0.5, z + 0.15, 1.1, 0.17, 1.1, half);
    box(teal, 0, y - 1, z + 0.22, 2.6, 0.28, 0.14);
  });
}
item('market', 'bottle', () => {
  lathe(0x81c6c0, [
    [0, 0],
    [3, 0],
    [3.2, 2],
    [3, 14],
    [1.5, 17],
    [1.4, 20],
    [0, 20],
  ]);
  cyl(blue, 0, 20, 0, 1.62, 1.7);
  cyl(teal, 0, 9, 0, 3.16, 8);
  label(9, 3.16);
});
item('market', 'can', () => {
  cyl(berry, 0, 6, 0, 3.25, 12);
  sides((s) => cyl(silver, 0, 6 + s * 5.92, 0, 3.32, 0.41));
  label(6, 3.32);
  detail(() => hoop(coal, 0, 12.21, 0.4, 0.71, 0.23, half));
});
item('market', 'snacks', () => {
  box(orange, 0, 10, 0, 13, 19, 6, 2.85);
  sides((s) => box(berry, 0, 10 + s * 9, 0, 13.6, 2, 1, 0.4));
  detail(() => {
    oval(ivory, 0, 11, 3, 4, 4, 0.34);
    for (let i = 0; i < 3; i++) oval(gold, i * 2 - 2, 11, 3.5, 1, 1.85, 0.28, -0.4);
  });
});
item('market', 'noodles', () => {
  cyl(berry, 0, 5, 0, 6.5, 10, 4.5);
  cyl(ivory, 0, 10, 0, 6.8, 0.44);
  label(5, 5.77);
  detail(() => {
    cyl(orange, 0, 10.3, 0, 6, 0.16);
    hoop(ivory, 0, 10.4, 0, 4, 0.24, half);
  });
});
item('market', 'milk', () => {
  box(ivory, 0, 8, 0, 8, 16, 8, 0.24);
  box(blue, 0, 3, 0, 8.06, 6, 8.06);
  sides((s) => box(blue, 0, 17.5, s * 2, 8, 0.22, 5, 0, 0, 0.65 * s));
  box(ivory, 0, 19.6, 0, 8, 1.4, 0.4);
  label(10, 4);
});
function leaf(c, x, y, z, a, s = 1) {
  oval(c, x, y, z, 1.35 * s, 3 * s, 0.53 * s, a);
}
item('market', 'apple', () => {
  oval(berry, 0, 4, 0, 4.2, 3.9, 4.2);
  detail(() => {
    sides((s) => oval(0xd33933, s * 1.3, 5, 0, 2.82, 2.92, 3.47));
    line(wood, 0.23, [0, 7, 0], [0.45, 9, 0]);
    leaf(moss, -1, 8.4, 0, 1.2, 0.58);
  });
});
item('market', 'orange', () => {
  oval(orange, 0, 4, 0, 4.38, 4, 4.38);
  detail(() => cyl(moss, 0, 8, 0, 0.64, 0.31, 0.92));
});
item('market', 'banana', () => {
  for (let i = -1; i <= 1; i++) {
    wire(gold, 1.45, [-8, 6, 0], [-5, 2.9, i * 2], [-1, 1.5, i * 2.9], [5, 2.1, i * 2.6], [9, 5, i * 2.3]);
    detail(() => oval(wood, 9, 5, i * 2.3, 0.47));
  }
  line(moss, 0.74, [-8, 6, 0], [-9, 8, 0]);
});
item('market', 'grapes', () => {
  if (lo) oval(0x614178, 0, 6, 0, 5, 6, 5);
  else
    for (let j = 0; j < 5; j++)
      for (let i = 0; i <= j; i++) {
        let a = (i * tau) / (j + 1) + j;
        oval(j % 2 ? 0x694990 : 0x493273, j * 0.83 * Math.cos(a), 1.57 + j * 2, j * 0.83 * Math.sin(a), 1.71);
      }
  leaf(moss, 1, 11, 0, -0.98);
});
item('market', 'watermelon', () => {
  oval(0x69a94a, 0, 11, 0, 12, 11, 12);
  detail(() => {
    for (let i = 0; i < 9; i++) {
      const a = (i * tau) / 9;
      let p = [];
      for (let j = 0; j < 9; j++) {
        let b = 0.12 + j * 0.36;
        p.push([12 * Math.cos(a) * Math.sin(b), 11 + 11 * Math.cos(b), 12 * Math.sin(a) * Math.sin(b)]);
      }
      wire(0x296342, 0.39, ...p);
    }
  });
});
item('market', 'carrot', () => {
  cyl(orange, 0, 8, 0, 2.45, 16, 0.24);
  for (let i = -1; i <= 1; i++) leaf(moss, i, 17, 0, -i * 0.52);
});
item('market', 'lettuce', () => {
  oval(0xa6ca56, 0, 6, 0, 6, 6, 6);
  detail(() => {
    for (let i = 0; i < 9; i++) {
      let a = (i * tau) / 9;
      oval(i % 2 ? moss : 0x87b92f, 5 * Math.cos(a), 5, 5 * Math.sin(a), 2.83, 5.3, 2.83, 0.36 * Math.cos(a));
    }
  });
});
item('market', 'basket', () => {
  box(berry, 0, 1, 0, 38, 2, 25, 1);
  sides((s) => {
    box(berry, 0, 18, 12 * s, 38, 3, 1.5);
    box(berry, 18.3 * s, 10, 0, 1.5, 19, 25);
    box(coal, 0, 19, 11 * s, 37, 1.7, 1.8, 0.6);
    if (lo) box(berry, 0, 9, 12 * s, 38, 16, 1);
    else for (let j = -5; j <= 5; j++) box(berry, j * 3, 9, 12 * s, 1.5, 16, 1.2, 0.37);
  });
});
// 陶瓷有内壁、圈足、釉色边线
item('tableware', 'bowl', () => {
  lathe(ivory, [
    [0, 0],
    [4, 0],
    [4, 1],
    [6, 2],
    [8, 5],
    [9, 8],
    [8.5, 8],
    [7.3, 5.2],
    [5.6, 2.7],
    [3, 1.85],
    [0, 1.85],
  ]);
  detail(() => {
    hoop(blue, 0, 8, 0, 8.81, 0.27, half);
    hoop(blue, 0, 6.9, 0, 8.65, 0.14, half);
  });
});
item('tableware', 'plate', () => {
  lathe(white, [
    [0, 0],
    [7, 0],
    [11, 1.2],
    [12, 2.1],
    [11.7, 2.4],
    [7, 1],
    [0, 1],
  ]);
  detail(() => hoop(gold, 0, 2.3, 0, 11.76, 0.18, half));
});
item('tableware', 'cup', () => {
  lathe(teal, [
    [0, 0],
    [3.5, 0],
    [4, 9],
    [3.6, 9],
    [3, 1],
    [0, 1],
  ]);
  hoop(teal, 4.2, 5, 0, 2.63, 0.65);
  detail(() => hoop(gold, 0, 9, 0, 3.82, 0.23, half));
});
item('tableware', 'chopsticks', () =>
  sides((s) => {
    cyl(wood, 0.54 * s, 0.42, 0, 0.42, 24, 0.18, half);
    detail(() => cyl(gold, 0.54 * s, 0.42, 8, 0.43, 0.88, 0.43, half));
  }),
);
item('tableware', 'spoon', () => {
  oval(silver, 0, 0.66, 6, 2, 0.61, 3);
  box(silver, 0, 0.7, -2, 1, 0.32, 12, 0.16);
  detail(() => oval(0x7a93ab, 0, 1, 6, 1.59, 0.32, 2.53));
});
item('tableware', 'teapot', () => {
  lathe(0x994633, [
    [0, 0],
    [4, 0],
    [7, 3],
    [7, 7],
    [4, 10],
    [0, 10],
  ]);
  hoop(wood, 7, 6, 0, 4, 0.78);
  wire(0x994633, 1.3, [-5, 4, 0], [-8, 5, 0], [-10, 9, 0], [-12, 10, 0]);
  cyl(wood, 0, 10, 0, 3, 1.35, 4.41);
  oval(gold, 0, 11.35, 0, 1.09);
  detail(() => hoop(gold, 0, 9.6, 0, 4.28, 0.22, half));
});
item('tableware', 'tray', () => {
  box(wood, 0, 1, 0, 42, 2, 30, 0.9);
  box(0xc58455, 0, 2, 0, 40, 0.35, 28);
  sides((s) => {
    box(wood, 0, 2, 14.7 * s, 42, 2, 0.8, 0.39);
    box(wood, 20.65 * s, 2, 0, 0.8, 2, 30, 0.39);
  });
});
item('tableware', 'tissue', () => {
  box(ivory, 0, 5, 0, 23, 10, 13, 1.8);
  box(wood, 0, 10, 0, 12, 0.2, 2);
  box(white, 0, 12, 0, 10, 5, 0.28, 0.12, 0.25);
});
item('home', 'cushion', () => {
  box(0x397878, 0, 19, 0, 42, 38, 16, 7.8);
  detail(() => {
    for (let j = -2; j <= 2; j++) box(ivory, j * 6, 19, 8, 0.81, 19, 0.18, 0, 0.36);
    sides((s) => box(gold, s * 18, 19, 6.9, 1.6, 24, 1));
  });
});
item('home', 'vase', () => {
  lathe(0x73a9ab, [
    [0, 0],
    [6, 0],
    [9, 8],
    [8, 17],
    [4, 22],
    [3, 30],
    [4, 32],
    [3.3, 32],
    [2.5, 30],
    [3, 23],
    [0, 22],
  ]);
  detail(() => {
    hoop(gold, 0, 32, 0, 3.67, 0.38, half);
    for (let j = 0; j < 4; j++) hoop(ivory, 0, 8 + j * 1.7, 0, 9 - j * 0.19, 0.21, half);
  });
});
item('home', 'lamp', () => {
  cyl(coal, 0, 1, 0, 10, 2);
  cyl(gold, 0, 18, 0, 1, 33);
  cyl(ivory, 0, 37, 0, 10, 17, 17);
  detail(() => {
    hoop(gold, 0, 28.5, 0, 17, 0.38, half);
    line(wood, 0.22, [4, 29, 0], [4, 21, 0]);
    oval(gold, 4, 21, 0, 0.85);
  });
});
item('home', 'frame', () => {
  box(wood, 0, 13, 0, 20, 26, 2, 0.59);
  box(ivory, 0, 13, 1, 18, 24, 0.3);
  detail(() => {
    box(blue, 0, 13, 1.22, 15, 19, 0.24);
    cyl(gold, 2, 17, 1.4, 3, 0.15, 3, half);
    box(teal, 0, 8, 1.5, 15, 9, 0.23);
  });
});
item('home', 'plant', () => {
  cyl(ivory, 0, 6, 0, 8, 12, 6);
  cyl(wood, 0, 12, 0, 7.5, 0.5);
  for (let i = 0; i < (lo ? 4 : 12); i++) {
    let a = i * 2.41,
      r = (i % 3) + 1;
    leaf(i % 2 ? teal : moss, 2 * r * Math.sin(a), 19 + r, 2 * r * Math.cos(a), -0.95 * Math.sin(a), 3.36);
  }
});
item('home', 'diffuser', () => {
  cyl(0xb55a29, 0, 5, 0, 4, 10);
  cyl(gold, 0, 10, 0, 2.7, 2);
  for (let i = -2; i <= 2; i++) line(wood, 0.21, [0, 10, 0], [i * 4, 27 - i * i, i * 2]);
  label(5, 4);
});
item('home', 'storage', () => {
  box(0xac9377, 0, 12, 0, 40, 24, 30, 1.2);
  box(ivory, 0, 24, 0, 41, 3, 31, 0.71);
  box(wood, 0, 15, 15, 11, 3, 1, 0.48);
  detail(() => box(coal, 0, 15, 15.5, 8, 1.5, 0.2));
});

for (const [k, scene] of Object.entries(K)) {
  let high = 0,
    low = 0;
  for (const mesh of scene.children) {
    let n = mesh.geometry.index.count / 3;
    if (mesh.name.endsWith('_lo')) low += n;
    else high += n;
  }
  const out = await new GLTFExporter().parseAsync(scene, { binary: true });
  writeFileSync('assets/models/props/props_' + k + '.glb', Buffer.from(out));
  console.log(k, scene.children.length / 2, high, low);
}
