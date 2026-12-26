// 网约车「鹭约车」：开车时上线接单 → 开去接乘客 → 按导航送到 → 结算（车费 + 小费，看乘车体验）
// 另外管着：钱包（存在本机浏览器里）、游戏时间（现实 1 秒 = 游戏 1 分钟）
// 路线在车道网上算（和车流用的同一张网：车道首尾 9 米内相接，不掉头），A* 按长度
import {makeToy} from './toy.js?v=1012';
export function makeRide(ctx) {
  const {THREE, scene, ground} = ctx;
  const ST = ctx.street.ST, drive = ctx.drive;

  // ---------------- 钱包、时间 ----------------
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}},
    set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};
  // 无限金钱（用户 12-01 要求，测试用，以后再关）：默认开，存 xm.infMoney；网址 ?money=normal 临时关。开着时花钱不扣，挣的钱照常记
  const INFM_URL_OFF = /[?&]money=normal\b/.test(location.search);
  const infMoney = () => {if (INFM_URL_OFF) return false; try {return localStorage.getItem('xm.infMoney') !== 'false';} catch (e) {return true;}};
  addEventListener('xm-infmoney', () => renderHud());
  const G = {money: store.get('money', 200), min: (v => typeof v === 'number' && isFinite(v) ? v : 8 * 60)(store.get('clock', 8 * 60)),   // 玩法设计 12-06：存档里的时钟坏成 null / NaN（以前跳时间传了空值）就从早上 8 点重来
    today: {trips: 0, earn: 0}, online: false};
  const fmtT = m => {m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');};
  const rush = m => {const h = (m % 1440) / 60; return (h >= 7.5 && h < 9.5) || (h >= 17 && h < 19.5);};

  // ---------------- 界面 ----------------
  const css = document.createElement('style');
  css.textContent = `
#hudw{position:fixed;right:14px;top:254px;z-index:6;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
#hudw .w{display:flex;align-items:center;gap:14px;padding:8px 14px}
#hudw .m{font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}
#hudw .t{display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}
#hudw .t b{font-size:16px;font-variant-numeric:tabular-nums}#hudw .t span{font-size:11px;color:var(--dim)}
#hudw .on{font-size:12px;padding:4px 10px;color:#8fd6b0;display:none}
#rcard{position:fixed;right:14px;top:340px;width:272px;z-index:6;padding:14px 16px;display:none;flex-direction:column;gap:8px;border-color:rgba(255,255,255,.24)}
#rcard .h{display:flex;justify-content:space-between;font-size:12px;color:var(--dim)}#rcard .h b{color:#ffb35c;font-weight:600}
#rcard .tt{font-size:16px;font-weight:700;line-height:1.45}
#rcard .row{display:flex;justify-content:space-between;align-items:baseline;font-size:13px;color:var(--dim)}
#rcard .big{font-size:22px;font-weight:800;color:#ffb35c}
#rcard .bar{height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}#rcard .bar i{display:block;height:100%;background:#8fd6b0}
#rcard .btns{display:flex;gap:8px}#rcard button{flex:1;font:inherit;font-size:14px;height:40px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:transparent;color:var(--ink);cursor:pointer}
#rcard button.p{background:#ffb35c;border-color:#ffb35c;color:#1a1208;font-weight:800}
#rcard .ev{font-size:12px;color:#ffb3a8;min-height:0}
#rnav{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:6;padding:8px 18px;display:none;align-items:center;gap:12px}
#rnav svg{flex-shrink:0}#rnav .a{font-size:20px;font-weight:800}#rnav .b{font-size:12px;color:var(--dim)}
#rprompt{position:fixed;left:50%;top:62%;transform:translateX(-50%);z-index:6;padding:9px 16px;display:none;align-items:center;gap:12px;font-size:15px;font-weight:700}
#rprompt kbd{width:28px;height:28px;border-radius:7px;background:var(--ink);color:#0b1220;font-family:inherit;font-weight:800;display:flex;align-items:center;justify-content:center}
#rphone{position:fixed;right:260px;bottom:76px;width:300px;z-index:8;padding:18px;display:none;flex-direction:column;gap:12px;border-radius:22px;background:rgba(10,16,28,.86)}
#rphone .hd{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:800}#rphone .hd i{width:30px;height:30px;border-radius:9px;background:#ffb35c;display:block}
#rphone .st{display:grid;grid-template-columns:1fr 1fr;gap:8px}#rphone .st div{background:rgba(255,255,255,.07);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--dim)}
#rphone .st b{font-size:18px;color:var(--ink)}
#rphone p{font-size:13px;line-height:1.7;color:var(--dim);margin:0}
#rphone button{font:inherit;font-size:16px;font-weight:800;height:48px;border-radius:12px;border:0;background:#ffb35c;color:#1a1208;cursor:pointer}
#rphone button.off{background:rgba(255,255,255,.1);color:var(--ink);font-weight:600}
#rphone .x{font-size:12px;color:var(--dim);text-align:center}`;
  document.head.appendChild(css);
  const el = (h) => {const d = document.createElement('div'); d.innerHTML = h.trim(); const n = d.firstChild; document.body.appendChild(n); return n;};
  const hud = el(`<div id="hudw"><div class="panel w"><span class="m">¥ 0</span><span style="width:1px;height:24px;background:rgba(255,255,255,.18)"></span><span class="t"><b>08:00</b><span>—</span></span></div><div class="panel on">● 鹭约车 在线</div></div>`);
  const card = el(`<div id="rcard" class="panel"></div>`);
  const navEl = el(`<div id="rnav" class="panel"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ffb35c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></svg><div><div class="a"></div><div class="b"></div></div></div>`);
  const prompt = el(`<div id="rprompt" class="panel"><kbd>F</kbd><span></span></div>`);
  const phone = el(`<div id="rphone" class="panel"><div class="hd"><i></i>鹭约车 · 司机</div><div class="st"><div>今天接单<b class="n">0</b></div><div>今天收入<b class="e">¥0</b></div></div><p class="tip"></p><button class="go"></button><div class="x">Tab 收起手机</div></div>`);
  phone.querySelector('.go').addEventListener('click', () => setOnline(!G.online));

  const {LN,findRoute,nearestLane,streetStops}=rideGraph(ctx,ST,drive);

  // ---------------- 3D：路面上的导航带、光柱、乘客 ----------------
  const ribbonM = new THREE.MeshBasicMaterial({color: '#ff9a2e', transparent: true, opacity: .55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4});
  const ribbon = new THREE.Mesh(new THREE.BufferGeometry(), ribbonM); ribbon.frustumCulled = false; ribbon.renderOrder = 2; scene.add(ribbon);
  const beamG = new THREE.CylinderGeometry(1.4, 1.4, 60, 16, 1, true); beamG.translate(0, 30, 0);
  const beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({color: '#8fd6b0', transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide})); beam.visible = false; scene.add(beam);
  // 乘客：玩具风 Q 版小人（宣传图），招手
  const TOY = makeToy(THREE);
  const paxCols = ['#4f86e0', '#e2554a', '#3fb07a', '#f2b632', '#9a6ad6', '#f08ab0', '#5cc8d8'];
  const hairCols = ['#4a3428', '#2b211c', '#6b4a32', '#3a2c26'];
  const newPerson = () => {const g = TOY.chibi({shirt: paxCols[Math.floor(Math.random() * paxCols.length)], hair: hairCols[Math.floor(Math.random() * hairCols.length)], collar: Math.random() < .5, pants: Math.random() < .5 ? '#3a3f47' : '#5a6f8f'}); g.userData.arm = g.userData.arms[0]; g.userData.arm.rotation.z = -2.5; return g;};
  let pax = newPerson();
  pax.visible = false; scene.add(pax);
  const swapPax = (g) => {scene.remove(pax); pax = g; if (!g.parent) scene.add(g);};
  function setBeam(x, z, col) {beam.position.set(x, ground(x, z), z); beam.material.color.set(col); beam.visible = true;}
  function buildRibbon(pts, from) {
    const pos = []; let acc = 0;
    for (let k = Math.max(0, from); k + 1 < pts.length && acc < 420; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az); if (L < .05) continue; acc += L;
      const nx = -(bz - az) / L * .7, nz = (bx - ax) / L * .7, ya = (pts[k][2]??ground(ax, az)) + .12, yb = (pts[k+1][2]??ground(bx, bz)) + .12;
      pos.push(ax + nx, ya, az + nz, bx + nx, yb, bz + nz, bx - nx, yb, bz - nz, ax + nx, ya, az + nz, bx - nx, yb, bz - nz, ax - nx, ya, az - nz);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    ribbon.geometry.dispose(); ribbon.geometry = g;
  }

  // ---------------- 订单 ----------------
  const R = {st: 'idle', offer: null, job: null, nav: null, prog: 0, offerT: 0, nextT: 6, rating: 5, events: [], lastV: 0, brakeCd: 0, hits0: 0, speedT: 0, offT: 0, boardT: 0};
  const spots = () => (ctx.spots || []).filter(s => s.name && ground(s.tx ?? s.x, s.tz ?? s.z) > .3);
  function where(x, z) {return ctx.whereAmI ? ctx.whereAmI(x, z).split(' · ')[0] : '路边';}
  function makeOffer() {for (const o of offerGen(14)) if (o) return o; return null;}
  // 分帧找单：每次 next() 只试一个候选（两次寻路），不让画面卡住
  function* offerGen(maxTry) {
    const S = drive.S;
    for (let tries = 0; tries < maxTry; tries++) {
      yield null;
      const a = Math.random() * 6.283, d = 250 + Math.random() * 600, px = S.x + Math.sin(a) * d, pz = S.z + Math.cos(a) * d;
      const pl = nearestLane(px, pz, undefined, 80); if (!pl) continue;
      const [qx, qz] = LN[pl.i].p[pl.k]; if (ground(qx, qz) < .3) continue;
      const r1 = findRoute(S.x, S.z, S.yaw, qx, qz); if (!r1 || r1.len > 2200) continue;
      const cand = spots().filter(s => {const dd = Math.hypot((s.tx ?? s.x) - qx, (s.tz ?? s.z) - qz); return dd > 1000 && dd < 5000;});
      if (!cand.length) continue;
      const sp = cand[Math.floor(Math.random() * cand.length)], sx = sp.tx ?? sp.x, sz = sp.tz ?? sp.z;
      const ln = LN[pl.i], k2 = Math.min(pl.k + 1, ln.p.length - 1), k1 = k2 - 1, dx = ln.p[k2][0] - ln.p[k1][0], dz = ln.p[k2][1] - ln.p[k1][1], dl = Math.hypot(dx, dz) || 1;
      const r2 = findRoute(qx, qz, Math.atan2(dx, dz), sx, sz); if (!r2) continue;
      const km = r2.len / 1000, fare = Math.round(10 + 2.5 * km);
      yield {kind: 'taxi', pick: [qx, qz], side: curbPoint(qx, qz, dx, dz), pickName: where(qx, qz), dest: r2.end, destName: sp.name, toPick: r1.len, km, fare, mins: Math.max(2, Math.round(r2.len / 9 / 60))};
      return;
    }
  }
  // ---- 外卖单：附近一家店取餐（街边店面点），送到 0.4~1.8 公里外的顾客那儿；店名不知道，只写品类 ----
  const FOODK = ['沙茶面馆', '奶茶店', '烧烤店', '海鲜排档', '粥铺', '炸鸡店', '花生汤店', '面线糊店', '便当店', '水果店'];
  function* foodGen(maxTry) {
    const S = drive.S, SH = ST.shops || [];
    if (!SH.length) return;
    for (let tries = 0; tries < maxTry; tries++) {
      yield null;
      let shop = null;
      for (let q = 0; q < 300 && !shop; q++) {const c = SH[Math.floor(Math.random() * SH.length)], d = Math.hypot(c[0] - S.x, c[1] - S.z); if (d > 120 && d < 700) shop = c;}
      if (!shop) continue;
      const pl = nearestLane(shop[0], shop[1], undefined, 40); if (!pl) continue;
      const [qx, qz] = LN[pl.i].p[pl.k];
      const r1 = findRoute(S.x, S.z, S.yaw, qx, qz); if (!r1 || r1.len > 1600) continue;
      const a = Math.random() * 6.283, dd = 400 + Math.random() * 1400, cl = nearestLane(qx + Math.sin(a) * dd, qz + Math.cos(a) * dd, undefined, 80); if (!cl) continue;
      const [cx, cz] = LN[cl.i].p[cl.k]; if (ground(cx, cz) < .3) continue;
      const ln = LN[pl.i], k2 = Math.min(pl.k + 1, ln.p.length - 1), k1 = k2 - 1, dx = ln.p[k2][0] - ln.p[k1][0], dz = ln.p[k2][1] - ln.p[k1][1];
      const r2 = findRoute(qx, qz, Math.atan2(dx, dz), cx, cz); if (!r2 || r2.len < 300) continue;
      const km = r2.len / 1000;
      yield {kind: 'food', pick: [qx, qz], shopPos: shop, pickName: FOODK[Math.floor(Math.random() * FOODK.length)] + ' · ' + where(shop[0], shop[1]), dest: r2.end, destName: '顾客 · ' + where(cx, cz),
        toPick: r1.len, km, fare: Math.round(5 + 1.6 * km), mins: Math.max(2, Math.round(r2.len / 6.5 / 60)), limit: Math.round(r2.len / 6.5 * 1.45 + 45)};
      return;
    }
  }
  const isBike = () => drive.vehicle === 'bike';
  function setOnline(on) {
    G.online = on; R.nextT = 4 + Math.random() * 6;
    if (!on && (R.st === 'offer')) R.st = 'idle';
    if (!on && (R.st === 'pickup' || R.st === 'trip')) {cancel('下线了，订单已取消'); }
    const app = isBike() ? '外卖' : '鹭约车';
    ctx.toast && ctx.toast(on ? app + ' 已上线' : app + ' 已下线', on ? (isBike() ? '骑着车转，附近店里出餐会推单' : '开车转转，附近的单子会推过来') : '');
    renderPhone(); renderHud();
  }
  function cancel(msg) {R.st = 'idle'; R.job = null; ctx.nav = null; beam.visible = false; pax.visible = false; ribbon.visible = false; navEl.style.display = 'none'; card.style.display = 'none'; prompt.style.display = 'none'; if (msg) ctx.toast && ctx.toast(msg, '');}
  function startNav(tx, tz, col) {
    const S = drive.S, r = findRoute(S.x, S.z, S.yaw, tx, tz);
    if (!r) {R.nav = null; ctx.nav = null; return false;}
    R.nav = r; R.prog = 0; R.navT = 0; ctx.nav = {route: r.pts, endColor: col}; ribbon.visible = true; buildRibbon(r.pts, 0);
    return true;
  }
  function accept() {
    if (R.st !== 'offer' || !R.offer) return;
    R.job = R.offer; R.offer = null; R.st = 'pickup';
    if (R.job.kind === 'food') {setBeam(R.job.pick[0], R.job.pick[1], '#ffb35c'); startNav(R.job.pick[0], R.job.pick[1], '#e0882a'); return;}
    pax.visible = true; pax.position.set(R.job.side[0], ground(R.job.side[0], R.job.side[1]), R.job.side[1]);
    swapPax(newPerson()); pax.visible = true; pax.position.set(R.job.side[0], ground(R.job.side[0], R.job.side[1]), R.job.side[1]);
    setBeam(R.job.pick[0], R.job.pick[1], '#8fd6b0');
    startNav(R.job.pick[0], R.job.pick[1], '#2e8a6a');
  }
  function decline() {if (R.st === 'offer') {R.st = 'idle'; R.offer = null; R.nextT = 8 + Math.random() * 10; card.style.display = 'none';}}
  function board() {
    R.st = 'boarding'; R.boardT = R.job.kind === 'food' ? 1.4 : 1.6; R.boardFrom = [pax.position.x, pax.position.z]; if (pax.userData.arm) pax.userData.arm.rotation.z = -.18;
  }
  function startTrip() {
    pax.visible = false; R.st = 'trip'; R.rating = 5; R.events = []; R.hits0 = drive.S.hits || 0; R.t0 = G.min; R.speedT = 0; R.food = 100; R.tLeft = R.job.limit || 0;
    setBeam(R.job.dest[0], R.job.dest[1], '#ff6a4a');
    if (!startNav(R.job.dest[0], R.job.dest[1], '#d8322c')) {cancel('找不到去目的地的路，订单取消'); return;}
    if (R.job.kind === 'food') ctx.toast && ctx.toast('取到餐了', `送到 ${R.job.destName} · 限时 ${Math.floor(R.tLeft / 60)} 分 ${R.tLeft % 60} 秒`);
    else ctx.toast && ctx.toast('乘客上车了', '去 ' + R.job.destName);
  }
  function finish() {
    if (R.job.kind === 'food') return finishFood();
    const j = R.job, rt = Math.max(1, Math.round(R.rating * 10) / 10);
    const tip = rt >= 4.8 ? Math.round(j.fare * .2) : rt >= 4.5 ? Math.round(j.fare * .1) : 0;
    const got = Math.round((j.fare + tip) * (ctx.fareMul ? ctx.fareMul() : 1));   // 出租车车费 +30%（车库）
    G.money += got; G.today.trips++; G.today.earn += got; store.set('money', G.money);
    ctx.wallet.note && ctx.wallet.note(got, '网约车 · ' + j.destName); ctx.emit && ctx.emit('taxi_done');
    R.st = 'done'; R.doneT = 7; R.result = {got, fare: j.fare, tip, rt, dest: j.destName};
    ctx.nav = null; beam.visible = false; ribbon.visible = false; navEl.style.display = 'none'; prompt.style.display = 'none';
    ctx.toast && ctx.toast('+¥' + got, `送达 ${j.destName} · ${rt.toFixed(1)} 星`);
    R.nextT = 10 + Math.random() * 10; renderPhone();
  }
  function finishFood() {
    const j = R.job, late = R.tLeft < 0, bad = R.food < 60;
    const bonus = late ? -Math.round(j.fare * .3) : 3, dmg = bad ? -Math.round(j.fare * .3) : 0, got = Math.max(1, Math.round((j.fare + bonus + dmg) * (ctx.foodMul ? ctx.foodMul() : 1)));
    G.money += got; G.today.trips++; G.today.earn += got; store.set('money', G.money);
    ctx.wallet.note && ctx.wallet.note(got, '外卖 · ' + j.destName); ctx.emit && ctx.emit('food_done');
    R.st = 'done'; R.doneT = 7; R.result = {kind: 'food', got, fare: j.fare, bonus, dmg, late, food: R.food, dest: j.destName};
    ctx.nav = null; beam.visible = false; ribbon.visible = false; navEl.style.display = 'none'; prompt.style.display = 'none';
    ctx.toast && ctx.toast('+¥' + got, late ? '超时送达' : '准时送达 · 准时奖 ¥3');
    R.nextT = 6 + Math.random() * 8; renderPhone();
  }
  const evt = (t, d) => {R.rating = Math.max(1, R.rating - d); R.events.unshift(t); R.events.length = Math.min(R.events.length, 2); R.evT = 3;};

  // ---------------- 路边招手打车的人：开车时前后几百米路边站着 3 个，停到旁边按 F 直接接（不用上线） ----------------
  const hails = [];
  // 人行道上的点（行人路线），用来把招手的人、等车的乘客放到路边人行道上，而不是车道里
  const PDG = new Map();
  for (const pp of ST.peds || []) for (const [x, z] of pp.p) {const k = Math.floor(x / 16) * 100003 + Math.floor(z / 16); let a = PDG.get(k); if (!a) PDG.set(k, a = []); a.push(x, z);}
  function curbPoint(qx, qz, dx, dz) {          // 车道点 + 行车方向 → 右手边 2~18 米内最近的人行道点；没有就退回往右 4.2 米
    const dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl; let best = null, bd = 1e9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {const l = PDG.get((Math.floor(qx / 16) + a) * 100003 + (Math.floor(qz / 16) + b)); if (!l) continue;
      for (let i = 0; i < l.length; i += 2) {const ex = l[i] - qx, ez = l[i + 1] - qz, side = ux * ez - uz * ex, along = ex * ux + ez * uz, d = Math.hypot(ex, ez);
        if (side < 2 || d > 18 || Math.abs(along) > 8) continue; if (d < bd) {bd = d; best = [l[i], l[i + 1]];}}}
    return best || [qx - uz * 4.2, qz + ux * 4.2];
  }
  const bubT = (() => {const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
    g.fillStyle = '#ffb35c'; g.beginPath(); g.roundRect(6, 6, 244, 64, 18); g.fill(); g.beginPath(); g.moveTo(112, 68); g.lineTo(128, 90); g.lineTo(144, 68); g.fill();
    g.fillStyle = '#1a1208'; g.font = 'bold 40px "Microsoft YaHei","PingFang SC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('招手打车', 128, 39);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;})();
  function newHailer(S) {
    for (let q = 0; q < 6; q++) {
      const a = Math.random() * 6.283, d = 70 + Math.random() * 220, nl = nearestLane(S.x + Math.sin(a) * d, S.z + Math.cos(a) * d, undefined, 50); if (!nl) continue;
      const ln = LN[nl.i], [qx, qz] = ln.p[nl.k]; if (ground(qx, qz) < .3) continue;
      if (hails.some(h => Math.hypot(h.px - qx, h.pz - qz) < 60)) continue;
      const k2 = Math.min(nl.k + 1, ln.p.length - 1), k1 = k2 - 1, dx = ln.p[k2][0] - ln.p[k1][0], dz = ln.p[k2][1] - ln.p[k1][1], dl = Math.hypot(dx, dz) || 1;
      const [sx, sz] = curbPoint(qx, qz, dx, dz);
      if (ctx.blocked && ctx.blocked(sx, sz, ground(sx, sz))) continue;
      const g = newPerson();
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({map: bubT, depthTest: false, transparent: true})); bub.scale.set(2.4, .9, 1); bub.position.y = 2.6; bub.renderOrder = 5; g.add(bub);
      g.position.set(sx, ground(sx, sz), sz); g.rotation.y = Math.atan2(-(sx - qx), -(sz - qz)); g.visible = true; scene.add(g);
      hails.push({px: qx, pz: qz, sx, sz, dir: [dx / dl, dz / dl], g, arm: g.userData.arm, bub, t: Math.random() * 6});
      return;
    }
  }
  function dropHail(h) {scene.remove(h.g); hails.splice(hails.indexOf(h), 1);}
  let hailT = 0;
  function hailStep(dt, S, carOn) {
    for (const h of hails) {h.t += dt; h.arm.rotation.z = -2.5 + Math.sin(h.t * 6) * .4; h.g.visible = carOn;}
    hailT -= dt; if (hailT > 0) return null;
    hailT = 1;
    for (const h of [...hails]) if (Math.hypot(h.sx - S.x, h.sz - S.z) > 420) dropHail(h);
    if (carOn && R.st === 'idle' && hails.length < (ctx.hailMax ? ctx.hailMax() : 3)) newHailer(S);
    return null;
  }
  function nearHail(S) {let b = null, bd = 1e9; for (const h of hails) {const d = Math.min(Math.hypot(h.sx - S.x, h.sz - S.z) - 2, Math.hypot(h.px - S.x, h.pz - S.z)); if (d < 10 && d < bd) {bd = d; b = h;}} return b;}
  function takeHail(h) {
    const cand = spots().filter(s => {const dd = Math.hypot(s.x - h.px, s.z - h.pz); return dd > 800 && dd < 5000;});
    for (let q = 0; q < 6 && cand.length; q++) {
      const sp = cand[Math.floor(Math.random() * cand.length)], r2 = findRoute(h.px, h.pz, Math.atan2(h.dir[0], h.dir[1]), sp.x, sp.z); if (!r2) continue;
      const km = r2.len / 1000;
      R.job = {kind: 'taxi', pick: [h.px, h.pz], side: [h.sx, h.sz], pickName: where(h.px, h.pz), dest: r2.end, destName: sp.name, toPick: 0, km, fare: Math.round(10 + 2.5 * km), mins: Math.max(2, Math.round(r2.len / 9 / 60))};
      h.g.remove(h.bub); hails.splice(hails.indexOf(h), 1); swapPax(h.g); pax.visible = true;
      R.offer = null; R.gen = null; board();
      ctx.toast && ctx.toast('乘客：去' + sp.name, `${km.toFixed(1)} 公里 · 约 ¥${R.job.fare}`);
      return true;
    }
    ctx.toast && ctx.toast('乘客摆摆手', '他要去的地方开不过去'); dropHail(h); return false;
  }

  // ---------------- 导航：沿路线的进度、转弯提示、偏离重算 ----------------
  const ICON = {s: '<path d="M12 20V5"></path><path d="M6 11l6-6 6 6"></path>', r: '<path d="M7 20V11a3 3 0 0 1 3-3h7"></path><path d="M14 4l4 4-4 4"></path>', l: '<path d="M17 20V11a3 3 0 0 0-3-3H7"></path><path d="M10 4 6 8l4 4"></path>', u: '<path d="M8 20V9a4 4 0 0 1 8 0v4"></path><path d="M12 10l4 4 4-4"></path>', f: '<circle cx="12" cy="10" r="3"></circle><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"></path>'};
  function navStep(dt) {
    const N = R.nav; if (!N) return null;
    const S = drive.S, P = N.pts;
    // 进度：在当前点前后一段里找最近的线段
    let best = 1e9, bk = R.prog;
    for (let k = Math.max(0, R.prog - 3); k < Math.min(P.length - 1, R.prog + 40); k++) {
      const [ax, az] = P[k], [bx, bz] = P[k + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((S.x - ax) * dx + (S.z - az) * dz) / L2));
      const d = Math.hypot(ax + dx * t - S.x, az + dz * t - S.z); if (d < best) {best = d; bk = k;}
    }
    if (bk !== R.prog) {R.prog = bk; R.ribT = 0;}
    R.ribT = (R.ribT || 0) - dt; if (R.ribT < 0) {R.ribT = .5; buildRibbon(P, R.prog);}
    // 偏离 30 米以上超过 2 秒：重算
    R.offT = best > 30 ? R.offT + dt : 0;
    if (R.offT > 2) {R.offT = 0; const e = N.end; const col = ctx.nav && ctx.nav.endColor; if (startNav(e[0], e[1], col)) ctx.toast && ctx.toast('已重新规划路线', '');}
    // 剩余距离
    let rem = 0; {const [bx, bz] = P[Math.min(R.prog + 1, P.length - 1)]; rem = Math.hypot(bx - S.x, bz - S.z); for (let k = R.prog + 1; k + 1 < P.length; k++) rem += Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]);}
    // 下一个转弯：往前找方向变化 > 35° 的地方
    let turn = 's', tdist = rem, acc = Math.hypot(P[Math.min(R.prog + 1, P.length - 1)][0] - S.x, P[Math.min(R.prog + 1, P.length - 1)][1] - S.z);
    for (let k = R.prog + 1; k + 1 < P.length && acc < 1500; k++) {
      const [ax, az] = P[k - 1], [bx, bz] = P[k], k2 = Math.min(P.length - 1, k + 3), [cx, cz] = P[k2];
      const d1x = bx - ax, d1z = bz - az, d2x = cx - bx, d2z = cz - bz, l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z);
      if (l1 > .5 && l2 > 4) {const c = (d1x * d2x + d1z * d2z) / (l1 * l2), cr = d1x * d2z - d1z * d2x;
        if (c < .82) {turn = c < -.6 ? 'u' : cr > 0 ? 'r' : 'l'; tdist = acc; break;}}
      acc += Math.hypot(P[k + 1][0] - bx, P[k + 1][1] - bz);
    }
    return {rem, turn, tdist, off: best};
  }
  const mtxt = m => m >= 1000 ? (m / 1000).toFixed(1) + ' 公里' : Math.max(10, Math.round(m / 10) * 10) + ' 米';

  // ---------------- 每帧 ----------------
  let hudT = 0;
  function renderHud() {
    hud.querySelector('.m').textContent = infMoney() ? '¥ ∞' : '¥ ' + G.money.toLocaleString('zh-CN');
    hud.querySelector('.t b').textContent = fmtT(G.min);
    hud.querySelector('.t span').textContent = rush(G.min) ? '高峰 · 单子多' : (G.min % 1440) / 60 < 6 || (G.min % 1440) / 60 >= 22 ? '深夜' : '平峰';
    hud.querySelector('.on').style.display = G.online ? 'block' : 'none'; hud.querySelector('.on').textContent = '● ' + (isBike() ? '外卖' : '鹭约车') + ' 在线';
  }
  function renderPhone() {
    phone.querySelector('.n').textContent = G.today.trips; phone.querySelector('.e').textContent = '¥' + G.today.earn;
    const b = phone.querySelector('.go'); b.textContent = G.online ? '下线' : '上线接单'; b.className = 'go' + (G.online ? ' off' : '');
    phone.querySelector('.hd').lastChild.textContent = isBike() ? '外卖 · 骑手' : '鹭约车 · 司机';
    phone.querySelector('.tip').textContent = isBike()
      ? (G.online ? '在线中。骑着车转，附近店里出餐会推单，按 E 抢单。午饭、晚饭时间单子多。' : '骑电动车时（按 4）上线接外卖单：到店取餐，限时送到顾客那儿，摔车会洒餐。')
      : (G.online ? '在线中。开着车转，附近有人叫车会弹出订单，按 E 接单。路边招手的人也可以直接停车接。' : '开车时（按 3）上线，附近乘客的单子会推过来。不上线也能接路边招手的乘客。');
  }
  const tfmt = t => (t < 0 ? '超时 ' : '') + Math.floor(Math.abs(t) / 60) + ':' + String(Math.floor(Math.abs(t) % 60)).padStart(2, '0');
  function foodCard() {
    if (R.st === 'offer') {const o = R.offer;
      return `<div class="h"><b>外卖新单 · 店离你 ${mtxt(o.toPick)}</b><span>${Math.ceil(R.offerT)} 秒</span></div>
<div class="tt">${o.pickName} → ${o.destName}</div><div class="row"><span>${o.km.toFixed(1)} 公里 · 限时 ${tfmt(o.limit)}</span><span class="big">¥${o.fare}</span></div>
<div class="btns"><button class="d">不接 Q</button><button class="p a">抢单 E</button></div>`;}
    if (R.st === 'pickup' || R.st === 'boarding') return `<div class="h"><b>去取餐</b><span>外卖</span></div><div class="tt">${R.job.pickName}</div><div class="row"><span>店门口立着橙色光柱</span></div><div class="btns"><button class="c">取消订单</button></div>`;
    if (R.st === 'trip') {const pct = R.food;
      return `<div class="h"><b>送餐中</b><span style="color:${R.tLeft < 60 ? '#ff8a7a' : 'inherit'}">${tfmt(R.tLeft)}</span></div><div class="tt">${R.job.destName}</div>
<div class="row"><span>剩 ${mtxt(R.rem || 0)}</span><span class="big">¥${R.job.fare}</span></div>
<div class="row" style="font-size:12px"><span>餐品完好</span><span>${R.food}%</span></div><div class="bar"><i style="width:${pct}%"></i></div>
<div class="ev">${R.evT > 0 ? R.events.join(' · ') : ''}</div>`;}
    if (R.st === 'done') {const r = R.result;
      return `<div class="h"><b>送达 · ${r.dest}</b><span>${r.late ? '超时' : '准时'}</span></div><div class="row"><span>配送费 ¥${r.fare}${r.bonus > 0 ? ' · 准时奖 ¥' + r.bonus : ' · 超时扣 ¥' + (-r.bonus)}${r.dmg ? ' · 餐洒了扣 ¥' + (-r.dmg) : ''}</span><span class="big">+¥${r.got}</span></div>
<div class="row"><span>${!r.late && r.food >= 60 ? '「好快，谢谢小哥」' : r.late ? '「怎么这么慢」' : '「汤洒了……」'}</span></div>`;}
    return '';
  }
  function cardHtml() {
    if ((R.st === 'offer' && R.offer && R.offer.kind === 'food') || (R.job && R.job.kind === 'food' && R.st !== 'offer' && R.st !== 'idle' && R.st !== 'done') || (R.st === 'done' && R.result && R.result.kind === 'food')) return foodCard();
    if (R.st === 'offer') {const o = R.offer;
      return `<div class="h"><b>新订单 · 距你 ${mtxt(o.toPick)}</b><span>${Math.ceil(R.offerT)} 秒</span></div>
<div class="tt">${o.pickName} → ${o.destName}</div><div class="row"><span>${o.km.toFixed(1)} 公里 · 约 ${o.mins} 分钟</span><span class="big">约 ¥${o.fare}</span></div>
<div class="btns"><button class="d">不接 Q</button><button class="p a">接单 E</button></div>`;}
    if (R.st === 'pickup' || R.st === 'boarding') {const o = R.job;
      return `<div class="h"><b>去接乘客</b><span>鹭约车</span></div><div class="tt">${o.pickName}</div><div class="row"><span>乘客在路边招手（绿色光柱）</span></div><div class="btns"><button class="c">取消订单</button></div>`;}
    if (R.st === 'trip') {const o = R.job, pct = Math.round((R.rating - 1) / 4 * 100);
      return `<div class="h"><b>载客中</b><span>鹭约车</span></div><div class="tt">去 ${o.destName}</div>
<div class="row"><span>剩 ${mtxt(R.rem || 0)}</span><span class="big">¥${o.fare}</span></div>
<div class="row" style="font-size:12px"><span>乘车体验</span><span>${R.rating.toFixed(1)} 星</span></div><div class="bar"><i style="width:${pct}%"></i></div>
<div class="ev">${R.evT > 0 ? R.events.join(' · ') : ''}</div>`;}
    if (R.st === 'done') {const r = R.result;
      return `<div class="h"><b>送达 · ${r.dest}</b><span>${r.rt.toFixed(1)} 星</span></div><div class="row"><span>车费 ¥${r.fare}${r.tip ? ' · 小费 ¥' + r.tip : ''}</span><span class="big">+¥${r.got}</span></div>
<div class="row"><span>${r.rt >= 4.8 ? '「开得很稳，谢谢师傅」' : r.rt >= 4 ? '「还行」' : '「下次开慢点」'}</span></div>`;}
    return '';
  }
  card.addEventListener('click', e => {const t = e.target; if (t.classList.contains('a')) accept(); else if (t.classList.contains('d')) decline(); else if (t.classList.contains('c')) cancel('订单已取消');});
  let cardT = 0, lastHtml = '';
  function update(dt) {
    // 时间
    {const k = ctx.timeScale ? ctx.timeScale() : 1, m = G.min + dt * (ctx.taxi?.busy && k !== 0 ? 1 / 60 : isFinite(k) ? k : 1); if (isFinite(m)) {G.min = m; G.lastGood = m;} else G.min = isFinite(G.lastGood) ? G.lastGood : 8 * 60;}   // 时钟坏了就退回上一个好的值，不让 NaN 存进档
    G.clockSave = (G.clockSave || 0) + dt; if (G.clockSave > 10) {G.clockSave = 0; store.set('clock', G.min);}
    hudT -= dt; if (hudT < 0) {hudT = .5; renderHud();}
    const mode = ctx.getMode ? ctx.getMode() : 'fly', S = drive.S, driving = mode === 'drive' && S.on;
    // 来单
    if (G.online && driving && R.st === 'idle') {
      if (R.gen) {const r = R.gen.next(); if (r.done) {R.gen = null; R.nextT = 5;} else if (r.value) {R.gen = null; R.offer = r.value; R.st = 'offer'; R.offerT = 15;}}
      else {const h = (G.min % 1440) / 60, meal = (h >= 11 && h < 13.5) || (h >= 17 && h < 20.5); R.nextT -= dt * (isBike() ? (meal ? 2 : 1.2) : (rush(G.min) ? 1.8 : 1)); if (R.nextT < 0) R.gen = isBike() ? foodGen(14) : offerGen(14);}
    } else R.gen = null;
    if (R.st === 'offer') {R.offerT -= dt; if (R.offerT < 0) decline();}
    if (R.st === 'done') {R.doneT -= dt; if (R.doneT < 0) R.st = 'idle';}
    // 路边招手的人（只在开小汽车、手上没单时）
    const carOn = driving && !isBike();
    hailStep(dt, S, carOn);
    R.hailF = null;
    if (carOn && (R.st === 'idle' || R.st === 'offer')) {const h = nearHail(S); if (h) {R.hailF = Math.abs(S.v) < 1.5 ? h : 'slow'; prompt.style.display = 'flex'; prompt.querySelector('span').textContent = R.hailF === 'slow' ? '停稳了接乘客' : '接这位乘客';}}
    // 导航
    let nv = null;
    if ((R.st === 'pickup' || R.st === 'trip') && driving) nv = navStep(dt);
    if (nv) {
      R.rem = nv.rem;
      const near = R.st === 'pickup' ? Math.hypot(S.x - R.job.pick[0], S.z - R.job.pick[1]) : Math.hypot(S.x - R.job.dest[0], S.z - R.job.dest[1]);
      const arrive = near < 25;
      navEl.style.display = 'flex';
      const ic = arrive ? 'f' : nv.turn === 's' || nv.tdist > 900 ? 's' : nv.turn;
      navEl.querySelector('svg').innerHTML = ICON[ic];
      const fd = R.job.kind === 'food';
      navEl.querySelector('.a').textContent = arrive ? (R.st === 'pickup' ? (fd ? '到店了，停车取餐' : '到上车点了，靠边停') : '快到了，靠边停') : ic === 's' ? `直行 ${mtxt(nv.tdist)}` : `${mtxt(nv.tdist)} 后${ic === 'r' ? '右转' : ic === 'l' ? '左转' : '掉头'}`;
      navEl.querySelector('.b').textContent = (R.st === 'pickup' ? (fd ? '去取餐 · ' : '去接乘客 · ') + R.job.pickName : (fd ? '送餐 · ' : '去 ') + R.job.destName) + ' · 剩 ' + mtxt(nv.rem);
      // 到点：停稳按 F
      const stopped = Math.abs(S.v) < 1.5;
      if (near < 14 && stopped) {prompt.style.display = 'flex'; prompt.querySelector('span').textContent = R.st === 'pickup' ? (fd ? '取餐' : '让乘客上车') : (fd ? '送达，交给顾客' : '乘客下车，结算');}
      else if (near < 14) {prompt.style.display = 'flex'; prompt.querySelector('span').textContent = '先停稳';}
      else prompt.style.display = 'none';
      R.canF = near < 14 && stopped;
    } else {navEl.style.display = 'none'; if (R.st !== 'boarding' && !R.hailF) prompt.style.display = 'none'; R.canF = false;}
    // 上车动画：乘客走到车门边
    if (R.st === 'boarding') {R.boardT -= dt;
      if (R.job.kind === 'food') {prompt.style.display = 'flex'; prompt.querySelector('span').textContent = '取餐中……';}
      else {const t = 1 - Math.max(0, R.boardT) / 1.6, [fx, fz] = R.boardFrom; const x = fx + (S.x - fx) * t, z = fz + (S.z - fz) * t; pax.position.set(x, ground(x, z), z); pax.rotation.y = Math.atan2(S.x - fx, S.z - fz);}
      if (R.boardT < 0) {prompt.style.display = 'none'; startTrip();}}
    // 乘车体验：急刹、撞车、超速
    if (R.st === 'trip' && R.job.kind === 'food') {
      R.tLeft -= dt;
      if (driving && (S.hits || 0) > R.hits0) {const dh = S.hits - R.hits0; R.hits0 = S.hits; R.food = Math.max(0, R.food - Math.round(25 * dh)); R.events.unshift('摔了一下 · 餐 −' + Math.round(25 * dh) + '%'); R.events.length = Math.min(R.events.length, 2); R.evT = 3;}
      R.evT = (R.evT || 0) - dt;
    } else if (R.st === 'trip' && driving) {
      const a = (S.v - R.lastV) / Math.max(dt, 1e-3); R.brakeCd -= dt;
      if (a < -7.5 && R.lastV > 6 && R.brakeCd < 0) {evt('急刹 −0.2', .2); R.brakeCd = 1.5;}
      if ((S.hits || 0) > R.hits0) {const dh = S.hits - R.hits0; R.hits0 = S.hits; evt('撞车 −' + (+(.5 * dh).toFixed(2)), .5 * dh);}
      if (Math.abs(S.v) * 3.6 > 72) {R.speedT += dt; if (R.speedT > 3) {R.speedT = 0; evt('超速 −0.1', .1);}} else R.speedT = 0;
      R.evT = (R.evT || 0) - dt;
    }
    R.lastV = S.v;
    // 不开车了：先挂起（导航藏起来），订单保留
    if (!driving && (R.st === 'pickup' || R.st === 'trip')) {ribbon.visible = false;} else if (R.st === 'pickup' || R.st === 'trip') ribbon.visible = true;
    // 卡片
    cardT -= dt;
    if (cardT < 0) {cardT = .2; const h = cardHtml(); if (h !== lastHtml) {card.innerHTML = h; lastHtml = h;} card.style.display = h ? 'flex' : 'none';}
    beam.material.opacity = .22 + .12 * Math.sin(performance.now() / 300);
  }
  ctx.onFrame = ctx.onFrame || []; ctx.onFrame.push(update);
  addEventListener('keydown', e => {
    if (e.code === 'Tab') {e.preventDefault(); if (ctx.phoneUI) ctx.phoneUI.toggle(); else togglePhone();}
    else if (e.code === 'KeyE' && R.st === 'offer' && ctx.getMode && ctx.getMode() === 'drive') accept();
    else if (e.code === 'KeyQ' && R.st === 'offer' && ctx.getMode && ctx.getMode() === 'drive') decline();
    else if (e.code === 'KeyF' && R.canF) {if (R.st === 'pickup') board(); else if (R.st === 'trip') finish();}
    else if (e.code === 'KeyF' && R.hailF && R.hailF !== 'slow') takeHail(R.hailF);
  });
  // 钱包接口：别的玩法（缆车、轮渡、小店）从这里扣钱、记票
  ctx.wallet = {
    get money() {return infMoney() ? 99999999 : G.money;},
    get infinite() {return infMoney();},
    spend(n) {if (infMoney()) {renderHud(); return true;} if (G.money < n) return false; G.money -= n; store.set('money', G.money); renderHud(); return true;},
    add(n) {G.money += n; store.set('money', G.money); renderHud();},
    tickets: store.get('tickets', {}),
    useTicket(k) {if (!(this.tickets[k] > 0)) return false; this.tickets[k]--; store.set('tickets', this.tickets); return true;},
    addTicket(k, n) {this.tickets[k] = (this.tickets[k] || 0) + n; store.set('tickets', this.tickets);},
  };
  function togglePhone() {const on = phone.style.display !== 'flex'; phone.style.display = on ? 'flex' : 'none'; if (on) renderPhone();}
  renderHud(); renderPhone();
  ctx.roadGuide={findRoute,LN};
  return {G, R, hails, takeHail, foodGen, setOnline, togglePhone, nearestLane, streetStops, LN, accept, decline, findRoute, makeOffer, phone};
}

