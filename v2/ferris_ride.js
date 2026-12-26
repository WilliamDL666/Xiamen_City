// ---------- 坐摩天轮（玩法设计 2026-12-05，总策划第三期第 3 批 ①）----------
// 轮子、吊舱：生图建模 v2/ferris.js（ctx.ferris：cabinPos(i) 舱底中心、angle()、n；一圈约 2 分钟；吊舱 i 在最低点时 i/n·2π + angle ≡ −π/2）
// 站台、售票、排队、出口：地编 seaworld.js 的 ctx.places.seaworld.ferris = {platform, board, ticket, queue, exit}
// 文案：v2/data/content/shows.json 的 ferris（ticket 售票员、views 看点、top 最高点、end 下来）
// 流程：售票窗口按 F 买票（白天 ¥60、18:00 以后 ¥80，营业 09:00–23:00）→ 地上光柱带你走排队栏杆上站台 → 站到上客口按 F 排队，等下一个转到最低点的空舱
//   → 舱底比站台高 0.1 米：0.6 秒把你从站台送进舱里（抬一步）→ 转一圈，镜头钉在舱里、鼠标可以自由看
//   → 看向鼓浪屿、双子塔、邮轮中心、海沧大桥（傍晚是落日、夜里是灯海）那一边时，屏幕上方出一句看点；到最高点一句；转回最低点下舱、走到出口，再一句。
// 中途 Esc：工作人员让舱停一下、提前下来（不退票）。舱里收起底部工具栏、任务卡（body.xferris）；排队栏杆里白天多、夜里少站几个路人。
// 事件：ferris_ride（坐完一圈）、ferris_night（夜里坐完一圈）→ achv.js。对外 ctx.ferrisRide = {busy(), state()}
import {makeFolk} from './toyfolk.js?v=1012';

