// ---------- 商场室内质感（地编 2026-12-12，总策划：SM、万象城精修第 ① 批「质感好一点」）----------
// 不改各商场自己的文件（sm_in / sm2_in / sm_bridge_in / mixc_in 是生图建模的）：每 2 秒在场景里找这几个组，找到就把里面的材质升级一次。
// 问题：原来全城共用一张纯色环境图（室内暖白灰），商场的地面、玻璃、金属反射出来一片平；为了不发暗又给大部分材质加了很强的自发光，整体发灰发平。
// 做法（都很便宜，不加实时灯、不多画一遍场景）：
//   · 商场自己的环境图：three 自带的 RoomEnvironment（一间有几块灯箱的白房间）做一次 PMREM，按商场色调分冷白（SM）/ 暖白（万象城）两张，
//     只挂在商场室内的材质上（material.envMap），全局 scene.environment 不动 —— 出了商场室外照旧，进出多少次也只有这两张，不会越积越多
//   · 抛光地面（粗糙度 ≤ 0.25、不透明）：环境反射加强、自发光压低一点让明暗出来；着色器里再算「吊顶筒灯在地上的倒影」——
//     按视线把地面点反射到吊顶高度，在吊顶的筒灯阵列（商场本地坐标、和吊顶贴图同一个间距）上取亮斑，越斜看越亮、越远越淡、粗糙的地面更糊
//   · 玻璃（透明、不透明度 < 0.5）：环境反射加强，按反射亮度把不透明度往上提 —— 玻璃上看得见反光，不再像没有玻璃
//   · 金属（金属度 ≥ 0.45）：环境反射加强、粗糙度压到 0.28 以下、自发光减半 —— 不锈钢、香槟金有金属感
//   · 不动：灯带、筒灯、天窗这类发光的（自发光贴图或强度 ≥ 1）、顶点色家具、MeshBasic 贴图、userData.noFinish 的
// ?oldfinish 看原来的样子。状态：__v2.ctx.mallFinish.state()
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// 每个商场：组名 → 色调、吊顶离地高度 H（米）、筒灯间距 P、相位 O（吊顶贴图 uv = 本地坐标 / P，灯在每格中间就是 .5）、灯半径 R、取本地坐标的 ctx 键
const CFG = {
  mixc_in: {tone: 'warm', H: 5.1, P: 2.0, O: .5, R: .12, K: .22, B: .18, key: 'mixcIn'},   // 12-12 总策划：筒灯倒影少一点、柔一点（K 淡、B 额外模糊）   // 12-12：地面压暗以后倒影太实像波点 → 淡一些           // 万象城：画面上量的筒灯约 2 米一盏
  sm_in: {tone: 'cool', H: 4.65, P: 2.4, O: .5, R: .17, key: 'smIn'},             // SM 一期：2.4 米一张、中间一盏；吊顶 = 上一层 − 0.55
  sm2_in: {tone: 'cool', H: 4.65, P: 2.4, O: .5, R: .17, key: 'sm2In'},
  sm_bridge_in: {tone: 'cool', H: 3.2, P: 2.4, O: .5, R: .15, key: 'smBridgeIn'},
};

