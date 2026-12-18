// 地编 2026-12-18：全图扫「树根落在水里」的树（总策划：避风坞水里种了 93 棵行道树）
// 在游戏页面里用：const W = await import('/tools/v2/qa_wettree.js'); await W.scan(); W.sceneScan();
//   · scan()：把每个分块的原始数据（data/c/i_j.json + 空地补种 ctx.gnd）重新读一遍，用 city.js 的同一个判定 ctx.wetTree.at
//     数出会落进水里的树（= 改前的数），按种类、按 250 米格子列前几处（附最近的地名）。只读不留，不占内存。
//   · sceneScan()：查场景里已经种出来的树（city.js 的近树、远处合块，和别的文件里 userData.tree / 名字带「树」的实例），
//     根落在水里的还剩几棵（改后应该是 0；?oldwettree 打开时就是改前的样子）。只查已经加载的分块。
const KIND = ['林地', '行道树', '公园', '椰子'];
const V = () => window.V || window.__v2;

export async function scan({cell = 250, top = 12} = {}) {
  const ctx = V().ctx, city = V().city, at = ctx.wetTree && ctx.wetTree.at; if (!at) return 'city.js 没有 ctx.wetTree（版本太旧？）';
  const POI = ctx.POI || [];
  let total = 0, wet = 0; const byKind = [0, 0, 0, 0], bySrc = {data: 0, fill: 0}, cells = new Map();
  for (const c of city.chunks) {
    let d; try {d = await (await fetch(`/v2/data/c/${c.i}_${c.j}.json`)).json();} catch (e) {continue;}
    const t0 = d.t || []; let tf = [];
    try {const q = ctx.gnd && await ctx.gnd.load(c.i, c.j); if (q && q.t) tf = q.t;} catch (e) {}
    for (const [list, src] of [[t0, 'data'], [tf, 'fill']]) for (const t of list) {
      total++; const w = at(t[0], t[1], d); if (!w) continue;
      wet++; byKind[t[2] | 0]++; bySrc[src]++;
      const k = Math.floor(t[0] / cell) + ',' + Math.floor(t[1] / cell); const e = cells.get(k) || {n: 0, sea: 0, lake: 0, x: 0, z: 0}; e.n++; w === 1 ? e.sea++ : e.lake++; e.x += t[0]; e.z += t[1]; cells.set(k, e);
    }
  }
  const near = (x, z) => {let b = null, bd = 1e9; for (const p of POI) {const dd = Math.hypot(p[0] - x, p[1] - z); if (dd < bd) {bd = dd; b = p[2];}} return b ? `${b}（${Math.round(bd)} 米）` : '';};
  const list = [...cells.values()].sort((a, b) => b.n - a.n).slice(0, top).map(e => ({n: e.n, 海: e.sea, 湖: e.lake, x: Math.round(e.x / e.n), z: Math.round(e.z / e.n), 附近: near(e.x / e.n, e.z / e.n)}));
  return {总树数: total, 落水: wet, 按种类: Object.fromEntries(KIND.map((k, i) => [k, byKind[i]])), 来源: {分块数据: bySrc.data, 空地补种: bySrc.fill}, 格子数: cells.size, 前几处: list,
    本局已滤掉: ctx.wetTree.n};
}

export function sceneScan() {
  const ctx = V().ctx, city = V().city, T = ctx.THREE, at = ctx.wetTree && ctx.wetTree.at, CH = ctx.W.chunk;
  const byChunk = new Map(); for (const c of city.chunks) if (c.d) byChunk.set(c.i + ',' + c.j, c.d);
  const m4 = new T.Matrix4(), p = new T.Vector3(), out = {}, ex = [];
  let checked = 0;
  ctx.scene.traverse(o => {
    if (!o.isInstancedMesh) return;
    const nm = o.name || '';
    if (!(o.userData.tree || /树|tree|palm|椰/i.test(nm))) return;
    if (/树影|shadow/i.test(nm)) return;
    o.updateMatrixWorld();
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld);
      const d = byChunk.get(Math.floor(p.x / CH) + ',' + Math.floor(p.z / CH)); if (!d) continue;
      checked++;
      if (!at(p.x, p.z, d)) continue;
      const k = (nm || '(城市树)') + (o.userData.tree ? '' : ' [别的文件]'); out[k] = (out[k] || 0) + 1;
      if (ex.length < 8) ex.push([k, Math.round(p.x), Math.round(p.z)]);
    }
  });
  return {查了: checked, 还在水里: Object.values(out).reduce((a, b) => a + b, 0), 按网格: out, 例子: ex};
}
