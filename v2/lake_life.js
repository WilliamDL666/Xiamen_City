// ---------- 筼筜湖：天鹅和游船（地编 2026-12-18，用户 12-13「水上有天鹅和小船」，总策划派）----------
// 湖面轮廓来自 data/shore.json（ctx.shore.lakes 里有 4 个湖心岛洞的那一片，水位 1.4 米）。思路照芙蓉湖黑天鹅（xmu_swan.js，生图建模），不改它的文件：
//   · 天鹅：三群白天鹅，每群 5～7 只。整群有个「领头点」慢慢游，前方 12 米快到岸（离岸不到 14 米）就掉头；每只跟在自己的位置上，各自一点点晃。
//     一群一次绘制（几何体合成一个、顶点色，InstancedMesh）。镜头 1.2 公里外整群藏起来、不算。
//   · 游船：两条环湖航线（从航线中心往外找到离岸 22 米为止，再往里收一点、磨圆），三条带顶棚的游船（Tripo veh_nightboat，12 米）慢慢绕，随浪轻摇。1.6 公里外不画不算。
// ?oldswan 整个不做（退回没有天鹅和游船）
export async function makeLakeLife(ctx) {
  if (/[?&]oldswan\b/.test(location.search)) return null;
  const {THREE, scene} = ctx;
  const lake = (ctx.shore?.lakes || []).find(([lv, rings]) => rings.length >= 4 && inPoly(rings[0], 520, -4020));
  if (!lake) {console.warn('筼筜湖：shore.json 里没找到湖'); return null;}
  const WL = Math.min(lake[0], 1.4), RS = lake[1];
  const water = (x, z) => inPoly(RS[0], x, z) && !RS.some((r, i) => i && inPoly(r, x, z));
  const shoreD = (x, z) => {let b = 1e9; for (const R of RS) for (let i = 0, j = R.length - 1; i < R.length; j = i++) {const [x1, z1] = R[i], [x0, z0] = R[j], vx = x1 - x0, vz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1))); b = Math.min(b, Math.hypot(x0 + vx * t - x, z0 + vz * t - z));} return b;};
  const ok = (x, z, m) => water(x, z) && shoreD(x, z) > m;
  const root = new THREE.Group(); root.name = '筼筜湖天鹅和游船'; root.userData.noFarCull = true; scene.add(root);
  const prof = ctx.lakeLifeProf = {ms: 0, n: 0, max: 0};

  // ---------------- 天鹅 ----------------
  const geo = swanGeo(THREE), mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .6}); mat.userData.toy = true;
  const flocks = [];
  for (const [cx, cz, n] of [[520, -4020, 7], [120, -3620, 5], [-840, -3420, 6]]) {
    if (!ok(cx, cz, 20)) continue;
    const im = new THREE.InstancedMesh(geo, mat, n); im.name = '筼筜湖天鹅'; im.castShadow = true; im.frustumCulled = false; root.add(im);
    const S = []; for (let i = 0; i < n; i++) {const a = i * 2.4, r = i ? 2.2 + (i % 3) * 1.6 : 0;   // 领头的在前，其他的散在后面左右
      S.push({ox: Math.sin(a) * r * .8, oz: -Math.abs(Math.cos(a)) * r - (i ? 1.5 : 0), x: cx, z: cz, yaw: 0, ph: Math.random() * 6.28, s: i && i % 4 === 0 ? .7 : 1});}
    flocks.push({im, S, x: cx, z: cz, yaw: Math.random() * 6.28, turn: 0, chk: 0, drift: (Math.random() - .5) * .1});
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), SC = new THREE.Vector3();
  function swim(f, dt, T) {
    const sp = .45;
    // 每 0.25 秒看一次前方 12 米：快到岸了就往一边掉头，掉到前方开阔为止
    if ((f.chk -= dt) <= 0) {f.chk = .25; const ax = f.x + Math.sin(f.yaw) * 12, az = f.z + Math.cos(f.yaw) * 12;
      if (!ok(ax, az, 14)) {if (!f.turn) f.turn = Math.random() < .5 ? -1 : 1;} else if (f.turn) f.turn = 0; else if (Math.random() < .02) f.drift = (Math.random() - .5) * .12;}
    f.yaw += (f.turn ? f.turn * .5 : f.drift) * dt;
    const nx = f.x + Math.sin(f.yaw) * sp * dt * (f.turn ? .4 : 1), nz = f.z + Math.cos(f.yaw) * sp * dt * (f.turn ? .4 : 1);
    if (f.turn || ok(nx, nz, 8)) {f.x = nx; f.z = nz;}
    const cs = Math.cos(f.yaw), sn = Math.sin(f.yaw);
    for (let i = 0; i < f.S.length; i++) {const s = f.S[i];
      const tx = f.x + s.ox * cs + s.oz * sn + Math.sin(T * .2 + s.ph) * .6, tz = f.z - s.ox * sn + s.oz * cs + Math.cos(T * .17 + s.ph) * .6;
      const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz), k = Math.min(1, dt * .8);
      s.x += dx * k; s.z += dz * k;
      const want = d > .05 ? Math.atan2(dx, dz) : f.yaw; let da = want - s.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); s.yaw += da * Math.min(1, dt * 1.5);
      E.set(Math.sin(T * 1.1 + s.ph) * .02, s.yaw, Math.sin(T * .9 + s.ph) * .03); Q.setFromEuler(E);
      P.set(s.x, WL + Math.sin(T * 1.3 + s.ph) * .02, s.z); SC.setScalar(s.s * 1.1);
      f.im.setMatrixAt(i, M4.compose(P, Q, SC));}
    f.im.instanceMatrix.needsUpdate = true;
  }

  // ---------------- 游船 ----------------
  const loops = [];
  for (const [cx, cz, rmax] of [[-1360, -3380, 230], [880, -4420, 150]]) {
    if (!ok(cx, cz, 25)) continue;
    const N = 64, rr = [];
    for (let k = 0; k < N; k++) {const a = k / N * Math.PI * 2, ux = Math.sin(a), uz = Math.cos(a); let r = 10; while (r < rmax && ok(cx + ux * (r + 6), cz + uz * (r + 6), 22)) r += 6; rr.push(r * .8);}
    for (let p = 0; p < 4; p++) {const c = rr.slice(); for (let k = 0; k < N; k++) rr[k] = Math.min(c[k], (c[(k + N - 1) % N] + c[k] * 2 + c[(k + 1) % N]) / 4);}   // 磨圆（只往里收）
    const pts = rr.map((r, k) => {const a = k / N * Math.PI * 2; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r];});
    const L = [0]; for (let k = 1; k <= N; k++) {const a = pts[k - 1], b = pts[k % N]; L.push(L[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));}
    if (L[N] > 150) loops.push({pts, L, len: L[N], cx, cz});
  }
  const at = (lp, s) => {s = ((s % lp.len) + lp.len) % lp.len; let k = 1; while (lp.L[k] < s) k++; const a = lp.pts[k - 1], b = lp.pts[k % lp.pts.length], t = (s - lp.L[k - 1]) / (lp.L[k] - lp.L[k - 1] || 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];};
  function sail(o, dt, T) {
    o.s += o.dir * 2.2 * dt; const [x, z] = at(o.lp, o.s), [x2, z2] = at(o.lp, o.s + o.dir * 6);
    o.b.position.set(x, WL + Math.sin(T * 1.1 + o.ph) * .06, z);
    o.b.rotation.set(Math.sin(T * .8 + o.ph) * .012, Math.atan2(x2 - x, z2 - z), Math.sin(T * 1.2 + o.ph * 2) * .02, 'YXZ');
  }

  const boats = [];
  try {
    const {loadVeh} = await import('./tripo_veh.js?v=1012');
    for (const [li, s0, dir] of [[0, 0, 1], [0, .5, 1], [1, .2, -1]]) {
      const lp = loops[li]; if (!lp) continue;
      const g = await loadVeh(ctx, 'veh_nightboat'); g.traverse(o => {if (o.isMesh) o.castShadow = false;});
      const b = new THREE.Group(); b.add(g); g.position.y = -12 * .04; root.add(b);   // 吃水按船长 4%（同 boats.js）
      const o = {b, lp, s: s0 * lp.len, dir, ph: Math.random() * 6.28, chk: 0}; boats.push(o); sail(o, 0, 0);   // 先摆到航线上（远处不更新也知道在哪）
    }
  } catch (e) {console.warn('筼筜湖游船', e);}

  // ---------------- 每帧 ----------------
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const t0 = performance.now(); dt = Math.min(dt || 0, .1); const cam = ctx.camera?.position; if (!cam) return;
    const T = t0 / 1000;
    for (const f of flocks) {const near = Math.hypot(cam.x - f.x, cam.z - f.z) < 1200; f.im.visible = near; if (near) swim(f, dt, T);}
    for (const o of boats) {const p = o.b.position, near = Math.hypot(cam.x - p.x, cam.z - p.z) < 1600; o.b.visible = near; if (near) sail(o, dt, T); else {o.s += o.dir * 2.2 * dt; if ((o.chk -= dt) <= 0) {o.chk = 1; const [x, z] = at(o.lp, o.s); p.x = x; p.z = z;}}}
    const ms = performance.now() - t0; prof.ms += ms; prof.n++; if (ms > prof.max) prof.max = ms;
  });
  console.log('筼筜湖', flocks.length, '群天鹅', boats.length, '条游船');
  return ctx.lakeLife = {flocks, boats, loops};
}

