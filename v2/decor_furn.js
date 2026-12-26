import {carve,crafted as fine1010} from './finish_carve.js?v=1012';
import {settingMeal} from './finish_home.js?v=1012';
import {createCollections, trim} from './decor_collections.js?v=1012';
import {fitted} from './interior_fit.js?v=1012';
import {renewed,bedroom} from './room_studio.js?v=1012';
import {crafted,finish} from './home_craft.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {refinedHome, stone, oak, coast, linen} from './residence_finish.js?v=1012';
// ---------- 装修家具造型（生图建模 · 装修玩法第二批，2026-12-11）----------
// 四种风格不是换颜色，是四套造型：
//   现代：白灰黑、直线、细黑金属腿、悬空柜、平板吸顶灯
//   原木：浅橡木（带木纹）、圆腿圆角、棉麻、竖木条墙、藤编吊灯
//   中式：深胡桃木、方腿带横枨、回纹格栅、圈椅、铜件、红色点缀、宫灯
//   轻奢：大理石、金边金腿、丝绒、曲线（圆靠背、圆桌）、水晶吊灯
// 用法：const kit = makeDecorKit(ctx, {lampM}); const K = kit.begin(); K.at(u, v, 朝向); FURN[type](K, style, w, d); … K.flush(group)
// 坐标：家具自己的 x 往旁边、z 从靠墙那面往外（0 = 墙）、y 往上；at(u, v, [fu, fv]) 把家具背面中点放在户型坐标 (u, v)，正面朝 (fu, fv)
// 同一户的家具合成几张网格（按材质分：哑光、布、木纹、亮面、金属、大理石、丝绒、发光、玻璃），颜色放在顶点色里
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {STYLES} from './decor_data.js?v=1012';

