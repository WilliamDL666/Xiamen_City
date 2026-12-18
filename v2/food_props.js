// 生图建模 v790：五家餐厅的精度返修（总策划 12-12，用户实玩反馈「冷柜里是彩色扁条、菜单只有色块」）
//   dishOf      一样菜做成立体的一盘（白瓷盘 / 不锈钢方盒 / 冰槽 / 小碟），火锅、烤肉、烤串、沙茶面的料都在这里
//   fridge      风幕冷柜：玻璃门、门框把手、层板灯带、冷气雾，一格一种菜、两排两列摆满，层板前沿贴价签
//   sauceBar    调料台：一排不锈钢调料格（麻酱、蒜泥、香菜、葱花、小米辣、香油、蚝油、醋），配小勺，碗碟架
//   tableSet    桌面：碗碟筷子、纸巾盒、扫码点菜牌、饮料瓶
//   photoMenu   带菜品图位的菜单墙；图在 ../assets/food/<店>/<菜>.jpg，清单在 ../assets/food/manifest.json；没图先用菜品模型现拍的小图
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {cookMat, puffs} from './mall_food.js?v=992';
const PI = Math.PI;
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// 组里所有网格按材质合并（套上相对组的变换），返回一个新组——一盘菜几十个零件并成几块
export function bake(T, g) {
  g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), by = new Map();
  g.traverse(o => {if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    let a = by.get(o.material); if (!a) by.set(o.material, a = []); a.push(geo);});
  const out = new T.Group(); for (const [m, arr] of by) {const me = new T.Mesh(arr.length > 1 ? mergeGeometries(arr) : arr[0], m); if (m.transparent) me.renderOrder = 2; out.add(me);}
  return out;
}

// ---------- 材质、贴图（每个 KT 一份缓存） ----------
const CACHE = new WeakMap();
function lib(T, KT, cvs) {
  if (CACHE.has(KT)) return CACHE.get(KT);
  const C = new Map(), once = (k, f) => {if (!C.has(k)) C.set(k, f()); return C.get(k);};
  const std = (o) => KT.tag(new T.MeshStandardMaterial(Object.assign({roughness: .5, envMap: KT.env, envMapIntensity: .5}, o)));
  const tx = (k, w, h, draw) => once('tx' + k, () => KT.tex(cvs(w, h, draw)));
  const L = {once, std, tx,
    porcelain: once('porc', () => KT.glaze('#f8f6f1')),
    steel: once('steel', () => std({color: '#d4d9dd', metalness: .55, roughness: .32, envMapIntensity: 1, emissive: '#ffffff', emissiveIntensity: .08})),   // 拉丝不锈钢（全金属在冷柜里反射发黑）
    steelD: once('steelD', () => KT.metal('#a9aeb2', .3, 1)),
    // 生的（或刚出锅的）食材：有图案的走熟度着色器（熟度 0），没有的用纯色
    raw: (o, pat) => once('raw' + o.id, () => {if (pat) {const m = cookMat(T, o, pat, KT.env); m.roughness = .42; return m;} return std({color: o.r0 || o.r, roughness: .4});}),
    col: (c, r = .45, o = {}) => once('c' + c + r + JSON.stringify(o), () => std(Object.assign({color: c, roughness: r}, o)))};
  CACHE.set(KT, L); return L;
}

// 盘子、方盒、冰槽、小碟（原点在底面中心）
function plate(T, L, r = .09) {const s = r / .09, pts = [[0, 0], [.058, 0], [.062, .004], [.082, .012], [.09, .017], [.087, .018], [.08, .014], [.058, .007], [0, .007]].map(([x, y]) => new T.Vector2(x * s, y));
  const m = new T.Mesh(new T.LatheGeometry(pts, 28), L.porcelain); return {m, top: .007};}
function tray(T, L, w = .17, d = .12, h = .03) {const g = new T.Group(), t = .003, B = (x, y, z, a, b, c) => {const o = new T.Mesh(new T.BoxGeometry(a, b, c), L.steel); o.position.set(x, y, z); g.add(o);};
  B(0, t / 2, 0, w, t, d); B(0, h / 2, d / 2, w, h, t); B(0, h / 2, -d / 2, w, h, t); B(w / 2, h / 2, 0, t, h, d); B(-w / 2, h / 2, 0, t, h, d);
  B(0, h, d / 2 + .003, w + .012, .003, .008); B(0, h, -d / 2 - .003, w + .012, .003, .008); B(w / 2 + .003, h, 0, .008, .003, d); B(-w / 2 - .003, h, 0, .008, .003, d);   // 卷边（只有一圈，别盖住）
  return {m: g, top: t};}