export function rideGraph(ctx,ST,drive){
  // ---------------- 车道网 + A* ----------------
  // 车道数据里一条车道往往是一整条路（过路口不断开），首尾相接接不上。所以按「车道上的点」建网：
  // 沿车道往前走；在任何一点都能换到 6 米内的另一条同向/横向车道上（路口转弯、并线），不能换到对向车道（不逆行、不掉头）
  const LN = ST.lanes.map(l => {const p = l.p, L = [0]; for (let k = 1; k < p.length; k++) L.push(L[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return {p, L, len: L[L.length - 1], tunnel:l.tunnel, deck:l.deck};});
  let NN = 0; const OFF = LN.map(l => {const o = NN; NN += l.p.length; return o;});
  const PX = new Float32Array(NN), PZ = new Float32Array(NN), DX = new Float32Array(NN), DZ = new Float32Array(NN), LI = new Int32Array(NN), LAST = new Uint8Array(NN);
  LN.forEach((l, i) => l.p.forEach(([x, z], k) => {
    const id = OFF[i] + k, k2 = Math.min(k + 1, l.p.length - 1), k1 = k2 - 1, dx = l.p[k2][0] - l.p[k1][0], dz = l.p[k2][1] - l.p[k1][1], d = Math.hypot(dx, dz) || 1;
    PX[id] = x; PZ[id] = z; DX[id] = dx / d; DZ[id] = dz / d; LI[id] = i; LAST[id] = k === l.p.length - 1 ? 1 : 0;
  }));
  const CG = new Map(), ck = (x, z) => Math.floor(x / 8) * 100003 + Math.floor(z / 8);
  for (let id = 0; id < NN; id++) {const key = ck(PX[id], PZ[id]); let a = CG.get(key); if (!a) CG.set(key, a = []); a.push(id);}
  function nearestNode(x, z, yaw, R = 60, tube = false) {
    let best = -1, bd = 1e9; const r = Math.ceil(R / 8), cx = Math.floor(x / 8), cz = Math.floor(z / 8), sy = yaw === undefined ? 0 : Math.sin(yaw), cy = yaw === undefined ? 0 : Math.cos(yaw);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      const l = CG.get((cx + a) * 100003 + (cz + b)); if (!l) continue;
      for (const id of l) {if(!!LN[LI[id]].tunnel!==tube)continue;let d = Math.hypot(PX[id] - x, PZ[id] - z); if (d > R) continue;
        if (yaw !== undefined) {const c = DX[id] * sy + DZ[id] * cy; if (c < .3) continue; d -= c * 4;}
        if (d < bd) {bd = d; best = id;}}
    }
    return best;
  }
  const G_ = new Float32Array(NN), FR = new Int32Array(NN), CL = new Uint8Array(NN), TR = new Array(NN);
  function findRoute(fx, fz, fyaw, tx, tz, stops) {
    // 只有乘客路线在整车扫掠失败后才按这组临时禁行点重算，不改变玩家自己的导航网。
    const obstacles=stops?.obstacles;
    const crosses=(u,v)=>{
      const x=PX[u],z=PZ[u];
      for(const o of obstacles){
        if(Math.abs(o.x-x)>23||Math.abs(o.z-z)>23)continue;
        const dx=PX[v]-x,dz=PZ[v]-z;
        const t=Math.min(1,Math.max(0,((o.x-x)*dx+(o.z-z)*dz)/(dx*dx+dz*dz||1)));
        if((o.x-x-t*dx)**2+(o.z-z-t*dz)**2>4.4**2)continue;
        const lane=LN[LI[u]],h=lane.deck?.[u-OFF[LI[u]]]??ctx.ground(x,z);
        if(!lane.tunnel&&Math.abs(o.y-h)<3.8)return true;
      }
      return false;
    };
    const inTube=drive.S.on&&Math.hypot(fx-drive.S.x,fz-drive.S.z)<4&&ctx.zhonggu?.floor(fx,fz,drive.S.y)!=null;
    const A = stops?.from[0]?.id ?? nearestNode(fx, fz, fyaw, 40,inTube);
    let B = stops?.to[0]?.id ?? nearestNode(tx, tz, undefined, 250);
    if (A < 0 || B < 0) return null;
    const bx = PX[B], bz = PZ[B];
    G_.fill(Infinity); FR.fill(-1); CL.fill(0);
    const H = [], push = (f, v) => {H.push([f, v]); let i = H.length - 1; while (i > 0) {const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p;}};
    const pop = () => {const top = H[0], last = H.pop(); if (H.length) {H[0] = last; let i = 0; for (;;) {const l = 2 * i + 1, r = l + 1; let m = i; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m;}} return top;};
    // 进出岛北的长途订单会走过密集匝道。略提高朝目标前进的优先级，仍沿用原搜索上限。
    const weight=stops?1.32:Math.min(fz,tz)<-7960 ? 1.25 : 1;
    const relax = (u, v, c) => {const g = G_[u] + c; if (g < G_[v]) {G_[v] = g; FR[v] = u; push(g + weight*Math.hypot(bx - PX[v], bz - PZ[v]), v);}};
    // 乘客允许走到下一条路。多源多终点一次搜索，不为孤立的单行道入口反复寻路。
    let targets;
    if (stops) {
      targets = new Map(stops.to.map(o=>[o.id,o.d*4]));
      for(const o of stops.from){G_[o.id]=o.d*5;push(G_[o.id]+weight*Math.hypot(bx-PX[o.id],bz-PZ[o.id]),o.id);}
    } else {G_[A] = 0; push(Math.hypot(bx - PX[A], bz - PZ[A]), A);}
    let n = 0, ok = false,best=Infinity;
    const cap = stops?650000:30000 + Math.hypot(bx - PX[A], bz - PZ[A]) * 25;          // 走不通的单子别一直找
    while (H.length && n++ < cap) {
      const [, u] = pop(); if (CL[u]) continue; CL[u] = 1;
      if (targets) {
        if(targets.has(u)&&G_[u]+targets.get(u)<best){best=G_[u]+targets.get(u);B=u;ok=true;}
        if(ok&&H.length&&H[0][0]>best+60)break;
      } else if (u === B) {ok = true; break;}
      if (!LAST[u]&&(!obstacles||!crosses(u,u+1))) relax(u, u + 1, Math.hypot(PX[u + 1] - PX[u], PZ[u + 1] - PZ[u]));
      // 换车道：10 米内（车道末端 18 米内）别的车道，方向不是对着来的；每个点只算一次，缓存起来
      if(stops&&FR[u]===-1)continue; // 起步沿当前车道驶出，避免横跳到隔壁路口
      let tr = TR[u];
      if (!tr) {
        const a0 = [];
        const cx = Math.floor(PX[u] / 8), cz = Math.floor(PZ[u] / 8), RR = LAST[u] ? 18 : 10, rc = LAST[u] ? 3 : 2;
        for (let a = -rc; a <= rc; a++) for (let b = -rc; b <= rc; b++) {
          const l = CG.get((cx + a) * 100003 + (cz + b)); if (!l) continue;
          for (const v of l) {
            if (LI[v] === LI[u]) continue;
            const ddx = PX[v] - PX[u], ddz = PZ[v] - PZ[u], d = Math.hypot(ddx, ddz); if (d > RR) continue;
            // 地下不能转上山路，仅在同向进出口接入地面。
            if(LN[LI[v]].tunnel!==LN[LI[u]].tunnel){
              if(d>4||!LAST[u]||v!==OFF[LI[v]])continue;
            }
            if (DX[u] * DX[v] + DZ[u] * DZ[v] < -.35) continue;
            if (d > 6 && (ddx * DX[u] + ddz * DZ[u]) < -2) continue;          // 远一点的换道只能往前接，不往回跳
            a0.push(v, d + 4);
          }
        }
        tr = TR[u] = new Float64Array(a0);
      }
      for (let q = 0; q < tr.length; q += 2) {
        const v=tr[q];if(CL[v])continue;
        if(!stops){relax(u,v,tr[q+1]);continue}
        if(G_[u]+tr[q+1]>=G_[v])continue;
        // 乘客叫车时校验连接线两端的行驶方向。仅车道相邻不足以说明可以横穿护栏。
        const d=tr[q+1]-4,dx=PX[v]-PX[u],dz=PZ[v]-PZ[u];
        const a=dx*DX[u]+dz*DZ[u],b=dx*DX[v]+dz*DZ[v];
        const ahead=Math.min(a,b),align=DX[u]*DX[v]+DZ[u]*DZ[v];
        if((d>1.35&&ahead<-.08*d)||(a<-.45&&b<-.45))continue;
        const kink=1-Math.min(1,ahead/Math.max(.1,d));
        const angle=1-align;
        // 近路口优先直行一段再汇入同向车道，给上下客和驶离路肩留足空间。
        const penalty=(d>1.35?20*kink*kink:1)+angle*6+
          (FR[FR[u]]<0||targets.has(v)?21*(kink+angle):0);
        const cost=tr[q+1]+penalty;
        if(G_[u]+cost>=G_[v]||(obstacles&&crosses(u,v)))continue;
        if(d>.68&&ctx.railNear){
          const lane=LN[LI[u]],other=LN[LI[v]];
          const h=lane.deck?.[u-OFF[LI[u]]],h2=other.deck?.[v-OFF[LI[v]]];
          if(h!=null||h2!=null){
            if(Math.abs((h??ctx.ground(PX[u],PZ[u]))-(h2??ctx.ground(PX[v],PZ[v])))>1.25+d*.14)continue;
          }
          if(!lane.tunnel&&!other.tunnel){
            const n=Math.ceil(d/1.48),y=(h??ctx.ground(PX[u],PZ[u]))+.3;
            let blocked=false;
            for(let j=0;j<n;j++){
              const t=(j+.5)/n;
              if(ctx.railNear(PX[u]+dx*t,PZ[u]+dz*t,y,1.105)){blocked=true;break}
            }
            if(!blocked&&d>=6&&ctx.deckBarBox){
              const endY=(h2??ctx.ground(PX[v],PZ[v]))+.3;
              const sideX=-dz*.9/d,sideZ=dx*.9/d;
              for(let j=1;j<n;j+=2){
                const t=j/n,x=PX[u]+dx*t,z=PZ[u]+dz*t;
                const a=1.38*dx/n,b=1.38*dz/n;
                const cs=[[x-a+sideX,z-b+sideZ],[x-a-sideX,z-b-sideZ],[x+a-sideX,z+b-sideZ],[x+a+sideX,z+b+sideZ]];
                if(ctx.deckBarBox(cs,y+(endY-y)*t)){blocked=true;break}
              }
            }
            if(blocked)continue;
          }
        }
        relax(u,v,cost);
      }
    }
    if (!ok) return null;
    const ids = []; for (let c = B; c !== -1; c = FR[c]) ids.push(c); ids.reverse();
    const pts = [];
    for (const id of ids) {
      const last=pts.at(-1), x=PX[id], z=PZ[id];
      if(last && Math.hypot(x-last[0],z-last[1])<=.5)continue;
      const li=LI[id], lane=LN[li];
      // 五缘大桥的导航带与车流共用桥面高程，不查询桥下的海床。
      const y=lane.tunnel?ctx.zhonggu.locate(x,z)?.y:lane.deck?.[id-OFF[li]];
      pts.push(y==null?[x,z]:[x,z,y]);
    }
    if (pts.length < 2) pts.push([bx + .1, bz]);
    let len = 0; for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    return {pts, len, end: [PX[B], PZ[B]], dir: [DX[B], DZ[B]], ...(stops?{startId:ids[0]}:{})};
  }
  function nearestLane(x, z, yaw, R) {const id = nearestNode(x, z, yaw, R); return id < 0 ? null : {i: LI[id], k: id - OFF[LI[id]], id};}
  function streetStops(x,z,R=260){
    const lanes=new Map(), r=Math.ceil(R/8), cx=Math.floor(x/8),cz=Math.floor(z/8);
    for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
      const list=CG.get((cx+a)*100003+cz+b);if(!list)continue;
      for(const id of list){
        const i=LI[id],l=LN[i];if(l.tunnel||l.deck)continue;
        const d=Math.hypot(x-PX[id],z-PZ[id]);if(d>R)continue;
        const k=id-OFF[i],rank=d+(k===0?15:0)+(LAST[id]?7:0);
        if(!lanes.has(i)||lanes.get(i).rank>rank)lanes.set(i,{id,d,i,k,l,rank,p:l.p[k],yaw:Math.atan2(DX[id],DZ[id])});
      }
    }
    return [...lanes.values()].sort((a,b)=>a.rank-b.rank);
  }
  return {LN,findRoute,nearestLane,streetStops};
}
