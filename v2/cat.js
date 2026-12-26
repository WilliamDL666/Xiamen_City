import {petWear} from './pet_wear.js?v=1012';
import {refinePet} from './pet_fine.js?v=1012';
// ---------- 家里的猫：橘白猫（生图建模 2026-12-05，总策划第三期「宠物猫」）----------
// 模型：assets/bld/cat.glb（tools/v2/bld/b_cat.py）：带骨骼，动作 idle 站 · walk 走 · run 跑 · sit 坐 · lie 趴 · sleep 睡（蜷成一团）· eat 吃 · play 玩 · rub 蹭腿 · jump 跳
//   猫头朝 +Z，原点在身子正下方地面；身长约 0.42 米（玩具比例）；jump 是原地动作（0.33～0.62 秒在空中），位移这里做
// 用法：const cat = await makeCat(ctx, {home: 'dijing'})   // home：ctx.homeGrid 的 id（或直接给格子对象）
//   每帧 cat.update(dt)（不自动挂 ctx.onFrame：等玩法设计接领养时决定什么时候放出来）
//   对外 {root, play(动作, {fade, speed}), walkTo(x, z, {run}) → Promise, update(dt), auto(on), setNight(on), state(), pos, dispose()}
//   play / walkTo 是给玩法用的（喂食、逗猫）：一调用就停掉自己溜达，用完 cat.auto(true) 放回去
// 自己溜达（auto）：在 homeGrid 能走的格子（值 0 能摆 / 2 留空；1 是墙和家具）上随便走走、坐、趴、发呆；
//   家里摆了沙发、猫爬架、猫窝、床（ctx.life 里 placed 的）会走过去跳上去趴着 / 睡觉，过一会儿跳下来；
//   玩家在家里、离得近（6 米内）会走过去绕着脚边蹭一会儿；夜里（ctx.onTod night > 0.5）多睡，白天偶尔打个盹
//   家具顶面高度照 life.js 的占位模型（沙发坐垫 0.52、猫爬架两层 0.65 / 1.1、猫窝 0.06、床 0.6）；Tripo 家具换上后如果高度变了改 SPOTS
const SPOTS = {sofa: [[0, .08, .52]], cat_tree: [[-.1, .05, .65], [-.15, -.1, 1.1]], cat_bed: [[0, 0, .07]], bed: [[0, 0, .6]], pet_tree: [[-.04, -.02, .76], [.14, .1, .44]]};   // pet_tree：pets.js 网购来的猫爬架
const kindOf = id => /^sofa/.test(id) ? 'sofa' : id === 'cat_tree' ? 'cat_tree' : id === 'cat_bed' ? 'cat_bed' : /^bed/.test(id) ? 'bed' : null;

