// 道路精修的整城检查（页面控制台：const q = await import('/tools/v2/qa_refine.js'); await q.shots('改后')），图发到 qa_shot.mjs（端口 8768）
const V = window.__v2, wait = ms => new Promise(r => setTimeout(r, ms));
export const CAM = {"s_drive":[-1067.09,7.02,-783.78,-1079.52,6.1,-814.5],"s_high":[-1067.72,13.1,-778.92,-1078.09,5.32,-820.72],"s_walk":[-1065.7,6.19,-794.4,-1077.56,6.31,-818.01],"s_end":[-1048.55,5.97,-754.9,-1053.25,3.74,-768.67],"s_end2":[-1088.07,5.97,-904.22,-1083.18,3.54,-890.5],"q_walk":[-950.4,3.7,242.27,-969.43,3.1,225.92],"q_sea":[-955.34,4.3,251.7,-972.51,3,229.06],"q_high":[-931.86,10.6,260.72,-966.53,2,225.81],"q_end":[-893.2,4.2,310.49,-908.07,2.5,294.27],"q_end2":[-992.49,4.2,199.77,-981.22,2.5,213.67]};
export async function cam(c, w = 1280, h = 720) {
  const {camera, controls, ctx} = V, [x, y, z, a, b, d] = Array.isArray(c) ? c : CAM[c]; V.setMode('fly'); ctx.renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  await V.city.loadAround(x, z, 500);
  const put = () => {camera.position.set(x, y, z); const t = 30 / Math.hypot(a - x, b - y, d - z); controls.minDistance = 0; controls.target.set(x + (a - x) * t, y + (b - y) * t, z + (d - z) * t); camera.lookAt(controls.target);}; put();
  for (let i = 0; i < 12; i++) {V.step(.1); put(); V.city.update(camera.position, controls.target, 1, true); if (i % 4 === 3) await wait(60);} for (let i = 0; i < 14; i++) {V.step(.016); put(); V.draw(); await wait(50);}   // 新建的地形、楼要多画几帧才露面
}
export async function shot(name, c, w, h) {await cam(c, w, h); V.draw(); const d = V.ctx.renderer.domElement.toDataURL('image/jpeg', .86); await fetch('http://127.0.0.1:8768/' + encodeURIComponent(name) + '.jpg', {method: 'POST', body: d});}
// 一帧多久：画完等显卡，来回各量几遍取中位
export function time(n = 40) {const gl = V.ctx.renderer.getContext(), px = new Uint8Array(4), l = []; for (let i = 0; i < n; i++) {const t = performance.now(); V.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); l.push(performance.now() - t);} l.sort((a, b) => a - b); return [+l[n >> 1].toFixed(2), V.ctx.renderer.info.render.calls, V.ctx.renderer.info.render.triangles];}
// 精修段自己花多少：开、关轮流画，取差的中位（关 = 不画新东西；旧的人行道已经不在了，所以这是偏高的算法）
export async function cost(c, n = 60) {await cam(c); const B = V.ctx.refine.built, K = V.ctx.refine.K, gl = V.ctx.renderer.getContext(), px = new Uint8Array(4), d = [], a = [], one = () => {const t = performance.now(); V.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t;};
  const set = v => {for (const b of B) b.g.visible = v && b.was; K.on.value = v ? 1 : 0;}; for (const b of B) b.was = b.g.visible; for (let i = 0; i < n; i++) {const f = i % 2; set(f); const x = one(); set(!f); const y = one(); d.push(f ? x - y : y - x); a.push(f ? x : y);} set(true); const m = l => l.sort((p, q) => p - q)[l.length >> 1]; return {多花: +m(d).toFixed(2), 整帧: +m(a).toFixed(2)};}
// 走一遍：沿一条线每半米问一次「能站多高、挡不挡」，和上一步差超过 0.3 米算卡脚
export function walk(P, v, u0 = 2, u1 = 1e9) {const out = []; let y = null; for (const p of P) {if (p.u < u0 || p.u > u1) continue; const x = p.x + p.nx * v, z = p.z + p.nz * v; if (y === null) {V.walk(x, z); y = V.P.y;} let h = -1e9; for (const s of V.ctx.surfaces) {const q = s(x, z, y + .3); if (q != null && q <= y + .7 && q > h) h = q;} const g = V.ground(x, z); if (g > h && g <= y + .7) h = g;
  if (Math.abs(h - y) > .3) out.push(['高差', p.u, +(h - y).toFixed(2)]); if (V.ctx.blocked(x, z, h)) out.push(['挡住', p.u, +x.toFixed(1), +z.toFixed(1)]); y = h;} return out;}
