// 商场里的人（生图建模 12-23）
// 一、分档（总策划：160 人一帧 170 万三角形太重）：toyfolk 的 crowd 按穿着分 8 批、每批跨好几层，只要一个人离镜头近，整批都用原模型。
//    这里按「所在层 + 离镜头多远」重新分批：近处原模型（最多 nearMax 人），中距离中档，再远剪影档，更远不画；
//    只画镜头所在层，看得到开口时上下一层用剪影档补一点人气。几何直接用 toyfolk 自带的三档，不改 toyfolk.js。
// 二、会动（总策划：路人走路要迈步，不能是雕像）：走廊里约三分之一的人沿预先算好的直线来回走，步子用 street_walk 的步态着色器
//    （和 shop_walk 的 strideMaterial 同一套腿脚摆臂，按走过的路程推相位）；走到头原地慢慢转身；
//    近处站着的人有小动作（看手机、转头看橱窗、身子轻晃），排队的人隔一阵往前挪一个位置，最前面的买完从侧边走出店门、再从队尾排进来。
//    只更新在画的人；路线建造时算一次，不每帧寻路。
import {walkShader, RIG_GAIT, DUTY, addPhone} from './street_walk.js?v=1012';
import {bounce} from './arcade_kit.js?v=1012';

export const FOLK_TIER = {near: 12, nearMax: 8, mid: 28, far: 45, other: 25};   // 实测：走廊、中庭 10 个视角商场加人都在 80 万三角形以内
const TAU = Math.PI * 2, HALF = RIG_GAIT * Math.PI * DUTY, CELL = .25;
const wrapA = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
const pipF = (p, x, z) => {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};

// ---------- 走路路线：在可走栅格上预先算好（建造时一次） ----------
// R：L.raster（lv[k] 每格：1 楼板、2 挡人）；polys：起点候选（公共走道）；avoid：[[x, z, 半径]] 别靠近（店门口、扶梯口、站着的人）
// 返回 n 条直线 [{a:[x,z], b:[x,z], len}]：两头都离挡人的东西半米以上，整条不压 avoid
export function planWalks(R, k, polys, avoid, n, rnd) {
  const base = R && R.lv && R.lv[k]; if (!base || !polys.length || n <= 0) return [];
  const W = R.W, H = R.H, x0 = R.x0, z0 = R.z0, ok = new Uint8Array(W * H);
  for (let q = 0; q < W * H; q++) ok[q] = (base[q] & 1) && !(base[q] & 2) ? 1 : 0;
  for (let pass = 0; pass < 2; pass++) {const c = ok.slice(); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {const q = j * W + i; if (c[q] && (!c[q - 1] || !c[q + 1] || !c[q - W] || !c[q + W])) ok[q] = 0;}}   // 腐蚀两格：离花槽、栏杆、墙半米
  for (const [ax, az, r] of avoid) {const i0 = Math.max(0, Math.floor((ax - r - x0) / CELL)), i1 = Math.min(W - 1, Math.ceil((ax + r - x0) / CELL)), j0 = Math.max(0, Math.floor((az - r - z0) / CELL)), j1 = Math.min(H - 1, Math.ceil((az + r - z0) / CELL));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; if ((x - ax) ** 2 + (z - az) ** 2 < r * r) ok[j * W + i] = 0;}}
  const at = (x, z) => {const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL); return i >= 0 && j >= 0 && i < W && j < H ? ok[j * W + i] : 0;};
  const bb = polys.map(p => {const xs = p.map(q => q[0]), zs = p.map(q => q[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];});
  const out = [];
  for (let w = 0; w < n; w++) {let best = null;
    for (let t = 0; t < 40 && !(best && best.len >= 14); t++) {const pi = Math.floor(rnd() * polys.length), [bx0, bx1, bz0, bz1] = bb[pi], x = bx0 + rnd() * (bx1 - bx0), z = bz0 + rnd() * (bz1 - bz0);
      if (!pipF(polys[pi], x, z) || !at(x, z)) continue;
      const a0 = rnd() * Math.PI;
      for (let d = 0; d < 12; d++) {const a = a0 + d / 12 * Math.PI, dx = Math.cos(a), dz = Math.sin(a); let f = 0, b = 0;
        while (f < 11 && at(x + dx * (f + .3), z + dz * (f + .3))) f += .3;
        while (b < 11 && at(x - dx * (b + .3), z - dz * (b + .3))) b += .3;
        const len = f + b - .6; if (!best || len > best.len) best = {a: [x - dx * (b - .3), z - dz * (b - .3)], b: [x + dx * (f - .3), z + dz * (f - .3)], len};}}
    if (best && best.len >= 7) {out.push(best); avoid.push([(best.a[0] + best.b[0]) / 2, (best.a[1] + best.b[1]) / 2, .6]);}}
  return out;
}

