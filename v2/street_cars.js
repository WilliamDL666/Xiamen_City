import {illustrated,shadowMaterial,coachFinish} from './vehicle_ink.js?v=1012';
import {streetFinish,streetPart} from './vehicle_finish.js?v=1012';
// ---------- 街上车流：汽车第二批模型（生图建模，2026-11-30）----------
// assets/cars/<key>.glb（近处，3k–6k 面）+ <key>_lo.glb（远处，1k–2k 面）→ 每款每档合成一个几何体（顶点色 + aLit 车灯标记），一个 InstancedMesh
//   所有车共用一个材质：顶点色 + 夜里车灯 / 尾灯 / 路牌屏自己亮（aLit，跟着昼夜调），所以每款每档只有 1 次绘制；公交 / BRT 的车窗另一个半透明网格（看得见里面的座椅）
// street.js 里车怎么走（车道、跟车、换道）不变，只是：spawn 时用 pick(车道) 挑车型、画车时 put(car)、每帧最后 flush()
// 另外自己管：BRT 快速公交（只跑 data/brt.json 的 BRT 高架专用道，双向靠右）、共享单车（停在公交站旁、地铁口，镜头附近才摆）
// 观光电瓶车只在环岛路、厦大一带的车道上出现（离开那一带就收掉）
import {makeSharedBike} from './shared_bike.js?v=1012';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {MORE_CARS} from './vehicle_catalog.js?v=1012';
import {makeNewCar} from './vehicle_models.js?v=1012';
import {ensureVehiclePlates} from './vehicle_plates.js?v=1012';