// ---------- 沙坡尾避风坞的木舢板各自随浪摇（地编 12-18，总策划派）----------
// 舢板是 sampans.js（Codex v949）拼成的一整块网格，整块已经跟着涌浪上下浮；这里不改它的文件，只给「木船」「渔具」两块的材质
// 在顶点着色器里加一段：顶点落在哪条船的外框里，就绕那条船的龙骨（水线）左右摇 ±2.3°、前后点头 ±0.9°、再各自浮几厘米，每条船相位不同。
// 船的位置从 ctx.moorings（sampans.js 对外给的）读。每帧只改一个时间 uniform。影子不跟着摇（看不出来）。?oldrock 不做
export async function rockSampans(ctx) {
  if (/[?&]oldrock\b/.test(location.search)) return null;
  for (let i = 0; i < 90 && !ctx.moorings; i++) await new Promise(r => setTimeout(r, 2000));
  const M = ctx.moorings; if (!M || !M.root) return null;
  const R = M.root, list = M.moorings.slice(0, 16);
  const B = []; for (let i = 0; i < 16; i++) {const m = list[i]; B.push(m ? new ctx.THREE.Vector4(m[0] - R.position.x, m[1] - R.position.z, m[2], m[3]) : new ctx.THREE.Vector4(1e5, 1e5, 0, 0));}
  const U = {rockT: {value: 0}, rockB: {value: B}};
  let n = 0;
  R.traverse(o => {
    if (!o.isMesh || !/木船|渔具/.test(o.name) || o.material.userData.rock) return;
    const m = o.material, k0 = m.onBeforeCompile, c0 = m.customProgramCacheKey; m.userData.rock = true; n++;
    m.onBeforeCompile = function (s, r) {
      if (k0) k0.call(this, s, r);
      s.uniforms.rockT = U.rockT; s.uniforms.rockB = U.rockB;
      s.vertexShader = 'uniform float rockT; uniform vec4 rockB[16];\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        for (int i = 0; i < 16; i++) {
          vec4 b = rockB[i]; vec2 d = transformed.xz - b.xy; float c = cos(b.z), sn = sin(b.z);
          float al = d.x * sn + d.y * c, ac = d.x * c - d.y * sn;
          if (abs(al) < b.w * .5 + .6 && abs(ac) < 2.2) {
            float ph = float(i) * 1.7, ro = sin(rockT * 1.3 + ph) * .04, pi = sin(rockT * .9 + ph * 1.3) * .016, y = transformed.y;
            float ac2 = ac * cos(ro) - y * sin(ro), y2 = ac * sin(ro) + y * cos(ro);
            float al2 = al * cos(pi) - y2 * sin(pi); y2 = al * sin(pi) + y2 * cos(pi);
            transformed.xz = b.xy + vec2(ac2 * c + al2 * sn, -ac2 * sn + al2 * c); transformed.y = y2 + sin(rockT * 1.1 + ph * 2.3) * .035;
            break;
          }
        }`);
    };
    m.customProgramCacheKey = function () {return (c0 ? c0.call(this) : '') + '_rock';};
    m.needsUpdate = true;
  });
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (R.visible) U.rockT.value += Math.min(dt || 0, .1);});
  return ctx.sampanRock = {n, boats: list.length};
}

// 白天鹅：一只合成一个几何体（顶点色：白身子、橙嘴、黑嘴根）。原点在水线、头朝 +Z，身长约 1.3 米
function swanGeo(T) {
  const parts = [], col = (g, c) => {const cc = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) cc.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g;};
  const W = '#f7f5ef', OR = '#e8862c', BK = '#1d1d1f';
  const body = new T.SphereGeometry(.5, 12, 8); body.scale(.66, .44, 1.05); body.translate(0, .14, 0); parts.push(col(body, W));
  const tail = new T.ConeGeometry(.24, .45, 6); tail.rotateX(-Math.PI / 2 + .55); tail.translate(0, .32, -.56); parts.push(col(tail, W));
  for (const sx of [-1, 1]) {const w = new T.SphereGeometry(.5, 8, 6); w.scale(.42, .3, .85); w.rotateZ(sx * .3); w.translate(sx * .17, .36, -.1); parts.push(col(w, '#efece4'));}
  const curve = new T.CatmullRomCurve3([new T.Vector3(0, .26, .4), new T.Vector3(0, .62, .5), new T.Vector3(0, .95, .36), new T.Vector3(0, 1.16, .42)]);
  parts.push(col(new T.TubeGeometry(curve, 10, .075, 6), W));
  const head = new T.SphereGeometry(.11, 8, 6); head.scale(.9, .9, 1.3); head.translate(0, 1.18, .48); parts.push(col(head, W));
  const beak = new T.ConeGeometry(.05, .24, 6); beak.rotateX(Math.PI / 2 + .3); beak.translate(0, 1.12, .66); parts.push(col(beak, OR));
  const knob = new T.SphereGeometry(.045, 6, 4); knob.translate(0, 1.18, .58); parts.push(col(knob, BK));
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), cl = new Float32Array(n * 3); let o = 0;
  for (const g of parts) {pos.set(g.attributes.position.array, o); nrm.set(g.attributes.normal.array, o); cl.set(g.attributes.color.array, o); o += g.attributes.position.array.length; g.dispose();}
  const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nrm, 3)); out.setAttribute('color', new T.BufferAttribute(cl, 3));
  out.computeBoundingSphere(); return out;
}
function inPoly(r, x, z) {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;}
