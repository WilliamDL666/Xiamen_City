// ---------- 走近才载细模，走远放掉（地编 12-24，减开机内存）----------
// makeLazyLm：老楼地标（tripo_lm.js 用）。开机只有远景版 _lo；离 400 米开始载细模，贴图一帧传一张，全传好才换上，350 米内由 LOD 自己切；离开 600 米以上过 8 秒放掉
// makeLazyVeh：停机坪车和风景船（tripo_veh.js 的 loadVehFar 用）。平时是 _lo，走近 60 米换细模，全都离开 300 米以上过 20 秒放掉
// 换之前一直看得到粗模，不会空一下。?oldtripoload 退回开机全载
export const LAZY_OFF = /[?&]oldtripoload\b/.test(location.search);
const TK = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap'], IN = 400, OUT = 600;
const mats = root => {const S = new Set(); root.traverse(o => {if (o.isMesh) for (const m of [].concat(o.material)) if (m) S.add(m);}); return S;};
const texs = root => {const S = new Set(); for (const m of mats(root)) for (const k of TK) if (m[k]?.image) S.add(m[k]); return S;};
let pinned = false;      // 头一份材质不销毁，着色器留着，下次走近不用重新编译
function free(root) {
  const T = texs(root), M = mats(root); root.traverse(o => {if (o.isMesh) o.geometry.dispose();});
  for (const m of M) for (const k of TK) m[k] = null;
  for (const t of T) {const d = t.source.data; t.dispose(); t.source.data = null; if (d?.close) d.close();}
  if (pinned) for (const m of M) m.dispose(); pinned = true;
}
const pump = ctx => {      // 传显卡：一帧最多一张贴图
  if (ctx.__lazyPump) return ctx.__lazyPump; const Q = [];
  (ctx.onFrame = ctx.onFrame || []).push(() => {const q = Q[0]; if (!q) return; const t = q.L.pop(); if (t) {if (t.image) ctx.renderer.initTexture(t); return;} Q.shift(); q.ok();});
  return ctx.__lazyPump = root => new Promise(ok => Q.push({L: [...texs(root)], ok}));
};

// it：{id, lod, pos, load()→细模 root（已 prep）, tod(root, night), far（切换距离）}
export function makeLazyLm(ctx) {
  const L = [], st = ctx.tripoLazy = {载: 0, 放: 0, 在: [], 最长毫秒: 0}, send = pump(ctx); let T = 0, busy = false;
  async function bring(q) {
    busy = true; q.st = 1;
    try {const t0 = performance.now(), hi = await q.load(); await send(hi);
      q.hi = hi; hi.visible = false; q.lod.levels.length = 0; q.lod.addLevel(hi, 0); q.lod.levels.push({distance: q.far, hysteresis: 0, object: q.lo}); q.lod.updateMatrixWorld(true);      // 只有这时才换：贴图已经在显卡里
      q.st = 2; st.载++; st.在.push(q.id); st.最长毫秒 = Math.max(st.最长毫秒, Math.round(performance.now() - t0));}
    catch (e) {console.warn('走近载细模', q.id, e); q.st = 0; q.wait = performance.now() + 15000;} finally {busy = false;}
  }
  function drop(q) {q.lod.remove(q.hi); q.lod.levels.length = 0; q.lod.levels.push({distance: 0, hysteresis: 0, object: q.lo}); q.lo.visible = true; q.off(q.hi); free(q.hi); q.hi = null; q.st = 0; st.放++; st.在.splice(st.在.indexOf(q.id), 1);}
  (ctx.onFrame = ctx.onFrame || []).push(dt => {T -= dt || 0; if (T > 0) return; T = .25; const c = ctx.camera?.position; if (!c) return; let best = null, bd = IN; const now = performance.now();
    for (const q of L) {const d = c.distanceTo(q.lod.position); if (!q.st && d < bd && !(q.wait > now)) {bd = d; best = q;} if (q.st === 2) {if (d < OUT) q.away = 0; else if ((q.away = (q.away || 0) + .25) > 8) {drop(q); break;}}}
    if (best && !busy) bring(best);});
  return q => {q.st = 0; L.push(q);};
}

const VEH = {};
export function makeLazyVeh(ctx, id, lo, loadHi) {
  const NEAR = 60, PRE = 110, BACK = 75, GONE = 300, send = pump(ctx);
  let V = VEH[id]; if (!V) {V = VEH[id] = {A: [], st: 0, T: 0, away: 0}; const p = new ctx.THREE.Vector3();
    (ctx.onFrame = ctx.onFrame || []).push(dt => {V.T -= dt || 0; if (V.T > 0) return; V.T = .2; const c = ctx.camera?.position; if (!c) return; let min = 1e9;
      for (const a of V.A) {a.d = a.g.parent ? c.distanceTo(a.g.getWorldPosition(p)) : 1e9; min = Math.min(min, a.d);}
      if (!V.st && min < PRE && !(V.wait > performance.now())) {V.st = 1; loadHi().then(async r => {await send(r); V.hi = r; V.st = 2;}).catch(e => {console.warn('走近载细模', id, e); V.st = 0; V.wait = performance.now() + 15000;}); return;}
      if (V.st !== 2) return;
      for (const a of V.A) {const on = a.d < (a.on ? BACK : NEAR); if (on === !!a.on) continue; a.on = on;
        if (on && !a.hi) {a.hi = V.hi.clone(true); let sh = true; a.lo.traverse(o => {if (o.isMesh) sh = o.castShadow;}); a.hi.traverse(o => {if (o.isMesh) o.castShadow = sh;}); a.g.add(a.hi);}
        if (a.hi) a.hi.visible = on; a.lo.visible = !on;}
      V.away = min > GONE ? V.away + .2 : 0; if (V.away > 20) {for (const a of V.A) if (a.hi) {a.g.remove(a.hi); a.hi = null; a.on = false; a.lo.visible = true;} free(V.hi); V.hi = null; V.st = 0; V.away = 0;}});
  }
  const g = new ctx.THREE.Group(); g.name = id; g.add(lo); V.A.push({g, lo}); return g;
}
