import {trim} from './sound_desk.js?v=1012';
// ---------- 白鹭洲公园音乐喷泉（地编 2026-12-01，用户：「白鹭洲我要有音乐喷泉」）----------
// 实景依据：
//   位置、形状：Esri World Imagery 卫星图（WGS84，和游戏同一套坐标）——白鹭洲西园、湖滨中路西侧，一个「钥匙孔」形水池：东边长方形、西边半圆，
//     全长约 63 米、宽约 36 米，长轴东西向（东头往北偏约 4°）；外面一圈花岗岩铺装、一圈绿篱，东边接入口广场。游戏里 OSM 的水池、广场就在这（中心 −451, −3596）
//   喷头、灯：东南网 2017-04-28 / 2017-05-01（白鹭洲音乐喷泉改造完成）——933 个喷头、1094 盏 LED 水下灯，中心最高喷约 40 米，14 种 3D 水舞水型（彩虹贯日、灯光水秀幕、欢乐花篮…），喷头可 360° 转
//   开演时间：厦门网 2024-06-14 / 2025-09-30——平时每周六晚 20:00—20:25、20:35—21:00 两场；节假日每晚三场
// 游戏里：喷头按「中心高喷 1 + 中轴 14 + 两侧摇摆 32 + 池边拱形 32 + 半圆外环 12 + 花篮内环 10 + 东头扇形水幕 9」共 110 个排（玩具化，实景九百多个合并成粗一点的水柱）
//   开演：每天（游戏时间）20:00 开一场（现实时间约 9 分钟、三首曲子）；画面切到「夜晚」时人在跟前也会开演（一场完了歇半分钟再来）；平时只有小涌泉、矮水柱慢慢起伏
//   音乐：项目里已有授权的 Kevin MacLeod 伴奏（assets/media，CC BY 4.0），WebAudio 分析音量和低音节拍，水柱跟着跳；声音随距离衰减，260 米外听不到
//   看满一首曲子（在 160 米内）盖「白鹭洲音乐喷泉」章（guide.js 里是 manual 印章，game.stampAt）
// 性能：水柱一个 InstancedMesh（参数放一张 128×3 的浮点贴图，着色器里弯成抛物线）、水珠一个 Points、落点水花一个 InstancedMesh、池水一个、静态件按材质合并；
//   相机 900 米外整组不画、不更新（只看钟点）
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SONGS} from './mediadata.js?v=1012';

