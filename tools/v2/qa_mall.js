// 商场外面拍图、按键走路的小工具（地编 2026-12-23，接在 qa_eye.js 后面用）：await import('/tools/v2/qa_mall.js?c=' + Date.now())
import('/tools/v2/qa_guard.js'); await import('/tools/v2/qa_eye.js?c=' + Date.now()); const v = window.__v2, sl = t => new Promise(r => setTimeout(r, t)); v.renderer = v.ctx.renderer; window.__ui(0); v.setMode('walk');
window.__shot = async (n, q = .85) => {v.draw(); const c = v.renderer.domElement, k = document.createElement('canvas'); k.width = 1280; k.height = 720; const g = k.getContext('2d'), b = 16 / 9; let w = c.width, h = c.height; if (w / h > b) w = h * b; else h = w / b;
  g.drawImage(c, (c.width - w) / 2, (c.height - h) / 2, w, h, 0, 0, 1280, 720); await fetch('http://127.0.0.1:8768/' + n + '.jpg', {method: 'POST', body: k.toDataURL('image/jpeg', q)}); return n;};
window.__go = async (c, t, p = 0, w = 2500) => {window.__eyeOn = true; window.__pitch = p; v.walkAt(c[0], c[1], Math.atan2(t[0] - c[0], t[1] - c[1])); for (let i = 0; i < w / 100; i++) {v.step(.05, 1); await sl(60);} window.__hideMe(); v.step(.05, 2);};
const D = [-5.67, -122.26], t = [.9986, .0539], n = [.0539, -.9985], e0 = [75.4, -72.6], l = Math.hypot(22, 164.6), te = [-22 / l, 164.6 / l], nn = [te[1], -te[0]];
window.NN = (a, b) => LB(D[0] - t[0] * a + n[0] * b, D[1] - t[1] * a + n[1] * b);                                       // 万达北门：u 右手为正，v 朝街
window.WW = (a, b) => LB(e0[0] + te[0] * (22 - a) + nn[0] * b, e0[1] + te[1] * (22 - a) + nn[1] * b);               // 万达西门
window.JJ = (a, b) => LB(-23.5 - a, 124.5 + b);                                                                       // 金街：b 朝南
// 按 W 从 a 走到 b：每步朝向 b，走不动就报停在哪
window.__walk = async (a, b, max = 1500) => {window.__eyeOn = false; v.walkAt(a[0], a[1], Math.atan2(b[0] - a[0], b[1] - a[1])); v.step(.05, 4); const P = v.P, k = x => dispatchEvent(new KeyboardEvent(x, {code: 'KeyW', key: 'w', bubbles: true})); k('keydown'); let d = 0, last = 1e9, still = 0, i = 0;
  for (; i < max; i++) {d = Math.hypot(b[0] - P.x, b[1] - P.z); if (d < .6) break; P.yaw = Math.atan2(b[0] - P.x, b[1] - P.z); v.step(.05, 1); if (Math.abs(last - d) < .003) {if (++still > 25) break;} else still = 0; last = d; if (i % 60 === 0) await sl(0);} k('keyup'); v.step(.05, 1);
  return {剩: +d.toFixed(2), 步: i, y: +P.y.toFixed(2)};};
// 主画面一遍的三角面（全画面）和指定几组自己的
window.__tri = (names = []) => {const r = v.renderer, sc = v.ctx.scene, au = r.info.autoReset; const cnt = m => {const g = m.geometry; return ((g.index ? g.index.count : g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1);}; let own = 0, call = 0;
  const vis = (o, on) => {if (!o.visible) return; on = on || names.some(q => o.name.includes(q)); if (o.isLOD) o.update(v.camera); if (on && o.isMesh && o.geometry) {own += cnt(o); call++;} for (const c of o.children) vis(c, on);}; vis(sc, false);
  try {r.info.autoReset = false; r.info.reset(); r.render(sc, v.camera); return {全画面含影子: r.info.render.triangles, 次: r.info.render.calls, 自己: Math.round(own), 自己网格: call};} finally {r.info.autoReset = au;}};
// 电梯楼层指示牌：找 (x, z) 附近的电梯组，相机站到第 k 块厅门牌正前方；返回显示屏绘制几次、一共几部
window.__lift = async (c, name, k = 0, dist = 2.6) => {const T = v.ctx.THREE, G = []; v.ctx.scene.traverse(o => {if (o.name === 'lifts') G.push(o);}); const out = [];
  for (const g of G) {const M = []; g.updateMatrixWorld(true); g.traverse(o => {if (o.isMesh && o.material.emissiveIntensity === 1.1 && o.material.emissiveMap) M.push(o);}); if (!M.length) continue; const hall = M.find(o => o.name !== '电梯轿厢显示屏') || M[0], p = hall.geometry.attributes.position, ix = hall.geometry.index, at = i => new T.Vector3().fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(hall.matrixWorld), n = (ix ? ix.count : p.count) / 6;
    const Q = Array.from({length: n}, (_, q) => {const V = [0, 1, 2, 3, 4, 5].map(i => at(q * 6 + i)), m = V.reduce((s, w) => s.add(w), new T.Vector3()).divideScalar(6), N = V[1].clone().sub(V[0]).cross(V[2].clone().sub(V[0])).normalize(); return {m, N};}).sort((a, b) => Math.hypot(a.m.x - c[0], a.m.z - c[1]) - Math.hypot(b.m.x - c[0], b.m.z - c[1])); out.push({g, M: M.length, n, d: Math.hypot(Q[0].m.x - c[0], Q[0].m.z - c[1]), Q});}
  out.sort((a, b) => a.d - b.d); const L = out[0]; if (!L) return '附近没有电梯组 ' + G.length; const q = L.Q[Math.min(k, L.n - 1)];
  window.__eyeOn = false; window.__hiK = () => {v.camera.position.copy(q.m).addScaledVector(q.N, dist); v.camera.position.y -= .5; v.camera.lookAt(q.m.x, q.m.y - .25, q.m.z);}; if (!window.__hiHook) {window.__hiHook = 1; v.ctx.onFrame.push(() => window.__hiK && !window.__eyeOn && window.__hiK());}
  for (let i = 0; i < 25; i++) {v.step(.05, 1); window.__hiK(); await sl(40);} await window.__shot(name); window.__hiK = null; window.__eyeOn = true; return {显示屏网格: L.M, 厅门牌: L.n, 距离: +L.d.toFixed(0), 位置: q.m.toArray().map(w => +w.toFixed(1)), 可见: L.g.visible};};
export default true;
