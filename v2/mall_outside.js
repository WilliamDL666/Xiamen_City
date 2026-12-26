// 人站在 SM 两期外面时，只画从外面真看得见的室内（地编 2026-12-17，流畅度第 2 样；?oldskip 退回）
// 以前离商场 300 米以内就把两期室内和电梯全画上，约 490 次绘制，其实从玻璃门、橱窗看得见的只有一百次左右。
// 看不见的名单 data/mall_outside.json 是 tools/v2/qa_mall_outside.js 在游戏里绕商场一圈实测出来的：藏掉以后一个像素都不变的才进名单。
// 名单按「名字 | 网格数 | 顶点数 | 实例数 | 颜色」认东西：以后谁改了室内，认不出来的就照画，只会多画、不会少画。
export const sigOf = o => {let n = 0, v = 0, i = 0, c = ''; o.traverse(q => {if (!q.isMesh) return; n++; v += q.geometry.attributes.position?.count || 0; i += q.isInstancedMesh ? q.count : 0; if (!c) c = [].concat(q.material)[0]?.color?.getHexString?.() || '-';}); return [o.name, n, v, i, c].join('|');};
export const PAD = 12, HIGH = 12;   // 离外墙 12 米以外、镜头不高于地面 12 米才算「在外面」；再近、再高、在天桥上都照旧全画

export async function makeMallOutside(ctx) {
  const DATA = await fetch('./data/mall_outside.json?v=1012').then(r => r.json()).catch(() => ({}));
  const M = [['sm1', () => ctx.smIn], ['sm2', () => ctx.sm2In]].map(([k, get]) => ({k, get, set: new Set(DATA[k] || []), list: new Set(), n: -1}));
  const inPad = (m, x, z) => {const t = (a, b) => m.inShell(...m.toL(a, b)); if (t(x, z)) return true; for (const r of [PAD / 2, PAD]) for (let i = 0; i < 12; i++) {const a = i * Math.PI / 6; if (t(x + Math.sin(a) * r, z + Math.cos(a) * r)) return true;} return false;};
  // 镜头在两期外面吗；人在任何一期里面、天桥上，都算在里面（从一期能透过天桥看见二期）
  function outside() {
    const c = ctx.camera.position, P = ctx.__P; for (const q of M) {const m = q.get(); if (!m || !m.inShell) continue;
      const [x, z] = m.toW(0, 0); if (Math.hypot(c.x - x, c.z - z) > 320) continue; if (c.y > m.Y0 + HIGH || inPad(m, c.x, c.z)) return false; if (P && ctx.getMode?.() === 'walk' && (P.y > m.Y0 + 3 || m.inShell(...m.toL(P.x, P.z)))) return false;}
    return true;
  }
  let on = true, t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if ((t -= dt || 0) > 0) return; t = 2;
    for (const q of M) {const m = q.get(); if (!m || m.inner.children.length === q.n) continue; q.n = m.inner.children.length; q.list.clear(); for (const o of m.inner.children) if (q.set.has(sigOf(o))) q.list.add(o); (m.lifts || []).forEach((l, i) => {if (q.set.has('电梯' + i)) q.list.add(l.root);});}});
  for (const q of M) ctx.renderSkip?.add(() => on && q.list.size && outside() ? q.list : null);
  return ctx.mallOutside = {M, outside, get on() {return on;}, set on(v) {on = v;}};
}
