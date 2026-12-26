import {fleetBoat,swell,cabinKey,walkCabin} from './sea_fleet.js?v=1012';
// ---------- 海上体验：游艇出海、海上摩托、帆船体验课、夜游小艇（玩法设计 2026-12-05，总策划第三期第 3 批 ⑦）----------
// 商品：shop_items.json 的 sea 4 项（价钱、游戏时长 mins 照它）。买票两种都行：
//   · 海上世界游艇码头（ctx.places.seaworld.marina）栈桥口按 F，选 1～4 直接买；
//   · 手机「网购」→ 海上体验下单 = 买一张券（life.js onBuy → addVoucher），到码头按 F 用券，不再扣钱。
// 坐的（游艇 09:00–18:00、夜游小艇 19:00–23:00）：沿航线开一圈，镜头坐在船上（鼠标可以转头，V 切船外跟拍）。
//   航线借邮轮 cruise_ride.js 鹭江夜游那条已经走通的海面航点：码头 → 鹭江 → 双子塔前海面 → 鼓浪屿南、西 → 回码头（夜游小艇只到双子塔前再原路回）。
//   景点 450 米内慢下来（16 米/秒）出一句介绍，景点之间加速（80 米/秒，玩具比例）。Esc 直接回码头。
// 开的（海上摩托 09:00–18:00、帆船体验课 09:00–17:00）：W / S 油门、A / D 转向；限定海域（码头外的一个圆），出界教练接管掉头；
//   摩托 90 秒、帆船 150 秒（帆船顺风快、顶风慢，屏幕上有风向箭头）。到时间自动开回码头。
// 模型：先用简单占位；用户 Tripo 的 veh_yacht / veh_jetski / veh_sailboat（生图建模导入到 assets/bld/）到了，把文件名加进 GLB_READY 就换上。
// 事件：sea_trip（id，成就按不同项目计数）。对外 ctx.sea = {busy(), state(), addVoucher(id, n)}
import {makeToy} from './toy.js?v=1012';
import {loadVeh} from './tripo_veh.js?v=1012';

