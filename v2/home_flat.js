import {fitted, fit, seal} from './interior_fit.js?v=1012';
import {renewed,bedroom,lounge} from './room_studio.js?v=1012';
import {crafted,finish,partKind,chairTrim,drawers,teaTrim,salon} from './home_craft.js?v=1012';
import {refinedHome, leafBlade, coast, rugPattern, stone} from './residence_finish.js?v=1012';
import {homeMirror} from './home_mirror.js?v=1012';
// ---------- 通用公寓室内（生图建模 · 房地产一期，2026-12-10）----------
// 一套房 = 一份数据：房间矩形、墙（带门洞、窗洞）、家具、交互点。莲坂两房、上城三房、湖畔四房都用它。
// 户型坐标 (u, v)：u 往右、v 往里（米），地板 y = 0。世界坐标：x = O.x + u·cos a − v·sin a，z = O.z − u·sin a − v·cos a
//   （a = 0 时 u 朝东、v 朝北）。three 里整组 rotation.y = a，组内坐标是 (u, y, −v)。
// 碰撞、地面：ctx.blockers / ctx.surfaces / ctx.freeZones；室内判断：ctx.homeFlats[id] = {name, inside(P)}（homes.js、indoor.js 用）
// 家具全用「按材质合批」的盒子、圆柱（InstancedMesh），一套房几十次绘制
// 交互（按 F）：床睡觉、灶台做饭（煮面 / 家常菜小游戏 homecook.js）、电视（media.js）、洗澡、冰箱（grocery.js）、泡茶、洗衣机……
//   没买的是样板间：能参观、开电视，睡觉做饭洗澡这些提示「买下后可用」
import {sharedUI} from './mall_act.js?v=1012';
import {crafted as fine1010} from './finish_carve.js?v=1012';
import {styledItem} from './finish_home.js?v=1012';
import {makeWarp, OLDHOME} from './home_plans.js?v=1012';
import {makePlayer, filmList} from './media.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
// 生图建模 12-12 室内质感（总策划：放大和质感一起做）：木地板换成错缝长条板（每块深浅不一、有木纹和板缝），
//   石材地面、金属、玻璃、亮面挂一张暖白环境图（RoomEnvironment 做一次 PMREM，全城公寓共用）才有反光；夜里反光跟着减弱；
//   客厅吊顶灯槽 trough()。?oldflatlook 看原来的样子
export const OLDLOOK = typeof location !== 'undefined' && /[?&]oldflatlook\b/.test(location.search);
const FLAT_ENV = new WeakMap();
function flatEnv(T, renderer) {if (FLAT_ENV.has(renderer)) return FLAT_ENV.get(renderer); let env = null;
  try {const room = new RoomEnvironment(renderer); room.traverse(o => {if (!o.isMesh) return; const m = o.material; if (m.isMeshBasicMaterial) m.color.set('#ffe9cc'); else if (m.color) m.color.multiplyScalar(.7);});
    const pm = new T.PMREMGenerator(renderer); env = pm.fromScene(room, .04).texture; pm.dispose(); room.traverse(o => {if (o.isMesh) {o.geometry.dispose(); o.material.dispose();}});} catch (e) {}
  FLAT_ENV.set(renderer, env); return env;}
const hex3 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
let LATEX = null;
function latexNormal(T, ctx) {if (LATEX) return LATEX; const N = 256, hgt = new Float32Array(N * N);
  for (let i = 0; i < 2600; i++) {const cx = Math.random() * N, cy = Math.random() * N, r = 2 + Math.random() * 5, a = (Math.random() - .3) * .8;
    for (let y = Math.floor(cy - r * 2); y <= cy + r * 2; y++) for (let x = Math.floor(cx - r * 2); x <= cx + r * 2; x++) {const d2 = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r); if (d2 > 4) continue; hgt[((y + N) % N) * N + (x + N) % N] += a * Math.exp(-d2);}}
  const [c, q] = ctx.cv(N, N), im = q.createImageData(N, N), H = (x, y) => hgt[((y + N) % N) * N + (x + N) % N];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {let nx = (H(x - 1, y) - H(x + 1, y)) * .9, ny = (H(x, y + 1) - H(x, y - 1)) * .9; const l = Math.hypot(nx, ny, 1), k = (y * N + x) * 4;
    im.data[k] = (nx / l * .5 + .5) * 255; im.data[k + 1] = (ny / l * .5 + .5) * 255; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255;}
  q.putImageData(im, 0, 0); const n = new T.CanvasTexture(c); n.wrapS = n.wrapT = T.RepeatWrapping; n.colorSpace = T.NoColorSpace;
  // 屋里主要靠环境光，法线图在环境光下几乎看不出来：同一张起伏再做一张环境遮蔽（凹处暗一点），环境光下也显纹路
  const [c2, q2] = ctx.cv(N, N), im2 = q2.createImageData(N, N); for (let i = 0; i < N * N; i++) {const v = Math.max(.62, Math.min(1, .9 + hgt[i] * .35)) * 255; im2.data[i * 4] = im2.data[i * 4 + 1] = im2.data[i * 4 + 2] = v; im2.data[i * 4 + 3] = 255;}
  q2.putImageData(im2, 0, 0); const ao = new T.CanvasTexture(c2); ao.wrapS = ao.wrapT = T.RepeatWrapping; ao.colorSpace = T.NoColorSpace; LATEX = {n, ao}; return LATEX;}
// 长条木地板：一张图 = size×size 米，12 排板（每排宽 size/12），每排两块错缝；每块颜色在 c1、c2 之间随机，带细木纹、偶尔一个疤，板缝深色
function woodPlanks(c1, c2) {const A = hex3(c1), B = hex3(c2); return (q, w, h) => {const rows = 12, rh = h / rows;
  for (let r = 0; r < rows; r++) {const off = Math.random() * w, y = r * rh;
    for (let j = 0; j < 2; j++) {const x0 = off + j * w / 2, len = w / 2, k = Math.random(), lj = .92 + Math.random() * .16, col = A.map((a, i) => Math.min(255, (a + (B[i] - a) * k) * lj) | 0);
      for (const sx of [0, -w]) {const X = x0 + sx; if (X > w || X + len < 0) continue; q.save(); q.beginPath(); q.rect(X, y, len, rh); q.clip();
        q.fillStyle = `rgb(${col})`; q.fillRect(X, y, len, rh);
        const gr = q.createLinearGradient(X, 0, X + len, 0); gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(.5, 'rgba(0,0,0,.04)'); gr.addColorStop(1, 'rgba(255,255,255,.03)'); q.fillStyle = gr; q.fillRect(X, y, len, rh);
        for (let g = 0; g < 9; g++) {const yy = y + rh * (.1 + .8 * Math.random()), amp = rh * (.04 + Math.random() * .12), ph = Math.random() * 6, fr = 2 + Math.random() * 4;
          q.strokeStyle = Math.random() < .7 ? `rgba(60,35,15,${.08 + Math.random() * .12})` : `rgba(255,240,215,${.06 + Math.random() * .08})`; q.lineWidth = .6 + Math.random() * 1.1; q.beginPath();
          for (let t = 0; t <= 24; t++) {const xx = X + len * t / 24, yv = yy + amp * Math.sin(ph + fr * t / 24 * 6.283); if (t) q.lineTo(xx, yv); else q.moveTo(xx, yv);} q.stroke();}
        if (Math.random() < .1) {const kx = X + len * (.15 + .7 * Math.random()), ky = y + rh / 2, rg = q.createRadialGradient(kx, ky, 0, kx, ky, rh * .35); rg.addColorStop(0, 'rgba(70,40,15,.28)'); rg.addColorStop(1, 'rgba(70,40,15,0)'); q.fillStyle = rg; q.fillRect(kx - rh, y, rh * 2, rh);}
        q.fillStyle = 'rgba(45,28,12,.55)'; q.fillRect(X, y, 1.5, rh); q.restore();}}
    q.fillStyle = 'rgba(45,28,12,.5)'; q.fillRect(0, y, w, 1.5); q.fillStyle = 'rgba(255,245,230,.12)'; q.fillRect(0, y + 1.5, w, 1);}};}

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const DIRS = {N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0]};

// ---------- 房子放大（生图建模 12-12，总策划「我的房产还是很小，看起来很狭窄」）----------
// 户型坐标照旧写（老尺寸），makeWarp 把它换成放大后的坐标：墙线 × k；离墙线 R 米以内的东西「贴着那面墙」（和墙的距离不变），
// 别的按比例往外挪、大小不变（家具不放大，屋子中间空出来）。一段东西两头都贴墙（地板、天花、墙、墙砖）就跟着拉长。
// 门：宽至少 0.9、高 2.1，不拉长；窗、宽于 1.4 米的门洞按比例放大。rigid(u, v, fn)：一组家具（床 + 床头柜、L 形橱柜）整组平移。
// k = 1 时什么都不变。楼外壳（各 home_*.js）用同一个 W，外立面窗户和室内对得上。
export {makeWarp, OLDHOME};
// 进了房子：近裁剪面 0.1（main.js 每帧按走路设 0.3；这里在真正画之前再改一次，出门就不管了）
let nearHooked = false;
function hookNear(ctx) {if (nearHooked || !ctx.scene) return; nearHooked = true; const sc = ctx.scene, prev = sc.onBeforeRender;
  sc.onBeforeRender = function (r, s, cam, ...a) {if (prev) prev.call(this, r, s, cam, ...a);
    const P = ctx.__P, fl = ctx.homeFlats; if (!P || !fl || !cam || cam !== ctx.camera || !(ctx.getMode && ctx.getMode() === 'walk')) return;
    let inn = false; for (const id in fl) if (fl[id].warped && fl[id].inside(P)) {inn = true; break;}
    if (inn && cam.near !== .1) {cam.near = .1; cam.updateProjectionMatrix();}};}
// 第一次用放大后的房子：先把和家有关的存档备份一份到 xm.homes.bak（总策划 12-12：湖畔是现在住的家，换算之前先备份）
function backupHomes() {try {if (localStorage.getItem('xm.homes.bak')) return; const o = {t: Date.now(), v: 759};
  for (let i = 0; i < localStorage.length; i++) {const key = localStorage.key(i); if (/^xm\.(homes?|life|pets?|petbox|jinshang)/.test(key)) o[key] = localStorage.getItem(key);}
  localStorage.setItem('xm.homes.bak', JSON.stringify(o));} catch (e) {}}

