// ---------- 厦门大学精修（生图建模 2026-12-11 起，总策划：「复刻厦门大学本来的样子，交互性强一点」）----------
// 分批：① 建南大会堂 + 南安、南光、成智、成义四栋配楼 + 礼堂室内和演出（本文件 + xmu_jiannan.js）
//       ② 群贤、嘉庚楼群、芙蓉湖黑天鹅、图书馆   ③ 宿舍区、食堂、宿舍和阶梯教室   ④ 校门、芙蓉隧道涂鸦、共享单车、学生、校园导览
// 模型：tools/v2/bld/xmu/b_*.py（Blender，嘉庚风格部件库 jg.py）→ assets/xmu/jn_*.glb；位置朝向来自 OSM 占地（和 Esri 卫星图对过），
//   见 tools/v2/bld/xmu/fp_jn.json。旧的建南贴图模型（landmarks2.js）?oldxmu 时才用。
// 校区（OSM way 154986493）里的楼高以这里为准（地编 city_hfix 那边避开）；原来那几栋 OSM 方块楼用 city.hideAt 藏掉。
const V = 1;                     // 改了 GLB 就加一（浏览器缓存）
export const XMU_BLD = {
  jn_hall:     {c: [292.11, 656.26], face: -0.192, hide: 40, walk: true},       // 建南大会堂（能走进去，碰撞在 xmu_jiannan.js）
  jn_nanan:    {c: [195.94, 669.66], face: 0.2269, hide: 30},                    // 南安楼
  jn_nanguang: {c: [380.81, 691.15], face: -0.3142, hide: 30},                   // 南光楼
  jn_chengzhi: {c: [104.62, 713.84], face: 0.6109, hide: 30},                    // 成智楼
  jn_chengyi:  {c: [457.36, 689.59], face: 0.1745, hide: 26},                    // 成义楼
};

export async function makeXmu(ctx) {
  const {THREE, scene, ground, GL} = ctx;
  const glassMats = [];
  const hullOf = (pts) => {      // 2D 凸包
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], hi = [];
    for (const p of pts) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p);}
    for (let i = pts.length - 1; i >= 0; i--) {const p = pts[i]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], p) <= 0) hi.pop(); hi.push(p);}
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  };
  const addColl = p => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of p) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
    const o = {p, bb: [x0, z0, x1, z1]}; if (ctx.addColl) ctx.addColl(o); else ctx.colliders.push(o);};
  const out = {}, NT = [];        // NT：楼的占地（世界坐标多边形），里面不长树
  await Promise.all(Object.entries(XMU_BLD).map(async ([k, b]) => {
    const gl = await GL.loadAsync(`../assets/xmu/${k}.glb?v=${V}`), root = gl.scene;
    const [cx, cz] = b.c, y0 = ground(cx, cz);
    root.position.set(cx, y0, cz); root.rotation.y = b.face;
    root.traverse(o => {if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (!m) return;
      if (/glass/.test(m.name)) {if (!m.userData.jgPrep) {m.userData.jgPrep = 1; m.emissive = new THREE.Color('#ffd49a'); m.emissiveIntensity = 0; glassMats.push(m);}}
      else {m.side = THREE.DoubleSide; m.userData.toy = true;}});
    scene.add(root); root.updateMatrixWorld(true);
    if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(cx, cz, b.hide); else (ctx.cityHide = ctx.cityHide || []).push({x: cx, z: cz, r: b.hide});
    // 碰撞：墙身离地 1～4 米那一圈的凸包（台阶让人走）；礼堂能进去，另算
    if (!b.walk) {const P2 = [], v = new THREE.Vector3();
      root.traverse(o => {if (!o.isMesh || /glass/.test(o.material?.name || '')) return; const pa = o.geometry.attributes.position;
        for (let i = 0; i < pa.count; i += 3) {v.fromBufferAttribute(pa, i); if (v.y > 1 && v.y < 4) {v.applyMatrix4(o.matrixWorld); P2.push([v.x, v.z]);}}});
      if (P2.length > 2) {const h = hullOf(P2); addColl(h); NT.push(h);}}
    else {const c = Math.cos(b.face), s = Math.sin(b.face); NT.push([[-26, -34.5], [26, -34.5], [26, 37], [-26, 37]].map(([lx, lz]) => [cx + lx * c + lz * s, cz - lx * s + lz * c]));}
    out[k] = {root, y0, ...b};
  }));
  ctx.onTod.push(t => glassMats.forEach(m => m.emissiveIntensity = t.night * .55));
  // 楼里不长树（城市数据的树有几棵正好落在礼堂里）：登记 noTree，已经种好的近处地块让它重种
  {const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
    const BB = NT.map(r => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of r) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0 - 3, z0 - 3, x1 + 3, z1 + 3];});
    const prev = ctx.noTree; ctx.noTree = (x, z, sc) => NT.some((r, i) => {const b = BB[i]; if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) return false; return pip(r, x, z) || pip(r, x + 2, z) || pip(r, x - 2, z) || pip(r, x, z + 2) || pip(r, x, z - 2);}) || !!(prev && prev(x, z, sc));
    if (ctx.city && ctx.city.chunks) for (const c of ctx.city.chunks) if (c.treeMode && Math.abs(c.cx - 290) < 450 && Math.abs(c.cz - 680) < 300) c.treeMode = -1;}
  ctx.xmu = {bld: out};
  // 建南大会堂室内：门厅、观众厅、舞台、演出
  try {(await import('./xmu_jiannan.js?v=744')).makeJiannanHall(ctx, out.jn_hall);} catch (e) {console.error('建南大会堂室内', e);}
  return ctx.xmu;
}
