// 流畅度测量（地编 2026-12-17）：只量不改。页面要露在前面，不然浏览器会把帧率压低，数字不准。
// 用法：const P = await import('/tools/v2/qa_perf.js'); await P.ready(); await P.all() → 三处地方、白天晚上各一份
//   P.one('中山路', 'day')  单量一处     P.parts()  当前画面拆开看：谁画得最多、哪个每帧函数最慢
//   P.cost()  当前画面逐项关掉，看各省多少毫秒（阴影 / 后处理 / 泛光 / 分辨率）
const v = () => window.__v2, C = () => window.__v2.ctx;
// 页面藏久了普通计时器会被浏览器压到一分钟一次，放到后台线程里计时就不受影响
const W = new Worker(URL.createObjectURL(new Blob(['onmessage = e => setTimeout(() => postMessage(e.data[0]), e.data[1])']))), WQ = new Map(); let wid = 0; W.onmessage = e => {WQ.get(e.data)?.(); WQ.delete(e.data);};
const wait = ms => new Promise(r => {WQ.set(++wid, r); W.postMessage([wid, ms]);});
export const SPOTS = {'中山路': [-1700, -1400, 69], 'SM商圈': [3191, -6593, -120], '环岛路': [2865, 1607, 55]};
const med = a => {const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] || 0;}, p95 = a => {const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length * .95)] || 0;}, r1 = x => +x.toFixed(1);

export async function ready() {for (let i = 0; i < 120 && !(window.__v2?.ctx?.game && window.__v2.city); i++) await wait(1000); C().fx.autoRes.feed = () => {}; C().renderer.setPixelRatio(1);   // 量的时候固定清晰度，不让它自动降
  return {hidden: document.hidden, pr: C().fx.autoRes.pr, w: innerWidth, h: innerHeight, dpr: devicePixelRatio};}

// 真实每帧间隔（毫秒）
const raf = ms => new Promise(res => {const a = []; let t0 = performance.now(), last = t0; const f = t => {a.push(t - last); last = t; t - t0 < ms ? requestAnimationFrame(f) : res(a.slice(2));}; requestAnimationFrame(t => {t0 = last = t; requestAnimationFrame(f);}); wait(ms + 2500).then(() => res([]));});

// 一帧里总共画了多少（阴影、后处理都算）
function count() {const R = C().renderer; R.info.autoReset = false; R.info.reset(); v().draw(); const o = {calls: R.info.render.calls, tris: Math.round(R.info.render.triangles / 1e4)}; R.info.autoReset = true; return o;}
// 处理器排活 + 显卡画完，各多少毫秒（readPixels 等显卡做完）
function split(n = 12) {
  const gl = C().renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), T = [], D = [], A = [];
  const w0 = performance.now(); while (performance.now() - w0 < 1500) {v().draw(); sync();}   // 先连着画一秒半把显卡叫醒，不然它在省电频率上，量出来偏大
  for (let i = 0; i < n; i++) {const a = performance.now(); v().step(1 / 60, 1); const b = performance.now(); v().draw(); const c = performance.now(); sync(); const d = performance.now(); T.push(b - a); D.push(c - b); A.push(d - b);}
  return {逻辑: r1(med(T)), 提交: r1(med(D)), 画完: r1(med(A))};
}

// 等周围加载完：自己推着游戏走（页面藏着时浏览器一秒只给一帧），绘制次数连着几次不变才算稳
export async function settle(max = 30) {let last = 0, same = 0, i = 0; for (; i < max && same < 5; i++) {v().step(1 / 20, 10); const c = count().calls; same = Math.abs(c - last) < 12 ? same + 1 : 0; last = c; await wait(300);} return i;}
export async function go(name, tod) {const [x, z, yaw] = SPOTS[name]; v().setTod(tod); v().walk(x, z, yaw, 0); const n = await settle(); v().walk(x, z, yaw, 0); v().step(1 / 30, 20); return n;}
export async function one(name, tod) {
  const n = await go(name, tod), f = await raf(5000), shown = f.length > 20, m = split(20);   // 藏着的页面一秒一帧，「每帧」「最慢5」没意义，记空
  return {地点: name, 时段: tod === 'day' ? '白天' : '夜晚', 每帧: shown ? r1(med(f)) : null, 最慢5: shown ? r1(p95(f)) : null, ...m, 合计: r1(m.逻辑 + m.画完), ...count(), 清晰度: C().renderer.getPixelRatio(), 等: n};
}
export async function all() {const out = []; for (const n of Object.keys(SPOTS)) for (const t of ['day', 'night']) {out.push(await one(n, t)); window.PERF = out;} return out;}

