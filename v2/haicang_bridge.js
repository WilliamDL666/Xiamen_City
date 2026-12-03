// ---------- 海沧大桥悬索部分：桥塔、主缆、吊索、锚碇、夜里的灯带（生图建模 2026-12-03，总策划派活） ----------
// 用户截图（docs/img/邮轮玩法/2_、3_）：从邮轮上看，海沧大桥只有一条平平的桥面，没有桥塔、主缆。
// 依据：
//   · 跨径 230 + 648 + 230 米，三跨连续全漂浮钢箱梁悬索桥（Bridgemeister、维基百科；Structurae 写边跨 180，取 230）；
//   · Wikimedia Commons 实景照片（Haicang Bridge, Puente de Haicang 9172145021 等）：白色混凝土门式桥塔，两条竖直略收分的塔柱，
//     塔顶一道横梁、往下不远又一道，桥面下面还有一道；主缆银白，跨中垂到桥面；东塔在厦门岛岸边浅水里，西塔在猴屿东边的海里，
//     西锚碇在猴屿上（一块白色楔形），东锚碇在厦门岛岸上；
//   · 塔高约 140 米（总策划，广播稿「一百多米高」）。
// 桥面是地编的（landmarks.js 求出的高度），这里一点不动：只从 ctx._deckSegs 读两幅桥面的位置和高度，在它外侧加构件。
//   桥面以后改高度也没关系：主缆最低点、吊索长度、风嘴都按读到的桥面现算。
// 实例化：两座桥塔、两道下横梁、承台、吊索、夜里的灯珠都是 InstancedMesh；离桥轴线 1600 米以外换简模（塔只剩三根方柱、主缆 4 棱、吊索不画），
//   主缆、吊索另有一套 1 像素的线，远处也看得见、不闪。
// 网址带 ?nohaicang 关掉
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeHaicangBridge(ctx) {
  if (/nohaicang/.test(location.search)) return null;
  const {THREE, scene, ground} = ctx;
  // ---------- 读桥面：两幅（北幅 A、南幅 B），OSM 线的大致走向用来认是哪一幅 ----------
  const zExpA = x => x >= -2627 ? -5971 + (x + 1568) * 30 / 1059 : -6001;      // 北幅（OSM 海沧大桥 东→西）
  const zExpB = x => -5958 + (x + 1579) * 28 / 1240;                           // 南幅（西→东）
  const SEG = (ctx._deckSegs || []).filter(s => !s.fill && s.hw > 4 && Math.max(s.ax, s.bx) > -2760 && Math.min(s.ax, s.bx) < -1480 && s.az < -5930 && s.az > -6030);
  const deck = (x, zE) => {let best = null;
    for (const s of SEG) {if ((x - s.ax) * (x - s.bx) > 0 || s.ax === s.bx) continue; const t = (x - s.ax) / (s.bx - s.ax), z = s.az + (s.bz - s.az) * t;
      if (Math.abs(z - zE) > 6) continue; const y = s.ay + (s.by - s.ay) * t; if (!best || y > best.y) best = {z, y, hw: s.hw};}
    return best;};
  const AE = -1552, TE = -1782, TW = -2430, AW = -2660;                        // 东锚碇、东塔、西塔、西锚碇（x）
  const D = x => {const a = deck(x, zExpA(x)), b = deck(x, zExpB(x)); return a && b ? {a, b, c: (a.z + b.z) / 2} : null;};
  for (const x of [AE, TE, TW, AW]) if (!D(x)) {console.warn('海沧大桥：读不到桥面', x); return null;}
  // ---------- 布置 ----------
  const HALF = 18.5, YS = 137.5, TOP = 140;                                    // 主缆中心离桥轴 ±18.5 米；索鞍高 137.5，塔顶 140（海面 0）
  const ctr = x => [x, D(x).c];
  const [pAE, pTE, pTW, pAW] = [AE, TE, TW, AW].map(ctr);
  const ax = pTW[0] - pTE[0], az = pTW[1] - pTE[1], aL = Math.hypot(ax, az), ux = ax / aL, uz = az / aL, nx = -uz, nz = ux;   // 主跨方向（东→西）和横向
  const TH = Math.atan2(-uz, ux);                                              // rotation.y：本地 x 轴 → 主跨方向
  // 每根主缆（s = −1 北、+1 南）在四个控制点的平面位置；中间按 x 线性插
  const cp = s => [pAE, pTE, pTW, pAW].map(([x, z]) => [x + nx * HALF * s, z + nz * HALF * s]);
  const CP = {'-1': cp(-1), '1': cp(1)};
  const planeAt = (s, x) => {const P = CP[s]; for (let i = 0; i < 3; i++) {const [x0, z0] = P[i], [x1, z1] = P[i + 1]; if ((x - x0) * (x - x1) <= 0) return z0 + (z1 - z0) * (x - x0) / (x1 - x0);} return P[x > P[0][0] ? 0 : 3][1];};
  const deckSide = (s, x) => {const d = D(x); if (!d) return null; const k = s < 0 ? (d.a.z < d.b.z ? d.a : d.b) : (d.a.z < d.b.z ? d.b : d.a); return {y: k.y, edge: k.z + s * k.hw};};
  // 主缆高度：主跨抛物线（最低点在跨中，离桥面至少 3 米），边跨从锚碇到索鞍（垂度按同一水平力 = 主跨垂度 ×(230/648)²）
  const yEndE = Math.max(deckSide(-1, AE).y, deckSide(1, AE).y) + 2.5, yEndW = Math.max(deckSide(-1, AW).y, deckSide(1, AW).y) + 2.5;
  let yL = Math.max(deckSide(-1, (TE + TW) / 2).y, deckSide(1, (TE + TW) / 2).y) + 3;
  const mainY = (x, yl) => {const u = (x - TE) / (TW - TE); return yl + (YS - yl) * (2 * u - 1) ** 2;};
  for (let it = 0; it < 30; it++) {let lack = 0; for (let x = TE - 10; x > TW + 10; x -= 8) {const yd = Math.max(deckSide(-1, x)?.y ?? 0, deckSide(1, x)?.y ?? 0); lack = Math.max(lack, yd + 3 - mainY(x, yl()));} if (lack <= .01) break; yL += lack;}
  function yl() {return yL;}
  const fS = (YS - yL) * (230 / 648) ** 2;
  const sideY = (x, xa, ya) => {const u = (x - xa) / ((xa === AE ? TE : TW) - xa); return ya + (YS - ya) * u - 4 * fS * u * (1 - u);};
  const cableY = x => x >= TE ? sideY(x, AE, yEndE) : x <= TW ? sideY(x, AW, yEndW) : mainY(x, yL);
  // ---------- 材质 ----------
  const conc = new THREE.MeshStandardMaterial({color: '#e7e8e3', roughness: .85, emissive: '#fff0d8', emissiveIntensity: 0});
  const steel = new THREE.MeshStandardMaterial({color: '#d4d8da', roughness: .5, metalness: .35});
  const cabM = new THREE.MeshStandardMaterial({color: '#dfe3e6', roughness: .4, metalness: .45, emissive: '#cfe6ff', emissiveIntensity: 0});
  const hangM = new THREE.MeshStandardMaterial({color: '#cdd2d6', roughness: .45, metalness: .4});
  const root = new THREE.Group(); root.name = 'haicang_bridge'; root.userData.noFarCull = true; scene.add(root);
  const hi = new THREE.Group(), lo = new THREE.Group(); root.add(hi, lo); lo.visible = false;
  // 收分的方柱：底面 (du0, dw0) → 顶面 (du1, dw1)，y0 → y1，中心在本地 (cu, cw)
  const taper = (cu, cw, y0, y1, du0, dw0, du1, dw1) => {const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {const s = p.getY(i); p.setXYZ(i, cu + p.getX(i) * (du0 + (du1 - du0) * s), y0 + s * (y1 - y0), cw + p.getZ(i) * (dw0 + (dw1 - dw0) * s));}
    g.computeVertexNormals(); return g;};
  const bx = (cu, cw, y0, y1, du, dw) => taper(cu, cw, y0, y1, du, dw, du, dw);
  const inst = (geo, mat, mats, parent = hi) => {const m = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((M, i) => m.setMatrixAt(i, M)); m.castShadow = true; m.userData.noFarCull = true; parent.add(m); return m;};
  const M4 = (x, y, z, ry = TH, sy = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, sy, 1));
  // ---------- 桥塔（两座一样，实例化）：两根塔柱（底 7×5.6 → 顶 5×4.2）、塔顶横梁 + 下面一道、塔顶索鞍罩 ----------
  const towerG = [], towerLo = [];
  for (const s of [-1, 1]) {
    towerG.push(taper(0, s * HALF, -3, TOP, 7, 5.6, 5, 4.2));
    towerG.push(bx(0, s * HALF, TOP, TOP + 2.6, 6.2, 5));                        // 索鞍罩
    towerLo.push(taper(0, s * HALF, -3, TOP + 2.6, 7, 5.6, 5, 4.2));
  }
  towerG.push(bx(0, 0, 126, 135, 4.6, HALF * 2 - 2), bx(0, 0, 134.4, 135.4, 5.4, HALF * 2 + 3));   // 塔顶横梁（带一道压顶）
  towerG.push(bx(0, 0, 110, 115, 4, HALF * 2 - 2));                             // 第二道横梁
  towerLo.push(bx(0, 0, 126, 135, 4.6, HALF * 2 - 2));
  const TPOS = [pTE, pTW], tMat = TPOS.map(([x, z]) => M4(x, 0, z));
  inst(mergeGeometries(towerG), conc, tMat);
  inst(mergeGeometries(towerLo), conc, tMat, lo);
  // 下横梁（托桥面那道，每座塔高度不一样）、承台
  const beamMat = TPOS.map(([x]) => {const y = Math.min(deckSide(-1, x).y, deckSide(1, x).y) - 1.7; return M4(x, y, D(x).c);});
  inst(bx(0, 0, -6, 0, 6, HALF * 2 - 2), conc, beamMat);
  const capMat = TPOS.map(([x, z]) => {const g = Math.max(ground(x, z), 0); return M4(x, g - 3, z);});
  inst(bx(0, 0, 0, 5.5, 20, HALF * 2 + 14), conc, capMat, root);
  // ---------- 锚碇：每根主缆一块白色楔形（照片里猴屿上那块），桥面从两块中间过 ----------
  {const gs = [];
    for (const [xa, ya, xt] of [[AE, yEndE, TE], [AW, yEndW, TW]]) for (const s of [-1, 1]) {
      const z = planeAt(s, xa), g0 = Math.min(ground(xa, z), ya - 6) - 2, dir = Math.sign(xt - xa);   // dir：朝桥塔（+x 或 −x）
      const sh = new THREE.Shape([[0, g0], [0, ya + 1.2], [-9, ya + 1.2], [-36, g0 + 4], [-36, g0]].map(([u, y]) => new THREE.Vector2(u, y)));
      const g = new THREE.ExtrudeGeometry(sh, {depth: 11, bevelEnabled: false}).translate(0, 0, -5.5);
      if (dir > 0) g.rotateY(Math.PI); g.rotateY(TH).translate(xa, 0, z); gs.push(g);}
    const m = new THREE.Mesh(mergeGeometries(gs), conc); m.castShadow = true; root.add(m);}
  // ---------- 风嘴：桥面外侧到主缆平面的钢箱梁边（真桥钢箱梁宽 36.6 米，游戏里两幅桥面窄，补上这一条，吊索才有地方落） ----------
  {const pos = [];
    for (const s of [-1, 1]) {let prev = null;
      for (let x = AE; x >= AW - .1; x -= 6) {const d = deckSide(s, x); if (!d) {prev = null; continue;} const zp = planeAt(s, x) + s * .9, zi = d.edge - s * .3, yt = d.y - .12, yb = d.y - 1.7;
        const sec = [[x, yt, zi], [x, yt, zp], [x, yb + .5, zp], [x, yb, zi]];
        if (prev) for (let k = 0; k < 3; k++) {const a = prev[k], b = prev[k + 1], c = sec[k + 1], e = sec[k]; pos.push(...a, ...b, ...c, ...a, ...c, ...e, ...a, ...c, ...b, ...a, ...e, ...c);}
        prev = sec;}}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    root.add(new THREE.Mesh(g, steel));}
  // ---------- 主缆：三跨各一段管子（近处 8 棱、远处 4 棱），加一条 1 像素的线 ----------
  const cablePts = (s, x0, x1, n) => {const P = []; for (let i = 0; i <= n; i++) {const x = x0 + (x1 - x0) * i / n; P.push(new THREE.Vector3(x, cableY(x), planeAt(s, x)));} return P;};
  const SP = [[AE, TE, 24], [TE, TW, 64], [TW, AW, 24]];
  const tube = (rad, rs, k) => mergeGeometries([-1, 1].flatMap(s => SP.map(([x0, x1, n]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cablePts(s, x0, x1, Math.ceil(n * k))), Math.ceil(n * k * 2), rad, rs, false))));
  hi.add(new THREE.Mesh(tube(.55, 8, 1), cabM)); lo.add(new THREE.Mesh(tube(.8, 4, .5), cabM));
  const lineM = new THREE.LineBasicMaterial({color: '#e4e8ea', transparent: true, opacity: .8});
  {const lp = []; for (const s of [-1, 1]) for (const [x0, x1, n] of SP) {const P = cablePts(s, x0, x1, n); for (let i = 0; i + 1 < P.length; i++) lp.push(...P[i].toArray(), ...P[i + 1].toArray());}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); root.add(new THREE.LineSegments(g, lineM));}
  // ---------- 吊索：间距 12 米，竖直，从主缆到风嘴外沿（实例化圆杆 + 远处 1 像素的线） ----------
  const H = [];
  for (const s of [-1, 1]) {
    const put = x => {const d = deckSide(s, x); if (!d) return; const y0 = d.y - .3, y1 = cableY(x); if (y1 - y0 < 1.5) return; H.push([x, planeAt(s, x), y0, y1]);};
    for (let x = TE - 12; x > TW + 6; x -= 12) put(x);
    for (let x = TE + 12; x < AE - 6; x += 12) put(x);
    for (let x = TW - 12; x > AW + 6; x -= 12) put(x);}
  const hang = inst(new THREE.CylinderGeometry(.16, .16, 1, 5).translate(0, .5, 0), hangM, H.map(([x, z, y0, y1]) => M4(x, y0, z, 0, y1 - y0)));
  hang.castShadow = false;
  {const lp = []; for (const [x, z, y0, y1] of H) lp.push(x, y0, z, x, y1, z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    root.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: '#d8dde0', transparent: true, opacity: .45})));}
  // ---------- 夜里：主缆上一串灯珠（「像一条银链横在海峡上」）、主缆微亮、桥塔泛光、塔顶航空红灯 ----------
  const dots = []; for (const s of [-1, 1]) for (const [x0, x1, n] of SP) {const P = cablePts(s, x0, x1, n * 4), cv = new THREE.CatmullRomCurve3(P), L = cv.getLength(); for (let d = 0; d < L; d += 5) {const p = cv.getPointAt(d / L); dots.push(new THREE.Matrix4().makeTranslation(p.x, p.y + .5, p.z));}}
  const dotM = new THREE.MeshBasicMaterial({color: '#eef6ff'});
  const dotI = inst(new THREE.SphereGeometry(.7, 6, 4), dotM, dots, root); dotI.castShadow = false; dotI.visible = false;
  const redM = new THREE.MeshBasicMaterial({color: '#ff3324'});
  const red = inst(new THREE.SphereGeometry(.9, 8, 6), redM, TPOS.flatMap(([x, z]) => [-1, 1].map(s => new THREE.Matrix4().makeTranslation(x + nx * HALF * s, TOP + 3.4, z + nz * HALF * s))), root); red.castShadow = false; red.visible = false;
  let night = 0;
  (ctx.onTod = ctx.onTod || []).push(t => {night = t.night || 0; dotI.visible = night > .35; conc.emissiveIntensity = night * .16; cabM.emissiveIntensity = night * .55;});
  // ---------- 挡人：塔柱、锚碇（地面上走过去时） ----------
  for (const [x, z] of TPOS) for (const s of [-1, 1]) {const cx = x + nx * HALF * s, cz = z + nz * HALF * s, r = 4.2; ctx.colliders && ctx.colliders.push({p: [[cx - r, cz - r], [cx + r, cz - r], [cx + r, cz + r], [cx - r, cz + r]], bb: [cx - r, cz - r, cx + r, cz + r]});}
  // ---------- 远近切换：相机离桥轴线（锚碇到锚碇）1600 米以外换简模；吊索圆杆 900 米以外不画 ----------
  let ft = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {ft -= dt || 0; if (ft > 0) return; ft = .4; const P = ctx.camera && ctx.camera.position; if (!P) return;
    const dx = pAW[0] - pAE[0], dz = pAW[1] - pAE[1], t = Math.max(0, Math.min(1, ((P.x - pAE[0]) * dx + (P.z - pAE[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(pAE[0] + dx * t - P.x, pAE[1] + dz * t - P.z, Math.max(0, P.y - 140));
    hi.visible = d < 1600; lo.visible = !hi.visible; hang.visible = d < 900;
    red.visible = night > .35 && (performance.now() % 1600) < 800;});
  const out = {AE, TE, TW, AW, yL, fS, yEndE, yEndW, hangers: H.length, dots: dots.length, root, D, cableY};
  return ctx.haicangBridge = out;
}
