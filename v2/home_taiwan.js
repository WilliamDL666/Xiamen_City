import {freePix} from './freepix.js?v=1012';
import {fitted, fit, seal} from './interior_fit.js?v=1012';
import {renewed,cinema,salonWall} from './room_studio.js?v=1012';
// ---------- 台湾山庄 · 巴厘香墅独栋（生图建模 · 房地产一期 ④；整改第二批重做，2026-12-10）----------
// 现实：台湾山庄二期「巴厘香墅」在仙岳路北边、SM 城市广场西边，2006 年交房，容积率 0.6；新加坡巴马丹拿做的「新亚洲」风格建筑 + 巴厘岛风情园林。
//   190 户：独栋 26 户（620～715 ㎡）、双拼 78 户、联排 34 户、叠加 52 户（焦点网）；挂牌独栋有 405、446、598 ㎡ 几种。
// 外观照吉屋网实景图和焦点网样板房照片：白色涂料墙、深灰四坡瓦屋顶挑檐很深、古铜色框的两层通高大玻璃、深色百叶格栅、灰石勒脚，院子里修成方块的绿篱。
// 位置（第二批）：吉屋网、安居客给的是百度坐标（BD-09 118.129047, 24.504343），一期没换算直接用，偏到东北 580 米；
//   换成 WGS84（118.117535, 24.501216）以后跟 Esri 卫星图对过——仙岳路北边那片深灰四坡屋顶、白墙的独栋就是巴厘香墅，整片搬过来。
//   卫星图里这片的楼和仙岳路都斜 25°，房子跟着转 25°（正面朝南偏东，对着仙岳路）。
// 户型（第二批重排）：照挂牌 405 ㎡ 独栋，一栋 14 × 10.5 米，1F、2F 各 147 ㎡，3F 130 ㎡（西边留 1.6 米露台），另加地下室 B1：
//   B1 家庭影院（三排阶梯沙发、120 寸幕布、星空顶、能选片）、电竞房（RGB 灯带、霓虹墙、三套电竞椅 + 曲面屏、展示柜、街机）、吧台休息区；
//   1F 客厅挑高两层（南面整面玻璃）、门厅、餐厅、厨房、洗衣房、车库、客房套间；2F 家庭厅（俯看客厅）、主卧套房（卧室 21.8 ㎡、衣帽间、主卫浴缸、南阳台）、两间儿童房、儿童卫；
//   3F 书房、长辈房、茶室、健身房、卫生间、西露台。
// 楼梯：门厅北边 U 形双跑，B1 到 3F 叠在一个楼梯间里；每层 20 级（踏步 26 厘米），东跑往北上到中间平台、西跑往南折回上一层；
//   台阶、平台都能走（ctx.surfaces 按台阶算高度），中间矮玻璃栏板 + 木扶手，靠墙一条扶手。来源见 docs/会话笔记/房地产-一期方案.md「资料来源 ④」
import {makeFlat, makeWinLights, makeYardLights, FURN, makeWarp, OLDHOME} from './home_flat.js?v=1012';
import {sharedUI} from './mall_act.js?v=1012';
import {makeRacer} from './pcgame.js?v=1012';
import {filmList} from './media.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const W = 14, D = 10.5, FB = 3.6, F1 = 3.5, F2 = 3.3, F3 = 3.1, PL = .45, UB = 1.6;   // 一栋 14 × 10.5 米；层高（B1、1F、2F、3F）；室内地坪比院子高 0.45；3F 只盖 u 1.6～14（西边是露台）
export const SITE = {x: 2786.4, z: -6429.5, a: 25 * Math.PI / 180};   // 西南角；楼心 (2790.5, −6437.2) = 巴厘香墅 WGS84 换算点
// 楼梯间：u 7.4～9.8 × v 2.6～6.4；中线 u 8.6（东半边上、西半边下）；每跑 10 级，踏步 0.26 米，跑长 2.6 米，北头 1.14 米平台
const CU0 = 7.4, CU1 = 9.8, CV0 = 2.6, CV1 = 6.4, CM = 8.6, RUN = .26, NST = 10, LF = RUN * NST;
// 立面开窗（贴图和室内墙共用）：[起, 止, 下沿, 上沿, 类型]；南北面沿 u，东西面沿 v；'lou' 带深色百叶的窗，'fdoor' 正门，'gdoor' 车库门，'door' 玻璃推拉门
const WIN = {
  1: {S: [[.4, 5.6, .05, F1, 'win'], [7.2, 8.2, 0, 2.4, 'fdoor'], [10.4, 13.4, 0, 2.5, 'gdoor']],
      N: [[.6, 3.0, 0, 2.6, 'door'], [4.0, 5.6, 1.0, 2.3, 'win'], [6.2, 7.2, 0, 2.3, 'door'], [8.2, 9.2, 1.5, 2.3, 'frost'], [10.4, 11.8, .9, 2.5, 'win'], [12.6, 13.6, 1.5, 2.3, 'frost']],
      W: [[1.0, 3.4, .5, F1, 'win'], [4.6, 5.9, .9, 2.6, 'win'], [7.4, 9.6, .9, 2.6, 'win']],
      E: [[2.2, 3.6, 1.6, 2.4, 'win'], [6.8, 8.0, .9, 2.5, 'win'], [9.0, 9.8, 1.5, 2.3, 'frost']]},
  2: {S: [[.4, 5.6, 0, F2, 'win'], [6.6, 9.2, .9, 2.6, 'lou'], [10.4, 13.4, 0, 2.6, 'door']],
      N: [[.6, 2.4, .9, 2.4, 'win'], [3.6, 5.4, .9, 2.4, 'win'], [6.3, 7.1, 1.2, 2.4, 'win'], [8.2, 9.2, 1.4, 2.2, 'frost'], [10.2, 11.2, 1.4, 2.2, 'frost'], [12.2, 13.6, 1.4, 2.2, 'frost']],
      W: [[1.0, 3.4, 0, F2, 'win'], [4.6, 5.9, .9, 2.6, 'win'], [7.0, 8.6, .9, 2.4, 'win']],
      E: [[1.6, 3.8, .9, 2.6, 'lou']]},
  3: {S: [[2.4, 5.2, .9, 2.4, 'win'], [6.6, 9.2, .9, 2.4, 'win'], [10.4, 13.2, .9, 2.4, 'lou']],
      N: [[2.8, 5.0, .9, 2.4, 'win'], [8.2, 9.2, 1.4, 2.2, 'frost'], [10.6, 13.2, .9, 2.4, 'win']],
      W: [[1.0, 3.0, 0, 2.4, 'door'], [6.8, 9.2, .9, 2.4, 'win']],
      E: [[1.6, 3.6, .9, 2.4, 'win'], [6.6, 8.6, .9, 2.4, 'win']]}};
const FHs = {1: F1, 2: F2, 3: F3};
// 生图建模 12-12 别墅放大 ×1.3（总策划）：14 × 10.5 → 18.2 × 13.65 米，西南角（SITE）不动、往东北长；层高不变；家具不放大。
//   平面墙线 ×1.3（墙线 0.5 米内的东西跟墙走，见 home_plans.js makeWarp）；四层室内照旧用放大前的户型坐标写，makeFlat 换算。
//   楼梯间 9.62～12.74 × 3.38～8.32：两跑各宽 1.56 米，踏步 0.30 米（原来 0.26），北头平台 1.94 米；楼梯、楼梯间墙用放大后的坐标直接画（f.raw）。
//   门厅改挑高：2F 门厅上方南边 1 米（放大后 1.3 米）的楼板拿掉，南立面门两边加落地玻璃、2F 那段换成通高玻璃；2F 走廊还剩 2.08 米。
//   家庭厅：挑空南沿从 v 4.2 挪到 3.9（放大后 25.4 ㎡）。外壳、院子、窗灯、碰撞都用放大后的坐标；小区里别的独栋不放大。?oldhome 看原来的样子
const NEW = !OLDHOME;
if (NEW) {WIN[1].S.splice(1, 0, [6.3, 7.0, 0, F1, 'win']); WIN[1].S.splice(3, 0, [8.4, 9.5, 0, F1, 'win']); WIN[2].S[1] = [6.3, 9.5, 0, F2, 'win'];}
const VO = NEW ? 3.9 : 4.2, FO = NEW ? 1.0 : 0;   // 客厅挑空北沿；门厅挑空北沿（0 = 不挑空）
const KV = NEW ? 1.3 : 1, WP = makeWarp(KV, [0, UB, 3, 3.6, 6, CU0, CM, CU1, 11.6, 12, W], [0, 1.0, CV0, 3.9, 5, 5.2, CV1, 7.6, 8.3, D]);
const WS = makeWarp(KV, [0, UB, CU1, W], [0, D], 1.5);   // 外壳零件（挑檐、阳台、百叶）：外墙线 1.5 米内跟墙走
const W_ = WP.u(W), D_ = WP.v(D), UB_ = WP.u(UB), nCU0 = WP.u(CU0), nCU1 = WP.u(CU1), nCM = WP.u(CM), nCV0 = WP.v(CV0), nCV1 = WP.v(CV1), nRUN = NEW ? .3 : RUN, nLF = nRUN * NST;
const mapOp = (o, ax) => {const r = WP.op([o[0], o[1], o[2], o[3], o[4] === 'fdoor' || o[4] === 'gdoor' ? 'door' : o[4]], ax); r[4] = o[4]; return r;};
const WINn = {}; for (const k of [1, 2, 3]) {WINn[k] = {}; for (const s of ['S', 'N', 'W', 'E']) WINn[k][s] = WIN[k][s].map(o => mapOp(o, s === 'S' || s === 'N' ? 'u' : 'v'));}
const YU = u => u <= 0 ? u : u >= W ? u + W_ - W : u * KV, YV = v => v <= 0 ? v : v >= D ? D_ + (v - D) * (NEW ? .71 : 1) : v * KV;   // 院子：楼东边的东西跟着楼往外挪；后院压浅一点（北边围墙 v 19，不压小区路 19.5）
const [PD0, PD1] = WP.door(7.2, 8.2, 'u');   // 正门（放大后）

