// ---------- 养宠物（地编 12-11，总策划批的宠物方案第一批：猫 + 宠物店 + 在家）----------
// 存档 xm.pets：{v, pets: [{id, kind, breed, name, home, traits, love, full, clean, mood, t, ...}], kib（开着那袋猫粮还剩几顿）, bowl: {家: 碗里几顿}}
//   旧档 xm.pet（鼓浪屿小橘）领养过的，第一次读的时候搬进来（名字、亲密度、猫粮照旧）。
// 能住的家：帝景苑、康莱德、民宿院子（ctx.homeGrid 1 米格）；莲坂、国贸上城、湖畔、台湾山庄一楼、金尚选定那一户（ctx.homeFlats，这里自己划 0.5 米格）。
//   每套家给猫定三个位置：窝（睡觉）、碗（吃饭）、猫爬架（玩）；金尚按装修家具位（decor_data.js SLOTS）放：窝在沙发旁、碗在冰箱边、爬架在茶几边。
// 需要：饱腹、清洁、心情（0～100，按游戏时间往下掉；人不在也照算，碗里有粮自己会去吃）；亲密度 0～100。
// 性格（pet_breeds.js TRAITS）：黏人（进门来迎、蹭得多、亲密度涨得快）、贪吃（饿得快、碗空了追着你叫）、调皮（跑酷、推东西、玩得多）、
//   爱叫（常喵喵叫）、胆大 / 胆小（胆大叼玩具给你；胆小进门先躲窝里）。
// 对外：ctx.pets = {list, at(home), add(o), canAdd(home), pickHome(), kibble(), eatKibble(), body(id), HOMES, MAX}
import {makeCat} from './cat.js?v=720';
import {BREED, dressCat, rollTraits, traitTags, CAT_NAMES} from './pet_breeds.js?v=720';
import {SLOTS} from './decor_data.js?v=720';

export const PET_HOMES = ['dijing', 'conrad', 'bnb', 'lianban', 'shangcheng', 'hupan', 'taiwan', 'jinshang'];

