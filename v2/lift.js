// ---------- 直达电梯（通用，生图建模 2026-12-10，总策划：「直达的电梯，玩家可以坐上去按几楼几楼」）----------
// 商场室内模块调用（现在是 sm_in.js；万象城以后也能用）：电梯厅 = 店面线上一段墙，墙里开一到几个电梯门
//   每层：不锈钢门套 + 两扇中分门（会开关）、门上楼层显示屏（当前楼层 + 上下箭头）、门边上下召唤按钮
//   轿厢：不锈钢内壁、石材地面、发光吊顶、扶手、楼层按钮板、门内显示屏；轿厢门和厅门一起开关；在井道里上下移动
// 玩法：走到电梯门口按 E（F 也行）叫梯 → 门开 → 走进轿厢弹出楼层面板（数字键或点按钮）→ 关门、上下走、到了开门
// 坐标：全部在宿主（商场）的本地坐标里（米），宿主给 base 矩阵摆进世界；宿主的 surfaces / blocker 里先问 lift.surf / lift.block
//   hall：{x, z 电梯厅门线中点, tx, tz 沿门线方向, nx, nz 朝走廊的法线, hw 半宽, cars: [沿门线的偏移…]}
//   levels：[{y 楼面, yc 吊顶, name 'L1', sub '说明'}]
const FONT = '"Microsoft YaHei","PingFang SC","SimHei",sans-serif';
const W = 2.1, D = 1.9, H = 2.5, DW = 1.1, DH = 2.2, B0 = .14;   // 轿厢外宽、进深、净高；门洞宽、高；轿厢前壁离门线