export async function makeFerrisRide(ctx) {
  const PI = Math.PI, TAU = PI * 2;
  const TX = await fetch('./data/content/shows.json?v=1012').then(r => r.json()).then(j => j.ferris).catch(() => null) || {};
  const pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const mday = () => {const G = ctx.game; return G && G.clock ? ((G.clock() % 1440) + 1440) % 1440 : 720;};
  const OPEN = [540, 1380], price = () => mday() >= 1080 ? 80 : 60;
  const SW = () => ctx.places && ctx.places.seaworld && ctx.places.seaworld.ferris;
  const LS = 'xm.ferris', S = (() => {try {return Object.assign({ticket: 0, rides: 0}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {ticket: 0, rides: 0};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};

  // ---- 界面：F 提示（和别的玩法一样的 .xprompt）、屏幕上方一行看点 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  // 舱里看风景：收起底部工具栏、右边任务卡和体力条，只留小地图、钱和时间（#mini、#hudw）和顶上的看点（总策划 12-05）
  {const st = document.createElement('style'); st.textContent = 'body.xferris #bar,body.xferris #help,body.xferris #where,body.xferris #xent,body.xferris #qarrow,body.xferris .xprompt,body.xferris #gst,body.xferris #qtrack,body.xferris #rcard{opacity:0!important;pointer-events:none!important;transition:opacity .3s}'; document.head.appendChild(st);}
  const top = document.createElement('div');
  top.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;max-width:min(560px,86vw);padding:10px 20px;border-radius:16px;background:rgba(255,250,240,.94);font:bold 17px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.18);text-align:center;display:none;transition:opacity .4s';
  document.body.appendChild(top);
  let topT = 0;
  const say = (t, sub = '') => {if (!t) return; top.innerHTML = t + (sub ? `<div style="font:13px 'Microsoft YaHei',sans-serif;color:#8a6a50;margin-top:2px">${sub}</div>` : ''); top.style.display = 'block'; top.style.opacity = '1'; topT = 5;};

  // ---- 看点：按名字从落脚点里找位置（找不到的就不出）----
  const spotAt = re => {const s = (ctx.spots || []).find(q => re.test(q.name)); return s ? [s.x, s.z] : null;};
  let BR = null;   // 海沧大桥：haicang_bridge.js 的 root 包围盒中心（算一次）
  const bridgeAt = () => {if (BR) return BR; const H = ctx.haicangBridge; if (!H || !H.root) return spotAt(/海沧大桥/); const b = new ctx.THREE.Box3().setFromObject(H.root), v = b.getCenter(new ctx.THREE.Vector3()); return BR = [v.x, v.z];};
  function views() {
    const m = mday(), night = m >= 1140 || m < 330, dusk = m >= 1020 && m < 1140, V = [];
    const T = ctx.towerA, tw = T && T.L2W ? T.L2W(0, 0) : null;
    const g = spotAt(/^日光岩$|^鼓浪屿$|鼓浪屿钢琴码头/), t = tw ? (Array.isArray(tw) ? tw : [tw.x, tw.z]) : spotAt(/双子塔/), c = spotAt(/东渡邮轮中心|国际邮轮中心/), h = bridgeAt(), z = spotAt(/^中山路步行街$|^中山路$/);
    if (g) V.push(['gulangyu', g]); if (t) V.push(['twin_towers', t]); if (c) V.push(['cruise', c]); if (h) V.push(['haicang_bridge', h]);
    if (dusk && g && h) V.push(['sunset', [(g[0] + h[0]) / 2, (g[1] + h[1]) / 2]]);   // 落日在西边：鼓浪屿和海沧大桥中间那个方向
    if (night && z) V.push(['night_city', z]);
    return V;
  }

  // ---- 坐 ----
  let ride = null;   // {i, phase: 'board' | 'ride' | 'off', t, acc, a0, seen, topSaid, hold, key, from}
  const lowAng = i => {const N = ctx.ferris.n; return (((-PI / 2 - i / N * TAU - ctx.ferris.angle()) % TAU) + TAU) % TAU;};   // 吊舱 i 还要转多少弧度到最低点
  function nextCabin() {const N = ctx.ferris.n; let best = 0, bd = 1e9; for (let i = 0; i < N; i++) {const d = lowAng(i); if (d > .02 && d < bd) {bd = d; best = i;}} return best;}
  function queueUp() {
    const F = SW(), P = ctx.__P; if (!F || !ctx.ferris) return;
    if (!S.ticket) {toast('先买票', '售票窗口在站台东边，排队栏杆旁边'); return;}
    S.ticket = 0; save();
    const i = nextCabin(), B = F.board;
    const hold = Pp => {if (!ride) return; const r = ride;
      if (r.phase === 'wait') {Pp.x = B.x; Pp.z = B.z; Pp.y = B.y; return;}
      const c = ctx.ferris.cabinPos(r.i), eye = 1.9;   // 眼睛离舱底 1.9 米：玻璃在舱底以上 0.7~2.35 米，低了会被舱壁挡住下半个画面
      if (r.phase === 'board') {const f = Math.min(1, r.t / .6); Pp.x = B.x + (c.x - B.x) * f; Pp.z = B.z + (c.z - B.z) * f; Pp.y = B.y + (c.y + eye - 1.62 - B.y) * f + Math.sin(f * PI) * .12; return;}
      Pp.x = c.x; Pp.z = c.z; Pp.y = c.y + eye - 1.62;};
    (ctx.onWalk = ctx.onWalk || []).push(hold);
    const key = e => {if (!ride) return;
      if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); finish(true);}
      else if (e.code === 'KeyF' || e.code === 'KeyE') {e.stopImmediatePropagation(); e.preventDefault();}};   // 舱里不触发别的互动
    addEventListener('keydown', key, true);
    ride = {i, phase: 'wait', t: 0, acc: 0, seen: {}, topSaid: false, hold, key, night: mday() >= 1140 || mday() < 330};
    P.x = B.x; P.z = B.z; P.y = B.y; P.yaw = B.yaw;
    show(); say('排队等下一个吊舱', `${ctx.ferris.n} 个吊舱轮流到站 · 大约 ${Math.ceil(lowAng(i) / (TAU / 120))} 秒`);
    if (ctx.quests && ctx.quests.navTo) ctx.quests.navTo(null);
  }
  function finish(early) {
    const r = ride; if (!r) return; ride = null;
    ctx.onWalk = (ctx.onWalk || []).filter(f => f !== r.hold); removeEventListener('keydown', r.key, true); document.body.classList.remove('xferris');
    const F = SW(), P = ctx.__P, X = F.exit;
    P.x = X.x; P.z = X.z; P.y = X.y; P.yaw = X.yaw; P.pitch = 0;
    if (early) {say('提前下来了', '工作人员让舱停了一下，票就不退了');}
    else {S.rides++; save(); emit('ferris_ride', S.rides); if (r.night) emit('ferris_night', 1); say(pick(TX.end) || '一圈到了，慢点下', '海上世界摩天轮 · 出口');}
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1);
    if (topT > 0) {topT -= dt; if (topT <= .4) top.style.opacity = '0'; if (topT <= 0) top.style.display = 'none';}
    if (!ride || !ctx.ferris) return;
    const r = ride; r.t += dt;
    if (r.phase === 'wait') {if (lowAng(r.i) < .03 || lowAng(r.i) > TAU - .2) {r.phase = 'board'; r.t = 0; r.a0 = ctx.ferris.angle(); say('上舱', '舱底比站台高一点，抬脚 · 鼠标可以四处看 · Esc 提前下');}
      return;}
    if (r.phase === 'board' && r.t >= .6) {r.phase = 'ride'; r.t = 0; document.body.classList.add('xferris');}
    // 转了多少：angle 一直往上加，绕回 0 时补 2π
    const a = ctx.ferris.angle(); let d = a - r.a0; if (d < -PI) d += TAU; r.acc += d; r.a0 = a;
    if (r.phase !== 'ride') return;
    if (r.acc >= TAU - .01) {finish(false); return;}
    const c = ctx.ferris.cabinPos(r.i), F = SW(), hubY = F.hub.y, high = (c.y + 3.1 - (hubY - F.R)) / (2 * F.R);   // 按挂点算（舱底比挂点低 3.1 米）：0 最低、1 最高
    if (!r.topSaid && high > .97) {r.topSaid = true; say(pick(TX.top) || '到最高点了', `离地大约 ${Math.round(c.y - (F.board.y - 1.8))} 米`); return;}
    if (high < .3 || topT > 1.5) return;
    // 看向哪边：镜头水平朝向（yaw：0 是 +z）和看点方位差 25° 以内
    const P = ctx.__P, fx = Math.sin(P.yaw), fz = Math.cos(P.yaw);
    for (const [k, [x, z]] of views()) {if (r.seen[k] || !(TX.views && TX.views[k])) continue; const dx = x - c.x, dz = z - c.z, L = Math.hypot(dx, dz); if (L < 1) continue;
      // 朝向约定：P.yaw = atan2(dx, dz) 就是看向 (dx, dz)（和 wear.js、sports.js 摆镜头一样）
      const dot = (fx * dx + fz * dz) / L; if (dot > Math.cos(25 / 180 * PI)) {r.seen[k] = true; say(pick(TX.views[k]), `约 ${L > 1000 ? (L / 1000).toFixed(1) + ' 公里' : Math.round(L) + ' 米'}`); break;}}
  });

  // ---- 排队栏杆里的路人（总策划 12-05）：地编 queue 是 4 道之字形，每道两个端点；每道摆 6 个位置，白天站满七成、夜里两成，没开门不站 ----
  let QF = null, QS = [], qT = 0;
  function makeQueue() {const F = SW(); if (!F || !F.queue || F.queue.length < 2) return;
    const items = []; for (let k = 0; k + 1 < F.queue.length; k += 2) {const a = F.queue[k], b = F.queue[k + 1], ry = Math.atan2(a.x - b.x, a.z - b.z);   // 往上客口那头走：每道从 b 走向 a（之字形，下一道反过来）
      for (let j = 0; j < 6; j++) {const f = (j + .5) / 6; items.push({x: a.x + (b.x - a.x) * f, y: a.y, z: a.z + (b.z - a.z) * f, ry: k % 4 ? ry + PI : ry, v: 200 + items.length});}}
    QF = makeFolk(ctx.THREE).crowd(ctx.scene, items, 'stand'); QS = items.map((it, i) => ({it, r: (Math.sin(i * 91.7 + 13.1) * 43758.5) % 1, on: null}));}
  (ctx.onFrame = ctx.onFrame || []).push(dt => {qT -= dt || 0; if (qT > 0) return; qT = 2;
    const F = SW(), cam = ctx.camera && ctx.camera.position; if (!F || !cam || Math.hypot(cam.x - F.hub.x, cam.z - F.hub.z) > 400) return;
    if (!QF) {makeQueue(); if (!QF) return;}
    const m = mday(), open = m >= OPEN[0] && m < OPEN[1], fill = !open ? 0 : (m >= 1140 || m < 360) ? .22 : .7;
    QS.forEach((q, i) => {const on = Math.abs(q.r) < fill; if (on === q.on) return; q.on = on; const it = q.it; QF.set(i, it.x, on ? it.y : it.y - 8, it.z, it.ry, on ? 1 : .01);});
    for (const im of QF.ims) im.instanceMatrix.needsUpdate = true;});

  // ---- 走近售票窗口 / 上客口按 F ----
  let near = null;
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || ride || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const F = SW(), m = mday();
    if (near === 'ticket') {
      if (m < OPEN[0] || m >= OPEN[1]) {toast('摩天轮还没开', '09:00 – 23:00 营业'); return;}
      {const w = ctx.weather && ctx.weather.closed && ctx.weather.closed('ferris'); if (w) {toast('摩天轮暂停', w); return;}}   // 地编 天气：暴雨停业
      if (S.ticket) {toast('票已经买好了', '走排队栏杆上站台，到上客口按 F'); return;}
      const p = price(); if (!ctx.wallet || !ctx.wallet.spend(p)) {toast('钱不够', `一张票 ¥${p}`); return;}
      S.ticket = 1; save(); say(pick(TX.ticket) || '票拿好，慢慢上，不急', `摩天轮票 ¥${p} · 走排队栏杆上站台`);
      if (ctx.quests && ctx.quests.navTo) ctx.quests.navTo({x: F.board.x, z: F.board.z, n: '摩天轮上客口', d: '走排队栏杆上站台，站到上客口按 F', r: 1.5});
    } else if (near === 'board') queueUp();
  }, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    look -= dt || 0; if (look > 0) return; look = .2;
    const F = SW(), P = ctx.__P; near = null;
    if (ride || !F || !P || !(ctx.getMode && ctx.getMode() === 'walk') || Math.hypot(P.x - F.hub.x, P.z - F.hub.z) > 80) {if (!ride) show(); return;}
    if (Math.hypot(P.x - F.ticket.x, P.z - F.ticket.z) < 2.2 && Math.abs(P.y - F.ticket.y) < 1.5) {near = 'ticket'; const m = mday();
      show(S.ticket ? '摩天轮 · 票已买好' : `买摩天轮票 · ¥${price()}`, m < OPEN[0] || m >= OPEN[1] ? '09:00 – 23:00 营业' : S.ticket ? '去站台上客口按 F' : '白天 ¥60 · 18:00 以后 ¥80 · 一圈约 2 分钟');}
    else if (Math.hypot(P.x - F.board.x, P.z - F.board.z) < 2.5 && Math.abs(P.y - F.board.y) < 1.2 && ctx.ferris) {near = 'board'; show('坐摩天轮', S.ticket ? '排队等下一个吊舱' : '先去售票窗口买票');}
    else show();
  });
  setTimeout(() => {const F = SW(); if (!F || !ctx.spots) return; const n = '海上世界摩天轮 · 售票处';
    if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '摩天轮 · 买票、排队、坐一圈（约 2 分钟）', x: F.ticket.x, z: F.ticket.z, yaw: F.ticket.yaw});}, 4000);
  return ctx.ferrisRide = {busy: () => !!ride, state: () => ({ticket: S.ticket, rides: S.rides, riding: ride && ride.phase})};
}
