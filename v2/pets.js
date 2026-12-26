// ---------- 养宠物（地编 12-11，总策划批的宠物方案第一批：猫 + 宠物店 + 在家）----------
// 存档 xm.pets：{v, pets: [{id, kind, breed, name, home, traits, love, full, clean, mood, t, ...}], kib（开着那袋猫粮还剩几顿）, bowl: {家: 碗里几顿}}
//   旧档 xm.pet（鼓浪屿小橘）领养过的，第一次读的时候搬进来（名字、亲密度、猫粮照旧）。
// 能住的家：帝景苑、康莱德、民宿院子（ctx.homeGrid 1 米格）；莲坂、国贸上城、湖畔、台湾山庄一楼、金尚选定那一户（ctx.homeFlats，这里自己划 0.5 米格）。
//   每套家给猫定三个位置：窝（睡觉）、碗（吃饭）、猫爬架（玩）；金尚按装修家具位（decor_data.js SLOTS）放：窝在沙发旁、碗在冰箱边、爬架在茶几边。
// 需要：饱腹、清洁、心情（0～100，按游戏时间往下掉；人不在也照算，碗里有粮自己会去吃）；亲密度 0～100。
// 性格（pet_breeds.js TRAITS）：黏人（进门来迎、蹭得多、亲密度涨得快）、贪吃（饿得快、碗空了追着你叫）、调皮（跑酷、推东西、玩得多）、
//   爱叫（常喵喵叫）、胆大 / 胆小（胆大叼玩具给你；胆小进门先躲窝里）。
// 第二批（12-11）：狗（7 个品种，dog_<品种>.glb）——狗粮、狗碗、狗窝分开；带出门：狗牵绳、猫装猫包，跟在身后 1.5～3 米，
//   离开 25 米或卡住就瞬移到身后；开车坐副驾、骑电动车蹲踏板；一次只带一只（S.out，不存档：读档时都在家）。
// 对外：ctx.pets = {list, at(home), add(o), canAdd(home), pickHome(), kibble(kind), eatKibble(kind), body(id), out(), HOMES, MAX}
import {petLook} from './pet_dresser.js?v=1012';
import {makeCat} from './cat.js?v=1012';
import {BREED, dressCat, rollTraits, traitTags, CAT_NAMES, DOG_NAMES, dogUrl, breedImg, itemImgUrl} from './pet_breeds.js?v=1012';
import {SLOTS} from './decor_data.js?v=1012';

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
    s.bowl = s.bowl || {}; s.dkib = s.dkib || 0; s.out = null; return s;})();
  const isDog = p => p.kind === 'dog', bk = p => isDog(p) ? p.home + ':dog' : p.home;   // 狗碗另算
  // 第三批：家里的用品（网购「宠物」纸箱拆出来）：cat_bed 猫窝、dog_bed 狗窝、cat_tree 猫爬架、litter 猫砂盆、toys 玩具篮；碗不用买
  //   旧档（第一、二批时窝、爬架是白送的）：已经养了的家照旧有
  if (!S.gear) {S.gear = {}; for (const p of S.pets) {const g = S.gear[p.home] = S.gear[p.home] || {}; if (isDog(p)) g.dog_bed = 1; else g.cat_bed = g.cat_tree = 1;}}
  const gear = h => S.gear[h] || (S.gear[h] = {});
  const grow = p => !isDog(p) ? 1 : ((BREED[p.breed] || {}).sz || 1) * (p.from !== 'shop' ? 1 : .65 + .35 * Math.min(1, Math.max(0, Math.floor(clock() / 1440) - (p.born || 0)) / 10));   // 品种体型 × 店里买的幼犬十天长大
  function newPet(o, s = S) {const now = clock();
    return {id: 'p' + (++s.n || (s.n = 1)) + '_' + Math.floor(Math.random() * 1e4), kind: o.kind || 'cat', breed: o.breed, name: o.name, home: o.home, from: o.from || 'shop',
      traits: o.traits || rollTraits(o.breed), love: o.love != null ? o.love : 5, full: 80, clean: 90, mood: 75, t: now, born: Math.floor(now / 1440), starve: 0, lastPlay: -1e9, lastPet: -1e9, lastBrush: -1e9, lastWalk: now};}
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
    const kind = (BREED[o.breed] || {}).kind || o.kind || 'cat', used = new Set(S.pets.map(p => p.name)), name = o.name || (kind === 'dog' ? DOG_NAMES : CAT_NAMES).find(n => !used.has(n)) || (kind === 'dog' ? '旺财' : '咪咪');
    const had = at(home).some(q => q.kind === kind), p = newPet({...o, kind, home, name}); S.pets.push(p); save(); if (!had && H[home]) dropHome(home);   // 家里头一回来狗 / 猫：摆设重摆
    emit('pet_adopt', {id: p.id, breed: p.breed, kind, home}); return p;}

  // ---- 猫粮 / 狗粮：背包一袋 = 10 顿，先吃开着的那袋 ----
  const FOOD = {cat: {it: 'cat_kibble', k: 'kib', n: '猫粮'}, dog: {it: 'dog_food', k: 'dkib', n: '狗粮'}};
  const kibble = (kind = 'cat') => {const F = FOOD[kind] || FOOD.cat; return S[F.k] + ((G() && G().countItem ? G().countItem(F.it) : 0) * 10);};
  function eatKibble(kind = 'cat') {const F = FOOD[kind] || FOOD.cat; if (S[F.k] <= 0) {if (!(G() && G().useItem && G().useItem(F.it))) return false; S[F.k] = 10;} S[F.k]--; save(); return true;}

  // ---- 每套家的格子：有 homeGrid 用它；套房（homeFlats）自己划 0.5 米格 ----
  const flatOf = h => {const F = ctx.homeFlats || {};
    if (h === 'jinshang') {const J = ctx.homeJinshang, k = J && J.pick && J.pick(); if (!k) return null; const U = J.UNITS[k]; return {f: F[U.J === 'J1' ? 'jinshang_1' : 'jinshang_2'], U, o: U.u0 - (U.J === 'J1' ? 0 : J.JOFF ? J.JOFF.J2 : 21.0)};}
    return F[h] ? {f: F[h]} : null;};
  const grids = {};
  function flatGrid(h) {
    const fo = flatOf(h); if (!fo || !fo.f) return null; const {f, U, o} = fo, s = .5;
    let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    const lim = U ? [o, -.05, o + U.W, (U.D || 8.4) + 1.1] : [-45, -45, 45, 45];   // 金尚只划选定那一户（不要阳台：v < 0）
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
    // 狗：碗挨着猫碗，窝找离猫窝、猫爬架都有点距离的墙边
    const dbowl = near(bowl, [bowl, bed, play], .6) || bowl;
    let dbed = null; {let bv = -1e9; for (const q of free) {const p = P(q); if ([bed, play, bowl, dbowl].some(a => dist(p, a) < 1.3)) continue; const v = blockedAround(q, Math.round(.7 / cs)) - dist(p, bed) * .08; if (v > bv) {bv = v; dbed = p;}}}
    dbed = dbed || near(bed, [bed, play, bowl], 1);
    let litter = null; {let bv = -1e9; for (const q of free) {const p = P(q); if ([bed, play, bowl, dbowl, dbed].some(a => dist(p, a) < 1.6)) continue; const v = blockedAround(q, Math.round(.6 / cs)) + Math.min(4, dist(p, bowl)) * .3; if (v > bv) {bv = v; litter = p;}}}
    litter = litter || near(dbed, [bed, play, bowl, dbowl, dbed], 1);
    const toys = near(play, [play, bed, bowl, dbowl, dbed, litter], 1) || play;
    const mid = g.at((g.w - 1) / 2, (g.h - 1) / 2), face = p => Math.atan2(mid.x - p.x, mid.z - p.z);
    return {bed: {...bed, yaw: face(bed)}, bowl: {...bowl, yaw: face(bowl)}, play: {...play, yaw: face(play)}, dbowl: {...dbowl, yaw: face(dbowl)}, dbed: {...dbed, yaw: face(dbed)}, litter: {...litter, yaw: face(litter)}, toys: {...toys, yaw: face(toys)}, y: g.y};
  }
  // 摆出来的样子：猫窝（软垫圈）、两个碗（粮 + 水）、猫爬架（剑麻柱 + 小平台 + 吊球）
  const M = (c, r = .85) => {const m = new T.MeshStandardMaterial({color: c, roughness: r}); m.userData.toy = true; return m;};
  const MAT = {bed: M('#c88a5c'), cush: M('#f2e4cf'), bowl: M('#e48f9a', .5), water: M('#7fb7e0', .3), food: M('#8a5a32', .9), rope: M('#cdb48a', 1), board: M('#e9dcc6'), ball: M('#e5534b', .5), base: M('#b98c62'), tray: M('#7fb0c9', .6), sand: M('#e6d8b8', 1), wick: M('#c9a26b', .95), yarn: M('#e88aa8', .9), rope2: M('#5aa36a', .9), dbed: M('#8a5a44'), dcush: M('#eedfc6'), steel: M('#c9ced3', .35), tball: M('#cde24a', .8)};
  function buildProps(sp, kinds = {cat: true}, gr = {}) {
    const g = new T.Group(); g.name = 'pet_props'; g.userData.noFarCull = true; const y = sp.y + .005;
    const put = (o, s, dx = 0, dz = 0, dy = 0) => {const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw); o.position.set(s.x + dx * cy + dz * sy, y + dy, s.z - dx * sy + dz * cy); o.castShadow = true; g.add(o); return o;};   // 不接收阴影：室内地板不接，用品接了会被楼板的太阳阴影压成深色
    let food = null, dfood = null;
    if (gr.cat_bed) {const r = put(new T.Mesh(new T.TorusGeometry(.2, .07, 10, 24), MAT.bed), sp.bed, 0, 0, .07); r.rotation.x = -Math.PI / 2; put(new T.Mesh(new T.CylinderGeometry(.2, .2, .05, 24), MAT.cush), sp.bed, 0, 0, .03);}
    if (kinds.cat) {
      put(new T.Mesh(new T.CylinderGeometry(.085, .065, .05, 18, 1, true), MAT.bowl), sp.bowl, -.1, 0, .025).material.side = T.DoubleSide;
      put(new T.Mesh(new T.CircleGeometry(.065, 18), MAT.bowl), sp.bowl, -.1, 0, .003).rotation.x = -Math.PI / 2;
      food = put(new T.Mesh(new T.CylinderGeometry(.07, .06, .03, 14), MAT.food), sp.bowl, -.1, 0, .018);
      put(new T.Mesh(new T.CylinderGeometry(.085, .065, .05, 18, 1, true), MAT.bowl), sp.bowl, .1, 0, .025).material.side = T.DoubleSide;
      put(new T.Mesh(new T.CylinderGeometry(.075, .062, .03, 14), MAT.water), sp.bowl, .1, 0, .015);
    }
    if (gr.cat_tree) {
      put(new T.Mesh(new T.BoxGeometry(.5, .04, .5), MAT.base), sp.play, 0, 0, .02);
      put(new T.Mesh(new T.CylinderGeometry(.05, .05, .7, 10), MAT.rope), sp.play, -.1, -.08, .38);
      put(new T.Mesh(new T.CylinderGeometry(.045, .045, .38, 10), MAT.rope), sp.play, .14, .1, .21);
      put(new T.Mesh(new T.BoxGeometry(.36, .04, .32), MAT.board), sp.play, -.04, -.02, .74);
      put(new T.Mesh(new T.BoxGeometry(.24, .04, .24), MAT.board), sp.play, .14, .1, .42);
      put(new T.Mesh(new T.SphereGeometry(.035, 10, 8), MAT.ball), sp.play, .1, -.12, .55);
      put(new T.Mesh(new T.CylinderGeometry(.002, .002, .18, 4), MAT.rope), sp.play, .1, -.12, .64);
    }
    if (gr.dog_bed) {   // 狗窝（长方软垫 + 一圈边）；狗碗（不锈钢）不用买
      const w = .78, d = .58, hb = put(new T.Group(), sp.dbed); hb.rotation.y = sp.dbed.yaw;
      const pad = new T.Mesh(new T.BoxGeometry(w - .1, .06, d - .1), MAT.dcush); pad.position.y = .04; hb.add(pad);
      for (const [x, z, sx, sz] of [[0, -d / 2 + .05, w, .1], [0, d / 2 - .05, w, .1], [-w / 2 + .05, 0, .1, d - .2], [w / 2 - .05, 0, .1, d - .2]]) {const m = new T.Mesh(new T.BoxGeometry(sx, .14, sz), MAT.dbed); m.position.set(x, .07, z); m.castShadow = true; hb.add(m);}
    }
    if (kinds.dog) {
      put(new T.Mesh(new T.CylinderGeometry(.12, .09, .07, 20, 1, true), MAT.steel), sp.dbowl, -.14, 0, .035).material.side = T.DoubleSide;
      put(new T.Mesh(new T.CircleGeometry(.09, 18), MAT.steel), sp.dbowl, -.14, 0, .003).rotation.x = -Math.PI / 2;
      dfood = put(new T.Mesh(new T.CylinderGeometry(.105, .09, .04, 16), MAT.food), sp.dbowl, -.14, 0, .025);
      put(new T.Mesh(new T.CylinderGeometry(.12, .09, .07, 20, 1, true), MAT.steel), sp.dbowl, .14, 0, .035).material.side = T.DoubleSide;
      put(new T.Mesh(new T.CylinderGeometry(.11, .09, .045, 16), MAT.water), sp.dbowl, .14, 0, .022);
    }
    if (gr.litter) {   // 猫砂盆：浅蓝塑料盆 + 一层砂 + 小铲子
      const hb = put(new T.Group(), sp.litter); hb.rotation.y = sp.litter.yaw; const w = .5, d = .38;
      for (const [x, z, sx, sz] of [[0, -d / 2, w, .02], [0, d / 2, w, .02], [-w / 2, 0, .02, d], [w / 2, 0, .02, d]]) {const m = new T.Mesh(new T.BoxGeometry(sx, .13, sz), MAT.tray); m.position.set(x, .065, z); m.castShadow = true; hb.add(m);}
      const b0 = new T.Mesh(new T.BoxGeometry(w, .015, d), MAT.tray); b0.position.y = .008; hb.add(b0);
      const sd = new T.Mesh(new T.BoxGeometry(w - .03, .05, d - .03), MAT.sand); sd.position.y = .04; hb.add(sd);
      const sc = new T.Mesh(new T.BoxGeometry(.09, .012, .12), MAT.tray); sc.position.set(w / 2 + .1, .006, 0); hb.add(sc);
      const sh = new T.Mesh(new T.BoxGeometry(.025, .012, .14), MAT.tray); sh.position.set(w / 2 + .1, .006, .12); hb.add(sh);}
    if (gr.toys) {   // 玩具篮：藤编小筐 + 毛线球、网球、啃咬绳
      const bs = put(new T.Mesh(new T.CylinderGeometry(.17, .14, .16, 18, 1, true), MAT.wick), sp.toys, 0, 0, .08); bs.material.side = T.DoubleSide;
      put(new T.Mesh(new T.CircleGeometry(.14, 18), MAT.wick), sp.toys, 0, 0, .004).rotation.x = -Math.PI / 2;
      put(new T.Mesh(new T.SphereGeometry(.06, 12, 10), MAT.yarn), sp.toys, -.04, .03, .15);
      put(new T.Mesh(new T.SphereGeometry(.033, 12, 10), MAT.tball), sp.toys, .06, -.04, .16);
      put(new T.Mesh(new T.SphereGeometry(.033, 12, 10), MAT.tball), sp.toys, .3, .12, .033);
      const rp = put(new T.Mesh(new T.TorusGeometry(.07, .018, 8, 16), MAT.rope2), sp.toys, -.28, -.1, .018); rp.rotation.x = -Math.PI / 2;}
    (ctx.scene).add(g);
    return {g, food, dfood, dispose() {g.parent && g.parent.remove(g); g.traverse(o => {if (o.isMesh) o.geometry.dispose();});}};
  }

  // ---- 每套家：格子、位置、摆设、猫的身子（玩家走近才读，走远放掉）----
  const H = {};   // h → {g, sp, props, cats: {id: cat}, inside, loading}
  async function ensureHome(h) {
    let E = H[h]; if (E && (E.loading || E.ready)) return E; E = H[h] = E || {cats: {}, inside: false};
    const g = gridOf(h); if (!g) return E; E.loading = true;
    try {E.g = g; E.sp = spotsOf(h, g); if (!E.sp) {E.loading = false; return E;} E.props = propsFor(E, h); E.ready = true;
      for (const p of at(h)) if (p.id !== S.out) await ensureCat(E, p);} catch (e) {console.warn('养宠物：家', h, e);}
    E.loading = false; return E;
  }
  const kindsAt = h => ({cat: at(h).some(p => !isDog(p)), dog: at(h).some(isDog)});
  // 夜里室内补光：新房子（home_flat.js）的地板、家具走各套自己的 litPatch；宠物、用品也接上，不然夜里比地板暗。
  //   用品的材质是几套家共用的 MAT，接之前每套家先各复制一份（litPatch 绑的是那一套家的灯）。帝景苑走全局半球光，不用接。
  const litOf = E => {const f = E && E.g && E.g.flat && E.g.flat.f; return f && typeof f.litPatch === 'function' ? f.litPatch : null;};
  function litAll(E, obj) {const L = litOf(E); if (!L || !obj) return; obj.traverse(o => {if (o.isMesh) for (const m of [].concat(o.material)) if (m) try {L(m);} catch (e) {}});}
  function propsFor(E, h) {const pr = buildProps(E.sp, kindsAt(h), gear(h)); if (litOf(E)) {const cl = new Map();
      pr.g.traverse(o => {if (!o.isMesh) return; let m = cl.get(o.material); if (!m) {m = o.material.clone(); cl.set(o.material, m);} o.material = m;});
      litAll(E, pr.g); const d0 = pr.dispose; pr.dispose = () => {d0(); for (const m of cl.values()) m.dispose();};}
    return pr;}
  function refreshProps(h) {const E = H[h]; if (!E || !E.ready) return; if (E.props) E.props.dispose(); E.props = propsFor(E, h);}
  // 模型是异步读的：读的过程中每帧还会来问「这只有身子没」，先记一个 pend，不然会重复生成一堆（第三批修）
  function ensureCat(E, p) {if (E.cats[p.id]) return Promise.resolve(E.cats[p.id]); E.pend = E.pend || {}; if (E.pend[p.id]) return E.pend[p.id];
    return (E.pend[p.id] = loadCat(E, p).finally(() => {delete E.pend[p.id];}));}
  async function loadCat(E, p) {
    const b = BREED[p.breed] || BREED.orange, dog = isDog(p), bed = dog ? E.sp.dbed : E.sp.bed;
    const F = E.g.main || [], q = F.length ? F[Math.floor(Math.random() * F.length)] : null, at0 = q ? E.g.at(q[0], q[1]) : null;
    const c = await makeCat(ctx, {look:petLook(S,p),home: E.g, at: at0 ? {x: at0.x, y: E.g.y, z: at0.z, yaw: Math.random() * 6.28} : undefined, speed: dog ? 1.5 : 1, scale: grow(p), url: dog ? dogUrl(p.breed) : undefined, dress: dog ? null : m => dressCat(m, b, T), getPlayer: () => ctx.__P, furniture: () => {
      let L = []; if (!dog) try {L = ctx.life && ctx.life.state ? ctx.life.state().own.filter(u => u.placed && u.home === E.g.id) : [];} catch (e) {} const gr = gear(p.home);
      if (gr[dog ? 'dog_bed' : 'cat_bed']) L.push({kind: 'cat_bed', x: bed.x, z: bed.z, y: E.sp.y, yaw: 0}); if (!dog && gr.cat_tree) L.push({kind: 'pet_tree', x: E.sp.play.x, z: E.sp.play.z, y: E.sp.y, yaw: E.sp.play.yaw});
      return L;}});   // 狗不上沙发、猫爬架，只认自己的窝（买了才有）
    if (H[p.home] !== E || E.cats[p.id] || p.id === S.out || p.home !== E.g.id) {c.dispose(); return E.cats[p.id] || null;}   // 读完时家已经放掉了、或者带出门了
    litAll(E, c.root); c.root.name = 'pet_' + p.id; c.root.userData.noFarCull = true; c.pet = p; c.busy = 0; c.next = rnd(4, 10); E.cats[p.id] = c; return c;}
  function dropHome(h) {const E = H[h]; if (!E) return; for (const id in E.cats) E.cats[id].dispose(); if (E.props) E.props.dispose(); delete H[h]; delete grids[h];}
  const homeCenter = h => {const g = gridOf(h); return g ? {...g.at((g.w - 1) / 2, (g.h - 1) / 2), y: g.y} : null;};
  const insideHome = (E, P) => {if (!E || !E.g || !P || Math.abs((P.y || 0) - E.g.y) > 1.6) return false; const c = E.g.cell(P.x, P.z); if (E.g.flat && E.g.flat.f.inside) return E.g.flat.f.inside(P); return c.c >= 0 && c.r >= 0 && c.c < E.g.w && c.r < E.g.h;};

  // ---- 需要按游戏时间往下掉（人不在也算）；碗里有粮、饿了会自己去吃 ----
  function sim(p, now) {
    let dm = now - (p.t == null ? now : p.t); p.t = now; if (!(dm > 0)) return; dm = Math.min(dm, 1440 * 5);
    const tr = p.traits || {}, E = H[p.home], body = E && E.cats[p.id];
    p.full = clamp(p.full - dm * (100 / 1200) * (.8 + .5 * (tr.greedy || .5)));
    const gr = gear(p.home), dog = isDog(p), hr = (now % 1440) / 60, night = hr >= 22 || hr < 7;
    p.clean = clamp(p.clean - dm * (100 / 4320) * (dog ? 1 : gr.litter ? .5 : 1.4));   // 猫砂盆：猫干净得久；没有就脏得快
    const pent = dog && p.id !== S.out && now - (p.lastWalk || 0) > 1440 ? 1.6 : 1;   // 狗一天没出门遛：心情掉得快
    const toyK = (gr.toys ? .7 : 1) * (!dog && gr.cat_tree ? .8 : 1);   // 玩具篮、猫爬架：自己玩，心情掉得慢
    if (night && p.id !== S.out) p.mood = clamp(p.mood + dm * (gr[dog ? 'dog_bed' : 'cat_bed'] ? .06 : .015));   // 夜里睡觉回心情：有窝回得快四倍
    else p.mood = clamp(p.mood - dm * (100 / 2160) * (p.full < 20 ? 2 : 1) * pent * toyK + (E && E.inside ? dm * .04 : 0) + (p.id === S.out ? dm * .25 : 0));
    if (p.full < 55 && (S.bowl[bk(p)] || 0) > 0 && !body && p.id !== S.out) {S.bowl[bk(p)]--; p.full = clamp(p.full + 55);}   // 人不在：自己吃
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
  function goEat(E, c, force) {return script(c, async A => {const p = c.pet, s = isDog(p) ? E.sp.dbowl : E.sp.bowl, q = nearSpot(E, s, isDog(p) ? .42 : .3);
    await A.walk(q.x, q.z, {run: (p.traits.greedy || 0) > .7}); c.lookAt(s.x, s.z); c.play('eat'); await A.wait(6);
    if ((S.bowl[bk(p)] || 0) > 0) {S.bowl[bk(p)]--; p.full = clamp(p.full + 55); p.mood = clamp(p.mood + 4); save();}}, force);}
  function goPlay(E, c) {if (isDog(c.pet) || !gear(c.pet.home).cat_tree) return zoomies(E, c);   // 狗、没买猫爬架的猫：满屋跑一圈
    return script(c, async A => {const s = E.sp.play, q = nearSpot(E, s, .45);
    await A.walk(q.x, q.z, {run: Math.random() < .5}); c.lookAt(s.x, s.z); c.play('play'); await A.wait(rnd(3, 6)); c.play('jump'); await A.wait(1.2); c.pet.mood = clamp(c.pet.mood + 5); save();});}
  function toPlayer(c, run, act = 'rub', sec = 3) {return script(c, async A => {const P = ctx.__P; if (!P) return; const dx = c.pos.x - P.x, dz = c.pos.z - P.z, d = Math.hypot(dx, dz) || 1;
    await A.walk(P.x + dx / d * .45, P.z + dz / d * .45, {run}); const Q = ctx.__P; if (Q) c.lookAt(Q.x, Q.z); c.play(act); await A.wait(sec);});}
  function hide(E, c) {return script(c, async A => {const s = isDog(c.pet) ? E.sp.dbed : E.sp.bed; await A.walk(s.x, s.z, {run: true}); c.play('lie'); await A.wait(rnd(8, 15));});}
  function zoomies(E, c) {return script(c, async A => {for (let i = 0; i < 4; i++) {const n = [isDog(c.pet) ? E.sp.dbed : E.sp.bed, E.sp.play, E.sp.bowl][Math.floor(Math.random() * 3)]; const q = nearSpot(E, n, rnd(.8, 1.6)); await A.walk(q.x, q.z, {run: true});} c.play('sit'); await A.wait(2);});}
  function onArrive(E) {   // 进门：黏人的跑过来，胆小的先躲；狗差不多都会冲过来
    let i = 0; const P0 = ctx.__P; for (const id in E.cats) {const c = E.cats[id], tr = c.pet.traits || {}, dog = isDog(c.pet); if (P0 && Math.hypot(c.pos.x - P0.x, c.pos.z - P0.z) > 15) continue; setTimeout(() => {
      if (!dog && (tr.brave || .5) < .3) {hide(E, c); toast(`${c.pet.name}躲进窝里偷看你`, '胆小 · 多摸摸它就不怕了');}
      else if (dog || (tr.cling || .5) > .55 || Math.random() < .3) {toPlayer(c, true, 'rub', 3.5); if (i === 0) toast(`${c.pet.name}跑到门口迎你`, dog ? ((tr.vocal || 0) > .6 ? '汪汪汪叫个不停' : '尾巴摇成了螺旋桨') : (tr.vocal || 0) > .6 ? '喵喵喵叫个不停' : '尾巴竖得高高的'); love(c.pet, .5, true);}}, 800 + i * 900); i++;}
  }
  function dogEvent(E, c) {   // 狗的小事：叼球、叫、要出门、拆家、跟着你
    const p = c.pet, tr = p.traits || {}, empty = !(S.bowl[bk(p)] > 0), long = clock() - (p.lastWalk || 0) > 600;
    const k = pickW([['zoom', .3 + tr.naughty * 1.4], ['chew', tr.naughty > .6 ? tr.naughty * .8 : 0], ['bark', tr.vocal * 1.4], ['beg', empty && p.full < 50 ? .5 + tr.greedy * 2 : 0],
      ['ball', .4 + tr.brave * .8], ['walk', long ? 1.2 : .15], ['rub', .3 + tr.cling * 1.4], ['nap', .4]]);
    if (k === 'zoom') {zoomies(E, c); toast(`${p.name}满屋子疯跑`, '调皮 · 拐弯的时候差点撞墙');}
    else if (k === 'chew') {toPlayer(c, false, 'play', 2.5); toast(`${p.name}叼着你的拖鞋跑过来`, '调皮 · 拖鞋已经湿了');}
    else if (k === 'bark') {toPlayer(c, false, 'bark', 2.5); toast(`${p.name}：汪！汪！`, empty ? '碗空了' : p.mood < 40 ? '好像闷坏了' : '爱叫 · 楼道里有动静');}
    else if (k === 'beg') {toPlayer(c, true, 'sit', 4); toast(`${p.name}坐得端端正正看着你`, '贪吃 · 碗空了，按 F 添狗粮');}
    else if (k === 'ball') {toPlayer(c, true, 'play', 3); love(p, 1, true); toast(`${p.name}叼来网球放在你脚边`, '扔一个吧 · 按 F → 2');}
    else if (k === 'walk') {toPlayer(c, true, 'rub', 4); toast(`${p.name}把牵引绳叼来了`, long ? '好久没出门 · 按 F → 6 带它出去遛遛' : '想出去玩');}
    else if (k === 'rub') {toPlayer(c, false, 'rub', 3.5); love(p, .5, true);}
    else script(c, async A => {const s = E.sp.dbed; await A.walk(s.x, s.z); c.play('sleep'); await A.wait(rnd(10, 20));});
  }
  function event(E, c) {   // 人在家：隔一阵按性格来一件小事
    if (isDog(c.pet)) return dogEvent(E, c);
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
  const has = it => !!(G() && G().countItem && G().countItem(it) > 0);
  function openMenu(E, c) {const p = c.pet, now = clock(), w = (t, cd) => Math.max(0, cd - (now - t)), b = BREED[p.breed] || {}, tags = traitTags(p.traits || {}), dog = isDog(p), F = FOOD[p.kind] || FOOD.cat;
    const bowl = S.bowl[bk(p)] || 0, pl = w(p.lastPlay, dog ? 60 : 120), wand = has('cat_wand'), gk = GEAR[p.kind] || GEAR.cat, outNow = p.id === S.out;
    const k6 = outNow ? '送回家' : `带出门${S.out ? '（已经带着一只了）' : has(gk.it) ? '' : `（要${gk.n}）`}`;
    menu.innerHTML = `${breedImg(p.breed, 44)} <b>${dog ? '🐶' : '🐱'} ${p.name}</b> <small>${b.n || ''}${tags.length ? ' · ' + tags.join(' · ') : ''}</small><br>${bar('饱腹', p.full)}${bar('清洁', p.clean)}${bar('心情', p.mood)}<br><small>亲密度 ${Math.round(p.love)}${outNow ? ' · 正带着出门' : ` · 碗里还有 ${bowl} 顿 · ${F.n} ${kibble(p.kind)} 顿`}${dog ? ` · 上次遛 ${hm(Math.max(0, now - (p.lastWalk || 0)))}前` : ''}</small><br>` +
      (outNow ? '' : `<small style="color:#8a6a50">家里：${(dog ? ['dog_bed', 'toys'] : ['cat_bed', 'cat_tree', 'litter', 'toys']).map(g => GEARN[g][0] + (gear(p.home)[g] ? ' ✓' : ' ✗')).join(' · ')}${(dog ? ['dog_bed'] : ['cat_bed', 'cat_tree', 'litter']).some(g => !gear(p.home)[g]) ? ' · 手机「网购」→ 宠物' : ''}</small><br>`) +
      (outNow ? `<kbd>3</kbd> 摸摸　<kbd>5</kbd> 改名　<kbd>6</kbd> ${k6}` :
      `<kbd>1</kbd> 添${F.n}${bowl >= 3 ? '（碗满了）' : kibble(p.kind) ? '' : `（没${F.n}了）`}　<kbd>2</kbd> ${dog ? '扔球' : '逗猫'}${!dog && !wand ? '（要逗猫棒）' : dog && !has('dog_ball') ? '（要网球）' : pl ? `（玩累了，${hm(pl)}后）` : ''}　<kbd>3</kbd> 摸摸　<kbd>4</kbd> 梳毛${has('pet_comb') ? '' : '（要宠物梳）'}　<kbd>5</kbd> 改名　<kbd>6</kbd> ${k6}`) + '<br><small>Esc 走开</small>';
    const wardrobe=document.createElement('button');wardrobe.textContent='宠物衣橱 · 试戴装饰';
    wardrobe.style.cssText='display:block;margin:9px auto 2px;padding:7px 16px;border-radius:15px;color:#fff;border:none;background:#086863;font:inherit;cursor:pointer;pointer-events:auto';
    wardrobe.onclick=()=>{closeMenu();ctx.summer?.pets(p.id)};menu.append(wardrobe);
    menu.style.display = 'block'; menuC = c; menuE = E; if (window.xmUI && xmUI.hold) xmUI.hold('pets');}
  function closeMenu() {menu.style.display = 'none'; menuC = null; if (window.xmUI && xmUI.release) xmUI.release('pets');}
  function doAct(k) {const c = menuC, E = menuE; closeMenu(); if (!c) return; const p = c.pet, now = clock(), dog = isDog(p), F = FOOD[p.kind] || FOOD.cat, outNow = p.id === S.out;
    if (outNow && (k === 1 || k === 2 || k === 4)) {toast('在外面先不弄这个', '回家再说 · 6 送它回家'); return;}
    if (k === 1) {const h = bk(p); if ((S.bowl[h] || 0) >= 3) {toast('碗满了', `够${p.name}吃三顿`); return;} let n = 0; while ((S.bowl[h] || 0) < 3 && eatKibble(p.kind)) {S.bowl[h] = (S.bowl[h] || 0) + 1; n++;}
      if (!n) {toast(`没${F.n}了`, dog ? '去东坪山路的宠物店柜台买 · 狗粮 ¥98' : '手机「网购」→ 猫用品 → 猫粮三斤装 ¥88，或者去东坪山路的宠物店'); return;} save(); emit(dog ? 'dog_feed' : 'cat_feed', 1); love(p, 2);
      toast(`碗里添了 ${n} 顿${F.n}`, `${F.n}还剩 ${kibble(p.kind)} 顿`); if (p.full < 85) goEat(E, c, true);}
    else if (k === 2 && dog) {if (!has('dog_ball')) {toast('要一个网球', '手机「网购」→ 宠物 → 网球 ¥25，或者东坪山路宠物店柜台'); return;} if (now - p.lastPlay < 60) {toast(`${p.name}趴着喘气`, '刚跑完，歇会儿再扔'); return;}
      p.lastPlay = now; p.mood = clamp(p.mood + 20); love(p, 5); emit('dog_play', 1); toast(`你把球扔出去，${p.name}飞奔去追`, `心情 ${Math.round(p.mood)} · 亲密度 ${Math.round(p.love)}`);
      script(c, async A => {const P = ctx.__P, a = Math.random() * 6.28, F2 = E.g.main || []; let tg = null, bd = 1e9;
        for (const q of F2) {const o = E.g.at(q[0], q[1]), dd = Math.abs(Math.hypot(o.x - P.x, o.z - P.z) - 3.5) + Math.abs(Math.atan2(o.x - P.x, o.z - P.z) - a) * .3; if (dd < bd) {bd = dd; tg = o;}}
        if (tg) {await A.walk(tg.x, tg.z, {run: true}); c.play('eat'); await A.wait(.8);} const Q = ctx.__P; await A.walk(Q.x + .5, Q.z + .5, {run: true}); c.lookAt(Q.x, Q.z); c.play('play'); await A.wait(2.5);}, true);}
    else if (k === 2) {if (!has('cat_wand')) {toast('要一根逗猫棒', '手机「网购」→ 宠物 → 羽毛逗猫棒 ¥32'); return;} if (now - p.lastPlay < 120) {toast(`${p.name}玩累了`, '趴着不理你'); return;}
      p.lastPlay = now; p.mood = clamp(p.mood + 25); love(p, 6); emit('cat_play', 1); toast(`${p.name}扑着羽毛转圈`, `心情 ${Math.round(p.mood)} · 亲密度 ${Math.round(p.love)}`);
      script(c, async A => {c.play('play'); await A.wait(3.5); c.play('jump'); await A.wait(1.2);}, true);}
    else if (k === 3) {if (now - p.lastPet < 30) {toast(`${p.name}眯着眼`, '刚摸过，让它歇会儿'); return;} p.lastPet = now; p.mood = clamp(p.mood + 6); love(p, 2);
      const tr = p.traits || {};
      if (dog) toast(p.name + ((tr.vocal || 0) > .6 ? '：汪呜～' : '翻过来露出肚皮'), p.love >= 60 ? '舔了舔你的手' : '尾巴摇个不停');
      else toast(p.name + ((tr.vocal || 0) > .6 ? '：喵呜～' : '：呼噜呼噜'), p.love >= 60 ? '蹭了蹭你的手' : (tr.brave || .5) < .3 ? '缩了一下，又凑过来' : '尾巴竖起来了');
      if (!outNow) script(c, async A => {c.play(dog ? 'rub' : 'sit'); await A.wait(3);}, true);}
    else if (k === 4) {if (!has('pet_comb')) {toast('要一把宠物梳', '手机「网购」→ 宠物 → 宠物梳 ¥39，或者东坪山路宠物店柜台'); return;}
      if (now - p.lastBrush < 240) {toast(`${p.name}的毛还顺着呢`, '过几个小时再梳'); return;} p.lastBrush = now; p.clean = clamp(p.clean + 40); p.mood = clamp(p.mood + 4); love(p, 2); save();
      if (dog) toast(`给${p.name}从头梳到尾巴`, `清洁 ${Math.round(p.clean)} · 舒服得直哼哼`);
      else toast(`给${p.name}梳了梳毛`, `清洁 ${Math.round(p.clean)} · 梳下来一小团${(BREED[p.breed] || {}).n === '布偶猫' ? '（长毛猫掉得多）' : '毛'}`);
      script(c, async A => {c.play(dog ? 'sit' : 'lie'); await A.wait(4);}, true);}
    else if (k === 5) {const n = (prompt(`给${p.name}起个新名字`, p.name) || '').trim().slice(0, 8); if (n) {p.name = n; save(); toast(`以后就叫它「${n}」了`);}}
    else if (k === 6) {if (outNow) endOut('send'); else startOut(E, c);}
    save();
  }
  addEventListener('keydown', e => {if (!menuC) return; const m = /^(?:Digit|Numpad)([1-6])$/.exec(e.code);
    if (m) {e.stopImmediatePropagation(); e.preventDefault(); doAct(+m[1]);} else if (e.code === 'Escape' || e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); closeMenu();}}, true);
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', nearC = null, nearE = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || menuC || !nearC || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    e.stopImmediatePropagation(); e.preventDefault(); show(); openMenu(nearE, nearC);}, true);

  // ---- 带出门（第二批）：狗牵绳跟在身后，猫装在猫包里拎着；开车坐副驾、骑电动车蹲踏板；X 打开它的小菜单 ----
  const GEAR = {dog: {it: 'dog_leash', n: '牵引绳', where: '东坪山路宠物店柜台或者手机「网购」→ 宠物 · ¥45'}, cat: {it: 'cat_carrier', n: '猫包', where: '东坪山路宠物店柜台或者手机「网购」→ 宠物 · ¥128'}};
  const OUT = {p: null, c: null, leash: null, bag: null, stuck: 0, sitT: 0, last: '', inHome: 0, dist: 0, tick: 0, px: 0, pz: 0, ps: 0};
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), _a = V3(), _b = V3(), _c = V3();
  function floorY(x, z, y0) {let best = -1e9; for (const s of ctx.surfaces || []) {let h = null; try {h = s(x, z, y0);} catch (e) {} if (h != null && h <= y0 + .7 && h > best) best = h;}
    const g = ctx.ground ? ctx.ground(x, z) : -1e9; if (g > .45 && g <= y0 + .7 && g > best) best = g; return best;}
  function makeBag() {   // 猫包：浅灰帆布盒子 + 前面一块网 + 提手
    const g = new T.Group(), cloth = M('#8e9aa6', .9), net = new T.MeshStandardMaterial({color: '#2b2f33', transparent: true, opacity: .35, roughness: 1, depthWrite: false});
    const L = .46, W = .3, Hh = .3, box = (sx, sy, sz, x, y, z, m = cloth) => {const o = new T.Mesh(new T.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o;};
    box(W, .02, L, 0, .01, 0); box(W, Hh, .02, 0, Hh / 2, -L / 2); box(.02, Hh, L, -W / 2, Hh / 2, 0); box(.02, Hh, L, W / 2, Hh / 2, 0); box(W, .02, L, 0, Hh, 0, net); box(W, Hh, .01, 0, Hh / 2, L / 2, net);
    const hd = new T.Mesh(new T.TorusGeometry(.07, .012, 6, 14, Math.PI), M('#3a3f45', .6)); hd.position.set(0, Hh, 0); g.add(hd);
    g.userData.noFarCull = true; ctx.scene.add(g); return g;}
  const leashMat = M('#d9443a', .6);
  const fitLeash=!new URLSearchParams(globalThis.location?.search).has('oldpv976');
  const collarPoint=V3(),handPoint=V3(),strand=V3(),toward=V3(),cross=V3(),side=V3();
  let pawShadow;
  function followLeash(a,b){
    // 同一条绳只更新顶点，避免每帧重新分配、销毁几何体。
    const rings=18,sides=6;
    if(!OUT.leash){
      const cv=document.createElement('canvas');cv.width=cv.height=64;
      const ink=cv.getContext('2d'),dark=ink.createRadialGradient(32,32,1,32,32,32);
      dark.addColorStop(0,'rgba(32,23,57,.48)');dark.addColorStop(1,'rgba(32,23,57,0)');
      ink.fillStyle=dark;ink.fillRect(0,0,64,64);
      const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,toneMapped:false});
      mat.userData.noToy=true;
      pawShadow=new T.Mesh(new T.PlaneGeometry(.62,1.05).rotateX(-Math.PI/2),mat);
      pawShadow.userData.noFarCull=true;
      const geo=new T.BufferGeometry(),index=[];
      for(let i=0;i<rings;i++)for(let j=0;j<sides;j++){
        const u=i*sides+j,v=i*sides+(j+1)%sides;
        index.push(u,v,v+sides,u,v+sides,u+sides);
      }
      geo.setIndex(index);
      for(const name of ['position','normal'])geo.setAttribute(name,new T.BufferAttribute(
        new Float32Array((rings+1)*sides*3),3).setUsage(T.DynamicDrawUsage));
      OUT.leash=new T.Mesh(geo,leashMat);OUT.leash.name='牵引绳';
      OUT.leash.userData.noFarCull=true;OUT.leash.frustumCulled=false;ctx.scene.add(OUT.leash,pawShadow);
    }
    const {position,normal}=OUT.leash.geometry.attributes;
    const span=a.distanceTo(b),slack=Math.max(.018,.17-span*.043);
    const {x:dx,y:dy,z:dz,yaw}=OUT.c.pos;
    pawShadow.visible=true;
    pawShadow.position.set(dx,dy+.018,dz);pawShadow.rotation.y=yaw;
    pawShadow.scale.setScalar(OUT.c.root.children[0]?.scale.x||1);
    const front=Math.max(0,Math.min(1,((b.x-a.x)*Math.sin(yaw)+(b.z-a.z)*Math.cos(yaw))/.7));
    const clearance=.053*front*(OUT.c.root.children[0]?.scale.x||1);
    side.set(b.z-a.z,0,a.x-b.x);
    if(side.lengthSq()<1e-8)side.set(1,0,0);else side.normalize();
    for(let i=0;i<=rings;i++){
      const t=i/rings;
      strand.copy(a).lerp(b,t);strand.y-=4*slack*t*(1-t);
      // 狗跑在身后时绳头沿侧扣向外绕开脸颊，跑到前方则顺着肩背向后。
      const lift=clearance*(1-Math.exp(-span*t*21))*(1-t);
      strand.x-=Math.cos(yaw)*lift;strand.z+=Math.sin(yaw)*lift;
      toward.subVectors(b,a);toward.y+=4*slack*(2*t-1);
      cross.crossVectors(toward,side).normalize();
      const thickness=i===0||i>=rings-1?.011:.0075;
      for(let j=0;j<sides;j++){
        const a=j*Math.PI*2/sides,u=Math.cos(a),v=Math.sin(a);
        const x=side.x*u+cross.x*v,y=cross.y*v,z=side.z*u+cross.z*v,k=i*sides+j;
        position.setXYZ(k,strand.x+x*thickness,strand.y+y*thickness,strand.z+z*thickness);
        normal.setXYZ(k,x,y,z);
      }
    }
    position.needsUpdate=normal.needsUpdate=true;OUT.leash.visible=true;
  }
  function setLeash(on, a, b) {
    if (!on) {if (OUT.leash) OUT.leash.visible = false; if(pawShadow)pawShadow.visible=false; return;}
    if(fitLeash){
      const grip=ctx.avatar?.mesh?.getObjectByName('hand.L');
      if(grip&&ctx.avatar.mesh.visible){
        grip.localToWorld(handPoint.set(0,-.04,0));
        if(handPoint.distanceToSquared(b)<.8)b=handPoint;
      }
      followLeash(a,b);return;
    }
    const mid = a.clone().lerp(b, .5); mid.y -= Math.max(.05, .35 - a.distanceTo(b) * .08);   // 松一点就往下垂
    const geo = new T.TubeGeometry(new T.QuadraticBezierCurve3(a, mid, b), 14, .007, 4, false);
    if (!OUT.leash) {OUT.leash = new T.Mesh(geo, leashMat); OUT.leash.userData.noFarCull = true; OUT.leash.frustumCulled = false; ctx.scene.add(OUT.leash);} else {OUT.leash.geometry.dispose(); OUT.leash.geometry = geo;}
    OUT.leash.visible = true;}
  async function startOut(E, c) {
    const p = c.pet, dog = isDog(p), gk = GEAR[p.kind] || GEAR.cat, P = ctx.__P;
    if (S.out) {toast('一次只能带一只出门', '先把带着的那只送回家 · X'); return;}
    if (!has(gk.it)) {toast(`要${dog ? '一根' : '一个'}${gk.n}`, gk.where); return;}
    S.out = p.id; OUT.p = p; c.tok = (c.tok || 0) + 1; c.dispose(); delete E.cats[p.id];
    const b = BREED[p.breed] || BREED.orange;
    const body = await makeCat(ctx, {look:petLook(S,p),auto: false, scale: dog ? grow(p) : .7, speed: 1, url: dog ? dogUrl(p.breed) : undefined, dress: dog ? null : m => dressCat(m, b, T), at: {x: P.x + .8, y: P.y, z: P.z + .8, yaw: 0}});
    if (S.out !== p.id) {body.dispose(); return;}
    body.root.userData.noFarCull = true; body.root.name = 'pet_out_' + p.id; body.pet = p; OUT.c = body; OUT.left = false; OUT.inHome = 0; OUT.stuck = 0; OUT.dist = 0; OUT.tick = 0; OUT.px = P.x; OUT.pz = P.z; OUT.last = '';
    if (!dog) {OUT.bag = OUT.bag || makeBag(); OUT.bag.visible = true; body.play('lie');} else body.play('idle');
    toast(dog ? `给${p.name}套上牵引绳，出门！` : `把${p.name}装进猫包，出门！`, dog ? '它会跟在你身后 · 开车坐副驾 · X 它的菜单 · 回到家自动解绳' : '拎在手边 · 开车放副驾 · X 它的菜单 · 回到家自动放出来');
    emit('pet_out', {id: p.id, kind: p.kind}); save();}
  function endOut(why) {const p = OUT.p; if (!p) {S.out = null; return;}
    if (OUT.c) OUT.c.dispose(); OUT.c = null; OUT.p = null; S.out = null; setLeash(false); if (OUT.bag) OUT.bag.visible = false;
    p.lastWalk = clock(); save();
    toast(why === 'home' ? (isDog(p) ? `到家了，给${p.name}解开牵引绳` : `到家了，${p.name}从猫包里钻出来`) : `${p.name}先送回家了`, why === 'home' ? '' : `在${homeName(p.home)}等你`);}
  function behindPlayer(P, d = 1.8) {const fx = Math.sin(P.yaw || 0), fz = Math.cos(P.yaw || 0); return {x: P.x - fx * d + fz * .5, z: P.z - fz * d - fx * .5};}
  function seat() {   // 副驾 / 电动车踏板（世界坐标 + 朝向）
    const D = ctx.drive; if (!D) return null; const bike = D.vehicle === 'bike', O = bike ? D.bike : D.car; if (!O || !O.visible) return null; O.updateMatrixWorld(true);
    const q = new T.Quaternion(); O.getWorldQuaternion(q); const yaw = new T.Euler().setFromQuaternion(q, 'YXZ').y;
    if (bike) {const w = O.localToWorld(V3(0, .47, .18)); return {x: w.x, y: w.y, z: w.z, yaw, bike};}
    const eye = O.getObjectByName('eye'); let w;
    if (eye) {eye.getWorldPosition(_a); const l = O.worldToLocal(_a.clone()); l.x = -l.x; w = O.localToWorld(l); w.y -= .62;}
    else {w = O.localToWorld(V3(.38, .55, .15));}
    return {x: w.x, y: w.y, z: w.z, yaw};}
  function outUpdate(dt) {
    const c = OUT.c, p = OUT.p, P = ctx.__P; if (!c || !P) return; const dog = isDog(p), mode = ctx.getMode ? ctx.getMode() : 'walk';
    c.update(dt); const R = c.root;
    // 走进它自己的家：解绳 / 放出来
    const E = H[p.home], inH = !!(E && E.ready && insideHome(E, P)); if (!inH && !(E && E.loading)) OUT.left = true;   // 先出过门，回来才算到家
    if (inH && OUT.left) {if ((OUT.inHome += dt) > .8) {endOut('home'); return;}} else OUT.inHome = 0;
    if (mode === 'drive') {const s = seat(); if (!s) {R.visible = false; setLeash(false); return;}
      R.visible = true; setLeash(false); OUT.last = 'drive';
      if (dog) {c.place(s.x, s.y, s.z, s.yaw); c.play(s.bike ? 'sit' : 'sit');}
      else {OUT.bag.position.set(s.x, s.y, s.z); OUT.bag.rotation.y = s.yaw; c.place(s.x, s.y + .02, s.z - 0, s.yaw); c.play('lie');}
      return;}
    if (mode !== 'walk') {R.visible = false; setLeash(false); if (OUT.bag) OUT.bag.visible = false; OUT.last = mode; return;}
    R.visible = true; if (OUT.bag) OUT.bag.visible = !dog;
    const yaw = P.yaw || 0, fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -fz, rz = fx;   // 人朝向（P.yaw：前 = (sin, cos)）/ 右手边
    const hand = _b.set(P.x + rx * .3 + fx * .08, P.y + .78, P.z + rz * .3 + fz * .08);
    const pv = Math.hypot(P.x - OUT.px, P.z - OUT.pz) / Math.max(dt, 1e-3); OUT.ps += (Math.min(pv, 30) - OUT.ps) * Math.min(1, dt * 4); OUT.px = P.x; OUT.pz = P.z;
    if (!dog) {   // 猫包拎在右手边
      const bx = P.x + rx * .32 + fx * .05, bz = P.z + rz * .32 + fz * .05, by = P.y + .42; OUT.bag.position.set(bx, by, bz); OUT.bag.rotation.y = yaw;
      c.place(bx, by + .02, bz, yaw); c.play('lie'); return;}
    const st = c.pos; let dx = P.x - st.x, dz = P.z - st.z, d = Math.hypot(dx, dz);
    if (OUT.last && OUT.last !== 'walk' || d > 25 || Math.abs(P.y - st.y) > 4 || OUT.stuck > 2.5) {   // 下车、传送、走远了、卡住了：瞬移到身后
      const b = behindPlayer(P, 1.6); let y = floorY(b.x, b.z, P.y + .5); if (y < -1e8 || Math.abs(y - P.y) > 1.5) y = P.y;
      setLeash(false); c.place(b.x, y, b.z, yaw); OUT.stuck = 0; OUT.last = 'walk'; c.play('idle'); return;}
    OUT.last = 'walk';
    const moving = OUT.ps > .4;
    if (d > 2.6 || (moving && d > 1.6)) {   // 跟上：人在走就一直跟着走（离 1.6～2.6 米），人走多快它走多快，落后越多越快
      const v = Math.min(9, Math.max(moving ? .5 : 1.1, OUT.ps * (d > 2.2 ? 1.08 : .95) + Math.max(0, d - 2.6) * 1.6)), step = Math.min(Math.max(0, d - 1.5), v * dt), a0 = Math.atan2(dx, dz);
      let moved = false;
      for (const da of [0, .5, -.5, 1, -1, 1.5, -1.5]) {const a = a0 + da, nx = st.x + Math.sin(a) * step, nz = st.z + Math.cos(a) * step;
        let ny = floorY(nx, nz, st.y + .3); if (ny < -1e8) ny = Math.abs(P.y - st.y) < 1.5 ? st.y + (P.y - st.y) * Math.min(1, dt * 3) : st.y;
        if (Math.abs(ny - st.y) > .5 || (ctx.blocked && ctx.blocked(nx, nz, ny + .05))) continue;
        c.place(nx, ny, nz, null); const cur = st.yaw, to = a; let dd = to - cur; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); c.place(nx, ny, nz, cur + dd * Math.min(1, dt * 8));
        moved = true; OUT.dist += step; break;}
      OUT.stuck = moved ? Math.max(0, OUT.stuck - dt) : OUT.stuck + dt; OUT.sitT = 0;
      const trot=fitLeash?v>1.85:v>2.4;
      const pace=fitLeash?v/(R.children[0]?.scale.x||1):v;
      c.play(trot?'run':'walk',{speed:trot?Math.min(2.2,pace/(fitLeash?1.96:3.2)):Math.max(.7,pace/(fitLeash?.73:1.1))});
    } else {OUT.stuck = 0; OUT.sitT += dt; c.play(OUT.sitT > 4 ? 'sit' : 'idle'); if (d < 2.2) {const to = Math.atan2(dx, dz); let dd = to - st.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); c.place(st.x, st.y, st.z, st.yaw + dd * Math.min(1, dt * 3));}}
    const clip=c.root.getObjectByName('pet_leash_clip')||c.root.getObjectByName('neck');
    if(clip)clip.getWorldPosition(collarPoint);else collarPoint.set(st.x,st.y+.35,st.z);
    setLeash(true,collarPoint,hand);
    if ((OUT.tick += dt) > 60) {OUT.tick = 0; if (OUT.dist > 30) {p.mood = clamp(p.mood + 6); love(p, 1, false); p.lastWalk = clock(); emit('dog_walk', Math.round(OUT.dist)); save();} OUT.dist = 0;}
  }
  addEventListener('keydown', e => {if (e.code !== 'KeyX' || e.repeat || menuC || !OUT.c || !(ctx.getMode && ctx.getMode() === 'walk')) return; if (window.xmUI && xmUI.held && xmUI.held()) return;
    e.stopImmediatePropagation(); e.preventDefault(); openMenu(null, OUT.c);}, true);

  // ---- 第三批：宠物用品（生图建模 ctx.decor 接口：网购「宠物」页签下单 → 纸箱送到设定的家 → 按 F 拆箱调 onUnbox）----
  // 吃的、随身用的拆开进背包；窝、爬架、猫砂盆、玩具篮摆进拆箱那套家（摆在 spotsOf 算好的位置，不在纸箱那儿）
  const BAGN = {cat_kibble: ['猫粮三斤装', '鲜鸡肉配方 · 10 顿'], dog_food: ['狗粮五斤装', '牛肉配方 · 10 顿'], pet_comb: ['宠物梳', '梳毛用，猫狗都能梳'], dog_ball: ['网球', '扔球用'],
    cat_wand: ['羽毛逗猫棒', '逗猫用'], dog_leash: ['牵引绳', '带狗出门要用'], cat_carrier: ['猫包', '带猫出门要用']};
  const GEARN = {cat_bed: ['猫窝', '夜里睡觉回心情快四倍'], dog_bed: ['狗窝', '夜里睡觉回心情快四倍'], cat_tree: ['猫爬架', '猫会跳上去玩、心情掉得慢'], litter: ['猫砂盆', '猫的清洁掉得慢一半'], toys: ['玩具篮', '自己玩，心情掉得慢']};
  const PET_ITEMS = [
    ['pk_catfood', 'cat_kibble', 88, '🐟'], ['pk_dogfood', 'dog_food', 98, '🦴'], ['pk_catbed', 'g:cat_bed', 129, '🛏️'], ['pk_dogbed', 'g:dog_bed', 199, '🛏️'],
    ['pk_cattree', 'g:cat_tree', 299, '🐈'], ['pk_litter', 'g:litter', 89, '🪣'], ['pk_toys', 'g:toys', 68, '🧶'], ['pk_comb', 'pet_comb', 39, '🪮'],
    ['pk_ball', 'dog_ball', 25, '🎾'], ['pk_wand', 'cat_wand', 32, '🪶'], ['pk_leash', 'dog_leash', 45, '🦮'], ['pk_carrier', 'cat_carrier', 128, '👜']];
  function giveBag(id, n = 1) {const [nm, d] = BAGN[id] || [id, '']; for (let i = 0; i < n; i++) {try {G().consume({id, n: nm, d, p: 0, kind: 'bag', where: '宠物用品', key: 'petbag·' + id + '·' + Math.random()});} catch (e) {G().addItem(id);}}}
  function unboxPet(it) {const k = it.what || '';
    if (k.startsWith('g:')) {const g = k.slice(2), h = it.home, [nm, d] = GEARN[g]; gear(h)[g] = 1; save(); refreshProps(h);
      for (const id in (H[h] && H[h].cats) || {}) {const c = H[h].cats[id]; if (c.busy <= 0) c.auto(true);}   // 让猫重新看一眼家具（爬架、窝）
      toast(`拆开了${nm}，摆好了`, `${homeName(h)} · ${d}${at(h).length ? '' : ' · 家里还没养宠物，先摆着'}`); emit('pet_gear', {home: h, g}); return;}
    giveBag(k); const [nm, d] = BAGN[k] || [k, '']; toast(`拆开了${nm}，放进背包`, d);}
  let regd = false;
  function regItems() {const D = ctx.decor; if (regd || !D || !D.addPetItems) return; regd = true;
    D.addPetItems(PET_ITEMS.map(([id, what, price, icon]) => {const g = what.startsWith('g:'), [n, sub] = g ? GEARN[what.slice(2)] : BAGN[what]; return {id, what, n, price, icon, img: itemImgUrl(what), sub, onUnbox: unboxPet};}));}   // img：网购页签有图就用图（地编 12-13）

  // ---- 每帧 ----
  let look = 0, simT = 0, evAt = null;   // 随机小事：人在家里，每 5～10 游戏分钟一件
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1); const P = ctx.__P; if (!P) return;
    for (const h in H) {const E = H[h]; for (const id in E.cats) {const c = E.cats[id]; if (Math.hypot(P.x - c.pos.x, P.z - c.pos.z) < 120) c.update(dt);}}
    if (OUT.c) outUpdate(dt);
    look -= dt; if (look > 0) return; look = .25;
    if (!regd) regItems();
    simT -= .25; if (simT <= 0) {simT = 2; const now = clock(); for (const p of S.pets) sim(p, now); save();}
    // 走近哪套有猫的家就把它读出来；走远放掉
    const homesWith = new Set([...S.pets.map(p => p.home), ...Object.keys(S.gear).filter(h => Object.keys(S.gear[h]).length)]);   // 没养宠物、但拆了用品的家也摆出来
    for (const h of homesWith) {const c = H[h] && H[h].g ? H[h].g.at((H[h].g.w - 1) / 2, (H[h].g.h - 1) / 2) : homeCenter(h); if (!c) continue;
      const d = Math.hypot(P.x - c.x, P.z - c.z), dy = Math.abs(P.y - c.y);
      if (d < 70 && dy < 25) {const E = H[h]; if (!E || (!E.ready && !E.loading)) ensureHome(h); else if (E.ready) for (const p of at(h)) if (!E.cats[p.id] && p.id !== S.out) ensureCat(E, p);}
      else if (d > 130 && H[h]) dropHome(h);}
    for (const h in H) if (!homesWith.has(h)) dropHome(h);
    // 进门、家里的活动
    nearC = null; nearE = null; let nd = 1.7;
    for (const h in H) {const E = H[h]; if (!E.ready) continue; const inn = insideHome(E, P); if (inn && !E.inside) onArrive(E); E.inside = inn;
      if (E.props) {if (E.props.food) E.props.food.visible = (S.bowl[h] || 0) > 0; if (E.props.dfood) E.props.dfood.visible = (S.bowl[h + ':dog'] || 0) > 0;}
      for (const id in E.cats) {const c = E.cats[id], p = c.pet;
        if (c.busy <= 0 && (c.next -= .25) <= 0) {c.next = rnd(8, 16);
          if (p.full < 55 && (S.bowl[bk(p)] || 0) > 0) goEat(E, c);
          else if (Math.random() < .12 + (p.traits.naughty || 0) * .15) goPlay(E, c);}
        if (inn) {const d = Math.hypot(P.x - c.pos.x, P.z - c.pos.z); if (d < nd && Math.abs(P.y - c.pos.y) < 2.5) {nd = d; nearC = c; nearE = E;}}}
      if (inn) {const now = clock(); if (evAt == null || now < evAt - 30) evAt = now + rnd(2, 5); if (now >= evAt) {evAt = now + rnd(5, 10); const cs = Object.values(E.cats).filter(c => c.busy <= 0); if (cs.length) event(E, cs[Math.floor(Math.random() * cs.length)]);}}}
    if (menuC || !(ctx.getMode && ctx.getMode() === 'walk') || !nearC) show();
    else {const p = nearC.pet, warn = p.full < 25 ? ' · 饿了' : p.clean < 25 ? ' · 该梳毛了' : p.mood < 25 ? ' · 不开心' : ''; show(`${p.name} · 亲密度 ${Math.round(p.love)}`, `${(BREED[p.breed] || {}).n || ''}${warn} · ${isDog(p) ? '喂食 · 扔球 · 摸摸 · 梳毛 · 遛狗' : '喂食 · 逗猫 · 摸摸 · 梳毛 · 出门'}`);}
  });

  return ctx.pets = {HOMES: PET_HOMES, MAX, list: () => S.pets, at, add, canAdd, pickHome, kibble, eatKibble, save, homeName,
    body: id => {for (const h in H) if (H[h].cats[id]) return H[h].cats[id]; return null;},
    out: () => OUT.p, outBody: () => OUT.c, endOut, _OUT: OUT,
    gear, unboxPet, PET_ITEMS,
    _H: H, _S: S, spots: h => H[h] && H[h].sp, grid: gridOf, bowl: h => S.bowl[h] || 0};
}
