// ---------- 远处大件「睡眠」（地编 12-11，总策划派活：商场室内远了就释放、走近再分帧搭回来）----------
// 商场室内（MALL.inner：mall.js 的楼板走廊 + mall_more.js 的小火车、抓娃娃、美食广场……）一共约 53 MB 顶点数组，
// 一直攥在 JS 堆里，显存里也有一份。玩家离开商场 700 米以上、室内又看不见时：
//   · 把室内静态网格的顶点数组用浏览器自带的 gzip（CompressionStream）压成 Blob（不丢精度，实测 41 MB → 3 MB），
//   · 数组换成空的、geometry.dispose() 把显存也放掉；网格对象、材质、动画、交互一概不动，别的模块拿着的引用照样有效。
// 回到 560 米内（或者直接传送进商场）就解压，每帧最多还原 6 MB（分帧，别一帧做完）；还原好之前那几块先不画。
// 只挑「自己独占几何体、不是实例化、没有交错数组/变形动画」的网格，小于 32 KB 的不管（不值当）。
// 这个文件只是通用工具：ctx.geoSleep 里能看每组的状态；?nosleep 时不睡（对比测试用）。
// 参数：group 或 get()（组是后台慢慢建的，就给 get，建好了才开始管）；x、z 不给就用组自己的世界位置（跟着会开走的船）。
export function makeGeoSleep(ctx, {name, group, get, x, z, far = 700, near = 560, minBytes = 32768, perFrame = 6e6}) {
  const off = /[?&]nosleep\b/.test(location.search) || typeof CompressionStream === 'undefined';
  const S = {name, state: 'awake', packed: 0, rawMB: 0, gzMB: 0, lastMs: 0};
  (ctx.geoSleep = ctx.geoSleep || []).push(S);
  if (off) {S.state = 'off'; return S;}
  let items = null, farT = 0, job = 0;
  const ready = [], WP = new ctx.THREE.Vector3();   // 解压好、等着按帧还原的
  const pick = () => {
    const use = new Map(), out = [];
    group.traverse(o => {if (o.geometry) use.set(o.geometry, (use.get(o.geometry) || 0) + 1);});
    group.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
      const g = o.geometry; if (!g || use.get(g) !== 1 || Object.keys(g.morphAttributes || {}).length) return;
      const keys = Object.keys(g.attributes); let bytes = 0, ok = true;
      for (const k of keys) {const a = g.attributes[k]; if (a.isInterleavedBufferAttribute || !a.array || !a.array.buffer) ok = false; else bytes += a.array.byteLength;}
      if (g.index) bytes += g.index.array.byteLength;
      if (ok && bytes >= minBytes) out.push({mesh: o, geo: g, keys, bytes, blob: null, asleep: false});
    });
    return out;
  };
  const parts = it => {const L = it.keys.map(k => it.geo.attributes[k]); if (it.geo.index) L.push(it.geo.index); return L;};
  async function sleep() {
    const my = ++job, t0 = performance.now(); S.state = 'packing';
    if (!items) items = pick();
    for (const it of items) {
      if (job !== my) return;
      if (it.asleep) continue;
      const L = parts(it), chunks = [], meta = [];
      let off = 0;
      for (const a of L) {const u = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength); const pad = (4 - off % 4) % 4; if (pad) {chunks.push(new Uint8Array(pad)); off += pad;}
        chunks.push(u); meta.push({a, C: a.array.constructor, off, n: a.array.length}); off += u.length;}
      let blob;
      try {blob = await new Response(new Blob(chunks).stream().pipeThrough(new CompressionStream('gzip'))).blob();} catch (e) {continue;}
      if (job !== my) return;   // 压的时候玩家又走近了：这块不睡
      it.blob = blob; it.meta = meta; it.vis = it.mesh.visible; it.asleep = true; it.bb = it.geo.boundingBox && it.geo.boundingBox.clone(); it.bs = it.geo.boundingSphere && it.geo.boundingSphere.clone();
      it.mesh.visible = false;
      for (const m of meta) {m.a.array = new m.C(0); m.a.count = 0;}
      it.geo.dispose();
      S.packed++; S.rawMB += it.bytes / 1e6; S.gzMB += blob.size / 1e6;
    }
    S.state = 'asleep'; S.lastMs = Math.round(performance.now() - t0);
  }
  function wake() {
    ++job; S.state = 'waking';
    for (const it of items || []) {
      if (!it.asleep || it.waking) continue;
      it.waking = true;
      new Response(it.blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
        .then(buf => ready.push({it, buf}))
        .catch(e => {console.error('还原商场室内', e); it.waking = false;});
    }
  }
  function restore({it, buf}) {
    it.geo.dispose();   // 睡着时别的模块（mall_windows 按远近开关）可能又把它显示出来，显卡里留了一份空的；不清掉，还原后大小对不上会每帧报错、画面停住（地编 12-17）
    for (const m of it.meta) {m.a.array = new m.C(buf, m.off, m.n); m.a.count = m.n / m.a.itemSize; m.a.needsUpdate = true;}
    it.geo.boundingBox = it.bb || null; it.geo.boundingSphere = it.bs || null;   // 睡着时别人算过包围盒（空数组算出来是坏的）也照原样放回
    it.mesh.visible = it.vis; it.asleep = false; it.waking = false; it.blob = null;
    S.packed--; S.rawMB -= it.bytes / 1e6;
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const P = ctx.__P, cam = ctx.camera; if (!P) return;
    if (!group) {group = get && get(); if (!group || !group.isObject3D) {group = null; return;}}
    let cx = x, cz = z; if (cx == null) {group.getWorldPosition(WP); cx = WP.x; cz = WP.z;}
    const d = Math.min(Math.hypot(P.x - cx, P.z - cz), cam ? Math.hypot(cam.position.x - cx, cam.position.z - cz) : 1e9);
    if (d < near) {
      farT = 0;
      if (S.state === 'packing' || S.state === 'asleep') wake();
    } else if (d > far && !group.visible) {
      farT += dt || 0;
      if (farT > 4 && (S.state === 'awake' || S.state === 'waking') && !ready.length && !(items || []).some(it => it.waking)) {farT = 0; sleep();}
    } else farT = 0;
    // 分帧还原：每帧最多 perFrame 字节
    let b = 0;
    while (ready.length && b < perFrame) {const r = ready.shift(); b += r.it.bytes; restore(r);}
    if (S.state === 'waking' && !ready.length && !(items || []).some(it => it.asleep)) {S.state = 'awake'; S.gzMB = 0; S.rawMB = 0;}
  });
  return S;
}
