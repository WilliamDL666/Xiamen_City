// ---------- 高崎机场登机廊桥（地编 2026-12-05，用户：「上飞机那个走廊穿模了，应该像真实的走廊一样」）----------
// 每个机位一座封闭廊桥，照真实的「固定走廊 + 旋转平台 + 伸缩通道 + 桥头」：
//   固定走廊：登机口出门，贴着航站楼外墙往东走，前 2.6 米平、再 24 米缓坡升到 2.8 米（约 6.7°），末端接旋转平台
//   旋转平台：圆形，直径 4.6 米，下面一根立柱
//   伸缩通道：外节 5.5 米固定在平台上，内节伸缩（接缝一圈伸缩节），下面一组升降腿 + 轮架落地
//   桥头：3.2 × 3 米小舱，朝客机那面敞开、一圈深色软篷贴住机身左前门门框，地板 2.8 米 = 客舱地板，直接走进客舱过道
// 里面：深灰防滑地毯、两侧下半实墙上半玻璃（看得到停机坪）、顶棚一排顶灯。人只能在里面走（出了里面就挡，不会从窗口、桥头掉下去）
// 哪个机位停着客机（ctx.airliner 在 park、主起落架对着这个机位），那座廊桥的伸缩通道和桥头伸过去贴住机门；其余收回（桥头离机位 5 米）。
export function makeJetBridges(ctx, A) {
  const {THREE, scene} = ctx, PI = Math.PI, {y0, P, L, TB, STANDS, GATES, FUSE} = A, {rx, rz, nx, nz} = A.frame;
  const FL = 2.8, W = 2.6, H = 2.5;                                       // 地板高、通道里面宽、净高
  const yawOf = (dr, dn) => Math.atan2(rx * dr + nx * dn, rz * dr + nz * dn);
  const M = (c, o = {}) => {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .7, side: THREE.DoubleSide}, o)); m.userData.noToy = true; return m;};
  const MAT = {shell: M('#dfe2e6', {roughness: .5, metalness: .2}), wall: M('#c9ced4'), carpet: M('#3c3f45', {roughness: .95}), glass: M('#9fd0e8', {transparent: true, opacity: .32, roughness: .05, metalness: .3, depthWrite: false}),
    light: M('#ffffff', {emissive: '#fff6e2', emissiveIntensity: 1.1}), dark: M('#2b2d31', {roughness: .9}), joint: M('#5f6870', {roughness: .6, metalness: .3}), leg: M('#9aa1a6', {metalness: .3})};
  const bx = (g, w, h, d, x, y, z, m) => {const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); me.castShadow = m !== MAT.glass && m !== MAT.light; me.receiveShadow = true; g.add(me); return me;};
  // 一节通道：本地 +z 方向长 len，地板在 y = 0，宽 w（里面）
  function tube(len, w = W, opt = {}) {
    const g = new THREE.Group(), t = .12, hw = w / 2;
    bx(g, w + 2 * t, .25, len, 0, -.125, len / 2, MAT.shell); bx(g, w, .02, len, 0, .01, len / 2, MAT.carpet);                       // 底板 + 地毯
    for (const s of [-1, 1]) {bx(g, t, 1.0, len, s * (hw + t / 2), .5, len / 2, MAT.wall); bx(g, .04, 1.3, len, s * (hw + t / 2), 1.65, len / 2, MAT.glass);   // 下半实墙、上半玻璃
      bx(g, t + .02, .2, len, s * (hw + t / 2), H - .1, len / 2, MAT.shell); for (let z = 1.2; z < len - .5; z += 2.4) bx(g, t + .02, H, .12, s * (hw + t / 2), H / 2, z, MAT.shell);}   // 窗框竖条
    bx(g, w + 2 * t + .1, .22, len, 0, H + .11, len / 2, MAT.shell);                                                                   // 顶棚
    for (let z = 1; z < len - .4; z += 2) bx(g, .5, .04, 1.1, 0, H - .03, z, MAT.light);                                               // 一排顶灯
    // 伸缩节（外节末端一圈框，中间空着让人看得过去、走得过去）
    if (opt.joint) {const z = len - .2, fw = w + .6; for (const s of [-1, 1]) bx(g, .3, H + .65, .35, s * (hw + .15), H / 2 + .02, z, MAT.joint);
      bx(g, fw, .35, .35, 0, H + .175, z, MAT.joint); bx(g, fw, .3, .35, 0, -.15, z, MAT.joint);}
    return g;
  }
  const place = (g, r, n, h, dr, dn, pitch = 0) => {const [x, z] = P(r, n); g.position.set(x, y0 + h, z); g.rotation.set(-pitch, yawOf(dr, dn), 0, 'YXZ'); scene.add(g); return g;};
  const ramp = r => FL * Math.max(0, Math.min(1, r));

  const B = [];
  for (const g of GATES) {
    const st = STANDS[g.k], rd = g.r, nC = (TB.n0 - .2 + 298.9) / 2 + .15, n0 = 298.9, n1 = TB.n0 - .2;   // 固定走廊里面 n 从 298.9 到 301.8（贴着外墙）
    const rS = rd + 1, rE = rd + 25, rR = rd + 28.3, ROT = [rR, 300.2];
    // ---- 固定走廊：平 → 缓坡 → 平 ----
    {const pc = [[rd - 1.6, rS, 0, 0], [rS, rE, 0, FL], [rE, rR - 2.0, FL, FL]];
      for (const [a, b, h0, h1] of pc) {const len = Math.hypot(b - a, h1 - h0), tb = tube(len, n1 - n0); place(tb, a, nC, h0, 1, 0, Math.atan2(h1 - h0, b - a)); tb.position.y += 0;}
      // 起头封一面墙（登机口在北墙上开门，人从门里出来直接进走廊）
      {const g0 = new THREE.Group(); bx(g0, n1 - n0 + .24, H, .15, 0, H / 2, 0, MAT.wall); place(g0, rd - 1.6, nC, 0, 1, 0);}
      // 坡下的实心墙基（从地面到坡底板，免得从侧面看到悬空）
      {const g1 = new THREE.Group(), len = rE - rS; for (let k = 0; k < len; k += 2) {const h = ramp((k + 1) / len); if (h > .3) bx(g1, n1 - n0 + .1, h - .1, 2, 0, (h - .1) / 2, k + 1, MAT.wall);} place(g1, rS, nC, 0, 1, 0);}
      {const g2 = new THREE.Group(); bx(g2, .7, FL - .1, .7, 0, (FL - .1) / 2, 0, MAT.leg); place(g2, rE + 1.5, nC, 0, 1, 0);}}
    // ---- 旋转平台 ----
    const dE0 = [st.r + FUSE + .35 + 1.6 - rR, st.n - ROT[1]], DL = Math.hypot(...dE0), dh = [dE0[0] / DL, dE0[1] / DL];   // 平台 → 伸出时桥头中心
    {const g3 = new THREE.Group(), R = 2.3, inA = PI, outA = Math.atan2(dh[1], dh[0]);   // 角度在机场坐标里量（从 +r 往 +n）：进口朝 −r（固定走廊），出口朝伸缩通道
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .25, 32), MAT.shell); disk.position.y = -.125; g3.add(disk); const cp = new THREE.Mesh(new THREE.CylinderGeometry(R - .1, R - .1, .02, 32), MAT.carpet); cp.position.y = .01; g3.add(cp);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(R + .1, R + .1, .22, 32), MAT.shell); roof.position.y = H + .11; g3.add(roof);
      const lt = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .04, 16), MAT.light); lt.position.y = H - .03; g3.add(lt);
      for (let k = 0; k < 16; k++) {const a = k / 16 * PI * 2 + PI / 16, d1 = Math.abs(Math.atan2(Math.sin(a - inA), Math.cos(a - inA))), d2 = Math.abs(Math.atan2(Math.sin(a - outA), Math.cos(a - outA))); if (d1 < .62 || d2 < .62) continue;
        const pw = new THREE.Group(); bx(pw, .92, 1.0, .12, 0, .5, 0, MAT.wall); bx(pw, .92, 1.3, .04, 0, 1.65, 0, MAT.glass); bx(pw, .92, .2, .14, 0, H - .1, 0, MAT.shell); const ox = rx * Math.cos(a) + nx * Math.sin(a), oz = rz * Math.cos(a) + nz * Math.sin(a); pw.position.set(ox * R, 0, oz * R); pw.rotation.y = Math.atan2(ox, oz); g3.add(pw);}
      {const [x, z] = P(...ROT); g3.position.set(x, y0 + FL, z); scene.add(g3);}   // 平台不转，墙板直接按世界方向摆
      const col = new THREE.Group(); bx(col, .9, FL - .1, .9, 0, (FL - .1) / 2, 0, MAT.leg); place(col, ROT[0], ROT[1], 0, 1, 0);}
    // ---- 伸缩通道（外节固定、内节伸缩）+ 桥头 ----
    const OUT = 5.5, start = [ROT[0] + dh[0] * 2.0, ROT[1] + dh[1] * 2.0];
    const outer = tube(OUT, W + .2, {joint: true}); place(outer, start[0], start[1], FL, dh[0], dh[1]);
    const inner = tube(1, W); place(inner, start[0] + dh[0] * (OUT - .4), start[1] + dh[1] * (OUT - .4), FL, dh[0], dh[1]);
    const cab = new THREE.Group();   // 桥头：本地 +z 朝客机（−r），x 沿 n
    {const cw = 3.0, cl = 3.2; bx(cab, cw + .24, .25, cl, 0, -.125, 0, MAT.shell); bx(cab, cw, .02, cl, 0, .01, 0, MAT.carpet);
      for (const s of [-1, 1]) {bx(cab, .12, 1.0, cl, s * (cw / 2 + .06), .5, 0, MAT.wall); bx(cab, .04, 1.3, cl, s * (cw / 2 + .06), 1.65, 0, MAT.glass); bx(cab, .14, .2, cl, s * (cw / 2 + .06), H - .1, 0, MAT.shell);}
      bx(cab, cw + .34, .22, cl, 0, H + .11, 0, MAT.shell); bx(cab, .5, .04, 1.1, 0, H - .03, 0, MAT.light);
      // 软篷：桥头朝客机那面收成一个门大小的罩子（内宽 1.7、高 2.0），四边按机身外形一片片伸到机身上，看不到缝、也不插进客舱
      // FP[±1]：客机停好时，左前门两侧（沿机身 ±1 米）机身外表面离机位中线的距离，按离地板高 −0.4…2.4 每 0.4 米量的
      const FP = {1: [1.53, 1.70, 1.77, 1.74, 1.64, 1.42, 1.01, .5], [-1]: [1.70, 1.87, 1.95, 1.95, 1.87, 1.70, 1.41, .90]};
      const sAt = (sd, h) => {const u = Math.max(0, Math.min(6.999, (h + .4) / .4)), k = Math.floor(u); return FP[sd][k] + (FP[sd][k + 1] - FP[sd][k]) * (u - k);};
      const zOf = sv => FUSE + .35 + 1.6 - sv + .03, hw = .85, hh = 2.0, z0 = cl / 2 - .1;   // 机身表面在桥头本地 z（桥头中心离机位中线 FUSE+.35+1.6）
      const pz = (g, w, h, za, zb, x, y, m) => {if (zb > za + .01) bx(g, w, h, zb - za, x, y, (za + zb) / 2, m);};
      for (const sd of [-1, 1]) {
        bx(cab, cw / 2 - hw, H + .1, .12, sd * (hw + cw / 2) / 2 + sd * .0, (H + .1) / 2, z0, MAT.dark);                 // 桥头口两边封板
        for (let h = 0; h < hh; h += .2) pz(cab, .12, .2, z0, zOf(sAt(sd, h + .1)), sd * (hw + .06), h + .1, MAT.dark);   // 罩子侧板（按高度一片片）
      }
      bx(cab, cw, H + .1 - hh, .12, 0, (hh + H + .1) / 2, z0, MAT.dark);                                                    // 罩口上方封板
      for (const xa of [-.97, -.485, 0, .485]) {const sv = Math.max(sAt(-1, hh) + (sAt(1, hh) - sAt(-1, hh)) * (xa + 1) / 2, sAt(-1, hh) + (sAt(1, hh) - sAt(-1, hh)) * (xa + .485 + 1) / 2);
        pz(cab, .485, .15, z0, zOf(sv), xa + .2425, hh + .075, MAT.dark);}                                                  // 罩顶（分四条，各自伸到机身）
      pz(cab, hw * 2 + .24, .25, z0, zOf(1.6), 0, -.125, MAT.shell); pz(cab, hw * 2, .02, z0, zOf(1.6), 0, .01, MAT.carpet);   // 罩子地板接到门槛
      for (const zr of [z0 + .25, z0 + .5]) {bx(cab, .16, hh, .06, -(hw + .1), hh / 2, zr, MAT.joint); bx(cab, .16, hh, .06, hw + .1, hh / 2, zr, MAT.joint); bx(cab, hw * 2 + .3, .1, .06, 0, hh + .2, zr, MAT.joint);}   // 软篷褶子
      // 门口一道黄色警示线
      bx(cab, cw, .025, .12, 0, .02, cl / 2 - .1, M('#f0c419'));}
    place(cab, 0, 0, FL, -1, 0);
    const legs = new THREE.Group(); bx(legs, .35, FL - .6, .35, -.9, (FL - .6) / 2 + .3, 0, MAT.leg); bx(legs, .35, FL - .6, .35, .9, (FL - .6) / 2 + .3, 0, MAT.leg); bx(legs, 2.6, .25, .5, 0, FL - .25, 0, MAT.leg);
    bx(legs, 2.4, .5, 1.0, 0, .45, 0, MAT.joint); for (const s of [-1, 1]) {const wh = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, .3, 16), MAT.dark); wh.rotation.z = PI / 2; wh.position.set(s * 1.1, .4, 0); legs.add(wh);}
    place(legs, 0, 0, 0, dh[0], dh[1]);
    B.push({k: g.k, st, rd, n0, n1, rS, rE, rR, ROT, dh, DL, start, OUT, inner, cab, legs, e: 0, eT: 0, cabC: [0, 0]});
  }
  // 伸出程度 e（0 收回、1 贴住机门）→ 内节长度、桥头、升降腿的位置
  const RET = 5.0;
  function pose(b) {
    const d = b.DL - RET * (1 - b.e), cc = [b.ROT[0] + b.dh[0] * d, b.ROT[1] + b.dh[1] * d]; b.cabC = cc;
    const iS = [b.start[0] + b.dh[0] * (b.OUT - .4), b.start[1] + b.dh[1] * (b.OUT - .4)], iLen = Math.max(.6, d - 2.0 - (b.OUT - .4) - 1.0);
    b.inner.scale.z = iLen; const [x, z] = P(...iS); b.inner.position.set(x, y0 + FL, z);
    {const [cx, cz] = P(...cc); b.cab.position.set(cx, y0 + FL, cz);}
    {const lp = [cc[0] - b.dh[0] * 2.4, cc[1] - b.dh[1] * 2.4], [lx, lz] = P(...lp); b.legs.position.set(lx, y0, lz);}
  }
  // 哪个机位停着客机
  const parkedStand = () => {const al = ctx.airliner; if (!al || !al.pos || !al.root || !al.root.visible) return -1; const s = al.seg && al.seg(); if (s !== 'park' || Math.abs(al.pos.v || 0) > .05 || al.pos.y - y0 > .1) return -1;
    const [r, n] = L(al.pos.x, al.pos.z); for (const b of B) if (Math.abs(r - b.st.r) < 1.5 && Math.abs(n - (b.st.n - 16.5)) < 1.5) return b.k; return -1;};
  {const k0 = parkedStand(); for (const b of B) {b.e = b.eT = b.k === k0 ? 1 : 0; pose(b);}}
  let chk = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = Math.min(dt || 0, .1); chk -= dt; if (chk <= 0) {chk = .5; const k = parkedStand(); for (const b of B) b.eT = b.k === k ? 1 : 0;}
    for (const b of B) if (b.e !== b.eT) {b.e += Math.sign(b.eT - b.e) * Math.min(Math.abs(b.eT - b.e), dt * .16); pose(b);}});

  // ---- 能走的面、挡人 ----
  const segD = (r, n, a, c) => {const dr = c[0] - a[0], dn = c[1] - a[1], t = Math.max(0, Math.min(1, ((r - a[0]) * dr + (n - a[1]) * dn) / (dr * dr + dn * dn || 1))); return Math.hypot(a[0] + dr * t - r, a[1] + dn * t - n);};
  const inside = (b, r, n) => {   // 在这座廊桥里面能站的地方 → 地板高（相对 y0），不在 → null
    if (r > b.rd - 1.5 && r < b.rR && n > b.n0 + .05 && n < b.n1 - .05) return r < b.rS ? 0 : r > b.rE ? FL : ramp((r - b.rS) / (b.rE - b.rS));
    if (Math.abs(r - b.rd) < 1.9 && n >= b.n1 - .1 && n < TB.n0 + .4) return 0;                                         // 登机口门洞
    if (Math.hypot(r - b.ROT[0], n - b.ROT[1]) < 2.05) return FL;
    if (segD(r, n, b.ROT, b.cabC) < W / 2 - .05) return FL;
    if (Math.abs(r - b.cabC[0]) < 1.58 && Math.abs(n - b.cabC[1]) < (r < b.cabC[0] - 1.45 ? .72 : 1.42)) return FL;   // 桥头；最前面是软篷罩子，只有门宽
    return null;};
  const inPlane = (b, r, n) => Math.abs(r - b.st.r) < FUSE + .5 && n > b.st.n - 40 && n < b.st.n + 5;                  // 客机机身（交给 airliner.js）
  const near = (b, r, n) => r > b.rd - 4 && r < b.rR + 4 && n > b.st.n - 6 && n < TB.n0 + 1;
  ctx.surfaces.push((x, z) => {const [r, n] = L(x, z); if (!(r === r)) return null; for (const b of B) {if (!near(b, r, n)) continue; const h = inside(b, r, n); if (h != null) return y0 + h;} return null;});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y == null) return false; const [r, n] = L(x, z); if (!(r === r)) return false;
    for (const b of B) {if (!near(b, r, n) || inPlane(b, r, n)) continue; const h = inside(b, r, n); if (h != null) continue;
      if (y > y0 + .9 && y < y0 + FL + 3) return true;                                                                    // 在廊桥上：出了里面就挡（窗、桥头、平台边）
      if (r > b.rd - 1.8 && r < b.rE && n > b.n0 - .3 && n < b.n1 + .1 && Math.abs(r - b.rd) > 1.9) return true;}        // 地上：固定走廊的墙基挡着
    return false;});
  console.log(`廊桥 ${B.length} 座（固定走廊 + 旋转平台 + 伸缩通道 + 桥头），停着客机的机位伸出去`);
  return {bridges: B, inside, parkedStand};
}
