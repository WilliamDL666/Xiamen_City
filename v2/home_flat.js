// ---------- 通用公寓室内（生图建模 · 房地产一期，2026-12-10）----------
// 一套房 = 一份数据：房间矩形、墙（带门洞、窗洞）、家具、交互点。莲坂两房、上城三房、湖畔四房都用它。
// 户型坐标 (u, v)：u 往右、v 往里（米），地板 y = 0。世界坐标：x = O.x + u·cos a − v·sin a，z = O.z − u·sin a − v·cos a
//   （a = 0 时 u 朝东、v 朝北）。three 里整组 rotation.y = a，组内坐标是 (u, y, −v)。
// 碰撞、地面：ctx.blockers / ctx.surfaces / ctx.freeZones；室内判断：ctx.homeFlats[id] = {name, inside(P)}（homes.js、indoor.js 用）
// 家具全用「按材质合批」的盒子、圆柱（InstancedMesh），一套房几十次绘制
// 交互（按 F）：床睡觉、灶台做饭（煮面 / 家常菜小游戏 homecook.js）、电视（media.js）、洗澡、冰箱（grocery.js）、泡茶、洗衣机……
//   没买的是样板间：能参观、开电视，睡觉做饭洗澡这些提示「买下后可用」
import {sharedUI} from './mall_act.js?v=683';
import {makePlayer, filmList} from './media.js?v=683';

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const DIRS = {N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0]};

