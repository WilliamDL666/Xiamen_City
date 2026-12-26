// 性能：把横跨全城的大网格切成一块块（每块九百米），让视锥裁剪和阴影裁剪能把看不见的块整块跳过。
// 原来的网格对象留着（别处可能拿着它改材质、开关显示），只是自己不画了（换到第 31 层），切出来的小块挂在它下面。
export function splitBig(THREE, scene, {tile = 900, minExt = 1500, minTris = 40000} = {}) {
  const tmp = new THREE.Matrix4();
  let nMesh = 0, nInst = 0, made = 0;
  const list = [];
  scene.traverse(o => {if (o.isMesh && o.parent === scene && !o.userData.noSplit) list.push(o);});
  for (const m of list) {
    m.updateMatrixWorld();
    if (!m.matrixWorld.equals(tmp.identity())) continue;               // 只切没挪过、没转过的（合并好的城市级网格都是这样）
    if (m.isInstancedMesh) {
      const gt = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
      if (!m.frustumCulled || m.count < 100 || gt * m.count < minTris) continue;   // 不裁剪的多半是每帧在动的（车、人）；面数少的不值得多出几次绘制
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      const pos = [];
      for (let i = 0; i < m.count; i++) {m.getMatrixAt(i, tmp); const e = tmp.elements; pos.push(e[12], e[14]); x0 = Math.min(x0, e[12]); x1 = Math.max(x1, e[12]); z0 = Math.min(z0, e[14]); z1 = Math.max(z1, e[14]);}
      if (Math.max(x1 - x0, z1 - z0) < minExt) continue;
      const B = new Map();
      for (let i = 0; i < m.count; i++) {const k = Math.floor(pos[i * 2] / tile) + ',' + Math.floor(pos[i * 2 + 1] / tile); if (!B.has(k)) B.set(k, []); B.get(k).push(i);}
      for (const ids of B.values()) {
        const im = new THREE.InstancedMesh(m.geometry, m.material, ids.length);
        ids.forEach((i, k) => {m.getMatrixAt(i, tmp); im.setMatrixAt(k, tmp); if (m.instanceColor) {const c = new THREE.Color(); m.getColorAt(i, c); im.setColorAt(k, c);}});
        im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.renderOrder = m.renderOrder;
        im.computeBoundingSphere(); m.add(im); made++;
      }
      m.layers.set(31); nInst++;
      continue;
    }
    const g0 = m.geometry;
    if (Array.isArray(m.material) || (g0.groups && g0.groups.length > 1) || !g0.attributes.position) continue;
    g0.computeBoundingBox();
    const bb = g0.boundingBox;
    if (Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) < minExt || (g0.index ? g0.index.count : g0.attributes.position.count) / 3 < minTris) continue;
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, nt = P.count / 3;
    const B = new Map();
    for (let t = 0; t < nt; t++) {
      const cx = (P.getX(t * 3) + P.getX(t * 3 + 1) + P.getX(t * 3 + 2)) / 3, cz = (P.getZ(t * 3) + P.getZ(t * 3 + 1) + P.getZ(t * 3 + 2)) / 3;
      const k = Math.floor(cx / tile) + ',' + Math.floor(cz / tile);
      let a = B.get(k); if (!a) B.set(k, a = []); a.push(t);
    }
    const names = Object.keys(g.attributes);
    for (const tris of B.values()) {
      const ng = new THREE.BufferGeometry();
      for (const nm of names) {
        const A = g.attributes[nm], s = A.itemSize, src = A.array, dst = new src.constructor(tris.length * 3 * s);
        let o = 0;
        for (const t of tris) {const b = t * 3 * s; for (let q = 0; q < 3 * s; q++) dst[o++] = src[b + q];}
        ng.setAttribute(nm, new THREE.BufferAttribute(dst, s, A.normalized));
      }
      ng.computeBoundingSphere();
      const c = new THREE.Mesh(ng, m.material);
      c.castShadow = m.castShadow; c.receiveShadow = m.receiveShadow; c.renderOrder = m.renderOrder;
      m.add(c); made++;
    }
    if (g !== g0) g.dispose();
    m.geometry = new THREE.BufferGeometry(); g0.dispose();
    m.layers.set(31); nMesh++;
  }
  return {nMesh, nInst, made};
}

