// ---------- 运动道具摆放（地编 2026-12-04）：生图建模的 assets/bld/sport_*.glb 按位置表实例化 ----------
// 一个模型里每个网格做一个 InstancedMesh（同一种道具不管摆多少个，绘制次数 = 模型里的网格数）。
// 位置表：[{x, y, z, ry, sx?, sy?, sz?}]，ry 是模型 +Z 朝向（atan2(dx, dz)）。加载失败返回 null，调用方用自己的几何体顶上。
const CACHE = {};
export function loadProp(ctx, name) {
  if (!ctx.GL) return Promise.resolve(null);
  return CACHE[name] || (CACHE[name] = ctx.GL.loadAsync(`../assets/bld/${name}.glb`).then(g => g.scene).catch(e => {console.warn('运动道具', name, e); return null;}));
}
export async function placeProp(ctx, name, list, opt = {}) {
  if (!list.length) return null;
  const src = await loadProp(ctx, name); if (!src) return null;
  const {THREE, scene} = ctx, grp = new THREE.Group(); grp.name = 'prop_' + name;
  src.updateMatrixWorld(true);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
  src.traverse(o => {
    if (!o.isMesh) return;
    const mat = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
    for (const m of [].concat(mat)) {m.userData.toy = true; if (opt.emissive) {m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = opt.emissive;}}
    const im = new THREE.InstancedMesh(o.geometry, mat, list.length);
    list.forEach((p, i) => {M.compose(V.set(p.x, p.y, p.z), Q.setFromAxisAngle(Y, p.ry || 0), S.set(p.sx || 1, p.sy || 1, p.sz || 1)); M.multiply(o.matrixWorld); im.setMatrixAt(i, M);});
    im.castShadow = opt.shadow !== false; im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im);
  });
  scene.add(grp);
  return grp;
}
