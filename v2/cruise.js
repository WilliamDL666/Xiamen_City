import {audioOut} from './sound_desk.js?v=934';
// ---------- 厦门国际邮轮中心（东渡，OSM 160424437「东渡码头」+ 1498777417 登船廊道）----------
// 参照：维基共享资源实景照片（Xiamen International Cruise Terminal - DSCF9305 等，2012；正门、南门天桥、候船厅照片）、Esri 卫星图
//   · 一长排白色贝壳状弧形钢屋面，一节压一节往南翘起，每节翘起那头下面是一道深色高侧窗（卫星图上 7~8 道横向深色条）
//   · 屋檐下一圈深色玻璃幕墙；陆侧一条大雨棚、棕红色柱子；正门棕红石材门头，上面红字「厦门国际邮轮中心」+ 英文，门前三根旗杆
//   · 候船厅：白色格栅吊顶、方灯，一排排蓝色候船椅，值机柜台、安检；南头接二层玻璃登船廊道，廊桥搭到邮轮上
// 游戏玩法：进门 → 值机（拿登船牌）→ 安检 → 南头登船口按 F 上邮轮顶层甲板；甲板上能拉汽笛、躺躺椅、下船。
// 坐标：x 东、z 南；航站楼自己的坐标 s 沿长边（朝南为正）、t 横向（朝海为正）。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeFolk} from './toyfolk.js?v=934';
import {CRUISE_ART} from './ui_art.js?v=934';
import {ROUTES as LOCAL_ROUTES, hhmm} from './cruise_routes.js?v=934';

