// ---------- 夜景轮廓灯带（生图建模 风景第 4 步第二轮，2026-12-01）----------
// 数据：data/night_outline.json（tools/v2/night_outline.py：城市块里 ≥ 50 米的高楼（≥ 70 米的再加楼角竖线）、world.json 里离地 > 8 米的高架 / 桥面 87 段）
//   · 高楼：楼顶一圈 2.4 米高的灯带（远处也看得见） + 楼角竖向灯带（暖金 / 暖白 / 青蓝，按楼随机）
//   · 高架、演武大桥：桥面两侧护栏高度各一条蓝白灯带
// 颜色亮度大于 1，夜里的泛光（main.js nightFX）会把它们吹出光晕；全部合成一个网格（一次绘制），只在夜里显示
export async function makeNightLights(ctx) {
  const {THREE, scene} = ctx;
  const D = await fetch('data/night_outline.json?v=2').then(r => r.json()).catch(() => null);
  if (!D) return null;
  const P = [], C = [];
  const PAL = [[2.6, 1.95, .95], [2.6, 2.4, 2.0], [1.0, 2.1, 2.7]];   // 暖金、暖白、青蓝（大于 1：泛光吹得起来）
  const quad = (a, b, c, d, col) => {for (const q of [a, b, c, a, c, d]) {P.push(q[0], q[1], q[2]); C.push(col[0], col[1], col[2]);}};
  // 高楼（IDX：每栋楼在顶点数组里的起止和楼顶高度，换成居民楼模型的楼按模型实际高度抬灯带用）
  const IDX = new Map();
  for (const [flat, g, h] of D.b) {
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
  for (const [flat, w] of D.d) {
    const pts = []; for (let i = 0; i < flat.length; i += 3) pts.push([flat[i], flat[i + 1], ctx.deckYAt ? ctx.deckYAt(flat[i], flat[i + 1], flat[i + 2]) : flat[i + 2]]);   // 地编 v=540：桥面高度在 landmarks.js 里重新求过（顺地形、封顶、过路拱起），按它对回来，灯带不悬空、不埋进桥面
    for (let i = 0; i < pts.length - 1; i++) {const [x1, z1, y1] = pts[i], [x2, z2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, z2 - z1) || 1, nx = -(z2 - z1) / L, nz = (x2 - x1) / L;
      for (const s of [-1, 1]) {const o = (w / 2 + .15) * s; quad([x1 + nx * o, y1 + .75, z1 + nz * o], [x2 + nx * o, y2 + .75, z2 + nz * o], [x2 + nx * o, y2 + 1.0, z2 + nz * o], [x1 + nx * o, y1 + 1.0, z1 + nz * o], BC);}}
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.DoubleSide, fog: true, toneMapped: true}); mat.userData.toy = true; mat.userData.noToy = true;
  const mesh = new THREE.Mesh(geo, mat); mesh.visible = false; mesh.frustumCulled = false; mesh.userData.noFarCull = true; scene.add(mesh);
  // 地标高楼（xmmarks / landmarks 的模型，不在城市楼块数据里，比如鹭江道的建行、富邦）：等模型加载完，按模型自己朝向的包围盒补楼顶一圈 + 楼角竖线
  const extra = new THREE.Mesh(new THREE.BufferGeometry(), mat); extra.visible = false; extra.frustumCulled = false; extra.userData.noFarCull = true; scene.add(extra);
  const TW = ctx.W && ctx.W.towers;   // 双子塔有自己的灯光秀，跳过
  const addLandmarks = () => {
    const MB = new THREE.Box3();
    const boxOf = (o, B) => {B.makeEmpty(); o.updateMatrixWorld(true); o.traverse(q => {if (!q.isMesh || !q.visible || !q.geometry) return; const m = [].concat(q.material)[0]; if (!m || m.transparent || m.blending !== THREE.NormalBlending) return;   // 半透明 / 光柱不算
      if (!q.geometry.boundingBox) q.geometry.computeBoundingBox(); MB.copy(q.geometry.boundingBox).applyMatrix4(q.matrixWorld); if (Math.max(MB.max.x - MB.min.x, MB.max.z - MB.min.z) < 4) return;   // 天线、细杆不算
      B.union(MB);}); return B;};
    const Pe = [], Ce = [], B = new THREE.Box3(), q4 = (a, b, c, d, col) => {for (const v of [a, b, c, a, c, d]) {Pe.push(v[0], v[1], v[2]); Ce.push(col[0], col[1], col[2]);}};
    for (const o of scene.children) {
      if (o === mesh || o === extra || o.isInstancedMesh || o.isLight || !o.children) continue;
      boxOf(o, B); if (B.isEmpty()) continue; const h = B.max.y - B.min.y, fx = B.max.x - B.min.x, fz = B.max.z - B.min.z;
      if (h < 60 || h > 400 || Math.max(fx, fz) > 110 || Math.max(fx, fz) < 8) continue;
      const cx = (B.min.x + B.max.x) / 2, cz = (B.min.z + B.max.z) / 2; if (TW && Math.hypot(cx - TW.x, cz - TW.z) < 160) continue;
      const ry = o.rotation.y; o.rotation.y = 0; boxOf(o, B); o.rotation.y = ry; o.updateMatrixWorld(true);   // 转正量自己朝向的包围盒
      const lx = (B.max.x - B.min.x) / 2 + .15, lz = (B.max.z - B.min.z) / 2 + .15, ox = (B.min.x + B.max.x) / 2 - o.position.x, oz = (B.min.z + B.max.z) / 2 - o.position.z, top = B.max.y, bot = B.min.y + 3;
      const c = Math.cos(ry), s = Math.sin(ry), W2 = (x, z) => [o.position.x + x * c + z * s, o.position.z - x * s + z * c];
      const cn = [[-lx, -lz], [lx, -lz], [lx, lz], [-lx, lz]].map(([x, z]) => W2(ox + x, oz + z)), col = PAL[Math.floor((Math.abs(Math.sin(cx * 3.1 + cz)) * 3)) % 3];
      for (let i = 0; i < 4; i++) {const [x1, z1] = cn[i], [x2, z2] = cn[(i + 1) % 4]; q4([x1, top - 2.4, z1], [x2, top - 2.4, z2], [x2, top + .05, z2], [x1, top + .05, z1], col);}
      for (const [x, z] of cn) {const dx = x - (o.position.x + ox * c + oz * s), dz = z - (o.position.z - ox * s + oz * c), L = Math.hypot(dx, dz) || 1, tx = -dz / L * .3, tz = dx / L * .3;
        q4([x - tx, bot, z - tz], [x + tx, bot, z + tz], [x + tx, top, z + tz], [x - tx, top, z - tz], col.map(v => v * .8));}
    }
    if (!Pe.length) return 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pe, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Ce, 3)); g.computeBoundingSphere();
    extra.geometry.dispose(); extra.geometry = g; return Pe.length / 72;};
  let lmDone = false; const t0 = performance.now(); const tryLm = () => {if (lmDone || performance.now() - t0 < 20000) return; lmDone = true; ctx.nightLights.landmarks = addLandmarks();};
  // 暂时关掉（2026-12-01）：有几栋地标量出来的包围盒比楼高很多，灯带框悬在半空；原因没查完，先不画。要试就在控制台 __v2.ctx.nightLights.tryLm()
  const LM_ON = /lmoutline/.test(location.search); if (LM_ON) setTimeout(tryLm, 25000);
  (ctx.onTod = ctx.onTod || []).push(t => {mesh.visible = extra.visible = (t.night || 0) >= .9; if (extra.visible && LM_ON) tryLm();});
  if (ctx.getTod) mesh.visible = extra.visible = ctx.getTod() === 'night';
  // 被换成居民楼模型（resbld）的楼：模型比数据里的楼高，灯带会被盖住 → 夜里每 4 秒按模型实际高度把这栋楼灯带的顶部顶点抬上去
  let rt = 0; const pos = geo.attributes.position;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {rt -= dt || 0; if (rt > 0 || !mesh.visible) return; rt = 4;
    const city = ctx.city, cam = ctx.camera && ctx.camera.position; if (!city || !city.chunks || !city.RB || !cam) return; const dims = city.RB.dims(); let moved = false;
    for (const c of city.chunks) {if (!c.d || !c.d.b) continue;
      for (const b of c.d.b) {const r = b.__rb; if (!r || !r.m) continue; const e = IDX.get(b.p[0][0].toFixed(1) + ',' + b.p[0][1].toFixed(1)); if (!e) continue;
        const el = r.m.elements, sy = Math.hypot(el[4], el[5], el[6]), H = (dims[r.v] || [])[2]; if (!H) continue; const top = el[13] + H * sy;
        if (Math.abs(top - e.top) < .3) continue; const d = top - e.top;
        for (let i = e.s; i < e.e; i++) {const y = pos.getY(i); if (y > e.top - 2.6) pos.setY(i, y + d);} e.top = top; moved = true;}}
    if (moved) pos.needsUpdate = true;});
  return ctx.nightLights = {mesh, extra, tryLm, tris: P.length / 9};
}

