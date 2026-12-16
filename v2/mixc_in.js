import {buildGallery, shopCorner} from './mix_gallery.js?v=954';
import {promenade} from './mall_promenade.js?v=954';
import {mallSpace, renew} from './mall_space.js?v=954';
import {mallDetail, surfaces as refineSurfaces, entry as refineEntry, reveal, evergreen, parcel, leaves} from './mall_refine.js?v=954';
// ---------- 厦门万象城（mixc）里面：能走进去逛（2026-12-08；同日按「照实景、要豪华」返修）----------
// 外壳是 Tripo 地标 GLB（tripo_lm.js 按 data/tripo_landmarks.json 的 items.mixc 摆；inside:'mixc' 时不加包围盒碰撞，摆好后调这里）
// 做法照 mall.js（世茂）：商场本地坐标 toW / toL（和外壳模型同一套：原点底面中心、正面朝本地 +z）；LV 三层能走，上面两层只从中庭看得见，TOP 吊顶；
//   两个通高中庭：主中庭对着屋顶椭圆穹顶天窗（本地 -15, -4），正门玻璃中庭（本地 22, 30，正门进来就是）；正门门厅挑高两层
//   四部扶梯两组（主中庭东 1→2、西 2→3；正门中庭东 1→2、西 2→3）；外圈一圈店铺 + 中间五个岛式店铺块；外圈挑 6 家能走进去（店单 MIXC_SHOPS）
//   风格照厦门万象城实景：米白抛光大理石地面 + 深色石材拼花、走道镶边；中庭楼板边白色流线弧形挡板 + 玻璃栏杆 + 金色扶手；钢构玻璃天窗放射梁；
//   白色平整天花 + 一圈圈暗藏灯槽 + 筒灯点阵；一楼奢侈品街（香槟金门框、深色石材门头，招牌只写品类）；二三楼时装、餐饮、咖啡、影城
//   surfaces / surface / blocker 和 mall.js 同一个接口，接进 ctx.surfaces / ctx.blockers / ctx.onWalk（扶梯带人走）/ ctx.freeZones（壳里不管城市楼块碰撞）
// 平面（本地米）：外壳裙楼 x -93~93、z -68~60，屋顶 34；室内墙退 2 米（x ±91、z -66~58），左前角圆弧（圆心 -67, 34）；正门门洞 x 15~29（门斗中心 x 22）
// 性能：几何按材质合并（二十来次绘制），离商场 300 米外整组不画
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeMallAct, walkSpots} from './mall_act.js?v=954';   // 12-10 店里能交互（点餐、买票、逛店）
import {retailAccents} from './retail_accents.js?v=954';
import {wearStore} from './retail_wear.js?v=954';
import {SHOPKIT} from './sm_shopkit.js?v=954';   // 地编 12-12 万象城第 ②③ 批（生图建模同意）：新三家的店内摆法 + 原 6 家补满
import {makeLifts} from './lift.js?v=954';   // 直达电梯（生图建模 12-10，用户「万象城也加上直达电梯」）

// 能走进去的店：每家挑「同一层、外圈直的那段、离 (x, z) 最近」的 n 间铺位（8 米一间）；品类按厦门万象城常见业态，店名不用真品牌（Ole' 是华润万象城自带的超市）
export const MIXC_SHOPS = [
  {id: 'mx_ole', name: "Ole' 精品超市", en: "OLE' SUPERMARKET", k: 0, n: 2, x: -79, z: -24, kind: 'market', col: ['#1d5c3a', '#ffffff']},
  {id: 'mx_cloth', name: '时装', en: 'FASHION BOUTIQUE', k: 0, n: 2, x: -8, z: -54, kind: 'cloth', col: ['#2b2826', '#d9b872']},
  {id: 'mx_cafe', name: '咖啡 · 烘焙', en: 'COFFEE & BAKERY', k: 1, n: 1, x: 42, z: 46, kind: 'cafe', col: ['#3e2f25', '#f3dca0']},
  {id: 'mx_food', name: '闽南菜馆', en: '沙茶面 · 海蛎煎', k: 1, n: 1, x: 79, z: -8, kind: 'food', col: ['#7e1d17', '#f6dc8f']},
  {id: 'mx_kids', name: '儿童乐园', en: 'KIDS PARK', k: 2, n: 2, x: -30, z: 46, kind: 'kids', col: ['#ff8a3d', '#ffffff']},
  {id: 'mx_cinema', name: '影城', en: 'CINEMA · IMAX', k: 2, n: 2, x: 30, z: -54, kind: 'cinema', col: ['#151020', '#e8c46a']},
  // 地编 12-12 万象城第 ③ 批（总策划：按高端定位，不重复 SM 的童装 / 书店 / 数码）：自拟店名，店内摆法在 sm_shopkit.js
  {id: 'mx_jewel', name: '鹭江珠宝', en: 'JEWELLERY · WATCHES', k: 0, n: 2, x: 58, z: 46, kind: 'jewelry', col: ['#1a1a1f', '#e8c97a']},
  {id: 'mx_beauty', name: '海风美妆', en: 'BEAUTY · FRAGRANCE', k: 1, n: 2, x: -40, z: -54, kind: 'beauty', col: ['#f6e1e6', '#b0456a']},
  {id: 'mx_sport', name: '浪潮运动', en: 'SPORT · STREET', k: 2, n: 2, x: -79, z: 0, kind: 'sport2', col: ['#101418', '#ff5a1f']},
];

const LV = [.7, 6.5, 12.3], DECO = [18.1, 23.9], TOP = 29.6, SH = 12;        // 能走的三层、只看得见的两层、吊顶（相对地面）；SH：店面线离外墙
const OX0 = -91, OX1 = 91, OZ0 = -66, OZ1 = 58, CR = [1, 24, 1, 1];          // 室内墙；四个角半径：前右、前左（圆弧玻璃角）、后左、后右
const AT = [{cx: -15, cz: -4, rx: 17, rz: 10.5}, {cx: 22, cz: 30, rx: 7.5, rz: 6.5}];   // 中庭（椭圆）
const ISL = [[-68, -48, -42, 22], [46, 68, -42, 14], [15, 36, -20, 10], [-36, 6, -44, -27], [-38, 0, 16, 34]];   // 岛式店铺块 [x0, x1, z0, z1]
const E = [{x0: 5, x1: 8.4, z0: -11, z1: 0, k: 0, up: 0}, {x0: -38.4, x1: -35, z0: -9, z1: 2, k: 1, up: 1},
  {x0: 32, x1: 35.4, z0: 22, z1: 33, k: 0, up: 0}, {x0: 8.6, x1: 12, z0: 22, z1: 33, k: 1, up: 1}];   // 扶梯：本地 z 往大走往上，k 层到 k+1 层，up = 往上那条（0 靠 x0）
const DH = [15.5, 28.5, 44, 64];   // 正门门厅（含门外坡道）x0, x1, z0, z1；门厅挑高两层（二楼楼板在门厅上方挖空）
const HALL = {x0: DH[0], x1: DH[1], z0: 46, z1: OZ1};
const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';

