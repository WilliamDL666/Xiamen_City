// ---------- 厦门市游泳馆（文园路 97 号，地编 2026-12-10，总策划：存着的问题第 9 条「游泳馆搬家」）----------
// 依据：外包任务书 27 资料（docs/外包/体育场馆实景/资料.md 第 117 行）+ OSM：
//   · 露天 50 米池 25 × 50 米、8 条泳道；标准跳水池一座、带 10 米跳台；另有 3 个 9 × 25 米训练池（2016 年改造后还有室内池、儿童池）
//   · OSM 大池 way 403660154「厦门游泳馆」（56 × 41 米）、东边训练池 way 403660155（34 × 25 米）；文园路从西南边过，一条小路从文园路通到大池西北角
// 以前（12-04）按卫星图猜、放进了体育中心东南的粉红屋顶长楼里——那栋现在还给城市（sportscenter.js 不再藏它）
// 地形：build_world 把两块池子当湖挖过（湖底 = 水位 − 1 米）：大池那块底在 3.4 米左右，训练池那块 0.6 米左右；
//   城市块里那两片湖水面已经去掉（data/c/-1_-7、0_-7），这里自己做池岸台子、池壁、池底、水面
// 局部坐标：frame(o, s 方向)，t = s 顺时针 90°（同 sportscenter.js）
import {natatoriumTrim} from './finish_natatorium.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadProp, placeProp} from './sportprops.js?v=1012';
import {makeFolk} from './toyfolk.js?v=1012';

// 大池：s 沿长边（朝南偏东），t 朝西偏南
const OA = [-99.19, -1680.0], UA = [.3094, .9510];
const DA = 5.0;                                                         // 池岸台子面（台子南边、东边比地面高 2～3 米，西边、南头靠着坡）
const DECKA = [[-30.5, 20], [27.5, 20], [27.5, -23], [-21.8, -23], [-21.8, -16.2], [-30.5, -13.4]];   // 池边地砖；东北角让开那栋 37 米的楼
// 整块场地（12-10 总策划：池子四周原来是挖湖留下的灰土坡）：地砖外面一圈草坪铺到这里，同一个高度，外沿挡土墙 + 围栏，盖住挖过的坡
const SITEA = [[-30.5, 30], [36, 30], [36, -27], [-21.8, -27], [-21.8, -16.2], [-30.5, -13.4]];
const POOL = {s0: -25, s1: 25, t0: -8, t1: 17}, DIVE = {s0: -4, s1: 16, t0: -20.5, t1: -10.5};
const GATE = {t0: 11, t1: 17, n: 3};                                    // 北边入口台阶（小路从文园路过来）
// 训练池：s 沿长边（朝南），t 朝西
const OB = [-5.29, -1656.8], UB = [.1655, .9862];
const DB = 2.4;
const DECKB = [[-20.5, 15.5], [18.5, 15.5], [18.5, -12], [-20.5, -12]];
const SITEB = [[-21, 18], [21, 18], [21, -12.4], [-21, -12.4]];        // 北边挨着馆，另外三面围栏
const TRAIN = [-16.5, -4.5, 7.5].map(s0 => ({s0, s1: s0 + 9, t0: -11, t1: 13.5}));
const HALL = {s0: -31, s1: -21, t0: -22, t1: 20, h: 8, d0: -1, d1: 3};   // 训练池北边两层的馆（更衣、售票），替掉城市里压着池子的那栋 L 形楼；d0～d1 一楼穿堂（从育青路那边进训练池）

