import {freePix} from './freepix.js?v=1012';
import {stationLabel} from './metro_network.js?v=1012';
// ---------- 厦门地铁 1 号线 · 岛内段（地编 地铁第一部分，2026-11-30）----------
// 站点数据：data/metro.json（tools/v2/metro.py 从 OSM 抽：镇海路—中山公园—将军祠—文灶—湖滨东路—莲坂—莲花路口—吕厝 8 站，线路色 #FF7300，6 节编组 118.7 米）
// 每站套同一个地下车站模板（标准两层岛式站，照厦门地铁 1 号线实景的布局）：
//   地面出入口（玻璃雨棚 + 橙色「厦门地铁」标识 + 站名、几号口）→ 楼梯往下 7 米 → 地下通道 → 站厅（地下一层，地面以下 7 米）
//   站厅：两头非付费区（售票机、客服中心、出口指引）、两道闸机、中间付费区 → 两组楼梯 + 扶梯 → 站台（地下二层，地面以下 14 米）
//   站台：12 米宽岛式站台、120 米长（6 节编组 118.7 米），两侧屏蔽门（每侧 6 节 × 4 门 = 24 樘）、轨道、对面墙上的站名墙
// 坐标：每站一个小坐标系——原点在站中心的地面（高度 G = 站中心地面），u 沿线路（朝吕厝方向为正）、v 横过线路（朝 u 的左手边……见 L2W）
//   L2W(u, v) → 世界 (x, z)：x = sx + u·sin a + v·cos a，z = sz + u·cos a − v·sin a（a = 线路走向 yaw）
// 给别的会话用：ctx.metro = {stations, line, train, L2W, W2L, inside(P), doorsOf(st, side)}（见 地编-地铁交接.md）
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {METRO_CLEARANCE, METRO_HEADROOM, stationVolumes, cutClearance} from './metro_clearance.js?v=1012';
import {drawMetroMap} from './metroui.js?v=1012';   // UI设计：站厅线路图墙和手机地铁 App 同一套画法