export function makeMixcIn(ctx, P0 = {}) {
  const {THREE: T, scene, ground, cv, ctex, img} = ctx;
  const X = P0.x ?? 1600, Z = P0.z ?? -3355, FA = P0.face ?? 1.7802, cs = Math.cos(FA), sn = Math.sin(FA), Y0 = P0.y ?? ground(X, Z);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const toW = (lx, lz) => [X + lx * cs + lz * sn, Z - lx * sn + lz * cs], toL = (x, z) => {const dx = x - X, dz = z - Z; return [dx * cs - dz * sn, dx * sn + dz * cs];};
  const BASE = new T.Matrix4().compose(new T.Vector3(X, Y0, Z), new T.Quaternion().setFromEuler(new T.Euler(0, FA, 0)), new T.Vector3(1, 1, 1));
  const inner = new T.Group(); inner.name = 'mixc_in'; scene.add(inner);
  let rs = 12345; const rnd = () => (rs = (rs * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];   // 固定种子，每次一样

  // ---- 平面判断 ----
  const corners = i => {const x0 = OX0 + i, x1 = OX1 - i, z0 = OZ0 + i, z1 = OZ1 - i; return [[x1, z1, 1, 1], [x0, z1, -1, 1], [x0, z0, -1, -1], [x1, z0, 1, -1]].map(([ex, ez, sx, sz], k) => {const r = Math.max(.5, CR[k] - i); return {cx: ex - sx * r, cz: ez - sz * r, r, sx, sz};});};
  const inRR = (x, z, i) => {if (x < OX0 + i || x > OX1 - i || z < OZ0 + i || z > OZ1 - i) return false; for (const c of corners(i)) if ((x - c.cx) * c.sx > 0 && (z - c.cz) * c.sz > 0 && Math.hypot(x - c.cx, z - c.cz) > c.r) return false; return true;};
  const rrect = i => {const p = []; corners(i).forEach((c, k) => {const ns = c.r > 6 ? 16 : 3; for (let j = 0; j <= ns; j++) {const a = (k * 90 + 90 * j / ns) * Math.PI / 180; p.push([c.cx + c.r * Math.cos(a), c.cz + c.r * Math.sin(a)]);}}); return p;};
  const rbox = ([x0, x1, z0, z1], r) => {const p = []; [[x1 - r, z1 - r], [x0 + r, z1 - r], [x0 + r, z0 + r], [x1 - r, z0 + r]].forEach(([cx, cz], k) => {for (let j = 0; j <= 3; j++) {const a = (k * 90 + 30 * j) * Math.PI / 180; p.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);}}); return p;};
  const inShell = (x, z) => x > -93.6 && x < 93.6 && z > -68.6 && z < 60.6 && !(x < -67 && z > 34 && Math.hypot(x + 67, z - 34) > 27.6);   // 外壳裙楼占地（挡人用）
  // 与 SM 一样，在街区分块生成时避让室内。只过滤落在本楼的树，别让整批街树跟着镜头消失。
  {
    const prev = ctx.noTree;
    const indoors = (x,z,r) => {
      if (Math.abs(x-X)>127+r || Math.abs(z-Z)>127+r) return false;
      const [u,w]=toL(x,z);
      return inShell(u-Math.sign(u)*Math.min(r,Math.abs(u)),w-Math.sign(w)*Math.min(r,Math.abs(w)));
    };
    ctx.noTree=(x,z,s=1)=>indoors(x,z,2.6*s)||!!prev?.(x,z,s);
    const matrix=new T.Matrix4(),zero=new T.Matrix4().makeScale(0,0,0);
    scene.traverse(obj=>{
      if(!obj.isInstancedMesh || !obj.userData.tree)return;
      let touched=false;
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,matrix);
        const el=matrix.elements;
        if(indoors(el[12],el[14],2.6)){obj.setMatrixAt(i,zero);touched=true;}
      }
      if(touched)obj.instanceMatrix.needsUpdate=true;
    });
  }
  const display = renew && mallDetail;
  const inIsl = (x, z, m = 0, k = 0) => ISL.some(([a, b, c, d], i) =>
    x > a - m && x < b + m && z > c - m && z < d + m && (!display || k >= 2 || shopCorner(i,x,z,m)));
  const inAt = (x, z, m = 0) => AT.some(a => ((x - a.cx) / (a.rx + m)) ** 2 + ((z - a.cz) / (a.rz + m)) ** 2 < 1);
  const inE = (e, x, z, m = 0) => x >= e.x0 - m && x <= e.x1 + m && z >= e.z0 - m && z <= e.z1 + m, rampY = (e, z) => lerp(LV[e.k], LV[e.k + 1], clamp((z - e.z0) / (e.z1 - e.z0), 0, 1));
  const inDH = (x, z) => x > DH[0] && x < DH[1] && z > DH[2] && z < DH[3];
  const walkable = (x, z, k=0) => inRR(x, z, SH) && !inIsl(x, z, .3, k);
  const gOut = (() => {const [a, b] = toW(22, DH[3]); return ground(a, b) - Y0;})();
  const dhY = z => z <= OZ1 ? LV[0] : lerp(LV[0], gOut + .03, (z - OZ1) / (DH[3] - OZ1));   // 门厅：门外这段是坡道，接到外面地面
  const WALK = [], wHit = (w, lx, lz) => {const dx = lx - w.mx, dz = lz - w.mz; return [dx * w.tx + dz * w.tz, -(dx * w.nx + dz * w.nz)];};   // → [沿店面 u, 往店里 v]
  let lift = null;   // 直达电梯（下面材质建好后再建）
  const DEC = [{x: AT[0].cx, z: AT[0].cz, r: 5.6, k: 0}, {x: AT[1].cx, z: AT[1].cz, r: display ? 2.62 : 3.4, k: 0}];   // 地上挡人的摆设（圣诞树台座、花池、绿植、长椅、指示牌）：圆，k 层

  // ---- 能站的高度、挡人（和 mall.js 一样的接口，世界坐标）----
  function surfaces(x, z) {const [lx, lz] = toL(x, z);
    const dh = inDH(lx, lz); if (!dh && !inShell(lx, lz)) return null;
    const out = []; if (dh) out.push(Y0 + dhY(lz));
    if (walkable(lx, lz)) {out.push(Y0 + LV[0]);
      for (const k of [1, 2]) if ((k !== 2 || !inIsl(lx, lz, .3, 2)) && !inAt(lx, lz, -.02) && !E.some(e => e.k + 1 === k && inE(e, lx, lz))) out.push(Y0 + LV[k]);
      for (const e of E) if (inE(e, lx, lz)) out.push(Y0 + rampY(e, lz));}
    for (const w of WALK) {const [u, v] = wHit(w, lx, lz); if (Math.abs(u) < w.hw && (v > -.05 || (Math.abs(u)<w.dh && v>-.45)) && v < w.D) out.push(Y0 + LV[w.k]);}
    if (lift) {const h = lift.surf(lx, lz, null); if (h !== null) out.push(Y0 + h);}   // 电梯轿厢、门口
    return out.length ? out : null;}
  function surface(x, z, yNow) {const s = surfaces(x, z); if (!s) return null; let b = null; for (const h of s) if (h <= yNow + .7 && (b === null || h > b)) b = h; return b;}
  function blocker(x, z, y) {const [lx, lz] = toL(x, z); if (!inShell(lx, lz)) return false; const yr = y - Y0; if (yr > TOP + 1) return false;
    for (const d of DEC) if (Math.abs(yr - LV[d.k]) < 2 && Math.hypot(lx - d.x, lz - d.z) < d.r) return true;
    if (inDH(lx, lz) && yr < LV[1] - 1.5) return false;                                                  // 正门门洞放开
    if (lift) {const b = lift.block(lx, lz, yr); if (b !== null) return b;}                              // 电梯：门开着才进得去，轿厢里能站
    for (const w of WALK) {if (Math.abs(yr - LV[w.k]) > 1.6) continue; const [u, v] = wHit(w, lx, lz);   // 能走进去的店：店里（离墙 0.3 米）和门洞放行，家具挡
      if ((Math.abs(u) < w.hw - .3 && v > .2 && v < w.D - .3) || (Math.abs(u) < w.dh - .25 && v > -.6 && v < .6)) return w.blk.some(([u0, u1, v0, v1]) => u > u0 && u < u1 && v > v0 && v < v1);}
    if (!walkable(lx, lz, yr > LV[2]-1.4 ? 2 : 0)) return true;                                                                  // 店铺、岛式店铺块、外墙
    if (LV.findIndex(h => Math.abs(yr - h) < .35) > 0 && inAt(lx, lz, .35)) return true;                 // 楼上中庭边的玻璃栏杆
    for (const e of E) {if (!inE(e, lx, lz) || yr < LV[e.k] - .5 || yr > LV[e.k + 1] + .5) continue; if (Math.abs(rampY(e, lz) - yr) > .75) return true;}   // 扶梯洞栏杆、扶梯底下
    return false;}
  const escAt = (x, z, y) => {const [lx, lz] = toL(x, z); for (const e of E) if (inE(e, lx, lz)) {if (y !== undefined && Math.abs(Y0 + rampY(e, lz) - y) > .8) continue; const li = lx < (e.x0 + e.x1) / 2 ? 0 : 1; return {e, dir: li === e.up ? 1 : -1};} return null;};

  // ---- 材质（都标 toy，toyfy 不再改；整体偏暖、亮堂）----
  const MS = (o, env = .35) => {const m = new T.MeshStandardMaterial(o); m.userData.toy = true; m.envMapIntensity = env; return m;};
  const floorM = MS({normalMap: img('granite_tile_04', 'nor', false), normalScale: new T.Vector2(.12, .12), color: '#efe6d6', roughness: .25, metalness: .05, emissive: '#6e6250', emissiveIntensity: .55, side: T.DoubleSide}, .45);   // 不贴原来那张偏褐的花岗岩色图，只留法线出石材接缝   // 米白抛光大理石
  const darkM = MS({color: '#2f2a27', roughness: .2, metalness: .05, emissive: '#16120f', emissiveIntensity: .3, side: T.DoubleSide}, .45);       // 深色石材（拼花、镶边、门头）
  const goldM = MS({color: '#cdac6a', metalness: .85, roughness: .28, emissive: '#5c4624', emissiveIntensity: .5, side: T.DoubleSide}, .7);      // 香槟金
  const silverM = MS({color: '#e3e6e8', metalness: .85, roughness: .2, emissive: '#4a4c4e', emissiveIntensity: .45, side: T.DoubleSide}, .6);
  const ceilTex = (() => {const S = 512, [c, g] = cv(S, S), [e, ge] = cv(S, S);   // 白色平整天花：4 米一块，接缝很淡 + 4×4 个筒灯
    g.fillStyle = '#faf8f4'; g.fillRect(0, 0, S, S); ge.fillStyle = '#7a6c58'; ge.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(120,110,95,.08)'; g.fillRect(0, 0, S, 2); g.fillRect(0, 0, 2, S);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {const x = 64 + a * 128, y = 64 + b * 128;
      g.fillStyle = '#e2ded6'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); const gr = g.createRadialGradient(x, y, 0, x, y, 13); gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#fff6e6'); gr.addColorStop(1, '#d9d0c0'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
      const g2 = ge.createRadialGradient(x, y, 0, x, y, 18); g2.addColorStop(0, '#fff'); g2.addColorStop(.6, 'rgba(255,240,215,.95)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); ge.fillStyle = g2; ge.beginPath(); ge.arc(x, y, 18, 0, 7); ge.fill();}
    return [ctex(c), ctex(e)];})();
  const ceilM = MS({map: ceilTex[0], emissive: '#fff0d8', emissiveMap: ceilTex[1], emissiveIntensity: 1.1, color: '#ffffff', roughness: .6, side: T.DoubleSide});
  const coveM = MS({color: '#ffffff', emissive: '#fff2dc', emissiveIntensity: 2.4, side: T.DoubleSide});      // 暗藏灯槽的亮白发光条
  const ledM = MS({color: '#fff1d0', emissive: '#ffcf7a', emissiveIntensity: 2.2, side: T.DoubleSide});
  const whiteM = MS({color: '#fbf8f2', roughness: .3, emissive: '#6a5e4c', emissiveIntensity: .55, side: T.DoubleSide});
  const glassM = MS({color: '#d6e6ea', transparent: true, opacity: .22, roughness: .05, metalness: .2, side: T.DoubleSide, depthWrite: false});
  const shopGlassM = MS({color: '#eef6f8', transparent: true, opacity: .06, roughness: .05, metalness: .1, side: T.DoubleSide, depthWrite: false}, .3);
  const steelM = MS({color: '#dfe3e6', metalness: .45, roughness: .25, emissive: '#3a3c3e', emissiveIntensity: .5, side: T.DoubleSide});
  const frameM = MS({color: '#3a3d42', metalness: .7, roughness: .35, emissive: '#15171a', emissiveIntensity: .5, side: T.DoubleSide});
  const vcM = MS({vertexColors: true, roughness: .6, emissive: '#3a342c', emissiveIntensity: .35, side: T.DoubleSide});   // 家具、店里的墙地、绿植：颜色烘在顶点色里，一次绘制
  const lampM = MS({color: '#ff4a3a', emissive: '#ff3a20', emissiveIntensity: 1.2});                                     // 菜馆红灯笼
  const stepTex = (() => {const [c, g] = cv(64, 64); g.fillStyle = '#2c2f33'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3e4247'; for (let x = 2; x < 64; x += 6) g.fillRect(x, 0, 3, 64); g.fillStyle = '#e8c23a'; g.fillRect(0, 0, 64, 5); g.fillRect(0, 0, 4, 64); g.fillRect(60, 0, 4, 64); return ctex(c);})();
  const stepM = MS({map: stepTex, metalness: .6, roughness: .35, side: T.DoubleSide});
  const skyM = (() => {const [c, g] = cv(64, 256), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#f2f8ff'); gr.addColorStop(1, '#d4e8f7'); g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
    const t = ctex(c); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.25, side: T.DoubleSide});})();   // 天窗玻璃（结构交给放射梁）
  const inT = new T.TextureLoader().load('../assets/mall/shop_interiors.jpg?v=954'); inT.colorSpace = T.SRGBColorSpace; inT.anisotropy = 8;   // 店内图（和世茂共用，4×4 格，16 种店）
  const inM = new T.MeshBasicMaterial({map: inT, color: '#fff0da'}); inM.userData.toy = true;   // 店里暖光
  // 招牌：一行一种。一楼奢侈品街（深色石材门头 + 金字，只写品类）；二三楼（米白石材 + 彩色灯箱）；能走进去的店另起一行
  const LUX = [['腕表', 8], ['珠宝', 8], ['皮具', 9], ['香水', 13], ['时装', 7], ['眼镜', 3], ['美妆', 13], ['鞋履', 15]];
  const UP = [['女装', 7], ['男装', 7], ['咖啡', 6], ['西餐', 5], ['火锅', 14], ['日料', 5], ['茶饮', 11], ['甜品', 2], ['书店', 10], ['数码', 12], ['生活家居', 9], ['运动', 15], ['童装', 7], ['潮玩', 0], ['比萨', 1], ['茶餐厅', 2]];
  const NROW = LUX.length + UP.length + MIXC_SHOPS.length, RH = 128, WROW = LUX.length + UP.length;
  const signM = (() => {const [c, g] = cv(1024, RH * NROW), BG = ['#1b1b1b', '#9e1c1c', '#203a52', '#7e1d17', '#2c2c2c', '#2f7a52', '#0f4d3a', '#5a3b1f', '#1d3a7a', '#c0392b', '#3a2a20', '#b8487a'];
    const center = (t, y, px, col, wMax = 600, sp = 0) => {g.font = `bold ${px}px ${FONT}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; if (sp) g.letterSpacing = sp + 'px'; const sx = Math.min(1, wMax / g.measureText(t).width); g.save(); g.translate(512, y); g.scale(sx, 1); g.fillText(t, 0, 0); g.restore(); g.letterSpacing = '0px';};
    const lux = (r, t) => {const y = r * RH, gr = g.createLinearGradient(0, y, 0, y + RH); gr.addColorStop(0, '#3a3431'); gr.addColorStop(.5, '#24201e'); gr.addColorStop(1, '#171514'); g.fillStyle = gr; g.fillRect(0, y, 1024, RH);   // 深色石材门头
      g.fillStyle = 'rgba(255,255,255,.04)'; for (let k = 0; k < 40; k++) g.fillRect(rnd() * 1024, y + rnd() * RH, 30 + rnd() * 80, 1);   // 石纹
      g.fillStyle = '#c9a865'; g.fillRect(0, y + 6, 1024, 3); g.fillRect(0, y + RH - 9, 1024, 3); center(t, y + RH / 2 + 2, 70, '#e2c486', 500, 24);};
    const up = (r, t, bg, fg, sub) => {const y = r * RH, gr = g.createLinearGradient(0, y, 0, y + RH); gr.addColorStop(0, '#f6f3ee'); gr.addColorStop(.85, '#ebe6de'); gr.addColorStop(1, '#c9c1b4'); g.fillStyle = gr; g.fillRect(0, y, 1024, RH);
      g.font = `bold 76px ${FONT}`; const tw = Math.min(600, g.measureText(t).width), pw = Math.max(320, tw + 130), px = 512 - pw / 2;
      g.fillStyle = bg; g.fillRect(px, y + 12, pw, RH - 26); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(px, y + 12, pw, 3);
      center(t, y + RH / 2 - (sub ? 8 : 2), 76, fg); if (sub) {g.font = `24px ${FONT}`; g.fillText(sub, 512, y + RH - 24);}};
    LUX.forEach(([t], k) => lux(k, t)); UP.forEach(([t], k) => up(LUX.length + k, t, BG[k % BG.length], '#ffffff'));
    MIXC_SHOPS.forEach((s, k) => s.k === 0 && s.kind === 'cloth' ? lux(WROW + k, s.name) : up(WROW + k, s.name, s.col[0], s.col[1], s.en));
    const t = ctex(c, false); t.generateMipmaps = true; t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .55, roughness: .45}, .25);})();
  // 海报 / 菜单 / 壁画 / 导视：4×3 格（每格 256×384）
  const posterM = (() => {const W = 256, H = 384, [c, g] = cv(W * 4, H * 3);
    const cell = (i, f) => {g.save(); g.translate((i % 4) * W, Math.floor(i / 4) * H); g.beginPath(); g.rect(0, 0, W, H); g.clip(); f(); g.restore();};
    const txt = (t, x, y, px, col, al = 'center') => {g.fillStyle = col; g.font = `bold ${px}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y);};
    const film = (i, c0, c1, t, sub, f) => cell(i, () => {const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(0, 0, W, H); f(); txt(t, W / 2, H - 80, 36, '#fff'); txt(sub, W / 2, H - 38, 18, 'rgba(255,255,255,.8)'); g.strokeStyle = '#e8c46a'; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);});
    film(0, '#0d2340', '#1f5a8a', '海上明月', '12月 全国上映', () => {g.fillStyle = '#fdf6d8'; g.beginPath(); g.arc(W / 2, 120, 56, 0, 7); g.fill(); g.fillStyle = '#0b1c33'; g.fillRect(0, 210, W, 40);});
    film(1, '#e2672c', '#7a2a16', '鼓浪屿奇遇', '合家欢 · 动画', () => {g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(70, 90, 34, 0, 7); g.fill(); g.fillStyle = '#5a1f10'; g.beginPath(); g.moveTo(20, 260); g.lineTo(110, 150); g.lineTo(170, 210); g.lineTo(236, 160); g.lineTo(236, 260); g.fill();});
    film(2, '#1a0f33', '#47206e', '星际鹭航', 'IMAX 3D', () => {g.fillStyle = '#fff'; for (let k = 0; k < 60; k++) g.fillRect(rnd() * W, rnd() * 250, 2, 2); g.fillStyle = '#f0f0ff'; g.beginPath(); g.moveTo(60, 200); g.quadraticCurveTo(128, 80, 200, 120); g.quadraticCurveTo(140, 140, 60, 200); g.fill();});
    const menu = (i, bg, fg, title, items) => cell(i, () => {g.fillStyle = bg; g.fillRect(0, 0, W, H); txt(title, W / 2, 46, 34, fg); g.fillStyle = fg; g.fillRect(30, 76, W - 60, 2); items.forEach(([a, b], k) => {txt(a, 34, 116 + k * 50, 24, fg, 'left'); txt(b, W - 34, 116 + k * 50, 24, fg, 'right');});});
    menu(3, '#2b2420', '#f3dca0', '咖啡 MENU', [['美式', '22'], ['拿铁', '28'], ['澳白', '30'], ['海盐芝士', '32'], ['可颂', '18']]);
    menu(4, '#7e1d17', '#f6dc8f', '闽南菜', [['沙茶面', '25'], ['海蛎煎', '32'], ['土笋冻', '18'], ['面线糊', '15'], ['花生汤', '10']]);
    cell(5, () => {const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fd3ff'); gr.addColorStop(1, '#d9f4ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      ['#ff5a5a', '#ffa64d', '#ffe14d', '#5ad16b', '#4da6ff', '#9a6bff'].forEach((c, k) => {g.strokeStyle = c; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, 300, 170 - k * 14, Math.PI, 0); g.stroke();});
      g.fillStyle = '#fff'; for (const [x, y] of [[60, 70], [190, 110]]) {g.beginPath(); g.arc(x, y, 24, 0, 7); g.arc(x + 26, y - 8, 28, 0, 7); g.arc(x + 54, y, 22, 0, 7); g.fill();} txt('欢乐岛', W / 2, 340, 40, '#ff6a2a');});
    cell(6, () => {g.fillStyle = '#1d5c3a'; g.fillRect(0, 0, W, H); txt("Ole'", W / 2, 120, 72, '#fff'); txt('新鲜每一天', W / 2, 220, 34, '#e8f5d0'); txt('FRESH DAILY', W / 2, 270, 22, '#bfe0a0');});
    cell(7, () => {g.fillStyle = '#121019'; g.fillRect(0, 0, W, H); txt('检票口', W / 2, 150, 52, '#e8c46a'); txt('1-8 号厅 · IMAX', W / 2, 230, 22, '#fff');});
    cell(8, () => {g.fillStyle = '#26221f'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9a865'; g.fillRect(14, 14, W - 28, 2); g.fillRect(14, H - 16, W - 28, 2); txt('万象城', W / 2, 52, 34, '#e2c486'); txt('MixC', W / 2, 88, 20, '#c9a865');   // 导视牌
      [['3F', '影城 · 儿童乐园 · 餐饮'], ['2F', '时装 · 咖啡 · 闽南菜'], ['1F', '腕表 · 珠宝 · 皮具 · 香水'], ['1F', "Ole' 精品超市"]].forEach(([f, s], k) => {txt(f, 30, 150 + k * 52, 24, '#e2c486', 'left'); g.font = `18px ${FONT}`; g.fillStyle = '#f4efe6'; g.textAlign = 'left'; g.fillText(s, 70, 150 + k * 52);});
      txt('↑ 扶梯  ·  洗手间 →', W / 2, H - 46, 18, '#c9a865');});
    cell(9, () => {g.fillStyle = '#26221f'; g.fillRect(0, 0, W, H); g.strokeStyle = '#c9a865'; g.lineWidth = 4; g.strokeRect(16, 16, W - 32, H - 32); txt('MixC', W / 2, 140, 64, '#e2c486'); txt('万象城', W / 2, 230, 52, '#e2c486'); txt('XIAMEN', W / 2, 300, 20, '#c9a865');});
    const t = ctex(c, false); t.anisotropy = 8; return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .45, roughness: .5}, .2);})();
  const PCELL = i => {const u0 = (i % 4) / 4, v1 = 1 - Math.floor(i / 4) / 3; return [[u0, v1 - 1 / 3], [u0 + .25, v1 - 1 / 3], [u0 + .25, v1], [u0, v1]];};

  // ---- 几何收集：按材质分桶，最后各合并成一块 ----
  const BK = new Map();
  const paint = (g, c) => {const col = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;} g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;};
  const put = (m, g) => {if (g.index) g = g.toNonIndexed(); if (m === vcM && !g.attributes.color) paint(g, '#ffffff'); if (m !== vcM && g.attributes.color) g.deleteAttribute('color'); (BK.get(m) || BK.set(m, []).get(m)).push(g); return g;};
  const box = (m, x, yb, z, w, h, d, ry = 0, c, rx = 0) => {const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(0, h / 2, 0); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, yb, z); if (c) paint(g, c); return put(m, g);};
  const UV1 = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const quad = (m, p, uv = UV1, c) => {const pos = [], u = []; for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); u.push(...uv[i]);} const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); if (c) paint(g, c); return put(m, g);};
  const flat = (m, x0, x1, z0, z1, y, c) => quad(m, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [[x0 / 4, z0 / 4], [x1 / 4, z0 / 4], [x1 / 4, z1 / 4], [x0 / 4, z1 / 4]], c);
  const wallStrip = (pts, y0, y1, m, closed = true, uS = 8) => {let per = 0; const n = pts.length; for (let k = 0; k < (closed ? n : n - 1); k++) {const a = pts[k], b = pts[(k + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); quad(m, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[per / uS, 0], [(per + L) / uS, 0], [(per + L) / uS, 1], [per / uS, 1]]); per += L;}};
  const ellPts = (a, m = 0, n = 48) => {const p = []; for (let k = 0; k < n; k++) {const t = k / n * Math.PI * 2; p.push([a.cx + (a.rx + m) * Math.cos(t), a.cz + (a.rz + m) * Math.sin(t)]);} return p;};
  // 沿椭圆扫一个截面（m：离中庭洞边往外几米，负数 = 往洞里凸；dy：相对 y）——楼板边的流线挡板、扶手、灯槽都用它
  const ringSweep = (a, y, prof, m, n = 72) => {const pos = [], uv = []; const P = (t, [o, dy]) => [a.cx + (a.rx + o) * Math.cos(t), y + dy, a.cz + (a.rz + o) * Math.sin(t)];
    for (let k = 0; k < n; k++) {const t0 = k / n * Math.PI * 2, t1 = (k + 1) / n * Math.PI * 2; for (let j = 0; j < prof.length - 1; j++) {const A = P(t0, prof[j]), B = P(t1, prof[j]), C = P(t1, prof[j + 1]), D = P(t0, prof[j + 1]); pos.push(...A, ...B, ...C, ...A, ...C, ...D); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);}}
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return put(m, g);};
  const ico = (m, x, y, z, r, c, det = 0) => {const g = new T.IcosahedronGeometry(r, det); g.translate(x, y, z); if (c) paint(g, c); return put(m, g);};
  const cyl = (m, x, yb, z, r0, r1, h, seg, c) => {const g = new T.CylinderGeometry(r0, r1, h, seg).toNonIndexed(); g.translate(x, yb + h / 2, z); if (c) paint(g, c); return put(m, g);};
  const ringG = (m, x, y, z, r0, r1, seg = 72, c) => {const g = new T.RingGeometry(r0, r1, seg, 1); g.rotateX(-Math.PI / 2); g.translate(x, y, z); if (c) paint(g.index ? g.toNonIndexed() : g, c); return put(m, g);};
  // 地面石材拼花：外圈深色环 + 金线 + 十六角星 + 内圈金线 + 米色圆心
  const medal = (x, z, y, R) => {ringG(darkM, x, y + .008, z, R * .95, R, 96); ringG(goldM, x, y + .01, z, R * .88, R * .9, 96); ringG(darkM, x, y + .008, z, R * .78, R * .8, 96);
    const sh = new T.Shape(); for (let i = 0; i <= 32; i++) {const r = i % 2 ? R * .4 : R * .74, a = i / 32 * Math.PI * 2; i ? sh.lineTo(r * Math.cos(a), r * Math.sin(a)) : sh.moveTo(r, 0);}
    const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.translate(x, y + .006, z); put(darkM, g); ringG(goldM, x, y + .01, z, R * .3, R * .33, 64);
    const c = new T.CircleGeometry(R * .3, 48); c.rotateX(-Math.PI / 2); c.translate(x, y + .009, z); put(vcM, paint(c.toNonIndexed(), '#e9dcc3'));};
  // 大型绿植盆栽（白色圆盆 + 金色盆口 + 几团叶子）、长椅、金色导视牌；都登记挡人
  const plant = (x, z, k, s = 1) => {const y = LV[k]; cyl(whiteM, x, y, z, .62 * s, .48 * s, .95 * s, 14); cyl(goldM, x, y + .95 * s, z, .64 * s, .64 * s, .07 * s, 14); cyl(vcM, x, y + .4 * s, z, .07 * s, .09 * s, 1.4 * s, 5, '#5a3b26');
    if(mallDetail)put(vcM,paint(leaves(T,x,y+1.01*s,z,s,22),'#386245'));
    for (let i = 0; i < 3; i++) {const a = i * 2.1 + rnd(), r = i ? .45 * s : 0;
      if(mallDetail){if(i){rnd();rnd();} rnd();continue;}
      ico(vcM, x + Math.cos(a) * r, y + (1.7 + (i ? rnd() * .9 : 1.1)) * s, z + Math.sin(a) * r, (i ? .55 + rnd() * .2 : .75) * s, pick(['#3f7a3a', '#4f8a42', '#356b33', '#5a9a4a']), 1);}
    DEC.push({x, z, r: .8 * s, k});};
  const bench = (x, z, k, ry) => {const y = LV[k]; box(whiteM, x, y, z, 1.9, .38, .45, ry); box(vcM, x, y + .38, z, 2.2, .08, .6, ry, '#b07a4a'); DEC.push({x, z, r: 1.2, k});};
  const totem = (x, z, k) => {const y = LV[k]; box(goldM, x, y, z, 1.05, 2.5, .22); const uv = PCELL(8); for (const s of [1, -1]) quad(posterM, [[x - .45 * s, y + .3, z + .115 * s], [x + .45 * s, y + .3, z + .115 * s], [x + .45 * s, y + 2.4, z + .115 * s], [x - .45 * s, y + 2.4, z + .115 * s]], uv); DEC.push({x, z, r: .8, k});};

  // ---- 直达电梯（v2/lift.js）：外圈右边那条直边（x 79）上让出一间铺位做电梯厅，两部，L1～L3 每层停；香槟金门、深色石材门套 ----
  const LIFT_HALL = (() => {const p = rrect(SH); let ab = null; for (let i = 0; i < p.length; i++) {const a = p[i], b = p[(i + 1) % p.length]; if (a[0] > OX1 - SH - .01 && b[0] > OX1 - SH - .01 && Math.hypot(b[0] - a[0], b[1] - a[1]) >= 2) ab = [a, b];}
    const [a, b] = ab, L = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = Math.max(1, Math.round(L / 8)), ul = L / nu, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;   // 和下面「店面」切铺位同一个算法，电梯厅正好占一整间
    const u = clamp(Math.round(((17 - a[1]) * tz + (OX1 - SH - a[0]) * tx) / ul - .5), 0, nu - 1);   // 离 z 17 最近那间（扶梯、岛式店铺都不挡）
    return {x: a[0] + tx * (u + .5) * ul, z: a[1] + tz * (u + .5) * ul, tx, tz, nx: -1, nz: 0, hw: ul / 2, cars: [-1.8, 1.8]};})();
  {const stoneM = MS({normalMap: floorM.normalMap, normalScale: new T.Vector2(.1, .1), color: '#dccbb0', roughness: .22, metalness: .05, emissive: '#5e5242', emissiveIntensity: .55, side: T.DoubleSide}, .45);   // 电梯厅墙：米黄石材
    const champ = MS({color: '#d8c08e', metalness: .85, roughness: .22, emissive: '#5e4b2a', emissiveIntensity: .5, side: T.DoubleSide}, .8);   // 香槟金拉丝门
    lift = makeLifts(ctx, {base: BASE, toW, toL, Y0, levels: LV.map((y, k) => ({y, yc: (k < 2 ? LV[k + 1] : DECO[0]) - .45, name: 'L' + (k + 1), sub: ["奢侈品 · Ole' 超市 · 正门", '时装 · 咖啡 · 闽南菜', '儿童乐园 · 影城'][k]})),
      halls: [LIFT_HALL], start: 0, title: '万象城 · 直达电梯', note: 'L1 ～ L3 每层停', mats: {door: champ, car: champ, frame: darkM, wall: stoneM, floor: darkM, rail: goldM}});
    // 门头：深色石材横楣 + 金色「直达电梯 LIFT」字 + 上下两道金线（每层）
    const [c, g] = cv(512, 64); g.fillStyle = '#2f2a27'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#e2c88f'; g.font = `bold 34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('直达电梯  ·  LIFT', 256, 34);
    const lsM = new T.MeshBasicMaterial({map: new T.CanvasTexture(c), color: '#ffffff', side: T.DoubleSide}); lsM.map.colorSpace = T.SRGBColorSpace; lsM.userData.toy = true;
    const H = LIFT_HALL, xw = H.x - .03;
    for (const y of LV) {box(darkM, xw - .03, y + 2.62, H.z, .06, .56, 2 * H.hw - .2); for (const dy of [2.6, 3.2]) box(goldM, xw - .05, y + dy, H.z, .04, .04, 2 * H.hw - .2);
      quad(lsM, [[xw - .07, y + 2.7, H.z - 1.6], [xw - .07, y + 2.7, H.z + 1.6], [xw - .07, y + 3.1, H.z + 1.6], [xw - .07, y + 3.1, H.z - 1.6]], [[0, 0], [1, 0], [1, 1], [0, 1]]);}}

  // ---- 楼板（地面 + 下面一层吊顶）：外墙整块，挖中庭、扶梯洞；二楼在门厅上方挖空（挑高门厅）----
  const shape = holes => {const sh = new T.Shape(rrect(0).map(([x, z]) => new T.Vector2(x, -z))); for (const h of holes) sh.holes.push(h); return sh;};
  const ellH = a => {const p = new T.Path(); p.absellipse(a.cx, -a.cz, a.rx, a.rz, 0, Math.PI * 2, true); return p;};
  const rectH = e => {const p = new T.Path(); p.moveTo(e.x0, -e.z0); p.lineTo(e.x0, -e.z1); p.lineTo(e.x1, -e.z1); p.lineTo(e.x1, -e.z0); p.lineTo(e.x0, -e.z0); return p;};
  const slab = (y, holes, m) => {const g = new T.ShapeGeometry(shape(holes), 24); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / 4, p.getZ(k) / 4); g.translate(0, y, 0); put(m, g);};
  slab(LV[0], [], floorM);
  for (const y of [LV[1], LV[2], DECO[0], DECO[1]]) {const holes = () => [...AT.map(ellH), ...E.filter(e => LV[e.k + 1] === y).map(rectH), ...(y === LV[1] ? [rectH(HALL)] : []), ...(y === LV[1] || y === LV[2] ? lift.holes.map(rectH) : [])]; slab(y, holes(), floorM); slab(y - .45, holes(), ceilM);}
  slab(TOP, AT.map(ellH), ceilM);
  // 天窗：钢构玻璃顶，白色放射梁 + 两圈环梁 + 中心圆环；外面一圈灯槽
  for (const a of AT) {const g = new T.ShapeGeometry(new T.Shape(new T.EllipseCurve(a.cx, -a.cz, a.rx, a.rz).getPoints(64)), 24); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, .5, (p.getZ(k) - a.cz + a.rz) / (2 * a.rz)); g.translate(0, TOP + .05, 0); put(skyM, g);
    const NB = a.rx > 10 ? 24 : 16; for (let i = 0; i < NB; i++) {const t = i / NB * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = 1 / Math.sqrt((c / a.rx) ** 2 + (s / a.rz) ** 2), L = r - 1.2;
      box(whiteM, a.cx + c * (1.2 + L / 2), TOP - .55, a.cz + s * (1.2 + L / 2), .28, .55, L, Math.atan2(c, s));}
    for (const f of [.4, .72]) {const b = {cx: a.cx, cz: a.cz, rx: a.rx * f, rz: a.rz * f}; ringSweep(b, TOP, [[-.15, 0], [-.15, -.5], [.15, -.5], [.15, 0]], whiteM, 64);}
    ringSweep({cx: a.cx, cz: a.cz, rx: 1.2, rz: 1.2}, TOP, [[0, 0], [0, -.7], [.25, -.7], [.25, 0]], whiteM, 24);
    ringSweep(a, TOP, [[0, -1.4], [1.6, -1.4], [1.6, 0]], whiteM, 72); ringSweep(a, TOP - 1.41, [[.3, 0], [.55, 0]], coveM, 72);}
  // 外墙（室内这一面）：整圈白墙到吊顶，正门那段一楼开门洞
  {const pts = rrect(0), n = pts.length; for (let k = 0; k < n; k++) {const a = pts[k], b = pts[(k + 1) % n]; if (a[1] > OZ1 - .01 && b[1] > OZ1 - .01) {   // 正面那条直边：分三段
      const xs = [a[0], b[0]].sort((p, q) => q - p); quad(whiteM, [[xs[0], 0, OZ1], [DH[1], 0, OZ1], [DH[1], TOP, OZ1], [xs[0], TOP, OZ1]]); quad(whiteM, [[DH[0], 0, OZ1], [xs[1], 0, OZ1], [xs[1], TOP, OZ1], [DH[0], TOP, OZ1]]);
      quad(whiteM, [[DH[1], LV[1] - .45, OZ1], [DH[0], LV[1] - .45, OZ1], [DH[0], TOP, OZ1], [DH[1], TOP, OZ1]]); continue;}
    quad(whiteM, [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], TOP, b[1]], [a[0], TOP, a[1]]]);}}
  // 正门门厅（挑高两层）：两侧白墙 + 金色竖线条、门外坡道、香槟金门框、门厅拼花 + 地毯、二楼挑空栏杆、金色环形吊灯、门头里侧的 MixC 金字牌
  {const yT = LV[2] - .45, cx = (DH[0] + DH[1]) / 2;
    for (const x of [DH[0], DH[1]]) {quad(whiteM, [[x, LV[0], 46], [x, LV[0], OZ1], [x, yT, OZ1], [x, yT, 46]]); box(whiteM, x, LV[0], 46, 1.4, yT - LV[0], .6);
      for (const z of [48.5, 51, 53.5, 56]) box(goldM, x + (x < cx ? .04 : -.04), LV[0], z, .05, yT - LV[0] - .4, .08); box(goldM, x, LV[0], OZ1, .5, LV[1] - .45 - LV[0], .5);}
    quad(floorM, [[DH[0], dhY(OZ1), OZ1], [DH[1], dhY(OZ1), OZ1], [DH[1], dhY(DH[3]), DH[3]], [DH[0], dhY(DH[3]), DH[3]]], [[DH[0] / 4, OZ1 / 4], [DH[1] / 4, OZ1 / 4], [DH[1] / 4, DH[3] / 4], [DH[0] / 4, DH[3] / 4]]);
    box(darkM, cx, LV[1] - 1.6, OZ1 - .1, DH[1] - DH[0], 1.15, .3); box(goldM, cx, LV[1] - 1.66, OZ1 - .28, DH[1] - DH[0], .08, .08);
    medal(cx, 51.5, LV[0], 5.4);
    flat(vcM, cx - 2.2, cx + 2.2, 56.2, OZ1 - .3, LV[0] + .014, '#7a2a2a'); flat(goldM, cx - 2.3, cx + 2.3, 56.1, 56.2, LV[0] + .015); flat(vcM, cx - 1.6, cx + 1.6, 46.2, 46.4 + 0, LV[0] + .014, '#7a2a2a');
    quad(whiteM, [[DH[0], LV[1] - 1.1, 46], [DH[1], LV[1] - 1.1, 46], [DH[1], LV[1], 46], [DH[0], LV[1], 46]]); quad(glassM, [[DH[0], LV[1], 45.9], [DH[1], LV[1], 45.9], [DH[1], LV[1] + 1.1, 45.9], [DH[0], LV[1] + 1.1, 45.9]]); box(goldM, cx, LV[1] + 1.05, 45.9, DH[1] - DH[0], .08, .1);
    quad(coveM, [[DH[0] + .6, yT - .01, 46.6], [DH[1] - .6, yT - .01, 46.6], [DH[1] - .6, yT - .01, 46.9], [DH[0] + .6, yT - .01, 46.9]]);
    for (const r of [3.2, 2]) {const tg = new T.TorusGeometry(r, .07, 6, 64); tg.rotateX(Math.PI / 2); tg.translate(cx, LV[1] + (r > 3 ? 2.6 : 2.1), 52); put(goldM, tg);}
    for (let i = 0; i < 16; i++) {const a = i / 16 * Math.PI * 2; ico(coveM, cx + Math.cos(a) * 3.2, LV[1] + 2.3, 52 + Math.sin(a) * 3.2, .13, null, 1); cyl(goldM, cx + Math.cos(a) * 3.2, LV[1] + 2.4, 52 + Math.sin(a) * 3.2, .01, .01, yT - LV[1] - 2.4, 3);}
    const uv = PCELL(9); quad(posterM, [[cx + 1.6, LV[1] + 1, OZ1 - .06], [cx - 1.6, LV[1] + 1, OZ1 - .06], [cx - 1.6, LV[1] + 5.2, OZ1 - .06], [cx + 1.6, LV[1] + 5.2, OZ1 - .06]], uv);
    if(mallDetail){
      // 外门上方原有的二层封板。利用原店招图集和同一批金属材质。
      const y=LV[1]-.45, z=OZ1+.18;
      box(vcM,cx,y,z,13,4.85,.17,0,'#3c342f');
      for(const side of [-1,1]){
        for(let i=0;i<18;i++)box(goldM,cx+side*(1.9+.26*i),y+.12,z+.145,.049,4.6,.14);
        box(vcM,cx+side*6.86,.21,61.3,.14,10.52,6.3,0,'#655040');
        for(let j=0;j<6;j++)box(coveM,cx+side*6.775,.24,58.75+j,.048,10.25,.065);
      }
      for(const h of [0,4.74])box(goldM,cx,y+h,z+.13,13,.11,.18);
      quad(posterM,[[cx-1.63,y+.19,z+.13],[cx+1.63,y+.19,z+.13],[cx+1.63,y+4.64,z+.13],[cx-1.63,y+4.64,z+.13]],uv);
    }
    totem(cx - 5, 47.6, 0);}

  // ---- 店面：外圈 + 岛式店铺块 + 上面两层中庭四周一圈（只看得见）----
  const runs = pts => {const n = pts.length, seg = []; for (let i = 0; i < n; i++) {const a = pts[i], b = pts[(i + 1) % n]; seg.push({a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1])});}
    const s0 = Math.max(0, seg.findIndex(s => s.L >= 2)), out = []; let cur = null;
    for (let j = 0; j < n; j++) {const s = seg[(s0 + j) % n]; if (s.L >= 2) {cur = null; out.push({pts: [s.a, s.b], straight: true});} else {if (!cur) {cur = {pts: [s.a], straight: false}; out.push(cur);} cur.pts.push(s.b);}}
    for (const R of out) {const c = [0]; for (let i = 1; i < R.pts.length; i++) c.push(c[i - 1] + Math.hypot(R.pts[i][0] - R.pts[i - 1][0], R.pts[i][1] - R.pts[i - 1][1])); R.L = c[c.length - 1];
      R.at = s => {s = clamp(s, 0, R.L); let i = 0; while (i < c.length - 2 && c[i + 1] < s) i++; const a = R.pts[i], b = R.pts[i + 1], f = (s - c[i]) / ((c[i + 1] - c[i]) || 1); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];};}
    return out;};
  const units = [], cornersW = [];
  const POLYS = [{p: rrect(SH), side: walkable, ring: true}, ...ISL.map((r,i) => ({p: rbox(r, 1.2), side: (x,z)=>walkable(x,z,2), couture:i===2||i===4}))];
  const LEVELS = [0, 1, 2].map(k => ({k, y0: LV[k], y1: (k < 2 ? LV[k + 1] : DECO[0]) - .45, polys: display && k<2 ? POLYS.filter(p=>!p.couture) : POLYS}));
  for (const [j, y] of DECO.entries()) LEVELS.push({k: 3 + j, y0: y, y1: (j ? TOP : DECO[1] - .45), polys: AT.map(a => ({p: ellPts(a, 7, 120), side: (x, z) => inAt(x, z, 7)}))});
  for (const Lv of LEVELS) Lv.polys.forEach(P => runs(P.p).forEach(R => {const nu = R.straight ? Math.max(1, Math.round(R.L / 8)) : R.L < 6 ? 0 : Math.max(1, Math.round(R.L / 8));
    if (!nu) {cornersW.push({R, y0: Lv.y0, y1: Lv.y1}); return;}
    const ul = R.L / nu; for (let u = 0; u < nu; u++) {const s0 = u * ul, m = R.at(s0 + ul / 2), pm = R.at(s0 + ul / 2 + .3), tl = Math.hypot(pm[0] - m[0], pm[1] - m[1]) || 1; let nx = -(pm[1] - m[1]) / tl, nz = (pm[0] - m[0]) / tl;
      if (!P.side(m[0] + nx * .8, m[1] + nz * .8)) {nx = -nx; nz = -nz;}
      const a = R.at(s0), b = R.at(s0 + ul), straight = R.straight || Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - ul) < .05;
      units.push({k: Lv.k, y0: Lv.y0, y1: Lv.y1, yg: Lv.y1 - (Lv.k === 0 ? 1.3 : .95), ring: !!P.ring, R, u, s0, ul, nx, nz, m, straight, sign: -1, cellI: 0, lift: !!P.ring && Lv.k < 3 && Math.hypot(m[0] - LIFT_HALL.x, m[1] - LIFT_HALL.z) < .5});}}));   // 一楼深色石材门头高一点
  const hallK = q => q.k <= 1 && q.ring;   // 一二楼外圈正面挨着挑高门厅的那几间
  const doorU = q => hallK(q) && [0, .25, .5, .75, 1].some(f => inDH(...q.R.at(q.s0 + q.ul * f)) || Math.abs(q.R.at(q.s0 + q.ul * f)[0] - (DH[0] + DH[1]) / 2) < 10 && q.m[1] > 40);
  // 能走进去的店：挑铺位
  for (const S of MIXC_SHOPS) {let best = null, bd = 1e9;
    for (const q of units) {if (q.k !== S.k || !q.ring || !q.R.straight || q.walk || q.lift || q.sign !== -1 || doorU(q)) continue;
      const grp = [q]; if (S.n === 2) {const q2 = units.find(o => o.R === q.R && o.k === q.k && o.u === q.u + 1); if (!q2 || q2.walk || q2.lift || doorU(q2)) continue; grp.push(q2);}
      const c = q.R.at(q.s0 + q.ul * S.n / 2), d = Math.hypot(c[0] - S.x, c[1] - S.z); if (d < bd) {bd = d; best = grp;}}
    if (!best) {console.warn('万象城：没挑到铺位', S.id); continue;}
    const q = best[0], a = q.R.at(q.s0), b = q.R.at(q.s0 + q.ul * S.n), L = q.ul * S.n, c = q.R.at(q.s0 + L / 2);
    const w = {id: S.id, spec: S, k: S.k, mx: c[0], mz: c[1], tx: (b[0] - a[0]) / L, tz: (b[1] - a[1]) / L, nx: q.nx, nz: q.nz, hw: L / 2, D: 10.4, dh: S.n === 2 ? 3 : 1.5, y0: q.y0, y1: q.y1, yg: q.yg, blk: []};
    best.forEach((o, i) => {o.walk = w; o.walkI = i;}); WALK.push(w);}
  if (display) for (let k=0;k<2;k++){
    const spec={id:'mx_gallery_'+k,name:k?'路易威登 · 成衣':'路易威登 · 鞋履',kind:k?'cloth':'sport2',col:['#7b5038','#fff6db']};
    WALK.push({id:spec.id,spec,k,mx:30.5,mz:10,tx:1,tz:0,nx:0,nz:1,hw:5.5,D:10.4,dh:1.94,y0:LV[k],y1:LV[k]+5.35,yg:LV[k]+4.15,blk:[],couture:true});
  }
  const gallery = renew && mallDetail ? promenade(T, 'mixc', {put, vcM, trim: goldM, coveM}, LV, E, WALK) : null;
  let gi = 0; for (const q of units) if (!q.walk && !q.lift) {const pool = q.k === 0 ? LUX : UP, r = (gi * 7 + q.k * 5 + Math.floor(gi / pool.length)) % pool.length; gi++; q.sign = (q.k === 0 ? 0 : LUX.length) + r; q.cellI = pool[r][1];}
  // 每间铺位：店内图（橱窗后 0.45 米）、橱窗玻璃、门头招牌、壁柱、竖框、门头下沿（一楼金色，楼上灯带）、踢脚；走廊地面深色石材镶边 + 金线、走廊天花灯槽
  if (gallery) for (const q of units) if (q.k < 3 && q.R.straight && !doorU(q) && !q.walk && !q.lift)
    gallery.windowBay(...q.m,q.nx,q.nz,q.y0,q.yg-q.y0,q.ul,q.cellI,q.u+q.k);
  const TU = .25, TV = .25, IN = .002;
  const inHall = (q, x, z) => hallK(q) && inDH(x, z);
  for (const q of units) {const {R, s0, ul, nx, nz, y0, y1, yg} = q, tx = -nz, tz = nx, lux = q.k === 0, fM = lux ? goldM : frameM;
    if (!(q.walk && q.walkI === 1) && !inHall(q, ...R.at(s0))) {const p = R.at(s0); box(lux ? goldM : whiteM, p[0] + nx * .1, y0, p[1] + nz * .1, lux ? .3 : .42, y1 - y0, .32, Math.atan2(-tz, tx));}   // 壁柱（每间起点一根；一楼香槟金）
    const NP = q.straight && !doorU(q) ? 1 : Math.max(2, Math.ceil(ul / (doorU(q) ? .6 : 1.2)));
    const p0 = R.at(s0), p1 = R.at(s0 + ul), flip = ((p1[0] - p0[0]) * nz + (p1[1] - p0[1]) * -nx) < 0;
    const col = q.cellI % 4, rowI = Math.floor(q.cellI / 4), u0 = col * TU, v0 = 1 - (rowI + 1) * TV, vt = Math.min(1, (yg - y0) / 4.5) * TV, sv0 = 1 - (q.sign + 1) / NROW, sv1 = 1 - q.sign / NROW;
    const off = (p, d) => [p[0] - nx * d, p[1] - nz * d];
    for (let j = 0; j < NP; j++) {const f0 = j / NP, f1 = (j + 1) / NP, a = R.at(s0 + ul * f0), b = R.at(s0 + ul * f1);
      if (inHall(q, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue;   // 挑高门厅这段空着
      if (q.k < 3) {const F0 = off(a, -1.3), F1 = off(b, -1.3), G0 = off(a, -1.62), G1 = off(b, -1.62), H0 = off(a, -1.7), H1 = off(b, -1.7), C0 = off(a, -2.1), C1 = off(b, -2.1), D0 = off(a, -2.4), D1 = off(b, -2.4);
        quad(darkM, [[F0[0], y0 + .008, F0[1]], [F1[0], y0 + .008, F1[1]], [G1[0], y0 + .008, G1[1]], [G0[0], y0 + .008, G0[1]]]); quad(goldM, [[G0[0], y0 + .009, G0[1]], [G1[0], y0 + .009, G1[1]], [H1[0], y0 + .009, H1[1]], [H0[0], y0 + .009, H0[1]]]);
        quad(coveM, [[C0[0], y1 - .012, C0[1]], [C1[0], y1 - .012, C1[1]], [D1[0], y1 - .012, D1[1]], [D0[0], y1 - .012, D0[1]]]);}
      if (q.walk || q.lift) continue;   // 电梯厅的墙和门由 lift.js 画
      const fa = flip ? 1 - f0 : f0, fb = flip ? 1 - f1 : f1, A = off(a, .45), B = off(b, .45), A2 = off(a, .02), B2 = off(b, .02), A3 = off(a, -.08), B3 = off(b, -.08), A4 = off(a, -.1), B4 = off(b, -.1);
      quad(inM, [[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], yg, B[1]], [A[0], yg, A[1]]], [[u0 + IN + fa * (TU - 2 * IN), v0 + IN], [u0 + IN + fb * (TU - 2 * IN), v0 + IN], [u0 + IN + fb * (TU - 2 * IN), v0 + vt - IN], [u0 + IN + fa * (TU - 2 * IN), v0 + vt - IN]]);
      if(mallDetail)reveal(quad,A3,B3,y0,yg,goldM,coveM);
      quad(shopGlassM, [[A2[0], y0, A2[1]], [B2[0], y0, B2[1]], [B2[0], yg, B2[1]], [A2[0], yg, A2[1]]]);
      quad(signM, [[A3[0], yg, A3[1]], [B3[0], yg, B3[1]], [B3[0], y1, B3[1]], [A3[0], y1, A3[1]]], [[fa, sv0 + .0005], [fb, sv0 + .0005], [fb, sv1 - .0005], [fa, sv1 - .0005]]);
      if (lux) quad(goldM, [[A4[0], yg - .14, A4[1]], [B4[0], yg - .14, B4[1]], [B4[0], yg, B4[1]], [A4[0], yg, A4[1]]]); else quad(ledM, [[A4[0], yg - .07, A4[1]], [B4[0], yg - .07, B4[1]], [B4[0], yg - .02, B4[1]], [A4[0], yg - .02, A4[1]]]);
      quad(fM, [[A4[0], y0, A4[1]], [B4[0], y0, B4[1]], [B4[0], y0 + .12, B4[1]], [A4[0], y0 + .12, A4[1]]]);}
    if (q.walk || q.lift) continue;
    const nm = Math.max(2, Math.round(ul / (lux ? 2.7 : 2.2))); for (let j = 1; j < nm; j++) {const p = R.at(s0 + ul * j / nm); if (inHall(q, ...p)) continue; const hw2 = lux ? .05 : .035, c0 = [p[0] + nx * .04 - tx * hw2, p[1] + nz * .04 - tz * hw2], c1 = [p[0] + nx * .04 + tx * hw2, p[1] + nz * .04 + tz * hw2];
      quad(fM, [[c0[0], y0, c0[1]], [c1[0], y0, c1[1]], [c1[0], yg, c1[1]], [c0[0], yg, c0[1]]]);}}
  for (const C of cornersW) wallStrip(C.R.pts, C.y0, C.y1, whiteM, false);

  // ---- 能走进去的店：门面 + 店里 ----
  for (const w of WALK) {const S = w.spec, y0 = LV[w.k], Hc = w.y1 - w.y0, Hg = w.yg - w.y0, hw = w.hw, D = w.D, ry = Math.atan2(-w.tz, w.tx);
    const P = (u, v) => [w.mx + w.tx * u - w.nx * v, w.mz + w.tz * u - w.nz * v];
    const q = (m, pts, uv, c) => quad(m, pts.map(([u, v, y]) => {const [x, z] = P(u, v); return [x, y0 + y, z];}), uv, c);
    const b = (m, u, v, wu, h, dv, yb, c, rx = 0) => {const [x, z] = P(u, v); return box(m, x, y0 + yb, z, wu, h, dv, ry, c, rx);};
    const cy = (m, u, v, r0, r1, h, yb, seg, c) => {const [x, z] = P(u, v); cyl(m, x, y0 + yb, z, r0, r1, h, seg, c);};
    const ic = (m, u, v, r, y, c, det = 0) => {const [x, z] = P(u, v); ico(m, x, y0 + y, z, r, c, det);};
    const blk = (u, v, wu, dv) => w.blk.push([u - wu / 2 - .25, u + wu / 2 + .25, v - dv / 2 - .25, v + dv / 2 + .25]);
    const fr = w.k === 0 ? goldM : frameM, pal = {market: ['#e8e4dc', '#f6f4ee', '#1d5c3a'], cafe: ['#a87a50', '#efe4d4', '#3e2f25'], cinema: ['#3a2a4a', '#2a2238', '#151020'], kids: ['#9fd6ef', '#fff3dc', '#ffb347'], cloth: ['#e6dccb', '#f7f1e6', '#2f2a27'], food: ['#c9a27a', '#f4e9d8', '#7e1d17']}[S.kind] || (SHOPKIT.pal && SHOPKIT.pal[S.kind]) || ['#efe8dc', '#f8f4ec', S.col[0]];
    // 门面：招牌、门洞两边橱窗玻璃、门框、灯带
    const row = WROW + MIXC_SHOPS.indexOf(S), sv0 = 1 - (row + 1) / NROW, sv1 = 1 - row / NROW, fl = (w.tx * w.nz - w.tz * w.nx) < 0;   // 站走廊看过去招牌字要正
    if(!w.couture) q(signM, [[-hw, -.08, Hg], [hw, -.08, Hg], [hw, -.08, Hc], [-hw, -.08, Hc]], fl ? [[1, sv0], [0, sv0], [0, sv1], [1, sv1]] : [[0, sv0], [1, sv0], [1, sv1], [0, sv1]]);
    q(ledM, [[-hw, -.1, Hg - .07], [hw, -.1, Hg - .07], [hw, -.1, Hg - .02], [-hw, -.1, Hg - .02]]);
    for (const s of [-1, 1]) {
      // 精品店按窗挺分片，避免自动包柱覆盖弧廊的入口与字牌。
      const mullions=w.couture ? [w.dh,(hw+w.dh)/2,hw-.2] : [w.dh,hw-.2];
      for(let i=1;i<mullions.length;i++){
        const l=s*mullions[i-1], r=s*mullions[i];
        q(shopGlassM, [[l,.02,0],[r,.02,0],[r,.02,Hg],[l,.02,Hg]]);
      }
      b(fr, s * w.dh, 0, .1, Hg, .14, 0); b(fr, s * (w.dh + (hw - w.dh) / 2), 0, .07, Hg, .1, 0);}
    if(!w.couture) b(fr, 0, 0, 2 * hw, .12, .1, 0); b(fr, 0, 0, 2 * w.dh, .1, .14, Hg - .1);
    // 壳子：地面、两侧墙、后墙（主题色）、吊顶（筒灯）+ 两条灯带
    q(vcM, [[-hw + .05, 0, .01], [hw - .05, 0, .01], [hw - .05, D, .01], [-hw + .05, D, .01]], UV1, pal[0]);
    for (const s of [-1, 1]) q(vcM, [[s * (hw - .05), .02, 0], [s * (hw - .05), D, 0], [s * (hw - .05), D, Hc], [s * (hw - .05), .02, Hc]], UV1, pal[1]);
    q(vcM, [[-hw, D, 0], [hw, D, 0], [hw, D, Hc], [-hw, D, Hc]], UV1, pal[2]);
    q(ceilM, [[-hw, 0, Hc - .03], [hw, 0, Hc - .03], [hw, D, Hc - .03], [-hw, D, Hc - .03]], [[0, 0], [hw / 2, 0], [hw / 2, D / 4], [0, D / 4]]);
    for (const v of [2.6, D - 2.6]) q(ledM, [[-hw + 1, v - .1, Hc - .06], [hw - 1, v - .1, Hc - .06], [hw - 1, v + .1, Hc - .06], [-hw + 1, v + .1, Hc - .06]]);
    const poster = (cell, u, v, wu, y, h, side = 0) => {const uv = PCELL(cell); if (!side) q(posterM, [[u - wu / 2, v, y], [u + wu / 2, v, y], [u + wu / 2, v, y + h], [u - wu / 2, v, y + h]], fl ? [uv[1], uv[0], uv[3], uv[2]] : uv);
      else {const x = side * (hw - .08), uvs = (side > 0) === fl ? uv : [uv[1], uv[0], uv[3], uv[2]]; q(posterM, [[x, v - wu / 2, y], [x, v + wu / 2, y], [x, v + wu / 2, y + h], [x, v - wu / 2, y + h]], uvs);}};
    const PROD = ['#e94b3c', '#f2b134', '#4caf50', '#3d7cc9', '#f4f1ea', '#8e5cc4', '#ff8a3d', '#2f8f83', '#d94f87', '#f7d046'];
    retailAccents({T,S,ctx,BASE,y0,hw,D,Hc,w,P,blk,host:inner});
    if (wearStore({T,S,ctx,BASE,y0,hw,D,Hc,w,P,blk,host:inner})) continue;
    if (S.kind === 'market') {   // Ole'：三排货架、后面冷柜、门口水果台、收银台
      for (const u of [-5, -1.5, 2]) {b(vcM, u, 6.4, .9, 1.75, 5.2, 0, '#f1f1ee'); for (let l = 0; l < 4; l++) for (const s of [-1, 1]) b(vcM, u + s * .47, 6.4, .06, .26, 5, .2 + l * .4, pick(PROD)); blk(u, 6.4, .9, 5.2);}
      b(vcM, 0, D - .5, 2 * hw - 1.5, 2.1, .9, 0, '#dfeff5'); q(ledM, [[-hw + 1, D - .96, 1.9], [hw - 1, D - .96, 1.9], [hw - 1, D - .96, 1.98], [-hw + 1, D - .96, 1.98]]); blk(0, D - .5, 2 * hw - 1.5, .9);
      for (let i = 0; i < 9; i++) b(vcM, -hw + 1.6 + i * (2 * hw - 3.2) / 8, D - .97, .9, 1.3, .02, .5, pick(PROD));
      poster(6, 0, D - .04, 3, 2.6, 2.2);
      b(vcM, 5.6, 2.4, 2.6, .85, 1.6, 0, '#8b5a2b'); for (let i = 0; i < 28; i++) ic(vcM, 5.6 + (rnd() - .5) * 2.3, 2.4 + (rnd() - .5) * 1.3, .14, .95 + rnd() * .1, pick(['#e94b3c', '#f2b134', '#7cc242', '#ff8a3d', '#ffe14d'])); blk(5.6, 2.4, 2.6, 1.6);
      for (const v of [1.8, 3.6]) {b(vcM, -6, v, 1.8, 1, .7, 0, '#f0f0f0'); b(frameM, -6.4, v, .4, .35, .3, 1); blk(-6, v, 1.8, .7);}
    } else if (S.kind === 'cafe') {   // 咖啡：吧台、咖啡机、菜单板、三张小圆桌
      b(vcM, -.6, D - 2.2, 5.2, 1.05, .75, 0, '#6b4a32'); b(steelM, -.6, D - 2.2, 5.3, .05, .85, 1.05); b(steelM, -1.8, D - 2.2, .8, .5, .5, 1.1); b(vcM, 1.2, D - 2.2, .9, .4, .5, 1.1, '#f4efe6'); blk(-.6, D - 2.2, 5.2, .75);
      b(vcM, 0, D - .5, 2 * hw - .6, .06, .4, 2, '#5a3b26'); b(vcM, 0, D - .5, 2 * hw - .6, .06, .4, 1.3, '#5a3b26'); poster(3, -.6, D - .04, 2, 2.4, 2.4);
      for (const [u, v] of [[-2.2, 2.4], [2.2, 2.4], [1.9, 5.6]]) {cy(vcM, u, v, .05, .05, .72, 0, 6, '#2a2b2f'); cy(vcM, u, v, .45, .45, .04, .72, 16, '#f4efe6'); for (const s of [-1, 1]) {b(vcM, u + s * .75, v, .42, .45, .42, 0, '#b07a4a'); b(vcM, u + s * .95, v, .05, .5, .42, .45, '#b07a4a');} ic(ledM, u, v, .18, Hc - 1.3, null, 1); blk(u, v, 1.9, .9);}
    } else if (S.kind === 'cinema') {   // 影城入口：售票台、检票口、海报、爆米花
      b(vcM, -3.8, D - 3, 4.6, 1.1, .8, 0, '#7a1f2b'); b(vcM, -3.8, D - 3, 4.7, .05, .9, 1.1, '#e8c46a'); blk(-3.8, D - 3, 4.6, .8);
      q(vcM, [[2, D - .03, 0], [6, D - .03, 0], [6, D - .03, 3], [2, D - .03, 3]], UV1, '#050407'); poster(7, 4, D - .05, 3, 3.1, 1.6);
      for (const u of [1.6, 3.2, 4.8, 6.4]) {cy(steelM, u, D - 2, .05, .05, 1, 0, 8); cy(steelM, u, D - 2, .2, .2, .04, 0, 12);} b(vcM, 4, D - 2, 4.8, .06, .06, .88, '#b01c2e');
      for (const [s, cells] of [[-1, [0, 1, 2]], [1, [2, 0, 1]]]) cells.forEach((c, i) => {poster(c, 0, 1.8 + i * 2.2, 1.5, 1.1, 2.25, s); q(ledM, [[s * (hw - .07), 1.8 + i * 2.2 - .85, 3.45], [s * (hw - .07), 1.8 + i * 2.2 + .85, 3.45], [s * (hw - .07), 1.8 + i * 2.2 + .85, 3.5], [s * (hw - .07), 1.8 + i * 2.2 - .85, 3.5]]);});
      b(vcM, 5.3, 2.6, 1.4, 1.1, .8, 0, '#d8262f'); b(vcM, 5.3, 2.6, 1.4, .5, .8, 1.1, '#fff6d8'); for (let i = 0; i < 8; i++) ic(vcM, 5.3 + (rnd() - .5) * 1.1, 2.6 + (rnd() - .5) * .6, .12, 1.62, '#ffe27a'); blk(5.3, 2.6, 1.4, .8);
      for (const v of [4.5, 6.5]) {b(vcM, -1.2, v, 2.4, .45, .6, 0, '#4a3a6a'); blk(-1.2, v, 2.4, .6);}
    } else if (S.kind === 'kids') {   // 儿童乐园：海洋球池、滑梯、软积木、彩虹壁画
      const KC = ['#ff5a5a', '#ffa64d', '#ffe14d', '#5ad16b', '#4da6ff', '#9a6bff', '#ff7aa2'];
      for (const [du, dv, wu, dv2] of [[0, -2, 4.4, .3], [0, 2, 4.4, .3], [-2.05, 0, .3, 4], [2.05, 0, .3, 4]]) b(vcM, -4 + du, 6 + dv, wu, .6, dv2, 0, '#ff7aa2');
      q(vcM, [[-6, 4.1, .05], [-2, 4.1, .05], [-2, 7.9, .05], [-6, 7.9, .05]], UV1, '#4da6ff'); for (let i = 0; i < 40; i++) ic(vcM, -4 + (rnd() - .5) * 3.6, 6 + (rnd() - .5) * 3.6, .17, .2 + rnd() * .3, pick(KC)); blk(-4, 6, 4.4, 4.4);
      b(vcM, 4, 7.6, 2.2, 1.8, 2.2, 0, '#4da6ff'); b(vcM, 4, 7.6, 2.4, .12, 2.4, 1.8, '#ffe14d'); for (const s of [-1, 1]) cy(vcM, 4 + s * 1, 7.6 - 1, .06, .06, 2.6, 0, 6, '#ff5a5a');
      {const [x, z] = P(4, 5.4); const g = new T.BoxGeometry(1.1, .12, 3.6).toNonIndexed(); g.rotateX(-.5); g.rotateY(ry); g.translate(x, y0 + 1, z); paint(g, '#ff5a5a'); put(vcM, g);} blk(4, 6.6, 2.4, 4.6);
      for (let i = 0; i < 7; i++) b(vcM, -1.5 + (i % 4) * 1.1, 8.9 + Math.floor(i / 4) * .9, .8, .8 - (i % 2) * .3, .8, 0, KC[i]);
      blk(0, 9.3, 4.6, 1.8); poster(5, 0, D - .04, 2 * hw - 3, .6, 4.2);
    } else if (S.kind === 'cloth') {   // 服饰：两侧挂衣架、中岛、模特、试衣镜
      for (const s of [-1, 1]) {const u = s * (hw - .7); b(steelM, u, 5.4, .05, .05, 7.2, 1.55); for (const v of [1.9, 8.9]) cy(steelM, u, v, .03, .03, 1.6, 0, 6); for (let i = 0; i < 16; i++) b(vcM, u, 2.1 + i * .43, .5, .95 - rnd() * .2, .06, .6, pick(['#e8e2d6', '#3d4a5a', '#a35a4a', '#d9c4a8', '#2a2b2f', '#7a8b6a', '#c9a35a'])); blk(u, 5.4, .8, 7.4);}
      for (const u of [-2.2, 2.2]) {b(vcM, u, 4.8, 1.6, .85, 1, 0, '#b07a4a'); for (let i = 0; i < 4; i++) b(vcM, u - .55 + i * .37, 4.8, .3, .12 + rnd() * .1, .5, .85, pick(['#f4efe6', '#3d4a5a', '#c98d5e', '#a35a4a'])); blk(u, 4.8, 1.6, 1);}
      for (const u of [-5.5, -4.2, 5]) {cy(vcM, u, 1.3, .2, .25, .05, 0, 10, '#2a2b2f'); cy(vcM, u, 1.3, .02, .02, .8, 0, 4, '#2a2b2f'); cy(vcM, u, 1.3, .17, .3, .9, .8, 10, pick(['#e8e2d6', '#a35a4a', '#3d4a5a'])); ic(vcM, u, 1.3, .13, 1.95, '#f1ece4', 1); blk(u, 1.3, .6, .6);}
      q(steelM, [[-1.5, D - .05, .15], [1.5, D - .05, .15], [1.5, D - .05, 2.6], [-1.5, D - .05, 2.6]]); b(vcM, 4.5, D - 1.4, 2, 1, .7, 0, '#2a2b2f'); blk(4.5, D - 1.4, 2, .7);
    } else if (S.kind === 'food') {   // 闽南菜馆：四张方桌、档口、菜单、红灯笼
      for (const [u, v] of [[-1.8, 2.6], [1.8, 2.6], [-1.8, 5.6], [1.8, 5.6]]) {b(vcM, u, v, .9, .75, .9, 0, '#6b4a32'); b(vcM, u, v, .95, .04, .95, .75, '#8b5a3a'); for (const [du, dv] of [[-.7, 0], [.7, 0], [0, -.7], [0, .7]]) cy(vcM, u + du, v + dv, .18, .18, .45, 0, 8, '#7e1d17'); blk(u, v, 1.6, 1.6);}
      b(vcM, 0, D - 1.6, 6.4, 1.05, .7, 0, '#7e1d17'); b(steelM, 0, D - 1.6, 6.5, .05, .8, 1.05); blk(0, D - 1.6, 6.4, .7); poster(4, 0, D - .04, 2.2, 2.1, 2.8);
      for (const u of [-2.5, 0, 2.5]) for (const v of [2.6, 5.6]) ic(lampM, u, v, .28, Hc - 1.1, null, 1);
    } else if (SHOPKIT[S.kind]) SHOPKIT[S.kind]({T, S, ctx, BASE, y0, hw, D, Hc, w, P, blk, host: inner});   // 地编 12-12：新三家
    if (SHOPKIT['mx_' + S.kind]) try {SHOPKIT['mx_' + S.kind]({T, S, ctx, BASE, y0, hw, D, Hc, w, P, blk, host: inner});} catch (e) {console.warn('万象城补满', S.id, e);}   // 原 6 家：原摆法之后补满（不删原来的）
  }


  // ---- 中庭边：每层楼板边一圈白色流线弧形挡板（圆角、约 1 米厚）+ 底下灯槽 + 玻璃栏杆 + 金色扶手；楼下天花两圈暗藏灯槽 ----
  const FASCIA = [[0, 0], [-.2, -.1], [-.3, -.36], [-.3, -.66], [-.2, -.92], [0, -1.02], [.5, -1.02]];
  for (const y of [LV[1], LV[2], DECO[0], DECO[1]]) for (const a of AT) {ringSweep(a, y, FASCIA, whiteM, 60); ringSweep(a, y - 1.03, [[.05, 0], [.3, 0]], coveM);
    if(mallDetail){
      ringSweep(a,y,[[-.318,-.38],[-.318,-.47]],goldM,60);
      ringSweep(a,y,[[-.317,-.56],[-.317,-.59]],coveM,60);
      for(let i=0;i<40;i++){
        const t=i*Math.PI/20;
        box(goldM,a.cx+(a.rx+.05)*Math.cos(t),y,a.cz+(a.rz+.05)*Math.sin(t),.036,1.05,.036,-t);
      }
    }
    ringSweep(a, y, [[.05, 0], [.05, 1.05]], glassM); ringSweep(a, y + 1.05, [[0, 0], [0, .07], [.14, .07], [.14, 0]], goldM, 64);
    for (const m of [1.3, 2.4]) ringSweep(a, y - .46, [[m, 0], [m + .22, 0]], coveM);}
  // ---- 扶梯：玻璃侧板 + 银色扶手、底下白色包板、梯身台阶会走；扶梯洞玻璃栏杆 + 金色扶手 ----
  const ESTEPS = [];
  for (const e of E) {const y0 = LV[e.k], y1 = LV[e.k + 1];
    for (const x of [e.x0, e.x1]) {wallStrip([[x, e.z0], [x, e.z1]], y1, y1 + 1.05, glassM, false); wallStrip([[x, e.z0], [x, e.z1]], y1 - 1.02, y1, whiteM, false); box(goldM, x, y1 + 1.05, (e.z0 + e.z1) / 2, .12, .07, e.z1 - e.z0);}
    wallStrip([[e.x0, e.z0], [e.x1, e.z0]], y1, y1 + 1.05, glassM, false); wallStrip([[e.x0, e.z0], [e.x1, e.z0]], y1 - 1.02, y1, whiteM, false); box(goldM, (e.x0 + e.x1) / 2, y1 + 1.05, e.z0, e.x1 - e.x0, .07, .12);
    const dz = e.z1 - e.z0, dy = y1 - y0, len = Math.hypot(dz, dy), ang = Math.atan2(dy, dz);
    [[e.x0 + .15, e.x0 + 1.65], [e.x1 - 1.65, e.x1 - .15]].forEach(([a, b], li) => {const n = Math.ceil(len / .4), sz = dz / n, sy = dy / n, pos = [], uv = [];
      const qd = (p, t) => {for (const i of [0, 1, 2, 0, 2, 3]) {pos.push(...p[i]); uv.push(...t[i]);}};
      for (let k = -1; k <= n; k++) {const yt = Math.min(y1, y0 + (k + 1) * sy), za = e.z0 + k * sz, zb = za + sz; qd([[a, yt, za], [b, yt, za], [b, yt, zb], [a, yt, zb]], UV1); qd([[a, yt - sy, za], [b, yt - sy, za], [b, yt, za], [a, yt, za]], [[0, 0], [1, 0], [1, .3], [0, .3]]);}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.applyMatrix4(BASE);
      const m = new T.Mesh(g, stepM); m.frustumCulled = false; inner.add(m); ESTEPS.push({m, dir: li === e.up ? 1 : -1, sz, sy});
      const cz = (e.z0 + e.z1) / 2, cyy = (y0 + y1) / 2;
      for (const x of [a - .08, b + .08]) {box(glassM, x, cyy + .13, cz, .03, .95, len, 0, null, -ang); box(silverM, x, cyy + 1.06, cz, .1, .08, len + .6, 0, null, -ang); box(ledM, x, cyy + .12, cz, .05, .04, len, 0, null, -ang);}
      box(whiteM, (a + b) / 2, cyy - 1.15, cz, b - a + .45, 1.1, len, 0, null, -ang);});   // 底下白色包板
    box(silverM, (e.x0 + e.x1) / 2, (y0 + y1) / 2 - .15, (e.z0 + e.z1) / 2, .3, 1.1, len, 0, null, -ang);}

  // ---- 中庭装饰 ----
  // 地面圆形拼花
  medal(AT[0].cx, AT[0].cz, LV[0], 10); if(!display) medal(AT[1].cx, AT[1].cz, LV[0], 6.3);
  // 主中庭：大圣诞树（12 月）——白石台座 + 金边 + 四层树冠 + 彩球 + 顶上金星 + 礼物盒
  if(!renew){const a = AT[0], y0 = LV[0]; cyl(whiteM, a.cx, y0, a.cz, 5.1, 5.3, .55, 48); cyl(goldM, a.cx, y0 + .55, a.cz, 5.12, 5.12, .05, 48); cyl(ledM, a.cx, y0 + .02, a.cz, 5.35, 5.35, .06, 48);
    cyl(vcM, a.cx, y0 + .55, a.cz, .5, .6, 1.6, 10, '#5a3b26');
    const tiers = [[4.6, 6, 1.6], [3.7, 5, 5.2], [2.7, 4.4, 8.4], [1.6, 3.6, 11.2]];
    if(mallDetail){
      evergreen(T,a.cx,y0+1.32,a.cz,4.64,13.47,(g,c)=>put(vcM,paint(g,c)));
      for(let k=0;k<198;k++){
        const v=k/198,ang=v*Math.PI*17,r=4.65*(1-v*.94);
        ico(k%5?ledM:goldM,a.cx+Math.sin(ang)*r,y0+1.48+v*12.75,a.cz+Math.cos(ang)*r,k%5?.074:.165,null,0);
      }
    }else for (const [r, h, yb] of tiers) {const g = new T.ConeGeometry(r, h, 20, 1, true).toNonIndexed(); g.translate(a.cx, y0 + yb + h / 2, a.cz); paint(g, '#1f6b3a'); put(vcM, g);}
    for (let i = 0; i < 70; i++) {const t = rnd(), tr = tiers[Math.floor(t * 4)], f = rnd(), r = tr[0] * (1 - f) + .1, ang = rnd() * Math.PI * 2; ico(i % 3 ? vcM : ledM, a.cx + Math.cos(ang) * r, y0 + tr[2] + f * tr[1] * .95, a.cz + Math.sin(ang) * r, .2, i % 3 ? pick(['#d8262f', '#e8c46a', '#f4f4f4', '#c9a865']) : null);}
    {const g = new T.OctahedronGeometry(1); g.scale(1, 1.2, .35); g.translate(a.cx, y0 + 15.6, a.cz); put(ledM, g);}
    for (let i = 0; i < 10; i++) {const ang = i / 10 * Math.PI * 2 + .3, r = 3.9 + rnd() * .6, s = .45 + rnd() * .45;
      const x=a.cx+Math.cos(ang)*r,z=a.cz+Math.sin(ang)*r,color=pick(['#d8262f','#e8c46a','#f4f4f4','#2f8f83','#c9a865']);
      if(mallDetail)parcel(box,vcM,x,y0+.6,z,s,ang,color);
      else box(vcM,x,y0+.55,z,s,s,s,ang,color);
    }}
  // 正门中庭：圆形花池（白石 + 金边）+ 一棵造型树
  if(!display){const a = AT[1], y0 = LV[0]; cyl(whiteM, a.cx, y0, a.cz, 3, 3.1, .5, 32); cyl(goldM, a.cx, y0 + .5, a.cz, 3.02, 3.02, .05, 32); cyl(vcM, a.cx, y0 + .5, a.cz, 2.8, 2.8, .1, 32, '#4a7a3a'); for (let i = 0; i < 7; i++) {const ang = i / 7 * Math.PI * 2; if(mallDetail){
    const x=a.cx+Math.cos(ang)*1.73,z=a.cz+Math.sin(ang)*1.73;
    put(vcM,paint(leaves(T,x,y0+.6,z,.8,18),i%2?'#336246':'#577a44'));
    for(let k=0;k<6;k++)ico(vcM,x+.43*Math.sin(k*1.047),y0+1.12+.15*(k%3),z+.43*Math.cos(k*1.047),.105,k%2?'#e7d6b3':'#b66466');
  }else ico(vcM, a.cx + Math.cos(ang) * 1.6, y0 + 1.3, a.cz + Math.sin(ang) * 1.6, .8, '#3f7a3a', 1);} cyl(vcM, a.cx, y0 + .5, a.cz, .15, .2, 3, 6, '#6b4a32'); if(mallDetail){
      for(let j=0;j<4;j++)put(vcM,paint(leaves(T,a.cx,y0+2.12+j*.38,a.cz,1.8-.17*j,30),['#3c6042','#496f48','#5a8045','#66874f'][j]));
    }else ico(vcM, a.cx, y0 + 4, a.cz, 1.6, '#4f8a42', 1);}
  // 中庭中央吊的艺术装置：一串上大下小的金色、白色圆环（倒锥形）+ 环下挂水滴吊饰，每个中庭一组，慢慢转
  const MOBS = [];
  {const outer = new T.Group(); outer.matrixAutoUpdate = false; outer.matrix.copy(BASE); inner.add(outer);
    const pearlM = MS({color: '#ffffff', roughness: .15, metalness: .1, emissive: '#fff4e2', emissiveIntensity: .9}, .6);
    const mm = new T.Matrix4(), Q = new T.Quaternion(), dg = new T.IcosahedronGeometry(1, 1); dg.scale(.16, .34, .16); const cg = new T.CylinderGeometry(.008, .008, 1, 3);
    for (const [a, rings] of [[AT[0], [[8.4, 27.2], [7, 26.1], [5.7, 25], [4.5, 23.9], [3.4, 22.8], [2.4, 21.7]]], [AT[1], [[4.6, 26.6], [3.4, 25.4], [2.2, 24.2]]]]) {
      const G = new T.Group(); G.position.set(a.cx, 0, a.cz); outer.add(G); MOBS.push(G); const drops = [[], []], cab = [];
      rings.forEach(([r, y], i) => {const tg = new T.TorusGeometry(r, .1, 6, 72); tg.rotateX(Math.PI / 2); tg.translate(0, y, 0); const o = new T.Mesh(tg, i % 2 ? pearlM : goldM); o.frustumCulled = false; G.add(o);
        for (let k = 0; k < 4; k++) {const t = k / 4 * Math.PI * 2 + i * .4; cab.push([Math.cos(t) * r, y, Math.sin(t) * r, TOP - .6 - y]);}
        const nd = Math.round(r * 2.2); for (let k = 0; k < nd; k++) {const t = (k + .5) / nd * Math.PI * 2, L = .5 + rnd() * 1.4; drops[k % 2].push([Math.cos(t) * r, y - L, Math.sin(t) * r, L]);}});
      drops.forEach((L, ci) => {const im = new T.InstancedMesh(dg, ci ? pearlM : goldM, L.length); L.forEach(([x, y, z, l], i) => {im.setMatrixAt(i, mm.compose(new T.Vector3(x, y, z), Q, new T.Vector3(1, 1, 1))); cab.push([x, y, z, l]);}); im.frustumCulled = false; G.add(im);});
      const ic = new T.InstancedMesh(cg, silverM, cab.length); cab.forEach(([x, y, z, h], i) => ic.setMatrixAt(i, mm.compose(new T.Vector3(x, y + h / 2, z), Q, new T.Vector3(1, h, 1)))); ic.frustumCulled = false; G.add(ic);}}
  // 正门中庭三楼栏杆上挂欢迎横幅，朝正门
  {const [c, g] = cv(1024, 160); g.fillStyle = '#26221f'; g.fillRect(0, 0, 1024, 160); g.strokeStyle = '#c9a865'; g.lineWidth = 6; g.strokeRect(10, 10, 1004, 140); g.fillStyle = '#e2c486'; g.font = `bold 64px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('厦门万象城  ·  MixC  ·  圣诞季', 512, 84);
    const t = ctex(c, false), bm = MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .45, side: T.DoubleSide}), a = AT[1], pg = new T.PlaneGeometry(12, 1.6); pg.translate(a.cx, LV[2] - 2.75, a.cz + a.rz + .35); put(bm, pg);}
  // 绿植、长椅、导视牌：中庭四周和走廊岛式店铺块的转角，挑能站人、不挡扶梯和店门的地方
  {const ok = (x, z, k, r = 1.2) => !(display && k<2 && x>-7 && x<38 && z>-12 && z<43) && walkable(x, z, k) && !inAt(x, z, k ? 1.2 : -.5) && !E.some(e => inE(e, x, z, 2.2)) && !inDH(x, z) && !DEC.some(d => d.k === k && Math.hypot(d.x - x, d.z - z) < d.r + r + .8) &&
      !WALK.some(w => w.k === k && Math.hypot(x - w.mx, z - w.mz) < w.hw + 2) && !inIsl(x, z, 1.4) && inRR(x, z, SH + 1.6);
    for (const [k, every] of [[0, 1], [1, 2], [2, 2]]) {let n = 0; for (const [x0, x1, z0, z1] of ISL) for (const [x, z] of [[x0 - 2.2, z0 - 2.2], [x1 + 2.2, z0 - 2.2], [x1 + 2.2, z1 + 2.2], [x0 - 2.2, z1 + 2.2]]) {if (n++ % every) continue; if (ok(x, z, k)) plant(x, z, k, k ? 1 : 1.25);}}
    for (const a of AT) for (let i = 0; i < 8; i++) {const t = (i + .5) / 8 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), x = a.cx + c * (a.rx + 2.6), z = a.cz + s * (a.rz + 2.6);
      if (i % 2 === 0) {if (ok(x, z, 0)) plant(x, z, 0, 1.15);} else {const bx = a.cx + c * (a.rx - (a === AT[0] ? 4.2 : 2.6)), bz = a.cz + s * (a.rz - (a === AT[0] ? 3.2 : 2.2)); if ((!display || a !== AT[1]) && (ok(bx, bz, 0, 1.2) || inAt(bx, bz))) bench(bx, bz, 0, -Math.atan2(s * a.rx, c * a.rz) + Math.PI / 2);}}
    for (const [x, z] of [[2, 11], [-40, 26], [40, 18], [-15, -22]]) if (ok(x, z, 0, 1)) totem(x, z, 0);
    for (const [x, z, k] of [[14, 40, 1], [30, 40, 2], [-15, 12, 1], [-15, 12, 2]]) if (ok(x, z, k, 1)) totem(x, z, k);}

  // ---- 合并、摆进世界 ----
  let tris = 0;
  if(mallDetail){
    refineSurfaces(ctx,'mixc',floorM,ceilM,frameM,glassM,shopGlassM,steelM);
    refineEntry('mixc',box,vcM,goldM,coveM);
  }
  gallery?.finish();
  if(display) buildGallery(T,inner,BASE,LV,DEC);
  const space = mallSpace(T, inner, BASE, 'mixc', LV, DEC);
tris += space?.tris || 0;
for (const [m, arr] of BK) {const g = mergeGeometries(arr); if (!g) {console.warn('万象城：合并失败', m); continue;} g.applyMatrix4(BASE); g.computeBoundingSphere(); const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = false; if (m.transparent) o.renderOrder = 2; inner.add(o); tris += g.attributes.position.count / 3;}
  inner.traverse(o => {const n = o.geometry ? (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 : 0; if (o.isInstancedMesh) tris += o.count * n; else if (o.isMesh && !BK.has(o.material)) tris += n;});

  // ---- 接进玩家移动 ----
  ctx.surfaces.push((x, z, y) => surface(x, z, y));
  (ctx.blockers = ctx.blockers || []).push(blocker);
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const [lx, lz] = toL(x, z); return (inShell(lx, lz) || inDH(lx, lz)) && y < Y0 + TOP;});   // 壳里只认这里的墙，不管原楼块、路灯这些碰撞
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {const e = escAt(P.x, P.z, P.y); if (!e) return; const v = .5 * e.dir * dt; P.x += sn * v; P.z += cs * v;});   // 扶梯带人走（本地 +z 的世界方向 = (sin f, cos f)）
  const anim = t => {for (const s of ESTEPS) {const ph = ((t * .5 * s.dir) % s.sz + s.sz) % s.sz - s.sz / 2; s.m.position.set(sn * ph, ph / s.sz * s.sy, cs * ph);} MOBS.forEach((G, i) => {G.rotation.y = t * (i ? -.04 : .03);});};
  // 城市数据里万象城占地上原来有条马路（行道树、路灯、护栏、车流、行人都是成批实例）：镜头在壳里时，把有实例落在占地里的那几批整批藏掉，出来再放回
  const hidI = new Set(), m4 = new T.Matrix4(), pv = new T.Vector3();
  const scanI = () => {scene.traverse(o => {if (!o.isInstancedMesh || !o.visible || hidI.has(o)) return; for (let q = o; q; q = q.parent) if (q === inner || q.userData.tripo) return;
    for (let i = 0; i < o.count; i++) {o.getMatrixAt(i, m4); pv.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld); if (pv.y > Y0 + TOP) continue; const [lx, lz] = toL(pv.x, pv.z); if (inShell(lx, lz)) {o.visible = false; hidI.add(o); return;}}});};
  const [CX, CZ] = toW(0, -4); let vis = null, isIn = false, sT = 0, rT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera && ctx.camera.position; if (!c) return; const near = Math.hypot(c.x - CX, c.z - CZ) < 300; if (near !== vis) {vis = near; inner.visible = near;} if (!near) return;
    anim(ctx.U && ctx.U.uTime ? ctx.U.uTime.value : performance.now() / 1000);
    if (isIn) for (const o of hidI) o.visible = false;                                    // 别的模块（街区远近切换）会把它们重新打开，每帧按住
    sT -= dt || 0; rT -= dt || 0; if (sT > 0) return; sT = .5; const [lx, lz] = toL(c.x, c.z), now = inShell(lx, lz) && c.y < Y0 + TOP;
    if (now) {if (!isIn || rT < 0) {scanI(); rT = 3;} isIn = true;}                       // 进来扫一遍，之后每 3 秒补扫（街区分块会陆续加载）
    else if (isIn) {isIn = false; for (const o of hidI) o.visible = true; hidI.clear();}});
  console.log(`万象城室内：${WALK.length} 家能进的店（${WALK.map(w => w.spec.name).join('、')}），${units.length} 间铺位，约 ${Math.round(tris / 1000)}k 面`);
  const act = makeMallAct(ctx, {id: 'mixc', name: '万象城', toW, toL, Y0, spots: walkSpots(WALK, LV), host: inner});
  return {act, inner, space, display, surfaces, surface, blocker, escAt, toW, toL, Y0, LV, E, WALK, tris: tris + lift.tris, lift};
}
