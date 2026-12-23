// ---------- 商场沿街店的背面和大门门厅（地编 12-24，从中华城样板里抽出来，中华城、宝龙共用）----------
// shopBack(ctx, M, B, o)：室内刚搭好时调（mall_shell.js 的 built）
//   o.wins 沿街店 [{lk, x, w}]（店门朝 +z 街面）；o.Z 背面玻璃在哪（朝 −z 的走廊）；o.H 玻璃高；o.top 两边墙垛多高（别顶穿二层楼板）；o.sub 店名下面的小字；o.lv 首层编号；o.pal 颜色 {main 主色, gold, cream, foot 柱脚}
//     每间：1.4 米深的立体橱窗（和室内别的橱窗同一套陈列），上面店名。挡人不用另标（这一条不是走道）
//   o.hall 大门门厅 {x0, x1, z0, z1, top 墙顶, band 顶上一条的颜色, lamps: [z…], lampY, petals: [三块花砖的主色], petal2}：两侧墙做花砖墙裙、金线、奶油竖格，顶上两排挂灯（街对面望进来先看到这里）
export function shopBack(ctx, M, B, {wins: all, Z, H = 4.2, top: HT = 5.6, sub, lv, pal, hall, vkit, windowBay}) {
  const wins = all.filter(w => !(M.L.levels[lv].plots.find(q => q.lk === w.lk)?.doors || []).some(q => Math.abs(q.z - Z) < .6));      // 两头开门的店（室内那条线上有门）不做背面橱窗
  const T = ctx.THREE, V = vkit(T), {main, gold, cream, foot} = pal, line = pal.line || '#d2ab5e', r = (() => {let q = 11; return () => (q = q * 16807 % 2147483647) / 2147483647;})(), cv = document.createElement('canvas'), own = B.own; cv.width = 1024; cv.height = 128 * (wins.length || 1); const g = cv.getContext('2d'), GL = [], SG = [], TI = [];
  wins.forEach((w, i) => {const o = M.L.levels[lv].plots.find(q => q.lk === w.lk), x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, F = {mx: w.x, mz: Z, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0};
    for (let k = 0; k < 3; k++) windowBay(V, [[x0 + .3 + (w.w - .6) * k / 3, Z], [x0 + .3 + (w.w - .6) * (k + 1) / 3, Z]], [0, -1], 0, H, o?.cat || 'home', r);
    V.frame(F); const h = w.w / 2; V.box(0, H, .02, w.w, 1.4, .16, main); V.box(0, H, -.08, w.w, .05, .05, line); V.box(0, 0, 0, w.w, .12, .12, main); for (let k = 0; k <= 4; k++) V.box(-h + .3 + (w.w - .6) * k / 4, 0, 0, .04, H, .04, line);
    for (const e of [-1, 1]) {V.box(e * (h - .02), 0, -.05, .5, HT, .4, cream); V.box(e * (h - .02), .3, -.26, .04, H - .6, .02, line); V.box(e * (h - .02), 0, -.05, .54, .18, .44, foot); V.box(e * (h - .05), 0, .7, .1, HT, 1.4, cream);}
    const pg = new T.PlaneGeometry(w.w - .6, H - .15); pg.rotateY(Math.PI); pg.translate(w.x, H / 2 + .05, Z - .03); GL.push(pg);
    g.fillStyle = main; g.fillRect(0, i * 128, 1024, 128); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4dca4'; g.font = '700 62px "Microsoft YaHei", sans-serif'; g.fillText(o?.name || '', 512, i * 128 + 48); g.font = '26px "Microsoft YaHei", sans-serif'; g.fillStyle = '#d9c39a'; g.fillText(sub, 512, i * 128 + 102);
    const sg = new T.PlaneGeometry(6.4, .8), uv = sg.attributes.uv; for (let q = 0; q < 4; q++) uv.setY(q, 1 - (i + 1 - uv.getY(q)) / wins.length); sg.rotateY(Math.PI); sg.translate(w.x, H + .62, Z - .1); SG.push(sg);});
  const {x0: X0, x1: X1, z0: Z0, z1: Z1, top, band, lamps, lampY, petals, petal2} = hall, TL = Z1 - Z0;
  for (const [x, n] of [[X0, 1], [X1, -1]]) {V.frame({mx: x, mz: (Z0 + Z1) / 2, tx: 0, tz: 1, nx: n, nz: 0, y0: 0}); V.box(0, 0, -.03, TL, .2, .07, main); V.box(0, .98, -.03, TL, .07, .08, gold); V.box(0, top - .85, -.03, TL, .1, .08, gold); V.box(0, top - .75, -.02, TL, .75, .05, band);
    for (let k = 0; k <= 4; k++) V.box(-TL / 2 + .15 + (TL - .3) * k / 4, 1.05, -.04, .22, top - 1.9, .09, '#fff4da'), V.box(-TL / 2 + .15 + (TL - .3) * k / 4, 1.05, -.09, .05, top - 1.9, .02, gold);
    const g1 = new T.PlaneGeometry(TL, .78), q = g1.attributes.uv; for (let k = 0; k < 4; k++) q.setX(k, q.getX(k) * TL / 2.34); g1.rotateY(n * Math.PI / 2); g1.translate(x + n * .03, .59, (Z0 + Z1) / 2); TI.push(g1);}
  V.frame({mx: (X0 + X1) / 2, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0}); const lu = hall.lampU || 1.9;
  for (const z of lamps) for (const u of [-lu, lu]) {V.cyl(u, lampY + .45, z, .02, top - lampY - .4, main, 6); V.cone(u, lampY, z, .42, .5, main, 14); V.torus(u, lampY + .02, z, .41, .03, gold, Math.PI / 2); V.ball(u, lampY - .08, z, .2, '#fff0bf', 1);}
  const tc = document.createElement('canvas'); tc.width = 384; tc.height = 128; {const c = tc.getContext('2d'); for (let i = 0; i < 3; i++) {const cx = i * 128 + 64; c.fillStyle = '#fff4da'; c.fillRect(i * 128, 0, 128, 128); c.strokeStyle = gold; c.lineWidth = 5; c.strokeRect(i * 128 + 3, 3, 122, 122);
    for (let k = 0; k < 8; k++) {const a = k * Math.PI / 4; c.fillStyle = [petals[i], petal2][k % 2]; c.beginPath(); c.ellipse(cx + Math.cos(a) * 32, 64 + Math.sin(a) * 32, 24, 11, a, 0, 7); c.fill();} c.fillStyle = '#ffc84f'; c.beginPath(); c.arc(cx, 64, 11, 0, 7); c.fill();}}
  const tt = new T.CanvasTexture(tc); tt.wrapS = T.RepeatWrapping; tt.colorSpace = T.SRGBColorSpace; tt.anisotropy = 4; own.tex.push(tt); const tm = new T.MeshBasicMaterial({map: tt}); tm.userData.toy = true; own.mat.push(tm);
  const vm = new T.MeshBasicMaterial({vertexColors: true, side: T.DoubleSide}), gm = new T.MeshStandardMaterial({color: '#e6eeec', roughness: .04, metalness: .1, transparent: true, opacity: .14, depthWrite: false}), tx = new T.CanvasTexture(cv), sm = new T.MeshBasicMaterial({map: tx}); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
  for (const m of [vm, gm, sm]) m.userData.toy = true; own.mat.push(vm, gm, sm); own.tex.push(tx);
  for (const [q, m] of [[V.geometry(), vm], ...GL.map(q => [q, gm]), ...SG.map(q => [q, sm]), ...TI.map(q => [q, tm])]) {own.geo.push(q); const me = new T.Mesh(q, m); me.matrixAutoUpdate = false; me.name = '沿街店背面'; me.userData.lv = lv; me.userData.ring = false; B.lvMesh.push(me); B.root.add(me); me.updateMatrixWorld(true);}
  V.dispose?.();
}