export function makePets(ctx) {
  if (ctx.pets) return ctx.pets;
  const {THREE: T} = ctx, MAX = 3;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const G = () => ctx.game;
  const clock = () => G() && G().clock ? G().clock() : 0;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
  const pickW = arr => {const tot = arr.reduce((s, a) => s + a[1], 0); let x = Math.random() * tot; for (const a of arr) if ((x -= a[1]) <= 0) return a[0]; return arr[0][0];};

  // ---- 存档 ----
  const LS = 'xm.pets';
  const S = (() => {let s = null; try {s = JSON.parse(localStorage.getItem(LS));} catch (e) {}
    if (!s || !Array.isArray(s.pets)) {s = {v: 1, pets: [], kib: 0, bowl: {}, n: 0};
      try {const o = JSON.parse(localStorage.getItem('xm.pet')) || {};   // 旧档：鼓浪屿小橘
        if (o.adopted) s.pets.push(newPet({breed: 'orange', name: o.name || '小橘', home: o.home || 'dijing', from: 'stray', love: o.love || 0, traits: {cling: .7, greedy: .85, naughty: .5, vocal: .45, brave: .6}}, s));
        s.kib = o.kib || 0;} catch (e) {}}
    s.bowl = s.bowl || {}; return s;})();
  function newPet(o, s = S) {const now = clock();
    return {id: 'p' + (++s.n || (s.n = 1)) + '_' + Math.floor(Math.random() * 1e4), kind: o.kind || 'cat', breed: o.breed, name: o.name, home: o.home, from: o.from || 'shop',
      traits: o.traits || rollTraits(o.breed), love: o.love != null ? o.love : 5, full: 80, clean: 90, mood: 75, t: now, born: Math.floor(now / 1440), starve: 0, lastPlay: -1e9, lastPet: -1e9, lastBrush: -1e9};}
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  save();
  const owns = h => {try {return ctx.homes && ctx.homes.state().owned.includes(h);} catch (e) {return false;}};
  const at = h => S.pets.filter(p => p.home === h);
  const canAdd = h => PET_HOMES.includes(h) && owns(h) && at(h).length < MAX;
  function pickHome() {let st = {}; try {st = ctx.homes.state();} catch (e) {}
    const own = (st.owned || []).filter(h => PET_HOMES.includes(h)); if (st.cur && own.includes(st.cur) && at(st.cur).length < MAX) return st.cur;
    return own.find(h => at(h).length < MAX) || null;}
  const homeName = h => {try {const H = ctx.homes.byId(h); return (H && (H.n || H.name)) || h;} catch (e) {return h;}};
  function add(o) {const home = o.home || pickHome(); if (!home || !canAdd(home)) return null;
    const used = new Set(S.pets.map(p => p.name)), name = o.name || CAT_NAMES.find(n => !used.has(n)) || '咪咪';
    const p = newPet({...o, home, name}); S.pets.push(p); save(); emit('pet_adopt', {id: p.id, breed: p.breed, home}); return p;}

  // ---- 猫粮：背包一袋 = 10 顿，先吃开着的那袋 ----
  const kibble = () => S.kib + ((G() && G().countItem ? G().countItem('cat_kibble') : 0) * 10);
  function eatKibble() {if (S.kib <= 0) {if (!(G() && G().useItem && G().useItem('cat_kibble'))) return false; S.kib = 10;} S.kib--; save(); return true;}

  // ---- 每套家的格子：有 homeGrid 用它；套房（homeFlats）自己划 0.5 米格 ----
  const flatOf = h => {const F = ctx.homeFlats || {};
    if (h === 'jinshang') {const J = ctx.homeJinshang, k = J && J.pick && J.pick(); if (!k) return null; const U = J.UNITS[k]; return {f: F[U.J === 'J1' ? 'jinshang_1' : 'jinshang_2'], U, o: U.u0 - (U.J === 'J1' ? 0 : 21.0)};}
    return F[h] ? {f: F[h]} : null;};
  const grids = {};
  function flatGrid(h) {
    const fo = flatOf(h); if (!fo || !fo.f) return null; const {f, U, o} = fo, s = .5;
    let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    const lim = U ? [o, -.05, o + U.W, 9.5] : [-45, -45, 45, 45];   // 金尚只划选定那一户（不要阳台：v < 0）
    for (let u = lim[0]; u <= lim[2]; u += .25) for (let v = lim[1]; v <= lim[3]; v += .25) if (f.walkable(u, v)) {u0 = Math.min(u0, u); v0 = Math.min(v0, v); u1 = Math.max(u1, u); v1 = Math.max(v1, v);}
    if (u0 > u1) return null;   // 还没盖（套房走近才盖）
    const w = Math.ceil((u1 - u0) / s), hh = Math.ceil((v1 - v0) / s), cells = new Uint8Array(w * hh).fill(1), Y = f.Y;
    for (let r = 0; r < hh; r++) for (let c = 0; c < w; c++) {const u = u0 + (c + .5) * s, v = v0 + (r + .5) * s; let ok = true;
      for (const [du, dv] of [[0, 0], [-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) {if (!f.walkable(u + du, v + dv)) {ok = false; break;} const [x, z] = f.L2W(u + du, v + dv); if (ctx.blocked && ctx.blocked(x, z, Y + .05)) {ok = false; break;}}
      cells[r * w + c] = ok ? 0 : 1;}
    // 只留最大的一块连通区（楼梯口、柜子后面的缝不算）
    const lab = new Int32Array(w * hh).fill(-1); let best = -1, bestN = 0;
    for (let i = 0; i < w * hh; i++) if (!cells[i] && lab[i] < 0) {let n = 0; const Q = [i]; lab[i] = i;
      while (Q.length) {const j = Q.pop(); n++; const c = j % w, r = (j / w) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {const nc = c + dc, nr = r + dr, k = nr * w + nc; if (nc >= 0 && nr >= 0 && nc < w && nr < hh && !cells[k] && lab[k] < 0) {lab[k] = i; Q.push(k);}}}
      if (n > bestN) {bestN = n; best = i;}}
    for (let i = 0; i < w * hh; i++) if (!cells[i] && lab[i] !== best) cells[i] = 1;
    return {id: h, n: homeName(h), y: Y, w, h: hh, size: s, cells, flat: fo,
      at: (c, r) => {const [x, z] = f.L2W(u0 + (c + .5) * s, v0 + (r + .5) * s); return {x, z, y: Y};},
      cell: (x, z) => {const [u, v] = f.W2L(x, z); return {c: Math.floor((u - u0) / s), r: Math.floor((v - v0) / s)};},
      get: (c, r) => c < 0 || r < 0 || c >= w || r >= hh ? 1 : cells[r * w + c],
      uv: (u, v) => {const [x, z] = f.L2W(u, v); return {x, z};}};
  }
  function gridOf(h) {if (grids[h]) return grids[h]; const g = (ctx.homeGrid && ctx.homeGrid[h]) || flatGrid(h); if (g) grids[h] = g; return g;}

  // 最大的一块连通区（帝景苑 1 米格的门洞常被算成墙，屋子会断成几块：猫、碗、窝都放在最大那块里）
  function mainArea(g) {const w = g.w, hh = g.h, lab = new Int32Array(w * hh).fill(-1); let best = -1, bestN = 0;
    for (let i = 0; i < w * hh; i++) {const c0 = i % w, r0 = (i / w) | 0; if (g.get(c0, r0) === 1 || lab[i] >= 0) continue; let n = 0; const Q = [i]; lab[i] = i;
      while (Q.length) {const j = Q.pop(); n++; const c = j % w, r = (j / w) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {const nc = c + dc, nr = r + dr, k = nr * w + nc; if (nc >= 0 && nr >= 0 && nc < w && nr < hh && g.get(nc, nr) !== 1 && lab[k] < 0) {lab[k] = i; Q.push(k);}}}
      if (n > bestN) {bestN = n; best = i;}}
    const out = []; for (let i = 0; i < w * hh; i++) if (lab[i] === best) out.push([i % w, (i / w) | 0]); return out;}
  // ---- 窝、碗、猫爬架的位置 ----
  function spotsOf(h, g) {
    const free = mainArea(g); g.main = free;
    if (!free.length) return null;
    const P = ([c, r]) => g.at(c, r), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), cs = g.size || 1;
    const blockedAround = ([c, r], R) => {let n = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (g.get(c + i, r + j) === 1) n++; return n;};
    const clear = ([c, r]) => {for (let R = 1; R < 12; R++) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if ((Math.abs(i) === R || Math.abs(j) === R) && g.get(c + i, r + j) === 1) return R; return 12;};
    const near = (pt, avoid = [], minD = 1.2) => {let b = null, bd = 1e9; for (const q of free) {const p = P(q); if (avoid.some(a => dist(p, a) < minD)) continue; const d = dist(p, pt); if (d < bd) {bd = d; b = p;}} return b;};
    let bed, bowl, play;
    if (h === 'jinshang' && g.flat && g.flat.U) {   // 金尚：跟装修家具位对齐
      const {U, o} = g.flat, SL = SLOTS[U.k] || [], sl = ty => SL.find(q => q[2] === ty), L = (u, v) => g.uv(o + u, v);
      const so = sl('sofa'), ct = sl('ctable'), fr = sl('fridge');
      if (so) bed = near(L(so[3] + .55, so[4] + 1.45));
      if (fr) bowl = near(L(fr[3] + .55, fr[4] - .45), bed ? [bed] : []);
      if (ct) play = near(L(ct[3] + 1.1, ct[4] - 1.2), [bed, bowl].filter(Boolean));
    }
    // 别的家：碗放厨房冰箱边（有 homeKitchens 的），窝找最靠墙角的格子，猫爬架放最空的地方
    const K = ctx.homeKitchens && ctx.homeKitchens[h];
    if (!play) {let b = null, bv = -1; for (const q of free) {const v = clear(q); if (v > bv) {bv = v; b = q;}} play = P(b);}
    if (!bed) {let b = null, bv = -1e9; for (const q of free) {const p = P(q); if (dist(p, play) < 2) continue; const v = blockedAround(q, Math.round(.7 / cs)) - dist(p, play) * .05; if (v > bv) {bv = v; b = q;}} bed = b ? P(b) : near(play, [play]);}
    if (!bowl) {const fx = K && K.fridge ? {x: K.fridge.x, z: K.fridge.z} : null;
      if (fx) bowl = near(fx, [bed, play], 1.2);
      else {let b = null, bv = -1e9; for (const q of free) {const p = P(q); if (dist(p, bed) < 2 || dist(p, play) < 1.5) continue; const v = blockedAround(q, Math.round(.6 / cs)) * 2 - Math.abs(dist(p, bed) - 4); if (v > bv) {bv = v; b = q;}} bowl = b ? P(b) : near(bed, [bed, play]);}}
    const mid = g.at((g.w - 1) / 2, (g.h - 1) / 2), face = p => Math.atan2(mid.x - p.x, mid.z - p.z);
    return {bed: {...bed, yaw: face(bed)}, bowl: {...bowl, yaw: face(bowl)}, play: {...play, yaw: face(play)}, y: g.y};
  }
  // 摆出来的样子：猫窝（软垫圈）、两个碗（粮 + 水）、猫爬架（剑麻柱 + 小平台 + 吊球）
  const M = (c, r = .85) => {const m = new T.MeshStandardMaterial({color: c, roughness: r}); m.userData.toy = true; return m;};
  const MAT = {bed: M('#c88a5c'), cush: M('#f2e4cf'), bowl: M('#e48f9a', .5), water: M('#7fb7e0', .3), food: M('#8a5a32', .9), rope: M('#cdb48a', 1), board: M('#e9dcc6'), ball: M('#e5534b', .5), base: M('#b98c62')};
  function buildProps(sp) {
    const g = new T.Group(); g.name = 'pet_props'; g.userData.noFarCull = true; const y = sp.y + .005;
    const put = (o, s, dx = 0, dz = 0, dy = 0) => {const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); o.position.set(s.x + dx * cy + dz * sy, y + dy, s.z - dx * sy + dz * cy); o.castShadow = true; o.receiveShadow = true; g.add(o); return o;};
    {const r = put(new T.Mesh(new T.TorusGeometry(.2, .07, 10, 24), MAT.bed), sp.bed, 0, 0, .07); r.rotation.x = -Math.PI / 2; put(new T.Mesh(new T.CylinderGeometry(.2, .2, .05, 24), MAT.cush), sp.bed, 0, 0, .03);}
    put(new T.Mesh(new T.CylinderGeometry(.085, .065, .05, 18, 1, true), MAT.bowl), sp.bowl, -.1, 0, .025).material.side = T.DoubleSide;
    put(new T.Mesh(new T.CircleGeometry(.065, 18), MAT.bowl), sp.bowl, -.1, 0, .003).rotation.x = -Math.PI / 2;
    const food = put(new T.Mesh(new T.CylinderGeometry(.07, .06, .03, 14), MAT.food), sp.bowl, -.1, 0, .018);
    put(new T.Mesh(new T.CylinderGeometry(.085, .065, .05, 18, 1, true), MAT.bowl), sp.bowl, .1, 0, .025).material.side = T.DoubleSide;
    put(new T.Mesh(new T.CylinderGeometry(.075, .062, .03, 14), MAT.water), sp.bowl, .1, 0, .015);
    put(new T.Mesh(new T.BoxGeometry(.5, .04, .5), MAT.base), sp.play, 0, 0, .02);
    put(new T.Mesh(new T.CylinderGeometry(.05, .05, .7, 10), MAT.rope), sp.play, -.1, -.08, .38);
    put(new T.Mesh(new T.CylinderGeometry(.045, .045, .38, 10), MAT.rope), sp.play, .14, .1, .21);
    put(new T.Mesh(new T.BoxGeometry(.36, .04, .32), MAT.board), sp.play, -.04, -.02, .74);
    put(new T.Mesh(new T.BoxGeometry(.24, .04, .24), MAT.board), sp.play, .14, .1, .42);
    put(new T.Mesh(new T.SphereGeometry(.035, 10, 8), MAT.ball), sp.play, .1, -.12, .55);
    put(new T.Mesh(new T.CylinderGeometry(.002, .002, .18, 4), MAT.rope), sp.play, .1, -.12, .64);
    (ctx.scene).add(g);
    return {g, food, dispose() {g.parent && g.parent.remove(g); g.traverse(o => {if (o.isMesh) o.geometry.dispose();});}};
  }

  // ---- 每套家：格子、位置、摆设、猫的身子（玩家走近才读，走远放掉）----
  const H = {};   // h → {g, sp, props, cats: {id: cat}, inside, loading}
  async function ensureHome(h) {
    let E = H[h]; if (E && (E.loading || E.ready)) return E; E = H[h] = E || {cats: {}, inside: false};
    const g = gridOf(h); if (!g) return E; E.loading = true;
    try {E.g = g; E.sp = spotsOf(h, g); if (!E.sp) {E.loading = false; return E;} E.props = buildProps(E.sp); E.ready = true;
      for (const p of at(h)) await ensureCat(E, p);} catch (e) {console.warn('养宠物：家', h, e);}
    E.loading = false; return E;
  }
  async function ensureCat(E, p) {if (E.cats[p.id]) return E.cats[p.id];
    const b = BREED[p.breed] || BREED.orange;
    const F = E.g.main || [], q = F.length ? F[Math.floor(Math.random() * F.length)] : null, at0 = q ? E.g.at(q[0], q[1]) : null;
    const c = await makeCat(ctx, {home: E.g, at: at0 ? {x: at0.x, y: E.g.y, z: at0.z, yaw: Math.random() * 6.28} : undefined, dress: m => dressCat(m, b, T), getPlayer: () => ctx.__P, furniture: () => {
      let L = []; try {L = ctx.life && ctx.life.state ? ctx.life.state().own.filter(u => u.placed && u.home === E.g.id) : [];} catch (e) {} return [...L, {kind: 'cat_bed', x: E.sp.bed.x, z: E.sp.bed.z, y: E.sp.y, yaw: 0}];}});
    c.root.name = 'pet_' + p.id; c.root.userData.noFarCull = true; c.pet = p; c.busy = 0; c.next = rnd(4, 10); E.cats[p.id] = c; return c;}
  function dropHome(h) {const E = H[h]; if (!E) return; for (const id in E.cats) E.cats[id].dispose(); if (E.props) E.props.dispose(); delete H[h]; delete grids[h];}
  const homeCenter = h => {const g = gridOf(h); return g ? {...g.at((g.w - 1) / 2, (g.h - 1) / 2), y: g.y} : null;};
  const insideHome = (E, P) => {if (!E || !E.g || !P || Math.abs((P.y || 0) - E.g.y) > 1.6) return false; const c = E.g.cell(P.x, P.z); if (E.g.flat && E.g.flat.f.inside) return E.g.flat.f.inside(P); return c.c >= 0 && c.r >= 0 && c.c < E.g.w && c.r < E.g.h;};

  // ---- 需要按游戏时间往下掉（人不在也算）；碗里有粮、饿了会自己去吃 ----
  function sim(p, now) {
    let dm = now - (p.t == null ? now : p.t); p.t = now; if (!(dm > 0)) return; dm = Math.min(dm, 1440 * 5);
    const tr = p.traits || {}, E = H[p.home], body = E && E.cats[p.id];
    p.full = clamp(p.full - dm * (100 / 1200) * (.8 + .5 * (tr.greedy || .5)));
    p.clean = clamp(p.clean - dm * (100 / 4320));
    p.mood = clamp(p.mood - dm * (100 / 2160) * (p.full < 20 ? 2 : 1) + (E && E.inside ? dm * .04 : 0));
    if (p.full < 55 && (S.bowl[p.home] || 0) > 0 && !body) {S.bowl[p.home]--; p.full = clamp(p.full + 55);}   // 人不在：自己吃
    if (p.full <= 0) {p.starve += dm; while (p.starve >= 360) {p.starve -= 360; love(p, -3, true);}} else p.starve = 0;
  }
  function love(p, d, quiet) {const o = p.love; d = d > 0 ? d * (1 + ((p.traits || {}).cling || .5) * .5) : d; p.love = clamp(Math.round((p.love + d) * 10) / 10); save();
    if (p.love !== o) {emit('pet_love', {id: p.id, love: p.love}); if (p.kind === 'cat') emit('cat_love', p.love);} if (o < 100 && p.love >= 100) {emit('pet_love100', p.id); if (p.kind === 'cat') emit('cat_love100', 1);}
    if (!quiet) for (const [k, t] of [[30, '会蹭你的腿了'], [60, '开始黏着你了'], [100, '最亲你了']]) if (o < k && p.love >= k) toast(`${p.name}${t}`, `亲密度 ${Math.round(p.love)}`);}

  // ---- 家里的活动：饿了去碗边吃、去猫爬架玩、进门迎接 / 躲起来、随机小事 ----
  const wait = s => new Promise(r => setTimeout(r, s * 1000));
  // 一段动作：新的一段（菜单里点的）会顶掉正在做的那段（tok 对不上就停）
  async function script(c, f, force) {if (c.busy > 0 && !force) return; const my = c.tok = (c.tok || 0) + 1; c.busy = 1;
    const chk = () => {if (my !== c.tok) throw 'cut';}, A = {walk: async (x, z, o) => {chk(); const r = await c.walkTo(x, z, o); chk(); return r;}, wait: async t => {chk(); await wait(t); chk();}};
    try {await f(A);} catch (e) {if (e === 'cut') return;} if (my !== c.tok) return; c.busy = 0; c.auto(true); c.next = rnd(6, 14);}
  const nearSpot = (E, s, d = .32) => {const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); return {x: s.x + d * sy, z: s.z + d * cy};};
  function goEat(E, c, force) {return script(c, async A => {const p = c.pet, s = E.sp.bowl, q = nearSpot(E, s, .3);
    await A.walk(q.x, q.z, {run: (p.traits.greedy || 0) > .7}); c.lookAt(s.x, s.z); c.play('eat'); await A.wait(6);
    if ((S.bowl[p.home] || 0) > 0) {S.bowl[p.home]--; p.full = clamp(p.full + 55); p.mood = clamp(p.mood + 4); save();}}, force);}
  function goPlay(E, c) {return script(c, async A => {const s = E.sp.play, q = nearSpot(E, s, .45);
    await A.walk(q.x, q.z, {run: Math.random() < .5}); c.lookAt(s.x, s.z); c.play('play'); await A.wait(rnd(3, 6)); c.play('jump'); await A.wait(1.2); c.pet.mood = clamp(c.pet.mood + 5); save();});}
  function toPlayer(c, run, act = 'rub', sec = 3) {return script(c, async A => {const P = ctx.__P; if (!P) return; const dx = c.pos.x - P.x, dz = c.pos.z - P.z, d = Math.hypot(dx, dz) || 1;
    await A.walk(P.x + dx / d * .45, P.z + dz / d * .45, {run}); const Q = ctx.__P; if (Q) c.lookAt(Q.x, Q.z); c.play(act); await A.wait(sec);});}
  function hide(E, c) {return script(c, async A => {const s = E.sp.bed; await A.walk(s.x, s.z, {run: true}); c.play('lie'); await A.wait(rnd(8, 15));});}
  function zoomies(E, c) {return script(c, async A => {for (let i = 0; i < 4; i++) {const n = [E.sp.bed, E.sp.play, E.sp.bowl][Math.floor(Math.random() * 3)]; const q = nearSpot(E, n, rnd(.8, 1.6)); await A.walk(q.x, q.z, {run: true});} c.play('sit'); await A.wait(2);});}
  function onArrive(E) {   // 进门：黏人的跑过来，胆小的先躲
    let i = 0; const P0 = ctx.__P; for (const id in E.cats) {const c = E.cats[id], tr = c.pet.traits || {}; if (P0 && Math.hypot(c.pos.x - P0.x, c.pos.z - P0.z) > 15) continue; setTimeout(() => {
      if ((tr.brave || .5) < .3) {hide(E, c); toast(`${c.pet.name}躲进窝里偷看你`, '胆小 · 多摸摸它就不怕了');}
      else if ((tr.cling || .5) > .55 || Math.random() < .3) {toPlayer(c, true, 'rub', 3.5); if (i === 0) toast(`${c.pet.name}跑到门口迎你`, (tr.vocal || 0) > .6 ? '喵喵喵叫个不停' : '尾巴竖得高高的'); love(c.pet, .5, true);}}, 800 + i * 900); i++;}
  }
  function event(E, c) {   // 人在家：隔一阵按性格来一件小事
    const p = c.pet, tr = p.traits || {}, empty = !(S.bowl[p.home] > 0);
    const k = pickW([['zoom', .3 + tr.naughty * 1.6], ['knock', tr.naughty > .55 ? tr.naughty : 0], ['meow', tr.vocal * 1.4], ['beg', empty && p.full < 50 ? .5 + tr.greedy * 2 : 0],
      ['gift', tr.brave > .6 ? tr.brave * .8 : 0], ['rub', .3 + tr.cling * 1.2], ['groom', p.clean < 60 ? .6 : .15], ['play', .4 + tr.naughty]]);
    if (k === 'zoom') {zoomies(E, c); toast(`${p.name}突然在屋里跑酷`, '调皮 · 从这头冲到那头');}
    else if (k === 'knock') {toPlayer(c, false, 'play', 2); toast(`${p.name}把桌上的笔一爪子推到地上`, '还回头看了你一眼');}
    else if (k === 'meow') {toPlayer(c, false, 'sit', 3); toast(`${p.name}：喵～`, empty ? '碗空了' : p.mood < 40 ? '好像想要人陪' : '爱叫 · 跟你聊天');}
    else if (k === 'beg') {toPlayer(c, true, 'rub', 4); toast(`${p.name}追着你叫`, '贪吃 · 碗空了，按 F 添猫粮');}
    else if (k === 'gift') {toPlayer(c, false, 'sit', 3); love(p, 1, true); toast(`${p.name}叼来一只玩具老鼠放在你脚边`, '胆大 · 送你的礼物');}
    else if (k === 'rub') {toPlayer(c, false, 'rub', 4); love(p, .5, true);}
    else if (k === 'groom') {script(c, async A => {c.play('sit'); await A.wait(4);}); p.clean = clamp(p.clean + 6); save();}
    else goPlay(E, c);
  }

  // ---- 走近按 F：小菜单 ----
  const menu = document.createElement('div'); menu.className = 'panel';
  menu.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:12px 18px;border-radius:16px;background:rgba(255,250,240,.96);font:15px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.2);display:none;text-align:center;line-height:1.8;min-width:360px';
  document.body.appendChild(menu);
  let menuC = null, menuE = null;
  const bar = (n, v) => `<span style="display:inline-block;margin:0 6px">${n} <span style="display:inline-block;width:54px;height:8px;border-radius:4px;background:#e8dccb;vertical-align:middle;overflow:hidden"><i style="display:block;height:100%;width:${Math.round(v)}%;background:${v < 30 ? '#e0664f' : v < 60 ? '#e8b04a' : '#6fb56a'}"></i></span></span>`;
  const hm = m => `${Math.floor(m / 60)} 小时${m % 60 ? ' ' + Math.round(m % 60) + ' 分' : ''}`;
  function openMenu(E, c) {const p = c.pet, now = clock(), w = (t, cd) => Math.max(0, cd - (now - t)), b = BREED[p.breed] || {}, tags = traitTags(p.traits || {});
    const bowl = S.bowl[p.home] || 0, pl = w(p.lastPlay, 120), wand = G() && G().countItem && G().countItem('cat_wand') > 0;
    menu.innerHTML = `<b>🐱 ${p.name}</b> <small>${b.n || ''}${tags.length ? ' · ' + tags.join(' · ') : ''}</small><br>${bar('饱腹', p.full)}${bar('清洁', p.clean)}${bar('心情', p.mood)}<br><small>亲密度 ${Math.round(p.love)} · 碗里还有 ${bowl} 顿 · 猫粮 ${kibble()} 顿</small><br>` +
      `<kbd>1</kbd> 添猫粮${bowl >= 3 ? '（碗满了）' : kibble() ? '' : '（没猫粮了）'}　<kbd>2</kbd> 逗猫${!wand ? '（要逗猫棒）' : pl ? `（玩累了，${hm(pl)}后）` : ''}　<kbd>3</kbd> 摸摸　<kbd>4</kbd> 梳毛　<kbd>5</kbd> 改名<br><small>Esc 走开</small>`;
    menu.style.display = 'block'; menuC = c; menuE = E; if (window.xmUI && xmUI.hold) xmUI.hold('pets');}
  function closeMenu() {menu.style.display = 'none'; menuC = null; if (window.xmUI && xmUI.release) xmUI.release('pets');}
  function doAct(k) {const c = menuC, E = menuE; closeMenu(); if (!c) return; const p = c.pet, now = clock();
    if (k === 1) {const h = p.home; if ((S.bowl[h] || 0) >= 3) {toast('碗满了', `够${p.name}吃三顿`); return;} let n = 0; while ((S.bowl[h] || 0) < 3 && eatKibble()) {S.bowl[h] = (S.bowl[h] || 0) + 1; n++;}
      if (!n) {toast('没猫粮了', '手机「网购」→ 猫用品 → 猫粮三斤装 ¥88，或者去东坪山路的宠物店'); return;} save(); emit('cat_feed', 1); love(p, 2);
      toast(`碗里添了 ${n} 顿猫粮`, `猫粮还剩 ${kibble()} 顿`); if (p.full < 85) goEat(E, c, true);}
    else if (k === 2) {if (!(G() && G().countItem && G().countItem('cat_wand') > 0)) {toast('要一根逗猫棒', '手机「网购」→ 猫用品 → 羽毛逗猫棒 ¥32'); return;} if (now - p.lastPlay < 120) {toast(`${p.name}玩累了`, '趴着不理你'); return;}
      p.lastPlay = now; p.mood = clamp(p.mood + 25); love(p, 6); emit('cat_play', 1); toast(`${p.name}扑着羽毛转圈`, `心情 ${Math.round(p.mood)} · 亲密度 ${Math.round(p.love)}`);
      script(c, async A => {c.play('play'); await A.wait(3.5); c.play('jump'); await A.wait(1.2);}, true);}
    else if (k === 3) {if (now - p.lastPet < 30) {toast(`${p.name}眯着眼`, '刚摸过，让它歇会儿'); return;} p.lastPet = now; p.mood = clamp(p.mood + 6); love(p, 2);
      const tr = p.traits || {}; toast(p.name + ((tr.vocal || 0) > .6 ? '：喵呜～' : '：呼噜呼噜'), p.love >= 60 ? '蹭了蹭你的手' : (tr.brave || .5) < .3 ? '缩了一下，又凑过来' : '尾巴竖起来了'); script(c, async A => {c.play('sit'); await A.wait(3);}, true);}
    else if (k === 4) {if (now - p.lastBrush < 240) {toast(`${p.name}的毛还顺着呢`, '过几个小时再梳'); return;} p.lastBrush = now; p.clean = clamp(p.clean + 40); p.mood = clamp(p.mood + 4); love(p, 2); save();
      toast(`给${p.name}梳了梳毛`, `清洁 ${Math.round(p.clean)} · 梳下来一小团${(BREED[p.breed] || {}).n === '布偶猫' ? '（长毛猫掉得多）' : '毛'}`); script(c, async A => {c.play('lie'); await A.wait(4);}, true);}
    else if (k === 5) {const n = (prompt(`给${p.name}起个新名字`, p.name) || '').trim().slice(0, 8); if (n) {p.name = n; save(); toast(`以后就叫它「${n}」了`);}}
    save();
  }
  addEventListener('keydown', e => {if (!menuC) return; const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if (m) {e.stopImmediatePropagation(); e.preventDefault(); doAct(+m[1]);} else if (e.code === 'Escape' || e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); closeMenu();}}, true);
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', nearC = null, nearE = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || menuC || !nearC || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault(); show(); openMenu(nearE, nearC);}, true);

  // ---- 每帧 ----
  let look = 0, simT = 0, evT = rnd(40, 80);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); const P = ctx.__P; if (!P) return;
    for (const h in H) {const E = H[h]; for (const id in E.cats) {const c = E.cats[id]; if (Math.hypot(P.x - c.pos.x, P.z - c.pos.z) < 120) c.update(dt);}}
    look -= dt; if (look > 0) return; look = .25;
    simT -= .25; if (simT <= 0) {simT = 2; const now = clock(); for (const p of S.pets) sim(p, now); save();}
    // 走近哪套有猫的家就把它读出来；走远放掉
    const homesWith = new Set(S.pets.map(p => p.home));
    for (const h of homesWith) {const c = H[h] && H[h].g ? H[h].g.at((H[h].g.w - 1) / 2, (H[h].g.h - 1) / 2) : homeCenter(h); if (!c) continue;
      const d = Math.hypot(P.x - c.x, P.z - c.z), dy = Math.abs(P.y - c.y);
      if (d < 70 && dy < 25) {const E = H[h]; if (!E || (!E.ready && !E.loading)) ensureHome(h); else if (E.ready) for (const p of at(h)) if (!E.cats[p.id]) ensureCat(E, p);}
      else if (d > 130 && H[h]) dropHome(h);}
    for (const h in H) if (!homesWith.has(h)) dropHome(h);
    // 进门、家里的活动
    nearC = null; nearE = null; let nd = 1.7;
    for (const h in H) {const E = H[h]; if (!E.ready) continue; const inn = insideHome(E, P); if (inn && !E.inside) onArrive(E); E.inside = inn;
      if (E.props) E.props.food.visible = (S.bowl[h] || 0) > 0;
      for (const id in E.cats) {const c = E.cats[id], p = c.pet;
        if (c.busy <= 0 && (c.next -= .25) <= 0) {c.next = rnd(8, 16);
          if (p.full < 55 && (S.bowl[h] || 0) > 0) goEat(E, c);
          else if (Math.random() < .12 + (p.traits.naughty || 0) * .15) goPlay(E, c);}
        if (inn) {const d = Math.hypot(P.x - c.pos.x, P.z - c.pos.z); if (d < nd && Math.abs(P.y - c.pos.y) < 2.5) {nd = d; nearC = c; nearE = E;}}}
      if (inn) {evT -= .25; if (evT <= 0) {evT = rnd(50, 110); const cs = Object.values(E.cats).filter(c => c.busy <= 0); if (cs.length) event(E, cs[Math.floor(Math.random() * cs.length)]);}}}
    if (menuC || !(ctx.getMode && ctx.getMode() === 'walk') || !nearC) show();
    else {const p = nearC.pet, warn = p.full < 25 ? ' · 饿了' : p.clean < 25 ? ' · 该梳毛了' : p.mood < 25 ? ' · 不开心' : ''; show(`${p.name} · 亲密度 ${Math.round(p.love)}`, `${(BREED[p.breed] || {}).n || ''}${warn} · 喂食 · 逗猫 · 摸摸 · 梳毛`);}
  });

  return ctx.pets = {HOMES: PET_HOMES, MAX, list: () => S.pets, at, add, canAdd, pickHome, kibble, eatKibble, save, homeName,
    body: id => {for (const h in H) if (H[h].cats[id]) return H[h].cats[id]; return null;},
    _H: H, _S: S, spots: h => H[h] && H[h].sp, grid: gridOf, bowl: h => S.bowl[h] || 0};
}
