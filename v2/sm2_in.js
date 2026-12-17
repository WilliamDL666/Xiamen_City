import {threeGems} from './sm_gems.js?v=974';
import {ruby,redCourt} from './ruby_hall.js?v=974';
import {promenade} from './mall_promenade.js?v=974';
import {mallSpace, renew} from './mall_space.js?v=974';
import {mallDetail, surfaces as refineSurfaces, entry as refineEntry, reveal, leaves, exhibit} from './mall_refine.js?v=974';
// ---------- 厦门 SM 新生活广场（二期）金色圆楼里面：4 层通高中庭（生图建模 2026-12-10，总策划）----------
// 外壳：raw/mall_build/b_sm2.py → assets/tripo/out/sm2.glb（原点 = 包围盒底面中心，金色圆楼圆心在本地 (24.5, 8.7)，正门朝本地 +z）。接口和 sm_in.js 一样：makeSm2In(ctx, {x, z, face, y})
// 照 docs/会话笔记/SM室内参考.md 第 3 张照片（用户实拍）：
//   4 层通高圆形中庭，每层楼板边是白色实墙栏板、上沿一排竖向格栅；中庭中间吊一块竖长的蓝色 LED 屏；底下停两台展示车（一黑一白）、立价格牌；旁边周大福红色方形岛柜（金字）
//   其余照一期：浅灰白抛光砖、白色穿孔板吊顶 + 冷白筒灯、玻璃橱窗 + 深灰门楣发光字
// 平面（圆楼本地米，原点 = 圆心，w 轴 = 本地 z，正门在 +w）：外墙半径 38；店面线是十二边形（顶点半径 17，每段 8.8 米一间铺）；中庭洞半径 11；环廊 = 两者之间
//   正门：外观模型的门厅 x −7～7、w 26.4～42.4（吊顶 6.85）；往里一条走道 x −4.4～4.4 接到环廊（只在 L1）
//   扶梯湾：后面（−w）三段店面让出来，x −12～12、w −27.5～−11.4；剪刀扶梯沿 w 走：L1→L2、L3→L4 在 x −6，L2→L3 在 x 0
//   直达电梯（v2/lift.js）：左边（−x）那段店面，两部，L1～L4 每层停
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeLifts} from './lift.js?v=974';
import {makeMallAct} from './mall_act.js?v=974';   // 12-10 店里能交互
import {buildSm2More, SM2_BRIDGE} from './sm2_more.js?v=974';   // 能进的店、蓝楼影城电玩城、红楼美食街、天桥通道（12-10）

const RCX = 24.5, RCZ = 8.7;                                  // 12-10 第三轮重摆以后的新外壳（老的是 27.9, 11）                                   // 圆心在外壳本地坐标里的位置
import {courtyard} from './sm_court.js?v=974';
import {wings} from './sm_wings.js?v=974';
import {galleria} from './sm_galleria.js?v=974';
const LV = [.05, 5.25, 10.45, 15.65], TOP = 21.4, NAMES = ['L1', 'L2', 'L3', 'L4'];
const ceilY = k => (k < 3 ? LV[k + 1] - .55 : 20.3);
const RV = 11, RS = 17, AP = RS * Math.cos(Math.PI / 12), RW = 36.5;   // 中庭洞、店面十二边形顶点半径、边心距、外墙内侧
const SEG = Array.from({length: 12}, (_, j) => j * 30);            // 每段店面的中心角（度），0° = +x，90° = +w（正门）
const BAY = {x0: -12, x1: 12, z0: -27.5, z1: -11.4}, ENT = {x0: -4.4, x1: 4.4, z0: 15, z1: 26.4}, VZ0 = 26.4, DH = {x0: -7, x1: 7, z0: 26.4, z1: 48};
const E = [{xc: -6, wl: -16.5, wh: -25.5, k: 0, up: 0}, {xc: 0, wl: -25.5, wh: -16.5, k: 1, up: 0}, {xc: -6, wl: -16.5, wh: -25.5, k: 2, up: 0}];   // wl 低端、wh 高端
for (const e of E) Object.assign(e, {x0: e.xc - 1.8, x1: e.xc + 1.8, z0: Math.min(e.wl, e.wh), z1: Math.max(e.wl, e.wh)});
const LIFT_HALL = {x: -AP, z: 0, tx: 0, tz: 1, nx: 1, nz: 0, hw: 4.4, cars: [-2, 2]};
const LV_SUB = ['正门 · 展车 · 周大福', 'ZARA · MUJI · 天桥去一期', '万达影城 · 卡通尼电玩城 · 红楼美食街', '新陶乡 · 美食'];
// 天桥门（外壳本地坐标，给 sm_bridge_in.js 摆桥用）：圆楼本地 SM2_BRIDGE.door + 圆心偏移
export const SM2_BRIDGE_DOOR = [SM2_BRIDGE.door[0] + RCX, SM2_BRIDGE.door[1] + RCZ, SM2_BRIDGE.deg];   // [x, z, 往外方向角（度，圆楼本地）]
const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';