export function makeMallFinish(ctx) {
  const {THREE: T, scene, renderer} = ctx;
  const OFF = /[?&]oldfinish\b/.test(location.search);
  const envs = {}, done = {}, stat = {mats: 0, floor: 0, glass: 0, metal: 0, other: 0, malls: []};
  const env = tone => {
    if (envs[tone]) return envs[tone];
    const room = new RoomEnvironment(renderer);
    // 灯箱颜色：冷白 / 暖白；房间底色压暗一点，反射里灯箱和暗处对比更清楚
    room.traverse(o => {if (!o.isMesh || !o.material) return; const m = o.material;
      if (m.isMeshBasicMaterial) m.color.set(tone === 'warm' ? '#fff1dc' : '#f1f6ff');
      else if (m.color) m.color.multiplyScalar(tone === 'warm' ? .9 : .85);});
    const pm = new T.PMREMGenerator(renderer);
    envs[tone] = pm.fromScene(room, .035).texture;
    pm.dispose(); room.traverse(o => {if (o.isMesh) {o.geometry.dispose(); o.material.dispose();}});
    return envs[tone];
  };

  // 吊顶筒灯倒影（只加在朝上的地面上）
  const floorPatch = (m, c, frame) => {
    const U = {uMfH: {value: c.H}, uMfP: {value: c.P}, uMfO: {value: c.O}, uMfR: {value: c.R}, uMfA: {value: new T.Vector4(...frame)},
      uMfC: {value: new T.Color(c.tone === 'warm' ? '#fff0d6' : '#eef5ff')}, uMfK: {value: c.K ?? 1}, uMfB: {value: c.B ?? 0}};
    m.userData.mfU = U;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMfW;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMfW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vMfW; uniform float uMfH, uMfP, uMfO, uMfR, uMfK, uMfB; uniform vec4 uMfA; uniform vec3 uMfC;
float mfSpot(vec2 w, float blur) {            // 商场本地坐标 → 筒灯阵列里离最近一盏灯多远
  vec2 l = vec2(uMfA.x + w.x * uMfA.z - w.y * uMfA.w, uMfA.y + w.x * uMfA.w + w.y * uMfA.z);
  vec2 f = (fract(l / uMfP - uMfO + .5) - .5) * uMfP;
  return 1. - smoothstep(uMfR * .35, uMfR + blur, length(f));
}`).replace('#include <opaque_fragment>', `{
  vec3 nW = normalize(inverseTransformDirection(normal, viewMatrix));
  if (nW.y > .85 && uMfK > 0.) {
    vec3 v = normalize(vMfW - cameraPosition); float vy = max(-v.y, .06);
    vec2 hit = vMfW.xz + v.xz / vy * uMfH;                         // 视线在地面反射后，碰到吊顶的位置
    float dist = length(hit - vMfW.xz), blur = .02 + uMfB + roughnessFactor * .9 + dist * .012;
    float fr = .04 + .96 * pow(1. - vy, 3.);                        // 菲涅耳：脚下几乎看不到，越斜看越亮（真实抛光砖就是这样）
    float fade = exp(-length(vMfW - cameraPosition) * .028);
    outgoingLight += uMfC * mfSpot(hit, blur) * fr * fade * (1. - roughnessFactor) * 1.8 * uMfK;
  }
}
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'mfFloor';
  };
  // 玻璃：反射亮的地方更不透明
  const glassPatch = m => {
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `{
  float rl = dot(reflectedLight.indirectSpecular, vec3(.3, .59, .11));
  diffuseColor.a = clamp(max(diffuseColor.a, diffuseColor.a + rl * .55), 0., .62);
}
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'mfGlass';
  };

  const frameOf = c => {     // 世界 → 商场本地的仿射（取三个点拟合）：l = A.xy + R(w)，R = [[cs, -sn], [sn, cs]]
    const g = ctx[c.key]; if (!g || !g.toL) return [0, 0, 1, 0];
    const [ox, oz] = g.toL(0, 0), [ax, az] = g.toL(1, 0);
    return [ox, oz, ax - ox, az - oz];
  };

  const upgrade = (grp, name) => {
    const c = CFG[name], E = env(c.tone), frame = frameOf(c), seen = new Set();
    grp.traverse(o => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (!m || seen.has(m) || !m.isMeshStandardMaterial || m.userData.noFinish || m.userData.mf) continue;
        seen.add(m); m.userData.mf = 1;
        if (m.vertexColors || m.emissiveMap || (m.emissiveIntensity >= 1 && m.emissive.getHex() !== 0)) continue;   // 家具 / 灯（emissiveIntensity 默认就是 1，要看自发光颜色是不是黑的）
        m.envMap = E; stat.mats++;
        if (m.transparent && m.opacity < .5) {m.envMapIntensity = 1.6; glassPatch(m); stat.glass++;}
        else if (m.metalness >= .45) {m.envMapIntensity = 1.3; m.roughness = Math.min(m.roughness, .28); m.emissiveIntensity *= .55; stat.metal++;}
        else if (m.roughness <= .25) {m.roughness = Math.min(m.roughness, .08); m.envMapIntensity = Math.max(m.envMapIntensity, 1.6); m.emissiveIntensity *= .62; floorPatch(m, c, frame); stat.floor++;}
        else {m.envMapIntensity = Math.max(m.envMapIntensity, .6); m.emissiveIntensity *= .88; stat.other++;}
        m.needsUpdate = true;
      }
    });
    stat.malls.push(name);
    if (name !== 'sm_bridge_in') import('./mall_motion.js?v=1012').then(mod => {
      stat[name + 'Facade'] = mod.makeMallMotion(ctx, ctx[c.key], name);
    }).catch(e => console.warn('商场外立面', name, e));
    {const PUB = {   // 第 ④ 批公共区（地编 12-12）：座椅绿植、导视牌、中庭悬挂装置 / 节日堆头、逛街的人
      mixc_in: {name: 'mixc', x0: -90, x1: 90, z0: -65, z1: 57, levels: 3, names: ['L1', 'L2', 'L3'], title: '万象城 · 楼层索引', signBg: '#2a2622', signFg: '#e8c97a', people: 35,
        ok: (x,z,k) => k>1 || !ctx.mixcIn?.display || x < -6 || x > 39 || z < -11 || z > 43,
        atria: [{x: -15, z: -4, rx: 17, rz: 10.5, top: 27.8, low: 10.5, n: 64, r: .34}, {x: 22, z: 30, rx: 7.5, rz: 6.5, top: 11.6, low: 8.2, n: 18, r: .26}]},
      sm_in: {name: 'sm1', x0: -96, x1: 96, z0: -51, z1: 34, levels: 4, names: ['B1', 'L1', 'L2', 'L3'], title: 'SM 城市广场 · 一期', signBg: '#1f4fa0', signFg: '#ffffff', people: 25, stands: [{x: 0, z: 18, k: 1}]},
      sm2_in: {name: 'sm2', x0: -36, x1: 36, z0: -36, z1: 36, levels: 4, names: ['L1', 'L2', 'L3', 'L4'], title: 'SM 新生活广场 · 二期', signBg: '#1f4fa0', signFg: '#ffffff', people: 20,
        ok: (lx, lz) => {const r = Math.hypot(lx, lz); return r >= 11.8 && r <= 15.8;}, atria: [{x: 0, z: 0, rx: 10, rz: 10, top: 19.6, low: 8.4, n: 48, r: .3, }]},
    }[name];
    if(PUB && ctx[CFG[name].key]?.space) {PUB.atria = []; PUB.stands = [];}
    if (PUB) import('./mall_public.js?v=1012').then(mp => {try {stat[PUB.name + 'Public'] = mp.makeMallPublic(ctx, ctx[CFG[name].key], PUB);} catch (e) {console.warn('商场公共区', name, e);}}).catch(e => console.warn('商场公共区', e));}
    if (name === 'mixc_in') import('./mall_dress_glass.js?v=1012').then(md => {const r = md.dressByGlass(ctx, ctx.mixcIn, {name: 'mixc', pillar: 'marble', trim: 'gold', env: E, grayFloor: .62, reflK: 1.6, marbleFloor: true, band: true}); stat.mixcDress = r;}).catch(e => console.warn('万象城店面装饰', e));   // 第 ④ 批：万象城（米白大理石柱 + 香槟金）
    if (name === 'sm2_in') import('./mall_dress_glass.js?v=1012').then(md => {const r = md.dressByGlass(ctx, ctx.sm2In, {name: 'sm2', pillar: 'stone', trim: 'steel', env: E, grayFloor: .62}); stat.sm2Dress = r;}).catch(e => console.warn('SM 二期店面装饰', e));   // 第 ③ 批：二期店面（浅色石材柱）
    if (name === 'sm_in') import('./mall_dress_sm.js?v=1012').then(md => {stat.smDress = md.dressSm(ctx, {...ctx.smIn, env: E}); if (stat.smDress) stat.smDress = {units: stat.smDress.units, tris: stat.smDress.tris, signs: stat.smDress.signs};}).catch(e => console.warn('SM 店面装饰', e));   // 第 ② 批
  };

  let t = 0;
  if (!OFF) (ctx.onFrame = ctx.onFrame || []).push(dt => {
    t -= dt; if (t > 0) return; t = 2;
    for (const name in CFG) {
      if (done[name]) continue;
      const g = scene.getObjectByName(name);
      if (g && ctx[CFG[name].key]) {done[name] = 1; try {upgrade(g, name);} catch (e) {console.warn('mall_finish', name, e);}}
    }
  });
  return {state: () => ({off: OFF, ...stat, envs: Object.keys(envs)}), CFG};
}
