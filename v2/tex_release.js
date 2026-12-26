// 【没接线（12-24 总策划定不合入）】传送和走近世茂更卡，没验闪白。数字见共享笔记 内存实测_1223。要再做：离得很远并停留一阵才放、回来分几帧传回，对照版也要测够重复传送次数。
// ---------- 远处商场室内的贴图从显卡里退掉（生图建模 2026-12-23，总策划：减内存）----------
// 商场室内离人远了本来就看不见（inner.visible = false），可头一回走近时传进显卡的贴图一直占着（显卡进程的内存，整机跟着紧）。
// 这里只做一件事：离得够远时，把「只有这一组在用」的贴图 dispose()（显卡里那份退掉，网格、材质、图片本身都不动，three 下次画到会自己再传）；
// 走回来、还没露面之前，每帧最多传回一张。组外有人也在用的贴图不退。画在显卡里的图（渲染目标）、视频、立方体贴图、传完就丢原图的不碰。
// ?oldtexkeep 关掉（退回原来一直留着）。状态看 ctx.texRelease。
export function makeTexRelease(ctx) {
  const {scene, renderer: R} = ctx;
  if (/[?&]oldtexkeep\b/.test(location.search)) return null;
  const at = (m, x, z) => () => {const M = m(); if (!M?.toW) return null; const [X, Z] = M.toW(x, z); return {x: X, z: Z};};
  // vis：各模块自己的显隐距离（超过就整组不画）。退：vis + 150 以外；传回：vis + 100 以内（中间留 50 米，免得在边上来回倒）
  const G = [
    {name: '世茂室内', root: () => ctx.MALL?.inner, at: () => ctx.W?.towers, vis: 400},
    {name: 'SM一期室内', root: () => ctx.smIn?.inner, at: at(() => ctx.smIn, 0, -8), vis: 300},
    {name: 'SM二期室内', root: () => ctx.sm2In?.inner, at: at(() => ctx.sm2In, 0, 0), vis: 260},
    {name: '万象城室内', root: () => ctx.mixcIn?.inner, at: at(() => ctx.mixcIn, 0, -4), vis: 300},
  ].map(g => Object.assign(g, {away: false, wait: 0, t: 0, gone: [], 退过: 0, 退MB: 0, 传回: 0}));
  const texOf = (m, f) => {
    for (const k in m) {const v = m[k]; if (v && v.isTexture) f(v);}
    for (const k in m.uniforms || {}) {const v = m.uniforms[k]?.value; if (v?.isTexture) f(v); else if (Array.isArray(v)) for (const x of v) if (x?.isTexture) f(x);}
  };
  const matsOf = (o, f) => {if (o.material) for (const m of [].concat(o.material)) f(m); if (o.customDepthMaterial) f(o.customDepthMaterial); if (o.customDistanceMaterial) f(o.customDistanceMaterial);};
  const inGpu = t => R.properties.get(t).__webglTexture !== undefined;
  const canDrop = t => !t.isRenderTargetTexture && !t.isDepthTexture && !t.isVideoTexture && !t.isCubeTexture && !t.isFramebufferTexture && !t.onUpdate && (t.image?.width > 0) && inGpu(t);
  const sizeMB = t => (t.image.width || 0) * (t.image.height || 0) * (t.image.depth || 1) * (t.generateMipmaps ? 5.33 : 4) / 1048576;

  function release(g) {
    const root = g.root(), mine = new Map();   // 贴图 → 组里用它的材质
    root.traverse(o => matsOf(o, m => texOf(m, t => {if (!canDrop(t)) return; let s = mine.get(t); if (!s) mine.set(t, s = new Set()); s.add(m);})));
    if (!mine.size) return;
    // 组外还有谁在用：别的已经走远的组不算（它们同样看不见，两组合用的可以一起退）
    const skip = new Set(G.filter(x => x.away).map(x => x.root()).filter(Boolean)); skip.add(root);
    const keep = t => {mine.delete(t);};
    (function walk(o) {if (skip.has(o)) return; matsOf(o, m => texOf(m, keep)); for (const c of o.children) walk(c);})(scene);
    if (scene.background?.isTexture) keep(scene.background); if (scene.environment) keep(scene.environment);
    const had = new Set(g.gone);
    for (const [t, ms] of mine) {
      g.退MB += sizeMB(t); g.退过++; t.dispose(); if (!had.has(t)) g.gone.push(t);
      for (const m of ms) if (m._备) m._备 &= ~256;   // warmup.js 记着「这种材质的贴图传好了」，划掉：真要现传时它按每帧额度排队，不挤在一帧里
    }
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const P = ctx.__P, cam = ctx.camera?.position; if (!P || !cam) return;
    let one = 1;   // 每帧最多传回一张
    for (const g of G) {
      const root = g.root(), c = root && g.at(); if (!c) continue;
      const d = Math.min(Math.hypot(P.x - c.x, P.z - c.z), Math.hypot(cam.x - c.x, cam.z - c.z));
      if (d > g.vis + 150 && !root.visible) {
        g.wait += dt || 0;
        if (g.wait > (g.away ? 15 : 4)) {g.wait = 0; g.away = true; release(g);}   // 走远 4 秒退一次；以后每 15 秒看一眼有没有别处又传进来的
      } else {
        g.wait = 0;
        if (d < g.vis + 100) {
          g.away = false;
          while (one > 0 && g.gone.length) {const t = g.gone.pop(); if (inGpu(t) || !(t.image?.width > 0)) continue; R.initTexture(t); g.传回++; one--;}
        }
      }
    }
  });
  return ctx.texRelease = {groups: G};
}
