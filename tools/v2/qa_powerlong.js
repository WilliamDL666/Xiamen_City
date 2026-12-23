// 宝龙一楼样板一次跑完（地编 2026-12-24）：先跑 qa_zhonghua.js，再 await import('/tools/v2/qa_powerlong.js?c=' + Date.now())，然后依次 __run(__plA) 查毛病、__run(__plB) 拍图、__run(__plC) 量数
// 截图 p1～p8（白天）、n1～n3（夜里）；结果边跑边放进 window.__res
await import('/tools/v2/qa_enter.js?c=' + Date.now()); const v = window.__v2, f = .157, C = [7952.51, -5037.1];
window.PW = (x, z) => [C[0] + x * Math.cos(f) + z * Math.sin(f), C[1] - x * Math.sin(f) + z * Math.cos(f)];
const cnt = m => {const g = m.geometry; return ((g.index ? g.index.count : g.attributes.position?.count || 0) / 3) * (m.isInstancedMesh ? m.count : 1);};
window.__plin = () => {const S = v.ctx.powerlong, B = S?.M.built; let t = 0; const w = o => {if (!o.visible) return; if (o.isMesh) t += cnt(o); if (o.isLOD) {const l = o.levels[o.getCurrentLevel()]?.object; if (l) w(l); return;} for (const c of o.children) w(c);}; if (B?.root.visible) w(B.root);
  const r = v.renderer, au = r.info.autoReset; r.info.autoReset = false; r.info.reset(); v.draw(); const all = r.info.render.triangles; r.info.autoReset = au; return {室内万: +(t / 1e4).toFixed(1), 整帧万: Math.round(all / 1e4), 模式: S?.mode};};
const V = {街对面: [[.6, 78], [0, 40], .06], 南门口两米: [[0, 45], [0, 20], .04], 橱窗前: [[13.2, 46.2], [10.6, 36], .03]}, W = {店里看走道: [[11.2, 39.6], [11.2, 31], 0], 店背面: [[11.2, 27.5], [11.2, 33], .03], 门槛近看: [[3, 46], [2, 41], -.45], 店门槛近看: [[9.5, 45.5], [11, 40.7], -.4], 东门外: [[62, 6], [50, 6], .03]};
const R = window.__res = {}, S = (n, o) => {R.步 = n; if (o) Object.assign(R, o);};
// 先查大毛病：走线（带脚的高度）、掉没掉下去
window.__plA = async () => {S('等搭好'); v.setTod('day'); for (let i = 0; i < 90 && !(v.ctx.powerlong?.uIn?.value >= 1); i++) await __go(PW(0, 52), PW(0, 20), .05, 1000); R.搭好 = v.ctx.powerlong?.uIn?.value ?? '没挂上'; R.走 = {};
  for (const [n, a, b] of [['南门', [0, 52], [0, 24]], ['南门出', [0, 24], [0, 52]], ['鲜芋仙穿过', [11.25, 48], [11.25, 28]], ['走道到街上', [11.25, 28], [11.25, 48]], ['东门', [62, 6], [46, 6]], ['西门', [-62, -6], [-46, -6]], ['北门', [0, -47], [0, -30]], ['S44关着', [18.75, 48], [18.75, 36]]]) {S('走' + n); const Y0 = v.ctx.powerlong.M.Y0 ?? 0, w = await __walk(PW(...a), PW(...b)); R.走[n] = [w, '脚高', +(v.P.y - Y0).toFixed(2)];} S('走完');};
window.__plB = async () => {let i = 0; for (const [k, [a, b, p]] of Object.entries({...V, ...W})) {S('白天' + k); await __go(PW(...a), PW(...b), p, 1800); await __shot('p' + ++i);} v.setTod('night'); i = 0; for (const [k, [a, b, p]] of Object.entries(V)) {S('夜里' + k); await __go(PW(...a), PW(...b), p, 3000); await __shot('n' + ++i);} S('拍完');};
window.__plC = async () => {v.setTod('day'); for (const [k, [a, b, p]] of Object.entries(V)) {await __go(PW(...a), PW(...b), p, 1500); R['面数' + k] = __plin();} for (let q = 1; q <= 3; q++) R['进门' + q] = await __enter([PW(0, 64), PW(0, 34), PW(0, 16)], '宝龙' + q, 1 / 30); R.错误 = window.__err.slice(0, 4); S('全完');};
export default true;