export function makeFlat(ctx, S) {
  const {THREE: T, scene} = ctx;
  const O = S.O, ca = Math.cos(O.a), sa = Math.sin(O.a), Y = O.y, H = S.H || 2.8;
  const L2W = (u, v) => [O.x + u * ca - v * sa, O.z - u * sa - v * ca];
  const W2L = (x, z) => {const dx = x - O.x, dz = z - O.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  const g = new T.Group(); g.position.set(O.x, Y, O.z); g.rotation.y = O.a; g.visible = false; g.name = 'home_' + S.id; scene.add(g);
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 材质 ----
  const MC = new Map();
  const M = (c, o = {}) => {const k = c + JSON.stringify(o); let m = MC.get(k); if (m) return m;
    m = new T.MeshStandardMaterial({color: c, roughness: o.r ?? .75, metalness: o.m ?? 0, emissive: o.e || '#000000', emissiveIntensity: o.ei ?? 0, transparent: !!o.op, opacity: o.op ?? 1, depthWrite: !o.op, side: o.ds ? T.DoubleSide : T.FrontSide});
    m.userData.toy = true; MC.set(k, m); return m;};
  const tex = (w, h, draw, rep = [1, 1]) => {const [c, q] = ctx.cv(w, h); draw(q, w, h); const t = ctx.ctex(c, true); t.repeat.set(rep[0], rep[1]); return t;};
  const TM = (t, o = {}) => {const m = new T.MeshStandardMaterial({map: t, roughness: o.r ?? .7, metalness: o.m ?? 0, side: o.ds ? T.DoubleSide : T.FrontSide}); m.userData.toy = true; return m;};
  // 地面：瓷砖（size 米一块）、小地砖、水磨石、木地板
  const FLOOR = {
    tile: (c1 = '#e6dccb', c2 = '#cfc4b0', size = .6) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) {q.fillStyle = `rgba(120,100,70,${Math.random() * .05})`; q.fillRect(Math.random() * w, Math.random() * h, 3, 3);} q.strokeStyle = c2; q.lineWidth = 4; q.strokeRect(0, 0, w, h);}}),
    stile: (c1 = '#e9ebe8', c2 = '#b9bdbb', size = .3) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) {q.fillStyle = `rgba(90,90,90,${Math.random() * .06})`; q.fillRect(Math.random() * w, Math.random() * h, 2, 2);} q.strokeStyle = c2; q.lineWidth = 6; q.strokeRect(0, 0, w, h);}}),
    terr: (c1 = '#cfcbc2', size = 1.2) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h); const C = ['#8f8a80', '#f2efe8', '#6d6a64', '#b9a990', '#a7b3ad']; for (let i = 0; i < 2200; i++) {q.fillStyle = C[i % C.length]; const r = 1 + Math.random() * 3.5; q.beginPath(); q.arc(Math.random() * w, Math.random() * h, r, 0, 6.283); q.fill();}}}),
    wood: (c1 = '#b98b5e', c2 = '#8a6040', size = 1.2) => ({size, draw: (q, w, h) => {const n = 8; for (let i = 0; i < n; i++) {q.fillStyle = i % 2 ? c1 : c2; q.globalAlpha = 1; q.fillRect(0, i * h / n, w, h / n); q.globalAlpha = .18; for (let k = 0; k < 14; k++) {q.fillStyle = '#5a3a20'; q.fillRect(Math.random() * w, i * h / n + Math.random() * h / n, 40 + Math.random() * 80, 1.5);} q.globalAlpha = 1; q.fillStyle = 'rgba(40,25,10,.5)'; q.fillRect(0, i * h / n, w, 2); q.fillRect(((i * 37) % 10) / 10 * w, i * h / n, 2, h / n);}}}),
    stone: (c1 = '#e4e0d8', c2 = '#c9c3b8', size = 1.2) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h); q.globalAlpha = .25; for (let i = 0; i < 40; i++) {q.strokeStyle = i % 2 ? '#a8a092' : '#ffffff'; q.lineWidth = 1 + Math.random() * 2; q.beginPath(); let x = Math.random() * w, y = Math.random() * h; q.moveTo(x, y); for (let k = 0; k < 5; k++) {x += (Math.random() - .3) * 60; y += (Math.random() - .5) * 30; q.lineTo(x, y);} q.stroke();} q.globalAlpha = 1; q.strokeStyle = c2; q.lineWidth = 2; q.strokeRect(0, 0, w, h);}}),
  };
  const floorMat = new Map();
  const floorOf = (k, a = []) => {const key = k + a.join(); let f = floorMat.get(key); if (!f) {const d = FLOOR[k](...a); f = {size: d.size, t: tex(256, 256, d.draw)}; floorMat.set(key, f);} return f;};

  // 墙：一张竖向贴图（下面墙裙、上面白漆），uv 用米，repeat.y = 1/H；外墙面单独一张（瓷砖 / 涂料）
  const st = S.style || {};
  const wallT = tex(4, 256, (q, w, h) => {q.fillStyle = st.paint || '#f2efe8'; q.fillRect(0, 0, w, h); if (st.skirt) {const k = h * (1 - (st.skirtH || 1.05) / H); q.fillStyle = st.skirt; q.fillRect(0, k, w, h - k); q.fillStyle = 'rgba(0,0,0,.25)'; q.fillRect(0, k - 2, w, 3);} if (st.base) {q.fillStyle = st.base; q.fillRect(0, h - h * .1 / H, w, h);}}, [1, 1 / H]);
  wallT.wrapS = T.RepeatWrapping; const wallM = TM(wallT, {r: .85});
  const outM = st.outer ? TM(st.outer(), {r: .8}) : wallM;

  // ---- 合批：盒子、圆柱、球 ----
  const BAT = new Map(), unit = {box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(.5, 12, 8)}, cylG = n => unit['c' + n] || (unit['c' + n] = new T.CylinderGeometry(.5, .5, 1, n));
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();
  const push = (geo, mat, x, y, z, sx, sy, sz, ry = 0) => {const k = geo.uuid + mat.uuid; let b = BAT.get(k); if (!b) BAT.set(k, b = {geo, mat, m: []}); q4.setFromAxisAngle(v3.set(0, 1, 0), ry); m4.compose(v3.set(x, y, z), q4, s3.set(sx, sy, sz)); b.m.push(m4.clone());};
  const mat = c => typeof c === 'string' ? M(c) : c;
  const B = (u0, u1, y0, y1, v0, v1, c) => push(unit.box, mat(c), (u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2, Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(v1 - v0));
  const Cy = (u, v, r, y0, y1, c, n = 12) => push(cylG(n), mat(c), u, (y0 + y1) / 2, -v, r * 2, y1 - y0, r * 2);
  const Sp = (u, y, v, r, c, sy = 1) => push(unit.sph, mat(c), u, y, -v, r * 2, r * 2 * sy, r * 2);
  const one = (geo, m, u, y, v, ry = 0) => {const o = new T.Mesh(geo, m); o.position.set(u, y, -v); o.rotation.y = ry; g.add(o); return o;};

  // ---- 走得到的地方、碰撞块、交互点 ----
  const WALK = [], SOLID = [], IA = [];
  const addWalk = (u0, v0, u1, v1) => WALK.push([Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1)]);
  const addSolid = (u0, v0, u1, v1, y0 = 0, y1 = H) => SOLID.push([Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1), y0, y1]);
  const inR = (r, u, v) => u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3];
  const walkable = (u, v) => WALK.some(r => inR(r, u, v));

  // 家具局部坐标：x 往右、z 往前（家具正面朝的方向），原点 = 靠墙那条边的中点
  function fr(u, v, dir = 'N') {const [fu, fv] = DIRS[dir], ru = fv, rv = -fu;
    const p = (x, z) => [u + x * ru + z * fu, v + x * rv + z * fv];
    const rect = (x0, x1, z0, z1) => {const [a, b] = p(x0, z0), [c, d] = p(x1, z1); return [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];};
    return {p, dir,
      B: (x0, x1, y0, y1, z0, z1, c) => {const [a, b, cc, d] = rect(x0, x1, z0, z1); B(a, b, y0, y1, cc, d, c);},
      C: (x, z, r, y0, y1, c, n) => {const [a, b] = p(x, z); Cy(a, b, r, y0, y1, c, n);},
      S: (x, y, z, r, c, sy) => {const [a, b] = p(x, z); Sp(a, y, b, r, c, sy);},
      solid: (x0, x1, z0, z1, y1 = H) => {const [a, b, cc, d] = rect(x0, x1, z0, z1); addSolid(a, cc, b, d, 0, y1);},
      ry: Math.atan2(fu, fv)};}

  // ---- 地板、天花 ----
  function floor(u0, v0, u1, v1, kind, args = [], y = 0) {const F = floorOf(kind, args), w = Math.abs(u1 - u0), d = Math.abs(v1 - v0), t = F.t.clone(); t.needsUpdate = true; t.repeat.set(w / F.size, d / F.size);
    const o = one(new T.PlaneGeometry(w, d), TM(t, {r: kind === 'wood' ? .55 : kind === 'stone' ? .3 : .5}), (u0 + u1) / 2, y + .002, (v0 + v1) / 2); o.rotation.x = -Math.PI / 2; o.receiveShadow = true;}
  function ceiling(u0, v0, u1, v1, c = '#f4f2ec', y = H) {const o = one(new T.PlaneGeometry(Math.abs(u1 - u0), Math.abs(v1 - v0)), M(c, {r: .95}), (u0 + u1) / 2, y, (v0 + v1) / 2); o.rotation.x = Math.PI / 2;}

  // ---- 墙：[u0, v0, u1, v1] 一条直线段（横的或竖的），ops = [[a, b, y0, y1, 类型, 门扇方向]]：门洞 'door'、窗 'win'、带防盗网的窗 'bar'、磨砂窗 'frost'
  //   o.out = 'S' | 'N' | 'E' | 'W'：这面墙朝外的那一侧（外墙面贴外立面材质，防盗网装在外面）；o.t 墙厚
  function wall(u0, v0, u1, v1, ops = [], o = {}) {
    const alongU = Math.abs(v1 - v0) < 1e-6, t = o.t ?? .1, HH = o.h ?? H, OM = o.outer || outM, a0 = alongU ? Math.min(u0, u1) : Math.min(v0, v1), a1 = alongU ? Math.max(u0, u1) : Math.max(v0, v1), c = alongU ? v0 : u0;
    const outIdx = {S: 4, N: 5, W: 1, E: 0}[o.out], outSign = o.out === 'S' || o.out === 'W' ? -1 : 1;
    const piece = (p0, p1, y0, y1) => {if (p1 - p0 < .005 || y1 - y0 < .005) return; const len = p1 - p0, h = y1 - y0, pm = (p0 + p1) / 2, ym = (y0 + y1) / 2;
      const geo = alongU ? new T.BoxGeometry(len, h, t) : new T.BoxGeometry(t, h, len);
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
      for (let i = 0; i < P.count; i++) {if (Math.abs(N.getY(i)) > .5) continue; const along = alongU ? P.getX(i) + pm : -(P.getZ(i)) + pm; U.setXY(i, along, P.getY(i) + ym);}
      const mesh = new T.Mesh(geo, outIdx !== undefined && OM !== wallM ? [0, 1, 2, 3, 4, 5].map(k => k === outIdx ? OM : wallM) : wallM);
      if (alongU) mesh.position.set(pm, ym, -c); else mesh.position.set(c, ym, -pm); g.add(mesh); mesh.receiveShadow = true;
      if (y0 < 1.2) {if (alongU) addSolid(p0, c - t / 2, p1, c + t / 2, y0, y1); else addSolid(c - t / 2, p0, c + t / 2, p1, y0, y1);}};
    let a = a0;
    for (const op of [...ops].sort((x, y) => x[0] - y[0])) {const [b0, b1, y0, y1, kind, swing] = op; piece(a, b0, 0, HH); piece(b0, b1, 0, y0); piece(b0, b1, y1, HH); a = b1;
      if (kind === 'door' && swing) {const w = b1 - b0, hinge = swing > 0 ? b0 : b1, d = Math.sign(swing);   // 门扇：开着贴在墙边（往户型 v / u 正向 d 开）
        if (alongU) B(hinge + (swing > 0 ? .02 : -.06), hinge + (swing > 0 ? .06 : -.02), .01, y1 - .02, c + d * .05, c + d * (w + .03), st.door || '#9a6b45');
        else B(c + d * .05, c + d * (w + .03), .01, y1 - .02, hinge + (swing > 0 ? .02 : -.06), hinge + (swing > 0 ? .06 : -.02), st.door || '#9a6b45');}
      if (kind === 'win' || kind === 'bar' || kind === 'frost') win(alongU, c, b0, b1, y0, y1, kind, outSign, t);}
    piece(a, a1, 0, HH);
  }
  const glassM = M('#bcd6e4', {op: .22, r: .05, m: .1}), frostM = M('#e8eef0', {op: .75, r: .4});
  function win(alongU, c, b0, b1, y0, y1, kind, outSign, t) {
    const fc = st.frame || '#c4c9c6', w = .045, R = (p0, p1, q0, q1, cy0, cy1, col) => alongU ? B(p0, p1, cy0, cy1, q0, q1, col) : B(q0, q1, cy0, cy1, p0, p1, col);
    R(b0, b1, c - .006, c + .006, y0, y1, kind === 'frost' ? frostM : glassM);
    R(b0, b1, c - .03, c + .03, y0, y0 + w, fc); R(b0, b1, c - .03, c + .03, y1 - w, y1, fc); R(b0, b0 + w, c - .03, c + .03, y0, y1, fc); R(b1 - w, b1, c - .03, c + .03, y0, y1, fc);
    if (b1 - b0 > 1.1) {const m = (b0 + b1) / 2; R(m - w / 2, m + w / 2, c - .03, c + .03, y0, y1, fc);}
    R(b0 - .04, b1 + .04, c - t / 2 - .02, c + t / 2 + .02, y0 - .05, y0, st.sill || '#d8d4ca');   // 窗台
    if (kind === 'bar') {const bc = st.bar || '#7d8582', o0 = c + outSign * (t / 2), o1 = c + outSign * (t / 2 + .3), lo = Math.min(o0, o1), hi = Math.max(o0, o1), ya = y0 - .15, yb = y1 + .12;   // 老式防盗网：外挑 30 厘米的铁笼
      for (let p = b0 - .08; p <= b1 + .081; p += .12) R(p - .009, p + .009, o1 - .009, o1 + .009, ya, yb, bc);
      for (const yy of [ya, (ya + yb) / 2, yb]) {R(b0 - .1, b1 + .1, o1 - .012, o1 + .012, yy - .012, yy + .012, bc); R(b0 - .1, b0 - .08, lo, hi, yy - .012, yy + .012, bc); R(b1 + .08, b1 + .1, lo, hi, yy - .012, yy + .012, bc);}
      R(b0 - .1, b1 + .1, lo, hi, ya - .015, ya, bc); R(b0 - .1, b1 + .1, lo, hi, yb, yb + .02, bc);}
  }
  // 墙面贴砖（厨房、卫生间）：贴在墙的 side 一侧，薄薄一层
  const tileT = st.wallTile ? tex(128, 128, (q, w, h) => {q.fillStyle = st.wallTile; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(120,120,120,.45)'; q.lineWidth = 4; q.strokeRect(0, 0, w, h);}) : null;
  const faceY = dir => {const [fu, fv] = DIRS[dir]; return Math.atan2(fu, -fv);};   // 平面默认朝组内 +z（= −v）；朝 dir 要转的角
  // dir：贴砖那一面朝的方向（朝房间里）；墙中心线在 (u0, v0)-(u1, v1)，墙厚 t
  function tiles(u0, v0, u1, v1, y0, y1, dir, t0 = .05) {if (!tileT) return; const alongU = Math.abs(v1 - v0) < 1e-6, len = alongU ? Math.abs(u1 - u0) : Math.abs(v1 - v0), t = tileT.clone(); t.needsUpdate = true; t.repeat.set(len / .2, (y1 - y0) / .2);
    const [fu, fv] = DIRS[dir], o = one(new T.PlaneGeometry(len, y1 - y0), TM(t, {r: .25}), (alongU ? (u0 + u1) / 2 : u0) + fu * (t0 + .006), (y0 + y1) / 2, (alongU ? v0 : (v0 + v1) / 2) + fv * (t0 + .006)); o.rotation.y = faceY(dir); return o;}
  // 贴墙的平面画（挂历、画、海报）：dir 是画朝的方向
  function picture(u, v, y, w, h, dir, draw) {const t = tex(256, Math.round(256 * h / w), draw); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1);
    const [fu, fv] = DIRS[dir]; const o = one(new T.PlaneGeometry(w, h), TM(t, {r: .8}), u + fu * .012, y, v + fv * .012); o.rotation.y = faceY(dir); return o;}

  // ---- 会动的：吊扇、电视画面、蒸汽 ----
  const spin = [];
  function fan(u, v, c = '#e8e4da') {const f = new T.Group(); f.position.set(u, H - .45, -v); g.add(f); const m = M(c);
    const rod = new T.Mesh(cylG(8), m); rod.scale.set(.04, .4, .04); rod.position.y = .25; f.add(rod); const hub = new T.Mesh(cylG(12), m); hub.scale.set(.22, .12, .22); f.add(hub);
    for (let k = 0; k < 3; k++) {const b = new T.Mesh(unit.box, m); b.scale.set(.62, .012, .13); b.position.set(Math.cos(k * 2.094) * .38, -.02, Math.sin(k * 2.094) * .38); b.rotation.y = -k * 2.094; f.add(b);} spin.push(f); return f;}
  function lamp(u, v, r = .22, c = '#fff8e8') {Cy(u, v, r, H - .06, H - .01, M(c, {e: '#fff1cf', ei: .9}), 20);}
  const puffs = [];
  function puff(u, y, v, n = 6, c = '#ffffff') {for (let i = 0; i < n; i++) {const s = new T.Mesh(unit.sph, new T.MeshBasicMaterial({color: c, transparent: true, opacity: .45, depthWrite: false})); s.position.set(u + (Math.random() - .5) * .2, y, -v + (Math.random() - .5) * .2); s.scale.setScalar(.12); g.add(s); puffs.push({s, t: -i * .25, vy: .25 + Math.random() * .2});}}

  let tv = null;
  function addTV(u, v, y, w, h, dir) {const mp = makePlayer(T, {near: 2.5, far: 9, idleText: S.name}), m = new T.MeshBasicMaterial({color: '#ffffff', map: mp.texture}); m.userData.toy = true;
    const [fu, fv] = DIRS[dir], o = one(new T.PlaneGeometry(w, h), m, u + fu * .035, y, v + fv * .035); o.rotation.y = faceY(dir);
    o.visible = false; tv = {mp, m, o, on: false, i: 0, u, v}; return tv;}
  function tvToggle() {if (!tv) return; tv.on = !tv.on;
    if (!tv.on) {tv.mp.stop(true); tv.o.visible = false; toast('关掉电视'); return;}
    const L = filmList(); if (!L.length) {toast('电视没信号'); tv.on = false; return;}
    const go = () => {const f = L[tv.i++ % L.length]; tv.mp.play(f, () => {if (tv.on) go();}); toast(`电视 · 《${f.title}》`, '再按 F 关掉');};
    tv.o.visible = true; go();}

  // ---- 交互 ----
  const owned = () => {try {return !ctx.homes || ctx.homes.state().owned.includes(S.id);} catch (e) {return true;}};
  const LOCK = '样板间 · 买下后可用（按 H 打开「房产」）';
  const consume = (o, ok) => {const gm = ctx.game; if (!gm || !gm.consume) return null; const r = gm.consume(Object.assign({where: S.name, key: S.name + '·' + (o.id || o.n)}, o)); if (!r.ok) {toast(r.msg); return null;} if (ok) ok(r); return r;};
  const eat = (o, ok) => consume(Object.assign({kind: 'food'}, o), ok);
  const cutEl = document.createElement('div'); cutEl.style.cssText = `position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;flex-direction:column;background:#0b1020;color:#fff;font:700 40px ${FONT};transition:opacity .4s;opacity:0`; document.body.appendChild(cutEl);
  function cut(big, small, mid, end, dur = 2600) {cutEl.innerHTML = `<div>${big}</div><div style="font-size:18px;font-weight:400;margin-top:12px;opacity:.8">${small}</div>`; cutEl.style.display = 'flex'; requestAnimationFrame(() => {cutEl.style.opacity = 1;}); setTimeout(() => {cutEl.style.opacity = 1;}, 30);
    setTimeout(() => {mid && mid();}, dur * .45); setTimeout(() => {cutEl.style.opacity = 0; setTimeout(() => {cutEl.style.display = 'none'; end && end();}, 420);}, dur);}
  function menu(title, sub, items) {
    UI.open(`<div class="hd"><h2><i>🏠</i>${esc(title)}</h2></div><button class="x" title="关闭（Esc）">✕</button><div class="sub"><b>${esc(sub)}</b><span class="mn">${esc(S.name)}</span></div>
<div class="grid">${items.map((it, k) => `<button class="st" data-k="${k}"><kbd>${k + 1}</kbd><span class="tx"><b>${esc(it.n)}</b><small>${esc(it.sub || '')}</small></span></button>`).join('')}</div>
<div class="ft" style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;opacity:.75"><span>点一下或按数字键</span><span><kbd>Esc</kbd> 关闭</span></div>`, k => {const it = items[k]; if (it) {UI.close(); it.act();}});}
  // 常用交互（homes 们共用）：sleep / cook / tv / shower / bath / fridge / tea / washer
  const KIT = {
    sleep: () => {const gm = ctx.game; if (!gm || !gm.sleep) return; const s = gm.sleep({lateTod: true}); if (!s.ok) {toast(s.msg); return;}
      cut('Zzz…', s.morning ? '一觉睡到天亮' : '午觉睡到傍晚', s.applyTod, () => toast(s.morning ? '早上好' : '睡醒了', `睡了 ${s.hours || ''} 小时 · 体力回满`), 3400);},
    cook: (at, dishes = ['egg', 'greens', 'soup', 'squid'], quick = {n: '煮一碗面线糊', id: 'home_mxh', st: 20, d: '自己在家煮的面线糊，加了醋肉和油条'}) => menu('厨房', '灶台 · 自己做饭', [
      {n: quick.n, sub: `体力 +${quick.st} · 每天一碗`, act: () => eat(Object.assign({daily: 1, dailyMsg: '今天的料用完了，明天再煮'}, quick), () => {puff(at[0], 1.2, at[1], 6); toast(quick.n + '煮好了', `体力 +${quick.st}`);})},
      ...dishes.map(d => ({n: '做一道 ' + ({egg: '番茄炒蛋', greens: '炒地瓜叶', soup: '紫菜蛋花汤', squid: '酱油水小管', shrimp: '白灼虾', clam: '炒花蛤', fish: '清蒸鱼', noodle: '自家沙茶面'}[d] || d), sub: '照菜谱一步步做 · 做得好体力回得多', act: () => homeCook(d, at)}))]),
    tv: () => tvToggle(),
    shower: at => consume({n: '冲个热水澡', st: 30, mins: 15, cd: 120, cdMsg: '热水器还在烧水，过一会儿再洗'}, () => {puff(at[0], 1.8, at[1], 8); cut('哗啦啦…', '冲了个热水澡 · 体力 +30', null, null, 2200);}),
    bath: at => consume({n: '泡个热水澡', st: 40, mins: 30, cd: 180, cdMsg: '热水还没烧好，过一会儿再泡'}, () => {puff(at[0], 1.2, at[1], 8); cut('呼——', '泡了半个钟头 · 体力 +40', null, null, 2600);}),
    fridge: (drink = {n: '冰箱里的汽水', id: 'home_soda', st: 10}) => {const f = () => eat(Object.assign({daily: 3, dailyMsg: '冰箱里的喝完了，去菜市场买点'}, drink), () => toast('拿了一瓶 · ' + drink.n, `体力 +${drink.st}`));
      if (ctx.grocery && ctx.grocery.fridge) ctx.grocery.fridge(S.id, {label: `拿${drink.n.replace('冰箱里的', '一瓶')}（体力 +${drink.st}）`, act: f}); else f();},
    tea: at => eat({n: '功夫茶 · 铁观音', id: 'home_tea', st: 8, daily: 4, d: '自己泡的铁观音，一泡接一泡', dailyMsg: '茶叶泡淡了，明天再泡'}, () => {puff(at[0], .7, at[1], 3); toast('泡了一壶铁观音', '体力 +8');}),
    washer: () => consume({n: '洗一桶衣服', st: 0, mins: 40, cd: 300, cdMsg: '洗衣机还在转'}, () => toast('衣服洗好了', '晾到阳台上 · 过了 40 分钟')),
  };
  let hold = null;
  async function homeCook(dish, at) {
    try {const m = await import('./homecook.js?v=683'); const P = ctx.__P; hold = P ? {x: P.x, y: P.y, z: P.z} : null; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
      if (ctx.panelMode) ctx.panelMode('homecook', true); if (window.xmUI && xmUI.hold) xmUI.hold('homecook');
      const done = () => {hold = null; if (ctx.panelMode) ctx.panelMode('homecook', false); if (window.xmUI && xmUI.release) xmUI.release('homecook');};
      m.openHomeCook({dish, scene: false, allowAgain: false, toast, finishText: '吃掉', onClose: done, onEnd: r => {done(); if (!r || r.quit) return;
        const N = {egg: '番茄炒蛋', greens: '炒地瓜叶', soup: '紫菜蛋花汤', squid: '酱油水小管', shrimp: '白灼虾', clam: '炒花蛤', fish: '清蒸鱼', noodle: '自家沙茶面'}[dish] || '家常菜', st = [5, 12, 20, 30][r.stars || 0];
        eat({n: '自己做的' + N, id: 'home_' + dish, st, d: `在家照菜谱做的，${r.score} 分`}, () => {puff(at[0], 1.1, at[1], 5); toast(`${N}做好了 · ${'★'.repeat(r.stars || 1)}`, `${r.score} 分 · 体力 +${st}`);});}});}
    catch (e) {console.error('做饭', e); toast('厨房暂时没准备好');}
  }
  // IA：{id, u, v, r, label: () => [主, 副], act, own（要买下才能用）}
  const addIA = o => IA.push(o);
  let near = null, built = false, vis = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  const inside = (x, z, y) => {if (!built || y < Y - 1 || y > Y + H) return false; const [u, v] = W2L(x, z); return walkable(u, v);};

  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (!built || y < Y - 1 || y > Y + H - .3) return false; const [u, v] = W2L(x, z); if (u < S.bb[0] || u > S.bb[2] || v < S.bb[1] || v > S.bb[3]) return false;
    for (const r of SOLID) if (u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3] && y + 1.6 > r[4] && y < r[5]) return true; return false;});
  (ctx.surfaces = ctx.surfaces || []).push((x, z, yNow) => {if (!built || Math.abs(yNow - Y) > 2.5) return null; const [u, v] = W2L(x, z); return walkable(u, v) ? Y : null;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {if (!built || y < Y - 1 || y > Y + H) return false; const [u, v] = W2L(x, z); return u > S.bb[0] - .5 && u < S.bb[2] + .5 && v > S.bb[1] - .5 && v < S.bb[3] + .5;});
  (ctx.homeFlats = ctx.homeFlats || {})[S.id] = {name: S.name, inside: P => !!P && inside(P.x, P.z, P.y), L2W, W2L, Y};
  (ctx.fTake = ctx.fTake || []).push(() => !!near && walkMode());

  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || !near || !walkMode() || UI.busy() || /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    const o = near; e.stopImmediatePropagation(); e.preventDefault();
    if (o.own && !owned()) {toast(LOCK); return;} o.act();
  }, true);

  let last = performance.now();
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    const P = ctx.__P; if (!P) return; const [cx, cz] = L2W(S.W / 2, S.D / 2), d = Math.hypot(P.x - cx, P.z - cz);
    if (!built && d < 120 && S.lazy !== false) ensure();
    const v = built && d < 70 && Math.abs(P.y - Y) < 40; if (v !== vis) {vis = v; g.visible = v;}
    if (hold) Object.assign(P, hold);
    let best = null;
    if (vis && walkMode() && !UI.busy() && Math.abs(P.y - Y) < 1.5) {const [u, vv] = W2L(P.x, P.z); let bd = 1e9; for (const o of IA) {const dd = Math.hypot(u - o.u, vv - o.v); if (dd < o.r && dd < bd) {bd = dd; best = o;}}}
    near = best;
    if (best) {const [a, b] = best.label(); UI.prompt('home_' + S.id, '按 F · ' + a, best.own && !owned() ? '样板间 · 买下后可用' : b);} else UI.prompt('home_' + S.id, '');
    if (!vis) return;
    for (const f of spin) f.rotation.y += dt * 5.5;
    for (let i = puffs.length - 1; i >= 0; i--) {const p = puffs[i]; p.t += dt; if (p.t < 0) continue; p.s.position.y += p.vy * dt; p.s.scale.setScalar(.12 + p.t * .25); p.s.material.opacity = Math.max(0, .45 - p.t * .2); if (p.t > 2.2) {g.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1);}}
    if (tv && tv.on) {const [x, z] = L2W(tv.u, tv.v); tv.mp.update && tv.mp.update(dt, Math.hypot(P.x - x, P.z - z), Math.abs(P.y - Y) < 3); if (tv.m.map !== tv.mp.texture) {tv.m.map = tv.mp.texture; tv.m.needsUpdate = true;}}
  });

  function finalize() {for (const b of BAT.values()) {const im = new T.InstancedMesh(b.geo, b.mat, b.m.length); b.m.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im);} BAT.clear();}
  const api = {g, L2W, W2L, Y, H, M, TM, tex, B, Cy, Sp, one, fr, floor, ceiling, wall, win, tiles, picture, fan, lamp, puff, addTV, addWalk, addSolid, addIA, KIT, owned, cut, menu, toast, inside, walkable, ensure, built: () => built, tvOn: () => !!(tv && tv.on)};
  function ensure() {if (built) return; built = true; S.build(api); finalize(); g.updateMatrixWorld(true);}
  return api;
}

