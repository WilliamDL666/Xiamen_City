// ---------- 海上的风景船：闽南渔船 + 码头边停的游艇（生图建模 2026-12-05，总策划：用户 Tripo 模型）----------
// 模型：assets/tripo/out/veh_fishing_boat（10 米，蓝绿船身、红船舷、船眼睛）、veh_unknown_b7e12b67（游艇第二版，15 米；用户没起名，和 veh_yacht 几乎一样）
//   · 海上世界游艇码头（ctx.places.seaworld.marina）：后面几个游艇泊位停一艘游艇当风景（前面的泊位留给海上体验出发用）
//   · 码头外海面 3 艘渔船下锚；鹭江边（邮轮夜游航线外侧）2 艘下锚；1 艘在鹭江上慢慢来回开、1 艘在码头外兜圈
//   船都随浪轻轻上下、左右晃；吃水按船长 4%（和 seafun.js 一样）
import {loadVeh} from './tripo_veh.js?v=766';

export async function makeBoats(ctx) {
  const {THREE, scene} = ctx;
  for (let i = 0; i < 240 && !(ctx.places && ctx.places.seaworld && ctx.places.seaworld.marina); i++) await new Promise(r => setTimeout(r, 500));
  const MA = ctx.places && ctx.places.seaworld && ctx.places.seaworld.marina; if (!MA) return null;
  const root = new THREE.Group(); root.name = 'scenery_boats'; scene.add(root);
  const boats = [];
  async function add(id, x, z, yaw, len) {
    const m = await loadVeh(ctx, id).catch(() => null); if (!m) return null;
    const g = new THREE.Group(); g.add(m); m.position.y = -len * .04; g.position.set(x, 0, z); g.rotation.y = yaw; root.add(g);
    const b = {g, ph: Math.random() * 6.28, yaw}; boats.push(b); return b;
  }
  // 码头：泊位里的游艇（取最后一个游艇泊位，海上体验用的是第一个）
  const yb = MA.berths.filter(b => b.kind === 'yacht'); if (yb.length > 1) {const b = yb[yb.length - 1]; await add('veh_unknown_b7e12b67', b.x, b.z, b.yaw, 15);}
  // 码头外：泊位中心再往外海 60～110 米
  let mx = 0, mz = 0; for (const b of MA.berths) {mx += b.x; mz += b.z;} mx /= MA.berths.length; mz /= MA.berths.length;
  const ox = mx - MA.pier.x, oz = mz - MA.pier.z, ol = Math.hypot(ox, oz) || 1, ux = ox / ol, uz = oz / ol, vx = -uz, vz = ux;   // u 往外海，v 顺着岸
  const off = (a, b) => [mx + ux * a + vx * b, mz + uz * a + vz * b];
  for (const [a, b, dy] of [[70, -40, .4], [95, 25, 2.1], [62, 70, -1.2]]) {const [x, z] = off(a, b); await add('veh_fishing_boat', x, z, Math.atan2(ux, uz) + dy, 10);}
  // 鹭江边下锚（邮轮夜游航线西侧 120 米）
  for (const [x, z, yw] of [[-2640, -2900, .3], [-2650, -2050, -2.8]]) await add('veh_fishing_boat', x, z, yw, 10);
  // 开着的：鹭江上来回（航线西侧），码头外兜一圈
  const movers = [];
  const route = (b, pts, v) => {if (!b) return; const P = pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), c = new THREE.CatmullRomCurve3(P, true, 'centripetal'); c.arcLengthDivisions = 600; movers.push({b, c, L: c.getLength(), s: Math.random(), v});};
  route(await add('veh_fishing_boat', -2620, -3400, 0, 10), [[-2620, -3400], [-2660, -2700], [-2640, -2000], [-2560, -2000], [-2580, -2700], [-2540, -3400]], 3);
  {const c = [off(150, 0), off(130, 90), off(210, 60), off(230, -60), off(140, -90)]; route(await add('veh_fishing_boat', c[0][0], c[0][1], 0, 10), c, 2.5);}
  const tg = new THREE.Vector3(); let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); t += dt;
    const cam = ctx.camera && ctx.camera.position;
    for (const m of movers) {m.s = (m.s + m.v * dt / m.L) % 1; const p = m.c.getPointAt(m.s); m.c.getPointAt((m.s + .004) % 1, tg); m.b.g.position.x = p.x; m.b.g.position.z = p.z; m.b.yaw = Math.atan2(tg.x - p.x, tg.z - p.z);}
    for (const b of boats) {if (cam && Math.abs(cam.x - b.g.position.x) + Math.abs(cam.z - b.g.position.z) > 1600) continue;
      b.g.position.y = Math.sin(t * 1.1 + b.ph) * .12; b.g.rotation.set(Math.sin(t * .8 + b.ph) * .025, b.yaw, Math.sin(t * 1.3 + b.ph * 2) * .035, 'YXZ');}
  });
  ctx.sceneryBoats = {boats, root};
  import('./wildlife.js?v=766').then(m => m.makeWildlife(ctx)).catch(e => console.error('海上生物', e));   // 12-05：海豚、海鸥、白鹭（要用上面的风景船当落脚点）
  return ctx.sceneryBoats;
}
