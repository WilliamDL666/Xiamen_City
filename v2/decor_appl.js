import {audioOut} from './sound_desk.js?v=1012';
// 金尚小区的家电用起来（生图建模 · 2026-12-11，装修第四批）
// 电视能看（home_flat 的 addTV，每户一台）、冰箱放菜（grocery.fridge）、空调开了有风有声、洗衣机转、
// 游戏机接电视打游戏（pcdesk 的四个小游戏）、扫地机器人在屋里跑、热水器开着洗澡多加体力。
// home_jinshang.js 调：A.unit(f, k, o) 建造时挂电视；A.place(k, R, sel) 每次重建后摆会动的部分；A.label / A.act 给 IA；A.heaterOn(k)
import {makePCs} from './pcdesk.js?v=1012';

export function makeAppl(ctx, {SLOTS, TYPES, FACE, toast, rects, hang}) {
  const T = ctx.THREE, U = {}, DIRN = {'1,0': 'E', '-1,0': 'W', '0,1': 'N', '0,-1': 'S'};
  const ST = (() => {try {return JSON.parse(localStorage.getItem('xm.jinshang.app')) || {};} catch (e) {return {};}})();
  const save = () => {try {localStorage.setItem('xm.jinshang.app', JSON.stringify(ST));} catch (e) {}};
  // 家具位的几何：墙上的点、正面方向 F、侧向 L；at(x, z) = 本地（x 侧向，z 离墙）→ 楼层坐标 (u, v)
  // 挂墙的（电视、空调、热水器）：家具位的墙点在墙中线上，要往外挪半个墙厚 + 主题墙厚，不然埋进墙里
  const HUNG = {tv: 1, ac: 1, heater: 1};
  function geo(o, s, k) {const t = TYPES[s[2]], on = t.on ? TYPES[t.on] : {}, w = t.w || on.w, d = t.d || on.d, F = FACE[s[5]], L = [-F[1], F[0]], z0 = HUNG[s[2]] && hang ? hang(k, s) : 0;
    const wu = o + s[3] - F[0] * (d / 2 - z0), wv = s[4] - F[1] * (d / 2 - z0); return {t, w, d, F, L, rot: Math.atan2(F[0], -F[1]), at: (x, z) => [wu + L[0] * x + F[0] * z, wv + L[1] * x + F[1] * z]};}
  // IA 站的位置：落地的站在前面，挂墙的站在下面
  const STAND = {tv: [.35, 1.0], console: [-.55, 1.0], fridge: [0, 1.2], ac: [0, 1.3], washer: [0, 1.05], vacuum: [0, .8], heater: [0, .8]};

  // ---------- 声音：自己一个 AudioContext，按 F 以后才建（浏览器要求先有操作） ----------
  let AC = null, NB = null;
  const ac = () => {if (!AC) {try {AC = new (window.AudioContext || window.webkitAudioContext)(); const n = AC.sampleRate * 2; NB = AC.createBuffer(1, n, AC.sampleRate); const d = NB.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) {b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5;}} catch (e) {AC = null;}} if (AC && AC.state === 'suspended') AC.resume(); return AC;};
  function hum(kind) {const a = ac(); if (!a) return null; const src = a.createBufferSource(); src.buffer = NB; src.loop = true; const fl = a.createBiquadFilter(), g = a.createGain(); g.gain.value = 0;
    fl.type = kind === 'vac' ? 'bandpass' : 'lowpass'; fl.frequency.value = {ac: 520, wash: 260, vac: 1400}[kind]; fl.Q.value = kind === 'vac' ? 2 : .7; src.connect(fl); fl.connect(g); g.connect(audioOut(a,'env')); src.start();
    let osc = null; if (kind !== 'ac') {osc = a.createOscillator(); const og = a.createGain(); osc.frequency.value = kind === 'wash' ? 48 : 210; og.gain.value = kind === 'wash' ? .25 : .06; osc.connect(og); og.connect(g); osc.start();}
    return {g, base: {ac: .5, wash: .9, vac: .35}[kind], stop() {try {src.stop(); osc && osc.stop();} catch (e) {}}};}
  const vol = (h, x, z, on) => {if (!h) return; const P = ctx.__P, dd = P ? Math.hypot(P.x - x, P.z - z) + Math.abs(P.y - (ctx.homeJinshang ? ctx.homeJinshang.Y3 : P.y)) * 2 : 99; const v = on ? h.base * Math.max(0, 1 - dd / 7) : 0; h.g.gain.value += (v - h.g.gain.value) * .15;};

  // ---------- 会动的部分（每次重建后重新摆） ----------
  const MB = (c, o = {}) => new T.MeshBasicMaterial(Object.assign({color: c}, o));
  const MS = (c, o = {}) => {const m = new T.MeshStandardMaterial(Object.assign({color: c, roughness: .4}, o)); return m;};
  let laundryT = null;
  const laundry = () => laundryT || (laundryT = (() => {const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.fillStyle = '#c8d4dc'; q.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 14; i++) {q.fillStyle = ['#e85a5a', '#5a8ae8', '#f2d24a', '#ffffff', '#6ac08a', '#2b2d30'][i % 6]; q.beginPath(); q.ellipse(20 + Math.random() * 88, 20 + Math.random() * 88, 10 + Math.random() * 16, 6 + Math.random() * 10, Math.random() * 3, 0, 7); q.fill();}
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;})());
  function windMesh() {const g = new T.Group(), m = MB('#eaf6ff', {transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide}); m.userData.homeLit = true;
    for (let i = 0; i < 6; i++) {const p = new T.Mesh(new T.PlaneGeometry(.5, .04), m.clone()); p.userData.ph = i / 6; g.add(p);} return g;}
  function bot() {const g = new T.Group(), b = new T.Mesh(new T.CylinderGeometry(.17, .17, .08, 24), MS('#2b2d30')); b.position.y = .045; g.add(b);
    const t = new T.Mesh(new T.CylinderGeometry(.165, .165, .012, 24), MS('#3a3d42', {roughness: .25})); t.position.y = .09; g.add(t); const l = new T.Mesh(new T.CylinderGeometry(.035, .035, .02, 12), MS('#c8ccd0', {metalness: .8})); l.position.set(0, .1, -.03); g.add(l);
    const e = new T.Mesh(new T.BoxGeometry(.04, .006, .02), MB('#5ad26a')); e.position.set(0, .097, .12); g.add(e); const br = new T.Mesh(new T.BoxGeometry(.12, .005, .012), MS('#9aa0a6')); br.position.set(.11, .008, .1); g.add(br); g.userData.br = br; return g;}

  function unit(f, k, o) {const u = U[k] = U[k] || {f, k, o, tv: null, dyn: {}};
    const s = SLOTS[k].find(q => q[2] === 'tv'); if (s && f.addTV) {const G = geo(o, s, k), [x, z] = G.at(0, .03); u.tv = f.addTV(x, z, 1.23, 1.27, .69, DIRN[G.F.join(',')]);}
    return u;}
  // 重建后：sel = 这户装了什么；grp 里放会动的东西
  function place(k, R, sel) {const u = U[k]; if (!u) return; const {o} = u; u.sel = sel;
    for (const x of Object.values(u.dyn)) if (x.h) x.h.g.gain.value = 0;
    const old = u.dyn; u.dyn = {};
    for (const s of SLOTS[k]) {const id = s[0], ty = s[2]; if (TYPES[ty].kind !== 'app') continue; const ia = R.appIA && R.appIA[id], G = geo(o, s, k), on = !!sel[id];
      if (ia) {const [x, z] = G.at(...STAND[ty]); ia.u = x; ia.v = z; ia.r = on ? (ty === 'tv' || ty === 'console' ? .85 : 1.0) : 0;}
      if (!on) continue; const st = ST[k + id] || {}, prev = old[id] || {};
      if (ty === 'washer') {const m = new T.Mesh(new T.CircleGeometry(.15, 24), MS('#ffffff', {map: laundry(), roughness: .6})); const [x, z] = G.at(0, G.d + .024); m.position.set(x, .4, -z); m.rotation.y = G.rot; R.grp.add(m);
        u.dyn[id] = {ty, m, G, h: prev.h, run: prev.run || 0};}
      else if (ty === 'ac') {const w = windMesh(), [x, z] = G.at(0, G.d + .02); w.position.set(x, 2.16, -z); w.rotation.y = G.rot; R.grp.add(w); u.dyn[id] = {ty, w, G, h: prev.h, on: !!st.on, x, z};}
      else if (ty === 'vacuum') {const b = bot(); R.grp.add(b); const dk = G.at(0, G.d / 2), p = prev.p || {u: dk[0], v: dk[1], a: Math.atan2(G.F[0], G.F[1]), t: 0, mode: 'dock'};
        u.dyn[id] = {ty, b, G, h: prev.h, p, dock: dk, rects: rects(k, s)};}
      else if (ty === 'heater') u.dyn[id] = {ty, on: st.on !== false};
      else u.dyn[id] = {ty, G};}
    for (const id in old) if (!u.dyn[id] && old[id].h) {old[id].h.stop();}
    if (u.tv && !sel[(SLOTS[k].find(q => q[2] === 'tv') || [])[0]] && u.f.tvOn(u.tv)) u.f.KIT.tv(u.tv);}

  // ---------- 游戏机：四个小游戏，画面放大到屏幕中间（像坐在沙发上看电视） ----------
  let PCS = null, pc = null, ov = null, playing = false;
  function gameOn() {if (!PCS) {PCS = makePCs(1, 640, 360); pc = PCS.pcs[0];}
    if (!ov) {ov = document.createElement('div'); ov.style.cssText = 'position:fixed;left:50%;top:46%;transform:translate(-50%,-50%);z-index:9;display:none;flex-direction:column;align-items:center;gap:10px';
      ov.innerHTML = '<div style="padding:14px 14px 22px;border-radius:14px;background:#141518;box-shadow:0 0 0 2px #2a2c34,0 20px 60px rgba(0,0,0,.6)"></div><div class="tip" style="font:700 13px system-ui;color:#fff;background:rgba(0,0,0,.55);padding:6px 14px;border-radius:999px"></div>';
      pc.canvas.style.cssText = 'display:block;width:min(80vw,104vh);height:auto;border-radius:3px'; ov.firstChild.appendChild(pc.canvas); document.body.appendChild(ov);}
    try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
    pc.start(); ov.style.display = 'flex'; playing = true; if (window.xmUI && xmUI.hold) xmUI.hold('tvgame'); toast('打开游戏机', '四个小游戏 · 方向键选、回车开始 · F 关掉');}
  function gameOff() {if (!playing) return; const gm = pc.stop(); ov.style.display = 'none'; playing = false; if (window.xmUI && xmUI.release) xmUI.release('tvgame'); toast('关掉游戏机', gm && gm.best ? `《${gm.name}》最高 ${gm.best} ${gm.unit}` : '下次再玩');}
  const keyH = down => e => {if (!playing) return; if (down && (e.code === 'KeyF' || e.code === 'Escape')) {gameOff();} else pc.key(e.code, down); e.preventDefault(); e.stopImmediatePropagation();};
  window.addEventListener('keydown', keyH(true), true); window.addEventListener('keyup', keyH(false), true);

  // ---------- IA ----------
  const name = ty => TYPES[ty].n;
  function label(k, id) {const u = U[k], x = u && u.dyn[id], ty = x ? x.ty : (SLOTS[k].find(q => q[0] === id) || [])[2];
    if (!x) return [name(ty), '还没装'];
    if (ty === 'tv') return [u.f.tvOn(u.tv) ? '关电视' : '开电视', '挂墙电视 · 放电影'];
    if (ty === 'console') return ['打游戏', '游戏机接电视 · 四个小游戏'];
    if (ty === 'fridge') return ['打开冰箱', '放菜市场买的菜 · 拿汽水'];
    if (ty === 'ac') return [x.on ? '关空调' : '开空调', x.on ? '26℃ · 呼呼吹着' : '挂机 · 开了有风'];
    if (ty === 'washer') return x.run > 0 ? ['洗衣机在转', `还要 ${Math.ceil(x.run)} 秒`] : ['洗一桶衣服', '放衣服、按开始'];
    if (ty === 'vacuum') return x.p.mode === 'dock' ? ['让扫地机器人扫地', '它会自己在屋里跑一圈再回来充电'] : ['叫扫地机器人回去', x.p.mode === 'home' ? '正在回充电座' : '正在扫'];
    if (ty === 'heater') return [x.on ? '关热水器' : '开热水器', x.on ? '水是热的 · 洗澡体力 +45' : '关着 · 洗澡只有温水'];
    return [name(ty), ''];}
  function act(k, id) {const u = U[k], x = u && u.dyn[id]; if (!x) return; ac();
    const ty = x.ty;
    if (ty === 'tv') u.f.KIT.tv(u.tv);
    else if (ty === 'console') gameOn();
    else if (ty === 'fridge') u.f.KIT.fridge({n: '冰箱里的汽水', id: 'home_soda', st: 10});
    else if (ty === 'ac') {x.on = !x.on; ST[k + id] = {on: x.on}; save(); if (x.on && !x.h) x.h = hum('ac'); toast(x.on ? '空调开了' : '空调关了', x.on ? '26℃ · 制冷 · 呼呼的风' : '');}
    else if (ty === 'washer') {if (x.run > 0) {toast('还在洗', `还要 ${Math.ceil(x.run)} 秒`); return;} x.run = 45; if (!x.h) x.h = hum('wash'); toast('洗衣机开始转了', '45 秒洗好 · 洗完晾到阳台');}
    else if (ty === 'vacuum') {const p = x.p; if (p.mode === 'dock') {p.mode = 'run'; p.t = 50; p.a = Math.atan2(x.G.F[0], x.G.F[1]); if (!x.h) x.h = hum('vac'); toast('扫地机器人出发了', '跑一圈大概 50 秒，扫完自己回来充电');} else {p.mode = 'home'; toast('扫地机器人回去充电');}}
    else if (ty === 'heater') {x.on = !x.on; ST[k + id] = {on: x.on}; save(); toast(x.on ? '热水器开了' : '热水器关了', x.on ? '洗澡体力 +45' : '洗澡只有温水 · 体力 +30');}}
  const heaterOn = k => {const u = U[k]; if (!u) return false; return Object.values(u.dyn).some(x => x.ty === 'heater' && x.on);};

  // ---------- 每帧 ----------
  const free = (x, R, f) => {if (!R.some(r => x[0] > r[0] + .2 && x[0] < r[2] - .2 && x[1] > r[1] + .2 && x[1] < r[3] - .2)) return false;
    for (const s of f.solids) if (s[5] > .15 && s[4] < .15 && x[0] > s[0] - .18 && x[0] < s[2] + .18 && x[1] > s[1] - .18 && x[1] < s[3] + .18) return false; return true;};
  (ctx.onFrame = ctx.onFrame || []).push(dt => {dt = Math.min(.1, dt || .016); const now = performance.now() / 1000;
    if (playing) pc.frame(dt, now);
    for (const k in U) {const u = U[k], f = u.f; for (const id in u.dyn) {const x = u.dyn[id];
      if (x.ty === 'washer') {if (x.run > 0) {x.run -= dt; x.m.rotation.z -= dt * 9; if (x.run <= 0) {x.run = 0; toast('衣服洗好了', '晾到阳台上');}} const [a, b] = f.L2W(x.G.at(0, .5)[0], x.G.at(0, .5)[1]); vol(x.h, a, b, x.run > 0);}
      else if (x.ty === 'ac') {if (x.on && !x.h && AC) x.h = hum('ac'); x.w.visible = x.on; if (x.on) for (const p of x.w.children) {const q = (now * .55 + p.userData.ph) % 1; p.position.set(Math.sin(q * 9 + p.userData.ph * 20) * .2, -q * .9, .05 + q * .9); p.material.opacity = Math.sin(q * Math.PI) * .45; p.rotation.x = -.6;}
        const [a, b] = f.L2W(x.x, x.z); vol(x.h, a, b, x.on);}
      else if (x.ty === 'vacuum') {const p = x.p, B = x.b;
        if (p.mode === 'run') {p.t -= dt; const sp = .32 * dt, n = [p.u + Math.sin(p.a) * sp, p.v + Math.cos(p.a) * sp];
          if (!free([p.u, p.v], x.rects, f) || free(n, x.rects, f)) {p.u = n[0]; p.v = n[1];} else p.a += Math.PI * (.5 + Math.random() * .8);   // 卡在边上时先让它出来；撞到就掉头
          if (Math.random() < dt * .25) p.a += (Math.random() - .5) * 1.2; if (p.t <= 0) p.mode = 'home';}
        else if (p.mode === 'home') {const du = x.dock[0] - p.u, dv = x.dock[1] - p.v, dd = Math.hypot(du, dv); if (dd < .03) {p.mode = 'dock'; p.u = x.dock[0]; p.v = x.dock[1]; p.a = Math.atan2(x.G.F[0], x.G.F[1]); toast('扫地机器人回去充电了', '地扫干净了');}
          else {p.a = Math.atan2(du, dv); const sp = Math.min(dd, .35 * dt); p.u += du / dd * sp; p.v += dv / dd * sp;}}
        B.position.set(p.u, 0, -p.v); B.rotation.y = Math.PI - p.a; B.userData.br.rotation.y = now * 20; const [a, b] = f.L2W(p.u, p.v); vol(x.h, a, b, p.mode !== 'dock');}}}});
  return {unit, place, label, act, heaterOn, geo, gameOff, U};
}
