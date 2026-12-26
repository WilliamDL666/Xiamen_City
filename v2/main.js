import {fieldLines,prepareFields} from './field_lines.js?v=1012';
import {nanGrade} from './nanputuo.js?v=1012';
import {zhongGrade,zhongBridges} from './zhongpark_plan.js?v=1012';
import {guardGL} from './gl_guard.js?v=1012';
import {pix} from './freepix.js?v=1012';
import {northGrade} from './northview_plan.js?v=1012';
import {dryAlley} from './harbour_plan.js?v=1012';
import {makeExpress} from './express.js?v=1012';
import {travelHud,compact} from './travel_hud.js?v=1012';
// 厦门 1:1 样板区 —— 引擎主体：渲染、天空和时间、地形和海、分块管理、俯瞰/步行
import * as THREE from 'three';
import {MapControls} from 'three/addons/controls/MapControls.js';
import {Sky} from 'three/addons/objects/Sky.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';   // 生图建模 夜景：夜里泛光
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {HorizontalTiltShiftShader} from 'three/addons/shaders/HorizontalTiltShiftShader.js';
import {VerticalTiltShiftShader} from 'three/addons/shaders/VerticalTiltShiftShader.js';
import {waterPark} from './park_water.js?v=1012';
import {oriental} from './park_east.js?v=1012';
import {dreamland} from './park_rides.js?v=1012';
import {resort} from './park.js?v=1012';
import {firstSchool} from './first_school.js?v=1012';
import {openZhongshan} from './zs_hospital.js?v=1012';
import {tablePlay} from './table_play.js?v=1012';
import {grounds} from './grounds.js?v=1012';
import {university} from './university.js?v=1012';
import {cityWalk} from './atlas.js?v=1012';
import {makeCity} from './city.js?v=1012';
import {summer} from './summer.js?v=1012';
import {makeStyle} from './style.js?v=1012';
import {makeLandmarks} from './landmarks.js?v=1012';
import {routeData,routeBays,enabled as hasStops,protectPoles} from './stop_rules.js?v=1012';
import {clearShelters} from './finish_curbs.js?v=1012';
import {makeStreet} from './street.js?v=1012';
import {outings} from './outings.js?v=1012';
import {here as visitArea} from './venue_map.js?v=1012';
import {makeMinimap} from './minimap.js?v=1012';
import {makeDrive} from './drive.js?v=1012';
import {makeVehicleEnergy} from './vehicle_energy.js?v=1012';
import {makeRide} from './ride.js?v=1012';
import {airportRoads} from './airport_road.js?v=1012';
import {northernCoast,shoreGrid,drawNorth} from './gaoqi_land.js?v=1012';
import {makeGaoqiRoads} from './gaoqi_roads.js?v=1012';
import {makeGaoqiBlocks} from './gaoqi_blocks.js?v=1012';
import {makeGame} from './game.js?v=1012';
import {makeDockEntry} from './dock_entry.js?v=1012';
import {makeGarage} from './garage.js?v=1012';
import {makeQuests} from './quest.js?v=1012';
import {makeTutorial} from './tutorial.js?v=1012';
import {makeToyfy} from './toyfy.js?v=1012';
import {makeLandmarks2} from './landmarks2.js?v=1012';
import {makeGuide} from './guide.js?v=1012';
import {reserveCoast, makeCoast} from './island_action.js?v=1012';
import {installFieldAudio} from './vehicle_audio.js?v=1012';
import {makeStation} from './station.js?v=1012';
import {splitBig, makeAutoRes, makeFarCull, makeLazyMatrix, makeRenderSkip} from './perf.js?v=1012';
import {makeXmMarks} from './xmmarks.js?v=1012';
import {makeIndoor} from './indoor.js?v=1012';
import {makeScenery, lookChunks} from './scenery.js?v=1012';   // 地编 景色七项（?oldlook 不生效 = 老画面）   // 室内模式：进帝景苑 / 双子塔 / 商场后少画看不清的户外小件、阴影降频（生图建模）

const $ = s => document.querySelector(s);
const timings=new URLSearchParams(location.search).has('timings');
const stamp=s=>{if(timings)console.info('[xm]',Math.round(performance.now()),s,Math.round((performance.memory?.usedJSHeapSize||0)/1048576))};
const lean=!!window.xmBudget?.safe, ceiling=()=>window.xmBudget?.ratio()||1;
let peak=0;
const prog = (f, t) => {if(t&&!t.startsWith('地块'))stamp(t);peak=Math.max(f,peak); f=peak;$('#load .p i').style.width = (f * 100).toFixed(1) + '%'; if (t) $('#load .t').textContent = t;};

// ---------- 渲染器、相机 ----------
const renderer = new THREE.WebGLRenderer({antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false});
renderer.setPixelRatio(Math.min(devicePixelRatio, ceiling()));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
lookChunks(THREE, renderer);   // 地编 景色：雾曲线等着色器片段，要在任何材质编译前换
$('#app').appendChild(renderer.domElement);
const glGuard = window.__glGuard = guardGL(renderer, {save: () => {window.xmArchives?.flush();}});   // 地编 12-17：显卡掉线后存档、重新打开（gl_guard.js，?noglguard 关）；advance(0) 只把游戏时钟存下来
const scene = new THREE.Scene();
stamp('renderer');
if (/[?&]tagsrc/.test(location.search)) {const add0 = scene.add.bind(scene); scene.add = (...os) => {const f = (new Error().stack.split(/\n/).slice(2).map(l => (l.match(/\/v2\/([\w-]+)\.js/) || [])[1]).find(Boolean)) || '?'; for (const o of os) if (o && !o.userData.src) o.userData.src = f; return add0(...os);};}   // 地编：?tagsrc 调试——记下每个顶层对象是哪个文件加的（tools/v2/check_drawcalls.js 按它分模块数绘制）
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, .25, 16000);
addEventListener('resize', () => {camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);});
const MAXANI = Math.min(lean?2:4, renderer.capabilities.getMaxAnisotropy());

