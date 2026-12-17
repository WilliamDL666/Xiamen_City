import {promenade} from './mall_promenade.js?v=974';
import {mallSpace, renew, court} from './mall_space.js?v=974';
import {mallDetail, surfaces as refineSurfaces, entry as refineEntry, reveal} from './mall_refine.js?v=974';
// ---------- 厦门 SM 城市广场（一期）里面：能走进去逛（生图建模 2026-12-10，总策划）----------
// 外壳：生图建模的 SM 一期外观（raw/mall_build/b_sm1.py → assets/tripo/out/sm1.glb，原点底面中心、正面朝本地 +z）。接入照 mixc_in.js：tripo_lm.js 摆好外壳后调 makeSmIn(ctx, {x, z, face, y})
// 风格照 docs/会话笔记/SM室内参考.md（用户实拍）：明亮、白、实用的家庭商场，不做豪华风——
//   浅灰白大块抛光地砖（反光强）、走廊中线一条更浅的砖带；白色方块穿孔吸音板吊顶 + 冷白圆筒灯；走廊上方下沉的白色灯槽假梁、边上灯带；
//   店面整面玻璃橱窗 + 深灰框 + 门楣发光字；剪刀扶梯（玻璃扶手、不锈钢侧板、黑梯级），扶梯底下斜白板印黄色像素广告「SM B1 焕新升级啦！」，扶梯顶吊横屏「L2」；
//   蓝色扁六边形楼层牌、绿色方向牌（地铁乌石浦站 · SM旺街 · 沃尔玛 ↓）；L1 街中间木色糕点岛柜「沪溪河 桃酥」
// 平面（本地米）：外壳 x ±100.8、z −55.8～39.2（正面），室内墙退 2.8（x ±98、z −53～36.4）（12-10 第三轮按 OSM 真实轮廓从 250 缩到 200 长）
//   注意：这里的「本地」是老外壳坐标；新 sm1.glb 的原点往前挪了 3 米（包围盒变了），toW / BASE 里加 OZ 补回来；层高 5.2：B1 −4.8、L1 0.05、L2 5.25、L3 10.45（L4、L5 不做，L3 吊顶 15.1）
//   一条长直商业街沿 x 贯穿（z −14～−6，宽 8，x −88～88）；正门进来一条宽 16 的横街（x −8～8）从门厅接到商业街；两边一间间 8 米的铺位，进深 12
//   正门门洞 x −8～8（和外观模型的中庭门洞对齐）；外观模型里的门厅（地砖、吊顶、两侧白墙）照用，门厅后面那块白亮面和内门框（材质 sm_glow / sm_frame）这里藏掉
//   剪刀扶梯三部，都在商业街靠里一侧（z −14～−10.4），往 +x 上：B1→L1 和 L2→L3 在 x 12～21，L1→L2 在 x 24～33
// 二期圆楼 4 层通高中庭（蓝色 LED 屏、展车、周大福岛柜）这一轮没做，见 docs/会话笔记/SM建模-当前状态.md「室内」一节
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeMallAct, walkSpots} from './mall_act.js?v=974';   // 12-10 店里能交互（点餐、买票、逛店）
import {makeLifts} from './lift.js?v=974';
import {retailAccents} from './retail_accents.js?v=974';
import {wearStore} from './retail_wear.js?v=974';
import {SHOPKIT} from './sm_shopkit.js?v=974';   // 地编 12-12 第 ③ 批：书店、数码、童装、家居的店内摆法（生图建模同意）

// 能走进去的店（店名照用户实拍整理的参考）：每家挑「同一层、离 (x, z) 最近的那段铺位」的 n 间
export const SM_SHOPS = [
  {id: 'sm_walmart', name: '沃尔玛', en: 'WALMART', k: 0, n: 3, x: -60, z: -20, kind: 'market', col: ['#0071ce', '#ffffff']},
  {id: 'sm_wangjie', name: 'SM旺街', en: '美食街 · FOOD STREET', k: 0, n: 3, x: 60, z: 0, kind: 'food', col: ['#d9482b', '#fff4d6']},
  {id: 'sm_cfj', name: '周大福', en: 'CHOW TAI FOOK', k: 1, n: 1, x: -26, z: 0, kind: 'jewel', col: ['#b01e2a', '#f1cf6e']},
  {id: 'sm_nike', name: 'Nike', en: 'JUST DO IT', k: 1, n: 2, x: 44, z: -20, kind: 'sport', col: ['#111111', '#ffffff']},
  {id: 'sm_mcd', name: '麦当劳', en: "McDonald's", k: 2, n: 2, x: -44, z: 0, kind: 'burger', col: ['#d52b1e', '#ffc72c']},
  {id: 'sm_hm', name: 'H&M', en: 'FASHION', k: 2, n: 2, x: 4, z: -20, kind: 'cloth', col: ['#e50010', '#ffffff']},
  // 地编 12-12 第 ③ 批（总策划：每层 2～3 家主力店，先补 L3；新店用自拟名）：店内摆法在 sm_shopkit.js
  {id: 'sm_book', name: '鹭岛书房', en: 'BOOKS · CAFE', k: 3, n: 2, x: -36, z: 0, kind: 'book', col: ['#2f4a3a', '#f2e6c8']},
  {id: 'sm_digital', name: '海峡数码', en: 'DIGITAL · 手机 电脑 家电', k: 3, n: 2, x: 36, z: -20, kind: 'digital', col: ['#18263a', '#7fd3ff']},
  {id: 'sm_kidswear', name: '童趣衣橱', en: 'KIDS WEAR', k: 3, n: 1, x: -52, z: -20, kind: 'kidswear', col: ['#f6a623', '#ffffff']},
  {id: 'sm_home', name: '屿居家居', en: 'HOME · LIVING', k: 2, n: 2, x: 52, z: 0, kind: 'home', col: ['#6b5a48', '#f4ecdf']},
  // 主街新增的本地店，与两翼的小店共用购物、换装和导航。
  {id:'sm_walnut',name:'胡桃家居',en:'WOOD',k:0,n:2,x:-48,z:0,kind:'home',col:['#715548','#fff5de']},
  {id:'sm_cam',name:'鹭岛影像',en:'CAMERA',k:0,n:2,x:4,z:-20,kind:'digital',col:['#304860','#fff5de']},
  {id:'sm_dawn',name:'晨光书局',en:'STATIONERY',k:0,n:2,x:40,z:-20,kind:'book',col:['#2e6559','#fff5de']},
  {id:'sm_cotton',name:'棉花时装',en:'COTTON',k:1,n:2,x:-72,z:-20,kind:'cloth',col:['#964344','#fff5de']},
  {id:'sm_nord',name:'榕下书屋',en:'CAFE & BOOKS',k:1,n:2,x:0,z:-20,kind:'book',col:['#445b33','#fff5de']},
  {id:'sm_gold',name:'珊瑚珠宝',en:'CORAL',k:1,n:1,x:68,z:0,kind:'jewel',col:['#843c52','#fff5de']},
  {id:'sm_run',name:'云端跑步',en:'RUN CLUB',k:2,n:2,x:72,z:-20,kind:'sport',col:['#326268','#fff5de']},
  {id:'sm_mini',name:'贝壳童装',en:'SHELL',k:2,n:1,x:-68,z:-20,kind:'kidswear',col:['#d95a44','#fff5de']},
  {id:'sm_vista',name:'视界电脑',en:'COMPUTERS',k:2,n:2,x:-68,z:0,kind:'digital',col:['#2e4753','#fff5de']},
  {id:'sm_hill',name:'山海家居',en:'LIVING',k:3,n:2,x:-76,z:-20,kind:'home',col:['#605145','#fff5de']},
  {id:'sm_math',name:'几何衣社',en:'ATELIER',k:3,n:2,x:0,z:-20,kind:'cloth',col:['#655268','#fff5de']},
  {id:'sm_wave',name:'海浪运动',en:'BLUE WAVE',k:3,n:2,x:60,z:0,kind:'sport',col:['#325580','#fff5de']},
];

export const SM1_OZ = 3.0;   // 新 sm1.glb 原点 = 老外壳本地 (0, −3)：外壳本地 = 老本地 + (0, 3)
import {galleria} from './sm_galleria.js?v=974';
const LV = [-4.8, .05, 5.25, 10.45], TOP = 15.1, NAMES = ['B1', 'L1', 'L2', 'L3'];
const ceilY = k => (k < 3 ? LV[k + 1] - .55 : TOP);
const OX0 = -98, OX1 = 98, OZ0 = -53, OZ1 = 36.4;                     // 室内墙
const ST = {x0: -88, x1: 88, z0: -14, z1: -6};                          // 商业街
const CC = {x0: -8, x1: 8, z0: -6};                                       // 横街（正门进来）：L1 一直通到门厅，楼上到 z 27 为止
const ccZ1 = k => (k === 1 ? OZ1 : 27);
const VZ0 = 27.5, DH = {x0: -8, x1: 8, z0: OZ1, z1: 52};                  // 外观模型的门厅 z 27.5～44.5；DH：门洞 + 门外到地面
const SD = 12, UW = 8;                                                    // 铺位进深、开间
const E = [{x0: 12, x1: 21, z0: -14, z1: -10.4, k: 0, up: 0}, {x0: 24, x1: 33, z0: -14, z1: -10.4, k: 1, up: 1}, {x0: 12, x1: 21, z0: -14, z1: -10.4, k: 2, up: 0}];   // up：往上那条（0 靠 z0）
// 直达电梯（总策划 12-10）：两个电梯厅，各两部，在横街两边、正对扶梯那一侧的铺位（x −24～−16、16～24，商业街北边店面线 z −6），B1～L3 每层都停
// 天桥通道（生图建模 12-10，总策划「一二期用廊桥连在一起」）：L2 北排 x 66～70 让出一间铺位，一直通到正面外墙（外观模型在这里开了门洞，b_sm1.py cut_box），接 v2/sm_bridge_in.js
export const SM1_BRIDGE = {x0: 66, x1: 70, z0: -6, z1: 39.6, k: 2, door: [68, 39.2]};   // door：外墙门洞中心（外壳本地）
const BR = SM1_BRIDGE;
const LIFT_HALLS = [-20, 20].map(x => ({x, z: -6, tx: 1, tz: 0, nx: 0, nz: -1, hw: 4, cars: [-1.7, 1.7]}));
const LV_SUB = ['沃尔玛 · SM旺街 · 地铁乌石浦站', '周大福 · Nike · 沪溪河 · 正门', '麦当劳 · H&M · 天桥去二期', '童装 · 家居 · 亲子'];
const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';

