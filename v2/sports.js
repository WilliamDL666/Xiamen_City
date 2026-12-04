// ---------- 体育运动（玩法设计 2026-12-04，总策划插队，用户：「体育中心，还有厦大的操场……有一些体育运动可以参与。这个先做」）----------
// 设计：docs/会话笔记/总策划-体育运动设计.md。第一批先做上弦场能玩的两项：跑圈计时、点球大战（投篮、游泳、广场舞等体育中心搭好再加）。
// 点位读地编的 ctx.sports.tracks / pitches（格式见下面 trackOf 和 fallback）；还没给的时候用 world.json 里上弦场那块场地（lmk.xianchang）算一条标准 400 米跑道和一个球门占位。
// 界面全用 UI设计 的 sportsui.js（docs/会话笔记/UI设计-组件用法.md 第 10 节）：sportMode、countdown、sportHud、dirPick、charge、sportResult；手机「运动」App 读 ctx.sports.stats()。
// 道具：生图建模的 assets/bld/sport_soccer_ball.glb、sport_soccer_goal.glb（没加载好就先用简单几何体）。
// 都在场景里玩（B 模式）：跑圈是真的在跑道上跑（Shift 冲刺每秒扣 2.6 体力，体力 8 以下跑不动，要分配）；点球站在点球点后面，选格子、按住空格蓄力、松开射门。
// 奖励：个人最好（存 xm.sports）；每项第一次打破自己的纪录给 ¥20；玩完一次「神清气爽」：接下来 2 小时（游戏时间）体力上限 +10（game.js 的 fresh）。
// 事件：sport {id: 'run' | 'pk', ...}（每日委托）、sport_run（跑完一次）、sport_pk5（点球 5 罚全中）、sports（成绩变了，「运动」App 刷新）。
import {makeToy} from './toy.js?v=616';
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
    busy = 'run'; const P = ctx.__P, [sx, sz] = k.at(0, .6), dir = k.at(4, .6), yaw = Math.atan2(dir[0] - sx, dir[1] - sz);
    let phase = 'pick', dist = 0, sPrev = 0, time = 0, outT = 0, target = 400, lap = 1, lapT0 = 0, laps = [], pacer = null, ended = false, hud = null;
    let unhold = hold(sx, sz, null, yaw, 0);
    UI().sportMode && UI().sportMode(true);
    pick.style.display = 'block'; pick.innerHTML = `<b>${t.n} · 跑圈计时</b><br><kbd>1</kbd> 400 米（${S.best.run400 ? '最好 ' + fmt(S.best.run400) : '还没跑过'}）　<kbd>2</kbd> 800 米（${S.best.run800 ? '最好 ' + fmt(S.best.run800) : '还没跑过'}）<br><small>Shift 冲刺扣体力，体力 8 以下就跑不动了 · Esc 不跑了</small>`;
    function go(m) {target = m; phase = 'cd'; pick.style.display = 'none';
      if (Math.random() < .55) {const av = TOY.chibi({shirt: ['#2f6fb3', '#e0463c', '#5fbf7f'][Math.floor(Math.random() * 3)], pants: '#2a2f3a', hair: '#1d1a18'}); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); const b = bub(); av.add(b);
        const [px, pz] = k.at(0, .6 + k.laneW); av.position.set(px, Y(px, pz), pz); av.rotation.y = yaw; scene.add(av); pacer = {av, b, s: 0, v: 5.3 + Math.random() * .6, bT: 2.5}; b.userData.draw('一起跑！');}
      const start = () => {if (ended) return; if (unhold) {unhold(); unhold = null;} phase = 'run'; time = 0; [sPrev] = k.proj(P.x, P.z); dist = 0;
        hud = UI().sportHud ? UI().sportHud({icon: '🏃', title: `${t.n} · ${target} 米`}) : null;};
      if (UI().countdown) UI().countdown(3, start, '开跑！'); else start();}
    const key = e => {if (ended) return;
      if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); end('quit'); return;}
      const m = /^(?:Digit|Numpad)([12])$/.exec(e.code); if (m && phase === 'pick') {e.stopImmediatePropagation(); e.preventDefault(); go(+m[1] === 1 ? 400 : 800);}};
    addEventListener('keydown', key, true);
    function frame(dt) {if (ended) return; dt = Math.min(dt || 0, .1);
      if (phase !== 'run') return;
      time += dt; const [s, lat] = k.proj(P.x, P.z); let ds = s - sPrev; if (ds > k.P / 2) ds -= k.P; if (ds < -k.P / 2) ds += k.P; sPrev = s; dist += ds;
      const inBand = lat > -1.5 && lat < k.lanes * k.laneW + 1.5; outT = inBand ? 0 : outT + dt;
      if (outT > 3) {toast('离开跑道了', '这次成绩不算（抄近路可不行）'); end('out'); return;}
      if (dist >= lap * 400 && lap * 400 < target) {laps.push(time - lapT0); lapT0 = time; lap++;}
      if (pacer) {pacer.s += pacer.v * dt; const [px, pz] = k.at(Math.min(pacer.s, target + 15), .6 + k.laneW), a = pacer.av.position, d0x = px - a.x, d0z = pz - a.z; a.set(px, Y(px, pz), pz); if (Math.hypot(d0x, d0z) > .01) pacer.av.rotation.y = Math.atan2(d0x, d0z);
        const L = pacer.av.userData.legs; if (L && pacer.s < target + 15) {const w = Math.sin(time * 14) * .7; L[0].rotation.x = w; L[1].rotation.x = -w;}
        if (pacer.bT > 0 && (pacer.bT -= dt) <= 0) pacer.b.userData.draw('');
        if (pacer.s >= target && !pacer.done) {pacer.done = true; pacer.b.userData.draw(dist < target ? '我先到啦！' : '你好快！'); pacer.bT = 3;}}
      const best = S.best['run' + target], G = ctx.game, cap = G && G.stCap ? G.stCap() : 100, st = G && G.S ? G.S.st : 100;
      if (hud) hud.set({time, best: best || null, lap: Math.min(lap, target / 400), laps: target / 400, lapTimes: laps.slice(), stamina: Math.max(0, Math.min(1, st / cap)),
        sprint: (sprintKeys.ShiftLeft || sprintKeys.ShiftRight) && (!ctx.canRun || ctx.canRun()), pace: best ? (time < best * Math.max(0, dist) / target ? 'ahead' : 'behind') : undefined,
        extra: [['还剩', Math.ceil(Math.max(0, target - dist)) + ' 米']]});
      if (dist >= target) end('done');}
    (ctx.onFrame = ctx.onFrame || []).push(frame);
    function end(why) {if (ended) return; ended = true; busy = null;
      ctx.onFrame = (ctx.onFrame || []).filter(f => f !== frame); removeEventListener('keydown', key, true); if (unhold) unhold(); pick.style.display = 'none'; if (hud) hud.close();
      if (pacer) {const p = pacer; setTimeout(() => scene.remove(p.av), why === 'done' ? 4000 : 0);}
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
    const keeper = TOY.chibi({shirt: '#f2c14e', pants: '#2a2f3a', hair: '#1d1a18'}); keeper.scale.setScalar(1.35); keeper.position.set(g.x, gy, g.z); keeper.rotation.y = sp.yaw + PI; keeper.traverse(o => {if (o.isMesh) o.castShadow = true;}); root.add(keeper);
    const kb = bub(); kb.position.y = 1.4; keeper.add(kb);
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
      if (phase === 'fly' && fl) {fl.t += dt; const f = Math.min(1, fl.t / fl.dur);
        const kf = Math.min(1, fl.t / .38); keeper.position.set(g.x + rx * fl.dh * 1.7 * kf, gy + (fl.dh ? Math.sin(kf * PI) * .35 : 0), g.z + rz * fl.dh * 1.7 * kf); keeper.rotation.z = -fl.dh * kf * 1.2;
        if (fl.out === 'save' && f > .82) {ball.position.lerpVectors(fl.a, fl.b, .82); ball.position.addScaledVector(new THREE.Vector3(-fx, 0, -fz), (f - .82) * 6); ball.position.y = Math.max(gy + .11, ball.position.y - (f - .82) * 4);}
        else {ball.position.lerpVectors(fl.a, fl.b, f); ball.position.y += Math.sin(f * PI) * (fl.out === 'over' ? .8 : .35);}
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
      setTimeout(() => scene.remove(root), keepScene ? 2500 : 0);}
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

  // ---- 走近起跑线 / 点球点按 F ----
  let nearT = null, nearP = null, nearH = null;
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || busy || !(ctx.getMode && ctx.getMode() === 'walk')) return; if (ctx.work && ctx.work.cur && ctx.work.cur()) return;
    if (nearT) {e.stopImmediatePropagation(); e.preventDefault(); show(); startRun(nearT.t, nearT.k);}
    else if (nearP) {e.stopImmediatePropagation(); e.preventDefault(); show(); startPK(nearP);}
    else if (nearH) {e.stopImmediatePropagation(); e.preventDefault(); show(); startHoop(nearH.h, nearH.k);}}, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    look -= dt || 0; if (look > 0) return; look = .2;
    if (!ctx.sports || !ctx.sports.stats) attach();   // 地编要是后来整个换掉 ctx.sports，把 stats 挂回去
    const P = ctx.__P; nearT = nearP = nearH = null;
    if (busy || !P || !(ctx.getMode && ctx.getMode() === 'walk') || (ctx.work && ctx.work.cur && ctx.work.cur())) {if (!busy) show(); return;}
    const D = SP(); if (!D) {show(); return;}
    for (const t of D.tracks || []) {const k = trackOf(t), [sx, sz] = k.at(0, .6); if (Math.abs(sx - P.x) > 250 || Math.abs(sz - P.z) > 250) continue;
      const [s, lat] = k.proj(P.x, P.z), ds = Math.min(s, k.P - s); if (ds < 3 && lat > -1.5 && lat < k.lanes * k.laneW + 1) {nearT = {t, k}; break;}}
    if (!nearT) for (const p of D.pitches || []) if (Math.hypot(P.x - p.spot.x, P.z - p.spot.z) < 3) {nearP = p; break;}
    if (!nearT && !nearP) for (const h of (ctx.sports && ctx.sports.hoops) || []) {for (const k of ['ft', 'tp']) if (h[k] && Math.hypot(P.x - h[k].x, P.z - h[k].z) < 1.4 && Math.abs(P.y - (h.y - 3.05)) < 2) {nearH = {h, k}; break;} if (nearH) break;}
    if (nearT) show(`跑圈计时 · ${nearT.t.n}`, `站在起跑线上 · 400 米 / 800 米${S.best.run400 ? ' · 最好 ' + fmt(S.best.run400) : ''}`);
    else if (nearP) show(`点球大战 · ${nearP.n}`, `5 个点球${S.best.pk != null ? ' · 最好进 ' + S.best.pk + ' 个' : ''}`);
    else if (nearH) show(`60 秒投篮 · ${SHOT[nearH.k].n}`, `每个进球 ${SHOT[nearH.k].pts} 分${S.best.hoop60 != null ? ' · 最好 ' + S.best.hoop60 + ' 分' : ''}`);
    else show();
  });
  // 起跑线、点球点进落脚点（导览、每日委托的光柱按名字找）
  setTimeout(() => {const D = SP(); if (!D || !ctx.spots) return;
    for (const t of D.tracks || []) {const k = trackOf(t), [x, z] = k.at(0, .6), [x2, z2] = k.at(4, .6), n = t.n + ' · 跑道起跑线'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站上起跑线按 F 跑圈计时', x: x - (x2 - x) * .5, z: z - (z2 - z) * .5, yaw: Math.atan2(x2 - x, z2 - z)});}
    for (const h of (ctx.sports && ctx.sports.hoops) || []) if (h.indoor && h.ft) {const n = h.n + ' · 罚球线'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站到罚球线按 F 60 秒投篮', x: h.ft.x, z: h.ft.z, yaw: Math.atan2(h.x - h.ft.x, h.z - h.ft.z)});}
    for (const p of D.pitches || []) {const n = p.n + ' · 点球点'; if (!ctx.spots.some(s => s.name === n)) ctx.spots.push({name: n, sub: '运动 · 站到点球点按 F 点球大战', x: p.spot.x - Math.sin(p.spot.yaw) * 1.5, z: p.spot.z - Math.cos(p.spot.yaw) * 1.5, yaw: p.spot.yaw});}}, 3000);

  // ---- 手机「运动」App：ctx.sports.stats()（UI设计 读）。排行榜对手先放几个虚构的厦大学生，外包 sports.json 到了换 ----
  const RIVAL = {run400: [['化学系 陈同学', 68.4], ['外文学院 黄同学', 79.2], ['经济学院 林同学', 88.6], ['新闻传播学院 吴同学', 101.5]],
    run800: [['化学系 陈同学', 158.3], ['体育教学部 郑同学', 171.0], ['经济学院 林同学', 205.4], ['外文学院 黄同学', 226.8]],
    hoop60: [['体育教学部 郑同学', 46], ['数学系 许同学', 34], ['法学院 苏同学', 26], ['新闻传播学院 吴同学', 18]],
    pk: [['数学系 许同学', 5], ['软件学院 蔡同学', 4], ['法学院 苏同学', 3], ['艺术学院 何同学', 2]]};
  function stats() {
    const row = (id, n, icon, place, lowBetter, fm, tip) => {const me = S.best[id], board = RIVAL[id].map(([nm, v]) => ({n: nm, v: fm(v), raw: v}));
      if (me != null) board.push({n: '我', v: fm(me), raw: me, me: true}); board.sort((a, b) => lowBetter ? a.raw - b.raw : b.raw - a.raw);
      return {id, n, icon, place, best: me != null ? fm(me) : '还没成绩', times: S.cnt[id] || 0, rank: me != null ? board.findIndex(b => b.me) + 1 : null, board: board.map(({n, v, me}) => ({n, v, me: !!me})), tip};};
    return [row('run400', '400 米', '🏃', '厦大上弦场', true, fmt, 'Shift 冲刺扣体力，前半圈别全冲'), row('run800', '800 米', '🏃', '厦大上弦场', true, fmt, '两圈要省着体力，第二圈后程再冲'),
      row('hoop60', '60 秒投篮', '🏀', '体育中心体育馆 · 室外篮球场', false, v => v + ' 分', '罚球线稳，三分线一球 3 分'),
      row('pk', '点球大战', '⚽', '上弦场足球场', false, v => v + ' 个', '上排两个角最难扑，力度在绿区松开')];
  }
  function attach() {ctx.sports = ctx.sports || {}; ctx.sports.stats = stats;}
  attach();
  return ctx.sport = {state: () => JSON.parse(JSON.stringify(S)), best: id => S.best[id], busy: () => busy, data: SP, trackOf, stats};
}
