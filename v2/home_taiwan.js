// ---------- 台湾山庄 · 巴厘香墅独栋（生图建模 · 房地产一期 ④，2026-12-10）----------
// 现实：台湾山庄二期「巴厘香墅」在仙岳路南侧、嘉禾路以东（SM 二期旁），2006 年交房，容积率 0.6；新加坡巴马丹拿做的「新亚洲」风格建筑 + 巴厘岛风情园林。
//   190 户：独栋 26 户（620～715 ㎡）、双拼 78 户、联排 34 户、叠加 52 户（焦点网）；挂牌独栋有 405、446、598 ㎡ 几种。
// 外观照吉屋网实景图和焦点网样板房照片：白色涂料墙、深灰四坡瓦屋顶挑檐很深、古铜色框的两层通高大玻璃、深色百叶格栅、灰石勒脚，院子里修成方块的绿篱。
// 户型：开发商户型图只有看不清的施工图扫描件，照挂牌 405 ㎡ 左右的独栋自己排（地上 3 层）：
//   1F 客厅挑高两层（南面整面玻璃）、门厅、餐厅、厨房、后厅、客房套间、车库；2F 家庭厅（俯看客厅）、主卧套房（衣帽间、浴缸、南阳台）、两间儿童房；3F 影音室、书房、露台。
// 楼梯：门厅北边的 U 形双跑楼梯（看得见），楼梯口按 F 上下楼（和莲坂上楼一样）。来源见 docs/会话笔记/房地产-一期方案.md「资料来源 ④」
import {makeFlat, makeWinLights, makeYardLights, FURN} from './home_flat.js?v=695';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const W = 13, D = 11, F1 = 3.5, F2 = 3.3, F3 = 3.1, PL = .45, UB = 6.8;   // 一栋 13 × 11 米；层高；室内地坪比院子高 0.45；3F 只盖东边 u 6.8～13（西边是露台）
export const SITE = {x: 3349.5, z: -6309.5, a: 0};   // 西南角；楼心 (3356, −6315)（吉屋网坐标换算，方案文档）
// 立面开窗（贴图和室内墙共用）：[起, 止, 下沿, 上沿, 类型]；南北面沿 u，东西面沿 v；'lou' 带深色百叶的窗，'fdoor' 正门，'gdoor' 车库门
const WIN = {
  1: {S: [[.4, 6.4, .05, 3.45, 'win'], [7.4, 8.6, 0, 2.4, 'fdoor'], [9.7, 12.5, 0, 2.5, 'gdoor']],
      N: [[.8, 3.2, 0, 2.6, 'door'], [4.4, 6.2, 1.0, 2.3, 'win'], [7.4, 8.4, 0, 2.3, 'door'], [9.8, 11.0, .9, 2.5, 'win'], [11.8, 12.6, 1.5, 2.3, 'frost']],
      W: [[1.0, 2.8, .5, 3.45, 'win'], [4.4, 5.8, .9, 2.6, 'win'], [7.6, 10.0, .9, 2.6, 'win']],
      E: [[2.0, 3.4, 1.6, 2.4, 'win'], [6.6, 8.4, .9, 2.5, 'win'], [9.6, 10.4, 1.5, 2.3, 'frost']]},
  2: {S: [[.4, 6.4, 0, 3.25, 'win'], [7.2, 8.8, .9, 2.6, 'lou'], [9.6, 12.6, 0, 2.6, 'door']],
      N: [[.8, 2.8, .9, 2.4, 'win'], [4.0, 6.0, .9, 2.4, 'win'], [7.4, 8.4, 1.4, 2.2, 'frost'], [11.6, 12.6, 1.4, 2.2, 'frost']],
      W: [[1.0, 2.8, 0, 3.25, 'win'], [4.0, 5.8, .9, 2.6, 'win'], [7.6, 10.0, .9, 2.4, 'win']],
      E: [[2.0, 4.4, .9, 2.6, 'lou'], [7.8, 9.6, 1.4, 2.2, 'frost']]},
  3: {S: [[7.2, 8.8, .9, 2.4, 'win'], [10.0, 12.2, .9, 2.4, 'lou']],
      N: [[7.4, 8.4, 1.4, 2.2, 'frost'], [9.8, 12.4, .9, 2.4, 'win']],
      W: [[1.2, 2.8, 0, 2.4, 'door']],
      E: [[7.0, 9.0, .9, 2.4, 'win']]}};
const FHs = {1: F1, 2: F2, 3: F3};

