// 磐基中心外面的摆件和门（地编 12-24 风格统一）：三级弧形台阶花园、金色叶子雕塑加贴地水面、弧线铺地、导览牌、金灯、球树。酒红加金，左右对称、摆得少
// 坐标都从室内本地坐标 (x, z) 来（v2/mall_paji.js）：弧墙圆心本地 (0, −95.3)、外皮半径 129.4；角度从正面中线往 +x 量。外壳在 tools/v2/mall_paji_shell.py
import {makeFront} from './mall_front.js?v=1012';
import {makeShell} from './mall_shell.js?v=1012';
import {DEF} from './mall_paji.js?v=1012';
const {sin, cos, PI, hypot, atan2, max, min, round, sqrt} = Math, WINE = '#5d1a2e', WINE2 = '#9a2f48', GOLD = '#e2a84c', CREAM = '#ffeac6', CREAM2 = '#f6dcae', LEAF = ['#4e8847', '#6fae4f', '#38624e', '#8cc35a'];
const CZ = -95.3, R = 129.4, V0 = 34.1, rad = a => a * PI / 180, pol = (r, a) => [r * sin(rad(a)), CZ + r * cos(rad(a))], uv = (r, a) => {const [x, z] = pol(r, a); return [-x, z - V0];};   // 门口坐标系：u = −x（面朝楼时往左）、v 从弧墙往外
const FLOORS = [['B1', '精品超市 · 下沉花园'], ['L1', '腕表珠宝 · 名品'], ['L2', '服装 · 好物'], ['L3', '书店 · 餐饮'], ['L4', '影城 · 餐饮']];
const TIER = [[134.3, 136.0, 1.05], [136.0, 137.6, .72], [137.6, 139.1, .4]], A0 = 5.6, A1 = 17.2, SC = 18, POOL = 3.7;   // 花坛三级 [内半径, 外半径, 高]；雕塑离门多远、水面半径