export function makeLifts(ctx, o) {
  const {THREE: T} = ctx, {toW, toL, Y0, levels: LV} = o;
  const root = new T.Group(); root.name = 'lifts'; root.matrixAutoUpdate = false; root.matrix.copy(o.base); root.matrixWorldNeedsUpdate = true; ctx.scene.add(root);
  const MS = (p, env = .4) => {const m = new T.MeshStandardMaterial(Object.assign({side: T.DoubleSide}, p)); m.userData.toy = true; m.envMapIntensity = env; return m;};
  const brush = (() => {const [c, g] = ctx.cv(64, 256); g.fillStyle = '#c9ced2'; g.fillRect(0, 0, 64, 256); for (let i = 0; i < 400; i++) {g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.06)'; g.fillRect(Math.random() * 64, 0, 1, 256);} return ctx.ctex(c);})();   // 发纹不锈钢
  const MO = o.mats || {};   // 宿主可换材质（万象城：香槟金门、深色石材门套）：door 门扇、frame 门套、wall 电梯厅墙、car 轿厢内壁、floor 轿厢地面、rail 扶手
  const steelM = MS({map: brush, color: '#ffffff', metalness: .6, roughness: .28, emissive: '#4a4e52', emissiveIntensity: .55}, 1);
  const frameM = MS({color: '#e9ecef', metalness: .7, roughness: .2, emissive: '#55595d', emissiveIntensity: .5}, 1);
  const wallM = MO.wall || o.wallM || MS({color: '#ece9e3', roughness: .35, emissive: '#a19e98', emissiveIntensity: .6});            // 电梯厅墙：浅米色石材
  const floorM0 = MS({color: '#5b5f63', roughness: .3, metalness: .1, emissive: '#1c1e20', emissiveIntensity: .4});
  const doorM = MO.door || steelM, jambM = MO.frame || frameM, carM = MO.car || steelM, floorM = MO.floor || floorM0, railM = MO.rail || frameM;
  const lampM = MS({color: '#ffffff', emissive: '#f4f8ff', emissiveIntensity: 1.6});
  const btnM = MS({color: '#f7f3e6', emissive: '#ffe9a8', emissiveIntensity: .7, metalness: .3, roughness: .3});
  const darkM = MS({color: '#1b1d20', roughness: .4, emissive: '#000000'});

  // ---- 每部梯：轿厢框架（门线中点、沿门线 t、往里 i）----
  const cars = [], STAT = new Map(), put = (m, g) => {(STAT.get(m) || STAT.set(m, []).get(m)).push(g.index ? g.toNonIndexed() : g);};
  const up = new T.Vector3(0, 1, 0);
  // 楼层显示屏：所有电梯合用一张图集（每部一格 128 × 64，4 格一行），厅门上的合成一块、轿厢里的合成一块（跟着轿厢上下），一共两次绘制（地编 12-23，原来每部梯两次）
  const NC = o.halls.reduce((n, h) => n + h.cars.length, 0), AC = Math.min(4, NC), AR = Math.ceil(NC / AC), pot2 = n => 2 ** Math.ceil(Math.log2(n)), AW = pot2(AC) * 128, AH = pot2(AR) * 64;
  const [dcv, dg] = ctx.cv(AW, AH), dtex = ctx.ctex(dcv, false), dispM = MS({map: dtex, emissive: '#ffffff', emissiveMap: dtex, emissiveIntensity: 1.1, color: '#000000'}, 0), CARD = [];
  dg.fillStyle = '#05070a'; dg.fillRect(0, 0, AW, AH);
  const cellUV = (g, k) => {const u = g.attributes.uv, x = k % AC * 128, y = (k / AC | 0) * 64; for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * 128) / AW, 1 - (y + (1 - u.getY(i)) * 64) / AH); return g;};
  for (const h of o.halls) {const t = new T.Vector3(h.tx, 0, h.tz), i = new T.Vector3(-h.nx, 0, -h.nz); if (new T.Vector3().crossVectors(t, up).dot(i) < 0) t.negate();   // 右手系
    const HB = new T.Matrix4().makeBasis(t, up, i).setPosition(h.x, 0, h.z), hall = {h, t, i, M: HB, cars: []};
    // 电梯厅墙（每层）：门洞之外的墙面 + 门套 + 显示屏 + 召唤按钮
    for (const L of LV) {const y0 = L.y, y1 = L.yc, offs = [...h.cars].sort((a, b) => a - b); let a0 = -h.hw;
      const wq = (a, b, ya, yb) => {if (b - a < .01 || yb - ya < .01) return; const g = new T.PlaneGeometry(b - a, yb - ya); g.translate((a + b) / 2, (ya + yb) / 2, 0); g.applyMatrix4(HB); put(wallM, g);};
      for (const c of offs) {wq(a0, c - DW / 2, y0, y1); wq(c - DW / 2, c + DW / 2, y0 + DH, y1); a0 = c + DW / 2;
        const bx = (m, a, y, b, wa, hh, wb) => {const g = new T.BoxGeometry(wa, hh, wb); g.translate(a, y + hh / 2, b); g.applyMatrix4(HB); put(m, g);};
        const jw = MO.frame ? .22 : .1; for (const s of [-1, 1]) bx(jambM, c + s * (DW / 2 + jw / 2), y0, -.04, jw, DH + jw, .12); bx(jambM, c, y0 + DH, -.04, DW + 2 * jw, jw, .12);   // 门套
        bx(darkM, c, y0 + DH + .2, -.02, .56, .26, .03);                                                                                      // 显示屏底座（屏幕面单独贴）
        bx(steelM, c + DW / 2 + .32, y0 + 1.0, -.02, .14, .34, .03); for (const dy of [.08, .22]) {const g = new T.CylinderGeometry(.035, .035, .02, 12); g.rotateX(Math.PI / 2); g.translate(c + DW / 2 + .32, y0 + 1.0 + dy + .02, -.04); g.applyMatrix4(HB); put(btnM, g);}}
      wq(a0, h.hw, y0, y1);}
    for (const off of h.cars) {const C = {hall, off, y: LV[o.start ?? 1].y, cur: o.start ?? 1, tgt: -1, v: 0, door: 0, st: 'idle', tm: 0, name: ''};
      const CM = new T.Matrix4().makeTranslation(off, 0, 0).premultiply(HB); C.M = CM;
      const F = new T.Group(); F.matrixAutoUpdate = false; F.matrix.copy(CM); root.add(F); C.F = F;
      // 显示屏（所有层的厅门上、轿厢里共用这部梯的那一格）
      C.k = cars.length;
      for (const L of LV) {const g = new T.PlaneGeometry(.5, .22); g.rotateY(Math.PI); g.translate(0, L.y + DH + .33, -.04); g.applyMatrix4(CM); put(dispM, cellUV(g, C.k));}
      // 厅门：每层两扇
      C.ld = LV.map(L => [-1, 1].map(s => {const m = new T.Mesh(new T.BoxGeometry(DW / 2 + .01, DH, .04), doorM); m.position.set(s * DW / 4, L.y + DH / 2, .06); F.add(m); return m;}));
      // 轿厢
      const car = new T.Group(); F.add(car); C.car = car;
      const cb = (m, a, y, b, wa, hh, wb) => {const mm = new T.Mesh(new T.BoxGeometry(wa, hh, wb), m); mm.position.set(a, y + hh / 2, b); car.add(mm); return mm;};
      cb(floorM, 0, -.12, B0 + D / 2, W, .12, D); cb(carM, 0, 0, B0 + D, W, H, .04); for (const s of [-1, 1]) cb(carM, s * W / 2, 0, B0 + D / 2, .04, H, D);
      cb(carM, 0, H, B0 + D / 2, W, .06, D); cb(lampM, 0, H - .02, B0 + D / 2, W - .5, .02, D - .5);
      for (const s of [-1, 1]) cb(carM, s * (DW / 2 + (W - DW) / 4), 0, B0 + .02, (W - DW) / 2, H, .04); cb(carM, 0, DH, B0 + .02, DW, H - DH, .04);   // 轿厢前壁
      cb(railM, 0, .9, B0 + D - .06, W - .4, .05, .06);                                                                                                 // 扶手
      cb(darkM, W / 2 - .04, 1.0, B0 + .45, .02, .5, .22); for (let k = 0; k < LV.length; k++) cb(btnM, W / 2 - .06, 1.06 + k * .1, B0 + .45, .02, .06, .06);   // 楼层按钮板
      {const g = new T.PlaneGeometry(.36, .16); g.translate(0, DH + .15, B0 + .05); g.applyMatrix4(CM); CARD.push(cellUV(g, C.k).toNonIndexed());}             // 门内显示屏（下面合成一块）
      C.cd = [-1, 1].map(s => cb(doorM, s * DW / 4, 0, .1, DW / 2 + .01, DH, .03));
      hall.cars.push(C); cars.push(C);}
  }
  for (const [m, arr] of STAT) {const g = mergeGeo(T, arr); g.applyMatrix4(new T.Matrix4()); root.add(new T.Mesh(g, m));}
  const cardM = CARD.length ? new T.Mesh(mergeGeo(T, CARD), dispM) : null, cardY = cardM && cars.map(C => Array.from({length: 6}, (_, i) => cardM.geometry.attributes.position.getY(C.k * 6 + i)));
  if (cardM) {cardM.name = '电梯轿厢显示屏'; cardM.frustumCulled = false; cardM.geometry.attributes.position.setUsage(T.DynamicDrawUsage); const b = cardM.geometry.boundingSphere, lo = Math.min(...LV.map(L => L.y)), hi = Math.max(...LV.map(L => L.y)); b.center.y += (lo + hi) / 2; b.radius += (hi - lo) / 2 + .1; root.add(cardM);}
  const cardAt = C => {if (C.dy === C.y) return; C.dy = C.y; const p = cardM.geometry.attributes.position; for (let i = 0; i < 6; i++) p.setY(C.k * 6 + i, cardY[C.k][i] + C.y); p.needsUpdate = true;};

  // ---- 状态 ----
  const near = (C, yr) => LV.reduce((b, L, k) => Math.abs(L.y - yr) < Math.abs(LV[b].y - yr) ? k : b, 0);
  const local = (C, lx, lz) => {const e = C.M.elements, dx = lx - e[12], dz = lz - e[14]; return [dx * e[0] + dz * e[2], dx * e[8] + dz * e[10]];};   // → [a 沿门线, b 往里]
  const drawDisp = C => {const k = C.st === 'move' ? near(C, C.y) : C.cur, dir = C.st === 'move' ? Math.sign(LV[C.tgt].y - C.y) : 0, key = k + ':' + dir; if (key === C.name) return; C.name = key;
    const g = dg; g.save(); g.translate(C.k % AC * 128, (C.k / AC | 0) * 64); g.beginPath(); g.rect(0, 0, 128, 64); g.clip(); g.fillStyle = '#05070a'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ff9b2f'; g.font = `bold 40px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(LV[k].name, 76, 34);
    if (dir) {g.beginPath(); if (dir > 0) {g.moveTo(24, 14); g.lineTo(12, 34); g.lineTo(36, 34);} else {g.moveTo(24, 50); g.lineTo(12, 30); g.lineTo(36, 30);} g.fill();}
    g.restore(); dtex.needsUpdate = true;};
  const P = () => ctx.__P, inCar = (C, p = P()) => {if (!p) return false; const [lx, lz] = toL(p.x, p.z), [a, b] = local(C, lx, lz); return Math.abs(a) < W / 2 && b > B0 && b < B0 + D && Math.abs(p.y - Y0 - C.y) < 1.3;};
  const inDoor = (C, p = P()) => {if (!p) return false; const [lx, lz] = toL(p.x, p.z), [a, b] = local(C, lx, lz); return Math.abs(a) < DW / 2 && b > -.6 && b < B0 + .3 && Math.abs(p.y - Y0 - LV[C.cur].y) < 1.3;};
  const call = (hall, k) => {let best = null, bd = 1e9; for (const C of hall.cars) {const d = (C.st === 'move' ? 50 : 0) + Math.abs(C.y - LV[k].y) + (C.tgt >= 0 && C.tgt !== k ? 30 : 0); if (d < bd) {bd = d; best = C;}}
    send(best, k); return best;};
  const send = (C, k) => {if (C.st !== 'move' && C.cur === k) {if (C.st === 'closing' || C.st === 'idle') C.st = 'opening'; C.tm = 5; C.tgt = -1; return;} C.tgt = k; if (C.st === 'open') C.tm = Math.min(C.tm, .6);};

  // ---- 每帧：门、轿厢 ----
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = Math.min(dt || 0, .1); const c = ctx.camera && ctx.camera.position; if (c) {const [lx, lz] = toL(c.x, c.z), d = Math.hypot(lx - o.halls[0].x, lz - o.halls[0].z); root.visible = d < 260 || cars.some(C => inCar(C));}
    for (const C of cars) {const pin = inCar(C);
      if (C.st === 'idle' && C.tgt >= 0) {if (C.tgt === C.cur) {C.st = 'opening'; C.tgt = -1;} else {C.st = 'move'; C.v = 0;}}
      if (C.st === 'opening') {C.door = Math.min(1, C.door + dt / .9); if (C.door >= 1) {C.st = 'open'; C.tm = 5;}}
      else if (C.st === 'open') {C.tm -= dt; if (C.tm <= 0 && (C.tgt >= 0 || (!pin && !inDoor(C)))) {if (pin && C.tgt < 0) C.tm = 1; else if (!inDoor(C)) C.st = 'closing'; else C.tm = 1;} if (pin && C.tgt < 0 && C.tm < 1) C.tm = 1;}
      else if (C.st === 'closing') {if (inDoor(C) && C.tgt < 0 && !pin) {C.st = 'opening';} else {C.door = Math.max(0, C.door - dt / .9); if (C.door <= 0) C.st = 'idle';}}
      else if (C.st === 'move') {const ty = LV[C.tgt].y, d = ty - C.y, acc = 1.4, vmax = 2.6; C.v = Math.min(vmax, C.v + acc * dt, Math.sqrt(2 * acc * Math.abs(d)) + .05);
        const step = Math.sign(d) * Math.min(Math.abs(d), C.v * dt); C.y += step; if (pin) {const p = P(); p.y = Y0 + C.y; p.vy = 0;}
        if (Math.abs(ty - C.y) < .002) {C.y = ty; C.cur = C.tgt; C.tgt = -1; C.st = 'opening'; C.v = 0; if (pin && o.onArrive) o.onArrive(LV[C.cur]);}}
      C.car.position.y = C.y; cardAt(C); const op = C.door * C.door * (3 - 2 * C.door);
      C.cd.forEach((m, j) => {m.position.x = (j ? 1 : -1) * (DW / 4 + op * DW / 2 * .98);});
      C.ld.forEach((pr, k) => pr.forEach((m, j) => {const o2 = k === C.cur && C.st !== 'move' ? op : 0; m.position.x = (j ? 1 : -1) * (DW / 4 + o2 * DW / 2 * .98);}));
      drawDisp(C);}
    ui();});
  // 轿厢里移动时：人跟着走，别被挤出去
  (ctx.onWalk = ctx.onWalk || []).push((p, dt) => {for (const C of cars) {if (C.st !== 'move' || !inCar(C, p)) continue; p.y = Y0 + C.y; p.vy = 0;
    const [lx, lz] = toL(p.x, p.z), [a, b] = local(C, lx, lz), ac = Math.max(-W / 2 + .35, Math.min(W / 2 - .35, a)), bc = Math.max(B0 + .35, Math.min(B0 + D - .35, b));
    if (ac !== a || bc !== b) {const e = C.M.elements, Lx = e[12] + ac * e[0] + bc * e[8], Lz = e[14] + ac * e[2] + bc * e[10], [wx, wz] = toW(Lx, Lz); p.x = wx; p.z = wz;}}});

  // 进出电梯不用对准（总策划 12-10：玩家不会对准门中线走）：门开着、人在门前 1.5 米内或轿厢里靠门那段、横向偏 0.9 米以内，
  // 只要这一帧在走，就把他往门中线吸（每秒最多 3 米），偏 0.6 米走过来也能顺顺当当进去 / 出来
  let lastP = null; (ctx.onWalk = ctx.onWalk || []).push((p, dt) => {const lp = lastP; lastP = {x: p.x, z: p.z}; if (!lp || Math.hypot(p.x - lp.x, p.z - lp.z) < .004) return;
    const [lx, lz] = toL(p.x, p.z), yr = p.y - Y0;
    for (const C of cars) {if (C.st === 'move' || C.door < .5 || Math.abs(yr - LV[C.cur].y) > 1.2) continue; const [a, b] = local(C, lx, lz);
      if (b < -1.5 || b > B0 + .9 || Math.abs(a) > .9 || Math.abs(a) < .04) continue;
      const na = a - Math.sign(a) * Math.min(Math.abs(a), 3 * Math.min(dt || 0, .1)), e = C.M.elements, [wx, wz] = toW(e[12] + na * e[0] + b * e[8], e[14] + na * e[2] + b * e[10]); p.x = wx; p.z = wz; lastP = {x: wx, z: wz}; break;}});

  // ---- 站得住的面、挡人（宿主本地坐标，y 相对 Y0）----
  function surf(lx, lz, yr = null) {const near = y => yr === null || Math.abs(yr - y) < 1.5;   // yr 不给：不管高度（宿主 surfaces 一次报所有面）
    for (const C of cars) {const [a, b] = local(C, lx, lz); if (Math.abs(a) < W / 2 && b > B0 - .02 && b < B0 + D && near(C.y)) return C.y;
      if (Math.abs(a) < DW / 2 && b > -.05 && b <= B0 && C.st !== 'move' && near(LV[C.cur].y)) return LV[C.cur].y;} return null;}
  function block(lx, lz, yr) {for (const C of cars) {const [a, b] = local(C, lx, lz); if (Math.abs(a) > W / 2 + .1 || b < -.02 || b > B0 + D + .1) continue;
      if (b <= B0 + .05) {if (Math.abs(a) < DW / 2 + .02 && C.st !== 'move' && C.door > .8 && Math.abs(yr - LV[C.cur].y) < 1.2) return false; return true;}   // 门口：门开着、轿厢在这层才能过
      if (Math.abs(yr - C.y) < 1.4 && Math.abs(a) < W / 2 - .05 && b < B0 + D - .05) return false; return true;}   // 身体半径由 main.js 在中心 ±0.28 米处各查一次，这里不再留余量                                     // 轿厢里
    return null;}
  // 楼板要给井道让出来的矩形（宿主本地，轴对齐包围）
  const holes = cars.map(C => {const e = C.M.elements, pts = [[-W / 2 - .05, B0 - .02], [W / 2 + .05, B0 - .02], [W / 2 + .05, B0 + D + .05], [-W / 2 - .05, B0 + D + .05]].map(([a, b]) => [e[12] + a * e[0] + b * e[8], e[14] + a * e[2] + b * e[10]]);
    return {x0: Math.min(...pts.map(p => p[0])), x1: Math.max(...pts.map(p => p[0])), z0: Math.min(...pts.map(p => p[1])), z1: Math.max(...pts.map(p => p[1]))};});

  // ---- 界面：E 提示（.xprompt）+ 楼层面板（和地铁闸机选站同一套样式 .xmgate）----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>E</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', pan = null, panC = null, dismissed = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const closePan = () => {if (pan) {pan.remove(); pan = null; panC = null;}};
  const openPan = C => {closePan(); panC = C; dismissed = null;
    pan = document.createElement('div'); pan.className = 'xmgate panel'; pan.style.width = 'min(560px,calc(100vw - 40px))';
    pan.innerHTML = `<div class="hd"><h2><i>⇅</i>${esc(o.title || '直达电梯')}</h2></div><button class="x" title="关闭（Esc）">✕</button><div class="sub"><b>现在在 ${esc(LV[C.cur].name)} · 去几楼？</b><span class="mn">${esc(o.note || '')}</span></div>
<div class="grid">${LV.map((L, k) => `<button class="st" data-k="${k}"${k === C.cur ? ' style="opacity:.55"' : ''}><kbd>${k + 1}</kbd><span class="tx"><b>${esc(L.name)}${k === C.cur ? '（这层）' : ''}</b><small>${esc(L.sub || '')}</small></span></button>`).join('')}</div>
<div class="ft" style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;opacity:.75"><span>点楼层或按数字键</span><span><kbd>1</kbd>–<kbd>${LV.length}</kbd> 选楼层 · <kbd>Esc</kbd> 关闭</span></div>`;
    pan.addEventListener('click', e => {const b = e.target.closest('[data-k]'); if (b) {pick(+b.dataset.k); return;} if (e.target.closest('.x')) {dismissed = C; closePan();}});
    document.body.appendChild(pan); try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}};
  const pick = k => {const C = panC; closePan(); if (!C) return; dismissed = C; if (k === C.cur) {C.tm = 5; return;} send(C, k); C.tm = Math.min(C.tm, .4);};
  const walkMode = () => !ctx.getMode || ctx.getMode() === 'walk';
  let nearHall = null, nearK = -1, carIn = null;
  function ui() {const p = P(); nearHall = null; carIn = null; if (!p || !walkMode() || ctx.cutscene) {show(); closePan(); return;}
    const [lx, lz] = toL(p.x, p.z), yr = p.y - Y0;
    for (const C of cars) if (inCar(C, p)) {carIn = C; break;}
    if (carIn) {if (carIn.st === 'move') {closePan(); show('电梯运行中', `去 ${LV[carIn.tgt].name}`); return;}
      if (!pan && carIn.st === 'open' && dismissed !== carIn && carIn.tgt < 0) openPan(carIn);
      if (pan) {show(); return;} show('选楼层', `现在在 ${LV[carIn.cur].name}`); return;}
    closePan(); dismissed = null;
    for (const hl of new Set(cars.map(C => C.hall))) {const e = hl.M.elements, dx = lx - e[12], dz = lz - e[14], a = dx * e[0] + dz * e[2], b = dx * e[8] + dz * e[10];
      if (Math.abs(a) < hl.h.hw && b > -3 && b < .3) {const k = LV.findIndex(L => Math.abs(yr - L.y) < 1.3); if (k < 0) continue; nearHall = hl; nearK = k; break;}}
    if (!nearHall) {show(); return;}
    const here = nearHall.cars.find(C => C.cur === nearK && (C.st === 'open' || C.st === 'opening'));
    if (here) show('电梯到了', '走进轿厢选楼层'); else if (nearHall.cars.some(C => C.tgt === nearK)) show('电梯马上到', `${LV[nearK].name} · 稍等`); else show('叫电梯', `直达 ${LV[0].name} ～ ${LV[LV.length - 1].name}`);}
  addEventListener('keydown', e => {if (!walkMode()) return;
    if (pan) {const n = +e.key; if (n >= 1 && n <= LV.length) {pick(n - 1); e.stopImmediatePropagation(); e.preventDefault(); return;} if (e.code === 'Escape') {dismissed = panC; closePan(); e.stopImmediatePropagation(); e.preventDefault(); return;}}
    if ((e.code !== 'KeyE' && e.code !== 'KeyF') || e.repeat) return;
    if (carIn && carIn.st !== 'move') {if (!pan) openPan(carIn); e.stopImmediatePropagation(); e.preventDefault(); return;}
    if (nearHall) {call(nearHall, nearK); e.stopImmediatePropagation(); e.preventDefault();}}, true);

  let tris = 0; root.traverse(m => {if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;});
  return {root, cars, surf, block, holes, call: (hi, k) => call([...new Set(cars.map(C => C.hall))][hi], k), send, tris};
}

function mergeGeo(T, arr) {   // 小合并（不依赖 BufferGeometryUtils）：都是非索引、带 position/normal/uv
  let n = 0; for (const g of arr) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of arr) {pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count;}
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeBoundingSphere(); return g;
}
