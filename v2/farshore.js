// 厦门岛已按真实海岸线连成一片。远处集美、翔安和海沧仅作山海背景。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeFarShore(ctx) {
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
  shore([[-8100,-13850],[-4100,-13930],[-1260,-13750],[640,-14140],[3030,-16400],[6800,-16630],[9160,-15470],[12650,-14100],[16500,-13300]],[0,-1],240,1.3);
  // 西岸（海沧）
  shore([[-8500, 4500], [-8900, 500], [-9200, -3500], [-9000, -7500], [-8300, -11800]], [-1, 0], 300, 4.1);

  // ---- 断头收尾 ----
  const box = (w, h, d, x, y, z, ry, c) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); G.push(col(g, c));};
  const BLK = [];
  // 车行高架在地图北界外停在半空的端头（2026-12-10 北扩后从数据里找：world.json decks 里车行桥面、端头在北界以北、离地 4 米以上、没有别的桥面接着）：
  //   端头下面加桥墩 + 盖梁，桥面上一排红白防撞墩 + 一根封路牌杆，挡车。原来写死的 decks[184] / decks[1] 两个端头，北扩后已经接上北边的高架了
  {const D = (ctx.W && ctx.W.decks) || [], NB = ctx.W && ctx.W.bounds ? ctx.W.bounds[1] : -7961, E = [];
    for (const d of D) E.push(d.p[0], d.p[d.p.length - 1]);
    for (const d of D) {if (d.k !== 'car' || d.p.length < 2) continue;
      for (const [e, f] of [[d.p[d.p.length - 1], d.p[d.p.length - 2]], [d.p[0], d.p[1]]]) {const y = e[2] || 0;
        if (e[1] > NB + 60 || e[1] < -11000 || y < 4 || E.some(q => q !== e && Math.hypot(q[0] - e[0], q[1] - e[1]) < 3)) continue;
        const [x, z] = e, l = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, ux = (e[0] - f[0]) / l, uz = (e[1] - f[1]) / l, ry = Math.atan2(ux, uz), w = Math.max(6, d.w || 8), nb = Math.ceil(w / 2.1), hw = nb * 2.1 / 2;
        box(w, y - .9, 2.4, x - ux * 1.5, (y - .9) / 2, z - uz * 1.5, ry, '#b9b4a8'); box(w + 2, 1.2, 3.2, x - ux * 1.5, y - .5, z - uz * 1.5, ry, '#a9a498');   // 桥墩 + 盖梁
        for (let k = 0; k < nb; k++) box(2.1, 1.1, .7, x - ux * .6 + (-uz) * (-hw + 1.05 + k * 2.1), y + .55, z - uz * .6 + ux * (-hw + 1.05 + k * 2.1), ry, k % 2 ? '#ffffff' : '#d9342b');
        box(.12, 2.2, .12, x - ux * 1.2 + (-uz) * (hw + .4), y + 1.1, z - uz * 1.2 + ux * (hw + .4), 0, '#5d6266');
        BLK.push({x: x - ux * .6, z: z - uz * .6, ux, uz, w: hw, y0: y - 1.1});}}}
  // 原高架北端保留桥台
  {const x = 5794.8, z = -11517.3, h = 14.55; box(16, h, 10, x, h / 2, z - 4, 0, '#b9b4a8');}
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const b of BLK) {if (y < b.y0) continue; const dx = x - b.x, dz = z - b.z, a = dx * b.ux + dz * b.uz, t = dx * -b.uz + dz * b.ux; if (Math.abs(a) < .6 && Math.abs(t) < b.w) return true;} return false;});

  const m = new THREE.MeshLambertMaterial({vertexColors: true}); m.userData.noToy = true;
  const me = new THREE.Mesh(mergeGeometries(G.map(g => col(g))), m); me.name = 'farshore'; me.receiveShadow = false; me.castShadow = false; me.frustumCulled = false; scene.add(me);
  return me;
}
