// 默认加载潮汐之眼球形轿厢。以下说明和 glb 保留给 ?oldbay 对照。
// ---------- 海上世界摩天轮：转盘转动 + 吊舱始终朝下 + 夜里彩灯（生图建模 2026-12-05，总策划第三期第 2 批）----------
// 模型：assets/bld/ferris.glb（tools/v2/bld/b_ferris.py）：wheel（轮子，XY 平面、绕本地 Z 转）+ cabin（一个吊舱，原点在挂点）
// 位置照地编 seaworld.js 的 ctx.places.seaworld.ferris = {hub, axis, plane, R, n, ...}；底座、A 字架、站台、售票处都是地编的
// 转速：一圈约 2 分钟（设计稿：12 分钟游戏时间）；吊舱 36 个按实例画（舱身按实例染 6 种颜色），挂点跟着轮子转、舱身不翻
// 夜里（ctx.onTod night > 0.5）：轮辐、轮辋、吊舱一圈彩色灯珠，颜色慢慢流动；白天关
// 对外：ctx.ferris = {update(dt), setNight(on), cabinPos(i) → {x, y, z}（吊舱 i 舱底中心，世界坐标）, n, angle(), root}
//   坐摩天轮的玩法（玩法设计）：用 cabinPos(i) 每帧放镜头；吊舱 i 最低点（上客位置）时 angle 满足 a_i + angle ≡ −π/2
import {wheelOfTides} from './ferris_tides.js?v=1012';
import {classicBay} from './bay_fittings.js?v=1012';
export async function makeFerris(ctx) {
  const F = ctx.places && ctx.places.seaworld && ctx.places.seaworld.ferris; if (!F) return null;
  if(!classicBay)return wheelOfTides(ctx,F);
  const {THREE, scene} = ctx, GL = ctx.GL;
  const gl = await GL.loadAsync('../assets/bld/ferris.glb?v=1012');
  const R = F.R || 40, N = F.n || 36, HW = 3.5, HUB = 3.0, DROP = 3.1;   // DROP：挂点到舱底
  const root = new THREE.Group(); root.name = 'ferris'; root.userData.noFarCull = true; root.userData.noNightOutline = true;   // 夜景楼顶灯带（night_lights.js）别把它当楼框一圈
  root.position.set(F.hub.x, F.hub.y, F.hub.z); root.rotation.y = Math.atan2(-F.plane[1], F.plane[0]);   // 本地 X → 轮子平面方向、本地 Z → 轴
  const wheel = new THREE.Group(); root.add(wheel);
  const wSrc = gl.scene.getObjectByName('wheel'), cSrc = gl.scene.getObjectByName('cabin');
  wSrc.traverse(o => {if (o.isMesh) {o.castShadow = true; o.material.userData.toy = true;}}); wheel.add(wSrc);
  // 吊舱：每种材质一个 InstancedMesh（挂在 root 下，不跟轮子转）
  const CAB = [];
  cSrc.updateMatrixWorld(true);
  cSrc.traverse(o => {if (!o.isMesh) return; const g = o.geometry.clone().applyMatrix4(o.matrix), m = o.material; m.userData.toy = true;
    if (m.userData.glass) {m.transparent = true; m.opacity = .45; m.depthWrite = false;}
    const im = new THREE.InstancedMesh(g, m, N); im.castShadow = !m.userData.glass; im.frustumCulled = false; root.add(im); CAB.push(im);
    if (/cabin/.test(m.name)) {const COL = ['#c94f3d', '#e0913a', '#e8c547', '#5aa36a', '#3f7fbf', '#8a63b0'].map(c => new THREE.Color(c)); for (let i = 0; i < N; i++) im.setColorAt(i, COL[i % COL.length]);}});
  scene.add(root);
  // ---- 灯珠：轮辋两圈 + 每根拉索 + 每个吊舱一圈（夜里才显示，颜色流动）----
  const dotG = new THREE.BoxGeometry(.55, .55, .55), dotM = new THREE.MeshBasicMaterial({color: '#ffffff'}); dotM.userData.noToy = true;
  const WL = [];   // [x, y, z, 色相偏移]（轮子本地，glTF：Blender (x, y, z) → (x, z, −y)）
  const Pw = (a, r, y) => [Math.cos(a) * r, Math.sin(a) * r, -y];
  for (const y of [-HW, HW]) for (let k = 0; k < 144; k++) {const a = k / 144 * Math.PI * 2; WL.push([...Pw(a, R + .35, y), k / 144]);}
  for (let k = 0; k < N; k++) {const a = (k + .5) / N * Math.PI * 2;
    for (const [y0, y1] of [[-HW - .6, HW], [HW + .6, -HW]]) for (let j = 1; j <= 12; j++) {const u = j / 13, r = HUB + (R - 1.6 - HUB) * u, y = y0 + (y1 - y0) * u; WL.push([...Pw(a, r, y), k / N + u * .25]);}}   // 每根拉索一个色相，往外渐变
  const wl = new THREE.InstancedMesh(dotG, dotM, WL.length); wl.frustumCulled = false; wl.visible = false; wheel.add(wl);
  {const m4 = new THREE.Matrix4(); WL.forEach((p, i) => {wl.setMatrixAt(i, m4.makeTranslation(p[0], p[1], p[2])); wl.setColorAt(i, new THREE.Color(1, 1, 1));});}
  const CL_PER = 10, cl = new THREE.InstancedMesh(new THREE.BoxGeometry(.32, .2, .32), dotM, N * CL_PER); cl.frustumCulled = false; cl.visible = false; root.add(cl);
  // ---- 转动 ----
  const OMEGA = Math.PI * 2 / 120; let ang = 0, night = false, tCol = 0, colT = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), col = new THREE.Color();
  const pivot = i => {const a = i / N * Math.PI * 2 + ang; return [Math.cos(a) * R, Math.sin(a) * R];};
  function place() {
    wheel.rotation.z = ang;
    for (let i = 0; i < N; i++) {const [x, y] = pivot(i); m4.compose(pv.set(x, y, 0), q, one); for (const im of CAB) im.setMatrixAt(i, m4);
      if (night) for (let j = 0; j < CL_PER; j++) {const a = j / CL_PER * Math.PI * 2; cl.setMatrixAt(i * CL_PER + j, m4.makeTranslation(x + Math.cos(a) * 1.2, y - .5 - .32, Math.sin(a) * 1.2));}}
    for (const im of CAB) im.instanceMatrix.needsUpdate = true; if (night) cl.instanceMatrix.needsUpdate = true;
  }
  function colors() {   // 颜色流动：彩虹沿轮辋慢慢转，拉索上的灯从里往外闪
    for (let i = 0; i < WL.length; i++) {col.setHSL((WL[i][3] + tCol * .06) % 1, .85, .6); wl.setColorAt(i, col);}
    for (let i = 0; i < N; i++) {col.setHSL((i / N + tCol * .06) % 1, .8, .62); for (let j = 0; j < CL_PER; j++) cl.setColorAt(i * CL_PER + j, col);}
    wl.instanceColor.needsUpdate = true; cl.instanceColor.needsUpdate = true;
  }
  function setNight(on) {night = !!on; wl.visible = cl.visible = night; if (night) {place(); colors();}}
  function update(dt) {
    dt = Math.min(dt || 0, .1); ang = (ang + OMEGA * dt) % (Math.PI * 2); tCol += dt;
    const cam = ctx.camera && ctx.camera.position; if (cam && Math.hypot(cam.x - F.hub.x, cam.z - F.hub.z) > 2500) return;   // 太远：只记角度，不更新矩阵
    place(); if (night && (colT -= dt) <= 0) {colT = .1; colors();}
  }
  function cabinPos(i) {const [x, y] = pivot(((i % N) + N) % N); pv.set(x, y - DROP, 0); root.localToWorld(pv); return {x: pv.x, y: pv.y, z: pv.z};}
  place();
  (ctx.onTod = ctx.onTod || []).push(t => {const on = (t.night || 0) > .5; if (on !== night) setNight(on);});
  (ctx.onFrame = ctx.onFrame || []).push(update);
  const ph = scene.getObjectByName('ferris_placeholder'); if (ph) ph.visible = false;   // 地编的占位细线（glb 先前没到时画的）
  return ctx.ferris = {update, setNight, cabinPos, n: N, angle: () => ang, root};
}
