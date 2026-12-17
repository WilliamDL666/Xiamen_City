// 量「第一次」的卡顿（地编 2026-12-17）：一帧一帧推着走、画、等显卡画完，记每帧毫秒和新冒出来的着色器、贴图、模型
// const H = await import('/tools/v2/qa_hitch.js'); H.start('上车'); …（触发动作）…; H.run(120); H.stop() → window.HT['上车']
let cur = null; const V = () => window.__v2, HT = window.HT = window.HT || {};
export function start(name) {const R = V().ctx.renderer; cur = HT[name] = {帧: 0, 最长: 0, 超100: [], 超50: 0, 着色器: [R.info.programs.length], 贴图: [R.info.memory.textures], 模型: [R.info.memory.geometries], 灯: {}, 新着色器: {}}; cur._p2 = new Set(R.info.programs); cur._p = new Set(R.info.programs.map(p => p.cacheKey)); return cur;}
export function run(n = 60, each) {
  const v = V(), C = v.ctx, R = C.renderer, gl = R.getContext(), px = new Uint8Array(4);
  for (let i = 0; i < n; i++) {each && each(i); const t = performance.now(); v.step(1 / 60, 1); const a = performance.now(); const m0 = {...R.info.memory}; v.draw(); const b = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const e = performance.now(), d = e - t;
    cur.帧++; cur.最长 = Math.max(cur.最长, Math.round(d)); if (d > 50) cur.超50++; if (d > 100) cur.超100.push(cur.帧 + '帧 ' + Math.round(d) + '（逻辑' + Math.round(a - t) + ' 提交' + Math.round(b - a) + ' 等显卡' + Math.round(e - b) + '）着色器' + R.info.programs.length + ' 贴图+' + (R.info.memory.textures - m0.textures) + ' 模型+' + (R.info.memory.geometries - m0.geometries));
    const NP = R.info.programs.filter(p => !cur._p2.has(p)); NP.forEach(p => cur._p2.add(p)); if (d > 60 && NP.length) (cur.谁 = cur.谁 || []).push(cur.帧 + '帧 ' + Math.round(d) + '：' + NP.map(p => (p.type || '') + ' ' + p.name + (p.cacheKey.match(/^[a-z_]+/) || [''])[0]).join('、') + '｜备着 ' + (C.warm?.st.现在 || ''));
    const L = {}; C.scene.traverseVisible(o => {if (o.isLight) L[o.type] = (L[o.type] || 0) + 1;}); const k = JSON.stringify(L); cur.灯[k] = (cur.灯[k] || 0) + 1;}
  return cur;
}
export function stop() {const R = V().ctx.renderer; cur.着色器.push(R.info.programs.length); cur.贴图.push(R.info.memory.textures); cur.模型.push(R.info.memory.geometries); for (const p of R.info.programs) if (!cur._p.has(p.cacheKey)) cur.新着色器[p.name] = (cur.新着色器[p.name] || 0) + 1; delete cur._p; delete cur._p2; return cur;}
export const cost = () => cur;
// 把预热推完（后台标签页计时器慢，这里一帧帧推）
export async function warm(ms = 38000) {const w = V().ctx.warm, t = performance.now(); start('备着'); while (w && w.left && performance.now() - t < ms) {run(1); await new Promise(r => {const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0);});} const q = stop(); q.剩 = w?.left; q.秒 = Math.round((performance.now() - t) / 1000); return q;}
// 新冒出来的着色器是哪些东西在用（名字 / 上层名字 / 网格种类）
export function who(since) {const C = V().ctx, R = C.renderer, out = []; for (const p of R.info.programs) if (!since.has(p)) {const L = []; C.scene.traverse(o => {if (o.material && L.length < 3 && [].concat(o.material).some(m => R.properties.get(m).currentProgram === p)) {let t = o, n = []; while (t && t !== C.scene) {n.unshift((t.name || t.type) + (t.visible ? '' : '✗')); t = t.parent;} L.push(n.join('/').slice(-90) + (o.isInstancedMesh ? ' 批' : ''));}}); out.push((p.name || '无名') + ' ' + p.cacheKey.slice(0, 8) + ' ← ' + (L.join(' ； ') || '（阴影或已不在场景里）'));} return out;}
export const snap = () => new Set(V().ctx.renderer.info.programs);
// 一件东西画得超过 ms 毫秒就记下来：第几帧、花多久、是谁
export function slow(ms = 12) {const C = V().ctx, R = C.renderer, L = window.SLOW = []; if (R._slow0) R.renderBufferDirect = R._slow0; const r0 = R._slow0 = R.renderBufferDirect;
  R.renderBufferDirect = function (c, sc, g, m, o, gr) {const t = performance.now(), T = R.info.memory.textures; r0.call(this, c, sc, g, m, o, gr); const d = performance.now() - t; if (d > ms && L.length < 60) {let q = o, n = []; while (q && q !== C.scene) {n.unshift(q.name || q.type); q = q.parent;} const i = m.map?.image; L.push([window.FN || '', Math.round(d), n.join('/').slice(-60), m.type.replace('Material', ''), m.name || '', '顶点' + g.attributes.position?.count, '贴图+' + (R.info.memory.textures - T), i ? (i.width + 'x' + i.height) : ''].join(' '));}};}
