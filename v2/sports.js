// ---------- 体育运动（玩法设计 2026-12-04，总策划插队，用户：「体育中心，还有厦大的操场……有一些体育运动可以参与。这个先做」）----------
// 设计：docs/会话笔记/总策划-体育运动设计.md。第一批先做上弦场能玩的两项：跑圈计时、点球大战（投篮、游泳、广场舞等体育中心搭好再加）。
// 点位读地编的 ctx.sports.tracks / pitches（格式见下面 trackOf 和 fallback）；还没给的时候用 world.json 里上弦场那块场地（lmk.xianchang）算一条标准 400 米跑道和一个球门占位。
// 界面全用 UI设计 的 sportsui.js（docs/会话笔记/UI设计-组件用法.md 第 10 节）：sportMode、countdown、sportHud、dirPick、charge、sportResult；手机「运动」App 读 ctx.sports.stats()。
// 道具：生图建模的 assets/bld/sport_soccer_ball.glb、sport_soccer_goal.glb（没加载好就先用简单几何体）。
// 都在场景里玩（B 模式）：跑圈是真的在跑道上跑（Shift 冲刺每秒扣 2.6 体力，体力 8 以下跑不动，要分配）；点球站在点球点后面，选格子、按住空格蓄力、松开射门。
// 奖励：个人最好（存 xm.sports）；每项第一次打破自己的纪录给 ¥20；玩完一次「神清气爽」：接下来 2 小时（游戏时间）体力上限 +10（game.js 的 fresh）。
// 12-05 加了 60 秒投篮、游泳（体育中心游泳馆）、广场舞（体育中心广场 19–21 点），节奏条用外包 rhythm.js。
// 事件：sport {id: 'run' | 'pk' | 'hoop' | 'swim' | 'dance', ...}（每日委托）、sport_run（跑完一次）、sport_pk5（点球 5 罚全中）、sports（成绩变了，「运动」App 刷新）。
import {inShuttle,playHint} from './court_places.js?v=1012';
import {newKit,drillPlayer,guardPose} from './football_kit.js?v=1012';
import {makeToy} from './toy.js?v=1012';
import {openRhythm} from './rhythm.js?v=1012';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export function makeSports(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI, TOY = makeToy(THREE);
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const Y = (x, z) => ctx.ground(x, z);
  const UI = () => window.xmUI || {};
  const LS = 'xm.sports', S = (() => {try {return Object.assign({best: {}, cnt: {}, paid: {}}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {best: {}, cnt: {}, paid: {}};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const fmt = t => UI().fmtTime ? UI().fmtTime(t) : (t >= 60 ? Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1) : t.toFixed(1));

  // ---- 道具模型（生图建模）：先简单几何体，glb 到了再换 ----
  const GL = new GLTFLoader(), GLB = {};
  const glb = name => GLB[name] || (GLB[name] = GL.loadAsync(`../assets/bld/${name}.glb`).then(g => {g.scene.traverse(o => {if (o.isMesh) {o.castShadow = true; o.receiveShadow = true; [].concat(o.material).forEach(m => {if (m) m.userData.toy = true;});}}); return g.scene;}).catch(e => {console.warn('运动道具', name, e); return null;}));

  // ---- 场地 ----
  // 跑道两种写法：标准跑道 {cx, cz, ax, az, L, R, laneW, lanes, start}（第一道丈量线；从上往下看逆时针跑，先跑 +a 方向那条直道），或折线 {line: [[x, z], ...]}
  function fallback() {
    const r = ctx.W && ctx.W.lmk && ctx.W.lmk.xianchang; if (!r || r.length < 3) return null;
    let cx = 0, cz = 0; for (const [x, z] of r) {cx += x; cz += z;} cx /= r.length; cz /= r.length;
    let sxx = 0, szz = 0, sxz = 0; for (const [x, z] of r) {sxx += (x - cx) ** 2; szz += (z - cz) ** 2; sxz += (x - cx) * (z - cz);}
    const ang = .5 * Math.atan2(2 * sxz, sxx - szz), ax = Math.cos(ang), az = Math.sin(ang), y = Y(cx, cz);
    const gx = cx + ax * 52, gz = cz + az * 52, sx = gx - ax * 11, sz = gz - az * 11;   // 球门在长轴 +a 那头（场地长 ~112 米），点球点在门前 11 米
    return {fb: true, tracks: [{id: 'xsc', n: '厦大上弦场', cx, cz, y, ax, az, L: 84.39, R: 36.8, laneW: 1.22, lanes: 6, start: 0}],
      pitches: [{id: 'xsc', n: '上弦场足球场', spot: {x: sx, z: sz, y, yaw: Math.atan2(ax, az)}, goal: {x: gx, z: gz, y, yaw: Math.atan2(-ax, -az), w: 7.32, h: 2.44}}]};
  }
  const SP = () => {const D = ctx.sports; return D && ((D.tracks || []).length || (D.pitches || []).length) ? D : (SP.fb || (SP.fb = fallback()));};
  function trackOf(t) {   // → {P 一圈长, at(s, lat) → [x, z], proj(x, z) → [s, lat]}
    if (t._k) return t._k;
    if (t.line) {const L = t.line, cum = [0]; for (let i = 1; i <= L.length; i++) {const a = L[i - 1], b = L[i % L.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));}
      const P = cum[L.length];
      return t._k = {P, lanes: t.lanes || 6, laneW: t.laneW || 1.22, y: t.y,
        at(s, lat) {s = ((s % P) + P) % P; let i = 0; while (i < L.length - 1 && cum[i + 1] < s) i++; const a = L[i], b = L[(i + 1) % L.length], l = cum[i + 1] - cum[i] || 1, f = (s - cum[i]) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
          return [a[0] + (b[0] - a[0]) * f + dz * lat, a[1] + (b[1] - a[1]) * f - dx * lat];},
        proj(x, z) {let best = [1e9, 0, 0]; for (let i = 0; i < L.length; i++) {const a = L[i], b = L[(i + 1) % L.length], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, f = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), px = a[0] + dx * f, pz = a[1] + dz * f, d = Math.hypot(x - px, z - pz);
          if (d < best[0]) best = [d, cum[i] + f * Math.sqrt(l2), ((x - px) * dz - (z - pz) * dx) / Math.sqrt(l2)];} return [best[1], best[2]];}};}
    const {cx, cz, L, R} = t, ux = t.ax, uz = t.az, nx = uz, nz = -ux, P = 2 * L + 2 * PI * R, s0 = t.start || 0;   // n：跑的方向的左手边（逆时针往里拐）
    const raw = (s, lat) => {s = ((s % P) + P) % P; const r = R + lat;
      if (s < L) {const a = s - L / 2; return [cx + ux * a - nx * r, cz + uz * a - nz * r];}
      if (s < L + PI * R) {const th = (s - L) / R, c1x = cx + ux * L / 2, c1z = cz + uz * L / 2; return [c1x + r * (-nx * Math.cos(th) + ux * Math.sin(th)), c1z + r * (-nz * Math.cos(th) + uz * Math.sin(th))];}
      if (s < 2 * L + PI * R) {const a = L / 2 - (s - L - PI * R); return [cx + ux * a + nx * r, cz + uz * a + nz * r];}
      const th = (s - 2 * L - PI * R) / R, c2x = cx - ux * L / 2, c2z = cz - uz * L / 2; return [c2x + r * (nx * Math.cos(th) - ux * Math.sin(th)), c2z + r * (nz * Math.cos(th) - uz * Math.sin(th))];};
    return t._k = {P, lanes: t.lanes || 6, laneW: t.laneW || 1.22, y: t.y,
      at: (s, lat) => raw(s + s0, lat),
      proj(x, z) {const dx = x - cx, dz = z - cz, a = dx * ux + dz * uz, b = dx * nx + dz * nz; let s, lat;
        if (Math.abs(a) <= L / 2) {if (b < 0) {s = a + L / 2; lat = -b - R;} else {s = L + PI * R + (L / 2 - a); lat = b - R;}}
        else if (a > L / 2) {const p = a - L / 2; s = L + Math.atan2(p, -b) * R; lat = Math.hypot(p, b) - R;}
        else {const p = a + L / 2; s = 2 * L + PI * R + Math.atan2(-p, b) * R; lat = Math.hypot(p, b) - R;}
        return [((s - s0) % P + P) % P, lat];}};
  }

  // ---- 共用 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  // 选距离这类小选项：屏幕下方一条（sportsui 没有这个组件）
  const pick = document.createElement('div'); pick.className = 'panel';
  pick.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:12px 18px;border-radius:16px;background:rgba(255,250,240,.95);font:15px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.2);display:none;text-align:center;line-height:1.8';
  document.body.appendChild(pick);
  // 记成绩：better(a, b) 说明 a 比 b 好；第一次打破自己的纪录给 ¥20；玩完一次都「神清气爽」
  function record(key, val, better, label) {
    const old = S.best[key], newBest = old == null || better(val, old); let paid = 0;
    if (newBest) {S.best[key] = val; if (old != null && !S.paid[key]) {S.paid[key] = 1; paid = 20; ctx.wallet && ctx.wallet.add(20, `运动 · ${label}破纪录`);}}
    S.cnt[key] = (S.cnt[key] || 0) + 1; save(); emit('sports');
    const G = ctx.game; if (G && G.fresh) G.fresh(120);
    return {newBest, old, paid};
  }
  let busy = null;   // 正在玩的：'run' | 'pk'
  const hold = (x, z, y, yaw, pitch) => {const f = Pp => {Pp.x = x; Pp.z = z; if (y != null) Pp.y = y; if (yaw != null) Pp.yaw = yaw; if (pitch != null) Pp.pitch = pitch;}; (ctx.onWalk = ctx.onWalk || []).push(f); return () => {ctx.onWalk = (ctx.onWalk || []).filter(g => g !== f);};};
  const bub = () => {const W_ = 384, H_ = 96, [cv, q] = ctx.cv(W_, H_), tex = ctx.ctex(cv, false), m = new THREE.SpriteMaterial({map: tex, transparent: true, depthTest: false}); m.userData.toy = true;
    const s = new THREE.Sprite(m); s.scale.set(1.7, .425, 1); s.position.y = 1.55; s.renderOrder = 6; s.visible = false;
    s.userData.draw = t => {q.clearRect(0, 0, W_, H_); if (!t) {s.visible = false; tex.needsUpdate = true; return;} s.visible = true; q.font = 'bold 30px "Microsoft YaHei",sans-serif';
      const w = Math.min(W_ - 8, q.measureText(t).width + 36), x0 = (W_ - w) / 2; q.fillStyle = 'rgba(255,253,245,.96)'; q.beginPath(); q.roundRect ? q.roundRect(x0, 4, w, 70, 20) : q.rect(x0, 4, w, 70); q.fill();
      q.beginPath(); q.moveTo(W_ / 2 - 10, 74); q.lineTo(W_ / 2 + 10, 74); q.lineTo(W_ / 2, 90); q.fill(); q.fillStyle = '#3a2a20'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(t, W_ / 2, 40); tex.needsUpdate = true;};
    return s;};
  const sprintKeys = {ShiftLeft: false, ShiftRight: false};
  addEventListener('keydown', e => {if (e.code in sprintKeys) sprintKeys[e.code] = true;}); addEventListener('keyup', e => {if (e.code in sprintKeys) sprintKeys[e.code] = false;});

  // =================== 跑圈计时 ===================
  function startRun(t, k) {
    const outer = t.id === 'tyzx_outer', lapLength = outer ? k.P : 400;
    const meters = n => Math.round(n*lapLength);
    busy = 'run'; const P = ctx.__P, [sx, sz] = k.at(0, .6), dir = k.at(4, .6), yaw = Math.atan2(dir[0] - sx, dir[1] - sz);
    let phase = 'pick', dist = 0, sPrev = 0, time = 0, outT = 0, target = 400, lap = 1, lapT0 = 0, laps = [], pacer = null, ended = false, hud = null;
    let unhold = hold(sx, sz, null, yaw, 0);
    UI().sportMode && UI().sportMode(true);
    pick.style.display = 'block'; pick.innerHTML = `<b>${t.n} · 跑圈计时</b><br><kbd>1</kbd> ${meters(1)} 米（${S.best['run'+meters(1)] ? '最好 ' + fmt(S.best['run'+meters(1)]) : '还没跑过'}）　<kbd>2</kbd> ${meters(2)} 米（${S.best['run'+meters(2)] ? '最好 ' + fmt(S.best['run'+meters(2)]) : '还没跑过'}）<br><small>Shift 冲刺扣体力，体力 8 以下就跑不动了 · Esc 不跑了</small>`;
    function go(m) {target = m; phase = 'cd'; pick.style.display = 'none';
      if (Math.random() < .55) {const av = newKit?drillPlayer(ctx,false):TOY.chibi({shirt: ['#2f6fb3', '#e0463c', '#5fbf7f'][Math.floor(Math.random() * 3)], pants: '#2a2f3a', hair: '#1d1a18'}); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); const b = bub(); if(newKit)b.position.y=2.05; av.add(b);
        const [px, pz] = k.at(0, .6 + k.laneW); av.position.set(px, Y(px, pz), pz); av.rotation.y = yaw; scene.add(av); pacer = {av, b, s: 0, v: 5.3 + Math.random() * .6, bT: 2.5}; b.userData.draw('一起跑！');}
      const start = () => {if (ended) return; if (unhold) {unhold(); unhold = null;} phase = 'run'; time = 0; [sPrev] = k.proj(P.x, P.z); dist = 0;
        hud = UI().sportHud ? UI().sportHud({icon: '🏃', title: `${t.n} · ${target} 米`}) : null;};
      if (UI().countdown) UI().countdown(3, start, '开跑！'); else start();}
    const key = e => {if (ended) return;
      if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); end('quit'); return;}
      const m = /^(?:Digit|Numpad)([12])$/.exec(e.code); if (m && phase === 'pick') {e.stopImmediatePropagation(); e.preventDefault(); go(meters(+m[1]));}};
    addEventListener('keydown', key, true);
    function frame(dt) {if (ended) return; dt = Math.min(dt || 0, .1);
      if (phase !== 'run') return;
      time += dt; const [s, lat] = k.proj(P.x, P.z); let ds = s - sPrev; if (ds > k.P / 2) ds -= k.P; if (ds < -k.P / 2) ds += k.P; sPrev = s; dist += ds;
      const inBand = lat > -1.5 && lat < k.lanes * k.laneW + 1.5; outT = inBand ? 0 : outT + dt;
      if (outT > 3) {toast('离开跑道了', '这次成绩不算（抄近路可不行）'); end('out'); return;}
      if (dist >= lap * lapLength && lap * lapLength < target - .5) {laps.push(time - lapT0); lapT0 = time; lap++;}
      if (pacer) {pacer.s += pacer.v * dt; const [px, pz] = k.at(Math.min(pacer.s, target + 15), .6 + k.laneW), a = pacer.av.position, d0x = px - a.x, d0z = pz - a.z; a.set(px, Y(px, pz), pz); if (Math.hypot(d0x, d0z) > .01) pacer.av.rotation.y = Math.atan2(d0x, d0z);
        const L = pacer.av.userData.legs; if(newKit) pacer.av.userData.pose?.(pacer.s<target+15?'run':'idle',pacer.s/(.372*pacer.av.scale.z),0,.372); else if (L && pacer.s < target + 15) {const w = Math.sin(time * 14) * .7; L[0].rotation.x = w; L[1].rotation.x = -w;}
        if (pacer.bT > 0 && (pacer.bT -= dt) <= 0) pacer.b.userData.draw('');
        if (pacer.s >= target && !pacer.done) {pacer.done = true; pacer.b.userData.draw(dist < target ? '我先到啦！' : '你好快！'); pacer.bT = 3;}}
      const best = S.best['run' + target], G = ctx.game, cap = G && G.stCap ? G.stCap() : 100, st = G && G.S ? G.S.st : 100;
      if (hud) hud.set({time, best: best || null, lap: Math.min(lap, Math.round(target / lapLength)), laps: Math.round(target / lapLength), lapTimes: laps.slice(), stamina: Math.max(0, Math.min(1, st / cap)),
        sprint: (sprintKeys.ShiftLeft || sprintKeys.ShiftRight) && (!ctx.canRun || ctx.canRun()), pace: best ? (time < best * Math.max(0, dist) / target ? 'ahead' : 'behind') : undefined,
        extra: [['还剩', Math.ceil(Math.max(0, target - dist)) + ' 米']]});
      if (dist >= Math.round(target/lapLength)*lapLength) end('done');}
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    function end(why) {if (ended) return; ended = true; busy = null;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); if (unhold) unhold(); pick.style.display = 'none'; if (hud) hud.close();
      if (pacer) {const p = pacer; setTimeout(() => {scene.remove(p.av);p.av.userData.disposeRig?.();p.b.material.map.dispose();p.b.material.dispose()}, why === 'done' ? 4000 : 0);}
      UI().sportMode && UI().sportMode(false);
      if (why !== 'done') return;
      laps.push(time - lapT0);
      const r = record('run' + target, +time.toFixed(1), (a, b) => a < b, `${target} 米`);
      emit('sport', {id: 'run', dist: target, time, where: t.id}); emit('sport_run', t.id);
      const rows = [['距离', target + ' 米']].concat(laps.length > 1 ? laps.map((l, i) => [`第 ${i + 1} 圈`, fmt(l)]) : []).concat([['个人最好', fmt(S.best['run' + target])]]);
      if (UI().sportResult) UI().sportResult({icon: '🏃', title: `${t.n} · ${target} 米`, main: fmt(time), sub: r.newBest ? (r.old != null ? `比原来快了 ${fmt(r.old - time)}` : '第一次的成绩记下了') : `离最好还差 ${fmt(time - S.best['run' + target])}`,
        rows, record: r.newBest && r.old != null, prize: r.paid || 0, line: '神清气爽：接下来 2 小时体力上限 +10', onClose: () => {}});
      else toast(`${target} 米 · ${fmt(time)}`, r.newBest ? '个人最好！' : '');}
  }

  // =================== 点球大战 ===================
  function startPK(pt) {
    busy = 'pk'; const P = ctx.__P, g = pt.goal, sp = pt.spot, gy = g.y != null ? g.y : Y(g.x, g.z), spy = sp.y != null ? sp.y : Y(sp.x, sp.z);
    const fx = Math.sin(sp.yaw), fz = Math.cos(sp.yaw), rx = Math.cos(sp.yaw), rz = -Math.sin(sp.yaw);   // f 朝球门，r 往右（从罚球的人看过去）
    const root = new THREE.Group(); root.name = 'pk'; scene.add(root);
    // 球门：地编的场地还没摆的时候，用生图建模的 sport_soccer_goal.glb（门口朝 +Z，原点在球门线中点），没到先用白柱子
    if (SP().fb && !g.built) {const wm = new THREE.MeshStandardMaterial({color: '#f4f2ea', roughness: .5}); wm.userData.toy = true; const gx = new THREE.Group(); gx.position.set(g.x, gy, g.z); gx.rotation.y = g.yaw; root.add(gx);
      for (const s of [-1, 1]) {const post = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, g.h, 10), wm); post.position.set(s * g.w / 2, g.h / 2, 0); gx.add(post);}
      const cb = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, g.w + .12, 10), wm); cb.rotation.z = PI / 2; cb.position.set(0, g.h, 0); gx.add(cb);
      glb('sport_soccer_goal').then(m => {if (!m || !root.parent) return; while (gx.children.length) gx.remove(gx.children[0]); gx.add(m.clone());});}
    const keeper = newKit?drillPlayer(ctx,true):TOY.chibi({shirt: '#f2c14e', pants: '#2a2f3a', hair: '#1d1a18'}); if(!newKit)keeper.scale.setScalar(1.35); keeper.position.set(g.x, gy, g.z); keeper.rotation.y = sp.yaw + PI; keeper.traverse(o => {if (o.isMesh) o.castShadow = true;}); root.add(keeper);
    const kb = bub(); kb.position.y = newKit?2.05:1.4; keeper.add(kb);
    const ball = new THREE.Group(); root.add(ball);
    {const bm = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .45}); bm.userData.toy = true; const b0 = new THREE.Mesh(new THREE.SphereGeometry(.11, 18, 12), bm); b0.castShadow = true; ball.add(b0);
      glb('sport_soccer_ball').then(m => {if (!m || !root.parent) return; ball.remove(b0); ball.add(m.clone());});}
    const ringM = new THREE.MeshBasicMaterial({color: '#ffcf3a', transparent: true, opacity: .9, depthTest: false, side: THREE.DoubleSide}); ringM.userData.toy = true;
    const ring = new THREE.Mesh(new THREE.RingGeometry(.28, .38, 28), ringM); ring.renderOrder = 7; ring.rotation.y = sp.yaw; ring.visible = false; root.add(ring);
    const eyeX = sp.x - fx * 2.2, eyeZ = sp.z - fz * 2.2;
    const unhold = hold(eyeX, eyeZ, spy, sp.yaw, -.08);
    UI().sportMode && UI().sportMode(true);
    const hud = UI().sportHud ? UI().sportHud({icon: '⚽', title: `${pt.n} · 点球大战`}) : null;
    let k = 0, goals = 0, h = 0, v = 0, phase = 'aim', fl = null, res = [], hist = [], ended = false, dp = null, ch = null;
    const tgt = () => [g.x + rx * h * (g.w / 2 - .75), gy + (v ? g.h - .45 : .45), g.z + rz * h * (g.w / 2 - .75)];
    let pkT = 0;   // 计时牌的大字放这一轮用了多久（计时牌一定会显示时间）
    const drawHud = () => {if (hud) hud.set({time: pkT, extra: [['第几罚', `${Math.min(k + 1, 5)} / 5`], ['进球', `${goals}`], ['战绩', [0, 1, 2, 3, 4].map(i => i < res.length ? (res[i] ? '⚽' : '❌') : '○').join('')]].concat(S.best.pk != null ? [['最好', S.best.pk + ' 个']] : [])});};
    // 一罚：先选格子（0~5，左上到右下：上排是高球），再蓄力
    function aim() {phase = 'aim'; ball.position.set(sp.x, spy + .11, sp.z); keeper.position.set(g.x, gy, g.z); keeper.rotation.z = 0; ring.visible = false; drawHud();
      if (!UI().dirPick) {h = [-1, 0, 1][Math.floor(Math.random() * 3)]; v = 0; charge(); return;}
      dp = UI().dirPick({cols: 3, rows: 2, onPick(i) {dp = null; if (ended) return; h = (i % 3) - 1; v = i < 3 ? 1 : 0; ring.visible = true; charge();}});}
    function charge() {phase = 'charge';
      if (!UI().charge) {shoot(.7); return;}
      ch = UI().charge({label: '射门力度', sweet: [.4, .88], onRelease(p) {ch = null; if (!ended) shoot(p);}});}
    function shoot(pwr) {phase = 'fly'; ring.visible = false;
      const over = pwr > .95, weak = pwr < .3, freq = [-1, 0, 1].map(d => hist.filter(x => x === d).length), fav = freq.indexOf(Math.max(...freq)) - 1;
      const guess = Math.random() < .12 + .14 * k, dh = guess && hist.length ? fav : [-1, 0, 1][Math.floor(Math.random() * 3)];   // 越到后面越会猜你爱往哪边踢
      hist.push(h);
      let out = 'goal'; if (over) out = 'over'; else if (dh === h && !(v === 1 && h !== 0 && pwr >= .7 && Math.random() < .6)) out = 'save'; else if (weak && Math.abs(dh - h) <= 1 && Math.random() < .6) out = 'save';
      const [tx, ty, tz] = tgt(), b = out === 'over' ? [tx + rx * (Math.random() - .5) * 2, gy + g.h + 1.4, tz + rz * (Math.random() - .5) * 2] : [tx, ty, tz];
      fl = {t: 0, dur: weak ? .95 : .55, a: ball.position.clone(), b: new THREE.Vector3(...b), out, dh};}
    const key = e => {if (ended) return; if (e.code === 'Escape' && e.type === 'keydown' && phase !== 'fly') {e.stopImmediatePropagation(); e.preventDefault(); end(true);}};
    addEventListener('keydown', key, true);
    function frame(dt) {if (ended) return; dt = Math.min(dt || 0, .1); pkT += dt; if (hud) hud.set({time: pkT});
      if (root.parent !== scene) scene.add(root);
      if (ring.visible) {const [tx, ty, tz] = tgt(); ring.position.set(tx - fx * .05, ty, tz - fz * .05); ring.scale.setScalar(1 + Math.sin(performance.now() / 180) * .06);}
      if(newKit&&phase!=='fly')guardPose(keeper,pkT);
      if (phase === 'fly' && fl) {fl.t += dt; const f = Math.min(1, fl.t / fl.dur);
        const kf = Math.min(1, fl.t / .38); keeper.position.set(g.x + rx * fl.dh * 1.7 * kf, gy + (fl.dh ? Math.sin(kf * PI) * .35 : 0), g.z + rz * fl.dh * 1.7 * kf); keeper.rotation.z = -fl.dh * kf * 1.2;
        if (fl.out === 'save' && f > .82) {ball.position.lerpVectors(fl.a, fl.b, .82); ball.position.addScaledVector(new THREE.Vector3(-fx, 0, -fz), (f - .82) * 6); ball.position.y = Math.max(gy + .11, ball.position.y - (f - .82) * 4);}
        else {ball.position.lerpVectors(fl.a, fl.b, f); ball.position.y += Math.sin(f * PI) * (fl.out === 'over' ? .8 : .35);}
        if(newKit){
          const u=Math.min(1,fl.t/(fl.dur+.45)), progress=Math.sin(Math.PI*u);
          const leap=fl.dh?1.76*progress:0;
          keeper.position.set(g.x+rx*fl.dh*leap,gy+(v?.44:.105)*progress,g.z+rz*fl.dh*leap);
          guardPose(keeper,pkT,fl.dh,u,!!v);
        }
        ball.rotation.x += dt * 18;
        if (fl.t >= fl.dur + .9) {const ok = fl.out === 'goal'; res.push(ok); if (ok) goals++; k++;
          kb.userData.draw(ok ? '可恶！' : fl.out === 'save' ? '扑到了！' : '哈哈，飞了'); setTimeout(() => kb.userData.draw(''), 1600);
          if (k < 5) toast(ok ? '进了！' : fl.out === 'save' ? '被扑出来了' : '踢飞了', ok ? `${k} / 5 · 已进 ${goals} 个` : fl.out === 'over' ? '力度太满了，在绿区松开' : '换个方向，或者踢上角更难扑');
          fl = null; if (k >= 5) {finish(); return;} aim();}}}
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    aim();
    function finish() {const r = record('pk', goals, (a, b) => a > b, '点球');
      emit('sport', {id: 'pk', goals, where: pt.id}); if (goals >= 5) emit('sport_pk5', pt.id);
      drawHud(); end(false, true);
      if (UI().sportResult) UI().sportResult({icon: '⚽', title: `${pt.n} · 点球大战`, main: `${goals} / 5`, sub: goals >= 5 ? '5 罚全中！' : r.newBest ? (r.old != null ? '破纪录了！' : '第一次的成绩记下了') : `最好进 ${S.best.pk} 个`,
        rows: [['战绩', res.map(x => x ? '⚽' : '❌').join(' ')], ['个人最好', S.best.pk + ' 个']], record: r.newBest && r.old != null, prize: r.paid || 0, line: '神清气爽：接下来 2 小时体力上限 +10', onClose: () => {}});
      else toast(`点球大战 · 进 ${goals} 个`, '');}
    function end(quit, keepScene) {if (ended) return; ended = true; busy = null;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); unhold();
      try {dp && dp.close && dp.close();} catch (e) {} try {ch && ch.close && ch.close();} catch (e) {}
      if (hud) hud.close(); UI().sportMode && UI().sportMode(false);
      setTimeout(() => {scene.remove(root);keeper.userData.disposeRig?.();kb.material.map.dispose();kb.material.dispose();ring.geometry.dispose();ringM.dispose();}, keepScene ? 2500 : 0);}
  }

  // =================== 60 秒投篮（玩法设计 12-05；地编 ctx.sports.hoops：体育馆 2 个、室外 24 个）===================
  // 站到罚球线（每球 2 分）或三分线顶（每球 3 分）按 F：倒数后 60 秒，先在角度表上锁出手角度，再按住空格蓄力、松开出手。
  // 判定：角度和力度离这条线的「最佳」越近越好——都在绿区里就进（差得少是空心），擦着边一半机会弹进，差远了打铁 / 三不沾。
  const SHOT = {ft: {deg: 52, pw: .6, pts: 2, n: '罚球线'}, tp: {deg: 50, pw: .78, pts: 3, n: '三分线'}};
  function startHoop(h, kind) {
    busy = 'hoop'; const P = ctx.__P, sp = h[kind], K = SHOT[kind], fy = h.y - 3.05;   // 篮筐离地 3.05 米：地板高 = 篮筐高 - 3.05
    const dx = h.x - sp.x, dz = h.z - sp.z, dist = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz), fx = dx / dist, fz = dz / dist;
    const unhold = hold(sp.x, sp.z, fy, yaw, Math.atan2(h.y - (fy + 1.62), dist) * .55);
    const root = new THREE.Group(); root.name = 'hoop'; root.userData.noFarCull = true; scene.add(root);
    const ball = new THREE.Group(); root.add(ball);
    {const bm = new THREE.MeshStandardMaterial({color: '#e8742a', roughness: .6}); bm.userData.toy = true; const b0 = new THREE.Mesh(new THREE.SphereGeometry(.12, 18, 12), bm); b0.castShadow = true; ball.add(b0);
      glb('sport_basketball').then(m => {if (!m || !root.parent) return; ball.remove(b0); ball.add(m.clone());});}
    const handAt = () => new THREE.Vector3(sp.x + fx * .7 - fz * .28, fy + 1.3, sp.z + fz * .7 + fx * .28);   // 右手边、胸口高，球别挡住镜头
    ball.position.copy(handAt()); ball.visible = false;
    UI().sportMode && UI().sportMode(true);
    const hud = UI().sportHud ? UI().sportHud({icon: '🏀', title: `${h.n} · ${K.n} · 60 秒投篮`}) : null;
    let left = 60, running = false, ended = false, score = 0, makes = 0, shots = 0, fl = null, ang = null, ch = null;
    const best = () => S.best.hoop60;
    const drawHud = () => {if (hud) hud.set({time: Math.max(0, left), extra: [['进球', `${makes} / ${shots}`], ['得分', `${score}`]].concat(best() != null ? [['最好', best() + ' 分']] : [])});};
    function next() {if (ended) return; if (left <= 0) {finish(); return;} ball.visible = true; ball.position.copy(handAt());
      if (!UI().angle) {shoot(K.deg, K.pw); return;}
      ang = UI().angle({label: '出手角度', min: 35, max: 70, sweet: [K.deg - 4, K.deg + 4], onLock(deg) {ang = null; if (ended) return;
        ch = UI().charge ? UI().charge({label: '力度', sweet: [K.pw - .08, K.pw + .08], onRelease(v) {ch = null; if (!ended) shoot(deg, v);}}) : (shoot(deg, K.pw), null);}});}
    function shoot(deg, pw) {shots++;
      const eA = (deg - K.deg) / 6, eP = (pw - K.pw) / .09, e = Math.hypot(eA, eP);
      const out = e < 1 ? (e < .5 ? 'swish' : 'in') : e < 1.6 ? (Math.random() < .45 ? 'in' : 'rim') : e < 2.6 ? 'rim' : 'air';
      const rim = new THREE.Vector3(h.x, h.y, h.z), a = handAt(), side = new THREE.Vector3(-fz, 0, fx);
      // 没进：力度大就飞过筐、小就够不着；左右偏一点
      const b = out === 'in' || out === 'swish' ? rim.clone() : rim.clone().addScaledVector(new THREE.Vector3(fx, 0, fz), Math.sign(eP || 1) * (out === 'air' ? .9 : .28)).addScaledVector(side, (Math.random() - .5) * (out === 'air' ? .8 : .3));
      const apex = Math.max(a.y, b.y) + .6 + (deg - 35) / 35 * 2.2;
      fl = {t: 0, dur: .95 + dist * .03, a, b, apex, out}; ball.visible = true;}
    const key = e => {if (ended) return; if (e.code === 'Escape' && e.type === 'keydown' && !fl) {e.stopImmediatePropagation(); e.preventDefault(); end(true);}};
    addEventListener('keydown', key, true);
    function frame(dt) {if (ended) return; dt = Math.min(dt || 0, .1);
      if (root.parent !== scene) scene.add(root);
      if (running) {left -= dt; drawHud();}
      if (!fl) return;
      fl.t += dt; const f = Math.min(1, fl.t / fl.dur);
      if (f < 1) {const y0 = fl.a.y, y1 = fl.b.y, H = fl.apex; ball.position.set(fl.a.x + (fl.b.x - fl.a.x) * f, (1 - f) * (1 - f) * y0 + 2 * f * (1 - f) * (2 * H - (y0 + y1) / 2) + f * f * y1, fl.a.z + (fl.b.z - fl.a.z) * f);}
      else {const t2 = fl.t - fl.dur;   // 进了往下掉过网；打铁弹出去
        if (fl.out === 'in' || fl.out === 'swish') ball.position.set(fl.b.x, Math.max(fy + .12, fl.b.y - t2 * 3.2), fl.b.z);
        else {ball.position.x += (fl.b.x - fl.a.x) * .02; ball.position.z += (fl.b.z - fl.a.z) * .02; ball.position.y = Math.max(fy + .12, fl.b.y + Math.sin(Math.min(1, t2 * 2) * Math.PI) * .5 - t2 * t2 * 4);}
        if (t2 > .7) {const ok = fl.out === 'in' || fl.out === 'swish'; if (ok) {makes++; score += K.pts; if (kind === 'tp') emit('sport_three', h.id);}
          toast(fl.out === 'swish' ? '空心！' : ok ? '进了！' : fl.out === 'air' ? '三不沾' : '打铁', ok ? `+${K.pts} 分 · ${score} 分` : fl.out === 'air' ? '力度、角度都差得有点远' : (fl.b.distanceTo(new THREE.Vector3(h.x, h.y, h.z)) > 0 ? '再调一调力度' : ''));
          fl = null; drawHud(); next();}}
      ball.rotation.x += dt * 9;}
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    const go = () => {if (ended) return; running = true; next();};
    if (UI().countdown) UI().countdown(3, go, '开投！'); else go();
    function finish() {const r = record('hoop60', score, (a, b) => a > b, '投篮');
      emit('sport', {id: 'hoop', makes, score, kind, where: h.id}); end(false, true);
      if (UI().sportResult) UI().sportResult({icon: '🏀', title: `${h.n} · ${K.n} · 60 秒投篮`, main: `${score} 分`, sub: r.newBest ? (r.old != null ? '破纪录了！' : '第一次的成绩记下了') : `最好 ${S.best.hoop60} 分`,
        rows: [['进球', `${makes} / ${shots}`], ['命中率', shots ? Math.round(makes / shots * 100) + '%' : '—'], ['个人最好', S.best.hoop60 + ' 分']], record: r.newBest && r.old != null, prize: r.paid || 0, line: '神清气爽：接下来 2 小时体力上限 +10', onClose: () => {}});
      else toast(`60 秒投篮 · ${score} 分`, '');}
    function end(quit, keep) {if (ended) return; ended = true; busy = null;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); unhold();
      try {ang && ang.close && ang.close();} catch (e) {} try {ch && ch.close && ch.close();} catch (e) {}
      if (hud) hud.close(); UI().sportMode && UI().sportMode(false); setTimeout(() => scene.remove(root), keep ? 1500 : 0);}
  }

  // =================== 游泳、广场舞（玩法设计 12-05；节奏条是外包的 rhythm.js，台词和对手 v2/data/content/sports.json）===================
  // 两项都是第三人称：场景里摆一个你（ctx.wear 的那身；游泳换成泳衣），镜头站在它身后上方，屏幕下方是 rhythm.js 的节奏条。
  // rhythm.js：Esc 第一下是提前结束（onEnd 里 quit = true，这里马上 close、不记成绩）；正常结束也在 onEnd 里 close，然后弹 sportResult。
  let TX = null; fetch('./data/content/sports.json?v=1012').then(r => r.json()).then(j => {TX = j; emit('sports');}).catch(() => {});
  const line = (a, b) => {const L = TX && TX[a] && TX[a][b]; return L && L.length ? L[Math.floor(Math.random() * L.length)] : '';};
  const freshL = () => {const L = TX && TX.fresh; return L && L.length ? L[Math.floor(Math.random() * L.length)] + ' · ' : '';};
  const clockM = () => {const G = ctx.game; return G && G.clock ? ((G.clock() % 1440) + 1440) % 1440 : 720;};
  const camHold = C => {const f = Pp => {Pp.x = C.x; Pp.z = C.z; Pp.y = C.y - 1.62; Pp.yaw = C.yaw; Pp.pitch = C.pitch;}; (ctx.onWalk = ctx.onWalk || []).push(f); return () => {ctx.onWalk = (ctx.onWalk || []).filter(g => g !== f);};};
  const stopE = e => {e.stopImmediatePropagation(); e.preventDefault();};
  const meAv = look => {const av = TOY.chibi(look); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); return av;};
  const curLook = () => ctx.wear && ctx.wear.look ? ctx.wear.look() : {};

  // ---- 游泳：出发台旁按 F → 选 50 / 100 米 → 换泳衣下水，← → 交替、踩在拍点上越游越快 ----
  // rhythm.js 游泳的距离 = length × 1.25 米，所以 50 米传 40、100 米传 80。它不往外报距离：这里照它的公式（完美 +0.16、不错 +0.05、失误 -0.3，每秒往 1 回落，0.7~2.4 米/秒）自己算一份摆小人，成绩用它报的用时
  const SWIM_LOOK = {top: 'swim', topColor: '#2b3a55', bottom: 'swim', bottomColor: '#2b3a55', shoe: null, hat: 'swimcap', hatColor: '#f2f2ee', glasses: 'goggles', bag: null};
  function startSwim(k) {
    busy = 'swim'; const PL = ctx.sports.pool, ln = PL.lanes[k], P = ctx.__P;
    const ax = ln.x1, az = ln.z1, L = Math.hypot(ln.x0 - ax, ln.z0 - az), fx = (ln.x0 - ax) / L, fz = (ln.z0 - az) / L, yaw = Math.atan2(fx, fz);
    const C = {x: P.x, z: P.z, y: P.y + 1.62, yaw, pitch: -.25}; const unhold = camHold(C);
    const root = new THREE.Group(); root.name = 'swim'; root.userData.noFarCull = true; scene.add(root);
    let ended = false, phase = 'pick', g = null, target = 50, hud = null, av = null, body = null, sp = 1, dist = 0, t0 = 0, ph = 0, done = false;
    UI().sportMode && UI().sportMode(true);
    const b = n => S.best['swim' + n] != null ? '最好 ' + fmt(S.best['swim' + n]) : '还没游过';
    pick.style.display = 'block'; pick.innerHTML = `<b>${PL.n} · 第 ${k + 1} 道</b><br><kbd>1</kbd> 50 米（${b(50)}）　<kbd>2</kbd> 100 米（${b(100)}，游到头折返）<br><small>换上泳衣下水 · ← → 轮流按，踩在拍点上越游越快 · Esc 不游了</small>`;
    const key = e => {if (ended || phase !== 'pick') return;
      if (e.code === 'Escape') {stopE(e); end(true); return;}
      const m = /^(?:Digit|Numpad)([12])$/.exec(e.code); if (m) {stopE(e); go(m[1] === '1' ? 50 : 100);}};
    addEventListener('keydown', key, true);
    function place() {   // 小人趴在水面上（从出发台往前 2 米下水），镜头在身后 3.2 米、高 2.8 米往下看，别让出发台挡住
      const p = dist <= 50 ? dist : 100 - dist, back = dist > 50, s = 2 + (L - 3.5) * Math.min(1, p / 50), x = ax + fx * s, z = az + fz * s, dx = back ? -fx : fx, dz = back ? -fz : fz;
      body.position.set(x, PL.y - .1, z); body.rotation.y = Math.atan2(dx, dz);
      C.x = x - dx * 3.2; C.z = z - dz * 3.2; C.y = PL.y + 2.8; C.yaw = Math.atan2(dx, dz); C.pitch = -.62;}
    function go(m) {target = m; phase = 'swim'; pick.style.display = 'none';
      const cl = curLook(); av = meAv(Object.assign({}, cl, /^(swim|trunks)$/.test(cl.bottom) ? {} : SWIM_LOOK));   // 已经穿着泳衣 / 泳裤就不换
      av.rotation.x = PI / 2; body = new THREE.Group(); body.add(av); root.add(body); place();
      toast('换上泳衣下水', line('swim', 'start') || '出发前吸口气');
      hud = UI().sportHud ? UI().sportHud({icon: '🏊', title: `${PL.n} · ${target} 米`}) : null;
      g = openRhythm({mode: 'swim', bpm: 90, length: target * .8,
        onBeat(kind) {sp = Math.max(.7, Math.min(2.4, sp + (kind === 'perfect' ? .16 : kind === 'good' ? .05 : -.3)));},
        onEnd(res) {const g0 = g; g = null; try {g0 && g0.close();} catch (e) {} if (res.quit) {end(true); return;} finish(res);}});}
    function frame(dt) {if (ended || phase !== 'swim' || !body || g?.training) return; dt = Math.min(dt || 0, .05);
      if (root.parent !== scene) scene.add(root);
      t0 += dt; const go_ = t0 > 4 * 60 / 90;   // rhythm.js 开场 4 拍准备
      if (go_ && !done) {sp += (1 - sp) * (1 - Math.exp(-.8 * dt)); dist = Math.min(target, dist + sp * dt);}
      place();
      const A = av.userData.arms, Lg = av.userData.legs; ph += dt * (go_ ? 2.2 + sp * 2 : 0);
      if (A) {A[0].rotation.x = -(ph % (2 * PI)); A[1].rotation.x = -((ph + PI) % (2 * PI));}
      if (Lg) {const k2 = go_ ? Math.sin(t0 * 11) * .35 : 0; Lg[0].rotation.x = k2; Lg[1].rotation.x = -k2;}
      if (hud) hud.set({time: go_ ? t0 - 4 * 60 / 90 : 0, extra: [['距离', `${Math.floor(dist)} / ${target} 米`]].concat(S.best['swim' + target] != null ? [['最好', fmt(S.best['swim' + target])]] : [])});}
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    function finish(res) {done = true; dist = target; const time = +(+res.score).toFixed(1), id = 'swim' + target, r = record(id, time, (a, c) => a < c, `${target} 米游泳`);
      emit('sport', {id: 'swim', dist: target, time, acc: res.accuracy}); if (target === 100 && time < 90) emit('sport_swim100', time);
      end(false, true);
      if (UI().sportResult) UI().sportResult({icon: '🏊', title: `${PL.n} · ${target} 米`, main: fmt(time), sub: r.newBest ? (r.old != null ? '破纪录了！' : '第一次的成绩记下了') : `最好 ${fmt(S.best[id])}`,
        rows: [['准确率', Math.round(res.accuracy * 100) + '%'], ['最高连击', res.maxCombo + ''], ['完美 / 不错 / 失误', `${res.perfect} / ${res.good} / ${res.miss}`], ['个人最好', fmt(S.best[id])]],
        record: r.newBest && r.old != null, prize: r.paid || 0, line: line('swim', 'finish') || '神清气爽：接下来 2 小时体力上限 +10', onClose: () => {}});
      else toast(`${target} 米 · ${fmt(time)}`, '');}
    function end(quit, keep) {if (ended) return; ended = true; busy = null;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); unhold(); pick.style.display = 'none';
      try {g && g.close();} catch (e) {} g = null; if (hud) hud.close(); UI().sportMode && UI().sportMode(false);
      setTimeout(() => scene.remove(root), keep ? 1200 : 0);
      if (phase === 'swim') {const p = ctx.__P; p.x = ax - fx * 1.6; p.z = az - fz * 1.6; p.y = PL.deck; p.yaw = yaw + PI; p.pitch = 0;}}   // 上岸：回到出发台后面
  }

  // ---- 广场舞：19:00–21:00 体育中心广场，站到最后一排后面按 F，跟着箭头按方向键 ----
  // 地编的阿姨 4 × 4，前排在 s = -2，最后一排 s = -6.8（s 沿 dance.yaw，领舞在 s = 2.5 面朝大家）；你站 s = -8.4 正中，镜头在你身后 4 米、高 3.4 米往下看（小人落在画面中间偏下，别被底下的节奏条挡住）
  // 分数：rhythm.js 完美 1000、不错 600；sports.json 对手的 dance 是 6800~7300 这个量级，所以记成绩时除以 10
  const DANCE_BPM = [104, 108, 112, 116, 100, 120, 110, 114];
  function startDance() {
    const D = ctx.sports.dance, m = clockM();
    if (m < D.hours[0] || m >= D.hours[1]) {toast('阿姨们还没来', '广场舞 19:00 – 21:00'); return;}
    busy = 'dance'; const sx = Math.sin(D.yaw), sz = Math.cos(D.yaw), at = (s, t) => [D.x + sx * s + sz * t, D.z + sz * s - sx * t];
    const songs = (TX && TX.dance && TX.dance.songs) || ['厦门小夜曲'], si = Math.floor(Math.random() * songs.length), song = songs[si], bpm = DANCE_BPM[si % DANCE_BPM.length];
    const root = new THREE.Group(); root.name = 'dance'; root.userData.noFarCull = true; scene.add(root);
    const [px, pz] = at(-8.4, 0), av = meAv(curLook()); av.position.set(px, D.y, pz); av.rotation.y = D.yaw; root.add(av);
    const [cx, cz] = at(-12.4, 0), C = {x: cx, z: cz, y: D.y + 3.4, yaw: D.yaw, pitch: -.45}; const unhold = camHold(C);
    const bb = bub(); bb.position.y = 0; root.add(bb);
    const AUNT = [[-6.8, -.8], [-6.8, .8], [-6.8, -2.4], [-6.8, 2.4], [-5.2, .8], [-5.2, -.8]];
    let ended = false, g = null, t = 0, mv = null, bT = 1, bOn = 0;
    const say = s => {const [a, c] = AUNT[Math.floor(Math.random() * AUNT.length)], [x, z] = at(a, c); bb.position.set(x, D.y + 1.95, z); bb.userData.draw(s); bOn = 3.5;};
    UI().sportMode && UI().sportMode(true);
    const key = e => {if (ended) return; const k = {ArrowLeft: 'L', ArrowRight: 'R', ArrowUp: 'U', ArrowDown: 'D'}[e.code]; if (k && !e.repeat) mv = {k, t: .35};};   // 只看不拦，按键交给 rhythm.js
    addEventListener('keydown', key, true);
    function frame(dt) {if (ended) return; dt = Math.min(dt || 0, .05); t += dt;
      if (root.parent !== scene) scene.add(root);
      const A = av.userData.arms, bounce = Math.abs(Math.sin(t * PI * bpm / 60)) * .05;
      let ox = 0, lean = 0, up = 0, dn = 0; if (mv) {mv.t -= dt; const f = Math.max(0, mv.t / .35); if (mv.k === 'L') {ox = -.3 * f; lean = .18 * f;} else if (mv.k === 'R') {ox = .3 * f; lean = -.18 * f;} else if (mv.k === 'U') up = f; else dn = f; if (mv.t <= 0) mv = null;}
      const [x, z] = at(-8.4, ox); av.position.set(x, D.y + bounce - dn * .12, z); av.rotation.z = lean;
      if (A) {const sw = Math.sin(t * PI * bpm / 60) * .3; A[0].rotation.set(-dn * 1.2 + sw, 0, -up * 2.6); A[1].rotation.set(-dn * 1.2 - sw, 0, up * 2.6);}
      if (bOn > 0) {bOn -= dt; if (bOn <= 0) bb.userData.draw('');} else {bT -= dt; if (bT <= 0) {bT = 6 + Math.random() * 4; say(line('dance', 'aunties') || '跟着我跳');}}}
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    say((TX && TX.dance && TX.dance.aunties && TX.dance.aunties[0]) || '来啦，站我后头');
    g = openRhythm({mode: 'dance', song, bpm, length: 60, onBeat() {},
      onEnd(res) {const g0 = g; g = null; try {g0 && g0.close();} catch (e) {} if (res.quit) {end(); return;} finish(res);}});
    function finish(res) {const sc = Math.round(res.score / 10), r = record('dance', sc, (a, c) => a > c, '广场舞');
      emit('sport', {id: 'dance', score: sc, acc: res.accuracy}); if (res.accuracy >= .9) emit('sport_dance90', sc);
      end(true);
      if (UI().sportResult) UI().sportResult({icon: '💃', title: `${D.n} · 《${song}》`, main: `${sc} 分`, sub: r.newBest ? (r.old != null ? '破纪录了！' : '第一次的成绩记下了') : `最好 ${S.best.dance} 分`,
        rows: [['准确率', Math.round(res.accuracy * 100) + '%'], ['最高连击', res.maxCombo + ''], ['完美 / 不错 / 失误', `${res.perfect} / ${res.good} / ${res.miss}`], ['个人最好', S.best.dance + ' 分']],
        record: r.newBest && r.old != null, prize: r.paid || 0, line: freshL() + '神清气爽：接下来 2 小时体力上限 +10', onClose: () => {}});
      else toast(`广场舞 · ${sc} 分`, '');}
    function end(keep) {if (ended) return; ended = true; busy = null;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); unhold();
      try {g && g.close();} catch (e) {} g = null; UI().sportMode && UI().sportMode(false);
      setTimeout(() => scene.remove(root), keep ? 1200 : 0);
      const p = ctx.__P; p.x = px; p.z = pz; p.y = D.y; p.yaw = D.yaw; p.pitch = 0;}   // 结束：站到你刚才跳舞的位置
  }

  // ---- 走近起跑线 / 点球点按 F ----
  let fixture=null;
  const courts=()=>ctx.courts?.list()||[];
  const pitchCenter=()=>courts().find(a=>a.id==='tyzx')||ctx.sports?.tracks?.find(t=>t.id==='tyzx');
  // 地编 12-17：对抗赛带上双方比分和输赢（win：true 赢、false 输、null 平），给 play_links.js 用
  const versus=s=>Array.isArray(s)&&s.length>1?{scores:[s[0],s[1]],win:s[0]===s[1]?null:s[0]>s[1]}:{};
  async function startFixture(t){
    if(busy||ctx.cutscene)return;
    busy='football';show();UI().sportMode?.(true);
    const finish=()=>{busy=null;UI().sportMode?.(false)};
    const result=r=>{if(r)emit('sport',r)};
    try{const {football}=await import('./football.js?v=1012');football(ctx,t,finish,result);}
    catch(e){finish();toast('球场加载失败');console.error(e);}
  }
  async function startCourt({h,k}){
    if(busy||ctx.cutscene)return;
    busy='court';show();UI().sportMode?.(true);
    const finish=classic=>{
      busy=null;
      if(classic)startHoop(h,k);
      else UI().sportMode?.(false);
    };
    function result(m){
      const score=m.score[0];
      if(m.sport==='shuttle'){
        record('shuttle_'+m.mode,score,(a,b)=>a>b,'羽毛球');
        emit('sport',{id:'badminton',score,kind:m.mode,where:h.id,rally:m.longest,...(m.mode==='feed'?{}:versus(m.score))});
        return;
      }
      if(h.friend&&m.mode==='duel')ctx.streetPeople?.chat.played(h.friend,m.score);
      record('basket_'+m.mode,score,(a,b)=>a>b,'篮球');
      emit('sport',{id:'hoop',makes:m.made,score,kind:m.mode,where:h.id,...(/^(three|duel)$/.test(m.mode)?versus(m.score):{})});
      if(m.threes)emit('sport_three',h.id);
    }
    try{const {openCourt}=await import('./court_session.js?v=1012');openCourt(ctx,h,finish,result);}
    catch(e){finish(false);toast('球场加载失败');console.error(e);}
  }
  pr.addEventListener('click',()=>{if(fixture)startFixture(fixture);else if(nearH)startCourt(nearH);});
  let nearT = null, nearP = null, nearH = null, nearS = null, nearD = false;
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || busy || !(ctx.getMode && ctx.getMode() === 'walk')) return; if (ctx.work && ctx.work.cur && ctx.work.cur()) return;
    if(fixture){e.stopImmediatePropagation();e.preventDefault();startFixture(fixture);}
    else if (nearT) {e.stopImmediatePropagation(); e.preventDefault(); show(); startRun(nearT.t, nearT.k);}
    else if (nearP) {e.stopImmediatePropagation(); e.preventDefault(); show(); startPK(nearP);}
    else if (nearH) {e.stopImmediatePropagation(); e.preventDefault(); startCourt(nearH);}
    else if (nearS != null) {e.stopImmediatePropagation(); e.preventDefault(); show(); startSwim(nearS);}
    else if (nearD) {e.stopImmediatePropagation(); e.preventDefault(); show(); startDance();}}, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    look -= dt || 0; if (look > 0) return; look = .2;
    if (!ctx.sports || !ctx.sports.stats) attach();   // 地编要是后来整个换掉 ctx.sports，把 stats 挂回去
    const P = ctx.__P; fixture = nearT = nearP = nearH = null; nearS = null; nearD = false;
    if (busy || !P || !(ctx.getMode && ctx.getMode() === 'walk') || (ctx.work && ctx.work.cur && ctx.work.cur())) {if (!busy) show(); return;}
    const D = SP(); if (!D) {show(); return;}
    for (const t of D.tracks || []) {const k = trackOf(t), [sx, sz] = k.at(0, .6); if (Math.abs(sx - P.x) > 250 || Math.abs(sz - P.z) > 250) continue;
      const [s, lat] = k.proj(P.x, P.z), ds = Math.min(s, k.P - s); if (ds < 3 && lat > -1.5 && lat < k.lanes * k.laneW + 1) {nearT = {t, k}; break;}}
    if (!nearT) for (const p of D.pitches || []) if (Math.hypot(P.x - p.spot.x, P.z - p.spot.z) < 3) {nearP = p; break;}
    if (!nearT && !nearP) for (const h of (ctx.sports && ctx.sports.hoops) || []) {for (const k of ['ft', 'tp']) if (h[k] && Math.hypot(P.x - h[k].x, P.z - h[k].z) < 1.4 && Math.abs(P.y - (h.y - 3.05)) < 2) {nearH = {h, k}; break;} if (nearH) break;}
    if(!nearT&&!nearP&&!nearH)for(const h of ctx.sports?.hoops||[]){
      if(Math.abs(h.x-P.x)>16||Math.abs(h.z-P.z)>16||Math.abs(P.y-h.y+3.05)>1.75)continue;
      const x=P.x-h.x,z=P.z-h.z,along=x*Math.sin(h.yaw)+z*Math.cos(h.yaw);
      if(along>-.4&&along<12.46&&Math.abs(x*Math.cos(h.yaw)-z*Math.sin(h.yaw))<7.5){
        nearH={h,k:along<5.4?'ft':'tp'};break;
      }
    }
    const PL = ctx.sports && ctx.sports.pool, DA = ctx.sports && ctx.sports.dance;
    if (!nearT && !nearP && !nearH && PL && PL.lanes && Math.abs(P.y - PL.deck) < 1.2) PL.lanes.some((l, i) => {if (Math.hypot(P.x - l.x1, P.z - l.z1) < 1.6) {nearS = i; return true;} return false;});
    if (!nearT && !nearP && !nearH && nearS == null && DA && Math.hypot(P.x - DA.x, P.z - DA.z) < (DA.r || 9) + 4 && Math.abs(P.y - DA.y) < 2) {const m = clockM(); nearD = m >= DA.hours[0] && m < DA.hours[1];}
    const sites=courts();
    if(!ctx.cutscene)fixture=sites.find(t=>t.kind===1&&Math.abs(P.y-t.y)<2&&Math.hypot(P.x-t.cx,P.z-t.cz)<9.2);
    if(!sites.length){
      const t=pitchCenter();
      if(t&&!ctx.cutscene&&Math.hypot(P.x-t.cx,P.z-t.cz)<9.2&&Math.abs(P.y-t.y)<2)fixture=t;
    }
    const shuttle=ctx.courts?.grounds.find(t=>inShuttle(t,P));
    if(shuttle)nearH={h:shuttle.h,k:'shuttle'};
    if(nearH&&nearH.h.kind==null&&sites.length)nearH.h={...nearH.h,kind:0};
    pr.style.pointerEvents=fixture||nearH?'auto':'';
    if(fixture)show(fixture.n+' · 11 对 11','中圈开赛 · 上下半场各 150 秒');
    else if (nearT?.t.id==='tyzx_outer') show('体育中心外环 · 跑圈计时', '南门起跑 · 一圈约 '+Math.round(nearT.k.P)+' 米');
    else if (nearT) show(`跑圈计时 · ${nearT.t.n}`, `站在起跑线上 · 400 米 / 800 米${S.best.run400 ? ' · 最好 ' + fmt(S.best.run400) : ''}`);
    else if (nearP) show(`点球大战 · ${nearP.n}`, `5 个点球${S.best.pk != null ? ' · 最好进 ' + S.best.pk + ' 个' : ''}`);
    else if (nearH?.h.kind!=null)show(nearH.h.n,playHint(nearH.h));
    else if (nearH) show('篮球 / 羽毛球 · '+nearH.h.n,'半场 3 对 3 · 单挑 · 三分 · 羽球单打 / 双打');
    else if (nearS != null) show(`游泳 · ${PL.n} · 第 ${nearS + 1} 道`, `50 米 / 100 米${S.best.swim50 != null ? ' · 50 米最好 ' + fmt(S.best.swim50) : ''}`);
    else if (nearD) show(`跳广场舞 · ${DA.n}`, `阿姨们 19:00 – 21:00 在这儿跳${S.best.dance != null ? ' · 最好 ' + S.best.dance + ' 分' : ''}`);
    else show();
  });
  // 起跑线、点球点进落脚点（导览、每日委托的光柱按名字找）
  setTimeout(() => {const D = SP(); if (!D || !ctx.spots) return;
    const field=pitchCenter();
    if(field&&!ctx.spots.some(s=>s.name==='体育中心足球赛'))ctx.spots.push({name:'体育中心足球赛',sub:'中圈按 F · 11 对 11',x:field.cx,z:field.cz,y:field.y,yaw:Math.atan2(field.ax,field.az)});
    for(const [id,name] of [['tyzx_inN','体育中心篮球赛'],['xmu_yw_0s','厦大演武篮球赛']]){
      const h=ctx.sports?.hoops?.find(a=>a.id===id);
      if(h&&!ctx.spots.some(s=>s.name===name))ctx.spots.push({name,sub:'按 F · 半场篮球',...h.tp,y:h.y-3.05,yaw:h.yaw+Math.PI});
    }
    for (const t of D.tracks || []) {const k = trackOf(t), [x, z] = k.at(0, .6), [x2, z2] = k.at(4, .6), n = t.n + ' · 跑道起跑线'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站上起跑线按 F 跑圈计时', x: x - (x2 - x) * .5, z: z - (z2 - z) * .5, yaw: Math.atan2(x2 - x, z2 - z)});}
    for (const h of (ctx.sports && ctx.sports.hoops) || []) if (h.indoor && h.ft) {const n = h.n + ' · 罚球线'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站到罚球线按 F 60 秒投篮', x: h.ft.x, z: h.ft.z, yaw: Math.atan2(h.x - h.ft.x, h.z - h.ft.z)});}
    {const PL = ctx.sports && ctx.sports.pool, l = PL && PL.lanes && PL.lanes[4]; if (l) {const L = Math.hypot(l.x0 - l.x1, l.z0 - l.z1), fx = (l.x0 - l.x1) / L, fz = (l.z0 - l.z1) / L, n = PL.n + ' · 出发台';
      if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站到出发台旁按 F 游 50 / 100 米', x: l.x1 - fx * 1, z: l.z1 - fz * 1, y: PL.deck, yaw: Math.atan2(fx, fz)});}}
    {const DA = ctx.sports && ctx.sports.dance; if (DA) {const n = DA.n + ' · 广场舞'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 19:00 – 21:00 站到最后一排后面按 F', x: DA.x - Math.sin(DA.yaw) * 9, z: DA.z - Math.cos(DA.yaw) * 9, yaw: DA.yaw});}}
    for (const p of D.pitches || []) {const n = p.n + ' · 点球点'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站到点球点按 F 点球大战', x: p.spot.x - Math.sin(p.spot.yaw) * 1.5, z: p.spot.z - Math.cos(p.spot.yaw) * 1.5, yaw: p.spot.yaw});}}, 3000);

  // ---- 手机「运动」App：ctx.sports.stats()（UI设计 读）。排行榜对手先放几个虚构的厦大学生，外包 sports.json 到了换 ----
  const RIVAL = {run400: [['化学系 陈同学', 68.4], ['外文学院 黄同学', 79.2], ['经济学院 林同学', 88.6], ['新闻传播学院 吴同学', 101.5]],
    run800: [['化学系 陈同学', 158.3], ['体育教学部 郑同学', 171.0], ['经济学院 林同学', 205.4], ['外文学院 黄同学', 226.8]],
    hoop60: [['体育教学部 郑同学', 46], ['数学系 许同学', 34], ['法学院 苏同学', 26], ['新闻传播学院 吴同学', 18]],
    pk: [['数学系 许同学', 5], ['软件学院 蔡同学', 4], ['法学院 苏同学', 3], ['艺术学院 何同学', 2]]};
  function stats() {
    const RV = TX && TX.rivals, key2 = {pk: 'penalty'}, riv = id => RV && RV.some(r => r.best && r.best[key2[id] || id] != null) ? RV.filter(r => r.best && r.best[key2[id] || id] != null).map(r => [r.name, r.best[key2[id] || id]]) : RIVAL[id] || [];
    const row = (id, n, icon, place, lowBetter, fm, tip) => {const me = S.best[id], board = riv(id).map(([nm, v]) => ({n: nm, v: fm(v), raw: v}));
      if (me != null) board.push({n: '我', v: fm(me), raw: me, me: true}); board.sort((a, b) => lowBetter ? a.raw - b.raw : b.raw - a.raw);
      return {id, n, icon, place, best: me != null ? fm(me) : '还没成绩', times: S.cnt[id] || 0, rank: me != null ? board.findIndex(b => b.me) + 1 : null, board: board.map(({n, v, me}) => ({n, v, me: !!me})), tip};};
    return [row('run400', '400 米', '🏃', '厦大上弦场', true, fmt, 'Shift 冲刺扣体力，前半圈别全冲'), row('run800', '800 米', '🏃', '厦大上弦场', true, fmt, '两圈要省着体力，第二圈后程再冲'),
      row('hoop60', '60 秒投篮', '🏀', '体育中心体育馆 · 室外篮球场', false, v => v + ' 分', '罚球线稳，三分线一球 3 分'),
      row('basket_three','篮球 3 对 3','🏀','体育中心 · 厦大演武运动场',false,v=>v+' 分','交换球权后先出三分线，14 秒内出手'),
      row('basket_duel','篮球单挑','🏀','体育中心 · 厦大演武运动场',false,v=>v+' 分','先变向摆脱防守，再到篮下起跳'),
      row('basket_arc','五点三分','🏀','体育中心 · 厦大演武运动场',false,v=>v+' 分','五个投篮点轮换，60 秒挑战个人纪录'),
      row('shuttle_single','羽毛球单打','🏸','M 地图 · 羽毛球场',false,v=>v+' 分','前场吊球，后场高远，抢高点击球'),
      row('shuttle_double','羽毛球双打','🏸','M 地图 · 羽毛球场',false,v=>v+' 分','双打时可换人补位'),
      row('shuttle_feed','多球练习','🏸','M 地图 · 羽毛球场',false,v=>v+' 球','接住 15 次喂球，提前观察落点'),
      row('pk', '点球大战', '⚽', '上弦场足球场', false, v => v + ' 个', '上排两个角最难扑，力度在绿区松开'),
      row('swim50', '50 米游泳', '🏊', '体育中心游泳馆', true, fmt, '← → 轮流按，踩准拍点越游越快，失误一下掉速很多'),
      row('swim100', '100 米游泳', '🏊', '体育中心游泳馆', true, fmt, '游到头折返；连击断了别慌，下一拍接上'),
      row('dance', '广场舞', '💃', '体育中心广场 19:00 – 21:00', false, v => v + ' 分', '跟着箭头按方向键，完美 100 分、不错 60 分')];
  }
  function attach() {ctx.sports = ctx.sports || {}; ctx.sports.stats = stats;}
  attach();
  function invite(friend){
    if(busy||ctx.cutscene||ctx.getMode()!=='walk'||ctx.work?.cur?.())return false;
    const h=ctx.sports?.hoops?.find(a=>a.id.startsWith('tyzx_out'));
    if(!h)return false;
    ctx.teleport(h.tp.x,h.tp.z,h.yaw+Math.PI);
    startCourt({h:{...h,friend},k:'tp'});
    return true;
  }
  function arrive(a){
    if(!a||busy||ctx.cutscene||ctx.work?.cur?.()||ctx.parks?.active()||ctx.firstSchool?.active||ctx.metroRide?.R.trip||ctx.taxi?.riding||ctx.trade?.busy?.()||ctx.sharedBike?.riding||ctx.bay?.current||ctx.vehicleEnergy?.busy?.()||ctx.garage?.hasPassenger?.())return false;
    if(ctx.getMode()!=='walk')ctx.setMode('walk');
    if(ctx.getMode()!=='walk')return false;
    if(courts().some(s=>s.n===ctx.quests?.nav?.n))ctx.quests.navTo(null);
    ctx.teleport(a.x,a.z,a.yaw);
    look=0;
    const p=ctx.__P;
    return !!p&&Math.hypot(p.x-a.x,p.z-a.z)<2&&Math.abs(p.y-a.y)<1.6;
  }
  async function quick(kind,id){
    const a=id?ctx.courts?.find(id):courts().find(o=>o.kind===kind);
    if(!a||kind!==a.kind||!arrive(a))return false;
    // 从地图跨片区开赛时，先让球场旁的建筑就位。网络慢时仍可直接开打。
    if(ctx.city?.loadAround){
      busy='opening';show();
      try{
        await Promise.race([ctx.city.loadAround(a.x,a.z,600),new Promise(done=>setTimeout(done,1400))]);
      }catch(e){console.warn('球场周边将随城市分块加载',e)}
      finally{busy=null}
      if(ctx.getMode()!=='walk'||ctx.cutscene||ctx.work?.cur?.()||Math.hypot(ctx.__P.x-a.x,ctx.__P.z-a.z)>3)return false;
    }
    if(kind===1)await startFixture(a);
    else await startCourt({h:a.h,k:kind===2?'shuttle':'tp'});
    return !!busy;
  }
  return ctx.sport = {quick,arrive,state: () => JSON.parse(JSON.stringify(S)), best: id => S.best[id], busy: () => busy, data: SP, trackOf, stats, invite};
}
