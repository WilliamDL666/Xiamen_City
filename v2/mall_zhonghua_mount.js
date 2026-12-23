// ---------- 中华城：外壳和室内接起来（地编 12-23）----------
// tripo_lm.js 摆好外壳（tripo:zhonghua，tools/v2/mall_zhonghua_shell.py）以后调 mountZhonghua(ctx, lod)。这里管四件事：
//   1. 调 mall_core.js 的 mountMall 搭室内（250 米内搭、400 米外拆）
//   2. 街上看得到真室内（用户 12-24）：正门整个敞开，正门左右几间沿街店（mall_zhonghua.js 的 STREET）是透明橱窗、店门朝街；远处换回外壳上的贴图；内院那套「看个样子」的（材质名 zy_*）室内画出来时藏掉
//   3. 另外四个外门：每个门四扇透明玻璃，中间两扇是自动门，人走近 4.5 米就往两边滑开；外侧两扇固定、挡人（都在 mall_shell.js）
//   4. 门口和内院的摆件（mall_zhonghua_front.js）；院子里的在室内栅格里标成挡人（室内显示时不认外壳的碰撞）
// 坐标：室内本地 (x, z)，和 v2/mall_zhonghua.js 一样；原点是占地中心 fp.c（外壳 lod 的位置是外框中心，差 0.1 米，所以不用它的 x、z）
const C0 = [-1195.6, -1310.3];
// 内院和门口的摆件（喷泉、树、灯、花盆、长椅）在 mall_zhonghua_front.js，挡人的清单 YARD_FURN 也从那里来