// ---- 金叶子雕塑 ----：三片往上卷的叶子，互相抱着转；边上一圈亮边
function leaves(T) {
  const P = [], C = [], I = [], c = new T.Color(), lo = new T.Color('#b9742a'), hi = new T.Color('#ffd98a'); let b = 0;
  for (let q = 0; q < 3; q++) for (const s of [0, 1]) {const N = 26, W = 8, k = [1, .84, .7][q];
    for (let i = 0; i <= N; i++) {const t = i / N, a = q * 2.094 + t * 1.5 + .3, r = .22 + 1.35 * sin(t * PI * .92) ** 1.2 * k - .3 * t * t, y = .5 + 5.6 * k * (t * .82 + .18 * sin(t * PI / 2)), w = 1.05 * k * sin(PI * min(1, .1 + t * .9)) ** .8 + .02;
      for (let j = 0; j <= W; j++) {const v = j / W * 2 - 1, cup = .42 * v * v * w, rr = r + cup * .7 - s * .07 * (1 - Math.abs(v)), aa = a + v * w / max(.55, rr) * .8; P.push(sin(aa) * rr, y - .25 * v * v * w, cos(aa) * rr); c.copy(lo).lerp(hi, min(1, .25 + .55 * t + .35 * Math.abs(v))); C.push(c.r, c.g, c.b);}}
    for (let i = 0; i < N; i++) for (let j = 0; j < W; j++) {const o = b + i * (W + 1) + j; if (s) I.push(o, o + 1, o + W + 1, o + 1, o + W + 2, o + W + 1); else I.push(o, o + W + 1, o + 1, o + 1, o + W + 1, o + W + 2);} b = P.length / 3;}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 弧形的一条：把 (半径, 高, 颜色) 剖面沿弧扫过去，两头封口
function sweep(T, list, FR) {
  const P = [], C = [], c = new T.Color(), tri = (...q) => {for (const [p, col] of q) {P.push(...p); c.set(col); C.push(c.r, c.g, c.b);}};
  for (const {prof, a0, a1} of list) {const n = max(2, Math.ceil((a1 - a0) / .9)), at = (i, a) => {const [r, y] = prof[i], [u, v] = uv(r, a), h = FR.H(...uv((TIER[0][0] + TIER[2][1]) / 2, a)); return [FR.X(u), y < 0 ? y : h + y, FR.Z(v)];};
    for (let k = 0; k < n; k++) {const s = a0 + (a1 - a0) * k / n, t = a0 + (a1 - a0) * (k + 1) / n; for (let i = 0; i < prof.length - 1; i++) {const col = prof[i + 1][2], A = at(i, s), B = at(i, t), D = at(i + 1, t), E = at(i + 1, s); tri([A, col], [D, col], [B, col], [A, col], [E, col], [D, col]);}}
    for (const [a, f] of [[a0, 0], [a1, 1]]) for (let i = 1; i < prof.length - 1; i++) {const q = [[at(0, a), prof[1][2]], [at(i, a), prof[1][2]], [at(i + 1, a), prof[1][2]]]; tri(...(f ? q.reverse() : q));}}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const ballTree = (k, s = 1) => k.at(0, 0, 0, 0, s, () => {   // 金框高花盆 + 修剪球树
  k.shade(0, .01, 0, .62, .62, .32); k.box(WINE, 0, .06, 0, .86, .12, .86, .04); k.box(WINE2, 0, .5, 0, .74, .8, .74, .05); for (const y of [.14, .9]) k.box(GOLD, 0, y, 0, .8, .05, .8, .04); for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(GOLD, a * .37, .52, b * .37, .06, .78, .06, .02);
  for (let i = 0; i < 4; i++) k.at(0, .52, 0, i * PI / 2, 1, () => k.line(GOLD, [[0, .26, .375], [.24, 0, .375], [0, -.26, .375], [-.24, 0, .375]], .014, 4, 0, true));
  k.box('#6b3a26', 0, .93, 0, .66, .04, .66, .03); k.pot('#8c5230', 0, .92, 0, [[0, .06], [.75, .045]], 7);
  for (const [y, r] of [[1.75, .5], [2.42, .34]]) {k.ball(LEAF[0], 0, y, 0, r, r * .94, r, 14); for (let i = 0; i < 12; i++) k.ball(LEAF[1 + i % 3], cos(i * 2.4) * r * .74, y + r * .55 * sin(i * 1.7), sin(i * 2.4) * r * .74, r * .34, r * .3, r * .34, 6);}});
const goldLamp = (FR, u, v) => {FR.at(u, v, k => {k.shade(0, .01, 0, .5, .5, .3); k.pot(WINE, 0, 0, 0, [[0, .34, .8], [.1, .34], [.1, .28, 1, GOLD], [.18, .28, 1, GOLD], [.24, .1, 1, GOLD], [2.2, .06, 1, GOLD], [2.24, .3, 1, GOLD], [2.3, .3, 1, GOLD]], 14);
    k.pot('#fff1c8', 0, 2.3, 0, [[0, .26], [.8, .26]], 14, 1, .8); for (let i = 0; i < 6; i++) {const a = i * PI / 3; k.line(GOLD, [[cos(a) * .28, 2.28, sin(a) * .28], [cos(a) * .28, 3.12, sin(a) * .28]], .02, 4);} k.pot(WINE, 0, 3.1, 0, [[0, .32], [.06, .32, 1, GOLD], [.2, .1], [.28, .03]], 14); k.ball(GOLD, 0, 3.42, 0, .06, .07, .06, 8);});
  FR.block(u, v, .6, .6, 3); FR.glow(u, v, 6, .95);};

// 铺地：弧线，和室内弧形长廊的拼花带同一个圆心。一格横着 4 度，竖着从墙脚到最外圈
function fan(ctx, FR, r0, r1, a0, a1) {
  const T = ctx.THREE, na = Math.ceil((a1 - a0) / 1.2), nr = Math.ceil((r1 - r0) / 1.4), P = [], U = [], I = [];
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) {const r = r0 + (r1 - r0) * j / nr, a = a0 + (a1 - a0) * i / na, [u, v] = uv(r, a); P.push(FR.X(u), FR.HS(u, v) + .03, FR.Z(v)); U.push(a / 4, 1 - j / nr);}
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) {const o = j * (na + 1) + i; I.push(o, o + na + 1, o + 1, o + 1, o + na + 1, o + na + 2);}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) {for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; g.setIndex(I); g.computeVertexNormals();}
  const L = r1 - r0, t = FR.canvas(512, 1024, (c, w, h) => {const y = r => (r - r0) / L * h; c.fillStyle = '#e6c48c'; c.fillRect(0, 0, w, h); const rows = round(L / 1.5);
    for (let j = 0; j < rows; j++) for (let i = 0; i < 6; i++) {c.fillStyle = ['#ffeecb', '#fbe4b8', '#fff3d8'][(i * 2 + j * 5) % 3]; c.fillRect(i * w / 6 + 1.5 + (j % 2 ? w / 12 : 0), j * h / rows + 1.5, w / 6 - 3, h / rows - 3); if (j % 2 && i === 5) c.fillRect(-w / 12 + 1.5, j * h / rows + 1.5, w / 6 - 3, h / rows - 3);}
    for (const [r, s] of [[R + 1.0, .7], [r1 - 1.4, 1.1]]) {c.fillStyle = GOLD; c.fillRect(0, y(r) - 5, w, s / L * h + 10); c.fillStyle = WINE2; c.fillRect(0, y(r), w, s / L * h); const m = y(r + s / 2), q = s / L * h * .32; for (let i = 0; i < 8; i++) {const x = (i + .5) * w / 8; c.fillStyle = GOLD; c.beginPath(); c.moveTo(x, m - q); c.lineTo(x + q * 1.5, m); c.lineTo(x, m + q); c.lineTo(x - q * 1.5, m); c.fill();}}
    c.fillStyle = GOLD; c.fillRect(0, y(140.4), w, 6);});
  t.anisotropy = 8; const m = new T.Mesh(g, FR.mat({map: t, roughness: .85, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3})); m.receiveShadow = true; m.name = 'mall_front_fan'; FR.G.add(m);
}
// 雕塑四周：一圈一圈的酒红、金、奶油，八瓣花
const medal = (c, W) => {const m = W / 2, k = m / 7.2; for (const [r, col] of [[7.15, GOLD], [7.0, WINE2], [6.3, GOLD], [6.2, '#fff3d8'], [4.6, GOLD], [4.5, CREAM2]]) {c.fillStyle = col; c.beginPath(); c.arc(m, m, r * k, 0, 7); c.fill();}
  for (let i = 0; i < 16; i++) {const a = i * PI / 8; c.save(); c.translate(m, m); c.rotate(a); c.fillStyle = i % 2 ? GOLD : WINE2; c.beginPath(); c.moveTo(4.65 * k, 0); c.lineTo(5.4 * k, -.42 * k); c.lineTo(6.12 * k, 0); c.lineTo(5.4 * k, .42 * k); c.fill(); c.restore();}};

