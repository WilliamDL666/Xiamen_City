// ---------- 厦门市游泳馆（文园路 97 号，地编 2026-12-10，总策划：存着的问题第 9 条「游泳馆搬家」）----------
// 依据：外包任务书 27 资料（docs/外包/体育场馆实景/资料.md 第 117 行）+ OSM：
//   · 露天 50 米池 25 × 50 米、8 条泳道；标准跳水池一座、带 10 米跳台；另有 3 个 9 × 25 米训练池（2016 年改造后还有室内池、儿童池）
//   · OSM 大池 way 403660154「厦门游泳馆」（56 × 41 米）、东边训练池 way 403660155（34 × 25 米）；文园路从西南边过，一条小路从文园路通到大池西北角
// 以前（12-04）按卫星图猜、放进了体育中心东南的粉红屋顶长楼里——那栋现在还给城市（sportscenter.js 不再藏它）
// 地形：build_world 把两块池子当湖挖过（湖底 = 水位 − 1 米）：大池那块底在 3.4 米左右，训练池那块 0.6 米左右；
//   城市块里那两片湖水面已经去掉（data/c/-1_-7、0_-7），这里自己做池岸台子、池壁、池底、水面
// 局部坐标：frame(o, s 方向)，t = s 顺时针 90°（同 sportscenter.js）
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {loadProp, placeProp} from './sportprops.js?v=695';

