// ---------- 四座新商场的露天停车场和地库口（地编 2026-12-23，总策划：停车位成片、接进出车道、地库口做外观 + 停进地库 / 取车）----------
// 数据：v2/data/mall_park.json（tools/v2/mall_parking.py 生成，生成时自查过：车位压没藏的楼 0、挡地库口 0、压人行道 0）
//   lots：铺地面多边形（车位 + 6 米行车道 + 进出车道 + 地库口外 7 × 18 米，已扣掉人行道、车道面、商场外壳）
//   stalls：[x, z, yaw]，和城市数据 pk 一样（yaw = rotation.y，车头 (sin, cos)，车头朝行车道），ctx.mallPark.stalls 给别的模块用
//   curbs：进出车道过人行道的那段 {a: 停车场那头, b: 路那头, w: 6}：放低路缘，人行道和盲道不断（盲道在低路缘上接着画）
//   garages：[x, z, 朝外 yaw, 宽]：地库口在外墙上，口外是坡道、道闸、限高架、余位屏
//   fee：[x, z, r] 收费范围（garage.js 的 parkFee 按 ctx.parkZones 收，下车或停进地库都收一次 ¥10，停车券照样抵）
// 玩法：开车停到地库口道闸前（10 米内、停稳）按 F「停进地库」→ 车收进地库，人到商场（磐基到 B1 下沉花园，另外三座暂时到正门口）；
//   回来走到地库口（或磐基 B1 花园）按 F「取车」→ 车从地库口开出来停在口外，人直接坐进去。叫车（3 键）或在别处开车，地库里那辆就算取走了。
// 不改城市车流车道数据；铺地离地 5 厘米、画线 6 厘米，polygonOffset 压在地形上面；占地里不长城市树、草丛、树丛，不立路灯街具。
export async function makeMallPark(ctx) {
  const {THREE: T, scene} = ctx, ground = ctx.ground || (() => 0);
  const D = await (await fetch('data/mall_park.json?v=1012')).json();
  const IDS = Object.keys(D);
  const pip = (x, z, P) => {let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) {const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1])) c = !c;} return c;};
  const segd = (x, z, a, b) => {const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);};
  const LOTS = []; for (const id of IDS) for (const P of [...D[id].lots, ...(D[id].plaza || []).map(q => Object.assign(q[0], {pl: 1})), ...(D[id].pave || []).map(q => Object.assign(q[0], {pl: 2}))]) {let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) {x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);} LOTS.push({P, b: [x0, x1, z0, z1], pl: P.pl});}   // pl：1 = 门前广场（不长树、不铺沥青）；2 = 地块铺装（只不长草丛，树和路灯照旧）
  const inLot = (x, z, m = 0, pave = false) => LOTS.some(({P, b, pl}) => {if (pl === 2 && !pave) return false; if (x < b[0] - m || x > b[1] + m || z < b[2] - m || z > b[3] + m) return false;
    if (pip(x, z, P)) return true; if (m <= 0) return false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (segd(x, z, P[j], P[i]) < m) return true; return false;});

  // ---- 1. 占地里不长树、草丛，不立路灯街具；已经画好的收掉（照 sm_site.js） ----
  {const pT = ctx.noTree; ctx.noTree = (x, z, sc = 1) => inLot(x, z, 1 + 2.6 * sc) || !!(pT && pT(x, z, sc));
    const pP = ctx.noProp; ctx.noProp = (x, z) => inLot(x, z, .8) || !!(pP && pP(x, z));
    const pM = ctx.mall4Clear; ctx.mall4Clear = (x, z) => inLot(x, z, 1, true) || !!(pM && pM(x, z));
    const m4 = new T.Matrix4(), zero = new T.Matrix4().makeScale(0, 0, 0), p = new T.Vector3(); let n = 0;
    scene.traverse(o => {if (!o.isInstancedMesh || !(o.userData.tree || o.userData.lamp)) return; let ch = false;
      for (let i = 0; i < o.count; i++) {o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (inLot(p.x, p.z, o.userData.tree ? 3.5 : .8)) {o.setMatrixAt(i, zero); ch = true; n++;}}
      if (ch) {o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere && o.computeBoundingSphere();}});
    const all = LOTS.filter(l => l.pl !== 2).map(l => l.b);
    for (const c of (ctx.city && ctx.city.chunks) || []) if (c.near && all.some(b => c.cx > b[0] - 300 && c.cx < b[1] + 300 && c.cz > b[2] - 300 && c.cz < b[3] + 300)) {
      for (const m of c.near) {scene.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose();} c.near = null;}
    if (n) console.log(`商场停车场：占地里藏掉城市树 / 路灯 ${n} 棵（根）`);}

  const group = new T.Group(); group.name = 'mall_park'; scene.add(group);
  const MS = p => {const m = new T.MeshStandardMaterial(p); m.userData.toy = true; return m;};
  // 地面贴片往前挪：只用固定量（units），不按斜率（factor）——按斜率挪，人眼高度斜着看时整片铺装会盖住 0.5 米高的花坛、座椅（12-23 第三轮查出来的）
  const off = k => ({polygonOffset: true, polygonOffsetFactor: k <= -3 ? -1 : 0, polygonOffsetUnits: k * 2});
  // 沥青贴图：深灰带细颗粒，4 米一张
  const [ca, ga] = ctx.cv(256, 256); ga.fillStyle = '#4b4e52'; ga.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {const v = 60 + Math.random() * 40 | 0; ga.fillStyle = `rgb(${v},${v + 2},${v + 5})`; ga.fillRect(Math.random() * 256, Math.random() * 256, 1.6, 1.6);}
  const tA = ctx.ctex(ca, true); tA.wrapS = tA.wrapT = T.RepeatWrapping;
  const asphalt = MS({map: tA, roughness: .95, metalness: 0, ...off(-2)});
  const paint = MS({color: '#f2f0e8', roughness: .8, ...off(-3)}), yellow = MS({color: '#e6b422', roughness: .8, ...off(-3)});
  const concrete = MS({color: '#a7a49d', roughness: .9}), dark = MS({color: '#2c2f33', roughness: .7}), black = MS({color: '#0d0e10', roughness: 1});
  const tac = MS({color: '#d9a92a', roughness: .85, ...off(-4)});

  // ---- 2. 铺地：多边形三角化，再把长边对半切到 ≤ 3 米，每个点贴地 +5 厘米 ----
  {const pos = [], uv = []; let lift = .05;   // 铺装（大片、地形起伏）抬到 +0.10，不然顶点之间的地形会鼓出来一块块
    const put = (a, b, c, d) => {if (d > 7) {pos.push(...[a, b, c].flatMap(([x, z]) => [x, surf(x, z) + lift, z])); uv.push(...[a, b, c].flatMap(([x, z]) => [x / 4, z / 4])); return;}
      const L = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1])), k = L.indexOf(Math.max(...L));
      if (L[k] <= 3) {put(a, b, c, 99); return;}
      const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      put(p, m, r, d + 1); put(m, q, r, d + 1);};
    // 12-23 第四轮：原来每个三角形各自对半切，相邻两块在公共边上一个切了一个没切，坡地上公共边两边高度对不上，斜着看是一道道细缝（露出底下的地）。
    //   改成按边切：所有长于 3 米的边在两边三角形里一起切，切完再贴地形，公共边上的点两边一样
    // 12-23 第四轮减面（总策划：四座共 23 万三角形太多）：不再一律切到 3 米，按地形切——三角形里每 1 米取一个点（2 米会漏掉坡顶的折线，地面从坡顶冒出来一道黑线），地形和三角面高差超过 3 厘米才切它的最长边；
    //   地形是 10 米一格的双线性插值，平地上几十米一块就够。公共边照旧两边一起切（不回细缝）。?oldpave 用原来的一律 3 米
    const OLDPAVE = /[?&]oldpave/.test(location.search), HK = new Map(), GV = new Map();
    // 地形网格面（city.js terrainGeoGen：近处 4 米一格，细化区 2 米；每格对角线从 (x0, z0+s) 连到 (x0+s, z0)）在坡顶折线上比 ground() 高，最多 0.3 米，
    //   铺装只贴 ground() 会被地形面从坡顶顶穿（斜看一道黑线）。铺装改贴两者里高的那个
    const gv = (x, z) => {const k = x + ',' + z; let h = GV.get(k); if (h === undefined) {h = ground(x, z); GV.set(k, h);} return h;};
    const meshH = (x, z, s) => {const x0 = Math.floor(x / s) * s, z0 = Math.floor(z / s) * s, fx = (x - x0) / s, fz = (z - z0) / s;
      if (fx + fz <= 1) {const h00 = gv(x0, z0); return h00 + (gv(x0 + s, z0) - h00) * fx + (gv(x0, z0 + s) - h00) * fz;}
      const h11 = gv(x0 + s, z0 + s); return h11 + (gv(x0, z0 + s) - h11) * (1 - fx) + (gv(x0 + s, z0) - h11) * (1 - fz);};
    const surf = OLDPAVE ? ground : (x, z) => Math.max(ground(x, z), meshH(x, z, 4), meshH(x, z, 2));
    ctx.mallSurf = surf;   // 门前小品的铺装也贴这个面（mall_front.js）
    const gh = p => {const k = p[0].toFixed(3) + ',' + p[1].toFixed(3); let h = HK.get(k); if (h === undefined) {h = surf(p[0], p[1]); HK.set(k, h);} return h;};
    const bad = t => {const [a, b, c] = t, L = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
      if (L > 60) return true; const n = Math.min(60, Math.ceil(L)), ha = gh(a), hb = gh(b), hc = gh(c);
      for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {const u = i / n, w = j / n, x = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w, z = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w;
        const e = surf(x, z) - (ha + (hb - ha) * u + (hc - ha) * w); if (e > .03 || e < -.08) return true;}   // 地面高出三角面 3 厘米（会从铺装里冒出来）才切；低于三角面只是铺装浮一点（上面看不出），放宽到 8 厘米
      return false;};
    const conform = tris => {const K = p => p[0].toFixed(3) + ',' + p[1].toFixed(3), E = (a, b) => {const x = K(a), y = K(b); return x < y ? x + '|' + y : y + '|' + x;};
      for (let pass = 0; pass < 24; pass++) {const mids = new Map(), mark = (a, b) => {const k = E(a, b); if (!mids.has(k)) mids.set(k, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);};
        if (OLDPAVE) {for (const t of tris) for (let e = 0; e < 3; e++) {const a = t[e], b = t[(e + 1) % 3]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 3) mark(a, b);}}
        else for (const t of tris) {if (Math.max(...t.map((p, e) => Math.hypot(p[0] - t[(e + 1) % 3][0], p[1] - t[(e + 1) % 3][1]))) <= .8 || !bad(t)) continue;
          let k = 0, best = -1; for (let e = 0; e < 3; e++) {const a = t[e], b = t[(e + 1) % 3], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (l > best) {best = l; k = e;}} mark(t[k], t[(k + 1) % 3]);}
        if (!mids.size) break;
        const out = [];
        for (const t of tris) {const m = [0, 1, 2].map(e => mids.get(E(t[e], t[(e + 1) % 3]))), n = m.filter(Boolean).length;
          if (!n) out.push(t);
          else if (n === 3) out.push([t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], [m[0], m[1], m[2]]);
          else if (n === 1) {const e = m.findIndex(Boolean), a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3]; out.push([a, m[e], c], [m[e], b, c]);}
          else {const e = m.findIndex(x => !x), a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], mbc = m[(e + 1) % 3], mca = m[(e + 2) % 3]; out.push([mca, mbc, c], [a, b, mbc], [a, mbc, mca]);}}
        tris = out;}
      return tris;};
    const mesh = (polys, mat, name) => {pos.length = uv.length = 0;
      for (const rs of polys) {const V = rs[0].map(([x, z]) => new T.Vector2(x, z)), H = rs.slice(1).map(h => h.map(([x, z]) => new T.Vector2(x, z)));
        if (T.ShapeUtils.isClockWise(V)) V.reverse(); for (const h of H) if (!T.ShapeUtils.isClockWise(h)) h.reverse(); const A = V.concat(...H);
        const tris = T.ShapeUtils.triangulateShape(V, H).map(([i, j, k]) => [[A[i].x, A[i].y], [A[k].x, A[k].y], [A[j].x, A[j].y]]);   // x-z 平面里逆时针 → 法线朝上要倒过来
        for (const [a, b, c] of conform(tris)) put(a, b, c, 99);}
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
      const m = new T.Mesh(g, mat); m.receiveShadow = true; m.name = name; group.add(m); return m;};
    mesh(LOTS.filter(l => !l.pl).map(l => [l.P]), asphalt, 'mall_park_lots');
    // 12-23 总策划：宝龙新址地面整片灰蓝没铺装 → 地块铺浅色石材（0.6 米方砖），正门外水幕广场铺大块浅色花岗岩 + 深色分格带
    const tile = (bg, jt, n, band) => {const [c, g] = ctx.cv(256, 256); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2500; i++) {const v = Math.random() * 18 - 9 | 0; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${v > 0 ? 255 : 0},${Math.abs(v) / 120})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);}
      g.strokeStyle = jt; g.lineWidth = 2; const s = 256 / n; for (let i = 0; i <= n; i++) {g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 256); g.moveTo(0, i * s); g.lineTo(256, i * s); g.stroke();}
      if (band) {g.fillStyle = band; g.fillRect(0, 0, 256, 10); g.fillRect(0, 0, 10, 256);}
      const t = ctx.ctex(c, true); t.wrapS = t.wrapT = T.RepeatWrapping; return t;};
    lift = .1;
    for (const id of IDS) {
      if (D[id].pave) mesh(D[id].pave, MS({map: /wanda|powerlong/.test(id) ? tile('#ecd8b0', '#d6bd8c', 7) : tile('#c9c3b8', '#a9a397', 7), roughness: .9, ...off(-2)}), 'mall_park_pave_' + id);
      if (D[id].plaza) {lift = .13; mesh(D[id].plaza, MS({map: id === 'powerlong' ? tile('#f7e4bd', '#e2c592', 4, '#3a9db8') : id === 'wanda' ? tile('#f8e1b6', '#e4c48e', 4, '#ea8b48') : tile('#dcd7cd', '#b9b2a5', 4, '#8f8a82'), roughness: .85, ...off(-2)}), 'mall_park_plaza_' + id); lift = .1;}   // 广场砖整块盖在铺装上（12-23 第四轮：两块之间原来留缝露草）
      if (D[id].zebra) {lift = .06; mesh(D[id].zebra, paint, 'mall_park_zebra_' + id); lift = .1;}}   // 金街牌坊前的过街斑马线
    for (const c of group.children) if (/pave|plaza/.test(c.name)) c.receiveShadow = false;}   // 城市地面不接影子，铺装也不接（不然云、树的影子在浅色铺装上一块块很显眼）

  // ---- 3. 画线：每个车位两条边线 + 一条底线（白，12 厘米宽），贴地 +6 厘米 ----
  const quads = {white: [], yellow: [], tac: []};
  const quad = (arr, cx, cz, fx, fz, len, wid, dy = .06, slope = null) => {   // 中心、长向 (fx, fz)、长、宽；slope(t) 给沿长向的额外高度
    const lx = fz, lz = -fx, P = [];
    for (const [u, v] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) {const x = cx + fx * u * len + lx * v * wid, z = cz + fz * u * len + lz * v * wid; P.push([x, ground(x, z) + dy + (slope ? slope(u + .5) : 0), z]);}
    arr.push(P[0], P[1], P[2], P[0], P[2], P[3]);};                          // 这个顺序法线朝上（游戏里核对过）
  const ALL = [];
  for (const id of IDS) for (const [x, z, yaw] of D[id].stalls) {const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx; ALL.push([x, z, yaw]);
    for (const s of [-1, 1]) quad(quads.white, x + lx * 1.25 * s, z + lz * 1.25 * s, fx, fz, 5.3, .12);
    quad(quads.white, x - fx * 2.62, z - fz * 2.62, lx, lz, 2.62, .12);}
  // ---- 4. 低路缘：停车场那头齐人行道面（17 厘米），最后 1.2 米顺坡下到路面；盲道在上面接着画 ----
  const curbArr = [];
  for (const id of IDS) for (const {a, b, w} of D[id].curbs) {const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) continue; const fx = (b[0] - a[0]) / L, fz = (b[1] - a[1]) / L;
    const h = t => {const d = (1 - t) * L; return d > 1.2 ? .185 : .03 + .155 * d / 1.2;};
    quad(curbArr, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, fx, fz, L + .1, w, 0, h);
    const d0 = Math.min(L - .3, 1.9); quad(quads.tac, b[0] - fx * d0, b[1] - fz * d0, fz, -fx, w, .5, .2);}       // 盲道（离路沿约 1.9 米，人行道上原来那条的位置）
  const mk = (arr, mat, name) => {if (!arr.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr.flat(), 3)); g.computeVertexNormals();
    const m = new T.Mesh(g, mat); m.receiveShadow = true; m.name = name; group.add(m);};
  mk(quads.white, paint, 'mall_park_lines'); mk(quads.tac, tac, 'mall_park_tactile'); mk(curbArr, concrete, 'mall_park_curbs');

  // ---- 5. 地库口：口部门框、坡道（深色 + 黄色导向线）、两侧矮墙、道闸、限高架、余位屏 ----
  const label = (txt, w, h, fg, bg, px = 64) => {const [c, g] = ctx.cv(w * px | 0, h * px | 0); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.font = `bold ${c.height * .62 | 0}px "Microsoft YaHei",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, c.width / 2, c.height / 2 + 2);
    const t = ctx.ctex(c); return {t, c, g};};
  const stripe = (() => {const [c, g] = ctx.cv(256, 32); for (let i = 0; i < 16; i++) {g.fillStyle = i % 2 ? '#111' : '#f2c21b'; g.beginPath(); g.moveTo(i * 16, 32); g.lineTo(i * 16 + 16, 32); g.lineTo(i * 16 + 32, 0); g.lineTo(i * 16 + 16, 0); g.fill();} return MS({map: ctx.ctex(c), roughness: .6});})();
  const arm = (() => {const [c, g] = ctx.cv(256, 16); for (let i = 0; i < 8; i++) {g.fillStyle = i % 2 ? '#fff' : '#d62b2b'; g.fillRect(i * 32, 0, 32, 16);} return MS({map: ctx.ctex(c), roughness: .6});})();
  const box = (mat, w, h, d) => new T.Mesh(new T.BoxGeometry(w, h, d), mat);
  // 各座自己的颜色（12-24）：墩子、门楣、矮墙；没写的还是水泥。洞里画一条往下的坡道和两排灯
  const STY = {powerlong: ['#1f7f9e', '#1c4d66', '#fff0d2'], wanda: ['#d8392f', '#96241f', '#fff0d2'], zhonghua: ['#c8593a', '#2f6b58', '#fff0d2']}, gold = MS({color: '#e0a24a', roughness: .5});
  const tunnel = (() => {const [c, g] = ctx.cv(256, 160), q = (P, f) => {g.fillStyle = f; g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill();}, a = [96, 74, 160, 118];
    q([[0, 0], [256, 0], [a[2], a[1]], [a[0], a[1]]], '#4a5661'); q([[0, 0], [a[0], a[1]], [a[0], a[3]], [0, 160]], '#c98d5c'); q([[256, 0], [a[2], a[1]], [a[2], a[3]], [256, 160]], '#e0a56c'); q([[0, 160], [a[0], a[3]], [a[2], a[3]], [256, 160]], '#6a6f76'); q([[a[0], a[1]], [a[2], a[1]], [a[2], a[3]], [a[0], a[3]]], '#2c3a46');
    q([[122, a[3]], [134, a[3]], [150, 160], [106, 160]], '#ffc84f'); for (const [t, w] of [[.12, 40], [.42, 24], [.68, 14]]) for (const s of [-1, 1]) {const y = 74 * t + 6, x = 128 + s * (70 - 48 * t); q([[x - w / 2, y], [x + w / 2, y], [x + w * .4, y + w * .14], [x - w * .4, y + w * .14]], '#fff6d8');}
    const t = ctx.ctex(c); return MS({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .45, roughness: 1});})();
  const GATES = [], screens = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const id of IDS) D[id].garages.forEach((g, gi) => {
    const [x, z, yaw, w, portal] = g, K = portal ? 6 : 0, fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx, at = (f, l = 0) => [x + fx * f + lx * l, z + fz * f + lz * l];
    const root = new T.Group(); root.name = `mall_park_gate_${id}_${gi}`; group.add(root);
    const place = (o, f, l, dy = 0) => {const [px, pz] = at(f, l); o.position.set(px, ground(px, pz) + dy, pz); o.rotation.y = yaw; root.add(o); return o;};
    // 口部：两根墩子 + 门楣（黄黑斜纹）+ 里面黑洞（看着往下走）。portal = 城市本来就有隧道洞口（OSM 地库坡道，landmarks2.js 画的）：不再画口部、坡道、矮墙，道闸那些往外挪 6 米
    const sty = STY[id], wallM = sty ? MS({color: sty[2], roughness: .85}) : concrete;
    if (!portal && sty) {const main = MS({color: sty[0], roughness: .75}), deep = MS({color: sty[1], roughness: .7});      // 收成 4 米高、贴墙 1 米深：不压楼上的店招
      for (const s of [-1, 1]) {const l = s * (w / 2 + .2); place(box(deep, .56, .5, 1.12), .55, l, .25); place(box(main, .46, 3.4, 1), .5, l, 1.7); for (const y of [.54, 3.1]) place(box(gold, .54, .08, 1.08), .54, l, y); ctx.addObs && ctx.addObs(...at(.5, l), .5, 3);}
      place(box(deep, w + .9, .84, 1.02), .52, 0, 3.58); place(box(gold, w + 1.0, .09, 1.12), .56, 0, 4.04); place(box(gold, w + 1.0, .07, 1.1), .55, 0, 3.17); place(box(stripe, w, .16, .05), 1.02, 0, 3.05);
      const tt = label('P  地库入口', 3.6, .62, '#fff3c4', sty[1], 128), sg = new T.Mesh(new T.PlaneGeometry(3.6, .62), MS({map: tt.t, emissive: '#ffffff', emissiveMap: tt.t, emissiveIntensity: .6})); place(sg, 1.06, 0, 3.6);
      const hole = new T.Mesh(new T.PlaneGeometry(w, 3.1), tunnel); place(hole, .1, 0, 1.55);}
    if (!portal) {if (!sty) {for (const s of [-1, 1]) {const p = box(concrete, .9, 4.6, 1.6); place(p, .6, s * (w / 2 + .45), 2.3);}
    place(box(concrete, w + 1.8, 1.0, 1.6), .6, 0, 4.1); place(box(stripe, w + 1.8, .35, .05), 1.42, 0, 3.75);
    const hole = new T.Mesh(new T.PlaneGeometry(w, 3.6), black); hole.rotation.y = yaw; place(hole, .05, 0, 1.8); hole.rotation.y = yaw;}
    // 坡道：深色路面（往口里压低 0.3 米的错觉：近口那头低 3 厘米）+ 两条黄色导向线 + 两侧矮墙
    quad(quads.yellow = [], ...at(7, 0), fx, fz, 14, w - .2, .065);
    const rampG = new T.BufferGeometry(); rampG.setAttribute('position', new T.Float32BufferAttribute(quads.yellow.flat(), 3)); rampG.computeVertexNormals();
    root.add(new T.Mesh(rampG, MS({color: '#33363a', roughness: .9, ...off(-3)})));
    const yl = []; for (const s of [-1, 1]) quad(yl, ...at(7, s * (w / 2 - .45)), fx, fz, 14, .15, .07);
    const ylG = new T.BufferGeometry(); ylG.setAttribute('position', new T.Float32BufferAttribute(yl.flat(), 3)); ylG.computeVertexNormals(); root.add(new T.Mesh(ylG, yellow));
    for (const s of [-1, 1]) {const wl = box(wallM, .3, .9, 11); place(wl, 6.5, s * (w / 2 + .15), .45); if (sty) place(box(gold, .38, .07, 11.08), 6.5, s * (w / 2 + .15), .93);
      const [ox, oz] = at(6.5, s * (w / 2 + .15)); ctx.addObs && ctx.addObs(ox, oz, .4, .9);}}
    // 限高架（口外 13 米）：两根立柱 + 黄黑横杆 2.2 米 + 牌子
    for (const s of [-1, 1]) place(box(dark, .25, 3.2, .25), 13 + K, s * (w / 2 + .6), 1.6);
    place(box(stripe, w + 1.4, .3, .2), 13 + K, 0, 2.35);
    const lim = label('限高 2.2m', 3.2, .7, '#111', '#f2c21b'); const limM = MS({map: lim.t, emissive: '#ffffff', emissiveMap: lim.t, emissiveIntensity: .45}); place(new T.Mesh(new T.PlaneGeometry(3.2, .7), limM), 13.11 + K, 0, 2.95).rotation.y = yaw;   // 微微自发光：夜里也看得清（真的限高牌是灯箱 / 反光膜）
    const lim2 = new T.Mesh(new T.PlaneGeometry(3.2, .7), limM); place(lim2, 12.89 + K, 0, 2.95); lim2.rotation.y = yaw + Math.PI;
    // 道闸（口外 9 米，岗亭一侧）：闸机 + 红白闸杆（车开过来抬起）
    const side = 1, base = box(MS({color: '#d8d6d0', roughness: .5}), .5, 1.1, .5); place(base, 9 + K, side * (w / 2 - .25), .55);
    const pivot = new T.Group(); place(pivot, 9 + K, side * (w / 2 - .25), 1.0);
    const bar = box(arm, w - .5, .09, .09); bar.position.x = -side * (w - .5) / 2; pivot.add(bar);
    // 余位屏（道闸对面）：立杆 + 黑底琥珀字
    place(box(dark, .15, 2.2, .15), 9 + K, -side * (w / 2 + .5), 1.1);
    const free = 40 + (rnd() * 160 | 0), sc = label('', 1.8, .8, '#ffb020', '#08090a', 96);
    const scr = new T.Mesh(new T.PlaneGeometry(1.8, .8), new T.MeshBasicMaterial({map: sc.t})); place(scr, 9.08 + K, -side * (w / 2 + .5), 2.5); scr.rotation.y = yaw;
    place(box(dark, 1.95, .95, .12), 9.0 + K, -side * (w / 2 + .5), 2.5);
    const draw = n => {const {c, g: cg} = sc; cg.fillStyle = '#08090a'; cg.fillRect(0, 0, c.width, c.height); cg.fillStyle = '#ffb020'; cg.textAlign = 'center'; cg.textBaseline = 'middle';
      cg.font = `bold ${c.height * .3 | 0}px "Microsoft YaHei",sans-serif`; cg.fillText('地库 余位', c.width / 2, c.height * .28);
      cg.font = `bold ${c.height * .46 | 0}px "Microsoft YaHei",sans-serif`; cg.fillStyle = n > 20 ? '#40e070' : '#ffb020'; cg.fillText(String(n), c.width / 2, c.height * .7); sc.t.needsUpdate = true;};
    draw(free);
    const G = {id, gi, name: D[id].name, x, z, yaw, w, pivot, side, free, draw, up: 0,
      stop: at(9.5 + K), out: at(18 + K), stand: at(16 + K, -(w / 2 + 1.6))};
    screens.push(G); GATES.push(G);
  });
  // 夜里余位屏、限高牌自己亮（MeshBasic 本来就不受光）；道闸杆抬落
  const ARM = new T.Vector3();
  // ---- 6. 收费范围：交给 garage.js 的 parkFee（ctx.parkZones） ----
  ctx.parkZones = (ctx.parkZones || []).concat(IDS.map(id => ({x: D[id].fee[0], z: D[id].fee[1], r: D[id].fee[2], n: D[id].name + '地库', fee: 10})));

  // ---- 7. 停进地库 / 取车 ----
  const ST_KEY = 'xm.mallPark';
  let stored = null; try {stored = JSON.parse(sessionStorage.getItem(ST_KEY) || 'null');} catch (e) {}
  const save = () => {try {sessionStorage.setItem(ST_KEY, JSON.stringify(stored));} catch (e) {}};
  const pr = document.createElement('div'); pr.id = 'mallParkPrompt'; pr.className = 'panel xprompt'; pr.style.display = 'none';
  pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr);
  const P = () => ctx.__P, drive = ctx.drive;
  const nearGate = (px, pz, r, key) => GATES.map(G => ({G, d: Math.hypot(px - G[key][0], pz - G[key][1])})).filter(o => o.d < r).sort((a, b) => a.d - b.d)[0]?.G || null;
  const b1 = id => {const M = ctx.malls4 && ctx.malls4[id]; if (!M || !M.toW) return null; const [x, z] = M.toW(78, 7); return {M, x, z, y: M.Y0 + (M.L?.LV?.[0] ?? -5.6)};};   // 磐基 B1 下沉花园
  function act() {   // 现在 F 键能干什么：{kind, G, text, sub}
    const garage = ctx.garage, mode = ctx.getMode?.(); if (!garage || !drive || garage.busy?.() || ctx.cutscene) return null;
    if (document.body.classList.contains('xhold') || document.body.classList.contains('xscene')) return null;
    const p = mode === 'drive' ? drive.S : P(); if (!p) return null;
    if (mode === 'drive') {
      if (drive.vehicle && drive.vehicle !== 'car') return null;
      const G = nearGate(p.x, p.z, 10, 'stop'); if (!G || Math.abs(drive.S.v) > 1.2) return null;
      return {kind: 'in', G, text: `停进地库 · ${G.name}`, sub: `停车费 ¥10（停车券可抵）· 人到${G.id === 'paji' ? '商场 B1 下沉花园' : '商场正门口'}，回来在地库口按 F 取车`};
    }
    if (mode !== 'walk' || !stored) return null;
    const G = GATES.find(g => g.id === stored.id && g.gi === stored.gi); if (!G) return null;
    const near = Math.hypot(p.x - G.stand[0], p.z - G.stand[1]) < 12 || Math.hypot(p.x - G.x, p.z - G.z) < 12;
    const B = b1(G.id), nearB1 = B && Math.hypot(p.x - B.x, p.z - B.z) < 14 && Math.abs((p.y ?? 0) - B.y) < 3;
    if (!near && !nearB1) return null;
    return {kind: 'out', G, text: `取车 · ${G.name}地库`, sub: '车从地库口开出来，直接上车'};
  }
  let cur = null;
  function refresh() {
    if (stored && ctx.getMode?.() === 'drive') {stored = null; save();}                       // 叫车或别处开走了：地库里那辆就算取走了
    const a = act(); cur = a; pr.style.display = a ? 'flex' : 'none';
    if (a) {pr.querySelector('span').textContent = a.text; pr.querySelector('small').textContent = a.sub;}
    document.body.classList.toggle('mall-park-active', !!a);
    // 道闸：自己的车开到 15 米内抬杆
    const S = drive && drive.S, dm = ctx.getMode?.() === 'drive';
    for (const G of GATES) {const near = dm && S && Math.hypot(S.x - G.stop[0], S.z - G.stop[1]) < 15, tgt = near ? 1 : 0;
      G.up += (tgt - G.up) * .08; G.pivot.rotation.z = -G.side * G.up * 1.45;}
  }
  (ctx.onFrame = ctx.onFrame || []).push(refresh);
  (ctx.fTake = ctx.fTake || []).push(() => !!cur);
  const css = document.createElement('style'); css.textContent = 'body.mall-park-active .xprompt:not(#mallParkPrompt),body.mall-park-active #gprompt{display:none!important}'; document.head.appendChild(css);
  function parkIn(G) {
    const garage = ctx.garage, S = drive.S;
    if (garage.hasPassenger?.()) {ctx.toast && ctx.toast('车上有乘客', '先把乘客送到再停车'); return;}
    S.v = 0; garage.parkFee && garage.parkFee(S);
    const yaw = G.yaw + Math.PI;                                                             // 人下车站在道闸外、脸朝地库口
    garage.arriveByLift([G.stand[0], G.stand[1]], yaw);
    stored = {id: G.id, gi: G.gi, car: drive.carModelId}; save(); G.draw(--G.free);
    let B = b1(G.id);
    if (B) {try {B.M.now && B.M.now();} catch (e) {console.warn('商场停车场：商场室内没搭起来，人放到正门口', e);} if (!B.M.built) B = null;}   // 室内搭不起来就退回正门口
    if (B) {ctx.teleport && ctx.teleport(B.x, B.z, yaw); const p = P(); if (p) p.y = B.y;
      ctx.toast && ctx.toast(`车停进了${G.name}地库`, '你在 B1 下沉花园 · 回来走到这里或地库口按 F 取车');}
    else {const d = D[G.id].door; ctx.teleport && ctx.teleport(d[0], d[1], yaw); ctx.toast && ctx.toast(`车停进了${G.name}地库`, '你在商场正门口（室内以后接上）· 回来到地库口按 F 取车');}
  }
  function parkOut(G) {
    const garage = ctx.garage;
    if (stored && stored.car && drive.carModelId !== stored.car && garage.equip) garage.equip(stored.car, true);
    const B = b1(G.id), p = P();
    if (B && p && Math.abs((p.y ?? 0) - B.y) < 3 && Math.hypot(p.x - B.x, p.z - B.z) < 14) ctx.teleport && ctx.teleport(G.stand[0], G.stand[1], G.yaw);   // 从 B1 上来
    garage.departByLift({x: G.out[0], z: G.out[1], yaw: G.yaw}, [G.out[0], G.out[1]]);
    stored = null; save(); G.draw(++G.free);
    ctx.toast && ctx.toast(`从${G.name}地库开出来了`, '道闸已抬杆，直接开走');
  }
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
    const a = act(); if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (a.kind === 'in') parkIn(a.G); else parkOut(a.G);
    refresh();
  }, true);
  console.log(`商场停车场：${IDS.length} 座，车位 ${ALL.length} 个，地库口 ${GATES.length} 个`);
  import('./mall_night.js?v=1012').then(m => {ctx.mallNight = m.makeMallNight(ctx);}).catch(e => console.error('商场外壳夜光', e));   // 外壳夜里亮（跟着停车场一起加载，不另动 main.js）
  import('./mall_screens.js?v=1012').then(m => {ctx.mallScreens = m.makeMallScreens(ctx);}).catch(e => console.warn('mall_screens', e));   // 外墙大屏广告轮播
  import('./mall_plaza.js?v=1012').then(m => {ctx.mallPlaza = m.makeMallPlaza(ctx);}).catch(e => console.warn('mall_plaza', e));       // 万达北门前广场小品
  return ctx.mallPark = {stalls: ALL, gates: GATES, inLot, get stored() {return stored;}, data: D};
}