export async function makeCat(ctx, opt = {}) {
  const {THREE, scene} = ctx;
  const GL = ctx.GL || new (await import('three/addons/loaders/GLTFLoader.js')).GLTFLoader();
  const gl = await GL.loadAsync(opt.url || '../assets/bld/cat.glb?v=1012');
  const root = new THREE.Group(); root.name = 'cat'; const model = gl.scene; model.scale.setScalar(opt.scale || 1); root.add(model);
  if (opt.dress) opt.dress(model);   // 宠物品种换毛色、长相（pet_breeds.js dressCat）
  const disposeDetails = refinePet(THREE,model,opt.url);
  model.traverse(o => {if (o.isMesh) {o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (o.material) o.material.userData.toy = true;}});
  const dress=petWear(THREE,model);dress.put(opt.look);
  (opt.parent || scene).add(root);
  // ---- 动作：交叉淡入；jump 只放一次 ----
  const mixer = new THREE.AnimationMixer(model), ACT = {};
  for (const c of gl.animations) {const a = mixer.clipAction(c); if (c.name === 'jump') {a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true;} ACT[c.name] = a;}
  let curA = null, curName = '';
  function anim(name, {fade = .25, speed = 1} = {}) {
    const a = ACT[name]; if (!a) return false;
    if (curName === name && a.isRunning() && name !== 'jump') {a.timeScale = speed; return true;}
    a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1); a.play(); if (curA && curA !== a) a.crossFadeFrom(curA, fade, false);
    curA = a; curName = name; return true;
  }
  // ---- 家里的格子 ----
  const G = typeof opt.home === 'string' ? ctx.homeGrid && ctx.homeGrid[opt.home] : opt.home || null, homeId = G ? (G.id || opt.home) : null;
  const walk = (c, r) => G && G.get(c, r) !== 1;
  const cellPos = (c, r) => G.at(c, r);
  function freeCells() {const out = []; if (G) for (let r = 0; r < G.h; r++) for (let c = 0; c < G.w; c++) if (walk(c, r)) out.push([c, r]); return out;}
  function nearestFree(x, z, minD = 0) {   // 离 (x, z) 最近的能走格子（minD：至少隔开多远）
    let best = null, bd = 1e9; for (const [c, r] of freeCells()) {const p = cellPos(c, r), d = Math.hypot(p.x - x, p.z - z); if (d >= minD && d < bd) {bd = d; best = [c, r];}} return best;
  }
  function path(x0, z0, c1, r1) {   // 8 邻 BFS（斜走不切墙角）→ 世界坐标点列
    let s = G.cell(x0, z0); if (!walk(s.c, s.r)) {const n = nearestFree(x0, z0); if (!n) return null; s = {c: n[0], r: n[1]};}
    const key = (c, r) => r * G.w + c, prev = new Map([[key(s.c, s.r), -1]]), Q = [[s.c, s.r]];
    while (Q.length) {const [c, r] = Q.shift(); if (c === c1 && r === r1) break;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {const nc = c + dc, nr = r + dr, k = key(nc, nr);
        if (nc < 0 || nr < 0 || nc >= G.w || nr >= G.h || prev.has(k) || !walk(nc, nr)) continue; if (dc && dr && (!walk(c + dc, r) || !walk(c, r + dr))) continue; prev.set(k, key(c, r)); Q.push([nc, nr]);}}
    if (!prev.has(key(c1, r1))) return null;
    const out = []; let k = key(c1, r1); while (k >= 0) {out.unshift(cellPos(k % G.w, Math.floor(k / G.w))); k = prev.get(k);}
    return out.slice(1);
  }
  function spots() {   // 家里摆着的、猫能跳上去的地方 → [{x, y, z, kind}]
    let list = [];
    if (opt.furniture) list = opt.furniture();
    else if (ctx.life && ctx.life.state) {try {list = ctx.life.state().own.filter(u => u.placed && u.home === homeId);} catch (e) {list = [];}}
    const out = [];
    for (const u of list) {const k = u.kind || kindOf(u.id); if (!SPOTS[k]) continue; const cy = Math.cos(u.yaw || 0), sy = Math.sin(u.yaw || 0);
      for (const [lx, lz, h] of SPOTS[k]) out.push({x: u.x + lx * cy + lz * sy, z: u.z - lx * sy + lz * cy, y: (u.y != null ? u.y : G.y) + h, kind: k});}
    return out;
  }
  // ---- 状态 ----
  const S = {x: 0, y: G ? G.y : 0, z: 0, yaw: 0, mode: 'stand', path: null, pi: 0, run: false, arrive: null, j: null, jt: 0, on: null, rub: null, night: !!opt.night};
  if (opt.at) Object.assign(S, opt.at); else if (G) {const f = freeCells(); if (f.length) {const p = cellPos(...f[Math.floor(Math.random() * f.length)]); S.x = p.x; S.z = p.z;}}
  const pos = {x: S.x, y: S.y, z: S.z, yaw: 0, mode: 'stand', act: ''};
  let auto = !!G && opt.auto !== false, tok = 0, timers = [], lastRub = -1e9, clk = 0;
  const wait = s => new Promise(r => timers.push({t: s, r}));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pickW = arr => {const T = arr.reduce((s, a) => s + a[1], 0); let x = Math.random() * T; for (const a of arr) if ((x -= a[1]) <= 0) return a[0]; return arr[0][0];};
  const getPlayer = opt.getPlayer || (() => (window.__v2 && window.__v2.P) || null);
  function playerNear() {
    if (!G) return null; const P = getPlayer(); if (!P) return null;
    if (Math.abs((P.y || 0) - G.y) > 1.2) return null; const c = G.cell(P.x, P.z); if (c.c < 0 || c.r < 0 || c.c >= G.w || c.r >= G.h) return null;
    return Math.hypot(P.x - S.x, P.z - S.z) < 6 ? P : null;
  }
  function stop() {tok++; for (const t of timers) t.r(false); timers = []; if (S.arrive) {const a = S.arrive; S.arrive = null; a(false);}
    if (S.mode === 'jump' && S.j) {S.x = S.j.b.x; S.y = S.j.b.y; S.z = S.j.b.z; const r = S.j.res; S.j = null; r(false);}
    if (S.mode === 'move' || S.mode === 'rub') S.mode = 'stand';}
  // 走到 (x, z)：按格子找路；run = 跑
  function go(x, z, run = false) {
    if (!G) {S.path = [{x, z}]; } else {const t = G.cell(x, z); let c = t.c, r = t.r; if (!walk(c, r)) {const n = nearestFree(x, z); if (!n) return Promise.resolve(false); [c, r] = n;}
      const p = path(S.x, S.z, c, r); if (!p) return Promise.resolve(false); if (walk(t.c, t.r)) p.push({x, z}); S.path = p;}
    if (S.on) return Promise.resolve(false);
    S.pi = 0; S.run = run; S.mode = 'move'; anim(run ? 'run' : 'walk');
    return new Promise(res => {S.arrive = res;});
  }
  function jump(to) {
    S.mode = 'jump'; S.jt = 0; S.yaw = Math.atan2(to.x - S.x, to.z - S.z); anim('jump', {fade: .1});
    return new Promise(res => {S.j = {a: {x: S.x, y: S.y, z: S.z}, b: to, res};});
  }
  const rest = (name, sec) => {S.mode = 'stand'; anim(name, {fade: .4}); return wait(sec);};
  // ---- 自己溜达 ----
  async function jumpDown(my) {
    const sp = S.on; if (!sp) return true; const n = nearestFree(sp.x, sp.z, .45); if (!n) return false;
    const p = cellPos(...n); S.on = null; await jump({x: p.x, y: G.y, z: p.z}); return my === tok;
  }
  async function toSpot(sp, my) {
    const n = nearestFree(sp.x, sp.z, .4); if (!n) return false; const p = cellPos(...n);
    if (!await go(p.x, p.z) || my !== tok) return false;
    S.yaw = Math.atan2(sp.x - S.x, sp.z - S.z); await rest('idle', rnd(.3, .8)); if (my !== tok) return false;
    await jump({x: sp.x, y: sp.y, z: sp.z}); if (my !== tok) return false; S.on = sp;
    {const m = G.at((G.w - 1) / 2, (G.h - 1) / 2); S.yaw = Math.atan2(m.x - S.x, m.z - S.z);}   // 上去以后转身朝屋里
    return true;
  }
  async function brain(my) {
    await wait(rnd(.5, 1.5));
    while (my === tok && auto) {
      const night = S.night, P = playerNear(), SP = spots();
      if (S.on) {   // 在家具上：多半接着待着，不然跳下来
        const what = pickW([['stay', night ? 3 : 1.2], ['down', 1]]);
        if (what === 'stay') {await rest(night || Math.random() < .4 ? 'sleep' : pickW([['lie', 2], ['sit', 1]]), night ? rnd(40, 110) : rnd(10, 30)); continue;}
        if (!await jumpDown(my)) {await rest('idle', 1); continue;} await rest('idle', rnd(.4, 1)); continue;
      }
      const act = pickW([['wander', 3], ['rest', 2.2], ['furn', SP.length ? 2.2 : 0], ['rub', P && clk - lastRub > 40 ? 1.6 : 0], ['sleep', night ? 6 : .5]]);
      if (act === 'wander') {
        const f = freeCells().filter(([c, r]) => {const p = cellPos(c, r), d = Math.hypot(p.x - S.x, p.z - S.z); return d > 1 && d < 5;}); if (!f.length) {await rest('idle', 2); continue;}
        const p = cellPos(...f[Math.floor(Math.random() * f.length)]), far = Math.hypot(p.x - S.x, p.z - S.z) > 3;
        await go(p.x, p.z, far && Math.random() < .25); if (my !== tok) return;
        await rest(pickW([['idle', 2], ['sit', 2], ['lie', 1]]), rnd(2, 6));
      } else if (act === 'rest') await rest(pickW([['sit', 3], ['lie', 2], ['idle', 1.5], ['play', .6]]), rnd(4, 12));
      else if (act === 'furn') {const sp = SP[Math.floor(Math.random() * SP.length)]; if (!await toSpot(sp, my)) {if (my !== tok) return; await rest('idle', 1);}}
      else if (act === 'rub') {
        const a = Math.atan2(S.x - P.x, S.z - P.z), tx = P.x + Math.sin(a) * .35, tz = P.z + Math.cos(a) * .35;
        if (!await go(tx, tz)) {if (my !== tok) return; await rest('idle', 1); continue;} if (my !== tok) return;
        S.mode = 'rub'; lastRub = clk; S.rub = {a, t: rnd(3, 5), dir: Math.random() < .5 ? 1 : -1}; anim('rub', {fade: .3});
        await new Promise(r => {S.rub.res = r;}); if (my !== tok) return;
        const Q = getPlayer(); if (Q) S.yaw = Math.atan2(Q.x - S.x, Q.z - S.z); await rest('sit', rnd(3, 6));
      } else {   // 睡：有猫窝 / 沙发 / 床就去那儿睡，不然就地蜷着
        const beds = SP.filter(s => s.kind === 'cat_bed' || s.kind === 'sofa' || s.kind === 'bed');
        if (beds.length && Math.random() < .75) {if (!await toSpot(beds[Math.floor(Math.random() * beds.length)], my)) {if (my !== tok) return; continue;} if (my !== tok) return;}
        await rest('sleep', night ? rnd(60, 150) : rnd(20, 45));
      }
    }
  }
  function setAuto(on) {stop(); auto = !!on && !!G; if (auto) brain(tok);}
  // ---- 每帧 ----
  const turn = (to, k) => {let d = to - S.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); S.yaw += d * Math.min(1, k);};
  function update(dt) {
    dt = Math.min(dt || 0, .1); clk += dt; mixer.update(dt);
    for (let i = timers.length - 1; i >= 0; i--) if ((timers[i].t -= dt) <= 0) {const t = timers.splice(i, 1)[0]; t.r(true);}
    if (S.mode === 'move' && S.path) {
      const tg = S.path[S.pi], v = (S.run ? 1.7 : .55) * (opt.speed || 1), dx = tg.x - S.x, dz = tg.z - S.z, d = Math.hypot(dx, dz);
      if (d < .06) {if (++S.pi >= S.path.length) {S.mode = 'stand'; S.path = null; anim('idle', {fade: .3}); const a = S.arrive; S.arrive = null; if (a) a(true);}}
      else {turn(Math.atan2(dx, dz), dt * 7); const st = Math.min(d, v * dt); S.x += dx / d * st; S.z += dz / d * st;}
    } else if (S.mode === 'jump' && S.j) {
      S.jt += dt; const {a, b} = S.j, u = Math.max(0, Math.min(1, (S.jt - .33) / .29)), H = .16 + Math.max(0, b.y - a.y) * .35 + Math.max(0, a.y - b.y) * .1;
      S.x = a.x + (b.x - a.x) * u; S.z = a.z + (b.z - a.z) * u; S.y = a.y + (b.y - a.y) * u + H * 4 * u * (1 - u);
      if (S.jt >= .9) {S.mode = 'stand'; S.x = b.x; S.y = b.y; S.z = b.z; const r = S.j.res; S.j = null; anim('idle', {fade: .2}); r(true);}
    } else if (S.mode === 'rub' && S.rub) {   // 绕着玩家脚边慢慢转半圈
      const P = getPlayer(); if (P) {S.rub.a += S.rub.dir * .55 * dt; S.x = P.x + Math.sin(S.rub.a) * .33; S.z = P.z + Math.cos(S.rub.a) * .33; turn(S.rub.a + S.rub.dir * Math.PI / 2, dt * 6);}
      if ((S.rub.t -= dt) <= 0) {S.mode = 'stand'; const r = S.rub.res; S.rub = null; if (r) r(true);}
    }
    root.position.set(S.x, S.y, S.z); root.rotation.y = S.yaw;
    Object.assign(pos, {x: S.x, y: S.y, z: S.z, yaw: S.yaw, mode: S.mode, act: curName});
  }
  // ---- 对外（给玩法用的 play / walkTo 会停掉自己溜达）----
  function play(name, o) {if (auto) setAuto(false); return anim(name, o);}
  async function walkTo(x, z, o = {}) {if (auto) setAuto(false); else stop(); if (S.on && G) await jumpDown(tok); S.on = null; return go(x, z, !!o.run);}
  function setNight(on) {const was = S.night; S.night = !!on; if (auto && S.night && !was && Math.random() < .6) {stop(); brain(tok);}}
  const onTod = t => setNight((t.night || 0) > .5); (ctx.onTod = ctx.onTod || []).push(onTod);
  function dispose() {dress.dispose();disposeDetails?.();stop(); auto = false; mixer.stopAllAction(); root.parent && root.parent.remove(root); const i = ctx.onTod.indexOf(onTod); if (i >= 0) ctx.onTod.splice(i, 1);
    model.traverse(o => {if (o.isMesh) o.geometry.dispose();});}
  const state = () => ({mode: S.mode, act: curName, on: S.on ? S.on.kind : null, auto, night: S.night, x: S.x, y: S.y, z: S.z});
  update(0); if (auto) brain(tok); else anim('idle');
  const lookAt = (x, z) => {S.yaw = Math.atan2(x - S.x, z - S.z);};   // 地编 12-11：宠物吃饭、玩的时候转过去对着碗 / 猫爬架
  const place = (x, y, z, yaw) => {S.x = x; S.y = y; S.z = z; if (yaw != null) S.yaw = yaw; S.on = null;};   // 跟着出门：位置由 pets_out.js 每帧给
  return {root, wear:dress.put, play, walkTo, update, auto: setAuto, setNight, state, pos, dispose, lookAt, place, actions: Object.keys(ACT)};
}
