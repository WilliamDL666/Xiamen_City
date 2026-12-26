// 趁空闲分批预热（地编 2026-12-17，流畅度第 3 样；?nowarm 关掉）
// 第一次上车、第一次走到 SM 门口会连着卡：一大批东西头一回画，着色器、贴图、模型全挤在那几帧里现做（没缓存过的电脑上，车漆玻璃那 14 个着色器要 4 秒多）。
// 两步：① 着色器先交给显卡后台编译（KHR_parallel_shader_compile），编译期间照常出画面；
//       ② 编好了，再把东西缩成零大小、一次一两件混进正常画面里画一下：屏幕上一个像素都没有，贴图、模型却都传好了。
// 用零大小的替身而不是直接亮出原物，所以不碰别处对 visible 的开关，也不会闪一下。
export function makeWarm(ctx, {target = () => null} = {}) {
  const {THREE: T, scene, renderer: R, camera} = ctx; if (/[?&]nowarm\b/.test(location.search)) return null;
  const G = new T.Group(); G.name = 'warmup'; G.userData.metroKeep = G.userData.noFarCull = true; scene.add(G);
  const tmp = new T.Group(), seen = new WeakMap(), src = [], Q = [], D = [], E = [], ZERO = new T.Matrix4().makeScale(0, 0, 0), st = {备好: 0, 编译: 0, 等过: 0};
  let wait = null;   // 正在后台编译的一批
  const kind = o => o.isInstancedMesh ? 'i' + !!o.instanceColor : o.isSkinnedMesh ? 's' : o.isPoints ? 'p' : o.isLine ? 'l' : o.isSprite ? 'q' : 'm', mats = o => [].concat(o.material);
  const known = o => {const s = seen.get(o.geometry); return !!s && s.has(kind(o)) && mats(o).every(m => s.has(m) && m._扫写 === m.onBeforeCompile);};
  const mark = o => {let s = seen.get(o.geometry); if (!s) seen.set(o.geometry, s = new Set()); mats(o).forEach(m => {s.add(m); m._扫写 = m.onBeforeCompile;}); s.add(kind(o));};
  function stand(o) {
    let p; if (o.isInstancedMesh) {p = new T.InstancedMesh(o.geometry, o.material, 0); p.instanceMatrix = o.instanceMatrix; p.instanceColor = o.instanceColor; p.count = Math.min(1, o.instanceMatrix.count);}
    else if (o.isSkinnedMesh) {p = new T.SkinnedMesh(o.geometry, o.material); p.skeleton = o.skeleton; p.bindMatrix.copy(o.bindMatrix); p.bindMatrixInverse.copy(o.bindMatrixInverse);}
    else p = o.isSprite ? new T.Sprite(o.material) : new (o.isPoints ? T.Points : o.isLineSegments ? T.LineSegments : o.isLine ? T.Line : T.Mesh)(o.geometry, o.material);
    p.customDepthMaterial = o.customDepthMaterial; p.castShadow = o.castShadow; p.receiveShadow = o.receiveShadow; p.frustumCulled = false; p.matrixAutoUpdate = false; p.matrix.copy(ZERO); return p;
  }
  // 已经在显卡里了吗：three 上传模型时会挂 dispose 监听，上传贴图时记 __webglInit
  const TEX = ['map', 'normalMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap'];
  const upd = t => t.isRenderTargetTexture || R.properties.get(t).__webglInit;   // 贴图传好了没有（画在显卡里的图不用传）
  const cost = m => {let n = 0; for (const k of TEX) {const i = m[k]?.image; if (i && !upd(m[k])) n += Math.max(1, (i.width || 0) * (i.height || 0) / 350000);} return n;};   // 还没传的贴图有多重：2048 的算 12，1024 的算 3，小的算 1
  const inGpu = o => !!o.geometry._listeners?.dispose?.length && mats(o).every(m => TEX.every(k => !m[k] || !m[k].image || upd(m[k])));
  // 周围还没进过画面的东西：镜头一转、一上车挪到路边，它们会一起头一回露面
  const sph = new T.Sphere(); function scanNear(d) {const P = camera.position; (function w(o) {if (!o.visible || o === G) return;
    if (o.isMesh && o.geometry && o.material && o.layers.test(camera.layers) && !known(o)) {const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      if ((!o.isInstancedMesh && sph.distanceToPoint(P)<d)||(o.isInstancedMesh && o.boundingSphere && sph.copy(o.boundingSphere).applyMatrix4(o.matrixWorld).distanceToPoint(P)<d)) {mark(o); if (!inGpu(o)) Q.push(o);}}
    for (const c of o.children) w(c);})(scene);}
  // 大贴图（12 万像素以上）：看得见的东西身上、还没传进显卡的，近的排前面
  function scanTex(d) {const P = camera.position, L = [];
    (function w(o) {if (!o.visible || o === G) return; if (o.material && o.geometry) {const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const dd = sph.distanceToPoint(P);
      if (dd < d || o.userData.noFarCull) for (const m of mats(o)) for (const k of TEX) {const x = m[k]; if (x && x.image && !btSeen.has(x) && (x.image.width || 0) * (x.image.height || 0) >= 120000 && !upd(x)) {btSeen.add(x); L.push([dd, x]);}}}
      for (const c of o.children) w(c);})(scene);
    L.sort((a, b) => a[0] - b[0]); for (const [, x] of L) BT.push(x);}
  function scan(s) {if (s.near) return scanNear(s.near); for (const r of [].concat(s.get() || [])) if (r) r.traverse(o => {if (!o.geometry || !o.material || !(o.isMesh || o.isPoints) || known(o)) return; mark(o);
    if (s.once) {const k = kind(o) + mats(o).map(m => m.name + m.type + !!m.map + m.transparent).join() + Object.keys(o.geometry.attributes).sort(); if (s.got.has(k)) return; s.got.add(k);} Q.push(o);});}
  function compile(L) {const r0 = R.getRenderTarget(); tmp.clear(); for (const p of L) tmp.add(p); R.setRenderTarget(target()); try {R.compile(tmp, camera, scene);} finally {R.setRenderTarget(r0); tmp.clear();}}
  const ready = L => L.every(p => mats(p).every(m => {const q = R.properties.get(m).programs; if (q) for (const x of q.values()) if (!x.isReady()) return false; return true;}));   // 双面透明的材质正反两个版本都要等
  // 发一批给后台（已经编过的，three 会直接认出来，不重编）
  function send(n) {const L = Q.splice(0, n).map(stand); if (L.length) {compile(L); st.编译 += L.length; wait = {L, t: performance.now()};}}
  // 编好没有；好了以后再对一遍（等的时候天色、灯光变了会换版本，没编过的接着等），都齐了才排去画
  function poll() {if (!wait || !ready(wait.L)) return; compile(wait.L); if (!ready(wait.L)) return; st.等过 = Math.max(st.等过, Math.round(performance.now() - wait.t)); D.push(...wait.L); wait = null;}
  function tail() {G.clear(); const A = E.shift(); G.add(A[0]); st.备好++; for (const p of A) for (const m of mats(p)) pass(m, bit(p));}
  function show(n) {G.clear(); let v = 40000; while (D.length && n-- > 0 && v > 0) {v -= D[0].geometry.attributes.position?.count || 0; for (const m of mats(D[0])) v -= cost(m) * 4000; const p = D.shift(); G.add(p); for (const m of mats(p)) pass(m, bit(p)); st.备好++; st.现在 = mats(p)[0].name || mats(p)[0].type;}}
  // ---- 编好再露面：走着走着新地块、新东西带着从没编过的材质进画面，以前当场编译卡住。现在先交给后台，这几帧先不画它，编好了一帧放出两种 ----
  // 贴图也一样：一帧最多传一张大的或十来张小的，没轮到的晚一两帧再画，40 米以内的不等。有缓存的电脑上只晚一两帧；没缓存的晚零点几秒，但人和车照常走。最多等 4 秒。
  // 挂在「画每一件」这一步上，只查主镜头真要画的东西，不另外走场景；m._备 记这种材质哪几类物件编过（256 = 贴图也传好了）。
  const BIT = {i: 2, s: 4, p: 8, l: 16, q: 32}, next = new Map(), P3 = new T.Vector3(); let room = 12, batch = null, feed = null, on = false;
  // 地编 12-18（总策划：warmup 偶尔一帧 30～120 毫秒）：慢在一次把四十件交给显卡编（每个新着色器要先拼好源码），改成每帧最多交 3 毫秒、几件一交，交齐了再一起等。?oldwarm 退回一次交完
  const OLDWARM = /[?&]oldwarm\b/.test(location.search), OLDWARM1 = OLDWARM || /[?&]oldwarm1\b/.test(location.search);   // ?oldwarm1：退回一次三件（12-18 第二批）
  // 地编 12-18 第二批（总策划：第一次传大贴图最卡）：① 1500 米内看得见、还没传的大贴图排队，帧快的时候每 0.1 秒先传一张；② 镜头一下挪了 80 米以上（传送、上车），那一帧 12 米外的新贴图也排队，一帧只传一点。?oldtexwarm 退回
  const OLDTEX = /[?&]oldtexwarm\b/.test(location.search), BT = [], btSeen = new WeakSet(), lastCam = new T.Vector3(1e9, 0, 0); let nearD = 40, btT = 0;
  const bit = o => o.isInstancedMesh ? (o.instanceColor ? 64 : 2) : o.isSkinnedMesh ? 4 : o.isMesh ? 1 : BIT[kind(o)[0]], pass = (m, b) => {if (changed(m)) m._备 = 0; m._备 = (m._备 || 0) | b;};
  // 材质后来换了着色写法、加了贴图或改成透明（SM 的地面和玻璃走近才换），就不是备过的那一种了，重新备
  const sig = m => (m.map ? 1 : 0) | (m.envMap ? 2 : 0) | (m.normalMap ? 4 : 0) | (m.transparent ? 8 : 0), changed = m => {const s = sig(m); if (m._备签 === s && m._备写 === m.onBeforeCompile) return false; m._备签 = s; m._备写 = m.onBeforeCompile; return true;};
  const far = o => {const g = o.geometry; if (o.isInstancedMesh || !g.boundingSphere) return !!o.isInstancedMesh; sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); return sph.distanceToPoint(camera.position) > nearD;};
  const rb0 = R.renderBufferDirect; R.renderBufferDirect = function (c, sc, g, m, o, gr) {
    if (on && sc === scene && c === camera) {if (changed(m)) m._备 = 0; const f = m._备 || 0, b = bit(o);
      if (!(f & b)) {if (next.size < 40) {const k = b + m.uuid; if (!next.has(k)) next.set(k, o);} return;}
      if (!(f & 256)) {const n = cost(m);
        if (!n) m._备 = f | 256; else if (room <= 0 && far(o)) {st.晚传 = (st.晚传 || 0) + 1; return;} else room -= n;}}
    return rb0.call(this, c, sc, g, m, o, gr);};
  (ctx.onFrame = ctx.onFrame || []).push(() => {room = 12; if (!OLDTEX) {const j = camera.position.distanceTo(lastCam) > 80; lastCam.copy(camera.position); nearD = j ? 12 : 40; if (j) room = 4;}
    if (batch && (performance.now() - batch.t > 4000 || ready(batch.L))) {let n = 2; while (batch.L.length && n-- > 0) {const p = batch.L.pop(); for (const m of mats(p)) pass(m, bit(p));} if (!batch.L.length) batch = null;}   // 头一回用还要十几毫秒，所以一帧两种
    if (!batch && !feed && next.size) {feed = {L: [...next.values()].map(stand), i: 0}; next.clear(); if (OLDWARM) {compile(feed.L); feed.i = feed.L.length;}}
    if (feed) {const t0 = performance.now(), k = OLDWARM1 ? 3 : 1, lim = OLDWARM1 ? 3 : 1.5; while (feed.i < feed.L.length && performance.now() - t0 < lim) {compile(feed.L.slice(feed.i, feed.i + k)); feed.i += k;}   // 一次一件：重的那件自己占一帧
      if (feed.i >= feed.L.length) {st.晚露面 = (st.晚露面 || 0) + feed.L.length; batch = {L: feed.L, t: performance.now()}; feed = null;}}});
  // get：要备的东西；when：现在该不该备（比如走近了再备）；once：同名材质只备一件（只为编译，不把几十辆公交的贴图全传进显存）；每 3 秒回头看一次有没有新换上的（换车、换装）
  const add = (name, get, when = () => true, once = false) => {src.push({name, get, when, once, got: new Set()});}, addNear = (name, near) => {src.push({name, near, when: () => true});};
  let t = 3, gap = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = Math.min(dt || 0, .1); if (G.children.length) G.clear();
    if ((t -= dt) <= 0) {t = 3; for (const s of src) if (s.when()) scan(s); if (!OLDTEX && !BT.length) scanTex(250);}
    if (!OLDTEX && (btT -= dt) <= 0 && dt < 1 / 40) {btT = .1; let t; while ((t = BT.shift()) && (upd(t) || !t.image)); if (t) {R.initTexture(t); st.先传大图 = (st.先传大图 || 0) + 1;}}
    if ((gap -= dt) > 0) return; gap = .05; {const l = ctx.terrainTex, i = l ? l.findIndex(t => t.image?.width && !upd(t)) : -1; if (i >= 0) {R.initTexture(l[i]); return;}} if (wait) poll(); if (D.length) show(4); else if (E.length) tail(); else if (!wait && Q.length) send(10);});
  const pause = () => new Promise(r => {const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0);});
  // 第一张画面（连同身后、四周，免得一转头又卡）要用的着色器先一起交给后台编：新电脑没有缓存，近两百个一个个当场编要二十多秒；这一步本来就省不掉，一起编快得多，有缓存时一下就过
  async function first(draw) {const t0 = performance.now(), L = [], got = new Set();
    camera.updateMatrixWorld();
    const eye = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const nearVisible=o=>!o.frustumCulled || o.isSprite || eye.intersectsObject(o);
    scene.updateMatrixWorld();
    (function w(o){
      if(!o.visible)return;
      if(o.material && (o.isMesh||o.isLine||o.isSprite||o.isPoints) && o.layers.test(camera.layers)){
        const key=kind(o)+mats(o).map(m=>m.uuid).join();
        if(!got.has(key)&&nearVisible(o)){got.add(key); L.push(stand(o))}
      }
      for(const c of o.children)w(c)
    })(scene);
    compile(L); while (!ready(L) && performance.now() - t0 < 60000) await new Promise(r=>setTimeout(r,12)); st.第一张编 = [L.length, Math.round(performance.now() - t0)]; const a = performance.now(), used = new Set(), rb = R.renderBufferDirect; R.renderBufferDirect = function (c, sc, g, m, o, gr) {used.add(m); return rb.call(this, c, sc, g, m, o, gr);}; try {draw();} finally {R.renderBufferDirect = rb;}
    // 编好以后头一回用还要几十到一百多毫秒：这一张用到的算备好；身后那些排进 E，进游戏后一次用一个，没轮到就先进了视野的归「编好再露面」管
    const by = new Map(), done = new Set(); for (const m of used) done.add(R.properties.get(m).currentProgram); for (const p of L) {const q = R.properties.get(mats(p)[0]).currentProgram; (by.get(q) || by.set(q, []).get(q)).push(p);}
    for (const [q, A] of by) if (done.has(q)) A.forEach(p => mats(p).forEach(m => pass(m, bit(p)))); else E.push(A);
    on = !/[?&]nolate\b/.test(location.search); st.第一张画 = Math.round(performance.now() - a); st.身后 = E.length;}
  // 加载画面里先备一批，最多用 ms 毫秒；没编完的带进游戏里接着等
  async function front(draw, ms = 800) {await first(draw); const t0 = performance.now(), el = () => performance.now() - t0; for (const s of src) if (s.when()) scan(s); send(8);
    while (el() < ms && (wait || D.length || Q.length)) {poll(); if (D.length) {show(6); draw(); G.clear();} else if (!wait && Q.length) send(8); await pause();}
    st.加载里用了 = Math.round(el()); return st;}
  return ctx.warm = {add, addNear, front, Q, D, st, get left() {return Q.length + D.length + E.length + (wait ? wait.L.length : 0);}};
}
