// 商场「看得见真室内」样板一次跑完（地编 2026-12-24）：先跑 qa_zhonghua.js，再 await import('/tools/v2/qa_storefront.js?c=' + Date.now())，然后 __all()
// 白天三张图、各处面数、进中华城和进 SM 各走 3 遍的最长一帧；结果边跑边放进 window.__res
await import('/tools/v2/qa_enter.js?c=' + Date.now()); const v = window.__v2;
const cnt = m => {const g = m.geometry; return ((g.index ? g.index.count : g.attributes.position?.count || 0) / 3) * (m.isInstancedMesh ? m.count : 1);};
window.__indoor = () => {const B = v.ctx.zhonghua.M.built, R = {}; let t = 0; const walk = (o, k) => {if (!o.visible) return; if (o.isMesh) {const c = cnt(o); t += c; R[k] = (R[k] || 0) + c;} if (o.isLOD) {const l = o.levels[o.getCurrentLevel()]?.object; if (l) walk(l, k); return;} for (const c of o.children) walk(c, k);};
  if (B.root.visible) for (const c of B.root.children) walk(c, /^folk/.test(c.name) ? '人' : /^店里/.test(c.name) ? '店里' : c.userData.lv !== undefined ? '层' + c.userData.lv : '公共');
  const r = v.renderer, au = r.info.autoReset; r.info.autoReset = false; r.info.reset(); v.draw(); const all = r.info.render.triangles; r.info.autoReset = au; return {室内万: +(t / 1e4).toFixed(1), 整帧万: Math.round(all / 1e4), 模式: v.ctx.zhonghua.mode, 明细万: Object.fromEntries(Object.entries(R).map(([k, q]) => [k, +(q / 1e4).toFixed(1)]))};};
window.__all = async () => {const R = window.__res = {}, V = {街对面: [[-38.6, 37], [-40.2, 16], .1], 门口两米: [[-40, 18.8], [-40, 0], .05], 橱窗前: [[-47.5, 21.2], [-50.5, 12], .05], 南区正门外: [[53, 38], [60, 22], .05], 石顶街后门外: [[-40, -44], [-40, -30], .05]};
  for (let i = 0; i < 60 && !(v.ctx.zhonghua?.uIn?.value >= 1); i++) await __go(TW(-40, 42), TW(-40, 16), .1, 1000);
  __tod('白天'); await __go(TW(-40, 42), TW(-40, 16), .1, 3000);
  let i = 0; for (const [k, [a, b, p]] of Object.entries(V)) {await __go(TW(...a), TW(...b), p, 1500); await __shot('w' + ++i); R[k] = __indoor();}
  for (const z of [62, 58, 54, 50, 46]) await __go(TW(-40, z), TW(-40, 16), .1, 900), await __shot('f' + z);     // 远近切换：离店面 46～30 米
  R.走 = {}; for (const [n, x] of [['F5', -59], ['F6', -49], ['F8', -31], ['F9', -21]]) R.走[n] = await __walk(TW(x, 20.3), TW(x, 13.6)); R.走.正门 = await __walk(TW(-40, 24), TW(-40, -14)); R.走.后门 = await __walk(TW(-40, -42), TW(-40, -30));
  const Z = [TW(-40, 40), TW(-40, 10), TW(-40, -12)], f = [.983, -.184], D = [3180.8, -6692.8], S = [[D[0] - 22 * f[0], D[1] - 22 * f[1]], D, [D[0] + 12 * f[0], D[1] + 12 * f[1]]];
  for (let q = 1; q <= 3; q++) R['中华城' + q] = await __enter(Z, '中华城' + q, 1 / 30);
  if (!window.__noSM) {await __go(S[0], S[1], 0, 15000); for (let q = 1; q <= 3; q++) R['SM' + q] = await __enter(S, 'SM' + q, 1 / 30);}
  R.错误 = window.__err.slice(0, 4); R.完 = 1; return 'ok';};
export default true;