export function makeDecorKit(ctx, {lampM}) {
  const T = ctx.THREE;
  const tex = (w, h, draw) => {const [c, q] = ctx.cv(w, h); draw(q, w, h); const t = ctx.ctex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;};
  const rnd = (() => {let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647;})();
  const grainT = tex(256, 256, (q, w, h) => {q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); for (let i = 0; i < 80; i++) {q.strokeStyle = `rgba(95,62,30,${.05 + rnd() * .13})`; q.lineWidth = 1 + rnd() * 2.2; q.beginPath(); let y = rnd() * h; q.moveTo(0, y); for (let x = 0; x <= w; x += 16) {y += (rnd() - .5) * 3; q.lineTo(x, y);} q.stroke();}});
  const marbleT = tex(256, 256, (q, w, h) => {q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) {q.strokeStyle = `rgba(118,120,130,${.12 + rnd() * .28})`; q.lineWidth = .6 + rnd() * 2; q.beginPath(); let x = rnd() * w, y = rnd() * h; q.moveTo(x, y); for (let k = 0; k < 9; k++) {x += (rnd() - .3) * 50; y += (rnd() - .5) * 40; q.lineTo(x, y);} q.stroke();}});
  const mk = o => {const m = new T.MeshStandardMaterial(Object.assign({vertexColors: true, roughness: .8}, o)); m.userData.toy = true; return m;};
  const glassM = new T.MeshStandardMaterial({color: '#d8eaf0', roughness: .05, metalness: .1, transparent: true, opacity: .32, depthWrite: false}); glassM.userData.toy = true; glassM.userData.homeLit = true;
  // 中式卧室墙上的字画：程序画一张水墨山水（远山淡、近山浓、留白是雾、一叶小舟、松树、题字和红印）
  const paintT = tex(256, 220, (q, w, h) => {q.fillStyle = '#efe6d0'; q.fillRect(0, 0, w, h); let sd = 7; const R = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
    const mtn = (base, amp, fr, ph, col) => {q.fillStyle = col; q.beginPath(); q.moveTo(0, h); for (let x = 0; x <= w; x += 3) {const y = base - amp * Math.pow(Math.abs(Math.sin(x * fr + ph)), 1.6) * (.55 + .45 * Math.sin(x * fr * .37 + ph * 3)) - R() * 2; q.lineTo(x, y);} q.lineTo(w, h); q.fill();};
    const mist = y => {const g = q.createLinearGradient(0, y - 18, 0, y + 18); g.addColorStop(0, 'rgba(239,230,208,0)'); g.addColorStop(.5, 'rgba(239,230,208,.95)'); g.addColorStop(1, 'rgba(239,230,208,0)'); q.fillStyle = g; q.fillRect(0, y - 18, w, 36);};
    mtn(118, 78, .021, .4, 'rgba(70,74,78,.28)'); mist(112); mtn(150, 62, .032, 1.7, 'rgba(45,48,50,.5)'); mist(146); mtn(186, 46, .045, 2.6, 'rgba(22,24,24,.82)');
    q.fillStyle = 'rgba(239,230,208,.9)'; q.fillRect(0, 192, w, h - 192); q.strokeStyle = 'rgba(40,40,40,.35)'; q.lineWidth = 1; for (let i = 0; i < 6; i++) {const y = 198 + i * 4, x = 20 + R() * 120; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 30 + R() * 50, y); q.stroke();}
    q.fillStyle = '#2a2a2a'; q.beginPath(); q.moveTo(70, 204); q.lineTo(96, 204); q.lineTo(90, 209); q.lineTo(76, 209); q.fill(); q.fillRect(82, 196, 1.5, 8);   // 小舟
    for (const [x, y, s] of [[34, 176, 1], [48, 172, .8]]) {q.fillStyle = '#1e1e1e'; q.fillRect(x - .8, y - 22 * s, 1.6, 22 * s); for (let i = 0; i < 4; i++) {q.beginPath(); q.ellipse(x + (i % 2 ? 5 : -5) * s, y - (8 + i * 4.5) * s, 7 * s, 2.2 * s, 0, 0, 7); q.fill();}}   // 松
    q.strokeStyle = '#1c1c1c'; q.lineCap = 'round'; for (let c = 0; c < 2; c++) for (let i = 0; i < 6; i++) {const x = 232 - c * 14, y = 20 + i * 13, n = 3 + Math.floor(R() * 3);   // 题字：每个字几笔横、竖、撇、捺、点
      for (let j = 0; j < n; j++) {const k = Math.floor(R() * 5), a = x - 5 + R() * 4, b = y - 5 + R() * 8; q.lineWidth = .9 + R() * .9; q.beginPath(); if (k === 0) {q.moveTo(a, b); q.lineTo(a + 5 + R() * 4, b - .5);} else if (k === 1) {q.moveTo(x - 1 + R() * 2, y - 6); q.lineTo(x - 1 + R() * 2, y + 4 + R() * 3);} else if (k === 2) {q.moveTo(a + 5, b); q.quadraticCurveTo(a + 3, b + 4, a - 1, b + 6);} else if (k === 3) {q.moveTo(a, b); q.quadraticCurveTo(a + 3, b + 4, a + 7, b + 6);} else {q.moveTo(a + 2, b); q.lineTo(a + 3, b + 1.5);} q.stroke();}}
    q.fillStyle = '#b8322a'; q.fillRect(214, 100, 10, 10); q.fillStyle = '#efe6d0'; q.fillRect(216.5, 102.5, 2, 5); q.fillRect(220, 103, 2, 4);});
  paintT.wrapS = paintT.wrapT = T.ClampToEdgeWrapping;
  const MATS = {pt: mk({roughness: .9, map: paintT}), m: mk({roughness: .75}), f: mk({roughness: .95}), w: mk({roughness: .55, map: grainT}), g: mk({roughness: .22}), k: mk({roughness: .3, metalness: .85}), mb: mk({roughness: .16, map: marbleT}), v: (() => {const m = mk({roughness: .95}); m.onBeforeCompile = sh => {sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * .22;');}; m.customProgramCacheKey = () => 'velvet'; return m;})(), e: lampM, gl: glassM};   // 丝绒 v：逆光也别发黑（顶点色带一点自发光）

  // 地面贴图：每种风格「房间」「厨卫」各一张，一张贴图 = size 米见方
  const tile = (base, line, n, vein) => tex(256, 256, (q, w, h) => {q.fillStyle = base; q.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) {q.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},${rnd() * .035})`; q.fillRect(rnd() * w, rnd() * h, 10, 10);}
    if (vein) for (let i = 0; i < 10; i++) {q.strokeStyle = `rgba(120,122,132,${.12 + rnd() * .25})`; q.lineWidth = .6 + rnd() * 1.6; q.beginPath(); let x = rnd() * w, y = rnd() * h; q.moveTo(x, y); for (let k = 0; k < 8; k++) {x += (rnd() - .3) * 45; y += (rnd() - .5) * 35; q.lineTo(x, y);} q.stroke();}
    q.strokeStyle = line; q.lineWidth = 3; for (let i = 0; i <= n; i++) {const p = i * w / n; q.beginPath(); q.moveTo(p, 0); q.lineTo(p, h); q.stroke(); q.beginPath(); q.moveTo(0, p); q.lineTo(w, p); q.stroke();}});
  const plank = (c1, c2, n) => tex(256, 256, (q, w, h) => {const pw = h / n; for (let i = 0; i < n; i++) {q.fillStyle = i % 2 ? c1 : c2; q.fillRect(0, i * pw, w, pw); for (let k = 0; k < 7; k++) {q.strokeStyle = `rgba(70,40,15,${.06 + rnd() * .1})`; q.lineWidth = 1; q.beginPath(); const y = i * pw + rnd() * pw; q.moveTo(0, y); q.bezierCurveTo(w * .3, y + 3, w * .6, y - 3, w, y + 1); q.stroke();}
    const cut = ((i * 97) % 5) / 5 * w; q.fillStyle = 'rgba(40,25,10,.45)'; q.fillRect(cut, i * pw, 2, pw); q.fillStyle = 'rgba(40,25,10,.35)'; q.fillRect(0, i * pw, w, 1.5);}});
  const FLOORS = {
    modern: {room: [tile('#d9d9d6', '#b8b8b5', 1), .8], wet: [tile('#a7abae', '#8d9194', 2), .6]},
    wood: {room: [plank('#d2b48a', '#c8a87c', 6), 1.2], wet: [tile('#dccbaa', '#c2ae8a', 2), .6]},
    chinese: {room: [plank('#6e4a32', '#644229', 4), 1.4], wet: [tile('#5f605c', '#4a4b48', 1), .6]},
    luxe: {room: [tile('#f1efea', '#d8d4cc', 1, true), .8], wet: [tile('#ece9e3', '#cfcac0', 1, true), .6]},
  };
  if(refinedHome){
    MATS.f.map=tex(128,128,linen);
    finish(T,'fabric',MATS.f,MATS.v);
    finish(T,'wood',MATS.w);finish(T,'metal',MATS.k);finish(T,'lacquer',MATS.m,MATS.g);
    finish(T,'stone',MATS.mb);
    stone(marbleT.image.getContext('2d'),256,256);
    coast(paintT.image.getContext('2d'),256,220,2);
    oak(grainT.image.getContext('2d'),256,256,'#fff8ef',3);
    for(const [sty,base] of [['wood','#cfab82'],['chinese','#75513c']]){
      const canvas=FLOORS[sty].room[0].image,q=canvas.getContext('2d');
      q.save();q.translate(0,256);q.rotate(-Math.PI/2);oak(q,256,256,base,sty==='wood'?7:5);q.restore();
    }
    for(const sty of ['luxe','modern']){
      const floor=FLOORS[sty].room;
      stone(floor[0].image.getContext('2d'),256,256,sty==='luxe');floor[1]=sty==='luxe'?1.25:.9;
    }
  }
  const floorM = {}; const floorMat = (st, wet) => {const k = st + wet; if (!floorM[k]) {const m = new T.MeshStandardMaterial({map: FLOORS[st][wet ? 'wet' : 'room'][0], roughness: st === 'luxe' ? .2 : st === 'modern' ? .35 : .55}); m.userData.toy = true; floorM[k] = m;} return floorM[k];};

  function begin() {
    const BK = {}, F = new T.Matrix4(), L = new T.Matrix4(), C = new T.Color(), q = new T.Quaternion(), e = new T.Euler(), sv = new T.Vector3(), pv = new T.Vector3(), extra = [];
    const put = (geo, c, m) => {geo.applyMatrix4(L); geo.applyMatrix4(F); if (geo.index) geo = geo.toNonIndexed(); const n = geo.attributes.position.count, a = new Float32Array(n * 3); C.set(c); for (let i = 0; i < n; i++) {a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b;} geo.setAttribute('color', new T.BufferAttribute(a, 3)); (BK[m] = BK[m] || []).push(geo);};
    const loc = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => L.compose(pv.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), sv.set(sx, sy, sz));
    const K = {
      form(geo,x,y,z,c,m='m',rx=0,ry=0,rz=0){loc(x,y,z,rx,ry,rz);put(geo,c,m);},
      // 预览和摆放复用同一个变换，返回可直接释放几何体的平坦网格列表。
      appendObject(o){
        o.updateMatrixWorld(true);
        const items=[];
        o.traverse(m=>{if(m.isMesh)items.push([m,m.matrixWorld.clone().premultiply(F)])});
        for(const [m,matrix]of items){
          m.removeFromParent();matrix.decompose(m.position,m.quaternion,m.scale);extra.push(m);
        }
      },
      bedding(options){K.appendObject(bedroom(new T.Group(),0,0,0,0,options))},
      fine(paint){if(fine1010){const root=new T.Group();carve(root,'装配家具 · 生活细节',paint);K.appendObject(root)}},
      at(u, v, [fu, fv], y = 0) {F.makeBasis(sv.set(-fv, 0, -fu), new T.Vector3(0, 1, 0), new T.Vector3(fu, 0, -fv)); F.setPosition(u, y, -v); return K;},
      box(x0, x1, y0, y1, z0, z1, c, m = 'm') {loc((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); const w=Math.abs(x1-x0),h=Math.abs(y1-y0),d=Math.abs(z1-z0),r=Math.min(w,h,d);
        const soft=refinedHome && (m==='v'||m==='f') && r>.055 && h<1.1;
        put(soft ? new RoundedBoxGeometry(w,h,d,1,Math.min(.064,.32*r)) : new T.BoxGeometry(w,h,d),c,m);},
      cyl(x, z, r, y0, y1, c, m = 'm', n = 14, rt = r) {loc(x, (y0 + y1) / 2, z); put(new T.CylinderGeometry(rt, r, y1 - y0, n), c, m);},
      rodX(x0, x1, y, z, r, c, m = 'm', n = 10) {loc((x0 + x1) / 2, y, z, 0, 0, Math.PI / 2); put(new T.CylinderGeometry(r, r, Math.abs(x1 - x0), n), c, m);},
      rodZ(x, y, z0, z1, r, c, m = 'm', n = 10) {loc(x, y, (z0 + z1) / 2, Math.PI / 2); put(new T.CylinderGeometry(r, r, Math.abs(z1 - z0), n), c, m);},
      ell(x, y, z, rx, ry, rz, c, m = 'm') {loc(x, y, z, 0, 0, 0, rx, ry, rz); put(new T.SphereGeometry(1, 14, 10), c, m);},
      // 水平的圆弧（圈椅扶手、轻奢圆背）：圆心 (x, y, z)、半径 R、粗 r、从 a0 转到 a1（0 = 往 +x，π/2 = 往 −z 也就是靠墙那边）
      arc(x, y, z, R, r, a0, a1, c, m = 'm') {loc(x, y, z, -Math.PI / 2, 0, 0); const g = new T.TorusGeometry(R, r, 8, 24, a1 - a0); g.rotateZ(a0); put(g, c, m);},
      // 竖着的圆盘（圆镜子）：贴墙
      disc(x, y, z, r, t, c, m = 'm') {loc(x, y, z, Math.PI / 2); put(new T.CylinderGeometry(r, r, t, 28), c, m);},
      // 地面：整块平面（用风格地面材质，不进顶点色合批）
      floor(u0, v0, u1, v1, st, wet, y = .006) {const g = new T.PlaneGeometry(u1 - u0, v1 - v0), s = FLOORS[st][wet ? 'wet' : 'room'][1], uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (u1 - u0) / s, uv.getY(i) * (v1 - v0) / s);
        const o = new T.Mesh(g, floorMat(st, wet)); o.rotation.x = -Math.PI / 2; o.position.set((u0 + u1) / 2, y, -(v0 + v1) / 2); o.receiveShadow = true; extra.push(o);},
      flush(parent) {const out = [...extra]; for (const k in BK) {const g = mergeGeometries(BK[k]); for (const x of BK[k]) x.dispose(); const o = new T.Mesh(g, MATS[k]); o.castShadow = k !== 'gl' && k !== 'e'; o.receiveShadow = true; out.push(o);} for (const o of out) parent.add(o); return out;},
    };
    return K;
  }
  return {begin, MATS, floorMats: () => Object.values(floorM)};
}

// ---------- 各风格的零件 ----------
const P = st => STYLES[st].c;
function legs(K, st, pts, h) {const p = P(st);
  for (const [x, z] of pts) {
    if (st === 'modern') K.cyl(x, z, .012, 0, h, p.metal, 'k', 8);
    else if (st === 'wood') K.cyl(x, z, .02, 0, h, p.wood, 'w', 10, .03);
    else if (st === 'chinese') K.box(x - .025, x + .025, 0, h, z - .025, z + .025, p.wood, 'w');
    else {K.cyl(x, z, .012, .03, h, p.metal, 'k', 8); K.ell(x, .02, z, .022, .02, .022, p.metal, 'k');}}
  if (st === 'chinese' && pts.length === 4) {const [a, b, c, d] = pts; for (const [p1, p2] of [[a, b], [c, d]]) {const y = .1; if (p1[1] === p2[1]) K.box(Math.min(p1[0], p2[0]), Math.max(p1[0], p2[0]), y, y + .03, p1[1] - .012, p1[1] + .012, P(st).wood, 'w'); else K.box(p1[0] - .012, p1[0] + .012, y, y + .03, Math.min(p1[1], p2[1]), Math.max(p1[1], p2[1]), P(st).wood, 'w');}}}
const corners = (x0, x1, z0, z1, i = .04) => [[x0 + i, z0 + i], [x1 - i, z0 + i], [x0 + i, z1 - i], [x1 - i, z1 - i]];
// 回纹格栅：在 x0..x1、y0..y1 的面上（z 处）画方格
function lattice(K, x0, x1, y0, y1, z, c, step = .12, t = .018) {for (let x = x0; x <= x1 + 1e-6; x += step) K.box(x - t / 2, x + t / 2, y0, y1, z - t / 2, z + t / 2, c, 'w'); for (let y = y0; y <= y1 + 1e-6; y += step * 1.1) K.box(x0, x1, y - t / 2, y + t / 2, z - t / 2, z + t / 2, c, 'w');}
function lampShade(K, st, x, y, z) {const p = P(st);   // 台灯（灯罩发光）
  if (st === 'modern') {K.cyl(x, z, .05, y, y + .02, p.metal, 'k'); K.cyl(x, z, .01, y + .02, y + .3, p.metal, 'k', 6); K.cyl(x, z, .1, y + .26, y + .36, '#fff', 'e', 16, .05);}
  else if (st === 'wood') {K.ell(x, y + .09, z, .07, .09, .07, '#e8e2d4', 'g'); K.cyl(x, z, .12, y + .2, y + .34, '#fff', 'e', 16, .08);}
  else if (st === 'chinese') {K.box(x - .08, x + .08, y, y + .02, z - .08, z + .08, p.wood, 'w'); K.box(x - .07, x + .07, y + .04, y + .3, z - .07, z + .07, '#fff', 'e'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(x + a * .075 - .008, x + a * .075 + .008, y, y + .34, z + b * .075 - .008, z + b * .075 + .008, p.dark, 'w'); K.box(x - .09, x + .09, y + .3, y + .34, z - .09, z + .09, p.dark, 'w');}
  else {K.cyl(x, z, .06, y, y + .015, p.metal, 'k'); K.cyl(x, z, .008, y, y + .32, p.metal, 'k', 6); K.cyl(x, z, .12, y + .28, y + .42, '#fff', 'e', 20); K.cyl(x, z, .121, y + .28, y + .29, p.metal, 'k', 20);}}
function book(K, x0, x1, y, z0, z1, seed) {const C = ['#8a3a2a', '#2e4a6a', '#d8b04a', '#4a6a4a', '#e8e2d4', '#5a3a5a', '#c86a3a']; let x = x0, i = seed; while (x < x1 - .03) {const t = .025 + ((i * 37) % 5) * .008, h = .18 + ((i * 53) % 4) * .03; K.box(x, x + t, y, y + h, z0, z1, C[i % C.length], 'm'); x += t + .004; i++;}}
function chair(K, st, x, z, s) {const p = P(st), bz = z + s * .21;   // s：靠背在 +z（1）还是 −z（−1）
  if (st === 'modern') {legs(K, st, corners(x - .2, x + .2, z - .2, z + .2, .02), .44); K.box(x - .21, x + .21, .44, .48, z - .21, z + .21, p.dark, 'g'); K.box(x - .2, x + .2, .48, .86, bz - .015, bz + .015, p.dark, 'g');}
  else if (st === 'wood') {legs(K, st, corners(x - .2, x + .2, z - .2, z + .2, .03), .44); K.box(x - .21, x + .21, .44, .48, z - .21, z + .21, p.wood, 'w'); K.rodX(x - .2, x + .2, .82, bz, .025, p.wood, 'w'); for (const dx of [-.12, 0, .12]) K.cyl(x + dx, bz, .01, .48, .82, p.wood, 'w', 6); K.box(x - .17, x + .17, .48, .52, z - .17, z + .17, p.soft, 'f');}
  else if (st === 'chinese') {legs(K, st, corners(x - .22, x + .22, z - .22, z + .22, .03), .46); K.box(x - .23, x + .23, .46, .5, z - .23, z + .23, p.wood, 'w'); K.arc(x, .72, z, .22, .018, s > 0 ? Math.PI * 1.0 : 0, s > 0 ? Math.PI * 2 : Math.PI, p.wood, 'w'); K.box(x - .06, x + .06, .5, .72, bz - .012, bz + .012, p.wood, 'w'); for (const dx of [-.2, .2]) K.cyl(x + dx, z, .014, .5, .72, p.wood, 'w', 6); K.box(x - .18, x + .18, .5, .52, z - .18, z + .18, p.accent, 'f');}
  else {legs(K, st, corners(x - .2, x + .2, z - .2, z + .2, .03), .42); K.box(x - .22, x + .22, .42, .5, z - .22, z + .22, p.soft, 'v'); K.box(x - .22, x + .22, .5, .86, bz - .04, bz + .04, p.soft, 'v'); K.rodX(x - .22, x + .22, .86, bz, .04, p.soft, 'v'); K.box(x - .22, x + .22, .41, .42, z - .22, z + .22, p.metal, 'k');}}

// ---------- 家具：FURN[类型](K, 风格, 宽, 深) ----------
export const FURN = {
  bed2: (K, st, w, d) => bed(K, st, w, d), bed1: (K, st, w, d) => bed(K, st, w, d),
  nightstand(K, st, w, d) {const p = P(st), hw = w / 2;
    if (st === 'modern') {legs(K, st, corners(-hw, hw, 0, d), .18); K.box(-hw, hw, .18, .48, 0, d, p.main, 'g'); K.box(-hw + .02, hw - .02, .33, .335, d, d + .003, '#9a9a98'); lampShade(K, st, 0, .48, d / 2);}
    else if (st === 'wood') {legs(K, st, corners(-hw, hw, 0, d), .14); K.box(-hw, hw, .14, .52, 0, d, p.wood, 'w'); K.box(-hw + .03, hw - .03, .17, .33, .03, d + .002, p.dark, 'w'); lampShade(K, st, 0, .52, d / 2);}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .12); K.box(-hw, hw, .12, .55, 0, d, p.wood, 'w'); K.box(-hw + .02, hw - .02, .34, .345, d, d + .003, p.dark); K.disc(0, .44, d + .006, .03, .006, p.metal, 'k'); lampShade(K, st, 0, .55, d / 2);}
    else {legs(K, st, corners(-hw, hw, 0, d), .5); K.box(-hw, hw, .3, .48, 0, d, p.soft, 'v'); K.box(-hw - .01, hw + .01, .48, .52, -.01, d + .01, '#fff', 'mb'); K.box(-hw, hw, .12, .135, 0, d, p.metal, 'k'); K.box(-.06, .06, .385, .395, d, d + .012, p.metal, 'k'); lampShade(K, st, 0, .52, d / 2);}},
  wardrobe(K, st, w, d) {const p = P(st), hw = w / 2, H = 2.2, n = Math.max(2, Math.round(w / .55));
    if (st === 'modern') {K.box(-hw, hw, 0, .08, .03, d - .03, p.dark); K.box(-hw, hw, .08, H, 0, d, p.main, 'g'); for (let i = 1; i < n; i++) {const x = -hw + i * w / n; K.box(x - .004, x + .004, .1, H - .02, d, d + .004, '#8a8a88');} for (let i = 0; i < n; i++) {const x = -hw + (i + (i % 2 ? .1 : .9)) * w / n; K.box(x - .008, x + .008, .7, 1.5, d + .004, d + .02, p.metal, 'k');}}
    else if (st === 'wood') {legs(K, st, corners(-hw, hw, 0, d), .1); K.box(-hw, hw, .1, H - .05, 0, d, p.wood, 'w'); K.box(-hw - .02, hw + .02, H - .05, H, -.01, d + .02, p.wood, 'w'); for (let i = 0; i < n; i++) {const a = -hw + i * w / n + .05, b = -hw + (i + 1) * w / n - .05; K.box(a, b, .25, H - .2, d, d + .01, p.main, 'w'); K.box(a + .06, b - .06, 1.1, H - .35, d + .01, d + .014, '#dcc79e', 'f'); K.ell(i % 2 ? a + .05 : b - .05, 1.0, d + .025, .018, .018, .018, p.dark, 'w');}}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .1); K.box(-hw, hw, .1, 1.58, 0, d, p.wood, 'w'); K.box(-hw, hw, 1.6, H, 0, d, p.wood, 'w'); for (const [y0, y1] of [[.16, 1.52], [1.66, H - .06]]) {K.box(-.004, .004, y0, y1, d, d + .006, p.dark); for (const s of [-1, 1]) {const x = s * w / 4; K.box(x - w / 4 + .05, x + w / 4 - .05, y0 + .04, y1 - .04, d, d + .006, p.main, 'w');}
        const yc = (y0 + y1) / 2; K.box(-.09, .09, yc - .12, yc + .12, d + .006, d + .012, p.metal, 'k'); K.cyl(-.04, d + .03, .012, yc - .1, yc - .02, p.metal, 'k', 8); K.cyl(.04, d + .03, .012, yc - .1, yc - .02, p.metal, 'k', 8);}
      lattice(K, -hw + .08, hw - .08, 1.72, H - .12, d + .012, p.dark, .1, .012);}
    else {K.box(-hw, hw, 0, .06, .03, d - .03, p.metal, 'k'); K.box(-hw, hw, .06, H, 0, d, p.wood, 'g'); for (let i = 0; i < n; i++) {const a = -hw + i * w / n + .04, b = -hw + (i + 1) * w / n - .04; for (const [x0, x1, y0, y1] of [[a, b, .16, .175], [a, b, H - .12, H - .105], [a, a + .015, .16, H - .105], [b - .015, b, .16, H - .105]]) K.box(x0, x1, y0, y1, d, d + .006, p.metal, 'k');
        const x = i % 2 ? a + .06 : b - .06; K.box(x - .01, x + .01, .8, 1.6, d + .006, d + .03, p.metal, 'k');}}},
  sofa(K, st, w, d) {const p = P(st), hw = w / 2;
    if(fine1010 && st!=='chinese')K.fine?.(k=>{
      const y=st==='wood'?.46:st==='luxe'?.5:.51;
      k.drape(st==='luxe'?'#b56d48':st==='wood'?'#8a4835':'#407d80','#eddabd',w*.093,.381,
        [[y,d*.47],[y,d*.68],[y,d*.91],[y-.013,d+.018],[y-.13,d+.033],[y-.18,d+.034],[y-.205,d+.035],[y-.26,d+.036]],16);
      if(st==='luxe'&&refinedHome)for(let s of [-1,1])k.pillow(s<0?'#aa6248':'#ddc6aa',s*(hw-.43),.692,.378,.441,.46,.248,'#f3dda9',-.263,-s*.23);
    });
    if(refinedHome && st==='luxe'){
      K.box(-hw+.04,hw-.04,.025,.106,.034,d-.05,p.metal,'k');
      K.box(-hw,hw,.104,.34,0,d,'#285358','f');
      const bw=(w-.38)/3;
      for(let i=0;i<3;i++){
        const a=-hw+.19+i*bw;
        K.box(a+.005,a+bw-.005,.34,.5,.196,d,'#397175','f');
        K.box(a+.005,a+bw-.005,.48,.9,0,.26,'#306267','f');
        K.rodX(a+.017,a+bw-.017,.398,d-.002,.006,'#ccb98b','f',6);
      }
      for(const sign of [-1,1]){
        const x=sign*(hw-.09),u=sign*(hw-.41);
        K.box(x-.09,x+.09,.31,.665,0,d,'#285358','f');
        if(!fine1010)K.box(u-.19,u+.19,.505,.88,.255,.41,sign>0?'#d9c8b3':'#af744b','f');
        if(!fine1010)for(let i=0;i<3;i++)K.box(u-.15,u+.15,.57+i*.024,.578+i*.024,.407,.413,'#f3dfb7','f');
      }
      return;
    }
    if (st === 'modern') {legs(K, st, corners(-hw + .05, hw - .05, .05, d - .05), .12); K.box(-hw, hw, .12, .4, 0, d, p.soft, 'f'); K.box(-hw, hw, .4, .82, 0, .22, p.soft, 'f'); for (const s of [-1, 1]) K.box(s > 0 ? hw - .14 : -hw, s > 0 ? hw : -hw + .14, .4, .62, 0, d, p.soft, 'f');
      const n = 3, cw = (w - .3) / n; for (let i = 0; i < n; i++) {const a = -hw + .15 + i * cw; K.box(a + .01, a + cw - .01, .4, .5, .22, d - .02, '#a8aeb4', 'f');} K.box(-hw + .2, -hw + .62, .5, .9, .22, .34, p.accent, 'f'); K.box(hw - .55, hw - .18, .5, .86, .22, .32, '#e9e9e6', 'f');}
    else if (st === 'wood') {legs(K, st, corners(-hw + .04, hw - .04, .04, d - .04), .18); K.box(-hw + .05, hw - .05, .18, .26, .02, d - .02, p.wood, 'w'); for (const s of [-1, 1]) {const x = s * (hw - .03); K.box(x - .03, x + .03, .18, .62, 0, d, p.wood, 'w');}
      K.box(-hw + .06, hw - .06, .26, .46, .05, d - .03, p.soft, 'f'); K.box(-hw + .05, hw - .05, .26, .86, 0, .08, p.wood, 'w'); for (const x of [-w / 4, w / 4]) K.ell(x, .66, .2, w / 4 - .06, .2, .1, p.soft, 'f'); K.ell(-hw + .35, .6, .3, .18, .16, .06, p.accent, 'f');}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .3); K.box(-hw, hw, .3, .42, 0, d, p.wood, 'w'); K.box(-hw, hw, .42, 1.0, 0, .05, p.wood, 'w'); lattice(K, -hw + .12, hw - .12, .52, .9, .055, p.dark, .12, .016);
      for (const s of [-1, 1]) {const x = s * (hw - .03); K.box(x - .03, x + .03, .42, .74, 0, d, p.wood, 'w');} K.box(-hw + .06, hw - .06, .42, .5, .05, d - .02, p.accent, 'f'); for (const s of [-1, 1]) K.rodZ(s * (hw - .16), .58, .12, d - .1, .08, p.accent, 'f');
      K.box(-.3, .3, .5, .7, .35, .75, p.wood, 'w'); K.box(-.28, .28, .5, .66, .37, .73, p.dark, 'w');}
    else {K.box(-hw + .05, hw - .05, 0, .06, .05, d - .05, p.metal, 'k'); K.box(-hw, hw, .06, .4, 0, d, p.soft, 'v'); K.box(-hw, hw, .4, .76, 0, .24, p.soft, 'v'); K.rodX(-hw, hw, .76, .12, .12, p.soft, 'v', 16);
      for (const s of [-1, 1]) {const x = s * (hw - .12); K.box(x - .12, x + .12, .4, .56, .1, d, p.soft, 'v'); K.rodZ(x, .56, .1, d, .12, p.soft, 'v', 16);} K.box(-hw + .24, hw - .24, .4, .5, .24, d - .02, '#2a7c82', 'v');
      K.ell(-hw + .45, .66, .34, .2, .17, .07, p.accent, 'v'); K.ell(hw - .45, .66, .34, .2, .17, .07, '#d8c6a4', 'v');}},
  ctable(K, st, w, d) {const p = P(st), hw = w / 2;
    if(refinedHome){
      K.box(-w*.82,w*.82,.011,.016,-d*.74,d*1.74,'#aaa092','f');
      for(let i=0;i<2;i++){
        const f=.11+i*.025;

        K.box(-w*.82+f,w*.82-f,.016+i*.002,.018+i*.002,-d*.74+f,d*1.74-f,i?'#bdb3a2':p.metal,'f');
      }
      K.cyl(.12,d*.5,.11,.401,.417,p.metal,'k',16);
      K.cyl(.12,d*.5,.05,.417,.532,'#e9e2d5','g',12,.036);
      for(let i=0;i<4;i++){
        const a=i*1.571;
        K.ell(.12+Math.cos(a)*.041,.55+.015*i,d*.5+Math.sin(a)*.041,.043,.033,.04,i%2?'#f3e5c5':'#bd8465','f');
      }
    }
    if (st === 'modern') {legs(K, st, corners(-hw, hw, 0, d, .03), .36); K.box(-hw, hw, .36, .4, 0, d, p.main, 'g'); K.box(-hw + .03, hw - .03, .1, .115, .03, d - .03, p.dark);}
    else if (st === 'wood') {legs(K, st, corners(-hw + .1, hw - .1, .06, d - .06, 0), .34); K.box(-hw + d / 2, hw - d / 2, .34, .4, 0, d, p.wood, 'w'); for (const s of [-1, 1]) K.cyl(s * (hw - d / 2), d / 2, d / 2, .34, .4, p.wood, 'w', 20); K.box(-.15, .15, .4, .42, d / 2 - .1, d / 2 + .1, p.accent, 'f');}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .32); K.box(-hw - .02, hw + .02, .32, .38, -.02, d + .02, p.wood, 'w'); K.box(-hw + .03, hw - .03, .27, .32, .01, d - .01, p.dark, 'w'); K.box(-.22, .22, .38, .4, d / 2 - .14, d / 2 + .14, p.dark, 'w');
      K.ell(-.08, .45, d / 2, .07, .05, .07, '#7a4a2a', 'g'); for (const [x, z] of [[.06, -.06], [.12, .02], [.06, .08]]) K.cyl(x, d / 2 + z, .022, .4, .44, '#f4f1ea', 'g', 10);}
    else {const r = Math.min(.36, d * .62); K.cyl(.12, d / 2, r, .36, .4, '#fff', 'mb', 32); K.cyl(.12, d / 2, r + .004, .355, .365, p.metal, 'k', 32); K.cyl(.12, d / 2, .03, 0, .36, p.metal, 'k', 10); K.cyl(.12, d / 2, .16, 0, .02, p.metal, 'k', 24);
      K.cyl(-hw + .18, d / 2, .18, .28, .31, '#fff', 'mb', 24); K.cyl(-hw + .18, d / 2, .015, 0, .28, p.metal, 'k', 8); K.cyl(-hw + .18, d / 2, .1, 0, .015, p.metal, 'k', 16);}},
  tvstand(K, st, w, d) {const p = P(st), hw = w / 2;
    if (st === 'modern') {K.box(-hw, hw, .3, .48, 0, d, p.main, 'g'); K.box(-hw + .02, hw - .02, .385, .39, d, d + .003, '#8a8a88'); K.box(-hw * .7, hw * .7, 1.5, 1.53, 0, .22, p.main, 'g'); K.box(hw - .3, hw - .18, .48, .68, d / 2 - .06, d / 2 + .06, p.dark, 'g');}
    else if (st === 'wood') {legs(K, st, corners(-hw, hw, 0, d), .15); K.box(-hw, hw, .15, .55, 0, d, p.wood, 'w'); for (let i = 0; i < 3; i++) {const a = -hw + .04 + i * (w - .08) / 3; K.box(a + .02, a + (w - .08) / 3 - .02, .19, .51, d - .01, d + .002, i === 1 ? p.dark : p.main, 'w');}
      K.cyl(hw - .2, d / 2, .1, .55, .75, '#e8e2d4', 'g', 12, .12); K.ell(hw - .2, .95, d / 2, .2, .25, .2, p.accent, 'f');}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .12); K.box(-hw - .03, hw + .03, .58, .62, -.02, d + .02, p.wood, 'w'); K.box(-hw, hw, .12, .58, 0, d, p.wood, 'w'); lattice(K, -hw + .06, hw - .06, .18, .52, d + .008, p.dark, .1, .012);
      K.ell(hw - .25, .78, d / 2, .09, .16, .09, '#f4f1ea', 'g'); K.cyl(hw - .25, d / 2, .092, .74, .78, '#2e4a8a', 'g', 16); K.cyl(-hw + .3, d / 2, .1, .62, .64, p.dark, 'w', 16); K.ell(-hw + .3, .74, d / 2, .1, .1, .1, '#5a7a4a', 'f');}
    else {legs(K, st, corners(-hw, hw, 0, d), .12); K.box(-hw, hw, .12, .5, 0, d, p.wood, 'g'); for (let x = -hw + .04; x < hw - .03; x += .05) K.box(x, x + .03, .14, .48, d, d + .015, '#4a4f58', 'g'); K.box(-hw - .01, hw + .01, .5, .54, -.01, d + .01, '#fff', 'mb'); K.box(-hw, hw, .115, .125, d, d + .02, p.metal, 'k');
      K.ell(hw - .25, .66, d / 2, .07, .12, .07, p.metal, 'k');}},
  dining(K, st, w, d) {const p = P(st), hw = w / 2, xs = w >= 1.2 ? [-w / 4, w / 4] : [0];
    if(fitted) K.fine?.(k=>{for(const x of xs)for(const side of [-1,1])settingMeal(k,x,st==='chinese'?.84:.798,d*.5+side*(d*.5-.174),.886,side+1+(x>0?1:0))});
    if(fitted)for(const x of xs)for(const side of [-1,1]){
      const z=d*.5+side*(d*.5-.174),y=st==='chinese'?.79:.75;
      K.cyl(x,z,.106,y+.003,y+.019,'#bd935b','k',20,.126);
      K.cyl(x,z,.116,y+.019,y+.034,'#fff9ef','m',20,.127);
      K.cyl(x,z,.078,y+.034,y+.048,'#a9c9bc','m',16,.089);
      for(const a of [.154,.172]) K.rodZ(x+side*a,y+.019,z-.119,z+.119,.005,'#453327');
    }
    for (const x of xs) {chair(K, st, x, -.32, -1); chair(K, st, x, d + .32, 1);}
    if (st === 'modern') {legs(K, st, corners(-hw, hw, 0, d, .05), .72); K.box(-hw, hw, .72, .75, 0, d, p.main, 'g');}
    else if (st === 'wood') {legs(K, st, corners(-hw + .08, hw - .08, .08, d - .08, 0), .71); K.box(-hw, hw, .71, .76, 0, d, p.wood, 'w'); K.cyl(0, d / 2, .08, .76, .78, '#e8e2d4', 'g'); K.ell(0, .82, d / 2, .07, .05, .07, '#e0b040', 'f');}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .72); K.box(-hw - .03, hw + .03, .74, .79, -.03, d + .03, p.wood, 'w'); K.box(-hw + .03, hw - .03, .66, .74, .02, d - .02, p.dark, 'w'); K.cyl(0, d / 2, .09, .79, .9, '#f4f1ea', 'g', 14, .06); K.cyl(0, d / 2, .092, .82, .86, '#2e4a8a', 'g', 14);}
    else {K.cyl(0, d / 2, .05, 0, .72, p.metal, 'k', 12); K.cyl(0, d / 2, .25, 0, .03, p.metal, 'k', 24); K.box(-hw + d / 2, hw - d / 2, .72, .76, 0, d, '#fff', 'mb'); for (const s of [-1, 1]) K.cyl(s * (hw - d / 2), d / 2, d / 2, .72, .76, '#fff', 'mb', 24);
      K.ell(0, .8, d / 2, .1, .04, .1, p.metal, 'k');}},
  desk(K, st, w, d) {const p = P(st), hw = w / 2; chair(K, st, 0, d + .3, 1);
    if (st === 'modern') {legs(K, st, corners(-hw, hw, 0, d, .03), .73); K.box(-hw, hw, .73, .76, 0, d, p.main, 'g'); K.box(-hw + .05, -hw + .45, .6, .73, .02, d - .05, p.main, 'g'); lampShade(K, st, hw - .15, .76, .15);}
    else if (st === 'wood') {legs(K, st, corners(-hw, hw, 0, d, .05), .72); K.box(-hw, hw, .72, .76, 0, d, p.wood, 'w'); K.box(-hw + .1, hw - .1, .62, .72, .02, d - .03, p.wood, 'w'); K.ell(-.1, .66, d - .02, .02, .02, .02, p.dark, 'w'); book(K, -hw + .05, -hw + .4, .76, .05, .25, 3);}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .74); K.box(-hw - .04, hw + .04, .74, .79, -.02, d + .02, p.wood, 'w'); for (const s of [-1, 1]) K.rodZ(s * (hw + .04), .81, -.02, d + .02, .025, p.wood, 'w'); K.box(-hw + .03, hw - .03, .66, .74, .02, d - .02, p.dark, 'w');
      K.cyl(hw - .18, .12, .045, .79, .92, '#3a2a1a', 'w', 12); for (const dx of [-.015, 0, .015]) K.cyl(hw - .18 + dx, .12, .004, .9, 1.02, '#c8a060', 'm', 5); K.box(-.2, .2, .79, .795, .1, .38, '#f4efe2', 'm');}
    else {legs(K, st, corners(-hw, hw, 0, d, .03), .73); K.box(-hw, hw, .73, .77, 0, d, '#fff', 'mb'); K.box(-hw, hw, .715, .73, 0, d, p.metal, 'k'); lampShade(K, st, hw - .15, .77, .15);}},
  shelf(K, st, w, d) {const p = P(st), hw = w / 2, H = 1.9, ys = [.06, .48, .9, 1.32, 1.74];
    if (st === 'modern') {for (const [x, z] of corners(-hw, hw, 0, d, .01)) K.box(x - .01, x + .01, 0, H, z - .01, z + .01, p.metal, 'k'); for (const y of ys) K.box(-hw, hw, y, y + .025, 0, d, p.main, 'g'); ys.slice(0, 4).forEach((y, i) => book(K, -hw + .05, i % 2 ? 0 : hw - .05, y + .025, .04, d - .04, i * 3));}
    else if (st === 'wood') {for (const s of [-1, 1]) K.box(s * hw - .02, s * hw + .02, 0, H, 0, d, p.wood, 'w'); for (const y of ys) K.box(-hw, hw, y, y + .03, 0, d, p.wood, 'w'); ys.slice(0, 4).forEach((y, i) => book(K, -hw + .04, hw - .2, y + .03, .04, d - .04, i * 5)); K.cyl(hw - .1, d / 2, .06, 1.35, 1.47, '#e8e2d4', 'g'); K.ell(hw - .1, 1.55, d / 2, .1, .12, .1, p.accent, 'f');}
    else if (st === 'chinese') {K.box(-hw, hw, 0, H, 0, .02, p.dark, 'w'); for (const s of [-1, 1]) K.box(s * hw - .025, s * hw + .025, 0, H, 0, d, p.wood, 'w'); K.box(-hw, hw, H - .04, H, 0, d, p.wood, 'w'); for (const y of [0, .5, .95, 1.4]) K.box(-hw, hw, y, y + .03, 0, d, p.wood, 'w');
      [[-.1, .03, .5], [.15, .5, .95], [-.2, .95, 1.4], [.1, 1.4, H - .04]].forEach(([x, y0, y1]) => K.box(x - .015, x + .015, y0, y1, 0, d, p.wood, 'w'));
      K.ell(-.3, .66, d / 2, .07, .13, .07, '#f4f1ea', 'g'); K.cyl(.32, d / 2, .08, .53, .6, '#2e4a8a', 'g', 14); K.ell(.35, 1.1, d / 2, .08, .1, .08, '#8a5a2a', 'g'); book(K, -hw + .05, -.24, 1.43, .05, d - .05, 2);}
    else {for (const [x, z] of corners(-hw, hw, 0, d, .01)) K.box(x - .008, x + .008, 0, H, z - .008, z + .008, p.metal, 'k'); for (const y of ys) {K.box(-hw, hw, y, y + .012, 0, d, '#fff', 'gl'); K.box(-hw, hw, y - .006, y, 0, .01, p.metal, 'k');}
      K.ell(-.2, .64, d / 2, .07, .14, .07, '#f4f1ea', 'g'); K.ell(.2, 1.02, d / 2, .07, .07, .07, p.metal, 'k'); book(K, -hw + .05, .1, 1.33, .05, d - .05, 6); K.ell(0, 1.84, d / 2, .1, .06, .1, p.accent, 'v');}},
  kitchen(K, st, w, d, {gaps = []} = {}) {const p = P(st), hw = w / 2, sx = -w / 4, gx = w / 4;
    // gaps：墙上有窗的那几段 [x0, x1, 窗台高]——窗前不装吊柜、挡水板只做到窗台
    const segs = (a, b) => {let out = [[a, b]]; for (const [g0, g1] of gaps) out = out.flatMap(([p0, p1]) => g1 <= p0 || g0 >= p1 ? [[p0, p1]] : [[p0, g0], [g1, p1]].filter(([x, y]) => y - x > .12)); return out;}, sill = x => {for (const [g0, g1, y] of gaps) if (x >= g0 && x <= g1) return y; return 1.45;};
    const fr = {modern: [p.main, 'g'], wood: [p.main, 'w'], chinese: [p.wood, 'w'], luxe: ['#2c3038', 'g']}[st], top = {modern: ['#9a9c9e', 'g'], wood: ['#f2efe8', 'g'], chinese: ['#26282a', 'g'], luxe: ['#fff', 'mb']}[st];
    K.box(-hw, hw, 0, .1, .02, d - .06, p.dark); K.box(-hw, hw, .1, .85, 0, d - .02, fr[0], fr[1]); K.box(-hw - .01, hw + .01, .85, .89, 0, d + .01, top[0], top[1]);
    const n = Math.round(w / .5); for (let i = 1; i < n; i++) {const x = -hw + i * w / n; K.box(x - .003, x + .003, .12, .83, d - .02, d - .014, '#555');}
    for (let i = 0; i < n; i++) {const x = -hw + (i + .5) * w / n; if (st === 'modern') K.box(-hw, hw, .82, .825, d - .02, d - .012, '#333'); else if (st === 'wood') K.ell(x, .74, d - .005, .015, .015, .015, p.dark); else if (st === 'chinese') K.box(x - .05, x + .05, .76, .78, d - .02, d - .005, p.metal, 'k'); else K.box(x - .12, x + .12, .79, .8, d - .02, d - .005, p.metal, 'k');}
    K.box(sx - .25, sx + .25, .8, .891, .1, .48, '#5a5f62', 'k'); K.cyl(sx, .06, .012, .89, 1.15, '#c8ccce', 'k', 8); K.rodZ(sx, 1.15, .06, .22, .012, st === 'luxe' ? p.metal : '#c8ccce', 'k');
    K.box(gx - .3, gx + .3, .89, .9, .06, .52, '#1a1a1c', 'g'); for (const dx of [-.14, .14]) K.cyl(gx + dx, .3, .08, .9, .91, '#444', 'k', 18);
    {const bs = {luxe: ['#fff', 'mb'], modern: ['#dcdcda', 'g'], chinese: ['#6a6a66', 'm'], wood: ['#e8dcc6', 'g']}[st]; const cuts = [-hw, ...gaps.flatMap(g => [Math.max(-hw, g[0]), Math.min(hw, g[1])]), hw].sort((x, y) => x - y); for (let i = 0; i < cuts.length - 1; i++) {const a = cuts[i], b = cuts[i + 1], top = Math.min(1.45, sill((a + b) / 2) - .02); if (b - a > .02 && top > .9) K.box(a, b, .89, top, 0, .015, bs[0], bs[1]);}}
    if (st === 'wood') {for (const y of [1.55, 1.9]) for (const [sa, sb] of segs(-hw, hw - .5)) {K.box(sa, sb, y, y + .03, 0, .25, p.wood, 'w'); for (let x = sa + .1; x < sb - .1; x += .16) K.cyl(x, .12, .045, y + .03, y + .17, ['#e8e2d4', '#c8a070', '#8aa47a'][Math.abs(Math.round(x * 10)) % 3], 'g', 10);}}
    else {if(fitted)for(const [a,b] of segs(-hw,hw))K.box(a,b,1.492,1.505,.214,.25,'#ffdf9a');
      const wc = st === 'luxe' ? '#2c3038' : st === 'chinese' ? p.wood : p.main; for (const [sa, sb] of segs(-hw, hw - .7)) {K.box(sa, sb, 1.5, 2.2, 0, .34, wc, st === 'chinese' ? 'w' : 'g'); if (st === 'chinese' && sb - sa > .3) lattice(K, sa + .05, sb - .05, 1.56, 2.14, .345, p.dark, .1, .012); if (st === 'luxe') K.box(sa, sb, 1.49, 1.5, 0, .34, p.metal, 'k');}}
    K.box(gx - .32, gx + .32, 1.6, 1.75, 0, .48, st === 'chinese' ? '#3a3a3a' : st === 'wood' ? '#f2efe8' : st === 'luxe' ? '#23262d' : '#c8ccce', st === 'wood' ? 'g' : 'k'); K.box(gx - .1, gx + .1, 1.75, 2.4, .05, .25, st === 'chinese' ? '#3a3a3a' : st === 'wood' ? '#f2efe8' : st === 'luxe' ? '#23262d' : '#c8ccce', st === 'wood' ? 'g' : 'k');},
  vanity(K, st, w, d) {const p = P(st), hw = w / 2;
    if (st === 'modern') {K.box(-hw, hw, .45, .82, 0, d, p.main, 'g'); K.box(-hw + .05, hw - .05, .82, .87, .04, d - .02, '#fff', 'g'); K.box(-hw + .02, hw - .02, .64, .645, d, d + .003, '#999'); K.box(-hw, hw, 1.1, 1.85, 0, .02, '#cfe0e6', 'g'); K.box(-hw - .01, hw + .01, 1.09, 1.1, 0, .03, p.metal, 'k');}
    else if (st === 'wood') {legs(K, st, corners(-hw, hw, 0, d), .3); K.box(-hw, hw, .3, .82, 0, d, p.wood, 'w'); K.box(-hw, hw, .82, .85, 0, d, '#f2efe8', 'g'); K.cyl(0, d / 2 + .02, .19, .85, .98, '#fff', 'g', 24, .21); K.disc(0, 1.5, .015, .3, .02, p.wood, 'w'); K.disc(0, 1.5, .028, .27, .006, '#cfe0e6', 'g');}
    else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .25); K.box(-hw, hw, .25, .82, 0, d, p.wood, 'w'); K.box(-hw, hw, .82, .86, 0, d, '#26282a', 'g'); K.cyl(0, d / 2 + .02, .18, .86, .97, '#f4f1ea', 'g', 24, .2); K.cyl(0, d / 2 + .02, .202, .955, .97, '#2e4a8a', 'g', 24); K.disc(-.1, .55, d + .006, .03, .006, p.metal, 'k'); K.disc(.1, .55, d + .006, .03, .006, p.metal, 'k');
      K.box(-hw + .02, hw - .02, 1.05, 1.85, 0, .03, p.wood, 'w'); K.box(-hw + .07, hw - .07, 1.1, 1.8, .03, .035, '#cfe0e6', 'g');}
    else {K.box(-hw, hw, .42, .8, 0, d, '#2c3038', 'g'); K.box(-hw - .02, hw + .02, .8, .85, 0, d + .02, '#fff', 'mb'); K.box(-.08, .08, .6, .61, d, d + .02, p.metal, 'k'); K.cyl(0, .08, .014, .85, 1.08, p.metal, 'k', 8); K.rodZ(0, 1.08, .06, .2, .012, p.metal, 'k');
      K.box(-hw + .05, hw - .05, 1.1, 1.65, 0, .02, '#cfe0e6', 'g'); K.disc(0, 1.65, .012, hw - .05, .016, '#cfe0e6', 'g'); for (const s of [-1, 1]) K.box(s * (hw - .05) - .012, s * (hw - .05) + .012, 1.1, 1.65, 0, .03, p.metal, 'k'); K.box(-hw + .05, hw - .05, 1.088, 1.1, 0, .03, p.metal, 'k');}},
};
function bed(K, st, w, d) {const p = P(st), hw = w / 2, pil = w > 1.3 ? [-w / 4, w / 4] : [0], pr = w > 1.3 ? w / 4 - .06 : .4;
  if(renewed&&K.bedding)return K.bedding({w,l:d,h:.51,head:p.wood||p.dark,turn:p.accent||p.metal,sheet:p.soft||'#f6ede1'});
  if(crafted){
    const y={modern:.585,wood:.62,luxe:.655,chinese:.65}[st];
    if(y) for(const dz of [.345,.399]) K.box(-hw+.04,hw-.04,y,y+.005,d-dz,d-dz+.012,p.metal,'k');
    if(st==='luxe')for(let k=-4;k<=4;k++) K.rodZ(k*w/10,.9,.118,.143,.014,p.metal,'k');
  }
  if (st === 'modern') {K.box(-hw + .06, hw - .06, 0, .26, .06, d - .06, p.dark); K.box(-hw, hw, .26, .32, 0, d, p.dark, 'g'); K.box(-hw + .03, hw - .03, .32, .52, .07, d - .03, '#f4f4f2', 'f'); K.box(-hw + .01, hw - .01, .5, .57, .7, d - .01, p.soft, 'f'); K.box(-hw, hw, .57, .585, d - .5, d - .28, p.accent, 'f');
    for (const x of pil) K.box(x - pr, x + pr, .52, .64, .12, .45, '#ffffff', 'f'); K.box(-hw, hw, .26, 1.0, 0, .07, '#8a9096', 'f'); K.box(-hw, hw, 1.0, 1.012, 0, .07, p.metal, 'k');}
  else if (st === 'wood') {legs(K, st, corners(-hw, hw, 0, d, .05), .2); K.box(-hw, hw, .2, .36, 0, d, p.wood, 'w'); K.box(-hw + .04, hw - .04, .36, .56, .08, d - .04, '#f2ece0', 'f'); K.box(-hw + .02, hw - .02, .54, .6, .75, d - .02, p.soft, 'f'); K.box(-hw + .02, hw - .02, .6, .62, d - .6, d - .3, p.accent, 'f');
    for (const x of pil) K.ell(x, .64, .3, pr, .08, .17, '#efe6d4', 'f'); const n = Math.round(w / .16); for (let i = 0; i < n; i++) {const x = -hw + (i + .5) * w / n; K.box(x - .05, x + .05, .36, 1.0, 0, .05, p.wood, 'w');} K.rodX(-hw, hw, 1.02, .025, .035, p.wood, 'w');}
  else if (st === 'chinese') {legs(K, st, corners(-hw, hw, 0, d), .25); K.box(-hw - .03, hw + .03, .25, .42, -.02, d + .02, p.wood, 'w'); K.box(-hw + .03, hw - .03, .42, .6, .08, d - .03, '#f4efe2', 'f'); K.box(-hw + .01, hw - .01, .58, .65, .75, d - .01, p.accent, 'f');
    for (const s of [-1, 1]) K.box(s * hw - .012, s * hw + .012, .58, .66, .75, d, p.metal, 'k'); for (const x of pil) K.rodX(x - pr, x + pr, .68, .3, .08, p.soft, 'f');
    for (const s of [-1, 1]) K.box(s * hw - .04, s * hw + .04, .42, 1.4, 0, .08, p.wood, 'w'); K.box(-hw - .06, hw + .06, 1.36, 1.44, -.01, .09, p.wood, 'w'); for (const s of [-1, 1]) K.rodZ(s * (hw + .06), 1.44, -.01, .09, .045, p.wood, 'w'); lattice(K, -hw + .06, hw - .06, .62, 1.3, .04, p.dark, .12, .018); K.box(-hw + .04, hw - .04, .58, 1.34, .01, .03, p.main, 'w');}
  else {K.box(-hw - .04, hw + .04, .06, .4, -.02, d + .02, p.soft, 'v'); K.box(-hw - .05, hw + .05, .06, .08, -.03, d + .03, p.metal, 'k'); legs(K, st, corners(-hw, hw, 0, d), .06); K.box(-hw + .03, hw - .03, .4, .6, .14, d - .03, '#f6f4ef', 'f'); K.box(-hw + .01, hw - .01, .58, .64, .8, d - .01, '#f1ede4', 'f'); K.box(-hw, hw, .64, .655, d - .55, d - .25, '#8a8f96', 'v');
    K.box(-hw - .12, hw + .12, .3, 1.22, 0, .12, p.soft, 'v'); K.rodX(-hw - .12, hw + .12, 1.22, .06, .06, p.soft, 'v', 14); for (let i = 1; i < 6; i++) for (let j = 0; j < 3; j++) K.ell(-hw - .12 + i * (w + .24) / 6, .55 + j * .22, .122, .014, .014, .01, '#164e52', 'v');
    for (const [x0, x1, y0, y1] of [[-hw - .14, hw + .14, 1.28, 1.295], [-hw - .14, -hw - .125, .3, 1.29], [hw + .125, hw + .14, .3, 1.29]]) K.box(x0, x1, y0, y1, 0, .13, p.metal, 'k');
    for (const x of pil) K.box(x - pr, x + pr, .6, .74, .16, .46, '#ffffff', 'f'); K.box(-.22, .22, .6, .82, .46, .54, p.accent, 'v');}}

// ---------- 硬装：主题墙、窗帘、吊灯 ----------
// 主题墙：K 已经 at() 到那面墙的中点（朝屋里）；宽 w、高 h；wet = 厨卫（铺砖）
export function accentWall(K, st, w, h, wet) {const p = P(st), hw = w / 2;
  if(collections)trim(K,st,w,h,wet);
  if(!collections&&refinedHome && !wet && w>1.35){
    for(const sign of [-1,1]){
      const x=sign*(hw-.125);
      K.box(x-.065,x+.065,.1,h-.09,.034,.052,p.dark,'w');
      K.box(x-.014,x+.014,.15,h-.14,.052,.057,p.metal,'k');
    }
    K.box(-hw,hw,h-.084,h-.055,.035,.062,p.metal,'k');
  }
  if (wet) {const c = {modern: ['#b9bdc0', 'g'], wood: ['#e4d6bc', 'g'], chinese: ['#6c6d68', 'm'], luxe: ['#fff', 'mb']}[st]; K.box(-hw, hw, .02, h, 0, .012, c[0], c[1]); if (st !== 'luxe') for (let y = .32; y < h; y += .3) K.box(-hw, hw, y - .003, y + .003, .012, .014, '#8f8f8a'); return;}
  if (st === 'modern') {K.box(-hw, hw, .02, h, 0, .012, '#c3c6c8'); K.box(-hw, hw, h - .2, h - .19, .012, .02, p.metal, 'k'); K.box(-hw, hw, .02, .1, .012, .024, p.dark, 'g');}
  else if (st === 'wood') {const n = Math.round(w / .07); for (let i = 0; i < n; i++) {const x = -hw + (i + .5) * w / n; K.box(x - .025, x + .025, .02, h, 0, .025, i % 3 ? p.wood : p.main, 'w');}}
  else if (st === 'chinese') {K.box(-hw, hw, .02, h, 0, .01, '#e9dfc8'); K.box(-hw, hw, .02, .14, .01, .025, p.wood, 'w'); for (const [x0, x1, y0, y1] of [[-hw, hw, h - .06, h], [-hw, -hw + .06, .14, h], [hw - .06, hw, .14, h]]) K.box(x0, x1, y0, y1, .01, .03, p.wood, 'w');
    const pw = Math.min(1.0, w * .3); K.box(-pw / 2, pw / 2, 1.0, 2.0, .01, .02, '#f4efe2'); K.box(-pw / 2 + .06, pw / 2 - .06, 1.12, 1.88, .02, .022, '#ffffff', 'pt'); K.rodX(-pw / 2 - .04, pw / 2 + .04, 2.02, .025, .018, p.wood, 'w'); K.rodX(-pw / 2 - .04, pw / 2 + .04, .98, .025, .018, p.wood, 'w');
    if (w > 1.6) for (const s of [-1, 1]) lattice(K, s * (pw / 2 + .2) - .25, s * (pw / 2 + .2) + .25, .9, 2.1, .02, p.wood, .1, .014);}
  else {K.box(-hw, hw, .02, h, 0, .015, '#fff', 'mb'); const n = Math.max(2, Math.round(w / .9)); for (let i = 0; i <= n; i++) {const x = -hw + i * w / n; K.box(x - .006, x + .006, .02, h, .015, .022, p.metal, 'k');} K.box(-hw, hw, .02, .1, .015, .03, p.metal, 'k');}}
// 窗帘：K at() 到窗所在墙、窗中心（朝屋里）；窗宽 w、窗顶 y1；full = 落地（推拉门）
export function curtains(K, st, w, y1, full) {const p = P(st), c = {modern: ['#8d9196', 'f'], wood: ['#e3d9c6', 'f'], chinese: ['#8a3a2a', 'f'], luxe: ['#d8c6a4', 'v']}[st], top = Math.min(y1 + .15, 2.68), bot = full ? .03 : Math.max(.03, y1 - 1.7);
  K.rodX(-w / 2 - .25, w / 2 + .25, top, .1, .012, st === 'luxe' || st === 'chinese' ? p.metal : st === 'wood' ? p.wood : p.metal, st === 'wood' ? 'w' : 'k');
  for (const s of [-1, 1]) {const x0 = s * (w / 2 + .05); for (let i = 0; i < 4; i++) {const x = x0 + s * (i - 1.5) * .075; K.box(x - .04, x + .04, bot, top - .02, .07 + (i % 2) * .03, .1 + (i % 2) * .03, c[0], c[1]);}
    if (st === 'chinese' || st === 'luxe') K.box(x0 - .17, x0 + .17, bot + (top - bot) * .45, bot + (top - bot) * .45 + .04, .06, .14, st === 'luxe' ? p.metal : '#d8b04a', 'k');}
  if (st === 'chinese') K.box(-w / 2 - .25, w / 2 + .25, top - .25, top, .13, .15, p.accent, 'f');}
// 吊灯：K at() 到房间中心（朝向随便）；H = 天花高度
export function ceilingLamp(K, st, H) {const p = P(st);   // 灯最低处离地 ≥ 2.1 米（H = 2.75 时往下最多挂 0.65）
  if (st === 'modern') {K.cyl(0, 0, .3, H - .06, H - .01, '#2b2d30', 'm', 28); K.cyl(0, 0, .28, H - .065, H - .05, '#fff', 'e', 28);}
  else if (st === 'wood') {K.cyl(0, 0, .006, H - .4, H, '#2a2a2a', 'm', 4); K.cyl(0, 0, .2, H - .6, H - .4, p.wood, 'f', 18, .07); K.ell(0, H - .5, 0, .055, .055, .055, '#fff', 'e'); for (let i = 0; i < 10; i++) {const a = i / 10 * Math.PI * 2; K.box(Math.cos(a) * .13 - .005, Math.cos(a) * .13 + .005, H - .6, H - .4, Math.sin(a) * .13 - .005, Math.sin(a) * .13 + .005, p.dark, 'w');}}
  else if (st === 'chinese') {const b = H - .58, t = H - .28; K.cyl(0, 0, .008, t, H, p.dark, 'm', 4); K.box(-.11, .11, b + .03, t - .03, -.11, .11, '#fff', 'e'); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.box(a * .12 - .015, a * .12 + .015, b, t, c * .12 - .015, c * .12 + .015, p.wood, 'w');
    for (const y of [t, b]) K.box(-.14, .14, y - .02, y + .02, -.14, .14, p.wood, 'w'); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {K.cyl(a * .13, c * .13, .009, H - .64, b, p.accent, 'f', 6); K.ell(a * .13, b, c * .13, .018, .018, .018, p.accent, 'f');}}
  else {K.cyl(0, 0, .008, H - .38, H, p.metal, 'k', 4); K.arc(0, H - .38, 0, .28, .014, 0, Math.PI * 2, p.metal, 'k'); K.arc(0, H - .5, 0, .17, .011, 0, Math.PI * 2, p.metal, 'k'); for (let i = 0; i < 8; i++) {const a = i / 8 * Math.PI * 2, R = i % 2 ? .17 : .28, y = i % 2 ? H - .5 : H - .38; K.ell(Math.cos(a) * R, y + .06, Math.sin(a) * R, .03, .045, .03, '#fff', 'e'); K.cyl(Math.cos(a) * R, Math.sin(a) * R, .01, y - .13, y - .02, '#e8f4f8', 'gl', 6);}}}

// ======== 家电（第三批：只摆样子，第四批再接用法）：同一个坐标系，z = 0 是墙，正面朝 +z ========
const STAND_TOP = {modern: .48, wood: .55, chinese: .62, luxe: .54};
export const APPL = {
  tv(K, w, d, {base} = {}) {const hw = .66, y0 = .86, y1 = 1.6;   // 挂墙电视，下面是电视柜
    K.box(-hw, hw, y0, y1, .02, .06, '#141518', 'g'); K.box(-hw + .025, hw - .025, y0 + .025, y1 - .025, .06, .062, '#24282e', 'g'); K.box(-.12, .12, (y0 + y1) / 2 - .1, (y0 + y1) / 2 + .1, 0, .02, '#2a2a2a');
    K.box(-.05, .05, y0 - .012, y0, .055, .062, '#d65a31', 'e');},
  console(K, w, d, {base} = {}) {const y = base ? STAND_TOP[base] || .5 : 0, x = -(w || 1.7) / 2 + .3;   // 放在电视柜上，没柜子就放地上
    K.box(x - .15, x + .15, y, y + .06, .08, .3, '#f2f2f2', 'g'); K.box(x - .15, x + .15, y + .06, y + .065, .08, .3, '#1c1c1c', 'g'); K.box(x + .1, x + .13, y + .02, y + .04, .3, .302, '#3ab0ff', 'e');
    K.box(x + .22, x + .36, y, y + .025, .16, .25, '#2a2a2a'); K.ell(x + .24, y + .03, .2, .025, .012, .025, '#2a2a2a'); K.ell(x + .34, y + .03, .2, .025, .012, .025, '#2a2a2a');},
  fridge(K, w, d) {const hw = w / 2, H = 1.78;
    K.box(-hw, hw, .02, H, .02, d - .03, '#e6e8ea', 'g'); K.box(-hw + .005, hw - .005, .03, 1.08, d - .03, d - .01, '#f2f3f4', 'g'); K.box(-hw + .005, hw - .005, 1.1, H - .01, d - .03, d - .01, '#f2f3f4', 'g');
    K.box(hw - .07, hw - .05, .7, 1.02, d - .01, d + .02, '#9aa0a6', 'k'); K.box(hw - .07, hw - .05, 1.16, 1.45, d - .01, d + .02, '#9aa0a6', 'k'); K.box(-.08, .08, 1.5, 1.58, d - .01, d - .005, '#2b2d30', 'g');
    K.box(-hw, hw, 0, .02, .04, d - .05, '#2b2d30');},
  ac(K, w, d) {const hw = w / 2, y0 = 2.18, y1 = 2.48;   // 挂机：贴墙上方
    K.box(-hw, hw, y0, y1, 0, d, '#f4f4f2', 'g'); K.box(-hw + .03, hw - .03, y0 + .02, y0 + .06, d - .01, d + .005, '#cfd2d4', 'g'); K.box(-hw + .04, hw - .04, y0 + .005, y0 + .02, d * .3, d - .02, '#8a9092');
    K.box(hw - .14, hw - .06, y1 - .08, y1 - .05, d, d + .003, '#5ad26a', 'e');},
  washer(K, w, d) {const hw = w / 2;
    K.box(-hw, hw, .02, .85, .02, d - .02, '#eeeff0', 'g'); K.box(-hw, hw, .72, .85, d - .02, d, '#e2e4e6', 'g');
    K.disc(0, .4, d + .005, .21, .02, '#9aa0a6', 'k'); K.disc(0, .4, d + .016, .16, .01, '#7aa8c8', 'gl'); K.box(hw - .16, hw - .06, .76, .8, d, d + .005, '#2b2d30', 'g'); K.cyl(-hw + .12, d, .025, .77, .79, '#9aa0a6', 'k', 10);},
  vacuum(K, w, d, {dock} = {}) {if (!dock) K.cyl(0, d / 2, .17, .0, .08, '#2b2d30', 'g', 24); if (!dock) {K.cyl(0, d / 2, .165, .08, .09, '#3a3d42', 'g', 24); K.cyl(0, d / 2 - .03, .035, .09, .11, '#c8ccd0', 'k', 12); K.box(-.02, .02, .095, .1, d / 2 + .1, d / 2 + .14, '#5ad26a', 'e');}   // dock：机器人跑出去了，只画充电座
    K.box(-.25, .25, 0, .1, 0, .12, '#e8e8e6', 'g'); K.box(-.06, .06, .02, .04, .12, .124, '#3ab0ff', 'e');},   // 后面是充电座
  heater(K, w, d) {const y = 1.75; K.rodX(-.38, .38, y, .2, .2, '#f4f4f2', 'g', 24); K.disc(-.38, y, .2, .2, .01, '#d8dadc', 'g'); K.box(-.06, .06, y - .3, y - .21, .24, .3, '#2b2d30');
    K.box(-.045, .045, y - .285, y - .225, .3, .305, '#ff8a3d', 'e');   // 温度显示：挂在罐子下面 for (const x of [-.2, .2]) K.box(x - .015, x + .015, y - .02, y + .02, 0, .02, '#9aa0a6', 'k');
    for (const x of [-.1, .1]) K.cyl(x, .2, .012, y - .7, y - .19, '#c8ccd0', 'k', 6);},
};
// 快递纸箱：w×h×d，中心在原点、底在 y = 0；带封箱胶带和面单
// 所有可更换家具使用同一套工艺，旧档不需要迁移。
const collections=refinedHome&&!new URLSearchParams(location.search).has('oldfurn');
if(collections)createCollections(FURN,APPL);
export function parcel(K, w, h, d) {const hw = w / 2, hd = d / 2;
  K.box(-hw, hw, 0, h, -hd, hd, '#c89a62', 'f'); K.box(-.04, .04, h, h + .003, -hd - .002, hd + .002, '#d9c79a', 'g'); K.box(-.04, .04, h * .6, h + .002, hd, hd + .003, '#d9c79a', 'g');
  K.box(hw * .1, hw * .7, h * .25, h * .5, hd, hd + .004, '#f4f2ec'); K.box(hw * .15, hw * .65, h * .42, h * .46, hd + .004, hd + .005, '#d65a31');}
