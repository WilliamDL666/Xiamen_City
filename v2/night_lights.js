// ---------- 夜景轮廓灯带（生图建模 风景第 4 步第二轮，2026-12-01）----------
// 数据：data/night_outline.json（tools/v2/night_outline.py：城市块里 ≥ 50 米的高楼（≥ 70 米的再加楼角竖线）、world.json 里离地 > 8 米的高架 / 桥面 87 段）
//   · 高楼：楼顶一圈 2.4 米高的灯带（远处也看得见） + 楼角竖向灯带（暖金 / 暖白 / 青蓝，按楼随机）
//   · 高架、演武大桥：桥面两侧护栏高度各一条蓝白灯带
// 颜色亮度大于 1，夜里的泛光（main.js nightFX）会把它们吹出光晕；全部合成一个网格（一次绘制），只在夜里显示
export async function makeNightLights(ctx) {
  const {THREE, scene} = ctx;
  const D = await fetch('data/night_outline.json?v=1012').then(r => r.json()).catch(() => null);
  if (!D) return null;
  const P = [], C = [];
  const PAL = [[2.6, 1.95, .95], [2.6, 2.4, 2.0], [1.0, 2.1, 2.7]];   // 暖金、暖白、青蓝（大于 1：泛光吹得起来）
  const quad = (a, b, c, d, col) => {for (const q of [a, b, c, a, c, d]) {P.push(q[0], q[1], q[2]); C.push(col[0], col[1], col[2]);}};
  // 高楼（IDX：每栋楼在顶点数组里的起止和楼顶高度，换成居民楼模型的楼按模型实际高度抬灯带用）
  const IDX = new Map();
  // 数据里的楼高和建筑替换、远近切换不同步。普通楼改用墙面着色器自带的檐线，
  // 只有对照模式读取独立的楼顶框线。桥、道路和地标自身灯光不受影响。
  const legacyFrames = new URLSearchParams(location.search).has('oldrooflights');
  if (legacyFrames) for (const [flat, g, h] of D.b) {
    const v0 = P.length / 3;
    const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
    let area = 0; for (let i = 0; i < pts.length; i++) {const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length]; area += x1 * z2 - x2 * z1;}
    const sg = area > 0 ? -1 : 1,   /* 朝外法线方向（原来写反了，灯带缩进墙里被挡住） */ top = g + h, hash = Math.abs(Math.sin(flat[0] * 12.9898 + flat[1] * 78.233) * 43758.5453) % 1, col = PAL[Math.floor(hash * 3)];
    const out = (i, d) => {const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length], L = Math.hypot(x2 - x1, z2 - z1) || 1; return [(z2 - z1) / L * d * -sg, (x2 - x1) / L * d * sg];};   // 边的朝外法线 × d
    for (let i = 0; i < pts.length; i++) {const [x1, z1] = pts[i], [x2, z2] = pts[(i + 1) % pts.length], [ox, oz] = out(i, .12);   // 楼顶一圈
      quad([x1 + ox, top - 2.4, z1 + oz], [x2 + ox, top - 2.4, z2 + oz], [x2 + ox, top + .05, z2 + oz], [x1 + ox, top + .05, z1 + oz], col);}
    if (h >= 70 && pts.length <= 8) for (let i = 0; i < pts.length; i++) {const [x, z] = pts[i], [ax, az] = out(i, 1), [bx, bz] = out((i - 1 + pts.length) % pts.length, 1);   // 楼角竖线（沿两条边的平均朝外方向）
      let nx = ax + bx, nz = az + bz; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const tx = -nz * .25, tz = nx * .25, px = x + nx * .12, pz = z + nz * .12;
      quad([px - tx, g + 3, pz - tz], [px + tx, g + 3, pz + tz], [px + tx, top, pz + tz], [px - tx, top, pz - tz], col.map(v => v * .8));}
    IDX.set(flat[0].toFixed(1) + ',' + flat[1].toFixed(1), {s: v0, e: P.length / 3, top});
  }
  // 高架、桥面：两侧护栏高度一条灯带
  const BC = [.85, 1.5, 2.1];
  const DP = [], DT = 9; let deckDots = null;
  // 地编 12-18：车行高架、BRT 的灯改由 deck_lights.js 沿真实护栏画；这里只把人行桥的线交过去（位置照旧，细灯）。?olddecklight 回到旧的
  const DL = ctx.deckLight, footD = new Set(DL ? ctx.W.decks.filter(d => d.k === 'foot').map(d => d.p[0].slice(0, 2).map(v => v.toFixed(1)) + '|' + d.p.length) : []), footL = [];
  for (const [flat, w] of D.d) {
    const foot = footD.has([flat[0].toFixed(1), flat[1].toFixed(1)] + '|' + flat.length / 3); if (DL && !foot) continue;
    let acc = 0; const pts = []; for (let i = 0; i < flat.length; i += 3) pts.push([flat[i], flat[i + 1], ctx.deckYAt ? ctx.deckYAt(flat[i], flat[i + 1], flat[i + 2]) : flat[i + 2]]);   // 地编 v=540：桥面高度在 landmarks.js 里重新求过（顺地形、封顶、过路拱起），按它对回来，灯带不悬空、不埋进桥面
    if (DL) {for (const s of [-1, 1]) footL.push(pts.map(([x, z, y], i) => {const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = (w / 2 + .15) * s; return [x - (b[1] - a[1]) / L * o, y + 1, z + (b[0] - a[0]) / L * o];})); continue;}
    for (let i = 0; i < pts.length - 1; i++) {const [x1, z1, y1] = pts[i], [x2, z2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, z2 - z1) || 1, nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
      for (const s of [-1, 1]) {const o = (w / 2 + .15) * s; quad([x1 + nx * o, y1 + .6, z1 + nz * o], [x2 + nx * o, y2 + .6, z2 + nz * o], [x2 + nx * o, y2 + 1.15, z2 + nz * o], [x1 + nx * o, y1 + 1.15, z1 + nz * o], BC);   // 2026-12-03：0.25 → 0.55 米高
        for (let t = (DT - acc % DT) % DT; t < L; t += DT) {const k = t / L; DP.push(x1 + (x2 - x1) * k + nx * o, y1 + (y2 - y1) * k + 1.0, z1 + (z2 - z1) * k + nz * o);}}
      acc += L;}
  }
  if (footL.length) DL.foot(footL);
  // 桥面灯点（2026-12-03）：上面那条灯带只有半米高，几百米外不到一个像素，厦门大桥（BRT 高架过海那段）、演武大桥远看是黑的；
  //   沿两侧每 9 米一个固定像素大小的亮点（远近都是几个像素），叠加混合，一次绘制
  if (DP.length) {const c = document.createElement('canvas'); c.width = c.height = 32; const g2 = c.getContext('2d'), gr = g2.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(235,248,255,1)'); gr.addColorStop(.35, 'rgba(160,215,255,.7)'); gr.addColorStop(1, 'rgba(120,190,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(DP, 3)); pg.computeBoundingSphere();
    const pm = new THREE.PointsMaterial({map: tex, size: 5, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.3, 1.5, 1.7), fog: true}); pm.userData.noToy = true;
    deckDots = new THREE.Points(pg, pm); deckDots.frustumCulled = false; deckDots.userData.noFarCull = true; deckDots.visible = false; scene.add(deckDots);}
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide, fog: true, toneMapped: true}); mat.userData.toy = true; mat.userData.noToy = true;
  const mesh = new THREE.Mesh(geo, mat); mesh.visible = false; mesh.frustumCulled = false; mesh.userData.noFarCull = true; scene.add(mesh);
  // 地标高楼（xmmarks / landmarks 的模型，不在城市楼块数据里，比如鹭江道的建行、富邦）：等模型加载完，按模型自己朝向的包围盒补楼顶一圈 + 楼角竖线
  const extra = new THREE.Mesh(new THREE.BufferGeometry(), mat); extra.visible = false; extra.frustumCulled = false; extra.userData.noFarCull = true; scene.add(extra);
  const TW = ctx.W && ctx.W.towers;   // 双子塔有自己的灯光秀，跳过
  // 2026-12-03 修：原来按整个包围盒的最高点画一圈，尖塔（建行）、楼顶构架把盒子撑高，双塔（财富中心）一个盒子框两栋 → 灯带框悬在半空。
  //   现在读模型自己的顶点（转到模型朝向）：按 1 米分层，取「这一层的横向范围还有全楼八成以上」的最高一层当屋顶；
  //   屋顶那层的顶点沿 x、z 找 6 米以上的空档拆开（双塔各一圈），每块各画一圈 + 楼角竖线
  const addLandmarks = () => {
    const MB = new THREE.Box3(), v3 = new THREE.Vector3(), M4 = new THREE.Matrix4();
    const solid = q => {if (!q.isMesh || !q.geometry || q.userData.farProxy) return false; const m = [].concat(q.material)[0]; return !!m && !m.transparent && m.blending === THREE.NormalBlending;};   // 半透明 / 光柱 / 远景合并件不算
    const showing = o => {for (let p = o; p; p = p.parent) if (!p.visible && !p.userData.__det) return false; return true;};   // 被藏掉的不算（xmmarks 远景切换藏的细节件 __det 照算）
    const boxOf = (o, B) => {B.makeEmpty(); o.updateMatrixWorld(true); o.traverse(q => {if (!solid(q) || !showing(q)) return;
      if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); MB.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); if (Math.max(MB.max.x - MB.min.x, MB.max.z - MB.min.z) < 4) return;   // 天线、细杆不算
      B.union(MB);}); return B;};
    // 模型局部（转正、原点挪到 o.position）的顶点 → 屋顶高度和屋顶各块的矩形 [x0, x1, z0, z1]
    const roofs = o => {
      const inv = M4.makeRotationY(-o.rotation.y), V = [], MS = [];   // MS：每个网格转到模型局部的顶点 + 索引（下面找屋顶边线用）
      o.updateMatrixWorld(true);
      o.traverse(q => {if (!solid(q) || !showing(q)) return; const pa = q.geometry.attributes.position; if (!pa || pa.count > 300000) return; const L = new Float32Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) {v3.fromBufferAttribute(pa, i).applyMatrix4(q.matrixWorld); v3.x -= o.position.x; v3.z -= o.position.z; v3.applyMatrix4(inv); L[i * 3] = v3.x; L[i * 3 + 1] = v3.y; L[i * 3 + 2] = v3.z; V.push(v3.x, v3.y, v3.z);}
        MS.push({L, ix: q.geometry.index ? q.geometry.index.array : null, n: q.geometry.index ? q.geometry.index.count : pa.count});});
      if (V.length < 12) return null;
      let y0 = 1e9, y1 = -1e9; for (let i = 1; i < V.length; i += 3) {y0 = Math.min(y0, V[i]); y1 = Math.max(y1, V[i]);}
      const nb = Math.ceil(y1 - y0) + 1, X0 = new Float32Array(nb).fill(1e9), X1 = new Float32Array(nb).fill(-1e9), Z0 = new Float32Array(nb).fill(1e9), Z1 = new Float32Array(nb).fill(-1e9);
      for (let i = 0; i < V.length; i += 3) {const b = Math.floor(V[i + 1] - y0); X0[b] = Math.min(X0[b], V[i]); X1[b] = Math.max(X1[b], V[i]); Z0[b] = Math.min(Z0[b], V[i + 2]); Z1[b] = Math.max(Z1[b], V[i + 2]);}
      // 塔身宽度：楼高 35%～85% 那段各层横向范围的中位数（避开裙楼比塔身宽、尖塔比塔身窄）；没有顶点的层跳过
      const EX = [], EZ = []; for (let b = Math.floor(nb * .35); b < Math.ceil(nb * .85); b++) if (X1[b] > X0[b]) {EX.push(X1[b] - X0[b]); EZ.push(Z1[b] - Z0[b]);}
      if (!EX.length) return null; EX.sort((a, b) => a - b); EZ.sort((a, b) => a - b); const fx = EX[EX.length >> 1], fz = EZ[EZ.length >> 1];
      let tb = -1; for (let b = nb - 1; b >= 0; b--) if (X1[b] - X0[b] >= fx * .8 && Z1[b] - Z0[b] >= fz * .8) {tb = b; break;}
      if (tb < 0) return null;
      const top = y0 + tb + 1, ylo = y0 + tb - 1.5, R = [];   // 屋顶那一层（往下多看 1.5 米）：两头都在这一层的三角形边，每 2 米取一个点（顶点太稀，直接拿顶点会把一栋楼拆碎）
      const inB = y => y >= ylo && y <= top;
      for (const {L, ix, n} of MS) for (let t = 0; t + 2 < n; t += 3) for (let e = 0; e < 3; e++) {
        const a = ix ? ix[t + e] : t + e, b = ix ? ix[t + (e + 1) % 3] : t + (e + 1) % 3; if (!inB(L[a * 3 + 1]) || !inB(L[b * 3 + 1])) continue;
        const ax = L[a * 3], az = L[a * 3 + 2], bx = L[b * 3], bz = L[b * 3 + 2], k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
        for (let j = 0; j <= k; j++) R.push([ax + (bx - ax) * j / k, az + (bz - az) * j / k]);}
      const split = (P, k) => {P.sort((a, b) => a[k] - b[k]); const out = []; let s = 0; for (let i = 1; i <= P.length; i++) if (i === P.length || P[i][k] - P[i - 1][k] > 6) {out.push(P.slice(s, i)); s = i;} return out;};
      const hull = P => {P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];   // 凸包（单调链）
        for (const q of P) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q);}
        for (let i = P.length - 1; i >= 0; i--) {const q = P[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q);}
        lo.pop(); up.pop(); return lo.concat(up);};
      const polys = []; for (const a of split(R, 0)) for (const b of split(a, 1)) {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of b) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);} if (x1 - x0 >= 8 && z1 - z0 >= 8) polys.push(hull(b));}
      if (!polys.length && R.length > 8) {const H = hull(R); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of H) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);} if (x1 - x0 >= 6 && z1 - z0 >= 6) polys.push(H);}   // 生图建模 12-03（总策划：海岸大厦夜里没灯带）：拆块后每块都不够 8 米（弧面板楼的屋顶边很碎）→ 整层点取一个凸包，贴着屋顶画一圈
      return {top: Math.min(top, y1), bot: y0, polys};
    };
    const Pe = [], Ce = [], B = new THREE.Box3(), q4 = (a, b, c, d, col) => {for (const v of [a, b, c, a, c, d]) {Pe.push(v[0], v[1], v[2]); Ce.push(col[0], col[1], col[2]);}};
    const report = [];
    for (const o of scene.children) {
      if (o === mesh || o === extra || o.isInstancedMesh || o.isLight || !o.children || !o.visible || o.userData.noNightOutline) continue;   // noNightOutline：摩天轮这种不是楼的高东西不画楼顶灯带
      boxOf(o, B); if (B.isEmpty()) continue; const h = B.max.y - B.min.y, fx = B.max.x - B.min.x, fz = B.max.z - B.min.z;
      if (h < 60 || h > 400 || Math.max(fx, fz) > 110 || Math.max(fx, fz) < 8) continue;
      const cx = (B.min.x + B.max.x) / 2, cz = (B.min.z + B.max.z) / 2; if (TW && Math.hypot(cx - TW.x, cz - TW.z) < 160) continue;
      const r = roofs(o); if (!r || r.top - r.bot < 50) continue;
      const ry = o.rotation.y, c = Math.cos(ry), s = Math.sin(ry), W2 = (x, z) => [o.position.x + x * c + z * s, o.position.z - x * s + z * c];
      const col = PAL[Math.floor((Math.abs(Math.sin(cx * 3.1 + cz)) * 3)) % 3], top = r.top, bot = r.bot + 3;
      report.push([Math.round(cx), Math.round(cz), Math.round(top), Math.round(B.max.y), r.polys.length]);
      for (const H of r.polys) {
        let mx = 0, mz = 0; for (const [x, z] of H) {mx += x; mz += z;} mx /= H.length; mz /= H.length;
        const cn = H.map(([x, z]) => {const L = Math.hypot(x - mx, z - mz) || 1; return W2(x + (x - mx) / L * .15, z + (z - mz) / L * .15);}), n = cn.length;   // 往外让 0.15 米，不埋进墙
        for (let i = 0; i < n; i++) {const [x1_, z1_] = cn[i], [x2_, z2_] = cn[(i + 1) % n]; q4([x1_, top - 2.4, z1_], [x2_, top - 2.4, z2_], [x2_, top + .05, z2_], [x1_, top + .05, z1_], col);}
        for (let i = 0; i < n; i++) {   // 楼角竖线：只在拐得明显（> 35°）的角上画（圆楼、椭圆楼不画一圈密密的竖线）
          const p0 = H[(i - 1 + n) % n], p1 = H[i], p2 = H[(i + 1) % n], a1 = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), a2 = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]); let d = Math.abs(a2 - a1); if (d > Math.PI) d = 2 * Math.PI - d; if (d < .61) continue;
          const [x, z] = cn[i], [wx, wz] = W2(mx, mz), dx = x - wx, dz = z - wz, L = Math.hypot(dx, dz) || 1, tx = -dz / L * .3, tz = dx / L * .3;
          q4([x - tx, bot, z - tz], [x + tx, bot, z + tz], [x + tx, top, z + tz], [x - tx, top, z - tz], col.map(v => v * .8));}
      }
    }
    ctx.nightLights.lmReport = report;   // [x, z, 灯带高度, 包围盒最高点, 几圈]：调试用
    if (!Pe.length) return 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pe, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Ce, 3)); g.computeBoundingSphere();
    extra.geometry.dispose(); extra.geometry = g; return Pe.length / 72;};
  // ---- 颂恩楼（厦大嘉庚楼群主楼，Tripo 模型）：中式屋檐 + 屋脊暖白勾边（生图建模 12-03，总策划：嘉庚楼群夜里是暖色泛光，不要彩色；两翼也要有）----
  //   上面的通用灯带把宽过 110 米的楼都跳过了（颂恩楼连两翼 148 米），这里单独做：模型顶点按 1 米一格做「俯视最高点」高度图，
  //   檐口 = 这一格比旁边一格高出 2.5 米以上（或者旁边是空地）的那条边；屋脊 = 沿某个方向两边都低下去、连成 4 格以上的格子。再给模型本身加一点暖黄泛光
  const SG = {mesh: null, mats: [], done: false};
  const songenLights = () => {
    if (SG.done) return; const e = (ctx.tripoLm || []).find(x => x.id === 'songen'); if (!e || !e.lod) return; SG.done = true;
    const L = e.lod, hi = L.levels[0].object; L.updateMatrixWorld(true);
    const ry = L.rotation.y, c = Math.cos(ry), sn = Math.sin(ry), ox = L.position.x, oz = L.position.z;
    const loc = (x, z) => {const dx = x - ox, dz = z - oz; return [dx * c - dz * sn, dx * sn + dz * c];}, W2 = (u, w) => [ox + u * c + w * sn, oz - u * sn + w * c];
    const S = [], A = new THREE.Vector3(), B = new THREE.Vector3(), C3 = new THREE.Vector3(); let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9, gy = 1e9;
    const WT = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [.5, .5, 0], [0, .5, .5], [.5, 0, .5], [1 / 3, 1 / 3, 1 / 3]];
    hi.traverse(q => {if (!q.isMesh) return; const pa = q.geometry.attributes.position, ix = q.geometry.index, n = ix ? ix.count : pa.count, M = q.matrixWorld;
      const g = (i, o) => o.fromBufferAttribute(pa, ix ? ix.array[i] : i).applyMatrix4(M);
      for (let t = 0; t + 2 < n; t += 3) {g(t, A); g(t + 1, B); g(t + 2, C3);
        for (const [a, b, d] of WT) {const x = A.x * a + B.x * b + C3.x * d, y = A.y * a + B.y * b + C3.y * d, z = A.z * a + B.z * b + C3.z * d, [u, w] = loc(x, z);
          S.push(u, w, y); u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); gy = Math.min(gy, y);}}});
    if (!S.length) return;
    const NU = Math.ceil(u1 - u0) + 1, NW = Math.ceil(w1 - w0) + 1, H = new Float32Array(NU * NW).fill(-1e9);
    for (let i = 0; i < S.length; i += 3) {const iu = Math.floor(S[i] - u0), iw = Math.floor(S[i + 1] - w0), k = iu * NW + iw; if (S[i + 2] > H[k]) H[k] = S[i + 2];}
    const h = (iu, iw) => iu < 0 || iw < 0 || iu >= NU || iw >= NW ? -1e9 : H[iu * NW + iw], solid = v => v > gy + 3;
    const P = [], col = [1.0, .84, .58], q4 = (a, b, d, e2) => {for (const v of [a, b, d, a, d, e2]) P.push(v[0], v[1], v[2]);};
    const seg = (ua, wa, ub, wb, y, t = .32) => {const [xa, za] = W2(ua, wa), [xb, zb] = W2(ub, wb); q4([xa, y - t, za], [xb, y - t, zb], [xb, y + .05, zb], [xa, y + .05, za]);};
    for (let iu = 0; iu < NU; iu++) for (let iw = 0; iw < NW; iw++) {const y = h(iu, iw); if (!solid(y)) continue; const u = u0 + iu, w = w0 + iw;
      // 檐口：四个方向里，旁边一格是空地或低 3.5 米以上 → 沿这条格子边画一段
      if (!solid(h(iu - 1, iw)) || y - h(iu - 1, iw) > 3.5) seg(u, w, u, w + 1, y);
      if (!solid(h(iu + 1, iw)) || y - h(iu + 1, iw) > 3.5) seg(u + 1, w, u + 1, w + 1, y);
      if (!solid(h(iu, iw - 1)) || y - h(iu, iw - 1) > 3.5) seg(u, w, u + 1, w, y);
      if (!solid(h(iu, iw + 1)) || y - h(iu, iw + 1) > 3.5) seg(u, w + 1, u + 1, w + 1, y);}
    // 屋脊：沿 w 方向两边都低（脊顺着 u 走）/ 沿 u 方向两边都低（脊顺着 w 走），连成 7 格以上才画（去掉 Tripo 表面的小鼓包）
    const ridgeW = (iu, iw) => {const y = h(iu, iw), a = h(iu, iw - 1), b = h(iu, iw + 1); return solid(y) && solid(a) && solid(b) && y - a > .45 && y - b > .45 && y - a < 2.5 && y - b < 2.5;};
    const ridgeU = (iu, iw) => {const y = h(iu, iw), a = h(iu - 1, iw), b = h(iu + 1, iw); return solid(y) && solid(a) && solid(b) && y - a > .45 && y - b > .45 && y - a < 2.5 && y - b < 2.5;};
    for (let iw = 0; iw < NW; iw++) {let run = []; for (let iu = 0; iu <= NU; iu++) {if (iu < NU && ridgeW(iu, iw)) {run.push(iu); continue;} if (run.length >= 7) for (const k of run) seg(u0 + k, w0 + iw + .5, u0 + k + 1, w0 + iw + .5, h(k, iw) + .1, .28); run = [];}}
    for (let iu = 0; iu < NU; iu++) {let run = []; for (let iw = 0; iw <= NW; iw++) {if (iw < NW && ridgeU(iu, iw)) {run.push(iw); continue;} if (run.length >= 7) for (const k of run) seg(u0 + iu + .5, w0 + k, u0 + iu + .5, w0 + k + 1, h(iu, k) + .1, .28); run = [];}}
    if (P.length) {const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeBoundingSphere();
      const m = new THREE.MeshBasicMaterial({color: new THREE.Color(col[0] * 1.25, col[1] * 1.25, col[2] * 1.25), side: THREE.DoubleSide, fog: true}); m.userData.noToy = true;
      SG.mesh = new THREE.Mesh(g, m); SG.mesh.frustumCulled = false; SG.mesh.userData.noFarCull = true; SG.mesh.visible = false; scene.add(SG.mesh); ctx.nightLights.songen = P.length / 18;}
    // 模型本身：夜里一点暖黄泛光（贴图当发光图，乘暖黄）
    for (const lv of L.levels) lv.object.traverse(o => {if (!o.isMesh || !o.material) return; for (const mm of [].concat(o.material)) {if (SG.mats.includes(mm) || !mm.emissive) continue; mm.emissive.set('#ffcf8a'); if (mm.map) mm.emissiveMap = mm.map; mm.emissiveIntensity = 0; mm.needsUpdate = true; SG.mats.push(mm);}});
  };
  (ctx.onTod = ctx.onTod || []).push(t => {const n = t.night || 0; if (n >= .9) songenLights(); if (SG.mesh) SG.mesh.visible = n >= .9; for (const mm of SG.mats) mm.emissiveIntensity = n * .32;});
  let lmDone = false; const t0 = performance.now(); const tryLm = () => {if (!legacyFrames || lmDone || performance.now() - t0 < 20000) return; lmDone = true; ctx.nightLights.landmarks = addLandmarks();};
  // 2026-12-03 起默认打开（悬空的问题已修，见 addLandmarks 上面的说明）；网址加 ?nolmoutline 关掉
  const LM_ON = legacyFrames && !/nolmoutline/.test(location.search); if (LM_ON) setTimeout(tryLm, 25000);
  (ctx.onTod = ctx.onTod || []).push(t => {mesh.visible = extra.visible = (t.night || 0) >= .9; if (deckDots) deckDots.visible = mesh.visible; if (extra.visible && LM_ON) tryLm();});
  if (ctx.getTod) mesh.visible = extra.visible = ctx.getTod() === 'night'; if (deckDots) deckDots.visible = mesh.visible;
  // 被换成居民楼模型（resbld）的楼：模型比数据里的楼高，灯带会被盖住 → 夜里每 4 秒按模型实际高度把这栋楼灯带的顶部顶点抬上去
  let rt = 0; const pos = geo.attributes.position;
  if(legacyFrames)(ctx.onFrame = ctx.onFrame || []).push(dt => {rt -= dt || 0; if (rt > 0 || !mesh.visible) return; rt = 4;
    const city = ctx.city, cam = ctx.camera && ctx.camera.position; if (!city || !city.chunks || !city.RB || !cam) return; const dims = city.RB.dims(); let moved = false;
    for (const c of city.chunks) {if (!c.d || !c.d.b) continue;
      for (const b of c.d.b) {const r = b.__rb; if (!r || !r.m) continue; const e = IDX.get(b.p[0][0].toFixed(1) + ',' + b.p[0][1].toFixed(1)); if (!e) continue;
        const el = r.m.elements, sy = Math.hypot(el[4], el[5], el[6]), H = (dims[r.v] || [])[2]; if (!H) continue; const top = el[13] + H * sy;
        if (Math.abs(top - e.top) < .3) continue; const d = top - e.top;
        for (let i = e.s; i < e.e; i++) {const y = pos.getY(i); if (y > e.top - 2.6) pos.setY(i, y + d);} e.top = top; moved = true;}}
    if (moved) pos.needsUpdate = true;});
  return ctx.nightLights = {mesh, extra, deckDots, tryLm, tris: P.length / 9};
}

