// ---------- 地图北边界外：远处的对岸和山（地编 2026-12-05，总策划：机场三面是海，飞机爬升、进近往下看不能是白地）----------
// 海本身是 main.js 的大海面（岸线贴图范围外已改成深海）。这里只加远处很简单的对岸剪影：
//   · 北岸：集美—翔安方向（机场北边 4～5 公里），前面一条平平的岸、后面起伏的山；北边那座跨海桥（world.json decks[147]）的桥头落在这条岸上
//   · 西岸：海沧方向（地图西边界外 4～5 公里）
// 顺带两处断头收尾：东北那段车行高架（decks[184] / decks[1]）在边界外停在半空 → 加桥墩、防撞墩、封路牌；跨海桥北头加桥台。
// 山是一张顶点色网格（雾里慢慢淡掉），不挡人不挡车。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeFarShore(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  const G = [], col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.color) {const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3));} return g;};
  const hash = n => {const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v);};
  // 一条岸：path（岸线，从一头到另一头）、back（往陆地里的方向）、H（山高）
  function shore(path, back, H, seed) {
    const bl = Math.hypot(...back), bx = back[0] / bl, bz = back[1] / bl;
    const S = []; for (let i = 0; i + 1 < path.length; i++) {const a = path[i], b = path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 80); for (let k = 0; k < n; k++) S.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);} S.push(path[path.length - 1]);
    const D = [[-30, -2], [0, 1.2], [140, 2], [260, .12], [450, .5], [650, 1], [900, .7], [1200, .3], [1600, .05]];   // 往里多少米、高（小于 3 的是米；其余是山高的比例）
    const lowC = new THREE.Color('#8fa184'), midC = new THREE.Color('#7a9488'), hiC = new THREE.Color('#7f97a6'), beachC = new THREE.Color('#cdbf9c');
    const pos = [], colA = [];
    const pt = (i, j) => {const [x, z] = S[i], [d, f] = D[j], hs = H * (.45 + .55 * Math.abs(Math.sin(i * .21 + seed) * Math.cos(i * .07 + seed * 2))) * (.8 + .4 * hash(i + seed * 100)), y = j <= 2 ? f : f * hs + 2;
      const c = j <= 1 ? beachC : j === 2 ? lowC : y > hs * .6 ? hiC : midC; return [[x + bx * d, y, z + bz * d], c];};
    for (let i = 0; i + 1 < S.length; i++) for (let j = 0; j + 1 < D.length; j++) {const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)];
      for (const k of [0, 1, 2, 0, 2, 3]) {pos.push(...q[k][0]); colA.push(q[k][1].r, q[k][1].g, q[k][1].b);}}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colA, 3)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) {const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, ...t);} g.computeVertexNormals();}
    G.push(g);
  }
  // 北岸（集美—翔安）：经过跨海桥北头 (5795, −11517) 的南边一点，让桥头落在岸上
  shore([[-7000, -12700], [-2500, -12250], [2000, -11850], [5800, -11460], [9500, -11150], [13500, -10450], [17500, -9300]], [0, -1], 240, 1.3);
  // 西岸（海沧）
  shore([[-8500, 4500], [-8900, 500], [-9200, -3500], [-9000, -7500], [-8300, -11800]], [-1, 0], 300, 4.1);

  // ---- 断头收尾 ----
  const box = (w, h, d, x, y, z, ry, c) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); G.push(col(g, c));};
  const BLK = [];
  // 东北车行高架两条在边界外停在半空（高 9.1 米）：端头下面加桥墩，桥面上加红白防撞墩，挡车
  for (const [x, z, dx, dz] of [[4095.4, -6533.7, 17.9, 1.3], [4125.3, -6542.3, 22.1, 2.4]]) {const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l, ry = Math.atan2(ux, uz);
    box(13, 8.2, 2.4, x - ux * 1.5, 4.1, z - uz * 1.5, ry, '#b9b4a8'); box(15, 1.2, 3.2, x - ux * 1.5, 8.6, z - uz * 1.5, ry, '#a9a498');   // 桥墩 + 盖梁
    for (let k = 0; k < 6; k++) box(2.1, 1.1, .7, x - ux * .6 + (-uz) * (-5.25 + k * 2.1), 9.65, z - uz * .6 + ux * (-5.25 + k * 2.1), ry, k % 2 ? '#ffffff' : '#d9342b');
    box(.12, 2.2, .12, x - ux * 1.2 + (-uz) * 6.2, 10.2, z - uz * 1.2 + ux * 6.2, 0, '#5d6266');
    BLK.push({x: x - ux * .6, z: z - uz * .6, ux, uz, w: 6.6, y0: 8});}
  // 跨海桥北头：桥台（从岸到桥面）
  {const x = 5794.8, z = -11517.3, h = 14.55; box(16, h, 10, x, h / 2, z - 4, 0, '#b9b4a8');}
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const b of BLK) {if (y < b.y0) continue; const dx = x - b.x, dz = z - b.z, a = dx * b.ux + dz * b.uz, t = dx * -b.uz + dz * b.ux; if (Math.abs(a) < .6 && Math.abs(t) < b.w) return true;} return false;});

  const m = new THREE.MeshLambertMaterial({vertexColors: true}); m.userData.noToy = true;
  const me = new THREE.Mesh(mergeGeometries(G.map(g => col(g))), m); me.name = 'farshore'; me.receiveShadow = false; me.castShadow = false; me.frustumCulled = false; scene.add(me);
  console.log('远处对岸：北岸、西岸、断头收尾 2 处');
  return me;
}