// 大池：s 沿长边（朝南偏东），t 朝西偏南
const OA = [-99.19, -1680.0], UA = [.3094, .9510];
const DA = 5.0;                                                         // 池岸台子面（台子南边、东边比地面高 2～3 米，西边、南头靠着坡）
const DECKA = [[-30.5, 20], [27.5, 20], [27.5, -23], [-21.8, -23], [-21.8, -16.2], [-30.5, -13.4]];   // 东北角让开那栋 37 米的楼
const POOL = {s0: -25, s1: 25, t0: -8, t1: 17}, DIVE = {s0: -4, s1: 16, t0: -20.5, t1: -10.5};
const GATE = {t0: 11, t1: 17, n: 3};                                    // 北边入口台阶（小路从文园路过来）
// 训练池：s 沿长边（朝南），t 朝西
const OB = [-5.29, -1656.8], UB = [.1655, .9862];
const DB = 2.4;
const DECKB = [[-20.5, 15.5], [18.5, 15.5], [18.5, -12], [-20.5, -12]];
const TRAIN = [-16.5, -4.5, 7.5].map(s0 => ({s0, s1: s0 + 9, t0: -11, t1: 13.5}));
const HALL = {s0: -31, s1: -21, t0: -22, t1: 20, h: 8};                  // 训练池北边两层的馆（更衣、售票），替掉城市里压着池子的那栋 L 形楼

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

  // 城市里压着训练池的那栋 L 形楼（楼心 −13.6, −1671.5）藏掉
  if (ctx.city && ctx.city.hideAt) ctx.city.hideAt(-13.6, -1671.5, 3);

  // ===== 落脚面 =====
  const surfA = (x, z) => {if (Math.abs(x - OA[0]) > 45 || Math.abs(z - OA[1]) > 45) return null; const [s, t] = FA.L(x, z);
    if (inR(s, t, POOL) || inR(s, t, DIVE)) return WA - .25;
    if (pip(DECKA, s, t)) return DA;
    if (t > GATE.t0 && t < GATE.t1 && s < -30.5 && s > -30.5 - GATE.n) {const k = Math.floor((-30.5 - s) / 1); return DA - (k + 1) * rise;}
    return null;};
  const surfB = (x, z) => {if (Math.abs(x - OB[0]) > 40 || Math.abs(z - OB[1]) > 40) return null; const [s, t] = FB.L(x, z);
    for (const r of TRAIN) if (inR(s, t, r)) return WB - .25;
    return pip(DECKB, s, t) ? DB : null;};
  (ctx.surfaces = ctx.surfaces || []).push(surfA, surfB);
  // 挡人：大池台子四周的栏杆（北边入口那段不挡）、跳台塔、训练池的馆
  const RAIL = [];
  for (let i = 0; i < DECKA.length; i++) {const a = DECKA[i], b = DECKA[(i + 1) % DECKA.length];
    if (a[0] === -30.5 && b[0] === -30.5) {const lo = Math.min(a[1], b[1]), hi = Math.max(a[1], b[1]); RAIL.push([[-30.5, hi], [-30.5, GATE.t1]], [[-30.5, GATE.t0], [-30.5, lo]]);}
    else RAIL.push([a, b]);}
  const RAILW = RAIL.map(([a, b]) => [FA.P(a[0], a[1]), FA.P(b[0], b[1])]);
  const TOWER = {s: DIVE.s1 + 3.2, t: (DIVE.t0 + DIVE.t1) / 2, hs: 2, ht: 3.5, h: 10.6};
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (Math.abs(x - OA[0]) < 45 && Math.abs(z - OA[1]) < 45) {
      if (y > DA - 1.5 && y < DA + 1) for (const [p0, p1] of RAILW) if (segD(x, z, p0, p1) < .35) return true;
      const [s, t] = FA.L(x, z); if (Math.abs(s - TOWER.s) < TOWER.hs + .2 && Math.abs(t - TOWER.t) < TOWER.ht + .2 && y < DA + TOWER.h - .5) return true;}
    if (Math.abs(x - OB[0]) < 50 && Math.abs(z - OB[1]) < 50) {const [s, t] = FB.L(x, z); if (inR(s, t, HALL, .25) && y < DB + HALL.h - .5) return true;}
    return false;});
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {const [s, t] = FA.L(x, z), [s2, t2] = FB.L(x, z); return (Math.abs(s) < 36 && Math.abs(t) < 28 && (pip(DECKA, s, t) || (s < -30 && s > -35 && t > GATE.t0 - 2 && t < GATE.t1 + 2))) || (Math.abs(s2) < 40 && Math.abs(t2) < 30 && (pip(DECKB, s2, t2) || inR(s2, t2, HALL, 2))) || !!(prev && prev(x, z, sc));};}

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
    // 台子：面 + 侧面（往下 4 米埋进地里）
    const deck = (F, pts, holes, D, c) => {const W = pts.map(([s, t]) => F.P(s, t)); shape(W, holes, D, c); for (let i = 0; i < W.length; i++) quad2(W[i], W[(i + 1) % W.length], D - 4, D, '#cbc3b5');
      for (let i = 0; i < W.length; i++) {const a = W[i], b = W[(i + 1) % W.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); box(.32, .12, L, (a[0] + b[0]) / 2, D + .06, (a[1] + b[1]) / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), '#f2efe8');}};

    // ===================== 1. 大池：台子、50 米池、跳水池 =====================
    deck(FA, DECKA, [rect(FA, POOL), rect(FA, DIVE)], DA, '#e6dfd2');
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
      for (const [h, dt, len] of [[3, -2.5, 4], [5, 2.5, 5], [7.5, -1.5, 5.5], [10, 1.5, 6]]) {fbox(FA, TOWER.s - 2 - len / 2, TOWER.t + dt, 2.2, len, DA + h - .3, .3, '#f1eee8'); fbox(FA, TOWER.s - 2 - len + .05, TOWER.t + dt, 2.2, .1, DA + h, 1, '#cfd3d6');}
      for (const [h, t] of [[1, -18], [3, -13]]) {fbox(FA, DIVE.s0 - 1.5, t, .6, 1.2, DA, h, '#d8d8d4'); fbox(FA, DIVE.s0 + 1.8, t, .5, 4.8, DA + h, .08, '#2f6fb8');}}
    // 北头入口台阶 + 门牌
    for (let k = 0; k < GATE.n; k++) {const h = DA - (k + 1) * rise; fbox(FA, -30.5 - k - .5, (GATE.t0 + GATE.t1) / 2, GATE.t1 - GATE.t0, 1, h - 3, 3, '#d9d2c4');}
    {for (const t of [GATE.t0 - .4, GATE.t1 + .4]) fbox(FA, -30.7, t, .5, .5, DA, 4, '#2f6fb8');
      fbox(FA, -30.7, (GATE.t0 + GATE.t1) / 2, GATE.t1 - GATE.t0 + 1.4, .4, DA + 3.6, 1.1, '#1d6f93');
      const [x, z] = FA.P(-30.95, (GATE.t0 + GATE.t1) / 2); sign('厦门市游泳馆', '#0f6e8c', 6.6, 1, x, DA + 4.15, z, Math.atan2(-FA.sx, -FA.sz));}
    // 栏杆（入口那段空着）
    for (const [a, b] of RAILW) {const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(b[0] - a[0], b[1] - a[1]); box(.06, .06, L, (a[0] + b[0]) / 2, DA + 1.05, (a[1] + b[1]) / 2, ry, '#dfe5e8'); box(.04, .04, L, (a[0] + b[0]) / 2, DA + .55, (a[1] + b[1]) / 2, ry, '#dfe5e8');
      for (let d = 0; d <= L; d += 2.5) {const f = d / L; box(.07, 1.05, .07, a[0] + (b[0] - a[0]) * f, DA + .52, a[1] + (b[1] - a[1]) * f, 0, '#c9d1d6');}}
    // 救生员高椅、遮阳伞、躺椅
    for (const s of [-12, 8]) {fbox(FA, s, POOL.t0 - .9, .7, .7, DA, 1.9, '#f4f4f2'); fbox(FA, s, POOL.t0 - .9, .9, .9, DA + 1.9, .12, '#d63b2f'); fbox(FA, s, POOL.t0 - 1.3, .1, .9, DA + 2, .8, '#d63b2f');}
    for (const [s, t, c] of [[-17, -19, '#e85d4a'], [-11, -19, '#f2c14e'], [-17, -13.5, '#3d8fd1']]) {const [x, z] = FA.P(s, t); box(.08, 2.4, .08, x, DA + 1.2, z, 0, '#d8d8d4'); const g = new THREE.ConeGeometry(1.5, .6, 8); g.translate(x, DA + 2.5, z); push(g, c);
      for (const d of [-1.2, 1.2]) fbox(FA, s + .3, t + d, .65, 1.9, DA, .35, '#f6f3ea');}
    // 四角灯杆（夜里亮）
    {const T0 = TGT; for (const [s, t] of [[-29.5, 18.8], [26.5, 18.8], [26.5, -22], [-20.8, -22]]) {const [x, z] = FA.P(s, t); TGT = G; box(.22, 10, .22, x, DA + 5, z, 0, '#8a9399'); const g = new THREE.BoxGeometry(1.4, .5, .3); g.translate(x, DA + 10, z); GN.push(g);} TGT = T0;}

    // ===================== 2. 训练池（3 个 9 × 25 米）+ 北边的馆 =====================
    deck(FB, DECKB, TRAIN.map(r => rect(FB, r)), DB, '#e6dfd2');
    for (const r of TRAIN) {pool(FB, r, DB, FLB, '#5fb7d4', '#4aa7c9'); for (let k = 1; k < 4; k++) fbox(FB, r.s0 + 2.25 * k, (r.t0 + r.t1) / 2, 23, .2, FLB + .01, .01, '#1d4f7a');}
    {const {s0, s1, t0, t1, h} = HALL, sm = (s0 + s1) / 2, tm = (t0 + t1) / 2;
      fbox(FB, sm, tm, t1 - t0, s1 - s0, DB - 2, h + 2, '#f2efe8');
      for (const y of [DB + 1.2, DB + 5.2]) fbox(FB, sm, tm, t1 - t0 + .1, s1 - s0 + .1, y, 1.6, '#8ab8cf');   // 两层窗带
      fbox(FB, sm, tm, t1 - t0 + .6, s1 - s0 + .6, DB + h, .4, '#2f6fb8');
      const [x, z] = FB.P(s0 - .08, tm); sign('厦门市游泳馆', '#0f6e8c', 9, 1.4, x, DB + h - 1, z, Math.atan2(-FB.sx, -FB.sz));
      const [x2, z2] = FB.P(s1 + .08, tm - 6); sign('更衣室 · 训练池', '#1d4f91', 6, 1, x2, DB + 3.2, z2, Math.atan2(FB.sx, FB.sz));}

    // ===================== 3. 合并 =====================
    const m = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, side: THREE.DoubleSide}); m.userData.noToy = true;
    const me = new THREE.Mesh(mergeGeometries(G), m); me.name = 'xmsy'; me.receiveShadow = me.castShadow = true; scene.add(me); out.mesh = me;
    {const pos = GN.map(g => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g;});
      const lm = new THREE.MeshStandardMaterial({color: '#f6f3ea', emissive: '#fff4d6', emissiveIntensity: 0}); lm.userData.noToy = true; const lp = new THREE.Mesh(mergeGeometries(pos), lm); lp.name = 'xmsy_lamps'; scene.add(lp);
      (ctx.onTod = ctx.onTod || []).push(tt => {lm.emissiveIntensity = 1.6 * (tt.night || 0);});}
    // 水面（半透明，一个网格）
    {const wm = new THREE.MeshStandardMaterial({color: '#59c3e6', transparent: true, opacity: .62, roughness: .08, metalness: .1, emissive: '#0d5f86', emissiveIntensity: .25}); wm.userData.noToy = true;
      const gs = [...[POOL, DIVE].map(r => [FA, r, WA]), ...TRAIN.map(r => [FB, r, WB])].map(([F, r, y]) => {const g = new THREE.PlaneGeometry(r.s1 - r.s0, r.t1 - r.t0); g.rotateX(-PI / 2); g.rotateY(Math.atan2(F.sx, F.sz) - PI / 2); const [x, z] = F.P((r.s0 + r.s1) / 2, (r.t0 + r.t1) / 2); g.translate(x, y, z); return g;});
      const wme = new THREE.Mesh(mergeGeometries(gs), wm); wme.name = 'xmsy_water'; scene.add(wme);}
    placeProp(ctx, 'sport_lane_rope_25m', PROPS.rope, {shadow: false}); placeProp(ctx, 'sport_start_block', PROPS.block);
    {const [x, z] = FA.P(-36, (GATE.t0 + GATE.t1) / 2); ctx.spots && ctx.spots.push({name: '厦门市游泳馆', sub: '文园路 97 号 · 露天 50 米池 · 10 米跳台 · 训练池', x, z, yaw: Math.atan2(FA.sx, FA.sz)});}
    console.log('厦门市游泳馆：露天 50 米池 8 道、跳水池（10 米台）、训练池 3 个、北边的馆');
  }
}
