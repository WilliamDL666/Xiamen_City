// ---------- 猫三狗四宠物店（东坪山路店）（地编 12-11，宠物系统第一批）----------
// 真店在东坪山路、思明火车站东边（优宠网有登记）。这里在东坪山路北侧人行道边上盖一间单层临街小店：招牌、玻璃橱窗、门；
//   店里后墙两排笼子（7 个品种的猫各一只，按 pet_breeds.js 换好毛色，趴着、坐着、睡着），左墙货架，右边收银台。
// 玩法：走到笼子前按 F → 看品种、价钱、这只的性格 → 1 买下（送到你的家：pets.pickHome，一套家最多 3 只）；买走以后这格空着，第二天补货。
//   收银台按 F：1 猫粮三斤装 ¥88（10 顿）、2 羽毛逗猫棒 ¥32（跟「网购」同一样东西，进背包）。
// 碰撞：四面墙（门洞空着）进 ctx.blockers；地板进 ctx.surfaces。传送点 ctx.spots「猫三狗四宠物店」。
import {crafted} from './finish_carve.js?v=1012';
import {petFittings} from './finish_bazaar.js?v=1012';
import {makeCat} from './cat.js?v=1012';
import {CAT_BREEDS, DOG_BREEDS, BREED, dressCat, rollTraits, traitTags, dogUrl, breedImg, itemImg} from './pet_breeds.js?v=1012';

const ROAD = [[2469, -3122], [2523, -3061], [2649, -2963], [2819, -2801]];   // 东坪山路（world.json 那条线）
const AT = [2586, -2998];   // 店门口中点（北侧草地，离人行道 4 米多）

