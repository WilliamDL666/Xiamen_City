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
  const [{mountMall}, {DEF, STREET, STREET_SEG, STREET_Z}, {zhonghuaFront, YARD_FURN: FURN}, {makeShell}, {vkit, windowBay}, {shopBack}] = await Promise.all([import('./mall_core.js?v=1012'), import('./mall_zhonghua.js?v=1012'), import('./mall_zhonghua_front.js?v=1012'), import('./mall_shell.js?v=1012'), import('./mall_kit2.js?v=1012'), import('./mall_back.js?v=1012')]);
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
  // 沿街店靠室内骑楼街那一面的立体橱窗、正门门厅两侧墙（mall_back.js）
  const back = B => shopBack(ctx, M, B, {wins, Z: 8, sub: '店门在骑楼一侧', lv: 1, vkit, windowBay, pal: {main: '#1f4d40', gold: '#e2a84c', cream: '#fbe6bf', foot: '#5b4f45'},
    hall: {x0: -43.9, x1: -36.1, z0: 8.2, z1: 16, top: 5.55, band: '#c8593a', lamps: [9.6, 12, 14.4], lampY: 4.1, petals: ['#3f7fa6', '#2f6b58', '#e8873f'], petal2: '#c8593a'}});
  const S = makeShell(ctx, {id: 'zhonghua', M, lod, C0, face, Y0, doors: doors5, wins, mock: yard, inside, top: DEF.top, bbox: DEF.bbox, built: back, first: (R, furn) => furn(R, FURN)});   // 喷泉、花坛、长椅、树池写进室内栅格
  return Object.assign(S, {front, yard});
}