export async function mountZhonghua(ctx, lod) {
  const [{mountMall}, {DEF, STREET, STREET_SEG, STREET_Z}, {zhonghuaFront, YARD_FURN: FURN}, {makeShell}, {vkit, windowBay}] = await Promise.all([import('./mall_core.js?v=1012'), import('./mall_zhonghua.js?v=1012'), import('./mall_zhonghua_front.js?v=1012'), import('./mall_shell.js?v=1012'), import('./mall_kit2.js?v=1012')]);
  let front = null; try {front = zhonghuaFront(ctx, lod.position.y);} catch (e) {console.error('中华城门前', e);}
  const face = DEF.frame.face, Y0 = lod.position.y;
  // 圆形拼花贴着地（y 0.05），mall_core 会把外壳占地里的底面三角形删掉：先给它打上「删过了」的记号
  const yard = [];
  lod.traverse(o => {if (!o.isMesh) return; const nm = ([].concat(o.material)[0].name || '').replace(/\.\d+$/, '');
    if (nm === 'zh_yard') o.geometry.userData.m4Cut = true;
    if (/^zy_/.test(nm)) yard.push(o);});
  const M = await mountMall(ctx, 'zhonghua', {x: C0[0], z: C0[1], face, y: Y0, shell: lod}) || ctx.malls4?.zhonghua;
  if (!M) return null;

  // 自动门、门外少画、预热都在 mall_shell.js：每个门四扇，朝外 = 离占地中间远的那边（南区两个门离内院中心远的那边）
  const doors5 = DEF.doors.filter(d => d.to === 'out').map(({seg: [a, b], name}) => {const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, w = Math.hypot(b[0] - a[0], b[1] - a[1]), ref = mx > 40 ? [70, 7] : [-40, -8]; let nx = -(b[1] - a[1]) / w, nz = (b[0] - a[0]) / w; if ((mx - ref[0]) * nx + (mz - ref[1]) * nz < 0) {nx = -nx; nz = -nz;}
    return {nx, nz, wide: name === '正门', deep: mx > 40, P: Array.from({length: 5}, (_, i) => [a[0] + (b[0] - a[0]) * i / 4, a[1] + (b[1] - a[1]) * i / 4])};});
  const SP = DEF.shell.poly, inside = (x, z) => {let c = false; for (let i = 0, j = SP.length - 1; i < SP.length; j = i++) if ((SP[i][1] > z) !== (SP[j][1] > z) && x < (SP[j][0] - SP[i][0]) * (z - SP[i][1]) / (SP[j][1] - SP[i][1]) + SP[i][0]) c = !c; return c;};
  const wins = STREET.map(id => {const [a, b] = STREET_SEG[id]; return {lk: 'L1:' + id, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx: 0, nz: 1, w: b[0] - a[0]};});
  // 沿街店靠室内骑楼街那一面：1.4 米深的立体橱窗（和室内别的橱窗同一套陈列），上面店名、「店门在骑楼那边」；挡人不用另标（这一条不是走道）
  const back = B => {const T = ctx.THREE, V = vkit(T), r = (() => {let q = 11; return () => (q = q * 16807 % 2147483647) / 2147483647;})(), Z = 8, H = 4.2, cv = document.createElement('canvas'), own = B.own; cv.width = 1024; cv.height = 128 * wins.length; const g = cv.getContext('2d'), GL = [], SG = [], TI = [];
    wins.forEach((w, i) => {const o = M.L.levels[1].plots.find(q => q.lk === w.lk), x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, F = {mx: w.x, mz: Z, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0};
      for (let k = 0; k < 3; k++) windowBay(V, [[x0 + .3 + (w.w - .6) * k / 3, Z], [x0 + .3 + (w.w - .6) * (k + 1) / 3, Z]], [0, -1], 0, H, o?.cat || 'home', r);
      V.frame(F); const h = w.w / 2; V.box(0, H, .02, w.w, 1.4, .16, '#1f4d40'); V.box(0, H, -.08, w.w, .05, .05, '#d2ab5e'); V.box(0, 0, 0, w.w, .12, .12, '#1f4d40'); for (let k = 0; k <= 4; k++) V.box(-h + .3 + (w.w - .6) * k / 4, 0, 0, .04, H, .04, '#d2ab5e');
      for (const e of [-1, 1]) {V.box(e * (h - .02), 0, -.05, .5, 5.6, .4, '#fbe6bf'); V.box(e * (h - .02), .3, -.26, .04, H - .6, .02, '#d2ab5e'); V.box(e * (h - .02), 0, -.05, .54, .18, .44, '#5b4f45'); V.box(e * (h - .05), 0, .7, .1, 5.6, 1.4, '#fbe6bf');}
      const pg = new T.PlaneGeometry(w.w - .6, H - .15); pg.rotateY(Math.PI); pg.translate(w.x, H / 2 + .05, Z - .03); GL.push(pg);
      g.fillStyle = '#1f4d40'; g.fillRect(0, i * 128, 1024, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4dca4'; g.font = '700 62px "Microsoft YaHei", sans-serif'; g.fillText(o?.name || '', 512, i * 128 + 48); g.font = '26px "Microsoft YaHei", sans-serif'; g.fillStyle = '#d9c39a'; g.fillText('店门在骑楼一侧', 512, i * 128 + 102);
      const sg = new T.PlaneGeometry(6.4, .8), uv = sg.attributes.uv; for (let q = 0; q < 4; q++) uv.setY(q, 1 - (i + 1 - uv.getY(q)) / wins.length); sg.rotateY(Math.PI); sg.translate(w.x, H + .62, Z - .1); SG.push(sg);});
    // 正门门厅两侧墙：花砖墙裙、金线、奶油竖格；顶上一排墨绿挂灯（街对面望进来先看到这里）
    const X0 = -43.9, X1 = -36.1, Z0 = 8.2, Z1 = 16, TL = Z1 - Z0;
    for (const [x, n] of [[X0, 1], [X1, -1]]) {V.frame({mx: x, mz: (Z0 + Z1) / 2, tx: 0, tz: 1, nx: n, nz: 0, y0: 0}); V.box(0, 0, -.03, TL, .2, .07, '#1f4d40'); V.box(0, .98, -.03, TL, .07, .08, '#e2a84c'); V.box(0, 4.7, -.03, TL, .1, .08, '#e2a84c'); V.box(0, 4.8, -.02, TL, .75, .05, '#c8593a');
      for (let k = 0; k <= 4; k++) V.box(-TL / 2 + .15 + (TL - .3) * k / 4, 1.05, -.04, .22, 3.65, .09, '#fff4da'), V.box(-TL / 2 + .15 + (TL - .3) * k / 4, 1.05, -.09, .05, 3.65, .02, '#e2a84c');
      const g1 = new T.PlaneGeometry(TL, .78), q = g1.attributes.uv; for (let k = 0; k < 4; k++) q.setX(k, q.getX(k) * TL / 2.34); g1.rotateY(n * Math.PI / 2); g1.translate(x + n * .03, .59, (Z0 + Z1) / 2); TI.push(g1);}
    V.frame({mx: -40, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0});
    for (const z of [9.6, 12, 14.4]) for (const u of [-1.9, 1.9]) {V.cyl(u, 4.55, z, .02, 1.05, '#1f4d40', 6); V.cone(u, 4.1, z, .42, .5, '#1f4d40', 14); V.torus(u, 4.12, z, .41, .03, '#e2a84c', Math.PI / 2); V.ball(u, 4.02, z, .2, '#fff0bf', 1);}
    const tc = document.createElement('canvas'); tc.width = 384; tc.height = 128; {const c = tc.getContext('2d'); for (let i = 0; i < 3; i++) {const cx = i * 128 + 64; c.fillStyle = '#fff4da'; c.fillRect(i * 128, 0, 128, 128); c.strokeStyle = '#e2a84c'; c.lineWidth = 5; c.strokeRect(i * 128 + 3, 3, 122, 122);
      for (let k = 0; k < 8; k++) {const a = k * Math.PI / 4; c.fillStyle = [['#3f7fa6', '#2f6b58', '#e8873f'][i], '#c8593a'][k % 2]; c.beginPath(); c.ellipse(cx + Math.cos(a) * 32, 64 + Math.sin(a) * 32, 24, 11, a, 0, 7); c.fill();} c.fillStyle = '#ffc84f'; c.beginPath(); c.arc(cx, 64, 11, 0, 7); c.fill();}}
    const tt = new T.CanvasTexture(tc); tt.wrapS = T.RepeatWrapping; tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 4; own.tex.push(tt); const tm = new T.MeshBasicMaterial({map: tt}); tm.userData.toy = true; own.mat.push(tm);
    const vm = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}), gm = new T.MeshStandardMaterial({color: '#e6eeec', roughness: .04, metalness: .1, transparent: true, opacity: .14, depthWrite: false}), tx = new T.CanvasTexture(cv), sm = new T.MeshBasicMaterial({map: tx}); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
    for (const m of [vm, gm, sm]) m.userData.toy = true; own.mat.push(vm, gm, sm); own.tex.push(tx);
    for (const [q, m] of [[V.geometry(), vm], ...GL.map(q => [q, gm]), ...SG.map(q => [q, sm]), ...TI.map(q => [q, tm])]) {own.geo.push(q); const me = new T.Mesh(q, m); me.matrixAutoUpdate = false; me.name = '沿街店背面'; me.userData.lv = 1; me.userData.ring = false; B.lvMesh.push(me); B.root.add(me); me.updateMatrixWorld(true);}
    V.dispose?.();};
  const S = makeShell(ctx, {id: 'zhonghua', M, lod, C0, face, Y0, doors: doors5, wins, mock: yard, inside, top: DEF.top, bbox: DEF.bbox, built: back, first: (R, furn) => furn(R, FURN)});   // 喷泉、花坛、长椅、树池写进室内栅格
  return Object.assign(S, {front, yard});
}
