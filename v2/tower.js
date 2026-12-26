import {lobbyBar} from './finish_tower.js?v=1012';
import {towerGallery} from './hotel_gallery.js?v=1012';
import {seaSuite} from './hotel_suite_craft.js?v=1012';
import {audioOut} from './sound_desk.js?v=1012';
import {itemPic} from './item_art.js?v=1012';
import {fitted, fit, seal} from './interior_fit.js?v=1012';
import {upperStudio} from './tower_studios.js?v=1012';
import {skyJump} from './tower_jump.js?v=1012';
import {skyDepth,overDeck,makeSkywalk} from './skywalk.js?v=1012';
import {conradGate} from './conrad_gate.js?v=1012';
import {skyDesk} from './stay_arrival.js?v=1012';
import {presidential} from './conrad_suite.js?v=1012';
import {renewed,bedroom} from './room_studio.js?v=1012';
import {finish} from './home_craft.js?v=1012';
import {refinedHome, stone, oak, coast, crown, linen, weave} from './residence_finish.js?v=1012';
// ---------- 世茂海峡大厦 A 塔（300 米那栋）里面：从商场坐电梯上楼 ----------
// 楼层按公开资料：康莱德酒店 37~54 层（37F 空中大堂、往上是客房），55 层「云上厦门」观光厅（360° 看海，有咖啡座、纪念品），58 层户外体验（高空项目）。
// 室内是按「豪华酒店 / 观光厅」的常见样子做的，不是照着照片一比一；楼板轮廓直接取塔楼模型在那个高度的截面。
// A7 精修依据（生图建模 2026-11-30）：康莱德厦门官网和酒店设计报道——37~54 层，落地窗、浅色木饰面、柔和米色调、偏禅意；
//   云上厦门 55F——360° 观景、咖啡和文创店、室内拍照点、多媒体互动。没找到大堂实拍细节的地方按同类空中大堂常见做法补。
// 坐标：塔楼本地 (lx, lz) 和 landmarks.js / mall.js 一样（原点两塔中点、x 沿两塔连线）；y 是世界高度。
import {well,landing} from './tower_well.js?v=1012';
import {skyLifts} from './sky_lifts.js?v=1012';
import {homeMirror} from './home_mirror.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeToy} from './toy.js?v=1012';