// 自适应分辨率：帧率掉下来就先降渲染分辨率（画面略糊一点，但不卡），帧率富余了再慢慢升回去
export function makeAutoRes(renderer, onChange) {
  const cap=()=>window.xmBudget?.ratio()||1.25;
  let top=cap(),low=Math.min(top,.8);
  let quality='auto';
  try{quality=localStorage.getItem('xm.render')||'auto'}catch{}
  if(!['auto','hd','ultra'].includes(quality))quality='auto';
  const target=()=>window.xmBudget?.safe?cap():Math.min(Math.sqrt(3200000/Math.max(1,innerWidth*innerHeight)),quality==='hd'?1.35:1.8,Math.max(1,Math.sqrt(6500000/(innerWidth*innerHeight))));
  let pr = Math.min(top, 1.25), good = 0, bad = 0, calm = 0, drops = 0;
  if(quality!=='auto')pr=target();
  renderer.setPixelRatio(pr);onChange?.(pr);
  const setQuality=k=>{
    if(!['auto','hd','ultra'].includes(k))return;
    quality=k;try{localStorage.setItem('xm.render',k)}catch{}
    calm=good=bad=drops=0;pr=k==='auto'?Math.min(top,1.25):target();
    renderer.setPixelRatio(pr);onChange?.(pr);
  };
  addEventListener('resize',()=>{top=cap();low=Math.min(.8,top);setQuality(quality)});
  return {
    get quality(){return quality},setQuality,
    get pr() {return pr;},
    feed(fps) {                         // 每秒喂一次帧率
      if (quality!=='auto'||document.hidden) return;
      // 来回调分辨率画面会跳一下：降要连着 3 秒卡才降；升要连着 12 秒很流畅才升，降过两次以后就不再往上试了；每次调完至少隔 15 秒
      calm++;
      if (fps < 40) {bad++; good = 0;} else if (fps > 58) {good++; bad = 0;} else {good = 0; bad = 0;}
      let np = pr;
      if (calm < 15) return;
      if (bad >= 3 && pr > low) {np = Math.max(low, pr - .15); bad = 0; drops++;}
      else if (good >= 12 && pr < top && drops < 2) {np = Math.min(top, pr + .1); good = 0;}
      if (np !== pr) calm = 0;
      if (np !== pr) {pr = +np.toFixed(2); renderer.setPixelRatio(pr); onChange?.(pr);}
    },
  };
}