export function makeTaiwan(ctx) {
  const {THREE: T, scene} = ctx, ca = Math.cos(SITE.a), sa = Math.sin(SITE.a);
  const L2W = (u, v) => [SITE.x + u * ca - v * sa, SITE.z - u * sa - v * ca], W2L = (x, z) => {const dx = x - SITE.x, dz = z - SITE.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  // 藏城市楼：卫星图里这一片是两三层的独栋，城市数据里是按楼块面积猜高度的 11～25 米体块（26 栋）→ 小区范围（u −27～94、v −17～81）里的都藏掉换成别墅；西边 u −40 那几栋留着
  const hide = (u, v, r) => {const [x, z] = L2W(u, v); if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(x, z, r); else (ctx.cityHide = ctx.cityHide || []).push({x, z, r});};
  for (const u of [-15, 20, 55, 90]) for (const v of [-5, 30, 65]) hide(u, v, 25);
  const g0 = ctx.ground(...L2W(W / 2, D / 2)), Y1 = g0 + PL, Y0 = Y1 - FB, Y2 = Y1 + F1, Y3 = Y2 + F2;
  const y1 = PL, y2 = y1 + F1, y3 = y2 + F2, yr = y3 + F3;   // 外壳组里的高度（组原点在院子地面）
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b), UI = sharedUI(ctx);
  // 地形：整栋楼底下挖掉（地下室、楼梯间里不露出地面）；楼梯间这块不算能站的地（顺着楼梯往下走）
  {const [fx, fz] = L2W(W_ / 2, D_ / 2), TH = ctx.terrainHoles; if (TH && TH.n.value < TH.A.value.length) {TH.A.value[TH.n.value].set(fx, fz, sa, ca); TH.B.value[TH.n.value].set(W_ / 2 + .06, D_ / 2 + .06, 0, 0); TH.n.value++;}
    const [hx, hz] = L2W((nCU0 + nCU1) / 2, (nCV0 + nCV1) / 2); (ctx.groundHoles = ctx.groundHoles || []).push({x: hx, z: hz, c: ca, s: sa, hw: (nCU1 - nCU0) / 2 + .05, hl: (nCV1 - nCV0) / 2 + .05});}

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
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / len, 1 / h); t.anisotropy = 4; return freePix(t, '小区外墙');};
  const MAT = o => {const m = new T.MeshStandardMaterial(Object.assign({roughness: .85}, o)); m.userData.toy = true; return m;};
  const FM = {};
  const WIN0 = {1: {}, 2: {}, 3: {}}; for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) WIN0[k][s] = WIN[k][s].filter(o => !(NEW && k === 1 && s === 'S' && (o[0] === 6.3 || o[0] === 8.4)));   // 小区别的独栋：原来的窗
  const WIN0b = {...WIN0, 2: {...WIN0[2], S: WIN0[2].S.map((o, i) => NEW && i === 1 ? [6.6, 9.2, .9, 2.6, 'lou'] : o)}};
  for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) FM[k + s] = MAT({map: facade(s === 'S' || s === 'N' ? W : D, FHs[k], WIN0b[k][s], k === 1)});
  const FMn = {}; for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) FMn[k + s] = KV === 1 ? FM[k + s] : MAT({map: facade(s === 'S' || s === 'N' ? W_ : D_, FHs[k], WINn[k][s], k === 1)});   // 自己那栋（放大后）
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
  const fl = {};   // 四层室内：0 = B1，1～3 = 地上（买下 / 参观都在这）
  // 一栋别墅的外壳：占位盒（室内没搭的时候顶上）、勒脚、屋顶、挑檐、阳台、露台栏杆、百叶。main = 自己那栋
  function villaShell(grp, main, rm = roofM) {const Wv = main ? W_ : W, Dv = main ? D_ : D, UBv = main ? UB_ : UB, C1 = main ? nCU1 : CU1, F = main ? FMn : FM, L = x => main ? x * KV : x, dc = main ? (PD0 + PD1) / 2 - 7.7 : 0;
    const FACE = k => [F[k + 'E'], F[k + 'W'], plainM, plainM, F[k + 'S'], F[k + 'N']];
    for (const [a0, a1, b0, b1] of [[-.12, Wv + .12, -.12, .12], [-.12, Wv + .12, Dv - .12, Dv + .12], [-.12, .12, .12, Dv - .12], [Wv - .12, Wv + .12, .12, Dv - .12]]) mkBox(grp, a0, a1, -.4, y1, b0, b1, stoneM);   // 勒脚只做一圈（中间空着，楼梯从这里下地下室）
    const ph = [mkBox(grp, 0, Wv, y1, y2, 0, Dv, FACE(1), y1), mkBox(grp, 0, Wv, y2, y3, 0, Dv, FACE(2), y2), mkBox(grp, UBv, Wv, y3, yr, 0, Dv, FACE(3), y3)];
    mkBox(grp, -.35, UBv, y3 - .25, y3 + .05, -.35, Dv + .35, slabM); mkBox(grp, main && NEW ? C1 : L(6.0), Wv + .35, y2 - .02, y2 + .18, -.25, 0, slabM);   // 3F 露台挑出的白色檐板；2F 楼板线（挑空玻璃那段不压；放大后门厅也挑空，从楼梯间东边起）
    hip(grp, UBv - .9, -.9, Wv + .9, Dv + .9, yr, main ? 2.3 * KV : 2.3, rm);
    // 露台：玻璃栏杆 + 深色扶手
    for (const [a0, a1, b0, b1] of [[-.3, UBv, -.3, -.24], [-.3, UBv, Dv + .24, Dv + .3], [-.3, -.24, -.3, Dv + .3]]) {mkBox(grp, a0, a1, y3 + .05, y3 + 1.1, b0, b1, railM); mkBox(grp, Math.min(a0, a1) - .02, Math.max(a0, a1) + .02, y3 + 1.1, y3 + 1.15, b0 - .02, b1 + .02, fasciaM);}
    // 2F 主卧南阳台：楼板、玻璃栏板、深色扶手
    mkBox(grp, C1, Wv, y2 - .2, y2 + .02, -1.4, 0, slabM); mkBox(grp, C1, Wv, y2 + .02, y2 + 1.05, -1.42, -1.38, railM); mkBox(grp, C1 - .02, Wv + .02, y2 + 1.05, y2 + 1.1, -1.44, -1.36, fasciaM);
    for (const u of [C1, Wv]) mkBox(grp, u - .02, u + .02, y2 + .02, y2 + 1.05, -1.4, 0, railM);
    // 正门雨棚（深色悬挑板）、门廊石台阶
    mkBox(grp, 6.5 + dc, 8.9 + dc, y1 + 2.75, y1 + 2.9, -1.9, 0, fasciaM); mkBox(grp, 6.4 + dc, 9.0 + dc, -.2, y1, -1.6, 0, stoneM); mkBox(grp, 6.7 + dc, 8.7 + dc, -.2, y1 * .5, -2.0, -1.6, stoneM);
    // 百叶格栅（2F 走廊南窗、3F 茶室南窗、2F 主卧东窗）：窗外面一层深色竖向格栅
    const louver = (u0, u1, yb, yt, v, alongU) => {for (let k = 0; ; k++) {const p = u0 + .06 + k * .14; if (p > u1 - .03) break; if (alongU) mkBox(grp, p - .025, p + .025, yb, yt, v - .2, v - .06, louM); else mkBox(grp, v + .06, v + .2, yb, yt, p - .025, p + .025, louM);}
      if (alongU) {mkBox(grp, u0, u1, yt, yt + .06, v - .24, v - .02, louM); mkBox(grp, u0, u1, yb - .06, yb, v - .24, v - .02, louM);} else {mkBox(grp, v + .02, v + .24, yt, yt + .06, u0, u1, louM); mkBox(grp, v + .02, v + .24, yb - .06, yb, u0, u1, louM);}};
    if (!(main && NEW)) louver(6.6, 9.2, y2 + .9, y2 + 2.6, 0, true); louver(L(10.4), L(13.2), y3 + .9, y3 + 2.4, 0, true); louver(L(1.6), L(3.8), y2 + .9, y2 + 2.6, Wv, false);
    // 古铜色竖向装饰线条（南立面两层玻璃两边；放大后门厅的通高玻璃两边也加）
    for (const u of main && NEW ? [L(.25), L(5.75), L(6.2), L(9.6)] : [.25, 5.75]) mkBox(grp, u - .06, u + .06, y1, y3 - .25, -.08, 0, bronzeM);
    return ph;}
  // 草坪：一块大矩形，中间挖掉自己那栋的楼底（不然在楼梯间里能看见草坪）
  const lawnRect = (grp, u0, u1, v0, v1, y, m, hole) => {const R = hole ? [[u0, u1, v0, hole[2]], [u0, u1, hole[3], v1], [u0, hole[0], hole[2], hole[3]], [hole[1], u1, hole[2], hole[3]]] : [[u0, u1, v0, v1]];
    for (const [a0, a1, b0, b1] of R) {if (a1 - a0 < .01 || b1 - b0 < .01) continue; const p = new T.Mesh(new T.PlaneGeometry(a1 - a0, b1 - b0), m); p.rotation.x = -Math.PI / 2; p.position.set((a0 + a1) / 2, y, -(b0 + b1) / 2); p.receiveShadow = true; grp.add(p);}};
  const HOLE = [-.15, W_ + .15, -.15, D_ + .15];

  // ---- 自己那栋 ----
  const shell = new T.Group(); shell.position.set(SITE.x, g0, SITE.z); shell.rotation.y = SITE.a; shell.userData.homeShell = 'taiwan'; scene.add(shell);
  const ph = villaShell(shell, true);
  const B = (u0, u1, y0, y1_, v0, v1, m) => mkBox(shell, YU(u0), YU(u1), y0, y1_, YV(v0), YV(v1), m);   // 院子：户型坐标（放大前）→ 放大后（YU / YV）
  // 院子：草坪、石板路、车道、锦鲤池、方块绿篱、鸡蛋花树和棕榈、后院木平台、烧烤台；围墙 + 黑色铁栅栏，南面留人行门和车道门
  const PU = [-4, 18], PV = [-9, 18];
  lawnRect(shell, YU(PU[0]), YU(PU[1]), YV(PV[0]), YV(PV[1]), .03, lawnM, HOLE);
  B(10.4, 13.4, 0, .06, PV[0], 0, driveM);
  for (let v = PV[0] + .4; v < -2.0; v += .9) B(7.2, 8.2, 0, .07, v, v + .65, pathM);
  B(.6, 5.4, 0, .25, -6.6, -2.6, stoneM); {const w = new T.Mesh(new T.PlaneGeometry(4.4, 3.6), waterM); w.rotation.x = -Math.PI / 2; w.scale.set(KV, KV, 1); w.position.set(YU(3.0), .2, -YV(-4.6)); shell.add(w);}
  for (const [u, v, c] of [[2.0, -4.2, '#e8742e'], [3.6, -5.0, '#f2f0ea'], [4.2, -3.6, '#e8742e']]) {const k = new T.Mesh(new T.SphereGeometry(.12, 8, 6), MAT({color: c})); k.scale.set(1.6, .4, .7); k.position.set(YU(u), .17, -YV(v)); shell.add(k);}
  const LOW = [[.6, 5.4, -6.6, -2.6]], hedge = (u0, u1, v0, v1, h, m = hedgeM) => {LOW.push([u0, u1, v0, v1]); return B(u0, u1, 0, h, v0, v1, m);};
  hedge(PU[0] + .3, 5.6, PV[0] + .3, PV[0] + .9, 1.1); hedge(14.0, PU[1] - .3, PV[0] + .3, PV[0] + .9, 1.1); hedge(PU[0] + .3, PU[0] + .9, PV[0] + .9, PV[1] - .3, 1.3); hedge(PU[1] - .9, PU[1] - .3, PV[0] + .9, PV[1] - .3, 1.3);
  hedge(PU[0] + .9, PU[1] - .9, PV[1] - .9, PV[1] - .3, 1.3); for (const [u, v] of [[-.6, -1.2], [6.0, -1.2], [-.6, -6], [6.0, -6.2], [14.8, -2], [14.8, -6]]) hedge(u - .45, u + .45, v - .45, v + .45, .9, hedge2M);
  const trunkM = MAT({color: '#6a5a48'}), palmM = MAT({color: '#4f7a3a'}), leafM = MAT({color: '#4a7a3c'}), flowerM = MAT({color: '#f6efe0'});
  const tree = (u, v, s = 1, palm = false, grp = shell) => {if (grp === shell) {u = YU(u); v = YV(v);}mkBox(grp, u - .12 * s, u + .12 * s, 0, 2.6 * s, v - .12 * s, v + .12 * s, trunkM); const shell_ = grp;
    if (palm) {for (let i = 0; i < 7; i++) {const a = i / 7 * 6.283, l = new T.Mesh(new T.BoxGeometry(2.2 * s, .06, .5 * s), palmM); l.position.set(u + Math.cos(a) * s, 2.6 * s, -(v + Math.sin(a) * s)); l.rotation.y = -a; l.rotation.z = -.35; shell_.add(l);} return;}
    for (const [dx, dy, dz, r] of [[0, 2.9, 0, 1.2], [.7, 2.6, .3, .8], [-.6, 2.7, -.4, .85]]) {const s2 = new T.Mesh(new T.SphereGeometry(r * s, 10, 8), leafM); s2.scale.y = .75; s2.position.set(u + dx * s, dy * s, -(v + dz * s)); s2.castShadow = true; shell_.add(s2);}
    for (let i = 0; i < 6; i++) {const f = new T.Mesh(new T.SphereGeometry(.12 * s, 6, 5), flowerM); f.position.set(u + (Math.random() - .5) * 2 * s, (2.9 + Math.random() * .6) * s, -(v + (Math.random() - .5) * 2 * s)); shell_.add(f);}};
  tree(-2.4, -3.5, 1.1); tree(16.0, 8.0, 1.0, true); tree(-2.4, 14.5, 1.2); tree(16.2, -6.5, .9, true); tree(16.0, 15.5, 1.0);
  B(0, 9.0, 0, y1, D, D + 3.0, deckM); B(.6, 8.4, 0, y1 * .5, D + 3.0, D + 3.4, deckM);   // 后院木平台（和室内地坪齐平）+ 一级台阶
  // 围墙：灰石矮墙 + 黑色铁栅栏；南面人行门 7.1～8.3、车道门 10.2～13.6 敞着
  const fenceSegs = [[PU[0], 7.1, PV[0], PV[0]], [8.3, 10.2, PV[0], PV[0]], [13.6, PU[1], PV[0], PV[0]], [PU[0], PU[1], PV[1], PV[1]], [PU[0], PU[0], PV[0], PV[1]], [PU[1], PU[1], PV[0], PV[1]]];
  for (const [a0, a1, b0, b1] of fenceSegs) {const au = b0 === b1; if (au) {B(a0, a1, 0, .5, b0 - .15, b0 + .15, stoneM); B(a0, a1, 1.55, 1.62, b0 - .04, b0 + .04, fenceM); for (let p = a0 + .1; p < a1; p += .16) B(p - .015, p + .015, .5, 1.6, b0 - .015, b0 + .015, fenceM);}
    else {B(a0 - .15, a0 + .15, 0, .5, b0, b1, stoneM); B(a0 - .04, a0 + .04, 1.55, 1.62, b0, b1, fenceM); for (let p = b0 + .1; p < b1; p += .16) B(a0 - .015, a0 + .015, .5, 1.6, p - .015, p + .015, fenceM);}}
  for (const u of [7.1, 8.3, 10.2, 13.6]) B(u - .2, u + .2, 0, 1.9, PV[0] - .2, PV[0] + .2, stoneM);
  {const sg = new T.Mesh(new T.PlaneGeometry(1.0, .3), MAT({map: (() => {const [c, q] = ctx.cv(256, 80); q.fillStyle = '#2e2c2a'; q.fillRect(0, 0, 256, 80); q.fillStyle = '#d8c08a'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.fillText('巴厘香墅 · 18', 128, 42); return ctx.ctex(c, true);})()}));
    B(5.7, 7.1, 0, 1.9, PV[0] - .22, PV[0] + .22, stoneM); sg.position.set(YU(6.4), 1.35, -(YV(PV[0]) - .23)); shell.add(sg);}
  const fenceN = fenceSegs.map(([a0, a1, b0, b1]) => [YU(a0), YU(a1), YV(b0), YV(b1)]), LOWn = () => LOW.map(([a0, a1, b0, b1]) => [YU(a0), YU(a1), YV(b0), YV(b1)]);
  // 烧烤台、户外餐桌（后院）
  B(7.4, 8.8, y1, y1 + .9, D + 2.2, D + 2.8, MAT({color: '#6a6660'})); B(7.5, 8.7, y1 + .9, y1 + .95, D + 2.25, D + 2.75, MAT({color: '#2a2a2a'})); B(8.0, 8.6, y1 + .95, y1 + 1.15, D + 2.3, D + 2.7, MAT({color: '#3a3a3a'}));
  B(2.2, 4.4, y1 + .72, y1 + .78, D + 1.0, D + 2.2, woodM); for (const [u, v] of [[2.3, D + 1.1], [4.3, D + 1.1], [2.3, D + 2.1], [4.3, D + 2.1]]) B(u - .04, u + .04, y1, y1 + .72, v - .04, v + .04, woodM);
  {const um = MAT({color: '#ece6da', side: T.DoubleSide}); const c = new T.Mesh(new T.ConeGeometry(1.5, .5, 8, 1, true), um); c.position.set(YU(3.3), y1 + 2.4, -YV(D + 1.6)); shell.add(c); B(3.27, 3.33, y1, y1 + 2.4, D + 1.57, D + 1.63, fenceM);}

  // ---- 小区：同款 / 相近的独栋排三排（只有外壳），小区内路、草坪、绿篱、树；合并成几块网格省 draw call ----
  // 卫星图核对：南边那条东西向的小区路在 v −13～−9，北边第三排房子南面也有一条（v 50～57）
  const est = new T.Group(); est.position.set(SITE.x, g0, SITE.z); est.rotation.y = SITE.a; est.userData.homeShell = 'taiwan'; scene.add(est);
  const roof2M = MAT({map: roofM.map, color: '#b8a898', roughness: .7}), roadM = MAT({color: '#5e6062', roughness: .9}), curbM = MAT({color: '#c9c4ba'});
  const NB = [[-21, 1], [NEW ? 27 : 24, -1], [NEW ? 48 : 45, 0], [-21, 30], [3, 31], [26, 30], [49, 31], [72, 30], [3, 60], [26, 61], [49, 60], [72, 61]], facades = [];
  NB.forEach(([du, dv], i) => {const ng = ctx.ground(...L2W(du + W / 2, dv + D / 2)), grp = new T.Group(); grp.position.set(du, ng - g0, -dv); est.add(grp);
    facades.push(...villaShell(grp, false, i % 3 === 1 ? roof2M : roofM));
    lawnRect(grp, -3, W + 3, -5, D + 5, .03, lawnM);
    for (const [a0, a1, b0, b1] of [[-3, 6.9, -5, -4.6], [13.6, W + 3, -5, -4.6], [-3, -2.6, -5, D + 5], [W + 2.6, W + 3, -5, D + 5], [-3, W + 3, D + 4.6, D + 5]]) mkBox(grp, a0, a1, 0, 1.2, b0, b1, hedgeM);
    mkBox(grp, 10.4, 13.4, 0, .06, -5, 0, driveM); for (let v = -4.6; v < -1.8; v += .9) mkBox(grp, 7.2, 8.2, 0, .07, v, v + .65, pathM);
    for (const [u, v] of [[-.6, -1.2], [6.0, -1.2]]) mkBox(grp, u - .45, u + .45, 0, .9, v - .45, v + .45, hedge2M);
    tree(i % 2 ? -1.6 : W + 1.6, i % 2 ? -2.6 : D + 2.5, .9 + (i % 3) * .1, i % 4 === 2, grp);
    (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < ng - 2 || y > ng + yr + 3) return false; const [u, v] = W2L(x, z); return u - du > -.2 && u - du < W + .2 && v - dv > -.2 && v - dv < D + .2;});});
  // 小区内路：每排房子南面一条东西向的路，东头一条南北向的路连起来；路边一排小树
  for (const [v0, v1] of [[-16, -10], [19.5, 24.5], [48, 54]]) {mkBox(est, -26, 93, 0, .05, v0, v1, roadM); for (const v of [v0 - .3, v1]) mkBox(est, -26, 93, 0, .12, v, v + .3, curbM);}
  mkBox(est, 88.5, 93, 0, .05, -16, 75, roadM);   // 东头一条南北向的路把三条连起来
  for (let u = -18; u < 88; u += 14) {tree(u, -17.3, .75, false, est); tree(u + 7, 18.6, .7, u % 28 === 10, est);}
  lawnRect(est, -36, 94, -18.5, 76.5, .015, lawnM, HOLE);   // 大草坪（u −36～94、v −18.5～76.5）
  // 北边、西边种一排 8～12 米的大榕树 / 樟树（小区边界，挡一挡外面的楼）
  {const tk = MAT({color: '#5a4a3a'}), lf = [MAT({color: '#3b6532'}), MAT({color: '#466f38'}), MAT({color: '#527a3e'})];
    const big = (u, v, i) => {const h = 8 + (i * 37 % 5), r = 2.6 + (i * 13 % 3) * .4; mkBox(est, u - .3, u + .3, 0, h * .5, v - .3, v + .3, tk);
      for (const [dx, dy, dz, k] of [[0, .78, 0, 1], [r * .55, .62, .3, .75], [-r * .5, .66, -.4, .8], [.2, .6, r * .5, .7], [-.3, .9, -.2, .6]]) {const m = new T.Mesh(new T.SphereGeometry(r * k, 10, 8), lf[(i + Math.round(k * 10)) % 3]); m.scale.y = .8; m.position.set(u + dx, h * dy, -(v + dz)); est.add(m);}};
    let i = 0; for (let u = -27; u <= 92; u += 5.5) big(u, 79.5 + (i % 2) * 1.2, i++);
    for (let v = -12; v <= 76; v += 5.5) big(-27.4 - (i % 2) * .8, v, i++);}

  // 合并：同一种材质的零件并成一块（立面占位盒是多材质，留着单独画）
  {est.updateMatrixWorld(true); const inv = est.matrixWorld.clone().invert(), bk = new Map(), kill = [], keep = new Set(facades);
    est.traverse(o => {if (!o.isMesh || keep.has(o) || Array.isArray(o.material)) return; let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); g.clearGroups(); if (!bk.has(o.material)) bk.set(o.material, []); bk.get(o.material).push(g); kill.push(o);});
    for (const o of kill) o.parent.remove(o);
    for (const [m, a] of bk) {const me = new T.Mesh(mergeGeometries(a), m); me.castShadow = m !== lawnM && m !== roadM; me.receiveShadow = true; est.add(me);}}

  // ---- 夜里窗户灯（自己那栋买了以后天黑必亮）----
  const inCore = (u, v) => u > nCU0 && u < nCU1 && v > nCV0 && v < nCV1;   // 放大后的坐标（W2L 出来的）
  const Wo = W, Do = D, UBo = UB;
  const inHouse = P => !!(P && (Object.values(fl).some(f => f && f.built() && f.inside(P.x, P.z, P.y)) || (P.y > Y0 - .5 && P.y < Y3 + 1 && inCore(...W2L(P.x, P.z)))));
  const addWL = (WL, k, s, yb, own, ox = 0, oz = 0) => {const WI = own ? WINn : WIN0b, W = own ? W_ : Wo, D = own ? D_ : Do, UB = own ? UB_ : UBo; for (const [a, b, y0, y1_, kind] of WI[k][s]) {if (kind === 'gdoor' || kind === 'fdoor') continue; const off = own ? .1 : .03, y = yb + (y0 + y1_) / 2, w = b - a - .04, h = y1_ - y0 - .04, kk = own ? 'own' : 'win';
    if (s === 'S') WL.push({x: ox + (a + b) / 2, y, z: oz + off, ry: 0, w, h, k: kk}); else if (s === 'N') WL.push({x: ox + (a + b) / 2, y, z: oz - (D + off), ry: Math.PI, w, h, k: kk});
    else if (s === 'W') WL.push({x: ox + (k === 3 ? UB : 0) - off, y, z: oz - (a + b) / 2, ry: -Math.PI / 2, w, h, k: kk}); else WL.push({x: ox + W + off, y, z: oz - (a + b) / 2, ry: Math.PI / 2, w, h, k: kk});}};
  const WL = []; for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) addWL(WL, k, s, {1: y1, 2: y2, 3: y3}[k], true);
  makeWinLights(ctx, shell, WL, {id: 'taiwan', seed: 18, hide: () => inHouse(ctx.__P)});
  {const L = []; for (const [du, dv] of NB) for (const k of [1, 2, 3]) for (const s of ['S', 'N', 'W', 'E']) addWL(L, k, s, {1: y1, 2: y2, 3: y3}[k], false, du, -dv); makeWinLights(ctx, est, L, {seed: 7});}
  // 夜灯：每栋门廊雨棚下一盏筒灯 + 门边壁灯、院子两盏矮灯（照草坪和车道边）、三条小区路北边一排路灯、东头南北路一排路灯
  {const Y = []; const villa = (du, dv, gy, m = 0) => {const c = m ? (PD0 + PD1) / 2 - 7.7 : 0, s = m ? KV : 1; Y.push({u: du + 7.7 + c, v: dv - 1, y: gy + y1 + 2.7, gy, k: 'down'}, {u: du + 6.85 + c, v: dv - .06, y: gy + y1 + 2.0, gy, k: 'wall'}, {u: du + 2.5 * s, v: dv - 3.2 * s, y: gy, gy, k: 'garden'}, {u: du + 9.3 * s, v: dv - 3.2 * s, y: gy, gy, k: 'garden'});};
    villa(0, 0, 0, 1); for (const [du, dv] of NB) villa(du, dv, ctx.ground(...L2W(du + W / 2, dv + D / 2)) - g0);
    for (const [, v1] of [[-16, -10], [19.5, 24.5], [48, 54]]) for (let u = -20; u <= 86; u += 17.5) Y.push({u, v: v1 + .9, k: 'post'});
    for (let v = -6; v <= 72; v += 17) Y.push({u: 94, v, k: 'post'});
    makeYardLights(ctx, est, Y, {patch: [est, shell]});}

  const LOWN = LOWn();
  // ---- 外壳碰撞：楼身挡人（室内搭好以后让给室内；楼梯间让给楼梯）；围墙挡人，南面两个门敞着 ----
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < g0 - 2 || y > g0 + yr + 3) return false; const [u, v] = W2L(x, z);
    if (u > -.15 && u < W_ + .15 && v > -.15 && v < D_ + .15) {if (y > g0 + y3 - .5 && u < UB_) return false; if (inCore(u, v)) return false; for (const k in fl) if (fl[k] && fl[k].built() && fl[k].inside(x, z, y)) return false; return true;}
    if (y > g0 + 2.2) return false; for (const [a0, a1, b0, b1] of LOWN) if (u > a0 - .1 && u < a1 + .1 && v > b0 - .1 && v < b1 + .1) return true;
    for (const [a0, a1, b0, b1] of fenceN) {if (b0 === b1) {if (Math.abs(v - b0) < .25 && u > a0 - .2 && u < a1 + .2) return true;} else if (Math.abs(u - a0) < .25 && v > b0 - .2 && v < b1 + .2) return true;}
    return false;});

  // ---- 楼梯：B1→1F、1F→2F、2F→3F 三段叠在楼梯间里；东半边（u > 8.6）往北上，北头平台，西半边往南上到上一层 ----
  // 高度：东跑第 i 级 (i+1)·h/20，平台 h/2，西跑第 j 级 h/2 + (j+1)·h/20，最后一级和上一层地面齐平
  const stairH = (u, v, h) => {if (!inCore(u, v)) return null; if (v >= nCV0 + nLF) return h / 2;
    if (u >= nCM) return (Math.min(NST - 1, Math.floor((v - nCV0) / nRUN)) + 1) * h / 20;
    return h / 2 + (Math.min(NST - 1, Math.floor((nCV0 + nLF - v) / nRUN)) + 1) * h / 20;};
  for (const [yb, h] of [[Y0, FB], [Y1, F1], [Y2, F2]]) (ctx.surfaces = ctx.surfaces || []).push((x, z, yNow) => {if (yNow < yb - 1.5 || yNow > yb + h + 1.5 || !fl[1] || !fl[1].built()) return null; const [u, v] = W2L(x, z), r = stairH(u, v, h); return r === null ? null : yb + r;});
  // 中间栏板挡人（每层都挡）；3F 楼梯口东半边（下面是 2F 上来的那跑）加一道栏杆
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (y < Y0 - 1 || y > Y3 + 3 || !fl[1] || !fl[1].built()) return false; const [u, v] = W2L(x, z);
    if (v > nCV0 - .02 && v < nCV0 + nLF && Math.abs(u - nCM) < .07) return true;
    return y > Y3 - .4 && u > nCM - .07 && u < nCU1 && Math.abs(v - nCV0) < .07;});
  // 站在楼梯上也算在屋里（室内镜头、补光、房产 App 认得出是哪套）
  (ctx.homeFlats = ctx.homeFlats || {}).taiwan_st = {home: 'taiwan', name: '台湾山庄 · 巴厘香墅 楼梯', doors: [], solids: [], walkable: inCore, L2W, W2L, Y: Y1,
    inside: P => !!P && !!fl[1] && fl[1].built() && P.y > Y0 - .5 && P.y < Y3 + 1 && inCore(...W2L(P.x, P.z))};
  const RIS = '#ece8e0', TRD = '#5a4432', E0 = nCM + .05, E1 = nCU1 - .06, W0 = nCU0 + .06, W1 = nCM - .05;
  function stairs(f0, h, base = false) {const f = f0.raw || f0, {B: b} = f, r = h / 20, half = h / 2, gm = f.glassM, rm = f.M('#2e2c2a', {r: .4, m: .3});
    for (let i = 0; i < NST; i++) {const va = nCV0 + i * nRUN, t = (i + 1) * r; b(E0, E1, 0, t - .03, va, va + nRUN, RIS); b(E0, E1, t - .03, t, va - .015, va + nRUN, TRD); b(nCM - .02, nCM + .02, t, t + .85, va, va + nRUN, gm);}
    if (base) {b(W0, E1, 0, half - .03, nCV0 + nLF, nCV1 - .06, RIS); b(W0, W1, 0, half - .2, nCV0, nCV0 + nLF, '#d8d2c6');}   // B1：平台底下、西跑底下做实（储物间）
    else b(W0, E1, half - .22, half - .03, nCV0 + nLF, nCV1 - .06, RIS);
    b(W0, E1, half - .03, half, nCV0 + nLF - .015, nCV1 - .06, TRD);
    for (let j = 0; j < NST; j++) {const vb = nCV0 + nLF - j * nRUN, t = half + (j + 1) * r; b(W0, W1, t - .2, t - .03, vb - nRUN, vb, RIS); b(W0, W1, t - .03, t, vb - nRUN, vb + .015, TRD); b(nCM - .02, nCM + .02, t, t + .85, vb - nRUN, vb, gm);}
    // 斜扶手：栏板顶上两条（东跑、西跑），两边墙上各一条
    const rail = (u, v0, ya, v1, yb) => {const o = f.one(new T.BoxGeometry(.05, .05, Math.hypot(v1 - v0, yb - ya)), rm, u, (ya + yb) / 2, (v0 + v1) / 2); o.rotation.x = Math.atan2(yb - ya, v1 - v0);};
    rail(nCM, nCV0, r + .87, nCV0 + nLF, half + .87); rail(nCM, nCV0 + nLF, half + r + .87, nCV0, h + .87); rail(E1 - .03, nCV0, r + .9, nCV0 + nLF, half + .9); rail(W0 + .03, nCV0 + nLF, half + r + .9, nCV0, h + .9);
    f.lightAt(nCM, nCV0 + 1.6, 2.6, half + 1.4);}
  // 楼梯间三面墙（每层都砌到上一层楼板）；不是顶层的话，南沿补一条楼板边（从楼梯往南看）
  const core = (f0, h, top = false) => {const f = f0.raw || f0;for (const [a, b_, c, d] of [[nCU0, nCV0, nCU0, nCV1], [nCU1, nCV0, nCU1, nCV1], [nCU0, nCV1, nCU1, nCV1]]) f.wall(a, b_, c, d, [], {t: .12, h}); if (!top) f.B(nCU0, nCU1, f.H, h, nCV0 - .12, nCV0, '#ece9e2');};

  // ---- 四层室内 ----
  const STY = {paint: '#f2f0ea', frame: '#5b4a38', door: '#5a4432', doorFrame: '#4a382a', sill: '#e2ddd3', wallTile: '#e6e2da', skirting: '#5a4432', age: .01, rod: '#3a3836'};
  const mk = (k, Y, H, bb, build) => fl[k] = makeFlat(ctx, {id: ['taiwan_b1', 'taiwan', 'taiwan_2f', 'taiwan_3f'][k], home: 'taiwan', name: '台湾山庄 · 巴厘香墅' + ['（地下室）', '', ' 2 楼', ' 3 楼'][k], O: {x: SITE.x, z: SITE.z, a: SITE.a, y: Y}, W, D, H, bb, warp: WP, probe: [[3.0, 5.0], [3.0, 3.0], [3.2, 5.4], [4.0, 3.0]][k], mood: true, style: STY, build});
  const extW = (f, k, h) => {const ops = s => WIN[k][s].map(([a, b, y0, y1_, kind]) => [a, b, y0, y1_, kind === 'lou' ? 'win' : kind === 'fdoor' || kind === 'gdoor' ? 'door' : kind === 'door' ? 'slide' : kind]), o = (s, extra = {}) => Object.assign({t: .24, h, out: s, outer: FM[k + s]}, extra);
    return {S: (u0, u1) => f.wall(u0, 0, u1, 0, ops('S').filter(x => x[0] >= u0 && x[1] <= u1), o('S')), N: (u0, u1) => f.wall(u0, D, u1, D, ops('N').filter(x => x[0] >= u0 && x[1] <= u1), o('N')),
      W: (u, v0, v1) => f.wall(u, v0, u, v1, ops('W').filter(x => x[0] >= v0 && x[1] <= v1), o('W')), E: (v0, v1) => f.wall(W, v0, W, v1, ops('E').filter(x => x[0] >= v0 && x[1] <= v1), o('E'))};};
  const night = () => ctx.game && ctx.game.isNight && ctx.game.isNight();
  const rug = (f, u, v, w, d, c1, c2) => {const t = f.tex(256, Math.round(256 * d / w), (q, ww, hh) => {q.fillStyle = c1; q.fillRect(0, 0, ww, hh); q.strokeStyle = c2; q.lineWidth = 8; q.strokeRect(14, 14, ww - 28, hh - 28); q.lineWidth = 2; q.strokeRect(28, 28, ww - 56, hh - 56);
    for (let i = 0; i < 300; i++) {q.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; q.fillRect(Math.random() * ww, Math.random() * hh, 3, 3);}}); const o = f.one(new T.PlaneGeometry(w, d), f.TM(t, {r: .95}), u, .012, v); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;};
  const STONE = ['#e8e4dc', '#cfc8bc'], WOOD = ['#6e5038', '#5a4030', 1.2], BATH = ['#d6d2cb', '#a29e96', .6], KT = ['#e2e0dc', '#aaa7a0', .6], GAR = ['#b4b0a8', '#8a8780', .6];
  const consume = (o, msg) => {const gm = ctx.game; if (!gm || !gm.consume) return; const r = gm.consume(Object.assign({where: '台湾山庄 · 巴厘香墅', key: '台湾山庄·' + o.id}, o)); if (!r.ok) toast(r.msg); else msg && toast(...msg);};
  const lockMsg = () => toast('样板间 · 买下后可用', '按 H 打开「房产」');

  // ===== 1F：客厅（挑高）、门厅、餐厅、厨房、洗衣房、车库、客房套间 =====
  mk(1, Y1, 3.2, [-.3, -1.8, W + .3, D + 3.5], f => {
    const {B: b, Cy, floor, ceiling, wall, tiles, picture, lamp, panel, pool, addWalk, addSolid, addIA, KIT, fr} = f, X = extW(f, 1, F1);
    floor(0, 0, 6, 6.4, 'stone', STONE); floor(6, 0, CU1, CV0, 'stone', STONE); floor(6, CV0, CU0, D, 'stone', STONE); floor(CU0, CV1, CU1, 7.6, 'stone', STONE); floor(0, 6.4, 3.6, D, 'stone', STONE);
    floor(3.6, 6.4, 6, D, 'tile', KT); floor(CU0, 7.6, CU1, D, 'tile', KT); floor(CU1, 0, W, 6.4, 'tile', GAR); floor(CU1, 6.4, W, 8.3, 'wood', WOOD); floor(CU1, 8.3, 12, D, 'wood', WOOD); floor(12, 8.3, W, D, 'tile', BATH);
    f.raw.floor(PD0 - .8, -1.6, PD1 + .8, 0, 'stone', ['#cfc8ba', '#a8a092']);   // 门廊（放大后跟着门走，不拉深）
    ceiling(0, 0, 6, VO, '#f2f0ea', F1 + F2 - .05); ceiling(0, VO, 6, D); if (FO) {ceiling(6, 0, CU1, FO, '#f2f0ea', F1 + F2 - .05); ceiling(6, FO, CU1, CV0);} else ceiling(6, 0, CU1, CV0); ceiling(6, CV0, CU0, D); ceiling(CU0, CV1, CU1, D); ceiling(CU1, 0, W, D);
    for (const r of [[0, 0, 6, 6.4], [0, 6.4, 3.6, D], [3.6, 6.4, 6, D], [6, 0, CU1, CV0], [6, CV0, CU0, D], [CU0, CV1, CU1, 7.6], [CU0, 7.6, CU1, D], [CU1, 0, W, 6.4], [CU1, 6.4, W, D]]) addWalk(...r); f.raw.addWalk(PD0 - .8, -1.6, PD1 + .8, 0); f.raw.addWalk(0, D_, YU(9.0), D_ + 3.0);
    X.S(0, 6); X.S(6, CU1); X.S(CU1, W); X.N(0, W); X.W(0, 0, D); X.E(0, D);
    // 内墙：客厅东墙（电视墙）、厨房、楼梯间、洗衣房、车库、客房、客卫
    wall(6, CV0, 6, 6.4); b(5.94, 6.06, 3.2, F1, FO, VO, '#f2f0ea'); b(0, 6, 3.2, F1, VO - .06, VO + .06, '#f2f0ea'); if (FO) b(6, CU1, 3.2, F1, FO - .06, FO + .06, '#f2f0ea');   // 挑空边上的梁（从客厅往上看）
    wall(3.6, 6.4, 6, 6.4); wall(3.6, 6.4, 3.6, D, [[8.0, 9.8, 0, 2.4, 'slide', 1]]); wall(6, 6.4, 6, D, [[6.5, 7.4, 0, 2.1, 'door', -1]]);
    core(f, F1); stairs(f, F1);
    wall(CU0, 7.6, CU1, 7.6); wall(CU0, 7.6, CU0, D, [[8.4, 9.2, 0, 2.1, 'door', 1]]);
    wall(CU1, 0, CU1, CV0, [[1.0, 1.9, 0, 2.1, 'door', 1]]); wall(CU1, 6.4, W, 6.4); wall(CU1, 6.4, CU1, D, [[6.55, 7.45, 0, 2.1, 'door', -1]]);
    wall(12, 8.3, W, 8.3, [[12.3, 13.1, 0, 2.1, 'door', 1]]); wall(12, 8.3, 12, D);
    tiles(12.05, 8.35, 12.05, D - .13, 0, 2.4, 'E', 0); tiles(W - .13, 8.35, W - .13, D - .13, 0, 2.4, 'W', 0); tiles(12.05, D - .13, W - .13, D - .13, 0, 2.4, 'S', 0); tiles(3.7, D - .13, 5.9, D - .13, .85, 1.5, 'S', 0); tiles(5.95, 7.6, 5.95, 10.2, .85, 1.5, 'W', 0);
    // 正门：深色木门（指纹锁），1 米宽，合页在西边，往屋里开
    const dg = new T.Group(); dg.position.set(PD0, 0, 0); f.g.add(dg); const dm = new T.MeshStandardMaterial({map: (() => {const [c, q] = ctx.cv(128, 256); q.fillStyle = '#4a3624'; q.fillRect(0, 0, 128, 256); q.strokeStyle = '#2e2218'; q.lineWidth = 2; for (let x = 6; x < 128; x += 9) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x, 256); q.stroke();}
      q.fillStyle = '#b9a27a'; q.fillRect(104, 100, 8, 56); q.fillStyle = '#1a1c1e'; q.fillRect(98, 160, 20, 34); q.fillStyle = '#4ab0e0'; q.fillRect(102, 168, 12, 3); return ctx.ctex(c, false);})(), roughness: .55}); dm.userData.toy = true;
    const leaf = new T.Mesh(new T.BoxGeometry(1.0, 2.38, .07), dm); leaf.position.set(.5, 1.19, 0); dg.add(leaf);
    let open = false, ang = 0; (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (open || !f.built() || Math.abs(y - Y1) > 1.5) return false; const [u, v] = f.W2L(x, z); return u > PD0 && u < PD1 && v > -.15 && v < .15;});
    (ctx.onFrame = ctx.onFrame || []).push(() => {const t = open ? Math.PI / 2 : 0; if (Math.abs(ang - t) > .001) {ang += (t - ang) * .2; dg.rotation.y = ang;}});
    addIA({id: 'door', u: 7.7, v: -.6, r: 1.0, label: () => open ? ['关门', '巴厘香墅 18 号'] : ['开门', '巴厘香墅 18 号 · 指纹锁'], act: () => {open = !open; toast(open ? '开门' : '关门', '台湾山庄 · 巴厘香墅');}});
    // 车库门（关着）+ 一辆深色轿车 + 杂物架
    b(10.4, 13.4, 0, 2.5, .02, .1, '#6a6c6e'); for (let y = .45; y < 2.5; y += .5) b(10.4, 13.4, y, y + .03, .1, .11, '#55575a'); addSolid(10.4, -.1, 13.4, .12, 0, 2.5);
    b(10.95, 12.85, .28, .85, .9, 5.3, '#2c3440'); b(11.1, 12.7, .85, 1.32, 2.0, 4.1, '#1e2430'); b(11.12, 12.68, .87, 1.3, 1.98, 2.02, f.glassM); b(11.12, 12.68, .87, 1.3, 4.08, 4.12, f.glassM);
    for (const [u, v] of [[10.9, 1.6], [12.9, 1.6], [10.9, 4.5], [12.9, 4.5]]) b(u - .12, u + .12, 0, .62, v - .32, v + .32, '#1a1a1a'); for (const u of [11.15, 12.65]) b(u - .2, u + .2, .55, .7, .86, .9, '#f2f0d8'); addSolid(10.8, .9, 13.0, 5.3, 0, 1.3);
    FURN.bookshelf(fr(W - .12, 5.7, 'W'), {w: 1.2, h: 2.0, d: .4, c: '#8a8780'}); FURN.mopBucket(fr(10.2, 6.0, 'S'), 0, 0);
    addIA({id: 'car', u: 10.3, v: 3.0, r: .8, label: () => ['看看车', '车库 · 你的车停这儿'], act: () => toast('车库', '车停好了 · 出门按 3 叫车、4 骑电动车')});
    if(renewed&&NEW){
      const cx=(WP.u(3.6)+WP.u(6))/2, z=WP.v(6.4)-.07;
      salonWall(f.g,cx,-z);
      f.raw.addSolid(cx-1.45,z-.53,cx+1.45,z,0,.94);
    }
    // ===== 客厅：挑高两层，南面整面玻璃对着前院；东墙电视，布艺沙发 + 单椅、茶台、地毯、大吊灯 =====
    if(fitted)fr(5.95,3.6,'W').furnishing(fit,'tv');
      FURN.tvStand(fr(5.95, 3.6, 'W'), {w: 1.6, c: '#4a3a2c', h: .42, clutter: true}); b(5.9, 5.945, 1.01, 1.89, 2.83, 4.37, '#141416'); f.addTV(5.89, 3.6, 1.45, 1.52, .86, 'W');
    b(5.925, 5.95, 0, 3.0, 2.7, 4.5, '#cdc5b6'); b(5.92, 5.95, 0, 3.0, 2.65, 2.7, '#5a4432'); b(5.92, 5.95, 0, 3.0, 4.5, 4.55, '#5a4432');   // 电视背景墙：米色石材 + 两条深色木收边
    FURN.sofa(fr(1.2, 3.6, 'E'), {w: 3.0, c: '#d8d2c6', leg: '#2a2a2a', d: .95, pil: ['#7a6a5a', '#b9a27a']}); FURN.teaTable(fr(2.65, 3.6, 'E'), {w: 1.3, d: .7, c: '#4a3a2c'});
    FURN.sofa(fr(3.4, 1.0, 'N'), {w: .9, c: '#6a5a4a', leg: '#2a2a2a', d: .85, pil: ['#e8dcc4', '#e8dcc4']});
    rug(f, 3.1, 3.6, NEW ? 4.4 : 3.4, NEW ? 4.2 : 3.4, '#cfc6b4', '#6a5a4a'); if (NEW) FURN.sofa(fr(3.4, 6.2, 'S'), {w: .9, c: '#6a5a4a', leg: '#2a2a2a', d: .85, pil: ['#e8dcc4', '#e8dcc4']}); FURN.floorLamp(fr(.5, 5.6, 'E'), 0, 0, {c: '#5b4a38'});
    for (const [u, v, s] of [[.5, .5, 1.6], [5.5, .5, 1.4], [.5, 6.0, 1.1]]) FURN.plant(fr(u, v, 'N'), 0, 0, {s, pot: '#3a3836', leaf: '#3f6f3a'});
    if (NEW) {   // 生图建模 v778：挑空大吊灯（三层灯环 + 灯球，4.3～5.9 米）、窗边一对单椅 + 边几、大绿植；坐标是放大后的
      const Rw = f.raw, cu = 3.9, cv = 2.55, top = F1 + F2 - .05;
      Rw.Cy(cu, cv, .012, 5.95, top, '#2a2a2a', 4); Rw.Cy(cu, cv, .09, 5.9, 5.96, '#b9a27a', 16);
      for (const [r, y, n] of [[1.25, 4.55, 14], [.85, 5.05, 10], [.45, 5.5, 6]]) {const ring = Rw.one(new T.TorusGeometry(r, .04, 8, 64), Rw.M('#8a6a3a', {r: .3, m: .7}), cu, y, cv); ring.rotation.x = Math.PI / 2;
        for (let i = 0; i < n; i++) {const a = i / n * 6.283; Rw.Sp(cu + Math.cos(a) * r, y - .13, cv + Math.sin(a) * r, .1, f.lampM); Rw.Cy(cu + Math.cos(a) * r, cv + Math.sin(a) * r, .006, y - .1, y, '#b9a27a', 4);}
        for (let i = 0; i < 4; i++) {const a = i / 4 * 6.283 + .4; Rw.Cy(cu + Math.cos(a) * r * .5, cv + Math.sin(a) * r * .5, .006, y, 5.92, '#b9a27a', 4);}}
      Rw.lightAt(cu, cv, 3.6, 4.6); Rw.lightAt(cu, cv, 3.2, 3.0); Rw.pool(cu, cv + .3, 3.6);
      for (const [u, d] of [[5.4, 'E'], [7.5, 'W']]) FURN.sofa(Rw.fr(u, 1.35, d), {w: .78, c: '#8a7a66', leg: '#2a2a2a', d: .78, pil: ['#e8dcc4', '#e8dcc4']});
      {const st = Rw.fr(6.45, 1.35, 'N'); st.C(0, 0, .26, .55, .58, '#3a2e24', 16); st.C(0, 0, .03, 0, .55, '#2a2a2a', 6); st.C(0, 0, .18, 0, .03, '#2a2a2a', 12); st.C(.08, .05, .05, .58, .72, '#d8d2c6', 10); st.solid(-.26, .26, -.26, .26, .58);}
      FURN.plant(Rw.fr(2.3, .62, 'N'), 0, 0, {s: 2.4, pot: '#3a3836', leaf: '#3f6f3a'}); Rw.addSolid(2.0, .32, 2.6, .92, 0, 2.2);
    } else {Cy(3.0, 2.2, .01, 4.6, F1 + F2 - .05, '#2a2a2a', 4); Cy(3.0, 2.2, .7, 4.3, 4.6, '#e8dcc4', 24); Cy(3.0, 2.2, .66, 4.28, 4.3, f.lampM, 24); pool(3.0, 2.6, 3.0); lamp(3.0, 5.3, .3);}
    addIA({id: 'tv', u: 4.8, v: 2.4, r: .8, label: () => [f.tvOn() ? '关电视' : '开电视', '客厅 75 寸电视'], act: () => KIT.tv()});
    addIA({id: 'tea', u: 3.6, v: 4.7, r: .6, own: true, label: () => ['泡一壶功夫茶', '客厅茶台 · 铁观音 · 体力 +8'], act: () => KIT.tea([3.0, 3.6])});
    // 门厅：鞋柜、画、地垫、绿植
    {const sc = fr(CU1 - .05, .55, 'W'); FURN.counter(sc, {w: .8, d: .38, h: 1.0, body: '#5a4432', top: '#3a2e24'}); sc.C(.2, .2, .08, 1.0, 1.3, '#e8e4dc', 12); sc.S(.2, 1.38, .2, .1, '#e8c0a0', 1.3);}
    FURN.plant(fr(6.4, .45, 'N'), 0, 0, {s: 1.3, pot: '#3a3836'}); lamp(7.9, 1.3, .22);
    if (FO) {Cy(8.6, .55, .01, 4.4, F1 + F2 - .05, '#2a2a2a', 4); for (const [du, y] of [[-.25, 4.4], [0, 4.05], [.25, 4.25]]) {f.raw.Sp(WP.u(8.6) + du, y, WP.v(.55), .16, f.lampM);} pool(8.6, .8, 1.8);}   // 门厅挑空：三颗球形吊灯 b(7.2, 8.2, 0, .01, .3, 1.0, '#4a4440');
    // 餐厅：六人长桌、两盏吊灯、酒柜；北面玻璃推拉门出后院
    {const dt = fr(2.28, 8.4, 'W'); FURN.table(dt, {w: 1.9, d: .95, c: '#4a3a2c', top: '#3a2e24'}); if (!fitted) {dt.C(0, .45, .05, .76, 1.0, '#e8e4dc', 10); dt.S(0, 1.05, .45, .1, '#e8a0a0', 1.3);}}
    for (const [u, v, d] of fitted ? [[1.37,8.02,'W'],[1.37,8.78,'W'],[2.47,8.02,'E'],[2.47,8.78,'E']] : [[1.02, 7.85, 'W'], [1.02, 8.95, 'W'], [2.57, 7.85, 'E'], [2.57, 8.95, 'E']]) FURN.chair(fr(u, v, d), 0, 0, '#d8d0c2');
    f.trough(0, 6.4, 3.6, D, {w: .4});
    for (const v of [7.9, 8.9]) {Cy(1.8, v, .005, 1.95, 3.2, '#2a2a2a', 4); Cy(1.8, v, .2, 1.75, 1.95, '#2a2a2a', 16); Cy(1.8, v, .18, 1.74, 1.75, f.lampM, 16);} pool(1.8, 8.4, 2.0);
    FURN.wardrobe(fr(3.55, 7.0, 'W'), {w: 1.0, h: 2.0, d: .45, c: '#4a3a2c', mirror: false});
    // 厨房：东墙燃气灶 + 油烟机、北窗下水槽、双开门冰箱、吊柜
    const k1 = fr(5.95, 8.9, 'W'); FURN.counter(k1, {w: 2.6, d: .6, body: '#f2f0ea', top: '#3a3a3a'}); FURN.stove(k1, .2, .3, {c: '#1e1e20'}); FURN.hood(k1, .2, {y: 1.55, w: .8, c: '#c8ccce'}); FURN.kettle(k1, .9, .3); FURN.condiments(k1, -.8, .45);
    const k2 = fr(4.4, D - .12, 'S'); FURN.counter(k2, {w: 1.4, d: .6, body: '#f2f0ea', top: '#3a3a3a'}); FURN.sink(k2, 0, .3); FURN.bowls(k2, .5, .35); FURN.riceCooker(k2, -.5, .3);
    if(fitted){
        const v=WP.v(8.9),u=WP.u(5.95);
        FURN.wallCab(f.raw.fr(u,v-.79,'W'),{w:.93,y0:1.49,y1:2.38});
        FURN.wallCab(f.raw.fr(u,v+1.0,'W'),{w:.56,y0:1.49,y1:2.38});
        const end=WP.u(4.4)+.7, gap=u-end-.024;
        if(gap>.2)FURN.counter(f.raw.fr(end+.5*gap,WP.v(D-.12),'S'),{w:gap,d:.55,top:'#3a3a3a'});
      }else FURN.wallCab(fr(5.95, 8.9, 'W'), {w: 1.2, y0: 1.5, y1: 2.3, c: '#f2f0ea'}); FURN.fridge2(fr(4.2, 6.45, 'N'), {c: '#d8d6d0'}); lamp(4.8, 8.6, .22);
    addIA({id: 'fridge', u: 4.2, v: 7.7, r: .7, own: true, label: () => ['开冰箱', ctx.grocery ? '放菜、取菜 · 拿瓶杨桃汁' : '拿瓶杨桃汁 · 体力 +10'], act: () => KIT.fridge({n: '冰箱里的冰镇杨桃汁', id: 'home_ytz', st: 12})});
    addIA({id: 'cook', u: 4.9, v: 8.9, r: .8, own: true, label: () => ['做饭', '燃气灶 · 炖姜母鸭或照菜谱做家常菜'], act: () => KIT.cook([5.65, 8.7], ['egg', 'greens', 'shrimp', 'clam', 'fish', 'noodle'], {n: '炖一锅姜母鸭', id: 'home_jmy', st: 30, d: '老姜、麻油炖的番鸭，满屋子香'})});
    // 洗衣房：两台洗衣机、洗衣池
    if(fitted)fr(8.35,D-.12,'S').furnishing(fit,'laundry');
      FURN.washer(fr(8.0, D - .12, 'S')); FURN.washer(fr(8.7, D - .12, 'S'), {c: '#d8dade'}); {const sk = fr(CU1 - .05, 8.6, 'W'); FURN.counter(sk, {w: .9, d: .55, body: '#e8e6e0', top: '#cfcbc2'}); FURN.sink(sk, 0, .28);} lamp(8.6, 9.0, .18);
    addIA({id: 'washer', u: 8.4, v: 9.4, r: .6, own: true, label: () => ['洗一桶衣服', '洗衣房 · 洗完直接烘干'], act: () => KIT.washer()});
    // 客房套间：1.5 米床、床头柜、衣柜；客卫（淋浴、坐便、台盆）
    f.rigid(11.1, 6.46, () => {FURN.bed(fr(11.1, 6.46, 'N'), {w: 1.5, l: 2.0, wood: '#4a3a2c', sheet: '#e8e2d8', turn: '#8a7a66', head: '#5a4432', headH: 1.05, foot: false}); FURN.nightstand(fr(10.05, 6.46, 'N'), '#4a3a2c'); FURN.nightstand(fr(12.15, 6.46, 'N'), '#4a3a2c');}, 'u');
    FURN.wardrobe(fr(11.95, 9.4, 'W'), {w: 1.6, h: 2.3, d: .55, c: '#ece9e3', mirror: false}); lamp(11.1, 7.6, .24); lamp(13.0, 9.4, .14);
    FURN.toilet(fr(W - .12, 8.9, 'W'), {c: '#f8f8f6'}); FURN.vanity(fr(12.6, D - .12, 'S'), {w: .7}); FURN.mirrorCab(fr(12.6, D - .12, 'S'), {w: .6}); FURN.shower(fr(W - .12, 9.95, 'W'), {curtain: null, w: .85, d: .85});
    addIA({id: 'bed3', u: 10.6, v: 8.8, r: .8, own: true, label: () => ['在客房睡一觉', '体力回满'], act: () => KIT.sleep()});
    addIA({id: 'shower3', u: 12.9, v: 9.7, r: .6, own: true, label: () => ['冲个热水澡', '客卫 · 体力 +30'], act: () => KIT.shower([13.45, 9.95])});
    panel(6.05, 3.0, 1.35, 'E', 'sw', 3); panel(CU1 - .05, 2.25, 1.35, 'W', 'sw'); panel(.15, 6.0, .35, 'E', 'so'); panel(5.95, 7.55, 1.35, 'W', 'sw'); panel(CU1 + .05, 7.8, 1.35, 'E', 'sw');
    // 院子里的交互：锦鲤池、后院烧烤
    f.raw.addIA({id: 'pond', u: YU(3.0), v: YV(-2.2), r: 1.2, label: () => ['看锦鲤', '前院锦鲤池'], act: () => toast('前院锦鲤池', night() ? '池子里的灯亮着，锦鲤慢慢游' : '三条锦鲤围过来讨吃的')});
    f.raw.addIA({id: 'bbq', u: YU(8.1), v: YV(D + 1.7), r: .9, own: true, label: () => ['烧烤', '后院木平台 · 沙茶烤肉串'], act: () => f.raw.KIT.cook([YU(8.1), YV(D + 2.5)], [], {n: '烤一盘沙茶肉串', id: 'home_bbq', st: 25, d: '刷上沙茶酱的猪肉串、鱿鱼，烟往仙岳山那边飘'})});
  });

  // ===== 2F：家庭厅（俯看客厅）、主卧套房（衣帽间、主卫浴缸、南阳台）、两间儿童房、儿童卫 =====
  mk(2, Y2, 3.0, [-.3, -1.6, W + .3, D + .3], f => {
    const {B: b, floor, ceiling, wall, tiles, picture, lamp, panel, addWalk, addSolid, addIA, KIT, fr} = f, X = extW(f, 2, F2), gm = f.glassM;
    floor(6, FO, CU1, CV0, 'wood', WOOD); floor(6, CV0, CU0, D, 'wood', WOOD); floor(0, VO, 6, 6.4, 'wood', WOOD); floor(0, 6.4, 3, D, 'wood', WOOD); floor(3, 6.4, 6, D, 'wood', WOOD);
    floor(CU0, CV1, CU1, D, 'tile', BATH); floor(CU1, 0, W, 5.2, 'wood', WOOD); floor(CU1, 5.2, 11.6, D, 'tile', BATH); floor(11.6, 5.2, W, D, 'wood', WOOD); floor(CU1, -1.4, W, 0, 'tile', ['#cfc8bc', '#a49c8e', .6]);
    ceiling(6, FO, CU1, CV0); ceiling(6, CV0, CU0, D); ceiling(0, VO, 6, D); ceiling(CU0, CV1, CU1, D); ceiling(CU1, 0, W, D);
    for (const r of [[6, FO, CU1, CV0], [6, CV0, CU0, D], [0, VO, 6, 6.4], [0, 6.4, 3, D], [3, 6.4, 6, D], [CU0, CV1, CU1, D], [CU1, 0, W, 5.2], [CU1, 5.2, 11.6, D], [11.6, 5.2, W, D], [CU1, -1.4, W, 0]]) addWalk(...r);
    X.S(0, 6); X.S(6, CU1); X.S(CU1, W); X.N(0, W); X.W(0, 0, D); X.E(0, D);
    // 挑空栏杆（玻璃 + 深色扶手）：家庭厅南沿、走廊西沿；挑空顶比这层吊顶高，边上一道梁
    for (const [u0, u1, v0, v1] of [[0, 6, VO - .03, VO + .03], [5.97, 6.03, FO, VO], ...(FO ? [[6, CU1, FO - .03, FO + .03]] : [])]) {b(u0, u1, 0, 1.05, v0, v1, gm); b(u0 - .01, u1 + .01, 1.05, 1.1, v0 - .02, v1 + .02, '#3a3836'); addSolid(u0 - .05, v0 - .05, u1 + .05, v1 + .05, 0, 1.1);}
    b(0, 6, 3.0, F2, VO - .06, VO + .06, '#f2f0ea'); b(5.94, 6.06, 3.0, F2, FO, VO, '#f2f0ea'); if (FO) b(6, CU1, 3.0, F2, FO - .06, FO + .06, '#f2f0ea');
    core(f, F2); stairs(f, F2);
    // 内墙
    wall(0, 6.4, 3, 6.4, [[1.0, 1.9, 0, 2.1, 'door', 1]]); wall(3, 6.4, 6, 6.4, [[4.8, 5.7, 0, 2.1, 'door', 1]]); wall(3, 6.4, 3, D); wall(6, 6.4, 6, D);
    wall(CU0, CV1, CU0, D, [[8.4, 9.2, 0, 2.1, 'door', 1]]); wall(CU1, 0, CU1, CV0, [[1.0, 1.9, 0, 2.1, 'door', 1]]); wall(CU1, CV1, CU1, D);
    wall(CU1, 5.2, W, 5.2, [[12.2, 13.1, 0, 2.1, 'door', 1]]); wall(11.6, 5.2, 11.6, D, [[6.0, 6.8, 0, 2.1, 'door', -1]]);
    addSolid(CU1, -1.45, W, -1.35, 0, 1.1); addSolid(CU1 - .05, -1.4, CU1 + .05, 0, 0, 1.1); addSolid(W - .05, -1.4, W + .05, 0, 0, 1.1);
    tiles(CU0 + .06, D - .13, CU1 - .05, D - .13, 0, 2.4, 'S', 0); tiles(CU1 - .05, CV1 + .06, CU1 - .05, D - .13, 0, 2.4, 'W', 0); tiles(CU1 + .05, D - .13, 11.55, D - .13, 0, 2.4, 'S', 0); tiles(CU1 + .064, 5.25, CU1 + .064, D - .13, 0, 2.4, 'E', 0);
    // 走廊（门厅上方）：绿植、吸顶灯
    FURN.plant(fr(FO ? 6.4 : 9.4, FO ? 2.2 : .4, 'N'), 0, 0, {s: 1.1, pot: '#3a3836'}); lamp(7.9, 1.3, .2); lamp(6.7, 8.4, .16);
    // 家庭厅：沙发朝南看挑空的客厅、小桌和积木
    f.trough(0, VO, 6, 6.4, {w: .35});
    FURN.sofa(fr(3.2, 6.34, 'S'), {w: 2.4, c: '#b8ac98', leg: '#2a2a2a', d: .9, pil: ['#7a8a96', '#e8dcc4']});
    {const t = fr(3.2, 4.75, 'N'); FURN.table(t, {w: 1.0, d: .55, h: .45, c: '#4a3a2c'}); for (const [x, z, c] of [[-.3, .2, '#e8742e'], [0, .3, '#3a8ad8'], [.25, .15, '#e8c84a']]) t.B(x - .05, x + .05, .45, .55, z - .05, z + .05, c);} lamp(3.2, 5.3, .26);
    // 儿童房 1（西）：1.2 米床（床头靠西墙）、书桌、衣柜
    if(fitted){fr(1.22,8.22,'N').furnishing(fit,'child');fr(4.81,8.22,'N').furnishing(fit,'child',{pink:true});}
      FURN.bed(fr(.12, 9.8, 'E'), {w: 1.2, l: 2.0, wood: '#e8e4dc', sheet: '#8ab4d8', turn: '#f4f4ee', head: '#a8c8e0', headH: .95, foot: false});
    FURN.desk(fr(2.95, 8.0, 'W'), {w: 1.0, c: '#e8e4dc', lampC: '#d8a040'}); FURN.chair(fr(2.2, 8.0, 'W'), 0, 0, '#d8a040'); FURN.wardrobe(fr(2.4, 6.45, 'N'), {w: 1.0, h: 2.2, d: .55, c: '#ebe7df', mirror: false}); lamp(1.5, 8.4, .24);
    addIA({id: 'bed2', u: 1.2, v: 8.5, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    // 儿童房 2（东）
    FURN.bed(fr(5.94, 9.8, 'W'), {w: 1.2, l: 2.0, wood: '#e8e4dc', sheet: '#e8b4b4', turn: '#f4f4ee', head: '#e8c8c8', headH: .95, foot: false});
    FURN.desk(fr(3.05, 8.0, 'E'), {w: 1.0, c: '#e8e4dc', lampC: '#3a8ad8'}); FURN.chair(fr(3.8, 8.0, 'E'), 0, 0, '#3a8ad8'); FURN.wardrobe(fr(3.6, 6.45, 'N'), {w: 1.0, h: 2.2, d: .55, c: '#ebe7df', mirror: false}); lamp(4.5, 8.4, .24);
    addIA({id: 'bed4', u: 4.9, v: 8.5, r: .8, own: true, label: () => ['在儿童房睡一觉', '体力回满'], act: () => KIT.sleep()});
    // 儿童卫：台盆、坐便、淋浴
    FURN.vanity(fr(8.7, CV1 + .06, 'N'), {w: .8}); FURN.mirrorCab(fr(8.7, CV1 + .06, 'N'), {w: .7}); FURN.toilet(fr(CU1 - .05, 7.7, 'W'), {c: '#f8f8f6'}); FURN.shower(fr(CU1 - .05, 9.9, 'W'), {curtain: null, w: .9, d: .9}); lamp(8.4, 8.6, .14);
    addIA({id: 'shower2', u: 8.5, v: 9.6, r: .6, own: true, label: () => ['冲个热水澡', '儿童卫 · 体力 +30'], act: () => KIT.shower([9.2, 9.9])});
    // 主卧：1.8 米床（床头靠西墙）、床头柜、看景单椅、斗柜、地毯；南阳台推拉门
    f.trough(CU1, 0, W, 5.2, {w: .4});
    if (NEW) {   // 生图建模 v778（总策划）：37 ㎡ 主卧补齐——床往南挪 1 米让出北墙整面衣柜，东北角梳妆台，床尾凳，东墙电视柜 + 挂墙电视，单椅边上小圆几；坐标是放大后的
      const Rw = f.raw, RF = Rw.fr, U1 = nCU1, BV = 4.0, Wd = W_ - .12;
      FURN.bed(RF(U1 + .06, BV, 'E'), {w: 1.8, l: 2.0, wood: '#4a3a2c', sheet: '#e8e2d8', turn: '#8a7a66', pillow: '#f4f2ec', head: '#5a4432', headH: 1.25, foot: false});
      FURN.nightstand(RF(U1 + .06, BV - 1.18, 'E'), '#4a3a2c'); FURN.nightstand(RF(U1 + .06, BV + 1.18, 'E'), '#4a3a2c');
      {const bb = RF(U1 + 2.32, BV, 'E'); bb.B(-.75, .75, .3, .38, 0, .42, '#3a2e24'); bb.B(-.73, .73, .38, .48, .01, .41, '#b8a890'); for (const [x, z] of [[-.7, .04], [.7, .04], [-.7, .38], [.7, .38]]) bb.B(x - .025, x + .025, 0, .3, z - .025, z + .025, '#2a2a2a'); bb.solid(-.75, .75, 0, .42, .48);}   // 床尾凳
      for (const u of [U1 + .82, U1 + 2.3]) FURN.wardrobe(RF(u, WP.v(5.2) - .07, 'S'), {w: 1.46, h: 2.45, d: .6, c: '#e6e1d8', mirror: false});   // 北墙整面衣柜（两组 2.9 米）
      Rw.B(U1 + .07, U1 + 3.05, 2.45, 2.52, WP.v(5.2) - .7, WP.v(5.2) - .06, '#d8d2c6');
      {const dt = RF(W_ - 1.05, WP.v(5.2) - .07, 'S'); FURN.desk(dt, {w: .85, d: .45, c: '#e8e2d8', lampC: '#c8b27a'}); dt.B(-.32, .32, 1.0, 1.82, .0, .03, '#8a7a66'); dt.B(-.29, .29, 1.03, 1.79, .03, .035, Rw.glassM || '#cfd8dc'); FURN.stool(dt, 0, .78, '#e8dcc4');}   // 梳妆台 + 镜子 + 凳
      const TVV = WP.v(5.2) - .82; FURN.counter(RF(Wd, TVV, 'W'), {w: 1.2, d: .45, h: .55, body: '#4a3a2c', top: '#3a2e24'}); Rw.B(W_ - .17, W_ - .135, 1.08, 1.7, TVV - .53, TVV + .53, '#141416'); Rw.addTV(W_ - .14, TVV, 1.39, 1.0, .58, 'W');   // 电视柜 + 挂墙电视：挂在百叶窗北边那段实墙上（v779 挡在窗前，总策划要挪）
      Rw.addIA({id: 'tv2', u: W_ - 1.4, v: TVV - .4, r: .7, label: () => [f.tvOn() ? '关电视' : '开电视', '主卧 55 寸电视'], act: () => KIT.tv()});
      {const st = RF(Wd, .45, 'W'); st.C(.0, .25, .22, .52, .55, '#e8e4dc', 16); st.C(0, .25, .025, 0, .52, '#3a3a3a', 6); st.solid(-.22, .22, .03, .47, .55);}   // 单椅边上的小圆几
      rug(Rw, U1 + 1.9, BV, 2.8, 3.2, '#b8ac98', '#5a4432');
      if(!renewed)Rw.picture(U1 + .07, BV, 1.95, 1.4, .55, 'E', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.fillStyle = '#5a7a5a'; q.beginPath(); q.moveTo(0, h * .8); q.quadraticCurveTo(w * .4, h * .2, w, h * .7); q.lineTo(w, h); q.lineTo(0, h); q.fill();});
      Rw.addIA({id: 'bed', u: U1 + 1.4, v: BV, r: .9, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 1.8 米大床'], act: () => KIT.sleep()});
      FURN.sofa(fr(W - .12, 1.0, 'W'), {w: .85, c: '#a89880', leg: '#2a2a2a', d: .8, pil: ['#e8dcc4', '#e8dcc4']}); FURN.floorLamp(fr(W - .3, 1.9, 'W'), 0, 0, {c: '#5b4a38'}); lamp(11.6, 2.8, .3);
    } else {
    f.rigid(CU1 + .06, 3.6, () => {FURN.bed(fr(CU1 + .06, 3.9, 'E'), {w: 1.8, l: 2.0, wood: '#4a3a2c', sheet: '#e8e2d8', turn: '#8a7a66', pillow: '#f4f2ec', head: '#5a4432', headH: 1.25, foot: false});
    FURN.nightstand(fr(CU1 + .06, 2.65, 'E'), '#4a3a2c'); FURN.nightstand(fr(CU1 + .06, 4.98, 'E'), '#4a3a2c');}, 'v');   // 床和两个床头柜整组挪（不拉开）
    FURN.sofa(fr(W - .12, 1.0, 'W'), {w: .85, c: '#a89880', leg: '#2a2a2a', d: .8, pil: ['#e8dcc4', '#e8dcc4']}); FURN.floorLamp(fr(W - .3, 1.9, 'W'), 0, 0, {c: '#5b4a38'});
    FURN.counter(fr(W - .12, 4.5, 'W'), {w: 1.0, d: .45, h: .8, body: '#4a3a2c', top: '#3a2e24'});
    rug(f, 12.0, 3.9, 1.6, 2.4, '#b8ac98', '#5a4432'); lamp(11.6, 2.8, .3);
    picture(CU1 + .07, 3.9, 1.95, 1.4, .55, 'E', (q, w, h) => {q.fillStyle = '#efece4'; q.fillRect(0, 0, w, h); q.fillStyle = '#5a7a5a'; q.beginPath(); q.moveTo(0, h * .8); q.quadraticCurveTo(w * .4, h * .2, w, h * .7); q.lineTo(w, h); q.lineTo(0, h); q.fill(); q.strokeStyle = '#5a4432'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    addIA({id: 'bed', u: 12.3, v: 3.9, r: .9, own: true, label: () => [night() ? '睡到天亮' : '睡个午觉（睡到傍晚）', '主卧 · 1.8 米大床'], act: () => KIT.sleep()});
    }
    // 阳台：小圆桌、两把椅子、绿植
    if(fitted)fr(11.9,-.8,'S').furnishing(fit,'balcony');
      {const bt = fr(11.9, -.8, 'S'); bt.C(0, 0, .25, .55, .58, '#e8e4dc', 16); bt.C(0, 0, .03, 0, .55, '#3a3a3a', 6);} FURN.chair(fr(11.1, -.8, 'S'), 0, 0, '#5a4432'); FURN.chair(fr(12.7, -.8, 'S'), 0, 0, '#5a4432'); FURN.plant(fr(13.5, -1.0, 'S'), 0, 0, {s: .9});
    addIA({id: 'view', u: 11.9, v: -.3, r: .7, label: () => ['看看外面', '主卧阳台'], act: () => toast('巴厘香墅', night() ? '仙岳路的车灯一串一串，SM 那边的灯牌亮着' : '前院绿篱修得方方正正，南边就是仙岳路')});
    // 衣帽间：东墙一整排开放衣柜、北墙一段、软凳
    {const cl = (fx, w) => {for (const x of [-w / 2, w / 2 - .03]) fx.B(x, x + .03, 0, 2.4, 0, .55, '#d9cfc0'); fx.B(-w / 2, w / 2, 2.37, 2.4, 0, .55, '#d9cfc0'); fx.B(-w / 2, w / 2, 1.7, 1.73, 0, .55, '#d9cfc0');
      const C = ['#3a3e48', '#e8e4dc', '#8a6a5a', '#c8b8a0', '#5a6a7a', '#f2f2ee', '#9a3a3a']; const n = Math.floor(w / .07); for (let i = 0; i < n; i++) {const x = -w / 2 + .04 + i * (w - .08) / n; fx.B(x - .012, x + .012, .7, 1.62, .08, .47, C[i % C.length]);} fx.solid(-w / 2, w / 2, 0, .55);};
      cl(fr(W - .12, 8.0, 'W'), 4.4); cl(fr(12.3, D - .12, 'S'), 1.2); f.Cy(12.2, 7.9, .3, 0, .45, '#b8ac98', 16); addSolid(11.9, 7.6, 12.5, 8.2, 0, .45);} lamp(12.6, 7.9, .18);
    // 主卫（从衣帽间进）：浴缸、双台盆、坐便
    if(fitted)fr((CU1+.06+10.61)*.5,(8.4+D-.13)*.5,'S').furnishing(fit,'bath');else {b(CU1 + .06, 10.61, 0, .55, 8.4, D - .13, '#f4f4f2'); b(CU1 + .12, 10.55, .5, .552, 8.46, D - .19, '#cfe0e8'); b(CU1 + .3, CU1 + .36, .55, .9, 9.35, 9.41, '#c8ccce'); } addSolid(CU1, 8.4, 10.61, D, 0, .55);
    FURN.vanity(fr(CU1 + .06, 6.3, 'E'), {w: 1.2, n: 2, c: '#3a3e42', top: '#ece8e1'}); FURN.mirrorCab(fr(CU1 + .06, 6.3, 'E'), {w: 1.1, y0: 1.15, y1: 1.95, c: '#3a3e42'}); FURN.toilet(fr(CU1 + .06, 7.65, 'E'), {c: '#f8f8f6'}); lamp(10.7, 7.8, .16);
    addIA({id: 'bath', u: 11.0, v: 9.3, r: .6, own: true, label: () => ['泡个热水澡', '主卫浴缸 · 体力 +40'], act: () => KIT.bath([10.2, 9.4])});
    panel(CU1 + .05, 2.2, 1.35, 'E', 'sw', 2); panel(CU0 - .07, 3.2, 1.35, 'W', 'sw'); panel(1.5, 6.35, 1.35, 'S'); panel(4.5, 6.35, 1.35, 'S'); panel(13.6, 5.15, .35, 'S', 'so');
  });

  // ===== 3F：书房、长辈房、茶室、健身房、卫生间、西露台 =====
  mk(3, Y3, 2.9, [-.4, -.4, W + .3, D + .4], f => {
    const {B: b, floor, ceiling, wall, picture, lamp, panel, addWalk, addSolid, addIA, KIT, fr} = f, X = extW(f, 3, F3), gm = f.glassM;
    floor(6, 0, CU1, CV0, 'wood', WOOD); floor(6, CV0, CU0, D, 'wood', WOOD); floor(UB, 0, 6, 5, 'wood', WOOD); floor(UB, 5, 6, D, 'wood', WOOD); floor(CU0, CV1, CU1, D, 'tile', BATH);
    floor(CU1, 0, W, 5.2, 'wood', ['#3a2e24', '#2e241c', 1.2]); floor(CU1, 5.2, W, D, 'tile', ['#3a3c40', '#2a2c30', .6]);
    {const t = f.tex(128, 128, (q, w, h) => {q.fillStyle = '#8a6646'; q.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) {q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(x, 0, 2, h); q.fillStyle = `rgba(255,220,180,${Math.random() * .12})`; q.fillRect(x + 2, 0, 14, h);}}); t.repeat.set((UB_ + .35) / 1.0, (D + .7) / 1.0);
      const o = f.raw.one(new T.PlaneGeometry(UB_ + .35, D_ + .7), f.TM(t, {r: .9}), (UB_ - .35) / 2, .015, D_ / 2); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;}
    ceiling(6, 0, CU1, CV0); ceiling(6, CV0, CU0, D); ceiling(UB, 0, 6, D); ceiling(CU0, CV0, CU1, D); ceiling(CU1, 0, W, D);
    for (const r of [[6, 0, CU1, CV0], [6, CV0, CU0, D], [UB, 0, 6, 5], [UB, 5, 6, D], [CU0, CV1, CU1, D], [CU1, 0, W, 5.2], [CU1, 5.2, W, D], [-.3, -.3, UB, D + .3]]) addWalk(...r);
    X.S(UB, 6); X.S(6, CU1); X.S(CU1, W); X.N(UB, W); X.W(UB, 0, D); X.E(0, D);
    addSolid(-.3, -.32, UB, -.2, 0, 1.15); addSolid(-.3, D + .2, UB, D + .32, 0, 1.15); addSolid(-.32, -.3, -.2, D + .3, 0, 1.15);   // 露台栏杆（样子在外壳里）
    // 楼梯口（顶层）：东半边下面是 2F 上来的那跑，加玻璃栏杆；楼梯间有吊顶
    core(f, F3, true); b(CM - .02, E1, 0, 1.05, CV0 - .03, CV0 + .03, gm); b(CM - .03, E1, 1.05, 1.1, CV0 - .04, CV0 + .04, '#3a3836');
    {const Cy = f.Cy; Cy(CM, 4.6, .005, 2.2, 2.9, '#2a2a2a', 4); Cy(CM, 4.6, .22, 2.0, 2.2, '#e8dcc4', 16); Cy(CM, 4.6, .2, 1.99, 2.0, f.lampM, 16); f.lightAt(CM, 4.6, 3.0, 1.8);}
    // 内墙
    wall(6, 0, 6, 5, [[.6, 1.5, 0, 2.1, 'door', -1]]); wall(6, 5, 6, D, [[5.4, 6.3, 0, 2.1, 'door', -1]]); wall(UB, 5, 6, 5);
    wall(CU0, CV1, CU0, D, [[8.4, 9.2, 0, 2.1, 'door', 1]]); wall(CU1, 0, CU1, CV0, [[1.0, 1.9, 0, 2.1, 'door', 1]]); wall(CU1, CV1, CU1, D); wall(CU1, 5.2, W, 5.2, [[10.4, 11.3, 0, 2.1, 'door', 1]]);
    lamp(7.9, 1.3, .2); lamp(6.7, 8.4, .14);
    // 书房：南窗下大书桌、整面书柜、单人沙发；西墙推拉门出露台
    if(fitted)fr(3.8,.12,'N').furnishing(fit,'office');
      FURN.desk(fr(3.8, .12, 'N'), {w: 1.6, c: '#4a3a2c', lampC: '#2a2a2a'}); FURN.chair(fr(3.8, .9, 'N'), 0, 0, '#2a2a2a'); FURN.bookshelf(fr(3.8, 4.95, 'S'), {w: 3.0, h: 2.4, d: .34, c: '#4a3a2c'});
    FURN.sofa(fr(5.94, 3.4, 'W'), {w: .85, c: '#6a5a4a', leg: '#2a2a2a', d: .8, pil: ['#e8dcc4', '#e8dcc4']}); FURN.plant(fr(UB + .4, 4.5, 'E'), 0, 0, {s: 1.0}); lamp(3.8, 2.4, .26);
    addIA({id: 'read', u: 3.8, v: 2.6, r: .8, label: () => ['看会儿书', '书房 · 整面书柜'], act: () => toast('书房', night() ? '台灯下翻了几页《厦门老街》' : '南窗的光正好，翻了几页《鼓浪屿往事》')});
    // 长辈房：1.5 米床（床头靠南墙）、床头柜、衣柜、北窗下小茶桌
    FURN.bed(fr(3.8, 5.06, 'N'), {w: 1.5, l: 2.0, wood: '#5a4432', sheet: '#e8e2d0', turn: '#9a7a5a', head: '#4a3a2c', headH: 1.05, foot: false}); FURN.nightstand(fr(2.6, 5.06, 'N'), '#4a3a2c'); FURN.nightstand(fr(5.0, 5.06, 'N'), '#4a3a2c');
    FURN.wardrobe(fr(5.94, 8.8, 'W'), {w: 1.6, h: 2.2, d: .55, c: '#ebe7df', mirror: false}); FURN.table(fr(3.0, D - .12, 'S'), {w: .9, d: .6, c: '#5a3a24'}); FURN.chair(fr(2.5, 9.5, 'W'), 0, 0, '#5a3a24'); FURN.chair(fr(3.5, 9.5, 'E'), 0, 0, '#5a3a24'); lamp(3.8, 7.8, .24);
    addIA({id: 'bed5', u: 3.8, v: 7.6, r: .8, own: true, label: () => ['在长辈房睡一觉', '体力回满'], act: () => KIT.sleep()});
    // 茶室：茶台 + 茶凳、书柜（北墙）、画
    if(fitted)fr(11.9,2.3,'N').furnishing(fit,'tea');
      {const tt = fr(11.9, 2.3, 'N'); FURN.table(tt, {w: 1.2, d: .6, h: .6, c: '#5a3a24', top: '#6a4a30'}); tt.B(-.35, .15, .6, .64, .1, .45, '#3a2a1c'); for (const [x, z] of [[-.25, .2], [-.12, .3], [0, .2]]) tt.C(x, z, .03, .64, .68, '#f2ece0', 8); tt.C(-.12, .28, .05, .64, .74, '#7a3a2a', 10);
      FURN.stool(fr(11.9, 1.9, 'N'), 0, 0, '#5a3a24'); FURN.stool(fr(11.9, 3.25, 'N'), 0, 0, '#5a3a24');} FURN.bookshelf(fr(12.0, 5.14, 'S'), {w: 3.0, h: 2.4, d: .34, c: '#4a3a2c'}); FURN.plant(fr(W - .4, .5, 'W'), 0, 0, {s: 1.0}); lamp(11.9, 2.6, .26);
    picture(CU1 + .07, 3.9, 1.6, 1.4, .7, 'E', (q, w, h) => {q.fillStyle = '#ece6da'; q.fillRect(0, 0, w, h); q.fillStyle = '#3a5a3a'; for (let i = 0; i < 9; i++) {q.beginPath(); q.ellipse(w * (.2 + i * .08), h * (.4 + (i % 3) * .12), w * .06, h * .2, .6, 0, 6.3); q.fill();} q.strokeStyle = '#5a4432'; q.lineWidth = 8; q.strokeRect(0, 0, w, h);});
    addIA({id: 'tea', u: 11.0, v: 2.6, r: .6, own: true, label: () => ['泡一壶功夫茶', '茶室 · 大红袍 · 体力 +8'], act: () => KIT.tea([11.78, 2.58])});
    // 健身房：跑步机、哑铃架、瑜伽垫、整面镜子
    b(12.4, 13.5, 0, .22, 6.0, 8.2, '#2a2a2c'); b(12.5, 13.4, .22, .24, 6.1, 8.1, '#1a1a1a'); for (const u of [12.45, 13.45]) b(u - .03, u + .03, .22, 1.25, 7.9, 7.96, '#3a3a3e'); b(12.4, 13.5, 1.2, 1.32, 7.85, 8.1, '#2a2a2c'); addSolid(12.4, 6.0, 13.5, 8.2, 0, 1.3);
    {const rk = fr(W - .12, 9.6, 'W'); rk.B(-.6, .6, 0, .9, 0, .4, '#2a2a2e'); for (let i = 0; i < 5; i++) {const x = -.48 + i * .24; rk.C(x, .2, .06, .9, .92, '#5a5a5e', 8); rk.B(x - .09, x + .09, .9, .96, .14, .26, '#3a3a3e');} rk.solid(-.6, .6, 0, .4);}
    b(10.4, 11.4, 0, .012, 7.4, 9.4, '#3a8a8a'); b(CU1 + .06, CU1 + .08, .3, 2.2, 6.0, 9.6, '#cfe0e8'); lamp(11.9, 7.8, .26);
    addIA({id: 'run', u: 12.0, v: 7.1, r: .8, own: true, label: () => ['跑步机上跑一会儿', '健身房'], act: () => toast('跑了 20 分钟', '出了一身汗，窗外能看见仙岳山')});
    // 卫生间
    FURN.vanity(fr(8.7, CV1 + .06, 'N'), {w: .8}); FURN.mirrorCab(fr(8.7, CV1 + .06, 'N'), {w: .7}); FURN.toilet(fr(CU1 - .05, 7.7, 'W'), {c: '#f8f8f6'}); FURN.shower(fr(CU1 - .05, 9.9, 'W'), {curtain: null, w: .9, d: .9}); lamp(8.4, 8.6, .14);
    // 露台：两张户外躺椅、绿植
    FURN.sofa(fr(-.2, 6.2, 'E'), {w: 1.6, c: '#e8e2d6', leg: '#5a4432', d: .8, pil: ['#4a8a8a', '#e8a040']}); FURN.sofa(fr(-.2, 8.4, 'E'), {w: 1.6, c: '#e8e2d6', leg: '#5a4432', d: .8, pil: ['#4a8a8a', '#e8a040']});
    for (const [u, v, s] of [[.4, .3, 1.2], [.4, 4.4, 1.0], [.4, D - .3, 1.1]]) FURN.plant(fr(u, v, 'N'), 0, 0, {s, pot: '#8a7a66', leaf: '#3f6f3a'});
    addIA({id: 'view', u: .8, v: 2.0, r: 1.0, label: () => ['看风景', '三楼露台'], act: () => toast('三楼露台', night() ? '仙岳路的车流在脚下，北边仙岳山黑黢黢的' : '北边是仙岳山，四周一片深灰屋顶的别墅，东边就是 SM')});
    panel(6.05, .5, 1.35, 'E', 'sw', 2); panel(CU1 + .05, 2.2, 1.35, 'E', 'sw'); panel(5.95, 4.6, 1.35, 'W', 'sw'); panel(CU1 + .05, 5.5, 1.35, 'E', 'sw');
  });

  // ===== B1：家庭影院（西）、电竞房（东）、吧台休息区（北）、楼梯厅 =====
  mk(0, Y0, 3.4, [-.3, -.3, W + .3, D + .3], f => {
    const {B: b, Cy, Sp, floor, ceiling, wall, picture, lamp, pool, lightAt, addWalk, addSolid, addIA, KIT, fr, one, tex, glassM, menu} = f;
    const glow = (c, o = {}) => {const m = new T.MeshBasicMaterial(Object.assign({color: c, toneMapped: false}, o)); m.userData.toy = true; return m;};
    const gbox = (a0, a1, y0, y1_, b0, b1, m) => {const [u0, u1] = f.W.eu(a0, a1), [v0, v1] = f.W.ev(b0, b1); return f.raw.one(new T.BoxGeometry(u1 - u0, y1_ - y0, v1 - v0), m, (u0 + u1) / 2, (y0 + y1_) / 2, (v0 + v1) / 2);};
    const cvT = (w, h, draw) => {const [c, q] = ctx.cv(w, h); draw(q, w, h); const t = ctx.ctex(c, false); t.colorSpace = T.SRGBColorSpace; return t;};
    // 抬高的家具框架（影院阶梯上的沙发）：fr 的所有零件整体往上挪 y
    const frY = (u, v, dir, y) => {const q = fr(u, v, dir); return Object.assign({}, q, {pad: (x0,x1,y0,y1_,z0,z1,c)=>q.pad(x0,x1,y0+y,y1_+y,z0,z1,c),B: (x0, x1, y0, y1_, z0, z1, c) => q.B(x0, x1, y0 + y, y1_ + y, z0, z1, c), C: (x, z, r, y0, y1_, c, n) => q.C(x, z, r, y0 + y, y1_ + y, c, n),
      S: (x, yy, z, r, c, sy) => q.S(x, yy + y, z, r, c, sy), E: (x, yy, z, sx, sy, sz, c) => q.E(x, yy + y, z, sx, sy, sz, c), N: (x, z, r, y0, y1_, c) => q.N(x, z, r, y0 + y, y1_ + y, c), light: (x, z, r, yy = 1.3) => q.light(x, z, r, yy + y),
      solid: (x0, x1, z0, z1, y1_ = 3.4) => {const [a, c0] = q.p(x0, z0), [c1, d] = q.p(x1, z1); addSolid(Math.min(a, c1), Math.min(c0, d), Math.max(a, c1), Math.max(c0, d), y, y + y1_);}});};
    const DARK = ['#3a3633', '#2e2a28', .8];
    floor(6, 0, CU1, CV0, 'stone', DARK); floor(6, CV0, CU0, CV1, 'stone', DARK); floor(CU0, CV0, CU1, CV1, 'stone', DARK); floor(6, CV1, CU1, D, 'wood', ['#3a2a20', '#2e221a', 1.2]); floor(CU1, 0, W, D, 'wood', ['#765642', '#48382f', 1.45]);
    {const t = tex(256, 256, (q, w, h) => {q.fillStyle = '#3a1e26'; q.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,200,200'},${Math.random() * .06})`; q.fillRect(Math.random() * w, Math.random() * h, 2, 2);}
      q.fillStyle = 'rgba(200,160,90,.25)'; for (let y = 32; y < h; y += 64) for (let x = 32; x < w; x += 64) {q.beginPath(); q.arc(x + (y % 128 ? 32 : 0), y, 4, 0, 6.3); q.fill();}}); const U6 = WP.u(6); t.repeat.set(U6 / 1.6, D_ / 1.6);
      const o = f.raw.one(new T.PlaneGeometry(U6, D_), f.TM(t, {r: 1}), U6 / 2, .004, D_ / 2); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;}   // 影院地毯
    ceiling(6, 0, CU1, CV0, '#2a2624'); ceiling(6, CV0, CU0, CV1, '#2a2624'); ceiling(6, CV1, CU1, D, '#2a2624'); ceiling(0, 0, 6, D, '#0a0e22'); ceiling(CU1, 0, W, D, '#121318');
    for (const r of [[0, 0, 6, D], [6, 0, CU1, CV0], [6, CV0, CU0, CV1], [CU0, CV0, CU1, CV1], [6, CV1, CU1, D], [CU1, 0, W, D]]) addWalk(...r);
    for (const [a, b_, c, d] of [[0, 0, W, 0], [0, D, W, D], [0, 0, 0, D], [W, 0, W, D]]) wall(a, b_, c, d, [], {t: .24});
    wall(6, 0, 6, D, [[.8, 1.8, 0, 2.2, 'door', 1]]); wall(CU1, 0, CU1, CV0, [[.9, 1.8, 0, 2.1, 'door', -1]]); wall(CU1, CV1, CU1, D, [[6.5, 8.1, 0, 2.4, 'slide', 1]]);
    core(f, FB); stairs(f, FB, true);
    f.raw.addSolid(nCU0, nCV0, nCM + .05, nCV1, 0, 1.6); f.raw.addSolid(nCU0, nCV0 + nLF, nCU1, nCV1, 0, 1.6);   // 西跑底下、平台底下是储物间（实心）
    // W0、W1 是楼梯间的实际坐标，不能再换算一次，否则门板会横穿电竞房。
    f.raw.B(W0, W1, 0, 1.9, nCV0 - .005, nCV0 + .01, '#856147'); f.raw.B(W1 - .3, W1 - .26, .95, 1.05, nCV0 - .03, nCV0 - .005, '#c8b27a');   // 储物间门

    // ---------- 家庭影院：三排阶梯沙发（后排高 0.7、中排 0.35）、120 寸幕布、星空顶、侧墙吸音板 ----------
    b(.12, .16, 0, 3.4, .12, D - .12, '#2a1c22'); b(.12, 5.95, 0, 3.4, .12, .16, '#2a1c22'); b(.12, 5.95, 0, 3.4, D - .16, D - .12, '#141014');
    b(5.91, 5.95, 0, 3.4, .12, .73, '#2a1c22'); b(5.91, 5.95, 0, 3.4, 1.87, D - .12, '#2a1c22'); b(5.91, 5.95, 2.29, 3.4, .73, 1.87, '#2a1c22');
    if(!renewed)    for (let v = 1.4; v < 9.6; v += 1.3) {b(.16, .22, .6, 2.6, v - .5, v + .5, '#4a2a30'); b(5.85, 5.91, .6, 2.6, v - .5, v + .5, v < 2.2 ? '#2a1c22' : '#4a2a30');}
    const warm = glow('#ffcf8a'); for (const [u, v] of [[.24, 3.3], [.24, 6.9], [5.83, 3.3], [5.83, 6.9]]) {gbox(u - .03, u + .03, 2.05, 2.25, v - .08, v + .08, warm); lightAt(u < 3 ? .6 : 5.4, v, 2.6, 2.1);}
    for (const v of [1.2, 3.3, 5.6]) lightAt(2.5, v, 3.0, 2.9);   // 座位区几盏暗光，看得清沙发
    const rebuild=renewed&&NEW;
    if(rebuild){
      const raw=f.raw,led=glow('#ffbf76');
      for(const [left,right,from,to,y] of [[.16,6.25,.16,3.12,.7],[.16,6.25,3.12,5.46,.35],[6.25,6.92,.16,3.12,.35]]){
        raw.B(left,right,0,y,from,to,'#442b34');
        raw.one(new T.BoxGeometry(right-left,.024,.017),led,(left+right)/2,y-.033,to+.005);
        raw.one(new T.BoxGeometry(.017,.024,to-from),led,right+.005,y-.033,(from+to)/2);
      }
      ctx.surfaces.push((x,z,y)=>{
        if(!f.built()||Math.abs(y-Y0)>2)return null;
        const [u,v]=W2L(x,z);
        if(v<.16||v>5.46||u<.16||u>6.92)return null;
        if(u>6.25)return v<3.12?Y0+.35:null;
        return Y0+(v<3.12?.7:.35);
      });
    }else{
    // 阶梯（地毯面）+ 台阶前沿蓝色灯带
    const ledM = glow('#3a8cff'), stepM = '#3a2328';
    b(.16, 4.9, 0, .35, 2.4, 4.2, stepM); b(.16, 4.9, 0, .7, .16, 2.4, stepM); b(4.9, 5.4, 0, .35, .16, 2.4, stepM);
    gbox(.16, 4.9, .32, .345, 4.195, 4.21, ledM); gbox(.16, 4.9, .67, .695, 2.395, 2.41, ledM); gbox(5.395, 5.41, .32, .345, .16, 2.4, ledM);
    (ctx.surfaces = ctx.surfaces || []).push((x, z, yNow) => {if (!f.built() || Math.abs(yNow - Y0) > 2) return null; const [u, v] = W2L(x, z); if (v < .14 || v > 4.2 || u < .14 || u > 5.4) return null; if (u > 4.9) return v < 2.4 ? Y0 + .35 : null; return Y0 + (v < 2.4 ? .7 : .35);});
    // 沙发：深红皮的影院沙发，每排 4.2 米
    for (const [v, y] of [[.2, .7], [2.5, .35], [4.35, 0]]) FURN.sofa(frY(2.5, v, 'N', y), {w: 4.2, c: '#5a1e24', leg: '#1a1a1a', d: 1.0, pil: ['#2a1a1c', '#b9a27a']});
    }
    // 幕布：黑框 + 白幕（放映时投影盖在上面）、两边红丝绒帘、音箱
    if(!rebuild){    b(.4, 5.6, .45, 3.15, D - .2, D - .16, '#0c0c0c'); b(.5, 5.5, .55, 3.05, D - .22, D - .2, '#e6e6e6');
    }
    const tvO = f.addTV(3.0, D - .23, 1.8, 4.9, 2.45, 'S');
    if(rebuild){
      const center=WP.u(3),front=WP.v(D-.23)-.035,seats=[[1.22,.7],[3.91,.35],[6.36,0]];
      cinema(f.g,center,-front,0,2*center-.37,3.38,front-.16,seats.map(([v,y])=>[3.37-center,y,front-v,5,1.045]),1.8,4.9,2.45);
      for(const [v,y] of seats)f.raw.addSolid(.66,v-.51,6.09,v+.53,y,y+1.35);
      for(const s of [-1,1])f.raw.addSolid(center+s*2.89-.23,front-.68,center+s*2.89+.23,front-.2,0,1.75);
    }else{
    for (const [u0, u1] of [[.16, .5], [5.5, 5.9]]) b(u0, u1, .1, 3.3, D - .45, D - .18, '#6a1420'); b(.16, 5.9, 3.1, 3.38, D - .45, D - .18, '#6a1420');
    for (const u of [.55, 5.1]) {b(u, u + .35, 0, 1.3, D - 1.0, D - .62, '#18181a'); for (const y of [.35, .9]) Cy(u + .175, D - 1.0, .11, y - .11, y + .11, '#2e2e30', 12);} addSolid(.55, D - 1.0, .9, D - .62, 0, 1.3); addSolid(5.1, D - 1.0, 5.45, D - .62, 0, 1.3);
    }
    // 投影机（吊在后排上方）+ 放映时的光束
    b(2.75, 3.25, 3.12, 3.28, .9, 1.4, '#e8e8e8'); Cy(3.0, 1.4, .05, 3.15, 3.25, '#1a1a1a', 12); b(2.98, 3.02, 3.28, 3.4, 1.1, 1.2, '#3a3a3a');
    const beam = (() => {const A = [WP.u(3.0), 3.2, WP.v(1.42)], C = [[.55, .58], [5.45, .58], [5.45, 3.02], [.55, 3.02]].map(([u, y]) => [rebuild?WP.u(3)+u-3:WP.u(u), y, WP.v(D - .25)]), P = [];
      for (let i = 0; i < 4; i++) {const p = C[i], q = C[(i + 1) % 4]; P.push(A[0], A[1], -A[2], p[0], p[1], -p[2], q[0], q[1], -q[2]);}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const m = new T.Mesh(g, glow('#cfe0ff', {transparent: true, opacity: .05, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending})); m.visible = false; f.g.add(m); return m;})();
    // 星空顶：几百颗小星星 + 一层会闪的亮星
    const dotT = cvT(32, 32, (q, w) => {const gr = q.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, w, w);});
    const stars = (n, size) => {const P = new Float32Array(n * 3), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) {P.set([.25 + Math.random() * (WP.u(6) - .5), 3.385, -(.25 + Math.random() * (D_ - .5))], i * 3); const w = Math.random(); C.set([1, .85 + w * .15, .75 + (1 - w) * .25], i * 3);}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3)); const m = new T.PointsMaterial({size, map: dotT, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending}); const p = new T.Points(g, m); f.g.add(p); return m;};
    const st1 = stars(480, .03), st2 = stars(60, .065);
    // 选片、坐下看
    const pick = () => {const L = filmList(); if (!L.length) {toast('片库是空的'); return;}
      menu('家庭影院 · 选片', '120 寸幕布 · 星空顶', [...L.map((m, i) => ({n: `《${m.title}》`, sub: m.sub || m.en || '', act: () => {if (tvO.on) KIT.tv(); tvO.i = i; KIT.tv();}})), ...(tvO.on ? [{n: '停止放映', sub: '关掉投影机', act: () => KIT.tv()}] : [])]);};
    let seat = false; const sit = () => {const cam = ctx.camera; if (!cam) return; if (!tvO.on) {const L = filmList(); if (L.length) {tvO.i = 0; KIT.tv();}}
      const [cx, cz] = L2W(rebuild?3.37:WP.u(2.5), rebuild?4.03:WP.v(3.0)), [sx, sz] = L2W(WP.u(3.0), WP.v(D - .3)), at = new T.Vector3(sx, Y0 + 1.8, sz); seat = true; ctx.cutscene = () => {cam.position.set(cx, Y0 + .35 + 1.12, cz); cam.lookAt(at);};
      toast('坐在中排看电影', '按 空格 或 Esc 起身');};
    addEventListener('keydown', e => {if (!seat || (e.code !== 'Escape' && e.code !== 'Space') || document.querySelector('.xmgate')) return; seat = false; ctx.cutscene = null; e.stopImmediatePropagation(); e.preventDefault(); toast('起身了');}, true);
    addIA({id: 'film', u: 5.6, v: 3.2, r: .9, own: true, label: () => [tvO.on ? '换片 / 停止' : '选片放映', '家庭影院 · 投影 + 7.1 声道'], act: pick});
    addIA({id: 'sit', u: 2.5, v: 4.0, r: 1.2, own: true, label: () => ['坐下看电影', tvO.on ? '中排正中间' : '先挑一部片'], act: () => {if (!tvO.on) pick(); else sit();}});

    // ---------- 楼梯厅：电影海报、吸顶灯 ----------
    const poster = (u, t1, t2, c1, c2) => picture(u, .13, 1.55, .72, 1.02, 'N', (q, w, h) => {const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); q.fillStyle = gr; q.fillRect(0, 0, w, h);
      q.fillStyle = 'rgba(255,255,255,.85)'; q.textAlign = 'center'; q.font = `bold ${w * .13}px "Microsoft YaHei",sans-serif`; q.fillText(t1, w / 2, h * .72); q.font = `${w * .065}px "Microsoft YaHei",sans-serif`; q.fillText(t2, w / 2, h * .82);
      q.fillStyle = 'rgba(255,240,200,.6)'; q.beginPath(); q.arc(w / 2, h * .36, w * .2, 0, 6.3); q.fill(); q.strokeStyle = '#c8b27a'; q.lineWidth = 6; q.strokeRect(0, 0, w, h);});
    poster(6.8, '鹭岛之夜', '2026 · 厦门出品', '#1a2a5a', '#0a0e22'); poster(7.9, '环岛路狂飙', '速度 · 海风', '#8a2a1a', '#2a0a0a'); poster(9.0, '鼓浪屿往事', '钢琴 · 老洋楼', '#2a5a4a', '#0a1a14');
    lamp(7.9, 1.6, .2); lamp(6.7, 4.5, .14);

    // ---------- 吧台休息区：背柜酒架（暖光）、吧台 + 三把高脚凳、小沙发 ----------
    b(7.6, CU1 - .06, 0, .9, D - .62, D - .12, '#2a1e16'); b(7.6, CU1 - .06, .9, .94, D - .64, D - .12, '#d8d2c6'); gbox(7.62, CU1 - .08, 1.0, 2.7, D - .14, D - .13, glow('#e8a860'));
    for (const y of [1.4, 1.9, 2.4]) {b(7.6, CU1 - .06, y, y + .03, D - .4, D - .12, '#c8b88a'); for (let u = 7.75; u < CU1 - .1; u += .16) Cy(u, D - .26, .035, y + .03, y + .03 + .2 + (u * 7 % 1) * .08, ['#3a6a3a', '#8a3a2a', '#c8a050', '#e8e0d0', '#2a4a6a'][Math.floor(u * 13) % 5], 8);}
    addSolid(7.6, D - .64, CU1, D, 0, 2.8);
    b(7.6, 9.7, 0, 1.05, 8.3, 8.9, '#1e1612'); b(7.55, 9.75, 1.05, 1.1, 8.25, 8.95, '#e8e2d6'); gbox(7.6, 9.7, .08, .1, 8.25, 8.27, glow('#e8a860')); addSolid(7.55, 8.25, 9.75, 8.95, 0, 1.1);
    for (const u of [7.95, 8.6, 9.25]) {Cy(u, 7.85, .025, 0, .75, '#2a2a2a', 8); Cy(u, 7.85, .19, .75, .8, '#5a3a24', 16); Cy(u, 7.85, .16, .02, .04, '#2a2a2a', 12); addSolid(u - .2, 7.65, u + .2, 8.05, 0, .8);}
    for (const u of [8.0, 9.2]) {Cy(u, 8.6, .005, 2.3, 3.4, '#2a2a2a', 4); Sp(u, 2.22, 8.6, .12, glow('#ffd49a'), 1); lightAt(u, 8.6, 1.8, 2.0);}
    FURN.sofa(fr(6.06, 8.6, 'E'), {w: 1.8, c: '#6a4a3a', leg: '#1a1a1a', d: .8, pil: ['#e8c890', '#3a2a20']}); Cy(7.15, 8.6, .28, .45, .48, '#e8e2d6', 16); Cy(7.15, 8.6, .04, 0, .45, '#2a2a2a', 8); addSolid(6.85, 8.3, 7.45, 8.9, 0, .5);
    addIA({id: 'bar', u: 8.6, v: 7.2, r: .8, own: true, label: () => ['调一杯无酒精莫吉托', '吧台 · 体力 +10'], act: () => consume({kind: 'food', n: '吧台调的无酒精莫吉托', id: 'home_mojito', st: 10, daily: 3, d: '青柠、薄荷、苏打水', dailyMsg: '薄荷叶用完了，明天再调'}, ['调了一杯无酒精莫吉托', '青柠薄荷 · 体力 +10'])});

    // ---------- 电竞房：暗色墙板、RGB 灯带、霓虹墙、三套电竞桌椅 + 曲面屏、展示柜、街机、看比赛的沙发 ----------
    // 实际墙线和两个门洞统一取自 WP，饰面留出门套，灯带不跨门。
    const ep = f.raw.B, left = nCU1 + .102, right = W_ - .16, end = D_ - .16;
    const [da,db] = WP.door(.9,1.8,'v'), [sa0,sa1] = WP.op([6.5,8.1,0,2.4,'slide'],'v');
    const brass = f.M('#c89c67',{r:.32,m:.48}), walnut = '#624638', felt = '#414551';
    ep(right,W_-.12,0,3.4,.12,D_-.12,felt);
    for(const v of [.14,D_-.14]) ep(left-.04,right,0,3.4,v-.02,v+.02,'#343743');
    for(const [a,z,h] of [[.12,da-.055,0],[db+.055,sa0-.05,0],[sa1+.05,end,0],[da-.055,db+.055,2.17],[sa0-.05,sa1+.05,2.48]])
      ep(left-.04,left,h,3.4,a,z,felt);
    // 胡桃木吸音格栅，机位之间以拉丝铜线分隔。浅槽灯照亮顶棚和过道。
    const rgb = [glow('#fa9982'),glow('#68d4ed'),glow('#b89afa')];
    for(let v=.25;v<end-.06;v+=.082)ep(right-.028,right,.1,3.18,v,v+.048,walnut);
    for(let u=left+.05;u<right-.04;u+=.082)if(Math.abs(u-WP.u(11.9))>1.89)ep(u,u+.048,0,3.22,end-.032,end,walnut);
    for(const v of [.23,WP.v(3.7),WP.v(6.3),WP.v(8.95),end-.09])ep(right-.04,right-.027,.1,3.19,v,v+.024,brass);
    for(const x of [left+.04,right-.29]){
      ep(x,x+.25,3.21,3.39,.17,end,'#393339');
      ep(x+.09,x+.15,3.193,3.212,.22,end-.04,f.lampM);
    }
    for(let v=.55;v<end;v+=1.12)ep(left+.29,right-.29,3.36,3.38,v,v+.026,'#66636c');
    for(let v=1.22;v<end;v+=2.64){
      for(const x of [left+.92,right-.99]){
        f.raw.Cy(x,v,.106,3.35,3.4,brass,20); f.raw.Cy(x,v,.08,3.342,3.35,f.lampM,20);
      }
      f.raw.lightAt((left+right)/2,v,3.82,2.72);
    }
    ep(right-.055,right,.01,.095,.19,end,'#302720');
    ep(right-.057,right-.054,.09,.105,.19,end,f.lampM);
    // 霓虹墙（北墙）
    {const t = cvT(1024, 430, (q, w, h) => {q.clearRect(0, 0, w, h); const neon = (c, blur, fn) => {q.save(); q.shadowColor = c; q.shadowBlur = blur; q.strokeStyle = c; q.fillStyle = c; fn(); q.restore();};
      neon('#ff3aa8', 30, () => {q.lineWidth = 9; q.beginPath(); q.moveTo(60, 380); q.lineTo(200, 60); q.lineTo(340, 380); q.closePath(); q.stroke(); q.beginPath(); q.moveTo(70, 395); q.lineTo(954, 395); q.stroke();});
      neon('#28e6ff', 34, () => {q.font = 'bold 124px "Arial Black",Arial,sans-serif'; q.textAlign = 'left'; q.lineWidth = 7; q.strokeText('GAME ON', 330, 210);});
      neon('#ffe14a', 24, () => {q.lineWidth = 8; q.beginPath(); q.moveTo(205, 120); q.lineTo(165, 245); q.lineTo(215, 245); q.lineTo(180, 350); q.stroke();});
      neon('#c86bff', 24, () => {q.font = 'bold 64px "Microsoft YaHei",sans-serif'; q.textAlign = 'left'; q.fillText('鹭岛电竞 · 18 号战队', 360, 320);});});
      const m = glow('#ffffff', {map: t, transparent: true, depthWrite: false}); one(new T.PlaneGeometry(3.6, 1.51), m, 11.9, 2.05, D - .207);
      const u=WP.u(11.9);
      ep(u-1.89,u+1.89,1.21,2.89,end-.032,end-.002,brass);
      ep(u-1.875,u+1.875,1.225,2.875,end-.042,end-.032,'#171a29');}
    // 三套电竞桌：桌面、桌下 RGB、曲面屏（屏幕画面各不一样）、RGB 键盘、鼠标、主机；电竞椅
    const gameT = i => cvT(512, 232, (q, w, h) => {
      if (i === 0) {const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#f2a05a'); g.addColorStop(.55, '#5a3a5a'); g.addColorStop(.56, '#3a3030'); g.addColorStop(1, '#1a1414'); q.fillStyle = g; q.fillRect(0, 0, w, h);
        q.fillStyle = '#1a1420'; for (let x = 0; x < w; x += 46) q.fillRect(x, h * .55 - 20 - (x * 7 % 60), 34, 20 + (x * 7 % 60)); q.strokeStyle = '#7cff6a'; q.lineWidth = 2; q.beginPath(); q.moveTo(w / 2 - 12, h / 2); q.lineTo(w / 2 + 12, h / 2); q.moveTo(w / 2, h / 2 - 12); q.lineTo(w / 2, h / 2 + 12); q.stroke();
        q.fillStyle = '#e8323c'; q.fillRect(16, h - 22, 120, 8); q.fillStyle = '#fff'; q.font = 'bold 22px Arial'; q.fillText('30 / 90', w - 110, h - 14);}
      else if (i === 1) {q.fillStyle = '#2a4a2a'; q.fillRect(0, 0, w, h); q.strokeStyle = '#c8b070'; q.lineWidth = 10; q.beginPath(); q.moveTo(0, h); q.lineTo(w, 0); q.moveTo(0, h * .1); q.lineTo(w * .9, h); q.stroke();
        for (let k = 0; k < 14; k++) {q.fillStyle = k % 2 ? '#3a8cff' : '#e8323c'; q.beginPath(); q.arc(40 + (k * 97) % (w - 80), 30 + (k * 53) % (h - 60), 6, 0, 6.3); q.fill();}
        q.fillStyle = 'rgba(0,0,0,.6)'; q.fillRect(w - 96, h - 96, 90, 90); q.fillRect(w / 2 - 120, h - 36, 240, 32); for (let k = 0; k < 4; k++) {q.fillStyle = ['#ffd04a', '#4ad0ff', '#ff6ad0', '#9aff6a'][k]; q.fillRect(w / 2 - 110 + k * 58, h - 32, 46, 24);}}
      else {const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1a5a'); g.addColorStop(.45, '#ff5aa0'); g.addColorStop(.46, '#1a1430'); g.addColorStop(1, '#0a0a18'); q.fillStyle = g; q.fillRect(0, 0, w, h);
        q.strokeStyle = '#28e6ff'; q.lineWidth = 2; for (let k = -8; k <= 8; k++) {q.beginPath(); q.moveTo(w / 2 + k * 8, h * .46); q.lineTo(w / 2 + k * 90, h); q.stroke();} for (let y = h * .5; y < h; y += (y - h * .44) * .35) {q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke();}
        q.fillStyle = '#fff'; q.font = 'bold 26px Arial'; q.fillText('218 km/h', w - 150, h - 16);}});
    const kbT = cvT(256, 72, (q, w, h) => {q.fillStyle = '#0c0c10'; q.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) for (let c = 0; c < 16; c++) {q.fillStyle = `hsl(${c * 22 + r * 8},100%,${55 + r * 3}%)`; q.fillRect(6 + c * 15.4, 5 + r * 13, 12, 10);}});
    const kbM = glow('#d4d4d4', {map: kbT}), deskM = '#76503a';
    [[2.4, '#e8323c'], [5.0, '#28d7f0'], [7.6, '#a24dff']].forEach(([v, ac], i) => f.rigid(W,v,()=>{
      if(fitted)fr(W-.17,v,'W').furnishing(fit,'audio',{tone:ac});
      b(W - .92, W - .2, .72, .76, v - .8, v + .8, deskM);
      b(W-.921,W-.919,.724,.735,v-.8,v+.8,brass);
      // 显示器后的织物吸音板、洗墙灯、桌面监听音箱和带护圈的单元。
      b(W-.226,W-.19,.82,2.28,v-.89,v+.89,'#333743');
      gbox(W-.232,W-.225,2.24,2.258,v-.88,v+.88,rgb[i]);
      for(const side of [-1,1]){
        const z=v+side*.67;
        b(W-.52,W-.32,.76,1.025,z-.078,z+.078,'#22232b');
        for(const [y,r] of [[.85,.053],[.965,.023]]){
          f.E(W-.52,y,z,.014,r*2,r*2,brass);f.E(W-.528,y,z,.018,r*1.74,r*1.74,'#13161c');
        }
        b(W-1.44,W-1.407,.43,.705,v+side*.29-.021,v+side*.29+.021,'#26262d');
      } for (const dv of [-.74, .74]) b(W - .9, W - .16, 0, .72, v + dv - .03, v + dv + .03, '#2a2a30'); gbox(W - .935, W - .92, .7, .725, v - .8, v + .8, rgb[i]); addSolid(W - .92, v - .8, W - .14, v + .8, 0, .9);
      const sm = glow('#ffffff', {map: gameT(i), side: T.DoubleSide}); sm.map.wrapS = T.RepeatWrapping; sm.map.repeat.x = -1; sm.map.offset.x = 1;   // 曲面屏从里面看是镜像的，贴图翻过来
      f.raw.one(new T.CylinderGeometry(1, 1, .42, 24, 1, true, Math.PI / 2 - .46, .92), sm, WP.u(W - .38) - 1, 1.12, WP.v(v)); f.raw.one(new T.CylinderGeometry(1.025, 1.025, .46, 24, 1, true, Math.PI / 2 - .48, .96), f.M('#1a1a1e', {r: .5}), WP.u(W - .38) - 1, 1.12, WP.v(v)).material.side = T.DoubleSide;
      b(W - .3, W - .24, .76, 1.0, v - .03, v + .03, '#222226'); b(W - .4, W - .18, .76, .78, v - .14, v + .14, '#222226');
      b(W - .82, W - .48, .76, .765, v - .5, v + .6, '#0c0c10'); gbox(W - .825, W - .475, .755, .762, v - .505, v + .605, rgb[(i + 1) % 3]);
      gbox(W - .74, W - .58, .765, .785, v - .32, v + .2, kbM); b(W - .7, W - .6, .765, .79, v + .34, v + .42, '#1a1a1e'); gbox(W - .705, W - .595, .77, .775, v + .335, v + .425, rgb[i]);
      b(W - .62, W - .16, 0, .5, v + .86, v + 1.1, '#0e0e12'); gbox(W - .625, W - .6, .08, .45, v + .88, v + 1.08, rgb[(i + 2) % 3]); addSolid(W - .62, v + .86, W - .16, v + 1.1, 0, .5);   // 主机（侧面玻璃透出风扇灯）
      Cy(W - .69, v - .62, .035, .76, .92, '#d8e0e8', 10);   // 一罐饮料
      // 电竞椅（朝东对着屏幕）：五星脚、座垫两边护翼、高靠背 + 色条 + 头枕、扶手
      const u = W - 1.45, chair=fr(u,v,'E');
      for(let n=0;n<5;n++){
        const angle=n*2*Math.PI/5;
        const dx=Math.cos(angle),dz=Math.sin(angle);
        f.raw.rotBox(WP.u(u+.151*dx),.081,WP.v(v+.151*dz),.324,.033,.047,angle,f.M("#50505a",{r:.36,m:.36}));
        Cy(u+.285*dx,v+.285*dz,.033,.025,.075,'#404048',10);
        Sp(u+.285*dx,.031,v+.285*dz,.032,'#24242a');
      } Cy(u, v, .035, .05, .42, '#2a2a2e', 8);
      chair.pad(-.274,.274,.427,.534,-.26,.27,'#32333a');
      chair.pad(-.264,.264,.415,.435,-.26,.266,ac);
      chair.pad(-.245,.245,.53,1.31,-.34,-.218,'#272832');
      chair.pad(-.17,.17,1.18,1.39,-.30,-.17,'#383945');
      chair.pad(-.19,.19,.59,.748,-.24,-.135,'#45444c');
      for(const side of [-1,1]){
        const edge=.234*side;
        chair.pad(edge-.048,edge+.048,.565,1.19,-.317,-.152,'#373842');
        chair.pad(edge-.012,edge+.012,.61,1.147,-.324,-.31,ac);
        chair.pad(edge-.044,edge+.044,.46,.564,-.16,.21,'#39393f');
      }
      chair.pad(-.16,.16,1.165,1.18,-.347,-.337,ac);
      for (const s of [-1, 1]) b(u - .1, u + .22, .68, .72, v + s * .29 - .03, v + s * .29 + .03, '#2a2a2e'); addSolid(u - .36, v - .32, u + .3, v + .32, 0, 1.4);
      lightAt(W - 1.2, v, 2.0, 2.2);
      addIA({id: 'pc' + i, u: W - 2.0, v, r: .9, own: true, label: () => ['坐下打一局', `电竞房 · ${['红', '蓝', '紫'][i]}色机位 · 瞄准训练`], act: aimGame});}));
    // 展示柜（西墙）：玻璃柜、三层灯条、奖杯、手办、签名键盘；上面挂一件战队队服
    f.rigid(CU1,3.85,()=>{const u0 = CU1 + .11, u1 = CU1 + .55, v0 = 2.85, v1 = 4.85; b(u0, u1, 0, .1, v0, v1, '#111'); b(u0, u1, 1.95, 2.0, v0, v1, '#111'); b(u1 - .02, u1, .1, 1.95, v0, v1, glassM); for (const v of [v0, v1 - .02]) b(u0, u1, .1, 1.95, v, v + .02, glassM);
      const wm = glow('#f4f8ff'); for (const y of [.6, 1.05, 1.5]) {b(u0, u1 - .02, y, y + .015, v0 + .02, v1 - .02, glassM); gbox(u0 + .02, u0 + .04, y - .02, y, v0 + .05, v1 - .05, wm);} gbox(u0 + .02, u0 + .04, 1.92, 1.94, v0 + .05, v1 - .05, wm);
      for (let k = 0; k < 4; k++) {const v = v0 + .35 + k * .45; Cy(u0 + .22, v, .06, 1.515, 1.58, '#c8a040', 12); Cy(u0 + .22, v, .025, 1.58, 1.72, '#e8c050', 8); Sp(u0 + .22, 1.78, v, .07, '#e8c050', 1);}
      for (let k = 0; k < 5; k++) {const v = v0 + .25 + k * .37, c = ['#e8323c', '#28d7f0', '#ffe14a', '#a24dff', '#7cff6a'][k]; Cy(u0 + .22, v, .05, 1.065, 1.2, c, 10); Sp(u0 + .22, 1.25, v, .055, '#f2d8c0', 1);}
      b(u0 + .08, u0 + .32, .615, .64, v0 + .2, v0 + 1.0, '#1a1a1e'); gbox(u0 + .1, u0 + .3, .64, .645, v0 + .22, v0 + .98, kbM); Sp(u0 + .22, .7, v0 + 1.5, .12, '#c8c8cc', 1);
      addSolid(CU1, v0, u1 + .02, v1, 0, 2.0);
      picture(CU1 + .1, 3.85, 2.55, 1.1, .7, 'E', (q, w, h) => {q.fillStyle = '#0a0a10'; q.fillRect(0, 0, w, h); q.fillStyle = '#e8323c'; q.beginPath(); q.moveTo(w * .3, h * .15); q.lineTo(w * .7, h * .15); q.lineTo(w * .85, h * .35); q.lineTo(w * .74, h * .45); q.lineTo(w * .74, h * .9); q.lineTo(w * .26, h * .9); q.lineTo(w * .26, h * .45); q.lineTo(w * .15, h * .35); q.closePath(); q.fill();
        q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `bold ${h * .32}px Arial`; q.fillText('18', w / 2, h * .72); q.font = `${h * .09}px "Microsoft YaHei"`; q.fillText('鹭岛电竞', w / 2, h * .38);});
      addIA({id: 'cabinet', u: CU1 + 1.1, v: 3.85, r: .7, label: () => ['看看展示柜', '奖杯、手办、签名键盘'], act: () => toast('展示柜', '鹭岛杯冠军奖杯、五个限量手办、一把签了名的机械键盘')});});
    // 街机（南墙）：机身、侧板 RGB、跑马灯牌、屏幕、摇杆和按钮
    f.rigid(11.6,0,()=>{const u = 11.6, cab = '#1a1030'; b(u - .36, u + .36, 0, 1.0, .14, .78, cab); b(u - .36, u + .36, .95, 1.06, .14, .98, cab); b(u - .36, u + .36, 1.06, 1.78, .14, .46, cab); b(u - .36, u + .36, 1.78, 2.0, .14, .6, cab);
      for (const s of [-1, 1]) gbox(u + s * .365 - .006, u + s * .365 + .006, .1, 1.95, .2, .74, rgb[2]);
      const mq = cvT(256, 72, (q, w, h) => {const g = q.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ff3aa8'); g.addColorStop(1, '#ffb43a'); q.fillStyle = g; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = 'bold 38px "Microsoft YaHei",sans-serif'; q.fillText('环岛路狂飙', w / 2, 50);});
      one(new T.PlaneGeometry(.7, .2), glow('#ffffff', {map: mq}), u, 1.89, .605,Math.PI); const scr = one(new T.PlaneGeometry(.6, .46), glow('#ffffff', {map: gameT(2)}), u, 1.42, .465, Math.PI);
      Cy(u - .15, .98, .015, 1.06, 1.16, '#222', 8); Sp(u - .15, 1.18, .98, .035, '#e8323c', 1); for (const [du, c] of [[.05, '#ffe14a'], [.14, '#28d7f0'], [.23, '#7cff6a']]) Cy(u + du, .9, .025, 1.06, 1.08, c, 10);
      addSolid(u - .4, .1, u + .4, 1.05, 0, 2.0);
      addIA({id: 'arcade', u, v: 1.5, r: .8, own: true, label: () => ['玩街机', '「环岛路狂飙」· 家里的免费玩'], act: race});});
    // 看比赛的沙发（霓虹墙下）
    FURN.sofa(fr(11.9, D - .22, 'S'), {w: 2.65, c: '#806052', leg: '#272631', d: .94, pil: ['#326879', '#c4a376']});
    for(const dx of [-1.67,1.67]){
      const x=WP.u(11.9)+dx, z=end-.56;
      f.raw.Cy(x,z,.192,0,.04,brass,24); f.raw.Cy(x,z,.029,.04,.59,brass,12);
      f.raw.Cy(x,z,.23,.59,.62,walnut,24); f.raw.Cy(x,z,.037,.62,.87,brass,16);
      f.raw.Cy(x,z,.143,.83,1.01,f.shadeM,24); f.raw.lightAt(x,z,1.85,.96);
    } lightAt(11.9, 9.0, 2.2, 2.3);
    // 机位灯色固定，星星闪、投影光束
    (ctx.onFrame = ctx.onFrame || []).push(() => {if (!f.built() || !f.g.visible) return; const t = performance.now() / 1000;
      st2.opacity = .55 + .45 * Math.sin(t * 1.9); st1.opacity = .8 + .2 * Math.sin(t * .7 + 1); beam.visible = !!tvO.on;});
  });

  // ---- 电竞房小游戏：瞄准训练（30 秒，点掉尽量多的靶子）；街机：pcgame.js 的「环岛路狂飙」----
  function aimGame() {const cw = 640, chh = 360, cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; const g = cv.getContext('2d'); cv.style.cursor = 'none';
    const S = {t: 30, hit: 0, shot: 0, tg: [], sp: 0, end: 0, mx: cw / 2, my: chh / 2, fx: []};
    const pos = e => {const r = cv.getBoundingClientRect(); S.mx = (e.clientX - r.left) * cw / r.width; S.my = (e.clientY - r.top) * chh / r.height;};
    cv.addEventListener('mousemove', pos); cv.addEventListener('mousedown', e => {pos(e); if (S.t <= 0) return; S.shot++; for (let i = S.tg.length - 1; i >= 0; i--) {const o = S.tg[i]; if (Math.hypot(S.mx - o.x, S.my - o.y) < o.r) {S.hit++; S.fx.push({x: o.x, y: o.y, t: 0}); S.tg.splice(i, 1); return;}}});
    const step = dt => {if (S.t > 0) {S.t = Math.max(0, S.t - dt); S.sp -= dt; if (S.sp <= 0 && S.tg.length < 4) {S.tg.push({x: 50 + Math.random() * (cw - 100), y: 60 + Math.random() * (chh - 110), r: 0, life: 1.8}); S.sp = .45;}
        for (let i = S.tg.length - 1; i >= 0; i--) {const o = S.tg[i]; o.life -= dt; o.r = Math.min(24, o.r + dt * 140); if (o.life <= 0) S.tg.splice(i, 1);}} else S.end += dt;
      g.fillStyle = '#0a0c14'; g.fillRect(0, 0, cw, chh); g.strokeStyle = 'rgba(40,215,240,.12)'; g.lineWidth = 1; for (let x = 0; x < cw; x += 40) {g.beginPath(); g.moveTo(x, 0); g.lineTo(x, chh); g.stroke();} for (let y = 0; y < chh; y += 40) {g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke();}
      for (const o of S.tg) {for (const [k, c] of [[1, '#ff2a6a'], [.66, '#ffffff'], [.33, '#ff2a6a']]) {g.fillStyle = c; g.beginPath(); g.arc(o.x, o.y, o.r * k, 0, 6.3); g.fill();} if (o.life < .5) {g.strokeStyle = '#ffe14a'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, o.r + 4, 0, 6.3 * o.life / .5); g.stroke();}}
      for (let i = S.fx.length - 1; i >= 0; i--) {const p = S.fx[i]; p.t += dt; g.strokeStyle = `rgba(40,230,255,${1 - p.t * 3})`; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, 20 + p.t * 120, 0, 6.3); g.stroke(); if (p.t > .33) S.fx.splice(i, 1);}
      g.strokeStyle = '#7cff6a'; g.lineWidth = 2; g.beginPath(); g.moveTo(S.mx - 14, S.my); g.lineTo(S.mx - 4, S.my); g.moveTo(S.mx + 4, S.my); g.lineTo(S.mx + 14, S.my); g.moveTo(S.mx, S.my - 14); g.lineTo(S.mx, S.my - 4); g.moveTo(S.mx, S.my + 4); g.lineTo(S.mx, S.my + 14); g.stroke();
      const acc = S.shot ? Math.round(S.hit / S.shot * 100) : 0; g.fillStyle = '#fff'; g.font = 'bold 20px "Microsoft YaHei",sans-serif'; g.fillText(`⏱ ${S.t.toFixed(1)}`, 14, 28); g.fillText(`命中 ${S.hit}`, 150, 28); g.fillText(`准确率 ${acc}%`, 270, 28);
      if (S.t <= 0) {g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(0, 0, cw, chh); g.fillStyle = '#28e6ff'; g.textAlign = 'center'; g.font = 'bold 42px "Microsoft YaHei",sans-serif'; g.fillText(`命中 ${S.hit} 个 · 准确率 ${acc}%`, cw / 2, chh / 2); g.textAlign = 'left';}
      return S.end < 3;};
    UI.game(cv, '电竞房 · 瞄准训练', '30 秒 · 鼠标点靶子，越快越准分越高', () => {}, step, () => {const acc = S.shot ? Math.round(S.hit / S.shot * 100) : 0; toast(`瞄准训练 · 命中 ${S.hit} 个`, `准确率 ${acc}%`);});}
  let racer = null;
  function race() {racer = racer || makeRacer(640, 360); racer.start && racer.start();
    UI.game(racer.canvas, '电竞房 · 街机「环岛路狂飙」', '家里的街机不用投币 · ' + racer.help.replace(/<[^>]+>/g, ''), (code, down) => racer.key(code, down), dt => {racer.frame(dt, false); return !racer.S || racer.S.playing !== false || (racer.__t = (racer.__t || 0) + dt) < 2.5;},
      () => {racer.stop(); racer.__t = 0; toast('赛车结束', `最好成绩 ${racer.best || 0} 米`);});}

  // ---- 外壳占位：室内搭好、看得见的时候藏起来 ----
  (ctx.onFrame = ctx.onFrame || []).push(() => {const v = fl[1].built() && fl[1].g.visible; if (ph[0].visible === v) for (const o of ph) o.visible = !v;});

  const [gx, gz] = L2W(YU(7.7), YV(PV[0]) - 1.5);
  return ctx.homeTaiwan = {fl, SITE, Y0, Y1, Y2, Y3, g0, gate: {x: gx, z: gz}, L2W, W2L};
}
