// ---------- 帝景苑顶层复式 · 二楼（一楼西厅的旋转楼梯上来）----------
// 一楼是照着帝景苑样板间照片做的；二楼是按「房间多一点、好玩一点」加出来的娱乐层，不是照片里有的：
//   北侧（背海）：桑拿房、衣帽间、KTV、电竞房（四台电脑，靠门第一台能玩《环岛路狂飙》，墙上大屏同步）
//   南侧（朝海）：台球 + 中秋博饼（厦门的博饼规则）、客房、健身房（跑步机、沙袋）
//   中间：旋转楼梯、电梯厅、空中酒吧
// 坐标同 penthouse.js：x 横向，z 朝海为正；y 从一楼地板算起，二楼地板在 U0。
import {skyHome, stations, chairsAt} from './dijing_living.js?v=1012';
import {homeMirror} from './home_mirror.js?v=1012';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makePCs} from './pcdesk.js?v=1012';
import {makePlayer, MEDIA} from './media.js?v=1012';   // KTV 伴奏（玩法设计）   // 电竞房四台电脑：游戏桌面 + 四个小游戏（玩法设计）

import {itemArt} from './item_art.js?v=1012';
function showMooncake(name) {
  const src=itemArt(name);
  if(!src)return;
  document.getElementById('xmMooncake')?.remove();
  const icon=new Image();icon.id='xmMooncake';icon.src=src;icon.alt=name;
  icon.style.cssText='position:fixed;left:50%;top:20%;width:min(16vw,109px);z-index:98;pointer-events:none;transform:translate(-50%,-50%);filter:drop-shadow(0 6px 9px #773a2055)';
  document.body.append(icon);
  setTimeout(()=>icon.remove(),2450);
}
export function buildUpper(K) {
  const {THREE, ctx, G, add, box, cyl, sph, disc, strip, shapeOf, ring, inRR, M, tex, cvs, rn, ht, hs, R, HH, CX, CZ0, CZ1, U0, UC, SX, SZ, SR0, SR1, HOLE, A0, TOT, PIE, Yf, W2L} = K;
  const {floorM, woodFloorM, wallM, veneerM, ceilM, walnutM, camelM, velvetM, whiteM, marbleM, darkStoneM, brassM, steelM, blackM, darkM, linenM, duvetM, tuftM, rugBedM, greenM, redM, orangeM, bottleM, bottleGM, mirrorM, downM, coveM, globeM, glassM, clearM, juiceM} = K.mats;
  const U = U0, HU = UC - U0, PI = Math.PI, TAU = 2 * PI;
  const BL2 = [], blk = (x0, x1, z0, z1) => BL2.push([x0, x1, z0, z1]);
  const bx = (x0, x1, y0, y1, z0, z1, m) => box(x0, x1, U + y0, U + y1, z0, z1, m);          // 高度从二楼地板算
  const cy = (x, z, r0, r1, y0, y1, m, n) => cyl(x, z, r0, r1, U + y0, U + y1, m, n);
  const sp = (x, y, z, r, m, sx, sy, sz, d) => sph(x, U + y, z, r, m, sx, sy, sz, d);
  const pl = (w, h, rotY, x, y, z, m) => add(new THREE.PlaneGeometry(w, h).rotateY(rotY).translate(x, U + y, z), m);
  const a_ = ht - R, b_ = hs - R;
  const xE = z => {const d = Math.abs(z) - b_; return d <= 0 ? ht : a_ + Math.sqrt(Math.max(0, R * R - d * d));};
  const zE = x => {const d = Math.abs(x) - a_; return d <= 0 ? hs : b_ + Math.sqrt(Math.max(0, R * R - d * d));};
  function clip(poly, x0, z0, x1, z1) {                       // 圆角矩形外轮廓裁成一个房间的地板
    let P = poly;
    for (const [ax, v, kp] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) {
      const ins = p => (p[ax] - v) * kp >= 0, out = [];
      for (let i = 0; i < P.length; i++) {const c = P[i], p = P[(i + P.length - 1) % P.length], ic = ins(c), ip = ins(p);
        if (ic !== ip) {const t = (v - p[ax]) / (c[ax] - p[ax]); out.push([p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t]);}
        if (ic) out.push(c);}
      P = out;}
    return P;}
  const room = (x0, z0, x1, z1) => clip(ring(.05, 10), x0, z0, x1, z1);
  const flo = (pts, m, dy = .006) => add(new THREE.ShapeGeometry(shapeOf(pts)).rotateX(-PI / 2).translate(0, U + dy, 0), m);
  const ceil = (pts, m, y) => add(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(PI / 2).translate(0, U + y, 0), m);
  const DS = THREE.DoubleSide;

  // =================== 贴图、材质 ===================
  const noise = () => {};   // 玩具风精修：地毯、地面不撒照片质感的噪点（原来每张贴图撒几百个黑白点）
  const eCarpT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#1a1b22'; q.fillRect(0, 0, w, h); noise(q, w, h, 900, .12); q.strokeStyle = 'rgba(150,90,255,.28)'; q.lineWidth = 2; q.strokeRect(1, 1, w - 2, h - 2); q.strokeStyle = 'rgba(60,220,255,.16)'; q.beginPath(); q.moveTo(0, 0); q.lineTo(w, h); q.stroke();}), [1 / 1.2, 1 / 1.2]);
  const kCarpT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#4a3070'; q.fillRect(0, 0, w, h); noise(q, w, h, 700, .1); for (let k = 0; k < 14; k++) {q.fillStyle = `hsla(${rn() * 360},80%,65%,.5)`; q.beginPath(); q.arc(rn() * w, rn() * h, 1.5 + rn() * 2, 0, 7); q.fill();}}), [1 / 1.5, 1 / 1.5]);
  const starT = tex(cvs(256, 256, (q, w, h) => {q.fillStyle = '#000'; q.fillRect(0, 0, w, h); for (let k = 0; k < 160; k++) {const r = rn() < .1 ? 2 : 1; q.fillStyle = `rgba(255,${230 + rn() * 25},${200 + rn() * 55},${.4 + rn() * .6})`; q.fillRect(rn() * w, rn() * h, r, r);}}), [1 / 3, 1 / 3]);
  const cedarT = tex(cvs(128, 128, (q, w, h) => {for (let y = 0; y < h; y += 16) {q.fillStyle = `hsl(${26 + rn() * 6},${45 + rn() * 10}%,${52 + rn() * 10}%)`; q.fillRect(0, y, w, 15); q.fillStyle = 'rgba(80,40,20,.5)'; q.fillRect(0, y + 15, w, 1);} q.globalAlpha = .18; for (let k = 0; k < 120; k++) {q.fillStyle = '#5a3018'; q.fillRect(rn() * w, rn() * h, 10 + rn() * 30, 1);} q.globalAlpha = 1;}), [1 / 1.2, 1 / 1.2]);
  const rubberT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#26272a'; q.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) {q.fillStyle = rn() < .7 ? '#4a4c52' : '#3a6a9a'; q.fillRect(rn() * w, rn() * h, 1.5, 1.5);} q.fillStyle = '#151618'; q.fillRect(0, 0, w, 2); q.fillRect(0, 0, 2, h);}));
  const beltT = tex(cvs(64, 64, (q, w, h) => {q.fillStyle = '#1b1c1f'; q.fillRect(0, 0, w, h); q.fillStyle = '#2c2e33'; for (let y = 0; y < h; y += 8) q.fillRect(0, y, w, 3);}), [1, 3]);
  const neon = (txt, col, w = 512, h = 128, font = 'bold 84px "Arial Black",Impact,sans-serif') => {const c = cvs(w, h, q => {q.clearRect(0, 0, w, h); q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = col; q.shadowBlur = 22; q.strokeStyle = col; q.lineWidth = 6; q.strokeText(txt, w / 2, h / 2); q.shadowBlur = 8; q.fillStyle = '#fff'; q.fillText(txt, w / 2, h / 2);}); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;};
  const neonM = t => M({map: t, transparent: true, depthWrite: false, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.5, roughness: 1}, false);
  const acM = M({color: '#24222c', roughness: .95, emissive: '#0c0b12', emissiveIntensity: .25});           // 电竞房深灰吸音板
  const kAcM = M({color: '#5a3a7a', roughness: .95, emissive: '#2a1440', emissiveIntensity: .7});   // 第二轮：KTV 调亮         // KTV 紫色软包
  const eCeilM = M({color: '#16161c', roughness: .9, side: DS}, false);
  const starM = M({color: '#0b0c18', emissive: '#ffffff', emissiveMap: starT, emissiveIntensity: 1, roughness: 1, side: DS}, false);
  const eCarpM = M({map: eCarpT, roughness: 1, emissive: '#0c0c14', emissiveIntensity: .3}, false);
  const kCarpM = M({map: kCarpT, color: '#c8b8e0', roughness: 1, emissive: '#2a1838', emissiveIntensity: .6}, false);
  const cedarM = M({map: cedarT, roughness: .8, emissive: '#3a2414', emissiveIntensity: .22});
  const cedarCM = M({map: cedarT, roughness: .8, emissive: '#3a2414', emissiveIntensity: .22, side: DS}, false);
  const rubberM = M({map: rubberT, roughness: 1, emissive: '#101012', emissiveIntensity: .2}, false);
  const beltM = M({map: beltT, roughness: 1}, false);
  const rgbM = M({color: '#111111', emissive: '#ff3bd4', emissiveIntensity: 1.8}, false), rgbM2 = M({color: '#111111', emissive: '#3bd4ff', emissiveIntensity: 1.8}, false);
  const chairRM = M({color: '#c0262e', roughness: .55, emissive: '#300808', emissiveIntensity: .3});
  const kSofaM = M({color: '#7a3c94', roughness: .9, emissive: '#2a1238', emissiveIntensity: .6});
  for (const m of [kSofaM, chairRM]) m.userData.soft = true;
  const feltM = M({color: '#1f7a4e', roughness: 1, emissive: '#06240f', emissiveIntensity: .35});
  const hongmuM = M({color: '#5b2a1c', roughness: .4, emissive: '#1a0a06', emissiveIntensity: .15});    // 红木
  const lanternM = M({color: '#d8261e', emissive: '#ff3a20', emissiveIntensity: .9, roughness: .6}, false);
  const blueM = M({color: '#2a5fb0', roughness: .3, emissive: '#0a1a3a', emissiveIntensity: .3});
  const bandM = M({color: '#3a3632', roughness: .45, side: DS}, false);
  const tmScrM = M({color: '#05121a', emissive: '#3fd0ff', emissiveIntensity: 1}, false);
  const mirror = (w,h,ry,x,y,z) => homeMirror(ctx,G,x,U+y,z,ry,w,h);
  const blindM = M({map: tex(cvs(64, 64, (q, w, h) => {q.fillStyle = '#2a2830'; q.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) {q.fillStyle = `rgba(255,255,255,${.02 + rn() * .04})`; q.fillRect(x, 0, 2, h);}}), [3, 1]), roughness: 1, side: DS, emissive: '#0c0b10', emissiveIntensity: .3});
  const clothC = ['#ece6da', '#2b3a55', '#b9a27e', '#6f7f6a', '#d9d4cc', '#8a2f2f', '#1d1d20', '#c7b9a6', '#5d6f8a'].map(c => M({color: c, roughness: .95}));
  const matC = ['#6fb7a8', '#e08a6a', '#8a7fd0'].map(c => M({color: c, roughness: .9}, false));
  // 门口的铜牌（一张贴图里一行一个房间名）
  const SIGNS = ['桑拿房', '衣帽间', 'K T V', '电竞房', '台球 · 博饼', '客 房', '健身房'];
  const signT = tex(cvs(512, 64 * SIGNS.length, (q, w) => {SIGNS.forEach((s, i) => {q.fillStyle = '#2b2a28'; q.fillRect(0, i * 64, w, 64); q.strokeStyle = '#c9a35a'; q.lineWidth = 4; q.strokeRect(4, i * 64 + 4, w - 8, 56); q.fillStyle = '#e3c27a'; q.font = 'bold 40px "KaiTi","STKaiti","Microsoft YaHei",serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(s, w / 2, i * 64 + 34);});}));
  signT.wrapS = signT.wrapT = THREE.ClampToEdgeWrapping;
  const signM = M({map: signT, roughness: .4, metalness: .3, emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: .35}, false);
  const sign = (i, x, z, rotY) => {const g = new THREE.PlaneGeometry(1.1, .28).rotateY(rotY).translate(x, U + 2.98, z), uv = g.attributes.uv, n = SIGNS.length; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1) / n + uv.getY(k) / n); add(g, signM);};

  // =================== 楼板、落地玻璃、天花 ===================
  const NZ = -8, SZW = 8, DV = 6.5, SV = -12.5;
  const RM = {                                                // 各房间地板范围
    sauna: [-ht, -hs, SV - .1, NZ - .1], closet: [SV + .1, -hs, -DV - .1, NZ - .1], ktv: [-DV + .1, -hs, DV - .1, NZ - .1], esp: [DV + .1, -hs, ht, NZ - .1],
    pool: [-ht, SZW + .1, -DV - .1, hs], guest: [-DV + .1, SZW + .1, DV - .1, hs], gym: [DV + .1, SZW + .1, ht, hs]};
  const RP = {}; for (const k in RM) RP[k] = room(...RM[k]);
  {const sh = shapeOf(ring(0)); sh.holes.push(shapeOf(PIE, THREE.Path)); for (const k in RP) sh.holes.push(shapeOf(RP[k], THREE.Path));
    add(new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, U + .006, 0), floorM);
    flo(RP.sauna, cedarM); flo(RP.closet, woodFloorM); flo(RP.ktv, kCarpM); flo(RP.esp, eCarpM); flo(RP.pool, woodFloorM); flo(RP.guest, woodFloorM); flo(RP.gym, rubberM);}
  {const gm = new THREE.Mesh(strip(ring(.05, 12), U, UC, 1.6), glassM); gm.renderOrder = 2; G.add(gm);
    const pz = ring(.28, 12); for (let k = 0; k < pz.length; k++) {const [ax, az] = pz[k], [bx2, bz2] = pz[(k + 1) % pz.length], l = Math.hypot(bx2 - ax, bz2 - az), a = Math.atan2(bz2 - az, bx2 - ax);
      add(new THREE.BoxGeometry(l + .02, .12, .34).rotateY(-a).translate((ax + bx2) / 2, U + .06, (az + bz2) / 2), darkStoneM);}
    add(strip(ring(0, 12), HH, U, 1.2), bandM); add(strip(ring(0, 12), UC, UC + .3, 1.2), bandM);       // 楼板外沿
    add(strip(PIE, HH - .02, U + .01, 1.2), bandM);                                                    // 楼梯洞口一圈
    ceil(ring(0), ceilM, HU - .02);
    const so = new THREE.Shape(ring(0).map(([x, z]) => new THREE.Vector2(x, z))); so.holes.push(new THREE.Path(ring(1.4).map(([x, z]) => new THREE.Vector2(x, z))));
    add(new THREE.ShapeGeometry(so).rotateX(PI / 2).translate(0, UC - .38, 0), veneerM); add(strip(ring(1.4), UC - .38, UC, 1.2), veneerM); add(strip(ring(1.42), UC - .44, UC - .38, 50), coveM);}

  // =================== 隔墙、核心筒、电梯厅 ===================
  const wseg = (x0, x1, z0, z1, m = wallM) => {bx(x0, x1, 0, HU, z0, z1, m); bx(x0 - .02, x1 + .02, 0, .1, z0 - .02, z1 + .02, brassM); blk(x0 - .15, x1 + .15, z0 - .15, z1 + .15);};
  const DH = 2.7;
  function wallZ(z, x0, x1, gaps = []) {let a = x0; for (const [g0, g1] of [...gaps, [x1, x1]]) {if (g0 > a + .05) wseg(a, g0, z - .1, z + .1); if (g1 > g0) bx(g0, g1, DH, HU, z - .1, z + .1, wallM); a = g1;}}
  function wallX(x, z0, z1, gaps = []) {let a = z0; for (const [g0, g1] of [...gaps, [z1, z1]]) {if (g0 > a + .05) wseg(x - .1, x + .1, a, g0); if (g1 > g0) bx(x - .1, x + .1, DH, HU, g0, g1, wallM); a = g1;}}
  const linZ = (z, x0, x1, s, m, gaps = [], top = HU) => {const z0 = s < 0 ? z - .13 : z + .1, z1 = s < 0 ? z - .1 : z + .13; let a = x0; for (const [g0, g1] of [...gaps, [x1, x1]]) {if (g0 > a) bx(a, g0, 0, top, z0, z1, m); if (g1 > g0 && top > DH) bx(g0, g1, DH, top, z0, z1, m); a = g1;}};
  const linX = (x, z0, z1, s, m, top = HU) => bx(s < 0 ? x - .13 : x + .1, s < 0 ? x - .1 : x + .13, 0, top, z0, z1, m);
  const eN = xE(NZ) - .3, eS = xE(SZW) - .3;
  const gSa = [-16.6, -15.2], gCl = [-10.6, -9], gKt = [4.4, 5.8], gEs = [9, 10.6], gPo = [-10.6, -9], gGu = [-.8, .8], gGy = [9, 10.6];
  wallZ(NZ, -eN, eN, [gSa, gCl, gKt, gEs]); wallZ(SZW, -eS, eS, [gPo, gGu, gGy]);
  wallX(SV, -zE(SV) + .3, NZ); wallX(-DV, -hs + .3, NZ); wallX(DV, -hs + .3, NZ); wallX(-DV, SZW, hs - .3); wallX(DV, SZW, hs - .3);
  // 门头铜牌
  sign(0, -15.9, NZ + .11, 0); sign(1, -9.8, NZ + .11, 0); sign(2, 5.1, NZ + .11, 0); sign(3, 9.8, NZ + .11, 0);
  sign(4, -9.8, SZW - .11, PI); sign(5, 0, SZW - .11, PI); sign(6, 9.8, SZW - .11, PI);
  // 核心筒接着往上，电梯门照一楼的做
  bx(-CX, CX, 0, HU, CZ0, CZ1, veneerM); blk(-CX - .15, CX + .15, CZ0 - .15, CZ1 + .15);
  bx(-1.55, 1.55, 0, 3.2, CZ1, CZ1 + .14, brassM); bx(-1.15, -.02, .02, 2.9, CZ1 + .14, CZ1 + .19, steelM); bx(.02, 1.15, .02, 2.9, CZ1 + .14, CZ1 + .19, steelM);
  bx(1.68, 1.84, 1.15, 1.45, CZ1, CZ1 + .06, brassM); bx(1.72, 1.8, 1.22, 1.3, CZ1 + .06, CZ1 + .08, downM); bx(-.5, .5, 3.3, 3.58, CZ1 + .14, CZ1 + .17, darkM);
  K.picture(-CX - .02, -1, -PI / 2, 3.2, 2.0, U + 2.1, 0);       // 西厅核心筒上挂一幅金箔圆

  // =================== 旋转楼梯（一楼西厅 ↔ 二楼）===================
  const hAt = th => th / TOT * U0, NS = 30;
  for (let i = 0; i < NS; i++) {const t0 = i / NS * TOT, t1 = (i + 1) / NS * TOT + .02, y = (i + .5) / NS * U0 + .04, pts = [];
    for (let k = 0; k <= 4; k++) {const a = A0 + t0 + (t1 - t0) * k / 4; pts.push([SX + Math.cos(a) * SR1, SZ + Math.sin(a) * SR1]);}
    for (let k = 4; k >= 0; k--) {const a = A0 + t0 + (t1 - t0) * k / 4; pts.push([SX + Math.cos(a) * SR0, SZ + Math.sin(a) * SR0]);}
    add(new THREE.ExtrudeGeometry(shapeOf(pts), {depth: .07, bevelEnabled: false}).rotateX(-PI / 2).translate(0, y - .07, 0), marbleM);
    const am = A0 + (t0 + t1) / 2; add(new THREE.BoxGeometry(.06, .3, .1).rotateY(-am).translate(SX + Math.cos(am) * (SR1 - .06), y - .2, SZ + Math.sin(am) * (SR1 - .06)), steelM);}
  cyl(SX, SZ, SR0, SR0, 0, U0 + 1.05, steelM, 20);
  {const th0 = 1.05, pos = [], uv = [], rp = [], r = SR1 - .03;
    for (let i = 0; i < 60; i++) {const ta = th0 + (TOT - th0) * i / 60, tb = th0 + (TOT - th0) * (i + 1) / 60, ya = hAt(ta) + .05, yb = hAt(tb) + .05;
      const ax = SX + Math.cos(A0 + ta) * r, az = SZ + Math.sin(A0 + ta) * r, bx2 = SX + Math.cos(A0 + tb) * r, bz2 = SZ + Math.sin(A0 + tb) * r;
      pos.push(ax, ya, az, bx2, yb, bz2, bx2, yb + .92, bz2, ax, ya, az, bx2, yb + .92, bz2, ax, ya + .92, az); for (let k = 0; k < 6; k++) uv.push(0, 0);}
    for (let i = 0; i <= 40; i++) {const t = th0 + (TOT - th0) * i / 40; rp.push(new THREE.Vector3(SX + Math.cos(A0 + t) * r, hAt(t) + .98, SZ + Math.sin(A0 + t) * r));}
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.computeVertexNormals(); add(gg, clearM);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 120, .025, 6), brassM);
    // 二楼洞口的玻璃栏杆：从平台边那条半径起，绕洞口一圈，留出楼梯口
    const L = .7, rl = []; for (let k = 0; k <= 4; k++) {const rr = SR0 + .1 + (HOLE - .02 - SR0 - .1) * k / 4; rl.push([SX + Math.cos(L) * rr, SZ + Math.sin(L) * rr]);}
    for (let k = 1; k <= 30; k++) {const a = L + (TAU - .6 - L) * k / 30; rl.push([SX + Math.cos(a) * (HOLE - .02), SZ + Math.sin(a) * (HOLE - .02)]);}
    add(strip(rl, U, U + 1, 1, false), clearM); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rl.map(([x, z]) => new THREE.Vector3(x, U + 1, z))), 60, .025, 6), brassM);}

  // =================== 电竞房（东北角）===================
  const ZS = [-10.6, -12.9, -15.2, -17.5];
  const seats = stations(hs);
  // 四台电脑各一块屏（各自的游戏桌面）；墙上大屏同步正在玩 / 最近玩的那台（pcI）
  const ARC = makePCs(ZS.length, 640, 360), PCS = ARC.pcs, racer = ARC.games[0];
  ARC.onScore = (id, sc, goal) => {ctx.emit && ctx.emit('pcscore', {id, sc, goal});};   // 打完一局报分：电竞房每日委托（game.js）听这个
  const pcTex = PCS.map(p => {const t = new THREE.CanvasTexture(p.canvas); t.colorSpace = THREE.SRGBColorSpace; return t;});
  const pcMat = pcTex.map(t => M({color: '#000000', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1, roughness: .3}, false));
  const wallCv = document.createElement('canvas'); wallCv.width = 640; wallCv.height = 360; const wallG = wallCv.getContext('2d'), racerT = new THREE.CanvasTexture(wallCv); racerT.colorSpace = THREE.SRGBColorSpace;
  const racerM = M({color: '#000000', emissive: '#ffffff', emissiveMap: racerT, emissiveIntensity: 1, roughness: .3}, false);   // 墙上大屏
  let pcI = 0; const pcAcc = PCS.map(() => 0);
  const deskT = tex(cvs(256, 144, (q, w, h) => {const gr = q.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#1c2a6a'); gr.addColorStop(1, '#6a1c5a'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
    q.fillStyle = 'rgba(255,255,255,.85)'; q.font = 'bold 22px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText('鹭岛电竞', w / 2, 62); q.font = '12px "Microsoft YaHei",sans-serif'; q.fillText('正在更新… 63%', w / 2, 88);
    q.fillStyle = 'rgba(255,255,255,.25)'; q.fillRect(60, 98, 136, 6); q.fillStyle = '#3bd4ff'; q.fillRect(60, 98, 86, 6); q.fillStyle = 'rgba(0,0,0,.5)'; q.fillRect(0, h - 14, w, 14);}));
  const deskScrM = M({color: '#000000', emissive: '#ffffff', emissiveMap: deskT, emissiveIntensity: .9}, false);
  {const [x0, z0, x1, z1] = RM.esp; linX(DV, -hs + .3, NZ, 1, acM); linZ(NZ, DV, eN, -1, acM, [gEs]);
    ceil(RP.esp, eCeilM, HU - .03);
    if (skyHome) {
      for (const [j,{x,z}] of seats.entries()) {
        // 屏幕仍是会动的原生游戏画布，和桌下横梁、窗景椅共用坐标。
        pl(.76, .4275, 0, x-.084, 1.042, z-.236, pcMat[j]);
        blk(x-1, x+1, z-.485, z+.465);
        blk(x-.395, x+.395, z+.709, z+1.46);
      }
    } else ZS.forEach((z, k) => {
      bx(6.62, 7.55, .74, .78, z - .95, z + .95, blackM); bx(7.5, 7.56, .7, .74, z - .95, z + .95, k % 2 ? rgbM2 : rgbM);
      for (const dz of [-.88, .88]) bx(6.66, 7.46, 0, .74, z + dz - .03, z + dz + .03, darkM);
      bx(6.76, 6.84, .78, .98, z - .06, z + .06, darkM); bx(6.79, 6.85, .92, 1.56, z - .56, z + .56, blackM);
      pl(1.04, .56, PI / 2, 6.855, 1.24, z, pcMat[k]);
      bx(7.02, 7.2, .78, .8, z - .28, z + .2, darkM); bx(7.02, 7.2, .78, .783, z - .29, z + .21, k % 2 ? rgbM : rgbM2); bx(6.98, 7.3, .78, .783, z + .22, z + .58, darkM); bx(7.29, 7.3, .78, .786, z + .22, z + .58, k % 2 ? rgbM2 : rgbM);
      add(new THREE.TorusGeometry(.085, .014, 6, 16, PI).rotateY(PI / 2).translate(7.32, U + .99, z - .72), blackM); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.045, .045, .04, 14).rotateX(PI / 2).translate(7.32, U + .91, z - .72 + s * .085), k % 2 ? rgbM : rgbM2);
      cy(7.32, z - .72, .05, .06, 0.78, .8, darkM, 10); cy(7.32, z - .72, .008, .008, .8, 1.0, steelM, 6);
      sp(7.1, .8, z + .38, .035, darkM, 1, .5, 1.4, 0);
      bx(6.7, 7.22, .78, 1.32, z + .58, z + .86, blackM); pl(.24, .46, PI / 2, 7.225, 1.05, z + .72, k % 2 ? rgbM : rgbM2);
      add(new THREE.TorusGeometry(.08, .012, 4, 16).rotateY(PI / 2).translate(7.23, U + 1.15, z + .72), steelM);
      bx(7.9, 8.5, .42, .52, z - .3, z + .3, chairRM); bx(8.5, 8.62, .52, 1.38, z - .28, z + .28, chairRM); for (const s of [-1, 1]) bx(8.48, 8.66, .6, 1.32, z + s * .27 - .03, z + s * .27 + .03, blackM);
      bx(8.5, 8.62, 1.38, 1.44, z - .15, z + .15, blackM); cy(8.2, z, .035, .035, .09, .42, steelM, 8); bx(7.92, 8.48, .05, .09, z - .04, z + .04, darkM); bx(8.16, 8.24, .05, .09, z - .28, z + .28, darkM);
      blk(6.5, 7.6, z - 1, z + 1); blk(7.85, 8.7, z - .35, z + .35);});
    bx(10.6, 15.4, .78, 3.5, NZ - .18, NZ - .13, blackM); pl(4.6, 2.59, PI, 13, 2.14, NZ - .185, racerM);   // 墙上大屏：同步正在玩的那台电脑
    pl(3.4, .85, PI / 2, DV + .15, 2.75, -14.05, neonM(neon('GAME ON', '#ff3bd4')));
    bx(11, 15, .12, .45, -12.6, -11.75, kSofaM); bx(11, 15, .45, .98, -12.85, -12.58, kSofaM); bx(10.75, 11, .12, .72, -12.85, -11.75, kSofaM); bx(15, 15.25, .12, .72, -12.85, -11.75, kSofaM); bx(10.8, 15.2, 0, .12, -12.8, -11.8, darkM);
    for (const x of [11.8, 13, 14.2]) bx(x - .3, x + .3, .45, .78, -12.56, -12.42, x === 13 ? rgbM : linenM);
    blk(10.7, 15.3, -12.95, -11.65);
    bx(12, 14, .36, .41, -11.1, -10.5, blackM); bx(12.04, 13.96, .33, .36, -11.06, -10.54, rgbM2); bx(12.1, 13.9, 0, .33, -11, -10.6, darkM); blk(11.9, 14.1, -11.2, -10.4);
    for (const [x, z] of [[12.5, -10.8], [13.4, -10.75]]) {cy(x, z, .033, .033, .41, .56, x > 13 ? redM : greenM, 10);}
    bx(12.7, 13.3, .41, .44, -10.95, -10.7, darkM);   // 手柄
    const rr = .62, ap = rr * Math.cos(PI / 6) * 2 + .08;                                  // 天花六边形灯组
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [.5, 1], [-.5, 1], [.5, -1], [-.5, -1], [1.5, 1], [-1.5, -1]]) {const x = 13.2 + i * ap, z = -16 + j * ap * Math.sin(PI / 3);
      if (!inRR(x, z, 1.2)) continue; add(new THREE.TorusGeometry(rr, .035, 4, 6).rotateZ(PI / 6).rotateX(PI / 2).translate(x, UC - .08, z), (i + j) % 2 ? rgbM2 : rgbM);}
    bx(DV + .14, DV + .18, 0, .05, -hs + 1.2, NZ - .4, rgbM); bx(DV + .3, eN - .3, 0, .05, NZ - .17, NZ - .13, rgbM2);
    // 奖杯柜
    bx(16.2, 17.6, 0, 1.0, NZ - .62, NZ - .14, blackM); bx(16.2, 17.6, 1.0, 1.02, NZ - .62, NZ - .14, rgbM);
    for (let k = 0; k < 3; k++) {const x = 16.5 + k * .4; cy(x, NZ - .38, .06, .08, 1.02, 1.1, brassM, 10); cy(x, NZ - .38, .02, .02, 1.1, 1.22, brassM, 6); sp(x, 1.3, NZ - .38, .08 - k * .01, brassM, 1.2, 1, 1.2, 1);}
    blk(16.1, 17.7, NZ - .7, NZ);}

  {const r = ring(.35, 12), m = .35;
    if(!skyHome)add(strip([[DV + .2, -(hs - m)], ...r.slice(39, 52), [ht - m, NZ - .3]], U + .02, UC - .44, 1.5, false), blindM);                     // 电竞房：遮光卷帘放下来
    add(strip([[-DV + .15, -(hs - m)], [DV - .15, -(hs - m)]], U + .02, UC - .44, 1.5, false), blindM);                               // KTV
    for (const [a, b] of [[DV + .2, ht - R], [-DV + .15, DV - .15]]) bx(a, b, HU - .5, HU - .4, -(hs - .45), -(hs - .25), darkM);}

  // =================== KTV（北侧中间）===================
  const KC = -.6, KZ = -15.55;
  const ktvC = document.createElement('canvas'); ktvC.width = 512; ktvC.height = 288; const kq = ktvC.getContext('2d');
  const ktvT = new THREE.CanvasTexture(ktvC); ktvT.colorSpace = THREE.SRGBColorSpace;
  const ktvM = M({color: '#000000', emissive: '#ffffff', emissiveMap: ktvT, emissiveIntensity: 1}, false);
  const disco = new THREE.Mesh(new THREE.IcosahedronGeometry(.32, 1), new THREE.MeshStandardMaterial({color: '#e8eef5', metalness: 1, roughness: .08, flatShading: true, emissive: '#30343a', emissiveIntensity: .6}));
  const dots = new THREE.Group(), dotM = [], beams = new THREE.Group();   // 唱歌时迪斯科球打出八道彩色光柱
  {linZ(NZ, -DV, DV, -1, kAcM, [gKt]); linX(-DV, -hs + .3, NZ, 1, kAcM); linX(DV, -hs + .3, NZ, -1, kAcM);
    ceil(RP.ktv, starM, HU - .03);
    bx(KC - 3.05, KC + 3.05, .5, 3.85, NZ - .18, NZ - .13, blackM); pl(5.8, 3.26, PI, KC, 2.17, NZ - .185, ktvM);   // 第二轮：大屏放大到 5.8 米宽
    for (const s of [-1, 1]) {const x = KC + s * 2.95; bx(x - .33, x + .33, 0, 1.9, NZ - .75, NZ - .13, blackM); add(new THREE.CircleGeometry(.2, 20).rotateY(PI).translate(x, U + 1.4, NZ - .76), steelM); add(new THREE.CircleGeometry(.14, 20).rotateY(PI).translate(x, U + .7, NZ - .76), steelM); blk(x - .4, x + .4, NZ - .85, NZ);}
    bx(KC - 3.6, KC + 3.6, .12, .45, -16.1, -15.15, kSofaM); bx(KC - 3.6, KC + 3.6, .45, 1.02, -16.38, -16.08, kSofaM); bx(KC - 3.6, KC + 3.6, 0, .12, -16.1, -15.2, darkM);
    for (const s of [-1, 1]) {const x0 = KC + s * 3.6, x1 = KC + s * 4.5, x2 = KC + s * 4.75; bx(Math.min(x0, x1), Math.max(x0, x1), .12, .45, -16.38, -12.2, kSofaM); bx(Math.min(x1, x2), Math.max(x1, x2), .45, 1.02, -16.38, -12.2, kSofaM); blk(Math.min(x0, x2) - .1, Math.max(x0, x2) + .1, -16.5, -12.1);}
    for (let k = -3; k <= 3; k++) if (k) bx(KC + k * 1 - .28, KC + k * 1 + .28, .45, .8, -16.06, -15.92, k % 2 ? linenM : camelM);
    blk(KC - 4.8, KC + 4.8, -16.5, -15.05);
    bx(KC - 2, KC + 2, .36, .42, -14.3, -13, blackM); bx(KC - 1.96, KC + 1.96, .33, .36, -14.26, -13.04, rgbM); bx(KC - 1.9, KC + 1.9, 0, .33, -14.2, -13.1, darkM); blk(KC - 2.1, KC + 2.1, -14.4, -12.9);
    for (const dx of [-.5, .4]) {cy(KC + dx, -13.5, .028, .02, .42, .6, darkM, 8); sp(KC + dx, .64, -13.5, .05, steelM, 1, 1, 1, 1);}
    cy(KC + 1.2, -13.6, .3, .24, .42, .48, whiteM, 20); for (let k = 0; k < 6; k++) sp(KC + 1.1 + (k % 3) * .1, .52, -13.68 + (k > 2 ? .14 : 0), .05, [orangeM, redM, greenM][k % 3], 1, 1, 1, 0);
    for (const dx of [-1.3, -1.1]) cy(KC + dx, -13.4, .035, .03, .42, .56, juiceM, 8);
    disco.position.set(KC, U + HU - .9, -12.6); G.add(disco); cy(KC, -12.6, .006, .006, HU - .58, HU, steelM, 3);
    for (let k = 0; k < 12; k++) {const m = new THREE.MeshBasicMaterial({color: new THREE.Color().setHSL(k / 12, 1, .6), transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false}); dotM.push(m);
      const d = new THREE.Mesh(new THREE.CircleGeometry(.16 + (k % 3) * .05, 16).rotateX(-PI / 2), m); d.position.y = U + .02; dots.add(d);}
    G.add(dots);
    for (let k = 0; k < 8; k++) {const m = new THREE.MeshBasicMaterial({color: new THREE.Color().setHSL(k / 8, 1, .6), transparent: true, opacity: .085, blending: THREE.AdditiveBlending, depthWrite: false, side: DS});
      const c = new THREE.Mesh(new THREE.ConeGeometry(.5, 3.8, 14, 1, true).translate(0, -1.9, 0), m); c.rotation.set(.8 + (k % 2) * .25, k / 8 * TAU, 0, 'YXZ'); beams.add(c);}
    beams.position.copy(disco.position); beams.visible = false; G.add(beams);}

  // =================== 衣帽间（西北，KTV 隔壁）===================
  {const z0 = -21.6, z1 = -9;
    bx(-6.64, -6.6, .1, 2.9, z0, z1, coveM); bx(-7.26, -6.6, 2.9, 3.02, z0, z1, walnutM); bx(-7.26, -6.6, 0, .12, z0, z1, walnutM);
    for (let z = z0; z <= z1 + .01; z += 1.26) bx(-7.26, -6.6, 0, 3.02, z - .025, z + .025, walnutM);
    for (const y of [.55, 1.05]) bx(-7.24, -6.64, y, y + .03, z0, z1, walnutM);
    bx(-6.96, -6.93, 2.28, 2.31, z0, z1, brassM);
    let ci = 0; for (let z = z0 + .12; z < z1 - .06; z += .075) {if (((z - z0) % 1.26) < .1) continue; const yb = 1.12 + rn() * .45, c = clothC[ci++ % clothC.length];
      add(new THREE.BoxGeometry(.4, 2.2 - yb, .04).rotateY((rn() - .5) * .25).translate(-6.93, U + (2.2 + yb) / 2, z), c); add(new THREE.BoxGeometry(.44, .05, .05).translate(-6.93, U + 2.19, z), c);   // 衣身 + 肩
      add(new THREE.TorusGeometry(.025, .004, 4, 8, PI * 1.3).translate(-6.93, U + 2.28, z), brassM);}
    for (let z = z0 + .2; z < z1 - .2; z += .42) {bx(-7.1, -6.75, 1.08, 1.08 + .06 + rn() * .12, z - .16, z + .16, clothC[(ci++) % clothC.length]); bx(-7.12, -6.8, .12, .22, z - .12, z + .06, clothC[(ci + 3) % clothC.length]);}
    pl(z1 - z0, 2.9, -PI / 2, -7.27, 1.5, (z0 + z1) / 2, clearM); blk(-7.4, -6.5, z0 - .1, z1 + .1);
    bx(-10.3, -8.9, 0, .86, -16.4, -13.6, walnutM); bx(-10.25, -8.95, .78, .8, -16.35, -13.65, velvetM); bx(-10.35, -8.85, .88, .9, -16.45, -13.55, clearM);
    for (let k = 0; k < 10; k++) {const x = -10 + (k % 2) * .5 + .05, z = -16.1 + Math.floor(k / 2) * .6; add(new THREE.TorusGeometry(.04, .008, 4, 14).rotateX(PI / 2).translate(x, U + .81, z), k % 3 ? brassM : steelM); sp(x, .81, z, .03, k % 3 ? brassM : steelM, 1, .25, 1, 0);}
    for (const [a, b] of [[-10.3, -16.4], [-8.9, -16.4], [-10.3, -13.6], [-8.9, -13.6]]) bx(a - .02, a + .02, .86, .9, b - .02, b + .02, brassM);
    blk(-10.45, -8.75, -16.55, -13.45);
    bx(-12.4, -12.385, .15, 2.55, -12.2, -10.8, brassM); mirror(1.3, 2.3, PI / 2, -12.38, 1.35, -11.5);
    bx(-12.4, -11.95, 0, .08, -21, -14, walnutM); bx(-12.42, -12.38, 0, 2.5, -21, -14, coveM);
    for (const y of [.5, 1.0, 1.5, 2.0]) {bx(-12.4, -11.95, y, y + .03, -21, -14, walnutM); for (let z = -20.7; z < -14.2; z += .7) {const c = clothC[(ci++) % clothC.length]; if (y < .9) bx(-12.3, -12.02, y + .03, y + .13, z - .14, z + .14, c); else bx(-12.32, -12.04, y + .03, y + .25 + rn() * .1, z - .16, z + .16, c);}}
    blk(-12.45, -11.85, -21.1, -13.9);
    cy(-9.6, -11.3, .45, .45, 0, .44, velvetM, 24); cy(-9.6, -11.3, .47, .47, 0, .04, brassM, 24); blk(-10.1, -9.1, -11.8, -10.8);
    disc(-9.6, -15, 2.4, U + .02, rugBedM, 48);}

  // =================== 桑拿房（西北角）===================
  {const top = 2.8; linX(SV, -zE(SV) + .3, NZ, -1, cedarM, top); linZ(NZ, -eN, SV, -1, cedarM, [gSa], top);
    ceil(RP.sauna, cedarCM, top);
    bx(-13.4, -12.65, 0, .9, -19, -9, cedarM); bx(-14.1, -13.4, 0, .45, -19, -9, cedarM);
    for (let z = -18.8; z < -9; z += .5) bx(-14.12, -12.63, .45, .46, z, z + .02, darkM);
    blk(-14.15, -12.5, -19.05, -8.95);
    bx(-17.2, -16.4, 0, .72, -12.4, -11.6, blackM); for (let k = 0; k < 12; k++) sp(-17.05 + (k % 4) * .17, .78 + Math.floor(k / 4) * .04, -12.25 + Math.floor(k / 4) * .22, .09, [darkStoneM, darkM][k % 2], 1, .7, 1, 0);
    bx(-17.4, -16.2, 0, .9, -12.62, -12.56, cedarM); bx(-17.4, -16.2, 0, .9, -11.44, -11.38, cedarM); blk(-17.5, -16.1, -12.7, -11.3);
    cy(-14.6, -9.5, .17, .14, 0, .32, cedarM, 14); cy(-14.6, -9.5, .175, .175, .2, .24, brassM, 14); add(new THREE.CylinderGeometry(.015, .015, .5, 6).rotateZ(.5).translate(-14.5, U + .45, -9.5), cedarM);
    cy(-12.9, -9.2, .05, .05, 1.6, 1.8, whiteM, 12);}

  // =================== 健身房（东南，朝海）===================
  const TMX = [10, 12.8], TMZ = 18.05;
  const belts = [];
  {linX(DV, SZW, hs - .3, 1, M({color: '#dcdad5', roughness: .7}), .3); mirror(7, 2.4, PI / 2, DV + .12, 1.45, 12.6);
    for (const x of TMX) {bx(x - .45, x + .45, 0, .16, TMZ - 1.05, TMZ + 1.05, darkM); const b = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1.9).rotateX(-PI / 2).translate(x, U + .165, TMZ), beltM); G.add(b); belts.push(b);
      for (const s of [-1, 1]) {cy(x + s * .42, TMZ + .95, .03, .03, .16, 1.25, steelM, 8); bx(x + s * .42 - .025, x + s * .42 + .025, .98, 1.03, TMZ + .1, TMZ + .95, darkM);}
      bx(x - .42, x + .42, 1.12, 1.42, TMZ + .9, TMZ + 1.08, blackM); pl(.5, .18, PI, x, 1.3, TMZ + .89, tmScrM);
      blk(x - .5, x + .5, TMZ - 1.1, TMZ + 1.15);}
    bx(6.7, 7.3, 0, .8, 9.8, 13.2, darkM); for (let k = 0; k < 7; k++) {const z = 10.1 + k * .45, r = .06 + k * .01; for (const y of [.45, .85]) {sp(7.0, y, z - .12, r, blackM, 1, 1, .6, 1); sp(7.0, y, z + .12, r, blackM, 1, 1, .6, 1); bx(6.97, 7.03, y - .015, y + .015, z - .12, z + .12, steelM);}}
    blk(6.6, 7.4, 9.7, 13.3);
    for (const [x, z, c] of [[13.6, 14.6, 0], [14.6, 14.6, 1], [15.6, 14.6, 2]]) bx(x - .32, x + .32, 0, .012, z - .95, z + .95, matC[c]);
    for (let k = 0; k < 4; k++) {const x = 7.8 + k * .45; sp(x, .16, 15.2, .14 + k * .02, blackM, 1, 1, 1, 1); add(new THREE.TorusGeometry(.08, .02, 6, 12, PI).translate(x, U + .32 + k * .02, 15.2), blackM);}
    bx(13.8, 15.6, .42, .5, 10.5, 10.95, blackM); for (const x of [14, 15.4]) bx(x - .04, x + .04, 0, .42, 10.6, 10.85, steelM); blk(13.7, 15.7, 10.4, 11.05);
    cy(17.4, 9.4, .16, .16, 0, 1.05, whiteM, 14); cy(17.4, 9.4, .14, .14, 1.05, 1.4, M({color: '#bfe6f5', transparent: true, opacity: .6}, false), 14); blk(17.1, 17.7, 9.1, 9.7);}
  const BAGX = 16.4, BAGZ = 12.4, bagG = new THREE.Group();
  {bagG.position.set(BAGX, U + HU, BAGZ); G.add(bagG); const L = HU - 1.35;
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, L - .55, 6).translate(0, -(L - .55) / 2, 0), steelM);
    const bag = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 1.1, 18).translate(0, -L, 0), redM), cap = new THREE.Mesh(new THREE.CylinderGeometry(.205, .205, .08, 18).translate(0, -L + .55, 0), blackM);
    bag.castShadow = true; bagG.add(ch, bag, cap); blk(BAGX - .35, BAGX + .35, BAGZ - .35, BAGZ + .35);}

  // =================== 台球 + 中秋博饼（西南，朝海）===================
  const PTX = -12.6, PTZ = 12.9, PW = .71, PLN = 1.27, BR = .034, BBX = -12.6, BBZ = 19.4;
  {bx(PTX - .86, PTX + .86, .66, .82, PTZ - 1.42, PTZ + 1.42, walnutM); bx(PTX - PW, PTX + PW, .82, .825, PTZ - PLN, PTZ + PLN, feltM);
    for (const s of [-1, 1]) {bx(PTX + s * PW - (s > 0 ? 0 : .06), PTX + s * PW + (s > 0 ? .06 : 0), .82, .87, PTZ - PLN, PTZ + PLN, feltM); bx(PTX - PW, PTX + PW, .82, .87, PTZ + s * PLN - (s > 0 ? 0 : .06), PTZ + s * PLN + (s > 0 ? .06 : 0), feltM);
      bx(PTX + s * .78 - .08, PTX + s * .78 + .08, .82, .89, PTZ - 1.42, PTZ + 1.42, walnutM); bx(PTX - .86, PTX + .86, .82, .89, PTZ + s * 1.34 - .08, PTZ + s * 1.34 + .08, walnutM);}
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]) {disc(PTX + a * (PW + .01), PTZ + b * (PLN + (b ? .01 : 0)), .065, U + .895, blackM, 14); cy(PTX + a * .62, PTZ + b * 1.15, .07, .05, 0, .66, walnutM, 10);}
    blk(PTX - .95, PTX + .95, PTZ - 1.5, PTZ + 1.5);
    bx(PTX - .05, PTX + .05, 1.95, 2.0, PTZ - 1.1, PTZ + 1.1, brassM); for (const dz of [-.8, 0, .8]) {cy(PTX, PTZ + dz, .1, .24, 1.78, 1.95, M({color: '#1f5a3a', roughness: .5, side: DS}), 18); disc(PTX, PTZ + dz, .2, U + 1.785, globeM, 18);}
    for (const dz of [-.9, .9]) cy(PTX, PTZ + dz, .006, .006, 2.0, HU, steelM, 3);
    bx(-16.4, -15.0, .9, .98, SZW + .1, SZW + .2, walnutM); bx(-16.4, -15.0, 1.9, 1.98, SZW + .1, SZW + .2, walnutM); for (let k = 0; k < 6; k++) cy(-16.25 + k * .25, SZW + .16, .012, .008, .25, 1.8, walnutM, 6);
    // 博饼：红木圆桌、大瓷碗、六颗骰子；墙边一柜会饼，头顶红灯笼
    cy(BBX, BBZ, .95, .95, .72, .78, hongmuM, 40); cy(BBX, BBZ, .2, .32, 0, .72, hongmuM, 16);
    add(new THREE.LatheGeometry([[0, 0], [.12, 0], [.22, .025], [.32, .08], [.36, .12], [.345, .12], [.31, .075], [.2, .035], [0, .03]].map(([x, y]) => new THREE.Vector2(x, y)), 32).translate(BBX, U + .78, BBZ), whiteM);   // 博饼的大海碗：口大、浅
    add(new THREE.TorusGeometry(.353, .012, 6, 40).rotateX(PI / 2).translate(BBX, U + .9, BBZ), blueM); add(new THREE.TorusGeometry(.27, .006, 4, 40).rotateX(PI / 2).translate(BBX, U + .845, BBZ), blueM);
    for (let k = 0; k < 6; k++) {const a = k / 6 * TAU + .3, x = BBX + Math.cos(a) * 1.35, z = BBZ + Math.sin(a) * 1.35; cy(x, z, .2, .2, .42, .46, hongmuM, 16); cy(x, z, .14, .16, 0, .42, hongmuM, 12);}
    blk(BBX - 1.6, BBX + 1.6, BBZ - 1.6, BBZ + 1.6);
    disc(BBX, BBZ, 2.1, U + .016, M({color: '#8a2a22', roughness: 1, emissive: '#2a0806', emissiveIntensity: .2}, false), 48);
    sp(BBX, 2.55, BBZ, .34, lanternM, 1, .82, 1); cy(BBX, BBZ, .14, .14, 2.8, 2.86, brassM, 16); cy(BBX, BBZ, .14, .14, 2.24, 2.3, brassM, 16); cy(BBX, BBZ, .006, .006, 2.86, HU, steelM, 3); cy(BBX, BBZ, .03, .01, 1.95, 2.24, lanternM, 8);
    bx(-7.1, -6.6, 0, .9, 17.2, 20.8, walnutM); for (let k = 0; k < 8; k++) {const z = 17.45 + (k % 4) * .85, y = .9 + Math.floor(k / 4) * .2; bx(-7.0, -6.68, y, y + .18, z - .3, z + .3, k % 2 ? redM : M({color: '#d9a13a', metalness: .4, roughness: .4}));}
    pl(2.4, .6, -PI / 2, -6.62, 2.1, 19, M({map: tex(cvs(512, 128, q => {q.fillStyle = '#b3261e'; q.fillRect(0, 0, 512, 128); q.strokeStyle = '#e8c46a'; q.lineWidth = 6; q.strokeRect(8, 8, 496, 112); q.fillStyle = '#ffd77a'; q.font = 'bold 70px "KaiTi","STKaiti",serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('中 秋 博 饼', 256, 68);})), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0, roughness: .6}));
    blk(-7.2, -6.5, 17.1, 20.9);}
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(BR, 12, 8), new THREE.MeshStandardMaterial({roughness: .15, metalness: .05}), 16);
  {const cols = ['#f8f6ef', '#f2c218', '#1f4fc0', '#d6281e', '#5a2a8a', '#f07a18', '#1f8a3a', '#8a1c1c', '#111111', '#f2d65a', '#6a8ae0', '#f06a5a', '#9a6ad0', '#f6aa60', '#5ac07a', '#c05a5a'];
    cols.forEach((c, i) => balls.setColorAt(i, new THREE.Color(c))); balls.castShadow = true; G.add(balls);}
  const dieAtlas = tex(cvs(384, 64, q => {const P = {1: [[.5, .5]], 2: [[.28, .28], [.72, .72]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.28, .28], [.72, .28], [.28, .72], [.72, .72]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.28, .22], [.72, .22], [.28, .5], [.72, .5], [.28, .78], [.72, .78]]};
    for (let v = 1; v <= 6; v++) {const x0 = (v - 1) * 64; q.fillStyle = '#f6f2e8'; q.fillRect(x0, 0, 64, 64); q.fillStyle = v === 1 || v === 4 ? '#c8160e' : '#0c0c0c'; for (const [a, b] of P[v]) {q.beginPath(); q.arc(x0 + a * 64, b * 64, v === 1 ? 15 : 8.5, 0, 7); q.fill();}}}));
  dieAtlas.wrapS = dieAtlas.wrapT = THREE.ClampToEdgeWrapping;
  const FACEV = [2, 5, 1, 6, 3, 4];                                // BoxGeometry 六个面（+x −x +y −y +z −z）各是几点；对面加起来是 7
  const dieG = new THREE.BoxGeometry(.056, .056, .056); {const uv = dieG.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (FACEV[Math.floor(i / 4)] - 1 + uv.getX(i)) / 6);}
  const dice = new THREE.InstancedMesh(dieG, new THREE.MeshStandardMaterial({map: dieAtlas, roughness: .35, emissive: '#ffffff', emissiveMap: dieAtlas, emissiveIntensity: .06}), 6); dice.castShadow = true; G.add(dice);
  const UPQ = {1: new THREE.Quaternion(), 6: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI), 2: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), PI / 2),
    5: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -PI / 2), 3: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -PI / 2), 4: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI / 2)};

  // =================== 客房（南侧中间，朝海）===================
  const gLampM = M({color: '#fff6e4', emissive: '#ffd79a', emissiveIntensity: 1.2, roughness: .3}, false);
  const lamp2 = (x, y, z) => {cy(x, z, .1, .14, y, y + .4, brassM, 14); cy(x, z, .2, .26, y + .4, y + .7, linenM, 20); disc(x, z, .19, U + y + .41, gLampM, 16); sp(x, y + .5, z, .06, gLampM, 1, 1, 1, 1);};
  {bx(-6.4, -6.22, 0, 1.6, 13.5, 16.5, tuftM); bx(-6.42, -6.2, 1.6, 1.66, 13.48, 16.52, brassM);
    bx(-6.22, -4.0, 0, .3, 13.95, 16.05, walnutM); bx(-6.18, -4.04, .3, .56, 14, 16, linenM); bx(-5.2, -3.98, .56, .62, 13.94, 16.06, duvetM); bx(-4.6, -4.2, .62, .65, 13.93, 16.07, velvetM);
    for (const s of [-.5, .5]) bx(-6.1, -5.65, .56, .78, 15 + s - .38, 15 + s + .38, whiteM);
    for (const s of [-1, 1]) {const z = 15 + s * 1.85; bx(-6.3, -5.8, 0, .55, z - .26, z + .26, walnutM); bx(-6.3, -5.8, .55, .58, z - .26, z + .26, marbleM); lamp2(-6.05, .58, z);}
    blk(-6.5, -3.9, 13.4, 16.6); disc(-3.6, 15, 2.6, U + .02, rugBedM, 48);
    bx(2.6, 4.6, .72, .76, 20.6, 21.3, walnutM); for (const x of [2.7, 4.5]) bx(x - .04, x + .04, 0, .72, 20.65, 21.25, brassM); blk(2.5, 4.7, 20.5, 21.4); K.lamp(4.2, U + .76, 20.95); K.books(3.2, U + .76, 20.95, 3);
    bx(3.3, 3.9, .1, .46, 19.6, 20.2, camelM); bx(3.3, 3.9, .46, .95, 19.5, 19.62, camelM); blk(3.2, 4.0, 19.4, 20.3);
    K.picture(3.5, SZW + .12, 0, 2.2, 1.4, U + 1.9, 1);
    bx(5.8, 6.4, 0, 2.6, 10.2, 13.2, walnutM); for (const z of [10.95, 12.45]) bx(5.77, 5.8, 1.0, 1.5, z - .02, z + .02, brassM); blk(5.7, 6.5, 10.1, 13.3);}   // 衣柜靠东墙，别挡海景
  // 精修·客房：床头整面软包墙（铜收边）、上面一排线框到天花、两盏壁灯、床头上方一幅长画；床尾凳、床头柜上一瓶花、窗边两盆树
  {const wx = -6.42, z0 = 12.4, z1 = 17.6;
    bx(wx, wx + .1, 0, 2.3, z0, z1, tuftM); for (const z of [z0, z1]) bx(wx - .01, wx + .13, 0, 2.34, z - .03, z + .03, brassM); bx(wx - .01, wx + .14, 2.3, 2.36, z0 - .03, z1 + .03, brassM);
    K.frames('x', wx + .1, 1, z0, z1, U + 2.42, U + HU - .2, 3);
    for (const z of [13.0, 17.0]) K.sconce('x', wx + .1, 1, z, U + 1.55);
    K.picture(wx + .16, 15, PI / 2, 2.6, .8, U + 2.0, 0);
    bx(-3.9, -3.5, .1, .46, 14.0, 16.0, velvetM); for (const z of [14.1, 15.9]) for (const x of [-3.85, -3.55]) cy(x, z, .02, .02, 0, .1, brassM, 6); blk(-3.95, -3.45, 13.95, 16.05);
    cy(-6.05, 13.15, .05, .04, .58, .78, whiteM, 12); for (let k = 0; k < 3; k++) sp(-6.05 + Math.cos(k * 2.1) * .05, .86, 13.15 + Math.sin(k * 2.1) * .05, .05, k ? whiteM : redM, 1, .8, 1, 1);
    for (const [x, z] of [[-6.0, 19.6], [5.4, 19.4]]) {cy(x, z, .3, .24, 0, .6, whiteM, 16); sp(x, 1.25, z, .55, greenM, 1, 1.3, 1); sp(x + .2, 1.7, z - .1, .35, greenM); blk(x - .4, x + .4, z - .4, z + .4);}}
  // 精修·KTV：两侧墙一格格紫色软包吸音板，格缝里嵌粉、青两色灯条（只在 KTV 里，墙面在 x = ±(DV − 0.1)）
  {const kp = M({color: '#5a3478', roughness: .95, emissive: '#1e0c30', emissiveIntensity: .35});
    for (const [wx, d] of [[-DV + .1, 1], [DV - .1, -1]]) {
      for (let z = -hs + 1.2, k = 0; z < NZ - 1.4; z += 1.25, k++) {const x0 = Math.min(wx, wx + d * .08), x1 = Math.max(wx, wx + d * .08);
        bx(x0, x1, .45, 2.75, z, z + 1.05, kp);
        const xs = Math.min(wx, wx + d * .03), xe = Math.max(wx, wx + d * .03); bx(xs, xe, .45, 2.75, z + 1.09, z + 1.13, k % 2 ? rgbM : rgbM2);}
      const x0 = Math.min(wx, wx + d * .1), x1 = Math.max(wx, wx + d * .1); bx(x0, x1, .35, .42, -hs + 1.0, NZ - 1.2, rgbM2);}}
  // ===== 第二轮精修 · KTV：天花四周一圈紫 / 青灯带、屏幕两侧竖灯条、沙发前一台点歌台（斜面触屏）、一支立式话筒 =====
  {const zb = -hs + 1.0;
    for (const [wx, d] of [[-DV + .1, 1], [DV - .1, -1]]) {const x0 = Math.min(wx, wx + d * .12), x1 = Math.max(wx, wx + d * .12); bx(x0, x1, HU - .32, HU - .26, zb, NZ - .3, rgbM2); bx(x0, x1, HU - .42, HU - .38, zb, NZ - .3, rgbM);}
    bx(-DV + .2, DV - .2, HU - .32, HU - .26, NZ - .3, NZ - .18, rgbM2);
    for (const sx of [-1, 1]) bx(KC + sx * 3.2 - .04, KC + sx * 3.2 + .04, .5, 3.85, NZ - .2, NZ - .14, sx < 0 ? rgbM : rgbM2);
    const sx = KC - 3.2, sz = -12.1, pnl = M({color: '#0c1020', emissive: '#7fd0ff', emissiveIntensity: 1.1, roughness: .2}, false);
    bx(sx - .28, sx + .28, 0, .95, sz - .2, sz + .2, blackM); bx(sx - .3, sx + .3, .95, .98, sz - .22, sz + .22, steelM);
    add(new THREE.BoxGeometry(.5, .02, .34).rotateX(.5).translate(sx, U + 1.08, sz + .02), pnl); bx(sx - .29, sx + .29, .3, .34, sz + .2, sz + .21, rgbM); blk(sx - .35, sx + .35, sz - .3, sz + .3);
    const mx = KC + 2.6, mz = -12.4; cy(mx, mz, .18, .2, 0, .03, blackM, 16); cy(mx, mz, .015, .015, .03, 1.45, steelM, 6);
    add(new THREE.CylinderGeometry(.012, .012, .32, 6).rotateX(-.7).translate(mx, U + 1.55, mz + .1), steelM); sp(mx, 1.67, mz + .21, .05, steelM, 1, 1, 1, 1); cy(mx, mz + .17, .022, .03, 1.5, 1.64, blackM, 8); blk(mx - .25, mx + .25, mz - .25, mz + .25);}
  // ===== 第二轮精修 · 东厅吧台：台面上三头啤酒龙头、果盘、冰桶香槟、一排高脚杯、菜单牌；头顶铜架挂杯；客人侧一根铜脚踏杆；北墙一幅大画 =====
  {const ty = 1.09, gls = M({color: '#e8f6fa', transparent: true, opacity: .35, roughness: .05, depthWrite: false}, false);
    bx(7.75, 7.9, ty, ty + .42, -3.0, -2.8, steelM); for (const dz of [-.08, 0, .08]) {cy(7.9 + .04, -2.9 + dz, .012, .012, ty + .32, ty + .36, steelM, 6); bx(7.93, 7.97, ty + .2, ty + .34, -2.9 + dz - .012, -2.9 + dz + .012, [redM, orangeM, greenM][Math.round(dz / .08) + 1]);}   // 酒头放在吧台北头，别挡固定视角
    cy(7.95, -1.8, .18, .12, ty, ty + .08, whiteM, 18); for (let k = 0; k < 5; k++) sp(7.95 + Math.cos(k * 1.26) * .08, ty + .11, -1.8 + Math.sin(k * 1.26) * .08, .045, [orangeM, greenM, redM, orangeM, juiceM][k], 1, 1, 1, 0);
    cy(7.95, -.6, .1, .08, ty, ty + .22, steelM, 16); cy(7.95, -.6, .035, .03, ty + .1, ty + .42, bottleGM, 10);
    for (let k = 0; k < 6; k++) {const z = -3.6 + k * .22; cy(8.0, z, .03, .022, ty, ty + .02, gls, 10); cy(8.0, z, .005, .005, ty + .02, ty + .1, gls, 4); cy(8.0, z, .025, .035, ty + .1, ty + .18, gls, 10);}
    bx(7.92, 7.96, ty, ty + .22, -4.05, -3.85, M({color: '#2b2d31', roughness: .5}));
    bx(7.86, 7.94, 2.45, 2.49, -4.0, -1.4, brassM); for (const z of [-3.8, -1.6]) cy(7.9, z, .01, .01, 2.49, HU, steelM, 4);
    for (let z = -3.9; z < -1.45; z += .18) {cy(7.9, z, .005, .005, 2.22, 2.45, gls, 4); cy(7.9, z, .03, .022, 2.12, 2.22, gls, 10);}
    bx(8.5, 8.54, .22, .26, -4.1, 2.1, brassM); for (const z of [-4.0, -1.0, 2.0]) bx(8.38, 8.54, .22, .26, z - .02, z + .02, brassM);
    K.picture(14.2, NZ + .12, 0, 3.4, 1.7, U + 2.05, 1); K.frames('z', NZ + .1, 1, 11.2, 17.6, U + .2, U + 1.0, 3);}
  // 第二轮 · 东厅窗边：沙发上方一排高低错落的玻璃球吊灯，两头各一棵高盆栽
  {for (const [z, h] of [[-3.4, 1.5], [-1.4, 1.8], [2.6, 1.6], [4.6, 1.9]]) {cy(15.2, z, .006, .006, HU - h + .22, HU, steelM, 3); sp(15.2, HU - h, z, .22, globeM); add(new THREE.TorusGeometry(.22, .014, 6, 20).rotateX(PI / 2).translate(15.2, U + HU - h + .03, z), brassM);}
    for (const z of [-4.9, 6.2]) {cy(17.2, z, .34, .28, 0, .7, whiteM, 16); cy(17.2, z, .04, .05, .7, 1.4, walnutM, 6); sp(17.2, 1.9, z, .7, greenM, 1, 1.3, 1); sp(17.0, 2.5, z + .2, .45, greenM); sp(17.4, 1.5, z - .2, .4, greenM); blk(16.8, 17.6, z - .45, z + .45);}}
  // 精修·东厅北半边：一组围着圆茶几的会客沙发（三人位 + 两张单椅）、长方地毯、头顶三盏玻璃球吊灯；别挡吧台、果岭、鱼缸和窗边沙发
  {const cx = 12.8, cz = -5.6;   // 圆柱鱼缸在 (12.4, -2)、电竞房门在北墙 x 9~10.6：放在两者之间的空地
    add(new THREE.PlaneGeometry(4.4, 3.4).rotateX(-PI / 2).translate(cx, U + .013, cz), rugBedM);
    bx(cx - 1.4, cx + 1.4, .1, .44, cz - 1.75, cz - .95, linenM); bx(cx - 1.4, cx + 1.4, .44, .92, cz - 1.75, cz - 1.5, linenM);
    for (const sx of [-1, 1]) bx(cx + sx * 1.4 - (sx > 0 ? 0 : .18), cx + sx * 1.4 + (sx > 0 ? .18 : 0), .1, .66, cz - 1.75, cz - .95, linenM);
    for (const dx of [-.85, 0, .85]) bx(cx + dx - .32, cx + dx + .32, .44, .78, cz - 1.48, cz - 1.34, [camelM, velvetM, camelM][Math.round(dx / .85) + 1]);
    for (const [x, z] of [[cx - 1.3, cz - 1.7], [cx + 1.3, cz - 1.7], [cx - 1.3, cz - 1.0], [cx + 1.3, cz - 1.0]]) cy(x, z, .03, .025, 0, .1, brassM, 6);
    blk(cx - 1.65, cx + 1.65, cz - 1.85, cz - .85);
    for (const sx of [-1, 1]) {const x = cx + sx * 1.45, z = cz + .75; bx(x - .4, x + .4, .1, .44, z - .4, z + .4, velvetM); bx(x - .4, x + .4, .44, .9, z + .28, z + .42, velvetM); blk(x - .5, x + .5, z - .5, z + .5);}
    cy(cx, cz, .55, .55, .38, .42, marbleM, 28); cy(cx, cz, .18, .3, 0, .38, brassM, 16); blk(cx - .65, cx + .65, cz - .65, cz + .65);
    cy(cx - .15, cz + .1, .07, .05, .42, .68, whiteM, 14); sp(cx - .15, .78, cz + .1, .14, greenM, 1, .8, 1); K.books(cx + .2, U + .42, cz - .1, 2, .4);
    for (const [dx, dz, h] of [[-.5, 0, 1.6], [0, .3, 1.9], [.5, -.1, 1.7]]) {cy(cx + dx, cz + dz, .006, .006, HU - h + .2, HU, steelM, 3); sp(cx + dx, HU - h, cz + dz, .2, globeM); add(new THREE.TorusGeometry(.2, .012, 6, 20).rotateX(PI / 2).translate(cx + dx, U + HU - h + .02, cz + dz), brassM);}}
  // 精修·空中酒吧窗边：每张沙发前一块圆地毯、一个靠垫，两头加落地灯
  {for (const z of [-3.4, -1.4, 2.6, 4.6]) {disc(15.0, z, .9, U + .012, rugBedM, 28); bx(15.25, 15.4, .46, .84, z - .2, z + .2, z > 0 ? camelM : linenM);}
    for (const z of [-.4, 5.6]) {cy(15.9, z, .02, .02, 0, 1.55, brassM, 6); cy(15.9, z, .17, .17, 0, .025, brassM, 16); cy(15.9, z, .2, .28, 1.55, 1.85, linenM, 18); disc(15.9, z, .19, U + 1.55, globeM, 16);}}

  // =================== 空中酒吧（东厅）===================
  {bx(CX, CX + .45, 0, .95, -4.8, 2.8, walnutM); bx(CX, CX + .5, .95, 1.0, -4.85, 2.85, marbleM); bx(CX, CX + .02, 1.2, 2.95, -4.7, 2.7, coveM);
    for (const y of [1.45, 1.95, 2.45]) {bx(CX, CX + .32, y, y + .025, -4.6, 2.6, clearM); for (let z = -4.4; z < 2.5; z += .2) {const t = rn(); cy(CX + .16, z, .035, .035, y + .025, y + .025 + .2 + t * .08, t < .3 ? bottleGM : t < .6 ? bottleM : juiceM, 8); cy(CX + .16, z, .012, .015, y + .25 + t * .08, y + .32 + t * .08, darkM, 6);}}
    pl(2.8, .7, PI / 2, CX + .04, 3.4, -1, neonM(neon('空中酒吧', '#ffb347', 512, 128, 'bold 88px "Microsoft YaHei","SimHei",sans-serif')));
    bx(7.6, 8.25, 0, 1.03, -4.2, 2.2, walnutM); bx(7.55, 8.38, 1.03, 1.09, -4.25, 2.25, marbleM); bx(8.25, 8.27, 0, .06, -4.2, 2.2, coveM); blk(7.5, 8.45, -4.3, 2.3);
    for (const z of [-3.4, -2.1, -.8, .5, 1.8]) {cy(8.95, z, .2, .2, .72, .78, camelM, 16); cy(8.95, z, .03, .03, 0, .72, brassM, 6); add(new THREE.TorusGeometry(.16, .012, 4, 16).rotateX(PI / 2).translate(8.95, U + .3, z), brassM); cy(8.95, z, .18, .18, 0, .02, brassM, 14);}
    for (const z of [-3, -1, 1]) {cy(7.9, z, .006, .006, HU - 1.6, HU, steelM, 3); sp(7.9, HU - 1.75, z, .18, globeM); add(new THREE.TorusGeometry(.18, .012, 6, 20).rotateX(PI / 2).translate(7.9, U + HU - 1.75, z), brassM);}
    for (const [x, z] of [[15.6, -3.4], [15.6, -1.4], [15.6, 2.6], [15.6, 4.6]]) {bx(x - .4, x + .4, .1, .44, z - .4, z + .4, velvetM); bx(x - .44, x - .3, .44, .95, z - .4, z + .4, velvetM); blk(x - .5, x + .5, z - .5, z + .5);}
    for (const z of [-2.4, 3.6]) {cy(15.5, z, .35, .35, .5, .54, marbleM, 20); cy(15.5, z, .05, .08, 0, .5, brassM, 8); blk(15.1, 15.9, z - .4, z + .4); cy(15.5, z + .1, .03, .025, .54, .66, juiceM, 8);}}
  // 点的特调摆在吧台上
  const drinkG = new THREE.Group(), liqA = new THREE.MeshStandardMaterial({color: '#c8281e', roughness: .2}), liqB = new THREE.MeshStandardMaterial({color: '#f39a2a', roughness: .2}), garM = new THREE.MeshStandardMaterial({color: '#f6a623', roughness: .5});
  {const gl = new THREE.Mesh(new THREE.CylinderGeometry(.046, .036, .17, 18, 1, true), new THREE.MeshStandardMaterial({color: '#e8f6fa', transparent: true, opacity: .28, roughness: .05, side: DS, depthWrite: false}));
    gl.position.y = .085; gl.renderOrder = 2;
    const a = new THREE.Mesh(new THREE.CylinderGeometry(.04, .033, .08, 16), liqA); a.position.y = .045; const b = new THREE.Mesh(new THREE.CylinderGeometry(.043, .04, .05, 16), liqB); b.position.y = .11;
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(.032, .032, .007, 14, 1, false, 0, PI).rotateX(PI / 2), garM); g2.position.set(.035, .15, 0);
    const st_ = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .22, 6), new THREE.MeshStandardMaterial({color: '#ffffff'})); st_.position.set(-.015, .17, .01); st_.rotation.z = .25;
    const ice = new THREE.Mesh(new THREE.BoxGeometry(.025, .025, .025), new THREE.MeshStandardMaterial({color: '#ffffff', transparent: true, opacity: .55})); ice.position.set(.01, .125, -.01); ice.rotation.set(.4, .5, .2);
    drinkG.add(a, b, ice, g2, st_, gl); drinkG.visible = false; G.add(drinkG);}
  let drinkT = 0;
  const DRINKC = [['#c8281e', '#f39a2a', '#f6a623'], ['#9fdca8', '#d8f5da', '#6cc04a'], ['#f2efe2', '#e9f0d6', '#7cc04a'], ['#d93a5e', '#f78fa0', '#ff5a7a']];

  // 西厅：窗边一张贵妃榻、两盆绿植
  {add(new THREE.BoxGeometry(1.8, .38, .75).rotateY(.4).translate(-16.8, U + .28, 4.6), velvetM); add(new THREE.BoxGeometry(.5, .45, .75).rotateZ(.5).rotateY(.4).translate(-17.55, U + .55, 4.25), velvetM); blk(-17.8, -15.8, 3.9, 5.3);
    for (const [x, z] of [[-17.2, -6.4], [-8, 6.6], [8, 6.6], [17.4, -6.6]]) {cy(x, z, .38, .3, 0, .75, whiteM, 16); sp(x, 1.4, z, .72, greenM, 1, 1.3, 1); sp(x + .25, 1.95, z - .15, .45, greenM); blk(x - .45, x + .45, z - .45, z + .45);}}

  // =================== 天花筒灯 ===================
  const UDL = [];
  for (let x = -ht + 2.4; x < ht - 1; x += 3) for (let z = -hs + 2.4; z < hs - 1; z += 3) {
    if (!inRR(x, z, 2.2) || (Math.abs(x) < CX + .8 && z > CZ0 - .5 && z < CZ1 + .5) || Math.hypot(x - SX, z - SZ) < HOLE + .6) continue;
    if (z < NZ && x > SV) continue;                                // KTV、电竞房、衣帽间自己有灯；桑拿是木吊顶
    if (z < NZ && x < SV) continue;
    if (Math.abs(z - NZ) < .4 || Math.abs(z - SZW) < .4 || Math.abs(Math.abs(x) - DV) < .4) continue;
    UDL.push([x, z]); add(new THREE.CircleGeometry(.11, 12).rotateX(PI / 2).translate(x, UC - .025, z), downM); add(new THREE.RingGeometry(.11, .14, 12).rotateX(PI / 2).translate(x, UC - .026, z), brassM);}
  for (const [x, z] of [[-9.6, -11], [-9.6, -15], [-9.6, -19]]) {cy(x, z, .006, .006, HU - 1.2, HU, steelM, 3); sp(x, HU - 1.35, z, .16, globeM); add(new THREE.TorusGeometry(.16, .012, 6, 20).rotateX(PI / 2).translate(x, U + HU - 1.35, z), brassM);}
  for (const [x, z] of [[-15, -11], [-15, -16], [-17.5, -13.5]]) add(new THREE.CircleGeometry(.12, 12).rotateX(PI / 2).translate(x, U + 2.78, z), globeM);

  // =================== 能站的面、挡人（楼梯 + 二楼）===================
  const aN = a => ((a % TAU) + TAU) % TAU, LAND = .7;
  ctx.surfaces.push((x, z, yNow) => {
    const yr = yNow - Yf; if (yr < -1 || yr > UC) return null;
    const [lx, lz] = W2L(x, z); if (!inRR(lx, lz, 0)) return null;
    const dx = lx - SX, dz = lz - SZ, r = Math.hypot(dx, dz);
    if (r < HOLE) {const a = aN(Math.atan2(dz, dx)), th = aN(a - A0); let best = null;
      if (a < LAND && yr > U0 - 1.3) best = U0;
      for (let k = 0; k < 2; k++) {const h = hAt(th + k * TAU); if (h <= U0 + 1e-6 && h <= yr + .7 && (best === null || h > best)) best = h;}
      return best === null ? null : Yf + best;}
    return yr > U0 - 1.3 ? Yf + U0 : null;
  });
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    const yr = y - Yf; if (yr < -1 || yr > UC) return false;
    const [lx, lz] = W2L(x, z); if (!inRR(lx, lz, -3)) return false;
    const dx = lx - SX, dz = lz - SZ, r = Math.hypot(dx, dz);
    if (r < HOLE + .2) {
      if (r < SR0 + .15) return true;
      const a = aN(Math.atan2(dz, dx)), th = aN(a - A0);
      if (yr <= .5) {if (r < SR1 + .1 && th > 1.0 && hAt(th) < 2.1) return true;}   // 一楼：从起步那头上；头顶台阶不到 2.1 米的地方钻不过去
      else if (yr < U0 - .6) {if (r > SR1 - .08) return true;}               // 楼梯上：别从侧面走出去
      else if (r < HOLE && a >= LAND) {const h1 = hAt(th + TAU); if (h1 > U0 + 1e-6 || h1 < yr - .7) return true;}   // 二楼：洞口只留楼梯口（比脚下低太多的台阶也不让踩，免得一步掉下去）
    }
    if (yr < U0 - .6) return false;
    if (!inRR(lx, lz, .45)) return true;
    for (const b of BL2) if (lx > b[0] && lx < b[1] && lz > b[2] && lz < b[3]) return true;
    return false;
  });

  // =================== 声音 ===================
  const AC = () => K.audio.ac();
  let kG = null;
  function snd(f, t0, dur, vol, type = 'triangle', dest) {const a = AC(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; o.connect(g); g.connect(dest || a.destination);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0008, t0 + dur); o.start(t0); o.stop(t0 + dur + .05);}
  function thump(v = .5) {const a = AC(); if (!a) return; const t = a.currentTime; snd(70, t, .25, v, 'sine'); snd(140, t, .08, v * .4, 'square');}
  function clack(n = 1) {const a = AC(); if (!a) return; for (let k = 0; k < n; k++) snd(1800 + rn() * 1600, a.currentTime + k * (.04 + rn() * .05), .04, .06, 'square');}

  // =================== KTV：简谱跳球 + 伴奏 ===================
  const JAS = () => K.audio.jasmine();
  let ktv = null, ktvIdle = 0, ktvMsg = '', ktvJudge = null;
  function ktvLesson(sg, time) {
    ktvJudge?.close();
    ktvJudge = ctx.miniGames?.ktvStart(sg, time, score => {
      ctx.emit?.('play_result', {id: 'ktv', score});
      ktvJudge = null; ktvStop(); if (kpan) {kpan.ended(); kpan.close();}
      K.toast(`《${sg.title}》 · ${score}分`, '节奏练习完成 · 本局获得¥0');
    }) || null;
  }
  function drawKTV(t, idx, frac) {
    const q = kq, w = 512, h = 288, gr = q.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b0f4a'); gr.addColorStop(1, '#0b1a3a'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {const x = (i * 73 + t * 18 * (i % 3 + 1)) % (w + 80) - 40, y = 40 + (i * 53) % 210; q.fillStyle = `hsla(${(i * 40 + t * 30) % 360},80%,65%,.16)`; q.beginPath(); q.arc(x, y, 18 + (i % 4) * 8, 0, 7); q.fill();}
    q.textAlign = 'center'; q.fillStyle = '#ffe9a8'; q.font = 'bold 32px "Microsoft YaHei",sans-serif'; q.fillText('《茉莉花》', w / 2, 54); q.font = '14px "Microsoft YaHei",sans-serif'; q.fillStyle = '#cfc6e8'; q.fillText('江南民歌 · 简谱 1=C', w / 2, 80);
    if (idx < 0) {q.font = '20px "Microsoft YaHei",sans-serif'; q.fillStyle = '#ffffff'; q.fillText(ktvMsg || '点歌台 · 坐到沙发上按 F 开唱', w / 2, 175); ktvT.needsUpdate = true; return;}
    const J = JAS(), N = 10, s0 = Math.floor(idx / N) * N;
    for (let k = 0; k < N && s0 + k < J.length; k++) {const [d, l] = J[s0 + k], x = 49 + k * 46, on = s0 + k === idx;
      q.font = 'bold 36px Consolas,monospace'; q.fillStyle = on ? '#ffd23f' : s0 + k < idx ? '#ff8fd0' : '#ffffff'; q.fillText(String(d > 7 ? 1 : d), x, 190);
      if (d > 7) {q.beginPath(); q.arc(x, 152, 3.5, 0, 7); q.fill();}
      if (l < 1) q.fillRect(x - 12, 200, 24, 2.5); if (l < .5) q.fillRect(x - 12, 206, 24, 2.5);}
    const bxp = 49 + (idx - s0 + Math.min(1, frac)) * 46, by = 140 - Math.sin(Math.min(1, frac) * PI) * 26; q.fillStyle = '#ffd23f'; q.beginPath(); q.arc(bxp, by, 8, 0, 7); q.fill();
    q.fillStyle = 'rgba(255,255,255,.7)'; q.font = '14px "Microsoft YaHei",sans-serif'; q.fillText(`第 ${Math.floor(idx / N) + 1} 句 / ${Math.ceil(J.length / N)}`, w / 2, 258);
    ktvT.needsUpdate = true;
  }
  function ktvStart() {                                       // 屏幕按游戏自己的时钟走（声音放不出来也照样跳）；声音按同一张时间表排进 Web Audio
    const J = JAS(), BE = K.audio.beat(), NO = K.audio.note(), times = []; let t = 0;
    for (const [, l] of J) {times.push([t, l * BE]); t += l * BE;}
    const a = AC();
    if (a) {kG = a.createGain(); kG.gain.value = 1; kG.connect(a.destination); const s0 = a.currentTime + .8;
      J.forEach(([d, l], i) => {snd(NO[d - 1], s0 + times[i][0], Math.max(.5, l * BE * 1.6), .2, 'triangle', kG); snd(NO[d - 1] * 2, s0 + times[i][0], l * BE, .04, 'sine', kG);});
      for (let tb = 0, k = 0; tb < t - .05; tb += BE * 2, k++) {const root = [130.81, 110, 87.31, 98][Math.floor(k / 2) % 4]; snd(root, s0 + tb, BE * 2, .1, 'sine', kG); snd(root * 1.5, s0 + tb + BE, BE, .04, 'sine', kG);}}
    return {times, end: t, t0: TT + .8};}
  function ktvStop() {ktvJudge?.close(); ktvJudge = null; if (kG) {try {kG.gain.setValueAtTime(0, AC().currentTime); kG.disconnect();} catch (e) {} kG = null;} if (ktv && ktv.real) kp.stop(true); ktv = null;}
  // ---- 开放授权伴奏 + 原创歌词（mediadata.js）：每次坐下点下一首；最后一首是原来的《茉莉花》简谱 ----
  const KS = [...MEDIA.songs, {id: 'jasmine', title: '茉莉花', synth: true}];
  let ksI = -1; const ksNext = () => KS[(ksI + 1) % KS.length];
  const kp = makePlayer(THREE, {near: 4, far: 12, idleText: 'KTV'});
  function drawLyrics(sg, t) {
    const q = kq, w = 512, h = 288, gr = q.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#2b0f4a'); gr.addColorStop(1, '#0b1a3a'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 14; i++) {const x = (i * 73 + t * 18 * (i % 3 + 1)) % (w + 80) - 40, y = 40 + (i * 53) % 210; q.fillStyle = `hsla(${(i * 40 + t * 30) % 360},80%,65%,.14)`; q.beginPath(); q.arc(x, y, 18 + (i % 4) * 8, 0, 7); q.fill();}
    q.textAlign = 'center'; q.fillStyle = '#ffe9a8'; q.font = 'bold 26px "Microsoft YaHei",sans-serif'; q.fillText('《' + sg.title + '》', w / 2, 40);
    const L = sg.lyrics; let i = -1; for (let k = 0; k < L.length; k++) if (t >= L[k][0]) i = k;
    if (i < 0) {const left = Math.max(0, L[0][0] - t); q.font = '18px "Microsoft YaHei",sans-serif'; q.fillStyle = '#cfc6e8'; q.fillText('前奏 ' + '● '.repeat(Math.min(4, Math.ceil(left))).trim(), w / 2, 110); q.fillStyle = '#ffffff'; q.font = 'bold 24px "Microsoft YaHei",sans-serif'; q.fillText(L[0][1], w / 2, 160);}
    else {
      const row = (k, y, size, col) => {if (k < 0 || k >= L.length) return; q.font = `bold ${size}px "Microsoft YaHei",sans-serif`; q.fillStyle = col; q.fillText(L[k][1], w / 2, y);};
      row(i - 1, 86, 16, 'rgba(255,255,255,.35)');
      // 当前句：先画白字，再按进度从左往右刷成粉色
      q.font = 'bold 28px "Microsoft YaHei",sans-serif'; const tw = q.measureText(L[i][1]).width, x0 = w / 2 - tw / 2, fr = Math.max(0, Math.min(1, (t - L[i][0]) / (sg.lineDur * .9)));
      q.fillStyle = '#ffffff'; q.fillText(L[i][1], w / 2, 136); q.save(); q.beginPath(); q.rect(x0, 100, tw * fr, 48); q.clip(); q.fillStyle = '#ff8fd0'; q.fillText(L[i][1], w / 2, 136); q.restore();
      row(i + 1, 180, 20, 'rgba(255,255,255,.85)'); row(i + 2, 212, 16, 'rgba(255,255,255,.5)');
    }
    q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(0, h - 34, w, 34); q.fillStyle = 'rgba(255,255,255,.7)'; q.font = '11px "Microsoft YaHei",sans-serif';
    q.fillText(`伴奏：${sg.orig} · ${sg.author} · ${sg.license}　词：游戏原创　${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} / ${Math.floor(sg.dur / 60)}:${String(sg.dur % 60).padStart(2, '0')}`, w / 2, h - 13);
    ktvT.needsUpdate = true;
  }
  // ---- UI 的点歌台 / 大屏歌词 / 控制条（mediaui.js）：有就用，没有就退回上面的「每次坐下点下一首」 ----
  let kpan = null, kBar = null, ly = null, lyT = null;
  const kUI = () => {const U = window.xmUI; return U && U.karaoke && U.lyrics && U.playbar ? U : null;};
  const ktvScreen = on => {ktvM.emissiveMap = on && lyT ? lyT : ktvT;};
  function ktvBar(sg) {
    const U = kUI(); if (!U) return; const sub = `伴奏：${sg.orig} · ${sg.author} · 词：游戏原创`;
    if (kBar) {kBar.update({title: sg.title, sub, paused: false}); return;}
    kBar = U.playbar({title: sg.title, sub, getTime: () => kp.time, getDur: () => kp.duration, onToggle: p => {if (kpan) kpan.toggle(); else if (p) kp.pause(); else kp.resume();},
      onVolume: v => kp.setVolume(v), skip: true, onSkip: () => {if (kpan) kpan.next();}, exitText: '离开 KTV', onExit: () => {kBar = null; if (K.getUp) K.getUp();}});
  }
  function ktvPanel() {             // 打开点歌台（第一次创建，之后 open，队列保留）；返回有没有 UI 组件
    const U = kUI(); if (!U) return false;
    if (!ly) {ly = U.lyrics({w: 1024, h: 576}); lyT = new THREE.CanvasTexture(ly.canvas); lyT.colorSpace = THREE.SRGBColorSpace;}
    ktvScreen(true);
    if (kpan) {kpan.open(); return true;}
    kpan = U.karaoke(MEDIA.songs, {
      onPlay: sg => {ktv = {real: true, song: sg}; ly.set(sg); ktvScreen(true); ktvBar(sg);
        kp.play(sg, (it, early) => {if (!early) ktvJudge?.finish();}); ktvLesson(sg, () => kp.time); kpan.close(); K.emit('ktv');},
      onPause: () => {kp.pause(); if (kBar) kBar.setPaused(true);}, onResume: () => {kp.resume(); if (kBar) kBar.setPaused(false);},
      onStop: () => {ktvJudge?.close(); ktvJudge = null; kp.stop(true); if (ly) ly.clear(); ktv = null; if (kBar) {kBar.close(); kBar = null;}},
    });
    return true;
  }
  function ktvLeave() {if (kpan) {kpan.stop(); kpan.close();} if (kBar) {kBar.close(); kBar = null;} if (ly) ly.clear(); ktvScreen(false);}
  function ktvSing() {                  // 坐下：点下一首（没有 UI 组件时的退路）
    ksI = (ksI + 1) % KS.length; const sg = KS[ksI];
    if (sg.synth) {ktv = ktvStart(); ktvLesson(sg, () => Math.max(0, TT - (ktv?.t0 ?? TT))); return sg;}
    ktv = {real: true, song: sg}; kp.play(sg, (it, early) => {if (!early) ktvJudge?.finish();}); ktvLesson(sg, () => kp.time);
    return sg;
  }
  drawKTV(0, -1, 0);

  // =================== 电竞房：坐下就弹出游戏画面 ===================
  {const css = document.createElement('style'); css.textContent = `#pcov{position:fixed;left:50%;top:44%;transform:translate(-50%,-50%);z-index:9;display:none;flex-direction:column;align-items:center;gap:10px;pointer-events:none}
#pcov .scr{padding:12px;border-radius:12px;background:#0d0e12;box-shadow:0 0 0 2px #2a2c34,0 0 44px rgba(170,80,255,.5),0 20px 60px rgba(0,0,0,.6)}
#pcov canvas{display:block;width:min(84vw,112vh);height:auto;border-radius:4px}
#pcov .tip{font:13px 'Microsoft YaHei',sans-serif;color:#eceaf4;background:rgba(20,18,30,.8);padding:7px 16px;border-radius:999px;white-space:nowrap}
#pcov .tip b{color:#ffcf6a}`; document.head.appendChild(css);}
  const pcov = document.createElement('div'); pcov.id = 'pcov'; pcov.innerHTML = '<div class="scr"></div><div class="tip">← → 转向 · ↑ 油门 · ↓ 刹车 · <b>空格</b> 氮气 · <b>回车</b> 再来一局 · <b>F</b> 离开电脑</div>';
  pcov.querySelector('.scr').appendChild(PCS[0].canvas); document.body.appendChild(pcov);
  const pcTip = pcov.querySelector('.tip'); let pcHelp = '';
  let enlarged=false, eDown=false;
  function showPC(full) {
    enlarged=full;
    pcov.style.display=full?'flex':'none';
  }
  const pcKey = (code,down) => {
    const activePC=PCS[pcI];
    if(skyHome&&code==='KeyE'){
      if(down&&!eDown)showPC(!enlarged);
      eDown=down;
      return;
    }
    const before=activePC.mode;
    activePC.key(code,down);
    if(skyHome&&before!==activePC.mode)showPC(activePC.mode==='game');
  };
  const pcOn = i => {try {const gd = window.__v2 && window.__v2.guide; if (gd && gd.toggle) gd.toggle(false);} catch (e) {}   // 坐下打游戏：收起左边的导览列表
    pcI = i; pcov.querySelector('.scr').replaceChildren(PCS[i].canvas); PCS[i].start(); pcHelp = ''; eDown=false; showPC(!skyHome); K.toast(`鹭岛电竞 · ${i + 1} 号机`, skyHome?'鼠标环顾窗景 · E 放大屏幕 · 回车开始':'四个小游戏 · 方向键选、回车开始'); K.emit('esports');};
  const pcOff = i => {const gm = PCS[i].stop(); engine(false); pcov.style.display = 'none'; if (gm && gm.best) K.toast('离开电脑', `《${gm.name}》最高 ${gm.best} ${gm.unit}`);};

  // =================== 台球：开球（简单的二维碰撞）===================
  const PB = Array.from({length: 16}, () => ({x: 0, z: 0, vx: 0, vz: 0, on: true}));
  let poolRun = false, poolIn = 0, poolT = 0;
  function rack() {const hw = PW - BR, hl = PLN - BR; PB[0] = {x: 0, z: -hl / 2, vx: 0, vz: 0, on: true};
    const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]; let n = 0;
    for (let i = 0; i < 5; i++) for (let j = 0; j <= i; j++) {const id = order[n++]; PB[id] = {x: (j - i / 2) * BR * 2.02, z: hl * .45 + i * BR * 2.02 * .866, vx: 0, vz: 0, on: true};}
    void hw;}
  function poolStep(h) {
    const hw = PW - BR, hl = PLN - BR, pk = [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]];
    for (const b of PB) {if (!b.on) continue; b.x += b.vx * h; b.z += b.vz * h; const s = Math.hypot(b.vx, b.vz); if (s > 0) {const ns = Math.max(0, s - (.35 + .25 * s) * h); b.vx *= ns / s; b.vz *= ns / s;}
      for (const [a, c] of pk) if (Math.hypot(b.x - a * (hw + .02), b.z - c * (c ? hl + .02 : 0)) < (c ? .068 : .06)) {b.on = false; b.vx = b.vz = 0; poolIn++; const t = AC(); if (t) snd(180, t.currentTime, .2, .15, 'sine'); break;}
      if (!b.on) continue;
      if (Math.abs(b.x) > hw) {b.x = Math.sign(b.x) * hw; b.vx *= -.78;} if (Math.abs(b.z) > hl) {b.z = Math.sign(b.z) * hl; b.vz *= -.78;}}
    for (let i = 0; i < 16; i++) {const p = PB[i]; if (!p.on) continue; for (let j = i + 1; j < 16; j++) {const q = PB[j]; if (!q.on) continue; const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
      if (d < BR * 2 && d > 1e-6) {const nx = dx / d, nz = dz / d, rv = (q.vx - p.vx) * nx + (q.vz - p.vz) * nz; if (rv < 0) {const j_ = -rv * .96; p.vx -= j_ * nx; p.vz -= j_ * nz; q.vx += j_ * nx; q.vz += j_ * nz; if (-rv > .3 && rn() < .3) clack(1);}
        const o = (BR * 2 - d) / 2; p.x -= nx * o; p.z -= nz * o; q.x += nx * o; q.z += nz * o;}}}
  }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), S0 = new THREE.Vector3(0, 0, 0), EU = new THREE.Euler();
  function poolDraw() {for (let i = 0; i < 16; i++) {const b = PB[i]; balls.setMatrixAt(i, M4.compose(V.set(PTX + b.x, U + .825 + BR, PTZ + b.z), Q.identity(), b.on ? S1 : S0));} balls.instanceMatrix.needsUpdate = true;}
  rack(); poolDraw();

  // =================== 博饼 ===================
  const DV6 = [4, 1, 2, 3, 5, 6], DP = Array.from({length: 6}, (_, i) => ({x: Math.cos(i / 6 * TAU) * .1, z: Math.sin(i / 6 * TAU) * .1, yaw: rn() * TAU}));
  let bobT = -1, bobBest = null;
  function bobRank(d) {const c = [0, 0, 0, 0, 0, 0, 0]; for (const v of d) c[v]++; const r4 = c[4], six = [1, 2, 3, 5, 6].find(v => c[v] === 6), five = [1, 2, 3, 5, 6].find(v => c[v] === 5), four = [1, 2, 3, 5, 6].find(v => c[v] === 4);
    if (r4 === 4 && c[1] === 2) return ['状元插金花', 12, '状元饼'];
    if (r4 === 6) return ['六杯红', 11, '状元饼'];
    if (c[1] === 6) return ['遍地锦', 10.5, '状元饼'];
    if (six) return ['六抔黑', 10, '状元饼'];
    if (r4 === 5) return ['五红', 9.5, '状元饼'];
    if (five) return ['五子登科', 9, '状元饼'];
    if (r4 === 4) return ['状元（四点红）', 8, '状元饼'];
    if ([1, 2, 3, 4, 5, 6].every(v => c[v] === 1)) return ['榜眼（对堂）', 6, '对堂饼'];
    if (r4 === 3) return ['探花（三红）', 5, '三红饼'];
    if (four) return ['进士（四进）', 4, '四进饼'];
    if (r4 === 2) return ['举人（二举）', 3, '二举饼'];
    if (r4 === 1) return ['秀才（一秀）', 2, '一秀饼'];
    return null;}
  function diceDraw(k) {for (let i = 0; i < 6; i++) {const p = DP[i]; let y = U + .78 + .033 + .028, q;
      if (k < 1) {const j = 1 - k; y += Math.abs(Math.sin(k * 18 + i * 1.7)) * .12 * j; q = Q.setFromEuler(EU.set(k * 23 + i, k * 17 + i * 2, k * 29 + i * 3));}
      else q = Q1.setFromAxisAngle(V.set(0, 1, 0), p.yaw).multiply(UPQ[DV6[i]]);
      const rr = k < 1 ? .16 * (1 - k) + .1 : .1;
      dice.setMatrixAt(i, M4.compose(V.set(BBX + p.x / .1 * rr * (k < 1 ? Math.cos(k * 9 + i) * .5 + .7 : 1), y + (k < 1 ? 0 : .015 * Math.floor(i / 3)), BBZ + p.z / .1 * rr * (k < 1 ? Math.sin(k * 7 + i) * .5 + .7 : 1)), q, S1));}
    dice.instanceMatrix.needsUpdate = true;}
  diceDraw(1);
  function roll() {if (bobT >= 0) return; for (let i = 0; i < 6; i++) {DV6[i] = 1 + Math.floor(rn() * 6); const a = i / 6 * TAU + rn() * .5, r = .05 + rn() * .08; DP[i] = {x: Math.cos(a) * r, z: Math.sin(a) * r, yaw: rn() * TAU};} bobT = 0; clack(6);}
  function bobDone() {const r = bobRank(DV6), face = DV6.join(' ');
    if (!r) {K.toast('骰子：' + face, '本局0分，可以再博一次'); ctx.emit?.('play_result', {id:'bobing', score:0, detail:'骰子：' + face + ' · 本次没有饼 · 现金¥0'}); return;}
    if (!bobBest || r[1] > bobBest[1]) bobBest = r;
    // 奖的饼真的进背包：每种饼每天领一块，领过了照常判名次
    const gm = ctx.game, got = gm && gm.consume ? gm.consume({n: r[2], kind: 'bag', id: r[2], daily: 1, where: '帝景苑', key: '帝景苑·博饼·' + r[2], d: '中秋博饼博到「' + r[0] + '」奖的饼'}) : {ok: false, why: 'none'};
    showMooncake(r[2]);
    const cakeTxt = got.ok ? `奖一块${r[2]}（放进背包了）` : got.why === 'daily' ? `今天的${r[2]}已经领过了` : `奖一块${r[2]}`;
    K.toast(`博到「${r[0]}」！`, `骰子：${face} · ${cakeTxt}${r[1] >= 8 ? ' · 中状元了！' : ''}`); if (r[1] >= 8) {const a = AC(); if (a) for (let k = 0; k < 6; k++) snd([523, 659, 784, 1046, 784, 1046][k], a.currentTime + k * .12, .3, .15, 'triangle');}
    ctx.emit?.('play_result', {id:'bobing', score:r[1], detail:`${r[0]} · 骰子：${face} · ${cakeTxt} · 现金¥0`});
    K.emit('bobing');}

  // =================== 互动 ===================
  let runD = 0, saunaT = 0, punches = 0, bagX = 0, bagZ = 0, bagVX = 0, bagVZ = 0, poolMsgT = 0;
  const drinks = [['鹭岛日落', '橙汁 + 石榴糖浆 + 苏打水'], ['鼓浪屿薄荷', '青柠 + 薄荷 + 苏打水'], ['环岛路椰青', '椰子水 + 青柠'], ['凤凰花开', '西柚 + 蔓越莓（凤凰花是厦门市花）']];
  let drinkI = 0;
  const outfits = ['亚麻衬衫 + 白色短裤，去环岛路吹海风正合适', '藏青西装 + 白衬衫，晚上去鹭江道吃饭', '运动背心 + 跑鞋，下楼去环岛路跑步', '红色毛衣，中秋博饼穿得喜庆一点'];
  let outfitI = 0, curOutfit = '一身家常的白 T 恤和短裤';
  const seat = o => K.seat(Object.assign({lv: 1}, o));
  // 楼梯口按 F：自动顺着旋转楼梯走上去 / 走下来（自己走也行）
  let climb = null;
  const yawFor = (ax, az) => {const o = K.L2W(0, 0), p = K.L2W(ax, az); return Math.atan2(p[0] - o[0], p[1] - o[1]);};
  function startClimb(dir) {if (climb || K.getSt()) return; climb = {dir, t: 0}; K.emit(dir > 0 ? 'stairUp' : 'stairDn');}
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {if (!climb) return;
    climb.t = Math.min(1, climb.t + (dt || 1 / 60) / 6); const e = climb.t * climb.t * (3 - 2 * climb.t), th = climb.dir > 0 ? .12 + e * (TOT - .12) : TOT - e * (TOT - .12), a = A0 + th, r = 1.0;
    const [x, z] = K.L2W(SX + Math.cos(a) * r, SZ + Math.sin(a) * r); P.x = x; P.z = z; P.y = Yf + hAt(th);
    P.yaw = yawFor(-Math.sin(a) * climb.dir - Math.cos(a) * .35, Math.cos(a) * climb.dir - Math.sin(a) * .35);
    if (climb.t >= 1) {const up = climb.dir > 0, [ex, ez] = K.L2W(up ? SX + 1.3 : SX + .35, up ? SZ + .5 : SZ - 2.3); P.x = ex; P.z = ez; P.y = Yf + (up ? U0 : 0); P.yaw = up ? yawFor(1, 0) : yawFor(0, -1); climb = null;
      if (!up) K.toast('一楼', '旋转楼梯 · 楼梯口按 F 可以再上去');}});
  const IA = [
    ...chairsAt(blk,seat,1),
    {id: 'stairUp', lv: 0, x: SX + .5, z: SZ - 2.2, r: 1.8, label: () => ['走楼梯上二楼', '旋转楼梯 · 电竞房、KTV、健身房、台球博饼…'], act: () => startClimb(1)},
    {id: 'stairDn', lv: 1, x: SX + 1.5, z: SZ + .5, r: 1.6, label: () => ['走楼梯下一楼', '旋转楼梯'], act: () => startClimb(-1)},
    {id: 'lift2', lv: 1, x: 0, z: CZ1 + .2, r: 1.5, label: () => ['坐电梯下楼', '回到一楼大堂'], act: () => K.liftGo(-1)},
    ...ZS.map((oldZ, i) => {
      const {x,z}=seats[i];
      const pose=skyHome
        ? {x,z:z+1.044,dy:-.105,face:[0,-1],pitch:-.215,out:[x,z+2.054]}
        : {x:8.2,z:oldZ,dy:-.45,face:[-1,0],pitch:-.03,out:[9.4,oldZ]};
      return {id:i?'pc'+i:'pc',lv:1,x:pose.x,z:pose.z,r:1.5,label:()=>[skyHome?'坐到窗边电脑前':'坐下打游戏',PCS[i].label()],
        act:()=>seat({...pose,kind:'pc',hint:()=>enlarged?null:['起身','E 放大屏幕 · 方向键选择 · 回车开始'],on:()=>pcOn(i),off:()=>pcOff(i)})};
    }),
    {id: 'esofa', lv: 1, x: 13, z: -11.9, r: 1.9, label: () => ['坐沙发看大屏', '大屏同步正在玩的电脑'], act: () => seat({kind: 'sit', x: 13, z: -12.2, dy: -.5, face: [0, 1], pitch: .05, out: [15.9, -11.4], on: () => K.toast('电竞房', '大屏同步正在玩的那台电脑 · F 起身')})},
    {id: 'ktv', lv: 1, x: KC, z: -14.7, r: 2.6, label: () => kUI() ? ['坐下点歌', `KTV · ${MEDIA.songs.length} 首厦门原创歌词 · 点歌台点歌`] : ['开唱《' + ksNext().title + '》', `KTV · 每次坐下点下一首 · 共 ${KS.length} 首`], act: () => seat({kind: 'ktv', x: KC, z: KZ, dy: -.5, face: [0, 1], pitch: .08, out: [KC, -12.3],
      hint: () => ['起身', (ktv ? (ktv.real ? `正在唱《${ktv.song.title}》 · 跟着屏幕上的歌词唱` : '正在唱《茉莉花》 · 跟着屏幕上跳的小球') : (ktvMsg || '点一首歌开唱吧')) + (kpan ? ' · E 点歌' : '')],
      on: () => {ktvMsg = ''; if (ktvPanel()) {K.toast('KTV · 点歌台', '选歌、点歌，空格暂停、N 切歌 · E 再打开点歌台 · F 起身'); return;} const sg = ktvSing(); K.toast('《' + sg.title + '》', 'KTV · ' + (sg.synth ? '跟着屏幕上的简谱唱 · F 起身' : `伴奏：${sg.orig}（${sg.author}）· 词：游戏原创 · F 起身`)); K.emit('ktv');}, off: () => {ktvLeave(); ktvStop(); ktvMsg = ''; drawKTV(0, -1, 0);}})},
    {id: 'watch', lv: 1, x: -9.6, z: -15, r: 2.0, label: () => ['挑块手表', '首饰岛台 · 玻璃台面下一排表'], act: () => {K.toast('戴上了', pick(['一块铜色机械表', '一块钢带潜水表', '一块小巧的金表', '一块皮带的月相表'])); K.emit('watch');}},
    {id: 'dress', lv: 1, x: -7.9, z: -15.3, r: 1.7, label: () => ['换装', '整面衣柜 · 发型、衣服、配饰随便换'], act: () => {if (ctx.wear) {ctx.wear.dress(); K.emit('dress'); return;} curOutfit = outfits[outfitI++ % outfits.length]; K.toast('换好了', curOutfit); K.emit('dress');}},   // 玩法设计 12-04：换装（wear.js）
    {id: 'sauna', lv: 1, x: -13.5, z: -13.5, r: 2.2, label: () => ['蒸桑拿', '85℃ · 体力慢慢恢复'], act: () => seat({kind: 'sauna', x: -13.78, z: -13.5, dy: -.37, face: [-1, 0], pitch: 0, out: [-15.2, -13.5],
      hint: () => ['出来', `蒸了 ${Math.floor(saunaT)} 秒 · 体力慢慢恢复`], on: () => {saunaT = 0; K.puff(-16.8, U + .9, -12, 5); K.toast('桑拿房 · 85℃', '往石头上浇一勺水，蒸汽一下冒起来 · F 出来'); K.emit('sauna');}})},
    ...TMX.map((x, i) => ({id: 'run' + i, lv: 1, x, z: TMZ - .7, r: 1.5, label: () => ['上跑步机', '朝着海跑 · 时速 10 公里'], act: () => seat({kind: 'run', x, z: TMZ - .1, dy: .17, face: [0, 1], pitch: 0, out: [x, TMZ - 1.75],
      hint: () => ['下跑步机', `已跑 ${(runD / 1000).toFixed(2)} 公里 · 消耗 ${Math.round(runD * .062)} 千卡`], on: () => {runD = 0; K.toast('跑步机', '时速 10 公里 · 对着海跑 · F 下来'); K.emit('run');}, off: () => {if (runD > 50) K.toast('跑完了', `跑了 ${(runD / 1000).toFixed(2)} 公里`);}})})),
    {id: 'bag', lv: 1, x: BAGX, z: BAGZ, r: 1.6, label: () => ['打沙袋', punches ? `已经打了 ${punches} 拳` : '按 F 出拳'], act: () => {const P = ctx.__P, [lx, lz] = W2L(P.x, P.z); let dx = BAGX - lx, dz = BAGZ - lz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const pw = glovesOn ? 1.7 : 1; bagVX += dx * (.9 + rn() * .4) * pw; bagVZ += dz * (.9 + rn() * .4) * pw; punches++; thump(.5); if (punches % 10 === 0) K.toast(`${punches} 拳！`, '体力 -3，但是很解压'); K.use({n: '打沙袋', st: -3}); K.emit('punch');}},
    {id: 'pool', lv: 1, x: PTX, z: PTZ, r: 2.4, label: () => [poolRun ? '球还在滚…' : '开一杆球', '台球 · 冲球开局'], act: () => {if (poolRun || cueT >= 0) return; rack(); poolDraw(); cueT = 0; cue.visible = true; K.emit('pool');}},
    {id: 'bobing', lv: 1, x: BBX, z: BBZ, r: 2.5, label: () => ['博饼', bobBest ? `目前最好：${bobBest[0]}` : '厦门中秋传统 · 六颗骰子扔进大碗'], act: () => {if (bobT >= 0) return; roll(); K.emit('bobing0');}},
    {id: 'bed2', lv: 1, x: -5.1, z: 15, r: 2.6, label: () => ['在客房睡一觉', '体力回满'], act: () => K.sleep()},
    {id: 'bar', lv: 1, x: 8.95, z: -1, r: 1.9, label: () => ['来一杯无酒精特调', `今晚推荐：${drinks[drinkI % drinks.length][0]}`], act: () => {const di = drinkI % drinks.length, [n, d] = drinks[di];
      const r = K.eat({n: '吧台的无酒精特调', id: 'home_mocktail', st: 8, daily: 3, d: '空中酒吧现调，不含酒精', dailyMsg: '今天调了三杯了，青柠和苏打水用完了，明天阿姨再买'}); if (!r) return; drinkI++;
      {const [la, lb, gc] = DRINKC[di]; liqA.color.set(la); liqB.color.set(lb); garM.color.set(gc); const P = ctx.__P, [, lz] = W2L(P.x, P.z), zz = [-3.4, -2.1, -.8, .5, 1.8].reduce((m, q) => Math.abs(q - lz) < Math.abs(m - lz) ? q : m);
        drinkG.position.set(7.95, U + 1.09, zz); drinkG.visible = true; drinkT = 40;
        seat({kind: 'sit', x: 8.95, z: zz, dy: -.12, face: [-1, 0], pitch: -.3, out: [9.9, zz], hint: () => ['离开吧台', `正在喝「${n}」`]});} K.toast(`调了一杯「${n}」`, d + ' · 体力 +' + r.gain); K.emit('bar');}},
  ];

  // =================== 再添一批家具：房间别太空，样样都能按 F 互动 ===================
  const XIA = [];
  const tip = (id, x, z, r, lab, act) => XIA.push({id, lv: 1, x, z, r, label: typeof lab === 'function' ? lab : () => lab, act});
  const sitAt = (id, x, z, face, out, a, b = '', dy = -.5, r = 1.4, ix = x, iz = z) => XIA.push({id, lv: 1, x: ix, z: iz, r, label: () => [a, b], act: () => seat({kind: 'sit', x, z, dy, face, out, on: () => K.toast(a, (b ? b + ' · ' : '') + 'F 起身')})});
  const say = (a, b = '') => K.toast(a, b);
  const pick = arr => arr[Math.floor(rn() * arr.length)];
  const jingle = () => {const a = AC(); if (!a) return; for (let k = 0; k < 7; k++) snd(3200 + rn() * 2200, a.currentTime + k * .045, .09, .035, 'square');};
  const sizzle = () => {const a = AC(); if (!a) return; for (let k = 0; k < 40; k++) snd(4000 + rn() * 5000, a.currentTime + rn() * 1.2, .05, .018, 'sawtooth');};
  const blip = (f = 880, d = .12, v = .08) => {const a = AC(); if (a) snd(f, a.currentTime, d, v, 'triangle');};
  const SV2 = new THREE.Vector3();

  // ---- 电竞房：抓娃娃机、投篮机、饮料柜、懒人沙发、零食、奖杯 ----
  const toyMs = [redM, orangeM, greenM, whiteM, camelM, M({color: '#7fb2ff', roughness: .7})];
  const CLX = 16.6, CLZ = -15.2, claw = new THREE.Group(), prize = new THREE.Mesh(new THREE.IcosahedronGeometry(.08, 1), whiteM);
  {bx(CLX - .45, CLX + .45, 0, 1.0, CLZ - .45, CLZ + .45, chairRM); bx(CLX - .47, CLX + .47, 1.0, 1.03, CLZ - .47, CLZ + .47, blackM); bx(CLX - .47, CLX + .47, 1.95, 2.25, CLZ - .47, CLZ + .47, chairRM);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(CLX + a * .45 - .02, CLX + a * .45 + .02, 1.03, 1.95, CLZ + b * .45 - .02, CLZ + b * .45 + .02, steelM);
    add(new THREE.BoxGeometry(.88, .92, .88).translate(CLX, U + 1.49, CLZ), clearM);
    for (let k = 0; k < 16; k++) sp(CLX + (rn() - .5) * .65, 1.1 + rn() * .12, CLZ + (rn() - .5) * .65, .065 + rn() * .03, toyMs[k % toyMs.length], 1, .9, 1, 1);
    bx(CLX - .6, CLX - .45, .88, .98, CLZ - .3, CLZ + .3, blackM); cy(CLX - .53, CLZ - .1, .012, .012, .98, 1.1, steelM, 6); sp(CLX - .53, 1.12, CLZ - .1, .035, redM, 1, 1, 1, 1); sp(CLX - .53, 1.0, CLZ + .15, .03, greenM, 1, .5, 1, 0);
    bx(CLX - .48, CLX - .46, .2, .5, CLZ + .1, CLZ + .4, blackM);
    pl(.86, .26, -PI / 2, CLX - .48, 2.1, CLZ, neonM(neon('抓娃娃', '#ffd23f', 256, 80, 'bold 46px "Microsoft YaHei",sans-serif')));
    claw.add(new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .3, 6).translate(0, .15, 0), steelM), new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .05, 12), steelM));
    for (let k = 0; k < 3; k++) {const f = new THREE.Mesh(new THREE.BoxGeometry(.012, .12, .02).translate(0, -.06, 0), steelM); f.position.set(Math.cos(k * 2.09) * .04, -.02, Math.sin(k * 2.09) * .04); f.userData.a = k * 2.09; claw.add(f);}
    claw.position.set(CLX, U + 1.85, CLZ); G.add(claw); prize.visible = false; G.add(prize);
    blk(CLX - .65, CLX + .5, CLZ - .5, CLZ + .5);}
  let clawT = -1, clawWin = false, clawTo = [0, 0];
  const PRIZES = ['白鹭公仔', '小丑鱼抱枕', '钢琴造型钥匙扣（鼓浪屿是钢琴之岛）', '凤凰花发夹', '沙茶面造型挂件'];
  tip('claw', CLX - 1.1, CLZ, 1.4, () => ['玩抓娃娃', clawT >= 0 ? '爪子在动…' : '自家的机子不用投币 · 碰碰运气'], () => {if (clawT >= 0) return; clawT = 0; clawWin = rn() < .35; clawTo = [(rn() - .5) * .5, (rn() - .5) * .5]; prize.material = pick(toyMs); blip(660); K.emit('claw');});

  const HX = skyHome ? 7.53 : 9.9, HZ = skyHome ? -17.5 : -22.4, hball = new THREE.Mesh(new THREE.IcosahedronGeometry(.1, 1), orangeM);
  const hsC = document.createElement('canvas'); hsC.width = 128; hsC.height = 48; const hsT = new THREE.CanvasTexture(hsC); hsT.colorSpace = THREE.SRGBColorSpace;
  const drawHS = n => {const q = hsC.getContext('2d'); q.fillStyle = '#140404'; q.fillRect(0, 0, 128, 48); q.fillStyle = '#ff3b30'; q.font = 'bold 34px Consolas,monospace'; q.textAlign = 'center'; q.fillText(String(n).padStart(2, '0'), 64, 37); hsT.needsUpdate = true;};
  drawHS(0);
  {bx(HX - .6, HX + .6, 0, .75, HZ + .2, HZ + 2.6, blackM); bx(HX - .6, HX + .6, .75, .8, HZ + .2, HZ + 2.6, rgbM);
    for (const s_ of [-1, 1]) add(new THREE.BoxGeometry(.02, 1.6, 2.4).translate(HX + s_ * .6, U + 1.6, HZ + 1.4), clearM);
    bx(HX - .6, HX + .6, .8, 2.9, HZ + .15, HZ + .3, blackM); pl(1.0, .62, 0, HX, 2.25, HZ + .31, whiteM); bx(HX - .2, HX + .2, 2.05, 2.08, HZ + .31, HZ + .32, redM);
    add(new THREE.TorusGeometry(.14, .012, 6, 20).rotateX(PI / 2).translate(HX, U + 2.0, HZ + .5), orangeM);
    add(new THREE.CylinderGeometry(.14, .1, .22, 12, 1, true).translate(HX, U + 1.89, HZ + .5), M({color: '#ffffff', transparent: true, opacity: .5, side: DS, depthWrite: false}, false));
    pl(.5, .19, 0, HX, 2.72, HZ + .31, M({color: '#000000', emissive: '#ffffff', emissiveMap: hsT, emissiveIntensity: 1}, false));
    for (let k = 0; k < 5; k++) sp(HX - .3 + k * .15, .9, HZ + 2.35, .1, orangeM, 1, 1, 1, 1);
    hball.visible = false; G.add(hball); blk(HX - .65, HX + .65, HZ + .1, HZ + 2.65);}
  let hT = -1, hIn = false, hStreak = 0, hScore = 0, hDone = false;
  tip('hoops', HX, HZ + 3.1, 1.4, () => ['投篮', hScore ? `已经进了 ${hScore} 个` : '投篮机 · 按 F 投一个'], () => {if (hT >= 0) return; hT = 0; hDone = false; hIn = rn() < .62; K.emit('hoops');});

  const FX = 18.1, FZ = -11.2;
  {bx(FX - .38, FX + .38, 0, 1.9, FZ - .4, FZ + .4, blackM); bx(FX - .39, FX - .38, .1, 1.8, FZ - .34, FZ + .34, M({color: '#e8f6ff', emissive: '#9fe0ff', emissiveIntensity: .8}, false));
    for (let r_ = 0; r_ < 4; r_++) for (let k = 0; k < 5; k++) cy(FX - .42, FZ - .26 + k * .13, .035, .035, .2 + r_ * .42, .33 + r_ * .42, [rgbM2, redM, greenM, orangeM][r_], 10);
    pl(.7, 1.72, -PI / 2, FX - .46, .95, FZ, clearM); bx(FX - .39, FX - .37, 1.82, 1.86, FZ - .4, FZ + .4, rgbM);
    blk(FX - .5, FX + .5, FZ - .5, FZ + .5);}
  tip('edrink', FX - 1.0, FZ, 1.4, ['拿罐饮料', '饮料柜 · 体力 +12'], () => K.eat({n: '饮料柜的电解质饮料', id: 'home_edrink', st: 12, daily: 3, d: '电竞房饮料柜里冰着的', dailyMsg: '饮料柜空了，明天阿姨会来补货'}, r => {say('拿了一罐冰的电解质饮料', '体力 +' + r.gain); blip(520, .2);}));
  {const beanM = M({color: '#2f6fe0', roughness: .95, emissive: '#0a1a3a', emissiveIntensity: .25});
    for (const [x, z, m] of (skyHome?[[7.86,-10.17,kSofaM],[7.86,-12.49,beanM]]:[[11.6, -18.8, kSofaM], [13.6, -19.4, beanM]])) {sp(x, .3, z, .55, m, 1, .55, 1, 2); sp(x-(skyHome?.38:0), .55, z-(skyHome?0:.38), .42, m, skyHome?.55:1, .7, skyHome?1:.55, 1); blk(x - .55, x + .55, z - .6, z + .55);}}
  if(skyHome){
    for(const [j,z] of [-10.17,-12.49].entries())sitAt('bean'+j,7.86,z,[1,.42],[9.05,z],'窝进懒人沙发','侧看大屏与窗景',-.87,1.33);
  }else{
  sitAt('bean0', 11.6, -18.75, [0, 1], [11.6, -17.6], '窝进懒人沙发', '远远看大屏', -1.05, 1.5); sitAt('bean1', 13.6, -19.35, [0, 1], [13.6, -18.2], '窝进懒人沙发', '远远看大屏', -1.05, 1.5);
  }
  for (let k = 0; k < 5; k++) bx(12.25 + k * .09, 12.32 + k * .09, .41, .52 + rn() * .06, -10.95, -10.8, [redM, orangeM, greenM, rgbM2, camelM][k]);
  tip('snack', 12.5, -9.8, 1.4, ['吃包零食', '茶几上的零食 · 体力 +5'], () => K.eat({n: '茶几上的零食', id: 'home_snack', st: 5, daily: 3, d: '薯片、牛轧糖、馅饼', dailyMsg: '零食吃完了，明天阿姨会再买一些回来'}, r => say(pick(['吃了包薯片', '吃了两块牛轧糖（鼓浪屿特产）', '吃了一块馅饼（厦门特产）']), '体力 +' + r.gain)));
  tip('trophy', 16.9, -9.3, 1.4, ['看奖杯', '战队奖杯柜'], () => say('奖杯柜', pick(['「鹭岛杯」赛车赛 冠军', '思明区网吧联赛 亚军', '环岛路线上赛 最快单圈'])));

  // ---- KTV：果盘、铃鼓、骰盅、派对灯面板、酒水车、音箱 ----
  let party = false;
  {cy(KC - 1.3, -13.75, .11, .11, .42, .46, M({color: '#e8d6b0', roughness: .8}), 18); for (let k = 0; k < 5; k++) {const a = k / 5 * TAU; cy(KC - 1.3 + Math.cos(a) * .11, -13.75 + Math.sin(a) * .11, .025, .025, .43, .45, brassM, 8);}
    cy(KC + .45, -13.85, .07, .06, .42, .56, blackM, 14);
    bx(3.75, 4.05, 1.2, 1.45, NZ - .16, NZ - .13, darkM); bx(3.8, 4.0, 1.25, 1.4, NZ - .17, NZ - .16, rgbM);
    bx(4.5, 5.3, 0, .8, -20, -19.4, walnutM); for (let k = 0; k < 6; k++) cy(4.62 + k * .13, -19.7, .035, .035, .8, 1.05, k % 2 ? bottleGM : juiceM, 8); blk(4.4, 5.4, -20.1, -19.3);}
  tip('fruit', KC + 1.2, -12.5, 1.5, ['吃果盘', '芒果、西瓜、杨桃 · 体力 +6'], () => K.eat({n: 'KTV 的果盘', id: 'home_fruit', st: 6, daily: 2, d: '芒果、西瓜、杨桃', dailyMsg: '果盘吃光了，明天阿姨再切一盘'}, r => say('吃了几块水果', '体力 +' + r.gain)));
  tip('tamb', KC - 1.3, -12.5, 1.5, ['摇铃鼓', '给唱歌的人打节奏'], () => {jingle(); say('叮铃铃——', '给唱歌的人打着节奏'); K.emit('tamb');});
  tip('liar', KC + .45, -12.5, 1.5, ['摇骰盅', '玩「吹牛」'], () => {const d = Array.from({length: 5}, () => 1 + Math.floor(rn() * 6)), c = {}; d.forEach(v => {c[v] = (c[v] || 0) + 1;}); const [bv, bn] = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; clack(5); say(`开盅：${d.join(' ')}`, `最多的是 ${bn} 个 ${bv} · 可以喊「${bn + 1} 个 ${bv}」吹一把`);});
  tip('party', 3.9, -9.0, 1.3, () => [party ? '关掉派对灯' : '开派对灯', 'KTV 灯光面板'], () => {party = !party; blip(party ? 880 : 440); say(party ? '派对灯开了' : '派对灯关了');});
  tip('kdrink', 4.9, -18.6, 1.4, ['倒杯果汁', '酒水车 · 体力 +5'], () => K.eat({n: '酒水车的芭乐汁', id: 'home_juice', st: 5, daily: 3, d: 'KTV 酒水车上的一壶芭乐汁', dailyMsg: '芭乐汁倒完了，明天阿姨会再榨一壶'}, r => say('倒了杯芭乐汁', '体力 +' + r.gain)));
  tip('bass', KC + 2.95, -9.6, 1.3, ['拍拍音箱', '低音炮'], () => {thump(.7); say('咚——', '低音炮震得杯子都在抖');});

  // ---- 衣帽间：穿衣镜、鞋包柜、软凳、挂烫机 ----
  {cy(-11.4, -9.4, .015, .015, 0, 1.7, steelM, 6); cy(-11.4, -9.4, .18, .2, 0, .25, whiteM, 16); bx(-11.52, -11.28, 1.55, 1.75, -9.45, -9.35, whiteM); blk(-11.7, -11.1, -9.7, -9.1);}
  tip('mirror', -11.5, -11.5, 1.5, ['照照镜子 · 换装', '穿衣镜'], () => {if (ctx.wear) {ctx.wear.dress(); return;} say('镜子里的你', '穿着：' + curOutfit);});
  tip('shelf', -11.3, -17.5, 1.6, ['挑个包、换双鞋', '鞋包柜'], () => say('换好了', pick(['一双白色帆布鞋 + 帆布托特包', '一双乐福鞋 + 皮质公文包', '一双跑鞋 + 双肩包', '一双凉拖 + 草编包（去海边）'])));
  sitAt('otto', -9.6, -11.3, [1, 0], [-9.6, -12.5], '坐在软凳上', '换鞋', -.6, 1.3);
  tip('steamer', -11.4, -10.3, 1.2, ['熨一下衬衫', '挂烫机'], () => {K.puff(-11.4, U + 1.4, -9.4, 2); sizzle(); say('衬衫熨平了');});

  // ---- 桑拿：浇水、沙漏、冷水淋浴、毛巾架 ----
  const hg = new THREE.Group();
  {const glsM = M({color: '#f2e6c8', transparent: true, opacity: .45, roughness: .1, depthWrite: false}, false), sandM = M({color: '#e0b860', roughness: 1}, false);
    hg.add(new THREE.Mesh(new THREE.ConeGeometry(.06, .12, 12).translate(0, -.06, 0), glsM), new THREE.Mesh(new THREE.ConeGeometry(.06, .12, 12).rotateX(PI).translate(0, .06, 0), glsM), new THREE.Mesh(new THREE.ConeGeometry(.045, .07, 12).translate(0, -.085, 0), sandM));
    for (const y of [-.125, .125]) hg.add(new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .015, 14).translate(0, y, 0), cedarM));
    hg.position.set(-14.6, U + 1.6, NZ - .3); G.add(hg); bx(-14.75, -14.45, 1.4, 1.43, NZ - .45, NZ - .13, cedarM);
    cy(-16.9, -17.6, .025, .025, 0, 2.2, steelM, 8); add(new THREE.CylinderGeometry(.14, .14, .03, 18).translate(-16.75, U + 2.18, -17.6), steelM); bx(-16.95, -16.55, 2.2, 2.23, -17.62, -17.58, steelM);
    disc(-16.75, -17.6, .3, U + .02, darkStoneM, 20); disc(-16.75, -17.6, .06, U + .025, steelM, 10);
    bx(-17.9, -17.3, 0, 1.3, NZ - .5, NZ - .15, cedarM); for (let k = 0; k < 3; k++) bx(-17.85, -17.35, 1.3 + k * .07, 1.36 + k * .07, NZ - .45, NZ - .2, whiteM); blk(-18, -17.2, NZ - .6, NZ);}
  let hgT = -1, hgBase = 0;
  tip('ladle', -15.9, -12, 1.5, ['往石头上浇水', '蒸汽一下冒起来'], () => {K.puff(-16.8, U + .9, -12, 5); sizzle(); say('呲——', '蒸汽腾起来，温度又升了几度');});
  tip('hourglass', -15.0, -9.4, 1.4, ['翻沙漏', '计时 15 分钟'], () => {hgT = 0; blip(330); say('沙漏翻过来了', '蒸 15 分钟就出去冲个凉');});
  tip('cold', -16.2, -16.9, 1.4, ['冲个冷水', '蒸完冲凉 · 体力 +20'], () => K.use({n: '冲冷水', id: 'home_cold', st: 20, daily: 2, dailyMsg: '今天已经冲了两回凉，再冲要着凉了，明天再来'}, r => {sizzle(); say('哗——冷水浇下来', '一下子清醒了 · 体力 +' + r.gain);}));
  tip('towel', -17.0, -9.4, 1.3, ['拿条毛巾', '毛巾架'], () => say('拿了条干净毛巾', '先冲凉再进来蒸'));

  // ---- 健身房：哑铃、卧推凳、瑜伽垫、饮水机、壶铃、动感单车 ----
  let reps = 0, bikeD = 0;
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .05, 20).rotateZ(PI / 2), steelM);
  {const x = 16.6, z = 17.4; bx(x - .3, x + .3, 0, .06, z - .45, z + .6, darkM); cy(x, z - .2, .025, .025, .06, .9, steelM, 8); bx(x - .15, x + .15, .9, .96, z - .35, z - .05, blackM); cy(x, z + .45, .025, .025, .06, 1.05, steelM, 8);
    bx(x - .25, x + .25, 1.05, 1.09, z + .42, z + .5, blackM); bx(x - .02, x + .02, .3, .4, z - .2, z + .45, redM); wheel.position.set(x, U + .38, z + .45); G.add(wheel); blk(x - .35, x + .35, z - .55, z + .7);}
  tip('lift', 8.0, 11.5, 1.4, () => ['举哑铃', reps ? `已经举了 ${reps} 下` : '哑铃架'], () => {reps += 10; K.use({n: '举哑铃', st: -2}); thump(.15); say(`举了 ${reps} 下`, '手臂有点酸 · 体力 -2');});
  tip('bench', 14.7, 11.7, 1.3, ['卧推一组', '卧推凳'], () => {K.use({n: '卧推', st: -3}); thump(.2); say('卧推 10 个', '体力 -3');});
  XIA.push({id: 'yoga', lv: 1, x: 14.6, z: 14.6, r: 1.7, label: () => ['躺在瑜伽垫上拉伸', '体力慢慢恢复'], act: () => seat({kind: 'yoga', x: 14.6, z: 14.2, dy: -1.42, face: [0, 1], pitch: 1.15, out: [14.6, 16.2], hint: () => ['起来', '拉伸中 · 看着天花板深呼吸'], on: () => say('躺下拉伸', '深呼吸 · F 起来')})});
  tip('water', 17.4, 10.3, 1.3, ['接杯水', '饮水机 · 体力 +5'], () => K.eat({n: '饮水机的温开水', id: 'home_water', st: 5, daily: 3, d: '健身房饮水机接的一杯水', dailyMsg: '饮水机的水桶空了，明天送水师傅会来换'}, r => {blip(600, .3, .05); say('喝了杯水', '体力 +' + r.gain);}));
  tip('kb', 8.6, 15.9, 1.4, ['甩壶铃', ''], () => {K.use({n: '甩壶铃', st: -2}); thump(.2); say('甩了 15 个壶铃', '体力 -2');});
  XIA.push({id: 'bike', lv: 1, x: 16.6, z: 16.5, r: 1.4, label: () => ['骑动感单车', '朝着海骑'], act: () => seat({kind: 'bike', x: 16.6, z: 17.2, dy: .38, face: [0, 1], pitch: -.05, out: [16.6, 16.2], hint: () => ['下车', `骑了 ${(bikeD / 1000).toFixed(2)} 公里`], on: () => {bikeD = 0; say('动感单车', '对着海骑 · F 下车'); K.emit('bike');}})});

  // ---- 台球博饼间：球杆架、会饼柜、飞镖盘、看球的扶手椅、灯谜架 ----
  const cue = new THREE.Mesh(new THREE.CylinderGeometry(.006, .013, 1.3, 8).rotateX(PI / 2), M({color: '#c9a36a', roughness: .5}, false)); cue.visible = false; G.add(cue);
  let cueT = -1, cueHit = false;
  tip('cue', -15.7, 9.2, 1.4, ['挑根球杆', '球杆架'], () => say('挑了根 19 盎司的球杆', '去台球桌按 F 开球'));
  tip('cake', -7.7, 19.0, 1.5, ['吃块月饼', '会饼柜 · 体力 +10'], () => K.eat({n: '会饼柜的月饼', id: 'home_mooncake', st: 10, daily: 2, d: '绿豆饼、豆沙月饼、馅饼、五仁月饼', dailyMsg: '今天已经吃了两块月饼，剩下的留着中秋博饼用'}, r => say('吃了一块' + pick(['绿豆饼', '豆沙月饼', '馅饼（厦门特产）', '五仁月饼']), '体力 +' + r.gain)));
  const dartT = tex(cvs(256, 256, q => {const c = 128; for (let k = 0; k < 20; k++) {const a0 = (k - .5) / 20 * TAU - PI / 2, a1 = (k + .5) / 20 * TAU - PI / 2;
      for (const [r0, r1, col] of [[120, 110, k % 2 ? '#1f8a3a' : '#c8281e'], [110, 70, k % 2 ? '#f2e6c8' : '#151515'], [70, 62, k % 2 ? '#1f8a3a' : '#c8281e'], [62, 14, k % 2 ? '#f2e6c8' : '#151515']]) {q.fillStyle = col; q.beginPath(); q.arc(c, c, r0, a0, a1); q.arc(c, c, r1, a1, a0, true); q.fill();}}
    q.fillStyle = '#1f8a3a'; q.beginPath(); q.arc(c, c, 14, 0, 7); q.fill(); q.fillStyle = '#c8281e'; q.beginPath(); q.arc(c, c, 6, 0, 7); q.fill();
    q.fillStyle = '#ddd'; q.font = 'bold 13px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].forEach((n, k) => {const a = k / 20 * TAU - PI / 2; q.fillText(n, c + Math.cos(a) * 124, c + Math.sin(a) * 124);});}));
  dartT.wrapS = dartT.wrapT = THREE.ClampToEdgeWrapping;
  const DBX = -17.25, DBY = 1.73, darts = [];
  {bx(DBX - .3, DBX + .3, DBY - .3, DBY + .3, SZW + .1, SZW + .12, blackM); add(new THREE.CircleGeometry(.25, 40).translate(DBX, U + DBY, SZW + .125), M({map: dartT, roughness: .9}));
    for (let k = 0; k < 3; k++) {const d = new THREE.Group(); d.add(new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .12, 6).rotateX(PI / 2).translate(0, 0, .06), steelM), new THREE.Mesh(new THREE.ConeGeometry(.02, .04, 3).rotateX(-PI / 2).translate(0, 0, .13), [redM, greenM, rgbM2][k])); d.visible = false; G.add(d); darts.push(d);}}
  let dartN = 0, dartSum = 0;
  tip('dart', DBX, 10.8, 1.6, () => ['扔飞镖', dartN ? `这轮 ${dartSum} 分（${dartN}/3）` : '飞镖盘 · 三镖一轮'], () => {
    if (dartN >= 3) {dartN = 0; dartSum = 0; darts.forEach(d => {d.visible = false;});}
    const rr = Math.pow(rn(), .8) * .25, a = rn() * TAU, rp = rr / .25 * 128, SEC = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
    let sc = rp < 6 ? 50 : rp < 14 ? 25 : rp > 120 ? 0 : SEC[Math.round(((a + PI / 2) / TAU * 20 % 20 + 20) % 20) % 20] * (rp > 110 ? 2 : rp > 62 && rp < 70 ? 3 : 1);
    const d = darts[dartN]; d.position.set(DBX + Math.cos(a) * rr, U + DBY - Math.sin(a) * rr, SZW + .13); d.visible = true; dartN++; dartSum += sc; thump(.12);
    if (dartN === 3) say(`三镖 ${dartSum} 分`, dartSum >= 100 ? '好手感！' : '再按 F 拔镖重来'); else say(sc ? `${sc} 分` : '脱靶了', `第 ${dartN} 镖`);});
  for (const z of [11.4, 13.9]) {const x = -8.3; bx(x - .4, x + .4, .1, .44, z - .4, z + .4, camelM); bx(x + .3, x + .44, .44, .95, z - .4, z + .4, camelM); for (const s_ of [-1, 1]) bx(x - .4, x + .44, .44, .62, z + s_ * .4 - .06, z + s_ * .4, camelM); blk(x - .5, x + .5, z - .5, z + .5);}
  sitAt('pchair0', -8.35, 11.4, [-1, 0], [-9.5, 11.4], '坐扶手椅看球', '台球桌'); sitAt('pchair1', -8.35, 13.9, [-1, 0], [-9.5, 13.9], '坐扶手椅看球', '台球桌');
  {const x = -16.4, z = 16.4; for (const s_ of [-1, 1]) cy(x + s_ * .7, z, .035, .035, 0, 2.1, hongmuM, 8); bx(x - .78, x + .78, 2.08, 2.14, z - .04, z + .04, hongmuM);
    for (let k = 0; k < 5; k++) bx(x - .58 + k * .29, x - .48 + k * .29, 1.3 + (k % 2) * .12, 2.08, z - .006, z + .006, lanternM);
    for (const s_ of [-1, 1]) sp(x + s_ * .7, 2.32, z, .14, lanternM, 1, .85, 1); blk(x - .85, x + .85, z - .2, z + .2);}
  const RID = [['千里相逢（打一字）', '重'], ['一口咬掉牛尾巴（打一字）', '告'], ['上下合（打一字）', '卡'], ['有口难言（打一字）', '哑'], ['半个月亮（打一字）', '胖'], ['一人一张口，口下长只手（打一字）', '拿']];
  let ridI = 0, ridAns = false;
  tip('riddle', -16.4, 15.5, 1.5, () => [ridAns ? '看谜底' : '猜灯谜', '中秋灯谜'], () => {const [q, a] = RID[ridI % RID.length]; if (!ridAns) {say('灯谜：' + q, '想一想，再按 F 看谜底'); ridAns = true;} else {say('谜底：' + a, q); ridAns = false; ridI++;}});

  // ---- 客房：台灯、书桌、电视、衣柜、行李箱、窗边两张椅子、画 ----
  let gOn = true, tvOn = false;
  const tvC = document.createElement('canvas'); tvC.width = 256; tvC.height = 144; const tvT = new THREE.CanvasTexture(tvC); tvT.colorSpace = THREE.SRGBColorSpace;
  const tvM = M({color: '#05060a', emissive: '#ffffff', emissiveMap: tvT, emissiveIntensity: 0, roughness: .2}, false);
  const drawTV = () => {const q = tvC.getContext('2d'), gr = q.createLinearGradient(0, 0, 0, 144); gr.addColorStop(0, '#2a7ad0'); gr.addColorStop(1, '#0c2a5a'); q.fillStyle = gr; q.fillRect(0, 0, 256, 144);
    q.fillStyle = '#fff'; q.font = 'bold 18px "Microsoft YaHei",sans-serif'; q.fillText('厦门 · 天气预报', 14, 30); q.font = '14px "Microsoft YaHei",sans-serif';
    [['今天', '晴', '26℃'], ['明天', '多云', '25℃'], ['后天', '阵雨', '23℃']].forEach(([d, w, t], i) => {q.fillText(`${d}   ${w}   ${t}`, 20, 62 + i * 22);}); q.fillStyle = '#ffd23f'; q.beginPath(); q.arc(214, 64, 18, 0, 7); q.fill(); q.fillStyle = 'rgba(0,0,0,.4)'; q.fillRect(0, 126, 256, 18); q.fillStyle = '#fff'; q.font = '11px "Microsoft YaHei",sans-serif'; q.fillText('东南风 3 级 · 适合去环岛路骑车', 10, 139); tvT.needsUpdate = true;};
  {bx(6.0, 6.4, 0, .5, 13.7, 16.3, walnutM); bx(6.3, 6.38, 1.0, 2.12, 14.0, 16.0, blackM); pl(1.9, 1.02, -PI / 2, 6.295, 1.56, 15, tvM); blk(5.9, 6.5, 13.6, 16.4);
    bx(4.3, 4.9, 0, .7, 9.0, 9.35, M({color: '#3a6ea5', roughness: .4})); bx(4.5, 4.7, .7, .74, 9.15, 9.2, darkM); blk(4.2, 5.0, 8.9, 9.45);
    for (const x of [-2.2, 0]) {bx(x - .35, x + .35, .1, .44, 20.7, 21.4, velvetM); bx(x - .35, x + .35, .44, .9, 20.6, 20.74, velvetM); blk(x - .45, x + .45, 20.5, 21.5);}
    cy(-1.1, 21.1, .28, .28, .5, .54, marbleM, 18); cy(-1.1, 21.1, .04, .06, 0, .5, brassM, 8); blk(-1.45, -.75, 20.75, 21.45);}
  tip('glamp', -5.1, 17.3, 1.4, () => [gOn ? '关床头灯' : '开床头灯', ''], () => {gOn = !gOn; gLampM.emissiveIntensity = gOn ? 1.2 : 0; blip(gOn ? 700 : 500, .06, .05); say(gOn ? '床头灯开了' : '床头灯关了');});
  tip('desk', 2.1, 20.9, 1.4, ['写张明信片', '书桌'], () => say('写了张明信片', '「寄自厦门 · 窗外就是鹭江和鼓浪屿」'));
  sitAt('gchair', 3.6, 19.95, [0, 1], [2.2, 19.6], '坐到书桌前', '窗外就是海', -.5, 1.3);
  tip('tv', 4.4, 15.0, 1.8, () => [tvOn ? '关电视' : '开电视', '客房电视'], () => {tvOn = !tvOn; tvM.emissiveIntensity = tvOn ? 1 : 0; if (tvOn) drawTV(); say(tvOn ? '电视开了' : '电视关了', tvOn ? '厦门台 · 天气预报' : '');});
  tip('gwar', 5.0, 11.7, 1.4, ['打开衣柜', ''], () => say('衣柜里', '浴袍、拖鞋、备用被子都有'));
  tip('suit', 4.6, 10.0, 1.3, ['打开行李箱', ''], () => say('行李箱', '护照、相机、一张去鼓浪屿的船票'));
  sitAt('wchair0', -2.2, 21.05, [0, 1], [-2.2, 19.8], '坐窗边看海', '对面是鼓浪屿'); sitAt('wchair1', 0, 21.05, [0, 1], [0, 19.8], '坐窗边看海', '对面是鼓浪屿');
  tip('art2', 3.5, 9.4, 1.6, ['看画', ''], () => say('《深蓝海》', '金色的太阳落进鹭江'));

  // ---- 空中酒吧：窗边沙发、留声机 ----
  [-3.4, -1.4, 2.6, 4.6].forEach((z, i) => sitAt('lounge' + i, 15.65, z, [1, 0], [14.5, z], '坐窗边沙发', '看鹭江', -.5, 1.3));
  const gdisc = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .01, 24), blackM);
  {bx(17.35, 17.85, 0, .75, .35, .85, walnutM); bx(17.45, 17.75, .75, .88, .45, .75, walnutM); gdisc.position.set(17.6, U + .885, .6); G.add(gdisc);
    add(new THREE.ConeGeometry(.17, .42, 16, 1, true).rotateX(-.9).translate(17.6, U + 1.15, .42), M({color: '#c9a35a', metalness: .8, roughness: .3, side: DS})); cy(17.6, .5, .015, .015, .88, 1.0, brassM, 6); blk(17.3, 17.9, .3, .9);}
  tip('gramo', 16.6, .6, 1.4, () => [K.musicOn() ? '停掉留声机' : '放留声机', '黑胶 · 全屋背景音乐'], () => K.toggleMusic());

  // ---- 西厅：贵妃榻、书架、象棋桌、绿植、画；电梯厅一盆花 ----
  sitAt('chaise', -16.8, 4.6, [.35, 1], [-15.2, 5.9], '躺在贵妃榻上', '看海', -.75, 1.5);
  {bx(-18.0, -14.6, 0, 2.4, 7.42, 7.88, walnutM); for (const y of [.1, .6, 1.1, 1.6]) {bx(-17.95, -14.65, y - .03, y, 7.3, 7.42, walnutM); for (let x = -17.85; x < -14.8; x += .07 + rn() * .04) bx(x, x + .05, y, y + .3 + rn() * .12, 7.32, 7.42, clothC[Math.floor(rn() * clothC.length)]);} blk(-18.1, -14.5, 7.2, 7.95);}
  tip('read', -16.3, 6.4, 1.5, ['翻本书', '书架'], () => say('翻了本书', pick(['《厦门老照片》：鹭江道的骑楼一张张翻过去', '《鼓浪屿建筑图册》：八卦楼、菽庄花园', '《闽南话入门》：「食饱未？」是打招呼', '《中秋博饼规则》：四点红是状元'])));
  const xqT = tex(cvs(256, 256, q => {q.fillStyle = '#e8c98a'; q.fillRect(0, 0, 256, 256); q.strokeStyle = '#5a3a1a'; q.lineWidth = 2; for (let i = 0; i < 10; i++) {q.beginPath(); q.moveTo(24, 20 + i * 24); q.lineTo(232, 20 + i * 24); q.stroke();} for (let j = 0; j < 9; j++) {q.beginPath(); q.moveTo(24 + j * 26, 20); q.lineTo(24 + j * 26, 236); q.stroke();}
    q.fillStyle = '#e8c98a'; q.fillRect(26, 117, 204, 22); q.fillStyle = '#5a3a1a'; q.font = '16px KaiTi,serif'; q.textAlign = 'center'; q.fillText('楚 河        汉 界', 128, 134);
    for (const [x, y, t, red] of [[4, 0, '将', 0], [3, 2, '车', 0], [6, 1, '马', 0], [4, 9, '帅', 1], [1, 7, '炮', 1], [5, 6, '兵', 1], [7, 3, '车', 1]]) {q.fillStyle = '#f6e6c0'; q.beginPath(); q.arc(24 + x * 26, 20 + y * 24, 11, 0, 7); q.fill(); q.strokeStyle = red ? '#b3261e' : '#222'; q.stroke(); q.fillStyle = red ? '#b3261e' : '#222'; q.font = 'bold 13px KaiTi,serif'; q.fillText(t, 24 + x * 26, 25 + y * 24);}}));
  xqT.wrapS = xqT.wrapT = THREE.ClampToEdgeWrapping;
  {cy(-9.6, 3.2, .5, .5, .7, .74, hongmuM, 24); cy(-9.6, 3.2, .1, .2, 0, .7, hongmuM, 12); add(new THREE.PlaneGeometry(.62, .62).rotateX(-PI / 2).translate(-9.6, U + .745, 3.2), M({map: xqT, roughness: .8}));
    for (const x of [-10.5, -8.7]) {cy(x, 3.2, .2, .2, .4, .44, hongmuM, 14); cy(x, 3.2, .14, .16, 0, .4, hongmuM, 12); blk(x - .25, x + .25, 2.95, 3.45);} blk(-10.15, -9.05, 2.65, 3.75);}
  tip('chess', -9.6, 4.5, 1.5, ['下盘象棋', '红木棋桌'], () => {clack(1); say('摆了一盘残局', pick(['红先：车马冷着', '「七星聚会」残局', '马后炮，将军！']));});
  [[-17.2, -6.4], [-8, 6.6], [8, 6.6], [17.4, -6.6]].forEach(([x, z], i) => tip('plant' + i, x + (x < 0 ? .9 : -.9), z, 1.4, ['给绿植浇水', '琴叶榕'], () => {K.puff(x, U + .9, z, 1.2); say('浇了点水', '叶子更绿了')}));
  tip('art1', -7.3, -1, 1.8, ['看画', ''], () => say('《金箔圆》', '几个金色、深蓝的圆叠在一起，像月亮落在海上'));
  {bx(2.4, 4.0, .8, .84, 7.45, 7.85, marbleM); for (const x of [2.5, 3.9]) bx(x - .03, x + .03, 0, .8, 7.55, 7.75, brassM); cy(3.2, 7.65, .09, .06, .84, 1.12, whiteM, 14); for (let k = 0; k < 7; k++) sp(3.2 + (rn() - .5) * .3, 1.2 + rn() * .15, 7.65 + (rn() - .5) * .15, .06, k % 3 ? M({color: '#d8308a', roughness: .7}) : greenM, 1, 1, 1, 0); blk(2.3, 4.1, 7.35, 7.95);}
  tip('flower', 3.2, 6.6, 1.4, ['闻闻花', '三角梅'], () => say('三角梅', '厦门的市花，街边到处开着'));

  // ---- 地上的暖色光斑：晚上筒灯、吊灯底下一圈暖光 ----
  const poolTx = tex(cvs(128, 128, (q, w, h) => {const g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h);}));
  poolTx.wrapS = poolTx.wrapT = THREE.ClampToEdgeWrapping;
  const pmat = c => new THREE.MeshBasicMaterial({map: poolTx, color: c, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false});
  const dlPoolM = pmat('#ffd7a0'), lampPoolM = pmat('#ffcf8a'), redPoolM = pmat('#ff5a3a');
  const pools = (pts, mat) => {const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), mat, pts.length); pts.forEach(([x, y, z, s_], i) => im.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.identity(), SV2.set(s_, 1, s_)))); im.renderOrder = 3; G.add(im); return im;};
  pools([...UDL.map(([x, z]) => [x, U + .03, z, 2.6]), ...(K.DLP || []).map(([x, z]) => [x, .045, z, 2.6])], dlPoolM);
  pools([...[-.8, 0, .8].map(d => [PTX, U + .83, PTZ + d, 1.1]), ...[-3, -1, 1].map(z => [7.9, U + 1.095, z, .9]), ...[-11, -15, -19].map(z => [-9.6, U + .03, z, 2.0]), [-6.05, U + .6, 13.15, .7], [-6.05, U + .6, 16.85, .7]], lampPoolM);
  pools([[BBX, U + .785, BBZ, 1.6], [BBX, U + .03, BBZ, 3.4]], redPoolM);

  // ---- 赛车的引擎声、氮气、撞车 ----
  let eng = null, lastCrash = 0, lastBoost = 0;
  function engine(on) {const a = AC(); if (!a) return;
    if (on && !eng) {const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(a.destination); o.start(); o2.start(); eng = {o, o2, f, g};}
    if (!on && eng) {const e = eng; eng = null; e.g.gain.setTargetAtTime(0, a.currentTime, .05); setTimeout(() => {try {e.o.stop(); e.o2.stop();} catch (_) {}}, 400);}}
  function engineTick() {const a = AC(); if (!a || !eng) return; const S = PCS[pcI].S, k = Math.min(1.3, S.v / 12000), f0 = 42 + k * 120 + (S.boost > 0 ? 30 : 0), t = a.currentTime;
    eng.o.frequency.setTargetAtTime(f0, t, .06); eng.o2.frequency.setTargetAtTime(f0 * .5, t, .06); eng.f.frequency.setTargetAtTime(280 + k * 1500, t, .08); eng.g.gain.setTargetAtTime(S.playing ? .045 : .012, t, .1);
    if (S.crash > 0 && lastCrash <= 0) thump(.7); lastCrash = S.crash;
    if (S.boost > 0 && lastBoost <= 0) {const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(900, t + .5); g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + .75);}
    lastBoost = S.boost;}

  // ---- 这一批东西的每帧 ----
  let bobOn = false;
  function xframe(dt, P, lvl, st, up) {
    if (!bobOn) {bobOn = true; ctx.onWalk.push(Q_ => {const s_ = K.getSt(); if (!s_) return; if (s_.kind === 'run') Q_.y += Math.abs(Math.sin(TT * 8.5)) * .05; else if (s_.kind === 'bike') Q_.y += Math.sin(TT * 6) * .012; else if (s_.kind === 'massage') Q_.y += Math.sin(TT * 38) * .006;});}
    const night = ctx.getTod && ctx.getTod() === 'night';
    dlPoolM.opacity = Math.min(1, downM.emissiveIntensity / 1.3) * (night ? .42 : .07); lampPoolM.opacity = Math.min(1.2, globeM.emissiveIntensity / 1.2) * (night ? .6 : .14); redPoolM.opacity = night ? .5 : .12;
    const playing = st && st.kind === 'pc' && PCS[pcI].game && PCS[pcI].game.id === 'racer'; if (playing) {engine(true); engineTick();} else if (eng) engine(false);   // 引擎声只在玩赛车时有
    if (st && st.kind === 'yoga') K.rest(dt, 3);
    if (st && st.kind === 'bike') {bikeD += dt * 7; wheel.rotation.x += dt * 14; K.rest(dt, -.3);}
    if (K.musicOn && K.musicOn()) gdisc.rotation.y += dt * 3.5;
    // 抓娃娃
    if (clawT >= 0) {clawT += dt; const t = clawT; let x = 0, z = 0, y = 1.85, o = .5;
      if (t < .8) {const k = t / .8; x = clawTo[0] * k; z = clawTo[1] * k;}
      else if (t < 1.6) {x = clawTo[0]; z = clawTo[1]; y = 1.85 - (t - .8) / .8 * .62;}
      else if (t < 1.9) {x = clawTo[0]; z = clawTo[1]; y = 1.23; o = .5 - (t - 1.6) / .3 * .5;}
      else if (t < 2.7) {x = clawTo[0]; z = clawTo[1]; y = 1.23 + (t - 1.9) / .8 * .62; o = 0;}
      else if (t < 3.4) {const k = (t - 2.7) / .7; x = clawTo[0] + (-.3 - clawTo[0]) * k; z = clawTo[1] + (.25 - clawTo[1]) * k; o = 0;}
      else {x = -.3; z = .25;}
      claw.position.set(CLX + x, U + y, CLZ + z); for (const f of claw.children) if (f.userData.a !== undefined) {f.rotation.z = -Math.cos(f.userData.a) * o; f.rotation.x = Math.sin(f.userData.a) * o;}
      const carry = (clawWin && t > 1.9 && t < 3.4) || (!clawWin && t > 1.9 && t < 2.25);
      prize.visible = carry; if (carry) prize.position.set(CLX + x, U + y - .13, CLZ + z);
      if (t > 3.8) {clawT = -1; prize.visible = false; claw.position.set(CLX, U + 1.85, CLZ); if (clawWin) {const pz = pick(PRIZES), pn = pz.replace(/（.*）$/, ''), gm = ctx.game, got = gm && gm.consume ? gm.consume({n: pn, kind: 'bag', id: '娃娃·' + pn, where: '帝景苑', key: '帝景苑·抓娃娃', d: '在自家电竞房的抓娃娃机里抓到的'}) : null; say('抓到了！', '一只' + pz + (got && got.ok ? ' · 放进背包了' : '')); const a = AC(); if (a) [784, 988, 1175].forEach((f, i) => snd(f, a.currentTime + i * .1, .25, .1));} else say('差一点……', '爪子一松掉下去了，再来一次');}}
    // 投篮
    if (hT >= 0) {hT += dt; const x0 = HX, y0 = 1.3, z0 = HZ + 2.6, x1 = HX + (hIn ? 0 : .2), y1 = 2.05, z1 = HZ + .5 + (hIn ? 0 : .12); hball.visible = true;
      if (hT < .75) {const k = hT / .75; hball.position.set(x0 + (x1 - x0) * k, U + y0 + (y1 - y0) * k + Math.sin(k * PI) * .9, z0 + (z1 - z0) * k);}
      else {const t2 = hT - .75; hball.position.set(x1 + (hIn ? 0 : t2 * .8), U + Math.max(.9, y1 - t2 * t2 * 6), z1 + t2 * 1.6);
        if (!hDone) {hDone = true; if (hIn) {hScore++; hStreak++; drawHS(hScore); blip(1046, .15); say(hStreak >= 3 ? `连进 ${hStreak} 个！` : '进了！', `一共 ${hScore} 个`);} else {hStreak = 0; thump(.2); say('打铁了', '再来');}}}
      if (hT > 1.5) {hT = -1; hball.visible = false;}}
    // 沙漏
    if (hgT >= 0) {hgT += dt; const k = Math.min(1, hgT / .6); hg.rotation.z = hgBase + k * PI; if (k >= 1) {hgBase += PI; hgT = -1;}}
    // 台球出杆
    if (cueT >= 0) {cueT += dt; const back = cueT < .55 ? .04 + cueT / .55 * .22 : Math.max(-.02, .26 - (cueT - .55) * 4);
      cue.position.set(PTX + PB[0].x, U + .825 + BR + .03, PTZ + PB[0].z - BR - back - .65);
      if (cueT > .62 && !cueHit) {cueHit = true; PB[0].vz = 6.2 + rn(); PB[0].vx = (rn() - .5) * .25; poolRun = true; poolIn = 0; poolT = 0; thump(.25); clack(3);}
      if (cueT > 1.1) {cueT = -1; cue.visible = false; cueHit = false;}}
  }

  // =================== 第三批：门、东厅西厅、健身房和客房再补满 ===================
  // ---- 各房间门口的推拉门：人走近自动滑开 ----
  const frostM = M({color: '#eef3f4', transparent: true, opacity: .6, roughness: .35, emissive: '#55585a', emissiveIntensity: .2}, false);
  const DOORS = [];
  const mkDoor = (x0, x1, z, side, pm) => {const g = new THREE.Group(), w = x1 - x0 - .04;
    const pan = new THREE.Mesh(new THREE.BoxGeometry(w, 2.66, .05), pm); pan.position.y = 1.33; pan.castShadow = true;
    const gl = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.9, .056), frostM); gl.position.set(-w / 2 + .32, 1.42, 0);
    const h = new THREE.Mesh(new THREE.BoxGeometry(.03, .55, .08), brassM); h.position.set(-w / 2 + .12, 1.05, 0);
    g.add(pan, gl, h); g.position.set((x0 + x1) / 2, U, z + side * .15); G.add(g); DOORS.push({g, x: (x0 + x1) / 2, z, w: x1 - x0, k: 0});};
  mkDoor(...gSa, NZ, 1, cedarM); mkDoor(...gCl, NZ, 1, walnutM); mkDoor(...gKt, NZ, 1, blackM); mkDoor(...gEs, NZ, 1, blackM);
  mkDoor(...gPo, SZW, -1, walnutM); mkDoor(...gGu, SZW, -1, walnutM); mkDoor(...gGy, SZW, -1, walnutM);

  // ---- 东厅：落地圆柱鱼缸 ----
  const CAX = 12.4, CAZ = -2.0, CAR = .78, NCF = 14;
  {cy(CAX, CAZ, CAR + .12, CAR + .15, 0, .55, walnutM, 36); cy(CAX, CAZ, CAR + .14, CAR + .14, .55, .6, brassM, 36); cy(CAX, CAZ, CAR + .12, CAR + .12, HU - .55, HU, walnutM, 36); cy(CAX, CAZ, CAR + .13, CAR + .13, HU - .6, HU - .55, brassM, 36);
    cy(CAX, CAZ, CAR, CAR, .6, .75, M({color: '#e6d6b0', roughness: 1}), 30);
    for (let k = 0; k < 7; k++) {const a = k / 7 * TAU, r = .3 + (k % 3) * .12, h = .3 + rn() * .5; add(new THREE.ConeGeometry(.06 + rn() * .05, h, 6).translate(CAX + Math.cos(a) * r, U + .75 + h / 2, CAZ + Math.sin(a) * r), k % 2 ? greenM : M({color: '#e07a5f', roughness: .8}));}
    const w = new THREE.Mesh(new THREE.CylinderGeometry(CAR, CAR, HU - 1.15, 36, 1, true).translate(CAX, U + .6 + (HU - 1.15) / 2, CAZ), M({color: '#5fc6e0', transparent: true, opacity: .3, roughness: .05, emissive: '#1a6a8a', emissiveIntensity: .5, side: DS, depthWrite: false}, false)); w.renderOrder = 2; G.add(w);
    add(new THREE.TorusGeometry(CAR + .02, .02, 6, 40).rotateX(PI / 2).translate(CAX, U + HU - .62, CAZ), poolLed());
    blk(CAX - CAR - .25, CAX + CAR + .25, CAZ - CAR - .25, CAZ + CAR + .25);}
  function poolLed() {return M({color: '#bff4ff', emissive: '#6fe0ff', emissiveIntensity: 1.6}, false);}
  const cfB = new THREE.InstancedMesh(new THREE.SphereGeometry(.06, 10, 8).scale(1, .75, 1.9), M({color: '#ffffff', roughness: .4, emissive: '#222222', emissiveIntensity: .3}, false), NCF); cfB.frustumCulled = false;
  {const cols = ['#ff7f2a', '#2f6fe0', '#ffd23f', '#ff4d6d', '#2fd0c8', '#f2f2f2']; for (let i = 0; i < NCF; i++) cfB.setColorAt(i, new THREE.Color(cols[i % cols.length])); G.add(cfB);}
  const CF = Array.from({length: NCF}, (_, i) => ({a: rn() * TAU, r: .25 + rn() * .4, y: 1.0 + rn() * (HU - 2.0), sp: (.3 + rn() * .4) * (i % 2 ? 1 : -1)}));
  let cfFeed = 0;
  tip('cfish', CAX - 1.25, CAZ, 1.5, ['喂鱼', '圆柱鱼缸'], () => {cfFeed = 8; say('撒了点鱼食', '鱼都游到上面来抢了'); K.emit('cfish');});

  // ---- 东厅：两张按摩椅 ----
  const mchM = M({color: '#3b2a20', roughness: .55, emissive: '#120a06', emissiveIntensity: .2});
  mchM.userData.soft = true;
  let msT = 0;
  for (const x of [11.6, 13.4]) {const z = -7.05;
    bx(x - .4, x + .4, 0, .3, z - .55, z + .55, darkM); bx(x - .36, x + .36, .3, .5, z - .25, z + .25, mchM); add(new THREE.BoxGeometry(.74, .95, .2).rotateX(-.35).translate(x, U + .9, z - .45), mchM);
    add(new THREE.BoxGeometry(.6, .1, .55).rotateX(.55).translate(x, U + .33, z + .48), mchM); for (const s_ of [-1, 1]) bx(x + s_ * .4 - .06, x + s_ * .4 + .06, .3, .72, z - .35, z + .25, mchM); bx(x + .34, x + .46, .72, .76, z - .1, z + .1, rgbM2);
    blk(x - .5, x + .5, z - .75, z + .8);
    XIA.push({id: 'massage' + (x > 12 ? 1 : 0), lv: 1, x, z: z + 1.2, r: 1.4, label: () => ['坐按摩椅', '全身按摩 · 体力慢慢恢复'], act: () => seat({kind: 'massage', x, z: z - .05, dy: -.55, face: [0, 1], pitch: .12, out: [x, z + 1.3], hint: () => ['起来', `按摩中 · ${Math.floor(msT)} 秒 · 体力慢慢恢复`], on: () => {msT = 0; say('按摩椅', '揉捏模式 · F 起来'); K.emit('massage');}})});}

  // ---- 东厅：迷你高尔夫果岭 ----
  const PGX0 = 10.4, PGX1 = 14.4, PGZ0 = 3.0, PGZ1 = 7.0, HLX = 13.8, HLZ = 5.0, TEEX = 11.0, TEEZ = 5.0;
  const turfT = tex(cvs(64, 64, (q, w, h) => {for (let x = 0; x < w; x += 16) {q.fillStyle = x % 32 ? '#4a9a3a' : '#57ab45'; q.fillRect(x, 0, 16, h);} noise(q, w, h, 300, .12);}), [3, 3]);
  const gball = new THREE.Mesh(new THREE.IcosahedronGeometry(.022, 1), whiteM);
  {add(new THREE.PlaneGeometry(PGX1 - PGX0, PGZ1 - PGZ0).rotateX(-PI / 2).translate((PGX0 + PGX1) / 2, U + .014, (PGZ0 + PGZ1) / 2), M({map: turfT, roughness: 1, emissive: '#0c2a08', emissiveIntensity: .25}, false));
    for (const [a, b, c, d] of [[PGX0 - .05, PGX1 + .05, PGZ0 - .05, PGZ0], [PGX0 - .05, PGX1 + .05, PGZ1, PGZ1 + .05], [PGX0 - .05, PGX0, PGZ0, PGZ1], [PGX1, PGX1 + .05, PGZ0, PGZ1]]) bx(a, b, 0, .05, c, d, walnutM);
    disc(HLX, HLZ, .06, U + .017, blackM, 18); cy(HLX, HLZ, .007, .007, 0, 1.15, whiteM, 6);
    add(new THREE.PlaneGeometry(.3, .19).translate(HLX + .15, U + 1.05, HLZ), M({color: '#d6281e', side: DS}, false));
    disc(TEEX, TEEZ, .12, U + .016, whiteM, 16);
    add(new THREE.CylinderGeometry(.008, .008, .9, 6).rotateZ(.25).translate(PGX0 + .2, U + .45, PGZ1 - .3), steelM); bx(PGX0 + .02, PGX0 + .14, 0, .04, PGZ1 - .36, PGZ1 - .3, blackM);
    gball.position.set(TEEX, U + .036, TEEZ); G.add(gball);}
  const gb = {x: TEEX, z: TEEZ, vx: 0, vz: 0, on: false, sunk: false, drop: 0};
  let putts = 0, sunkN = 0;
  tip('putt', TEEX - .6, TEEZ, 1.5, () => ['推一杆', putts ? `推了 ${putts} 杆 · 进了 ${sunkN} 个` : '迷你果岭 · 推杆进洞'], () => {
    if (gb.on) return; if (gb.sunk) {gb.sunk = false; gb.x = TEEX; gb.z = TEEZ; gb.drop = 0;}
    const dx = HLX - gb.x, dz = HLZ - gb.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx) + (rn() - .5) * .14, v = Math.sqrt(2 * .9 * d) * (.88 + rn() * .3);
    gb.vx = Math.cos(a) * v; gb.vz = Math.sin(a) * v; gb.on = true; putts++; blip(1500, .04, .06); K.emit('putt');});

  // ---- 西厅：乒乓球桌 ----
  const PPX = -9.2, PPZ = -2.5, ppBall = new THREE.Mesh(new THREE.IcosahedronGeometry(.02, 1), M({color: '#ffffff', emissive: '#ffffff', emissiveIntensity: .3}, false));
  const padA = new THREE.Group(), padB = new THREE.Group();
  {const ttM = M({color: '#1f4f8a', roughness: .6, emissive: '#061830', emissiveIntensity: .25});
    bx(PPX - .76, PPX + .76, .72, .76, PPZ - 1.37, PPZ + 1.37, ttM); bx(PPX - .76, PPX + .76, .76, .762, PPZ - .01, PPZ + .01, whiteM);
    for (const s_ of [-1, 1]) {bx(PPX + s_ * .74 - .02, PPX + s_ * .74 + .02, .76, .762, PPZ - 1.37, PPZ + 1.37, whiteM); bx(PPX - .76, PPX + .76, .76, .762, PPZ + s_ * 1.35 - .02, PPZ + s_ * 1.35 + .02, whiteM);}
    bx(PPX - .005, PPX + .005, .76, .762, PPZ - 1.37, PPZ + 1.37, whiteM);
    add(new THREE.BoxGeometry(1.66, .15, .01).translate(PPX, U + .835, PPZ), M({color: '#f0f0f0', transparent: true, opacity: .7, side: DS}, false));
    for (const [a, b] of [[-.6, -1.1], [.6, -1.1], [-.6, 1.1], [.6, 1.1]]) bx(PPX + a - .03, PPX + a + .03, 0, .72, PPZ + b - .03, PPZ + b + .03, darkM);
    for (const [g, m] of [[padA, redM], [padB, blackM]]) {g.add(new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .015, 16).rotateX(PI / 2), m), new THREE.Mesh(new THREE.BoxGeometry(.03, .1, .02).translate(0, -.12, 0), walnutM)); G.add(g);}
    padA.position.set(PPX + .2, U + .77, PPZ - 1.25); padA.rotation.x = -PI / 2; padB.position.set(PPX - .2, U + .77, PPZ + 1.25); padB.rotation.x = -PI / 2;
    ppBall.position.set(PPX, U + .78, PPZ - .9); G.add(ppBall);
    blk(PPX - .85, PPX + .85, PPZ - 1.45, PPZ + 1.45);}
  let ppT = -1, ppN = 0, ppHit = 0;
  tip('pingpong', PPX, PPZ - 2.1, 1.6, () => [ppT >= 0 ? '正在对打…' : '打乒乓球', '和陪练打几个回合'], () => {if (ppT >= 0) return; ppT = 0; ppN = 4 + Math.floor(rn() * 12); ppHit = 0; K.emit('pingpong');});

  // ---- 健身房再补：深蹲架、划船机、拳套、体重秤、跳箱、健身球 ----
  let glovesOn = false, rowN = 0, squats = 0;
  {const x = 10.6, z = 10.6; for (const [a, b] of [[-.6, -.6], [.6, -.6], [-.6, .6], [.6, .6]]) bx(x + a - .04, x + a + .04, 0, 2.3, z + b - .04, z + b + .04, darkM);
    for (const s_ of [-1, 1]) {bx(x - .64, x + .64, 2.26, 2.32, z + s_ * .6 - .04, z + s_ * .6 + .04, darkM); bx(x + s_ * .6 - .04, x + s_ * .6 + .04, 2.26, 2.32, z - .64, z + .64, darkM);}
    bx(x - .95, x + .95, 1.38, 1.42, z + .45, z + .49, steelM); for (const s_ of [-1, 1]) for (const [r_, o] of [[.22, .74], [.17, .8]]) add(new THREE.CylinderGeometry(r_, r_, .05, 18).rotateZ(PI / 2).translate(x + s_ * o, U + 1.4, z + .47), blackM);
    bx(x - .6, x + .6, 0, .02, z - .6, z + .6, M({color: '#5a4030', roughness: .8}, false)); blk(x - .7, x + .7, z - .7, z + .7);}
  tip('squat', 10.6, 12.0, 1.4, () => ['深蹲一组', squats ? `已经蹲了 ${squats} 个` : '深蹲架 · 杠铃 60 公斤'], () => {squats += 8; K.use({n: '深蹲', st: -4}); thump(.25); say(`深蹲 8 个（一共 ${squats} 个）`, '腿有点抖 · 体力 -4');});
  const rowSeat = new THREE.Mesh(new THREE.BoxGeometry(.3, .08, .32), blackM);
  {bx(10.95, 11.15, 0, .3, 12.7, 15.1, darkM); cy(11.05, 15.35, .22, .22, .05, .5, blackM, 20); bx(10.85, 11.25, .3, .36, 14.75, 14.95, steelM); bx(10.8, 11.3, .58, .62, 15.0, 15.08, blackM);
    rowSeat.position.set(11.05, U + .38, 13.3); G.add(rowSeat); blk(10.8, 11.3, 12.6, 15.6);}
  XIA.push({id: 'row', lv: 1, x: 11.9, z: 13.4, r: 1.4, label: () => ['划船机', '练背 · 坐上去划'], act: () => seat({kind: 'row', x: 11.05, z: 13.3, dy: -.45, face: [0, 1], pitch: -.1, out: [12.1, 13.3], hint: () => ['下来', `划了 ${Math.floor(rowN)} 下`], on: () => {rowN = 0; say('划船机', '腿蹬、身体后仰、手拉 · F 下来'); K.emit('row');}})});
  {cy(17.7, 13.8, .02, .02, 0, 1.5, steelM, 6); cy(17.7, 13.8, .18, .18, 0, .03, darkM, 14); for (const s_ of [-1, 1]) sp(17.7 + s_ * .09, 1.35, 13.8, .1, redM, 1, 1.15, .85, 1); blk(17.45, 17.95, 13.55, 14.05);}
  tip('gloves', 17.0, 13.8, 1.3, () => [glovesOn ? '摘下拳套' : '戴上拳套', glovesOn ? '' : '戴上打沙袋更有劲'], () => {glovesOn = !glovesOn; say(glovesOn ? '戴上了拳套' : '摘下了拳套', glovesOn ? '去打沙袋试试' : '');});
  {bx(7.8, 8.25, 0, .05, 8.95, 9.35, M({color: '#e8e8e8', roughness: .3}, false)); bx(7.92, 8.13, .05, .052, 9.05, 9.15, tmScrM); blk(7.75, 8.3, 8.9, 9.4);}
  tip('scale', 8.0, 9.9, 1.2, ['称体重', '体重秤'], () => {blip(900, .08, .05); say(`${(62 + rn() * 12).toFixed(1)} 公斤`, '比上周轻了一点');});
  {bx(12.4, 13.0, 0, .6, 9.0, 9.5, M({color: '#b88a5a', roughness: .8})); blk(12.3, 13.1, 8.9, 9.6);}
  tip('jump', 12.7, 10.2, 1.2, ['跳箱子', '跳箱 60 厘米'], () => {K.use({n: '跳箱', st: -2}); thump(.3); say('跳了 10 次箱子', '体力 -2');});
  sp(9.4, .33, 13.6, .33, M({color: '#3f7fd8', roughness: .4}), 1, 1, 1, 2); blk(9.05, 9.75, 13.25, 13.95);
  sitAt('fitball', 9.4, 13.6, [0, 1], [9.4, 14.7], '坐在健身球上', '练核心', -.8, 1.3);

  const flM = flMat();
  // ---- 客房再补：沙发茶几（对着电视）、梳妆台、落地灯、绿植、纱帘 ----
  {const sx = 1.6; bx(sx - .45, sx + .45, .12, .45, 13.6, 16.4, linenM); bx(sx - .45, sx - .2, .45, .95, 13.6, 16.4, linenM); for (const z of [13.6, 16.4]) bx(sx - .45, sx + .45, .12, .7, z - (z < 15 ? 0 : .2), z + (z < 15 ? .2 : 0), linenM); bx(sx - .43, sx + .43, 0, .12, 13.62, 16.38, darkM);
    for (const z of [14.3, 15.0, 15.7]) bx(sx - .2, sx - .06, .45, .8, z - .3, z + .3, z === 15 ? camelM : velvetM); blk(sx - .55, sx + .55, 13.5, 16.5);
    bx(2.6, 3.6, .36, .4, 14.4, 15.6, marbleM); for (const [a, b] of [[2.65, 14.45], [3.55, 14.45], [2.65, 15.55], [3.55, 15.55]]) bx(a - .02, a + .02, 0, .36, b - .02, b + .02, brassM); blk(2.5, 3.7, 14.3, 15.7);
    K.books(3.1, U + .4, 15.2, 2); sp(2.9, .46, 14.75, .07, orangeM, 1, 1, 1, 0); add(new THREE.PlaneGeometry(4.2, 3.4).rotateX(-PI / 2).translate(2.6, U + .02, 15), rugBedM);
    bx(-5.85, -4.45, 0, .76, SZW + .12, SZW + .58, whiteM); bx(-5.88, -4.42, .76, .79, SZW + .1, SZW + .6, marbleM); bx(-5.75, -4.55, .9, 1.85, SZW + .1, SZW + .12, brassM); mirror(1.1, .85, 0, -5.15, 1.375, SZW + .125);
    for (let k = 0; k < 4; k++) cy(-5.6 + k * .12, SZW + .4, .025, .02, .79, .88 + (k % 2) * .05, [whiteM, juiceM, brassM, M({color: '#d86f97'})][k], 8);
    cy(-5.15, SZW + 1.05, .2, .2, .42, .46, velvetM, 16); cy(-5.15, SZW + 1.05, .04, .06, 0, .42, brassM, 8); blk(-6.0, -4.3, SZW + .05, SZW + .7);
    cy(1.4, 21.7, .16, .16, 0, .03, brassM, 14); cy(1.4, 21.7, .015, .015, .03, 1.55, brassM, 6); cy(1.4, 21.7, .2, .26, 1.5, 1.8, linenM, 18); disc(1.4, 21.7, .19, U + 1.51, flM, 16); blk(1.2, 1.6, 21.5, 21.9);
    cy(-5.4, 22.0, .32, .26, 0, .6, whiteM, 16); sp(-5.4, 1.15, 22.0, .55, greenM, 1, 1.3, 1); sp(-5.2, 1.6, 21.85, .35, greenM); blk(-5.8, -5.0, 21.6, 22.4);}
  function flMat() {return M({color: '#fff6e4', emissive: '#ffd79a', emissiveIntensity: 1.2, roughness: .3}, false);}
  sitAt('gsofa', 1.75, 15.0, [1, 0], [3.9, 13.4], '坐沙发看电视', '客房电视', -.5, 1.6, 2.2, 15.0);
  sitAt('vanity', -5.15, SZW + 1.05, [0, -1], [-5.15, SZW + 2.0], '坐到梳妆台前', '照照镜子', -.6, 1.3, -5.15, SZW + 1.4);
  let flOn = true;
  tip('flamp', 1.4, 20.9, 1.3, () => [flOn ? '关落地灯' : '开落地灯', ''], () => {flOn = !flOn; flM.emissiveIntensity = flOn ? 1.2 : 0; say(flOn ? '落地灯开了' : '落地灯关了');});
  tip('gplant', -4.5, 21.6, 1.3, ['给绿植浇水', '天堂鸟'], () => {K.puff(-5.4, U + .9, 22, 1.2); say('浇了点水', '叶子更绿了');});
  const sheer2 = M({color: '#efe6d6', transparent: true, opacity: .84, roughness: 1, side: DS, depthWrite: false, emissive: '#6a6152', emissiveIntensity: .35}, false);
  const gcur = [];
  {const n = 8, x0 = -6.2, x1 = 6.2, z = hs - .62, w = (x1 - x0) / n; bx(x0 - .05, x1 + .05, HU - .52, HU - .46, z - .03, z + .03, brassM);
    for (let i = 0; i < n; i++) {const geo = new THREE.PlaneGeometry(w * 1.05, HU - .62, 8, 1), p = geo.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) / w * PI * 4) * .06); geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, sheer2); m.position.set(0, U + (HU - .62) / 2 + .02, z); m.renderOrder = 3; G.add(m); gcur.push({m, cx: x0 + w * (i + .5), ox: i < n / 2 ? x0 + .4 + i * .1 : x1 - .4 - (n - 1 - i) * .1});}}
  let gcT = 0, gcGoal = 0;
  tip('gcurtain', -5.1, 12.9, 1.4, () => [gcGoal ? '拉开窗帘' : '拉上窗帘', '客房纱帘'], () => {gcGoal = gcGoal ? 0 : 1; say(gcGoal ? '纱帘慢慢合上' : '纱帘拉开，海景回来了');});

  // ---- 这一批的每帧 ----
  function xframe2(dt, P, lvl, st, up, lx, lz) {
    for (const d of DOORS) {const near = up && Math.hypot(lx - d.x, lz - d.z) < 2.4; d.k += ((near ? 1 : 0) - d.k) * Math.min(1, dt * 5); d.g.position.x = d.x + d.k * (d.w - .12);}
    // 圆柱鱼缸
    if (cfFeed > 0) cfFeed -= dt;
    for (let i = 0; i < NCF; i++) {const f = CF[i]; f.a += dt * f.sp * (cfFeed > 0 ? 1.8 : 1); const yt = cfFeed > 0 ? HU - .9 - (i % 4) * .08 : f.y; f.cy = (f.cy ?? f.y) + (yt - (f.cy ?? f.y)) * Math.min(1, dt * 1.5);
      const x = CAX + Math.cos(f.a) * f.r, z = CAZ + Math.sin(f.a) * f.r; Q.setFromEuler(EU.set(0, -f.a + (f.sp > 0 ? 0 : PI), 0)); cfB.setMatrixAt(i, M4.compose(V.set(x, U + f.cy, z), Q, S1));}
    cfB.instanceMatrix.needsUpdate = true;
    if (st && st.kind === 'massage') {msT += dt; K.rest(dt, 4);}
    if (st && st.kind === 'row') {rowN += dt * .5; rowSeat.position.z = 13.3 + Math.sin(rowN * TAU) * .35; K.rest(dt, -.3);} else rowSeat.position.z = 13.3;
    // 果岭
    if (gb.on) {for (let s_ = 0; s_ < 4; s_++) {const h = Math.min(dt, .05) / 4, sp_ = Math.hypot(gb.vx, gb.vz); gb.x += gb.vx * h; gb.z += gb.vz * h; const ns = Math.max(0, sp_ - .9 * h); if (sp_ > 0) {gb.vx *= ns / sp_; gb.vz *= ns / sp_;}
        if (Math.hypot(gb.x - HLX, gb.z - HLZ) < .06 && sp_ < 1.5) {gb.on = false; gb.sunk = true; sunkN++; gb.x = HLX; gb.z = HLZ; const a = AC(); if (a) {snd(300, a.currentTime, .15, .12, 'sine'); [784, 1046].forEach((f, i) => snd(f, a.currentTime + .15 + i * .1, .2, .08));} say(putts === 1 ? '一杆进洞！' : '进洞！', `这一洞推了 ${putts} 杆`); putts = 0; break;}
        if (gb.x < PGX0 + .03 || gb.x > PGX1 - .03) {gb.vx *= -.5; gb.x = Math.max(PGX0 + .03, Math.min(PGX1 - .03, gb.x));} if (gb.z < PGZ0 + .03 || gb.z > PGZ1 - .03) {gb.vz *= -.5; gb.z = Math.max(PGZ0 + .03, Math.min(PGZ1 - .03, gb.z));}
        if (ns < .02) {gb.on = false; gb.vx = gb.vz = 0; say(`差 ${Math.round(Math.hypot(gb.x - HLX, gb.z - HLZ) * 100)} 厘米`, '再按 F 从这里接着推'); break;}}}
    if (gb.sunk) gb.drop = Math.min(.05, gb.drop + dt * .2);
    gball.position.set(gb.x, U + .036 - gb.drop, gb.z);
    // 乒乓：一来一回，打到第 ppN 板有人失误
    if (ppT >= 0) {ppT += dt; const seg = .85, n = Math.floor(ppT / seg), s_ = (ppT % seg) / seg, dir = n % 2 ? -1 : 1, z0 = PPZ - 1.2 * dir, z1 = PPZ + 1.2 * dir;
      if (n < ppN) {const xw = PPX + Math.sin(n * 1.7) * .3, xn = PPX + Math.sin((n + 1) * 1.7) * .3, x = xw + (xn - xw) * s_, z = z0 + (z1 - z0) * s_,
          y = s_ < .6 ? .78 + .12 + Math.sin(s_ / .6 * PI) * .22 - s_ / .6 * .12 : .78 + Math.sin((s_ - .6) / .4 * PI) * .2 + (s_ - .6) / .4 * .12;
        ppBall.position.set(x, U + y, z); (dir > 0 ? padB : padA).position.x += (x - (dir > 0 ? padB : padA).position.x) * Math.min(1, dt * 6);
        if (n !== ppHit) {ppHit = n; blip(1800, .03, .07);} if (Math.abs(s_ - .6) < dt / seg) blip(1200, .03, .05);}
      else {const t2 = ppT - ppN * seg; ppBall.position.set(PPX + t2 * .8, U + Math.max(.02, .9 - t2 * t2 * 4), (ppN % 2 ? PPZ - 1.5 : PPZ + 1.5) + (ppN % 2 ? -t2 : t2) * 1.5);
        if (t2 > 1.0) {ppT = -1; say(`对打了 ${ppN} 个回合`, ppN % 2 ? '陪练接住了你没接住 · 再来！' : '陪练没接住，你赢了这一分！'); ppBall.position.set(PPX, U + .78, PPZ - .9);}}}
    // 客房纱帘
    gcT += (gcGoal - gcT) * Math.min(1, dt * 1.2); for (const c of gcur) {c.m.position.x = c.ox + (c.cx - c.ox) * gcT; c.m.scale.x = .12 + .88 * gcT;}
  }

  // ===== 第三轮精修（生图建模，2026-11-30）：KTV 唱歌地台 + 高桌 + 发光酒柜、客房分区（地毯、圆墩、行李架、吊灯、角落绿植）、东厅窗边会客、酒吧旁高桌；出风口 =====
  {const rbox = (cx, cz, a, w, h, d, y0, m, ox = 0, oz = 0) => {const c = Math.cos(a), s = Math.sin(a), x = cx + ox * c + oz * s, z = cz - ox * s + oz * c, soft = m.userData.soft, mn = Math.min(w, h, d);
      return add(new RoundedBoxGeometry(w, h, d, soft ? 2 : 1, Math.min(soft ? .07 : .03, mn * (soft ? .32 : .2))).rotateY(a).translate(x, U + y0 + h / 2, z), m);};
    const bT = tex(cvs(64, 64, (q, w, h) => {const g = q.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h);}));
    const bM = new THREE.MeshBasicMaterial({map: bT, color: '#2e2218', transparent: true, opacity: .5, depthWrite: false}); bM.userData.toy = true;
    const shadow = (x, z, r) => add(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2).translate(x, U + .034, z), bM);
    const rugT3 = (bg, bd, ln, round) => {const t = tex(cvs(256, 256, (q, w, h) => {if (round) {for (const [r, c] of [[127, bd], [112, bg], [96, ln], [92, bg]]) {q.fillStyle = c; q.beginPath(); q.arc(128, 128, r, 0, 7); q.fill();}} else {q.fillStyle = bd; q.fillRect(0, 0, w, h); q.fillStyle = bg; q.fillRect(16, 16, w - 32, h - 32); q.strokeStyle = ln; q.lineWidth = 4; q.strokeRect(28, 28, w - 56, h - 56);}}));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return M({map: t, roughness: 1}, false);};
    const rugG = rugT3('#e7dccb', '#6a503c', '#c9a35a'), rugR = rugT3('#e9dfcc', '#7a5c44', '#c9a35a', true), rugK = rugT3('#2a1e3e', '#c86cff', '#5ff0ff', true);
    const rug3 = (x, z, w, d, m, round) => add((round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, d)).rotateX(-PI / 2).translate(x, U + .016, z), m);
    const arm = (cx, cz, a, m) => {shadow(cx, cz, .55); rbox(cx, cz, a, .78, .34, .74, .12, m); rbox(cx, cz, a, .78, .52, .16, .46, m, 0, -.3); for (const sd of [-1, 1]) rbox(cx, cz, a, .14, .3, .72, .3, m, sd * .36, 0);
      const c = Math.cos(a), s = Math.sin(a); for (const [ox, oz] of [[-.3, -.28], [.3, -.28], [-.3, .28], [.3, .28]]) cy(cx + ox * c + oz * s, cz - ox * s + oz * c, .022, .018, 0, .12, brassM, 6); blk(cx - .42, cx + .42, cz - .42, cz + .42);};
    const flamp = (x, z) => {cy(x, z, .16, .16, 0, .025, brassM, 16); cy(x, z, .018, .018, 0, 1.55, brassM, 6); cy(x, z, .2, .27, 1.5, 1.82, linenM, 18); disc(x, z, .19, U + 1.5, globeM, 16); blk(x - .2, x + .2, z - .2, z + .2);};
    const hiTable = (x, z, top = marbleM) => {cy(x, z, .34, .34, 1.02, 1.06, top, 24); cy(x, z, .04, .05, 0, 1.02, steelM, 10); cy(x, z, .24, .26, 0, .03, steelM, 18); blk(x - .38, x + .38, z - .38, z + .38);
      for (const sd of [-1, 1]) {const sx = x + sd * .62; cy(sx, z, .19, .19, .72, .78, camelM, 16); cy(sx, z, .025, .03, 0, .72, steelM, 8); cy(sx, z, .17, .17, .28, .3, steelM, 14); cy(sx, z, .18, .2, 0, .02, steelM, 14);}};
    const pend = (x, z, yb, r = .16) => {cy(x, z, .006, .006, yb + r, HU, steelM, 4); sp(x, yb, z, r, globeM); cy(x, z, r * .35, r * .5, yb + r * .75, yb + r * 1.02, brassM, 12);};
    // KTV：麦克风那里一块发光唱歌地台（圆形霓虹圈）、门边一张高桌两把吧凳、东墙一个发光酒水柜
    {const mx = KC + 2.6, mz = -12.4; rug3(mx, mz, 2.2, 2.2, rugK, true); add(new THREE.RingGeometry(1.04, 1.12, 64).rotateX(-PI / 2).translate(mx, U + .02, mz), rgbM);
      hiTable(4.75, -12.7, blackM);
      {const x0 = DV - .55, x1 = DV - .14, z0 = -11.6, z1 = -9.7; bx(x0, x1, 0, 1.0, z0, z1, blackM); bx(x0 - .01, x1 + .01, 1.0, 1.03, z0, z1, rgbM2);
        for (let k = 0; k < 7; k++) {const z = z0 + .18 + k * .25; cy(x0 + .2, z, .035, .035, 1.03, 1.25 + (k % 3) * .05, k % 2 ? bottleM : bottleGM, 8);}
        bx(x0 - .012, x0, .15, .9, z0 + .05, z1 - .05, rgbM); blk(x0 - .1, x1, z0, z1);}}
    // 客房：床前一块长地毯 + 两个圆墩、门边行李架和行李箱、角落一棵大盆栽、床尾上方三盏小吊灯
    {rug3(-2.7, 12.4, 2.6, 2.0, rugG); for (const [x, z, m] of [[-2.3, 12.0, velvetM], [-3.1, 12.8, camelM]]) {cy(x, z, .28, .3, 0, .42, m, 20); blk(x - .3, x + .3, z - .3, z + .3);}
      {const x0 = -1.5, x1 = -.5, z0 = SZW + .3, z1 = SZW + .8; bx(x0, x1, .44, .48, z0, z1, walnutM); for (const x of [x0 + .05, x1 - .05]) for (const z of [z0 + .05, z1 - .05]) cy(x, z, .02, .02, 0, .44, brassM, 6);
        bx(x0 + .1, x1 - .12, .48, 1.1, z0 + .06, z1 - .06, orangeM); bx(x0 + .35, x1 - .37, 1.1, 1.16, (z0 + z1) / 2 - .03, (z0 + z1) / 2 + .03, blackM); blk(x0, x1, z0, z1);}
      {const x = -5.9, z = SZW + .7; cy(x, z, .32, .25, 0, .65, whiteM, 16); sp(x, 1.4, z, .55, greenM, 1, 1.4, 1); sp(x + .18, 2.0, z - .1, .34, greenM); blk(x - .38, x + .38, z - .38, z + .38);}
      for (const [dx, h] of [[-.5, 1.1], [0, 1.35], [.5, 1.2]]) pend(-3.2, 15 + dx, HU - h, .14);}
    // 东厅窗边：圆地毯上一对朝海的扶手椅、中间小圆几、身后落地灯（不挡吧台视线）
    {const cx = 10.2, cz = 3.4; rug3(cx, cz, 3.0, 3.0, rugR, true); arm(cx + .2, cz - .62, PI / 2, camelM); arm(cx + .2, cz + .62, PI / 2, velvetM);
      cy(cx + 1.0, cz, .26, .26, .5, .53, marbleM, 20); cy(cx + 1.0, cz, .04, .05, 0, .5, brassM, 8); sp(cx + 1.0, .62, cz, .1, orangeM, 1, .8, 1); blk(cx + .72, cx + 1.28, cz - .28, cz + .28);
      flamp(cx - .9, cz + 1.1);}
    // 东厅：圆柱鱼缸脚下一块大圆地毯，两边各一盆高绿植
    {rug3(CAX, CAZ, 4.2, 4.2, rugR, true); for (const [x, z] of [[CAX + 1.9, CAZ + 1.6], [CAX + 2.0, CAZ - 1.4]]) {cy(x, z, .3, .24, 0, .62, whiteM, 16); sp(x, 1.35, z, .5, greenM, 1, 1.4, 1); sp(x + .16, 1.95, z - .1, .32, greenM); blk(x - .36, x + .36, z - .36, z + .36);}}
    // 酒吧旁：一张高桌两把吧凳（在会客区北边，留出吧台前的走道）
    hiTable(10.3, -3.5);
    // 出风口：客房、KTV、东厅各一道
    for (const [x0, x1, z0, z1] of [[-5, -1, 20.2, 20.32], [-3, 2, -20.2, -20.08], [9, 15, -7, -6.88]]) bx(x0, x1, HU - .07, HU - .03, z0, z1, darkM);}
  // ===== 第四轮（生图建模，2026-11-30）：KTV 和东厅大面积地面还空 —— KTV 沙发区地毯、茶几果盘酒水、沙发后一排高台吧台、霓虹灯牌、灯带灯柱；东厅窗边地毯 + 绿植组、边柜、长走道地毯 =====
  {const rT = (bg, bd, ln, w = 256, h = 256) => {const t = tex(cvs(w, h, (q) => {q.fillStyle = bd; q.fillRect(0, 0, w, h); q.fillStyle = bg; q.fillRect(14, 14, w - 28, h - 28); q.strokeStyle = ln; q.lineWidth = 4; q.strokeRect(26, 26, w - 52, h - 52); q.lineWidth = 2; q.strokeRect(36, 36, w - 72, h - 72);}));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return M({map: t, roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .08}, false);};
    const rugF = (x0, x1, z0, z1, m) => add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2).translate((x0 + x1) / 2, U + .016, (z0 + z1) / 2), m);
    const neon = (txt, sub, c1, c2) => {const t = tex(cvs(512, 200, (q, w, h) => {q.fillStyle = '#120a22'; q.fillRect(0, 0, w, h); q.strokeStyle = c2; q.lineWidth = 6; q.strokeRect(10, 10, w - 20, h - 20);
        q.shadowColor = c1; q.shadowBlur = 24; q.fillStyle = c1; q.font = 'bold 86px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, w / 2, h * .44);
        q.shadowColor = c2; q.fillStyle = c2; q.font = 'bold 30px "Microsoft YaHei",sans-serif'; q.fillText(sub, w / 2, h * .82);})); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return M({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .95, color: '#000000'}, false);};
    // ---------------- KTV ----------------
    rugF(KC - 4.85, KC + 4.85, -17.0, -11.8, rT('#2a1840', '#5ff0ff', '#c86cff'));
    // 茶几：冰桶三瓶酒、一排杯子、两碗零食、两个骰盅
    {const tY = .42; cy(KC - 1.8, -13.85, .14, .11, tY, tY + .22, steelM, 16); for (let k = 0; k < 3; k++) cy(KC - 1.86 + (k % 2) * .1, -13.85 + (k - 1) * .06, .03, .03, tY + .1, tY + .42, k % 2 ? bottleGM : bottleM, 8);
      for (let k = 0; k < 6; k++) cy(KC - .95 + k * .3, -13.15, .03, .025, tY, tY + .1, [juiceM, glassM, juiceM][k % 3], 8);
      for (const [x, z, c] of [[KC + .2, -14.0, orangeM], [KC - .35, -14.05, redM]]) {cy(x, z, .12, .08, tY, tY + .06, whiteM, 16); for (let k = 0; k < 4; k++) sp(x + Math.cos(k * 1.6) * .05, tY + .07, z + Math.sin(k * 1.6) * .05, .03, c, 1, .7, 1, 0);}
      for (const [x, z] of [[KC + .8, -14.05], [KC + .98, -13.82]]) cy(x, z, .05, .055, tY, tY + .12, blackM, 12);}
    // 沙发后面：一排高台吧台（面朝屏幕，像第二排座位）、六把吧凳、台面前脸灯带
    {const z0 = -18.55, z1 = -18.05, xa = KC - 4.0, xb = KC + 4.0; bx(xa, xb, 1.0, 1.06, z0, z1, blackM); bx(xa + .1, xb - .1, 0, 1.0, z0 + .12, z1 - .12, kSofaM); bx(xa + .05, xb - .05, .1, .14, z1 - .1, z1 - .06, rgbM); bx(xa + .05, xb - .05, .92, .96, z1 - .06, z1 - .02, rgbM2);
      for (let k = 0; k < 6; k++) {const x = xa + .7 + k * (xb - xa - 1.4) / 5, z = z0 - .55; cy(x, z, .19, .19, .74, .8, kSofaM, 16); cy(x, z, .025, .03, 0, .74, steelM, 8); cy(x, z, .16, .16, .3, .32, steelM, 14); cy(x, z, .18, .2, 0, .02, steelM, 14);
        cy(x + .05, (z0 + z1) / 2, .035, .03, 1.06, 1.18, k % 2 ? juiceM : glassM, 8);}
      blk(xa, xb, z0, z1);}
    // 北墙（窗前）一块大霓虹灯牌、两侧墙上方各一块；四个角发光灯柱；迪斯科球外一圈灯环；沙发脚下灯带
    pl(4.2, 1.64, 0, KC, 2.35, -21.45, neon('欢唱时光', '帝景苑 · 私人 KTV', '#ff5fd2', '#5ff0ff'));
    pl(2.2, .86, -PI / 2, DV - .12, 3.3, -18.6, neon('K 歌', '点歌台在门口', '#5ff0ff', '#ffd23f')); pl(2.2, .86, PI / 2, -DV + .12, 3.3, -18.6, neon('麦霸', '今晚谁唱最多', '#ffd23f', '#ff5fd2'));
    for (const [x, z, m] of [[DV - .45, -21.2, rgbM], [-DV + .45, -21.2, rgbM2], [-DV + .45, -10.2, rgbM]]) {cy(x, z, .16, .2, 0, .08, blackM, 16); cy(x, z, .1, .1, .08, 1.7, m, 14); cy(x, z, .13, .13, 1.7, 1.76, blackM, 16); blk(x - .22, x + .22, z - .22, z + .22);}
    add(new THREE.TorusGeometry(1.1, .035, 8, 48).rotateX(PI / 2).translate(KC, U + HU - .12, -12.6), rgbM); add(new THREE.TorusGeometry(1.45, .025, 8, 48).rotateX(PI / 2).translate(KC, U + HU - .1, -12.6), rgbM2);
    bx(KC - 3.6, KC + 3.6, .02, .05, -15.17, -15.13, rgbM); for (const sd of [-1, 1]) {const x = KC + sd * 3.62; bx(Math.min(x, x + sd * .04), Math.max(x, x + sd * .04), .02, .05, -15.15, -12.25, rgbM2);}
    // ---------------- 东厅 ----------------
    rugF(8.9, 15.6, .3, 1.9, rT('#e8dcc6', '#6a503c', '#c9a35a', 512, 128));   // 吧台到窗边一条长走道地毯
    rugF(15.45, 17.45, 2.4, 5.6, rT('#4d6a7e', '#e6dac6', '#d9b56a')); rugF(15.45, 17.45, -4.0, -.5, rT('#4d6a7e', '#e6dac6', '#d9b56a'));   // 窗边单椅两两一块地毯
    {const x = 17.0, z = 1.0; for (const [dx, dz, r, h, s2] of [[0, 0, .3, .7, 1.25], [.25, .5, .22, .45, .8], [-.2, .55, .16, .3, .55]]) {cy(x + dx, z + dz, r, r * .8, 0, h, whiteM, 16); sp(x + dx, h + .5 * s2, z + dz, .45 * s2, greenM, 1, 1.4, 1, 1); sp(x + dx + .12 * s2, h + .95 * s2, z + dz - .08, .28 * s2, greenM, 1, 1, 1, 1);}
      blk(x - .4, x + .5, z - .35, z + .9);}
    // 北墙：按摩椅和角落盆栽之间一个胡桃木边柜（台灯、插花、书），墙上一幅画
    {const x0 = 15.0, x1 = 16.3, z0 = NZ + .12, z1 = NZ + .56; bx(x0, x1, 0, .8, z0, z1, walnutM); bx(x0 - .02, x1 + .02, .8, .84, z0, z1 + .02, marbleM);
      for (const x of [x0 + .32, x1 - .32]) bx(x - .2, x + .2, .1, .7, z1, z1 + .012, veneerM);
      cy(x0 + .25, (z0 + z1) / 2, .09, .11, .84, .88, brassM, 12); cy(x0 + .25, (z0 + z1) / 2, .02, .02, .84, 1.2, brassM, 6); cy(x0 + .25, (z0 + z1) / 2, .14, .2, 1.16, 1.38, linenM, 16); disc(x0 + .25, (z0 + z1) / 2, .13, U + 1.16, globeM, 14);
      cy(x1 - .3, (z0 + z1) / 2, .07, .05, .84, 1.08, whiteM, 14); for (let k = 0; k < 5; k++) sp(x1 - .3 + Math.cos(k * 1.26) * .07, 1.14 + (k % 2) * .05, (z0 + z1) / 2 + Math.sin(k * 1.26) * .07, .05, k % 2 ? redM : whiteM, 1, .8, 1, 0);
      K.books((x0 + x1) / 2, U + .84, (z0 + z1) / 2, 2); blk(x0 - .05, x1 + .05, z0, z1 + .05);}}
  // =================== 每帧 ===================
  let TT = 0, told = false;
  function frame(dt, P, lvl) {
    TT += dt; const st = K.getSt();
    const hue = (TT * .12) % 1; rgbM.emissive.setHSL(hue, 1, .55); rgbM2.emissive.setHSL((hue + .5) % 1, 1, .55);
    if (!P) return;
    const [lx, lz] = W2L(P.x, P.z), up = lvl === 1 && Math.abs(P.y - Yf - U0) < 2 && inRR(lx, lz, 0);   // 只算真的在这栋楼里（别的地方飞到这个高度不算）
    if (up && !told) {told = true; K.toast('帝景苑 · 二楼', '电竞房、KTV、健身房、台球博饼、桑拿、衣帽间、客房、空中酒吧');}
    // 电竞房：有人在跟前或者正在玩，才画游戏画面
    const playing = st && st.kind === 'pc';
    // 正在玩的那台每帧画；其余几台放演示，每秒约 20 帧；墙上大屏照着 pcI 那台抄一份
    if (playing || (up && lx > 3 && lz < -4)) {
      PCS.forEach((p, k) => {pcAcc[k] += dt; if ((playing && k === pcI) || pcAcc[k] > .05) {p.frame(pcAcc[k], TT); pcTex[k].needsUpdate = true; pcAcc[k] = 0; if (k === pcI) {wallG.drawImage(p.canvas, 0, 0); racerT.needsUpdate = true;}}});
      if (playing) {const h = PCS[pcI].help; if (h !== pcHelp) {pcHelp = h; pcTip.innerHTML = h+(skyHome?' · <b>E</b> 窗景模式':'');}}
    }
    // KTV
    if (lyT && ktvM.emissiveMap === lyT) {if (ktv && ktv.real) kp.update(dt, 2, true); if (ly.update(kp.time)) lyT.needsUpdate = true;}
    else if (ktv && ktv.real) {kp.update(dt, 2, true); drawLyrics(ktv.song, kp.time);}
    else if (ktv) {const now = TT - ktv.t0, tm = ktv.times; let i = -1; for (let k = 0; k < tm.length; k++) if (now >= tm[k][0]) i = k;
      if (now > ktv.end + .6) {ktvJudge?.finish(); ktvStop(); drawKTV(TT, -1, 0);}
      else drawKTV(TT, i, i >= 0 ? (now - tm[i][0]) / tm[i][1] : 0);}
    else if (up && lz < -5 && Math.abs(lx) < 8 && (ktvIdle -= dt) < 0) {ktvIdle = .2; drawKTV(TT, -1, 0);}
    const pk = !!ktv || party; disco.rotation.y += dt * (pk ? 1.4 : .25); beams.visible = pk; if (pk) beams.rotation.y -= dt * .7;
    if (drinkT > 0) {drinkT -= dt; if (drinkT <= 0) drinkG.visible = false;}
    dots.visible = pk || (up && lz < -5 && Math.abs(lx) < 8);
    if (dots.visible) dots.children.forEach((d, k) => {const a = TT * (pk ? .9 : .25) * (k % 2 ? 1 : -1) + k * .52, r = 1.2 + (k % 4) * .9; d.position.x = KC + Math.cos(a) * r; d.position.z = -12.2 + Math.sin(a) * r * .8; dotM[k].opacity = pk ? .45 : .18;});
    // 跑步机
    const running = st && st.kind === 'run';
    if (running) {runD += dt * 2.8; K.rest(dt, -.4);}
    beltM.map.offset.y -= dt * (running ? 1.4 : 0);
    // 桑拿
    if (st && st.kind === 'sauna') {saunaT += dt; K.rest(dt, 5); if (Math.floor(saunaT / 4) !== Math.floor((saunaT - dt) / 4)) K.puff(-16.8, U + .9, -12, 4);}
    // 沙袋
    {const k = 9, c = 2.2; bagVX += (-k * bagX - c * bagVX) * dt; bagVZ += (-k * bagZ - c * bagVZ) * dt; bagX += bagVX * dt; bagZ += bagVZ * dt; bagG.rotation.set(-bagZ * .35, 0, bagX * .35);}
    // 台球
    if (poolRun) {poolT += dt; for (let s = 0; s < 8; s++) poolStep(Math.min(dt, .05) / 8);
      if (!PB[0].on && poolT > .3) {PB[0] = {x: 0, z: -(PLN - BR) / 2, vx: 0, vz: 0, on: true}; poolIn--; poolMsgT = 1;}
      poolDraw();
      if (PB.every(b => !b.on || Math.hypot(b.vx, b.vz) < .01) || poolT > 14) {poolRun = false; K.toast(poolIn > 0 ? `开球进了 ${poolIn} 个！` : '开球一个没进', (poolMsgT ? '白球也落袋了，摆回开球线 · ' : '') + '再按 F 重新摆球开一杆'); poolMsgT = 0;}}
    // 博饼
    xframe(dt, P, lvl, st, up, lx, lz); xframe2(dt, P, lvl, st, up, lx, lz);
    if (bobT >= 0) {bobT += dt; const k = Math.min(1, bobT / 1.3); diceDraw(k); if (k < 1 && rn() < dt * 18) clack(1); if (bobT >= 1.3) {bobT = -1; bobDone();}}
  }

  return {IA: [...IA, ...XIA], frame, key: pcKey, racer, PCS, U: U0, ktvOpen: () => ktvPanel()};
}
