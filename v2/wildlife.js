// ---------- 海上生物：海豚、海鸥、白鹭（生图建模 2026-12-05，总策划）----------
// 模型：assets/bld/wildlife.glb（tools/v2/bld/b_wildlife.py）：dolphin（2.4 米）、gull（翼展 1.3）、egret（翼展 1.0、腿长 0.45），翅膀 *_wl / *_wr 单独节点
// 海豚（中华白海豚）：大的粉白色、一群里一只灰色小幼豚；同一时间最多一群（3～5 只），在镜头 900 米内的海面随机冒出来——鹭江、鼓浪屿周边、海上世界码头外；
//   一边游一边轮流跃出水面（抛物线、身子跟着弧线抬头低头），出水、入水各溅一圈水花；游的时候背鳍露出水面；约 25 秒后潜下去不见
// 海鸥、白鹭：海上世界码头、鹭江边、鼓浪屿东边海面三处各一小群，在上空绕圈（扇几下翅膀滑一段），
//   不时有一只滑下来落在码头栈桥栏杆 / 风景船上（翅膀收起），过一会儿再飞回去
// 夜里（ctx.onTod night > 0.5）都不出现；离镜头 1.5 公里外的那一群整组不画、不更新
// 对外：ctx.wildlife = {root, pods（当前海豚群）, birds, spawnPod(x, z)（调试：在这儿放一群海豚）}
export async function makeWildlife(ctx) {
  const {THREE, scene} = ctx;
  const gl = await ctx.GL.loadAsync('../assets/bld/wildlife.glb?v=1012');
  gl.scene.traverse(o => {if (o.isMesh) {o.castShadow = true; o.material.userData.toy = true;}});
  const SRC = {dolphin: gl.scene.getObjectByName('dolphin'), gull: gl.scene.getObjectByName('gull'), egret: gl.scene.getObjectByName('egret')};
  const root = new THREE.Group(); root.name = 'wildlife'; root.userData.noFarCull = true; scene.add(root);   // 远近自己管（每一群 1.5 公里外整组藏）；不交给 perf.js 的远景裁剪（整个 root 的包围盒横跨几公里，会被一起藏掉）
  const rnd = (a, b) => a + Math.random() * (b - a), water = (x, z) => ctx.ground(x, z) < -1.5;
  let night = false; (ctx.onTod = ctx.onTod || []).push(t => {night = (t.night || 0) > .5; root.visible = !night;});
  const MA = ctx.places && ctx.places.seaworld && ctx.places.seaworld.marina;
  let mx = 0, mz = 0; if (MA) {for (const b of MA.berths) {mx += b.x; mz += b.z;} mx /= MA.berths.length; mz /= MA.berths.length;}
  const ou = MA ? (() => {const ox = mx - MA.pier.x, oz = mz - MA.pier.z, l = Math.hypot(ox, oz) || 1; return [ox / l, oz / l];})() : [-1, 0];
  const off = (a, b) => [mx + ou[0] * a - ou[1] * b, mz + ou[1] * a + ou[0] * b];

  // ================= 水花 =================
  const dropG = new THREE.SphereGeometry(.2, 6, 4), dropM = new THREE.MeshBasicMaterial({color: '#f4fbff', transparent: true, opacity: .85}); dropM.userData.noToy = true;
  const drops = []; for (let i = 0; i < 60; i++) {const m = new THREE.Mesh(dropG, dropM); m.visible = false; root.add(m); drops.push({m, t: 0, vx: 0, vy: 0, vz: 0});}
  const foamG = new THREE.RingGeometry(.55, 1, 24).rotateX(-Math.PI / 2), foams = [];   // 水面一圈白沫，散开变淡
  for (let i = 0; i < 8; i++) {const m = new THREE.Mesh(foamG, new THREE.MeshBasicMaterial({color: '#ffffff', transparent: true, opacity: .8, depthWrite: false})); m.material.userData.noToy = true; m.visible = false; root.add(m); foams.push({m, t: 0});}
  function splash(x, z, n = 16) {const f = foams.find(q => q.t <= 0); if (f) {f.t = 1.2; f.m.position.set(x, .06, z); f.m.visible = true;}
    let k = 0; for (const d of drops) {if (d.t > 0) continue; const a = Math.random() * 6.28, s = rnd(.8, 2.2); Object.assign(d, {t: rnd(.7, 1.0), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rnd(3, 5)}); d.m.position.set(x, .05, z); d.m.visible = true; if (++k >= n) break;}}
  function dropsTick(dt) {for (const f of foams) {if (f.t <= 0) continue; f.t -= dt; const u = 1 - f.t / 1.2; f.m.scale.setScalar(.6 + u * 2.4); f.m.material.opacity = .8 * (1 - u); if (f.t <= 0) f.m.visible = false;}
   for (const d of drops) {if (d.t <= 0) continue; d.t -= dt; d.vy -= 9.8 * dt; d.m.position.x += d.vx * dt; d.m.position.y += d.vy * dt; d.m.position.z += d.vz * dt; d.m.scale.setScalar(Math.max(.2, d.t * 1.4)); if (d.t <= 0 || d.m.position.y < -.2) {d.t = 0; d.m.visible = false;}}}

  // ================= 海豚 =================
  const AREAS = [off(170, 0), off(220, 120), [-2500, -3000], [-2450, -2000], [-2300, -1500], [-3850, -500], [-3500, -1400], [-3100, 600]].filter(([x, z]) => water(x, z));
  const pods = []; let podT = rnd(4, 10);
  // 12-05 总策划：照厦门的中华白海豚——大的粉白色（身上带点粉红），一群里一只灰色小的（幼豚，模型原色）
  const PINK = {}; SRC.dolphin.traverse(o => {if (!o.isMesh || PINK[o.material.name]) return; const m = o.material.clone(); m.userData.toy = true;
    if (o.material.name === 'wl_dolphin_back') m.color.set('#f1c9c4'); else if (o.material.name === 'wl_dolphin_belly') m.color.set('#fbecea'); PINK[o.material.name] = m;});
  const pinkify = o => o.traverse(q => {if (q.isMesh && PINK[q.material.name]) q.material = PINK[q.material.name];});
  function spawnPod(cx, cz) {
    let dir = null; for (let k = 0; k < 12 && !dir; k++) {const a = Math.random() * 6.28, dx = Math.cos(a), dz = Math.sin(a); if (water(cx + dx * 160, cz + dz * 160) && water(cx + dx * 80, cz + dz * 80)) dir = [dx, dz];} if (!dir) return null;
    const n = 3 + Math.floor(Math.random() * 3), P = {c: [cx, cz], d: dir, v: rnd(5, 7), t: 0, life: rnd(22, 30), m: []};
    for (let i = 0; i < n; i++) {const calf = i === n - 1, o = SRC.dolphin.clone(true); if (calf) o.scale.setScalar(rnd(.55, .65)); else {o.scale.setScalar(rnd(.9, 1.1)); pinkify(o);} root.add(o);
      P.m.push({o, side: calf ? (n - 2 - (n - 1) / 2) * 2.7 + 1.4 : (i - (n - 1) / 2) * rnd(2.2, 3.2), back: calf ? rnd(1, 2.5) : rnd(0, 6), jT: rnd(.5, 4), j: -1, H: 0, calf});}   // 幼豚贴着最后一只大的游
    pods.push(P); return P;
  }
  function podsTick(dt) {
    const cam = ctx.camera && ctx.camera.position;
    if (!night && cam && !pods.length && (podT -= dt) <= 0) {podT = rnd(25, 60); const near = AREAS.filter(([x, z]) => Math.hypot(x - cam.x, z - cam.z) < 900 && cam.y < 400); if (near.length) {const [x, z] = near[Math.floor(Math.random() * near.length)]; spawnPod(x + rnd(-40, 40), z + rnd(-40, 40));}}
    for (let k = pods.length - 1; k >= 0; k--) {
      const P = pods[k]; P.t += dt; const [dx, dz] = P.d, end = P.t > P.life;
      for (const D of P.m) {
        const s = P.v * P.t - D.back, x = P.c[0] + dx * s - dz * D.side, z = P.c[1] + dz * s + dx * D.side; let y = -.25, pitch = 0;
        if (D.j < 0 && !end && (D.jT -= dt) <= 0) {D.j = 0; D.H = D.calf ? rnd(.8, 1.2) : rnd(1.3, 2.2); splash(x, z, D.calf ? 8 : 12);}
        if (D.j >= 0) {D.j += dt / 1.1; const u = D.j; y = -.4 + 4 * u * (1 - u) * D.H; pitch = Math.atan2(4 * (1 - 2 * u) * D.H, P.v * 1.1);
          if (D.j >= 1) {D.j = -1; D.jT = rnd(2.5, 6); splash(x, z, 16);}}
        if (end) y = -.25 - (P.t - P.life) * 1.2;
        D.o.position.set(x, y, z); D.o.rotation.set(-pitch, Math.atan2(dx, dz), 0, 'YXZ');
      }
      if (P.t > P.life + 3) {for (const D of P.m) root.remove(D.o); pods.splice(k, 1);}
    }
  }

  // ================= 鸟 =================
  const perchSW = () => {   // 海上世界：栈桥（甲板高 1.0）+ 码头外下锚的渔船船头
    const L = []; if (MA) for (let i = 0; i < 6; i++) {const u = .3 + i * .12; L.push({x: MA.pier.x + (mx - MA.pier.x) * u + rnd(-1, 1) * .8, y: 1.05, z: MA.pier.z + (mz - MA.pier.z) * u});}
    const SB = ctx.sceneryBoats; if (SB) for (const b of SB.boats.slice(1, 4)) {const p = b.g.position, f = [Math.sin(b.yaw), Math.cos(b.yaw)]; L.push({x: p.x + f[0] * 3.5, y: p.y + 1.25, z: p.z + f[1] * 3.5});}
    return L;
  };
  const perchLJ = () => {const SB = ctx.sceneryBoats, L = []; if (SB) for (const b of SB.boats.slice(4, 6)) {const p = b.g.position, f = [Math.sin(b.yaw), Math.cos(b.yaw)]; L.push({x: p.x + f[0] * 3.5, y: p.y + 1.25, z: p.z + f[1] * 3.5});} return L;};
  const SITES = [
    {c: MA ? off(35, 0) : [-2060, -5350], h: [10, 22], r: [18, 42], gull: 6, egret: 2, perch: perchSW},
    {c: [-2330, -1600], h: [12, 26], r: [25, 55], gull: 5, egret: 2, perch: perchLJ},
    {c: [-3650, -650], h: [14, 30], r: [30, 60], gull: 4, egret: 0, perch: () => []},
  ];
  const birds = [];
  for (const S of SITES) {S.g = new THREE.Group(); root.add(S.g);
    for (const kind of ['gull', 'egret']) for (let i = 0; i < S[kind]; i++) {
      const o = SRC[kind].clone(true), wl = o.getObjectByName(kind + '_wl'), wr = o.getObjectByName(kind + '_wr'); o.scale.setScalar(kind === 'gull' ? 1.4 : 1.5); S.g.add(o);
      birds.push({o, wl, wr, kind, S, st: 'fly', th: Math.random() * 6.28, r: rnd(...S.r), h: rnd(...S.h), w: (Math.random() < .5 ? 1 : -1) * rnd(5, 8), ph: Math.random() * 10, t: rnd(20, 60), from: null, to: null, legH: kind === 'egret' ? .55 * 1.5 : .1, prev: new THREE.Vector3()});}}
  const flyPos = (B, out) => out.set(B.S.c[0] + Math.cos(B.th) * B.r, B.h + Math.sin(B.ph * .7) * 1.5, B.S.c[1] + Math.sin(B.th) * B.r);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function wings(B, ang) {if (B.wl) B.wl.rotation.z = ang; if (B.wr) B.wr.rotation.z = -ang;}
  function birdTick(B, dt) {
    B.ph += dt; const o = B.o, slow = B.kind === 'egret';
    if (B.st === 'fly') {
      B.th += B.w / B.r * dt; flyPos(B, tmp); o.position.copy(tmp); const tang = B.w > 0 ? 1 : -1;
      o.rotation.set(0, Math.atan2(-Math.sin(B.th) * tang, Math.cos(B.th) * tang), -tang * .25, 'YXZ');   // 绕圈：机头沿切线，往圈里压一点坡度
      const cyc = B.ph % (slow ? 4 : 3.2), flap = cyc < (slow ? 2 : 1.4); wings(B, flap ? Math.sin(B.ph * (slow ? 6 : 10)) * .55 : .08);
      if ((B.t -= dt) <= 0) {const L = B.S.perch(); B.t = rnd(20, 50); if (L.length) {const p = L[Math.floor(Math.random() * L.length)]; B.st = 'down'; B.from = tmp.clone(); B.to = new THREE.Vector3(p.x, p.y + B.legH, p.z); B.u = 0; B.T = Math.max(3, B.from.distanceTo(B.to) / 7);}}
    } else if (B.st === 'down' || B.st === 'up') {
      B.u = Math.min(1, B.u + dt / B.T); const e = B.u * B.u * (3 - 2 * B.u); o.position.lerpVectors(B.from, B.to, e); if (B.st === 'down') o.position.y += Math.sin(B.u * Math.PI) * 2;
      o.rotation.set(0, Math.atan2(B.to.x - B.from.x, B.to.z - B.from.z), 0, 'YXZ'); wings(B, B.st === 'up' && B.u < .6 ? Math.sin(B.ph * 12) * .6 : .15);
      if (B.u >= 1) {if (B.st === 'down') {B.st = 'perch'; B.pt = rnd(8, 20); o.rotation.y = Math.random() * 6.28;} else {B.st = 'fly';}}
    } else if (B.st === 'perch') {
      wings(B, -1.25); if (B.wl) B.wl.scale.x = B.wr.scale.x = .35;   // 收翅：往下贴着身子、缩短
      o.rotation.x = Math.sin(B.ph * 2) * .04;                     // 点点头
      if ((B.pt -= dt) <= 0) {if (B.wl) B.wl.scale.x = B.wr.scale.x = 1; B.st = 'up'; B.from = o.position.clone(); flyPos(B, tmp2); B.to = tmp2.clone(); B.u = 0; B.T = 3.5;}
    }
  }
  let farT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); if (night) return;
    const cam = ctx.camera && ctx.camera.position;
    if ((farT -= dt) <= 0 && cam) {farT = .5; for (const S of SITES) S.on = Math.hypot(cam.x - S.c[0], cam.z - S.c[1]) < 1500 && cam.y < 600; for (const S of SITES) S.g.visible = S.on;}
    for (const B of birds) if (B.S.on) birdTick(B, dt);
    podsTick(dt); dropsTick(dt);
  });
  return ctx.wildlife = {root, pods, birds, spawnPod, sites: SITES};
}
