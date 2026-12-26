// ---------- 网购、摆家具（玩法设计 2026-12-05，总策划第三期第 3 批 ②）----------
// 界面是 UI设计 的 lifeui.js（手机「网购」「家居」App，接口见 docs/会话笔记/UI设计-组件用法.md 第 11 节），这里提供 ctx.life。
// 商品：v2/data/content/shop_items.json（外包 33 号）。家里的格子：地编 homegrid.js 的 ctx.homeGrid[帝景苑 dijing / 康莱德 conrad / 民宿 bnb]。
// 买：onBuy(item) 扣钱（数量 × 单价），按种类送：
//   家具 → 「已买」（家居 App 里点「摆放」）；
//   盆栽、猫爬架、猫窝（to: 'home'）→ 直接送到家：自动摆在当前家里第一块空格子上，没地方就进「已买」；
//   零食、收藏、黑胶、日用、猫粮、逗猫棒（to: 'bag'）→ 快递 30～60 分钟（游戏时间）送到，进背包；
//   改车配件 → 车库的「改装件」（mycar.js，按 C 在车库最下面装上）；海上体验 → 一张券（seafun.js，海上世界游艇码头按 F 用）。
// 摆：onPlace(item, spot) 在 3D 里真的摆出来（spot 是 lifeui 摆放模式给的格子 + 世界坐标 + 朝向）；挡人（地毯除外），格子重算后那几格变成「不能摆」。
//   模型：Tripo 家具（furn_*.glb，生图建模导入到 assets/bld/）到了把文件名加进 GLB_READY；没到之前按 size 画简单占位（每类一个样子）。
// 收：onStow(id) 收回「已买」。存档 xm.life：每件 {uid, id, placed, home, c, r, rot, w, d, x, z, y, yaw}；开局等格子准备好再摆回去。
// 我的店：biz(id)、onBizBuy / onBizUpgrade / onBizHire（数值见下面「我的店」一节）。
// 对外：ctx.life = {owned, onBuy, deliver, onPlace, onStow, biz, onBizBuy, onBizUpgrade, onBizHire, state, items}；变了发 ctx.emit('life')。
export async function makeLife(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI;
  const DATA = await fetch('./data/content/shop_items.json?v=1012').then(r => r.json()).catch(() => null);
  if (!DATA) return null;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = () => {try {ctx.emit && ctx.emit('life');} catch (e) {}};
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0;
  const LS = 'xm.life', S = (() => {try {return Object.assign({own: [], ship: [], uid: 1}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {own: [], ship: [], uid: 1};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const ALL = {}; for (const k of ['online', 'furniture', 'cat', 'car', 'sea']) for (const o of DATA[k] || []) ALL[o.id] = Object.assign({kind: k}, o);
  const isHomeThing = o => o && (o.kind === 'furniture' || o.to === 'home');   // 能摆在家里的
  const sizeOf = o => (o && o.size) || [1, 1];

  // ---- 3D：占位模型（每类一个样子；正面朝本地 +z，宽沿 x、深沿 z，脚底在 y = 0）----
  const GLB_READY = new Set([]);   // 生图建模导入 Tripo 家具后，把文件名（不带 .glb）加进来，比如 'furn_sofa_rattan'
  const GLB_NAME = {sofa_rattan: 'furn_sofa_rattan', sofa_modern: 'furn_sofa_modern', table_tea: 'furn_table_tea', bed_double: 'furn_bed_double', lamp_lantern: 'furn_lantern', lamp_floor: 'furn_floor_lamp',
    rug_round: 'furn_rug_round', deco_gramophone: 'furn_record_player', deco_shell_mirror: 'furn_shell_mirror', aquarium: 'furn_aquarium', cat_tree: 'furn_cat_tree', cat_bed: 'furn_cat_bed', plant_bougainvillea: 'furn_bougainvillea'};
  const MC = {};
  const M = (c, o = {}) => MC[c + JSON.stringify(o)] || (MC[c + JSON.stringify(o)] = (() => {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .75}, o)); m.userData.toy = true; return m;})());
  function box(g, w, h, d, x, y, z, c, o) {const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, o)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;}
  function cyl(g, r0, r1, h, x, y, z, c, o, seg = 16) {const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), M(c, o)); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;}
  function ball(g, r, x, y, z, c, o) {const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), M(c, o)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;}
  function placeholder(o) {
    const g = new THREE.Group(), [W, D] = sizeOf(o), w = W - .12, d = D - .12, id = o.id, cat = o.cat;
    if (cat === 'sofa') {const c = id === 'sofa_rattan' ? '#c9a46a' : '#b9bcc0', cu = id === 'sofa_rattan' ? '#efe3c8' : '#d8dadd';
      box(g, w, .38, d, 0, 0, 0, c); box(g, w - .2, .14, d - .25, 0, .38, .08, cu); box(g, w, .5, .18, 0, .38, -d / 2 + .09, c); for (const s of [-1, 1]) box(g, .16, .26, d, s * (w / 2 - .08), .38, 0, c);}
    else if (cat === 'table') {box(g, w, .07, d, 0, .68, 0, '#7a3b22'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, .08, .68, .08, sx * (w / 2 - .1), 0, sz * (d / 2 - .1), '#6a321d');
      box(g, .5, .02, .3, 0, .75, 0, '#4a2a18'); for (let i = 0; i < 3; i++) cyl(g, .04, .035, .06, -.12 + i * .12, .77, 0, '#f4f1ea');}
    else if (cat === 'bed') {box(g, w, .3, d, 0, 0, 0, '#a8774a'); box(g, w - .08, .2, d - .15, 0, .3, .05, '#eef0f2'); box(g, w - .1, .06, d * .55, 0, .5, .2, '#b8c4cf');
      for (const s of [-1, 1]) box(g, .55, .1, .3, s * w / 4, .5, -d / 2 + .3, '#ffffff'); box(g, w, .8, .1, 0, 0, -d / 2 + .05, '#8a5c38');}
    else if (cat === 'lamp') {if (id === 'lamp_lantern') {cyl(g, .18, .2, .04, 0, 0, 0, '#3d2a20'); cyl(g, .025, .025, 1.2, 0, .04, 0, '#3d2a20'); const b = ball(g, .24, 0, 1.45, 0, '#d63b2f', {emissive: '#ff5a2a', emissiveIntensity: .5}); b.scale.y = 1.2; cyl(g, .1, .1, .05, 0, 1.71, 0, '#d9b24a');}
      else {cyl(g, .18, .2, .04, 0, 0, 0, '#3a3f47'); const p = cyl(g, .02, .02, 1.6, -.15, .04, 0, '#3a3f47'); p.rotation.z = .12; const sh = cyl(g, .12, .22, .2, .05, 1.45, 0, '#f4efe2', {emissive: '#ffe7b0', emissiveIntensity: .4});}}
    else if (cat === 'rug') {const m = cyl(g, w / 2, w / 2, .02, 0, 0, 0, '#e8dcc4', {}, 40); m.castShadow = false; const m2 = cyl(g, w / 2 - .18, w / 2 - .18, .022, 0, 0, 0, '#9cc0d6', {}, 40); m2.castShadow = false; const m3 = cyl(g, w / 2 - .32, w / 2 - .32, .024, 0, 0, 0, '#e8dcc4', {}, 40); m3.castShadow = false;}
    else if (cat === 'aquarium') {box(g, w, .6, d, 0, 0, 0, '#8a5c38'); box(g, w - .06, .55, d - .06, 0, .6, 0, '#6ec6e8', {transparent: true, opacity: .55, roughness: .1}); box(g, w, .04, d, 0, 1.15, 0, '#3d2a20');
      for (let i = 0; i < 4; i++) ball(g, .05, -w / 3 + i * w / 4.5, .78 + (i % 2) * .15, (i % 3 - 1) * .12, ['#ff8a3d', '#ffd23d', '#ff5a7a', '#5ad2ff'][i]); box(g, .1, .25, .1, w / 3, .6, 0, '#3fae6a');}
    else if (id === 'deco_gramophone') {box(g, .7, .6, .6, 0, 0, 0, '#8a5c38'); box(g, .5, .12, .45, 0, .6, 0, '#5a3a22'); cyl(g, .19, .19, .02, 0, .72, 0, '#1d1a18'); const h = cyl(g, .22, .03, .4, .12, .78, -.12, '#d9b24a'); h.rotation.x = -.7;}
    else if (id === 'deco_shell_mirror') {box(g, .3, .05, .3, 0, 0, 0, '#c9b48f'); box(g, .05, 1.0, .05, 0, .05, 0, '#c9b48f'); const r = new THREE.Mesh(new THREE.TorusGeometry(.32, .07, 8, 24), M('#f2e6d6')); r.position.set(0, 1.35, 0); g.add(r);
      const mi = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), M('#cfe3ee', {metalness: .6, roughness: .1})); mi.position.set(0, 1.35, .01); g.add(mi);}
    else if (cat === 'plant') {cyl(g, .2, .15, .32, 0, 0, 0, id === 'plant_succulent' ? '#d9cbb4' : '#b5653a');
      if (id === 'plant_succulent') {for (let i = 0; i < 5; i++) ball(g, .07, Math.cos(i * 1.3) * .1, .37, Math.sin(i * 1.3) * .1, i % 2 ? '#7fb37a' : '#a6c98a');}
      else {ball(g, .34, 0, .72, 0, '#3f8a4a'); for (let i = 0; i < 9; i++) ball(g, .1, Math.cos(i * 2.1) * .28, .62 + (i % 3) * .14, Math.sin(i * 2.1) * .28, '#d63a8a');}}
    else if (id === 'cat_tree') {box(g, .8, .06, .8, 0, 0, 0, '#c9b48f'); cyl(g, .07, .07, 1.5, -.2, .06, -.2, '#d9c7a0'); cyl(g, .07, .07, 1.0, .22, .06, .2, '#d9c7a0');
      box(g, .55, .05, .45, -.1, .6, .05, '#c9b48f'); box(g, .5, .05, .5, -.15, 1.05, -.1, '#c9b48f'); box(g, .45, .3, .4, -.2, 1.56, -.2, '#a8774a');}
    else if (id === 'cat_bed') {const t = new THREE.Mesh(new THREE.TorusGeometry(.3, .1, 8, 20), M('#c9a46a')); t.rotation.x = -PI / 2; t.position.y = .12; t.castShadow = true; g.add(t); cyl(g, .3, .3, .06, 0, 0, 0, '#efe3c8');}
    else box(g, w, .6, d, 0, 0, 0, '#c9b48f');
    return g;
  }
  const GL = ctx.GL;
  function modelFor(o) {
    const g = new THREE.Group(), nm = GLB_NAME[o.id];
    if (nm && GLB_READY.has(nm) && GL) {const [W, D] = sizeOf(o);
      GL.loadAsync(`../assets/bld/${nm}.glb`).then(gl => {const m = gl.scene; m.traverse(q => {if (q.isMesh) {q.castShadow = q.receiveShadow = true; [].concat(q.material).forEach(x => x && (x.userData.toy = true));}});
        const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3()), k = Math.min((W - .1) / (sz.x || 1), (D - .1) / (sz.z || 1));   // 缩到脚印里，脚底贴地
        m.scale.setScalar(k); const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3()); m.position.set(-c.x, -b2.min.y, -c.z); g.add(m);})
        .catch(() => g.add(placeholder(o)));}
    else g.add(placeholder(o));
    return g;
  }

  // ---- 摆好的家具：场景、挡人、格子 ----
  // 每件家具单独挂在 scene 下：indoor.js / perf.js 按顶层对象缓存包围盒，几处家的家具放一个组里，盒子会落在别处，进了双子塔就被当成远处小东西藏掉
  const MESH = new Map();   // uid → group
  const grid = h => ctx.homeGrid && ctx.homeGrid[h];
  function show(u) {const o = ALL[u.id]; if (!o) return; hide(u);
    const g = modelFor(o); g.position.set(u.x, u.y, u.z); g.rotation.y = u.yaw; g.name = 'furn_' + u.id; scene.add(g); MESH.set(u.uid, g);}
  function hide(u) {const g = MESH.get(u.uid); if (g) {scene.remove(g); MESH.delete(u.uid);}}
  // 挡人：每件摆好的（地毯除外）按格子方向的矩形；人脚在地板上下 1.5 米内才算
  const inRect = (u, x, z, pad = 0) => {const G = grid(u.home); if (!G) return false; const dx = x - u.x, dz = z - u.z, a = Math.hypot(G.ax[0], G.ax[1]) || 1, b = Math.hypot(G.az[0], G.az[1]) || 1;
    const p = (dx * G.ax[0] + dz * G.ax[1]) / a, q = (dx * G.az[0] + dz * G.az[1]) / b; return Math.abs(p) < u.w / 2 + pad && Math.abs(q) < u.d / 2 + pad;};
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {for (const u of S.own) {if (!u.placed || u.id === 'rug_round' || Math.abs(y - u.y) > 1.5) continue; if (Math.abs(x - u.x) > 3 || Math.abs(z - u.z) > 3) continue; if (inRect(u, x, z)) return true;} return false;});
  // 格子重算以后，把摆着的（含地毯）那几格标成「不能摆」
  const hooked = new Set();
  function hookGrid(h) {const G = grid(h); if (!G || hooked.has(h)) return; hooked.add(h); const r0 = G.refresh;
    G.refresh = () => {r0();   // 帝景苑泳池地编已在 homegrid.js 排除（v=625），这里只标已摆的家具
      for (const u of S.own) if (u.placed && u.home === h) for (let j = 0; j < u.d; j++) for (let i = 0; i < u.w; i++) {const c = u.c + i, r = u.r + j; if (c >= 0 && r >= 0 && c < G.w && r < G.h) G.cells[r * G.w + c] = 1;}
      G.free = G.cells.filter(v => v === 0).length; return G;};}
  const refresh = h => {const G = grid(h); if (G) {hookGrid(h); G.refresh();}};

  // ---- 摆、收 ----
  function placeUnit(u, spot) {Object.assign(u, {placed: true, home: spot.home, c: spot.c, r: spot.r, rot: spot.rot || 0, w: spot.w, d: spot.d, x: spot.x, z: spot.z, y: spot.y != null ? spot.y : grid(spot.home).y, yaw: spot.yaw});
    show(u); save(); refresh(spot.home); emit();}
  function onPlace(item, spot) {
    const G = spot && grid(spot.home); if (!G) return '家里的格子还没准备好';
    hookGrid(spot.home);
    if (!G.can(spot.c, spot.r, spot.w, spot.d)) {toast('放不下', '换个地方，绿色才能放'); return false;}
    const u = S.own.find(q => q.id === item.id && !q.placed); if (!u) {toast('没有这件', '先在「网购」里买'); return false;}
    placeUnit(u, spot); ctx.emit?.('life_place', {id: u.id, home: spot.home}); toast('摆好了', `${ALL[u.id] ? ALL[u.id].n : u.id} · ${G.n}`); return true;
  }
  function onStow(id) {
    const cur = ctx.homes && ctx.homes.state ? ctx.homes.state().cur : null;
    const u = S.own.find(q => q.id === id && q.placed && q.home === cur) || S.own.find(q => q.id === id && q.placed); if (!u) return false;
    hide(u); const h = u.home; u.placed = false; save(); refresh(h); emit(); toast('收起来了', `${ALL[id] ? ALL[id].n : id} · 在「家居」里可以再摆`); return true;
  }
  // 直接送到家：当前家里第一块放得下的空格（绕开留空格）
  function autoPlace(u) {
    const h = ctx.homes && ctx.homes.state ? ctx.homes.state().cur : null, G = h && grid(h); if (!G) return false; hookGrid(h);
    const [W, D] = sizeOf(ALL[u.id]);
    for (let r = 0; r < G.h; r++) for (let c = 0; c < G.w; c++) if (G.can(c, r, W, D)) {const a = G.at(c, r), b = G.at(c + W - 1, r + D - 1);
      placeUnit(u, {home: h, c, r, rot: 0, w: W, d: D, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, y: G.y, yaw: G.yaw}); ctx.emit?.('life_place', {id: u.id, home: h, auto: true}); return G.n;}
    return false;
  }

  // ---- 买 ----
  function onBuy(item, fulfilled=false) {
    const o = ALL[item.id] || item, qty = Math.max(1, item.qty | 0 || 1), cost = (o.p || 0) * qty;
    if(!fulfilled && o.kind==='car'){
      const reason=ctx.carmodUI?.can(ctx.garage?.G.cur,o.id);
      if(reason)return reason+'，请先在车库换车';
    }
    const W = ctx.wallet; if (!fulfilled && (!W || !W.spend(cost, `网购 · ${o.n}${qty > 1 ? ' × ' + qty : ''}`))) return `钱不够：${o.n} 要 ¥${cost}，手里只有 ¥${W ? W.money : 0}`;
    if (o.kind === 'sea') {const SE = ctx.sea; if (!SE) {if(!fulfilled)W.add(cost); return '码头还没准备好，钱退回了';} SE.addVoucher(o.id, qty); emit();
      toast('海上体验券到手', `${o.n}${qty > 1 ? ' × ' + qty : ''} · 去海上世界游艇码头栈桥口按 F 用券`); return true;}
    if (o.kind === 'car') {const CM = ctx.carmodUI; if (!CM) {if(!fulfilled)W.add(cost); return '车库还没准备好，钱退回了';} CM.addPart(o.id, qty); emit();
      toast('改装件送到车库了', `${o.n}${qty > 1 ? ' × ' + qty : ''} · 按 C 打开车库，在最下面「改装件」装上`); return true;}
    if (isHomeThing(o)) {const where = [];
      for (let k = 0; k < qty; k++) {const u = {uid: S.uid++, id: o.id, placed: false}; S.own.push(u); if (o.to === 'home') {const at = autoPlace(u); if (at) where.push(at);}}
      save(); emit();
      if (o.to === 'home') toast('送到家了', where.length ? `${o.n} 摆在${where[0]}，「家居」里可以挪` : `${o.n} · 家里没地方了，在「家居」里摆`);
      else toast('家具送到了', `${o.n} · 打开「家居」App 点「摆放」`);
      return true;}
    if(fulfilled){ctx.game.addItem(o.id,qty);emit();return true;}
    // 旧版入口仍兼容在途订单
    S.ship.push({id: o.id, n: o.n, d: o.d || '', qty, due: clock() + 30 + Math.floor(Math.random() * 31)}); save(); emit();
    return true;
  }
  let shipT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {shipT -= dt || 0; if (shipT > 0 || !S.ship.length) return; shipT = 2;
    const now = clock(), due = S.ship.filter(s => s.due <= now); if (!due.length) return;
    S.ship = S.ship.filter(s => s.due > now);
    const G = ctx.game; for (const s of due) {if (G && G.consume) {G.consume({id: s.id, n: s.n, d: s.d, p: 0, kind: 'bag'}); if (s.qty > 1 && G.addItem) G.addItem(s.id, s.qty - 1);}}
    save(); emit(); toast('快递到了', due.map(s => s.n + (s.qty > 1 ? ' × ' + s.qty : '')).join('、') + ' · 放进背包了');});

  // ---- 开局：等格子准备好，把摆着的摆回去 ----
  (async () => {for (let n = 0; n < 240 && !(ctx.homeGrid && ['dijing', 'conrad', 'bnb'].some(h => ctx.homeGrid[h])); n++) await new Promise(r => setTimeout(r, 500));
    for (const u of S.own) if (u.placed && grid(u.home)) show(u);
    for (const h of ['dijing', 'conrad', 'bnb']) if (grid(h)) refresh(h);})();   // 每处都挂上钩子重算一次（泳池格子、已摆的格子）

  // =================== 我的店（第三期第 3 批 ③）：盘店、升级装修、雇人、每天结账 ===================
  // 数值（玩法设计定，别让钱涨得太快）：
  //   解锁：对应岗位打工到 Lv3（奶茶店 ← 摇奶茶、烤串摊 ← 夜市烤串、沙茶面店 ← 后厨）。
  //   每天营业额 = 底数 × (1 + 已做装修的 % 之和) × (1 + 在岗员工的 % 之和) × (1 + 今天小事的 %)；没雇人时老板自己看着，也是全天开（总策划 12-17 改，原来减半）。
  //   进账 = 营业额 × 40%（扣掉原料、水电、房租）− 员工日薪，最少 0（不会倒扣钱）。
  //   底数：奶茶店 1200、烤串摊 1000、沙茶面店 1400。每天约（空店 → 装修满 → 全配齐）：烤串 ¥427→845→1005，奶茶 ¥511→972→1149，沙茶面 ¥584→1097→1289；装修到第 3 档后多雇一人才多赚。
  //   每天 0 点结账：前一天的进账打进钱包（最多补 7 天），记 1～2 条评价（装修、员工越多好评越多）。小事按日子和店算，一天一条。
  //   小摊位（地编 12-17，主线后四章用）：¥3000，不要打工等级，不雇人、不装修，底数 850 全天开；平均每天约 ¥360，8～9 天回本，低于三家大店的空店（最少 ¥427）。
  const BZ = DATA.biz || {}, BIZ_BASE = {milktea: 1200, bbq: 1000, noodle: 1400, cart: 850}, BIZ_JOB = {milktea: ['milktea', '摇奶茶'], bbq: ['stall', '夜市烤串'], noodle: ['cook', '后厨']}, NEED_LV = 3;
  S.biz = S.biz || {};
  const day = () => ctx.game && ctx.game.day ? ctx.game.day() : 0;
  const hash = n => {const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x);};
  const jobLv = j => {try {const o = ctx.work && ctx.work.jobs && ctx.work.jobs().find(q => q.id === j); return o ? o.lv || 1 : 1;} catch (e) {return 1;}};
  function eventOf(id, d) {const ev = (BZ[id] && BZ[id].events) || []; if (!ev.length) return null; const k = ['milktea', 'bbq', 'noodle', 'cart'].indexOf(id) + 1;
    return hash(d * 7.3 + k * 13.1) < .25 ? null : ev[Math.floor(hash(d * 3.1 + k * 5.7) * ev.length)];}   // 四天里大约三天有一件小事
  // 交易行（地编 12-17）：进货贵了当天少赚、便宜了多赚，最多 ±10%。奶茶店看水果和茶，沙茶面店、烤串摊看鱼和干货
  const STOCKS = {milktea: ['水果', '铁观音'], bbq: ['鲜鱼', '海鲜干货'], noodle: ['鲜鱼', '海鲜干货'], cart: ['水果']};
  const stockK = (id, d) => {const f = (STOCKS[id] || []).map(g => ctx.trade?.factor(g, null, d) ?? 1); return f.length ? Math.max(.9, Math.min(1.1, 1 - (f.reduce((a, v) => a + v, 0) / f.length - 1) * .45)) : 1;};
  function dayCalc(id, d) {const b = BZ[id], st = S.biz[id]; if (!b || !st) return null;
    const lvP = b.levels.slice(0, st.level).reduce((a, l) => a + (l.income || 0), 0);
    const stP = st.staff.reduce((a, k) => a + ((+String(b.staff[k] && b.staff[k].effect).match(/([+-]?\d+)%/)?.[1]) || 0), 0);
    const ev = eventOf(id, d), evP = ev ? ev.income : 0, wage = st.staff.reduce((a, k) => a + (b.staff[k] ? b.staff[k].wage : 0), 0);
    const rev = Math.round(BIZ_BASE[id] * (1 + lvP / 100) * (1 + stP / 100) * (1 + evP / 100));
    const k0 = stockK(id, d), craft = ctx.playLinks?.craftK?.(jobLv((BIZ_JOB[id] || [])[0]), id === 'bbq' || id === 'noodle', k0) ?? 1, k = k0 * craft; return {rev, wage, income: Math.max(0, Math.round((rev * .4 - wage) * k)), ev, evP, k: k0, craft};}
  function biz(id) {const b = BZ[id]; if (!b) return null; const st = S.biz[id], [j, jn] = BIZ_JOB[id] || [], lv = jobLv(j);
    if (!st && !BIZ_JOB[id]) return {owned: false, canBuy: true, need: '没有，有本钱就行', level: 0, staff: [], aid: aid(id)};
    if (!st) return {owned: false, canBuy: lv >= NEED_LV, need: `${jn}打工 Lv${NEED_LV}（现在 Lv${lv}）`, level: 0, staff: [], aid: aid(id)};
    const t = dayCalc(id, day());
    return {owned: true, canBuy: false, name: st.name || defName(id), level: st.level, staff: st.staff.slice(), days: Math.max(1, day() - st.since + 1), income: t.income,
      today: {t: [t.ev ? t.ev.t : '', t.k <= .97 ? '进货贵了，少赚一点' : t.k >= 1.03 ? '进货便宜，多赚一点' : '', t.craft > 1.001 ? `你的手艺 +${Math.round((t.craft - 1) * 100)}%` : ''].filter(Boolean).join(' · '), pct: t.evP, income: t.income, rev: t.rev}, reviews: st.reviews.slice()};}
  const aid = id => S.biz[id] ? 0 : Math.min(BZ[id]?.buy || 0, ctx.story?.core?.help?.('c7c') || 0);   // 主线第七章：老沈给第一家店垫一半招牌钱，只垫一次（story_core.js 记着）
  const money = () => ctx.wallet ? ctx.wallet.money : 0;
  const pay = (n, what) => {const W = ctx.wallet; if (!W) return '钱包还没好'; if (!W.spend(n, what)) return `钱不够：${what}要 ¥${n}，手里只有 ¥${money()}`; return null;};
  // 改店名（「我的店」App 里输入框）：默认「小鹭的××店」，最多 8 个字；招牌（myshop3d.js）读 biz(id).name
  const defName = id => `${(() => {try {return localStorage.getItem('xm.shopOwner') || '小鹭';} catch (e) {return '小鹭';}})()}的${BIZ_NAME[id]}`;
  function onBizRename(id, name) {const st = S.biz[id]; if (!st) return '先盘下这家店'; name = String(name || '').trim(); if (!name) return '店名不能空着';
    if ([...name].length > 8) return '店名最多 8 个字'; st.name = name; save(); emit(); toast('店名改好了', `招牌换成「${name}」`); return true;}
  function onBizBuy(id) {const b = BZ[id], s0 = biz(id); if (!b) return '没有这家店'; if (s0.owned) return '已经是你的店了';
    if (!s0.canBuy) return `还没解锁：${s0.need}`;
    const h = aid(id), e = pay(b.buy - h, `盘下${BIZ_NAME[id]}${h ? `（老沈垫 ¥${h}）` : ''}`); if (e) return e;
    S.biz[id] = {level: 0, staff: [], since: day(), last: day(), reviews: [], earned: 0}; save(); if (h) ctx.story.core.takeHelp('c7c'); emit(); ctx.emit && ctx.emit('biz_buy', id);
    toast(`${BIZ_NAME[id]}是你的了`, b.staff.length ? '自己先看着，装修到第 3 档再多雇人更划算 · 每天 0 点结账进钱包' : '摆在中山路 · 有人帮你看着，每天 0 点结账进钱包'); cart3D(); return true;}
  function onBizUpgrade(id) {const b = BZ[id], st = S.biz[id]; if (!st) return '先盘下这家店'; if (st.level >= b.levels.length) return '装修已经做满了';
    const u = b.levels[st.level], e = pay(u.p, `${BIZ_NAME[id]} · ${u.n}`); if (e) return e;
    st.level++; save(); emit(); toast(`${BIZ_NAME[id]} · ${u.n}`, `装修第 ${st.level} 档 · 每天营业额 +${u.income}%`); return true;}
  function onBizHire(id, k) {const b = BZ[id], st = S.biz[id], p = b && b.staff[k]; if (!st) return '先盘下这家店'; if (!p) return '没有这个岗位'; if (st.staff.includes(k)) return '已经在岗了';
    const e = pay(p.p, `${BIZ_NAME[id]} · 雇${p.n}`); if (e) return e;
    st.staff.push(k); save(); emit(); toast(`雇了${p.n}`, `${p.effect} · 日薪 ¥${p.wage}（每天结账时扣）`); return true;}
  const BIZ_NAME = {milktea: '奶茶店', bbq: '烤串摊', noodle: '沙茶面店', cart: '四果汤小摊'};
  // 小摊位盘下后在中山路真的摆一辆（my_cart.js），没盘下就不载入
  let cartOn = false; function cart3D() {if (cartOn || !S.biz.cart) return; cartOn = true; import('./my_cart.js?v=1012').then(m => m.makeMyCart(ctx)).catch(e => console.error('小摊位', e));}
  // 每天 0 点结账
  function settle() {const d = day(); let tot = 0; const lines = [];
    for (const id in S.biz) {const st = S.biz[id], b = BZ[id]; if (st.last == null) st.last = d; let n = 0;
      while (st.last < d && n < 7) {const t = dayCalc(id, st.last); tot += t.income; st.earned += t.income; n++;
        const good = hash(st.last * 9.7 + st.level) < Math.min(.95, .55 + .08 * st.level + .05 * st.staff.length), pool = (b.reviews || []).filter(r => !!r.good === good);
        if (pool.length) st.reviews.unshift(pool[Math.floor(hash(st.last * 4.3 + 1) * pool.length)]); if (hash(st.last * 2.9) < .5 && pool.length > 1) st.reviews.unshift(pool[Math.floor(hash(st.last * 6.1 + 2) * pool.length)]);
        st.reviews = st.reviews.slice(0, 8); st.last++;}
      st.last = d; if (n) lines.push(id);}
    if (tot > 0 && ctx.wallet) {ctx.wallet.add(tot, '我的店 · 结账'); toast(`我的店结账 +¥${tot}`, Object.keys(S.biz).map(id => BIZ_NAME[id]).join('、') + ' · 打开「我的店」看评价');}
    if (lines.length) {save(); emit();}}
  let bizT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {bizT -= dt || 0; if (bizT > 0) return; bizT = 3; if (Object.keys(S.biz).length) {settle(); if (ctx.stalls) cart3D();}});

  // 手机里的输入框（改店名）打字时，按键别冒到 window 上触发游戏快捷键（走路、换模式、跳）；回车 = 点「改店名」
  (function hookPhoneInput(n = 0) {const ph = document.getElementById('gphone'); if (!ph) {if (n < 60) setTimeout(() => hookPhoneInput(n + 1), 500); return;}
    ph.addEventListener('keydown', e => {const t = e.target; if (!t || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return; e.stopPropagation();
      if (e.key === 'Enter' && /^xl-bname-/.test(t.id)) {const b = ph.querySelector(`[data-xl="bname:${t.id.slice(9)}"]`); if (b) b.click();}});
    ph.addEventListener('keyup', e => {if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.stopPropagation();});})();
  const owned = () => S.own.map(u => ({id: u.id, placed: !!u.placed, home: u.home || null}));
  return ctx.life = Object.assign(ctx.life || {}, {owned, onBuy, deliver:(id,qty)=>!!ALL[id]&&onBuy({...ALL[id],qty},true), onPlace, onStow, biz, onBizBuy, onBizUpgrade, onBizHire, onBizRename, settle, items: () => ALL, state: () => JSON.parse(JSON.stringify(S))});
}