// 远处的小东西不画（生图建模 2026-11-30，总策划派的整帧绘制回涨排查）：
// 场景里有很多「自己一个对象」的小物件（地标的零件、招牌、小品、远处的道具），视锥裁剪管不住——它们在镜头前方就会画，哪怕在 3 公里外只有几个像素。
// 每 0.5 秒看一遍场景的顶层对象：离镜头超过 minD 米、且「最大边长 / 距离」< ratio（大约十几个像素以内）的整组藏起来，变大了再放回来。
// 用图层藏（把网格的 layers 换到第 30 层，相机和阴影都看不见），不动 .visible —— 别的模块（室内、商场、地铁）自己开关 visible 不受影响。
// 跳过：实例化网格（车流、行人、居民楼这些自己管远近）、灯、userData.metroKeep / noFarCull 的、本来就不在第 0 层的（perf.js 切块的原网格在第 31 层）。
// 地编 2026-12-17（流畅度第 2 样）加三条：userData.farRatio = 自己定多小才藏；noFarCull 但标了 farSoft 的（直升机、停机坪）小到三四个像素也藏；又长又矮的（远处的动车）按看过去的高度算，不到一个多像素就藏。
// 整组都藏好的顶层对象记在 pure 里，交给 makeRenderSkip，渲染时连翻都不翻。
export function makeFarCull(THREE, scene, camera, {ratio = .03, minD = 800, every = .5, refresh = 150} = {}) {
  const pure = new Set(), isPure = o => {let ok = true; o.traverse(q => {if (q.isLight || ((q.isMesh || q.isLine || q.isPoints || q.isSprite) && q.layers.mask !== HIDE)) ok = false;}); return ok;}; let pi = 0;
  const BOX = new WeakMap(), hid = new Set(), HM = new WeakSet(), HIDE = 1 << 30; let t = 0, rr = 0;
  const skip = o => o.isInstancedMesh || o.isLight || o.isCamera || (o.userData.metroKeep || o.userData.noFarCull) && !o.userData.farSoft;
  // 藏起来的网格记在 HM 里（不写 userData，免得 clone 时被复制）；从藏着的网格 clone 出来的新网格恢复成正常图层
  // （例：drive.js 摩托骑手是从远处被藏起来的自行车骑手 clone 的，以前会一直看不见）
  const O3 = THREE.Object3D.prototype, copy0 = O3.copy;
  // 从藏着的顶层对象里拿出来的子物体（例：开局存档里的街车摩托装在停在远处的车上被藏了，换车时卸下来再装回去）也恢复图层
  const remove0 = O3.remove, topOf = o => {while (o.parent && o.parent !== scene) o = o.parent; return o;};
  const unhideSub = o => o.traverse(q => {if (HM.has(q)) {q.layers.mask = 1; HM.delete(q);}});
  if (!O3.__fcPatched) {O3.__fcPatched = true;
    O3.copy = function (src, rec) {copy0.call(this, src, rec); if (HM.has(src) && this.layers.mask === HIDE) this.layers.mask = 1; return this;};
    O3.remove = function (...objs) {if (hid.size && this !== scene && hid.has(topOf(this))) for (const o of objs) if (o && o.parent === this) unhideSub(o); return remove0.apply(this, objs);};}
  const setHidden = (o, on) => o.traverse(q => {
    if (!q.isMesh && !q.isLine && !q.isPoints && !q.isSprite) return;
    if (on) {if (!HM.has(q) && q.layers.mask === 1) {HM.add(q); q.layers.mask = HIDE;}}
    else if (HM.has(q)) {q.layers.mask = 1; HM.delete(q);}});
  // 包围盒缓存；对象自己挪了位置（玩家的车被叫到身边、上车传送、游船）马上重算，不等轮流刷新——以前玩家的车会拿着旧位置的盒子被藏好几秒
  const calc = o => {const b = new THREE.Box3().setFromObject(o); b.__p = o.position.clone(); BOX.set(o, b); return b;};
  const boxOf = o => {const b = BOX.get(o); return !b || b.__p.distanceToSquared(o.position) > 4 ? calc(o) : b;};
  // 地编 12-18（总策划：逻辑降频）：镜头挪动不到 2 米就跳过这一轮（最多跳 3 秒，会动的东西照样跟上）；一轮分 8 帧做完，不再半秒一下全做。?oldfarcull 退回
  const OLDFC = /[?&]oldfarcull\b/.test(location.search), lastP = new THREE.Vector3(1e9, 0, 0); let ci = -1, per = 0, since = 0;
  function one(o, P) {
        if (skip(o)) return;
        const b = boxOf(o); if (b.isEmpty()) return;
        const s = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
        const d = Math.hypot(Math.max(b.min.x - P.x, 0, P.x - b.max.x), Math.max(b.min.y - P.y, 0, P.y - b.max.y), Math.max(b.min.z - P.z, 0, P.z - b.max.z));
        const up = (b.max.y - b.min.y + s * Math.abs(P.y - (b.max.y + b.min.y) / 2) / (d || 1)) / (d || 1);
        const cull = d > minD && (s / d < (o.userData.farRatio || (o.userData.farSoft ? .004 : ratio)) || (!o.userData.farSoft && up < .0013));
        if (cull && !hid.has(o)) {setHidden(o, true); hid.add(o); if (isPure(o)) pure.add(o);}
        else if (!cull && hid.has(o)) {setHidden(o, false); hid.delete(o); pure.delete(o);}
  }
  function tidy() {
      for (const o of hid) if (o.parent !== scene) {setHidden(o, false); hid.delete(o); pure.delete(o);}
      let k = 0; for (const o of hid) {if (k++ < pi) continue; if (k > pi + 60) break; if (isPure(o)) pure.add(o); else pure.delete(o);} pi = k > pi + 60 ? pi + 60 : 0;
  }
  return {
    update(dt) {
      if (!OLDFC) {const P = camera.position, ch = scene.children;
        // 跨区切换机位时优先恢复目标附近的桥面和建筑。仅检查先前已经隐藏的物体。
        if(hid.size && P.distanceToSquared(lastP)>240*240){
          for(const o of hid)if(o.parent===scene)one(o,P);
          ci=-1;t=0;
        }
        if (ci < 0) {t -= dt; if (t > 0) return; t = every; since += every; if (P.distanceToSquared(lastP) < 4 && since < 3) return; lastP.copy(P); since = 0; ci = 0; per = Math.ceil(ch.length / 8);}
        for (let k = 0; k < refresh / 8 && ch.length; k++) {const o = ch[rr++ % ch.length]; if (!skip(o)) calc(o);}
        const end = Math.min(ch.length, ci + per); for (; ci < end; ci++) one(ch[ci], P);
        if (ci >= ch.length) {ci = -1; tidy();}
        return;}
      t -= dt; if (t > 0) return; t = every;
      const P = camera.position, ch = scene.children;
      for (let k = 0; k < refresh && ch.length; k++) {const o = ch[rr++ % ch.length]; if (!skip(o)) calc(o);}   // 轮流重算包围盒（会动的对象，比如游船）
      for (const o of ch) {
        if (skip(o)) continue;
        const b = boxOf(o); if (b.isEmpty()) continue;
        const s = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z);
        const d = Math.hypot(Math.max(b.min.x - P.x, 0, P.x - b.max.x), Math.max(b.min.y - P.y, 0, P.y - b.max.y), Math.max(b.min.z - P.z, 0, P.z - b.max.z));
        const up = (b.max.y - b.min.y + s * Math.abs(P.y - (b.max.y + b.min.y) / 2) / (d || 1)) / (d || 1);   // 看过去有多高（弧度）：千分之一约一个像素
        const cull = d > minD && (s / d < (o.userData.farRatio || (o.userData.farSoft ? .004 : ratio)) || (!o.userData.farSoft && up < .0013));
        if (cull && !hid.has(o)) {setHidden(o, true); hid.add(o); if (isPure(o)) pure.add(o);}
        else if (!cull && hid.has(o)) {setHidden(o, false); hid.delete(o); pure.delete(o);}
      }
      for (const o of hid) if (o.parent !== scene) {setHidden(o, false); hid.delete(o); pure.delete(o);}   // 已经从场景里拿掉或挪到别处的：图层恢复，免得挂到别的地方还藏着
      let k = 0; for (const o of hid) {if (k++ < pi) continue; if (k > pi + 60) break; if (isPure(o)) pure.add(o); else pure.delete(o);} pi = k > pi + 60 ? pi + 60 : 0;   // 藏着时又加了新零件、灯的，轮流复查
    },
    pure, get hidden() {return hid.size;},
    off() {for (const o of hid) setHidden(o, false); hid.clear(); pure.clear();},
  };
}

