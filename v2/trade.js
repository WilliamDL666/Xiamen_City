// ---------- 交易行（地编 2026-12-17，任务书_1217_新闻和交易行.md 第一批）----------
// 五个买卖点：八市货栈、鼓浪屿商行、SM 批发角、机场特产仓、曾厝垵小市。走近掌柜按 F 买卖、寄存；手机「行情」看价、看自己的货。
// 规则（价格、货舱、寄存、变质、带货能不能挪）全在 trade_core.js，这里只管摆摊、画面板、存档和拦传送。
// 对外：ctx.trade = {
//   factor(货名或 id, 地点?, 第几天?) → 0.8～1.25，别的玩法只用这个乘价钱；没加载好、出错都返回 1
//   stop(x, z, quiet) → true 就是「有货，不许挪过去」（main.js 的 walkAt、ctx.teleport、goSpot 问）
//   stopMode(去哪种, 现在哪种) → true 不许切（main.js 的 setMode 问）；stopCar(车 id 或 null) → true 不许叫车 / 换车（garage.js 问）
//   fishK(鱼 id)、fishSold(鱼 id)：卖鱼跟行情、同一种鱼当天越卖越便宜
//   loaded()、open(点)、state()、core }
// 有的玩法直接改人或车的坐标，拦不到：每帧盯着，一下挪出 60 米就拉回来；拉不住就把货留在原地，人不会被卡住。
import {makeTradeCore, carSlots, blankState} from './trade_core.js?v=1012';
import {makeToy} from './toy.js?v=1012';
const KEY = 'xm.trade', BLOCK = ['车上有货，先卖掉或寄存', '带着货不能传送 · 公交、地铁、轮渡都能坐'];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const LOOK = {bashi: {shirt: '#3f7f8f', pants: '#3a4150', hair: '#8c8c88'}, gulangyu: {shirt: '#7a5a8a', pants: '#3b3a44', hair: '#3a2c24'}, sm: {shirt: '#e2703a', pants: '#2f3a52', hair: '#1f1b1a'}, airport: {shirt: '#35608f', pants: '#3a3f47', hair: '#4a4038'}, zengcuoan: {shirt: '#c8506a', pants: '#4a5a4a', hair: '#2a201c'}};

export function makeTrade(ctx) {
  let raw = null; try {raw = JSON.parse(localStorage.getItem(KEY) || 'null');} catch (e) {raw = null;}
  const had = raw && ((Array.isArray(raw.cart) && raw.cart.length) || (Array.isArray(raw.car) && raw.car.length));
  if (had) ctx._skipAutoHome = true;   // 有货时开局不回家，等会儿放回上次的位置
  const api = ctx.trade = {factor: () => 1, fishK: () => 1, fishSold() {}, stop: () => false, stopMode: () => false, stopCar: () => false, loaded: () => false, open() {}, state: () => null};
  fetch('./data/content/trade.json?v=1012').then(r => r.json()).then(D => build(ctx, D, raw, api)).catch(e => console.error('交易行', e));
  return api;
}