// ---------- 路灯光晕（夜景第二轮 ③）：全城路灯（street.ST.lamps，和灯光图同一份）灯头处一团暖光，一个点精灵网格（一次绘制），叠加混合，只在夜里显示 ----------
// 灯头位置照 city.js 的路灯模型：路灯点往路面方向伸 1.95 米、离地 8.5 米
export function addLampHalos(ctx, ST, ground) {
  const {THREE, scene} = ctx, L = (ST && ST.lamps) || []; if (!L.length) return null;
  const pos = new Float32Array(L.length * 3);
  L.forEach(([x, z, r], i) => {const hx = x + Math.sin(r) * 1.95, hz = z + Math.cos(r) * 1.95; pos.set([hx, ground(hx, hz) + 8.45, hz], i * 3);});
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,210,1)'); gr.addColorStop(.18, 'rgba(255,205,140,.75)'); gr.addColorStop(.5, 'rgba(255,170,90,.18)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.computeBoundingSphere();
  const mat = new THREE.PointsMaterial({map: tex, size: 7, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.6, 1.3, 1.0), fog: true}); mat.userData.noToy = true;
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
  spots.forEach(([x, z], i) => {m4.makeTranslation(x, ground(x, z) + 5.2, z); for (const im of ims) im.setMatrixAt(i, m4);});
  for (const im of ims) {im.userData.noFarCull = true; scene.add(im);}
  (ctx.onTod = ctx.onTod || []).push(t => {const n = t.night || 0; ims[0].material.emissiveIntensity = .25 + n * 2.2; ims[1].material.emissiveIntensity = .1 + n * .6;});
  return ctx.zslLanterns = {n: spots.length};
}
