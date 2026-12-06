// ---------- 夜空表演观赏点（地编 2026-12-05，总策划第三期第 5 节：烟花、无人机灯光秀）----------
// 两处：海上世界岸边看烟花（广场和游艇码头之间，木栈道后面）、鹭江边看无人机秀（鹭江宾馆西边的滨海步道，对着鹭江和鼓浪屿）。
// 每处：岸上一片铺地，靠海留 6 米站着看的空地，后面 4 级宽台阶（能坐能站，面朝海），两边长椅、路灯；鹭江那处岸边加栏杆。
// 只做场地：表演本身（烟花、无人机）归夜空表演那边，照 show（表演中心）和 cam（镜头）放。
// 对外：ctx.places.seaworld.fireworksView、ctx.places.lujiang.droneView，都是 {n, seats, benches, stand: {x, z, y, r}, cam: {x, y, z, lx, ly, lz}, show: {x, y, z, w}, face}；ctx.places.showSpots 两处的列表
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export async function makeShowSpots(ctx) {
  const {THREE, scene, ground} = ctx, PI = Math.PI, y0 = 2;
  for (let n = 0; n < 200 && !(ctx.places && ctx.places.seaworld); n++) await new Promise(r => setTimeout(r, 500));
  const GR = {fix: [], lit: []};
  const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const SURF = [], BLK = [], ALL = [];

  // 一处观赏点：岸线上一点 C、朝海的方向 (ox, oz)；u 沿岸线
  function spot(key, name, C, ox, oz, opt) {
    const ol = Math.hypot(ox, oz); ox /= ol; oz /= ol; const ux = -oz, uz = ox;                 // u：沿岸
    const P = (a, d) => [C[0] + ux * a + ox * d, C[1] + uz * a + oz * d];                       // d > 0 往海里、< 0 往岸上
    const L = (x, z) => {const dx = x - C[0], dz = z - C[1]; return [dx * ux + dz * uz, dx * ox + dz * oz];};
    const RY = Math.atan2(ux, uz), add = (g, c, grp = 'fix') => GR[grp].push(col(g, c));
    const box = (a, d, w, len, y, h, c, grp) => {const g = new THREE.BoxGeometry(w, h, len); g.rotateY(RY); const [x, z] = P(a, d); g.translate(x, y + h / 2, z); add(g, c, grp);};   // len 沿 u、w 沿朝海方向
    const HL = opt.len / 2, D0 = -(opt.stand || 6), NR = 4, DEP = 1.1, RISE = .42, D1 = D0 - NR * DEP;
    // 铺地：岸边到台阶后 2 米
    box(0, (D1 - 2 + 0) / 2, -(D1 - 2), opt.len + 8, y0, .05, opt.pave || '#d9cdb6');
    // 台阶：第 k 级（0 最靠海）
    for (let k = 0; k < NR; k++) {const d = D0 - (k + .5) * DEP, h = (k + 1) * RISE; box(0, d, DEP + .01, opt.len, y0, h, k % 2 ? '#cfc6b4' : '#dcd4c4'); box(0, D0 - k * DEP - .05, .12, opt.len, y0 + h - .06, .08, '#b9ae98');}
    box(0, D1 - .2, .4, opt.len, y0, NR * RISE + .5, '#b9ae98');                                  // 后面矮墙
    SURF.push({key, L, f: (a, d) => Math.abs(a) <= HL && d <= D0 && d >= D1 ? y0 + Math.min(NR, Math.floor((D0 - d) / DEP) + 1) * RISE : null});
    BLK.push({L, f: (a, d, y) => Math.abs(a) <= HL + .3 && d < D1 + .1 && d > D1 - .45 && y < y0 + NR * RISE + .4});
    // 两头长椅（朝海）、台阶两头的扶手墙
    const benches = [];
    for (const sg of [-1, 1]) {box(sg * (HL + .2), (D0 + D1) / 2, -(D1 - D0), .3, y0, NR * RISE + .2, '#b9ae98'); BLK.push({L, f: (a, d, y) => Math.abs(a - sg * (HL + .2)) < .4 && d < D0 && d > D1 && y < y0 + 2});
      for (let k = 0; k < 2; k++) {const a = sg * (HL + 3.5 + k * 3.2), d = D0 + 1.5; box(a, d, .45, 1.8, y0 + .42, .08, '#a8774a'); box(a, d - .25, .08, 1.8, y0 + .5, .45, '#a8774a'); for (const e of [-.75, .75]) box(a + e, d, .4, .08, y0, .42, '#3d4246');
        const [x, z] = P(a, d); benches.push({x, z, y: y0, yaw: Math.atan2(ox, oz)});}}
    // 路灯（台阶两头后角）
    for (const sg of [-1, 1]) {const [x, z] = P(sg * (HL + 1), D1 - 1); const g = new THREE.CylinderGeometry(.09, .11, 4.2, 8); g.translate(x, y0 + 2.1, z); add(g, '#3d4246'); const s = new THREE.SphereGeometry(.28, 10, 6); s.translate(x, y0 + 4.3, z); add(s, '#fff4d6', 'lit');}
    // 岸边栏杆（没有的才加）
    if (opt.rail) {for (let a = -HL - 8; a <= HL + 8; a += 1.6) box(a, -.3, .08, .08, y0, 1.05, '#f2f2ee'); for (const h of [.55, 1.02]) box(0, -.3, .06, opt.len + 16, y0 + h, .05, '#f2f2ee'); BLK.push({L, f: (a, d, y) => Math.abs(a) <= HL + 8 && d > -.5 && d < -.1 && y < y0 + 1});}
    // 牌子
    SIGNS.push({P, a: 0, d: D1 - .42, y: y0 + NR * RISE + .55, w: 6, txt: opt.sign, RY, face: [ox, oz]});
    // 座位点：每级台阶每 1.2 米一个
    const seats = []; for (let k = 0; k < NR; k++) for (let a = -HL + .8; a <= HL - .8; a += 1.2) {const [x, z] = P(a, D0 - (k + .45) * DEP); seats.push({x, z, y: y0 + (k + 1) * RISE, yaw: Math.atan2(ox, oz)});}
    const [sx, sz] = P(0, D0 / 2), [cx, cz] = P(0, D1 + .6), [shx, shz] = P(opt.showA || 0, opt.dist);
    const out = {n: name, face: Math.atan2(ox, oz), seats, benches, stand: {x: sx, z: sz, y: y0, r: Math.min(HL, -D0 / 2 + 1)},
      cam: {x: cx, y: y0 + NR * RISE + 1.6, z: cz, lx: shx, ly: y0 + opt.h, lz: shz}, show: {x: shx, y: y0 + opt.h, z: shz, w: opt.w}};
    ALL.push(out);
    if (ctx.city && ctx.city.hideAt) for (let a = -HL; a <= HL; a += 8) ctx.city.hideAt(...P(a, (D1 - 2) / 2), 6);
    {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {const [a, d] = L(x, z); return (Math.abs(a) < HL + 12 && d < 2 && d > D1 - 4) || !!(prev && prev(x, z, sc));};}
    return out;
  }
  const SIGNS = [];

  // ---- ① 海上世界：广场和游艇码头之间（s ≈ 62），木栈道（9 米）后面 ----
  const sw = ctx.places.seaworld, F = sw.frame, SP = (s, t) => [F.O[0] + F.s[0] * s + F.t[0] * t, F.O[1] + F.s[1] * s + F.t[1] * t];
  let tc = 0; for (let t = 40; t > -80; t -= .5) if (ground(...SP(62, t)) < 1) {tc = t + .5; break;}
  const fw = spot('seaworld', '海上世界 · 看烟花', SP(62, tc), -F.t[0], -F.t[1], {len: 26, stand: 11, rail: false, sign: '看烟花', dist: 320, h: 130, w: 260});
  sw.fireworksView = fw;

  // ---- ② 鹭江边：鹭江宾馆西边的滨海步道，对着鹭江、鼓浪屿 ----
  // 从步道上的一点往四周找最近的海，岸线方向就是朝海方向
  const seed = [-2085, -1430]; let best = null;
  for (let k = 0; k < 32; k++) {const a = k / 32 * PI * 2, dx = Math.cos(a), dz = Math.sin(a); for (let d = 0; d < 120; d += 1) if (ground(seed[0] + dx * d, seed[1] + dz * d) < 1) {if (!best || d < best.d) best = {d, dx, dz}; break;}}
  let dv = null;
  if (best) {const C = [seed[0] + best.dx * (best.d - .5), seed[1] + best.dz * (best.d - .5)];
    dv = spot('lujiang', '鹭江边 · 看无人机秀', C, best.dx, best.dz, {len: 22, stand: 6, rail: true, sign: '看灯光秀', dist: 280, h: /[?&]olddroneshow(?:&|$)/.test(location.search) ? 90 : 180, w: 220});
    ctx.places = ctx.places || {}; ctx.places.lujiang = Object.assign(ctx.places.lujiang || {}, {droneView: dv});}

  // 鹭江那处站着看的空地里原有的树池（树已经不长了）：种上矮灌木
  if (dv && ctx.city && ctx.city.CK && ctx.city.fetchChunk) {const CH = ctx.W ? ctx.W.chunk : 256, cx = dv.stand.x, cz = dv.stand.z;
    for (let ci = Math.floor((cx - 30) / CH); ci <= Math.floor((cx + 30) / CH); ci++) for (let cj = Math.floor((cz - 30) / CH); cj <= Math.floor((cz + 30) / CH); cj++) {const c = ctx.city.CK.get(ci + ',' + cj); if (!c) continue;
      try {const d = await ctx.city.fetchChunk(c); for (const [x, z, ty] of d.t || []) if ((ty === 1 || ty === 3) && Math.hypot(x - cx, z - cz) < 22) {const g0 = ground(x, z);
        for (const [dx, dz, r] of [[0, 0, .55], [.35, .2, .4], [-.3, .25, .42], [.1, -.35, .38]]) {const g = new THREE.SphereGeometry(r, 8, 6); g.scale(1, .75, 1); g.translate(x + dx, g0 + .3 + r * .5, z + dz); GR.fix.push(col(g, '#4c8f3f'));}}} catch (e) {}}}
  // ---- 牌子 ----
  {const cw = 512, ch = 128, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch * SIGNS.length; const q = cv.getContext('2d');
    SIGNS.forEach((g, i) => {q.fillStyle = '#1d4f91'; q.fillRect(0, i * ch, cw, ch); q.fillStyle = '#fff'; q.font = 'bold 72px "Microsoft YaHei","SimHei",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(g.txt, cw / 2, i * ch + ch / 2 + 4);});
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const pos = [], uv = []; SIGNS.forEach((g, i) => {const v1 = 1 - i / SIGNS.length, v0 = v1 - 1 / SIGNS.length, h = g.w * ch / cw, W3 = (a, y) => {const [x, z] = g.P(a, g.d); return [x, y, z];};
      // 牌子挂在台阶后墙朝岸上那面（从路上走过来看得到）
      const a = W3(-g.w / 2, g.y), b = W3(g.w / 2, g.y), c = W3(g.w / 2, g.y + h), d = W3(-g.w / 2, g.y + h); pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);   // 朝岸上那面
      pos.push(...b, ...a, ...d, ...b, ...d, ...c); uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);});   // 朝海那面（单面材质，两面各读各的）
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'showspot_signs'; scene.add(me);
    (ctx.onTod = ctx.onTod || []).push(tt => {m.emissiveIntensity = .35 + .8 * (tt.night || 0);});}
  // ---- 合并、走、挡 ----
  {const mf = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85, side: THREE.DoubleSide}), ml = new THREE.MeshStandardMaterial({vertexColors: true, emissive: '#fff1cc', emissiveIntensity: 0}); mf.userData.noToy = ml.userData.noToy = true;
    for (const [k, m] of [['fix', mf], ['lit', ml]]) if (GR[k].length) {const me = new THREE.Mesh(mergeGeometries(GR[k]), m); me.name = 'showspot_' + k; me.castShadow = k === 'fix'; me.receiveShadow = true; scene.add(me);}
    (ctx.onTod = ctx.onTod || []).push(tt => {ml.emissiveIntensity = 1.4 * (tt.night || 0);});}
  ctx.surfaces.push((x, z) => {for (const s of SURF) {const [a, d] = s.L(x, z); if (Math.abs(a) > 60 || Math.abs(d) > 40) continue; const h = s.f(a, d); if (h != null) return h;} return null;});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const b of BLK) {const [a, d] = b.L(x, z); if (Math.abs(a) > 60 || Math.abs(d) > 40) continue; if (b.f(a, d, y)) return true;} return false;});
  ctx.places.showSpots = ALL;
  for (const s of ALL) if (ctx.spots && !ctx.spots.some(q => q.name === s.n)) ctx.spots.push({name: s.n, sub: '夜空表演观赏点', x: s.stand.x, z: s.stand.z, yaw: s.face});
  console.log(`观赏点：${ALL.map(s => s.n + ' 座位 ' + s.seats.length).join('；')}`);
  return ALL;
}