export function makePetShop(ctx) {
  if (ctx.petShop) return ctx.petShop;
  const {THREE: T, scene} = ctx, PI = Math.PI;
  const toast = (a, b = '') => ctx.toast && ctx.toast(a, b);
  const G = () => ctx.game, clock = () => G() && G().clock ? G().clock() : 0;
  // 朝向：门朝路（离店门最近的那段路的法线）
  let best = null; for (let i = 0; i < ROAD.length - 1; i++) {const [ax, az] = ROAD[i], [bx, bz] = ROAD[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((AT[0] - ax) * vx + (AT[1] - az) * vz) / (vx * vx + vz * vz))), px = ax + vx * t, pz = az + vz * t, d = Math.hypot(px - AT[0], pz - AT[1]); if (!best || d < best.d) best = {d, px, pz};}
  const yaw = Math.atan2(best.px - AT[0], best.pz - AT[1]), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const W = 8, D = 6, HT = 3.3, X = AT[0], Z = AT[1];
  const L2W = (lx, lz) => [X + lx * cy + lz * sy, Z - lx * sy + lz * cy], W2L = (x, z) => {const dx = x - X, dz = z - Z; return [dx * cy - dz * sy, dx * sy + dz * cy];};
  let Y = -1e9; for (const [lx, lz] of [[-W / 2, 0], [W / 2, 0], [-W / 2, -D], [W / 2, -D], [0, -D / 2], [0, 1.5]]) {const [x, z] = L2W(lx, lz); Y = Math.max(Y, ctx.ground(x, z));} Y += .06;
  const g = new T.Group(); g.name = 'pet_shop'; g.position.set(X, Y, Z); g.rotation.y = yaw; scene.add(g);

  // ---- 材质、小工具 ----
  const MC = {};
  const M = (c, o = {}) => {const k = c + JSON.stringify(o); if (MC[k]) return MC[k]; const {ei, ...rest} = o, m = new T.MeshStandardMaterial({color: c, roughness: .8, ...rest}); if (o.emissive == null && !o.transparent) {m.emissive = new T.Color(c); m.emissiveIntensity = ei != null ? ei : .3;} m.userData.toy = true; return MC[k] = m;};
  const box = (x0, x1, y0, y1, z0, z1, m, par = g) => {const o = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), typeof m === 'string' ? M(m) : m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); o.castShadow = o.receiveShadow = true; par.add(o); return o;};
  const canvasTex = (w, h, draw) => {const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;};
  const paw = (x, cx, cy, r, col) => {x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy + r * .35, r * .62, r * .5, 0, 0, 7); x.fill(); for (const [dx, dy] of [[-.62, -.3], [-.22, -.68], [.22, -.68], [.62, -.3]]) {x.beginPath(); x.ellipse(cx + dx * r, cy + dy * r, r * .22, r * .27, 0, 0, 7); x.fill();}};

  // ---- 房子：地板、三面墙、门脸（玻璃橱窗 + 门）、屋顶、招牌、雨棚 ----
  const floorT = canvasTex(256, 256, (x, w, h) => {for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {x.fillStyle = (i + j) % 2 ? '#f1dcc0' : '#e6cba8'; x.fillRect(i * 64, j * 64, 64, 64);} x.strokeStyle = '#d8ccb8'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) {x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, h); x.moveTo(0, i * 64); x.lineTo(w, i * 64); x.stroke();}});
  floorT.wrapS = floorT.wrapT = T.RepeatWrapping; floorT.repeat.set(W / 2, D / 2);
  box(-W / 2, W / 2, -.3, 0, -D, 0, new T.MeshStandardMaterial({map: floorT, roughness: .7, emissive: '#ffffff', emissiveMap: floorT, emissiveIntensity: .5}));
  box(-W / 2 - .3, W / 2 + .3, -.3, -.02, 0, 1.6, '#c9c2b6');   // 门前一溜台阶面
  const wallC = M('#fff1df', {ei: .62}), outC = '#f2b880';
  box(-W / 2, W / 2, 0, HT, -D, -D + .2, wallC); box(-W / 2, -W / 2 + .2, 0, HT, -D, 0, wallC); box(W / 2 - .2, W / 2, 0, HT, -D, 0, wallC);
  box(-W / 2 - .02, W / 2 + .02, 0, HT, -D - .02, -D + .01, outC); box(-W / 2 - .02, -W / 2 + .01, 0, HT, -D, 0, outC); box(W / 2 - .01, W / 2 + .02, 0, HT, -D, 0, outC);   // 外面刷橘色
  box(-W / 2 - .1, W / 2 + .1, HT, HT + .25, -D - .1, .1, '#e7d9c4'); box(-W / 2 + .2, W / 2 - .2, HT - .04, HT, -D + .2, -.1, '#fffaf2');   // 屋顶、天花
  for (const lx of [-2.6, 0, 2.6]) for (const lz of [-1.8, -4.6]) box(lx - .6, lx + .6, HT - .08, HT - .04, lz - .15, lz + .15, M('#fffbe8', {emissive: '#fff6dc', emissiveIntensity: 1.2}));   // 灯带
  // 门脸：两边窗台 + 玻璃，门洞 1.6 米
  const glass = new T.MeshStandardMaterial({color: '#cfe8ee', transparent: true, opacity: .22, roughness: .05, metalness: .2, depthWrite: false}); glass.userData.toy = true;
  for (const s of [-1, 1]) {const a = s * .8, b = s * (W / 2);
    box(Math.min(a, b), Math.max(a, b), 0, .55, -.15, 0, '#d98a52'); box(Math.min(a, b), Math.max(a, b), .55, 2.6, -.06, -.04, glass);
    box(Math.min(a, b), Math.max(a, b), 2.6, HT, -.18, 0, '#f6a35c'); box(s * .8 - .06, s * .8 + .06, 0, 2.6, -.15, 0, '#7a5a44'); box(b - s * .06 - .06, b - s * .06 + .06, 0, 2.6, -.15, 0, '#7a5a44');
    for (let k = 1; k < 3; k++) {const u = a + (b - a) * k / 3; box(u - .03, u + .03, .55, 2.6, -.08, -.02, '#7a5a44');}
    for (let k = 0; k < 3; k++) {const u = a + (b - a) * (k + .5) / 3; const t = new T.Mesh(new T.PlaneGeometry(.42, .42), new T.MeshBasicMaterial({map: canvasTex(128, 128, (x, w) => paw(x, 64, 70, 46, '#f6a35c')), transparent: true, depthWrite: false})); t.position.set(u, 1.9, .002); g.add(t);}}
  box(-.8, .8, 2.3, 2.6, -.15, 0, '#7a5a44');
  // 招牌
  const signT = canvasTex(1024, 192, (x, w, h) => {x.fillStyle = '#fff6ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#f08a3c'; x.fillRect(0, h - 14, w, 14);
    paw(x, 92, 92, 54, '#f08a3c'); paw(x, w - 92, 92, 54, '#6aa7d8');
    x.fillStyle = '#5a3a26'; x.font = 'bold 104px "Microsoft YaHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('猫三狗四宠物', w / 2, 82);
    x.fillStyle = '#b8743e'; x.font = '34px "Microsoft YaHei",sans-serif'; x.fillText('东坪山路店 · 猫咪 · 狗狗 · 宠物用品', w / 2, 158);});
  {const s = new T.Mesh(new T.PlaneGeometry(6.4, 1.2), new T.MeshStandardMaterial({map: signT, emissive: '#ffffff', emissiveMap: signT, emissiveIntensity: .55, roughness: .6})); s.position.set(0, HT - .43, .03); g.add(s);
    box(-3.3, 3.3, HT - 1.1, HT + .2, -.04, .02, '#7a5a44');}
  // 条纹雨棚
  {const aw = canvasTex(256, 32, (x, w, h) => {for (let i = 0; i < 16; i++) {x.fillStyle = i % 2 ? '#fff4e6' : '#f08a3c'; x.fillRect(i * 16, 0, 16, h);}}); aw.wrapS = T.RepeatWrapping; aw.repeat.set(3, 1);
    const a = new T.Mesh(new T.PlaneGeometry(W, 1.1), new T.MeshStandardMaterial({map: aw, side: T.DoubleSide, roughness: .9})); a.position.set(0, 2.42, .45); a.rotation.x = -PI / 2 + .45; g.add(a);}

  const firstFitting=g.children.length;
  // ---- 店里：笼子（后墙两排 4 格：7 只猫 + 1 只田园犬；右墙两排 3 格：6 只狗）、货架、收银台 ----
  // 笼子栏杆：实心细杆（贴图网格远看会断成虚线闪），每面墙一个 InstancedMesh
  // 狗在店里是幼犬（0.65 倍大），买回家以后十来天长成大狗（pets.js grow）
  const CW = .95, CH = .72, CD = .7, cages = [];
  const SLOT = [...CAT_BREEDS.map((b, i) => ({b, si: i})), ...DOG_BREEDS.map((b, i) => ({b, si: CAT_BREEDS.length + i}))];
  function bank(px, pz, ry, ncol, slot0) {   // 一面墙的笼子：本地 +z 是笼门那面
    const par = new T.Group(); par.position.set(px, 0, pz); par.rotation.y = ry; g.add(par);
    const BARS = [], bar = (x, y, z, sx, sy, sz) => BARS.push([x, y, z, sx, sy, sz]), cr = Math.cos(ry), sr = Math.sin(ry), toG = (x, z) => [px + x * cr + z * sr, pz - x * sr + z * cr];
    const half = ncol * CW / 2 + .05;
    box(-half, half, 0, .42, 0, CD + .05, '#e3c9a8', par); box(-half, half, .42 + CH, .42 + CH + .06, 0, CD + .05, '#e3c9a8', par);   // 底柜、中间隔板
    for (let row = 0; row < 2; row++) for (let col = 0; col < ncol; col++) {
      const cx = -(ncol - 1) / 2 * CW + col * CW, y0 = row ? .42 + CH + .06 : .42, cz = CD / 2;
      {const hw = (CW - .04) / 2, hh = CH - .03, hd = (CD - .02) / 2, ym = y0 + hh / 2, t = .014;
        for (let k = 0, n = Math.round(2 * hw / .06); k <= n; k++) bar(cx - hw + k * 2 * hw / n, ym, cz + hd, t, hh, t);   // 正面竖杆
        for (const sx of [-1, 1]) for (let k = 0, n = Math.round(2 * hd / .08); k <= n; k++) bar(cx + sx * hw, ym, cz - hd + k * 2 * hd / n, t, hh, t);   // 两侧
        for (let k = 0, n = Math.round(2 * hw / .08); k <= n; k++) bar(cx - hw + k * 2 * hw / n, y0 + hh, cz, t * .8, t * .8, 2 * hd);   // 顶上
        for (const yy of [y0 + .02, y0 + hh * .55, y0 + hh]) bar(cx, yy, cz + hd, 2 * hw + t, .02, .02);   // 正面横框（中间一道是门闩）
        for (const sx of [-1, 1]) for (const yy of [y0 + .02, y0 + hh]) bar(cx + sx * hw, yy, cz, .02, .02, 2 * hd);}
      const k = slot0 + row * ncol + col, sl = SLOT[k], b = sl && sl.b, dog = b && b.kind === 'dog';
      box(cx - CW / 2 + .04, cx + CW / 2 - .04, y0, y0 + .03, cz - CD / 2 + .02, cz + CD / 2 - .02, dog ? '#dfe9f2' : '#fdf3e4', par);   // 垫子
      box(cx + .18, cx + .34, y0 + .03, y0 + .07, cz + .05, cz + .2, dog ? '#c9ced3' : '#e48f9a', par);   // 小碗
      const lab = canvasTex(256, 64, (x, w, h) => {x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = dog ? '#6aa7d8' : '#f08a3c'; x.lineWidth = 6; x.strokeRect(3, 3, w - 6, h - 6); x.fillStyle = '#4a3020'; x.font = 'bold 30px "Microsoft YaHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b ? `${b.n}${dog ? '幼犬' : ''} ¥${b.price}` : '空笼', w / 2, h / 2 + 2);});
      const tag = new T.Mesh(new T.PlaneGeometry(.52, .13), new T.MeshBasicMaterial({map: lab})); tag.position.set(cx, y0 + (row ? CH + .12 : -.1), cz + CD / 2 + .02); par.add(tag);
      const [gx, gz] = toG(cx, cz), [sx, sz] = toG(cx, cz + CD / 2 + .75);
      cages.push({i: sl ? sl.si : -1, b, dog, col: ry + ':' + col, x: gx, y: y0 + .03, z: gz, ry, stand: [sx, sz]});}
    const bm = new T.MeshStandardMaterial({color: '#cfd5da', metalness: .55, roughness: .35, emissive: '#cfd5da', emissiveIntensity: .25}); bm.userData.toy = true;
    const im = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), bm, BARS.length), mt = new T.Matrix4(), q = new T.Quaternion();
    BARS.forEach(([x, y, z, sx, sy, sz], i) => im.setMatrixAt(i, mt.compose(new T.Vector3(x, y, z), q, new T.Vector3(sx, sy, sz)))); im.castShadow = true; par.add(im);
  }
  bank(0, -D + .2, 0, 4, 0);                       // 后墙：猫 7 + 田园犬
  bank(W / 2 - .2, -4.35, -PI / 2, 3, 8);          // 右墙：笼门朝屋里（-x）
  {const pT = canvasTex(512, 160, (x, w, h) => {x.fillStyle = '#fde3c6'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) paw(x, 30 + i * 58, i % 2 ? 40 : 120, 14, 'rgba(240,138,60,.35)');
      x.fillStyle = '#7a4a2a'; x.font = 'bold 56px "Microsoft YaHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('给它一个家', w / 2, 66); x.font = '26px "Microsoft YaHei",sans-serif'; x.fillText('健康驱虫 · 疫苗齐全 · 终身售后', w / 2, 124);});
    const p = new T.Mesh(new T.PlaneGeometry(2.6, .8), new T.MeshStandardMaterial({map: pT, emissive: '#ffffff', emissiveMap: pT, emissiveIntensity: .55})); p.position.set(0, 2.55, -D + .21); g.add(p);}
  // 左墙货架：猫粮袋、罐头
  for (let k = 0; k < 3; k++) {const z0 = -4.9 + k * 1.3; box(-W / 2 + .2, -W / 2 + .26, 0, 2.0, z0, z0 + 1.2, '#d9b88c'); box(-W / 2 + .2, -W / 2 + .64, 0, 2.0, z0 - .03, z0, '#d9b88c'); box(-W / 2 + .2, -W / 2 + .64, 0, 2.0, z0 + 1.2, z0 + 1.23, '#d9b88c');
    for (let s = 0; s < 4; s++) {const yy = .1 + s * .48; box(-W / 2 + .2, -W / 2 + .62, yy, yy + .03, z0, z0 + 1.2, '#cdb595');
      if(!crafted)for (let n = 0; n < 4; n++) box(-W / 2 + .26, -W / 2 + .56, yy + .03, yy + .36 - (n % 2) * .08, z0 + .05 + n * .29, z0 + .28 + n * .29, ['#f08a3c', '#6aa7d8', '#8cc06a', '#e8c04a', '#e48f9a'][(k + s + n) % 5]);}}
  // 右边收银台 + 收银机 + 一只店猫招牌（橘猫趴台面上）
  box(2.0, 3.6, 0, 1.0, -2.6, -1.8, '#d98a52'); box(1.95, 3.65, 1.0, 1.05, -2.65, -1.75, '#f6efe2'); box(3.0, 3.4, 1.05, 1.3, -2.45, -2.1, '#3d3a38'); box(3.05, 3.35, 1.3, 1.42, -2.42, -2.3, '#5aa0d0');
  const counter = {stand: [2.8, -1.1]};
  // 地上的猫爬架、猫窝（店里摆的样品）
  box(-3.2, -2.4, 0, .04, -2.2, -1.4, '#b98c62'); box(-2.9, -2.75, .04, 1.4, -1.9, -1.75, '#cdb48a'); box(-3.15, -2.45, 1.4, 1.45, -2.15, -1.45, '#e9dcc6');

  // 门脸、屋顶和窗户始终独立于室内陈列。远处看不清笼架时省下逐件绘制。
  petFittings(g);
  const fittings=new T.Group();fittings.name='宠物店 · 室内陈列';
  fittings.add(...g.children.slice(firstFitting));g.add(fittings);
  // ---- 碰撞、地板 ----
  const WALLS = [[-W / 2, -D, W / 2, -D + .2], [-W / 2, -D, -W / 2 + .2, 0], [W / 2 - .2, -D, W / 2, 0], [-W / 2, -.2, -.8, 0], [.8, -.2, W / 2, 0],
    [-2.1, -D, 2.1, -D + .2 + CD + .05], [-W / 2, -4.9, -W / 2 + .65, -1.0], [2.0, -2.6, 3.6, -1.8], [-3.2, -2.2, -2.4, -1.4], [W / 2 - .2 - CD - .05, -5.83, W / 2, -2.87]];
  const inR = (r, u, v, pad = 0) => u > r[0] - pad && u < r[2] + pad && v > r[1] - pad && v < r[3] + pad;
  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (Math.abs(x - X) > 12 || Math.abs(z - Z) > 12 || y < Y - 1 || y > Y + HT) return false; const [u, v] = W2L(x, z); for (const r of WALLS) if (inR(r, u, v, .12)) return true; return false;});
  (ctx.surfaces = ctx.surfaces || []).push((x, z, yNow) => {if (Math.abs(x - X) > 12 || Math.abs(z - Z) > 12 || Math.abs(yNow - Y) > 1.2) return null; const [u, v] = W2L(x, z); return u > -W / 2 - .3 && u < W / 2 + .3 && v > -D && v < 1.6 ? Y : null;});
  if (ctx.spots && !ctx.spots.some(s => s.name === '猫三狗四宠物店')) {const [x, z] = L2W(0, 3.2); ctx.spots.push({name: '猫三狗四宠物店', sub: '东坪山路店 · 买猫买狗、猫粮狗粮、牵引绳、猫包', x, z, yaw: yaw + PI});}

  // ---- 笼子里的猫：每天一批（性格当天定好，买到的就是这只）；人走近才读 ----
  const LS = 'xm.petshop';
  const ST = (() => {try {return JSON.parse(localStorage.getItem(LS)) || {};} catch (e) {return {};}})();
  const save = () => {try {localStorage.setItem(LS, JSON.stringify(ST));} catch (e) {}};
  function stock() {const day = Math.floor(clock() / 1440); if (ST.day !== day || !ST.cats || ST.cats.length < SLOT.length) {ST.day = day; ST.cats = SLOT.map(s => ({breed: s.b.id, traits: rollTraits(s.b.id), sold: false})); save();} return ST.cats;}
  const bodies = {}; let loading = false;
  async function ensure() {if (loading) return; loading = true; const S = stock();
    try {for (const c of cages) {if (!c.b || c.i < 0) continue; const s = S[c.i]; if (s.sold) {if (bodies[c.i]) {bodies[c.i].dispose(); delete bodies[c.i];} continue;} if (bodies[c.i]) continue;
      const [wx, wz] = L2W(c.x, c.z), b = BREED[s.breed];
      const cat = await makeCat(ctx, {at: {x: wx, y: Y + c.y, z: wz, yaw: yaw + c.ry + (Math.random() - .5) * .8}, auto: false, scale: c.dog ? .65 * (b.sz || 1) : 1, url: c.dog ? dogUrl(b.id) : undefined, dress: c.dog ? null : m => dressCat(m, b, T), getPlayer: () => ctx.__P});
      cat.root.userData.noFarCull = true; cat.play(['sit', 'lie', 'sleep', 'idle', 'lie', 'sit', 'sleep'][c.i % 7]); bodies[c.i] = cat;}} catch (e) {console.warn('宠物店：猫', e);}
    loading = false;}
  function drop() {for (const k in bodies) {bodies[k].dispose(); delete bodies[k];}}

  // ---- 按 F：笼子 / 收银台 ----
  const panel = document.createElement('div'); panel.className = 'panel';
  panel.style.cssText = 'position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:30;padding:12px 20px;border-radius:16px;background:rgba(255,250,240,.97);font:15px "Microsoft YaHei",sans-serif;color:#3a2a20;box-shadow:0 8px 24px rgba(0,0,0,.2);display:none;text-align:center;line-height:1.85;min-width:340px';
  document.body.appendChild(panel);
  let open = null;
  const money = () => (ctx.wallet && ctx.wallet.money) || 0;
  function openCage(col) {const S = stock(), home = ctx.pets && ctx.pets.pickHome(), list = cages.filter(c => c.col === col.col).sort((a, b) => a.y - b.y);
    const row = (c, k) => {if (!c.b) return `<kbd>${k}</kbd> <small>空笼</small>`; const s = S[c.i], b = BREED[s.breed], tags = traitTags(s.traits);
      return s.sold ? `<span style="opacity:.5"><kbd>${k}</kbd> ${breedImg(s.breed, 30, 8)} ${b.n} · 今天卖完了</span>` : `<kbd>${k}</kbd> ${breedImg(s.breed, 40)} <b>${b.n}${c.dog ? '幼犬' : ''}</b> <span style="color:#d0702a;font-weight:bold">¥${b.price}</span> <small>${tags.length ? tags.join(' · ') : '性子平和'} · ${b.d}</small>`;};
    panel.innerHTML = `<b>${list.some(c => c.dog) ? '🐶' : '🐱'} ${list.map(c => c.b ? c.b.n : '空笼').join(' · ')}</b><br>` + list.map((c, k) => row(c, k + 1)).join('<br>') + '<br>' +
      (home ? `<small>买下送到「${ctx.pets.homeName(home)}」 · Esc 不买了</small>` : '<small style="color:#c0503a">先买一套房才能养（「房产」里看），一套家最多住 3 只</small>');
    panel.style.display = 'block'; open = {k: 'cage', list, home}; if (window.xmUI && xmUI.hold) xmUI.hold('petshop');}
  const GOODS = [['cat_kibble', 88, '猫粮三斤装', '鲜鸡肉配方 · 10 顿'], ['cat_wand', 32, '羽毛逗猫棒', '逗猫用'], ['dog_food', 98, '狗粮五斤装', '牛肉配方 · 10 顿'], ['dog_leash', 45, '牵引绳', '红色尼龙 · 带狗出门要用'], ['cat_carrier', 128, '猫包', '透气网窗 · 带猫出门要用'], ['pet_comb', 39, '宠物梳', '梳毛用，猫狗都能梳'], ['dog_ball', 25, '网球', '扔球用']];   // 窝、爬架、猫砂盆、玩具篮太大，网购送到家（手机「网购」→ 宠物）
  function openCounter() {const cnt = id => (G() && G().countItem ? G().countItem(id) : 0);
    panel.innerHTML = `<b>收银台 · 猫三狗四</b><br>` + GOODS.map(([id, p, n, d], k) => `<kbd>${k + 1}</kbd> ${itemImg(id)} ${n} ¥${p} <small>${d}${cnt(id) ? ` · 背包里有 ${cnt(id)}` : ''}</small>`).join('<br>') +
      `<br><small>手里 ¥${money()} · 猫粮 ${ctx.pets ? ctx.pets.kibble('cat') : 0} 顿 · 狗粮 ${ctx.pets ? ctx.pets.kibble('dog') : 0} 顿 · Esc 走开</small>`;
    panel.style.display = 'block'; open = {k: 'counter'}; if (window.xmUI && xmUI.hold) xmUI.hold('petshop');}
  function close() {panel.style.display = 'none'; open = null; if (window.xmUI && xmUI.release) xmUI.release('petshop');}
  function act(n) {const o = open; if (!o) return;
    if (o.k === 'counter') {const it = GOODS[n - 1]; if (!it) return;
      const r = G().consume({id: it[0], n: it[2], d: it[3], p: it[1], kind: 'bag', where: '猫三狗四宠物店', key: 'petshop·' + it[0]});
      if (!r.ok) {toast('钱不够', `要 ¥${it[1]}，手里 ¥${money()}`); return;} toast(`买了${it[2]}`, '进背包了'); openCounter(); return;}
    const c = o.list[n - 1]; if (!c || !c.b || !o.home) return; const s = stock()[c.i], b = BREED[s.breed]; if (s.sold) return;
    if (!ctx.pets.canAdd(o.home)) {toast('家里住不下了', '一套家最多 3 只'); close(); return;}
    if (!ctx.wallet.spend(b.price, '猫三狗四宠物店 · ' + b.n)) {toast('钱不够', `要 ¥${b.price}，手里 ¥${money()} · 去开网约车、送外卖挣点`); return;}
    const p = ctx.pets.add({breed: s.breed, traits: s.traits, home: o.home, from: 'shop'}); s.sold = true; save(); close(); ensure();
    panel.innerHTML = `<div style="display:flex;gap:12px;align-items:center">${breedImg(s.breed, 72, 14)}<div><b>领养成功 · ${b.n}「${p.name}」</b><br><small>${traitTags(s.traits).join(' · ')}</small><br><small>住进${ctx.pets.homeName(p.home)}</small></div></div>`;   // 领养卡（地编 12-13）
    panel.style.display = 'block'; clearTimeout(panel._t); panel._t = setTimeout(() => {if (!open) panel.style.display = 'none';}, 4000);
    toast(`${b.n}「${p.name}」到家了`, `住进${ctx.pets.homeName(p.home)} · 回家走近按 F ${b.kind === 'dog' ? '添狗粮、扔球、遛狗（要牵引绳）' : '添猫粮、逗猫、梳毛'}`);}
  addEventListener('keydown', e => {if (!open) return; const m = /^(?:Digit|Numpad)([1-7])$/.exec(e.code);
    if (m) {e.stopImmediatePropagation(); e.preventDefault(); act(+m[1]);} else if (e.code === 'Escape' || e.code === 'KeyF') {e.stopImmediatePropagation(); e.preventDefault(); close();}}, true);
  const pr = document.createElement('div'); pr.className = 'panel xprompt'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; pr.style.display = 'none'; document.body.appendChild(pr);
  let prK = '', near = null;
  const show = (a, b = '') => {const k = a ? a + b : ''; if (k === prK) return; prK = k; if (!a) {pr.style.display = 'none'; return;} pr.style.display = 'flex'; pr.querySelector('span').textContent = a; pr.querySelector('small').textContent = b;};
  addEventListener('keydown', e => {if (e.code !== 'KeyF' || e.repeat || open || !near || !(ctx.getMode && ctx.getMode() === 'walk')) return; e.stopImmediatePropagation(); e.preventDefault(); show();
    if (near === 'counter') openCounter(); else openCage(near);}, true);
  let look = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {const P = ctx.__P; if (!P) return; const d = Math.hypot(P.x - X, P.z - Z);
    const cam=ctx.camera.position;
    fittings.visible=(cam.x-X)**2+(cam.y-Y)**2+(cam.z-Z)**2<Math.max(172,132*(ctx.camera.zoom||1))**2;
    if (d < 40) for (const k in bodies) bodies[k].update(Math.min(dt || 0, .1));
    look -= dt; if (look > 0) return; look = .25;
    if (d < 60 && Math.abs(P.y - Y) < 20) ensure(); else if (d > 100) drop();
    near = null; if (open || d > 12 || !(ctx.getMode && ctx.getMode() === 'walk') || Math.abs(P.y - Y) > 1.5) {show(); return;}
    const [u, v] = W2L(P.x, P.z); let bd = 1.0, S = stock();
    for (const c of cages) {const dd = Math.hypot(u - c.stand[0], v - c.stand[1]); if (dd < bd) {bd = dd; near = c;}}
    if (Math.hypot(u - counter.stand[0], v - counter.stand[1]) < .9) near = 'counter';
    if (near === 'counter') show('收银台', '猫粮 · 狗粮 · 逗猫棒 · 牵引绳 · 猫包');
    else if (near) {const two = cages.filter(c => c.col === near.col).sort((a, b) => a.y - b.y); show(two.map(c => c.b ? `${c.b.n}${S[c.i].sold ? '（卖完）' : ' ¥' + c.b.price}` : '空笼').join(' / '), two.some(c => c.dog) ? '看看笼子里的小狗' : '看看笼子里的猫');}
    else show();
  });
  return ctx.petShop = {X, Z, Y, yaw, L2W, W2L, cages, bodies, stock, group: g, get near() {return near;}, get open() {return open;}};
}