export function makeStreetCars(ctx, {ST, ground}) {
  const {THREE, GL, scene} = ctx;const plates=ensureVehiclePlates(ctx);
  const VER = '?v=1012';
  // 车型：w = 车道上出现的权重；len = 车长（跟车、碰撞用）；hiOnly：只有一档；hiFile：近处那档另用一个文件（出租车：第一批玩家车 1.25 万面带内饰，街上用减面的 car_taxi_st 4k / car_taxi_lo 1.5k，tools/v2/bld/cars/taxi_lo.py）
  const K = {
    car_ev_ride: {w: 20, len: 4.4, hiFile: 'car_ev_ride_st'}, car_hatch: {w: 13, len: 4.0, hiFile: 'car_hatch_st'}, car_mpv: {w: 8, len: 5.1, hiFile: 'car_mpv_st'},   // 生图建模 12-13：精修车街上用减面的 _st（近）/ _lo（远）
    car_taxi: {w: 12, len: 4.6, hiFile: 'car_taxi_st'},
    truck_light: {w: 6, len: 5.0, hiFile: 'truck_light_st'}, bus_city: {w: new URLSearchParams(location.search).has('oldbus')?5:0, len: 12, glass: true}, ebike_city: {w: 12, len: 1.65}, trike_express: {w: 5, len: 3.1},
    cart_sightseeing: {w: 0, len: 5.0}, bus_brt: {w: 0, len: 18, glass: true, n: 14}, bike_share: {w: 0, len: 1.72, n: 260},
    // 汽车第三批（二）特种车：数量少一点；救护车、消防车警灯红蓝交替闪（材质 c_siren_r / c_siren_b → aLit 2 / 3）
    car_ambulance: {w: 1.2, len: 5.5, n: 8}, truck_fire: {w: .8, len: 9.0, n: 6}, truck_sanitation: {w: 1.2, len: 6.0, n: 8}, truck_sprinkler: {w: .8, len: 8.0, n: 6},
    truck_mixer: {w: 1.2, len: 9.0, n: 8}, truck_box: {w: 2.2, len: 7.0, n: 12}, bus_tour: {w: 1.5, len: 12, n: 8}, bus_school: {w: 1.0, len: 9.0, n: 6},
  };
  for (const c of MORE_CARS.filter(c => c.body)) K[c.glb] = {w: c.id === 'lambo' ? .25 : c.id === 'wedge' ? .6 : 3, len: c.len, native: c, n: 12};
  const NEAR = 60;                                   // 近处 / 远处分界（米）；生图建模 2026-11-30 降面数：90 → 60（近处那档投影，远处不投影）
  const uLit = {value: .25}, uSirR = {value: 0}, uSirB = {value: 0};
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .55, metalness: 0}); mat.userData.noToy = true;
  // 搅拌车罐子转（生图建模 12-13）：c_drum* 材质的顶点 aLit = 4，绕罐轴转；罐轴是 c5_special.py mixer 的 p0 → p1（换成 glTF 坐标）
  const uDrum = {value: 0}, DRUM_GLSL = 'const vec3 DRUM_O = vec3(0.0, 2.0, 2.05); const vec3 DRUM_D = vec3(0.0, 0.1363, -0.9907);\nvec3 drumRot(vec3 p, bool pos) {vec3 q = pos ? p - DRUM_O : p; float c = cos(uDrum), s = sin(uDrum); q = q * c + cross(DRUM_D, q) * s + DRUM_D * dot(DRUM_D, q) * (1.0 - c); return pos ? q + DRUM_O : q;}';
  mat.onBeforeCompile = s => {s.uniforms.uLit = uLit; s.uniforms.uSirR = uSirR; s.uniforms.uSirB = uSirB;
    s.uniforms.uDrum = uDrum; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;\nuniform float uDrum;\n' + DRUM_GLSL).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nif (aLit > 3.5) objectNormal = drumRot(objectNormal, false);').replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aLit > 3.5) transformed = drumRot(transformed, true);').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;\nuniform float uLit, uSirR, uSirB;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * (vLit > 3.5 ? 0.0 : vLit < 1.5 ? vLit * uLit : vLit < 2.5 ? uSirR : uSirB);');};   // aLit：1 车灯、2 红警灯、3 蓝警灯
  mat.customProgramCacheKey = () => 'streetcars';
  streetFinish(mat);
  const glassMat = new THREE.MeshStandardMaterial({color: '#3a4a56', roughness: .12, metalness: .1, transparent: true, opacity: .5, depthWrite: false}); glassMat.userData.noToy = true;
  const trafficShade=illustrated?new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),shadowMaterial(THREE),84):null;
  const shadeSize=new THREE.Vector3(),shadowFrame=new THREE.Matrix4();
  if(trafficShade){
    trafficShade.count=0;trafficShade.frustumCulled=false;trafficShade.renderOrder=-1;scene.add(trafficShade);
    coachFinish(glassMat,3,ctx.U.uNight);
  }
  let delta=1/60;
  let night = 0; (ctx.onTod = ctx.onTod || []).push(t => {night = t.night || 0; uLit.value = .2 + night * 3.4;});

  // glb → {g: 不透明（顶点色 + aLit）, glass: 半透明车窗（只有 glass: true 的车型单独拿出来）}
  function bake(sc, keepGlass, bike = false) {
    sc.updateMatrixWorld(true);
    const opq = [], gls = [];
    sc.traverse(o => {
      if (!o.isMesh || o.userData.playerOnlyBadge) return;
      for (let p = o; p; p = p.parent) if (/^(interior|steer|eye)/.test(p.name)) return;     // 第一批的车：内饰、方向盘不要
      const m = o.material;if(!bike && /^i_/.test(m.name))return;
      if (bike && m.name === 'c_body') m.color.set('#20b4ff');
      const glass = !!m.userData.glass;
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      if (g.index) g = g.toNonIndexed();
      if (glass && keepGlass) {gls.push(g); return;}
      const n = g.attributes.position.count, ca = new Float32Array(n * 3), la = new Float32Array(n);
      const c = glass ? new THREE.Color('#2c3944') : m.color, l = bike && m.name === 'c_body' ? .085 : m.name === 'c_siren_r' ? 2 : m.name === 'c_siren_b' ? 3 : /^c_drum/.test(m.name) ? 4 : !bike&&streetPart(m) ? streetPart(m) : m.userData.lit ? 1 : 0;
      for (let i = 0; i < n; i++) {ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; la[i] = l;}
      g.setAttribute('color', new THREE.BufferAttribute(ca, 3)); g.setAttribute('aLit', new THREE.BufferAttribute(la, 1));
      opq.push(g);
    });
    return {g: opq.length ? mergeGeometries(opq) : null, glass: gls.length ? mergeGeometries(gls) : null};
  }
  const T = {};                                     // key → {hi, lo, ghi, glo（InstancedMesh）, c: 本帧计数}
  const inst = (geo, m, n) => {const im = new THREE.InstancedMesh(geo, m, n); im.count = 0; im.visible = false; im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; if (m === glassMat) {im.castShadow = false; im.renderOrder = 2;} scene.add(im); return im;};
  const OLDCARS = /[?&]oldcars\b/.test(location.search);
  const OLD_HI = {car_ev_ride: 'car_ev_ride', car_hatch: 'car_hatch', car_mpv: 'car_mpv', car_taxi: 'car_taxi_st', truck_light: 'truck_light', car_ambulance: 'car_ambulance', truck_box: 'truck_box',
    truck_fire: 'truck_fire', truck_mixer: 'truck_mixer', truck_sanitation: 'truck_sanitation', truck_sprinkler: 'truck_sprinkler', bus_tour: 'bus_tour', bus_school: 'bus_school', bus_city: 'bus_city', bus_brt: 'bus_brt',
    ebike_city: 'ebike_city', trike_express: 'trike_express', cart_sightseeing: 'cart_sightseeing', bike_share: 'bike_share'};
  const BIKE_SPOTS = [];
  const hire = ctx.sharedBike = makeSharedBike(ctx, BIKE_SPOTS);
  const load = async key => {
    const k = K[key], n = k.n || 40;
    const old = OLDCARS && key in OLD_HI, dir = old ? 'old/' : '';   // ?oldcars：精修过的街车换回精修前的旧模型（assets/cars/old/，近处那档用当时的文件名）
    const model = k.native ? makeNewCar(THREE, k.native).group : (await GL.loadAsync(`../assets/cars/${dir}${old ? OLD_HI[key] : k.hiFile || key}.glb${VER}`)).scene;
    const bike = key === 'bike_share';
    const hi = bake(model, k.glass, bike);
    if (bike) hire.install(model);
    const lo = k.hiOnly ? hi : bake(k.native ? makeNewCar(THREE, k.native, true).group : (await GL.loadAsync(`../assets/cars/${dir}${key}_lo.glb${VER}`)).scene, false, bike);
    if(illustrated)for(const geo of new Set([hi.g,lo.g])){
      geo.setAttribute('aDrive',new THREE.InstancedBufferAttribute(new Float32Array(n*4),4));
    }
    T[key] = {hi: inst(hi.g, mat, n), lo: k.hiOnly ? null : inst(lo.g, mat, n), ghi: hi.glass ? inst(hi.glass, glassMat, n) : null, c: [0, 0], n, geoLo: lo.g, geoHi: hi.g};
    if(key!=='bike_share')plates.registerType(key,hi.g,k.native||{});
    if (T[key].lo) T[key].lo.castShadow = false;                 // 性能：远处那档不投影子（90 米外看不出来，省阴影那一遍的绘制）
    if (key === 'bike_share') T[key].hi.castShadow = false;
  };
  const api = ctx.streetCars = {ok: false, K, CLEN: {}};
  for (const [k, v] of Object.entries(K)) api.CLEN[k] = v.len;
  const ready = Promise.all(Object.keys(K).map(k => load(k).catch(e => console.warn('街车模型没读到', k, e)))).then(() => {api.ok = Object.keys(T).length > 0; initBikes();});
  api.ready = ready;

  // ---------- 车道车流：挑车型 ----------
  // 观光车：环岛路、厦大一带（这些地名点 400 米内的车道）；地名点优先用游戏里的 spots，找不到就用经纬度换算的几个点
  const ZONE = [];
  {const LAT0 = 24.443, LON0 = 118.09, KX = Math.cos(LAT0 * Math.PI / 180) * 111320, KY = 110574, P = (lon, lat) => [(lon - LON0) * KX, -(lat - LAT0) * KY];
    for (const [lon, lat] of [[118.0975, 24.4365], [118.1058, 24.4335], [118.1155, 24.4318], [118.1265, 24.4313], [118.1405, 24.4352], [118.1525, 24.4385], [118.1655, 24.4425], [118.1785, 24.4495]]) ZONE.push(P(lon, lat));
    for (const s of ctx.spots || []) if (/厦门大学|厦大|胡里山|曾厝垵|环岛路|白城|黄厝|椰风寨|书法广场|演武/.test((s.name || '') + (s.sub || ''))) ZONE.push([s.x, s.z]);}
  const zoneCache = new Map();
  api.inZone = l => {if (zoneCache.has(l)) return zoneCache.get(l); const p = l.p[l.p.length >> 1]; const z = ZONE.some(([x, zz]) => Math.hypot(p[0] - x, p[1] - zz) < 400); zoneCache.set(l, z); return z;};
  const WSUM = Object.values(K).reduce((a, k) => a + k.w, 0);
  api.pick = l => {
    if (api.inZone(l) && Math.random() < .15 && T.cart_sightseeing) return 'cart_sightseeing';
    let r = Math.random() * WSUM;
    for (const [k, v] of Object.entries(K)) {if ((r -= v.w) < 0) return T[k] ? k : null;}
    return null;
  };
  api.keep = (c, nl) => c.t !== 'cart_sightseeing' || api.inZone(nl);          // 观光车开出那一带就收掉
  api.has = t => !!T[t];

  // ---------- 画 ----------
  const mm = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  function put(key, x, y, z, yaw, pitch = 0, owner) {
    const t = T[key]; if (!t) return;
    const cam=ctx.camera.position,range=NEAR+(owner&&!ctx.streetRhythm?.old?(owner.inFocus?9:-3):0);
    const near=!t.lo||Math.hypot(x-cam.x,z-cam.z)<range;
    if(owner)owner.inFocus=near;
    const im = near ? t.hi : t.lo, k = near ? 0 : 1; if (t.c[k] >= t.n) return;
    mm.compose(pv.set(x, y, z), q4.setFromEuler(e3.set(-pitch, yaw, 0)), one);
    if(illustrated){
      let pulse=0,brake=0,hue=0;
      if(owner){
        // 用车辆实际减速和偏航计算，远近模型切换时保留同一份灯态和色差。
        const speed=owner.v||0,dy=yaw-(owner.lampAngle??yaw);
        owner.lampAngle=yaw;
        owner.coast=(owner.lastSpeed??speed)-speed>delta*.93?.29:Math.max(0,(owner.coast||0)-delta);
        owner.lastSpeed=speed;brake=owner.coast||speed<.1?1:0;
        if(Math.abs(Math.sin(dy))>.31*delta && speed>1){owner.blinkDir=Math.sign(Math.sin(dy));owner.blinkTime=.62;}
        owner.blinkTime=Math.max(0,(owner.blinkTime||0)-delta);
        if(owner.hue===undefined)owner.hue=Math.sin(x+z);
        hue=owner.hue;
        const phase=(performance.now()*.00151+hue+1)%1;
        if(owner.blinkTime>0&&phase<.66)pulse=owner.blinkDir*Math.min(1,3*phase);
      }
      im.geometry.attributes.aDrive.setXYZW(t.c[k],brake,pulse,hue,+key.startsWith('bus_'));
      if(near&&key!=='bike_share'&&trafficShade.count<84){
        const len=K[key].len,width=len<3.3?.84:len>5.4?2.48:1.85;
        shadowFrame.copy(mm).scale(shadeSize.set(width*1.44,1,len*1.25));
        shadowFrame.elements[13]+=.042;
        trafficShade.setMatrixAt(trafficShade.count++,shadowFrame);
      }
    }
    im.setMatrixAt(t.c[k], mm); if (near && t.ghi) t.ghi.setMatrixAt(t.c[k], mm); t.c[k]++;return true;
  }
  api.put = (c, x, y, z) => {if(put(c.t,x,y,z,c.yaw,0,c))plates.putNPC(c,x,y,z,c.yaw);};
  api.begin = () => {if(trafficShade)trafficShade.count=0;plates.beginNPC();for (const t of Object.values(T)) t.c[0] = t.c[1] = 0;};
  // 地编 12-18（总策划：车流 flush 拆小）：每款车的实例缓冲按上限开，以前每帧整块重传；现在只传这一帧用到的前 n 个。?oldflush 退回
  const OLDFLUSH = /[?&]oldflush\b/.test(location.search);
  api.flush = (dt, f) => {
    delta=Math.min(.1,Math.max(.002,dt||.016));
    brtUpdate(dt, f); bikesUpdate(f);for(const c of ctx.traffic?.cars||[])if(!api.has(c.t)&&!ctx.cityRace?.closed(c.x,c.z))plates.putNPC(c,c.x,ground(c.x,c.z),c.z,c.yaw);plates.flushNPC();
    if(trafficShade){trafficShade.visible=trafficShade.count>0;if(trafficShade.count)trafficShade.instanceMatrix.needsUpdate=true;}
    uDrum.value = performance.now() * .0016 % (Math.PI * 2);      // 搅拌罐约 4 秒一圈
    {const ph = Math.floor(performance.now() / 160) % 4, on = .5 + night * 3; uSirR.value = ph < 2 ? on : .08; uSirB.value = ph < 2 ? .08 : on;}   // 警灯：红蓝交替闪（夜里更亮）
    for (const t of Object.values(T)) {
      for (const [im, n] of [[t.hi, t.c[0]], [t.lo, t.c[1]], [t.ghi, t.c[0]]]) {if (!im) continue; im.count = n; im.visible = n > 0; if (n) {const M = im.instanceMatrix, A = im.geometry.attributes.aDrive; if (!OLDFLUSH) {M.clearUpdateRanges(); M.addUpdateRange(0, n * 16); if (A) {A.clearUpdateRanges(); A.addUpdateRange(0, n * 4);}} M.needsUpdate = true; if (A) A.needsUpdate = true;}}
    }
  };
  // 路边停的车（street.js parked）：用远处那档（每块合成一个网格，面数省一点）
  const PK = ['car_ev_ride', 'car_hatch', 'car_mpv', 'car_ev_ride', 'car_hatch'];
  api.parkedGeo = h => {const k = PK[Math.floor(h * PK.length) % PK.length]; return T[k] ? T[k].geoLo : null;};
  api.mat = mat;

  // ---------- BRT 快速公交：只跑 BRT 高架专用道 ----------
  let BR = null; const buses = [];
  fetch('data/brt.json' + VER).then(r => r.json()).then(d => {
    BR = d.routes.map(r => {const L = [0]; for (let k = 1; k < r.p.length; k++) L.push(L[k - 1] + Math.hypot(r.p[k][0] - r.p[k - 1][0], r.p[k][1] - r.p[k - 1][1])); return {p: r.p, L, len: L[L.length - 1]};});
    // 长线每 900 米一辆、两个方向错开；短的联络线不放
    for (const r of BR) if (r.len > 1500) for (let s = 200; s < r.len - 100; s += 900) for (const dir of [1, -1]) buses.push({r, s: dir > 0 ? s : r.len - s, dir, v: rr(10, 13), wait: 0});
  }).catch(e => console.warn('BRT 线路没读到', e));
  function rr(a, b) {return a + Math.random() * (b - a);}
  function at(r, s) {let lo = 0, hi = r.L.length - 1; while (lo < hi) {const m = (lo + hi + 1) >> 1; if (r.L[m] <= s) lo = m; else hi = m - 1;} const k = Math.min(lo, r.p.length - 2), a = r.p[k], b = r.p[k + 1], t = (s - r.L[k]) / ((r.L[k + 1] - r.L[k]) || 1);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, b[0] - a[0], b[1] - a[1], b[2] - a[2]];}
  function brtUpdate(dt, f) {
    if (!BR || !T.bus_brt || ctx.cityBus?.active) return;
    if (!BR.fixY && ctx.deckYAt) {BR.fixY = true; for (const r of BR) for (const q of r.p) q[2] = ctx.deckYAt(q[0], q[1], q[2]);}   // 地编 v=540：BRT 高架高度在 landmarks.js 里重新求过（顺地形、过路拱起），线路高度按它对回来
    const cam = ctx.camera.position;
    for (const b of buses) {
      b.s += b.dir * b.v * Math.min(dt, .1);
      if (b.s > b.r.len - 12 || b.s < 12) {b.dir = -b.dir; b.s = Math.max(12, Math.min(b.r.len - 12, b.s));}   // 到头掉头（换到对面车道）
      // 车身中点前后各取一点：车长 18 米，按两点连线定朝向和坡度，跟着高架弯
      const [x1, z1, y1] = at(b.r, Math.max(0, Math.min(b.r.len, b.s + b.dir * 7))), [x0, z0, y0] = at(b.r, Math.max(0, Math.min(b.r.len, b.s - b.dir * 7)));
      const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, side = ctx.brtOffset?.((x0+x1)/2,(z0+z1)/2)??1.3, x = (x0 + x1) / 2 - dz / L * side, z = (z0 + z1) / 2 + dx / L * side;   // 靠右行驶（行进方向 (dx, dz) 的右手 = (−dz, dx)，x 东 z 南）
      if (Math.abs(x - cam.x) > 800 || Math.abs(z - cam.z) > 800) continue;
      const yaw=Math.atan2(dx,dz),y=(y0+y1)/2+.02;if(put('bus_brt',x,y,z,yaw,Math.atan2(y1-y0,L)))plates.putNPC(b,x,y,z,yaw,'bus_brt',Math.atan2(y1-y0,L));
    }
  }
  api.brtBuses = buses;

  // ---------- 共享单车：公交站旁、地铁口，一排排停着（镜头 160 米内才摆）----------
  function initBikes() {
    const h = (x, z) => {const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s);};
    for (const [x, z, a] of ST.bus || []) {
      const r = a + Math.PI, cx = Math.cos(r), sx = Math.sin(r), n = 3 + Math.floor(h(x, z) * 5);       // 雨棚本地 x 轴 = (cos r, −sin r)，本地 z 轴 = (sin r, cos r)，开口朝本地 +z
      for (let i = 0; i < n; i++) {const u = 4.4 + i * .82, w = -.25; BIKE_SPOTS.push([x + u * cx + w * sx, z - u * sx + w * cx, r + (h(i, x) - .5) * .05]);}
    }
    for (const st of (ctx.metro && ctx.metro.publicStations) || []) for (const E of st.ENTS || []) {
      const [x, z] = E.stand, sx = Math.cos(E.yaw), sz = -Math.sin(E.yaw), n = 5 + Math.floor(h(x, z) * 5);
      // 入口侧面有地铁标志立柱，车列留出通行空间，车头朝外。
      for (let i = 0; i < n; i++) {const u = 5.2 + i * .82; BIKE_SPOTS.push([x + sx * u, z + sz * u, E.yaw + Math.PI + (h(i, z) - .5) * .05]);}
    }
  }
  function bikesUpdate(f) {
    if (!T.bike_share || !BIKE_SPOTS.length) return;
    const cam = ctx.camera.position;
    hire.begin();
    for (const slot of BIKE_SPOTS) {
      if (slot === hire.active) continue;
      const [x, z, a] = slot;
      if (Math.abs(x - cam.x) > 160 || Math.abs(z - cam.z) > 160) continue;
      const y = slot[3] ?? (ground(x, z) + .02);
      if (put('bike_share', x, y, z, a)) hire.offer(slot, y);
    }
  }
  return api;
}
