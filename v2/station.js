// 厦门站：照实景复刻的站房（Blender 模型 assets/xmmarks/station.glb）+ 能走进去的内部：
//   南、北立面正中是大门 → 进站楼门厅 → 两侧坡道上到二层高架候车厅（座椅、立柱、检票口牌子）
//   → 候车厅里每个站台正上方开一个楼梯口，走楼梯下到站台 → 站台上白色弧形长雨棚，股道上停着动车。
// 站房局部坐标（three）：x 沿立面宽（123 米），z 往南（南立面在 z = +95），y 向上；铁轨沿 x 方向穿过候车厅下面。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeStation(ctx) {
  const {THREE, scene, W, ground, GL, cv, ctex, img} = ctx;
  const S = W.lmk && W.lmk.station;
  if (!S) return null;
  const WD = 123, D = 190, HD = 34, DECK = 10;
  const [cx, cz] = S.c, f = S.face, cs = Math.cos(f), sn = Math.sin(f);
  const L2W = (lx, lz) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs];
  const W2L = (x, z) => {const dx = x - cx, dz = z - cz; return [dx * cs - dz * sn, dx * sn + dz * cs];};
  const gy = ground(cx, cz);
  const root = new THREE.Group(); root.position.set(cx, gy, cz); root.rotation.y = f; scene.add(root);
  root.updateMatrixWorld(true);

  // ---- 站房模型 ----
  const gl = await GL.loadAsync('../assets/xmmarks/station.glb?v=657');
  const glMats = [];
  gl.scene.traverse(o => {if (o.isMesh) {o.castShadow = o.receiveShadow = true; o.material.roughness = .55; o.material.emissive = new THREE.Color('#ffffff'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = 0; glMats.push(o.material);}});
  root.add(gl.scene);

  // 屋面高度（和 Blender 里一样的公式），用来定立柱和吊灯高度
  const RW = WD / 2 + 9;
  const roofBot = lx => {const u = Math.min(1, Math.abs(lx) / RW), tip = Math.max(0, (u - .8) / .2); return 19 + 8 * Math.cos(Math.PI * u / 2) ** 2 + 4 * tip * tip - 1.8;};

  // ---- 材质、几何收集（站房局部坐标，最后合并成几块）----
  const MATS = {};
  const mat = (k, o) => MATS[k] || (MATS[k] = {m: new THREE.MeshStandardMaterial(o), g: []});
  const M = {
    floor: mat('floor', {color: '#8f8f8b', roughness: .12, metalness: .05, envMapIntensity: 1.3}),     // 照片：深灰抛光花岗岩，倒影明显
    white: mat('white', {color: '#f1f1ee', roughness: .5}),
    grey: mat('grey', {color: '#9aa0a3', roughness: .45, metalness: .5}),
    dark: mat('dark', {color: '#20262b', roughness: .4}),
    seat: mat('seat', {color: '#3a4a63', roughness: .35, metalness: .45}),                              // 深蓝灰金属座椅
    sky: mat('sky', {color: '#ffffff', emissive: '#fffdf6', emissiveIntensity: .55, roughness: .9}),   // 发光的网格天花
    slat: mat('slat', {color: '#d9dbd8', roughness: .5, metalness: .3}),
    led: mat('led', {color: '#123a7a', emissive: '#2f7dff', emissiveIntensity: .5}),
    plant: mat('plant', {color: '#3f7a3a', roughness: .8, side: THREE.DoubleSide}),
    bark: mat('bark', {color: '#7a6a52', roughness: .9}),
    yellow: mat('yellow', {color: '#e8c21a', roughness: .6}),
    kiosk: mat('kiosk', {color: '#1f62b0', roughness: .4}),
    shopg: mat('shopg', {color: '#e9e3d4', emissive: '#ffe9c0', emissiveIntensity: .35, roughness: .3}),
    pfloor: mat('pfloor', {color: '#c4c2bc', roughness: .8}),
    glass: mat('glass', {color: '#cfe3e6', roughness: .05, metalness: .1, transparent: true, opacity: .35}),
    step: mat('step', {color: '#cfcbc3', roughness: .7}),
    canopy: mat('canopy', {color: '#f4f4f1', roughness: .45}),
    lamp: mat('lamp', {color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: .2}),
    tw: mat('tw', {color: '#f2f3f5', roughness: .3, metalness: .2}),
    tb: mat('tb', {color: '#1f5fbf', roughness: .4}),
    tr: mat('tr', {color: '#c8262b', roughness: .4}),
    tg: mat('tg', {color: '#c9a227', roughness: .4, metalness: .3}),
    tdark: mat('tdark', {color: '#1b232c', roughness: .15, metalness: .3}),
  };
  const SIGNM = [];
  const box = (m, x0, x1, y0, y1, z0, z1) => m.g.push(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  const cyl = (m, x, z, y0, y1, r) => m.g.push(new THREE.CylinderGeometry(r, r, y1 - y0, 14).translate(x, (y0 + y1) / 2, z));
  const coll = (pts, y0, y1) => {const p = pts.map(([x, z]) => L2W(x, z)); const o = {p, bb: [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))]}; if (y0 !== undefined) {o.y0 = gy + y0; o.y1 = gy + y1;} ctx.colliders.push(o);};
  const rect = (x0, x1, z0, z1, y0, y1) => coll([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1);

  // ---- 站台：换到站房坐标，算出每个站台的横向位置、宽、长和顶面高 ----
  const za = -D / 2 + HD, zb = D / 2 - HD;            // 候车厅南北两边
  const PL = [];
  for (const r of W.platforms || []) {
    const loc = r.map(([x, z]) => W2L(x, z));
    const xs = loc.map(q => q[0]), zs = loc.map(q => q[1]);
    const zc = (Math.min(...zs) + Math.max(...zs)) / 2;
    if (Math.abs(zc) > D / 2 + 40 || Math.max(...xs) < -WD || Math.min(...xs) > WD) continue;
    const top = Math.max(...r.map(([x, z]) => ground(x, z))) + 1.1 - gy;
    const cross = lx => {const q = []; for (let i = 0; i < loc.length; i++) {const [ax, az] = loc[i], [bx, bz] = loc[(i + 1) % loc.length]; if ((ax - lx) * (bx - lx) <= 0 && ax !== bx) q.push(az + (bz - az) * (lx - ax) / (bx - ax));} return q;};
    const x0 = Math.min(...xs), x1 = Math.max(...xs), xa = x0 + (x1 - x0) * .2, xb = x1 - (x1 - x0) * .2, ca = cross(xa), cb = cross(xb), cm = cross(Math.max(x0 + 1, Math.min(x1 - 1, 0)));
    const P_ = {r, zc, hw: (Math.max(...zs) - Math.min(...zs)) / 2, x0, x1, top};
    if (ca.length >= 2 && cb.length >= 2 && cm.length >= 2) {
      const lin = (za_, zb_) => {const b = (zb_ - za_) / (xb - xa); return [za_ - b * xa, b];};
      P_.eM = lin(Math.min(...ca), Math.min(...cb)); P_.eP = lin(Math.max(...ca), Math.max(...cb));   // 两条长边：z = a + b·x
      P_.zc = (Math.min(...cm) + Math.max(...cm)) / 2; P_.hw = (Math.max(...cm) - Math.min(...cm)) / 2;
    } else {P_.eM = [zc - P_.hw, 0]; P_.eP = [zc + P_.hw, 0];}
    PL.push(P_);
  }
  // 站台能站人
  const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;};
  ctx.surfaces.push((x, z) => {for (const p of PL) if (pip(p.r, x, z)) return gy + p.top; return null;});

  // ---- 候车厅楼板：每个在候车厅下面的站台，正上方开一个楼梯口（16 米长）----
  const SX = 8;                                        // 楼梯口 x ∈ [-8, 8]，从 -8（楼上）往 +8（站台）下
  const holes = PL.filter(p => p.zc > za + 4 && p.zc < zb - 4).map(p => ({p, z0: p.zc - Math.min(1.8, p.hw - .3), z1: p.zc + Math.min(1.8, p.hw - .3)})).sort((a, b) => a.z0 - b.z0);
  {
    let z = za;
    const T = 1.1;
    for (const h of holes) {
      if (h.z0 - .3 > z) box(M.floor, -WD / 2, WD / 2, DECK - T, DECK, z, h.z0 - .3);
      box(M.floor, -WD / 2, -SX - .3, DECK - T, DECK, h.z0 - .3, h.z1 + .3);
      box(M.floor, SX + .3, WD / 2, DECK - T, DECK, h.z0 - .3, h.z1 + .3);
      z = h.z1 + .3;
    }
    if (zb > z) box(M.floor, -WD / 2, WD / 2, DECK - T, DECK, z, zb);
  }
  // ---- 自动扶梯：两端各 1.4 米水平段，中间斜段；梯级是实例化的方块，每帧沿路线移动；站上去会被带着走 ----
  const ESC = [], ESCV = .5, STEP = .4;
  const beam = (m, p, q, sx, sy, dy = 0) => {                       // p→q 一根长条（截面宽 sx、高 sy），整体下移 dy
    const dx = q[0] - p[0], dyy = q[2] - p[2], dz = q[1] - p[1], Lh = Math.hypot(dx, dz), L = Math.hypot(Lh, dyy);
    const g = new THREE.BoxGeometry(L + .02, sy, sx).rotateZ(Math.atan2(dyy, Lh)).rotateY(Math.atan2(-dz, dx)).translate((p[0] + q[0]) / 2, (p[2] + q[2]) / 2 - dy, (p[1] + q[1]) / 2);
    m.g.push(g);
  };
  function escalator(ax, az, ay, bx_, bz, by, w, dir) {           // a 是下端、b 是上端（局部 x, z, 高）；dir 1 上行、-1 下行
    const dx = bx_ - ax, dz = bz - az, Lh = Math.hypot(dx, dz), ux = dx / Lh, uz = dz / Lh, nx = -uz, nz = ux, FL = 1.4;
    const P = [[ax - ux * FL, az - uz * FL, ay], [ax, az, ay], [bx_, bz, by], [bx_ + ux * FL, bz + uz * FL, by]];
    const seg = [FL, Math.hypot(Lh, by - ay), FL], Ltot = seg[0] + seg[1] + seg[2];
    ESC.push({P, seg, Ltot, ux, uz, nx, nz, w, dir, Lh, ay, by, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.atan2(-uz, ux), 0))});
    for (const sd of [-1, 1]) {
      const off = sd * (w / 2 + .14), O = q => [q[0] + nx * off, q[1] + nz * off, q[2]];
      for (let k = 0; k < 3; k++) {
        const a = O(P[k]), b = O(P[k + 1]);
        beam(M.glass, a, b, .03, .95, -.55);                        // 玻璃栏板
        beam(M.dark, [a[0], a[1], a[2] + 1.05], [b[0], b[1], b[2] + 1.05], .1, .09);   // 黑色扶手带
        beam(M.grey, a, b, .16, .35, .05);                          // 不锈钢裙板
      }
    }
    beam(M.grey, [P[1][0], P[1][1], P[1][2]], [P[2][0], P[2][1], P[2][2]], w + .5, .9, .55);   // 斜段下面的桁架外壳
    for (const k of [0, 3]) beam(M.grey, [P[k][0] - ux * .35, P[k][1] - uz * .35, P[k][2]], [P[k][0] + ux * .35, P[k][1] + uz * .35, P[k][2]], w + .4, .05, -.01);   // 两头的梳齿板
  }
  // 楼梯：一级级台阶 + 两侧玻璃栏板 + 不锈钢扶手；口子三面围栏杆
  for (const h of holes) {
    const rise = DECK - h.p.top, n = Math.max(12, Math.round(rise / .17)), run = 2 * SX / n, zm = (h.z0 + h.z1) / 2;
    h.zm = zm;
    for (let k = 0; k < n; k++) {                                       // 楼梯（靠 z0 那一半）
      const x0 = -SX + k * run, yt = DECK - (k + 1) * rise / n;
      box(M.step, x0, x0 + run + .02, Math.max(h.p.top - .2, yt - .25), yt + .02, h.z0, zm);
    }
    // 自动扶梯（靠 z1 那一半）：从站台往上到候车厅
    escalator(SX, (zm + h.z1) / 2, h.p.top, -SX, (zm + h.z1) / 2, DECK, Math.min(1.0, h.z1 - zm - .5), 1);
    for (const zz of [h.z0, zm]) {
      for (let k = 0; k < 8; k++) {const xa = -SX + k * 2, ya = DECK - (k * 2) / (2 * SX) * rise; box(M.glass, xa, xa + 2, ya - .1, ya + 1.0, zz - .03, zz + .03);}
      M.grey.g.push(new THREE.CylinderGeometry(.04, .04, Math.hypot(2 * SX, rise), 6).rotateZ(Math.PI / 2 - Math.atan2(rise, 2 * SX)).translate(0, (DECK + h.p.top) / 2 + 1.05, zz));
    }
    // 楼梯口围栏（楼上）：两条长边 + 站台那头
    for (const zz of [h.z0 - .25, h.z1 + .25]) {box(M.glass, -SX, SX + .3, DECK, DECK + 1.1, zz - .03, zz + .03); rect(-SX, SX + .3, zz - .15, zz + .15, DECK - .5, DECK + 3);}
    box(M.glass, SX + .25, SX + .31, DECK, DECK + 1.1, h.z0 - .25, h.z1 + .25); rect(SX + .1, SX + .4, h.z0 - .3, h.z1 + .3, DECK - .5, DECK + 3);
    // 检票口：楼梯口上方一块黑底橙字电子屏
    signBoard(-SX - .4, DECK + 3.2, (h.z0 + h.z1) / 2, `检票口 ${holes.indexOf(h) + 1}`);
  }
  // 能走：楼板（楼梯口除外）+ 楼梯（斜面，走起来平顺）
  const inHole = (lx, lz) => holes.find(h => lx >= -SX && lx <= SX && lz >= h.z0 - .25 && lz <= h.z1 + .25);
  ctx.surfaces.push((x, z) => {
    const [lx, lz] = W2L(x, z);
    if (Math.abs(lx) > WD / 2 + .5) return null;
    // 门厅坡道：南北进站楼两侧各一条，从门厅地面坡上二层
    for (const [s, zr0, zr1] of [[1, zb, zb + 26], [-1, za, za - 26]]) {
      if ((lx > -16 && lx < -9) || (lx > 9 && lx < 16)) {
        const t = (lz - zr0) / (zr1 - zr0);
        if (t >= 0 && t <= 1) return gy + DECK * (1 - t);
      }
    }
    if (lz < za || lz > zb) return null;
    const h = inHole(lx, lz);
    if (h) {if (lz < h.z0 || lz > h.z1) return null; return gy + DECK - (lx + SX) / (2 * SX) * (DECK - h.p.top);}
    return gy + DECK;
  });

  // 进站楼门厅：花岗岩地面（数据管线已把站房下面的地形压平）
  box(M.floor, -WD / 2, WD / 2, -.3, .06, zb, D / 2 - 1.2); box(M.floor, -WD / 2, WD / 2, -.3, .06, -D / 2 + 1.2, za);
  // 门厅：进门就是安检（X 光机 + 安检门，中间留通道），两侧墙边一排自助售票机
  for (const s of [1, -1]) {
    const zs = s * (D / 2 - 9);
    for (const x of [-9.5, -3.5, 3.5, 9.5]) {
      box(M.grey, x - .6, x + .6, 0, 1.2, zs - 2.2, zs + 2.2);                         // X 光机
      box(M.dark, x - .5, x + .5, .9, 1.25, zs - 2.4, zs + 2.4);                       // 传送带
      const gx = x + (x < 0 ? 2 : -2);
      box(M.white, gx - 1.0, gx - .8, 0, 2.3, zs - .3, zs + .3); box(M.white, gx + .8, gx + 1.0, 0, 2.3, zs - .3, zs + .3); box(M.white, gx - 1.0, gx + 1.0, 2.1, 2.3, zs - .3, zs + .3);   // 安检门
      rect(x - .7, x + .7, zs - 2.4, zs + 2.4);
    }
    for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) {
      const z = s * (D / 2 - 6 - k * 3), x = sx * (WD / 2 - 1.2);
      box(M.kiosk, x - .45, x + .45, 0, 1.9, z - .5, z + .5);
      box(M.led, x - sx * .46 - .02, x - sx * .46 + .02, 1.0, 1.6, z - .35, z + .35);
    }
    const [lx_, lz_] = L2W(0, s * (D / 2 - 15)); (ctx.lights = ctx.lights || []).push([lx_, lz_, 26, '255,246,230', .7]);
  }
  // ---- 门厅坡道（像扶梯：台阶 + 玻璃栏板 + 扶手）----
  for (const [s, zr0, zr1] of [[1, zb, zb + 26], [-1, za, za - 26]]) {
    for (const [xa, xb] of [[-16, -9], [9, 16]]) {
      const sg = xa < 0 ? -1 : 1, xin = sg * 10.6, xout = sg * 14.4;
      escalator(xin, zr1, .07, xin, zr0, DECK, 1.0, 1);               // 上行
      escalator(xout, zr1, .07, xout, zr0, DECK, 1.0, -1);              // 下行
      const x0 = Math.min(xin, xout) + .8, x1 = Math.max(xin, xout) - .8, n = 56;   // 中间固定楼梯
      for (let k = 0; k < n; k++) {
        const t0 = k / n, t1 = (k + 1) / n, z0 = zr0 + (zr1 - zr0) * t0, z1 = zr0 + (zr1 - zr0) * t1, y = DECK * (1 - t0);
        box(M.step, x0, x1, Math.max(0, y - .6), y, Math.min(z0, z1), Math.max(z0, z1));
      }
    }
    // 二层楼板朝门厅那条边的栏杆（坡道那两段留口）
    const ze = zr0 + s * .1;
    for (const [xa, xb] of [[-WD / 2, -16], [-9, 9], [16, WD / 2]]) {box(M.glass, xa, xb, DECK, DECK + 1.1, ze - .03, ze + .03); rect(xa, xb, ze - .2, ze + .2, DECK - .5, DECK + 3);}
  }

  // 扶梯梯级：铝合金梯级 + 前沿黄色警示条，实例化，每帧沿路线挪动
  const escBody = new THREE.BoxGeometry(STEP - .03, .42, 1).translate(0, -.21 + .02, 0), escEdge = new THREE.BoxGeometry(.06, .02, 1).translate(-STEP / 2 + .05, .03, 0);
  const escM = new THREE.MeshStandardMaterial({color: '#5d6266', roughness: .35, metalness: .7}), escY = new THREE.MeshStandardMaterial({color: '#e8b623', roughness: .5, emissive: '#3a2a00'});
  let nStep = 0; for (const e of ESC) {e.n = Math.floor(e.Ltot / STEP); e.i0 = nStep; nStep += e.n;}
  const escI = new THREE.InstancedMesh(escBody, escM, nStep), escE = new THREE.InstancedMesh(escEdge, escY, nStep);
  escI.receiveShadow = true; escI.frustumCulled = escE.frustumCulled = false; root.add(escI, escE);
  const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  const escPt = (e, d) => {                                       // 沿扶梯走 d 米的位置（局部 x, z, 高）
    let k = 0; while (k < 2 && d > e.seg[k]) {d -= e.seg[k]; k++;}
    const t = Math.min(1, d / e.seg[k]), a = e.P[k], b = e.P[k + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  let escT = 0;
  function escUpdate(dt) {
    escT += dt * ESCV;
    for (const e of ESC) {
      _s.set(1, 1, e.w);
      for (let i = 0; i < e.n; i++) {
        let d = ((i * STEP + e.dir * escT) % e.Ltot + e.Ltot) % e.Ltot;
        const q = escPt(e, d);
        _m.compose(_v.set(q[0], q[2], q[1]), e.q, _s);
        escI.setMatrixAt(e.i0 + i, _m); escE.setMatrixAt(e.i0 + i, _m);
      }
    }
    escI.instanceMatrix.needsUpdate = escE.instanceMatrix.needsUpdate = true;
  }
  escUpdate(0);
  // 站上扶梯就被带着走（只看平面位置在不在梯级宽度里、离梯面高度不远）
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {
    if (Math.hypot(P.x - cx, P.z - cz) > 160) return;
    const [lx, lz] = W2L(P.x, P.z), ly = P.y - gy;
    for (const e of ESC) {
      const rx = lx - e.P[0][0], rz = lz - e.P[0][1], along = rx * e.ux + rz * e.uz, across = rx * e.nx + rz * e.nz;
      if (Math.abs(across) > e.w / 2 || along < .2 || along > e.Lh + 2 * 1.4 - .2) continue;
      const h = e.ay + (e.by - e.ay) * Math.min(1, Math.max(0, (along - 1.4) / e.Lh));
      if (Math.abs(ly - h) > 1.2) continue;
      const v = ESCV * e.dir * dt, wx = e.ux * cs + e.uz * sn, wz = -e.ux * sn + e.uz * cs;
      P.x += wx * v; P.z += wz * v; return;
    }
  });

  // ---- 候车厅（照实景照片）----
  const MZ = 10;                                                   // 两侧夹层（商铺 + 上面挑台）进深
  const XI = WD / 2 - MZ;                                          // 候车大厅净宽的一半
  // 座椅：深蓝灰金属椅，两排背靠背一组，组与组之间是走道
  const bands = [];
  {let z = za + 2; for (const h of holes) {if (h.z0 - 2.5 > z) bands.push([z, h.z0 - 2.5]); z = h.z1 + 2.5;} if (zb - 2 > z) bands.push([z, zb - 2]);}
  for (const [z0, z1] of bands) {
    for (let z = z0 + 1.2; z < z1 - 1.4; z += 3.6) {
      for (const [xa, xb] of [[-XI + 3, -12], [12, XI - 3]]) {
        for (let x = xa; x < xb - 2; x += 8.4) {
          const xe = Math.min(x + 7.6, xb);
          for (const [zs, dir] of [[z, -1], [z + .9, 1]]) {
            box(M.seat, x, xe, DECK + .42, DECK + .48, zs - .26, zs + .26);
            box(M.seat, x, xe, DECK + .48, DECK + 1.0, zs + dir * .24 - .03, zs + dir * .24 + .03);
          }
          box(M.grey, x + .2, xe - .2, DECK, DECK + .42, z + .4, z + .5);
        }
      }
    }
  }
  // 立柱：白色大圆柱，顶上外扩成喇叭口托住天花；柱边一盆棕榈
  for (const x of [-30, 30]) for (let z = za + 10; z < zb - 6; z += 26) {
    if (holes.some(h => z > h.z0 - 2.5 && z < h.z1 + 2.5)) continue;
    const top = roofBot(x) - 1.4;
    cyl(M.white, x, z, DECK, top - 3, 1.0);
    M.white.g.push(new THREE.CylinderGeometry(2.6, 1.0, 3, 20).translate(x, top - 1.5, z));
    rect(x - 1.1, x + 1.1, z - 1.1, z + 1.1, DECK - .5, DECK + 20);
    cyl(M.white, x + 2.2, z, DECK, DECK + .8, .55); palm(x + 2.2, DECK + .8, z);
  }
  // 天花：中间一大片发光的白色网格天花，跟着屋面波浪一格格起伏；两侧条形金属格栅
  {
    const CW = 6, CZ = 6, X0 = -36;
    for (let x = X0; x < -X0; x += CW) {
      const yc = roofBot(x + CW / 2) - 1.3;
      box(M.sky, x, x + CW, yc - .06, yc, za + .5, zb - .5);
      box(M.slat, x - .09, x + .09, yc - .35, yc, za + .5, zb - .5);
      for (let z = za + .5; z < zb; z += CZ) box(M.slat, x, x + CW, yc - .3, yc - .05, z - .06, z + .06);
    }
    for (const s of [-1, 1]) for (let x = 36; x < XI + 1; x += .55) {
      const xx = s * x, yc = roofBot(xx) - 1.6;
      box(M.slat, xx - .05, xx + .05, yc - .3, yc, za + .5, zb - .5);
    }
  }
  // 两侧夹层：下面一排商铺（只写品类，不编店名），上面白色挑台 + 蓝色电子屏
  const SHOPS = ['便利店', '餐饮', '特产', '书报', '饮品', '母婴室', '餐饮', '便利店', '特产', '饮品'];
  for (const s of [-1, 1]) {
    const xf = s * XI;
    box(M.white, Math.min(xf, s * WD / 2), Math.max(xf, s * WD / 2), DECK + 5.2, DECK + 5.8, za, zb);            // 挑台楼板
    box(M.white, xf - .15, xf + .15, DECK + 5.8, DECK + 7.0, za, zb);                                             // 挑台栏板
    let k = 0;
    for (let z = za + 2; z < zb - 8; z += 12) {
      box(M.shopg, xf - s * .2 - .05, xf - s * .2 + .05, DECK, DECK + 3.6, z + .4, z + 11.6);                      // 店面玻璃（亮）
      box(M.white, xf - .2, xf + .2, DECK, DECK + 5.2, z - .3, z + .3);                                            // 隔柱
      shopSign(xf - s * .35, DECK + 4.3, z + 6, s, SHOPS[k++ % SHOPS.length]);
      box(M.led, xf - s * .25 - .05, xf - s * .25 + .05, DECK + 6.0, DECK + 6.9, z + 3, z + 9);                    // 挑台上的蓝色电子屏
    }
    rect(Math.min(xf, s * WD / 2), Math.max(xf, s * WD / 2), za, zb, DECK - .5, DECK + 5);
  }
  // 检票闸机：每个楼梯口前一排
  const LANES = [], GX = -SX - 3.2, flapM = new THREE.MeshStandardMaterial({color: '#bcd6da', roughness: .1, metalness: .1, transparent: true, opacity: .55, side: THREE.DoubleSide});
  for (const h of holes) {
    const n = Math.max(2, Math.floor((h.z1 - h.z0) / .9));
    for (let k = 0; k <= n; k++) {
      const z = h.z0 + k * (h.z1 - h.z0) / n;
      box(M.grey, GX - .6, GX + .6, DECK, DECK + 1.05, z - .14, z + .14);
      box(M.dark, GX - .5, GX - .1, DECK + 1.05, DECK + 1.07, z - .1, z + .1);                 // 刷证面板
      box(M.led, GX - .58, GX - .54, DECK + .75, DECK + .95, z - .08, z + .08);               // 指示灯
    }
    for (let k = 0; k < n; k++) {                                                          // 每条通道两片闸门，走近就往站台那边转开
      const z0 = h.z0 + k * (h.z1 - h.z0) / n, z1 = h.z0 + (k + 1) * (h.z1 - h.z0) / n, L = (z1 - z0) / 2 - .15, ln = {zc: (z0 + z1) / 2, fl: [], open: 0, cd: 2 + Math.random() * 8, hold: 0};
      for (const sd of [-1, 1]) {
        const piv = new THREE.Group(); piv.position.set(GX + .2, DECK + .62, sd < 0 ? z0 + .14 : z1 - .14); root.add(piv);
        piv.add(new THREE.Mesh(new THREE.BoxGeometry(.03, .62, L).translate(0, 0, -sd * L / 2), flapM));
        ln.fl.push([piv, sd]);
      }
      LANES.push(ln);
    }
  }
  // 正中大引导屏（只写引导语，不编车次）
  bigBoard(0, DECK + 7.5, zb - 3, '厦门站 · 候车大厅', '请按检票口指示有序检票');
  bigBoard(0, DECK + 7.5, za + 3, '厦门站 · 候车大厅', '请按检票口指示有序检票', true);

  const DOORS = [], doorM = new THREE.MeshStandardMaterial({color: '#9fc3c4', roughness: .05, metalness: .2, transparent: true, opacity: .45});
  // ---- 碰撞：立面玻璃墙（正中 24 米是大门，留空）、进站楼侧墙、门厅和股道之间的玻璃墙、候车厅两侧墙 ----
  for (const s of [1, -1]) {
    const zf = s * (D / 2 - 1.1);
    rect(-WD / 2, -12, zf - .4, zf + .4); rect(12, WD / 2, zf - .4, zf + .4);
    // 大门：六樘自动平移玻璃门，人走近就往两边滑开
    for (let x = -12; x < 12; x += 4) {
      box(M.grey, x - .1, x + .1, 0, 3.4, zf - .1, zf + .1); box(M.grey, x, x + 4, 3.2, 3.4, zf - .1, zf + .1);
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 3.15, .06), doorM);
        const cx0 = x + 2 + side * .97;
        leaf.position.set(cx0, 1.6, zf - s * .06); root.add(leaf);
        DOORS.push({leaf, cx0, side, x: x + 2, z: zf, open: 0});
      }
    }
    const zh0 = s > 0 ? zb : za - HD, zh1 = s > 0 ? zb + HD : za;
    rect(WD / 2 - .6, WD / 2 + .3, zh0, zh1); rect(-WD / 2 - .3, -WD / 2 + .6, zh0, zh1);
    const zg = s > 0 ? zb : za;
    rect(-WD / 2, WD / 2, zg - .3, zg + .3, -2, DECK - 1.6);   // 门厅和股道之间（只挡地面层）
    box(M.glass, -WD / 2, WD / 2, 0, DECK - 1.1, zg - .03, zg + .03);
  }
  rect(WD / 2 - .5, WD / 2 + .3, za, zb, DECK - .5, DECK + 9); rect(-WD / 2 - .3, -WD / 2 + .5, za, zb, DECK - .5, DECK + 9);

  // ---- 站台（照片：白色弧形长雨棚，底下条形格栅吊顶；站台边黄色安全线；白色圆柱）----
  const PS = [...PL].sort((a, b) => a.zc - b.zc);
  PS.forEach((p, i) => {
    const w = p.hw * 2 + 3.6, yt = p.top + 5.6;
    // 黄色安全线（两条边，整条站台）+ 站台铺地
    // 弧形雨棚：截面是一道浅拱（挤出成长条），下面条形格栅
    const shape = new THREE.Shape(), N = 10;
    for (let k = 0; k <= N; k++) {const t = k / N, zz = -w / 2 + w * t; shape[k ? 'lineTo' : 'moveTo'](zz, Math.sin(Math.PI * t) * .9);}
    for (let k = N; k >= 0; k--) {const t = k / N, zz = -w / 2 + w * t; shape.lineTo(zz, Math.sin(Math.PI * t) * .9 - .3);}
    for (const [xa, xb] of [[p.x0, -WD / 2], [WD / 2, p.x1]]) {
      if (xb - xa < 5) continue;
      const g = new THREE.ExtrudeGeometry(shape, {depth: xb - xa, bevelEnabled: false, curveSegments: 1});
      g.rotateY(Math.PI / 2); g.translate(xa, yt, p.zc);                 // 挤出方向转到 x
      M.canopy.g.push(g.deleteAttribute('uv') && g);
      for (let q = -3; q <= 3; q++) box(M.slat, xa, xb, yt - .12, yt - .02, p.zc + q * w / 8 - .06, p.zc + q * w / 8 + .06);
      box(M.lamp, xa, xb, yt - .2, yt - .12, p.zc - .15, p.zc + .15);   // 灯带
      for (let x = xa + 6; x < xb - 3; x += 18) {
        cyl(M.white, x, p.zc, p.top, yt, .3);
        box(M.white, x - .25, x + .25, yt - .5, yt - .1, p.zc - w * .42, p.zc + w * .42);   // 横梁
        const [wx, wz] = L2W(x, p.zc); (ctx.lights = ctx.lights || []).push([wx, wz, 9, '255,244,224', .45]);
        rect(x - .35, x + .35, p.zc - .35, p.zc + .35);
        if (Math.round((x - xa) / 18) % 3 === 1) {                     // 站台座椅
          box(M.seat, x + 2, x + 6, p.top + .42, p.top + .48, p.zc - .25, p.zc + .25); box(M.seat, x + 2, x + 6, p.top + .48, p.top + 1.0, p.zc + .22, p.zc + .28);
          box(M.grey, x + 2.2, x + 5.8, p.top, p.top + .42, p.zc - .05, p.zc + .05);
        }
      }
      // 站台号牌（挂在雨棚下）：按站台在站里的顺序编
      platSign(xa + 14, yt - 1.2, p.zc, `${i + 1} 站台`);
      platSign(xb - 14, yt - 1.2, p.zc, `${i + 1} 站台`);
    }
  });

  // ---- 动车：几列停在站台边；另有一列定时进站 → 停站开门上下客 → 关门出站 ----
  const TRAIN = {g: null, x: 0, t: 0, phase: 0};
  {
    const tracks = [];
    for (const line of W.rails || []) {
      const loc = line.map(([x, z]) => W2L(x, z));
      // 这条线在候车厅下面穿过（x 跨过 0、z 在候车厅范围内）
      for (let k = 0; k < loc.length - 1; k++) {
        const [ax, az] = loc[k], [bx, bz] = loc[k + 1];
        if ((ax - 0) * (bx - 0) <= 0 && Math.abs(bx - ax) > 1) {
          const zt = az + (bz - az) * (0 - ax) / (bx - ax);
          if (zt > za + 2 && zt < zb - 2 && PL.some(p => Math.abs(Math.abs(zt - p.zc) - p.hw - 1.9) < 3)) tracks.push(zt);
        }
      }
    }
    const uniq = [...new Set(tracks.map(z => Math.round(z * 2) / 2))].sort((a, b) => a - b);
    // 站台边：挨着股道的那条边补齐到离股道中心 1.75 米（国铁标准，车门和站台之间只剩一道窄缝）；黄色安全线画在站台边往里 1 米
    const STRIPS = [];
    for (const q of PL) for (const sd of [-1, 1]) {
      const [ea, eb] = sd > 0 ? q.eP : q.eM, e0 = ea;                                         // 这条边在 x=0 处
      const zt = uniq.find(z => (z - e0) * sd > 0 && Math.abs(z - e0) < 5);
      const xa = q.x0 + .5, xb = q.x1 - .5;
      if (zt === undefined) {                                                                // 不挨股道：沿原来的边往里 1 米画黄线
        const N = 24; for (let k = 0; k < N; k++) {const u0 = xa + (xb - xa) * k / N, u1 = xa + (xb - xa) * (k + 1) / N, z = ea + eb * (u0 + u1) / 2 - sd * 1.0; box(M.yellow, u0, u1, q.top, q.top + .015, z - .15, z + .15);}
        continue;
      }
      const zn = zt - sd * 1.75, N = 24;
      for (let k = 0; k < N; k++) {
        const u0 = xa + (xb - xa) * k / N, u1 = xa + (xb - xa) * (k + 1) / N, ze = ea + eb * (u0 + u1) / 2;
        if ((zn - ze) * sd > .05) {box(M.pfloor, u0, u1, q.top - 1.3, q.top, Math.min(ze, zn) - .1, Math.max(ze, zn)); STRIPS.push([u0, u1, Math.min(ze, zn) - .1, Math.max(ze, zn), q.top]);}
        box(M.yellow, u0, u1, q.top, q.top + .015, zn - sd * 1.0 - .15, zn - sd * 1.0 + .15);
        box(M.white, u0, u1, q.top - .02, q.top + .01, zn - sd * .12 - .12, zn - sd * .12 + .12);         // 站台边白色石条
      }
    }
    if (STRIPS.length) ctx.surfaces.push((x, z) => {const [lx, lz] = W2L(x, z); for (const [a, b, c, d, t] of STRIPS) if (lx >= a && lx <= b && lz >= c && lz <= d) return gy + t; return null;});
    // 造一列车：T 是「材质名 → 几何数组」，x0 是车头那端；yr 给了就整列用同一个轨面高
    const CARS = 8, CL = 25.5;
    function buildTrain(T, zt, x0, ti, yrAll, withColl, doorsOut) {
      const bx = (k, x0_, x1_, y0, y1, z0, z1) => T[k].push(new THREE.BoxGeometry(x1_ - x0_, y1 - y0, z1 - z0).translate((x0_ + x1_) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
      const stripe = ti === 1 ? 'tr' : 'tb';
      for (let c = 0; c < CARS; c++) {
        const xa = x0 + c * CL + .4, xb = x0 + (c + 1) * CL - .4;
        const yr = yrAll !== undefined ? yrAll : (() => {const [wx, wz] = L2W((xa + xb) / 2, zt); return ground(wx, wz) - gy + .52;})();
        const yb = yr + .95, ytop = yb + 3.6;
        const head = c === 0 || c === CARS - 1, nose = 7;
        const bx0 = c === 0 ? xa + nose : xa, bx1 = c === CARS - 1 ? xb - nose : xb;
        {const sh = new THREE.Shape(), hw = 1.65, r = .75;                                 // 车身：圆角断面挤出
          sh.moveTo(-hw, 0); sh.lineTo(hw, 0); sh.lineTo(hw, 3.6 - r); sh.quadraticCurveTo(hw, 3.6, hw - r, 3.6); sh.lineTo(-hw + r, 3.6); sh.quadraticCurveTo(-hw, 3.6, -hw, 3.6 - r); sh.closePath();
          const g = new THREE.ExtrudeGeometry(sh, {depth: bx1 - bx0, bevelEnabled: false, curveSegments: 4}); g.deleteAttribute('uv'); g.rotateY(Math.PI / 2); g.translate(bx0, yb, zt); T.tw.push(g);}
        for (let x = bx0 + 2.6; x < bx1 - 2.4; x += 2.1) for (const sd of [-1, 1]) bx('tdark', x, x + 1.4, yb + 1.95, yb + 2.7, zt + sd * 1.66 - .02, zt + sd * 1.66 + .02);   // 车窗
        for (const xd of [xa + .9, xb - 1.9]) for (const sd of [-1, 1]) {
          if (doorsOut) {bx('tdark', xd, xd + 1.0, yb + .3, yb + 2.55, zt + sd * 1.645 - .01, zt + sd * 1.645 + .01); doorsOut.push({x: xd + .5, sd, y: yb + 1.425, dirS: xd < (xa + xb) / 2 ? 1 : -1});}
          else bx('grey', xd, xd + 1.0, yb + .3, yb + 2.55, zt + sd * 1.66 - .025, zt + sd * 1.66 + .025);      // 车门
        }
        if (c === 2 || c === 5) {                                                         // 受电弓
          for (const t of [-1, 1]) T.grey.push(new THREE.BoxGeometry(2.2, .06, .06).rotateZ(t * .5).translate((xa + xb) / 2 + t * .9, ytop + .55, zt));
          bx('grey', (xa + xb) / 2 - .9, (xa + xb) / 2 + .9, ytop + 1.05, ytop + 1.1, zt - .6, zt + .6); bx('dark', (xa + xb) / 2 - 1.2, (xa + xb) / 2 + 1.2, ytop, ytop + .15, zt - .4, zt + .4);
        }
        bx(stripe, bx0, bx1, yb + 1.2, yb + 1.45, zt - 1.67, zt + 1.67);
        if (ti === 1) bx('tg', bx0, bx1, yb + 1.5, yb + 1.58, zt - 1.67, zt + 1.67);
        bx('dark', xa + 2, xb - 2, yr, yb, zt - 1.3, zt + 1.3);                           // 转向架、车底
        if (head) {                                                                       // 流线型车头
          const g = new THREE.BoxGeometry(nose, 3.6, 3.3, 4, 1, 1), pa = g.attributes.position, dir = c === 0 ? -1 : 1;
          for (let v = 0; v < pa.count; v++) {
            const t = (pa.getX(v) * dir + nose / 2) / nose;
            pa.setY(v, pa.getY(v) < 0 ? pa.getY(v) : pa.getY(v) * (1 - t * .85) - t * 1.2);
            pa.setZ(v, pa.getZ(v) * (1 - t * .45));
          }
          g.computeVertexNormals();
          T.tw.push(g.translate(c === 0 ? xa + nose / 2 : xb - nose / 2, yb + 1.8, zt));
          bx('tdark', c === 0 ? xa + nose - 2.6 : xb - nose + .4, c === 0 ? xa + nose - .4 : xb - nose + 2.6, yb + 2.4, yb + 3.1, zt - 1.2, zt + 1.2);   // 驾驶室窗
        }
        if (withColl) rect(xa, xb, zt - 1.7, zt + 1.7, yr - 1, yr + 6);
      }
    }
    // 停着的几列：每隔一条股道一列
    const parked = uniq.filter((z, i) => i % 2 === 0).slice(0, 3);
    const TM = {tw: M.tw.g, tdark: M.tdark.g, grey: M.grey.g, dark: M.dark.g, tb: M.tb.g, tr: M.tr.g, tg: M.tg.g};
    parked.forEach((zt, ti) => buildTrain(TM, zt, -CARS * CL / 2 + (ti - 1) * 12, ti, undefined, true));
    // 会动的一列：停在空着的股道上（没有空股道就不做）
    const free = uniq.filter(z => !parked.includes(z));
    if (free.length) {
      const zt = free[Math.floor(free.length / 2)], [wx, wz] = L2W(0, zt);
      const T2 = {tw: [], tdark: [], grey: [], dark: [], tb: [], tr: [], tg: []};
      const TD = [];
      buildTrain(T2, zt, -CARS * CL / 2, 0, ground(wx, wz) - gy + .52, false, TD);
      const grp = new THREE.Group();
      for (const k in T2) if (T2[k].length) {const me = new THREE.Mesh(mergeGeometries(T2[k].map(x => {x = x.index ? x.toNonIndexed() : x; if (x.attributes.uv) x.deleteAttribute('uv'); return x;})), M[k].m); me.castShadow = true; me.receiveShadow = true; grp.add(me);}
      root.add(grp);
      TRAIN.g = grp; TRAIN.zt = zt;
      const dg = new THREE.BoxGeometry(1.0, 2.25, .05);
      for (const d of TD) {d.m = new THREE.Mesh(dg, M.grey.m); d.m.position.set(d.x, d.y, zt + d.sd * 1.66); d.m.castShadow = true; grp.add(d.m);}
      // 这列车靠哪个站台、在哪一侧
      let best = null; for (const q of PL) {const e = Math.abs(Math.abs(zt - q.zc) - q.hw - 1.9); if (e < 3 && (!best || e < best.e)) best = {q, e};}
      TRAIN.doors = TD; TRAIN.PM = best && best.q; TRAIN.psd = best ? Math.sign(best.q.zc - zt) : 1;
    }
  }
  // ---- 站台电子屏（红字屏）：平时「欢迎乘车」，列车进站、停站、开车前各换一句（只写引导语，不编车次）----
  const LEDS = [];
  {
    const font = 'bold 74px "Microsoft YaHei","PingFang SC",sans-serif';
    const mkLed = () => {
      const [c, g] = cv(1024, 112), t = ctex(c, false);
      const m = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.0, roughness: .6});
      const draw = txt => {g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 1024, 112); g.fillStyle = '#ff3b24'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 512, 60); t.needsUpdate = true;};
      return {m, draw};
    };
    const live = mkLed(), still = mkLed();
    live.draw('欢迎乘车 · 注意安全'); still.draw('欢迎乘车 · 注意安全');
    for (const q of PL) {
      const lv = q === TRAIN.PM, yb = q.top + 3.3;
      for (const x of [-46, -16, 16, 46]) {
        if (x < q.x0 + 4 || x > q.x1 - 4) continue;
        box(M.dark, x - .06, x + .06, yb - .4, yb + .4, q.zc - 2.6, q.zc + 2.6);
        box(M.grey, x - .02, x + .02, yb + .4, q.top + 5.4, q.zc - .02, q.zc + .02);
        for (const sd of [-1, 1]) {const m = new THREE.Mesh(new THREE.PlaneGeometry(5, .55), lv ? live.m : still.m); m.position.set(x + sd * .07, yb, q.zc); m.rotation.y = sd * Math.PI / 2; root.add(m);}
      }
    }
    LEDS.push({draw: live.draw, st: -1});
  }
  // ---- 停站时上下车的旅客：先下后上（实例化的小人，每次进站重新排）----
  const PAX = [], NP = 48;
  let paxB = null, paxR = null;
  {
    const body = new THREE.BoxGeometry(.42, .6, .26).translate(0, 1.12, 0);
    const parts = [[.36, .82, .22, .41, '#2b2f38'], [.2, .24, .2, 1.56, '#d8b39a'], [.22, .09, .22, 1.69, '#1c1c1c']].map(([a, b, c_, y, col]) => {
      const gg = new THREE.BoxGeometry(a, b, c_).translate(0, y, 0).toNonIndexed(), cc = new THREE.Color(col), n = gg.attributes.position.count, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) cc.toArray(arr, i * 3);
      gg.setAttribute('color', new THREE.BufferAttribute(arr, 3)); gg.deleteAttribute('uv'); return gg;});
    paxB = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({roughness: .8}), NP);
    paxR = new THREE.InstancedMesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8}), NP);
    const SH = ['#f2f2f2', '#2f5fa8', '#c23b3b', '#3a3a3a', '#e3c35a', '#5c8f5a', '#8a6fb5', '#e08a3c'];
    for (let i = 0; i < NP; i++) paxB.setColorAt(i, new THREE.Color(SH[i % SH.length]));
    paxB.castShadow = paxR.castShadow = true; paxB.frustumCulled = paxR.frustumCulled = false;
    const z0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < NP; i++) {paxB.setMatrixAt(i, z0); paxR.setMatrixAt(i, z0);}
    root.add(paxB, paxR);
    ctx.onTod.push(o => {paxB.material.emissive = paxR.material.emissive = new THREE.Color(.2 * o.night, .2 * o.night, .2 * o.night);});
  }
  let rs = 11; const R2 = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  function paxSetup(IN) {
    PAX.length = 0;
    const q = TRAIN.PM, sd = TRAIN.psd; if (!q) return;
    const edge = TRAIN.zt + sd * 1.75, zin = TRAIN.zt + sd * .6;
    for (const d of TRAIN.doors) {
      if (d.sd !== sd || d.x < q.x0 + 3 || d.x > q.x1 - 3) continue;
      const nA = Math.floor(R2() * 3), nB = 1 + Math.floor(R2() * 3);
      for (let i = 0; i < nA && PAX.length < NP; i++) PAX.push({k: 0, a: [d.x + (R2() - .5) * .4, zin], b: [d.x + (R2() - .5) * 10, edge + sd * (3 + R2() * Math.max(1, 2 * q.hw - 5))], t0: IN + 4.5 + i * 1.4 + R2() * .5, sp: 1.1 + R2() * .3});
      for (let i = 0; i < nB && PAX.length < NP; i++) {const side = i % 2 ? 1 : -1; PAX.push({k: 1, a: [d.x + side * (1.1 + R2() * 1.6), edge + sd * (1.5 + R2() * 1.4)], b: [d.x + (R2() - .5) * .3, zin], t0: IN + 9.5 + i * 1.5 + R2() * 1.5, sp: 1.0 + R2() * .3});}
    }
  }
  const _pm = new THREE.Matrix4(), _pq = new THREE.Quaternion(), _pv = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
  function paxUpdate(t) {
    const q = TRAIN.PM; if (!q || !paxB) return;
    for (let i = 0; i < NP; i++) {
      const o = PAX[i];
      let vis = false, x = 0, z = 0, yaw = 0, bob = 0;
      if (o) {
        const dx = o.b[0] - o.a[0], dz = o.b[1] - o.a[1], L = Math.hypot(dx, dz), d = (t - o.t0) * o.sp, u = Math.max(0, Math.min(1, d / L));
        x = o.a[0] + dx * u; z = o.a[1] + dz * u;
        if (o.k === 1) {vis = d < L; yaw = d > 0 ? Math.atan2(dx, dz) : Math.atan2(0, -TRAIN.psd); if (d > 0) bob = Math.abs(Math.sin(d * 4.2)) * .04;}
        else {vis = d > 0 && d < L + 2.5; yaw = Math.atan2(dx, dz); if (d < L) bob = Math.abs(Math.sin(d * 4.2)) * .04;}
      }
      if (vis) _pm.compose(_pv.set(x, q.top + bob, z), _pq.setFromAxisAngle(_up, yaw), _one); else _pm.makeScale(0, 0, 0);
      paxB.setMatrixAt(i, _pm); paxR.setMatrixAt(i, _pm);
    }
    paxB.instanceMatrix.needsUpdate = paxR.instanceMatrix.needsUpdate = true;
  }

  // ---- 声音（WebAudio 现场合成，不用音频文件）：进站提示音、开车鸣笛、列车隆隆声、厅里的人声底噪、扶梯嗡嗡声；点「声音」才开 ----
  const SND = {ac: null, on: false};
  function sndInit() {
    const ac = new (window.AudioContext || window.webkitAudioContext)(); SND.ac = ac;
    const mg = ac.createGain(); mg.gain.value = .8; mg.connect(ac.destination); SND.mg = mg;
    const N = ac.sampleRate * 3, brown = ac.createBuffer(1, N, ac.sampleRate), white = ac.createBuffer(1, N, ac.sampleRate);
    {const a = brown.getChannelData(0), b = white.getChannelData(0); let l = 0; for (let i = 0; i < N; i++) {const w = Math.random() * 2 - 1; l = (l + .02 * w) / 1.02; a[i] = l * 3.5; b[i] = w;}}
    const bq = (type, f, Q = .7) => {const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b;};
    const loop = (buf, fs) => {const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; let n = src; for (const f of fs) {n.connect(f); n = f;} const g = ac.createGain(); g.gain.value = 0; n.connect(g); g.connect(mg); src.start(); return g;};
    SND.rumble = loop(brown, [bq('lowpass', 160)]);
    SND.hall = loop(white, [bq('bandpass', 420, .5), bq('lowpass', 1400)]);
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = 100; const lf = bq('lowpass', 300), hg = ac.createGain(); hg.gain.value = 0; o.connect(lf); lf.connect(hg); hg.connect(mg); o.start(); SND.hum = hg;
  }
  function chime(vol) {                                           // 「叮—咚—叮—咚」四声提示音
    if (!SND.on || vol < .01) return; const ac = SND.ac, t = ac.currentTime + .05;
    [659.3, 523.3, 587.3, 392.0].forEach((f, i) => {
      for (const [m, a] of [[1, 1], [2.01, .25], [3, .08]]) {
        const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; const t0 = t + i * .55;
        g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol * a * .35, t0 + .015); g.gain.exponentialRampToValueAtTime(.0001, t0 + 1.8);
        o.connect(g); g.connect(SND.mg); o.start(t0); o.stop(t0 + 1.9);
      }
    });
  }
  function horn(vol) {                                            // 动车开车前一声长鸣笛
    if (!SND.on || vol < .01) return; const ac = SND.ac, t = ac.currentTime + .05;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600; const g = ac.createGain(); lp.connect(g); g.connect(SND.mg);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * .22, t + .08); g.gain.setValueAtTime(vol * .22, t + 1.3); g.gain.exponentialRampToValueAtTime(.0001, t + 1.75);
    for (const f of [349.2, 440]) {const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(t); o.stop(t + 1.8);}
  }
  const setG = (g, v) => g && g.gain.setTargetAtTime(v, SND.ac.currentTime, .25);
  {
    const sb = document.getElementById('snd');
    if (sb) sb.addEventListener('click', () => {
      if (!SND.ac) sndInit();
      SND.on = !SND.on; sb.classList.toggle('on', SND.on);
      if (SND.on) SND.ac.resume(); else SND.ac.suspend();
    });
  }

  // ---- 立面上的红字站名「厦门站」（南、北两面；夜里亮）----
  {
    const [c, g] = cv(2048, 560);
    g.clearRect(0, 0, 2048, 560);
    g.fillStyle = '#d3262b'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 400px "Microsoft YaHei","PingFang SC","SimHei",sans-serif'; g.fillText('厦门站', 1024, 230);
    g.font = 'bold 64px "Microsoft YaHei",Arial,sans-serif'; g.fillText('XIAMEN RAILWAY STATION', 1024, 505);
    const t = ctex(c, false);
    const sm = new THREE.MeshStandardMaterial({map: t, transparent: true, alphaTest: .3, emissive: '#ff3a30', emissiveMap: t, emissiveIntensity: .15, roughness: .4});
    ctx.onTod.push(o => sm.emissiveIntensity = .15 + o.night * 1.4);
    for (const s of [1, -1]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 6), sm);
      m.position.set(0, 12.5, s * (D / 2 - .9)); if (s < 0) m.rotation.y = Math.PI;
      root.add(m);
    }
  }
  // 夜里：天花、电子屏、商铺、站台灯带亮起来
  ctx.onTod.push(o => {M.lamp.m.emissiveIntensity = .2 + o.night * 2.2; M.sky.m.emissiveIntensity = .55 + o.night * 1.1; M.led.m.emissiveIntensity = .5 + o.night * 1.2; M.shopg.m.emissiveIntensity = .35 + o.night * 1.2; for (const m of SIGNM) m.emissiveIntensity = .6 + o.night * 1.0;
    // 站里夜里是亮着灯的：其它材质按自身颜色补一层光（不用真灯，省性能）
    for (const k in MATS) if (!['lamp', 'sky', 'led', 'shopg'].includes(k)) {const m = MATS[k].m; m.emissive = m.color.clone().multiplyScalar(.28 * o.night);}
    for (const m of glMats) m.emissiveIntensity = .3 * o.night;});

  // ---- 合并加进场景 ----
  for (const k in MATS) {
    const {m, g} = MATS[k];
    if (!g.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(g.map(x => {x = x.index ? x.toNonIndexed() : x; if (x.attributes.uv) x.deleteAttribute('uv'); return x;})), m);
    mesh.castShadow = k !== 'glass' && k !== 'lamp'; mesh.receiveShadow = true;
    root.add(mesh);
  }
  // 盆栽棕榈：一截树干 + 一圈往下垂的叶片
  function palm(x, y, z) {
    M.bark.g.push(new THREE.CylinderGeometry(.14, .2, 2.4, 7).translate(x, y + 1.2, z));
    for (let k = 0; k < 9; k++) {const a = k / 9 * Math.PI * 2; M.plant.g.push(new THREE.BoxGeometry(1.9, .04, .42).translate(.95, 0, 0).rotateZ(-.45 - (k % 2) * .25).rotateY(a).translate(x, y + 2.4, z));}
  }
  // 文字牌子的画法：商铺招牌、站台号牌、大引导屏
  function textTex(w, h, bg, fg, lines) {
    const [c, g] = cv(w, h);
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(([t, size, y]) => {g.font = `bold ${size}px "Microsoft YaHei","PingFang SC",sans-serif`; g.fillText(t, w / 2, y);});
    return ctex(c, false);
  }
  function plane(t, w, h, x, y, z, ry) {
    const m = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, side: THREE.DoubleSide});
    SIGNM.push(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; root.add(p); return p;
  }
  function shopSign(x, y, z, s, txt) {plane(textTex(512, 96, '#ffffff', '#1f4e8c', [[txt, 60, 50]]), 6, 1.1, x, y, z, s > 0 ? -Math.PI / 2 : Math.PI / 2);}
  function platSign(x, y, z, txt) {plane(textTex(384, 128, '#ffffff', '#1d1d1d', [[txt, 76, 66]]), 2.4, .8, x, y, z, Math.PI / 2); box(M.grey, x - .02, x + .02, y + .4, y + 1.2, z - .02, z + .02);}
  function bigBoard(x, y, z, a, b2, flip) {
    const t = textTex(1024, 320, '#0d2a5c', '#ffffff', [[a, 96, 110], [b2, 62, 230]]);
    plane(t, 16, 5, x, y, z + (flip ? .2 : -.2), flip ? 0 : Math.PI);
    box(M.dark, x - 8.2, x + 8.2, y - 2.7, y + 2.7, z - .15, z + .15);
  }
  // 门口两块电子屏的画法
  function signBoard(x, y, z, txt) {
    const [c, g] = cv(512, 128);
    g.fillStyle = '#111'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#ff9a2a'; g.font = 'bold 72px "Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 66);
    const t = ctex(c, false);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, .9), new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .9}));
    m.position.set(x, y, z); m.rotation.y = -Math.PI / 2; root.add(m);
    box(M.dark, x - .05, x + .05, y - .5, y + .5, z - 1.85, z + 1.85);
  }

  // ---- 旅客：走动的人用街道模块的行人（给它路线，坡道、楼梯每个点有自己的高度）；坐着候车、排队检票的人直接摆 ----
  {
    const W_ = (lx, lz) => L2W(lx, lz), PP = ctx.pedPaths = ctx.pedPaths || [];
    const path = (pts, w, n) => PP.push({p: pts.map(([a, b]) => W_(a, b)), ys: pts.map(q => gy + (q[2] || 0) + .02), w, n});
    for (const s of [1, -1]) {
      const zr0 = s > 0 ? zb : za, zr1 = zr0 + s * 26;
      for (const xr of [-12.5, 12.5]) path([[0, s * (D / 2 - 3), 0], [xr * .4, s * (D / 2 - 12), 0], [xr, zr1, 0], [xr, zr0, DECK], [xr * .8, zr0 - s * 4, DECK], [xr * .8, 0, DECK]], .9, 3);
    }
    for (const x of [-10, 10]) path([[x, za + 3, DECK], [x, zb - 3, DECK]], 1.2, 3);
    for (const x of [-(XI - 1.5), XI - 1.5]) path([[x, za + 3, DECK], [x, zb - 3, DECK]], 1.0, 2);
    for (const h of holes) {const zc = (h.z0 + h.zm) / 2; path([[-16, zc, DECK], [-SX, zc, DECK], [SX, zc, h.p.top], [SX + 25, zc, h.p.top]], .6, 1);}
    for (const p of PL) path([[p.x0 + 6, p.zc, p.top], [p.x1 - 6, p.zc, p.top]], Math.max(.4, p.hw - 1.4), 2);
    // 坐着、站着排队的人：方块小人（和街上行人一个风格），顶点色合并成一个网格
    const pos = [], col = [], C3 = new THREE.Color();
    const SHIRT = ['#c0392b', '#2e86c1', '#f4f6f6', '#27ae60', '#f1c40f', '#8e44ad', '#34495e', '#e67e22', '#d5d8dc', '#1abc9c'], PANT = ['#1b2631', '#2c3e50', '#566573', '#7d6608', '#17202a'], SKIN = ['#e0b896', '#d1a17a', '#c68e64'];
    const bxc = (x0, x1, y0, y1, z0, z1, c) => {const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed(); const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) pos.push(a[i]); C3.set(c); for (let i = 0; i < a.length / 3; i++) col.push(C3.r, C3.g, C3.b);};
    let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, pk = a => a[Math.floor(R() * a.length)];
    const seated = (x, zs, fz) => {                     // fz：脸朝 +z 还是 -z
      const y = DECK + .48, sh = pk(SHIRT), pa = pk(PANT), sk = pk(SKIN);
      bxc(x - .2, x + .2, y, y + .14, zs - .05 * fz, zs + .4 * fz, pa);        // 大腿
      bxc(x - .19, x + .19, DECK, y, zs + .34 * fz, zs + .46 * fz, pa);        // 小腿
      bxc(x - .21, x + .21, y + .1, y + .66, zs - .12, zs + .12, sh);          // 上身
      bxc(x - .1, x + .1, y + .68, y + .92, zs - .1, zs + .1, sk);             // 头
      bxc(x - .11, x + .11, y + .86, y + .95, zs - .11, zs + .11, '#1c1c1c');  // 头发
    };
    const standing = (x, z) => {
      const sh = pk(SHIRT), pa = pk(PANT), sk = pk(SKIN);
      bxc(x - .18, x + .18, DECK, DECK + .82, z - .1, z + .1, pa); bxc(x - .21, x + .21, DECK + .82, DECK + 1.42, z - .12, z + .12, sh);
      bxc(x - .1, x + .1, DECK + 1.44, DECK + 1.68, z - .1, z + .1, sk); bxc(x - .11, x + .11, DECK + 1.62, DECK + 1.71, z - .11, z + .11, '#1c1c1c');
    };
    for (const [z0, z1] of bands) for (let z = z0 + 1.2; z < z1 - 1.4; z += 3.6)
      for (const [xa, xb] of [[-XI + 3, -12], [12, XI - 3]]) for (let x = xa; x < xb - 2; x += 8.4) {
        const xe = Math.min(x + 7.6, xb);
        for (const [zs, dir] of [[z, -1], [z + .9, 1]]) for (let q = x + .35; q < xe - .3; q += .62) if (R() < .16) seated(q, zs, -dir);
      }
    for (const h of holes) for (let k = 0; k < 7; k++) for (const dz of [-.6, .6]) if (R() < .8) standing(-SX - 4.6 - k * .75, (h.z0 + h.z1) / 2 + dz);   // 检票口前排队
    if (pos.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      const pm = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8});
      ctx.onTod.push(o => {pm.emissive = new THREE.Color(.22 * o.night, .22 * o.night, .22 * o.night);});
      const me = new THREE.Mesh(g, pm); me.castShadow = true; root.add(me);
    }
  }
  // 南北站前广场：花岗岩铺装（实景是一大片硬地广场）
  for (const s of [1, -1]) {
    const ring = [[-70, s * (D / 2 - 1)], [70, s * (D / 2 - 1)], [70, s * (D / 2 + 60)], [-70, s * (D / 2 + 60)]].map(([a, b]) => L2W(a, b));
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of ring) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
    ctx.plazas.push({rings: [ring], ch: 'foot', clear: true, bb: [x0, z0, x1, z1]});
  }
  // 落脚点：南广场大门外，面朝站房
  const [sx, sz] = L2W(0, D / 2 + 30);
  const spot = {name: '厦门站', sub: '走进站房 · 上二楼候车厅 · 楼梯下站台', x: sx, z: sz, yaw: Math.atan2(cx - sx, cz - sz)};
  const k = ctx.spots.findIndex(s => s.name === '厦门站');
  if (k >= 0) ctx.spots[k] = spot; else ctx.spots.push(spot);
  console.log('厦门站：站台', PL.length, '楼梯口', holes.length);
  // 自动门：人（或镜头焦点）走到门前 6 米内，门扇往两边滑开
  function update(dt, p) {
    if (p && Math.hypot(p.x - cx, p.z - cz) < 260) escUpdate(dt);
    if (TRAIN.g) {
      const T = TRAIN, IN = 24, DW = 35, OUT = 24, GAP = 30, CY = IN + DW + OUT + GAP, FAR = 330;
      T.t = (T.t + dt) % CY;
      let x, vis = true;
      if (T.t < IN) {const u = T.t / IN; x = FAR * (1 - u) * (1 - u);}            // 减速进站
      else if (T.t < IN + DW) x = 0;                                              // 停站
      else if (T.t < IN + DW + OUT) {const u = (T.t - IN - DW) / OUT; x = -FAR * u * u;}   // 加速出站
      else {x = FAR; vis = false;}
      const vx = Math.abs(x - (T.px ?? x)) / Math.max(dt, 1e-3); T.px = x;
      T.g.position.x = x; T.g.visible = vis;
      const ph = T.t < IN ? 1 : T.t < IN + DW ? 2 : T.t < IN + DW + OUT ? 3 : 0, td = T.t - IN;
      // 车门：停稳 2 秒后开，开车前 5 秒关
      const cl = v => Math.max(0, Math.min(1, v)), op = ph === 2 ? Math.min(cl((td - 2) / 1.6), cl((DW - 5 - td) / 1.6)) : 0;
      if (T.doors) for (const d of T.doors) if (d.sd === T.psd) {d.m.position.z = T.zt + d.sd * (1.66 + .1 * cl(op * 4)); d.m.position.x = d.x + d.dirS * 1.02 * op;}
      T.op = op; T.ph = ph;
      // 电子屏：0 平时 / 1 进站 / 2 停站 / 3 即将开车 / 4 出站
      const st = ph === 1 ? 1 : ph === 2 ? (td > DW - 7 ? 3 : 2) : ph === 3 ? 4 : 0;
      const pd = p ? Math.hypot(p.x - cx, p.z - cz) : 1e9, inSt = p && pd < 140;
      let dTrain = 1e9; if (p) {const [tx, tz] = L2W(x, T.zt); dTrain = Math.hypot(p.x - tx, p.z - tz);}
      for (const L of LEDS) if (L.st !== st) {
        L.st = st; L.draw(['欢迎乘车 · 注意安全', '列车进站 请站在安全线以内', '列车停稳 请先下后上', '列车即将开车 请勿上下车', '列车出站 请远离站台边缘'][st]);
        if (SND.on && p) {
          if (st === 1 || st === 3) chime(inSt ? 1 : cl(1 - (pd - 140) / 250));
          if (st === 4) horn(cl(1 - dTrain / 400));
        }
      }
      if (ph === 1 && (T.lastPh ?? 0) !== 1) paxSetup(IN);
      T.lastPh = ph;
      if (p && pd < 260) paxUpdate(T.t);
      // 列车隆隆声：车速越快越响，离得越近越响；停站时留一点空调、电机声
      if (SND.on) setG(SND.rumble, vis && p ? (.08 + Math.min(1, vx / 25) * .9) * cl(1 - dTrain / 260) ** 2 * .8 : 0);
    }
    if (SND.on) {
      let hall = 0, hum = 0;
      if (p) {
        const [lx, lz] = W2L(p.x, p.z);
        if (Math.abs(lx) < WD / 2 && Math.abs(lz) < D / 2) hall = p.y - gy > DECK - 1 ? .09 : .06;
        for (const e of ESC) {const mx = (e.P[1][0] + e.P[2][0]) / 2, mz = (e.P[1][1] + e.P[2][1]) / 2, dd = Math.hypot(lx - mx, lz - mz); if (dd < 16) hum = Math.max(hum, (1 - dd / 16) * .05);}
      }
      setG(SND.hall, hall); setG(SND.hum, hum);
    }
    if (!p || Math.hypot(p.x - cx, p.z - cz) > 160) return;
    const [lx, lz] = W2L(p.x, p.z);
    for (const d of DOORS) {
      const near = Math.abs(lx - d.x) < 3.5 && Math.abs(lz - d.z) < 6 && Math.abs(p.y - gy) < 4;
      d.open += ((near ? 1 : 0) - d.open) * Math.min(1, dt * 4);
      d.leaf.position.x = d.cx0 + d.side * d.open * 1.75;
    }
    // 检票闸机：人走进通道就转开；没人时也隔一会儿开一下（有旅客在刷证进站）
    const ply = p.y - gy;
    for (const ln of LANES) {
      const me = Math.abs(lx - GX) < 2.6 && Math.abs(lz - ln.zc) < .5 && Math.abs(ply - DECK) < 2;
      ln.cd -= dt; if (ln.cd < 0) {ln.hold = 1.8; ln.cd = 4 + Math.random() * 9;}
      ln.hold -= dt;
      ln.open += (((me || ln.hold > 0) ? 1 : 0) - ln.open) * Math.min(1, dt * 6);
      for (const [piv, sd] of ln.fl) piv.rotation.y = -sd * ln.open * Math.PI / 2;
    }
  }
  // ===================== 合并（地编 v=385）：生图建模测到站房这里每帧两百多次绘制 =====================
  // 1) 静态文字牌（商铺招牌、站台号牌、大引导屏……几十块，各一张画布、各一个材质）→ 拼成一张图集、合成一个网格
  {const signs = root.children.filter(o => o.isMesh && SIGNM.includes(o.material) && o.material.map && o.material.map.image && o.geometry.attributes.uv);
    if (signs.length > 1) {
      const items = signs.map(o => ({o, img: o.material.map.image, w: o.material.map.image.width, h: o.material.map.image.height})).sort((a, b) => b.h - a.h);
      const AW = 2048; let x = 0, y = 0, row = 0; for (const it of items) {if (x + it.w > AW) {x = 0; y += row; row = 0;} it.x = x; it.y = y; x += it.w; row = Math.max(row, it.h);}   // 按高度排好、一行行往下码
      const AH = THREE.MathUtils.ceilPowerOfTwo(y + row), [c, g] = cv(AW, AH); for (const it of items) g.drawImage(it.img, it.x, it.y);
      const t = ctex(c, false), am = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, side: THREE.DoubleSide});
      const geos = items.map(it => {it.o.updateMatrix(); let gg = it.o.geometry.clone().applyMatrix4(it.o.matrix); gg = gg.index ? gg.toNonIndexed() : gg; const uv = gg.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (it.x + uv.getX(k) * it.w) / AW, 1 - (it.y + (1 - uv.getY(k)) * it.h) / AH);   // 画布贴图 flipY：v=1 是画布顶上
        root.remove(it.o); return gg;});
      const sm = new THREE.Mesh(mergeGeometries(geos), am); sm.receiveShadow = true; root.add(sm); SIGNM.length = 0; SIGNM.push(am);}}
  // 1b) 其它挂在站房下、材质相同、不会动的网格（站台上一排排电子屏只用「在播 / 静止」两个材质，画布内容会刷新、位置不动）→ 按材质合并
  {const by = new Map(); for (const o of root.children) {if (!o.isMesh || o.isInstancedMesh || !o.visible || DOORS.some(d => d.leaf === o)) continue; let a = by.get(o.material); if (!a) by.set(o.material, a = []); a.push(o);}
    for (const [m, arr] of by) {if (arr.length < 2) continue; const key = Object.keys(arr[0].geometry.attributes).sort().join();
      if (arr.some(o => Object.keys(o.geometry.attributes).sort().join() !== key)) continue;
      const geos = arr.map(o => {o.updateMatrix(); const gg = o.geometry.clone().applyMatrix4(o.matrix); root.remove(o); return gg.index ? gg.toNonIndexed() : gg;});
      const me = new THREE.Mesh(mergeGeometries(geos), m); me.castShadow = arr[0].castShadow; me.receiveShadow = arr[0].receiveShadow; root.add(me);}}
  // 2) 会动的小件（大门自动玻璃门、检票闸机门片、停着那列车的车门）：原来一片一个网格 → 每类一个实例网格；原网格留着当骨架跑动画（不画），每帧把位置抄给实例
  const INST = [];
  const inst = (list, geo, mat, parent, mfn, shadow = true) => {if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); im.castShadow = shadow; im.receiveShadow = true; im.frustumCulled = false; parent.add(im); INST.push({im, list, mfn}); for (const o of list) o.visible = false;};
  inst(DOORS.map(d => d.leaf), DOORS.length ? DOORS[0].leaf.geometry : null, doorM, root, o => (o.updateMatrix(), o.matrix), false);
  {const FL = []; for (const ln of LANES) for (const [piv, sd] of ln.fl) {const me = piv.children[0]; me.geometry.computeBoundingBox(); const b = me.geometry.boundingBox; FL.push({piv, me, sc: new THREE.Matrix4().makeScale(1, 1, sd * (b.max.z - b.min.z))});}
    const fg = new THREE.BoxGeometry(.03, .62, 1).translate(0, 0, -.5), m4 = new THREE.Matrix4();
    inst(FL.map(f => f.me), fg, flapM, root, (o, i) => (FL[i].piv.updateMatrix(), m4.multiplyMatrices(FL[i].piv.matrix, FL[i].sc)), false);}
  if (TRAIN.g && TRAIN.doors && TRAIN.doors.length) inst(TRAIN.doors.map(d => d.m), TRAIN.doors[0].m.geometry, M.grey.m, TRAIN.g, o => (o.updateMatrix(), o.matrix));
  const syncInst = () => {for (const {im, list, mfn} of INST) {list.forEach((o, i) => im.setMatrixAt(i, mfn(o, i))); im.instanceMatrix.needsUpdate = true;}};
  syncInst();
  const update0 = update;
  return {L2W, W2L, root, PL, holes, update: (...a) => {update0(...a); syncInst();}, TRAIN, ESC, LANES, SND};
}
