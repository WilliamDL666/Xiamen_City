// 湖岸（地编 12-13，总策划转用户：城里的水和陆地界限要明显）
// 沿 data/lake_edge.json（tools/v2/lake_edge.py 生成，和 shore.json、city.js 湖面同一份岸线）每 4 米一小段砌：
//   石砌护岸：从岸顶砌到水下 1.2 米；浅色花岗岩压顶 0.45 米；岸边步道（让开马路和楼，最宽 3 米）；
//   栏杆：离岸 0.25 米、高 0.95 米，立柱用单片面（省三角面）；
//   贴岸水线：水面上一圈 1.4 米宽、由浅到透明的白边，夜里微微发亮，白天、黄昏、夜里都看得出岸线。
//   夜里湖面、海面压暗一档（?oldwaternight 回旧版）
// 按 512 米一格分组：护岸、压顶 1600 米内画，水线 1200 米内，栏杆 700 米内。?oldlake 不加载
export async function makeLakeEdge(ctx, lakeMat) {
  if (/[?&]oldlake\b/.test(location.search)) return null;
  const {THREE: T, ground, img, scene, U} = ctx;
  const D = await fetch('data/lake_edge.json?v=817').then(r => r.json()).catch(() => null);
  if (!D) return null;
  const WMAP = {4: 3, 3: 2, 2: 1.2, 1: .6, 0: 0};
  const CELL = 512, cells = new Map();
  const cellOf = (x, z) => {const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); let c = cells.get(k); if (!c) cells.set(k, c = {x: (Math.floor(x / CELL) + .5) * CELL, z: (Math.floor(z / CELL) + .5) * CELL, wall: [], wuv: [], top: [], tuv: [], tcol: [], rail: [], rcol: [], line: [], lcol: []}); return c;};
  const quad = (arr, a, b, c, d) => arr.push(...a, ...b, ...c, ...a, ...c, ...d);
  const COPE = [.93, .91, .87], WALK = [.8, .77, .72], POST = [.24, .26, .28], BAR = [.86, .86, .83];
  for (const lk of D.lakes) {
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
          // 栏杆：两道横杆（竖片）+ 每小段起点一根立柱（朝外的单片）
          const ox = nx * .25, oz = nz * .25;
          const bar = (y, h) => {quad(C.rail, [x0 + ox, t0 + .08 + y, z0 + oz], [x1 + ox, t1 + .08 + y, z1 + oz], [x1 + ox, t1 + .08 + y + h, z1 + oz], [x0 + ox, t0 + .08 + y + h, z0 + oz]); for (let i = 0; i < 6; i++) C.rcol.push(...BAR);};
          bar(.88, .07); bar(.45, .04);
          for (const f of sl > 3 ? [0, .5] : [0]) {
            const px = x0 + (x1 - x0) * f + ox, pz = z0 + (z1 - z0) * f + oz, py = t0 + (t1 - t0) * f + .08;
            quad(C.rail, [px - tx * .03, py, pz - tz * .03], [px + tx * .03, py, pz + tz * .03], [px + tx * .03, py + .95, pz + tz * .03], [px - tx * .03, py + .95, pz - tz * .03]);
            for (let i = 0; i < 6; i++) C.rcol.push(...POST);
          }
          // 贴岸水线：岸边 0.55 不透明 → 1.4 米外透明
          const y = wy + .015;
          quad(C.line, [x0, y, z0], [x1, y, z1], [x1 - nx * 1.4, y, z1 - nz * 1.4], [x0 - nx * 1.4, y, z0 - nz * 1.4]);
          for (const a of [.55, .55, 0, .55, 0, 0]) C.lcol.push(.9, .95, .96, a);
        }
      }
    }
  }
  const wallMat = new T.MeshStandardMaterial({map: img('seaworn_stone_tiles'), color: '#b4ada2', roughness: .92, side: T.DoubleSide});
  const topMat = new T.MeshStandardMaterial({map: img('granite_tile'), vertexColors: true, roughness: .72});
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
  // 夜里水比地暗一档：水面着色器（main.js waterMat）外面串一层，压暗漫反射和天光反射，灯光倒影不动
  const nightWater = m => {if (!m || m.userData.nightDark) return; m.userData.nightDark = true; const ob = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {ob.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=mix(1.,.78,uNight);reflectedLight.indirectDiffuse*=mix(1.,.5,uNight);reflectedLight.directDiffuse*=mix(1.,.5,uNight);');};
    m.needsUpdate = true;};
  if (!/[?&]oldwaternight\b/.test(location.search)) nightWater(lakeMat);
  let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    t -= dt || .016; if (t > 0) return; t = .5;
    const cp = ctx.camera.position, hi = Math.max(0, cp.y - 40);
    for (const g of groups) {
      const d = Math.hypot(g.x - cp.x, g.z - cp.z) - 362 + hi * .5;
      g.far.visible = d < 1600; g.mid.visible = d < 1200; g.near.visible = d < 700;
    }
    lineMat.emissiveIntensity = (U && U.uNight ? U.uNight.value : 0) * .9;
    if (ctx.look && ctx.look.seaMat && !/[?&]oldwaternight\b/.test(location.search)) nightWater(ctx.look.seaMat);
  });
  console.log('湖岸', groups.length, '格');
  return {groups};
}
