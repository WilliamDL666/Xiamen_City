// 宝龙一楼样板一次跑完（地编 2026-12-24）：先跑 qa_zhonghua.js，再 await import('/tools/v2/qa_powerlong.js?c=' + Date.now())，然后 __run(__pl)
// 截图 p1～p8（白天）、n1～n3（夜里），走线带高度，进南门 3 遍的最长一帧；结果边跑边放进 window.__res
await import('/tools/v2/qa_enter.js?c=' + Date.now()); const v = window.__v2, f = .157, C = [7952.51, -5037.1];
window.PW = (x, z) => [C[0] + x * Math.cos(f) + z * Math.sin(f), C[1] - x * Math.sin(f) + z * Math.cos(f)];
const cnt = m => {const g = m.geometry; return ((g.index ? g.index.count : g.attributes.position?.count || 0) / 3) * (m.isInstancedMesh ? m.count : 1);};
window.__plin = () => {const S = v.ctx.powerlong, B = S?.M.built; let t = 0; const w = o => {if (!o.visible) return; if (o.isMesh) t += cnt(o); if (o.isLOD) {const l = o.levels[o.getCurrentLevel()]?.object; if (l) w(l); return;} for (const c of o.children) w(c);}; if (B?.root.visible) w(B.root);
  const r = v.renderer, au = r.info.autoReset; r.info.autoReset = false; r.info.reset(); v.draw(); const all = r.info.render.triangles; r.info.autoReset = au; return {室内万: +(t / 1e4).toFixed(1), 整帧万: Math.round(all / 1e4), 模式: S?.mode};};
window.__pl = async () => {const R = window.__res = {}; const V = {街对面: [[.6, 78], [0, 40], .06], 南门口两米: [[0, 45], [0, 20], .04], 橱窗前: [[13.2, 46.2], [10.6, 36], .03]}, W = {鲜芋仙店里: [[11.2, 39.6], [11.2, 33], 0], 门厅: [[0, 38], [0, 10], .03], 门槛近看: [[3, 46], [2, 41], -.45], 店门槛近看: [[9.5, 45.5], [11, 40.7], -.4], 东门外: [[62, 6], [50, 6], .03]};
  __tod('白天'); for (let i = 0; i < 90 && !(v.ctx.powerlong?.uIn?.value >= 1); i++) await __go(PW(0, 52), PW(0, 20), .05, 1000); R.搭好 = v.ctx.powerlong?.uIn?.value;
  let i = 0; for (const [k, [a, b, p]] of Object.entries({...V, ...W})) {await __go(PW(...a), PW(...b), p, 1800); await __shot('p' + ++i); R[k] = __plin();}
  R.走 = {}; for (const [n, a, b] of [['南门', [0, 52], [0, 24]], ['南门出', [0, 24], [0, 52]], ['鲜芋仙', [11.25, 48], [11.25, 38]], ['东门', [62, 6], [46, 6]], ['西门', [-62, -6], [-46, -6]], ['北门', [0, -47], [0, -34]], ['S44关着', [18.75, 48], [18.75, 36]]]) R.走[n] = await __walk(PW(...a), PW(...b));
  for (let q = 1; q <= 3; q++) R['进门' + q] = await __enter([PW(0, 64), PW(0, 34), PW(0, 16)], '宝龙' + q, 1 / 30);
  __tod('夜里'); i = 0; for (const [k, [a, b, p]] of Object.entries(V)) {await __go(PW(...a), PW(...b), p, 3000); await __shot('n' + ++i);}
  R.错误 = window.__err.slice(0, 4); R.完 = 1; return 'ok';};
export default true;