export async function makeSeaFun(ctx) {
  const {THREE, scene} = ctx, PI = Math.PI, TAU = PI * 2;
  const DATA = await fetch('./data/content/shop_items.json?v=1012').then(r => r.json()).catch(() => null);
  const ITEMS = {}; for (const o of (DATA && DATA.sea) || []) ITEMS[o.id] = o;
  const ORDER = ['yacht_tour', 'jet_ski', 'sailing_lesson', 'night_boat'];
  const HOURS = {yacht_tour: [540, 1080], jet_ski: [540, 1080], sailing_lesson: [540, 1020], night_boat: [1140, 1380]};
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (err) {}};
  const clock = () => ctx.game && ctx.game.clock ? ctx.game.clock() : 0, mday = () => ((clock() % 1440) + 1440) % 1440;
  const hm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  const LS = 'xm.sea', S = (() => {try {return Object.assign({vouchers: {}, done: {}}, JSON.parse(localStorage.getItem(LS)) || {});} catch (e) {return {vouchers: {}, done: {}};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(S));} catch (e) {}};
  const MA = () => ctx.places && ctx.places.seaworld && ctx.places.seaworld.marina;
  const WATER = 0;

  // ---- 界面 ----
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '';
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  {const st = document.createElement('style'); st.textContent = 'body.xsea #bar,body.xsea #help,body.xsea #where,body.xsea #xent,body.xsea #qarrow,body.xsea .xprompt,body.xsea #gst,body.xsea #qtrack,body.xsea #rcard{opacity:0!important;pointer-events:none!important;transition:opacity .3s}'; document.head.appendChild(st);}
  const top = document.createElement('div');
  top.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;max-width:min(600px,86vw);padding:10px 20px;border-radius:16px;background:rgba(255,250,240,.94);font:bold 17px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.18);text-align:center;display:none;transition:opacity .4s';
  document.body.appendChild(top);
  let topT = 0;
  const say = (t, sub = '', sec = 6) => {if (!t) return; top.innerHTML = t + (sub ? `<div style="font:13px 'Microsoft YaHei',sans-serif;color:#8a6a50;margin-top:2px">${sub}</div>` : ''); top.style.display = 'block'; top.style.opacity = '1'; topT = sec;};
  const menu = document.createElement('div'); menu.className = 'panel';
  menu.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:12px 18px;border-radius:16px;background:rgba(255,250,240,.96);font:15px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.2);display:none;line-height:1.9';
  document.body.appendChild(menu);
  const hud = document.createElement('div');
  hud.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:30;padding:8px 16px;border-radius:14px;background:rgba(10,40,60,.72);color:#e8f6ff;font:bold 15px "Microsoft YaHei",sans-serif;display:none;text-align:center';
  document.body.appendChild(hud);

  // ---- 占位模型（船头 +z，原点在水线中间）----
  const GLB_READY = new Set(['veh_yacht', 'veh_jetski', 'veh_sailboat', 'veh_nightboat']);   // 生图建模 12-05：用户 Tripo 模型导入好了（assets/tripo/out/，船头 +Z、原点底面中心）
  const MC = {}; const M = (c, o = {}) => MC[c + JSON.stringify(o)] || (MC[c + JSON.stringify(o)] = (() => {const m = new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: .6}, o)); m.userData.toy = true; return m;})());
  const bx = (g, w, h, d, x, y, z, c, o) => {const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c, o)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;};
  function hull(g, L, W, H, c) {const sh = new THREE.Shape(); sh.moveTo(-W / 2, -L / 2); sh.lineTo(W / 2, -L / 2); sh.lineTo(W / 2, L * .2); sh.quadraticCurveTo(W / 2, L * .42, 0, L / 2); sh.quadraticCurveTo(-W / 2, L * .42, -W / 2, L * .2); sh.lineTo(-W / 2, -L / 2);
    const geo = new THREE.ExtrudeGeometry(sh, {depth: H, bevelEnabled: false}); geo.rotateX(-PI / 2); geo.translate(0, -H * .35, 0); const m = new THREE.Mesh(geo, M(c)); m.castShadow = true; g.add(m); return m;}
  // 生图建模 12-05：夜游小艇棚边一圈小灯泡（Tripo 模型里的灯泡是贴图，夜里不亮）——模型坐标里量的棚边：x ±1.62、z −4.65～2.75、棚边底 3.85；
  //   每 0.45 米一颗，暖黄 / 橙 / 浅蓝轮流（和摩天轮灯珠一样用 MeshBasicMaterial + InstancedMesh）；夜里（ctx.onTod night > 0.5）亮，白天藏
  let isNight = false; const BULBS = [];
  (ctx.onTod = ctx.onTod || []).push(t => {const on = (t.night || 0) > .5; if (on === isNight) return; isNight = on; for (const b of BULBS) b.visible = on;});
  function nightBulbs() {
    const pts = [], X = 1.62, Z0 = -4.65, Z1 = 2.75, Y = 3.74, step = .45;
    for (const [a, b] of [[[-X, Z0], [X, Z0]], [[X, Z0], [X, Z1]], [[X, Z1], [-X, Z1]], [[-X, Z1], [-X, Z0]]]) {const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (let i = 0; i < n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);}
    const mat = new THREE.MeshBasicMaterial({color: '#ffffff'}); mat.userData.noToy = true;
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 8, 6), mat, pts.length), m4 = new THREE.Matrix4(), COL = ['#ffd36a', '#ff9a4a', '#ffe9b0', '#7ad6ff'].map(c => new THREE.Color(c));
    pts.forEach(([x, z], i) => {im.setMatrixAt(i, m4.makeTranslation(x, Y - (i % 2) * .05, z)); im.setColorAt(i, COL[i % COL.length]);});
    im.frustumCulled = false; im.visible = isNight; BULBS.push(im); return im;
  }
  // 船模型只载一份（地编 2026-12-17）：走 tripo_veh.js 的缓存，和岸边停的同款船共用网格和贴图；材质这边另抄一份，改颜色改材质不影响别处的船。每次出海只是克隆一艘，回来不能释放共用的网格和贴图。?oldsea 退回每次重新载
  const SHIP = {}, oldSea = /[?&]oldsea\b/.test(location.search);
  function ship(nm) {
    if (oldSea) return ctx.GL.loadAsync(`../assets/tripo/out/${nm}.glb?v=1012`).then(gl => gl.scene);
    if (!SHIP[nm]) SHIP[nm] = loadVeh(ctx, nm).then(m => {const own = new Map(), mine = a => {if (!own.has(a)) {const b = a.clone(); delete b.userData.toy; delete b.userData.sand; own.set(a, b);} return own.get(a);};
      m.traverse(o => {if (o.isMesh) {o.receiveShadow = false; o.material = Array.isArray(o.material) ? o.material.map(mine) : mine(o.material);}}); return m;}).catch(e => {delete SHIP[nm]; throw e;});
    return SHIP[nm].then(m => m.clone(true));
  }
  function model(kind,rental=false) {
    if(!oldSea)return fleetBoat(ctx,kind,rental);
    const g = new THREE.Group(), nm = {yacht: 'veh_yacht', jet: 'veh_jetski', sail: 'veh_sailboat', night: 'veh_nightboat'}[kind];
    if (GLB_READY.has(nm) && ctx.GL) {const len = {yacht: 15, jet: 3.2, sail: 6, night: 12}[kind];   // 生图建模 12-05：夜游小艇照实物 12 米
      ship(nm).then(m => {if (g.userData.gone) return; const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3()); m.scale.setScalar(len / Math.max(sz.x, sz.z)); const b2 = new THREE.Box3().setFromObject(m), c = b2.getCenter(new THREE.Vector3()); m.position.set(-c.x, -b2.min.y - len * .04, -c.z); m.traverse(o => {if (o.isMesh) o.castShadow = true;}); g.clear(); g.add(m); if (kind === 'night') m.add(g.userData.bulbs = nightBulbs());}).catch(() => {});}
    if (kind === 'yacht' || kind === 'night') {const L = kind === 'yacht' ? 15 : 9, W = kind === 'yacht' ? 4.2 : 3;
      hull(g, L, W, 1.6, '#f4f4f2'); bx(g, W * .98, .12, L * .9, 0, 1.1, -L * .05, '#c9a47a');   // 甲板
      bx(g, W * .7, 1.4, L * .35, 0, 1.85, -L * .05, '#f4f4f2'); bx(g, W * .72, .5, L * .3, 0, 2.2, L * .02, '#2a5f86', {roughness: .2});   // 驾驶舱 + 窗
      bx(g, W + .05, .14, L * .7, 0, .5, 0, kind === 'night' ? '#d63b2f' : '#1f6fb2');
      if (kind === 'night') for (let i = 0; i < 10; i++) {const b = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({color: ['#ffd36a', '#ff7a5a', '#7ad6ff'][i % 3]})); b.position.set((i % 2 ? 1 : -1) * W * .36, 2.65, -L * .22 + Math.floor(i / 2) * L * .07); g.add(b);}}   // 彩灯挂在驾驶舱顶两边（在船头座位后面，不挡镜头）
    else if (kind === 'jet') {hull(g, 3.2, 1.1, .8, '#f4f4f2'); bx(g, .5, .25, 1.2, 0, .55, -.3, '#1f6fb2'); bx(g, .7, .08, .12, 0, .95, .45, '#2b2d31');}
    else {hull(g, 6, 2.2, 1, '#f4f4f2'); bx(g, 2.1, .08, 5, 0, .66, -.2, '#c9a47a'); const mast = bx(g, .12, 7, .12, 0, 4.1, .6, '#d8d8d4');
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 6.2); sh.lineTo(-2.8, 0); sh.lineTo(0, 0); const sail = new THREE.Mesh(new THREE.ShapeGeometry(sh), M('#fbfaf6', {side: THREE.DoubleSide})); sail.rotation.y = PI / 2; sail.position.set(0, .9, .6); sail.name = 'sail'; g.add(sail);}
    g.userData.noFarCull = true; return g;
  }

  // ---- 航线（世界坐标，x 东 z 南）：邮轮「鹭江夜游」那条走通的海面航点 ----
  const B = [[-2380, -4500], [-2520, -3300], [-2530, -2400], [-2380, -1700], [-2060, -1100], [-1800, -650], [-1650, -250], [-1450, 250], [-1100, 650], [-1250, 950], [-1800, 850], [-2400, 700], [-3000, 650], [-3600, 450], [-3880, -200], [-3880, -900], [-3700, -1600], [-3000, -2200], [-2650, -3000], [-2480, -3800], [-2380, -4500]];
  // 触发点放在航线上离景点最近的地方（450 米内慢下来、出一句）
  const SIGHTS = {haicang: [[-2200, -5150], '海沧大桥', '回头看，海沧大桥横在海上'], lujiang: [[-2200, -1400], '鹭江', '左手边是鹭江道，一排老骑楼和新高楼挨着'], twin: [[-1150, 600], '双子塔', '正前方两栋并排的高楼就是双子塔，晚上会亮灯'],
    shuzhuang: [[-2150, 560], '菽庄花园', '右手边海边那段弯弯的桥是菽庄花园的四十四桥'], gly: [[-3000, 650], '鼓浪屿', '鼓浪屿到了，红屋顶藏在绿树里，日光岩在最高处']};
  function tourPath(kind, start) {
    const out = [[start.x, start.z], [start.x + Math.sin(start.yaw) * 60, start.z + Math.cos(start.yaw) * 60]];
    if (kind === 'night') {const a = B.slice(0, 10); out.push(...a, ...a.slice().reverse());} else out.push(...B);
    out.push([start.x + Math.sin(start.yaw) * 60, start.z + Math.cos(start.yaw) * 60], [start.x, start.z]);
    const pts = out.map(([x, z]) => new THREE.Vector3(x, WATER, z)), curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', .5); curve.arcLengthDivisions = 3000;
    return {curve, L: curve.getLength(), sights: kind === 'night' ? ['lujiang', 'twin'] : ['haicang', 'lujiang', 'twin', 'shuzhuang', 'gly']};
  }

  // ---- 进行中 ----
  let R = null;   // {id, kind, boat, phase, ...}
  const busy = () => !!R;
  function berth() {const A=MA();if(!A?.berths?.length)return null;
    let mx = 0, mz = 0; for (const q of A.berths) {mx += q.x; mz += q.z;} mx /= A.berths.length; mz /= A.berths.length;   // 外海方向：栈桥口 → 泊位中心（栈桥垂直海岸伸出去）
    const yaw=Math.atan2(mx-A.pier.x,mz-A.pier.z);
    return {x:A.pier.x+58*Math.sin(yaw),z:A.pier.z+58*Math.cos(yaw),yaw,pier:A.pier};}
  function start(id) {
    const it = ITEMS[id], kind = {yacht_tour: 'yacht', jet_ski: 'jet', sailing_lesson: 'sail', night_boat: 'night'}[id], b0 = berth(kind), A = MA(); if (!it || !b0) return;
    const boat = model(kind); boat.position.set(b0.x, WATER, b0.z); boat.rotation.y = b0.yaw; scene.add(boat);
    if (kind === 'jet' || kind === 'sail') {try {const T = makeToy(THREE), look = Object.assign({}, ctx.wear && ctx.wear.look ? ctx.wear.look() : {}, {sit: true, hat: null, helmet: kind === 'jet' ? '#f5c518' : null});   // 船外视角看得见自己坐在上面
      const av = T.chibi(look); av.position.set(0, kind === 'jet' ? .6 : .7, kind === 'jet' ? -.35 : -1.8); const A = av.userData.arms; if (A) for (const a of A) a.rotation.x = -1.1; av.traverse(o => {if (o.isMesh) o.castShadow = true;}); boat.add(av); boat.userData.rider = av;} catch (e) {}}
    R = {id, kind, boat, yaw: b0.yaw, x: b0.x, z: b0.z, v: 0, t: 0, view: 'seat', offY: 0, offP: 0, lastY: null, lastP: null, seen: {}, start: b0, t0: clock()};
    if (kind === 'yacht' || kind === 'night') {R.path = tourPath(kind, b0); R.s = 0;}
    else {R.center = [b0.pier.x + Math.sin(b0.yaw) * 230, b0.pier.z + Math.cos(b0.yaw) * 230]; R.rad = kind === 'jet' ? 180 : 190; R.left = kind === 'jet' ? 90 : 150; R.wind = b0.yaw + PI * .6;}
    (ctx.onWalk = ctx.onWalk || []).push(hold); addEventListener('keydown', key, true); addEventListener('keyup', keyUp, true); document.body.classList.add('xsea');
    say(`${it.n} · 出发`, kind === 'jet' ? 'W/S 油门 · A/D 转向 · 别出了浮标圈 · Esc 回码头' : kind === 'sail' ? 'W/S 收帆放帆 · A/D 转舵 · 顺风跑得快 · Esc 回码头' : '鼠标转头看风景 · V 切船外视角 · Esc 直接回码头', 7);
  }
  const keys = {};
  const key = e => {if (!R||cabinKey(e,R,keys)) return; if (e.code === 'Escape') {e.stopImmediatePropagation(); e.preventDefault(); finish(true); return;}
    if (e.code === 'KeyV') {e.stopImmediatePropagation(); e.preventDefault(); R.view = R.view === 'seat' ? 'out' : 'seat'; R.offY = R.offP = 0; R.lastY = null; return;}
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyF', 'KeyE', 'ShiftLeft'].includes(e.code)) {keys[e.code] = true; e.stopImmediatePropagation(); e.preventDefault();}};
  const keyUp = e => {keys[e.code] = false;};
  const seatLocal = {yacht: [0, 2.7, 4.6], night: [-1.2, 2.45, -.1], jet: [0, 1.7, -.6], sail: [0, 1.7, -1.8]}, outLocal = {yacht: [0, 9, -26], night: [0, 8, -22], jet: [0, 3.2, -8], sail: [0, 5, -13]};
  // 生图建模 12-05：夜游小艇换成 12 米 Tripo 模型后实测——甲板 1.22 米、两侧一排排座垫 1.62～1.78 米、顶棚 3.7～3.9 米；坐在左边座位上（眼高 2.45），两侧敞开看得到两岸
  const v3 = new THREE.Vector3();
  // 镜头（玩法设计 12-06 修「开船太抖」，和 myboat.js 一样）：船先在 onWalk 里动（sim），再摆镜头；镜头只用船位 + 平滑过的船头朝向，不跟浪起伏、不跟侧倾
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  function hold(Pp, dt) {if (!R) return; sim(dt); simmed = true; if (!R) return; const b = R.boat; if (b.userData.rider) b.userData.rider.visible = R.view === 'out';   // 坐着看时小人在镜头位置上，藏掉
    dt = Math.min(dt || 0, .1); if (R.cy == null) R.cy = R.yaw; R.cy += wrapA(R.yaw - R.cy) * Math.min(1, dt * (R.view === 'seat' ? 14 : 4));
    if (R.lastY == null) {R.lastY = Pp.yaw; R.lastP = Pp.pitch;}
    R.offY += Pp.yaw - R.lastY; R.offP += Pp.pitch - R.lastP; R.offP = Math.max(-1, Math.min(1, R.offP));
    if(R.view==='cabin'){walkCabin(R,keys,Pp,dt);return;}
    const L = (R.view === 'seat' ? seatLocal : outLocal)[R.kind], c = Math.cos(R.cy), sn = Math.sin(R.cy);
    Pp.x = R.x + L[0] * c + L[2] * sn; Pp.z = R.z - L[0] * sn + L[2] * c; Pp.y = WATER + L[1] + (R.bob || 0) * .15 - 1.62; Pp.yaw = R.cy + R.offY; Pp.pitch = (R.view === 'out' ? -.18 : -.05) + R.offP; R.lastY = Pp.yaw; R.lastP = Pp.pitch;}
  function finish(early) {const r = R; if (!r) return; R = null;
    ctx.onWalk = (ctx.onWalk || []).filter(h => h !== hold); removeEventListener('keydown', key, true); removeEventListener('keyup', keyUp, true); for (const k in keys) keys[k] = false;
    document.body.classList.remove('xsea'); hud.style.display = 'none'; scene.remove(r.boat);
    r.boat.userData.gone = true; const im = r.boat.userData.bulbs; if (im) {BULBS.splice(BULBS.indexOf(im), 1); im.geometry.dispose(); im.material.dispose(); im.dispose();}   // 彩灯串是这一趟自己的，回来就放掉
    const A = MA(), P = ctx.__P; if (A && P) {P.x = A.pier.x; P.z = A.pier.z; P.y = A.pier.y; P.yaw = A.pier.yaw; P.pitch = 0;}
    const it = ITEMS[r.id]; const used = Math.round((clock() - r.t0)); if (ctx.game && ctx.game.advance && it && it.mins > used) ctx.game.advance(it.mins - used);   // 游戏时间补到这一项的时长
    if (!early) {S.done[r.id] = (S.done[r.id] || 0) + 1; save(); emit('sea_trip', r.id);}   // 提前回来的不算玩过（成就）
    say(early ? '提前回码头了' : `${it ? it.n : ''} · 回到码头`, early ? '票不退 · 下回再来' : `玩过 ${Object.keys(S.done).length} / 4 项海上体验`);}

  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt || 0, .1);
    if (topT > 0) {topT -= dt; if (topT <= .4) top.style.opacity = '0'; if (topT <= 0) top.style.display = 'none';}
    if (!simmed) sim(dt); simmed = false;
  });
  let simmed = false;   // 这一帧 hold 里已经动过船了，onFrame 就不再动
  function sim(dt) {dt = Math.min(dt || 0, .1);
    if (!R) return;
    R.t += dt; const b = R.boat;
    if (R.path) {   // 坐的：沿航线
      const p0 = R.path.curve.getPointAt(Math.min(1, R.s / R.path.L));
      let near = null; for (const k of R.path.sights) {const [[x, z]] = SIGHTS[k]; if (Math.hypot(x - p0.x, z - p0.z) < 450) near = k;}
      const vt = near ? 16 : (R.s < 150 || R.path.L - R.s < 150 ? 8 : 80); R.v += Math.max(-25 * dt, Math.min(18 * dt, vt - R.v)); R.s += R.v * dt;
      const u = Math.min(1, R.s / R.path.L), p = R.path.curve.getPointAt(u), t = R.path.curve.getTangentAt(u); R.x = p.x; R.z = p.z; R.yaw = Math.atan2(t.x, t.z);
      if (near && !R.seen[near]) {R.seen[near] = true; const sg = SIGHTS[near]; say(sg[2], sg[1], 7);}
      if (u >= 1) {finish(false); return;}
      hud.style.display = 'block'; hud.textContent = `${ITEMS[R.id].n} · ${Math.round(u * 100)}% · ${near ? '慢慢开，看' + SIGHTS[near][1] : '加速去下一处'}`;
    } else {   // 开的：油门、转向、限定海域
      const sail = R.kind === 'sail', thr = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), st = (keys.KeyA || keys.ArrowLeft ? 1 : 0) - (keys.KeyD || keys.ArrowRight ? 1 : 0);
      const vmax = sail ? 4 + 5 * Math.max(0, Math.cos(R.yaw - R.wind)) : 19;   // 帆船：顺风（船头和风向一致）最快 9 米/秒，横风 4，顶风只能慢慢漂
      R.v += (thr > 0 ? (sail ? 1.2 : 6) : thr < 0 ? -4 : -1.2) * dt; R.v = Math.max(0, Math.min(vmax, R.v));
      let turn = st * (sail ? .5 : 1.1) * Math.min(1, .3 + R.v / 6);
      const dx = R.x - R.center[0], dz = R.z - R.center[1], d = Math.hypot(dx, dz);
      if (d > R.rad) {const back = Math.atan2(-dx, -dz); let e = back - R.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); turn = Math.sign(e) * 1.2; if (!R.outSaid) {R.outSaid = true; say('出界了', '教练帮你把船头掉回来', 3);}} else if (d < R.rad - 30) R.outSaid = false;
      R.yaw += turn * dt; R.x += Math.sin(R.yaw) * R.v * dt; R.z += Math.cos(R.yaw) * R.v * dt;
      R.left -= dt; if (R.left <= 0) {if (!R.home) {R.home = true; say('时间到，开回码头', '教练接手', 4);} R.left = 0;}
      if (R.home) {const tx = R.start.x - R.x, tz = R.start.z - R.z, td = Math.hypot(tx, tz); if (td < 6) {finish(false); return;} let e = Math.atan2(tx, tz) - R.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); R.yaw += Math.sign(e) * Math.min(Math.abs(e), 1.2 * dt); R.v = Math.min(10, td / 4 + 2);}
      const sl = b.getObjectByName('sail'); if (sl) sl.rotation.y = PI / 2 + Math.max(-1, Math.min(1, Math.sin(R.wind - R.yaw))) * .6;
      const arrow = ['↓', '↙', '←', '↖', '↑', '↗', '→', '↘'][Math.round((((R.wind - R.yaw) % TAU) + TAU) % TAU / (TAU / 8)) % 8];
      hud.style.display = 'block'; hud.textContent = `${ITEMS[R.id].n} · ${Math.round(R.v * 3.6)} km/h · ${R.home ? '回码头' : '还有 ' + Math.ceil(R.left) + ' 秒'}${sail ? ' · 风从 ' + arrow + ' 吹来' : ''}`;
    }
    const bob = Math.sin(R.t * 1.7) * (R.kind === 'yacht' ? .06 : .12), roll = Math.sin(R.t * 1.3) * (R.kind === 'jet' ? .05 : .03);
    R.bob = bob; b.position.set(R.x, WATER + bob, R.z); b.rotation.set(R.kind === 'jet' ? -Math.min(.12, R.v / 160) : 0, R.yaw, roll, 'YXZ');
    swell(R,hud);
  }

  // ---- 码头买票 ----
  let menuOn = false;
  function openMenu() {const m = mday();
    menu.innerHTML = '<b>🛥️ 海上世界游艇码头</b><br>' + ORDER.map((id, i) => {const it = ITEMS[id], [a, z] = HOURS[id], open = m >= a && m < z, v = S.vouchers[id] || 0;
      return `<kbd>${i + 1}</kbd> ${it.n} · ${v ? `有券 ${v} 张` : '¥' + it.p}${open ? '' : `（${hm(a)}–${hm(z)}）`}`;}).join('<br>') + '<br><kbd>5</kbd> 租船 · 买船 · 开自己的船（自己开，鹭江、鼓浪屿随便去）<br><small>数字键选 · Esc 关 · 手机网购里买的券在这儿用</small>';
    menu.style.display = 'block'; menuOn = true; if (window.xmUI && xmUI.hold) xmUI.hold('sea');}
  function closeMenu() {menu.style.display = 'none'; menuOn = false; if (window.xmUI && xmUI.release) xmUI.release('sea');}
  function buy(i) {const id = ORDER[i], it = ITEMS[id]; if (!it) return; const m = mday(), [a, z] = HOURS[id];
    if (m < a || m >= z) {toast(`${it.n}现在不开`, `${hm(a)}–${hm(z)}`); return;}
    {const w = ctx.weather && ctx.weather.closed && ctx.weather.closed('sea'); if (w) {toast(`${it.n}暂停`, w); return;}}   // 地编 天气：暴雨停业
    closeMenu();
    if (S.vouchers[id] > 0) {S.vouchers[id]--; save(); toast('用了一张券', it.n);}
    else {const W = ctx.wallet; if (!W || !W.spend(it.p, `海上体验 · ${it.n}`)) {toast('钱不够', `${it.n} ¥${it.p}，手里只有 ¥${W ? W.money : 0}`); return;}}
    start(id);}
  addEventListener('keydown', e => {if (!menuOn) return; const m = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if (m && m[1] === '5') {e.stopImmediatePropagation(); e.preventDefault(); closeMenu(); if (ctx.myboat) ctx.myboat.open(); return;}   // 租船、买船（myboat.js）
    if (m) {e.stopImmediatePropagation(); e.preventDefault(); buy(+m[1] - 1);} else if (e.code === 'Escape' || e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); closeMenu();}}, true);
  let nearPier = false;
  (ctx.fTake = ctx.fTake || []).push(() => nearPier && !R && !menuOn);   // 站在栈桥提示圈里：F 先给海上体验，别先上车（garage.js 会问）
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || R || menuOn || !nearPier || !(ctx.getMode && ctx.getMode() === 'walk')) return; e.stopImmediatePropagation(); e.preventDefault(); show(); openMenu();}, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {look -= dt || 0; if (look > 0) return; look = .25;
    const A = MA(), P = ctx.__P; nearPier = false; if (R || menuOn || !A || !P || !(ctx.getMode && ctx.getMode() === 'walk')) {if (!R && !menuOn) show(); return;}
    if (Math.hypot(P.x - A.pier.x, P.z - A.pier.z) < 3 && Math.abs(P.y - A.pier.y) < 2) {nearPier = true; const v = Object.values(S.vouchers).reduce((a, n) => a + n, 0); show('海上体验 · 买票上船', v ? `有 ${v} 张券 · 游艇、海上摩托、帆船、夜游小艇` : '游艇 ¥680 · 海上摩托 ¥260 · 帆船课 ¥480 · 夜游小艇 ¥200');}
    else show();});
  setTimeout(() => {const A = MA(); if (A && ctx.spots && !ctx.spots.some(s => s.name === '海上世界 · 游艇码头')) ctx.spots.push({name: '海上世界 · 游艇码头', sub: '海上体验：游艇、海上摩托、帆船、夜游小艇', x: A.pier.x, z: A.pier.z, yaw: A.pier.yaw});}, 5000);
  const addVoucher = (id, n = 1) => {if (!ITEMS[id]) return false; S.vouchers[id] = (S.vouchers[id] || 0) + n; save(); return true;};
  import('./boats.js?v=1012').then(m => m.makeBoats(ctx)).catch(e => console.error('风景船', e));   // 生图建模 12-05：码头外、鹭江边的渔船和码头里停的游艇
  return ctx.sea = {busy, addVoucher, state: () => JSON.parse(JSON.stringify(S)), start, model, berth, MA, seatLocal, outLocal};   // model / berth 给 myboat.js（租船、买船）用
}
