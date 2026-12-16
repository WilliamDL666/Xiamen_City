import { kitchenKit } from './kitchen_kit.js';
import { kitchenFood } from './kitchen_food.js';
import { badge, ticketInk, wisps } from './kitchen_touch.js';
const TAU = Math.PI * 2,
  { cos, sin } = Math,
  clamp = (t) => Math.min(1, Math.max(0, t));
const recipes = ['intestine', 'squid', 'blood', 'shrimp', 'tofu', 'liver', 'pork', 'fishball'];
const name = (it) => (it.kind === 'noodle' ? 'noodle' + it.idx : recipes[it.idx]);
const repeat = [4, 4, 5, 3, 5, 4, 4, 5];
const up = 0.675,
  depth = Math.sqrt(1 - up * up);
// 锅口是画面原点。滤篮、工具和食材先按界面坐标摆好，再沿投影射线放到各自的高度。
export function noodleCounter(T, count) {
  const kit = kitchenKit(T);
  if (!kit) return null;
  const {
    canvas,
    renderer,
    scene,
    camera,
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
    iron,
    wood,
    bamboo,
    porcelain,
    blue,
    fist,
    shade,
    batch,
  } = kit;
  const { serving, curve, bake, liquid } = kitchenFood(kit);
  camera.position.set(0, 10 * up, 10 * depth);
  camera.lookAt(0, 0, 0);
  const copper = mat(0xbc602c, 49),
    bronze = mat(0xd19048, 63);
  const stove = group(scene),
    pot = group(scene);
  const signed = mat(0x385969, 41);
  cyl(stove, iron, 0, -0.626, 0, 1.094, 0.111);
  ring(stove, steelDark, -0.566, 1.062, 0.032);
  ring(stove, steel, -0.595, 0.958, 0.018);
  const flame = mat(0x16a6ef, 40);
  flame.emissive.setHex(0x186ceb);
  const flames = group(stove);
  for (let i = 0; i < 35; i++) {
    const a = (TAU * i) / 35;
    ball(flames, flame, 0.914 * sin(a), -0.507, 0.914 * cos(a), 0.058, 0.121, 0.059);
  }
  batch(flames);
  for (let i = 0; i < 6; i++) {
    const bracket = group(stove);
    bracket.rotation.y = (TAU * i) / 6;
    block(bracket, iron, 0, -0.499, 0.936, 0.111, 0.16, 0.251);
  }
  // 厚底弧面汤锅、卷边、铆钉、隔热木握把。
  lathe(pot, steelDark, [
    [0, -0.463],
    [0.797, -0.463],
    [0.874, -0.45],
    [0.927, -0.398],
    [0.991, -0.068],
    [1, 0.042],
    [0.979, 0.075],
    [0.953, 0.044],
    [0.879, -0.327],
    [0.83, -0.387],
    [0, -0.387],
  ]);
  ring(pot, steel, 0.057, 0.979, 0.033);
  ring(pot, steel, -0.336, 0.937, 0.009);
  ring(pot, bronze, -0.307, 0.947, 0.018);
  ring(pot, steel, -0.275, 0.952, 0.009);
  ring(pot, signed, -0.188, 0.971, 0.068);
  for (const side of [-1, 1]) {
    for (const z of [-0.201, 0.201]) {
      stick(pot, steel, [0.916 * side, -0.168, z], [1.136 * side, 0.043, z], 0.042);
      ball(pot, steel, 0.957 * side, -0.091, z, 0.053, 0.053, 0.053);
    }
    stick(pot, wood, [side * 1.127, 0.041, -0.257], [side * 1.127, 0.041, 0.257], 0.074);
    for (const z of [-0.229, 0.229])
      stick(pot, bronze, [side * 1.127, 0.041, z - 0.015], [side * 1.127, 0.041, z + 0.015], 0.076);
  }
  const soup = liquid(pot, 0.968, -0.007);
  const bubbles = group(pot),
    steam = [];
  for (let i = 0; i < 41; i++) {
    const a = i * 2.4,
      d = 0.894 * Math.sqrt((i + 0.5) / 41);
    const foam = ball(bubbles, i % 3 ? 0xffcd73 : 0xf98d32, d * cos(a), 0, d * sin(a), 0.02, 0.018, 0.02);
    steam.push(foam);
  }
  function china(p, r, deep = false) {
    const g = group(p);
    g.scale.set(r, deep ? r * 0.81 : r * 0.51, r);
    lathe(
      g,
      porcelain,
      [
        [0, -0.694],
        [0.432, -0.694],
        [0.45, -0.638],
        [0.66, -0.505],
        [0.797, -0.358],
        [0.94, -0.183],
        [1, 0.037],
        [0.986, 0.087],
        [0.931, 0.047],
        [0.872, -0.133],
        [0.732, -0.31],
        [0.512, -0.459],
        [0.366, -0.502],
        [0, -0.503],
      ],
      32,
    );
    ring(g, blue, 0.054, 0.973, 0.032);
    ring(g, blue, -0.143, 0.946, 0.019);
    ring(g, blue, -0.193, 0.921, 0.014);
    ring(g, signed, -0.46, 0.688, 0.013);
    return g;
  }
  const plates = recipes.map((item, i) => {
    const station = group(scene);
    china(station, 1);
    const contents = group(station, 0, -0.076);
    for (let j = 0; j < repeat[i]; j++) {
      const d = j === repeat[i] - 1 ? 0 : 0.502,
        t = (j * TAU) / (repeat[i] - 1);
      const model = serving(
        contents,
        item,
        d * cos(t),
        j === repeat[i] - 1 ? 0.203 : 0,
        d * sin(t),
        i === 3 ? 0.609 : 0.55,
      );
      model.rotation.set(0.16 * sin(t), t + 0.51, 0.149 * cos(j));
    }
    return { station, contents };
  });
  const noodles = [0, 1, 2].map((i) => {
    const station = group(scene);
    lathe(
      station,
      bamboo,
      [
        [0, -0.52],
        [0.826, -0.52],
        [0.995, 0],
        [0.96, 0.086],
        [0.914, 0.056],
        [0.793, -0.346],
        [0, -0.346],
      ],
      36,
    );
    for (let k = 0; k < 22; k++) {
      const a = (TAU * k) / 22;
      stick(station, wood, [0.84 * sin(a), -0.45, 0.84 * cos(a)], [0.987 * sin(a), 0.015, 0.987 * cos(a)], 0.019);
    }
    for (const [y, r] of [
      [-0.418, 0.87],
      [-0.246, 0.939],
      [0.016, 0.99],
    ])
      ring(station, 0xbb733b, y, r, 0.039);
    ring(station, 0xffce83, 0.044, 0.956, 0.045);
    batch(station);
    const contents = serving(station, 'noodle' + i, 0, 0.01, 0, 1.117);
    return { station, contents };
  });
  const bowl = group(scene);
  china(bowl, 1, true);
  const bowlSoup = liquid(bowl, 0.887, -0.119);
  const garnish = serving(bowl, 'onion', 0, 0.17, 0, 0.739);
  const herbs = group(scene);
  china(herbs, 1);
  serving(herbs, 'onion', 0, 0.03, 0, 1.16);
  const bell = group(scene);
  cyl(bell, iron, 0, -0.46, 0, 0.95, 0.21);
  ring(bell, wood, -0.34, 0.878, 0.056);
  lathe(
    bell,
    bronze,
    [
      [0, -0.366],
      [0.88, -0.366],
      [0.868, -0.143],
      [0.812, 0.038],
      [0.634, 0.278],
      [0.38, 0.406],
      [0.116, 0.445],
      [0.098, 0.602],
      [0, 0.602],
    ],
    40,
  );
  ring(bell, 0xffce62, -0.246, 0.853, 0.047);
  const button = cyl(bell, steel, 0, 0.594, 0, 0.207, 0.137);
  const spoon = group(scene);
  lathe(
    spoon,
    steel,
    [
      [0, -0.14],
      [0.08, -0.118],
      [0.163, -0.05],
      [0.193, 0.047],
      [0.171, 0.047],
      [0.142, -0.042],
      [0.069, -0.095],
      [0, -0.101],
    ],
    28,
  );
  ring(spoon, steelDark, 0.042, 0.18, 0.011);
  const scoopSoup = cyl(spoon, copper, 0, 0.023, 0, 0.17, 0.01);
  stick(spoon, steel, [0, 0.022, -0.154], [0, 0.131, -0.626], 0.017, 0.029);
  stick(spoon, wood, [0, 0.123, -0.483], [0, 0.168, -0.881], 0.044, 0.052);
  stick(spoon, bronze, [0, 0.127, -0.504], [0, 0.131, -0.53], 0.048);
  const stream = group(scene);
  curve(
    stream,
    0xd45b17,
    [
      [0, 0.5, 0],
      [-0.039, 0.385, 0.017],
      [-0.059, 0.163, 0.026],
      [-0.064, -0.5, 0.027],
    ],
    0.024,
    16,
  );
  curve(
    stream,
    0xf19e42,
    [
      [0, 0.5, 0.017],
      [-0.031, 0.385, 0.035],
      [-0.048, 0.163, 0.046],
      [-0.053, -0.5, 0.046],
    ],
    0.008,
    16,
  );
  const splash = group(stream, -0.059, -0.498, 0.029);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39;
    ball(
      splash,
      i % 2 ? 0xdd792a : 0xea9e4d,
      0.062 * sin(a),
      0.035 + 0.032 * sin(a * 1.3),
      0.061 * cos(a),
      0.01,
      0.012,
      0.011,
    );
  }
  const hand = group(scene);
  fist(hand, 1, 0);
  batch(hand);
  // 网篮用弯曲钢丝围成，可以透过网孔看见汤和灶台。
  const colander = group(new T.Group());
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 10;
    curve(
      colander,
      steel,
      Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * Math.PI;
        return [0.973 * cos(t) * cos(a), -0.79 * sin(t), 0.973 * cos(t) * sin(a)];
      }),
      0.0156,
      12,
    );
  }
  for (let j = 1; j < 7; j++) {
    const a = j * 0.206;
    ring(colander, steel, -0.79 * sin(a), 0.973 * cos(a), 0.016);
  }
  ring(colander, steelDark, 0, 1, 0.053);
  ring(colander, steel, 0.029, 0.991, 0.036);
  for (const side of [-1, 1])
    stick(colander, steelDark, [side * 0.223, 0, 0.915], [side * 0.098, 0.25, 1.792], 0.049);
  stick(colander, wood, [0, 0.191, 1.48], [0, 0.417, 3.13], 0.15, 0.167);
  for (const t of [0, 0.12, 0.97])
    stick(
      colander,
      bronze,
      [0, 0.191 + 0.216 * t, 1.48 + t * 1.628],
      [0, 0.199 + 0.216 * t, 1.529 + t * 1.628],
      0.168,
    );
  const sieve = bake(colander);
  const netMat = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0x7f7765,
    shininess: 48,
    side: T.DoubleSide,
  });
  kit.mats.set('net', netMat);
  const strainers = Array.from({ length: count }, () => mesh(scene, sieve, netMat));
  const lifts = [];
  const pools = new Map();
  function reserve(type) {
    if (!pools.has(type)) pools.set(type, { parts: [], n: 0 });
    const pool = pools.get(type),
      index = pool.n++;
    if (!pool.parts[index]) {
      const m = serving(scene, type);
      m.material = m.material.clone();
      kit.mats.set(m.uuid, m.material);
      pool.parts.push(m);
    }
    const item = pool.parts[index];
    item.visible = true;
    item.material.color.setHex(0xffffff);
    return item;
  }
  let W,
    H,
    R,
    x0,
    y0,
    next = 0,
    lastState = '';
  function place(o, x, y, h = 0, size = 1) {
    o.position.set((x - x0) / R, h, ((y - y0) / R + depth * h) / up);
    o.scale.setScalar(size);
  }
  function layout(L, w, h) {
    W = w;
    H = h;
    R = Math.min(W * 0.175, H * 0.302);
    x0 = W * 0.361;
    y0 = H * 0.448;
    next = 0;
    const k = Math.min(1, 1510 / W, 900 / H);
    renderer.setSize(Math.round(k * W), Math.round(k * H), false);
    Object.assign(camera, { left: -x0 / R, right: (W - x0) / R, top: y0 / R, bottom: (y0 - H) / R });
    camera.updateProjectionMatrix();
    L.desk = { x: 0, y: H * 0.175, w: W, h: H * 0.825 };
    L.pot = { cx: x0, top: y0 - up * R, bot: y0 + R * 1.11, w: R * 2, h: R * 1.79, soupY: y0 };
    L.sr = R * (count === 3 ? 0.288 : 0.214);
    L.slotX = L.slotXc = strainers.map((_, i) => x0 + (i - (count - 1) * 0.5) * L.sr * 2.165);
    function tray(cx, cy, r) {
      return { cx, cy, x: cx - r, y: cy - r * 0.84, by: cy + r * 0.98, w: r * 2, h: r * 1.92, r };
    }
    L.nood = noodles.map((o, i) => {
      const b = tray(W * 0.085, H * (0.329 + i * 0.241), Math.min(W * 0.062, H * 0.106));
      place(o.station, b.cx, b.cy, 0, b.r / R);
      return b;
    });
    L.tops = plates.map((o, i) => {
      const b = tray(W * (0.629 + (i % 4) * 0.099), H * (i < 4 ? 0.283 : 0.476), Math.min(W * 0.043, H * 0.078));
      place(o.station, b.cx, b.cy, 0, b.r / R);
      return b;
    });
    const size = Math.min(W * 0.086, H * 0.149);
    L.bowl = { cx: W * 0.698, cy: H * 0.748, w: size * 2, by: H * 0.748 + size * 0.397 };
    place(bowl, L.bowl.cx, L.bowl.cy, 0, size / R);
    const tool = Math.min(W * 0.039, H * 0.068);
    L.spoon = { x: W * 0.863, y: H * 0.697, r: tool };
    L.scallion = { x: W * 0.856, y: H * 0.86, r: tool * 0.916 };
    L.bell = { x: W * 0.946, y: H * 0.861, r: tool * 0.91 };
    place(herbs, L.scallion.x, L.scallion.y, 0, L.scallion.r / R);
    place(bell, L.bell.x, L.bell.y, 0, L.bell.r / R);
    L.handleHits = [];
    for (const s of L.slots || []) s.hit = null;
  }

  function foodAt(m, slot, k, total, origin, q = 1) {
    const type = name(slot),
      noodle = type.startsWith('noodle');
    const t = k * 2.4 + origin.twist;
    const size = noodle ? 0.96 : total === 1 ? 0.92 : total === 2 ? 0.625 : 0.521;
    const d = noodle || total === 1 ? 0 : total === 2 ? 0.398 : 0.49;
    const radius = origin.r * size;
    const x = origin.x + origin.r * d * cos(t),
      y = origin.y + up * d * origin.r * sin(t);
    place(m, x, y, origin.h, radius / R);
    m.rotation.set(0.155 * sin(t), t, 0.197 * cos(t));
    if (q > 1.28) m.material.color.setRGB(0.58, 0.38, 0.237);
    else if (type === 'shrimp' || type === 'pork' || type === 'liver') {
      const warm = clamp(q * 1.29);
      m.material.color.setRGB(0.55 + 0.45 * warm, 0.78 + 0.22 * warm, 0.87 + 0.13 * warm);
    }
  }
  const arc = (a, b, t) => a + (b - a) * t;
  function draw(ctx, S, L, grab = false) {
    const { spoon: sp, bowl: B } = L,
      t = S.potT;
    const time = performance.now();
    const liftsNow = S.fx
      .filter((f) => f.kind === 'lift' && f.t < 0.695 && S.bowl?.items.includes(f.items[0]))
      .slice(-1);
    const additions = S.fx.filter((f) => f.kind === 'add' && f.t < 0.372);
    const cooked = S.slots.some((s) => s.cooking);
    const fast = liftsNow.length || additions.length || S.pourT || S.scT || S.bellT;
    const key = [
      S.sel,
      S.bowl?.items.length,
      S.bowl?.mix,
      S.bowl?.scallion,
      S.bowl?.soup,
      S.fx.length,
      S.slots.length,
      S.bellT > 0,
      S.scT > 0,
      S.pourT > 0,
    ].join('/');
    const bowlR = B.w / 2;
    shade(ctx, x0 + R * 0.045, y0 + R * 0.45, R * 1.28, R * 0.833, 0.78);
    for (const b of [...L.nood, ...L.tops])
      shade(ctx, b.cx + b.r * 0.067, b.cy + b.r * 0.291, b.r * 1.25, b.r * 0.81, 0.61);
    shade(ctx, B.cx + bowlR * 0.085, B.cy + bowlR * 0.422, bowlR * 1.17, bowlR * 0.786, 0.62);
    for (const b of [L.scallion, L.bell, sp])
      shade(ctx, b.x + b.r * 0.091, b.y + b.r * 0.356, b.r * 1.12, b.r * 0.72, 0.57);
    for (let i = 0; i < count; i++) {
      const s = S.slots.find((s) => s.lane === i),
        x = L.slotX[i];
      const dip = s?.cooking ? clamp((S.t - s.t0) * 5) : 0;
      const h = 0.38 - 0.309 * dip + 0.01 * sin(t * 4 + i) * dip;
      const y = y0 - depth * h * R - R * 0.016;
      const m = strainers[i],
        pull = liftsNow.find((f) => f.lane === i);
      m.visible = !!s || !pull;
      place(m, x, y, h, L.sr / R);
      m.rotation.y = (i - (count - 1) * 0.5) * 0.124;
      if (s) {
        s.x = x;
        s.y = y;
        const endX = x + sin(m.rotation.y) * L.sr * 3.13;
        const endY = y + 1.83 * L.sr;
        L.handleHits[i] = { x: endX, y: endY, dx: endX - x, dy: endY - y };
      } else L.handleHits[i] = null;
    }
    if (time >= next || key !== lastState) {
      lastState = key;
      for (const { parts } of pools.values()) for (const m of parts) m.visible = false;
      for (const p of pools.values()) p.n = 0;
      for (const m of lifts) m.visible = false;
      hand.visible = false;
      const at = (x, y, h, angle) => {
        place(hand, x, y, h, 0.813);
        hand.rotation.set(0.205, angle, 0);
        hand.visible = true;
      };
      for (let i = 0; i < count; i++) {
        const s = S.slots.find((s) => s.lane === i);
        if (!s) continue;
        const state = s.cooking ? (S.t - s.t0) / s.target : 0;
        const origin = {
          x: s.x,
          y: s.y + L.sr * 0.07,
          h: strainers[i].position.y + 0.014,
          r: L.sr,
          twist: sin(t * 4 + i) * 0.1,
        };
        for (const [j, it] of s.items.entries()) {
          const node = reserve(name(it));
          foodAt(node, it, j, s.items.length, origin, state);
          const f = additions.find((a) => a.it === it);
          if (f) {
            const u = clamp(f.t / 0.371),
              a = sin(u * Math.PI);
            const target = node.position.clone(),
              scale = node.scale.x;
            place(node, f.x, f.y, 0.47, scale);
            node.position.lerp(target, u);
            node.position.y += a * 0.67;
            node.rotation.y += u * Math.PI;
          }
        }
      }
      for (const [index, f] of liftsNow.entries()) {
        const u = f.t / 0.695,
          e = clamp(u * 1.21),
          arcT = e * e * (3 - 2 * e);
        const x = arc(f.x, B.cx, arcT),
          y = arc(f.y, B.cy - bowlR * 0.47, arcT) - R * 0.558 * sin(e * Math.PI);
        const h = 0.161 + 0.934 * sin(e * Math.PI * 0.795);
        const basket = lifts[index] || (lifts[index] = mesh(scene, sieve, netMat));
        basket.visible = true;
        place(basket, x, y, h, L.sr / R);
        basket.rotation.set(0.12, 0.91, clamp((u - 0.59) * 3.09) * 1.329);
        if (index === 0) at(x + L.sr * 2.18, y + L.sr * 0.949, h + 0.245, 0.89);
        for (const [j, it] of f.items.entries()) {
          const m = reserve(name(it)),
            drop = clamp((u - 0.63) * 3.26);
          foodAt(
            m,
            it,
            j,
            f.items.length,
            { x: arc(x, B.cx, drop), y: arc(y, B.cy, drop), h: arc(h, 0.09, drop), r: L.sr, twist: u },
            1,
          );
          m.rotation.z += drop * 1.17;
        }
      }
      const items = S.bowl?.items.filter((it) => !liftsNow.some((f) => f.items.includes(it))) || [];
      const noodlesIn = items.find((it) => it.kind === 'noodle'),
        top = items.filter((it) => it.kind === 'top');
      const mix = (S.bowl?.mix || 0) * Math.PI * 3;
      if (noodlesIn) {
        const node = reserve(name(noodlesIn));
        place(node, B.cx, B.cy + bowlR * 0.057, 0.006, (bowlR / R) * 0.993);
        node.rotation.set(0, mix, 0);
      }
      for (const [j, it] of top.entries()) {
        const a = (TAU * j) / top.length + 0.426 + mix,
          r = top.length === 1 ? 0.31 : 0.491;
        const item = reserve(name(it));
        place(
          item,
          B.cx + bowlR * r * cos(a),
          B.cy + bowlR * (up * r * sin(a) - 0.105),
          0.172,
          (bowlR / R) * (top.length <= 2 ? 0.537 : 0.437),
        );
        item.rotation.set(0.152, a, 0.078 * sin(a));
      }
      bowlSoup.node.visible = !!S.bowl?.soup;
      const fill = clamp((0.726 - S.pourT) / 0.4);
      bowlSoup.node.scale.setScalar(0.63 + fill * 0.37);
      bowlSoup.node.position.y = -0.384 + 0.316 * fill;
      bowlSoup.uniforms.time.value = t;
      garnish.visible = !!S.bowl?.scallion;
      garnish.position.y = 0.169 + S.scT * 0.819;
      garnish.rotation.y = S.scT * 4 + mix;
      button.position.y = 0.594 - 0.167 * Math.max(0, S.bellT * 2) * Math.abs(sin(S.bellT * 28));
      const pour = clamp(1 - S.pourT / 0.9),
        p = sin(Math.PI * pour);
      const travel = S.pourT > 0 ? Math.min(1, p * 1.55) : 0;
      const tx = S.refilling ? x0 : B.cx + 0.178 * bowlR,
        ty = S.refilling ? y0 : B.cy - 0.679 * bowlR;
      const sx = arc(sp.x, tx, travel),
        sy = arc(sp.y, ty, travel) - 0.172 * R * p;
      place(spoon, sx, sy, 0.37 + 0.666 * travel);
      spoon.rotation.set(0, -1.042, travel * 0.96);
      stream.visible = travel > 0.83;
      scoopSoup.visible = travel < 0.998;
      if (travel > 0) {
        at(sx + 0.612 * R, sy - 0.276 * R, 0.646 + travel * 0.71, 1.19);
        const x = sx - 0.09 * R,
          y = sy + 0.068 * R;
        const len = Math.max(0.04, ((S.refilling ? y0 : B.cy - bowlR * 0.094) - y) / R / depth);
        place(stream, x, y + len * R * depth * 0.5, 0.37 + 0.666 * travel - len * 0.5);
        stream.scale.set(1, len, 1);
        splash.rotation.y = t * 4;
      }
      soup.uniforms.time.value = t;
      soup.node.position.y = S.soupLow ? -0.224 : -0.009;
      soup.node.scale.setScalar(S.soupLow ? 0.917 : 1);
      flames.scale.y = 0.985 + 0.028 * sin(t * 18);
      for (const [i, o] of steam.entries()) {
        const phase = (t * (0.69 + 0.14 * cos(i)) + i * 0.27) % 1,
          r = 0.013 + 0.021 * (1 - phase);
        o.position.y = soup.node.position.y + 0.012 * phase;
        o.scale.set(r, r * (1 - phase), r);
      }
      renderer.render(scene, camera);
      next = time + (fast ? 29 : cooked ? 40 : 67);
    }
    if (grab) return;
    ctx.drawImage(canvas, 0, 0, W, H);
    wisps(ctx, x0, y0 - R * 0.341, R * 1.47, t, 0.66, false);
    if (S.bowl?.soup) wisps(ctx, B.cx, B.cy - bowlR * 0.44, bowlR, t, 0.55, false);
    for (const f of liftsNow) {
      const x = arc(f.x, B.cx, clamp(f.t * 1.74)),
        y = arc(f.y, B.cy, clamp(f.t * 1.74)) - R * 0.451 * sin(f.t * 5.42);
      ctx.save();
      ctx.fillStyle = '#da841b85';
      for (let i = 0; i < 5; i++) {
        const k = (f.t * 4 + i * 0.381) % 1;
        ctx.beginPath();
        ctx.ellipse(x + sin(i) * L.sr * 0.455, y + L.sr * (0.53 + k), 2, 3.6, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    if (S.soupLow) badge(ctx, x0, y0 + R * 0.546, '汤快干了 · 点汤勺补汤', '#b3331e', 14);
    if (S.bowl && S.orders.find((o) => o.id === S.sel)?.dry)
      badge(ctx, B.cx, B.cy + 1.12 * bowlR, '左右拌酱 · ' + Math.round(S.bowl.mix * 100) + '%', '#824322', 13);
    for (const s of S.slots) {
      const ratio = s.cooking ? (S.t - s.t0) / s.target : 0;
      const c = ratio > 1.28 ? '#b73225' : ratio > 0.78 ? '#218463' : ticketInk(s.oid);
      ctx.save();
      ctx.lineWidth = 4;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.ellipse(
        s.x,
        s.y,
        L.sr * 1.08,
        L.sr * up * 1.08,
        0,
        -Math.PI * 0.5,
        TAU * (s.cooking ? clamp(ratio) : 1) - Math.PI * 0.5,
      );
      ctx.stroke();
      ctx.restore();
      badge(
        ctx,
        s.x,
        s.y - L.sr * 0.82,
        '#' + s.oid + ' · ' + (s.cooking ? (ratio >= 1.28 ? '过熟' : ratio > 0.78 ? '刚好' : '烫煮中') : '下锅'),
        c,
        12,
        L.sr * 1.97,
      );
    }
  }
  function hit(L, s, p) {
    const h = L.handleHits[s.lane];
    if (!h) return false;
    const d = clamp(((p.x - s.x) * h.dx + (p.y - s.y) * h.dy) / (h.dx * h.dx + h.dy * h.dy));
    return Math.hypot(p.x - s.x - h.dx * d, p.y - s.y - h.dy * d) < L.sr * 0.32;
  }
  // 展示玩家实际做出的这一碗。连续点铃时先把补汤、葱花和捞面推进到落碗帧。
  function plated(S, L) {
    const out = document.createElement('canvas');
    out.width = out.height = 288;
    const c = out.getContext('2d'),
      b = L.bowl,
      w = b.w * 1.068;
    next = 0;
    draw(c, { ...S, fx: [], pourT: 0, scT: 0 }, L, true);
    c.clearRect(0, 0, 288, 288);
    c.drawImage(
      canvas,
      ((b.cx - w * 0.5) * canvas.width) / W,
      ((b.cy - w * 0.5) * canvas.height) / H,
      (w * canvas.width) / W,
      (w * canvas.height) / H,
      0,
      0,
      288,
      288,
    );
    return out;
  }
  return { layout, draw, hit, plated, dispose: kit.dispose };
}