// 谁画得最多：按场景顶层对象分，主画面和阴影分开记
export function draws(top = 14) {
  const R = C().renderer, S = C().scene, o0 = R.renderBufferDirect, M = new Map(), P = C().camera || v().camera, names = new Map(); let sum = [0, 0, 0, 0];
  const topOf = o => {while (o.parent && o.parent !== S) o = o.parent; return o;};
  const cls = new Map(), city = v().city, put = (k, l) => {for (const q of [].concat(l || [])) q?.traverse ? q.traverse(c => cls.set(c, k)) : 0;};
  for (const c of city.chunks || []) {put('地块:地形', c.terrain); put('地块:楼', c.bld); put('地块:树', c.trees); put('地块:近处细节', c.near); put('地块:水', c.water);}
  for (const b of city.blocks?.values() || []) put('远处楼块', b.meshes); for (const b of city.treeBlocks?.values() || []) put('远处树块', b.meshes);
  const tex = m => {const t = m.map || m.alphaMap || m.normalMap, u = t?.source?.data?.src || t?.name || ''; return u ? String(u).split('/').pop().split('?')[0].slice(0, 28) : '';};
  const label = (o, m) => {if (cls.has(o)) return cls.get(o); if (o.parent && o.parent.layers?.mask === 1 << 31) return '切块:' + (o.parent.name || o.parent.material?.name || tex(m) || (o.isInstancedMesh ? '批量' : '网格') + Math.round((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3));
    if (!topOf(o).name && !o.name && !m.name) return '无名' + (o.isInstancedMesh ? '批量×' + o.count : '') + ' 面' + Math.round((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position?.count || 0) / 3) + ' ' + (tex(m) || '#' + (m.color?.getHexString?.() || m.type)) + ' 子' + S.children.indexOf(topOf(o));const t = topOf(o); return (t.name || t.userData?.kind || '') + '|' + (o.name || '') + '|' + (m.name || m.type || '') + (o.isInstancedMesh ? '|批量' : '');};
  R.renderBufferDirect = function (cam, sc, g, m, o, gr) {
    const k = label(o, sc?.overrideMaterial || o.material.length ? m : o.material), q = M.get(k) || M.set(k, [0, 0, 0, 0]).get(k), n = (g.index ? g.index.count : g.attributes.position?.count || 0), c = Math.min(gr ? gr.count : n, g.drawRange.count, n) / 3 * (o.isInstancedMesh ? o.count : 1), s = cam === P ? 0 : 2;
    q[s]++; q[s + 1] += c; sum[s]++; sum[s + 1] += c; return o0.apply(this, arguments);};
  try {v().draw();} finally {R.renderBufferDirect = o0;}
  const L = [...M].map(([k, q]) => ({k, 画: q[0], 万面: r1(q[1] / 1e4), 影画: q[2], 影万面: r1(q[3] / 1e4)}));
  return {合计: {画: sum[0], 万面: r1(sum[1] / 1e4), 影画: sum[2], 影万面: r1(sum[3] / 1e4)}, 次数多: [...L].sort((a, b) => b.画 + b.影画 - a.画 - a.影画).slice(0, top), 面数多: [...L].sort((a, b) => b.万面 + b.影万面 - a.万面 - a.影万面).slice(0, top)};
}
// 每帧函数谁最慢（毫秒 / 帧）
export function fns(n = 40, top = 10) {
  const F = C().onFrame, keep = F.slice(), T = new Map();
  keep.forEach((f, i) => {F[i] = dt => {const a = performance.now(); f(dt); T.set(i, (T.get(i) || 0) + performance.now() - a);};});
  const O = [['city', v().city], ['marks', v().marks], ['street', v().street], ['mini', v().mini], ['guide', v().guide], ['station', v().station]].filter(q => q[1]?.update), back = [];
  for (const [k, o] of O) {const u = o.update; back.push(() => {o.update = u;}); o.update = function () {const a = performance.now(), r = u.apply(this, arguments); T.set(k, (T.get(k) || 0) + performance.now() - a); return r;};}
  const t0 = performance.now(); try {v().step(1 / 60, n);} finally {keep.forEach((f, i) => {F[i] = f;}); back.forEach(f => f());}
  return {总: +((performance.now() - t0) / n).toFixed(2), 函数数: keep.length, 最慢: [...T].sort((a, b) => b[1] - a[1]).slice(0, top).map(([k, t]) => [typeof k === 'number' ? keep[k].toString().replace(/\s+/g, ' ').slice(0, 90) : k, +(t / n).toFixed(2)])};
}
// 逐项关掉看省多少（量「画完」的毫秒，最后都还原）
export async function cost() {
  const R = C().renderer, S = C().scene, out = {}, sun = C().look.sun, ar = C().fx.autoRes, st0 = C().fx.styleMode || 'anime', one = () => split(10).画完;
  out.现在 = one(); const cs = sun.castShadow; sun.castShadow = false; split(3); out.关阴影 = one(); sun.castShadow = cs; split(3);
  v().style('none'); split(3); out.关后处理 = one(); v().style('hd'); split(3); out.旧画风 = one(); v().style(st0); split(3);
  const pr = R.getPixelRatio(); R.setPixelRatio(pr * .7); split(3); out.清晰度乘七成 = one(); R.setPixelRatio(pr); split(3);
  const vis = S.children.filter(o => o.visible && !o.isLight); vis.forEach(o => {o.visible = false;}); split(3); out.空场景 = one(); vis.forEach(o => {o.visible = true;}); split(3); out.还原后 = one();
  return out;
}
// 同一处换几种画布大小，各量三遍取中间
export async function sizes(list = [[1024, 768], [1920, 1200]], rep = 3) {const R = C().renderer, cam = v().camera, o0 = [innerWidth, innerHeight], out = {};
  for (const [w, h] of list) {R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); const a = []; for (let i = 0; i < rep; i++) {a.push(split(20)); await wait(200);} const g = k => r1(med(a.map(q => q[k]))); out[w + '×' + h] = {逻辑: g('逻辑'), 提交: g('提交'), 画完: g('画完'), 合计: r1(g('逻辑') + g('画完'))};}
  R.setSize(...o0, false); cam.aspect = o0[0] / o0[1]; cam.updateProjectionMatrix(); return out;}
