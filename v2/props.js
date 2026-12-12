// 商场道具库：每类一份 GLB，近景和 _lo 共用加载请求。原型不挂场景，克隆共享几何、材质。
const ids = {
  jewel:
    'ring1 ring2 ring3 ring4 watch1 watch2 watch3 watch4 necklace1 necklace2 necklace3 earrings velvet_tray ring_stand necklace_stand watch_pillow',
  cloth: 'tee1 tee2 tee3 sweater1 sweater2 sweater3 jeans1 jeans2 jeans3 hanger shirt coat skirt mannequin torso',
  sport: 'runner1 runner2 runner3 court4 court5 court6 skate7 skate8 basketball football jersey shoebox',
  book: 'spine1 spine2 spine3 spine4 spine5 stack magazine bookend',
  beauty: 'perfume1 perfume2 perfume3 perfume4 lipstick cream serum powder brush mirror',
  digital: 'phone1 phone2 phone3 tablet laptop headphones smartwatch charger stand',
  market: 'apple orange banana grapes watermelon lettuce carrot milk noodles can bottle snacks basket',
  tableware: 'bowl plate cup chopsticks spoon teapot tray tissue',
  home: 'plant vase lamp cushion frame diffuser storage',
};
const flags = new URLSearchParams(globalThis.location?.search);
// 地编 12-13 整城复核通过（同机位开关对比：绘制次数、帧时无差别），精细陈列默认开启；?oldprops 回旧版。
export const fineProps = !flags.has('oldprops');
export function makeProps(ctx) {
  if (ctx.props) return ctx.props;
  const displayMaterials = new WeakMap(),
    library = new Map(),
    pending = new Map(),
    batches = [],
    T = ctx.THREE;
  function list(kind) {
    return Object.hasOwn(ids, kind) ? ids[kind].split(' ') : [];
  }
  function load(kind) {
    if (!list(kind).length) return Promise.reject(new Error('未知陈列类别 ' + kind));
    if (!pending.has(kind))
      pending.set(
        kind,
        ctx.GL.loadAsync(new URL('../assets/models/props/props_' + kind + '.glb', import.meta.url).href)
          .then(({ scene }) => {
            const bank = new Map(scene.children.map((m) => [m.name, m]));
            for (const id of list(kind))
              for (const key of [id, id + '_lo']) {
                const mesh = bank.get(key);
                if (!mesh?.isMesh) throw new Error(kind + '/' + key);
                mesh.geometry.computeBoundingBox();
              }
            library.set(kind, bank);
            return list(kind);
          })
          .catch((err) => {
            pending.delete(kind);
            throw err;
          }),
      );
    return pending.get(kind);
  }
  function get(kind, id, { lo = false } = {}) {
    const template = library.get(kind)?.get(id + (lo ? '_lo' : ''));
    if (template) return template.clone();
    if (!pending.has(kind) && list(kind).includes(id)) load(kind).catch(report);
    return null;
  }
  function report(e) {
    console.warn('陈列道具加载失败，保留原版', e);
  }
  const off = !fineProps;
  function register(group, sgn, old, rows, type) {
    if (off || !rows.length) return;
    const [kind, model] = type.split('/');
    batches.push({
      variants: model.split(','),
      group,
      old,
      sgn,
      rows,
      kind,
      model,
      active: new Set(),
      pools: new Map(),
      prev: new T.Vector3(Infinity, 0, 0),
    });
  }
  const camera = new T.Vector3(),
    inverse = new T.Matrix4(),
    dummy = new T.Object3D(),
    dimensions = new T.Vector3();
  // 避免零缩放引起法线计算除零，把已替换的旧货品收至地板以下。
  const hidden = new T.Matrix4().makeTranslation(0, -10000, 0);
  function update(b) {
    const { group, kind, old, rows, pools, sgn, model } = b;
    if (!group.visible || !group.parent || !group.parent.visible) return;
    camera.copy(ctx.camera.position).applyMatrix4(inverse.copy(group.matrixWorld).invert());
    if (!b.active.size && (Math.abs(camera.x) > 24 || Math.abs(camera.y) > 6 || Math.abs(camera.z - 5) > 19))
      return;
    if (camera.distanceToSquared(b.prev) < 0.0225) return;
    const near = [];
    // 商场里大部分货架在远处。只对进入近景的商品更新实例矩阵，原批次保留作远景。
    const limit =
      kind === 'book'
        ? 1.95
        : kind === 'digital'
          ? 2.45
          : kind === 'jewel'
            ? 0.91
            : kind === 'beauty'
              ? 1.36
              : 1.99;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i],
        d = (r.u * sgn - camera.x) ** 2 + (r.v - camera.z) ** 2 + (r.y - camera.y) ** 2;
      if (d < limit * limit) near.push({ i, d });
    }
    if (near.length && !library.has(kind)) {
      if (!pending.has(kind) && !b.failed)
        load(kind).catch((e) => {
          b.failed = true;
          report(e);
        });
      return;
    }
    b.prev.copy(camera);
    if (!near.length && !b.active.size) return;
    const cap = kind === 'book' ? 92 : kind === 'sport' ? 10 : kind === 'jewel' ? 14 : kind === 'cloth' ? 24 : 32;
    near.sort((a, b) => a.d - b.d);
    near.length = Math.min(cap, near.length);
    const next = new Set(near.map((n) => n.i));
    if (next.size === b.active.size && near.every((n) => b.active.has(n.i))) return;
    if (old) {
      b.base ??= old.instanceMatrix.array.slice();
      for (const i of b.active)
        if (!next.has(i)) old.instanceMatrix.array.set(b.base.subarray(i * 16, i * 16 + 16), i * 16);
      for (const { i } of near) old.setMatrixAt(i, hidden);
      old.instanceMatrix.needsUpdate = true;
    }
    b.active = next;
    for (const pool of pools.values()) for (const im of pool) im.count = 0;
    for (const { i } of near) {
      const r = rows[i];
      if (model === 'hide') continue;
      const id = r.prop || b.variants[i % b.variants.length];
      const template = library.get(kind).get(id);
      if (!pools.has(id)) {
        const meshes = [template, ...template.children].map((part) => {
          // 小件沿用商场顶点色和漫反射，发光屏与金属保留原材质。
          const mat = part.material;
          if (!displayMaterials.has(mat))
            displayMaterials.set(
              mat,
              kind === 'jewel' || mat.emissive?.getHex()
                ? mat
                : new T.MeshLambertMaterial({ vertexColors: true }),
            );
          const display = displayMaterials.get(mat);
          const im = new T.InstancedMesh(part.geometry, display, Math.min(rows.length, cap));
          im.name = 'prop_' + kind + '_' + part.name;
          im.count = 0;
          im.frustumCulled = false;
          group.add(im);
          return im;
        });
        pools.set(id, meshes);
      }
      template.geometry.boundingBox.getSize(dimensions);
      let x = r.u * sgn,
        y = r.y,
        z = r.v,
        angle = Math.PI,
        sz = 1;
      dummy.scale.setScalar(1);
      if (kind === 'book') {
        const side = r.sx > r.sz;
        angle = side ? (-Math.sign(x) * Math.PI) / 2 : Math.PI;
        dummy.scale.set(
          Math.min(r.sx, r.sz) / dimensions.x,
          r.sy / dimensions.y,
          Math.max(r.sx, r.sz) / dimensions.z,
        );
        y -= r.sy / 2;
      } else if (kind === 'cloth') {
        dummy.scale.set(r.sx / dimensions.x, r.sy / dimensions.y, r.sz / dimensions.z);
        y -= r.sy / 2;
      } else if (kind === 'sport') {
        angle = r.sx < r.sz ? Math.PI / 2 : 0;
        sz = Math.max(r.sx, r.sz) / dimensions.x;
        y -= r.sy / 2;
      } else if (kind === 'jewel') {
        const isRing = id.startsWith('ring');
        sz = isRing ? 2.65 : 1.22;
        if (y === 1.05) y = 1.035;
        else if (y === 1.035) y = 1.03;
        else if (y < 0.97) y = Math.floor(y / 0.3) * 0.3;
        else y = 0.958;
        if (Math.abs(x) > 4) angle = (-Math.sign(x) * Math.PI) / 2;
      } else if (kind === 'beauty') {
        sz = ((r.sy || 1) * 0.1) / dimensions.y;
        y = r.y === 1.1 ? 1.04 : y - (r.sy || 1) * 0.05;
        if (Math.abs(x) > 4) angle = (-Math.sign(x) * Math.PI) / 2;
      } else if (kind === 'market') {
        sz = r.sy ? r.sy / dimensions.y : 0.14 / Math.max(dimensions.x, dimensions.y);
        y -= r.sy ? r.sy / 2 : 0.07;
        const width = r.face ? r.sz : r.sx,
          depth = r.face ? r.sx : r.sz;
        if (width && dimensions.x * sz > width) dummy.scale.x = width / (dimensions.x * sz);
        if (depth && dimensions.z * sz > depth) dummy.scale.z = depth / (dimensions.z * sz);
        if (r.face) angle = r.face * sgn;
      } else if (kind === 'tableware') {
        sz = 0.77;
        y -= 0.01;
      }
      dummy.scale.multiplyScalar(sz);
      dummy.rotation.set(0, angle, 0);
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      for (const im of pools.get(id)) im.setMatrixAt(im.count++, dummy.matrix);
    }
    for (const pool of pools.values())
      for (const im of pool) {
        im.visible = im.count > 0;
        if (im.visible) {
          im.computeBoundingSphere();
          im.frustumCulled = true;
        }
        im.instanceMatrix.needsUpdate = true;
      }
  }
  let wait = 0;
  if (!off)
    (ctx.onFrame ??= []).push((dt) => {
      wait -= dt || 0.016;
      if (wait > 0 || !ctx.camera) return;
      wait = 0.18;
      for (const b of batches) update(b);
    });
  return (ctx.props = { list, get, load, register });
}