// 藏着的物件不每帧算位置（地编 2026-12-17，流畅度第 1 样；?oldmat 退回旧算法）：
// three 每帧把全场一万九千个节点的世界位置都重算一遍，其实只有约六千个显示着。这里遇到 visible = false 的整组跳过；它一露出来，当帧画之前就会算，不会跳一下。
// 藏着的也不会一直旧着：每帧轮流算一小批，约四十帧轮完一遍；藏着时新加进来的当帧算一次。别处显式写 scene.updateMatrixWorld(true) 还是全算。
export function makeLazyMatrix(THREE, scene) {
  const O3 = THREE.Object3D.prototype, base = O3.updateMatrixWorld, add0 = O3.add, fresh = new Set(); let cur = 0, per = 8, idx = 0;
  O3.add = function (...objs) {add0.apply(this, objs); for (const o of objs) if (o && o.isObject3D && o !== this) fresh.add(o); return this;};
  function walk(o) {
    if (o !== scene && o.updateMatrixWorld !== base) {o.updateMatrixWorld(true); return;}   // 骨骼人物、镜头、声源有自己的更新，照旧整组算
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    o.matrixWorldNeedsUpdate = false;
    const ch = o.children;
    for (let i = 0, l = ch.length; i < l; i++) {const c = ch[i]; if (c.visible) walk(c); else {if (idx >= cur && idx < cur + per) c.updateMatrixWorld(true); idx++;}}
  }
  function newcomers() {
    for (const o of fresh) {let hid = !o.visible, q = o.parent, dup = false; for (; q; q = q.parent) {if (fresh.has(q)) {dup = true; break;} if (!q.visible) hid = true; if (q === scene) break;}
      if (!dup && hid && q === scene) {o.updateWorldMatrix(true, false); o.updateMatrixWorld(true);}}
    fresh.clear();
  }
  scene.updateMatrixWorld = function (force) {
    if (force === true) {base.call(scene, true); return;}
    if (fresh.size) newcomers();
    idx = 0; walk(scene); cur += per; if (cur >= idx) cur = 0; per = Math.max(8, Math.ceil(idx / 40));
  };
  base.call(scene, true);   // 装上时先全算一遍，免得加载时藏着的还没算过
  return {get skipped() {return idx;}, off() {delete scene.updateMatrixWorld; O3.add = add0; fresh.clear();}};
}

