import {zhongPass} from './zhongpark_plan.js?v=1012';
// 湖岸（地编 12-13，总策划转用户：城里的水和陆地界限要明显）
// 沿 data/lake_edge.json（tools/v2/lake_edge.py 生成，和 shore.json、city.js 湖面同一份岸线）每 4 米一小段砌：
//   石砌护岸：从岸顶砌到水下 1.2 米；浅色花岗岩压顶 0.45 米；岸边步道（让开马路和楼，最宽 3 米）；
//   栏杆：离岸 0.25 米、高 0.95 米，立柱用单片面（省三角面）；
//   贴岸水线：水面上一圈 1.4 米宽、由浅到透明的白边，夜里微微发亮，白天、黄昏、夜里都看得出岸线。
//   夜里湖面、海面压暗一档（?oldwaternight 回旧版）
// 地编 12-13 二补（总策划：用户截图那片是沙坡尾避风坞，属于海、夜里水岸分不清；城区海岸夜里也要分得清）：
//   沙坡尾：xmmarks.js 已有花岗岩驳岸、栏杆、渔船，这里不再叠护岸（会和驳岸箱体打架），只加贴岸水线、驳岸边浅色压顶、
//     系船柱、一排路灯（灯登记进灯光图 ctx.lights，水面映得出灯光倒影）；
//   城区海岸（W.coast，和 landmarks.js 海堤同一套 4 米切分）：海堤顶一道浅色压顶 + 海面贴岸 2.5 米的浅色水线。
//   压顶、步道夜里带一点自发光（被路灯照着的意思），夜里能分清哪是水哪是岸。
// 按 512 米一格分组：护岸、压顶 1600 米内画，水线 1200 米内，栏杆、灯、系船柱 700 米内。?oldlake 不加载
import {mergeGeometries as mergeG} from 'three/addons/utils/BufferGeometryUtils.js';
export async function makeLakeEdge(ctx, lakeMat) {
  if (/[?&]oldlake\b/.test(location.search)) return null;
  const {THREE: T, ground, img, scene, U} = ctx;
  const SPW = ctx.W && ctx.W.lmk && ctx.W.lmk.shapowei, spwLamps = [], spwPosts = [];
  if (SPW) {   // 驳岸算法照 xmmarks.js：ring 外侧是岸，驳岸顶 top，栏杆离边 0.25 米、2.2 米一根
    const ring = SPW.ring, n = ring.length, lvl = SPW.lvl ?? .25; let area = 0;
    for (let i = 0; i < n; i++) {const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % n]; area += x0 * z1 - x1 * z0;}
    const sg = Math.sign(area) || 1;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % n], L_ = Math.hypot(x1 - x0, z1 - z0); if (L_ < .5) continue;
      const ux = (x1 - x0) / L_, uz = (z1 - z0) / L_, ox = uz * sg, oz = -ux * sg;
      const top = Math.max(lvl + 1.4, Math.min(ground(x0 + ox * 6, z0 + oz * 6), ground(x1 + ox * 6, z1 + oz * 6))) + .05;
      spwPosts.push([x0, z0, x1, z1, ox, oz, top, lvl]);
      spwPosts[spwPosts.length - 1].push(i, ux, uz);
    }
  }
  const spwNear = (x, z) => spwPosts.some(([x0, z0, x1, z1]) => {const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / L2)); return Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < 10;});
  const D = await fetch('data/lake_edge.json?v=1012').then(r => r.json()).catch(() => null);
  if (!D) return null;
  // 沙坡尾路灯、系船柱的位置由 lake_edge.py 算好（楼压着驳岸的地方不放）：[边号, 沿边距离]
  if (SPW && D.spw) {
    const byI = new Map(spwPosts.map(q => [q[8], q]));
    for (const [kind, arr] of [['l', D.spw.l], ['b', D.spw.b]]) for (const [i, d] of arr) {
      const q = byI.get(i); if (!q) continue; const [x0, z0, , , ox, oz, top, , , ux, uz] = q, o = kind === 'l' ? 1.3 : .12, x = x0 + ux * d + ox * o, z = z0 + uz * d + oz * o;
      spwLamps.push([kind, x, top, z, Math.atan2(-ox, -oz)]);
      if (kind === 'l') (ctx.lights = ctx.lights || []).push([x - ox * 1.5, z - oz * 1.5, 12, '255,200,130', .45]);   // 灯光图：水面映出灯影
    }
  }
  const WMAP = {4: 3, 3: 2, 2: 1.2, 1: .6, 0: 0};
  const CELL = 512, cells = new Map();
  const cellOf = (x, z) => {const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, c = {x: (Math.floor(x / CELL) + .5) * CELL, z: (Math.floor(z / CELL) + .5) * CELL, wall: [], wuv: [], top: [], tuv: [], tcol: [], rail: [], rcol: [], line: [], lcol: []}); return c;};
  const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
  // 贴岸水线：岸边 a 不透明 → w 米外透明（n 指向岸上）
  const line = (C, x0, z0, x1, z1, nx, nz, y, w, a) => {quad(C.line, [x0, y, z0], [x1, y, z1], [x1 - nx * w, y, z1 - nz * w], [x0 - nx * w, y, z0 - nz * w]); for (const t of [a, a, 0, a, 0, 0]) C.lcol.push(.9, .95, .96, t);};
  // 平的一条压顶带（a→b，n 方向），带 uv 和颜色
  const flat = (C, x0, z0, x1, z1, nx, nz, a, b, y0, y1, col) => {
    quad(C.top, [x0 + nx * a, y0, z0 + nz * a], [x1 + nx * a, y1, z1 + nz * a], [x1 + nx * b, y1, z1 + nz * b], [x0 + nx * b, y0, z0 + nz * b]);
    const P = [[x0 + nx * a, z0 + nz * a], [x1 + nx * a, z1 + nz * a], [x1 + nx * b, z1 + nz * b], [x0 + nx * b, z0 + nz * b]];
    for (const i of [0, 1, 2, 0, 2, 3]) {C.tuv.push(P[i][0] / 1.6, P[i][1] / 1.6); C.tcol.push(...col);}};
  // 竖的一条（压顶朝水的侧面）
  const face = (C, x0, z0, x1, z1, ya0, ya1, yb0, yb1, col) => {quad(C.top, [x0, ya0, z0], [x1, ya1, z1], [x1, yb1, z1], [x0, yb0, z0]); C.tuv.push(0, 0, .3, 0, .3, .2, 0, 0, .3, .2, 0, .2); for (let i = 0; i < 6; i++) C.tcol.push(...col);};
  const COPE = [.93, .91, .87], WALK = [.8, .77, .72], POST = [.24, .26, .28], BAR = [.86, .86, .83];
  const isSpw = lk => SPW && lk.r[0] && Math.hypot(lk.r[0].p[0][0] - SPW.ring[0][0], lk.r[0].p[0][1] - SPW.ring[0][1]) < 1;
  for (const lk of D.lakes) {
    // 菽庄园内池岸由园林模块逐段贴地，不再叠加通用挡墙。
    if(ctx.W?.lmk?.shuzhuang && lk.r[0]?.p[0]?.[0]===-2613.6 && lk.r[0].p[0][1]===122.4) continue;
    const spw = isSpw(lk);
    const wy = lk.wl < 3 ? Math.min(lk.wl, 1.4) : lk.wl, bot = wy - 1.2;
    for (const rg of lk.r) {
      const p = rg.p, n = p.length, ws = rg.w, side = rg.s; let q = 0;
      for (let k = 0; k < n; k++) {
        const [ax, az] = p[k], [bx, bz] = p[(k + 1) % n], L = Math.hypot(bx - ax, bz - az);
        const m = L > 1e-6 ? Math.max(1, Math.ceil(L / 4)) : 0; if (!m) continue;
        const nx = -(bz - az) / L * side, nz = (bx - ax) / L * side, tx = (bx - ax) / L, tz = (bz - az) / L;
        for (let s = 0; s < m; s++, q++) {
          const ch = ws[q]; if (ch === '-' || ch === undefined) continue;
          const x0 = ax + (bx - ax) * s / m, z0 = az + (bz - az) * s / m, x1 = ax + (bx - ax) * (s + 1) / m, z1 = az + (bz - az) * (s + 1) / m, sl = L / m;
          const t0 = Math.min(wy + 6, Math.max(wy + .35, ground(x0 + nx * 2, z0 + nz * 2))), t1 = Math.min(wy + 6, Math.max(wy + .35, ground(x1 + nx * 2, z1 + nz * 2)));
          const C = cellOf((x0 + x1) / 2, (z0 + z1) / 2), u0 = q * 4 % 64, u1 = u0 + sl;
          if (spw) {line(C, x0, z0, x1, z1, nx, nz, wy + .015, 2.4, .7); continue;}   // 沙坡尾：驳岸归 xmmarks.js，这里只画水线
          // 护岸立面（朝水）
          quad(C.wall, [x0, bot, z0], [x1, bot, z1], [x1, t1 + .08, z1], [x0, t0 + .08, z0]);
          C.wuv.push(u0 / 2.5, bot / 2.5, u1 / 2.5, bot / 2.5, u1 / 2.5, (t1 + .08) / 2.5, u0 / 2.5, bot / 2.5, u1 / 2.5, (t1 + .08) / 2.5, u0 / 2.5, (t0 + .08) / 2.5);
          // 压顶 0.45 米 + 步道
          const w = WMAP[ch] ?? 0;
          const band = (a, b, y0, y1, col) => {
            quad(C.top, [x0 + nx * a, y0, z0 + nz * a], [x1 + nx * a, y1, z1 + nz * a], [x1 + nx * b, y1, z1 + nz * b], [x0 + nx * b, y0, z0 + nz * b]);
            const P = [[x0 + nx * a, z0 + nz * a], [x1 + nx * a, z1 + nz * a], [x1 + nx * b, z1 + nz * b], [x0 + nx * b, z0 + nz * b]];
            for (const i of [0, 1, 2, 0, 2, 3]) {C.tuv.push(P[i][0] / 1.6, P[i][1] / 1.6); C.tcol.push(...col);}
          };
          band(0, .45, t0 + .08, t1 + .08, COPE);
          if (w > .45) band(.45, w, t0 + .03, t1 + .03, WALK);
          if(zhongPass(x0,z0,x1,z1)) continue;
          // 栏杆：两道横杆（竖片）+ 每小段起点一根立柱（朝外的单片）
          const ox = nx * .25, oz = nz * .25;
          const bar = (y, h) => {quad(C.rail, [x0 + ox, t0 + .08 + y, z0 + oz], [x1 + ox, t1 + .08 + y, z1 + oz], [x1 + ox, t1 + .08 + y + h, z1 + oz], [x0 + ox, t0 + .08 + y + h, z0 + oz]); for (let i = 0; i < 6; i++) C.rcol.push(...BAR);};
          bar(.88, .07); bar(.45, .04);
          for (const f of sl > 3 ? [0, .5] : [0]) {
            const px = x0 + (x1 - x0) * f + ox, pz = z0 + (z1 - z0) * f + oz, py = t0 + (t1 - t0) * f + .08;
            quad(C.rail, [px - tx * .03, py, pz - tz * .03], [px + tx * .03, py, pz + tz * .03], [px + tx * .03, py + .95, pz + tz * .03], [px - tx * .03, py + .95, pz - tz * .03]);
            for (let i = 0; i < 6; i++) C.rcol.push(...POST);
          }
          line(C, x0, z0, x1, z1, nx, nz, wy + .015, 1.4, .55);
        }
      }
    }
  }
  // 沙坡尾驳岸边：0.6 米浅色压顶（盖在 xmmarks 驳岸箱体顶上 1 厘米）+ 朝水侧面
  for (const [x0, z0, x1, z1, ox, oz, top] of spwPosts) {
    const C = cellOf((x0 + x1) / 2, (z0 + z1) / 2);
    flat(C, x0 - ox * .05, z0 - oz * .05, x1 - ox * .05, z1 - oz * .05, ox, oz, 0, .65, top + .012, top + .012, COPE);
    face(C, x0 - ox * .05, z0 - oz * .05, x1 - ox * .05, z1 - oz * .05, top + .012, top + .012, top - .3, top - .3, COPE);
  }
  // 城区海岸：海堤顶压顶 + 海面水线。切分、高度和 landmarks.js 海堤一样（陆地在 (dz, −dx) 一侧，墙顶 y0 + 0.3）
  for (const coast of ctx.W ? ctx.W.coast || [] : []) for (let k = 0; k < coast.length - 1; k++) {
    const [ax, az] = coast[k], [bx, bz] = coast[k + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1e-6) continue;
    const m = Math.max(1, Math.ceil(L / 4)), nx = (bz - az) / L, nz = -(bx - ax) / L;
    for (let s = 0; s < m; s++) {
      const x0 = ax + (bx - ax) * s / m, z0 = az + (bz - az) * s / m, x1 = ax + (bx - ax) * (s + 1) / m, z1 = az + (bz - az) * (s + 1) / m;
      const y0 = Math.max(1.1, ground(x0, z0)), y1 = Math.max(1.1, ground(x1, z1)); if (y0 > 6 || y1 > 6) continue;
      if (SPW && Math.hypot((x0 + x1) / 2 + 790, (z0 + z1) / 2 - 140) < 200 && spwNear((x0 + x1) / 2, (z0 + z1) / 2)) continue;   // 沙坡尾那段归上面
      const C = cellOf((x0 + x1) / 2, (z0 + z1) / 2);
      // 压顶也须让开栈道，否则门口会多出一道悬在脚边的石槛。
      if(ctx.walkCut?.(x0,z0,x1,z1)||ctx.refine?.quay((x0+x1)/2,(z0+z1)/2))continue;
      flat(C, x0, z0, x1, z1, nx, nz, -.3, .5, y0 + .32, y1 + .32, COPE);
      face(C, x0 - nx * .3, z0 - nz * .3, x1 - nx * .3, z1 - nz * .3, y0 + .32, y1 + .32, y0 - .1, y1 - .1, COPE);
      face(C, x0 + nx * .5, z0 + nz * .5, x1 + nx * .5, z1 + nz * .5, y0 + .32, y1 + .32, y0, y1, COPE);
      line(C, x0, z0, x1, z1, nx, nz, .03, 2.6, .5);
    }
  }
  const wallMat = new T.MeshStandardMaterial({map: img('seaworn_stone_tiles'), color: '#b4ada2', roughness: .92, side: T.DoubleSide});
  const topMat = new T.MeshStandardMaterial({map: img('granite_tile'), vertexColors: true, roughness: .72, emissive: '#b8b0a2', emissiveIntensity: 0});
  const railMat = new T.MeshStandardMaterial({vertexColors: true, roughness: .5, metalness: .3, side: T.DoubleSide});
  const lineMat = new T.MeshLambertMaterial({vertexColors: true, transparent: true, depthWrite: false, emissive: '#7f97a3', emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const geo = (pos, uv, col, cs) => {
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new T.Float32BufferAttribute(col, cs));
    g.computeVertexNormals(); return g;
  };
  const groups = [];
  for (const C of cells.values()) {
    if (!C.wall.length) continue;
    const near = new T.Group(), mid = new T.Group(), far = new T.Group();
    const wall = new T.Mesh(geo(C.wall, C.wuv), wallMat), top = new T.Mesh(geo(C.top, C.tuv, C.tcol, 3), topMat);
    wall.receiveShadow = top.receiveShadow = true; far.add(wall, top);
    const line = new T.Mesh(geo(C.line, null, C.lcol, 4), lineMat); line.renderOrder = 2; mid.add(line);
    near.add(new T.Mesh(geo(C.rail, null, C.rcol, 3), railMat));
    for (const g of [near, mid, far]) {g.userData.lakeEdge = true; scene.add(g);}
    groups.push({x: C.x, z: C.z, near, mid, far});
  }
  // 地编 12-18（总策划：减内存）：拼网格用的普通数组和 lake_edge.json 读进来的数据，建完就清——下面每帧的 onFrame 跟它们在同一个作用域里，不清会被闭包一直攥着（约 80 MB）。?oldlakemem 退回
  if (!/[?&]oldlakemem\b/.test(location.search)) {cells.clear(); for (const k of Object.keys(D)) D[k] = null;}
  // 夜里水比地暗一档：水面着色器（main.js waterMat）外面串一层，压暗漫反射和天光反射，灯光倒影不动
  const nightWater = m => {if (!m || m.userData.nightDark) return; m.userData.nightDark = true; const ob = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {ob.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=mix(1.,.78,uNight);reflectedLight.indirectDiffuse*=mix(1.,.5,uNight);reflectedLight.directDiffuse*=mix(1.,.5,uNight);');};
    m.needsUpdate = true;};
  if (!/[?&]oldwaternight\b/.test(location.search)) nightWater(lakeMat);
  // 沙坡尾的路灯（灯杆 + 灯头）和系船柱：实例化，700 米内画
  let spwG = null, headMat = null;
  if (spwLamps.length) {
    spwG = new T.Group(); spwG.userData.lakeEdge = true;
    const L = spwLamps.filter(a => a[0] === 'l'), B = spwLamps.filter(a => a[0] === 'b'), M = new T.Matrix4();
    const pole = new T.CylinderGeometry(.06, .09, 4.2, 6).translate(0, 2.1, 0);
    const arm = new T.BoxGeometry(.06, .06, .7).translate(0, 4.15, .3);
    const pm = new T.InstancedMesh(mergeG([pole, arm]), new T.MeshStandardMaterial({color: '#2c3236', roughness: .5, metalness: .5}), L.length);
    headMat = new T.MeshStandardMaterial({color: '#fff4dc', emissive: '#ffc77a', emissiveIntensity: 0, roughness: .4});
    const hm = new T.InstancedMesh(new T.BoxGeometry(.32, .2, .46).translate(0, 4.05, .62), headMat, L.length);
    L.forEach(([, x, y, z, a], i) => {M.makeRotationY(a).setPosition(x, y, z); pm.setMatrixAt(i, M); hm.setMatrixAt(i, M);});
    const bg = new T.CylinderGeometry(.11, .14, .42, 8).translate(0, .21, 0), bc = new T.CylinderGeometry(.17, .17, .06, 8).translate(0, .45, 0);
    const bm = new T.InstancedMesh(mergeG([bg, bc]), new T.MeshStandardMaterial({color: '#1f2326', roughness: .55, metalness: .4}), B.length);
    B.forEach(([, x, y, z], i) => {M.makeTranslation(x, y, z); bm.setMatrixAt(i, M);});
    for (const o of [pm, hm, bm]) {o.computeBoundingSphere(); spwG.add(o);}
    scene.add(spwG);
  }
  let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    t -= dt || .016; if (t > 0) return; t = .5;
    const cp = ctx.camera.position, hi = Math.max(0, cp.y - 40);
    for (const g of groups) {
      const d = Math.hypot(g.x - cp.x, g.z - cp.z) - 362 + hi * .5;
      g.far.visible = d < 1600; g.mid.visible = d < 1200; g.near.visible = d < 700;
    }
    const nt = U && U.uNight ? U.uNight.value : 0;
    lineMat.emissiveIntensity = nt * .9; topMat.emissiveIntensity = nt * .16; if (headMat) headMat.emissiveIntensity = nt * 3;
    if (spwG) spwG.visible = Math.hypot(cp.x + 790, cp.z - 140) - 250 + hi * .5 < 700;
    if (ctx.look && ctx.look.seaMat && !/[?&]oldwaternight\b/.test(location.search)) nightWater(ctx.look.seaMat);
  });
  console.log('湖岸', groups.length, '格');
  return {groups};
}
