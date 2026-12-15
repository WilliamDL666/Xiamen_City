import {makeTerminal} from './airport_terminal.js?v=939';
// ---------- 高崎机场（地编 2026-12-05，总策划第三期设计第 4 节：坐观光航班）----------
// 按游戏设定做：真实高崎机场在地图北边界外约 5 公里，这里在北边界外做一块「机场岛」。进岛车道（12-05）从城里南北主路的断头接进来，
//   到航站楼前一圈单行环路：门口那条是出发层落客车道（一排落客位），环路中间是停车场；车道数据在 airport_road.js（main.js 并进 street.json，车流、导航、小地图都认得）。
// 跑道照真实方向 05 / 23（东北—西南），长 1100 米（游戏缩短）、宽 45 米；北边平行一条滑行道，两条联络道；停机坪 T3 三个与 T4 两个廊桥机位。
// 航站楼能走进去：二层值机、安检，一层候机和到达；塔台、风向标、跑道边灯（夜里亮）。
// 只做场地和不动的东西：客机归生图建模（plane.glb），起降、飞行流程归玩法设计。
// 对外：ctx.places.airport = {terminal, checkin, security, gates, stands, runway, taxi, tower, entrance, bus}
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=939';
import {airportRoads} from './airport_road.js?v=939';
import {makeJetBridges} from './jetbridge.js?v=939';

const A0 = [2755.9, -8812.4], RD = [.766, -.643];   // 12-10 再挪：顺着海堤往外 75 米（往北 70、往西 27），西南角离城区护岸 81 米（原来 11 米）。   // 原点、跑道方向（往东北）。2026-12-10 地图北扩到北纬 24.515：整个机场岛从 (3000, −6950) 挪到这里（往北 1792.4、往西 217），进岛路接 OSM 机场路 2781/2782

