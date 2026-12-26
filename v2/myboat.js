import {swell,cabinKey,walkCabin} from './sea_fleet.js?v=1012';
// ---------- 租船、买船、自己开船（玩法设计 2026-12-06，用户反馈，总策划派 ③）----------
// 入口：海上世界游艇码头栈桥口按 F → 海上体验菜单按 5（seafun.js）→ 这里的码头小菜单：
//   1～4 选船（游艇、夜游小艇、帆船、海上摩托）→ R 租（先付第一个钟头，以后每开满一个游戏小时自动续一小时，钱不够就提醒并让你开回来）
//   / B 买（买了放进车库「船」一栏，以后在码头取）/ 已经有这条船：F 开走。原来「坐着看风景」的导览游（seafun.js 1～4）照旧。
// 开：W / S 油门（停下来再按 S 倒退）、A / D 转向、鼠标转视角、V 切船里 / 船外、滚轮拉远拉近（船外视角）。
//   能开到鹭江、鼓浪屿周边（地图范围内的海面都行）；船头前方碰到岸（海底高于 -1.2 米）、楼和栈桥（挡人规则）、海上世界的栈桥和浮码头、大船（邮轮、风景渔船、轮渡）就停住，倒车能退出来。
//   帆船有风向：顺风快、顶风慢，HUD 上有风向箭头（和体验课一样）。轮渡码头、钢琴码头靠岸：人落在码头台阶 / 岸边，脸朝岸。
//   靠近码头（海上世界游艇码头、轮渡码头、钢琴码头 60 米内、船速慢）按 F 停靠下船：租的船结账还掉；自己的船交给海上世界码头代管，下次在那儿取。
// 模型、座位镜头照 seafun.js（ctx.sea.model / seatLocal / outLocal，用户的 Tripo 船）。
// 车库面板（garage.js 调 ctx.carmodUI.html）最下面接一节「船」：有哪几条、在哪，按钮「去码头取船」。
// 存档 xm.myboat = {owned: {kind: true}}；事件 boat_buy（买船）→ achv.js。对外 ctx.myboat = {open(), busy(), state()}
export function makeMyBoat(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0;
  const BOATS = {yacht: {n: '游艇', ic: '🛥️', rent: 60, price: 26000, vmax: 16, acc: 2.5, turn: .45, len: 15},
    night: {n: '夜游小艇', ic: '🚤', rent: 40, price: 9800, vmax: 12, acc: 3, turn: .6, len: 12},
    sail: {n: '帆船', ic: '⛵', rent: 30, price: 6800, vmax: 9, acc: 1.4, turn: .55, len: 6},
    jet: {n: '海上摩托', ic: '🏍️', rent: 20, price: 3600, vmax: 22, acc: 7, turn: 1.1, len: 3.2}};
  // 总策划 12-07：船的小图标（外包任务书 41 第 5 节）；顶上速度条是纯文字，那里照旧用表情
  const BIMG = {yacht: 'boat_yacht', night: 'boat_speed', sail: 'boat_sail', jet: 'boat_jetski'};
  const bic = k => `<img src="../assets/ui/boat/${BIMG[k]}.webp" alt="" style="width:1.6em;height:1.6em;vertical-align:middle;object-fit:contain">`;
  const ORDER = ['yacht', 'night', 'sail', 'jet'];
  const LS = 'xm.myboat', S = (() => {try {return Object.assign({owned: {}}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {owned: {}};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const SEA = () => ctx.sea, MA = () => SEA() && SEA().MA ? SEA().MA() : null;
  const W = () => ctx.wallet;

  // ---- 码头小菜单 ----
  const menu = document.createElement('div'); menu.className = 'panel';
  menu.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:12px 18px;border-radius:16px;background:rgba(255,250,240,.96);font:15px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.2);display:none;line-height:1.9';
  document.body.appendChild(menu);
  let menuOn = false, sel = null;
  function draw() {
    menu.innerHTML = '<b>⚓ 租船 · 买船</b><br>' + ORDER.map((k, i) => {const b = BOATS[k], on = sel === k;
      return `<span style="${on ? 'color:#e8612d;font-weight:700' : ''}"><kbd>${i + 1}</kbd> ${bic(k)} ${b.n} · ${S.owned[k] ? '已经是你的' : `租 ¥${b.rent}/小时 · 买 ¥${b.price}`}</span>`;}).join('<br>')
      + (sel ? `<br><b>${BOATS[sel].n}：</b>${S.owned[sel] ? '<kbd>F</kbd> 开走' : `<kbd>R</kbd> 租（先付 ¥${BOATS[sel].rent}，开满一个钟头再续）　<kbd>B</kbd> 买下 ¥${BOATS[sel].price}`}` : '<br><small>数字键选船</small>')
      + '<br><small>开船：W/S 油门 · A/D 转向 · 鼠标看 · V 船里船外 · 滚轮远近 · 靠码头按 F 下船 · Esc 关</small>';}
  function open() {sel = null; draw(); menu.style.display = 'block'; menuOn = true; if (window.xmUI && xmUI.hold) xmUI.hold('boat');}
  function close() {menu.style.display = 'none'; menuOn = false; if (window.xmUI && xmUI.release) xmUI.release('boat');}
  addEventListener('keydown', e => {if (!menuOn) return; const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); let used = true;
    if (m) {sel = ORDER[+m[1] - 1]; draw();}
    else if (e.code === 'Escape') close();
    else if (sel && e.code === 'KeyR' && !S.owned[sel]) {const b = BOATS[sel]; if (!W() || !W().spend(b.rent, `租船 · ${b.n} 第 1 小时`)) toast('钱不够', `租${b.n}一小时 ¥${b.rent}，手里只有 ¥${W() ? W().money : 0}`); else {close(); drive(sel, true);}}
    else if (sel && e.code === 'KeyB' && !S.owned[sel]) {const b = BOATS[sel]; if (!W() || !W().spend(b.price, `买船 · ${b.n}`)) toast('钱不够', `${b.n} ¥${b.price}，手里只有 ¥${W() ? W().money : 0}`); else {S.owned[sel] = true; save(); emit('boat_buy', sel); toast(`${b.n}是你的了`, '放在海上世界游艇码头 · 车库「船」一栏能看到 · 现在按 F 开走'); draw();}}
    else if (sel && e.code === 'KeyF' && S.owned[sel]) {close(); drive(sel, false);}
    else used = false;
    if (used) {e.stopImmediatePropagation(); e.preventDefault();}}, true);

  // ---- 自己开 ----
  let R = null;   // {kind, rent, boat, x, z, yaw, v, view, zoom, offY, offP, lastY, lastP, paidTo, t}
  const keys = {};
  const v3 = new THREE.Vector3();
  function drive(kind, rent) {
    const sea = SEA(), b0 = sea && sea.berth ? sea.berth(kind) : null; if (!b0) {toast('码头还没准备好'); return;}
    // 从栈桥头外面 55 米出发（泊位夹在浮桥中间、旁边还停着风景游艇，从泊位出发一开就撞）
    const sx = b0.pier.x + Math.sin(b0.yaw) * 55, sz = b0.pier.z + Math.cos(b0.yaw) * 55;
    const boat = sea.model(kind,true); boat.position.set(sx, 0, sz); boat.rotation.y = b0.yaw; boat.userData.noFarCull = true; scene.add(boat);
    R = {wind: b0.yaw + PI * .6, kind, rent, boat, x: sx, z: sz, yaw: b0.yaw, v: 0, view: 'seat', zoom: 1, offY: 0, offP: 0, lastY: null, lastP: null, paidTo: clock() + 60, t: 0, hitT: 0};
    (ctx.onWalk = ctx.onWalk || []).push(hold); addEventListener('keydown', key, true); addEventListener('keyup', keyUp, true); addEventListener('wheel', wheel, {capture: true, passive: false});
    document.body.classList.add('xsea');
    toast(`${BOATS[kind].n} · ${rent ? '租的' : S.owned[kind]?'自己的船':'工作艇'}`, 'W/S 油门 · A/D 转向 · V 船里船外 · 滚轮远近 · 靠码头按 F 下船');}
  const key = e => {if (!R||cabinKey(e,R,keys)) return;
    if (e.code === 'KeyV') {R.view = R.view === 'seat' ? 'out' : 'seat'; R.offY = R.offP = 0; R.lastY = null;}
    else if (e.code === 'KeyF') {dock();}
    else if (e.code === 'Escape') {if (R.escT && performance.now() - R.escT < 3000) tow(); else {R.escT = performance.now(); toast('开到码头边按 F 下船', '3 秒内再按一次 Esc：叫拖船拖回海上世界游艇码头');}}
    else if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyE', 'ShiftLeft', 'Space'].includes(e.code)) keys[e.code] = true;
    else return;
    e.stopImmediatePropagation(); e.preventDefault();};
  const keyUp = e => {keys[e.code] = false;};
  const wheel = e => {if (!R) return; e.preventDefault(); e.stopImmediatePropagation(); if (R.view === 'seat') {R.view = 'out'; R.lastY = null;} R.zoom = Math.max(.5, Math.min(3, R.zoom * (e.deltaY > 0 ? 1.12 : 1 / 1.12)));};
  // 镜头（玩法设计 12-06 修「开船太抖」）：
  //   ① 船的运动挪到 onWalk 里先算（sim），再摆镜头——以前 onWalk 摆镜头在前、onFrame 动船在后，镜头总用上一帧的船位，帧长一抖船就前后跳；
  //   ② 镜头不再挂在船的整个姿态上（不跟浪起伏、不跟船身侧倾），只用船的位置 + 平滑过的船头朝向，高度只带一点点浪（15%）。
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  function hold(Pp, dt) {if (!R) return; sim(dt); simmed = true; if (!R) return; const b = R.boat, sea = SEA(); if (b.userData.rider) b.userData.rider.visible = R.view === 'out';
    dt = Math.min(dt || 0, .1); if (R.cy == null) R.cy = R.yaw; R.cy += wrapA(R.yaw - R.cy) * Math.min(1, dt * (R.view === 'seat' ? 14 : 4));
    if (R.lastY == null) {R.lastY = Pp.yaw; R.lastP = Pp.pitch;}
    R.offY += Pp.yaw - R.lastY; R.offP += Pp.pitch - R.lastP; R.offP = Math.max(-1, Math.min(1, R.offP));
    if(R.view==='cabin'){walkCabin(R,keys,Pp,dt);return;}
    const L = ((R.view === 'seat' ? sea.seatLocal : sea.outLocal) || {})[R.kind] || [0, 3, -10], z = R.view === 'out' ? R.zoom : 1, lx = L[0] * z, lz = L[2] * z, c = Math.cos(R.cy), sn = Math.sin(R.cy);
    Pp.x = R.x + lx * c + lz * sn; Pp.z = R.z - lx * sn + lz * c; Pp.y = L[1] * z + (R.bob || 0) * .15 - 1.62; Pp.yaw = R.cy + R.offY; Pp.pitch = (R.view === 'out' ? -.2 : -.05) + R.offP; R.lastY = Pp.yaw; R.lastP = Pp.pitch;}

  // ---- 碰撞：岸、挡人规则（楼、栈桥）、大船 ----
  let OBS = [], obsT = 0;
  const bx3 = new THREE.Box3(), c3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  function refreshObs() {OBS = [];
    const add = o => {if (!o || !o.visible) return; bx3.setFromObject(o); if (bx3.isEmpty()) return; bx3.getCenter(c3); bx3.getSize(s3); if (Math.max(s3.x, s3.z) < 6 || Math.max(s3.x, s3.z) > 500) return; OBS.push({x: c3.x, z: c3.z, r: Math.max(s3.x, s3.z) * .45});};
    const sb = scene.getObjectByName('scenery_boats'); if (sb) for (const o of sb.children) add(o);
    const F = ctx._ferry; if (F && F.boats) for (const o of F.boats) add(o && (o.g || o.group || o.mesh || o));
    const CS = ctx.cruiseShip; if (CS) add(CS.root || CS.group || CS.ship);}
  // 海上世界游艇码头的栈桥和 8 条指形浮码头（照 seaworld.js：栈桥沿 t 伸出去 40 米、宽 4 米；浮码头沿 s 长 12 米、宽 1.8 米），船能靠上去、不能穿过去
  let DOCKR = null;
  function dockRects() {if (DOCKR) return DOCKR; const SW = ctx.places && ctx.places.seaworld, A = MA(); if (!SW || !SW.frame || !A) return [];
    const {O, s: [sx, sz], t: [tx, tz]} = SW.frame, inv = (x, z) => [(x - O[0]) * sx + (z - O[1]) * sz, (x - O[0]) * tx + (z - O[1]) * tz], [MS, tp] = inv(A.pier.x, A.pier.z), tc = tp - 2, t0 = tc - 46, t1 = tc - 6;
    const R_ = [{s0: MS - 2, s1: MS + 2, t0, t1: tc + .5}];
    for (let k = 0; k < 4; k++) {const t = t1 - 6 - k * 9.5; for (const sg of [-1, 1]) R_.push({s0: Math.min(MS + sg * 2, MS + sg * 14), s1: Math.max(MS + sg * 2, MS + sg * 14), t0: t - .9, t1: t + .9});}
    return DOCKR = {inv, R: R_};}
  function onDock(x, z, pad) {const D = dockRects(); if (!D.R) return false; const [s, t] = D.inv(x, z); return D.R.some(r => s > r.s0 - pad && s < r.s1 + pad && t > r.t0 - pad && t < r.t1 + pad);}
  function hits(x, z, me) {
    if (onDock(x, z, .6)) return 'dock';
    if (ctx.ground(x, z) > -1.2) return 'shore';
    if (ctx.blocked && ctx.blocked(x, z, .6)) return 'shore';
    for (const o of OBS) if (Math.hypot(o.x - x, o.z - z) < o.r + me) return 'ship';
    const B = ctx.W && ctx.W.bounds; if (B && (x < B[0] + 50 || z < (ctx.north?-13450:B[1]) + 50 || x > B[2] - 50 || z > B[3] - 50)) return 'edge';
    return null;}

  // ---- 码头：海上世界游艇码头 + 轮渡码头、钢琴码头 ----
  function docks() {const out = [], A = MA(); if (A) out.push({n: '海上世界游艇码头', x: A.pier.x, z: A.pier.z, y: A.pier.y, yaw: A.pier.yaw, home: true});
    const F = ctx._ferry; if (F && F.FST) for (const s of F.FST) out.push({n: s.n, x: s.c[0], z: s.c[1], y: ctx.ground(s.c[0], s.c[1]), yaw: 0});
    return out;}
  function nearDock() {if (!R) return null; let best = null; for (const d of docks()) {const dd = Math.hypot(d.x - R.x, d.z - R.z); if (dd < 60 && (!best || dd < best.dd)) best = {...d, dd};} return best;}
  // 轮渡码头、钢琴码头：从船往码头点那个方向一米一米往岸上找，第一块干的、不挡人的地（码头台阶 / 岸边）往里一米，人站那儿、脸朝岸
  function landing(d, r) {let dx = d.x - r.x, dz = d.z - r.z, L = Math.hypot(dx, dz); if (L < 1) {dx = Math.sin(r.yaw); dz = Math.cos(r.yaw); L = 1;} dx /= L; dz /= L;
    for (let k = -30; k <= 80; k++) {const x = d.x + dx * k, z = d.z + dz * k, g = ctx.ground(x, z);
      if (g > .2 && !(ctx.blocked && ctx.blocked(x, z, g + .05))) {const x2 = x + dx, z2 = z + dz, g2 = ctx.ground(x2, z2), ok = g2 > .2 && !(ctx.blocked && ctx.blocked(x2, z2, g2 + .05));
        return {x: ok ? x2 : x, z: ok ? z2 : z, y: ok ? g2 : g, yaw: Math.atan2(dx, dz)};}}
    return null;}
  function tow() {const A = MA(); if (!A) return; R.x = A.pier.x; R.z = A.pier.z; R.v = 0; dock({n: '海上世界游艇码头（拖船拖回来的）', x: A.pier.x, z: A.pier.z, y: A.pier.y, yaw: A.pier.yaw, home: true, dd: 0});}
  function dock(force) {const d = force || nearDock(); if (!d) {toast('离码头太远', '开到码头边 60 米内再按 F'); return;} if (Math.abs(R.v) > 4) {toast('先减速', '慢下来再靠岸'); return;}
    const r = R; R = null; ctx.onWalk = (ctx.onWalk || []).filter(h => h !== hold); removeEventListener('keydown', key, true); removeEventListener('keyup', keyUp, true); removeEventListener('wheel', wheel, true);
    for (const k in keys) keys[k] = false; document.body.classList.remove('xsea'); hud.style.display = 'none'; scene.remove(r.boat);
    const P = ctx.__P; if (P) {let x = d.x, z = d.z, y = d.y, yaw = d.yaw || 0;
      if (!d.home) {const L = landing(d, r); if (L) {x = L.x; z = L.z; y = L.y; yaw = L.yaw;}}
      P.x = x; P.z = z; P.y = y; P.yaw = yaw; P.pitch = 0;}
    if(r.charter){emit('shift_dock',{home:!!d.home,towed:!!force});return;}
    toast(`靠岸 · ${d.n}`, r.rent ? `${BOATS[r.kind].n}还给码头了` : '船交给海上世界游艇码头代管，下次在那儿取');}

  // ---- 每帧 ----
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:30;padding:8px 16px;border-radius:14px;background:rgba(10,40,60,.72);color:#e8f6ff;font:bold 15px "Microsoft YaHei",sans-serif;display:none;text-align:center';
  document.body.appendChild(hud);
  let simmed = false;   // 这一帧 hold 里已经动过船了，onFrame 就不再动（暂停、开菜单时 walkUpdate 不跑，就由 onFrame 动）
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (simmed) {simmed = false; return;} sim(dt);});
  function sim(dt) {
    dt = Math.min(dt || 0, .1); if (!R) return; R.t += dt;
    obsT -= dt; if (obsT <= 0) {obsT = 1; refreshObs();}
    const B = BOATS[R.kind], thr = R.view==='cabin'?0:(keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), st = R.view==='cabin'?0:(keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
    const sail = R.kind === 'sail', vmax = sail ? 4 + 5 * Math.max(0, Math.cos(R.yaw - R.wind)) : B.vmax;   // 帆船：顺风（船头和风去的方向一致）最快 9 米/秒，横风 4，顶风只能慢慢漂（和体验课一样）
    if (sail && R.v > vmax) R.v = Math.max(vmax, R.v - 1.5 * dt);
    if (thr > 0) R.v = Math.min(vmax, R.v + B.acc * dt); else if (thr < 0) R.v = Math.max(-3, R.v - (R.v > 0 ? B.acc * 1.6 : 1.2) * dt); else R.v *= Math.exp(-.45 * dt);   // 不给油慢慢停
    R.yaw += st * B.turn * Math.min(1, .25 + Math.abs(R.v) / 5) * Math.sign(R.v || 1) * dt;
    const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw), ahead = (B.len / 2 + 1) * Math.sign(R.v || 1), nx = R.x + fx * R.v * dt, nz = R.z + fz * R.v * dt;
    const hit = Math.abs(R.v) > .05 ? hits(nx + fx * ahead, nz + fz * ahead, B.len * .3) : null;
    if (hit) {R.v = 0; R.hitT -= dt; if (R.hitT <= 0) {R.hitT = 3; toast(hit === 'ship' ? '前面有大船' : hit === 'edge' ? '再往外就出海了' : hit === 'dock' ? '靠上浮码头了' : '碰到岸边了', hit === 'dock' ? '按 F 停靠下船，或者倒车（S）退出来' : '倒车（S）退出来再转');}}
    else {R.x = nx; R.z = nz;}
    const b = R.boat, bob = Math.sin(R.t * 1.7) * (R.kind === 'yacht' ? .06 : .12), roll = Math.sin(R.t * 1.3) * .03 - st * Math.min(.12, Math.abs(R.v) / 120);
    R.bob = bob; b.position.set(R.x, bob, R.z); b.rotation.set(R.kind === 'jet' ? -Math.min(.12, R.v / 160) : 0, R.yaw, roll, 'YXZ');
    // 租金：开满一个游戏小时自动续，钱不够就提醒
    if (R.rent && clock() >= R.paidTo) {if (W() && W().spend(B.rent, `租船 · ${B.n} 续一小时`)) {R.paidTo += 60; toast('续租一小时', `${B.n} ¥${B.rent}`);} else {R.paidTo += 60; toast('钱不够续租了', '赶紧开回码头还船（这一小时先欠着）');}}
    const sl = b.getObjectByName('sail'); if (sl) sl.rotation.y = PI / 2 + Math.max(-1, Math.min(1, Math.sin(R.wind - R.yaw))) * .6;
    const arrow = sail ? ['↓', '↙', '←', '↖', '↑', '↗', '→', '↘'][Math.round((((R.wind - R.yaw) % (2 * PI)) + 2 * PI) % (2 * PI) / (PI / 4)) % 8] : '';
    const d = nearDock();
    hud.style.display = 'block'; hud.textContent = `${B.ic} ${B.n} · ${Math.round(Math.abs(R.v) * 3.6)} km/h${R.v < -.1 ? ' 倒车' : ''}${sail ? ' · 风从 ' + arrow + ' 吹来' + (Math.cos(R.yaw - R.wind) > .5 ? '（顺风）' : Math.cos(R.yaw - R.wind) < -.3 ? '（顶风）' : '') : ''}${R.rent ? ` · 租到 ${String(Math.floor(((R.paidTo % 1440) + 1440) % 1440 / 60)).padStart(2, '0')}:${String(Math.round(((R.paidTo % 1440) + 1440) % 1440 % 60)).padStart(2, '0')}` : ''}${d ? ` · ${d.n} ${Math.round(d.dd)} 米 · 按 F 靠岸` : ''}`;
    swell(R,hud);
  }

  // ---- 车库「船」一栏（接在 mycar.js 的 carmodUI.html 后面）----
  (function hookGarage(n = 0) {const CM = ctx.carmodUI; if (!CM) {if (n < 60) setTimeout(() => hookGarage(n + 1), 500); return;}
    const h0 = CM.html, c0 = CM.click;
    CM.html = id => h0(id) + (() => {const own = ORDER.filter(k => S.owned[k]);
      return `<div style="display:flex;align-items:flex-end;justify-content:space-between;margin:16px 2px 8px"><div><div class="tip">停在海上世界游艇码头</div><div style="font-size:17px;font-weight:900">⚓ 船</div></div><span class="tip">${own.length} 条</span></div>`
        + (own.length ? `<div class="grid">${own.map(k => `<div class="cv"><div class="nm">${bic(k)} ${BOATS[k].n}</div><div class="sb">最快 ${Math.round(BOATS[k].vmax * 3.6)} km/h</div><div class="ft"><button class="b" data-cm="boatgo:${k}">去码头取船</button></div></div>`).join('')}</div>`
          : '<div class="tip">还没有船 · 海上世界游艇码头栈桥口按 F，再按 5 租船 / 买船</div>');})();
    CM.click = async (act, id) => {if (/^boatgo:/.test(act)) {const A = MA(), P = ctx.__P; if (ctx.garage) ctx.garage.toggle(false); if (A && P) {if (ctx.getMode && ctx.getMode() !== 'walk' && window.__v2) window.__v2.setMode('walk'); P.x = A.pier.x; P.z = A.pier.z; P.y = A.pier.y; P.yaw = A.pier.yaw;} return '到码头了：按 F → 5 → 选船 → F 开走';} return c0(act, id);};})();
  function charter(){
    if(R||menuOn||ctx.work?.cur()!=='skipper')return false;
    drive('yacht',false);
    if(!R)return false;
    R.charter=true;return true;
  }
  return ctx.myboat = {open,charter,endCharter:()=>{if(R?.charter)tow();}, busy: () => !!R, state: () => ({owned: {...S.owned}, driving: R && R.kind, rent: R && R.rent}), dbg: () => R};   // dbg：测试时挪船用
}
