// 地编 12-18 流畅度测法（在 ?debug 页面里 await import('/tools/v2/qa_fly.js') 后用）：
//   fly(A, B)：25 米高、每秒 30 米从 A 飞到 B，每帧 step + draw，统计超 33 / 50 毫秒的帧；同时记各更新函数的平均和最长
//   跑之前先 setup()：白天、晴天、上午 10 点，挂上计时
const V = window.__v2, R = await import('/tools/v2/qa_refine.js');
export const PF = {};
export const ROUTES = {中山路到东渡: [[-1597, -1279], [-1712, -4060]], 成功大道到忠仑公园: [[4300, -6000], [5900, -4650]], 沙坡尾到演武大桥: [[-737, 114], [-331, 837]]};
export function setup() {
  V.ctx.game.clock = () => 600; try {V.ctx.weather.set('sunny');} catch (e) {} V.setTod('day');
  const wrap = (o, k, lab) => {const f = o[k]; if (f.__w) return; const g = function (...a) {const t = performance.now(); const r = f.apply(this, a); (PF[lab] ||= []).push(performance.now() - t); return r;}; g.__w = 1; o[k] = g;};
  wrap(V.city, 'update', 'city.update'); wrap(V.street, 'update', 'street.update');
  const of = V.ctx.onFrame; for (let i = 0; i < of.length; i++) {if (of[i].__w) continue; const s = of[i].toString().replace(/\s+/g, ' ').slice(0, 50), f = of[i]; of[i] = dt => {const t = performance.now(); f(dt); (PF['of ' + s] ||= []).push(performance.now() - t);}; of[i].__w = 1;}
}
export async function fly(A, B, h = 25, sp = 30, dt = 1 / 30) {
  const {camera, controls} = V, g = V.ctx.renderer.getContext(), px = new Uint8Array(4), L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L;
  await R.cam([A[0], h, A[1], A[0] + ux * 60, 0, A[1] + uz * 60]); for (const x in PF) delete PF[x];
  const out = [], st = [], holes = [];
  for (let s = 0; s < L; s += sp * dt) {
    const x = A[0] + ux * s, z = A[1] + uz * s, t0 = performance.now(), gy = Math.max(0, V.ground(x, z));
    camera.position.set(x, h + gy, z); controls.target.set(x + ux * 60, Math.max(0, V.ground(x + ux * 60, z + uz * 60)), z + uz * 60); camera.lookAt(controls.target);
    V.step(dt); const t1 = performance.now(); V.draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const t2 = performance.now(); out.push(t2 - t0); st.push(t1 - t0);
    if (out.length % 15 === 0) {const c = V.city.chunks.find(c => Math.abs(c.cx - x) < 128 && Math.abs(c.cz - z) < 128); if (c && c.d && !c.terrain && !c.farB) holes.push(Math.round(s));}   // 脚下的块没有地形 = 空地
    if (out.length % 30 === 0) await new Promise(r => setTimeout(r, 0));
  }
  const sum = {}; for (const [k, l] of Object.entries(PF)) sum[k] = [+(l.reduce((a, b) => a + b, 0) / out.length).toFixed(2), +Math.max(...l).toFixed(0)];
  const q = (l, p) => {const s = [...l].sort((a, b) => a - b); return +s[Math.floor(s.length * p)].toFixed(1);};
  return {n: out.length, med: q(out, .5), p95: q(out, .95), max: +Math.max(...out).toFixed(0), over33: out.filter(x => x > 33).length, over50: out.filter(x => x > 50).length, stepOver33: st.filter(x => x > 33).length, drawOver33: out.filter((x, i) => x - st[i] > 33).length, big: out.map((x, i) => [i, Math.round(st[i]), Math.round(x - st[i])]).filter(r => r[1] + r[2] > 50).slice(0, 40), stepMax: +Math.max(...st).toFixed(0), holes: holes.length, top: Object.entries(sum).sort((a, b) => b[1][1] - a[1][1]).slice(0, 5)};
}
export async function both() {setup(); const r = {}; for (const [k, [A, B]] of Object.entries(ROUTES)) r[k] = await fly(A, B); return r;}
// 对比图：镜头放好后再走 3 秒（天气、灯光过渡走完），每步都重摆镜头，最后摆好就画、就拍；返回镜头朝向，两张对比图核对用
export async function shotFixed(name, c, w = 1024, h = 576) {
  const {camera, controls} = V, T = V.ctx.THREE; await R.cam(c, w, h); try {V.ctx.weather.set('sunny');} catch (e) {} V.setTod('day');
  const put = () => {camera.position.set(c[0], c[1], c[2]); controls.target.set(c[3], c[4], c[5]); camera.lookAt(c[3], c[4], c[5]); camera.updateMatrixWorld();};
  for (let i = 0; i < 60 || V.ctx.weather.get().p.cover > .005 && i < 1500; i++) {V.step(.05); put(); if (i % 10 === 9) await new Promise(r => setTimeout(r, 30));}   // 天气过渡走完（云量归零）再拍
  const fx = V.ctx.fx; if (fx) {V.ctx.renderer.setPixelRatio(1); fx.composer?.setPixelRatio?.(1); fx.nightFX?.setPixelRatio?.(1);}   // 自动分辨率会中途改像素比，拍照时固定成 1，免得只截到一部分
  put(); V.draw(); const d = V.ctx.renderer.domElement.toDataURL('image/jpeg', .86); await fetch('http://127.0.0.1:8768/' + encodeURIComponent(name) + '.jpg', {method: 'POST', body: d});
  const v = new T.Vector3(); camera.getWorldDirection(v); return [camera.fov, ...camera.position.toArray().map(Math.round), ...v.toArray().map(x => +x.toFixed(3)), V.ctx.weather.get().kind];
}