// ---- 常用家具（老式 / 精装 / 豪华三种风格共用，颜色由调用方给）----
export const FURN = {
  bed(f, {w = 1.5, l = 2.0, wood = '#8a5a3a', sheet = '#c86a6a', pillow = '#f4efe6', h = .45} = {}) {
    f.B(-w / 2 - .04, w / 2 + .04, 0, .3, 0, l, wood); f.B(-w / 2 - .04, w / 2 + .04, 0, 1.0, 0, .06, wood); f.B(-w / 2, w / 2, .3, h, .06, l - .02, '#f2eee6');
    f.B(-w / 2 - .01, w / 2 + .01, h - .02, h + .07, l * .38, l + .01, sheet); for (const x of w > 1.2 ? [-w / 4, w / 4] : [0]) f.B(x - .28, x + .28, h, h + .12, .12, .5, pillow);
    f.solid(-w / 2 - .04, w / 2 + .04, 0, l, .6);},
  nightstand(f, c = '#8a5a3a') {f.B(-.22, .22, 0, .5, 0, .4, c); f.B(-.2, .2, .28, .3, .38, .41, '#5a3a24'); f.C(0, .2, .09, .5, .78, '#f6efdc', 10); f.solid(-.22, .22, 0, .4, .5);},
  wardrobe(f, {w = 1.6, h = 2.1, d = .58, c = '#9a6b45', mirror = true} = {}) {f.B(-w / 2, w / 2, 0, h, 0, d, c); f.B(-.01, .01, .1, h - .1, d, d + .01, '#5a3a24');
    for (const x of [-.06, .06]) f.B(x - .01, x + .01, h / 2 - .15, h / 2 + .15, d, d + .03, '#c8b27a'); if (mirror) f.B(-w / 2 + .12, -.1, .4, h - .3, d, d + .008, '#cfd6d8'); f.solid(-w / 2, w / 2, 0, d);},
  sofaWood(f, {w = 1.8, wood = '#7a4a2c', cush = '#a8b89a'} = {}) {f.B(-w / 2, w / 2, .38, .44, 0, .62, wood); f.B(-w / 2, w / 2, .44, .88, 0, .08, wood); for (const x of [-w / 2, w / 2 - .06]) f.B(x, x + .06, 0, .66, 0, .62, wood);
    for (const x of [-w / 2 + .05, w / 2 - .1]) f.B(x, x + .05, 0, .38, .05, .57, wood); f.B(-w / 2 + .06, w / 2 - .06, .44, .5, .08, .6, cush); f.solid(-w / 2, w / 2, 0, .62, .9);},
  sofa(f, {w = 2.2, c = '#b9b3a6', leg = '#3a3330', d = .9} = {}) {f.B(-w / 2, w / 2, .1, .42, 0, d, c); f.B(-w / 2, w / 2, .42, .82, 0, .2, c); for (const x of [-w / 2, w / 2 - .16]) f.B(x, x + .16, .1, .6, 0, d, c);
    for (let k = 0; k < 3; k++) f.B(-w / 2 + .18 + k * (w - .36) / 3 + .01, -w / 2 + .18 + (k + 1) * (w - .36) / 3 - .01, .42, .52, .2, d - .02, c); for (const x of [-w / 2 + .06, w / 2 - .06]) f.B(x - .03, x + .03, 0, .1, .06, d - .06, leg); f.solid(-w / 2, w / 2, 0, d, .85);},
  teaTable(f, {w = .9, d = .55, c = '#6a3f26', tray = true} = {}) {f.B(-w / 2, w / 2, .36, .42, 0, d, c); for (const [x, z] of [[-w / 2 + .05, .05], [w / 2 - .05, .05], [-w / 2 + .05, d - .05], [w / 2 - .05, d - .05]]) f.B(x - .03, x + .03, 0, .36, z - .03, z + .03, c);
    if (tray) {f.B(-.25, .2, .42, .46, d / 2 - .15, d / 2 + .15, '#3a2a1e'); f.C(-.1, d / 2, .05, .46, .54, '#d9c9a8', 10); for (const x of [.03, .1]) f.C(x, d / 2 + .06, .022, .46, .49, '#f2ead8', 8); f.C(.25, d / 2 - .1, .07, .42, .58, '#c0c4c4', 10);} f.solid(-w / 2, w / 2, 0, d, .45);},
  tvStand(f, {w = 1.4, c = '#7a4a2c', h = .5} = {}) {f.B(-w / 2, w / 2, 0, h, 0, .42, c); f.B(-w / 2 + .05, w / 2 - .05, .08, h - .08, .42, .425, '#5a3a24'); f.solid(-w / 2, w / 2, 0, .42, h);},
  tvBox(f, {w = .8, h = .48, y = .55, frame = '#202022'} = {}) {f.B(-w / 2 - .03, w / 2 + .03, y + .05, y + h + .08, .12, .17, frame); f.B(-.14, .14, y, y + .05, .05, .25, frame); f.B(-.03, .03, y + .02, y + .1, .14, .16, frame);},
  fridge(f, {w = .62, h = 1.65, c = '#e8ebe8'} = {}) {f.B(-w / 2, w / 2, 0, h, 0, .62, c); f.B(-w / 2 + .01, w / 2 - .01, h * .62, h * .625, .62, .625, '#b8bcb8'); f.B(w / 2 - .1, w / 2 - .07, h * .66, h * .9, .62, .66, '#9aa0a0'); f.B(w / 2 - .1, w / 2 - .07, h * .3, h * .56, .62, .66, '#9aa0a0'); f.solid(-w / 2, w / 2, 0, .62);},
  table(f, {w = .8, d = .8, h = .75, c = '#8a5a3a', top = null} = {}) {f.B(-w / 2, w / 2, h - .04, h, 0, d, top || c); for (const [x, z] of [[-w / 2 + .05, .05], [w / 2 - .05, .05], [-w / 2 + .05, d - .05], [w / 2 - .05, d - .05]]) f.B(x - .025, x + .025, 0, h - .04, z - .025, z + .025, c); f.solid(-w / 2, w / 2, 0, d, h);},
  stool(f, x, z, c = '#c23b2e') {f.C(x, z, .16, .42, .45, c, 14); f.C(x, z, .12, 0, .42, c, 10);},
  chair(f, x, z, c = '#8a5a3a') {f.B(x - .2, x + .2, .44, .48, z - .2, z + .2, c); f.B(x - .2, x + .2, .48, .9, z + .16, z + .2, c); for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) f.B(x + a - .02, x + a + .02, 0, .44, z + b - .02, z + b + .02, c);},
  desk(f, {w = 1.1, d = .55, c = '#8a5a3a', lampC = '#2f6b4f'} = {}) {f.B(-w / 2, w / 2, .72, .76, 0, d, c); f.B(-w / 2, -w / 2 + .4, 0, .72, 0, d, c); f.B(w / 2 - .04, w / 2, 0, .72, 0, d, c);
    f.C(w / 2 - .18, .14, .07, .76, .78, lampC, 10); f.B(w / 2 - .19, w / 2 - .17, .78, 1.12, .13, .15, lampC); f.C(w / 2 - .18, .25, .08, 1.08, 1.16, lampC, 10); f.B(-.1, .2, .76, .78, .15, .38, '#f4f1e8'); f.solid(-w / 2, w / 2, 0, d, .76);},
  bookshelf(f, {w = .9, h = 1.8, d = .32, c = '#8a5a3a'} = {}) {f.B(-w / 2, w / 2, 0, h, 0, .02, c); for (const x of [-w / 2, w / 2 - .02]) f.B(x, x + .02, 0, h, 0, d, c); const BC = ['#b94a3a', '#3e6a8a', '#d8b46a', '#5a7a4a', '#8a5a8a', '#e8e0d0'];
    for (let k = 0; k <= 4; k++) {const y = k * (h - .02) / 4; f.B(-w / 2, w / 2, y, y + .02, 0, d, c); if (k < 4) {let x = -w / 2 + .04; while (x < w / 2 - .1) {const bw = .03 + ((x * 97 + k * 13) % 1 + 1) % 1 * .04, bh = .18 + ((x * 31 + k) % 1 + 1) % 1 * .12; f.B(x, x + bw, y + .02, y + .02 + bh, .03, d - .04, BC[Math.floor((x + 9) * 37 + k) % BC.length]); x += bw + .006;}}} f.solid(-w / 2, w / 2, 0, d);},
  counter(f, {w = 2, d = .6, h = .85, body = '#e8e4da', top = '#d8d2c6'} = {}) {f.B(-w / 2, w / 2, 0, h - .04, 0, d - .02, body); f.B(-w / 2, w / 2, h - .04, h, 0, d, top); for (let x = -w / 2 + .3; x < w / 2; x += .6) f.B(x - .1, x + .1, h - .16, h - .14, d - .02, d, '#9aa0a0'); f.solid(-w / 2, w / 2, 0, d, h);},
  stove(f, x, z, {h = .85, c = '#2a2a2c'} = {}) {f.B(x - .36, x + .36, h, h + .03, z - .22, z + .22, c); for (const dx of [-.18, .18]) {f.C(x + dx, z, .1, h + .03, h + .05, '#4a4a4c', 14); f.C(x + dx, z, .05, h + .05, h + .06, '#7a3a1e', 10);}},
  sink(f, x, z, {h = .85} = {}) {f.B(x - .3, x + .3, h, h + .005, z - .2, z + .2, '#b8bec0'); f.B(x - .25, x + .25, h - .14, h + .004, z - .16, z + .16, '#8a9092'); f.C(x, z - .17, .015, h, h + .3, '#c8ccce', 8); f.B(x - .015, x + .015, h + .28, h + .3, z - .17, z - .02, '#c8ccce');},
  hood(f, x, {y = 1.6, w = .8, c = '#c8ccce'} = {}) {f.B(x - w / 2, x + w / 2, y, y + .25, 0, .5, c); f.B(x - .12, x + .12, y + .25, y + .9, 0, .26, c);},
  wallCab(f, {w = 1.6, y0 = 1.5, y1 = 2.2, c = '#e8e4da'} = {}) {f.B(-w / 2, w / 2, y0, y1, 0, .34, c); for (let x = -w / 2 + .4; x < w / 2 - .1; x += .4) f.B(x - .005, x + .005, y0 + .02, y1 - .02, .34, .345, '#a8a49a');},
  toilet(f, {c = '#f4f4f2'} = {}) {f.B(-.19, .19, 0, .4, .02, .22, c); f.B(-.18, .18, .4, .78, 0, .18, c); f.C(0, .42, .2, 0, .4, c, 16); f.C(0, .42, .21, .4, .44, c, 16); f.solid(-.2, .2, 0, .65, .5);},
  basin(f, {c = '#f4f4f2', mirror = true, y = .82} = {}) {f.B(-.28, .28, y - .14, y, 0, .44, c); f.C(0, .5 * .44, .05, 0, y - .14, c, 10); f.C(0, .08, .015, y, y + .22, '#c8ccce', 8); if (mirror) f.B(-.3, .3, 1.15, 1.75, 0, .015, '#cfd8da'); f.solid(-.28, .28, 0, .44, y);},
  heater(f, {y = 1.85, w = .7} = {}) {f.C(0, .2, .2, y, y + .02, '#f0f0ee', 16); f.B(-w / 2, w / 2, y - .2, y + .2, 0, .4, '#f0f0ee'); f.B(-w / 2 + .05, -w / 2 + .15, y - .1, y + .05, .4, .41, '#3a8ad8');},
  shower(f, {y = 2.0, curtain = '#cfe0e8', w = .9, d = .9} = {}) {f.C(0, .02, .012, .8, y, '#c8ccce', 8); f.B(-.012, .012, y - .02, y, .02, .3, '#c8ccce'); f.C(0, .32, .08, y - .06, y - .03, '#c8ccce', 14);
    if (curtain) {f.B(-w / 2, w / 2, y + .15, y + .17, d, d + .02, '#c8ccce'); f.B(-w / 2, -w / 2 + .5, .15, y + .15, d - .01, d + .01, curtain);} f.B(-w / 2, w / 2, 0, .006, 0, d, '#d8dcdc');},
  washer(f, {c = '#f0f0ee'} = {}) {f.B(-.3, .3, 0, .85, 0, .58, c); f.C(0, .58, .2, .3, .32, '#9ab0bc', 18); f.B(-.25, .25, .74, .8, .58, .59, '#c8ccce'); f.solid(-.3, .3, 0, .58, .85);},
  plant(f, x, z, {s = 1, pot = '#b86a3a', leaf = '#4a7a3a'} = {}) {f.C(x, z, .16 * s, 0, .3 * s, pot, 12); f.S(x, .5 * s, z, .26 * s, leaf, 1.3); f.S(x + .1 * s, .7 * s, z, .16 * s, leaf);},
  shoeRack(f, {w = .8, c = '#8a5a3a'} = {}) {f.B(-w / 2, w / 2, 0, .9, 0, .32, c); for (const y of [.3, .6]) f.B(-w / 2 + .02, w / 2 - .02, y, y + .015, .3, .322, '#5a3a24'); f.solid(-w / 2, w / 2, 0, .32, .9);},
  rug(f, {w = 2, d = 1.4, c = '#a8574a'} = {}) {f.B(-w / 2, w / 2, 0, .008, 0, d, c);},
};
