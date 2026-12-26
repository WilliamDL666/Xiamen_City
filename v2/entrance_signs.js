// ---------- 大门看得见（地编 D7）：门头中文招牌 + 地面发光引导 + 商场里去 A 塔电梯的指路 + A 塔 3号入口 ----------
// 位置全部取自 v2/entrances.js（和 UI 的入口标签对齐）；招牌高度按各门实测的门洞 / 门头 / 雨棚高度定（下面 CFG），不挡门、不穿雨棚
// 玩具风：圆角灯箱、糖果色边框、地面是一条柔光的圆角引导带（箭头一闪一闪往门里走），不做科幻光效
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {ENTRANCES} from './entrances.js?v=1012';

export function makeEntranceSigns(ctx) {
  const {THREE, scene} = ctx, V3 = THREE.Vector3, PI = Math.PI;
  const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
  const cvs = (w, h, f) => {const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c;};
  const tex = c => {const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;};
  const M = (c, o = {}) => {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .6, emissive: c, emissiveIntensity: .15}, o)); m.userData.toy = true; return m;};
  const fit = (q, t, maxW, size, x, y, wt = 'bold') => {q.font = `${wt} ${size}px ${FONT}`; const m = q.measureText(t).width; if (m > maxW) q.font = `${wt} ${Math.floor(size * maxW / m)}px ${FONT}`; q.fillText(t, x, y);};
  // 招牌面：圆角色块 + 白字大标题 + 一行小字
  const boardTex = (txt, sub, bg, fg = '#ffffff', w = 1024, h = 256) => tex(cvs(w, h, (q) => {
    const r = h * .22; q.fillStyle = bg; q.beginPath(); q.roundRect(0, 0, w, h, r); q.fill();
    q.fillStyle = 'rgba(255,255,255,.22)'; q.beginPath(); q.roundRect(10, 10, w - 20, h * .42, r * .8); q.fill();
    q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; fit(q, txt, w * .9, sub ? h * .42 : h * .56, w / 2, sub ? h * .38 : h / 2);
    if (sub) {q.globalAlpha = .92; fit(q, sub, w * .92, h * .2, w / 2, h * .78, '');}}));
  const PAL = {mall: '#ff7a59', towerA: '#5b8def', penthouse: '#c9a35a', cruise: '#2f9fd8', station: '#3fb07a'};
  // 每个门：out 招牌离门洞往外几米、y0 招牌底边离地多高、w/h 招牌宽高、arch 是否带两根落地的立柱（自己站得住的门框招牌）
  const CFG = {
    mall_main: {txt: '世茂广场', sub: '双子塔 A 塔 · 康莱德酒店 由此进', out: 9.3, y0: 7.9, w: 14, h: 2.7},   // 立在弧形雨棚顶的前沿（雨棚伸出约 10 米、顶面约 7.6 米），从广场上一眼看见
    towerA_ground: {txt: '双子塔 A 塔 · 康莱德酒店', sub: '3号入口 · 电梯直达 37F 空中大堂', out: 1.2, y0: 3.3, w: 7.2, h: 1.5, arch: true, guide: 1.3},   // 门前只有 1.6 米落客人行道，引导带不铺到车道上
    dijing_lobby: {noBoard: true},                                   // 雨棚上原来就有「帝景苑」招牌，只加地面引导
    cruise_main: {txt: '厦门国际邮轮中心 · 正门', sub: '值机 → 安检 → 登船', out: 4.45, y0: 4.0, w: 9, h: 1.6},   // 贴在门廊棕红门头的正面（门头正面在门外 4.2 米、3~8 米高）
    cruise_north: {txt: '邮轮中心 · 北侧门', sub: '进候船厅', out: .6, y0: 3.0, w: 7.5, h: 1.8, arch: true},
    cruise_south: {txt: '邮轮中心 · 南侧门', sub: '进候船厅 · 离登船口最近', out: .6, y0: 3.0, w: 7.5, h: 1.8, arch: true},
    station_south: {txt: '厦门站 · 南广场进站口', sub: '进站 · 二楼候车厅', out: 1.3, y0: 4.6, w: 10, h: 1.4},
    station_north: {txt: '厦门站 · 北广场进站口', sub: '进站 · 二楼候车厅', out: 1.3, y0: 4.6, w: 10, h: 1.4},
  };
  // 地编 降绘制：每个门的招牌各自是场景顶层的一组（原来全挂在一个横跨 5 公里的 root 下，perf.js 的远处裁剪认不出来，在哪都画 50 多次）；root 只用来列出这些组
  const root = {children: [], add(o) {this.children.push(o); scene.add(o);}};
  const glowMats = [];
  // 地面引导带：圆角、半透明、一串往门里走的箭头（贴图滚动）
  const guideTex = (() => {const t = tex(cvs(256, 512, (q, w, h) => {q.clearRect(0, 0, w, h); q.fillStyle = 'rgba(255,255,255,.95)';
    for (let k = 0; k < 2; k++) {const y = 70 + k * 256; q.beginPath(); q.moveTo(w * .22, y); q.lineTo(w * .5, y + 70); q.lineTo(w * .78, y); q.lineTo(w * .78, y + 50); q.lineTo(w * .5, y + 120); q.lineTo(w * .22, y + 50); q.closePath(); q.fill();   /* 箭头尖朝下：铺到地上后正好指向门里 */}}));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;})();
  const roundRectGeo = (w, l, r) => {const s = new THREE.Shape(); const x0 = -w / 2, y0 = 0; s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + l - r); s.quadraticCurveTo(x0 + w, y0 + l, x0 + w - r, y0 + l); s.lineTo(x0 + r, y0 + l); s.quadraticCurveTo(x0, y0 + l, x0, y0 + l - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
    const g = new THREE.ShapeGeometry(s, 6); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, p.getY(i) / Math.max(1, w * 2)); return g;};

  const made = [];
  for (const e of ENTRANCES) {
    // 邮轮中心三扇自动门已有嵌入门楣的双语标识。
    const cfg = CFG[e.id]; if (!cfg || e.kind === 'board' || e.scene==='cruise') continue;
    if(e.id==='towerA_ground'&&ctx.conradGate){made.push(e.id);continue;}
    const [dx, dz] = e.door, [sx, sz] = e.stand; let ux = dx - sx, uz = dz - sz; const L = Math.hypot(ux, uz) || 1; ux /= L; uz /= L;   // u：从门外朝门里
    const g = ctx.ground(dx, dz), col = PAL[e.scene] || '#ff7a59', yaw = Math.atan2(-ux, -uz);   // 招牌朝外
    const G = new THREE.Group(); G.position.set(dx - ux * (cfg.out || 0), g, dz - uz * (cfg.out || 0)); G.rotation.y = yaw; root.add(G);
    if (!cfg.noBoard) {
    // 招牌：圆角灯箱（糖果色边框 + 正反两面字）
    const frame = new THREE.Mesh(new RoundedBoxGeometry(cfg.w + .3, cfg.h + .3, .32, 3, .14), M(col, {roughness: .45}));
    frame.position.y = cfg.y0 + cfg.h / 2; G.add(frame);
    const face = new THREE.MeshStandardMaterial({map: boardTex(cfg.txt, cfg.sub, col), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0, roughness: .5}); face.emissiveMap = face.map; face.emissiveIntensity = .55; face.userData.toy = true;
    for (const s of [1, -1]) {const pl = new THREE.Mesh(new THREE.PlaneGeometry(cfg.w, cfg.h), face); pl.position.set(0, cfg.y0 + cfg.h / 2, s * .17); if (s < 0) pl.rotation.y = PI; G.add(pl);}
    // 顶上一排小灯泡（夜里亮）
    const bulbM = M('#fff6d0', {emissive: '#ffd27a', emissiveIntensity: 1.2}); glowMats.push({m: bulbM, base: 1.2, amp: .3, night: true});
    const nb = Math.max(4, Math.round(cfg.w / .9));
    for (let k = 0; k < nb; k++) {const b = new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), bulbM); b.position.set(-cfg.w / 2 + (k + .5) * cfg.w / nb, cfg.y0 + cfg.h + .2, .1); G.add(b);}
    if (cfg.arch) {   // 两根落地的圆柱 + 圆球顶
      const pm = M('#ffffff', {roughness: .4}), cm = M(col);
      for (const s of [-1, 1]) {const x = s * (cfg.w / 2 + .05); const p = new THREE.Mesh(new THREE.CylinderGeometry(.16, .2, cfg.y0 + cfg.h, 16), pm); p.position.set(x, (cfg.y0 + cfg.h) / 2, 0); G.add(p);
        const bs = new THREE.Mesh(new THREE.CylinderGeometry(.32, .36, .3, 18), cm); bs.position.set(x, .15, 0); G.add(bs); const ball = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), cm); ball.position.set(x, cfg.y0 + cfg.h + .32, 0); G.add(ball);}
    } else {   // 挂在门头 / 雨棚上：两根短吊杆
      const rm = M('#d8dde2', {metalness: .5, roughness: .3}); for (const s of [-1, 1]) {const r = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .6, 8), rm); r.position.set(s * cfg.w * .35, cfg.y0 + cfg.h + .45, -.05); G.add(r);}
    }
    }
    // 地面引导：从门口往外铺一条圆角柔光带，长度按落脚点远近，4 ~ 12 米
    const GL = cfg.guide || Math.max(4, Math.min(12, L + 1)), GW = Math.min(4.2, Math.max(2.2, (e.width || 4) * .45));
    const gm = new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .5, depthWrite: false}); gm.userData.toy = true;
    const strip = new THREE.Mesh(roundRectGeo(GW, GL, Math.min(.6, GL * .3)), gm); strip.rotation.x = -PI / 2; strip.position.y = .04;
    const ar = new THREE.MeshBasicMaterial({map: guideTex.clone(), transparent: true, opacity: .85, depthWrite: false, color: '#ffffff'}); ar.map.needsUpdate = true; ar.map.repeat.set(1, GL / GW / 2); ar.userData.toy = true;
    const arrows = new THREE.Mesh(roundRectGeo(GW * .6, Math.max(.6, GL - .4), Math.min(.4, GL * .2)), ar); arrows.rotation.x = -PI / 2; arrows.position.set(0, .05, .2);
    // 引导带在门外：组的本地 +z 朝外（yaw 朝外），带子从门口（本地 z = cfg.out 往回）往外铺
    const SG = new THREE.Group(); SG.position.set(dx, g, dz); SG.rotation.y = yaw; root.add(SG);
    strip.rotation.z = PI; arrows.rotation.z = PI; strip.position.z = .3; arrows.position.z = .5;   // 带子从门外 0.3 米往外铺（本地 +z 朝外）
    SG.add(strip, arrows); glowMats.push({m: gm, base: .42, amp: .14}); glowMats.push({arrow: ar});
    made.push(e.id);
  }

  // ---- 商场里：从正门到 A 塔电梯厅，地上一串小箭头 + 两块吊牌 ----
  const MA = ctx.MALL;
  if (MA && MA.LIFT) {
    const L0 = MA.Y0 + MA.LV[0], li = MA.LIFT, end = [li.x + li.nx * 1.6, li.z + li.nz * 1.6];
    const path = [[5, -44], [4, -30], [-6, -21], [-14, -10], [end[0], end[1]]];
    const am = new THREE.MeshBasicMaterial({color: PAL.towerA, transparent: true, opacity: .75, depthWrite: false}); am.userData.toy = true; glowMats.push({m: am, base: .65, amp: .2});
    const chev = (() => {const s = new THREE.Shape(); s.moveTo(-.45, -.25); s.lineTo(0, .3); s.lineTo(.45, -.25); s.lineTo(.45, -.02); s.lineTo(0, .5); s.lineTo(-.45, -.02); s.closePath(); return new THREE.ShapeGeometry(s);})();
    for (let i = 0; i < path.length - 1; i++) {const [ax, az] = path[i], [bx, bz] = path[i + 1], seg = Math.hypot(bx - ax, bz - az), n = Math.floor(seg / 2.6);
      for (let k = 0; k <= n; k++) {const f = (k + .5) / (n + 1), lx = ax + (bx - ax) * f, lz = az + (bz - az) * f, [wx, wz] = MA.toW(lx, lz);
        const m = new THREE.Mesh(chev, am); m.rotation.order = 'YXZ'; m.rotation.set(-PI / 2, MA.TH + Math.atan2(bx - ax, bz - az) + PI, 0); m.position.set(wx, L0 + .03, wz); MA.inner.add(m);}}
    const hang = (lx, lz, dirx, dirz, txt, sub) => {const [wx, wz] = MA.toW(lx, lz), Gh = new THREE.Group(); Gh.position.set(wx, L0, wz); Gh.rotation.y = MA.TH + Math.atan2(dirx, dirz); MA.inner.add(Gh);
      const f = new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.0, .14, 3, .08), M(PAL.towerA)); f.position.y = 4.3; Gh.add(f);
      const fm = new THREE.MeshStandardMaterial({map: boardTex(txt, sub, PAL.towerA, '#ffffff', 768, 224), roughness: .5, emissive: '#ffffff'}); fm.emissiveMap = fm.map; fm.emissiveIntensity = .5; fm.userData.toy = true;
      for (const s of [1, -1]) {const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, .88), fm); p.position.set(0, 4.3, s * .075); if (s < 0) p.rotation.y = PI; Gh.add(p);}
      for (const s of [-1, 1]) {const r = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.6, 6), M('#c9ced2', {metalness: .6})); r.position.set(s * 1.3, 5.6, 0); Gh.add(r);}};
    hang(5, -38, 0, -1, '↖ A 塔电梯', '康莱德酒店 37F · 云上厦门 55F · 空中步道 58F');   // 一进门迎面看到（牌面朝门口）
    hang(-9, -17, .55, -.84, '↑ A 塔电梯', '往前 20 米 · 西边核心筒');
  }

  // ---- A 塔 3号入口：朝海那面一个带雨棚的玻璃门（门进去按 F 坐 A 塔电梯）----
  const ga = ENTRANCES.find(q => q.id === 'towerA_ground');
  if (ga && ctx.towerA && MA && !ctx.conradGate) {
    const [lx, lz] = MA.toL(...ga.door), g = ctx.ground(...ga.door), G = new THREE.Group(), yawOut = MA.TH;   // 门朝商场本地 +z（朝海）
    G.position.set(ga.door[0], g, ga.door[1]); G.rotation.y = yawOut; root.add(G);
    const glass = new THREE.MeshStandardMaterial({color: '#bfe3f2', transparent: true, opacity: .45, roughness: .1, metalness: .2, depthWrite: false}); glass.userData.toy = true;
    const frameM = M('#f4f1ea', {roughness: .4}), brass = M('#c9a35a', {metalness: .5, roughness: .35});
    const box = (w, h, d, x, y, z, m) => {const me = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(.06, Math.min(w, h, d) * .3)), m); me.position.set(x, y, z); G.add(me); return me;};
    box(6.4, .3, 2.0, 0, 3.1, 1.0, frameM);                                    // 雨棚（只盖住门前 1.6 米的落客人行道，立柱不进车道）
    for (const s of [-1, 1]) box(.26, 3.0, .26, s * 3.0, 1.5, 1.5, frameM);    // 雨棚立柱
    box(4.4, 2.8, .12, 0, 1.4, .1, glass);                                     // 玻璃门
    for (const x of [-2.2, 0, 2.2]) box(.1, 2.8, .16, x, 1.4, .12, brass);    // 门框
    box(4.6, .12, .16, 0, 2.85, .12, brass);
    for (const s of [-1, 1]) box(.06, .6, .08, s * .25, 1.2, .25, brass);     // 把手
    // 按 F：直接打开 A 塔电梯的选楼层菜单（和商场里的电梯厅同一个）
    const T = ctx.towerA; T.IA.push({f: T.FL[0], x: lx, z: lz + 1.3, r: 2.4, label: () => ['坐 A 塔电梯', '3号入口 · 康莱德酒店 37F · 云上厦门 55F · 空中步道 58F'], act: () => T.openMenu(T.FL[0])});
  }

  // ---- 每帧：引导带呼吸、箭头往门里流、夜里灯泡更亮 ----
  let t = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {t += dt; const night = ctx.getTod ? (ctx.getTod() === 'night' ? 1 : 0) : 0;
    for (const o of glowMats) {if (o.arrow) {o.arrow.map.offset.y = (o.arrow.map.offset.y + dt * .35) % 1; continue;}   /* 往门里流 */ o.m.opacity !== undefined && o.m.transparent ? (o.m.opacity = o.base + o.amp * Math.sin(t * 2.2)) : (o.m.emissiveIntensity = o.base + o.amp * Math.sin(t * 3) + (o.night ? night * 1.2 : 0));}});
  return {made, root};
}
