// ---------- 建南大会堂室内（生图建模 2026-12-11，厦大精修第 ① 批）：门厅 → 观众厅（约 1500 座 + 楼座）→ 舞台，能坐下看演出 ----------
// 介绍文字依据：人民政协网 2014-11-13 报道（「落成 60 周年」→ 1954 年落成；「全国高等院校中座位最多的大礼堂」），具体座位数没查到，不写
// 外壳是 assets/xmu/jn_hall.glb（tools/v2/bld/xmu/b_jiannan.py），这里的尺寸和它一一对应（模型本地坐标：x 横向，y 向上，z 朝前 = 朝上弦场）：
//   柱廊 z 30.4～33.8，门前六级台阶到 z 36.8；门厅地坪 1.5，x ±20.1、z 16.8～29.9，前墙三樘门（x 0 宽 3.2、x ±6 宽 2.2）
//   观众厅 x ±20.6（墙内皮）、z −17.5～16.3：后排横走道 z 14～16.3 高 1.5，往前一路缓坡到 z −11 高 0.3（老礼堂那种缓坡地面），前面一块平地
//   舞台口 x ±10、高 10.5，台面 1.3；台口前伸一块台唇（z −15.5～−17.5），两头三级台阶上台；楼座在后面 z 6.5～16.3、六排往上
// 走近 150 米才搭（分帧不必：全是几十个合并网格 + 实例化座椅），离开 250 米交给 geo_sleep 压缩释放（同商场室内那套）
// 演出：08:00～22:00 开放，四个节目轮着演（合唱、民族舞、南音、管弦乐），每个约 100 秒：开幕 → 演出 → 落幕 → 幕间
// 玩法：在纵走道上按 F 坐到这一排最好的空位（中间那块挑最靠中间的），坐着回体力、屏幕上方显示正在演的节目；再按 F 起身回走道
import {hallSeat,finishTheatre} from './finish_theatre.js?v=1012';
import {dressLobby} from './xmu_craft.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeFolk} from './toyfolk.js?v=1012';
import {makeShowMusic} from './xmu_music.js?v=1012';

