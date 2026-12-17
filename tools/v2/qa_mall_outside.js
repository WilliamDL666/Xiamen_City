// 生成 v2/data/mall_outside.json：站在 SM 两期外面，室内哪些部件一个像素都看不到（地编 2026-12-17）
// 用法（qa*.localhost 的游戏页，白天）：const M = await import('/tools/v2/qa_mall_outside.js'); M.run(); 过几分钟看 window.MO.fin，再把 MO.out 存成 json
// 做法：绕商场走几圈，每个机位把「还没证实看得见」的全藏掉画一张，和全画的比；不一样就对半找出是谁。前后各画一张原样的，自己会动的像素不算
import {sigOf} from '/v2/mall_outside.js?v=973';
import {settle} from '/tools/v2/qa_perf.js?b=mo';
const W0 = new Worker(URL.createObjectURL(new Blob(['onmessage = e => setTimeout(() => postMessage(0), e.data)']))), nap = ms => new Promise(r => {W0.onmessage = r; W0.postMessage(ms);});
export function views(m, out, rings = [4, 12, 28, 50, 80, 130, 200], step = 24) {   // 从中心往外找到外墙，再往外退 ring 米
  const C = window.__v2.ctx, [cx, cz] = m.toW(0, 0), L = [];
  for (let i = 0; i < step; i++) {const a = i / step * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a); let r = 220; while (r > 5 && !m.inShell(...m.toL(cx + sx * r, cz + sz * r))) r -= 1;
    for (const d of rings) {const q = r + 12 + d, x = cx + sx * q, z = cz + sz * q, y = C.ground(x, z); if (y < .2 || C.blocked(x, z, y + 1)) continue; L.push([x, z, a + Math.PI, d]);}}
  return L;
}
export async function run({w = 800, h = 600, min = 2, only, liftsOnly} = {}) {
  const v = window.__v2, C = v.ctx, R = C.renderer, gl = R.getContext(), MO = window.MO = {out: {}, log: [], n: 0}; C.mallOutside.on = false; R.setSize(w, h, false);
  const N = w * h * 4, bf = () => new Uint8Array(N), A = bf(), B = bf(), D = bf(), sh = q => {v.draw(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, q);}, df = (p, q, k) => Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]);
  const test = L => {sh(A); const off = L.filter(o => o.visible); off.forEach(o => {o.visible = false;}); sh(B); off.forEach(o => {o.visible = true;}); sh(D); let d = 0; for (let k = 0; k < N; k += 4) if (df(A, D, k) < 4 && df(A, B, k) > 9) d++; return d;};
  for (const [key, m] of [['sm1', C.smIn], ['sm2', C.sm2In]]) {if (only && only !== key) continue;
    const unk = new Set([...(liftsOnly ? [] : m.inner.children), ...m.lifts.map(l => l.root)]), seen = new Set(), V = views(m); v.setTod('day'); v.walk(V[0][0], V[0][1], 0, 0); await settle(20); MO.views = V.length;
    for (const [x, z, yaw, ring] of V) {v.walkAt(x, z, yaw); v.step(1 / 60, 2); v.draw();
      const rec = L => {if (!L.length) return; if (test(L) < min) return; if (L.length === 1) {unk.delete(L[0]); seen.add(L[0]); return;} const h2 = L.length >> 1; rec(L.slice(0, h2)); rec(L.slice(h2));};
      rec([...unk].filter(o => o.visible)); MO.n++; MO.log.push(key + ' ' + ring + ' 剩' + unk.size); await nap(5);}
    const lift = new Set(m.lifts.map(l => l.root)), bad = new Set([...seen].map(sigOf)), S = new Set(); for (const o of unk) if (!lift.has(o) && !bad.has(sigOf(o))) S.add(sigOf(o)); m.lifts.forEach((l, i) => {if (!seen.has(l.root)) S.add('电梯' + i);}); MO.out[key] = [...S]; MO[key] = {看得见: seen.size, 看不见: unk.size, 电梯看得见: [...seen].some(o => lift.has(o))};}
  R.setSize(innerWidth, innerHeight, false); C.mallOutside.on = true; MO.fin = 1;
}
// 复核：随机机位、白天晚上，名单生效和不生效各画一张，像素要一样
export async function verify(tod = 'day', n = 60) {
  const v = window.__v2, C = v.ctx, R = C.renderer, gl = R.getContext(), MV = window.MV = {机位: 0, 生效: 0, 坏: []}, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, N = w * h * 4, bf = () => new Uint8Array(N), A = bf(), B = bf(), D = bf(), sh = q => {v.draw(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, q);}, df = (p, q, k) => Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]);
  v.setTod(tod); for (let i = 0; i < n; i++) {const m = i % 2 ? C.smIn : C.sm2In, V = views(m, 0, [1 + Math.random() * 10, 10 + Math.random() * 60, 60 + Math.random() * 130], 37), [x, z, yaw] = V[Math.floor(Math.random() * V.length)]; v.walkAt(x, z, yaw + (Math.random() - .5) * .9); if (!i) await settle(15); v.step(1 / 60, 2); v.draw();
    MV.机位++; if (C.mallOutside.outside()) MV.生效++; C.mallOutside.on = false; sh(A); C.mallOutside.on = true; sh(B); C.mallOutside.on = false; sh(D); C.mallOutside.on = true; let d = 0; for (let k = 0; k < N; k += 4) if (df(A, D, k) < 4 && df(A, B, k) > 9) d++; if (d) MV.坏.push([i % 2 ? '一期' : '二期', Math.round(x), Math.round(z), d]); await nap(5);}
  MV.fin = 1;
}
