// 内存拆账（地编 2026-12-18，总策划：减内存）。在游戏页面里：M = await import('/tools/v2/qa_mem.js'); M.report()
// - heap：performance.memory（JS 堆，Chrome 才有）
// - scene()：场景里每个顶层对象的几何体（CPU 和显存各一份）和贴图（显存）字节，按顶层名字归类；同一份只算一次
// - dup()：内容一样却各存一份的几何体、同一张图被做成几张贴图
// - ctx()：顺着 ctx 往下找类型数组和大数组（数据文件读进来的、建块留下的），按 ctx 的键归类；不在场景里的几何体单独列（可能是卸了没释放）
const MB = b => Math.round(b / 1048576 * 10) / 10;
export function heap() {const m = performance.memory; return m ? {used: MB(m.usedJSHeapSize), total: MB(m.totalJSHeapSize), limit: MB(m.jsHeapSizeLimit)} : null;}
const geoBytes = g => {let b = 0; for (const k in g.attributes) {const a = g.attributes[k]; b += (a.isInterleavedBufferAttribute ? a.data.array : a.array)?.byteLength || 0;} if (g.index) b += g.index.array.byteLength; return b;};
const texBytes = t => {const i = t.image; if (!i) return 0; if (t.isCompressedTexture || t.isDataArrayTexture || t.isData3DTexture) return (t.mipmaps?.[0]?.data?.byteLength || i.data?.byteLength || 0) * 1.33; const w = i.width || 0, h = i.height || 0; return w * h * 4 * (t.generateMipmaps !== false && t.minFilter !== 1006 && t.minFilter !== 1003 ? 1.33 : 1);};
function label(o) {   // 顶层对象叫什么：名字，没有就看第一个有名字的子物体
  if (o.name) return o.name; let n = ''; o.traverse(q => {if (!n && q.name) n = q.name;}); return (n ? n + '…' : o.type) + (o.userData?.tag ? '·' + o.userData.tag : '');
}
export function scene(V = window.V || window.__v2) {
  const sc = V.ctx.scene, R = V.ctx.renderer, seenG = new Set(), seenT = new Set(), rows = new Map();
  for (const top of sc.children) {
    const k = label(top).replace(/[_\-.]?\d+$/, ''); let r = rows.get(k); if (!r) rows.set(k, r = {geo: 0, tex: 0, n: 0, hidden: 0});
    top.traverse(o => {
      if (o.geometry && !seenG.has(o.geometry)) {seenG.add(o.geometry); const b = geoBytes(o.geometry); r.geo += b; r.n++; if (!o.visible || o.layers.mask !== 1) r.hidden += b;}
      if (o.isInstancedMesh) r.geo += o.instanceMatrix.array.byteLength;
      for (const m of [].concat(o.material || [])) for (const key in m) {const t = m[key]; if (t && t.isTexture && !seenT.has(t)) {seenT.add(t); const up = !!R.properties.get(t).__webglInit; if (up) r.tex += texBytes(t);}}
      for (const u of Object.values(o.material?.uniforms || {})) {const t = u?.value; if (t && t.isTexture && !seenT.has(t)) {seenT.add(t); if (R.properties.get(t).__webglInit) r.tex += texBytes(t);}}
    });
  }
  const list = [...rows].map(([k, r]) => ({k, geo: MB(r.geo), tex: MB(r.tex), all: MB(r.geo * 2 + r.tex), hiddenGeo: MB(r.hidden), n: r.n})).sort((a, b) => b.all - a.all);
  const sum = list.reduce((s, r) => ({geo: s.geo + r.geo, tex: s.tex + r.tex}), {geo: 0, tex: 0});
  return {sum: {geo: Math.round(sum.geo), tex: Math.round(sum.tex), info: R.info.memory}, top: list.slice(0, 15), seenG, seenT};
}
export function dup(V = window.V || window.__v2) {
  const sc = V.ctx.scene, G = new Map(), I = new Map(); const seen = new Set();
  sc.traverse(o => {
    const g = o.geometry; if (g && !seen.has(g)) {seen.add(g); const p = g.attributes.position; if (p && p.count > 200) {const a = p.array, n = a.length; let h = p.count * 7 + (g.index ? g.index.count : 0); for (let i = 0; i < n; i += Math.max(1, n >> 6)) h = (h * 31 + Math.round(a[i] * 100)) | 0; const k = h + ':' + p.count; const e = G.get(k) || {n: 0, b: geoBytes(g), who: label(o)}; e.n++; G.set(k, e);}}
    for (const m of [].concat(o.material || [])) for (const key in m) {const t = m[key]; if (t?.isTexture && t.image && t.image.width >= 256) {const e = I.get(t.image) || {tex: new Set(), b: texBytes(t), who: o.name || label(o)}; e.tex.add(t); I.set(t.image, e);}}
  });
  const dg = [...G.values()].filter(e => e.n > 1).map(e => ({who: e.who, copies: e.n, waste: MB(e.b * (e.n - 1) * 2)})).sort((a, b) => b.waste - a.waste);
  const dt = [...I.values()].filter(e => e.tex.size > 1).map(e => ({who: e.who, copies: e.tex.size, waste: MB(e.b * (e.tex.size - 1))})).sort((a, b) => b.waste - a.waste);
  return {geoWaste: Math.round(dg.reduce((s, e) => s + e.waste, 0)), texWaste: Math.round(dt.reduce((s, e) => s + e.waste, 0)), geo: dg.slice(0, 10), tex: dt.slice(0, 10)};
}
// 顺着 ctx 找数据：类型数组字节 + 普通对象/数组按每项 40 字节估。场景里的 Object3D 不进（上面算过），DOM 不进
export function ctxData(V = window.V || window.__v2, inScene) {
  const ctx = V.ctx, seen = new WeakSet(), rows = [], orphan = new Map();
  const skip = v => !v || typeof v !== 'object' || v.isObject3D || v.isMaterial || v.isTexture || v instanceof Node || v instanceof WebGLRenderingContext || v instanceof WebGL2RenderingContext || v === window || v.isWebGLRenderer;
  for (const key of Object.keys(ctx)) {
    const root = ctx[key]; if (skip(root) && !(root?.isBufferGeometry)) continue;
    let typed = 0, items = 0, steps = 0; const st = [[root, 0]];
    while (st.length && steps < 3e6) {const [v, d] = st.pop(); if (!v || typeof v !== 'object' || seen.has(v)) continue; seen.add(v); steps++;
      if (ArrayBuffer.isView(v)) {typed += v.byteLength; continue;} if (v instanceof ArrayBuffer) {typed += v.byteLength; continue;}
      if (v.isBufferGeometry) {if (inScene && !inScene.has(v)) {const b = geoBytes(v); orphan.set(key, (orphan.get(key) || 0) + b);} }
      if (skip(v) && !v.isBufferGeometry) continue;
      if (v instanceof Map || v instanceof Set) {for (const x of v) {items++; st.push([x, d + 1]);} continue;}
      if (Array.isArray(v)) {items += v.length; for (let i = 0; i < v.length; i++) if (v[i] && typeof v[i] === 'object') st.push([v[i], d + 1]); continue;}
      let n = 0; for (const k in v) {let x; try {x = v[k];} catch (e) {continue;} n++; if (x && typeof x === 'object') st.push([x, d + 1]);} items += n;
    }
    rows.push({k: key, typed: MB(typed), objs: MB(items * 40), all: MB(typed + items * 40)});
  }
  return {top: rows.sort((a, b) => b.all - a.all).slice(0, 15), orphan: [...orphan].map(([k, b]) => ({k, MB: MB(b)})).filter(e => e.MB > .5).sort((a, b) => b.MB - a.MB)};
}
// 城市地块：载着几块；卸掉的块原始数据 c.d 还留着多少（按每个数 8 字节、每个对象 40 字节估）
const est = v => {let b = 0; const st = [v], seen = new Set(); while (st.length) {const x = st.pop(); if (!x || typeof x !== 'object' || seen.has(x)) continue; seen.add(x); if (ArrayBuffer.isView(x)) {b += x.byteLength; continue;} if (Array.isArray(x)) {b += 16 + x.length * 8; for (const y of x) if (y && typeof y === 'object') st.push(y); continue;} b += 40; for (const k in x) {b += 8; const y = x[k]; if (y && typeof y === 'object') st.push(y);}} return b;};
export function chunks(V = window.V || window.__v2) {
  const arr = V.ctx.city?.chunks; if (!arr) return null;
  let on = 0, keptN = 0, keptB = 0, onB = 0; for (const c of arr) {if (!c.d) continue; const b = est(c.d); if (c.terrain) {on++; onB += b;} else {keptN++; keptB += b;}}
  return {all: arr.length, on, onDataMB: MB(onB), unloadedWithData: keptN, unloadedDataMB: MB(keptB)};
}
export async function report(tag = '') {
  if (window.gc) window.gc(); await new Promise(r => setTimeout(r, 300));
  const s = scene(); const out = {tag, heap: heap(), scene: {sum: s.sum, top: s.top}, dup: dup(), ctx: ctxData(undefined, s.seenG), chunks: chunks()};
  (window.MEMLOG = window.MEMLOG || []).push(out); return out;
}
