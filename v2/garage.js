import {newBoarding,projectVehicle} from './vehicle_projection.js?v=1012';
import {transferMotion,revealShot,handoff} from './vehicle_boarding.js?v=1012';
import {walkActor} from './shop_walk.js?v=1012';
// 车库：车型目录（出租车、轿车、SUV、厢式货车、跑车、警车、电动车）、买车 / 选车、叫车到路边、上下车动画
// 模型：优先用 assets/vehicles/*.glb（Kenney Car Kit，CC0）；没有就用玩具风程序模型顶上
// 价格、性能都是游戏内示意数值
import {makeToy} from './toy.js?v=1012';
import {MORE_CARS, energyProfile} from './vehicle_catalog.js?v=1012';
import {makeNewCar, addElectricBadge} from './vehicle_models.js?v=1012';
import {detailVehicleDoors} from './vehicle_doors.js?v=1012';
import {ensureVehiclePlates} from './vehicle_plates.js?v=1012';
import {makeVehicleAudio} from './vehicle_audio.js?v=1012';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

import {cityRace} from './city_race.js?v=1012';
import {coachwork} from './vehicle_coachwork.js?v=1012';
import {cabinViewer} from './cabin_atelier.js?v=1012';
import {fitSaloon} from './vehicle_saloon.js?v=1012';
import {finishBody} from './car_bodykit.js?v=1012';
export function makeGarage(ctx, api) {
  const {THREE, scene, ground} = ctx, drive = api.drive, W = ctx.wallet;
  const TOY = makeToy(THREE), M = TOY.M;
  const store = {get(k, d) {try {const v = localStorage.getItem('xm.' + k); return v === null ? d : JSON.parse(v);} catch (e) {return d;}}, set(k, v) {try {localStorage.setItem('xm.' + k, JSON.stringify(v));} catch (e) {}}};

  // ---------------- 车型目录 ----------------
  // st：MAX 最高速 m/s、ACC 加速、BRK 刹车、steer 转向灵敏；len 车长（模型缩放到这个长度；生图建模 2026-11-30 改成真实车长）；glb：assets/cars/ 里的 Blender 新车模（有就优先用）
  const CAT = [
    {id: 'mint', n: '薄荷小圆车', sub: '新手车，圆滚滚好开', color: '#5fd3c8', price: 0, len: 3.6, glb: 'car_mint', glbV: 22, files: [], st: {MAX: 25, ACC: 7.5, BRK: 16, steer: 1}},
    {id: 'taxi', n: '鹭岛出租车', sub: '网约车车费 +30%，路边招手的乘客更多', color: '#f5b02e', price: 800, len: 4.7, glb: 'car_taxi', glbV: 23, files: ['taxi'], perk: 'taxi', st: {MAX: 27, ACC: 7.8, BRK: 16, steer: 1}},
    {id: 'sedan', n: '家用轿车', sub: '跑得快一点，坐着舒服', color: '#e2503c', price: 1200, len: 4.7, glb: 'car_sedan', glbV: 22, files: ['sedan'], st: {MAX: 30, ACC: 8.5, BRK: 17, steer: 1}},
    {id: 'suv', n: '越野 SUV', sub: '皮实：撞车扣分减半', color: '#3f9a5a', price: 1800, len: 4.5, glb: 'car_suv', glbV: 22, files: ['suv', 'suv-luxury'], perk: 'tough', st: {MAX: 28, ACC: 7.2, BRK: 15, steer: .9}},
    {id: 'van', n: '厢式货车', sub: '慢，但能装：外卖单报酬 +25%', color: '#4d5fb8', price: 1500, len: 4.8, glb: 'car_van', glbV: 22, files: ['van', 'delivery'], perk: 'cargo', st: {MAX: 22, ACC: 5.6, BRK: 13, steer: .8}},
    {id: 'sport', n: '银湾 GT 跑车', sub: '长车头双门跑车 · 冷银金属漆 · 极速 140 km/h', color: '#bfc9d9', price: 3000, len: 4.60, glb: 'car_gulf_gt', glbV: 25, files: ['sedan-sports', 'race', 'hatchback-sports'], st: {MAX: 39, ACC: 12.5, BRK: 21, steer: 1.15}},
    // 玩法设计（2026-11-30）：12 款新车按价格排，定价 / 性能 / 特殊能力 fx 见《玩法设计方案》5.1 车库车型表；fx：fare 网约车车费倍数、food 外卖倍数、hail 招手人数上限、crash 撞车扣分倍数、stamp 打卡奖励倍数、sturdy 压过矮街具、breeze 海边兜风回体力
    {id: 'moto_scooter', n: '复古踏板摩托', sub: '奶油黄踏板车：外卖报酬 +15%，车身窄，车流和窄巷里好钻', color: '#efe0a8', price: 700, len: 1.7, glb: 'moto_scooter', glbV: 23, moto: true, files: [], fx: {food: 1.15}, st: {MAX: 22, ACC: 8, BRK: 14, steer: 1.25, moto: true, lean: .045}},
    {id: 'retro', n: '复古小圆车', sub: '天蓝白顶两门小车：景点打卡奖励翻倍（¥10 → ¥20）', color: '#9fcbe6', price: 1000, len: 3.7, glb: 'car_retro', glbV: 22, files: ['hatchback-sports'], fx: {stamp: 2}, st: {MAX: 25, ACC: 7.2, BRK: 16, steer: 1.1}},
    {id: 'mini_suv', n: '小型 SUV', sub: '樱花粉小 SUV：撞车扣分 ×0.75，新手不怕蹭', color: '#eba6b6', price: 1400, len: 4.2, glb: 'car_mini_suv', glbV: 22, files: ['suv'], fx: {crash: .75}, st: {MAX: 27, ACC: 7.8, BRK: 16, steer: 1}},
    {id: 'wagon', n: '旅行车', sub: '长尾旅行车：网约车、外卖都 +10%', color: '#ece0c6', price: 1700, len: 4.8, glb: 'car_wagon', glbV: 22, files: ['sedan'], fx: {fare: 1.1, food: 1.1}, st: {MAX: 30, ACC: 8.2, BRK: 16.5, steer: .95}},
    {id: 'pickup', n: '皮卡', sub: '双排座皮卡：外卖报酬 +20%、撞车扣分 ×0.75，比货车快', color: '#e5742c', price: 1900, len: 5.3, glb: 'car_pickup', glbV: 22, files: ['suv'], fx: {food: 1.2, crash: .75}, st: {MAX: 26, ACC: 6.8, BRK: 14.5, steer: .85}},
    {id: 'offroad', n: '硬派越野', sub: '方盒子越野：路边矮街具直接压过去，撞车扣分减半', color: '#c8b086', price: 2300, len: 4.7, glb: 'car_offroad', glbV: 22, files: ['suv'], fx: {sturdy: true, crash: .5}, st: {MAX: 27, ACC: 7.4, BRK: 15, steer: .85}},
    {id: 'moto_sport', n: '街车摩托', sub: '红油箱街车：起步最猛、外卖 +10%，摔车扣分 ×1.5', color: '#d63a30', price: 2400, len: 2.1, glb: 'moto_sport', glbV: 23, moto: true, files: [], fx: {food: 1.1, crash: 1.5}, st: {MAX: 37, ACC: 13, BRK: 19, steer: 1.2, moto: true, lean: .03}},
    {id: 'hothatch', n: '性能两厢', sub: '宽体小钢炮：全游戏操控最好', color: '#f0c21a', price: 2500, len: 4.2, glb: 'car_hothatch', glbV: 22, files: ['hatchback-sports'], fx: {}, st: {MAX: 35, ACC: 12, BRK: 20, steer: 1.2}},
    {id: 'convert', n: '敞篷车', sub: '两座软顶敞篷：海边兜风回体力（离海 150 米内、30 km/h 以上，回到 90）', color: '#8fd3b5', price: 2600, len: 4.0, glb: 'car_convert', glbV: 22, files: ['sedan'], fx: {breeze: true}, st: {MAX: 32, ACC: 9.5, BRK: 18, steer: 1.05}},   // 生图建模：用户 Tripo 模型；价格性能玩法设计 2026-11-30 定
    {id: 'bigsuv', n: '中大型 SUV', sub: '七座大 SUV：拼车，网约车车费 +20%、招手的人多', color: '#46494e', price: 2600, len: 5.0, glb: 'car_bigsuv', glbV: 22, files: ['suv-luxury'], fx: {fare: 1.2, hail: 4}, st: {MAX: 29, ACC: 7.6, BRK: 15, steer: .85}},
    {id: 'evsedan', n: '新能源轿跑', sub: '溜背纯电轿跑：加速最快，辅助驾驶撞车扣分 ×0.7，网约车 +10%', color: '#9cc3da', price: 3300, len: 4.8, glb: 'car_evsedan', glbV: 22, files: ['sedan'], fx: {fare: 1.1, crash: .7}, st: {MAX: 36, ACC: 13.5, BRK: 20, steer: 1.05}},
    {id: 'exec', n: '行政轿车', sub: '黑色行政轿车：商务单车费 ×1.5，但招手的人少', color: '#1e2124', price: 3800, len: 5.1, glb: 'car_exec', glbV: 22, files: ['sedan'], fx: {fare: 1.5, hail: 2}, st: {MAX: 33, ACC: 9, BRK: 18, steer: .9}},
    // 玩法设计 12-03（总策划：S 级行政车定位、比行政轿车稍强；G 级硬派越野、比硬派越野再强一点）：生图建模的真车模，四扇门都能开、有 cam_driver
    {id: 'benz_s', n: '迈巴赫 S 级', sub: '奔驰 · 海夜蓝与铂银双色长轴轿车：老板专车，网约车车费 ×1.6、招手的人比行政轿车多，坐得稳撞车扣分 ×0.8', color: '#192c46', price: 5000, len: 5.48, glb: 'car_benz_s', glbV: 22, files: ['sedan'], fx: {fare: 1.6, hail: 3, crash: .8}, st: {MAX: 35, ACC: 10, BRK: 19, steer: .92}},
    {id: 'benz_g', n: '奔驰 G 级', sub: '石墨灰方盒子越野：路边矮街具直接压过去、撞车扣分 ×0.4，外卖 +15%，比硬派越野快', color: '#4a4d52', price: 4800, len: 4.82, glb: 'car_benz_g', glbV: 22, files: ['suv'], fx: {sturdy: true, crash: .4, food: 1.15}, st: {MAX: 31, ACC: 9, BRK: 17, steer: .88}},
    // 生图建模（汽车第三批，2026-11-30）：车库新车 11 款，模型 assets/cars/<glb>.glb（带内饰 / 方向盘 / eye）；价格、性能先照同类车占位，玩法设计再定；moto：两轮摩托（现在还按小车开，玩法设计接摩托手感）（模型）
    ...MORE_CARS,
    {id: 'police', n: '警车', sub: '主线通关奖励，不卖', color: '#2f3138', price: -1, len: 4.7, glb: 'car_police', glbV: 23, files: ['police'], unlock: 'main', st: {MAX: 34, ACC: 10, BRK: 19, steer: 1.05}},
    {id: 'bike', n: '外卖电动车', sub: '送外卖用，窄路也能钻', color: '#f28a2e', price: 0, bike: true, st: {}}];
  const byId = id => CAT.find(c => c.id === id);
  if (/[?&](?:oldgt|oldcars)\b/.test(location.search)) Object.assign(byId('sport'),{glb:'car_sport',glbV:22,n:'红色跑车',color:'#e8433a',len:4.4,sub:'双门跑车 · 极速 140 km/h'});
  const plates=ensureVehiclePlates(ctx);for(const c of CAT)plates.player(c.id);if(drive.bike)plates.bindBike(drive,byId('bike'));makeVehicleAudio(ctx,drive);
  const G = store.get('garage', {owned: ['mint', 'bike'], cur: 'mint'});
  if (!G.owned.includes('mint')) G.owned.push('mint'); if (!G.owned.includes('bike')) G.owned.push('bike');
  const save = () => store.set('garage', G);

  // ---------------- 模型：Kenney glb → 没有就程序模型 ----------------
  const GL = new GLTFLoader(), cache = {};
  // assets/vehicles/index.json 列出装好的 glb（Kenney Car Kit 解压后生成）；没有这个文件就全部用程序模型，不去挨个试
  let manifest = null;
  const man = fetch('../assets/vehicles/index.json', {cache: 'no-store'}).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(j => (manifest = j));
  async function tryGlb(name) {
    await man; const f = manifest && manifest.files && manifest.files[name]; if (!f) return null;
    const gl = await GL.loadAsync(`../assets/vehicles/${f.file || name + '.glb'}`); const sc = gl.scene; sc.userData.flip = !!f.flip; return sc;
  }
  // 把任意车模型摆正：车长对齐 z，车头朝 +z，轮子底贴 y=0，缩放到目标车长
  function normalize(root, len, flip) {
    const g = new THREE.Group(); g.add(root); root.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(root), sz = b.getSize(new THREE.Vector3());
    if (sz.x > sz.z) {root.rotation.y = Math.PI / 2; root.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(root); sz = b.getSize(new THREE.Vector3());}
    if (flip) {root.rotation.y += Math.PI; root.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(root);}
    const s = len / sz.z; root.scale.multiplyScalar(s); root.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(root);
    const c = b.getCenter(new THREE.Vector3()); root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b.min.y;
    g.updateMatrixWorld(true);
    return g;
  }
  function glbWheels(g) {   // 只要四个着地的轮子（SUV 后面的备胎不转）
    const ws = [];
    g.traverse(o => {if (o !== g && /^wheel-(front|back)/i.test(o.name) && !ws.some(w => w === o.parent)) {const p = new THREE.Vector3(); o.getWorldPosition(p); o.userData.front = p.z > 0; ws.push(o);}});
    return ws;
  }
  function toyModel(c) {
    if (c.bike) return null;
    const base = TOY.cuteCar(c.color), g = base.group, wheels = base.wheels;
    const add = (geo, m, x, y, z) => {const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = true; g.add(me); return me;};
    const RB = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
    if (c.id === 'taxi') {       // 车顶灯箱 + 腰线黑白格
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 40; const q = cv.getContext('2d'); q.fillStyle = '#fff8e0'; q.fillRect(0, 0, 128, 40); q.fillStyle = '#1d1d1d'; q.font = 'bold 30px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('TAXI', 64, 22);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.MeshStandardMaterial({map: tx, emissive: '#fff2c0', emissiveMap: tx, emissiveIntensity: .4}); sign.userData.toy = true;
      add(RB(.62, .22, .3, .06), sign, 0, 1.66, -.2);
      for (let k = 0; k < 8; k++) for (const sd of [-1, 1]) add(new THREE.BoxGeometry(.02, .07, .18), M(k % 2 ? '#1d1d1d' : '#ffffff'), sd * .84, .72, -1.3 + k * .36);
      g.scale.set(1.02, 1, 1.12);
    } else if (c.id === 'sedan') g.scale.set(1.05, .94, 1.18);
    else if (c.id === 'suv') {g.scale.set(1.1, 1.18, 1.14); add(RB(1.3, .06, 1.4, .02), M('#2a2c30'), 0, 1.6, -.2); for (const w of wheels) w.scale.setScalar(1.15);}
    else if (c.id === 'van') {       // 高高的方盒子
      g.children.slice().forEach(o => {if (o.isMesh && o.position.y > 1.0 && o.position.y < 1.6) o.visible = false;});
      add(RB(1.72, 1.35, 2.5, .2), M(c.color, {roughness: .5}), 0, 1.45, -.45);
      add(RB(1.5, .5, .06, .1), M('#3d4f5c', {roughness: .15}), 0, 1.5, .82);
      add(RB(1.74, .16, 2.52, .05), M('#f28a2e'), 0, 1.0, -.45);
      g.scale.set(1.04, 1, 1.24);
    } else if (c.id === 'sport') {   // 又低又长，后面一个尾翼
      g.scale.set(1.1, .78, 1.22);
      add(RB(1.5, .06, .3, .02), M('#1d1d1d'), 0, 1.25, -1.5); for (const sd of [-1, 1]) add(RB(.06, .3, .12, .02), M('#1d1d1d'), sd * .6, 1.05, -1.5);
      add(RB(.3, .03, 3.1, .01), M('#ffffff'), 0, 1.0, 0);
    } else if (c.id === 'police') {  // 白车身蓝腰线，顶上红蓝警灯（会闪）
      for (const sd of [-1, 1]) add(new THREE.BoxGeometry(.02, .16, 2.6), M('#2e5bd8'), sd * .84, .7, 0);
      const red = M('#ff3030', {emissive: '#ff2020', emissiveIntensity: 0}), blue = M('#3070ff', {emissive: '#2060ff', emissiveIntensity: 0});
      red.userData.toy = blue.userData.toy = true;
      add(RB(.32, .14, .26, .05), red, -.2, 1.62, -.2); add(RB(.32, .14, .26, .05), blue, .2, 1.62, -.2);
      g.userData.siren = [red, blue];
      g.scale.set(1.05, 1, 1.18);
    }
    return {group: g, wheels};
  }
  // ---- 生图建模（2026-11-30）：Blender 新车模 assets/cars/<glb>.glb（tools/v2/bld/cars/，真实车型比例 + 玩具风，已经是真实尺寸、车头朝 +Z、原点在车底中心）----
  // 节点：wheel-front-left / -right / wheel-back-left / -right（轮心，drive.js 照旧转）、interior（内饰，默认藏起来，车内视角再打开）、steer（方向盘，绕本地 Z 转）、eye（驾驶员眼睛）
  // 材质：glass=1 车窗（半透明、双面），lit=1 车灯 / 仪表（夜里亮），c_siren_r / c_siren_b 警灯（交给 drive.js 闪）
  const litFns = []; let night = 0;
  (ctx.onTod = ctx.onTod || []).push(t => {night = Math.min(1, t.night || 0); for (const f of litFns) f();});
  const OLDCARS = /[?&]oldcars\b/.test(location.search);
  async function carGlb(c) {
    // v=12：生图建模 12-03 把老车拆出真车门（door_*）、加 cam_driver
    // glbV：单独改过某一台车模时只升这一台（奔驰 S 级 12-03 抬高 cam_driver → 13，车内比例改小 → 14；G 级车内比例 → 13）。注意：这一行后面的 let 声明不能被注释吞掉
    const old = OLDCARS && (c.glbV || 0) >= 20;                     // ?oldcars：精修过的车换回精修前的旧模型（assets/cars/old/）
    const gl = await GL.loadAsync(old ? `../assets/cars/old/${c.glb}.glb?v=old` : `../assets/cars/${c.glb}.glb?v=${c.glbV || 12}`), sc = gl.scene; let red = null, blue = null, interior = null, steer = null, eye = null, camDriver = null; const glass = [], doors = {};
    sc.traverse(o => {
      if (o.name === 'interior') interior = o; else if (o.name === 'steer') steer = o; else if (o.name === 'eye') eye = o;
      else if (o.name === 'cam_driver') camDriver = o;                                  // 玩法设计 12-03：车内视角的机位（新车有；老车退回 eye）
      else if (/^door_(fl|fr|rl|rr)$/.test(o.name)) doors[o.name.slice(5)] = o;          // 独立车门：原点在铰链，绕本地 Y 开
      if (!o.isMesh) return; o.castShadow = true; o.receiveShadow = true;
      const mm = o.material; if (!mm) return; if (mm.userData.glass) o.renderOrder = 2; if (mm.userData._prep) return; mm.userData._prep = true; mm.userData.toy = true;
      if (mm.userData.glass) {mm.transparent = true; mm.opacity = c.glb==='car_gulf_gt' ? .72 : .5; mm.depthWrite = false; mm.side = THREE.DoubleSide; mm.roughness = .08; mm.metalness = .15; mm.envMapIntensity = .8; glass.push(mm);}
      else if (c.glb==='car_gulf_gt' && mm.name==='c_body') {mm.metalness=.49; mm.roughness=.235; mm.clearcoat=1; mm.clearcoatRoughness=.115;}
      else if (!old && (c.glbV || 0) >= 20 && /^c_(body|roof)$/.test(mm.name)) {mm.metalness = .3; mm.roughness = .34;}   // 生图建模 12-13：第①批精修车金属漆
      else if (mm.userData.lit) {mm.emissive = mm.color.clone();
        if (mm.name === 'c_siren_r') {red = mm; mm.emissiveIntensity = 0;} else if (mm.name === 'c_siren_b') {blue = mm; mm.emissiveIntensity = 0;}
        else {const base = /taillight/.test(mm.name) ? .35 : /gauge|screen/.test(mm.name) ? .9 : /sign/.test(mm.name) ? .3 : .25, f = () => {mm.emissiveIntensity = base + night * 1.2;}; litFns.push(f); f();}}
    });
    if (interior) interior.visible = false;
    const g = new THREE.Group(); g.add(sc); if (red && blue) g.userData.siren = [red, blue];
    // 车门往哪边开：门板中心在铰链外侧哪一边（车身左右），转的时候门尾就往那一边甩出去
    for (const k in doors) {const d = doors[k]; d.userData.q0 = d.quaternion.clone(); sc.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(d), cen = bb.getCenter(new THREE.Vector3()), hinge = d.getWorldPosition(new THREE.Vector3());
      const out = Math.sign(hinge.x) || (k[1] === 'l' ? 1 : -1), tail = cen.z - hinge.z;   // 车头朝 +Z，左舵：左边（驾驶座）是 +X
      d.userData.openSign = out * Math.sign(tail || -1);}                                   // 绕 Y 转 θ 后门尾的 x 变化 ≈ tail·sinθ，要和 out 同号
    return {group: g, wheels: glbWheels(g), src: 'cars:' + c.glb, interior, steer, eye: camDriver || eye, camDriver, doors, glass};
  }
  async function model(id, isolated=false) {
    if (!isolated&&cache[id]) return cache[id];
    const c = byId(id); if (c.bike) return null;
    let m = null;
    if (c.body) m = makeNewCar(THREE, c);
    else if (c.glb) m = await carGlb(c).catch(e => {console.warn('新车模', c.glb, e); return null;});
    for (const f of (m ? [] : c.files)) {
      const sc = await tryGlb(f).catch(() => null);
      if (sc) {const g = normalize(sc, c.len, sc.userData.flip); sc.traverse(o => {if (o.isMesh) {o.castShadow = true; o.receiveShadow = true; if (o.material) [].concat(o.material).forEach(mm => {mm.userData.toy = true;});}}); m = {group: g, wheels: glbWheels(g), src: 'kenney:' + f}; break;}
    }
    if (!m) {const t = toyModel(c); const g = new THREE.Group(); g.add(t.group); m = {group: g, wheels: t.wheels, src: 'toy'};}
    if(c.body){
      const mats=new Map();
      m.group.traverse(o=>{if(o.isMesh){if(!mats.has(o.material))mats.set(o.material,o.material.clone());o.material=mats.get(o.material)}});
      m.glass=m.glass.map(a=>mats.get(a)||a);
    }
    detailVehicleDoors(THREE, m, c);
    if (energyProfile(c).type === 'electric') addElectricBadge(THREE, m.group, c.len || 1.7);
    coachwork(m,c);
    plates.installPlayer(m,c);
    const b = new THREE.Box3().setFromObject(m.group), sz = b.getSize(new THREE.Vector3());
    m.hl = sz.z / 2 - .1; m.hw = sz.x / 2 - .06; m.wb = m.axleSpan || sz.z * .6; m.h = sz.y;
    m.siren = (() => {let s = null; m.group.traverse(o => {if (o.userData.siren) s = o.userData.siren;}); return s;})();
    m.vehicleId = c.id;
    fitSaloon(m,c);finishBody(m,c);return isolated?m:(cache[id] = m);
  }

  // ---------------- 选车：装到 drive 上 ----------------
  async function equip(id, quiet) {
    const c = byId(id); if (!c || !G.owned.includes(id)) return false;
    if (ctx.vehicleEnergy?.busy()) return false;
    if(newBoarding && cut)return false;
    const request=++requestId;
    const m=c.bike?null:await model(id);
    if(request!==requestId)return false;
    freeScan?.dispose();freeScan=null;
    if (c.bike)drive.setVehicle('bike');
    else {drive.setCarModel(m, c.st);drive.setVehicle('car')}
    G.cur = id; save();
    if (!quiet) ctx.toast && ctx.toast(c.n, c.sub);
    ctx.emit && ctx.emit('vehicle_use', id);
    return true;
  }
  // 当前选用车的加成：老车的 perk（taxi / cargo / tough）+ 新车的 fx（玩法设计 2026-11-30）
  const PERK = {taxi: {fare: 1.3, hail: 5}, cargo: {food: 1.25}, tough: {crash: .5}}; let fxK = null, fxV = {};
  const carFx = () => {if (fxK !== G.cur) {fxK = G.cur; const c = byId(G.cur) || {}; fxV = Object.assign({}, PERK[c.perk] || {}, c.fx || {});} return fxV;};
  ctx.carFx = carFx;
  ctx.fareMul = () => carFx().fare || 1;
  ctx.foodMul = () => carFx().food || 1;
  ctx.hailMax = () => carFx().hail || 3;
  ctx.crashMul = () => carFx().crash || 1;
  ctx.stampMul = () => carFx().stamp || 1;   // 复古小圆车：打卡奖励翻倍
  function buy(id) {
    const c = byId(id); if (!c || G.owned.includes(id)) return 'owned';
    if (c.price < 0) return 'locked';
    if (!W.spend(c.price, '买车 · ' + c.n)) return 'money';
    G.owned.push(id); save(); ctx.emit && ctx.emit('vehicle_buy', id); return 'ok';
  }
  function unlock(id) {if (!G.owned.includes(id)) {G.owned.push(id); save(); return true;} return false;}

  // ---------------- 上下车动画：小人走到驾驶座那侧 → 开门坐进去 → 车身一沉、车灯一闪、排气冒两口烟；下车反着来 ----------------
  const av = TOY.chibi({shirt: '#ff8a5c', pants: '#3a5a9a', hair: '#3a2a20'}); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); av.visible = false; av.userData.noFarCull=true; scene.add(av);
  {const shirts = []; av.traverse(o => {if (o.isMesh && o.material && o.material.color && o.material.color.getHexString() === 'ff8a5c') {o.material = o.material.clone(); shirts.push(o.material);}});   // 出场小人穿玩家换上的衣服（商场为系试衣间：ctx.outfit = {n, c}，换的时候发 'outfit'）
    const dress = () => {if (ctx.wear) {TOY.setLook(av, ctx.wear.look()); av.traverse(o => {if (o.isMesh) o.castShadow = true;}); return;}   // 玩法设计 12-04：帝景苑衣帽间换的那一身（wear.js）
      for (const m of shirts) m.color.set((ctx.outfit && ctx.outfit.c) || '#ff8a5c');};
    dress(); ctx.on && ctx.on('outfit', dress); ctx.on && ctx.on('wear', dress);}
  const puffM = new THREE.MeshStandardMaterial({color: '#e8e8e8', transparent: true, opacity: .7, roughness: 1}); puffM.userData.toy = true;
  const puffs = []; for (let k = 0; k < 6; k++) {const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.22, 1), puffM.clone()); p.visible = false; scene.add(p); puffs.push(p);}
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  // 真车门（door_* 节点）：开到 66°；关门「砰」一声：低频闷响 + 一点门锁的咔哒（WebAudio 现合成，不加音频文件）
  const DOOR_OPEN = 1.15, _qd = new THREE.Quaternion(), _Yd = new THREE.Vector3(0, 1, 0);
  function slam(){ctx.fieldAudio?.shot('door',.52)}
  let cut = null;
  function sideOf() {   // 驾驶座在左（中国左舵车）：车头朝 (sin yaw, cos yaw)，左手边是 (cos yaw, -sin yaw)
    const S = drive.S, c = byId(G.cur), m = cache[G.cur], hw = c.bike ? .5 : (m ? m.hw : .85);
    const lx = Math.cos(S.yaw), lz = -Math.sin(S.yaw), fx = Math.sin(S.yaw), fz = Math.cos(S.yaw);
    return {door: [S.x + lx * (hw + .05) + fx * .25, S.z + lz * (hw + .05) + fz * .25], stand: [S.x + lx * (hw + .75) + fx * .25, S.z + lz * (hw + .75) + fz * .25], seat: [S.x + lx * .35 + fx * .1, S.z + lz * .35 + fz * .1], lx, lz, fx, fz, hw};
  }
  // camFrom：动画开始时的镜头；完成后回调 done
  function animate(kind, done) {
    const S = drive.S, c = byId(G.cur), sd = sideOf(), cam = api.camera;
    const from = cam.position.clone(), fromQ = cam.quaternion.clone();
    const P = api.P; let st = kind === 'in' ? [P.x, P.z] : sd.seat;
    if (kind === 'in') {const d0 = Math.hypot(st[0] - sd.stand[0], st[1] - sd.stand[1]); if (d0 > 9) st = [sd.stand[0] + (st[0] - sd.stand[0]) * 9 / d0, sd.stand[1] + (st[1] - sd.stand[1]) * 9 / d0];}   // 车叫得远：小人从离车 9 米处开始走
    const yAt = (x, z) => Math.max(S.y, ground(x, z));
    av.visible = true; av.scale.setScalar(1);
    const walkD = kind === 'in' ? Math.hypot(sd.stand[0] - st[0], sd.stand[1] - st[1]) : 0;
    walkActor(av,0,0);
    const T1 = kind === 'in' ? Math.min(3.2, walkD / 3.0 + .2) : .45, T2 = .55, T3 = .7;   // 正常走路 3 米/秒   // 走过去 / 开门进出 / 关门发动
    // 只转模型自己的真门；摩托和电动车不生成门板，加载失败也不放假门。
    const md = cache[G.cur], realDoor = !c.bike && !c.moto && md && md.doors ? (md.doors.fl || null) : null;
    let slammed = false;
    // 门开着的时候把内饰显示出来（不然从门洞看进去没有座椅；生图建模 12-03 提的），关上以后还原（车内视角时 drive.js 自己会打开）
    const int0 = realDoor && md.interior ? md.interior.visible : null;
    const setDoor = (op, S_) => {op = Math.max(0, Math.min(1, op));
      if (realDoor) {realDoor.quaternion.copy(realDoor.userData.q0).multiply(_qd.setFromAxisAngle(realDoor.userData.openAxis || _Yd, realDoor.userData.openSign * DOOR_OPEN * op)); if (int0 !== null) {md.interior.visible = op > .01 ? true : int0;md.saloon?.setInside(md.interior.visible);if(md.exteriorSeats)md.exteriorSeats.visible=!md.interior.visible;}}
      };
    const closeDoor = (op, S_) => {setDoor(op, S_); if (op <= 0 && !slammed) {slammed = true; slam();}};   // 关上那一下「砰」
    let t = 0;
    const camWant = new THREE.Vector3(), look = new THREE.Vector3();
    cut = dt => {
      t += dt; const S_ = drive.S;
      // 镜头：车左后方斜 45°，略高，慢慢推近
      const bx = S_.x - sd.fx * 6.5 + sd.lx * 4.5, bz = S_.z - sd.fz * 6.5 + sd.lz * 4.5;
      camWant.set(bx, S_.y + 3.2, bz); look.set(lerp(S_.x, av.position.x, .5), S_.y + 1.1, lerp(S_.z, av.position.z, .5));
      const k = Math.min(1, t / .6); cam.position.lerpVectors(from, camWant, ease(k));
      const q = new THREE.Quaternion(); {const m4 = new THREE.Matrix4().lookAt(cam.position, look, new THREE.Vector3(0, 1, 0)); q.setFromRotationMatrix(m4);} cam.quaternion.slerpQuaternions(fromQ, q, ease(k));
      // 门：铰链放在门前沿
      const legs = av.userData.legs, arms = av.userData.arms;
      if (kind === 'in') {
        if (t < T1) {         // 走到车门边
          const u = t / T1, x = lerp(st[0], sd.stand[0], u), z = lerp(st[1], sd.stand[1], u);
          av.position.set(x, yAt(x, z), z); av.rotation.y = Math.atan2(sd.stand[0] - st[0], sd.stand[1] - st[1]);
          walkActor(av,walkD*Math.min(t,dt)/T1,dt);
          setDoor(Math.max(0, (t - (T1 - .35)) / .35) * .55, S_);   // 走到最后几步先伸手拉开门
        } else if (t < T1 + T2) {   // 开门、侧身坐进去
          walkActor(av,0,dt);
          const u = (t - T1) / T2; legs[0].rotation.x = legs[1].rotation.x = -1.2 * u; arms[0].rotation.x = arms[1].rotation.x = 0;
          setDoor(.55 + .45 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2), S_);
          const x = lerp(sd.stand[0], sd.seat[0], ease(u)), z = lerp(sd.stand[1], sd.seat[1], ease(u));
          av.position.set(x, S_.y + Math.sin(u * Math.PI) * .25, z); av.rotation.y = Math.atan2(-sd.lx, -sd.lz) + u * (S_.yaw - Math.atan2(-sd.lx, -sd.lz));
          av.scale.setScalar(1 - u * .25);
          if (c.bike) av.position.y = S_.y + Math.sin(u * Math.PI) * .55 + u * .35;
        } else if (t < T1 + T2 + T3) {   // 关门、车身一沉、发动冒烟
          const u = (t - T1 - T2) / T3; av.visible = c.bike ? false : u < .25;
          if (!c.bike) closeDoor(1 - ease(Math.min(1, u * 2.2)), S_);
          const car = c.bike ? drive.bike : drive.car; car.position.y = S_.y - Math.sin(Math.min(1, u * 2) * Math.PI) * .09;
          puffStep(u, S_);
          if (u > .3 && u < .45) drive.flashLights && drive.flashLights(true); else drive.flashLights && drive.flashLights(false);
        } else {cut = null; if (!c.bike) setDoor(0, S_); av.visible = false; puffs.forEach(p => p.visible = false); done && done();}
      } else {   // 下车
        if (t < T1) {const u = t / T1; if (!c.bike) setDoor(ease(u), S_); av.visible = false;}
        else if (t < T1 + T2) {
          const u = (t - T1) / T2; av.visible = true; av.scale.setScalar(.75 + u * .25);
          const x = lerp(sd.seat[0], sd.stand[0], ease(u)), z = lerp(sd.seat[1], sd.stand[1], ease(u));
          av.position.set(x, yAt(x, z) + Math.sin(u * Math.PI) * .25, z); av.rotation.y = Math.atan2(sd.lx, sd.lz);
          legs[0].rotation.x = legs[1].rotation.x = -1.2 * (1 - u);
        } else if (t < T1 + T2 + T3) {
          const u = (t - T1 - T2) / T3; if (!c.bike) closeDoor(1 - ease(Math.min(1, u * 2)), S_);
          const x = sd.stand[0] + sd.lx * u * .9, z = sd.stand[1] + sd.lz * u * .9; av.position.set(x, yAt(x, z), z);
          walkActor(av,.9*Math.min(t-T1-T2,dt)/T3,dt);
          // 镜头最后几帧推到小人眼睛的位置，接上第一人称
          if (u > .55) {const w = (u - .55) / .45, eye = new THREE.Vector3(x, av.position.y + 1.62, z); cam.position.lerp(eye, ease(w)); }
        } else {cut = null; if (!c.bike) setDoor(0, S_); av.visible = false; done && done([sd.stand[0] + sd.lx * .9, sd.stand[1] + sd.lz * .9, Math.atan2(sd.lx, sd.lz)]);}
      }
    };
    ctx.cutscene = dt => {if (cut) cut(dt); else ctx.cutscene = null;};
  }
  function puffStep(u, S) {
    const bx = S.x - Math.sin(S.yaw) * ((cache[G.cur]?.hl || 1.7) + .2), bz = S.z - Math.cos(S.yaw) * ((cache[G.cur]?.hl || 1.7) + .2);
    puffs.forEach((p, k) => {const w = u * 1.4 - k * .12; if (w <= 0 || w > 1) {p.visible = false; return;} p.visible = true; p.position.set(bx - Math.sin(S.yaw) * w * 1.2 + (k % 2 - .5) * .3, S.y + .3 + w * .6, bz - Math.cos(S.yaw) * w * 1.2); p.scale.setScalar(.6 + w * 1.6); p.material.opacity = .7 * (1 - w);});
  }
  let pending=false, requestId=0, queued=false, showing=false, freeScan=null;
  const busy=()=>!!cut||pending;
  const current=()=>drive.vehicle==='bike'?byId('bike'):byId(drive.carModelId)||byId(G.cur);
  function presentActor(cycle=false){
    const o=ctx.wear?.look()||ctx.avatar?.get()||av.userData.look;
    TOY.setLook(av,{...o,av:1,sit:false,...(cycle?{helmet:'#f5c518',hat:null}:{})});
    av.traverse(o=>{if(o.isMesh)o.castShadow=true});
  }
  function replaceScene(step){
    ctx.clearLifeKeys?.();ctx.transferView=null;
    api.lock(true);cut=step;ctx.cutscene=step;
  }
  function release(){
    if(ctx.cutscene===cut)ctx.cutscene=null;
    ctx.clearLifeKeys?.();av.visible=false;api.lock(false);cut=null;
  }
  function board(exit){
    const cycle=drive.vehicle==='bike'||!!drive.activeModel?._rider;
    const root=drive.vehicle==='bike'?drive.bike:drive.car;
    const rider=drive.occupant;
    drive.transfer(true);
    presentActor(cycle);
    const motion=transferMotion(ctx,root,av,{
      exit,cycle,rider,model:drive.activeModel,start:api.P,cam:api.camera,
      done(stand,view){
        release();
        drive.transfer(false);
        if(exit){
          handoff(ctx,view,'walk',root,drive.activeModel);api.exitDrive(stand);
        }else{
          api.enterDrive();
          if(drive.camMode==='follow'){
            handoff(ctx,view,'drive',root,drive.activeModel);
            ctx.transferView(api.camera,0);
          }
        }
      }
    });
    replaceScene(motion);
    // 换演员在本帧完成，不能让车边的人消失一帧。
    if(!exit)motion(0);
  }
  function scan(){
    const cycle=drive.vehicle==='bike',root=cycle?drive.bike:drive.car;
    const fx=projectVehicle(ctx,root,drive.activeModel||{hl:.97,hw:.39,h:1.27});
    if(!fx)return;
    if(api.getMode()!=='walk'||ctx.cutscene){freeScan=fx;return}
    presentActor();
    const cameraShot=revealShot(ctx,api,av);
    showing=true;
    function advance(dt){
      const done=fx.step(dt);
      cameraShot(fx.progress,dt);
      if(!done)return;
      const view={p:api.camera.position.clone(),q:api.camera.quaternion.clone(),f:api.camera.fov};
      showing=false;release();
      if(queued){queued=false;enter()}
      else{handoff(ctx,view,'walk',root,drive.activeModel);api.refreshWalk()}
    }
    advance.cancel=()=>{fx.dispose(drive.parked);queued=showing=false};
    replaceScene(advance);
  }
  function pressVehicle(id){
    if(api.getMode()!=='walk')return false;
    if(busy()){
      if(showing)queued=true;
      return true;
    }
    if(ctx.cutscene||ctx.taxi?.riding||ctx.vehicleEnergy?.busy())return true;
    const c=byId(id);if(!c)return false;
    const far=!drive.parked||current()?.id!==id||Math.abs(drive.S.y-api.P.y)>2.5||
      Math.hypot(drive.S.x-api.P.x,drive.S.z-api.P.z)>9;
    if(far&&ctx.trade?.stopCar(id))return true;
    const run=()=>{
      if(api.getMode()!=='walk'||ctx.cutscene)return;
      ctx.sharedBike?.release();
      if(far&&callCar()===false)return;
      enter();
    };
    if(current()?.id===id&&G.cur===id&&(c.bike||drive.activeModel))run();
    else{
      pending=true;
      equip(id,true).then(ok=>{pending=false;if(ok)run()}).catch(err=>{
        pending=false;console.error('准备车辆',err);ctx.toast?.('车辆暂不可用','请重新选择车型');
      });
    }
    return true;
  }
  function pressMode(m){
    if(!newBoarding)return false;
    if(busy()){
      if(showing&&(m==='drive'||m==='bike'))queued=true;
      return true;
    }
    if(ctx.cutscene)return false;
    if(api.getMode()==='walk'&&(m==='drive'||m==='bike'))return pressVehicle(m==='bike'?'bike':G.cur==='bike'?'mint':G.cur);
    if(m==='walk'&&api.getMode()==='drive'&&!ctx.cityRace?.active){
      exit();return true;
    }
    return false;
  }

  // ---------------- 车库面板（C 键 / 手机 / 底栏） ----------------
  const css = document.createElement('style');
  css.textContent = `
#ggar{position:fixed;inset:0;z-index:12;display:none;align-items:center;justify-content:center;background:rgba(20,30,50,.35);backdrop-filter:blur(3px)}
#ggar .box{width:min(980px,calc(100vw - 32px));max-height:calc(100vh - 60px);overflow:auto;background:var(--card);color:var(--cink);border-radius:26px;box-shadow:0 20px 60px rgba(30,40,70,.35);padding:22px 24px;display:flex;flex-direction:column;gap:16px}
#ggar .hd{display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
#ggar .hd small{font-size:12px;font-weight:800;letter-spacing:.18em;color:var(--acc)}#ggar .hd h2{font-size:26px;margin-top:2px}
/* 油电说明和改装区不能压扁车型卡片；整张车库只由box负责竖向滚动。 */
#ggar .box{overflow-y:auto!important;overflow-x:hidden!important;margin-top:0!important;padding:20px 24px!important}
#ggar .hd{position:relative!important;inset:auto!important;flex:none;justify-content:space-between!important;gap:12px}
#ggar .hd .money{position:static!important;flex:none}#ggar .grid{flex:none}
#ggar .gar-pages{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;font-size:12px}#ggar .gar-pages button{min-width:90px}
#ggar .energy-type{min-height:0;font-weight:700}
#ggar .money{font-size:15px;font-weight:800;background:var(--chip);padding:8px 14px;border-radius:999px}
#ggar .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}
#ggar .cv{background:var(--soft);border-radius:18px;padding:10px;display:flex;flex-direction:column;gap:6px;border:2px solid transparent;cursor:pointer;transition:transform .15s,border-color .15s}
#ggar .cv:hover{transform:translateY(-2px)}#ggar .cv.cur{border-color:var(--acc)}
#ggar .cv img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:12px;background:linear-gradient(180deg,#cfe8ff,#eaf5ff)}
#ggar .nm{font-size:16px;font-weight:800}#ggar .sb{font-size:12px;color:var(--cdim);min-height:32px;line-height:1.35}
#ggar .plate-label{font-size:13px;font-weight:800;letter-spacing:.08em;color:var(--cink);margin:4px 0}\n#ggar .stat{display:grid;grid-template-columns:34px 1fr;align-items:center;gap:6px;font-size:11px;color:var(--cdim)}
#ggar .stat i{height:6px;border-radius:3px;background:var(--track);overflow:hidden;display:block}#ggar .stat i b{display:block;height:100%;background:var(--acc2);border-radius:3px}
#ggar .ft{display:flex;align-items:center;justify-content:space-between;margin-top:2px}
#ggar .pr{font-size:15px;font-weight:900;color:var(--acc)}
#ggar button.b{font:inherit;font-size:13px;font-weight:800;border:0;border-radius:12px;height:34px;padding:0 14px;cursor:pointer;background:var(--acc);color:#fff}
#ggar button.b.g{background:var(--chip);color:var(--cink)}#ggar button.b:disabled{opacity:.5;cursor:default}
#ggar .msg{font-size:13px;font-weight:700;min-height:18px;color:var(--acc2)}
#ggar .tip{font-size:12px;color:var(--cdim)}
#vprompt{position:fixed;left:50%;top:64%;transform:translateX(-50%);z-index:7;display:none;align-items:center;gap:10px;padding:9px 16px 9px 10px;border-radius:999px;background:var(--card);color:var(--cink);font-weight:800;font-size:14px;box-shadow:0 8px 24px rgba(30,40,70,.25)}
#vprompt kbd{width:28px;height:28px;border-radius:50%;background:var(--acc);color:#fff;display:flex;align-items:center;justify-content:center;font-family:inherit;font-weight:900}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'ggar'; box.innerHTML = '<div class="box"></div>'; document.body.appendChild(box);
  const vp = document.createElement('div'); vp.id = 'vprompt'; vp.innerHTML = '<kbd>F</kbd><span></span>'; document.body.appendChild(vp);
  // 缩略图：单独一个小渲染器，每个车型拍一张
  const thumbs = {};
  let tr = null;
  async function thumb(id) {
    if (thumbs[id]) return thumbs[id];
    const c = byId(id);
    if (!tr) {tr = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true}); tr.setSize(320, 200); tr.outputColorSpace = THREE.SRGBColorSpace;}
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#b8c8a2', 1.6)); const dl = new THREE.DirectionalLight('#fff4e0', 2.2); dl.position.set(3, 5, 4); sc.add(dl);
    let obj;
    if (c.bike) {obj = TOY.scooter().group;} else {const m = await model(id); obj = m.group.clone(true);}
    sc.add(obj);
    const b = new THREE.Box3().setFromObject(obj), cen = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() * .62;
    const cam = new THREE.PerspectiveCamera(34, 320 / 200, .1, 100); cam.position.set(cen.x + r * 1.15, cen.y + r * .62, cen.z + r * 1.3); cam.lookAt(cen);
    tr.render(sc, cam); thumbs[id] = tr.domElement.toDataURL('image/png'); return thumbs[id];
  }
  const bar = (v, mx) => `<i><b style="width:${Math.round(Math.min(1, v / mx) * 100)}%"></b></i>`;
  const cabin=cabinViewer(model,byId,()=>tr);
  let gOpen = false, msg = '';
  async function render(center = false) {
    const previousScroll=box.querySelector('.grid')?.scrollLeft||0;
    const el = box.querySelector('.box');
    const sky = ctx.skyGarage?.inside();
    const fleet = sky ? CAT.filter(c => G.owned.includes(c.id) && !c.bike && !c.moto && !c.st?.moto) : CAT;
    const card = c => {
      const own = G.owned.includes(c.id), cur = (sky ? ctx.skyGarage.selected : G.cur) === c.id, st = ctx.carmodUI?.stats(c.id)||c.st;
      const btn = cur ? `<button class="b g" disabled>使用中</button>` : own ? `<button class="b" data-use="${c.id}">选用</button>` : c.price < 0 ? `<button class="b g" disabled>${c.unlock === 'main' ? '主线解锁' : '未解锁'}</button>` : `<button class="b" data-buy="${c.id}">买下</button>`;
      return `<div class="cv ${cur ? 'cur' : ''}" data-id="${c.id}" data-plate="${plates.player(c.id)}"><div style="position:relative"><img data-th="${c.id}" alt="">${c.bike||c.moto||c.st?.moto?'':`<button data-inspect="${c.id}" style="position:absolute;right:3px;bottom:0;padding:4px 10px;border:1px solid #fff9;border-radius:20px;background:#213955e8;color:white;font:700 12px Microsoft YaHei;cursor:pointer">看内饰</button>`}</div><div class="nm">${c.n}</div><div class="sb">${c.sub}</div><div class="sb energy-type">${energyProfile(c).type === 'electric' ? '纯电 · 充电' : '燃油 · 加油'} · ${energyProfile(c).capacity}${energyProfile(c).unit}</div><div class="plate-label">${plates.player(c.id)}</div>