export function makeFountain(ctx) {
  const {THREE, scene, camera, ground} = ctx;
  const CX = -451, CZ = -3596, A = 4.2 * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A);
  const L2W = (s, t) => [CX + s * ca + t * sa, CZ - s * sa + t * ca];
  const G0 = Math.max(...[[0, 24], [0, -24], [40, 0], [-38, 0]].map(([s, t]) => ground(...L2W(s, t))));   // 池子中心是 OSM 的水面（低），取铺装那圈的地面高
  const grp = new THREE.Group(); grp.position.set(CX, G0, CZ); grp.rotation.y = A; grp.name = 'fountain'; scene.add(grp);
  const WY = .3;   // 水面高（相对地面）
  // ---- 钥匙孔外轮廓：d = 往外扩多少米 ----
  const S0 = -13.5, R0 = 18, S1 = 31.5;
  const outline = (d, n = 40) => {const p = [[S1 + d, -(R0 + d)], [S0, -(R0 + d)]]; for (let k = 1; k < n; k++) {const a = -Math.PI / 2 - Math.PI * k / n; p.push([S0 + (R0 + d) * Math.cos(a), (R0 + d) * Math.sin(a)]);} p.push([S0, R0 + d], [S1 + d, R0 + d]); return p;};
  const inPool = (s, t) => (s >= S0 && s <= S1 && Math.abs(t) <= R0) || Math.hypot(s - S0, t) <= R0;
  const shape = (pts, holes = []) => {const sh = new THREE.Shape(pts.map(([s, t]) => new THREE.Vector2(s, -t))); for (const h of holes) sh.holes.push(new THREE.Path(h.map(([s, t]) => new THREE.Vector2(s, -t)))); return sh;};
  const ring = (d0, d1, y0, y1) => {const g = new THREE.ExtrudeGeometry(shape(outline(d1), [outline(d0).reverse()]), {depth: y1 - y0, bevelEnabled: false, curveSegments: 4}); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g;};
  const mat = (c, o = {}) => {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .7}, o)); m.userData.toy = true; return m;};
  // 铺装贴图：60 厘米见方的花岗岩砖（浅米灰、细缝）
  const tileTex = (() => {const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#ddd7ca'; q.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {q.fillStyle = ['#ddd7ca', '#d6cfc0', '#e2ddd1', '#d9d2c4'][(i * 3 + j * 5) % 4]; q.fillRect(i * 32 + 1, j * 32 + 1, 30, 30);}
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 2.4); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;})();
  const M = {tile: mat('#e4ddd0', {map: tileTex}), edge: mat('#a89d8a'), cope: mat('#eeeae2', {roughness: .45}), hedge: mat('#3d8a44', {roughness: .9}), step: mat('#cfc8ba'),
    pole: mat('#5d6266', {metalness: .5, roughness: .4}), glob: mat('#fff6df', {emissive: '#ffe6b0', emissiveIntensity: .3}), bench: mat('#9a6a43')};
  const GEO = new Map(), put = (m, g) => {let a = GEO.get(m); if (!a) GEO.set(m, a = []); a.push(g.index ? g.toNonIndexed() : g);};
  // 池沿（白色花岗岩，高出地面 0.55 米）、铺装带（6.3 米宽）、外边一道深色收边、绿篱（留东西南北四个口）
  put(M.cope, ring(0, .7, 0, .55));
  put(M.tile, ring(.7, 6.4, 0, .1));
  put(M.edge, ring(6.4, 7, 0, .12));
  {const pts = outline(8.2, 60), gap = (s, t) => (Math.abs(t) < 2.2 && (s > 30 || s < -30)) || (Math.abs(s - 9) < 2.2);
    for (let i = 0; i < pts.length - 1; i++) {const [s0, t0] = pts[i], [s1, t1] = pts[i + 1], L = Math.hypot(s1 - s0, t1 - t0), n = Math.max(1, Math.round(L / 1.6));
      for (let k = 0; k < n; k++) {const a0 = k / n, a1 = (k + 1) / n, ms = s0 + (s1 - s0) * (a0 + a1) / 2, mt = t0 + (t1 - t0) * (a0 + a1) / 2; if (gap(ms, mt)) continue;
        const g = new THREE.BoxGeometry(L / n + .08, .9, 1.3); g.rotateY(-Math.atan2(t1 - t0, s1 - s0)); g.translate(ms, .45, mt); put(M.hedge, g);}}}
  // 西头半圆外：三级花岗岩台阶看台（面朝水池），南北两边一排木条长椅
  for (let k = 0; k < 3; k++) {const r0 = R0 + 10 + k * 1.3, r1 = r0 + 1.3, n = 24, h = .42 * (k + 1);
    for (let i = 0; i < n; i++) {const a0 = Math.PI * (2 / 3 + (2 / 3) * i / n), a1 = Math.PI * (2 / 3 + (2 / 3) * (i + 1) / n), am = (a0 + a1) / 2, rm = (r0 + r1) / 2, len = rm * (a1 - a0) + .05;
      const g = new THREE.BoxGeometry(len, h, r1 - r0); g.rotateY(-(am + Math.PI / 2)); g.translate(S0 + rm * Math.cos(am), h / 2, rm * Math.sin(am)); put(M.step, g);}}
  for (const sg of [-1, 1]) for (let s = -8; s <= 28; s += 6) {const g = new THREE.BoxGeometry(2.2, .12, .5); g.translate(s, .45, sg * (R0 + 10.5)); put(M.bench, g);
    for (const e of [-.9, .9]) {const l = new THREE.BoxGeometry(.12, .45, .45); l.translate(s + e, .22, sg * (R0 + 10.5)); put(M.edge, l);}}
  // 绿篱外一圈庭院灯（夜里球灯亮）
  const LAMPS = []; {const pts = outline(10.4, 30); let acc = 0; for (let i = 0; i < pts.length - 1; i++) {const [s0, t0] = pts[i], [s1, t1] = pts[i + 1], L = Math.hypot(s1 - s0, t1 - t0);
    for (let u = (9 - acc); u < L; u += 9) {const s = s0 + (s1 - s0) * u / L, t = t0 + (t1 - t0) * u / L; if (Math.abs(t) < 3 && (s > 30 || s < -30)) continue; LAMPS.push([s, t]);} acc = (acc + L) % 9;}}
  for (const [s, t] of LAMPS) {const p = new THREE.CylinderGeometry(.07, .09, 3.6, 6); p.translate(s, 1.8, t); put(M.pole, p); const b = new THREE.SphereGeometry(.28, 10, 8); b.translate(s, 3.85, t); put(M.glob, b);}
  for (const [m, arr] of GEO) {const mesh = new THREE.Mesh(mergeGeometries(arr), m); mesh.receiveShadow = true; mesh.castShadow = m === M.hedge || m === M.step; grp.add(mesh);}
  // 走路挡人：池沿一圈（不让走进水里）
  if (ctx.addObs) {const pts = outline(.2, 40); for (let i = 0; i < pts.length - 1; i++) {const [s0, t0] = pts[i], [s1, t1] = pts[i + 1], L = Math.hypot(s1 - s0, t1 - t0); for (let u = 0; u < L; u += 1.2) {const [x, z] = L2W(s0 + (s1 - s0) * u / L, t0 + (t1 - t0) * u / L); ctx.addObs(x, z, .7, .6);}}}
  // 广场、看台上不长树
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {const dx = x - CX, dz = z - CZ; const s = dx * ca - dz * sa, t = dx * sa + dz * ca; if ((s > -50 && s < 44 && Math.abs(t) < 34) && (s > S0 || Math.hypot(s - S0, t) < R0 + 16)) return true; return prev ? prev(x, z, sc) : false;};}

  // =================== 喷头 ===================
  // 每个喷头：底座 (s, t)、组、默认朝向 ψ（局部 s-t 平面里的角度）
  const J = [], add = (s, t, g, psi = 0, extra = {}) => J.push(Object.assign({s, t, g, psi, k: J.length, H: 0, D: 0, dir: psi, w: .22, I: 0, c: [1, 1, 1], tH: 0, tD: 0, tDir: psi, tW: .22, tI: 0, tc: [1, 1, 1]}, extra));
  add(S0, 0, 'C', 0, {w: .55});                                                                                  // 中心高喷（实景最高 40 米）
  for (let s = -6; s <= 28.5; s += 2.5) add(s, 0, 'A');                                                          // 中轴一排
  for (const sg of [-1, 1]) for (let s = -10; s <= 28.5; s += 2.4) add(s, sg * 8, sg < 0 ? 'SN' : 'SS', sg * Math.PI / 2);   // 两侧摇摆喷头
  for (const sg of [-1, 1]) for (let s = -10; s <= 29.5; s += 2.6) add(s, sg * 15.5, sg < 0 ? 'PN' : 'PS', -sg * Math.PI / 2);   // 池边拱形（朝池中间喷）
  for (let i = 0; i < 12; i++) {const a = Math.PI * (100 + 160 * i / 11) / 180; add(S0 + 12 * Math.cos(a), 12 * Math.sin(a), 'R', Math.atan2(Math.sin(a), Math.cos(a)), {ra: a});}   // 半圆外环
  for (let i = 0; i < 10; i++) {const a = Math.PI * 2 * i / 10; add(S0 + 5.5 * Math.cos(a), 5.5 * Math.sin(a), 'B', a, {ra: a});}   // 花篮内环
  for (let i = 0; i < 9; i++) add(29.5, -14 + 3.5 * i, 'E', Math.PI, {ei: i});                                      // 东头扇形水幕
  const N = J.length, NT = 128;
  const GR = {}; for (const j of J) (GR[j.g] = GR[j.g] || []).push(j);
  // 参数贴图：第 0 行 (s, t, H, D)、第 1 行 (cosψ, sinψ, 粗细, 亮度)、第 2 行 (r, g, b, 相位)
  const JD = new Float32Array(NT * 3 * 4), JT = new THREE.DataTexture(JD, NT, 3, THREE.RGBAFormat, THREE.FloatType); JT.minFilter = JT.magFilter = THREE.NearestFilter; JT.needsUpdate = true;
  const U = {uJ: {value: JT}, uTime: {value: 0}, uNight: {value: 0}, uWY: {value: WY}, uPx: {value: 600}};
  const JET_GLSL = `uniform sampler2D uJ; uniform float uTime, uNight, uWY;
    vec4 J0(int i) {return texelFetch(uJ, ivec2(i, 0), 0);} vec4 J1(int i) {return texelFetch(uJ, ivec2(i, 1), 0);} vec4 J2(int i) {return texelFetch(uJ, ivec2(i, 2), 0);}
    // 抛物线：u 从 0（喷口）到 1（落回水面）；局部坐标 x = s、z = t、y 向上
    vec3 arc(vec4 a, vec4 b, float u) {return vec3(a.x + b.x * a.w * u, uWY + 4.0 * a.z * u * (1.0 - u), a.y + b.y * a.w * u);}
    vec3 arcT(vec4 a, vec4 b, float u) {return vec3(b.x * a.w, 4.0 * a.z * (1.0 - 2.0 * u), b.y * a.w);}
    vec3 jetCol(vec4 c, float u) {vec3 day = mix(vec3(.93, .98, 1.0), c.rgb, .15); vec3 nite = mix(c.rgb * 1.7, vec3(1.0), .18 * (1.0 - u)); return mix(day, nite, uNight);}`;
  // ---- 水柱：开口圆管 10 × 24 段，着色器里沿抛物线摆、越往上越粗、轻轻抖 ----
  const colGeo = new THREE.CylinderGeometry(1, 1, 1, 10, 24, true); colGeo.translate(0, .5, 0);
  const colMat = new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: JET_GLSL + `
    varying float vU, vA, vRim; varying vec3 vC;
    void main() {int i = gl_InstanceID; vec4 a = J0(i), b = J1(i), c = J2(i); float uMax = mix(.47, 1.0, clamp(a.w / (a.z * .6 + .5), 0.0, 1.0)); float u = position.y * uMax;   // 竖直的只画上升那半段
      vec3 p = arc(a, b, u), T = normalize(arcT(a, b, u) + vec3(1e-4, 0.0, 0.0)), N1 = normalize(cross(T, abs(T.y) < .9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), N2 = cross(T, N1);
      float r = b.z * (.7 + 2.0 * u * u) * (1.0 + .18 * sin(uTime * 9.0 + u * 23.0 + c.w * 6.0) * u);
      vec3 rad = normalize(position.x * N1 + position.z * N2);
      p += rad * r * step(.02, a.z);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
      vec3 nV = normalize((modelViewMatrix * vec4(rad, 0.0)).xyz); vRim = 1.0 - abs(dot(nV, normalize(-mv.xyz)));
      vU = position.y; vA = b.w * step(.05, a.z); vC = jetCol(c, u);}`,
    fragmentShader: `varying float vU, vA, vRim; varying vec3 vC; uniform float uNight;
    void main() {float al = vA * (.55 + .45 * vRim) * (1.0 - .35 * vU) * smoothstep(1.0, .9, vU); if (al < .01) discard; vec3 col = mix(vC * vec3(.78, .9, 1.0), vC * 1.15 + .08, vRim); gl_FragColor = vec4(col, min(1.0, al));}`});
  const cols = new THREE.InstancedMesh(colGeo, colMat, N); cols.frustumCulled = false; cols.renderOrder = 3; grp.add(cols);
  // ---- 水珠：每个喷头 24 颗，沿同一条抛物线飞、往外散，圆润的亮白蓝小球 ----
  const ND = 24, dg = new THREE.BufferGeometry(), dJ = new Float32Array(N * ND), dS = new Float32Array(N * ND * 3);
  for (let i = 0; i < N; i++) for (let k = 0; k < ND; k++) {const q = i * ND + k; dJ[q] = i; dS[q * 3] = Math.random(); dS[q * 3 + 1] = Math.random() * 6.283; dS[q * 3 + 2] = Math.random();}
  dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * ND * 3), 3)); dg.setAttribute('aJ', new THREE.BufferAttribute(dJ, 1)); dg.setAttribute('aS', new THREE.BufferAttribute(dS, 3));
  const dropMat = new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false,
    vertexShader: JET_GLSL + `uniform float uPx; attribute float aJ; attribute vec3 aS; varying float vA; varying vec3 vC;
    void main() {int i = int(aJ + .5); vec4 a = J0(i), b = J1(i), c = J2(i); float rate = .55 / sqrt(max(a.z, .4) / 6.0 + .3); float u = fract(uTime * rate + aS.x);
      vec3 p = arc(a, b, .25 + .75 * u); float spread = (.3 + 1.6 * u) * (b.z * 2.5 + a.z * .06); p += vec3(cos(aS.y), 0.0, sin(aS.y)) * spread * (.4 + .6 * aS.z);
      p.y = max(p.y, uWY + .05);
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
      float sz = (.25 + .3 * aS.z) * (.6 + b.z * 2.0) * step(.3, a.z) * b.w; gl_PointSize = sz * uPx / max(1.0, -mv.z);
      vA = b.w * (1.0 - u * .6); vC = jetCol(c, u);}`,
    fragmentShader: `varying float vA; varying vec3 vC; void main() {vec2 d = gl_PointCoord - .5; float r = dot(d, d); if (r > .25) discard; float hl = smoothstep(.12, .0, length(d - vec2(-.12, -.12)));
      gl_FragColor = vec4(vC + hl * .5, vA * (1.0 - smoothstep(.16, .25, r)) * .85);}`});
  const drops = new THREE.Points(dg, dropMat); drops.frustumCulled = false; drops.renderOrder = 4; grp.add(drops);
  // ---- 落点水花（白色泡沫圆盘，夜里带一点灯色）+ 喷口灯光晕 ----
  const foamGeo = new THREE.PlaneGeometry(2, 2); foamGeo.rotateX(-Math.PI / 2);
  const foamMat = new THREE.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false,
    vertexShader: JET_GLSL + `varying vec2 vP; varying float vA; varying vec3 vC;
    void main() {int i = gl_InstanceID % ${N}; bool glow = gl_InstanceID >= ${N}; vec4 a = J0(i), b = J1(i), c = J2(i);
      vec3 ctr = glow ? vec3(a.x, uWY + .03, a.y) : arc(a, b, 1.0) + vec3(0.0, .04, 0.0); float R = glow ? 1.1 + a.z * .05 : (.5 + a.z * .09 + b.z * 2.0);
      vec3 p = ctr + position * R; vP = position.xz; vA = glow ? uNight * (.25 + .75 * b.w) : b.w * step(.3, a.z) * .7; vC = glow ? c.rgb * 1.6 : jetCol(c, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);}`,
    fragmentShader: `varying vec2 vP; varying float vA; varying vec3 vC; uniform float uTime;
    void main() {float r = length(vP); if (r > 1.0) discard; float ring = .55 + .45 * sin(r * 14.0 - uTime * 6.0); gl_FragColor = vec4(vC, vA * (1.0 - r) * ring);}`});
  const foam = new THREE.InstancedMesh(foamGeo, foamMat, N * 2); foam.frustumCulled = false; foam.renderOrder = 2; grp.add(foam);
  // ---- 池水：浅蓝玩具水面 + 一张 32×18 的灯光图（喷头灯照亮的地方发亮）----
  const LW = 32, LH = 18, LD = new Uint8Array(LW * LH * 4), LT = new THREE.DataTexture(LD, LW, LH, THREE.RGBAFormat); LT.magFilter = LT.minFilter = THREE.LinearFilter; LT.needsUpdate = true;
  const waterGeo = new THREE.ShapeGeometry(shape(outline(.05, 48)), 4); waterGeo.rotateX(-Math.PI / 2); waterGeo.translate(0, WY, 0);
  {const p = waterGeo.attributes.position, uv = waterGeo.attributes.uv; for (let k = 0; k < p.count; k++) uv.setXY(k, (p.getX(k) + 31.6) / 63.2, (p.getZ(k) + 18.1) / 36.2);}
  const waterMat = new THREE.MeshStandardMaterial({color: '#17689e', roughness: .2, metalness: .05, emissive: '#000000'}); waterMat.userData.toy = true;
  waterMat.onBeforeCompile = s => {Object.assign(s.uniforms, {uLT: {value: LT}, uFT: U.uTime, uFN: U.uNight});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLU;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvLU = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLU; uniform sampler2D uLT; uniform float uFT, uFN;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      vec2 q = vLU * vec2(63.0, 36.0); float rip = .5 + .5 * sin(q.x * 1.3 + uFT * 1.7 + sin(q.y * .9 + uFT) * 1.5) * sin(q.y * 1.1 - uFT * 1.3);
      vec3 L = texture2D(uLT, vLU).rgb; diffuseColor.rgb += vec3(.08, .1, .1) * rip;
      totalEmissiveRadiance += L * (.25 + 1.4 * uFN) * (.75 + .5 * rip) + vec3(.02, .05, .08) * uFN;`);};
  waterMat.customProgramCacheKey = () => 'fountain-water';
  const water = new THREE.Mesh(waterGeo, waterMat); water.receiveShadow = true; grp.add(water);
  // ---- 池沿一圈 LED 灯（每 2 米一颗，跟着表演变色）----
  const RIM = []; {const pts = outline(.35, 40); let acc = 0; for (let i = 0; i < pts.length - 1; i++) {const [s0, t0] = pts[i], [s1, t1] = pts[i + 1], L = Math.hypot(s1 - s0, t1 - t0); for (let u = (2 - acc); u < L; u += 2) RIM.push([s0 + (s1 - s0) * u / L, t0 + (t1 - t0) * u / L]); acc = (acc + L) % 2;}}
  const rimMat = new THREE.MeshBasicMaterial({color: '#ffffff'}); rimMat.userData.toy = true;
  const rim = new THREE.InstancedMesh(new THREE.CylinderGeometry(.14, .14, .06, 8), rimMat, RIM.length); rim.frustumCulled = false;
  {const m4 = new THREE.Matrix4(); RIM.forEach(([s, t], i) => {m4.makeTranslation(s, .57, t); rim.setMatrixAt(i, m4); rim.setColorAt(i, new THREE.Color('#ffffff'));});} grp.add(rim);
  const lampGlow = M.glob;

  // =================== 表演 ===================
  // 曲目：两套节目轮流（每套三首、约 9 分钟），曲名用 KTV 那套中文名，署名照原样
  const SG = id => SONGS.find(s => s.id === id);
  const PROGRAMS = [['nanputuo', 'lujiang', 'huandao'], ['gulangyu', 'shacha', 'rider']].map(p => p.map(SG).filter(Boolean));
  const BPM = {nanputuo: 92, lujiang: 76, huandao: 128, gulangyu: 104, shacha: 116, rider: 120};
  // 每首曲子的段落编排：前奏、主歌、副歌、高潮、尾奏各用哪种水型（直线排浪 wave、扇形 fan、旋转 spin、高喷 high、节拍跳 beat、水拱 arch、欢乐花篮 basket、水幕 curtain）
  const PLAN = {nanputuo: ['basket', 'wave', 'fan', 'spin', 'arch', 'high'], lujiang: ['curtain', 'wave', 'arch', 'fan', 'basket', 'high'], huandao: ['beat', 'wave', 'spin', 'beat', 'fan', 'high'],
    gulangyu: ['wave', 'basket', 'beat', 'spin', 'arch', 'high'], shacha: ['beat', 'fan', 'wave', 'spin', 'beat', 'high'], rider: ['wave', 'beat', 'arch', 'spin', 'fan', 'high']};
  const NAMES = {wave: '直线排浪', fan: '扇形', spin: '旋转', high: '高喷', beat: '节拍跳动', arch: '水拱', basket: '欢乐花篮', curtain: '水幕', idle: '小涌泉'};
  const F = {show: null, last: -1, gapT: 0, day: -1, watched: 0, stamped: false, pattern: 'idle', song: null, near: false, dist: 1e9, beatN: 0, bp: 0, L: 0, bass: 0, hi: 0, synthT: 0, t: 0};
  const clockMin = () => {const Gm = ctx.rideG || (window.__v2 && window.__v2.ride && window.__v2.ride.G); return Gm ? Gm.min : -1;};
  const isNightView = () => U.uNight.value > .5;
  function startShow(why) {const k = Math.max(0, Math.floor(clockMin() / 1440)) % PROGRAMS.length; F.show = {prog: PROGRAMS[k], i: 0, t: 0, why}; F.watched = 0; F.beatN = 0; onSong();}
  function stopShow() {F.show = null; F.gapT = 30; silence(); F.song = null;}
  // ---- 声音：<audio> → 分析器（不受距离影响）/ 音量（随距离）→ 扬声器 ----
  const AU = {ac: null, el: null, an: null, gain: null, buf: null, fbuf: null, prevBass: 0, avg: 0, lastBeat: 0};
  // 分析原始音轨，播放支路经曲目补偿、距离、室内低通、音乐母线。
  let audioDistance=Infinity,level=0;
  function silence(){
    if(!AU.el)return;
    AU.el.pause();AU.gain.gain.cancelScheduledValues(AU.ac.currentTime);AU.gain.gain.value=0;level=0;
  }
  function ensureAudio(){
    if(AU.el)return true;
    const ac=ctx.fieldAudio?.context();if(!ac)return false;
    const el=new Audio();el.preload='auto';
    try{
      const src=ac.createMediaElementSource(el),an=ac.createAnalyser(),g=ac.createGain(),lp=ac.createBiquadFilter();
      an.fftSize=1024;an.smoothingTimeConstant=.5;
      g.gain.value=0;lp.type='lowpass';lp.frequency.value=17000;
      src.connect(an);src.connect(g).connect(lp).connect(ctx.fieldAudio.bus('music'));
      Object.assign(AU,{ac,el,an,gain:g,lp,fbuf:new Uint8Array(an.frequencyBinCount),buf:new Uint8Array(an.fftSize)});
      return true;
    }catch{return false}
  }
  const gate=()=>{if(!ctx.fieldAudio?.live())silence()};
  addEventListener('xm-audiochange',gate);document.addEventListener('visibilitychange',gate);
  const MEDIA_DIR = '../assets/media/';
  function onSong(){
    const sh=F.show,so=sh.prog[sh.i];F.song=so;sh.t=0;F.songWatch=0;
    silence();
    if(F.near)ctx.toast?.('白鹭洲音乐喷泉 · 《'+so.title+'》','音乐：Kevin MacLeod「'+so.orig+'」· CC BY 4.0');
  }
  function syncAudio(){
    const so=F.song;
    audioDistance=Math.hypot(F.dist,camera.position.y-G0-1.6);
    if(!so||!F.show||audioDistance>272||!ctx.fieldAudio?.live()){if(AU.el&&!AU.el.paused)silence();return}
    if(!ensureAudio())return;
    const el=AU.el,t=F.show.t,now=AU.ac.currentTime,inside=ctx.indoor?.state()?.on;
    if(!el.src.endsWith(so.file))el.src=MEDIA_DIR+so.file;
    if(Math.abs(el.currentTime-t)>1.4)try{el.currentTime=t}catch{}
    if(el.paused&&!el.ended)el.play().catch(()=>{});
    const smooth=x=>{const a=Math.min(1,Math.max(0,x));return a*a*(3-2*a)};
    const fade=smooth(Math.min(t/1.5,(so.dur-t)/2.4));
    level=trim(so.id)*fade*smooth((255-audioDistance)/223)*(inside?.13:1);
    AU.gain.gain.setTargetAtTime(level,now,.075);
    AU.lp.frequency.setTargetAtTime(inside?780:17600,now,.18);
  }
  // ---- 分析：音量（RMS）、低音能量、高音；低音突增 = 一拍（最短 0.28 秒一拍）；没声音时按曲子 BPM 打拍子 ----
  function analyse(dt) {let live = false;
    if (AU.an && AU.el && !AU.el.paused) {AU.an.getByteTimeDomainData(AU.buf); let sum = 0; for (let k = 0; k < AU.buf.length; k++) {const v = (AU.buf[k] - 128) / 128; sum += v * v;} const rms = Math.sqrt(sum / AU.buf.length);
      AU.an.getByteFrequencyData(AU.fbuf); let b = 0, h = 0; for (let k = 1; k < 7; k++) b += AU.fbuf[k]; for (let k = 60; k < 200; k++) h += AU.fbuf[k]; b /= 6 * 255; h /= 140 * 255;
      if (rms > .002) {live = true; F.L += (Math.min(1, rms * 3.2) - F.L) * Math.min(1, dt * 8); F.bass += (b - F.bass) * Math.min(1, dt * 12); F.hi += (h - F.hi) * Math.min(1, dt * 10);
        const flux = b - AU.prevBass; AU.prevBass = b; AU.avg += (b - AU.avg) * Math.min(1, dt * 1.5);
        if (flux > .045 && b > AU.avg * 1.08 && F.t - AU.lastBeat > .28) {AU.lastBeat = F.t; beat();}}}
    if (!live && F.song) {const bpm = BPM[F.song.id] || 110, per = 60 / bpm; F.synthT += dt; if (F.synthT > per) {F.synthT -= per; beat();}
      const ph = F.show ? F.show.t : 0; F.L += ((.55 + .3 * Math.sin(ph * .21) * Math.sin(ph * .05)) - F.L) * Math.min(1, dt * 2); F.bass = F.bp * .6; F.hi = .3;}
    F.live = live;}
  function beat() {F.beatN++; F.bp = 1;}
  // ---- 调色板：每首曲子一组主色，节拍换色 ----
  const PAL = {nanputuo: ['#ff4d4d', '#ffcf3f', '#ff8a2b', '#ffffff'], lujiang: ['#5a7bff', '#c86bff', '#4fe0ff', '#ffffff'], huandao: ['#2fffc0', '#ff5fb0', '#ffd23f', '#4fa8ff'],
    gulangyu: ['#3fe3ff', '#7cff6b', '#ffef5a', '#ffffff'], shacha: ['#ff9b3f', '#ff4f7a', '#ffe14d', '#59d0ff'], rider: ['#4fffa0', '#3f9bff', '#ff5ad8', '#ffe95a']};
  const hex = h => {const c = new THREE.Color(h); return [c.r, c.g, c.b];};
  const PALC = {}; for (const k in PAL) PALC[k] = PAL[k].map(hex); PALC.idle = ['#bfe8ff', '#ffffff', '#9fd8ff', '#e8f6ff'].map(hex);
  const hsv = (hh, s = .85, v = 1) => {const c = new THREE.Color().setHSL(((hh % 1) + 1) % 1, s, .55 * v); return [c.r, c.g, c.b];};
  // ---- 水型：给每个喷头定目标 高度 tH、射程 tD、朝向 tDir、粗细 tW、亮度 tI、颜色 tc ----
  const set = (j, H, D = 0, dir = j.psi, I = 1, c = null, w = null) => {j.tH = H; j.tD = D; j.tDir = dir; j.tI = H > .05 ? I : 0; if (c) j.tc = c; j.tW = w ?? (j.g === 'C' ? .8 : j.g === 'E' ? .22 : .3);};
  function pattern(name, T, f, P) {   // T：段内时间；f：曲子进度 0~1；P：调色板
    const L = F.L, bp = F.bp, E = .55 + .65 * L;
    for (const j of J) set(j, 0);
    const pc = i => P[((i % P.length) + P.length) % P.length];
    if (name === 'wave') {for (const j of [...GR.A, ...GR.SN, ...GR.SS]) {const ph = j.s * .42 - T * 3.6 + (j.g === 'SN' ? 1.6 : j.g === 'SS' ? -1.6 : 0); set(j, (2.5 + 7.5 * (.5 + .5 * Math.sin(ph))) * E, j.g === 'A' ? 0 : 1.2, j.psi, 1, pc(Math.floor((j.s + T * 9) / 9)));}
      for (const j of GR.B) set(j, 1.2 + bp * 2, 0, j.psi, .8, pc(2));}
    else if (name === 'fan') {const open = .5 + .5 * Math.sin(T * .9);
      GR.E.forEach(j => {const a = Math.PI + (j.ei - 4) / 4 * (.35 + .7 * open); set(j, (5 + 6 * L) * (.8 + .4 * bp), 7 + 7 * open, a, 1, pc(j.ei), .14);});
      GR.R.forEach((j, i) => set(j, (6 + 6 * L) * (.85 + .3 * bp), 3 + 5 * open, j.psi, 1, pc(i + 1)));
      for (const j of [...GR.SN, ...GR.SS]) set(j, 3 + 4 * L, 1.5 + 2.5 * open, j.psi, .9, pc(3));
      set(GR.C[0], 8 + 10 * L, 0, 0, 1, pc(0));}
    else if (name === 'spin') {const ph = T * 1.8;
      for (const g of ['R', 'B']) GR[g].forEach(j => {const d = Math.cos(j.ra - ph * (g === 'B' ? -1.4 : 1)); const on = Math.max(0, d); set(j, (1.5 + (g === 'B' ? 8 : 10) * on * on) * E, 2.5 + 1.5 * on, j.ra + (g === 'B' ? -1 : 1) * Math.PI / 2 * .6, .4 + .6 * on, hsv(j.ra / 6.283 + T * .15));});
      for (const j of GR.A) set(j, 2 + 3 * bp + 2 * L, 0, 0, .8, hsv(j.s / 40 - T * .1));
      set(GR.C[0], 6 + 8 * bp, 0, 0, 1, pc(F.beatN));}
    else if (name === 'high') {const climb = Math.min(1, T / 6);
      set(GR.C[0], (14 + 26 * climb) * (.75 + .35 * L) * (.85 + .25 * bp), 0, 0, 1, [1, 1, 1], .65);
      for (const j of GR.A) set(j, (8 + 10 * L) * (.7 + .3 * climb) * (.8 + .3 * Math.sin(j.s * .3 + T * 2)), 0, 0, 1, pc(1));
      for (const j of [...GR.PN, ...GR.PS]) set(j, 4 + 2 * L, 7.5, j.psi, .9, pc(2));
      GR.R.forEach((j, i) => set(j, 9 + 6 * L, 1.5, j.psi, 1, pc(i)));
      for (const j of GR.B) set(j, 6 + 5 * bp, 1, j.psi, 1, pc(3));}
    else if (name === 'beat') {const grp4 = [GR.A, [...GR.SN, ...GR.SS], [...GR.R, ...GR.B], [...GR.PN, ...GR.PS, ...GR.E]], cur = F.beatN % 4, col = pc(F.beatN);
      grp4.forEach((g, gi) => {const on = gi === cur ? bp : gi === (cur + 3) % 4 ? bp * .35 : 0; for (const j of g) set(j, (1 + 11 * on) * (.8 + .4 * L), j.g[0] === 'P' ? 6 * on + .5 : j.g === 'E' ? 4 : j.g === 'R' ? 2 : 0, j.psi, .3 + .7 * on, col);});
      set(GR.C[0], 3 + 14 * bp * L, 0, 0, 1, col);}
    else if (name === 'arch') {for (const j of [...GR.PN, ...GR.PS]) {const ph = .5 + .5 * Math.sin(j.s * .25 - T * 2.2); set(j, (3.5 + 2.5 * ph) * (.85 + .3 * L), 7.5, j.psi, 1, pc(Math.floor(j.s / 10) + (j.g === 'PN' ? 0 : 1)));}
      for (const j of GR.A) set(j, 1 + 5 * bp, 0, 0, .9, pc(2));
      GR.R.forEach((j, i) => set(j, 4 + 3 * L, 4, j.psi + Math.PI, .9, pc(i)));}
    else if (name === 'basket') {const br = .5 + .5 * Math.sin(T * 1.3);
      GR.B.forEach((j, i) => set(j, (5 + 4 * br) * E, 2.5 + 2 * br, j.psi, 1, pc(i)));
      GR.R.forEach((j, i) => set(j, (6 + 4 * (1 - br)) * E, 5, j.psi + Math.PI, 1, pc(i + 2)));
      set(GR.C[0], 10 + 12 * L + 6 * bp, 0, 0, 1, [1, 1, 1]);
      for (const j of GR.A) set(j, 1.5 + 2 * L, 0, 0, .8, pc(3));}
    else if (name === 'curtain') {GR.E.forEach(j => set(j, 6 + 5 * L, 2, Math.PI, 1, pc(1), .3));
      for (const j of [...GR.SN, ...GR.SS]) set(j, 4 + 3 * Math.sin(j.s * .2 + T), 0, 0, .9, pc(0));
      for (const j of GR.A) set(j, 2 + 2 * L, 0, 0, .7, pc(2)); set(GR.C[0], 5 + 6 * L, 0, 0, 1, pc(3));}
    else {   // 平时：花篮内环小涌泉 + 中轴矮水柱慢慢起伏
      for (const j of GR.B) set(j, .9 + .3 * Math.sin(T * 1.7 + j.ra * 2), 0, 0, .8, PALC.idle[0], .3);
      for (const j of GR.A) set(j, 1.2 + 1 * (.5 + .5 * Math.sin(j.s * .3 - T * .8)), 0, 0, .8, PALC.idle[1], .16);
      set(GR.C[0], 2.2 + .4 * Math.sin(T * .9), 0, 0, .9, PALC.idle[3], .4);}
  }
  // ---- 每帧 ----
  const m4 = new THREE.Matrix4(), tmpC = new THREE.Color();
  for (let i = 0; i < N; i++) cols.setMatrixAt(i, m4);
  const lerp = (a, b, k) => a + (b - a) * k;
  function update(dt) {
    F.t += dt; U.uTime.value = F.t; F.bp *= Math.exp(-dt * 5);
    const sh = F.show; let name = 'idle', T = F.t, f = 0, P = PALC.idle;
    if (sh && F.song) {const so = F.song, d = so.dur, plan = PLAN[so.id] || PLAN.huandao, body = Math.max(1, d - so.intro - so.outro);
      f = sh.t / d; P = PALC[so.id] || PALC.huandao;
      if (sh.t < so.intro) name = plan[0]; else if (sh.t > d - so.outro) name = 'basket'; else {const k = 1 + Math.min(plan.length - 2, Math.floor((sh.t - so.intro) / body * (plan.length - 1))); name = plan[k];}
      T = sh.t; F.pattern = name;
      const fade = Math.min(1, sh.t / 3, (d - sh.t) / 2.5); F.L *= Math.max(.15, fade);}
    else F.pattern = 'idle';
    pattern(name, T, f, P);
    // 平滑：节拍跳得快、其它慢一点
    const kU = 1 - Math.exp(-dt * (name === 'beat' ? 14 : 6)), kD = 1 - Math.exp(-dt * 3.5), kC = 1 - Math.exp(-dt * 6);
    for (const j of J) {j.H = lerp(j.H, j.tH, j.tH > j.H ? kU : kD); j.D = lerp(j.D, j.tD, kD); let dd = j.tDir - j.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); j.dir += dd * kD;
      j.w = lerp(j.w, j.tW, kD); j.I = lerp(j.I, j.tI, kU); for (let c = 0; c < 3; c++) j.c[c] = lerp(j.c[c], j.tc[c], kC);
      const o = j.k * 4; JD[o] = j.s; JD[o + 1] = j.t; JD[o + 2] = j.H; JD[o + 3] = j.D;
      const o1 = (NT + j.k) * 4; JD[o1] = Math.cos(j.dir); JD[o1 + 1] = Math.sin(j.dir); JD[o1 + 2] = j.w; JD[o1 + 3] = j.I;
      const o2 = (NT * 2 + j.k) * 4; JD[o2] = j.c[0]; JD[o2 + 1] = j.c[1]; JD[o2 + 2] = j.c[2]; JD[o2 + 3] = (j.k * .618) % 1;}
    JT.needsUpdate = true;
    // 池水灯光图
    for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) {const s = -31.6 + 63.2 * (x + .5) / LW, t = -18.1 + 36.2 * (y + .5) / LH; let r = 0, g = 0, b = 0;
      if (inPool(s, t)) for (const j of J) {if (j.I < .05) continue; const dx = s - j.s, dz = t - j.t, d2 = dx * dx + dz * dz; if (d2 > 60) continue; const k = j.I * Math.min(1, .25 + j.H / 10) * Math.exp(-d2 / 9); r += j.c[0] * k; g += j.c[1] * k; b += j.c[2] * k;}
      const o = (y * LW + x) * 4; LD[o] = Math.min(255, r * 140); LD[o + 1] = Math.min(255, g * 140); LD[o + 2] = Math.min(255, b * 140); LD[o + 3] = 255;}
    LT.needsUpdate = true;
    // 池沿 LED：跟着最近的喷头颜色走，表演时绕圈闪
    for (let i = 0; i < RIM.length; i++) {const [s, t] = RIM[i]; let best = null, bd = 1e9; for (const j of J) {const d = (s - j.s) ** 2 + (t - j.t) ** 2; if (d < bd) {bd = d; best = j;}}
      const chase = sh ? .55 + .45 * Math.sin(i * .5 - F.t * 4) : .8, nt = U.uNight.value, k = chase * (.35 + .9 * nt), base = .62 * (1 - nt);   // 白天像不锈钢灯罩，夜里亮灯色
      tmpC.setRGB(base + best.c[0] * k, base + best.c[1] * k, base + best.c[2] * k); rim.setColorAt(i, tmpC);}
    rim.instanceColor.needsUpdate = true;
  }
  // 喷头矩阵不用（全在着色器里）；落点水花两层：0~N-1 落点、N~2N-1 喷口灯晕
  for (let i = 0; i < N * 2; i++) foam.setMatrixAt(i, m4);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .1);
    const cm = clockMin(), day = Math.floor(cm / 1440), mm = ((cm % 1440) + 1440) % 1440;
    // 开演：每天 20:00（游戏时间）；或者画面是夜晚、人在 400 米内、歇够半分钟
    if (cm >= 0) {if (F.last >= 0 && F.last < 1200 && mm >= 1200 && mm < 1260 && !F.show) startShow('20:00'); F.last = mm;}
    const cp = camera.position; F.dist = Math.hypot(cp.x - CX, cp.z - CZ); F.near = F.dist < 400;
    U.uNight.value = (ctx.U && ctx.U.uNight) ? ctx.U.uNight.value : 0;
    if (!F.show) {F.gapT -= dt; if (F.gapT <= 0 && isNightView() && F.near && !(ctx.metro && ctx.metro.inside && ctx.metro.inside(cp))) startShow('night');}
    // 表演时间往前走（不管人在不在附近）
    if (F.show) {const sh = F.show; sh.t += dt;
      if (F.dist < 160) {F.watched += dt; F.songWatch = (F.songWatch || 0) + dt;}
      if (sh.t >= F.song.dur) {if (!F.stamped && F.songWatch >= F.song.dur * .8 && ctx.game && ctx.game.stampAt) {F.stamped = ctx.game.stampAt('白鹭洲音乐喷泉') || F.stamped;}
        sh.i++; if (sh.i >= sh.prog.length) stopShow(); else onSong();}}
    syncAudio();
    // 远了整组不画、不更新
    const vis = F.dist < 900; grp.visible = vis; if (!vis) return;
    analyse(dt);
    lampGlow.emissiveIntensity = .3 + 2.2 * U.uNight.value;
    U.uPx.value = (ctx.renderer ? ctx.renderer.domElement.height : 800) / (2 * Math.tan(camera.fov * Math.PI / 360));
    update(dt);
  });
  // 导览、相机落点：东头入口广场往西看
  {const [x, z] = L2W(47, 0), [tx, tz] = L2W(0, 0); ctx.spots.push({name: '白鹭洲音乐喷泉', sub: '白鹭洲西园 · 每晚 20:00 开演', x, z, yaw: Math.atan2(tx - x, tz - z)});}
  return ctx.fountain = {x: CX, z: CZ, L2W, J, F, PROGRAMS, NAMES, start: () => startShow('manual'), stop: stopShow, view: L2W(47, 0),
    info: () => ({audioDistance,level,paused:AU.el?.paused,show: !!F.show, song: F.song && F.song.title, t: F.show && +F.show.t.toFixed(1), pattern: F.pattern, name: NAMES[F.pattern], beats: F.beatN, live: F.live, L: +F.L.toFixed(2), dist: Math.round(F.dist)})};
}
