// 旧版飞机流程，仅供 ?oldflight 对照。
// ---------- 坐飞机：高崎机场观光航班（玩法设计 2026-12-05，总策划第三期第 3 批 ④）----------
// 客机：生图建模 v2/airliner.js 的 ctx.airliner（play('park' | 'taxi_out' | 'takeoff' | 'land' | 'taxi_in') → Promise，pos，root，rate）
// 机场：地编 airport.js 的 ctx.places.airport（checkin 值机柜台、security 安检口、gates 登机口（door 廊桥头）、stands、runway、frame）
// 文案：v2/data/content/shows.json 的 flight（checkin 值机、cabin 各段广播、guide 飞过景点时的介绍）
// 流程：值机柜台按 F 买票（¥480，06:00–22:00）→ 安检口按 F 过安检 → 1 号登机口按 F 登机：顺着廊桥走到前门 → 坐到左边靠窗
//   → 拖车推出、滑行（2.5 倍速）→ 起飞（爬到 450 米 airliner.js 收尾）→ 这里接着自己飞：绕厦门岛一圈约 3.5 分钟
//      （海沧大桥 → 鼓浪屿 → 双子塔 → 演武大桥 → 环岛路 → 回到 23 号跑道东北头进近），飞过景点 1.4 公里内出 guide
//   → airliner 降落、滑入（2.5 倍速）→ 从前门顺着廊桥走回登机口。
// 镜头：默认靠窗（左侧舷窗外 0.25 米 + 屏幕上的圆角窗框；鼠标可以转头），V 切到机外跟拍。Esc：没降落之前跳到降落。坐着时收起工具栏和任务卡（body.xflight）。
// 事件：flight_tour（坐完一班）、flight_night（夜里坐完）→ achv.js。对外 ctx.flight = {busy(), state()}
export async function makeFlight(ctx) {
  const {THREE} = ctx, PI = Math.PI, TAU = PI * 2;
  const TX = await fetch('./data/content/shows.json?v=1012').then(r => r.json()).then(j => j.flight).catch(() => null) || {};
  const pick = a => {a = (a || []).filter(s => !/六百八/.test(s)); return a.length ? a[Math.floor(Math.random() * a.length)] : '';};   // 外包写的「六百八」和定价对不上，不用那句
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const mday = () => {const G = ctx.game; return G && G.clock ? ((G.clock() % 1440) + 1440) % 1440 : 720;};
  const PRICE = 480, OPEN = [360, 1320];
  const AP = () => ctx.places && ctx.places.airport;
  const LS = 'xm.flight', S = (() => {try {return Object.assign({ticket: 0, sec: 0, flights: 0}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {ticket: 0, sec: 0, flights: 0};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};

  // ---- 界面：F 提示、顶上一行广播 / 介绍、坐着时收起工具栏 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  {const st = document.createElement('style'); st.textContent = 'body.xflight #bar,body.xflight #help,body.xflight #where,body.xflight #xent,body.xflight #qarrow,body.xflight .xprompt,body.xflight #gst,body.xflight #qtrack,body.xflight #rcard{opacity:0!important;pointer-events:none!important;transition:opacity .3s}'; document.head.appendChild(st);}
  // 舷窗框：客机模型的舷窗玻璃是不透明的，镜头放在舷窗外面一点点，屏幕上盖一个圆角窗框（中间透明），看起来像坐在窗边
  const win = document.createElement('div');
  win.style.cssText = 'position:fixed;left:50%;top:50%;width:min(62vw,78vh);height:min(82vh,100vw);transform:translate(-50%,-50%);border-radius:44% / 34%;box-shadow:0 0 0 200vmax #e9e4da,inset 0 0 0 14px #d6cfc2,inset 0 0 40px rgba(0,0,0,.35);pointer-events:none;z-index:5;display:none';
  document.body.appendChild(win);
  const top = document.createElement('div');
  top.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;max-width:min(600px,86vw);padding:10px 20px;border-radius:16px;background:rgba(255,250,240,.94);font:bold 17px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.18);text-align:center;display:none;transition:opacity .4s';
  document.body.appendChild(top);
  let topT = 0;
  const say = (t, sub = '', sec = 6) => {if (!t) return; top.innerHTML = t + (sub ? `<div style="font:13px 'Microsoft YaHei',sans-serif;color:#8a6a50;margin-top:2px">${sub}</div>` : ''); top.style.display = 'block'; top.style.opacity = '1'; topT = sec;};
  const nav = (p, n, d) => {const Q = ctx.quests; if (Q && Q.navTo) Q.navTo(p ? {x: p.x, z: p.z, n, d, r: 1.5} : null);};

  // ---- 景点位置（绕岛的航线和 guide 都用）----
  const spotAt = re => {const s = (ctx.spots || []).find(q => re.test(q.name)); return s ? [s.x, s.z] : null;};
  function marks() {
    const T = ctx.towerA, tw = T && T.L2W ? T.L2W(0, 0) : null, H = ctx.haicangBridge;
    let hc = null; if (H && H.root) {const b = new THREE.Box3().setFromObject(H.root), v = b.getCenter(new THREE.Vector3()); hc = [v.x, v.z];}
    return [['haicang_bridge', hc || spotAt(/海沧大桥/)], ['gulangyu', spotAt(/^日光岩$|^鼓浪屿$/)], ['twin_towers', tw ? (Array.isArray(tw) ? tw : [tw.x, tw.z]) : spotAt(/双子塔/)],
      ['yanwu_bridge', spotAt(/^演武大桥$|演武大桥/)], ['huandao', spotAt(/曾厝垵 · 大门|^曾厝垵|胡里山/)]].filter(m => m[1]);
  }

  // ---- 绕岛航线：起飞收尾点 → 各景点（往岛外推 350 米，从海上看）→ 23 号跑道东北头进近点（高 168 米，机头朝西南）----
  function route(p0, yaw0) {
    const A = AP(), F = A.frame, [rx, rz] = F.r, O = F.O, RL = (x, z) => (x - O[0]) * rx + (z - O[1]) * rz;
    const rTD = RL(A.runway.b.x, A.runway.b.z) - 90, ap = r => [O[0] + rx * r, O[1] + rz * r], [ax, az] = ap(rTD + 3200), [bx, bz] = ap(rTD + 3800);
    const M = marks(), cx = M.reduce((s, m) => s + m[1][0], 0) / (M.length || 1), cz = M.reduce((s, m) => s + m[1][1], 0) / (M.length || 1);
    // 起飞收尾时机头朝东北、已经在地图北边外面：先往右（朝岛这边）掉头，再沿北岸往西去海沧大桥
    const fx = Math.sin(yaw0), fz = Math.cos(yaw0), px = -fz, pz = fx, sd = ((cx - p0.x) * px + (cz - p0.z) * pz) >= 0 ? 1 : -1;   // p：朝岛的那一侧
    const pts = [new THREE.Vector3(p0.x, p0.y, p0.z), new THREE.Vector3(p0.x + fx * 900 + px * sd * 900, p0.y + 60, p0.z + fz * 900 + pz * sd * 900), new THREE.Vector3(p0.x + px * sd * 2200, 560, p0.z + pz * sd * 2200)];
    for (const [, [x, z]] of M) {const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; pts.push(new THREE.Vector3(x + dx / l * 350, 600, z + dz / l * 350));}
    pts.push(new THREE.Vector3(bx, 240, bz), new THREE.Vector3(ax, A.runway.a.y + 168, az));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5); curve.arcLengthDivisions = 2000;
    return {curve, L: curve.getLength(), M};
  }

  // ---- 坐飞机 ----
  let F = null;   // {phase, gen, view: 'win' | 'out', offY, offP, lastY, lastP, walk, circuit, seen, night}
  const busy = () => !!F;
  const seatLocal = new THREE.Vector3(2.05, 3.55, 9), outLocal = new THREE.Vector3(0, 14, -48), v3 = new THREE.Vector3(), d3 = new THREE.Vector3();
  function hold(Pp) {if (!F) return; const R = ctx.airliner && ctx.airliner.root;
    if (F.walk) {const w = F.walk, f = Math.min(1, w.t / w.dur), seg = f * (w.pts.length - 1), i = Math.min(w.pts.length - 2, Math.floor(seg)), u = seg - i, a = w.pts[i], b = w.pts[i + 1];
      Pp.x = a.x + (b.x - a.x) * u; Pp.z = a.z + (b.z - a.z) * u; Pp.y = a.y + (b.y - a.y) * u; Pp.yaw = Math.atan2(b.x - a.x, b.z - a.z) || Pp.yaw; Pp.pitch = 0; F.lastY = Pp.yaw; F.lastP = 0; F.offY = F.offP = 0; return;}
    if (!R) return; R.updateMatrixWorld(true);
    if (F.lastY == null) {F.lastY = Pp.yaw; F.lastP = Pp.pitch;}
    // 鼠标转头：上一帧设的朝向和现在的差，记成偏移（飞机转弯时视线跟着飞机走）
    F.offY += (Pp.yaw - F.lastY); F.offP += (Pp.pitch - F.lastP); F.offP = Math.max(-1.2, Math.min(1.2, F.offP));
    let yaw, pitch;
    if (F.view === 'out') {v3.copy(outLocal); R.localToWorld(v3); yaw = ctx.airliner.pos.yaw; pitch = -.2;}
    else {v3.copy(seatLocal); R.localToWorld(v3); d3.set(seatLocal.x + 1, seatLocal.y, seatLocal.z); R.localToWorld(d3); d3.sub(v3); yaw = Math.atan2(d3.x, d3.z); pitch = Math.asin(Math.max(-1, Math.min(1, d3.y))) - .12;}   // 左舷窗：模型 +X 是飞机左边
    Pp.x = v3.x; Pp.z = v3.z; Pp.y = v3.y - 1.62; Pp.yaw = yaw + F.offY; Pp.pitch = pitch + F.offP; F.lastY = Pp.yaw; F.lastP = Pp.pitch;
  }
  const keyF = e => {if (!F) return;
    if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); if (['taxi_out', 'takeoff', 'circuit', 'seat'].includes(F.phase)) {say('跳到降落', '机长：各位旅客，我们准备下降了'); land(F.gen);}}
    else if (e.code === 'KeyV' && !F.walk) {e.stopImmediatePropagation(); e.preventDefault(); F.view = F.view === 'win' ? 'out' : 'win'; F.offY = F.offP = 0; toast(F.view === 'win' ? '靠窗看' : '机外跟拍', 'V 切换');}
    else if (e.code === 'KeyF' || e.code === 'KeyE') {e.stopImmediatePropagation(); e.preventDefault();}};
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const alive = g => F && F.gen === g;
  function walkTo(pts, dur) {return new Promise(res => {F.walk = {pts, dur, t: 0, res};});}
  function bridgePath(gate) {   // 登机口 → 廊桥直段尽头（和前门同一排）→ 前门
    const d = gate.door, fx = Math.sin(gate.yaw), fz = Math.cos(gate.yaw), k = (d.x - gate.x) * fx + (d.z - gate.z) * fz;
    return [{x: gate.x, z: gate.z, y: gate.y}, {x: gate.x + fx * k, z: gate.z + fz * k, y: d.y}, {x: d.x, z: d.z, y: d.y}];
  }
  async function board() {
    const A = AP(), AL = ctx.airliner, gate = A.gates.find(g => g.bridge && g.door) || A.gates[0]; if (!AL || !gate || !gate.door) {toast('飞机还没到', '稍后再来'); return;}
    S.ticket = 0; S.sec = 0; save(); nav(null); show();
    const g = Date.now(); F = {phase: 'board', gen: g, view: 'win', offY: 0, offP: 0, lastY: null, lastP: null, walk: null, seen: {}, night: mday() >= 1140 || mday() < 330, gate};
    (ctx.onWalk = ctx.onWalk || []).push(hold); addEventListener('keydown', keyF, true);
    if (AL.seg() !== 'park') {AL.rate = 1; AL.play('park', {stand: gate.stand});}
    AL.root.visible = true;
    say('顺着廊桥登机', '登机牌拿好 · 左边靠窗的位子');
    const path = bridgePath(gate); await walkTo(path, 6); if (!alive(g)) return;
    F.walk = null; F.phase = 'seat'; document.body.classList.add('xflight');
    say(pick(TX.cabin && TX.cabin.before) || '欢迎登机，请系好安全带', '靠窗看外面 · V 切机外视角 · Esc 跳到降落'); await wait(5000); if (!alive(g) || F.phase !== 'seat') return;
    say(pick(TX.cabin && TX.cabin.before) || '本班为环岛观光航班', '拖车推出，准备滑行');
    F.phase = 'taxi_out'; AL.rate = 2.5; await AL.play('taxi_out', {stand: gate.stand}); if (!alive(g) || F.phase !== 'taxi_out') return;
    F.phase = 'takeoff'; AL.rate = 1; say(pick(((TX.cabin && TX.cabin.takeoff) || []).filter(t => !/离地/.test(t))) || '飞机正在起飞，请坐好'); F.upSaid = false;
    await AL.play('takeoff'); if (!alive(g) || F.phase !== 'takeoff') return;
    // 自己飞：起飞收尾（450 米、藏起来）那一点接着往前
    const p = AL.pos, R = route(p, p.yaw); AL.root.visible = true;
    F.phase = 'circuit'; F.circuit = {R, s: 0, v: R.L / 210, last: null}; say(pick(TX.cabin && TX.cabin.cruise) || '现在高度八百米', '绕厦门岛一圈');
  }
  async function land(g) {if (!alive(g)) return; const AL = ctx.airliner;
    F.phase = 'land'; F.circuit = null; AL.rate = 1; AL.root.visible = true;
    say(pick(TX.cabin && TX.cabin.landing) || '飞机开始下降，请系好安全带', '23 号跑道进近');
    await AL.play('land'); if (!alive(g)) return;
    F.phase = 'taxi_in'; say(pick(TX.cabin && TX.cabin.landed) || '已经落地', '滑回机位'); AL.rate = 2.5;
    await AL.play('taxi_in', {stand: F.gate.stand}); if (!alive(g)) return;
    AL.rate = 1; F.phase = 'off'; document.body.classList.remove('xflight');
    say('从前门下机', '顺着廊桥回到登机口');
    await walkTo(bridgePath(F.gate).reverse(), 6); if (!alive(g)) return;
    finish(true);
  }
  function finish(done) {const f = F; if (!f) return; F = null;
    ctx.onWalk = (ctx.onWalk || []).filter(h => h !== hold); removeEventListener('keydown', keyF, true); document.body.classList.remove('xflight');
    const P = ctx.__P, gt = f.gate; if (P && gt) {P.x = gt.x; P.z = gt.z; P.y = gt.y; P.yaw = gt.yaw + PI; P.pitch = 0;}
    if (done) {S.flights++; save(); emit('flight_tour', S.flights); if (f.night) emit('flight_night', 1); say('欢迎回到厦门', `观光航班 · 第 ${S.flights} 次`);}
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1);
    if (topT > 0) {topT -= dt; if (topT <= .4) top.style.opacity = '0'; if (topT <= 0) top.style.display = 'none';}
    const wOn = !!F && !F.walk && F.view === 'win' && F.phase !== 'board' && F.phase !== 'off'; if ((win.style.display === 'block') !== wOn) win.style.display = wOn ? 'block' : 'none';
    if (!F) return;
    if (F.walk) {F.walk.t += dt; if (F.walk.t >= F.walk.dur) {const w = F.walk; w.t = w.dur; if (w.res) {const r = w.res; w.res = null; r();}}}
    if (F.phase === 'takeoff' && !F.offSaid && ctx.airliner.pos.y > ctx.places.airport.runway.a.y + 8) {F.offSaid = true; say(pick(((TX.cabin && TX.cabin.takeoff) || []).filter(t => /离地/.test(t))) || '轮子离地了', '', 4);}
    if (F.phase === 'takeoff' && !F.upSaid && ctx.airliner.pos.y > 120) {F.upSaid = true; say(pick(TX.guide && TX.guide.airport) || '我们刚从高崎机场起飞', '高崎机场');}   // 离地爬高了再说「刚起飞」
    const C = F.circuit; if (!C || F.phase !== 'circuit') return;
    // 沿航线飞：位置、机头、俯仰、转弯时压坡度（airliner.js 的 apply 在前面跑过，这里覆盖）
    C.s += C.v * dt; const u = Math.min(1, C.s / C.R.L), R = ctx.airliner.root, c = C.R.curve, p = c.getPointAt(u), t = c.getTangentAt(u);
    const yaw = Math.atan2(t.x, t.z), pitch = Math.asin(Math.max(-1, Math.min(1, t.y)));
    let dyaw = C.last == null ? 0 : yaw - C.last; if (dyaw > PI) dyaw -= TAU; if (dyaw < -PI) dyaw += TAU; C.last = yaw; C.bank = (C.bank || 0) * .9 + Math.max(-.5, Math.min(.5, -dyaw / Math.max(dt, .001) * 2.2)) * .1;
    R.position.copy(p); R.rotation.set(-pitch, yaw, C.bank, 'YXZ'); R.visible = true;
    Object.assign(ctx.airliner.pos, {x: p.x, y: p.y, z: p.z, yaw, pitch});
    for (const [k, [x, z]] of C.R.M) if (!F.seen[k] && Math.hypot(x - p.x, z - p.z) < 1400) {F.seen[k] = true; const L = (TX.guide || {})[k]; if (L) say(pick(L), {haicang_bridge: '海沧大桥', gulangyu: '鼓浪屿', twin_towers: '双子塔', yanwu_bridge: '演武大桥', huandao: '环岛路'}[k] || '', 7); break;}
    if (u >= 1) land(F.gen);
  });
  // airliner.js 每帧把 root 放回它自己记的位置：绕岛那段要在它后面再覆盖一次。onFrame 顺序：airliner 先登记（workshops 加载），这里后登记，所以后跑

  // ---- 走近值机柜台 / 安检口 / 登机口按 F ----
  let near = null;
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || F || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault(); const A = AP(), m = mday();
    if (near.k === 'checkin') {
      if (m < OPEN[0] || m >= OPEN[1]) {toast('观光航班停了', '06:00 – 22:00 起飞'); return;}
      if (S.ticket) {toast('登机牌已经有了', '去安检，再到 1 号登机口'); return;}
      const W = ctx.wallet; if (!W || !W.spend(PRICE, '观光航班机票')) {toast('钱不够', `一张票 ¥${PRICE}，手里只有 ¥${W ? W.money : 0}`); return;}
      S.ticket = 1; S.sec = 0; save(); say(pick(TX.checkin) || '登机牌拿好', `观光航班 ¥${PRICE} · 下一步：安检`);
      const sc = A.security[1] || A.security[0]; nav(sc, '安检', '过了安检去 1 号登机口');
    } else if (near.k === 'security') {
      if (!S.ticket) {toast('先值机', '值机柜台在进门那两排'); return;}
      if (S.sec) {toast('已经过了安检', '去 1 号登机口'); return;}
      S.sec = 1; save(); say('安检通过', '手机、钥匙放篮子里了 · 下一步：1 号登机口', 4);
      const gt = A.gates.find(g => g.bridge) || A.gates[0]; nav(gt, gt.n, '登机口按 F，顺着廊桥上飞机');
    } else if (near.k === 'gate') {
      if (!S.ticket || !S.sec) {toast(S.ticket ? '先过安检' : '先值机买票', S.ticket ? '安检口在大厅中间' : `值机柜台 · 观光航班 ¥${PRICE}`); return;}
      board();
    }
  }, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    look -= dt || 0; if (look > 0) return; look = .2;
    const A = AP(), P = ctx.__P; near = null;
    if (F || !A || !P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (!F) show(); return;}
    const T = A.terminal && A.terminal.center; if (T && Math.hypot(P.x - T.x, P.z - T.z) > 260) {show(); return;}
    const close = (p, r) => p && Math.hypot(P.x - p.x, P.z - p.z) < r && Math.abs(P.y - p.y) < 2;
    if ((A.checkin || []).some(p => close(p, 1.8))) {near = {k: 'checkin'}; show(S.ticket ? '登机牌已经有了' : `买观光航班机票 · ¥${PRICE}`, S.ticket ? '去安检' : '绕厦门岛飞一圈 · 06:00 – 22:00');}
    else if ((A.security || []).some(p => close(p, 2.2))) {near = {k: 'security'}; show('过安检', S.ticket ? (S.sec ? '已经过了' : '把包放上传送带') : '先去值机');}
    else if ((A.gates || []).some(g => g.bridge && close(g, 2.2))) {near = {k: 'gate'}; show('登机 · 观光航班', S.ticket && S.sec ? '顺着廊桥上飞机' : S.ticket ? '先过安检' : '先去值机买票');}
    else show();
  });
  setTimeout(() => {const A = AP(); if (!A || !ctx.spots || !A.checkin || !A.checkin.length) return; const n = '高崎机场 · 值机柜台', c = A.checkin[0];
    if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '观光航班 · 值机买票、安检、登机', x: c.x, z: c.z, yaw: c.yaw});}, 5000);
  return ctx.flight = {busy, state: () => ({ticket: S.ticket, sec: S.sec, flights: S.flights, phase: F && F.phase})};
}