export function makeTowerInterior(ctx, o) {
  // 定时建设与传送时优先建设复用同一项异步任务，防止重复楼层和按键监听。
  if (!ctx.towerInteriorBuild) ctx.towerInteriorBuild = buildTower(ctx,o).catch(error => {
    ctx.towerInteriorBuild = null; throw error;
  });
  return ctx.towerInteriorBuild;
}
async function buildTower(ctx, o) {
  const {THREE, scene} = ctx, {TW, MALL, mesh} = o;
  const PI = Math.PI, DS = THREE.DoubleSide, TH = TW.th, cs = Math.cos(TH), sn = Math.sin(TH), Y0 = MALL.Y0;
  const L2W = (lx, lz) => [TW.x + lx * cs + lz * sn, TW.z - lx * sn + lz * cs], W2L = (x, z) => {const dx = x - TW.x, dz = z - TW.z; return [dx * cs - dz * sn, dx * sn + dz * cs];};
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c;};
  const tex = (c, rep) => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t;};
  const ctexC = c => {const t = tex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;};
  const M = (op, cast = true) => {const m = new THREE.MeshStandardMaterial(Object.assign({envMapIntensity: .3}, op)); m.userData.cast = cast; return m;};
  let s_ = 3; const rn = () => (s_ = (s_ * 16807) % 2147483647) / 2147483647;

  const yieldT = () => new Promise(r => setTimeout(r, 1));   // 让出主线程一下（画面能走一帧）
  // =================== 楼板轮廓：取塔楼模型在这个高度的截面（凸包），再往里收一点 ===================
  const pos = mesh.geometry.attributes.position, levels = new Map();
  for (let i = 0; i < pos.count; i++) {const y = Math.round(pos.getY(i) * 2) / 2; if (!levels.has(y)) levels.set(y, []); levels.get(y).push(W2L(pos.getX(i), pos.getZ(i)));}
  const LY = [...levels.keys()].sort((a, b) => a - b);
  const hull = P2 => {const p = P2.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o_, a, b) => (a[0] - o_[0]) * (b[1] - o_[1]) - (a[1] - o_[1]) * (b[0] - o_[0]); const lo = [], hi = [];
    for (const q of p) {while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q);} for (let k = p.length - 1; k >= 0; k--) {const q = p[k]; while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q);} return lo.slice(0, -1).concat(hi.slice(0, -1));};
  const outlineAt = y => {const ly = LY.find(v => v >= y) ?? LY[LY.length - 1]; return hull(levels.get(ly));};
  const inset = (poly, d) => {let cx = 0, cz = 0; for (const [x, z] of poly) {cx += x; cz += z;} cx /= poly.length; cz /= poly.length; return poly.map(([x, z]) => {const r = Math.hypot(x - cx, z - cz) || 1; return [x - (x - cx) / r * d, z - (z - cz) / r * d];});};
  const inPoly = (poly, x, z) => {let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {const [a1, b1] = poly[i], [a2, b2] = poly[j]; if ((b1 > z) !== (b2 > z) && x < (a2 - a1) * (z - b1) / (b2 - b1) + a1) c = !c;} return c;};
  const cen = poly => {let cx = 0, cz = 0; for (const [x, z] of poly) {cx += x; cz += z;} return [cx / poly.length, cz / poly.length];};

  // =================== 材质 ===================
  // 精修 A7：玩具风——米色大板砖（不画石纹，只留浅缝和一点高光）、柔和地毯、浅橡木窄条地板；单独一个随机数，不打乱后面的摆件
  let s2_ = 11; const rn2 = () => (s2_ = (s2_ * 16807) % 2147483647) / 2147483647;
  const marbleT = tex(cvs(256, 256, (q, w, h) => {if(refinedHome)return stone(q,w,h);for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {q.fillStyle = `hsl(${36 + rn2() * 4},${30 + rn2() * 6}%,${89 + rn2() * 3}%)`; q.fillRect(i * 128, j * 128, 128, 128);
    const g = q.createRadialGradient(i * 128 + 40, j * 128 + 40, 4, i * 128 + 64, j * 128 + 64, 110); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(i * 128, j * 128, 128, 128);}
    q.fillStyle = 'rgba(150,128,100,.32)'; q.fillRect(0, 0, w, 2); q.fillRect(0, 128, w, 2); q.fillRect(0, 0, 2, h); q.fillRect(128, 0, 2, h);}), [1 / 1.6, 1 / 1.6]);
  const carpetT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#8a6a54'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(240,214,160,.45)'; q.lineWidth = 3; for (let k = 0; k < 4; k++) {q.beginPath(); q.arc(64, 64, 14 + k * 14, 0, 7); q.stroke();}
    q.fillStyle = 'rgba(240,214,160,.35)'; for (const [a, b] of [[0, 0], [128, 0], [0, 128], [128, 128]]) {q.beginPath(); q.arc(a, b, 8, 0, 7); q.fill();}}), [1 / 2.4, 1 / 2.4]);
  const woodT = tex(cvs(256, 256, (q, w, h) => {if(refinedHome){q.translate(0,h);q.rotate(-Math.PI/2);return oak(q,w,h,'#b48661',9);}for (let y = 0; y < h; y += 16) {q.fillStyle = `hsl(${30 + rn2() * 5},${36 + rn2() * 6}%,${66 + rn2() * 6}%)`; q.fillRect(0, y, w, 16); q.fillStyle = 'rgba(110,72,40,.28)'; q.fillRect(0, y + 15, w, 1); q.fillRect((y * 41) % w, y, 1, 15);}}), [1 / 1.8, 1 / 1.8]);
  if(refinedHome)weave(carpetT.image.getContext('2d'),128,128);
  const marbleM = M({map: marbleT, roughness: .35, emissive: '#4a4438', emissiveIntensity: .18}, false), carpetM = M({map: carpetT, roughness: 1, emissive: '#1a120e', emissiveIntensity: .2}, false), woodM = M({map: woodT, roughness: .6, emissive: '#3a2814', emissiveIntensity: .18}, false);
  const ceilM = M({color: '#efece6', roughness: .9, side: DS, emissive: '#5a5650', emissiveIntensity: .3}, false), coreM = M({color: '#c9a37c', roughness: .6, emissive: '#3a2a1a', emissiveIntensity: .2});   // 精修：核心筒换浅木饰面（康莱德浅色木墙）
  const brassM = M({color: '#c9a35a', metalness: .85, roughness: .3, emissive: '#3a2c12', emissiveIntensity: .4}), steelM = M({color: '#c6cace', metalness: .8, roughness: .25, emissive: '#2c2e30', emissiveIntensity: .3});
  const glassM = M({color: '#cfe6f0', transparent: true, opacity: .14, roughness: .05, metalness: .3, side: DS, depthWrite: false}, false), aluM = M({color: '#b9c0c6', metalness: .7, roughness: .3});
  const whiteM = M({color: '#f2efe8', roughness: .5, emissive: '#4a4842', emissiveIntensity: .15}), darkM = M({color: '#2a2b2e', roughness: .4}), blackM = M({color: '#141416', roughness: .15, metalness: .2});
  const velvetM = M({color: '#2f4a5e', roughness: .9, emissive: '#0d1820', emissiveIntensity: .2}), camelM = M({color: '#b88f5f', roughness: .9, emissive: '#30261a', emissiveIntensity: .15}), linenM = M({color: '#e8e0d2', roughness: .95, emissive: '#4a463e', emissiveIntensity: .15}), creamM = M({color: '#d9cfc0', roughness: .95, emissive: '#3a342a', emissiveIntensity: .15});
  const upholstery=refinedHome?tex(cvs(256,256,linen)):null;
  for (const m of [velvetM, camelM, linenM, creamM]) {m.userData.soft = true;if(upholstery)m.map=upholstery;}
  const lightM = M({color: '#fff6e2', emissive: '#ffe2b0', emissiveIntensity: 1.3}, false), coveM = M({color: '#fff1d0', emissive: '#ffcf7a', emissiveIntensity: 1.2}, false);
  const greenM = M({color: '#4f8f45', roughness: .9, flatShading: true, emissive: '#16300f', emissiveIntensity: .3}), pinkM = M({color: '#e07aa0', roughness: .6, emissive: '#3a1020', emissiveIntensity: .3}), redM = M({color: '#c0392b', roughness: .5});
  const darkStone = M({color: '#3a3330', roughness: .3});
  const artM = [['#ede3d1', '#c9a35a', '#2c4466'], ['#dfe7ea', '#7fa3b6', '#1f3d5c'], ['#f1ebdd', '#333333', '#b3261e'], ['#f3e6d8', '#d86f97', '#5a7a4a']].map(([bg, a, b], i) => {const t = ctexC(cvs(256, 160, q => {q.fillStyle = bg; q.fillRect(0, 0, 256, 160);
    if (i === 1) {const gr = q.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, bg); gr.addColorStop(.55, a); gr.addColorStop(1, b); q.fillStyle = gr; q.fillRect(0, 0, 256, 160); q.fillStyle = '#f2d39a'; q.beginPath(); q.arc(190, 52, 14, 0, 7); q.fill();}
    else if (i === 2) {for (let k = 0; k < 4; k++) {q.fillStyle = `rgba(40,40,40,${.18 + k * .16})`; q.beginPath(); q.moveTo(0, 160); let x = 0; q.lineTo(0, 70 + k * 22); while (x < 256) {x += 24 + rn() * 30; q.lineTo(x, 60 + k * 22 + (rn() - .5) * 40);} q.lineTo(256, 160); q.fill();} q.fillStyle = b; q.fillRect(220, 14, 14, 14);}
    else for (let k = 0; k < 5; k++) {q.globalAlpha = .85; q.fillStyle = [a, b][k % 2]; q.beginPath(); q.arc(40 + rn() * 180, 30 + rn() * 100, 14 + rn() * 34, 0, 7); q.fill(); q.globalAlpha = 1;}
    q.strokeStyle = '#a8864a'; q.lineWidth = 8; q.strokeRect(0, 0, 256, 160);if(refinedHome)coast(q,256,160,i);})); return M({map: t, roughness: .8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12}, false);});
  const waterM = M({color: '#bfeaf2', emissive: '#4fb6d0', emissiveIntensity: .35, roughness: .05}, false);
  const signM = (txt, sub, bg = '#2b2a28', fg = '#e3c27a', w = 512, h = 128) => {const t = ctexC(cvs(w, h, q => {q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${sub ? 50 : 60}px "Microsoft YaHei",serif`; q.fillText(txt, w / 2, sub ? h * .4 : h / 2); if (sub) {q.font = `${Math.round(h * .18)}px Arial,sans-serif`; q.fillText(sub, w / 2, h * .8);}})); return M({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .5}, false);};

  // =================== 几何攒起来合并 ===================
  const suiteMeshes=[];
  const suiteMirror=(lx,y,lz,ry,w,h,circle=false)=>{
    const [x,z]=L2W(lx,lz);
    homeMirror(ctx,scene,x,y,z,TH+ry,w,h,{circle,sources:suiteMeshes});
  };
  const acc = new Map(), add = (geo, m) => {let a = acc.get(m); if (!a) acc.set(m, a = []); a.push(geo.index ? geo.toNonIndexed() : geo); return geo;};
  // 精修 A7：木、石、白漆这些硬材质的小家具也倒 1 段小圆角（≤3 厘米，最长边 3.2 米以内）；软包照旧 2 段
  const RND = new Set([woodM, marbleM, whiteM, darkM, blackM, coreM]);
  const boxGeo = (w, h, d, m) => {const mn = Math.min(w, h, d), mx = Math.max(w, h, d);
    return m.userData.soft && mn > .04 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(.07, mn * .32)) : RND.has(m) && mn > .07 && mx < 3.2 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(.03, mn * .25)) : new THREE.BoxGeometry(w, h, d);};
  // 接触阴影：底面离地 15 厘米以内、占地不超过 4.2 米的东西，脚下垫一块柔边暗斑（合并成一张网格，不吃灯）
  const blobT = new THREE.CanvasTexture(cvs(64, 64, (q, w, h) => {const g = q.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h);}));
  const blobM = new THREE.MeshBasicMaterial({map: blobT, color: '#000000', transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); blobM.userData.cast = false;
  const flOf = y0 => FL.find(f => f.k !== 'mall' && y0 - f.y > -.03 && y0 - f.y < .15);
  const noBlob = m => m === glassM || m === aluM || m.transparent || m.userData.noBlob;
  const blob = (lx, lz, w, d, ang, y0, h, m) => {if (h < .15 || w > 4.2 || d > 4.2 || noBlob(m)) return; const f = flOf(y0); if (!f) return; const [x, z] = L2W(lx, lz);
    add(new THREE.PlaneGeometry(w + .35, d + .35).rotateX(-PI / 2).rotateY(TH + ang).translate(x, f.y + .016, z), blobM);};
  const bx = (x0, x1, y0, y1, z0, z1, m) => {const w = x1 - x0, h = y1 - y0, d = z1 - z0, [x, z] = L2W((x0 + x1) / 2, (z0 + z1) / 2); blob((x0 + x1) / 2, (z0 + z1) / 2, w, d, 0, y0, h, m);
    return add(boxGeo(w, h, d, m).rotateY(TH).translate(x, (y0 + y1) / 2, z), m);};
  const cy = (lx, lz, r0, r1, y0, y1, m, n = 20) => {const [x, z] = L2W(lx, lz); {const r = Math.max(r0, r1); if (r < 2) blob(lx, lz, r * 2, r * 2, 0, y0, y1 - y0, m);} return add(new THREE.CylinderGeometry(r0, r1, y1 - y0, n).translate(x, (y0 + y1) / 2, z), m);};
  const sp = (lx, y, lz, r, m, sx = 1, sy = 1, sz = 1) => {const [x, z] = L2W(lx, lz); return add(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), m);};
  const pl = (w, h, lx, y, lz, dx, dz, m) => {const [x, z] = L2W(lx, lz); return add(new THREE.PlaneGeometry(w, h).rotateY(TH + Math.atan2(dx, dz)).translate(x, y, z), m);};
  const flo = (poly, y, m, down = false) => {const sh = new THREE.Shape(poly.map(([lx, lz]) => {const [x, z] = L2W(lx, lz); return new THREE.Vector2(x, down ? z : -z);})); return add(new THREE.ShapeGeometry(sh).rotateX(down ? PI / 2 : -PI / 2).translate(0, y, 0), m);};
  const ring = (poly, y0, y1, m, closed = true, skip = null) => {const pos_ = [], uv = []; let d = 0; const n = closed ? poly.length : poly.length - 1;
    for (let i = 0; i < n; i++) {if (skip && skip(poly[i], poly[(i + 1) % poly.length])) continue; const [a, b] = L2W(...poly[i]), [c, e] = L2W(...poly[(i + 1) % poly.length]), l = Math.hypot(c - a, e - b); for (const [x, y, z, u] of [[a, y0, b, d], [c, y0, e, d + l], [c, y1, e, d + l], [a, y0, b, d], [c, y1, e, d + l], [a, y1, b, d]]) {pos_.push(x, y, z); uv.push(u / 4, (y - y0) / 4);} d += l;}
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos_, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); return add(geo, m);};
  const IA = [], BL = [];
  const promenade=!new URLSearchParams(location.search).has('oldskywalk');
  const signature=!new URLSearchParams(location.search).has('oldsuite');
  const suiteTitle=signature?'海景总统套房':'海景套房';
  const blk = (fl, x0, x1, z0, z1) => BL.push([fl, Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);
  // ---- 康莱德精修（生图建模 2026-11-30）----
  // NOP：不挡人、但别的家具（沿窗那圈、place/spot 找空位的）别往这儿摆 —— 浴室、衣帽间、前台排队区
  const NOP = [], nop = (fl, x0, x1, z0, z1) => NOP.push([fl, Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)]);
  // Blender 大件套件 assets/bld/conrad_kit.glb（tools/v2/bld/b_conrad_kit.py）：每件一个空物体，子网格按材质分；按名字取件、按材质并进下面的合并批次（一种材质一次绘制）
  const KP = {}, KM = new Map(), KB = {};
  try {const g = await ctx.GL.loadAsync('../assets/bld/conrad_kit.glb?v=1012'); g.scene.updateMatrixWorld(true); g.scene.traverse(o => {if (o.isMesh && o.parent) (KP[o.parent.name] = KP[o.parent.name] || []).push(o);});} catch (e) {console.warn('conrad_kit', e);}
  const kmat = m0 => {let m = KM.get(m0.name); if (m) return m; const u = m0.userData || {};
    m = m0.name === 'k_mirror' ? M({color: '#d3e2e8', roughness: .08, metalness: .15, emissive: '#7f97a3', emissiveIntensity: .45}, false) : u.glass ? M({color: '#cfe6f0', transparent: true, opacity: .2, roughness: .05, metalness: .3, depthWrite: false}, false)
      : M({color: m0.color.clone(), roughness: m0.roughness, metalness: m0.metalness, emissive: u.lit ? m0.emissive.clone() : m0.color.clone(), emissiveIntensity: u.lit ? 1.25 : .07}, !u.lit);
    if (m.metalness > .5) {m.metalness = .45; m.roughness = Math.max(m.roughness, .38); m.envMapIntensity = .9;}   // 铜：别太镜面（室内环境图很暗，太金属会发黑）
    m.userData.toy = true; if (u.lit) m.userData.lit = true; KM.set(m0.name, m); return m;};   // toy：颜色按 Blender 里配好的来，不再让 toyfy 提饱和（不然胡桃木会变橘色）
  const kit = (fl, name, lx, lz, ang = 0, s = 1) => {const ps = KP[name]; if (!ps) return null; const [x, z] = L2W(lx, lz), y0 = fl.y;
    if (!KB[name]) {const b = new THREE.Box3(); for (const o of ps) {o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrix));} KB[name] = b;}
    for (const o of ps) {const g = o.geometry.clone().applyMatrix4(o.matrix); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (s !== 1) g.scale(s, s, s); add(g.rotateY(TH + ang).translate(x, y0, z), kmat(o.material));}
    const b = KB[name], w = (b.max.x - b.min.x) * s, d = (b.max.z - b.min.z) * s, ox = (b.max.x + b.min.x) / 2 * s, oz = (b.max.z + b.min.z) / 2 * s, c = Math.cos(ang), sn_ = Math.sin(ang);
    blob(lx + ox * c + oz * sn_, lz - ox * sn_ + oz * c, w, d, ang, y0, (b.max.y - b.min.y) * s, whiteM); return {w, d};};
  // 酒店员工：toy.js 的 Q 版小人，藏青制服（烘成一个带顶点色的几何体，并进同一批）
  let STAFF = null; const staff = (fl, lx, lz, ang, o = {}) => {if (!STAFF) {STAFF = {T: makeToy(THREE, {lo: true}), g: {}, m: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75})}; STAFF.m.userData.toy = true; STAFF.m.userData.cast = true;}
    const k = JSON.stringify(o); let g = STAFF.g[k]; if (!g) g = STAFF.g[k] = mergeGeometries(STAFF.T.bake(STAFF.T.chibi(Object.assign({shirt: '#22324a', pants: '#22324a', hair: '#1d1a18', shoes: '#141416', collar: true}, o))));
    const [x, z] = L2W(lx, lz); add(g.clone().rotateY(TH + ang).translate(x, fl.y, z), STAFF.m);};
  const clipH = (poly, nx, nz, c) => {const o = []; for (let i = 0; i < poly.length; i++) {const a = poly[i], b = poly[(i + 1) % poly.length], da = a[0] * nx + a[1] * nz - c, db = b[0] * nx + b[1] * nz - c; if (da >= 0) o.push(a); if ((da >= 0) !== (db >= 0)) {const t = da / (da - db); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);}} return o;};   // 留下 nx·x + nz·z ≥ c 那半边
  const rayEnd = (poly, x, z, dx, dz) => {let t = 0; while (t < 60 && inPoly(poly, x + dx * (t + .05), z + dz * (t + .05))) t += .05; return t;};   // 从 (x, z) 沿方向走到多边形边上有多远

  // =================== 楼层 ===================
  const FL = [
    {k: 'mall', n: '商场 1 层', sub: '世茂 Emall · 回到地面', y: Y0 + MALL.LV[0]},
    {k: 'lobby', n: '37F 康莱德酒店', sub: '空中大堂 · 前台、大堂吧', y: Y0 + 158, H: 6},
    {k: 'room', n: '45F 康莱德 · '+suiteTitle, sub: '需要房卡（37F 前台办入住）', y: Y0 + 192, H: 4},
    {k: 'obs', n: '55F 云上厦门', sub: '360° 观光厅 · 咖啡座、纪念品', y: Y0 + 232, H: 7},
    {k: 'sky', n: '58F 户外空中步道', sub: '海天漫步 · 云端蹦极 · 海景速降', y: Y0 + 246, H: 4.5},
  ];
  for (const f of FL) if (f.k !== 'mall') {f.raw = outlineAt(f.y + 1.5); f.poly = inset(f.raw, .55); f.walk = inset(f.raw, 1.0); f.c = cen(f.poly);
    const xs = f.poly.map(p => p[0]), zs = f.poly.map(p => p[1]); f.bx = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    f.core = [f.c[0] - 6, f.c[0] + 6, f.c[1] - 4, f.c[1] + 4]; f.lift = [f.c[0], f.c[1] + 5.6];}
  const F = k => FL.find(f => f.k === k);
  const SKY = (() => {const f = F('sky'), [cx] = f.c, zm = f.bx[3], ly = [...LY].reverse().find(v => v <= f.y - 1) ?? LY[0], big = Math.max(...hull(levels.get(ly)).map(q => q[1]));
    return {x0: cx - 6, x1: cx + 6, z0: zm - 1.8, z1: Math.max(zm, big) + (promenade?skyDepth:4.8), zm, skin: Math.max(zm, big)};})();
  const skyGap = (a, b) => a[1] > SKY.zm - 2.5 && b[1] > SKY.zm - 2.5 && Math.max(a[0], b[0]) > SKY.x0 - .5 && Math.min(a[0], b[0]) < SKY.x1 + .5;
  // 每层：地面、天花、一圈内层玻璃 + 竖梃、核心筒（两部电梯）、天花灯带
  for (const f of FL) {if (f.k === 'mall') continue; const y = f.y, H = f.H, [c0, c1, c2, c3] = f.core;
    flo(f.raw, y - .02, f.k === 'room' ? woodM : f.k === 'lobby' ? marbleM : f.k === 'sky' ? darkM : marbleM); flo(f.raw, y + H, ceilM, true);
    const gap = f.k === 'sky' ? skyGap : null;
    ring(inset(f.raw, .3), y, y + H, glassM, true, gap);
    {const r = inset(f.raw, .32); for (let i = 0; i < r.length; i++) {if (gap && gap(r[i], r[(i + 1) % r.length])) continue; const [a, b] = r[i], [c, d] = r[(i + 1) % r.length], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 2)); for (let k = 0; k < n; k++) {const lx = a + (c - a) * k / n, lz = b + (d - b) * k / n; bx(lx - .04, lx + .04, y, y + H, lz - .04, lz + .04, aluM);}}}
    ring(inset(f.raw, 1.2), y + H - .35, y + H - .3, coveM);
    bx(c0, c1, y, y + H, c2, c3, coreM); blk(f, c0 - .2, c1 + .2, c2 - .2, c3 + .2);
    bx(c0 - .06, c1 + .06, y, y + .18, c2 - .06, c3 + .06, darkStone); bx(c0 - .04, c1 + .04, y + H - .4, y + H - .32, c2 - .04, c3 + .04, brassM);
    for (let lx = c0 + 1.5; lx < c1 - .5; lx += 1.5) {bx(lx - .02, lx + .02, y + .18, y + H - .4, c2 - .05, c2, brassM);}
    for (const s_ of [-1, 1]) {const lx = s_ < 0 ? c0 - .05 : c1 + .05; bx(lx - .03, lx + .03, y + 1.1, y + 3.1, f.c[1] - 1.6, f.c[1] + 1.6, brassM); pl(3, 1.8, lx + s_ * .04, y + 2.1, f.c[1], s_, 0, artM[(FL.indexOf(f) + (s_ > 0 ? 1 : 0)) % artM.length]);}
    {const lz = c2 - .05; bx(f.c[0] - 2.1, f.c[0] + 2.1, y + 1.1, y + 3.1, lz - .03, lz + .03, brassM); pl(4, 1.8, f.c[0], y + 2.1, lz - .04, 0, -1, artM[(FL.indexOf(f) + 2) % artM.length]);}
    for (const dx of [-2.2, 2.2]) {bx(f.c[0] + dx - 1.1, f.c[0] + dx + 1.1, y, y + 3.0, c3, c3 + .1, brassM); bx(f.c[0] + dx - .95, f.c[0] + dx - .02, y + .02, y + 2.8, c3 + .1, c3 + .14, steelM); bx(f.c[0] + dx + .02, f.c[0] + dx + .95, y + .02, y + 2.8, c3 + .1, c3 + .14, steelM);}
    pl(5, f.k === 'room' ? .5 : .7, f.c[0], f.k === 'room' ? y + 3.38 : y + 3.5, c3 + .12, 0, 1, signM(f.n, '世茂海峡大厦 A 塔', '#1c1d20', '#e3c27a', 512, 96));   // 45F 层高只有 4 米：牌子压低一点，别被电梯厅吊顶（3.65 米）挡住上半截
    for (let lx = f.bx[0] + 3; lx < f.bx[1] - 2; lx += 4) for (let lz = f.bx[2] + 3; lz < f.bx[3] - 2; lz += 4) if (inPoly(f.walk, lx, lz) && !(lx > c0 - 1 && lx < c1 + 1 && lz > c2 - 1 && lz < c3 + 1)) {const [x, z] = L2W(lx, lz); add(new THREE.CircleGeometry(.12, 12).rotateX(PI / 2).translate(x, y + H - .02, z), lightM);}}

  await yieldT();
  // ---- 37F 康莱德空中大堂：前台、大堂吧、两组沙发、花艺、地毯 ----
  {const f = F('lobby'), y = f.y, [cx, cz] = f.c, [x0, x1, z0, z1] = f.bx;
    for(const floor of [f,F('room')]){
      const art=towerGallery(THREE,scene,TH,TW,floor);
      ctx.onFrame.push(()=>{art.visible=Math.abs(ctx.camera.position.y-floor.y)<13;});
    }
    // 弧台后方保留采光，正面与电梯对望。
    const DX = cx, DZ = cz + 14.5, DZB = DZ + 2.4;
    skyDesk(ctx,f,TH,TW); lobbyBar(scene,f,L2W,TH); for (const dx of [-2.2, 2.2]) staff(f, DX + dx, DZ + 1.25, PI);
    blk(f, DX - 5.1, DX + 5.1, DZ - .45, DZB + .2); nop(f, DX - 4.6, DX + 4.6, DZ - 3.4, DZ - .45);
    // 礼宾台 + 黄铜行李车：前台左手边
    kit(f, 'podium', DX - 6.9, DZ + .3, PI); staff(f, DX - 6.9, DZ + .95, PI, {shirt: '#3a2a1e'}); blk(f, DX - 7.8, DX - 6.0, DZ - .1, DZ + 1.3);
    kit(f, 'cart', DX - 8.7, DZ + .2, PI - .3); blk(f, DX - 9.35, DX - 8.05, DZ - .3, DZ + .7);
    IA.push({f, x: DX - 6.9, z: DZ - 1.1, r: 1.7, label: () => ['礼宾 · 餐厅、泳池与行政层', '调饮、城市礼物、台球与周边推荐'], act: () => ctx.atlas.menu('康莱德 · 礼宾服务','欢迎光临。',[...ctx.hotelVenues.links('conrad'),['行政层 · 饮品工坊 / 城市礼物 / 套房',()=>ctx.hotelFloors.visit('conrad')],['前往娱乐会所',()=>ctx.hotelClub.visit('conrad')],['周边推荐',()=>say('礼宾员推荐：', pick(['傍晚去环岛路骑车看日落', '坐轮渡去鼓浪屿，早点去人少', '晚上去中山路吃沙茶面、海蛎煎', '去厦大看凤凰木，记得提前预约']))]])});
    IA.push({f, x: DX - 8.7, z: DZ - 1.0, r: 1.4, label: () => ['推一下行李车', '黄铜「鸟笼」行李车'], act: () => say('行李员：「放着我来！」', '行李会送到你的房间')});
    IA.push({f, x: DX, z: DZ - 1.6, r: 2.6, label: () => [key ? '已经办好入住' : '办理入住', '康莱德前台 · 拿房卡'], act: () => {if (key) {say('房卡在你这儿', key); return;} key = `4${5}${String(10 + Math.floor(rn() * 40)).padStart(2, '0')} 海景套房`; saveT(); say('入住办好了', `房卡：${key} · 坐电梯到 45F`); blip();}});
    // 大堂吧：弧形吧台 + 酒柜 + 高脚凳
    const bxc = x1 - 6, bzc = z1 - 6; for (let k = 0; k < 10; k++) {const a0 = PI + k / 10 * PI / 2, a1 = PI + (k + 1) / 10 * PI / 2, am = (a0 + a1) / 2; const lx = bxc + Math.cos(am) * 3.2, lz = bzc + Math.sin(am) * 3.2; const [x, z] = L2W(lx, lz);
      add(new THREE.BoxGeometry(.6, 1.05, .9).rotateY(TH - am).translate(x, y + .525, z), woodM); add(new THREE.BoxGeometry(.66, .06, 1.0).rotateY(TH - am).translate(x, y + 1.08, z), marbleM);
      if (k % 2) {const sx = bxc + Math.cos(am) * 4.2, sz = bzc + Math.sin(am) * 4.2; cy(sx, sz, .2, .2, y + .72, y + .78, camelM, 16); cy(sx, sz, .025, .025, y, y + .72, brassM, 6);}}
    blk(f, bxc - 3.9, bxc, bzc - 3.9, bzc); bx(bxc - .2, bxc + 2.5, y, y + 3.2, bzc + 2.2, bzc + 2.6, woodM); for (let k = 0; k < 18; k++) cy(bxc + (k % 6) * .4, bzc + 2.1, .035, .035, y + 1.2 + Math.floor(k / 6) * .6, y + 1.5 + Math.floor(k / 6) * .6, k % 3 ? redM : greenM, 8);
    IA.push({f, x: bxc - 3.6, z: bzc - 3.6, r: 2.4, label: () => ['大堂吧点一杯', '看着海喝 · ¥35 · 体力 +12'], act: () => {ctx.tablePlay.eat({where:'康莱德',cd:0,n: '大堂吧饮品', p: 35, st: 12, kind: 'food', id: 'hotel_bar', d: '康莱德 37F 大堂吧：鲜榨芭乐汁、冰滴咖啡、桂花乌龙或热带水果茶，看着海喝'},{names:[pick(['鲜榨芭乐汁','冰滴咖啡','桂花乌龙','热带水果茶'])]})}});
    // 两组沙发（朝窗外）+ 圆茶几 + 地毯
    for (const [lx, lz] of [[x0 + 8, cz - 7], [x0 + 8, cz + 7]]) {if (!inPoly(f.walk, lx, lz)) continue; flo([[lx - 4, lz - 3.5], [lx + 4, lz - 3.5], [lx + 4, lz + 3.5], [lx - 4, lz + 3.5]], y + .01, carpetM);
      kit(f, 'sofa3', lx + .85, lz - 1.18, -PI / 2); kit(f, 'sofa3', lx + .85, lz + 1.18, -PI / 2); kit(f, 'ctable', lx - 1.2, lz, -PI / 2);   // 康莱德精修：两张三人沙发拼一长排 + 椭圆茶几（Blender 套件）
      blk(f, lx + .3, lx + 1.5, lz - 2.4, lz + 2.4); blk(f, lx - 2, lx - .4, lz - .8, lz + .8);
      IA.push({f, x: lx - .3, z: lz, r: 1.8, label: () => ['坐沙发看海', '37 层 · 脚下就是演武大桥'], act: () => seat(f, lx + .8, lz, -.5, [-1, 0], [lx - .6, lz + 1.4])});}
    // 花艺大圆桌
    {const lx = cx, lz = cz - 9; kit(f, 'flowers', lx, lz, 0, 1.15); for (let k_ = 0; k_ < 3; k_++) rn();
      blk(f, lx - 1.2, lx + 1.2, lz - 1.2, lz + 1.2); IA.push({f, x: lx, z: lz + 1.9, r: 1.8, label: () => ['闻闻花', '大堂花艺'], act: () => say('三角梅和白兰花', '大堂一股淡淡的花香')});}
    // 天花：两圈铜环吊灯
    for (const [rr, yy] of [[3, y + 4.6], [2, y + 4.2]]) {const [x, z] = L2W(cx, cz - 9); add(new THREE.TorusGeometry(rr, .05, 8, 60).rotateX(PI / 2).translate(x, yy, z), brassM); add(new THREE.TorusGeometry(rr, .03, 8, 60).rotateX(PI / 2).translate(x, yy - .06, z), coveM);}}

  await yieldT();
  // ---- 45F 海景套房：卧室（大床面朝海）、客厅、书桌、窗边浴缸、迷你吧、电视 ----
  let tvOn = false; const tvC = document.createElement('canvas'); tvC.width = 256; tvC.height = 144; const tvT = new THREE.CanvasTexture(tvC); tvT.colorSpace = THREE.SRGBColorSpace; const tvM = M({color: '#05060a', emissive: '#ffffff', emissiveMap: tvT, emissiveIntensity: 0}, false);
  {const q = tvC.getContext('2d'), gr = q.createLinearGradient(0, 0, 256, 144); gr.addColorStop(0, '#1b2a6b'); gr.addColorStop(1, '#2a7ad0'); q.fillStyle = gr; q.fillRect(0, 0, 256, 144); q.fillStyle = '#fff'; q.font = 'bold 20px "Microsoft YaHei",sans-serif'; q.fillText('欢迎入住康莱德', 20, 50); q.font = '14px "Microsoft YaHei",sans-serif'; q.fillText('早餐 6:30-10:30 · 37F', 20, 84); q.fillText('泳池 / 健身中心 · 24 小时', 20, 108); tvT.needsUpdate = true;}
  {const f = F('room'), y = f.y, [cx, cz] = f.c, [x0, x1, z0, z1] = f.bx;
    // 隔墙：卧室区（-x 半边）和客厅区（+x 半边）之间一道半高木墙，中间留口
    bx(cx - 9, cx - 8.8, y, y + 2.6, z0 + 2, cz - 4.5, woodM); blk(f, cx - 9.1, cx - 8.7, z0 + 1, cz - 4.5);
    const bdx=signature?cx-13.04:x0+6.5,bdz=signature?cz-6.45:cz-8;
    if(signature){
      presidential(ctx,f,L2W,TH,blk,suiteMeshes);
      const extras=new THREE.Group();extras.position.set(TW.x,y,TW.z);extras.rotation.y=TH;scene.add(extras);
      const [xx,zz]=seaSuite(THREE,extras,cx,cz);
      blk(f,xx-.61,xx+.61,zz-.41,zz+.41);
      IA.push({f,x:xx+.28,z:zz-.52,r:1.65,label:()=>['海景茶车','茶饮与咖啡'],act:()=>ctx.hotelClub.drinks('conrad')});
      ctx.onFrame.push(()=>{extras.visible=Math.abs(ctx.camera.position.y-y)<12;});
      nop(f,cx-17.6,cx-10.4,cz-10,cz-2.6);
      nop(f,cx+8.1,cx+16,cz-8.4,cz+9.08);
      nop(f,cx-3,cx+3,cz+8,cz+14);
    }
    if(renewed){
      const [wx,wz]=L2W(bdx+1.28,bdz);
      const bed=bedroom(scene,wx,f.y,wz,TH-PI/2,{w:2.1,l:2.52,h:.61,head:'#62372a',turn:'#24496a'});
      suiteMeshes.push(...bed.children);
    }else kit(f, 'bed', bdx + .02, bdz, -PI / 2); for (const s of [-1, 1]) kit(f, 'nstand', bdx + .82, bdz + s * 1.68, -PI / 2);   // 康莱德精修：Blender 特大床（竖格软包床头）+ 两个床头柜
    blk(f, bdx - 1.3, bdx + 1.5, bdz - 1.9, bdz + 1.9);
    IA.push({f, x: bdx - (signature?2.55:2), z: bdz, r: 2.6, label: () => [ctx.game && ctx.game.isNight && !ctx.game.isNight() ? '在套房睡个午觉' : '在套房睡到天亮', '45 层 · 枕着海浪声'], act: () => {const g = ctx.game; if (!g || !g.sleep) return; const s = g.sleep({lateTod: true}); if (!s.ok) {say('睡不着', s.msg); return;} cutMid('<div style="font:600 34px Microsoft YaHei;letter-spacing:6px">Zzz…</div>', 3.2, s.applyTod, () => say('睡醒了', `体力回满 · 睡了 ${s.hours} 个小时 · ${s.morning ? '窗外天亮了' : '一觉睡到傍晚，窗外的厦门快亮灯了'}`));}});
    // ===== 康莱德精修：西北角一间大理石主卫（套间里的） —— 两道大理石隔墙（南墙留门洞通卧室）、独立浴缸贴窗（躺进去侧头就是海）、双台盆 + 圆镜、地面换大理石 =====
    // 原来的窗边浴缸摆在楼板外面（inPoly 不过，一直没建出来），这里重做
    {const WX = cx - 14.0, WZ = cz + 1.55, inn = inset(f.raw, .4), zt = WZ + rayEnd(inn, WX, WZ, 0, 1), xl = WX - rayEnd(inn, WX, WZ, -1, 0), D0 = cx - 17.6, D1 = cx - 16.0;
      bx(WX - .08, WX + .08, y, y + 2.8, WZ - .08, zt, marbleM); bx(xl, D0, y, y + 2.8, WZ - .08, WZ + .08, marbleM); bx(D1, WX + .08, y, y + 2.8, WZ - .08, WZ + .08, marbleM); bx(D0, D1, y + 2.25, y + 2.8, WZ - .08, WZ + .08, marbleM);
      for (const [a, b, c, d] of [[WX - .1, WX + .1, WZ - .1, zt], [xl, WX + .1, WZ - .1, WZ + .1]]) bx(a, b, y + 2.8, y + 2.85, c, d, brassM);
      for (const x_ of [D0, D1]) bx(x_ - .05, x_ + .05, y, y + 2.25, WZ - .1, WZ + .1, brassM);
      blk(f, WX - .2, WX + .2, WZ - .2, zt); blk(f, xl - 1, D0, WZ - .2, WZ + .2); blk(f, D1, WX + .2, WZ - .2, WZ + .2);
      flo(clipH(clipH(inset(f.raw, .3), -1, 0, -WX), 0, 1, WZ), y + .012, marbleM); nop(f, xl - 1, WX + .1, WZ, zt + 1);
      const ta = Math.atan2(-17.5, 9.2), tr = rayEnd(inset(f.raw, 1.3), cx, cz, Math.sin(ta), Math.cos(ta)), tbx = cx + Math.sin(ta) * tr, tbz = cz + Math.cos(ta) * tr;
      {const a = ta + PI / 2, c_ = Math.cos(a), s_ = Math.sin(a), corner = (u, v) => [tbx + u * c_ + v * s_, tbz - u * s_ + v * c_];   // 浴缸垫一层大理石台座（2.8×1.9，高 12 厘米，铜边）
        const pts = [[-1.0, -1.45], [1.0, -1.45], [1.0, 1.45], [-1.0, 1.45]].map(([u, v]) => corner(u, v)); flo(pts, y + .12, marbleM); for (let i = 0; i < 4; i++) {const [p0, p1] = [pts[i], pts[(i + 1) % 4]], [x0_, z0_] = L2W(...p0), [x1_, z1_] = L2W(...p1), L = Math.hypot(x1_ - x0_, z1_ - z0_);
          add(new THREE.BoxGeometry(L, .12, .04).rotateY(Math.atan2(-(z1_ - z0_), x1_ - x0_)).translate((x0_ + x1_) / 2, y + .06, (z0_ + z1_) / 2), marbleM); add(new THREE.BoxGeometry(L, .015, .05).rotateY(Math.atan2(-(z1_ - z0_), x1_ - x0_)).translate((x0_ + x1_) / 2, y + .12, (z0_ + z1_) / 2), brassM);}}
      kit({y: y + .12}, 'tub', tbx, tbz, ta + PI / 2);
        if(fitted){const [x,z]=L2W(tbx,tbz); fit(scene,x,y+.12,z,TH+ta+PI/2,'spa');seal(scene);} blk(f, tbx - .75, tbx + .75, tbz - .75, tbz + .75);
      IA.push({f, x: tbx - Math.sin(ta) * 1.5, z: tbz - Math.cos(ta) * 1.5, r: 1.8, label: () => ['泡个澡', '窗边浴缸 · 看着海'], act: () => {const r = use({n: '泡澡', st: 40, mins: 30, cd: 180}); if (!r.ok) return; cutMid('<div style="font:600 34px Microsoft YaHei">♨</div><div style="margin-top:14px;font:15px Microsoft YaHei">45 层泡澡，窗外整片海</div>', 3, null, () => say('泡完澡', r.gain ? `泡了半个小时 · 体力 +${r.gain}` : '泡了半个小时 · 体力本来就是满的'));}});
      const vz = WZ + 4.6; if(kit(f, 'vanity', WX - .42, vz, -PI / 2)){
        // conrad_kit 中双圆镜的中心间距 1.2 米，镜片朝客房西侧。
        for(const dz of [-.6,.6])suiteMirror(WX-.161,y+1.6,vz+dz,-PI/2,.754,.754,true);
      } blk(f, WX - .75, WX, vz - 1.3, vz + 1.3);
      // 东南角玻璃淋浴间：大理石地台、两面玻璃（留门）、顶喷 + 墙上龙头；东墙北头一架铜毛巾架
      {const a = WX - 2.1, b = WZ + 1.9; bx(a, WX - .08, y, y + .06, WZ + .08, b, marbleM); bx(a - .02, a + .02, y + .06, y + 2.1, WZ + .08, b, glassM); bx(a, WX - 1.0, y + .06, y + 2.1, b - .02, b + .02, glassM);
        for (const [x0_, x1_, z0_, z1_] of [[a - .03, a + .03, WZ + .08, b + .03], [a - .03, WX - 1.0, b - .03, b + .03]]) bx(x0_, x1_, y + 2.1, y + 2.13, z0_, z1_, brassM);
        bx(WX - .5, WX - .08, y + 2.28, y + 2.3, WZ + 1.0, WZ + 1.04, brassM); cy(WX - .55, WZ + 1.02, .18, .18, y + 2.22, y + 2.26, brassM, 20); cy(WX - .14, WZ + 1.02, .05, .05, y + 1.0, y + 1.12, brassM, 10);
        blk(f, a - .08, a + .08, WZ, b + .05); blk(f, a - .08, WX - .95, b - .05, b + .08);
        const tz = vz + 2.2; for (const yy of [.5, .85, 1.2, 1.55]) bx(WX - .14, WX - .1, y + yy, y + yy + .03, tz - .35, tz + .35, brassM); for (const dz of [-.36, .36]) bx(WX - .16, WX - .1, y + .3, y + 1.7, tz + dz - .02, tz + dz + .02, brassM);
        bx(WX - .2, WX - .14, y + .9, y + 1.45, tz - .3, tz + .3, linenM); blk(f, WX - .3, WX, tz - .4, tz + .4);}
      IA.push({f, x: WX - 1.5, z: vz, r: 1.6, label: () => ['洗把脸', '双台盆'], act: () => say('洗了把脸', '清醒多了')});
      // 南墙里侧一条胡桃木矮柜（大理石台面、叠好的毛巾、藤编收纳篮、香薰），柜子上方一面长镜
      {const a = Math.max(xl + .7, cx - 23.5), b = D0 - .35, wal_ = M({color: '#7a5236', roughness: .5, emissive: '#26160a', emissiveIntensity: .2}); bx(a, b, y + .1, y + .8, WZ + .1, WZ + .58, wal_); bx(a - .03, b + .03, y + .8, y + .85, WZ + .08, WZ + .62, marbleM); bx(a, b, y, y + .1, WZ + .14, WZ + .54, darkStone);
        for (let k = 0; k < 3; k++) {const x = a + .5 + k * .32; for (let j = 0; j < 3; j++) bx(x - .13, x + .13, y + .85 + j * .07, y + .91 + j * .07, WZ + .2, WZ + .48, linenM);} cy(b - .45, WZ + .34, .16, .14, y + .85, y + 1.1, camelM, 14); cy(b - .9, WZ + .34, .05, .05, y + .85, y + 1.0, whiteM, 12);
        suiteMirror((a+b)/2,y+1.8,WZ+.105,0,b-a-.4,1);
        bx(a + .2, b - .2, y + 1.3, y + 2.3, WZ + .08, WZ + .1, M({color: '#c9d6dc', metalness: .6, roughness: .08, emissive: '#3a4a55', emissiveIntensity: .25}, false)); bx(a + .16, b - .16, y + 2.3, y + 2.34, WZ + .08, WZ + .12, brassM); blk(f, a - .1, b + .1, WZ, WZ + .7);}}
    // ===== 康莱德精修：卧室隔墙东边一间步入式衣帽间 —— 隔墙上两组开放衣柜、北边新砌一道墙再一组、中间首饰中岛 =====
    {const PX = cx - 8.8, CZ1 = cz - 7.45;
      for (const z of [cz - 13.5, cz - 10.45]) kit(f, 'wardrobe', PX + .36, z, PI / 2); blk(f, PX, PX + .7, cz - 15.1, cz - 8.9);
      bx(PX, cx - 1.2, y, y + 2.8, CZ1, CZ1 + .16, coreM); bx(PX, cx - 1.2, y + 2.8, y + 2.85, CZ1 - .02, CZ1 + .18, brassM); blk(f, PX, cx - 1.2, CZ1 - .1, CZ1 + .26);
      kit(f, 'wardrobe', PX + 3.4, CZ1 - .32, PI); blk(f, PX + 1.85, PX + 4.95, CZ1 - .7, CZ1);
      kit(f, 'island', PX + 3.6, cz - 11.4, PI / 2); blk(f, PX + 3.15, PX + 4.05, cz - 12.25, cz - 10.55);
      nop(f, PX, cx - 1.0, cz - 17, CZ1 + .3);
      IA.push({f, x: PX + 1.3, z: cz - 12.0, r: 1.6, label: () => ['打开衣柜', ''], act: () => say('衣柜里', '浴袍、拖鞋、熨好的衬衫，还有一把雨伞')});}
    // 客厅：L 形沙发 + 茶几 + 电视墙；书桌；迷你吧
    if(fitted&&!signature){
      const [x,z]=L2W(cx+12,cz-7);
      if(inPoly(f.walk,cx+12,cz-7))fit(scene,x,y,z,TH,'hotel');
      seal(scene);
    }
    const lvx = cx + 12, lvz = cz - 7; if (inPoly(f.walk, lvx, lvz)) {if(!signature)kit(f, 'sofa3', lvx - .1, lvz - .12, 0); kit(f, 'arm', lvx + 1.85, lvz + 1.4, -PI / 2); kit(f, 'ctable', lvx - .3, lvz + 1.5, 0);   // 康莱德精修：三人沙发 + 扶手椅 + 椭圆茶几（Blender 套件）
      blk(f, lvx - 2.3, lvx + 2.3, lvz - .7, lvz + .55); blk(f, lvx + 1.3, lvx + 2.3, lvz + .4, lvz + 2.3);
      IA.push({f, x: signature?lvx-1.39:lvx, z: lvz + 1.27, r: 1.8, label: () => ['坐沙发', '套房客厅'], act: () => seat(f, lvx, lvz - (signature?.28:.05), -.5, [0, 1], [lvx - 1.2, lvz + 1.4])});
      bx(lvx - 1.6, lvx + 1.6, y + .9, y + 2.7, lvz + 4.6, lvz + 4.7, blackM); pl(3, 1.7, lvx, y + 1.8, lvz + 4.58, 0, -1, tvM); bx(lvx - 2, lvx + 2, y, y + .45, lvz + 4.2, lvz + 4.7, woodM); blk(f, lvx - 2.1, lvx + 2.1, lvz + 4.1, lvz + 4.8);
      IA.push({f, x: lvx, z: lvz + 3.2, r: 1.8, label: () => [tvOn ? '关电视' : '开电视', ''], act: () => {tvOn = !tvOn; tvM.emissiveIntensity = tvOn ? 1 : 0; say(tvOn ? '电视开了' : '电视关了');}});}
    {const dx_ = cx + 4, dz_ = z0 + 4; if (inPoly(f.walk, dx_, dz_)) {bx(dx_ - 1.1, dx_ + 1.1, y + .72, y + .76, dz_ - .4, dz_ + .4, woodM); for (const s of [-1, 1]) bx(dx_ + s * 1 - .04, dx_ + s * 1 + .04, y, y + .72, dz_ - .35, dz_ + .35, brassM); cy(dx_ + .6, dz_, .12, .16, y + .76, y + 1.1, linenM, 14); blk(f, dx_ - 1.2, dx_ + 1.2, dz_ - .5, dz_ + .5);
      IA.push({f, x: dx_, z: dz_ + 1.3, r: 1.6, label: () => ['写张明信片', '书桌'], act: () => say('写了张明信片', '「寄自世茂海峡大厦 45 层」')});}}
    {const mx = cx + 7, mz = cz + 5.2; bx(mx - .6, mx + .6, y, y + .9, mz - .3, mz + .3, woodM); bx(mx - .62, mx + .62, y + .9, y + .94, mz - .32, mz + .32, marbleM); for (let k = 0; k < 4; k++) cy(mx - .4 + k * .26, mz, .035, .03, y + .94, y + 1.16, [redM, greenM, whiteM, brassM][k], 8); blk(f, mx - .7, mx + .7, mz - .4, mz + .4);
      IA.push({f, x: mx, z: mz + 1.2, r: 1.5, label: () => ['开迷你吧', '¥20 · 体力 +10'], act: () => {ctx.tablePlay.eat({where:'康莱德',cd:0,n: '迷你吧椰子水', p: 20, st: 10, kind: 'food', id: 'hotel_minibar', d: '45F 套房迷你吧里的冰椰子水'})}});}
  }

  await yieldT();
  // ---- 55F 云上厦门观光厅：咖啡座、纪念品、投币望远镜、长凳、介绍牌 ----
  let scope = false;
  {const f = F('obs'), y = f.y, [cx, cz] = f.c, [x0, x1, z0, z1] = f.bx, c3 = f.core[3];
    pl(8, 1.6, cx, y + 4.78, c3 + .13, 0, 1, signM('云上厦门', '55F · 238 米', '#0e2a4a', '#ffffff', 512, 128));   // 康莱德精修查招牌：原来 y+4.6 下沿压住电梯楼层牌上沿 5 厘米，抬高
    const kx=cx+9,kz=cz+1;
    blk(f,kx-2.5,kx+2.5,kz-.6,kz+1.9);staff(f,kx+.339,kz+.9,PI,{shirt:'#347776',pants:'#392f38',hair:'#412322'});
    IA.push({f, x: kx, z: kz - 1.6, r: 2.2, label: () => ['买杯咖啡', '55 层咖啡座 · ¥32 · 体力 +10'], act: () => {ctx.tablePlay.eat({cd:0,n: '云上拿铁', p: 32, st: 10, kind: 'food', id: 'hotel_coffee', d: '55F 云上厦门咖啡座的拿铁，坐在 238 米高的地方喝', where: '云上厦门'})}});
    for (const [tx, tz] of [[kx - 3, kz - 4.5], [kx + 1, kz - 5], [kx + 4.5, kz - 3.5]]) if (inPoly(f.walk, tx, tz)) {cy(tx, tz, .45, .45, y + .72, y + .75, marbleM, 24); cy(tx, tz, .05, .07, y, y + .72, steelM, 8); for (const a of [0, PI]) {const [ax, az] = [tx + Math.cos(a) * .75, tz + Math.sin(a) * .75]; cy(ax, az, .2, .2, y + .44, y + .48, camelM, 14); cy(ax, az, .02, .02, y, y + .44, steelM, 6);} blk(f, tx - .55, tx + .55, tz - .55, tz + .55);}
    const gx=cx-9,gz=cz+1;blk(f,gx-2.5,gx+2.5,gz-.6,gz+1.6);
    IA.push({f, x: gx, z: gz - 1.6, r: 2.2, label: () => ['买个纪念品', '云上厦门 · 伴手礼 · ¥40'], act: () => {const nm = pick(['双子塔造型冰箱贴', '鼓浪屿钢琴音乐盒', '白鹭明信片一套', '一盒馅饼']), r = use({n: nm, p: 40, kind: 'bag', id: nm === '一盒馅饼' ? 'xb' : nm, d: '云上厦门 55F 纪念品店', where: '云上厦门'}); if (!r.ok) return; say('买了一个', `${nm} · ¥40 · 放进背包了`);}});
    // 四个角各一台投币望远镜
    const raw = f.walk; for (let k = 0; k < 4; k++) {const p = raw[Math.floor(k * raw.length / 4)], [tx, tz] = [p[0] + (cx - p[0]) * .08, p[1] + (cz - p[1]) * .08];
      cy(tx, tz, .05, .07, y, y + 1.1, steelM, 10); add(new THREE.CylinderGeometry(.09, .12, .5, 14).rotateX(PI / 2 - .15).rotateY(TH + Math.atan2(p[0] - cx, p[1] - cz)).translate(...((a) => [a[0], y + 1.25, a[1]])(L2W(tx, tz))), M({color: '#2f6fc0', metalness: .4, roughness: .4})); blk(f, tx - .35, tx + .35, tz - .35, tz + .35);
      const dir = [p[0] - cx, p[1] - cz], dl = Math.hypot(...dir); IA.push({f, x: tx - dir[0] / dl * 1.1, z: tz - dir[1] / dl * 1.1, r: 1.6, label: () => ['看望远镜', '投币 ¥5 · 鼠标转方向'], act: () => {if (!use({n: '投币望远镜', p: 5, where: '云上厦门'}).ok) return; seat(f, tx - dir[0] / dl * .7, tz - dir[1] / dl * .7, 0, [dir[0] / dl, dir[1] / dl], [tx - dir[0] / dl * 1.6, tz - dir[1] / dl * 1.6], 'scope'); scope = true; ctx.camera.fov = 14; ctx.camera.updateProjectionMatrix(); say('投币望远镜 · ¥5', '找找鼓浪屿、演武大桥、厦大 · F 放下');}});}
    // 两条长凳 + 介绍牌
    for (const s of [-1, 1]) {const lx = cx + s * 4, lz = z1 - 4; if (!inPoly(f.walk, lx, lz)) continue; bx(lx - 1.5, lx + 1.5, y + .38, y + .45, lz - .3, lz + .3, woodM); for (const d of [-1.3, 1.3]) bx(lx + d - .05, lx + d + .05, y, y + .38, lz - .25, lz + .25, steelM); blk(f, lx - 1.6, lx + 1.6, lz - .4, lz + .4);
      IA.push({f, x: lx, z: lz - 1.2, r: 1.6, label: () => ['坐长凳看海', ''], act: () => seat(f, lx, lz, -.55, [0, 1], [lx, lz - 1.3])});}
    {const lx = cx + 6.5, lz = cz - 8; if (inPoly(f.walk, lx, lz)) {bx(lx - 1.2, lx + 1.2, y, y + 1.6, lz - .1, lz + .1, darkM); pl(2.2, 1.3, lx, y + .95, lz - .12, 0, -1, signM('世茂海峡大厦', '约 300 米 · 两座帆形塔楼', '#0e2a4a', '#ffffff', 512, 160)); blk(f, lx - 1.3, lx + 1.3, lz - .2, lz + .2);
      IA.push({f, x: lx, z: lz - 1.4, r: 1.8, label: () => ['看介绍牌', ''], act: () => say('世茂海峡大厦', '两座帆形塔楼，高的那座约 300 米 · 康莱德酒店在 37~54 层 · 云上厦门观光厅在 55 层')});}}}

  await yieldT();
  const jump=skyJump(ctx,F('sky'),SKY,L2W,TH,(a,b)=>say(a,b));
  // ---- 58F 户外空中步道：从 +z 那面伸出去一条玻璃底步道，护栏、安全绳桩；能高空速降 ----
  {const f = F('sky'), y = f.y, {x0, x1, z0, z1} = SKY;
    if(!promenade){
    bx(x0, x1, y - .3, y - .02, z0, z1, M({color: '#bfe6f5', transparent: true, opacity: .35, roughness: .05, metalness: .2, depthWrite: false}, false)); for (let lx = x0; lx <= x1; lx += 1.5) bx(lx - .04, lx + .04, y - .35, y - .02, z0, z1, aluM);
    for (const [a, b, c, d] of [[x0, x0 + .05, z0, z1], [x1 - .05, x1, z0, z1], [x0, x1, z1 - .05, z1]]) {bx(a, b, y, y + 1.2, c, d, glassM); bx(a - .03, b + .03, y + 1.18, y + 1.25, c - .03, d + .03, steelM);}
    for (let k = 0; k < 5; k++) {const lx = x0 + 1 + k * (x1 - x0 - 2) / 4; cy(lx, z1 - .4, .06, .06, y, y + 1.4, M({color: '#e8a33d', roughness: .5}), 8);}
    }
    pl(2.6, .65, f.c[0] + 4.85, y + 3.5, f.core[3] + .13, 0, 1, signM('步道 →', 'SKY WALK', '#154765', '#ffffff', 256, 64));   // 康莱德精修查招牌：原来正挂在电梯楼层牌前面、下沿还被门套压着，挪到右边墙面
    blk(f,f.c[0]-5.2,f.c[0]+1.69,f.core[2]-.82,f.core[2]);
    IA.push({f, x: f.c[0] - 2, z: f.core[2] - 1.5, r: 2, label: () => [harness ? '已经系好安全绳' : '穿安全装备', '储物柜 · 安全绳、头盔'], act: () => {harness = true; say('装备穿好了', '安全绳扣好 · 去外面的玻璃步道');}});
    IA.push({f,x:(x0+x1)/2,z:z1-1.36,r:2.36,
      label:()=>['云端蹦极 · 高空速降',harness?'选择项目 · 第一人称':'穿安全装备并选择项目'],
      act:()=>{harness=true;jump.choose();}});}

  await yieldT();
  // =================== 沿窗一圈摆家具组：别让大平面空着 ===================
  // 每隔 8~9 米一组：两张扶手椅朝窗外 + 边几 + 台灯；隔一组换成绿植加落地灯；离已有家具、核心筒太近就跳过
  const obox = (lx, lz, ang, w, h, d, y0, m, ox = 0, oz = 0) => {const c = Math.cos(ang), s = Math.sin(ang), px = lx + ox * c + oz * s, pz = lz - ox * s + oz * c, [x, z] = L2W(px, pz);
    blob(px, pz, w, d, ang, y0, h, m); return add(boxGeo(w, h, d, m).rotateY(TH + ang).translate(x, y0 + h / 2, z), m);};
  const armchair = (f, lx, lz, ang, m) => {const y = f.y; obox(lx, lz, ang, .8, .36, .75, y + .1, m); obox(lx, lz, ang, .8, .55, .16, y + .46, m, 0, -.33); for (const s_ of [-1, 1]) obox(lx, lz, ang, .14, .3, .75, y + .3, m, s_ * .37, 0); obox(lx, lz, ang, .7, .1, .65, y, darkM);};
  const plant = (f, lx, lz) => {const y = f.y; cy(lx, lz, .38, .3, y, y + .7, whiteM, 16); if(refinedHome){const [x,z]=L2W(lx,lz);add(crown(THREE,x,y+.7,z,.94),greenM);}
    else {sp(lx, y + 1.35, lz, .6, greenM, 1, 1.35, 1); sp(lx + .25, y + 1.9, lz - .15, .38, greenM);}};
  const floorLamp = (f, lx, lz) => {const y = f.y; cy(lx, lz, .16, .16, y, y + .03, brassM, 12); cy(lx, lz, .015, .015, y, y + 1.55, brassM, 6); cy(lx, lz, .2, .26, y + 1.5, y + 1.8, linenM, 16); const [x, z] = L2W(lx, lz); add(new THREE.CircleGeometry(.19, 14).rotateX(PI / 2).translate(x, y + 1.51, z), lightM);};
  const near = (f, lx, lz, d) => BL.some(b => b[0] === f && lx > b[1] - d && lx < b[2] + d && lz > b[3] - d && lz < b[4] + d) || NOP.some(b => b[0] === f && lx > b[1] - d && lx < b[2] + d && lz > b[3] - d && lz < b[4] + d);
  for (const f of FL) {if (f.k === 'mall' || f.k === 'sky') continue; const r = inset(f.raw, 3.0), [cx, cz] = f.c; let acc_ = 0, n = 0; const step = f.k === 'obs' ? 7 : 8.5;
    for (let i = 0; i < r.length; i++) {const [a, b] = r[i], [c, d] = r[(i + 1) % r.length], L = Math.hypot(c - a, d - b); acc_ += L; if (acc_ < step) continue; acc_ = 0;
      const lx = a, lz = b; if (near(f, lx, lz, 1.6) || (f.k === 'sky' && lz > SKY.zm - 4)) continue;
      const out = Math.atan2(lx - cx, lz - cz), k = n++;
      if (f.k === 'obs') {obox(lx, lz, out, 2.4, .08, .5, f.y + .4, woodM); for (const s_ of [-1, 1]) obox(lx, lz, out, .08, .4, .45, f.y, steelM, s_ * 1.05, 0); BL.push([f, lx - 1.3, lx + 1.3, lz - 1.3, lz + 1.3, Math.sin(out), Math.cos(out)]);
        IA.push({f, x: lx - Math.sin(out) * 1.2, z: lz - Math.cos(out) * 1.2, r: 1.5, label: () => ['坐长凳看海', '55 层 · 238 米'], act: () => seat(f, lx, lz, -.55, [Math.sin(out), Math.cos(out)], [lx - Math.sin(out) * 1.3, lz - Math.cos(out) * 1.3])}); continue;}
      if (k % 3 === 2) {plant(f, lx, lz); floorLamp(f, lx - Math.cos(out) * 1.2, lz + Math.sin(out) * 1.2); BL.push([f, lx - .6, lx + .6, lz - .6, lz + .6]); continue;}
      const m = [velvetM, camelM, creamM][k % 3], px = Math.cos(out) * .7, pz = -Math.sin(out) * .7;
      armchair(f, lx + px, lz + pz, out, m); armchair(f, lx - px, lz - pz, out, m);
      cy(lx - Math.sin(out) * .35, lz - Math.cos(out) * .35, .28, .28, f.y + .55, f.y + .58, marbleM, 18); cy(lx - Math.sin(out) * .35, lz - Math.cos(out) * .35, .04, .04, f.y, f.y + .55, brassM, 8);
      if (f.k !== 'room' || k % 2) cy(lx - Math.sin(out) * .35, lz - Math.cos(out) * .35, .06, .09, f.y + .58, f.y + .66, whiteM, 10);
      BL.push([f, lx - 1.3, lx + 1.3, lz - 1.3, lz + 1.3]);
      IA.push({f, x: lx - Math.sin(out) * 1.4, z: lz - Math.cos(out) * 1.4, r: 1.6, label: () => ['坐扶手椅看海', f.n], act: () => seat(f, lx + px, lz + pz, -.5, [Math.sin(out), Math.cos(out)], [lx - Math.sin(out) * 1.6, lz - Math.cos(out) * 1.6])});}
    // 地毯：每层在中间核心筒前后各铺一块
    if (f.k !== 'obs') for (const dz of [-1, 1]) {const lz0 = dz < 0 ? f.core[2] - 9 : f.core[3] + 3, lz1 = dz < 0 ? f.core[2] - 3 : f.core[3] + 9, ok = [[f.c[0] - 6, lz0], [f.c[0] + 6, lz1]].every(([a, b]) => inPoly(f.walk, a, b)); if (ok) flo([[f.c[0] - 6, lz0], [f.c[0] + 6, lz0], [f.c[0] + 6, lz1], [f.c[0] - 6, lz1]], f.y + .012, carpetM);}}
  // 55F 玻璃上贴方向牌：按真实方位算出的「鼓浪屿 →  x 公里」
  {const f = F('obs'), [cx, cz] = f.c, [wcx, wcz] = L2W(cx, cz), r = inset(f.raw, .45);
    const want = ['鼓浪屿', '演武大桥', '厦门大学', '帝景苑', '东渡邮轮中心', '中山路', '环岛路', '胡里山炮台'];
    for (const nm of want) {const sp_ = (ctx.spots || []).find(q => q.name.includes(nm)); if (!sp_) continue; const dx = sp_.x - wcx, dz = sp_.z - wcz, dist = Math.hypot(dx, dz); if (dist < 200) continue;
      const [ldx, ldz] = [dx * cs - dz * sn, dx * sn + dz * cs], ang = Math.atan2(ldx, ldz); let best = null, bd = 1e9;
      for (const p of r) {const a = Math.atan2(p[0] - cx, p[1] - cz), d_ = Math.abs(Math.atan2(Math.sin(a - ang), Math.cos(a - ang))); if (d_ < bd) {bd = d_; best = p;}}
      const t = ctexC(cvs(256, 64, q => {q.fillStyle = 'rgba(14,42,74,.85)'; q.fillRect(0, 0, 256, 64); q.fillStyle = '#ffd23f'; q.font = 'bold 26px "Microsoft YaHei",sans-serif'; q.fillText(nm + ' →', 12, 30); q.fillStyle = '#fff'; q.font = '18px "Microsoft YaHei",sans-serif'; q.fillText(`${(dist / 1000).toFixed(1)} 公里`, 12, 54);}));
      const [x, z] = L2W(best[0], best[1]), geo = new THREE.PlaneGeometry(1.4, .35).rotateY(TH + Math.atan2(cx - best[0], cz - best[1])).translate(x, f.y + 1.7, z), me = new THREE.Mesh(geo, M({map: t, transparent: true, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .5, side: DS}, false)); scene.add(me);}}

  {const f = F('sky'), dc = L2W((SKY.x0 + SKY.x1) / 2, (SKY.zm + SKY.skin) / 2), C = new THREE.Vector3(dc[0], f.y + 2.2, dc[1]), AX = new THREE.Vector3(cs, 0, -sn), AZ = new THREE.Vector3(sn, 0, cs), HS = new THREE.Vector3((SKY.x1 - SKY.x0) / 2 - .3, 2.2, (SKY.skin - SKY.zm) / 2 + 2.5);
    const rc = new THREE.Raycaster(), seen = new Set(), meshes = []; rc.camera = ctx.camera; scene.traverse(q => {if (q.isMesh && !q.isInstancedMesh && q.geometry && q.material && !Array.isArray(q.material) && q.material.userData.cast === undefined) meshes.push(q);});
    for (const dxl of [-4, -2, 0, 2, 4]) for (const dyl of [.5, 2, 3.5]) {const [ox, oz] = L2W(f.c[0] + dxl, f.c[1]), [tx, tz] = L2W(f.c[0] + dxl, SKY.z1 + 2); rc.set(new THREE.Vector3(ox, f.y + dyl, oz), new THREE.Vector3(tx - ox, 0, tz - oz).normalize()); rc.far = 60;
      for (const h of rc.intersectObjects(meshes, false)) {const m = h.object.material; if (Array.isArray(m) || seen.has(m) || acc.has(m)) continue; const [hl, hz] = W2L(h.point.x, h.point.z); if (hz < SKY.zm - .5 || hz > SKY.skin + 2) continue; seen.add(m);}}
    // v792：两座楼可能共用同一个材质（tw_a_glass、towers_plain），一个材质里放 4 个门洞位，每座楼往里登记自己的门洞；着色器只注入一次
    for (const m of seen) {let d = m.userData.skyDoors;
      if (!d) {const V = () => Array.from({length: 4}, () => new THREE.Vector3()); d = m.userData.skyDoors = {C: V(), X: V(), Z: V(), H: V(), n: 0};
        const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => '';
        m.onBeforeCompile = (sh, r) => {if (prev) prev(sh, r); sh.uniforms.uDC = {value: d.C}; sh.uniforms.uDX = {value: d.X}; sh.uniforms.uDZ = {value: d.Z}; sh.uniforms.uDH = {value: d.H};
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDoorW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDoorW=(modelMatrix*vec4(transformed,1.)).xyz;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDoorW;uniform vec3 uDC[4],uDX[4],uDZ[4],uDH[4];').replace('void main() {', 'void main() {\n for(int si=0;si<4;si++){vec3 sdq=vDoorW-uDC[si]; if(abs(dot(sdq,uDX[si]))<uDH[si].x&&abs(sdq.y)<uDH[si].y&&abs(dot(sdq,uDZ[si]))<uDH[si].z) discard;}');};
        m.customProgramCacheKey = () => prevKey() + '|skydoor'; m.needsUpdate = true;}
      if (d.n < 4) {d.C[d.n].copy(C); d.X[d.n].copy(AX); d.Z[d.n].copy(AZ); d.H[d.n].copy(HS); d.n++;}}}   // 没用的位半径是 0，不挖

  await yieldT();
  // =================== 好玩的东西：玻璃地板、拍照框、云上邮局集章、大堂钢琴、服务铃、客房送餐 ===================
  // 存档 xm.tower：四枚纪念章、登顶证书领没领过、房卡（房号）；安全装备不存（只在 58F 这一趟有效）
  const STAMPN = ['37F 康莱德', '45F 海景套房', '55F 云上厦门', '58F 空中步道'], TS = (() => {try {return JSON.parse(localStorage.getItem('xm.tower')) || {};} catch (e) {return {};}})();
  const stamps = new Set(Array.isArray(TS.stamps) ? TS.stamps.filter(k => STAMPN.includes(k)) : []); let certGot = !!TS.cert;
  // （这两行原来在文件末尾；分段建时中途就会有每帧回调、按键监听跑起来，要先声明好）
  let key = typeof TS.key === 'string' ? TS.key : null, harness = false, hold = null, sitK = null, menu = null, fx = null;
  const P_ = () => ctx.__P;
  const saveT = () => {try {localStorage.setItem('xm.tower', JSON.stringify({stamps: [...stamps], cert: certGot, key}));} catch (e) {}};
  // 复访同一盖章台也可以预览，集齐后四枚章按楼层印在证书上。
  const strip = document.createElement('div');
  strip.id = 'tower-stamps';
  strip.style.cssText = 'display:none;position:fixed;left:50%;bottom:23%;transform:translateX(-50%);max-width:94vw;z-index:31;pointer-events:none;border-radius:18px;padding:9px;background:#fff7e8ed;box-shadow:0 5px 18px #2c1b1136';
  document.body.appendChild(strip);
  let stampT = 0;
  const stampsHTML = () => STAMPN.map((name,i) => `<span style="display:inline-grid;justify-items:center;gap:3px;font:bold 12px sans-serif;color:#67401e;width:min(18vw,70px)">
    ${stamps.has(name) ? itemPic(name,52) : '<span style="width:46px;height:46px;border:2px dashed #ccb997;border-radius:50%"></span>'}
    ${name.split(' ')[0]}</span>`).join('');
  const stamp = (k) => {
    const repeat = stamps.has(k);
    if (!repeat) stamps.add(k);
    strip.innerHTML = stampsHTML();
    strip.style.display = 'flex';
    stampT = 3.5;
    if (repeat) {say('这一层的章已经盖过了', `已集 ${stamps.size}/4 枚`); return;} saveT(); blip(520); setTimeout(() => blip(390), 120);
    if (stamps.size === 4) say('四枚纪念章集齐了！', '去 55F 云上邮局领一张「双子塔登顶证书」'); else say(`盖了一个「${k}」纪念章`, `已集 ${stamps.size}/4 枚 · 每层都有一个盖章台`);};
  // 每层电梯口旁边一个盖章台
  for (const f of FL) {if (f.k === 'mall') continue; const lx = f.c[0] + 4.6, lz = f.core[3] + 2.2; cy(lx, lz, .35, .4, f.y, f.y + .95, woodM, 16); cy(lx, lz, .38, .38, f.y + .95, f.y + 1.0, brassM, 16); cy(lx - .1, lz, .06, .07, f.y + 1.0, f.y + 1.12, redM, 12); bx(lx + .02, lx + .26, f.y + 1.0, f.y + 1.01, lz - .12, lz + .12, whiteM);
    blk(f, lx - .45, lx + .45, lz - .45, lz + .45); const nm = STAMPN[FL.indexOf(f) - 1]; IA.push({f, x: lx + 1.1, z: lz, r: 1.4, label: () => [stamps.has(nm) ? '已盖过章' : '盖纪念章', `集章 ${stamps.size}/4 · ${nm}`], act: () => stamp(nm)});}
  // 55F 云上邮局：明信片墙 + 投递邮筒；集齐四枚章领证书
  {const f = F('obs'), [cx, cz] = f.c, lx = cx - 4, lz = f.core[2] - 2.6;
    bx(lx - 2, lx + 2, f.y, f.y + 2.6, lz - .1, lz + .1, M({color: '#1f5a3a', roughness: .6})); for (let k = 0; k < 16; k++) pl(.45, .3, lx - 1.6 + (k % 6) * .62, f.y + .8 + Math.floor(k / 6) * .5, lz - .11, 0, -1, artM[k % artM.length]);
    pl(3, .5, lx, f.y + 2.35, lz - .12, 0, -1, signM('云上邮局', '', '#1f5a3a', '#ffe9b0', 256, 64));
    cy(lx + 3, lz - .2, .3, .3, f.y, f.y + 1.1, M({color: '#1f7a3a', roughness: .4}), 18); sp(lx + 3, f.y + 1.1, lz - .2, .3, M({color: '#1f7a3a', roughness: .4}), 1, .6, 1); bx(lx + 2.85, lx + 3.15, f.y + .85, f.y + .88, lz - .52, lz - .48, blackM);
    blk(f, lx - 2.1, lx + 3.4, lz - .5, lz + .2);
    IA.push({f, x: lx, z: lz - 1.4, r: 1.8, label: () => [stamps.size === 4 ? (certGot ? '再看看登顶证书' : '领登顶证书') : '寄一张明信片', stamps.size === 4 ? (certGot ? '证书已经领过了' : '四枚纪念章集齐了') : '云上邮局 · 盖「云上厦门」邮戳'], act: () => {if (stamps.size === 4) {cert(); return;} blip(700); say('明信片寄出去了', '盖着「云上厦门 · 238 米」邮戳，过几天到家');}});}
  const certEl = document.createElement('div'); certEl.style.cssText = 'position:fixed;left:50%;top:46%;transform:translate(-50%,-50%) rotate(-2deg);z-index:31;display:none;box-sizing:border-box;width:min(420px,90vw);padding:22px 16px;border-radius:6px;background:#fbf4e2;box-shadow:0 0 0 8px #c9a35a,0 30px 80px rgba(0,0,0,.5);font:16px "KaiTi","STKaiti",serif;color:#5a3a1a;text-align:center;pointer-events:none';
  certEl.id = 'tower-certificate';
  certEl.innerHTML = itemPic('登顶证书',63) + '<div style="font-size:30px;letter-spacing:8px;color:#b3261e">登 顶 证 书</div><div style="margin:16px 0;line-height:1.9">兹证明您已登上<br><b>世茂海峡大厦</b><br>集齐 37F · 45F · 55F · 58F 四枚纪念章</div><div class="tower-print" style="margin:12px auto"></div><div style="font-size:13px;opacity:.7">云上厦门 · 海拔 238 米</div>'; document.body.appendChild(certEl);
  let certT = 0; const cert = () => {
    stampT = 0;
    strip.style.display = 'none';
    certEl.querySelector('.tower-print').innerHTML = stampsHTML();
    certEl.style.display = 'block'; certT = 4.5; blip(784); setTimeout(() => blip(1046), 150); if (certGot) {say('登顶证书', '已经领过了，在背包里'); return;} certGot = true; saveT(); use({n: '登顶证书', kind: 'bag', id: '登顶证书', d: '集齐世茂海峡大厦 A 塔 37F · 45F · 55F · 58F 四枚纪念章', where: '云上厦门'}); say('领到了「登顶证书」', '恭喜！放进背包了');};
  // 55F 玻璃地板：踩上去屏幕会「裂」一下
  const GF = (() => {const f = F('obs'), [cx] = f.c, z0 = f.bx[2] + 3.2; return {x0: cx - 2.5, x1: cx + 2.5, z0, z1: z0 + 3.6};})();
  {const f = F('obs'), t = ctexC(cvs(256, 192, (q, w, h) => {q.fillStyle = '#0d1a26'; q.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) {q.fillStyle = `rgba(${150 + rn() * 80},${150 + rn() * 80},${150 + rn() * 80},.5)`; q.fillRect(rn() * w, rn() * h, 6 + rn() * 26, 6 + rn() * 26);} q.strokeStyle = 'rgba(255,220,150,.7)'; q.lineWidth = 3; for (let k = 0; k < 4; k++) {q.beginPath(); q.moveTo(0, rn() * h); q.lineTo(w, rn() * h); q.stroke();} q.fillStyle = 'rgba(160,210,240,.25)'; q.fillRect(0, 0, w, h);}));
    bx(GF.x0, GF.x1, f.y - .01, f.y + .015, GF.z0, GF.z1, M({map: t, roughness: .05, metalness: .2, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25}, false));
    for (const [a, b, c, d] of [[GF.x0 - .06, GF.x0, GF.z0, GF.z1], [GF.x1, GF.x1 + .06, GF.z0, GF.z1], [GF.x0, GF.x1, GF.z0 - .06, GF.z0], [GF.x0, GF.x1, GF.z1, GF.z1 + .06]]) bx(a, b, f.y, f.y + .03, c, d, steelM);
    pl(2.4, .4, (GF.x0 + GF.x1) / 2, f.y + 1.2, GF.z1 + .6, 0, -1, signM('玻璃观景地板', '胆小慎入 · 脚下 238 米', '#0e2a4a', '#ffd23f', 256, 64));}
  const crack = document.createElement('div'); crack.style.cssText = 'position:fixed;inset:0;z-index:29;display:none;pointer-events:none;opacity:0';
  crack.innerHTML = '<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0"><g stroke="rgba(255,255,255,.85)" stroke-width=".25" fill="none">' + Array.from({length: 14}, (_, i) => {const a = i / 14 * 6.283 + rn() * .3; let x = 50, y = 62, d = `M${x} ${y}`; for (let k = 0; k < 5; k++) {x += Math.cos(a + (rn() - .5) * .8) * (4 + rn() * 6); y += Math.sin(a + (rn() - .5) * .8) * (4 + rn() * 6); d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;} return `<path d="${d}"/>`;}).join('') + '</g></svg>';
  document.body.appendChild(crack); let crackT = 0, onGlass = false;
  // 55F 拍照框：按 F 真的拍一张（截当前画面，做成拍立得）
  {const f = F('obs'), [cx] = f.c, lx = cx + 10, lz = f.bx[2] + 4; if (inPoly(f.walk, lx, lz)) {for (const s_ of [-1, 1]) bx(lx + s_ * 1.1 - .08, lx + s_ * 1.1 + .08, f.y, f.y + 2.4, lz - .08, lz + .08, M({color: '#e8c46a', metalness: .5, roughness: .3})); bx(lx - 1.2, lx + 1.2, f.y + 2.32, f.y + 2.5, lz - .08, lz + .08, M({color: '#e8c46a', metalness: .5, roughness: .3}));
    pl(2.2, .35, lx, f.y + 2.7, lz, 0, 1, signM('云上厦门 · 打卡', '', '#b3261e', '#ffe9b0', 256, 48)); blk(f, lx - 1.3, lx - .9, lz - .2, lz + .2); blk(f, lx + .9, lx + 1.3, lz - .2, lz + .2);
    IA.push({f, x: lx, z: lz + 1.6, r: 1.8, label: () => ['拍张打卡照', '站在框后面，背后就是海'], act: () => photo()});}}
  const ph = document.createElement('div'); ph.style.cssText = 'position:fixed;right:40px;bottom:120px;z-index:31;display:none;padding:12px 12px 40px;background:#fff;box-shadow:0 12px 40px rgba(0,0,0,.45);transform:rotate(4deg);font:15px "Microsoft YaHei",sans-serif;color:#333;text-align:center;pointer-events:none';
  document.body.appendChild(ph); const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;z-index:32;background:#fff;opacity:0;pointer-events:none'; document.body.appendChild(flash); let phT = 0, flashT = 0;
  function photo() {try {ctx.renderer.render(scene, ctx.camera); const url = ctx.renderer.domElement.toDataURL('image/jpeg', .8); ph.innerHTML = `<img src="${url}" style="display:block;width:260px;height:180px;object-fit:cover"><div style="position:absolute;left:0;right:0;bottom:10px">云上厦门 · 238 米 · ${new Date().toLocaleDateString('zh-CN')}</div>`; ph.style.display = 'block'; phT = 5; flashT = .5; blip(1500);} catch (e) {say('相机出了点问题');}}
  // 37F 大堂：三角钢琴（数字键 1-8 弹，P 自动弹）、前台服务铃
  const NOTE = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25];
  const tone = (fq, t0, dur = 1.3, vol = .2) => {try {AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const o = AC.createOscillator(), o2 = AC.createOscillator(), gn = AC.createGain(), g2 = AC.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = fq; o2.frequency.value = fq * 2; g2.gain.value = .25; o.connect(gn); o2.connect(g2); g2.connect(gn); gn.connect(audioOut(AC,'ui'));
    const t = AC.currentTime + (t0 || 0); gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + .012); gn.gain.exponentialRampToValueAtTime(.0008, t + dur); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);} catch (e) {}};
  const SONG = [[5, .5], [3, .25], [5, .25], [8, 1], [6, .5], [8, .25], [6, .25], [5, 1], [5, .5], [1, .25], [2, .25], [3, .5], [2, .25], [1, .25], [2, 1.5]];   // 自己编的一小段曲子
  {const f = F('lobby'), [cx, cz] = f.c, PX = cx - 12, PZ = cz + 9; if (inPoly(f.walk, PX, PZ + 2)) {const y = f.y, sh = new THREE.Shape(), pts = [[-.75, 0], [.75, 0], [.75, .95]]; for (let k = 1; k <= 12; k++) {const t = k / 12; pts.push([.75 - t * .55 - Math.sin(t * PI) * .12, .95 + t * 1.0]);} pts.push([-.25, 2.0], [-.6, 1.85], [-.75, 1.55]); pts.forEach(([a, b], i) => i ? sh.lineTo(a, -b) : sh.moveTo(a, -b));
    const [x, z] = L2W(PX, PZ); add(new THREE.ExtrudeGeometry(sh, {depth: .3, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2}).rotateX(-PI / 2).rotateY(TH).translate(x, y + .62, z), blackM);
    for (const [a, b] of [[-.6, .25], [.6, .25], [-.1, 1.7]]) cy(PX + a, PZ + b, .06, .045, y, y + .62, blackM, 10);
    bx(PX - .72, PX + .72, y + .68, y + .74, PZ - .3, PZ, blackM); bx(PX - .7, PX + .7, y + .74, y + .76, PZ - .26, PZ - .02, whiteM); for (let k = 0; k < 36; k++) {if (k % 7 === 2 || k % 7 === 6) continue; const kx = PX - .68 + k * .038; bx(kx, kx + .02, y + .76, y + .78, PZ - .18, PZ - .02, blackM);}
    bx(PX - .45, PX + .45, y + .42, y + .5, PZ - .95, PZ - .6, blackM); blk(f, PX - .85, PX + .85, PZ - .05, PZ + 2.05); blk(f, PX - .5, PX + .5, PZ - 1, PZ - .55);
    IA.push({f, x: PX, z: PZ - 1.5, r: 1.6, label: () => ['弹钢琴', '数字键 1-8 弹音阶 · P 自动弹一段 · F 起身'], act: () => {seat(f, PX, PZ - .78, -.5, [0, 1], [PX - 1.3, PZ - 1.4], 'piano'); say('三角钢琴', '数字键 1-8 弹 · P 自动弹一段');}});}}
  const playSong = () => {let t = 0; for (const [d, l] of SONG) {tone(NOTE[d - 1], t, Math.max(.6, l * 1.2)); t += l * .55;}};
  addEventListener('keydown', e => {if (!sitK || sitK.kind !== 'piano') return; const m = /^Digit([1-8])$/.exec(e.code); if (m) {tone(NOTE[+m[1] - 1]); e.stopImmediatePropagation(); return;} if (e.code === 'KeyP') {playSong(); e.stopImmediatePropagation();}}, true);
  {const f = F('lobby'), ck = IA.find(q => q.f === f && q.r === 2.6); if (ck) {const lx = ck.x + 1.2, lz = ck.z + 1.35; cy(lx, lz, .07, .08, f.y + 1.12, f.y + 1.16, brassM, 14); sp(lx, f.y + 1.2, lz, .07, brassM, 1, .7, 1);
    IA.push({f, x: lx, z: lz - 1.2, r: 1.3, label: () => ['按服务铃', '叮——'], act: () => {tone(1568, 0, 1.6, .25); tone(2093, .02, 1.2, .1); say('叮——', pick(['礼宾员：您好，有什么可以帮您？', '行李员推着行李车过来了', '大堂经理朝你点了点头']));}});}}
  // 45F 客房送餐：打电话点餐，40 秒后餐车推到套房门口，掀开餐盖吃
  const trolley = new THREE.Group(); let rsT = -1, rsReady = false, rsDish = '';
  {const f = F('room'), [cx] = f.c, lx = cx + 2, lz = f.core[3] + 3.4, [x, z] = L2W(lx, lz);
    const tm = (g, m, px, py, pz) => {const me = new THREE.Mesh(g, m); me.position.set(px, py, pz); trolley.add(me); return me;};
    tm(new THREE.BoxGeometry(1.1, .05, .65), whiteM, 0, .78, 0); tm(new THREE.BoxGeometry(1.1, .03, .65), steelM, 0, .3, 0); for (const [a, b] of [[-.5, -.28], [.5, -.28], [-.5, .28], [.5, .28]]) {tm(new THREE.CylinderGeometry(.015, .015, .78, 6), steelM, a, .39, b); tm(new THREE.SphereGeometry(.04, 8, 6), darkM, a, .04, b);}
    tm(new THREE.CylinderGeometry(.16, .16, .015, 20), whiteM, -.2, .81, 0); const lid = tm(new THREE.SphereGeometry(.17, 18, 10, 0, PI * 2, 0, PI / 2), steelM, -.2, .815, 0); lid.name = 'lid';
    tm(new THREE.CylinderGeometry(.04, .035, .14, 10), M({color: '#f0b84a', roughness: .2}), .3, .87, .1); tm(new THREE.SphereGeometry(.06, 10, 8), redM, .25, .84, -.15);
    trolley.position.set(x, f.y, z); trolley.rotation.y = TH; trolley.visible = false; scene.add(trolley);
    const px = f.c[0] - 5.2, pz = f.core[3] + .5; bx(px - .25, px + .25, f.y + 1.0, f.y + 1.3, pz - .1, pz + .1, darkM);
    IA.push({f, x: px, z: pz + 1.2, r: 1.4, label: () => [rsT >= 0 ? '餐在路上了' : '打电话叫客房送餐', rsT >= 0 ? `大约还要 ${Math.ceil(rsT)} 秒` : '7 × 24 小时 · ¥68 · 体力 +40'], act: () => {if (rsT >= 0 || rsReady) return; const dish = pick(['沙茶面', '海蛎煎', '姜母鸭', '土笋冻配花生汤', '牛排配红酒汁']); if (!use({n: `客房送餐（${dish}）`, p: 68, key: 'hotel_roomsvc_order'}).ok) return; rsDish = dish; rsT = 40; blip(660); say('电话点了一份' + rsDish, '¥68 · 大约 40 秒后送到门口');}});
    IA.push({f, x: lx, z: lz - 1.2, r: 1.6, label: () => rsReady ? ['掀开餐盖吃饭', rsDish] : ['餐车', '还没送到'], act: () => {if (!rsReady) return; lid.visible=false;
      const ok=ctx.tablePlay.eat({n:'客房送餐',where:'康莱德',st:40,cd:0,id:'hotel_roomsvc',d:'45F 套房客房送餐'},
        {names:[rsDish],prepaid:true,cancel:()=>{lid.visible=true},after:()=>{rsReady=false;trolley.visible=false;lid.visible=true}});
      if(!ok)lid.visible=true;}});}
  // 每帧：裂纹、证书、照片、送餐倒计时
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const P = P_(); if (!P) return; const f = F('obs');
    const [lx, lz] = W2L(P.x, P.z), inG = Math.abs(P.y - f.y) < 1 && lx > GF.x0 && lx < GF.x1 && lz > GF.z0 && lz < GF.z1;
    if (inG && !onGlass) {crackT = 1.6; crack.style.display = 'block'; tone(3200, 0, .12, .15); tone(2400, .05, .2, .12); say('咔嚓——！', '别怕，是特效 · 脚下就是 238 米高空');} onGlass = inG;
    if (crackT > 0) {crackT -= dt; crack.style.opacity = Math.min(1, crackT); if (crackT <= 0) crack.style.display = 'none';}
    if (stampT > 0 && (stampT -= dt) <= 0) strip.style.display = 'none';
    if (certT > 0) {certT -= dt; if (certT <= 0) certEl.style.display = 'none';}
    if (flashT > 0) {flashT -= dt; flash.style.opacity = Math.max(0, flashT * 2);} if (phT > 0) {phT -= dt; if (phT <= 0) ph.style.display = 'none';}
    if (rsT >= 0) {rsT -= dt; if (rsT < 0) {rsReady = true; trolley.visible = true; blip(880); setTimeout(() => blip(880), 200); const fr = F('room'); if (Math.abs(P.y - fr.y) < 3) say('叮咚——客房送餐到了', rsDish + ' · 餐车在门口');}}});

  await yieldT();
  // =================== 第三批：每层再塞满一些东西（都是自己建的，大多能按 F）===================
  const ok = (f, lx, lz, r = 1.2) => inPoly(f.walk, lx, lz) && !near(f, lx, lz, r) && !(lx > f.core[0] - r && lx < f.core[1] + r && lz > f.core[2] - r && lz < f.core[3] + r);
  const place = (f, x, z, r) => {for (let rad = 0; rad <= 16; rad++) for (let k = 0; k < (rad ? 20 : 1); k++) {const a = k / 20 * PI * 2, px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; if (ok(f, px, pz, r + .3)) return [px, pz];} return [null, null];};   // 从想放的地方往外一圈圈找空位
  const bookT = ctexC(cvs(256, 256, q => {q.fillStyle = '#3a2618'; q.fillRect(0, 0, 256, 256); for (let r = 0; r < 4; r++) {let x = 4; const y0 = r * 64 + 6; while (x < 250) {const w = 5 + rn() * 9, h = 40 + rn() * 16; q.fillStyle = `hsl(${rn() * 360},${30 + rn() * 30}%,${30 + rn() * 35}%)`; q.fillRect(x, y0 + 56 - h, w, h); q.fillStyle = 'rgba(255,230,160,.5)'; q.fillRect(x + 1, y0 + 56 - h + 6, w - 2, 2); x += w + 1;} q.fillStyle = '#6b4a31'; q.fillRect(0, r * 64 + 60, 256, 4);}}));
  const bookM = M({map: bookT, roughness: .8, emissive: '#ffffff', emissiveMap: bookT, emissiveIntensity: .1}, false);
  const chair = (f, lx, lz, ang, m = velvetM) => {const y = f.y; obox(lx, lz, ang, .46, .07, .46, y + .45, m); obox(lx, lz, ang, .46, .55, .06, y + .52, m, 0, -.21); for (const [a, b] of [[-.19, -.19], [.19, -.19], [-.19, .19], [.19, .19]]) obox(lx, lz, ang, .035, .45, .035, y, brassM, a, b);};
  const chandelier = (lx, lz, y, r = 1) => {const [x, z] = L2W(lx, lz); add(new THREE.TorusGeometry(r, .03, 6, 40).rotateX(PI / 2).translate(x, y, z), brassM); for (let k = 0; k < 18; k++) {const a = k / 18 * PI * 2; for (let j = 0; j < 3; j++) sp(lx + Math.cos(a) * r, y - .12 - j * .11, lz + Math.sin(a) * r, .04 - j * .007, crystM, 1, 1.6, 1);} sp(lx, y - .5, lz, .12, crystM, 1, 1.5, 1); cy(lx, lz, .005, .005, y, y + 2, steelM, 3);};
  const crystM = M({color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 1.1, roughness: .05, metalness: .3}, false);

  // ---- 37F：许愿喷泉、礼宾部 + 行李车、阅读角、功夫茶台、白鹭雕塑、吊灯 ----
  const jets = []; let coins = 0;
  {const f = F('lobby'), y = f.y, [cx, cz] = f.c;
    // 许愿喷泉（核心筒东边）
    const [FX, FZ] = place(f, f.core[1] + 9, cz, 2); if (FX !== null) {cy(FX, FZ, 1.8, 1.9, y, y + .5, marbleM, 40); cy(FX, FZ, 1.6, 1.6, y + .38, y + .42, waterM, 40); cy(FX, FZ, .3, .4, y + .4, y + 1.2, marbleM, 16); cy(FX, FZ, .7, .5, y + 1.2, y + 1.3, marbleM, 24); cy(FX, FZ, .62, .62, y + 1.24, y + 1.28, waterM, 24);
      for (let k = 0; k < 8; k++) {const a = k / 8 * PI * 2; cy(FX + Math.cos(a) * 1.45, FZ + Math.sin(a) * 1.45, .03, .03, y + .4, y + .46, brassM, 6);}
      const jm = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 6, 4), new THREE.MeshBasicMaterial({color: '#dff6ff', transparent: true, opacity: .75}), 90); jm.frustumCulled = false; scene.add(jm); jets.push({jm, f, x: FX, z: FZ, P: Array.from({length: 90}, () => ({a: rn() * PI * 2, t: rn()}))});
      blk(f, FX - 2, FX + 2, FZ - 2, FZ + 2); IA.push({f, x: FX - 2.6, z: FZ, r: 1.8, label: () => ['投个硬币许愿', (coins ? `池底已经有 ${coins} 枚` : '许愿喷泉') + ' · ¥1'], act: () => {if (!use({n: '许愿喷泉', p: 1}).ok) return; coins++; tone(1760, 0, .3, .12); tone(1320, .15, .3, .1); say('叮咚——硬币落进池底', pick(['愿望：下次再来厦门', '愿望：考试顺利', '愿望：身体健康', '愿望：天天有沙茶面吃']));}});}
    // 礼宾部 + 行李车：康莱德精修挪到 37F 前台左手边（上面前台那段）
    // 阅读角：一面书墙 + 两张扶手椅 + 落地灯
    {const [lx, lz] = place(f, f.core[0] - 9, cz + 1, 1.5); if (lx !== null) {obox(lx, lz, 0, .5, 2.6, 5, y, woodM); pl(4.6, 2.4, lx + .26, y + 1.25, lz, 1, 0, bookM); armchair(f, lx + 2, lz - 1.2, -PI / 2 + .3, camelM); armchair(f, lx + 2, lz + 1.2, -PI / 2 - .3, camelM); floorLamp(f, lx + 1.2, lz + 2.4);
      cy(lx + 2.4, lz, .3, .3, y + .5, y + .53, marbleM, 16); cy(lx + 2.4, lz, .04, .04, y, y + .5, brassM, 8); for (let k = 0; k < 3; k++) obox(lx + 2.4, lz, k * .3, .26, .04, .2, y + .53 + k * .04, [redM, velvetM, whiteM][k]);
      blk(f, lx - .3, lx + .3, lz - 2.6, lz + 2.6); blk(f, lx + 1.4, lx + 2.8, lz - 1.8, lz + 1.8);
      IA.push({f, x: lx + 1.4, z: lz, r: 1.8, label: () => ['翻本书', '阅读角'], act: () => say('翻到一页', pick(['《厦门老城地图》：中山路一带还是骑楼', '《闽南小吃志》：沙茶酱要用虾干熬', '《海上花园》：鼓浪屿有一百多座老别墅', '《鹭岛诗选》：「海上有仙山，名曰鼓浪屿」']))});}}
    // 功夫茶台（安溪铁观音）
    {const [lx, lz] = place(f, f.core[1] + 6, f.bx[2] + 9, 1.8); if (lx !== null) {obox(lx, lz, 0, 2.2, .1, 1, y + .62, woodM); obox(lx, lz, 0, 1.9, .62, .8, y, M({color: '#4a2e1c', roughness: .5})); obox(lx, lz, 0, .9, .03, .55, y + .72, darkM);
      cy(lx - .15, lz, .07, .08, y + .75, y + .87, whiteM, 14); for (let k = 0; k < 4; k++) cy(lx + .15 + (k % 2) * .12, lz - .1 + Math.floor(k / 2) * .2, .03, .025, y + .75, y + .8, whiteM, 10);
      for (const [a, b] of [[-.6, -.9], [.6, -.9], [-.6, .9], [.6, .9]]) cy(lx + a, lz + b, .22, .24, y, y + .45, woodM, 14); blk(f, lx - 1.2, lx + 1.2, lz - 1.1, lz + 1.1);
      IA.push({f, x: lx, z: lz - 1.6, r: 1.8, label: () => ['喝一泡功夫茶', '安溪铁观音 · 体力 +10'], act: () => {ctx.tablePlay.eat({where:'康莱德',n: '功夫茶', st: 10, cd: 60})}});}}
    // 白鹭雕塑
    {const [lx, lz] = place(f, f.core[0] - 4, f.core[3] + 5, 1); if (lx !== null) {cy(lx, lz, .4, .45, y, y + 1.0, marbleM, 24); cy(lx, lz, .47, .47, y + 1.0, y + 1.05, brassM, 24); sp(lx, y + 1.55, lz, .28, whiteM, 1, .7, 1.6); sp(lx, y + 2.3, lz - .3, .09, whiteM, 1, .85, 1.4);
      const [x, z] = L2W(lx, lz); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.65, .35), new THREE.Vector3(0, 1.98, .5), new THREE.Vector3(0, 2.22, .32), new THREE.Vector3(0, 2.3, -.28)].map(v => v.applyAxisAngle(new THREE.Vector3(0, 1, 0), TH).add(new THREE.Vector3(x, y, z)))), 16, .05, 8), whiteM);
      blk(f, lx - .5, lx + .5, lz - .5, lz + .5); IA.push({f, x: lx + 1.2, z: lz, r: 1.4, label: () => ['看雕塑', '白鹭'], act: () => say('白鹭', '厦门的市鸟，厦门岛也叫「鹭岛」')});}}
    for (const [lx, lz] of [[f.bx[0] + 8, cz - 7], [f.bx[0] + 8, cz + 7], [f.core[1] + 9, cz]]) if (inPoly(f.walk, lx, lz)) chandelier(lx, lz, y + 4.6, 1.1);}

  await yieldT();
  // ---- 45F：六人餐桌 + 水晶灯、麻将桌、梳妆区、衣帽柜、按摩椅、酒柜 ----
  let mjN = 0;
  {const f = F('room'), y = f.y, [cx, cz] = f.c;
    {const [lx,lz]=signature?[cx+11.55,cz+6.83]:place(f,cx+10,f.core[3]+6,2);
      if(lx!==null){
        if(signature)blk(f,lx-2,lx+2,lz-1.6,lz+1.6);
        else {obox(lx, lz, 0, 2.4, .06, 1.1, y + .74, marbleM); for (const s_ of [-.8, .8]) obox(lx, lz, 0, .12, .74, .8, y, brassM, s_, 0);
      for (const [ox, oz, a] of [[-.75, -.85, 0], [0, -.85, 0], [.75, -.85, 0], [-.75, .85, PI], [0, .85, PI], [.75, .85, PI]]) chair(f, lx + ox, lz + oz, a);
      for (let k = 0; k < 6; k++) cy(lx - .75 + (k % 3) * .75, lz + (k < 3 ? -.35 : .35), .14, .14, y + .77, y + .78, whiteM, 16); chandelier(lx, lz, y + 3.2, .7); blk(f, lx - 1.4, lx + 1.4, lz - 1.3, lz + 1.3);
        }
      IA.push({f, x: lx, z: lz - 1.9, r: 1.8, label: () => ['坐下吃顿饭', '套房餐厅 · 含在房费里 · 每天 2 次'], act: () => {const [x,z]=L2W(lx,lz-(signature?1.229:.85));
        ctx.tablePlay.eat({where:'康莱德',cd:0,n: '套房闽南菜', st: 15, daily: 2, kind: 'food', id: 'hotel_suite_meal', d: '45F 套房餐厅的一桌闽南菜：海蛎煎、沙茶面、土笋冻'},
          {names:['海蛎煎','沙茶面','土笋冻'],prepaid:true,seat:{x,z,y:f.y+(signature?.58:.52),a:TH,top:signature?.43:.295,reach:signature?.735:.524}});}});}}
    {const [lx, lz] = place(f, cx - 12, f.core[3] + 5, 2); if (lx !== null) {obox(lx, lz, 0, .95, .76, .95, y, woodM); obox(lx, lz, 0, .9, .02, .9, y + .76, M({color: '#1f6f4a', roughness: 1}));
      for (let k = 0; k < 16; k++) {const s_ = Math.floor(k / 4), i = k % 4, a = s_ * PI / 2; obox(lx, lz, a, .05, .07, .035, y + .78, M({color: '#f4efe0', roughness: .4}), -.12 + i * .08, -.33);}
      for (let k = 0; k < 4; k++) {const a = k * PI / 2; chair(f, lx + Math.sin(a) * .85, lz + Math.cos(a) * .85, a + PI, camelM);} blk(f, lx - 1.2, lx + 1.2, lz - 1.2, lz + 1.2);
      IA.push({f, x: lx, z: lz - 1.8, r: 1.8, label: () => ['打一圈麻将', mjN ? `已经打了 ${mjN} 圈` : '闽南麻将'], act: () => {mjN++; for (let k = 0; k < 6; k++) tone(2400 + rn() * 800, k * .06, .05, .05); const r = rn(); say(r < .25 ? '自摸！' : r < .55 ? '胡了！' : r < .85 ? '没胡，下一把' : '放炮了……', `第 ${mjN} 圈 · 闽南麻将有「金」，抓到金可以当万能牌`);}});}}
    // 双台盆：康莱德精修挪进西北角主卫
    // 衣柜：康莱德精修挪进步入式衣帽间
    {const [lx, lz] = place(f, f.bx[1] - 6, f.bx[3] - 6, 1.2); if (lx !== null) {const mm = M({color: '#3b2a20', roughness: .55}); mm.userData.soft = true; obox(lx, lz, PI, .8, .3, 1.1, y, darkM); obox(lx, lz, PI, .72, .2, .5, y + .3, mm); obox(lx, lz, PI, .74, .95, .2, y + .45, mm, 0, -.45); obox(lx, lz, PI, .6, .1, .55, y + .2, mm, 0, .55);
      blk(f, lx - .5, lx + .5, lz - .8, lz + .8); IA.push({f, x: lx, z: lz - 1.4, r: 1.5, label: () => ['坐按摩椅', '¥10 · 体力 +25'], act: () => {const r = use({n: '按摩椅', p: 10, st: 25, cd: 30}); if (!r.ok) return; say('按了一刻钟', `肩颈松快多了 · ¥10 · 体力 +${r.gain}`);}});}}
    {const [lx, lz] = place(f, f.core[1] + 1, f.core[2] - 1.2, .6); if (lx !== null) {kit(f, 'winecab', lx, lz, PI);   // 康莱德精修：玻璃门恒温酒柜（Blender 套件）
      blk(f, lx - 1.2, lx + 1.2, lz - .4, lz + .4); IA.push({f, x: lx, z: lz - 1.3, r: 1.5, label: () => ['开瓶起泡水', '酒柜'], act: () => {tone(900, 0, .2, .1); say('「啵」一声', '一瓶冰镇起泡水');}});}}}

  await yieldT();
  // 地编 12-04 / 12-05：长包房小厨房（台面 + 两眼电磁炉 + 小冰箱）。45F 家具都摆完以后再找空地放，前面留出 2 米站人；点位给做饭（ctx.homeKitchens.conrad）
  {const f = F('room'), y = f.y, [cx, cz] = f.c, [kx, mz] = signature?[cx+12,cz-1.55]:place(f, cx + 9.5, cz + 5.2, 1.9);
    if (kx !== null) {if(!signature){bx(kx - 1.2, kx + .3, y, y + .9, mz - .3, mz + .3, whiteM); bx(kx - 1.22, kx + .32, y + .9, y + .94, mz - .32, mz + .32, marbleM); bx(kx - 1.0, kx - .35, y + .94, y + .955, mz - .25, mz + .2, blackM);
      bx(kx + .35, kx + 1.05, y, y + 1.75, mz - .32, mz + .32, whiteM); bx(kx + .97, kx + 1.0, y + .9, y + 1.5, mz + .32, mz + .36, brassM); blk(f, kx - 1.3, kx + 1.1, mz - .4, mz + .4);}
      const pt = (sx, sz, tx, tz) => {const [X0, Z0] = L2W(sx, sz), [X1, Z1] = L2W(tx, tz); return {x: X0, z: Z0, y, yaw: Math.atan2(X1 - X0, Z1 - Z0)};};
      (ctx.homeKitchens = ctx.homeKitchens || {}).conrad = {n: '康莱德'+suiteTitle, stove: pt(kx - .68, mz + 1, kx - .68, mz), fridge: pt(kx + .7, mz + 1, kx + .7, mz)};}
    (ctx.homeFrames = ctx.homeFrames || {}).conrad = {L2W, W2L, y, inside: (lx, lz) => inPoly(f.walk, lx, lz), box: f.bx, door: f.lift ? [f.lift[0], f.lift[1] + 1.5] : null};}   // 摆家具格子用（homegrid.js）

  // ---- 55F：城市沙盘、VR 体验舱、幸运签、老照片墙、儿童角；介绍牌挪开别压着玻璃地板 ----
  const vrC = document.createElement('canvas'); vrC.width = 640; vrC.height = 360; const vrEl = document.createElement('div'); vrEl.style.cssText = 'position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;background:#000;pointer-events:none';
  vrEl.appendChild(vrC); vrC.style.cssText = 'width:min(96vw,170vh);height:auto;border-radius:18px'; document.body.appendChild(vrEl); let vrT = -1;
  const drawVR = t => {const q = vrC.getContext('2d'), w = 640, h = 360, k = t / 8; const gr = q.createLinearGradient(0, 0, 0, h * .5); gr.addColorStop(0, '#5aa8e8'); gr.addColorStop(1, '#cfe8f6'); q.fillStyle = gr; q.fillRect(0, 0, w, h * .5);
    const sea = q.createLinearGradient(0, h * .5, 0, h); sea.addColorStop(0, '#2f86b8'); sea.addColorStop(1, '#0d3a5a'); q.fillStyle = sea; q.fillRect(0, h * .5, w, h * .5);
    for (let i = 0; i < 40; i++) {const z = ((i * 37 + t * 60) % 400) + 10, s = 120 / z, x = w / 2 + ((i * 97) % 600 - 300) * s, y = h * .5 + 60 * s; q.fillStyle = `rgba(255,255,255,${Math.min(.6, s * .3)})`; q.fillRect(x, y, 30 * s, 2 * s);}
    const isl = (x0, wd, ht, col) => {q.fillStyle = col; q.beginPath(); q.moveTo(x0, h * .5); q.quadraticCurveTo(x0 + wd / 2, h * .5 - ht, x0 + wd, h * .5); q.fill();};
    isl(80 - k * 200, 260, 40, '#3c6b45'); isl(380 - k * 120, 160, 26, '#4e7a50'); for (let i = 0; i < 9; i++) {q.fillStyle = '#e8eef2'; q.fillRect(110 + i * 22 - k * 200, h * .5 - 30 - (i % 3) * 14, 14, 30 + (i % 3) * 14);}
    q.fillStyle = '#d8dde0'; q.fillRect(0, h * .55 + Math.sin(t) * 2, w, 4); for (let i = 0; i < 12; i++) q.fillRect((i * 60 - t * 80) % w, h * .55, 3, 14);
    q.fillStyle = 'rgba(0,0,0,.45)'; q.fillRect(0, h - 40, w, 40); q.fillStyle = '#fff'; q.font = '18px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText(['飞越演武大桥', '贴着海面飞向鼓浪屿', '绕过日光岩', '回到双子塔'][Math.min(3, Math.floor(k * 4))], w / 2, h - 14);
    const v = q.createRadialGradient(w / 2, h / 2, h * .35, w / 2, h / 2, h * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.8)'); q.fillStyle = v; q.fillRect(0, 0, w, h);};
  {const f = F('obs'), y = f.y, [cx, cz] = f.c;
    // 厦门城市沙盘：玻璃罩下面一块小厦门岛，双子塔、演武大桥、鼓浪屿
    {const [lx, lz] = place(f, f.core[0] - 6, f.core[3] + 4, 1.8); if (lx !== null) {obox(lx, lz, 0, 3.2, .9, 2.2, y, woodM); obox(lx, lz, 0, 3.1, .02, 2.1, y + .9, M({color: '#2f86b8', roughness: .2, emissive: '#0a2a40', emissiveIntensity: .3}));
      const isl = new THREE.Shape(); for (let k = 0; k <= 16; k++) {const a = k / 16 * PI * 2, r = .7 + Math.sin(a * 3) * .12; isl.lineTo(Math.cos(a) * r * 1.2, Math.sin(a) * r);} const [x, z] = L2W(lx + .2, lz); add(new THREE.ExtrudeGeometry(isl, {depth: .04, bevelEnabled: false}).rotateX(-PI / 2).rotateY(TH).translate(x, y + .91, z), M({color: '#8fbf72', roughness: .9}));
      sp(lx - 1.1, y + .93, lz + .5, .18, M({color: '#6fa85a'}), 1.3, .3, 1); for (let k = 0; k < 24; k++) obox(lx + (rn() - .5) * 1.4, lz + (rn() - .5) * .9, 0, .05, .03 + rn() * .08, .05, y + .95, whiteM); for (const ox of [-.15, .1]) obox(lx + ox, lz - .3, 0, .06, .3 + (ox > 0 ? .02 : .05), .05, y + .95, M({color: '#9ec7e6', metalness: .4}));
      obox(lx, lz, 0, 1.2, .02, .03, y + .97, M({color: '#e8e8e8'}), .5, -.7); obox(lx, lz, 0, 3.15, .5, 2.15, y + .92, glassM); blk(f, lx - 1.7, lx + 1.7, lz - 1.2, lz + 1.2);
      IA.push({f, x: lx, z: lz + 1.8, r: 2, label: () => ['看城市沙盘', '玻璃罩下的小厦门'], act: () => say('城市沙盘', '你在这儿：双子塔 · 右下那根白线是演武大桥 · 左边小岛是鼓浪屿')});}}
    // VR 体验舱
    {const [lx, lz] = place(f, f.bx[1] - 7, f.bx[3] - 5, 1.6); if (lx !== null) {const vm = M({color: '#1c1f26', roughness: .3}); obox(lx, lz, 0, 1.6, 2.3, 1.6, y, vm); obox(lx, lz, 0, 1.4, .04, .02, y + 2.1, M({color: '#3bd4ff', emissive: '#3bd4ff', emissiveIntensity: 1.2}, false), 0, -.81);
      pl(1.4, .4, lx, y + 2.5, lz - .82, 0, -1, signM('VR 飞越厦门', '', '#0b1f3a', '#3bd4ff', 256, 64)); blk(f, lx - .9, lx + .9, lz - .9, lz + .9);
      IA.push({f, x: lx, z: lz - 1.6, r: 1.7, label: () => ['戴 VR 眼镜', '「飞越厦门」8 秒体验'], act: () => {vrT = 0; vrEl.style.display = 'flex'; say('VR 飞越厦门', '坐稳了');}});}}
    // 幸运签机
    {const [lx, lz] = place(f, f.core[1] + 3, f.core[2] - 3, .8); if (lx !== null) {obox(lx, lz, 0, .7, 1.6, .5, y, redM); obox(lx, lz, 0, .5, .4, .02, y + 1.0, M({color: '#ffe08a', emissive: '#ffcf6a', emissiveIntensity: .6}, false), 0, -.26); obox(lx, lz, 0, .3, .05, .1, y + .5, darkM, 0, -.26); blk(f, lx - .45, lx + .45, lz - .35, lz + .35);
      IA.push({f, x: lx, z: lz - 1.2, r: 1.3, label: () => ['抽一支幸运签', '投一块钱 · ¥1'], act: () => {if (!use({n: '幸运签', p: 1, where: '云上厦门'}).ok) return; tone(1200, 0, .15, .1); say('抽到：' + pick(['上上签', '上签', '中签', '大吉']), pick(['出门遇贵人', '吃啥都香', '考试顺利', '旅途平安，处处好风景']));}});}}
    // 老照片墙（核心筒北面那边单立一道墙）
    {const [lx, lz] = place(f, f.bx[0] + 8, cz - 2, 1); if (lx !== null) {obox(lx, lz, 0, .3, 2.4, 4.6, y, whiteM); const yrs = ['1980 · 鹭江道', '1991 · 鼓浪屿轮渡', '2005 · 环岛路', '2015 · 演武大桥', '2020 · 双子塔夜景'];
      yrs.forEach((t, i) => {const pz = lz - 1.8 + i * .9, tt = ctexC(cvs(160, 140, q => {q.fillStyle = '#f4efe2'; q.fillRect(0, 0, 160, 140); q.fillStyle = `hsl(${30 + i * 40},${20 + i * 8}%,${40 + i * 6}%)`; q.fillRect(10, 10, 140, 96); q.fillStyle = 'rgba(255,255,255,.4)'; for (let k = 0; k < 5; k++) q.fillRect(14 + rn() * 120, 40 + rn() * 50, 10 + rn() * 20, 20 + rn() * 30); q.fillStyle = '#333'; q.font = '14px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText(t, 80, 128);}));
        pl(.75, .66, lx + .16, y + 1.5, pz, 1, 0, M({map: tt, roughness: .8, emissive: '#ffffff', emissiveMap: tt, emissiveIntensity: .12}, false));});
      blk(f, lx - .3, lx + .3, lz - 2.4, lz + 2.4); IA.push({f, x: lx + 1.4, z: lz, r: 2, label: () => ['看老照片', '厦门这些年'], act: () => say('老照片墙', '从 1980 年的鹭江道到现在的双子塔夜景')});}}
    // 儿童角：软垫、积木
    {const [lx, lz] = place(f, f.core[1] + 4, f.core[3] + 4, 1.6); if (lx !== null) {flo([[lx - 1.6, lz - 1.6], [lx + 1.6, lz - 1.6], [lx + 1.6, lz + 1.6], [lx - 1.6, lz + 1.6]], y + .02, M({color: '#7fd0c0', roughness: 1}, false));
      for (let k = 0; k < 14; k++) obox(lx + (rn() - .5) * 2.4, lz + (rn() - .5) * 2.4, rn() * 3, .22, .22, .22, y + .02 + (k > 10 ? .22 : 0), [redM, M({color: '#2f6fc0'}), M({color: '#f2c218'}), greenM][k % 4]);
      IA.push({f, x: lx, z: lz - 2, r: 1.8, label: () => ['搭积木', '儿童角'], act: () => {tone(600, 0, .1, .08); say('搭了一座小双子塔', '还挺像');}});}}}
  // 挪开介绍牌：别压在玻璃地板上（原来就在 cx, cz-8）

  // ---- 58F：头盔架、工作台、长凳、警示牌、外面一个风向袋 ----
  {const f = F('sky'), y = f.y, [cx, cz] = f.c;
    {const [lx, lz] = place(f, f.core[1] + 2.5, cz, .8); if (lx !== null) {
      f.caps=[lx-cx,lz-cz];blk(f,lx-.32,lx+.32,lz-1.1,lz+1.1);
      IA.push({f, x: lx + 1.2, z: lz, r: 1.4, label: () => ['穿安全装备', '头盔架 · 装备领取'], act: () => {harness=true;say('装备已就绪', '沿玻璃步道走到正面的蹦极台');}});}}
    {const [lx, lz] = place(f, f.core[0] - 2.5, cz + 2, .8); if (lx !== null) {
      f.host=[lx-cx,lz-cz];staff(f,lx+.823,lz,-PI/2,{shirt:'#d66a35',hair:'#452723',pants:'#1b3356'});
      blk(f,lx+.46,lx+1.21,lz-.38,lz+.38);
      IA.push({f, x: lx - 1.3, z: lz, r: 1.4, label: () => ['问工作人员', '安全须知'], act: () => say('工作人员：', '「沿步道走到正前方橙色门，蹦极会送你回来，速降会落到广场。」')}); blk(f, lx - .5, lx + .5, lz - 1, lz + 1);}}
    const warnT = ctexC(cvs(256, 128, q => {q.fillStyle = '#f2c218'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#111'; for (let k = -2; k < 12; k++) {q.beginPath(); q.moveTo(k * 28, 0); q.lineTo(k * 28 + 14, 0); q.lineTo(k * 28 - 14, 18); q.lineTo(k * 28 - 28, 18); q.fill();} q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText('请系好安全绳', 128, 86);}));
    if(!promenade)pl(1.2, .6, SKY.x0 + .1, y + 1.7, SKY.zm + .5, 1, 0, M({map: warnT, emissive: '#ffffff', emissiveMap: warnT, emissiveIntensity: .3, side: DS}, false));
    if(!promenade){const [x, z] = L2W(SKY.x1 - .3, SKY.z1 - .3); add(new THREE.CylinderGeometry(.03, .03, 2.6, 6).translate(x, y + 1.3, z), steelM); add(new THREE.ConeGeometry(.22, 1.1, 10, 1, true).rotateZ(PI / 2 - .2).translate(x + .5, y + 2.4, z), M({color: '#ff6a2a', side: DS}));}
    else makeSkywalk(ctx,f,SKY,L2W,TH,IA,(...args)=>say(...args));
  }
  // 喷泉水珠、VR 画面
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    for (const J of jets) {const P = P_(); if (!P || Math.abs(P.y - J.f.y) > 20) continue; const m4 = new THREE.Matrix4(); J.P.forEach((p, i) => {p.t += dt * .7; if (p.t > 1) {p.t = 0; p.a = rn() * PI * 2;} const r = .2 + p.t * 1.1, yy = J.f.y + 1.3 + Math.sin(p.t * PI) * .9 - p.t * .5, [x, z] = L2W(J.x + Math.cos(p.a) * r, J.z + Math.sin(p.a) * r); m4.makeTranslation(x, yy, z); J.jm.setMatrixAt(i, m4);}); J.jm.instanceMatrix.needsUpdate = true;}
    if (vrT >= 0) {vrT += dt; drawVR(vrT); if (vrT > 8) {vrT = -1; vrEl.style.display = 'none'; say('摘下 VR 眼镜', '刚才好像真的飞了一圈厦门');}}});

  await yieldT();
  // =================== A7 精修（生图建模）：统一玩具风 —— 墙面层次、吊顶、成组家具、灯光、摆件；只加东西不碰按 F 逻辑 ===================
  {const oakM = M({color: '#d8b48a', roughness: .6, emissive: '#3a2a18', emissiveIntensity: .18}), walnutM = M({color: '#7a5236', roughness: .5, emissive: '#26160a', emissiveIntensity: .2});
    const stoneM = M({color: '#e3d6c2', roughness: .4, emissive: '#4a4236', emissiveIntensity: .16});
    const curtM = M({color: '#eee3d1', roughness: .95, emissive: '#4c463a', emissiveIntensity: .24}, false); curtM.userData.noBlob = true;
    const tuftM = M({color: '#e7dccb', roughness: .95, emissive: '#433c32', emissiveIntensity: .2}); tuftM.userData.soft = true;if(upholstery)tuftM.map=upholstery;
    const globeM = M({color: '#fff4de', emissive: '#ffd89a', emissiveIntensity: 1.15, roughness: .2}, false), cloudM = M({color: '#ffffff', emissive: '#e8f2ff', emissiveIntensity: .85, roughness: .7}, false);
    const indM = M({color: '#2a1a08', emissive: '#ffb347', emissiveIntensity: .9}, false);
    for (const m of [oakM, walnutM, stoneM]) RND.add(m);
    finish(THREE,'wood',walnutM,oakM,coreM);
    finish(THREE,'fabric',tuftM,curtM,velvetM,camelM,linenM,creamM);
    finish(THREE,'stone',stoneM,marbleM);
    finish(THREE,'metal',steelM,brassM,aluM);
    finish(THREE,'lacquer',whiteM,darkM);
    walnutM.userData.toy = true;   // 康莱德精修：胡桃木不让 toyfy 提饱和（不然电视背景墙、边柜都成了橘红色）
    const onyxT = tex(cvs(256, 128, (q, w, h) => {const g = q.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f6dcb0'); g.addColorStop(.5, '#fbe9c8'); g.addColorStop(1, '#f2cf98'); q.fillStyle = g; q.fillRect(0, 0, w, h);
      q.strokeStyle = 'rgba(214,160,90,.35)'; q.lineWidth = 6; for (let k = 0; k < 5; k++) {q.beginPath(); q.moveTo(0, 20 + k * 24); q.bezierCurveTo(w * .3, k * 24, w * .6, 40 + k * 24, w, 16 + k * 24); q.stroke();}}));
    const onyxM = M({map: onyxT, emissive: '#ffffff', emissiveMap: onyxT, emissiveIntensity: .7, roughness: .3}, false);
    const rugM = (bg, bd, ln, rough = 1) => {const t = ctexC(cvs(256, 256, (q, w, h) => {q.fillStyle = bd; q.fillRect(0, 0, w, h); q.fillStyle = bg; q.fillRect(18, 18, w - 36, h - 36); q.strokeStyle = ln; q.lineWidth = 4; q.strokeRect(30, 30, w - 60, h - 60); q.lineWidth = 2; q.strokeRect(40, 40, w - 80, h - 80);}));
      return M({map: t, roughness: rough, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .1}, false);};
    const rugA = rugM('#eadfcb', '#8a6a52', '#c9a35a'), rugB = rugM('#4d6a7e', '#e6dac6', '#d9b56a'), rugC = rugM('#cdb79b', '#6a503c', '#efe4d2'), inlayM = rugM('#efe6d8', '#b49a7a', '#c9a35a', .35);
    // ---- 小工具 ----
    const iaNear = (f, lx, lz, d) => IA.some(o => o.f === f && Math.hypot(o.x - lx, o.z - lz) < d);
    const spot = (f, x, z, r) => {for (let rad = 0; rad <= 3; rad += .5) for (let k = 0; k < (rad ? 12 : 1); k++) {const a = k / 12 * PI * 2, px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; if (ok(f, px, pz, r) && !iaNear(f, px, pz, r + .6)) return [px, pz];} return null;};
    const rug = (f, lx, lz, w, d, m, ang = 0, dy = .013) => {const [x, z] = L2W(lx, lz); add(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).rotateY(TH + ang).translate(x, f.y + dy, z), m);};
    const tlamp = (lx, lz, y0, s = 1) => {cy(lx, lz, .09 * s, .11 * s, y0, y0 + .04, brassM, 12); cy(lx, lz, .02, .02, y0, y0 + .38 * s, brassM, 6); cy(lx, lz, .13 * s, .19 * s, y0 + .34 * s, y0 + .56 * s, curtM, 16);
      const [x, z] = L2W(lx, lz); add(new THREE.CircleGeometry(.12 * s, 14).rotateX(PI / 2).translate(x, y0 + .34 * s - .003, z), globeM);};
    const vase = (lx, lz, y0, s = 1, col = pinkM) => {cy(lx, lz, .07 * s, .05 * s, y0, y0 + .26 * s, whiteM, 14); sp(lx, y0 + .3 * s, lz, .1 * s, greenM, 1.2, .6, 1.2);
      for (let k = 0; k < 6; k++) {const a = k * 1.05; sp(lx + Math.cos(a) * .09 * s, y0 + (.34 + (k % 2) * .06) * s, lz + Math.sin(a) * .09 * s, .06 * s, k % 3 ? col : whiteM, 1, .8, 1);}};
    const books = (lx, lz, y0, n = 3, ang = 0) => {for (let k = 0; k < n; k++) obox(lx, lz, ang + k * .18, .3 - k * .03, .045, .22 - k * .02, y0 + k * .045, [redM, velvetM, linenM, camelM][k % 4]);};
    const pend = (f, lx, lz, yb, r = .2, top = f.y + f.H) => {cy(lx, lz, .008, .008, yb + r * .9, top, steelM, 4); cy(lx, lz, r * .3, r * .45, yb + r * .75, yb + r * 1.02, brassM, 12); sp(lx, yb, lz, r, globeM);};
    const planter = (f, lx, lz) => {if(signature&&f.k==='room'){plant(f,lx,lz);blk(f,lx-.35,lx+.35,lz-.35,lz+.35);return;}cy(lx, lz, .3, .24, f.y, f.y + .75, stoneM, 16); sp(lx, f.y + 1.45, lz, .45, greenM, 1, 1.5, 1); sp(lx + .14, f.y + 2.05, lz - .05, .3, greenM); blk(f, lx - .35, lx + .35, lz - .35, lz + .35);};
    const framesZ = (z, dir, x0, x1, y0, y1, cols, m = whiteM) => {const w = (x1 - x0) / cols, t = .045, a = Math.min(z, z + dir * .035), b = Math.max(z, z + dir * .035);
      for (let k = 0; k < cols; k++) {const u0 = x0 + k * w + .12, u1 = x0 + (k + 1) * w - .12, v0 = y0 + .12, v1 = y1 - .12; bx(u0, u1, v0, v0 + t, a, b, m); bx(u0, u1, v1 - t, v1, a, b, m); bx(u0, u0 + t, v0 + t, v1 - t, a, b, m); bx(u1 - t, u1, v0 + t, v1 - t, a, b, m);}};
    const framesX = (x, dir, z0, z1, y0, y1, cols, m = whiteM) => {const w = (z1 - z0) / cols, t = .045, a = Math.min(x, x + dir * .035), b = Math.max(x, x + dir * .035);
      for (let k = 0; k < cols; k++) {const u0 = z0 + k * w + .12, u1 = z0 + (k + 1) * w - .12, v0 = y0 + .12, v1 = y1 - .12; bx(a, b, v0, v0 + t, u0, u1, m); bx(a, b, v1 - t, v1, u0, u1, m); bx(a, b, v0 + t, v1 - t, u0, u0 + t, m); bx(a, b, v0 + t, v1 - t, u1 - t, u1, m);}};
    const sconceX = (x, lz, dir, yy) => {bx(Math.min(x, x + dir * .03), Math.max(x, x + dir * .03), yy - .14, yy + .14, lz - .07, lz + .07, brassM); bx(Math.min(x, x + dir * .14), Math.max(x, x + dir * .14), yy - .012, yy + .012, lz - .012, lz + .012, brassM);
      cy(x + dir * .14, lz, .045, .065, yy + .02, yy + .06, brassM, 10); sp(x + dir * .14, yy + .17, lz, .1, globeM, 1, 1.15, 1);};
    const rugRT = ctexC(cvs(256, 256, (q, w, h) => {q.fillStyle = '#8a6a52'; q.fillRect(0, 0, w, h); for (const [r, c] of [[124, '#8a6a52'], [112, '#eadfcb'], [96, '#c9a35a'], [92, '#eadfcb'], [40, '#d9c7a8']]) {q.fillStyle = c; q.beginPath(); q.arc(128, 128, r, 0, 7); q.fill();}}));
    const rugRM = M({map: rugRT, roughness: 1, emissive: '#ffffff', emissiveMap: rugRT, emissiveIntensity: .1}, false);
    const disc = (f, lx, lz, r, m) => {const [x, z] = L2W(lx, lz); add(new THREE.CircleGeometry(r, 48).rotateX(-PI / 2).rotateY(TH).translate(x, f.y + .013, z), m);};
    // 圆形中心沙发：大堂常见的一圈软座围着中间的大花盆（底座胡桃木，坐垫 + 一圈靠背）
    const borne = (f, lx, lz, m) => {const y = f.y; disc(f, lx, lz, 2.5, rugRM); cy(lx, lz, 1.52, 1.52, y, y + .08, walnutM, 36); cy(lx, lz, 1.45, 1.5, y + .08, y + .44, m, 36); cy(lx, lz, .95, 1.0, y + .44, y + .95, m, 36);
      cy(lx, lz, .5, .42, y + .95, y + 1.5, stoneM, 18); sp(lx, y + 2.05, lz, .55, greenM, 1, 1.25, 1); sp(lx + .25, y + 2.55, lz - .15, .33, greenM); for (let k = 0; k < 5; k++) sp(lx + Math.cos(k * 1.26) * .45, y + 1.75, lz + Math.sin(k * 1.26) * .45, .1, k % 2 ? pinkM : whiteM, 1, .8, 1); blk(f, lx - 1.55, lx + 1.55, lz - 1.55, lz + 1.55);};
    const cluster = (f, lx, lz, m, rm) => {rug(f, lx, lz, 3.8, 3.0, rm); armchair(f, lx - 1.0, lz, PI / 2, m); armchair(f, lx + 1.0, lz, -PI / 2, m);
      cy(lx, lz, .4, .4, f.y + .4, f.y + .44, marbleM, 24); cy(lx, lz, .12, .2, f.y, f.y + .4, brassM, 12); vase(lx, lz, f.y + .44, .7); floorLamp(f, lx - 1.65, lz + 1.1); blk(f, lx - 1.5, lx + 1.5, lz - .55, lz + .55);};

    // ---- 每层电梯厅：浅石门套、楼层显示、召梯按钮、两侧暖光云石灯箱 + 铜线框、落地绿植、悬浮吊顶带灯槽和吊灯、门前石材拼花、楼层指引牌 ----
    const dirT = ctexC(cvs(256, 320, q => {q.fillStyle = '#1c1d20'; q.fillRect(0, 0, 256, 320); q.strokeStyle = '#c9a35a'; q.lineWidth = 4; q.strokeRect(8, 8, 240, 304); q.fillStyle = '#e3c27a'; q.textAlign = 'center'; q.font = 'bold 30px "Microsoft YaHei",sans-serif'; q.fillText('楼层指引', 128, 52);
      q.textAlign = 'left'; [['58F', '户外空中步道'], ['55F', '云上厦门观光厅'], ['45F', '康莱德 · '+suiteTitle], ['41F', '行政层 · 调饮工坊'], ['37F', '康莱德 · 空中大堂'], ['1F', '世茂 Emall 商场']].forEach(([a, b], i) => {const yy = 91 + i * 39; q.fillStyle = '#e3c27a'; q.font = 'bold 24px Arial,sans-serif'; q.fillText(a, 20, yy); q.fillStyle = '#f3ead8'; q.font = '19px "Microsoft YaHei",sans-serif'; q.fillText(b, 80, yy);});}));
    const dirM = M({map: dirT, emissive: '#ffffff', emissiveMap: dirT, emissiveIntensity: .45}, false);
    for (const f of FL) {if (f.k === 'mall') continue; const y = f.y, H = f.H, [c0, c1, , c3] = f.core, cx = f.c[0];
      for (const dx of [-2.2, 2.2]) {const ex = cx + dx; bx(ex - 1.32, ex - 1.1, y, y + 3.12, c3, c3 + .2, stoneM); bx(ex + 1.1, ex + 1.32, y, y + 3.12, c3, c3 + .2, stoneM); bx(ex - 1.32, ex + 1.32, y + 3.0, y + 3.12, c3, c3 + .2, stoneM);
        bx(ex - .22, ex + .22, y + 3.03, y + 3.09, c3 + .2, c3 + .21, indM);}
      bx(cx - .1, cx + .1, y + 1.0, y + 1.42, c3, c3 + .03, brassM); sp(cx, y + 1.3, c3 + .035, .035, globeM); sp(cx, y + 1.12, c3 + .035, .035, globeM);
      for (const [u0, u1] of [[c0 + .15, cx - 3.45], [cx + 3.45, c1 - .15]]) {framesZ(c3, 1, u0, u1, y + .25, y + 2.95, 1, brassM); framesZ(c3, 1, u0, u1, y + 3.1, y + H - .5, 1, brassM); bx(u0 + .32, u1 - .32, y + .55, y + 2.65, c3, c3 + .02, onyxM);}
      for (const dx of [-4.0, 4.0]) planter(f, cx + dx, c3 + .55);
      const hy = y + H - (H > 5 ? .9 : .35); bx(cx - 6, cx + 6, hy, hy + .08, c3 + .25, c3 + 5.8, ceilM);
      for (const [a, b, c, d] of [[cx - 5.9, cx + 5.9, c3 + .3, c3 + .38], [cx - 5.9, cx + 5.9, c3 + 5.67, c3 + 5.75], [cx - 5.95, cx - 5.87, c3 + .3, c3 + 5.75], [cx + 5.87, cx + 5.95, c3 + .3, c3 + 5.75]]) bx(a, b, hy - .04, hy, c, d, coveM);
      for (const dx of [-3, 0, 3]) {if (H > 5) pend(f, cx + dx, c3 + 3, hy - 1.1, .22, hy); else {const [x, z] = L2W(cx + dx, c3 + 3); add(new THREE.CircleGeometry(.16, 14).rotateX(PI / 2).translate(x, hy - .005, z), lightM);}}
      rug(f, cx, c3 + 1.6, 8.4, 2.4, inlayM);
      {const lx = cx - 4.6, lz = c3 + 2.2; if (ok(f, lx, lz, .5) && !iaNear(f, lx, lz, 1.6)) {cy(lx, lz, .2, .22, y, y + .04, brassM, 14); bx(lx - .04, lx + .04, y, y + 1.2, lz - .04, lz + .04, brassM); bx(lx - .47, lx + .47, y + 1.2, y + 2.3, lz - .04, lz + .04, darkM);
        pl(.84, 1.04, lx, y + 1.75, lz + .05, 0, 1, dirM); pl(.84, 1.04, lx, y + 1.75, lz - .05, 0, -1, dirM); blk(f, lx - .3, lx + .3, lz - .3, lz + .3);}}}

    await yieldT();
    // ---- 周边吊顶：靠窗一圈压低的石膏吊顶，边上一道灯槽、一排筒灯（58F 半户外不做）；酒店两层沿窗挂窗帘 ----
    for (const f of FL) {if (f.k === 'mall' || f.k === 'sky') continue; const y = f.y, H = f.H, drop = f.k === 'room' ? .42 : .6, D = f.k === 'room' ? 2.2 : 3.0, sy = y + H - drop;
      const V = p => {const [x, z] = L2W(p[0], p[1]); return new THREE.Vector2(x, z);}, hole = inset(f.raw, D), sh = new THREE.Shape(inset(f.raw, .3).map(V)); sh.holes.push(new THREE.Path(hole.map(V)));
      add(new THREE.ShapeGeometry(sh).rotateX(PI / 2).translate(0, sy, 0), ceilM); ring(hole, sy, y + H, ceilM); ring(inset(f.raw, D + .03), sy - .05, sy, coveM);
      {const mid = inset(f.raw, (D + .3) / 2); let a2 = 0; for (let i = 0; i < mid.length; i++) {const [a, b] = mid[i], [c, d] = mid[(i + 1) % mid.length]; a2 += Math.hypot(c - a, d - b); if (a2 < 2.6) continue; a2 = 0; const [x, z] = L2W(a, b); add(new THREE.CircleGeometry(.1, 12).rotateX(PI / 2).translate(x, sy - .005, z), lightM);}}
      if (f.k !== 'obs'&&(!signature||f.k!=='room')) {const r = inset(f.raw, .55), stp = f.k === 'room' ? 4.2 : 5.4; let a2 = 0; for (let i = 0; i < r.length; i++) {const [a, b] = r[i], [c, d] = r[(i + 1) % r.length], L = Math.hypot(c - a, d - b) || 1; a2 += L; if (a2 < stp) continue; a2 = 0; if (BL.some(q => q[0] === f && a > q[1] - .3 && a < q[2] + .3 && b > q[3] - .3 && b < q[4] + .3)) continue;   // 康莱德精修：窗帘别立在背景墙、柜子前面
        const ux = (c - a) / L, uz = (d - b) / L; for (let k = 0; k < 4; k++) {const o = (k - 1.5) * .12; cy(a + ux * o, b + uz * o, .06, .07, y + .02, sy, curtM, 7);}}}}

    await yieldT();
    // ---- 37F 康莱德空中大堂 ----
    {const f = F('lobby'), y = f.y, H = f.H, [cx, cz] = f.c, [x0, x1, z0, z1] = f.bx, rx0 = cx + 8, rz = z0 + 5;
      // 前台（康莱德精修）：前面一块拼花地毯；头顶一片悬浮吊顶 + 前沿灯槽 + 顺着台面弧线五盏小吊灯；两头落地花缸；背景墙外侧两盆绿植
      {const DX = cx, DZ = cz + 14.5, DZB = DZ + 2.4; rug(f, DX, DZ - 2.1, 9.4, 2.6, inlayM);
        for (const s_ of [-1, 1]) kit(f, 'urn', DX + s_ * 4.7, DZ + 1.0, PI);
        const hy = y + H - .75; bx(DX - 5.4, DX + 5.4, hy, hy + .07, DZ - 2.2, DZB - .15, ceilM); bx(DX - 5.3, DX + 5.3, hy - .04, hy, DZ - 2.16, DZ - 2.08, coveM);
        for (const dx of [-3.6, -2.4, 2.4, 3.6]) pend(f, DX + dx, DZ + .15 + dx * dx * .035, y + 2.75, .16, hy);   // 中间留空，别挡发光字
        for (const s_ of [-1, 1]) {const lx = DX + s_ * 5.65, lz = DZB - .5; if (ok(f, lx, lz, .3)) planter(f, lx, lz);}}
      // 两组沙发：两头边几 + 台灯、对面一对扶手椅、茶几上书和托盘、沙发后落地灯和绿植、扶手上搭毯
      for (const lz of [cz - 7, cz + 7]) {const lx = x0 + 8; if (!inPoly(f.walk, lx, lz)) continue;
        for (const s_ of [-1, 1]) {const tz = lz + s_ * 2.85; cy(lx + .9, tz, .28, .28, y + .55, y + .58, marbleM, 18); cy(lx + .9, tz, .05, .07, y, y + .55, brassM, 8); tlamp(lx + .9, tz, y + .58); blk(f, lx + .55, lx + 1.25, tz - .35, tz + .35);}
        for (const s_ of [-1, 1]) if (ok(f, lx - 2.9, lz + s_ * 1.0, .45)) {armchair(f, lx - 2.9, lz + s_ * 1.0, PI / 2 + s_ * -.25, camelM); blk(f, lx - 3.3, lx - 2.5, lz + s_ - .4, lz + s_ + .4);}
        books(lx - 1.0, lz + .3, y + .43, 3); cy(lx - 1.4, lz - .25, .2, .2, y + .43, y + .45, brassM, 20); for (let k = 0; k < 3; k++) sp(lx - 1.45 + k * .08, y + .5, lz - .25, .05, k ? M({color: '#f0a63a', roughness: .5}) : greenM);
        obox(lx + .9, lz - 1.85, 0, .75, .05, .5, y + .46, camelM);
        if (ok(f, lx + 2.0, lz + 2.7, .4)) floorLamp(f, lx + 2.0, lz + 2.7); if (ok(f, lx + 2.0, lz - 2.7, .5)) plant(f, lx + 2.0, lz - 2.7);}
      // 大堂吧：酒柜背板换暖光灯箱 + 三层铜搁板，吧台上方一圈吊灯
      {const bxc = x1 - 6, bzc = z1 - 6; bx(bxc - .12, bxc + 2.42, y + 1.1, y + 3.0, bzc + 2.17, bzc + 2.2, onyxM);
        for (const yy of [1.16, 1.76, 2.36]) bx(bxc - .15, bxc + 2.45, y + yy, y + yy + .04, bzc + 1.95, bzc + 2.17, brassM);
        for (let k = 0; k < 5; k++) {const a = PI + (k + .5) / 5 * PI / 2; pend(f, bxc + Math.cos(a) * 3.1, bzc + Math.sin(a) * 3.1, y + 2.7, .16);}}
      // 空地上再补三组会客椅（地毯 + 一对扶手椅 + 小圆几 + 插花 + 落地灯）
      for (const [lx, lz, m, rm] of [[x0 + 7, cz, velvetM, rugA], [cx + 1, z0 + 5.5, camelM, rugC], [cx + 6, z1 - 5, velvetM, rugA]]) {const p_ = spot(f, lx, lz, 1.7); if (p_) cluster(f, p_[0], p_[1], m, rm);}
      for (const [lx, lz, m] of [[cx + 10.5, cz - 4, camelM], [cx - 10.5, cz - 6, velvetM], [cx - 9.2, cz + 4.6, velvetM]]) {const p_ = spot(f, lx, lz, 1.9); if (p_) borne(f, p_[0], p_[1], m);}}

    await yieldT();
    // ---- 45F 康莱德海景套房 ----
    {const f = F('room'), y = f.y, [cx, cz] = f.c, [x0, , z0] = f.bx, bdx = signature?cx-13.04:x0+6.5, bdz=signature?cz-6.45:cz-8, lvx = cx + 12, lvz = cz - 7;
      // 卧室：床下大地毯、床头整面竖格软包背景墙（铜收边，背面白线框）、两盏床头吊灯、床尾凳、靠枕
    if(!signature){
      rug(f, bdx - .4, bdz, 4.6, 4.0, rugB);
      for (let k = 0; k < 6; k++) {const z = bdz - 2.65 + k * .9; bx(bdx + 1.5, bdx + 1.6, y + .1, y + 2.8, z, z + .86, tuftM);}
      bx(bdx + 1.48, bdx + 1.64, y + 2.8, y + 2.86, bdz - 2.72, bdz + 2.72, brassM); for (const z of [bdz - 2.72, bdz + 2.66]) bx(bdx + 1.48, bdx + 1.64, y, y + 2.8, z, z + .06, brassM);
      if(refinedHome){
        for(let i=1;i<6;i++){
          const z=bdz-2.67+i*.9;
          bx(bdx+1.491,bdx+1.511,y+.15,y+2.77,z-.008,z+.008,brassM);
        }
        bx(bdx+1.433,bdx+1.476,y+2.754,y+2.784,bdz-2.65,bdz+2.65,coveM);
        for(const off of [-2.38,2.38]){
          for(let i=0;i<8;i++){
            const z=bdz+off+(i-3.5)*.06;
            bx(bdx+1.443,bdx+1.493,y+.13,y+2.75,z-.018,z+.018,woodM);
          }
        }
      }
      framesX(bdx + 1.6, 1, bdz - 2.65, bdz + 2.65, y + .15, y + 2.75, 3); blk(f, bdx + 1.4, bdx + 1.7, bdz - 2.75, bdz + 2.75);
      for (const s_ of [-1, 1]) pend(f, bdx + .95, bdz + s_ * 1.6, y + 1.45, .12);
      kit(f, 'bench', bdx - 1.62, bdz, -PI / 2); blk(f, bdx - 1.9, bdx - 1.37, bdz - 1, bdz + 1);}
      // 隔墙：卧室那面挂画 + 两盏壁灯，客厅那面白线框
      {const za = z0 + 2, zb = cz - 4.5, zm = (za + zb) / 2; pl(2.2, 1.3, cx - 9.04, y + 1.55, zm, -1, 0, artM[1]); bx(cx - 9.06, cx - 9.0, y + .86, y + 2.24, zm - 1.16, zm + 1.16, brassM);
        for (const z of [zm - 2.0, zm + 2.0]) sconceX(cx - 9, z, -1, y + 1.6); framesX(cx - 8.8, 1, za + .2, zb - .2, y + .12, y + 2.5, 4);}
      // 客厅：地毯、两头边几台灯、扶手椅、落地灯、靠枕、茶几上的书和花、电视两边书架 + 胡桃木背景墙、头顶三盏吊灯
      if (inPoly(f.walk, lvx, lvz)) {rug(f, lvx, lvz + 1.0, 5.6, 4.4, rugA);
        cy(lvx - 2.7, lvz, .25, .25, y + .5, y + .53, marbleM, 16); cy(lvx - 2.7, lvz, .04, .05, y, y + .5, brassM, 8); tlamp(lvx - 2.7, lvz, y + .53, .9); blk(f, lvx - 3.0, lvx - 2.4, lvz - .3, lvz + .3);
        if (ok(f, lvx + 2.75, lvz - .4, .3)) floorLamp(f, lvx + 2.75, lvz - .4);
        for (const [dx, dz, m] of [[-1.2, 2.9, velvetM], [-.35, 3.15, camelM]]) {cy(lvx + dx, lvz + dz, .28, .3, y, y + .42, m, 20); blk(f, lvx + dx - .3, lvx + dx + .3, lvz + dz - .3, lvz + dz + .3);}
        bx(lvx - 3.4, lvx + 3.4, y, y + 3.2, lvz + 4.7, lvz + 4.85, walnutM); blk(f, lvx - 3.5, lvx + 3.5, lvz + 4.6, lvz + 4.95);
        for (const s_ of [-1, 1]) {const x = lvx + s_ * 2.75; bx(x - .45, x + .45, y, y + 2.4, lvz + 4.35, lvz + 4.7, walnutM); pl(.8, 2.1, x, y + 1.2, lvz + 4.34, 0, -1, bookM); blk(f, x - .5, x + .5, lvz + 4.3, lvz + 4.7);}
        if (ok(f, lvx + 3.9, lvz + 3.9, .5)) plant(f, lvx + 3.9, lvz + 3.9);
        if(!signature)for (const [dx, dz, h] of [[-.6, 1.3, 1.3], [-.2, 1.7, 1.6], [.2, 1.4, 1.45]]) pend(f, lvx + dx, lvz + dz, y + 4 - h, .16);}
      {const p_ = spot(f, bdx + 5, bdz - 3, 1.7); if (p_) cluster(f, p_[0], p_[1], camelM, rugC);}
      // 卧室窗边：贵妃椅 + 圆地毯 + 小边几 + 落地灯（朝窗）
      {const p_ = spot(f, x0 + 3.4, bdz + 2.5, 1.1); if (p_) {const [lx, lz] = p_; disc(f, lx, lz, 1.5, rugRM); kit(f, 'chaise', lx, lz, -PI / 2);   // 康莱德精修：Blender 贵妃椅
        cy(lx, lz + 1.15, .22, .22, y + .5, y + .53, marbleM, 16); cy(lx, lz + 1.15, .03, .04, y, y + .5, brassM, 8); vase(lx, lz + 1.15, y + .53, .5); if(refinedHome){
          // 靠窗侧摆灯，留出床尾走道和看海的视线。
          for(const [a,b] of [[lx-1.22,lz-.68],[lx-1.1,lz+.84],[lx-.64,lz+1.25]]) {
            if(!ok(f,a,b,.42)) continue;
            floorLamp(f,a,b);blk(f,a-.24,a+.24,b-.24,b+.24);break;
          }
        } else if (ok(f, lx + .5, lz - 1.3, .3)) floorLamp(f, lx + .5, lz - 1.3); blk(f, lx - .95, lx + .95, lz - .42, lz + .42);}}
      // 康莱德精修：衣帽间地毯、中岛上方吊灯、皮坐墩；主卫浴缸前地垫、浴缸上方吊灯、门边绿植；客厅窗边一台三角钢琴
      {const PX = cx - 8.8; rug(f, PX + 2.4, cz - 11.3, 4.0, 5.6, rugC); pend(f, PX + 3.6, cz - 11.4, y + 2.55, .22); cy(PX + 2.0, cz - 11.4, .28, .3, y, y + .42, velvetM, 20); blk(f, PX + 1.7, PX + 2.3, cz - 11.7, cz - 11.1);}
      {const ta = Math.atan2(-17.5, 9.2), tr = rayEnd(inset(f.raw, 1.3), cx, cz, Math.sin(ta), Math.cos(ta)), tbx = cx + Math.sin(ta) * tr, tbz = cz + Math.cos(ta) * tr;
        rug(f, tbx - Math.sin(ta) * 1.05, tbz - Math.cos(ta) * 1.05, 1.4, .7, rugA, ta + PI / 2); pend(f, tbx + Math.cos(ta) * .3, tbz - Math.sin(ta) * .3, y + 2.3, .18); pend(f, tbx - Math.cos(ta) * .3, tbz + Math.sin(ta) * .3, y + 2.5, .14);
        const WX = cx - 14.0, WZ = cz + 1.55, pz = WZ + 8.0; if(signature)plant(f,WX-.5,pz);else {cy(WX - .5, pz, .28, .22, y, y + .6, stoneM, 16); sp(WX - .5, y + 1.2, pz, .4, greenM, 1, 1.4, 1);} blk(f, WX - .8, WX - .2, pz - .3, pz + .3);
        {const a = ta + PI / 2, c_ = Math.cos(a), s_ = Math.sin(a), at = (u, v) => [tbx + u * c_ + v * s_, tbz - u * s_ + v * c_];
          for (const v of [-1.85, 1.85]) {const [lx, lz] = at(0, v); if (inPoly(f.walk, lx, lz)) {planter(f, lx, lz);}}
          const [rx, rz] = at(-2.6, 0); disc(f, rx, rz, 1.25, rugRM); cy(rx, rz, .32, .34, y, y + .44, linenM, 24); cy(rx, rz, .33, .33, y + .44, y + .46, brassM, 24); blk(f, rx - .36, rx + .36, rz - .36, rz + .36);}
        for (const dz of [-1.45, 1.45]) sconceX(WX - .08, WZ + 4.6 + dz, -1, y + 1.6);}
      {const p_ = spot(f, cx + 18.5, cz - 5, 1.6); if (p_) {const [lx, lz] = p_, a = Math.atan2(cx - lx, cz - lz); disc(f, lx, lz, 1.9, rugRM); kit(f, 'piano', lx, lz, a); blk(f, lx - 1.0, lx + 1.0, lz - 1.0, lz + 1.0);}}
      // 书桌：椅子、台灯、书、合着的笔记本电脑
      {const dx_ = cx + 4, dz_ = z0 + 4; if (inPoly(f.walk, dx_, dz_)) {chair(f, dx_, dz_ + .75, PI, walnutM); tlamp(dx_ + .75, dz_ - .15, y + .76, .8); books(dx_ - .7, dz_ - .1, y + .76, 2); obox(dx_, dz_, 0, .34, .02, .24, y + .76, darkM);}}}

    await yieldT();
    // ---- 55F 云上厦门：云朵吊灯、核心筒两侧多媒体屏、咖啡座木地台 + 后吧台 + 发光菜单 + 甜品柜 + 吊灯、文创区背墙 + 展台、会客椅、窗边绿植 ----
    {const f = F('obs'), y = f.y, H = f.H, [cx, cz] = f.c, [c0, c1, c2, c3] = f.core, kx = cx + 9, kz = cz + 1, gx = cx - 9, gz = cz + 1;
      {const cl = inset(f.raw, 8.5), st = Math.max(1, Math.floor(cl.length / 8)); for (let i = 0; i < cl.length; i += st) {const [lx, lz] = cl[i]; if (lx > c0 - 1.5 && lx < c1 + 1.5 && lz > c2 - 1.5 && lz < c3 + 1.5) continue; const yy = y + H - 1.4 - (i % 3) * .25;
        sp(lx, yy + .12, lz, .62, cloudM, 1.3, .7, 1.1); for (let k = 0; k < 4; k++) {const a = k * 1.57 + .4; sp(lx + Math.cos(a) * .6, yy, lz + Math.sin(a) * .45, .42, cloudM, 1.3, .7, 1);} cy(lx, lz, .006, .006, yy + .4, y + H, steelM, 3);}}
      const skyT = ctexC(cvs(512, 180, (q, w, h) => {const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a5fa8'); g.addColorStop(.55, '#f3b27a'); g.addColorStop(.75, '#f7d7a0'); g.addColorStop(.76, '#2f86b8'); g.addColorStop(1, '#174a6e'); q.fillStyle = g; q.fillRect(0, 0, w, h);
        q.fillStyle = '#1d2a3a'; for (let i = 0; i < 26; i++) {const bw = 10 + rn2() * 18, bh = 14 + rn2() * 40; q.fillRect(i * 20, h * .76 - bh, bw, bh);}
        for (const [x, hh] of [[330, 100], [372, 84]]) {q.beginPath(); q.moveTo(x - 12, h * .76); q.quadraticCurveTo(x - 10, h * .76 - hh * .7, x, h * .76 - hh); q.quadraticCurveTo(x + 12, h * .76 - hh * .6, x + 12, h * .76); q.fill();}
        q.fillStyle = '#ffffff'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.fillText('云上厦门', 24, 48); q.font = '18px "Microsoft YaHei",sans-serif'; q.fillText('55F · 238 米 · 360° 看海', 26, 76);}));
      const skyM = M({map: skyT, emissive: '#ffffff', emissiveMap: skyT, emissiveIntensity: .6}, false);
      bx(c1, c1 + .06, y + 3.5, y + 5.7, cz - 2.9, cz + 2.9, blackM); pl(5.6, 2.0, c1 + .07, y + 4.6, cz, 1, 0, skyM); bx(c0 - .06, c0, y + 3.5, y + 5.7, cz - 2.9, cz + 2.9, blackM); pl(5.6, 2.0, c0 - .07, y + 4.6, cz, -1, 0, skyM);
      // 咖啡座
      flo([[kx - 4.6, kz - 6.8], [kx + 5.6, kz - 6.8], [kx + 5.6, kz + 2.2], [kx - 4.6, kz + 2.2]], y + .012, woodM);
      bx(kx - 2.4, kx + 2.4, y, y + .9, kz + 1.3, kz + 1.8, walnutM); bx(kx - 2.42, kx + 2.42, y + .9, y + .95, kz + 1.28, kz + 1.82, marbleM); bx(kx - 2.5, kx + 2.5, y, y + 3.6, kz + 1.8, kz + 1.95, walnutM); blk(f, kx - 2.5, kx + 2.5, kz + 1.25, kz + 2.0);
      for(const yy of [1.53,1.91])bx(kx-2.3,kx+2.3,y+yy,y+yy+.04,kz+1.55,kz+1.8,oakM);
      for(const dx of [-1.6,0,1.6])pend(f,kx+dx,kz-.978,y+2.54,.186);
      if (ok(f, kx + 3.3, kz + 1.0, .4)) planter(f, kx + 3.3, kz + 1.0);
      for (const [tx, tz] of [[kx - 3, kz - 4.5], [kx + 1, kz - 5], [kx + 4.5, kz - 3.5]]) if (inPoly(f.walk, tx, tz)) vase(tx, tz, y + .75, .5);
      // 文创区
      bx(gx - 2.6, gx + 2.6, y, y + 3.4, gz + 1.3, gz + 1.45, walnutM); bx(gx - 2.5, gx + 2.5, y + 3.0, y + 3.04, gz + 1.22, gz + 1.3, coveM); blk(f, gx - 2.6, gx + 2.6, gz + 1.25, gz + 1.5);
      rug(f, gx - .6, gz - 1.2, 8, 4.6, rugC);
      {const p_ = spot(f, gx - 3.8, gz - .8, .9); if (p_) {const [lx, lz] = p_;
        f.giftPod = [lx-cx,lz-cz];
        cy(lx + .9, lz, .03, .03, y, y + 1.5, steelM, 6); for (let k = 0; k < 4; k++) pl(.22, .15, lx + .9 + Math.sin(k * PI / 2) * .06, y + 1.0 + (k % 2) * .25, lz + Math.cos(k * PI / 2) * .06, Math.sin(k * PI / 2), Math.cos(k * PI / 2), artM[k]); blk(f, lx - .8, lx + 1.0, lz - .6, lz + .6);}}
      {const t = ctexC(cvs(512, 512, (q, w, h) => {q.fillStyle = '#e9eef0'; q.beginPath(); q.arc(256, 256, 254, 0, 7); q.fill(); q.strokeStyle = '#2f86b8'; q.lineWidth = 14; q.beginPath(); q.arc(256, 256, 236, 0, 7); q.stroke(); q.lineWidth = 4; q.beginPath(); q.arc(256, 256, 210, 0, 7); q.stroke();
          for (let k = 0; k < 8; k++) {const a = k * PI / 4, L = k % 2 ? 130 : 195; q.fillStyle = k % 2 ? '#9fc7dc' : '#2f86b8'; q.beginPath(); q.moveTo(256 + Math.cos(a) * L, 256 + Math.sin(a) * L); q.lineTo(256 + Math.cos(a + .2) * 46, 256 + Math.sin(a + .2) * 46); q.lineTo(256 + Math.cos(a - .2) * 46, 256 + Math.sin(a - .2) * 46); q.fill();}
          q.fillStyle = '#f7d27a'; q.beginPath(); q.arc(256, 256, 44, 0, 7); q.fill(); q.fillStyle = '#0e2a4a'; q.textAlign = 'center'; q.font = 'bold 26px "Microsoft YaHei",sans-serif'; q.fillText('360°', 256, 266);}));
        const m = M({map: t, roughness: .35, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .12}, false); m.userData.noBlob = true; disc(f, cx + 4.5, c3 + 6.4, 2.3, m);}
      for (const [lx, lz, m] of [[cx + 11, cz - 8, camelM], [cx - 11, cz - 7, velvetM]]) {const p_ = spot(f, lx, lz, 1.9); if (p_) borne(f, p_[0], p_[1], m);}
      // 会客椅两组
      for (const [lx, lz, m] of [[f.bx[0] + 7, cz - 6, camelM], [cx - 8, f.bx[3] - 5, velvetM]]) {const p_ = spot(f, lx, lz, 1.7); if (p_) cluster(f, p_[0], p_[1], m, rugA);}
      // 窗边长凳之间补绿植
      {const r = inset(f.raw, 3.0); let a2 = 3.5; for (let i = 0; i < r.length; i++) {const [a, b] = r[i], [c, d] = r[(i + 1) % r.length]; a2 += Math.hypot(c - a, d - b); if (a2 < 7) continue; a2 = 0; if (ok(f, a, b, .6) && !iaNear(f, a, b, 1.8)) planter(f, a, b);}}}
    // ===== 55F 云上厦门 · 第二轮（生图建模，2026-11-30）：用户说还偏空，按帝景苑第三轮的密度补 =====
    // 依据（携程 / 去哪儿 / Klook / 永安旅游的游记和介绍）：整层落地窗、付费望远镜、咖啡雅座、奶茶小吃、纪念品店（明信片、纪念衫、伴手礼、IP 周边）、透明地板拍照、室内布置好的拍照区
    // 补：窗边四五组朝海的会客座（地毯 + 三人沙发 + 两张单椅 + 茶几 + 落地灯 + 绿植）、咖啡吧（窗边长吧台 + 高脚凳、小圆桌、立式菜单牌、甜品冷柜）、
    //     文创（中岛货架、T 恤挂架、白鹭公仔展台）、拍照打卡（「云上厦门」四个大字块 + 云朵、翅膀墙 + 脚印）、望远镜脚下圆地毯 + 两侧铜柱绒绳、吊顶再加一级灯槽
    await yieldT();
    {const f = F('obs'), y = f.y, H = f.H, [cx, cz] = f.c, kx = cx + 9, kz = cz + 1;
      const LL = (px, pz, a, ox, oz) => [px + ox * Math.cos(a) + oz * Math.sin(a), pz - ox * Math.sin(a) + oz * Math.cos(a)];
      const faceOut = (px, pz) => Math.atan2(px - cx, pz - cz), faceIn = (px, pz) => Math.atan2(cx - px, cz - pz);
      const ropeM = M({color: '#b8323a', roughness: .8, emissive: '#3a0a0e', emissiveIntensity: .2});
      const sofa3 = (lx, lz, a, m, w = 2.2) => {obox(lx, lz, a, w, .34, .82, y + .1, m); obox(lx, lz, a, w, .5, .2, y + .44, m, 0, -.31); for (const sd of [-1, 1]) obox(lx, lz, a, .2, .3, .82, y + .3, m, sd * (w / 2 - .1), 0);
        [-.68, 0, .68].forEach((ox, k) => obox(lx, lz, a, .48, .34, .14, y + .46, k === 1 ? velvetM : linenM, ox, -.17));
        for (const [ox, oz] of [[-w / 2 + .12, -.32], [w / 2 - .12, -.32], [-w / 2 + .12, .32], [w / 2 - .12, .32]]) {const [px, pz] = LL(lx, lz, a, ox, oz); cy(px, pz, .025, .02, y, y + .1, brassM, 6);}};
      // ---- 窗边会客座：每组朝海 ----
      const viewGroup = (gx, gz, m1, m2) => {const a = faceOut(gx, gz); {const [rx, rz] = LL(gx, gz, a, 0, .5); rug(f, rx, rz, 5.2, 3.2, rugA, a);}
        sofa3(gx, gz, a, m1);
        for (const sd of [-1, 1]) {const [px, pz] = LL(gx, gz, a, sd * 2.05, .8); armchair(f, px, pz, a - sd * .5, m2); blk(f, px - .45, px + .45, pz - .45, pz + .45);}
        {const [px, pz] = LL(gx, gz, a, 0, 1.3); cy(px, pz, .45, .45, y + .38, y + .42, marbleM, 24); cy(px, pz, .12, .2, y, y + .38, brassM, 12); vase(px - .16, pz, y + .42, .6); books(px + .16, pz + .05, y + .42, 2); blk(f, px - .5, px + .5, pz - .5, pz + .5);}
        {const [px, pz] = LL(gx, gz, a, -2.7, -.45); if (ok(f, px, pz, .3)) floorLamp(f, px, pz);} {const [px, pz] = LL(gx, gz, a, 2.75, -.4); if (ok(f, px, pz, .35)) planter(f, px, pz);}
        blk(f, gx - 1.2, gx + 1.2, gz - 1.2, gz + 1.2);};
      // 窗边那圈长凳当第一排，会客座退后一排：沿离窗 6.8 米那一圈找空位，组和组至少隔 7 米
      {const ringP = inset(f.raw, 6.8), got = [], MS = [[camelM, velvetM], [velvetM, camelM], [camelM, linenM], [velvetM, linenM], [camelM, velvetM], [velvetM, camelM]];
        for (let i = 0; i < ringP.length && got.length < 6; i++) {const [x, z] = ringP[i]; if (got.some(([a, b]) => Math.hypot(x - a, z - b) < 7.5)) continue; if (!ok(f, x, z, 1.4) || iaNear(f, x, z, 2.6)) continue;
          if (x > GF.x0 - 2.5 && x < GF.x1 + 2.5 && z > GF.z0 - 2.5 && z < GF.z1 + 2.5) continue; if (Math.hypot(x - f.lift[0], z - f.lift[1]) < 4.2) continue;   // 别压玻璃地板，别堵电梯口
          const a = faceOut(x, z), side = [LL(x, z, a, -2.4, .3), LL(x, z, a, 2.4, .3), LL(x, z, a, 0, 1.4)]; if (!side.every(([qx, qz]) => ok(f, qx, qz, .35))) continue;
          got.push([x, z]); viewGroup(x, z, ...MS[got.length % MS.length]);}}
      // 空档里再放几组「双人观景座」：两张朝海的扶手椅 + 中间小圆几 + 地毯 + 一盆绿植（比整组小，塞得进长凳之间）
      {const ringP = inset(f.raw, 5.4), got = [], MS = [camelM, velvetM, linenM];
        for (let i = 0; i < ringP.length && got.length < 6; i++) {const [x, z] = ringP[i]; if (got.some(([a, b]) => Math.hypot(x - a, z - b) < 5.5)) continue;
          if (!ok(f, x, z, .9) || iaNear(f, x, z, 2.0)) continue; if (x > GF.x0 - 2 && x < GF.x1 + 2 && z > GF.z0 - 2 && z < GF.z1 + 2) continue; if (Math.hypot(x - f.lift[0], z - f.lift[1]) < 3.8) continue; if (Math.hypot(x - (f.core[1] + 4), z - (f.core[3] + 4)) < 3.6) continue;   // 儿童角那块软垫留着
          const a = faceOut(x, z), pts = [LL(x, z, a, -.75, 0), LL(x, z, a, .75, 0), LL(x, z, a, 1.55, -.3)]; if (!pts.every(([qx, qz]) => ok(f, qx, qz, .3))) continue;
          got.push([x, z]); const m = MS[got.length % MS.length]; {const [rx, rz] = LL(x, z, a, 0, .25); rug(f, rx, rz, 2.6, 1.9, rugC, a);}
          armchair(f, pts[0][0], pts[0][1], a + .15, m); armchair(f, pts[1][0], pts[1][1], a - .15, m);
          {const [tx, tz] = LL(x, z, a, 0, .25); cy(tx, tz, .24, .24, y + .5, y + .53, marbleM, 18); cy(tx, tz, .04, .05, y, y + .5, brassM, 8); cy(tx - .06, tz, .04, .035, y + .53, y + .63, whiteM, 10);}
          planter(f, pts[2][0], pts[2][1]); blk(f, x - 1.25, x + 1.25, z - .55, z + .55);}}
      await yieldT();
      // ---- 咖啡吧：东侧窗边一条长吧台 + 高脚凳（看着海喝咖啡）----
      {const r = inset(f.raw, 2.35), edgeX = z => {let best = -1e9; for (let i = 0; i < r.length; i++) {const [a, b] = r[i], [c, d] = r[(i + 1) % r.length]; if ((b - z) * (d - z) > 0 || b === d) continue; const xx = a + (c - a) * (z - b) / (d - b); if (xx > best) best = xx;} return best;};
        for (const z of [-2.6, .2, 3.0, 5.8]) {const xe = edgeX(z), lx = xe - .3; if (!(lx > cx + 12) || !ok(f, lx - .5, z, .45)) continue;
          bx(lx - .28, lx + .28, y + 1.02, y + 1.07, z - 1.3, z + 1.3, oakM); bx(lx - .05, lx + .05, y, y + 1.02, z - 1.2, z + 1.2, walnutM); bx(lx - .3, lx + .3, y, y + .06, z - 1.25, z + 1.25, walnutM);
          for (const dz of [-.65, .65]) {const sx = lx - .75; cy(sx, z + dz, .19, .19, y + .72, y + .78, camelM, 16); cy(sx, z + dz, .025, .03, y, y + .72, steelM, 8); cy(sx, z + dz, .16, .16, y + .3, y + .32, steelM, 14); cy(sx, z + dz, .18, .2, y, y + .02, steelM, 14);
            cy(lx + .05, z + dz, .04, .035, y + 1.07, y + 1.18, whiteM, 10);}
          blk(f, lx - .32, lx + .32, z - 1.3, z + 1.3);}}
      // 咖啡座：再加一张小圆桌两把椅子、立式菜单牌、甜品冷柜
      {const p_ = spot(f, kx + 6.3, kz - .6, .9); if (p_) {const [tx, tz] = p_; cy(tx, tz, .4, .4, y + .72, y + .75, marbleM, 24); cy(tx, tz, .05, .07, y, y + .72, steelM, 8); chair(f, tx, tz - .62, 0, camelM); chair(f, tx, tz + .62, PI, camelM); vase(tx, tz, y + .75, .45); blk(f, tx - .45, tx + .45, tz - .45, tz + .45);}}
      {const x = kx + 2.9, z = kz - 1.9; if (ok(f, x, z, .3)) {bx(x - .03, x + .03, y, y + 1.2, z - .03, z + .03, walnutM); bx(x - .35, x + .35, y + .7, y + 1.45, z - .03, z + .03, darkM); pl(.62, .66, x, y + 1.08, z - .035, 0, -1, signM('今日推荐', '椰子冰拿铁 · ¥30', '#2b2a28', '#f3e2b8', 256, 256)); cy(x, z, .2, .22, y, y + .04, walnutM, 14); blk(f, x - .25, x + .25, z - .25, z + .25);}}
      // 冷柜、点单屏和咖啡机由 upperStudio 与吧台合并。
      await yieldT();
      // ---- 文创：中岛货架（两面摆满伴手礼）、T 恤挂架、白鹭公仔展台 ----

      {const p_ = spot(f, cx - 13.6, cz + 3.8, 1.2); if (p_) {const [gx, gz] = p_; bx(gx - 1.0, gx + 1.0, y, y + .2, gz - .32, gz + .32, walnutM); bx(gx - .03, gx + .03, y + .2, y + 1.35, gz - .3, gz + .3, whiteM);
        for (const yy of [.2, .62, 1.0, 1.35]) bx(gx - 1.0, gx + 1.0, y + yy, y + yy + .035, gz - .32, gz + .32, oakM);
        f.giftAisle = [gx-cx,gz-cz];
        pl(1.0, .26, gx, y + 1.6, gz, 0, -1, signM('厦门伴手礼', '', '#7a1c2c', '#ffe9b0', 256, 64)); bx(gx - .5, gx + .5, y + 1.47, y + 1.73, gz - .015, gz + .015, darkM); blk(f, gx - 1.05, gx + 1.05, gz - .4, gz + .4);}}
      {const p_ = spot(f, cx - 11.6, cz + 6.4, .9); if (p_) {const [tx, tz] = p_; for (const sd of [-1, 1]) {bx(tx + sd * .7 - .02, tx + sd * .7 + .02, y, y + 1.5, tz - .02, tz + .02, steelM); bx(tx + sd * .7 - .2, tx + sd * .7 + .2, y, y + .03, tz - .2, tz + .2, steelM);}
        bx(tx - .72, tx + .72, y + 1.48, y + 1.51, tz - .015, tz + .015, steelM);
        f.giftShirts=[tx-cx,tz-cz];
        pl(.8, .2, tx, y + 1.66, tz - .03, 0, -1, signM('纪念衫', '', '#0e2a4a', '#ffd23f', 256, 64)); blk(f, tx - .8, tx + .8, tz - .3, tz + .3);}}
      {const p_ = spot(f, cx - 15.2, cz + .2, .8); if (p_) {const [px, pz] = p_; cy(px, pz, .5, .55, y, y + .62, whiteM, 24); cy(px, pz, .56, .56, y + .62, y + .66, oakM, 24);
        sp(px, y + 1.0, pz, .32, whiteM, 1.25, .9, 1); sp(px + .26, y + 1.42, pz, .15, whiteM); add(new THREE.ConeGeometry(.04, .18, 8).rotateZ(-PI / 2).translate(...(([a, b]) => [a, 0, b])(L2W(px + .44, pz))).translate(0, y + 1.42, 0), M({color: '#f2c218', roughness: .4}));
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.12, .95], [.2, 1.2], [.26, 1.36]].map(([ox, yy]) => {const [X, Z] = L2W(px + ox, pz); return new THREE.Vector3(X, y + yy, Z);})), 8, .06, 8), whiteM);
        for (const sd of [-1, 1]) sp(px - .05, y + 1.05, pz + sd * .3, .2, whiteM, 1.3, .35, .7); for (const sd of [-1, 1]) sp(px + .3, y + 1.46, pz + sd * .06, .025, darkM);
        pl(.7, .18, px, y + .45, pz - .56, 0, -1, signM('白鹭公仔 · ¥68', '', '#1f5a3a', '#ffe9b0', 256, 64)); blk(f, px - .6, px + .6, pz - .6, pz + .6);}}
      await yieldT();
      // ---- 拍照打卡：「云上厦门」四个大字块 + 云朵（背后就是落地窗）；翅膀墙 + 脚印 ----
      {const p_ = spot(f, cx + 10, f.bx[3] - 3.0, 2.0); if (p_) {const [px, pz] = p_, a = faceIn(px, pz);
        const chT = (ch, bg) => {const t = ctexC(cvs(128, 128, q => {q.fillStyle = bg; q.fillRect(0, 0, 128, 128); q.fillStyle = 'rgba(255,255,255,.25)'; q.fillRect(0, 0, 128, 10); q.fillStyle = '#ffffff'; q.font = 'bold 88px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, 64, 70);})); return M({map: t, roughness: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .25}, false);};
        obox(px, pz, a, 4.4, .3, 1.3, y, whiteM); obox(px, pz, a, 4.5, .04, 1.4, y + .3, oakM);
        [['云', '#4aa3df'], ['上', '#f29bb8'], ['厦', '#f2c230'], ['门', '#e86a5a']].forEach(([ch, bg], i) => obox(px, pz, a + (i % 2 ? .08 : -.06), .9, .9, .9, y + .34 + (i % 2) * .08, chT(ch, bg), -1.5 + i, 0));
        for (const [ox, oy, r] of [[-2.1, 1.75, .42], [-1.7, 2.0, .32], [2.0, 1.9, .45], [2.4, 1.6, .3], [1.6, 2.15, .3]]) {const [qx, qz] = LL(px, pz, a, ox, -.25); sp(qx, y + oy, qz, r, cloudM, 1.3, .75, 1);}
        {const [qx, qz] = LL(px, pz, a, 0, 1.9); disc(f, qx, qz, .55, M({color: '#ffd23f', roughness: .6, emissive: '#5a4210', emissiveIntensity: .2}, false));}
        {const [b0x, b0z] = LL(px, pz, a, 0, 0); blk(f, b0x - 2.2, b0x + 2.2, b0z - .7, b0z + .7);}}}
      {const p_ = spot(f, f.bx[0] + 5.4, cz - 7.0, 1.2); if (p_) {const [px, pz] = p_, a = faceIn(px, pz);
        const wT = ctexC(cvs(512, 416, (q, w, h) => {const g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#bfe3f7'); g.addColorStop(1, '#f7d7e4'); q.fillStyle = g; q.fillRect(0, 0, w, h);
          for (const sd of [-1, 1]) for (let k = 0; k < 6; k++) {q.save(); q.translate(w / 2 + sd * 40, 190); q.rotate(sd * (.25 + k * .2)); q.fillStyle = k % 2 ? '#ffffff' : '#f4f8ff'; q.strokeStyle = '#7fb3d9'; q.lineWidth = 4; q.beginPath(); q.ellipse(sd * (70 + k * 6), 0, 95 - k * 8, 26, 0, 0, 7); q.fill(); q.stroke(); q.restore();}
          q.fillStyle = '#0e2a4a'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText('云上厦门 · 238 米', w / 2, h - 34);}));
        obox(px, pz, a, 3.4, 2.7, .2, y, whiteM); {const [qx, qz] = LL(px, pz, a, 0, .105); pl(3.2, 2.6, qx, y + 1.38, qz, Math.sin(a), Math.cos(a), M({map: wT, roughness: .6, emissive: '#ffffff', emissiveMap: wT, emissiveIntensity: .2}, false));}
        for (const sd of [-1, 1]) {const [qx, qz] = LL(px, pz, a, sd * .2, 1.2); add(new THREE.CircleGeometry(.1, 16).scale(1, 1.8, 1).rotateX(-PI / 2).rotateY(TH + a).translate(...(([X, Z]) => [X, y + .02, Z])(L2W(qx, qz))), M({color: '#3a6fa0', roughness: .7}, false));}
        {const [b0x, b0z] = LL(px, pz, a, 0, 0); blk(f, b0x - 1.75, b0x + 1.75, b0z - .5, b0z + .5);}}}
      await yieldT();
      // ---- 望远镜：脚下一块圆地毯，两侧铜柱 + 红绒绳（正面留口子让人进去看）----
      {const raw = f.walk; for (let k = 0; k < 4; k++) {const p = raw[Math.floor(k * raw.length / 4)], tx = p[0] + (cx - p[0]) * .08, tz = p[1] + (cz - p[1]) * .08, dx = cx - tx, dz = cz - tz, dl = Math.hypot(dx, dz) || 1, ix = dx / dl, iz = dz / dl, base = Math.atan2(ix, iz);
        disc(f, tx + ix * .35, tz + iz * .35, 1.3, rugRM);
        const post = ang => [tx + Math.sin(base + ang) * 1.35, tz + Math.cos(base + ang) * 1.35];
        for (const sd of [-1, 1]) {const A = post(sd * 1.0), B = post(sd * 1.75); for (const [qx, qz] of [A, B]) {cy(qx, qz, .03, .03, y, y + .9, brassM, 8); cy(qx, qz, .14, .16, y, y + .04, brassM, 14); sp(qx, y + .93, qz, .05, brassM);}
          const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, ux = B[0] - A[0], uz = B[1] - A[1], L = Math.hypot(ux, uz); obox(mx, mz, Math.atan2(-uz, ux), L, .04, .04, y + .8, ropeM);}}}
      // ---- 吊顶再加一级：靠窗压低的那圈里面再收一圈，边上一道灯槽、一排筒灯 ----
      {const D1 = 3.0, D2 = 6.6, yS = y + H - .38, V = p => {const [X, Z] = L2W(p[0], p[1]); return new THREE.Vector2(X, Z);};
        const sh = new THREE.Shape(inset(f.raw, D1).map(V)); sh.holes.push(new THREE.Path(inset(f.raw, D2).map(V))); add(new THREE.ShapeGeometry(sh).rotateX(PI / 2).translate(0, yS, 0), ceilM);
        ring(inset(f.raw, D2), yS, y + H, ceilM); ring(inset(f.raw, D2 + .03), yS - .05, yS, coveM);
        const mid = inset(f.raw, (D1 + D2) / 2); let a2 = 0; for (let i = 0; i < mid.length; i++) {const [a, b] = mid[i], [c, d] = mid[(i + 1) % mid.length]; a2 += Math.hypot(c - a, d - b); if (a2 < 3) continue; a2 = 0; const [X, Z] = L2W(a, b); add(new THREE.CircleGeometry(.11, 12).rotateX(PI / 2).translate(X, yS - .006, Z), lightM);}}}
  }

  await yieldT();
  // =================== 康莱德精修：A 塔 3号入口地面大堂（门在 entrance_signs.js，坐标取自 entrances.js：门 [-692, 534]，朝海、外面只有 1.6 米落客人行道）===================
  // 门里紧贴着商场 1F 的书店（商场的店铺和行走面不归这里），所以「大堂电梯厅」画在门玻璃后面一块发光景深板上：看得见、走不进去；按 F 照旧直接开 A 塔电梯菜单
  // 门外：门童（酒红制服）、礼宾台 + 礼宾员、行李员 + 黄铜行李车、红地毯、两边落地花缸
  {const [lx0, lz0] = W2L(-692.0, 534.0), gy = (ctx.ground ? ctx.ground(-692.0, 534.0) : 1.5) + .15, gf = {y: gy};   // 落客人行道比路面高 15 厘米
    conradGate(ctx,TH,gy);
    IA.push({walkLift:true,seaDoor:true,f:FL[0],x:lx0,z:lz0,r:2.48,label:()=>['康莱德酒店','空中大堂 · 海景套房'],act:()=>openMenu(FL[0])});
    for (const s_ of [-1, 1]) kit(gf, 'urn', lx0 + s_ * 3.8, lz0 + .5, 0);
    kit(gf, 'cart', lx0 + 2.6, lz0 + .75, 0);
    kit(gf, 'podium', lx0 - 2.72, lz0 + .5, 0, .7); staff(gf, lx0 - 2.72, lz0 + .1, 0, {shirt: '#3a2a1e'});   // 门外礼宾台（缩到七成，雨棚下人行道只有 1.6 米）+ 礼宾员站台后
    staff(gf, lx0 - 1.75, lz0 + 1.0, .35, {shirt: '#7a1f24', pants: '#22324a'});   // 门童站门边 staff(gf, lx0 + 2.0, lz0 + 1.25, -.6, {shirt: '#22324a'});
    const crT = ctexC(cvs(256, 128, (q, w, h) => {q.fillStyle = '#c9a35a'; q.fillRect(0, 0, w, h); q.fillStyle = '#a3262a'; q.fillRect(8, 8, w - 16, h - 16); q.strokeStyle = '#e3c27a'; q.lineWidth = 3; q.strokeRect(16, 16, w - 32, h - 32);}));
    {const [x, z] = L2W(lx0, lz0 + .9); add(new THREE.PlaneGeometry(3.2, 1.45).rotateX(-PI / 2).rotateY(TH).translate(x, gy + .012, z), M({map: crT, roughness: 1, emissive: '#ffffff', emissiveMap: crT, emissiveIntensity: .08, polygonOffset: true, polygonOffsetFactor: -2}, false));}
    // 门玻璃后面：一点透视画出来的空中大堂式门厅 —— 大理石地面、两部电梯（铜门套、楼层灯）、「CONRAD 康莱德」铜牌、左边礼宾台 + 礼宾员、右边花缸、水晶吊灯
    const lbT = ctexC(cvs(1024, 640, (q, w, h) => {const vx = w / 2, vy = h * .46, P2 = (x, y) => [vx + (x - vx), vy + (y - vy)];
      const bw = w * .56, bh = h * .5, bx0 = vx - bw / 2, by0 = vy - bh * .55, bx1 = vx + bw / 2, by1 = by0 + bh;   // 后墙
      let g = q.createLinearGradient(0, 0, 0, by0); g.addColorStop(0, '#f6efe2'); g.addColorStop(1, '#e9dcc4'); q.fillStyle = g; q.beginPath(); q.moveTo(0, 0); q.lineTo(w, 0); q.lineTo(bx1, by0); q.lineTo(bx0, by0); q.fill();   // 天花
      q.fillStyle = '#d8c3a0'; q.beginPath(); q.moveTo(0, 0); q.lineTo(bx0, by0); q.lineTo(bx0, by1); q.lineTo(0, h); q.fill(); q.fillStyle = '#d2bc97'; q.beginPath(); q.moveTo(w, 0); q.lineTo(bx1, by0); q.lineTo(bx1, by1); q.lineTo(w, h); q.fill();   // 两侧木墙
      for (let k = 1; k < 7; k++) {const t = k / 7; q.strokeStyle = 'rgba(120,84,48,.35)'; q.lineWidth = 3; q.beginPath(); q.moveTo(bx0 * t, by0 * t); q.lineTo(bx0 * t, by1 + (h - by1) * (1 - t)); q.stroke(); q.beginPath(); q.moveTo(w - (w - bx1) * t, by0 * t); q.lineTo(w - (w - bx1) * t, by1 + (h - by1) * (1 - t)); q.stroke();}
      q.fillStyle = '#f2ece2'; q.beginPath(); q.moveTo(0, h); q.lineTo(bx0, by1); q.lineTo(bx1, by1); q.lineTo(w, h); q.fill();   // 大理石地面 + 拼缝
      q.strokeStyle = 'rgba(150,128,100,.45)'; q.lineWidth = 2; for (let k = -6; k <= 6; k++) {q.beginPath(); q.moveTo(vx + k * bw / 12, by1); q.lineTo(vx + k * w / 6, h); q.stroke();} for (let k = 1; k < 6; k++) {const t = Math.pow(k / 6, 1.6), yy = by1 + (h - by1) * t, xl = bx0 * (1 - t), xr = bx1 + (w - bx1) * t; q.beginPath(); q.moveTo(xl, yy); q.lineTo(xr, yy); q.stroke();}
      q.fillStyle = 'rgba(176,58,50,.85)'; q.beginPath(); q.moveTo(vx - bw * .16, by1); q.lineTo(vx + bw * .16, by1); q.lineTo(vx + w * .2, h); q.lineTo(vx - w * .2, h); q.fill();   // 红地毯一路铺到电梯
      g = q.createLinearGradient(0, by0, 0, by1); g.addColorStop(0, '#efe3cc'); g.addColorStop(1, '#e2d2b4'); q.fillStyle = g; q.fillRect(bx0, by0, bw, bh);   // 后墙石材
      for (const ex of [vx - bw * .22, vx + bw * .22]) {const ew = bw * .26, eh = bh * .74, ey = by1 - eh; q.fillStyle = '#c9a35a'; q.fillRect(ex - ew / 2 - 8, ey - 8, ew + 16, eh + 8); q.fillStyle = '#b9c3ca'; q.fillRect(ex - ew / 2, ey, ew, eh); q.fillStyle = '#9aa6ae'; q.fillRect(ex - 1, ey, 2, eh);
        q.fillStyle = '#1c1d20'; q.fillRect(ex - 34, ey - 34, 68, 20); q.fillStyle = '#ffb347'; q.font = 'bold 15px Arial'; q.textAlign = 'center'; q.fillText('▲ 37F', ex, ey - 19);}
      q.fillStyle = '#c9a35a'; q.fillRect(vx - 6, by1 - bh * .42, 12, 26); q.fillStyle = '#fff4de'; q.beginPath(); q.arc(vx, by1 - bh * .42 + 8, 3.5, 0, 7); q.fill();
      q.fillStyle = '#2a2018'; q.fillRect(vx - 120, by0 + 14, 240, 58); q.strokeStyle = '#c9a35a'; q.lineWidth = 4; q.strokeRect(vx - 120, by0 + 14, 240, 58); q.fillStyle = '#fff1d0'; q.textAlign = 'center'; q.font = 'bold 30px Georgia,serif'; q.fillText('CONRAD', vx, by0 + 46); q.font = '15px "Microsoft YaHei",sans-serif'; q.fillText('康莱德酒店 · 电梯直达 37F 大堂', vx, by0 + 66);
      {const cx_ = w * .16, cy_ = h * .74; q.fillStyle = '#7a5236'; q.beginPath(); q.moveTo(cx_ - 90, cy_); q.lineTo(cx_ + 90, cy_ - 10); q.lineTo(cx_ + 90, cy_ + 70); q.lineTo(cx_ - 90, cy_ + 86); q.fill(); q.fillStyle = '#f3efe8'; q.beginPath(); q.moveTo(cx_ - 96, cy_); q.lineTo(cx_ + 94, cy_ - 11); q.lineTo(cx_ + 94, cy_ - 2); q.lineTo(cx_ - 96, cy_ + 10); q.fill();   // 礼宾台
        q.fillStyle = '#22324a'; q.beginPath(); q.ellipse(cx_ + 6, cy_ - 34, 26, 30, 0, 0, 7); q.fill(); q.fillStyle = '#f6d2b8'; q.beginPath(); q.arc(cx_ + 6, cy_ - 82, 26, 0, 7); q.fill(); q.fillStyle = '#1d1a18'; q.beginPath(); q.arc(cx_ + 6, cy_ - 90, 26, Math.PI, 0); q.fill(); q.beginPath(); q.arc(cx_ - 3, cy_ - 80, 3, 0, 7); q.arc(cx_ + 15, cy_ - 80, 3, 0, 7); q.fill();
        q.fillStyle = '#e3c27a'; q.font = 'bold 16px "Microsoft YaHei",sans-serif'; q.fillText('礼宾 CONCIERGE', cx_, cy_ + 46);}
      {const ux = w * .86, uy = h * .9; q.fillStyle = '#e3d6c2'; q.beginPath(); q.moveTo(ux - 40, uy); q.lineTo(ux + 40, uy); q.lineTo(ux + 50, uy - 80); q.lineTo(ux - 50, uy - 80); q.fill(); q.fillStyle = '#4f8f45'; q.beginPath(); q.arc(ux, uy - 120, 56, 0, 7); q.fill();
        for (let k = 0; k < 14; k++) {q.fillStyle = ['#f7f2ea', '#e07aa0', '#f08a6a'][k % 3]; q.beginPath(); q.arc(ux + Math.cos(k * 2.3) * 40, uy - 125 + Math.sin(k * 1.7) * 36, 11, 0, 7); q.fill();}}
      {const ly = h * .08; q.strokeStyle = '#c9a35a'; q.lineWidth = 3; q.beginPath(); q.moveTo(vx, 0); q.lineTo(vx, ly); q.stroke(); q.beginPath(); q.ellipse(vx, ly + 22, 90, 18, 0, 0, 7); q.stroke();
        for (let k = 0; k < 16; k++) {const a = k / 16 * Math.PI * 2; q.fillStyle = 'rgba(255,244,220,.95)'; q.beginPath(); q.ellipse(vx + Math.cos(a) * 90, ly + 22 + Math.sin(a) * 18 + 14, 4, 9, 0, 0, 7); q.fill();}
        g = q.createRadialGradient(vx, ly + 30, 4, vx, ly + 30, 260); g.addColorStop(0, 'rgba(255,226,170,.55)'); g.addColorStop(1, 'rgba(255,226,170,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h * .7);}
      for (const dx of [-.3, .3]) {const sx = vx + dx * w; g = q.createRadialGradient(sx, h * .2, 2, sx, h * .2, 90); g.addColorStop(0, 'rgba(255,236,190,.7)'); g.addColorStop(1, 'rgba(255,236,190,0)'); q.fillStyle = g; q.fillRect(sx - 90, h * .2 - 90, 180, 180);}
      g = q.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.47, 'rgba(255,255,255,.22)'); g.addColorStop(.55, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h);}));   // 一道斜的玻璃反光（画板贴在门玻璃外侧一点点：放在玻璃后面会被那层 45% 的浅蓝玻璃冲得发白）
    pl(4.24, 2.66, lx0, gy + 1.3, lz0 + .17, 0, 1, M({map: lbT, roughness: .9, emissive: '#ffffff', emissiveMap: lbT, emissiveIntensity: .5}, false));}

  // =================== 能站的面、挡人 ===================
  const onSky = (lx, lz) => promenade?overDeck(SKY,lx,lz):lx > SKY.x0 + .3 && lx < SKY.x1 - .3 && lz > SKY.z0 && lz < SKY.z1 - .3;
  const floorAt = y => FL.find(f => f.k !== 'mall' && y > f.y - 1.5 && y < f.y + 3.5);
  ctx.surfaces.push((x, z, yNow) => {const f = floorAt(yNow); if (!f) return null; const [lx, lz] = W2L(x, z); if (inPoly(f.raw, lx, lz) || (f.k === 'sky' && onSky(lx, lz))) return f.y; return null;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const f = floorAt(y); if (!f) return false; const [lx, lz] = W2L(x, z); return inPoly(f.raw, lx, lz) || (f.k === 'sky' && onSky(lx, lz));});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const f = floorAt(y); if (!f) return false; const [lx, lz] = W2L(x, z);
    if (f.k === 'sky') {
      if (promenade) {
        if(Math.abs(lx-f.c[0])<1.56&&Math.abs(lz-SKY.frame.z)<.42)return true;
        if(lz>=SKY.skin-.17&&lz<SKY.skin+.06&&Math.abs(lx-f.c[0])<2.47)return true;
        if(lz>SKY.skin-.28&&Math.abs(lx-f.c[0])<22&&lz<SKY.z1+3)return !onSky(lx,lz);
        if(Math.abs(Math.abs(lx-f.c[0])-5.17)<.23&&Math.abs(lz-SKY.zm+2.42)<.29)return true;
      }
      if(onSky(lx,lz))return false;
    }
    if (!inPoly(f.walk, lx, lz)) return inPoly(f.raw, lx, lz) || Math.hypot(lx - f.c[0], lz - f.c[1]) < 80;
    for (const b of BL) if (b[0] === f && lx > b[1] && lx < b[2] && lz > b[3] && lz < b[4]){
      if (b.length===7) { // 观光长凳按自身的方向留出起身位置。
        const u=lx-(b[1]+b[2])*.5,v=lz-(b[3]+b[4])*.5;
        if(Math.abs(u*b[5]+v*b[6])>.29||Math.abs(u*b[6]-v*b[5])>1.25)continue;
      }
      return true;
    }
    return false;});

  for(const f of [F('obs'),F('sky')]){
    await yieldT();upperStudio(ctx,f,L2W,TH);
    if(f.k==='sky'){
      for(const side of [-1,1]){
        const x=f.c[0]+side*4.938,z=f.c[1]-6.95;
        blk(f,x-1.24,x+1.24,z-.288,z+.288);
      }
      for(const side of [-1,1])for(let j=0;j<2;j++){
        const x=f.c[0]+side*(7.5+j*4.11),z=f.c[1]+8-j*.82;
        blk(f,x-1.36,x+1.36,z-.5,z+.54);
        blk(f,x+side*1.521-.344,x+side*1.521+.344,z-.35,z+.35);
        IA.push({f,x,z:z+1.266,r:1.38,label:()=>['坐下看海','58F · 休息区'],act:()=>seat(f,x,z+.056,-.48,[0,1],[x,z+1.233])});
      }
    }
  }
  // =================== 合并 ===================
  let mi_ = 0; for (const [m, arr] of acc) {if (++mi_ % 6 === 0) await yieldT(); const me = new THREE.Mesh(mergeGeometries(arr), m); me.castShadow = !!m.userData.cast; me.receiveShadow = true; if (m.transparent) me.renderOrder = 2; scene.add(me);suiteMeshes.push(me);}

  // 康莱德精修：夜里室内暖光 —— 不加真灯（性能预算：室内不用实时光），把地面、墙、天花、木饰面、布艺的自发光换成暖色、调亮一档；灯具材质再亮三成
  {const warm = new THREE.Color('#ffdcb8'), list = []; for (const m of acc.keys()) {if (m === blobM || m.transparent || !m.emissive) continue; list.push([m, m.emissive.clone(), m.emissiveIntensity, !!(m.userData.lit || m.emissiveIntensity >= 1), !!m.vertexColors]);}
    const tmp = new THREE.Color(), apply = n => {for (const [m, e, i, lit, vc] of list) {if (lit) {m.emissiveIntensity = i * (1 + .3 * n); continue;}
      if (vc) {m.emissive.set('#ffd2a8'); m.emissiveIntensity = .34 * n; continue;}   // 小人（顶点色）：只给一点暖光，别黑成剪影
      m.emissive.copy(e).lerp(tmp.copy(m.color).multiply(warm), n * .7); m.emissiveIntensity = i + (Math.max(i, .2) - i + .08) * n;}};
    ctx.onTod.push(t => apply(Math.min(1, t.night || 0))); apply(ctx.getTod && ctx.getTod() === 'night' ? 1 : 0);}

  // =================== 商场里的电梯厅：核心筒朝中庭那面 ===================
  // 电梯厅：商场店面那圈在西核心筒朝中庭那面留了一格口子（MALL.LIFT），电梯门摆在口子里面、朝走廊
  const LF = MALL.LIFT || {x: -18.9, z: 6, nx: 1, nz: 0}, MLX = LF.x - LF.nx * 1.3, MLZ = LF.z - LF.nz * 1.3, LFA = Math.atan2(LF.nx, LF.nz), mY = Y0 + MALL.LV[0];
  {const g = [], put = (geo, m) => {const [x, z] = L2W(MLX, MLZ); g.push([geo.rotateY(TH + LFA).translate(x, 0, z), m]);};
    put(new THREE.BoxGeometry(6, 3.4, .2).translate(0, mY + 1.7, 0), brassM); put(new THREE.BoxGeometry(2.3, 2.9, .06).translate(-1.4, mY + 1.45, .12), steelM); put(new THREE.BoxGeometry(2.3, 2.9, .06).translate(1.4, mY + 1.45, .12), steelM);
    put(new THREE.PlaneGeometry(5.6, .9).translate(0, mY + 3.9, .11), signM('A 塔电梯', '康莱德酒店 37F · 云上厦门 55F · 空中步道 58F', '#1c1d20', '#e3c27a', 512, 96));
    for (const [geo, m] of g) {const me = new THREE.Mesh(geo, m); me.castShadow = true; scene.add(me);}}
  IA.push({walkLift:true,f: FL[0], x: LF.x + LF.nx * .9, z: LF.z + LF.nz * .9, r: 2.4, label: () => ['坐 A 塔电梯', '康莱德酒店 · 云上厦门观光厅 · 空中步道'], act: () => openMenu(FL[0])});
  const vestibule=landing(0,3.25);
  IA.push({walkLift:true,f:FL[0],x:vestibule[0],z:vestibule[1],r:2.26,label:()=>['坐海景观光梯','云上厦门 · 海天漫步'],act:()=>openMenu(FL[0])});
  for (const f of FL) if (f.k !== 'mall') IA.push({f, x: f.lift[0], z: f.lift[1], r: 2.4, label: () => ['坐电梯', '选楼层'], act: () => openMenu(f)});

  // =================== 交互：提示、选楼层、过场、坐下、速降 ===================
  const say = (a, b = '') => ctx.toast && ctx.toast(a, b);
  // 吃喝 / 付钱 / 回体力统一走 ctx.game.consume；失败（钱不够、今天用完、冷却中）就把提示弹出来，返回 {ok:false}
  const use = o => {const g = ctx.game; if (!g || !g.consume) return {ok: false}; const r = g.consume(Object.assign({where: '康莱德'}, o)); if (!r.ok) say(o.n, r.msg); return r;};
  const pick = a => a[Math.floor(rn() * a.length)];
  let AC = null; const blip = (f0 = 880) => {try {AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const o = AC.createOscillator(), gn = AC.createGain(); o.frequency.value = f0; o.connect(gn); gn.connect(audioOut(AC,'ui')); gn.gain.setValueAtTime(.06, AC.currentTime); gn.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .3); o.start(); o.stop(AC.currentTime + .35);} catch (e) {}};
  const yawL = (dx, dz) => TH + Math.atan2(dx, dz);
  function seat(f, lx, lz, dy, face, out, kind = 'sit') {const P = P_(), [x, z] = L2W(lx, lz); hold = {x, z, y: f.y + dy}; sitK = {f, out, kind}; P.x = x; P.z = z; P.y = f.y + dy; P.yaw = yawL(...face); P.pitch = kind === 'scope' ? .02 : 0; if (kind !== 'scope') say('坐下了', 'F 起身');}
  function getUp() {if (!sitK) return; const P = P_(), [x, z] = L2W(...sitK.out); P.x = x; P.z = z; P.y = sitK.f.y; if (sitK.kind === 'scope') {ctx.camera.fov = 70; ctx.camera.updateProjectionMatrix(); scope = false;} hold = null; sitK = null;}
  const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;flex-direction:column;color:#f3e6c8;font:600 22px "Microsoft YaHei",sans-serif;pointer-events:none;opacity:0;background:repeating-linear-gradient(90deg,#3a3c40 0 3px,#44474c 3px 7px)';
  document.body.appendChild(ov);
  function cutMid(html, dur, mid, end, bg) {fx = {t: 0, dur, mid, end, done: false}; ov.innerHTML = html; ov.style.background = bg || 'radial-gradient(#1a2233,#05070c)'; ov.style.display = 'flex';}
  const lift = skyLifts(ctx);
  let returnToGlass=false,returnToSea=false;
  function ride(from,to) {
    if(from.k==='mall'){
      const [px,pz]=W2L(P_().x,P_().z);
      returnToSea=Math.hypot(P_().x+692,P_().z-534)<3;
      returnToGlass=Math.hypot(px-vestibule[0],pz-vestibule[1])<3;
    }
    const stop = f => ({y:f.y, n:f.n, f:f.k==='mall'?1:parseInt(f.n)});
    lift.ride({name:'世茂 A 塔观光梯',at:L2W(well.x,well.z),theta:TH+well.angle,door:MALL.wellDoor,from:stop(from),to:stop(to),done:() => {
      const [x,z] = to.k==='mall' ? (returnToSea?[-693.15,535.15]:returnToGlass?L2W(...vestibule):L2W(LF.x+LF.nx*1.4,LF.z+LF.nz*1.4)) : L2W(to.lift[0],to.lift[1]+.6);
      Object.assign(P_(),{x,z,y:to.y,yaw:to.k==='mall'?(returnToSea?-.7854:returnToGlass?TH+well.angle:yawL(LF.nx,LF.nz)):TH,pitch:0,air:false,vy:0,jT:0});
      // 升降最后一帧就切回目标层，避免撤掉轿厢后还有一帧悬在井内。
      const p=P_(),cam=ctx.camera;
      cam.position.set(x,p.y+1.62,z);cam.rotation.set(0,p.yaw+PI,0,'YXZ');
      say(to.n,to.sub);
    }});
  }
  const mEl = document.createElement('div'); mEl.className = 'panel xmenu';                      // 样式在 ui.css
  mEl.addEventListener('click', e => {const r = e.target.closest('[data-i]'); if (r && menu) choose(+r.dataset.i);});
  document.body.appendChild(mEl);
  function openMenu(f) {menu = f; mEl.innerHTML = '<div class="mhd">观光电梯 · 选楼层</div>' + FL.map((q, i) => `<div class="mi ${q === f ? 'cur' : ''} ${q.k === 'room' && !key ? 'lock' : ''}" data-i="${i}"><b>${i + 1}</b><span>${q.n}<small>${q === f ? '你在这一层' : q.sub}</small></span><i>›</i></div>`).join('') + `<div class="mi" data-i="${FL.length}"><b>${FL.length+1}</b><span>41F 行政层 · 康莱德<small>饮品工坊、城市礼物、海景套房</small></span><i>›</i></div><div class="mi" data-i="${FL.length+1}"><b>${FL.length+2}</b><span>38F 38 号码头<small>海鲜、汤面与烘焙甜品</small></span><i>›</i></div><div class="mi" data-i="${FL.length+2}"><b>${FL.length+3}</b><span>高空海景泳池<small>池畔休息与训练</small></span><i>›</i></div><div class="mft">${FL.map((_, i) => `<kbd>${i + 1}</kbd>`).join('')}<kbd>${FL.length+1}</kbd><kbd>${FL.length+2}</kbd><kbd>${FL.length+3}</kbd> 按数字键或点击选择 · <kbd>Esc</kbd> 取消</div>`; mEl.style.display = 'block';}
  function choose(i) {const to = FL[i], from = menu; menu = null; mEl.style.display = 'none'; if(i===FL.length+1||i===FL.length+2)return ctx.hotelVenues.visit('conrad',i===FL.length+1?'buffet':'pool'); if(i===FL.length)return ctx.hotelFloors.visit('conrad'); if (!to || to === from) return; if (to.k === 'room' && !key) {say('需要房卡', '先到 37F 康莱德前台办入住'); return;} ride(from, to);}
  const pr = document.createElement('div'); pr.className = 'panel xprompt';                    // 样式在 ui.css
  pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>';
  document.body.appendChild(pr); let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  let cur = null, liftLatched = null;
  pr.style.cssText='pointer-events:auto;cursor:pointer;max-width:92vw';
  pr.addEventListener('pointerdown',e=>e.stopPropagation());
  pr.addEventListener('click',e=>{
    e.stopPropagation();
    if(menu||ctx.cutscene||jump.busy||fx||ctx.getMode()!=='walk')return;
    if(sitK)getUp();else cur?.act();
  });
  addEventListener('keydown', e => {if (!(ctx.getMode && ctx.getMode() === 'walk') || lift.busy || fx || jump.busy) return;
    if (menu) {const m = /^Digit([1-9])$/.exec(e.code); if (m) {choose(+m[1] - 1); e.stopImmediatePropagation(); e.preventDefault(); return;} if (e.code === 'KeyF' || e.code === 'Escape') {menu = null; mEl.style.display = 'none'; e.stopImmediatePropagation(); return;} return;}
    if (e.code !== 'KeyF' || e.repeat) return; if (sitK) {getUp(); e.stopImmediatePropagation(); return;} if (cur) {cur.act(); e.stopImmediatePropagation();}}, true);
  (ctx.onWalk = ctx.onWalk || []).push(P => {if (hold) {P.x = hold.x; P.y = hold.y; P.z = hold.z;} if (fx && fx.hold) {P.x = fx.hold.x; P.y = fx.hold.y; P.z = fx.hold.z;}
  });

  (ctx.onFrame = ctx.onFrame || []).push(dt => {const P = P_();
    if(jump.busy){cur=null;show();return;}
    if (fx) {fx.t += dt; if (!fx.hold && P) fx.hold = {x: P.x, y: P.y, z: P.z}; ov.style.opacity = fx.t < .45 ? fx.t / .45 : fx.t > fx.dur - .6 ? Math.max(0, (fx.dur - fx.t) / .6) : 1; if (fx.up) fx.up(fx.t, ov);
      if (!fx.done && fx.t > (fx.up ? 2.3 : fx.dur / 2)) {fx.done = true; fx.mid && fx.mid(); fx.hold = P ? {x: P.x, y: P.y, z: P.z} : null;}
      if (fx.t >= fx.dur) {const e = fx.end; fx = null; ov.style.display = 'none'; e && e();} show(); return;}
    cur = null;
    if (lift.busy) {show(); return;}
    if (!P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (sitK) getUp(); if (menu) {menu = null; mEl.style.display = 'none';} show(); return;}
    if (menu) {if(menu===FL[0]&&liftLatched){const [lx,lz]=L2W(liftLatched.x,liftLatched.z);if(Math.hypot(P.x-lx,P.z-lz)>3.2)choose(-1);}show(); return;}
    if (sitK) {show(sitK.kind === 'scope' ? '放下望远镜' : '起身', ''); return;}
    const fxv = Math.sin(P.yaw), fzv = Math.cos(P.yaw); let bd = 1e9;
    for (const o_ of IA) {if (Math.abs(P.y - o_.f.y) > 2.2) continue; const [x, z] = L2W(o_.x, o_.z), dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > o_.r) continue; const dot = (dx * fxv + dz * fzv) / (d || 1); if (d > 1 && dot < .25) continue; const sc = d - dot * .6; if (sc < bd) {bd = sc; cur = o_;}}
    // 只在跨入电梯候梯区时弹一次。离开候梯区后才允许再次触发。
    if(liftLatched){
      const [lx,lz]=L2W(liftLatched.x,liftLatched.z);
      if(Math.hypot(lx-P.x,lz-P.z)>2.65)liftLatched=null;
    }
    if(cur?.walkLift&&!ctx.cutscene&&!ctx.garage?.open){
      const [lx,lz]=L2W(cur.x,cur.z);
      if(liftLatched!==cur&&Math.hypot(lx-P.x,lz-P.z)<(cur.seaDoor?1.74:1.48)){
        liftLatched=cur;show();cur.act();return;
      }
      if(!liftLatched){show();return;}
    }
    if (cur) {const [a, b] = cur.label(); show(a, b);} else show();});
  // 夜里塔顶航空障碍灯一闪一闪
  {const top = LY[LY.length - 1], m = M({color: '#ff2a1a', emissive: '#ff2a1a', emissiveIntensity: 2}, false), lamps = []; for (const p of hull(levels.get(top)).filter((_, i, a) => i % Math.max(1, Math.floor(a.length / 4)) === 0)) {const [x, z] = L2W(...p), me = new THREE.Mesh(new THREE.IcosahedronGeometry(.45, 1), m); me.position.set(x, top + .6, z); scene.add(me); lamps.push(me);}
    let T = 0; ctx.onFrame.push(dt => {T += dt; m.emissiveIntensity = (T % 1.6) < .5 ? 2.4 : .15;});}
  return {FL, IA, L2W, W2L, landmark:mesh, state: () => ({key, harness, sit: !!sitK, menu: !!menu, fx: !!fx || lift.name==='世茂 A 塔观光梯', drop: jump.running, jumpMenu: jump.busy&&!jump.running}), openMenu, choose, SKY};
}
