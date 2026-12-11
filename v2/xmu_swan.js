// ---------- 芙蓉湖黑天鹅（生图建模 2026-12-11，厦大精修第 ② 批）----------
// 湖面轮廓、水位来自 data/shore.json（ctx.shore.lakes 里包住 (390, 410) 的那一片，水位 1.4 米）
// 七只黑天鹅：程序几何（黑身子、S 形长脖子、红嘴白尖），在湖里慢慢游、偶尔低头啄水；离岸至少 3 米
// 站在湖边（离水 6 米以内、步行）按 F 撒面包屑：60 米内的天鹅游过来抢，吃完散开；8 秒一次
// 离湖心 300 米以外整组藏起来、不算
const N = 7;
export function makeSwans(ctx) {
  const {THREE, scene} = ctx;
  const lake = (ctx.shore?.lakes || []).find(([lv, rings]) => inPoly(rings[0], 390, 410));
  if (!lake) {console.warn('芙蓉湖：shore.json 里没找到湖'); return null;}
  const WL = Math.min(lake[0], 1.4), R = lake[1][0];
  let cx = 0, cz = 0; for (const [x, z] of R) {cx += x; cz += z;} cx /= R.length; cz /= R.length;
  const shoreD = (x, z) => {let b = 1e9; for (let i = 0, j = R.length - 1; i < R.length; j = i++) {const [x1, z1] = R[i], [x0, z0] = R[j], vx = x1 - x0, vz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz || 1))); b = Math.min(b, Math.hypot(x0 + vx * t - x, z0 + vz * t - z));} return b;};
  const okWater = (x, z, m = 3) => inPoly(R, x, z) && shoreD(x, z) > m;
  const rndWater = () => {for (let k = 0; k < 60; k++) {const x = cx + (Math.random() - .5) * 170, z = cz + (Math.random() - .5) * 150; if (okWater(x, z, 5)) return [x, z];} return [cx, cz];};
  // ---- 模型
  const black = new THREE.MeshStandardMaterial({color: '#141416', roughness: .55}); black.userData.toy = true;
  const red = new THREE.MeshStandardMaterial({color: '#c4232c', roughness: .5}); red.userData.toy = true;
  const white = new THREE.MeshStandardMaterial({color: '#f2efe8', roughness: .6}); white.userData.toy = true;
  const bodyG = new THREE.SphereGeometry(.5, 12, 8); bodyG.scale(.62, .42, 1); bodyG.translate(0, .12, 0);
  const tailG = new THREE.ConeGeometry(.22, .5, 6); tailG.rotateX(-Math.PI / 2 + .5); tailG.translate(0, .32, -.55);
  const wingG = new THREE.SphereGeometry(.5, 8, 6); wingG.scale(.4, .25, .8);             // 背上收拢的翅膀（卷羽一点点翘起）
  const neckCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .25, .38), new THREE.Vector3(0, .62, .5), new THREE.Vector3(0, .95, .38), new THREE.Vector3(0, 1.18, .44)]);
  const neckG = new THREE.TubeGeometry(neckCurve, 10, .07, 6);
  const headG = new THREE.SphereGeometry(.1, 8, 6); headG.scale(.9, .9, 1.3); headG.translate(0, 1.2, .5);
  const beakG = new THREE.ConeGeometry(.045, .22, 6); beakG.rotateX(Math.PI / 2 + .25); beakG.translate(0, 1.16, .68);
  const tipG = new THREE.SphereGeometry(.03, 5, 4); tipG.translate(0, 1.13, .78);
  const grp = new THREE.Group(); grp.name = '芙蓉湖黑天鹅'; scene.add(grp);
  const S = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(), body = new THREE.Group();
    body.add(new THREE.Mesh(bodyG, black), new THREE.Mesh(tailG, black));
    for (const sx of [-1, 1]) {const w = new THREE.Mesh(wingG, black); w.position.set(sx * .17, .33, -.12); w.rotation.set(-.25, 0, sx * .25); body.add(w);}
    const neck = new THREE.Group(); neck.add(new THREE.Mesh(neckG, black), new THREE.Mesh(headG, black), new THREE.Mesh(beakG, red), new THREE.Mesh(tipG, white));
    neck.position.set(0, .25, .38); neck.children.forEach(c => c.position.set(0, -.25, -.38));   // 脖子绕根部转（低头）
    body.add(neck); g.add(body); const s = i < 2 ? .7 : 1;              // 两只半大的小天鹅
    g.scale.setScalar(s * 1.05); g.traverse(o => {if (o.isMesh) o.castShadow = true;});
    const [x, z] = rndWater(); g.position.set(x, WL, z); grp.add(g);
    S.push({g, neck, body, x, z, yaw: Math.random() * 6.28, tx: x, tz: z, wait: Math.random() * 5, ph: Math.random() * 6.28, peck: 0, food: null});
  }
  // ---- 面包屑
  const crumbG = new THREE.BoxGeometry(.06, .03, .06), crumbM = new THREE.MeshStandardMaterial({color: '#d9a85c', roughness: .8});
  const crumbs = new THREE.InstancedMesh(crumbG, crumbM, 24); crumbs.count = 0; grp.add(crumbs);
  let food = null, feedCd = 0, welcomed = false;
  const dm = new THREE.Object3D();
  function feed(P) {
    // 屑落在玩家朝向前方、湖里离岸 2.5 米的地方：从玩家往湖心找第一个够深的点
    let fx = P.x, fz = P.z; const dx = cx - P.x, dz = cz - P.z, L = Math.hypot(dx, dz) || 1;
    for (let t = 1; t < 40; t += .5) {const x = P.x + dx / L * t, z = P.z + dz / L * t; if (okWater(x, z, 2.5)) {fx = x; fz = z; break;}}
    food = {x: fx, z: fz, left: 24, t: 0}; crumbs.count = 24;
    for (let i = 0; i < 24; i++) {dm.position.set(fx + (Math.random() - .5) * 2.4, WL + .02, fz + (Math.random() - .5) * 2.4); dm.rotation.y = Math.random() * 3; dm.updateMatrix(); crumbs.setMatrixAt(i, dm.matrix);}
    crumbs.instanceMatrix.needsUpdate = true;
    let n = 0; for (const s of S) if (Math.hypot(s.x - fx, s.z - fz) < 60) {s.food = food; s.wait = 0; n++;}
    ctx.toast && ctx.toast('撒了一把面包屑', n ? `${n} 只黑天鹅游过来了` : '天鹅离得太远，没注意到');
  }
  // ---- F 提示
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span>喂黑天鹅</span><small>撒一把面包屑</small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let canFeed = false;
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || !canFeed || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    const P = ctx.__P; if (!P || feedCd > 0) return;
    e.stopImmediatePropagation(); e.preventDefault(); feedCd = 8; feed(P);
  });
  // ---- 每帧
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); const P = ctx.__P, cam = ctx.camera?.position; if (!cam) return;
    const far = Math.hypot(cam.x - cx, cam.z - cz) > 300; grp.visible = !far;
    feedCd = Math.max(0, feedCd - dt);
    const walk = ctx.getMode && ctx.getMode() === 'walk';
    canFeed = !far && P && walk && !inPoly(R, P.x, P.z) && shoreD(P.x, P.z) < 6;
    pr.style.display = canFeed && feedCd <= 0 ? 'flex' : 'none';
    if (canFeed && !welcomed) {welcomed = true; ctx.toast && ctx.toast('芙蓉湖', '湖里住着一群黑天鹅 · 站在湖边按 F 喂它们');}
    if (far) return;
    const T = performance.now() / 1000;
    for (const s of S) {
      let tx = s.tx, tz = s.tz, sp = .55;
      if (s.food) {if (s.food.left <= 0) s.food = null; else {tx = s.food.x; tz = s.food.z; sp = 2.6;}}
      const dx = tx - s.x, dz = tz - s.z, d = Math.hypot(dx, dz);
      if (s.food && d < 1.4) {                       // 到了：啄食
        s.peck += dt; if (s.peck > .9) {s.peck = 0; s.food.left--; crumbs.count = Math.max(0, s.food.left);}
      } else if (d < .8) {
        s.wait -= dt; if (s.wait <= 0) {const [x, z] = rndWater(); s.tx = x; s.tz = z; s.wait = 3 + Math.random() * 8;}
      } else {
        const want = Math.atan2(dx, dz); let da = want - s.yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
        s.yaw += Math.max(-1.6 * dt, Math.min(1.6 * dt, da));
        const v = sp * Math.max(.2, Math.cos(da)), nx = s.x + Math.sin(s.yaw) * v * dt, nz = s.z + Math.cos(s.yaw) * v * dt;
        if (okWater(nx, nz, 2)) {s.x = nx; s.z = nz;} else {const [x, z] = rndWater(); s.tx = x; s.tz = z;}
      }
      // 天鹅之间别叠在一起
      for (const o of S) if (o !== s) {const ex = s.x - o.x, ez = s.z - o.z, e = Math.hypot(ex, ez); if (e < 1.2 && e > 0) {s.x += ex / e * (1.2 - e) * .5; s.z += ez / e * (1.2 - e) * .5;}}
      const eating = s.food && d < 1.4, dip = eating ? .5 + .5 * Math.sin(T * 7 + s.ph) : Math.max(0, Math.sin(T * .35 + s.ph * 3) - .93) * 14;
      s.neck.rotation.x = Math.min(1.25, dip * 1.25);
      s.g.position.set(s.x, WL + Math.sin(T * 1.3 + s.ph) * .025, s.z); s.g.rotation.y = s.yaw;
      s.body.rotation.z = Math.sin(T * .9 + s.ph) * .03;
    }
  });
  const api = {lake: R, level: WL, center: [cx, cz], swans: S, feed};
  ctx.xmuSwans = api;
  return api;
}
function inPoly(r, x, z) {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;}