export function makeSmIn(ctx, P0 = {}) {
  const {THREE: T, scene, ground, cv, ctex} = ctx;
  const X = P0.x ?? 0, Z = P0.z ?? 0, FA = P0.face ?? 0, cs = Math.cos(FA), sn = Math.sin(FA), Y0 = P0.y ?? ground(X, Z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const OZ = SM1_OZ, toW = (lx, lz) => [X + lx * cs + (lz + OZ) * sn, Z - lx * sn + (lz + OZ) * cs], toL = (x, z) => {const dx = x - X, dz = z - Z; return [dx * cs - dz * sn, dx * sn + dz * cs - OZ];};
  const BASE = new T.Matrix4().compose(new T.Vector3(X, Y0, Z), new T.Quaternion().setFromEuler(new T.Euler(0, FA, 0)), new T.Vector3(1, 1, 1)).multiply(new T.Matrix4().makeTranslation(0, 0, OZ));
  const inner = new T.Group(); inner.name = 'sm_in'; scene.add(inner);
  let rs = 24680; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];

  // ---- 平面判断 ----
  const inShell = (x, z) => x > -100.8 && x < 100.8 && z > -55.8 && z < 39.2;
  const inStreet = (x, z) => x > ST.x0 && x < ST.x1 && z > ST.z0 && z < ST.z1;
  const inCC = (k, x, z) => x > CC.x0 && x < CC.x1 && z >= CC.z0 - .01 && z < ccZ1(k);
  const inE = (e, x, z, m = 0) => x >= e.x0 - m && x <= e.x1 + m && z >= e.z0 - m && z <= e.z1 + m, rampY = (e, x) => lerp(LV[e.k], LV[e.k + 1], clamp((x - e.x0) / (e.x1 - e.x0), 0, 1));
  const hole = (k, x, z) => (renew && k > 1 && x > court.x0-.19 && x < court.x1+.19 && z > court.z0-.19 && z < court.z1+.19) || E.some(e => e.k + 1 === k && inE(e, x, z));
  const inDH = (x, z) => x > DH.x0 && x < DH.x1 && z >= DH.z0 && z < DH.z1;
  const gOut = (() => {const [a, b] = toW(0, DH.z1); return ground(a, b) - Y0;})();
  const dhY = z => z <= 44.5 ? LV[1] : lerp(LV[1], gOut + .03, (z - 44.5) / (DH.z1 - 44.5));   // 门厅（外观模型里）走到头再接门外地面
  const inBR = (x, z) => x > BR.x0 && x < BR.x1 && z >= BR.z0 - .01 && z < BR.z1;
  const west=galleria(T,inner,BASE,false),east=galleria(T,inner,BASE,false,true);
  const corridor = (k, x, z) => (k===1&&(west.inHall(x,z)||east.inHall(x,z)))||inStreet(x, z) || inCC(k, x, z) || (k === BR.k && inBR(x, z));
  const WALK = [], wHit = (w, lx, lz) => {const dx = lx - w.mx, dz = lz - w.mz; return [dx * w.tx + dz * w.tz, -(dx * w.nx + dz * w.nz)];};   // → [沿店面 u, 往店里 v]
  const DEC = [];   // 地上挡人的摆设：圆 {x, z, r, k}

  // ---- 能站的高度、挡人（世界坐标，和 mixc_in.js 同一个接口）----
  function surfaces(x, z) {const [lx, lz] = toL(x, z);
    const dh = inDH(lx, lz); if (!dh && !inShell(lx, lz) && !inBR(lx, lz)) return null;
    const out = []; if (dh) out.push(Y0 + dhY(lz));
    for (let k = 0; k < 4; k++) if (corridor(k, lx, lz) && !hole(k, lx, lz)) out.push(Y0 + LV[k]);
    for (const e of E) if (inE(e, lx, lz)) out.push(Y0 + rampY(e, lx));
    for (const w of WALK) {const [u, v] = wHit(w, lx, lz); if (Math.abs(u) < w.hw && v > -.05 && v < w.D) out.push(Y0 + LV[w.k]);}
    {const h = lift.surf(lx, lz, null); if (h !== null) out.push(Y0 + h);}   // 电梯轿厢、门口（轿厢在走：报它现在的高度）
    return out.length ? out : null;}
  function surface(x, z, yNow) {const s = surfaces(x, z); if (!s) return null; let b = null; for (const h of s) if (h <= yNow + .7 && (b === null || h > b)) b = h; return b;}
  function blocker(x, z, y) {const [lx, lz] = toL(x, z); if (!inShell(lx, lz) && !inBR(lx, lz)) return false; const yr = y - Y0; if (yr > TOP + 1 || yr < LV[0] - 2) return false;
    if (inDH(lx, lz) && yr < LV[1] + 3) return false;                                                        // 正门门洞放开
    {const b = lift.block(lx, lz, yr); if (b !== null) return b;}                                              // 电梯：门开着才进得去，轿厢里能站
    for (const e of E) {if (!inE(e, lx, lz) || yr < LV[e.k] - .5 || yr > LV[e.k + 1] + .5) continue; return Math.abs(rampY(e, lx) - yr) > .75;}   // 在扶梯上：只认梯身高度
    const k = LV.findIndex(h => Math.abs(yr - h) < 1.6); if (k < 0) return false;
    for (const d of DEC) if (d.k === k && Math.hypot(lx - d.x, lz - d.z) < d.r) return true;
    for (const w of WALK) {if (w.k !== k) continue; const [u, v] = wHit(w, lx, lz);                         // 能走进去的店：店里和门洞放行，家具挡
      if ((Math.abs(u) < w.hw - .3 && v > .2 && v < w.D - .3) || (Math.abs(u) < w.dh - .25 && v > -.6 && v < .6)) return w.blk.some(([u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1);}
    if (k===1 && east.inHall(lx,lz)) return east.blocked(lx,lz);
    if (k===1 && west.inHall(lx,lz)) return west.blocked(lx,lz);
    if (!corridor(k, lx, lz)) return true;                                                                    // 店面、墙
    if (hole(k, lx, lz)) return true;                                                                         // 楼上扶梯洞的栏杆
    return false;}
  const escAt = (x, z, y) => {const [lx, lz] = toL(x, z); for (const e of E) if (inE(e, lx, lz)) {if (y !== undefined && Math.abs(Y0 + rampY(e, lx) - y) > .8) continue; const li = lz < (e.z0 + e.z1) / 2 ? 0 : 1; return {e, dir: li === e.up ? 1 : -1};} return null;};

  // ---- 材质：明亮、白、偏冷（都标 toy，toyfy 不再改）----
  const MS = (o, env = .35) => {const m = new T.MeshStandardMaterial(o); m.userData.toy = true; m.envMapIntensity = env; return m;};
  const floorTex = (() => {const S = 256, [c, g] = cv(S, S);   // 0.8 米一块（一张 = 3.2 米，4×4 块）：浅灰白、很淡的接缝
    g.fillStyle = '#eceeed'; g.fillRect(0, 0, S, S); for (let k = 0; k < 900; k++) {g.fillStyle = rnd() < .5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.06)'; g.fillRect(rnd() * S, rnd() * S, 2, 2);}
    g.fillStyle = 'rgba(150,155,158,.35)'; for (let i = 0; i < 4; i++) {g.fillRect(i * 64, 0, 1.5, S); g.fillRect(0, i * 64, S, 1.5);} const t = ctex(c); t.anisotropy = 8; return t;})();
  const floorM = MS({map: floorTex, color: '#ffffff', roughness: .12, metalness: .08, emissive: '#55595c', emissiveIntensity: .45, side: T.DoubleSide}, 1.1);   // 抛光砖：低粗糙、反光强
  const bandM = MS({color: '#f7f8f7', roughness: .1, metalness: .08, emissive: '#5c6062', emissiveIntensity: .5, side: T.DoubleSide}, 1.1);                  // 走廊中线浅色砖带
  const ceilTex = (() => {const S = 256, [c, g] = cv(S, S), [e, ge] = cv(S, S);   // 一张 = 2.4 米：4×4 块 0.6 米穿孔板 + 中间一盏圆筒灯；自发光底色调亮，免得被天光压成蓝灰
    g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, S, S); g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 4; y < S; y += 6) for (let x = 4; x < S; x += 6) g.fillRect(x, y, 1.4, 1.4);
    g.fillStyle = 'rgba(120,124,128,.45)'; for (let i = 0; i < 4; i++) {g.fillRect(i * 64, 0, 2, S); g.fillRect(0, i * 64, S, 2);}
    ge.fillStyle = '#8c8e90'; ge.fillRect(0, 0, S, S); const x = S / 2, y = S / 2; g.fillStyle = '#dfe1e2'; g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill();
    const g2 = ge.createRadialGradient(x, y, 0, x, y, 22); g2.addColorStop(0, '#fff'); g2.addColorStop(.6, 'rgba(235,245,255,.95)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); ge.fillStyle = g2; ge.beginPath(); ge.arc(x, y, 22, 0, 7); ge.fill();
    return [ctex(c), ctex(e)];})();
  const ceilM = MS({map: ceilTex[0], emissive: '#eef6ff', emissiveMap: ceilTex[1], emissiveIntensity: 1.05, color: '#ffffff', roughness: .7, side: T.DoubleSide});
  const coveM = MS({color: '#ffffff', emissive: '#eef6ff', emissiveIntensity: 2.2, side: T.DoubleSide});     // 灯带（冷白）
  const whiteM = MS({color: '#fbfbf9', roughness: .45, emissive: '#8a8c8c', emissiveIntensity: .6, side: T.DoubleSide});
  const glassM = MS({color: '#dde9ee', transparent: true, opacity: .2, roughness: .05, metalness: .2, side: T.DoubleSide, depthWrite: false});
  const shopGlassM = MS({color: '#eef6f8', transparent: true, opacity: .06, roughness: .05, metalness: .1, side: T.DoubleSide, depthWrite: false}, .3);
  const steelM = MS({color: '#dfe3e6', metalness: .5, roughness: .25, emissive: '#3a3c3e', emissiveIntensity: .5, side: T.DoubleSide});
  const frameM = MS({color: '#3a3e43', metalness: .5, roughness: .4, emissive: '#15171a', emissiveIntensity: .4, side: T.DoubleSide});
  const vcM = MS({vertexColors: true, roughness: .6, emissive: '#3a3a3a', emissiveIntensity: .35, side: T.DoubleSide});
  const stepTex = (() => {const [c, g] = cv(64, 64); g.fillStyle = '#26282b'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#383b3f'; for (let x = 2; x < 64; x += 6) g.fillRect(x, 0, 3, 64); g.fillStyle = '#e8c23a'; g.fillRect(0, 0, 64, 5); g.fillRect(0, 0, 4, 64); g.fillRect(60, 0, 4, 64); return ctex(c);})();
  const stepM = MS({map: stepTex, metalness: .6, roughness: .35, side: T.DoubleSide});
  const inT = new T.TextureLoader().load('../assets/mall/shop_interiors.jpg?v=974'); inT.colorSpace = T.SRGBColorSpace; inT.anisotropy = 8;   // 店内图（世茂、万象城共用，4×4 格）
  const inM = new T.MeshBasicMaterial({map: inT, color: '#f4f6f8', side: T.DoubleSide}); inM.userData.toy = true;   // 双面：两排铺位的面朝向不同
  // 招牌：一行一种。一般铺位：深灰门楣 + 发光白字（只写品类）；能走进去的店：品牌色底 + 品牌字
  const GEN = [['女装', 7], ['男装', 7], ['运动鞋', 15], ['童装', 7], ['眼镜', 3], ['美妆', 13], ['手机数码', 12], ['奶茶', 11], ['面包', 2], ['咖啡', 6], ['火锅', 14], ['书店', 10], ['家居', 9], ['玩具', 0], ['银饰', 8], ['箱包', 9], ['内衣', 13], ['小吃', 1]];
  const NROW = GEN.length + SM_SHOPS.length, RH = 128;
  const signM = (() => {const [c, g] = cv(1024, RH * NROW), ACC = ['#e94b3c', '#2f7fd1', '#2fa36b', '#f2b134', '#8e5cc4', '#ff7a3d'];
    const center = (t, y, px, col, wMax = 640) => {g.font = `bold ${px}px ${FONT}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; const sx = Math.min(1, wMax / g.measureText(t).width); g.save(); g.translate(512, y); g.scale(sx, 1); g.fillText(t, 0, 0); g.restore();};
    GEN.forEach(([t], k) => {const y = k * RH; g.fillStyle = '#34383d'; g.fillRect(0, y, 1024, RH); g.fillStyle = ACC[k % ACC.length]; g.fillRect(0, y + RH - 10, 1024, 6); center(t, y + RH / 2 - 4, 74, '#ffffff', 520);});
    SM_SHOPS.forEach((s, k) => {const y = (GEN.length + k) * RH; g.fillStyle = s.col[0]; g.fillRect(0, y, 1024, RH); center(s.name, y + RH / 2 - 14, 78, s.col[1], 600); g.font = `22px ${FONT}`; g.fillStyle = s.col[1]; g.fillText(s.en, 512, y + RH - 22);});
    const t = ctex(c, false); t.generateMipmaps = true; t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .6, roughness: .45, side: T.DoubleSide}, .25);})();
  // 广告 / 导视：4×3 格（每格 256×384，横的占两格）
  const posterM = (() => {const W = 256, H = 384, [c, g] = cv(W * 4, H * 3);
    const cell = (i, f, wN = 1) => {g.save(); g.translate((i % 4) * W, Math.floor(i / 4) * H); g.beginPath(); g.rect(0, 0, W * wN, H); g.clip(); f(); g.restore();};
    const txt = (t, x, y, px, col, al = 'center') => {g.fillStyle = col; g.font = `bold ${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y);};
    // 0+1：扶梯底下的像素广告（黄底、像素小人举牌「SM B1 焕新升级啦！」、甜甜圈「甜份到位 快乐翻倍」），横的 512×384
    cell(0, () => {g.fillStyle = '#ffd43b'; g.fillRect(0, 0, 512, H); g.fillStyle = '#ffe680'; for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 * 16; x < 512; x += 32) g.fillRect(x, y, 16, 16);
      const px = (x, y, s, col) => {g.fillStyle = col; g.fillRect(x, y, s, s);}, S = 10, ox = 40, oy = 120;
      const man = ['..KKK..', '.KYYYK.', '.KYKYK.', '.KYYYK.', '..KKK..', '.KBBBK.', 'KBBBBBK', '.KBBBK.', '.K...K.', 'KK...KK'];   // 像素小人
      man.forEach((r, j) => [...r].forEach((ch, i) => ch !== '.' && px(ox + i * S, oy + j * S, S, {K: '#1d1d1f', Y: '#ffe3b0', B: '#2f6fd1'}[ch])));
      g.fillStyle = '#ffffff'; g.fillRect(110, 40, 370, 120); g.strokeStyle = '#1d1d1f'; g.lineWidth = 6; g.strokeRect(110, 40, 370, 120); txt('SM B1', 295, 78, 40, '#e8452c'); txt('焕新升级啦！', 295, 128, 38, '#1d1d1f');
      g.fillStyle = '#f29ac0'; g.beginPath(); g.arc(150, 290, 46, 0, 7); g.fill(); g.fillStyle = '#ffd43b'; g.beginPath(); g.arc(150, 290, 16, 0, 7); g.fill();   // 甜甜圈
      for (let k = 0; k < 10; k++) px(118 + rnd() * 60, 258 + rnd() * 60, 6, pick(['#ffffff', '#5ad16b', '#4da6ff']));
      txt('甜份到位', 350, 272, 44, '#1d1d1f'); txt('快乐翻倍', 350, 326, 44, '#e8452c');}, 2);
    // 2+3：扶梯顶上的横屏：美食广告 + 大字「L2」
    cell(2, () => {const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#ff7a3d'); gr.addColorStop(1, '#e8452c'); g.fillStyle = gr; g.fillRect(0, 0, 512, H);
      g.fillStyle = '#fff4d6'; g.beginPath(); g.arc(120, 200, 80, 0, 7); g.fill(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(120, 200, 60, 0, Math.PI); g.fill(); txt('美食新品', 260, 150, 40, '#ffffff', 'left'); txt('第二份半价', 260, 210, 30, '#fff4d6', 'left');
      g.fillStyle = '#1d1d1f'; g.fillRect(400, 60, 112, 264); txt('L2', 456, 192, 72, '#ffffff');}, 2);
    // 4：沪溪河 桃酥（岛柜招牌）；5：方向牌（绿）；6：楼层牌底色；7：出口；8～11：海报
    cell(4, () => {g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, W, H); txt('沪溪河', W / 2, 150, 54, '#ffffff'); txt('桃酥', W / 2, 240, 70, '#fff2c8');});
    cell(5, () => {g.fillStyle = '#1f8a4c'; g.fillRect(0, 0, W, H); txt('地铁乌石浦站', W / 2, 90, 30, '#ffffff'); txt('SM旺街', W / 2, 170, 34, '#ffffff'); txt('沃尔玛', W / 2, 250, 34, '#ffffff'); txt('▼ B1', W / 2, 330, 40, '#ffd43b');});
    cell(7, () => {g.fillStyle = '#1f8a4c'; g.fillRect(0, 0, W, H); txt('出口', W / 2, 140, 64, '#ffffff'); txt('EXIT', W / 2, 220, 40, '#ffffff'); txt('→', W / 2, 300, 60, '#ffd43b');});
    const ad = (i, c0, c1, t, sub) => cell(i, () => {const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, W, H); txt(t, W / 2, H / 2 - 20, 44, '#ffffff'); txt(sub, W / 2, H / 2 + 40, 22, 'rgba(255,255,255,.85)');});
    ad(8, '#2f6fd1', '#1d3f7a', '冬季新品', '全场 8 折起'); ad(9, '#e8452c', '#a3271b', '会员日', '积分翻倍'); ad(10, '#2fa36b', '#1f6b47', '亲子周末', 'L3 儿童区'); ad(11, '#8e5cc4', '#5a3a8a', '新店开业', '欢迎光临');
    const t = ctex(c, false); t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55, roughness: .5, side: T.DoubleSide}, .2);})();
  const PCELL = (i, wN = 1) => {const u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / 3; return [[u0, v1 - 1 / 3], [u0 + .25 * wN, v1 - 1 / 3], [u0 + .25 * wN, v1], [u0, v1]];};
  const hexM = (() => {const [c, g] = cv(512, 128 * 4); NAMES.forEach((n, k) => {const y = k * 128; g.fillStyle = '#ffffff'; g.fillRect(0, y, 512, 128); g.fillStyle = '#1f5fb8'; g.beginPath(); g.moveTo(40, y + 64); g.lineTo(90, y + 10); g.lineTo(422, y + 10); g.lineTo(472, y + 64); g.lineTo(422, y + 118); g.lineTo(90, y + 118); g.closePath(); g.fill();
      g.fillStyle = '#ffffff'; g.font = `bold 72px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 256, y + 68); g.font = `20px ${FONT}`; g.fillText('◀ 扶梯', 140, y + 66); g.fillText('洗手间 ▶', 372, y + 66);});
    const t = ctex(c, false); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .5, side: T.DoubleSide});})();

  // ---- 几何收集：按材质分桶，最后各合并成一块（照 mixc_in.js）----
  const BK = new Map();
  const paint = (g, c) => {const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;} g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;};
  const put = (m, g) => {if (g.index) g = g.toNonIndexed(); if (m === vcM && !g.attributes.color) paint(g, '#ffffff'); if (m !== vcM && g.attributes.color) g.deleteAttribute('color'); (BK.get(m) || BK.set(m, []).get(m)).push(g); return g;};
  const box = (m, x, yb, z, w, h, d, ry = 0, c, rx = 0) => {const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(0, h / 2, 0); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, yb, z); if (c) paint(g, c); return put(m, g);};
  const UV1 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const quad = (m, p, uv = UV1, c) => {const pos = [], u = []; for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); u.push(...uv[i]);} const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); if (c) paint(g, c); return put(m, g);};
  const flatQ = (m, x0, x1, z0, z1, y, s = 3.2) => quad(m, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[x0 / s, z0 / s], [x1 / s, z0 / s], [x1 / s, z1 / s], [x0 / s, z1 / s]]);
  const wallX = (m, x, z0, z1, y0, y1) => quad(m, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [[z0 / 6, y0 / 6], [z1 / 6, y0 / 6], [z1 / 6, y1 / 6], [z0 / 6, y1 / 6]]);
  const wallZ = (m, z, x0, x1, y0, y1) => quad(m, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [[x0 / 6, y0 / 6], [x1 / 6, y0 / 6], [x1 / 6, y1 / 6], [x0 / 6, y1 / 6]]);
  const cyl = (m, x, yb, z, r0, r1, h, seg, c) => {const g = new T.CylinderGeometry(r0, r1, h, seg).toNonIndexed(); g.translate(x, yb + h / 2, z); if (c) paint(g, c); return put(m, g);};
  const ico = (m, x, y, z, r, c, det = 0) => {const g = new T.IcosahedronGeometry(r, det); g.translate(x, y, z); if (c) paint(g, c); return put(m, g);};

  // ---- 直达电梯（v2/lift.js）：先建，地面要给井道挖洞 ----
  const lift = makeLifts(ctx, {base: BASE, toW, toL, Y0, levels: LV.map((y, k) => ({y, yc: ceilY(k), name: NAMES[k], sub: LV_SUB[k]})), halls: LIFT_HALLS, start: 1, title: 'SM城市广场 · 直达电梯', note: 'B1 ～ L3 每层停'});

  // ---- 地面、吊顶（每层：商业街 + 横街；楼上挖扶梯洞）----
  // 矩形 [x0, x1, z0, z1] 减掉扶梯洞。洞 = 扶梯整段平面（每部扶梯穿过的楼板、吊顶、假梁都挖开，用户反馈「扶梯插进地板、顶到吊顶」）
  const cutRects = (R, H) => {const out = []; for (const r of R) {const hs = H.filter(e => e.x0 < r[1] && e.x1 > r[0] && e.z0 < r[3] && e.z1 > r[2]);
      if (!hs.length) {out.push(r); continue;} let xs = [r[0]]; for (const e of hs) xs.push(e.x0, e.x1); xs.push(r[1]); xs = xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++) {const a = xs[i], b = xs[i + 1], e = hs.find(q => q.x0 <= a + .01 && q.x1 >= b - .01); if (b - a < .001) continue; if (!e) out.push([a, b, r[2], r[3]]); else {if (e.z0 > r[2]) out.push([a, b, r[2], e.z0]); if (e.z1 < r[3]) out.push([a, b, e.z1, r[3]]);}}}
    return out;};
  const holeUp = k => E.filter(e => e.k === k).concat(renew && (k===1 || k===2) ? [court] : []), holeDn = k => holeUp(k-1);   // 第 k 层吊顶要挖的（往上去的扶梯）、第 k 层地面要挖的（从下面上来的扶梯）
  const rectsAt = k => cutRects([[ST.x0, ST.x1, ST.z0 - 1, ST.z1 + 1], [CC.x0 - 1, CC.x1 + 1, ST.z1, ccZ1(k)], ...(k === BR.k ? [[BR.x0, BR.x1, ST.z1, BR.z1]] : [])], holeDn(k).concat(lift.holes));   // 每边多铺 1 米，盖住橱窗和店内图之间那 0.45 米（不然 L1 看得见下面的地形）
  for (let k = 0; k < 4; k++) {const y = LV[k], yc = ceilY(k);
    for (const [x0, x1, z0, z1] of rectsAt(k)) flatQ(floorM, x0, x1, z0, z1, y);
    box(bandM, 0, y + .004, (ST.z0 + ST.z1) / 2 + 1.8, ST.x1 - ST.x0, .002, 1.4);                                  // 商业街中线浅色砖带（让开扶梯那一侧）
    if (!renew || k < 2) box(bandM, 0, y + .004, (ST.z1 + ccZ1(k)) / 2, 1.4, .002, ccZ1(k) - ST.z1);
    for (const [x0, x1, z0, z1] of cutRects([[ST.x0, ST.x1, ST.z0, ST.z1], [CC.x0, CC.x1, ST.z1, Math.min(ccZ1(k), VZ0)]], holeUp(k))) quad(ceilM, [[x0, yc, z0], [x1, yc, z0], [x1, yc, z1], [x0, yc, z1]], [[x0 / 2.4, z0 / 2.4], [x1 / 2.4, z0 / 2.4], [x1 / 2.4, z1 / 2.4], [x0 / 2.4, z1 / 2.4]]);
    if(mallDetail){
      // 深灰石材分隔线紧邻原中线，两端在扶梯和门厅之前收口。
      for(const sign of [-1,1]){
        box(vcM,0,y+.008,-8.2+sign*.765,175,.004,.075,0,'#536573');
        const end=Math.min(ccZ1(k),VZ0);
        if (!renew || k < 2) box(vcM,sign*.769,y+.009,(end-6)/2,.083,.004,end+6,0,'#536573');
        box(steelM,sign*6.14,yc-.16,(end-6)/2,.38,.16,end+6);
        box(coveM,sign*6.14,yc-.175,(end-6)/2,.095,.02,end+6);
        for(let j=-5;j<end-1;j+=4){
          box(frameM,sign*5.68,yc-.036,j,.2,.032,2.05);
          for(let n=-1;n<=1;n++)box(steelM,sign*5.68+n*.048,yc-.045,j,.016,.014,2.05);
        }
      }
    }
    // 下沉灯槽假梁：商业街两侧各一条，边上灯带
    for (const z of [ST.z0 + 1.1, ST.z1 - 1.1]) for (const [x0, x1] of cutRects([[ST.x0, ST.x1, z - .5, z + .5]], holeUp(k)).filter(r => r[2] < z && r[3] > z).map(r => [r[0], r[1]])) {   // 假梁在扶梯上方断开
      const L = x1 - x0, cx = (x0 + x1) / 2; box(whiteM, cx, yc - .38, z, L, .38, .9); box(coveM, cx, yc - .4, z - .47, L, .03, .05); box(coveM, cx, yc - .4, z + .47, L, .03, .05);
      for (const xe of [x0, x1]) if (Math.abs(xe) < ST.x1 - .1) wallX(whiteM, xe, z - .45, z + .45, yc - .38, yc);}   // 梁的断头封口
    // 扶梯洞的井壁：上一层吊顶到这一层地面那段楼板厚度（从洞里看不到缝）
    if (k > 0) for (const e of holeDn(k)) {const ya = ceilY(k - 1); for (const z of [e.z0, e.z1]) wallZ(whiteM, z, e.x0, e.x1, ya, y); for (const x of [e.x0, e.x1]) wallX(whiteM, x, e.z0, e.z1, ya, y);}
    // 街两头尽端墙（白）+ 出口牌
    for (const s of [-1, 1]) {wallX(whiteM, s * ST.x1, ST.z0, ST.z1, y, yc); const uv = PCELL(7), x = s * (ST.x1 - .05); quad(posterM, [[x, y + 1.2, (ST.z0 + ST.z1) / 2 - s * 1], [x, y + 1.2, (ST.z0 + ST.z1) / 2 + s * 1], [x, y + 4, (ST.z0 + ST.z1) / 2 + s * 1], [x, y + 4, (ST.z0 + ST.z1) / 2 - s * 1]], uv);}
    if (k !== 1) {wallZ(whiteM, ccZ1(k), CC.x0, CC.x1, y, yc); const uv = PCELL(8 + k); quad(posterM, [[1.2, y + .9, ccZ1(k) - .05], [-1.2, y + .9, ccZ1(k) - .05], [-1.2, y + 4.4, ccZ1(k) - .05], [1.2, y + 4.4, ccZ1(k) - .05]], uv);}
  }
  // L1 横街靠门厅那段：外观模型的门厅吊顶 6.85，这段（z 27.5～36.4）补两侧白墙到 6.85，吊顶由外观模型给
  for (const x of [CC.x0, CC.x1]) {wallX(whiteM, x, x<0?35:VZ0, OZ1, LV[1], 6.85);
    if(x<0)wallX(whiteM,x,VZ0,35,4.37,6.85);}
  quad(whiteM, [[CC.x0, ceilY(1), VZ0], [CC.x1, ceilY(1), VZ0], [CC.x1, 6.85, VZ0], [CC.x0, 6.85, VZ0]]);   // 吊顶高低差的立面

  // 天桥通道（L2）：两侧白墙、吊顶 9 米（和天桥一样高）+ 两条灯带、口上的吊牌；让出来那间铺位剩下的两小段店面封白墙
  {const y = LV[BR.k], yc = 9.0, z0 = ST.z1, z1 = BR.z1, cx = (BR.x0 + BR.x1) / 2;
    for (const x of [BR.x0, BR.x1]) wallX(whiteM, x, z0, 39.2, y, yc);
    quad(ceilM, [[BR.x0, yc, z0], [BR.x1, yc, z0], [BR.x1, yc, z1], [BR.x0, yc, z1]], [[0, 0], [1.7, 0], [1.7, 19], [0, 19]]);
    wallZ(whiteM, z0, BR.x0, BR.x1, yc, ceilY(BR.k)); for (const [a, b] of [[BR.x0 - 2, BR.x0], [BR.x1, BR.x1 + 2]]) wallZ(whiteM, z0, a, b, y, ceilY(BR.k));
    for (const x of [BR.x0 + .5, BR.x1 - .5]) box(coveM, x, yc - .03, (z0 + z1) / 2, .08, .02, z1 - z0 - 1);
    box(bandM, cx, y + .004, (z0 + 39.2) / 2, 1.2, .002, 39.2 - z0);
    const [c, g] = cv(512, 128); g.fillStyle = '#1f5fb8'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold 46px ${FONT}`; g.fillText('天桥 → SM新生活广场', 256, 52); g.font = `24px ${FONT}`; g.fillText('二期 · 万达影城 · 美食', 256, 100);
    const bm = MS({map: ctex(c, false), emissive: '#ffffff', emissiveMap: ctex(c, false), emissiveIntensity: .55});
    for (const s of [1, -1]) quad(bm, [[cx - 1.8 * s, yc - .8, z0 + .3 + s * .02], [cx + 1.8 * s, yc - .8, z0 + .3 + s * .02], [cx + 1.8 * s, yc - .1, z0 + .3 + s * .02], [cx - 1.8 * s, yc - .1, z0 + .3 + s * .02]]);}

  // ---- 店面：商业街两边 + 横街两边，每层一圈 8 米一间 ----
  // 段：[起点, 终点, 店在哪一侧（法线朝走廊）]。法线 n 指向走廊，往店里 = −n
  const SEGS = k => [{a: [ST.x0, ST.z0], b: [ST.x1, ST.z0], n: [0, 1]}, {a: [ST.x0, ST.z1], b: [CC.x0, ST.z1], n: [0, -1]}, {a: [CC.x1, ST.z1], b: [ST.x1, ST.z1], n: [0, -1]},
    {a: [CC.x0, ST.z1], b: [CC.x0, Math.min(ccZ1(k), VZ0)], n: [1, 0]}, {a: [CC.x1, ST.z1], b: [CC.x1, Math.min(ccZ1(k), VZ0)], n: [-1, 0]}];
  const units = [];
  for (let k = 0; k < 4; k++) for (const S of SEGS(k)) {const L = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), nu = Math.max(1, Math.round(L / UW)), ul = L / nu, tx = (S.b[0] - S.a[0]) / L, tz = (S.b[1] - S.a[1]) / L;
    for (let u = 0; u < nu; u++) {const s0 = u * ul, m = [S.a[0] + tx * (s0 + ul / 2), S.a[1] + tz * (s0 + ul / 2)];
      units.push({k, y0: LV[k], y1: ceilY(k), yg: ceilY(k) - 1.15, S, u, s0, ul, tx, tz, nx: S.n[0], nz: S.n[1], m, sign: -1, cellI: 0, br: k === BR.k && S.n[1] === -1 && Math.abs(m[0] - (BR.x0 + BR.x1) / 2) < 1, lift: LIFT_HALLS.some(h => h.nz === S.n[1] && h.nx === S.n[0] && Math.abs(h.x - m[0]) < 1 && Math.abs(h.z - m[1]) < 1)});}}
  for (const S of SM_SHOPS) {let best = null, bd = 1e9;
    for (const q of units) {if (q.k !== S.k || q.walk || q.lift || q.br) continue; const grp = [q]; let ok = true;
      for (let i = 1; i < S.n; i++) {const q2 = units.find(o => o.S === q.S && o.k === q.k && o.u === q.u + i); if (!q2 || q2.walk || q2.lift || q2.br) {ok = false; break;} grp.push(q2);} if (!ok) continue;
      if (E.some(e => grp.some(o => Math.abs(o.m[0] - (e.x0 + e.x1) / 2) < 8 && o.nz > 0))) continue;   // 扶梯正对面不放能进的店（门口挤）
      const c = [q.S.a[0] + q.tx * (q.s0 + q.ul * S.n / 2), q.S.a[1] + q.tz * (q.s0 + q.ul * S.n / 2)], d = Math.hypot(c[0] - S.x, c[1] - S.z); if (d < bd) {bd = d; best = grp;}}
    if (!best) {console.warn('SM：没挑到铺位', S.id); continue;}
    const q = best[0], L = q.ul * S.n, c = [q.S.a[0] + q.tx * (q.s0 + L / 2), q.S.a[1] + q.tz * (q.s0 + L / 2)];
    const w = {id: S.id, spec: S, k: S.k, mx: c[0], mz: c[1], tx: q.tx, tz: q.tz, nx: q.nx, nz: q.nz, hw: L / 2, D: 10.4, dh: S.n >= 2 ? 3 : 1.5, y0: q.y0, y1: q.y1, yg: q.yg, blk: []};
    best.forEach((o, i) => {o.walk = w; o.walkI = i;}); WALK.push(w);}
  const gallery = renew && mallDetail ? promenade(T, 'sm1', {put, vcM, trim: steelM, coveM}, LV, E, WALK) : null;
  let gi = 0; for (const q of units) if (!q.walk && !q.lift && !q.br) {const r = (gi * 7 + q.k * 5 + Math.floor(gi / GEN.length)) % GEN.length; gi++; q.sign = r; q.cellI = GEN[r][1];}
  if (gallery) for (const q of units) if (!q.br && !q.walk && !q.lift)
    gallery.windowBay(...q.m,q.nx,q.nz,q.y0,q.yg-q.y0,q.ul,q.cellI,q.u+q.k);
  const TU = .25, TV = .25, IN = .002;
  for (const q of units) {const {S, s0, ul, nx, nz, tx, tz, y0, y1, yg} = q;
    const P = s => [S.a[0] + tx * s, S.a[1] + tz * s], off = (p, d) => [p[0] - nx * d, p[1] - nz * d];   // d > 0：往店里
    const a = P(s0), b = P(s0 + ul);
    if (!q.walkI) box(whiteM, a[0] + nx * .1, y0, a[1] + nz * .1, .45, y1 - y0, .3, Math.atan2(-tz, tx));               // 壁柱
    if (q.walk || q.lift || q.br) continue;   // 电梯厅的墙、门由 lift.js 画；天桥通道口下面另画
    const flip = (tx * nz - tz * nx) < 0, fa = flip ? 1 : 0, fb = flip ? 0 : 1;   // 站走廊看过去字要正（同 mixc_in.js）
    const col = q.cellI % 4, rowI = Math.floor(q.cellI / 4), u0 = col * TU, v0 = 1 - (rowI + 1) * TV, vt = Math.min(1, (yg - y0) / 4.5) * TV, sv0 = 1 - (q.sign + 1) / NROW, sv1 = 1 - q.sign / NROW;
    const A = off(a, .45), B = off(b, .45), A2 = off(a, .02), B2 = off(b, .02), A3 = off(a, -.08), B3 = off(b, -.08), A4 = off(a, -.1), B4 = off(b, -.1);
    quad(inM, [[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], yg, B[1]], [A[0], yg, A[1]]], [[u0 + IN + fa * (TU - 2 * IN), v0 + IN], [u0 + IN + fb * (TU - 2 * IN), v0 + IN], [u0 + IN + fb * (TU - 2 * IN), v0 + vt - IN], [u0 + IN + fa * (TU - 2 * IN), v0 + vt - IN]]);
      if(mallDetail)reveal(quad,A3,B3,y0,yg,frameM,coveM);
    quad(shopGlassM, [[A2[0], y0, A2[1]], [B2[0], y0, B2[1]], [B2[0], yg, B2[1]], [A2[0], yg, A2[1]]]);
    quad(frameM, [[A3[0], yg, A3[1]], [B3[0], yg, B3[1]], [B3[0], y1, B3[1]], [A3[0], y1, A3[1]]]);                       // 深灰门楣
    const sw = Math.min(5.4, ul - 1.4), sm0 = s0 + (ul - sw) / 2, SA = off(P(sm0), -.11), SB = off(P(sm0 + sw), -.11), sy0 = yg + .2, sy1 = y1 - .2;      // 门楣上的发光字（招牌）
    quad(signM, [[SA[0], sy0, SA[1]], [SB[0], sy0, SB[1]], [SB[0], sy1, SB[1]], [SA[0], sy1, SA[1]]], [[fa, sv0 + .0005], [fb, sv0 + .0005], [fb, sv1 - .0005], [fa, sv1 - .0005]].map(([x, y]) => [.2 + x * .6, y]));
    quad(frameM, [[A4[0], y0, A4[1]], [B4[0], y0, B4[1]], [B4[0], y0 + .1, B4[1]], [A4[0], y0 + .1, A4[1]]]);                // 踢脚
    for (let j = 1; j < 3; j++) {const p = P(s0 + ul * j / 3), c0 = [p[0] + nx * .03 - tx * .035, p[1] + nz * .03 - tz * .035], c1 = [p[0] + nx * .03 + tx * .035, p[1] + nz * .03 + tz * .035];   // 橱窗竖框（深灰）
      quad(frameM, [[c0[0], y0, c0[1]], [c1[0], y0, c1[1]], [c1[0], yg, c1[1]], [c0[0], yg, c0[1]]]);}}

  // ---- 能走进去的店 ----
  for (const w of WALK) {const S = w.spec, y0 = LV[w.k], Hc = w.y1 - w.y0, Hg = w.yg - w.y0, hw = w.hw, D = w.D, ry = Math.atan2(-w.tz, w.tx);
    const P = (u, v) => [w.mx + w.tx * u - w.nx * v, w.mz + w.tz * u - w.nz * v];
    const q = (m, pts, uv, c) => quad(m, pts.map(([u, v, y]) => {const [x, z] = P(u, v); return [x, y0 + y, z];}), uv, c);
    const b = (m, u, v, wu, h, dv, yb, c) => {const [x, z] = P(u, v); return box(m, x, y0 + yb, z, wu, h, dv, ry, c);};
    const cy = (m, u, v, r0, r1, h, yb, seg, c) => {const [x, z] = P(u, v); cyl(m, x, y0 + yb, z, r0, r1, h, seg, c);};
    const ic = (m, u, v, r, y, c, det = 0) => {const [x, z] = P(u, v); ico(m, x, y0 + y, z, r, c, det);};
    const blk = (u, v, wu, dv) => w.blk.push([u - wu / 2 - .25, u + wu / 2 + .25, v - dv / 2 - .25, v + dv / 2 + .25]);
    const pal = {market: ['#eef2f6', '#f8f9fa', '#0071ce'], food: ['#f3e6d2', '#fbf4ea', '#d9482b'], jewel: ['#f6f1ea', '#fbf8f3', '#b01e2a'], sport: ['#e9eaec', '#f6f6f6', '#1d1d1f'], burger: ['#f6efe2', '#fff8ec', '#d52b1e'], cloth: ['#f3f1ee', '#fbfaf8', '#e50010']}[S.kind] || (SHOPKIT.pal && SHOPKIT.pal[S.kind]) || ['#f2efe8', '#faf8f4', S.col[0]];
    const row = GEN.length + SM_SHOPS.indexOf(S), sv0 = 1 - (row + 1) / NROW, sv1 = 1 - row / NROW, fl = (w.tx * w.nz - w.tz * w.nx) < 0;
    q(signM, [[-hw + .3, -.09, Hg + .1], [hw - .3, -.09, Hg + .1], [hw - .3, -.09, Hc - .1], [-hw + .3, -.09, Hc - .1]], fl ? [[1, sv0], [0, sv0], [0, sv1], [1, sv1]] : [[0, sv0], [1, sv0], [1, sv1], [0, sv1]]);
    q(frameM, [[-hw, -.06, Hg], [hw, -.06, Hg], [hw, -.06, Hc], [-hw, -.06, Hc]]);
    for (const s of [-1, 1]) {q(shopGlassM, [[s * w.dh, .02, 0], [s * (hw - .2), .02, 0], [s * (hw - .2), .02, Hg], [s * w.dh, .02, Hg]]); b(frameM, s * w.dh, 0, .1, Hg, .12, 0); b(frameM, s * (w.dh + (hw - w.dh) / 2), 0, .06, Hg, .08, 0);}
    b(frameM, 0, 0, 2 * w.dh, .1, .12, Hg - .1);
    // 壳子：地面、两侧墙、后墙（主题色）、吊顶 + 两条灯带
    q(vcM, [[-hw + .05, 0, .01], [hw - .05, 0, .01], [hw - .05, D, .01], [-hw + .05, D, .01]], UV1, pal[0]);
    for (const s of [-1, 1]) q(vcM, [[s * (hw - .05), .02, 0], [s * (hw - .05), D, 0], [s * (hw - .05), D, Hc], [s * (hw - .05), .02, Hc]], UV1, pal[1]);
    q(vcM, [[-hw, D, 0], [hw, D, 0], [hw, D, Hc], [-hw, D, Hc]], UV1, pal[2]);
    q(ceilM, [[-hw, 0, Hc - .03], [hw, 0, Hc - .03], [hw, D, Hc - .03], [-hw, D, Hc - .03]], [[0, 0], [hw / 1.2, 0], [hw / 1.2, D / 2.4], [0, D / 2.4]]);
    for (const v of [2.6, D - 2.6]) q(coveM, [[-hw + 1, v - .08, Hc - .06], [hw - 1, v - .08, Hc - .06], [hw - 1, v + .08, Hc - .06], [-hw + 1, v + .08, Hc - .06]]);
    const PROD = ['#e94b3c', '#f2b134', '#4caf50', '#3d7cc9', '#f4f1ea', '#8e5cc4', '#ff8a3d', '#2f8f83', '#d94f87', '#f7d046'];
    retailAccents({T,S,ctx,BASE,y0,hw,D,Hc,w,P,blk,host:inner});
    if (wearStore({T,S,ctx,BASE,y0,hw,D,Hc,w,P,blk,host:inner})) continue;
    if (S.kind === 'market') {   // 沃尔玛：五排货架、后面冷柜、门口收银台、购物车
      for (const u of [-8, -4.5, -1, 2.5, 6]) {b(vcM, u, 6, .9, 1.8, 5.4, 0, '#f1f1ee'); for (let l = 0; l < 4; l++) for (const s of [-1, 1]) b(vcM, u + s * .47, 6, .06, .26, 5.2, .2 + l * .42, pick(PROD)); blk(u, 6, .9, 5.4);}
      b(vcM, 0, D - .5, 2 * hw - 1.5, 2.1, .9, 0, '#dfeff5'); q(coveM, [[-hw + 1, D - .96, 1.9], [hw - 1, D - .96, 1.9], [hw - 1, D - .96, 1.98], [-hw + 1, D - .96, 1.98]]); blk(0, D - .5, 2 * hw - 1.5, .9);
      for (let i = 0; i < 12; i++) b(vcM, -hw + 1.6 + i * (2 * hw - 3.2) / 11, D - .97, .9, 1.3, .02, .5, pick(PROD));
      for (const u of [-6, -2, 2]) {b(vcM, u, 1.8, 1.8, .95, .7, 0, '#e8e8e6'); b(frameM, u - .5, 1.8, .4, .35, .3, .95); blk(u, 1.8, 1.8, .7);}
      for (let i = 0; i < 4; i++) {b(steelM, 7.4, 1.4 + i * .5, .6, .95, .9, 0);} blk(7.4, 2.15, .7, 2.2);
    } else if (S.kind === 'food') {   // SM 旺街：后面一排档口（各色招牌）、中间方桌长凳
      for (let i = 0; i < 5; i++) {const u = -hw + 2.4 + i * (2 * hw - 4.8) / 4; b(vcM, u, D - 1.4, 4, 1.05, .9, 0, pick(['#d9482b', '#f2b134', '#2f8f83', '#3d7cc9', '#8e5cc4'])); b(steelM, u, D - 1.4, 4.1, .05, 1, 1.05); b(vcM, u, D - .08, 4, .9, .06, 2.3, '#fff4d6');} blk(0, D - 1.4, 2 * hw - 1, .9);
      for (const u of [-6.5, -2.2, 2.2, 6.5]) for (const v of [2.6, 5.6]) {b(vcM, u, v, 1.6, .75, .9, 0, '#c9a27a'); for (const s of [-1, 1]) b(vcM, u, v + s * .75, 1.6, .45, .3, 0, '#8b5a3a'); blk(u, v, 1.6, 1.9);}
    } else if (S.kind === 'jewel') {   // 周大福：U 形玻璃柜台、红色背墙、金色灯
      for (const [u, v, wu, dv] of [[0, D - 2.2, 4.4, .7], [-2.6, 5, .7, 3.4], [2.6, 5, .7, 3.4]]) {b(vcM, u, v, wu, .9, dv, 0, '#f4efe6'); b(glassM, u, v, wu, .28, dv, .9); b(vcM, u, v, wu - .1, .04, dv - .1, .9, '#d9b25a'); blk(u, v, wu, dv);}
      for (let i = 0; i < 10; i++) ic(vcM, -2 + i * .45, D - 2.2, .05, 1.0, '#f1cf6e', 1);
      b(vcM, 0, D - .06, 2 * hw - .4, 2.2, .06, .6, '#b01e2a');
    } else if (S.kind === 'sport') {   // Nike：后墙一整面鞋墙、中间两张展台、两个模特
      for (let r = 0; r < 5; r++) for (let i = 0; i < 12; i++) {b(vcM, -hw + 1.2 + i * (2 * hw - 2.4) / 11, D - .25, .5, .04, .35, .6 + r * .5, '#f6f6f6'); b(vcM, -hw + 1.2 + i * (2 * hw - 2.4) / 11, D - .3, .32, .14, .2, .64 + r * .5, pick(['#1d1d1f', '#f4f4f2', '#e94b3c', '#3d7cc9', '#f2b134']));}
      for (const u of [-2.6, 2.6]) {b(vcM, u, 4.4, 2, .8, 1.2, 0, '#2b2d31'); for (let i = 0; i < 5; i++) b(vcM, u - .8 + i * .4, 4.4, .3, .12, .2, .8, pick(['#f4f4f2', '#e94b3c', '#1d1d1f'])); blk(u, 4.4, 2, 1.2);}
      for (const u of [-5.5, 5.5]) {cy(vcM, u, 1.4, .2, .25, .05, 0, 10, '#2b2d31'); cy(vcM, u, 1.4, .17, .3, .9, .8, 10, pick(['#1d1d1f', '#e94b3c'])); ic(vcM, u, 1.4, .13, 1.95, '#f1ece4', 1); blk(u, 1.4, .6, .6);}
    } else if (S.kind === 'burger') {   // 麦当劳：点餐柜台 + 菜单屏、红黄座椅
      b(vcM, 0, D - 2, 2 * hw - 3, 1.05, .8, 0, '#d52b1e'); b(steelM, 0, D - 2, 2 * hw - 2.9, .05, .9, 1.05); blk(0, D - 2, 2 * hw - 3, .8);
      for (let i = 0; i < 4; i++) q(vcM, [[-4.5 + i * 2.4, D - .05, 2.3], [-2.7 + i * 2.4, D - .05, 2.3], [-2.7 + i * 2.4, D - .05, 3.4], [-4.5 + i * 2.4, D - .05, 3.4]], UV1, i % 2 ? '#ffc72c' : '#ffe9a8');
      for (const [u, v] of [[-5, 2.4], [-1.7, 2.4], [1.7, 2.4], [5, 2.4], [-5, 5.2], [5, 5.2]]) {b(vcM, u, v, .9, .75, .9, 0, '#f4efe6'); for (const s of [-1, 1]) b(vcM, u + s * .75, v, .45, .45, .45, 0, s > 0 ? '#ffc72c' : '#d52b1e'); blk(u, v, 1.9, .9);}
    } else if (S.kind === 'cloth') {   // H&M：两侧挂衣架、中岛叠衣台、模特、试衣镜
      for (const s of [-1, 1]) {const u = s * (hw - .7); b(steelM, u, 5.2, .05, .05, 7.2, 1.55); for (let i = 0; i < 16; i++) b(vcM, u, 1.9 + i * .43, .5, .95 - rnd() * .2, .06, .6, pick(['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#2a2b2f', '#7a8b6a', '#e50010'])); blk(u, 5.2, .8, 7.4);}
      for (const u of [-2.2, 2.2]) {b(vcM, u, 4.6, 1.6, .85, 1, 0, '#f4f1ea'); for (let i = 0; i < 4; i++) b(vcM, u - .55 + i * .37, 4.6, .3, .12 + rnd() * .1, .5, .85, pick(['#f4efe6', '#3d4a5a', '#c98d5e', '#e50010'])); blk(u, 4.6, 1.6, 1);}
      q(steelM, [[-1.5, D - .05, .15], [1.5, D - .05, .15], [1.5, D - .05, 2.6], [-1.5, D - .05, 2.6]]);
    } else if (SHOPKIT[S.kind]) SHOPKIT[S.kind]({T, b, q, cy, ic, blk, P, w, hw, D, Hc, Hg, y0, ry, rnd, pick, pal, M: {vcM, steelM, glassM, frameM, whiteM, coveM, shopGlassM}, host: inner, S, BASE, ctx});   // 地编 12-12 第 ③ 批
  }

  // ---- 剪刀扶梯：玻璃扶手栏板 + 不锈钢侧板、黑梯级（会走）；底下斜白板（L1→L2 那部印黄色像素广告）；楼上扶梯洞玻璃栏杆 ----
  const ESTEPS = [];
  const tilt = (ang, m, cx, cy, z, len, h, d) => {const g = new T.BoxGeometry(len, h, d).toNonIndexed(); g.rotateZ(ang); g.translate(cx, cy, z); return put(m, g);};   // 沿梯身按各层实际坡度斜放
  for (const e of E) {const y0 = LV[e.k], y1 = LV[e.k + 1], dx = e.x1 - e.x0, dy = y1 - y0, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), cx = (e.x0 + e.x1) / 2, cyy = (y0 + y1) / 2;
    for (const z of [e.z0, e.z1]) {quad(glassM, [[e.x0, y1, z], [e.x1, y1, z], [e.x1, y1 + 1.05, z], [e.x0, y1 + 1.05, z]]); box(steelM, cx, y1 + 1.05, z, dx, .06, .08);}   // 洞边栏杆（长边）
    quad(glassM, [[e.x0, y1, e.z0], [e.x0, y1, e.z1], [e.x0, y1 + 1.05, e.z1], [e.x0, y1 + 1.05, e.z0]]);                                                              // 洞的低端（梯底那头）
    const lanes = [[e.z0 + .15, e.z0 + 1.65], [e.z1 - 1.65, e.z1 - .15]];
    lanes.forEach(([a, b], li) => {const n = Math.ceil(len / .4), sx = dx / n, sy = dy / n, pos = [], uv = [];
      const qd = (p, t) => {for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); uv.push(...t[i]);}};
      for (let k = -1; k <= n; k++) {const yt = Math.min(y1, y0 + (k + 1) * sy),   /* 最上一级压平，别冒出楼面 */ xa = e.x0 + k * sx, xb = xa + sx; qd([[xa, yt, a], [xa, yt, b], [xb, yt, b], [xb, yt, a]], UV1); qd([[xa, yt - sy, a], [xa, yt - sy, b], [xa, yt, b], [xa, yt, a]], [[0, 0], [1, 0], [1, .3], [0, .3]]);}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.applyMatrix4(BASE);
      const m = new T.Mesh(g, stepM); m.frustumCulled = false; inner.add(m); ESTEPS.push({m, dir: li === e.up ? 1 : -1, sx, sy});
      for (const z of [a - .08, b + .08]) {tilt(ang, glassM, cx, cyy + .6, z, len, .95, .03); tilt(ang, steelM, cx, cyy + 1.1, z, len + .6, .08, .1); tilt(ang, steelM, cx, cyy - .05, z, len, .4, .06);}   // 玻璃扶手栏板、扶手、不锈钢侧板
    });
    {const g = new T.BoxGeometry(len, 1.1, e.z1 - e.z0 + .3).toNonIndexed(); g.rotateZ(ang); g.translate(cx, cyy - .75, (e.z0 + e.z1) / 2); put(whiteM, g);}   // 底下白色包板
    if (e.k === 1) {   // L1→L2 底下那块斜白板印像素广告（在商业街里走着看得见，朝走廊那面），两边灯带
      const uv = PCELL(0, 2), zA = e.z1 + .2, b0 = [e.x0 + 1, y0 + .6], b1 = [e.x1 - .6, y1 - 1.4];
      quad(posterM, [[b0[0], b0[1], zA], [b1[0], b1[1], zA], [b1[0], b1[1] + 1.6, zA], [b0[0], b0[1] + 1.6, zA]], uv);
      for (const dy2 of [-.05, 1.65]) {const g = new T.BoxGeometry(Math.hypot(b1[0] - b0[0], b1[1] - b0[1]), .05, .05).toNonIndexed(); g.rotateZ(Math.atan2(b1[1] - b0[1], b1[0] - b0[0])); g.translate((b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2 + dy2, zA + .02); put(coveM, g);}}
    // 扶梯顶上吊的横屏（美食广告 + 楼层大字），朝上来的人
    {const yS = ceilY(e.k + 1) - 2.2, xS = e.x1 + 1.2; if (e.k === 1) {const uv = PCELL(2, 2); quad(posterM, [[xS, yS, e.z0], [xS, yS, e.z1], [xS, yS + 1.3, e.z1], [xS, yS + 1.3, e.z0]], uv);
      box(frameM, xS + .05, yS - .05, (e.z0 + e.z1) / 2, .12, 1.4, e.z1 - e.z0 + .2); for (const z of [e.z0 + .4, e.z1 - .4]) box(steelM, xS + .05, yS + 1.3, z, .04, ceilY(e.k + 1) - yS - 1.3, .04);}}
  }
  // 楼层牌（蓝色扁六边形，两根钢杆吊着）：每层扶梯口一块；方向牌（绿）：L1 B1 扶梯口
  for (let k = 0; k < 4; k++) {const e = E.find(q => q.k === k) || E.find(q => q.k + 1 === k); if (!e) continue; const y = ceilY(k) - 1.3, x = (k === 3 ? e.x1 + 3 : e.x0 - 3), zc = (ST.z0 + ST.z1) / 2 + 1.5;
    const v0 = 1 - (k + 1) / 4, v1 = 1 - k / 4; for (const s of [1, -1]) quad(hexM, [[x - s * .02, y, zc - 1.6 * s], [x - s * .02, y, zc + 1.6 * s], [x - s * .02, y + .55, zc + 1.6 * s], [x - s * .02, y + .55, zc - 1.6 * s]], s > 0 ? [[0, v0], [1, v0], [1, v1], [0, v1]] : [[0, v0], [1, v0], [1, v1], [0, v1]]);
    for (const dz of [-1.2, 1.2]) box(steelM, x, y + .55, zc + dz, .03, ceilY(k) - y - .55, .03);}
  {const e = E[0], y = ceilY(1) - 1.6, x = e.x0 - 7, zc = (ST.z0 + ST.z1) / 2, uv = PCELL(5); for (const s of [1, -1]) quad(posterM, [[x - s * .02, y, zc - .9 * s], [x - s * .02, y, zc + .9 * s], [x - s * .02, y + 1.35, zc + .9 * s], [x - s * .02, y + 1.35, zc - .9 * s]], uv);
    for (const dz of [-.7, .7]) box(steelM, x, y + 1.35, zc + dz, .03, ceilY(1) - y - 1.35, .03);}

  // ---- 岛柜（走廊中间）：L1 沪溪河桃酥（木色柜台 + 发光白字招牌），各层再放几个小岛柜（饰品、果汁、手机壳）----
  const island = (x, z, k, wu, dv, col, cell) => {const y = LV[k]; box(vcM, x, y, z, wu, .95, dv, 0, col); box(vcM, x, y + .95, z, wu + .1, .05, dv + .1, 0, '#f4efe6'); box(glassM, x, y + 1, z, wu - .2, .35, dv - .2);
    for (let i = 0; i < 6; i++) ico(vcM, x - wu / 2 + .4 + i * (wu - .8) / 5, y + 1.1, z, .1, pick(['#e9c48a', '#d9a35a', '#f2d9a8']), 1);
    if (cell !== undefined) {const uv = PCELL(cell); for (const s of [1, -1]) quad(posterM, [[x - .9 * s, y + 2.4, z + s * .02], [x + .9 * s, y + 2.4, z + s * .02], [x + .9 * s, y + 3.7, z + s * .02], [x - .9 * s, y + 3.7, z + s * .02]], uv); for (const dx of [-.7, .7]) box(steelM, x + dx, y + 3.7, z, .03, ceilY(k) - y - 3.7, .03);}
    DEC.push({x, z, r: Math.max(wu, dv) / 2 + .4, k});};
  island(-30, -8.6, 1, 3.2, 1.4, '#8b5a3a', 4);
  for (const [x, k, c] of [[-70, 1, '#f4f4f2'], [70, 1, '#3d7cc9'], [-50, 2, '#ff8a3d'], [55, 2, '#2f8f83'], [-20, 3, '#d94f87'], [40, 0, '#f2b134']]) island(x, -8.6, k, 2.4, 1.2, c);

  // ---- 外观模型的门厅：藏掉门厅后面的白亮面和内门框（打通进室内），门洞两边补一道玻璃门框 ----
  // 外壳主楼的底面（y≈0，材质 sm_wall）会把楼板上的扶梯洞盖住：把楼里面朝下的底面三角形删掉（只动内存里的几何，外面看不见底面）
  const v3 = new T.Vector3(), dropFloor = o => {const g = o.geometry, pos = g.attributes.position; if (!pos || g.userData.smCut) return 0; g.userData.smCut = true; o.updateWorldMatrix(true, false);
    const idx = g.index ? g.index.array : null, nT = (idx ? idx.length : pos.count) / 3, keep = []; let cut = 0;
    for (let t = 0; t < nT; t++) {const ii = [0, 1, 2].map(j => idx ? idx[t * 3 + j] : t * 3 + j); let low = true;
      for (const i of ii) {v3.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); const [lx, lz] = toL(v3.x, v3.z); if (v3.y - Y0 > .3 || !(lx > -101.5 && lx < 101.5 && lz > -56.5 && lz < 40)) {low = false; break;}}
      if (low) cut++; else keep.push(...ii);}
    if (cut) {if (!g.index) {const nI = new (pos.count > 65535 ? Uint32Array : Uint16Array)(keep); g.setIndex(new T.BufferAttribute(nI, 1));} else g.setIndex(keep);} return cut;};
  const openVest = () => {let n = 0; scene.traverse(o => {if (!o.isMesh) return; for (const m of [].concat(o.material)) {if (!m) continue; if (/^sm_(glow|frame)/.test(m.name) && m.visible) {m.visible = false; n++;}
    if (m.name === 'sm_wall') {const c = o.getWorldPosition(v3), [lx, lz] = toL(c.x, c.z); if (Math.abs(lx) < 115 && lz > -70 && lz < 60) dropFloor(o);}}}); return n;};
  for (const s of [-1, 1]) box(frameM, s * 7.6, LV[1], OZ1, .14, 3.4, .14); box(frameM, 0, LV[1] + 3.4, OZ1, 15.4, .12, .14);

  // ---- B1→L1 扶梯洞在地面那一层：地形会把洞盖住（城市地面就在 L1 楼板高度），照地铁出入口的办法在地形着色器里挖洞（city.js terrainHoles），落脚也不算地面（main.js groundHoles）----
  for (const h of LIFT_HALLS) {const [hx, hz] = toW(h.x, h.z + 1.1), TH = ctx.terrainHoles; (ctx.groundHoles = ctx.groundHoles || []).push({x: hx, z: hz, c: cs, s: sn, hw: 3.85, hl: 1.15});   // 电梯井道穿过地面那层
    if (TH && TH.n.value < TH.A.value.length) {TH.A.value[TH.n.value].set(hx, hz, sn, cs); TH.B.value[TH.n.value].set(3.85, 1.15, 0, 0); TH.n.value++;}}
  for (const e of E.filter(q => LV[q.k + 1] < 1)) {const [hx, hz] = toW((e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2), hw = (e.x1 - e.x0) / 2 + .05, hl = (e.z1 - e.z0) / 2 + .05, TH = ctx.terrainHoles;
    (ctx.groundHoles = ctx.groundHoles || []).push({x: hx, z: hz, c: cs, s: sn, hw, hl});   // main.js inHole：横 = dx·c − dz·s = 本地 x，顺 = dx·s + dz·c = 本地 z
    if (TH && TH.n.value < TH.A.value.length) {TH.A.value[TH.n.value].set(hx, hz, sn, cs); TH.B.value[TH.n.value].set(hw, hl, 0, 0); TH.n.value++;}}   // 着色器：l.x = dx·cos − dz·sin（本地 x）、l.y = dx·sin + dz·cos（本地 z）

  // ---- 合并、摆进世界 ----
  let tris = 0;
  if(mallDetail){
    refineSurfaces(ctx,'sm1',floorM,ceilM,frameM,glassM,shopGlassM,steelM,bandM);
    refineEntry('sm1',box,vcM,steelM,coveM);
  }
  gallery?.finish();
  const space = mallSpace(T, inner, BASE, 'sm1', LV, DEC);
tris += space?.tris || 0;
for (const [m, arr] of BK) {const g = mergeGeometries(arr); if (!g) {console.warn('SM：合并失败', m); continue;} g.applyMatrix4(BASE); g.computeBoundingSphere(); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = false; if (m.transparent) o.renderOrder = 2; inner.add(o); tris += g.attributes.position.count / 3;}
  for (const s of ESTEPS) tris += s.m.geometry.attributes.position.count / 3;

  // ---- 接进玩家移动 ----
  (ctx.surfaces = ctx.surfaces || []).push((x, z, y) => surface(x, z, y));
  (ctx.blockers = ctx.blockers || []).push(blocker);
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const [lx, lz] = toL(x, z); return (inShell(lx, lz) || inDH(lx, lz)) && y < Y0 + TOP;});
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {const e = escAt(P.x, P.z, P.y); if (!e) return; const v = .5 * e.dir * dt; P.x += cs * v; P.z -= sn * v;});   // 扶梯带人走（本地 +x 的世界方向 = (cos f, −sin f)）
  const anim = t => {for (const s of ESTEPS) {const ph = ((t * .5 * s.dir) % s.sx + s.sx) % s.sx - s.sx / 2; s.m.position.set(cs * ph, ph / s.sx * s.sy, -sn * ph);}};
  const [CX, CZ] = toW(0, -8); let vis = null, opened = 0, oT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera && ctx.camera.position; if (!c) return; const near = Math.hypot(c.x - CX, c.z - CZ) < 300; if (near !== vis) {vis = near; inner.visible = near;} if (!near) return;
    anim(ctx.U && ctx.U.uTime ? ctx.U.uTime.value : performance.now() / 1000);
    if (opened < 2 && (oT -= dt || 0) <= 0) {oT = 2; if (openVest()) opened++;}});   // 外壳可能后加载：前两次找到就停
  console.log(`SM 室内：${WALK.length} 家能进的店（${WALK.map(w => w.spec.name).join('、')}），${units.length} 间铺位，约 ${Math.round(tris / 1000)}k 面`);
  const act = makeMallAct(ctx, {id: 'sm1', name: 'SM新生活广场（一期）', toW, toL, Y0, spots: [...walkSpots(WALK, LV),...west.spots,...east.spots], host: inner});
  const inBasement=(x,z,y)=>Math.abs(y-(Y0+LV[0]))<2.5 && inShell(...toL(x,z));
  return {act, inner, space, inBasement, surfaces, surface, blocker, escAt, toW, toL, Y0, LV, E, WALK, tris: tris + lift.tris, openVest, lift, lifts: [lift], inShell: (x, z) => inShell(x, z) || inDH(x, z)};
}
