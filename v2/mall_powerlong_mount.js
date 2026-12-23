// ---------- 宝龙一城：外壳和室内接起来（地编 12-24）----------
// 由 mall_plaza.js 在新外壳摆好以后调（新外壳 = 有 bf_door 这种材质的 tripo:powerlong；旧外壳时什么都不做，免得露出半成品）
// 样板范围（总策划 12-24）：南大门整个敞开、S43 鲜芋仙橱窗透明能走进去、中庭从门外看得见；东西北三个门是透明玻璃自动门
// 坐标：室内本地 (x, z) 和 v2/mall_powerlong.js 一样（墙在 z ±41）。外壳导出时按外框居中，墙往北偏了 OFF 米，所以室内原点不是配置表里的 x、z，要跟着挪
const OFF = -3.1425, SIDE = .3;      // SIDE：侧门玻璃比室内门洞每边窄多少（外面两根柱子占的）

export const originOf = (x, z, face) => [x + OFF * Math.sin(face), z + OFF * Math.cos(face)];

export async function mountPowerlong(ctx, lod) {
  const [{mountMall}, {DEF, STREET, STREET_SEG}, {makeShell}, {shopBack}, {vkit, windowBay}, {dressHall, HALL_FURN}] = await Promise.all([import('./mall_core.js?v=1012'), import('./mall_powerlong.js?v=1012'), import('./mall_shell.js?v=1012'), import('./mall_back.js?v=1012'), import('./mall_kit2.js?v=1012'), import('./mall_powerlong_hall.js?v=1012')]);
  const face = DEF.frame.face, Y0 = lod.position.y, C0 = originOf(lod.position.x, lod.position.z, face);
  const M = await mountMall(ctx, 'powerlong', {x: C0[0], z: C0[1], face, y: Y0, shell: lod}) || ctx.malls4?.powerlong;
  if (!M) return null;
  const flank = [];      // 侧门两边被柱子挡住的一小截：标成挡人
  const doors = DEF.doors.filter(d => d.to === 'out').map(({seg: [a, b], name}) => {const wide = name === '南门', w = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / w, tz = (b[1] - a[1]) / w; let nx = -tz, nz = tx; if (a[0] * nx + a[1] * nz < 0) {nx = -nx; nz = -nz;}
    const s = wide ? 0 : SIDE, n = wide ? 6 : 4, at = u => [a[0] + tx * u, a[1] + tz * u];
    if (s) for (const [u0, u1] of [[0, s], [w - s, w]]) {const [p, q] = [at(u0), at(u1)]; flank.push(['poly', p, q, [q[0] + nx * .6, q[1] + nz * .6], [p[0] + nx * .6, p[1] + nz * .6]]);}
    return {nx, nz, wide, deep: wide, far: wide ? 45 : undefined, P: Array.from({length: n + 1}, (_, i) => at(s + (w - 2 * s) * i / n))};});      // 南门正对中庭，门里看得见二层回廊和中庭里的人
  const SP = DEF.shell.poly, inside = (x, z) => {let c = false; for (let i = 0, j = SP.length - 1; i < SP.length; j = i++) if ((SP[i][1] > z) !== (SP[j][1] > z) && x < (SP[j][0] - SP[i][0]) * (z - SP[i][1]) / (SP[j][1] - SP[i][1]) + SP[i][0]) c = !c; return c;};
  const wins = STREET.map(id => {const [a, b] = STREET_SEG[id]; return {lk: 'L1:' + id, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx: 0, nz: 1, w: b[0] - a[0]};});
  // 沿街店靠南走道那一面的立体橱窗（z 31.3～32.7）、南门厅两侧墙
  const back = B => {dressHall(ctx, M, B, vkit, DEF.ground); shopBack(ctx, M, B, {wins, Z: 31.3, H: 3.9, top: 5.1, sub: '店门在广场一侧', lv: DEF.ground, vkit, windowBay, pal: {main: '#1c4d66', gold: '#e2a84c', cream: '#fbf0d8', foot: '#4a5a62'},
    hall: {x0: -7.4, x1: 7.4, z0: 32.9, z1: 40.3, top: 5.1, band: '#2a7f98', lamps: [], lampY: 3.9, petals: ['#2a7f98', '#3aa7c0', '#e2a84c'], petal2: '#1c4d66'}});};      // 门厅顶上、花盆、引路纹在 mall_powerlong_hall.js
  return makeShell(ctx, {id: 'powerlong', M, lod, C0, face, Y0, doors, wins, inside, top: DEF.top, roof: false, bbox: DEF.bbox, frame: '#1f7f9e', built: back, first: (R, furn) => {furn(R, flank, .05); furn(R, HALL_FURN, .1);}});
}