export function makeSm2In(ctx, P0 = {}) {
  const {THREE: T, scene, ground, cv, ctex} = ctx;
  const X = P0.x ?? 0, Z = P0.z ?? 0, FA = P0.face ?? 0, cs = Math.cos(FA), sn = Math.sin(FA), Y0 = P0.y ?? ground(X, Z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  // 本地 = 圆心坐标（lx, lw）；外壳本地 = (lx + RCX, lw + RCZ)
  const toW = (lx, lz) => {const a = lx + RCX, b = lz + RCZ; return [X + a * cs + b * sn, Z - a * sn + b * cs];}, toL = (x, z) => {const dx = x - X, dz = z - Z; return [dx * cs - dz * sn - RCX, dx * sn + dz * cs - RCZ];};
  const BASE = new T.Matrix4().compose(new T.Vector3(X, Y0, Z), new T.Quaternion().setFromEuler(new T.Euler(0, FA, 0)), new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(RCX, 0, RCZ));
  const inner = new T.Group(); inner.name = 'sm2_in'; scene.add(inner);
  let rs = 13579; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];

  // ---- 平面判断 ----
  const U = SEG.map(d => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)]);
  const in12 = (x, z, m = 0) => U.every(([a, b]) => x * a + z * b <= AP - m);
  const inR = (r, x, z, m = 0) => x >= r.x0 - m && x <= r.x1 + m && z >= r.z0 - m && z <= r.z1 + m;
  let more = null;
  const inShell = (x, z) => Math.hypot(x, z) < 38 || (more && more.inArea(x, z));
  const inDH = (x, z) => inR(DH, x, z) && z < DH.z1;
  const gOut = (() => {const [a, b] = toW(0, DH.z1); return ground(a, b) - Y0;})();
  const dhY = z => z <= 42.4 ? LV[0] : lerp(LV[0], gOut + .03, (z - 42.4) / (DH.z1 - 42.4));
  const holeDn = k => E.filter(e => e.k + 1 === k), holeUp = k => E.filter(e => e.k === k);
  const inE = (e, x, z, m = 0) => inR(e, x, z, m), rampY = (e, z) => lerp(LV[e.k], LV[e.k + 1], clamp((z - e.wl) / (e.wh - e.wl), 0, 1));
  const walkable = (k, x, z) => {if (holeDn(k).some(e => inE(e, x, z))) return false; const r = Math.hypot(x, z);
    if (in12(x, z) && (k === 0 || r >= RV + .35)) return true; if (k === 0 && inR(ENT, x, z)) return true; return inR(BAY, x, z) && r >= RV + .35;};
  const DEC = [];
  let lift = null, lifts2 = [];

  const gems=ruby?threeGems(ctx,inner,BASE,LV,Y0,toL,DEC):null;
  const yard=courtyard(ctx,inner,BASE,toL,Y0,RCX,RCZ);
  const atrium=ruby?redCourt(ctx,inner,BASE,LV,Y0,toL,toW):null;
  const south=galleria(T,inner,BASE,true),wing=wings(ctx,inner,BASE,LV,Y0,toL);
  function surfaces(x, z) {const [lx, lz] = toL(x, z); const dh = inDH(lx, lz); if (!dh && !inShell(lx, lz)) return null;
    const out = []; atrium?.heights(lx,lz,out);wing.heights(lx,lz,out);if(south.inHall(lx,lz))out.push(Y0+LV[0]); if (dh) out.push(Y0 + dhY(lz));
    for (let k = 0; k < 4; k++) if (walkable(k, lx, lz)) out.push(Y0 + LV[k]);
    for (const e of E) if (inE(e, lx, lz)) out.push(Y0 + rampY(e, lz));
    for (const L of [lift, ...lifts2]) {const h = L.surf(lx, lz, null); if (h !== null) out.push(Y0 + h);}
    for (const h of more.heights(lx, lz)) out.push(Y0 + h);
    return out.length ? out : null;}
  function surface(x, z, yNow) {const s = surfaces(x, z); if (!s) return null; let b = null; for (const h of s) if (h <= yNow + .7 && (b === null || h > b)) b = h; return b;}
  function blocker(x, z, y) {const [lx, lz] = toL(x, z); const yr = y - Y0;
    if(gems?.block(lx,lz,yr))return true;
    const inDoor=yard.block(lx,lz,yr);
    if(inDoor!==null)return inDoor;
    if(!inShell(lx,lz))return false; if (yr > TOP + 1 || yr < -2) return false;
    if (inDH(lx, lz) && yr < LV[0] + 3) return false;
    if(atrium){const b=atrium.block(lx,lz,yr);if(b!==null)return b;}
    if(Math.abs(yr-LV[0])<1.6&&south.inHall(lx,lz))return south.blocked(lx,lz);
    for (const L of [lift, ...lifts2]) {const b = L.block(lx, lz, yr); if (b !== null) return b;}
    {const b=wing.block(lx,lz,yr);if(b!==null)return b;}
    {const b = more.block(lx, lz, yr); if (b !== null) return b;}
    for (const e of E) {if (!inE(e, lx, lz) || yr < LV[e.k] - .5 || yr > LV[e.k + 1] + .5) continue; return Math.abs(rampY(e, lz) - yr) > .75;}
    const k = LV.findIndex(h => Math.abs(yr - h) < 1.6); if (k < 0) return false;
    for (const d of DEC) if (d.k === k && Math.hypot(lx - d.x, lz - d.z) < d.r) return true;
    return !walkable(k, lx, lz);}
  const escAt = (x, z, y) => {const [lx, lz] = toL(x, z); for (const e of E) if (inE(e, lx, lz)) {if (y !== undefined && Math.abs(Y0 + rampY(e, lz) - y) > .8) continue;
    const s = Math.sign(e.wh - e.wl), fz = -s * (lx - e.xc), li = fz < 0 ? 0 : 1; return {e, dir: li === e.up ? 1 : -1};} return null;};

  // ---- 材质（和一期同一套）----
  const MS = (o, env = .35) => {const m = new T.MeshStandardMaterial(Object.assign({side: T.DoubleSide}, o)); m.userData.toy = true; m.envMapIntensity = env; return m;};
  const floorTex = (() => {const S = 256, [c, g] = cv(S, S); g.fillStyle = '#eceeed'; g.fillRect(0, 0, S, S); for (let k = 0; k < 900; k++) {g.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.06)'; g.fillRect(rnd() * S, rnd() * S, 2, 2);}
    g.fillStyle = 'rgba(150,155,158,.35)'; for (let i = 0; i < 4; i++) {g.fillRect(i * 64, 0, 1.5, S); g.fillRect(0, i * 64, S, 1.5);} const t = ctex(c); t.anisotropy = 8; return t;})();
  const floorM = MS({map: floorTex, color: '#ffffff', roughness: .12, metalness: .08, emissive: '#55595c', emissiveIntensity: .45}, 1.1);
  const ceilTex = (() => {const S = 256, [c, g] = cv(S, S), [e, ge] = cv(S, S);
    g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 4; y < S; y += 6) for (let x = 4; x < S; x += 6) g.fillRect(x, y, 1.4, 1.4);
    g.fillStyle = 'rgba(120,124,128,.45)'; for (let i = 0; i < 4; i++) {g.fillRect(i * 64, 0, 2, S); g.fillRect(0, i * 64, S, 2);}
    ge.fillStyle = '#8c8e90'; ge.fillRect(0, 0, S, S); const x = S / 2, y = S / 2; g.fillStyle = '#dfe1e2'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
    const g2 = ge.createRadialGradient(x, y, 0, x, y, 22); g2.addColorStop(0, '#fff'); g2.addColorStop(.6, 'rgba(235,245,255,.95)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); ge.fillStyle = g2; ge.beginPath(); ge.arc(x, y, 22, 0, 7); ge.fill();
    return [ctex(c), ctex(e)];})();
  const ceilM = MS({map: ceilTex[0], emissive: '#eef6ff', emissiveMap: ceilTex[1], emissiveIntensity: 1.05, color: '#ffffff', roughness: .7});
  const coveM = MS({color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 2.2});
  const whiteM = MS({color: '#fbfbf9', roughness: .45, emissive: '#8a8c8c', emissiveIntensity: .6});
  const glassM = MS({color: '#dde9ee', transparent: true, opacity: .2, roughness: .05, metalness: .2, depthWrite: false});
  const shopGlassM = MS({color: '#eef6f8', transparent: true, opacity: .06, roughness: .05, metalness: .1, depthWrite: false}, .3);
  const steelM = MS({color: '#dfe3e6', metalness: .5, roughness: .25, emissive: '#3a3c3e', emissiveIntensity: .5});
  const frameM = MS({color: '#3a3e43', metalness: .5, roughness: .4, emissive: '#15171a', emissiveIntensity: .4});
  const vcM = MS({vertexColors: true, roughness: .5, emissive: '#3a3a3a', emissiveIntensity: .35});
  const paintM = MS({vertexColors: true, roughness: .18, metalness: .55, emissive: '#2a2a2a', emissiveIntensity: .3}, 1.2);   // 展车车漆
  const stepTex = (() => {const [c, g] = cv(64, 64); g.fillStyle = '#26282b'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#383b3f'; for (let x = 2; x < 64; x += 6) g.fillRect(x, 0, 3, 64); g.fillStyle = '#e8c23a'; g.fillRect(0, 0, 64, 5); g.fillRect(0, 0, 4, 64); g.fillRect(60, 0, 4, 64); return ctex(c);})();
  const stepM = MS({map: stepTex, metalness: .6, roughness: .35});
  const inT = new T.TextureLoader().load('../assets/mall/shop_interiors.jpg?v=974'); inT.colorSpace = T.SRGBColorSpace; inT.anisotropy = 8;
  const inM = new T.MeshBasicMaterial({map: inT, color: '#f4f6f8', side: T.DoubleSide}); inM.userData.toy = true;
  const GEN = [['女装', 7], ['鞋包', 9], ['运动', 15], ['童装', 7], ['眼镜', 3], ['美妆', 13], ['数码', 12], ['奶茶', 11], ['面包', 2], ['咖啡', 6], ['火锅', 14], ['书店', 10], ['家居', 9], ['玩具', 0], ['银饰', 8], ['甜品', 1]];
  const NROW = GEN.length, RH = 128;
  const signM = (() => {const [c, g] = cv(1024, RH * NROW), ACC = ['#e94b3c', '#2f7fd1', '#2fa36b', '#f2b134', '#8e5cc4', '#ff7a3d'];
    GEN.forEach(([t], k) => {const y = k * RH; g.fillStyle = '#34383d'; g.fillRect(0, y, 1024, RH); g.fillStyle = ACC[k % ACC.length]; g.fillRect(0, y + RH - 10, 1024, 6); g.font = `bold 74px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 512, y + RH / 2 - 4);});
    const t = ctex(c, false); t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, roughness: .45}, .25);})();
  // 中庭栏板上沿的竖向格栅（透明贴图，省面）
  const grilleM = (() => {const [c, g] = cv(64, 32); g.clearRect(0, 0, 64, 32); g.fillStyle = '#f4f4f2'; for (let x = 0; x < 64; x += 16) g.fillRect(x, 0, 6, 32); g.fillRect(0, 0, 64, 3); g.fillRect(0, 29, 64, 3); const t = ctex(c); t.wrapS = T.RepeatWrapping;
    return MS({map: t, transparent: true, alphaTest: .5, emissive: '#8a8c8c', emissiveIntensity: .6, roughness: .4});})();
  // 蓝色 LED 竖屏（照片里一块竖长的蓝屏）；周大福招牌；展车价格牌；楼层牌
  const ledM = (() => {const W = 256, H = 896, [c, g] = cv(W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0b3fa8'); gr.addColorStop(.5, '#1d6fe0'); gr.addColorStop(1, '#0b3fa8'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    const tx = (t, y, px, col = '#fff') => {g.fillStyle = col; g.font = `bold ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, y);};
    tx('SM', 110, 96); tx('新生活广场', 200, 38); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(40, 250, W - 80, 3);
    [...'冬季焕新季'].forEach((ch, i) => tx(ch, 330 + i * 82, 64)); tx('全场 5 折起', 780, 34, '#ffe36e'); tx('12.20 – 1.3', 836, 26, 'rgba(255,255,255,.8)');
    const t = ctex(c, false); t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.1, color: '#000000'}, 0);})();
  const tagM = (() => {const [c, g] = cv(512, 256); const card = (x, n, p) => {g.fillStyle = '#ffffff'; g.fillRect(x, 0, 256, 256); g.fillStyle = '#c8102e'; g.fillRect(x, 0, 256, 44); g.font = `bold 26px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('新车上市', x + 128, 22);
      g.fillStyle = '#1d1d1f'; g.font = `bold 34px ${FONT}`; g.fillText(n, x + 128, 100); g.fillStyle = '#c8102e'; g.font = `bold 40px ${FONT}`; g.fillText(p, x + 128, 170); g.fillStyle = '#666'; g.font = `20px ${FONT}`; g.fillText('试驾请咨询顾问', x + 128, 222);};
    card(0, '轿跑 SUV · 白', '¥ 25.98 万起'); card(256, '轿跑 SUV · 黑', '¥ 29.98 万起'); const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .5}, .2);})();
  const cfkM = (() => {const [c, g] = cv(512, 128); g.fillStyle = '#b01e2a'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#e6c46a'; g.lineWidth = 4; g.strokeRect(8, 8, 496, 112); g.fillStyle = '#f1cf6e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold 52px ${FONT}`; g.fillText('周大福', 256, 52); g.font = `bold 22px ${FONT}`; g.fillText('CHOW TAI FOOK', 256, 98); const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55}, .2);})();
  const hexM = (() => {const [c, g] = cv(512, 128 * 4); NAMES.forEach((n, k) => {const y = k * 128; g.fillStyle = '#ffffff'; g.fillRect(0, y, 512, 128); g.fillStyle = '#1f5fb8'; g.beginPath(); g.moveTo(40, y + 64); g.lineTo(90, y + 10); g.lineTo(422, y + 10); g.lineTo(472, y + 64); g.lineTo(422, y + 118); g.lineTo(90, y + 118); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.font = `bold 72px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 256, y + 68); g.font = `20px ${FONT}`; g.fillText('◀ 电梯', 140, y + 66); g.fillText('扶梯 ▶', 372, y + 66);});
    const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .5});})();
  const skyM = (() => {const S = 512, [c, g] = cv(S, S); const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#dfeefa'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = '#9aa3ab'; g.lineWidth = 6; for (let i = 0; i < 16; i++) {const a = i / 16 * Math.PI * 2; g.beginPath(); g.moveTo(S / 2, S / 2); g.lineTo(S / 2 + Math.cos(a) * S / 2, S / 2 + Math.sin(a) * S / 2); g.stroke();}
    for (const r of [.18, .34, .48]) {g.beginPath(); g.arc(S / 2, S / 2, r * S, 0, 7); g.stroke();} const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.2, color: '#ffffff'}, 0);})();

  // ---- 几何收集 ----
  const BK = new Map();
  const paint = (g, c) => {const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;} g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;};
  const put = (m, g) => {if (g.index) g = g.toNonIndexed(); const vc = !!m.vertexColors; if (vc && !g.attributes.color) paint(g, '#ffffff'); if (!vc && g.attributes.color) g.deleteAttribute('color'); if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); (BK.get(m) || BK.set(m, []).get(m)).push(g); return g;};
  const box = (m, x, yb, z, w, h, d, ry = 0, c) => {const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(0, h / 2, 0); if (ry) g.rotateY(ry); g.translate(x, yb, z); if (c) paint(g, c); return put(m, g);};
  const UV1 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const quad = (m, p, uv = UV1, c) => {const pos = [], u = []; for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); u.push(...uv[i]);} const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); if (c) paint(g, c); return put(m, g);};
  const flatQ = (m, x0, x1, z0, z1, y, s = 3.2) => quad(m, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[x0 / s, z0 / s], [x1 / s, z0 / s], [x1 / s, z1 / s], [x0 / s, z1 / s]]);
  const wallX = (m, x, z0, z1, y0, y1) => quad(m, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [[z0 / 6, y0 / 6], [z1 / 6, y0 / 6], [z1 / 6, y1 / 6], [z0 / 6, y1 / 6]]);
  const wallZ = (m, z, x0, x1, y0, y1) => quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[x0 / 6, y0 / 6], [x1 / 6, y0 / 6], [x1 / 6, y1 / 6], [x0 / 6, y1 / 6]]);
  const cyl = (m, x, yb, z, r0, r1, h, seg, c) => {const g = new T.CylinderGeometry(r0, r1, h, seg).toNonIndexed(); g.translate(x, yb + h / 2, z); if (c) paint(g, c); return put(m, g);};
  const ico = (m, x, y, z, r, c, det = 0) => {const g = new T.IcosahedronGeometry(r, det); g.translate(x, y, z); if (c) paint(g, c); return put(m, g);};
  // 平面形状（十二边形、中庭圆洞）→ 水平面，UV 按米 / s
  const V12 = Array.from({length: 12}, (_, j) => {const a = (15 + 30 * j) * Math.PI / 180; return [RS * Math.cos(a), RS * Math.sin(a)];});
  const circ = (r, n = 40) => Array.from({length: n}, (_, j) => {const a = j / n * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)];});
  const shapeQ = (m, outer, holes, y, s) => {const sh = new T.Shape(outer.map(([x, z]) => new T.Vector2(x, -z))); for (const h of holes) sh.holes.push(new T.Path(h.map(([x, z]) => new T.Vector2(x, -z))));
    const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / s, uv.getY(i) / s); return put(m, g);};
  const cutRects = (R, H) => {const out = []; for (const r of R) {const hs = H.filter(e => e.x0 < r[1] && e.x1 > r[0] && e.z0 < r[3] && e.z1 > r[2]);
      if (!hs.length) {out.push(r); continue;} let xs = [r[0]]; for (const e of hs) xs.push(e.x0, e.x1); xs.push(r[1]); xs = xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++) {const a = xs[i], b = xs[i + 1]; if (b - a < .001) continue; const e = hs.find(q => q.x0 <= a + .01 && q.x1 >= b - .01); if (!e) out.push([a, b, r[2], r[3]]); else {if (e.z0 > r[2]) out.push([a, b, r[2], e.z0]); if (e.z1 < r[3]) out.push([a, b, e.z1, r[3]]);}}}
    return out;};

  // ---- 直达电梯（左边那段店面）----
  lift = makeLifts(ctx, {base: BASE, toW, toL, Y0, levels: LV.map((y, k) => ({y, yc: ceilY(k), name: NAMES[k], sub: LV_SUB[k]})), halls: [LIFT_HALL], start: 0, title: 'SM新生活广场 · 直达电梯', note: 'L1 ～ L4 每层停'});

  // ---- 能进的店、蓝楼、红楼、天桥通道（sm2_more.js）----
  more = buildSm2More({T, inner, cv, ctex, put, box, quad, cyl, ico, MS, LV, ceilY, FONT, AP, U, DEC, BASE, ctx, mats: {floorM, ceilM, whiteM, glassM, shopGlassM, steelM, frameM, vcM, coveM, inM}});
  // 蓝楼直达影城，红楼四层停靠（sm2_more.js 的 LIFTS）
  lifts2 = (more.lifts || []).map(q => makeLifts(ctx, {base: BASE, toW, toL, Y0, levels: q.ks.map((k, i) => ({y: LV[k], yc: q.yc[i], name: NAMES[k], sub: q.sub[k]})), halls: [q.hall], start: 0, title: q.title, note: q.note}));

  // ---- 楼板、吊顶 ----
  const VC = circ(RV, 40);
  for (let k = 0; k < 4; k++) {const y = LV[k], yc = ceilY(k);
    shapeQ(floorM, V12, k ? [VC] : [], y, 3.2);                                                            // 环廊（L1 整块）
    for (const [x0, x1, z0, z1] of cutRects([[BAY.x0, BAY.x1, BAY.z0, BAY.z1]], holeDn(k))) flatQ(floorM, x0, x1, z0, z1, y + .002);   // 扶梯湾
    if (k === 0) flatQ(floorM, ENT.x0, ENT.x1, AP - .2, ENT.z1, y + .002);
    shapeQ(ceilM, V12, [VC], yc, 2.4);
    for (const [x0, x1, z0, z1] of cutRects([[BAY.x0, BAY.x1, BAY.z0, BAY.z1]], holeUp(k))) quad(ceilM, [[x0, yc, z0], [x1, yc, z0], [x1, yc, z1], [x0, yc, z1]], [[x0 / 2.4, z0 / 2.4], [x1 / 2.4, z0 / 2.4], [x1 / 2.4, z1 / 2.4], [x0 / 2.4, z1 / 2.4]]);
    if (k === 0) quad(ceilM, [[ENT.x0, yc, AP], [ENT.x1, yc, AP], [ENT.x1, yc, ENT.z1], [ENT.x0, yc, ENT.z1]], [[0, 0], [3.7, 0], [3.7, 4], [0, 4]]);
    // 扶梯湾两侧墙、后墙；扶梯洞井壁
    for (const s of [-1, 1]) wallX(whiteM, s * 12, BAY.z0, -12, y, yc);
    {const bd = more.bayDoor, yo = bd.yc[k]; if (yo) {wallZ(whiteM, BAY.z0, BAY.x0, bd.x0, y, yc); wallZ(whiteM, BAY.z0, bd.x1, BAY.x1, y, yc); wallZ(whiteM, BAY.z0, bd.x0, bd.x1, yo, yc);} else wallZ(whiteM, BAY.z0, BAY.x0, BAY.x1, y, yc);}   // L2、L3 后墙开口去蓝楼（12-10）
    if (k > 0) for (const e of holeDn(k)) {const ya = ceilY(k - 1); for (const z of [e.z0, e.z1]) wallZ(whiteM, z, e.x0, e.x1, ya, y); for (const x of [e.x0, e.x1]) wallX(whiteM, x, e.z0, e.z1, ya, y);}
    // 中庭边：白色实墙栏板（含楼板厚度那段）+ 上沿竖向格栅；L1 只有吊顶边的白带
    const N = 40; for (let j = 0; j < N; j++) {const a0 = j / N * Math.PI * 2, a1 = (j + 1) / N * Math.PI * 2, p0 = [RV * Math.cos(a0), RV * Math.sin(a0)], p1 = [RV * Math.cos(a1), RV * Math.sin(a1)];
      const q = (m, ya, yb, r = RV, uvx = 1) => {const A = [r / RV * p0[0], r / RV * p0[1]], B = [r / RV * p1[0], r / RV * p1[1]]; quad(m, [[A[0], ya, A[1]], [B[0], ya, B[1]], [B[0], yb, B[1]], [A[0], yb, A[1]]], [[0, 0], [uvx, 0], [uvx, 1], [0, 1]]);};
      if(mallDetail){
        // 环廊按红、黄、蓝三座馆分色，拼缝、灯线嵌入旧栏板的高度范围内。
        const col=['#ae8253','#843d38','#375777'][Math.floor((j+3)%N*3/N)];
        const a=(a0+a1)/2,r=RV-.053;
        box(paintM,r*Math.cos(a),yc+.025,r*Math.sin(a),2*r*Math.tan(Math.PI/N)-.025,.205,.058,-a-Math.PI/2,col);
        q(coveM,yc-.062,yc-.028,RV-.055);
        if(k>0)box(steelM,RV*Math.cos(a0),y+.06,RV*Math.sin(a0),.034,1.005,.046,-a0);
      }
      q(whiteM, yc - .1, k < 3 ? LV[k + 1] : TOP - 1.1);                                                   // 吊顶边的白色带（到上一层楼面）
      if (k > 0 && /[?&]oldrail\b/.test(location.search)) {q(whiteM, y, y + .95); q(whiteM, y, y + .95, RV + .2); quad(whiteM, [[p0[0], y + .95, p0[1]], [p1[0], y + .95, p1[1]], [p1[0] * (RV + .2) / RV, y + .95, p1[1] * (RV + .2) / RV], [p0[0] * (RV + .2) / RV, y + .95, p0[1] * (RV + .2) / RV]]);
        q(grilleM, y + .95, y + 1.3, RV + .1, 2 * Math.PI * RV / N / 1.0);}
      else if (k > 0) {   // 地编 12-12（总策划：质感，生图建模同意）：白色实墙栏板 → 玻璃栏板 + 不锈钢扶手；底下一道白踢脚，吊顶边那条白带（楼板厚度）照旧；?oldrail 看原来的
        q(whiteM, y, y + .08); q(glassM, y + .08, y + 1.03, RV + .06);
        const R0 = RV + .01, R1 = RV + .11, P_ = (p, r) => [p[0] * r / RV, p[1] * r / RV];
        for (const r of [R0, R1]) q(steelM, y + 1.03, y + 1.09, r);   // 扶手两个立面
        {const a0 = P_(p0, R0), b0 = P_(p1, R0), a1 = P_(p0, R1), b1 = P_(p1, R1); quad(steelM, [[a0[0], y + 1.09, a0[1]], [b0[0], y + 1.09, b0[1]], [b1[0], y + 1.09, b1[1]], [a1[0], y + 1.09, a1[1]]]);}   // 扶手顶面
        if (j % 4 === 0) {const pc = P_(p0, RV + .06); box(steelM, pc[0], y + .08, pc[1], .05, .95, .05);}}}   // 立柱
  }
  if(mallDetail){
    for(const [r,d,m] of [[3.18,.15,steelM],[4.1,.075,frameM],[8.91,.21,frameM],[9.22,.045,steelM],[10.3,.08,steelM]]){
      put(m,new T.RingGeometry(r,r+d,80).rotateX(-Math.PI/2).translate(0,LV[0]+.009,0));
    }
  }
  // 中庭顶：圆形采光顶（放射梁）+ 一圈白鼓壁
  {const g = shapeQ(skyM, circ(RV + .6, 40), [], TOP, 1), uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / (2 * RV + 1.2) + .5, pos.getZ(i) / (2 * RV + 1.2) + .5);}
  for (let j = 0; j < 40; j++) {const a0 = j / 40 * Math.PI * 2, a1 = (j + 1) / 40 * Math.PI * 2; quad(whiteM, [[RV * Math.cos(a0), TOP - 1.1, RV * Math.sin(a0)], [RV * Math.cos(a1), TOP - 1.1, RV * Math.sin(a1)], [(RV + .6) * Math.cos(a1), TOP, (RV + .6) * Math.sin(a1)], [(RV + .6) * Math.cos(a0), TOP, (RV + .6) * Math.sin(a0)]]);}
  // 正门走道：两侧墙、接门厅那面墙（门厅比走道宽、吊顶高）
  for (const s of [-1, 1]) {wallX(whiteM, s * 4.4, AP, VZ0, LV[0], ceilY(0)); wallZ(whiteM, VZ0, s * 4.4, s * 7, LV[0], 6.85);}
  wallZ(whiteM, VZ0, -4.4, 4.4, ceilY(0), 6.85);
  for (const s of [-1, 1]) box(frameM, s * 4.2, LV[0], VZ0 - .05, .14, 3.4, .14); box(frameM, 0, LV[0] + 3.4, VZ0 - .05, 8.5, .12, .14);

  // ---- 店面：十二边形每段一间（正门那段只在楼上，扶梯湾三段、电梯那段不做）----
  const gallery = renew && mallDetail ? promenade(T, 'sm2', {put, vcM, trim: steelM, coveM}, LV, E, []) : null;
  const TU = .25, TV = .25, IN = .002; let gi = 0;
  for (let k = 0; k < 4; k++) {gi = 0; for (let j = 0; j < 12; j++) {const d = SEG[j]; if (d === 180 || d === 240 || d === 270 || d === 300 || (d === 90 && k === 0) || more.skipSeg(k, d)) continue;
    const A = V12[(j + 11) % 12], B = V12[j], L = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = (B[0] - A[0]) / L, tz = (B[1] - A[1]) / L, nx = -U[j][0], nz = -U[j][1];   // A→B 逆时针；n 指向圆心（走廊）
    const y0 = LV[k], y1 = ceilY(k), yg = y1 - 1.15, P = s => [A[0] + tx * s, A[1] + tz * s], off = (p, dd) => [p[0] - nx * dd, p[1] - nz * dd];
    box(whiteM, A[0] + nx * .1, y0, A[1] + nz * .1, .45, y1 - y0, .3, Math.atan2(-tz, tx));
    const fc = more.facade(k, gi++), cellI = fc.cell, ruv = more.rowUV(fc.row);
    gallery?.windowBay(...P(L/2),nx,nz,y0,yg-y0,L,cellI,j+k);
    const flip = (tx * nz - tz * nx) < 0, fa = flip ? 1 : 0, fb = flip ? 0 : 1;
    const col = cellI % 4, rowI = Math.floor(cellI / 4), u0 = col * TU, v0 = 1 - (rowI + 1) * TV, vt = Math.min(1, (yg - y0) / 4.5) * TV, sv0 = ruv[1], sv1 = ruv[3];
    const a = P(0), b = P(L), A1 = off(a, .45), B1 = off(b, .45), A2 = off(a, .02), B2 = off(b, .02), A3 = off(a, -.08), B3 = off(b, -.08);
    quad(inM, [[A1[0], y0, A1[1]], [B1[0], y0, B1[1]], [B1[0], yg, B1[1]], [A1[0], yg, A1[1]]], [[u0 + IN + fa * (TU - 2 * IN), v0 + IN], [u0 + IN + fb * (TU - 2 * IN), v0 + IN], [u0 + IN + fb * (TU - 2 * IN), v0 + vt - IN], [u0 + IN + fa * (TU - 2 * IN), v0 + vt - IN]]);
      if(mallDetail)reveal(quad,A3,B3,y0,yg,frameM,coveM);
    quad(shopGlassM, [[A2[0], y0, A2[1]], [B2[0], y0, B2[1]], [B2[0], yg, B2[1]], [A2[0], yg, A2[1]]]);
    quad(frameM, [[A3[0], yg, A3[1]], [B3[0], yg, B3[1]], [B3[0], y1, B3[1]], [A3[0], y1, A3[1]]]);
    flatQ(floorM, Math.min(A[0], B[0], A1[0], B1[0]), Math.max(A[0], B[0], A1[0], B1[0]), Math.min(A[1], B[1], A1[1], B1[1]), Math.max(A[1], B[1], A1[1], B1[1]), y0 - .004);   // 橱窗和店内图之间那条地
    const sw = Math.min(5.4, L - 1.4), SA = off(P((L - sw) / 2), -.11), SB = off(P((L + sw) / 2), -.11);
    quad(more.nameM, [[SA[0], yg + .2, SA[1]], [SB[0], yg + .2, SB[1]], [SB[0], y1 - .2, SB[1]], [SA[0], y1 - .2, SA[1]]], [[fa, sv0], [fb, sv0], [fb, sv1], [fa, sv1]].map(([x, yy]) => [.02 + x * .96, yy]));
    for (let q = 1; q < 3; q++) {const p = P(L * q / 3), c0 = [p[0] + nx * .03 - tx * .035, p[1] + nz * .03 - tz * .035], c1 = [p[0] + nx * .03 + tx * .035, p[1] + nz * .03 + tz * .035]; quad(frameM, [[c0[0], y0, c0[1]], [c1[0], y0, c1[1]], [c1[0], yg, c1[1]], [c0[0], yg, c0[1]]]);}}}
  // 正门那段在 L1 是走道口：两边壁柱
  for (const s of [-1, 1]) box(whiteM, s * 4.4, LV[0], AP + .1, .45, ceilY(0) - LV[0], .3);

  // ---- 剪刀扶梯（沿 w 走）----
  const ESTEPS = [], V3 = T.Vector3;
  for (const e of E) {const s = Math.sign(e.wh - e.wl), L = Math.abs(e.wh - e.wl), y0 = LV[e.k], y1 = LV[e.k + 1], dy = y1 - y0, len = Math.hypot(L, dy), ang = Math.atan2(dy, L);
    const FM = new T.Matrix4().makeBasis(new V3(0, 0, s), new V3(0, 1, 0), new V3(-s, 0, 0)).setPosition(e.xc, 0, e.wl);   // 扶梯框架：x 沿梯往上、z 横过梯身
    const putF = (m, g) => {g.applyMatrix4(FM); return put(m, g);}, qF = (m, p, uv) => {const g = new T.BufferGeometry(), pos = [], u = []; for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); u.push(...(uv || UV1)[i]);} g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return putF(m, g);};
    const tilt = (m, cy, z, h, d, ex = 0) => {const g = new T.BoxGeometry(len + ex, h, d).toNonIndexed(); g.rotateZ(ang); g.translate(L / 2, cy, z); return putF(m, g);};
    for (const z of [-1.8, 1.8]) {qF(glassM, [[0, y1, z], [L, y1, z], [L, y1 + 1.05, z], [0, y1 + 1.05, z]]); const g = new T.BoxGeometry(L, .06, .08).toNonIndexed(); g.translate(L / 2, y1 + 1.08, z); putF(steelM, g);}   // 楼上洞边栏杆
    qF(glassM, [[0, y1, -1.8], [0, y1, 1.8], [0, y1 + 1.05, 1.8], [0, y1 + 1.05, -1.8]]);
    [[-1.65, -.15], [.15, 1.65]].forEach(([a, b], li) => {const n = Math.ceil(len / .4), sx = L / n, sy = dy / n, pos = [], uv = [];
      const qd = (p, t) => {for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); uv.push(...t[i]);}};
      for (let k = -1; k <= n; k++) {const yt = Math.min(y1, y0 + (k + 1) * sy), xa = k * sx, xb = xa + sx; qd([[xa, yt, a], [xa, yt, b], [xb, yt, b], [xb, yt, a]], UV1); qd([[xa, yt - sy, a], [xa, yt - sy, b], [xa, yt, b], [xa, yt, a]], [[0, 0], [1, 0], [1, .3], [0, .3]]);}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.applyMatrix4(FM); g.applyMatrix4(BASE);
      const m = new T.Mesh(g, stepM); m.frustumCulled = false; inner.add(m); ESTEPS.push({m, dir: li === e.up ? 1 : -1, sx, sy, s});
      for (const z of [a - .08, b + .08]) {tilt(glassM, (y0 + y1) / 2 + .6, z, .95, .03); tilt(steelM, (y0 + y1) / 2 + 1.1, z, .08, .1, .6); tilt(steelM, (y0 + y1) / 2 - .05, z, .4, .06);}});
    {const g = new T.BoxGeometry(len, 1.1, 3.9).toNonIndexed(); g.rotateZ(ang); g.translate(L / 2, (y0 + y1) / 2 - .75, 0); putF(whiteM, g);}}
  // 楼层牌（扶梯湾口，吊着）
  for (let k = 0; k < 4; k++) {const y = ceilY(k) - 1.3, z = -14.6, v0 = 1 - (k + 1) / 4, v1 = 1 - k / 4;
    for (const s of [1, -1]) quad(hexM, [[-1.6 * s, y, z + s * .02], [1.6 * s, y, z + s * .02], [1.6 * s, y + .55, z + s * .02], [-1.6 * s, y + .55, z + s * .02]], [[0, v0], [1, v0], [1, v1], [0, v1]]);
    for (const dx of [-1.2, 1.2]) box(steelM, dx, y + .55, z, .03, ceilY(k) - y - .55, .03);}

  // ---- 中庭底：两台展示车 + 价格牌、周大福红色岛柜；中间吊蓝色 LED 竖屏 ----
  const showCar = (x, z, ry, col, tagU) => {const c = Math.cos(ry), s = Math.sin(ry), P = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    cyl(vcM, x, LV[0], z, 3, 3, .12, 28, '#e9e9e7'); DEC.push({x, z, r: 3.2, k: 0});
    const bx = (u, y, v, w, h, d, cc, m = paintM) => {const [px, pz] = P(u, v); box(m, px, LV[0] + y, pz, w, h, d, ry, cc);};
    if(mallDetail){
      exhibit(T, P, LV[0], ry, col, bx, paint, put, paintM, vcM);
    }else{
    bx(0, .42, 0, 4.7, .62, 1.92, col); bx(-.25, 1.04, 0, 2.5, .5, 1.72, col); bx(-.25, 1.06, 0, 2.3, .44, 1.76, '#1b2129', vcM); bx(.95, 1.0, 0, .4, .46, 1.7, '#1b2129', vcM);   // 车身、车顶、车窗
    bx(2.36, .55, 0, .04, .22, 1.5, '#e8eef4', vcM); bx(-2.36, .62, 0, .04, .16, 1.6, '#c8102e', vcM);                                                                         // 前灯、尾灯
    for (const [u, v] of [[1.5, .9], [1.5, -.9], [-1.45, .9], [-1.45, -.9]]) {const [px, pz] = P(u, v), g = new T.CylinderGeometry(.37, .37, .26, 14).toNonIndexed(); g.rotateX(Math.PI / 2); g.rotateY(ry); g.translate(px, LV[0] + .49, pz); paint(g, '#202224'); put(vcM, g);}
    }
    const [tx2, tz2] = P(0, 2.4); box(steelM, tx2, LV[0], tz2, .05, 1.1, .05); const tc = Math.cos(ry), ts = Math.sin(ry);
    quad(tagM, [[tx2 - .45 * tc, LV[0] + 1.1, tz2 + .45 * ts], [tx2 + .45 * tc, LV[0] + 1.1, tz2 - .45 * ts], [tx2 + .45 * tc, LV[0] + 2.0, tz2 - .45 * ts], [tx2 - .45 * tc, LV[0] + 2.0, tz2 + .45 * ts]], [[tagU, 0], [tagU + .5, 0], [tagU + .5, 1], [tagU, 1]]);};
  showCar(-4.2, 2.2, .5, '#f4f4f2', 0); showCar(4.0, -2.6, -2.4, '#16181b', .5);
  {const x = 6.5, z = 6.0; box(vcM, x, LV[0], z, 3, .95, 3, 0, '#b01e2a'); box(vcM, x, LV[0] + .95, z, 3.1, .06, 3.1, 0, '#e6c46a'); box(glassM, x, LV[0] + 1.01, z, 2.8, .4, 2.8); box(vcM, x, LV[0] + .2, z, 1.2, 2.4, 1.2, 0, '#b01e2a');   // 周大福岛柜：红色方柜 + 金边 + 玻璃台面 + 中间红色立柱
    for (let i = 0; i < 8; i++) ico(vcM, x - 1.1 + (i % 4) * .7, LV[0] + 1.1, z + (i < 4 ? -1.1 : 1.1), .06, '#f1cf6e', 1);
    for (const [a, b] of [[0, -.61], [.61, 0], [0, .61], [-.61, 0]]) {const ry = Math.atan2(a, b); const c = Math.cos(ry), s = Math.sin(ry); const cx = x + a * 1.02, cz = z + b * 1.02, p = (u) => [cx + u * c, cz - u * s];
      quad(cfkM, [[p(-.6)[0], LV[0] + 2.05, p(-.6)[1]], [p(.6)[0], LV[0] + 2.05, p(.6)[1]], [p(.6)[0], LV[0] + 2.55, p(.6)[1]], [p(-.6)[0], LV[0] + 2.55, p(-.6)[1]]]);}   // 立柱四面金字招牌
    DEC.push({x, z, r: 2.2, k: 0});}
  if(!renew){const w = 3.2, y0 = 6.8, y1 = 17.8; for (const s of [1, -1]) quad(ledM, [[-w / 2 * s, y0, .08 * s], [w / 2 * s, y0, .08 * s], [w / 2 * s, y1, .08 * s], [-w / 2 * s, y1, .08 * s]]);   // 正反两面都是屏
    box(frameM, 0, y0 - .12, 0, w + .24, y1 - y0 + .24, .14); for (const dx of [-1.2, 1.2]) box(steelM, dx, y1 + .12, 0, .04, TOP - y1 - .12, .04);}
  // 几棵大盆栽（中庭边）
  for (const [x, z] of [[-8.6, -3], [8.8, 2.5], [-2.5, -8.4]]) {cyl(vcM, x, LV[0], z, .55, .45, .7, 12, '#f2f2f0'); if(mallDetail)put(vcM,paint(leaves(T,x,LV[0]+.69,z,1.12,26),'#3c6347'));
    else ico(vcM, x, LV[0] + 1.6, z, .95, '#3f8f4a', 1); DEC.push({x, z, r: .9, k: 0});}

  // ---- 门厅：藏掉外观模型门厅后面的白亮面和内门框（sm_glow / sm_frame），和一期同一个办法 ----
  // 连廊、门厅的玻璃（外壳 sm2_clear）改真透明，从连廊里看得见外面的路（12-10 用户：「连着的廊桥都需要可以连通，玻璃是透明的」）
  const openVest = () => {let n = 0; scene.traverse(o => {if (!o.isMesh) return; for (const m of [].concat(o.material)) {if (!m) continue; if (/^sm_(glow|frame)/.test(m.name) && m.visible) {m.visible = false; n++;}
    if (/^sm2_clear/.test(m.name) && !m.userData.clear) {m.userData.clear = true; m.transparent = true; m.opacity = .3; m.depthWrite = false; m.side = T.DoubleSide; if ('roughness' in m) {m.roughness = .05; m.metalness = .3;} m.needsUpdate = true; o.renderOrder = 3;}}}); return n;};

  // ---- 合并、摆进世界 ----
  let tris = 0;
  if(mallDetail){
    refineSurfaces(ctx,'sm2',floorM,ceilM,frameM,glassM,shopGlassM,steelM);
    refineEntry('sm2',box,vcM,steelM,coveM);
  }
  gallery?.finish();
  const space = mallSpace(T, inner, BASE, 'sm2', LV, DEC);
tris += space?.tris || 0;
for (const [m, arr] of BK) {const g = mergeGeometries(arr); if (!g) {console.warn('SM2：合并失败', m); continue;} g.applyMatrix4(BASE); g.computeBoundingSphere(); const o = new T.Mesh(g, m); if (m.transparent) o.renderOrder = 2; inner.add(o); tris += g.attributes.position.count / 3;}
  for (const s of ESTEPS) tris += s.m.geometry.attributes.position.count / 3;
  (ctx.surfaces = ctx.surfaces || []).push((x, z, y) => {
    const h=surface(x,z,y);
    // 传送只把广场地面当落点。站在桥下仍是室外，走到楼上才进入商场。
    if(h===null&&y<Y0+3){
      const [a,b]=toL(x,z);
      if(yard.block(a,b,0)===false)return ground(x,z);
    }
    return h;
  });
  (ctx.blockers = ctx.blockers || []).push(blocker);
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const [lx, lz] = toL(x, z); return (inShell(lx, lz) || inDH(lx, lz)) && y < Y0 + TOP;});
  const wdx = sn, wdz = cs;   // 本地 +w 的世界方向
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {const e = escAt(P.x, P.z, P.y); if (!e) return; const v = .5 * e.dir * Math.sign(e.e.wh - e.e.wl) * dt; P.x += wdx * v; P.z += wdz * v;});
  const anim = t => {for (const s of ESTEPS) {const ph = ((t * .5 * s.dir) % s.sx + s.sx) % s.sx - s.sx / 2; s.m.position.set(wdx * s.s * ph, ph / s.sx * s.sy, wdz * s.s * ph);}};
  const [CX, CZ] = toW(0, 0); let vis = null, opened = 0, oT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera && ctx.camera.position; if (!c) return; const near = Math.hypot(c.x - CX, c.z - CZ) < 260; if (near !== vis) {vis = near; inner.visible = near;} if (!near) return;
    yard.update(dt);gems?.update();
    wing.update();atrium?.update();
    anim(ctx.U && ctx.U.uTime ? ctx.U.uTime.value : performance.now() / 1000);
    if (opened < 2 && (oT -= dt || 0) <= 0) {oT = 2; if (openVest()) opened++;}});
  console.log(`SM 二期室内：圆形中庭 4 层 + 蓝楼影城 / 电玩城 + 红楼美食街，约 ${Math.round((tris + lift.tris) / 1000)}k 面`);
  const act = makeMallAct(ctx, {id: 'sm2', name: 'SM新生活广场（二期）', toW, toL, Y0, spots: [...more.acts,...south.spots,...wing.spots], fx: more.fx, host: inner});
  return {act, inner, atrium, space, surfaces, surface, blocker, escAt, toW, toL, Y0, LV, E, WALK: [], tris: tris + lift.tris, openVest, lift, lifts2, more, lifts: [lift, ...lifts2], inShell: (x, z) => inShell(x, z) || inDH(x, z)};
}