${c.bike ? '<div class="stat"><span>速度</span>' + bar(8.6, 40) + '</div><div class="stat"><span>灵活</span>' + bar(1.4, 1.4) + '</div>' : `<div class="stat"><span>速度</span>${bar(st.MAX, 40)}</div><div class="stat"><span>加速</span>${bar(st.ACC, 13)}</div><div class="stat"><span>操控</span>${bar(st.steer, 1.2)}</div>`}
<div class="ft"><span class="pr">${own ? '已拥有' : c.price < 0 ? '—' : '¥' + c.price}</span>${btn}</div></div>`;
    };
    el.innerHTML = `<div class="hd"><div><small>${sky ? '帝景苑 · 空中车库' : '车库'}</small><h2>选一辆车</h2></div>${!sky?'<div style="display:flex;gap:10px"><button class="b" data-tune="1">配件商城 · 试装</button>'+(ctx.cityRace?'<button class="b" data-race="1">城市赛车</button>':'')+'</div>':''}<span class="money">钱包 ¥${W.money}</span></div>
<div class="gar-pages"><button class="b" data-page="-1">‹ 上一组</button><span>共 ${fleet.length} 款 · 横向选车</span><button class="b" data-page="1">下一组 ›</button></div><div class="grid">${fleet.map(card).join('')}</div>${!sky && ctx.carmodUI ? ctx.carmodUI.html(G.cur) : ''}<div class="msg">${msg}</div><div class="tip">${sky ? '选择已拥有的汽车到展台，按 F 乘汽车梯下楼，按 P 回住宅。' : '选好以后：步行时车会停到你身边的路上，走过去按 F 上车；开车时按 F 下车。'}C 打开 / 关闭车库 · Esc 关闭</div>`;
    requestAnimationFrame(() => {const list = el.querySelector('.grid'), cur = list?.querySelector('.cv.cur'); if (list) list.scrollLeft = center && cur ? Math.max(0, cur.offsetLeft - list.offsetLeft - list.clientWidth / 2 + cur.clientWidth / 2) : previousScroll;});
    for (const im of el.querySelectorAll('img[data-th]')) thumb(im.dataset.th).then(u => {im.src = u;}).catch(() => {});
  }
  box.addEventListener('click', async e => {
    if (e.target === box) {toggle(false); return;}
    const b = e.target.closest('button'); if (!b) return;
    if(b.dataset.inspect){cabin.open(b.dataset.inspect);return;}
    if(b.dataset.tune){ctx.carmodUI?.open(G.cur);return;}
    if(b.dataset.race){ctx.cityRace?.open();return;}
    if (b.dataset.page) {const list = box.querySelector('.grid'); list.scrollBy({left: Number(b.dataset.page) * list.clientWidth * .85, behavior: 'smooth'}); return;}
    if (b.dataset.cm && ctx.carmodUI) {msg = await ctx.carmodUI.click(b.dataset.cm, G.cur) || ''; render(); return;}   // 玩法设计 12-05：改装件（mycar.js）
    if (b.dataset.buy) {const r = buy(b.dataset.buy), c = byId(b.dataset.buy); msg = r === 'ok' ? `买下了 ${c.n}！点「选用」开走` : r === 'money' ? `钱不够：${c.n} 要 ¥${c.price}，钱包 ¥${W.money}。开网约车、送外卖、做任务能挣钱` : ''; render();}
    if (b.dataset.use) {await use(b.dataset.use); msg = ''; toggle(false);}
  });
  function toggle(v) {if(busy()&&!gOpen)return; if ((v === undefined ? !gOpen : v) && ctx.vehicleEnergy?.busy()) return; gOpen = v === undefined ? !gOpen : v; if(!gOpen)cabin.close(); box.style.display = gOpen ? 'flex' : 'none'; if (gOpen) {try {document.exitPointerLock && document.exitPointerLock();} catch (e) {} render(true);}}

  // 选用：开车中就原地换（冒一团烟）；步行就把车叫到身边的路上
  async function use(id) {
    if (ctx.skyGarage?.inside()) return ctx.skyGarage.select(id);
    const mode = api.getMode();
    if (ctx.trade?.stopCar(id)) return;   // 交易行：车上有货不能换车、叫车
    if (mode === 'drive') {await equip(id); puffAll(); return;}
    if(!await equip(id,true))return;
    if(callCar()===false)return;ctx.toast && ctx.toast(byId(id).n + (showing?' · 正在投影':' 到了'), '车停在旁边的路上 · 按 F 上车');
  }
  function puffAll() {const S = drive.S; let u = 0; const id = setInterval(() => {u += .06; puffStep(u, S); if (u > 1.2) {clearInterval(id); puffs.forEach(p => p.visible = false);}}, 30);}
  // 车停到人旁边最近的车道上
  function callCar() {
    if (ctx.trade?.stopCar(null)) return false;
    if(newBoarding&&busy())return false;
    freeScan?.dispose();freeScan=null;
    const P = api.P; drive.placeOnRoad(P.x, P.z,P.y,newBoarding);
    if (Math.hypot(drive.S.x - P.x, drive.S.z - P.z) > 60) drive.placeOnRoad(P.x + 1, P.z + 1,P.y,newBoarding);
    drive.park(true);
    if(newBoarding)scan();
  }
  // ---------------- 上车 / 下车 ----------------
  function nearCar() {const P = api.P, S = drive.S; return drive.parked && Math.abs(S.y-P.y)<2.5 && Math.hypot(S.x - P.x, S.z - P.z) < 4.2;}
  function enter() {
    if(showing){queued=true;return}
    if (busy()) return;
    if(newBoarding){if(drive.parked&&api.getMode()==='walk'&&!ctx.cutscene)board(false);return}
    api.lock(true);
    animate('in', () => {api.lock(false); api.enterDrive();});
  }
  function exit() {
    if (busy()) return;
    const S = drive.S; if (Math.abs(S.v) > 1.2) {ctx.toast && ctx.toast('先停车', '车速降到 0 再下车'); return;}
    const R = api.ride && api.ride.R; if (R && (R.st === 'trip' || (R.st === 'pickup' && R.boarded))) {ctx.toast && ctx.toast('车上有乘客', '先把乘客送到再下车'); return;}
    S.v = 0;
    parkFee(S);
    if(newBoarding){board(true);return}
    api.lock(true);
    animate('out', p => {api.lock(false); api.exitDrive(p);});
  }
  // 地库停车费（玩法设计 12-03，总策划拍板 A）：开车到世茂商场 / 双子塔一带（双子塔中心 180 米内）下车，收 ¥10；背包里有「停车 2 小时」券就用券抵；钱不够保安也放行
  function parkFee(S) {
    // 地编 12-23：按区域列表收（ctx.parkZones：{x, z, r, n, fee}，四座新商场由 mall_park.js 加），双子塔照旧
    const T = ctx.W && ctx.W.towers, Z = (T ? [{x: T.x, z: T.z, r: 180, n: '世茂地库', fee: 10}] : []).concat(ctx.parkZones || []);
    const q = Z.find(q => Math.hypot(S.x - q.x, S.z - q.z) <= q.r); if (!q || byId(G.cur).bike) return;
    const g = ctx.game, CPN = '停车 2 小时';
    if (g && g.countItem && g.countItem(CPN) > 0 && g.useItem(CPN)) {ctx.toast && ctx.toast(`${q.n} · 用了一张停车券`, `「停车 2 小时」抵掉 ¥${q.fee} 停车费 · 还剩 ${g.countItem(CPN)} 张`); return;}
    if (W && W.spend(q.fee, `${q.n} · 停车费`)) ctx.toast && ctx.toast(`${q.n} · 停车费 ¥${q.fee}`, '商场大转盘转到「停车 2 小时」券可以抵');
    else ctx.toast && ctx.toast('停车费 ¥10 付不起', '保安挥挥手让你先停着');
  }
  // 3 键：步行时叫车 + 走过去上车；俯瞰时直接上车（老办法）
  function pressDrive() {
    if(newBoarding)return pressMode('drive');
    const mode = api.getMode();
    if (mode === 'walk') {
      const far = !drive.parked || Math.hypot(drive.S.x - api.P.x, drive.S.z - api.P.z) > 22;
      if ((far || byId(G.cur).bike) && ctx.trade?.stopCar(byId(G.cur).bike ? 'mint' : G.cur)) return true;   // 交易行
      if (byId(G.cur).bike) equip('mint', true);
      if (far) callCar();
      enter(); return true;
    }
    return false;
  }
  addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;   // 玩法设计 12-06：在输入框里打字（地图搜索、改店名）别开车库
    if (ctx.taxi?.riding||ctx.taxi?.visible||ctx.skyLifts?.busy||ctx.cityRace?.active||ctx.carmodUI?.visible||ctx.sports?.match||ctx.sports?.court||ctx.parks?.game) return;
    if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) {toggle(); return;}
    if (e.code === 'Escape' && gOpen) {toggle(false); return;}
    if(showing && e.code==='KeyF'&&!e.repeat){queued=true;e.stopImmediatePropagation();return}
    if (gOpen || busy() || (newBoarding&&ctx.cutscene)) return;
    if (e.code === 'KeyF') {
      const mode = api.getMode();
      if (mode === 'walk' && nearCar() && !(ctx.fTake || []).some(f => {try {return f();} catch (er) {return false;}})) {enter(); e.stopImmediatePropagation();}   // ctx.fTake：别的互动（栈桥口买票……）说这一下 F 归它，就不上车（玩法设计 12-05）
      else if (mode === 'drive' && Math.abs(drive.S.v) < 1.2 && !(ctx.fTake || []).some(f => {try {return f();} catch (er) {return false;}})) {/* 地编 12-23：地库口「停进地库」也用 F */const R = api.ride && api.ride.R; if (!(R && (R.canF || R.hailF))) {exit(); e.stopImmediatePropagation();}}
    }
  }, true);
  // 提示：走到自己车旁边
  let sirenT = 0;
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    if(newBoarding&&cut&&ctx.cutscene!==cut){
      cut.cancel?.();drive.transfer(false);release();
    }
    if(freeScan&&freeScan.step(dt))freeScan=null;
    const mode = api.getMode(), show = mode === 'walk' && !busy() && nearCar();
    vp.style.display = show ? 'flex' : 'none'; if (show) vp.querySelector('span').textContent = '上车 · ' + current().n;
    const m = cache[G.cur]; if (m && m.siren && (drive.S.on || drive.parked)) {sirenT += dt; const a = Math.floor(sirenT * 4) % 2; m.siren[0].emissiveIntensity = a ? 2.5 : 0; m.siren[1].emissiveIntensity = a ? 0 : 2.5;}
  });
  equip(G.cur, true);
  cityRace(ctx,api);
  function hasPassenger() {
    const r = api.ride?.R;
    return !!r && (r.st === 'trip' || (r.st === 'pickup' && r.boarded));
  }
  function arriveByLift(stand,theta) {
    api.exitDrive([...stand,theta]);
    drive.stop(false);
  }
  function departByLift(road,stand) {
    drive.placeOnRoad(...stand);
    const S = drive.S;
    if (road) {
      // 出梯落在车道上，尽量避开路边栏杆、街具和其他车辆。
      for (const d of [0,7,-7,14,-14]) {
        const x = road.x + d*Math.sin(road.yaw), z = road.z + d*Math.cos(road.yaw), y = ctx.ground(x,z);
        if (y>.45 && !drive.hit(x,z,road.yaw,y,{hl:3,hw:1.25})) {
          Object.assign(S,{x,z,y,yaw:road.yaw});
          break;
        }
      }
    }
    Object.assign(S,{pitch:0,roll:0,vy:0,steer:0,v:0});
    api.enterDrive();
  }
  return {refresh:()=>{if(gOpen)render()},hasPassenger, parkFee, arriveByLift, departByLift, CAT, G, byId, equip, buy, unlock, toggle, use, callCar, enter, exit, pressDrive, pressMode, busy, model, get open() {return gOpen;}};
}
