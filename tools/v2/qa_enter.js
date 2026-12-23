// 走进商场那一下卡不卡（地编 2026-12-24）：先跑 qa_mall.js，再 await import('/tools/v2/qa_enter.js?c=' + Date.now())
// __enter([[x, z], …], 名)：照真的一帧一帧走（每帧画完等显卡做完再记时），报最长几帧各在哪、慢在哪一段（逻辑 / 画 / 等显卡）、那一帧多传了几张贴图几块几何几个着色程序、内存掉了多少（= 浏览器在收垃圾）
const v = window.__v2, sl = t => new Promise(r => setTimeout(r, t)), R = v.renderer, gl = R.getContext(), px = new Uint8Array(4), F = v.ctx.onFrame;
window.__enter = async (P, name, speed = 1 / 60) => {window.__eyeOn = false; const cost = [], raw = F.slice(); F.forEach((f, i) => {F[i] = d => {const t = performance.now(); f(d); cost[i] = performance.now() - t;};});
  const long = []; let po = null; try {po = new PerformanceObserver(l => {for (const e of l.getEntries()) long.push([Math.round(e.startTime), Math.round(e.duration)]);}); po.observe({entryTypes: ['longtask']});} catch (e) {}
  const L = [], key = x => dispatchEvent(new KeyboardEvent(x, {code: 'KeyW', key: 'w', bubbles: true})), mem = () => performance.memory.usedJSHeapSize / 1048576; let stuck = null;
  try {v.walkAt(P[0][0], P[0][1], Math.atan2(P[1][0] - P[0][0], P[1][1] - P[0][1])); for (let i = 0; i < 90; i++) {v.step(1 / 30, 1); v.draw(); await sl(8);}   // 起点先站稳 3 秒
    key('keydown'); let i0 = R.info, a = {t: i0.memory.textures, g: i0.memory.geometries, p: i0.programs.length, m: mem()};
    for (let s = 1; s < P.length; s++) {let still = 0, last = 1e9; for (let i = 0; i < 1500; i++) {const d = Math.hypot(P[s][0] - v.P.x, P[s][1] - v.P.z); if (d < .7) break; v.P.yaw = Math.atan2(P[s][0] - v.P.x, P[s][1] - v.P.z); cost.length = 0;
      const t0 = performance.now(); v.step(speed, 1); const t1 = performance.now(); v.draw(); const t2 = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t3 = performance.now();
      const n = R.info, b = {t: n.memory.textures, g: n.memory.geometries, p: n.programs.length, m: mem()}; let h = 0; for (let q = 0; q < cost.length; q++) if ((cost[q] || 0) > (cost[h] || 0)) h = q;
      L.push({ms: t3 - t0, 位置: [+v.P.x.toFixed(1), +v.P.z.toFixed(1)], 逻辑: t1 - t0, 画: t2 - t1, 等显卡: t3 - t2, 最慢回调: `${(raw[h]?.name || String(raw[h] || '').slice(0, 60))} ${(cost[h] || 0).toFixed(0)}`, 贴图: b.t - a.t, 几何: b.g - a.g, 程序: b.p - a.p, 堆MB: +(b.m - a.m).toFixed(0), at: t0}); a = b;
      if (Math.abs(last - d) < .003) {if (++still > 40) {stuck = [s, +d.toFixed(1)]; break;}} else still = 0; last = d; await sl(0);} if (stuck) break;}
  } finally {key('keyup'); raw.forEach((f, i) => {F[i] = f;}); po?.disconnect();}
  const S = L.map(q => q.ms).sort((a, b) => a - b), top = L.slice().sort((a, b) => b.ms - a.ms).slice(0, 4).map(q => ({...q, ms: Math.round(q.ms), 逻辑: Math.round(q.逻辑), 画: Math.round(q.画), 等显卡: Math.round(q.等显卡), at: Math.round(q.at)}));
  return {name, 帧: L.length, 卡住: stuck, 中位: Math.round(S[S.length >> 1]), 最长: Math.round(S[S.length - 1]), 过100毫秒: S.filter(x => x > 100).length, top, 内存MB: Math.round(mem())};};
export default true;
