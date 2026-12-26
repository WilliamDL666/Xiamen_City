import {floralStreet} from './zsl_garden.js?v=1012';
import {freePix} from './freepix.js?v=1012';
import {connectStore,extraSigns} from './zhongshan_shops.js?v=1012';
import {paintSurface} from './anime.js?v=1012';
import {arcadeOn, historicArcades, paving} from './arcade_detail.js?v=1012';
// ---------- 中山路—中华城片区精修（玩法设计 2026-12-03，照百度全景实景对照）----------
// 实景（docs/img/实景_中山路/，对照记录在 docs/会话笔记/中山路中华城片区实景对照.md）：
//   · 骑楼是米白 / 奶油色石材，比游戏里亮、冷一些；窗玻璃深色，窗框白
//   · 整条步行街铺灰色花岗岩大板（浅灰，板缝细），不是深蓝灰的小方砖
//   · 骑楼廊口横梁上插一排小红旗；檐口白色线脚；不少楼顶有屋顶花园，绿植冒出女儿墙
//   · 街上有黑色铸铁路灯、垃圾桶、蓝底白字路牌；老字号店招挂在廊口横梁上
// 做法（不改 landmarks.js / xmmarks.js）：从场景里读中山路骑楼的实例化网格（材质名 qilou_body*，同 zsl_neon.js），
//   ① 楼身颜色照实景提亮压黄（改套件材质，不加绘制）；窗玻璃颜色压一档
//   ② 花岗岩铺装：沿中山路街心线铺一条贴地的面（1 次绘制）
//   ③ 檐口线脚 + 小红旗 + 屋顶绿植：一个顶点色网格（1 次）
//   ④ 路灯 + 垃圾桶 + 路牌杆：一个顶点色网格（1 次），灯罩一个发光网格（1 次，夜里亮）
//   ⑤ 老字号店招、中华城 / 来雅百货大招牌、路牌字：一张贴图集一个网格（1 次）
// 一共新增 6 次绘制 + 大中路口转角骑楼 5 次（路灯换成生图建模的铸铁路灯模型后：灯杆、灯罩各 1 次实例化，代码拼的灯罩网格不再建）。?nozslrefine 关掉，看改前
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeZslRefine(ctx, W) {
  if (/nozslrefine/.test(location.search) || !W || !W.zsl || W.zsl.length < 2) return null;
  const {THREE, scene} = ctx, V3 = THREE.Vector3, PI = Math.PI;
  const KIT = await fetch('../assets/qilou/kit.json?v=1012').then(r => r.json()).catch(() => null); if (!KIT) return null;
  const kits = Object.values(KIT);
  const Z = W.zsl;
  const segNear = (x, z) => {let bd = 1e9, bi = 0, bt = 0; for (let i = 0; i < Z.length - 1; i++) {const [ax, az] = Z[i], [bx, bz] = Z[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < bd) {bd = d; bi = i; bt = t;}} return {d: bd, i: bi, t: bt};};
  const hash = (a, b) => {const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s);};
  // 等骑楼建好（landmarks.js 是异步的）
  let ims = [];
  for (let n = 0; n < 60; n++) {ims = scene.children.filter(o => o.isInstancedMesh && /^qilou_body/.test(o.material && o.material.name || '')); if (ims.length) break; await new Promise(r => setTimeout(r, 1000));}
  if (!ims.length) {console.warn('中山路精修：没找到骑楼'); return null;}
  // 认出每种骑楼（同 zsl_neon.js）
  const PL = [];
  for (const im of ims) {
    const g = im.geometry; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
    let cand = kits.filter(k => Math.abs(k.w - w) < .8 && Math.abs(k.h - h) < 1.2);
    if (cand.some(k => k.corner)) {const p = g.attributes.position; let L = 0, R = 0; for (let i = 0; i < p.count; i++) {if (p.getZ(i) > -.6) {if (p.getX(i) < bb.min.x + .6) L++; if (p.getX(i) > bb.max.x - .6) R++;}} cand = cand.filter(k => k.corner === (L < R ? 'L' : 'R'));}
    const v = cand[0];
    const m4 = new THREE.Matrix4();
    for (let n = 0; n < im.count; n++) {im.getMatrixAt(n, m4); const x = m4.elements[12], z = m4.elements[14]; if (v && segNear(x, z).d <= 30) PL.push({mat: m4.clone(), v, x, z});}
  }
  // ① 楼身颜色：实景是米白、象牙白、奶油、浅灰白、淡黄几种石材色，比原来亮、冷。
  //   楼身材质有去饱和着色器（userData.desat），实例色会被它盖掉，所以直接改每种骑楼（21 个套件各一个材质）的颜色；
  //   套件按顺序轮这 5 种，相邻的楼一般是不同套件，所以沿街是一段一段不同的颜色。鹭江道那几栋同套件，跟着一起亮（实景也是米白）
  const BODY = ['#fffaf0', '#fff3de', '#fbf7ef', '#f5f3ee', '#fff0d2'];
  [...new Set(ims.map(o => o.material))].forEach((m, i) => {m.color.set(BODY[i % BODY.length]).multiplyScalar(1.34);});
  // 窗玻璃：landmarks.js 的 qGlow 是很亮的天蓝，实景窗玻璃偏深灰蓝 → 压成 #7f97a5（所有骑楼共用这一个材质）
  scene.traverse(o => {const m = o.material; if (o.isInstancedMesh && m && m.emissive && m.emissive.getHexString() === 'ffc46b') {m.color.set('#7f97a5'); m.userData.toy = true;}});   // 玩具风处理后颜色已经变了，按夜里的暖黄自发光认
  const toyM = o => {const m = new THREE.MeshStandardMaterial(o); m.userData.toy = true; return m;};

  // ---------- ② 花岗岩铺装 ----------
  const QF = 8.4;   // landmarks.js 中山路骑楼正面离街心 8.5 米
  {const [c, q] = ctx.cv(512, 512); let sd = 3; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    q.fillStyle = '#99948b'; q.fillRect(0, 0, 512, 512);
    // 一格 = 4 米 × 4 米：0.8 × 0.4 米的板，错缝
    const PX = 512 / 4;
    for (let r = 0; r < 10; r++) for (let k = -1; k < 6; k++) {const x0 = (k + (r % 2) * .5) * .8 * PX, y0 = r * .4 * PX, g = 172 + Math.floor(rn() * 24); q.fillStyle = `rgb(${g},${g - 4},${g - 11})`; q.fillRect(x0 + 1.2, y0 + 1.2, .8 * PX - 2.4, .4 * PX - 2.4);}
    for (let i = 0; i < 9000; i++) {const g = 110 + Math.floor(rn() * 90); q.fillStyle = `rgba(${g},${g - 2},${g - 8},.35)`; q.fillRect(rn() * 512, rn() * 512, 1.4, 1.4);}   // 花岗岩斑点
    const tex = ctx.ctex(arcadeOn ? paving(ctx,c) : c, true);
    const pts = []; for (let i = 0; i < Z.length - 1; i++) {const [ax, az] = Z[i], [bx, bz] = Z[i + 1], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(L / 2)); for (let s = 0; s < m; s++) pts.push([ax + (bx - ax) * s / m, az + (bz - az) * s / m]);} pts.push(Z[Z.length - 1]);
    const pos = [], uv = [], idx = []; let acc = 0;
    // 思明南路、新华路这种车行路口不铺（车道照旧）
    const carX = (x, z) => ctx.whereAmI ? /思明南路|新华路|公园南路|鹭江道/.test(ctx.whereAmI(x, z).split(' · ').pop()) && !/中山路/.test(ctx.whereAmI(x, z).split(' · ').pop()) : false;
    let prev = null;
    for (let k = 0; k < pts.length; k++) {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, [x, z] = pts[k];
      if (k) acc += Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1]);
      const skip = carX(x, z), base = pos.length / 3;
      for (const sg of [-1, 1]) {const px = x + nx * sg * QF, pz = z + nz * sg * QF; pos.push(px, Math.max(ctx.ground(px, pz), ctx.ground(x, z)) + .05, pz); uv.push(arcadeOn ? (sg+1)/2 : (sg * QF + QF) / 4, acc / 4);}
      if (prev !== null && !skip && !prev.skip) idx.push(prev.base, prev.base + 1, base, prev.base + 1, base + 1, base);
      prev = {base, skip};
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = toyM({map: tex, roughness: .95, envMapIntensity: .2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    // 夜里：和原来的地面一样吃全局灯光图（路灯光斑），不然铺装一盖街面就黑了（同 street.js 的 lit）
    const U = ctx.U; if (U && U.tLight) {m.onBeforeCompile = s => {s.uniforms.tLight = U.tLight; s.uniforms.uLB = U.uLB; s.uniforms.uNight = U.uNight;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvLW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLW;uniform float uNight;uniform sampler2D tLight;uniform vec4 uLB;vec3 LM(vec3 w){vec2 q=(w.xz-uLB.xy)/uLB.zw;return texture2D(tLight,q).rgb;}').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.08+LM(vLW)*2.2)*uNight;');};
      m.customProgramCacheKey = () => 'zslpave';}
    if (arcadeOn && U?.tLight) paintSurface(ctx, m, 'pavement');
    const pave = new THREE.Mesh(g, m); pave.receiveShadow = true; pave.name = 'zsl_refine_pave'; scene.add(pave);}

  // ---------- ③ 檐口线脚、小红旗、屋顶绿植 ----------
  const P = [], N = [], C = [];
  const addG = (geo, col, mat) => {geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(mat); const p = geo.attributes.position, n = geo.attributes.normal, k = new THREE.Color(col); for (let i = 0; i < p.count; i++) {P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(k.r, k.g, k.b);}};
  const L = (mat, x, y, z, ry = 0, rx = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new V3(1, 1, 1)).premultiply(mat);
  for (const {mat, v, x, z} of PL) {
    const ox = v.x0 || 0, Wd = v.bays * v.bay, f1 = (v.fascia || [4.4, 5.2])[1], top = v.top || v.h - 3;
    addG(new THREE.BoxGeometry(Wd - .2, .22, .3), '#f6f3ec', L(mat, ox + Wd / 2, top - .3, .12));         // 檐口白色线脚
    addG(new THREE.BoxGeometry(Wd - .2, .12, .2), '#efe9dd', L(mat, ox + Wd / 2, f1 + 3.4, .08));         // 二楼窗台通长线脚
    for (let k = 0; k < v.bays; k++) {                                                                 // 每根壁柱插一面小红旗（廊口横梁上方，斜伸向街）
      const px = ox + k * v.bay; addG(new THREE.CylinderGeometry(.03, .03, 1.5, 5), '#c9a24a', L(mat, px, f1 + .7, .5, 0, .55));
      addG(new THREE.BoxGeometry(.72, .48, .02), '#d4271c', L(mat, px + .38, f1 + 1.08, .78, 0, .55));}
    if (hash(Math.round(x), Math.round(z)) < .45) for (let k = 0; k < Math.max(2, v.bays); k++) {           // 屋顶花园：绿植冒出女儿墙
      const s = .7 + hash(k, x) * .6; addG(new THREE.SphereGeometry(s, 7, 5), hash(k, z) < .5 ? '#4f7d3b' : '#5f8c44', L(mat, ox + (k + .5) * Wd / Math.max(2, v.bays), top - .7 + s * .6, -1.6 - hash(x, k) * 2));}
  }
  // ---------- ④ 路灯、垃圾桶、路牌杆 ----------
  const P2 = [], N2 = [], C2 = [], GP = [], GN = [], GC = [];
  const addTo = (A, B, D) => (geo, col, mat) => {geo = geo.index ? geo.toNonIndexed() : geo; geo.applyMatrix4(mat); const p = geo.attributes.position, n = geo.attributes.normal, k = new THREE.Color(col); for (let i = 0; i < p.count; i++) {A.push(p.getX(i), p.getY(i), p.getZ(i)); B.push(n.getX(i), n.getY(i), n.getZ(i)); D.push(k.r, k.g, k.b);}};
  const addF = addTo(P2, N2, C2), addGlow = addTo(GP, GN, GC);
  const W4 = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(1, 1, 1));
  const SIGNS = [];   // 贴图集里的牌子：{tex 画法, w, h, mat}
  // 铸铁路灯：生图建模 12-03 交的低模（assets/bld/zsl_lamp.glb，386 面，八角台座 + 双臂两盏六角灯笼；原点杆底，灯臂沿 ±X）。两种材质各一个实例化网格 = 2 次绘制
  const LAMPS = [], lampGlb = ctx.GL ? await ctx.GL.loadAsync('../assets/bld/zsl_lamp.glb?v=1012').catch(() => null) : null;
  // 路灯、垃圾桶只摆在骑楼正前方（楼的局部坐标：沿立面 0～w，离立面 0～3.5 米），不摆进大中路这种横街路口
  const INV = PL.map(p => ({inv: p.mat.clone().invert(), x0: p.v.x0 || 0, w: p.v.bays * p.v.bay, x: p.x, z: p.z}));
  const _t = new V3();
  const fronted = (x, z) => INV.some(b => Math.abs(b.x - x) < 30 && Math.abs(b.z - z) < 30 && (_t.set(x, 0, z).applyMatrix4(b.inv), _t.x > b.x0 + .5 && _t.x < b.x0 + b.w - .5 && _t.z > 0 && _t.z < 3.5));
  {let acc = 0, nextL = 6, nextB = 18;
    for (let i = 0; i < Z.length - 1; i++) {const [ax, az] = Z[i], [bx, bz] = Z[i + 1], Lg = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / Lg, uz = (bz - az) / Lg, nx = -uz, nz = ux;
      for (let s = 0; s < Lg; s += 1) {const x = ax + ux * s, z = az + uz * s; acc += 1;
        const w = ctx.whereAmI ? ctx.whereAmI(x, z) : '', onCar = /思明南路|新华路|公园南路/.test(w.split(' · ').pop()) && !/中山路/.test(w.split(' · ').pop());
        if (acc >= nextL && !onCar && fronted(x + nx * (QF - 1.5), z + nz * (QF - 1.5)) && fronted(x - nx * (QF - 1.5), z - nz * (QF - 1.5))) {nextL = acc + 24;   // 路灯：两侧各一盏，每 24 米，立在廊柱外 1.5 米
          for (const sg of [-1, 1]) {let lx = x + nx * sg * (QF - 1.5), lz = z + nz * sg * (QF - 1.5);
            // 地编 12-03（总策划）：奶茶店「鹭岛茶语」（workshops.js）柜台正前方那盏挡住柜台镜头和排队的人 → 顺街往西挪 0.96 米，正好对齐西边那根廊柱（藏在柱子前面）
            if (Math.hypot(lx - -1613.6, lz - -1484.6) < 3) {lx -= ux * .96; lz -= uz * .96;}
            const y = ctx.ground(lx, lz);
            LAMPS.push([lx, y, lz, Math.atan2(ux, uz) + PI / 2]); ctx.addObs && ctx.addObs(lx, lz, .22, 4.4);
            if (lampGlb) continue;   // 有生图建模的铸铁路灯模型就用模型（下面实例化），没有才用代码拼的简化版
            addF(new THREE.CylinderGeometry(.16, .22, .5, 8), '#1f2326', W4(lx, y + .25, lz)); addF(new THREE.CylinderGeometry(.07, .09, 3.6, 8), '#22272b', W4(lx, y + 2.3, lz));
            addF(new THREE.BoxGeometry(1.1, .06, .06), '#22272b', W4(lx, y + 3.9, lz, Math.atan2(ux, uz) + PI / 2));
            for (const e of [-.5, .5]) {const hx = lx + ux * e, hz = lz + uz * e; addF(new THREE.CylinderGeometry(.13, .1, .12, 8), '#22272b', W4(hx, y + 4.0, hz)); addGlow(new THREE.SphereGeometry(.2, 10, 8), '#fff4dc', W4(hx, y + 3.72, hz));}}}
        const bsg = (Math.floor(acc / 48) % 2) ? 1 : -1;
        if (acc >= nextB && !onCar && fronted(x + nx * bsg * (QF - 1.2) + ux * 3, z + nz * bsg * (QF - 1.2) + uz * 3) && fronted(x + nx * bsg * (QF - 1.2) + ux * 3.5, z + nz * bsg * (QF - 1.2) + uz * 3.5)) {nextB = acc + 48;   // 垃圾桶：每 48 米一对（可回收蓝、其他灰）
          const sg = bsg, lx = x + nx * sg * (QF - 1.2) + ux * 3, lz = z + nz * sg * (QF - 1.2) + uz * 3, y = ctx.ground(lx, lz);
          addF(new THREE.BoxGeometry(.42, .85, .42), '#2f6fa8', W4(lx, y + .43, lz)); addF(new THREE.BoxGeometry(.42, .85, .42), '#6d7378', W4(lx + ux * .5, y + .43, lz + uz * .5));
          ctx.addObs && ctx.addObs(lx + ux * .25, lz + uz * .25, .5, 1.0);}}}}
  // 路牌：大中路口、思明南路口（实景：蓝底白字，中英文）
  for (const [tx, tz, txt] of [[-1660, -1487, '中山路 · 大中路'], [-1410, -1513, '中山路 · 思明南路'], [-1380, -1516, '中山路 · 思明南路']]) {
    const s = segNear(tx, tz), [ax, az] = Z[s.i], [bx, bz] = Z[s.i + 1], Lg = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / Lg, uz = (bz - az) / Lg, lx = tx - uz * (QF - 1.2), lz = tz + ux * (QF - 1.2), y = ctx.ground(lx, lz);
    addF(new THREE.CylinderGeometry(.05, .05, 2.9, 6), '#9aa3aa', W4(lx, y + 1.45, lz)); ctx.addObs && ctx.addObs(lx, lz, .12, 3);
    SIGNS.push({w: 1.5, h: .5, both: true, m: W4(lx, y + 2.65, lz, Math.atan2(ux, uz) + PI / 2), draw: (q, W_, H) => {q.fillStyle = '#1f4f9c'; q.fillRect(0, 0, W_, H); q.strokeStyle = '#fff'; q.lineWidth = 6; q.strokeRect(8, 8, W_ - 16, H - 16); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${H * .38}px "Microsoft YaHei",sans-serif`; q.fillText(txt, W_ / 2, H * .42); q.font = `${H * .18}px Arial`; q.fillText('ZHONGSHAN RD', W_ / 2, H * .78);}});}

  // ---------- ⑤ 老字号店招（挂在廊口横梁上，盖住原来的品类字招牌）----------
  // 位置：照网上公开地址估（黄则和：中山路 22 号，靠鹭江道那头；叶氏麻糍：局口街一带；赵小姐的店：中山路中段），实景全景里确认过的写在交接文档
  const SHOP = [
    {n: '黄则和花生汤', sub: '创于 1945 年', at: [-1960, -1446], side: 1, bg: '#a8231a', fg: '#f6d27a'},
    {n: '叶氏麻糍', sub: '传统手工', at: [-1560, -1500], side: 1, bg: '#2b2b2b', fg: '#f3e2b0'},
    {n: '赵小姐的店', sub: '鼓浪屿手信', at: [-1720, -1475], side: -1, bg: '#f4ead2', fg: '#7a2a1c'},
    {n: '傅陈月华沙茶面', sub: '中山路店', at: [-1640, -1490], side: -1, bg: '#c8382c', fg: '#fff3dc'},
    ...extraSigns(),
  ];
  const sideOf = (p, x, z) => {const s = segNear(x, z), [ax, az] = Z[s.i], [bx, bz] = Z[s.i + 1]; return Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax)) || 1;};
  for (const S of SHOP) {
    let best = null, bd = 1e9; for (const p of PL) {if (p.shop||sideOf(null, p.x, p.z) !== S.side) continue; const d = Math.hypot(p.x - S.at[0], p.z - S.at[1]); if (d < bd) {bd = d; best = p;}}
    if (!best || bd > 90) continue; const v = best.v, ox = v.x0 || 0, Wd = v.bays * v.bay, [f0, f1] = v.fascia || [4.4, 5.2];
    // landmarks.js 的品类字招牌是每个开间一块、贴在立面前 0.17 米 → 老字号牌子放在正中那个开间、立面前 0.24 米，正好盖住原来那块
    const kb = Math.floor(v.bays / 2); best.shop = S;
    connectStore(ctx,S,best.mat,ox+Wd*.5);
    SIGNS.push({w: v.bay - .3, h: (f1 - f0) * 1.05, m: L(best.mat, ox + (kb + .5) * v.bay, (f0 + f1) / 2, .24), draw: (q, W_, H) => {q.fillStyle = S.bg; q.fillRect(0, 0, W_, H); q.strokeStyle = S.fg; q.lineWidth = 4; q.strokeRect(5, 5, W_ - 10, H - 10);
      q.fillStyle = S.fg; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${H * .62}px "KaiTi","STKaiti","Microsoft YaHei",serif`; q.fillText(S.n, W_ / 2, H * .54, W_ * .9);}});
  }
  // 中华城、来雅百货：大招牌，从导览落脚点朝楼射一条线找到立面，贴在立面前 0.15 米
  const rc = new THREE.Raycaster();
  const facade = (sx, sz, yaw, y) => {const o = new V3(sx, y, sz), d = new V3(Math.sin(yaw), 0, Math.cos(yaw)); rc.set(o, d); rc.far = 60;
    const cand = scene.children.filter(c => c.visible && c !== scene && (() => {const b = new THREE.Box3().setFromObject(c); return !b.isEmpty() && b.distanceToPoint(o) < 60 && b.max.x - b.min.x < 400;})());
    const hit = rc.intersectObjects(cand, true).find(h => h.object.isMesh && !h.object.isInstancedMesh); return hit ? hit.point : null;};
  for (const [name, txt, sub, bg, fg, w, h, dy] of [['中华城', '中华城', 'C-CITY', '#b22a1f', '#fff4dc', 8, 1.6, 7.2], ['莱雅百货', '来雅百货', 'LAIYA', '#f7f2e6', '#b3261b', 6, 1.3, 6.4]]) {
    if (name === '中华城' && !/[?&]oldmalls4\b/.test(location.search)) continue;   // 地编 12-24：新外壳自己有招牌，这块只留给旧模型
    const sp = (ctx.spots || []).find(s => s.name === name); if (!sp) continue; const y = ctx.ground(sp.x, sp.z), yaw = sp.yaw || 0, p = facade(sp.x, sp.z, yaw, y + dy); if (!p) continue;
    SIGNS.push({w, h, m: W4(p.x - Math.sin(yaw) * .15, p.y, p.z - Math.cos(yaw) * .15, yaw + PI), draw: (q, W_, H) => {q.fillStyle = bg; q.fillRect(0, 0, W_, H); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle';
      q.font = `bold ${H * .6}px "Microsoft YaHei",sans-serif`; q.fillText(txt, W_ * .42, H * .54, W_ * .62); q.font = `bold ${H * .3}px Arial`; q.fillText(sub, W_ * .84, H * .56, W_ * .26);}});
  }
  // 牌子画进一张贴图集（每块 512 宽，按比例高）
  let signMesh = null;
  if (SIGNS.length) {
    const AW = 1024, items = SIGNS.map(s => ({...s, pw: 512, ph: Math.max(64, Math.round(512 * s.h / s.w))}));
    let x = 0, y = 0, row = 0; for (const it of items) {if (x + it.pw > AW) {x = 0; y += row; row = 0;} it.ax = x; it.ay = y; x += it.pw; row = Math.max(row, it.ph);}
    const AH = THREE.MathUtils.ceilPowerOfTwo(y + row), [cv, q] = ctx.cv(AW, AH);
    for (const it of items) {q.save(); q.translate(it.ax, it.ay); q.beginPath(); q.rect(0, 0, it.pw, it.ph); q.clip(); it.draw(q, it.pw, it.ph); q.restore();}
    const t = freePix(ctx.ctex(cv, false), '精修招牌'), gs = [];
    for (const it of items) {for (const back of it.both ? [0, 1] : [0]) {const pg = new THREE.PlaneGeometry(it.w, it.h), uv = pg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, (it.ax + uv.getX(k) * it.pw) / AW, 1 - (it.ay + (1 - uv.getY(k)) * it.ph) / AH);
      if (back) pg.rotateY(PI).translate(0, 0, -.01); pg.applyMatrix4(it.m); gs.push(pg.toNonIndexed());}}
    const sm = toyM({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25, roughness: .6});
    signMesh = new THREE.Mesh(mergeGeometries(gs), sm); signMesh.name = 'zsl_refine_signs'; scene.add(signMesh);
    ctx.onTod && ctx.onTod.push(tt => {sm.emissiveIntensity = .25 + (tt.night || 0) * .6;});
  }
  // ---- 合成网格 ----
  const mk = (Pa, Na, Ca, mat, name) => {if (!Pa.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pa, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Na, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Ca, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;};
  const detail = mk(P, N, C, toyM({vertexColors: true, roughness: .6}), 'zsl_refine_detail');
  const furn = mk(P2, N2, C2, toyM({vertexColors: true, roughness: .45, metalness: .2}), 'zsl_refine_street');
  const glowM = toyM({vertexColors: true, emissive: '#ffe7b0', emissiveIntensity: .15}); const glow = mk(GP, GN, GC, glowM, 'zsl_refine_lamps'); if (glow) glow.castShadow = false;
  ctx.onTod && ctx.onTod.push(tt => {glowM.emissiveIntensity = .15 + (tt.night || 0) * 2.4;});
  const lampIMs = [];
  if (lampGlb && LAMPS.length) {
    const byMat = new Map(); lampGlb.scene.updateMatrixWorld(true);
    lampGlb.scene.traverse(o => {if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrixWorld); const k = o.material; if (!byMat.has(k)) byMat.set(k, []); byMat.get(k).push(g);});
    const m4 = new THREE.Matrix4();
    for (const [mat, gs] of byMat) {
      const g = gs.length > 1 ? mergeGeometries(gs) : gs[0]; if (!g) continue; mat.userData.toy = true;
      if (mat.userData.lit || /glass/.test(mat.name)) {mat.emissive = mat.color.clone(); mat.emissiveIntensity = .1; ctx.onTod && ctx.onTod.push(tt => {mat.emissiveIntensity = .1 + (tt.night || 0) * 2.2;});}   // 灯罩夜里亮
      const im = new THREE.InstancedMesh(g, mat, LAMPS.length); im.name = 'zsl_refine_lamp_' + (mat.name || 'm'); im.castShadow = !(mat.userData.lit || /glass/.test(mat.name)); im.receiveShadow = true;
      LAMPS.forEach(([x, y, z, ry], i) => {m4.compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new V3(1, 1, 1)); im.setMatrixAt(i, m4);});
      im.computeBoundingSphere(); ctx.scene.add(im); lampIMs.push(im);}
  }
  // ---------- ⑥ 大中路口圆弧转角骑楼（生图建模 12-03：assets/bld/zsl_corner.glb，16 × 16 米，原点占地中心，正面 +Z、右侧 +X，圆弧转角在 +X +Z 角）----------
  // 实景 06：大中路往南看，路口对面（中山路南侧）一栋奶油黄圆弧转角楼。游戏里南侧骑楼排到 x −1658 就断了，缺口里是一栋窄的明黄色城市楼块。
  // 摆法：西墙贴着那排骑楼的东头，正面对中山路（朝北）、圆弧转角朝东北（路口那边）→ 模型 z 镜像（正面 +Z 朝北时 +X 要朝东），再转 8° 顺着街
  let corner = null;
  {const g = await (ctx.GL ? ctx.GL.loadAsync('../assets/bld/zsl_corner.glb?v=1012').catch(() => null) : null);
    if (g) {const a = .1396, ex = Math.cos(a), ez = -Math.sin(a), bx = Math.sin(a), bz = Math.cos(a);   // ex/ez 沿街朝东；bx/bz 朝南（楼的进深方向）
      const cx = -1658 + 8.75 * ex + 8.3 * bx, cz = -1478 + 8.75 * ez + 8.3 * bz, y = ctx.ground(cx, cz);
      corner = g.scene; corner.name = 'zsl_refine_corner'; corner.position.set(cx, y, cz); corner.rotation.y = a; corner.scale.set(1, 1, -1);
      corner.traverse(o => {if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; m.userData.toy = true;
        if (/win/.test(m.name) || m.userData.lit) {m.emissive = new THREE.Color('#ffd9a0'); m.emissiveIntensity = 0; ctx.onTod && ctx.onTod.push(tt => {m.emissiveIntensity = .35 * (tt.night || 0);});}});   // 窗夜里亮一点
      ctx.scene.add(corner);
      // 原地的城市楼块（那栋窄的明黄色楼和占地里的楼）藏掉
      if (ctx.city && ctx.city.hideAt) {ctx.city.hideAt(cx, cz, 11); ctx.city.hideAt(-1652, -1455, 8);}
      // 挡人：占地四个角
      const c4 = [[-8.6, -8.3], [8.3, -8.3], [8.3, 8.3], [-8.6, 8.3]].map(([lx, lz]) => [cx + lx * ex - lz * bx, cz + lx * ez - lz * bz]);
      const coll = {p: c4, bb: [Math.min(...c4.map(p => p[0])), Math.min(...c4.map(p => p[1])), Math.max(...c4.map(p => p[0])), Math.max(...c4.map(p => p[1]))]};
      if (ctx.addColl) ctx.addColl(coll); else if (ctx.colliders) ctx.colliders.push(coll);}}
  console.log(`中山路精修：楼 ${PL.length} 栋换色、铺装 1 条、牌子 ${SIGNS.length} 块、路灯 ${LAMPS.length} 盏${lampGlb ? "（铸铁路灯模型）" : ""}，新增 ${[detail, furn, glow, signMesh].filter(Boolean).length + 1 + lampIMs.length} 次绘制${corner ? "，大中路口转角骑楼 1 栋（5 种材质 5 次）" : ""}`);
  return ctx.zslRefine = {flowers:floralStreet(ctx,W,PL), heritage:historicArcades(ctx, W, PL), PL, signs: SIGNS.length, meshes: [detail, furn, glow, signMesh, ...lampIMs], lamps: LAMPS.length, corner};
}