export function makeTaiwan(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  {const [hx, hz] = L2W(W / 2, D / 2); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(hx, hz, 37); else (ctx.cityHide = ctx.cityHide || []).push({x: hx, z: hz, r: 37});}
  // 卫星图核对（Esri 影像，2026-12-10）：楼北面到仙岳路这一片是成排红瓦低层楼，城市数据里这几栋 14～54 米的板楼是按楼块面积猜的高度 → 藏掉换成别墅；西边 46～121 米、北边 98 米那几栋高层是真的，留着
  if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(3400, -6365, 70); else (ctx.cityHide = ctx.cityHide || []).push({x: 3400, z: -6365, r: 70});
  const g0 = ctx.ground(...L2W(W / 2, D / 2)), Y1 = g0 + PL, Y2 = Y1 + F1, Y3 = Y2 + F2;
  const y1 = PL, y2 = y1 + F1, y3 = y2 + F2, yr = y3 + F3;   // 外壳组里的高度（组原点在院子地面）
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 立面贴图：白色涂料（大块分缝）、古铜色窗框、深色玻璃；1F 下面一圈灰石勒脚 ----
  const PX = 64;
  const facade = (len, h, wins, stone) => {const c = document.createElement('canvas'); c.width = Math.round(len * PX); c.height = Math.round(h * PX); const q = c.getContext('2d');
    q.fillStyle = '#efede7'; q.fillRect(0, 0, c.width, c.height); for (let i = 0; i < len * 18; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '120,110,95' : '255,255,255'},${Math.random() * .06})`; q.fillRect(Math.random() * c.width, Math.random() * c.height, 12, 8);}
    q.fillStyle = 'rgba(130,120,105,.25)'; for (let x = 0; x < c.width; x += 1.5 * PX) q.fillRect(x, 0, 1.5, c.height); q.fillRect(0, c.height - h * PX * .5, c.width, 1.5);
    q.fillStyle = 'rgba(0,0,0,.08)'; q.fillRect(0, 0, c.width, .12 * PX);
    if (stone) {const t = c.height - .55 * PX; q.fillStyle = '#7d7a74'; q.fillRect(0, t, c.width, .55 * PX); q.strokeStyle = 'rgba(40,38,34,.5)'; q.lineWidth = 2; for (let x = 0; x < c.width; x += .6 * PX) {q.beginPath(); q.moveTo(x, t); q.lineTo(x, c.height); q.stroke();} q.fillStyle = 'rgba(255,255,255,.15)'; q.fillRect(0, t, c.width, 3);}
    for (const [a, b, y0, y1_, k] of wins) {const x0 = a * PX, x1 = b * PX, t0 = c.height - y1_ * PX, t1 = c.height - y0 * PX;
      if (k === 'gdoor') {q.fillStyle = '#5e5f60'; q.fillRect(x0, t0, x1 - x0, t1 - t0); q.fillStyle = 'rgba(255,255,255,.12)'; for (let y = t0 + 10; y < t1; y += .5 * PX) q.fillRect(x0, y, x1 - x0, 3); q.strokeStyle = '#3a2e24'; q.lineWidth = 8; q.strokeRect(x0, t0, x1 - x0, t1 - t0); continue;}
      if (k === 'fdoor') {q.fillStyle = '#4a3624'; q.fillRect(x0, t0, x1 - x0, t1 - t0); q.strokeStyle = '#2e2218'; q.lineWidth = 2; for (let x = x0 + 8; x < x1; x += 9) {q.beginPath(); q.moveTo(x, t0); q.lineTo(x, t1); q.stroke();} q.fillStyle = '#b9a27a'; q.fillRect(x1 - 18, t0 + (t1 - t0) * .4, 5, 40); q.strokeStyle = '#2a2018'; q.lineWidth = 8; q.strokeRect(x0, t0, x1 - x0, t1 - t0); continue;}
      const gr = q.createLinearGradient(x0, t0, x1, t1); gr.addColorStop(0, k === 'frost' ? '#c8cdd0' : '#5a6670'); gr.addColorStop(1, k === 'frost' ? '#aab2b6' : '#323e48'); q.fillStyle = gr; q.fillRect(x0, t0, x1 - x0, t1 - t0);
      if (k !== 'frost') {q.fillStyle = 'rgba(210,225,235,.18)'; q.beginPath(); q.moveTo(x0, t1); q.lineTo(x0 + (x1 - x0) * .35, t0); q.lineTo(x0 + (x1 - x0) * .55, t0); q.lineTo(x0 + (x1 - x0) * .2, t1); q.fill();}
      q.strokeStyle = '#5b4a38'; q.lineWidth = 7; q.strokeRect(x0, t0, x1 - x0, t1 - t0); const n = Math.max(1, Math.round((b - a) / 1.0)); q.lineWidth = 4; for (let i = 1; i < n; i++) {const x = x0 + (x1 - x0) * i / n; q.beginPath(); q.moveTo(x, t0); q.lineTo(x, t1); q.stroke();}
      if (y1_ - y0 > 2.8) {q.beginPath(); q.moveTo(x0, t0 + (t1 - t0) * .52); q.lineTo(x1, t0 + (t1 - t0) * .52); q.stroke();}
      if (k === 'lou') {q.fillStyle = 'rgba(58,46,36,.88)'; for (let y = t0 + 6; y < t0 + (t1 - t0) * .62; y += 11) q.fillRect(x0 + 4, y, x1 - x0 - 8, 6);}}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / len, 1 / h); t.anisotropy = 4; return t;};
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .85}, o)); m.userData.toy = true; return m;};
  const FM = {};
  for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) FM[k + s] = MAT({map: facade(s === 'S' || s === 'N' ? W : D, FHs[k], WIN[k][s], k === 1)});
  const plainM = MAT({color: '#efede7'}), roofM = MAT({map: (() => {const [c, q] = ctx.cv(128, 128); q.fillStyle = '#4c4e50'; q.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) {q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(0, y, 128, 3); q.fillStyle = 'rgba(255,255,255,.06)'; q.fillRect(0, y + 3, 128, 2);}
    for (let i = 0; i < 300; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .08})`; q.fillRect(Math.random() * 128, Math.random() * 128, 4, 3);} const t = ctx.ctex(c, true); t.repeat.set(1 / 1.2, 1 / 1.2); return t;})(), roughness: .7});
  const soffitM = MAT({color: '#d8d0c2'}), fasciaM = MAT({color: '#3a3836', roughness: .6}), stoneM = MAT({color: '#8a867e', roughness: .9}), slabM = MAT({color: '#e6e3dc'});
  const bronzeM = MAT({color: '#5b4a38', roughness: .45, metalness: .5}), louM = MAT({color: '#3e3228', roughness: .6}), woodM = MAT({color: '#7a5a3e', roughness: .8}), deckM = MAT({map: (() => {const [c, q] = ctx.cv(128, 128); q.fillStyle = '#8a6646'; q.fillRect(0, 0, 128, 128); for (let x = 0; x < 128; x += 16) {q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(x, 0, 2, 128); q.fillStyle = `rgba(255,220,180,${Math.random() * .12})`; q.fillRect(x + 2, 0, 14, 128);} const t = ctx.ctex(c, true); t.repeat.set(1, 1); return t;})()});
  const railM = MAT({color: '#a9c4cf', transparent: true, opacity: .32, roughness: .1, depthWrite: false}), hedgeM = MAT({color: '#3f6a34'}), hedge2M = MAT({color: '#4d7a3c'}), lawnM = MAT({color: '#6f9a4a', roughness: .95});
  const pathM = MAT({color: '#cfc8ba'}), driveM = MAT({color: '#a8a49c'}), waterM = MAT({color: '#3e6a78', roughness: .1, metalness: .2}), fenceM = MAT({color: '#2e2c2a', roughness: .5, metalness: .4});

  // ---- 外壳工具：组原点在楼的西南角地面，组内坐标 (u, y, −v) ----
  function mkBox(grp, u0, u1, y0, y1, v0, v1, mats, yb = null) {const geo = new T.BoxGeometry(u1 - u0, y1 - y0, v1 - v0), um = (u0 + u1) / 2, ym = (y0 + y1) / 2, vm = (v0 + v1) / 2;
    if (yb !== null) {const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
      for (let i = 0; i < P.count; i++) {const x = P.getX(i) + um, y = P.getY(i) + ym, z = -(P.getZ(i)) + vm; if (Math.abs(N.getZ(i)) > .5) U.setXY(i, x, y - yb); else if (Math.abs(N.getX(i)) > .5) U.setXY(i, z, y - yb); else U.setXY(i, x, z);}}
    const m = new T.Mesh(geo, mats); m.position.set(um, ym, -vm); m.castShadow = true; m.receiveShadow = true; grp.add(m); return m;}
  // 四坡屋顶：屋脊顺长边；每个三角面法线朝外；底下一块檐口吊顶
  function hip(grp, u0, v0, u1, v1, yb, rh, rm = roofM) {const along = v1 - v0 >= u1 - u0, P = [], um = (u0 + u1) / 2, vm = (v0 + v1) / 2, cy = yb + rh * .3;
    const A = [u0, yb, v0], Bc = [u1, yb, v0], C = [u1, yb, v1], Dd = [u0, yb, v1];
    const R0 = along ? [um, yb + rh, v0 + (u1 - u0) / 2] : [u0 + (v1 - v0) / 2, yb + rh, vm], R1 = along ? [um, yb + rh, v1 - (u1 - u0) / 2] : [u1 - (v1 - v0) / 2, yb + rh, vm];
    const tri = (a, b, c) => {const pa = [a[0], a[1], -a[2]], pb = [b[0], b[1], -b[2]], pc = [c[0], c[1], -c[2]];
      const e1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], e2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const cx = (pa[0] + pb[0] + pc[0]) / 3 - um, cyy = (pa[1] + pb[1] + pc[1]) / 3 - cy, cz = (pa[2] + pb[2] + pc[2]) / 3 + vm; if (n[0] * cx + n[1] * cyy + n[2] * cz < 0) P.push(...pa, ...pc, ...pb); else P.push(...pa, ...pb, ...pc);};
    if (along) {tri(A, Dd, R1); tri(A, R1, R0); tri(C, Bc, R0); tri(C, R0, R1); tri(Bc, A, R0); tri(Dd, C, R1);} else {tri(A, Bc, R1); tri(A, R1, R0); tri(C, Dd, R0); tri(C, R0, R1); tri(Dd, A, R0); tri(Bc, C, R1);}
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const uv = []; for (let i = 0; i < P.length; i += 3) uv.push(P[i] - P[i + 2], P[i + 1] * 1.7); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const m = new T.Mesh(geo, rm); m.castShadow = true; grp.add(m);
    const s = new T.Mesh(new T.PlaneGeometry(u1 - u0, v1 - v0), soffitM); s.rotation.x = Math.PI / 2; s.position.set(um, yb - .01, -vm); grp.add(s);
    for (const [a0, a1, b0, b1] of [[u0, u1, v0 - .04, v0 + .04], [u0, u1, v1 - .04, v1 + .04], [u0 - .04, u0 + .04, v0, v1], [u1 - .04, u1 + .04, v0, v1]]) mkBox(grp, a0, a1, yb - .22, yb + .02, b0, b1, fasciaM);}
  const fl = {};   // 三层室内（买下 / 参观都在这）
  // 一栋别墅的外壳：占位盒（室内没搭的时候顶上）、勒脚、屋顶、挑檐、阳台、露台栏杆、花架、百叶。main = 自己那栋
  function villaShell(grp, main, rm = roofM) {const FACE = k => [FM[k + 'E'], FM[k + 'W'], plainM, plainM, FM[k + 'S'], FM[k + 'N']];
    mkBox(grp, -.12, W + .12, -.4, y1, -.12, D + .12, stoneM);
    const ph = [mkBox(grp, 0, W, y1, y2, 0, D, FACE(1), y1), mkBox(grp, 0, W, y2, y3, 0, D, FACE(2), y2), mkBox(grp, UB, W, y3, yr, 0, D, FACE(3), y3)];
    mkBox(grp, -.35, UB, y3 - .25, y3 + .05, -.35, D + .35, slabM); mkBox(grp, UB, W + .35, y2 - .02, y2 + .18, -.25, 0, slabM);   // 2F 屋面（露台）挑出的白色檐板；2F 楼板线
    hip(grp, UB - .9, -.9, W + .9, D + .9, yr, 2.3, rm);
    // 露台：玻璃栏杆 + 深色扶手、深色木花架
    for (const [a0, a1, b0, b1] of [[-.3, UB, -.3, -.24], [-.3, UB, D + .24, D + .3], [-.3, -.24, -.3, D + .3]]) {mkBox(grp, a0, a1, y3 + .05, y3 + 1.1, b0, b1, railM); mkBox(grp, Math.min(a0, a1) - .02, Math.max(a0, a1) + .02, y3 + 1.1, y3 + 1.15, b0 - .02, b1 + .02, fasciaM);}
    for (const [u, v] of [[.4, 5.2], [.4, 10.4], [4.0, 5.2], [4.0, 10.4]]) mkBox(grp, u - .09, u + .09, y3 + .05, y3 + 2.7, v - .09, v + .09, woodM);
    for (const v of [5.2, 10.4]) mkBox(grp, .2, 4.2, y3 + 2.6, y3 + 2.8, v - .08, v + .08, woodM); for (let u = .4; u <= 4.0; u += .45) mkBox(grp, u - .04, u + .04, y3 + 2.8, y3 + 2.92, 4.9, 10.7, woodM);
    // 2F 主卧南阳台：楼板、玻璃栏板、深色扶手
    mkBox(grp, 9.2, W, y2 - .2, y2 + .02, -1.4, 0, slabM); mkBox(grp, 9.2, W, y2 + .02, y2 + 1.05, -1.42, -1.38, railM); mkBox(grp, 9.18, W + .02, y2 + 1.05, y2 + 1.1, -1.44, -1.36, fasciaM);
    for (const u of [9.2, W]) mkBox(grp, u - .02, u + .02, y2 + .02, y2 + 1.05, -1.4, 0, railM);
    // 正门雨棚（深色悬挑板）、门廊石台阶
    mkBox(grp, 6.6, 9.4, y1 + 2.75, y1 + 2.9, -1.9, 0, fasciaM); mkBox(grp, 6.6, 9.4, -.2, y1, -1.6, 0, stoneM); mkBox(grp, 6.9, 9.1, -.2, y1 * .5, -2.0, -1.6, stoneM);
    // 百叶格栅（2F 门厅上面的窗、2F 东面主卧窗、3F 影音室窗）：窗外面一层深色竖向格栅
    const louver = (u0, u1, yb, yt, v, alongU) => {for (let k = 0; ; k++) {const p = u0 + .06 + k * .14; if (p > u1 - .03) break; if (alongU) mkBox(grp, p - .025, p + .025, yb, yt, v - .2, v - .06, louM); else mkBox(grp, v + .06, v + .2, yb, yt, p - .025, p + .025, louM);}
      if (alongU) {mkBox(grp, u0, u1, yt, yt + .06, v - .24, v - .02, louM); mkBox(grp, u0, u1, yb - .06, yb, v - .24, v - .02, louM);} else {mkBox(grp, v + .02, v + .24, yt, yt + .06, u0, u1, louM); mkBox(grp, v + .02, v + .24, yb - .06, yb, u0, u1, louM);}};
    louver(7.2, 8.8, y2 + .9, y2 + 2.6, 0, true); louver(10.0, 12.2, y3 + .9, y3 + 2.4, 0, true); louver(2.0, 4.4, y2 + .9, y2 + 2.6, W, false);
    // 古铜色竖向装饰线条（南立面两层玻璃两边、楼角）
    for (const u of [.25, 6.55]) mkBox(grp, u - .06, u + .06, y1, y3 - .25, -.08, 0, bronzeM);
    return ph;}

  // ---- 自己那栋 ----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; scene.add(shell);
  const ph = villaShell(shell, true);
  const B = (u0, u1, y0, y1_, v0, v1, m) => mkBox(shell, u0, u1, y0, y1_, v0, v1, m);
  // 院子：草坪、石板路、车道、锦鲤池、方块绿篱、鸡蛋花树和棕榈、后院木平台、烧烤台；围墙 + 黑色铁栅栏，南面留人行门和车道门
  const PU = [-4, 17], PV = [-9, 18];
  {const lawn = new T.Mesh(new T.PlaneGeometry(PU[1] - PU[0], PV[1] - PV[0]), lawnM); lawn.rotation.x = -Math.PI / 2; lawn.position.set((PU[0] + PU[1]) / 2, .03, -(PV[0] + PV[1]) / 2); lawn.receiveShadow = true; shell.add(lawn);}
  B(9.5, 12.7, 0, .06, PV[0], 0, driveM);
  for (let v = PV[0] + .4; v < -2.0; v += .9) B(7.4, 8.6, 0, .07, v, v + .65, pathM);
  B(.6, 5.4, 0, .25, -6.6, -2.6, stoneM); {const w = new T.Mesh(new T.PlaneGeometry(4.4, 3.6), waterM); w.rotation.x = -Math.PI / 2; w.position.set(3.0, .2, 4.6); shell.add(w);}
  for (const [u, v, c] of [[2.0, -4.2, '#e8742e'], [3.6, -5.0, '#f2f0ea'], [4.2, -3.6, '#e8742e']]) {const k = new T.Mesh(new T.SphereGeometry(.12, 8, 6), MAT({color: c})); k.scale.set(1.6, .4, .7); k.position.set(u, .17, -v); shell.add(k);}
  const LOW = [[.6, 5.4, -6.6, -2.6]], hedge = (u0, u1, v0, v1, h, m = hedgeM) => {LOW.push([u0, u1, v0, v1]); return B(u0, u1, 0, h, v0, v1, m);};
  hedge(PU[0] + .3, 7.0, PV[0] + .3, PV[0] + .9, 1.1); hedge(13.2, PU[1] - .3, PV[0] + .3, PV[0] + .9, 1.1); hedge(PU[0] + .3, PU[0] + .9, PV[0] + .9, PV[1] - .3, 1.3); hedge(PU[1] - .9, PU[1] - .3, PV[0] + .9, PV[1] - .3, 1.3);
  hedge(PU[0] + .9, PU[1] - .9, PV[1] - .9, PV[1] - .3, 1.3); for (const [u, v] of [[-.6, -1.2], [6.2, -1.2], [-.6, -6], [6.2, -6.2], [13.6, -2], [13.6, -6]]) hedge(u - .45, u + .45, v - .45, v + .45, .9, hedge2M);
  const trunkM = MAT({color: '#6a5a48'}), palmM = MAT({color: '#4f7a3a'}), leafM = MAT({color: '#4a7a3c'}), flowerM = MAT({color: '#f6efe0'});
  const tree = (u, v, s = 1, palm = false, grp = shell) => {mkBox(grp, u - .12 * s, u + .12 * s, 0, 2.6 * s, v - .12 * s, v + .12 * s, trunkM); const shell_ = grp;
    if (palm) {for (let i = 0; i < 7; i++) {const a = i / 7 * 6.283, l = new T.Mesh(new T.BoxGeometry(2.2 * s, .06, .5 * s), palmM); l.position.set(u + Math.cos(a) * s, 2.6 * s, -(v + Math.sin(a) * s)); l.rotation.y = -a; l.rotation.z = -.35; shell_.add(l);} return;}
    for (const [dx, dy, dz, r] of [[0, 2.9, 0, 1.2], [.7, 2.6, .3, .8], [-.6, 2.7, -.4, .85]]) {const s2 = new T.Mesh(new T.SphereGeometry(r * s, 10, 8), leafM); s2.scale.y = .75; s2.position.set(u + dx * s, dy * s, -(v + dz * s)); s2.castShadow = true; shell_.add(s2);}
    for (let i = 0; i < 6; i++) {const f = new T.Mesh(new T.SphereGeometry(.12 * s, 6, 5), flowerM); f.position.set(u + (Math.random() - .5) * 2 * s, (2.9 + Math.random() * .6) * s, -(v + (Math.random() - .5) * 2 * s)); shell_.add(f);}};
  tree(-2.4, -3.5, 1.1); tree(15.4, 8.0, 1.0, true); tree(-2.4, 14.5, 1.2); tree(14.8, -6.5, .9, true); tree(15.3, 15.5, 1.0);
  B(0, 9.2, 0, y1, D, D + 3.0, deckM); B(.6, 8.6, 0, y1 * .5, D + 3.0, D + 3.4, deckM);   // 后院木平台（和室内地坪齐平）+ 一级台阶
  // 围墙：灰石矮墙 + 黑色铁栅栏；南面人行门 7.4～8.6、车道门 9.5～12.7 敞着
  const fenceSegs = [[PU[0], 7.4, PV[0], PV[0]], [8.6, 9.5, PV[0], PV[0]], [12.7, PU[1], PV[0], PV[0]], [PU[0], PU[1], PV[1], PV[1]], [PU[0], PU[0], PV[0], PV[1]], [PU[1], PU[1], PV[0], PV[1]]];
  for (const [a0, a1, b0, b1] of fenceSegs) {const au = b0 === b1; if (au) {B(a0, a1, 0, .5, b0 - .15, b0 + .15, stoneM); B(a0, a1, 1.55, 1.62, b0 - .04, b0 + .04, fenceM); for (let p = a0 + .1; p < a1; p += .16) B(p - .015, p + .015, .5, 1.6, b0 - .015, b0 + .015, fenceM);}
    else {B(a0 - .15, a0 + .15, 0, .5, b0, b1, stoneM); B(a0 - .04, a0 + .04, 1.55, 1.62, b0, b1, fenceM); for (let p = b0 + .1; p < b1; p += .16) B(a0 - .015, a0 + .015, .5, 1.6, p - .015, p + .015, fenceM);}}
  for (const u of [7.4, 8.6, 9.5, 12.7]) B(u - .2, u + .2, 0, 1.9, PV[0] - .2, PV[0] + .2, stoneM);
  {const sg = new T.Mesh(new T.PlaneGeometry(1.0, .3), MAT({map: (() => {const [c, q] = ctx.cv(256, 80); q.fillStyle = '#2e2c2a'; q.fillRect(0, 0, 256, 80); q.fillStyle = '#d8c08a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.fillText('巴厘香墅 · 18', 128, 42); return ctx.ctex(c, true);})()}));
    B(6.0, 7.4, 0, 1.9, PV[0] - .22, PV[0] + .22, stoneM); sg.position.set(6.7, 1.35, -(PV[0] - .23)); shell.add(sg);}
  // 烧烤台、户外餐桌（后院）
  B(7.4, 8.8, y1, y1 + .9, D + 2.2, D + 2.8, MAT({color: '#6a6660'})); B(7.5, 8.7, y1 + .9, y1 + .95, D + 2.25, D + 2.75, MAT({color: '#2a2a2a'})); B(8.0, 8.6, y1 + .95, y1 + 1.15, D + 2.3, D + 2.7, MAT({color: '#3a3a3a'}));
  B(2.2, 4.4, y1 + .72, y1 + .78, D + 1.0, D + 2.2, woodM); for (const [u, v] of [[2.3, D + 1.1], [4.3, D + 1.1], [2.3, D + 2.1], [4.3, D + 2.1]]) B(u - .04, u + .04, y1, y1 + .72, v - .04, v + .04, woodM);
  {const um = MAT({color: '#ece6da', side: T.DoubleSide}); const c = new T.Mesh(new T.ConeGeometry(1.5, .5, 8, 1, true), um); c.position.set(3.3, y1 + 2.4, -(D + 1.6)); shell.add(c); B(3.27, 3.33, y1, y1 + 2.4, D + 1.57, D + 1.63, fenceM);}

  // ---- 小区：同款 / 相近的独栋排三排（只有外壳），小区内路、草坪、绿篱、树；合并成几块网格省 draw call ----
  const est = new T.Group(); est.position.set(SITE.x, g0, SITE.z); est.rotation.y = SITE.a; scene.add(est);
  const roof2M = MAT({map: roofM.map, color: '#b8a898', roughness: .7}), roadM = MAT({color: '#5e6062', roughness: .9}), curbM = MAT({color: '#c9c4ba'});
  const NB = [[-21, 1], [24, -1], [45, 0], [-21, 30], [3, 31], [26, 30], [49, 31], [72, 30], [3, 60], [26, 61], [49, 60], [72, 61]], facades = [];
  NB.forEach(([du, dv], i) => {const ng = ctx.ground(...L2W(du + W / 2, dv + D / 2)), grp = new T.Group(); grp.position.set(du, ng - g0, -dv); est.add(grp);
    facades.push(...villaShell(grp, false, i % 3 === 1 ? roof2M : roofM));
    const lawn = new T.Mesh(new T.PlaneGeometry(W + 6, D + 10), lawnM); lawn.rotation.x = -Math.PI / 2; lawn.position.set(W / 2, .03, -(D / 2)); grp.add(lawn);
    for (const [a0, a1, b0, b1] of [[-3, 7.0, -5, -4.6], [13.2, W + 3, -5, -4.6], [-3, -2.6, -5, D + 5], [W + 2.6, W + 3, -5, D + 5], [-3, W + 3, D + 4.6, D + 5]]) mkBox(grp, a0, a1, 0, 1.2, b0, b1, hedgeM);
    mkBox(grp, 9.5, 12.7, 0, .06, -5, 0, driveM); for (let v = -4.6; v < -1.8; v += .9) mkBox(grp, 7.4, 8.6, 0, .07, v, v + .65, pathM);
    for (const [u, v] of [[-.6, -1.2], [6.2, -1.2]]) mkBox(grp, u - .45, u + .45, 0, .9, v - .45, v + .45, hedge2M);
    tree(i % 2 ? -1.6 : W + 1.6, i % 2 ? -2.6 : D + 2.5, .9 + (i % 3) * .1, i % 4 === 2, grp);
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < ng - 2 || y > ng + yr + 3) return false; const [u, v] = W2L(x, z); return u - du > -.2 && u - du < W + .2 && v - dv > -.2 && v - dv < D + .2;});});
  // 小区内路：每排房子南面一条东西向的路，东头一条南北向的路连起来；路边一排小树
  for (const [v0, v1] of [[-16, -10], [19.5, 24.5], [48, 54]]) {mkBox(est, -26, 93, 0, .05, v0, v1, roadM); for (const v of [v0 - .3, v1]) mkBox(est, -26, 93, 0, .12, v, v + .3, curbM);}
  mkBox(est, 88.5, 93, 0, .05, -16, 75, roadM);   // 东头一条南北向的路把三条连起来（西头紧挨着真高楼，不开路）
  for (let u = -18; u < 88; u += 14) {tree(u, -17.3, .75, false, est); tree(u + 7, 18.6, .7, u % 28 === 10, est);}
  {const lawn = new T.Mesh(new T.PlaneGeometry(130, 95), lawnM); lawn.rotation.x = -Math.PI / 2; lawn.position.set(29, .015, -29); lawn.receiveShadow = true; est.add(lawn);}
  // 北边、西边靠真高楼那一侧种一排 8～12 米的大榕树 / 樟树，把高楼底部挡一挡（总策划 v691 验收意见）
  {const tk = MAT({color: '#5a4a3a'}), lf = [MAT({color: '#3b6532'}), MAT({color: '#466f38'}), MAT({color: '#527a3e'})];
    const big = (u, v, i) => {const h = 8 + (i * 37 % 5), r = 2.6 + (i * 13 % 3) * .4; mkBox(est, u - .3, u + .3, 0, h * .5, v - .3, v + .3, tk);
      for (const [dx, dy, dz, k] of [[0, .78, 0, 1], [r * .55, .62, .3, .75], [-r * .5, .66, -.4, .8], [.2, .6, r * .5, .7], [-.3, .9, -.2, .6]]) {const m = new T.Mesh(new T.SphereGeometry(r * k, 10, 8), lf[(i + Math.round(k * 10)) % 3]); m.scale.y = .8; m.position.set(u + dx, h * dy, -(v + dz)); est.add(m);}};
    let i = 0; for (let u = -27; u <= 92; u += 5.5) big(u, 79.5 + (i % 2) * 1.2, i++);   // 北边一排
    for (let v = -12; v <= 76; v += 5.5) big(-27.4 - (i % 2) * .8, v, i++);}   // 西边一排

  // 合并：同一种材质的零件并成一块（立面占位盒是多材质，留着单独画）
  {est.updateMatrixWorld(true); const inv = est.matrixWorld.clone().invert(), bk = new Map(), kill = [], keep = new Set(facades);
    est.traverse(o => {if (!o.isMesh || keep.has(o) || Array.isArray(o.material)) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); g.clearGroups(); if (!bk.has(o.material)) bk.set(o.material, []); bk.get(o.material).push(g); kill.push(o);});
    for (const o of kill) o.parent.remove(o);
    for (const [m, a] of bk) {const me = new T.Mesh(mergeGeometries(a), m); me.castShadow = m !== lawnM && m !== roadM; me.receiveShadow = true; est.add(me);}}

  // ---- 夜里窗户灯（自己那栋买了以后天黑必亮）----
  const addWL = (WL, k, s, yb, own, ox = 0, oz = 0) => {for (const [a, b, y0, y1_, kind] of WIN[k][s]) {if (kind === 'gdoor' || kind === 'fdoor') continue; const off = own ? .1 : .03, y = yb + (y0 + y1_) / 2, w = b - a - .04, h = y1_ - y0 - .04, kk = own ? 'own' : 'win';
    if (s === 'S') WL.push({x: ox + (a + b) / 2, y, z: oz + off, ry: 0, w, h, k: kk}); else if (s === 'N') WL.push({x: ox + (a + b) / 2, y, z: oz - (D + off), ry: Math.PI, w, h, k: kk});
    else if (s === 'W') WL.push({x: ox + (k === 3 ? UB : 0) - off, y, z: oz - (a + b) / 2, ry: -Math.PI / 2, w, h, k: kk}); else WL.push({x: ox + W + off, y, z: oz - (a + b) / 2, ry: Math.PI / 2, w, h, k: kk});}};
  const WL = []; for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) addWL(WL, k, s, {1: y1, 2: y2, 3: y3}[k], true);
  makeWinLights(ctx, shell, WL, {id: 'taiwan', seed: 18, hide: () => {const P = ctx.__P; return !!(P && Object.values(fl).some(f => f && f.built() && f.inside(P.x, P.z, P.y)));}});
  {const L = []; for (const [du, dv] of NB) for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) addWL(L, k, s, {1: y1, 2: y2, 3: y3}[k], false, du, -dv); makeWinLights(ctx, est, L, {seed: 7});}
  // 夜灯（v692）：每栋门廊雨棚下一盏筒灯 + 门边壁灯、院子两盏矮灯（照车道和草坪）、三条小区路北边一排路灯、东头南北路一排路灯
  {const Y = []; const villa = (du, dv, gy) => {Y.push({u: du + 8, v: dv - 1, y: gy + y1 + 2.7, gy, k: 'down'}, {u: du + 6.45, v: dv - .06, y: gy + y1 + 2.0, gy, k: 'wall'}, {u: du + 2.5, v: dv - 3.2, y: gy, gy, k: 'garden'}, {u: du + 11.8, v: dv - 3.2, y: gy, gy, k: 'garden'});};
    villa(0, 0, 0); for (const [du, dv] of NB) villa(du, dv, ctx.ground(...L2W(du + W / 2, dv + D / 2)) - g0);
    for (const [, v1] of [[-16, -10], [19.5, 24.5], [48, 54]]) for (let u = -20; u <= 86; u += 17.5) Y.push({u, v: v1 + .9, k: 'post'});
    for (let v = -6; v <= 72; v += 17) Y.push({u: 94, v, k: 'post'});
    makeYardLights(ctx, est, Y, {patch: [est, shell]});}

  // ---- 外壳碰撞：楼身挡人（室内搭好以后让给室内）；围墙挡人，南面两个门敞着 ----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + yr + 3) return false; const [u, v] = W2L(x, z);
    if (u > -.15 && u < W + .15 && v > -.15 && v < D + .15) {if (y > g0 + y3 - .5 && u < UB) return false; for (const k in fl) if (fl[k] && fl[k].built() && fl[k].inside(x, z, y)) return false; return true;}
    if (y > g0 + 2.2) return false; for (const [a0, a1, b0, b1] of LOW) if (u > a0 - .1 && u < a1 + .1 && v > b0 - .1 && v < b1 + .1) return true;
    for (const [a0, a1, b0, b1] of fenceSegs) {if (b0 === b1) {if (Math.abs(v - b0) < .25 && u > a0 - .2 && u < a1 + .2) return true;} else if (Math.abs(u - a0) < .25 && v > b0 - .2 && v < b1 + .2) return true;}
    return false;});

  // ---- 三层室内 ----
  const STY = {paint: '#f2f0ea', frame: '#5b4a38', door: '#5a4432', doorFrame: '#4a382a', sill: '#e2ddd3', wallTile: '#e6e2da', skirting: '#5a4432', age: .01, rod: '#3a3836'};
  const mk = (k, Y, H, bb, build) => fl[k] = makeFlat(ctx, {id: k === 1 ? 'taiwan' : 'taiwan_' + k + 'f', home: 'taiwan', name: '台湾山庄 · 巴厘香墅' + (k === 1 ? '' : ` ${k} 楼`), O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y}, W, D, H, bb, style: STY, build});
  const ensureAll = () => {for (const k in fl) fl[k].ensure();};
  // 楼梯：门厅北边 u 6.8～9.2 × v 4.8～8.6 的 U 形双跑（东跑上到中间平台，西跑折回来到上一层）；h = 层高
  function stairs(f, h, top = true) {const {B: b} = f, half = h / 2, n = 11, run = 2.8 / n, RIS = '#f2f0ea', TRD = '#5a4432';
    for (let i = 0; i < n; i++) {const v0 = 4.8 + i * run, t = (i + 1) * half / n; b(8.1, 9.2, 0, t - .04, v0, v0 + run, RIS); b(8.1, 9.2, t - .04, t, v0 - .02, v0 + run, TRD);}
    b(6.8, 9.2, half - .2, half - .04, 7.6, 8.6, RIS); b(6.8, 9.2, half - .04, half, 7.6, 8.6, TRD); b(7.9, 8.1, 0, half + 1.0, 4.8, 8.6, RIS);
    if (top) for (let i = 0; i < n; i++) {const v1 = 7.6 - i * run, t = half + (i + 1) * half / n; b(6.8, 7.9, t - .22, t - .04, v1 - run, v1, RIS); b(6.8, 7.9, t - .04, t, v1 - run - .02, v1, TRD);}
    b(7.95, 8.05, half + 1.0, half + 1.05, 4.8, 8.6, '#3a3836');}
  const slide = (f, a0, a1, c, alongU, h = 2.4) => {const {B: b} = f, gm = f.glassM, m = (a0 + a1) / 2; for (const [p0, p1, q] of [[a0, m + .05, -.03], [m - .05 + (a1 - m) * .55, a1, .03]]) {
    const R = (x0, x1, y0, y1_, w0, w1, col) => alongU ? b(x0, x1, y0, y1_, c + w0, c + w1, col) : b(c + w0, c + w1, y0, y1_, x0, x1, col);
    R(p0, p1, .02, h - .02, q - .008, q + .008, gm); R(p0, p0 + .05, .02, h - .02, q - .02, q + .02, '#5b4a38'); R(p1 - .05, p1, .02, h - .02, q - .02, q + .02, '#5b4a38'); R(p0, p1, h - .07, h - .02, q - .02, q + .02, '#5b4a38');}};
  const extW = (f, k, h) => {const ops = s => WIN[k][s].map(([a, b, y0, y1_, kind]) => [a, b, y0, y1_, kind === 'lou' ? 'win' : kind === 'fdoor' || kind === 'gdoor' ? 'door' : kind]), o = (s, extra = {}) => Object.assign({t: .24, h, out: s, outer: FM[k + s]}, extra);
    return {S: (u0, u1) => f.wall(u0, 0, u1, 0, ops('S').filter(x => x[0] >= u0 && x[1] <= u1), o('S')), N: (u0, u1) => f.wall(u0, D, u1, D, ops('N').filter(x => x[0] >= u0 && x[1] <= u1), o('N')),
      W: (u, v0, v1) => f.wall(u, v0, u, v1, ops('W').filter(x => x[0] >= v0 && x[1] <= v1), o('W')), E: (v0, v1) => f.wall(W, v0, W, v1, ops('E').filter(x => x[0] >= v0 && x[1] <= v1), o('E'))};};
  const P_ = () => ctx.__P;
  function goFloor(k, u, v, fu, fv, msg) {const P = P_(); if (!P) return; ensureAll(); const Y = {1: Y1, 2: Y2, 3: Y3}[k];
    fl[1].cut(msg, '', () => {const [x, z] = L2W(u, v), [tx, tz] = L2W(fu, fv); P.x = x; P.z = z; P.y = Y; P.vy = 0; P.yaw = Math.atan2(tx - x, tz - z); P.pitch = 0;}, null, 900);}
  const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
  const rug = (f, u, v, w, d, c1, c2) => {const t = f.tex(256, Math.round(256 * d / w), (q, ww, hh) => {q.fillStyle = c1; q.fillRect(0, 0, ww, hh); q.strokeStyle = c2; q.lineWidth = 8; q.strokeRect(14, 14, ww - 28, hh - 28); q.lineWidth = 2; q.strokeRect(28, 28, ww - 56, hh - 56);
    for (let i = 0; i < 300; i++) {q.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; q.fillRect(Math.random() * ww, Math.random() * hh, 3, 3);}}); const o = f.one(new T.PlaneGeometry(w, d), f.TM(t, {r: .95}), u, .012, v); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;};
  const STONE = ['#e8e4dc', '#cfc8bc'], WOOD = ['#6e5038', '#5a4030', 1.2], BATH = ['#d6d2cb', '#a29e96', .6], KT = ['#e2e0dc', '#aaa7a0', .6], GAR = ['#b4b0a8', '#8a8780', .6];

  // ===== 1F：客厅（挑高）、门厅、餐厅、厨房、后厅、客房套间、车库 =====
  mk(1, Y1, 3.2, [-.3, -1.8, W + .3, D + 3.5], f => {
    const {B: b, Cy, floor, ceiling, wall, tiles, picture, lamp, panel, pool, addWalk, addSolid, addIA, KIT, fr} = f, X = extW(f, 1, F1);
    floor(0, 0, UB, 6.6, 'stone', STONE); floor(0, 6.6, 3.8, D, 'stone', STONE); floor(UB, 0, 9.2, 4.8, 'stone', STONE); floor(UB, 8.6, 9.2, D, 'stone', STONE); floor(6.6, -1.6, 9.4, 0, 'stone', ['#cfc8ba', '#a8a092'], .0);
    floor(3.8, 6.6, UB, D, 'tile', KT); floor(9.2, 6.0, W, 9.0, 'wood', WOOD); floor(9.2, 9.0, 11.2, D, 'wood', WOOD); floor(11.2, 9.0, W, D, 'tile', BATH); floor(9.2, 0, W, 6.0, 'tile', GAR);
    ceiling(0, 0, UB, 3.6, '#f2f0ea', F1 + F2 - .05); ceiling(0, 3.6, UB, D); ceiling(UB, 0, 9.2, 4.8); ceiling(UB, 8.6, 9.2, D); ceiling(9.2, 0, W, D);
    for (const r of [[0, 0, UB, 6.6], [0, 6.6, 3.8, D], [3.8, 6.6, UB, D], [UB, 0, 9.2, 4.8], [UB, 8.6, 9.2, D], [9.2, 0, W, 6.0], [9.2, 6.0, W, D], [6.6, -1.6, 9.4, 0], [0, D, 9.2, D + 3.0]]) addWalk(...r);
    // 外墙：客厅南面、西面两层通高（1F 这层只到 2F 楼板，2F 再接一段）
    X.S(0, UB); X.S(UB, 9.2); X.S(9.2, W); X.N(0, W); X.W(0, 0, 3.6); X.W(0, 3.6, D); X.E(0, D);
    slide(f, .8, 3.2, D, true, 2.6); slide(f, 7.4, 8.4, D, true, 2.3);
    // 内墙
    wall(UB, 4.8, UB, D, [[9.4, 10.2, 0, 2.1, 'door', 1]]); wall(UB, 8.6, 9.2, 8.6); wall(9.2, 0, 9.2, 6.0, [[1.4, 2.2, 0, 2.1, 'door', 1]]); wall(9.2, 6.0, 9.2, D, [[9.4, 10.2, 0, 2.1, 'door', 1]]); wall(9.2, 6.0, W, 6.0);
    wall(11.2, 9.0, W, 9.0); wall(11.2, 9.0, 11.2, D, [[9.3, 10.1, 0, 2.1, 'door', -1]]); wall(3.8, 6.6, UB, 6.6, [[4.9, 6.1, 0, 2.2, 'door']]); wall(3.8, 6.6, 3.8, D, [[7.4, 8.8, 0, 2.2, 'door']]);
    slide(f, 4.9, 6.1, 6.6, true, 2.2); slide(f, 7.4, 8.8, 3.8, false, 2.2);
    b(UB - .06, UB, 3.2, F1, 0, 4.8, '#f2f0ea'); b(0, UB, 3.2, F1, 3.54, 3.6, '#f2f0ea');   // 2F 楼板边（从客厅往上看）
    // 楼梯 + 楼梯间挡人
    stairs(f, F1); addSolid(UB, 4.8, 9.2, 8.6, 0, 3.2);
    tiles(11.25, 9.05, 11.25, D - .15, 0, 2.4, 'E', 0); tiles(W - .15, 9.05, W - .15, D - .15, 0, 2.4, 'W', 0); tiles(11.25, D - .15, W - .15, D - .15, 0, 2.4, 'S', 0); tiles(3.9, D - .15, UB - .1, D - .15, .85, 1.5, 'S', 0); tiles(UB - .1, 7.0, UB - .1, 9.3, .85, 1.5, 'W', 0);
    // 正门：深色木门（指纹锁），合页在西边，往屋里开
    const dg = new T.Group(); dg.position.set(7.4, 0, 0); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 256); q.fillStyle = '#4a3624'; q.fillRect(0, 0, 128, 256); q.strokeStyle = '#2e2218'; q.lineWidth = 2; for (let x = 6; x < 128; x += 9) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x, 256); q.stroke();}
      q.fillStyle = '#b9a27a'; q.fillRect(104, 100, 8, 56); q.fillStyle = '#1a1c1e'; q.fillRect(98, 160, 20, 34); q.fillStyle = '#4ab0e0'; q.fillRect(102, 168, 12, 3); return ctx.ctex(c, false);})(), roughness: .55}); dm.userData.toy = true;
    const leaf = new T.Mesh(new T.BoxGeometry(1.2, 2.38, .07), dm); leaf.position.set(.6, 1.19, 0); dg.add(leaf);
    let open = false, ang = 0; (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y1) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > 7.4 && u < 8.6 && v > -.15 && v < .15;});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: 8.0, v: -.6, r: 1.0, label: () => open ? ['关门', '巴厘香墅 18 号'] : ['开门', '巴厘香墅 18 号 · 指纹锁'], act: () => {open = !open; toast(open ? '开门' : '关门', '台湾山庄 · 巴厘香墅');}});
    // 车库门（关着）+ 一辆深色轿车
    b(9.7, 12.5, 0, 2.5, .02, .1, '#6a6c6e'); for (let y = .45; y < 2.5; y += .5) b(9.7, 12.5, y, y + .03, .1, .11, '#55575a'); addSolid(9.7, -.1, 12.5, .12, 0, 2.5);
    b(10.15, 12.05, .28, .85, .9, 5.3, '#2c3440'); b(10.3, 11.9, .85, 1.32, 2.0, 4.1, '#1e2430'); b(10.32, 11.88, .87, 1.3, 1.98, 2.02, f.glassM); b(10.32, 11.88, .87, 1.3, 4.08, 4.12, f.glassM);
    for (const [u, v] of [[10.1, 1.6], [12.1, 1.6], [10.1, 4.5], [12.1, 4.5]]) b(u - .12, u + .12, 0, .62, v - .32, v + .32, '#1a1a1a'); for (const u of [10.35, 11.85]) b(u - .2, u + .2, .55, .7, .86, .9, '#f2f0d8'); addSolid(10.0, .9, 12.2, 5.3, 0, 1.3);
    FURN.bookshelf(fr(W - .05, 4.6, 'W'), {w: 1.6, h: 2.0, d: .4, c: '#8a8780'}); FURN.mopBucket(fr(9.6, 5.6, 'S'), 0, 0);
    addIA({id: 'car', u: 11.1, v: 5.6, r: .8, label: () => ['看看车', '车库 · 你的车停这儿'], act: () => toast('车库', '车停好了 · 出门按 3 叫车、4 骑电动车')});
    // ===== 客厅：挑高两层，南面整面玻璃对着前院；西墙电视，布艺沙发 + 两把单椅、茶台、地毯、大吊灯 =====
    FURN.tvStand(fr(.12, 3.6, 'E'), {w: 1.6, c: '#4a3a2c', h: .42, clutter: true}); b(.155, .2, 1.01, 1.89, 2.83, 4.37, '#141416'); f.addTV(.21, 3.6, 1.45, 1.52, .86, 'E');
    b(.12, .15, 0, 3.0, 2.6, 4.6, '#cdc5b6'); b(.12, .155, 0, 3.0, 2.55, 2.6, '#5a4432'); b(.12, .155, 0, 3.0, 4.6, 4.65, '#5a4432');   // 电视背景墙：米色石材 + 两条深色木收边
    FURN.sofa(fr(4.7, 3.6, 'W'), {w: 3.0, c: '#d8d2c6', leg: '#2a2a2a', d: .95, pil: ['#7a6a5a', '#b9a27a']}); FURN.teaTable(fr(3.35, 3.6, 'W'), {w: 1.3, d: .7, c: '#4a3a2c'});
    FURN.sofa(fr(2.6, 1.2, 'N'), {w: .9, c: '#6a5a4a', leg: '#2a2a2a', d: .85, pil: ['#e8dcc4', '#e8dcc4']}); FURN.sofa(fr(2.6, 6.0, 'S'), {w: .9, c: '#6a5a4a', leg: '#2a2a2a', d: .85, pil: ['#e8dcc4', '#e8dcc4']});
    rug(f, 2.9, 3.6, 3.0, 3.6, '#cfc6b4', '#6a5a4a'); FURN.floorLamp(fr(5.5, 5.9, 'S'), 0, 0, {c: '#5b4a38'});
    for (const [u, v, s] of [[.5, .5, 1.6], [6.2, .5, 1.4], [.5, 6.1, 1.1]]) FURN.plant(fr(u, v, 'N'), 0, 0, {s, pot: '#3a3836', leaf: '#3f6f3a'});
    Cy(3.4, 3.0, .01, 4.6, F1 + F2 - .05, '#2a2a2a', 4); Cy(3.4, 3.0, .7, 4.3, 4.6, '#e8dcc4', 24); Cy(3.4, 3.0, .66, 4.28, 4.3, f.lampM, 24); pool(3.4, 3.0, 3.0); lamp(3.4, 5.1, .3);
    addIA({id: 'tv', u: 3.9, v: 2.4, r: .8, label: () => [f.tvOn() ? '关电视' : '开电视', '客厅 75 寸电视'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 2.9, v: 2.4, r: .6, own: true, label: () => ['泡一壶功夫茶', '客厅茶台 · 铁观音 · 体力 +8'], act: () => KIT.tea([3.0, 3.6])});
    // 门厅：鞋柜、端景台 + 画、绿植
    {const sc = fr(9.15, 3.6, 'W'); FURN.counter(sc, {w: 1.8, d: .38, h: 1.0, body: '#5a4432', top: '#3a2e24'}); sc.C(.5, .2, .08, 1.0, 1.3, '#e8e4dc', 12); sc.S(.5, 1.38, .2, .1, '#e8c0a0', 1.3);}
    picture(9.14, 3.6, 1.8, 1.4, .8, 'W', (q, w, h) => {q.fillStyle = '#ece6da'; q.fillRect(0, 0, w, h); q.fillStyle = '#3a5a3a'; for (let i = 0; i < 9; i++) {q.beginPath(); q.ellipse(w * (.2 + i * .08), h * (.4 + (i % 3) * .12), w * .06, h * .2, .6, 0, 6.3); q.fill();} q.strokeStyle = '#5a4432'; q.lineWidth = 8; q.strokeRect(0, 0, w, h);});
    FURN.plant(fr(7.0, .45, 'N'), 0, 0, {s: 1.3, pot: '#3a3836'}); lamp(8.0, 2.4, .22); b(7.5, 8.5, 0, .01, .3, 1.0, '#4a4440');
    addIA({id: 'up', u: 8.65, v: 4.25, r: .7, label: () => ['上二楼', '楼梯'], act: () => goFloor(2, 7.35, 4.2, 7.35, 1.5, '🏠 上二楼')});
    // 餐厅：六人长桌、吊灯、北面推拉门出后院；酒柜
    {const dt = fr(2.35, 8.8, 'W'); FURN.table(dt, {w: 1.9, d: .95, c: '#4a3a2c', top: '#3a2e24'}); dt.C(0, .45, .05, .76, 1.0, '#e8e4dc', 10); dt.S(0, 1.05, .45, .1, '#e8a0a0', 1.3);}
    for (const [u, v, d] of [[1.1, 8.25, 'W'], [1.1, 9.35, 'W'], [2.65, 8.25, 'E'], [2.65, 9.35, 'E']]) FURN.chair(fr(u, v, d), 0, 0, '#d8d0c2');
    for (const v of [8.3, 9.3]) {Cy(1.9, v, .005, 1.95, 3.2, '#2a2a2a', 4); Cy(1.9, v, .2, 1.75, 1.95, '#2a2a2a', 16); Cy(1.9, v, .18, 1.74, 1.75, f.lampM, 16);} pool(1.9, 8.8, 2.0);
    FURN.wardrobe(fr(3.2, 6.66, 'N'), {w: 1.0, h: 2.0, d: .45, c: '#4a3a2c', mirror: false});
    // 厨房：北墙水槽、东墙燃气灶 + 油烟机、双开门冰箱、吊柜
    const k1 = fr(UB - .05, 8.2, 'W'); FURN.counter(k1, {w: 2.0, d: .6, body: '#f2f0ea', top: '#3a3a3a'}); FURN.stove(k1, 0, .3, {c: '#1e1e20'}); FURN.hood(k1, 0, {y: 1.55, w: .8, c: '#c8ccce'}); FURN.kettle(k1, .7, .3); FURN.condiments(k1, -.7, .45);
    const k2 = fr(5.2, D - .05, 'S'); FURN.counter(k2, {w: 2.6, d: .6, body: '#f2f0ea', top: '#3a3a3a'}); FURN.sink(k2, .2, .3); FURN.bowls(k2, .9, .35); FURN.board(k2, -.6, .3); FURN.riceCooker(k2, -1.0, .3);
    FURN.wallCab(fr(UB - .05, 8.2, 'W'), {w: 1.2, y0: 1.5, y1: 2.3, c: '#f2f0ea'}); FURN.fridge2(fr(4.3, 6.7, 'N'), {c: '#d8d6d0'}); lamp(5.3, 8.8, .22);
    addIA({id: 'fridge', u: 4.3, v: 7.9, r: .7, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶杨桃汁' : '拿瓶杨桃汁 · 体力 +10'], act: () => KIT.fridge({n: '冰箱里的冰镇杨桃汁', id: 'home_ytz', st: 12})});
    addIA({id: 'cook', u: 5.6, v: 8.4, r: .8, own: true, label: () => ['做饭', '燃气灶 · 炖姜母鸭或照菜谱做家常菜'], act: () => KIT.cook([6.45, 8.2], ['egg', 'greens', 'shrimp', 'clam', 'fish', 'noodle'], {n: '炖一锅姜母鸭', id: 'home_jmy', st: 30, d: '老姜、麻油炖的番鸭，满屋子香'})});
    // 后厅：洗衣机、杂物架、后门推拉门
    FURN.washer(fr(7.2, 8.65, 'N')); FURN.washer(fr(7.9, 8.65, 'N'), {c: '#d8dade'}); lamp(8.0, 9.8, .18);
    addIA({id: 'washer', u: 7.6, v: 9.6, r: .6, own: true, label: () => ['洗一桶衣服', '后厅 · 洗完直接烘干'], act: () => KIT.washer()});
    // 客房套间：1.5 米床、床头柜、衣柜、卫生间（淋浴、坐便、台盆）
    FURN.bed(fr(9.3, 7.6, 'E'), {w: 1.5, l: 2.0, wood: '#4a3a2c', sheet: '#e8e2d8', turn: '#8a7a66', head: '#5a4432', headH: 1.05, foot: false}); FURN.nightstand(fr(9.3, 6.55, 'E'), '#4a3a2c');
    FURN.wardrobe(fr(12.0, 6.06, 'N'), {w: 1.6, h: 2.3, d: .55, c: '#ece9e3', mirror: false}); lamp(10.6, 7.6, .24); lamp(12.1, 10.0, .14);
    FURN.toilet(fr(W - .05, 9.5, 'W'), {c: '#f8f8f6'}); FURN.vanity(fr(W - .05, 10.5, 'W'), {w: .7}); FURN.mirrorCab(fr(W - .05, 10.5, 'W'), {w: .6}); FURN.shower(fr(11.25, 10.5, 'E'), {curtain: null, w: .9, d: .9});
    addIA({id: 'bed3', u: 10.3, v: 8.9, r: .8, own: true, label: () => ['在客房睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'shower3', u: 12.1, v: 9.9, r: .6, own: true, label: () => ['冲个热水澡', '客卫 · 体力 +30'], act: () => KIT.shower([11.7, 10.5])});
    panel(UB + .05, 1.0, 1.35, 'E', 'sw', 3); panel(9.15, 6.8, 1.35, 'W', 'sw'); panel(.15, 6.3, .35, 'E', 'so'); panel(3.75, 7.2, 1.35, 'W', 'sw');
    // 院子里的交互：锦鲤池、后院烧烤
    addIA({id: 'pond', u: 3.0, v: -2.2, r: 1.2, label: () => ['看锦鲤', '前院锦鲤池'], act: () => toast('前院锦鲤池', night() ? '池子里的灯亮着，锦鲤慢慢游' : '三条锦鲤围过来讨吃的')});
    addIA({id: 'bbq', u: 8.1, v: D + 1.7, r: .9, own: true, label: () => ['烧烤', '后院木平台 · 沙茶烤肉串'], act: () => KIT.cook([8.1, D + 2.5], [], {n: '烤一盘沙茶肉串', id: 'home_bbq', st: 25, d: '刷上沙茶酱的猪肉串、鱿鱼，烟往仙岳山那边飘'})});
  });

  // ===== 2F：家庭厅（俯看客厅）、主卧套房（衣帽间、浴缸、南阳台）、两间儿童房、儿童卫 =====
  mk(2, Y2, 3.0, [-.3, -1.6, W + .3, D + .3], f => {
    const {B: b, floor, ceiling, wall, tiles, picture, lamp, panel, addWalk, addSolid, addIA, KIT, fr} = f, X = extW(f, 2, F2), gm = f.glassM;
    floor(UB, 0, 9.2, 4.8, 'wood', WOOD); floor(0, 3.6, UB, 6.4, 'wood', WOOD); floor(0, 6.4, UB, D, 'wood', WOOD); floor(9.2, 0, W, 6.0, 'wood', WOOD); floor(9.2, 6.0, 11, D, 'wood', WOOD);
    floor(UB, 8.6, 9.2, D, 'tile', BATH); floor(11, 6.0, W, D, 'tile', BATH); floor(9.2, -1.4, W, 0, 'tile', ['#cfc8bc', '#a49c8e', .6], .01);
    ceiling(UB, 0, 9.2, 4.8); ceiling(0, 3.6, UB, D); ceiling(UB, 8.6, 9.2, D); ceiling(9.2, 0, W, D);
    for (const r of [[UB, 0, 9.2, 4.8], [0, 3.6, UB, 6.4], [0, 6.4, 3.6, D], [3.6, 6.4, UB, D], [UB, 8.6, 9.2, D], [9.2, 0, W, 6.0], [9.2, 6.0, 11, D], [11, 6.0, W, D], [9.2, -1.4, W, 0]]) addWalk(...r);
    X.S(0, UB); X.S(UB, 9.2); X.S(9.2, W); X.N(0, W); X.W(0, 0, D); X.E(0, D); slide(f, 9.6, 12.6, 0, true, 2.6);
    // 挑空栏杆（玻璃 + 深色扶手）：家庭厅南沿、门厅上方的走廊西沿
    for (const [u0, u1, v0, v1] of [[0, UB, 3.57, 3.63], [UB - .03, UB + .03, 0, 3.6]]) {b(u0, u1, 0, 1.05, v0, v1, gm); b(u0 - .01, u1 + .01, 1.05, 1.1, v0 - .02, v1 + .02, '#3a3836'); addSolid(u0 - .05, v0 - .05, u1 + .05, v1 + .05, 0, 1.1);}
    // 楼梯（2F → 3F）+ 楼梯口栏杆（上下楼按 F）
    stairs(f, F2); b(UB, 9.2, 0, 1.05, 4.77, 4.83, gm); b(UB, 9.2, 1.05, 1.1, 4.75, 4.85, '#3a3836'); addSolid(UB, 4.75, 9.2, 8.6, 0, 3.0);
    // 内墙
    wall(0, 6.4, UB, 6.4, [[.3, 1.1, 0, 2.1, 'door', 1], [5.6, 6.4, 0, 2.1, 'door', 1]]); wall(3.6, 6.4, 3.6, D); wall(UB, 4.8, UB, D, [[9.4, 10.2, 0, 2.1, 'door', 1]]); wall(UB, 8.6, 9.2, 8.6);
    wall(9.2, 0, 9.2, 6.0, [[2.6, 3.4, 0, 2.1, 'door', 1]]); wall(9.2, 6.0, W, 6.0, [[9.3, 10.1, 0, 2.1, 'door', 1]]); wall(9.2, 6.0, 9.2, D); wall(11, 6.0, 11, D, [[8.0, 8.8, 0, 2.1, 'door', 1]]);
    addSolid(9.2, -1.45, W, -1.35, 0, 1.1); addSolid(9.15, -1.4, 9.25, 0, 0, 1.1); addSolid(W - .05, -1.4, W + .05, 0, 0, 1.1);
    tiles(UB + .1, D - .15, 9.1, D - .15, 0, 2.4, 'S', 0); tiles(9.1, 8.7, 9.1, D - .15, 0, 2.4, 'W', 0); tiles(11.1, D - .15, W - .15, D - .15, 0, 2.4, 'S', 0); tiles(W - .15, 6.1, W - .15, D - .15, 0, 2.4, 'W', 0);
    // 走廊（门厅上方）：画、端景台
    picture(9.14, 1.2, 1.7, 1.2, .9, 'W', (q, w, h) => {q.fillStyle = '#e8e2d6'; q.fillRect(0, 0, w, h); q.fillStyle = '#b07a52'; q.fillRect(w * .2, h * .3, w * .25, h * .4); q.fillStyle = '#3a4a5a'; q.fillRect(w * .5, h * .2, w * .3, h * .55); q.strokeStyle = '#5a4432'; q.lineWidth = 8; q.strokeRect(0, 0, w, h);});
    FURN.plant(fr(8.8, .45, 'N'), 0, 0, {s: 1.1, pot: '#3a3836'}); lamp(8.0, 2.4, .2);
    addIA({id: 'down', u: 7.35, v: 4.25, r: .6, label: () => ['下一楼', '楼梯'], act: () => goFloor(1, 8.65, 4.1, 8.65, 1.5, '🏠 下一楼')});
    addIA({id: 'up', u: 8.65, v: 4.25, r: .6, label: () => ['上三楼', '书房、影音室、露台'], act: () => goFloor(3, 7.45, 4.1, 7.45, 1.5, '🏠 上三楼')});
    // 家庭厅：沙发朝南看挑空的客厅、书架、小桌和积木
    FURN.sofa(fr(3.4, 6.3, 'S'), {w: 2.6, c: '#b8ac98', leg: '#2a2a2a', d: .9, pil: ['#7a8a96', '#e8dcc4']}); FURN.bookshelf(fr(.12, 5.0, 'E'), {w: 1.6, h: 2.2, d: .34, c: '#5a4432'});
    {const t = fr(3.4, 4.6, 'N'); FURN.table(t, {w: 1.0, d: .55, h: .45, c: '#4a3a2c'}); for (const [x, z, c] of [[-.3, .2, '#e8742e'], [0, .3, '#3a8ad8'], [.25, .15, '#e8c84a']]) t.B(x - .05, x + .05, .45, .55, z - .05, z + .05, c);} lamp(3.4, 5.0, .26);
    // 儿童房 1：1.2 米床、书桌、衣柜
    FURN.bed(fr(3.5, 9.6, 'W'), {w: 1.2, l: 2.0, wood: '#e8e4dc', sheet: '#8ab4d8', turn: '#f4f4ee', head: '#a8c8e0', headH: .95, foot: false});
    {FURN.desk(fr(1.0, D - .05, 'S'), {w: 1.0, c: '#e8e4dc', lampC: '#d8a040'}); FURN.chair(fr(1.0, 10.2, 'S'), 0, 0, '#d8a040');} FURN.wardrobe(fr(2.6, 6.46, 'N'), {w: 1.6, h: 2.2, d: .55, c: '#ebe7df', mirror: false}); lamp(1.8, 8.6, .24);
    addIA({id: 'bed2', u: 2.4, v: 8.4, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    // 儿童房 2：1.2 米床、书桌、衣柜，自带卫生间
    FURN.bed(fr(3.7, 9.6, 'E'), {w: 1.2, l: 2.0, wood: '#e8e4dc', sheet: '#e8b4b4', turn: '#f4f4ee', head: '#e8c8c8', headH: .95, foot: false});
    {FURN.desk(fr(5.2, D - .05, 'S'), {w: 1.0, c: '#e8e4dc', lampC: '#3a8ad8'}); FURN.chair(fr(5.2, 10.2, 'S'), 0, 0, '#3a8ad8');} FURN.wardrobe(fr(UB - .06, 7.6, 'W'), {w: 1.4, h: 2.2, d: .55, c: '#ebe7df', mirror: false}); lamp(5.2, 8.6, .24);
    addIA({id: 'bed4', u: 4.7, v: 8.4, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    FURN.vanity(fr(8.0, 8.66, 'N'), {w: .8}); FURN.mirrorCab(fr(8.0, 8.66, 'N'), {w: .7}); FURN.toilet(fr(9.15, 9.6, 'W'), {c: '#f8f8f6'}); FURN.shower(fr(8.0, D - .05, 'S'), {curtain: null, w: .9, d: .9}); lamp(8.0, 9.8, .14);
    addIA({id: 'shower2', u: 7.6, v: 9.9, r: .6, own: true, label: () => ['冲个热水澡', '儿童房卫生间 · 体力 +30'], act: () => KIT.shower([8.0, 10.5])});
    // 主卧：1.8 米床（床头靠北墙）、床头柜、看景单椅、电视柜；南阳台推拉门
    FURN.bed(fr(11.4, 5.95, 'S'), {w: 1.8, l: 2.0, wood: '#4a3a2c', sheet: '#e8e2d8', turn: '#8a7a66', pillow: '#f4f2ec', head: '#5a4432', headH: 1.25, foot: false});
    FURN.nightstand(fr(12.6, 5.95, 'S'), '#4a3a2c');
    FURN.sofa(fr(W - .1, 1.0, 'W'), {w: .85, c: '#a89880', leg: '#2a2a2a', d: .8, pil: ['#e8dcc4', '#e8dcc4']}); FURN.floorLamp(fr(W - .3, 1.9, 'W'), 0, 0, {c: '#5b4a38'});
    rug(f, 11.1, 3.3, 2.4, 1.6, '#b8ac98', '#5a4432'); lamp(11.1, 3.0, .3);
    picture(11.4, 5.94, 1.95, 1.4, .55, 'S', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.fillStyle = '#5a7a5a'; q.beginPath(); q.moveTo(0, h * .8); q.quadraticCurveTo(w * .4, h * .2, w, h * .7); q.lineTo(w, h); q.lineTo(0, h); q.fill(); q.strokeStyle = '#5a4432'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    addIA({id: 'bed', u: 11.4, v: 3.4, r: .9, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 1.8 米大床'], act: () => KIT.sleep()});
    // 阳台：两把躺椅、绿植
    {const bt = fr(11.1, -.8, 'S'); bt.C(0, 0, .25, .55, .58, '#e8e4dc', 16); bt.C(0, 0, .03, 0, .55, '#3a3a3a', 6);} FURN.chair(fr(10.3, -.8, 'S'), 0, 0, '#5a4432'); FURN.chair(fr(11.9, -.8, 'S'), 0, 0, '#5a4432'); FURN.plant(fr(12.7, -1.0, 'S'), 0, 0, {s: .9});
    addIA({id: 'view', u: 11.1, v: -.3, r: .7, label: () => ['看看外面', '主卧阳台'], act: () => toast('巴厘香墅', night() ? 'SM 那边的灯牌亮着，仙岳路车灯一串一串' : '前院绿篱修得方方正正，对面是 SM 城市广场')});
    // 衣帽间：两排开放衣柜、梳妆台
    {const cl = (fx, w) => {for (const x of [-w / 2, w / 2 - .03]) fx.B(x, x + .03, 0, 2.4, 0, .55, '#d9cfc0'); fx.B(-w / 2, w / 2, 2.37, 2.4, 0, .55, '#d9cfc0'); fx.B(-w / 2, w / 2, 1.7, 1.73, 0, .55, '#d9cfc0');
      const C = ['#3a3e48', '#e8e4dc', '#8a6a5a', '#c8b8a0', '#5a6a7a', '#f2f2ee', '#9a3a3a']; const n = Math.floor(w / .07); for (let i = 0; i < n; i++) {const x = -w / 2 + .04 + i * (w - .08) / n; fx.B(x - .012, x + .012, .7, 1.62, .08, .47, C[i % C.length]);} fx.solid(-w / 2, w / 2, 0, .55);};
      cl(fr(9.25, 9.5, 'E'), 2.8); cl(fr(10.95, 7.0, 'W'), 1.6);} lamp(10.1, 8.4, .18);
    // 主卫：浴缸、双台盆、坐便、淋浴
    b(12.15, 12.9, 0, .55, 9.0, 10.85, '#f4f4f2'); b(12.22, 12.83, .5, .552, 9.08, 10.77, '#cfe0e8'); b(12.8, 12.86, .55, .9, 9.9, 9.96, '#c8ccce'); addSolid(12.15, 9.0, 12.9, 10.85, 0, .55);
    FURN.vanity(fr(W - .05, 7.0, 'W'), {w: 1.3, n: 2, c: '#3a3e42', top: '#ece8e1'}); FURN.mirrorCab(fr(W - .05, 7.0, 'W'), {w: 1.2, y0: 1.15, y1: 1.95, c: '#3a3e42'}); FURN.toilet(fr(11.05, 6.7, 'E'), {c: '#f8f8f6'}); lamp(12.0, 8.4, .16);
    addIA({id: 'bath', u: 11.8, v: 9.9, r: .6, own: true, label: () => ['泡个热水澡', '主卫浴缸 · 体力 +40'], act: () => KIT.bath([12.5, 9.9])});
    panel(9.25, 2.0, 1.35, 'E', 'sw', 2); panel(UB + .05, 3.0, 1.35, 'E', 'sw'); panel(1.5, 6.35, 1.35, 'S'); panel(5.3, 6.35, 1.35, 'S'); panel(12.85, 5.95, .35, 'S', 'so');
  });

  // ===== 3F：影音室、书房、卫生间、西面露台 =====
  mk(3, Y3, 2.9, [-.3, -.3, W + .3, D + .3], f => {
    const {B: b, floor, ceiling, wall, picture, lamp, panel, addWalk, addSolid, addIA, KIT, fr} = f, X = extW(f, 3, F3);
    floor(UB, 0, 9.2, 4.8, 'wood', WOOD); floor(8.1, 4.8, 9.2, 8.6, 'wood', WOOD); floor(9.2, 0, W, 4.8, 'wood', ['#3a2e24', '#2e241c', 1.2]); floor(9.2, 4.8, W, D, 'wood', WOOD); floor(UB, 8.6, 9.2, D, 'tile', BATH);
    {const t = f.tex(128, 128, (q, w, h) => {q.fillStyle = '#8a6646'; q.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) {q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(x, 0, 2, h); q.fillStyle = `rgba(255,220,180,${Math.random() * .12})`; q.fillRect(x + 2, 0, 14, h);}}); t.repeat.set(UB / 1.0, D / 1.0);
      const o = f.one(new T.PlaneGeometry(UB, D), f.TM(t, {r: .9}), UB / 2, .015, D / 2); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;}
    ceiling(UB, 0, 9.2, 4.8); ceiling(8.1, 4.8, 9.2, 8.6); ceiling(9.2, 0, W, D); ceiling(UB, 8.6, 9.2, D);
    for (const r of [[UB, 0, 9.2, 4.8], [8.1, 4.8, 9.2, 8.6], [9.2, 0, W, 4.8], [9.2, 4.8, W, D], [UB, 8.6, 9.2, D], [0, 0, UB, D]]) addWalk(...r);
    X.S(UB, 9.2); X.S(9.2, W); X.N(UB, W); X.W(UB, 0, D); X.E(0, D); slide(f, 1.2, 2.8, UB, false, 2.4);
    addSolid(-.3, -.32, UB, -.2, 0, 1.15); addSolid(-.3, D + .2, UB, D + .32, 0, 1.15); addSolid(-.32, -.3, -.2, D + .3, 0, 1.15);   // 露台栏杆（样子在外壳里）
    // 楼梯口（从 2F 上来）：西边是楼梯井，加玻璃栏杆
    b(8.07, 8.13, 0, 1.05, 4.8, 8.6, f.glassM); b(8.05, 8.15, 1.05, 1.1, 4.8, 8.6, '#3a3836'); b(UB, 8.1, 0, 1.05, 4.77, 4.83, f.glassM); b(UB, 8.1, 1.05, 1.1, 4.75, 4.85, '#3a3836'); addSolid(UB, 4.75, 8.15, 8.6, 0, 2.9);
    // 内墙
    wall(9.2, 0, 9.2, D, [[2.6, 3.4, 0, 2.1, 'door', 1], [5.4, 6.2, 0, 2.1, 'door', 1]]); wall(9.2, 4.8, W, 4.8); wall(UB, 8.6, 9.2, 8.6, [[8.25, 9.05, 0, 2.1, 'door', 1]]);
    lamp(8.0, 2.4, .2); lamp(8.65, 6.7, .14); lamp(8.0, 9.8, .14);
    addIA({id: 'down', u: 7.45, v: 4.25, r: .6, label: () => ['下二楼', '楼梯'], act: () => goFloor(2, 8.65, 4.1, 8.65, 1.5, '🏠 下二楼')});
    // 影音室：深色墙板、投影大屏、三人沙发、地毯
    b(W - .06, W - .02, .2, 2.7, .3, 4.5, '#1e1e20'); for (const v of [.6, 1.6, 4.2]) b(9.25, 9.3, .4, 2.6, v - .35, v + .35, '#3a3230');
    f.addTV(W - .07, 2.4, 1.45, 2.6, 1.46, 'W'); FURN.sofa(fr(9.95, 2.4, 'E'), {w: 2.8, c: '#3a3836', leg: '#1a1a1a', d: 1.0, pil: ['#8a3a3a', '#b9a27a']}); rug(f, 11.4, 2.4, 2.2, 2.8, '#3a3230', '#8a6a4a');
    FURN.teaTable(fr(11.2, 2.4, 'E'), {w: 1.0, d: .5, c: '#2a2a2a'}); lamp(11.1, 2.4, .2);
    addIA({id: 'tv', u: 11.0, v: 1.0, r: .8, label: () => [f.tvOn() ? '关投影' : '开投影', '影音室 · 120 寸幕布'], act: () => KIT.tv()});
    // 书房：大书桌（北窗下）、整面书柜、茶台 + 茶凳
    {FURN.desk(fr(11.1, D - .05, 'S'), {w: 1.6, c: '#4a3a2c', lampC: '#2a2a2a'}); FURN.chair(fr(11.1, 10.2, 'S'), 0, 0, '#2a2a2a');} FURN.bookshelf(fr(11.1, 4.86, 'N'), {w: 3.4, h: 2.4, d: .34, c: '#4a3a2c'});
    {const tt = fr(11.0, 7.2, 'N'); FURN.table(tt, {w: 1.2, d: .6, h: .6, c: '#5a3a24', top: '#6a4a30'}); tt.B(-.35, .15, .6, .64, .1, .45, '#3a2a1c'); for (const [x, z] of [[-.25, .2], [-.12, .3], [0, .2]]) tt.C(x, z, .03, .64, .68, '#f2ece0', 8); tt.C(-.12, .28, .05, .64, .74, '#7a3a2a', 10);
      FURN.stool(fr(11.0, 6.8, 'N'), 0, 0, '#5a3a24'); FURN.stool(fr(11.0, 8.15, 'N'), 0, 0, '#5a3a24');} FURN.plant(fr(W - .4, 5.2, 'W'), 0, 0, {s: 1.0}); lamp(11.1, 7.9, .26);
    addIA({id: 'tea', u: 10.1, v: 7.5, r: .6, own: true, label: () => ['泡一壶功夫茶', '书房茶台 · 大红袍 · 体力 +8'], act: () => KIT.tea([10.88, 7.48])});
    FURN.toilet(fr(9.15, 10.2, 'W'), {c: '#f8f8f6'}); FURN.vanity(fr(7.4, D - .05, 'S'), {w: .8}); FURN.mirrorCab(fr(7.4, D - .05, 'S'), {w: .7});
    // 露台：户外沙发、茶几、绿植（花架在外壳里）
    FURN.sofa(fr(.4, 7.8, 'E'), {w: 2.4, c: '#e8e2d6', leg: '#5a4432', d: .85, pil: ['#4a8a8a', '#e8a040']}); FURN.sofa(fr(2.2, 10.6, 'S'), {w: 1.6, c: '#e8e2d6', leg: '#5a4432', d: .85, pil: ['#4a8a8a', '#e8a040']});
    FURN.teaTable(fr(2.6, 7.8, 'W'), {w: 1.1, d: .6, c: '#7a5a3e'}); for (const [u, v, s] of [[.5, .5, 1.3], [6.2, .5, 1.0], [.5, 4.2, 1.1], [6.2, 10.5, 1.2], [4.6, .5, .9]]) FURN.plant(fr(u, v, 'N'), 0, 0, {s, pot: '#8a7a66', leaf: '#3f6f3a'});
    addIA({id: 'view', u: 3.4, v: 1.2, r: 1.0, label: () => ['看风景', '三楼露台'], act: () => toast('三楼露台', night() ? 'SM 的灯牌、仙岳路的车流都在脚下，北边仙岳山黑黢黢的' : '北边是仙岳山，南边一排排深灰屋顶的别墅，SM 就在路对面')});
    panel(UB + .1, 3.6, 1.35, 'E', 'sw', 2); panel(9.25, 1.8, 1.35, 'E', 'sw'); panel(9.25, 6.6, 1.35, 'E', 'sw');
  });

  // ---- 外壳占位：室内搭好、看得见的时候藏起来 ----
  (ctx.onFrame = ctx.onFrame || []).push(() => {const v = fl[1].built() && fl[1].g.visible; if (ph[0].visible === v) for (const o of ph) o.visible = !v;});
  const [gx, gz] = L2W(8.0, PV[0] - 1.5);
  return ctx.homeTaiwan = {fl, SITE, Y1, Y2, Y3, g0, gate: {x: gx, z: gz}, L2W, W2L, goFloor};
}