function garden(ctx, C0, face, y) {
  const T = ctx.THREE, cf = cos(face), sf = sin(face), toW = (x, z) => [C0[0] + x * cf + z * sf, C0[1] - x * sf + z * cf], MAP = (u, v) => toW(-u, V0 + v), a = MAP(0, 0), b = MAP(1, 0);
  // 外壳包围盒里（z < 41、|x| < 60.5）室内搭好以后地面是平的：按外壳底面算；往外照城市地形
  const C = Object.create(ctx), flat = f => (X, Z) => {const dx = X - C0[0], dz = Z - C0[1], x = dx * cf - dz * sf, z = dx * sf + dz * cf; return Math.abs(x) < 60.4 && z < 41 && z > -41 ? y + .02 : f(X, Z);}; C.ground = flat(ctx.ground); C.mallSurf = flat((X, Z) => (ctx.mallSurf || ctx.ground)(X, Z));
  const FR = makeFront(C, {id: 'paji', MAP, ANG: atan2(a[1] - b[1], b[0] - a[0]), lift: .02, center: [0, 12], see: 420}), FURN = [], solid = (u, v, r) => {if (v < 6.9) FURN.push(['round', -u, V0 + v, r]);};
  FR.HS = FR.H; fan(ctx, FR, R + .05, 152, -18.6, 18.6);
  FR.decal(0, SC, 7.2, .045, medal, 56);
  // 三级弧形花坛
  const list = []; for (const s of [-1, 1]) {const lo = s > 0 ? A0 : -A1, hi = s > 0 ? A1 : -A0; TIER.forEach(([r0, r1, h], i) => {const back = i === 0; list.push({a0: lo, a1: hi, prof: [[r1, -.3, WINE], [r1, .12, WINE], [r1 - .06, .12, GOLD], [r1 - .06, .17, GOLD], [r1 - .06, h - .1, CREAM], [r1, h - .1, GOLD], [r1, h, GOLD], [r1 - .16, h, CREAM], [r1 - .16, h - .04, '#6b3a26'], [r0 + (back ? .16 : 0), h - .04, '#6b3a26'], ...(back ? [[r0 + .16, h, CREAM], [r0, h, CREAM], [r0, h - .1, GOLD], [r0 + .06, h - .1, CREAM], [r0 + .06, .12, CREAM], [r0, .12, WINE], [r0, -.3, WINE]] : [])]});});
    list.push({a0: lo + .25, a1: hi - .25, prof: [[TIER[0][1] - .4, 1.0, LEAF[0]], [TIER[0][1] - .36, 1.42, '#5c9a4a'], [TIER[0][1] - .5, 1.52, LEAF[1]], [TIER[0][0] + .5, 1.52, LEAF[1]], [TIER[0][0] + .36, 1.42, '#5c9a4a'], [TIER[0][0] + .4, 1.0, LEAF[0]]]});
    for (let q = 0; q < 6; q++) {const p = Array.from({length: 5}, (_, i) => lo + (hi - lo) * (q + i / 4) / 6), P = [...p.map(t => pol(TIER[0][0], t)), ...p.reverse().map(t => pol(TIER[2][1], t))]; FURN.push(['poly', ...P.map(([x, z]) => [x, min(z, 41)])]);
      const m = lo + (hi - lo) * (q + .5) / 6, [u, v] = uv(136.7, m), len = rad((hi - lo) / 6) * 136.7; FR.blockR(u, v, 2.4, 1.6); if (len > 4) for (const e of [-1, 1]) {const [u2, v2] = uv(136.7, m + e * (hi - lo) / 6 * .3); FR.blockR(u2, v2, 2.4, 1.6);}}
    // 花：中间一级粉和奶油、最外一级酒红；后面一级绿篱上每隔一段一只球
    TIER.slice(1).forEach(([r0, r1, h], i) => {const r = (r0 + r1) / 2 - .06, n = round(rad(A1 - A0) * r / .62); for (let q = 0; q < n; q++) {const a = lo + (hi - lo) * (q + .5) / n, [u, v] = uv(r, a); FR.at(u, v, k => {const y = h; for (let e = 0; e < 6; e++) {const x = ((e % 3) - 1) * .24 + .05 * sin(q * 3 + e), z = (e < 3 ? -.32 : .32) + .06 * cos(q * 2 + e); k.ball(LEAF[(q + e) % 4], x, y + .1, z, .2, .16, .2, 5); if ((q + e) % 2 || i) k.ball((i ? ['#9a2f48', '#c33a56', '#7d2440'] : ['#e8788e', '#fff0d2', '#f5a7b4'])[(q + e) % 3], x, y + .25 + .05 * ((q + e) % 3), z, .125, .1, .125, 6);}}, 0);}});
    for (let q = 0; q < 5; q++) {const [u, v] = uv(TIER[0][0] + .85, lo + (hi - lo) * (q + .5) / 5); FR.at(u, v, k => {k.ball(LEAF[0], 0, 1.86, 0, .46, .44, .46, 12); for (let i = 0; i < 9; i++) k.ball(LEAF[1 + i % 3], cos(i * 2.4) * .33, 1.86 + .26 * sin(i * 1.7), sin(i * 2.4) * .33, .17, .15, .17, 6);});}
    // 橱窗前的长椅、墙脚暖光
    for (const [t, i] of [[8.2, 0], [15.6, 1]]) {const [u, v] = uv(132.9, s * t); FR.rest(u, v, i, rad(-s * t)); FURN.push(['poly', ...[[-2.1, -.55], [2.1, -.55], [2.1, .55], [-2.1, .55]].map(([p, q]) => {const e = rad(s * t); return [-u + p * cos(e) + q * sin(e), V0 + v - p * sin(e) + q * cos(e)];})]);}
    for (const t of [6.5, 9.8, 14, 17.4]) {const [u, v] = uv(132.2, s * t); FR.glow(u, v, 5.4, .8);}
    // 门口：导览牌、金灯、球树
    FR.kiosk(s * 9.2, 9.6, [0, 1, 2, 3, 4], FLOORS); goldLamp(FR, s * 6.6, 12.4); FR.at(s * 11.4, 7.6, k => ballTree(k, 1.05)); FR.blockR(s * 11.4, 7.6, .55, 2); FR.glow(s * 4, 6.4, 6, .8);
    for (const q of [-1.95, 1.95]) {const [u, v] = uv(131.4, s * 21.25 + q); FR.at(u, v, k => ballTree(k, .85), rad(s * 21.25)); solid(u, v, .5);} {const [u, v] = uv(132.6, s * 21.25); FR.glow(u, v, 4.6, .8);}}
  // 雕塑：贴地一圈薄水面、酒红底座、三片金叶子
  FR.at(0, SC, k => {k.shade(0, .05, 0, POOL + .7, POOL + .7, .28, 36); k.pot(WINE, 0, 0, 0, [[0, POOL + .3, .85], [.12, POOL + .3], [.12, POOL + .26, 1, GOLD], [.17, POOL + .26, 1, GOLD], [.17, POOL + .06, 1, CREAM], [.1, POOL, 1, '#6cb9c9'], [.1, .1, 1, '#6cb9c9']], 48);
    k.pot(WINE, 0, .1, 0, [[0, 1.15], [.3, 1.05], [.3, 1.0, 1, GOLD], [.38, 1.0, 1, GOLD], [.38, .8], [.62, .5, 1, GOLD], [.66, .1, 1, GOLD]], 28); for (let i = 0; i < 12; i++) {const a = i * PI / 6; k.ball('#fff1c8', cos(a) * (POOL - .25), .16, sin(a) * (POOL - .25), .07, .05, .07, 6, 0, .9);}});
  {const g = new T.CircleGeometry(POOL + .02, 40); g.rotateX(-PI / 2); const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, p.getX(i) / 3, p.getZ(i) / 3); FR.water(g, FR.poolM, 0, SC, .13); FR.blockR(0, SC, POOL + .35, 3); FR.glow(0, SC, 9, .9);
    const M = FR.mat({vertexColors: true, roughness: .38, metalness: .25, emissive: '#c98a3a', emissiveIntensity: .1}), m = new T.Mesh(leaves(T), M); m.position.set(FR.X(0), FR.H(0, SC) + .2, FR.Z(SC)); m.castShadow = m.receiveShadow = true; m.name = 'paji_leaves'; FR.G.add(m); FR.night.push([M, .1, .55]);}
  {const M = FR.mat({vertexColors: true, roughness: .85, emissive: '#ffb066', emissiveIntensity: 0}); M.onBeforeCompile = s => {s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;');}; M.customProgramCacheKey = () => 'pajitier'; FR.night.push([M, 0, .3]);
    const m = new T.Mesh(sweep(T, list, FR), M); m.castShadow = m.receiveShadow = true; m.name = 'paji_tiers'; FR.G.add(m);}
  FR.finish(); return {FR, FURN};
}
export function pajiFront(ctx) {
  let n = 0; const id = setInterval(() => {const lod = ctx.scene.getObjectByName('tripo:paji'), M = ctx.malls4?.paji; if (++n > 300) return clearInterval(id); if (!lod || !M) return; clearInterval(id);
    let fresh = false; lod.traverse(o => {if (o.isMesh && /^pf_door/.test([].concat(o.material)[0].name || '')) fresh = true;});
    if (!fresh) return;                                                                         // ?oldmalls4 的旧外壳：没有这套门和花园
    const C0 = [M.P.x, M.P.z], face = M.P.face || 0, y = M.P.y; let G = null; try {G = garden(ctx, C0, face, y);} catch (e) {console.error('磐基花园', e);}
    const D3 = DEF.doors.filter(d => d.k === 1 && d.to !== 'shop').map(({sec: [, , a0, a1]}) => {const k = a1 - a0 > 4 ? 8 : 4, m = (a0 + a1) / 2; return {wide: k === 8, nx: sin(rad(m)), nz: cos(rad(m)), P: Array.from({length: k + 1}, (_, i) => pol(R - .1, a0 + (a1 - a0) * i / k))};});
    // 沿街敞开的店：室内数据里 doors 标了 to: 'shop' 的那几段（mall_paji.js 由生图建模加；没加之前 wins 是空的，店面洞口上一直盖着贴图）
    const wins = DEF.doors.filter(d => d.to === 'shop').map(({sec: [, , a0, a1], lk}) => {const m = (a0 + a1) / 2; return {lk, x: pol(R, m)[0], z: pol(R, m)[1], nx: sin(rad(m)), nz: cos(rad(m)), w: rad(a1 - a0) * R};});
    const g = DEF.garden.rect, S = makeShell(ctx, {id: 'paji', M, C0, face, Y0: y, doors: D3, wins, keep: wins.length ? null : /^pf_w_/, lod, frame: '#7a1f38', bbox: DEF.bbox, top: DEF.top, inside: (x, z) => Math.abs(x) < 59.4 && z > -39.7 && hypot(x, z - CZ) < 129,
      open: ([x, z]) => {const dx = max(g[0] - x, 0, x - g[1]), dz = max(g[2] - z, 0, z - g[3]); return hypot(dx, dz) < 34;},                                     // 东边下沉花园：从街上能看下去，那一侧照原样画
      first: (r, furn) => furn(r, G ? G.FURN : [])});
    ctx.paji = Object.assign(S, {front: G?.FR});}, 1000);
}