// ---------- 小工具 ----------
const TL = new THREE.TextureLoader();
const GL = new GLTFLoader();
function cv(w, h) {const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')];}
function ctex(c, rep = true, srgb = true) {const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; return t;}
// 同一张图只载一份（地编 2026-12-17）：每次还是给一张各自独立的贴图（重复次数、旋转、色彩空间各改各的），只有图片本身共用；设置全一样的几张在显卡里也只占一份。?oldimg 退回每次各载一份
const IMGS = new Map(), oldImg = /[?&]oldimg\b/.test(location.search);
function img1(url) {
  if (oldImg) return TL.load(url);
  let r = IMGS.get(url); if (!r) {IMGS.set(url, r = {wait: []}); r.t = TL.load(url, () => {for (const t of r.wait) t.version++; r.wait = null;});}
  const s = r.t.source, v = s.version, t = r.t.clone(); s.version = v; t.version = r.wait ? 0 : 1; if (r.wait) r.wait.push(t); return t;   // clone 会把图标成「改过」，这里还原，免得已经传过的再传一遍；图没到之前先不标，到了再标
}
function img(id, n = 'diff', srgb = true) {const t = img1(`../assets/tex/${id}_${n}.jpg`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;}
let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
const pick = a => a[Math.floor(rnd() * a.length)];
const U = {uSand: {value: 0}, uNight: {value: 0}, uTime: {value: 0}, tLight: {value: null}, uLB: {value: new THREE.Vector4(0, 0, 1, 1)}};          // 全局着色器参数：夜晚程度、时间

// ---------- 数据 ----------
prog(.02, '读取地图数据');
const northData=northernCoast();
import {surfacePlatforms} from './curb_clear.js?v=1012';
const W = await (await fetch('data/world.json', {cache: 'no-cache'})).json();
W.platforms=surfacePlatforms(W);
const POI = await (await fetch('data/poi.json', {cache: 'no-cache'})).json();
const G = W.grid, GI = new Int16Array(await (await fetch('data/' + G.bin, {cache: 'no-cache'})).arrayBuffer()), GH = new Float32Array(GI.length);
for (let i = 0; i < GH.length; i++) GH[i] = GI[i] / 10;
northGrade(G,GH);
zhongGrade(G,GH);
nanGrade(G,GH);
zhongBridges(W.decks);
function groundRaw(x, z) {
  const i = (x - G.x0) / G.cell, j = (z - G.z0) / G.cell;
  const i0 = Math.max(0, Math.min(G.nx - 2, Math.floor(i))), j0 = Math.max(0, Math.min(G.nz - 2, Math.floor(j)));
  const a = Math.min(1, Math.max(0, i - i0)), b = Math.min(1, Math.max(0, j - j0)), k = j0 * G.nx + i0;
  const h = GH[k] * (1 - a) * (1 - b) + GH[k + 1] * a * (1 - b) + GH[k + G.nx] * (1 - a) * b + GH[k + G.nx + 1] * a * b;
  // 地编 12-05：地图北边界那排高度是 2 米，紧挨着的山（湖里北边那座）被边界切掉北坡，拉出一面 140 米的竖墙 → 北边界往里每 1 米最多高 0.55 米（约 29° 的坡）
  if (z < G.z0 + 300) {const cap = 2 + Math.max(0, z - G.z0) * .55; if (h > cap) return cap;}
  return h;
}
// ---------- 水边地面修正（地编 水边返修，2026-11-30）----------
// 地形网格 10 米一格，陆地 2 米、海里 −5 米、湖底 0.7 米，中间是插值：海岸、湖岸靠陆地那几米跟着陷下去，海水从岸里露出来、湖面像一块板浮在陷下去的岸上
// 修正：海岸线（W.coast，海堤那一圈）靠陆地一侧 12 米内、城区湖（data/shore.json）外 12 米内的地 ≥ 2 米；湖里的地 ≤ 水位 − 0.8 米。地形网格面、走路、摆东西都用这个 ground()
const SHORE = await (await fetch('data/shore.json', {cache: 'no-cache'})).json().catch(() => ({lakes: []}));
import {applyRidge} from './ridge.js?v=1012';
import {mallGrade} from './mall_ground.js?v=1012';mallGrade(G,GH);   // 湖里万达北广场的土坡削平（地编 2026-12-23）
const alignRidge=await applyRidge(W,G,GH,SHORE).catch(e=>{console.warn('山地增量不可用',e);return null});
const SHC = new Map(), SHR = 12, SHB = SHORE.base || 2;
{
  const add = (k, o) => {let a = SHC.get(k); if (!a) SHC.set(k, a = {s: [], lake: -1}); a.s.push(o);};
  const reg = o => {for (let i = Math.floor((Math.min(o.ax, o.bx) - SHR) / 20); i <= Math.floor((Math.max(o.ax, o.bx) + SHR) / 20); i++) for (let j = Math.floor((Math.min(o.az, o.bz) - SHR) / 20); j <= Math.floor((Math.max(o.az, o.bz) + SHR) / 20); j++) add(i + ',' + j, o);};
  for (const line of W.coast || []) for (let k = 0; k + 1 < line.length; k++) {const [ax, az] = line[k], [bx, bz] = line[k + 1], L = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / L, nz = (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    // 陆地在哪边：W.coast 的海岸线方向是一致的（OSM 海岸线），陆地都在 (dz, −dx) 那一侧——拿地形网格核过：两侧看得清的 1007 段里 987 段这样、57 条线没有一条是混的；
    // 不用地形网格判断，因为窄于 10 米一格的防波堤、窄堤、小岛在网格上根本没有陆地格点
    reg({c: 1, ax, az, bx, bz, nx: -nx, nz: -nz});}
  SHORE.lakes.forEach(([wl, rings], li) => {for (const r of rings) for (let k = 0; k < r.length; k++) {const [ax, az] = r[k], [bx, bz] = r[(k + 1) % r.length]; reg({c: 0, li, ax, az, bx, bz});}});
  // 整格都在湖里（格子里没有岸线）：标上湖号，ground() 直接压到水位下
  const pip = (rings, x, z) => {let ins = false; for (const r of rings) for (let k = 0, m = r.length - 1; k < r.length; m = k++) {const [xi, zi] = r[k], [xj, zj] = r[m]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) ins = !ins;} return ins;};
  SHORE.pip = pip;
  SHORE.lakes.forEach(([wl, rings], li) => {let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of rings[0]) {x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z);}
    for (let i = Math.floor(x0 / 20); i <= Math.floor(x1 / 20); i++) for (let j = Math.floor(z0 / 20); j <= Math.floor(z1 / 20); j++) {const k = i + ',' + j; if (SHC.has(k)) continue; if (pip(rings, i * 20 + 10, j * 20 + 10)) SHC.set(k, {s: [], lake: li});}});
}
const north=await northData;
const GF = {f: null};   // 道路精修（path_refine.js）削平人行道那一条：画的、走的、摆东西的是同一个高度
const ground = (x, z) => {const h = ground0(x, z); return GF.f ? GF.f(x, z, h) : h;};
const SHN = new Map(); for (const [k, v] of SHC) {const [i, j] = k.split(',').map(Number); SHN.set(i * 8192 + j, v);}   // 同一张表换成数字编号：每帧几百次问地面高度，拼字符串太费（地编 流畅度第 4 样）
function ground0(x, z) {
  if(z< -7960)return north.height(x,z);
  const h = groundRaw(x, z), e = SHN.get(Math.floor(x / 20) * 8192 + Math.floor(z / 20));
  if (h<2 && x>-825 && x<-628 && z>1 && z<222 && dryAlley(x,z)) return 2;
  if (!e) return h;
  if (!e.s.length) return Math.min(h, SHORE.lakes[e.lake][0] - .8);
  let bd = SHR, bo = null, bc = SHR; const near = []; for (const o of e.s) {const dx = o.bx - o.ax, dz = o.bz - o.az, t = Math.max(0, Math.min(1, ((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(o.ax + dx * t - x, o.az + dz * t - z); if (o.c === 1 && d < SHR) {near.push([d, o]); if (d < bc) bc = d;} if (d < bd || (o.c === 0 && bo && bo.c === 1 && d < SHR)) {bd = d; bo = o;}}
  if (!bo) return h;
  if (bo.c === 0) {const L = SHORE.lakes[bo.li]; if (SHORE.pip(L[1], x, z)) return Math.min(h, L[0] - .8); if (h > 0) return Math.max(h, SHB);}   // 湖外原始地面 < 0（湖口、挨着海）：交给下面的海岸规则
  // 海岸：看最近那段在哪边；最近点落在两段的拐点上（两段一样近）时，任一段判成陆地一侧就算陆地（不然岸线拐角里侧会漏一小块）
  for (const [d, o] of near) if (d < bc + .05 && (x - o.ax) * o.nx + (z - o.az) * o.nz >= -.3) return Math.max(h, SHB);
  return h;
}
const [BX0, BZ0, BX1, BZ1] = W.bounds;

// ---------- 天空、太阳、雾、环境光 ----------
const sky = new Sky();
sky.scale.setScalar(10000);
scene.add(sky);
const SKY = sky.material.uniforms;
const sun = new THREE.DirectionalLight('#fff4e0', 3);
sun.castShadow = true;
sun.shadow.mapSize.set(lean?1024:2048, lean?1024:2048);
const SR = 260;
Object.assign(sun.shadow.camera, {left: -SR, right: SR, top: SR, bottom: -SR, near: 10, far: 2400});
sun.shadow.bias = -.0004;
sun.shadow.normalBias = .6;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#cfe3ff', '#8a7f6e', .7);
scene.add(hemi);
scene.fog = new THREE.Fog('#c9d6e0', 900, 7000);
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
const envSky = new Sky();
envSky.scale.setScalar(1000);
envScene.add(envSky);
let envRT = null;
const sunDir = new THREE.Vector3();
const TOD = {
  // 玩具风（宣传图）：天很蓝、光很亮、阴影柔（天光加强），雾带一点天蓝
  day: {el: 52, az: 135, turb: 1.3, ray: 2.4, sun: 2.7, hemi: .78, exp: .92, envTop: '#8fb6dc', envBot: '#7a7f8e', fog: '#b9dcf6', fogN: 2500, fogF: 16000, night: 0, toy: 1,
    sky: ['#1c6fd6', '#5aa9ee', '#e2f2fd'], cloud: '#ffffff', sunC: '#ffe8c8', hemiC: '#cfe0ff', hemiG: '#9c9cb4',   /* 生图建模 风景第 2 步：头顶深蓝 → 地平线淡；阳光偏暖；天光偏冷、地面反光偏蓝紫，阴影里发蓝紫 */ filt: 'saturate(1.3) contrast(1.07)'},
  // 玩具风黄昏：天顶蓝紫 → 粉 → 地平线蜜桃橙，太阳低低的暖橙光，云染成粉橘
  dusk: {el: 7, az: 250, turb: 4, ray: 2, sun: 2.2, hemi: .72, exp: .95, envTop: '#b8a0c0', envBot: '#7a685a', fog: '#f2b9a6', fogN: 2000, fogF: 14000, night: .45, toy: 1,
    sky: ['#2c3480', '#e0909f', '#ffb257'], cloud: '#ffc4a0',   /* 地编 景色第 5 项：原来整片偏洋红 → 头顶深蓝紫、中间粉、地平线金橙 */ sunC: '#ffa060', hemiC: '#ffc0b0', hemiG: '#7a5f90',   /* 第 2 步：上方紫 → 粉 → 地平线橙 */ filt: 'saturate(1.28) contrast(1.05)'},
  // 地编 景色第 4 项：日出（05:30–07:00）——太阳在东北偏东刚出海，天顶灰蓝 → 粉 → 地平线浅橙，比黄昏淡、偏粉
  dawn: {el: 8, az: 108, turb: 3, ray: 2, sun: 2.1, hemi: .74, exp: .95, envTop: '#b4b2d2', envBot: '#7c7068', fog: '#efc6b8', fogN: 2000, fogF: 14000, night: .3, toy: 1,
    sky: ['#5d72c4', '#e7a6c0', '#ffc896'], cloud: '#ffd6c8', sunC: '#ffb27a', hemiC: '#ffd2c8', hemiG: '#7a6a92', filt: 'saturate(1.25) contrast(1.05)'},
  // 玩具风夜晚：靛蓝的天、星星、一个圆月亮；月光偏蓝，天光不太暗，窗灯和路灯暖黄
  night: {el: -14, az: 250, turb: 2, ray: .4, sun: .0, hemi: .42, exp: 1.0, fog: '#22306a', fogN: 1500, fogF: 12000, night: 1, toy: 1,
    sky: ['#0d1844', '#21347a', '#3d58a6'], cloud: '#5c6eb4', sunC: '#b9ccff', hemiC: '#46558c', hemiG: '#24243a',   /* 生图建模 夜景：天光暗一点、没那么蓝，亮窗和路灯才跳出来 */ filt: 'saturate(1.25) brightness(1.06)'},
  // 沙盘：照「城市沙盘」那种浅色微缩模型——普通楼变白体块、地面粉彩、纸色背景、柔光、上下移轴虚化
  sand: {el: 52, az: 140, turb: 1.4, ray: .6, sun: 2.8, hemi: .62, exp: .8, fog: '#e6e9e2', fogN: 4500, fogF: 18000, night: 0, sand: 1},
};
let tod = 'day';
function setTod(k) {
  tod = k;
  const t = TOD[k];
  const phi = THREE.MathUtils.degToRad(90 - t.el), th = THREE.MathUtils.degToRad(t.az);
  sunDir.setFromSphericalCoords(1, phi, th);
  for (const u of [SKY, envSky.material.uniforms]) {
    u.sunPosition.value.copy(sunDir); u.turbidity.value = t.turb; u.rayleigh.value = t.ray;
    u.mieCoefficient.value = .005; u.mieDirectionalG.value = .8;
  }
  sky.visible = t.night < 1 && !t.sand;
  U.uSand.value = t.sand ? 1 : 0;
  if (t.sand) sandAll();
  // 夜里：月光（偏蓝、从高处斜照）代替太阳
  if (t.night >= 1) {sun.color.set(t.sunC || '#9fb4ff'); sun.intensity = t.toy ? .6 : .35; sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(40), THREE.MathUtils.degToRad(200));}
  else {sun.color.set(t.sunC || (t.night > 0 ? '#ffc58a' : '#fff4e0')); sun.intensity = t.sun;}
  hemi.intensity = t.hemi;
  hemi.color.set(t.hemiC || (t.night >= 1 ? '#3a4a6e' : t.night > 0 ? '#e6b9a0' : '#e2f1ff'));
  hemi.groundColor.set(t.hemiG || (t.night >= 1 ? '#1b1a20' : t.night > 0 ? '#8a7f6e' : '#b8c8a2'));
  // 整体调色：饱和度、亮度往宣传图靠（画布上的 CSS 滤镜，几乎不费性能）
  renderer.domElement.style.filter = t.sand ? '' : t.filt || 'saturate(1.12)';
  try {
    toySky.visible = !!t.toy; if (t.toy) {sky.visible = false; const u = toySky.material.uniforms; u.top.value.set(t.sky[0]); u.mid.value.set(t.sky[1]); u.hor.value.set(t.sky[2]);}
    clouds.visible = !t.sand; clouds.userData.mat.color.set(t.cloud || '#ffffff'); clouds.userData.mat.opacity = t.night >= 1 ? .55 : 1;
    nightSky.visible = t.night >= 1 && !!t.toy;
  } catch (e) {}
  renderer.toneMappingExposure = t.exp;
  scene.fog.color.set(t.fog); scene.fog.near = t.fogN; scene.fog.far = t.fogF;
  scene.background = t.toy ? null : t.night >= 1 ? new THREE.Color('#0d1424') : t.sand ? new THREE.Color('#e9ebe5') : null;
  if (typeof mode !== 'undefined' && mode === 'fly') {camera.fov = t.sand ? 40 : 55; camera.updateProjectionMatrix();}
  U.uNight.value = t.night;
  if (envRT) envRT.dispose();
  if (t.night >= 1) {const s = new THREE.Scene(); s.background = new THREE.Color(t.toy ? '#1c2546' : '#141b2c'); envRT = pmrem.fromScene(s);}
  else if (t.envTop) envRT = pmrem.fromScene(gradEnv(t.envTop, t.envBot));   // 生图建模 2026-12-01 去雾去白：原来用整片亮天空当环境光，所有材质被抬白、像隔一层白纱；换成暗一些的上蓝下灰绿渐变，楼的实景颜色和明暗对比才出来
  else envRT = pmrem.fromScene(envScene);
  scene.environment = envRT.texture;
  for (const f of onTod) f(t);
  document.querySelectorAll('#bar [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === k));
}
const onTod = [];
// 环境光用的渐变球（头顶 top → 地平线以下 bot），白天 / 黄昏共用一个，换颜色重填顶点色
var gradScene = null;   // var：setTod 可能在这行之前就被调用
function gradEnv(top, bot) {
  if (!gradScene) {gradScene = new THREE.Scene(); const g = new THREE.SphereGeometry(10, 16, 8); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); gradScene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide})));}
  const g = gradScene.children[0].geometry, P = g.attributes.position, C = g.attributes.color, a = new THREE.Color(top), b = new THREE.Color(bot), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {c.copy(b).lerp(a, Math.max(0, P.getY(i) / 10)); C.setXYZ(i, c.r, c.g, c.b);} C.needsUpdate = true;
  return gradScene;
}
// ---------- 玩具风天空：顶上饱满的天蓝，往地平线渐渐变淡（宣传图），代替物理天空 ----------
const toySky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {top: {value: new THREE.Color('#2f8fe8')}, mid: {value: new THREE.Color('#6cb8f4')}, hor: {value: new THREE.Color('#cfeafc')}},
  vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 top,mid,hor;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=h<.0?hor:h<.12?mix(hor,mid,h/.12):mix(mid,top,clamp((h-.12)/.5,0.,1.));gl_FragColor=vec4(c,1.);'+String.fromCharCode(10)+'#include <colorspace_fragment>'+String.fromCharCode(10)+'}'}));
