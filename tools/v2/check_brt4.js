// 检查：BRT 高架边 (1669, −2795) 步行视角，满城飞一圈回来，朝四个方向各量一次绘制、面数，按模块列面数大头；可选每个方向截图（地编 降绘制 / 降面数，2026-11-30）
// 用法：游戏页面开着（网址带 ?tagsrc 才分得出模块），fetch tools/v2/check_drawcalls.js 和这个文件 eval，然后 await BRT4.run('tag', true)
window.BRT4 = (() => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function go(yaw) {const v = __v2; v.setMode('walk'); v.walkAt(1669, -2795, yaw); v.P.yaw = yaw; v.P.pitch = .03; v.step(1 / 30, 2);
    for (let k = 0; k < 4; k++) {v.city.update(v.camera.position, v.P, 1, true); await wait(300);} for (let k = 0; k < 8; k++) {v.step(1 / 30, 20); await wait(200);}}
  function modTris() {const v = __v2, C = v.ctx, R = C.renderer, Sc = C.scene; const M = {}; const K = DC.cats(), catOf = new Map(); for (const [k, l] of Object.entries(K)) for (const m of l) catOf.set(m, k);
    const rootOf = o => {while (o.parent && o.parent !== Sc) o = o.parent; return o;}; const f0 = R.renderBufferDirect;
    R.renderBufferDirect = function (c, s, geo, mat, obj, grp) {const r = rootOf(obj), cc = catOf.get(r) || catOf.get(obj), src = (r.userData.src || '?') + (cc ? '·' + cc : ''); const pc = geo.index ? geo.index.count : (geo.attributes.position ? geo.attributes.position.count : 0); M[src] = (M[src] || 0) + pc / 3 * (obj.isInstancedMesh ? obj.count : 1); return f0.apply(this, arguments);};
    let tot; try {tot = DC.render();} finally {R.renderBufferDirect = f0;}
    return {calls: tot.calls, tris: Math.round(tot.tris / 1e4) / 100, top: Object.entries(M).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => k + ' ' + Math.round(n / 1000) + 'k').join(' | ')};}
  async function run(tag, snap) {await DC.tour(4000); const out = {}; for (const y of [0, 1.57, 3.14, 4.71]) {await go(y); out['yaw' + y] = modTris(); if (snap) await __v2.snap('brt_' + tag + '_' + Math.round(y * 100));} return out;}
  return {run, go, modTris};
})();