// 「这一帧不画」的名单（地编 2026-12-17，流畅度第 2 样）：只在主镜头渲染主场景的那一下把名单里的 visible 关掉，画完马上还原，
// 所以不会和别处自己开关 visible 的代码打架；拍照、镜子用别的镜头画时不管。add(() => 可迭代的对象或 null)。
export function makeRenderSkip(scene, camera, renderer) {
  const src = [], off = []; let busy = false;
  const r0 = renderer.render;
  renderer.render = function (sc, cam) {
    if (sc !== scene || cam !== camera || busy) return r0.call(this, sc, cam);
    busy = true; for (const f of src) {const L = f(); if (L) for (const o of L) if (o.visible) {o.visible = false; off.push(o);}}
    try {return r0.call(this, sc, cam);} finally {for (const o of off) o.visible = true; off.length = 0; busy = false;}
  };
  return {add: f => {src.push(f);}, has(o) {for (; o; o = o.parent) for (const f of src) {const L = f(); if (L && (L.has ? L.has(o) : L.includes(o))) return true;} return false;}, src};
}

// 只留显存（地编 2026-12-18，总策划：减内存）：静态网格第一次传进显卡以后，内存里那份顶点数组换成空的（显卡里那份照常画、照常投影）。
// 先把包围盒、包围球算好（剔除、远处隐藏要用）；射线检测改成不中（数组没了，不能再拿它算碰撞——碰撞要另有数据，比如桥护栏用 BAR）。
// 只用在建完就不再改、也没人读顶点的网格上。?oldgpuonly 退回（一直留着内存那份）
const GPUONLY_OFF = /[?&]oldgpuonly\b/.test(globalThis.location?.search || '');
export function gpuOnly(mesh) {
  if (GPUONLY_OFF || !mesh?.geometry) return mesh; const g = mesh.geometry;
  if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
  mesh.raycast = () => {};
  const drop = function () {this.array = new this.array.constructor(0);};
  for (const k in g.attributes) {const a = g.attributes[k]; if (!a.isInterleavedBufferAttribute) a.onUpload(drop);}
  if (g.index) g.index.onUpload(drop);
  return mesh;
}