toySky.renderOrder = -2; toySky.frustumCulled = false; scene.add(toySky);
// ---------- 夜空：星星（大小不一，偶尔一闪）+ 一个圆滚滚的月亮，带一圈柔光 ----------
const nightSky = new THREE.Group();
{
  const N = 700, pos = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) {const a = Math.random() * Math.PI * 2, h = .08 + Math.pow(Math.random(), .7) * .92, r = 8500, c = Math.sqrt(1 - h * h); pos[i * 3] = Math.cos(a) * c * r; pos[i * 3 + 1] = h * r; pos[i * 3 + 2] = Math.sin(a) * c * r; sz[i] = 1.5 + Math.random() * 2.8;}
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {uT: U.uTime},
    vertexShader: 'attribute float sz;uniform float uT;varying float vA;void main(){vA=.65+.35*sin(uT*2.+position.x*.013+position.z*.007);gl_PointSize=sz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying float vA;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.15,length(d))*vA;gl_FragColor=vec4(1.,.97,.86,a);}'});
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; nightSky.add(pts);
  const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d');
  const gl = q.createRadialGradient(128, 128, 40, 128, 128, 128); gl.addColorStop(0, 'rgba(255,246,214,.55)'); gl.addColorStop(1, 'rgba(255,246,214,0)'); q.fillStyle = gl; q.fillRect(0, 0, 256, 256);
  q.fillStyle = '#fff4cf'; q.beginPath(); q.arc(128, 128, 52, 0, 7); q.fill();
  q.fillStyle = 'rgba(226,206,150,.55)'; for (const [x, y, r] of [[110, 112, 11], [145, 140, 8], [126, 152, 6], [150, 108, 5]]) {q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();}
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({map: tx, fog: false, depthWrite: false, transparent: true})); moon.scale.set(1100, 1100, 1);
  const md = new THREE.Vector3().setFromSphericalCoords(7000, THREE.MathUtils.degToRad(58), THREE.MathUtils.degToRad(200)); moon.position.copy(md); nightSky.add(moon);
  nightSky.visible = false; nightSky.renderOrder = -1; scene.add(nightSky);
}
// ---------- 白云：一朵朵蓬松的卡通云（宣传图），远远地围着镜头 ----------
const clouds = new THREE.Group();
{
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const blobs = [[150, 170, 70], [230, 130, 95], [330, 150, 80], [400, 180, 58], [95, 190, 48], [280, 190, 70]];
  g.fillStyle = '#dfe7f3'; g.fillRect(90, 190, 330, 48);
  // 生图建模 风景第 2 步：每团云自己带球形明暗（左上被太阳照亮、右下偏灰蓝），看着有体积
  for (const [x, y, r] of blobs) {const rg = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); rg.addColorStop(0, '#ffffff'); rg.addColorStop(.6, '#f6f8fc'); rg.addColorStop(1, '#cfd9ea'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();}
  const gr = g.createLinearGradient(0, 120, 0, 240); gr.addColorStop(0, 'rgba(200,220,240,0)'); gr.addColorStop(1, 'rgba(168,180,214,.7)');
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({map: tx, fog: false, depthWrite: false, transparent: true}); clouds.userData.mat = mat;
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2 + Math.random() * .3, r = 2600 + Math.random() * 1800, s = 420 + Math.random() * 520;
    const sp = new THREE.Sprite(mat); sp.position.set(Math.cos(a) * r, 380 + Math.random() * 700, Math.sin(a) * r); sp.scale.set(s, s * .5, 1); sp.renderOrder = -1; clouds.add(sp);
  }
  scene.add(clouds);
}
// 第一次进沙盘：把场景里其它材质（地标、街具、车、人……）也接上沙盘开关，往浅色粉彩靠；树叶只淡一点、水不动
let sandDone = false;
function sandAll() {
  if (sandDone || !ctx.sandify) return; sandDone = true;
  scene.traverse(o => {if (!o.isMesh || !o.material) return; for (const m of [].concat(o.material)) {
    if (!m.isMeshStandardMaterial || m.userData.sand || m.userData.water) continue;
    if (m.alphaTest > 0 || /leaf/i.test(m.name) || m.flatShading) ctx.sandify(m, '.2,.42,.14', .55); else ctx.sandify(m, null, .4);}});
}
// 移轴：只在沙盘 + 俯瞰时走后处理（上下两头虚化，像拍微缩模型）
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const hts = new ShaderPass(HorizontalTiltShiftShader), vts = new ShaderPass(VerticalTiltShiftShader);
composer.addPass(hts); composer.addPass(vts); composer.addPass(new OutputPass());
const setTS = () => {hts.uniforms.h.value = 2.0 / innerWidth; vts.uniforms.v.value = 2.0 / innerHeight; hts.uniforms.r.value = vts.uniforms.r.value = .5;};
setTS();
addEventListener('resize', () => {composer.setSize(innerWidth, innerHeight); setTS(); nightFX.setSize(innerWidth, innerHeight);});
// ---------- 夜景泛光（生图建模 风景第 4 步，2026-12-01）：夜里亮窗、路灯、灯带、灯光秀带一圈光晕；半分辨率泛光，只在夜晚 / 黄昏偏晚时开（白天照旧直接画） ----------
const nightFX = new EffectComposer(renderer);
nightFX.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 1.1, .6, .42);   // 强度、半径、阈值（只有亮过阈值的灯才发光，墙面不糊）
nightFX.addPass(bloom); nightFX.addPass(new OutputPass());   // 调参：__v2.bloom.strength / radius / threshold
const useBloom = () => U.uNight.value >= .9 && !/nobloom/.test(location.search);

// ---------- 水：海和湖共用一个水面着色器 ----------
// 1) 一张能无缝平铺的波浪法线图：几十个方向大致顺着风的波叠出来（整数波数，所以四边接得上）；
//    三层不同大小、往不同方向漂，没有规则条纹，远处靠贴图的多级纹理自然变平、不闪
const WAVE_TEX = (() => {
  const N = 256, waves = []; let s = 11;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 48; k++) {
    const f = 1 + Math.floor(Math.pow(R(), 1.7) * 18), a = Math.atan2(.35, 1) + (R() - .5) * 2.4;
    const kx = Math.round(Math.cos(a) * f), kz = Math.round(Math.sin(a) * f); if (!kx && !kz) continue;
    waves.push([kx, kz, Math.pow(Math.hypot(kx, kz), -1.75), R() * 6.2832]);
  }
  const sx = new Float32Array(N * N), sz = new Float32Array(N * N), hh = new Float32Array(N * N); let m = 0, h0 = 1e9, h1 = -1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let a = 0, b = 0, h = 0;
    for (const [kx, kz, A, ph] of waves) {const t = 6.2832 * (kx * i + kz * j) / N + ph, sn = Math.sin(t); h += A * Math.cos(t); a -= A * kx * sn; b -= A * kz * sn;}
    const k = j * N + i; sx[k] = a; sz[k] = b; hh[k] = h; m = Math.max(m, Math.abs(a), Math.abs(b)); h0 = Math.min(h0, h); h1 = Math.max(h1, h);
  }
  const D = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) {D[k * 4] = 128 + sx[k] / m * 127; D[k * 4 + 1] = 128 + sz[k] / m * 127; D[k * 4 + 2] = (hh[k] - h0) / (h1 - h0) * 255; D[k * 4 + 3] = 255;}
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = MAXANI; t.needsUpdate = true;
  return t;
})();
// 2) 水下信息：R=地面高程，G=离岸距离（米）。数据里海底统一压成 -5 米，所以浅水带按离岸远近来画
const uGB = {value: new THREE.Vector4()};
const SHORE_TEX = (() => {
  const {nx,nz,z0,heights}=shoreGrid(G,GH,north), n = nx * nz, INF = 1e9, d = new Float32Array(n);
  uGB.value.set(G.x0-G.cell/2,z0-G.cell/2,nx*G.cell,nz*G.cell);
  for (let k = 0; k < n; k++) d[k] = heights[k] > -1 ? 0 : INF;
  const a = G.cell, b = G.cell * 1.4142;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {const k = j * nx + i; if (!d[k]) continue; let v = d[k];
    if (i > 0) v = Math.min(v, d[k - 1] + a); if (j > 0) {v = Math.min(v, d[k - nx] + a); if (i > 0) v = Math.min(v, d[k - nx - 1] + b); if (i < nx - 1) v = Math.min(v, d[k - nx + 1] + b);} d[k] = v;}
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {const k = j * nx + i; if (!d[k]) continue; let v = d[k];
    if (i < nx - 1) v = Math.min(v, d[k + 1] + a); if (j < nz - 1) {v = Math.min(v, d[k + nx] + a); if (i < nx - 1) v = Math.min(v, d[k + nx + 1] + b); if (i > 0) v = Math.min(v, d[k + nx - 1] + b);} d[k] = v;}
  const D = new Uint16Array(n * 2), hf = THREE.DataUtils.toHalfFloat;
  for (let k = 0; k < n; k++) {D[k * 2] = hf(heights[k]); D[k * 2 + 1] = hf(Math.min(d[k], 4000));}
  const t = new THREE.DataTexture(D, nx, nz, THREE.RGFormat, THREE.HalfFloatType);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
})();

// o: lake=湖（深度=水位-湖底），deep/shallow=深水和浅水颜色（线性），amp=浪的大小，foam=岸边浪花
function waterMat(o) {
  const m = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: .05, metalness: 0, envMapIntensity: o.env ?? 1.6});   // 生图建模 风景第 3 步：第 1 步把环境图调暗后水面映的天光少了、偏暗 → 水的环境反射 0.8 → 1.6
  m.userData.water = true;
  // 生图建模（2026-11-30，水面去冰感）：平视时天空反射太满 → 掠射角的环境反射压到 graze 倍；波纹加强 ripple 倍；湖的浅水渐变从 0.9 米放宽到 2.5 米
  const graze = o.graze ?? (o.lake ? .28 : .3), ripple = o.ripple ?? (o.lake ? 1.7 : 1.35);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uSand: U.uSand, uTime: U.uTime, uNight: U.uNight, tWN: {value: WAVE_TEX}, tSh: {value: SHORE_TEX}, uGB,
      uDeep: {value: new THREE.Vector3(...o.deep)}, uShal: {value: new THREE.Vector3(...o.shallow)}, uAmp: {value: o.amp * ripple}, uGraze: {value: graze}, uFoam: {value: o.foam}, uLake: {value: o.lake ? 1 : 0}, tLight: U.tLight, uLB: U.uLB});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW;uniform float uTime,uNight,uAmp,uFoam,uLake,uSand,uGraze;uniform sampler2D tWN,tSh,tLight;uniform vec4 uGB,uLB;uniform vec3 uDeep,uShal;