export async function makeSwimHall(ctx) {
  const {THREE} = ctx, PI = Math.PI;
  const frame = (o, sx, sz) => {const l = Math.hypot(sx, sz); sx /= l; sz /= l; const tx = -sz, tz = sx; return {o, sx, sz, tx, tz, P: (s, t) => [o[0] + sx * s + tx * t, o[1] + sz * s + tz * t], L: (x, z) => {const dx = x - o[0], dz = z - o[1]; return [dx * sx + dz * sz, dx * tx + dz * tz];}};};
  const FA = frame(OA, UA[0], UA[1]), FB = frame(OB, UB[0], UB[1]);
  const pip = (r, x, z) => {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
  const inR = (s, t, r, m = 0) => s > r.s0 - m && s < r.s1 + m && t > r.t0 - m && t < r.t1 + m;
  const segD = (x, z, p0, p1) => {const dx = p1[0] - p0[0], dz = p1[1] - p0[1], t = Math.max(0, Math.min(1, ((x - p0[0]) * dx + (z - p0[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p0[0] + dx * t - x, p0[1] + dz * t - z);};
  const WA = DA - .3, WB = DB - .3, FLA = 3.45, FLB = .65;               // 水面、池底
  const gE = (() => {const [x, z] = FA.P(-34, (GATE.t0 + GATE.t1) / 2); const g = ctx.ground(x, z); return Number.isFinite(g) ? Math.min(DA - .3, Math.max(g, DA - 2.4)) : DA - 1;})();
  const rise = (DA - gE) / GATE.n;

  // 场地外面一圈地面贴图画成草地（原来是「楼间空地」的灰色，挖湖留下的坡看着像工地），和西边、南边陵园那片坡地接上；main.js 随后 refreshPlazas
  {const ring = (F, s0, s1, t0, t1) => [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].map(([s, t]) => F.P(s, t));
    if (ctx.plazas) for (const r of [ring(FA, -30.5, 46, -34, 42), ring(FB, -21, 30, -14, 26)]) {const xs = r.map(q => q[0]), zs = r.map(q => q[1]); ctx.plazas.push({rings: [r], ch: 'grass', clear: false, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]});}}
  // 城市里压着训练池的那栋 L 形楼（楼心 −13.6, −1671.5）藏掉
  if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(-13.6, -1671.5, 3);

  // ===== 落脚面 =====
  const surfA = (x, z) => {if (Math.abs(x - OA[0]) > 45 || Math.abs(z - OA[1]) > 45) return null; const [s, t] = FA.L(x, z);
    if (inR(s, t, POOL) || inR(s, t, DIVE)) return WA - .25;
    if (pip(SITEA, s, t)) return DA;
    if (t > GATE.t0 && t < GATE.t1 && s < -30.5 && s > -30.5 - GATE.n) {const k = Math.floor((-30.5 - s) / 1); return DA - (k + 1) * rise;}
    return null;};
  const surfB = (x, z) => {if (Math.abs(x - OB[0]) > 40 || Math.abs(z - OB[1]) > 40) return null; const [s, t] = FB.L(x, z);
    for (const r of TRAIN) if (inR(s, t, r)) return WB - .25;
    if (s > HALL.s0 - .5 && s < HALL.s1 && t > HALL.d0 && t < HALL.d1) return DB;   // 穿堂
    return pip(SITEB, s, t) ? DB : null;};
  (ctx.surfaces = ctx.surfaces || []).push(surfA, surfB);
  // 挡人：两块场地外沿的围栏（大池北边入口那段不挡；训练池北边是馆）、跳台塔、训练池的馆（一楼穿堂不挡）
  const RAIL = [];
  for (let i = 0; i < SITEA.length; i++) {const a = SITEA[i], b = SITEA[(i + 1) % SITEA.length];
    if (a[0] === -30.5 && b[0] === -30.5) {const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); RAIL.push([[-30.5, hi], [-30.5, GATE.t1]], [[-30.5, GATE.t0], [-30.5, lo]]);}
    else RAIL.push([a, b]);}
  // 西边、南头靠着坡：坡比台子高的地方，沿场地外沿起一道挡土墙（墙顶 = 外面 0.6 米处的地面 + 0.2），围栏立在墙顶上。按 2.5 米一段
  const RAILW = [];
  for (const [a, b] of RAIL) {const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.5)), ns = (b[1] - a[1]) / L, nt = -(b[0] - a[0]) / L;
    const sg = pip(SITEA, (a[0] + b[0]) / 2 + ns * .6, (a[1] + b[1]) / 2 + nt * .6) ? -1 : 1;   // 朝外的法向
    for (let k = 0; k < n; k++) {const f0 = k / n, f1 = (k + 1) / n, ps = a[0] + (b[0] - a[0]) * (f0 + f1) / 2, pt = a[1] + (b[1] - a[1]) * (f0 + f1) / 2;
      let top = DA; for (const f of [f0, (f0 + f1) / 2, f1]) {const [x, z] = FA.P(a[0] + (b[0] - a[0]) * f + sg * ns * .6, a[1] + (b[1] - a[1]) * f + sg * nt * .6), g = ctx.ground(x, z); if (Number.isFinite(g) && g + .2 > top) top = g + .2;}
      RAILW.push([FA.P(a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0), FA.P(a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1), top]);}}
  // 场地里比台子高的坡：地形着色器挖掉（city.js terrainHoles，两块矩形），走路也不算那层看不见的地（main.js groundHoles，16 米一块）
  {const TH = ctx.terrainHoles, GH = ctx.groundHoles = ctx.groundHoles || [];
    for (const [s0, s1, t0, t1] of [[-21.8, 36, -27, 30], [-30.5, -21.8, -13.4, 30]]) {const [cx, cz] = FA.P((s0 + s1) / 2, (t0 + t1) / 2);
      if (TH && TH.n.value < TH.A.value.length) {TH.A.value[TH.n.value].set(cx, cz, FA.sx, FA.sz); TH.B.value[TH.n.value].set((t1 - t0) / 2, (s1 - s0) / 2, 0, 0); TH.n.value++;}
      const ns = Math.ceil((s1 - s0) / 16), nt = Math.ceil((t1 - t0) / 16), ds = (s1 - s0) / ns, dt = (t1 - t0) / nt;
      for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) {const [x, z] = FA.P(s0 + ds * (i + .5), t0 + dt * (j + .5)); GH.push({x, z, c: FA.sz, s: FA.sx, hw: dt / 2, hl: ds / 2});}}}
  const RAILB = [[[-21, 18], [21, 18]], [[21, 18], [21, -12.4]], [[21, -12.4], [-21, -12.4]]], RAILBW = RAILB.map(([a, b]) => [FB.P(a[0], a[1]), FB.P(b[0], b[1])]);
  const TOWER = {s: DIVE.s1 + 3.2, t: (DIVE.t0 + DIVE.t1) / 2, hs: 2, ht: 3.5, h: 10.6};
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (Math.abs(x - OA[0]) < 45 && Math.abs(z - OA[1]) < 45) {
      if (y > DA - 1.5) for (const [p0, p1, top] of RAILW) if (y < top + 1.2 && segD(x, z, p0, p1) < .35) return true;
      const [s, t] = FA.L(x, z); if (Math.abs(s - TOWER.s) < TOWER.hs + .2 && Math.abs(t - TOWER.t) < TOWER.ht + .2 && y < DA + TOWER.h - .5) return true;}
    if (Math.abs(x - OB[0]) < 50 && Math.abs(z - OB[1]) < 50) {const [s, t] = FB.L(x, z); if (inR(s, t, HALL, .25) && !(t > HALL.d0 + .3 && t < HALL.d1 - .3) && y < DB + HALL.h - .5) return true;
      if (y > DB - 1.5 && y < DB + 1.2) for (const [p0, p1] of RAILBW) if (segD(x, z, p0, p1) < .35) return true;}
    return false;});
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {const [s, t] = FA.L(x, z), [s2, t2] = FB.L(x, z); return (Math.abs(s) < 42 && Math.abs(t) < 36 && (pip(SITEA, s, t) || (s < -30 && s > -35 && t > GATE.t0 - 2 && t < GATE.t1 + 2))) || (Math.abs(s2) < 40 && Math.abs(t2) < 30 && (pip(SITEB, s2, t2) || inR(s2, t2, HALL, 2))) || !!(prev && prev(x, z, sc));};}

  // ===== 给玩法登记：50 米池 8 道，出发台在北头（s0），往南游 =====
  const LANES = []; for (let k = 0; k < 8; k++) {const t = POOL.t0 + 2.5 + 2.5 * (k + .5), a = FA.P(POOL.s1, t), b = FA.P(POOL.s0, t); LANES.push({x0: a[0], z0: a[1], x1: b[0], z1: b[1]});}
  ctx.sports = ctx.sports || {};
  ctx.sports.pool = {id: 'xmsy', n: '厦门市游泳馆', y: WA, len: 50, laneW: 2.5, lanes: LANES, deck: DA};
  const out = {FA, FB, DA, DB, surfA, surfB};
  ctx.swimHall = out;
  build().catch(e => console.error('游泳馆', e));
  return out;

  async function build() {
    const [hr, hb] = await Promise.all(['sport_lane_rope_25m', 'sport_start_block'].map(n => loadProp(ctx, n)));
    const PROPS = {rope: [], block: []};
    const scene = ctx.scene, G = [], GN = [];
    const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (!g.attributes.normal) g.computeVertexNormals(); const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
    let TGT = G; const push = (g, c) => TGT.push(col(g, c));
    const shape = (pts, holes, y, c) => {const V2 = ([x, z]) => new THREE.Vector2(x, -z), sh = new THREE.Shape(pts.map(V2)); for (const h of holes || []) sh.holes.push(new THREE.Path(h.map(V2))); const g = new THREE.ShapeGeometry(sh); g.rotateX(-PI / 2); g.translate(0, y, 0); push(g, c);};
    const quad2 = (a, b, y0, y1, c) => {const arr = [a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); push(g, c);};
    const box = (w, h, d, x, y, z, ry, c) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); push(g, c);};
    const fbox = (F, s, t, w, d, y, h, c) => {const [x, z] = F.P(s, t); box(w, h, d, x, y + h / 2, z, Math.atan2(F.sx, F.sz), c);};   // w 沿 t、d 沿 s
    const rect = (F, r) => [F.P(r.s0, r.t0), F.P(r.s1, r.t0), F.P(r.s1, r.t1), F.P(r.s0, r.t1)];
    const cvs = (w, h) => {const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')];};
    const texOf = c => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
    const sign = (txt, bg, w, h, x, y, z, ry) => {const [c, q] = cvs(512, Math.round(512 * h / w)); q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height); q.fillStyle = '#ffffff'; q.font = `bold ${Math.round(c.height * .62)}px "Microsoft YaHei",sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 256, c.height * .53);
      const m = new THREE.MeshStandardMaterial({map: texOf(c), roughness: .6, emissive: '#ffffff', emissiveMap: texOf(c), emissiveIntensity: .25}); m.userData.noToy = true; const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(x, y, z); me.rotation.y = ry; me.name = 'xmsy_sign'; scene.add(me); return me;};
    // 一个池子：池壁（台子面到池底）、池底、泳道线
    const pool = (F, r, D, FL, c1, c2) => {const c = rect(F, r); for (let i = 0; i < 4; i++) quad2(c[i], c[(i + 1) % 4], FL, D, c1); shape(c, null, FL, c2);};
    // 场地：地砖（池子挖洞）+ 外圈草坪（地砖挖洞），外沿挡土墙往下 6 米埋进地里、压顶；地砖和草坪之间一道路缘
    const site = (F, deckPts, sitePts, holes, D) => {const Wd = deckPts.map(([s, t]) => F.P(s, t)), Ws = sitePts.map(([s, t]) => F.P(s, t));
      shape(Wd, holes, D, '#e6dfd2'); shape(Ws, [Wd], D - .02, '#78ad5a');
      for (let i = 0; i < Ws.length; i++) {const a = Ws[i], b = Ws[(i + 1) % Ws.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); quad2(a, b, D - 6, D - .02, '#b5ab98'); box(.45, .22, L + .45, (a[0] + b[0]) / 2, D + .03, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), '#d9d2c4');}
      for (let i = 0; i < Wd.length; i++) {const a = Wd[i], b = Wd[(i + 1) % Wd.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); box(.25, .1, L, (a[0] + b[0]) / 2, D + .03, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), '#f2efe8');}};
    // 围栏：墨绿铁艺，立柱 2.5 米一根、上下横杆、竖条 0.5 米一根，高 1.6 米
    const fence = (a, b, D) => {const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      for (const y of [D + .2, D + 1.5]) box(.05, .06, L, mx, y, mz, ry, '#2f5a4c');
      for (let d = 0; d <= L + .01; d += .5) {const f = d / L, post = Math.abs(d / 2.5 - Math.round(d / 2.5)) < .01; box(post ? .1 : .035, post ? 1.7 : 1.5, post ? .1 : .035, a[0] + (b[0] - a[0]) * f, D + (post ? .85 : .8), a[1] + (b[1] - a[1]) * f, ry, '#2f5a4c');}};
    const tree = (x, z, y, h) => {box(.2, h * .45, .2, x, y + h * .22, z, 0, '#7a5a3c'); const g = new THREE.ConeGeometry(h * .28, h * .7, 7); g.translate(x, y + h * .62, z); push(g, '#3f7f3a');};
    const umbrella = (F, s, t, c, D) => {const [x, z] = F.P(s, t); box(.08, 2.4, .08, x, D + 1.2, z, 0, '#d8d8d4'); const g = new THREE.ConeGeometry(1.5, .6, 8); g.translate(x, D + 2.5, z); push(g, c);
      for (const d of [-1.2, 1.2]) {fbox(F, s + .3, t + d, .65, 1.9, D, .3, '#f6f3ea'); fbox(F, s - .5, t + d, .65, .5, D + .3, .35, '#f6f3ea');}};

    // ===================== 1. 大池：场地、50 米池、跳水池 =====================
    site(FA, DECKA, SITEA, [rect(FA, POOL), rect(FA, DIVE)], DA);
    pool(FA, POOL, DA, FLA, '#5fb7d4', '#4aa7c9'); pool(FA, DIVE, DA, FLA, '#3f93bd', '#2c7aa6');
    for (let k = 0; k < 8; k++) {const t = POOL.t0 + 2.5 + 2.5 * (k + .5); fbox(FA, 0, t, .25, 46, FLA + .01, .01, '#1d4f7a'); for (const s of [POOL.s0 + 2, POOL.s1 - 2]) fbox(FA, s, t, 1, .25, FLA + .01, .01, '#1d4f7a');}
    const rRy = Math.atan2(-FA.sz, FA.sx);
    if (hr) for (let k = 0; k <= 8; k++) {const t = POOL.t0 + 2.5 + 2.5 * k, [x0, z0] = FA.P(POOL.s0, t), [x1, z1] = FA.P(POOL.s1, t); PROPS.rope.push({x: x0, y: WA, z: z0, ry: rRy}, {x: x1, y: WA, z: z1, ry: rRy + PI});}
    else for (let k = 0; k <= 8; k++) {const t = POOL.t0 + 2.5 + 2.5 * k; for (let s = POOL.s0 + .3; s < POOL.s1; s += .6) {const d = Math.min(s - POOL.s0, POOL.s1 - s), c = d < 5 ? '#d63b2f' : (Math.floor(s / .6) % 2 ? '#f3f3f0' : '#2f6fb8'); const [x, z] = FA.P(s, t), g = new THREE.SphereGeometry(.1, 5, 3); g.translate(x, WA + .02, z); push(g, c);}}
    // 出发台（北头 s0）
    if (hb) for (let k = 0; k < 8; k++) {const [x, z] = FA.P(POOL.s0, POOL.t0 + 2.5 + 2.5 * (k + .5)); PROPS.block.push({x, y: DA, z, ry: Math.atan2(FA.sx, FA.sz)});}
    else for (let k = 0; k < 8; k++) {const t = POOL.t0 + 2.5 + 2.5 * (k + .5); fbox(FA, POOL.s0 - .4, t, .55, .7, DA, .7, '#f4f4f2'); fbox(FA, POOL.s0 - .4, t, .58, .73, DA + .7, .08, k % 2 ? '#2f6fb8' : '#d63b2f');}
    // 跳台塔（跳水池南头）：3 / 5 / 7.5 / 10 米台；北头 1 米、3 米跳板
    {fbox(FA, TOWER.s, TOWER.t, 2 * TOWER.ht, 2 * TOWER.hs, DA, TOWER.h, '#e8e5de');
      for (const [h, dt, len] of [[3, -2.5, 4], [5, 2.5, 5], [7.5, -1.5, 5.5], [10, 1.5, 6]]) {fbox(FA, TOWER.s - 2 - len / 2, TOWER.t + dt, 2.2, len, DA + h - .3, .3, '#f1eee8'); if(!crafted)fbox(FA, TOWER.s - 2 - len + .05, TOWER.t + dt, 2.2, .1, DA + h, 1, '#cfd3d6');}
      for (const [h, t] of [[1, -18], [3, -13]]) {fbox(FA, DIVE.s0 - 1.5, t, .6, 1.2, DA, h, '#d8d8d4'); fbox(FA, DIVE.s0 + 1.8, t, .5, 4.8, DA + h, .08, '#2f6fb8');}}
    // 北头入口台阶 + 门牌
    for (let k = 0; k < GATE.n; k++) {const h = DA - (k + 1) * rise; fbox(FA, -30.5 - k - .5, (GATE.t0 + GATE.t1) / 2, GATE.t1 - GATE.t0, 1, h - 3, 3, '#d9d2c4');}
    {for (const t of [GATE.t0 - .4, GATE.t1 + .4]) fbox(FA, -30.7, t, .5, .5, DA, 4, '#2f6fb8');
      fbox(FA, -30.7, (GATE.t0 + GATE.t1) / 2, GATE.t1 - GATE.t0 + 1.4, .4, DA + 3.6, 1.1, '#1d6f93');
      const [x, z] = FA.P(-30.95, (GATE.t0 + GATE.t1) / 2); sign('厦门市游泳馆', '#0f6e8c', 6.6, 1, x, DA + 4.15, z, Math.atan2(-FA.sx, -FA.sz));}
    // 围栏（入口那段空着）、靠西边和南头的绿篱、几棵树
    for (const [a, b, top] of RAILW) {if (top > DA + .05) quad2(a, b, DA - .02, top, '#b5ab98'); fence(a, b, top);}
    fbox(FA, 3, 28.9, .9, 63, DA, .9, '#4f8a3f'); fbox(FA, 35.1, 1.5, 54, .9, DA, .9, '#4f8a3f');
    for (const s of [-24, -8, 8, 24]) {const [x, z] = FA.P(s, 27.2); tree(x, z, DA, 4.5);}
    for (const t of [-22, -10]) {const [x, z] = FA.P(32, t); tree(x, z, DA, 4.5);}
    // 遮阳伞 + 躺椅：东北角一组、西边草坪一排
    for (const [s, t, c] of [[-17, -19, '#e85d4a'], [-11, -19, '#f2c14e'], [-17, -13.5, '#3d8fd1'], [-18, 24, '#3d8fd1'], [-6, 24, '#e85d4a'], [6, 24, '#f2c14e'], [18, 24, '#3d8fd1']]) umbrella(FA, s, t, c, DA);
    // 救生员高椅、遮阳伞、躺椅
    for (const s of [-12, 8]) {fbox(FA, s, POOL.t0 - .9, .7, .7, DA, 1.9, '#f4f4f2'); fbox(FA, s, POOL.t0 - .9, .9, .9, DA + 1.9, .12, '#d63b2f'); fbox(FA, s, POOL.t0 - 1.3, .1, .9, DA + 2, .8, '#d63b2f');}
    // 四角灯杆（夜里亮）
    {const T0 = TGT; for (const [s, t] of [[-29.5, 18.8], [26.5, 18.8], [26.5, -22], [-20.8, -22]]) {const [x, z] = FA.P(s, t); TGT = G; box(.22, 10, .22, x, DA + 5, z, 0, '#8a9399'); const g = new THREE.BoxGeometry(1.4, .5, .3); g.translate(x, DA + 10, z); GN.push(g);} TGT = T0;}


    // ===================== 2. 训练池（3 个 9 × 25 米）+ 北边的馆 =====================
    site(FB, DECKB, SITEB, TRAIN.map(r => rect(FB, r)), DB);
    for (const r of TRAIN) {pool(FB, r, DB, FLB, '#5fb7d4', '#4aa7c9'); for (let k = 1; k < 4; k++) fbox(FB, r.s0 + 2.25 * k, (r.t0 + r.t1) / 2, 23, .2, FLB + .01, .01, '#1d4f7a');}
    for (const [a, b] of RAILBW) fence(a, b, DB);
    for (const [s, c] of [[-10, '#e85d4a'], [2, '#f2c14e'], [14, '#3d8fd1']]) umbrella(FB, s, 16.4, c, DB);
    {const {s0, s1, t0, t1, h, d0, d1} = HALL, sm = (s0 + s1) / 2;
      for (const [a, b] of [[t0, d0], [d1, t1]]) {const tm = (a + b) / 2, w = b - a;   // 一楼穿堂两边的两段楼
        fbox(FB, sm, tm, w, s1 - s0, DB - 2, h + 2, '#f2efe8'); for (const y of [DB + 1.2, DB + 5.2]) fbox(FB, sm, tm, w + .1, s1 - s0 + .1, y, 1.6, '#8ab8cf');}
      fbox(FB, sm, (d0 + d1) / 2, d1 - d0 + .2, s1 - s0, DB + 3.6, h - 3.6, '#f2efe8'); fbox(FB, sm, (d0 + d1) / 2, d1 - d0 + .3, s1 - s0 + .1, DB + 5.2, 1.6, '#8ab8cf');   // 穿堂上面二楼连着
      fbox(FB, sm, (d0 + d1) / 2, d1 - d0, s1 - s0 + 1, DB - .3, .3, '#d9d2c4');                                       // 穿堂地面
      fbox(FB, sm, (t0 + t1) / 2, t1 - t0 + .6, s1 - s0 + .6, DB + h, .4, '#2f6fb8');
      const [x, z] = FB.P(s0 - .08, (t0 + t1) / 2 - 9); sign('厦门市游泳馆', '#0f6e8c', 9, 1.4, x, DB + h - 1, z, Math.atan2(-FB.sx, -FB.sz));
      const [x2, z2] = FB.P(s1 + .08, t0 + 6); sign('更衣室 · 训练池', '#1d4f91', 6, 1, x2, DB + 3.2, z2, Math.atan2(FB.sx, FB.sz));}

    // ===================== 3. 合并 =====================
    const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, side: THREE.DoubleSide}); m.userData.noToy = true;
    const me = new THREE.Mesh(mergeGeometries(G), m); me.name = 'xmsy'; me.receiveShadow = me.castShadow = true; scene.add(me); out.mesh = me;
  natatoriumTrim(me,FA,FB,DA,DB,TOWER)
    {const pos = GN.map(g => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g;});
      const lm = new THREE.MeshStandardMaterial({color: '#f6f3ea', emissive: '#fff4d6', emissiveIntensity: 0}); lm.userData.noToy = true; const lp = new THREE.Mesh(mergeGeometries(pos), lm); lp.name = 'xmsy_lamps'; scene.add(lp);
      (ctx.onTod = ctx.onTod || []).push(tt => {lm.emissiveIntensity = 1.6 * (tt.night || 0);});}
    // 水面（半透明，一个网格）
    {const wm = new THREE.MeshStandardMaterial({color: '#59c3e6', transparent: true, opacity: .62, roughness: .08, metalness: .1, emissive: '#0d5f86', emissiveIntensity: .25}); wm.userData.noToy = true;
      const gs = [...[POOL, DIVE].map(r => [FA, r, WA]), ...TRAIN.map(r => [FB, r, WB])].map(([F, r, y]) => {const g = new THREE.PlaneGeometry(r.s1 - r.s0, r.t1 - r.t0); g.rotateX(-PI / 2); g.rotateY(Math.atan2(F.sx, F.sz) - PI / 2); const [x, z] = F.P((r.s0 + r.s1) / 2, (r.t0 + r.t1) / 2); g.translate(x, y, z); return g;});
      const wme = new THREE.Mesh(mergeGeometries(gs), wm); wme.name = 'xmsy_water'; scene.add(wme);}
    // ===================== 4. 人：高椅上的救生员、50 米池里游的、躺椅上的、训练池里泡着的（6:00–21:00）=====================
    const FK = makeFolk(THREE), yawOf = (F, ds, dt) => Math.atan2(F.sx * ds + F.tx * dt, F.sz * ds + F.tz * dt);
    const sitters = [];
    for (const [i, s] of [[0, -12], [1, 8]]) {const [x, z] = FA.P(s, POOL.t0 - .95); sitters.push({x, y: DA + 1.6, z, ry: yawOf(FA, 0, 1), v: 5 + i * 6});}
    for (const [i, [s, t]] of [[-6, 22.8], [6, 25.2], [-17, -20.2], [-11, -17.8]].entries()) {const [x, z] = FA.P(s - .1, t); sitters.push({x, y: DA - .12, z, ry: yawOf(FA, 1, 0), v: 9 + i * 4});}
    const SC = FK.crowd(scene, sitters, 'sit');
    const standers = [[-14, 2], [-11.5, 7], [-2, -3], [10, 9], [12, -4]].map(([s, t], i) => {const [x, z] = FB.P(s, t); return {x, y: WB - 1.15, z, ry: i * 1.9, v: 2 + i * 5};});
    const STC = FK.crowd(scene, standers, 'stand');
    const SW = [0, 2, 3, 5, 7].map((k, i) => {const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.rotation.x = PI / 2; g.name = 'xmsy_swimmer'; FK.crowd(g, [{x: 0, y: 0, z: 0, ry: 0, v: 21 + i * 4}], 'stand'); scene.add(g);
      return {g, t: POOL.t0 + 2.5 + 2.5 * (k + .5), ph: (i * .37) % 1 * 2, sp: .75 + i * .13};});
    const mday = () => {const c = ctx.game && ctx.game.clock ? ctx.game.clock() : null; return c == null ? 720 : ((c % 1440) + 1440) % 1440;};
    let tAll = 0, acc = 0, on = null;
    (ctx.onFrame = ctx.onFrame || []).push(dt => {
      dt = Math.min(dt || 0, .1); tAll += dt; acc -= dt; const cam = ctx.camera && ctx.camera.position; if (!cam || Math.abs(cam.x - OA[0]) > 600 || Math.abs(cam.z - OA[1]) > 600) return;
      if (acc <= 0) {acc = 1; const m = mday(), o = m >= 360 && m < 1260; if (o !== on) {on = o; for (const im of [...SC.ims, ...STC.ims]) im.visible = o; for (const w of SW) w.g.visible = o;}}
      if (!on) return;
      const Ls = POOL.s1 - POOL.s0 - 4;
      for (const w of SW) {const u = ((tAll * w.sp / Ls + w.ph) % 2 + 2) % 2, fwd = u < 1, s = fwd ? POOL.s0 + 2 + Ls * u : POOL.s1 - 2 - Ls * (u - 1), ds = fwd ? 1 : -1;
        const [x, z] = FA.P(s - ds * .85, w.t + Math.sin(tAll * 3 + w.ph * 5) * .08); w.g.position.set(x, WA - .18 + Math.sin(tAll * 4 + w.ph * 3) * .03, z); w.g.rotation.y = yawOf(FA, ds, 0);}
    });
    placeProp(ctx, 'sport_lane_rope_25m', PROPS.rope, {shadow: false}); placeProp(ctx, 'sport_start_block', PROPS.block);
    {const [x, z] = FA.P(-36, (GATE.t0 + GATE.t1) / 2); ctx.spots && ctx.spots.push({name: '厦门市游泳馆', sub: '文园路 97 号 · 露天 50 米池 · 10 米跳台 · 训练池', x, z, yaw: Math.atan2(FA.sx, FA.sz)});}
    console.log('厦门市游泳馆：露天 50 米池 8 道、跳水池（10 米台）、训练池 3 个、北边的馆');
  }
}
