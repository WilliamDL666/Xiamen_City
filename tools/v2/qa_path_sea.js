// 样板段：海边步道（沙坡尾外海堤，用户第一张截图）。由 qa_path.html 载入，B 是公用的底子
export const C = [-960, 245];
export default async function sea(B) {
const {THREE, ctx, scene, renderer, W, ground, PK, K, DATA, city, before, after, text, cut, R, near, look, ink} = B, [FX, FZ] = C;
// ---- 海堤（landmarks.js 原代码：墙、栏杆、5 米石板带）、压顶和水线（lake_edge.js）----
{const L = await text('landmarks.js');
  let s = cut(L, "    const stone = new THREE.MeshStandardMaterial({map: img('seaworn_stone_tiles')", '    ctx._seawallPosts = posts;');
  const W2 = {...W, coast: W.coast.map((l, i) => i === 4 ? l : []).map(l => l.length ? l : [[0, 0]])};
  s = s.replace('if (y0 > 6 || y1 > 6) continue;', 'if (y0 > 6 || y1 > 6 || Math.hypot(x0 + 960, z0 - 245) > 420) continue;');
  const f = new (Object.getPrototypeOf(async () => {}).constructor)('THREE', 'ctx', 'W', 'ground', 'img', 'scene', s + '\nreturn {posts, balM, wall: null};');
  const r = await f(THREE, ctx, W2, ground, ctx.img, before);
  before.children[0].name = '海堤墙'; before.children[0].userData.keep = true; const pg = new THREE.BoxGeometry(.22, 1, .22).translate(0, .5, 0), im = new THREE.InstancedMesh(pg, r.balM, r.posts.length), o = new THREE.Object3D();
  r.posts.forEach(([x, y, z], k) => {o.position.set(x, y, z); o.scale.set(1, .95, 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix);}); before.add(im);}
const bridge = () => {                          // 演武大桥：只要个轮廓当背景
  const pos = [], ix = [], st = new PK.Stuff(THREE);
  for (const d of W.decks) {if (!d.p.some(([x, z]) => Math.hypot(x + 1000, z - 200) < 420)) continue;
    const P = d.p, w = d.w / 2; let acc = 0;
    P.forEach(([x, z, y], i) => {const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, k = pos.length / 3;
      for (const [v, h] of [[-w, 1], [-w, 0], [w, 0], [w, 1], [w, -1.4], [-w, -1.4]]) pos.push(x + nx * v, y + h, z + nz * v);
      if (i) for (let q = 0; q < 6; q++) {const q2 = (q + 1) % 6, A0 = k - 6 + q, B0 = k - 6 + q2, C0 = k + q, D0 = k + q2; ix.push(A0, B0, C0, B0, D0, C0);}
      acc += i ? Math.hypot(x - P[i - 1][0], z - P[i - 1][1]) : 0; if (acc > 30 && y > 4) {acc = 0; st.box(1.6, y + 4, 1.6, x, (y - 1.4 - 5) / 2 + .6, z, '#a9b2bd');}});}
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: '#aab3bd', roughness: .9, side: THREE.DoubleSide})); m.castShadow = true; scene.add(m);
  if (st.l.length) {const q = new THREE.Mesh(st.join(), PK.stuffMat(ctx)); q.castShadow = true; scene.add(q);}
};
bridge();

// ---- 改后：路、海边带、路边小件、植物 ----
const path = PK.line(DATA.path, 1), quay = PK.line([...DATA.coast].reverse().slice(0, -4), 1), HW = K.hw.value;
const acc = PK.sweep(path, PK.ROAD(HW), (x, z) => ground(x, z)), qy = (x, z) => Math.max(2, ground(x, z)), accQ = PK.sweep(quay, PK.QUAY, qy);
const pm = PK.paveMat(ctx, ink, K.hw), roadMesh = new THREE.Mesh(PK.paveGeo(THREE, acc), pm), quayMesh = new THREE.Mesh(PK.paveGeo(THREE, accQ), pm);
roadMesh.receiveShadow = quayMesh.receiveShadow = true; roadMesh.name = '小路'; quayMesh.name = '海边带'; after.add(roadMesh, quayMesh);
// 地块贴图：小路两侧那圈没画东西的空隙补成草，草一直铺到路缘脚下
ctx.pathSplat = (g1, g2, s, x0, z0) => {if (!K.on.value) return; g1.save(); g1.globalCompositeOperation = 'lighten'; g1.strokeStyle = '#0000c8'; g1.lineWidth = 11 * s; g1.lineJoin = 'round'; g1.beginPath(); path.forEach((p, i) => i ? g1.lineTo((p.x - x0) * s, (p.z - z0) * s) : g1.moveTo((p.x - x0) * s, (p.z - z0) * s)); g1.stroke(); g1.restore();
  g2.save(); g2.globalCompositeOperation = 'source-over'; g2.strokeStyle = '#000'; g2.lineWidth = 4.6 * s; g2.beginPath(); path.forEach((p, i) => i ? g2.lineTo((p.x - x0) * s, (p.z - z0) * s) : g2.moveTo((p.x - x0) * s, (p.z - z0) * s)); g2.stroke(); g2.restore();};