float wFoam,wFd;
vec3 wSmp(vec2 p,float sc,vec2 v,float r){float c=cos(r),s=sin(r);vec2 q=mat2(c,-s,s,c)*p/sc+v*uTime;vec3 t=texture2D(tWN,q).xyz;vec2 g=(t.xy*2.-1.);return vec3(mat2(c,s,-s,c)*g,t.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{vec2 uS=(vW.xz-uGB.xy)/uGB.zw;vec2 sh=texture2D(tSh,uS).rg;if(uLake<.5&&(uS.x<0.||uS.x>1.||uS.y<0.||uS.y>1.))sh=vec2(0.,600.);   /* 地编 12-05：岸线贴图范围外（地图边界外）一律当深海，原来夹到边缘那排变成满屏白浪 */
 wFd=clamp(length(vW-cameraPosition)/2200.,0.,1.);
 float dep=uLake>.5?max(vW.y-sh.r,0.):max(sh.g,0.);         // 湖：水深（米）；海：离岸距离（米）
 float shal=uLake>.5?exp(-dep/2.5):exp(-dep/70.);
 vec3 c=mix(uDeep,uShal,shal);
 if(uLake<.5){c=mix(c,vec3(.2,.2,.14),exp(-dep/9.)*.18);}      // 贴岸几米透出一点底下的沙
 else {c=mix(c,vec3(.13,.17,.11),exp(-dep/.8)*.5);}               // 湖：贴岸一圈透出湖底泥色
 // 岸边浪花：贴岸一条白线 + 一道道往岸上推的浪
 float n=wSmp(vW.xz,23.,vec2(.02,.013),.6).z;
 float band=uLake>.5?0.:exp(-dep/7.);
 float push=smoothstep(.55,.95,.5+.5*sin(dep*.55+uTime*1.3+n*5.));
 wFoam=uFoam*clamp(band*(.55*push+.6*smoothstep(.62,.8,n))+smoothstep(4.,0.,dep)*.7*(1.-uLake),0.,1.);
 c=mix(c,vec3(.12,.2,.24),wFd*.55);                            // 远处被空气冲淡
 c=mix(c,mix(vec3(.3,.5,.66),vec3(.42,.62,.72),shal),uSand*.85);   /* 沙盘：浅蓝 */
 diffuseColor.rgb=mix(c,vec3(.85,.9,.92),wFoam);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(uNight>.01){   // 生图建模 夜景②：水面映岸边灯光——沿「镜头 → 这一点」往远处采 6 次城市灯光图（路灯、店面、地标灯），取最亮的，乘波纹做出一闪一闪的竖向光带
 vec2 dH=normalize(vW.xz-cameraPosition.xz+vec2(1e-4));float n2=wSmp(vW.xz,7.,vec2(.03,-.02),1.3).z;vec3 r=vec3(0.);
 for(int i=0;i<6;i++){float t=float(i)*11.+n2*7.;r=max(r,texture2D(tLight,(vW.xz+dH*t-uLB.xy)/uLB.zw).rgb*(1.-float(i)/7.));}
 totalEmissiveRadiance+=r*uNight*(.3+1.4*n2*n2)*1.5*(1.-wFoam);}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor=mix(.045,.16,wFd);roughnessFactor=mix(roughnessFactor,.75,wFoam);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float gz=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);   // 越平视越接近 1
 reflectedLight.indirectSpecular*=mix(1.,uGraze,smoothstep(.3,.95,gz));}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec2 p=vW.xz;
 vec3 a=wSmp(p,190.,vec2(.0055,.0022),0.),b=wSmp(p,61.,vec2(-.006,.011),1.9),d=wSmp(p,17.,vec2(.021,-.017),4.1),e=wSmp(p,5.3,vec2(-.05,.03),2.7);
 vec2 g=(a.xy*.55+b.xy*.6+d.xy*.5+e.xy*.3*(1.-wFd))*uAmp*(1.-.55*wFd)*(1.-.7*wFoam);
 vec3 wn=normalize(vec3(-g.x,1.,-g.y));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);
  };
  return m;
}
import {makeOceanSwim, surfaceShader} from './ocean_swim.js?v=1012';
const seaMat = waterMat({deep: [.01, .069, .152], shallow: [.029, .266, .246],   /* 风景第 3 步：近岸浅绿蓝、远处亮一点的深蓝 */ amp: .13, foam: 1});   // 玩具风：碧蓝绿的海（生图建模 2026-11-30：深浅水色压暗一档，原来近岸太亮像冰）
seaMat.userData.dbg = 0;
// 观海舱的船壳遮住船内海面，船外仍沿用同一片动态海水。
const hullAxis={value:new THREE.Vector4(-1e5,-1e5,0,1)}, waterCompile=seaMat.onBeforeCompile;
seaMat.onBeforeCompile=function(s,r) {
  waterCompile.call(this,s,r);
  surfaceShader(s,surfCenter,stroke);
  s.uniforms.uHull=hullAxis;
  s.fragmentShader='uniform vec4 uHull;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    // 钟鼓山内陆地下段，海平面不可切穿洞身
    if(vW.x> -124. && vW.x<111. && vW.z> -1286. && vW.z< -68.)discard;
    vec2 rel=vW.xz-uHull.xy;
    vec2 ship=vec2(dot(rel,vec2(uHull.w,-uHull.z)),dot(rel,uHull.zw));
    if(abs(ship.x)<2.505&&ship.y> -5.67&&ship.y<4.92)discard;
  `);
};
const surfCenter={value:new THREE.Vector3(-1e5,-1e5,0)}, stroke={value:new THREE.Vector4()};
seaMat.customProgramCacheKey=()=>'island-hull-surf';
const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000).rotateX(-Math.PI / 2), seaMat);
sea.position.set((BX0 + BX1) / 2, 0, (BZ0 + BZ1) / 2);
sea.receiveShadow = false;
scene.add(sea);

// ---------- 共享的上下文：城市和地标模块都从这里拿东西 ----------
for (const o of [sky, toySky, nightSky, clouds]) o.userData.metroKeep = true;   // 地编：天空、星空、云不让地铁站 / 室内模式藏起来（站厅里隔着出口看得到天，不再是黑的）
// 旅行内按键在通用车库、背包等热键之前处理。
addEventListener('keydown',event=>{
  if(ctx.fairRide?.key(event)||ctx.tablePlay?.key(event))return;
  if(ctx.islandStudio){
    ctx.islandStudio.key(event);event.stopImmediatePropagation();
    return
  }
  if(ctx.action?.key(event))return;
  ctx.work?.press?.(event);
  if(!event.defaultPrevented)ctx.bay?.keyPress(event)
},true);
const ctx = {THREE, scene, renderer, camera, W, POI, ground, cv, ctex, img, rnd, rr, pick, U, GL, TL, onTod, MAXANI, waterMat,
  colliders: [], surfaces: [], plazas: [], labels: [], spots: [], prog};
installFieldAudio(ctx);
reserveCoast(ctx);
stamp('coast');
makeDockEntry(ctx);   // 东渡门外F选船，优先于门口人物任务；不改其它模块的接线。
ctx.alignRidge=alignRidge;
cityWalk(ctx);
if(ctx.atlas){grounds(ctx);tablePlay(ctx);university(ctx);firstSchool(ctx);resort(ctx);dreamland(ctx);oriental(ctx);waterPark(ctx);
  if(!new URLSearchParams(location.search).has('oldhospital')) openZhongshan(ctx);
}
ctx.shore = SHORE;   // 城区湖轮廓（data/shore.json）：city.js 画岸边铺装用

drawNorth(ctx,north);
ctx.airportRoad=airportRoads();
const northRoads=makeGaoqiRoads(ctx);
// 全部车道维持原顺序，新增段放在末尾，导航和街道只解析一次数据。
ctx.stopLayout=hasStops(ctx)?routeData().then(data=>{const bays=routeBays(data);protectPoles(ctx,bays);return bays}).catch(e=>{console.warn('公交站位',e);return null}):null;
ctx.streetData=Promise.all([fetch('data/street.json',{cache:'no-cache'}).then(r=>r.json()),northRoads,ctx.stopLayout]).then(([d,n])=>{
  clearShelters(ctx,d.bus);
  ctx.gaoqiRoads=n;d.lanes.push(...n.lanes);d.peds.push(...n.peds);
  for(const [,,,,p,name] of n.roads)if(name)W.names.push([name,p]);
  return d;
});
try {const {install} = await import('./path_refine.js?v=1012'); await install(ctx, GF);} catch (e) {console.error('道路精修', e);}   // 地编：两段样板路（思明南路、沙坡尾外海堤），?oldpath 看原来的
prog(.05, '准备材质');
const [city,fieldData] = await Promise.all([makeCity(ctx),prepareFields().catch(error=>{console.warn('社区球场数据读取失败',error);return null})]);
fieldData?.protect(ctx);
ctx.city = city;
const northBlocks=makeGaoqiBlocks(ctx);
const birth=window.xmArchives?.startingPoint?.()||W.towers;
ctx.startingPoint=birth;
prog(.1, '读取起点附近的地块');
await city.loadAround(birth.x, birth.z, lean?530:720, (f, n, t) => prog(.1 + f * .22, `地块 ${n}/${t}（全图 ${W.chunks.length} 块，边走边读）`));
prog(.33, '地标：双子塔、演武大桥、骑楼……');
const marks = await makeLandmarks(ctx, f => prog(.33 + f * .2));
prog(.54, '厦大、鼓浪屿');
await makeLandmarks2(ctx);
prog(.58, '厦门站');
const station = ctx.railStation = await makeStation(ctx);
prog(.61, '地铁 1 号线');
try {const {makeMetro} = await import('./metro.js?v=1012'); await makeMetro(ctx);} catch (e) {console.error('地铁', e);}   // 地编：1 号线岛内段 8 个地下站（metro.js、data/metro.json）
try {const {makeSeaStage} = await import('./crosssea.js?v=1012'); ctx.seaStage = makeSeaStage(ctx);} catch (e) {console.error('跨海布景', e);}   // 地编：地铁跨海段正式布景（照 OSM + 3D-GloBFP 1:1），crosssea.js
try {const {makeMetroRide} = await import('./metro_ride.js?v=1012'); makeMetroRide(ctx);} catch (e) {console.error('坐地铁', e);}   // 玩法设计：坐地铁（闸机刷码、列车时刻、上下车、报站、跨海过场），metro_ride.js
try {const {makeMetroDeco} = await import('./metro_deco.js?v=1012'); makeMetroDeco(ctx);} catch (e) {console.error('地铁站内精修', e);}   // 生图建模：站内精修（闽南筑韵：人字梁吊顶、工字砖墙、五行山墙站名墙、闸机 / 售票机 / 屏蔽门门头屏、广告灯箱、盲道），metro_deco.js
prog(.64, '南普陀、胡里山、华侨博物院……');
await makeXmMarks(ctx);
try {const {makeTripoLm} = await import('./tripo_lm.js?v=1012'); makeTripoLm(ctx).catch(e => console.error('Tripo 地标', e));} catch (e) {console.error('Tripo 地标', e);}   // 生图建模：用户用 Tripo 做的地标（assets/tripo/out/，tools/v2/tripo_import.py 整理），有就替换同位置的旧简化模型，没有就什么都不做；?notripo 关掉
try {const {makeHaicangBridge} = await import('./haicang_bridge.js?v=1012'); makeHaicangBridge(ctx);} catch (e) {console.error('海沧大桥', e);}   // 生图建模：海沧大桥悬索部分（门式桥塔、主缆、吊索、锚碇、夜里灯带），只读地编的桥面、不动它；?nohaicang 关掉
try {const {makeFountain} = await import('./fountain.js?v=1012'); makeFountain(ctx);} catch (e) {console.error('音乐喷泉', e);}   // 地编：白鹭洲公园音乐喷泉（照卫星图钥匙孔水池、110 个喷头、每晚 20:00 开演、跟着音乐节拍跳），fountain.js
prog(.73, '街道：车流、行人、街具');
await Promise.all([northBlocks,fieldLines(ctx,fieldData).catch(error=>console.warn('社区球场加载失败',error))]);
const street = await makeStreet(ctx);
stamp('街道完成');
ctx.street = street;
ctx.pedFloor=floorAt;
ctx.blocked = (x, z, y) => blocked(x, z, y);
const drive = await makeDrive(ctx);
makeVehicleEnergy(ctx, drive);
ctx.outings=outings(ctx,(x,z,yaw)=>{
  fly=null;
  if(mode!=='walk')setMode('walk');
  walkAt(x,z,yaw);
});
stamp('小地图');
const mini = await makeMinimap(ctx);
ctx.refine?.ready();
stamp('铺面');
city.refreshPlazas();
city.buildLightmap(street.ST);
stamp('分块');
if (!/noperf/.test(location.search)) {const sp = splitBig(THREE, scene); console.log('切块', sp);}          // 横跨全城的大网格切成 400 米一块，看不见的整块跳过
stamp('远景剔除');
if (!/noperf|nofarcull/.test(location.search)) {const fc = ctx.farCull = makeFarCull(THREE, scene, camera); (ctx.onFrame = ctx.onFrame || []).push(dt => fc.update(dt));}   // 生图建模（性能）：远处只剩几个像素的小物件整组不画（perf.js makeFarCull，用图层藏）
if (!/noperf|oldskip/.test(location.search)) {ctx.renderSkip = makeRenderSkip(scene, camera, renderer); if (ctx.farCull) ctx.renderSkip.add(() => ctx.farCull.pure);
  import('./mall_outside.js?v=1012').then(m => m.makeMallOutside(ctx)).catch(e => console.warn('商场外面', e)); import('./far_merge.js?v=1012').then(m => m.makeFarMerges(ctx)).catch(e => console.warn('远处合并', e));}   // 地编（性能）：太远已经藏起来的整组、站在商场外看不见的室内，渲染时直接跳过，?oldskip 退回
if (!/noperf|oldmat/.test(location.search)) ctx.lazyMatrix = makeLazyMatrix(THREE, scene);   // 地编（性能）：藏着的物件不每帧算位置，?oldmat 退回
prog(.85, '开灯');

// ---------- 俯瞰 ----------
const controls = new MapControls(camera, renderer.domElement);
ctx.setMode=setMode;ctx.raceControls=controls;
controls.enableDamping = true;
controls.dampingFactor = .08;
controls.maxPolarAngle = Math.PI * .47;
controls.minDistance = 25;
controls.maxDistance = 4500;
controls.screenSpacePanning = false;
// 滚轮缩放自己接（玩法设计 · 操作手感）：每格幅度约原来的 1/3，目标距离平滑推过去；俯瞰、沙盘都走这里，开车时调跟车距离；远近范围不变
controls.enableZoom = false;
let zoomT = null; const zoomV = new THREE.Vector3();
renderer.domElement.addEventListener('wheel', e => {
  const dy = e.deltaMode ? e.deltaY * 33 : e.deltaY; if (!dy) return;
  if (mode === 'fly') {const k = Math.pow(.95, Math.abs(dy) * .01 / 3), d = zoomT ?? camera.position.distanceTo(controls.target); zoomT = Math.max(controls.minDistance, Math.min(controls.maxDistance, dy < 0 ? d * k : d / k)); e.preventDefault();}
  else if (mode === 'drive' && drive.zoom) {drive.zoom(dy); e.preventDefault();}
}, {passive: false});
const tw = W.towers;
camera.position.set(tw.x - 380, 260, tw.z + 420);
controls.target.set(tw.x, 10, tw.z);

// ---------- 镜头飞行：导览里点一个景点，镜头沿一条弧线（中途拉高）平滑飞过去 ----------
let fly = null;
function flyTo(x, z, dist = 320, pitch = 38, yaw = 25) {
  if (mode !== 'fly') setMode('fly');
  const g = Math.max(0, ground(x, z)), t0 = controls.target.clone(), off = camera.position.clone().sub(t0), d0 = off.length() || 1;
  const p0 = Math.asin(Math.max(-1, Math.min(1, off.y / d0))), y0 = Math.atan2(off.x, off.z), p1 = THREE.MathUtils.degToRad(pitch);
  let dy = THREE.MathUtils.degToRad(yaw) - y0; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
  const travel = Math.hypot(x - t0.x, z - t0.z);
  fly = {t: 0, T: Math.min(3.2, 1.3 + travel / 2600), t0, t1: new THREE.Vector3(x, g, z), d0, d1: dist, p0, p1, y0, dy, arc: Math.min(1600, travel * .4)};
  city.loadAround(x, z, 900);
}
function flyStep(dt) {
  fly.t += dt;
  const u = Math.min(1, fly.t / fly.T), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const tg = fly.t0.clone().lerp(fly.t1, e), d = fly.d0 + (fly.d1 - fly.d0) * e + fly.arc * Math.sin(Math.PI * u);
  const p = fly.p0 + (fly.p1 - fly.p0) * e + .25 * Math.sin(Math.PI * u), y = fly.y0 + fly.dy * e;
  controls.target.copy(tg);
  camera.position.set(tg.x + Math.sin(y) * Math.cos(p) * d, tg.y + Math.sin(p) * d, tg.z + Math.cos(y) * Math.cos(p) * d);
  camera.lookAt(tg);
  if (u >= 1) {fly = null; controls.update();}
}
renderer.domElement.addEventListener('pointerdown', () => {fly = null;});
renderer.domElement.addEventListener('wheel', () => {fly = null;}, {passive: true});

// ---------- 步行 ----------
const P = {x: 0, z: 0, y: 0, yaw: 0, pitch: 0, vy: 0, air: false, jT: 0, land: 0};   // air 在空中 · jT 起跳前蹲的倒计时 · land 落地压缩的倒计时
let camY = null;
const keys = {};
ctx.lagoonKeys=keys;
// 进入椰风寨附近才加载海滩活动。切到别处时由活动模块隐藏模型。
if(!new URLSearchParams(location.search).has('oldbeach')){
  let pending=false,retryAt=0;
  const checkBeach=()=>{
    if(ctx.islandBeach||pending||performance.now()<retryAt)return;
    const p=ctx.__P;
    if(Math.hypot(camera.position.x-7460,camera.position.z+832)>640&&
      (!p||ctx.getMode?.()!=='walk'||Math.hypot(p.x-7460,p.z+832)>520))return;
    pending=true;
    import('./island_beach.js?v=1012').then(m=>m.makeIslandBeach(ctx)).catch(err=>{
      console.warn('椰风寨活动加载失败',err);pending=false;retryAt=performance.now()+12000;
    });
  };
  (ctx.onFrame ||= []).push(checkBeach);
}
(ctx.onFrame ||= []).push(()=>{
  const h=ctx.lagoonHull;
  if(h?.visible)hullAxis.value.set(h.position.x,h.position.z,Math.sin(h.rotation.y),Math.cos(h.rotation.y));
  else hullAxis.value.x=-1e5;
});
let mode = 'fly';
// 楼的占地做碰撞：按 32 米网格分桶
const CB = new Map();
function addColl(o) {
  const [x0, z0, x1, z1] = o.bb;
  for (let a = Math.floor(x0 / 32); a <= Math.floor(x1 / 32); a++) for (let b = Math.floor(z0 / 32); b <= Math.floor(z1 / 32); b++) {
    const k = a + ',' + b; if (!CB.has(k)) CB.set(k, []); CB.get(k).push(o);
  }
}
// 手工地标的碰撞体不许挡车道：还有车道点落在里面的，绕中心往里收（每次 4%，最多收到 70%），让开为止
try {
  const st = await (ctx.streetData || fetch('data/street.json').then(r => r.json())), LP = [];
  for (const ln of st.lanes) if(!ln.tunnel) for (const q of ln.p) LP.push(q[0], q[1]);
  const pipC = (p, x, z) => {let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;} return c;};
  const LG = new Map(); for (let i = 0; i < LP.length; i += 2) {const k = Math.floor(LP[i] / 32) + ',' + Math.floor(LP[i + 1] / 32); let a = LG.get(k); if (!a) LG.set(k, a = []); a.push(LP[i], LP[i + 1]);}   // 加载提速：车道点按 32 米分桶，只查碰撞体附近那几桶（原来每个碰撞体都扫一遍全部 34 万个点，约 5 秒；结果不变）
  const lanesIn = (p, bb) => {for (let a = Math.floor(bb[0] / 32); a <= Math.floor(bb[2] / 32); a++) for (let b = Math.floor(bb[1] / 32); b <= Math.floor(bb[3] / 32); b++) {const L = LG.get(a + ',' + b); if (!L) continue;
    for (let i = 0; i < L.length; i += 2) {const x = L[i], z = L[i + 1]; if (x < bb[0] || x > bb[2] || z < bb[1] || z > bb[3]) continue; if (pipC(p, x, z)) return true;}} return false;};
  let nfix = 0;
  for (const o of ctx.colliders) {
    if (o.y0 !== undefined && o.y0 > 3) continue;
    if (!lanesIn(o.p, o.bb)) continue;
    let cx = 0, cz = 0; for (const [x, z] of o.p) {cx += x; cz += z;} cx /= o.p.length; cz /= o.p.length;
    const p0 = o.p.map(q => q.slice());
    for (let s = .96; s >= .7; s -= .04) {
      const p = p0.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s]), bb = [Math.min(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[0])), Math.max(...p.map(q => q[1]))];
      o.p = p; o.bb = bb;
      if (!lanesIn(p, bb)) break;
    }
    nfix++;
  }
  ctx._collLaneFix = nfix;
} catch (e) {}
for (const o of ctx.colliders) addColl(o);
ctx.addColl = addColl;
function pip(r, x, z) {let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {const xi = r[i][0], zi = r[i][1], xj = r[j][0], zj = r[j][1]; if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c;} return c;}
// 小障碍（树干、路灯杆、长椅、公交站柱子）：8 米网格存 [x, z, 半径]；车、人都会被挡住
const OB = new Map();
// 小障碍：(x, z, 半径, 高度)。高度可省：半径正好 0.45 的是城市街具（垃圾桶、防撞桩、消防栓、长椅，都在 0.9 米以内）按 0.7 米算，其余（树、路灯、柱子）按 6 米算
ctx.addObs = (x, z, r, h) => {const k = Math.floor(x / 8) + ',' + Math.floor(z / 8); let a = OB.get(k); if (!a) OB.set(k, a = []); a.push(x, z, r, h ?? (Math.abs(r - .45) < 1e-6 ? .7 : 6));};
ctx.obsIn = (x0, z0, x1, z1, f) => {for (let a = Math.floor(x0 / 8); a <= Math.floor(x1 / 8); a++) for (let b = Math.floor(z0 / 8); b <= Math.floor(z1 / 8); b++) {const l = OB.get(a + ',' + b); if (l) for (let i = 0; i < l.length; i += 4) if (f(l[i], l[i + 1], l[i + 2], l[i + 3])) return true;} return false;};
// 楼的碰撞体（多边形）：按范围查，车身矩形检查楼角有没有插进来
ctx.collIn = (x0, z0, x1, z1, f) => {const seen = new Set(); for (let a = Math.floor(x0 / 32); a <= Math.floor(x1 / 32); a++) for (let b = Math.floor(z0 / 32); b <= Math.floor(z1 / 32); b++) for (const o of CB.get(a + ',' + b) || []) {if (seen.has(o)) continue; seen.add(o); if (o.bb[2] < x0 || o.bb[0] > x1 || o.bb[3] < z0 || o.bb[1] > z1) continue; if (f(o)) return true;} return false;};
ctx.blockedB = (x, z, y) => blocked(x, z, y, true);
// 镜头防穿墙只看楼（不看护栏、路灯、树这些矮东西，不然开车时镜头一会儿拉近一会儿弹回去）
ctx.camBlocked = (x, z, y) => {if(ctx.supportAt?.(x,z,y))return true;for (const f of ctx.freeZones || []) if (f(x, z, y)) return false; const l = CB.get(Math.floor(x / 32) + ',' + Math.floor(z / 32)); if (!l) return false;
  for (const o of l) {if (x < o.bb[0] || x > o.bb[2] || z < o.bb[1] || z > o.bb[3]) continue; if (o.src && ctx.cityHidden && ctx.cityHidden(o.src)) continue; if (o.y0 !== undefined && (y > o.y1 || y < o.y0)) continue; if (pip(o.p, x, z) && !(o.hl && o.hl.some(h => pip(h, x, z)))) return true;} return false;};
function blocked(x, z, y, noObs) {
  for (const f of ctx.blockers || []) if (f(x, z, y)) return true;
  for (const f of ctx.freeZones || []) if (f(x, z, y)) return false;   // 室内（帝景苑大平层）：只认它自己的墙和家具，不管楼下城市楼块的碰撞
  // 小障碍（路灯、树……）登记时没有高度：底座按所在位置的地面算，人（脚的高度 y）在底座 −1.5 ~ +3.5 米内才算挡住，桥上走路不再被桥下的路灯挡（和 drive.js 同一个规则）
  if (!noObs && ctx.obsIn(x - 1, z - 1, x + 1, z + 1, (ox, oz, r, h) => {if ((ox - x) ** 2 + (oz - z) ** 2 >= (r + .22) ** 2) return false; const gb = ground(ox, oz); return y > gb - 1.5 && y < gb + Math.min(h ?? 6, 3.5);})) return true;   // 脚高过它（跳起来）就越过去
  const l = CB.get(Math.floor(x / 32) + ',' + Math.floor(z / 32));
  if (!l) return false;
  for (const o of l) {
    if (x < o.bb[0] || x > o.bb[2] || z < o.bb[1] || z > o.bb[3]) continue;
    if (o.src && ctx.cityHidden && ctx.cityHidden(o.src)) continue;   // 被 cityHide 藏掉的楼块不挡人（生图建模 12-10）
    if (o.y0 !== undefined && (y > o.y1 || y + 1.7 < o.y0)) continue;
    if (pip(o.p, x, z) && !(o.hl && o.hl.some(h => pip(h, x, z)))) return true;
  }
  return false;
}
// 地上的洞（地编 地铁）：出入口楼梯口这块地面不算能站的地（人顺着楼梯往下走），metro.js 往 ctx.groundHoles 里填 {x, z, c, s（旋转）, hl 半长, hw 半宽}
const inHole = (x, z) => {for (const h of ctx.groundHoles || []) {const dx = x - h.x, dz = z - h.z; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const a = dx * h.c - dz * h.s, b = dx * h.s + dz * h.c; if (Math.abs(a) < h.hw && Math.abs(b) < h.hl) return true;} return false;};
// 能站的高度：地形（海里不行）、桥面、商场楼层等由地标模块登记的面
function floorAt(x, z, yNow) {
  const bore=ctx.zhonggu?.floor(x,z,yNow);
  if(bore!=null)return bore;
  let best = -1e9;
  for (const s of ctx.surfaces) {const h = s(x, z, yNow); if (h !== null && h !== undefined && h <= yNow + .7 && h > best) best = h;}
  const g = ground(x, z);
  if (g > .45 && g <= yNow + .7 && g > best && !inHole(x, z)) best = g;
  return best;
}
function walkAt(x, z, yaw = 0, streetLevel = false) {
  if (ctx.trade?.stop(x, z)) return;   // 交易行：带着货不能传送（trade.js）
  ctx.hotelSwim?.reset();ctx.seaSwim?.reset();
  ctx.sharedBike?.release();
  // 落在楼里就往外找最近的空地
  if (blocked(x, z, streetLevel ? ground(x, z) : ctx.atlas?.landingY(x,z) ?? ground(x, z))) {
    let found = false;
    for (let r = 2; r <= 60 && !found; r += 2) for (let a = 0; a < 24; a++) {const nx = x + Math.cos(a / 24 * 6.283) * r, nz = z + Math.sin(a / 24 * 6.283) * r; if (!blocked(nx, nz, ground(nx, nz)) && ground(nx, nz) > .45) {x = nx; z = nz; found = true; break;}}
  }
  P.x = x; P.z = z; P.yaw = yaw; P.pitch = 0;
  // 落在最低的那层（商场一楼、桥面）；没有就站地上
  const g = ground(x, z); let y = 1e9;
  for (const s of ctx.surfaces) {const h = s(x, z, g + 2); if (h !== null && h !== undefined && h < y && h > g - .6) y = h;}
  // 网约车的候车位和下客点在地面。上方高架或天桥不可当作街边落脚点。
  if (y > 1e8 && !streetLevel) for (const s of ctx.surfaces) {const h = s(x, z, 1e4); if (h !== null && h !== undefined && h < y) y = h;}
  P.y = y < 1e8 ? Math.max(y, g > .45 ? -1e9 : y) : g;
  if (y < 1e8 && g > .45 && y < g) P.y = g;
  if(y>1e8&&g<=.45)ctx.seaSwim?.splash(P);
}
function setMode(m) {
  if(ctx.action?.active)ctx.action.exit();
  if (m!=='walk' && ctx.hospital?.inside()) ctx.hospital.leave();
  if (ctx.trade?.stopMode(m, mode)) return;   // 交易行：带着货不能凭空叫车
  ctx.sharedBike?.release();
  // 骑车 = 开车模式换成电动车
  let veh = null; if (m === 'bike' || m === 'drive') {veh = m === 'bike' ? 'bike' : 'car'; m = 'drive';}
  const prev = mode;
  if(m!=='walk'){ctx.hotelSwim?.reset();ctx.seaSwim?.reset();}
  mode = m;
  document.querySelectorAll('#bar [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === (veh === 'bike' ? 'bike' : m)));
  if (veh && prev === 'drive' && drive.vehicle !== veh) {   // 已经在路上：原地换车
    drive.setVehicle(veh); drive.camera(camera, 0, true);
    toast(veh === 'bike' ? '骑电动车' : '开车', veh === 'bike' ? 'WASD 骑 · Tab 手机接外卖单' : 'WASD / 方向键 · Tab 手机上线接网约车单');
    return;
  }
  if (veh) drive.setVehicle(veh);
  controls.enabled = m === 'fly';
  $('#cross').style.display = m === 'walk' ? 'block' : 'none';
  $('#speed').style.display = m === 'drive' ? 'block' : 'none';
  // 下车：人站在车旁边
  if (prev === 'drive' && m !== 'drive') {
    const S = drive.S; drive.stop(true); P.x = S.x; P.z = S.z; P.y = S.y; P.yaw = S.yaw;     // 车停在原地，走回来按 F 还能开
    if (m === 'walk' && ctx.zhonggu?.floor(S.x,S.z,S.y)!=null) {
      camera.fov=70; camera.updateProjectionMatrix();
      for(const side of [2.05,-2.05]){
        const x=S.x+Math.cos(S.yaw)*side,z=S.z-Math.sin(S.yaw)*side;
        const y=ctx.zhonggu.floor(x,z,S.y);
        if(y!=null&&!blocked(x,z,y+.5)){
          Object.assign(P,{x,z,y,air:false,vy:0,pitch:0});break;
        }
      }
      return;
    }
    if (m === 'walk') {camera.fov = 70; camera.updateProjectionMatrix(); walkAt(S.x + Math.cos(S.yaw) * 2.6, S.z - Math.sin(S.yaw) * 2.6, S.yaw); return;}
  }
  if (m === 'drive') {
    camera.fov = 62; document.exitPointerLock?.();
    const src = prev === 'walk' ? [P.x, P.z] : [controls.target.x, controls.target.z];
    drive.start(src[0], src[1],prev==='walk'?P.y:undefined); drive.camera(camera, 0, true); camera.updateProjectionMatrix();
    if (!compact) toast(veh === 'bike' ? '骑电动车' : '开车', veh === 'bike' ? 'WASD 骑 · Tab 手机接外卖单 · R 回到路上' : 'WASD / 方向键 · 路边有人招手就停车按 F · Tab 上线接网约车单 · 卡住按 R 回车道');
    return;
  }
  if (m === 'walk') {
    camera.fov = 70;
    if (prev !== 'drive') {
      // 从俯瞰中心落地；落在楼里或海里就换到最近的传送点
      const t = controls.target;
      if (!ctx.trade?.stop(t.x, t.z, true)) walkAt(t.x, t.z, Math.atan2(camera.position.x - t.x, camera.position.z - t.z) + Math.PI);
      if (blocked(P.x, P.z, P.y) || P.y < .45) goSpot(0);
    }
  } else {
    camera.fov = tod === 'sand' ? 40 : 55;
    document.exitPointerLock?.();
    controls.target.set(P.x, P.y, P.z);
    camera.position.set(P.x - Math.sin(P.yaw) * 160, P.y + 140, P.z - Math.cos(P.yaw) * 160);
  }
  camera.updateProjectionMatrix();
}
let spotI = -1;
function goSpot(k) {
  const s = ctx.spots[k];
  if (!s) return;
  spotI = k;
  if (mode === 'walk') walkAt(s.x, s.z, s.yaw);
  else if (mode === 'drive') {if (ctx.trade?.stop(s.x, s.z)) return; drive.start(s.x, s.z); drive.camera(camera, 0, true);}
  else {controls.target.set(s.x, ground(s.x, s.z), s.z); camera.position.set(s.x - Math.sin(s.yaw) * 220, 160, s.z - Math.cos(s.yaw) * 220);}
  toast(s.name, s.sub || '');
}
// 鼠标看：能锁指针就锁；锁不了（比如嵌在应用的浏览器面板里）就按住左键拖动来转头
renderer.domElement.addEventListener('click', () => {if (mode === 'walk') {try {const p = renderer.domElement.requestPointerLock(); if (p && p.catch) p.catch(() => {});} catch (e) {}}});
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => {if (mode === 'walk' && document.pointerLockElement !== renderer.domElement) drag = [e.clientX, e.clientY];});
addEventListener('pointerup', () => {drag = null;});
addEventListener('pointermove', e => {if (!drag || mode !== 'walk' || document.pointerLockElement === renderer.domElement) return;   /* 指针锁住了就只认 mousemove，别两套一起转 */ P.yaw -= (e.clientX - drag[0]) * .004; P.pitch = Math.max(-1.3, Math.min(1.3, P.pitch - (e.clientY - drag[1]) * .004)); drag = [e.clientX, e.clientY];});
addEventListener('mousemove', e => {
  if (mode !== 'walk' || document.pointerLockElement !== renderer.domElement) return;
  const mx = e.movementX, my = e.movementY;
  if (Math.abs(mx) > 220 || Math.abs(my) > 220) return;   // 浏览器锁指针时偶尔会报一个超大的位移（尤其刚锁上那一下），当成噪声丢掉，免得视角猛甩
  P.yaw -= mx * .0022; P.pitch = Math.max(-1.3, Math.min(1.3, P.pitch - my * .0022));
});
addEventListener('keydown', e => {
  if(ctx.living?.visible||ctx.taxi?.visible)return;
  if(ctx.garage?.busy()||e.repeat&&/^Digit[1-4]$/.test(e.code))return;
  keys[e.code] = true;
  if (e.code === 'Digit1') setMode('fly');
  else if (e.code === 'Digit2') {if(!garage.pressMode('walk'))setMode('walk');}
  else if (e.code === 'Digit3') {if (!(garage && garage.pressDrive())) setMode('drive');}   // 步行时：叫车到路边 + 走过去上车
  else if (e.code === 'Digit4') {if(!garage.pressMode('bike'))setMode('bike');}
  else if (e.code === 'KeyR' && mode === 'drive') {drive.placeOnRoad(drive.S.x, drive.S.z,drive.S.y); drive.unstick && drive.unstick(true); drive.camera(camera, 0, true); toast('回到最近的车道', '车停稳了，接着开');}   // 玩法设计 12-03：放到车道上要是正好压着车 / 护栏，再挪到旁边空的地方
  else if (e.code === 'KeyJ' && ctx.phoneUI) {ctx.phoneUI.toggle(true); ctx.phoneUI.page = 'task'; ctx.phoneUI.render();}   // 任务列表
  else if (e.code === 'KeyT') guide.next();
  else if (e.code === 'KeyG') guide.toggle();
  else if (e.code === 'KeyB') setTod(tod === 'sand' ? 'day' : 'sand');
  else if (e.code === 'Space' && mode === 'walk' && !e.repeat && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName || '')) {try {tryJump();} catch (err) {}}   // 加载中按空格时有些变量还没建好，忽略
});
// ---------- 跳跃（玩法设计 · 操作手感）：步行时空格，跳高约 0.7 米；空中不能再跳；坐着、菜单开着、小游戏里不跳 ----------
const JUMP_V = 5.75, GRAV = 20;   // 起跳速度 5.75 米/秒、重力 20 → 跳高约 0.8 米、滞空约 0.58 秒（能越过 0.7 米左右的矮街具）
function jumpBusy() {
  const st = o => {try {return o && o.state ? o.state() : null;} catch (e) {return null;}};
  const ph = st(ctx.penthouse), mm = st(ctx.mallMore), tw = st(ctx.towerA), cr = st(ctx.cruiseTerm);
  if (ph && ph.st) return true;
  if (mm && (mm.sit || mm.menu || mm.game || (mm.film !== null && mm.film !== undefined))) return true;
  if ((tw && (tw.sit || tw.menu || tw.fx)) || (cr && (cr.sit || cr.fx))) return true;
  if (locked || ctx.cutscene || (ctx.phoneUI && ctx.phoneUI.open) || (ctx.ticketUI && ctx.ticketUI.isOpen)) return true;
  if (window.xmUI && (xmUI._picker || xmUI._playbar)) return true;
  if (document.querySelector('.xmedia')) return true;
  const sh = document.getElementById('gshop'); if (sh && sh.style.display && sh.style.display !== 'none') return true;
  return false;
}
function thump(){ctx.fieldAudio?.shot('step2',.48,.9)}
function tryJump() {
  if(ctx.hotelSwim?.active)return ctx.hotelSwim.climb(P);
  if(ctx.seaSwim?.active)return false;
  if (ctx.sharedBike?.active || P.air || P.jT > 0 || jumpBusy()) return false;
  const gS = ctx.game && ctx.game.S; if (gS && gS.st < 8) {toast('太累了，跳不动', '吃点东西或歇一会儿'); return false;}
  if (floorAt(P.x, P.z, P.y) < -1e8) return false;
  if (gS) gS.st = Math.max(0, gS.st - 1);   // 跳一次扣 1 点体力
  P.jT = .09; return true;               // 先蹲一下，0.09 秒后离地
}
ctx.jump = tryJump;
addEventListener('keyup', e => {keys[e.code] = false;});
document.querySelectorAll('#bar button').forEach(b => b.addEventListener('click', () => {
  if (b.dataset.m&&!garage.pressMode(b.dataset.m)) setMode(b.dataset.m);
  if (b.dataset.t) setTod(b.dataset.t);
  if (b.dataset.go) guide.toggle();
  if (b.dataset.ph) {if (ctx.phoneUI) ctx.phoneUI.toggle(); else ride.togglePhone();}
  if (b.dataset.gar) garage.toggle();
  if (b.dataset.qs && ctx.phoneUI) {ctx.phoneUI.toggle(true); ctx.phoneUI.page = 'task'; ctx.phoneUI.render();}
  if (b.dataset.map) mini.open();
}));
function walkUpdate(dt) {
  if(ctx.living?.visible)dt=0;
  let sp = ((keys.ShiftLeft || keys.ShiftRight) && (!ctx.canRun || ctx.canRun()) ? 6.5 : 2.2) * dt;   // 体力太低跑不动
  let fx = 0, fz = 0;
  if (keys.KeyW || keys.ArrowUp) fz += 1; if (keys.KeyS || keys.ArrowDown) fz -= 1;
  if (keys.KeyA || keys.ArrowLeft) fx += 1; if (keys.KeyD || keys.ArrowRight) fx -= 1;
  if (keys.KeyQ) P.yaw += dt * 1.6; if (keys.KeyE) P.yaw -= dt * 1.6;
  const cycling = !!ctx.sharedBike?.active;
  if (cycling) {sp = ctx.sharedBike.motion(P, dt, keys); fx = 0; fz = sp > 0 ? 1 : 0;}
  const passenger = ctx._ferry?.ride;
  const swim=ctx.seaSwim,pool=ctx.hotelSwim;
  pool?.detect(P);
  if(!pool?.active)swim?.detect(P);
  if(pool?.active)pool.update(P,dt,fx,fz);
  else if(swim?.active)swim.update(P,dt,fx,fz);
  else if (fx || fz) {
    if (!cycling && ctx.hospital?.hurt && sp > 3 * dt) sp = 3.65 * dt;
    const l = Math.hypot(fx, fz), s = Math.sin(P.yaw), c = Math.cos(P.yaw);
    const dx = (fz * s + fx * c) / l * sp, dz = (fz * c - fx * s) / l * sp;
    const tryMove = (nx, nz) => {
      if (blocked(nx, nz, P.y) && !blocked(P.x, P.z, P.y)) return false;   // 原来就在里面（跳过矮街具时落在它上方）的允许走出来，免得卡住
      for (const [ox, oz] of [[.28, 0], [-.28, 0], [0, .28], [0, -.28]]) if (blocked(nx + ox, nz + oz, P.y, true) && !blocked(P.x + ox, P.z + oz, P.y, true)) return false;   // 身体边缘碰墙（原来就贴着的不算，免得卡住）
      if (P.air) {if (floorAt(nx, nz, P.y - .7) < -1e8 && !swim?.canEnter(P,nx,nz)) return false; P.x = nx; P.z = nz; return true;}   // 空中：只挪水平位置，高度交给下面的重力
      const f = floorAt(nx, nz, P.y);
      if(pool?.detect(P,nx,nz)||swim?.detect(P,nx,nz,f))return true;
      if(f < -1e8 && swim?.canEnter(P,nx,nz)){swim.enter(P,nx,nz);return true;}
      if (f < -1e8 || (cycling && (Math.abs(f - P.y) > .35 || inHole(nx, nz)))) return false;
      if (f < P.y - 2.5) return false;   // 别从高处直接掉下去（桥边、台阶外）
      P.x = nx; P.z = nz; P.y = f; return true;
    };
    if (!passenger && !cycling && !P.air && ctx.hospital?.cross(P,dx,dz)) return;
    if (passenger?.move) passenger.move(dx,dz);
    else if (!tryMove(P.x + dx, P.z + dz)) if (!tryMove(P.x + dx, P.z)) tryMove(P.x, P.z + dz);
  } else if (!P.air && !passenger) {
    const f = floorAt(P.x, P.z, P.y); if (f > -1e8) P.y += (f - P.y) * Math.min(1, dt * 10);
  }
  // 跳跃：蹲完离地 → 重力 → 落到脚下最高的面（台阶、花坛、路边石都能站住）；往上撞到天花板就不再升
  if (P.jT > 0) {P.jT -= dt; if (P.jT <= 0) {P.jT = 0; P.air = true; P.vy = JUMP_V;}}
  if (P.air) {
    P.vy -= GRAV * dt; const ny = P.y + P.vy * dt;
    if (P.vy > 0 && blocked(P.x, P.z, ny + .25, true)) P.vy = 0;
    const f = floorAt(P.x, P.z, Math.max(P.y, ny) - .7);
    if(P.vy<=0 && f < -1e8 && ny<=.09 && swim?.canEnter(P,P.x,P.z))swim.splash(P);
    else if (P.vy <= 0 && f > -1e8 && ny <= f) {
      if (P.vy < -13 && !ctx.cutscene) ctx.hospital?.injure();
      P.y = f; P.air = false; P.vy = 0; P.land = .18; if(!pool?.detect(P))thump();
    }
    else P.y = ny;
    if (P.y < -50) {P.air = false; P.vy = 0;}
  }
  if (P.land > 0) P.land = Math.max(0, P.land - dt);
  for (const f of ctx.onWalk || []) f(P, dt);
  if (cycling) ctx.sharedBike.sync(P, dt);
  // 镜头高度做一点平滑：上下路沿、台阶、地面高程起伏时别一帧跳过去；传送、坐电梯这种大跳就直接跟上
  if (camY === null || Math.abs(P.y - camY) > 2.5 || P.air) camY = P.y; else camY += (P.y - camY) * Math.min(1, dt * 14);
  const bob = (P.jT > 0 ? -.14 : 0) - (P.land > 0 ? Math.sin(P.land / .18 * Math.PI) * .1 : 0);   // 起跳前蹲一下、落地压一下
  camera.position.set(P.x, camY + 1.62 + bob, P.z);
  camera.rotation.set(P.pitch, P.yaw + Math.PI, 0, 'YXZ');
  if (ctx.avatar) ctx.avatar.walkCam(P, dt);
  if(!ctx.avatar?.third())ctx.transferView?.(camera,dt);   // 单机一期：V 切第三人称时由 avatar.js 把镜头挪到身后、摆小人动作
}

// ---------- 提示、你在哪 ----------
let toastT = 0;
function toast(a, b = '') {$('#toast .a').textContent = a; $('#toast .b').textContent = b; $('#toast').style.opacity = 1; toastT = 3.2;}
function whereAmI(x, z) {
  const work=ctx.workLounges?.active;
  if(work&&Math.hypot(x-work.X,z-work.Z)<36)return work.name;
  const visitor={x,z,y:P.y};
  if(ctx.hotelVenues?.inside(visitor))return ctx.hotelVenues.name;
  if(ctx.hotelFloors?.inside(visitor))return ctx.hotelFloors.name;
  if(ctx.hotelClub?.inside(visitor))return ctx.hotelClub.name;
  if(ctx.kempinski?.inside(visitor))return ctx.kempinski.inns.all.find(a=>a.inside(visitor))?.name||'凯宾斯基大酒店';
  const hospitalRoom = ctx.hospital?.inside();
  if (hospitalRoom && Math.hypot(x-hospitalRoom.X,z-hospitalRoom.Z)<40) return hospitalRoom.title;
  const site = visitArea(ctx);
  if (site && Math.abs(x-site.X) < site.w+4 && Math.abs(z-site.Z) < site.d+4) return site.title;
  if(z< -7960){
    for(const [a,b,name,r] of north.labels)if(Math.hypot(x-a,z-b)<r)return name;
  }
  let best = null, bd = 60;
  for (const [nm, pts] of W.names) for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < bd) {bd = d; best = nm;}
  }
  for (const s of ctx.areas || []) if (Math.hypot(x - s.x, z - s.z) < s.r) return s.name + (best ? ' · ' + best : '');
  return best || (ground(x,z)<.3?'海上':z< -7960?'湖里区':'思明区');
}

// ---------- 玩具风：地标、街具这些写实材质统一成哑光糖果色（新加载进来的每 2 秒补一次） ----------
stamp('toon');
const TF = makeToyfy(THREE); TF.apply(scene); let tfT = 2;
ctx.onFrame = ctx.onFrame || []; ctx.onFrame.push(dt => {tfT -= dt; if (tfT < 0) {tfT = 2; TF.tick(scene, 2);}});   // 地编 12-18：只处理新加的（toyfy.js）

// ---------- 网约车、钱包、时间 ----------
ctx.drive = drive; ctx.getMode = () => mode; ctx.toast = toast; ctx.whereAmI = whereAmI;
ctx.indoor = makeIndoor(ctx);
stamp('交通');
const ride = makeRide(ctx);

// ---------- 导览 ----------
const guide = makeGuide(ctx, {flyTo, setMode: m => setMode(m), walkAt: (x, z, yaw) => {setMode('walk'); walkAt(x, z, yaw);}, drive: (x, z) => {setMode('drive'); drive.start(x, z); drive.camera(camera, 0, true);}, camera});
// ---------- 游戏系统：手机、钱包收支、体力、小店、景点印章、每日委托 ----------
ctx.__P = P;
// 湖面沿用岸线高程，廊桥、码头、地下设施优先由可行走面接管。
const lakeAt=(x,z)=>{
  const e=SHC.get(Math.floor(x/20)+','+Math.floor(z/20));
  return !!e&&(e.lake>=0||e.s.some(o=>!o.c&&SHORE.pip(SHORE.lakes[o.li][1],x,z)));
};
ctx.seaSwim=makeOceanSwim(ctx,{SHORE,SHC,floorAt,inHole,blocked,lakeAt,keys,sea,stroke,surfCenter});
ctx.bikeFloor = floorAt; ctx.bikeHole = inHole; ctx.bikeBusy = jumpBusy;
  makeExpress(ctx, station, keys);
import('./nearby_shops.js?v=1012').then(m => m.makeNearbyShops(ctx)).catch(e => console.error('附近店铺', e));   // 插队2：只读现有店铺与门位，步行到商圈才显示
stamp('玩法');
const game = makeGame(ctx, {ride, guide, setMode: m => setMode(m), openMap: () => mini.open()});
import('./food3d.js?v=1012').then(m => m.makeFood3D(ctx)).catch(e => console.error('美食 3D', e));   // 生图建模：厦门美食 3D（吃的时候摆在手边/桌上、商场美食广场桌上、中山路小吃桌），food3d.js；?nofood3d 关掉
import('./zsl_refine.js?v=1012').then(m => m.makeZslRefine(ctx, ctx.W)).catch(e => console.error('中山路精修', e));   // 玩法设计 12-03：中山路—中华城片区照实景精修（zsl_refine.js），?nozslrefine 看改前
import('./avatar.js?v=1012').then(m => m.makeAvatar(ctx)).catch(e => console.error('玩家小人', e));   // 单机一期：玩家自己的小人、第三人称（V）、捏脸换装（avatar.js、charcreate.js）
import('./idcard.js?v=1012').then(m => m.makeIdCard(ctx)).catch(e => console.error('鹭岛居民证', e));   // 单机一期：鹭岛居民证（发证、手机「证件」App、ctx.idcard.present 出示证件）
ctx.game = game; ctx.setTod = k => setTod(k); ctx.getTod = () => tod;   // 大平层里睡一觉换白天黑夜、喝东西回体力
// ---------- 车库（选车、买车、上下车动画）、任务（主线 / 支线 / 每日） ----------
let locked = false;
function enterDrive() {           // 上车动画放完：停在路边的车直接开走
  mode = 'drive'; const veh = drive.vehicle;
  document.querySelectorAll('#bar [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === (veh === 'bike' ? 'bike' : 'drive')));
  controls.enabled = false; $('#cross').style.display = 'none'; $('#speed').style.display = 'block';
  camera.fov = 62; document.exitPointerLock?.(); drive.resume(); drive.camera(camera, 0, true); camera.updateProjectionMatrix();
  if (!compact) toast(garage.byId(veh==='bike'?'bike':drive.carModelId).n, veh === 'bike' ? 'WASD 骑 · V 切换视角 · Tab 手机接外卖单 · 停下按 F 下车' : 'WASD 开 · 空格手刹 · V 切换视角 · Tab 上线接单 · 停稳按 F 下车 · 卡住按 R');
}
function exitDrive(p) {           // 下车动画放完：车停在原地，人站在驾驶座那侧
  drive.stop(true); mode = 'walk';
  document.querySelectorAll('#bar [data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === 'walk'));
  controls.enabled = false; $('#cross').style.display = 'block'; $('#speed').style.display = 'none';
  camera.fov = 70; camera.updateProjectionMatrix(); walkAt(p[0], p[1], p[2]);
  if(Number.isFinite(p[3])&&Math.abs(P.y-p[3])>1)P.y=p[3];
  if(Number.isFinite(p[4]))P.pitch=p[4];
  walkUpdate(0);
}
const garage = makeGarage(ctx, {drive, ride, camera, P, getMode: () => mode, lock: v => {locked = v;}, enterDrive, exitDrive, refreshWalk:()=>walkUpdate(0)});
ctx.garage = garage;
ctx.clearLifeKeys=()=>{for(const k of Object.keys(keys))keys[k]=false};
import('./living.js?v=1012').then(({makeLiving})=>{
  makeLiving(ctx);
  import('./work_lounges.js?v=1012').then(m=>m.installWorkLounges(ctx)).catch(e=>console.error('网吧办公楼',e));
  return import('./hypermarket.js?v=1012').then(m=>m.installHypermarkets(ctx));
}).catch(e=>console.error('鹭岛生活启动失败',e));
import('./taxi.js?v=1012').then(m=>m.makePassengerTaxi(ctx,{ride,guide,camera,P,mini,blocked,walkAt})).catch(e=>console.error('乘车平台启动失败',e));
import('./trade.js?v=1012').then(m => m.makeTrade(ctx)).catch(e => console.error('交易行', e));   // 地编 12-17：五个买卖点、货舱、行情
import('./mall_park.js?v=1012').then(m => m.makeMallPark(ctx)).catch(e => console.error('商场停车场', e));   // 地编 12-23：四座新商场露天停车场、地库口（停进地库 / 取车）
import('./play_links.js?v=1012').then(m => m.makePlayLinks(ctx)).catch(e => console.error('小游戏串联', e));   // 地编 12-17：小游戏串起来
import('./news.js?v=1012').then(m => m.startNews(ctx)).catch(e => console.error('早报', e));   // 地编 12-17：鹭岛早报和现场任务
travelHud(ctx,mini);
import('./bay.js?v=1012').then(m=>m.installBay(ctx)).catch(e=>console.error('鹭岛八景',e));
stamp('任务');
const quests = makeQuests(ctx, {game, garage, guide, drive, camera, P, controls, getMode: () => mode});
const tutorial = makeTutorial(ctx, {city, ride, setMode: m => setMode(m), walkAt, guide});   // 新手教学 + 开局（G6，tutorial.js）

// ---------- 主循环 ----------
setTod('day');
ctx.look = {toySky, clouds, nightSky, sunDir, TOD, sun, hemi, sea, seaMat};   // 地编 景色七项：交给 scenery.js；?oldlook 不加载 = 老画面
try {makeScenery(ctx);} catch (e) {console.warn('scenery', e);}
import('./night_lights.js?v=1012').then(m => {m.addLampHalos(ctx, street.ST, ground); m.addZslLanterns(ctx, W, ground); return m.makeNightLights(ctx);}).then(() => {const T = W.towers; if (T) {(ctx.lights = ctx.lights || []).push([T.x, T.z, 150, '150,110,255', .55], [T.x, T.z, 90, '90,190,255', .45]); city.buildLightmap(street.ST);}})   /* 双子塔灯光秀（紫、蓝）登记进灯光图，水面映得出来 */.catch(e => console.warn('夜景轮廓灯带', e));   // 生图建模 夜景第二轮：高楼、高架桥轮廓灯带（夜里才显示）
const clock = new THREE.Clock();
let whereT = 0, frames = 0, fpsT = 0, fps = 0;
const autoRes = makeAutoRes(renderer, pr => {composer.setPixelRatio(pr); nightFX.setPixelRatio(pr);});
ctx.fx = {composer, nightFX, autoRes};
makeCoast(ctx,{setMode,walkAt});   // 玩法设计 12-06：拍高清宣传图时临时把几个画面通道的分辨率一起调高
const focus = new THREE.Vector3();
let shT = 0, shX = 0, shZ = 0;
const FRAME_ERR = new WeakMap();   // 每帧回调的出错记账（见 tick 里的 onFrame 循环）
function tick(dt) {
  if(ctx.cutscene?.reefOnly){ctx.cutscene(dt);return}
  U.uTime.value += dt;
  if (mode === 'fly') {
    if (fly) {flyStep(dt); zoomT = null;} else {
      if (zoomT !== null) {zoomV.copy(camera.position).sub(controls.target); const d = zoomV.length(), nd = d + (zoomT - d) * Math.min(1, dt * 7); zoomV.setLength(nd); camera.position.copy(controls.target).add(zoomV); if (Math.abs(zoomT - nd) < zoomT * .002) zoomT = null;}
      controls.update();}
    const t = controls.target;
    {const B_ = ctx.camBounds || W.bounds; t.x = Math.max(B_[0], Math.min(B_[2], t.x)); t.z = Math.max(B_[1], Math.min(B_[3], t.z));}   // 北侧相机范围含进近航线。
    t.y += (Math.max(0, ground(t.x, t.z)) - t.y) * .1;
    focus.copy(t);
  } else if (ctx.cutscene) {       // 上下车动画：镜头、小人都由动画控制
    const sceneTick = ctx.cutscene;
    sceneTick(dt);
    if (sceneTick.focusCamera) focus.copy(camera.position);
    else focus.set(drive.S.x, drive.S.y, drive.S.z);
  } else if (mode === 'drive') {
    drive.update(dt, keys); drive.camera(camera, dt); ctx.transferView?.(camera,dt);
    focus.set(drive.S.x, drive.S.y, drive.S.z);
    $('#speed .v').textContent = Math.round(Math.abs(drive.S.v) * 3.6); {const gs = $('#speed .g'); if (gs) gs.style.setProperty('--p', Math.min(1, Math.abs(drive.S.v) / (drive.vehicle === 'bike' ? 9 : 40)));}
  } else {
    if (!locked && !ctx.express?.modal() && !ctx.parks?.modal()) walkUpdate(dt);
    focus.set(P.x, P.y, P.z);
  }
  // 阴影只罩着眼前这一片：越高看得越远，阴影范围跟着放大
  const hgt = Math.max(0, camera.position.y - focus.y);
  const sr = ctx.shadowIn ? 32 : Math.min(900, Math.max(120, hgt * 1.2 + 120)); ctx.shadowR = sr; ctx.sunUp = sunDir.y / Math.max(.05, Math.hypot(sunDir.x, sunDir.z));   // 地编 12-18：city.js 按这两个数决定远处楼块投不投影   // 生图建模 12-11：人在房子里（home_flat 每帧报）阴影只罩 32 米，屋里墙角不起锯齿
  if (Math.abs(sun.shadow.camera.right - sr) > 20) {Object.assign(sun.shadow.camera, {left: -sr, right: sr, top: sr, bottom: -sr}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = Math.max(.06, sr / 260 * .6); renderer.shadowMap.needsUpdate = true;}   // 偏移跟着阴影格子大小走（屋里格子小，偏移大了墙角会一格一格）
  const snapS = sr * 2 / 2048, fx = Math.round(focus.x / snapS) * snapS, fz = Math.round(focus.z / snapS) * snapS;
  sun.target.position.set(fx, focus.y, fz);
  sun.position.set(fx + sunDir.x * 1200, focus.y + Math.max(.15, sunDir.y) * 1200, fz + sunDir.z * 1200);
  sky.position.copy(camera.position);
  clouds.position.set(camera.position.x, 0, camera.position.z); toySky.position.copy(camera.position); nightSky.position.copy(camera.position);
  // 近裁剪面跟着高度走（去掉了对数深度，靠这个保精度）
  const nr = mode === 'walk' || mode === 'drive' ? ((mode==='drive'&&ctx.inCabin?.())||ctx.taxi?.riding ? .07 : .3) : Math.min(30, Math.max(.5, hgt * .02));
  if (Math.abs(camera.near - nr) / nr > .15) {camera.near = nr; camera.updateProjectionMatrix();}
  // 阴影：高空时不用每帧重画，挪动了或隔 0.5 秒再画
  if (hgt < 60) sun.shadow.autoUpdate = true;
  else {sun.shadow.autoUpdate = false; shT -= dt; const mv = Math.hypot(fx - shX, fz - shZ); if (shT < 0 || mv > sr * .04) {sun.shadow.needsUpdate = true; shT = .5; shX = fx; shZ = fz;}}
  city.update(camera.position, focus, dt);
  marks.update(dt, camera);
  street.update(dt, focus);
  {const hd = mode === 'walk' ? P.yaw : mode === 'drive' ? drive.S.yaw : Math.atan2(controls.target.x - camera.position.x, controls.target.z - camera.position.z);
    mini.update(dt, focus.x, focus.z, hd, mode, mode === 'drive' ? Math.abs(drive.S.v) : 0, hgt);}
  guide.update(dt, mode, hgt);
  // 地编 12-23（总策划）：每帧回调各自兜住——原来一个模块报错，异常冲出 tick()，requestAnimationFrame 不再续，整个游戏冻住（mall_folk.js 那次）。
  //   现在单个出错只在控制台记一次，连续出错 30 帧就停掉它（标记 dead），别的照常跑；出错后又好了，计数清零
  for (const f of ctx.onFrame || []) {const E = FRAME_ERR.get(f); if (E && E.dead) continue;
    try {f(dt); if (E) E.n = 0;}
    catch (e) {const R = E || {n: 0, dead: false, logged: false}; if (!E) FRAME_ERR.set(f, R); R.n++;
      if (!R.logged) {R.logged = true; console.error('每帧回调出错（同一个只记这一次）：', (f.name || String(f).slice(0, 90)), e);}
      if (R.n >= 30) {R.dead = true; console.error('每帧回调连续出错 30 帧，已停掉：', (f.name || String(f).slice(0, 90)));}}}
  if (station) station.update(dt, mode === 'walk' ? {x: P.x, y: P.y, z: P.z} : mode === 'drive' ? {x: drive.S.x, y: drive.S.y, z: drive.S.z} : null);
  if (toastT > 0) {toastT -= dt; if (toastT <= 0) $('#toast').style.opacity = 0;}
  whereT -= dt;
  if (whereT < 0) {whereT = .5; $('#where').textContent = whereAmI(focus.x, focus.z); $('#where').title = fps ? fps + ' 帧' : '';}   // 帧数只在鼠标悬停地名时显示（UI设计）
  frames++; fpsT += dt; if (fpsT > 1) {fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; autoRes.feed(fps);}
}
stamp('主循环');
summer(ctx);
const STY = makeStyle(THREE, renderer, scene, camera, ctx);   // 画风试验（?style=pixel / toon）
function draw(){drawWorld();ctx.bay?.afterDraw()}
function drawWorld() {if(ctx.cutscene?.diningView){ctx.cutscene.diningView(renderer,drawCity);return} drawCity()}
function drawCity(){if (ctx.express?.draw()) return; if (STY.render()) return; if (U.uSand.value > .5 && mode === 'fly') composer.render(); else if (useBloom()) nightFX.render(); else renderer.render(scene, camera);}
function frame() {
  if(glGuard && (glGuard.state!=='ok'||renderer.getContext().isContextLost()))return;
  if(document.hidden||window.xmArchives?.paused){clock.getDelta();requestAnimationFrame(frame);return}
  if(ctx.islandStudio){clock.getDelta();requestAnimationFrame(frame);return}
  try {
    tick(Math.min(.05, clock.getDelta()));
    if(glGuard && renderer.getContext().isContextLost())return;
    draw();
  }catch(e){
    if(glGuard && renderer.getContext().isContextLost())return;
    throw e
  }
  requestAnimationFrame(frame);
}
stamp('轮渡');
if (tutorial.active) await tutorial.prepare((f, n, t) => prog(.89 + f * .05, '新手出生点：轮渡码头'));   // 新开局：先读码头一带，步行站到码头前
// 加载提速（生图建模）：室内场景（A 塔、帝景苑）登记在 ctx.deferBuild。玩家开局就在附近（读档在里面）的先建好再开场；其余开场后一个个在后台建，中间让出几帧给画面
if (window.xmArchives?.resume && !tutorial.active && mode!=='walk')setMode('walk');
{const DB = ctx.deferBuild || [], me = mode === 'walk' ? P : controls.target;
  for (const d of DB) if (Math.hypot(me.x - d.x, me.z - d.z) < d.r) {d.done = true; await d.run();}
  const rest = DB.filter(d => !d.done); ctx.deferLeft = rest.length;
  let nextScan=0;
  (ctx.onFrame ||= []).push(() => {
    if(!ctx.deferLeft||performance.now()<nextScan)return;
    nextScan=performance.now()+300;
    const q=mode==='walk'?P:mode==='drive'?drive.S:controls.target;
    for(const d of rest) if(!d.done&&!d.busy&&Math.hypot(q.x-d.x,q.z-d.z)<Math.max(d.r,470)){
      d.busy=true;Promise.resolve().then(()=>d.run()).then(()=>{d.done=true;ctx.deferLeft--}).catch(err=>{console.warn('室内加载重试',err);setTimeout(()=>d.busy=false,8000)});break;
    }
  });}
prog(.95,'准备码头周边的光影');
stamp('固定灯');
try {const {makeLightPool} = await import('./light_pool.js?v=1012'); makeLightPool(ctx);} catch (e) {console.warn('固定灯位', e);}
try {const {makeWarm} = await import('./warmup.js?v=1012'), warmRT = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}), w = !lean && makeWarm(ctx, {target: () => STY.mode === 'none' ? null : warmRT}); if (w && !lean) {
  const nearSM = () => [ctx.smIn, ctx.sm2In].some(m => {if (!m) return false; const [x, z] = m.toW(0, 0); return Math.hypot(camera.position.x - x, camera.position.z - z) < 1200;});
  w.add('车', () => [drive.car, drive.bike]); w.add('公交和单车', () => scene.children.filter(o => o.name === '线路公交' || o.name === '共享单车 · 骑行中'), () => true, true); w.add('SM', () => [ctx.smIn, ctx.sm2In].flatMap(m => m ? [m.inner, ...(m.lifts || []).map(l => l.root)] : []), nearSM);
  w.addNear('周围', 165); await w.front(draw, 40);}} catch (e) {console.warn('预热', e);}
stamp('入岛');
prog(1, '');
$('#load').style.opacity = 0;
setTimeout(() => $('#load').remove(), 700); glGuard?.ready(); ctx.pix = pix;
window.xmArchives?.ready(ctx);
try {
 if(localStorage.getItem('xm.arrivalCard')==='1'){
  const issue=()=>{if(!ctx.idcard||!ctx.avatar||document.getElementById('load'))return setTimeout(issue,250);
    if(!ctx.idcard.issued())ctx.emit('avatar',ctx.avatar.get());
    if(ctx.idcard.issued())localStorage.removeItem('xm.arrivalCard');
  };
  setTimeout(issue,800)
 }
}catch{}
ctx.loadMs = [Math.round(performance.now())]; requestAnimationFrame(() => {frame(); stamp('首帧'); ctx.loadMs.push(Math.round(performance.now()));});   // [加载完, 第一张画面出来]，量加载多等了多久用

// ---------- 测试接口 ----------
// 大地图上点一下传送
ctx.teleport = (x, z, yaw) => {if (mode === 'walk') walkAt(x, z, yaw ?? P.yaw);   /* 地编 2026-12-03：可选 yaw（落在大门前时脸朝门） */ else if (mode === 'drive') {if (ctx.trade?.stop(x, z)) return; drive.start(x, z); drive.camera(camera, 0, true);} else {controls.target.set(x, ground(x, z), z); camera.position.set(x, camera.position.y, z + Math.max(200, camera.position.y));}};
window.__v2 = {
  drive, mini, guide, flyTo, station, ride, game, garage: () => garage, quests: () => quests, step: (dt, n = 1) => {for (let k = 0; k < n; k++) tick(dt);},
  ctx, city, marks, street, camera, controls, setTod, setMode, goSpot, P, walkAt, ground, draw: () => draw(), bloom,
  view(x, z, dist = 300, pitch = 35, yaw = 225) {
    setMode('fly'); const g = Math.max(0, ground(x, z)); controls.target.set(x, g, z);
    const p = THREE.MathUtils.degToRad(pitch), y = THREE.MathUtils.degToRad(yaw);
    camera.position.set(x + Math.sin(y) * Math.cos(p) * dist, g + Math.sin(p) * dist, z + Math.cos(y) * Math.cos(p) * dist);
    controls.update();
  },
  walk(x, z, yawDeg = 0, pitch = 0) {setMode('walk'); walkAt(x, z, THREE.MathUtils.degToRad(yawDeg)); P.pitch = pitch; walkUpdate(0);},
  style: m => STY.set(m),
  info: () => renderer.info.render,
  bench(n = 10, drawOnly = true) {if (!renderer.domElement.width || innerWidth !== renderer.domElement.clientWidth) {const w = innerWidth || 1280, h = innerHeight || 720; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();}
    const gl = renderer.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    tick(.016); draw(); sync(); const t0 = performance.now(); for (let k = 0; k < n; k++) {if (!drawOnly) tick(.016); draw(); sync();}
    return {ms: +((performance.now() - t0) / n).toFixed(1), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, w: renderer.domElement.width, h: renderer.domElement.height};},
  async snap(name) {if (!renderer.domElement.width || innerWidth !== renderer.domElement.clientWidth) {const w = innerWidth || 1280, h = innerHeight || 720; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();} for (let k = 0; k < 4; k++) tick(.016); city.update(camera.position, focus, 0, true); draw(); const d = renderer.domElement.toDataURL('image/jpeg', .85); await fetch('http://127.0.0.1:8766/' + name, {method: 'POST', body: d}); return 'ok';},
};
