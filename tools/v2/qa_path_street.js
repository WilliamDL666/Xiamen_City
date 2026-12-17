// 样板段：街道（思明南路，约 (-1065, -785) 到 (-1090, -870)，用户第二张截图的位置，朝南看）。由 qa_path.html 载入
// 断面从车道往外：沥青 → 路缘石 → 设施带（绿带、树、灯、街具）→ 人行道加盲道 → 矮路缘、绿篱、草 → 原来的步道
export const C = [-1072, -825];
export default async function street(B) {
  const {THREE, ctx, ground, PK, K, DATA, city, before, after, text, cut, abs, mod, R, near, look, ink} = B, D = DATA.road, g0 = (x, z) => ground(x, z);
  // ---- 改前：street.js 原代码的人行道、路缘石、街具 ----
  let s = await text('street.js');
  const imp = s.split('\n').filter(l => /^import/.test(l) && /street_finish|BufferGeometryUtils|freepix/.test(l)).join('\n');
  s = cut(s, '  // ---------- 材质 ----------', '  // ---------- 车 ----------').replace('streetRhythm(ctx,ST,ground)', '{register() {}}');
  const {make} = await mod(abs(imp) + `\nexport function make(ctx) {const newWalk = false, {THREE, scene, W, ground, cv, ctex, img, rnd, rr, pick, U, GL} = ctx, CH = W.chunk, ST = {}, tmpO = new THREE.Object3D(), hsh = (x, z) => {const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s);};\n${s}\nreturn {sideMesh, curbMesh, furniture};}`);
  const old = make(ctx), kE = PK.line(D.east.map(q => [q.x, q.z]), 1), kW = PK.line(D.west.map(q => [q.x, q.z]), 1), inE = PK.line(D.eastIn.map(q => [q.x, q.z]), 1), inW = PK.line(D.westIn.map(q => [q.x, q.z]), 1);
  const ours = (x, z) => {const a = near(kE, x, z), b = near(kW, x, z); return (a.d < 13 && a.v > -10) || (b.d < 9 && b.v > -10);};       // 样板段管到的范围
  for (const c of city.chunks) if (c.d && c.near && Math.hypot(c.cx - C[0], c.cz - C[1]) < 420) {
    for (const f of [old.sideMesh, old.curbMesh]) {const m = f(c); if (!m) continue; before.add(m); if (/Instanced/.test(m.type)) {m.userData.keep = true; continue;}      // 改后：样板段底下那几块旧的去掉，别处照留
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()), P = g.attributes.position, keep = []; for (let i = 0; i < P.count; i += 3) {const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3; if (![kE, kW].some(K2 => {const q = near(K2, x, z); return q.d < 4.6 && q.v > -.6 && q.v < 4.3;})) keep.push(i, i + 1, i + 2);}
      g.setIndex(keep); const n = new THREE.Mesh(g, m.material); n.receiveShadow = true; after.add(n);}
    before.add(...old.furniture(c));
    after.add(...old.furniture({...c, d: {...c.d, fu: (c.d.fu || []).filter(f => !ours(f[0], f[1])), t: (c.d.t || []).filter(t => !ours(t[0], t[1]))}}));
  }
  // 路缘外 8.5 米内的地面跟路面平，山坡从绿篱后面才起：地形 10 米一格，坡脚提前伸进人行道，最多高出 2 米。走路高度跟着一起平
  const lv = new Map([kE, kW].map(P => [P, P.map(p => ground(p.x, p.z))])), x0 = C[0] - 75, x1 = C[0] + 75, z0 = C[1] - 85, z1 = C[1] + 85;
  const flat = (x, z, h) => {if (x < x0 || x > x1 || z < z0 || z > z1) return h; for (const [P, Y] of lv) {let b = 400, k = -1; for (let i = 0; i < P.length; i++) {const d = (P[i].x - x) ** 2 + (P[i].z - z) ** 2; if (d < b) {b = d; k = i;}} if (k < 0) continue;
      const p = P[k], v = (x - p.x) * p.nx + (z - p.z) * p.nz; if (v < -.5) continue; const end = Math.min(1, p.u / 10, (P[P.length - 1].u - p.u) / 10), top = Y[k] + .02 * Math.min(v, 5) + Math.max(0, v - 8.5) * .75; if (h > top) h += (top - h) * Math.max(0, end);} return h;};
  const level = on => {globalThis.__flat = on ? flat : null;}; level(true);
  // ---- 改后：一条条带子 ----
  const mat = PK.paveMat(ctx, ink, {value: 3.5}), matR = PK.paveMat(ctx, ink, {value: 3.5}), matF = PK.paveMat(ctx, ink, {value: 1.35}), mk0 = () => ({pos: [], nrm: [], puv: [], part: [], ix: []}), acc = mk0(), accR = mk0(); mat.polygonOffset = false;   // 沥青只高出地面一点点，要偏移；人行道高出 17 厘米，不要偏移，不然会盖住贴地的轮子
  const mesh = (g, m, name, cast = false) => {const q = new THREE.Mesh(g, m); q.name = name; q.receiveShadow = true; q.castShadow = cast; after.add(q); return q;};
  const mid = (a, b) => PK.line(a.map(([x, z]) => {const q = b.reduce((m, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? p : m); return [(x + q[0]) / 2, (z + q[1]) / 2];}), 1);
  for (const [a, b] of [[0, 1], [2, 3]]) PK.sweep(mid(D.lanes[b], D.lanes[a]), [[-3.62, .016, 3.62, .016, 4, 6]], g0, accR);
  for (const P of [kE, kW]) {PK.sweep(P, PK.WALK, g0, acc); for (const i of [0, P.length - 3]) PK.sweep(P.slice(i, i + 3), [[2.4, .176, 3, .176, 6]], g0, acc);}
  const med = mid(inE.map(p => [p.x, p.z]), inW.map(p => [p.x, p.z])), run = (P, a, b) => P.filter(p => p.u >= a && p.u <= b), UE = kE[kE.length - 1].u, UW = kW[kW.length - 1].u, UM = med[med.length - 1].u;
  const st = new PK.Stuff(THREE), MD = PK.models(THREE), trees = [], greens = [], blooms = [], covers = [];
  const put = (g, P, u, v, dy = 0, turn = 0, sc = 1) => {const q = PK.at(P, u, v); st.stamp(g, q.x, g0(q.x, q.z) + dy, q.z, q.a + turn, sc); return q;};
  // 中间带：石框里种三角梅
  for (let u = 1; u < UM - 6; u += 21) {const p = run(med, u, u + 19.6); PK.sweep(p, PK.BED(-.82, .82, .3, .0), g0, acc); blooms.push(PK.hedge(THREE, p.slice(1, -1), 0, 1.25, (x, z) => g0(x, z) + .22, .72, u));}
  // 设施带：灯杆和街具站在留口里，留口之间是连续绿带，每段两棵树（间距约 7 米）
  const strip = (P, U, seed) => {
    const L = D.lamps.map(([x, z]) => near(P, x, z)).filter(q => q.d < 3.4).map(q => q.u).sort((a, b) => a - b); if (!L.length) L.push(U / 2);
    const G = []; for (let u = L[0]; u > -20; u -= 15.6) G.unshift(u); for (let i = 1; i <= L.length; i++) {const a = L[i - 1], b = L[i] ?? a + 31.2, n = Math.max(1, Math.round((b - a) / 15.6)); for (let k = 1; k <= n; k++) G.push(a + (b - a) * k / n);} while (G[G.length - 1] < U) G.push(G[G.length - 1] + 15.6);
    G.forEach((g, i) => {const a = Math.max(.5, g + 1.7), b = Math.min(U - .5, (G[i + 1] ?? g + 15.6) - 1.7); if (b - a > 4) {const p = run(P, a, b); PK.sweep(p, PK.BED(.3, 1.32), g0, acc); covers.push(PK.hedge(THREE, p, .81, .74, (x, z) => g0(x, z) + .18, .34, seed + i));
        for (const u of b - a > 9 ? [a + 2.4, b - 2.4] : [(a + b) / 2]) trees.push([P, u, .81, .98 + R() * .16]);}
      if (g < 1 || g > U - 1) return; const lamp = L.some(l => Math.abs(l - g) < .5), y = .17;                                              // 灯杆旁边放垃圾桶、消防栓；没灯的口放配电箱、单车
      if (lamp) {put(i % 2 ? MD.bin : MD.hydrant, P, g + 1.05, .85, y, Math.PI);} else if (i % 2) put(MD.cabinet, P, g, .82, y, Math.PI); else for (let k = -1; k < 2; k++) put(k ? MD.bikeA : MD.bikeB, P, g + k * .8, .78, y, .72);});
    for (let u = 5; u < U; u += 23) put(MD.drain, P, u, -.26, .03); for (let u = 13; u < U; u += 37) put(MD.cover, P, u, -2.1, .02);
  };
  strip(kE, UE, 11); strip(kW, UW, 47);
  // 人行道外侧：矮绿篱挡一道，隔一段开口放树池和长椅，后面是草
  const hedges = (P, U, pocket) => {for (let u = .5; u < U - 3; u += 19) {const m = PK.at(P, u + 16.6, 4), m2 = PK.at(P, u + 16.6, 7), flat = pocket && Math.abs(g0(m.x, m.z) - g0(m2.x, m2.z)) < .3, bld = (P === kE ? D.east : D.west)[Math.min((P === kE ? D.east : D.west).length - 1, Math.round((u + 9) / 3.8))], p = run(P, u, Math.min(U - .5, u + (flat ? 14.2 : 18.4)));
    if (bld.n === 'B') {if (bld.e > .5) PK.sweep(run(P, u, u + 19), [[4, .165, 4 + Math.min(6, bld.e + .3), .165, 9, 2]], g0, acc); continue;}   // 靠楼：铺装一直到墙根
       // 坡地不开口 if (p.length < 4) continue; PK.sweep(p, [[4.12, -.1, 4.12, .14, 1], [4.12, .14, 4.24, .14, 1], [4.24, .14, 4.24, -.1, 1]], g0, acc); greens.push(PK.hedge(THREE, p, 4.78, .8, g0, .78, u));
    if (flat && u + 18.6 < U) {PK.sweep(run(P, u + 14.4, u + 18.8), [[4, .13, 7, .13, 9, 2], [7, .13, 7, -.1, 1]], g0, acc); put(MD.bench, P, u + 16.4, 5.7, .13, Math.PI); put(MD.square, P, u + 15.1, 6.1, .12); trees.push([P, u + 15.1, 6.1, .9]);}}};
  hedges(kE, UE, true); hedges(kW, UW, false);
  const foot = PK.line(D.foot, 1), accF = PK.sweep(foot, PK.ROAD(1.35), g0); mesh(PK.paveGeo(THREE, accF), matF, '步道');
  mesh(PK.paveGeo(THREE, acc), mat, '街道断面'); mesh(PK.paveGeo(THREE, accR), matR, '沥青');
  for (let u = 10; u < UE; u += 13) {const v = 8.6 + R() * 2; const q = PK.at(kE, u, v); if (near(foot, q.x, q.z).d > 3.2) {trees.push([kE, u, v, .95 + R() * .3]);}}
  // ---- 植物 ----
  const merge = l => {const n = l.reduce((a, g) => a + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), Q = new Float32Array(n * 3), I = []; let o = 0; for (const g of l) {P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); Q.set(g.attributes.color.array, o * 3); for (const i of g.index.array) I.push(i + o); o += g.attributes.position.count;}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(Q, 3)); g.setIndex(I); return g;};
  const leafT = PK.leafMat(ctx, {color: '#5d963c'}), leafB = PK.leafMat(ctx, {color: '#5a9040', bloom: ['#dc3f92', .72]});
  mesh(merge([...greens, ...covers]), leafT, '绿篱', true); mesh(merge(blooms), leafB, '三角梅', true);
  const o = new THREE.Object3D(), inst = (g, m, arr, name, set, sh = true) => {const im = new THREE.InstancedMesh(g, m, Math.max(1, arr.length)); im.count = arr.length; arr.forEach((a, i) => {set(a, i, im); o.updateMatrix(); im.setMatrixAt(i, o.matrix);}); im.castShadow = sh; im.receiveShadow = true; im.name = name; im.computeBoundingSphere(); after.add(im); return im;};
  const tset = ([P, u, v, s]) => {const q = PK.at(P, u, v); o.position.set(q.x, g0(q.x, q.z) + (v < 5 ? .14 : 0), q.z); o.rotation.set(0, u * 2.4 + v, 0); o.scale.setScalar(s);};
  const barkM = new THREE.MeshStandardMaterial({color: '#ffffff', vertexColors: true, roughness: .9}), kd = PK.crown(THREE, 5);
  {const p = kd.bark.index ? (kd.bark = kd.bark.toNonIndexed()).attributes.position : kd.bark.attributes.position, c = new Float32Array(p.count * 3), B2 = new THREE.Color('#8f7a62'); for (let i = 0; i < p.count; i++) B2.toArray(c, i * 3); kd.bark.setAttribute('color', new THREE.BufferAttribute(c, 3));
    // 树干下半截刷白（照思明南路实拍）：着色器里按离地高度分，边缘齐
    barkM.onBeforeCompile = s => {s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvH=position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.80,.79,.75),diffuseColor.rgb,smoothstep(1.16,1.19,vH));');}; barkM.customProgramCacheKey = () => 'barkWhite';} inst(kd.leaf, leafT, trees, '树冠', tset); inst(kd.bark, barkM, trees, '树干', tset);
  for (const [P, u, v] of trees) if (v > 8) put(MD.pit, P, u, v);
  const sm = mesh(st.join(), PK.stuffMat(ctx), '街具', true);
  const tufts = [], flowers = [], tuft = (x, z, sc, f) => {const a = near(kE, x, z), b = near(foot, x, z), w = near(kW, x, z); if ((a.v > -9 && a.v < 4.3) || (w.v > -9 && w.v < 4.3) || Math.abs(b.v) < 1.4) return; (f ? flowers : tufts).push([x, z, sc]);};
  for (const P of [kE, kW]) for (let u = 0; u < P[P.length - 1].u; u += .22) {const q = PK.at(P, u, 4.32 + (R() < .5 ? R() * .12 : .85 + R() * .4)); if (R() < .6 && !((u - .5) % 19 > 13.6 && P === kE)) tuft(q.x, q.z, .55 + R() * .5, R() < .06);}
  for (const sd of [-1, 1]) for (let u = 0; u < foot[foot.length - 1].u; u += .2) {if (R() < .35) continue; const q = PK.at(foot, u, sd * (1.42 + R() * R() * .5)); tuft(q.x, q.z, .5 + R() * .55, R() < .06);}
  for (let k = 0; k < 800; k++) {const u = R() * UE, q = PK.at(kE, u, 5.6 + R() * 14); if (Math.sin(q.x * .31) + Math.sin(q.z * .37 + 1) > .3) tuft(q.x, q.z, .5 + R() * .5, R() < .16);}
  const col = new THREE.Color(), tm = PK.tuftMat(ctx), tp = ([x, z, sc]) => {o.position.set(x, g0(x, z), z); o.rotation.set(0, (x * 13 + z * 7) % 6.28, 0); o.scale.setScalar(sc);};
  inst(PK.tuftGeo(THREE), tm, tufts, '草丛', (a, i, im) => {tp(a); const b = .82 + .36 * R(); im.setColorAt(i, col.setRGB(b, b, b));}, false);
  const PET = ['#ffffff', '#ffe27a', '#ffb3cf']; inst(PK.tuftGeo(THREE, true), tm, flowers, '小花', (a, i, im) => {tp(a); im.setColorAt(i, col.set(PET[i % 3]));}, false);
  // 地块贴图：人行道外侧那片空灰地补成草，一直铺到步道
  ctx.pathSplat = (g1, g2, sc, x0, z0) => {if (!K.on.value) return; g1.save(); g1.globalCompositeOperation = 'lighten'; g1.fillStyle = '#0000c8';
    const fill = (P, data, cap) => {g1.beginPath(); const far = u => {const q = data[Math.min(data.length - 1, Math.round(u / 3.8))]; return 4 + (q.n === 'B' && q.e > .5 ? 0 : q.n === 'f' ? q.e + q.f + 1 : q.n === 'g' ? Math.min(cap, q.e + 1) : cap);}; const T = (x, z, i) => g1[i ? 'lineTo' : 'moveTo']((x - x0) * sc, (z - z0) * sc);
      P.forEach((p, i) => T(p.x + p.nx * 3.9, p.z + p.nz * 3.9, i)); [...P].reverse().forEach(p => {const v = far(p.u); T(p.x + p.nx * v, p.z + p.nz * v, 1);}); g1.closePath(); g1.fill();};
    fill(kE, D.east, 10); fill(kW, D.west, 4.5); g1.restore();};
  const lampsOld = D.lamps, lampsNew = D.lamps.map(([x, z, r]) => [x + Math.sin(r) * 1.6, z + Math.cos(r) * 1.6, 10.5, '255,226,186', .8]);
  return {name: '思明南路，约 (-1065, -785) → (-1090, -870)', names: ['开车', '人行道', '蹲低', '高处'], lampsOld, lampsNew, noTree: ours, way: (m, on) => level(on),
    cams: [look(kE, 88, -2.3, 3.1, 58, -.6, .9, 60), look(kE, 80, 3.5, 1.65, 55, 2.2, 1, 58), look(kE, 62, 3.5, .6, 57.5, 1.2, .12, 52), look(kE, 92, -5, 9.5, 52, 2, 0, 55)], sm};
}
