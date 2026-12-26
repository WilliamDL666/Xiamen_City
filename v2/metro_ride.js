// ---------- 坐地铁（玩法设计 · 地铁第二部分，2026-11-30）----------
// 用地编的 1 号线岛内段（metro.js：8 站、站厅闸机、岛式站台、屏蔽门），做成能坐的地铁：
//   进站：站厅闸机按 F 刷码，选目的地扣钱（票价照厦门地铁里程分段计价：4 公里内 2 元，4~12 公里每 4 公里加 1 元，12~18 每 6 公里，18~28 每 10 公里……）；出站不再扣
//   列车：占位车（6 节、每节 19.78 米、圆角车顶、带窗带门、车厢里有长条座椅 / 扶手杆 / 吊环 / 门上报站屏 / 游戏宣传广告），正式车模等生图建模
//         两个方向都有车，按时刻表跑：进站减速、停准（车厢中心对准站中心）、屏蔽门和车门一起开、停 25 秒、关门出站；间隔约 55 秒
//         行车靠右：北行（往吕厝）走 v− 那条轨道，南行走 v+；岛式站台开左侧门
//   上车：门开着时走进车厢就算上车；车里能走、能站、按 F 坐下；按住 Shift 快进（×6）；到站报站（下一站 / 前方到站 / 开左侧门）
//   下车：到站开门后走出车厢就算下车；镇海路是终点站，到站清客
//   跨海段：北行到吕厝后不清客，继续开往集美学村——出隧道换到一段跨海过场（占位：海面、跨海桥、高集海堤、两岸天际线），到集美学村不开门、原车折返回吕厝
//           过场布景放在吕厝站正上方 1800 米高的地方（四周的城市都被室内模式藏起来，看不见），列车真的在桥上跑，人跟着车走
//   性能：列车只在玩家所在车站附近、或者玩家在车上时才画（最多 3 列，每列 8 次绘制调用）；车上时接 indoor.js 的 metro 模式（四面封死，城市全藏）
// 对外：ctx.metroRide = {state(), eta(st), fare(a, b), R, dbg}
import {bayFinish} from './metro_bay.js?v=1012';
import {crafted} from './finish_carve.js?v=1012';
import {carriage} from './finish_carriage.js?v=1012';
import {finishSaloon,tunnelLining} from './metro_saloon.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {drawMetroLed} from './metroui.js?v=1012';
import {METRO_AD} from './ui_art.js?v=1012';   // UI设计：车厢广告生图（有 4 张就换成横幅广告）
import {makeFolk} from './toyfolk.js?v=1012';   // 站台候车的 Q 版小人   // UI设计：门上到站屏画法

