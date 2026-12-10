// ---------- 机场停机坪的车：推飞机的拖车、摆渡车、行李拖车、加油车（生图建模 2026-12-05，总策划：用户 Tripo 模型）----------
// 模型：assets/tripo/out/veh_pushback_tug / veh_apron_bus / veh_baggage_tug / veh_fuel_truck.glb（tripo_import.py 按实物长度缩放：6.5 / 13 / 10 / 9.5 米，车头 +Z）
// 场地照地编 airport.js 的 ctx.places.airport.frame（r 沿跑道往东北，n 往东南朝航站楼）；机位 stand 点 n = 289（机头朝楼，主起落架在 n = 272.5）
//   飞机拖车：平时停在当前机位机头前侧；客机 taxi_out 一开始挂到机头前（拖杆接前起落架），跟着飞机往后推；推完飞机停下就摘钩，往停机坪里侧开走再回家
//   摆渡车：3 号登机口（远机位、坐摆渡车）门口 ⇄ 3 号机位飞机左侧，绕开翼尖和机尾转一圈，两头各停 20 秒
//   行李拖车：1 号机位左边一圈：航站楼行李口 → 飞机后面货舱口（停 15 秒）→ 绕回来
//   加油车：停在 1 号机位右翼根后面，车头朝机身
// 每帧跟着 ctx.onFrame 动；离镜头 1.5 公里外不更新位置
import {loadVeh} from './tripo_veh.js?v=686';

