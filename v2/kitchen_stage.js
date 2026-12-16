import { kitchenFood, steamedFish } from './kitchen_food.js';
import { kitchenKit } from './kitchen_kit.js';
// 单锅近景。以锅口半径为世界单位，正交投影与 2D 操作层共用同一组 CSS 像素坐标。
const clamp = (x) => Math.max(0, Math.min(1, x));
const TAU = Math.PI * 2,
  up = 0.8,
  depth = 0.6;
export function cookStage(T, dish, fishId) {
  const kit = kitchenKit(T);
  if (!kit) return null;
  const {
    canvas,
    renderer,
    scene,
    camera,
    mats,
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
  } = kit;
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
  // 锅内始终使用可旋转的立体食材，同一块番茄从锅底抛起再落回去。
  const tools = kitchenFood(kit);
  const steamFish = fish ? steamedFish(kit, tools, ingredients, fishId) : null;
  const surface = pot ? 0.221 : -0.023;
  const stock = fish ? null : tools.liquid(pan, pot ? 0.952 : 0.694, surface);
  const pieces = [],
    bubbles = [];
  const soft = document.createElement('canvas');
  soft.width = soft.height = 64;
  const context = soft.getContext('2d'),
    fade = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, '#2a100088');
  fade.addColorStop(0.59, '#4219004a');
  fade.addColorStop(1, '#40160000');
  context.fillStyle = fade;
  context.fillRect(0, 0, 64, 64);
  const shadowTex = new T.CanvasTexture(soft);
  shadowTex.colorSpace = T.SRGBColorSpace;
  textures.push(shadowTex);
  const shadeMat = new T.MeshBasicMaterial({ map: shadowTex, depthWrite: false, transparent: true });
  const patch = new T.PlaneGeometry(2, 2);
  mats.set('contact', shadeMat);
  kit.geos.add(patch);
  const noodles = dish === 'noodle' ? tools.serving(ingredients, 'noodle0', 0, surface + 0.026, 0, 0.893) : null;
  const amount = { egg: 25, squid: 15, greens: 26, clam: 14, soup: 22, shrimp: 8, noodle: 7, fish: 0 }[dish] || 0;
  for (let i = 0; i < amount; i++) {
    const a = i * 2.39996,
      d = Math.sqrt((i + 0.622) / amount);
    const type =
      dish === 'egg'
        ? i % 3
          ? 'egg'
          : 'tomato'
        : dish === 'soup'
          ? i % 2
            ? 'seaweed'
            : 'egg'
          : dish === 'noodle'
            ? i % 2
              ? 'greens'
              : 'pork'
            : dish;
    const size = {
      tomato: 0.265,
      egg: dish === 'soup' ? 0.187 : 0.239,
      squid: 0.237,
      greens: 0.293,
      clam: 0.265,
      seaweed: 0.262,
      shrimp: 0.368,
      pork: 0.288,
    }[type];
    const r = (pot ? 0.736 : 0.612) * d,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    const p = tools.serving(ingredients, type, 0, 0, 0, size);
    p.material = p.material.clone();
    mats.set(p.uuid, p.material);
    const lift = surface + (pot ? (noodles ? 0.163 : 0.021) : 0.089) + 0.034 * Math.sin(a * 2.31) + 0.059 * (1 - d);
    const shadow = mesh(ingredients, patch, shadeMat, x, surface + 0.004, z);
    shadow.rotation.set(-Math.PI / 2, 0, a);
    pieces.push({ p, x, z, a, lift, type, size, shadow });
  }
  if (!fish) {
    for (let i = 0; i < 31; i++) {
      const a = i * 2.398,
        d = (pot ? 0.884 : 0.666) * Math.sqrt((i + 0.6) / 31);
      bubbles.push(ball(pan, 0xffe3ac, d * Math.sin(a), surface + 0.012, d * Math.cos(a), 0.027, 0.019, 0.027));
    }
  }
  const topping = fish ? null : tools.serving(ingredients, 'onion', 0, surface + (pot ? 0.194 : 0.209), 0, 0.428);
  function cook(S, q, leap, turn) {
    if (fish) {
      steamFish(S, q);
      return;
    }
    const liquidOnly = S.act.liquid || (dish === 'noodle' && S.act.k === 'season');
    stock.uniforms.time.value = S.t;
    const broth = dish === 'noodle' && (!liquidOnly || S.act.k === 'heat' || S.se.cnt.shacha);
    const [base, oil] = pot
      ? broth
        ? [0x9c3108, 0xf9a42c]
        : [0x93b7ad, 0xf8f5c9]
      : dish === 'egg'
        ? q < 0.38
          ? [0xed9428, 0xffed6f]
          : [0xb93708, 0xffc432]
        : S.se.cnt.soy
          ? [0x692309, 0xc27420]
          : [0x834314, 0xefaf3c];
    stock.uniforms.base.value.setHex(base);
    stock.uniforms.oil.value.setHex(oil);
    const cooked = clamp(q),
      bad = clamp((q - 1.16) * 1.19);
    if (noodles) noodles.visible = !liquidOnly;
    topping.visible = !liquidOnly && dish !== 'shrimp' && S.act.k !== 'heat';
    topping.rotation.y = turn * 1.5;
    topping.position.y = surface + 0.208 + leap * (pot ? 0.121 : 0.574);
    for (const [i, b] of bubbles.entries()) {
      const k = (i * 0.324 + S.t * 1.195) % 1;
      const f = (S.act.k === 'heat' ? cooked : 0.5) * (0.008 + 0.03 * (1 - k));
      b.scale.set(f, 0.72 * f, f);
      b.position.y = surface + 0.008 + 0.032 * k;
    }
    for (const { p, x, z, a, lift, type, size, shadow } of pieces) {
      shadow.visible = p.visible = !liquidOnly;
      if (liquidOnly) continue;
      const jump = leap * (pot ? 0.106 : 0.55 + 0.45 * Math.cos(a) ** 2);
      const height =
        type === 'egg'
          ? 0.22 + 0.79 * cooked
          : type === 'clam'
            ? 0.58 + 0.42 * cooked
            : type === 'greens'
              ? 1.05 - 0.31 * cooked
              : type === 'squid'
                ? 0.612 + 0.57 * cooked
                : 1;
      p.position.set(
        x + jump * (0.083 * Math.sin(a) - turn * 0.53),
        lift + jump + 0.011 * cooked * Math.sin(a + S.t * 5),
        z - jump * 0.228,
      );
      p.scale.set(size, size * height, size * (type === 'shrimp' ? 1.114 - 0.13 * cooked : 1));
      p.rotation.set(
        0.164 * Math.sin(a * 11) + Math.sin(a) * jump * 2.32,
        a + leap * 1.68,
        0.27 * Math.cos(a * 1.71) + Math.cos(a) * jump * 2,
      );
      const tint = p.material.color;
      if (type === 'shrimp') tint.setRGB(0.323 + 0.677 * cooked, 0.697 + 0.303 * cooked, 0.823);
      else if (type === 'greens') tint.setRGB(1 - 0.38 * cooked, 1 - 0.19 * cooked, 1);
      else if (type === 'squid') tint.setRGB(0.79 + 0.21 * cooked, 0.715 + 0.211 * cooked, 0.667 + 0.183 * cooked);
      else tint.setRGB(1, 0.914 + 0.086 * cooked, 0.794 + 0.206 * cooked);
      tint.multiplyScalar(1 - 0.775 * bad);
      shadow.scale.set(0.91 * size * (1 - jump * 0.74), 0.66 * size * (1 - jump * 0.74), 1);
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
      cook(S, q, leap, turn);
      ingredients.rotation.y = turn * 0.41;
      renderer.render(scene, camera);
      next = now + (fold || pouring.visible ? 32 : flames.visible ? 52 : 150);
    }
    ctx.drawImage(canvas, 0, 0, W, H);
  }
  return { draw, dispose: kit.dispose };
}