export function* mallFolk(THREE, folk, parent, items, opt = {}) {   // 生成器：每烤一种穿着让一次帧（一次烤完约 30 毫秒会卡一下）
  // toyfolk 第 21 行：小人不是骨骼模型时走 mergeGeometries，合并失败返回 null（只报错不抛）。这种穿着跳过，人换成能用的穿着，免得空几何把整页画崩
  const NV = folk.stand.length, ok = folk.stand.map(g => !!(g && g.attributes && g.attributes.position)), okV = ok.map((y, v) => y ? v : -1).filter(v => v >= 0);
  if (!okV.length) return {ims: [], update() {}, stats: {near: 0, mid: 0, far: 0, tris: 0, geoTris: [], ms: 0}, count: 0, all: [], dispose() {}};
  items = items.map(o => {const v = (o.v ?? 0) % NV; return ok[v] ? o : {...o, v: okV[v % okV.length]};});
  const used = [...new Set(items.map(o => (o.v ?? 0) % NV))].sort((a, b) => a - b);
  // 1) 几何：临时批次先「走一步」，toyfolk 就把几何换成带部位号（aPart）的步态几何；再用假镜头推出原样、中档、剪影三档
  const tmp = new THREE.Group(), probe = folk.crowd(tmp, used.map(v => ({x: 0, y: 0, z: 0, ry: 0, v})), 'stand');
  const cam = new THREE.PerspectiveCamera(60, 1, .1, 5000), fakeR = {domElement: {height: 1080}}, SRC = new Map();
  for (let i = 0; i < probe.ims.length; i++) {const im = probe.ims[i]; im.updateMatrixWorld(true);
    try {probe.set(i, 0, 0, 0, 0); probe.set(i, 0, 0, .06, 0);} catch (e) {}
    const g3 = []; for (const dz of [3, 90, 250]) {cam.position.set(0, 0, dz); cam.updateMatrixWorld(true); im.onBeforeRender?.(fakeR, null, cam); im.onAfterRender?.(); g3.push(im.geometry); yield;}
    SRC.set(used[i], g3); im.dispose?.();}
  const own = [];
  const prep = (src, phone) => {let g = src; if (!g.attributes.aPart) {g = g.clone(); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));}
    if (phone && g.index) try {g = addPhone(THREE, g); own.push(g);} catch (e) {} return g;};
  const mk = (src, cap) => {const g = new THREE.BufferGeometry(); g.setIndex(src.index);
    for (const k in src.attributes) {const a = src.attributes[k]; if (!a.isInstancedBufferAttribute && k !== 'aPhase' && k !== 'aGait') g.setAttribute(k, a);}
    g.setAttribute('aPhase', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1)); g.setAttribute('aGait', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4));
    g.attributes.aPhase.setUsage(THREE.DynamicDrawUsage); g.attributes.aGait.setUsage(THREE.DynamicDrawUsage);
    if (!src.boundingSphere) src.computeBoundingSphere(); g.boundingSphere = src.boundingSphere; own.push(g); return g;};
  // 材质：步态着色器（aGait.x > 0 才摆动作）。aGait.w = 整数种子 + 年龄缩放 / 2：小数部分还原成缩放，整数让每人的小动作错开
  const time = {value: 0}, mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .76}); mat.userData.toy = true;
  mat.customProgramCacheKey = () => 'mall-folk-walk-v1';
  mat.onBeforeCompile = sh => {walkShader(sh, {time, far: .25}); sh.vertexShader = sh.vertexShader.replace('walkPose(transformed,wkN);', 'if (aGait.x>0.) {float wkS=fract(aGait.w)*2.;transformed/=wkS;walkPose(transformed,wkN);transformed*=wkS;}');};
  bounce(mat, .7);
  // 2) 人
  const by = new Map(used.map(v => [v, []]));
  let nIdx = 0; const person = (o, idx) => {const v = (o.v ?? 0) % NV, lk = folk.PAL[v] || {}, s = o.s ?? 1, ag = lk.age === 'kid' ? .72 : lk.age === 'elder' ? .96 : 1;
    return ({...o, v, sx: s * (lk.w || 1), sy: s * (lk.k || 1), tier: -1, ag, seedW: 1 + (idx * 3) % 7 + ag * .5, style: lk.age === 'elder' ? 1 : lk.age === 'kid' ? 2 : 0,
      idle: o.idle || (idx % 3 === 0 ? 'phone' : 'look'), phase: (idx * 2.39996) % TAU, amount: 0});};
  items.forEach(o => {const r = person(o, nIdx++); by.get(r.v).push(r);});
  const all = [...by.values()].flat(); all.forEach((o, i) => o.i = i);
  const ims = [], slots = [], slotOf = new Map();
  for (const v of used) {const arr = by.get(v), cap = Math.max(1, arr.length + Math.ceil((opt.extra || 0) / used.length) + 6);
    for (let t = 0; t < 3; t++) {const g = mk(prep(SRC.get(v)[t], t < 2), cap), im = new THREE.InstancedMesh(g, mat, cap);
      im.count = 0; im.visible = false; im.frustumCulled = true; im.userData.folkTier = t; im.name = 'folk' + v + '_' + t; parent.add(im); ims.push(im);
      const s = {v, t, im, g, cap, n: 0, nStand: 0, bs: null, sph: new THREE.Sphere()}; slots.push(s); slotOf.set(v * 3 + t, s);}}
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3();
  for (const o of all) o.mtx = m4.compose(P.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry || 0), S.set(o.sx, o.sy, o.sx)).clone();
  // 走的人：path 两头来回；排队的人：queues 里按 idx 排
  const rnd = (() => {let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647;})();
  const dyn = all.filter(o => o.path || o.queue);
  const initWalk = o => {const {a, b} = o.path, t = rnd(); o.x = a[0] + (b[0] - a[0]) * t; o.z = a[1] + (b[1] - a[1]) * t; const fw = rnd() < .5;
    o.speed = .95 + rnd() * .35; o.dest = fw ? b : a; o.wp = [o.dest]; o.wi = 0; o.ry = Math.atan2(o.wp[0][0] - o.x, o.wp[0][1] - o.z); if (rnd() < .2) o.style = 3;   // 五个里一个边走边看手机
    o.onArrive = o => {o.dest = o.dest === o.path.a ? o.path.b : o.path.a; o.wp = [o.dest]; o.wi = 0;};};
  for (const o of dyn) if (o.path) initWalk(o);   // 到头掉头（不读 o.wp：move 里到站时已置空，地编 12-23 报的冻屏）
  const mkQ = (Q, pool) => {const R = {...Q, members: pool.filter(o => o.queue && o.queue.id === Q.id).sort((a, b) => a.queue.idx - b.queue.idx), timer: 5 + rnd() * 4}; R.members.forEach((o, j) => {o.slot = j; o.face = Q.ry; o.ry = Q.ry; o.speed = .8;}); return R;};
  const queues = (opt.queues || []).map(Q => mkQ(Q, dyn));
  const tri = g => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const st = {near: 0, mid: 0, far: 0, tris: 0, walking: 0, ms: 0, geoTris: used.map(v => slots.filter(s => s.v === v).map(s => Math.round(tri(s.g))))};
  // ---- 动：朝下一个路点走；角度差大就放慢、原地小步转身 ----
  const move = (o, dt) => {
    if (o.hidden) {o.hideT -= dt; if (o.hideT <= 0) {o.hidden = false; const f = o.onShow; o.onShow = null; f && f(o);} return;}
    const tgt = o.wp && o.wp[o.wi];
    if (!tgt) {if (o.face !== undefined) {const da = wrapA(o.face - o.ry); o.ry += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));} o.amount = Math.max(0, o.amount - 5 * dt); return;}
    const dx = tgt[0] - o.x, dz = tgt[1] - o.z, d = Math.hypot(dx, dz);
    if (d < .12) {o.wi++; if (o.wi >= o.wp.length) {o.wp = null; const f = o.onArrive; f && f(o);} return;}
    const da = wrapA(Math.atan2(dx, dz) - o.ry); o.ry += Math.max(-2.1 * dt, Math.min(2.1 * dt, da));   // 最快 2.1 弧度/秒：掉头约一秒半
    const sp = o.speed * (Math.abs(da) > .9 ? .12 : .3 + .7 * Math.max(0, Math.cos(da))), step = Math.min(d, sp * dt);
    o.x += Math.sin(o.ry) * step; o.z += Math.cos(o.ry) * step;
    o.phase = (o.phase + step / (RIG_GAIT * o.ag * o.sx)) % TAU; o.amount = Math.min(1, o.amount + dt * 5);};
  const tickQueue = (Q, dt) => {if (Q.pend > 0 && (Q.pend -= dt) <= 0) {for (const o of Q.members) if (o.slot > 0 && o.slot < Q.pts.length && !o.hidden && o.shift) {o.shift = false; o.slot--; o.wp = [Q.pts[o.slot]]; o.wi = 0; o.face = Q.ry; o.onArrive = null;}}   // 排头走开一秒半后面的才往前挪（不贴着走）
    if (!Q.members.some(o => o.tier >= 0)) return; if ((Q.timer -= dt) > 0) return; Q.timer = 8 + rnd() * 4;
    const front = Q.members.find(o => o.slot === 0 && !o.wp && !o.hidden); if (!front || Q.pend > 0 || Q.members.some(o => o.wp || o.hidden)) return;
    const back = Q.pts.length - 1, toSlot = o => {o.wp = [Q.pts[o.slot]]; o.wi = 0; o.face = Q.ry; o.onArrive = null;};
    for (const o of Q.members) if (o !== front && o.slot > 0) o.shift = true; Q.pend = 1.5;   // 后面的人往前挪一个位置（等排头走开）
    front.slot = -1; front.face = undefined; front.wp = Q.outPath ? Q.outPath.slice() : [...Q.lane, Q.inside, Q.exit]; front.wi = 0;   // 买完从侧边走出店门
    front.onArrive = o => {o.hidden = true; o.hideT = 3 + rnd() * 3; o.onShow = o => {o.slot = back; o.wp = Q.backPath ? Q.backPath.slice() : [Q.inside, Q.pts[back]]; o.wi = 0; o.face = Q.ry; o.onArrive = null;};};};
  // ---- 往槽里放一个人 ----
  const put = (s, o, mtx, gx, style) => {if (!s || s.n >= s.cap) return; const n = s.n++; s.im.setMatrixAt(n, mtx); s.g.attributes.aPhase.array[n] = o.phase; const a = s.g.attributes.aGait.array, j = n * 4;
    a[j] = gx; a[j + 1] = HALF; a[j + 2] = style + .89; a[j + 3] = o.seedW;};
  let last = null, tPrev = 0, rebuilt = false;
  function rebuild(lx, ly, lz, k, see) {
    const T = {...FOLK_TIER, ...opt.tier}; st.near = st.mid = st.far = 0;
    for (const s of slots) s.n = 0;
    const near = [];
    for (const o of all) {if (o.path || o.queue) continue; const d = Math.hypot(o.x - lx, o.y + 1 - ly, o.z - lz), m = o.tier >= 0 ? 1 : 0;   // 已经在某档的多给 1 米，免得来回跳
      let t = -1;
      if (o.k === k) t = d < T.near + m ? 0 : d < T.mid + m ? 1 : d < T.far + m ? 2 : -1;
      else if (see && Math.abs(o.k - k) === 1 && d < T.other + m) t = 2;
      o.tier = t; o.d = d; if (t === 0) near.push(o);}
    if (near.length > T.nearMax) {near.sort((a, b) => a.d - b.d); for (let i = T.nearMax; i < near.length; i++) near[i].tier = 1;}   // 原模型最多这么多人，按远近排，多的降中档
    for (const o of all) {const t = o.tier; if (t < 0 || o.path || o.queue) continue; const s = slotOf.get(o.v * 3 + t);
      if (t === 0) put(s, o, o.mtx, .02, o.idle === 'phone' ? 3 : 0); else put(s, o, o.mtx, 0, 0);   // 近处：小动作（看手机 / 转头张望、身子轻晃）
      st[['near', 'mid', 'far'][t]]++;}
    for (const s of slots) {s.nStand = s.n; if (s.n) {s.im.count = s.n; s.im.computeBoundingSphere(); s.bs = s.im.boundingSphere.clone();} else s.bs = null;}
    st.nearStand = Math.min(near.length, T.nearMax); rebuilt = true;}
  // lx, ly, lz：镜头在商场本地坐标；k：镜头所在层；see：看得到开口（别层也露出来）；dt：这一帧秒数
  function update(lx, ly, lz, k, see, force = false, dt) {
    const t0 = performance.now(); if (dt === undefined) dt = tPrev ? Math.min(.1, (t0 - tPrev) / 1000) : 0; tPrev = t0; time.value += dt;
    if (force || !last || last.k !== k || last.see !== see || (lx - last.x) ** 2 + (ly - last.y) ** 2 + (lz - last.z) ** 2 > .25) {last = {x: lx, y: ly, z: lz, k, see}; rebuild(lx, ly, lz, k, see);}
    for (const s of slots) s.n = s.nStand;
    const T = {...FOLK_TIER, ...opt.tier}; let nearN = st.nearStand || 0; st.walking = 0; const dn = [0, 0, 0];
    for (const o of dyn) {
      if (o.hidden) {move(o, dt); o.tier = -1; continue;}
      const d = Math.hypot(o.x - lx, o.y + 1 - ly, o.z - lz), m = o.tier >= 0 ? 1 : 0; let t = -1;
      if (o.k === k) t = d < T.near + m && nearN < T.nearMax + 2 ? 0 : d < T.mid + m ? 1 : d < T.far + m ? 2 : -1;
      else if (see && Math.abs(o.k - k) === 1 && d < T.other + m) t = 2;
      o.tier = t; if (t < 0) continue;   // 不在画的人不更新
      if (t === 0) nearN++; dn[t]++;
      move(o, dt); if (o.amount > .01) st.walking++;
      m4.compose(P.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry), S.set(o.sx, o.sy, o.sx));
      const s = slotOf.get(o.v * 3 + t), walking = o.amount > .01;
      put(s, o, m4, walking ? o.amount : t === 0 ? .02 : 0, walking ? o.style : 0);
      const sp = s.sph; if (s.n === s.nStand + 1) {if (s.bs) sp.copy(s.bs); else sp.set(P, 1.2);} const r = P.distanceTo(sp.center) + 1.2; if (r > sp.radius) sp.radius = r;}
    for (const Q of queues) tickQueue(Q, dt);
    st.tris = 0;
    for (const s of slots) {const im = s.im, moved = s.n > s.nStand; im.count = s.n; im.visible = s.n > 0;
      if (moved || rebuilt) {im.instanceMatrix.needsUpdate = true; s.g.attributes.aPhase.needsUpdate = true; s.g.attributes.aGait.needsUpdate = true;}
      if (moved) im.boundingSphere = s.sph; else if (s.bs) im.boundingSphere = s.bs;
      if (s.n) st.tris += s.n * tri(s.g);}
    rebuilt = false; st.tris = Math.round(st.tris); st.dn = dn.join('+');
    st.ms = st.ms * .9 + (performance.now() - t0) * .1;}
  // 走动出错时（mall_core 帧钩子里 catch 到）：所有走的、排队的人原地站住，变回普通站人，商场照常能逛
  function freeze() {for (const o of dyn) {o.hidden = false; o.wp = null; o.onArrive = o.onShow = null; o.path = o.queue = null; o.amount = 0; o.mtx = m4.compose(P.set(o.x, o.y, o.z), q.setFromAxisAngle(Y, o.ry || 0), S.set(o.sx, o.sy, o.sx)).clone();}
    dyn.length = 0; queues.length = 0; last = null; st.frozen = true;}
  // 分层搭进来的店里的人（mall_core lvBuild）：加进现成的批次（容量建时留好），拆层时整批拿掉
  const used1 = new Set(used), keyOf = new Set();
  function add(list, qs = []) {const objs = list.map(o => {let v = (o.v ?? 0) % NV; if (!ok[v] || !used1.has(v)) v = used[(o.v ?? 0) % used.length]; const r = person({...o, v}, nIdx++); r.v = v;
      r.mtx = m4.compose(P.set(r.x, r.y, r.z), q.setFromAxisAngle(Y, r.ry || 0), S.set(r.sx, r.sy, r.sx)).clone(); return r;});
    all.push(...objs); const d = objs.filter(o => o.path || o.queue); dyn.push(...d); for (const o of d) if (o.path) initWalk(o);
    const Qs = st.frozen ? [] : qs.map(Q => mkQ(Q, d)); if (st.frozen) for (const o of d) {o.path = o.queue = null;} queues.push(...Qs); last = null; return {objs, Qs};}
  const prune = (a, set) => {let j = 0; for (let i = 0; i < a.length; i++) if (!set.has(a[i])) a[j++] = a[i]; a.length = j;};
  function remove(h) {if (!h) return; const set = new Set(h.objs); prune(all, set); prune(dyn, set); prune(queues, new Set(h.Qs)); last = null;}
  return {ims, update, freeze, add, remove, stats: st, count: all.length, all, dyn, queues, time, dispose() {for (const g of own) g.dispose(); mat.dispose();}};
}