export async function table() {const T = {}; for (const n of Object.keys(SPOTS)) for (const t of ['day', 'night']) {await go(n, t); T[n + (t === 'day' ? '白天' : '夜晚')] = {...count(), ...await sizes()}; window.TABLE = T;} return T;}
// 第 1 样的核对：画完一帧（新算法）记下所有显示着的物件、灯、阴影相机的位置，再用旧算法全算一遍，逐个比；再比两张画面
export function matCheck() {
  const S = C().scene, R = C().renderer, sun = C().look.sun, gl = R.getContext(), vis = [], hid = [], E = [];
  const shot = () => {v().draw(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, p = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, p); return p;};
  const a = shot(), NO = (C().renderSkip?.src || []).map(f => f()).filter(Boolean), sh0 = sun.shadow.matrix.elements.slice();
  (function w(o, on) {on = on && o.visible && !NO.some(L => L.has(o)); (on ? vis : hid).push([o, o.matrixWorld.elements.slice()]); for (const c of o.children) w(c, on);})(S, true);
  S.updateMatrixWorld(true); const far = ([o, e]) => {let d = 0; const m = o.matrixWorld.elements; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(m[i] - e[i])); return d;};
  const bad = vis.filter(q => far(q) > 1e-6), late = hid.filter(q => far(q) > .01), um = S.updateMatrixWorld, own = Object.hasOwn(S, 'updateMatrixWorld'); if (own) S.updateMatrixWorld = function () {um.call(S, true);};
  const b = shot(), sh1 = sun.shadow.matrix.elements; if (own) S.updateMatrixWorld = um; let px = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 6) px++;
  return {新算法: own, 显示着: vis.length, 藏着: hid.length, 显示的不一致: bad.length, 阴影差: Math.max(...sh0.map((x, i) => Math.abs(x - sh1[i]))), 不同像素: px, 藏着的旧位置: late.length, 例: [...bad, ...late].slice(0, 6).map(([o]) => {let n = o; while (n && !n.name) n = n.parent; return (n?.name || o.type) + (bad.length ? '!' : '');})};
}
// 逐帧核对：装上以后每画一帧，都用旧算法另算一份位置（不写回去，不掩盖问题）来比；结果看 window.MW
export function watch(on = true) {
  const R = C().renderer, S = C().scene, T = C().THREE; if (!on) {if (R.__r0) {R.render = R.__r0; delete R.__r0;} return window.MW;} if (R.__r0) return; R.__r0 = R.render;
  const REF = new WeakMap(), L = new T.Matrix4(), W = window.MW = {帧: 0, 坏帧: 0, 新露出: 0, 名: {}, 标: ''}; let was = new WeakSet(), first = true, SL = [];
  const SK = o => SL.some(L => L.has(o)), walk = (o, pm, on) => {on = on && o.visible && !SK(o);   // 名单里「这一帧不画」的也算藏着
    let m = REF.get(o); if (!m) REF.set(o, m = new T.Matrix4()); const lm = o.matrixAutoUpdate ? L.compose(o.position, o.quaternion, o.scale) : o.matrix; pm ? m.multiplyMatrices(pm, lm) : m.copy(lm);
    if (on) {if (!first && !was.has(o)) W.新露出++; was.add(o); const a = m.elements, b = o.matrixWorld.elements; for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-4) {let n = o; while (n && !n.name) n = n.parent; const k = W.标 + '·' + (n?.name || o.type); W.名[k] = (W.名[k] || 0) + 1; W.坏 = 1; break;}} else was.delete(o);
    for (const c of o.children) walk(c, m, on);};
  R.render = function (sc, cam) {this.__r0.call(this, sc, cam); if (sc === S && S.matrixWorldAutoUpdate) {W.坏 = 0; SL = (C().renderSkip?.src || []).map(f => f()).filter(Boolean); walk(S, null, true); W.帧++; W.坏帧 += W.坏; first = false;}};
}
export const parts = () => ({画: draws(), 函数: fns()});
// 同一页里新旧画法一张一张交替着量（1920×1200，毫秒和绘制次数）：电脑忙闲变了也不影响比较。第 2 样（makeRenderSkip 的名单、远处合并）用
export async function ab(spots = Object.keys(SPOTS), n = 25) {
  const R = C().renderer, gl = R.getContext(), px = new Uint8Array(4), src = C().renderSkip.src, all = [...src], FM = Object.values(C().farMerge || {}).filter(Boolean), o = window.AB = {}; R.setSize(1920, 1200, false);
  const t1 = () => {const t = performance.now(); v().draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t;}, med = a => a.sort((x, y) => x - y)[a.length >> 1], cnt = () => {R.info.autoReset = false; R.info.reset(); v().draw(); const c = R.info.render.calls; R.info.autoReset = true; return c;};
  for (const s of spots) for (const tod of ['day', 'night']) {await go(s, tod); const vis = FM.map(m => m.G.visible), T = {旧: [], 新: []}, q = {}, use = k => {src.length = 0; if (k === '新') src.push(...all); FM.forEach((m, i) => {m.G.visible = k === '新' && vis[i];});};
    for (let i = 0; i < 40; i++) t1(); for (let r = 0; r < n; r++) for (const k in T) {use(k); t1(); T[k].push(t1());}
    const L = []; for (let i = 0; i < 30; i++) {const t = performance.now(); v().step(1 / 60, 1); L.push(performance.now() - t);}
    for (const k in T) {use(k); q[k] = [+med(T[k]).toFixed(1), cnt()];} q.逻辑 = +med(L).toFixed(1); use('新'); o[s + tod] = q; await wait(1);}
  R.setSize(innerWidth, innerHeight, false); return o;
}
// 整帧（逻辑 + 画完）新旧交替量：边走边慢慢转头，1920×1200。set(旧吗) 切开关；结果在 window.WF，单位毫秒：[中位数, 最慢二十分之一]
export async function whole(set = old => {C()._old4 = old;}, names = ['旧', '新'], spots = Object.keys(SPOTS), rounds = 4, n = 60) {
  const R = C().renderer, gl = R.getContext(), px = new Uint8Array(4), o = window.WF = {}, p = C().__P; R.setSize(1920, 1200, false);
  const f = () => {const t = performance.now(); p.yaw += .004; p.x += .03; v().step(1 / 60, 1); const m = performance.now(); v().draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [m - t, performance.now() - t];}, q = (a, k) => +a.sort((x, y) => x - y)[Math.floor(a.length * k)].toFixed(1);
  for (const s of spots) for (const tod of ['day', 'night']) {await go(s, tod); for (let i = 0; i < 150; i++) {f(); if (i % 20 === 0) await wait(1);} const T = names.map(() => [[], []]);
    for (let r = 0; r < rounds; r++) for (let k = 0; k < names.length; k++) {set(names[k] === '旧'); for (let i = 0; i < 6; i++) f(); for (let i = 0; i < n; i++) {const [a, b] = f(); T[k][0].push(a); T[k][1].push(b);} await wait(1);}
    set(false); o[s + (tod === 'day' ? '白天' : '夜晚')] = Object.fromEntries(names.map((nm, k) => [nm, {逻辑: q(T[k][0], .5), 整帧: q(T[k][1], .5), 慢: q(T[k][1], .95)}]));}
  R.setSize(innerWidth, innerHeight, false); o.完 = 1; return o;
}
