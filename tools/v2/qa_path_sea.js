// 样板段：海边步道（沙坡尾外海堤，用户第一张截图）。由 qa_path.html 载入，B 是公用的底子
export const C = [-960, 245];
export default async function sea(B) {
const {THREE, ctx, scene, W, ground, PK, RF, real, before, after, text, cut, look} = B;
// ---- 海堤（landmarks.js 原代码：墙、栏杆、5 米石板带）、压顶和水线（lake_edge.js）----
{const L = await text('landmarks.js');
  let s = cut(L, "    const stone = new THREE.MeshStandardMaterial({map: img('seaworn_stone_tiles')", '    ctx._seawallPosts = posts;');
  const W2 = {...W, coast: W.coast.map((l, i) => i === 4 ? l : []).map(l => l.length ? l : [[0, 0]])};
  s = s.replace('if (y0 > 6 || y1 > 6) continue;', 'if (y0 > 6 || y1 > 6 || Math.hypot(x0 + 960, z0 - 245) > 420) continue;');
  const f = new (Object.getPrototypeOf(async () => {}).constructor)('THREE', 'ctx', 'W', 'ground', 'img', 'scene', s + '\nreturn {posts, balM, wall: null};');
  for (const on of [false, true]) {real(on); const G = on ? after : before, r = await f(THREE, ctx, W2, ground, ctx.img, G), o = new THREE.Object3D(), im = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, 1, .22).translate(0, .5, 0), r.balM, r.posts.length);
    r.posts.forEach(([x, y, z], k) => {o.position.set(x, y, z); o.scale.set(1, .95, 1); o.updateMatrix(); im.setMatrixAt(k, o.matrix);}); G.add(im);}}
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

const path = RF.LS.find(q => q.type === 'sea').path, HW = 2.6, U = path[path.length - 1].u, s0 = 0;
const at0 = (x, z) => path.reduce((m, p) => Math.hypot(p.x - x, p.z - z) < Math.hypot(m.x - x, m.z - z) ? p : m).u, k = at0(-940, 268);
return {name: '沙坡尾外海堤，(-893, 312) → (-993, 200)', names: ['高处', '走路', '蹲低', '看海', '路头'],
  cams: [look(path, k, 3.2, 8.6, k + 48, 1.5, 0, 55), look(path, k + 26, .9, 1.7, k + 50, -.6, 1.1, 55), look(path, k + 34, HW - .75, .62, k + 37.6, HW + .12, .02, 50), look(path, k + 22, -9, 2.3, k + 50, -5, 1, 60), look(path, 1, 1, 2.2, 22, 0, .5, 58)]};
}
