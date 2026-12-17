// 固定灯位（地编 2026-12-17，流畅度第 3 样；?nopool 退回）
// three 里亮着的灯多一盏少一盏，眼前所有材质都要重新编译，一下卡几百毫秒到几秒。店灯、夜市灯原来走近才出现，一走近就卡。
// 这里在场景里常挂 N 盏点光，盏数永远不变：哪几盏店灯该亮（自己和上面各层都显示着、强度大于 0），每帧就把它的位置、颜色、亮度填进灯位；空着的灯位强度 0。
// 原来的灯还留在原处当「数据」，别处照常改它的强度、开关它的店，只是它自己不再直接照明（挪到第 31 层，镜头看不见）。
export function makeLightPool(ctx, N = 7) {
  N = +(/[?&]pool=(\d+)/.exec(location.search) || [])[1] || N;   // ?pool=6：换个灯位数，着色器全是新的，用来试「没有缓存的新电脑」
  const {THREE: T, scene, camera} = ctx; if (/[?&]nopool\b/.test(location.search)) return null;
  // 照不到这个点的灯（空灯位、太远的灯）在着色器里直接跳过，画面不变，多挂的灯位就不花显卡时间
  const CH = T.ShaderChunk, k0 = CH.lights_fragment_begin.indexOf('NUM_POINT_LIGHTS > 0'), k1 = k0 < 0 ? -1 : CH.lights_fragment_begin.indexOf('RE_Direct( directLight', k0);
  if (k1 > 0 && !/[?&]noskiplight\b/.test(location.search)) CH.lights_fragment_begin = CH.lights_fragment_begin.slice(0, k1) + 'if ( directLight.visible ) ' + CH.lights_fragment_begin.slice(k1);
  const G = new T.Group(); G.name = 'lightPool'; G.userData.metroKeep = G.userData.noFarCull = true; scene.add(G);
  const slot = Array.from({length: N}, () => {const l = new T.PointLight('#ffffff', 0, 10, 2); l.castShadow = false; G.add(l); return l;}), src = [], used = new Array(N).fill(null), v = new T.Vector3();
  function collect() {scene.traverse(o => {if (!o.isPointLight || o.castShadow || o.parent === G || o.name === 'playerGlow' || src.includes(o)) return; o.layers.set(31); src.push(o);});}
  const live = o => {if (o.intensity <= 0) return false; for (let q = o; q; q = q.parent) {if (q === scene) return true; if (!q.visible) return false;} return false;};
  collect(); let t = 5;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if ((t -= dt || 0) <= 0) {t = 20; collect();}   // 后来才搭好的店也收进来
    let L = src.filter(live); if (L.length > N) {for (const o of L) o._d = o.getWorldPosition(v).distanceToSquared(camera.position); L = L.sort((a, b) => a._d - b._d).slice(0, N);}   // 灯位不够时先给近的
    for (let i = 0; i < N; i++) if (used[i] && !L.includes(used[i])) used[i] = null;
    for (const o of L) if (!used.includes(o)) used[used.indexOf(null)] = o;
    for (let i = 0; i < N; i++) {const o = used[i], l = slot[i]; if (!o) {l.intensity = 0; continue;} o.getWorldPosition(l.position); l.color.copy(o.color); l.intensity = o.intensity; l.distance = o.distance; l.decay = o.decay;}});
  return ctx.lightPool = {src, slot, used, collect};
}
