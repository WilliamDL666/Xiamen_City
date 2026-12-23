// ---------- 宝龙一城 · 南门厅（地编 12-24，总策划：照 SM 门厅的分量）----------
// 顶上湖蓝、暖白的横向灯带，两排大吊灯，靠墙两对大花盆，地面一条湖蓝金边的引路纹（门口 → z 32，再往里是生图建模的中庭）
// 本地坐标和 v2/mall_powerlong.js 一样；侧墙花砖在 mall_back.js
const MAIN = '#1c4d66', LAKE = '#2a9ab8', DEEP = '#1f7f9e', GOLD = '#e2a84c', CREAM = '#fbf0d8', WARM = '#fff0c4', TOP = 5.12;
const POTS = [[-6.3, 34.4], [6.3, 34.4], [-6.3, 38.7], [6.3, 38.7]], PATH = {w: 2.4, z0: 32, z1: 40.2};
export const HALL_FURN = POTS.map(([x, z]) => ['round', x, z, .5]);      // 花盆挡人

export function dressHall(ctx, M, B, vkit, lv) {
  const T = ctx.THREE, V = vkit(T), own = B.own; V.lod = 16; V.frame({mx: 0, mz: 0, tx: 1, tz: 0, nx: 0, nz: -1, y0: 0});      // u = x，v = z
  // 灯带：暖白一道亮条，两边湖蓝托边；最外一圈湖蓝线脚收住四边
  for (const z of [33.3, 34.95, 36.6, 38.25, 39.9]) {V.box(0, TOP - .1, z, 13.6, .1, .62, DEEP); V.glowH(-6.7, 6.7, z - .15, z + .15, TOP - .115, WARM); for (const e of [-1, 1]) V.box(0, TOP - .14, z + e * .33, 13.6, .14, .05, GOLD);}
  for (const e of [-1, 1]) {V.box(e * 7.05, TOP - .22, 36.6, .5, .22, 7.4, MAIN); V.glowH(e * 6.78 - .04, e * 6.78 + .04, 33, 40.2, TOP - .2, WARM);}
  // 吊灯：上小下大两层灯罩，金圈，奶油灯球，底下一颗金坠
  for (const z of [34.1, 36.6, 39.1]) for (const u of [-3.5, 3.5]) {const y = z === 36.6 ? 3.35 : 3.6; V.cyl(u, y + 1.0, z, .025, TOP - y - 1.0, GOLD, 6);
    V.cone(u, y + .62, z, .36, .42, LAKE, 16); V.torus(u, y + .63, z, .35, .03, GOLD, Math.PI / 2); V.cyl(u, y, z, .72, .5, DEEP, 16, .24); V.torus(u, y + .01, z, .71, .045, GOLD, Math.PI / 2); V.glowH(u - .42, u + .42, z - .42, z + .42, y + .03, CREAM);
    V.cyl(u, y - .2, z, .19, .22, WARM, 14, .29, false); V.ball(u, y - .27, z, .08, GOLD);}
  // 花盆：奶油盆身、湖蓝腰线，宽叶一圈，郁金香七朵
  const FL = ['#ff7f6b', '#ffc84f', '#ff9fb0'];
  POTS.forEach(([x, z], i) => {V.cyl(x, 0, z, .36, .78, CREAM, 12, .52); V.torus(x, .77, z, .52, .05, GOLD, Math.PI / 2); V.cyl(x, .3, z, .435, .16, LAKE, 12, .47); V.cyl(x, .72, z, .47, .05, '#6b4a33', 12);
    for (let k = 0; k < 9; k++) {const a = k * 2.4 + i, r = .2 + .1 * (k % 3), t = .3 + .12 * (k % 2); V.cylR(x + Math.cos(a) * r, 1.12, z + Math.sin(a) * r, .1, .85, ['#3f9a5a', '#58b368', '#2f7f56'][k % 3], Math.sin(a) * t, -Math.cos(a) * t, 0, 5);}
    for (let k = 0; k < 7; k++) {const a = k * Math.PI * 2 / 6 + i * .5, r = k === 6 ? 0 : .33, h = k === 6 ? 1.72 : 1.45 + .1 * (k % 2), X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, c = FL[(k + i) % 3]; V.cyl(X, .8, Z, .022, h - .8, '#3f9a5a', 5); V.cyl(X, h, Z, .08, .2, c, 8, .13); V.cone(X, h + .18, Z, .12, .13, c, 8);}});
  // 引路纹：2 米一段接着铺
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 213; const g = cv.getContext('2d'), W = 256, H = 213; g.fillStyle = LAKE; g.fillRect(0, 0, W, H);
  const wave = (cx, amp, w, c) => {g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let y = -4; y <= H + 4; y += 4) g.lineTo(cx + amp * Math.sin(y / H * Math.PI * 2), y); g.stroke();};
  wave(128, 16, 16, CREAM); for (const e of [-1, 1]) wave(128 + e * 46, 16, 6, '#7fd0df'); for (const x of [0, W - 26]) {g.fillStyle = MAIN; g.fillRect(x, 0, 26, H);} g.fillStyle = GOLD; for (const x of [22, W - 30]) g.fillRect(x, 0, 8, H); for (const x of [0, W - 5]) g.fillRect(x, 0, 5, H);
  const tx = new T.CanvasTexture(cv); tx.wrapT = T.RepeatWrapping; tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const L = PATH.z1 - PATH.z0, pg = new T.PlaneGeometry(PATH.w, L), uv = pg.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) * L / 2);
  pg.rotateX(-Math.PI / 2); pg.translate(0, .012, (PATH.z0 + PATH.z1) / 2);
  const pm = new T.MeshBasicMaterial({map: tx, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3}), vm = new T.MeshBasicMaterial({vertexColors: true}); for (const m of [pm, vm]) m.userData.toy = true; own.tex.push(tx); own.mat.push(pm, vm);
  for (const [q, m] of [[V.geometry(), vm], [pg, pm]]) {own.geo.push(q); const me = new T.Mesh(q, m); me.matrixAutoUpdate = false; me.name = '宝龙南门厅'; me.userData.lv = lv; me.userData.ring = false; B.lvMesh.push(me); B.root.add(me); me.updateMatrixWorld(true);}
  V.dispose();
}