// ---------- 一样菜 ----------
//   o：店里的菜品数据（id、颜色 r0 r1 / r、几何 g / geo、图案 pat / tex）；kind 决定装法和摆法
export function dishOf(T, KT, cvs, o, kind) {
  const L = lib(T, KT, cvs), G = new T.Group(), rnd = seeded(97 + o.id.length * 131 + o.id.charCodeAt(0)), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => {const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.rotation.set(rx, ry, rz); G.add(me); return me;};
  const id = o.id, pat = [o.tex, o.pat].find(t => t && t.isTexture) || null;   // 烤串的 pat 是图案名、贴图在 tex
  if (kind === 'skewer') {   // 烤串：不锈钢冰槽，碎冰上并排四串
    const t = tray(T, L, .2, .13, .035); G.add(t.m);
    const ice = L.once('iceM', () => L.std({map: KT.tex(cvs(128, 128, (q, W) => {q.fillStyle = '#dfeef4'; q.fillRect(0, 0, W, W); for (let i = 0; i < 160; i++) {q.fillStyle = `rgba(${200 + rnd() * 55 | 0},${230 + rnd() * 25 | 0},255,.8)`; q.beginPath(); q.arc(rnd() * W, rnd() * W, 2 + rnd() * 6, 0, 7); q.fill();}})), roughness: .15, emissive: '#dff2ff', emissiveIntensity: .35}));
    add(new T.BoxGeometry(.19, .012, .12), ice, 0, .012, 0);
    for (let i = 0; i < 7; i++) add(new T.BoxGeometry(.014, .01, .012), ice, (rnd() - .5) * .17, .02, (rnd() - .5) * .1, rnd(), rnd(), rnd());
    const stick = L.col('#d9b77e', .7), m = L.raw(o, pat), n = o.n0 || 1, gap = o.gap || 0;
    const sy = .019 + (o.y0 || .01) * .8; for (let s = 0; s < 4; s++) {const z = -.045 + s * .03; add(new T.CylinderGeometry(.0022, .0022, .24, 5).rotateZ(PI / 2), stick, .01, sy, z);
      for (let j = 0; j < n; j++) add(o.g, m, -.02 + (j - (n - 1) / 2) * gap * .9, sy, z, 0, PI / 2, (j % 2) * .4 - .2).scale.setScalar(.8);}
    return G;}
  if (kind === 'pan') {   // 沙茶面配料：不锈钢方盒装满
    const t = tray(T, L, .16, .12, .04); G.add(t.m); const m = L.col(o.r || o.r0, .38);
    for (let i = 0; i < 18; i++) add(o.geo, m, (rnd() - .5) * .12, .008 + (i / 18) * .02, (rnd() - .5) * .085, rnd() * 3, rnd() * 6, rnd() * 3);
    return G;}
  if (kind === 'cup') {   // 奶茶菜单小图：一杯
    const cup = new T.LatheGeometry([[.026, 0], [.034, .11], [.035, .112]].map(([x, y]) => new T.Vector2(x, y)), 24);
    add(cup, L.once('cupW', () => L.std({color: '#ffffff', transparent: true, opacity: .25, roughness: .05})), 0, 0, 0);
    add(new T.CylinderGeometry(.031, .025, .09, 20).translate(0, .046, 0), L.col(o.c, .3), 0, 0, 0);
    if (o.top) for (let i = 0; i < 14; i++) add(new T.SphereGeometry(.006, 8, 6), L.col(o.top, .2), (rnd() - .5) * .036, .008 + rnd() * .006, (rnd() - .5) * .036);
    add(new T.CircleGeometry(.034, 24).rotateX(-PI / 2), L.col('#f4f1ea', .5), 0, .111, 0); add(new T.CylinderGeometry(.004, .004, .08, 8), L.col('#f08aa8', .4), .01, .14, 0, 0, 0, -.15);
    return G;}
  if (kind === 'pot') {   // 火锅锅底菜单小图：不锈钢锅，按 sides 一半红油一半清汤
    add(new T.LatheGeometry([[.1, 0], [.11, .002], [.115, .06], [.122, .064]].map(([x, y]) => new T.Vector2(x, y)), 32), L.steel, 0, 0, 0);
    const sd = o.sides || [1, 1]; for (let k = 0; k < 2; k++) add(new T.CircleGeometry(.112, 32, k * PI, PI).rotateX(-PI / 2), sd[k] ? L.col('#c8281a', .12) : L.col('#f2e8d4', .15), 0, .05, 0);
    if (sd[0] !== sd[1]) add(new T.BoxGeometry(.23, .055, .004), L.steel, 0, .03, 0);   // 隔板（两半以 z = 0 分开）
    for (let i = 0; i < 22; i++) {const a = rnd() * 6.28, r = rnd() * .1, red = Math.sin(a) < 0 ? sd[0] : sd[1]; add(new T.BoxGeometry(.012, .003, .005), L.col(red ? '#7a1008' : '#d8a040', .5), Math.cos(a) * r, .052, Math.sin(a) * r, 0, rnd() * 3, 0);}
    return G;}
  if (kind === 'noodle') {   // 沙茶面菜单小图：一碗面
    const pts = []; for (let i = 0; i <= 10; i++) {const t = i / 10; pts.push(new T.Vector2(.04 + Math.sin(t * PI / 2) * .065, t * .075));} add(new T.LatheGeometry(pts, 28), L.porcelain, 0, 0, 0);
    add(new T.CircleGeometry(.098, 28).rotateX(-PI / 2), L.col('#c8401c', .2), 0, .06, 0);
    const nm = L.once('noodM', () => L.std({map: KT.tex(cvs(128, 128, (q, W) => {q.fillStyle = '#f0cf68'; q.fillRect(0, 0, W, W); q.strokeStyle = 'rgba(150,110,40,.45)'; q.lineWidth = 2; for (let i = 0; i < 40; i++) {q.beginPath(); let x = rnd() * W; q.moveTo(x, 0); for (let y = 0; y <= W; y += 8) q.lineTo(x + Math.sin(y * .1 + i) * 8, y); q.stroke();}})), roughness: .45}));
    add(new T.SphereGeometry(.06, 18, 8, 0, PI * 2, 0, PI / 2).scale(1, .4, 1), nm, 0, .055, 0);
    [['#c88a62', .03, .02], ['#f08a5a', -.03, .025], ['#6a3a2a', .0, -.035], ['#fbf8f0', .035, -.02]].forEach(([c, x, z], i) => add(i === 3 ? new T.SphereGeometry(.012, 10, 8) : new T.TorusGeometry(.012, .006, 6, 12, PI * 1.3), L.col(c, .35), x, .078, z, PI / 2, i, 0));
    for (let i = 0; i < 16; i++) add(new T.BoxGeometry(.006, .003, .006), L.col('#5aa83a', .5), (rnd() - .5) * .1, .08, (rnd() - .5) * .1);
    return G;}
  // 下面都装在盘子 / 小碟里
  const small = kind === 'paste', pl = plate(T, L, small ? .065 : .09); G.add(pl.m); const y0 = pl.top;
  if (kind === 'roll') {   // 肥牛卷、羊肉卷：卷起来的薄片，两头看得见红白卷纹
    const sideM = L.raw(o, pat), capM = L.once('cap' + id, () => L.std({map: KT.tex(cvs(64, 64, (q, W) => {q.fillStyle = o.r0; q.fillRect(0, 0, W, W); q.strokeStyle = o.r1; q.lineWidth = 3.5; q.beginPath(); for (let a = 0; a < 16; a += .1) {const r = 2 + a * 1.85; q.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r);} q.stroke();})), roughness: .45}));
    const side = new T.CylinderGeometry(.0125, .0125, .056, 12, 1, true).rotateZ(PI / 2), cap = new T.CircleGeometry(.0125, 12);
    const roll = (x, y, z, ry) => {const r = new T.Group(); r.position.set(x, y, z); r.rotation.y = ry; r.add(new T.Mesh(side, sideM)); for (const e of [-1, 1]) {const c = new T.Mesh(cap, capM); c.position.x = e * .028; c.rotation.y = e * PI / 2; r.add(c);} G.add(r);};
    for (let row = 0; row < 2; row++) for (let j = 0; j < 4; j++) roll(-.031 + row * .062, y0 + .0125, -.039 + j * .026, (rnd() - .5) * .12);
    for (let j = 0; j < 3; j++) roll(0, y0 + .036, -.026 + j * .026, (rnd() - .5) * .2);
    return G;}
  if (kind === 'tripe') {   // 毛肚：一片片有褶，灰黑色蜂窝面
    const m = L.once('tripeM', () => L.std({map: KT.tex(cvs(128, 128, (q, W) => {q.fillStyle = '#4a4943'; q.fillRect(0, 0, W, W); for (let y = 0; y < W; y += 7) for (let x = (y / 7 % 2) * 4; x < W; x += 8) {q.fillStyle = `rgba(150,148,136,${.35 + rnd() * .3})`; q.beginPath(); q.arc(x, y, 2.4, 0, 7); q.fill();}})), roughness: .3, side: T.DoubleSide}));
    for (let i = 0; i < 6; i++) {const g = new T.PlaneGeometry(.075, .05, 16, 6).rotateX(-PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) {const x = p.getX(k), z = p.getZ(k); p.setY(k, Math.sin(x * 170 + i) * .0035 + Math.sin(z * 60) * .002);} g.computeVertexNormals();
      add(g, m, (rnd() - .5) * .05, y0 + .006 + i * .0032, (rnd() - .5) * .04, (rnd() - .5) * .2, rnd() * PI, (rnd() - .5) * .2);}
    return G;}
  if (kind === 'paste') {   // 虾滑：小碟里一团粉色虾泥，配一把小刮勺
    const g = new T.SphereGeometry(.042, 24, 12, 0, PI * 2, 0, PI / 2).scale(1, .5, 1), p = g.attributes.position; for (let k = 0; k < p.count; k++) {const x = p.getX(k), z = p.getZ(k); p.setY(k, p.getY(k) + (Math.sin(x * 160) * Math.cos(z * 140)) * .002);} g.computeVertexNormals();
    add(g, L.once('pasteM', () => L.std({map: KT.tex(cvs(128, 128, (q, W) => {q.fillStyle = '#f0b2aa'; q.fillRect(0, 0, W, W); for (let i = 0; i < 260; i++) {q.fillStyle = rnd() < .6 ? 'rgba(255,236,226,.7)' : 'rgba(232,120,90,.6)'; q.fillRect(rnd() * W, rnd() * W, 2 + rnd() * 3, 1 + rnd() * 2);}})), roughness: .55})), 0, y0, 0);
    add(new T.BoxGeometry(.075, .002, .012), L.steel, .045, y0 + .02, .02, 0, .5, -.25);
    return G;}
  if (kind === 'cube') {   // 鸭血、豆腐、豆干：方块码成三排
    const m = L.col(o.r0 || o.r, id === 'yaxue' ? .18 : .62), g = new T.BoxGeometry(.028, .026, .028);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) add(g, m, (i - 1) * .032 + (rnd() - .5) * .004, y0 + .013, (j - 1) * .032 + (rnd() - .5) * .004, 0, (rnd() - .5) * .3, 0);
    for (let j = 0; j < 2; j++) add(g, m, (j - .5) * .032, y0 + .039, 0, 0, rnd(), 0);
    return G;}
  if (kind === 'slice') {   // 土豆片：薄圆片斜着码一圈
    const m = L.once('potM', () => L.std({map: KT.tex(cvs(64, 64, (q, W) => {const gr = q.createRadialGradient(W / 2, W / 2, 4, W / 2, W / 2, W / 2); gr.addColorStop(0, '#f8eec4'); gr.addColorStop(.8, '#efe0a8'); gr.addColorStop(1, '#d8c27e'); q.fillStyle = gr; q.fillRect(0, 0, W, W);})), roughness: .4})), g = new T.CylinderGeometry(.028, .028, .004, 18);
    for (let i = 0; i < 12; i++) {const a = i / 12 * PI * 2; add(g, m, Math.cos(a) * .035, y0 + .008 + (i % 2) * .003, Math.sin(a) * .035, Math.sin(a) * .5, 0, -Math.cos(a) * .5);}
    add(g, m, 0, y0 + .012, 0); return G;}
  if (kind === 'cabbage') {   // 娃娃菜：两个对半切开的，菜心白、叶尖绿
    const m = L.once('cabM', () => L.std({map: KT.tex(cvs(64, 128, (q, W, Hh) => {const gr = q.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#f4f2e2'); gr.addColorStop(.55, '#e6efc4'); gr.addColorStop(1, '#8cbc4c'); q.fillStyle = gr; q.fillRect(0, 0, W, Hh); q.strokeStyle = 'rgba(255,255,255,.6)'; q.lineWidth = 1.5; for (let x = 4; x < W; x += 9) {q.beginPath(); q.moveTo(x, 0); q.lineTo(x + 3, Hh); q.stroke();}})), roughness: .5, side: T.DoubleSide}));
    const prof = []; for (let i = 0; i <= 12; i++) {const t = i / 12; prof.push(new T.Vector2(Math.max(.001, .028 * Math.pow(Math.sin(PI * (.08 + t * .9)), .6) * (1 - .25 * t)), t * .13));}
    const g = new T.LatheGeometry(prof, 14, 0, PI).rotateZ(-PI / 2).translate(-.065, 0, 0);
    for (const z of [-.03, .03]) add(g, m, 0, y0 + .001, z, 0, (rnd() - .5) * .2, 0);
    return G;}
  if (kind === 'enoki') {   // 金针菇：一大把细长的柄 + 小伞帽，根部连在一起
    const stems = [], caps = []; for (let i = 0; i < 34; i++) {const a = (rnd() - .5) * .5, y = rnd() * .02, z = (rnd() - .5) * .04, len = .07 + rnd() * .015;
      stems.push(new T.CylinderGeometry(.0018, .0018, len, 5, 1, true).rotateZ(PI / 2).rotateY(a).translate(len / 2 * Math.cos(a) - .02, y, z - len / 2 * Math.sin(a)));
      caps.push(new T.SphereGeometry(.0034, 6, 4).scale(.7, 1, 1).translate(len * Math.cos(a) - .02, y, z - len * Math.sin(a)));}
    for (const dz of [-.03, .03]) {const gS = mergeGeometries(stems.map(g => g.clone().translate(0, 0, dz))), gC = mergeGeometries(caps.map(g => g.clone().translate(0, 0, dz)));
      add(gS, L.col('#f4efd8', .55), 0, y0 + .006, 0); add(gC, L.col('#fbf6e4', .45), 0, y0 + .006, 0); add(new T.BoxGeometry(.025, .02, .04), L.col('#c9a86a', .8), -.035, y0 + .012, dz);}
    return G;}
  if (kind === 'ball') {   // 鱼丸、虾丸：一盘圆球
    const m = L.col(o.r0 || o.r || '#f4f1ea', .32), g = new T.SphereGeometry(.0155, 14, 10);
    for (let i = 0; i < 10; i++) {const a = i * 2.4, r = i ? .022 + (i % 3) * .012 : 0; add(g, m, Math.cos(a) * r, y0 + .015 + (i > 6 ? .012 : 0), Math.sin(a) * r);}
    return G;}
  if (kind === 'mush') {   // 香菇：伞盖朝上，带十字花刀
    const cap = L.once('mushC', () => L.std({map: KT.tex(cvs(64, 64, (q, W) => {q.fillStyle = '#6e4a2c'; q.fillRect(0, 0, W, W); q.strokeStyle = '#e8d6b4'; q.lineWidth = 4; q.beginPath(); q.moveTo(14, 14); q.lineTo(50, 50); q.moveTo(50, 14); q.lineTo(14, 50); q.stroke();})), roughness: .6})), stem = L.col('#efe2c6', .6);
    for (let i = 0; i < 6; i++) {const a = i * 1.05, r = .038, x = Math.cos(a) * r, z = Math.sin(a) * r; add(new T.SphereGeometry(.024, 16, 8, 0, PI * 2, 0, PI / 2).scale(1, .55, 1), cap, x, y0 + .012, z); add(new T.CylinderGeometry(.008, .01, .014, 8), stem, x, y0 + .006, z);}
    return G;}
  // 默认（烤肉）：一片片码成扇形
  const m = L.raw(o, pat), g = o.g || o.geo;
  for (let i = 0; i < 6; i++) {const row = i < 3 ? -1 : 1, j = i % 3; add(g, m, -.03 + j * .03, y0 + .006 + j * .004, row * .026, 0, (rnd() - .5) * .3, .18).scale.setScalar(.78);}
  return G;
}

// 菜品模型拍一张小图（菜单墙没图时顶上）
export function dishThumb(T, KT, grp, bg = '#f3ead8', size = 256) {
  const R = KT.R; if (!R) return null;
  const sc = new T.Scene(); sc.environment = KT.env; const g = grp.clone(); sc.add(g);
  sc.add(new T.HemisphereLight('#ffffff', '#7a6a5a', 1.6)); const dl = new T.DirectionalLight('#ffffff', 2.2); dl.position.set(.6, 1.4, 1); sc.add(dl);
  const b = new T.Box3().setFromObject(g), c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()), r = Math.max(s.x, s.z, s.y * 1.6) * .62;
  const cam = new T.PerspectiveCamera(28, 1, .01, 5); cam.position.set(c.x, c.y + r * 1.25, c.z + r * 1.6); cam.lookAt(c.x, c.y - s.y * .1, c.z);
  const rt = new T.WebGLRenderTarget(size, size), prev = R.getRenderTarget(), pc = R.getClearColor(new T.Color()), pa = R.getClearAlpha();
  try {R.setRenderTarget(rt); R.setClearColor(bg, 1); R.clear(); R.render(sc, cam); const px = new Uint8Array(size * size * 4); R.readRenderTargetPixels(rt, 0, 0, size, size, px);
    const cv = document.createElement('canvas'); cv.width = cv.height = size; const q = cv.getContext('2d'), im = q.createImageData(size, size), lin = new Uint8Array(256); for (let i = 0; i < 256; i++) lin[i] = Math.round(255 * Math.pow(i / 255, 1 / 2.2));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {const a = ((size - 1 - y) * size + x) * 4, d = (y * size + x) * 4; im.data[d] = lin[px[a]]; im.data[d + 1] = lin[px[a + 1]]; im.data[d + 2] = lin[px[a + 2]]; im.data[d + 3] = 255;}
    q.putImageData(im, 0, 0); return cv;}
  catch (e) {return null;}
  finally {R.setRenderTarget(prev); R.setClearColor(pc, pa); rt.dispose();}
}

// 价签：白底红价
function tag(T, KT, cvs, H, o) {const L = lib(T, KT, cvs); return L.once('tag' + o.id + o.p, () => KT.tag(new T.MeshStandardMaterial({map: KT.tex(cvs(192, 96, (q, W, Hh) => {q.fillStyle = '#fbfaf6'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#c8281c'; q.fillRect(0, 0, W, 16);
  q.fillStyle = '#222'; q.textAlign = 'left'; H.fit(q, o.n, W * .56, 34, 10, 62); q.fillStyle = '#c8281c'; q.textAlign = 'right'; H.fit(q, '¥' + o.p, W * .4, 40, W - 8, 66);})), emissive: '#ffffff', emissiveIntensity: .25, roughness: .5})));}

// ---------- 风幕冷柜（替换原来的 cabinet：同样的位置和挡人） ----------
//   kindOf(o) → 装法；冷柜开口朝 -u（走道那边），一层 4 格，每格同一样菜两列两排
export function fridge(ctx, H, KT, F, k, CU, CV0, CV1, items, label, kindOf) {
  const T = H.THREE, {M, texM} = KT, cvs = H.cvs, L = lib(T, KT, cvs), VM = (CV0 + CV1) / 2, LEN = CV1 - CV0;
  const body = M('#eceff1', {roughness: .3, emissiveIntensity: .12}), inner = M('#f4fbff', {emissive: '#eaf6ff', emissiveIntensity: .5}), shelfM = M('#e9eef1', {roughness: .35, emissive: '#ffffff', emissiveIntensity: .25});
  F.b(CU + .3, VM, .12, 1.9, LEN, 0, inner); F.b(CU, VM, .75, .3, LEN, 0, body); F.b(CU, VM, .75, .12, LEN, 1.78, body);
  for (const e of [CV0, CV1]) F.b(CU, e, .75, 1.9, .06, 0, body);
  F.b(CU - .34, VM, .03, .3, LEN, 0, M('#2f3438'));                                                    // 底座踢脚
  F.b(CU, VM, .78, .14, LEN + .04, 1.9, M('#2b1a14'));
  F.pl(CU - .4, VM, LEN, .14, 1.97, texM(cvs(1024, 128, (q, W, Hh) => {q.fillStyle = '#2b1a14'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#f4c66a'; q.textAlign = 'center'; H.fit(q, label, W * .9, 74, W / 2, 92);}), .9), -PI / 2);
  // 玻璃门：四扇，铝框、竖把手
  const frame = KT.metal('#bfc5ca', .25, .8), glass = M('#d8eef8', {transparent: true, opacity: .16, emissive: '#e6f6ff', emissiveIntensity: .35, depthWrite: false});
  F.b(CU - .37, VM, .015, 1.46, LEN - .1, .31, glass);
  for (const y of [.3, 1.755]) F.b(CU - .37, VM, .035, .03, LEN - .06, y, frame);
  for (let i = 0; i <= 4; i++) F.b(CU - .37, CV0 + .03 + i * (LEN - .06) / 4, .035, 1.46, .03, .3, frame);
  for (let i = 0; i < 4; i++) {const v = CV0 + .03 + (i + (i % 2 ? .12 : .88)) * (LEN - .06) / 4; F.b(CU - .405, v, .018, .42, .018, .85, KT.metal('#e6e9eb', .15, 1)); for (const y of [.87, 1.25]) F.b(CU - .392, v, .03, .012, .012, y, frame);}
  // 层板、灯带、价签、菜
  const SH = [.3, .67, 1.04, 1.41], COLS = 4, cw = (LEN - .2) / COLS, led = M('#ffffff', {emissive: '#ffffff', emissiveIntensity: 1.6});
  const tpl = {}, grp = new T.Group();
  SH.forEach((y, r) => {F.b(CU, VM, .6, .02, LEN - .1, y, shelfM); F.b(CU - .31, VM, .02, .035, LEN - .1, y - .012, M('#3a3f44'));
    F.b(CU - .28, VM, .012, .008, LEN - .14, y + .345, led);                                            // 上一层板底下的灯带
    for (let c = 0; c < COLS; c++) {const o = items[(r * COLS + c) % items.length], v = CV0 + .1 + (c + .5) * cw, kd = kindOf(o);
      const t = tpl[o.id] || (tpl[o.id] = dishOf(T, KT, cvs, o, kd));
      for (const du of [-.13, .13]) for (const dv of [-.3, 0, .3]) {const d = t.clone(); d.scale.setScalar(1.3); d.position.set(du, y + .02, dv); d.userData.u = CU + du; d.userData.v = v + dv; grp.add(d);}
      F.pl(CU - .322, v, .12, .06, y - .002, tag(T, KT, cvs, H, o), -PI / 2);}});
  // 摆好的盘子按材质并成几块，挂在冷柜坐标系里
  const G = F.grp(0, 0, 0, 0); for (const d of grp.children) {d.position.x = d.userData.u; d.position.z = d.userData.v;}
  const baked = bake(T, grp); for (const me of [...baked.children]) G.add(me);
  H.blk(k, ...F.p(CU, VM), .9, LEN + .1, F.r);
  // 冷气雾：玻璃门下沿慢慢往外、往下飘
  const MG = F.grp(CU - .42, VM, 0, 0), mist = puffs(T, cvs, MG, 14, '#e8f6ff', .35), P = () => ctx.__P;
  const [fx, fz] = F.p(CU, VM);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const p = P(), l = p && H.toL(p.x, p.z); if (!l || Math.hypot(l[0] - fx, l[1] - fz) > 9) {if (mist.any()) mist.tick(Math.min(dt, .1), ctx.camera); return;}
    if (Math.random() < dt * 5) mist.emit((Math.random() - .5) * .1, .35 + Math.random() * .1, (Math.random() - .5) * (LEN - .4), {a: .13, vy: -.05, life: 3, grow: .25});
    mist.tick(Math.min(dt, .1), ctx.camera);});
  return {tpl};
}

// ---------- 调料台 ----------
//   (u0, v0) 台面中心，台子沿 u 长 1.7、沿 v 深 0.5；客人站在 -v 那边
const SAUCES = [
  ['majiang', '麻酱', '#b9844a', .22, (q, W, r) => {q.fillStyle = '#b9844a'; q.fillRect(0, 0, W, W); q.strokeStyle = 'rgba(240,200,150,.55)'; q.lineWidth = 3; for (let i = 0; i < 6; i++) {q.beginPath(); q.arc(W / 2, W / 2, 8 + i * 10, r() * 6, r() * 6 + 3); q.stroke();}}],
  ['suanni', '蒜泥', '#efe6cc', .8, (q, W, r) => {q.fillStyle = '#ebe1c4'; q.fillRect(0, 0, W, W); for (let i = 0; i < 500; i++) {q.fillStyle = r() < .5 ? 'rgba(255,252,236,.9)' : 'rgba(200,184,140,.6)'; q.fillRect(r() * W, r() * W, 2 + r() * 3, 2 + r() * 3);}}],
  ['xiangcai', '香菜', '#3f8a2e', .6, (q, W, r) => {q.fillStyle = '#2e5a20'; q.fillRect(0, 0, W, W); for (let i = 0; i < 90; i++) {q.fillStyle = r() < .7 ? '#5fae3c' : '#86c860'; q.beginPath(); q.ellipse(r() * W, r() * W, 5 + r() * 4, 3 + r() * 3, r() * 3, 0, 7); q.fill();} q.strokeStyle = '#c8e0a0'; q.lineWidth = 1.5; for (let i = 0; i < 25; i++) {const x = r() * W, y = r() * W; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 10, y + 6); q.stroke();}}],
  ['conghua', '葱花', '#7cc04a', .55, (q, W, r) => {q.fillStyle = '#5a9a34'; q.fillRect(0, 0, W, W); for (let i = 0; i < 150; i++) {const x = r() * W, y = r() * W; q.strokeStyle = r() < .6 ? '#9ad468' : '#e8f4c8'; q.lineWidth = 2.2; q.beginPath(); q.arc(x, y, 3 + r() * 2, 0, 7); q.stroke();}}],
  ['xiaomila', '小米辣', '#d8301c', .4, (q, W, r) => {q.fillStyle = '#b81e10'; q.fillRect(0, 0, W, W); for (let i = 0; i < 140; i++) {const x = r() * W, y = r() * W, g = r() < .18; q.strokeStyle = g ? '#5aa030' : r() < .5 ? '#f04a28' : '#ff8a4a'; q.lineWidth = 2.4; q.beginPath(); q.arc(x, y, 3 + r() * 2.5, 0, 7); q.stroke(); if (!g) {q.fillStyle = '#f8e0a0'; q.fillRect(x - 1, y - 1, 2, 2);}}}],
  ['xiangyou', '香油', '#c88a24', .05, (q, W, r) => {const g = q.createRadialGradient(W * .4, W * .4, 4, W / 2, W / 2, W * .7); g.addColorStop(0, '#f0c454'); g.addColorStop(1, '#a8681a'); q.fillStyle = g; q.fillRect(0, 0, W, W);}],
  ['haoyou', '蚝油', '#3a1e10', .08, (q, W, r) => {q.fillStyle = '#3a1e10'; q.fillRect(0, 0, W, W); q.strokeStyle = 'rgba(120,70,40,.5)'; q.lineWidth = 2; for (let i = 0; i < 5; i++) {q.beginPath(); q.arc(W / 2, W / 2, 10 + i * 11, 0, 2 + r() * 3); q.stroke();}}],
  ['cu', '醋', '#2a0e0a', .04, (q, W) => {const g = q.createRadialGradient(W * .4, W * .35, 3, W / 2, W / 2, W * .7); g.addColorStop(0, '#5a2418'); g.addColorStop(1, '#1e0806'); q.fillStyle = g; q.fillRect(0, 0, W, W);}]];
export function sauceBar(H, KT, F, k, u0, v0, opts = {}) {
  const T = H.THREE, {M, texM} = KT, cvs = H.cvs, L = lib(T, KT, cvs), r = seeded(41);
  const base = opts.base || KT.wood('#8a3a24', '#3a140a', {r: .45}), top = opts.top || KT.stone('#d8d2c8');
  F.b(u0, v0, 1.6, .85, .5, 0, base); F.b(u0, v0, 1.72, .04, .58, .85, top); F.b(u0, v0 + .27, 1.72, .32, .03, .89, top);   // 柜身、台面、后挡板
  const Y = .89, list = opts.list ? SAUCES.filter(s => opts.list.includes(s[0])) : SAUCES, n = list.length, pitch = 1.56 / n;
  F.b(u0, v0 - .04, 1.6, .008, .24, Y, L.steelD);                                                       // 不锈钢底盘
  list.forEach(([id, nm, c, rough, draw], i) => {const u = u0 - .78 + (i + .5) * pitch;
    const wl = pitch - .02; for (const e of [-1, 1]) {F.b(u + e * wl / 2, v0 - .04, .006, .045, .2, Y, L.steel); F.b(u, v0 - .04 + e * .1, wl, .045, .006, Y, L.steel);}   // 一格四面不锈钢壁
    const mat = L.once('sau' + id, () => L.std({map: KT.tex(cvs(128, 128, (q, W) => draw(q, W, r))), roughness: rough, envMapIntensity: rough < .1 ? 1.2 : .5}));
    F.b(u, v0 - .04, wl - .008, .032, .192, Y + .006, mat);                                          // 酱料（顶面离格沿低 7 毫米）
    // 小勺：勺头搭在格里、勺柄斜靠格沿
    F.s(u + .02, Y + .04, v0 - .06, .016, L.steel, 1, .35, 1.3); F.b(u + .02, v0 + .02, .008, .004, .13, Y + .043, L.steel, 0, -.12);
    F.pl(u, v0 - .145, pitch - .03, .035, Y + .02, L.once('sl' + id, () => texM(cvs(160, 48, (q, W, Hh) => {q.fillStyle = '#2b1a14'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#f4dca0'; q.textAlign = 'center'; H.fit(q, nm, W * .9, 30, W / 2, 34);}), .8)), PI);});
  // 后排：碗碟架（三摞小碗、一摞碟子）、筷子筒、勺子筒、一托盘调好的蘸料碗
  const bowl = KT.glaze('#f6f4ee'), rim = M('#2a5a9a');
  for (let s = 0; s < 3; s++) {const u = u0 - .7 + s * .13; for (let j = 0; j < 7; j++) {F.c(u, v0 + .16, .048, .03, Y + j * .022, Y + .034 + j * .022, bowl, 18);} F.c(u, v0 + .16, .049, .049, Y + 7 * .022 + .012, Y + 7 * .022 + .016, rim, 18);}
  for (let j = 0; j < 10; j++) F.c(u0 - .3, v0 + .16, .07, .066, Y + j * .009, Y + .007 + j * .009, bowl, 20);
  F.c(u0 - .12, v0 + .16, .035, .035, Y, Y + .12, L.steel, 14); for (let j = 0; j < 14; j++) F.b(u0 - .12 + (r() - .5) * .04, v0 + .16 + (r() - .5) * .04, .006, .2, .006, Y + .05, M('#d8b070'));
  F.c(u0, v0 + .16, .03, .03, Y, Y + .1, L.steel, 14); for (let j = 0; j < 6; j++) F.s(u0 + (r() - .5) * .03, Y + .13, v0 + .16 + (r() - .5) * .03, .012, L.steel, 1, .4, 1.4);
  F.b(u0 + .38, v0 + .14, .5, .015, .22, Y, M('#3a2418'));
  for (let j = 0; j < 6; j++) {const u = u0 + .2 + (j % 3) * .15, v = v0 + .09 + Math.floor(j / 3) * .1; F.c(u, v, .04, .028, Y + .015, Y + .05, bowl, 16); F.c(u, v, .036, .036, Y + .045, Y + .047, j % 2 ? M('#b9844a', {roughness: .25}) : M('#c8381c', {roughness: .3}), 16);}
  if (opts.sign !== false) F.pl(u0, v0 - .256, .9, .2, .62, texM(cvs(640, 140, (q, W, Hh) => {q.fillStyle = '#2b1a14'; q.fillRect(0, 0, W, Hh); q.strokeStyle = '#d9a441'; q.lineWidth = 5; q.strokeRect(6, 6, W - 12, Hh - 12); q.fillStyle = '#f4c66a'; q.textAlign = 'center'; H.fit(q, opts.title || '自 助 调 料 台', W * .8, 64, W / 2, 92);}), .9), PI);
  H.blk(k, ...F.p(u0, v0), 1.8, .7, F.r);
}

// ---------- 桌面摆设 ----------
//   (u, v) 桌心，y 桌面高；seats：座位在 v 的哪一侧（-1 / 1），每个座位一套碗碟筷；ends：纸巾盒、点菜码、饮料放在 u 的哪一头
export function tableSet(H, KT, F, u, v, y, o = {}) {
  const T = H.THREE, {M} = KT, cvs = H.cvs, L = lib(T, KT, cvs), bowl = KT.glaze('#f7f5f0'), sp = o.span || .3, r = seeded(Math.round(u * 100 + v * 7) + 9);
  for (const s of o.seats || [-1, 1]) for (const du of o.du || [-sp, sp]) {const vv = v + s * (o.dv || .28);
    F.c(u + du, vv, .07, .07, y, y + .008, bowl, 22);                                                     // 骨碟
    F.c(u + du, vv, .05, .032, y + .008, y + .05, bowl, 20); F.c(u + du, vv, .046, .046, y + .046, y + .048, M('#2a5a9a'), 20);   // 小碗 + 蓝边
    F.b(u + du + .1, vv, .008, .008, .03, y, M('#8a6a4a'));                                               // 筷架
    for (const e of [-1, 1]) F.b(u + du + .1 + e * .006, vv - .02, .006, .006, .23, y + .008, M(o.chop || '#d8b070'));}
  const eu = u + (o.end ?? 1) * (o.half || .55);
  if (o.tissue !== false) {F.b(eu, v - .1, .14, .075, .09, y, M('#f2efe8', {roughness: .7})); F.b(eu, v - .1, .1, .012, .05, y + .075, M(o.tc || '#c8281c')); F.s(eu, y + .09, v - .1, .03, M('#ffffff', {roughness: .9}), 1.2, .6, .8);}
  if (o.qr !== false) {F.b(eu, v + .08, .09, .012, .05, y, M('#e8e4dc')); F.pl(eu, v + .08, .08, .11, y + .066, L.once('qr', () => KT.texM(cvs(96, 132, (q, W, Hh) => {q.fillStyle = '#ffffff'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#c8281c'; q.fillRect(0, 0, W, 26); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = `bold 17px ${H.FONT}`; q.fillText('扫码点单', W / 2, 19);
    q.fillStyle = '#111'; const s = 6, x0 = 12, y0 = 34; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if (r() < .5 || ((i < 3 || i > 8) && (j < 3 || j > 8) && (i % 9 === 0 || j % 9 === 0 || i % 9 === 2 || j % 9 === 2))) q.fillRect(x0 + i * s, y0 + j * s, s, s);
    q.fillStyle = '#666'; q.font = `12px ${H.FONT}`; q.fillText('桌号 ' + (1 + (Math.abs(u * 10 | 0) % 9)), W / 2, 126);}), .35)), o.qrRy ?? PI);}
  const drinks = o.drinks || []; drinks.forEach((d, i) => {const du = eu, dv = v + .2 + i * .085 - (o.drinkBack ? .55 : 0);
    if (d === 'beer') {F.c(du, dv, .032, .032, y, y + .16, M('#2f6a32', {roughness: .15}), 14); F.c(du, dv, .032, .013, y + .16, y + .2, M('#2f6a32', {roughness: .15}), 14); F.c(du, dv, .013, .013, y + .2, y + .25, M('#2f6a32', {roughness: .15}), 10); F.c(du, dv, .015, .015, y + .25, y + .258, M('#d8c070'), 10); F.c(du, dv, .033, .033, y + .06, y + .12, M('#f2e6c0'), 14);}
    else if (d === 'cola') {F.c(du, dv, .027, .027, y, y + .12, M('#c8201c', {roughness: .25}), 14); F.c(du, dv, .022, .027, y + .12, y + .128, KT.metal('#d0d4d8', .3), 14); F.c(du, dv, .028, .028, y + .03, y + .055, M('#f4f1ea'), 14);}
    else if (d === 'tea') {F.c(du, dv, .03, .03, y, y + .18, M('#2a8a8a', {roughness: .2}), 14); F.c(du, dv, .03, .012, y + .18, y + .21, M('#2a8a8a', {roughness: .2}), 14); F.c(du, dv, .014, .014, y + .21, y + .225, M('#f4f1ea'), 10); F.c(du, dv, .031, .031, y + .06, y + .13, M('#f4d24a'), 14);}
    else if (d === 'soy') {F.c(du, dv, .028, .028, y, y + .14, M('#f2ead8', {roughness: .3}), 14); F.c(du, dv, .012, .012, y + .14, y + .16, M('#3a7a3a'), 10);}});
}

// ---------- 带图位的菜单墙（替换 menuWall：同位置同大小） ----------
//   正式菜品图（总策划 12-12 定）：assets/ui/menu/<店前缀>_<菜>.png，透明底 256；清单见 docs/给GPT_一周任务_1208-1214.md 第 A 批第 1 条
//   代码里的菜 id 和图名不一样，按下面对照；没列的菜一直用现拍的模型小图
export const MENU_IMG = {
  yakiniku: ['yaki', {pork: 'pork_belly', beef: 'short_rib', tongue: 'tongue', wing: 'wing', shrimp: 'prawn', mush: 'shiitake', corn: 'corn', cake: 'ricecake'}],
  hotpot: ['hotpot', {yy: 'yuanyang', red: 'hongyou', clear: 'qingtang', feiniu: 'feiniu', yangrou: 'yangrou', maodu: 'maodu', xiahua: 'xiahua', yaxue: 'yaxue', doufu: 'doufu', tudou: 'tudou', wawacai: 'wawacai', jinzhen: 'jinzhengu', yuwan: 'yuwan'}],
  // 带 / 的是仓库里现成的小游戏插画（v792 总策划：不用等 GPT），直接取
  chuanr: ['kebab', {yang: 'yangrou', niu: 'niurou', man: 'mantou', chang: 'kaochang', zhen: 'jinzhengu', chi: 'ui/minigame/bbq/sk_wing.webp', you: 'ui/minigame/bbq/sk_squid.webp', jiu: 'ui/minigame/bbq/chive.webp'}],
  teadiy: ['tea', {m:'ui/minigame/milktea/cup_m.webp',l:'ui/minigame/milktea/cup_l.webp',hongcha: 'hongcha', moli: 'molv', yefeng: 'ui/minigame/milktea/done_milk.webp', wulong: 'ui/minigame/milktea/done_oolong.webp', zhenzhu: 'ui/minigame/milktea/top_pearl.webp', yuyuan: 'ui/minigame/milktea/top_taro.webp'}],
  shacha: ['shacha', {jian:'ui/minigame/cook/noodle_oil.webp',mifen:'ui/minigame/cook/noodle_rice.webp',mianxian:'ui/minigame/cook/noodle_thin.webp',haili: 'haili', mian: 'ui/minigame/cook/bowl_full.webp', dachang: 'ui/minigame/cook/ing_intestine.webp', youyu: 'ui/minigame/cook/ing_squid.webp', zhugan: 'ui/minigame/cook/ing_liver.webp',
    yaxue: 'ui/minigame/cook/ing_blood.webp', dougan: 'ui/minigame/cook/ing_tofu.webp', xiaren: 'ui/minigame/cook/ing_shrimp.webp', shourou: 'ui/minigame/cook/ing_pork.webp', yuwan: 'ui/minigame/cook/ing_fishball.webp'}]};
export const menuUrl = (shop, id) => {const e = MENU_IMG[shop], f = e && e[1][id]; return !f ? null : f.includes('/') ? `../assets/${f}` : `../assets/ui/menu/${e[0]}_${f}.png`;};
const loadImg = url => new Promise(ok => {const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = url;});
// 先探几张，有了再取其余的：图到了不用改代码自动换
export function probeLoad(urls, onEach) {const L = urls.filter(Boolean); if (!L.length) return;
  const P = [...new Set([0, L.length >> 1, L.length - 1])].map(i => L[i]), got = new Set();   // 头、中、尾探三张：没图时每家最多 3 个 404；少交一两张也不耽误别的
  (async () => {let hit = false; for (const u of P) {const im = await loadImg(u); if (im) {hit = true; got.add(u); onEach(u, im);}}
    if (hit) for (const u of L) if (!P.includes(u)) loadImg(u).then(m => m && onEach(u, m));})();}
export function photoMenu(H, KT, F, hw, D, title, items, foot, shop, thumbs = {}, look = {}) {
  const T = H.THREE, {M} = KT, n = items.length, rows = n > 10 ? 3 : 2, cols = Math.ceil(n / rows), W = 2048, Hh = 576, bg = look.bg || '#231510', gold = look.gold || '#f4c66a', ink = look.ink || '#fff3dc';
  const cv = H.cvs(W, Hh, () => {}), q = cv.getContext('2d'), cw = (W - 80) / cols, RH = (Hh - 150) / rows, PH = RH - 30, slots = [], fs = rows > 2 ? .8 : 1;
  q.fillStyle = bg; q.fillRect(0, 0, W, Hh); q.strokeStyle = look.line || '#d9a441'; q.lineWidth = 8; q.strokeRect(12, 12, W - 24, Hh - 24);
  q.fillStyle = gold; q.textAlign = 'center'; H.fit(q, title, W * .8, 60 * fs, W / 2, 80 - (rows > 2 ? 8 : 0));
  items.forEach((o, i) => {const x = 40 + (i % cols) * cw, y = 112 - (rows > 2 ? 14 : 0) + Math.floor(i / cols) * RH; slots.push({o, x: x + 8, y: y + 8});
    q.fillStyle = 'rgba(255,255,255,.08)'; q.fillRect(x, y, cw - 16, PH + 16);
    q.textAlign = 'left'; q.fillStyle = ink; H.fit(q, o.n, cw - PH - 44, 42 * fs, x + PH + 26, y + PH * .4); q.fillStyle = gold; H.fit(q, '¥' + o.p + (o.unit || ''), cw - PH - 44, 50 * fs, x + PH + 26, y + PH * .78, '');});
  q.fillStyle = 'rgba(255,240,210,.6)'; q.textAlign = 'center'; H.fit(q, foot, W * .7, 28, W / 2, Hh - 22, '');
  const frame = s => {q.strokeStyle = gold; q.lineWidth = 3; q.strokeRect(s.x, s.y, PH, PH);};
  const cover = (s, img) => {const {x, y} = s, iw = img.width, ih = img.height, k = Math.max(PH / iw, PH / ih), sw = PH / k, sh = PH / k;
    q.save(); q.beginPath(); q.rect(x, y, PH, PH); q.clip(); q.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, PH, PH); q.restore(); frame(s);};
  const contain = (s, img) => {const k = Math.min(PH / img.width, PH / img.height), w = img.width * k, h = img.height * k;   // 透明底正式图：浅底上整张放下
    q.fillStyle = look.photoBg || '#f6eedd'; q.fillRect(s.x, s.y, PH, PH); q.drawImage(img, s.x + (PH - w) / 2, s.y + (PH - h) / 2, w, h); frame(s);};
  for (const s of slots) {const t = thumbs[s.o.id]; if (t) cover(s, t); else {q.fillStyle = s.o.r0 || s.o.r || '#888'; q.fillRect(s.x, s.y, PH, PH); frame(s);}}
  const mat = KT.texM(cv, .85), tex = mat.map;
  F.pl(0, D - .07, Math.min(6.4, 2 * hw - 1.2), 1.8, 2.25, mat, PI);
  F.b(0, D - .03, Math.min(6.6, 2 * hw - 1.0), 2.0, .04, 1.25, M(look.board || '#3a2418', {emissiveIntensity: .1}));
  const byUrl = new Map(slots.map(s => [menuUrl(shop, s.o.id), s]));
  const put = (u, im) => {contain(byUrl.get(u), im); tex.needsUpdate = true;}, urls = [...byUrl.keys()].filter(Boolean);
  for (const u of urls.filter(u => u.includes('/minigame/'))) loadImg(u).then(im => im && put(u, im));   // 现成插画：直接取
  probeLoad(urls.filter(u => !u.includes('/minigame/')), put);                                             // GPT 的图：探到了才取
  return {slots, urls: [...byUrl.keys()].filter(Boolean)};
}

// 墙上竖版海报位：先画 fallback（canvas），正式图（如 ui/menu/yaki_poster_1.webp）到了就换；urls 按顺序对应 slots
export function posterSlots(H, KT, F, slots, urls) {
  const mats = slots.map(({u, v, y, w = .78, h = 1.04, ry, fb, cap}) => {const cv = H.cvs(384, 512, () => {}), q = cv.getContext('2d');
    q.fillStyle = '#1c120c'; q.fillRect(0, 0, 384, 512); if (fb) {const k = Math.max(384 / fb.width, 440 / fb.height); q.drawImage(fb, (384 - fb.width * k) / 2, 0, fb.width * k, fb.height * k);}
    if (cap) {q.fillStyle = 'rgba(0,0,0,.55)'; q.fillRect(0, 440, 384, 72); q.fillStyle = '#f4c66a'; q.textAlign = 'center'; H.fit(q, cap, 340, 40, 192, 490);}
    const m = KT.texM(cv, .7), nx = Math.sin(ry), nz = Math.cos(ry), side = Math.abs(nx) > .5; F.pl(u, v, w, h, y, m, ry);
    F.b(u - nx * .02, v - nz * .02, side ? .03 : w + .06, h + .06, side ? w + .06 : .03, y - h / 2 - .03, KT.M('#2b1a10'));   // 画 + 后面一圈木框
    return {q, m};});
  probeLoad(urls, (url, im) => {const t = mats[urls.indexOf(url)]; if (!t) return; const k = Math.max(384 / im.width, 512 / im.height); t.q.drawImage(im, (384 - im.width * k) / 2, (512 - im.height * k) / 2, im.width * k, im.height * k); t.m.map.needsUpdate = true;});
}

// 一组菜的现画小图（菜单墙用）
export function thumbsOf(T, KT, cvs, items, kindOf) {const out = {}; for (const o of items) {try {out[o.id] = dishThumb(T, KT, dishOf(T, KT, cvs, o, kindOf(o)));} catch (e) {}} return out;}
