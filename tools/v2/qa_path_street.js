// 样板段：街道（思明南路，约 (-1065, -785) 到 (-1090, -870)，用户第二张截图的位置，朝南看）。由 qa_path.html 载入
// 断面从车道往外：沥青 → 路缘石 → 设施带（绿带、树、灯、街具）→ 人行道加盲道 → 矮路缘、绿篱、草 → 原来的步道
export const C = [-1072, -825];
export default async function street(B) {
  const {THREE, ctx, ground, PK, RF, real, city, before, after, text, cut, abs, mod, look} = B;
  // ---- 改前：street.js 原代码的人行道、路缘石、街具 ----
  let s = await text('street.js');
  const imp = s.split('\n').filter(l => /^import/.test(l) && /street_finish|BufferGeometryUtils|freepix/.test(l)).join('\n');
  s = cut(s, '  // ---------- 材质 ----------', '  // ---------- 车 ----------').replace('streetRhythm(ctx,ST,ground)', '{register() {}}');
  const {make} = await mod(abs(imp) + `\nexport function make(ctx) {const newWalk = false, {THREE, scene, W, ground, cv, ctex, img, rnd, rr, pick, U, GL} = ctx, CH = W.chunk, ST = {}, tmpO = new THREE.Object3D(), hsh = (x, z) => {const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s);};\n${s}\nreturn {sideMesh, curbMesh, furniture};}`);
  const old = make(ctx), {P} = RF.LS[0].sides.find(q => q.P.length > 150), M = PK.line([...P].map(p => [p.x, p.z]), 1);
  for (const on of [false, true]) {real(on); const G = on ? after : before; for (const c of city.chunks) if (c.d && c.near && Math.hypot(c.cx - C[0], c.cz - C[1]) < 420) for (const m of [old.sideMesh(c), old.curbMesh(c), ...old.furniture(c)]) if (m) G.add(m);}
  const z = v => M.reduce((m, p) => Math.abs(p.z - v) < Math.abs(m.z - v) ? p : m).u, q = (z0, v, h, z1, v2, h2, fov) => look(M, z(z0), v, h, z(z1), v2, h2, fov);
  return {name: '思明南路，(-1063, -760) → (-1100, -905)', names: ['开车', '人行道', '蹲低', '高处', '路头'],
    cams: [q(-785, -2.3, 3.1, -815, -.6, .9, 60), q(-793, 3.5, 1.65, -818, 2.2, 1, 58), q(-811, 3.5, .6, -815.5, 1.2, .12, 52), q(-781, -5, 9.5, -821, 2, 0, 55), q(-748, -2.5, 3.2, -768, 1.5, .4, 60)]};
}