// 做法①用的坐标贴图：128 米见方，每像素 0.25 米，存「横路、顺路」两个数
{const N = 512, S = 128, x0 = FX - 64, z0 = FZ - 64, D = new Float32Array(N * N * 2);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {const x = x0 + (i + .5) * S / N, z = z0 + (j + .5) * S / N; let b = 1e9, v = 99, u = 0;
    for (let k = 0; k + 1 < path.length; k += 1) {const p = path[k], q = path[k + 1], dx = q.x - p.x, dz = q.z - p.z, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz))), ex = x - p.x - dx * t, ez = z - p.z - dz * t, d = ex * ex + ez * ez; if (d < b) {b = d; u = p.u + t; v = Math.sqrt(d) * Math.sign(ex * p.nx + ez * p.nz || 1);}}
    D[(j * N + i) * 2] = v; D[(j * N + i) * 2 + 1] = u;}
  const t = new THREE.DataTexture(D, N, N, THREE.RGFormat, THREE.FloatType); t.minFilter = t.magFilter = renderer.extensions.has('OES_texture_float_linear') ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; K.tex.value = t; K.win.value.set(x0, z0, S);}
// 小件
const st = new PK.Stuff(THREE), MD = PK.models(THREE), lamps = [], g0 = (x, z) => ground(x, z), U1 = path[path.length - 1].u, UQ = quay[quay.length - 1].u;
const put = (g, P, u, v, dy = 0, turn = 0) => {const q = PK.at(P, u, v); st.stamp(g, q.x, (P === quay ? qy(q.x, q.z) : g0(q.x, q.z)) + dy, q.z, q.a + turn); return q;};
for (let u = 6; u < U1 - 4; u += 24) {const side = Math.round(u / 24) % 2 ? 1 : -1, q = put(MD.lamp, path, u, side * (HW + .45)); lamps.push([q.x, q.z]);}
for (let u = 18, k = 0; u < U1 - 8; u += 48, k++) {put(MD.bench, path, u, HW + .6, .03, Math.PI); if (k % 2 === 0) put(MD.bin, path, u + 2.1, HW + .6, .0, Math.PI);}                         // 路里侧的椅子朝海
for (let u = 34, k = 0; u < UQ - 8; u += 40, k++) {put(MD.bench, quay, u, 4.05, .03, Math.PI); if (k % 2) put(MD.bin, quay, u + 2, 4.1, .03, Math.PI);}
for (let u = 2; u < UQ; u += 2) put(MD.post, quay, u, .18, .34);
for (let u = 8; u < UQ; u += 12) {const q = put(MD.low, quay, u, 5.45); lamps.push([q.x, q.z, 5, .3]);}
{const y0 = qy(quay[5].x, quay[5].z) + .34, WH = '#f1eee6'; PK.rail(THREE, st, quay, .18, y0, .045, .86, WH); PK.rail(THREE, st, quay, .18, y0, .022, .56, '#c9d3d8'); PK.rail(THREE, st, quay, .18, y0, .022, .28, '#c9d3d8');}
// 树：路里侧一排（开花和不开花的相间），外侧绿带里是椰子树
const trees = [], palms = [], shrubs = [];
for (let u = 12, k = 0; u < U1; u += 17, k++) trees.push([u, HW + 3.4 + R() * 2.4, .86 + R() * .3, k % 3 === 1]);
for (let u = 22; u < U1; u += 29) trees.push([u, HW + 13 + R() * 5, .9 + R() * .3, R() < .3]);
const strip = u => {const q = PK.at(path, u, 0), c = near(quay, q.x, q.z); return c.v - HW - 5.14;};         // 外侧绿带在这里有多宽
for (let u = 4; u < U1 - 2; u += 14) if (strip(u) > 2.2) palms.push([u, -HW - Math.min(2, strip(u) * .5), .8 + R() * .15]);
for (let u = 1; u < U1; u += 1.25) {const w = strip(u); if (w < 1.6) continue; const pod = Math.floor(u / 7) % 2; if (!pod) shrubs.push([u + R() * .4, -HW - w * .5 - .25 + (R() - .5) * .5, .8 + R() * .4, R()]);}
const leafG = PK.leafMat(ctx, {color: '#5f9a3e'}), leafP = PK.leafMat(ctx, {color: '#5f9a3e', bloom: ['#f291b4', .5]}), leafS = PK.leafMat(ctx, {color: '#4f8f3c', bloom: ['#ffd9e4', .22]}), barkM = new THREE.MeshStandardMaterial({color: '#a58467', roughness: .9});
const kinds = [PK.crown(THREE, 5), PK.crown(THREE, 23)], sg = PK.shrubGeo(THREE), o = new THREE.Object3D(), inst = (g, m, arr, name, set, sh = true) => {const im = new THREE.InstancedMesh(g, m, Math.max(1, arr.length)); im.count = arr.length; arr.forEach((a, i) => {set(a, i, im); o.updateMatrix(); im.setMatrixAt(i, o.matrix);}); im.castShadow = sh; im.receiveShadow = true; im.name = name; im.computeBoundingSphere(); after.add(im); return im;};
const tset = ([u, v, s], i) => {const q = PK.at(path, u, v); o.position.set(q.x, g0(q.x, q.z), q.z); o.rotation.set(0, u * 2.4, 0); o.scale.setScalar(s);};
for (const bl of [true, false]) {const a = trees.filter(t => t[3] === bl), kd = kinds[bl ? 0 : 1]; inst(kd.leaf, bl ? leafP : leafG, a, bl ? '花树冠' : '树冠', tset); inst(kd.bark, barkM, a, '树干', tset);}
for (const [u, v, s] of trees) put(MD.pit, path, u, v);
inst(sg, leafS, shrubs, '灌木', tset);
const palmM = city.buildTrees({t: palms.map(([u, v, s]) => {const q = PK.at(path, u, v); return [q.x, q.z, 3, s];})}, true); for (const m of palmM) {m.name = '椰子树'; after.add(m);} for (const [u, v] of palms) put(MD.pit, path, u, v);
const stuffM = PK.stuffMat(ctx), stuff = new THREE.Mesh(st.join(), stuffM); stuff.castShadow = stuff.receiveShadow = true; stuff.name = '路边小件'; after.add(stuff);
// 草丛：贴着路缘、树池、石板带，草地里零星几丛
const tufts = [], flowers = [], tuft = (x, z, s, f) => {const c = near(path, x, z), q = near(quay, x, z); if (Math.abs(c.v) < HW + .03 || q.v < 5.17) return; (f ? flowers : tufts).push([x, z, s]);};
for (const sd of [-1, 1]) for (let u = 0; u < U1; u += .2) {if (R() < .34) continue; const q = PK.at(path, u + R() * .2, sd * (HW + .05 + R() * R() * .55)); tuft(q.x, q.z, .55 + R() * .6, R() < .055);}
for (let u = 0; u < UQ; u += .26) {if (R() < .4) continue; const q = PK.at(quay, u + R() * .2, 5.2 + R() * R() * .5); tuft(q.x, q.z, .5 + R() * .55, R() < .05);}
for (const [u, v] of [...trees, ...palms]) {const q = PK.at(path, u, v); for (let k = 0; k < 20; k++) {const a = R() * 6.28, r = 1.2 + R() * .35; tuft(q.x + Math.cos(a) * r, q.z + Math.sin(a) * r, .6 + R() * .6, R() < .12);}}
for (let k = 0; k < 700; k++) {const u = R() * U1, v = HW + .6 + R() * 15, q = PK.at(path, u, v), cl = Math.sin(q.x * .31) + Math.sin(q.z * .37 + 1); if (cl > .35) tuft(q.x, q.z, .5 + R() * .5, R() < .16);}
const col = new THREE.Color(), tm = PK.tuftMat(ctx), tint = (a, i, im) => {const b = .82 + .36 * R(); im.setColorAt(i, col.setRGB(b, b, b));}, tp = ([x, z, s]) => {o.position.set(x, g0(x, z), z); o.rotation.set(0, (x * 13 + z * 7) % 6.28, 0); o.scale.setScalar(s);};
inst(PK.tuftGeo(THREE), tm, tufts, '草丛', (a, i, im) => {tp(a); tint(a, i, im);}, false);
const PET = ['#ffffff', '#ffe27a', '#ffb3cf']; inst(PK.tuftGeo(THREE, true), tm, flowers, '小花', (a, i, im) => {tp(a); im.setColorAt(i, col.set(PET[i % 3]));}, false);

return {name: '沙坡尾外海堤，约 (-940, 275) → (-1005, 185)', names: ['高处', '走路', '蹲低', '看海'], lampsNew: lamps.map(([x, z, r = 9, a = .55]) => [x, z, r, '255,222,178', a]), lampsOld: [], noTree: (x, z) => near(path, x, z).d < 26, way: v => {roadMesh.visible = v !== 1;},
  cams: [look(path, 62, 3.2, 8.6, 110, 1.5, 0, 55), look(path, 88, .9, 1.7, 112, -.6, 1.1, 55), look(path, 96, HW - .75, .62, 99.6, HW + .12, .02, 50), look(path, 84, -9, 2.3, 112, -5, 1, 60)]};
}
