// 商场里的人（生图建模 12-23，总策划：160 人一帧 170 万三角形太重）
// toyfolk 的 crowd 按穿着分 8 批、每批跨好几层，只要一个人离镜头近，整批都用原模型。
// 这里按「所在层 + 离镜头多远」每次重新分批：近处原模型，中距离中档，再远剪影档，更远不画；
// 只画镜头所在层，看得到中庭时上下一层用剪影档补一点人气。几何直接用 toyfolk 自带的三档，不改 toyfolk.js。
export const FOLK_TIER = {near: 12, nearMax: 8, mid: 28, far: 45, other: 25};   // 实测：走廊、中庭 10 个视角商场加人都在 80 万三角形以内

export function* mallFolk(THREE, folk, parent, items) {   // 生成器：每烤一种穿着让一次帧（一次烤完约 30 毫秒会卡一下）
  // toyfolk 第 21 行：小人不是骨骼模型时走 mergeGeometries，合并失败返回 null（只报错不抛）。这种穿着跳过，人换成能用的穿着，免得空几何把整页画崩
  const NV = folk.stand.length, ok = folk.stand.map(g => !!(g && g.attributes && g.attributes.position)), okV = ok.map((y, v) => y ? v : -1).filter(v => v >= 0);
  if (!okV.length) return {ims: [], update() {}, stats: {near: 0, mid: 0, far: 0, tris: 0, geoTris: []}, count: 0, all: []};
  items = items.map(o => {const v = (o.v ?? 0) % NV; return ok[v] ? o : {...o, v: okV[v % okV.length]};});
  const used = [...new Set(items.map(o => (o.v ?? 0) % NV))].sort((a, b) => a - b);
  // 1) 取三档几何：建一个临时批次，用假镜头把它推到中档、剪影档，toyfolk 会把这两档烤出来缓存在 folkL 里
  const tmp = new THREE.Group(), probe = folk.crowd(tmp, used.map(v => ({x: 0, y: 0, z: 0, ry: 0, v})), 'stand');
  const cam = new THREE.PerspectiveCamera(60, 1, .1, 5000), fakeR = {domElement: {height: 1080}}, GEO = new Map();
  for (let i = 0; i < probe.ims.length; i++) {const im = probe.ims[i]; im.updateMatrixWorld(true);
    for (const dz of [90, 250]) {cam.position.set(0, 0, dz); cam.updateMatrixWorld(true); im.onBeforeRender?.(fakeR, null, cam); im.onAfterRender?.(); yield;}
    const L = im.userData.folkL || [im.geometry]; GEO.set(used[i], [L[0], L[1] || L[0], L[2] || L[1] || L[0]]); im.dispose?.();}
  // 2) 每种穿着 × 三档各一个 InstancedMesh（容量 = 这种穿着的人数），每次更新只改 count 和矩阵
  const by = new Map(used.map(v => [v, []]));
  items.forEach(o => {const v = (o.v ?? 0) % NV, lk = folk.PAL[v] || {}, s = o.s ?? 1; by.get(v).push({...o, v, sx: s * (lk.w || 1), sy: s * (lk.k || 1), tier: -1});});
  const ims = [], slots = [];
  for (const v of used) {const arr = by.get(v); for (let t = 0; t < 3; t++) {const im = new THREE.InstancedMesh(GEO.get(v)[t], folk.mat, arr.length);
      im.count = 0; im.frustumCulled = true; im.userData.folkTier = t; im.name = 'folk' + v + '_' + t; parent.add(im); ims.push(im); slots.push({v, t, im, arr});}}
  const all = [...by.values()].flat();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
  const mats = all.map(o => m4.compose(P.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry || 0), S.set(o.sx, o.sy, o.sx)).clone());
  all.forEach((o, i) => o.i = i);
  const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const st = {near: 0, mid: 0, far: 0, tris: 0, geoTris: used.map(v => GEO.get(v).map(g => Math.round(tri(g))))};
  let last = null;
  // lx, ly, lz：镜头在商场本地坐标；k：镜头所在层；see：看得到中庭（别层也露出来）
  function update(lx, ly, lz, k, see, force = false) {
    if (!force && last && last.k === k && last.see === see && (lx - last.x) ** 2 + (ly - last.y) ** 2 + (lz - last.z) ** 2 < .25) return;
    last = {x: lx, y: ly, z: lz, k, see};
    const T = FOLK_TIER; st.near = st.mid = st.far = st.tris = 0;
    for (const s of slots) s.n = 0;
    const slotOf = new Map(slots.map(s => [s.v * 3 + s.t, s]));
    const near = [];
    for (const o of all) {const d = Math.hypot(o.x - lx, o.y + 1 - ly, o.z - lz), m = o.tier >= 0 ? 1 : 0;   // 已经在某档的多给 1 米，免得来回跳
      let t = -1;
      if (o.k === k) t = d < T.near + m ? 0 : d < T.mid + m ? 1 : d < T.far + m ? 2 : -1;
      else if (see && Math.abs(o.k - k) === 1 && d < T.other + m) t = 2;
      o.tier = t; o.d = d; if (t === 0) near.push(o);}
    if (near.length > T.nearMax) {near.sort((a, b) => a.d - b.d); for (let i = T.nearMax; i < near.length; i++) near[i].tier = 1;}   // 原模型最多这么多人，按远近排，多的降中档
    for (const o of all) {const t = o.tier; if (t < 0) continue; const s = slotOf.get(o.v * 3 + t); s.im.setMatrixAt(s.n++, mats[o.i]); st[['near', 'mid', 'far'][t]]++;}
    for (const s of slots) {const im = s.im; im.count = s.n; im.visible = s.n > 0;
      if (s.n) {im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); st.tris += s.n * tri(im.geometry);}}
    st.tris = Math.round(st.tris);
  }
  return {ims, update, stats: st, count: all.length, all};
}