// ---------- 路灯光晕（夜景第二轮 ③）：全城路灯（street.ST.lamps，和灯光图同一份）灯头处一团暖光，一个点精灵网格（一次绘制），叠加混合，只在夜里显示 ----------
// 灯头位置照 city.js 的路灯模型：路灯点往路面方向伸 1.95 米、离地 8.5 米
export function addLampHalos(ctx, ST, ground) {
  const {THREE, scene} = ctx, L = (ST && ST.lamps) || []; if (!L.length) return null;
  const pos = new Float32Array(L.length * 3);
  L.forEach(([x, z, r], i) => {const hx = x + Math.sin(r) * 1.95, hz = z + Math.cos(r) * 1.95; pos.set([hx, ground(hx, hz) + 8.45, hz], i * 3);});
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,250,238,1)'); gr.addColorStop(.2, 'rgba(255,240,216,.5)'); gr.addColorStop(.5, 'rgba(255,232,202,.11)'); gr.addColorStop(1, 'rgba(255,228,196,0)');   /* 地编 12-18：原来 7 米一团橙色，总策划要暖白、小一点 */ g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.computeBoundingSphere();
  const mat = new THREE.PointsMaterial({map: tex, size: 3.4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.25, 1.18, 1.06), fog: true}); mat.userData.noToy = true;
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.userData.noFarCull = true; pts.visible = false; scene.add(pts);
  (ctx.onTod = ctx.onTod || []).push(t => {pts.visible = (t.night || 0) >= .9;});
  if (ctx.getTod) pts.visible = ctx.getTod() === 'night';
  return ctx.lampHalos = {pts, n: L.length};
}