async function build(ctx, DATA, raw, api) {
  const {THREE, scene} = ctx, C = makeTradeCore(DATA, raw, (Math.random() * 2 ** 31 | 0) || 1), S = C.S, R = C.R;
  const save = () => {try {localStorage.setItem(KEY, JSON.stringify(S));} catch (e) {}};
  const now = () => ctx.game ? ctx.game.clock() : 480, W = () => ctx.wallet, P_ = () => ctx.__P, mode = () => ctx.getMode ? ctx.getMode() : 'fly', toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const wallet = {get money() {return W() ? W().money : 0;}, spend: (n, t) => !!W() && W().spend(n, t), add: (n, t) => W() && n > 0 && W().add(n, t)};
  const today = () => C.day(now()), yen = n => '¥' + Math.round(n).toLocaleString('zh-CN');
  save();

  // ================= 车、小推车各能装多少 =================
  const carOf = () => {const G = ctx.garage; return G && G.byId ? G.byId(G.G.cur) : null;}, drv = () => ctx.drive;
  const carCap = () => carSlots(carOf()), capOf = h => h === 'cart' ? R.walk : h === 'car' ? carCap() : R.storeMax;
  const carBy = (at, r) => {const d = drv(); return !!(d && at && d.parked && Math.hypot(d.S.x - at.x, d.S.z - at.z) < r);};
  const totalCap = near => Math.max(R.walk, near || S.car.length ? carCap() : 0);
  const used = h => C.usedOf(S[h]);

  // ================= 拦传送 =================
  let last = null, rideT = -9, tick = 0, bounce = [], toastT = -9, sayT = 0;
  const aboard = () => !!(ctx.cityBus?.riding || ctx.metroRide?.R?.aboard || ctx._ferry?.ride || ctx._cable?.ride);
  const transit = () => aboard() || tick - rideT < 2.5 || !!ctx.metroRide?.R?.trip;
  const deny = () => {if (tick - toastT > .4) toast(...BLOCK); toastT = tick; sayT = .15;};   // 叫传送的那边接着会说「到了某某」，过一下再说一遍盖掉它
  api.stop = (x, z, quiet) => {if (!C.blocks(last, x, z, transit())) return false; if (!quiet) deny(); return true;};
  api.stopMode = (m, prev) => {
    if (!C.loaded() || (m !== 'drive' && m !== 'bike')) return false;
    if (prev === 'drive') {if (S.car.length && drv()?.vehicle !== (m === 'bike' ? 'bike' : 'car')) {toast('车上有货，先卖掉或寄存', '换车之前把货搬下来'); return true;} return false;}
    if (prev === 'walk' && carBy(P_(), 22)) {ctx.garage?.enter(); return true;}   // 车就在旁边：走过去上车
    toast('有货时不能把车叫过来', prev === 'fly' ? '先按 1 回到地上走路' : '走回停车的地方，或者先卖掉、寄存'); return true;};
  const atPoint = () => {const P = P_(); return P && pts.find(o => Math.hypot(P.x - o.x, P.z - o.z) < 45);};
  // id：要换成哪辆；null 是把现在这辆叫过来
  api.stopCar = id => {
    if (id && id !== ctx.garage?.G.cur && S.car.length) {toast('车上有货，先卖掉或寄存', '搬空了再换车'); return true;}
    if (!C.loaded() || mode() === 'drive') return false;
    if (S.car.length ? carBy(P_(), 60) : atPoint()) return false;   // 在买卖点空车可以叫：反正货能先寄存再装
    toast('车上有货，先卖掉或寄存', '带着货不能叫车 · 到买卖点旁边可以叫空车来装'); return true;};
  const carSpot = () => {const s = drv()?.S; return s && Number.isFinite(s.x) ? {x: s.x, y: s.y, z: s.z, yaw: s.yaw} : null;};
  let carLast = null;
  function putCar(c) {const d = drv(); if (!d || !c) return; if (c.y == null) d.placeOnRoad(c.x, c.z); else Object.assign(d.S, {x: c.x, y: c.y, z: c.z, yaw: c.yaw || 0, v: 0, vy: 0, steer: 0});}
  function watch(dt) {
    tick += dt; if (sayT > 0 && (sayT -= dt) <= 0) toast(...BLOCK); const P = P_(), d = drv(), m = mode(); if (!P) return;
    if (aboard()) {rideT = tick; last = {x: P.x, y: P.y, z: P.z, yaw: P.yaw}; return;}
    const driving = m === 'drive', q = driving ? d.S : P; if ((m !== 'walk' && !driving) || ctx.cutscene || !Number.isFinite(q.x)) return;
    if (C.blocks(last, q.x, q.z, transit())) {
      bounce = bounce.filter(t => tick - t < 2); bounce.push(tick);
      if (bounce.length > 4) {   // 拉了几次还是被挪走：货留在原地，人放行
        const k = driving ? ['cart', 'car'] : ['cart']; if (C.leaveBehind(k, last)) {toast('货留在原来的地方了', '在手机「行情」的「我的货」里能看到在哪'); showDrop();} save(); bounce = [];
      } else {if (driving) putCar(last); else Object.assign(P, {x: last.x, y: last.y, z: last.z, vy: 0, air: false}); deny(); return;}
    }
    last = {x: q.x, y: q.y, z: q.z, yaw: q.yaw};
    // 车停着、里面有货：别的玩法把车挪走或收走了就放回去
    if (d && S.car.length && !driving && !ctx.skyGarage?.inside?.() && !ctx.garage?.busy?.()) {const c = carSpot(); if (carLast && (!d.parked || Math.hypot(c.x - carLast.x, c.z - carLast.z) > 60)) {putCar(carLast); d.park(true);} else carLast = c;}
    else if (d && (driving || d.parked)) carLast = carSpot();
  }

  // ================= 摆摊 =================
  const TP = await import('./trade_props.js?v=1012').catch(() => null);
  const boxMat = new THREE.MeshStandardMaterial({color: '#b9824f', roughness: .8});
  const prop = k => {if (TP) try {return TP.makeTradeProps(THREE, k);} catch (e) {console.warn('交易行模型', k, e);}   // 模型没到先用方块
    const g = new THREE.Group(), [w, h, d] = {board: [1.4, 1.8, .1], stall: [2, 1, .8], cart: [.6, .5, 1]}[k] || [.46, .3, .35], me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat); me.position.y = h / 2; g.add(me);
    if (k === 'board') {const s = new THREE.Mesh(new THREE.PlaneGeometry(1.28, .96), new THREE.MeshStandardMaterial()); s.position.set(0, 1.3, .06); g.add(s); g.userData.screen = s;} if (k === 'stall') Object.assign(g.userData, {keeper: [0, 0, -.8], ask: [0, 0, 1.5]}); if (k === 'cart') Object.assign(g.userData, {slots: Array.from({length: 8}, (_, i) => [(i % 2 - .5) * .48, .5 + (i >> 2) * .3, ((i >> 1) % 2 - .5) * .38]), grip: [0, .9, -.7]}); return g;};
  // 脚下的高度：陆地用地面，机场岛这种另外搭的用台面
  const floorY = (x, z) => {const g = ctx.ground(x, z); if (g > .45) return g; let y = null; for (const f of ctx.surfaces || []) {const h = f(x, z, 1e4); if (h != null && (y == null || h < y)) y = h;} return y;};
  const TOY = makeToy(THREE), pts = [];
  for (const p of DATA.places) {
    const g = new THREE.Group(), y = ctx.ground(p.x, p.z), s = Math.sin(p.yaw), c = Math.cos(p.yaw), L = (lx, lz) => [p.x + c * lx + s * lz, p.z - s * lx + c * lz]; g.name = 'trade_' + p.id; g.position.set(p.x, y, p.z); g.rotation.y = p.yaw;
    const stall = prop('stall'), board = prop('board'), u = stall.userData; g.add(stall);
    const side = p.side || 1; board.position.set(1.95 * side, 0, .25); board.rotation.y = -.22 * side; g.add(board);
    const av = TOY.chibi(LOOK[p.id] || {}); av.position.set(...u.keeper); g.add(av);
    const best = [...C.GD].map((q, i) => [q.k[DATA.places.indexOf(p)], q]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(a => a[1].crate); best.push(best[0]);
    best.forEach((k, i) => {const b = prop(k); b.position.set((-1.45 - (i % 2) * .5) * side, i > 2 ? .3 : 0, i > 2 ? .1 : i === 2 ? .52 : .1); if (i > 2) b.position.x = -1.45 * side; b.rotation.y = (i - 1) * .12; g.add(b);});
    const [cv, q] = ctx.cv(384, 112), tex = ctx.ctex(cv, false), sm = new THREE.SpriteMaterial({map: tex, transparent: true}); sm.userData.toy = true; const tag = new THREE.Sprite(sm); tag.scale.set(1.7, .5, 1); tag.position.set(u.keeper[0], 2.15, u.keeper[2] + .5); g.add(tag);
    q.fillStyle = 'rgba(255,253,245,.94)'; q.beginPath(); q.roundRect(6, 6, 372, 100, 22); q.fill(); q.fillStyle = '#3a2a20'; q.textAlign = 'center'; q.font = 'bold 36px "Microsoft YaHei",sans-serif'; q.fillText(p.n, 192, 50, 350); q.font = '26px "Microsoft YaHei",sans-serif'; q.fillStyle = '#8a6a4a'; q.fillText('掌柜 ' + p.boss, 192, 88, 350); tex.needsUpdate = true;
    const [bc, bq] = ctx.cv(640, 480), bt = ctx.ctex(bc, false), sc = board.userData.screen; if (sc) {sc.material.map = bt; sc.material.color?.set('#ffffff'); sc.material.needsUpdate = true;}
    const [ax, az] = L(u.ask[0], u.ask[2]), [kx, kz] = L(u.keeper[0], u.keeper[2]), [bx, bz] = L(1.95 * side, .25);
    g.visible = false; scene.add(g); const o = {p, id: p.id, x: ax, z: az, y, g, av, bq, bc, bt, bk: '', set: false}; pts.push(o);
    // 走近了才落地、登记挡路：机场岛、商场的地面比这里晚搭好
    o.land = () => {const h = floorY(p.x, p.z); if (h == null) return; if (!o.set && ctx.addObs) {o.set = true; const up = h - ctx.ground(p.x, p.z); for (const lx of [-.75, 0, .75]) ctx.addObs(...L(lx, .45), .42, 1.1 + up); ctx.addObs(kx, kz, .3, 1.6 + up); ctx.addObs(bx, bz, .5, 1.8 + up);} o.y = g.position.y = h;};
    if (ctx.spots && !ctx.spots.some(v => v.name === p.n)) ctx.spots.push({name: p.n, sub: '交易行 · 按 F 买卖', x: ax, z: az, yaw: p.yaw + Math.PI});
  }
  const pt = id => pts.find(o => o.id === id);
  function drawBoard(o) {
    const t = now(), k = today() + '|' + C.GD.map(g => Math.round(C.unit(o.id, g.id, 'buy', t) * 10)).join(); if (k === o.bk) return; o.bk = k; const q = o.bq;
    q.fillStyle = '#23483d'; q.fillRect(0, 0, 640, 480); q.fillStyle = '#ffe9b8'; q.textAlign = 'left'; q.font = 'bold 38px "Microsoft YaHei",sans-serif'; q.fillText(o.p.n, 24, 50, 360); q.textAlign = 'right'; q.font = '24px "Microsoft YaHei",sans-serif'; q.fillStyle = '#cfe3d6'; q.fillText(`第 ${today() + 1} 天`, 616, 48);
    q.font = '20px "Microsoft YaHei",sans-serif'; for (const [s, x] of [['买价', 360], ['卖价', 472], ['比平时', 616]]) q.fillText(s, x, 82);
    C.GD.forEach((g, i) => {const y = 118 + i * 38, ch = Math.round(C.change(o.id, g.id, today()) * 100); if (i % 2 === 0) {q.fillStyle = 'rgba(255,255,255,.05)'; q.fillRect(12, y - 28, 616, 38);} q.textAlign = 'left'; q.fillStyle = '#fff8e6'; q.font = 'bold 28px "Microsoft YaHei",sans-serif'; q.fillText(g.n, 24, y, 220); q.textAlign = 'right'; q.font = 'bold 28px "Microsoft YaHei",sans-serif';
      q.fillText(Math.ceil(C.unit(o.id, g.id, 'buy', t)), 360, y); q.fillText(Math.floor(C.unit(o.id, g.id, 'sell', t)), 472, y); q.fillStyle = ch >= 3 ? '#ff9c86' : ch <= -3 ? '#8fe0a0' : '#b9c9c0'; q.fillText(ch >= 3 ? `贵 ${ch}%` : ch <= -3 ? `便宜 ${-ch}%` : '平', 616, y);});
    o.bt.needsUpdate = true;
  }

  // ---- 小推车、掉在路上的货 ----
  const cart = prop('cart'), cartG = new THREE.Group(); cartG.name = 'trade_cart'; cartG.add(cart); cartG.visible = false; scene.add(cartG); let cartKey = '', cYaw = 0;
  const dropG = new THREE.Group(); dropG.name = 'trade_drop'; scene.add(dropG);
  const boxes = (g, lots, slots, max) => {for (const c of [...g.children]) if (c.userData.load) g.remove(c); let i = 0; for (const l of lots) for (let n = 0; n < l.n * C.good(l.g).s && i < max; n++) {const b = prop(C.good(l.g).crate); b.userData.load = 1; b.position.set(...slots[i++]); g.add(b);}};
  function showDrop() {const d = S.drop; dropG.visible = !!d; if (!d) return; dropG.position.set(d.x, ctx.ground(d.x, d.z), d.z); boxes(dropG, d.lots, [[0, 0, 0], [.5, 0, .1], [.2, .3, 0], [-.5, 0, .2]], 4);}
  showDrop();
  function cartStep(dt) {
    const P = P_(), on = !!P && S.cart.length > 0 && mode() === 'walk' && !aboard() && !ctx.cutscene && Math.abs(P.y - ctx.ground(P.x, P.z)) < 30; cartG.visible = on; if (!on) {cYaw = P ? P.yaw : 0; return;}
    const k = S.cart.map(l => l.g + l.n).join(); if (k !== cartKey) {cartKey = k; boxes(cart, S.cart, cart.userData.slots, 8);}
    let a = P.yaw - cYaw; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; cYaw += a * Math.min(1, dt * 9); const r = .35 - cart.userData.grip[2];
    cartG.position.set(P.x + Math.sin(cYaw) * r, P.y, P.z + Math.cos(cYaw) * r); cartG.rotation.y = cYaw;
  }

  // ================= 面板 =================
  const css = document.createElement('style'); css.textContent = `
.xt{--xc:#fffdf7;--xb:#f1e2cb;--xo:#ffe9c4;--xr:#b8321c;--xg:#1e7a45;--xl:#2f6f62}
:root[data-tod="night"] .xt{--xc:rgba(255,255,255,.08);--xb:#46557a;--xo:#5b4a30;--xr:#ffa48f;--xg:#8fe0a0;--xl:#7fd0bd}
#xtrade{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;width:min(820px,96vw);height:min(600px,92vh);display:none;flex-direction:column;padding:0!important;overflow:hidden;border-radius:20px;font:14px/1.45 var(--ui-font,"Microsoft YaHei",sans-serif)}
#xtrade.on{display:flex}.xt button{font:inherit;color:inherit;cursor:pointer}
#xtrade .hd{display:flex;align-items:center;gap:10px;padding:12px 14px 8px 18px}#xtrade .hd b{font-size:18px;white-space:nowrap}#xtrade .hd span{flex:1;min-width:0;color:var(--ui-dim);font-size:13px}#xtrade .hd .x{width:34px;height:34px;flex:none;border:0;border-radius:50%;background:var(--xb);font-size:16px;font-weight:700}
#xtrade .bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:0 14px 8px}.xt .xt-tab{border:0;border-radius:999px;padding:6px 14px;background:var(--xb);font-weight:700}.xt .xt-tab.on{background:var(--ui-orange-d);color:#fff}#xtrade .cap{margin-left:auto;color:var(--ui-dim);font-size:12.5px}#xtrade .cap b{color:var(--ui-ink)}
#xtrade .main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:10px;padding:0 14px 14px}#xtrade .list,#xtrade .side{overflow:auto;min-height:0;scrollbar-width:thin}#xtrade .side{background:var(--xc);border-radius:14px;padding:12px}
.xt .xt-rw{display:grid;grid-template-columns:34px minmax(0,1fr) 42px 42px 72px;align-items:center;gap:6px;width:100%;text-align:left;border:2px solid transparent;border-radius:12px;background:var(--xc);padding:4px 8px;margin-bottom:4px}.xt .xt-rw.on{border-color:var(--ui-orange)}.xt .xt-rw.xt-th{background:none;padding:0 8px;margin:0 0 2px;color:var(--ui-dim);font-size:12px}
.xt .xt-rw b{display:block;white-space:nowrap}.xt .xt-rw small{display:block;color:var(--ui-dim);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xt .xt-num{text-align:right;font-variant-numeric:tabular-nums;font-weight:700}.xt .xt-ch{text-align:right;font-size:12px;font-weight:700;white-space:nowrap}
.xt .xt-up{color:var(--xr)}.xt .xt-dn{color:var(--xg)}.xt .xt-eq{color:var(--ui-dim)}
.xt .xt-ic{width:34px;height:34px;display:grid;place-items:center;border-radius:9px;color:#fff;font-weight:700;overflow:hidden}.xt .xt-ic img{width:34px;height:34px;object-fit:contain;display:block}
.xt .xt-why{margin:6px 0;color:var(--ui-ink);font-size:13px}.xt svg{display:block;width:100%;height:auto}
.xt .xt-qty{display:flex;align-items:center;gap:6px;margin:8px 0}.xt .xt-qty button{border:0;border-radius:10px;min-width:34px;height:34px;background:var(--xb);font-weight:700}.xt .xt-qty b{min-width:30px;text-align:center;font-size:17px}.xt .xt-chip{border:0;border-radius:999px;padding:5px 10px;background:var(--xb);font-size:12.5px;font-weight:700}.xt .xt-chip.on{background:#2f6f62;color:#fff}.xt .xt-chips{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}
.xt .xt-go{display:flex;gap:8px;margin-top:8px}.xt .xt-big{flex:1;border:0;border-radius:12px;padding:9px 6px;font-weight:700;background:var(--ui-orange-d);color:#fff}.xt .xt-big.s{background:#2f6f62}.xt .xt-big:disabled{background:var(--xb);color:var(--ui-dim);cursor:default}.xt .xt-big small{display:block;font-size:11.5px;font-weight:400}
.xt .xt-est{font-size:13px}.xt .xt-msg{min-height:20px;margin-top:6px;font-size:13px;color:var(--xl);font-weight:700}.xt .xt-msg.bad{color:var(--xr)}
.xt .xt-tip{border-radius:12px;background:var(--xo);padding:9px 12px;margin:0 0 8px;font-size:13px}.xt .xt-tip .xt-big{display:inline-block;flex:none;padding:6px 14px;margin-top:6px}
.xt .xt-sec{display:flex;justify-content:space-between;gap:8px;margin:10px 2px 4px;font-weight:700}.xt .xt-sec small{font-weight:400;color:var(--ui-dim)}.xt .xt-st{display:flex;align-items:center;gap:8px;background:var(--xc);border-radius:12px;padding:5px 8px;margin-bottom:4px}.xt .xt-st div{flex:1;min-width:0}.xt .xt-st small{display:block;color:var(--ui-dim);font-size:12px}.xt .xt-st button{border:0;border-radius:10px;padding:7px 10px;background:var(--xb);font-weight:700;font-size:13px;white-space:nowrap}
#xtrade .teach{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;padding:20px}#xtrade .teach i{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;background:var(--ui-orange-d);color:#fff;font:700 24px var(--ui-font)}#xtrade .teach h3{margin:0;font-size:20px}#xtrade .teach p{margin:0;max-width:420px;font-size:15px;line-height:1.7}#xtrade .teach .xt-big{flex:none;min-width:150px}
body.xtnear #gprompt{display:none!important}
#xtHud{display:none;border:0;text-align:left;padding:8px 12px!important;font:700 13px var(--ui-font,"Microsoft YaHei",sans-serif);cursor:pointer;color:var(--ui-ink)}#xtHud small{display:block;font-weight:400;color:var(--ui-dim);font-size:12px}
#gphone .xt .xt-rw{grid-template-columns:30px minmax(0,1fr) 36px 36px 70px;padding:4px 6px;gap:5px}#gphone .xt .xt-ic,#gphone .xt .xt-ic img{width:30px;height:30px}#gphone .xt .xt-more{background:var(--xc);border-radius:12px;padding:8px 10px;margin:-2px 0 6px}
@media(min-width:1100px){#xtrade{width:min(820px,calc(100vw - 540px));height:min(600px,calc(100vh - 204px));top:calc(50% - 22px)}}
/* 手机那么窄的屏：原来整台手机跑到屏幕左边外面，只看得见一条边，这里放回中间（该挪进 ui.css，那份现在别人在改） */
@media(max-width:700px){body #gphone.xp{right:max(6px,calc((100vw - 352px)/2))}#xtrade{width:98vw;height:min(720px,94vh)}#xtrade .hd{padding:10px 10px 6px 14px}#xtrade .bar,#xtrade .main{padding-left:8px;padding-right:8px}#xtrade .main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:8px;padding-bottom:8px}#xtrade .main.one{grid-template-rows:minmax(0,1fr)}#xtrade .side{max-height:50vh;padding:8px 10px}#xtrade .side svg{height:80px}#xtrade .xt-qty{margin:5px 0}#xtrade .xt-chips{margin:4px 0}#xtrade .cap{margin-left:0;width:100%}}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'xtrade'; el.className = 'panel xt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '交易行'); document.body.appendChild(el);
  const ICON = g => `<span class="xt-ic" style="background:${g.c}" data-i="${g.n[0]}"><img src="../assets/ui/trade/${g.id}.webp?v=1012" alt="" onload="this.parentNode.style.background='none'" onerror="this.parentNode.textContent=this.parentNode.dataset.i"></span>`;
  const chg = v => {const n = Math.round(v * 100); return n >= 3 ? `<span class="xt-ch xt-up">▲ 贵 ${n}%</span>` : n <= -3 ? `<span class="xt-ch xt-dn">▼ 便宜 ${-n}%</span>` : '<span class="xt-ch xt-eq">平</span>';};
  const fresh = l => {const k = C.rotK(l, now()); return C.good(l.g).rot ? (k >= 1 ? '新鲜' : k <= 0 ? '坏了，卖不出钱' : `放久了，只值 ${Math.round(k * 100)}%`) : '';};
  // 放了几天、囤货费多少（3 天后每格每天 2 元，卖的时候扣）
  const held = L => {const t = now(); let d = 0, fee = 0; for (const l of L) {d = Math.max(d, C.heldDays(l, t)); fee += C.holdOf(l, t) * l.n;} return d < 1 ? '' : `放了 ${d} 天 · ` + (fee ? `囤货费 ${yen(fee)}` : d === R.holdFree ? `明天起收囤货费` : `满 ${R.holdFree} 天后收囤货费`);};
  let cur = null, tab = 'deal', sel = 'haixian', qty = 1, dest = null, to = 'cart', msg = '', bad = false, step = 0, prK = '', lastHTML = '';
  const nearHolds = o => carBy(o, 60) ? ['cart', 'car'] : ['cart'];
  const haveN = (g, hs) => hs.reduce((s, h) => s + C.countOf(S[h], g), 0);
  const avgC = (g, hs) => {let n = 0, c = 0; for (const h of hs) for (const l of S[h]) if (l.g === g) {n += l.n; c += l.c * l.n;} return n ? c / n : 0;};
  const room = (g, h, near) => Math.max(0, Math.floor(Math.min(capOf(h) - used(h), totalCap(near) - used('cart') - used('car')) / C.good(g).s));

  // 七天折线：live = false 时停在昨天
  function chart(p, g, live) {
    const a = C.history(p, g, now() - (live ? 0 : 1440)), G = C.good(g), usual = G.p * Math.min(R.hi, Math.max(R.lo, 1 + (G.k[C.PL.findIndex(q => q.id === p)] - 1) * R.spread)), v = a.map(o => o.v).concat(usual), lo = Math.min(...v) * .96, hi = Math.max(...v) * 1.04, X = i => 12 + i * 38, Y = n => 84 - (n - lo) / (hi - lo) * 62, e = a[6].v, lowE = Y(e) > 72;
    return `<svg viewBox="0 0 280 108" role="img" aria-label="${G.n}最近七天的价"><line x1="12" x2="240" y1="${Y(usual)}" y2="${Y(usual)}" stroke="var(--ui-dim)" stroke-dasharray="4 4"/><text x="278" y="${Y(usual) + (Math.abs(Y(usual) - Y(e)) < 13 ? (Y(usual) >= Y(e) ? 15 : -8) : 4)}" text-anchor="end" font-size="11" fill="var(--ui-dim)">平时</text><polyline points="${a.map((o, i) => X(i) + ',' + Y(o.v).toFixed(1)).join(' ')}" fill="none" stroke="var(--xl)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${a.map((o, i) => `<circle cx="${X(i)}" cy="${Y(o.v).toFixed(1)}" r="${i === 6 ? 4.5 : 8}" fill="${i === 6 ? 'var(--xl)' : 'transparent'}"><title>${6 - i ? 6 - i + (live ? 0 : 1) + ' 天前' : live ? '今天' : '昨天'} ${yen(o.v)}</title></circle>`).join('')}<text x="278" y="${Y(e) + (lowE ? 0 : 4)}" text-anchor="end" font-size="13" font-weight="700" fill="var(--ui-ink)">${yen(e)}</text><text x="12" y="104" font-size="11" fill="var(--ui-dim)">${live ? 6 : 7} 天前</text><text x="240" y="104" text-anchor="middle" font-size="11" fill="var(--ui-dim)">${live ? '今天' : '昨天'}</text></svg>`;
  }
  function rows(p, live, hs, attr) {
    const t = now() - (live ? 0 : 1440);
    return `<div class="xt-rw xt-th"><span></span><span>货</span><span class="xt-num">买价</span><span class="xt-num">卖价</span><span class="xt-ch">比平时</span></div>` + C.GD.map(g => {const n = haveN(g.id, hs), l = C.left(p, g.id, today()); return `<button class="xt-rw${sel === g.id ? ' on' : ''}" data-${attr}="g:${g.id}">${ICON(g)}<span><b>${g.n}</b><small>${n ? `手里 ${n} · 进价 ${yen(avgC(g.id, hs))}` : live ? (l ? `还有 ${l} ${g.u}${g.s > 1 ? ' · 占 2 格' : ''}` : '今天拿完了') : g.s > 1 ? '一件占 2 格' : g.rot ? '放久会坏' : `一${g.u}占 1 格`}</small></span><span class="xt-num">${Math.ceil(C.unit(p, g.id, 'buy', t))}</span><span class="xt-num">${Math.floor(C.unit(p, g.id, 'sell', t))}</span>${chg(C.change(p, g.id, C.day(t)))}</button>${attr === 'xtp' && sel === g.id ? more(p, g.id, live) : ''}`;}).join('');
  }
  const more = (p, g, live) => `<div class="xt-more">${chart(p, g, live)}<div class="xt-why">${esc(C.why(p, g, now() - (live ? 0 : 1440)).join('；'))}</div></div>`;
  function jobTip() {
    const n = C.S.cart.concat(S.car).reduce((s, l) => s + (l.g === 'haixian' && l.at === 'bashi' ? l.n : 0), 0), id = cur.id;
    if (S.tut === 1 || (S.tut === 2 && n < 4)) return id === 'bashi' ? `<div class="xt-tip"><b>头一单，稳赚</b><br>拿 4 包海鲜干货，坐轮渡送到鼓浪屿商行。陈老板包你赚，这趟船票免费。<br><button class="xt-big" data-xt="job">拿 4 包，${yen(C.quote('bashi', 'haixian', 4, 'buy', now()).total)}</button></div>` : S.tut === 1 ? `<div class="xt-tip">头一回跑货？去八市货栈找阿财伯，他那儿有一单稳赚的。</div>` : '';
    if (S.tut === 2) return id === 'gulangyu' ? `<div class="xt-tip"><b>干货送到了</b><br>陈老板：辛苦啦，这 4 包我收，跑腿钱也给你算上。<br><button class="xt-big s" data-xt="jobend">交 4 包干货</button></div>` : `<div class="xt-tip">手里有 4 包干货要送去鼓浪屿商行：先去轮渡码头坐船，上岛走到龙头路。</div>`; return '';
  }
  // 抓娃娃集齐一套（play_links.js）：按两件半「童装潮玩」的卖价收（12 次左右抓齐，成本约 120 元）
  const dollPay = () => cur && ctx.playLinks?.dollPrice ? ctx.playLinks.dollPrice(C.unit(cur.id, 'chaowan', 'sell', now())) : 0;
  const dollTip = () => {const v = dollPay(); return v > 0 ? `<div class="xt-tip"><b>你集齐了一套娃娃</b><br>整套一起收，这里给 ${yen(v)}。<br><button class="xt-big s" data-xt="dolls">卖掉这一套</button></div>` : '';};
  function dealHTML() {
    const p = cur.id, hs = nearHolds(cur), near = hs.length > 1, g = C.good(sel), t = now(), have = haveN(sel, hs); if (!near) to = 'cart';
    const left = C.left(p, sel, today()), rm = room(sel, to, near); qty = Math.max(1, Math.min(qty, Math.max(1, left, have)));
    const b = C.quote(p, sel, qty, 'buy', t), sn = Math.min(qty, have), lots = C.peek(sel, sn, hs), s = sn ? C.quote(p, sel, sn, 'sell', t, lots) : null, gain = s ? Math.round(s.total - lots.reduce((q, l) => q + l.c * l.n, 0)) : 0;
    if (!dest || dest === p) dest = C.PL.find(q => q.id !== p).id; const e = C.estimate(p, sel, qty, dest, t), f = lots.map(fresh).find(x => x && x !== '新鲜'), no = left < qty ? (left ? `今天只剩 ${left} ${g.u}` : '今天拿完了') : rm < qty ? '装不下了' : wallet.money < b.total ? '钱不够' : '';
    return `<div class="main"><div class="list">${jobTip()}${dollTip()}${rows(p, true, hs, 'xt')}</div><div class="side"><div class="xt-sec" style="margin-top:0"><span>${g.n}</span><small>${g.rot ? '会坏：一天后每天掉 25%' : `${g.s > 1 ? '一件占 2 格' : '占 1 格'} · 放不坏`}</small></div>${chart(p, sel, true)}<div class="xt-why">${esc(C.why(p, sel, t).join('；'))}</div>
<div class="xt-qty"><button data-xt="q:-1" aria-label="少一件">−</button><b>${qty}</b><button data-xt="q:1" aria-label="多一件">＋</button><span>${g.u}</span><button data-xt="q:max" style="padding:0 10px">能买多少买多少</button></div>
${near ? `<div class="xt-chips">${hs.map(h => `<button class="xt-chip${to === h ? ' on' : ''}" data-xt="to:${h}">装${h === 'cart' ? '小推车' : '车上'} ${used(h)}/${capOf(h)}</button>`).join('')}</div>` : ''}
<div class="xt-chips">${C.PL.filter(q => q.id !== p).map(q => `<button class="xt-chip${dest === q.id ? ' on' : ''}" data-xt="d:${q.id}">送到${q.s}</button>`).join('')}</div>
<div class="xt-est ${e < 0 ? 'xt-up' : ''}">按昨天的行情，送到${C.place(dest).s}大约${e < 0 ? `要亏 ${yen(-e)}，想好再买` : `赚 ${yen(e)}`}</div>
<div class="xt-go"><button class="xt-big" data-xt="buy" ${no ? 'disabled' : ''}>买 ${qty} ${g.u}<small>${no || yen(b.total)}</small></button><button class="xt-big s" data-xt="sell" ${s ? '' : 'disabled'}>卖 ${sn || qty} ${g.u}<small>${s ? `${yen(s.total)}，${gain < 0 ? `亏 ${yen(-gain)}` : `赚 ${yen(gain)}`}` : '手里没有'}</small></button></div>
${f ? `<div class="xt-est xt-up">${f}</div>` : ''}${held(lots) ? `<div class="xt-est${s?.fee ? ' xt-up' : ''}">${held(lots)}${s?.fee ? '，卖价里已经扣掉' : ''}</div>` : ''}<div class="xt-msg${bad ? ' bad' : ''}" aria-live="polite">${esc(msg)}</div></div></div>`;
  }
  const sum = L => {const m = new Map(); for (const l of L) {const a = m.get(l.g) || {g: C.good(l.g), n: 0, c: 0, f: '', L: []}; a.L.push(l); a.n += l.n; a.c += l.c * l.n; const f = fresh(l); if (f && f !== '新鲜') a.f = f; m.set(l.g, a);} return [...m.values()];};
  const stuff = (L, btn) => sum(L).map(a => `<div class="xt-st">${ICON(a.g)}<div><b>${a.g.n} ×${a.n}</b><small>进价 ${yen(a.c / a.n)}${a.f ? ' · ' + a.f : ''}${held(a.L) ? '<br>' + held(a.L) : ''}</small></div>${btn(a.g.id)}</div>`).join('') || '<div class="xt-st"><div><small>空的</small></div></div>';
  function holdHTML(near, p, attr = 'xt') {
    const b = (k, t) => `<button data-${attr}="${k}">${t}</button>`;
    let h = `<div class="xt-sec"><span>小推车</span><small>${used('cart')} / ${R.walk} 格</small></div>${stuff(S.cart, g => (p ? b('in:cart:' + g, '寄存') : '') + (near ? b('mv:cart:car:' + g, '装车') : ''))}`;
    h += `<div class="xt-sec"><span>车上 · ${esc(carOf()?.n || '没有车')}</span><small>${used('car')} / ${carCap()} 格${near ? '' : S.car.length ? ' · 车不在旁边' : ' · 车开过来才能装'}</small></div>${stuff(S.car, g => near ? (p ? b('in:car:' + g, '寄存') : '') + b('mv:car:cart:' + g, '放小推车') : '')}`;
    if (p) {const owe = C.storeOwe(p, now()), L = S.store[p] ? S.store[p].lots : [], u = C.usedOf(L); h += `<div class="xt-sec"><span>寄存在这里</span><small>${u} / ${R.storeMax} 格${owe ? ` · 该付 ${yen(owe)}` : ''}</small></div>${stuff(L, g => b('out:' + g, '取出') + b('ss:' + g, '直接卖'))}<div class="xt-why xt-eq">前 ${R.storeFree} 格不收钱，多出来的每格每天 ${yen(R.storeFee)}。一批货放满 ${R.holdFree} 天后，每格每天另收囤货费 ${yen(R.holdFee)}，卖的时候扣。</div>`;}
    return h;
  }
  const TEACH = [['看牌子', '红的是比平时贵，绿的是比平时便宜。便宜的地方进货，贵的地方出货。'], ['带着走', '走路推小推车，能放 8 格。车停在旁边就能装车，车越大装得越多。'], ['路上', '有货的时候不能传送，公交、地铁、轮渡都能坐。不想带就寄存在掌柜这儿，8 格不收钱。']];
  function draw() {
    if (!cur) return; const p = cur.p, near = nearHolds(cur).length > 1; let h = `<div class="hd"><b>${p.n}</b><span>${p.boss}：${esc(p.say)}</span><button class="x" data-xt="x" aria-label="关上">✕</button></div>`;
    if (S.tut === 0) h += `<div class="main one"><div class="teach"><i>${step + 1}</i><h3>${TEACH[step][0]}</h3><p>${TEACH[step][1]}</p><button class="xt-big" data-xt="teach">${step < 2 ? '知道了' : '开始做买卖'}</button></div></div>`;
    else h += `<div class="bar"><button class="xt-tab${tab === 'deal' ? ' on' : ''}" data-xt="tab:deal">买卖</button><button class="xt-tab${tab === 'hold' ? ' on' : ''}" data-xt="tab:hold">搬货和寄存</button><span class="cap">钱 <b>${W()?.infinite ? '无限' : yen(wallet.money)}</b> · 小推车 <b>${used('cart')}/${R.walk}</b>${near || S.car.length ? ` · 车上 <b>${used('car')}/${carCap()}</b>` : ''}</span></div>${tab === 'deal' ? dealHTML() : `<div class="main one"><div class="list" style="grid-column:1/-1">${holdHTML(near, p.id)}<div class="xt-msg${bad ? ' bad' : ''}" aria-live="polite">${esc(msg)}</div></div></div>`}`;
    if (h === lastHTML) return; lastHTML = h; const a = el.querySelector('.list')?.scrollTop || 0, f = document.activeElement?.dataset?.xt; el.innerHTML = h; const L = el.querySelector('.list'); if (L) L.scrollTop = a; if (f) el.querySelector(`[data-xt="${f}"]`)?.focus({preventScroll: true});
  }
  function open(id) {const o = typeof id === 'string' ? pt(id) : id; if (!o) return; cur = o; tab = 'deal'; step = 0; msg = ''; qty = 1; lastHTML = ''; to = nearHolds(o).length > 1 ? 'car' : 'cart'; S.seen[o.id] = today(); save(); el.classList.add('on'); window.xmUI?.hold?.('trade'); try {document.exitPointerLock?.();} catch (e) {} draw(); el.querySelector('.xt-big,.xt-rw')?.focus({preventScroll: true});}
  function close() {if (!cur) return; cur = null; el.classList.remove('on'); window.xmUI?.release?.('trade');}
  const say = (r, ok) => {bad = !r.ok; msg = r.ok ? ok : r.msg || '不行'; save();};
  let tripK = '';
  // 跑完一趟（主线要听）：同一批货只发一次；要排在 trade_sell 前面，主线的替代算法才不会多记一次
  const trip = (r, more) => {for (const e of r.trips || []) ctx.emit?.('trade_trip', {...e, profit: e.profit + more});};
  function act(k) {
    const [a, b, c, d] = k.split(':'), p = cur?.id, t = now(), near = cur ? nearHolds(cur).length > 1 : carBy(P_(), 9), g = C.good(sel);
    if (a === 'x') return close();
    if (a === 'teach') {if (++step > 2) {step = 0; S.tut = 1; save();}}
    else if (a === 'tab') {tab = b; msg = '';} else if (a === 'g') {sel = b; qty = 1; msg = '';} else if (a === 'to') to = b; else if (a === 'd') dest = b;
    else if (a === 'q') {const left = C.left(p, sel, today()), m = Math.max(1, left, haveN(sel, nearHolds(cur))); if (b === 'max') {let n = Math.min(left, room(sel, to, near)); while (n > 1 && C.quote(p, sel, n, 'buy', t).total > wallet.money) n--; qty = Math.max(1, n);} else qty = Math.max(1, Math.min(m, qty + +b));}
    else if (a === 'buy' || a === 'job') {const n = a === 'job' ? 4 : qty, id = a === 'job' ? 'haixian' : sel, h = a === 'job' ? 'cart' : to, r = C.buy({p, g: id, n, to: h, cap: capOf(h), total: totalCap(near), now: t, wallet}); say(r, `买了 ${n} ${C.good(id).u}${C.good(id).n}，付了 ${yen(r.total || 0)}，放在${h === 'cart' ? '小推车' : '车'}上`);
      if (r.ok) {ctx.emit?.('trade_buy', {p, g: id, n}); if (a === 'job') {S.tut = 2; sel = 'haixian'; save(); ctx.quests?.navTo?.({x: (ctx._ferry?.FST[0].c || [])[0] ?? pt('gulangyu').x, z: (ctx._ferry?.FST[0].c || [])[1] ?? pt('gulangyu').z, n: '轮渡码头', d: '坐船去鼓浪屿', r: 20});}}}
    else if (a === 'sell' || a === 'jobend') {const hs = nearHolds(cur), job = a === 'jobend', id = job ? 'haixian' : sel, n = job ? 4 : Math.min(qty, haveN(sel, hs)), r = C.sell({p, g: id, n, from: hs, now: t, wallet}); let more = 0;
      if (r.ok && job) {more = C.firstJobPay(r.total, r.cost); if (more) {wallet.add(more, '鼓浪屿商行 · 头一单酬劳'); S.stat.profit += more;} S.tut = 3;} if (r.ok && r.away && tripK !== p + today() + Math.floor(t / 90)) {tripK = p + today() + Math.floor(t / 90); S.stat.trips++;}
      const z = (r.gain || 0) + more; say(r, `卖了 ${n} ${C.good(id).u}${C.good(id).n}，收到 ${yen((r.total || 0) + more)}，${z < 0 ? `亏 ${yen(-z)}` : `赚 ${yen(z)}`}`); if (r.ok) {trip(r, more); ctx.emit?.('trade_sell', {p, g: id, n, gain: z});}}
    else if (a === 'mv') say(C.move({g: d, n: 99, from: b, to: c, cap: capOf(c)}), c === 'car' ? '装到车上了' : '放到小推车上了');
    else if (a === 'in') say(C.stash({p, g: c, n: 99, from: b, now: t}), '寄存好了，回头来取');
    else if (a === 'out') {let r = {ok: false, msg: '装不下了，先卖掉一些'}, n = 0, fee = 0; for (const h of near ? ['car', 'cart'] : ['cart']) {const q = C.unstash({p, g: b, n: 99, to: h, cap: capOf(h), total: totalCap(near), now: t, wallet}); fee += q.fee || 0; if (q.ok) {n += q.n; r = q;} else if (!n) r = q;} say(r, `取出 ${n} ${C.good(b).u}${fee ? `，付了寄存费 ${yen(fee)}` : ''}`);}
    else if (a === 'dolls') {const v = dollPay(), ok = v > 0 && ctx.playLinks.sellDolls(v, cur.p.n); say({ok, msg: '一套还没齐'}, `一套娃娃卖了 ${yen(v)}`);}
    else if (a === 'ss') {const r = C.sellStored({p, g: b, n: C.countOf(S.store[p].lots, b), now: t, wallet}); say(r, `卖了 ${r.n} ${C.good(b).u}${C.good(b).n}，收到 ${yen(r.total || 0)}${r.fee ? `（扣了寄存费 ${yen(r.fee)}）` : ''}`); trip(r, 0);}
    last = last && C.loaded() && mode() === 'walk' ? {x: P_().x, y: P_().y, z: P_().z, yaw: P_().yaw} : last; hud(); if (cur) draw();
  }
  el.addEventListener('click', e => {const b = e.target.closest('[data-xt]'); if (!b || b.disabled) return; e.stopPropagation(); act(b.dataset.xt);});
  addEventListener('resize', () => cur && draw());

  // ================= 手机「行情」 =================
  let phP = null, phT = 'price';
  function phoneHTML() {
    const P = P_(), here = P && mode() === 'walk' ? pts.find(o => Math.hypot(P.x - o.x, P.z - o.z) < 45) : null; if (!phP) phP = here ? here.id : 'bashi'; const live = here && here.id === phP, near = carBy(P, 9), p = C.place(phP);
    let h = `<div class="xt"><div class="xt-chips"><button class="xt-tab${phT === 'price' ? ' on' : ''}" data-xtp="t:price">行情</button><button class="xt-tab${phT === 'hold' ? ' on' : ''}" data-xtp="t:hold">我的货</button></div>`;
    if (phT === 'price') h += `<div class="xt-chips">${C.PL.map(q => `<button class="xt-chip${phP === q.id ? ' on' : ''}" data-xtp="p:${q.id}">${q.s}</button>`).join('')}</div><div class="xt-sec"><span>${p.n}</span><small>${live ? '今天的价' : '<b class="xt-up">昨天</b>的价，到了才知道今天的'}</small></div>${rows(phP, live, ['cart', 'car'], 'xtp')}<div class="xt-go"><button class="xt-big" data-xtp="nav">在地图上标出来</button></div>`;
    else {h += holdHTML(near, null, 'xtp'); for (const q of C.PL) if (S.store[q.id]?.lots.length) h += `<div class="xt-sec"><span>寄存在${q.n}</span><small>该付 ${yen(C.storeOwe(q.id, now()))}</small></div>${stuff(S.store[q.id].lots, () => '')}`; if (S.drop) h += `<div class="xt-sec"><span>留在路上的货</span></div>${stuff(S.drop.lots, () => '')}<div class="xt-go"><button class="xt-big" data-xtp="navdrop">标出在哪</button></div>`; h += `<div class="xt-why xt-eq">跑了 ${S.stat.trips} 趟，一共${S.stat.profit < 0 ? '亏' : '赚'} ${yen(Math.abs(S.stat.profit))}。站到车旁边才能搬货。</div><div class="xt-msg${bad ? ' bad' : ''}">${esc(msg)}</div>`;}
    return h + '</div>';
  }
  ctx.phonePages = Object.assign(ctx.phonePages || {}, {trade: {title: '行情', html: phoneHTML}});
  document.getElementById('gphone')?.addEventListener('click', e => {const b = e.target.closest('[data-xtp]'); if (!b) return; e.stopPropagation(); const [k, v] = b.dataset.xtp.split(':');
    if (k === 't') {phT = v; msg = '';} else if (k === 'p') phP = v; else if (k === 'g') sel = sel === v ? '' : v; else if (k === 'mv') act(b.dataset.xtp);
    else if (k === 'nav') {const o = pt(phP); ctx.quests?.navTo?.({x: o.x, z: o.z, n: o.p.n, d: '找掌柜按 F', r: 6}); toast('标好了 · ' + o.p.n, '跟着箭头走'); ctx.phoneUI?.toggle(false); return;} else if (k === 'navdrop' && S.drop) {ctx.quests?.navTo?.({x: S.drop.x, z: S.drop.z, n: '留在路上的货', d: '走近按 F 捡起来', r: 4}); ctx.phoneUI?.toggle(false); return;} ctx.phoneUI?.render();});
  // 右边一列里的小牌子：有货才出现，点开看「我的货」
  const hd = document.createElement('button'); hd.id = 'xtHud'; hd.className = 'panel'; hd.onclick = e => {e.stopPropagation(); if (!ctx.phoneUI) return; ctx.phoneUI.toggle(true); phT = 'hold'; ctx.phoneUI.page = 'trade'; ctx.phoneUI.render();};
  function hud() {if (!hd.isConnected) (document.getElementById('hudR') || document.body).appendChild(hd); const on = C.loaded(); hd.style.display = on ? 'block' : 'none'; if (!on) return; const t = [S.cart.length ? `小推车 ${used('cart')}/${R.walk}` : '', S.car.length ? `车上 ${used('car')}/${carCap()}` : ''].filter(Boolean).join(' · '); if (hd.dataset.k !== t) {hd.dataset.k = t; hd.innerHTML = `带着货 · ${t}<small>不能传送 · 点这里看货</small>`;}}

  // ================= 按 F =================
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; pr.style.display = a ? 'flex' : 'none'; document.body.classList.toggle('xtnear', !!a); if (a) {pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;}};
  let hit = null, dropHit = false; const free = () => mode() === 'walk' && !cur && !ctx.cutscene && !ctx.phoneUI?.open && !ctx.ticketUI?.isOpen;
  (ctx.fTake = ctx.fTake || []).push(() => !!cur || !!hit || dropHit);
  addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || '')) return;
    if (cur) {if (e.code === 'Escape') {close(); e.preventDefault(); e.stopImmediatePropagation();} else if (!['Tab', 'Enter', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) {e.stopImmediatePropagation(); if (!e.ctrlKey && !e.metaKey && !/^F\d/.test(e.code)) e.preventDefault();} else e.stopPropagation(); return;}
    if (e.code !== 'KeyF' || e.repeat || !free()) return;
    if (hit) {open(hit); e.stopImmediatePropagation();}
    else if (dropHit) {const near = carBy(P_(), 9); let n = C.pickUp('cart', R.walk, totalCap(near)); if (near) n += C.pickUp('car', carCap(), totalCap(true)); toast(n ? `捡起 ${n} 件货` : '装不下了', n && !S.drop ? '都拿上了' : '剩下的还在原地'); showDrop(); save(); hud(); e.stopImmediatePropagation();}
  }, true);

  // ================= 重新打开页面：有货就接着上次的位置 =================
  let back = C.loaded() ? {at: S.cartPos, car: S.carPos} : null, backN = 0;
  function resume() {
    if (!back) return true; ctx._skipAutoHome = true; const P = P_(), d = drv(); if (!P || document.getElementById('load') || !ctx.street?.ST?.lanes?.length || mode() !== 'walk') {if (++backN > 7200) back = null; return !back;}
    if (d && back.car && !d.S.on) {d.placeOnRoad(back.car.x, back.car.z); d.park(true);} if (back.at && Math.hypot(P.x - back.at.x, P.z - back.at.z) > 60) (window.__v2?.walkAt || ctx.teleport)(back.at.x, back.at.z, P.yaw); back = null; return true;
  }

  // ================= 每帧 =================
  let slow = 0, sv = 0, tt = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    const P = P_(); if (!P || !resume()) return; tt += dt; watch(dt); cartStep(dt);
    if (free()) {let bd = 2.6; hit = null; for (const o of pts) {const d = Math.hypot(P.x - o.x, P.z - o.z); if (d < bd && Math.abs(P.y - o.y) < 2) {bd = d; hit = o;}} dropHit = !hit && !!S.drop && Math.hypot(P.x - S.drop.x, P.z - S.drop.z) < 2.5; if (hit) show(`找${hit.p.boss}做买卖`, hit.p.n); else if (dropHit) show('捡起留在这里的货'); else show();} else {hit = null; dropHit = false; show();}
    if (cur && (mode() !== 'walk' || Math.hypot(P.x - cur.x, P.z - cur.z) > 5)) close();
    slow -= dt; if (slow > 0) return; slow = .5; const cam = ctx.camera.position;
    for (const o of pts) {const d = Math.hypot(cam.x - o.x, cam.z - o.z), v = d < 170; if (o.g.parent !== scene) scene.add(o.g); o.g.visible = v; if (v) o.land(); if (v && d < 60) drawBoard(o);} if (cartG.parent !== scene) scene.add(cartG); if (dropG.parent !== scene) scene.add(dropG);
    hud(); if (cur) draw(); sv -= .5; if (sv <= 0 && C.loaded() && last) {sv = 2; const c = carSpot(); S.cartPos = {x: last.x, z: last.z}; S.carPos = c && (drv().parked || mode() === 'drive') ? {x: c.x, z: c.z} : S.carPos; save();}
  });

  // 带货坐鼓浪屿轮渡（xmmarks.js 售票时问）：10 元一程；头一单那趟不收钱；空手还是原价
  const fare = () => {if (!S.cart.length) return {}; const job = S.tut === 2 && S.cart.some(l => l.g === 'haixian' && l.at === 'bashi'); return job ? {one: 0, note: '头一单送货，这趟船票免费'} : {one: R.ferry, round: R.ferry * 2, note: `带货过海，船票 ${yen(R.ferry)} 一程`};};
  Object.assign(api, {fare, core: C, loaded: C.loaded, open, close, state: () => JSON.parse(JSON.stringify(S)), factor: (g, p, d) => {try {return C.factor(g, d == null ? now() : d * 1440, p);} catch (e) {return 1;}}, fishK: id => C.fishK(id, now()), fishSold: id => {C.fishSold(id, now()); save();}, points: pts, act, transit, _last: () => last});
  console.log('交易行：' + DATA.places.map(p => p.n).join('、'));
}