export async function makeApron(ctx) {
  const A = ctx.places && ctx.places.airport; if (!A || !A.frame) return null;
  const {THREE, scene} = ctx, {O, r: RV, n: NV} = A.frame, Y0 = A.runway.a.y;
  const W = (r, n) => [O[0] + RV[0] * r + NV[0] * n, O[1] + RV[1] * r + NV[1] * n];
  const L = (x, z) => {const dx = x - O[0], dz = z - O[1]; return [dx * RV[0] + dz * RV[1], dx * NV[0] + dz * NV[1]];};
  const yawOf = (dr, dn) => Math.atan2(RV[0] * dr + NV[0] * dn, RV[1] * dr + NV[1] * dn);
  const ST = A.stands.map(s => L(s.x, s.z));
  const [tug, bus, bag, fuel] = await Promise.all(['veh_pushback_tug', 'veh_apron_bus', 'veh_baggage_tug', 'veh_fuel_truck'].map(id => loadVeh(ctx, id).catch(e => {console.warn('停机坪车', id, e); return null;})));
  const root = new THREE.Group(); root.name = 'apron_vehicles'; scene.add(root);
  for (const v of [tug, bus, bag, fuel]) if (v) root.add(v);
  const put = (o, r, n, yaw) => {if (!o) return; const [x, z] = W(r, n); o.position.set(x, Y0, z); o.rotation.y = yaw;};

  // ---- 沿折线走（拐角倒圆），到站停一会儿，一圈一圈 ----
  function loop(o, pts, {v = 4, fil = 7, stops = {}} = {}) {
    const P = [];
    for (let k = 0; k < pts.length; k++) {
      const a = pts[(k - 1 + pts.length) % pts.length], b = pts[k], c = pts[(k + 1) % pts.length];
      const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), t = Math.min(fil, l1 / 2, l2 / 2);
      const p1 = [b[0] + (a[0] - b[0]) / l1 * t, b[1] + (a[1] - b[1]) / l1 * t], p2 = [b[0] + (c[0] - b[0]) / l2 * t, b[1] + (c[1] - b[1]) / l2 * t];
      for (let j = 0; j <= 8; j++) {const u = j / 8, w0 = (1 - u) ** 2, w1 = 2 * u * (1 - u), w2 = u * u; P.push([w0 * p1[0] + w1 * b[0] + w2 * p2[0], w0 * p1[1] + w1 * b[1] + w2 * p2[1], j === 4 && stops[k] ? stops[k] : 0]);}
    }
    const cum = [0]; for (let k = 1; k <= P.length; k++) {const a = P[k - 1], b = P[k % P.length]; cum.push(cum[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));}
    const T = cum[P.length]; let s = Math.random() * T, wait = 0, k0 = 0;
    const at = s => {s = ((s % T) + T) % T; let k = 1; while (k < P.length && cum[k] < s) k++; const a = P[k - 1], b = P[k % P.length], u = (s - cum[k - 1]) / ((cum[k] - cum[k - 1]) || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, b[0] - a[0], b[1] - a[1], k - 1];};
    return dt => {
      if (!o) return; if (wait > 0) {wait -= dt; return;}
      s += v * dt; const [r, n, dr, dn, k] = at(s), q = at(s + 2);
      if (k !== k0) {k0 = k; if (P[k][2]) {wait = P[k][2]; s = cum[k];}}
      put(o, r, n, yawOf(q[0] - r, q[1] - n));
    };
  }
  const s3 = ST[2] || [125, 289], s1 = ST[0] || [-40, 289];
  const busGo = loop(bus, [[68, 292], [68, 240], [101, 240], [101, 283], [90, 297], [68, 297]], {v: 4.5, fil: 8, stops: {3: 20, 5: 20}});
  const bagGo = loop(bag, [[s1[0] - 26, 298], [s1[0] - 26, 248], [s1[0] - 10, 248], [s1[0] - 10, 238], [s1[0] - 34, 238], [s1[0] - 34, 298]], {v: 3, fil: 5, stops: {2: 15, 0: 12}});
  put(fuel, s1[0] + 16, 259, yawOf(-1, 0));

  // ---- 推飞机的拖车 ----
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.18, .18, 1), new THREE.MeshStandardMaterial({color: '#3a3d42', roughness: .6})); bar.material.userData.toy = true; bar.castShadow = true; bar.visible = false; root.add(bar);
  const NOSE_GEAR = 12.6, TUG_Z = 24, TUG_HALF = 3.25;   // 客机本地：前起落架、拖车中心离主起落架多远（拖车整个在机头前面，不钻到机身底下）
  let tugMode = 'home', vmax = 0, away = null, home = null;
  const AL = ctx.airliner, v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  function homeOf() {const p = AL ? AL.pos : null; let st = s1; if (p) {const [r] = L(p.x, p.z); st = ST.reduce((b, s) => Math.abs(s[0] - r) < Math.abs(b[0] - r) ? s : b, ST[0]);} return [st[0] + 17, st[1] + 7, yawOf(-1, 0)];}
  function tugFrame(dt) {
    if (!tug) return; const seg = AL && AL.seg ? AL.seg() : 'park', p = AL && AL.pos;
    if (tugMode === 'home' && seg === 'taxi_out' && p) {tugMode = 'push'; vmax = 0;}
    if (tugMode === 'push') {
      const R = AL.root; R.updateMatrixWorld(true);
      v3.set(0, 0, TUG_Z).applyMatrix4(R.matrixWorld); tug.position.set(v3.x, Y0, v3.z); tug.rotation.y = p.yaw + Math.PI;
      v4.set(0, .45, NOSE_GEAR).applyMatrix4(R.matrixWorld); v3.set(0, .45, TUG_Z - TUG_HALF).applyMatrix4(R.matrixWorld);
      bar.visible = true; bar.position.copy(v3).add(v4).multiplyScalar(.5); bar.lookAt(v4); bar.scale.set(1, 1, v3.distanceTo(v4));
      vmax = Math.max(vmax, p.v);
      if ((vmax > .5 && p.v < .05) || seg !== 'taxi_out') {   // 推完停下（或这一段被打断）：摘钩，先往停机坪里侧（+n）躲开机头，再开回家
        tugMode = 'away'; bar.visible = false; const [r, n] = L(tug.position.x, tug.position.z); home = homeOf(); away = {pts: [[r, n + 28], [home[0], home[1]]], k: 0};}
    } else if (tugMode === 'away') {
      const [r, n] = L(tug.position.x, tug.position.z), tg = away.pts[away.k], dr = tg[0] - r, dn = tg[1] - n, d = Math.hypot(dr, dn);
      if (d < .5) {if (++away.k >= away.pts.length) {tugMode = 'home'; put(tug, home[0], home[1], home[2]);}}
      else {const st = Math.min(d, (away.k ? 6 : 8) * dt); put(tug, r + dr / d * st, n + dn / d * st, yawOf(dr, dn));}
    } else {   // 在家：跟着飞机现在的机位
      const h = homeOf(); if (!home || h[0] !== home[0]) {home = h; put(tug, h[0], h[1], h[2]);}
    }
  }
  let farT = 0, far = false;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1);
    if ((farT -= dt) <= 0) {farT = 1; const c = ctx.camera && ctx.camera.position; const [x, z] = W(40, 250); far = !!c && Math.hypot(c.x - x, c.z - z) > 1500; root.visible = !far;}
    tugFrame(dt); if (far) return; busGo(dt); bagGo(dt);
  });
  return ctx.apron = {tug, bus, bag, fuel, root};
}