import {itineraries, stationLabel} from './metro_network.js?v=1012';
export function makeMetroRide(ctx) {
  const MT = ctx.metro; if (!MT) return null;
  const {THREE, scene, cv, ctex} = ctx;
  const TR = MT.train, CL = TR.carLen, NC = TR.cars, PW = MT.PW, TV = MT.TRACK_V;
  const DOOR_Z = [-6.9, -2.3, 2.3, 6.9], DH = .65, HB = 9.75, HW = 1.4;   // 车门中心（相对车厢中心）、门半宽、车体半长、车体半宽
  const VMAX = 22, ACC = 1, DWELL = 25, RAILH = 1.08, LINE = '#FF7300', FF = 6, H_TARGET = 55;   // 最高 80 km/h、加减速 1 m/s²、停站 25 秒、轨面到地板 1.08 米、快进 6 倍、发车间隔不超过 55 秒
  const PI = Math.PI, wrapA = a => {while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a;};
  const FONT = '"Microsoft YaHei","PingFang SC",sans-serif';
  const ls = (k, d) => {try {let v = localStorage.getItem('xm.' + k); if (v === null && (v = localStorage.getItem('xm_' + k)) !== null) {localStorage.setItem('xm.' + k, v); localStorage.removeItem('xm_' + k);} return v === null ? d : JSON.parse(v);} catch (e) {return d;}};   // 存档键和 game.js 一样用 xm.（早先的 xm_ 读到就搬过来）
  const lsSet = (k, v) => {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}};

  // =================== 票价（厦门地铁里程分段计价）===================
  // 站间里程：沿 OSM 的 1 号线中心线量；吕厝 → 集美学村在图外，按 10.5 公里估（乌石浦、塘边、火炬园、殿前、高崎 5 站 + 高集跨海段约 2.8 公里）
  let T=0,active=1;
  function timetable(line) {
  const ST=line.stations, NS=ST.length, shore=ST.findIndex(z=>z.name==='高崎');
    const full=line.no===1&&shore>0, sea=line.no===1&&!full; // 旧版跨海终点供对照
  const LP = line.p, LS = [0]; for (let i = 1; i < LP.length; i++) LS.push(LS[i - 1] + Math.hypot(LP[i][0] - LP[i - 1][0], LP[i][1] - LP[i - 1][1]));
  const proj = (x, z) => {let bd = 1e18, bs = 0; for (let i = 0; i < LP.length - 1; i++) {const ax = LP[i][0], az = LP[i][1], dx = LP[i + 1][0] - ax, dz = LP[i + 1][1] - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2; if (d < bd) {bd = d; bs = LS[i] + Math.sqrt(L2) * t;}} return bs;};
  const KM = ST.map(s => proj(s.x, s.z) / 1000), KM_JM = full ? KM[shore+1] : KM[NS - 1] + 10.5;
  const kmOf = i => i === 'jm' ? KM_JM : KM[i];
  function fareKm(km) {if (km <= 4) return 2; let p = 2, d = km - 4; for (const [len, step] of [[8, 4], [6, 6], [10, 10], [15, 15], [1e9, 20]]) {const u = Math.min(d, len); p += Math.ceil(u / step - 1e-9); d -= u; if (d <= 1e-9) break;} return p;}
  const fare = (a, b) => fareKm(Math.abs(kmOf(b) - kmOf(a)));

  // =================== 线路：两条单向轨道路径（站里是直线，站和站之间三次贝塞尔接起来，都在隧道里看不见）===================
  const mkPath = () => {const p = {X: [], Y: [], Z: [], S: []}; p.add = (x, y, z) => {const n = p.X.length; if (n) {const d = Math.hypot(x - p.X[n - 1], z - p.Z[n - 1]); if (d < .01) return; p.S.push(p.S[n - 1] + d);} else p.S.push(0); p.X.push(x); p.Y.push(y); p.Z.push(z);}; return p;};
  const end = p => p.S[p.S.length - 1];
  function at(p, s, o) {   // s → 位置 + 切线朝向；超出两头沿端点切线外推
    const S = p.S, n = S.length; let i;
    if (s <= 0) i = 0; else if (s >= S[n - 1]) i = n - 2; else {let lo = 0, hi = n - 1; while (hi - lo > 1) {const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m;} i = lo;}
    const t = (s - S[i]) / (S[i + 1] - S[i]), dx = p.X[i + 1] - p.X[i], dz = p.Z[i + 1] - p.Z[i];
    o.x = p.X[i] + dx * t; o.y = p.Y[i] + (p.Y[i + 1] - p.Y[i]) * t; o.z = p.Z[i] + dz * t; return o;}
  function build(order, v, sg, pre, post) {
    const p = mkPath(), stop = {}; let last = null;
    order.forEach((st, k) => {
      const a = st.yaw, tx = Math.sin(a) * sg, tz = Math.cos(a) * sg, u0 = -sg * (k === 0 ? pre : 75), u1 = sg * (k === order.length - 1 ? post : 75);
      const [bx, bz] = st.L2W(u0, v);
      if (last) {const d = Math.hypot(bx - last.x, bz - last.z) / 3;
        for (let j = 1; j <= 48; j++) {const t = j / 48, m = 1 - t, c0 = m * m * m, c1 = 3 * m * m * t, c2 = 3 * m * t * t, c3 = t * t * t, e = t * t * (3 - 2 * t);
          p.add(c0 * last.x + c1 * (last.x + last.tx * d) + c2 * (bx - tx * d) + c3 * bx, last.y + (st.railY - last.y) * e, c0 * last.z + c1 * (last.z + last.tz * d) + c2 * (bz - tz * d) + c3 * bz);}}
      else p.add(bx, st.railY, bz);
      const s0 = end(p), n = Math.ceil(Math.abs(u1 - u0) / 10);
      for (let j = 1; j <= n; j++) {const [x, z] = st.L2W(u0 + (u1 - u0) * j / n, v); p.add(x, st.railY, z);}
      stop[ST.indexOf(st)] = s0 + Math.abs(u0);
      const [ex, ez] = st.L2W(u1, v); last = {x: ex, z: ez, y: st.railY, tx, tz};
    });
    return {p, stop};
  }
  const NB = build(ST, -TV, 1, 400, 500), SB = build(ST.slice().reverse(), TV, -1, 500, 400);   // 北行（往吕厝）走 v−、南行走 v+（靠右）

  // ---- 跨海过场的布景坐标系：吕厝站正上方 YS 米，沿吕厝站的线路方向往北（局部 +Z）----
  const LC = ST[NS - 1], YS = 1800, SA = Math.sin(LC.yaw), SCs = Math.cos(LC.yaw), LST = ctx.seaStage ? ctx.seaStage.LST : 3200;   // 隧道口 → 集美学村站：正式布景（地编 crosssea.js，照 OSM 真实距离 2270 米，隧道口在 z = −120）；没加载到时用占位的 3.2 公里
  const SW = (lx, lz) => [LC.x + lx * SCs + lz * SA, LC.z - lx * SA + lz * SCs];
  const RAIL_S = YS + 14;   // 桥上轨面离海面 14 米
  const SGN = mkPath(), SGS = mkPath();
  for (let z = -300; z <= LST + 200; z += 50) {const [x, zz] = SW(-1.9, z); SGN.add(x, RAIL_S, zz);}
  for (let z = LST + 200; z >= -400; z -= 50) {const [x, zz] = SW(-1.9, z); SGS.add(x, RAIL_S, zz);}   // 原车原轨折返（车不掉头，倒着开回去）

  // =================== 时刻表：一圈 = 北行 8 站 → 出隧道上跨海桥 → 集美学村折返 → 南行 8 站 → 镇海路终到清客 → 折返线 ===================
  function prof(d, v0, v1) {let vp = Math.min(VMAX, Math.sqrt((2 * ACC * d + v0 * v0 + v1 * v1) / 2)); vp = Math.max(vp, v0, v1);
    const da = (vp * vp - v0 * v0) / (2 * ACC), dd = (vp * vp - v1 * v1) / (2 * ACC), dc = Math.max(0, d - da - dd), ta = (vp - v0) / ACC, tc = dc / vp, td = (vp - v1) / ACC;
    return {d, v0, v1, vp, da, dc, ta, tc, td, T: ta + tc + td};}
  function profS(pr, t) {if (t <= 0) return [0, pr.v0]; if (t < pr.ta) return [pr.v0 * t + .5 * ACC * t * t, pr.v0 + ACC * t]; t -= pr.ta;
    if (t < pr.tc) return [pr.da + pr.vp * t, pr.vp]; t -= pr.tc; if (t < pr.td) return [pr.da + pr.dc + pr.vp * t - .5 * ACC * t * t, pr.vp - ACC * t]; return [pr.d, pr.v1];}
  const SEG = []; let TT = 0;
  const run = (path, s0, s1, v0, v1, o) => {const pr = prof(s1 - s0, v0, v1); SEG.push(Object.assign({k: 'run', path, s0, s1, pr, t0: TT, dur: pr.T}, o)); TT += pr.T;};
  const dwell = (path, s, dur, o) => {SEG.push(Object.assign({k: 'dwell', path, s0: s, s1: s, dur, t0: TT}, o)); TT += dur;};
  run(NB.p, 0, NB.stop[0], VMAX, 0, {dir: 'N', to: 0});
  // 高崎和集美学村之间才切到已有的跨海布景。两端留隧道过渡，整列车的位置由同一个时刻表控制。
  function travel(track,from,to,dir){
    const a=track.stop[from],b=track.stop[to], north=dir==='N';
    if (!full || Math.min(from,to)!==shore) {run(track.p,a,b,0,0,{dir,from,to});return;}
    run(track.p,a,a+320,0,VMAX,{dir,from,to});
    run(north?SGN:SGS,north?300:200,north?LST+250:LST+200,VMAX,VMAX,{dir,from,to,stage:true});
    run(track.p,b-320,b,VMAX,0,{dir,from,to});
  }
  for(let i=0;i<NS;i++){
    dwell(NB.p,NB.stop[i],i===0?30:DWELL,{dir:'N',st:i,term:!sea&&i===NS-1});
    if (i+1<NS)travel(NB,i,i+1,'N');
  }
  run(NB.p, NB.stop[NS - 1], end(NB.p), 0, VMAX, {dir: 'N', from: NS - 1, out: true, hideAfter:!sea});
  if (sea) {
  run(SGN, 0, LST + 300, VMAX, 0, {dir: 'N', stage: true, to: 'jm'});
  dwell(SGN, LST + 300, 30, {dir: 'N', stage: true, jm: true});
  run(SGS, 200, end(SGS), 0, VMAX, {dir: 'S', stage: true, from: 'jm', to: NS - 1});
  } else {SEG.push({k:'hide',dur:30,t0:TT}); TT+=30;}
  run(SB.p, 0, SB.stop[NS - 1], VMAX, 0, {dir: 'S', to: NS - 1});
  for (let i = NS - 1; i >= 0; i--) {dwell(SB.p, SB.stop[i], i === 0 ? 40 : DWELL, {dir: 'S', st: i, term: i === 0}); if (i > 0) travel(SB,i,i-1,'S');}
  run(SB.p, SB.stop[0], end(SB.p), 0, VMAX, {dir: 'S', from: 0, out: true, hideAfter: true});
  SEG.push({k: 'hide', dur: 30, t0: TT}); TT += 30;                                          // 镇海路南边的折返线（看不见）
  const KT = Math.ceil(TT / H_TARGET), HD = TT / KT;                                         // 列车数、发车间隔
  const segAt = ph => {let lo = 0, hi = SEG.length - 1; while (lo < hi) {const m = (lo + hi + 1) >> 1; if (SEG[m].t0 <= ph) lo = m; else hi = m - 1;} return SEG[lo];};
  const doorF = (sg, tau) => {if (sg.k !== 'dwell' || sg.jm) return 0; const d = sg.dur; return tau < 1.5 ? 0 : tau < 3.5 ? (tau - 1.5) / 2 : tau < d - 6 ? 1 : tau < d - 3.5 ? 1 - (tau - d + 6) / 2.5 : 0;};

  // 第 id 列车现在的状态
  const _a = {}, _b = {}, _c = {};
  const segPos = (sg, ph) => {let s = sg.s0; if (sg.k === 'run') s = sg.s0 + profS(sg.pr, ph - sg.t0)[0]; const o = at(sg.path, s, _c); return [o.x, o.z];};
  function trainAt(id, out, atTime=T) {
    const ph = ((atTime + id * HD) % TT + TT) % TT, sg = segAt(ph), tau = ph - sg.t0;
    out.id = id; out.seg = sg; out.tau = tau; out.hidden = sg.k === 'hide'; if (out.hidden) return out;
    let s = sg.s0, v = 0; if (sg.k === 'run') {const [d, vv] = profS(sg.pr, tau); s = sg.s0 + d; v = vv;}
    out.s = s; out.v = v; out.flip = sg.dir === 'S'; out.door = doorF(sg, tau); out.path = sg.path;
    const f = out.flip ? -1 : 1; out.cars = out.cars || [...Array(NC)].map(() => ({}));
    for (let c = 0; c < NC; c++) {const sc = s + f * (2.5 - c) * CL, A = at(sg.path, sc + 6.3, _a), B = at(sg.path, sc - 6.3, _b), o = out.cars[c];
      o.x = (A.x + B.x) / 2; o.z = (A.z + B.z) / 2; o.y = (A.y + B.y) / 2 + RAILH; o.h = Math.atan2(A.x - B.x, A.z - B.z) + (out.flip ? PI : 0); o.c = Math.cos(o.h); o.sn = Math.sin(o.h);}
    return out;
  }
  const toL = (o, x, z) => {const dx = x - o.x, dz = z - o.z; return [dx * o.c - dz * o.sn, dx * o.sn + dz * o.c];};
  const toW = (o, lx, lz) => [o.x + lx * o.c + lz * o.sn, o.z - lx * o.sn + lz * o.c];
  // 离某站下一班车还有几秒（dir 'N' / 'S'）：所有车跑同一张时刻表、间隔 HD，所以只看这张表上这一站的到站时刻
  const ARR = {N: {}, S: {}}; for (const sg of SEG) if (sg.k === 'dwell' && sg.st !== undefined) ARR[sg.dir][sg.st] = sg.t0;
  const eta = (i, dir) => {const t0 = ARR[dir][i]; if (t0 === undefined) return null; return ((t0 - T) % HD + HD) % HD;};

  return {ST,NS,KM,KM_JM,fare,fareKm,SEG,TT,KT,HD,segAt,trainAt,segPos,ARR,eta,LC,SW,YS,LST,RAIL_S,toL,toW};
  }
  const tables=MT.lines.map(timetable);
  const {fareKm,SW,YS,LST,RAIL_S,toL,toW}=tables[0];
  let {ST,NS,KM,KM_JM,fare,SEG,TT,KT,HD,segAt,trainAt,segPos,ARR,eta,LC}=tables[0];
  // =================== 占位列车模型（车厢局部坐标：X 横向（+X 是车头朝前时的左手边）、Y 从车厢地板往上、Z 沿车长，车头朝 +Z）===================
  const GB = () => {const arr = []; return {arr,
    put(g, col) {g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b;} g.setAttribute('color', new THREE.BufferAttribute(a, 3)); arr.push(g);},
    box(x0, x1, y0, y1, z0, z1, col) {this.put(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), col);},
    cyl(x, z, y0, y1, r, col, seg = 8) {this.put(new THREE.CylinderGeometry(r, r, y1 - y0, seg).translate(x, (y0 + y1) / 2, z), col);},
    zcyl(x, y, z0, z1, r, col) {this.put(new THREE.CylinderGeometry(r, r, z1 - z0, 6).rotateX(PI / 2).translate(x, y, (z0 + z1) / 2), col);},
    merge() {return mergeGeometries(arr);}};};
  const C = {body: '#f1f3f4', stripe: LINE, band: '#2b3036', inwall: '#e6e9eb', floor: '#7d848b', floor2: '#a4abb2', seat: '#c4cbd2', seatB: '#8d959d', prio: '#3a78c4', pole: '#dfe4e8', ceil: '#f5f6f7', under: '#3a3e43', bogie: '#23262a', rubber: '#2a2d31', frame: '#9aa3ab', endw: '#e1e4e6'};
  // 车门之间的区间（z）：车体两头 → 门 → 门……
  const SPANS = (() => {const e = [-HB]; for (const d of DOOR_Z) e.push(d - DH, d + DH); e.push(HB); const r = []; for (let i = 0; i < e.length; i += 2) r.push([e[i], e[i + 1]]); return r;})();
  function shellGeo() {
    const g = GB();
    g.box(-1.36, 1.36, -.12, 0, -HB, HB, C.floor); g.box(-.36, .36, 0, .004, -HB + .2, HB - .2, C.floor2);   // 地板 + 中间浅色一条
    g.box(-1.3, 1.3, -.95, -.12, -HB + .3, HB - .3, C.under); for (const z of [-6.3, 6.3]) g.box(-1.12, 1.12, -1.08, -.6, z - 1.3, z + 1.3, C.bogie);   // 车底、转向架
    for (const sx of [-1, 1]) {
      for (const [z0, z1] of SPANS) {
        g.box(sx * 1.32, sx * 1.40, -.3, .95, z0, z1, C.body);                                    // 窗下墙
        g.box(sx * 1.40, sx * 1.415, .6, .8, z0, z1, C.stripe);                                  // 车身橙色腰带（线路色）
        const w0 = z0 + .45, w1 = z1 - .45; g.box(sx * 1.33, sx * 1.39, .95, 1.85, z0, w0, C.band); g.box(sx * 1.33, sx * 1.39, .95, 1.85, w1, z1, C.band);   // 窗间墙（深色窗带）
        g.box(sx * 1.32, sx * 1.40, 1.85, 2.2, z0, z1, C.body);                                  // 窗上墙
        // 长条座椅（不锈钢）：靠墙一排，两头留出门边站人的地方；车厢两头那段是爱心专座（蓝）
        const a0 = z0 + (z0 <= -HB + .01 ? .35 : .18), a1 = z1 - (z1 >= HB - .01 ? .35 : .18), pr = z0 <= -HB + .01 || z1 >= HB - .01;
        g.box(sx * .86, sx * 1.3, .4, .47, a0, a1, pr ? C.prio : C.seat); g.box(sx * 1.0, sx * 1.3, 0, .4, a0 + .05, a1 - .05, C.seatB); g.box(sx * 1.25, sx * 1.31, .47, .98, a0, a1, pr ? C.prio : C.seat);
        g.zcyl(sx * .74, 1.88, a0, a1, .016, C.pole);                                            // 座位上方的横扶手
        for (let z = a0 + .25; z < a1 - .1; z += .46) {g.box(sx * .74 - .012, sx * .74 + .012, 1.68, 1.88, z - .015, z + .015, '#f2f2f2'); g.put(new THREE.TorusGeometry(.055, .011, 4, 10).translate(sx * .74, 1.62, z), '#f2f2f2');}   // 吊环
      }
      for (const d of DOOR_Z) {g.box(sx * 1.32, sx * 1.40, 1.95, 2.2, d - DH, d + DH, C.body); for (const e of [-1, 1]) {g.box(sx * 1.30, sx * 1.42, 0, 1.97, d + e * DH - .05, d + e * DH + .05, C.frame); g.cyl(sx * .86, d + e * (DH + .14), 0, 2.15, .022, C.pole);}}   // 门楣、门框、门边竖扶手杆
    }
    // 车顶：方中带圆的车顶断面挤出来（外 + 内两层，薄壳）
    {const sh = new THREE.Shape(), N = 20, top = (x, r, h) => 2.2 + h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x / r), 3.2)), 1 / 3.2);
      for (let i = 0; i <= N; i++) {const x = -HW + 2 * HW * i / N; i ? sh.lineTo(x, top(x, HW, .52)) : sh.moveTo(x, top(x, HW, .52));}
      for (let i = N; i >= 0; i--) {const x = -(HW - .07) + 2 * (HW - .07) * i / N; sh.lineTo(x, top(x, HW - .07, .46) - .02);}
      g.put(new THREE.ExtrudeGeometry(sh, {depth: 2 * HB, bevelEnabled: false}).translate(0, 0, -HB), C.body);}
    g.box(-1.32, 1.32, 2.15, 2.2, -HB, HB, C.ceil);                                             // 车厢顶板
    for (const sz of [-1, 1]) {const z = sz * (HB - .03);                                       // 两头端墙（中间贯通道门洞 1.4 米宽）+ 贯通道折棚
      g.box(-1.32, -.7, 0, 2.15, z - .03, z + .03, C.endw); g.box(.7, 1.32, 0, 2.15, z - .03, z + .03, C.endw); g.box(-.7, .7, 1.95, 2.15, z - .03, z + .03, C.endw);
      const zb0 = sz * HB, zb1 = sz * (HB + .14); g.box(-.82, -.7, 0, 2.05, zb0, zb1, C.rubber); g.box(.7, .82, 0, 2.05, zb0, zb1, C.rubber); g.box(-.82, .82, 1.95, 2.07, zb0, zb1, C.rubber); g.box(-.7, .7, -.02, 0, zb0, zb1, C.floor2);}
    return g.merge();
  }
  function glassGeo() {const g = GB(); for (const sx of [-1, 1]) for (const [z0, z1] of SPANS) g.box(sx * 1.355, sx * 1.365, .95, 1.85, z0 + .45, z1 - .45, '#ffffff'); return g.merge();}
  function glowGeo() {const g = GB(); for (const x of [-.55, .55]) g.box(x - .12, x + .12, 2.135, 2.148, -HB + .4, HB - .4, '#fff7e8'); return g.merge();}   // 顶上两条灯带（不受光照，一直亮）
  function doorGeo() {const g = GB(); g.box(-.02, .02, -.975, .975, -.325, .325, '#e9ecef'); g.box(-.024, .024, .05, .75, -.24, .24, '#5a6d7c'); g.box(.02, .03, -.375, -.175, -.325, .325, LINE); return g.merge();}   // 一扇车门（中心在原点）：门窗（深色）、外侧接腰带
  function cabGeo() {   // 车头：封住端墙门洞 + 外面的车头（深色挡风玻璃、橙色边框、车头灯）
    const g = GB(); g.box(-.7, .7, 0, 1.95, HB - .05, HB - .01, '#d9dde0'); g.box(-.3, .3, 1.1, 1.75, HB - .06, HB - .05, '#30363c');
    g.box(-1.38, 1.38, -.9, 2.5, HB, HB + .1, C.body); g.box(-1.2, 1.2, .95, 2.05, HB + .1, HB + .12, '#1f2428'); g.box(-1.39, 1.39, .5, .9, HB + .1, HB + .13, LINE); g.box(-1.39, 1.39, 2.05, 2.2, HB + .1, HB + .13, LINE);
    return g.merge();}
  function cabGlowGeo() {const g = GB(); for (const x of [-.95, .95]) g.box(x - .16, x + .16, .1, .3, HB + .1, HB + .14, '#fffbe6'); g.box(-.5, .5, 2.06, 2.18, HB + .13, HB + .135, '#ff9a3c'); return g.merge();}   // 车头灯 + 头部线路牌
  function ledGeo() {const g = GB(); for (const sx of [-1, 1]) for (const d of DOOR_Z) g.put(new THREE.PlaneGeometry(1.34, .24).rotateY(-sx * PI / 2).translate(sx * (bayFinish ? 1.169 : 1.248), 2.035, d), '#ffffff'); return g.merge();}   // 门上报站屏（朝车厢里；生图建模：放大到正式车模门楣屏框的尺寸）
  const AD_IMG = METRO_AD.length >= 4;
  function adGeo() {   // 端墙广告（游戏里的宣传，4 张拼一张图）
    const g = GB(); let k = 0;
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) {const p = AD_IMG ? new THREE.PlaneGeometry(.76, .273) : new THREE.PlaneGeometry(.5, .72); if (sz > 0) p.rotateY(PI); p.translate(sx * 1.0, AD_IMG ? 1.7 : 1.45, sz * (HB - .07)); const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) if (AD_IMG) uv.setY(i, (3 - k + uv.getY(i)) / 4); else uv.setX(i, (k + uv.getX(i)) / 4); g.put(p, '#ffffff'); k++;}
    return g.merge();}
  function sleeveGeo() {   // 隧道套筒：跟着车走的一截隧道（只有左右墙、顶、道床，两头敞开，看得见前后车厢）
    const g = GB(), L = CL + .02, mk = (w, h) => new THREE.PlaneGeometry(L, h, 1, 1);
    for (const sx of [-1, 1]) {const p = mk(L, 5).rotateY(sx * PI / 2).translate(sx * 2.35, 1.1, 0); if (sx > 0) {const uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));} g.put(p, '#ffffff');}
    {const p = new THREE.PlaneGeometry(4.7, L).rotateX(PI / 2).translate(0, 3.6, 0), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), .02); g.put(p, '#ffffff');}
    {const p = new THREE.PlaneGeometry(4.7, L).rotateX(-PI / 2).translate(0, -1.3, 0), uv = p.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), .98); g.put(p, '#ffffff');}
    const ga = g.merge(), uv = ga.attributes.uv, pos = ga.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (pos.getZ(i) + L / 2) / 24);   // 沿车长每 24 米一节（一盏灯）
    return ga;}
  // ---- 材质 ----
  const toy = m => {m.userData.toy = true; return m;};
  const litV = (o = {}) => {const m = toy(new THREE.MeshStandardMaterial(Object.assign({vertexColors: true, roughness: .55, metalness: .05, envMapIntensity: .25}, o)));
    m.onBeforeCompile = s => {s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * .32;');}; return m;};   // 地下没太阳：自带三成自发光，玩具风
  const MAT = {shell: litV(), door: litV({roughness: .4}), glow: toy(new THREE.MeshBasicMaterial({vertexColors: true})),
    glass: toy(new THREE.MeshStandardMaterial({color: '#8fb8cc', roughness: .3, metalness: 0, envMapIntensity: .04, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide}))};
  const [ledC, ledG] = cv(1024, 192), ledT = ctex(ledC, false); MAT.led = toy(new THREE.MeshBasicMaterial({map: ledT}));
  const [adC, adG] = cv(1024, 368); {const ADS = [['鼓浪屿轮渡', '轮渡码头 → 钢琴码头', '船上按住 Shift 快进', '#2f6f9f'], ['云上厦门', '世茂海峡大厦 · 观光厅', '300 米看双子塔灯光秀', '#6a5a9a'], ['沙茶面快送', '骑电动车送外卖', '手机上接单 · Tab', '#c8622e'], ['跨海看海', '1 号线高崎至集美学村', '过高集海峡去集美学村', LINE]];
    ADS.forEach(([a, b, c, col], k) => {const x = k * 256; adG.fillStyle = '#fbf7ef'; adG.fillRect(x + 4, 4, 248, 360); adG.fillStyle = col; adG.fillRect(x + 4, 4, 248, 150); adG.fillStyle = '#ffffff'; adG.textAlign = 'center'; adG.textBaseline = 'middle';
      adG.font = `bold 40px ${FONT}`; adG.fillText(a, x + 128, 80); adG.fillStyle = '#2b2a26'; adG.font = `bold 24px ${FONT}`; adG.fillText(b, x + 128, 210, 230); adG.font = `20px ${FONT}`; adG.fillStyle = '#6b665c'; adG.fillText(c, x + 128, 260, 230);
      adG.fillStyle = col; adG.fillRect(x + 4, 330, 248, 34); adG.fillStyle = '#fff'; adG.font = `bold 18px ${FONT}`; adG.fillText('厦门 · 山海之间', x + 128, 348);});}
  MAT.ad = toy(new THREE.MeshBasicMaterial({map: ctex(adC, false)}));
  if (AD_IMG) {const [c2, g2] = cv(1024, 1472), t2 = ctex(c2, false); g2.fillStyle = '#fbf7ef'; g2.fillRect(0, 0, 1024, 1472); MAT.ad.map = t2;   // 生图广告：4 张 1024×368 横幅竖着拼一张
    METRO_AD.slice(0, 4).forEach((k, i) => {const im = new Image(); im.onload = () => {g2.drawImage(im, 0, i * 368, 1024, 368); t2.needsUpdate = true;}; im.src = `../assets/ui/metro/${k}.jpg`;});}
  const [slC, slG] = cv(512, 256); {const g = slG, gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#2a2d30'); gr.addColorStop(.5, '#3a3d40'); gr.addColorStop(1, '#232527'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#1b1c1e'; g.fillRect(0, 150, 512, 10); g.fillRect(0, 168, 512, 6); g.fillStyle = '#4a4d51'; g.fillRect(0, 0, 6, 256); g.fillRect(256, 0, 4, 256);   // 电缆、管片缝
    g.fillStyle = '#fff3d0'; g.fillRect(120, 96, 60, 14); const rg = g.createRadialGradient(150, 103, 2, 150, 103, 60); rg.addColorStop(0, 'rgba(255,240,200,.55)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(80, 40, 140, 130);}   // 一盏隧道灯
  if (bayFinish) tunnelLining(slG);
  const slT = ctex(slC, true); MAT.sleeve = toy(new THREE.MeshBasicMaterial({map: slT, side: THREE.DoubleSide}));
  const GEO = {shell: shellGeo(), glass: glassGeo(), glow: glowGeo(), door: doorGeo(), cab: cabGeo(), cabGlow: cabGlowGeo(), led: ledGeo(), ad: adGeo(), sleeve: sleeveGeo()};
  // 一套列车网格（实例化：6 节车厢共用一次绘制）；最多同时画 3 列
  function mkTrainMesh() {
    const g = new THREE.Group(); g.userData.metroKeep = true; g.visible = false; scene.add(g);
    const I = (geo, mat, n) => {const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.userData.noToy = true; g.add(m); return m;};
    const o = {g, shell: I(GEO.shell, MAT.shell, NC), glass: I(GEO.glass, MAT.glass, NC), glow: I(GEO.glow, MAT.glow, NC), led: I(GEO.led, MAT.led, NC), ad: I(GEO.ad, MAT.ad, NC),
      door: I(GEO.door, MAT.door, NC * 16), cab: I(GEO.cab, MAT.shell, 2), cabGlow: I(GEO.cabGlow, MAT.glow, 2), sleeve: I(GEO.sleeve, MAT.sleeve, NC)};
    o.glass.renderOrder = 2; o.sleeve.visible = false; return o;
  }
  const POOL = [mkTrainMesh(), mkTrainMesh(), mkTrainMesh()];
  // ---- 正式列车模型（生图建模 2026-11-30）：assets/bld/metro_car.glb（照 1 号线中车唐山 B 型车实拍，tools/v2/bld/metro/b_metro_car.py）----
  // 节点：car_ext 车体外壳 / car_glass 车窗 / car_int 内饰简版（每节一份）/ car_int_hi 内饰细节（只画离镜头最近、14 米内那一节）/ door_leaf 一扇车门 / cab 车头
  // 读进来之前先用上面的占位车；读到了把占位的车体、车窗、灯带、车门、车头藏掉，报站屏、广告、隧道套筒照旧用
  // 保留两侧空窗座，坐到窗前不会与模型或肩膀重叠。
  const passengers=bayFinish?[[-1,-4.8,5],[-1,-3.76,4],[1,-.88,2],[1,.88,3],[-1,4.78,6],[1,4.15,9],[-1,8.55,12]]:[[-1,-4.6,0],[-1,-3.65,4],[1,-.65,2],[1,.87,3],[-1,4.9,6],[1,4.16,9],[-1,8.62,12]];
  const GLB_KIND = {car_ext: 'car', car_glass: 'car', car_int: 'car', car_int_hi: 'hi', door_leaf: 'door', cab: 'cab'};   // passengers：每节车厢里坐着 / 站着的 Q 版乘客（只画离镜头 32 米内的车厢，省三列车 × 6 节的面数）
  const glbPrep = m => {m.userData.toy = true;
    if (m.userData.glass) {m.transparent = true; m.opacity = bayFinish ? .115 : .24; m.depthWrite = false; m.side = THREE.DoubleSide; m.roughness = .1; m.envMapIntensity = .1;}
    else if (m.userData.lit) {m.emissive = m.color.clone(); m.emissiveIntensity = 1.1;}
    else {m.emissive = m.color.clone(); m.emissiveIntensity = .3; m.envMapIntensity = .25;}   // 地下没太阳：和占位车一样自带三成自发光
    return m;};
  function addGlb(o, parts) {
    o.glbParts = parts.map(p => {const n = p.kind === 'car' || p.kind === 'pax' ? NC : p.kind === 'hi' ? 1 : p.kind === 'door' ? NC * 16 : 2;
      const im = new THREE.InstancedMesh(p.geo, p.mat, n); im.frustumCulled = false; im.userData.noToy = true; if (p.mat.transparent) im.renderOrder = 2; o.g.add(im); return {kind: p.kind, im};});
    for (const k of ['shell', 'glass', 'glow', 'door', 'cab', 'cabGlow']) o[k].visible = false;
  }
  // 降绘制（玩法设计 2026-11-30）：车模 54 个部件都是纯色材质，按「部件类 × 材质大类（实色 / 发光 / 玻璃）」合并成一个几何、颜色烘进顶点色：一列车 54 → 10 次绘制
  const MERGED = {O: litV({side: THREE.DoubleSide, roughness: .5}), G: null};
  MERGED.L = toy(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .3, side: THREE.DoubleSide})); MERGED.L.onBeforeCompile = sh => {sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * 1.1;');};
  ctx.GL && ctx.GL.loadAsync('../assets/bld/metro_car.glb?v=1012').then(gl => {
    const bins = new Map(); gl.scene.updateMatrixWorld(true);
    gl.scene.traverse(o => {if (!o.isMesh) return; let p = o; while (p && !GLB_KIND[p.name]) p = p.parent; if (!p||crafted&&p.name==='door_leaf') return;
      const mt = glbPrep(o.material), cls = mt.userData.glass ? 'G' : mt.userData.lit ? 'L' : 'O', key = GLB_KIND[p.name] + '|' + cls;
      let geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld); if (geo.index) geo = geo.toNonIndexed(); for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
      const n = geo.attributes.position.count, col = new Float32Array(n * 3), cc = mt.color; for (let i = 0; i < n; i++) {col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;} geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      let b = bins.get(key); if (!b) bins.set(key, b = {kind: GLB_KIND[p.name], cls, geos: [], mat: mt}); b.geos.push(geo);});
    const parts = [...bins.values()].map(b => {let mat = MERGED[b.cls]; if (b.cls === 'G') {mat = MERGED.G || (MERGED.G = Object.assign(b.mat.clone(), {vertexColors: true})); mat.color.set('#ffffff');} return {kind: b.kind, geo: mergeGeometries(b.geos), mat};});
    // 原车模把圆头人直接做进了 passengers 节点。改为和站台共用一套坐姿、站姿，每节车仍是一个实例。
    if (bayFinish) finishSaloon(ctx,parts,GB,SPANS,DOOR_Z,HB);
    const folk=makeFolk(THREE);
    const riders=crafted?carriage(parts,folk,passengers,DOOR_Z):passengers.map(([sx,z,i])=>folk.sit[i].clone().rotateY(-sx*Math.PI/2).translate(1.048*sx,0,z));
    if(!crafted)for(const [x,z,n,a] of (bayFinish?[[.63,-2.84,8,-.72],[-.62,1.89,14,1.31]]:[[.54,-1.14,8,-.57],[-.58,3.52,14,.92]]))
      riders.push(folk.stand[n].clone().rotateY(a).translate(x,0,z));
    const pax=mergeGeometries(riders);
    for(const g of riders)g.dispose();
    parts.push({kind:'pax',geo:pax,mat:folk.mat});
    for (const o of POOL) addGlb(o, parts);
  }).catch(e => console.warn('metro_car.glb 没读到，继续用占位车', e));
  const m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0, 0, 0), Y = new THREE.Vector3(0, 1, 0);
  const carM = (o, out) => out.makeRotationY(o.h).setPosition(o.x, o.y, o.z);
  const q4m = new THREE.Matrix4();
  function drawTrain(mesh, t, sideX, sleeve) {
    mesh.g.visible = true; mesh.led.visible = mesh.ad.visible = !!(R.aboard && t === ride);
    const f = t.door, out = Math.min(1, f / .25) * .07, slide = Math.max(0, (f - .25) / .75) * .62;
    for (let c = 0; c < NC; c++) {const o = t.cars[c]; carM(o, m4); for (const k of ['shell', 'glass', 'glow', 'led', 'ad']) mesh[k].setMatrixAt(c, m4);
      let k = c * 16; for (const sx of [-1, 1]) for (const d of DOOR_Z) for (const s2 of [-1, 1]) {const op = sx === sideX; m5.makeTranslation(sx * (1.37 + (op ? out : 0)), .975, d + s2 * (.325 + (op ? slide : 0))); mesh.door.setMatrixAt(k++, m5.premultiply(m4));}
      if (sleeve) {const show = sleeve[c]; if (show) mesh.sleeve.setMatrixAt(c, m4); else {m5.compose(v3.set(o.x, o.y, o.z), q4, zero); mesh.sleeve.setMatrixAt(c, m5);}}}
    carM(t.cars[0], m4); mesh.cab.setMatrixAt(0, m4); mesh.cabGlow.setMatrixAt(0, m4);
    carM(t.cars[NC - 1], m4); m5.makeRotationY(PI); m4.multiply(m5); mesh.cab.setMatrixAt(1, m4); mesh.cabGlow.setMatrixAt(1, m4);
    for (const k of ['shell', 'glass', 'glow', 'led', 'ad', 'door', 'cab', 'cabGlow', 'sleeve']) mesh[k].instanceMatrix.needsUpdate = true;
    if (mesh.glbParts) {   // 正式车模：车体 / 内饰每节一份，车门 16 扇（左侧那排转 180° 让外面朝外），车头两头，细节内饰放在离镜头最近的那节
      const cp = ctx.camera.position; let hc = -1, hd = 14 * 14;
      for (let c = 0; c < NC; c++) {const o = t.cars[c], d = (o.x - cp.x) ** 2 + (o.z - cp.z) ** 2 + (o.y + 1.2 - cp.y) ** 2; if (d < hd) {hd = d; hc = c;}}
      for (const p of mesh.glbParts) {
        if (p.kind === 'car') for (let c = 0; c < NC; c++) {carM(t.cars[c], m4); p.im.setMatrixAt(c, m4);}
        else if (p.kind === 'pax') {let k = 0; for (let c = 0; c < NC; c++) {const o = t.cars[c]; if (Math.abs(o.y-cp.y)<7 && (o.x - cp.x) ** 2 + (o.z - cp.z) ** 2 < 32 * 32) {carM(o, m4); p.im.setMatrixAt(k++, m4);}} p.im.count = k; p.im.visible = k > 0;}
        else if (p.kind === 'hi') {if (hc >= 0) {carM(t.cars[hc], m4); p.im.setMatrixAt(0, m4); p.im.count = 1;} else p.im.count = 0; p.im.visible = hc >= 0;}
        else if (p.kind === 'door') {for (let c = 0; c < NC; c++) {carM(t.cars[c], m4); let k = c * 16; for (const sx of [-1, 1]) for (const d of DOOR_Z) for (const s2 of [-1, 1]) {const op = sx === sideX;
          m5.makeTranslation(sx * (1.37 + (op ? out : 0)), .975, d + s2 * (.325 + (op ? slide : 0))); if (sx < 0) m5.multiply(q4m.makeRotationY(PI)); p.im.setMatrixAt(k++, m5.premultiply(m4));}}}
        else if (p.kind === 'cab') {carM(t.cars[0], m4); p.im.setMatrixAt(0, m4); carM(t.cars[NC - 1], m4); m5.makeRotationY(PI); m4.multiply(m5); p.im.setMatrixAt(1, m4);}
        p.im.instanceMatrix.needsUpdate = true;}
    }
    mesh.sleeve.visible = !!sleeve;
  }

  // =================== 跨海过场布景（占位，用到时才建）===================
  let STAGE = null;
  function mkStage() {
    const g = new THREE.Group(); g.userData.metroKeep = true; g.visible = false; scene.add(g);
    const sm = (c, o = {}) => toy(new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .8, emissive: c, emissiveIntensity: .12}, o)));
    const place = (geo, mat, lx, y, lz, rot = 0) => {const m = new THREE.Mesh(geo, mat); const [x, z] = SW(lx, lz); m.position.set(x, y, z); m.rotation.y = LC.yaw + rot; g.add(m); return m;};
    const inst = (geo, mat, list) => {const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([lx, y, lz, sx, sy, sz], i) => {const [x, z] = SW(lx, lz); m4.compose(v3.set(x, y, z), q4.setFromAxisAngle(Y, LC.yaw), new THREE.Vector3(sx || 1, sy || 1, sz || 1)); m.setMatrixAt(i, m4);}); m.frustumCulled = false; g.add(m); return m;};
    // 天空（渐变球，跟着镜头走）
    const sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 24, 12), toy(new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {top: {value: new THREE.Color('#3f8fe0')}, hor: {value: new THREE.Color('#d8ecf8')}},
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 top,hor;varying vec3 vP;void main(){float h=clamp(normalize(vP).y*2.2,0.,1.);gl_FragColor=vec4(mix(hor,top,h),1.);}'})));
    sky.renderOrder = -10; g.add(sky);
    // 海面（游戏里同一种水面着色器）
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000).rotateX(-PI / 2), ctx.waterMat ? ctx.waterMat({deep: [.01, .07, .12], shallow: [.018, .1, .14], amp: .13, foam: 0}) : sm('#2a6f86')); {const [x, z] = SW(0, LST / 2); sea.position.set(x, YS, z);} g.add(sea);
    // 跨海桥：桥面、两侧矮墙、桥墩（每 40 米）、接触网立柱（每 50 米）、两根接触网
    const DL = LST + 900, dz0 = -500;
    place(new THREE.BoxGeometry(9, 1.6, DL), sm('#c9c5bd'), 0, RAIL_S - .3 - .8, dz0 + DL / 2);
    for (const sx of [-1, 1]) {place(new THREE.BoxGeometry(.3, 1.1, DL), sm('#dcd8cf'), sx * 4.35, RAIL_S - .3 + .55, dz0 + DL / 2); place(new THREE.BoxGeometry(.06, .06, DL), sm('#2b2d30'), sx * 1.9, RAIL_S + 5.2, dz0 + DL / 2);}
    const piers = [], masts = []; for (let z = dz0; z < dz0 + DL; z += 40) piers.push([0, YS + (RAIL_S - 1.1 - YS) / 2, z, 1, RAIL_S - 1.1 - YS, 1]);
    for (let z = dz0; z < dz0 + DL; z += 50) for (const sx of [-1, 1]) masts.push([sx * 4.1, RAIL_S + 3.1, z]);
    inst(new THREE.BoxGeometry(3.4, 1, 2.2), sm('#b9b4aa'), piers);
    {const mg = mergeGeometries([new THREE.BoxGeometry(.25, 6.2, .25), new THREE.BoxGeometry(2.6, .14, .14).translate(-1.1, 2.3, 0)]);   // 立柱 + 伸到轨道上方的腕臂
      const ml = masts.map(([x, y, z]) => [x, y, z]), mm = new THREE.InstancedMesh(mg, sm('#8d949b', {metalness: .4}), ml.length); ml.forEach(([lx, y, lz], i) => {const [x, zz] = SW(lx, lz); m4.compose(v3.set(x, y, zz), q4.setFromAxisAngle(Y, LC.yaw + (lx > 0 ? 0 : PI)), one); mm.setMatrixAt(i, m4);}); mm.frustumCulled = false; g.add(mm);}
    // 两岸：南边厦门岛（高崎一侧）、北边集美；平地 + 一片片楼
    const land = sm('#9fae86'), land2 = sm('#b8b2a2');
    place(new THREE.BoxGeometry(9000, 4, 3000), land, 0, YS - 1, -1700); place(new THREE.BoxGeometry(9000, 4, 4000), land, 0, YS - 1, LST + 1900);
    const rnd = (() => {let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647;})();
    const city = [], jimei = [], roofs = [];
    for (let i = 0; i < 260; i++) {const lx = (rnd() - .5) * 7000, lz = -300 - rnd() * 2600; if (Math.abs(lx) < 30) continue; const h = 15 + rnd() * rnd() * 140; city.push([lx, YS + 1 + h / 2, lz, 18 + rnd() * 30, h, 18 + rnd() * 30]);}
    for (let i = 0; i < 200; i++) {const lx = (rnd() - .5) * 6000, lz = LST + 250 + rnd() * 2600; if (Math.abs(lx) < 40) continue; const h = 12 + rnd() * rnd() * 90; city.push([lx, YS + 1 + h / 2, lz, 16 + rnd() * 26, h, 16 + rnd() * 26]);}
    // 集美学村的嘉庚建筑：红砖楼身 + 绿琉璃 / 橙瓦大屋顶，沿岸一排（南薰楼最高，约 15 层）
    const KJ = [[-420, 22, 60], [-330, 18, 48], [-230, 26, 70], [-120, 54, 30], [-40, 20, 56], [60, 24, 64], [170, 18, 52], [280, 30, 70], [400, 22, 58], [520, 20, 50], [640, 26, 62]];
    for (const [lx, h, w] of KJ) {const lz = LST + 330 + Math.abs(lx) * .15; jimei.push([lx, YS + 1 + h / 2, lz, w, h, 22]); roofs.push([lx, YS + 1 + h + 3, lz, w * .78, 6, 18]);}
    inst(new THREE.BoxGeometry(1, 1, 1), sm('#d9d6cf'), city);
    inst(new THREE.BoxGeometry(1, 1, 1), sm('#c0553c'), jimei);
    inst(new THREE.ConeGeometry(.75, 1, 4).rotateY(PI / 4), sm('#2f8a5a'), roofs);
    // 高集海堤（老海堤：路 + 一排树）在西边、集美大桥在东边（远景）
    place(new THREE.BoxGeometry(34, 4, LST + 400), land2, -320, YS + 1, LST / 2);
    {const tr = []; for (let z = 0; z < LST; z += 22) tr.push([-305, YS + 6, z, 4, 6, 4]); inst(new THREE.ConeGeometry(1, 1, 6), sm('#3e7f4c'), tr);}
    place(new THREE.BoxGeometry(28, 2, LST + 1200), sm('#d6d3cc'), 1500, YS + 28, LST / 2);
    {const py = []; for (let z = -200; z < LST + 400; z += 120) py.push([1500, YS + 14, z, 6, 28, 4]); inst(new THREE.BoxGeometry(1, 1, 1), sm('#c6c1b8'), py);}
    // 远处的山（天马山一带）
    {const mt = []; for (let i = 0; i < 9; i++) mt.push([(i - 4) * 900 + (rnd() - .5) * 300, YS + 120, LST + 4600 + rnd() * 900, 900 + rnd() * 500, 260 + rnd() * 200, 700]); inst(new THREE.ConeGeometry(.5, 1, 7), sm('#6f8f72'), mt);}
    // 集美学村站（高架站，侧式站台 + 雨棚 + 站名牌）
    const pf = sm('#cfcac0'), cano = sm('#f2f0ea'), lz0 = LST;   // 列车在 SGN 上 s = LST + 300 停车，对应布景 z = LST
    for (const sx of [-1, 1]) {const lx = sx > 0 ? 4.2 : -7.6; place(new THREE.BoxGeometry(4, 1, 124), pf, lx, RAIL_S + 1.08 - .5, lz0); place(new THREE.BoxGeometry(5, .25, 124), cano, lx, RAIL_S + 5.2, lz0);}
    const [nC, nG] = cv(1024, 256); nG.fillStyle = '#ffffff'; nG.fillRect(0, 0, 1024, 256); nG.fillStyle = LINE; nG.fillRect(0, 0, 1024, 20); nG.fillRect(0, 236, 1024, 20); nG.textAlign = 'center'; nG.textBaseline = 'middle';
    nG.fillStyle = '#1d1d1f'; nG.font = `bold 110px ${FONT}`; nG.fillText('集美学村', 512, 110); nG.fillStyle = '#4a4f55'; nG.font = `44px ${FONT}`; nG.fillText('Jimei Xuecun', 512, 192);
    const nm = toy(new THREE.MeshBasicMaterial({map: ctex(nC, false), side: THREE.DoubleSide}));
    for (const dz of [-36, -12, 12, 36]) place(new THREE.PlaneGeometry(5, 1.25), nm, -5.7, RAIL_S + 3.6, lz0 + dz, PI / 2);
    g.traverse(o => {if (o.isMesh) {o.castShadow = o.receiveShadow = false;}});
    return {g, sky};
  }
  let fogSave = null;
  function stageOn(on) {
    if (on && !STAGE) STAGE = ctx.seaStage ? ctx.seaStage.build({scene, SW, LC, YS, RAIL_S, LST, FONT}) : mkStage();   /* 地编：正式跨海布景（crosssea.js），占位 mkStage 留作后备 */ if (!STAGE) return; if (STAGE.g.visible === on) return; STAGE.g.visible = on;
    const tod = ctx.getTod ? ctx.getTod() : 'day', u = STAGE.sky.material.uniforms;
    if (on) {const S = {day: ['#3f8fe0', '#d8ecf8'], dusk: ['#5560c4', '#ffc98c'], night: ['#0d1844', '#3d58a6'], sand: ['#9fb8c8', '#e9ebe5']}[tod] || ['#3f8fe0', '#d8ecf8']; u.top.value.set(S[0]); u.hor.value.set(S[1]);
      if (scene.fog) {fogSave = [scene.fog.near, scene.fog.far]; scene.fog.near = 1800; scene.fog.far = 9000;}}
    else if (scene.fog && fogSave) {scene.fog.near = fogSave[0]; scene.fog.far = fogSave[1]; fogSave = null;}
  }

  // =================== 闸机扇门（每站两道 × 7 通道 × 2 扇，进到那一站时再建）===================
  const LANE = [...Array(7)].map((_, k) => -4.5 + k * 1.5), GU = [-23, 23];
  const flapMat = toy(new THREE.MeshStandardMaterial({color: '#f08a2e', emissive: '#f08a2e', emissiveIntensity: .3, roughness: .4, transparent: true, opacity: .85}));
  function flapsOf(st) {if (st._flaps) return st._flaps; const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .45, .03), flapMat, 28); m.frustumCulled = false; st.grp.add(m); st._flaps = {m, f: -1}; setFlaps(st, 0); return st._flaps;}
  function setFlaps(st, f) {const F = flapsOf(st); if (Math.abs(F.f - f) < .01) return; F.f = f; let k = 0; const y = (st.HC - st.G) + .78;
    for (const gu of GU) for (const v of LANE) for (const s2 of [-1, 1]) {const w = .44 * (1 - f * .85); m4.compose(v3.set(v + s2 * (.45 - w / 2), y, gu), q4.identity(), new THREE.Vector3(w, 1, 1)); F.m.setMatrixAt(k++, m4);} F.m.instanceMatrix.needsUpdate = true;}

  // =================== 站台候车的人（Q 版小人，toyfolk.js）：屏蔽门两边排队 + 座椅上坐几个；车快来时越聚越多，开门后陆续上车（看不见了）===================
  const PAXU = [0, 3, 6, 9, 12, 15, 18, 21], PS = PAXU.length * 2;   // 每侧挑 8 樘门，门两边各站一个（每侧最多 16 人）
  function paxOf(st) {
    if (st._pax !== undefined) return st._pax; st._pax = null;
    try {const F = makeFolk(THREE), y = st.HP - st.G, items = [], seats = []; let sd = st.idx * 977 + 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (const sg of [-1, 1]) for (const k of PAXU) for (const e of [-1, 1]) {const du = st.DOORS[sg][k]; items.push({x: sg * (PW - 1.05 - rnd() * .35), y, z: du + e * ((bayFinish ? .965 : .62) + rnd() * .2), ry: sg * PI / 2 + (rnd() - .5) * .5, v: Math.floor(rnd() * (bayFinish ? 14 : 5))});}
      for (const u of [-54, -44, -34, 34, 44, 54]) for (const sg of [-1, 1]) if (rnd() < .35) seats.push({x: sg * .46, y: y + .02, z: u + (rnd() - .5) * 1.6, ry: sg * PI / 2, v: Math.floor(rnd() * (bayFinish ? 9 : 3))});
      const stand = F.crowd(st.grp, items, 'stand'), sit = seats.length ? F.crowd(st.grp, seats, 'sit') : {ims: []};
      st.grp.updateMatrixWorld(true); for (const im of [...stand.ims, ...sit.ims]) {im.computeBoundingSphere(); im.visible = true;}   // 先算好世界矩阵和包围球：不然 indoor.js 按「离玩家 200 米外的小人群」把刚建的藏掉
      const perm = () => {const a = [...Array(PS).keys()]; for (let k = a.length - 1; k > 0; k--) {const j = Math.floor(rnd() * (k + 1)); [a[k], a[j]] = [a[j], a[k]];} return a;};   // 人数少时随机散在各个门口，不挤在一头
      st._pax = {ims: [...stand.ims, ...sit.ims], stand, items, ord: {1: perm(), '-1': perm()}, n: {1: -1, '-1': -1}};} catch (e) {console.warn('站台小人', e);}
    return st._pax;}
  function paxStep(st) {
    const X = paxOf(st); if (!X) return; const i = ST.indexOf(st);
    for (const [sg, dir] of [[-1, 'N'], [1, 'S']]) {
      let n;
      if (dir === 'S' ? i === 0 : (active !== 1 || NS>8) && i === NS - 1) n = 0;  // 终到清客侧不排队，1 号线北行继续跨海
      else {let dw = null; for (const t of drawn) if (dwellSt(t) === st && t.seg.dir === dir) dw = t;
        const e = eta(i, dir); n = dw ? (dw.door > .5 ? Math.round(PS * Math.max(0, 1 - (dw.tau - 3) / 9)) : dw.tau < 3 ? PS : 0) : Math.max(1, Math.floor((1 - (e === null ? 0 : e) / HD) * PS + .5));}
      n = Math.min(PS, n); if (X.n[sg] === n) continue; X.n[sg] = n;
      const base = sg < 0 ? 0 : PS, ord = X.ord[sg]; for (let k = 0; k < PS; k++) {const j = base + ord[k], o = X.items[j]; X.stand.set(j, o.x, o.y, o.z, o.ry, k < n ? 1 : 0);}}
  }

  // =================== 界面：F 提示、顶部报站条、目的地菜单、白色闪屏 ===================
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr); let prK = '';
  pr.addEventListener('click',()=>{if(pr.dataset.rail==='1' && !ctx.express?.modal())ctx.express?.fromMetro();});
  const prompt = (a, b = '') => {const link = a==='前往高铁候车厅';pr.dataset.rail=link?'1':'0';pr.style.pointerEvents=link?'auto':'';pr.style.cursor=link?'pointer':'';
    const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  const hEl = document.createElement('div'); hEl.className = 'panel xhud'; hEl.style.cssText = 'min-width:420px;top:auto;bottom:182px'; document.body.appendChild(hEl); let hK = '';   /* 放在 F 提示上面（顶上是提示条 toast 的位置） */
  // UI设计 v=437：有 xmUI.metro 就用玩具风顶部报站条 / 跨海横幅（key 是当前报站键），没有就用原来的 xhud
  const hud = (a, b = '') => {const M = window.xmUI && window.xmUI.metro; if (M) {hEl.style.display = 'none'; M.ann(a || '', b, R.aboard ? R.annK : (a ? 'st' : ''), MT.lines[active - 1]); return;}
    const k = a ? a + b : ''; if (k === hK) return; hK = k; if (!a) {hEl.style.display = 'none'; return;} hEl.style.display = 'block'; hEl.innerHTML = `<div class="a">${a}</div><div class="b">${b}</div>`;};
  const mEl = document.createElement('div'); mEl.className = 'panel xmenu'; document.body.appendChild(mEl); let menu = null;
  mEl.addEventListener('click', e => {const r = e.target.closest('[data-i]'); if (!r || !menu) return; const it = menu.items[+r.dataset.i]; closeMenu(); if (it) it.act();});
  function openMenu(title, items, ft) {menu = {items}; mEl.innerHTML = `<div class="mhd">${title}</div>` + items.map((q, i) => `<div class="mi" data-i="${i}"><b>${i + 1}</b><span>${q.n}<small>${q.sub || ''}</small></span><i>›</i></div>`).join('') + `<div class="mft">${ft || '按数字键或点击选择 · <kbd>F</kbd> / <kbd>Esc</kbd> 取消'}</div>`; mEl.style.display = 'block'; document.exitPointerLock?.();}
  let menuUI = null; const closeMenu = () => {menu = null; mEl.style.display = 'none'; if (menuUI) {menuUI.close(); menuUI = null;}};
  const flash = document.createElement('div'); flash.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:20;transition:opacity .9s ease-out'; document.body.appendChild(flash);
  const doFlash = () => {flash.style.transition = 'none'; flash.style.opacity = 1; void flash.offsetWidth; flash.style.transition = 'opacity .9s ease-out'; flash.style.opacity = 0;};
  const say = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const chime=(two=true)=>ctx.fieldAudio?.shot(two?'bell':'click',two?.17:.24);
  // 门上报站屏（所有车厢共用一张画布，文字变了才重画）
  let ledK = '';
  function drawLed(line1, line2, hi) {const k = line1 + '|' + line2 + '|' + hi; if (k === ledK) return; ledK = k; const g = ledG;
    if (drawMetroLed) {drawMetroLed(g, 1024, 192, {l1: line1, l2: line2, hi, stations: ST,no:active,color:MT.lines[active-1].color}); ledT.needsUpdate = true; return;}   // UI设计：玩具风到站屏
    g.fillStyle = '#0c0f14'; g.fillRect(0, 0, 1024, 192); g.fillStyle = '#ff8a2a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `bold 52px ${FONT}`; g.fillText(line1, 26, 50, 970);
    g.fillStyle = '#ffd7a8'; g.font = `30px ${FONT}`; g.fillText(line2, 26, 104, 970);
    g.strokeStyle = LINE; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 158); g.lineTo(984, 158); g.stroke();
    for (let i = 0; i <= NS; i++) {const x = 40 + i * (944 / NS), on = i === hi; g.fillStyle = on ? '#ff3b2a' : '#ffffff'; g.beginPath(); g.arc(x, 158, on ? 11 : 7, 0, 7); g.fill(); g.fillStyle = on ? '#ffb08a' : '#9aa3ad'; g.font = `${on ? 'bold ' : ''}17px ${FONT}`; g.textAlign = 'center'; g.fillText(i < NS ? ST[i].name : '集美学村', x, 182);}
    ledT.needsUpdate = true;}
  drawLed('厦门地铁 1 号线', '镇海路 ⇄ '+LC.name+' · 跨海段途经集美学村', -1);

  // =================== 乘车状态 ===================
  const R = {carry: [0, 0], aboard: null, trip: null, seat: null, nearSt: null, prevCars: null, annK: '', sea: false};
  const trains = [...Array(Math.max(...tables.map(t=>t.KT)))].map(() => ({})), ride = {};
  const curStOf = P => {const st = MT.inside0(P); return st;};
  const inside0 = MT.inside, encl0 = MT.enclosed; MT.inside0 = inside0;
  MT.inside = P => inside0(P) || (R.aboard ? R.nearSt : null);             // 在车上（隧道里、跨海桥上）也算在地铁里：室内模式继续把城市整块藏掉
  MT.enclosed = (st, P) => R.aboard ? true : encl0(st, P);
  let drawn = [];                                                          // 这一帧画出来的列车状态（碰撞、上车判断用）
  const inCar = (o, x, z, y, pad = 0) => {if (Math.abs(y - o.y) > 1.6) return null; const [lx, lz] = toL(o, x, z); return Math.abs(lx) < HW + pad && Math.abs(lz) <= CL / 2 ? [lx, lz] : null;};
  const doorAt = lz => DOOR_Z.some(d => Math.abs(lz - d) < DH - .03);
  const platSide = (t, st) => {const o = t.cars[2], [lx] = toL(o, st.x, st.z); return lx > 0 ? 1 : -1;};   // 站台在车厢哪一侧（局部 X 正负）
  const dwellSt = t => t.seg.k === 'dwell' && t.seg.st !== undefined ? ST[t.seg.st] : null;
  // ---- 碰撞：车厢墙、座椅、车头车尾挡人；门开着时站台那一侧的门洞能走 ----
  function carBlock(x, z, y) {
    for (const t of drawn) for (let c = 0; c < NC; c++) {const o = t.cars[c], L = inCar(o, x, z, y, .25); if (!L) continue; const [lx, lz] = L;
      if (y > o.y + 2.6 || y < o.y - 1.2) continue;
      const endF = c === 0 && lz > HB - .3, endB = c === NC - 1 && lz < -HB + .3; if (endF || endB) return true;   // 车头、车尾
      if (Math.abs(lz) > HB - .05) {if (Math.abs(lx) < .66) continue; return true;}                                  // 贯通道
      if (Math.abs(lx) < .82) continue;                                                                                // 过道
      if (doorAt(lz) && t.door > .6 && Math.sign(lx) === t.side) continue;                                             // 开着的车门
      return true;}
    return false;}
  function gapPass(st, u, v) {for (const t of drawn) {if (dwellSt(t) !== st || t.door < .6) continue; const sd = t.seg.dir === 'N' ? -1 : 1; if (Math.sign(v) !== sd) continue; const av = Math.abs(v); if (av < PW - .5 || av > PW + .6) continue; if (st.DOORS[sd].some(du => Math.abs(u - du) < DH - .03)) return true;} return false;}
  function carAtSt(st, u, v, y) {const [x, z] = st.L2W(u, v); for (const t of drawn) for (const o of t.cars) if (inCar(o, x, z, y, .3)) return true; return false;}
  MT.pass = (st, u, v, y) => carAtSt(st, u, v, y) || (y < st.HP + 2 && gapPass(st, u, v));
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (!drawn.length) return false; if (carBlock(x, z, y)) return true; return gateBlock(x, z, y);});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {for (const t of drawn) for (const o of t.cars) if (inCar(o, x, z, y, .3)) return true; return false;});   // 车厢里不管城市楼块的碰撞（人在地下，头顶是楼）
  ctx.surfaces.push((x, z, yNow) => {let best = null;
    for (const t of drawn) for (const o of t.cars) {if (inCar(o, x, z, yNow, .05) && o.y <= yNow + .7) best = best === null ? o.y : Math.max(best, o.y);}
    if (best === null) for (const t of drawn) {const st = dwellSt(t); if (!st || t.door < .6) continue; const [u, v] = st.W2L(x, z); if (gapPass(st, u, v)) best = st.HP;}
    return best;});
  // ---- 闸机：没刷码的从非付费区往里走会被扇门挡住；出站随便走 ----
  let gateSt = null;
  function gateBlock(x, z, y) {
    const st = gateSt; if (!st || Math.abs(y - st.HC) > 1.5) return false; const [u, v] = st.W2L(x, z); if (Math.abs(v) > 5.6) return false;
    for (const gu of GU) {if (Math.abs(u - gu) > .9) continue; const P = ctx.__P, [pu] = st.W2L(P.x, P.z); if (Math.abs(pu) < Math.abs(gu)) return false; return !(R.trip && R.trip.st === st.id && !R.trip.inside);}
    return false;}
  // 为了让闸机碰撞在没有列车时也生效：drawn 为空时 blockers 直接返回 false，所以单独再挂一个
  (ctx.blockers).push((x, z, y) => drawn.length ? false : gateBlock(x, z, y));

  // =================== 每帧 ===================
  const _t = {};
  let stepped = false, ffOn = false;
  const keyDown = {};
  addEventListener('keydown', e => {keyDown[e.code] = true;}); addEventListener('keyup', e => {keyDown[e.code] = false;});
  let coastMode=false;
  function step(dt) {
    if(coastMode)return;
    const P = ctx.__P, walk = ctx.getMode ? ctx.getMode() === 'walk' : true;
    if (R.aboard && (!walk || !P)) alight(null, true);
    ffOn = !!(R.aboard && (keyDown.ShiftLeft || keyDown.ShiftRight));
    T += dt * (ffOn ? FF : 1);
    const st0 = P && walk ? inside0(P) : null;
    if (!R.aboard && st0 && st0.no!==active) {closeMenu();R.trip=null;useLine(st0.no);}
    if (!R.aboard && !st0 && active!==1) {closeMenu();R.trip=null;useLine(1);}
    drawn = [];
    // ---- 坐着的这列车：先算新位置，再把人按车厢局部坐标搬过去 ----
    if (R.aboard) {
      const t = trainAt(R.aboard.id, ride); t.side = t.seg.k === 'dwell' && dwellSt(t) ? platSide(t, dwellSt(t)) : 1;
      const old = R.prevCars;
      if (old) {let bc = -1, bd = 1e9, bl = null; for (let c = 0; c < NC; c++) {const L = toL(old[c], P.x, P.z); if (Math.abs(L[0]) < 2.2 && Math.abs(L[1]) < CL / 2 + .5 && Math.abs(L[1]) < bd) {bd = Math.abs(L[1]); bc = c; bl = L;}}
        if (bc < 0) {alight(null, true);}
        else {const n = t.cars[bc], [x, z] = toW(n, bl[0], bl[1]); P.y = n.y + (P.y - old[bc].y); R.carry[0] += x - P.x; R.carry[1] += z - P.z; P.x = x; P.z = z; P.yaw += wrapA(n.h - old[bc].h); R.aboard.car = bc;
          if (!!t.seg.stage !== R.aboard.stage) {R.aboard.stage = !!t.seg.stage; doFlash(); stageOn(R.aboard.stage);}}}
      if (R.aboard) {R.prevCars = t.cars.map(o => Object.assign({}, o)); drawn.push(t);
        // 最近的车站（室内模式留它的地下组）：跨海桥上用吕厝
        let bs = LC, bd = 1e18; if (!t.seg.stage) for (const s of ST) {const d = (s.x - P.x) ** 2 + (s.z - P.z) ** 2; if (d < bd) {bd = d; bs = s;}} R.nearSt = bs;}
    }
    // ---- 车站附近的其他车（站台上等车、看车进站）----
    const here = R.aboard ? (dwellSt(ride) || null) : (st0 && P.y < st0.HC - 2 ? st0 : null);   // 站厅、通道里看不到站台层的车，不画
    if (here) {const cand = [];
      for (let id = 0; id < KT; id++) {if (R.aboard && id === R.aboard.id) continue; const ph = ((T + id * HD) % TT + TT) % TT, sg = segAt(ph); if (sg.k === 'hide' || sg.stage) continue;
        const o0 = segPos(sg, ph); if (Math.hypot(o0[0] - here.x, o0[1] - here.z) > 200) continue;   // 先粗筛（车中心离站 200 米外不可能有车厢进站台）
        const t = trainAt(id, trains[id]); let inBox = false, d = 1e9;
        for (const o of t.cars) {const [u, v] = here.W2L(o.x, o.z); if (Math.abs(u) < 68 + CL / 2 && Math.abs(v) < 12 && Math.abs(o.y - here.HP) < 6) {inBox = true; d = Math.min(d, Math.abs(u));}}   // 站台盒子两头是隧道口黑墙（u = ±68），车厢中心在 ±78 以内才看得见
        if (inBox) cand.push([d, t]);}
      cand.sort((a, b) => a[0] - b[0]); for (const [, t] of cand.slice(0, R.aboard ? 2 : 3)) {const ds = dwellSt(t); t.side = ds ? platSide(t, ds) : 1; drawn.push(t);}}
    // ---- 画 ----
    for (let i = 0; i < POOL.length; i++) {const t = drawn[i]; if (!t) {POOL[i].g.visible = false; continue;}
      let sleeve = null; if (R.aboard && t === ride && !t.seg.stage) sleeve = t.cars.map(o => !ST.some(s => {const [u, v] = s.W2L(o.x, o.z); return Math.abs(u) < 78 && Math.abs(v) < 12 && Math.abs(o.y - s.HP) < 4;}));
      drawTrain(POOL[i], t, t.side, sleeve);}
    if (R.aboard && ride.path) {const f = ride.flip ? -1 : 1; slT.offset.x = (f * ride.s / 24) % 1;}
    if (STAGE && STAGE.g.visible) STAGE.sky.position.copy(ctx.camera.position);
    // ---- 屏蔽门：跟着停在站里的车一起开关 ----
    const doorSt = here || st0;
    if (doorSt) {const F = {1: 0, '-1': 0}; for (const t of drawn) if (dwellSt(t) === doorSt) {const sd = t.seg.dir === 'N' ? -1 : 1; F[sd] = Math.max(F[sd], t.door);} doorSt.setDoors && (doorSt.setDoors(1, F[1]), doorSt.setDoors(-1, F[-1]));}
    if (here) paxStep(here);
    for (const s of ST) if (s._pax) {const on = s === here; if (s._pax.on !== on) {s._pax.on = on; for (const im of s._pax.ims) im.visible = on;}}   // 站厅、通道里不画站台上的人
    for (const s of ST) if (s !== doorSt && s.doorF && (s.doorF[1] || s.doorF[-1])) {s.setDoors(1, 0); s.setDoors(-1, 0);}
    // ---- 闸机 ----
    gateSt = st0 && P && Math.abs(P.y - st0.HC) < 1.5 ? st0 : null;
    if (gateSt) {const [pu, pv] = gateSt.W2L(P.x, P.z), outSide = Math.abs(pu) > 23.3, nearG = Math.abs(Math.abs(pu) - 23) < 2.2 && Math.abs(pv) < 5.8;
      if (R.trip && R.trip.st === gateSt.id && !R.trip.inside && Math.abs(pu) < 22.2) R.trip.inside = true;
      if (gateSt.deep && Math.abs(pu)>24.4 && !R.aboard) {transfer(gateSt,true,Math.sign(pu));return;}
      if (R.trip && R.trip.inside && outSide && Math.abs(pu) > 24.4) {if (R.trip.rode || R.trip.st !== gateSt.id) say('出站', '欢迎再次乘坐厦门地铁 · ' + stationLabel(gateSt.name)); R.trip = null;}
      const open = (R.trip && R.trip.st === gateSt.id && !R.trip.inside && outSide) || (!outSide && nearG);
      const F = flapsOf(gateSt); setFlaps(gateSt, Math.max(0, Math.min(1, F.f + (open ? 1 : -1) * dt * 4)));}
    // ---- 上车 / 下车 ----
    if (P && walk && !R.aboard && st0 && Math.abs(P.y - st0.HP) < 1.2) for (const t of drawn) {if (dwellSt(t) !== st0 || t.door < .3) continue; let hit = false; for (const o of t.cars) {const L = inCar(o, P.x, P.z, P.y); if (L && Math.abs(L[0]) < HW - .02) hit = true;} if (hit) {board(t, st0); break;}}
    if (R.aboard) {const t = ride, ds = dwellSt(t); let inAny = false; for (const o of t.cars) {const L = inCar(o, P.x, P.z, P.y); if (L && Math.abs(L[0]) < HW + .02) inAny = true;}
      if (!inAny && ds && t.door > .3) alight(ds);
      else if (ds && t.seg.term && t.tau > t.seg.dur - 7.5) {
        const sd=t.seg.dir==='N'?-1:1,du=ds.DOORS[sd][12],[x,z]=ds.L2W(du,sd*(PW-1.5));
        P.x=x;P.z=z;P.y=ds.HP;R.seat=null;alight(ds);say('终点站 '+ds.name,'本次列车终到，请换乘或出站');}}
    announce(P);
    prompts(P);
  }
  function board(t, st) {R.aboard = {id: t.id, board: ST.indexOf(st), car: 2, stage: false}; R.prevCars = t.cars.map(o => Object.assign({}, o)); R.sea = false; Object.assign(ride, t); ride.cars = t.cars.map(o => Object.assign({}, o));
    if (R.trip) R.trip.rode = true; const to = t.seg.dir === 'N' ? (active!==1||NS>8?LC.name:st === LC ? '集美学村（跨海段）' : '吕厝 · 集美学村') : ST[0].name;
    say('上车了', `${active} 号线 · 开往 ${to} · 车里按 F 坐下 · 按住 Shift 快进`); chime(false);}
  function alight(st, quiet) {const a = R.aboard; R.aboard = null; R.prevCars = null; R.seat = null; R.nearSt = null; stageOn(false); if (a && a.stage) doFlash();
    if (!st || quiet) return; const from = ST[a.board]; say('下车 · ' + stationLabel(st.name), st === from ? '原站下车' : `从 ${from.name} 坐到 ${st.name}${R.sea ? '（还去集美学村看了海）' : ''}`);
    if (st !== from) {ctx.emit && ctx.emit('metro', from.name + '→' + st.name); ctx.emit && ctx.emit('metro_ride', {from: from.name, to: st.name, sea: R.sea});}}
  // ---- 报站 ----
  function announce(P) {
    if (!R.aboard) {R.annK = ''; return;}
    const t = ride, sg = t.seg, dirTo = sg.dir === 'N' ? active===1&&NS===8?'吕厝 · 集美学村':LC.name : ST[0].name, dest = R.trip && R.trip.dest !== undefined ? R.trip.dest : null;
    let a = '', b = '', key = '', hi = -1, l1 = '', l2 = '';
    const nm = i => i === 'jm' ? '集美学村' : ST[i].name;
    if (sg.k === 'run' && sg.to !== undefined) {const left = sg.pr.d - (t.s - sg.s0), toN = nm(sg.to); hi = sg.to === 'jm' ? NS : sg.to;
      if (sg.stage && NS>8) {key='stage'+sg.to; a=(sg.dir==='N'?'列车正在通过高集海峡':'列车正在返回厦门岛')+' · 下一站 '+toN; b='沿途请欣赏海景'; l1='跨海段 · 下一站 '+toN; l2=ST[sg.to].en;}
      else if (sg.stage) {const go = sg.to === 'jm'; a = go ? '列车正在通过高集海峡 · 前方到站 集美学村' : '列车正在返回厦门岛 · 下一站 吕厝'; b = go ? '右手边是高集海堤和厦门大桥，远处是集美大桥 · 左手边远处是杏林大桥' : '左手边是高集海堤和厦门大桥 · 右手边远处是杏林大桥'; key = 'stage' + sg.to; l1 = go ? '跨海段 · 前方到站 集美学村' : '跨海段 · 下一站 吕厝'; l2 = go ? 'Next: Jimei Xuecun · 高集海峡' : 'Next: Lücuo · 返回厦门岛';}
      else if (left < 380) {a = `前方到站 ${toN} · 开左侧门`; b = dest === sg.to ? '到你要去的站了，准备下车' : '下车的乘客请提前做好准备'; {const nextLine = ST[sg.to]?.change?.no; if (nextLine) b = `可换乘 ${nextLine} 号线 · ` + b;} key = 'near' + sg.to; l1 = `前方到站  ${toN}`; l2 = `${ST[sg.to] ? ST[sg.to].en : 'Jimei Xuecun'} · 左侧开门 Doors open on the left`;}
      else {a = `下一站 ${toN}`; b = (ctx.content && ctx.content.metroIntro ? ctx.content.metroIntro(toN) : '') || `本次列车开往 ${dirTo}` + (sg.from === 'jm' ? ' · 已经回到厦门岛方向' : ''); key = 'next' + sg.to; l1 = `下一站  ${toN}`; l2 = `Next: ${ST[sg.to] ? ST[sg.to].en : 'Jimei Xuecun'} · 开往 ${dirTo}`;}}
    else if (sg.k === 'run' && sg.out) {if (sg.dir === 'N') {a = '列车即将驶出地下 · 前方是跨海段'; b = '本次列车开往集美学村，请欣赏窗外的海景'; key = 'outN'; l1 = '前方 跨海段 · 开往集美学村'; l2 = '高崎 → 集美学村 · 过高集海峡';} else {a = '列车开往折返线'; b = ''; key = 'outS';}}
    else if (sg.k === 'dwell') {
      if (sg.jm) {a = '集美学村 到了'; b = '本次列车在这里折返，开回吕厝 · 游戏里不能在集美下车'; key = 'jm'; hi = NS; l1 = '集美学村  Jimei Xuecun'; l2 = '本站折返 · 开往 吕厝 · 镇海路';
        if (!R.sea) {R.sea = true; seaDone();}}
      else {const s = ST[sg.st]; hi = sg.st; if(active===1&&NS>8&&s.name==='集美学村'&&sg.dir==='N'&&!R.sea){R.sea=true;seaDone();} l1 = `${s.name}  到了`; l2 = `${s.en} · 左侧开门`;
        if (t.tau > sg.dur - 6.5) {a = '车门即将关闭'; b = '请勿上下车 · 注意安全'; key = 'close' + sg.st;}
        else if (sg.term) {a = '终点站 '+s.name+' 到了'; b = '请全体乘客下车 · 谢谢乘坐厦门地铁'; key = 'term';}
        else if (sg.dir === 'N' && sg.st === 0) {a = stationLabel(s.name) + ' · 本次列车开往 '+dirTo; b = '车门关闭前都能上车 · 车里按 F 坐下'; key = 'org';}
        else if (NS===8 && sg.dir === 'N' && sg.st === NS - 1) {a = '吕厝 到了 · 左侧开门'; b = '本次列车继续开往集美学村（跨海段）· 想看海就别下车'; key = 'lc';}
        else {a = `${s.name} 到了 · 左侧开门`; b = dest === sg.st ? '到你要去的站了 · 走出车门就算下车' : '下车请走出车门 · 车门开着时也能上车'; key = 'arr' + sg.st;}}}
    if (key && key !== R.annK) {R.annK = key; chime(!key.startsWith('close'));}
    if (l1) drawLed(l1, l2, hi);
    R.ann = a ? [a, b] : null;
  }
  function seaDone() {
    const n = ls('metroSea', 0) + 1; lsSet('metroSea', n);
    const G = ctx.game; if (G && G.stampAt) G.stampAt('地铁跨海 · 集美学村');
    say(n === 1 ? '成就：跨海看海' : '又一次跨海', n === 1 ? '坐 1 号线过了高集海峡，到了集美学村 · 打卡 +¥10、集齐「地铁 1 号线」+¥100' : `第 ${n} 次坐跨海段`);
    ctx.emit && ctx.emit('metro_sea', n);
  }
  // ---- 提示、顶部条 ----
  const fmt = s => s === null ? '—' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let act = null;
  function seatSpot(o, lx, lz) {   // 离人最近的座位（车厢局部）
    let best = null, bd = 1.4;
    for (const sx of [-1, 1]) for (const [z0, z1] of SPANS) {const a0 = z0 + .45, a1 = z1 - .45; for (let z = a0; z <= a1 + 1e-6; z += .55) {if(passengers.some(([s,v])=>s===sx&&Math.abs(v-z)<.66))continue;const d = Math.hypot(sx * 1.02 - lx, z - lz); if (d < bd) {bd = d; best = [sx, z];}}}
    return best;}
  function prompts(P) {
    act = null;
    if (menu || !P) {prompt(''); hud(menu ? '' : ''); return;}
    if (R.aboard) {
      const o = ride.cars[R.aboard.car]; const [lx, lz] = toL(o, P.x, P.z);
      if (R.seat) {prompt('起身', 'WASD 也能起身'); act = standUp;}
      else {const sp = seatSpot(o, lx, lz); if (sp) {prompt('坐下', '长条座椅'); act = () => sit(sp);} else prompt('');}
      const a = R.ann || [active + ' 号线 · 车厢里', '车里按 F 坐下'];
      hud(a[0] + (ffOn ? '　▶▶ 快进 ×6' : ''), a[1] + (ffOn ? '' : ' · 按住 Shift 快进'));
      return;}
    const st = inside0(P);
    if (!st) {prompt(''); hud(''); return;}
    if (gateSt === st) {const [pu, pv] = st.W2L(P.x, P.z);
      if(st.remote && Math.abs(pu)>26.5) {
        if(st.name==='厦门北站' && ctx.express){
          prompt('前往高铁候车厅','厦门北站 · 换乘动车');act=()=>ctx.express.fromMetro();hud('');return;
        }
        hud(stationLabel(st.name)+' · 站内场景','本站暂未开放地面街区 · 返回闸机可选站，往镇海路方向回城'); return;
      }
      if(st.change && Math.abs(pu)<22 && (R.trip?.inside||st.deep)) {
        prompt('换乘 '+st.change.no+' 号线',st.deep?'返回上层站厅 · 出口':'站内换乘 · 无需再付费');
        act=()=>transfer(st);hud(stationLabel(st.name) + ' · '+active+' 号线',st.deep?'直行过闸出站，或按 F 换乘':'下楼乘车，或按 F 换乘');return;
      }
      if (Math.abs(pu) > 23.3 && Math.abs(Math.abs(pu) - 23) < 3 && Math.abs(pv) < 6) {
        if (R.trip && R.trip.st === st.id && !R.trip.inside) {prompt('闸机已开', `请进站 · 去 ${R.trip.target}`);}
        else {prompt('刷码进站', '选目的地 · 按里程计价 2 元起'); act = () => gateMenu(st);}
        hud(''); return;}}
    prompt('');
    const i = ST.indexOf(st);
    if (Math.abs(P.y - st.HP) < 1.5) {   // 站台上：两个方向的下一班
      const inSt = dir => {for (const t of drawn) if (dwellSt(t) === st && t.seg.dir === dir) return t.door > .05 ? '列车在站 · 车门开着' : t.tau < 3 ? '列车到站' : '列车即将出站'; return null;};
      const n = (active!==1||NS>8)&&st===LC?'终到不载客':inSt('N') || fmt(eta(i, 'N')), s = i === 0 ? '终到不载客' : inSt('S') || fmt(eta(i, 'S'));
      hud(active+' 号线 · '+stationLabel(st.name)+(st.change?'  ↑ 换乘 '+st.change.no+' 号线':''),'往 '+(active===1&&NS===8&&st===LC?'集美学村':LC.name)+' '+n+'　｜　往 '+ST[0].name+' '+s);}
    else if (Math.abs(P.y - st.HC) < 1.5) hud(`${stationLabel(st.name)} · 站厅`, R.trip && R.trip.inside ? '下楼梯 / 扶梯去站台' : '刷码进站：闸机前按 F');
    else hud('');
  }
  // 三条线共用车模与客流池，只有所在站的列车参与渲染及碰撞。
  function useLine(no) {
    if (no === active) return;
    for(const st of ST) {st.setDoors(-1,0);st.setDoors(1,0);setFlaps(st,0);}
    active=no;
    ({ST,NS,KM,KM_JM,fare,SEG,TT,KT,HD,segAt,trainAt,segPos,ARR,eta,LC}=tables[active-1]);
    drawn=[];gateSt=null;act=null;R.annK='';ledK='';
    drawLed('厦门地铁 '+no+' 号线',ST[0].name+' ⇄ '+ST[NS-1].name,-1);
  }
  function transfer(st,exit=false,side=1){
    const P=ctx.__P,d=st.change;
    if(!d||!P||R.aboard)return;
    useLine(d.no);
    const [x,z]=d.L2W(exit?side*26:0,exit?0:4);
    Object.assign(P,{x,z,y:d.HC,yaw:d.yaw+(exit&&side<0?Math.PI:0),pitch:0,air:false,vy:0});
    doFlash();chime(false);
    if(exit){R.trip=null;say(stationLabel(d.name) + ' · 出站','沿黄色出口标识前往地面');return;}
    if(R.trip){
      const tr=R.trip;
      if(tr.changes?.[0]?.at===d.name&&tr.changes[0].to===d.no) tr.changes.shift();
      tr.dest=tr.changes?.[0]?.index??ST.findIndex(s=>s.name===tr.target);
      tr.st=d.id;tr.inside=true;
    }
    say(stationLabel(d.name) + ' · 换乘 '+active+' 号线',ST[0].name+' ⇄ '+ST[NS-1].name+' · 由扶梯前往站台');
  }
  function gateMenu(st,no=st.no) {
    const plan=itineraries(MT,tables,st),line=MT.lines[no-1],items=[];
    for(const d of line.stations) {
      if(d.name===st.name)continue;
      const path=plan.get(d);if(!path)continue;
      const changes=path.changes.slice();
      if(changes.at(-1)?.at===d.name)changes.pop();
      const via=changes[0],target=via?.index??ST.findIndex(s=>s.name===d.name);
      items.push({name:d.name,en:d.en,km:path.km,fare:fareKm(path.km),tag:d.remote?(via?via.at+'换乘':'仅站内') :via?via.at+'换'+via.to+'号线':'往'+(target>st.idx?ST[NS-1].name:ST[0].name),target,changes})
    }
    if(st.no===1&&no===1&&NS===8) items.push({name:'跨海观光 · 集美学村',en:'Jimei Xuecun · 原车折返',sea:true,km:KM_JM-KM[st.idx],fare:fare(st.idx,'jm'),target:'jm',changes:[]});
    for(const item of items)item.act=()=>pay(st,item);
    if(ctx.parks&&!R.aboard&&!R.trip?.inside)items.push({name:'方特 · 三园',en:'直达中洲岛',km:0,fare:0,tag:'游戏专线',resort:true,act:()=>{chime(false);ctx.parks.depart(false,st);}});
    closeMenu();menu={items};
    menuUI=window.xmUI.metro.gate({station:st.name, here:line.stations.findIndex(s=>s.name===st.name), lines:MT.lines,line, money:ctx.wallet?.money,items,
      select:n=>gateMenu(st,n),onPick:k=>{const item=menu?.items[k];closeMenu();item?.act()},onClose:closeMenu});
  }
  function pay(st,item){
    const {fare:p,name:nm,target:dest,changes}=item,W=ctx.wallet;
    if(W&&!W.spend(p,'厦门地铁 · '+st.name+' → '+nm)){say('钱不够','票价 ¥'+p+' · 余额 ¥'+W.money);return}
    R.trip={st:st.id,from:st.idx,dest,target:nm,changes,fare:p,inside:false,rode:false};chime(false);
    say('刷码成功 · 闸机已开',st.name+' → '+nm+' · ¥'+p+' · '+(item.tag||'跨海观光'))
  }
  function sit(sp) {const o = ride.cars[R.aboard.car]; R.seat = {c: R.aboard.car, lx: sp[0] * 1.02, lz: sp[1], sx: sp[0]}; const P = ctx.__P; P.yaw = o.h + (sp[0] > 0 ? -PI / 2 : PI / 2); P.pitch = -.05;}
  function standUp() {if (!R.seat || !R.aboard) {R.seat = null; return;} const o = ride.cars[R.seat.c], P = ctx.__P, [x, z] = toW(o, R.seat.sx * .45, R.seat.lz); P.x = x; P.z = z; P.y = o.y; R.seat = null;}
  // 坐着：人钉在座位上（车厢局部坐标），眼睛低一点
  function holdSeat(P) {if (!R.seat || !R.aboard) return; const o = ride.cars[R.seat.c], [x, z] = toW(o, R.seat.lx, R.seat.lz); P.x = x; P.z = z; P.y = o.y - .45; P.air = false; P.vy = 0;}
  let errN = 0; const safe = dt => {try {step(dt);} catch (e) {if (errN++ < 3) console.error('坐地铁', e);}};   // 出错也别把主循环卡死
  (ctx.onWalk = ctx.onWalk || []).push((P, dt) => {safe(dt); stepped = true; holdSeat(P);});
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (!stepped) safe(dt); stepped = false;});
  addEventListener('keydown', e => {
    if (ctx.express?.modal() || !(ctx.getMode && ctx.getMode() === 'walk')) return; const stop = () => {e.stopImmediatePropagation(); e.preventDefault();};
    if (menu) {const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (m) {const it = menu.items[+m[1] - 1]; if (it) {closeMenu(); it.act();} stop(); return;} if (e.code === 'KeyF' || e.code === 'Escape') {closeMenu(); stop(); return;} return;}
    if (R.seat && (e.code === 'Space' || /^Key[WASD]$|^Arrow/.test(e.code))) {standUp(); if (e.code === 'Space') stop(); return;}
    if (e.code === 'KeyF' && act && !e.repeat) {const f = act; act = null; f(); stop();}
  }, true);

  // =================== 调试 / 测试 ===================
  // 观景专列复用真实车体、跨海舞台和时刻表几何，游玩时不修改普通班次与车票。
  function coast(){
    if(coastMode||R.aboard||R.trip)throw Error('请先完成当前地铁行程');
    const line=tables[0],seg=line.SEG.find(q=>q.stage&&q.dir==='N'&&q.k==='run');
    if(!seg)throw Error('跨海段未就绪');
    const train={};
    stageOn(true);coastMode=true;
    POOL.forEach(m=>m.g.visible=false);
    return {
      sky:STAGE.sky,
      locate(u){
        const t=line.trainAt(0,train,seg.t0+seg.dur*(.052+.845*u));
        return t.cars[2];
      },
      draw(){
        STAGE.sky.position.copy(ctx.camera.position);
        drawTrain(POOL[0],train,1,null);
      },
      leave(){coastMode=false;POOL[0].g.visible=false;stageOn(false);}
    };
  }
  const api = {coast,POOL,R,tables,get line(){return active},get KT(){return KT},get HD(){return HD},get TT(){return TT},get SEG(){return SEG},get KM(){return KM},get KM_JM(){return KM_JM},fare:(a,b)=>fare(a,b),eta:(i,d)=>eta(i,d), leave: () => {if (R.aboard) alight(null, true);},   // 玩法设计 12-06：去玩传送时当提前下车（票进闸时已经扣了）
    get T() {return T;}, set T(v) {T = v;}, trainAt: id => trainAt(id, {}), ride,
    state: () => ({line:active,aboard: !!R.aboard, train: R.aboard && R.aboard.id, seg: R.aboard ? {k: ride.seg.k, dir: ride.seg.dir, st: ride.seg.st, to: ride.seg.to, stage: !!ride.seg.stage} : null, seat: !!R.seat, trip: R.trip, menu: !!menu, ff: ffOn, drawn: drawn.length, sea: ls('metroSea', 0)}),
    // 测试：让第 id 列车在 sec 秒后到 i 站（dir 'N' / 'S'）
    arriveIn(i, dir, sec = 5) {const t0 = ARR[dir][i]; T = ((t0 - sec) % TT + TT) % TT;},
    menuPick(k) {if (!menu) return false; const it = menu.items[k]; closeMenu(); if (it) it.act(); return true;}, press() {if (act) {const f = act; act = null; f(); return true;} return false;}, openGate: gateMenu};
  return ctx.metroRide = api;
}