export function makeJiannanHall(ctx, H) {
  if (!H) return;
  const {THREE, scene} = ctx, [cx, cz] = H.c, F = H.face, cs = Math.cos(F), sn = Math.sin(F), Y0 = H.y0;
  const toL = (x, z) => {const dx = x - cx, dz = z - cz; return [dx * cs - dz * sn, dx * sn + dz * cs];};
  const toW = (lx, lz) => [cx + lx * cs + lz * sn, cz - lx * sn + lz * cs];
  const mday = () => {const G = ctx.game; return G && G.clock ? ((G.clock() % 1440) + 1440) % 1440 : 720;};
  // ---------------- 地面高度（模型本地）
  const ZR0 = -11, ZR1 = 14, YR0 = .3, YR1 = 1.5;                      // 观众厅缓坡
  const rake = lz => lz >= ZR1 ? YR1 : lz <= ZR0 ? YR0 : YR0 + (lz - ZR0) / (ZR1 - ZR0) * (YR1 - YR0);
  function floorL(lx, lz) {
    const ax = Math.abs(lx);
    if (lz >= 33.8 && lz < 36.8 && ax < 11.5) return 1.5 * Math.min(1, (36.8 - lz) / 3);       // 门前台阶
    if (lz >= 16.3 && lz < 33.8 && ax < 20.6) return 1.5;                                       // 柱廊 + 门厅
    if (lz >= -17.5 && lz < 16.3 && ax < 20.6) {
      if (lz < -15.5 && ax < 10) return 1.3;                                                    // 台唇
      if (lz < -15.6 && ax < 12) return .3 + Math.min(1, (12 - ax) / 2);                         // 上台的台阶
      return rake(lz);
    }
    if (lz >= -26.5 && lz < -17.5 && ax < 24.2) return 1.3;                                     // 舞台
    return null;
  }
  ctx.surfaces.push((x, z) => {const [lx, lz] = toL(x, z); if (Math.abs(lx) > 26 || lz < -27 || lz > 37) return null; const h = floorL(lx, lz); return h === null ? null : Y0 + h;});
  // ---------------- 墙（线段，两边都挡）、柱子
  const SEG = [
    [11, 33.8, 20.6, 33.8], [-20.6, 33.8, -11, 33.8], [20.6, 29.4, 20.6, 33.8], [-20.6, 29.4, -20.6, 33.8],
    [20.6, 29.4, 25.8, 29.4], [-25.8, 29.4, -20.6, 29.4], [25.8, 16.3, 25.8, 29.4], [-25.8, 16.3, -25.8, 29.4], [21.2, 16.3, 25.8, 16.3], [-25.8, 16.3, -21.2, 16.3],
    [11, 30.4, 11, 33.8], [-11, 30.4, -11, 33.8],
    [-11, 30.15, -7.1, 30.15], [-4.9, 30.15, -1.6, 30.15], [1.6, 30.15, 4.9, 30.15], [7.1, 30.15, 11, 30.15],
    [20.35, 16.8, 20.35, 30.4], [-20.35, 16.8, -20.35, 30.4],
    [-21.2, 16.55, -14.2, 16.55], [-11.8, 16.55, 11.8, 16.55], [14.2, 16.55, 21.2, 16.55],
    [20.9, -17.5, 20.9, 16.3], [-20.9, -17.5, -20.9, 16.3],
    [10, -17.8, 24.8, -17.8], [-24.8, -17.8, -10, -17.8],
    [24.5, -17.5, 24.5, -26.8], [-24.5, -17.5, -24.5, -26.8], [-24.8, -26.8, 24.8, -26.8],
    [6.5, -27.1, 6.5, -33.8], [6.5, -33.8, -6.5, -33.8], [-6.5, -33.8, -6.5, -27.1],
  ];
  const POST = [];
  for (let i = 0; i < 8; i++) POST.push([-10.5 + 3 * i, 33.3, .55]);
  for (const sx of [-1, 1]) {POST.push([sx * 7, 20.5, .7], [sx * 7, 26, .7], [sx * 11.75, 6.8, .3], [sx * 20.15, 6.8, .3]);}
  const ROWZ0 = 13.2, PITCH = .95, NROW = 26, SEATZ = [ROWZ0 + .3, ROWZ0 - PITCH * (NROW - 1) - .3];
  const segD = (px, pz, s) => {const [x0, z0, x1, z1] = s, dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / (dx * dx + dz * dz))); return Math.hypot(px - x0 - dx * t, pz - z0 - dz * t);};
  let seated = null;
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {
    if (seated) return false;
    const [lx, lz] = toL(x, z); if (Math.abs(lx) > 27 || lz < -35 || lz > 35 || y > Y0 + 16) return false;
    for (const s of SEG) if (segD(lx, lz, s) < .35) return true;
    for (const [px, pz, r] of POST) if (Math.hypot(lx - px, lz - pz) < r) return true;
    const ax = Math.abs(lx);
    if (lz < SEATZ[0] && lz > SEATZ[1] && (ax < 11.7 || (ax > 14.3 && ax < 19.85))) return true;   // 座椅区只能走纵走道
    if (lz < -15.3 && lz > -15.9 && ax < 10 && y < Y0 + 1.0) return true;                          // 台唇前沿（从台阶上台）
    return false;
  });
  const insideL = (lx, lz) => Math.abs(lx) < 20.6 && lz > -26.6 && lz < 30.4 || (Math.abs(lx) < 24.4 && lz > -26.6 && lz < -17.5);
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {const [lx, lz] = toL(x, z); return insideL(lx, lz) && y < Y0 + 15;});

  // ---------------- 室内（走近才搭）
  let inner = null, PERF = null, AUD = null, curtL = null, curtR = null, backM = null, cones = [], SEATS = [], taken = new Set();
  const PROG = [
    {n: '合唱', who: '厦门大学学生合唱团', bg: ['#3a2410', '#b9862f'], cone: '#ffd69a'},
    {n: '民族舞', who: '艺术学院舞蹈系', bg: ['#4a0d14', '#c23a2c'], cone: '#ff9a8a'},
    {n: '南音', who: '闽南传统音乐 · 学生南音社', bg: ['#1d2a2a', '#7d9a8c'], cone: '#d8f0e0'},
    {n: '管弦乐', who: '学生交响乐团', bg: ['#0c1838', '#3d63b8'], cone: '#a8c8ff'},
  ];
  function canvasTex(w, h, draw) {const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;}
  const backTex = PROG.map((p, i) => canvasTex(1024, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, p.bg[0]); gr.addColorStop(1, p.bg[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalAlpha = .35; g.fillStyle = '#fff';
    if (i === 0) for (let k = 0; k < 26; k++) {const x = (k * 197) % w, y = 60 + (k * 131) % 300; g.beginPath(); g.ellipse(x, y, 14, 10, -.4, 0, 7); g.fill(); g.fillRect(x + 11, y - 46, 4, 46);}
    if (i === 1) {g.globalAlpha = .55; for (let k = 0; k < 9; k++) {const x = 60 + k * 112, y = 90 + (k % 2) * 40; g.fillStyle = '#ffcf5a'; g.beginPath(); g.ellipse(x, y, 34, 42, 0, 0, 7); g.fill(); g.fillStyle = '#c23a2c'; g.fillRect(x - 3, y + 40, 6, 30);}}
    if (i === 2) {g.globalAlpha = .4; g.fillStyle = '#0e1717'; for (let k = 0; k < 4; k++) {g.beginPath(); g.moveTo(k * 300 - 100, h); g.quadraticCurveTo(k * 300 + 120, 120 + k * 30, k * 300 + 380, h); g.fill();} g.globalAlpha = .7; g.fillStyle = '#f2e6c8'; g.beginPath(); g.arc(800, 110, 50, 0, 7); g.fill();}
    if (i === 3) for (let k = 0; k < 140; k++) {g.globalAlpha = .3 + (k % 5) * .12; g.fillRect((k * 337) % w, (k * 211) % (h * .8), 3, 3);}
    g.globalAlpha = 1;}));
  const boardTex = canvasTex(1024, 560, (g, w, h) => {
    g.fillStyle = '#5a1b1b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8b46a'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = '#f3dfa8'; g.textAlign = 'center'; g.font = 'bold 76px "STKaiti","KaiTi","Microsoft YaHei",serif'; g.fillText('建南大会堂 · 今日演出', w / 2, 120);
    g.font = '44px "Microsoft YaHei",sans-serif'; PROG.forEach((p, i) => g.fillText(`${p.n}　${p.who}`, w / 2, 210 + i * 70));
    g.font = '36px "Microsoft YaHei",sans-serif'; g.fillStyle = '#e8c98a'; g.fillText('08:00～22:00 轮流上演 · 免费入场 · 在走道上按 F 入座', w / 2, h - 50);});

  function build() {
    inner = new THREE.Group(); inner.position.set(cx, Y0, cz); inner.rotation.y = F; scene.add(inner);
    const GS = {main: [], lit: []};
    const C = new THREE.Color();
    const bx = (x0, x1, y0, y1, z0, z1, col, k = 'main') => {
      const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.deleteAttribute('uv');
      C.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b;} g.setAttribute('color', new THREE.BufferAttribute(a, 3)); GS[k].push(g);};
    dressLobby(bx);
    // 门厅
    bx(-20.1, 20.1, 1.5, 1.53, 16.8, 29.9, '#dccfb2'); for (let i = -9; i <= 9; i++) bx(i * 2.2 - .04, i * 2.2 + .04, 1.53, 1.54, 16.8, 29.9, '#b9a988');
    bx(-1.6, 1.6, 1.53, 1.56, 18.6, 29.9, '#8e2228'); bx(-14.2, 14.2, 1.53, 1.56, 17.0, 18.6, '#8e2228');
    bx(-20.1, 20.1, 7.8, 7.85, 16.8, 29.9, '#f3eee2');
    for (let i = -3; i <= 3; i++) bx(i * 6 - .2, i * 6 + .2, 7.45, 7.8, 16.8, 29.9, '#e2d6bb');
    for (const z of [20.5, 26]) for (const sx of [-1, 1]) {bx(sx * 7 - .55, sx * 7 + .55, 1.5, 7.8, z - .55, z + .55, '#ebe3d1'); bx(sx * 7 - .75, sx * 7 + .75, 7.2, 7.5, z - .75, z + .75, '#d8c9a8');}
    bx(-17.5, -13, 1.5, 2.6, 26.8, 28, '#7a5338'); bx(-17.6, -12.9, 2.6, 2.7, 26.7, 28.1, '#c9a45a');                     // 服务台
    for (const x of [-10, 0, 10]) {bx(x - .5, x + .5, 6.1, 6.9, 22.7, 23.7, '#fff3c4', 'lit'); bx(x - .05, x + .05, 6.9, 7.8, 23.15, 23.25, '#c9a45a');}
    // 观众厅：缓坡地面（座椅区木地板、走道红地毯）
    {const pos = [], col = [], push = (x0, x1, z0, z1, c, dy = 0) => {C.set(c); const q = [[x0, z0], [x1, z1], [x1, z0], [x0, z0], [x0, z1], [x1, z1]];   // 逆时针（从上往下看），法线朝上
        for (const [x, z] of q) {pos.push(x, rake(z) + dy, z); col.push(C.r, C.g, C.b);}};
      push(-20.6, 20.6, ZR0, ZR1, '#7a5a40');
      for (const [a, b] of [[11.7, 14.3], [19.85, 20.6]]) for (const sx of [-1, 1]) push(sx > 0 ? a : -b, sx > 0 ? b : -a, ZR0, ZR1, '#8e2228', .02);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      g.setIndex([...Array(pos.length / 3).keys()]); GS.main.push(g);}
    bx(-20.6, 20.6, .2, YR0, -17.5, ZR0, '#8e2228'); bx(-20.6, 20.6, 1.4, YR1, ZR1, 16.3, '#8e2228');
    // 墙裙、壁柱、窗（墙里面那面也开窗，白天透亮）
    for (const sx of [-1, 1]) {
      bx(sx * 20.3, sx * 20.6, .3, 3.4, -17.5, 16.3, '#6e4a33'); bx(sx * 20.25, sx * 20.6, 3.4, 3.55, -17.5, 16.3, '#c9a45a');
      for (let i = 0; i < 8; i++) {const z = 16.3 - 4.225 * (i + .5);
        bx(sx * 20.55, sx * 20.6, 3.55, 5.7, z - .8, z + .8, '#d9ecf7', 'lit'); bx(sx * 20.55, sx * 20.6, 8.1, 12.7, z - .9, z + .9, '#d9ecf7', 'lit');
        bx(sx * 20.2, sx * 20.6, 3.4, 15, z + 2.0, z + 2.2, '#e9dfc8');}}
    // 天花：平顶 + 井字梁 + 两排吊灯
    bx(-20.6, 20.6, 15, 15.1, -17.5, 16.3, '#f1ead8');
    for (let i = 0; i <= 8; i++) bx(-20.6, 20.6, 14.6, 15, 16.3 - 4.225 * i - .2, 16.3 - 4.225 * i + .2, '#dccba8');
    for (let i = -3; i <= 3; i++) bx(i * 6.8 - .2, i * 6.8 + .2, 14.6, 15, -17.5, 16.3, '#dccba8');
    for (const x of [-6.8, 6.8]) for (const z of [-10, -2, 6, 12]) {bx(x - .6, x + .6, 13.2, 13.9, z - .6, z + .6, '#fff1c2', 'lit'); bx(x - .04, x + .04, 13.9, 14.6, z - .04, z + .04, '#c9a45a');}
    // 楼座：六排往上，前面一道栏板，下面四根细柱
    for (let k = 0; k < 6; k++) {const z0 = 7.0 + 1.55 * k, z1 = k === 5 ? 16.3 : z0 + 1.55, y = 7.0 + .55 * k; bx(-20.6, 20.6, y - .35, y, z0, z1, '#7a5a40');}
    bx(-20.6, 20.6, 6.6, 8.0, 6.45, 6.75, '#e8dcc0'); bx(-20.6, 20.6, 7.85, 8.0, 6.4, 6.8, '#c9a45a');
    for (const sx of [-1, 1]) for (const x of [11.75, 20.15]) bx(sx * x - .15, sx * x + .15, rake(6.8), 6.65, 6.65, 6.95, '#e8dcc0');
    // 舞台口金框、台面、台唇、上台台阶、台口灯
    for (const sx of [-1, 1]) {bx(sx * 10 - (sx > 0 ? 0 : .7), sx * 10 + (sx > 0 ? .7 : 0), 0, 11.2, -17.5, -17.2, '#c9a45a');}
    bx(-10.7, 10.7, 10.5, 11.3, -17.5, -17.2, '#c9a45a'); bx(-3, 3, 11.6, 13.4, -17.5, -17.3, '#a3262c');
    bx(-24.2, 24.2, 0, 1.3, -26.5, -17.5, '#6b4a33'); bx(-10, 10, 0, 1.3, -17.5, -15.5, '#6b4a33'); bx(-10, 10, .4, 1.25, -15.52, -15.48, '#2a1c14');
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {const x0 = 10 + i * .67; bx(sx > 0 ? x0 : -x0 - .67, sx > 0 ? x0 + .67 : -x0, 0, 1.3 - i * .33, -17.4, -15.6, '#6b4a33');}
    for (let i = -9; i <= 9; i++) bx(i - .15, i + .15, 1.3, 1.36, -15.62, -15.5, '#ffe6a8', 'lit');
    // 合唱台阶、侧幕、天幕框、灯杆
    bx(-7, 7, 1.3, 1.7, -23, -21.6, '#4a3326'); bx(-7, 7, 1.3, 2.1, -24.3, -23, '#4a3326');
    for (const sx of [-1, 1]) for (const z of [-19.5, -22, -24.5]) bx(sx * 11 - .1, sx * 13 + .1, 1.3, 11, z - .1, z + .1, '#141414');
    bx(-24.2, 24.2, 11, 19, -18.4, -18.2, '#1a1a1a');
    for (const z of [-19.2, -22.5]) {bx(-11, 11, 10.3, 10.45, z - .08, z + .08, '#333'); for (let i = -5; i <= 5; i++) bx(i * 2 - .2, i * 2 + .2, 9.9, 10.3, z - .2, z + .2, '#fff4d8', 'lit');}
    const main = new THREE.Mesh(mergeGeometries(GS.main), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8}));
    const lit = new THREE.Mesh(mergeGeometries(GS.lit), new THREE.MeshBasicMaterial({vertexColors: true}));
    main.receiveShadow = true; main.material.userData.toy = true; inner.add(main, lit);
    // 天幕（画布贴图，按节目换）、节目单
    backM = new THREE.MeshBasicMaterial({map: backTex[0]}); const back = new THREE.Mesh(new THREE.PlaneGeometry(28, 9.6), backM); back.position.set(0, 6.1, -26.3); inner.add(back);
    if (!new URLSearchParams(location.search).has('oldxmudetail')) {
      const name = canvasTex(768,224,(g,w,h)=>{
        g.fillStyle='#802021'; g.fillRect(0,0,w,h);
        g.strokeStyle='#e3b870'; g.lineWidth=5;
        for(const d of [8,18]) g.strokeRect(d,d,w-2*d,h-2*d);
        g.font='bold 112px KaiTi,STKaiti,serif';g.fillStyle='#ffe4a6';g.textAlign='center';g.textBaseline='middle';
        g.fillText('建 南 大 会 堂',w/2,h/2,w-84);
      });
      const plaque=new THREE.Mesh(new THREE.PlaneGeometry(5.94,1.74),new THREE.MeshBasicMaterial({map:name}));
      plaque.position.set(0,12.5,-17.28);inner.add(plaque);
    }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.5), new THREE.MeshBasicMaterial({map: boardTex})); board.position.set(0, 4.4, 16.88); inner.add(board);
    // 大幕：两扇红丝绒，带褶（开幕时往两边收）
    const cm = new THREE.MeshStandardMaterial({color: '#9c1c24', roughness: .9, side: THREE.DoubleSide}); cm.userData.toy = true;
    const curtG = s => {const g = new THREE.PlaneGeometry(10, 9.3, 40, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4.2) * .14); g.computeVertexNormals(); g.translate(s * 5, 6.0, 0); return g;};
    curtL = new THREE.Mesh(curtG(1), cm); curtL.position.set(-10, 0, -18.4); curtR = new THREE.Mesh(curtG(-1), cm); curtR.position.set(10, 0, -18.4);
    const val = new THREE.Mesh(new THREE.BoxGeometry(21, 1.2, .3), cm); val.position.set(0, 10.1, -18.3); inner.add(curtL, curtR, val);
    // 追光：半透明光锥
    for (let i = 0; i < 4; i++) {const g = new THREE.ConeGeometry(1.8, 8.6, 20, 1, true); g.translate(0, -4.3, 0);
      const m = new THREE.MeshBasicMaterial({color: '#ffd69a', transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide});
      const c = new THREE.Mesh(g, m); c.position.set(-6 + i * 4, 10, -19.2); c.rotation.x = -.18; inner.add(c); cones.push(c);}
    // 座椅（实例化）：池座 26 排 × 58 座、楼座 6 排
    const fitted=hallSeat();
    const seatG = fitted || (() => {const parts = [], add = (w, h, d, x, y, z, col, rx = 0) => {const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); g.deleteAttribute('uv'); C.set(col);
        const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) {a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b;} g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);};
      add(.5, .1, .46, 0, .4, -.02, '#a3262c'); add(.5, .62, .08, 0, .72, .25, '#a3262c', -.12); add(.1, .4, .36, 0, .2, .02, '#3a2a22'); return mergeGeometries(parts);})();
    const seatPos = [];
    for (let r = 0; r < NROW; r++) {const z = ROWZ0 - r * PITCH, y = rake(z);
      for (let x = -11.31; x <= 11.32; x += .58) {SEATS.push({x, z, y, r, blk: 0}); seatPos.push([x, y, z]);}
      for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {const x = sx * (14.6 + i * .58); SEATS.push({x, z, y, r, blk: sx}); seatPos.push([x, y, z]);}}
    const BAL = [];
    for (let k = 0; k < 6; k++) {const z = 7.0 + 1.55 * k + .9, y = 7.0 + .55 * k; for (let x = -19.6; x <= 19.6; x += .58) if (Math.abs(Math.abs(x) - 13) > 1.2) {BAL.push([x, y, z]); seatPos.push([x, y, z]);}}
    const sim = new THREE.InstancedMesh(seatG, new THREE.MeshStandardMaterial({vertexColors: true, roughness: .85}), seatPos.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), fitted?0:Math.PI);
    seatPos.forEach(([x, y, z], i) => sim.setMatrixAt(i, m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1))));
    sim.material.userData.toy = true; sim.computeBoundingSphere(); inner.add(sim);
    finishTheatre(inner,rake);
    // 观众：池座前排多、后排少，楼座零星
    const folk = makeFolk(THREE), aud = [];
    SEATS.forEach((s, i) => {const p = .42 - s.r * .012 + (s.blk ? -.12 : 0); if (((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 < p) {aud.push({x: s.x, y: s.y, z: s.z, ry: Math.PI, v: i}); taken.add(i);}});
    BAL.forEach(([x, y, z], i) => {if (((Math.sin(i * 7.31) * 9137.7) % 1 + 1) % 1 < .18) aud.push({x, y, z, ry: Math.PI, v: i + 3});});
    AUD = folk.crowd(inner, aud, 'sit');
    PERF = folk.crowd(inner, Array.from({length: 26}, (_, i) => ({x: 0, y: -50, z: -21, ry: 0, v: i * 5 + 1})), 'stand');
    import('./geo_sleep.js?v=1012').then(g => g.makeGeoSleep(ctx, {name: '建南大会堂室内', group: inner, x: cx, z: cz, far: 250, near: 150})).catch(() => {});
  }

  // ---------------- 演出时间表
  const CYC = 100;
  function showState() {
    const m = mday(); if (m < 480 || m >= 1320) return {open: false};
    const t = performance.now() / 1000, k = Math.floor(t / CYC), ph = t - k * CYC;
    return {open: true, p: k % PROG.length, ph, cur: ph < 4 ? 'opening' : ph < 92 ? 'show' : ph < 96 ? 'closing' : 'break'};
  }
  const hide = i => PERF.set(i, 0, -50, -21, 0, .01);
  function perform(p, t) {
    let n = 0; const put = (x, y, z, ry) => PERF.set(n++, x, y, z, ry);
    if (p === 0) {for (let r = 0; r < 3; r++) for (let j = 0; j < 8; j++) put(-5.6 + 1.6 * j, [1.3, 1.7, 2.1][r] + Math.max(0, Math.sin(t * 2.4 + j + r)) * .03, -20.9 - 1.2 * r, Math.sin(t * .8 + j) * .08);
      put(0, 1.3, -18.9, Math.PI + Math.sin(t * 1.6) * .35);}
    else if (p === 1) {const R = 3.6 + Math.sin(t * .45) * 1.2; for (let i = 0; i < 12; i++) {const a = i / 12 * 6.283 + t * .7; put(Math.sin(a) * R, 1.3 + Math.abs(Math.sin(t * 3.2 + i)) * .22, -21.5 + Math.cos(a) * R * .6, a + Math.PI / 2);}}
    else if (p === 2) {for (let i = 0; i < 5; i++) put(-4 + i * 2, 1.3, -20.6, Math.sin(t * .9 + i) * .1); put(0, 1.3, -19.1, Math.sin(t * .5) * .25);}
    else {for (const [R, k] of [[3.6, 7], [5.6, 11]]) for (let i = 0; i < k; i++) {const a = -1.05 + 2.1 * i / (k - 1); put(Math.sin(a) * R, 1.3 + (R > 4 ? .4 : 0), -17.8 - Math.cos(a) * R, -a + Math.sin(t * 2 + i) * .05);} put(0, 1.3, -18.4, Math.PI + Math.sin(t * 1.4) * .3);}
    while (n < 26) hide(n++);
  }

  // ---------------- 界面：F 提示、顶上一行节目
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = ''; const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  const top = document.createElement('div');
  top.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);padding:7px 18px;border-radius:18px;background:rgba(40,14,14,.72);color:#f6e2b0;font:15px "Microsoft YaHei",sans-serif;z-index:30;pointer-events:none;display:none;letter-spacing:1px';
  document.body.appendChild(top);
  let near = null, uiT = 0, inHall = false, welcomed = false, curP = -1;
  const MUS = makeShowMusic(ctx);
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  function bestSeat(lx, lz) {
    const ax = Math.abs(lx), side = ax > 17 ? Math.sign(lx) : 0;
    const r = Math.max(0, Math.min(NROW - 1, Math.round((ROWZ0 - lz) / PITCH)));
    let best = -1, bd = 1e9;
    SEATS.forEach((s, i) => {if (s.r !== r || taken.has(i)) return; if (side ? s.blk !== side : s.blk !== 0 && ax < 17) return;
      const d = side ? Math.abs(s.x - side * 17) : Math.abs(s.x); if (d < bd) {bd = d; best = i;}});
    return best;
  }
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || !walkMode()) return;
    const P = ctx.__P; if (!P) return;
    if (seated) {e.stopImmediatePropagation(); e.preventDefault(); const s = SEATS[seated.i], x = seated.aisle;
      const [wx, wz] = toW(x, s.z); taken.delete(seated.i); seated = null; near=null; P.x = wx; P.z = wz; P.y = Y0 + rake(s.z); P.vy = 0; show(''); return;}
    if (near === null) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const s = SEATS[near], [lx]=toL(P.x,P.z),[wx,wz]=toW(s.x,s.z);
    const aisle=Math.sign(lx)*(Math.abs(lx)>17?20.1:13);
    seated={i:near,aisle,yaw:F+Math.PI,x:wx,z:wz}; taken.add(near);
    Object.assign(P,{x:wx,z:wz,y:Y0+s.y,yaw:seated.yaw,pitch:.051,air:false,vy:0,jT:0});
    const st = showState(); ctx.toast && ctx.toast(`入座：第 ${s.r + 1} 排`, st.open ? '坐着能回体力 · F 起身' : '今天的演出已经结束（08:00～22:00）· F 起身');
  });

  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const cam = ctx.camera && ctx.camera.position, P = ctx.__P; if (!cam) return;
    // 传送、离开步行模式或离开礼堂时归还座位，避免下次到访被拉回旧座位。
    if(seated&&(!P||Math.hypot(P.x-seated.x,P.z-seated.z)>2.6||Math.abs(P.y-Y0-SEATS[seated.i].y)>3||
       (ctx.getMode&&ctx.getMode()!=='walk'))){
      taken.delete(seated.i);seated=null;near=null;show('');
    }
    const dc = Math.hypot(cam.x - cx, cam.z - cz);
    if (!inner) {if (dc < 150) build(); else return;}
    {let mv = 0, muf = false;                      // 演出的声音：观众厅里全音量，门厅隔墙闷一点，出了礼堂就停
      if (P && dc < 90) {const [lx, lz] = toL(P.x, P.z); if (insideL(lx, lz) && P.y < Y0 + 15) {mv = lz < 16.3 ? 1 : .45; muf = lz >= 16.3;}}
      const s0 = showState(); MUS.update(dt || 0, {p: s0.p, playing: s0.open && (s0.cur === 'show' || s0.cur === 'opening'), closing: s0.open && s0.cur === 'closing', vol: mv, muffle: muf});}
    inner.visible = dc < 260; if (dc > 90) {if (inHall) {inHall = false; top.style.display = 'none'; show('');} return;}
    const st = showState();
    // 节目、大幕、追光、演员
    if (st.open && st.p !== curP) {curP = st.p; backM.map = backTex[st.p]; backM.needsUpdate = true; cones.forEach(c => c.material.color.set(PROG[st.p].cone));}
    const o = !st.open ? 0 : st.cur === 'opening' ? st.ph / 4 : st.cur === 'show' ? 1 : st.cur === 'closing' ? 1 - (st.ph - 92) / 4 : 0, e2 = o * o * (3 - 2 * o), s = 1 - .86 * e2;
    curtL.scale.x = curtR.scale.x = s;
    cones.forEach((c, i) => {c.visible = o > .05; c.material.opacity = .09 * e2; c.rotation.z = Math.sin(performance.now() / 1300 + i * 1.7) * .12;});
    if (st.open && st.cur !== 'break') perform(st.p, st.ph); else for (let i = 0; i < 26; i++) hide(i);
    for (const im of PERF.ims) im.instanceMatrix.needsUpdate = true;
    for (const im of AUD.ims) im.visible = st.open;
    if (!P) return;
    // 坐着：钉在座位上，回体力
    if (seated) {const sv = SEATS[seated.i], [wx, wz] = toW(sv.x, sv.z); P.x = wx; P.z = wz; P.y = Y0 + sv.y; P.vy = 0; P.air=false; P.jT=0; if (ctx.game && ctx.game.rest) ctx.game.rest(dt, 1.5);}
    uiT -= dt; if (uiT > 0) return; uiT = .15;
    const [lx, lz] = toL(P.x, P.z), here = insideL(lx, lz) && P.y < Y0 + 15, hall = here && lz < 16.3;
    if (here && !welcomed) {welcomed = true; ctx.toast && ctx.toast('建南大会堂', '1954 年落成，陈嘉庚先生主持兴建 · 国内高校里座位最多的大礼堂之一 · 在走道上按 F 入座看演出');}
    if (hall !== inHall) {inHall = hall; top.style.display = hall ? 'block' : 'none';}
    if (hall) {const p = PROG[st.p ?? 0];
      top.textContent = !st.open ? '今天的演出已经结束 · 开放时间 08:00～22:00' : st.cur === 'break' ? `幕间休息 · 下一个：${PROG[(st.p + 1) % PROG.length].n}` : `正在演出：${p.n} · ${p.who}`;}
    near = null;
    if (seated) {show('起身', '回到走道'); return;}
    if (hall && walkMode() && lz < SEATZ[0] && lz > SEATZ[1] && !(Math.abs(lx) < 11.7 || (Math.abs(lx) > 14.3 && Math.abs(lx) < 19.85))) {
      const i = bestSeat(lx, lz); if (i >= 0) {near = i; const s = SEATS[i]; show('坐下看演出', `第 ${s.r + 1} 排 · ${s.blk ? (s.blk < 0 ? '左区' : '右区') : '中区'}`); return;}}
    show('');
  });
  ctx.jiannanHall = {toL, toW, floorL, showState, PROG, get inner() {return inner;}, get seated() {return seated;}};
}