export async function makeMetro(ctx) {
  const {THREE, scene, ground, cv, ctex} = ctx;
  const D = await (await fetch('data/metro.json?v=1012', {cache: 'no-cache'})).json();
  // 地编（2026-12-01）：出入口周边地面——口前铺装小广场、接到最近人行道的步道（tools/v2/metro_pads.py → data/metro_pads.json）
  //   画进地块贴图当人行道铺装（clear：先把草地、空地清掉）；street.js 读 ctx.metroPads 把压着的中央绿化带挖开、穿过的护栏拿掉
  const PADS = ctx.metroPads = await fetch('data/metro_pads.json', {cache: 'no-cache'}).then(r => r.json()).catch(() => null);
  const PADR = [];   // 广场、步道的外圈（不长树用）
  if (PADS) for (const it of [...PADS.pads, ...PADS.paths]) for (const rs of it.rings) {const o = rs[0]; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of o) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
    ctx.plazas.push({rings: rs, ch: 'side', clear: true, bb: [x0, z0, x1, z1]}); PADR.push({o, bb: [x0 - 2, z0 - 2, x1 + 2, z1 + 2]});}
  const inPad = (x, z) => PADR.some(({o, bb}) => {if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) return false; let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) {const [xi, zi] = o[i], [xj, zj] = o[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;});
  ctx.metroPadAt = inPad;
  const LINE = D.line.color, TR = D.train;
  if (!/shortmetro|oldmetro/.test(location.search)) {
    const north=await fetch('data/metro_north.json?v=1012').then(r=>r.json());
    D.stations.push(...north);
    D.line.p.push(...north.map(s=>[s.x,s.z]));
  }
  const routes = [{no:1, color:LINE, p:D.line.p, stations:D.stations}];
  if (!new URLSearchParams(location.search).has('oldmetro')) {
    const island = await fetch('data/metro_island.json?v=1012').then(r=>r.json()).catch(()=>[]);
    for (const line of island) {
      line.p = line.stations.map(s=>[s.x,s.z]);
      routes.push(line);
    }
  }
  for (const line of routes) for (const st of line.stations)
    st.connections = routes.filter(l=>l.stations.some(s=>s.name===st.name)).map(l=>l.no);
  const lines = [];

  const HC = -7, HP = -14, PW = 6, PL = 60, HALL_W = 11, CU = 32, CW = 11;   // 站厅地面、站台地面（相对 G）；站台半宽、半长；站台层半宽；站厅半长、半宽
  const CARL = TR.len / TR.cars, DOOR_U = [-6.9, -2.3, 2.3, 6.9];             // 每节车 4 樘门（相对车中心）；屏蔽门门洞 2.0 米宽
  const TRACK_V = PW + 1.75, RAIL = HP - 1.08;                                // 轨道中心离站台中心 7.75 米；轨面比站台低 1.08 米
  const ST = [];
  const NEWENT = !/oldent/.test(location.search);   // 生图建模 2026-11-30：地面出入口换成 metro_ent.js 的 Blender 模型（照 1 号线实拍）；?oldent 看原来的雨棚
  const OLDSTAIR = /oldstair/.test(location.search);   // 地编 2026-12-02：?oldstair 看原来站厅楼梯口上那块斜顶
  // ---- 材质（玩具风：素色、自带一点自发光，地下不靠太阳也看得清）----
  const MM = {}, mat = (k, c, o = {}) => MM[k] || (MM[k] = Object.assign(new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .6, emissive: c, emissiveIntensity: .16, envMapIntensity: .15}, o)), {userData: {toy: true}}));
  const baseMaterials = {
    floor: mat('floor', '#a19d96', {roughness: .25}), floor2: mat('floor2', '#86827c', {roughness: .3}), wall: mat('wall', '#dcdfe0'), wall2: mat('wall2', '#a9afb3'),   // 照实景：深灰花岗岩地面、浅灰墙板
    ceil: mat('ceil', '#e4e6e6', {emissiveIntensity: .16}), light: mat('light', '#fffaf0', {emissive: '#fff4dc', emissiveIntensity: 1.6}), line: mat('line', LINE, {emissiveIntensity: .4}),
    steel: mat('steel', '#b8bec3', {metalness: .6, roughness: .3, emissiveIntensity: .2}), dark: mat('dark', '#2b2f33', {emissiveIntensity: .1}), yellow: mat('yellow', '#f2c21b', {emissiveIntensity: .35}),
    glass: Object.assign(new THREE.MeshStandardMaterial({color: '#cfe6ee', roughness: .05, metalness: .1, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide}), {userData: {toy: true}}),
    track: mat('track', '#5b5650', {roughness: .9, emissiveIntensity: .12}), rail: mat('rail', '#9aa0a5', {metalness: .7, roughness: .3, emissiveIntensity: .15}),
    tunnel: mat('tunnel', '#1d2023', {emissiveIntensity: 0}), seat: mat('seat', '#c9ced3', {metalness: .5, roughness: .35}), screen: mat('screen', '#173a6a', {emissive: '#3f8cff', emissiveIntensity: .7}),
    well: mat('well', '#dcdfe0', {emissiveIntensity: .55}), stepS: mat('stepS', '#c4cacf', {metalness: .5, roughness: .35, emissiveIntensity: .45}),   // 地编 2026-12-02：楼梯井壁、扶梯梯级（在阴影里也要看得清）
        green: mat('green', '#2e9e5b'), red: mat('red', '#d8392c'), tile: mat('tile', '#b5b1a9', {roughness: .5}), roof: mat('roof', '#eef0f1', {emissiveIntensity: .15}),
  };
  const GH = ctx.groundHoles = ctx.groundHoles || [];                          // main.js floorAt：落在洞里不算地面（出入口楼梯口）
  const TH = ctx.terrainHoles;                                                  // city.js 地形着色器：在这些旋转矩形里挖掉地面
  for (const route of routes) {
    const D = route, LINE = D.color, no = D.no, endName = no===1&&D.stations.length===8?'乌石浦':D.stations.at(-1).name;
    const M = {...baseMaterials, line:mat('band'+no,LINE,{emissiveIntensity:.4})};
    const line = {no, color:LINE, p:D.p, stations:[]};
    lines.push(line);
    for (const S of D.stations) {
    const a = S.yaw, sa = Math.sin(a), ca = Math.cos(a), sx = S.x, sz = S.z, G = S.deep ? -17 : no===1&&!S.remote ? ground(sx, sz) : 2;
    const L2W = (u, v) => [sx + u * sa + v * ca, sz + u * ca - v * sa], W2L = (x, z) => {const dx = x - sx, dz = z - sz; return [dx * sa + dz * ca, dx * ca - dz * sa];};
    const grp = new THREE.Group(); grp.position.set(sx, G, sz); grp.rotation.y = a; scene.add(grp);        // 地下部分（站厅、站台、通道、楼梯）
    const top = new THREE.Group(); top.position.copy(grp.position); top.rotation.y = a; scene.add(top);    // 地面上的出入口雨棚
    const GEO = new Map(), GEO2 = new Map(), put = (m, g, upper) => {const T = upper ? GEO2 : GEO; let arr = T.get(m); if (!arr) T.set(m, arr = []); arr.push(g.index ? g.toNonIndexed() : g);};
    // 小坐标系里的盒子：X = v（横过线路）、Y = 高（相对 G）、Z = u（沿线路）
    const B = (m, v0, v1, y0, y1, u0, u1, upper) => put(m, new THREE.BoxGeometry(Math.abs(v1 - v0), Math.abs(y1 - y0), Math.abs(u1 - u0)).translate((v0 + v1) / 2, (y0 + y1) / 2, (u0 + u1) / 2), upper);
    const CY = (m, v, u, y0, y1, r, upper) => put(m, new THREE.CylinderGeometry(r, r, y1 - y0, 14).translate(v, (y0 + y1) / 2, u), upper);
    // 斜的盒子（出入口楼梯、通道）：从小坐标系 (u0,v0) 到 (u1,v1)，宽 w，高 y0→y1（两头可以不一样高，做坡）
    const SEG = (m, p0, p1, w, ya0, yb0, ya1, yb1, upper) => {const g = new THREE.BoxGeometry(w, 1, 1), du = p1[0] - p0[0], dv = p1[1] - p0[1], L = Math.hypot(du, dv) || 1, pos = g.attributes.position;
      for (let k = 0; k < pos.count; k++) {const X = pos.getX(k), Y = pos.getY(k), Zt = pos.getZ(k) + .5, y0 = ya0 + (yb0 - ya0) * Zt, y1 = ya1 + (yb1 - ya1) * Zt;
        const cu = p0[0] + du * Zt, cv0 = p0[1] + dv * Zt, nu = -dv / L, nv = du / L; pos.setXYZ(k, cv0 + nv * X, Y < 0 ? y0 : y1, cu + nu * X);}
      g.computeVertexNormals(); put(m, g, upper);};
    // ---- 文字牌：先画到一张图集上，最后合成一个网格（每站一次绘制）----
    const SIGNS = [], sign = (w, h, draw, place) => SIGNS.push({w, h, draw, place});
    const txt = (q, t, x, y, size, col, wt = 'bold', maxW) => {q.fillStyle = col; q.font = `${wt} ${size}px "Microsoft YaHei","PingFang SC",sans-serif`; let s = size; while (maxW && q.measureText(t).width > maxW && s > 10) {s -= 2; q.font = `${wt} ${s}px "Microsoft YaHei","PingFang SC",sans-serif`;} q.fillText(t, x, y);};
    const logo = (q, x, y, r) => {q.fillStyle = LINE; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `bold ${r * 1.15}px Arial`; q.fillText('M', x, y + r * .05);};   // 地铁标识：橙底白 M（线路色）
    // 站台、站厅、通道里能走的范围（小坐标系），出入口楼梯 / 通道是斜的（存世界坐标的四边形）
    const WALK = [], BLK = [], RAMP = [];
    const ENTS = [];
    // =================== 站台层（地下二层） ===================
    const y0 = HP, y1 = HP + 5.5;
    B(M.floor, -PW, PW, y0 - .3, y0, -PL, PL);                                     // 站台地面
    for (const sg of [-1, 1]) {B(M.yellow, sg * (PW - .75), sg * (PW - .45), y0, y0 + .015, -PL, PL);}   // 屏蔽门前的黄色盲道
    B(M.track, -HALL_W, -PW, RAIL - .3, RAIL, -PL - 8, PL + 8); B(M.track, PW, HALL_W, RAIL - .3, RAIL, -PL - 8, PL + 8);   // 两侧轨道
    for (const sg of [-1, 1]) for (const dv of [-.72, .72]) B(M.rail, sg * TRACK_V + dv - .04, sg * TRACK_V + dv + .04, RAIL, RAIL + .17, -PL - 8, PL + 8);
    // 站台侧墙（地编 2026-11-30，生图建模车头截图里站台下面是黑洞）：深灰混凝土，从轨行区底面一直到站台面；站台沿口一道黄色安全线；两头端面封上；两条轨道中间、站台两头外面的轨行区底部补上
    const conc = mat('conc', '#6b6e71', {roughness: .85, emissiveIntensity: .14});
    for (const sg of [-1, 1]) {B(conc, sg * PW - .2, sg * PW, RAIL - .3, y0 - .02, -PL, PL); B(M.yellow, sg * PW - .01, sg * PW + .005, y0 - .14, y0 - .02, -PL, PL);}
    for (const su of [-1, 1]) {B(conc, -PW, PW, RAIL - .3, y0 - .02, su * PL, su * (PL - .2)); B(M.yellow, -PW, PW, y0 - .14, y0 - .02, su * (PL + .005), su * (PL - .01));
      B(M.track, -PW, PW, RAIL - .3, RAIL, su * PL, su * (PL + 8));}   // 两条轨道中间（站台外）的道床
    B(M.ceil, -HALL_W, HALL_W, y1, y1 + .3, -PL - 8, PL + 8);                       // 站台层顶
    for (const sg of [-1, 1]) {B(M.wall, sg * HALL_W, sg * (HALL_W + .3), RAIL, y1, -PL - 8, PL + 8); B(M.line, sg * (HALL_W - .01), sg * (HALL_W - .02), y0 + 4.9, y0 + 5.12, -PL - 8, PL + 8);}   // 两侧墙 + 橙色线路色带
    for (const su of [-1, 1]) {B(M.wall, -HALL_W, HALL_W, RAIL, y1, su * (PL + 8), su * (PL + 8.3)); for (const sg of [-1, 1]) B(M.tunnel, sg * TRACK_V - 2.2, sg * TRACK_V + 2.2, RAIL, RAIL + 4.6, su * (PL + 8) - su * .02, su * (PL + 8) - su * .05);}   // 两头墙 + 黑洞洞的隧道口
    for (const u of [-48, -39, -30, 30, 39, 48]) CY(M.wall2, 0, u, y0, y1, .45);    // 站台中间一排柱子（避开楼梯）
    for (const u of [-54, -44, 44, 54, -34, 34]) for (const sg of [-1, 1]) {B(M.seat, sg * .35 - .25, sg * .35 + .25, y0, y0 + .45, u - 1.4, u + 1.4); BLK.push({lv: 'p', u0: u - 1.5, u1: u + 1.5, v0: sg > 0 ? .05 : -.65, v1: sg > 0 ? .65 : -.05});}   // 候车座椅
    for (let u = -PL + 4; u <= PL - 4; u += 8) B(M.light, -3, 3, y1 - .02, y1, u - .2, u + .2);   // 顶上灯带
    // 屏蔽门：每侧 6 节 × 4 樘；门洞之间是固定玻璃 + 立柱，顶上一条门楣（橙色线路色 + 到站灯）
    const DOORS = {1: [], '-1': []}, LEAF = [];
    for (const sg of [-1, 1]) {
      const v = sg * PW; B(M.dark, v - sg * .05, v + sg * .15, y0 + 2.3, y0 + 2.75, -PL, PL); B(M.line, v - sg * .06, v - sg * .07, y0 + 2.42, y0 + 2.62, -PL, PL);
      const cuts = []; for (let c = 0; c < TR.cars; c++) {const cu = -TR.len / 2 + CARL * (c + .5); for (const du of DOOR_U) {cuts.push(cu + du); DOORS[sg].push(cu + du);}}
      cuts.sort((p, q) => p - q); let last = -PL;
      for (const cu of cuts) {const d0 = cu - 1, d1 = cu + 1; if (d0 > last) {B(M.glass, v - .02, v + .02, y0, y0 + 2.3, last, d0); B(M.steel, v - .06, v + .06, y0, y0 + 2.3, d0 - .06, d0); B(M.steel, v - .06, v + .06, y0, y0 + 2.3, d1, d1 + .06);}
        LEAF.push([sg, cu]);   // 两扇门：实例网格，玩法设计 st.setDoors 开关（见下面「屏蔽门门扇」）
        B(M.yellow, v - sg * .9, v - sg * .1, y0, y0 + .02, d0 + .1, d0 + .2); B(M.yellow, v - sg * .9, v - sg * .1, y0, y0 + .02, d1 - .2, d1 - .1);   // 门两边的候车导向线
        last = d1;}
      B(M.glass, v - .02, v + .02, y0, y0 + 2.3, last, PL);
    }
    WALK.push({lv: 'p', u0: -PL + .4, u1: PL - .4, v0: -PW + .3, v1: PW - .3, y: G + y0});
    // 站名墙：轨道对面墙上，每 24 米一块（站名、英文、前后站）
    const idx = D.stations.indexOf(S), prev = D.stations[idx - 1], next = D.stations[idx + 1];
    for (const sg of [-1, 1]) for (const u of [-36, -12, 12, 36]) sign(1024, 256, q => {q.fillStyle = '#ffffff'; q.fillRect(0, 0, 1024, 256); q.fillStyle = LINE; q.fillRect(0, 0, 1024, 18); q.fillRect(0, 238, 1024, 18);
      q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, S.name, 512, 108, 110, '#1d1d1f'); txt(q, S.en, 512, 190, 44, '#4a4f55', ''); logo(q, 70, 128, 44);
      txt(q, (sg < 0 ? (next ? '下一站 ' + next.name : no===1&&D.stations.length===8?'往乌石浦方向':'终点站') : (prev ? '下一站 ' + prev.name : '终点站')), 900, 128, 30, '#4a4f55', '', 200);},   /* 玩法设计：靠右行驶，v− 轨道是北行（往吕厝），v+ 是南行 */
      {v: sg * (HALL_W - .03), y: y0 + 3.98, u, w: 6, h: 1.5, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2});   // 抬到屏蔽门门楣（2.75 米）以上，从站台上隔着屏蔽门看得见
    // 站台中间吊的方向牌（两面）：往哪个方向、下一站
    for (const u of [-24, 24]) {B(M.steel, -.03, .03, y1 - .9, y1, u - .02, u + .02); sign(768, 160, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 768, 160); q.textAlign = 'center'; q.textBaseline = 'middle'; logo(q, 70, 80, 46);
      txt(q, (prev?'◂ 往'+prev.name:'始发站'), 246, 60, 38, '#ffffff', 'bold', 260); txt(q, (next||(no===1&&D.stations.length===8)?'往'+(next?.name||endName)+' ▸':'终点站'), 565, 60, 38, '#ffd29a', 'bold', 303); txt(q, stationLabel(S.name) + ' · '+no+' 号线', 450, 125, 28, '#9fd0ff', '', 600);},
      {v: 0, y: y1 - 1.25, u, w: 4.8, h: 1, ry: 0, both: true});}   /* 正对站台两头（沿站台看过去看得到字） */
    // =================== 站厅层（地下一层） ===================
    const c0 = HC, c1 = HC + (METRO_CLEARANCE ? 5.2 : 4), passageH = 3.2;
    const OPEN = [[-20.6, -8], [8, 20.6]];                                         // 站厅地板上通往站台的两个楼梯口（u 范围），v −2.4 ~ 2.4
    // 站厅地面：避开两个楼梯口
    B(M.floor, -CW, CW, c0 - .3, c0, -CU, -20.6); B(M.floor, -CW, CW, c0 - .3, c0, -8, 8); B(M.floor, -CW, CW, c0 - .3, c0, 20.6, CU);
    for (const [u0, u1] of OPEN) {B(M.floor, -CW, -2.4, c0 - .3, c0, u0, u1); B(M.floor, 2.4, CW, c0 - .3, c0, u0, u1);}
    B(M.ceil, -CW, CW, c1, c1 + .3, -CU, CU);
    for (let u = -CU + 4; u <= CU - 4; u += 6) for (const v of [-6, 0, 6]) B(M.light, v - 1.4, v + 1.4, c1 - .02, c1, u - .15, u + .15);
    for (const sg of [-1, 1]) {B(M.wall, sg * CW, sg * (CW + .3), c0, c1, -CU, CU); B(M.line, sg * (CW - .01), sg * (CW - .02), c0 + 2.6, c0 + 2.85, -CU, CU);}
    for (const u of [-14, 14, -26, 26]) for (const v of [-5.5, 5.5]) CY(M.wall2, v, u, c0, c1, .4);   // 站厅柱子
    // 楼梯口一圈玻璃栏杆（楼梯顶那头开口）；楼梯 + 扶梯（各 2.2 米宽）
    for (const [u0, u1] of OPEN) {const topU = u0 < 0 ? u1 : u0, botU = u0 < 0 ? u0 : u1, dir = Math.sign(botU - topU);
      for (const sg of [-1, 1]) {B(M.glass, sg * 2.4 - .02, sg * 2.4 + .02, c0, c0 + 1.1, u0, u1); B(M.steel, sg * 2.4 - .04, sg * 2.4 + .04, c0 + 1.08, c0 + 1.14, u0, u1);}
      B(M.glass, -2.4, 2.4, c0, c0 + 1.1, botU - .02, botU + .02);
      const n = 26, L = Math.abs(botU - topU);
      for (let k = 0; k < n; k++) {const ua = topU + dir * L * k / n, ub = topU + dir * L * (k + 1) / n, ya = c0 + (HP - HC) * k / n; B(M.tile, -2.3, -.1, ya - .3, ya - (HP - HC) / n + .02, Math.min(ua, ub), Math.max(ua, ub));}   // 楼梯一级级（总策划 12-06：原来是 4 厘米薄板悬着，改成实心一级级，带踢面）
      SEG(M.floor2, [topU, -1.2], [botU, -1.2], 2.2, c0 - .35, HP - .35, c0 - .02, HP - .02);   // 楼梯斜面底板
      // 扶梯：原来整块深灰（#2b2f33），从站厅往下看像一块黑三角挡在口上；改成不锈钢梯级 + 两边黄色安全边 + 一级级梯级缝（地编 2026-12-02）
      if (OLDSTAIR) SEG(M.dark, [topU, 1.2], [botU, 1.2], 1.9, c0 - .3, HP - .3, c0, HP);
      else {SEG(M.stepS, [topU, 1.2], [botU, 1.2], 1.9, c0 - .3, HP - .3, c0, HP);
        for (const e of [.3, 2.1]) SEG(M.yellow, [topU, e], [botU, e], .08, c0, HP, c0 + .01, HP + .01);
        for (let k = 1; k < n; k++) {const ua = topU + dir * L * k / n, ya = c0 + (HP - HC) * k / n; B(M.wall2, .3, 2.1, ya - .005, ya + .015, ua - .03, ua + .03);}}
      // 扶梯两侧：原来是 0.95 米高的实心深灰侧板，从站厅往下看就是两块黑三角（用户截图「口里有一块黑色三角挡着」）；照实景改成玻璃栏板 + 顶上一条黑扶手带
      for (const dv of [.1, 2.3]) {if (OLDSTAIR) {SEG(M.dark, [topU, dv], [botU, dv], .12, c0, HP, c0 + .95, HP + .95); continue;}
        SEG(M.glass, [topU, dv], [botU, dv], .04, c0 + .02, HP + .02, c0 + .88, HP + .88); SEG(M.dark, [topU, dv], [botU, dv], .1, c0 + .88, HP + .88, c0 + .98, HP + .98);
        SEG(M.stepS, [topU, dv], [botU, dv], .14, c0 - .1, HP - .1, c0 + .04, HP + .04);}   // 栏板底下的不锈钢裙板
      // 地编（2026-12-02，用户「每个扶梯都被挡着」）：原来这里有一块「楼梯上方斜顶」，顶那头在站厅地板下 3.6 米、底那头在站台上 3.4 米——
      //   正好斜着横穿楼梯，从站厅往下看是盖在口上的灰板。楼梯井整段在站厅地板开口下面，本来就不要顶，删掉；两侧墙从楼梯面一直到站厅地板（不露空）
      if (OLDSTAIR) SEG(M.ceil, [topU, 0], [botU, 0], 4.8, c0 - 3.6, HP + 3.4, c0 - 3.3, HP + 3.7);
      for (const sg of [-1, 1]) SEG(OLDSTAIR ? M.wall : M.well, [topU, sg * 2.45], [botU, sg * 2.45], .1, c0 - .35, HP - .35, c0, c0);   // 楼梯井在站厅地板的阴影里，普通墙（自发光 0.16）看着是黑的，用亮一点的井壁
      // 开井后，站台顶与站厅之间的端面封口，避免在楼梯中段越过顶板看见地面城市。
      if (METRO_CLEARANCE) B(M.well, -2.5, 2.5, HP + 5.5, c1, botU, botU + dir * .18);
      RAMP.push({lv: 'r', u0: Math.min(topU, botU), u1: Math.max(topU, botU), v0: -2.3, v1: 2.3, ya: G + c0, yb: G + HP, top: topU, bot: botU});
    }
    // 闸机两道（u = ±23）：每道 7 条通道，机柜 0.3 宽、1 米高，通道 0.65；两边留 1.2 米宽的边门
    for (const gu of [-23, 23]) {
      for (let k = 0; k <= 7; k++) {const v = -5.25 + k * 1.5; B(M.steel, v - .15, v + .15, c0, c0 + 1, gu - .8, gu + .8); B(M.screen, v - .1, v + .1, c0 + 1, c0 + 1.02, gu - .3, gu + .1); B(M.green, v - .06, v + .06, c0 + .9, c0 + .98, gu - .82, gu - .78); BLK.push({lv: 'c', u0: gu - .85, u1: gu + .85, v0: v - .2, v1: v + .2});}
      B(M.steel, -CW, -5.6, c0, c0 + 1.1, gu - .05, gu + .05); B(M.steel, 5.6, CW, c0, c0 + 1.1, gu - .05, gu + .05);   // 闸机两边的栏杆
      BLK.push({lv: 'c', u0: gu - .1, u1: gu + .1, v0: -CW, v1: -5.6}, {lv: 'c', u0: gu - .1, u1: gu + .1, v0: 5.6, v1: CW});
      sign(512, 128, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 512, 128); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, gu < 0 ? '进站 ▸' : '◂ 进站', 256, 50, 54, '#ffffff'); txt(q, '刷码 · 刷卡 · 单程票', 256, 100, 26, '#9fd0ff', '');},
        {v: 0, y: c0 + 2.6, u: gu, w: 3.2, h: .8, ry: 0, both: true});
    }
    // 非付费区：两头各 2 台售票机、一侧客服中心
    for (const su of [-1, 1]) {
      for (const v of [-8.8, -7.4]) {const u = su * 28; B(M.steel, v - .55, v + .55, c0, c0 + 1.8, u - .35, u + .35); B(M.screen, v - .4, v + .4, c0 + 1.05, c0 + 1.6, u - su * .36, u - su * .37); BLK.push({lv: 'c', u0: u - .45, u1: u + .45, v0: v - .6, v1: v + .6});}
      sign(512, 160, q => {q.fillStyle = LINE; q.fillRect(0, 0, 512, 160); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '自动售票', 256, 64, 58, '#ffffff'); txt(q, 'Ticket Vending', 256, 124, 30, '#fff3e6', '');},
        {v: -8.1, y: c0 + 2.5, u: su * 28 - su * .5, w: 2.4, h: .75, ry: su > 0 ? Math.PI : 0});
    }
    {const u = -26, v = 8.2; B(M.glass, v - 2, v + 2, c0, c0 + 2.6, u - 2, u + 2); B(M.roof, v - 2.05, v + 2.05, c0 + 2.6, c0 + 2.75, u - 2.05, u + 2.05); B(M.wall2, v - 1.9, v + 1.9, c0, c0 + 1.05, u + 1.6, u + 1.95);   // 客服中心：玻璃亭 + 柜台（生图建模 2026-12-01：u −28 → −26，原来正挡在西头端墙门洞前 2 米，v≈7 接进来的通道一进门就撞上）
      BLK.push({lv: 'c', u0: u - 2.1, u1: u + 2.1, v0: v - 2.1, v1: v + 2.1});
      sign(512, 128, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 512, 128); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '客服中心', 256, 54, 56, '#ffffff'); txt(q, 'Customer Service', 256, 104, 26, '#9fd0ff', '');}, {v, y: c0 + 3.1, u: u + 2.08, w: 2.6, h: .65, ry: 0});}
    // 线路图（站厅墙上）：1 号线岛内段 8 站 + 往北跨海
    sign(1536, 256, q => {if (drawMetroMap) return drawMetroMap(q, 1536, 256, {stations: D.stations, no, color:LINE, here: D.stations.indexOf(S)}); q.fillStyle = '#ffffff'; q.fillRect(0, 0, 1536, 256); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '厦门地铁 1 号线', 140, 40, 34, '#1d1d1f');
      q.fillStyle = LINE; q.fillRect(60, 120, 1420, 14); const n = D.stations.length;
      D.stations.forEach((s2, i) => {const x = 90 + i * (1340 / (n - 1)) * .86; q.fillStyle = s2 === S ? '#d8392c' : '#ffffff'; q.strokeStyle = LINE; q.lineWidth = 6; q.beginPath(); q.arc(x, 127, s2 === S ? 18 : 13, 0, 7); q.fill(); q.stroke(); txt(q, s2.name, x, 175, s2 === S ? 30 : 26, s2 === S ? '#d8392c' : '#1d1d1f', s2 === S ? 'bold' : '');});
      txt(q, '乌石浦 … 高崎 ▸ 跨海 ▸ 集美学村', 1330, 80, 26, '#4a4f55', ''); txt(q, '你在这里：' + S.name, 1330, 220, 26, '#d8392c');},
      {v: CW - .03, y: c0 + 2.0, u: 0, w: 12, h: 2, ry: -Math.PI / 2});
    WALK.push({lv: 'c', u0: -CU + .4, u1: CU - .4, v0: -CW + .4, v1: CW - .4, y: G + c0});
    for (const [u0, u1] of OPEN) {const topU = u0 < 0 ? u1 : u0; BLK.push({lv: 'c', u0: Math.min(u0, u1) + (u0 < 0 ? 0 : .6), u1: Math.max(u0, u1) - (u0 < 0 ? .6 : 0), v0: -2.5, v1: 2.5, open: true});}   // 楼梯口：顶那头 0.6 米能进，其余挡（open: 在楼梯上的人不挡）
    // =================== 换乘厅 / 换乘通道（metro.json 的 halls，站厅层同一高度；地编 2026-11-30）===================
    // 吕厝：1 号线站台在嘉禾路下、路口以北；2 号线在湖滨北路下面——3、5 号口（湖滨北路两侧）从换乘厅下去，再走带自动人行道的换乘通道到 1 号线站厅
    const HALLS = (S.halls || []).map(h => Object.assign({}, h)), WALKWAYS = [];
    for (const h of HALLS) {
      B(M.floor, h.v0, h.v1, c0 - .3, c0, h.u0, h.u1); B(M.ceil, h.v0, h.v1, c1, c1 + .3, h.u0, h.u1);
      const longU = (h.u1 - h.u0) >= (h.v1 - h.v0), uc = (h.u0 + h.u1) / 2, vc = (h.v0 + h.v1) / 2, wd = longU ? h.v1 - h.v0 : h.u1 - h.u0;
      if (longU) for (let u = h.u0 + 3; u < h.u1 - 2; u += 6) B(M.light, vc - 1.2, vc + 1.2, c1 - .02, c1, u - .15, u + .15);
      else for (let v = h.v0 + 3; v < h.v1 - 2; v += 6) for (const du of wd > 10 ? [-wd / 4, wd / 4] : [0]) B(M.light, v - .15, v + .15, c1 - .02, c1, uc + du - 1.2, uc + du + 1.2);
      if (wd >= 12) for (let t = 9; t < (longU ? h.u1 - h.u0 : h.v1 - h.v0) - 6; t += 12) for (const o of [-wd / 2 + 3.5, wd / 2 - 3.5]) {const cu = longU ? h.u0 + t : uc + o, cv = longU ? vc + o : h.v0 + t; CY(M.wall2, cv, cu, c0, c1, .4); BLK.push({lv: 'c', u0: cu - .45, u1: cu + .45, v0: cv - .45, v1: cv + .45});}   // 柱子
      if (h.walkway) {   // 自动人行道：两条反向的带子（各 1.4 米宽），两边玻璃栏板、扶手，只从两头上下
        for (const [bv, dir] of [[-1.6, 1], [1.6, -1]]) {B(M.dark, bv - .7, bv + .7, c0, c0 + .06, h.u0 + 4, h.u1 - 4); B(M.steel, bv - .7, bv + .7, c0, c0 + .065, h.u0 + 3.6, h.u0 + 4); B(M.steel, bv - .7, bv + .7, c0, c0 + .065, h.u1 - 4, h.u1 - 3.6);
          for (const ev of [bv - .8, bv + .8]) {B(M.glass, ev - .02, ev + .02, c0, c0 + 1, h.u0 + 4, h.u1 - 4); B(M.dark, ev - .05, ev + .05, c0 + .98, c0 + 1.06, h.u0 + 4, h.u1 - 4); BLK.push({lv: 'c', u0: h.u0 + 4, u1: h.u1 - 4, v0: ev - .08, v1: ev + .08});}
          for (let u = h.u0 + 6; u < h.u1 - 5; u += 10) B(M.yellow, bv - .5, bv + .5, c0 + .06, c0 + .07, u, u + .25);   // 带子上一道道黄线
          WALKWAYS.push({a: [h.u0 + 4, bv], b: [h.u1 - 4, bv], hw: .7, dir});}
        sign(768, 128, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 768, 128); q.textAlign = 'center'; q.textBaseline = 'middle'; logo(q, 60, 64, 40); txt(q, '1 号线 · 换乘通道 ▸', 400, 50, 46, '#ffffff', 'bold', 600); txt(q, '自动人行道 · 往 1 号线站厅', 400, 102, 24, '#9fd0ff', '', 600);},
          {v: 0, y: c0 + 3.6, u: h.u0 - .45, w: 5.4, h: .9, ry: Math.PI});
        sign(768, 128, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 768, 128); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '◂ 换乘 2 号线 · 3、5 号口', 384, 50, 44, '#ffffff', 'bold', 700); txt(q, '湖滨北路 · 锦绣广场 · 宏益大厦', 384, 102, 24, '#9fd0ff', '', 700);},
          {v: 0, y: c0 + 3.6, u: h.u1 + .45, w: 5.4, h: .9, ry: 0});
      } else {
        for (const sg of [-1, 1]) sign(1024, 192, q => {q.fillStyle = '#ffffff'; q.fillRect(0, 0, 1024, 192); q.fillStyle = '#8bc34a'; q.fillRect(0, 0, 192, 192); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = 'bold 120px Arial'; q.fillText('2', 96, 100);
          txt(q, '2 号线 · 往五缘湾 / 往天竺山', 600, 70, 54, '#1d1d1f', 'bold', 780); txt(q, '沿通道至共用站厅，刷码选线或站内换乘', 600, 140, 30, '#4a4f55', '', 780);},
          longU ? {v: sg > 0 ? h.v1 - .03 : h.v0 + .03, y: c0 + 2.3, u: uc, w: 7, h: 1.3, ry: sg > 0 ? -Math.PI / 2 : Math.PI / 2} : {v: vc + sg * 30, y: c0 + 2.3, u: h.u0 + .03, w: 7, h: 1.3, ry: 0});
      }
      {const ex = h.walkway ? -.6 : .4; WALK.push({lv: 'c', u0: h.u0 + ex, u1: h.u1 - ex, v0: h.v0 + .4, v1: h.v1 - .4, y: G + c0});}   // 换乘通道两头伸进换乘厅、站厅各 0.6 米（不然门洞那一条走不过去）
    }
    // =================== 出入口：地面雨棚 → 楼梯（7 米）→ 地下通道 → 站厅一头 / 换乘厅 ===================
    for (const E of S.ents) {
      const [eu, ev] = W2L(E.x, E.z); let tu = Math.sign(eu || 1) * (CU - .2), tv = Math.max(-7, Math.min(7, ev)), hallI = -1;   // 通道接到站厅离它近的那一头
      {let bd = Math.hypot(tu - eu, tv - ev); HALLS.forEach((h, i) => {if (h.walkway) return; const cl = (x, a, b) => Math.max(a, Math.min(b, x));   // 换乘厅更近就接换乘厅（接在离出入口最近的那面墙上，离墙角至少 2.5 米）
        for (const [hu, hv] of [[h.u0 + .2, cl(ev, h.v0 + 2.5, h.v1 - 2.5)], [h.u1 - .2, cl(ev, h.v0 + 2.5, h.v1 - 2.5)], [cl(eu, h.u0 + 2.5, h.u1 - 2.5), h.v0 + .2], [cl(eu, h.u0 + 2.5, h.u1 - 2.5), h.v1 - .2]]) {const d = Math.hypot(hu - eu, hv - ev); if (d < bd) {bd = d; tu = hu; tv = hv; hallI = i;}}});}
      let du = tu - eu, dv = tv - ev; const L0 = Math.hypot(du, dv) || 1; du /= L0; dv /= L0;
      const ge = Math.max(-1.5, Math.min(4, ground(E.x, E.z) - G));   // 地编（2026-12-01）：出入口那里的地面比站中心高 / 低多少——楼梯从当地地面开始往下（中山公园 3A 号口在坡上，高 2.6 米）
      const LS = 14, su0 = eu + du * LS, sv0 = ev + dv * LS, W = 4.4;                                                                                    // 楼梯从门口顺着往站厅的方向下去 14 米（落差 7 米）
      const nu = -dv, nv = du, P = (u, v) => [u, v];
      // 雨棚：两侧玻璃墙 + 后墙 + 顶（盖住楼梯上半段 8 米），门口朝外
      const cu = eu + du * 4, cv = ev + dv * 4;
      if (!NEWENT) {
      for (const sg of [-1, 1]) SEG(M.glass, [eu + nu * sg * (W / 2 + .1), ev + nv * sg * (W / 2 + .1)], [eu + du * 8 + nu * sg * (W / 2 + .1), ev + dv * 8 + nv * sg * (W / 2 + .1)], .06, 0, 0, 2.8, 2.8, true);
      SEG(M.roof, [eu - du * .6, ev - dv * .6], [eu + du * 8.4, ev + dv * 8.4], W + .9, 2.8, 2.8, 3.05, 3.05, true);
      SEG(M.line, [eu - du * .62, ev - dv * .62], [eu + du * 8.42, ev + dv * 8.42], W + .95, 2.6, 2.6, 2.8, 2.8, true);   // 顶边一圈橙色线路色
      SEG(M.wall2, [eu + du * 8 + nu * (W / 2 + .1), ev + dv * 8 + nv * (W / 2 + .1)], [eu + du * 8 - nu * (W / 2 + .1), ev + dv * 8 - nv * (W / 2 + .1)], .1, 0, 0, 2.8, 2.8, true);   // 后墙（楼梯往下走的那头已经在地下）
      }
      // 地编 2026-12-02（用户截图「前方有一块黑墙」）：metro_ent 玻璃盒子的后墙（门口往里 8 ~ 8.12 米、深炭灰）朝楼梯那面地面以上没贴面板，从楼梯顶往下看是一整块黑墙；
      //   贴一块浅色面板（地面以下那段生图建模已经贴了白板）
      if (NEWENT && !OLDSTAIR) SEG(M.well, [eu + du * 7.97 + nu * 2.33, ev + dv * 7.97 + nv * 2.33], [eu + du * 7.97 - nu * 2.33, ev + dv * 7.97 - nv * 2.33], .03, ge, ge, ge + 2.94, ge + 2.94, true);
      // 楼梯：落差 7 米、长 14 米；两侧墙（从地面到楼梯面）、斜顶（地面以下 3.2 米起才有）
      const n = 28; for (let k = 0; k < n; k++) {const f0 = k / n, f1 = (k + 1) / n, y = ge + (HC - ge) * f1; SEG(M.tile, [eu + du * LS * f0, ev + dv * LS * f0], [eu + du * LS * f1, ev + dv * LS * f1], W - .3, y - .25, y - .25, y, y);}
      for (const sg of [-1, 1]) {const A = [eu + nu * sg * W / 2, ev + nv * sg * W / 2], Z = [su0 + nu * sg * W / 2, sv0 + nv * sg * W / 2];
        SEG(M.wall, A, Z, .2, ge, HC, ge, HC + passageH);}
      const cut = NEWENT && !OLDSTAIR ? Math.max(8.12 / LS, Math.min(.9, 3.2 / Math.max(3.3, ge - HC))) : Math.min(.9, 3.2 / Math.max(3.3, ge - HC));   // 楼梯走到这个比例时，楼梯面离地面 3.2 米，开始有顶；地编 2026-12-02：新雨棚的玻璃盒子到 8.12 米，顶板不能早于它（坡上的中山公园 3A 原来 4.7 米就起顶，盒子里悬着一块灰板）
      if (!NEWENT) SEG(M.ceil, [eu + du * LS * cut, ev + dv * LS * cut], [su0, sv0], W, ge - .35, HC + passageH, ge - .05, HC + passageH + .3);
      else {const f8 = 8.12 / LS, k8 = (f8 - cut) / (1 - cut), yb = ge - .35 + (HC + passageH - ge + .35) * k8, yt = ge - .05 + (HC + passageH + .3 - ge + .05) * k8;   // 生图建模 2026-12-01：新雨棚的玻璃盒子往里 8 米，顶板原来从 6.4 米开始，露在盒子里像一块斜插的深色板；改成从盒子后墙（8.12 米）接着往下（metro_ent 的后墙往下伸到顶板底）
        SEG(M.ceil, [eu + du * LS * f8, ev + dv * LS * f8], [su0, sv0], W, yb, HC + passageH, yt, HC + passageH + .3);}
      for (const sg of [-1, 1]) SEG(M.steel, [eu + nu * sg * (W / 2 - .25), ev + nv * sg * (W / 2 - .25)], [su0 + nu * sg * (W / 2 - .25), sv0 + nv * sg * (W / 2 - .25)], .06, ge + .95, HC + .95, ge + 1.0, HC + 1.0);   // 扶手
      // 地下通道：楼梯底 → 站厅
      const hh = HALLS[hallI], L1 = hh && su0 > hh.u0 && su0 < hh.u1 && sv0 > hh.v0 && sv0 < hh.v1 ? 0 : Math.hypot(tu - su0, tv - sv0);   // 楼梯已经下到换乘厅里：不要通道
      if (L1 > .5) {SEG(M.floor, [su0, sv0], [tu, tv], W, HC - .3, HC - .3, HC, HC); SEG(M.ceil, [su0, sv0], [tu, tv], W, HC + passageH, HC + passageH, HC + passageH + .3, HC + passageH + .3);
        for (const sg of [-1, 1]) {SEG(M.wall, [su0 + nu * sg * W / 2, sv0 + nv * sg * W / 2], [tu + nu * sg * W / 2, tv + nv * sg * W / 2], .2, HC, HC, HC + passageH, HC + passageH); SEG(M.line, [su0 + nu * sg * (W / 2 - .11), sv0 + nv * sg * (W / 2 - .11)], [tu + nu * sg * (W / 2 - .11), tv + nv * sg * (W / 2 - .11)], .02, HC + 2.3, HC + 2.3, HC + 2.5, HC + 2.5);}
        SEG(M.light, [su0, sv0], [tu, tv], .4, HC + passageH - .02, HC + passageH - .02, HC + passageH, HC + passageH);
        // 地编（2026-12-01，总策划：通道走路超过约 40 秒的铺双向自动人行道，2 米/秒）：两条带子各 1.1 米宽、离中线 ±1.05 米，中间 1 米留着走；
        //   右手那条往站厅（+）、左手那条往出口（−）；两头各留 3 米上下；超过 80 米的分两段，中间 4 米缓冲平台；
        //   实测（v=496）：2 米/秒时 1A 50 秒、5B 45 秒还是超——通道 150 米以上的带子提到 3 米/秒（1A 43 秒、5B 39 秒）；门槛放到 36 秒，镇海路 1、湖滨东路 6（原来 40 秒上下）也铺上
        const walkT = (LS + L1) / 2.2;
        if (walkT > 36) {const segs = L1 > 80 ? [[3, L1 / 2 - 2], [L1 / 2 + 2, L1 - 3]] : [[3, L1 - 3]];
          for (const [s0, s1] of segs) for (const [off, dir] of [[1.05, 1], [-1.05, -1]]) {
            const A = [su0 + du * s0 + nu * off, sv0 + dv * s0 + nv * off], Bp = [su0 + du * s1 + nu * off, sv0 + dv * s1 + nv * off];
            SEG(M.dark, A, Bp, 1.1, HC, HC, HC + .05, HC + .05);
            for (const e of [-.6, .6]) SEG(M.yellow, [A[0] + nu * e, A[1] + nv * e], [Bp[0] + nu * e, Bp[1] + nv * e], .06, HC + .05, HC + .05, HC + .06, HC + .06);   // 两边黄线
            for (const t of [s0 - .4, s1]) SEG(M.steel, [su0 + du * t + nu * off, sv0 + dv * t + nv * off], [su0 + du * (t + .4) + nu * off, sv0 + dv * (t + .4) + nv * off], 1.2, HC, HC, HC + .06, HC + .06);   // 两头梳齿板
            for (let t = s0 + 3; t < s1 - 2; t += 8) SEG(M.yellow, [su0 + du * t + nu * off, sv0 + dv * t + nv * off], [su0 + du * (t + .25) + nu * off, sv0 + dv * (t + .25) + nv * off], .9, HC + .05, HC + .05, HC + .055, HC + .055);   // 带子上的黄横条
            WALKWAYS.push({a: [su0 + du * s0 + nu * off, sv0 + dv * s0 + nv * off], b: [su0 + du * s1 + nu * off, sv0 + dv * s1 + nv * off], hw: .55, dir, sp: L1 > 150 ? 3 : 2});}
          if (segs.length > 1) sign(512, 96, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 512, 96); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, '缓冲平台 · 请看脚下', 256, 48, 40, '#ffd29a', 'bold', 480);},
            {u: su0 + du * L1 / 2, v: sv0 + dv * L1 / 2, y: HC + 2.75, w: 2.6, h: .5, ry: Math.atan2(dv, du), both: true});
          E.belt = segs.reduce((a, [s0, s1]) => a + s1 - s0, 0);}
        // 长通道（30 米以上）：每 30 米一块吊挂导向牌（两面：往站厅 / 往出口），两侧墙上交错的广告灯箱
        if (L1 > 30) {const AD = [['鼓浪屿轮渡', '轮渡码头 → 钢琴码头', '#2f6f9f'], ['云上厦门', '世茂海峡大厦 55F 观光厅', '#6a5a9a'], ['沙茶面', '老城烟火 · 文灶', '#c8622e'], ['环岛路骑行', '共享单车 · 沿海木栈道', '#2f8f5f'], ['中山路骑楼', '老街夜市 · 镇海路站', '#a3412f'], ['跨海看海', '1 号线北行 · 集美学村', LINE]];
          let k = Math.abs(Math.round(E.x + E.z)) % AD.length;
          for (let t = 10; t < L1 - 6; t += 24) {const [a1, a2, col] = AD[k++ % AD.length], sg = (Math.round(t / 24) % 2) ? 1 : -1;
            sign(512, 256, q => {q.fillStyle = '#fbf7ef'; q.fillRect(0, 0, 512, 256); q.fillStyle = col; q.fillRect(0, 0, 512, 150); q.textAlign = 'center'; q.textBaseline = 'middle'; txt(q, a1, 256, 78, 66, '#ffffff', 'bold', 470); txt(q, a2, 256, 196, 30, '#2b2a26', '', 480);
              q.fillStyle = col; q.fillRect(0, 238, 512, 18);},
              {u: su0 + du * t + nu * sg * (W / 2 - .13), v: sv0 + dv * t + nv * sg * (W / 2 - .13), y: HC + 1.65, w: 2.4, h: 1.2, ry: Math.atan2(-nv * sg, -nu * sg)});
            SEG(M.steel, [su0 + du * (t - 1.3) + nu * sg * (W / 2 - .06), sv0 + dv * (t - 1.3) + nv * sg * (W / 2 - .06)], [su0 + du * (t + 1.3) + nu * sg * (W / 2 - .06), sv0 + dv * (t + 1.3) + nv * sg * (W / 2 - .06)], .1, HC + .98, HC + .98, HC + 2.32, HC + 2.32);}   // 灯箱边框
          const ref2 = E.ref;
          for (let t = 18; t < L1 - 4; t += 30) sign(768, 128, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 768, 128); q.textAlign = 'center'; q.textBaseline = 'middle'; logo(q, 64, 64, 42);
              txt(q, '↑ 进站 · 站厅', 420, 50, 48, '#ffffff', 'bold', 620); txt(q, stationLabel(S.name) + ' · '+S.connections.join(' / ')+' 号线', 420, 102, 24, '#9fd0ff', '', 640);},
            {u: su0 + du * t, v: sv0 + dv * t, y: HC + 2.72, w: 3.2, h: .53, ry: Math.atan2(dv, du) + Math.PI});   // 朝出口那边（从出口往站厅走的人看得到）
          for (let t = 18; t < L1 - 4; t += 30) sign(768, 128, q => {q.fillStyle = '#1d2a3a'; q.fillRect(0, 0, 768, 128); q.textAlign = 'center'; q.textBaseline = 'middle'; logo(q, 64, 64, 42);
              txt(q, '↑ ' + ref2 + ' 号口 · 出站', 420, 50, 48, '#ffd29a', 'bold', 620); txt(q, '去地面 · ' + stationLabel(S.name), 420, 102, 24, '#9fd0ff', '', 640);},
            {u: su0 + du * (t + .03), v: sv0 + dv * (t + .03), y: HC + 2.72, w: 3.2, h: .53, ry: Math.atan2(dv, du)});}
      }
      // 地面上的门头牌（雨棚前沿、两面）+ 立在门口的地铁标识柱
      const ref = E.ref;
      if (!NEWENT) {
      sign(768, 192, q => {q.fillStyle = '#ffffff'; q.fillRect(0, 0, 768, 192); q.fillStyle = LINE; q.fillRect(0, 0, 192, 192); logo(q, 96, 96, 70);
        q.textAlign = 'left'; q.textBaseline = 'middle'; txt(q, stationLabel(S.name), 220, 70, 64, '#1d1d1f', 'bold', 520); txt(q, '厦门地铁 '+no+' 号线 · ' + ref + ' 号口', 220, 142, 32, '#4a4f55', '', 530);},
        {wu: eu - du * .63, wv: ev - dv * .63, y: 2.25, w: W + .4, h: (W + .4) / 4, ry: Math.atan2(-dv, -du), upper: true});
      const pu = eu - du * 1.4 + nu * (W / 2 + .9), pv = ev - dv * 1.4 + nv * (W / 2 + .9);
      CY(M.steel, pv, pu, 0, 3.6, .08, true); CY(M.line, pv, pu, 3.6, 4.5, .45, true);
      sign(256, 256, q => {q.clearRect(0, 0, 256, 256); logo(q, 128, 128, 120);}, {wu: pu - du * .47, wv: pv - dv * .47, y: 4.05, w: .86, h: .86, ry: Math.atan2(-dv, -du), upper: true});
      }
      // 能走的范围、挡人、地面挖洞
      const quad = (pa, pb, w) => {const [ax, az] = L2W(pa[0], pa[1]), [bx, bz] = L2W(pb[0], pb[1]); return {ax, az, bx, bz, w};};
      RAMP.push({world: quad([eu, ev], [su0, sv0], W - .5), ya: G + ge, yb: G + HC});
      if (L1 > .5) WALK.push({world: quad([su0, sv0], [tu + (tu - su0) / L1 * .8, tv + (tv - sv0) / L1 * .8], W - .5), y: G + HC});   // 生图建模 2026-12-01：通道往站厅里多伸 0.8 米——原来通道在接口点（±31.8）结束、站厅能走的矩形从 ±31.6 才开始，中间 0.2 米谁都不管，人从通道进不了站厅（用户反馈「地铁口进不去」）
      const [hx, hz] = L2W(eu + du * 4.25, ev + dv * 4.25), hr = Math.atan2(du * sa + dv * ca, du * ca - dv * sa);   // 洞的中心（世界）和朝向
      const hole = {x: hx, z: hz, c: Math.cos(hr), s: Math.sin(hr), hl: 4.2, hw: W / 2 + .05}; GH.push(hole);   /* main.js inHole：横 = dx·c − dz·s、顺 = dx·s + dz·c */
      if (TH && TH.n.value < TH.A.value.length) {TH.A.value[TH.n.value].set(hx, hz, Math.sin(hr), Math.cos(hr)); TH.B.value[TH.n.value].set(W / 2 + .05, 4.15, 0, 0); TH.n.value++;}
      const [ex, ez] = L2W(eu, ev);
      ENTS.push({gy: G + ge, tu, tv, id: S.id + '_' + ref, ref, x: ex, z: ez, stand: L2W(eu - du * 2.5, ev - dv * 2.5), yaw: Math.atan2(du * sa + dv * ca, du * ca - dv * sa), src: E.src, check: E.check, du, dv, eu, ev, hallI});
    }
    // ---- 站厅两头的端墙、换乘厅四面墙：墙外接着能走的地方（出入口通道、换乘厅 / 通道、站厅）就留门洞，门洞上方补过梁；没有墙会从站厅一眼看到外面 ----
    {const RECTS = [{u0: -CU, u1: CU, v0: -CW, v1: CW}, ...HALLS];
      const segD = (u, v, e) => {const au = e.eu, av = e.ev, du = e.tu - au, dv = e.tv - av, L2 = du * du + dv * dv || 1, t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / L2)); return Math.hypot(au + du * t - u, av + dv * t - v);};
      const openAt = (u, v) => RECTS.some(r => u > r.u0 && u < r.u1 && v > r.v0 && v < r.v1) || ENTS.some(e => segD(u, v, e) < 2.2);
      const wallLine = (fix, isU, a, b, out, band) => {   // isU：墙在 u = fix、沿 v 从 a 到 b；out：墙外是哪边
        const step = .25; let s0 = a, open0 = null;
        const flush = (s1, op) => {if (s1 - s0 < .01) return; const yw = op ? c0 + passageH : c0; if (isU) B(M.wall, s0, s1, yw, c1, fix, fix + out * .3); else B(M.wall, fix, fix + out * .3, yw, c1, s0, s1);
          if (!op && band) {if (isU) B(M.line, s0, s1, c0 + 2.6, c0 + 2.85, fix - out * .01, fix - out * .02); else B(M.line, fix - out * .01, fix - out * .02, c0 + 2.6, c0 + 2.85, s0, s1);}};
        for (let s = a; s < b - 1e-6; s += step) {const m = Math.min(b, s + step / 2), op = isU ? openAt(fix + out * .35, m) : openAt(m, fix + out * .35); if (open0 === null) open0 = op; if (op !== open0) {flush(s, open0); s0 = s; open0 = op;}}
        flush(b, open0);};
      for (const su of [-1, 1]) wallLine(su * CU, true, -CW, CW, su, false);
      for (const h of HALLS) {wallLine(h.u0, true, h.v0, h.v1, -1, true); wallLine(h.u1, true, h.v0, h.v1, 1, true); wallLine(h.v0, false, h.u0, h.u1, -1, true); wallLine(h.v1, false, h.u0, h.u1, 1, true);}}
    // 楼梯井同时裁开基础顶板、导向牌和装修层；不改通行面和碰撞路线。
    const clearanceVolumes = stationVolumes(RAMP, G, W2L);
    // ---- 文字牌图集 ----
    const finishSigns = () => {
      const AW = 2048; let x = 0, y = 0, row = 0; const items = SIGNS.slice().sort((p, q) => q.h - p.h);
      for (const it of items) {if (x + it.w > AW) {x = 0; y += row; row = 0;} it.ax = x; it.ay = y; x += it.w; row = Math.max(row, it.h);}
      const AH = THREE.MathUtils.ceilPowerOfTwo(y + row), [c, g] = cv(AW, AH);
      for (const it of items) {g.save(); g.translate(it.ax, it.ay); g.beginPath(); g.rect(0, 0, it.w, it.h); g.clip(); it.draw(g); g.restore();}
      const t = freePix(ctex(c, false), '地铁标牌'), sm = new THREE.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .75, transparent: true, alphaTest: .4, side: THREE.DoubleSide}); sm.userData.toy = true;
      const lo = [], hi = [];
      for (const it of items) {const p = it.place, pg = new THREE.PlaneGeometry(p.w, p.h), uv = pg.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (it.ax + uv.getX(k) * it.w) / AW, 1 - (it.ay + (1 - uv.getY(k)) * it.h) / AH);
        const u = p.wu !== undefined ? p.wu : p.u, v = p.wv !== undefined ? p.wv : p.v;
        if (p.both) {const g2 = pg.clone().rotateY((p.ry || 0) + Math.PI).translate(v, p.y, u - .03); (p.upper ? hi : lo).push(g2.toNonIndexed());}   // 两面都有字：背面那块转过来，不然从背面看是反字
        pg.rotateY(p.ry || 0); pg.translate(v, p.y, u + (p.both ? .03 : 0)); (p.upper ? hi : lo).push(pg.toNonIndexed());}
      if (lo.length) grp.add(new THREE.Mesh(cutClearance(THREE, mergeGeometries(lo), clearanceVolumes), sm)); if (hi.length) top.add(new THREE.Mesh(cutClearance(THREE, mergeGeometries(hi), clearanceVolumes), sm));
    }
    for (const [T, parent] of [[GEO, grp], [GEO2, top]]) for (const [m, arr] of T) {const me = new THREE.Mesh(mergeGeometries(arr.map(q => {for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); return q;})), m); me.geometry = cutClearance(THREE, me.geometry, clearanceVolumes, m === M.ceil || m === M.light, [M.steel, M.dark, M.glass, M.stepS].includes(m)); me.name = "metroBase:" + S.name; me.receiveShadow = true; me.castShadow = m !== M.glass && m !== M.light;   /* 地下的顶板、墙也投影子：挡住太阳，不然地下被太阳照得发白 */ if (m.transparent) me.renderOrder = 2; parent.add(me);}
    if (!/[?&]oldmetromem\b/.test(location.search)) {GEO.clear(); GEO2.clear();}   // 地编 12-18（减内存）：拼好就清，这一站的 st 里有闭包，会把整段作用域连同这些零件攥住（全线约 19 MB）。?oldmetromem 退回
    const st = {no, remote:!!S.remote, deep:S.deep, connections:S.connections, finishSigns, id: S.id, name: S.name, en: S.en, x: sx, z: sz, yaw: a, G, HC: G + HC, HP: G + HP, L2W, W2L, grp, top, WALK, BLK, RAMP, ENTS, DOORS, HALLS, WALKWAYS, clearanceVolumes, idx, basis: S.basis,
      platform: {u0: -PL, u1: PL, halfW: PW, y: G + HP}, tracks: [{side: -1, v: -TRACK_V, toward: next ? next.name : no===1&&D.stations.length===8?'乌石浦（图外）':'终点站'}, {side: 1, v: TRACK_V, toward: prev ? prev.name : '终点站'}], stopU: 0, railY: G + RAIL};
    // ---- 屏蔽门门扇（玩法设计 坐地铁）：每侧 24 樘 × 2 扇，玻璃 + 门扇内缘一根不锈钢竖框；st.setDoors(side, f) f = 0 关 ~ 1 全开（每扇往外滑 0.96 米）----
    {const n = LEAF.length * 2, lg = new THREE.BoxGeometry(.05, 2.2, .96), fg = new THREE.BoxGeometry(.08, 2.2, .06);
      const LM = new THREE.InstancedMesh(lg, M.glass, n), FM = new THREE.InstancedMesh(fg, M.steel, n); LM.renderOrder = 2; LM.frustumCulled = FM.frustumCulled = false; grp.add(LM, FM);
      const m4 = new THREE.Matrix4(), DF = {1: -1, '-1': -1};
      st.doorF = {1: 0, '-1': 0};
      st.setDoors = (side, f) => {f = Math.max(0, Math.min(1, f)); if (DF[side] === f) return; DF[side] = st.doorF[side] = f; let k = 0;
        for (const [sg, cu] of LEAF) for (const s2 of [-1, 1]) {if (sg === side) {const u = cu + s2 * (.5 + f * .96), v = sg * PW; m4.makeTranslation(v, y0 + 1.15, u); LM.setMatrixAt(k, m4); m4.makeTranslation(v, y0 + 1.15, u - s2 * .47); FM.setMatrixAt(k, m4);} k++;}
        LM.instanceMatrix.needsUpdate = FM.instanceMatrix.needsUpdate = true;};
      st.setDoors(1, 0); st.setDoors(-1, 0);}
    ST.push(st); line.stations.push(st);
    }
  }
  const publicStations = ST.filter(s=>!s.deep&&s.ENTS.length);
  for (const st of ST) {
    st.change = ST.find(s=>s!==st && s.name===st.name);
    if (st.no===1 && st.idx<8) continue;
    for (const e of st.ENTS) {
      const a=Math.sin(e.yaw),b=Math.cos(e.yaw);
      const ring=[[-7,-4],[9,-4],[9,4],[-7,4]].map(([u,v])=>[e.x+a*u+b*v,e.z+b*u-a*v]);
      const bb=[e.x-12,e.z-12,e.x+12,e.z+12];
      ctx.plazas.push({rings:[ring],ch:'side',clear:true,bb});
      PADR.push({o:ring,bb});
    }
  }
  // 换乘层低于地面站体，分层检查，避免两个站厅互相挡路。
  const sameLevel=(st,y)=>st.deep ? y< -18 : y>= -18;
  // =================== 能站的面、挡人、室内判断 ===================
  const inQ = (q, x, z) => {const dx = q.bx - q.ax, dz = q.bz - q.az, L = Math.hypot(dx, dz) || 1, t = ((x - q.ax) * dx + (z - q.az) * dz) / (L * L), d = Math.abs((x - q.ax) * dz - (z - q.az) * dx) / L; return t >= 0 && t <= 1 && d <= q.w / 2 ? t : -1;};
  const near = (st, x, z) => Math.abs(x - st.x) < 300 && Math.abs(z - st.z) < 300;   // 吕厝换乘厅离站心近 270 米
  ctx.surfaces.push((x, z, yNow) => {
    let best = null; const add = h => {if (h <= yNow + .7 && (best === null || h > best)) best = h;};
    for (const st of ST) {if (!near(st, x, z) || !sameLevel(st,yNow)) continue; const [u, v] = st.W2L(x, z);
      if (yNow >= st.G-1.8) for(const e of st.ENTS) {
        const a=(u-e.eu)*e.du+(v-e.ev)*e.dv,b=(v-e.ev)*e.du-(u-e.eu)*e.dv;
        if(a>=-6&&a<0&&Math.abs(b)<2.825)add(e.gy+.067);
      }
      for (const w of st.WALK) {if (w.world) {if (inQ(w.world, x, z) >= 0) add(w.y);} else if (u >= w.u0 - .5 && u <= w.u1 + .5 && v >= w.v0 - .5 && v <= w.v1 + .5) {
        if (w.lv === 'c' && st.RAMP.some(r => !r.world && u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1)) continue; add(w.y);}}
      for (const r of st.RAMP) {if (r.world) {const t = inQ(r.world, x, z); if (t >= 0) add(r.ya + (r.yb - r.ya) * t);} else if (u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1) {const t = (u - r.top) / (r.bot - r.top); add(r.ya + (r.yb - r.ya) * Math.max(0, Math.min(1, t)));}}}
    return best;});
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if(ctx.smIn?.inBasement?.(x,z,y))return false;
    for (const st of ST) {if (!near(st, x, z) || !sameLevel(st,y)) continue;
      // 地面上：出入口雨棚两侧玻璃墙、后墙
      if (y > st.G - 1.2) {for (const E of st.ENTS) {const [u, v] = st.W2L(x, z), lu = (u - E.eu) * E.du + (v - E.ev) * E.dv, lv = -(u - E.eu) * E.dv + (v - E.ev) * E.du; if (lu > -.3 && lu < 8.2 && Math.abs(Math.abs(lv) - 2.3) < .25 && y < st.G + 3) return true; if (Math.abs(lu - 8.05) < .2 && Math.abs(lv) < 2.4 && y < st.G + 3) return true;}
        continue;}
      if (y > st.G - .3) continue;
      const [u, v] = st.W2L(x, z);
      if (ctx.metro.pass && ctx.metro.pass(st, u, v, y)) continue;   // 玩法设计：在停靠的列车里、或者开着的屏蔽门门洞里，站这边不挡（车厢墙由 metro_ride.js 自己挡）
      const lv = y < st.HP + 3 ? 'p' : y > st.HC - 1.6 && y < st.HC + 3 ? 'c' : null;
      let ok = false;
      for (const w of st.WALK) if (w.world ? inQ(w.world, x, z) >= 0 && Math.abs(y - w.y) < 2 : (w.lv === lv && u >= w.u0 && u <= w.u1 && v >= w.v0 && v <= w.v1)) {ok = true; break;}
      let onRamp = false; for (const r of st.RAMP) if (r.world ? inQ(r.world, x, z) >= 0 : (u >= r.u0 - .2 && u <= r.u1 + .2 && v >= r.v0 && v <= r.v1)) {ok = true; onRamp = true; break;}
      if (!ok) {if ((Math.abs(u) < 75 && Math.abs(v) < 16) || y < ground(x, z) - 1.5) return true; continue;}   // 站体范围里、或者明明在地下、又不在能走的地方：墙（通道、换乘厅外面不会走进土里）
      for (const b of st.BLK) if (b.lv === lv && u >= b.u0 && u <= b.u1 && v >= b.v0 && v <= b.v1 && !onRamp) return true;   // 生图建模 2026-12-01：人在楼梯（斜坡）上就不受站厅层挡人块影响——原来只放行「开口」的块；出入口楼梯从站厅一头上方斜穿下去（将军祠 3 号口）、楼梯底落在换乘通道隔栏上（吕厝 4A 号口）都会被挡
    }
    return false;});
  // 不长树：出入口雨棚一圈
  {const prev = ctx.noTree; ctx.noTree = (x, z, sc) => {if (inPad(x, z)) return true;   /* 地编：口前广场、步道上不长树 */ for (const st of ST) {if (!near(st, x, z)) continue; for (const E of st.ENTS) if (Math.hypot(x - E.x - E.du * 0, z - E.z) < 14) return true;} return !!(prev && prev(x, z, sc));};}
  const inside = P => {if (!P||ctx.smIn?.inBasement?.(P.x,P.z,P.y)) return null; for (const st of ST) if (near(st, P.x, P.z) && sameLevel(st,P.y) && P.y < st.G - 2.5) return st; return null;};
  // 四面封死、看不到地面的地方：站台层（站厅地面再往下 2 米），或者站厅这个盒子里面（通道、楼梯不算，从那里抬头看得见出入口外面）
  const enclosed = (st, P) => {if (!st || !P) return false; const [u, v] = st.W2L(P.x, P.z); return P.y < st.HC - 2 || (P.y < st.HC + 1.5 && ((Math.abs(u) < CU - .3 && Math.abs(v) < CW - .3) || st.HALLS.some(h => u > h.u0 + .3 && u < h.u1 - .3 && v > h.v0 + .3 && v < h.v1 - .3)));};
  // 远处的地下部分不画（地面挖了洞也只看得见楼梯口）；在站里时整站都画
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const c = ctx.camera; if (!c) return; for (const st of ST) {const d = Math.hypot(c.position.x - st.x, c.position.z - st.z); st.grp.visible = sameLevel(st,c.position.y) && d < (st.HALLS.length ? 340 : 260);
      if (st.grp.visible && st.finishSigns) {st.finishSigns();st.finishSigns=null;}
      if (st.grp.visible && st.finishDeco && (c.position.y < st.G-.3 || d<130)) {st.finishDeco(); st.finishDeco=null;} st.top.visible = d < 900;}
    // 自动人行道：站在带子上就被带着走（2 米/秒，走路叠加上去；真的大约 0.65，游戏里快一点）
    const P = ctx.__P; if (!P || !(dt > 0) || (ctx.getMode && ctx.getMode() !== 'walk')) return;
    for (const st of ST) {if (!st.WALKWAYS.length || Math.abs(P.y - st.HC) > .6 || !near(st, P.x, P.z)) continue; const [u, v] = st.W2L(P.x, P.z);
      for (const w of st.WALKWAYS) {const du = w.b[0] - w.a[0], dv = w.b[1] - w.a[1], L = Math.hypot(du, dv) || 1, tu = du / L, tv = dv / L, t = (u - w.a[0]) * tu + (v - w.a[1]) * tv, n = -(u - w.a[0]) * tv + (v - w.a[1]) * tu;
        if (t <= .05 || t >= L - .05 || Math.abs(n) > w.hw) continue; const t2 = Math.max(.05, Math.min(L - .05, t + w.dir * (w.sp || 2) * Math.min(dt, .1)));
        const [x, z] = st.L2W(w.a[0] + tu * t2 - tv * n, w.a[1] + tv * t2 + tu * n); P.x = x; P.z = z; break;}}});
  // 门：屏蔽门中心（世界坐标）；side = 1 / −1（v 正 / 负那侧的轨道）
  const doorsOf = (st, side) => st.DOORS[side].map(u => {const [x, z] = st.L2W(u, side * PW); return {u, x, z, y: st.HP};});
  if (NEWENT) import('./metro_ent.js?v=1012').then(m => m.makeMetroEnts(ctx, ST)).catch(e => console.warn('地铁出入口新模型', e));   // 生图建模
  // 地编 2026-12-02（用户截图：镇海路出入口楼梯往下看「下面一片透蓝」）：整张海面是 y = 0 的一大块平面，楼梯井从地面（约 2 米）往下穿过它，
  //   地形在楼梯口挖了洞，海面没挖——在楼梯上往下看，楼梯 4 米以下被海面盖住，一片蓝。给海面套上同一组洞（city.js 地形用的 terrainHoles）
  if (TH && !/oldseahole/.test(location.search)) {const sea = scene.children.find(o => o.isMesh && o.geometry && o.geometry.parameters && o.geometry.parameters.width >= 30000 && o.material && o.material.userData && 'dbg' in o.material.userData);
    if (sea) {const m = sea.material, prev = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = (s, r) => {if (prev) prev.call(m, s, r); Object.assign(s.uniforms, {...TH.window()});
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uHoleA[32],uHoleB[32];uniform int uHoleN;\nvoid main() {\nfor(int i=0;i<32;i++){if(i>=uHoleN)break;vec2 d=vW.xz-uHoleA[i].xy;vec2 l=vec2(d.x*uHoleA[i].w-d.y*uHoleA[i].z,d.x*uHoleA[i].z+d.y*uHoleA[i].w);if(abs(l.x)<uHoleB[i].x&&abs(l.y)<uHoleB[i].y)discard;}');};
      m.customProgramCacheKey = () => (key ? key.call(m) : '') + '-metrohole'; m.needsUpdate = true; ctx._seaHole = true;}}
  return ctx.metro = {lines, all:ST, publicStations, stations:lines[0].stations, line: D.line, train: TR, inside, enclosed, doorsOf, PW, TRACK_V};
}
