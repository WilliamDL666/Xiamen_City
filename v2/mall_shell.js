// ---------- 商场外壳和室内的接口（地编 12-24）：敞开的大门、透明玻璃侧门、街上看得到真室内、远处换回贴图。中华城、磐基共用 ----------
// makeShell(ctx, o)：
//   o.M 室内（mall_core.js 的 mountMall 返回的）；o.lod 外壳；o.C0、o.face、o.Y0 室内本地坐标怎么放到世界里；o.bbox 室内外框
//   o.doors [{P: [[x, z], …], nx, nz, wide}]：每个门一串点（本地坐标）。wide = 大门，整个敞开；deep = 门里看得见楼上的回廊；far = 门里多少米内画人（默认 28，deep 的 14）；不是 wide 的两点之间一扇透明玻璃，正中两扇是自动门
//   o.wins [{x, z, nx, nz, w, lk}]：沿街敞开的店（本地坐标，lk = 铺位号，如 L1:F5）
//   o.keep 不化开的远处贴图（正则：室内那边的店还没敞开时用）
//   o.mock 外壳里「看个样子」的内院；o.frame 门框颜色；o.inside(x, z) 是不是在外墙里面；o.top 屋面高；o.roof = false 外壳屋面是实的，从上面看不见室内；o.open(c) 镜头在这儿时室内要照原样全画（磐基下沉花园那一侧）
//   o.first(R, furn) 室内栅格刚建好时标挡人的东西；o.built(B) 室内刚搭好时补自己的东西
// 外壳里名字 zf_* / pf_* / bf_* 的材质 = 盖在洞口上的「远处贴图」：离镜头 FAR0 米内全透明，FAR1 米外全是贴图，中间逐渐变（按每个点自己的距离算，所以不会整块跳）；室内没搭好时一直是贴图
// 返回 {doors, group, mode}；mode：−1 室内没搭好、0 街上看不见任何洞口、1 街上看得见洞口（只画首层和沿街店）、2 全交给 mall_core、3 从上往下看
export const FAR0 = 34, FAR1 = 42;
export const DOOR_H = 3.68, DOOR_TOP = 4.6, OUT = .24;   // 门扇高、上亮子顶、门扇在店面线外多少
export function makeShell(ctx, o) {
  const T = ctx.THREE, {M, C0, Y0, lod, wins = [], mock = [], top, bbox, warmN = 60000, frame = '#2f6b58'} = o, cf = Math.cos(o.face), sf = Math.sin(o.face), GL = M.D.ground || 0;     // GL = 街面那层的编号（有 B1 的是 1，宝龙没有 B1 是 0）
  const G = new T.Group(); G.name = o.id + ':doors'; G.position.set(C0[0], Y0, C0[1]); G.rotation.y = o.face; G.visible = false; ctx.scene.add(G);
  // 一扇玻璃门：细框 + 下面一道踢脚 + 中间金色横拉手，玻璃是真透明的
  const frM = new T.MeshStandardMaterial({color: frame, roughness: .5, metalness: .15}), hdM = new T.MeshStandardMaterial({color: '#e2a84c', roughness: .35, metalness: .5, emissive: '#5a3c10'}), glM = new T.MeshStandardMaterial({color: '#e4f2ee', roughness: .05, metalness: .1, transparent: true, opacity: .13, depthWrite: false, side: T.DoubleSide});
  const boxes = (L, m) => {const q = new T.BoxGeometry(1, 1, 1), n = q.attributes.position.count, P = new Float32Array(n * 3 * L.length), N = new Float32Array(n * 3 * L.length), I = []; L.forEach(([x, y, z, a, b, c], k) => {for (let i = 0; i < n; i++) {const v = (k * n + i) * 3, u = i * 3, p = q.attributes.position.array; P[v] = x + p[u] * a; P[v + 1] = y + p[u + 1] * b; P[v + 2] = z + p[u + 2] * c; N.set(q.attributes.normal.array.subarray(u, u + 3), v);} for (const i of q.index.array) I.push(i + k * n);});
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(I); q.dispose(); return new T.Mesh(g, m);};
  const leaf = (w, h, y0, bar) => {const L = new T.Group(), f = .055; L.add(boxes([[-w / 2 + f / 2, y0 + h / 2, 0, f, h, .05], [w / 2 - f / 2, y0 + h / 2, 0, f, h, .05], [0, y0 + h - f / 2, 0, w, f, .05], [0, y0 + (bar ? .09 : f / 2), 0, w, bar ? .18 : f, .05]], frM));
    if (bar) L.add(boxes([[0, y0 + 1.05, .05, w * .62, .035, .035], [0, y0 + 1.05, -.05, w * .62, .035, .035]], hdM)); const g = new T.Mesh(new T.PlaneGeometry(w - f * 2, h - f * 2), glM); g.position.y = y0 + h / 2; g.renderOrder = 2; L.add(g); return L;};
  const D = [];
  for (const {P, nx, nz, wide, deep, far} of o.doors) {const n = P.length - 1, h = n / 2, m0 = P[h], lw = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]);
    const E = {x: m0[0], z: m0[1], nx, nz, lw, w: lw * n, open: wide ? 1 : 0, wide, deep, far, slide: [], fixed: []}; D.push(E);
    for (let i = 0; i < n; i++) {const [a, b] = [P[i], P[i + 1]], tx = (b[0] - a[0]) / lw, tz = (b[1] - a[1]) / lw, sg = -tz * nx + tx * nz > 0 ? 1 : -1, ax = -tz * sg, az = tx * sg, ry = Math.atan2(ax, az), mid = i === h - 1 || i === h, d = OUT + (mid ? -.07 : 0), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
      const t = leaf(lw, DOOR_TOP - DOOR_H, DOOR_H, false); t.position.set(cx + ax * OUT, 0, cz + az * OUT); t.rotation.y = ry; G.add(t); if (wide) continue;
      const m = leaf(lw - .02, DOOR_H, 0, true); m.position.set(cx + ax * d, 0, cz + az * d); m.rotation.y = ry; G.add(m);
      if (mid) E.slide.push({m, s: i === h - 1 ? -1 : 1, tx, tz, x: m.position.x, z: m.position.z}); else E.fixed.push([[a[0] + ax * d, a[1] + az * d], [b[0] + ax * d, b[1] + az * d]]);}}
  // 远处贴图：按每个点离镜头多远变透明；uIn = 室内搭好没有（0 → 1 渐变，没搭好时不透明）
  const uIn = {value: 0}, fades = [];
  lod?.traverse(q => {if (!q.isMesh) return; for (const m of [].concat(q.material)) {if (!(o.fade || /^[zpb]f_/).test(m.name || '') || o.keep?.test(m.name)) continue; q.renderOrder = 4; q.castShadow = false; if (!fades.includes(q)) fades.push(q); if (m.userData.fade) continue; m.userData.fade = 1; m.transparent = true; const ob = m.onBeforeCompile, ok = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {ob?.call(m, sh, r); sh.uniforms.uIn = uIn; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFd;').replace('#include <project_vertex>', '#include <project_vertex>\nvFd = length(mvPosition.xyz);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uIn; varying float vFd;').replace('#include <map_fragment>', `#include <map_fragment>\n{float fa = mix(1., smoothstep(${FAR0.toFixed(1)}, ${FAR1.toFixed(1)}, vFd), uIn); if (fa < .004) discard; diffuseColor.a *= fa;}`);};
    m.customProgramCacheKey = () => (ok ? ok.call(m) : '') + '|shellfade'; m.needsUpdate = true;}});
  const local = p => [(p.x - C0[0]) * cf - (p.z - C0[1]) * sf, (p.x - C0[0]) * sf + (p.z - C0[1]) * cf, p.y - Y0];
  const slide = d => {const [lx, lz, y] = local(ctx.__P || ctx.camera.position), near = Math.abs(y) < 3;
    for (const E of D) {if (E.wide) continue; const want = near && Math.hypot(lx - E.x, lz - E.z) < 4.5 ? 1 : 0; if (E.open === want) continue; const s = Math.min(.1, d || .016) / .7; E.open = want ? Math.min(1, E.open + s) : Math.max(0, E.open - s);
      const k = E.open * E.open * (3 - 2 * E.open) * (E.lw - .06); for (const q of E.slide) {q.m.position.x = q.x + q.tx * q.s * k; q.m.position.z = q.z + q.tz * q.s * k;}}};
  // 室内首层栅格里把一块地方标成挡人：(x0, x1, z0, z1) 里 f(x, z) 为真的格子
  const area = (R, x0, x1, z0, z1, f) => {const a = R.lv[GL]; for (let j = Math.floor((z0 - R.z0) / .25); j <= (z1 - R.z0) / .25; j++) for (let i = Math.floor((x0 - R.x0) / .25); i <= (x1 - R.x0) / .25; i++) if (i >= 0 && j >= 0 && i < R.W && j < R.H && f(R.x0 + (i + .5) * .25, R.z0 + (j + .5) * .25)) a[j * R.W + i] |= 2;};
  const seg = (x, z, p, q) => {const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] + t * dx - x, p[1] + t * dz - z);};
  const box = (P, r = .25) => {const xs = P.map(p => p[0]), zs = P.map(p => p[1]); return [Math.min(...xs) - r, Math.max(...xs) + r, Math.min(...zs) - r, Math.max(...zs) + r];};
  const furn = (R, L, r = .25) => {for (const f of L) {if (f[0] === 'round') {const [, x, z, q] = f, k = q + r; area(R, x - k, x + k, z - k, z + k, (u, v) => Math.hypot(u - x, v - z) < k);}
    else {const P = f.slice(1); area(R, ...box(P), (u, v) => {let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > v) !== (P[j][1] > v) && u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c || P.some((p, i) => seg(u, v, p, P[(i + 1) % P.length]) < r);});}}};

  // ---- 站在外面：从门和橱窗看得见的画，看不见的楼层和店铺不画（用户 12-24）----
  //   0 = 街上，镜头前面没有洞口：整套不画；1 = 看得见洞口：画首层、沿街店，别的店 22 米内才画；2 = 人或镜头在里面、门前 1.2 米内：全交给 mall_core 自己裁；3 = 从上往下看：只画各层洞口边一圈
  const HOLES = [...D, ...wins], FR = new T.Frustum(), PM = new T.Matrix4(), SPH = new T.Sphere(); for (const E of HOLES) E.c = new T.Vector3(C0[0] + E.x * cf + E.z * sf, Y0 + 1.8, C0[1] - E.x * sf + E.z * cf);
  const seen = (E, c) => {if (c[2] > 30 || (c[0] - E.x) * E.nx + (c[1] - E.z) * E.nz < -.5 || E.c.distanceTo(ctx.camera.position) > FAR1 + E.w / 2) return false; SPH.center.copy(E.c); SPH.radius = E.w / 2 + 1.5; return FR.intersectsSphere(SPH);};
  const near = c => c[0] > bbox.x0 - 18 && c[0] < bbox.x1 + 18 && c[1] > bbox.z0 - 18 && c[1] < bbox.z1 + 18;
  const seeMode = () => {const c = local(ctx.camera.position), P = local(ctx.__P || ctx.camera.position), in18 = near(c); if (o.open?.(c) || o.open?.(P)) return 2;
    if (in18 && (o.inside(c[0], c[1]) || o.inside(P[0], P[1])) && Math.min(c[2], P[2]) < top - 1) return 2;
    if (in18 && c[2] < 5 && HOLES.some(E => Math.hypot(c[0] - E.x, c[1] - E.z) < E.w / 2 + 1.2 && (c[0] - E.x) * E.nx + (c[1] - E.z) * E.nz < 1.2)) return 2;
    if (in18 && c[2] > top - 1) return o.roof === false ? 0 : 3;
    const cam = ctx.camera; cam.updateMatrixWorld(); PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(PM);
    let v = 0; for (const E of HOLES) {E.see = seen(E, c); if (E.see) v = 1;} return v;};
  // 预热：人还在街上、没有洞口在镜头里时，一帧送一两个网格进显卡（藏在墙后面画一次），走进门那一下就不用一起送
  let warm = null, warmed = null, keep = [];
  const restore = () => {for (const [q, v, f] of keep) {q.visible = v; q.frustumCulled = f;} keep = [];};
  const warmStep = B => {if (warmed !== B) {warmed = B; warm = []; B.root.traverse(q => {if (q.isMesh) warm.push(q);});}
    restore(); if (!warm.length) return false;
    for (const q of B.root.children) {keep.push([q, q.visible, q.frustumCulled]); q.visible = false;}
    let n = 0; while (warm.length && n < warmN) {const m = warm.pop(); if (!m.parent || !m.geometry?.attributes.position) continue; n += 15000 + m.geometry.attributes.position.count;
      let q = m; while (q && q !== B.root) {if (!keep.some(k => k[0] === q)) keep.push([q, q.visible, q.frustumCulled]); q.visible = true; q = q.parent;} m.frustumCulled = false;}
    return true;};

  // 人（mall_folk.js 每次重排都读 D.tier）：站在外面看，近处原模型最多 2 个站着的、中档只到 14 米；进去以后一米一米放回原来的，免得一起换模型
  const TIN = {near: 12, nearMax: 8, mid: 28, far: 45, ...M.D.tier}, TOUT = {near: 9, nearMax: 2, mid: 14, far: 45}, tier = M.D.tier = {...M.D.tier, ...TOUT}; let tT = 0;
  const people = (d, inn) => {if (!inn) {let q = 45; for (const E of D) if (E.see) q = Math.min(q, E.c.distanceTo(ctx.camera.position) + (E.far ?? (E.deep ? 14 : 28))); TOUT.far = Math.max(28, q);     // 剪影只画到门里 28 米（对着内院的门 14 米），再往里被墙挡着
      for (const k in TOUT) tier[k] = Math.min(TIN[k], TOUT[k]); return;} if ((tT -= d) > 0) return; tT = .25; for (const k in TOUT) if (tier[k] < TIN[k]) tier[k]++;};
  // 传送、打车一下子到门口（一帧挪了 40 米以上）：室内还没搭好时每帧多搭一会儿（M.burst 毫秒，mall_core.js 平时是 4）。走路开车过来有 250 米提前量，用不着
  const lastC = new T.Vector3(1e9, 0, 0); let jumped = false; const nearDoor = () => HOLES.some(E => E.c.distanceTo(ctx.camera.position) < 60);
  // 镜头 24 米内的店和沿街店都搭好了就算能看（更远的店在街上本来就不画），不用等整层
  const nearReady = B => {const L = B.lvd?.[GL]; if (!L) return false; if (L.ready) return true; const td = B.todo?.[GL]; if (!td) return false; const ok = new Set(L.shops.map(e => e.o)), [x, z] = local(ctx.camera.position);
    return td.every(({o: q}) => ok.has(q) || !(winOf.has(q.lk) || Math.hypot((q.c || [1e9])[0] - x, (q.c || [0, 1e9])[1] - z) < 24));};

  let done = null, made = null, was = -1, wasIn = null; const API = {M, doors: D, wins, group: G, mode: -1, furn, fades, uIn, get left() {return warm?.length ?? -1;}}, winOf = new Map(wins.map(w => [w.lk, w]));
  (ctx.onFrame = ctx.onFrame || []).push(d => {const rt = (M.partial || M.built)?.root; if (rt) rt.userData.noFarCull = true;     // 室内自己管显隐，不进远景裁剪：它第一次给整座室内算外框要卡 75～225 毫秒（12-24 实测，进门那一下最长的一帧）
    const B = M.built, ok = M.state === 'built' && !!B;
    if (ok && M.L.raster && done !== M.L.raster) {const R = done = M.L.raster; for (const E of D) for (const [p, q] of E.fixed) area(R, ...box([p, q]), (u, v) => seg(u, v, p, q) < .2); o.first?.(R, furn);}
    if (ok && made !== B) {made = B; o.built?.(B);}
    const c0 = ctx.camera.position; if (c0.distanceTo(lastC) > 40) jumped = true; lastC.copy(c0); const full = ok && (!B.lvBuild || uIn.value >= 1 || nearReady(B)); if (full) jumped = false; M.burst = jumped && nearDoor() ? 24 : 0;
     uIn.value = full ? Math.min(1, uIn.value + Math.min(.1, d || .016) / .8) : ok ? uIn.value : 0;   // 附近的店都搭好了，贴图才化开
    if (keep.length) restore();
    const mode = API.mode = ok ? seeMode() : -1; G.visible = ok;
    if (ok) {const lift = v => {for (const Lf of B.lifts) Lf.root.visible = v;}, levels = f => {for (const L of [B.lvMesh, B.far]) for (const m of L) m.visible = f(m.userData);};
      if (mode === 0) {B.root.visible = warmStep(B); lift(false);}
      else if (mode === 1) {B.root.visible = true; lift(false); const up = D.some(E => E.deep && E.see); levels(u => u.lv === GL || (up && !!u.ring && u.lv === GL + 1));     // 二层洞口边只有对着内院的门才看得见
        const [x, z] = local(ctx.camera.position), gate = D.some(E => E.see);   // 沿街店：自己的橱窗在镜头里就画；里面的店：有门在镜头里、22 米内
        for (const s of B.shops) {const w = s.o && winOf.get(s.o.lk); s.me.visible = w ? w.see : gate && Math.abs(s.y) < 1 && Math.hypot(x - s.x, z - s.z) < 22;
          if (s.me.visible && s.o?.farMe) s.o.farMe.visible = false;}}      // 真店面画着的时候，远看用的那幅画收起来（levels 刚把它一起打开了）
      else {B.root.visible = true; if (mode === 2) {if (was !== 2) {lift(true); levels(u => u.lv === GL || !!u.ring);}} else {lift(false); levels(u => !!(u.ring || u.gdn));}}}
    was = mode; const real = ok && mode > 0; if (real !== wasIn) {wasIn = real; for (const q of mock) q.visible = !real;}   // 室内没画时，外壳里那套看个样子的内院放回来
    people(d || .016, mode === 2);
    if (ok) slide(d);});
  return API;
}
