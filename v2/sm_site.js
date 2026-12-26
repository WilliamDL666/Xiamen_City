// ---------- SM 两期周边（生图建模 2026-12-10，用户反馈「树穿到楼里」「整体环境要更好一些」）----------
// 数据：v2/data/sm_site.json（tools/v2/sm_site_gen.py 生成：占地多边形、2 米铺装格子、摆件；生成时查过不压车道、不压别的楼）
// 1. 占地里不长城市树、不立路灯、不摆街具：ctx.noTree / ctx.noProp（city.js、street.js 认这两个钩子）；已经画好的树、路灯实例缩成 0，近处街具那层重建
// 2. 两期占地外、马路内那一圈：地砖铺装（不是平涂的绿）、路边绿化带（草 + 灌木）
// 3. 摆件：行道树、广场灯、花坛 + 长椅、SM 立牌 + 旗杆、户外大屏、出租车 / 网约车落客区、地下车库入口、一期背后露天停车位、二期小喷泉
// 接口：makeSmSite(ctx) → Promise<{group, inFoot}>（sm_bridge_in.js 摆好天桥以后调）
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeSmSite(ctx) {
  const {THREE: T, scene, cv, ctex} = ctx, ground = ctx.ground || (() => 0);
  const D = await (await fetch('data/sm_site.json?v=1012')).json();
  const FOOT = Object.values(D.foot);
  const pip = (x, z, P) => {let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) {const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c;} return c;};
  const segd = (x, z, a, b) => {const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);};
  const BB = FOOT.map(P => {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);} return [x0, x1, z0, z1];});
  // 点在任一占地里，或者离占地边不到 m 米
  const inFoot = (x, z, m = 0) => FOOT.some((P, k) => {const b = BB[k]; if (x < b[0] - m || x > b[1] + m || z < b[2] - m || z > b[3] + m) return false;
    if (pip(x, z, P)) return true; if (m <= 0) return false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (segd(x, z, P[j], P[i]) < m) return true; return false;});

  // ---- 1. 占地里不长树、不立路灯、不摆街具 ----
  {const pT = ctx.noTree; ctx.noTree = (x, z, sc = 1) => inFoot(x, z, 1 + 2.6 * sc) || !!(pT && pT(x, z, sc));
    const pP = ctx.noProp; ctx.noProp = (x, z) => inFoot(x, z, .8) || !!(pP && pP(x, z));
    const m4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0), p = new T.Vector3(); let n = 0;
    scene.traverse(o => {if (!o.isInstancedMesh || !(o.userData.tree || o.userData.lamp)) return; let ch = false;
      for (let i = 0; i < o.count; i++) {o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (inFoot(p.x, p.z, o.userData.tree ? 3.5 : .8)) {o.setMatrixAt(i, zero); ch = true; n++;}}
      if (ch) {o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere && o.computeBoundingSphere();}});
    // 近处那层（街具、树池）已经画好的：收掉，city.update 下一轮按新钩子重画
    const all = BB.reduce((a, b) => [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3])], [1e9, -1e9, 1e9, -1e9]);
    for (const c of (ctx.city && ctx.city.chunks) || []) if (c.near && c.cx > all[0] - 300 && c.cx < all[1] + 300 && c.cz > all[2] - 300 && c.cz < all[3] + 300) {
      for (const m of c.near) {scene.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose();} c.near = null;}
    console.log(`SM 周边：占地里藏掉城市树 / 路灯 ${n} 棵（根）`);}

  const group = new T.Group(); group.name = 'sm_site'; scene.add(group);
  const MS = (p) => {const m = new T.MeshStandardMaterial(p); m.userData.toy = true; return m;};
  // ---- 2. 铺装 + 绿化带 ----
  {const tile = cv(512, 512), [c1, g1] = tile; g1.fillStyle = '#b9b2a6'; g1.fillRect(0, 0, 512, 512);
    // 600 × 300 毫米广场砖，错缝；每 4 米一条深色压边带（贴图 4 米一张）
    const pw = 512 / 4 * .6, ph = 512 / 4 * .3;
    for (let r = 0; r * ph < 512; r++) for (let k = -1; k * pw < 512; k++) {const x = k * pw + (r % 2 ? pw / 2 : 0), y = r * ph, v = 168 + Math.floor(Math.random() * 26);
      g1.fillStyle = `rgb(${v + 14},${v + 8},${v - 4})`; g1.fillRect(x + 1.5, y + 1.5, pw - 3, ph - 3);}
    g1.fillStyle = '#8f8a82'; g1.fillRect(0, 0, 512, 10); g1.fillRect(0, 0, 10, 512);
    const tP = ctex(c1, true); tP.wrapS = tP.wrapT = T.RepeatWrapping;
    const [c2, g2] = cv(256, 256); g2.fillStyle = '#5f8f45'; g2.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {const x = Math.random() * 256, y = Math.random() * 256, v = Math.random(); g2.strokeStyle = v < .33 ? '#4f7f3a' : v < .66 ? '#6fa052' : '#83b062'; g2.lineWidth = 1.2; g2.beginPath(); g2.moveTo(x, y); g2.lineTo(x + (Math.random() - .5) * 3, y - 3 - Math.random() * 4); g2.stroke();}
    const tG = ctex(c2, true); tG.wrapS = tG.wrapT = T.RepeatWrapping;
    const paveM = MS({map: tP, roughness: .92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    const grassM = MS({map: tG, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
    const G = D.G, buf = [[], []], uvs = [[], []];
    for (const [i, j, g] of D.pave) {const x0 = i * G, z0 = j * G, x1 = x0 + G, z1 = z0 + G, sc = g ? 3 : 4;
      const P4 = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => [x, ground(x, z) + .05, z]);
      for (const k of [0, 1, 2, 0, 2, 3]) {buf[g].push(...P4[k]); uvs[g].push(P4[k][0] / sc, -P4[k][2] / sc);}}
    for (const g of [0, 1]) {if (!buf[g].length) continue; const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(buf[g], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uvs[g], 2)); geo.computeVertexNormals();
      const m = new T.Mesh(geo, g ? grassM : paveM); m.receiveShadow = true; group.add(m);}}

  // ---- 3. 摆件（顶点色合并成一块）----
  const VC = [], vcM = MS({vertexColors: true, roughness: .75, metalness: .05});
  const col = new T.Color();
  const add = (geo, x, y, z, ry, c) => {geo = geo.index ? geo.toNonIndexed() : geo; if (ry) geo.rotateY(ry); geo.translate(x, y, z); col.set(c); const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;} geo.setAttribute('color', new T.BufferAttribute(a, 3)); if (geo.attributes.uv) geo.deleteAttribute('uv'); VC.push(geo);};
  // 本地 (a, b)（b 沿 ry 方向）→ 世界
  const L = (it, a, b) => [it.x + a * Math.cos(it.a) + b * Math.sin(it.a), it.z - a * Math.sin(it.a) + b * Math.cos(it.a)];
  const box = (it, a, y, b, w, h, d, c, ry = 0) => {const [x, z] = L(it, a, b); add(new T.BoxGeometry(w, h, d).translate(0, h / 2, 0), x, ground(x, z) + y, z, it.a + ry, c);};
  const cyl = (x, y, z, r0, r1, h, c, seg = 10) => add(new T.CylinderGeometry(r1, r0, h, seg).translate(0, h / 2, 0), x, y, z, 0, c);
  const ico = (x, y, z, r, c, det = 1) => add(new T.IcosahedronGeometry(r, det), x, y, z, 0, c);
  const obs = (x, z, r, h) => ctx.addObs && ctx.addObs(x, z, r, h);
  const TEX = [];   // 带字的面板：[材质, 几何]
  const panel = (it, a, b, y, w, h, canvasFn, back = false, emis = .35) => {const [c, g] = cv(512, Math.round(512 * h / w)); canvasFn(g, 512, Math.round(512 * h / w)); const t = ctex(c, false);
    const m = MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: emis, roughness: .6, side: back ? T.DoubleSide : T.FrontSide});
    const [x, z] = L(it, a, b), geo = new T.PlaneGeometry(w, h); geo.rotateY(it.a + (back ? 0 : 0)); geo.translate(x, ground(x, z) + y + h / 2, z); TEX.push([m, geo]);};
  const FONT = '"Microsoft YaHei","PingFang SC",sans-serif';
  const smLogo = (g, w, h, l1, l2) => {g.fillStyle = '#1d4fa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${Math.round(w * .42)}px Arial Black, ${FONT}`; g.fillText('SM', w / 2, h * .2); g.font = `bold ${Math.round(w * .1)}px ${FONT}`; g.fillText(l1, w / 2, h * .42); g.font = `${Math.round(w * .055)}px Arial, ${FONT}`; g.fillText(l2, w / 2, h * .5);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `${Math.round(w * .06)}px ${FONT}`; ['沃尔玛 · 万达影城', '美食 · 服饰 · 亲子', '营业 10:00 – 22:00'].forEach((s, i) => g.fillText(s, w / 2, h * (.66 + i * .09)));};
  let nT = 0;
  for (const it of D.items) {const gy = ground(it.x, it.z), k = it.k;
    if (k === 'tree') {const s = .85 + ((it.x * 7.1 + it.z * 3.3) % 1 + 1) % 1 * .4; box(it, 0, .02, 0, 1.4, .06, 1.4, '#6d6a63');
      cyl(it.x, gy, it.z, .3 * s, .22 * s, 3.2 * s, '#7a5b3e', 8);
      for (const [dx, dy, dz, r, c] of [[0, 4.4, 0, 2.2, '#4f8a3c'], [.9, 3.9, .5, 1.6, '#5c9a46'], [-.8, 4.0, -.6, 1.7, '#46803a'], [.2, 5.4, -.2, 1.5, '#5a9444']]) ico(it.x + dx * s, gy + dy * s, it.z + dz * s, r * s, c);
      obs(it.x, it.z, .35, 6); nT++;}
    else if (k === 'lamp') {cyl(it.x, gy, it.z, .11, .08, 6, '#5d6166', 8); box(it, 0, 5.9, .5, .12, .12, 1.1, '#5d6166'); box(it, 0, 5.75, 1.0, .5, .16, .7, '#f4f2ea'); obs(it.x, it.z, .2, 6);}
    else if (k === 'planter') {box(it, 0, 0, 0, 1.7, .5, 4.2, '#d9d3c7'); box(it, 0, .5, 0, 1.45, .02, 3.95, '#5b4a37');
      for (let i = -3; i <= 3; i++) {const [x, z] = L(it, (i % 2) * .3, i * .55); ico(x, gy + .75, z, .42, i % 3 ? '#4f8c40' : '#3f7a35'); const [fx, fz] = L(it, -(i % 2) * .35, i * .55 + .25); ico(fx, gy + .95, fz, .16, ['#e8455a', '#f6c445', '#f08bb0', '#9b6fd6'][(i + 4) % 4], 0);}
      for (const b of [-1.4, 0, 1.4]) {const [x, z] = L(it, 0, b); obs(x, z, .9, .6);}}
    else if (k === 'bench') {box(it, 0, .42, 0, .5, .08, 1.9, '#a8754a'); box(it, -.24, .5, 0, .06, .45, 1.9, '#a8754a'); for (const b of [-.8, .8]) box(it, 0, 0, b, .45, .42, .08, '#6b6f74'); obs(it.x, it.z, .55, .9);}
    else if (k === 'totem') {box(it, 0, 0, 0, .8, .3, 3.0, '#8f8a82'); box(it, 0, .3, 0, .7, 7.4, 2.6, '#1d4fa8');
      for (const sd of [1, -1]) panel({...it, a: it.a + (sd > 0 ? Math.PI / 2 : -Math.PI / 2)}, 0, .36, .55, 2.4, 7.0, (g, w, h) => smLogo(g, w, h, it.t, it.s), false, .45);
      obs(it.x, it.z, 1.4, 7.7);}
    else if (k === 'flag') {cyl(it.x, gy, it.z, .08, .05, 11, '#dfe3e6', 8); cyl(it.x, gy, it.z, .35, .35, .3, '#9a958c', 10);
      panel({...it, a: it.a + Math.PI / 2}, 1.15, 0, 8.6, 2.2, 1.4, (g, w, h) => {g.fillStyle = '#1d4fa8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `bold ${h * .55}px Arial Black, ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SM', w / 2, h / 2);}, true, .2);
      obs(it.x, it.z, .2, 11);}
    else if (k === 'screen') {for (const a of [-2.6, 2.6]) {box(it, 0, 0, a, .45, 5.2, .45, '#5b5f64'); const [x, z] = L(it, 0, a); obs(x, z, .35, 9.5);}
      box(it, 0, 5.0, 0, .55, 4.9, 8.8, '#2a2d31');
      for (const sd of [1, -1]) panel({...it, a: it.a + (sd > 0 ? Math.PI / 2 : -Math.PI / 2)}, 0, .29, 5.2, 8.4, 4.5, (g, w, h) => {const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1d4fa8'); gr.addColorStop(1, '#c8102e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * .26}px ${FONT}`; g.fillText(it.t, w / 2, h * .36); g.font = `${h * .12}px ${FONT}`; g.fillText('冬季购物节 · 全场满 300 减 50', w / 2, h * .66); g.font = `${h * .08}px ${FONT}`; g.fillText('12.12 – 12.31', w / 2, h * .82);}, false, .9);}
    else if (k === 'dropoff') {const Y = '#f2c230';
      for (const s of [-1, 1]) {box(it, s * 1.75, .01, 0, .15, .02, 16, Y); box(it, 0, .01, s * 8, 3.5, .02, .15, Y);}
      for (let b = -7; b <= 7; b += 1.4) box(it, 0, .012, b, 3.3, .02, .14, Y, Math.PI / 5);
      box(it, -2.4, 0, -8.6, .1, 2.6, .1, '#6b6f74');
      panel({...it, a: it.a + Math.PI / 2}, 8.6, -2.4 + .06, 2.6, 1.6, .8, (g, w, h) => {g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * .3}px ${FONT}`; g.fillText('上下客区', w / 2, h * .34); g.font = `${h * .2}px ${FONT}`; g.fillText('出租车 · 网约车', w / 2, h * .72);}, true, .3);
      for (const b of [-6, -2, 2, 6]) {const [x, z] = L(it, -2.2, b); cyl(x, gy, z, .12, .12, .9, '#e8e8e4', 8); obs(x, z, .18, .9);}}
    else if (k === 'garage') {const W = 7.6, Lg = 11, H = 4.2;
      for (const s of [-1, 1]) box(it, s * (W / 2 - .2), 0, 0, .4, H, Lg, '#cfc9bd'); box(it, 0, H, 0, W, .4, Lg, '#9a958c'); box(it, 0, 0, Lg / 2 - .2, W, H, .4, '#cfc9bd');
      box(it, 0, .01, -1, W - .8, .02, Lg - 2.4, '#2c2e31'); box(it, 0, .03, -Lg / 2 + 1.1, W - .8, .02, .3, '#f2c230');
      panel({...it, a: it.a + Math.PI}, 0, Lg / 2 + .25, H + .45, 5.2, 1.1, (g, w, h) => {g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `bold ${h * .7}px Arial Black`; g.fillText('P', w * .05, h * .52); g.font = `bold ${h * .38}px ${FONT}`; g.fillText('地下停车场 入口', w * .22, h * .52);}, true, .4);
      const [cx, cz] = [it.x, it.z], ca = Math.cos(it.a), sa = Math.sin(it.a), y0 = gy;
      (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y > y0 + H + .3 || y < y0 - 2) return false; const dx = x - cx, dz = z - cz, a = dx * ca - dz * sa, b = dx * sa + dz * ca; return Math.abs(a) < W / 2 + .2 && Math.abs(b) < Lg / 2 + .2;});}
    else if (k === 'fountain') {cyl(it.x, gy, it.z, 4.3, 4.3, .55, '#d9d3c7', 28); cyl(it.x, gy + .5, it.z, 3.9, 3.9, .08, '#5aa7cf', 28); cyl(it.x, gy, it.z, .5, .4, 1.6, '#d9d3c7', 12);
      for (let i = 0; i < 6; i++) {const a = i * Math.PI / 3; ico(it.x + Math.cos(a) * 1.6, gy + 1.0, it.z + Math.sin(a) * 1.6, .32, '#e8f4fb', 0);} ico(it.x, gy + 2.4, it.z, .7, '#e8f4fb', 1); obs(it.x, it.z, 4.4, .6);}
    else if (k === 'stall') {for (const s of [-1.3, 1.3]) {const [x, z] = L(it, s, 0); add(new T.BoxGeometry(.12, .02, 5.0), x, ground(x, z) + .055, z, it.a, '#f4f4f0');}}
  }
  if (VC.length) {const g = mergeGeometries(VC); g.computeBoundingSphere(); const m = new T.Mesh(g, vcM); m.castShadow = true; m.receiveShadow = true; group.add(m);}
  for (const [m, geo] of TEX) group.add(new T.Mesh(geo, m));
  console.log(`SM 周边：铺装 ${D.pave.length} 格、摆件 ${D.items.length} 件（树 ${nT} 棵）`);
  return {group, inFoot};
}