// ---------- 中山路红灯笼（夜景第二轮 ④）：沿 world.json 的中山路中线（W.zsl），两侧各 6.2 米、离地 5.2 米，每 5 米一盏；一个实例化网格，白天也挂着，夜里亮 ----------
export function addZslLanterns(ctx, W, ground) {
  const {THREE, scene} = ctx, L = (W && W.zsl) || []; if (L.length < 2) return null;
  const spots = [];
  for (let i = 0; i < L.length - 1; i++) {const [x1, z1] = L[i], [x2, z2] = L[i + 1], len = Math.hypot(x2 - x1, z2 - z1); if (len < .5) continue; const nx = -(z2 - z1) / len, nz = (x2 - x1) / len;
    for (let t = 2.5; t < len; t += 5) {const x = x1 + (x2 - x1) * t / len, z = z1 + (z2 - z1) * t / len; for (const s of [-1, 1]) spots.push([x + nx * 6.2 * s, z + nz * 6.2 * s]);}}
  const body = new THREE.SphereGeometry(.34, 12, 8); body.scale(1, 1.25, 1);
  const cap = new THREE.CylinderGeometry(.16, .16, .1, 10); cap.translate(0, .46, 0); const tas = new THREE.CylinderGeometry(.03, .06, .32, 6); tas.translate(0, -.6, 0);
  const mk = (g, col, em) => {const m = new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: em, roughness: .5}); m.userData.toy = true; return new THREE.InstancedMesh(g, m, spots.length);};
  const ims = [mk(body, '#e0281e', .25), mk(cap, '#d9a43a', .1), mk(tas, '#d9a43a', .1)], m4 = new THREE.Matrix4();
  const legacy = new URLSearchParams(location.search).has('oldpv976');
  if (!legacy) {
    // 绸面使用一张小图，金色压边、细密的纵向灯骨和腹部暖光一起受昼夜控制。
    const [tile, g] = ctx.cv(256,128);
    const grad = g.createLinearGradient(0,0,0,128);
    ['#8c142a','#ff4936','#ff8460','#ff4936','#980f23'].forEach((color,i)=>grad.addColorStop(i/4,color));
    g.fillStyle=grad;g.fillRect(0,0,256,128);
    for(let i=0;i<16;i++){
      const x=16*i;
      g.fillStyle='#5f101d77';g.fillRect(x,0,2,128);
      g.fillStyle='#ffe99666';g.fillRect(x+2,0,1,128);
      g.fillStyle='#ffca70';
      for(const y of [19,108]){
        g.beginPath();g.moveTo(x,y);g.lineTo(x+8,y-4);g.lineTo(x+16,y);g.lineTo(x+8,y+4);g.closePath();g.fill();
      }
    }
    for (const y of [11,25,102,116]) g.fillRect(0,y,256,2);
    const tex=new THREE.CanvasTexture(tile);
    tex.colorSpace=THREE.SRGBColorSpace;
    const m=ims[0].material;
    m.map=m.emissiveMap=tex;m.color.set(0xffffff);m.emissive.set('#ffb989');
  }
  const mount=points=>{
    const n=Math.min(spots.length,points.length);
    for(let i=0;i<n;i++){
      const [x,z]=points[i];m4.makeTranslation(x,ground(x,z)+5.2,z);
      for(const im of ims)im.setMatrixAt(i,m4);
    }
    for(const im of ims){im.count=n;im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();}
    if(ctx.zslLanterns)ctx.zslLanterns.n=n;
    return n;
  };
  const count=mount(ctx.zslBrackets||spots);
  for (const im of ims) {im.userData.noFarCull = true; scene.add(im);}
  (ctx.onTod = ctx.onTod || []).push(t => {const n = t.night || 0; ims[0].material.emissiveIntensity = .25 + n * (legacy ? 2.2 : 1.26); ims[1].material.emissiveIntensity = .1 + n * .6;});
  import('./zsl_neon.js?v=1012').then(m => m.makeZslNeon(ctx, W)).catch(e => console.error('中山路霓虹', e));   // 2026-12-03：骑楼霓虹灯管 + 竖灯箱（zsl_neon.js，?nozslneon 关掉）
  return ctx.zslLanterns = {n: count, mount};
}
