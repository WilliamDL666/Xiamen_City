// 检查：满城跑一圈回来，整帧绘制次数按类别拆开（地编 city.js 降绘制，2026-11-30）
// 用法：游戏页面开着，fetch 这个文件 eval；
//   await DC.tour()        —— 镜头依次飞到全城几处（每处等加载），最后回到起点
//   DC.measure()           —— 当前画面：总绘制、三角形，以及分别藏掉 地形 / 楼 / 树 / 近处细节 / 水 / 远处大块 后少了多少
//   await DC.views()       —— 几个固定视角（步行街景、半空、高空俯瞰）各量一次
window.DC = (() => {
  const v = __v2, C = v.ctx, city = v.city, wait = ms => new Promise(r => setTimeout(r, ms));
  const R = C.renderer, Sc = C.scene, gl = R.getContext();
  function render() {R.info.autoReset = false; R.info.reset(); R.render(Sc, v.camera); gl.finish(); const o = {calls: R.info.render.calls, tris: R.info.render.triangles}; R.info.autoReset = true; return o;}
  function cats() {
    const ch = city.chunks, out = {terrain: [], bld: [], trees: [], near: [], water: [], blocks: [], treeBlocks: []};
    for (const c of ch) {if (c.terrain) out.terrain.push(c.terrain); if (c.bld) out.bld.push(...c.bld); if (c.trees) out.trees.push(...c.trees); if (c.near) out.near.push(...c.near); if (c.water) out.water.push(c.water);}
    const known = new Set(Object.values(out).flat());
    if (city.blocks) for (const b of city.blocks.values()) out.blocks.push(...b.meshes);
    if (city.treeBlocks) for (const b of city.treeBlocks.values()) out.treeBlocks.push(...b.meshes);
    return out;
  }
  function measure() {
    const base = render(), res = {total: base.calls, tris: base.tris}, K = cats();
    for (const [k, list] of Object.entries(K)) {const vis = list.filter(m => m.visible); vis.forEach(m => m.visible = false); const r = render(); vis.forEach(m => m.visible = true); res[k] = {n: list.length, calls: base.calls - r.calls, tris: base.tris - r.tris};}
    return res;
  }
  const SPOTS = [[0, -2000], [-1500, -1000], [-2000, -4000], [1500, -3500], [3000, -5500], [600, -800], [-600, 500], [2200, -3000]];
  async function tour(ms = 7000) {const s = [v.P.x, v.P.z]; for (const [x, z] of SPOTS) {v.view(x, z, 300); await wait(ms);} v.view(s[0], s[1], 300); await wait(ms); return SPOTS.length;}
  async function views() {
    const out = {};
    const VW = [['步行·中山路', () => v.walkAt(-1700, -1400, 1.2)], ['步行·嘉禾路', () => v.walkAt(2900, -4850, 2.5)], ['半空', () => v.view(-500, -1500, 300)], ['高空', () => v.view(500, -2500, 1500)]];
    for (const [k, f] of VW) {f(); await wait(6000); for (let i = 0; i < 4; i++) {v.step(1 / 30, 3); await wait(500);} out[k] = measure();}
    return out;
  }
  // 一帧（含阴影那一遍）每次绘制算到「场景顶层对象」头上，再按加它的文件（网址带 ?tagsrc 时 main.js 记在 userData.src）汇总；city.js 的再按类别细分
  function byModule(top = 25) {
    const roots = new Map(), K = cats(), catOf = new Map(); for (const [k, l] of Object.entries(K)) for (const m of l) catOf.set(m, k);
    const rootOf = o => {while (o.parent && o.parent !== Sc) o = o.parent; return o;};
    const f0 = R.renderBufferDirect; let shadow = false;
    R.renderBufferDirect = function (cam, scene, geo, mat, obj, grp) {const r = rootOf(obj), c = catOf.get(r) || catOf.get(obj); const key = (r.userData.src || '?') + (c ? '·' + c : ''); let e = roots.get(r); if (!e) roots.set(r, e = {key, n: 0, sh: 0, tris: 0}); if (cam.isOrthographicCamera || cam.isPerspectiveCamera && cam !== v.camera) e.sh++; else e.n++; e.tris += (geo.index ? geo.index.count : geo.attributes.position ? geo.attributes.position.count : 0) / 3 * (obj.isInstancedMesh ? obj.count : 1); return f0.apply(this, arguments);};
    let tot; try {tot = render();} finally {R.renderBufferDirect = f0;}
    const mods = {}; for (const [r, e] of roots) {const m = mods[e.key] || (mods[e.key] = {calls: 0, shadow: 0, objs: 0}); m.calls += e.n; m.shadow += e.sh; m.objs++;}
    const big = [...roots].sort((a, b) => (b[1].n + b[1].sh) - (a[1].n + a[1].sh)).slice(0, top).map(([r, e]) => {const b = new THREE_.Box3().setFromObject(r), c = b.getCenter(new THREE_.Vector3()), s = b.getSize(new THREE_.Vector3());
      return [e.key, r.name || r.type, e.n, e.sh, Math.round(c.x), Math.round(c.z), Math.round(Math.max(s.x, s.z)), Math.round(Math.hypot(c.x - v.camera.position.x, c.z - v.camera.position.z))];});
    return {total: tot.calls, mods: Object.fromEntries(Object.entries(mods).sort((a, b) => (b[1].calls + b[1].shadow) - (a[1].calls + a[1].shadow))), big};
  }
  const THREE_ = C.THREE;
  return {render, measure, tour, views, cats, byModule};
})();