export function makeFlat(ctx, S) {
  const {THREE: T, scene} = ctx;
  const WP = S.warp || makeWarp(1); if (WP.k !== 1) {backupHomes(); hookNear(ctx);}
  // 生图建模 12-12 室内光（S.mood，先在别墅试；?oldmood 看原来）：墙角 / 家具底下烘一张接触阴影贴图；白天离窗越远越暗；灯槽、落地灯边上一圈暖光
  const MOOD = !OLDLOOK && !!S.mood && !/[?&]oldmood\b/.test(location.search), AOW = [], FLR = [], WINS = [];
  if (S.bb && WP.k !== 1) {const [a, c] = WP.eu(S.bb[0], S.bb[2]), [b, d] = WP.ev(S.bb[1], S.bb[3]); S.bb = [a, b, c, d];}
  const PROBE = S.probe ? [WP.u(S.probe[0]), WP.v(S.probe[1])] : null;   // 反光探头位置（户型坐标，放大前），默认房子中间
  if (WP.k !== 1) {S.W = WP.u(S.W); S.D = WP.v(S.D);}
  const O = S.O, ca = Math.cos(O.a), sa = Math.sin(O.a), Y = O.y, H = S.H || 2.8;
  const L2W = (u, v) => [O.x + u * ca - v * sa, O.z - u * sa - v * ca];
  const W2L = (x, z) => {const dx = x - O.x, dz = z - O.z; return [dx * ca - dz * sa, -dx * sa - dz * ca];};
  const g = new T.Group(); g.position.set(O.x, Y, O.z); g.rotation.y = O.a; g.visible = false; g.name = 'home_' + S.id; scene.add(g);
  const UI = sharedUI(ctx), toast = (a, b = '') => ctx.toast && ctx.toast(a, b);

  // ---- 材质 ----
  const MC = new Map(), WARM = [];   // WARM：天黑开灯时一起往暖色里调的材质（墙、地、家具；不含灯、玻璃）
  const M = (c, o = {}) => {const k = c + JSON.stringify(o); let m = MC.get(k); if (m) return m;
    m = new T.MeshStandardMaterial({color: c, roughness: o.r ?? .75, metalness: o.m ?? 0, emissive: o.e || '#000000', emissiveIntensity: o.ei ?? 0, transparent: !!o.op, opacity: o.op ?? 1, depthWrite: !o.op, side: o.ds ? T.DoubleSide : T.FrontSide});
    m.userData.toy = true; if (!o.op && !o.e) WARM.push(m); if (!o.op && !o.e && !o.ds) m.userData.plain = [c, o.r ?? .75, o.m ?? 0]; MC.set(k, m); return m;};
  const tex = (w, h, draw, rep = [1, 1]) => {const [c, q] = ctx.cv(w, h); draw(q, w, h); const t = ctx.ctex(c, true); t.repeat.set(rep[0], rep[1]); return t;};
  const TM = (t, o = {}) => {const m = new T.MeshStandardMaterial({map: t, roughness: o.r ?? .7, metalness: o.m ?? 0, side: o.ds ? T.DoubleSide : T.FrontSide}); m.userData.toy = true; WARM.push(m); return m;};
  // 地面：瓷砖（size 米一块）、小地砖、水磨石、木地板。瓷砖一张贴图画 2×2 块：每块深浅略不同、有斑点，砖缝是一圈深色细线
  const grid2 = (c1, c2, n, spk, gw) => (q, w, h) => {const s = w / 2;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {q.fillStyle = c1; q.fillRect(i * s, j * s, s, s); q.fillStyle = `rgba(${(i + j) % 2 ? '255,255,255' : '90,70,50'},${.03 + ((i * 2 + j) % 3) * .015})`; q.fillRect(i * s, j * s, s, s);
      const gr = q.createLinearGradient(i * s, j * s, i * s + s, j * s + s); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.04)'); q.fillStyle = gr; q.fillRect(i * s, j * s, s, s);}
    for (let i = 0; i < n; i++) {q.fillStyle = `rgba(${spk},${Math.random() * .07})`; q.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2 + Math.random() * 2);}
    q.fillStyle = c2; for (let k = 0; k < 2; k++) {q.fillRect(k * s, 0, gw, h); q.fillRect(0, k * s, w, gw);} q.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 2; k++) {q.fillRect(k * s + gw, 0, 1, h); q.fillRect(0, k * s + gw, w, 1);}};
  const FLOOR = {
    tile: (c1 = '#e6dccb', c2 = '#a89c86', size = .6) => ({size: size * 2, draw: grid2(c1, c2, 1400, '120,100,70', 3)}),
    stile: (c1 = '#e9ebe8', c2 = '#9da3a1', size = .3) => ({size: size * 2, draw: grid2(c1, c2, 500, '90,90,90', 4)}),
    terr: (c1 = '#cfcbc2', size = 1.2) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h); const C = ['#8f8a80', '#f2efe8', '#6d6a64', '#b9a990', '#a7b3ad']; for (let i = 0; i < 2200; i++) {q.fillStyle = C[i % C.length]; const r = 1 + Math.random() * 3.5; q.beginPath(); q.arc(Math.random() * w, Math.random() * h, r, 0, 6.283); q.fill();}}}),
    wood: (c1 = '#b98b5e', c2 = '#8a6040', size = 1.2) => ({size, draw: (q, w, h) => {const n = 8; for (let i = 0; i < n; i++) {q.fillStyle = i % 2 ? c1 : c2; q.globalAlpha = 1; q.fillRect(0, i * h / n, w, h / n); q.globalAlpha = .18; for (let k = 0; k < 14; k++) {q.fillStyle = '#5a3a20'; q.fillRect(Math.random() * w, i * h / n + Math.random() * h / n, 40 + Math.random() * 80, 1.5);} q.globalAlpha = 1; q.fillStyle = 'rgba(40,25,10,.5)'; q.fillRect(0, i * h / n, w, 2); q.fillRect(((i * 37) % 10) / 10 * w, i * h / n, 2, h / n);}}}),
    // 水泥找平地（毛坯房）：灰色斑驳、抹子印、零星细裂缝，没有砖缝
    cement: (c1 = '#a8a49c', c2 = '#8e8a83', size = 2.4) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '60,58,54' : '235,232,225'},${Math.random() * .07})`; const r = 4 + Math.random() * 22; q.beginPath(); q.arc(Math.random() * w, Math.random() * h, r, 0, 7); q.fill();}
      q.strokeStyle = 'rgba(255,255,255,.05)'; q.lineWidth = 6; for (let i = 0; i < 14; i++) {const x = Math.random() * w, y = Math.random() * h; q.beginPath(); q.arc(x, y, 30 + Math.random() * 40, Math.random() * 3, Math.random() * 3 + 1.5); q.stroke();}
      q.strokeStyle = c2; q.lineWidth = 1; q.globalAlpha = .5; for (let i = 0; i < 3; i++) {let x = Math.random() * w, y = Math.random() * h; q.beginPath(); q.moveTo(x, y); for (let k = 0; k < 6; k++) {x += (Math.random() - .5) * 40; y += (Math.random() - .5) * 40; q.lineTo(x, y);} q.stroke();} q.globalAlpha = 1;}}),
    stone: (c1 = '#e4e0d8', c2 = '#c9c3b8', size = 1.2) => ({size, draw: (q, w, h) => {q.fillStyle = c1; q.fillRect(0, 0, w, h); q.globalAlpha = .25; for (let i = 0; i < 40; i++) {q.strokeStyle = i % 2 ? '#a8a092' : '#ffffff'; q.lineWidth = 1 + Math.random() * 2; q.beginPath(); let x = Math.random() * w, y = Math.random() * h; q.moveTo(x, y); for (let k = 0; k < 5; k++) {x += (Math.random() - .3) * 60; y += (Math.random() - .5) * 30; q.lineTo(x, y);} q.stroke();} q.globalAlpha = 1; q.strokeStyle = c2; q.lineWidth = 2; q.strokeRect(0, 0, w, h);}}),
  };
  const floorMat = new Map();
  // 4 块对纹石板，纹理只在房子首次加载时生成。
  function stoneSlabs(base='#e4e0d8',seam='#c9c3b8',size=1.2){
    return {size:size*2,res:512,draw:(q,w,h)=>{
      const n=w/2;
      q.fillStyle=base;q.fillRect(0,0,w,h);
      for(let i=0;i<9;i++){
        const x=(i*81.2)%n,y=(i*112.4)%n;
        const grad=q.createRadialGradient(x,y,0,x,y,96);
        grad.addColorStop(0,i%2?'rgba(98,84,72,.08)':'rgba(255,251,244,.14)');grad.addColorStop(1,'transparent');
        q.fillStyle=grad;q.fillRect(0,0,n,n);
      }
      for(let i=0;i<7;i++){
        q.beginPath();
        for(let x=-2;x<=n+3;x+=2){
          const y=17+i*48-.39*x+14*Math.sin(x*.034+i)+5*Math.sin(x*.077+3*i)+Math.sin(x*.87+i*17);
          q.lineTo(x,y);
        }
        for(const [width,color] of [[7,'rgba(99,86,75,.045)'],[2,'rgba(255,252,244,.21)'],[.8,'rgba(122,97,73,.26)']]){q.strokeStyle=color;q.lineWidth=width;q.stroke();}
      }
      q.save();q.translate(w,0);q.scale(-1,1);q.drawImage(q.canvas,0,0,n,n,0,0,n,n);q.restore();
      q.save();q.translate(0,h);q.scale(1,-1);q.drawImage(q.canvas,0,0,w,n,0,0,w,n);q.restore();
      q.fillStyle=seam;for(const at of [0,n]){q.fillRect(at,0,1.25,h);q.fillRect(0,at,w,1.25);}
    }};
  }
  const floorOf = (k, a = []) => {const key = k + a.join(); let f = floorMat.get(key); if (!f) {let d = FLOOR[k](...a);
      if (refinedHome && k === 'cement') d={size:2.4,res:256,draw:(q,w,h)=>{
        q.fillStyle='#c2beb4';q.fillRect(0,0,w,h);
        for(let i=0;i<2900;i++){q.fillStyle=i%2?'#7469551a':'#f1eee935';q.fillRect((i*47.51)%w,(i*i*71.83)%h,1.3,1.2);}
        q.fillStyle='#998f8266';q.fillRect(0,0,w,1);q.fillRect(0,0,1,h);
      }};
      if (refinedHome && S.id==='lianban' && k==='tile') d={size:1.2,res:256,draw:stone};
       if (k === 'stone' && !OLDLOOK) d=stoneSlabs(...a); if (k === 'wood' && !OLDLOOK) d = {size: (a[2] ?? 1.2) * 2, res: 512, draw: woodPlanks(a[0] || '#b98b5e', a[1] || '#8a6040')}; f = {size: d.size, t: tex(d.res || 256, d.res || 256, d.draw)}; floorMat.set(key, f);} return f;};

  // 墙：一张竖向贴图（下面墙裙、上面白漆），uv 用米，repeat.y = 1/H；外墙面单独一张（瓷砖 / 涂料）
  const st = S.style || {};
  // 一张贴图横向 = 1 米：墙漆有大块的浅色斑驳、细颗粒，下面墙裙是油漆（亮一点、有一道收边线），越靠地面越旧
  const wallT = tex(128, 512, (q, w, h) => {q.fillStyle = st.paint || '#f2efe8'; q.fillRect(0, 0, w, h);
    const blot = (y0, y1, n, a) => {for (let i = 0; i < n; i++) {const x = Math.random() * w, y = y0 + Math.random() * (y1 - y0), r = 10 + Math.random() * 40, gr = q.createRadialGradient(x, y, 0, x, y, r); const c = Math.random() < .5 ? '0,0,0' : '255,255,255'; gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); q.fillStyle = gr; for (const dx of [-w, 0, w]) {q.save(); q.translate(dx, 0); q.fillRect(x - r, y - r, r * 2, r * 2); q.restore();}}};
    blot(0, h, 30, st.age ?? .035); for (let i = 0; i < 1600; i++) {q.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .045})`; q.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);}
    if (st.skirt) {const k = h * (1 - (st.skirtH || 1.05) / H); q.fillStyle = st.skirt; q.fillRect(0, k, w, h - k); blot(k, h, 14, .03); const gr = q.createLinearGradient(0, k, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.08)'); q.fillStyle = gr; q.fillRect(0, k, w, h - k);
      q.fillStyle = 'rgba(0,0,0,.28)'; q.fillRect(0, k - 3, w, 3); q.fillStyle = 'rgba(255,255,255,.3)'; q.fillRect(0, k, w, 1);}
    const gr = q.createLinearGradient(0, h * .7, 0, h); gr.addColorStop(0, 'rgba(60,50,40,0)'); gr.addColorStop(1, `rgba(60,50,40,${st.age ? st.age * 1.5 : .05})`); q.fillStyle = gr; q.fillRect(0, h * .7, w, h * .3);
    if (st.base) {q.fillStyle = st.base; q.fillRect(0, h - h * .1 / H, w, h);}}, [1, 1 / H]);
  wallT.wrapS = T.RepeatWrapping; const wallM = TM(wallT, {r: .85});
  // 乳胶漆的细微起伏（滚筒留下的橘皮纹）：一张 1 米见方的法线图，几千个模糊的小鼓包求梯度；全城公寓共用一张
  if (!OLDLOOK) {const lt = latexNormal(T, ctx); wallM.normalMap = lt.n; wallM.normalScale.set(.8, .8); wallM.aoMap = lt.ao; wallM.aoMapIntensity = .28; wallM.roughness = .9;}
  const outM = st.outer ? TM(st.outer(), {r: .8}) : wallM;

  // ---- 合批：盒子、圆柱、球 ----
  const BAT = new Map(), unit = {box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(.5, 12, 8), cone: new T.CylinderGeometry(.3, .5, 1, 14), flat: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)}, cylG = n => unit['c' + n] || (unit['c' + n] = new T.CylinderGeometry(.5, .5, 1, n));
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();
  // 纯色材质（M 出来的、不透明不发光）按「几何体 + 粗糙度」合成一批，颜色放进每个实例（instanceColor），一套房十来批
  const BASE = new Map(), baseOf = (r, mt, kind) => {const k = r + '|' + mt + '|' + kind; let m = BASE.get(k); if (!m) {m = new T.MeshStandardMaterial({color: '#ffffff', roughness: r, metalness: mt}); m.userData.toy = true; if(kind) finish(T,kind,m); WARM.push(m); BASE.set(k, m);} return m;};
  const AOB = [];   // 接触阴影用：贴地 / 离地不高的零件（户型坐标 u0, u1, y0, y1, v0, v1）
  const push = (geo, mat, x, y, z, sx, sy, sz, ry = 0) => {if (MOOD && !mat.transparent && y - sy / 2 < .9 && sy > .03 && sy < 2.7) {const hu = Math.abs(Math.cos(ry)) * sx / 2 + Math.abs(Math.sin(ry)) * sz / 2, hv = Math.abs(Math.sin(ry)) * sx / 2 + Math.abs(Math.cos(ry)) * sz / 2; AOB.push([x - hu, x + hu, y - sy / 2, y + sy / 2, -z - hv, -z + hv]);}const pl = mat.userData.plain, bm = pl ? baseOf(pl[1], pl[2], crafted && partKind(unit,geo,mat,sx,sy,sz)) : mat, k = geo.uuid + bm.uuid; let b = BAT.get(k); if (!b) BAT.set(k, b = {geo, mat: bm, m: [], c: pl ? [] : null});
    q4.setFromAxisAngle(v3.set(0, 1, 0), ry); m4.compose(v3.set(x, y, z), q4, s3.set(sx, sy, sz)); b.m.push(m4.clone()); if (b.c) b.c.push(pl[0]);};
  const mat = c => typeof c === 'string' ? M(c) : c;
  const B = (u0, u1, y0, y1, v0, v1, c) => push(unit.box, mat(c), (u0 + u1) / 2, (y0 + y1) / 2, -(v0 + v1) / 2, Math.abs(u1 - u0), Math.abs(y1 - y0), Math.abs(v1 - v0));
  // 坐垫、床头和软包使用同一个圆角网格，仍按颜色实例化。
  const padded = (u0,u1,y0,y1,v0,v1,c) => push(unit.pad ||= new RoundedBoxGeometry(1,1,1,2,.106),
    mat(c),(u0+u1)/2,(y0+y1)/2,-(v0+v1)/2,Math.abs(u1-u0),y1-y0,Math.abs(v1-v0));
  const Cy = (u, v, r, y0, y1, c, n = 12) => push(cylG(n), mat(c), u, (y0 + y1) / 2, -v, r * 2, y1 - y0, r * 2);
  const Sp = (u, y, v, r, c, sy = 1) => push(unit.sph, mat(c), u, y, -v, r * 2, r * 2 * sy, r * 2);
  const one = (geo, m, u, y, v, ry = 0) => {const o = new T.Mesh(geo, m); o.position.set(u, y, -v); o.rotation.y = ry; g.add(o); return o;};
  const E = (u, y, v, su, sy, sv, c) => push(unit.sph, mat(c), u, y, -v, su, sy, sv);                 // 椭球：枕头、靠垫、被子鼓起来那块
  const Cn = (u, v, r, y0, y1, c) => push(unit.cone, mat(c), u, (y0 + y1) / 2, -v, r * 2, y1 - y0, r * 2);   // 圆台：灯罩、碗、桶（上口是下口的 0.6）

  // ---- 灯：白天灯管只是白的，天黑了发暖光；灯下地面一圈暖色光晕、白天窗户透进来的亮斑（都是叠加的贴花，不加实时光源）----
  const lampM = new T.MeshStandardMaterial({color: '#fbf6ea', emissive: '#ffd9a0', emissiveIntensity: .2, roughness: .4}); lampM.userData.toy = true;
  const shadeM = new T.MeshStandardMaterial({color: '#efe2c4', emissive: '#ffcf8a', emissiveIntensity: .1, roughness: .8, side: T.DoubleSide}); shadeM.userData.toy = true;
  const blobT = (() => {const [c, q] = ctx.cv(128, 128), gr = q.createRadialGradient(64, 64, 4, 64, 64, 63); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); return ctx.ctex(c, false);})();
  const softT = (() => {const [c, q] = ctx.cv(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {const e = Math.min(x, 127 - x, y, 127 - y) / 26, a = Math.min(1, e) * (1 - y / 190); q.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; q.fillRect(x, y, 1, 1);} return ctx.ctex(c, false);})();
  const addM = (t, c, add = true) => {const m = new T.MeshBasicMaterial({map: t, color: c, transparent: true, opacity: 0, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); m.userData.toy = true; return m;};
  const poolM = addM(blobT, '#ffb766'), dayM = addM(softT, '#ffd890', false), shaftM = addM(softT, '#ffd48a');
  shaftM.side = T.DoubleSide;   // 白天的亮斑用普通混合（地砖本来就亮，叠加看不出来）：往暖白里拉
  const pool = (u, v, r = 1.3) => {push(unit.flat, poolM, u, .01, -v, r * 2, 1, r * 2); lightAt(u, v, Math.max(2.6, r * 2.2));};
  const nightK = () => {const n = ctx.U && ctx.U.uNight ? ctx.U.uNight.value : 0; return Math.min(1, Math.max(0, (n - .3) / .5));};
  // ---- 室内灯光（v692）：只照这套房子自己的材质，不改全局环境光和曝光，所以窗外的城市、湖还是真的夜景 ----
  // 每盏灯（吸顶灯、灯管、落地灯）在户型坐标里记一个点；着色器里按距离衰减算一圈暖光，再加一层淡的「满屋亮」，都只在房子包围盒 S.bb 里
  const LIT = {on: true}, LP = [], NL = 32, HL = {uHL: {value: 0}, uHInv: {value: new T.Matrix4()}, uHBox: {value: new T.Vector4()}, uHY: {value: new T.Vector2(-.3, H + .3)}, uHP: {value: Array.from({length: NL}, () => new T.Vector4())}, uHN: {value: 0}};
  Object.assign(HL, {uMood: {value: new T.Vector4(MOOD ? 1 : 0, H, 0, 0)}, uWin: {value: Array.from({length: 16}, () => new T.Vector4())}, uWN: {value: 0}});
  const litPatch = m => {if (!m || !m.isMeshStandardMaterial || m.userData.homeLit || m.transparent || m === lampM || m === shadeM) return; m.userData.homeLit = true; const before = m.onBeforeCompile, ck = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (sh, r) => {if (before) before.call(m, sh, r); Object.assign(sh.uniforms, HL);
      sh.vertexShader = 'varying vec3 vHL;\nuniform mat4 uHInv;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        {vec4 hw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        hw = instanceMatrix * hw;
        #endif
        vHL = (uHInv * modelMatrix * hw).xyz;}`);
      sh.fragmentShader = `varying vec3 vHL; uniform float uHL; uniform vec4 uHBox; uniform vec2 uHY; uniform vec4 uHP[${NL}]; uniform int uHN; uniform vec4 uMood; uniform vec4 uWin[16]; uniform int uWN;\n` + sh.fragmentShader.replace('#include <lights_fragment_end>', `
        #ifdef RE_IndirectDiffuse
        if (uMood.x > .5) {vec2 q = vec2(vHL.x, -vHL.z); float inB = step(uHBox.x, q.x) * step(q.x, uHBox.z) * step(uHBox.y, q.y) * step(q.y, uHBox.w) * step(uHY.x, vHL.y) * step(vHL.y, uHY.y);
          if (inB > .5) {float dw = 99.; for (int i = 0; i < 16; i++) {if (i >= uWN) break; vec4 s = uWin[i]; vec2 ab = s.zw - s.xy; float t = clamp(dot(q - s.xy, ab) / max(dot(ab, ab), 1e-4), 0., 1.); dw = min(dw, length(q - s.xy - ab * t));}
            float fd = uWN > 0 ? mix(1.0, .6, smoothstep(.3, 5.0, dw)) : .8;   // v775：衰减减半（总策划：白天别发暗）
            vec3 nl = normalize(cross(dFdx(vHL), dFdy(vHL))); float vert = 1. - step(.5, abs(nl.y));
            float ao = 1. - vert * (.3 * (1. - smoothstep(0., .6, vHL.y)) + .16 * smoothstep(uMood.y - .45, uMood.y, vHL.y));
            float kk = mix(1., fd, uMood.z); if (nl.y < -.5) kk = mix(1., kk, .25);   // 天花保持接近白
            float alb = dot(material.diffuseColor, vec3(.3, .59, .11)); kk *= 1. + .45 * uMood.z * (1. - smoothstep(.04, .28, alb));   // 深色大面（岩板、深木）补一点光
            kk *= ao; irradiance *= kk; iblIrradiance *= kk;
            #ifdef RE_IndirectSpecular
            radiance *= mix(1., kk, .4);
            #endif
            
            if (uMood.w > .001) {float Lg = 0.; for (int i = 0; i < ${NL}; i++) {if (i >= uHN) break; vec4 p = uHP[i]; float d = length(vec3(q.x - p.x, (vHL.y - p.z) * .7, q.y - p.y)); Lg += 1. - smoothstep(.15, p.w * .75, d);} irradiance += vec3(1., .74, .48) * uMood.w * Lg;}}}
        if (uHL > .001) {vec2 q = vec2(vHL.x, -vHL.z); float inB = step(uHBox.x, q.x) * step(q.x, uHBox.z) * step(uHBox.y, q.y) * step(q.y, uHBox.w) * step(uHY.x, vHL.y) * step(vHL.y, uHY.y);
          float L = uMood.x > .5 ? .26 : .45; for (int i = 0; i < ${NL}; i++) {if (i >= uHN) break; vec4 p = uHP[i]; float d = length(vec3(q.x - p.x, (vHL.y - p.z) * .6, q.y - p.y)); L += (uMood.x > .5 ? 1.6 : 1.25) * (1. - smoothstep(.3, p.w, d));}
          irradiance += vec3(1., .87, .7) * uHL * inB * L * 2.4;}
        #endif
        #include <lights_fragment_end>`);};
    m.customProgramCacheKey = () => ck() + '|homeLit'; m.needsUpdate = true;};
  const lightAt = (u, v, r = 3.2, y = H - .1) => LP.push([u, v, y, r]);
  let lastK = -1; const warmC = new T.Color();
  const lightUpdate = () => {if (MOOD) {const dk = 1 - nightK(); HL.uMood.value.z = dk; HL.uMood.value.w = LIT.on ? .3 * dk : 0;} const k = nightK() * (LIT.on ? 1 : 0); HL.uHL.value = k; if (Math.abs(k - lastK) < .01) return; lastK = k; lampM.emissiveIntensity = .2 + 1.4 * k; warmC.setRGB(1, 1 - .1 * k, 1 - .24 * k); for (const m of WARM) {if (!m.userData.base) m.userData.base = m.color.clone(); m.color.copy(m.userData.base).multiply(warmC);} shadeM.emissiveIntensity = .1 + 1.2 * k; poolM.opacity = .5 * k; dayM.opacity = .6 * (1 - k); shaftM.opacity = .3 * (1 - k);};

  // ---- 走得到的地方、碰撞块、交互点 ----
  const WALK = [], SOLID = [], IA = [];
  const addWalk = (u0, v0, u1, v1) => WALK.push([Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1)]);
  const addSolid = (u0, v0, u1, v1, y0 = 0, y1 = H) => SOLID.push([Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1), y0, y1]);
  const inR = (r, u, v) => u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3];
  const walkable = (u, v) => WALK.some(r => inR(r, u, v));

  // 家具局部坐标：x 往右、z 往前（家具正面朝的方向），原点 = 靠墙那条边的中点
  const luxe = /^(taiwan|hupan|shangcheng)/.test(S.id);
  const trim = M(luxe?'#d6ad70':'#ab8860',{r:.32,m:.52});
  function fr(u, v, dir = 'N') {const [fu, fv] = DIRS[dir], ru = fv, rv = -fu;
    const p = (x, z) => [u + x * ru + z * fu, v + x * rv + z * fv];
    const rect = (x0, x1, z0, z1) => {const [a, b] = p(x0, z0), [c, d] = p(x1, z1); return [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)];};
    return {p, dir, luxe, trim, H,
      furnishing:(make,...args)=>make(g,u,0,-v,faceY(dir),...args), single: S.id==='shangcheng'||S.id==='hupan',
      foliage: (x,z,y,s,leaf) => {
        const [a,b]=p(x,z);
        unit.blade ||= leafBlade(T);
        Cy(a,b,.142*s,y+.31*s,y+.315*s,'#463624',12);
        Cy(a,b,.014*s,y+.312*s,y+.64*s,'#54643b',8);
        for(let k=0;k<23;k++){
          const phi=k*2.39996, t=k/22;
          const m=mat([leaf,'#427258','#719755','#345d41'][k%4]);
          push(unit.blade,m,a,y+(.315+t*.32)*s,-b,s*(.115-.04*t),s*(.16+.21*t),s*(1.24-.67*t),phi);
        }
      },
      woven: (w,d,c) => {
        const [a,b]=p(0,d/2);
        const t=tex(256,256,(q,W,H)=>rugPattern(q,W,H,c,'#e3cba0'));
        const plane=new T.PlaneGeometry(w,d).rotateX(-Math.PI/2);
        one(plane,TM(t,{r:.96}),a,.012,b,faceY(dir));
      },
      pad: (x0,x1,y0,y1,z0,z1,c) => {const [a,b,cc,d]=rect(x0,x1,z0,z1);padded(a,b,y0,y1,cc,d,c);},
      sink: (x,y,z) => {
        // 陶瓷内外壁、卷边和排水口共用旋转剖面。
        const [a,b]=p(x,z), profile=[[0,0],[.114,0],[.16,.014],[.193,.046],[.214,.094],[.213,.108],[.201,.11],[.19,.085],[.162,.048],[.104,.022],[.024,.017],[0,.017]];
        unit.basin ||= new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),32);
        push(unit.basin,M('#fcfaf6',{r:.24,ds:true}),a,y,-b,fu?.78:1,1,fu?1:.78);
        Cy(a,b,.021,y+.017,y+.019,M('#92785d',{r:.3,m:.45}),16);
      },
      mirror: (x0,x1,y0,y1,z) => {
        const [a,b]=p((x0+x1)/2,z);
        const trim=M('#be9b68',{r:.31,m:.46});
        for(const [l,r,lo,hi] of [[x0-.012,x0,y0,y1],[x1,x1+.012,y0,y1],[x0-.012,x1+.012,y0-.012,y0],[x0-.012,x1+.012,y1,y1+.012]]){
          const [a0,a1,b0,b1]=rect(l,r,z-.01,z+.003);B(a0,a1,lo,hi,b0,b1,trim);
        }
        return homeMirror(ctx,g,a,(y0+y1)/2,-b,Math.atan2(fu,-fv),x1-x0,y1-y0);
      },
      B: (x0, x1, y0, y1, z0, z1, c) => {const [a, b, cc, d] = rect(x0, x1, z0, z1); B(a, b, y0, y1, cc, d, c);},
      C: (x, z, r, y0, y1, c, n) => {const [a, b] = p(x, z); Cy(a, b, r, y0, y1, c, n);},
      S: (x, y, z, r, c, sy) => {const [a, b] = p(x, z); Sp(a, y, b, r, c, sy);},
      E: (x, y, z, sx, sy, sz, c) => {const [a, b] = p(x, z); if (fu) E(a, y, b, sz, sy, sx, c); else E(a, y, b, sx, sy, sz, c);},
      N: (x, z, r, y0, y1, c) => {const [a, b] = p(x, z); Cn(a, b, r, y0, y1, c);},
      lit: lampM, shade: shadeM, light: (x, z, r = 2.6, y = 1.3) => {const [a, b] = p(x, z); lightAt(a, b, r, y);},
      solid: (x0, x1, z0, z1, y1 = H) => {const [a, b, cc, d] = rect(x0, x1, z0, z1); addSolid(a, cc, b, d, 0, y1);},
      ry: Math.atan2(fu, fv)};}

  // ---- 地板、天花 ----
  function floor(u0, v0, u1, v1, kind, args = [], y = 0) {const F = floorOf(kind, args), w = Math.abs(u1 - u0), d = Math.abs(v1 - v0), t = F.t.clone(); t.needsUpdate = true; t.repeat.set(w / F.size, d / F.size);
    const FM = TM(t, {r: OLDLOOK ? (kind === 'wood' ? .55 : kind === 'stone' ? .3 : .5) : (kind === 'wood' ? .42 : kind === 'stone' ? .16 : kind === 'cement' || kind === 'terr' ? .8 : .32)}); if (!OLDLOOK) FM.userData.refl = 0;   // 地面不挂环境图（白地面映白墙反而发灰），靠低粗糙度接太阳高光 + 窗前倒影 sheen
    const o = one(new T.PlaneGeometry(w, d), FM, (u0 + u1) / 2, y + .002, (v0 + v1) / 2); o.rotation.x = -Math.PI / 2; o.receiveShadow = true; if (!y) FLR.push([Math.min(u0, u1), Math.min(v0, v1), Math.max(u0, u1), Math.max(v0, v1)]);}
  // 吊顶灯槽：沿房间四周一圈下吊 drop、宽 w 的石膏板，里口一条暖光灯带（lampM，夜里跟着亮），灯带上方天花一道淡淡的光晕
  let washM = null; const WASH = [];
  function trough(u0, v0, u1, v1, o = {}) {if (OLDLOOK) return; const w = o.w ?? .45, dr = o.drop ?? .14, c = o.c || '#f6f4ef', y0 = H - dr; [u0, u1] = [Math.min(u0, u1), Math.max(u0, u1)]; [v0, v1] = [Math.min(v0, v1), Math.max(v0, v1)];
    B(u0, u1, y0, H - .002, v0, v0 + w, c); B(u0, u1, y0, H - .002, v1 - w, v1, c); B(u0, u0 + w, y0, H - .002, v0 + w, v1 - w, c); B(u1 - w, u1, y0, H - .002, v0 + w, v1 - w, c);
    const lip = (a0, a1, b0, b1) => {const m = one(new T.BoxGeometry(Math.max(.02, a1 - a0), .025, Math.max(.02, b1 - b0)), lampM, (a0 + a1) / 2, y0 + .03, (b0 + b1) / 2);};
    if (MOOD) for (const [a0, a1, b, alongU] of [[u0 + w, u1 - w, v0 + w + .25, 1], [u0 + w, u1 - w, v1 - w - .25, 1], [v0 + w, v1 - w, u0 + w + .25, 0], [v0 + w, v1 - w, u1 - w - .25, 0]]) {const n = Math.max(1, Math.round((a1 - a0) / 2.6)); for (let i = 0; i < n; i++) {const a = a0 + (i + .5) * (a1 - a0) / n; alongU ? lightAt(a, b, 1.9, H - .25) : lightAt(b, a, 1.9, H - .25);}}
    lip(u0 + w, u1 - w, v0 + w, v0 + w + .02); lip(u0 + w, u1 - w, v1 - w - .02, v1 - w); lip(u0 + w, u0 + w + .02, v0 + w, v1 - w); lip(u1 - w - .02, u1 - w, v0 + w, v1 - w);
    if (!washM) {const wt = tex(8, 64, (q, W, Hh) => {const gr = q.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, 'rgba(255,214,160,1)'); gr.addColorStop(1, 'rgba(255,214,160,0)'); q.fillStyle = gr; q.fillRect(0, 0, W, Hh);}); washM = new T.MeshBasicMaterial({map: wt, transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide}); washM.userData.toy = true;}
    const wash = (cx, cz, len, rot) => {const m = new T.Mesh(new T.PlaneGeometry(len, .55), washM); m.rotation.set(Math.PI / 2, 0, rot); m.position.set(cx, H - .004, cz); g.add(m); WASH.push(m);};
    wash((u0 + u1) / 2, -(v0 + w + .27), u1 - u0 - 2 * w, 0); wash((u0 + u1) / 2, -(v1 - w - .27), u1 - u0 - 2 * w, Math.PI); wash(u0 + w + .27, -(v0 + v1) / 2, v1 - v0 - 2 * w, Math.PI / 2); wash(u1 - w - .27, -(v0 + v1) / 2, v1 - v0 - 2 * w, -Math.PI / 2);}
  function ceiling(u0, v0, u1, v1, c = '#f4f2ec', y = H) {const o = one(new T.PlaneGeometry(Math.abs(u1 - u0), Math.abs(v1 - v0)), M(c, {r: .95}), (u0 + u1) / 2, y, (v0 + v1) / 2); o.rotation.x = Math.PI / 2;}

  // ---- 墙：[u0, v0, u1, v1] 一条直线段（横的或竖的），ops = [[a, b, y0, y1, 类型, 门扇方向]]：门洞 'door'、窗 'win'、带防盗网的窗 'bar'、磨砂窗 'frost'
  //   o.out = 'S' | 'N' | 'E' | 'W'：这面墙朝外的那一侧（外墙面贴外立面材质，防盗网装在外面）；o.t 墙厚
  const wallGeos = [], SHEEN = [];   // SHEEN：外墙上的窗 / 落地门，地上铺一道窗光倒影
  // ---- 玻璃推拉门（v692）：门洞做到吊顶，铝框贴着墙洞四边（和墙一样厚，不留缝）；两扇玻璃，一扇固定、一扇能推开（叠到固定那扇后面）----
  // 按 F 开关；推开时让出一半门洞；关着挡人。默认开着
  const SLD = [], DOORS = [];   // DOORS：所有门洞（测连通用）
  function slideDoor(alongU, c, b0, b1, t, rev = false) {   // rev：固定扇在 b1 那头，推开后让出 b0 那半
    const fm = M(st.slideFrame || '#3e4246', {r: .45, m: .35}), hh = H, w = b1 - b0, half = (w - .08) / 2 + .03, R = (p0, p1, y0, y1, q0, q1, col) => alongU ? B(p0, p1, y0, y1, q0, q1, col) : B(q0, q1, y0, y1, p0, p1, col);
    R(b0, b0 + .04, 0, hh, c - t / 2, c + t / 2, fm); R(b1 - .04, b1, 0, hh, c - t / 2, c + t / 2, fm); R(b0, b1, hh - .06, hh, c - t / 2, c + t / 2, fm); R(b0, b1, 0, .012, c - t / 2, c + t / 2, fm);   // 门框 + 地轨
    const panel = off => {const gp = new T.Group(), add = (x0, x1, y0, y1, z0, z1, mat) => {const me = new T.Mesh(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); gp.add(me);};
      add(0, half, .03, hh - .07, -.006, .006, glassM); add(0, .045, .015, hh - .065, -.018, .018, fm); add(half - .045, half, .015, hh - .065, -.018, .018, fm); add(0, half, .015, .07, -.018, .018, fm); add(0, half, hh - .11, hh - .065, -.018, .018, fm);
      add(half - .06, half - .045, .95, 1.15, -.03, .03, fm);   // 拉手
      if (!alongU) gp.rotation.y = Math.PI / 2; g.add(gp); const place = x => {if (alongU) gp.position.set(x, 0, -(c + off)); else gp.position.set(c + off, 0, -x);}; return place;};
    let x0 = b0 + .04 - .015, x1 = b1 - .04 + .015 - half; if (rev) [x0, x1] = [x1, x0]; const fixed = panel(-.025), mov = panel(.025); fixed(x0);
    const hA = [b0, b0 + w / 2], hB = [b0 + w / 2, b1], [f0, f1] = rev ? hB : hA, [m0, m1] = rev ? hA : hB;
    const S0 = alongU ? [f0, c - .07, f1, c + .07, 0, H] : [c - .07, f0, c + .07, f1, 0, H], S1 = alongU ? [m0, c - .07, m1, c + .07, 0, H] : [c - .07, m0, c + .07, m1, 0, H];
    SOLID.push(S0, S1); const d = {s: 1, to: 1, set: () => {mov(x1 + (x0 - x1) * d.s); S1[5] = d.s > .6 ? -9 : H;}}; d.set(); SLD.push(d);
    const m = (b0 + b1) / 2; addIA({id: 'slide', u: alongU ? m : c, v: alongU ? c : m, r: Math.min(1.1, w / 2 + .3), label: () => d.to ? ['关上推拉门', '玻璃推拉门'] : ['推开推拉门', '玻璃推拉门'], act: () => {d.to = d.to ? 0 : 1;}});}
  function wall(u0, v0, u1, v1, ops = [], o = {}) {
    const alongU = Math.abs(v1 - v0) < 1e-6, t = o.t ?? .1, HH = o.h ?? H, OM = o.outer || outM, a0 = alongU ? Math.min(u0, u1) : Math.min(v0, v1), a1 = alongU ? Math.max(u0, u1) : Math.max(v0, v1), c = alongU ? v0 : u0;
    const outIdx = {S: 4, N: 5, W: 1, E: 0}[o.out], outSign = o.out === 'S' || o.out === 'W' ? -1 : 1;
    const R = (p0, p1, q0, q1, cy0, cy1, col) => alongU ? B(p0, p1, cy0, cy1, q0, q1, col) : B(q0, q1, cy0, cy1, p0, p1, col);
    const sides = o.out ? [-outSign] : [-1, 1], skC = st.skirting || '#c9bfae', fmC = st.doorFrame || st.door || '#9a6b45';
    const piece = (p0, p1, y0, y1) => {if (p1 - p0 < .005 || y1 - y0 < .005) return; const len = p1 - p0, h = y1 - y0, pm = (p0 + p1) / 2, ym = (y0 + y1) / 2;
      if (y0 === 0) AOW.push([alongU, c, p0, p1, t]);
      if (y0 === 0 && !o.noSkirt) for (const s of sides) R(p0, p1, c + s * t / 2, c + s * (t / 2 + (OLDLOOK ? .012 : .016)), 0, OLDLOOK ? .09 : .1, skC);   // 踢脚线
      const geo = alongU ? new T.BoxGeometry(len, h, t) : new T.BoxGeometry(t, h, len);
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
      for (let i = 0; i < P.count; i++) {if (Math.abs(N.getY(i)) > .5) continue; const along = alongU ? P.getX(i) + pm : -(P.getZ(i)) + pm; U.setXY(i, along, P.getY(i) + ym);}
      if (outIdx !== undefined && OM !== wallM) {const mesh = new T.Mesh(geo, [0, 1, 2, 3, 4, 5].map(k => k === outIdx ? OM : wallM));
        if (alongU) mesh.position.set(pm, ym, -c); else mesh.position.set(c, ym, -pm); g.add(mesh); mesh.receiveShadow = true;}
      else {if (alongU) geo.translate(pm, ym, -c); else geo.translate(c, ym, -pm); wallGeos.push(geo);}   // 只用白墙材质的墙段：最后合成一个网格
      if (y0 < 1.2) {if (alongU) addSolid(p0, c - t / 2, p1, c + t / 2, y0, y1); else addSolid(c - t / 2, p0, c + t / 2, p1, y0, y1);}};
    let a = a0;
    for (const op of [...ops].sort((x, y) => x[0] - y[0])) {const [b0, b1, y0, y1, kind, swing, ex = {}] = op; piece(a, b0, 0, HH); piece(b0, b1, 0, y0); piece(b0, b1, y1, HH); a = b1;
      if (kind === 'door') for (const s of o.out ? [-1, 1] : sides) {const q0 = c + s * t / 2, q1 = c + s * (t / 2 + .018);   // 门套：两边立框 + 上框，凸出墙面一点
        R(b0 - .07, b0, q0, q1, 0, y1 + .07, fmC); R(b1, b1 + .07, q0, q1, 0, y1 + .07, fmC); R(b0 - .07, b1 + .07, q0, q1, y1, y1 + .07, fmC);
        R(b0 - .01, b0, c - t / 2, c + t / 2, 0, y1, fmC); R(b1, b1 + .01, c - t / 2, c + t / 2, 0, y1, fmC); R(b0, b1, c - t / 2, c + t / 2, y1, y1 + .01, fmC);}
      if (kind === 'door' && swing) {const w = b1 - b0, hinge = swing > 0 ? b0 : b1, d = Math.sign(swing), lc = st.door || '#9a6b45', h0 = hinge + (swing > 0 ? .02 : -.06), h1 = hinge + (swing > 0 ? .06 : -.02);   // 门扇：开着贴在墙边（往户型 v / u 正向 d 开）
        R(h0, h1, c + d * .05, c + d * (w + .03), .01, y1 - .02, lc); R(h0 - .006, h1 + .006, c + d * (w * .12), c + d * (w * .88), .25, .26, '#6a4a30'); R(h0 - .006, h1 + .006, c + d * (w * .12), c + d * (w * .88), 1.6, 1.61, '#6a4a30');
        const hv = c + d * (w - .04); R(h0 - .05, h0, hv - .015 * d, hv + .015 * d, .98, 1.02, '#c8b27a'); R(h1, h1 + .05, hv - .015 * d, hv + .015 * d, .98, 1.02, '#c8b27a');}   // 门把手
      if (kind === 'slide') slideDoor(alongU, c, b0, b1, t, swing === -1);
      if (kind === 'door' || kind === 'slide') DOORS.push({alongU, c, b0, b1, t, kind});
      if (kind === 'win' || kind === 'bar' || kind === 'frost') win(alongU, c, b0, b1, y0, y1, kind, outSign, t, o.out ? ex : null);
      if (o.out && (kind === 'win' || kind === 'bar' || kind === 'slide')) WINS.push(alongU ? [b0, c, b1, c] : [c, b0, c, b1]);
      if (o.out && !OLDLOOK && (kind === 'win' || kind === 'bar' || kind === 'slide') && y0 < 1.2) SHEEN.push({alongU, c, b0, b1, y0, s: -outSign, t});}
    piece(a, a1, 0, HH);
  }
  const glassM = M('#bcd6e4', {op: .22, r: .05, m: .1}), frostM = M('#e8eef0', {op: .75, r: .4});
  // 窗帘：一片 = 竖着打褶的平面（顶点前后起伏 + 明暗条纹贴图），挂在窗内侧的帘杆上，拉开收在两边
  const pleatT = (() => {const [c, q] = ctx.cv(128, 16); for (let x = 0; x < 128; x++) {const k = .78 + .22 * Math.cos(x / 128 * 6.283 * 6); q.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${255 * k | 0})`; q.fillRect(x, 0, 1, 16);} return ctx.ctex(c, false);})();
  const curM = new Map(), curtainMat = col => curM.get(col) || (curM.set(col, Object.assign(new T.MeshStandardMaterial({color: col, map: pleatT, roughness: .95, side: T.DoubleSide}), {userData: {toy: true}})), curM.get(col));
  function curtain(alongU, c, s, a0, a1, top, bot, col) {const pw = a1 - a0, ph = top - bot, geo = new T.PlaneGeometry(pw, ph, 18, 1), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) P.setZ(i, .035 * Math.sin((P.getX(i) / pw + .5) * Math.PI * 12));
    geo.computeVertexNormals(); const am = (a0 + a1) / 2, ym = (top + bot) / 2, q = c + s * .09;
    const m = alongU ? one(geo, curtainMat(col), am, ym, q, 0) : one(geo, curtainMat(col), q, ym, am, Math.PI / 2); return m;}
  function win(alongU, c, b0, b1, y0, y1, kind, outSign, t, ex) {
    const fc = st.frame || '#c4c9c6', w = .045, R = (p0, p1, q0, q1, cy0, cy1, col) => alongU ? B(p0, p1, cy0, cy1, q0, q1, col) : B(q0, q1, cy0, cy1, p0, p1, col);
    if (ex) {const s = -outSign, inner = c + s * t / 2, oq = c + outSign * (t / 2 + .45), bw = b1 - b0 + 1, bh = y1 - y0 + 1;
      if (ex.cur) {const top = y1 + .22, bot = ex.long ? .03 : Math.max(.03, y0 - .15), pw = Math.max(.32, (b1 - b0) * .26);   // 帘杆 + 两片窗帘
        R(b0 - .2, b1 + .2, inner + s * .07, inner + s * .09, top + .01, top + .035, st.rod || '#8a6a4a'); for (const p of [b0 - .17, b1 + .15]) R(p, p + .02, inner, inner + s * .09, top - .01, top + .04, st.rod || '#8a6a4a');
        curtain(alongU, inner, s, b0 - .16, b0 - .16 + pw, top, bot, ex.cur); curtain(alongU, inner, s, b1 + .16 - pw, b1 + .16, top, bot, ex.cur);}
      if (kind !== 'frost' && ex.sun !== false) {const d0 = .15 + y0 * .35, d1 = d0 + (y1 - y0) * .75, sh = .25;   // 白天地上的一块亮斑（斜一点）
        const q0 = inner + s * d0, q1 = inner + s * d1;
        // 光柱：两片斜的薄纱（窗上沿 → 亮斑远边，窗下沿 → 亮斑近边），叠加混合，窗边亮、落地淡
        for (const [ya, qb] of [[y1, q1], [y0 + .05, q0]]) {const P = alongU ? [[b0, ya, inner], [b1, ya, inner], [b0 + sh, 0, qb], [b1 + sh, 0, qb]] : [[inner, ya, b0], [inner, ya, b1], [qb, 0, b0 + sh], [qb, 0, b1 + sh]];
          const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P.flatMap(([a, y, b]) => alongU ? [a, y, -b] : [a, y, -b]), 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); geo.setIndex([0, 2, 1, 1, 2, 3]);
          const o = new T.Mesh(geo, shaftM); o.renderOrder = 2; g.add(o);}
        if (alongU) push(unit.flat, dayM, (b0 + b1) / 2 + sh, .012, -(q0 + q1) / 2, b1 - b0, 1, Math.abs(q1 - q0), s > 0 ? Math.PI : 0); else push(unit.flat, dayM, (q0 + q1) / 2, .012, -((b0 + b1) / 2 + sh), b1 - b0, 1, Math.abs(q1 - q0), s > 0 ? Math.PI / 2 : -Math.PI / 2);}}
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
  function picture(u, v, y, w, h, dir, draw) {const artwork=refinedHome && w>=1 && h>=.42 && w/h>1.54 && y>1.35;
    const tone=({lianban:0,shangcheng:1,hupan:2})[S.id] ?? (Math.round(y*10)%4);
    const res=artwork?640:256;
    const t=tex(res,Math.round(res*h/w),artwork?(q,a,b)=>coast(q,a,b,tone):draw); t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.repeat.set(1, 1);
    const [fu, fv] = DIRS[dir]; const o = one(new T.PlaneGeometry(w, h), TM(t, {r: .8}), u + fu * .012, y, v + fv * .012); o.rotation.y = faceY(dir); return o;}

  // ---- 会动的：吊扇、电视画面、蒸汽 ----
  const spin = [];
  function fan(u, v, c = '#e8e4da') {const f = new T.Group(); f.position.set(u, H - .45, -v); g.add(f); const m = M(c);
    const rod = new T.Mesh(cylG(8), m); rod.scale.set(.04, .4, .04); rod.position.y = .25; f.add(rod); const hub = new T.Mesh(cylG(12), m); hub.scale.set(.22, .12, .22); f.add(hub);
    for (let k = 0; k < 3; k++) {const b = new T.Mesh(unit.box, m); b.scale.set(.62, .012, .13); b.position.set(Math.cos(k * 2.094) * .38, -.02, Math.sin(k * 2.094) * .38); b.rotation.y = -k * 2.094; f.add(b);} spin.push(f); return f;}
  // 吸顶灯（圆盘 + 一圈底座）、老式日光灯管（白铁灯架 + 灯管）：天黑了亮暖光，地上一圈光晕
  function lamp(u, v, r = .22, c = '#f2efe8') {Cy(u, v, r + .02, H - .03, H - .005, c, 20); Cy(u, v, r, H - .07, H - .03, lampM, 20); pool(u, v, 1.1 + r * 2);}
  function tube(u, v, len = 1.2, alongU = true, c = '#eeece6') {const a = len / 2, R = (p0, p1, q0, q1, y0, y1, col) => alongU ? B(u + p0, u + p1, y0, y1, v + q0, v + q1, col) : B(u + q0, u + q1, y0, y1, v + p0, v + p1, col);
    R(-a, a, -.05, .05, H - .04, H - .005, c); R(-a + .04, a - .04, -.018, .018, H - .075, H - .04, lampM); for (const p of [-a + .02, a - .04]) R(p, p + .02, -.03, .03, H - .08, H - .04, c); pool(u, v, 1.6);}
  // 墙上的开关、插座面板：dir 是面板朝的方向，(u, v) 在墙面上
  function panel(u, v, y, dir, kind = 'sw', n = 1) {const f = fr(u, v, dir); if (kind === 'sw' && y > 1) addIA({id: 'sw', u, v, r: .75, label: () => LIT.on ? ['关灯', '屋里的灯 · 在屋里也可以按 E'] : ['开灯', '屋里的灯 · 在屋里也可以按 E'], act: () => {LIT.on = !LIT.on;}}); for (let i = 0; i < n; i++) {const x = (i - (n - 1) / 2) * .088; f.B(x - .043, x + .043, y - .043, y + .043, 0, .012, '#f3f1ea');
    if (kind === 'sw') f.B(x - .028, x + .028, y - .03, y + .03, .012, .018, '#e9e6de'); else {for (const dx of [-.013, .013]) f.B(x + dx - .003, x + dx + .003, y + .006, y + .02, .012, .013, '#555'); f.B(x - .003, x + .003, y - .022, y - .008, .012, .013, '#555');}}}
  const puffs = [];
  function puff(u, y, v, n = 6, c = '#ffffff') {for (let i = 0; i < n; i++) {const s = new T.Mesh(unit.sph, new T.MeshBasicMaterial({color: c, transparent: true, opacity: .45, depthWrite: false})); s.position.set(u + (Math.random() - .5) * .2, y, -v + (Math.random() - .5) * .2); s.scale.setScalar(.12); g.add(s); puffs.push({s, t: -i * .25, vy: .25 + Math.random() * .2});}}

  let tv = null;
  function addTV(u, v, y, w, h, dir) {const mp = makePlayer(T, {near: 2.5, far: 9, idleText: S.name}), m = new T.MeshBasicMaterial({color: '#ffffff', map: mp.texture}); m.userData.toy = true;
    const [fu, fv] = DIRS[dir], o = one(new T.PlaneGeometry(w, h), m, u + fu * .035, y, v + fv * .035); o.rotation.y = faceY(dir);
    o.visible = false; const t = {mp, m, o, on: false, i: 0, u, v}; if (!tv) tv = t; return t;}   // 生图建模 12-11：一处可以有好几台（金尚小区每户一台），开哪台哪台就是当前这台
  function tvToggle(t) {if (t && t !== tv) {if (tv && tv.on) {tv.on = false; tv.mp.stop(true); tv.o.visible = false;} tv = t;} if (!tv) return; tv.on = !tv.on;
    if (!tv.on) {tv.mp.stop(true); tv.o.visible = false; toast('关掉电视'); return;}
    const L = filmList(); if (!L.length) {toast('电视没信号'); tv.on = false; return;}
    const go = () => {const f = L[tv.i++ % L.length]; tv.mp.play(f, () => {if (tv.on) go();}); toast(`电视 · 《${f.title}》`, '再按 F 关掉');};
    tv.o.visible = true; go();}

  // ---- 交互 ----
  const owned = () => {try {return !ctx.homes || ctx.homes.state().owned.includes(S.home || S.id);} catch (e) {return true;}};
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
    tv: t => tvToggle(t && t.mp ? t : undefined),
    shower: at => consume({n: '冲个热水澡', st: 30, mins: 15, cd: 120, cdMsg: '热水器还在烧水，过一会儿再洗'}, () => {puff(at[0], 1.8, at[1], 8); cut('哗啦啦…', '冲了个热水澡 · 体力 +30', null, null, 2200);}),
    bath: at => consume({n: '泡个热水澡', st: 40, mins: 30, cd: 180, cdMsg: '热水还没烧好，过一会儿再泡'}, () => {puff(at[0], 1.2, at[1], 8); cut('呼——', '泡了半个钟头 · 体力 +40', null, null, 2600);}),
    fridge: (drink = {n: '冰箱里的汽水', id: 'home_soda', st: 10}) => {const f = () => eat(Object.assign({daily: 3, dailyMsg: '冰箱里的喝完了，去菜市场买点'}, drink), () => toast('拿了一瓶 · ' + drink.n, `体力 +${drink.st}`));
      if (ctx.grocery && ctx.grocery.fridge) ctx.grocery.fridge(S.id, {label: `拿${drink.n.replace('冰箱里的', '一瓶')}（体力 +${drink.st}）`, act: f}); else f();},
    tea: at => eat({n: '功夫茶 · 铁观音', id: 'home_tea', st: 8, daily: 4, d: '自己泡的铁观音，一泡接一泡', dailyMsg: '茶叶泡淡了，明天再泡'}, () => {puff(at[0], .7, at[1], 3); toast('泡了一壶铁观音', '体力 +8');}),
    washer: () => consume({n: '洗一桶衣服', st: 0, mins: 40, cd: 300, cdMsg: '洗衣机还在转'}, () => toast('衣服洗好了', '晾到阳台上 · 过了 40 分钟')),
  };
  let hold = null;
  async function homeCook(dish, at) {
    if(ctx.living)return ctx.living.open('cook');
    try {const m = await import('./homecook.js?v=1012'); const P = ctx.__P; hold = P ? {x: P.x, y: P.y, z: P.z} : null; try {document.exitPointerLock && document.exitPointerLock();} catch (e) {}
      if (ctx.panelMode) ctx.panelMode('homecook', true); if (window.xmUI && xmUI.hold) xmUI.hold('homecook');
      const done = () => {hold = null; if (ctx.panelMode) ctx.panelMode('homecook', false); if (window.xmUI && xmUI.release) xmUI.release('homecook');};
      m.openHomeCook({dish, scene: false, allowAgain: false, toast, finishText: '吃掉', onClose: done, onEnd: r => {done(); if (!r || r.quit) return;
        const N = {egg: '番茄炒蛋', greens: '炒地瓜叶', soup: '紫菜蛋花汤', squid: '酱油水小管', shrimp: '白灼虾', clam: '炒花蛤', fish: '清蒸鱼', noodle: '自家沙茶面'}[dish] || '家常菜', st = [5, 12, 20, 30][r.stars || 0];
        eat({n: '自己做的' + N, id: 'home_' + dish, st, d: `在家照菜谱做的，${r.score} 分`}, () => {puff(at[0], 1.1, at[1], 5); toast(`${N}做好了 · ${'★'.repeat(r.stars || 1)}`, `${r.score} 分 · 体力 +${st}`);});}});}
    catch (e) {console.error('做饭', e); toast('厨房暂时没准备好');}
  }
  // IA：{id, u, v, r, label: () => [主, 副], act, own（要买下才能用）}
  const addIA = o => (IA.push(o), o);
  let near = null, built = false, vis = false;
  const walkMode = () => ctx.getMode && ctx.getMode() === 'walk';
  const inside = (x, z, y) => {if (!built || y < Y - 1 || y > Y + H) return false; const [u, v] = W2L(x, z); return walkable(u, v);};

  (ctx.blockers = ctx.blockers || []).push((x, z, y) => {if (!built || y < Y - 1 || y > Y + H - .3) return false; const [u, v] = W2L(x, z); if (u < S.bb[0] || u > S.bb[2] || v < S.bb[1] || v > S.bb[3]) return false;
    const ry = y - Y; for (const r of SOLID) if (u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3] && ry + 1.6 > r[4] && ry < r[5]) return true; return false;});   // SOLID 的高度是相对地板的
  (ctx.surfaces = ctx.surfaces || []).push((x, z, yNow) => {if (!built || Math.abs(yNow - Y) > 2.5) return null; const [u, v] = W2L(x, z); return walkable(u, v) ? Y : null;});
  (ctx.freeZones = ctx.freeZones || []).push((x, z, y) => {if (!built || y < Y - 1 || y > Y + H) return false; const [u, v] = W2L(x, z); return u > S.bb[0] - .5 && u < S.bb[2] + .5 && v > S.bb[1] - .5 && v < S.bb[3] + .5;});
  (ctx.homeFlats = ctx.homeFlats || {})[S.id] = {home: S.home || S.id, name: S.name, doors: DOORS, solids: SOLID, walkable: (u, v) => walkable(u, v), inside: P => !!P && inside(P.x, P.z, P.y), L2W, W2L, Y, warped: WP.k !== 1, litPatch: m => api.litPatch(m)};   // litPatch：地编 12-11 要给宠物和用品材质接室内补光（api 在下面定义，调用时已经有了）
  (ctx.fTake = ctx.fTake || []).push(() => !!near && walkMode());

  addEventListener('keydown', e => {   // 在屋里按 E：开关灯
    if (e.code !== 'KeyE' || e.repeat || !walkMode() || UI.busy() || !built || /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    const P = ctx.__P; if (!P || !inside(P.x, P.z, P.y)) return; LIT.on = !LIT.on; toast(LIT.on ? '开灯' : '关灯'); e.stopImmediatePropagation(); e.preventDefault();
  }, true);
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.repeat || !near || !walkMode() || UI.busy() || /^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    const o = near; e.stopImmediatePropagation(); e.preventDefault();
    if (o.own && !owned()) {toast(LOCK); return;} o.act();
  }, true);

  let last = performance.now(), wasIn = false, tipT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    const P = ctx.__P; if (!P) return; const [cx, cz] = L2W(S.W / 2, S.D / 2), d = Math.hypot(P.x - cx, P.z - cz);
    if (!built && d < 120 && S.lazy !== false) ensure();
    const v = built && d < 70 && Math.abs(P.y - Y) < 40; if (v !== vis) {vis = v; g.visible = v;}
    if (hold) Object.assign(P, hold);
    if (built && vis) HL.uHInv.value.copy(g.matrixWorld).invert();
    {const inS = built && vis && inside(P.x, P.z, P.y); if (inS) ctx.shadowIn = S.id; else if (ctx.shadowIn === S.id) ctx.shadowIn = null;}   // 告诉 main.js：人在屋里，阴影范围收小
    let best = null;
    if (vis && walkMode() && !UI.busy() && Math.abs(P.y - Y) < 1.5) {const [u, vv] = W2L(P.x, P.z); let bd = 1e9; for (const o of IA) {const dd = Math.hypot(u - o.u, vv - o.v); if (dd < o.r && dd < bd) {bd = dd; best = o;}}}
    near = best;
    if (best) {const [a, b] = best.label(); UI.prompt('home_' + S.id, '按 F · ' + a, best.own && !owned() ? '样板间 · 买下后可用' : b);} else if (tipT > 0 && wasIn && lastK > .3) UI.prompt('home_' + S.id, '按 E · 关灯', '进门自动开灯'); else UI.prompt('home_' + S.id, '');
    if (!vis) return;
    {const inNow = inside(P.x, P.z, P.y); if (inNow && !wasIn) {LIT.on = true; tipT = 6;} wasIn = inNow; if (tipT > 0) tipT -= dt;}   // 进门自动开灯
    lightUpdate(); if (wasIn) probeUpdate(dt); reflUpdate();
    for (const f of spin) f.rotation.y += dt * 5.5;
    for (const d of SLD) if (d.s !== d.to) {d.s = d.to > d.s ? Math.min(d.to, d.s + dt * 2.2) : Math.max(d.to, d.s - dt * 2.2); d.set();}
    for (let i = puffs.length - 1; i >= 0; i--) {const p = puffs[i]; p.t += dt; if (p.t < 0) continue; p.s.position.y += p.vy * dt; p.s.scale.setScalar(.12 + p.t * .25); p.s.material.opacity = Math.max(0, .45 - p.t * .2); if (p.t > 2.2) {g.remove(p.s); p.s.material.dispose(); puffs.splice(i, 1);}}
    if (tv && tv.on) {const [x, z] = L2W(tv.u, tv.v); tv.mp.update && tv.mp.update(dt, Math.hypot(P.x - x, P.z - z), Math.abs(P.y - Y) < 3); if (tv.m.map !== tv.mp.texture) {tv.m.map = tv.mp.texture; tv.m.needsUpdate = true;}}
  });

  // 反光：地板按 userData.refl，金属、玻璃、亮面（粗糙度 ≤ .3）挂环境图；夜里减弱（屋里开灯以后墙面还是靠环境光，这里只管反光的那部分）
  const REFL = []; let reflK = -1;
  function addRefl() {if (OLDLOOK) return; const env = flatEnv(T, ctx.renderer); if (!env) return; const seen = new Set();
    g.traverse(o => {if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {if (!m || !m.isMeshStandardMaterial || seen.has(m) || m === lampM || (m.emissive && m.emissive.getHex() && m.emissiveIntensity > .05)) continue; seen.add(m);
      let k = m.userData.refl; if (k === undefined) k = m.metalness >= .4 ? .9 : m.transparent && m.opacity < .5 ? 1.2 : m.roughness <= .3 ? .5 : 0;
      if (!k) continue; m.envMap = env; m.envMapIntensity = k; m.needsUpdate = true; REFL.push([m, k]);}});}
  // 探头：人第一次进屋（以及白天 / 夜里、开关灯变了以后）在客厅中间拍一张 128 的环境球（窗外、墙、家具都在里面）做 PMREM，
  //   换掉上面那张抽象的灯箱图 —— 大理石、玻璃、金属里才看得见窗户的亮块；一套房只留一张，拍一次 6 遍渲染（远裁 60 米）
  let probeEnv = null, probeK = -9, probeT = 0;
  function probeUpdate(dt) {if (OLDLOOK || !REFL.length || !ctx.renderer) return; const k = Math.round((nightK() * (LIT.on ? 1 : .4)) * 4) / 4; probeT -= dt;
    if (k === probeK || probeT > 0) return; probeT = 2; probeK = k;
    try {const r = ctx.renderer, rt = new T.WebGLCubeRenderTarget(128, {type: T.HalfFloatType}), cam = new T.CubeCamera(.1, 60, rt), [pu, pv] = PROBE || [S.W / 2, S.D / 2], [x, z] = L2W(pu, pv);
      cam.position.set(x, Y + 1.3, z); const av = ctx.avatar && ctx.avatar.mesh, avv = av && av.visible; if (av) av.visible = false;
      const pm = new T.PMREMGenerator(r); cam.update(r, ctx.scene); const env = pm.fromCubemap(rt.texture).texture; pm.dispose(); rt.dispose(); if (av) av.visible = avv;
      for (const [m] of REFL) {m.envMap = env; m.needsUpdate = true;} if (probeEnv) probeEnv.dispose(); probeEnv = env; reflK = -1;} catch (e) {}}
  // 窗前倒影：亮面地板上，窗户的影子是一道从窗根往屋里淡出去的亮带（长 1.6 米），白天有、夜里没有；落地窗最亮、半截窗弱一半
  let sheenM = null;
  function addSheen() {if (!SHEEN.length) return; const st0 = tex(8, 64, (q, W, Hh) => {const gr = q.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, 'rgba(255,250,238,1)'); gr.addColorStop(.35, 'rgba(255,250,238,.45)'); gr.addColorStop(1, 'rgba(255,250,238,0)'); q.fillStyle = gr; q.fillRect(0, 0, W, Hh);});
    sheenM = new T.MeshBasicMaterial({map: st0, transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2}); sheenM.userData.toy = true;
    for (const w of SHEEN) {const len = 1.6 * (w.y0 < .3 ? 1 : .6), wd = w.b1 - w.b0 - .1, m = new T.Mesh(new T.PlaneGeometry(wd, len), sheenM); m.rotation.x = -Math.PI / 2; const q0 = w.c + w.s * (w.t / 2 + len / 2), am = (w.b0 + w.b1) / 2;
      if (w.alongU) {m.position.set(am, .006, -q0); if (w.s > 0) m.rotation.z = Math.PI;} else {m.rotation.z = w.s > 0 ? Math.PI / 2 : -Math.PI / 2; m.position.set(q0, .006, -am);}
      g.add(m);}}
  function reflUpdate() {const k = 1 - (probeEnv ? 0 : .8) * nightK(); if (Math.abs(k - reflK) < .02) return; reflK = k; for (const [m, b] of REFL) m.envMapIntensity = b * k; if (washM) washM.opacity = .12 + .5 * nightK() * (LIT.on ? 1 : 0); if (sheenM) sheenM.opacity = .16 * (1 - nightK());}
  // 接触阴影：墙根、家具脚下画进一张俯视贴图（白 = 暗），模糊以后只留有地板的地方，铺一层半透明深色在地上（地毯上面）
  function addAO() {const [bu0, bv0, bu1, bv1] = S.bb, PX = 32, cw = Math.ceil((bu1 - bu0) * PX), chh = Math.ceil((bv1 - bv0) * PX); if (!FLR.length || cw * chh > 6e6) return;
    const mk = () => {const c = document.createElement('canvas'); c.width = cw; c.height = chh; return [c, c.getContext('2d')];}, X = u => (u - bu0) * PX, Yv = v => (v - bv0) * PX;
    const [ca, qa] = mk(); qa.fillStyle = '#000'; qa.fillRect(0, 0, cw, chh); qa.globalCompositeOperation = 'lighten';
    const rect = (u0, v0, u1, v1, a) => {const k = Math.round(Math.min(1, a) * 255); qa.fillStyle = `rgb(${k},${k},${k})`; qa.fillRect(X(u0), Yv(v0), (u1 - u0) * PX, (v1 - v0) * PX);};
    for (const [alongU, c, p0, p1, t] of AOW) {const h = t / 2 + .1; if (alongU) rect(p0, c - h, p1, c + h, 1); else rect(c - h, p0, c + h, p1, 1);}
    for (const [u0, u1, y0, , v0, v1] of AOB) if ((u1 - u0) * (v1 - v0) < 9 && y0 > -.05) rect(u0 - .1, v0 - .1, u1 + .1, v1 + .1, (1 - y0 / .9) ** 1.5);
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), bx = new T.Box3(), mt = new T.Matrix4();
    g.traverse(o => {if (!o.isMesh || o.isInstancedMesh) return; const m = [].concat(o.material)[0]; if (!m || m.transparent || !m.isMeshStandardMaterial) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bx.copy(o.geometry.boundingBox).applyMatrix4(mt.multiplyMatrices(inv, o.matrixWorld)); const y0 = bx.min.y, y1 = bx.max.y, du = bx.max.x - bx.min.x, dv = bx.max.z - bx.min.z;
      if (y0 > .9 || y0 < -.05 || y1 - y0 < .03 || y1 < .05 || du * dv > 9 || y1 - y0 > 2.7) return;
      rect(bx.min.x - .1, -bx.max.z - .1, bx.max.x + .1, -bx.min.z + .1, (1 - y0 / .9) ** 1.5);});
    const [cb, qb] = mk(); qb.filter = `blur(${Math.round(.22 * PX)}px)`; qb.drawImage(ca, 0, 0); qb.filter = 'none';
    const [cm, qm] = mk(); qm.fillStyle = '#000'; qm.fillRect(0, 0, cw, chh); qm.fillStyle = '#fff'; for (const [u0, v0, u1, v1] of FLR) qm.fillRect(X(u0), Yv(v0), (u1 - u0) * PX, (v1 - v0) * PX);
    qb.globalCompositeOperation = 'multiply'; qb.drawImage(cm, 0, 0);
    const tx = new T.CanvasTexture(cb); tx.flipY = false; const am = new T.MeshBasicMaterial({color: '#140e0a', alphaMap: tx, transparent: true, opacity: .72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); am.userData.toy = true;
    const pl = new T.Mesh(new T.PlaneGeometry(bu1 - bu0, bv1 - bv0), am); pl.rotation.x = -Math.PI / 2; pl.position.set((bu0 + bu1) / 2, .016, -(bv0 + bv1) / 2); pl.renderOrder = 1; g.add(pl);}
  function finalize() {seal(g); if (wallGeos.length) {const m = new T.Mesh(mergeGeometries(wallGeos), wallM); m.receiveShadow = true; g.add(m); for (const x of wallGeos) x.dispose(); wallGeos.length = 0;}
   for (const b of BAT.values()) {const im = new T.InstancedMesh(b.geo, b.mat, b.m.length); b.m.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; if (b.c) {const C = new T.Color(); b.c.forEach((c, i) => im.setColorAt(i, C.set(c))); im.instanceColor.needsUpdate = true;} im.receiveShadow = true; im.frustumCulled = false; g.add(im);} BAT.clear();}
  const api = {LIT, lightAt, g, L2W, W2L, Y, H, M, TM, tex, B, rotBox:(x,y,v,w,h,d,a,c)=>push(unit.box,mat(c),x,y,-v,w,h,d,a), Cy, Sp, E, Cn, one, fr, floor, ceiling, trough, wall, win, curtain, glassM, tiles, picture, fan, lamp, tube, panel, pool, lampM, shadeM, nightK, puff, addTV, addWalk, addSolid, addIA, KIT, owned, cut, menu, toast, inside, walkable, ensure, built: () => built, tvOn: t => !!(tv && tv.on && (!t || t === tv)),
    // 生图建模 12-11 装修：后加的家具（建完以后才挂上去的）也要吃室内灯、夜里变暖；家具碰撞能删
    findIA: id => IA.find(o => o.id === id), dims: () => [S.W, S.D],   // 生图建模 12-11：宠物用品纸箱找门口空地用
    litPatch: m => {litPatch(m); if (!m.userData.warmed) {m.userData.warmed = true; WARM.push(m); lastK = -1;}}, solids: SOLID};
  // 给各 home_*.js 的 build 用的那份：坐标照老户型写，这里换成放大后的（内部函数之间互相调用不再换）
  const U_ = WP.u, V_ = WP.v, EU = WP.eu, EV = WP.ev;
  const wapi = WP.k === 1 ? Object.assign(api, {W: WP, rigid: WP.rigid, raw: api}) : Object.assign({}, api, {W: WP, rigid: WP.rigid, raw: api,   // raw：不换算的原版（坐标已经是放大后的，比如别墅楼梯）
    L2W: (u, v) => L2W(U_(u), V_(v)),
    B: (u0, u1, y0, y1, v0, v1, c) => {const [a, b] = EU(u0, u1), [cc, d] = EV(v0, v1); return B(a, b, y0, y1, cc, d, c);},
    Cy: (u, v, ...a) => Cy(U_(u), V_(v), ...a), Cn: (u, v, ...a) => Cn(U_(u), V_(v), ...a),
    Sp: (u, y, v, ...a) => Sp(U_(u), y, V_(v), ...a), E: (u, y, v, ...a) => E(U_(u), y, V_(v), ...a),
    one: (geo, m, u, y, v, ry) => one(geo, m, U_(u), y, V_(v), ry),
    fr: (u, v, dir) => fr(U_(u), V_(v), dir),
    floor: (u0, v0, u1, v1, ...a) => {const [a0, a1] = EU(u0, u1), [b0, b1] = EV(v0, v1); return floor(a0, b0, a1, b1, ...a);},
    ceiling: (u0, v0, u1, v1, ...a) => {const [a0, a1] = EU(u0, u1), [b0, b1] = EV(v0, v1); return ceiling(a0, b0, a1, b1, ...a);},
    trough: (u0, v0, u1, v1, ...a) => {const [a0, a1] = EU(u0, u1), [b0, b1] = EV(v0, v1); return trough(a0, b0, a1, b1, ...a);},
    wall: (u0, v0, u1, v1, ops = [], o = {}) => {const alongU = Math.abs(v1 - v0) < 1e-6;
      if (alongU) {const [a, b] = EU(u0, u1), c = V_(v0); return wall(a, c, b, c, ops.map(x => WP.op(x, 'u')), o);}
      const [a, b] = EV(v0, v1), c = U_(u0); return wall(c, a, c, b, ops.map(x => WP.op(x, 'v')), o);},
    tiles: (u0, v0, u1, v1, ...a) => {const [a0, a1] = EU(u0, u1), [b0, b1] = EV(v0, v1); return tiles(a0, b0, a1, b1, ...a);},
    picture: (u, v, ...a) => picture(U_(u), V_(v), ...a), fan: (u, v, ...a) => fan(U_(u), V_(v), ...a), lamp: (u, v, ...a) => lamp(U_(u), V_(v), ...a),
    tube: (u, v, ...a) => tube(U_(u), V_(v), ...a), panel: (u, v, ...a) => panel(U_(u), V_(v), ...a), pool: (u, v, ...a) => pool(U_(u), V_(v), ...a),
    lightAt: (u, v, ...a) => lightAt(U_(u), V_(v), ...a), puff: (u, y, v, ...a) => puff(U_(u), y, V_(v), ...a),
    addTV: (u, v, ...a) => addTV(U_(u), V_(v), ...a),
    addWalk: (u0, v0, u1, v1) => {const [a0, a1] = EU(u0, u1), [b0, b1] = EV(v0, v1); return addWalk(a0, b0, a1, b1);},
    addSolid: (u0, v0, u1, v1, ...a) => {const [a0, a1] = EU(u0, u1), [b0, b1] = EV(v0, v1); return addSolid(a0, b0, a1, b1, ...a);},
    addIA: o => addIA(Object.assign(o, {u: U_(o.u), v: V_(o.v)})),
    KIT: Object.assign({}, KIT, Object.fromEntries(['cook', 'shower', 'bath', 'tea'].map(n => [n, (at, ...a) => KIT[n](at ? [U_(at[0]), V_(at[1])] : at, ...a)])))});
  function ensure() {if (built) return; built = true; S.build(wapi); finalize(); if (MOOD) {try {addAO();} catch (e) {console.warn('addAO', e);} WINS.sort((a, b) => Math.hypot(b[2] - b[0], b[3] - b[1]) - Math.hypot(a[2] - a[0], a[3] - a[1])).slice(0, 16).forEach((w, i) => HL.uWin.value[i].set(...w)); HL.uWN.value = Math.min(16, WINS.length);} addSheen(); addRefl(); reflK = -1; reflUpdate(); lastK = -1; lightUpdate(); g.updateMatrixWorld(true);
    // 室内灯光：包围盒、灯位、世界 → 户型的矩阵；把屋里的不透明材质都接上（灯多于 NL 盏时留前面的）
    HL.uHInv.value.copy(g.matrixWorld).invert(); HL.uHBox.value.set(S.bb[0], S.bb[1], S.bb[2], S.bb[3]); HL.uHN.value = Math.min(NL, LP.length);
    LP.slice(0, NL).forEach(([u, v, y, r], i) => HL.uHP.value[i].set(u, v, y, r));
    g.traverse(o => {if (o.isMesh) for (const m of [].concat(o.material)) litPatch(m);});}
  return api;
}

// ---- 夜里楼外的窗户灯（每栋楼一份，后面上城、湖畔、别墅都用）----
// list：[{x, y, z, w, h, ry, k}]，坐标是 parent 组里的；k：'bar' 带防盗网的窗、'stair' 楼道（整夜亮）、'own' 玩家自己家（买了以后天黑必亮）
// 全楼一两个 InstancedMesh（贴图一张：窗框 + 窗帘透光，防盗网那种再加竖条），不加实时光源；每半秒按游戏钟算一次哪些亮
// 每扇窗：约 15% 一直没人、天黑后 18:00～19:30 陆续开灯、22:00～次日 1:30 陆续熄灯，两成开到天亮；暖黄、冷白随机
export function makeWinLights(ctx, parent, list, {id = null, seed = 1, hide = null} = {}) {
  const T = ctx.THREE, rnd = (() => {let a = seed * 9301 + 49297; return () => (a = (a * 9301 + 49297) % 233280) / 233280;})();
  const texOf = bars => {const [c, q] = ctx.cv(64, 64), gr = q.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#b8b0a4'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64);
    q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(4, 4, 12, 56); q.fillRect(48, 4, 12, 56); q.fillStyle = '#3a3a3a'; q.fillRect(0, 0, 64, 3); q.fillRect(0, 61, 64, 3); q.fillRect(0, 0, 3, 64); q.fillRect(61, 0, 3, 64); q.fillRect(31, 0, 2, 64);
    if (bars) {q.fillStyle = 'rgba(40,44,42,.9)'; for (let x = 5; x < 64; x += 6) q.fillRect(x, 0, 1.6, 64); q.fillRect(0, 31, 64, 2);} return ctx.ctex(c, false);};
  const mk = bars => {const m = new T.MeshBasicMaterial({map: texOf(bars), color: '#000000', toneMapped: false}); m.userData.toy = true; const items = list.filter(o => (o.k === 'bar') === bars);
    const im = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, Math.max(1, items.length)); im.frustumCulled = false; im.visible = false; parent.add(im);
    const C = new T.Color(); items.forEach((o, i) => {o.lit = rnd(); o.on = 1080 + rnd() * 90; o.off = rnd() < .2 ? 1e9 : 1320 + rnd() * 210; o.mesh = im; o.i = i; C.set(rnd() < .62 ? '#ffd08a' : '#e4ecff').multiplyScalar(.75 + rnd() * .3); if (o.k === 'stair') C.set('#f2e6c8').multiplyScalar(.6); im.setColorAt(i, C);});
    if (im.instanceColor) im.instanceColor.needsUpdate = true; return {im, m, items};};
  const sets = [mk(false), mk(true)].filter(s => s.items.length), m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
  let acc = 1, key = '';
  const owned = () => {try {return !!(id && ctx.homes && ctx.homes.state().owned.includes(id));} catch (e) {return false;}};
  const update = dt => {acc += dt; if (acc < .5) return; acc = 0; const n = ctx.U && ctx.U.uNight ? ctx.U.uNight.value : 0, k = Math.min(1, Math.max(0, (n - .35) / .4));
    const G = ctx.game, m = G && G.clock ? ((G.clock() % 1440) + 1440) % 1440 : 1200, mm = m < 600 ? m + 1440 : m, own = owned(), hd = !!(hide && hide()), nk = `${(k * 20) | 0}|${(mm / 5) | 0}|${own}|${hd}`;
    if (nk === key) return; key = nk;
    for (const S of sets) {S.im.visible = k > 0; S.m.color.setScalar(k); if (!k) continue;
      for (const o of S.items) {const lit = o.k === 'own' && hd ? false : o.k === 'stair' || (o.k === 'own' ? own || (o.lit > .5 && mm >= o.on && mm < o.off) : o.lit > .15 && mm >= o.on && mm < o.off) || (mm < 1080 && o.lit > .3);
        q4.setFromAxisAngle(Y, o.ry || 0); m4.compose(v3.set(o.x, o.y, o.z), q4, lit ? s3.set(o.w, o.h, 1) : s3.set(0, 0, 0)); S.im.setMatrixAt(o.i, m4);}
      S.im.instanceMatrix.needsUpdate = true;}};
  let last = performance.now();
  (ctx.onFrame = ctx.onFrame || []).push(() => {const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now; update(dt);});
  return {update: () => {acc = 1; key = ''; update(0);}, sets};
}

// ---- 常用家具（老式 / 精装 / 豪华三种风格共用，颜色由调用方给）----
export const FURN = {
  // 床：床架、床头板（带压顶）、床尾板、床垫；被子盖到床头 1/3，翻折一道露出被里，两边垂下来，中间鼓一点；枕头是扁椭球
  bed(f, {w = 1.5, l = 2.0, wood = '#8a5a3a', sheet = '#c86a6a', pillow = '#f4efe6', h = .45, turn = '#f4efe6', foot = true, head = null, headH = 1.0} = {}) {
    if(renewed && f.furnishing){
      f.furnishing(bedroom,{w,l,h:h+.065,head:head||wood,sheet,turn,wall:headH>=1.24?Math.min(f.H-.08,3.1):0});
      return f.solid(-w/2-.04,w/2+.04,0,l,.6);
    }
    f.B(-w / 2 - .04, w / 2 + .04, .1, .3, 0, l, wood); for (const x of [-w / 2 - .02, w / 2 - .02]) for (const z of [.02, l - .06]) f.B(x, x + .04, 0, .1, z, z + .04, wood);
    if (head) {f.B(-w / 2 - .12, w / 2 + .12, .2, headH, 0, .1, head); for (let k = 0; k < 4; k++) f.pad(-w / 2 - .1 + k * (w + .2) / 4 + .005, -w / 2 - .1 + (k + 1) * (w + .2) / 4 - .005, .55, headH - .05, .1, .13, head);}   // 软包床头
    else {f.B(-w / 2 - .04, w / 2 + .04, 0, 1.0, 0, .06, wood); f.B(-w / 2 - .06, w / 2 + .06, .98, 1.04, -.01, .08, wood); f.B(-w / 2 + .08, w / 2 - .08, .55, .9, .06, .065, '#6a4028');}
    if(crafted && head){
      for(let k=1;k<4;k++){
        const x=(k/4-.5)*(w+.2);
        f.B(x-.004,x+.004,.56,headH-.052,.11,.124,f.trim);
      }
      f.B(-w/2-.12,w/2+.12,headH-.037,headH-.02,.1,.112,f.trim);
      for(const sign of [-1,1])f.B(sign*(w/2+.04)-.005,sign*(w/2+.04)+.005,.12,.148,.035,l-.064,f.trim);
    }
    if (foot) f.B(-w / 2 - .04, w / 2 + .04, 0, .58, l - .05, l, wood);
    f.pad(-w / 2, w / 2, .3, h, .06, l - .06, '#f2eee6');
    const q0 = l * .34; f.pad(-w / 2 - .02, w / 2 + .02, h, h + .06, q0, l - .07, sheet); f.E(0, h + .05, (q0 + l) / 2, w * .92, .1, (l - q0) * .9, sheet);
    for (const x of [-w / 2 - .03, w / 2 + .01]) f.B(x, x + .02, h - .17, h + .05, q0, l - .07, sheet);
    f.pad(-w/2-.025,w/2+.025,h+.05,h+.108,q0-.02,q0+.2,turn);
    // 床尾搭毯和双道滚边，沿床侧垂下。
    if(head){
      f.pad(-w/2-.048,w/2+.048,h+.075,h+.126,l-.535,l-.188,turn);
      for(const sign of [-1,1])f.pad(sign*w/2-.047,sign*w/2+.047,h-.162,h+.116,l-.53,l-.19,turn);
      for(const z of [l-.489,l-.25]) f.B(-w/2-.017,w/2+.017,h+.124,h+.128,z,z+.009,wood);
    }
    for (const x of w > 1.2 ? [-w / 4, w / 4] : [0]) {f.E(x, h + .07, .32, .56, .15, .36, pillow); f.B(x - .25, x + .25, h + .02, h + .03, .16, .48, pillow);}
    f.solid(-w / 2 - .04, w / 2 + .04, 0, l, .6);},
  // 床头柜：抽屉、拉手、台灯（底座、灯杆、布灯罩：天黑了透暖光）、闹钟
  nightstand(f, c = '#8a5a3a', {lamp = true, clock = true} = {}) {f.B(-.22, .22, 0, .5, 0, .4, c); f.B(-.2, .2, .28, .46, .4, .41, c); f.B(-.05, .05, .36, .38, .41, .43, '#c8b27a'); f.B(-.2, .2, .04, .26, .4, .41, c); f.B(-.05, .05, .14, .16, .41, .43, '#c8b27a');
    if (lamp) {f.C(-.06, .2, .07, .5, .53, '#c8b27a', 12); f.C(-.06, .2, .012, .53, .8, '#c8b27a', 6); f.N(-.06, .2, .15, .72, .92, f.shade); f.C(-.06, .2, .05, .76, .8, f.lit, 8);}
    if (clock) {f.B(.08, .18, .5, .6, .1, .15, '#c23b2e'); f.C(.13, .155, .035, .53, .57, '#f4f1e8', 10);}
    f.solid(-.22, .22, 0, .4, .5);},
  // 大衣柜：两扇门、中缝、铜拉手、镜子、顶上压线、锁眼
  wardrobe(f, {w = 1.6, h = 2.1, d = .58, c = '#9a6b45', mirror = true} = {}) {
    if (fitted && f.furnishing) {f.furnishing(fit,'wardrobe',{w,h,d});}
    f.B(-w / 2, w / 2, .06, h, 0, d, c); f.B(-w / 2 + .02, w / 2 - .02, 0, .06, .02, d - .03, '#5a3a24'); f.B(-w / 2 - .02, w / 2 + .02, h, h + .05, -.0, d + .03, c);
    f.B(-.01, .01, .1, h - .1, d, d + .01, '#5a3a24'); for (const x of [-.06, .06]) f.B(x - .01, x + .01, h / 2 - .15, h / 2 + .15, d, d + .03, '#c8b27a'); f.B(.1, .12, h / 2 + .2, h / 2 + .24, d, d + .012, '#3a2a1a');
    for (const s of [-1, 1]) {f.B(s * w / 4 - w / 4 + .06, s * w / 4 + w / 4 - .06, h - .32, h - .3, d, d + .006, '#7a5034'); f.B(s * w / 4 - w / 4 + .06, s * w / 4 + w / 4 - .06, .25, .27, d, d + .006, '#7a5034');}
    if (mirror) f.mirror(-w / 2 + .12, -.1, .30, h - .34, d+.012); f.solid(-w / 2, w / 2, 0, d);},
  // 木沙发（老式三人座）：扶手、坐垫、两块靠垫、两个绣花抱枕
  sofaWood(f, {w = 1.8, wood = '#7a4a2c', cush = '#a8b89a', pil = '#c4574a'} = {}) {
    if (refinedHome && f.pad) {
      for(const [a,b] of [[-.5*w,-.5*w+.06],[.5*w-.06,.5*w]]) {
        f.B(a,b,.06,.66,.02,.6,wood);f.B(a-.012,b+.012,.66,.7,0,.64,'#6a402b');
      }
      f.B(-w/2,w/2,.34,.44,0,.62,wood);f.B(-w/2,w/2,.42,.96,0,.068,wood);
      f.B(-w/2,w/2,.935,.948,.067,.084,'#caa363');
      for(let k=0;k<3;k++){
        const x=(k-1)*(w-.14)/3, a=(w-.15)/6-.007;
        f.pad(x-a,x+a,.44,.535,.1,.6,cush);
        f.pad(x-a,x+a,.545,.897,.068,.17,cush);
      }
      for(const sign of [-1,1]){
        const x=sign*(w*.5-.24);
        f.pad(x-.15,x+.15,.54,.84,.175,.29,'#a84a35');
        f.B(x-.12,x+.12,.605,.615,.29,.292,'#e6c699');
        f.B(x-.12,x+.12,.625,.631,.29,.292,'#e6c699');
      }
      return f.solid(-w/2,w/2,0,.62,.96);
    }
    f.B(-w / 2, w / 2, .38, .44, 0, .62, wood); f.B(-w / 2, w / 2, .44, .9, 0, .08, wood); f.B(-w / 2 - .02, w / 2 + .02, .88, .93, -.01, .1, wood); for (const x of [-w / 2, w / 2 - .06]) {f.B(x, x + .06, 0, .66, 0, .62, wood); f.B(x - .01, x + .07, .64, .68, 0, .64, wood);}
    for (const x of [-w / 2 + .05, w / 2 - .1]) f.B(x, x + .05, 0, .38, .05, .57, wood); f.B(-w / 2 + .06, w / 2 - .06, .06, .1, .05, .57, wood);
    const n = w > 1.4 ? 3 : 2, cw = (w - .14) / n; for (let k = 0; k < n; k++) {const x0 = -w / 2 + .07 + k * cw; f.B(x0 + .01, x0 + cw - .01, .44, .52, .09, .6, cush); f.E(x0 + cw / 2, .66, .14, cw - .04, .3, .1, cush);}
    f.E(-w / 2 + .26, .6, .2, .34, .3, .12, pil); f.E(w / 2 - .26, .6, .2, .34, .3, .12, pil); f.solid(-w / 2, w / 2, 0, .62, .9);},
  // 布艺沙发（精装房）：底座、靠背、三块坐垫、扶手、抱枕
  sofa(f, {w = 2.2, c = '#b9b3a6', leg = '#3a3330', d = .9, pil = ['#d9c9a8', '#7a8a9a']} = {}) {
    if(renewed&&f.furnishing){f.furnishing(lounge,w,d,c,pil);return f.solid(-w/2,w/2,0,d,.85);}
    f.B(-w/2+.04,w/2-.04,.09,.15,.035,d-.035,leg);
    f.pad(-w/2+.02,w/2-.02,.15,.355,.025,d-.026,c);
    f.pad(-w/2,w/2,.18,.84,0,.183,c);
    for(const x of [-w/2,w/2-.16])f.pad(x,x+.16,.15,.645,.02,d,c);
    if(refinedHome){
      f.B(-w/2+.04,w/2-.04,.155,.166,d-.024,d-.02,'#bd986b');
      if(w>1.95){
        const x=w/2-.08;
        f.pad(x-.10,x+.10,.645,.679,.30,d-.03,'#48626c');
        f.pad(x+.08,x+.109,.30,.66,.30,d-.03,'#48626c');
        for(let k=0;k<10;k++)f.B(x+.08,x+.102,.254,.31,.31+k*(d-.36)/10,.321+k*(d-.36)/10,'#c9b594');
      }
    }
    const seats=w<1.12?1:w<1.95?2:3;for(let k=0;k<seats;k++){const x0=-w/2+.18+k*(w-.36)/seats+.007,x1=-w/2+.18+(k+1)*(w-.36)/seats-.007; f.pad(x0,x1,.355,.503,.197,d,c); f.pad(x0,x1,.51,.873,.185,.327,c);
      if(crafted){f.B(x0+.035,x1-.035,.472,.479,d,d+.003,f.luxe?'#b79267':'#e2d7bd');
        for(const x of [x0+.28*(x1-x0),x0+.72*(x1-x0)])f.S(x,.697,.327,.014,leg,.87);}}
    for (const x of [-w / 2 + .06, w / 2 - .06]) for(const z of [.085,d-.085])f.C(x,z,.021,0,.10,'#b28e59',10); if(seats===1)f.pad(-.18,.18,.51,.82,.33,.46,pil[0]);else{f.pad(-w/2+.18,-w/2+.56,.51,.88,.33,.47,pil[0]); f.pad(w/2-.56,w/2-.18,.51,.88,.33,.47,pil[1]);} f.solid(-w / 2, w / 2, 0, d, .85);},
  // 茶几：茶盘（紫砂壶、小茶杯）、烧水壶、遥控器、果盘
  teaTable(f, {w = .9, d = .55, c = '#6a3f26', tray = true, remote = true, fruit = true} = {}) {
    if(crafted && f.luxe)salon(f,w,d);
    if(refinedHome) {
      f.B(-w/2+.008,w/2-.008,.348,.36,.01,d-.01,'#ba9761');
      f.B(-w/2+.06,w/2-.12,.12,.149,.11,d-.06,'#344e5e');
      f.B(-w/2+.06,w/2-.12,.149,.175,.11,d-.06,'#eee1cd');
    }
    f.B(-w / 2, w / 2, .36, .42, 0, d, c); f.B(-w / 2 + .03, w / 2 - .03, .1, .12, .03, d - .03, c); for (const [x, z] of [[-w / 2 + .05, .05], [w / 2 - .05, .05], [-w / 2 + .05, d - .05], [w / 2 - .05, d - .05]]) f.B(x - .03, x + .03, 0, .36, z - .03, z + .03, c);
    if(fine1010 && f.furnishing) f.furnishing(styledItem,'tea1010',{w,d,tray,remote,fruit});
    else {
    if (tray) {if(crafted)teaTrim(f,d); f.B(-.25, .2, .42, .46, d / 2 - .15, d / 2 + .15, '#3a2a1e'); f.C(-.12, d / 2, .05, .46, .52, '#7a3e26', 12); f.S(-.12, .53, d / 2, .035, '#7a3e26', .6); f.B(-.07, -.03, .49, .5, d / 2 - .005, d / 2 + .005, '#7a3e26');
      for (const [x, z] of [[.02, d / 2 + .07], [.09, d / 2 + .07], [.02, d / 2 - .06], [.09, d / 2 - .06]]) f.C(x, z, .022, .46, .49, '#f2ead8', 8); f.C(.3, d / 2 - .1, .07, .42, .58, '#c0c4c4', 12); f.B(.36, .38, .5, .56, d / 2 - .12, d / 2 - .08, '#2a2a2a');}
    if (remote) {f.B(-.38, -.33, .42, .44, .06, .24, '#26282a'); f.B(-.37, -.34, .44, .442, .08, .12, '#c23b2e');}
    if (fruit) {f.C(.3, d - .14, .1, .42, .44, '#e8e2d4', 14); for (const [x, z, col] of [[.27, d - .16, '#e8892e'], [.33, d - .12, '#e8892e'], [.3, d - .18, '#d8c040']]) f.S(x, .48, z, .04, col);}
    }
    f.solid(-w / 2, w / 2, 0, d, .45);},
  // 电视柜：两格抽屉 + 柜上杂物（热水瓶、纸巾盒、相框、小盆栽、影碟机）
  tvStand(f, {w = 1.4, c = '#7a4a2c', h = .5, clutter = true} = {}) {f.B(-w / 2, w / 2, .04, h, 0, .42, c); f.B(-w / 2 + .02, w / 2 - .02, 0, .04, .02, .4, '#4a2e1c'); f.B(-w / 2 + .05, w / 2 - .05, .08, h - .08, .42, .425, '#5a3a24');
    for (const x of [-w / 4, w / 4]) {f.B(x - w / 4 + .06, x + w / 4 - .06, h - .2, h - .06, .425, .43, c); f.B(x - .05, x + .05, h - .14, h - .12, .43, .445, '#c8b27a');}
    if (clutter) {const L = -w / 2 + .14, R = w / 2 - .14; f.C(L, .2, .07, h, h + .34, '#c8402e', 12); f.C(L, .2, .045, h + .34, h + .4, '#d8d4c8', 10);
      f.B(L + .12, L + .3, h, h + .09, .12, .25, '#f2efe6'); f.B(L + .19, L + .23, h + .09, h + .12, .17, .2, '#ffffff');
      f.B(R - .1, R + .02, h, h + .16, .1, .12, '#b08a4a'); f.B(R - .09, R + .01, h + .01, h + .15, .121, .124, '#8aa8c0'); f.C(R + .02, .3, .06, h, h + .1, '#e8e2d4', 10); f.S(R + .02, h + .16, .3, .08, '#4a7a3a', 1.2);
      f.B(-.2, .2, h - .12, h - .06, .3, .41, '#26282a');}
    f.solid(-w / 2, w / 2, 0, .42, h);},
  tvBox(f, {w = .8, h = .48, y = .55, frame = '#202022'} = {}) {f.B(-w / 2 - .03, w / 2 + .03, y + .05, y + h + .08, .12, .17, frame); f.B(-.14, .14, y, y + .05, .05, .25, frame); f.B(-.03, .03, y + .02, y + .1, .14, .16, frame); f.B(-w / 2, -w / 2 + .1, y + .055, y + .07, .17, .172, '#c8c8c8');},
  // 冰箱：上下两门、把手、门上冰箱贴、顶上盖一块蕾丝罩布、放个饼干罐
  fridge(f, {w = .62, h = 1.65, c = '#e8ebe8', top = true} = {}) {f.B(-w / 2, w / 2, 0, h, 0, .62, c); f.B(-w / 2 + .01, w / 2 - .01, h * .62, h * .625, .62, .625, '#b8bcb8'); f.B(w / 2 - .1, w / 2 - .07, h * .66, h * .9, .62, .66, '#9aa0a0'); f.B(w / 2 - .1, w / 2 - .07, h * .3, h * .56, .62, .66, '#9aa0a0');
    if(!fine1010 || !f.furnishing)for (const [x, y, col] of [[-.18, h * .85, '#d8402e'], [-.06, h * .8, '#3a8ad8'], [-.15, h * .72, '#e8c040'], [-.2, h * .5, '#f2f2f2']]) f.B(x - .035, x + .035, y - .03, y + .03, .625, .632, col);
    if(fine1010 && f.furnishing) f.furnishing(styledItem,'fridge1010',{w,h,top});
    if (top) {f.B(-w / 2 - .01, w / 2 + .01, h, h + .006, -.01, .63, '#f6f2ea'); f.B(-w / 2 - .01, w / 2 + .01, h - .1, h, .625, .63, '#f6f2ea'); f.C(-.1, .3, .1, h, h + .16, '#c8402e', 14); f.C(.15, .3, .08, h, h + .1, '#e8d8a0', 12);}
    f.solid(-w / 2, w / 2, 0, .62);},
  table(f, {w = .8, d = .8, h = .75, c = '#8a5a3a', top = null, cloth = null} = {}) {
    if (fitted && f.furnishing) {if(w>=1.39 && d>=.79 && h>.67)f.furnishing(fit,'dinner',{w,d,h});}
    f.B(-w / 2, w / 2, h - .04, h, 0, d, top || c); f.B(-w / 2 + .04, w / 2 - .04, h - .1, h - .04, .04, d - .04, c); for (const [x, z] of [[-w / 2 + .05, .05], [w / 2 - .05, .05], [-w / 2 + .05, d - .05], [w / 2 - .05, d - .05]]) f.B(x - .025, x + .025, 0, h - .04, z - .025, z + .025, c);
    if (cloth) {f.B(-w / 2 - .02, w / 2 + .02, h, h + .004, -.02, d + .02, cloth); for (const [a, b, z0, z1] of [[-w / 2 - .02, w / 2 + .02, -.022, -.02], [-w / 2 - .02, w / 2 + .02, d + .02, d + .022]]) f.B(a, b, h - .12, h + .004, z0, z1, cloth);}
    f.solid(-w / 2, w / 2, 0, d, h);},
  stool(f, x, z, c = '#c23b2e') {f.C(x, z, .16, .42, .45, c, 14); f.N(x, z, .14, 0, .42, c);},
  chair(f, x, z, c = '#8a5a3a') {
    if (fitted && f.furnishing) {return f.furnishing(fit,'chair',{u:-x,v:z,c});}
    if(crafted) chairTrim(f,x,z); f.B(x - .2, x + .2, .44, .48, z - .2, z + .2, c); f.B(x - .2, x + .2, .48, .9, z + .16, z + .2, c); for (const [a, b] of [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]]) f.B(x + a - .02, x + a + .02, 0, .44, z + b - .02, z + b + .02, c);},
  // 书桌：台灯（灯罩天黑发光）、摊开的作业本、笔筒、几本书
  desk(f, {w = 1.1, d = .55, c = '#8a5a3a', lampC = '#2f6b4f'} = {}) {f.B(-w / 2, w / 2, .72, .76, 0, d, c); f.B(-w / 2, -w / 2 + .4, 0, .72, 0, d, c); f.B(w / 2 - .04, w / 2, 0, .72, 0, d, c); for (const y of [.25, .48]) f.B(-w / 2 + .05, -w / 2 + .35, y, y + .015, d, d + .01, '#5a3a24');
    if(crafted){
      for(const y of [.15,.36,.59]) f.B(-w/2+.116,-w/2+.284,y,y+.014,d,d+.026,f.trim);
      for(let j=0;j<6;j++)f.B(.075,.17,.7802,.781,.19+j*.03,.192+j*.03,'#888c8c');
      f.C(w/2-.18,.25,.081,1.085,1.098,f.trim,10);
    }
    f.C(w / 2 - .18, .14, .07, .76, .78, lampC, 10); f.B(w / 2 - .19, w / 2 - .17, .78, 1.12, .13, .15, lampC); f.C(w / 2 - .18, .25, .08, 1.08, 1.16, lampC, 10); f.C(w / 2 - .18, .25, .06, 1.06, 1.08, f.lit, 10);
    f.B(-.1, .2, .76, .78, .15, .38, '#f4f1e8'); f.B(.04, .05, .78, .785, .2, .32, '#3a5a9a'); f.C(-w / 2 + .12, .12, .04, .76, .88, '#3a7a9a', 10); for (const [x, col] of [[-.02, '#3a7ab8'], [.0, '#c23b2e'], [.02, '#2a2a2a']]) f.B(-w / 2 + .11 + x, -w / 2 + .12 + x, .88, .95, .11, .12, col);
    for (let k = 0; k < 4; k++) f.B(-w / 2 + .3 + k * .045, -w / 2 + .34 + k * .045, .76, .96 - (k % 2) * .04, .03, .2, ['#b94a3a', '#d8b46a', '#3e6a8a', '#5a7a4a'][k]); f.solid(-w / 2, w / 2, 0, d, .76);},
  bookshelf(f, {w = .9, h = 1.8, d = .32, c = '#8a5a3a'} = {}) {f.B(-w / 2, w / 2, 0, h, 0, .02, c); for (const x of [-w / 2, w / 2 - .02]) f.B(x, x + .02, 0, h, 0, d, c); const BC = ['#b94a3a', '#3e6a8a', '#d8b46a', '#5a7a4a', '#8a5a8a', '#e8e0d0'];
    for (let k = 0; k <= 4; k++) {const y = k * (h - .02) / 4; f.B(-w / 2, w / 2, y, y + .02, 0, d, c); if (k < 4) {let x = -w / 2 + .04; while (x < w / 2 - .1) {const bw = .03 + ((x * 97 + k * 13) % 1 + 1) % 1 * .04, bh = .18 + ((x * 31 + k) % 1 + 1) % 1 * .12; f.B(x, x + bw, y + .02, y + .02 + bh, .03, d - .04, BC[Math.floor((x + 9) * 37 + k) % BC.length]); x += bw + .006;}}} f.solid(-w / 2, w / 2, 0, d);},
  // 灶台柜：柜门缝、拉手、台面前沿
  counter(f, {w = 2, d = .6, h = .85, body = '#e8e4da', top = '#d8d2c6'} = {}) {
    if (fitted && f.furnishing) {f.furnishing(fit,'counter',{w,h,d,top}); return f.solid(-w/2,w/2,0,d,h);}
    f.B(-w / 2, w / 2, .08, h - .04, 0, d - .02, body); f.B(-w / 2 + .02, w / 2 - .02, 0, .08, 0, d - .07, '#6a6a66'); f.B(-w / 2, w / 2, h - .04, h, 0, d, top); f.B(-w / 2, w / 2, h - .06, h - .04, d - .02, d, top);
    if(crafted) drawers(f,w,d,h);
    else for (let x = -w / 2 + .3; x < w / 2; x += .6) {f.B(x - .1, x + .1, h - .16, h - .14, d - .02, d, '#9aa0a0'); f.B(x + .29, x + .31, .1, h - .07, d - .02, d - .015, '#a8a49a');} f.solid(-w / 2, w / 2, 0, d, h);},
  // 双眼灶 + 一口铁锅、一个汤锅
  stove(f, x, z, {h = .85, c = '#2a2a2c', pots = true} = {}) {
    if (fitted && f.furnishing) {return f.furnishing(fit,'stove',{u:-x,v:z,h,pots});}
    f.B(x - .36, x + .36, h, h + .03, z - .22, z + .22, c); for (const dx of [-.18, .18]) {f.C(x + dx, z, .1, h + .03, h + .05, '#4a4a4c', 14); f.C(x + dx, z, .05, h + .05, h + .06, '#7a3a1e', 10);} for (const dx of [-.12, .12]) f.C(x + dx, z + .2, .02, h - .02, h + .02, '#c8ccce', 8);
    if(crafted){
      for(const dx of [-.12,.12]){f.C(x+dx,z+.186,.024,h+.03,h+.05,f.trim,8);f.B(x+dx-.002,x+dx+.002,h+.05,h+.052,z+.168,z+.184,c);}
      if(pots)for(const s of [-1,1])f.B(x+.18+s*.13-.03,x+.18+s*.13+.03,h+.159,h+.178,z-.019,z+.019,c);
    }
    if (pots) {f.N(x - .18, z, .17, h + .05, h + .12, '#2a2a2a'); f.B(x - .4, x - .33, h + .1, h + .115, z - .01, z + .01, '#3a2a1a'); f.C(x + .18, z, .11, h + .06, h + .2, '#b8bcbe', 14); f.C(x + .18, z, .115, h + .2, h + .215, '#a8acae', 14); f.S(x + .18, h + .225, z, .015, '#2a2a2a');}},
  sink(f, x, z, {h = .85} = {}) {
    if (fitted && f.furnishing) {return f.furnishing(fit,'sink',{u:-x,v:z,h});}
    if(crafted){
      f.B(x-.245,x+.245,h+.0052,h+.006,z-.154,z+.154,'#6f787b');
      f.C(x,z,.039,h+.006,h+.009,'#bfc5c4',12);
      f.C(x,z,.023,h+.009,h+.01,'#3b4646',12);
      f.C(x,z-.02,.015,h+.248,h+.292,'#b9bdbc',8);
    }
    f.B(x - .3, x + .3, h, h + .005, z - .2, z + .2, '#b8bec0'); f.B(x - .25, x + .25, h - .14, h + .004, z - .16, z + .16, '#8a9092'); f.C(x, z - .17, .015, h, h + .3, '#c8ccce', 8); f.B(x - .015, x + .015, h + .28, h + .3, z - .17, z - .02, '#c8ccce'); f.B(x + .06, x + .12, h + .005, h + .03, z - .19, z - .15, '#e8d84a');},
  hood(f, x, {y = 1.6, w = .8, c = '#c8ccce'} = {}) {
    if (fitted && f.furnishing) {return f.furnishing(fit,'hood',{u:-x,Y:y,w});}
    f.B(x - w / 2, x + w / 2, y, y + .25, 0, .5, c); f.B(x - .12, x + .12, y + .25, y + .9, 0, .26, c); f.B(x - w / 2 + .05, x + w / 2 - .05, y - .005, y, .05, .45, '#8a8e90'); for (const dx of [-.06, 0, .06]) f.B(x + dx - .015, x + dx + .015, y + .1, y + .14, .5, .505, '#3a3a3a');},
  wallCab(f, {w = 1.6, y0 = 1.5, y1 = 2.2, c = '#e8e4da'} = {}) {
    if (fitted && f.furnishing) {return f.furnishing(fit,'wall',{w,y0,y1});}
    f.B(-w / 2, w / 2, y0, y1, 0, .34, c); for (let x = -w / 2 + .4; x < w / 2 - .1; x += .4) {f.B(x - .005, x + .005, y0 + .02, y1 - .02, .34, .345, '#a8a49a'); f.B(x - .06, x - .04, y0 + .04, y0 + .14, .34, .36, '#9aa0a0');}},
  // 厨房小东西：电饭煲、砧板菜刀、调料瓶（酱油、醋、花生油、盐罐）、一摞碗、筷子筒、电热水壶
  riceCooker(f, x, z, {h = .85} = {}) {f.C(x, z, .14, h, h + .2, '#f4f2ec', 16); f.E(x, h + .2, z, .27, .1, .27, '#f4f2ec'); f.B(x - .05, x + .05, h + .08, h + .13, z + .13, z + .15, '#c23b2e'); f.B(x - .03, x + .03, h + .24, h + .26, z - .02, z + .02, '#888');},
  board(f, x, z, {h = .85} = {}) {f.B(x - .2, x + .2, h, h + .025, z - .14, z + .14, '#c8a272'); f.B(x - .05, x + .12, h + .025, h + .03, z - .02, z + .03, '#c8ccce'); f.B(x - .12, x - .05, h + .025, h + .04, z - .01, z + .02, '#2a2a2a'); f.B(x + .05, x + .1, h + .025, h + .05, z + .05, z + .09, '#3a8a3a');},
  condiments(f, x, z, {h = .85} = {}) {for (const [dx, r, hh, col, cap] of [[-.12, .03, .22, '#3a1e12', '#c23b2e'], [-.05, .03, .2, '#5a2a1a', '#e8c040'], [.03, .04, .26, '#e8c860', '#3a8a3a'], [.11, .035, .1, '#f2f2f2', '#3a8ad8']]) {f.C(x + dx, z, r, h, h + hh, col, 10); f.C(x + dx, z, r * .5, h + hh, h + hh + .03, cap, 8);}},
  bowls(f, x, z, {h = .85, n = 4, c = '#f2efe6'} = {}) {for (let k = 0; k < n; k++) f.N(x, z, .075, h + k * .025, h + k * .025 + .06, k % 2 ? c : '#e8eef2'); f.C(x + .18, z, .04, h, h + .14, '#c8a272', 10); for (const dx of [-.01, .01]) f.B(x + .18 + dx - .003, x + .18 + dx + .003, h + .1, h + .24, z - .003, z + .003, '#d8b884');},
  kettle(f, x, z, {h = .85, c = '#d8d8d4'} = {}) {f.C(x, z, .1, h, h + .02, '#2a2a2a', 12); f.C(x, z, .085, h + .02, h + .2, c, 12); f.B(x + .08, x + .1, h + .05, h + .18, z - .015, z + .015, '#2a2a2a');},
  // 卫生间：坐便（水箱、盖）、洗手盆、镜柜、毛巾架、电热水器、淋浴、拖把桶
  toilet(f, {c = '#f4f4f2'} = {}) {
    if (fitted && f.furnishing) {f.furnishing(fit,'wc');return f.solid(-.2,.2,0,.65,.5);}
    f.B(-.19, .19, 0, .4, .02, .22, c); f.B(-.18, .18, .4, .78, 0, .18, c); f.B(-.19, .19, .78, .8, -.005, .19, c); f.B(-.03, .03, .8, .81, .05, .1, '#c8ccce'); f.C(0, .42, .2, 0, .4, c, 16); f.C(0, .42, .21, .4, .44, c, 16); f.C(.12, .3, .06, .5, .62, '#f6f6f2', 12); f.solid(-.2, .2, 0, .65, .5);},
  basin(f, {c = '#f4f4f2', mirror = true, y = .82} = {}) {f.B(-.28, .28, y - .14, y, 0, .44, c); f.C(0, .5 * .44, .05, 0, y - .14, c, 10); f.C(0, .08, .015, y, y + .22, '#c8ccce', 8); f.B(-.015, .015, y + .2, y + .22, .08, .2, '#c8ccce');
    f.C(-.18, .06, .03, y, y + .1, '#7ac0e0', 8); f.C(.2, .07, .025, y, y + .14, '#f0f0f0', 8); f.B(.16, .24, y, y + .02, .3, .4, '#e8d84a'); if (mirror) f.mirror(-.3,.3,1.12,1.86,.02); f.solid(-.28, .28, 0, .44, y);},
  mirrorCab(f, {w = .6, y0 = 1.1, y1 = 1.75, c = '#f0eee8'} = {}) {
    if (fitted && f.furnishing) {f.furnishing(fit,'mirror',{w,y0,y1,h:y1-y0});}
    f.B(-w / 2, w / 2, y0, y1, 0, .14, c); f.mirror(-w/2+.024,w/2-.024,y0+.024,y1-.024,.149);
    f.B(-w/2,w/2,y0-.035,y0,0,.227,c);
    f.B(-w/2+.02,w/2-.02,y1-.018,y1-.006,.14,.162,f.lit);
    f.light(0,.45,1.6,y1);
    for (const [x, col] of [[-.18, '#e8a0b0'], [-.08, '#7ac0e0'], [.05, '#f0f0f0'], [.15, '#c8e0a0']]) {f.C(x,.187,.023,y0,y0+.081,col,16);f.C(x,.187,.015,y0+.081,y0+.1,"#bc995f",12);}},
  towelRack(f, {w = .6, y = 1.5, towels = ['#e8a0a0', '#a0c0e0']} = {}) {f.B(-w / 2, w / 2, y - .01, y + .01, .06, .08, '#c8ccce'); for (const x of [-w / 2, w / 2 - .02]) f.B(x, x + .02, y - .02, y + .02, 0, .08, '#c8ccce');
    towels.forEach((col, k) => {const x0 = -w / 2 + .05 + k * (w - .1) / towels.length, x1 = x0 + (w - .1) / towels.length - .03; f.B(x0, x1, y - .55, y + .01, .045, .065, col); f.B(x0, x1, y - .3, y + .01, .085, .1, col);});},
  heater(f, {y = 1.85, w = .7} = {}) {f.C(0, .2, .2, y, y + .02, '#f0f0ee', 16); f.B(-w / 2, w / 2, y - .2, y + .2, 0, .4, '#f0f0ee'); f.B(-w / 2 + .05, -w / 2 + .15, y - .1, y + .05, .4, .41, '#3a8ad8'); for (const x of [-.1, .1]) f.C(x, .2, .015, y - .5, y - .2, x < 0 ? '#c23b2e' : '#3a8ad8', 6);},
  shower(f, {y = 2.0, curtain = '#cfe0e8', w = .9, d = .9} = {}) {f.C(0, .02, .012, .8, y, '#c8ccce', 8); f.B(-.012, .012, y - .02, y, .02, .3, '#c8ccce'); f.C(0, .32, .08, y - .06, y - .03, '#c8ccce', 14); f.B(-.12, .12, 1.0, 1.06, 0, .06, '#c8ccce'); f.B(.18, .3, 1.15, 1.17, 0, .12, '#c8ccce');
    f.C(.24, .06, .03, 1.17, 1.3, '#e8a040', 8); f.C(.2, .06, .025, 1.17, 1.28, '#f0f0f0', 8);
    if (curtain) {f.B(-w / 2, w / 2, y + .15, y + .17, d, d + .02, '#c8ccce'); f.B(-w / 2, -w / 2 + .5, .15, y + .15, d - .01, d + .01, curtain);} f.B(-w / 2, w / 2, 0, .006, 0, d, '#d8dcdc'); f.C(0, d / 2, .04, .006, .01, '#8a9092', 10);},
  mopBucket(f, x, z, {c = '#3a7ab8'} = {}) {f.N(x, z, .16, 0, .28, c); f.B(x - .002, x + .002, .28, .32, z - .15, z + .15, '#888'); f.C(x + .05, z, .015, .1, 1.3, '#c8a272', 6); f.C(x + .05, z, .07, .05, .2, '#e8e2d4', 10);},
  washer(f, {c = '#f0f0ee'} = {}) {
    if (fitted && f.furnishing) {f.furnishing(fit,'washer',{c});return f.solid(-.3,.3,0,.58,.85);}
    f.B(-.3, .3, 0, .85, 0, .58, c); f.C(0, .58, .2, .3, .32, '#9ab0bc', 18); f.B(-.25, .25, .74, .8, .58, .59, '#c8ccce'); f.B(-.2, -.12, .76, .79, .59, .6, '#3a8ad8'); f.B(.15, .2, .76, .79, .59, .6, '#c23b2e'); f.solid(-.3, .3, 0, .58, .85);},
  plant(f, x, z, {s = 1, pot = '#b86a3a', leaf = '#4a7a3a', y = 0} = {}) {f.N(x, z, .16 * s, y, y + .3 * s, pot); f.C(x, z, .17 * s, y + .28 * s, y + .31 * s, pot, 12); if(refinedHome && f.foliage) return f.foliage(x,z,y,s,leaf); f.S(x, y + .5 * s, z, .26 * s, leaf, 1.3); f.S(x + .1 * s, y + .7 * s, z, .16 * s, leaf); f.S(x - .08 * s, y + .66 * s, z + .05 * s, .14 * s, '#5a8a48');},
  // 木花架（两层）+ 上面一盆绿萝
  plantStand(f, x, z, {h = .62, c = '#6a4028', s = .8, leaf = '#4a7a3a'} = {}) {f.C(x, z, .2, h - .03, h, c, 14); f.C(x, z, .17, .2, .23, c, 14); for (let k = 0; k < 4; k++) {const a = k * 1.571 + .785; f.B(x + Math.cos(a) * .14 - .015, x + Math.cos(a) * .14 + .015, 0, h - .03, z + Math.sin(a) * .14 - .015, z + Math.sin(a) * .14 + .015, c);}
    FURN.plant(f, x, z, {s, y: h, leaf}); for (let k = 0; k < 4; k++) f.E(x + (k - 1.5) * .09, h - .05 - k % 2 * .08, z + .16, .07, .22, .05, leaf); f.solid(x - .2, x + .2, z - .2, z + .2, h + .6);},
  // 鞋柜：两层板、上面几双鞋，门口地上摆两双拖鞋
  shoeRack(f, {w = .8, c = '#8a5a3a', slippers = true, d = .32} = {}) {f.B(-w / 2, w / 2, 0, .9, 0, d, c); for (const y of [.3, .6]) f.B(-w / 2 + .02, w / 2 - .02, y, y + .015, d - .02, d + .002, '#5a3a24'); f.B(-w / 2 - .01, w / 2 + .01, .9, .92, -.01, d + .01, c);
    f.B(-w / 2 + .05, -w / 2 + .3, .92, .94, .05, d - .04, '#e8e0c8'); f.B(w / 2 - .25, w / 2 - .05, .92, 1.05, .06, d - .1, '#c8a272');
    if (slippers) for (const [x, z, col] of [[-.2, d + .13, '#3a7ab8'], [.15, d + .18, '#c84a6a']]) for (const dx of [-.055, .055]) {f.B(x + dx - .045, x + dx + .045, 0, .02, z, z + .26, col); f.B(x + dx - .045, x + dx + .045, .02, .06, z + .12, z + .22, col);}
    f.solid(-w / 2, w / 2, 0, d, .9);},
  // 落地灯：圆底座、细杆、布灯罩（天黑透暖光）
  floorLamp(f, x, z, {h = 1.55, c = '#3a3a3a'} = {}) {f.C(x, z, .16, 0, .03, c, 16); f.C(x, z, .012, .03, h - .1, c, 6); f.N(x, z, .22, h - .3, h, f.shade); f.C(x, z, .06, h - .22, h - .16, f.lit, 8); if (f.light) f.light(x, z, 2.6, h - .3); f.solid(x - .17, x + .17, z - .17, z + .17, h);},
  // 浴室柜：柜体、台面、台上盆、龙头、两格抽屉拉手
  vanity(f, {w = .8, c = '#f2f0ea', top = '#e6e2da', y = .85, n = 1} = {}) {
    if (fitted && f.furnishing) {f.furnishing(fit,'vanity',{w,h:y,n,top});return f.solid(-w/2,w/2,0,.5,y);}
    f.B(-w / 2, w / 2, .2, y - .04, 0, .48, c); f.B(-w / 2, w / 2, y - .04, y, 0, .5, top);   // n = 2：双台盆
    for (const x of n > 1 ? [-w / 4, w / 4] : [0]) {f.sink(x,y,.274); f.C(x, .07, .014, y, y + .26, '#c8ccce', 8); f.B(x - .012, x + .012, y + .24, y + .26, .07, .19, '#c8ccce');}
    for(let j=0;j<Math.floor(w/.038);j++){const x=-w/2+.01+j*.038; f.B(x,x+.011,.21,y-.051,.48,.486,c);}
    f.B(-w/2+.012,w/2-.012,y-.065,y-.055,.486,.49,'#be995f');
    for (const yy of [.42, .64]) f.B(-.12, .12, yy, yy + .015, .48, .5, '#9aa0a0'); f.B(-w / 2 + .03, w / 2 - .03, y - .2, y - .19, .48, .485, '#d8d4cc'); f.C(w / 2 - .1, .1, .03, y, y + .14, '#e8d8c8', 8); f.solid(-w / 2, w / 2, 0, .5, y);},
  // 嵌入式双开门冰箱
  fridge2(f, {w = .9, h = 1.8, c = '#cfd2d2'} = {}) {f.B(-w / 2, w / 2, 0, h, 0, .66, c); f.B(-.005, .005, .02, h - .02, .66, .665, '#8a8e90'); for (const x of [-.06, .06]) f.B(x - .012, x + .012, h * .4, h * .85, .665, .7, '#a8acae'); f.B(-w / 2 + .1, -w / 2 + .3, h * .6, h * .72, .66, .662, '#2a3a4a'); f.solid(-w / 2, w / 2, 0, .66);},
  rug(f, {w = 2, d = 1.4, c = '#a8574a'} = {}) {if (refinedHome && f.woven) return f.woven(w,d,c); f.B(-w / 2, w / 2, 0, .008, 0, d, c); f.B(-w / 2 + .08, w / 2 - .08, .008, .01, .08, d - .08, '#d8c8a0'); f.B(-w / 2 + .12, w / 2 - .12, .01, .012, .12, d - .12, c);},
};

// ---- 小区夜灯（v692）：路灯、单元门 / 大堂雨棚下的筒灯、门廊灯、庭院矮灯 ----
// list 每项 {u, v, y = 0, k: 'post' | 'down' | 'wall' | 'garden', h}，坐标是 grp 自己的（u 朝东、v 朝北，组内 (u, y, −v)）
// 做法：灯头自发光 + 光晕点 + 地上一圈暖色光斑（叠加贴花），再把 patch 里这些组的不透明材质接上「附近有灯就亮一圈」（只在这几盏灯附近，不改全局光）
// glow：天黑后跟着发暖光的材质（大堂玻璃门之类），按 emissiveMap = map 处理
export function makeYardLights(ctx, grp, list, {patch = [grp], glow = []} = {}) {
  const T = ctx.THREE, NY = 48, toy = m => {m.userData.toy = true; return m;};
  const poleM = toy(new T.MeshStandardMaterial({color: '#3b3f44', roughness: .55, metalness: .4}));
  const headM = toy(new T.MeshStandardMaterial({color: '#fff6e2', emissive: '#ffd59a', emissiveIntensity: .1, roughness: .4}));
  const blob = (() => {const [c, q] = ctx.cv(128, 128), gr = q.createRadialGradient(64, 64, 2, 64, 64, 63); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); return ctx.ctex(c, false);})();
  const poolM = toy(new T.MeshBasicMaterial({map: blob, color: '#ffbf73', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}));
  const haloM = toy(new T.PointsMaterial({map: blob, color: '#ffd9a0', size: 2.2, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false}));
  const SPEC = {post: {h: 4.2, r: 7.5, pr: 7, head: [.5, .14, .26]}, down: {h: 0, r: 3.6, pr: 3.2, head: [.22, .03, .22]}, wall: {h: 0, r: 3.2, pr: 2.8, head: [.16, .26, .1]}, garden: {h: .75, r: 0, pr: 2.0, head: [.14, .12, .14]}};
  const poles = [], heads = [], pools = [], halo = [], LW = [], m4 = new T.Matrix4(), q0 = new T.Quaternion(), V = (x, y, z) => new T.Vector3(x, y, z);
  for (const o of list) {const s = SPEC[o.k] || SPEC.post, h = o.h ?? s.h, y = o.y || 0, hy = o.k === 'down' || o.k === 'wall' ? y : y + h;
    if (o.k === 'post' || o.k === 'garden') poles.push(m4.clone().compose(V(o.u, y + h / 2, -o.v), q0, V(o.k === 'post' ? .09 : .07, h, o.k === 'post' ? .09 : .07)));
    if (o.k === 'post') heads.push(m4.clone().compose(V(o.u, hy, -o.v), q0, V(...s.head)), m4.clone().compose(V(o.u, hy - .1, -o.v), q0, V(.36, .06, .2)));
    else heads.push(m4.clone().compose(V(o.u, hy, -o.v), q0, V(...s.head)));
    const gy = o.gy ?? 0; pools.push(m4.clone().compose(V(o.u, gy + .04, -o.v), new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)), V(s.pr * 2, s.pr * 2, 1)));
    halo.push(o.u, hy - .05, -o.v); if (s.r) LW.push([o.u, hy - .2, o.v, s.r]);}
  const inst = (geo, mat, arr) => {if (!arr.length) return; const im = new T.InstancedMesh(geo, mat, arr.length); arr.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; grp.add(im); return im;};
  inst(new T.CylinderGeometry(1, 1.3, 1, 8), poleM, poles); inst(new T.BoxGeometry(1, 1, 1), headM, heads); const pl = inst(new T.PlaneGeometry(1, 1), poolM, pools); if (pl) pl.renderOrder = 2;
  {const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(halo, 3)); const pts = new T.Points(g, haloM); pts.frustumCulled = false; pts.renderOrder = 3; grp.add(pts);}
  // 灯附近的楼、墙、地、树被照亮：世界坐标里的灯位
  grp.updateMatrixWorld(true); const U = {uYL: {value: 0}, uYP: {value: Array.from({length: NY}, () => new T.Vector4())}, uYN: {value: Math.min(NY, LW.length)}};
  LW.slice(0, NY).forEach(([u, y, v, r], i) => {const p = V(u, y, -v).applyMatrix4(grp.matrixWorld); U.uYP.value[i].set(p.x, p.y, p.z, r);});
  const patchM = m => {if (!m || !m.isMeshStandardMaterial || m.userData.yardLit || m.transparent || m === headM || m === poleM) return; m.userData.yardLit = true; const before = m.onBeforeCompile, ck = m.customProgramCacheKey.bind(m);
    m.onBeforeCompile = (sh, r) => {if (before) before.call(m, sh, r); Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 vYW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        {vec4 yw = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
        yw = instanceMatrix * yw;
        #endif
        vYW = (modelMatrix * yw).xyz;}`);
      sh.fragmentShader = `varying vec3 vYW; uniform float uYL; uniform vec4 uYP[${NY}]; uniform int uYN;\n` + sh.fragmentShader.replace('#include <lights_fragment_end>', `
        #ifdef RE_IndirectDiffuse
        if (uYL > .001) {float L = 0.; for (int i = 0; i < ${NY}; i++) {if (i >= uYN) break; vec4 p = uYP[i]; float d = length(vYW - p.xyz); L += 1. - smoothstep(.5, p.w, d);}
          irradiance += vec3(1., .84, .6) * uYL * min(L, 1.6) * 2.6;}
        #endif
        #include <lights_fragment_end>`);};
    m.customProgramCacheKey = () => ck() + '|yardLit'; m.needsUpdate = true;};
  const patchAll = () => {for (const p of patch) p.traverse(o => {if (o.isMesh && !o.isInstancedMesh || o.isInstancedMesh && o.material !== poolM && o.material !== headM && o.material !== poleM) for (const m of [].concat(o.material)) patchM(m);});};
  patchAll();
  for (const m of glow) {if (m.map && !m.emissiveMap) m.emissiveMap = m.map; m.emissive = new T.Color('#ffdcaa'); m.emissiveIntensity = 0; m.needsUpdate = true;}
  let last = -1, acc = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {acc += dt || .016; if (acc < .25) return; acc = 0; const n = ctx.U && ctx.U.uNight ? ctx.U.uNight.value : 0, k = Math.min(1, Math.max(0, (n - .3) / .5)); if (Math.abs(k - last) < .01) return; last = k;
    headM.emissiveIntensity = .1 + 2.4 * k; poolM.opacity = .6 * k; haloM.opacity = .85 * k; U.uYL.value = k; for (const m of glow) m.emissiveIntensity = 1.1 * k;});
  return {patch: patchAll, U};
}