export function makeCruiseTerminal(ctx, S, ship) {
  const {THREE, scene} = ctx;
  const PI = Math.PI, DS = THREE.DoubleSide, g = S.g;
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c;};
  const tex = (c, rep) => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rep) t.repeat.set(...rep); return t;};
  const M = (o, cast = true) => {const m = new THREE.MeshStandardMaterial(o); m.userData.toy = true; m.userData.cast = cast; return m;};
  let s_ = 7; const rn = () => (s_ = (s_ * 16807) % 2147483647) / 2147483647;

  // =================== 自己的坐标：PCA 长边 ===================
  const pts = S.p; let cx = 0, cz = 0; for (const [x, z] of pts) {cx += x; cz += z;} cx /= pts.length; cz /= pts.length;
  let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of pts) {sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz);}
  const th = .5 * Math.atan2(2 * sxz, sxx - szz); let u = [Math.cos(th), Math.sin(th)]; if (u[1] < 0) u = [-u[0], -u[1]];
  let v = [-u[1], u[0]]; if (v[0] > 0) v = [u[1], -u[0]];                       // t 朝海（西）
  const toL = (x, z) => [(x - cx) * u[0] + (z - cz) * u[1], (x - cx) * v[0] + (z - cz) * v[1]];
  const toW = (s, t) => [cx + u[0] * s + v[0] * t, cz + u[1] * s + v[1] * t];
  const LP = pts.map(([x, z]) => toL(x, z));
  const s0 = Math.min(...LP.map(p => p[0])), s1 = Math.max(...LP.map(p => p[0])), smid = (s0 + s1) / 2;
  const tRange = s => {let lo = 1e9, hi = -1e9; for (let i = 0; i < LP.length; i++) {const [a1, b1] = LP[i], [a2, b2] = LP[(i + 1) % LP.length]; if ((a1 - s) * (a2 - s) <= 0 && a1 !== a2) {const t = b1 + (b2 - b1) * (s - a1) / (a2 - a1); lo = Math.min(lo, t); hi = Math.max(hi, t);}} return lo < hi ? [lo, hi] : null;};
  const tR = s => tRange(Math.max(s0 + .3, Math.min(s1 - .3, s)));
  const inPoly = (s, t) => {let c = false; for (let i = 0, j = LP.length - 1; i < LP.length; j = i++) {const [a1, b1] = LP[i], [a2, b2] = LP[j]; if ((b1 > t) !== (b2 > t) && s < (a2 - a1) * (t - b1) / (b2 - b1) + a1) c = !c;} return c;};
  const distEdge = (s, t) => {let d = 1e9; for (let i = 0; i < LP.length; i++) {const [a1, b1] = LP[i], [a2, b2] = LP[(i + 1) % LP.length], dx = a2 - a1, dy = b2 - b1, L2 = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((s - a1) * dx + (t - b1) * dy) / L2)); d = Math.min(d, Math.hypot(s - a1 - dx * k, t - b1 - dy * k));} return d;};
  // 旋转：本地 s 轴 → 世界，用于摆方盒子
  const X = new THREE.Vector3(u[0], 0, u[1]), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(-u[1], 0, u[0]), ROT = new THREE.Matrix4().makeBasis(X, Y, Z);
  const yawL = (ds, dt) => {const dx = u[0] * ds + v[0] * dt, dz = u[1] * ds + v[1] * dt; return Math.atan2(dx, dz);};

  // =================== 贴图、材质 ===================
  const roofT = tex(cvs(64, 64, (q, w, h) => {q.fillStyle = '#f1f3f2'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(140,150,156,.4)'; for (let x = 0; x < w; x += 16) q.fillRect(x, 0, 2, h);}));
  const cwT = tex(cvs(128, 128, (q, w, h) => {const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3d5163'); gr.addColorStop(1, '#22303c'); q.fillStyle = gr; q.fillRect(0, 0, w, h);
    q.fillStyle = 'rgba(255,255,255,.08)'; for (let k = 0; k < 4; k++) {q.beginPath(); q.moveTo(k * 32 + 4, h); q.lineTo(k * 32 + 14, 0); q.lineTo(k * 32 + 20, 0); q.lineTo(k * 32 + 10, h); q.fill();}
    q.fillStyle = '#9aa4aa'; for (let x = 0; x < w; x += 32) q.fillRect(x, 0, 3, h); q.fillRect(0, 0, w, 5); q.fillRect(0, 62, w, 2);}));
  const cwGlowT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffd59a'; for (let x = 0; x < w; x += 32) {q.globalAlpha = .55 + (x % 64 ? .2 : 0); q.fillRect(x + 4, 8, 26, 52); q.fillRect(x + 4, 68, 26, 56);} q.globalAlpha = 1;}));
  // 地编 12-04（总策划拍板，外包资料照片 13/15/16）：浅灰抛光石材大板（0.9 × 0.9 米），细纹 + 浅色细缝；少反天空（原来地砖反出一片蓝）
  const floorT = tex(cvs(256, 256, (q, w, h) => {q.fillStyle = '#d3d2ce'; q.fillRect(0, 0, w, h); for (let k = 0; k < 1400; k++) {q.fillStyle = rn() < .5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.08)'; q.fillRect(rn() * w, rn() * h, 2, 2);}
    q.strokeStyle = 'rgba(120,118,112,.12)'; q.lineWidth = 1.2; for (let k = 0; k < 7; k++) {q.beginPath(); let x = rn() * w, y = rn() * h; q.moveTo(x, y); for (let j = 0; j < 6; j++) {x += (rn() - .4) * 50; y += (rn() - .5) * 30; q.lineTo(x, y);} q.stroke();}
    q.fillStyle = 'rgba(150,148,142,.45)'; q.fillRect(0, 0, w, 1.5); q.fillRect(0, 0, 1.5, h);}), [1 / .9, 1 / .9]);
  const ceilT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#eceeee'; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(120,125,130,.35)'; q.lineWidth = 2; for (let k = 0; k <= 4; k++) {q.beginPath(); q.moveTo(k * 32, 0); q.lineTo(k * 32, h); q.stroke(); q.beginPath(); q.moveTo(0, k * 32); q.lineTo(w, k * 32); q.stroke();} q.fillStyle = '#fffbe8'; q.fillRect(44, 44, 40, 40);}), [1 / 4.8, 1 / 4.8]);
  const ceilEmT = tex(cvs(128, 128, (q, w, h) => {q.fillStyle = '#000'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff4d8'; q.fillRect(44, 44, 40, 40);}), [1 / 4.8, 1 / 4.8]);
  const roofM = M({map: roofT, metalness: .25, roughness: .42, side: DS, emissive: '#30363a', emissiveIntensity: .25});
  const fasM = M({color: '#f4f6f6', roughness: .45, metalness: .2, emissive: '#3c4244', emissiveIntensity: .25, side: DS});
  const cwM = M({map: cwT, roughness: .12, metalness: .5, side: DS, emissive: '#ffffff', emissiveMap: cwGlowT, emissiveIntensity: 0});
  const clerM = M({color: '#1a242c', roughness: .08, metalness: .6, side: DS, emissive: '#ffcf8a', emissiveIntensity: 0});
  const colM = M({color: '#8a4630', roughness: .55});
  const stoneM = M({color: '#7b4b3b', roughness: .65, emissive: '#1e0e08', emissiveIntensity: .2});
  const whiteM = M({color: '#f2f2ee', roughness: .5, emissive: '#3a3a38', emissiveIntensity: .15});
  const greyM = M({color: '#9aa0a4', roughness: .45, metalness: .4});
  const darkM = M({color: '#2a2d31', roughness: .4});
  const floorM = M({map: floorT, color: '#f6ede0', roughness: .22, metalness: 0, envMapIntensity: .35,   /* 底色压一点暖：室内主要是天光，偏蓝 */ emissive: '#3a3936', emissiveIntensity: .1}, false);
  const ceilM = M({map: ceilT, roughness: .8, side: DS, emissive: '#ffffff', emissiveMap: ceilEmT, emissiveIntensity: .45}, false);
  const seatM = M({color: '#2f5fb0', roughness: .5, emissive: '#0a1a3a', emissiveIntensity: .25});
  const redM = M({color: '#c8281e', roughness: .5});
  const glassM = M({color: '#dff2f5', transparent: true, opacity: .25, roughness: .05, metalness: .3, side: DS, depthWrite: false}, false);
  const lightM = M({color: '#fff6e2', emissive: '#ffe2b0', emissiveIntensity: 1.2}, false);
  const nightGlow = [[cwM, 0, .55], [clerM, 0, .35]];

  // =================== 几何：按材质攒起来最后合并 ===================
  // 外壳（贝壳屋面、幕墙、雨棚柱廊、门头、铝翅片、门前花池）换成 Blender 新模型 assets/bld/cterm.glb（tools/v2/bld/b_cterm.py）：
  // 这几段照旧跑（挡人用的 blk()、屋面高度这些还要），只是 shell = true 时几何不再加进场景；室内照旧
  let shell = false;
  const acc = new Map(), add = (geo, m) => {if (shell) return geo; let a = acc.get(m); if (!a) acc.set(m, a = []); a.push(geo.index ? geo.toNonIndexed() : geo); return geo;};
  ctx.GL && ctx.GL.loadAsync('../assets/bld/cterm.glb?v=934').then(gl => fetch('../assets/bld/cterm.json?v=934').then(r => r.json()).then(j => {
    const done = new Set();
    gl.scene.traverse(o => {if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const m = o.material; if (done.has(m)) return; done.add(m); m.userData.toy = true;
      if (m.userData.glass) {m.envMapIntensity = .9; m.emissive = new THREE.Color('#ffd59a'); m.emissiveIntensity = 0; ctx.onTod && ctx.onTod.push(t => {m.emissiveIntensity = .3 * t.night;});}
      else if (m.userData.lit) {m.emissive = m.color.clone(); m.emissiveIntensity = 0; ctx.onTod && ctx.onTod.push(t => {m.emissiveIntensity = .9 * t.night;});}});
    gl.scene.position.set(j.c[0], j.g, j.c[1]); gl.scene.rotation.y = j.face; scene.add(gl.scene);
    // 生图建模 降绘制（2026-11-30，照地编 xmmarks 的远景版）：700 米外换并好的远景件——素色件烘顶点色并一块、玻璃并一块、灯并一块（夜里照样亮），17 次 → 3 次
    const root = gl.scene, kids = [...root.children], farM = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .7}); farM.userData.toy = true;
    let farG = null, isFar = null, ft = 0;
    const buildFar = () => {root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), mm = new THREE.Matrix4(), G = new Map();
      root.traverse(q => {if (!q.isMesh || Array.isArray(q.material)) return; const m = q.material, key = m.userData.glass ? 'glass' : m.userData.lit ? 'lit' : (m.map || m.transparent) ? m.uuid : 'plain';
        let g = q.geometry.index ? q.geometry.toNonIndexed() : q.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
        g.applyMatrix4(mm.multiplyMatrices(inv, q.matrixWorld)); const c = key === 'plain' || key === 'glass' || key === 'lit' ? m.color : new THREE.Color(1, 1, 1), n = g.attributes.position.count, ca = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) ca.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); if (!G.has(key)) G.set(key, {m, gs: []}); G.get(key).gs.push(g);});
      const far = new THREE.Group();
      for (const [key, {m, gs}] of G) {let mat = farM; if (key !== 'plain') {mat = m.clone(); mat.vertexColors = true; mat.color = new THREE.Color(1, 1, 1); ctx.onTod && ctx.onTod.push(() => {mat.emissiveIntensity = m.emissiveIntensity;}); mat.emissiveIntensity = m.emissiveIntensity;}
        let mg = null; try {mg = mergeGeometries(gs);} catch (e) {} if (!mg) continue; const me = new THREE.Mesh(mg, mat); me.receiveShadow = true; far.add(me);}
      return far;};
    (ctx.onFrame = ctx.onFrame || []).push(dt => {ft -= dt || 0; if (ft > 0) return; ft = .5; const P = ctx.camera && ctx.camera.position; if (!P) return;
      const far = root.position.distanceTo(P) > 700; if (far === isFar) return; isFar = far;
      if (far && !farG) {farG = buildFar(); root.add(farG);} if (farG) farG.visible = far; for (const c of kids) c.visible = !far;});
  })).catch(e => console.error('邮轮中心新模型', e));
  const grid = (nU, nV, f) => {const pos = [], uv = [], idx = []; for (let j = 0; j <= nV; j++) for (let i = 0; i <= nU; i++) {const [x, y, z, uu, vv] = f(i / nU, j / nV); pos.push(x, y, z); uv.push(uu, vv);}
    for (let j = 0; j < nV; j++) for (let i = 0; i < nU; i++) {const a = j * (nU + 1) + i, b = a + 1, c = a + nU + 1, d = c + 1; idx.push(a, c, b, b, c, d);}
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;};
  const bxL = (sa, sb, ta, tb, y0, y1, m) => {const [x, z] = toW((sa + sb) / 2, (ta + tb) / 2); return add(new THREE.BoxGeometry(Math.abs(sb - sa), y1 - y0, Math.abs(tb - ta)).applyMatrix4(ROT).translate(x, g + (y0 + y1) / 2, z), m);};
  const cyL = (s, t, r0, r1, y0, y1, m, n = 16) => {const [x, z] = toW(s, t); return add(new THREE.CylinderGeometry(r0, r1, y1 - y0, n).translate(x, g + (y0 + y1) / 2, z), m);};
  const plL = (w, h, s, t, y, ds, dt, m) => {const [x, z] = toW(s, t); return add(new THREE.PlaneGeometry(w, h).rotateY(yawL(ds, dt)).translate(x, g + y, z), m);};
  const BLc = [], blk = (sa, sb, ta, tb) => BLc.push([Math.min(sa, sb), Math.max(sa, sb), Math.min(ta, tb), Math.max(ta, tb)]);

  shell = true;
  // =================== 贝壳屋面：8 节，一节压一节往南翘 ===================
  const NM = 8, ML = (s1 - s0) / NM, mods = [];
  for (let k = 0; k < NM; k++) {const a = s0 + k * ML - (k ? 0 : 3), b = s0 + (k + 1) * ML + (k === NM - 1 ? 3 : 0); let lo = 1e9, hi = -1e9;
    for (const s of [a + .6, (a + b) / 2, b - .6]) {const r = tR(s); if (r) {lo = Math.min(lo, r[0]); hi = Math.max(hi, r[1]);}}
    mods.push({a, b, T0: lo - 9, T1: hi + 5});}
  const yR = (k, s, t) => {const m = mods[k], sp = Math.max(0, Math.min(1, (s - m.a) / (m.b - m.a))), tp = Math.max(-1, Math.min(1, (t - (m.T0 + m.T1) / 2) / ((m.T1 - m.T0) / 2)));
    return g + 12.5 + 8.5 * Math.pow(Math.sin(sp * PI / 2), 1.3) + 2.4 * (1 - tp * tp);};
  const modAt = s => Math.max(0, Math.min(NM - 1, Math.floor((s - s0) / ML)));
  const roofAt = (s, t) => yR(modAt(s), s, t);
  mods.forEach((m, k) => {const ext = k < NM - 1 ? 1.6 : 0, sb = m.b + ext;
    add(grid(16, 14, (i, j) => {const s = m.a + (sb - m.a) * i, t = m.T0 + (m.T1 - m.T0) * j, [x, z] = toW(s, t); return [x, yR(k, s, t), z, t / 4, s / 20];}), roofM);
    for (const t of [m.T0, m.T1]) add(grid(16, 1, (i, j) => {const s = m.a + (sb - m.a) * i, [x, z] = toW(s, t); return [x, yR(k, s, t) - j * 1.1, z, s / 6, j];}), fasM);
    add(grid(14, 1, (i, j) => {const t = m.T0 + (m.T1 - m.T0) * i, [x, z] = toW(sb, t); return [x, yR(k, sb, t) - j * .9, z, t / 6, j];}), fasM);
    add(grid(14, 1, (i, j) => {const t = m.T0 + (m.T1 - m.T0) * i, [x, z] = toW(m.a, t); return [x, yR(k, m.a, t) - j * .6, z, t / 6, j];}), fasM);
    if (k < NM - 1) {const n = mods[k + 1], ta = Math.max(m.T0, n.T0), tb = Math.min(m.T1, n.T1);   // 高侧窗：这一节翘起的头和下一节低的起点之间
      add(grid(14, 1, (i, j) => {const t = ta + (tb - ta) * i, [x, z] = toW(m.b, t); return [x, j ? yR(k, m.b, t) - .2 : yR(k + 1, m.b, t), z, t / 3, j];}), clerM);}});

  // =================== 玻璃幕墙：沿占地一圈，墙顶顶到屋面 ===================
  {const edges = []; for (let i = 0; i < LP.length; i++) edges.push([LP[i], LP[(i + 1) % LP.length]]);
    let along = 0;
    for (const [p, q] of edges) {const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .05) continue; const ks = new Set([0, 1]); for (let k = 1; k < Math.ceil(L / 3); k++) ks.add(k / Math.ceil(L / 3));
      for (let k = 1; k < NM; k++) {const b = mods[k].a; if ((p[0] - b) * (q[0] - b) < 0) {const f = (b - p[0]) / (q[0] - p[0]); ks.add(Math.max(0, f - .01 / L)); ks.add(Math.min(1, f + .01 / L));}}
      const fs = [...ks].sort((a, b) => a - b), V = fs.map(f => {const s = p[0] + (q[0] - p[0]) * f, t = p[1] + (q[1] - p[1]) * f, [x, z] = toW(s, t); return [x, z, roofAt(s, t) - .15, along + f * L];});
      const pos = [], uv = [];
      for (let i = 0; i < V.length - 1; i++) {const [x0, z0, y0, d0] = V[i], [x1, z1, y1, d1] = V[i + 1];
        for (const [x, y, z, uu, vv] of [[x0, g, z0, d0, 0], [x1, g, z1, d1, 0], [x1, y1, z1, d1, y1 - g], [x0, g, z0, d0, 0], [x1, y1, z1, d1, y1 - g], [x0, y0, z0, d0, y0 - g]]) {pos.push(x, y, z); uv.push(uu / 6.4, vv / 6);}}
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); add(geo, cwM);
      along += L;}}
  // 楼板线（二层）和墙脚一圈石材
  {const ring = LP.map(([s, t]) => toW(s, t)); ring.push(ring[0]);
    for (const [y, h, m] of [[7.8, .5, whiteM], [0, .4, stoneM]]) {const pos = [], uv = []; for (let i = 0; i < ring.length - 1; i++) {const [x0, z0] = ring[i], [x1, z1] = ring[i + 1], d = Math.hypot(x1 - x0, z1 - z0); for (const o of [-.12, .12]) {const nx = (z1 - z0) / d * o, nz = -(x1 - x0) / d * o;
        for (const [x, yy, z] of [[x0 + nx, g + y, z0 + nz], [x1 + nx, g + y, z1 + nz], [x1 + nx, g + y + h, z1 + nz], [x0 + nx, g + y, z0 + nz], [x1 + nx, g + y + h, z1 + nz], [x0 + nx, g + y + h, z0 + nz]]) {pos.push(x, yy, z); uv.push(0, 0);}}}
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); add(geo, new THREE.MeshStandardMaterial({color: m.color, roughness: .5, side: DS}));}}

  // =================== 陆侧大雨棚 + 棕红色柱廊 + 正门 ===================
  const CAN = 9, CANY = 7;
  {const N = 40, sa = s0 + 8, sb = s1 - 8; const lo = s => (tR(s) || [0, 0])[0];
    add(grid(N, 1, (i, j) => {const s = sa + (sb - sa) * i, t = lo(s) - j * CAN, [x, z] = toW(s, t); return [x, g + CANY, z, s / 4.8, j * CAN / 4.8];}), ceilM);
    add(grid(N, 1, (i, j) => {const s = sa + (sb - sa) * i, t = lo(s) - CAN, [x, z] = toW(s, t); return [x, g + CANY - .1 + j * 1.0, z, s / 6, j];}), fasM);
    add(grid(N, 1, (i, j) => {const s = sa + (sb - sa) * i, t = lo(s) - j * CAN, [x, z] = toW(s, t); return [x, g + CANY + .9, z, s / 6, j];}), whiteM);
    for (let s = sa + 4; s < sb - 2; s += 12) {const t = lo(s) - CAN + .8; cyL(s, t, .3, .46, .35, CANY - .5, colM, 20); cyL(s, t, .62, .62, 0, .35, stoneM, 20); cyL(s, t, .62, .32, CANY - .5, CANY, colM, 20); blk(s - .7, s + .7, t - .7, t + .7);
      for (const dt_ of [-2.2, -6.6]) for (const ds of [-3, 3]) {const [x, z] = toW(s + ds, lo(s + ds) + dt_ * .8); add(new THREE.CircleGeometry(.18, 14).rotateX(PI / 2).translate(x, g + CANY - .02, z), lightM);}}}
  const ET = (tR(smid) || [0, 0])[0];                                     // 正门那段墙的 t
  {bxL(smid - 18, smid + 18, ET - 2.4, ET - .2, 0, 6.6, stoneM); bxL(smid - 7, smid + 7, ET - 2.5, ET - 2.3, .1, 4.4, glassM);
    for (const d of [-7, 7]) bxL(smid + d - .3, smid + d + .3, ET - 2.6, ET - 2.2, 0, 4.5, darkM);
    const signT = tex(cvs(1024, 160, q => {q.fillStyle = '#f4f4f0'; q.fillRect(0, 0, 1024, 160); q.fillStyle = '#c8161e'; q.textAlign = 'center'; q.font = 'bold 92px "KaiTi","STKaiti","Microsoft YaHei",serif'; q.fillText('厦门国际邮轮中心', 512, 96); q.font = 'bold 30px Arial,sans-serif'; q.fillText('XIAMEN INTERNATIONAL CRUISE TERMINAL', 512, 145);}));
    signT.wrapS = signT.wrapT = THREE.ClampToEdgeWrapping;
    shell = false; plL(30, 4.7, smid, ET - CAN - .06, CANY + 3.4, 0, -1, M({map: signT, roughness: .5, emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: .25}, false)); shell = true;
    bxL(smid - 15.4, smid + 15.4, ET - CAN + .1, ET - CAN + .3, CANY + .9, CANY + 5.9, whiteM);
    for (const d of [-8, 0, 8]) {const s = smid + d, t = ET - CAN - 14; cyL(s, t, .09, .12, 0, 16, greyM, 10); cyL(s, t, .6, .6, 0, .3, stoneM, 14); blk(s - .7, s + .7, t - .7, t + .7);}}
  const flags = [];
  {const ft = tex(cvs(96, 64, q => {q.fillStyle = '#de2910'; q.fillRect(0, 0, 96, 64); q.fillStyle = '#ffde00'; const st = (x, y, r, a = 0) => {q.beginPath(); for (let k = 0; k < 10; k++) {const rr = k % 2 ? r * .4 : r, aa = a - PI / 2 + k * PI / 5; q.lineTo(x + Math.cos(aa) * rr, y + Math.sin(aa) * rr);} q.fill();}; st(16, 16, 10); for (const [x, y] of [[32, 6], [38, 13], [38, 22], [32, 28]]) st(x, y, 3.4, .5);}));
    const fm = new THREE.MeshStandardMaterial({map: ft, side: DS, roughness: .8});
    for (const d of [-8, 0, 8]) {const geo = new THREE.PlaneGeometry(4.2, 2.8, 12, 1).translate(2.1, 0, 0), f = new THREE.Mesh(geo, fm), [x, z] = toW(smid + d, ET - CAN - 14); f.position.set(x, g + 14.4, z); f.rotation.y = yawL(0, -1) + PI / 2; scene.add(f); flags.push(f);}}

  shell = false;
  // =================== 候船厅里面：地面、吊顶、柱子、值机、安检、候船椅、店、登船口 ===================
  {const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))); const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, g + .03, 0), floorM); fl.receiveShadow = true; scene.add(fl);
    const shc = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))); add(new THREE.ShapeGeometry(shc).rotateX(PI / 2).translate(0, g + 8, 0), ceilM);}
  for (let s = s0 + 10; s < s1 - 6; s += 16) {const r = tR(s); if (!r) continue; for (let t = r[0] + 10; t < r[1] - 6; t += 16) if (inPoly(s, t) && distEdge(s, t) > 4) {cyL(s, t, .45, .45, 0, 8, whiteM, 16); blk(s - .6, s + .6, t - .6, t + .6);}}
  const at = (s, dt) => (tR(s) || [0, 0])[0] + dt;                       // 离陆侧墙 dt 米
  // 问询台
  bxL(smid - 3, smid + 3, at(smid, 7), at(smid, 8.2), 0, 1.1, whiteM); bxL(smid - 3.05, smid + 3.05, at(smid, 6.95), at(smid, 8.25), 1.1, 1.16, greyM); blk(smid - 3.2, smid + 3.2, at(smid, 6.8), at(smid, 8.4));
  // 航班屏
  const fidsC = document.createElement('canvas'); fidsC.width = 512; fidsC.height = 256; const fidsT = new THREE.CanvasTexture(fidsC); fidsT.colorSpace = THREE.SRGBColorSpace;
  // 和售票共用一份当天时刻，避免大厅屏与实际可玩航次脱节。
  const drawFids = () => {const q = fidsC.getContext('2d'), now = ctx.game?.clock?.() || 0;
    q.fillStyle = '#071427'; q.fillRect(0,0,512,256); q.fillStyle = '#ffd23f'; q.font = 'bold 22px "Microsoft YaHei"'; q.fillText('鼓浪屿号 · 今日航次',16,32);
    Object.values(LOCAL_ROUTES).forEach((r,i) => {const y = 69+i*58; q.fillStyle = '#dce9ee'; q.font = 'bold 18px "Microsoft YaHei"'; q.fillText(r.name,16,y); q.fillStyle = '#8ed9c0'; q.fillText('¥'+r.price,420,y);
      q.font = '16px "Microsoft YaHei"'; q.fillStyle = '#fff'; q.fillText(r.deps.map(d => hhmm(d)+(d < now%1440 ? ' 已开' : '')).join(' / '),16,y+24);});
    q.fillStyle = '#ffd23f'; q.font = '14px "Microsoft YaHei"'; q.fillText('值机柜台自选班次 · 可留厅候船 / 跳到开船',16,244); fidsT.needsUpdate = true;
  }; drawFids();
  {const s = smid, t = at(smid, 13); bxL(s - 3.4, s + 3.4, t - .3, t + .3, 2.2, 6.0, darkM); plL(6.4, 3.4, s, t - .31, 4.1, 0, -1, M({color: '#000', emissive: '#ffffff', emissiveMap: fidsT, emissiveIntensity: 1}, false)); bxL(s - .3, s + .3, t - .25, t + .25, 0, 2.2, greyM); blk(s - .5, s + .5, t - .5, t + .5);}
  // 航班屏两边：四块邮轮航线海报灯箱（图在 assets/ui/cruise/，没有就不挂）
  CRUISE_ART.forEach((k, i) => {const s = smid + [-8.2, -5.4, 5.4, 8.2][i], t = at(smid, 13); if (i > 3) return;
    const pt = new THREE.TextureLoader().load(`../assets/ui/cruise/${k}.jpg`); pt.colorSpace = THREE.SRGBColorSpace; pt.anisotropy = 8;
    bxL(s - 1.25, s + 1.25, t - .15, t + .15, 2.25, 6.05, darkM); bxL(s - .12, s + .12, t - .1, t + .1, 0, 2.25, greyM);
    plL(2.2, 3.3, s, t - .16, 4.15, 0, -1, M({color: '#ffffff', map: pt, emissive: '#ffffff', emissiveMap: pt, emissiveIntensity: .35, roughness: .5}, false)); blk(s - .3, s + .3, t - .3, t + .3);});
  // 值机岛：四个，各 14 米长
  const ckT = tex(cvs(512, 64 * 4, q => {for (let i = 0; i < 4; i++) {q.fillStyle = '#123a6a'; q.fillRect(0, i * 64, 512, 64); q.fillStyle = '#fff'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText(`值机 CHECK-IN  ${String.fromCharCode(65 + i)}`, 256, i * 64 + 44);}}));
  ckT.wrapS = ckT.wrapT = THREE.ClampToEdgeWrapping; const ckM = M({map: ckT, emissive: '#ffffff', emissiveMap: ckT, emissiveIntensity: .6}, false);
  const CKS = [smid - 39, smid - 21, smid + 3, smid + 21];
  CKS.forEach((s, i) => {const t = at(s, 19); bxL(s - 7, s + 7, t - .6, t + .6, 0, 1.05, whiteM); bxL(s - 7.05, s + 7.05, t - .65, t + .65, 1.05, 1.1, greyM); bxL(s - 7, s + 7, t + 1.6, t + 1.9, 0, 3.2, M({color: '#e6e8ea', roughness: .6}));
    const geo = new THREE.PlaneGeometry(6, .75).rotateY(yawL(0, -1)), uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1) / 4 + uv.getY(k) / 4); const [x, z] = toW(s, t + 1.58); add(geo.translate(x, g + 2.6, z), ckM);
    for (let k = -2; k <= 2; k++) {bxL(s + k * 2.6 - .25, s + k * 2.6 + .25, t - .2, t + .2, 1.1, 1.45, darkM); bxL(s + k * 2.6 - .5, s + k * 2.6 + .5, t - 1.6, t - .9, 0, .45, greyM);}   // 电脑、行李秤
    blk(s - 7.2, s + 7.2, t - .8, t + 2.0);});
  // 安检：三条通道（X 光机 + 安检门），两边一道玻璃隔断
  const SCS = [smid - 10, smid, smid + 10];
  SCS.forEach(s => {const t = at(s, 29); bxL(s - 1.6, s + 1.6, t - .6, t + .6, 0, 1.2, greyM); bxL(s - 1.2, s + 1.2, t - .45, t + .45, 1.2, 1.25, darkM); bxL(s - 2.2, s - 1.6, t - .4, t + .4, 0, .8, darkM); bxL(s + 1.6, s + 2.2, t - .4, t + .4, 0, .8, darkM);
    for (const o of [-.45, .45]) bxL(s + 2.8 + o - .08, s + 2.8 + o + .08, t - .15, t + .15, 0, 2.2, whiteM); bxL(s + 2.25, s + 3.35, t - .15, t + .15, 2.2, 2.35, whiteM); blk(s - 2.3, s + 2.3, t - .7, t + .7);});
  for (const [sa, sb] of [[s0 + 6, smid - 13.5], [smid - 6.5, smid - 3.5], [smid + 3.5, smid + 6.5], [smid + 13.5, s1 - 6]]) {const n = Math.max(1, Math.round((sb - sa) / 4)); for (let k = 0; k < n; k++) {const a = sa + (sb - sa) * k / n, b = sa + (sb - sa) * (k + 1) / n; bxL(a, b, at((a + b) / 2, 29) - .03, at((a + b) / 2, 29) + .03, 0, 2.2, glassM);}}
  // 候船区：一排排蓝色候船椅（朝陆侧，看得见航班屏）；椅子是一把把的（圆角坐垫、靠背、铝扶手、横梁）
  const CH = [];
  for (let row = 0; row < 5; row++) for (const [sa, sb] of [[smid - 46, smid - 8], [smid + 8, smid + 40]]) {const t0 = at((sa + sb) / 2, 34 + row * 3.2); for (let s = sa; s < sb; s += .62) {const r = tR(s); if (!r || t0 > r[1] - 4) continue; CH.push([s + .28, t0]);}
    bxL(sa, sb, t0 - .05, t0 + .05, 0, .42, greyM); blk(sa, sb, t0 - .45, t0 + .45);}
  // 免税店、咖啡（不挂牌子名字，只写「免税」「咖啡」）
  const shopSign = (txt, col) => {const t_ = tex(cvs(256, 64, q => {q.fillStyle = col; q.fillRect(0, 0, 256, 64); q.fillStyle = '#fff'; q.font = 'bold 34px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText(txt, 128, 45);})); t_.wrapS = t_.wrapT = THREE.ClampToEdgeWrapping; return M({map: t_, emissive: '#ffffff', emissiveMap: t_, emissiveIntensity: .6}, false);};
  const DFS = s1 - 22, CFS = s0 + 22;
  {const t = at(DFS, 4); bxL(DFS - 7, DFS + 7, t + 6, t + 6.3, 0, 4, whiteM); bxL(DFS - 7, DFS - 6.7, t, t + 6.3, 0, 4, whiteM); bxL(DFS + 6.7, DFS + 7, t, t + 6.3, 0, 4, whiteM); bxL(DFS - 7, DFS + 7, t, t + 6.3, 4, 4.3, whiteM);
    for (let k = 0; k < 4; k++) {const s = DFS - 5 + k * 3.3; bxL(s - 1, s + 1, t + 2.5, t + 3.5, 0, 1.2, M({color: '#e8dcc0', roughness: .5})); for (let j = 0; j < 5; j++) bxL(s - .8 + j * .35, s - .6 + j * .35, t + 2.8, t + 3.2, 1.2, 1.45 + (j % 2) * .12, [redM, seatM, M({color: '#d9a13a'}), whiteM][j % 4]);}
    for (let k = 0; k < 6; k++) bxL(DFS - 6.5 + k * 2.2, DFS - 5.5 + k * 2.2, t + 5.6, t + 6, .3, 3.6, M({color: '#f4ead2', emissive: '#ffcf8a', emissiveIntensity: .25}));
    plL(5, 1.2, DFS, t - .02, 4.8, 0, -1, shopSign('免税店  DUTY FREE', '#7a1c2c')); blk(DFS - 7.2, DFS + 7.2, t + 2.2, t + 6.5); blk(DFS - 7.2, DFS - 6.5, t, t + 6.5); blk(DFS + 6.5, DFS + 7.2, t, t + 6.5);}
  {const t = at(CFS, 6); bxL(CFS - 3, CFS + 3, t - 1.2, t + 1.2, 0, 1.05, M({color: '#6b4a31', roughness: .5})); bxL(CFS - 3.05, CFS + 3.05, t - 1.25, t + 1.25, 1.05, 1.1, whiteM); bxL(CFS - .4, CFS + .4, t - .3, t + .3, 1.1, 1.6, darkM);
    plL(4, 1, CFS, t - 1.3, 3.0, 0, -1, shopSign('咖啡  CAFÉ', '#3b2a20')); bxL(CFS - 3, CFS + 3, t - 1.25, t - 1.2, 2.5, 3.5, whiteM); blk(CFS - 3.2, CFS + 3.2, t - 1.4, t + 1.4);
    for (const d of [-5, 5]) {cyL(CFS + d, t - 4, .45, .45, .72, .76, whiteM, 16); cyL(CFS + d, t - 4, .05, .05, 0, .72, greyM, 6); blk(CFS + d - .6, CFS + d + .6, t - 4.6, t - 3.4);}}
  // 登船口：南头，两扇玻璃门通廊道
  const GS = s1 - 5, GT = ((tR(s1 - 5) || [0, 0])[0] + (tR(s1 - 5) || [0, 0])[1]) / 2 + 6;
  {bxL(GS - 2.5, GS - 1.3, GT - 3, GT + 3, 0, 1.1, whiteM); plL(5, 1.2, GS - 1.9, GT, 3.4, -1, 0, shopSign('登船口  GATE 1', '#1f5fae')); bxL(GS - 2, GS - 1.8, GT - 2.6, GT + 2.6, 2.7, 4.0, whiteM);
    bxL(GS + 1.2, GS + 1.4, GT - 4, GT + 4, 0, 3.6, glassM); blk(GS - 2.6, GS - 1.2, GT - 3.1, GT + 3.1);}

  shell = true;
  // =================== 精细化：幕墙铝翅片和横框、屋面铝包边、正门移门、门前花池路桩行李车、室内细部 ===================
  const aluM = M({color: '#c9ced2', metalness: .7, roughness: .3, emissive: '#2a2e30', emissiveIntensity: .2});
  for (let i = 0; i < LP.length; i++) {const p = LP[i], q = LP[(i + 1) % LP.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1) continue;
    const es = (q[0] - p[0]) / L, et = (q[1] - p[1]) / L; let ns = et, nt = -es; if (inPoly((p[0] + q[0]) / 2 + ns * .5, (p[1] + q[1]) / 2 + nt * .5)) {ns = -ns; nt = -nt;}
    const n = Math.max(1, Math.round(L / 1.6)), yawN = yawL(ns, nt), yawE = yawL(es, et);
    for (let k = 1; k < n; k++) {const s = p[0] + es * L * k / n, t = p[1] + et * L * k / n, top = roofAt(s, t) - g - .3, [x, z] = toW(s + ns * .15, t + nt * .15);
      add(new THREE.BoxGeometry(.07, top, .3).rotateY(yawN).translate(x, g + top / 2, z), aluM);}
    const np = Math.max(1, Math.round(L / 3));
    for (let k = 0; k < np; k++) {const fm = (k + .5) / np, s = p[0] + es * L * fm, t = p[1] + et * L * fm, [x, z] = toW(s + ns * .1, t + nt * .1);
      for (const y of [3.9, 11.7, 15.6]) if (roofAt(s, t) - g > y + .8) add(new THREE.BoxGeometry(.2, .1, L / np + .02).rotateY(yawE).translate(x, g + y, z), aluM);}}
  // 屋面每一节的边缘：一圈铝包边圆管（贝壳的「唇」），屋面上几道顺坡的铝压条
  mods.forEach((m, k) => {const ext = k < NM - 1 ? 1.6 : 0, sb = m.b + ext, edge = [];
    for (let i = 0; i <= 20; i++) {const s = m.a + (sb - m.a) * i / 20, [x, z] = toW(s, m.T0); edge.push(new THREE.Vector3(x, yR(k, s, m.T0) - 1.1, z));}
    for (let i = 1; i <= 14; i++) {const t = m.T0 + (m.T1 - m.T0) * i / 14, [x, z] = toW(sb, t); edge.push(new THREE.Vector3(x, yR(k, sb, t) - .9, z));}
    for (let i = 19; i >= 0; i--) {const s = m.a + (sb - m.a) * i / 20, [x, z] = toW(s, m.T1); edge.push(new THREE.Vector3(x, yR(k, s, m.T1) - 1.1, z));}
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 90, .16, 6), aluM);
    for (let i = 1; i < 6; i++) {const t = m.T0 + (m.T1 - m.T0) * i / 6, pts_ = []; for (let j = 0; j <= 12; j++) {const s = m.a + (sb - m.a) * j / 12, [x, z] = toW(s, t); pts_.push(new THREE.Vector3(x, yR(k, s, t) + .12, z));} add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts_), 24, .07, 4), aluM);}});
  // 正门：两组自动移门（铝框、门中缝）、门头小招牌、门前地垫和三级台阶
  {for (let k = 0; k <= 6; k++) {const s = smid - 7 + k * 14 / 6; bxL(s - .05, s + .05, ET - 2.62, ET - 2.48, 0, 4.4, aluM);} bxL(smid - 7, smid + 7, ET - 2.62, ET - 2.48, 3.0, 3.12, aluM); bxL(smid - 7, smid + 7, ET - 2.62, ET - 2.48, 4.3, 4.45, aluM);
    for (const d of [-3.5, 3.5]) bxL(smid + d - .02, smid + d + .02, ET - 2.66, ET - 2.44, 0, 3.0, darkM);
    const enT = tex(cvs(256, 48, q => {q.fillStyle = '#1f3a5a'; q.fillRect(0, 0, 256, 48); q.fillStyle = '#fff'; q.font = 'bold 26px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText('出发 入口  ENTRANCE', 128, 33);})); enT.wrapS = enT.wrapT = THREE.ClampToEdgeWrapping;
    plL(3.6, .66, smid, ET - 2.68, 3.65, 0, -1, M({map: enT, emissive: '#ffffff', emissiveMap: enT, emissiveIntensity: .5}, false));
    bxL(smid - 7.5, smid + 7.5, ET - 5.5, ET - 2.6, -.01, .02, M({color: '#3a3f46', roughness: 1}, false));
    for (let k = 0; k < 3; k++) bxL(smid - 9, smid + 9, ET - 5.6 - k * .35 - .35, ET - 5.6 - k * .35, 0, .15 - k * .05, stoneM);}
  // 门前：雨棚外沿一排石材花池（种着灌木）、一排不锈钢路桩、几辆行李车
  {const shrubM = M({color: '#3f7f3a', roughness: .9, flatShading: true, emissive: '#10260c', emissiveIntensity: .3}), lo = s => (tR(s) || [0, 0])[0];
    for (let s = s0 + 16; s < s1 - 10; s += 12) {if (Math.abs(s - smid) < 11) continue; const t = lo(s) - CAN - 1.6; bxL(s - 1.6, s + 1.6, t - .5, t + .5, 0, .55, stoneM); bxL(s - 1.5, s + 1.5, t - .4, t + .4, .55, .6, M({color: '#4a3a2c', roughness: 1}));
      for (let j = 0; j < 4; j++) {const [x, z] = toW(s - 1.1 + j * .74, t + (j % 2 ? .1 : -.1)); add(new THREE.IcosahedronGeometry(.42, 1).scale(1, .75, 1).translate(x, g + .85, z), shrubM);} blk(s - 1.7, s + 1.7, t - .6, t + .6);}
    for (let s = s0 + 12; s < s1 - 8; s += 3) {if (Math.abs(s - smid) < 10) continue; const t = lo(s) - CAN - 3.4; cyL(s, t, .1, .1, 0, .8, aluM, 10); cyL(s, t, .11, .11, .8, .86, darkM, 10);}
    for (let k = 0; k < 4; k++) {const s = smid + 9.5 + k * .9, t = ET - CAN + 1.5; bxL(s - .3, s + .3, t - .45, t + .45, .25, .28, aluM); bxL(s - .3, s + .3, t + .42, t + .45, .25, 1.05, aluM); bxL(s - .32, s + .32, t + .4, t + .5, 1.0, 1.06, redM);
      for (const [a, b] of [[-.25, -.4], [.25, -.4], [-.25, .4], [.25, .4]]) cyL(s + a, t + b, .06, .06, 0, .12, darkM, 8);}
    blk(smid + 9.1, smid + 12.9, ET - CAN + 1, ET - CAN + 2);}
  shell = false;
  // 室内：一排排候船椅（实例化，一把一把的）
  if (CH.length) {const sgn = (v[0] * Z.x + v[1] * Z.z) > 0 ? 0 : PI;
    const seatG = mergeGeometries([new RoundedBoxGeometry(.5, .08, .46, 2, .03).translate(0, .46, 0), new RoundedBoxGeometry(.5, .5, .06, 2, .025).rotateX(-.12).translate(0, .78, .24)]).rotateY(sgn);
    const armG = mergeGeometries([new THREE.BoxGeometry(.04, .03, .44).translate(.29, .63, 0), new THREE.BoxGeometry(.04, .2, .04).translate(.29, .53, -.16), new THREE.BoxGeometry(.06, .42, .06).translate(0, .21, .05)]).rotateY(sgn);
    const imS = new THREE.InstancedMesh(seatG, seatM, CH.length), imA = new THREE.InstancedMesh(armG, aluM, CH.length), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion().setFromRotationMatrix(ROT), one = new THREE.Vector3(1, 1, 1);
    CH.forEach(([s, t], i) => {const [x, z] = toW(s, t); m4.compose(new THREE.Vector3(x, g, z), q4, one); imS.setMatrixAt(i, m4); imA.setMatrixAt(i, m4);});
    imS.castShadow = imA.castShadow = true; imS.receiveShadow = true; scene.add(imS, imA);
    // 生图建模 降面数（2026-11-30）：570 把椅子 34 万面，室内的，离镜头 300 米外不画（包围球挪到地底下让视锥剔掉；不动 visible，和 indoor.js 不打架）
    {imS.computeBoundingSphere(); imA.computeBoundingSphere(); const bS = imS.boundingSphere.clone(), bA = imA.boundingSphere.clone(), NOW = new THREE.Sphere(new THREE.Vector3(0, -1e7, 0), 0); let ct = 0, cf = null;
      (ctx.onFrame = ctx.onFrame || []).push(dt => {ct -= dt || 0; if (ct > 0) return; ct = .5; const P = ctx.camera && ctx.camera.position; if (!P) return;
        const far = P.distanceTo(bS.center) - bS.radius > 300; if (far === cf) return; cf = far; imS.boundingSphere = far ? NOW : bS; imA.boundingSphere = far ? NOW : bA;});}
    for (const [sa, sb] of [[smid - 47, smid - 7], [smid + 7, smid + 41]]) {const t0 = at((sa + sb) / 2, 32.4), t1 = Math.min(at((sa + sb) / 2, 50), (tR((sa + sb) / 2) || [0, 0])[1] - 3); if (t1 > t0) bxL(sa, sb, t0, t1, 0, .025, M({color: '#5a6e8a', roughness: 1, emissive: '#101a28', emissiveIntensity: .2}, false));}}
  // 值机：行李传送带、柜台小屏、两头自助值机机、一米线
  CKS.forEach(s => {const t = at(s, 19);
    for (let k = -2; k <= 2; k++) {const x = s + k * 2.6; bxL(x - .5, x + .5, t - 1.62, t - .88, .45, .47, darkM); for (let j = 0; j < 5; j++) bxL(x - .48, x + .48, t - 1.55 + j * .14, t - 1.53 + j * .14, .47, .475, greyM); bxL(x - .2, x + .2, t - .63, t - .6, 1.1, 1.4, M({color: '#123a6a', emissive: '#3a7ad0', emissiveIntensity: .5}, false));}
    for (const d of [-8.6, 8.6]) {bxL(s + d - .3, s + d + .3, t - .3, t + .3, 0, 1.3, whiteM); bxL(s + d - .25, s + d + .25, t - .32, t - .3, .95, 1.35, M({color: '#0b2a4a', emissive: '#5fb0ff', emissiveIntensity: .6}, false)); blk(s + d - .4, s + d + .4, t - .4, t + .4);}
    for (let k = 0; k <= 8; k++) {const x = s - 6.4 + k * 1.6; cyL(x, t - 3.4, .025, .03, 0, .95, aluM, 8); cyL(x, t - 3.4, .14, .14, 0, .03, aluM, 12); if (k < 8 && k !== 4) bxL(x, x + 1.6, t - 3.41, t - 3.39, .86, .92, seatM);}});
  // 安检：通道前面一摞行李筐、传送滚筒、机器上的小屏
  SCS.forEach(s => {const t = at(s, 29); for (let j = 0; j < 4; j++) bxL(s - 2.15, s - 1.65, t - .35, t + .35, .8 + j * .09, .87 + j * .09, M({color: '#7a8a96', roughness: .6})); for (let j = 0; j < 8; j++) cyL(s - 1.55 + j * .4, t, .04, .04, 1.2, 1.24, aluM, 6);
    bxL(s - .5, s + .5, t + .5, t + .56, 1.25, 1.85, darkM); bxL(s - .45, s + .45, t + .49, t + .5, 1.3, 1.8, M({color: '#0b1a2a', emissive: '#4fe0a0', emissiveIntensity: .4}, false));});
  // 柱子上的指示屏、天花挂的欢迎条幅、几盆大绿植
  {const scT = tex(cvs(256, 96, q => {q.fillStyle = '#0b1f3a'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#ffd23f'; q.font = 'bold 26px "Microsoft YaHei",sans-serif'; q.fillText('登船口 GATE 1', 14, 40); q.fillStyle = '#fff'; q.font = '20px "Microsoft YaHei",sans-serif'; q.fillText('→  南头  SOUTH', 14, 76);})); scT.wrapS = scT.wrapT = THREE.ClampToEdgeWrapping;
    const scM = M({map: scT, emissive: '#ffffff', emissiveMap: scT, emissiveIntensity: .8}, false); let n = 0;
    for (let s = s0 + 10; s < s1 - 6; s += 16) {const r = tR(s); if (!r) continue; for (let t = r[0] + 10; t < r[1] - 6; t += 16) if (inPoly(s, t) && distEdge(s, t) > 4 && n++ % 2 === 0) {bxL(s - .7, s + .7, t - .5, t - .46, 2.6, 3.4, darkM); plL(1.3, .5, s, t - .52, 3.0, 0, -1, scM);}}
    const bnT = tex(cvs(128, 512, q => {q.fillStyle = '#b3261e'; q.fillRect(0, 0, 128, 512); q.fillStyle = '#ffe08a'; q.font = 'bold 52px "KaiTi","STKaiti",serif'; q.textAlign = 'center'; ['欢', '迎', '来', '厦', '门'].forEach((c, i) => q.fillText(c, 64, 80 + i * 78)); q.font = 'bold 15px Arial'; q.fillText('WELCOME TO XIAMEN', 64, 492);})); bnT.wrapS = bnT.wrapT = THREE.ClampToEdgeWrapping;
    const bnM = M({map: bnT, side: DS, emissive: '#ffffff', emissiveMap: bnT, emissiveIntensity: .25}, false);
    for (const d of [-30, -18, 6, 18]) {const s = smid + d, t = at(s, 9); plL(1.4, 3.6, s, t, 5.9, 0, -1, bnM); bxL(s - .75, s + .75, t - .03, t + .03, 7.7, 7.75, aluM); bxL(s - .75, s + .75, t - .03, t + .03, 4.05, 4.1, aluM);}
    const potM = M({color: '#e8e4da', roughness: .6}), leafM = M({color: '#3f8f45', roughness: .9, flatShading: true, emissive: '#10260c', emissiveIntensity: .3}, false), trunkM = M({color: '#6b5a3a'});
    for (const [s, dt_] of [[smid - 8, 3], [smid + 8, 3], [s0 + 14, 12], [s1 - 34, 12], [smid - 50, 26], [smid + 44, 26]]) {const t = at(s, dt_); cyL(s, t, .45, .35, 0, .7, potM, 16);
      for (let j = 0; j < 7; j++) {const a = j / 7 * PI * 2, [x, z] = toW(s + Math.cos(a) * .5, t + Math.sin(a) * .5); add(new THREE.ConeGeometry(.16, 1.2, 4).rotateZ(.6).rotateY(-a).translate(x, g + 1.35, z), leafM);}
      cyL(s, t, .06, .08, .7, 1.7, trunkM, 6); blk(s - .6, s + .6, t - .6, t + .6);}}

  const pick = a => a[Math.floor(rn() * a.length)];
  // =================== 候船厅再加满：旅客、行李打包机、售货机、儿童区、按摩椅、外币兑换、邮轮模型、免税店咖啡吧加料 ===================
  const MOREIA = [], freeAt = (s, t, r = 1.2) => inPoly(s, t) && distEdge(s, t) > r + .6 && !BLc.some(b => s > b[0] - r && s < b[1] + r && t > b[2] - r && t < b[3] + r);
  const placeC = (s, t, r) => {for (let rad = 0; rad <= 18; rad++) for (let k = 0; k < (rad ? 20 : 1); k++) {const a = k / 20 * PI * 2, ps = s + Math.cos(a) * rad, pt = t + Math.sin(a) * rad; if (freeAt(ps, pt, r)) return [ps, pt];} return [null, null];};
  const obL = (s, t, ang, w, h, d, y0, m, os = 0, ot = 0) => {const c = Math.cos(ang), sn_ = Math.sin(ang), ps = s + os * c + ot * sn_, pt = t - os * sn_ + ot * c, [x, z] = toW(ps, pt); return add(new THREE.BoxGeometry(w, h, d).applyMatrix4(ROT).applyMatrix4(new THREE.Matrix4().makeRotationY(ang)).translate(x, g + y0 + h / 2, z), m);};
  const colors = ['#2f6fc0', '#c0392b', '#e8a33d', '#3f8f45', '#ece6da', '#5a4a8a', '#1d1d20', '#d86f97', '#6fb7a8', '#b88f5f'];
  // ---- 旅客：坐着的（候船椅上随机坐一部分）、值机排队的、拖着箱子走来走去的（都是实例化的小人）----
  const sgnC = (v[0] * Z.x + v[1] * Z.z) > 0 ? 0 : PI;
  const seated = CH.filter((_, i) => (i * 7919) % 100 < 32), queue = [], walkers = [];
  for (const s of CKS) {const t = at(s, 19); for (let k = 0; k < 3; k++) for (let q = 0; q < 2; q++) queue.push([s - 5.2 + k * 2.6 * 2, t - 2.0 - q * .9]);}
  for (let k = 0; k < 10; k++) walkers.push({s: smid - 40 + rn() * 80, t: at(smid, 24 + (k % 3) * 1.2), v: (rn() < .5 ? -1 : 1) * (.8 + rn() * .5), c: colors[k % colors.length]});
  // 人统一用 toy.js 的 Q 版小人（toyfolk.js）；朝向：yawL(本地方向) 减去 TH 就是世界里绕 y 的角
  const FK = makeFolk(THREE), wy = (dx, dz) => yawL(dx, dz), sitY = wy(0, sgnC ? -1 : 1);
  FK.crowd(scene, seated.map(([s, t], i) => {const [x, z] = toW(s, t); return {x, y: g, z, ry: sitY, v: i * 3};}), 'sit');
  FK.crowd(scene, queue.map(([s, t], i) => {const [x, z] = toW(s, t); return {x, y: g, z, ry: wy(0, 1), v: i * 5 + 2};}), 'stand');
  const WK = FK.crowd(scene, walkers.map((w, i) => {const [x, z] = toW(w.s, w.t); return {x, y: g, z, ry: 0, v: i};}), 'stand');
  const bagG = new RoundedBoxGeometry(.38, .52, .22, 2, .05).translate(0, .32, 0), imBag = new THREE.InstancedMesh(bagG, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .4}), walkers.length);
  {const col = new THREE.Color(); walkers.forEach((w, i) => imBag.setColorAt(i, col.set(['#2f2f33', '#c0392b', '#2f6fc0', '#c9a35a'][i % 4]))); imBag.frustumCulled = false; scene.add(imBag);}
  const walkTick = (dt, T) => {const m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    walkers.forEach((w, i) => {w.s += w.v * dt; if (w.s > smid + 44 || w.s < smid - 48) w.v *= -1; const [x, z] = toW(w.s, w.t), bob = Math.abs(Math.sin(T * 6 + i)) * .03, ry = yawL(w.v > 0 ? 1 : -1, 0);
      WK.set(i, x, g + bob, z, ry); q.setFromAxisAngle(Y, ry);
      const [bx_, bz_] = toW(w.s - (w.v > 0 ? .55 : -.55), w.t + .25); m4.compose(new THREE.Vector3(bx_, g, bz_), q, one); imBag.setMatrixAt(i, m4);});
    imBag.instanceMatrix.needsUpdate = true;};
  MOREIA.push({get s() {return walkers[0].s;}, get t() {return walkers[0].t;}, r: 1.6, label: () => ['跟旅客打个招呼', '拖着行李箱的旅客'], act: () => toast('旅客：「你好！」', pick(['「我们坐这班去冲绳，第一次坐邮轮」', '「登船口在南头对吧？」', '「听说船上有水滑梯」', '「免税店的馅饼礼盒挺好吃」']))});
  // ---- 行李打包机：箱子在转盘上转，缠一圈圈保鲜膜 ----
  const wrap = new THREE.Group(); let wrapT = -1;
  {const [s, t] = placeC(CKS[3] + 11, at(CKS[3], 15), 1.4); if (s !== null) {bxL(s - .9, s + .9, t - .9, t + .9, 0, .25, M({color: '#2f6fc0', roughness: .4})); cyL(s, t, .6, .6, .25, .3, aluM, 28); bxL(s + .7, s + .9, t - .3, t + .3, .25, 2.0, aluM); bxL(s - .9, s + .9, t + .75, t + .9, .25, 1.4, M({color: '#2f6fc0', roughness: .4}));
    plL(1.6, .4, s, t + .74, 1.6, 0, -1, M({map: tex(cvs(256, 64, q => {q.fillStyle = '#2f6fc0'; q.fillRect(0, 0, 256, 64); q.fillStyle = '#fff'; q.font = 'bold 30px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText('行李打包', 128, 44);})), emissive: '#ffffff', emissiveIntensity: .2}, false));
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.45, .65, .28).translate(0, .62, 0), M({color: '#c0392b', roughness: .4})), film = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .7, 18, 1, true).translate(0, .62, 0), M({color: '#dff2f5', transparent: true, opacity: .45, side: DS, depthWrite: false}, false));
    film.scale.y = .01; wrap.add(bag, film); wrap.userData.film = film; const [x, z] = toW(s, t); wrap.position.set(x, g + .3 - .3, z); scene.add(wrap); blk(s - 1, s + 1, t - 1, t + 1);
    MOREIA.push({s, t: t - 1.6, r: 1.8, label: () => [wrapT >= 0 ? '正在打包…' : '给行李缠保鲜膜', '行李打包 · 托运更安心'], act: () => {if (wrapT >= 0) return; wrapT = 0; film.scale.y = .01; beep(500); toast('行李打包', '箱子在转盘上转，一圈圈缠上保鲜膜');}});}}
  // ---- 自动售货机两台 ----
  {const [s, t] = placeC(smid + 44, at(smid + 44, 44), 1.4); if (s !== null) for (let k = 0; k < 2; k++) {const ss = s + k * 1.2; bxL(ss - .5, ss + .5, t - .4, t + .4, 0, 1.9, k ? redM : M({color: '#2f6fc0', roughness: .4})); bxL(ss - .4, ss + .2, t - .42, t - .4, .5, 1.75, M({color: '#e8f6ff', emissive: '#9fe0ff', emissiveIntensity: .6}, false));
      for (let r = 0; r < 4; r++) for (let j = 0; j < 4; j++) cyL(ss - .33 + j * .15, t - .45, .03, .03, .58 + r * .3, .7 + r * .3, [redM, M({color: '#3f8f45'}), M({color: '#e8a33d'}), whiteM][(r + j) % 4], 8); blk(ss - .6, ss + .6, t - .5, t + .5);
      MOREIA.push({s: ss, t: t - 1.4, r: 1.3, label: () => ['买瓶饮料', '自动售货机 · ¥5 · 体力 +8'], act: () => {const r = use({n: '售货机饮料', p: 5, st: 8, kind: 'food', id: 'cruise_vend', d: '候船厅自动售货机里的冰饮', where: '邮轮中心'}); if (!r.ok) {no(r); return;} beep(700); setTimeout(() => beep(400), 200); toast('「咚」一声掉下来一瓶', pick(['冰镇椰子水', '无糖乌龙茶', '橙汁', '矿泉水']) + ' · ¥5 · ' + stTxt(r));}});}}
  // ---- 儿童游乐区：软垫、滑梯、波波池 ----
  {const [s, t] = placeC(smid - 62, at(smid - 62, 40), 3.2); if (s !== null) {bxL(s - 3, s + 3, t - 3, t + 3, 0, .04, M({color: '#7fd0c0', roughness: 1}, false)); for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) cyL(s + a, t + b, .06, .06, 0, .7, M({color: '#f2c218'}), 8);
    bxL(s - 2.6, s - 1.4, t - 2.6, t - 1.4, 0, 1.6, M({color: '#e8a33d', roughness: .5})); {const [x, z] = toW(s - 2, t - 1.4); add(new THREE.BoxGeometry(.7, .08, 2.6).applyMatrix4(ROT).applyMatrix4(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(u[0], 0, u[1]), -.55)).translate(x, g + .85, z + 0), M({color: '#c0392b', roughness: .4}));}
    cyL(s + 1.4, t + 1.2, 1.2, 1.2, 0, .5, M({color: '#2f6fc0', roughness: .4}), 24); const bc = ['#c0392b', '#f2c218', '#3f8f45', '#2f6fc0', '#ffffff']; for (let k = 0; k < 60; k++) {const a = rn() * PI * 2, r = rn() * 1.05, [x, z] = toW(s + 1.4 + Math.cos(a) * r, t + 1.2 + Math.sin(a) * r); add(new THREE.IcosahedronGeometry(.07, 1).translate(x, g + .42 + rn() * .1, z), M({color: bc[k % 5], roughness: .4}));}
    blk(s - 2.7, s - 1.3, t - 2.7, t - 1.3); blk(s + .1, s + 2.7, t - .1, t + 2.5);
    MOREIA.push({s: s - 2, t: t + .2, r: 1.8, label: () => ['滑一下滑梯', '儿童游乐区（大人也可以）'], act: () => {beep(1200); setTimeout(() => beep(800), 150); setTimeout(() => beep(500), 300); toast('呜——', '从滑梯上溜了下来');}});
    MOREIA.push({s: s + 1.4, t: t - .6, r: 1.6, label: () => ['跳进波波池', ''], act: () => {for (let k = 0; k < 6; k++) setTimeout(() => beep(900 + rn() * 600), k * 60); toast('哗啦！', '彩色小球溅了一地');}});}}
  // ---- 一排按摩椅 ----
  {const [s, t] = placeC(smid + 48, at(smid + 48, 36), 2.6); if (s !== null) {const mm = M({color: '#3b2a20', roughness: .55}); for (let k = 0; k < 4; k++) {const ss = s - 1.8 + k * 1.2; obL(ss, t, 0, .8, .3, 1.0, 0, darkM); obL(ss, t, 0, .7, .2, .5, .3, mm); obL(ss, t, 0, .72, .9, .2, .45, mm, 0, sgnC ? -.45 : .45);}
    blk(s - 2.4, s + 2.4, t - .6, t + .6); MOREIA.push({s, t: t + (sgnC ? 1.4 : -1.4), r: 2.2, label: () => ['扫码坐按摩椅', '候船时松松肩 · ¥10 · 体力 +20'], act: () => {const r = use({n: '按摩椅', p: 10, st: 20, cd: 30, where: '邮轮中心'}); if (!r.ok) {no(r); return;} beep(600); toast('按摩椅启动', '扫码付了 ¥10 · 全身揉捏 10 分钟 · ' + stTxt(r));}});}}
  // ---- 外币兑换柜台 ----
  {const [s, t] = placeC(smid - 50, at(smid - 50, 9), 1.6); if (s !== null) {bxL(s - 1.6, s + 1.6, t - .5, t + .5, 0, 1.1, whiteM); bxL(s - 1.6, s + 1.6, t - .5, t + .5, 1.1, 2.3, glassM); bxL(s - 1.65, s + 1.65, t - .55, t + .55, 2.3, 2.6, M({color: '#1f5a3a'}));
    plL(2.6, .3, s, t - .56, 2.45, 0, -1, M({map: tex(cvs(256, 32, q => {q.fillStyle = '#1f5a3a'; q.fillRect(0, 0, 256, 32); q.fillStyle = '#fff'; q.font = 'bold 20px "Microsoft YaHei",sans-serif'; q.textAlign = 'center'; q.fillText('外币兑换 EXCHANGE', 128, 23);})), emissive: '#ffffff', emissiveIntensity: .3}, false)); blk(s - 1.7, s + 1.7, t - .6, t + .6);
    MOREIA.push({s, t: t - 1.5, r: 1.8, label: () => ['看看外币兑换', '去日本、韩国要换点零钱'], act: () => toast('外币兑换柜台', '日元、韩元、港币都能换 · 汇率以柜台当天挂牌为准')});}}
  // ---- 大邮轮模型（玻璃展柜）----
  {const [s, t] = placeC(smid - 11, at(smid - 11, 8.5), 1.8); if (s !== null) {bxL(s - 2.2, s + 2.2, t - .7, t + .7, 0, .9, M({color: '#6b4a31', roughness: .5})); const hull = new THREE.Shape(); hull.moveTo(-1.9, 0); hull.lineTo(1.6, 0); hull.quadraticCurveTo(2.05, .05, 2.0, .32); hull.lineTo(-1.95, .32); hull.lineTo(-1.9, 0);
    const [x, z] = toW(s, t); add(new THREE.ExtrudeGeometry(hull, {depth: .42, bevelEnabled: false}).translate(0, 0, -.21).applyMatrix4(ROT).translate(x, g + .92, z), whiteM); for (let k = 0; k < 4; k++) obL(s - .3 + k * .05, t, 0, 3.2 - k * .5, .14, .36 - k * .03, 1.24 + k * .14, k % 2 ? M({color: '#2f6fc0'}) : whiteM);
    obL(s - .8, t, 0, .3, .35, .22, 1.8, redM); bxL(s - 2.25, s + 2.25, t - .75, t + .75, .9, 2.2, glassM); blk(s - 2.3, s + 2.3, t - .8, t + .8);
    MOREIA.push({s, t: t - 1.6, r: 2, label: () => ['看邮轮模型', '1:200 的大邮轮'], act: () => toast('邮轮模型', '十几层甲板：顶层泳池、剧院、餐厅，船尾一排阳台房')});}}
  // ---- 免税店、咖啡吧加料 ----
  {const t = at(DFS, 4); for (let k = 0; k < 3; k++) {const s = DFS - 4.5 + k * 4.5; bxL(s - .8, s + .8, t + 4.3, t + 4.9, 0, .95, M({color: '#f4ead2'})); bxL(s - .82, s + .82, t + 4.3, t + 4.9, .95, 1.25, glassM); for (let j = 0; j < 6; j++) cyL(s - .6 + j * .24, t + 4.6, .04, .03, .95, 1.08 + (j % 3) * .03, [M({color: '#d86f97'}), M({color: '#e8c46a', metalness: .4}), M({color: '#7fb2ff'})][j % 3], 8);}
    bxL(DFS + 4.4, DFS + 6.2, t + 1.2, t + 1.9, 0, 1.0, darkM); bxL(DFS + 5.0, DFS + 5.5, t + 1.3, t + 1.5, 1.0, 1.3, M({color: '#111', emissive: '#5fb0ff', emissiveIntensity: .5}, false)); blk(DFS + 4.3, DFS + 6.3, t + 1.1, t + 2.0);
    MOREIA.push({s: DFS + 5.3, t: t + .2, r: 1.6, label: () => {const [n, p] = dutyNext(DUTY_TILL); return ['在收银台结账', `免税店 · 这回买：${n} ¥${p}（每按一次买一样）`];}, act: () => dutyBuy(DUTY_TILL, '结账成功')});}
  {const t = at(CFS, 6); bxL(CFS + 3.3, CFS + 4.6, t - 1.2, t - .2, 0, 1.0, whiteM); bxL(CFS + 3.32, CFS + 4.58, t - 1.18, t - .22, 1.0, 1.35, glassM); for (let k = 0; k < 8; k++) cyL(CFS + 3.5 + (k % 4) * .3, t - .9 + Math.floor(k / 4) * .4, .08, .08, 1.02, 1.08, [M({color: '#e8a33d'}), M({color: '#6b4a31'}), M({color: '#f4ead2'}), M({color: '#d86f97'})][k % 4], 12);
    plL(2.4, 1.2, CFS, t + 1.24, 2.2, 0, 1, M({map: tex(cvs(256, 128, q => {q.fillStyle = '#2b2a28'; q.fillRect(0, 0, 256, 128); q.fillStyle = '#f6e7c8'; q.font = '16px "Microsoft YaHei",sans-serif'; ['美式  18', '拿铁  22', '海盐芝士  26', '冰滴  28', '蛋挞  8', '馅饼  6'].forEach((l, i) => q.fillText(l, 16 + (i % 2) * 124, 30 + Math.floor(i / 2) * 34));})), emissive: '#ffffff', emissiveIntensity: .3}, false));
    blk(CFS + 3.2, CFS + 4.7, t - 1.3, t - .1); for (const d of [-9, -7]) {const [ps, pt] = placeC(CFS + d, t - 4, .8); if (ps === null) continue; cyL(ps, pt, .45, .45, .72, .76, whiteM, 16); cyL(ps, pt, .05, .05, 0, .72, greyM, 6); for (const a of [0, PI]) {const [cs_, ct_] = [ps + Math.cos(a) * .7, pt + Math.sin(a) * .7]; cyL(cs_, ct_, .2, .2, .44, .48, M({color: '#b88f5f'}), 14); cyL(cs_, ct_, .02, .02, 0, .44, greyM, 6);} blk(ps - .6, ps + .6, pt - .6, pt + .6);}
    MOREIA.push({s: CFS + 4, t: t - 2, r: 1.6, label: () => ['买个蛋挞', '甜品柜 · ¥8 · 体力 +6'], act: () => {const r = use({n: '葡式蛋挞', p: 8, st: 6, kind: 'food', id: 'cruise_tart', d: '咖啡吧甜品柜的葡式蛋挞，还是热的', where: '邮轮中心'}); if (!r.ok) {no(r); return;} toast('买了一个葡式蛋挞', '还是热的 · ¥8 · ' + stTxt(r));}});}
  // ---- 问询台广播：「叮咚——」----
  MOREIA.push({s: smid + 2.4, t: at(smid, 6.2), r: 1.4, label: () => ['听一段广播', '问询台的广播话筒旁边'], act: () => {beep(784); setTimeout(() => beep(659), 300); setTimeout(() => beep(523), 600); toast('「叮咚——」', pick(['前往冲绳的旅客请注意，现在开始登船，请到南头一号登船口', '请携带好随身物品，过安检时笔记本电脑需单独放置', '寻人启事：张先生，您的家人在问询台等您']));}});
  let TTc = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {TTc += dt; const P = ctx.__P; if (!P || Math.abs(P.y - g) > 30) return; walkTick(Math.min(dt, .05), TTc);
    if (wrapT >= 0) {wrapT += dt; wrap.rotation.y += dt * 6; wrap.userData.film.scale.y = Math.min(1, wrapT / 4); if (wrapT > 4.5) {wrapT = -1; toast('打包好了', '箱子裹得严严实实');}}});

  // =================== 登船廊道：二层玻璃走廊，柱子架着；两座廊桥搭到船上 ===================
  if (S.corr && S.corr.length >= 4) {const C = S.corr.map(([x, z]) => [x, z]), cL = C.map(([x, z]) => toL(x, z));
    // 长边方向：取最长的边
    let bi = 0, bl = 0; for (let i = 0; i < C.length; i++) {const [a, b] = C[i], [c, d] = C[(i + 1) % C.length], l = Math.hypot(c - a, d - b); if (l > bl) {bl = l; bi = i;}}
    const A = C[bi], B = C[(bi + 1) % C.length], D = C[(bi + 2) % C.length], ax = (B[0] - A[0]) / bl, az = (B[1] - A[1]) / bl, wv = [D[0] - B[0], D[1] - B[1]], wid = Math.hypot(...wv);
    const nx = wv[0] / wid, nz = wv[1] / wid, Y0 = g + 7.5, Y1 = g + 13;
    const cP = (l, w) => [A[0] + ax * l + nx * w, A[1] + az * l + nz * w];
    const CR = new THREE.Matrix4().makeBasis(new THREE.Vector3(ax, 0, az), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-az, 0, ax));
    const cbox = (l0, l1, w0, w1, y0, y1, m) => {const [x, z] = cP((l0 + l1) / 2, (w0 + w1) / 2); add(new THREE.BoxGeometry(l1 - l0, y1 - y0, Math.abs(w1 - w0)).applyMatrix4(CR).translate(x, (y0 + y1) / 2, z), m);};
    cbox(0, bl, 0, wid, Y0, Y0 + .5, whiteM); cbox(0, bl, 0, wid, Y1, Y1 + .4, whiteM); cbox(-.2, bl + .2, -.3, wid + .3, Y1 + .4, Y1 + .9, fasM);
    for (const w of [0, wid]) {const pos = [], uv = []; const p0 = cP(0, w), p1 = cP(bl, w); for (const [x, y, z, uu, vv] of [[p0[0], Y0 + .5, p0[1], 0, 0], [p1[0], Y0 + .5, p1[1], bl / 6.4, 0], [p1[0], Y1, p1[1], bl / 6.4, 1], [p0[0], Y0 + .5, p0[1], 0, 0], [p1[0], Y1, p1[1], bl / 6.4, 1], [p0[0], Y1, p0[1], 0, 1]]) {pos.push(x, y, z); uv.push(uu, vv);}
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); add(geo, cwM);}
    for (let l = 0; l <= bl; l += 2) for (const w of [-.06, wid + .06]) {const [x, z] = cP(l, w); add(new THREE.BoxGeometry(.07, Y1 - Y0 - .5, .14).rotateY(Math.atan2(nx, nz)).translate(x, (Y0 + .5 + Y1) / 2, z), aluM);}
    for (let l = 3; l < bl - 1; l += 12) for (const w of [1.2, wid - 1.2]) {const [x, z] = cP(l, w); add(new THREE.CylinderGeometry(.5, .5, Y0 - g + .2, 14).translate(x, (g + Y0) / 2, z), colM); const [ls, lt] = toL(x, z); blk(ls - .65, ls + .65, lt - .65, lt + .65);}
    const cc = ship && ship.c, cs = ship ? Math.cos(ship.face) : 1, sn = ship ? Math.sin(ship.face) : 0, SP = (a, b) => [cc[0] + a * cs + b * sn, cc[1] - a * sn + b * cs];
    if (ship) for (const a of [-35, 25]) {const [hx, hz] = SP(a, -17.4); let best = 1e9, bp = null; for (let l = 0; l <= bl; l += 1) for (const w of [0, wid]) {const [x, z] = cP(l, w), d = Math.hypot(x - hx, z - hz); if (d < best) {best = d; bp = [x, z];}}
      const dx = hx - bp[0], dz = hz - bp[1], L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
      add(new THREE.BoxGeometry(3.2, 2.8, L).rotateY(yaw).translate((bp[0] + hx) / 2, Y0 + 2.2, (bp[1] + hz) / 2), whiteM);
      add(new THREE.BoxGeometry(3.3, .9, L).rotateY(yaw).translate((bp[0] + hx) / 2, Y0 + 2.6, (bp[1] + hz) / 2), M({color: '#2b3a48', roughness: .1, metalness: .5}));
      add(new THREE.CylinderGeometry(.35, .35, Y0 - g + 1, 12).translate(bp[0] + dx * .55, (g + Y0 + 1) / 2, bp[1] + dz * .55), greyM); const [ls, lt] = toL(bp[0] + dx * .55, bp[1] + dz * .55); blk(ls - .5, ls + .5, lt - .5, lt + .5);}}

  // =================== 合并 ===================
  for (const [m, arr] of acc) {const me = new THREE.Mesh(mergeGeometries(arr), m); me.castShadow = !!m.userData.cast; me.receiveShadow = true; if (m.transparent) me.renderOrder = 1; scene.add(me);}
  ctx.onTod && ctx.onTod.push(t => {for (const [m, d, n] of nightGlow) m.emissiveIntensity = d + (n - d) * t.night;});

  // =================== 挡人：玻璃墙（除了门）、里面的家具 ===================
  const DOORS = [[smid - 6.5, smid + 6.5], [s0 + 30, s0 + 36], [s1 - 40, s1 - 34]];   // 陆侧三处门（正门最宽）
  const isLand = (s, t) => {const r = tR(s); return r && Math.abs(t - r[0]) < 1.2;};
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (y < g - 2 || y > g + 9) return false;
    const [s, t] = toL(x, z); if (s < s0 - 40 || s > s1 + 300 || Math.abs(t) > 90) return false;
    if (s > s0 - 3 && s < s1 + 3 && distEdge(s, t) < .45) {if (isLand(s, t) && DOORS.some(([a, b]) => s > a && s < b)) return false; return true;}
    for (const b of BLc) if (s > b[0] && s < b[1] && t > b[2] && t < b[3]) return true;
    return false;
  });

  // =================== 邮轮顶层甲板（登船以后能走）===================
  const DECK = 44, dA0 = -70, dA1 = 58, dB = 8.4;
  const toShip = (x, z) => {const dx = x - ship.c[0], dz = z - ship.c[1], c = Math.cos(ship.face), s = Math.sin(ship.face); return [dx * c - dz * s, dx * s + dz * c];};
  const SPw = (a, b) => {const c = Math.cos(ship.face), s = Math.sin(ship.face); return [ship.c[0] + a * c + b * s, ship.c[1] - a * s + b * c];};
  const BLd = [];
  // 生图建模 12-03：换成 Blender 建的「鼓浪屿号」（cruise_ship.js：船身、10 层上层建筑、丽都甲板 44 米和这里 DECK 同高、能走的甲板和楼梯）；
  //   下面这层旧的程序甲板（玻璃栏杆、躺椅、泳池、汽笛台）只在网址带 ?oldship 时才建；登船 toDeck、下船、汽笛、泳池、躺椅这些交互（DIA）照旧
  const OLDSHIP = /oldship/.test(location.search);
  if (ship && !OLDSHIP) import('./cruise_ship.js?v=934').then(m => {ctx.cruiseShip = m.makeCruiseShip(ctx, ship);}).catch(e => console.error('邮轮（新）', e));
  if (ship && !OLDSHIP && !/nocruiseride/.test(location.search)) import('./cruise_ride.js?v=934').then(m => m.makeCruiseRide(ctx)).catch(e => console.error('坐邮轮', e));   // 玩法设计 12-03：买票、开船环鼓浪屿 / 鹭江夜游、广播、船上玩的（cruise_ride.js）
  if (ship && OLDSHIP) {
    ctx.surfaces.push((x, z, yNow) => {if (yNow < DECK - 6) return null; const [a, b] = toShip(x, z); return a > dA0 && a < dA1 && Math.abs(b) < dB ? DECK : null;});
    (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {if (y < DECK - 6) return false; const [a, b] = toShip(x, z); return a > dA0 - 2 && a < dA1 + 2 && Math.abs(b) < dB + 2;});
    ctx.blockers.push((x, z, y) => {if (y < DECK - 6) return false; const [a, b] = toShip(x, z); if (a < dA0 - 10 || a > dA1 + 10 || Math.abs(b) > 20) return false;
      if (a < dA0 + .4 || a > dA1 - .4 || Math.abs(b) > dB - .4) return true; for (const q of BLd) if (a > q[0] && a < q[1] && b > q[2] && b < q[3]) return true; return false;});
    // 甲板上的东西：一圈玻璃栏杆、两排躺椅、汽笛台
    const dk = [], dAdd = (geo, m) => dk.push([geo, m]);
    const SR = new THREE.Matrix4().makeBasis(new THREE.Vector3(Math.cos(ship.face), 0, -Math.sin(ship.face)), new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.sin(ship.face), 0, Math.cos(ship.face)));
    const sbox = (a0, a1, b0, b1, y0, y1, m) => {const [x, z] = SPw((a0 + a1) / 2, (b0 + b1) / 2); dAdd(new THREE.BoxGeometry(a1 - a0, y1 - y0, b1 - b0).applyMatrix4(SR).translate(x, y0 + (y1 - y0) / 2, z), m);};
    for (const b of [-dB, dB]) sbox(dA0, dA1, b - .03, b + .03, DECK, DECK + 1.1, glassM); for (const a of [dA0, dA1]) sbox(a - .03, a + .03, -dB, dB, DECK, DECK + 1.1, glassM);
    for (const b of [-dB, dB]) sbox(dA0, dA1, b - .05, b + .05, DECK + 1.08, DECK + 1.14, greyM);
    const teakT = tex(cvs(128, 128, (q, w, h) => {for (let y = 0; y < h; y += 8) {q.fillStyle = `hsl(${28 + rn() * 6},${42 + rn() * 10}%,${44 + rn() * 10}%)`; q.fillRect(0, y, w, 7); q.fillStyle = '#3a2614'; q.fillRect(0, y + 7, w, 1);} q.fillStyle = 'rgba(40,25,12,.5)'; for (let y = 0; y < h; y += 8) q.fillRect((y * 37) % w, y, 1, 7);}));
    const teakM = M({map: teakT, roughness: .7, emissive: '#2a1a0c', emissiveIntensity: .15}, false), cushM = M({color: '#2f6fc0', roughness: .8, emissive: '#0a1a3a', emissiveIntensity: .2}), poolW = M({color: '#3fc6e6', roughness: .05, metalness: .1, emissive: '#1a8ab0', emissiveIntensity: .45}, false);
    const umbM = M({color: '#f2f2f2', roughness: .8, side: DS}), umbR = M({color: '#d6281e', roughness: .8, side: DS});
    {const tg = new THREE.PlaneGeometry(dA1 - dA0, dB * 2), uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (dA1 - dA0) / 1.6, uv.getY(i) * dB * 2 / 1.6);
      const [x, z] = SPw((dA0 + dA1) / 2, 0); dAdd(tg.rotateX(-PI / 2).applyMatrix4(SR).translate(x, DECK + .02, z), teakM);}
    sbox(-12, 4, -3.5, 3.5, DECK + .03, DECK + .45, whiteM); sbox(-11.6, 3.6, -3.1, 3.1, DECK + .45, DECK + .47, poolW); BLd.push([-12.2, 4.2, -3.7, 3.7]);
    for (const b of [-6, 6]) for (let a = -55; a < 45; a += 3.2) {if (a > -14 && a < 6) continue; sbox(a, a + 1.9, b - .35, b + .35, DECK + .25, DECK + .35, whiteM); sbox(a + .05, a + 1.5, b - .33, b + .33, DECK + .35, DECK + .42, cushM); sbox(a + 1.5, a + 1.9, b - .35, b + .35, DECK + .35, DECK + .85, cushM); BLd.push([a - .1, a + 2, b - .45, b + .45]);}
    for (const [a, b, k] of [[-30, -3.5, 0], [-22, 3.5, 1], [20, -3.5, 1], [30, 3.5, 0]]) {const [x, z] = SPw(a, b); dAdd(new THREE.CylinderGeometry(.04, .04, 2.4, 6).translate(x, DECK + 1.2, z), greyM); dAdd(new THREE.ConeGeometry(1.4, .6, 8, 1, true).translate(x, DECK + 2.5, z), k ? umbR : umbM); BLd.push([a - .3, a + .3, b - .3, b + .3]);}
    sbox(48, 50, -.8, .8, DECK, DECK + 1.2, redM); BLd.push([47.8, 50.2, -1, 1]);
    for (const [m, list] of [[glassM, dk.filter(q => q[1] === glassM)], [greyM, dk.filter(q => q[1] === greyM)], [whiteM, dk.filter(q => q[1] === whiteM)], [redM, dk.filter(q => q[1] === redM)], ...[teakM, cushM, poolW, umbM, umbR].map(m => [m, dk.filter(q => q[1] === m)])]) if (list.length) {const me = new THREE.Mesh(mergeGeometries(list.map(q => q[0].index ? q[0].toNonIndexed() : q[0])), m); me.castShadow = true; scene.add(me);}
  }

  // =================== 互动：值机 → 安检 → 登船；甲板上 ===================
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  // 收钱 / 回体力 / 进背包统一走 ctx.game.consume；失败把 r.msg 提示出来
  const use = o => ctx.game && ctx.game.consume ? ctx.game.consume(o) : {ok: false, msg: '现在用不了，稍后再试'};
  const no = r => {beep(220); toast(r.msg);};
  const stTxt = r => r.gain ? `体力 +${r.gain}` : '体力已经满了';
  // 免税店：每按一次 F 买一样，轮流换；钱不够也换到下一样，免得卡在贵的上
  const DUTY = {香水: [300, '一瓶香水'], 丝巾: [200, '一条丝巾'], 铁观音: [120, '一罐铁观音'], 馅饼礼盒: [40, '一盒鼓浪屿馅饼礼盒'], 牛轧糖: [35, '一盒牛轧糖'], 白鹭冰箱贴: [25, '一个白鹭冰箱贴']};
  const DUTY_TILL = {i: 0, list: ['香水', '铁观音', '馅饼礼盒', '丝巾']}, DUTY_SHOP = {i: 0, list: ['馅饼礼盒', '铁观音', '牛轧糖', '白鹭冰箱贴']};
  const DUTY_ID = {馅饼礼盒: 'xb', 铁观音: 'tea'};   // 和街边手信店同一种东西：背包合并，「买馅饼」委托也算
  const dutyNext = q => {const n = q.list[q.i % q.list.length]; return [n, ...DUTY[n]];};
  const dutyBuy = (q, title) => {const [n, p, d] = dutyNext(q); q.i++; const r = use({n, p, kind: 'bag', id: DUTY_ID[n] || n, d, where: '邮轮中心免税店'}); if (!r.ok) {no(r); return;}
    beep(1300); toast(title, `${d} · 免税价 ¥${p} · 放进背包（现在有 ${r.count} 件）`);};
  let AC = null; const ac = () => {if (!AC) {try {AC = new (window.AudioContext || window.webkitAudioContext)();} catch (e) {}} if (AC && AC.state === 'suspended') AC.resume(); return AC;};
  const snd = (f, t0, dur, vol, type = 'sawtooth') => {const a = ac(); if (!a) return; const o = a.createOscillator(), o2 = a.createOscillator(), gn = a.createGain(), fl = a.createBiquadFilter(); o.type = type; o2.type = type; o.frequency.value = f; o2.frequency.value = f * 1.5; fl.type = 'lowpass'; fl.frequency.value = 900;
    o.connect(fl); o2.connect(fl); fl.connect(gn); gn.connect(audioOut(a,'ride')); gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(vol, t0 + .15); gn.gain.setValueAtTime(vol, t0 + dur - .3); gn.gain.linearRampToValueAtTime(0, t0 + dur); o.start(t0); o2.start(t0); o.stop(t0 + dur + .05); o2.stop(t0 + dur + .05);};
  const horn = () => {const a = ac(); if (!a) return; snd(110, a.currentTime, 2.2, .12); snd(110, a.currentTime + 2.6, 1.2, .1);};
  const beep = (f = 880) => {const a = ac(); if (!a) return; const o = a.createOscillator(), gn = a.createGain(); o.frequency.value = f; o.connect(gn); gn.connect(audioOut(a,'ride')); gn.gain.setValueAtTime(.06, a.currentTime); gn.gain.exponentialRampToValueAtTime(.001, a.currentTime + .25); o.start(); o.stop(a.currentTime + .3);};
  let pass = null, cleared = false, hold = null, sitK = null;
  const P_ = () => ctx.__P;
  const yawW = (dx, dz) => Math.atan2(dx, dz);
  const seat = (x, z, y, yaw, out, kind = 'sit') => {const P = P_(); hold = {x, z, y}; sitK = {kind, out}; P.x = x; P.z = z; P.y = y; P.yaw = yaw; P.pitch = 0;};
  const getUp = () => {if (!sitK) return; const P = P_(), o = sitK.out; hold = null; sitK = null; P.x = o[0]; P.z = o[1]; P.y = o[2];};
  // 全屏过场
  const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(#173a5a,#04101c);color:#f3e6c8;font:600 30px "Microsoft YaHei",sans-serif;letter-spacing:6px;pointer-events:none;opacity:0';
  document.body.appendChild(ov); let fx = null;
  const cut = (html, dur, mid, end) => {fx = {t: 0, dur, mid, end, done: false}; ov.innerHTML = html; ov.style.display = 'flex';};
  const toDeck = (skip = false) => cut('<div>登船</div><div style="font:15px Microsoft YaHei;margin-top:16px;letter-spacing:2px;opacity:.8">走过登船廊桥 · 进入鼓浪屿号</div>', 3.2, () => {const P = P_(), bp = ctx.cruiseRide && ctx.cruiseRide.boardPos(); if (bp) {P.x = bp[0]; P.y = bp[1]; P.z = bp[2]; P.yaw = bp[3]; P.pitch = 0; return;} const [x, z] = SPw(-20, 0); P.x = x; P.z = z; P.y = DECK; P.yaw = yawW(Math.cos(ship.face), -Math.sin(ship.face)); P.pitch = 0;},
    () => {horn(); if (ctx.cruiseRide) ctx.cruiseRide.onBoard(skip); else toast('欢迎登船！', '顶层甲板 · 对面就是海沧大桥和鼓浪屿 · 船头有汽笛 · 船尾按 F 下船'); ctx.emit && ctx.emit('cruise', 'board');});   // 玩法设计 12-03：上船以后（开船、广播、船上玩的）交给 cruise_ride.js
  const offShip = () => cut('<div>下船</div>', 2.4, () => {const P = P_(), [x, z] = toW(GS - 4, GT); P.x = x; P.z = z; P.y = g; P.yaw = yawL(-1, 0); P.pitch = 0; pass = null; cleared = false;}, () => toast('回到候船厅', '欢迎再来 · 再上船要重新值机、过安检'));
  const openCheckin = () => {
    if (fx) return;
    if (!ctx.cruiseRide) {
      if (/[?&](?:nocruiseride|oldship)(?:&|$)/.test(location.search)) {pass = '鼓浪屿号 · 停靠参观登船牌'; cleared = false; beep(); toast('值机完成', '过安检后可以上船参观');}
      else toast('船舶系统准备中', '稍候再选航线');
      return;
    }
    ctx.cruiseRide.openBooking((text, skip) => {
      if (pass !== text) cleared = false;
      pass = text; beep();
      if (skip && !fx) {
        const st = ctx.cruiseRide.state();
        if (st.st !== 'dock') {toast('本班已经开船', '可以在船上继续看景'); return;}
        if (st.onboard) {ctx.cruiseRide.skipToDeparture(); return;}
        getUp(); cleared = true; toDeck(true);
      }
    });
  };
  const IA = [
    {s: smid, t: at(smid, 6.2), r: 2.4, label: () => ['问询台', '怎么上船？'], act: () => toast('问询台：', '先去值机柜台办登船牌 → 过安检 → 南头登船口上船')},
    {s: smid, t: at(smid, 11.5), r: 2.6, label: () => ['看航班屏', '今天的出港航次'], act: openCheckin},
    // 玩法设计 12-03：有 cruise_ride.js 时值机 = 买船票（环鼓浪屿 / 鹭江夜游 / 金厦海域，自选班次），登船牌上写航次和开船时间
    ...CKS.map((s, i) => ({s, t: at(s, 17.6), r: 3.2, label: () => ctx.cruiseRide && !pass ? ctx.cruiseRide.ckLabel() : [pass ? '已经值过机了' : '办值机', `值机柜台 ${String.fromCharCode(65 + i)}`], act: openCheckin})),
    ...SCS.map(s => ({s: s - 2.8, t: at(s, 29), r: 2.4, label: () => [cleared ? '已经过了安检' : '过安检', 'X 光机 + 安检门'], act: () => {if (!pass) {toast('先去值机', '值机柜台在前面那排 A~D'); return;} if (cleared) return; cleared = true; beep(1200); toast('安检通过', '行李过机、人过安检门 · 去南头登船口');}})),
    {s: GS - 3.2, t: GT, r: 3, label: () => ['登船', pass ? (cleared ? '从廊道上船' : '先过安检') : '先值机、过安检'], act: () => {if (!pass) {toast('还没有登船牌', '先去值机柜台办理'); return;} if (!cleared) {toast('还没过安检', '安检在候船厅中间'); return;} toDeck();}},
    {s: DFS, t: at(DFS, 1.5), r: 3, label: () => {const [n, p] = dutyNext(DUTY_SHOP); return ['逛免税店', `挑点伴手礼 · 这回拿：${n} ¥${p}（每按一次买一样）`];}, act: () => dutyBuy(DUTY_SHOP, '买了伴手礼')},
    {s: CFS, t: at(CFS, 4.2), r: 2.4, label: () => ['买杯咖啡', '拿铁 ¥22 · 体力 +10'], act: () => {const r = use({n: '拿铁', p: 22, st: 10, kind: 'food', id: 'cruise_coffee', d: '候船厅咖啡吧的一杯拿铁', where: '邮轮中心'}); if (!r.ok) {no(r); return;} toast('买了一杯拿铁', '¥22 · ' + stTxt(r));}},
    {s: smid, t: at(smid, -CAN - 10), r: 4, label: () => ['在招牌前拍张照', '「厦门国际邮轮中心」'], act: () => {beep(1500); toast('咔嚓！', '在「厦门国际邮轮中心」红字招牌前拍了张照');}},
    ...[0, 1, 2, 3].map(row => ({s: smid - 27, t: at(smid - 27, 33 + row * 3.2), r: 1.6, label: () => ['坐下候船', '蓝色候船椅'], act: () => {const s = smid - 27, t = at(s, 34 + row * 3.2), [x, z] = toW(s, t); const [ox, oz] = toW(s, t - 1.2); seat(x, z, g - .5, yawL(0, -1), [ox, oz, g]); toast('坐下候船', 'F 起身');}})),
  ];
  IA.push(...MOREIA);
  const DIA = ship ? [
    {a: -4, b: 4.6, r: 2.4, label: () => ['泡泳池', '顶层甲板泳池 · 免费 · 体力 +20（每天 2 次）'], act: () => {const r = use({n: '甲板泳池', st: 20, mins: 20, daily: 2, where: '邮轮甲板'}); if (!r.ok) {no(r); return;} toast('在甲板泳池泡了 20 分钟', '海风、阳光 · ' + stTxt(r));}},
    {a: 47, b: 0, r: 3, label: () => ['拉汽笛', '呜——'], act: () => {horn(); toast('呜——', '汽笛声传遍了整个东渡港');}},
    {a: -66, b: 0, r: 3, label: () => ['下船', '回到候船厅'], act: () => offShip()},
    {a: 10, b: -6.9, r: 2.2, label: () => ['躺躺椅', '晒太阳看海'], act: () => {const [x, z] = SPw(10, -6.05), [ox, oz] = SPw(10, -4.2); seat(x, z, DECK - .9, yawW(...((c, s_) => [c, -s_])(Math.cos(ship.face), Math.sin(ship.face))), [ox, oz, DECK]); P_().pitch = .1; toast('躺在甲板躺椅上', '海风吹过来 · F 起身');}},
    {a: 10, b: 6.9, r: 2.2, label: () => ['躺躺椅', '晒太阳看海'], act: () => {const [x, z] = SPw(10, 6.05), [ox, oz] = SPw(10, 4.2); seat(x, z, DECK - .9, yawW(Math.cos(ship.face), -Math.sin(ship.face)), [ox, oz, DECK]); P_().pitch = .1; toast('躺在甲板躺椅上', '海风吹过来 · F 起身');}},
  ] : [];
  // 提示
  const pr = document.createElement('div'); pr.className = 'panel xprompt';                    // 样式在 ui.css
  pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>';
  document.body.appendChild(pr); let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  let cur = null;
  addEventListener('keydown', e => {if (ctx.cruiseRide?.bookingBusy() || e.code !== 'KeyF' || !(ctx.getMode && ctx.getMode() === 'walk') || fx) return; if (sitK) {getUp(); e.stopImmediatePropagation(); return;} if (cur) {cur.act(); e.stopImmediatePropagation();}}, true);
  (ctx.onWalk = ctx.onWalk || []).push(P => {if (hold) {P.x = hold.x; P.y = hold.y; P.z = hold.z;} if (fx && fx.hold) {P.x = fx.hold.x; P.y = fx.hold.y; P.z = fx.hold.z;}});
  let TT = 0, lastFidsMinute = -1;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    TT += dt; const P = P_(), minute = Math.floor(ctx.game?.clock?.() || 0);
    if (minute !== lastFidsMinute) {lastFidsMinute = minute; drawFids();}
    flags.forEach((f, i) => {const p = f.geometry.attributes.position; for (let k = 0; k < p.count; k++) {const x = p.getX(k); p.setZ(k, Math.sin(x * 1.6 - TT * 4 - i) * .18 * (x / 4.2));} p.needsUpdate = true;});
    if (fx) {fx.t += dt; if (!fx.hold && P) fx.hold = {x: P.x, y: P.y, z: P.z}; ov.style.opacity = fx.t < .4 ? fx.t / .4 : fx.t > fx.dur - .5 ? Math.max(0, (fx.dur - fx.t) / .5) : 1;
      if (!fx.done && fx.t > fx.dur / 2) {fx.done = true; fx.mid && fx.mid(); fx.hold = P ? {x: P.x, y: P.y, z: P.z} : null;}
      if (fx.t >= fx.dur) {const e = fx.end; fx = null; ov.style.display = 'none'; e && e();} show(); return;}
    cur = null;
    if (ctx.cruiseRide?.bookingBusy() || !P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (sitK) getUp(); show(); return;}
    if (sitK) {show('起身', ''); return;}
    const fx_ = Math.sin(P.yaw), fz_ = Math.cos(P.yaw); let bd = 1e9;
    const consider = (x, z, o) => {const dx = x - P.x, dz = z - P.z, d = Math.hypot(dx, dz); if (d > o.r) return; const dot = (dx * fx_ + dz * fz_) / (d || 1); if (d > 1 && dot < .25) return; const sc = d - dot * .6; if (sc < bd) {bd = sc; cur = o;}};
    if (Math.abs(P.y - g) < 3) {const [s, t] = toL(P.x, P.z); if (s > s0 - 40 && s < s1 + 10 && Math.abs(t) < 90) for (const o of IA) {const [x, z] = toW(o.s, o.t); consider(x, z, o);}}
    else if (ship && P.y > DECK - 6 && !ctx.cruiseRide) for (const o of DIA)   /* 玩法设计 12-03：新船上的互动（按模型互动点）由 cruise_ride.js 管 */ {const [x, z] = SPw(o.a, o.b); consider(x, z, o);}
    if (cur) {const [a, b] = cur.label(); show(a, b);} else show();
  });
  // 落脚点：正门外广场
  {const [x, z] = toW(smid + 12, at(smid, -CAN - 22)), [tx, tz] = toW(smid, ET); const sp = {name: '东渡邮轮中心', sub: '厦门国际邮轮中心 · 贝壳屋顶航站楼 · 进门值机、安检、登船', x, z, yaw: Math.atan2(tx - x, tz - z)};
    const k = ctx.spots.findIndex(q => q.name === '东渡邮轮中心'); if (k >= 0) ctx.spots[k] = sp; else ctx.spots.push(sp);}
  return {toL, toW, tR, distEdge, BLc, ET, DOORS, s0, s1, smid, g, mods, ship, state: () => ({pass, cleared, sit: !!sitK, fx: !!fx}), act: i => IA[i] && IA[i].act(), IA, DIA, toDeck, offShip, openCheckin};
}
