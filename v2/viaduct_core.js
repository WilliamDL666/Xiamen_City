// ===================== 高架统一重做 · 核心流程（地编 Claude，2026-12-06）=====================
// 用户 12-06：「很多高架都有这种问题，一直都修复不好，不仅是材质不一样，而且有很多穿模以及建模出错的问题」「特别离谱，而且还会卡住，高架问题请统一修复」
// 原来 landmarks.js 里是一层层补丁（找平、补缝、锁匝道、收尾对齐、限坡、护栏补漏、线头连接……），修一处坏一处。这里换成一条流程，一次生成全城车行高架：
//   ① 路网图：车行桥面整理成「节点 + 路段」。接口（分岔、汇入、首尾相接、丁字口）一律是共用节点——丁字口把对方那条在接口处切开、插一个节点，端点挨着的并成一个
//   ② 统一定高：整张图一次解出每个节点的高度
//      · 接口共用一个节点 → 两边严格同高；平面叠着、又接在一起的两条（匝道并线 / 分岔那一截、同一条路的两幅）锁成同高（次要的跟主线）
//      · 架起来的桥面一层：沿路的地面上包络 + 7.05 米；落地点贴地面路（+5 厘米）；BRT 高架照原样 15 米、海沧大桥悬索段上拱照原样
//      · 两条不相干的高架平面交叉：上层至少高出 7 米（桥身 1.4 + 净空 5.6）
//      · 坡度：主线 ≤ 5.5%、匝道 ≤ 6.5%（任务书上限 6% / 8%，普查 e2 按 7% 算，留点余量），高度只从这些约束按坡度往外传，不跟着地形颠
//   ③ 统一建模：每条路段一条连续桥面带（宽 = 车道数 × 3.5 + 路肩），首尾相接宽度不同的 60 米渐变；
//      分岔 / 汇入：两块桥面叠着的那截是同一个高度、同一种沥青，分开以后到缝宽 1.5 米之间铺导流区，尖上是分流鼻
//   ④ 护栏、桥身侧面都从桥面外轮廓统一生成：每米判一次——外面 0.6 米是别的同高桥面 / 导流区、或者这条边整个在别的桥面里，就不装；
//      其余离地 > 0.3 米的都装；一段段连成整条，首尾相接的跨桥面接上，分流鼻用半圆收住，不留断头
//   ⑤ 标线一个函数画：落在主线（锁成同高时的「主」那条）路面里的不画；外面接着别的桥面的那条边线画成虚线
//   ⑥ 碰撞（能开的面、护栏）用同一套桥面带
// 这个文件不用 three.js，只出数据（顶点数组、护栏线、碰撞段），v2/viaduct.js 负责建网格；tools/v2/via_node.mjs 能在 node 里直接跑这一段调参
import {rampProfiles} from './ramp_profiles.js?v=1012';

// 地面车行道边线离边界半米。桥上还要给防撞墙留半米，单车道匝道另有应急带。
// 在生成桥面、外轮廓和碰撞之前统一渐变截面。桥与桥的公共节点、BRT 和步行桥不动。
function fitApproaches(car, NW, ground, ST) {
  ST.groundProfiles = ST.groundFallback = 0;
  for (const w of car) {
    if (!w.stdLanes || w.busDeck) continue;
    for (const end of [0,1]) {
      const e = w.pts.at(-end);
      if (NW[e.n].size !== 1 || e.y-ground(e.x,e.z) > .45) continue;
      const profile = rampProfiles[end ? -w.m.id : w.m.id];
      const matched = profile && Math.hypot(profile[0]-e.x,profile[1]-e.z) < .55
        && e.nx*profile[2]+e.nz*profile[3] > .84;
      // 路口清空区没有连续边线，按原始道路宽度收口，不穿过停止线向外补画。
      const fallback = w.stdEmg ? 3.5 : Math.min(e.hw,Math.max(3.5,(w.w0 || w.w-1)/2));
      const [x,z,nx,nz,hw,lanes] = matched ? profile : [e.x,e.z,e.nx,e.nz,fallback,[]];
      const dx=x-e.x, dz=z-e.z, dnx=nx-e.nx, dnz=nz-e.nz;
      const span = Math.min(46,w.len*.5);
      if (span < .5) continue;
      if (matched) ST.groundProfiles++;
      else ST.groundFallback++;
      (w.aprons ??= [null,null])[end] = {hw,lanes,span};
      for (const p of w.pts) {
        const dist=end?w.len-p.s:p.s;
        if (dist >= span || NW[p.n].size > 1) continue;
        const t=1-dist/span, f=t*t*(3-2*t);
        p.hw+=(hw-p.hw)*f;
        p.x+=dx*f; p.z+=dz*f;
        p.nx+=dnx*f; p.nz+=dnz*f;
        const n=Math.hypot(p.nx,p.nz)||1;
        p.nx/=n; p.nz/=n;
        p.apron=f;
      }
    }
  }
}