import {buildGaoqi} from './airport_gaoqi.js?v=939';
import {eastTerminal} from './airport_east.js?v=939';
export async function makeAirport(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI, y0 = 2;
  const rl = Math.hypot(...RD), rx = RD[0] / rl, rz = RD[1] / rl, nx = -rz, nz = rx;   // n：跑道往东南（朝城里）
  const P = (r, n) => [A0[0] + rx * r + nx * n, A0[1] + rz * r + nz * n];
  const L = (x, z) => {const dx = x - A0[0], dz = z - A0[1]; return [dx * rx + dz * rz, dx * nx + dz * nz];};
  const RY = Math.atan2(rx, rz);                                            // 盒子 local z 沿跑道方向 r
  const GR = {fix: [], lit: [], glass: [], night: []};
  const col = (g, c) => {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals();
    const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([cc.r, cc.g, cc.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;};
  const add = (g, c, grp = 'fix') => GR[grp].push(col(g, c));
  const box = (r, n, w, d, y, h, c, grp, rot = 0) => {const g = new THREE.BoxGeometry(w, h, d); g.rotateY(RY + rot); const [x, z] = P(r, n); g.translate(x, y + h / 2, z); add(g, c, grp);};   // w 沿 n、d 沿 r
  const rect = (r0, r1, n0, n1, y, c, grp) => {const g = new THREE.PlaneGeometry(Math.abs(r1 - r0), Math.abs(n1 - n0)); g.rotateX(-PI / 2); g.rotateY(RY - PI / 2); const [x, z] = P((r0 + r1) / 2, (n0 + n1) / 2); g.translate(x, y, z); add(g, c, grp);};
  const cyl = (r, n, r0, r1, y, h, c, grp, seg = 16) => {const g = new THREE.CylinderGeometry(r0, r1, h, seg); const [x, z] = P(r, n); g.translate(x, y + h / 2, z); add(g, c, grp);};
  const W3 = (r, n, y) => {const [x, z] = P(r, n); return [x, y, z];};
  const BLK = [], SURF = [];
  const solid = (r0, r1, n0, n1, top) => BLK.push([Math.min(r0, r1), Math.max(r0, r1), Math.min(n0, n1), Math.max(n0, n1), top]);

  // ===== 1. 机场岛地面 + 引道 =====
  const IR = [-640, 640], IN = [-120, 470];
  rect(IR[0], IR[1], IN[0], IN[1], y0 - .02, '#7fa35a');                                       // 草地
  {const q = (r, n, y) => W3(r, n, y); for (const [a, b] of [[[IR[0], IN[0]], [IR[1], IN[0]]], [[IR[1], IN[0]], [IR[1], IN[1]]], [[IR[1], IN[1]], [IR[0], IN[1]]], [[IR[0], IN[1]], [IR[0], IN[0]]]]) {
    const arr = [...q(...a, y0 - .02), ...q(...b, y0 - .02), ...q(...b, -3), ...q(...a, y0 - .02), ...q(...b, -3), ...q(...a, -3)]; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); add(g, '#8c877c');}}   // 护岸
  // ---- 进岛车道、环路、停车场（车道数据 airport_road.js）----
  const AR = ctx.airportRoad || airportRoads(), yw = (fr, fn) => Math.atan2(rx * fr + nx * fn, rz * fr + nz * fn);
  // 连城海堤（2026-12-10 北扩返修，替掉原来岛南边那块「颈」）：北界外是海，海堤顺着 OSM 机场路从岛南边一直接到城区北缘护岸 z −7960；两侧护岸在 farshore.js
  const CW = AR.causeway, inCw = AR.inCauseway, ZCITY = -7958;
  {const {b, hw} = CW, l = Math.hypot(b[0] - CW.a[0], b[1] - CW.a[1]), a = [CW.a[0] - (b[0] - CW.a[0]) / l * 12, CW.a[1] - (b[1] - CW.a[1]) / l * 12], pr = (b[1] - CW.a[1]) / l * hw, pn = -(b[0] - CW.a[0]) / l * hw;   // 起点往岛里多伸 12 米，斜着的端边整个压在岛上
    let Q = [P(a[0] + pr, a[1] + pn), P(b[0] + pr, b[1] + pn), P(b[0] - pr, b[1] - pn), P(a[0] - pr, a[1] - pn)], R = [];   // 世界坐标四角，裁到 z ≤ ZCITY（城里那段用城区地面）
    for (let i = 0; i < 4; i++) {const A = Q[i], B = Q[(i + 1) % 4], ia = A[1] <= ZCITY, ib = B[1] <= ZCITY; if (ia) R.push(A); if (ia !== ib) {const t = (ZCITY - A[1]) / (B[1] - A[1]); R.push([A[0] + (B[0] - A[0]) * t, ZCITY]);}}
    const arr = []; for (let i = 1; i + 1 < R.length; i++) for (const q of [R[0], R[i], R[i + 1]]) arr.push(q[0], y0 - .02, q[1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {const p2 = g.attributes.position; for (let i = 0; i < p2.count; i += 3) {const t = [p2.getX(i + 1), p2.getY(i + 1), p2.getZ(i + 1)]; p2.setXYZ(i + 1, p2.getX(i + 2), p2.getY(i + 2), p2.getZ(i + 2)); p2.setXYZ(i + 2, ...t);} g.computeVertexNormals();}
    add(g, '#7fa35a');}
  const roadStrip = (C, w, y, c) => {const arr = []; for (let i = 0; i + 1 < C.length; i++) {const a = C[i], b = C[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, er = -(b[1] - a[1]) / l * w / 2, en = (b[0] - a[0]) / l * w / 2;
      const q = (r, n) => W3(r, n, y); arr.push(...q(a[0] + er, a[1] + en), ...q(b[0] + er, b[1] + en), ...q(b[0] - er, b[1] - en), ...q(a[0] + er, a[1] + en), ...q(b[0] - er, b[1] - en), ...q(a[0] - er, a[1] - en));}
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) {const p2 = g.attributes.position; for (let i = 0; i < p2.count; i += 3) {const t = [p2.getX(i + 1), p2.getY(i + 1), p2.getZ(i + 1)]; p2.setXYZ(i + 1, p2.getX(i + 2), p2.getY(i + 2), p2.getZ(i + 2)); p2.setXYZ(i + 2, ...t);} g.computeVertexNormals();} add(g, c);};
  const offC = (C, o) => C.map((p, i) => {const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * o, p[1] + (b[0] - a[0]) / l * o];});
  const dashed = (C, o, y, c, on = 3, off = 3) => {const D = offC(C, o); for (let i = 0; i + on < D.length; i += on + off) roadStrip(D.slice(i, i + on + 1), .15, y, c);};
  // 海堤上的主路（城区路面画到北缘护岸 z −7960 为止）：中线照 OSM 机场路四条车道的中点，24 米宽，双黄中线、白边线、车道虚线，跟进岛路接齐
  {const tail = [[3097.4, -7960], [3081.9, -8000], [3039.0, -8100], [3020.9, -8150], [3002.7, -8200], [2986.9, -8244.6]].map(([x, z]) => AR.L(x, z));
    roadStrip(tail, 24, y0 + .015, '#4a4e53');
    for (const o of [-.2, .2]) roadStrip(offC(tail, o), .15, y0 + .03, '#f0c419');
    for (const o of [-11.2, 11.2]) roadStrip(offC(tail, o), .18, y0 + .03, '#f4f4f0');
    const T1 = [tail[0]]; for (let i = 0; i + 1 < tail.length; i++) {const [ar, an] = tail[i], [br, bn] = tail[i + 1], k = Math.max(1, Math.round(Math.hypot(br - ar, bn - an))); for (let j = 1; j <= k; j++) T1.push([ar + (br - ar) * j / k, an + (bn - an) * j / k]);}   // 1 米一个点
    for (const o of [-6, 6]) dashed(T1, o, y0 + .03, '#f4f4f0', 4, 6);}
  roadStrip(AR.ACC, 15.5, y0 + .02, '#4a4e53'); for (const o of [-.18, .18]) roadStrip(offC(AR.ACC, o), .12, y0 + .03, '#f0c419'); dashed(AR.ACC, 3.5, y0 + .03, '#f4f4f0'); dashed(AR.ACC, -3.5, y0 + .03, '#f4f4f0');
  for (const o of [-7.4, 7.4]) roadStrip(offC(AR.ACC, o), .15, y0 + .03, '#f4f4f0');
  roadStrip(AR.LOOP, 8.5, y0 + .02, '#4a4e53'); dashed(AR.LOOP, 0, y0 + .03, '#f4f4f0'); for (const o of [-4, 4]) roadStrip(offC(AR.LOOP, o), .15, y0 + .03, '#f4f4f0');
  // 航站楼门口人行道 + 落客位（门口那段靠楼的车道，每 6.5 米一个，地上白框）
  rect(-76, 76, 340, AR.curb.n0 - .2, y0 + .035, '#d8d2c6');   // 航站楼陆侧墙在 n = 340
  const DROP = []; for (let r = AR.curb.r0; r + 6 <= AR.curb.r1; r += 6.5) {for (const [a, b, c2, d2] of [[r, r + 6, AR.curb.n0, AR.curb.n0 + .15], [r, r + 6, AR.curb.n1 - .15, AR.curb.n1], [r, r + .15, AR.curb.n0, AR.curb.n1], [r + 5.85, r + 6, AR.curb.n0, AR.curb.n1]]) rect(a, b, c2, d2, y0 + .04, '#f4f4f0');
    const [x, z] = P(r + 3, (AR.curb.n0 + AR.curb.n1) / 2); DROP.push({x, z, y: y0, yaw: yw(-1, 0)});}
  // 停车场：四排车位（2.6 × 5 米），中间通道
  const PK = AR.PARK; rect(PK.r0, PK.r1, PK.n0, PK.n1, y0 + .025, '#5a5e63');
  for (const [r, n] of [[-3.2, AR.curb.n0 - .6], [3.2, AR.curb.n0 - .6], [-42.3, PK.n1 + .6], [-37.7, PK.n1 + .6]]) box(r, n, .12, .12, y0, 2.5, '#9aa1a6');   // 两块新牌子的杆
  const PARKS = []; for (const [n0, n1, fn] of [[PK.n0, PK.n0 + 5, 1], [PK.n0 + 11, PK.n0 + 16, -1], [PK.n1 - 16, PK.n1 - 11, 1], [PK.n1 - 5, PK.n1, -1]]) for (let r = PK.r0 + 1; r + 2.6 <= PK.r1 - 1; r += 2.6) {rect(r, r + .12, n0, n1, y0 + .035, '#f4f4f0'); const [x, z] = P(r + 1.3, (n0 + n1) / 2); PARKS.push({x, z, y: y0, yaw: yw(0, fn)});}
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {const [r, n] = L(x, z); return (r > IR[0] && r < IR[1] && n > IN[0] && n < IN[1]) || (z < ZCITY && inCw(r, n, 6)) || !!(prev && prev(x, z, sc));};}

  // ===== 2. 跑道 05 / 23、滑行道、联络道 =====
  const RW = {r0: -550, r1: 550, w: 45};
  rect(RW.r0 - 60, RW.r1 + 60, -RW.w / 2 - 7, RW.w / 2 + 7, y0 + .02, '#b9b4a6');                // 道肩
  rect(RW.r0, RW.r1, -RW.w / 2, RW.w / 2, y0 + .04, '#3c3f44');
  for (let r = RW.r0 + 70; r < RW.r1 - 70; r += 50) rect(r, r + 30, -.45, .45, y0 + .05, '#f4f4f0');                        // 中线虚线
  for (const s of [-1, 1]) rect(RW.r0, RW.r1, s * (RW.w / 2 - .9), s * (RW.w / 2 - .4), y0 + .05, '#f4f4f0');                // 边线
  for (const [e, sg] of [[RW.r0, 1], [RW.r1, -1]]) {for (let k = -7; k <= 7; k++) if (k) rect(e + sg * 6, e + sg * 36, k * 2.6 - .9, k * 2.6 + .9, y0 + .05, '#f4f4f0');   // 入口斑马（钢琴键）
    rect(e + sg * 120, e + sg * 180, -5, -2, y0 + .05, '#f4f4f0'); rect(e + sg * 120, e + sg * 180, 2, 5, y0 + .05, '#f4f4f0');}   // 接地带标志
  const TX = 150, TW = 23;                                                                      // 滑行道在跑道东南 150 米
  rect(RW.r0 - 30, RW.r1 + 30, TX - TW / 2, TX + TW / 2, y0 + .03, '#4a4e53'); rect(RW.r0 - 30, RW.r1 + 30, TX - .2, TX + .2, y0 + .045, '#f0c419');
  for (const r of [RW.r0 + 20, RW.r1 - 20, 0]) {rect(r - TW / 2, r + TW / 2, RW.w / 2, TX - TW / 2, y0 + .03, '#4a4e53'); rect(r - .2, r + .2, RW.w / 2 - 6, TX, y0 + .045, '#f0c419');}
  // 跑道号码：贴图
  const NUMS = [];
  // ===== 3. 停机坪、机位 =====
  const options = new URLSearchParams(location.search);
  const enhanced = !options.has('oldterminal');
  const hub = enhanced && !options.has('oldgaoqi') && !options.has('oldflight');
  const AP = {r0: -170, r1: hub ? 196 : 170, n0: TX + TW / 2, n1: 300};
  rect(AP.r0, AP.r1, AP.n0, AP.n1, y0 + .035, '#9a9b97');
  const STANDS = (hub?[-48,0,48,113,161]:[-48,0,48]).map((r, k) => ({r, n: 289, k}));   // 12-05：3 个机位都在航站楼前，都接廊桥（jetbridge.js）   // 机头朝航站楼（照真实机场）：机位点 = 前登机门那一排的机身中线（离楼 13 米），机头再往前 3.8 米（离楼约 9 米），主起落架在机位点往跑道方向 16.5 米；前门在机身左侧 = +r 那边
  // 机位：引导线 + 机头停止线
  for (const st of STANDS) {rect(st.r - .2, st.r + .2, AP.n0, st.n + 3.8, y0 + .045, '#f0c419'); rect(st.r - 2, st.r + 2, st.n + 3.8, st.n + 4.2, y0 + .046, '#f0c419'); rect(st.r - 15, st.r + 15, AP.n0 + 6, AP.n0 + 6.3, y0 + .045, '#ffffff');}
  // ===== 4. 新航站楼在 buildGaoqi 中合批，这里保留原候机楼用于对照。 =====

  const TB = {r0: -70, r1: 70, n0: 302, n1: 340, H: 14};
  const tbW = TB.n1 - TB.n0, tbL = TB.r1 - TB.r0, tbr = (TB.r0 + TB.r1) / 2, tbn = (TB.n0 + TB.n1) / 2;
  const GATES = STANDS.map(st => ({r: st.r - 17, k: st.k, bridge: true})), BUS = {r: 62};   // 登机口在机位左前方 17 米（出门沿外墙走固定廊桥，见 jetbridge.js）；摆渡车站在航站楼东头
  const CHECK = [];
  const SEC = [];
  const SEATS = [];
  const FUSE = 1.97;   // 客机前门那截机身半宽（量 airliner.glb）
  if (!hub) {
  rect(TB.r0, TB.r1, TB.n0, TB.n1, y0 + .06, '#e6e2da', 'fix');
  // 屋顶（挑檐）+ 吊顶
  box(tbr, tbn, tbW + 8, tbL + 6, y0 + TB.H, .8, '#f2f4f6'); box(tbr, tbn, tbW - .4, tbL - .4, y0 + TB.H - .3, .25, '#dfe3e8');
  // 墙：两头实墙；空侧（朝停机坪，n0）、陆侧（朝城里，n1）玻璃幕墙，开门洞
  const DOORS = [-35, 0, 35];
  const wallLine = (n, doors, glass) => {let cuts = [[TB.r0, TB.r1]]; for (const [c, w] of doors) cuts = cuts.flatMap(([a, b]) => c - w / 2 > a && c + w / 2 < b ? [[a, c - w / 2], [c + w / 2, b]] : [[a, b]]);
    for (const [a, b] of cuts) {box((a + b) / 2, n, .4, b - a, y0, glass ? 1 : TB.H, '#c9cdd2'); if (glass) {box((a + b) / 2, n, .15, b - a, y0 + 1, TB.H - 1, '#9ccbe3', 'glass'); for (let r = a; r <= b; r += 5) box(r, n, .3, .2, y0, TB.H, '#c9cdd2');} solid(a, b, n - .3, n + .3, y0 + TB.H);}
    for (const [c, w] of doors) box(c, n, .4, w, y0 + 3.6, TB.H - 3.6, glass ? '#9ccbe3' : '#c9cdd2', glass ? 'glass' : 'fix');};
  wallLine(TB.n1, DOORS.map(c => [c, 6]), true); wallLine(TB.n0, GATES.map(g => [g.r, 4]), true);
  for (const r of [TB.r0, TB.r1]){
    const passages=r>0&&enhanced;
    for(const [a,d] of passages?[[302,307],[313,330],[336,340]]:[[TB.n0,TB.n1]]){
      box(r,(a+d)/2,d-a,.5,y0,TB.H,'#eef0f2');solid(r-.3,r+.3,a,d,y0+TB.H);
    }
    if(passages)for(const n of [310,333])box(r,n,6,.5,y0+4.77,TB.H-4.77,'#e3e8e8');
  }
  // 正门雨篷 + 大字
  box(tbr, TB.n1 + 6, 12, tbL - 20, y0 + 6.5, .5, '#f2f4f6'); for (const r of [-40, -10, 10, 40]) cyl(r, TB.n1 + 5, .25, .25, y0, 6.5, '#c9cdd2');   // 雨篷柱子在人行道上，不压落客车道
  // 值机岛（陆侧进门往里，两排各 6 个柜台）
  for (const [rc, sg] of [[-35, 1], [35, 1]]) {box(rc, 327, 2.2, 18, y0, 1.05, '#7c8a96'); box(rc, 327, 2.3, 18.2, y0 + 1.05, .06, '#e8ecef'); box(rc, 325.6, .6, 18, y0, .5, '#3d4246');   // 柜台 + 行李传送带
    for (let k = 0; k < 6; k++) {const r = rc - 7.5 + k * 3; box(r, 328.6, .1, 1.1, y0 + 1.1, .7, '#2a2d33'); CHECK.push({r, n: 330.5});}
    box(rc, 329, .3, 18, y0 + 3.5, 1.6, '#1d4f91'); solid(rc - 9.2, rc + 9.2, 325.2, 328.2, y0 + 1.1);}
  // 安检（往空侧走的中间一道隔墙，3 道安检口：X 光机 + 安检门）
  {const n = 316; let cuts = [[TB.r0, TB.r1]]; for (const c of [-14, 0, 14]) cuts = cuts.flatMap(([a, b]) => c - 2 > a && c + 2 < b ? [[a, c - 2], [c + 2, b]] : [[a, b]]);
    for (const [a, b] of cuts) {box((a + b) / 2, n, .3, b - a, y0, 2.6, '#d5d9de'); solid(a, b, n - .25, n + .25, y0 + 2.6);}
    for (const c of [-14, 0, 14]) {box(c - 3.2, n + 3, 1.2, 4, y0, 1.6, '#5f6870'); box(c - 3.2, n + 3, 1.3, .1, y0 + .7, .5, '#222'); solid(c - 4.2, c - 2.2, n + 1, n + 5, y0 + 1.6);   // X 光机
      for (const s of [-1, 1]) box(c + s * .45, n, .15, .15, y0, 2.2, '#9aa1a6'); box(c, n, .3, 1.05, y0 + 2.15, .2, '#9aa1a6'); SEC.push({r: c, n: n + 2.5});}
    box(0, n + .3, .2, 30, y0 + 3.2, 1.2, '#1d4f91');}
  // 候机座椅（空侧）
  for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) {const r = -60 + k * 22, n = 306 + j * 2.6; box(r, n, .6, 9, y0, .45, '#3a6fb0'); box(r, n + .3, .08, 9, y0 + .45, .45, '#3a6fb0'); for (let s = 0; s < 6; s++) SEATS.push({r: r - 3.75 + s * 1.5, n: n - .05});}
  // 登机口牌（廊桥在 jetbridge.js：固定走廊 + 旋转平台 + 伸缩通道 + 桥头，人能走进客舱）；东头摆渡车站
  for (const g of GATES) box(g.r, TB.n0 + 1.2, .2, 3.2, y0 + 3, 1, '#1d4f91');
  box(BUS.r, TB.n0 - 6, 3, 8, y0, .2, '#cfc8b8'); box(BUS.r, TB.n0 - 8.5, .1, 2, y0 + 2.4, .6, '#1d4f91'); cyl(BUS.r, TB.n0 - 9.5, .06, .06, y0, 2.4, '#9aa1a6');
  }
  // 塔台、风向标
  const TW_ = {r: 240, n: 330}; cyl(TW_.r, TW_.n, 3, 4, y0, 38, '#e8ecef'); cyl(TW_.r, TW_.n, 6.5, 5, y0 + 38, 6, '#5e88a8', 'glass'); cyl(TW_.r, TW_.n, 7, 7, y0 + 44, .8, '#e8ecef'); cyl(TW_.r, TW_.n, .3, .3, y0 + 44.8, 6, '#c94f3d'); solid(TW_.r - 4, TW_.r + 4, TW_.n - 4, TW_.n + 4, y0 + 40);
  cyl(RW.r0 + 200, -60, .08, .08, y0, 6, '#9aa1a6'); {const g = new THREE.ConeGeometry(.6, 3, 10, 1, true); g.rotateZ(PI / 2); g.rotateY(RY); const [x, z] = P(RW.r0 + 201.5, -60); g.translate(x, y0 + 5.7, z); add(g, '#ff7a1a');}
  // 跑道边灯（夜里亮）
  for (let r = RW.r0; r <= RW.r1; r += 60) for (const s of [-1, 1]) {const g = new THREE.SphereGeometry(.35, 6, 4); const [x, z] = P(r, s * (RW.w / 2 + 1.5)); g.translate(x, y0 + .35, z); add(g, '#fff3c4', 'night');}
  for (const e of [RW.r0 - 3, RW.r1 + 3]) for (let k = -8; k <= 8; k++) {const g = new THREE.SphereGeometry(.4, 6, 4); const [x, z] = P(e, k * 2.6); g.translate(x, y0 + .4, z); add(g, e < 0 ? '#7dff8a' : '#ff6a5a', 'night');}
  // 室内灯
  if (!hub) for (let r = TB.r0 + 10; r < TB.r1; r += 14) for (const n of [308, 320, 332]) box(r, n, 3, 3, y0 + TB.H - .55, .12, '#ffffff', 'lit');

  // ===== 5. 招牌（贴图集）=====
  const SG = [{r: tbr, n: TB.n1 + .5, y: y0 + TB.H - 4.2, w: 36, h: 4, txt: '厦门高崎国际机场', bg: '#1d4f91', face: 1},
    ...[-35, 35].map(rc => ({r: rc, n: 329 - .2, y: y0 + 3.55, w: 8, h: 1.4, txt: '值机', bg: '#1d4f91', face: 1})), {r: 0, n: 316 + .45, y: y0 + 3.25, w: 10, h: 1.1, txt: '安检', bg: '#1d4f91', face: 1},
    ...GATES.map(g => ({r: g.r, n: TB.n0 + 1.05, y: y0 + 3.05, w: 3, h: .9, txt: `${g.k + 1} 号登机口`, bg: '#1d4f91', face: 1})), {r: BUS.r, n: TB.n0 - 8.56, y: y0 + 2.45, w: 2, h: .55, txt: '摆渡车', bg: '#1d4f91', face: -1}, {r: 0, n: AR.curb.n0 - .6, y: y0 + 2.4, w: 7, h: 1.1, txt: '出发 · 落客区', bg: '#1d4f91', face: 1}, {r: -40, n: PK.n1 + .6, y: y0 + 2.2, w: 5, h: 1.1, txt: 'P 停车场', bg: '#1d4f91', face: 1},
    {r: RW.r0 + 60, n: 0, y: y0 + .07, w: 16, h: 24, txt: '05', bg: '#3c3f44', ground: true, face: 1}, {r: RW.r1 - 60, n: 0, y: y0 + .07, w: 16, h: 24, txt: '23', bg: '#3c3f44', ground: true, face: -1}];
  if(hub) SG.splice(0,5+GATES.length);
  else if(enhanced) SG.splice(1,3+GATES.length);
  {const cw = 512, ch = 128, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch * SG.length; const q = cv.getContext('2d');
    SG.forEach((g, i) => {q.fillStyle = g.bg; q.fillRect(0, i * ch, cw, ch); q.fillStyle = '#ffffff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${g.ground ? 110 : g.txt.length > 6 ? 62 : 78}px "Microsoft YaHei","SimHei",sans-serif`; q.fillText(g.txt, cw / 2, i * ch + ch / 2 + 4);});
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const pos = [], uv = []; SG.forEach((g, i) => {const v1 = 1 - i / SG.length, v0 = v1 - 1 / SG.length;
      let a, b, c, d; if (g.ground) {const s = g.face; a = W3(g.r - s * g.h / 2, -s * g.w / 2, g.y); b = W3(g.r - s * g.h / 2, s * g.w / 2, g.y); c = W3(g.r + s * g.h / 2, s * g.w / 2, g.y); d = W3(g.r + s * g.h / 2, -s * g.w / 2, g.y);
        // 地上字：从进近方向读（顺着跑道朝前看）
        pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1); return;}
      const s = g.face; a = W3(g.r - s * g.w / 2, g.n, g.y); b = W3(g.r + s * g.w / 2, g.n, g.y); c = W3(g.r + s * g.w / 2, g.n, g.y + g.h); d = W3(g.r - s * g.w / 2, g.n, g.y + g.h);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);});
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .35, roughness: .6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2}); m.userData.noToy = true; const me = new THREE.Mesh(g, m); me.name = 'airport_signs'; scene.add(me);}

  // ===== 6. 合并 =====
  {const mats = {fix: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8, side: THREE.DoubleSide}), lit: new THREE.MeshStandardMaterial({vertexColors: true, emissive: '#ffffff', emissiveIntensity: .9}),
      glass: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .1, metalness: .2, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false}), night: new THREE.MeshStandardMaterial({vertexColors: true, emissive: '#ffffff', emissiveIntensity: 0})};
    for (const [k, arr] of Object.entries(GR)) {if (!arr.length) continue; mats[k].userData.noToy = true; if (k === 'night') mats[k].emissive = new THREE.Color('#ffffff');
      const me = new THREE.Mesh(mergeGeometries(arr), mats[k]); me.name = 'airport_' + k; me.castShadow = k === 'fix'; me.receiveShadow = true; scene.add(me);}
    mats.night.vertexColors = true; mats.night.emissiveMap = null;
    (ctx.onTod = ctx.onTod || []).push(tt => {mats.night.emissiveIntensity = 1.2 * (tt.night || 0);});}

  // ===== 7. 走、挡 =====
  const bridgeAt = (r, n) => {for (const s of SURF) {const {a, b} = s, dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, f = ((r - a[0]) * dx + (n - a[1]) * dz) / l2; if (f < 0 || f > 1) continue;
      const px = a[0] + dx * f, pz = a[1] + dz * f; if (Math.hypot(r - px, n - pz) > 1.6) continue; return y0 + s.H0 + (s.H1 - s.H0) * f;} return null;};
  ctx.surfaces.push((x, z) => {const [r, n] = L(x, z); if (!(r === r && n === n)) return null; if (r < IR[0] - 5 || r > IR[1] + 5 || n < IN[0] - 5 || n > CW.b[1] + 30) return null; const b = bridgeAt(r, n); if (b != null) return b;
    if ((r > IR[0] && r < IR[1] && n > IN[0] && n < IN[1]) || (z < ZCITY && inCw(r, n))) return y0; return null;});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {const [r, n] = L(x, z); if (r < TB.r0 - 30 || r > TB.r1 + 200 || n < TB.n0 - 60 || n > TB.n1 + 20) return false; if (bridgeAt(r, n) != null && y > y0 + .5) return false;
    for (const b of BLK) if (y < b[4] - .7 && r > b[0] - .3 && r < b[1] + .3 && n > b[2] - .3 && n < b[3] + .3) return true; return false;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z) => {const [r, n] = L(x, z); return r > TB.r0 && r < TB.r1 && n > TB.n0 && n < TB.n1;});

  // ===== 8. 人：值机排队、候机、柜台里的工作人员 =====
  const FK = makeFolk(THREE), hash = k => {const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v);};
  const yawP = (fr, fn) => Math.atan2(rx * fr + nx * fn, rz * fr + nz * fn);
  const stand = [], sit = [];
  CHECK.forEach((c, i) => {if (i % 2 === 0) {const [x, z] = P(c.r, c.n - 4.3); stand.push({x, y: y0, z, ry: yawP(0, 1), v: 800 + i});}
    for (let q = 0; q < (i % 3 === 0 ? 3 : 1); q++) {const [x, z] = P(c.r + (hash(i + q) - .5) * .6, c.n + 1 + q * 1.1); stand.push({x, y: y0, z, ry: yawP(0, -1), v: 820 + i * 3 + q});}});
  SEC.forEach((s, i) => {const [x, z] = P(s.r + 1.3, s.n - .5); stand.push({x, y: y0, z, ry: yawP(-1, 0), v: 860 + i});});
  SEATS.forEach((s, i) => {if (hash(i + 50) < .35) {const [x, z] = P(s.r, s.n - .1); sit.push({x, y: y0, z, ry: yawP(0, -1), v: 880 + i});}});
  if(!enhanced)FK.crowd(scene, stand, 'stand'); if (sit.length) FK.crowd(scene, sit, 'sit');

  // ===== 9. 点位 =====
  const pt = (r, n, y = y0, fr = 0, fn = -1) => {const [x, z] = P(r, n); return {x, z, y, yaw: yawP(fr, fn)};};
  const out = {
    n: '高崎机场', entrance: pt(0, TB.n1 + 9, y0, 0, -1), terminal: {center: pt(tbr, tbn), box: TB},
    checkin: CHECK.map(c => pt(c.r, c.n + 1.2, y0, 0, -1)), security: SEC.map(s => pt(s.r, s.n + 4, y0, 0, -1)),
    gates: GATES.map(g => {const st = STANDS[g.k], [dx, dz] = P(st.r + FUSE + .35, st.n); return {n: `${g.k + 1} 号登机口`, ...pt(g.r, TB.n0 + 3, y0, 0, -1), bridge: true, stand: g.k, door: {x: dx, z: dz, y: y0 + 2.8}};}),
    bus: pt(BUS.r, TB.n0 - 8, y0, 0, -1),
    stands: STANDS.map(s => ({...pt(s.r, s.n, y0, 0, 1), nose: 'yaw 是机头朝向（朝航站楼）'})),
    runway: {a: pt(RW.r0, 0, y0, 1, 0), b: pt(RW.r1, 0, y0, -1, 0), w: RW.w, len: RW.r1 - RW.r0, dir: [rx, rz], names: ['05', '23']},
    taxi: [pt(0, AP.n0), pt(0, TX), pt(RW.r0 + 20, TX), pt(RW.r0 + 20, 0, y0, 1, 0)].map(p => ({x: p.x, z: p.z})),
    dropoff: DROP, parking: PARKS, road: {lanes: AR.lanes.map(l => l.r), entry: (([x, z]) => ({x, z}))(P(...AR.ACC[0]))},
    tower: pt(TW_.r, TW_.n), frame: {O: A0, r: [rx, rz], n: [nx, nz]},
  };
  if(hub){
    buildGaoqi(ctx,out,{P,L,pt,y0,GATES,FK});
  }else if(enhanced){
    const staff=(r,n,v)=>{const [x,z]=P(r,n);stand.push({x,y:y0,z,ry:yawP(0,1),v});};
    out.services=makeTerminal(ctx,{A:out,P,L,pt,y0,solid,staff,GATES,CHECK,SEC});
    eastTerminal(ctx,out,P,L,pt,y0,solid,staff);
    FK.crowd(scene,stand,'stand');
  }
  ctx.places = Object.assign(ctx.places || {}, {airport: out});
  try {out.jetbridges = makeJetBridges(ctx, {y0, P, L, frame: {rx, rz, nx, nz}, TB, STANDS, GATES, FUSE});} catch (e) {console.error('廊桥', e);}
  // 飞行镜头的地图边界扩到包住机场岛、引道、跑道两头和起飞爬升段（往东北爬到 450 米约 3.3 公里）
  {const B = (ctx.camBounds || (ctx.W && ctx.W.bounds) || [-1e9, -1e9, 1e9, 1e9]).slice(), pts = [P(IR[0], IN[0]), P(IR[1], IN[0]), P(IR[0], IN[1]), P(IR[1], IN[1]), P(...CW.a), P(...CW.b), P(RW.r1 + 3400, 0), P(RW.r0 - 1500, 0)];
    for (const [x, z] of pts) {B[0] = Math.min(B[0], x - 200); B[1] = Math.min(B[1], z - 200); B[2] = Math.max(B[2], x + 200); B[3] = Math.max(B[3], z + 200);} ctx.camBounds = B; out.camBounds = B;}
  if (ctx.spots && !ctx.spots.some(s => s.name === '高崎机场')) ctx.spots.push({name: '高崎机场', sub: '航站楼 · 观光航班', x: out.entrance.x, z: out.entrance.z + 0, yaw: out.entrance.yaw});
  console.log(`高崎机场：跑道 ${RW.r1 - RW.r0} 米、机位 ${STANDS.length}、值机柜台 ${out.checkin.length}、安检 ${out.security.length}、登机口 ${GATES.length}（廊桥 ${GATES.length}）`);
  return out;
}