export function viaductCore({W, META, DESIGN, NOISE, ground, Q = '', SMOOTH = null}) {
  const G0 = (x, z) => Math.max(ground(x, z), 0);
  const ST = {};   // 统计
  const CLR = 7, CL1 = 7.05,   // CLR：不相干的两层交叉，上层桥面比下层高 7 米（任务书要 ≥ 6.3；按 6.3 求解时卡在冲突处的反而更低，普查 a2 变多）
    G_MAIN = .055, G_LINK = .065, G_BRT = .068;
  const cellK = (x, z, c = 20) => Math.floor(x / c) + ',' + Math.floor(z / c);
  const gridAdd = (G, x0, z0, x1, z1, r, item, c = 20) => {for (let i = Math.floor((Math.min(x0, x1) - r) / c); i <= Math.floor((Math.max(x0, x1) + r) / c); i++) for (let j = Math.floor((Math.min(z0, z1) - r) / c); j <= Math.floor((Math.max(z0, z1) + r) / c); j++) {const k = i + ',' + j; let a = G.get(k); if (!a) G.set(k, a = []); a.push(item);}};

  // ---------- 0. 输入整理（沿用 v=654 的几条：矮天桥当地面步道、同一条匝道画了两遍只留一条、走廊设计线、标准断面车道数）----------
  const clr = d => {let mx = 0, land = 0, n = 0; for (let k = 0; k < d.p.length; k++) {const a = d.p[k], b = d.p[Math.min(k + 1, d.p.length - 1)]; for (let f = 0; f < 1; f += .25) {const x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, y = a[2] + (b[2] - a[2]) * f, g = ground(x, z); n++; mx = Math.max(mx, y - Math.max(g, 0)); if (g > 1.5) land++;}} return {mx, land: land / n};};
  const DC = W.decks.map(clr), ends = d => [d.p[0], d.p[d.p.length - 1]];
  const lowFoot = W.decks.map((d, i) => d.k === 'foot' && DC[i].mx < 4.5 && DC[i].land > .5 && !W.decks.some((e, j) => j !== i && DC[j].mx >= 4.5 && ends(d).some(a => e.p.some(b => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5))));
  {const on = (A, B) => {let k = 0; for (const [x, z] of A.p) {let ok = false; for (let i = 0; i + 1 < B.p.length && !ok; i++) {const [ax, az] = B.p[i], [bx, bz] = B.p[i + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < B.w / 2) ok = true;} if (ok) k++;} return k / A.p.length;};
    const len = d => d.p.reduce((a, q, k) => k ? a + Math.hypot(q[0] - d.p[k - 1][0], q[1] - d.p[k - 1][1]) : 0, 0), bb = d => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of d.p) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);} return [x0, z0, x1, z1];};
    const CI = W.decks.map((d, i) => i).filter(i => W.decks[i].k !== 'foot' && !lowFoot[i]), BB = CI.map(i => bb(W.decks[i])); let nd = 0;
    for (let a = 0; a < CI.length; a++) for (let b = a + 1; b < CI.length; b++) {const A = W.decks[CI[a]], B = W.decks[CI[b]], ba = BB[a], bq = BB[b]; if (lowFoot[CI[a]] || lowFoot[CI[b]] || ba[2] < bq[0] - 5 || bq[2] < ba[0] - 5 || ba[3] < bq[1] - 5 || bq[3] < ba[1] - 5) continue;
      const my = d => d.p.reduce((t, q) => t + q[2], 0) / d.p.length, bus = i => (META[i] || {}).svc === 'bus'; if (Math.abs(my(A) - my(B)) > 3 || bus(CI[a]) !== bus(CI[b])) continue;
      const ab = on(A, B), bA = on(B, A); if (Math.max(ab, bA) < .8 || Math.min(ab, bA) < .6) continue;
      lowFoot[len(A) >= len(B) ? CI[b] : CI[a]] = true; nd++;}
    ST.dup = nd;}
  // 桥头正好落在陡坎半腰上（地面 12.1 米，往里 5 米就是 14.4 米的平台），两条并排的匝道因此高低错开：顺着接的路再铺 5 米，落到平台上。最后一条是坡脚太陡，往回多铺 20 米摊开。[1 接在末尾 0 接在开头, 点…]
  const EXT = {179613789: [0, [-1646, -4426.8, 14.4]], 179613790: [1, [-1647.4, -4420.3, 14.4]], 912621818: [1, [-1647.4, -4420.3, 14.4]], 178431323: [0, [4349.1, -6285.4, 10.2], [4352.4, -6292.2, 10.9], [4355.8, -6299.8, 11.9]]};
  const ways = [];
  // 隔音板按旧的过滤后序号储存。专用步道接管的桥不再重建，但要保留它原先消耗的序号。
  let oldIndex = 0;
  W.decks.forEach((d, i) => {if (lowFoot[i]) return; const noise = NOISE[oldIndex++]; if (d.trail || d.gone) return;   // gone：bikeway_gone.js 删掉的
    // 四十四桥等六段专门按海面重绘，沿用上方原序号，后面桥梁的消噪数据不变。
    if(W.lmk?.shuzhuang && d.k==='foot' && d.p.every(([x,z])=>x>=-2621&&x<=-2584&&z>=89&&z<=243)) return;
    // 32 米长、落差 12 米的断头短支路：端点离 BRT 不到 3 米被并在一起，把 BRT 桥面拽进地里两米。竖曲线这套不建它
    if (SMOOTH && !/oldsmooth/.test(Q) && (META[i] || {}).id === 895819320) {lowFoot[i] = true; return;}
    const D = DESIGN.get((META[i] || {}).id); let P = D ? D.p : d.p; const X = SMOOTH && EXT[(META[i] || {}).id]; if (X) P = X[0] ? [...P, ...X.slice(1)] : [...X.slice(1), ...P];
    ways.push({p: P.map(q => [q[0], q[1]]), yr: P.map(q => q[2]), w: d.w, layer: +d.layer || 1, main: d.k === 'main', foot: d.k === 'foot', lanes: d.lanes, di: i, noise, m: META[i] || {}, des: D || null});});
  ways.forEach((w, i) => {w.i = i;});
  const brt = w => w.m.svc === 'bus' || (w.m.hw === 'service' && w.w <= 5.3);
  const isLink = w => /_link/.test(w.m.hw || '');
  // 标准断面（v=654 定的规矩，不改）：每车道 3.5 米 + 两侧路肩、护栏各 0.5 米；同一条路取 OSM 车道数的众数；单车道匝道另加 3 米应急车道
  {const grp = w => (w.m.nm || w.m.ref || '') + '|' + (w.m.hw || '').replace('_link', '') + (isLink(w) ? 'L' : ''), one = w => w.m.one === 'yes' || w.m.one === '-1';
    const G = new Map(); for (const w of ways) {if (w.foot || !(w.m.nm || w.m.ref) || !w.m.ln) continue; const k = grp(w) + (one(w) ? '1' : '2'); if (!G.has(k)) G.set(k, []); G.get(k).push(w.m.ln);}
    const mode = a => {const c = {}; let b = a[0]; for (const v of a) {c[v] = (c[v] || 0) + 1; if (c[v] > c[b]) b = v;} return b;};
    for (const w of ways) {if (w.foot || w.m.svc === 'bus' || /^(service|living_street|footway|path|cycleway)/.test(w.m.hw || '')) continue;
      const h = (w.m.hw || '').replace('_link', ''), link = isLink(w), o = one(w) || w.main && !w.m.hw;
      let ln = ((w.m.nm || w.m.ref) && G.has(grp(w) + (o ? '1' : '2')) ? mode(G.get(grp(w) + (o ? '1' : '2'))) : 0) || w.m.ln;
      if (!ln) ln = link ? 1 : /^(trunk|primary|motorway)$/.test(h) ? (o ? 3 : 4) : 2;
      if (!link && o && /^(trunk|primary|secondary|motorway)$/.test(h)) ln = Math.max(ln, 3);
      if (w.des) ln = w.des.lanes;
      w.stdLanes = ln; w.stdOne = o; w.w0 = w.w; w.stdEmg = link && ln === 1 ? 3 : 0;
      w.w = ln * 3.5 + w.stdEmg + 2;}}
  // 公交专用高架按双幅车道放宽，沿用求解后的公共节点、侧墙与碰撞。
  // 两条单行联络道保留原宽。普通小区 service 路不能按 BRT 画黄线。
  if(!/oldbusdeck/.test(Q))for(const w of ways)if(!w.foot&&w.m.svc==='bus'){
    w.stdOne=/^(yes|-1)$/.test(w.m.one);
    w.stdLanes=w.stdOne?1:2;
    w.w0=w.w;
    w.w=w.stdOne?w.w:8.1;
    w.busDeck=true;
  }
  const car = ways.filter(w => !w.foot);

  // ---------- 1. 路网图：接口变成共用节点 ----------
  //   a. 两条端点相距 < 3 米却不是同一个点（OSM 断开、走廊设计线没对上）：并到中点
  //   b. 丁字口：端点落在别的车行桥面中段（离对方中线 < 半宽 + 0.5 米、两边原始高度差 < 6 米），在对方那条上插一个节点，端点挪过去共用
  const VK = (x, z) => Math.round(x * 2) + ',' + Math.round(z * 2);
  {const VW = new Map(), reg = (w, x, z) => {const k = VK(x, z); if (!VW.has(k)) VW.set(k, new Set()); VW.get(k).add(w.i);};
    for (const w of car) for (const [x, z] of w.p) reg(w, x, z);
    const free = (x, z) => (VW.get(VK(x, z)) || new Set()).size <= 1;
    let nE = 0, nT = 0;
    for (const w of car) for (const e of [0, w.p.length - 1]) {const [x, z] = w.p[e]; if (!free(x, z)) continue;
      let be = null;
      for (const o of car) {if (o === w) continue; for (const f of [0, o.p.length - 1]) {const [ox, oz] = o.p[f], d = Math.hypot(ox - x, oz - z); if (d < 3 && d > 0 && Math.abs(o.yr[f] - w.yr[e]) < 3 && free(ox, oz) && (!be || d < be[0])) be = [d, o, f];}}
      if (be) {const [, o, f] = be, mx = (x + o.p[f][0]) / 2, mz = (z + o.p[f][1]) / 2, my = (w.yr[e] + o.yr[f]) / 2; w.p[e] = [mx, mz]; o.p[f] = [mx, mz]; w.yr[e] = o.yr[f] = my; reg(w, mx, mz); reg(o, mx, mz); nE++; continue;}
      let bt = null;
      for (const o of car) {if (o === w) continue; for (let k = 0; k + 1 < o.p.length; k++) {const [ax, az] = o.p[k], [bx, bz] = o.p[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; if (L2 < 1e-6) continue;
        const t = ((x - ax) * dx + (z - az) * dz) / L2; if (t < 0 || t > 1) continue; const px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z), yo = o.yr[k] + (o.yr[k + 1] - o.yr[k]) * t;
        if (d > Math.max(3.5, o.w / 2 + .5) || Math.abs(yo - w.yr[e]) > 6) continue; if (!bt || d < bt[0]) bt = [d, o, k, t, px, pz, yo, Math.sqrt(L2)];}}
      if (bt) {const [, o, k, t, px, pz, yo, L] = bt; let vi;
        if (t * L < 1) vi = k; else if ((1 - t) * L < 1) vi = k + 1; else {o.p.splice(k + 1, 0, [px, pz]); o.yr.splice(k + 1, 0, yo); vi = k + 1;}
        const [vx, vz] = o.p[vi]; w.p[e] = [vx, vz]; reg(w, vx, vz); reg(o, vx, vz); nT++;}}
    ST.mergeEnds = nE; ST.tSnap = nT;}
  // 取样：车行桥面每 4 米一个点（原来的折点都保留），天桥 6 米；法线是相邻两段的平均，中间线性插（弯道边线是顺的）
  for (const w of ways) {
    const P = []; for (let k = 0; k < w.p.length; k++) {if (k && Math.hypot(w.p[k][0] - P[P.length - 1][0], w.p[k][1] - P[P.length - 1][1]) < .05) continue; P.push([w.p[k][0], w.p[k][1], w.yr[k]]);}
    if (P.length < 2) P.push([P[0][0] + .1, P[0][1], P[0][2]]);
    const n = P.length, L = [0]; for (let k = 1; k < n; k++) L.push(L[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    const N = P.map((_, k) => {const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l];});
    const step = w.foot ? 6 : 4, pts = [];
    for (let k = 0; k < n - 1; k++) {const l = L[k + 1] - L[k], m = Math.max(1, Math.ceil(l / step)); for (let s = 0; s < m; s++) {const t = s / m;
      pts.push({x: P[k][0] + (P[k + 1][0] - P[k][0]) * t, z: P[k][1] + (P[k + 1][1] - P[k][1]) * t, yr: P[k][2] + (P[k + 1][2] - P[k][2]) * t, nx: N[k][0] * (1 - t) + N[k + 1][0] * t, nz: N[k][1] * (1 - t) + N[k + 1][1] * t, s: L[k] + l * t});}}
    pts.push({x: P[n - 1][0], z: P[n - 1][1], yr: P[n - 1][2], nx: N[n - 1][0], nz: N[n - 1][1], s: L[n - 1]});
    for (const p of pts) {const l = Math.hypot(p.nx, p.nz) || 1; p.nx /= l; p.nz /= l; p.y = p.yr; p.hw = w.w / 2;}
    w.pts = pts; w.len = L[n - 1];
  }
  // 节点：坐标重合（半米格）的取样点是同一个节点
  const NK = new Map(), NX = [], NZ = [], NG = [], NW = [], HR = [];
  for (const w of car) for (const p of w.pts) {const k = VK(p.x, p.z); let n = NK.get(k);
    if (n === undefined) {n = NX.length; NK.set(k, n); NX.push(p.x); NZ.push(p.z); NG.push(G0(p.x, p.z)); NW.push(new Set()); HR.push(-1e9);}
    p.n = n; NW[n].add(w); HR[n] = Math.max(HR[n], p.yr - NG[n]);}
  const NN = NX.length; ST.nodes = NN; ST.junctions = NW.filter(s => s.size > 1).length;
  const interior = (w, n) => w.pts[0].n !== n && w.pts[w.pts.length - 1].n !== n;
  // 平面走向理顺（地编 12-18）：上面把接头硬并到一点，会拐出小 Z 字；离线算好每个节点挪到哪（同一份 deck_smooth.json），这里换上，再重算法线、弧长
  const SM = SMOOTH && !/oldsmooth/.test(Q) && (SMOOTH.solve || (SMOOTH.x && SMOOTH.n === NN && SMOOTH.h === nodeHash(NX, NZ))) ? SMOOTH : null; if (SMOOTH && !SM && !/oldsmooth/.test(Q)) console.warn('高架顺滑数据过期，没用上：重跑 tools/v2/deck_smooth.mjs');
  if (SM) {if (SM.solve) SM.plan({NN, NX, NZ, NW, PINH: HR, car, brt, isLink}); else for (let n = 0; n < NN; n++) {NX[n] += SM.x[n] / 1000; NZ[n] += SM.z[n] / 1000;}
    for (let n = 0; n < NN; n++) NG[n] = G0(NX[n], NZ[n]);
    for (const w of car) {const P = w.pts; P.forEach((p, k) => {p.x = NX[p.n]; p.z = NZ[p.n]; p.s = k ? P[k - 1].s + Math.hypot(p.x - P[k - 1].x, p.z - P[k - 1].z) : 0;}); w.len = P[P.length - 1].s;
      P.forEach((p, k) => {let a = k, c = k; while (a > 0 && p.s - P[a].s < .5) a--; while (c < P.length - 1 && P[c].s - p.s < .5) c++; const dx = P[c].x - P[a].x, dz = P[c].z - P[a].z, l = Math.hypot(dx, dz); if (l > .01) {p.nx = -dz / l; p.nz = dx / l;}});}}
  // 车行桥面线段网格（找平面叠着的、导流区、护栏判断都用）
  const SG = new Map(); for (const w of car) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1]; gridAdd(SG, a.x, a.z, b.x, b.z, w.w / 2 + 2, [w, k]);}
  const prj = (w, k, x, z) => {const a = w.pts[k], b = w.pts[k + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9, t0 = ((x - a.x) * dx + (z - a.z) * dz) / L2, t = Math.max(0, Math.min(1, t0)), L = Math.sqrt(L2);
    return {d: Math.hypot(a.x + dx * t - x, a.z + dz * t - z), t, t0, ux: dx / L, uz: dz / L};};
  // 落地点：数据里离地 < 0.35 米；两头都不接东西的断头（不在数据边界上、不落在别的桥面上）也落地
  const PIN = new Uint8Array(NN), FIX = new Float64Array(NN).fill(NaN); const PINBY = new Map(), PY = new Float64Array(NN);
  for (let n = 0; n < NN; n++) {PY[n] = NG[n] + Math.max(.05, HR[n]); if (HR[n] < .35) PIN[n] = 1;}
  {const [bx0, bz0, bx1, bz1] = W.bounds; let nd = 0;
    for (const w of car) for (const p of [w.pts[0], w.pts[w.pts.length - 1]]) {if (NW[p.n].size > 1 || PIN[p.n]) continue;
      if (p.x < bx0 + 60 || p.x > bx1 - 60 || p.z < bz0 + 60 || p.z > bz1 - 60) continue;
      let on = false; for (const [o, k] of SG.get(cellK(p.x, p.z)) || []) {if (o === w) continue; const r = prj(o, k, p.x, p.z); if (r.d < o.w / 2 + 1 && Math.abs(o.pts[k].yr + (o.pts[k + 1].yr - o.pts[k].yr) * r.t - p.yr) < 2) {on = true; break;}}
      if (!on) {PIN[p.n] = 1; PY[p.n] = NG[p.n] + .05; nd++;}}
    ST.dangle = nd;}
  // 边（每条边带自己那条路的坡度上限）：匝道、一头落地的连接道 6.5%，主线 5.5%，BRT 6.8%
  const pinned = w => PIN[w.pts[0].n] || PIN[w.pts[w.pts.length - 1].n];
  const ADJ = Array.from({length: NN}, () => []);
  for (const w of car) {const g = brt(w) ? G_BRT : isLink(w) || pinned(w) ? G_LINK : G_MAIN; w.g = g;
    for (let k = 1; k < w.pts.length; k++) {const a = w.pts[k - 1].n, b = w.pts[k].n; if (a === b) continue; const L = Math.max(.1, w.pts[k].s - w.pts[k - 1].s); ADJ[a].push([b, L, g]); ADJ[b].push([a, L, g]);}}

  // ---------- 2. 统一定高 ----------
  // 目标高度：沿路的地面上包络（坡度 5%，过小岛、山包、海湾口平缓拱过去）+ 一层 7.05 米；数据里离地 0.35~4 米的（匝道坡上）照数据的离地高度
  const GS = new Float64Array(NN).fill(-1e9);
  for (const w of car) {const P = w.pts, A = P.map(p => NG[p.n]); for (let k = 1; k < P.length; k++) A[k] = Math.max(A[k], A[k - 1] - .05 * (P[k].s - P[k - 1].s)); for (let k = P.length - 2; k >= 0; k--) A[k] = Math.max(A[k], A[k + 1] - .05 * (P[k + 1].s - P[k].s)); P.forEach((p, k) => {GS[p.n] = Math.max(GS[p.n], A[k]);});}
  const T = new Float64Array(NN);
  for (let n = 0; n < NN; n++) {const h = HR[n];
    if ([...NW[n]].some(brt)) T[n] = NG[n] + (h > 4 ? 15.05 : Math.max(h, .05));   // BRT 高架照原样 15 米（车站、公交、夜景灯带按它摆），两头的坡按坡度顺
    else T[n] = h > 4 ? GS[n] + CL1 * Math.max(1, Math.round(h / 6.6)) : NG[n] + Math.max(h, .05);}   // 数据里是两层、三层的（互通里叠着的）照层数：每层 7.05 米，不压成一层   // 低的（匝道坡上、过小河的平桥）照数据高度
  // 海沧大桥悬索段（haicang_bridge.js 的塔、主缆读这里的桥面）：x 在两锚碇之间按抛物线上拱（跨中 55 米、两头坡 4%），锚碇以外往引桥按 ≤ 4% 顺下来（只当下限）
  const HCLB = new Float64Array(NN).fill(-Infinity);
  if (!/oldhaicang/.test(Q)) {const HCX = [-2660, -1552], HCM = -2106, HCK = .04 / (2 * 554), HCY = x => 55 - HCK * (x - HCM) ** 2;
    for (const w of car) {if (!/海沧大桥/.test(w.m.nm || '')) continue; for (const p of w.pts) {if (!(p.z < -5930 && p.z > -6030 && p.x > -3300 && p.x < -1450)) continue;
      if (p.x >= HCX[0] && p.x <= HCX[1]) {FIX[p.n] = HCY(p.x); PIN[p.n] = 0;} else HCLB[p.n] = Math.max(HCLB[p.n], HCY(p.x < HCX[0] ? HCX[0] : HCX[1]) - .04 * (p.x < HCX[0] ? HCX[0] - p.x : p.x - HCX[1]));}}}
  // 平面叠着的点对：A 第 k 个点落在 B 的桥面带里（两带边沿相距 < 0.3 米也算）
  const RK = {motorway: 7, trunk: 6, primary: 5, secondary: 4, tertiary: 3, unclassified: 2, residential: 2, living_street: 1, service: 1};
  const rank = w => (RK[(w.m.hw || '').replace('_link', '')] || (w.main ? 6 : 1)) - (isLink(w) ? .5 : 0);
  const score = w => rank(w) * 100 + w.w + w.i * 1e-6;
  const sameRoad = (A, B) => (A.m.nm && A.m.nm === B.m.nm) || (A.m.ref && A.m.ref === B.m.ref) || (!A.m.nm && !B.m.nm && !A.m.ref && !B.m.ref && A.m.hw === B.m.hw && A.layer === B.layer);
  const PAIR = new Map();
  for (const A of car) A.pts.forEach((p, k) => {const best = new Map();
    for (const [B, kb] of SG.get(cellK(p.x, p.z)) || []) {if (B === A) continue; const r = prj(B, kb, p.x, p.z); if (r.d > A.w / 2 + B.w / 2 + .3) continue; const o = best.get(B); if (!o || r.d < o.d) best.set(B, {k, kb, t: r.t, d: r.d, ux: r.ux, uz: r.uz});}
    if (!best.size) return; const q = A.pts[Math.min(k + 1, A.pts.length - 1)], q0 = A.pts[Math.max(0, k - 1)], dx = q.x - q0.x, dz = q.z - q0.z, l = Math.hypot(dx, dz) || 1;
    for (const [B, o] of best) {o.cos = Math.abs((dx * o.ux + dz * o.uz) / l); const key = A.i + '|' + B.i; if (!PAIR.has(key)) PAIR.set(key, []); PAIR.get(key).push(o);}});
  // 分类：一段连续的叠着
  //   · 这一段挨着两条的共用节点（并线 / 分岔 / 丁字口那一截）→ 锁成同高（次要的跟主的：穿过接口的、等级高的、宽的是主）
  //   · 同一条路（同名 / 同 ref / 都没名字同等级）顺着走的两幅 → 同高；不同路但顺着走、数据里高差 < 3 米的 → 同高
  //   · 只是边挨着、没压上 → 不管（护栏各装各的）
  //   · 其余（斜着交叉、上下叠着顺着走）→ 上下让开：layer 大的在上，一样就数据里高的在上，至少高出 7 米
  //   上下、主次的判断按「一对路」定死（两边各自看会互相打架：A 说 A 在上、B 说 B 在上，越抬越高）
  const SLAVE = new Map(), SEP = [], MASTER = new Map(), MASTERW = new Set(), RUNS = [], EQLOC = new Map(), YAV = new Map();
  for (const [key, E] of PAIR) {const [ai, bi] = key.split('|').map(Number), A = ways[ai], B = ways[bi];
    YAV.set(key, E.reduce((a, e) => a + A.pts[e.k].yr, 0) / E.length);
    E.sort((a, b) => a.k - b.k); const runs = []; let cur = null; for (const e of E) {if (!cur || e.k - cur[cur.length - 1].k > 2) runs.push(cur = []); cur.push(e);}
    const sharedK = []; A.pts.forEach((p, k) => {if (NW[p.n].has(B)) sharedK.push(k);});
    for (const R of runs) {const k0 = R[0].k, k1 = R[R.length - 1].k, cos = R.reduce((a, e) => a + e.cos, 0) / R.length, ov = R.some(e => e.d < A.w / 2 + B.w / 2 - .2);
      const ya = R.reduce((a, e) => a + A.pts[e.k].yr, 0) / R.length, yb = R.reduce((a, e) => a + B.pts[e.kb].yr + (B.pts[e.kb + 1].yr - B.pts[e.kb].yr) * e.t, 0) / R.length;
      const jk = sharedK.find(k => k >= k0 - 2 && k <= k1 + 2);
      const eq = jk !== undefined || (cos > .7 && sameRoad(A, B) && brt(A) === brt(B)) || (cos > .9 && Math.abs(ya - yb) < 3 && brt(A) === brt(B));
      if (!eq && !ov) continue;
      RUNS.push({A, B, R, eq, jk});
      if (eq) {const pk = Math.min(ai, bi) + '|' + Math.max(ai, bi); if (!EQLOC.has(pk)) EQLOC.set(pk, []); for (const e of R) EQLOC.get(pk).push([A.pts[e.k].x, A.pts[e.k].z]);}}}
  const UPIN = new Float64Array(NN).fill(Infinity); for (let n = 0; n < NN; n++) if (PIN[n]) UPIN[n] = PY[n];
  {const Qu = []; for (let n = 0; n < NN; n++) if (PIN[n]) Qu.push(n); while (Qu.length) {const n = Qu.pop(); for (const [m, L, g] of ADJ[n]) {const c = UPIN[n] + g * L; if (c < UPIN[m] - 1e-4) {UPIN[m] = c; Qu.push(m);}}}}   // 从落地点按这条路的限坡能爬到的最高（和收尾限坡同一个坡度，不然中间留台阶）
  const LPIN = new Float64Array(NN).fill(-Infinity); for (let n = 0; n < NN; n++) if (PIN[n]) LPIN[n] = PY[n];
  {const Qu = []; for (let n = 0; n < NN; n++) if (PIN[n]) Qu.push(n); while (Qu.length) {const n = Qu.pop(); for (const [m, L, g] of ADJ[n]) {const c = LPIN[n] - g * L; if (c > LPIN[m] + 1e-4) {LPIN[m] = c; Qu.push(m);}}}}   // 从落地点按限坡最低能到的
  const pairMaster = new Map();   // 一对路里谁是主：穿过接口的、等级高的、宽的
  for (const {A, B, eq, jk} of RUNS) {if (!eq) continue; const pk = Math.min(A.i, B.i) + '|' + Math.max(A.i, B.i); let sa = score(A), sb = score(B);
    if (jk !== undefined) {const n = A.pts[jk].n; if (interior(A, n)) sa += 300; if (interior(B, n)) sb += 300;}
    const o = pairMaster.get(pk); if (!o || Math.max(sa, sb) > o[1]) pairMaster.set(pk, [sa > sb ? A.i : B.i, Math.max(sa, sb)]);}
  for (const {A, B, R, eq, jk} of RUNS) {const pk = Math.min(A.i, B.i) + '|' + Math.max(A.i, B.i);
    if (eq) {const mi = pairMaster.get(pk)[0]; if (mi === A.i) continue;   // A 是主：这一段由 B 那边（B 的点落在 A 上）去锁
      MASTER.set(A.i + '|' + B.i, B.i); MASTER.set(B.i + '|' + A.i, B.i); MASTERW.add(B); const sb = score(B);
      for (const e of R) {const n = A.pts[e.k].n; if (NW[n].has(B)) continue;
        if (PIN[n]) {for (const q of [B.pts[e.kb].n, B.pts[e.kb + 1].n]) if (HR[q] < 4 && isNaN(FIX[q]) && !PIN[q]) {PIN[q] = 1; PINBY.set(q, n); PY[q] = PY[n];} continue;}   // 跟着落地的取对方落地点的高度（地面网格在小河上凹下去，不能各按各的地面）   // 次要那条在这儿落地（同一条路两幅、一幅先落地）：主的那条在数据里也不高的话跟着落地，两幅同高
        if (!isNaN(FIX[n])) continue; if (UPIN[n] < T[B.pts[e.kb].n] * (1 - e.t) + T[B.pts[e.kb + 1].n] * e.t - .5) continue;   /* 匝道并进主线：从落地点按坡度爬还够不着主线的那截不锁（跟主线并排爬上去），只锁够得着的那截 */
        const c = SLAVE.get(n); if (!c || c.sc < sb) SLAVE.set(n, {B, kb: e.kb, t: e.t, sc: sb, A});}
    } else {const ya = YAV.get(A.i + '|' + B.i), yb = YAV.get(B.i + '|' + A.i) ?? -1e9, up = Math.abs(ya - yb) > 3 ? ya > yb : A.layer !== B.layer ? A.layer > B.layer : Math.abs(ya - yb) > .05 ? ya > yb : A.i > B.i;   /* 数据高差大的按数据定上下（OSM 的 layer 在互通里常常不对） */ if (!up) continue;
      const EL = EQLOC.get(pk) || [];
      for (const e of R) {if (e.d >= A.w / 2 + B.w / 2 - .2) continue; const p = A.pts[e.k]; if (PIN[p.n] || (SLAVE.has(p.n) && SLAVE.get(p.n).B === B)) continue; if (EL.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 25)) continue; {const yb = B.pts[e.kb].yr * (1 - e.t) + B.pts[e.kb + 1].yr * e.t; if (HR[p.n] < 4 && Math.abs(p.yr - yb) < 1) continue;}   /* 数据里本来就同高平交（都不高）：不硬分上下 */
        SEP.push({n: p.n, B, kb: e.kb, t: e.t, A});}}}
  ST.slave = SLAVE.size; ST.sep = SEP.length;
  // 求解：Y = min(max(目标, 下限), 上限)
  //   下限：交叉要让开的、海沧大桥引桥、固定点；从锁定点（跟主线的那截）往外按坡度传
  //   上限：落地点、固定点；锁定点往外按坡度传（锁定点传出来的上下限只走匝道自己，不回头去压主线）
  //   锁定点 = 主线那一点的高度。交叉下限落在锁定点上时改成抬主线。迭代到不变
  const MN = new Uint8Array(NN); for (const w of MASTERW) for (const p of w.pts) MN[p.n] = 1;
  const isFixed = n => PIN[n] || !isNaN(FIX[n]);
  const env = (V, up, block) => {const Qu = [], inQ = new Uint8Array(NN); for (let n = 0; n < NN; n++) if (Number.isFinite(V[n])) {Qu.push(n); inQ[n] = 1;}
    while (Qu.length) {const n = Qu.pop(); inQ[n] = 0; for (const [m, L, g] of ADJ[n]) {if (isFixed(m) || (block && block[m])) continue; const c = up ? V[n] - g * L : V[n] + g * L; if (up ? c > V[m] + 1e-4 : c < V[m] - 1e-4) {V[m] = c; if (!inQ[m]) {inQ[m] = 1; Qu.push(m);}}}}};
  env(T, true);   // 目标高度本身也按坡度顺一遍（接口处几条路各自的地面包络不一样，取最高的那条后两边差几米）
  const yOn = (B, kb, t, Y) => Y[B.pts[kb].n] * (1 - t) + Y[B.pts[kb + 1].n] * t;
  const Y = new Float64Array(NN); for (let n = 0; n < NN; n++) Y[n] = PIN[n] ? PY[n] : !isNaN(FIX[n]) ? FIX[n] : T[n];
  const PF = new Float64Array(NN).fill(-Infinity); for (let n = 0; n < NN; n++) if (PIN[n]) PF[n] = PY[n]; env(PF, true);   // 下层往下让也不能比落地点按坡度传出来的还低（不然落地点旁边一个陡坎）
  let it = 0; const LOWCAP = new Float64Array(NN).fill(Infinity);   // 交叉时上层抬不上去（附近要落地）：差的那点让下层往下让（不低于地面）
  const slaveCopy = () => {for (let r = 0; r < 30; r++) {let mx = 0; for (const [n, s] of SLAVE) {const v = yOn(s.B, s.kb, s.t, Y); mx = Math.max(mx, Math.abs(v - Y[n])); Y[n] = v;} if (mx < 1e-3) break;}};   // 匝道锁匝道、几条互相锁成一圈的，多过几遍一次到位
  for (; it < 80; it++) {const Y0 = Y.slice();
    slaveCopy();
    const LB = new Float64Array(NN).fill(-Infinity), UB = new Float64Array(NN).fill(Infinity), LS = new Float64Array(NN).fill(-Infinity), US = new Float64Array(NN).fill(Infinity);
    for (const s of SEP) {const v = yOn(s.B, s.kb, s.t, Y) + CLR; const m = SLAVE.get(s.n); if (m) {for (const q of [m.B.pts[m.kb].n, m.B.pts[m.kb + 1].n]) if (v > LB[q]) LB[q] = v;} else if (v > LB[s.n]) LB[s.n] = v;}
    for (let n = 0; n < NN; n++) {if (HCLB[n] > LB[n]) LB[n] = HCLB[n]; if (LOWCAP[n] < UB[n]) UB[n] = LOWCAP[n]; if (PIN[n]) UB[n] = Y[n]; if (!isNaN(FIX[n])) {LB[n] = Math.max(LB[n], FIX[n]); UB[n] = FIX[n];}}
    for (const [n] of SLAVE) {LS[n] = US[n] = Y[n];}
    env(LB, true); env(UB, false); env(LS, true); env(US, false);
    // 先按锁定点（软的）夹，再按交叉下限、落地上限（硬的）夹；交叉和落地打架时落地赢（差的那点让下层往下让，见 LOWCAP）
    for (let n = 0; n < NN; n++) {if (isFixed(n) || SLAVE.has(n)) continue; let y = Math.min(Math.max(T[n], LS[n]), US[n]); y = Math.min(Math.max(y, LB[n]), UB[n]); Y[n] = y;}
    for (const s of SEP) {const d = yOn(s.B, s.kb, s.t, Y) + CLR - Y[s.n]; if (d < .05) continue; for (const q of [s.B.pts[s.kb].n, s.B.pts[s.kb + 1].n]) {if (isFixed(q) || SLAVE.has(q)) continue; const v = Math.max(NG[q] + .05, PF[q], Y[q] - d); if (v < LOWCAP[q] - .01) LOWCAP[q] = v;}}
    let mx = 0, mn = -1; for (let n = 0; n < NN; n++) {const d = Math.abs(Y[n] - Y0[n]); if (d > mx) {mx = d; mn = n;}} (ST.conv = ST.conv || []).push([+mx.toFixed(3), mn]); if (mx < .03) break;}
  slaveCopy();
  {let un = 0; for (const [n] of [...SLAVE]) if (Y[n] > UPIN[n] + .3 || Y[n] < LPIN[n] - .3) {SLAVE.delete(n); un++;} ST.unslave = un;}   // 锁出来比落地点按限坡能爬到的还高（锁的那条又被别的抬上去了）：解锁，交给下面限坡
  // 收尾限坡：落地点、固定点、锁定点不动，其余先削掉冒尖、再填平凹坑（约束打架的地方不会留陡坎）
  {const FX = new Uint8Array(NN); for (let n = 0; n < NN; n++) if (isFixed(n) || SLAVE.has(n)) FX[n] = 1;
    const env2 = (V, up, cap) => {const Qu = [], inQ = new Uint8Array(NN); for (let n = 0; n < NN; n++) {Qu.push(n); inQ[n] = 1;}
      while (Qu.length) {const n = Qu.pop(); inQ[n] = 0; for (const [m, L, g] of ADJ[n]) {if (FX[m]) continue; const gg = cap ? (g < .06 ? .06 : cap) : g, c = up ? V[n] - gg * L : V[n] + gg * L; if (up ? c > V[m] + 1e-4 : c < V[m] - 1e-4) {V[m] = c; if (!inQ[m]) {inQ[m] = 1; Qu.push(m);}}}}};
    for (let r = 0; r < 4; r++) {   // 锁的那条（主）被限坡改了，锁定点跟着挪，再限一遍（不然锁定点和旁边的点之间留台阶）
      const D = Y.slice(); env2(D, false); for (let n = 0; n < NN; n++) if (!FX[n]) Y[n] = Math.min(Y[n], D[n]);
      const Uu = Y.slice(); env2(Uu, true); for (let n = 0; n < NN; n++) if (!FX[n]) Y[n] = Math.max(Y[n], Uu[n]);
      slaveCopy();}
    // 还有台阶的（两头都锁死、按本路坡度够不着）：放宽到任务书上限再限一遍（主线 6%；匝道先 7%，还不够再 8%）
    for (const cp of [.0695, .0695, .08, .08]) {const D = Y.slice(); env2(D, false, cp); for (let n = 0; n < NN; n++) if (!FX[n]) Y[n] = Math.min(Y[n], D[n]);
      const Uu = Y.slice(); env2(Uu, true, cp); for (let n = 0; n < NN; n++) if (!FX[n]) Y[n] = Math.max(Y[n], Uu[n]); slaveCopy();}}
  ST.iters = it; if (/dbgconv/.test(Q)) {const dn = n => ({n, x: +NX[n].toFixed(1), z: +NZ[n].toFixed(1), ways: [...NW[n]].map(w => w.i + ":" + (w.m.nm || w.m.hw)), slave: SLAVE.has(n) ? SLAVE.get(n).B.i : null, pinby: PINBY.has(n) ? [PINBY.get(n), [...NW[PINBY.get(n)]].map(w => w.i)] : null, hr: +HR[n].toFixed(2), ng: +NG[n].toFixed(2), y: +Y[n].toFixed(2), T: +T[n].toFixed(2), pin: PIN[n]}); ST.dbg = (Q.match(/dbgn=([\d,]+)/) || [0, ""])[1].split(",").filter(Boolean).map(Number).map(dn);}
  // 竖曲线（地编 12-18）：上面只限坡度、不管坡度变化，接点处会折。离线算好每个节点的高度（tools/v2/deck_smooth.mjs → data/deck_smooth.json），这里换上；?oldsmooth 不换
  if (SM) {if (SM.solve) SM.solve({NN, Y, NX, NZ, NG, NW, PIN, FIX, HCLB, SLAVE, SEP, car, CLR, ADJ, interior, VK, HR}); else {let v = 0; for (let n = 0; n < NN; n++) {v += SM.y[n]; Y[n] = Math.max(v / 1000, NG[n] + .02);}} ST.smooth = NN;}
  for (const w of car) for (const p of w.pts) p.y = Y[p.n];
  // 残留：交叉净空不够、平面叠着又不同高的（统计用，普查脚本另外量）
  {let cr = 0, ovl = 0; for (const s of SEP) if (Y[s.n] - yOn(s.B, s.kb, s.t, Y) < CLR - .3) cr++; ST.sepBad = cr;
    for (const [key, E] of PAIR) {const [ai, bi] = key.split('|').map(Number), A = ways[ai], B = ways[bi]; for (const e of E) {if (e.d > A.w / 2 + B.w / 2 - .3) continue; const dy = Math.abs(A.pts[e.k].y - yOn(B, e.kb, e.t, Y)); if (dy > .3 && dy < CLR - .5) {ovl++; (ST.OVL = ST.OVL || []).push(['ov', +A.pts[e.k].x.toFixed(1), +A.pts[e.k].z.toFixed(1), +dy.toFixed(2), A.i, B.i, SLAVE.has(A.pts[e.k].n) ? 'S' : '', +e.cos.toFixed(2)]);}}} ST.ovBad = ovl;}

  // ---------- 3. 桥面带宽度：首尾相接、宽度不同的接口两边各 60 米渐变到平均宽 ----------
  for (const w of car) for (const end of [0, 1]) {const P = w.pts, e = end ? P[P.length - 1] : P[0], e2 = end ? P[Math.max(0, P.length - 2)] : P[Math.min(1, P.length - 1)];
    let best = null; for (const o of NW[e.n]) {if (o === w) continue; const Qp = o.pts, oe = Qp[0].n === e.n ? Qp[0] : Qp[Qp.length - 1].n === e.n ? Qp[Qp.length - 1] : null; if (!oe) continue; if (Math.abs(o.w - w.w) < .1) {best = null; break;}
      const oe2 = oe === Qp[0] ? Qp[Math.min(1, Qp.length - 1)] : Qp[Math.max(0, Qp.length - 2)], ax = e.x - e2.x, az = e.z - e2.z, bx = oe2.x - oe.x, bz = oe2.z - oe.z, c = (ax * bx + az * bz) / ((Math.hypot(ax, az) * Math.hypot(bx, bz)) || 1);
      if (c > Math.cos(35 * Math.PI / 180)) best = o;}
    if (!best) continue; const mid = (w.w + best.w) / 4, s0 = end ? w.len : 0;
    for (const p of P) {const d = Math.abs(p.s - s0); if (d < 60) p.hw = mid + (w.w / 2 - mid) * (d / 60);}}

  // ---------- 3b. 贴着别的桥面走、平面叠上又不同高（高差 0.4~5.9 米、方向接近平行，多是匝道贴着主线爬坡 / 下坡）：等级低的那条把叠着的那一侧收窄（中线往另一侧挪），沿路按 15% 渐变；接口点不动 ----------
  {const S2 = new Map(); for (const w of car) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1]; gridAdd(S2, a.x, a.z, b.x, b.z, Math.max(a.hw, b.hw) + 1, [w, k]);}
    const yAt = (o, k, t) => o.pts[k].y * (1 - t) + o.pts[k + 1].y * t, hAt = (o, k, t) => o.pts[k].hw * (1 - t) + o.pts[k + 1].hw * t;
    const SH = []; let nCut = 0;
    for (const w of car) {const P = w.pts, sw = score(w), raw = [P.map(() => 0), P.map(() => 0)], rsh = [P.map(() => 0), P.map(() => 0)];   // rsh：收到最窄还叠着，整条往另一侧挪的量（按哪一侧叠着分开记）
      P.forEach((p, k) => {const tx = p.nz, tz = -p.nx;
        for (const [si, sg] of [[0, 1], [1, -1]]) {const nx = p.nx * sg, nz = p.nz * sg, ex = p.x + nx * p.hw, ez = p.z + nz * p.hw;
          for (const [o, ko] of S2.get(cellK(ex, ez)) || []) {if (o === w || score(o) < sw) continue; const r = prj(o, ko, ex, ez); if (r.t0 < -.05 || r.t0 > 1.05) continue; if (Math.abs(r.ux * tx + r.uz * tz) < .85) continue;
            const oh = hAt(o, ko, r.t); if (r.d >= oh + .3) continue; const dy = Math.abs(p.y - yAt(o, ko, r.t)); if (dy < .4 || dy > 5.9) continue;
            const ox = o.pts[ko].x + (o.pts[ko + 1].x - o.pts[ko].x) * r.t, oz = o.pts[ko].z + (o.pts[ko + 1].z - o.pts[ko].z) * r.t, q = (ox - p.x) * nx + (oz - p.z) * nz; if (q <= 0) continue;
            const need = p.hw - (q - oh - .3), c = Math.min(p.hw - 1.9, need); if (c > raw[si][k]) raw[si][k] = c; const sh = Math.min(4, need - c); if (sh > rsh[si][k]) rsh[si][k] = sh;}}});
      if (!raw[0].some(v => v > 0) && !raw[1].some(v => v > 0)) continue;
      const fix = P.map((p, k) => k === 0 || k === P.length - 1 || NW[p.n].size > 1);
      const smooth = (R, cap) => P.map((p, k) => {let c = 0; P.forEach((q, j) => {if (R[j] > 0) c = Math.max(c, R[j] - .15 * Math.abs(q.s - p.s));}); P.forEach((q, j) => {if (fix[j]) c = Math.min(c, .15 * Math.abs(q.s - p.s));}); return Math.max(0, Math.min(c, cap(p)));});
      const cut = raw.map(R => smooth(R, p => p.hw - 1.9)), mv = rsh.map(R => smooth(R, () => 4));
      P.forEach((p, k) => {const c0 = cut[0][k], c1 = cut[1][k]; if (c0 + c1 + mv[0][k] + mv[1][k] < .01) return; const sh = (c1 - c0) / 2 - mv[0][k] + mv[1][k]; p.x += p.nx * sh; p.z += p.nz * sh; p.hw -= (c0 + c1) / 2; nCut++;});}
    ST.narrow = nCut;}
  if (!/oldapron/.test(Q)) fitApproaches(car,NW,G0,ST);

  // ---------- 4. 人行天桥：高度照数据，跨车行桥面的地方让开（layer 高 / 本来在上面的抬到车行桥面 + 6 米，在下面的压到 − 5.9 米但不低于地面 + 5.5 米，两头按 25% 顺下）----------
  {const CG = new Map(); for (const w of car) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1]; gridAdd(CG, a.x, a.z, b.x, b.z, w.w / 2 + 1, [w, a, b]);}
    let lifted = 0; for (const w of ways) {if (!w.foot) continue; const P = w.pts, lo = P.map(() => -1e9), hi = P.map(() => 1e9);
      P.forEach((p, k) => {for (const [o, a, b] of CG.get(cellK(p.x, p.z)) || []) {const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) > o.w / 2 + w.w / 2 + .5) continue; const yc = a.y + (b.y - a.y) * t; if (Math.abs(p.y - yc) >= 5.9) continue;
        if (w.layer > o.layer || (w.layer === o.layer && p.y >= yc)) lo[k] = Math.max(lo[k], yc + 6);
        else {const g = G0(p.x, p.z) + 5.5; if (yc - 5.9 >= g) hi[k] = Math.min(hi[k], yc - 5.9); else lo[k] = Math.max(lo[k], yc + 6);}}});
      if (lo.every(v => v < -1e8) && hi.every(v => v > 1e8)) continue;
      const ny = P.map(p => {let up = -1e9, dn = 1e9; P.forEach((q, j) => {const d = Math.abs(q.s - p.s) * .25; if (lo[j] > -1e8) up = Math.max(up, lo[j] - d); if (hi[j] < 1e8) dn = Math.min(dn, hi[j] + d);}); return Math.min(Math.max(p.y, up), dn);});
      P.forEach((p, k) => {if (Math.abs(ny[k] - p.y) > .01) {p.y = ny[k]; lifted++;}});}
    ST.footLift = lifted;}

  // ---------- 5. 能开的面（桥面带 + 导流区）：一个网格，护栏、标线、桥墩、碰撞都查它 ----------
  const SURF = new Map(), SI = [];
  const addSurf = it => {SI.push(it); gridAdd(SURF, it.ax, it.az, it.bx, it.bz, Math.max(it.ha, it.hb) + 1.5, it);};
  for (const w of car) for (let k = 0; k + 1 < w.pts.length; k++) {const a = w.pts[k], b = w.pts[k + 1]; addSurf({w, k, ax: a.x, az: a.z, bx: b.x, bz: b.z, ay: a.y, by: b.y, ha: a.hw, hb: b.hw, f: k === 0, l: k === w.pts.length - 2});}
  const onIt = (it, x, z) => {const dx = it.bx - it.ax, dz = it.bz - it.az, L2 = dx * dx + dz * dz || 1e-9, t0 = ((x - it.ax) * dx + (z - it.az) * dz) / L2; if ((it.f && t0 < -.02) || (it.l && t0 > 1.02)) return null; const t = Math.max(0, Math.min(1, t0));
    return {d: Math.hypot(it.ax + dx * t - x, it.az + dz * t - z), t, hw: it.ha + (it.hb - it.ha) * t, y: it.ay + (it.by - it.ay) * t};};
  // (x, z) 落在别的能开的面上（离边 inset 米以内不算）、高差 < tol：返回那一项
  const surfAt = (x, z, y, tol, skip, inset = 0, pred) => {for (const it of SURF.get(cellK(x, z)) || []) {if (it.w === skip) continue; const r = onIt(it, x, z); if (!r || r.d > r.hw - inset || Math.abs(r.y - y) >= tol) continue; if (pred && !pred(it, r)) continue; return it;} return null;};

  // ---------- 6. 分岔 / 汇入的导流区 + 分流鼻 ----------
  //   同一个节点出去的两条桥面（方向差 < 35°、同高），沿两条往外走：两块桥面从不再重叠到边缘缝宽 1.5 米这一段铺导流区（白色斜纹），缝到 1.5 米处是分流鼻
  const walk = (w, k0, dir, s) => {const P = w.pts; let acc = 0, k = k0; for (;;) {const k2 = k + dir; if (k2 < 0 || k2 >= P.length) return null; const a = P[k], b = P[k2], l = Math.abs(b.s - a.s) || .001;
    if (acc + l >= s) {const f = (s - acc) / l, nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f, nl = Math.hypot(nx, nz) || 1; return {x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, y: a.y + (b.y - a.y) * f, nx: nx / nl, nz: nz / nl, hw: a.hw + (b.hw - a.hw) * f};}
    acc += l; k = k2;}};
  const GORE = [], NOSE = [];
  {const BR = new Map(); for (const w of car) w.pts.forEach((p, k) => {if (NW[p.n].size < 2) return; for (const dir of [1, -1]) {const q = w.pts[k + dir]; if (!q) continue; const f = walk(w, k, dir, Math.min(8, w.len / 2)); if (!f) continue; const ux = f.x - p.x, uz = f.z - p.z, l = Math.hypot(ux, uz) || 1;
    if (!BR.has(p.n)) BR.set(p.n, []); BR.get(p.n).push({w, k, dir, ux: ux / l, uz: uz / l});}});
    for (const L of BR.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {const A = L[i], B = L[j]; if (A.w === B.w || A.ux * B.ux + A.uz * B.uz < Math.cos(35 * Math.PI / 180)) continue;
      let s0 = null, s1 = null, side = 0, sb = 0; const pa = [], pb = [];
      for (let s = 0; s <= 160; s += 1) {const a = walk(A.w, A.k, A.dir, s), b = walk(B.w, B.k, B.dir, s); if (!a || !b || Math.abs(a.y - b.y) > .5) break;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), gap = d - a.hw - b.hw; if (!side && d > .3) {side = Math.sign(dx * a.nx + dz * a.nz) || 1; sb = -Math.sign(dx * b.nx + dz * b.nz) || -side;} if (!side) continue;
        if (gap > -.05 && s0 === null) s0 = s;
        if (s0 !== null) {pa.push([a.x + a.nx * side * a.hw, a.y, a.z + a.nz * side * a.hw]); pb.push([b.x + b.nx * sb * b.hw, b.y, b.z + b.nz * sb * b.hw]);}
        if (s0 !== null && gap >= 1.5) {s1 = s; break;}}
      if (s0 === null || s1 === null || pa.length < 2) continue;
      GORE.push({pa, pb, A: A.w, B: B.w});
      for (let q = 0; q + 1 < pa.length; q++) {const m0 = [(pa[q][0] + pb[q][0]) / 2, (pa[q][1] + pb[q][1]) / 2, (pa[q][2] + pb[q][2]) / 2], m1 = [(pa[q + 1][0] + pb[q + 1][0]) / 2, (pa[q + 1][1] + pb[q + 1][1]) / 2, (pa[q + 1][2] + pb[q + 1][2]) / 2];
        const ha = Math.hypot(pa[q][0] - pb[q][0], pa[q][2] - pb[q][2]) / 2 + .35, hb = Math.hypot(pa[q + 1][0] - pb[q + 1][0], pa[q + 1][2] - pb[q + 1][2]) / 2 + .35;
        addSurf({w: null, gore: true, ax: m0[0], az: m0[2], bx: m1[0], bz: m1[2], ay: m0[1], by: m1[1], ha, hb});}
      const e1 = pa[pa.length - 1], e2 = pb[pb.length - 1];
      NOSE.push({a: e1, b: e2, c: [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2, (e1[2] + e2[2]) / 2], g: [(pa[0][0] + pb[0][0]) / 2, (pa[0][2] + pb[0][2]) / 2], wa: A.w.i, wb: B.w.i});}
    ST.gore = GORE.length;}

  // ---------- 7. 外轮廓：每条桥面两边每米判一次「是不是外边」 ----------
  //   外边 = 离地 > 0.3 米，而且：外面 0.9 米不是别的同高（差 < 0.5 米）能开的面、这一点也不在别的桥面里面 0.15 米以上（对方和这边高差 2.5 米以内：匝道贴着主线爬坡时主线的护栏不能杵在匝道车道上）
  //   外边装护栏、做桥身侧面；不是外边的（接着别的桥面）不装，那一截再往外补 0.9 米能开的窄条（两块路面边挨边时车轮不悬空）
  const CH = [], AUX = [], SMP = [], AG = new Map();
  const LOWOK = !!SMOOTH && !/oldsmooth/.test(Q);   // 地编 12-18：压在别的桥面上空 0.5 米以上的桥边也要护栏（原来当成「在人家车道里」不装，车从匝道边掉到主线上）
  //   第一遍：每米取样判一次
  for (const w of car) {const P = w.pts; for (const sg of [1, -1]) {const L = [];
    for (let k = 0; k + 1 < P.length; k++) {const a = P[k], b = P[k + 1], len = b.s - a.s, m = Math.max(1, Math.round(len));
      for (let j = (k ? 1 : 0); j <= m; j++) {const f = j / m, ex = a.x + a.nx * sg * a.hw + (b.x + b.nx * sg * b.hw - a.x - a.nx * sg * a.hw) * f, ez = a.z + a.nz * sg * a.hw + (b.z + b.nz * sg * b.hw - a.z - a.nz * sg * a.hw) * f, y = a.y + (b.y - a.y) * f;
        let ox = a.nx + (b.nx - a.nx) * f, oz = a.nz + (b.nz - a.nz) * f; const ol = Math.hypot(ox, oz) || 1; ox = ox / ol * sg; oz = oz / ol * sg;
        const ins = !!surfAt(ex, ez, y, 2.5, w, .15, LOWOK ? (it, r) => r.y > y - .5 : undefined), att = ins || !!surfAt(ex + ox * .9, ez + oz * .9, y, .5, w), up = y - G0(ex, ez);
        const q = {k, j, m, f, s: a.s + len * f, x: ex, z: ez, y, ox, oz, att, ins, up, wi: w.i}; L.push(q); if (att && up > .3) gridAdd(AG, ex, ez, ex, ez, 1.3, q);}}
    SMP.push({w, sg, L});}}
  //   第二遍：这边是外边、旁边 1.2 米内别的桥面那边判成「接着」的（两幅之间缝宽 0.4~0.6 米，一会探到一会探不到），这边也算接着，两边一致
  for (const {L} of SMP) for (const q of L) {if (q.att || q.up <= .3) continue; for (const o of (AG.get(cellK(q.x, q.z)) || [])) if (o.wi !== q.wi && Math.abs(o.y - q.y) < .5 && Math.hypot(o.x - q.x, o.z - q.z) < 1.2 && o.ox * q.ox + o.oz * q.oz < -.7 && (o.x - q.x) * q.ox + (o.z - q.z) * q.oz > -.2) {   /* 对方那条边和这条边面对面（法线相反、在这边外面） */q.att = true; q.flip = 1; break;}}
  //   第三遍：短于 4 米的一截（护栏一截、空一截来回跳）并到两边
  for (const {L} of SMP) {let i = 0; while (i < L.length) {const o = L[i].att || L[i].up <= .3; let e = i; while (e + 1 < L.length && (L[e + 1].att || L[e + 1].up <= .3) === o) e++;
      if (e - i < 3 && i > 0 && e < L.length - 1 && (L[i - 1].att || L[i - 1].up <= .3) === (L[e + 1].att || L[e + 1].up <= .3)) for (let t = i; t <= e; t++) if (L[t].up > .3 && !L[t].ins) L[t].att = !o;   /* 边落在别的桥面里面的不翻成护栏（护栏会杵在人家车道上） */
      i = e + 1;}}
  //   最后：连成护栏线、补窄条
  for (const {w, sg, L} of SMP) {const P = w.pts;
    let run = null; const flush = () => {if (run && run.length >= 2) CH.push({P: run, wi: w.i}); run = null;};
    let ar = null; const aux = () => {if (ar && ar.length >= 2) {const pts = ar.filter((q, t) => t === 0 || t === ar.length - 1 || t % 4 === 0); for (let t = 0; t + 1 < pts.length; t++) {const a = pts[t], b = pts[t + 1]; AUX.push({ax: a.x - a.ox * .1, az: a.z - a.oz * .1, bx: b.x - b.ox * .1, bz: b.z - b.oz * .1, ay: a.y, by: b.y, hw: .55, wi: w.i, gore: true, aux: true});}} ar = null;};   // 窄条按「接着」的那几米铺，不按整段
    for (const q of L) {const outer = !q.att && q.up > .3; if (q.att && q.up > .3) (ar = ar || []).push(q); else aux();
      if (outer) {const nz = (w.noise || []).some(([s0, s1, sd]) => sd === sg && q.s >= s0 && q.s <= s1); if (!run) run = []; const pt = {x: q.x, z: q.z, y: q.y, ox: q.ox, oz: q.oz, nz, wi: w.i}; if (!(q.j === 0 || q.j === q.m || q.f === 0 || !run.length || q.j % 4 === 0)) pt.minor = true; run.push(pt);}
      else flush();}
    aux(); flush();}
  // 去掉多余的点：直的地方只留每 4 米一个（原来的取样点），拐弯、首尾照留
  for (const h of CH) h.P = h.P.filter((p, q) => !p.minor || q === 0 || q === h.P.length - 1);
  // 首尾相接的护栏线接起来：线头 1 米内、高差 < 0.3 米、朝外方向一致
  const join = (A, ea, B, eb, mid = []) => {let a = A.P, b = B.P; if (ea === 0) a = a.slice().reverse(); if (eb === 1) b = b.slice().reverse(); A.P = [...a, ...mid, ...b]; B.dead = true;};
  const endsOf = () => {const E = []; CH.forEach((h, i) => {if (h.dead || h.closed) return; E.push({i, end: 0, p: h.P[0]}, {i, end: 1, p: h.P[h.P.length - 1]});}); return E;};
  // 分流鼻：两侧离鼻子最近的线头（3 米内）用半圆连起来，半圆朝导流区那边鼓（鼻子尖对着来车）
  let nNose = 0;
  for (const N of NOSE) {const E = endsOf(); let ba = null, bb = null;
    for (const e of E) {const da = Math.hypot(e.p.x - N.a[0], e.p.z - N.a[2]), db = Math.hypot(e.p.x - N.b[0], e.p.z - N.b[2]); if (e.p.wi === N.wa && da < 3 && (!ba || da < ba[0])) ba = [da, e]; if (e.p.wi === N.wb && db < 3 && (!bb || db < bb[0])) bb = [db, e];}
    if (!ba || !bb || ba[1].i === bb[1].i) continue; const pa = ba[1].p, pb = bb[1].p, cx = (pa.x + pb.x) / 2, cz = (pa.z + pb.z) / 2, r = Math.hypot(pa.x - pb.x, pa.z - pb.z) / 2; if (r < .3 || Math.abs(pa.y - pb.y) > .6) continue;
    const a0 = Math.atan2(pa.z - cz, pa.x - cx), dir = Math.sign(Math.cos(a0 + Math.PI / 2) * (N.g[0] - cx) + Math.sin(a0 + Math.PI / 2) * (N.g[1] - cz)) || 1, mid = [];
    for (let q = 1; q < 8; q++) {const t = a0 + dir * Math.PI * q / 8; mid.push({x: cx + Math.cos(t) * r, z: cz + Math.sin(t) * r, y: pa.y + (pb.y - pa.y) * q / 8, ox: -Math.cos(t), oz: -Math.sin(t), wi: pa.wi, nose: true});}
    join(CH[ba[1].i], ba[1].end, CH[bb[1].i], bb[1].end, ba[1].end === 0 ? mid.slice().reverse() : mid); N.done = true; nNose++;}
  ST.nose = nNose;
  {let nj = 0; for (let pass = 0; pass < 8; pass++) {const E = endsOf(), used = new Set(), nj0 = nj;   // 一条线两头都可能要接：一遍一遍接到没有可接的
    for (const e of E) {if (used.has(e.i)) continue; let best = null; for (const f of E) {if (f.i === e.i || used.has(f.i)) continue; const d = Math.hypot(f.p.x - e.p.x, f.p.z - e.p.z); if (d > 2.5 || Math.abs(f.p.y - e.p.y) > .3 || e.p.ox * f.p.ox + e.p.oz * f.p.oz < .5) continue; if (d > 1 && Math.abs(((f.p.x - e.p.x) * (e.p.ox + f.p.ox) + (f.p.z - e.p.z) * (e.p.oz + f.p.oz)) / 2 / d) > .6) continue;   /* 1~2.5 米的（拐角外侧）只接顺着桥边的 */ if (!best || d < best[0]) best = [d, f];}
      if (best) {join(CH[e.i], e.end, CH[best[1].i], best[1].end); used.add(e.i); used.add(best[1].i); nj++;}}
    if (nj === nj0) break;}
    ST.railJoin = nj;}
  // 两幅之间的缝：缝窄的地方两边都不装（铺窄条），缝变宽装护栏；两边护栏在这儿断开的线头（2.6 米内、面对面、同高）横着连起来，把缝口封上
  {const E = endsOf(), used = new Set(); let nc = 0; const tan = e => {const P = CH[e.i].P, q = e.end ? P[P.length - 2] : P[1]; const dx = e.p.x - q.x, dz = e.p.z - q.z, L = Math.hypot(dx, dz) || 1; return [dx / L, dz / L];};
    for (const e of E) {if (used.has(e.i) || CH[e.i].P.length < 2) continue; let best = null; const te = tan(e);
      for (const f of E) {if (f.i === e.i || used.has(f.i) || f.p.wi === e.p.wi || CH[f.i].P.length < 2) continue; const dx = f.p.x - e.p.x, dz = f.p.z - e.p.z, d = Math.hypot(dx, dz); if (d > 2.6 || d < .2 || Math.abs(f.p.y - e.p.y) > .3 || e.p.ox * f.p.ox + e.p.oz * f.p.oz > -.5) continue;
        const tf = tan(f); if (te[0] * tf[0] + te[1] * tf[1] < .5 || Math.abs((dx * te[0] + dz * te[1]) / d) > .7) continue; if (!best || d < best[0]) best = [d, f];}
      if (best) {join(CH[e.i], e.end, CH[best[1].i], best[1].end); used.add(e.i); used.add(best[1].i); nc++;}}
    ST.railClose = nc;}
  // 墙段：朝外法线 = 前进方向往左转 90°（整条线反着走的倒过来，墙顶、扶手的面才朝上）
  const BC = [];
  for (const h of CH) {if (h.dead) continue; let P = []; for (const p of h.P) if (!P.length || Math.hypot(p.x - P[P.length - 1].x, p.z - P[P.length - 1].z) > .05) P.push(p); if (P.length < 2) continue;
    let tl = 0; for (let q = 0; q + 1 < P.length; q++) tl += Math.hypot(P[q + 1].x - P[q].x, P[q + 1].z - P[q].z); if (tl < .8) continue;   // 不到 0.8 米的碎段不做
    {const a = P[0], b = P[1], tx = b.x - a.x, tz = b.z - a.z; if (a.ox * -tz + a.oz * tx < 0) P.reverse();}
    for (let q = 0; q + 1 < P.length; q++) {const a = P[q], b = P[q + 1]; if (Math.hypot(b.x - a.x, b.z - a.z) < .05) continue;
      BC.push({wi: b.wi, p0: [a.x, a.z], p1: [b.x, b.z], a: {y: a.y, nx: a.ox, nz: a.oz}, b: {y: b.y, nx: b.ox, nz: b.oz}, nz: !!(a.nz && b.nz), first: q === 0, last: q === P.length - 2, nose: !!(a.nose || b.nose)});}}
  ST.railSegs = BC.length;

  // ---------- 8. 桥面、桥身（顶面法线一律朝上，同一种沥青，平面叠着的同高两块看不出接缝）----------
  const top = [], side = [], piers = [], segs = [];
  // 桥面下方 0.06~1.4 米内最近的别的桥面：桥身往下做到那儿收住，不插进下层路面
  const below = (x, z, y, wi) => {let best = null; for (const it of SURF.get(cellK(x, z)) || []) {if (it.w && it.w.i === wi) continue; const r = onIt(it, x, z); if (!r || r.d > r.hw) continue; if (r.y < y - .06 && r.y > y - 1.4 && (best === null || r.y > best)) best = r.y;} return best;};
  const bot = (x, z, y, wi) => {const b = below(x, z, y, wi); return b == null ? y - 1.4 : Math.max(y - 1.4, Math.min(b + .02, y - .06));};
  // 横坡（地编 12-18）：落地那截两边地面一高一低时，高的那边桥面边跟着抬（最多 0.8 米），不让地面从路中间冒出来。量就是地面比桥面高的那点，车本来就走在两者高的上面
  for (const w of car) for (const p of w.pts) {p.eL = p.eR = 0; if (!LOWOK) continue; for (const sg of [1, -1]) {const d = Math.max(ground(p.x + p.nx * p.hw * sg, p.z + p.nz * p.hw * sg) - p.y, (ground(p.x + p.nx * p.hw * sg * .5, p.z + p.nz * p.hw * sg * .5) - p.y) * 2) + .05; if (d > 0 && d < 1.6) p[sg > 0 ? 'eL' : 'eR'] = Math.min(d, .8);}}
  for (const w of car) {const P = w.pts;
    for (let k = 0; k + 1 < P.length; k++) {const a = P[k], b = P[k + 1];
      const aL = [a.x + a.nx * a.hw, a.z + a.nz * a.hw], aR = [a.x - a.nx * a.hw, a.z - a.nz * a.hw], bL = [b.x + b.nx * b.hw, b.z + b.nz * b.hw], bR = [b.x - b.nx * b.hw, b.z - b.nz * b.hw];
      if (a.eL || a.eR || b.eL || b.eR) for (const [u, v, ua, va] of [[aL, bL, a.eL, b.eL], [aR, bR, a.eR, b.eR]]) top.push(a.x, a.y, a.z, v[0], b.y + va, v[1], u[0], a.y + ua, u[1], a.x, a.y, a.z, b.x, b.y, b.z, v[0], b.y + va, v[1]);
      else top.push(aL[0], a.y, aL[1], bR[0], b.y, bR[1], aR[0], a.y, aR[1], aL[0], a.y, aL[1], bL[0], b.y, bL[1], bR[0], b.y, bR[1]);
      if (a.y - G0(a.x, a.z) > 1.2 || b.y - G0(b.x, b.z) > 1.2) {const dA = bot(a.x, a.z, a.y, w.i), dB = bot(b.x, b.z, b.y, w.i); side.push(aL[0], dA, aL[1], aR[0], dA, aR[1], bR[0], dB, bR[1], aL[0], dA, aL[1], bR[0], dB, bR[1], bL[0], dB, bL[1]);}
      segs.push({ax: a.x, az: a.z, bx: b.x, bz: b.z, ay: a.y, by: b.y, ar: a.yr, br: b.yr, hw: (a.hw + b.hw) / 2 - .45, wi: w.i, f: k === 0, l: k === P.length - 2});}}
  // 桥身侧面：沿护栏线（就是外轮廓）往下 1.4 米
  for (const c of BC) {const [x0, z0] = c.p0, [x1, z1] = c.p1, d0 = bot(x0, z0, c.a.y, c.wi), d1 = bot(x1, z1, c.b.y, c.wi);
    side.push(x0, d0, z0, x1, c.b.y, z1, x0, c.a.y, z0, x0, d0, z0, x1, d1, z1, x1, c.b.y, z1);}
  // 导流区路面
  const goreTop = [], hatch = [];
  for (const g of GORE) {const {pa, pb} = g; for (let q = 0; q + 1 < pa.length; q++) goreTop.push(...pa[q], ...pa[q + 1], ...pb[q + 1], ...pa[q], ...pb[q + 1], ...pb[q]);
    for (let q = 0; q + 3 < pa.length; q += 3) {const a = pa[q], b = pb[q + 3], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, ox = -dz / l * .15, oz = dx / l * .15;
      hatch.push(a[0] - ox, a[1] + .04, a[2] - oz, b[0] + ox, b[1] + .04, b[2] + oz, b[0] - ox, b[1] + .04, b[2] - oz, a[0] - ox, a[1] + .04, a[2] - oz, a[0] + ox, a[1] + .04, a[2] + oz, b[0] + ox, b[1] + .04, b[2] + oz);}
    for (let q = 0; q + 1 < pa.length; q++) segs.push({ax: (pa[q][0] + pb[q][0]) / 2, az: (pa[q][2] + pb[q][2]) / 2, bx: (pa[q + 1][0] + pb[q + 1][0]) / 2, bz: (pa[q + 1][2] + pb[q + 1][2]) / 2, ay: (pa[q][1] + pb[q][1]) / 2, by: (pa[q + 1][1] + pb[q + 1][1]) / 2, hw: Math.hypot(pa[q + 1][0] - pb[q + 1][0], pa[q + 1][2] - pb[q + 1][2]) / 2 + .3, wi: g.A.i, gore: true});}
  segs.push(...AUX);
  // 有些桥边原先只注册了 AUX 碰撞条。按外法线寻找同标高、平行的另一幅，
  // 让两条边之间有可见板面。保留真正的河道、上下匝道和跨层空间。
  if (!/oldpaint/.test(Q)) {
    const addPanel=(a,b,ua,ub,va,vb)=>{
      const point=(p,u)=>[p.x+p.ox*u,p.y-.018,p.z+p.oz*u];
      const A=point(a,ua),B=point(b,ub),C=point(b,vb),D=point(a,va);
      top.push(...A,...B,...C,...A,...C,...D);
    };
    let joined=0;
    for (const {w,L} of SMP) {
      const named=w.m.nm==='演武大桥';
      function extension(q){
        if(q.ins||q.up<.12)return 0;
        const parallel=it=>it.w&&it.w.m.nm===w.m.nm&&
          Math.abs((it.bx-it.ax)*q.ox+(it.bz-it.az)*q.oz)<.26*Math.hypot(it.bx-it.ax,it.bz-it.az);
        const reach=named?6:1.55;
        const it=surfAt(q.x+q.ox*reach,q.z+q.oz*reach,q.y,named?10:.54,w,0,parallel);
        if(!it)return q.att?1.06:0;
        const r=onIt(it,q.x+q.ox*reach,q.z+q.oz*reach);
        // 演武双幅会逐渐分层，落差大的地方只从低侧接到挡墙底部，不让高侧伸出悬空路面。
        if(q.y-r.y>.5)return 0;
        return Math.max(q.att?1.06:0,Math.min(reach+.18,reach-r.hw+r.d+.23));
      }
      let last=0;
      for (let i=0;i<L.length;i++) {
        const a=L[i-1], b=L[i], wide=extension(b);
        if(i && (wide>0||last>0)) {
          const u=last||wide, v=wide||last;
          addPanel(a,b,-.12,-.12,u,v);
          if(!named && !a.att&&!b.att && Math.max(u,v)<1.65)segs.push({ax:a.x+.5*u*a.ox,az:a.z+.5*u*a.oz,bx:b.x+.5*v*b.ox,bz:b.z+.5*v*b.oz,ay:a.y,by:b.y,hw:.55+Math.max(u,v)*.5,wi:w.i,aux:true,gore:true});
          joined++;
        }
        last=wide;
      }
    }
    // 相邻折线在同一桥头各用自己的法线，宽度相同时仍会留下三角缺口。
    const ends = new Map();
    for (const w of car) for (const p of [w.pts[0],w.pts.at(-1)]) {
      const peers=ends.get(p.n)||[];
      for(const b of peers){
        if(Math.abs(p.y-b.y)>.18||Math.hypot(p.x-b.x,p.z-b.z)>.1)continue;
        const dir=p.nx*b.nx+p.nz*b.nz>=0?1:-1;
        for(const sign of [-1,1])
          top.push(p.x,p.y-.012,p.z,p.x+p.nx*p.hw*sign,p.y-.012,p.z+p.nz*p.hw*sign,b.x+b.nx*b.hw*sign*dir,b.y-.012,b.z+b.nz*b.hw*sign*dir);
      }
      peers.push(p);ends.set(p.n,peers);
    }
    ST.seams=joined;
  }

  // 分流鼻前的防撞桶
  const barrels = []; for (const N of NOSE) {if (!N.done) continue; const ex = N.a[0] - N.b[0], ez = N.a[2] - N.b[2], el = Math.hypot(ex, ez) || 1, gx = N.g[0] - N.c[0], gz = N.g[1] - N.c[2], gl = Math.hypot(gx, gz) || 1;
    for (const [u, v] of [[.9, 0], [2.1, -.5], [2.1, .5]]) barrels.push([N.c[0] + gx / gl * u + ex / el * v, N.c[1], N.c[2] + gz / gl * u + ez / el * v]);}
  // 桥墩：每 30 米一处，离地 3 米以上才立；宽桥两根柱子 + 盖梁，窄的一根；墩位落在下层桥面上的不立（不戳穿下面的路）、落在同高主线桥面里的不立（主线的墩管）
  for (const w of car) {const P = w.pts; if (/海沧大桥/.test(w.m.nm || '') && !/oldhaicang/.test(Q)) {/* 悬索段在下面按 x 排除 */}
    for (let k = 0; k + 1 < P.length; k++) {const a = P[k], b = P[k + 1]; if (Math.floor(a.s / 30) === Math.floor(b.s / 30) && k) continue;
      if (/海沧大桥/.test(w.m.nm || '') && a.x > -2665 && a.x < -1547 && a.z < -5930 && a.z > -6030) continue;   // 海沧大桥悬索段：两座塔就是支点
      const g = G0(a.x, a.z); if (a.y - g < 3) continue;
      if (surfAt(a.x, a.z, a.y, 1, w, 0, it => it.w && score(it.w) > score(w))) continue;
      const cols = a.hw >= 5 ? [-a.hw * .5, a.hw * .5] : [0];
      const pierce = (x, z) => {for (const it of SURF.get(cellK(x, z)) || []) {if (it.w === w) continue; const r = onIt(it, x, z); if (r && r.d <= r.hw + 1.2 && r.y < a.y - 1 && r.y > g - .5) return true;} return false;};
      if (cols.some(o => pierce(a.x + a.nx * o, a.z + a.nz * o))) continue;
      piers.push({x: a.x, z: a.z, y1: a.y - 1.4, y0: Math.min(ground(a.x, a.z), -4), hw: a.hw, cols, nx: a.nx, nz: a.nz});}}

  // ---------- 9. 标线（和地面马路同一套规则：双向中间两道黄实线、车道间白虚线、两边白实线；线宽 0.15、虚线 3 画 6 空）----------
  //   落在「主」那条路面里的不画（匝道并进主线那截、同路两幅叠着的那截）；导流区里不画；外面接着别的同高桥面的那条边线画成虚线
  // 诊断只在命令行核对时打开。区分主动避让与意外断线。
  if(/auditEdges/.test(Q))ST.edgeSkips={};
  const MK = new Map(), YL = [.95, .74, .22], WH = [.95, .95, .92];
  const hidden = (x, z, y, w) => !!surfAt(x, z, y, .6, w, .1, it => it.gore || (MASTER.has(w.i + '|' + it.w.i) ? MASTER.get(w.i + '|' + it.w.i) === it.w.i : score(it.w) > score(w)));
  for (const w of car) {const m = w.m, wd = w.busDeck?w.w-1.4:w.stdLanes ? w.stdLanes * 3.5 + (w.stdEmg || 0) : w.w - 1; if (!w.busDeck&&(/^(service|living_street)/.test(m.hw || '') || (!w.stdLanes && wd < 6))) continue;
    const one = w.stdLanes ? w.stdOne : m.one === 'yes' || m.one === '-1' || w.main, lanes = w.stdLanes || (one ? Math.max(1, Math.round(wd / 3.4)) : Math.max(2, 2 * Math.round(wd / 6.8))), LN = [];
    if (!one) {LN.push([-.15, 0, YL], [.15, 0, YL]); const per = Math.max(1, lanes >> 1); for (let k = 1; k < per; k++) for (const sd of [-1, 1]) LN.push([sd * k * (wd / 2) / per, 1, WH]);}
    else if (w.stdEmg) {const sd = m.one === '-1' ? -1 : 1; LN.push([sd * (wd / 2 - w.stdEmg), 0, WH]);}
    else for (let k = 1; k < lanes; k++) LN.push([-wd / 2 + k * wd / lanes, 1, WH]);
    if (w.stdLanes) for (const sd of [-1, 1]) LN.push([sd * wd / 2, 0, WH, sd]); else if (/^(trunk|primary|secondary)$/.test(m.hw || '') || w.main) for (const sd of [-1, 1]) LN.push([sd * (wd / 2 - .5), 0, WH, sd]);
    const P = w.pts;
    const tidy=!/oldpaint/.test(Q), ramp=tidy && (isLink(w)||!m.nm);
    // 两端虚线的起画位置都从地面图块取得。方向相反的已在测量时反相。
    const dividers=LN.filter(l=>l[1]).sort((a,b)=>a[0]-b[0]);
    for (const [off, dash0, c, edge] of LN) {
      const slot=dividers.findIndex(l=>l[0]===off);
      const inner=slot>=0 || (w.stdEmg && !edge);
      const entry=end=> {
        const q=w.aprons?.[end];
        if(!q || !inner) return null;
        const lane=q.lanes[Math.max(0,slot)];
        if(lane)return {off:lane[0],phase:lane[1]};
        // 地面没有应急带或少一条车道时，新线从边线内侧逐渐分出。
        const split=w.stdEmg || q.lanes.length>0;
        return {off:split ? Math.sign(off)*(q.hw-.5) : off*q.hw*2/w.w, split};
      };
      const from=entry(0), to=entry(1);
      const phase=from?.phase ?? (to?.phase != null ? to.phase-w.len : 0);
      const correction=from?.phase!=null && to?.phase!=null && w.len>30 ? to.phase-phase-w.len : 0;
      const rate=1+(correction-9*Math.round(correction/9))/w.len;
      for (let k = 0; k + 1 < P.length; k++) {const a = P[k], b = P[k + 1], len = b.s - a.s; if (len < .01) continue;
      // 边线：外面接着别的同高桥面（匝道并进来那截）画成虚线
      // 在连接地面边线的入口先留出连续实线。真正与别的桥面重叠时仍由下面的优先级去重。
      const mouth=(a.apron||0)>.97 || (b.apron||0)>.97;
      const dash = dash0 || (edge && !mouth && !!surfAt((a.x + b.x) / 2 + (a.nx + b.nx) / 2 * edge * ((a.hw + b.hw) / 2 + .6), (a.z + b.z) / 2 + (a.nz + b.nz) / 2 * edge * ((a.hw + b.hw) / 2 + .6), (a.y + b.y) / 2, .5, w));
      const pcs = [];
      if (!dash) pcs.push([a.s,b.s]);
      else {
        let s0=a.s;
        while(s0<b.s-.01){
          const ph=(((s0*rate+phase)%9)+9)%9;
          if(ph<3){
            const s1=Math.min(b.s,s0+(3-ph)/rate);
            if(s1-s0>.001)pcs.push([s0,s1]);
            s0=s1+.001;
          } else s0+=(9-ph)/rate+.00001;
        }
      }
      for (const [s0, s1] of pcs) {
        const f0=(s0-a.s)/len, f1=(s1-a.s)/len;
        const joint=(s0+s1)<w.len?from:to;
        if(joint?.split && (a.apron||0)>.94 && (b.apron||0)>.94)continue;
        const at=f=>{
          const nx=a.nx+(b.nx-a.nx)*f, nz=a.nz+(b.nz-a.nz)*f, l=Math.hypot(nx,nz)||1;
          const hw=a.hw+(b.hw-a.hw)*f, blend=(a.apron||0)*(1-f)+(b.apron||0)*f;
          const nominal=off*hw*2/w.w;
          let o=nominal;
          if(edge)o+=blend*(edge*(hw-.5)-nominal);
          else if(joint)o+=blend*(joint.off-nominal);
          else if(c===YL && blend)o+=blend*(off-nominal);
          const e=o>0?a.eL+(b.eL-a.eL)*f:a.eR+(b.eR-a.eR)*f;
          const x=a.x+(b.x-a.x)*f+nx/l*o, z=a.z+(b.z-a.z)*f+nz/l*o;
          const y=a.y+(b.y-a.y)*f+.04+e*Math.min(1,Math.abs(o)/hw);
          return [x,blend ? Math.max(y,G0(x,z)+.05) : y,z];
        };
        const A = at(f0), B = at(f1), fm = at((f0 + f1) / 2); const audit=ST.edgeSkips&&edge&&(s0<.001||s1>w.len-.001)?[w.m.id,+(s0>.001),edge].join(','):null;
        if (hidden(fm[0], fm[2], fm[1] - .04, w)) {if(audit)ST.edgeSkips[audit]='主路或导流区覆盖';continue;}
        // 落地那一截（离地 0.96 米以内）原来一律不画，线到落地口就断；现在只有和别的匝道斜着交叠的地方才不画
        if (ramp && fm[1] - G0(fm[0],fm[2]) < .96 && (/oldramppaint/.test(Q) || surfAt(fm[0], fm[2], fm[1], .9, w, -.3, it => it.w && Math.abs((it.bx - it.ax) * (b.z - a.z) - (it.bz - it.az) * (b.x - a.x)) > .17 * len * Math.hypot(it.bx - it.ax, it.bz - it.az)))) {if(audit)ST.edgeSkips[audit]='落地交叉';continue;}
        // 演武路下桥处，三股匝道汇成两车道；汇合范围内只在外沿留边线。
        if (ramp && Math.hypot(fm[0]+404,fm[2]-739)<26) {
          if(!edge || surfAt(fm[0],fm[2],fm[1],2.5,w,-1.5)){if(audit)ST.edgeSkips[audit]='演武路合流';continue;}
        }
        if (tidy && edge && surfAt(fm[0],fm[2],fm[1],.48,w,.16)) {if(audit)ST.edgeSkips[audit]='邻幅重叠';continue;}
        const dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1, ox = -dz / l * .075, oz = dx / l * .075, ck = Math.floor(A[0] / 300) + ',' + Math.floor(A[2] / 300);
        if (!MK.has(ck)) MK.set(ck, {pos: [], col: []}); const {pos, col} = MK.get(ck);
        pos.push(A[0] - ox, A[1], A[2] - oz, B[0] + ox, B[1], B[2] + oz, B[0] - ox, B[1], B[2] - oz, A[0] - ox, A[1], A[2] - oz, A[0] + ox, A[1], A[2] + oz, B[0] + ox, B[1], B[2] + oz);
        for (let q = 0; q < 6; q++) col.push(...c);}}}}

  // ---------- 10. 人行天桥：桥面、桥身、两边矮墙 + 钢管（照原来的样子）----------
  // 演武立交下三条实测步行线。现有中心线保留，最外侧转弯向两边平缓展开。
  const lookout=new Set([488970153,488970155,1178645233]);
  if(!/[?&]oldyanwu\b/.test(Q))for(const w of ways){
    if(!w.foot||!lookout.has(w.m?.id))continue;
    w.yanwu=true;
    for(const p of w.pts){
      const taper=Math.min(1,p.s/28,(w.len-p.s)/28);
      const main=w.m.id===488970153;
      // 海堤接头原数据末端为 0.05 米，低于本游戏 2 米的岸线，沿末段缓坡抬至岸上。
      if(w.m.id===488970155)p.y=Math.max(p.y,1.65+.4*Math.max(0,1-(w.len-p.s)/39));
      else p.y=Math.max(p.y,1.65);
      const bay=main?10.6*Math.exp(-(((p.s-211)/51)**2)):0;
      p.hw=1.9+Math.max(0,taper)*((main?3.42:2.08)+bay);
    }
  }
  const ftop = [], fside = [], fpar = [], frail = [];
  for (const w of ways) {if (!w.foot) continue; const P = w.pts;
    for (let k = 0; k + 1 < P.length; k++) {const a = P[k], b = P[k + 1], ha = a.hw, hb = b.hw;
      const aL = [a.x + a.nx * ha, a.z + a.nz * ha], aR = [a.x - a.nx * ha, a.z - a.nz * ha], bL = [b.x + b.nx * hb, b.z + b.nz * hb], bR = [b.x - b.nx * hb, b.z - b.nz * hb];
      ftop.push(aL[0], a.y, aL[1], bR[0], b.y, bR[1], aR[0], a.y, aR[1], aL[0], a.y, aL[1], bL[0], b.y, bL[1], bR[0], b.y, bR[1]);
      if (a.y - G0(a.x, a.z) > 1.2) {const dA = a.y - 1.2, dB = b.y - 1.2; for (const [p0, p1] of [[aL, bL], [aR, bR]]) fside.push(p0[0], dA, p0[1], p1[0], b.y, p1[1], p0[0], a.y, p0[1], p0[0], dA, p0[1], p1[0], dB, p1[1], p1[0], b.y, p1[1]); fside.push(aL[0], dA, aL[1], aR[0], dA, aR[1], bR[0], dB, bR[1], aL[0], dA, aL[1], bR[0], dB, bR[1], bL[0], dB, bL[1]);}
      for (const [p0, p1, sg] of [[aL, bL, 1], [aR, bR, -1]]) {const ix = -sg * a.nx * .35, iz = -sg * a.nz * .35, jx = -sg * b.nx * .35, jz = -sg * b.nz * .35;
        const box = (h0, h1, i0, i1, arr) => {const A0 = [p0[0] + ix * i0, p0[1] + iz * i0], A1 = [p0[0] + ix * i1, p0[1] + iz * i1], B0 = [p1[0] + jx * i0, p1[1] + jz * i0], B1 = [p1[0] + jx * i1, p1[1] + jz * i1];
          for (const [X, Z] of [[A0, B0], [A1, B1]]) arr.push(X[0], a.y + h0, X[1], Z[0], b.y + h1, Z[1], X[0], a.y + h1, X[1], X[0], a.y + h0, X[1], Z[0], b.y + h0, Z[1], Z[0], b.y + h1, Z[1]);
          arr.push(A0[0], a.y + h1, A0[1], A1[0], a.y + h1, A1[1], B1[0], b.y + h1, B1[1], A0[0], a.y + h1, A0[1], B1[0], b.y + h1, B1[1], B0[0], b.y + h1, B0[1]);};
        if(!w.yanwu){box(-.05, .9, 0, 1, fpar); box(1.05, 1.15, .3, .7, frail);}}
      segs.push({ax: a.x, az: a.z, bx: b.x, bz: b.z, ay: a.y, by: b.y, ar: a.yr, br: b.yr, hw: (ha + hb) / 2 - .45, wi: w.i, f: k === 0, l: k === P.length - 2});}}

  clearPierWalks(piers,ways);
  // 调试：残留的叠着又不同高的点（位置），交叉净空不够的点
  const BAD = []; for (const s of SEP) {const d = Y[s.n] - yOn(s.B, s.kb, s.t, Y); if (d < CLR - .3) BAD.push(['sep', +NX[s.n].toFixed(1), +NZ[s.n].toFixed(1), +d.toFixed(2), s.A.i, s.B.i]);}
  return {ways, car, lowFoot, segs, top, side, goreTop, hatch, BC, marks: MK, piers, barrels, ftop, fside, fpar, frail, GORE, NOSE, ST, BAD, surfAt, score};
}
// 栈道和车行桥源数据的宽度不同。栈道按观景需求加宽后，重新核对桥下净空。
// 只调整压在栈道范围内的桥墩。中心在通道内时，用横跨两侧的门架托回原桥面。
// 柱在边缘相切时只将盖梁随柱横移，避免两根立柱挤到同一侧。
// deck_smooth.json：{n: 节点数, h: 原始坐标校验, x/z: [平面挪动，毫米], y: [高度，毫米，差分存]}，按节点顺序。桥面数据换过（校验对不上）就整份不用
export const nodeHash = (NX, NZ) => {let h = 0; for (let n = 0; n < NX.length; n++) h = (Math.imul(h, 31) + Math.round(NX[n] * 2) * 7 + Math.round(NZ[n] * 2)) | 0; return h;};
export function clearPierWalks(piers,ways){
  const paths=ways.filter(w=>w.yanwu);
  if(!paths.length)return;
  const strips=[];
  for(const w of paths)for(let i=1;i<w.pts.length;i++){
    const a=w.pts[i-1],b=w.pts[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    if(len>.001)strips.push({a,b,len,nx:-dz/len,nz:dx/len});
  }
  const near=(x,z)=>{
    let best=null;
    for(const r of strips){
      const {a,b,nx,nz,len}=r,u=x-a.x,v=z-a.z;
      if(Math.abs(u)>30||Math.abs(v)>30)continue;
      const d=Math.min(len,Math.max(0,u*nz-v*nx)),X=a.x+nz*d,Z=a.z-nx*d;
      const distance=Math.hypot(x-X,z-Z);
      if(!best||best.distance>distance)best={X,Z,nx,nz,distance,hw:a.hw+(b.hw-a.hw)*d/len,
        y:a.y+(b.y-a.y)*d/len,sign:u*nx+v*nz>=0?1:-1};
    }
    return best;
  };
  for(const p of piers){
    if(p.x< -674||p.z<620||p.z>965||p.x> -285)continue;
    const radius=p.cols.length===1?1.6:1.4;
    let hit=null;
    for(const o of p.cols){
      const r=near(p.x+p.nx*o,p.z+p.nz*o);
      if(!r||r.y+2.9>p.y1)continue;
      const overlap=r.hw+radius-r.distance;
      if(overlap>0&&(!hit||overlap>hit.overlap))hit={...r,overlap};
    }
    if(!hit)continue;
    const r=near(p.x,p.z);
    if(!r)continue;
    if(r.distance<r.hw+1){
      const span=r.hw+1.83;
      p.x=r.X;p.z=r.Z;p.nx=r.nx;p.nz=r.nz;
      p.cols=[-span,span];p.hw=Math.max(p.hw,(span+1.1)/.8);
    }else{
      const shift=hit.sign*(hit.overlap+.2);
      p.x+=hit.nx*shift;p.z+=hit.nz*shift;
    }
  }
}
// 海堤顶扶手和岸墙一同在栈桥两侧收口。对每个截面四边形做线段裁切，
// 只移除真正横穿步道的部分，不把整段海岸栏杆删除。
export function makeWalkCut(ways){
  const strips=[];
  for(const w of ways)if(w.yanwu){
    const edge=(p,d)=>[p.x+d*p.nx*p.hw,p.z+d*p.nz*p.hw];
    for(let i=1;i<w.pts.length;i++){
      const a=w.pts[i-1],b=w.pts[i];
      const P=[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)];
      strips.push({P,x:a.x,z:a.z,r:Math.max(a.hw,b.hw)+Math.hypot(b.x-a.x,b.z-a.z)+5});
    }
  }
  return (x,z,X,Z)=>{
    if(!strips.length||x< -670||x> -300||z<600||z>950)return null;
    let enter=1,leave=0;
    for(const {P,x:cx,z:cz,r} of strips){
      if(Math.abs(x-cx)>r||Math.abs(z-cz)>r)continue;
      let u=0,v=1;
      for(let k=0;k<4;k++){
        const [a,b]=P[k],[c,d]=P[(k+1)%4];
        const f=(c-a)*(z-b)-(d-b)*(x-a),g=(c-a)*(Z-b)-(d-b)*(X-a);
        if(f<0&&g<0){v=-1;break;}
        if(f<0)u=Math.max(u,f/(f-g));
        if(g<0)v=Math.min(v,f/(f-g));
      }
      if(v>u){enter=Math.min(u,enter);leave=Math.max(v,leave);}
    }
    return leave>enter?[enter,leave]:null;
  };
}
