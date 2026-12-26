import {audioOut} from './sound_desk.js?v=1012';
// ---------- 世茂商场 3F 餐饮店精修（生图建模 2026-12-12，总策划派活「商场内的店铺也要精修」「质感好一点」）----------
// 第 ① 批「炭火烤肉」（yakiniku）：冷柜按份扣钱取肉；坐下自己烤——薄片肉（五花肥瘦层、牛舌圆片、玉米一段段……），两面各自算熟度，
//   生的粉红 → 熟了出焦痕和烤网印 → 焦黑，连续过渡（cookMat 着色器）；烤网底下一层通红的炭块，滋滋声、油烟往排烟罩里收、肥油滴下炭火一亮；
//   桌上托盘、生菜筐、三个蘸料碟，T 生菜包肉；出门自动结账出小票
// 第 ② 批「川味火锅」（hotpot）：坐下先点锅底（鸳鸯 / 红油 / 清汤，按锅扣钱）；菜品柜一份三块；汤面翻滚、气泡、油花、蒸汽（soupMat 着色器）；
//   菜下锅先沉，熟了漂起来、变色，红油那边裹一层红；R 用漏勺捞最合适的一块吃；蘸料台调蘸料；出门自动结账出小票
// 用 mall_more.js 递过来的小工具（坐标、合并、挡人、交互点、坐下、菜单、计分条、小票卡）；静态零件走 mall_more 的合并，交给 geo_sleep；
//   别的商场复用：makeYakiniku / makeHotpot(ctx, H, F, w)，接口见 docs/会话笔记/房地产-进度.md
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {deliCut,enamelTray} from './mall_cuts.js?v=1012';
import {makeMallFood3} from './mall_food3.js?v=1012';
import {menuUrl, fridge, sauceBar, tableSet, photoMenu, thumbsOf, posterSlots} from './food_props.js?v=1012';   // v790 精度返修：立体菜品冷柜、调料台、桌面、带图位的菜单

// ---------- 质感工具（总策划 12-12：「我希望质感好一点」）：暖光环境图 + 木纹、石材、金属、炭火 ----------
//   · 环境图：three 自带 RoomEnvironment，灯箱调成暖白，PMREM 做一次全局缓存；金属、清漆木面、石面挂上它才有反光
//   · 材质全打 userData.toy（不让全局 toyfy 提亮）和 userData.noFinish（地编 mall_finish.js 跳过，不重复挂环境图）
const KIT = new WeakMap();
export function foodKit(T, renderer, cvs) {
  if (KIT.has(renderer)) return KIT.get(renderer);
  let env = null;
  try {const room = new RoomEnvironment(renderer); room.traverse(o => {if (!o.isMesh) return; const m = o.material; if (m.isMeshBasicMaterial) m.color.set('#ffe6c4'); else if (m.color) m.color.multiplyScalar(.75);});
    const pm = new T.PMREMGenerator(renderer); env = pm.fromScene(room, .04).texture; pm.dispose(); room.traverse(o => {if (o.isMesh) {o.geometry.dispose(); o.material.dispose();}});} catch (e) {}
  const tag = m => {m.userData.toy = true; m.userData.noFinish = true; return m;};
  const tex = (cv, rx = 1, ry = 1) => {const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;};
  const rnd = (a => () => (a = (a * 16807) % 2147483647) / 2147483647)(7);
  // 木纹：一层底色 + 几十条弯曲年轮线 + 细纹 + 节疤（横向纹理）
  const woodC = (base, dark, W = 1024, Hh = 256, planks = 0) => cvs(W, Hh, (q) => {q.fillStyle = base; q.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 70; i++) {const y0 = rnd() * Hh, a = 2 + rnd() * 6, f = .004 + rnd() * .01, ph = rnd() * 6; q.strokeStyle = dark; q.globalAlpha = .08 + rnd() * .22; q.lineWidth = .6 + rnd() * 2.2; q.beginPath();
      for (let x = 0; x <= W; x += 16) q.lineTo(x, y0 + Math.sin(x * f + ph) * a + Math.sin(x * f * 3.1 + ph) * a * .3); q.stroke();}
    for (let i = 0; i < 4; i++) {const x = rnd() * W, y = rnd() * Hh; q.globalAlpha = .35; q.fillStyle = dark; q.beginPath(); q.ellipse(x, y, 10 + rnd() * 10, 4 + rnd() * 3, 0, 0, 7); q.fill();
      q.globalAlpha = .15; q.lineWidth = 1.5; q.strokeStyle = dark; for (let r = 1; r < 4; r++) {q.beginPath(); q.ellipse(x, y, 10 + r * 9, 4 + r * 4, 0, 0, 7); q.stroke();}}
    if (planks) {q.globalAlpha = .55; q.fillStyle = dark; for (let i = 1; i < planks; i++) q.fillRect(0, i * Hh / planks - 1, W, 2); for (let i = 0; i < planks; i++) q.fillRect(((i * 397) % W), i * Hh / planks, 2, Hh / planks);}
    q.globalAlpha = 1;});
  // 石材：深灰底 + 大小斑点（花岗岩）
  const stoneC = (base, W = 512) => cvs(W, W, (q) => {q.fillStyle = base; q.fillRect(0, 0, W, W);
    for (let i = 0; i < 2600; i++) {const r = rnd(); q.fillStyle = r < .5 ? 'rgba(255,255,255,.13)' : r < .85 ? 'rgba(0,0,0,.25)' : 'rgba(210,190,160,.22)'; const z = .6 + rnd() * (r < .9 ? 2 : 5); q.fillRect(rnd() * W, rnd() * W, z, z);}});
  // 炭：黑块 + 橙红裂纹发光（同一张图当 map 和 emissiveMap）
  const coalC = cvs(256, 128, (q, W, Hh) => {q.fillStyle = '#ff6a1a'; q.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 46; i++) {const x = rnd() * W, y = rnd() * Hh, r = 9 + rnd() * 13; const g = q.createRadialGradient(x, y, r * .2, x, y, r); g.addColorStop(0, '#120806'); g.addColorStop(.75, '#2a0f08'); g.addColorStop(1, 'rgba(60,20,8,0)'); q.fillStyle = g; q.beginPath(); q.arc(x, y, r, 0, 7); q.fill();}
    q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) {q.fillStyle = `rgba(255,${120 + rnd() * 90 | 0},40,.5)`; q.fillRect(rnd() * W, rnd() * Hh, 2 + rnd() * 4, 2 + rnd() * 4);}});
  const glowC = cvs(128, 128, (q, W) => {const g = q.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, W, W);});
  const MC = new Map();
  const K = {env, tag, tex, R: renderer,
    // 纯色哑光件：打 shopVC，mall_more 合并时烘进顶点色、并成几块（少绘制次数）
    M: (c, o = {}) => {const key = c + JSON.stringify(o); let m = MC.get(key); if (!m) {m = tag(new T.MeshStandardMaterial(Object.assign({color: c, roughness: .6, emissive: c, emissiveIntensity: .05}, o))); if (!o.transparent && !o.metalness && !o.side && !o.emissive && (o.emissiveIntensity ?? .05) <= .15) m.userData.shopVC = true; MC.set(key, m);} return m;},
    texM: (cv, e = .6) => {const t = tex(cv); return tag(new T.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: e, roughness: .6}));},
    metal: (c, r = .3, ei = 1) => tag(new T.MeshStandardMaterial({color: c, metalness: 1, roughness: r, envMap: env, envMapIntensity: ei})),
    wood: (base, dark, o = {}) => {const t = tex(woodC(base, dark, 1024, 256, o.planks || 0), o.rx || 1, o.ry || 1); const P = o.coat ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
      return tag(new P(Object.assign({map: t, roughness: o.r ?? .55, envMap: env, envMapIntensity: o.ei ?? .6, emissive: base, emissiveIntensity: .04}, o.coat ? {clearcoat: o.coat, clearcoatRoughness: .18} : {})));},
    stone: (base, o = {}) => tag(new T.MeshPhysicalMaterial({map: tex(stoneC(base), o.rx || 1, o.ry || 1), roughness: .35, clearcoat: .5, clearcoatRoughness: .12, envMap: env, envMapIntensity: .9})),
    glaze: c => tag(new T.MeshPhysicalMaterial({color: c, roughness: .3, clearcoat: 1, clearcoatRoughness: .08, envMap: env, envMapIntensity: .8})),
    coal: () => {const t = tex(coalC); return tag(new T.MeshStandardMaterial({map: t, color: '#3a1a0e', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.3, roughness: .95}));},
    glow: (c, o = .5) => tag(new T.MeshBasicMaterial({map: tex(glowC), color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false}))};
  KIT.set(renderer, K); return K;
}

// ---------- 熟度材质：一块食材一份材质，两面各自的熟度（uA 贴网那面、uB 朝上那面）在着色器里按法线分开 ----------
//   图案贴图：R = 肥瘦 / 纹路遮罩，G = 杂斑；颜色 生（瘦、肥）→ 熟（瘦、肥）连续过渡，熟了以后按网格铁条出烤网印，再往后焦黑
export function cookMat(T, sp, pat, env) {
  const C = c => new T.Color(c);
  const U = {uA: {value: 0}, uB: {value: 0}, uR0: {value: C(sp.r0)}, uR1: {value: C(sp.r1)}, uC0: {value: C(sp.c0)}, uC1: {value: C(sp.c1)}, uPat: {value: pat},
    uMk: {value: sp.mk ?? 1}, uCh: {value: sp.ch ?? 1}, uP: {value: sp.per || .0417}, uTint: {value: C(sp.tint || '#ffffff')}, uTk: {value: 0}};
  const m = new T.MeshStandardMaterial({roughness: .5, envMap: env, envMapIntensity: .35});
  m.userData.toy = true; m.userData.noFinish = true; m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCkP; varying vec3 vCkN; varying vec2 vCkUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCkP = position; vCkN = normal; vCkUv = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCkP; varying vec3 vCkN; varying vec2 vCkUv;
uniform float uA, uB, uMk, uCh, uP, uTk; uniform vec3 uR0, uR1, uC0, uC1, uTint; uniform sampler2D uPat;`)
      .replace('#include <map_fragment>', `
  vec3 ckNn = normalize(vCkN);
  float ckD = mix(uA, uB, smoothstep(-.35, .35, ckNn.y));
  vec4 ckPt = texture2D(uPat, vCkUv);
  float ckK = smoothstep(0., 1., ckD + (ckPt.g - .5) * .3);
  vec3 ckC = mix(mix(uR0, uR1, ckPt.r), mix(uC0, uC1, ckPt.r), ckK);
  ckC *= .86+.22*ckPt.g;
  ckC *= 1.-.24*smoothstep(.82,.975,ckPt.g);
  ckC += vec3(.19,.14,.085)*smoothstep(.93,.985,ckPt.b);
  ckC = mix(ckC, ckC * uTint, uTk * ckK);
  float ckS = smoothstep(.72, .92, 1. - abs(fract(vCkP.x / uP) - .5) * 2.);
  ckC = mix(ckC, uC0 * .22, ckS * uMk * smoothstep(.45, 1.15, ckD) * abs(ckNn.y) * .85);
  float ckB = uCh * smoothstep(1.35, 2.3, ckD + (ckPt.g - .5) * .6);
  ckC = mix(ckC, vec3(.05, .035, .03), ckB);
  diffuseColor.rgb = ckC;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(.3, .62, ckK) + ckB * .3;');
  };
  m.customProgramCacheKey = () => 'mallfood-cook';
  return m;
}

// 图案：128×128，R 通道 = 遮罩，G 通道 = 杂斑
export function patTex(T, cvs, kind) {
  let s = 11; for (const ch of kind) s = s * 31 + ch.charCodeAt(0); s = s % 2147483647 || 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const c = cvs(128, 128, (q, W) => {
    q.fillStyle = 'rgb(0,128,0)'; q.fillRect(0, 0, W, W);
    const R = (x, y, w, h, v) => {q.fillStyle = `rgba(255,0,0,${v})`; q.fillRect(x, y, w, h);};
    q.globalCompositeOperation = 'lighter';
    if (kind === 'pork') {const bands = [[0, .16, 1], [.16, .36, 0], [.36, .46, 1], [.46, .7, 0], [.7, .78, .8], [.78, 1, 0]];   // 五花：肥瘦相间的横层，边缘波浪
      for (const [a, b, f] of bands) if (f) for (let x = 0; x < W; x += 2) {const w1 = Math.sin(x * .09 + a * 9) * 3, w2 = Math.sin(x * .07 + b * 7) * 3; R(x, a * W + w1, 2, (b - a) * W + w2 - w1, f);}}
    else if (kind === 'beef' || kind === 'feiniu' || kind === 'yangrou') {const n = kind === 'beef' ? 26 : 40; q.strokeStyle = 'rgba(255,0,0,.9)';   // 大理石纹
      for (let i = 0; i < n; i++) {q.lineWidth = .6 + rnd() * (kind === 'beef' ? 2.4 : 4); q.beginPath(); let x = rnd() * W, y = rnd() * W; q.moveTo(x, y); for (let j = 0; j < 6; j++) {x += (rnd() - .3) * 26; y += (rnd() - .5) * 14; q.lineTo(x, y);} q.stroke();}}
    else if (kind === 'tongue' || kind === 'tudou') {const g = q.createRadialGradient(W / 2, W / 2, W * .3, W / 2, W / 2, W * .5); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(255,0,0,.9)'); q.fillStyle = g; q.fillRect(0, 0, W, W);}
    else if (kind === 'shrimp') for (let x = 0; x < W; x += 16) R(x, 0, 5, W, .8);   // 虾壳一节一节
    else if (kind === 'mush') {q.strokeStyle = 'rgba(255,0,0,1)'; q.lineWidth = 7; q.beginPath(); q.moveTo(W * .5, W * .2); q.lineTo(W * .5, W * .8); q.moveTo(W * .2, W * .5); q.lineTo(W * .8, W * .5); q.stroke();}   // 香菇十字花刀
    else if (kind === 'corn') for (let y = 0; y < W; y += 10) for (let x = 0; x < W; x += 9) R(x + (y / 10 % 2) * 4, y, 2, 10, .9);   // 玉米粒之间的缝
    else if (kind === 'wing' || kind === 'maodu' || kind === 'xiahua') for (let i = 0; i < 260; i++) {const r = 1 + rnd() * (kind === 'maodu' ? 4 : 2.5); q.fillStyle = 'rgba(255,0,0,.7)'; q.beginPath(); q.arc(rnd() * W, rnd() * W, r, 0, 7); q.fill();}
    else if (kind === 'wawacai') {for (let x = 0; x < W; x++) {const w = 22 + Math.sin(x * .2) * 3; R(x, W / 2 - w, 1, w * 2, 1);}}   // 白菜帮在中间、叶子在两边
    else if (kind === 'jinzhen') for (let x = 0; x < W; x += 7) R(x, 0, 2, W, .7);
    if(['pork','beef','feiniu','yangrou','tongue','wing'].includes(kind)){
      q.strokeStyle='rgba(255,0,0,.58)';
      for(let j=0;j<48;j++){
        const x=W*rnd(),y=W*rnd();q.lineWidth=.35+rnd()*.9;
        q.beginPath();q.moveTo(x,y);q.quadraticCurveTo(x+4,y+2,x+13,y+rnd()*6-3);q.stroke();
      }
      for(let j=0;j<112;j++){
        q.fillStyle=j%3?'#0000ff':'#00ff00';q.beginPath();q.ellipse(rnd()*W,rnd()*W,1.4*rnd()+.6,.86,rnd(),0,7);q.fill();
      }
    }
    for (let i = 0; i < 500; i++) {const v = rnd(); q.fillStyle = `rgba(0,${v * 120 | 0},0,.5)`; q.fillRect(rnd() * W, rnd() * W, 2 + rnd() * 5, 2 + rnd() * 5);}   // 杂斑
  });
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

// ---------- 小工具：烟 / 蒸汽、循环噪声音、进出店门、小票 ----------
export function puffs(T, cvs, G, n, color, size) {
  const tex = new T.CanvasTexture(cvs(64, 64, (q, W) => {const g = q.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, W, W);}));
  const L = Array.from({length: n}, () => {const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({color, map: tex, transparent: true, opacity: 0, depthWrite: false})); m.visible = false; m.renderOrder = 4; G.add(m); return {m, t: 9, life: 1.6};});
  const tmp = new T.Vector3();
  return {
    emit(x, y, z, o = {}) {const p = L.find(q => q.t >= q.life); if (!p) return; p.t = 0; p.life = o.life || 1.8; p.ph = Math.random() * 6; p.a = o.a ?? .3; p.vy = o.vy ?? .22; p.to = o.to || null; p.grow = o.grow ?? 2.2; p.m.material.color.set(o.color || color); p.m.position.set(x, y, z); p.m.visible = true;},
    tick(dt, cam) {for (const p of L) {if (p.t >= p.life) {p.m.visible = false; continue;} p.t += dt; const k = p.t / p.life; p.m.position.y += dt * p.vy;
      if (p.to) {p.m.position.x += (p.to.x - p.m.position.x) * dt * k * 1.5; p.m.position.z += (p.to.z - p.m.position.z) * dt * k * 1.5;}   // 越往上越往排烟罩里收
      p.m.position.x += Math.sin(p.t * 3 + p.ph) * dt * .03; p.m.material.opacity = p.a * Math.sin(Math.min(1, k) * Math.PI); p.m.scale.setScalar(1 + p.t * p.grow);
      if (cam) p.m.lookAt(G.worldToLocal(tmp.copy(cam.position)));}},
    any: () => L.some(q => q.t < q.life)};
}
function audioCtx(ctx) {try {return ctx.__ac || (ctx.__ac = new (window.AudioContext || window.webkitAudioContext)());} catch (e) {return null;}}
// 滋滋声（带稀疏爆点的带通噪声）/ 咕嘟声（低通布朗噪声），循环播放，只调音量
export function noiseLoop(ctx, kind) {
  let g = null, A = null;
  const start = () => {if (g) return; A = audioCtx(ctx); if (!A) return;
    try {const n = A.sampleRate * 2, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); let last = 0;
      for (let i = 0; i < n; i++) {const w = Math.random() * 2 - 1; if (kind === 'boil') {last = (last + .02 * w) / 1.02; d[i] = last * 3.5;} else d[i] = w * (Math.random() < .03 ? 1 : .3);}
      const s = A.createBufferSource(); s.buffer = b; s.loop = true; const f = A.createBiquadFilter(); f.type = kind === 'boil' ? 'lowpass' : 'bandpass'; f.frequency.value = kind === 'boil' ? 420 : 4200; f.Q.value = kind === 'boil' ? .8 : .7;
      g = A.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(audioOut(A,'ui')); s.start();} catch (e) {g = null;}};
  return {set(v) {if (v > 0) start(); if (g) g.gain.setTargetAtTime(v, A.currentTime, .1);}};
}
export function blip(ctx, f = 660, v = .04, dur = .25, type = 'sine') {const A = audioCtx(ctx); if (!A) return; try {const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(audioOut(A,'ui')); o.start(); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + dur); o.stop(A.currentTime + dur + .02);} catch (e) {}}
// 玩家在不在这家店里（店框里 |u|<hw、0<v<D、同一层）；出门那一下回调
export function doorWatch(ctx, F, w, toL, onExit) {
  const st = {inside: false, u: 0, v: 0};
  st.tick = (seated) => {const P = ctx.__P; if (!P) return false;
    const [lx, lz] = toL(P.x, P.z), [ax, az] = F.p(0, 0), dx = lx - ax, dz = lz - az, u = dx * Math.cos(F.r) - dz * Math.sin(F.r), v = dx * Math.sin(F.r) + dz * Math.cos(F.r);
    const inside = Math.abs(P.y - w.floorY) < 2.2 && Math.abs(u) < w.hw && v > .15 && v < (w.D || 7.6);
    if (st.inside && !inside && !seated && v < 0) onExit();
    st.inside = inside; st.u = u; st.v = v; return inside;};
  return st;
}
export function receipt(ctx, H, w, shop, tab, foot) {
  const agg = {}; for (const t of tab) {const a = agg[t.n] || (agg[t.n] = {n: t.n, p: t.p, c: 0}); a.c++;}
  const rows = Object.values(agg), sum = rows.reduce((s, r) => s + r.p * r.c, 0), F0 = H.FONT;
  const row = r => `<div style="display:flex;justify-content:space-between;gap:24px"><span>${r.n} × ${r.c}</span><span>¥${r.p * r.c}</span></div>`;
  const tm = (() => {try {const m = ((ctx.game?.clock?.() ?? 0) % 1440 + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;} catch (e) {return '';}})();
  H.showCard(`<div style="font-size:13px;letter-spacing:3px;opacity:.7">${w.where || ''} · ${shop} · 小票 ${tm}</div>
    <div style="margin:10px 0 6px;font:14px ${F0};min-width:220px">${rows.map(row).join('')}</div>
    <div style="border-top:1px dashed rgba(255,255,255,.4);padding-top:6px;display:flex;justify-content:space-between;font:800 20px ${F0}"><span>合计</span><span>¥${sum}</span></div>
    <div style="margin-top:8px;opacity:.8;font-size:13px">${foot} · 已付款，谢谢光临</div>`);
}
// 自助冷柜（右墙，亮灯玻璃门，层板上一盘盘食材）
export function cabinet(H, KT, F, k, CU, CV0, CV1, items, label) {
  const {M, texM} = KT, VM = (CV0 + CV1) / 2, L = CV1 - CV0, body = M('#e9ecee', {roughness: .3, emissiveIntensity: .15}), inner = M('#f4fbff', {emissive: '#eaf6ff', emissiveIntensity: .55});
  F.b(CU + .3, VM, .12, 1.9, L, 0, inner); F.b(CU, VM, .75, .3, L, 0, body); F.b(CU, VM, .75, .12, L, 1.78, body);
  for (const e of [CV0, CV1]) F.b(CU, e, .75, 1.9, .06, 0, body);
  for (let i = 1; i < 4; i++) F.b(CU - .36, CV0 + i * L / 4, .04, 1.48, .04, .3, body);
  const shelf = KT.metal('#cfd6db', .3, .6);
  for (let r = 0; r < 4; r++) {F.b(CU, VM, .6, .02, L - .1, .3 + r * .37, shelf);
    for (let i = 0; i < 6; i++) {const o = items[(r * 3 + i) % items.length], v = CV0 + .38 + i * (L - .5) / 5;
      F.b(CU - .05, v, .3, .03, .4, .32 + r * .37, M('#2a2b2f')); for (let j = 0; j < 3; j++) F.b(CU - .1 + j * .05, v, .045, .035, .3, .35 + r * .37, M(j % 2 ? o.r1 : o.r0, {emissiveIntensity: .3}));}}
  F.b(CU - .37, VM, .015, 1.46, L - .1, .31, M('#d8eef8', {transparent: true, opacity: .18, emissive: '#e6f6ff', emissiveIntensity: .4, depthWrite: false}));
  F.b(CU, VM, .78, .14, L + .04, 1.9, M('#2b1a14'));
  const cabC = H.cvs(1024, 128, (q, W, Hh) => {q.fillStyle = '#2b1a14'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#f4c66a'; q.textAlign = 'center'; H.fit(q, label, W * .9, 74, W / 2, 92);});
  F.pl(CU - .4, VM, L, .14, 1.97, texM(cabC, .9), -Math.PI / 2);
  H.blk(k, ...F.p(CU, VM), .9, L + .1, F.r);
}
// 菜单墙
export function menuWall(H, KT, F, hw, D, title, items, foot) {
  const {M, texM} = KT, n = items.length, cols = Math.ceil(n / 2);
  const c = H.cvs(1600, 448, (q, W, Hh) => {q.fillStyle = '#231510'; q.fillRect(0, 0, W, Hh); q.strokeStyle = '#d9a441'; q.lineWidth = 8; q.strokeRect(14, 14, W - 28, Hh - 28);
    q.fillStyle = '#f4c66a'; q.textAlign = 'center'; H.fit(q, title, W * .8, 64, W / 2, 92); q.textAlign = 'left'; const cw = (W - 100) / cols;
    items.forEach((o, i) => {const x = 60 + (i % cols) * cw, y = 200 + Math.floor(i / cols) * 130; q.fillStyle = o.r0; q.fillRect(x, y - 52, 56, 60); q.fillStyle = o.c1; q.fillRect(x + 28, y - 52, 28, 60);
      q.fillStyle = '#fff3dc'; H.fit(q, o.n, cw - 90, 44, x + 70, y); q.fillStyle = '#f4c66a'; H.fit(q, '¥' + o.p, cw - 90, 36, x + 70, y + 44, '');});
    q.fillStyle = 'rgba(255,240,210,.6)'; q.textAlign = 'center'; H.fit(q, foot, W * .7, 30, W / 2, Hh - 24, '');});
  F.pl(0, D - .07, Math.min(6.4, 2 * hw - 1.2), 1.8, 2.25, texM(c, .85), Math.PI);
  F.b(0, D - .03, Math.min(6.6, 2 * hw - 1.0), 2.0, .04, 1.25, M('#3a2418', {emissiveIntensity: .1}));
}
// 生菜叶：弯曲的平面 + 皱边叶形贴图（透明裁边）
export function lettuceLeaf(T, cvs) {
  const c = cvs(128, 160, (q, W, Hh) => {q.fillStyle = '#7fc04a'; q.beginPath(); for (let i = 0; i <= 40; i++) {const a = i / 40 * Math.PI * 2, r = (.42 + Math.sin(a * 9) * .04 + Math.sin(a * 23) * .02); q.lineTo(W / 2 + Math.cos(a) * W * r, Hh * .52 + Math.sin(a) * Hh * r * 1.05);} q.fill();
    const g = q.createLinearGradient(0, Hh, 0, 0); g.addColorStop(0, 'rgba(240,250,210,.9)'); g.addColorStop(.6, 'rgba(160,210,90,.2)'); g.addColorStop(1, 'rgba(60,140,40,.5)'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = g; q.fillRect(0, 0, W, Hh);
    q.strokeStyle = 'rgba(235,250,200,.8)'; q.lineWidth = 4; q.beginPath(); q.moveTo(W / 2, Hh); q.lineTo(W / 2, Hh * .15); q.stroke(); q.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {const y = Hh * (.85 - i * .12); q.beginPath(); q.moveTo(W / 2, y); q.quadraticCurveTo(W * .3, y - 8, W * .12, y - 20); q.moveTo(W / 2, y); q.quadraticCurveTo(W * .7, y - 8, W * .88, y - 20); q.stroke();}});
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const g = new T.PlaneGeometry(.12, .15, 6, 6).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {const x = p.getX(i), z = p.getZ(i); p.setY(i, x * x * 3.2 + Math.sin(z * 40) * .003);} g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({map: t, alphaTest: .5, side: T.DoubleSide, roughness: .45}); m.userData.toy = true; m.userData.noFinish = true;
  return {g, m};
}

// ---------- 教程（总策划 12-12：所有打工、做饭游戏都要有教程，一步步教到会为止）----------
// 步骤 = {t 标题, x 说明, k [按键], ok() 做到了没有}；进店（或坐下）才出现，做到一步自动进下一步，做完记 xm.tut.food.<id>，以后不再弹
// Codex 的通用工具 ctx.tutorial.run(id, steps) 写好后自动交给它（同样的步骤数组）；没有就用这里的小卡片
export function foodTutorial(ctx, id, title, steps, active) {
  const KEY = 'xm.tut.food.' + id; let done = false; try {done = !!JSON.parse(localStorage.getItem(KEY) || 'false');} catch (e) {}
  if (/[?&]tutfood\b/.test(location.search)) done = false;   // 测试用：?tutfood 重新教一遍
  let i = 0, el = null, handed = null, flash = 0;
  const detach = () => {handed?.close(); handed = null;};
  const finish = () => {done = true; try {localStorage.setItem(KEY, 'true');} catch (e) {} if (el) el.style.display = 'none';};
  const card = () => {if (el) return el; el = document.createElement('div'); el.className = 'xfoodtut';
    el.style.cssText = 'position:fixed;left:24px;bottom:120px;z-index:8;width:330px;padding:14px 16px 12px;border-radius:18px;background:#fffdf8;color:#2b2a33;box-shadow:0 14px 40px rgba(30,40,60,.22);font:14px/1.5 system-ui,"PingFang SC","Microsoft YaHei";display:none;transition:transform .2s';
    el.addEventListener('click', e => {if (e.target.dataset.skip) finish();}); document.body.appendChild(el); return el;};
  const draw = () => {const s = steps[i], c = card();
    c.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:800;letter-spacing:.12em;color:#ff7a45"><span>${title} · 教程</span><span>${i + 1} / ${steps.length}</span></div>
      <div style="font-size:18px;font-weight:900;margin:4px 0 2px">${s.t}</div><div style="color:#6b6a75">${s.x}</div>
      ${s.k && s.k.length ? `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${s.k.map(k => `<kbd style="min-width:28px;height:28px;padding:0 8px;border-radius:8px;background:#f1ece2;border-bottom:3px solid #d9d2c4;font-weight:800;font:800 13px inherit;display:inline-flex;align-items:center;justify-content:center">${k}</kbd>`).join('')}</div>` : ''}
      <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:12px;color:#8a8794"><span>${s.opt ? '这一步可以跳过' : '做到了会自动进下一步'}</span><button data-skip="1" style="border:0;background:none;color:#8a8794;font:inherit;font-size:12px;cursor:pointer;text-decoration:underline">我会了，跳过教程</button></div>`;};
  return {
    steps, get done() {return done;}, get step() {return i;}, reset() {done = false; i = 0; detach(); try {localStorage.removeItem(KEY);} catch (e) {}},
    tick(dt) {if (done) return;
      if (typeof ctx.tutorial?.run === 'function') {
        if (handed) {
          i = handed.step;
          if (!active()) {
            while (i < steps.length && steps[i].ok()) i++;
            if (i >= steps.length) finish();
            detach(); i = 0;
          }
        } else if (active()) {
          if (el) el.style.display = 'none';
          const handle = handed = ctx.tutorial.run('food_' + id, steps.map(s => ({
            text: [title, s.t, s.x, ...(s.k || [])].join(' · '), check: () => !!s.ok()
          })));
          handle.promise.then(() => {if (handed === handle) {i = handle.step; handed = null; finish();}});
        }
        return;
      }
      const on = active(); if (!on) {if (el) el.style.display = 'none'; return;}
      while (i < steps.length && steps[i].ok()) {i++; flash = .25; if (i >= steps.length) {finish(); ctx.toast && ctx.toast(title + ' · 教程完成', '以后进店不再提示'); return;}}
      const c = card(); if (c.style.display !== 'block' || c.dataset.i !== String(i)) {draw(); c.dataset.i = String(i); c.style.display = 'block';}
      if (flash > 0) {flash -= dt; c.style.transform = flash > 0 ? 'scale(1.04)' : '';}}};
}

// ---------- 世茂 3F 入口：mall_more.js 调这个，按 SHOPF 里有的店分别开 ----------
import {dressShimao} from './retail_food.js?v=1012';
export function makeMallFood(ctx, H) {
  dressShimao(ctx,H);
  const out = {}, sf = H.SHOPF, base = id => Object.assign({where: '世茂商场 3F', floorY: H.Y0 + H.LV[sf[id].w.k]}, sf[id].w);
  if (sf.yakiniku) out.yakiniku = makeYakiniku(ctx, H, sf.yakiniku.F, Object.assign(base('yakiniku'), {name: '炭火烤肉'}));
  if (sf.hotpot) out.hotpot = makeHotpot(ctx, H, sf.hotpot.F, Object.assign(base('hotpot'), {name: '川味火锅'}));
  makeMallFood3(ctx, H, out, base);   // 第 ③ 批：老街烤串、椰风茶铺、八市沙茶面（mall_food3.js）
  ctx.mallFood = out;
  return out;
}

// ======================= 烤肉店 =======================
// 可复用：别的商场给一个店框 F 和尺寸 w 就能开一家（接口见 docs/会话笔记/房地产-进度.md）
export function makeYakiniku(ctx, H, F, w) {
  const {THREE: T, cvs, blk, ia, standP, sitP, say, buy, at, toL} = H;
  const KT = foodKit(T, ctx.renderer, cvs), {M, texM} = KT, PI = Math.PI;
  const k = w.k, hw = w.hw, D = w.D || 7.6, SHOP = w.name || '炭火烤肉';
  // t：贴网那面烤熟要几秒；r0/r1：生的（瘦、肥），c0/c1：熟的（瘦、肥）
  const ITEMS = [
    {id: 'pork', n: '五花肉', p: 18, t: 20, st: 6, r0: '#cc4c50', r1: '#f7e6dc', c0: '#a4532c', c1: '#ecb36a', geo: () => new T.BoxGeometry(.15, .01, .07), fat: 1},
    {id: 'beef', n: '牛肋条', p: 28, t: 15, st: 8, r0: '#ae2e38', r1: '#f2d8d2', c0: '#6a3620', c1: '#b8895a', geo: () => new T.BoxGeometry(.14, .009, .06), fat: 1},
    {id: 'tongue', n: '牛舌', p: 26, t: 11, st: 6, r0: '#d48c94', r1: '#eec6c2', c0: '#8e5a3e', c1: '#b48a66', geo: () => new T.CylinderGeometry(.045, .045, .007, 26)},
    {id: 'wing', n: '鸡翅', p: 16, t: 26, st: 6, r0: '#f0d4b8', r1: '#f8e8d4', c0: '#c0762c', c1: '#e2a454', geo: () => new T.CapsuleGeometry(.021, .07, 4, 12).rotateZ(PI / 2).scale(1, .72, 1)},
    {id: 'shrimp', n: '大虾', p: 22, t: 13, st: 5, r0: '#a6a4b6', r1: '#c6c2d2', c0: '#e8562a', c1: '#f8c4a2', geo: () => new T.TorusGeometry(.028, .011, 8, 18, PI * 1.25).rotateX(PI / 2)},
    {id: 'mush', n: '香菇', p: 8, t: 9, st: 3, r0: '#8a6a4a', r1: '#ece0c8', c0: '#4e3220', c1: '#caa070', geo: () => new T.CylinderGeometry(.034, .03, .02, 22)},
    {id: 'corn', n: '玉米', p: 8, t: 15, st: 3, r0: '#f4d24a', r1: '#d8b030', c0: '#eaa62e', c1: '#b8801c', geo: () => new T.CylinderGeometry(.028, .028, .07, 18).rotateZ(PI / 2)},
    {id: 'cake', n: '年糕', p: 10, t: 11, st: 4, r0: '#f6f1e6', r1: '#ece4d2', c0: '#ebc47a', c1: '#d9a85a', geo: () => new T.BoxGeometry(.1, .02, .038)}];
  const byId = Object.fromEntries(ITEMS.map(o => [o.id, o]));
  for (const o of ITEMS) {o.g = deliCut(T,o.id,o.geo); o.g.computeBoundingBox(); o.y0 = -o.g.boundingBox.min.y; o.pat = patTex(T, cvs, o.id);}
  // ---------- 装修 ----------
  const woodT = KT.wood('#5e3c26', '#2a160c', {r: .6}), woodL = KT.wood('#a0703f', '#4a2a14', {r: .45, coat: .7, ei: .8});
  const floorW = KT.wood('#6a4630', '#2e1a0e', {planks: 4, rx: 2, ry: 4, r: .5, ei: .5});
  const blackT = M('#1d1d20', {roughness: .5, emissiveIntensity: .05}), steel = KT.metal('#d4d7da', .22), iron = KT.metal('#46464a', .32, 1.1), copper = KT.metal('#c98a5a', .28);
  const stoneM = KT.stone('#2e2e30'), coalM = KT.coal(), soot = M('#0c0a09', {roughness: .9, emissiveIntensity: 0});
  const redM = M('#a8261c', {emissiveIntensity: .2}), cream = KT.glaze('#f3ece0');
  const KD = o => o.id === 'mush' ? 'mush' : 'meat';
  photoMenu(H, KT, F, hw, D, SHOP + ' · 自助取肉 · 按份计价', ITEMS, '冷柜自取 · 一份两块 · 生菜蘸料免费 · 走时自动结账', 'yakiniku', thumbsOf(T, KT, cvs, ITEMS, KD));
  F.b(0, D / 2 + .1, 2 * hw - .3, .04, D - .2, 0, floorW);
  for (const sg of [-1, 1]) F.b(sg * (hw - .2), D / 2 + .1, .04, 1.0, D - .3, 0, woodL);
  const picC = o => cvs(256, 256, (q, W) => {q.fillStyle = '#1e140f'; q.fillRect(0, 0, W, W); q.fillStyle = '#3a2a20'; q.beginPath(); q.ellipse(128, 140, 100, 70, 0, 0, 7); q.fill();
    for (let i = 0; i < 5; i++) {q.save(); q.translate(80 + i * 24, 130 + (i % 2) * 18); q.rotate(-.3 + i * .15); q.fillStyle = o.c0; q.fillRect(-26, -10, 52, 20); q.fillStyle = o.c1; q.fillRect(-26, -2, 52, 5); q.restore();}
    q.fillStyle = '#f4c66a'; q.font = `bold 34px ${H.FONT}`; q.textAlign = 'center'; q.fillText(o.n, 128, 236);});
  // 左墙三张竖版海报：正式图 ui/menu/yaki_poster_1..3.webp 到了自动换，没到先挂现画的
  posterSlots(H, KT, F, [ITEMS[0], ITEMS[1], ITEMS[3]].map((o, i) => ({u: -(hw - .25), v: 1.8 + i * 2.0, y: 2.0, ry: PI / 2, fb: picC(o)})), [1, 2, 3].map(i => `../assets/ui/menu/yaki_poster_${i}.webp`));
  // ---------- 桌子：长条桌中间嵌炭炉（四面炉壁、里面一层通红的炭块）+ 金属烤网，上面铜排烟罩 ----------
  const TB = [{u: -1.55, v: 2.55}, {u: -1.55, v: 5.45}], heats = [], GW = .5, GD = .3, GY = .8;
  const lump = new T.IcosahedronGeometry(.02, 0);
  for (const t of TB) {
    for (const e of [-1, 1]) {F.b(t.u + e * (GW / 2 + .43), t.v, .6, .05, .86, .7, woodL); F.b(t.u, t.v + e * (GD / 2 + .22), GW + .26, .05, .28, .7, woodL);}   // 桌面（中间留炉口）
    F.b(t.u, t.v, 1.5, .55, .6, 0, blackT);
    for (const e of [-1, 1]) {F.b(t.u + e * (GW / 2 + .07), t.v, .12, .012, GD + .26, .75, stoneM); F.b(t.u, t.v + e * (GD / 2 + .07), GW + .02, .012, .12, .75, stoneM);}   // 炉口石圈
    for (const e of [-1, 1]) {F.b(t.u + e * (GW / 2 + .01), t.v, .02, .2, GD + .04, .58, steel); F.b(t.u, t.v + e * (GD / 2 + .01), GW + .04, .2, .02, .58, steel);}  // 炉壁（不锈钢）
    F.b(t.u, t.v, GW, .01, GD, .6, soot);                                                           // 炉膛底
    for (const sv of [-1, 1]) {F.b(t.u, t.v + sv * .78, 1.6, .42, .38, 0, woodT); F.b(t.u, t.v + sv * .97, 1.6, .5, .06, .42, woodT);}
    // 圆杆交叉网一次实例绘制，网面最高处与食材底面齐平。
    const rack = new T.InstancedMesh(new T.CylinderGeometry(1,1,1,8),M('#7b7167',{roughness:.33}),33);
    const wire = new T.Object3D();
    for(let j=0;j<33;j++){
      const across=j>=23;
      wire.position.set(across?0:GW*(j/22-.5),GY-(across?.005:.0027),across?GD*((j-23)/9-.5):0);
      wire.rotation.set(across?0:PI/2,0,across?PI/2:0);wire.scale.set(.00265,across?GW:GD,.00265);
      wire.updateMatrix();rack.setMatrixAt(j,wire.matrix);
    }
    F.grp(t.u,t.v,0,0).add(rack);   // 烤网铁条
    for (const e of [-1, 1]) F.b(t.u, t.v + e * GD / 2, GW + .01, .012, .008, GY - .008, iron);
    F.c(t.u, t.v, .2, .14, 1.6, 1.75, copper, 20); F.c(t.u, t.v, .06, .06, 1.75, 3.2, copper, 12);
    F.c(t.u, t.v, .19, .19, 1.598, 1.602, M('#ffe2b0', {emissive: '#ffd08a', emissiveIntensity: 1.2}), 20);
    blk(k, ...F.p(t.u, t.v), 1.7, 2.3, F.r);
    const LG = F.grp(t.u, t.v, 0, 0);
    const coals = new T.InstancedMesh(lump, coalM, 46), q = new T.Object3D();                          // 炭块：一层随机摆放、随机转向
    for (let i = 0; i < 46; i++) {q.position.set((Math.random() - .5) * (GW - .05), .695 + Math.random() * .044, (Math.random() - .5) * (GD - .05)); q.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.scale.setScalar(.8 + Math.random() * .7); q.updateMatrix(); coals.setMatrixAt(i, q.matrix);}
    LG.add(coals);
    const pool = new T.Mesh(new T.PlaneGeometry(1.6, 1.0).rotateX(-PI / 2), KT.glow('#ffd9a0', .38)); pool.position.y = .752; pool.renderOrder = 3; LG.add(pool);
    const heat = new T.Mesh(new T.PlaneGeometry(GW, GD).rotateX(-PI / 2), KT.glow('#ff5a10', .9)); heat.position.y = .741; heat.renderOrder = 3; LG.add(heat);   // 炭火往上透的红光
    const heat2 = new T.Mesh(new T.PlaneGeometry(GW * .9, .2).rotateY(0), KT.glow('#ff8a3a', .25)); heat2.position.set(0, .72, -GD / 2 + .01); LG.add(heat2);   // 近侧炉壁内的红光
    heats.push(heat);
  }
  TB.forEach((t, i) => tableSet(H, KT, F, t.u, t.v, .75, {seats: i ? [-1, 1] : [1], dv: .33, end: -1, half: .72, drinks: ['beer', 'cola']}));   // v790 桌面：碗碟筷、纸巾盒、扫码牌、饮料
  // ---------- 玩家桌上：托盘（生肉）、生菜筐、三个蘸料碟、碗、筷子 ----------
  const P0 = TB[0], G = F.grp(P0.u, P0.v, 0, 0);   // 组内 x = u、z = v（相对玩家桌中心）；玩家坐在 -z 那边、朝 +z，右手边是 -x
  F.c(P0.u - .55, P0.v - .25, .06, .045, .75, .8, cream, 16);
  F.b(P0.u - .66, P0.v - .25, .012, .012, .22, .76, KT.metal('#b8bcc0', .25));
  const sauces = [['#4a2412', '包饭酱'], ['#c8a038', '香油盐'], ['#e8e0c8', '蒜片']];
  sauces.forEach(([c], i) => {F.c(P0.u - .2 + i * .14, P0.v - .3, .045, .035, .75, .765, cream, 16); F.c(P0.u - .2 + i * .14, P0.v - .3, .037, .037, .765, .767, M(c, {roughness: .2}), 16);});
  const tray = new T.Group(); tray.position.set(.62, .752, .05); G.add(tray);                          // 不锈钢托盘（左手边），上面摆没烤的生肉
  tray.add(enamelTray(T,KT));
  const basket = new T.Group(); basket.position.set(.62, .752, -.24); G.add(basket);                    // 竹筐生菜
  basket.add(new T.Mesh(new T.CylinderGeometry(.11, .085, .05, 16, 1, true).translate(0, .025, 0), M('#c9a467', {roughness: .7, side: T.DoubleSide})));
  const LF = lettuceLeaf(T, cvs), leaves = [];
  for (let i = 0; i < 6; i++) {const l = new T.Mesh(LF.g, LF.m); l.position.set((i % 3 - 1) * .03, .03 + i * .006, (Math.floor(i / 3) - .5) * .03); l.rotation.y = i * 1.1; l.rotation.x = .15; basket.add(l); leaves.push(l);}
  const wrapLeaf = new T.Mesh(LF.g, LF.m); wrapLeaf.visible = false; G.add(wrapLeaf);   // 包肉时手里那片
  // 后桌客人桌上的生肉和烤着的肉（静态）
  {const G2 = F.grp(TB[1].u, TB[1].v, 0, 0); [0, 1, 3, 2].forEach((ii, j) => {const o = ITEMS[ii], m = cookMat(T, o, o.pat, KT.env); m.userData.U.uA.value = .9 + j * .2; m.userData.U.uB.value = .4 + j * .3;
    const me = new T.Mesh(o.g, m); me.position.set(-.15 + j * .1, GY + o.y0, (j % 2 - .5) * .1); me.rotation.y = j; G2.add(me);});}
  // ---------- 冷柜、收银台、人 ----------
  const CU = hw - .5, CV0 = 2.9, CV1 = 6.9;
  fridge(ctx, H, KT, F, k, CU, CV0, CV1, ITEMS, '自 助 冷 柜 · 一份两块', KD);
  F.b(hw - 1.3, 1.25, 1.4, 1.0, .6, 0, M('#3a2418')); F.b(hw - 1.3, 1.25, 1.5, .05, .7, 1.0, stoneM);
  F.b(hw - 1.6, 1.2, .3, .22, .25, 1.05, blackT); blk(k, ...F.p(hw - 1.3, 1.25), 1.6, .9, F.r);
  standP(k, F, hw - 1.3, 1.85, PI, 1, '#2b1a14'); standP(k, F, .6, 4.1, -PI / 2, 1, '#a8261c');
  {const t = TB[1], Fa = at(...F.p(t.u, t.v - .78), F.r, F.y), Fb = at(...F.p(t.u, t.v + .78), F.r + PI, F.y); sitP(k, Fa, -.4, 0); sitP(k, Fa, .4, 0); sitP(k, Fb, 0, 0);}
  standP(k, F, -2.5, -1.0, .4, 1); standP(k, F, -3.2, -1.5, .5, 1);
  F.b(-1.7, -.85, 1.0, .4, .35, 0, redM); sitP(k, at(...F.p(-1.5, -.85), F.r + PI, F.y), 0, 0);

  // ---------- 烤网上的东西（动态） ----------
  // 六个格子：近排 1～3、远排 4～6，从玩家视角左到右（组内 +x 在玩家左手边）
  const SLOTS = []; for (const dz of [-.075, .075]) for (const dx of [.16, 0, -.16]) SLOTS.push([dx, dz]);
  const cur = new T.Mesh(new T.RingGeometry(.075, .085, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({color: '#ffd84a', transparent: true, opacity: .9, depthTest: false}));
  cur.renderOrder = 5; cur.visible = false; G.add(cur);
  const tongs = new T.Group(); for (const sx of [-1, 1]) {const a = new T.Mesh(new T.BoxGeometry(.012, .008, .26), KT.metal('#d8dbde', .2)); a.position.set(sx * .012, 0, -.13); a.rotation.y = sx * .05; tongs.add(a);}
  tongs.position.set(.36, .82, -.25); G.add(tongs); const TONG0 = tongs.position.clone();
  const SMK = puffs(T, cvs, G, 44, '#ece8e0', .07);
  const flare = new T.Mesh(new T.PlaneGeometry(.12, .12).rotateX(-PI / 2), KT.glow('#ffb04a', 0)); flare.position.y = .7; G.add(flare);   // 肥油滴下去，炭火呼地一亮
  const sizzle = noiseLoop(ctx, 'sizzle');
  const S = {tray: [], grill: Array(6).fill(null), sel: 0, tsel: 0, seated: false, tab: [], ate: 0, burnt: 0, wasted: 0, wraps: 0, wrap: false, leaves: 6, anim: null, kick: 0, fl: 0, took: 0, put: 0, flips: 0, ateAll: 0, wrapsAll: 0, paid: 0};
  const mkPiece = o => {const m = cookMat(T, o, o.pat, KT.env), me = new T.Mesh(o.g, m); return {o, m: me, U: m.userData.U, a: 0, b: 0};};   // a = 贴网那面，b = 朝上那面
  const paint = pc => {pc.U.uA.value = pc.a; pc.U.uB.value = pc.b; const s = 1 - .1 * Math.min(1, Math.max(pc.a, pc.b)); pc.m.scale.set(s, 1 + (1 - s), s);};   // 熟了略缩、略厚
  const trayDraw = () => {while (tray.children.length > 1) tray.remove(tray.children[1]);
    S.tray.slice(0, 10).forEach((id, i) => {const pc = mkPiece(byId[id]);
      const col=i%3;
      pc.m.position.set(S.tray.length===1?0:(col-1)*.096,.006 + pc.o.y0 + Math.floor(i / 3) * .013, -.028+Math.floor(i/3)*.023);
      pc.m.rotation.y = 1.39+.14*col; tray.add(pc.m);});};
  const trayKinds = () => {const c = {}; for (const id of S.tray) c[id] = (c[id] || 0) + 1; return Object.keys(c).map(id => ({id, n: c[id]}));};
  const lvl = d => d < .35 ? '生' : d < .85 ? '半生' : d < 1.5 ? '熟了' : d < 1.9 ? '有点焦' : '焦了';
  const hudDraw = () => {if (!S.seated) return; const tk = trayKinds(); if (S.tsel >= tk.length) S.tsel = 0;
    const pc = S.grill[S.sel], st = pc ? `${pc.o.n}：朝上那面${lvl(pc.b)}、贴网那面${lvl(pc.a)}` : '空格子';
    H.hud(`${SHOP} · 第 ${S.sel + 1} 格：${st}${S.wrap ? ' · 【生菜包着吃】' : ''}`, `托盘：${tk.length ? tk.map((t, i) => (i === S.tsel ? '【' : '') + byId[t.id].n + '×' + t.n + (i === S.tsel ? '】' : '')).join(' ') : '空（去冷柜取）'}　·　←→↑↓/1~6 选格　Q/E 换食材　空格 上网/翻面　R 吃　T 生菜包肉　F 起身`);};
  const tongTo = (s, cb) => {const [dx, dz] = SLOTS[s]; S.anim = {t: 0, from: TONG0.clone(), to: new T.Vector3(dx + .02, GY + .06, dz - .12), cb};};
  const put = () => {const s = S.sel, pc = S.grill[s];
    if (pc) {tongTo(s, () => {[pc.a, pc.b] = [pc.b, pc.a]; paint(pc); pc.flip = .3; S.flips++; S.kick = .5; say(`翻面：${pc.o.n}`, `朝上那面${lvl(pc.b)}${pc.b > .6 ? '，烤网印出来了' : ''}`);}); return;}
    const tk = trayKinds(); if (!tk.length) {say('托盘是空的', '去右边冷柜取肉和菜（按 F）'); return;}
    if (S.tsel >= tk.length) S.tsel = 0; const id = tk[S.tsel].id; S.tray.splice(S.tray.indexOf(id), 1); trayDraw();
    tongTo(s, () => {const p = mkPiece(byId[id]); paint(p); const [dx, dz] = SLOTS[s]; p.m.position.set(dx, GY + p.o.y0, dz); p.m.rotation.y = (Math.random() - .5) * .3; G.add(p.m); S.grill[s] = p; S.kick = 1; S.put++; blip(ctx, 180, .03, .15, 'triangle');});};
  const eat = () => {const s = S.sel, pc = S.grill[s]; if (!pc) {say('这格是空的', '选一格有肉的再按 R'); return;}
    const lo = Math.min(pc.a, pc.b), hi = Math.max(pc.a, pc.b);
    if (lo < .85) {say(`${pc.o.n}还没熟`, lo === pc.a ? '贴网那面还要烤一会儿' : '朝上那面还是生的，翻个面（空格）'); return;}
    const wrap = S.wrap && S.leaves > 0;
    tongTo(s, () => {G.remove(pc.m); S.grill[s] = null; let k2 = 1, m;
      if (hi > 1.9) {k2 = .3; m = ['烤焦了，有点苦', '下次早点翻面']; S.burnt++;} else if (lo >= 1 && hi <= 1.5) {k2 = 1.2; m = ['外焦里嫩，刚刚好', '蘸一口酱，香'];} else m = ['熟了，挺香', '再嫩一点更好'];
      S.ateAll++; if (wrap) {S.wrapsAll++; S.leaves--; leaves[S.leaves].visible = false; S.wraps++; k2 += .25; m[1] = '生菜包着，抹点包饭酱，解腻'; wrapLeaf.visible = true; wrapLeaf.position.set(.1, .9, -.3); wrapLeaf.userData.t = .6;
        if (!S.leaves) setTimeout(() => {S.leaves = 6; leaves.forEach(l => l.visible = true); say('服务员：生菜给您添上了', '生菜、蘸料免费续');}, 2500);}
      const r = buy({n: '烤肉·' + pc.o.n, p: 0, st: Math.round(pc.o.st * k2), kind: 'food', id: 'yk_' + pc.o.id, d: (w.where || '') + ' ' + SHOP + '，自己烤的'}); S.ate++;
      say(`${wrap ? '生菜包' : '吃了一块'}${pc.o.n}`, m.join(' · ') + (r && r.gain ? ` · 体力 +${r.gain}` : '')); blip(ctx, 880);});};
  const keyFn = e => {const c = e.code, m = /^(?:Digit|Numpad)([1-6])$/.exec(c);
    if (c === 'KeyF' || c === 'Escape') {stand(); return true;}
    if (S.anim) return true;
    if (m) S.sel = +m[1] - 1; else if (c === 'ArrowLeft') S.sel = S.sel % 3 ? S.sel - 1 : S.sel + 2; else if (c === 'ArrowRight') S.sel = S.sel % 3 < 2 ? S.sel + 1 : S.sel - 2;
    else if (c === 'ArrowUp' || c === 'ArrowDown') S.sel = (S.sel + 3) % 6;
    else if (c === 'KeyQ') S.tsel = Math.max(0, S.tsel - 1); else if (c === 'KeyE') S.tsel = S.tsel + 1 >= trayKinds().length ? 0 : S.tsel + 1;
    else if (c === 'KeyT') {S.wrap = !S.wrap; say(S.wrap ? '生菜包肉：开' : '生菜包肉：关', S.wrap ? `吃的时候用生菜包着（筐里还有 ${S.leaves} 片）` : '直接蘸酱吃');}
    else if (c === 'Space') put(); else if (c === 'KeyR') eat(); else if (/^Key[WASD]$/.test(c)) return true; else return false;
    hudDraw(); return true;};
  function stand() {S.seated = false; cur.visible = false; H.setGame(null); H.getUp();}
  const sitDown = () => {const [lx, lz] = F.p(P0.u, P0.v - .62), [ox, oz] = F.p(P0.u + 1.15, P0.v - 1.05), [fx, fz] = [Math.sin(F.r), Math.cos(F.r)];
    H.seat(k, lx, lz, -.5, [fx, fz], [ox, oz], 'sit', {pitch: -.5}); S.seated = true; cur.visible = true; H.setGame({kind: 'yakiniku', S, key: keyFn}); hudDraw();
    if (!S.tray.length && !S.grill.some(Boolean)) say('先去冷柜取肉', '右边那排亮灯的冷柜，按 F');};
  const take = o => {if (S.tray.length >= 16) {say('托盘放不下了', '先烤一些吃掉'); return;}
    const r = buy({n: SHOP + '·' + o.n, p: o.p, where: w.where}); if (!r.ok) return;
    S.tray.push(o.id, o.id); S.tab.push({n: o.n, p: o.p}); S.took++; trayDraw(); say(`取了一份${o.n}`, `¥${o.p} · 托盘里 ${S.tray.length} 块 · 回桌子按 F 坐下烤`); blip(ctx, 740);};
  ia(k, F, CU - .9, (CV0 + CV1) / 2, 2.2, () => ['取肉和菜', '自助冷柜 · 一份两块 · 按份计价'],
    () => H.openMenu('自助冷柜 · 选一份（两块）', ITEMS.map(o => ({n: o.n, art:menuUrl('yakiniku',o.id), sub: `¥${o.p} / 份`, act: () => take(o)})), `托盘里 ${S.tray.length} 块 · 钱当场付，走时出小票`));
  ia(k, F, P0.u + .4, P0.v - 1.0, 1.6, () => ['坐下烤肉', S.tray.length ? `托盘里 ${S.tray.length} 块` : '先去冷柜取肉'], sitDown);
  ia(k, F, hw - 1.3, 1.9, 1.4, () => ['问问店员', '收银台'], () => say('店员：欢迎光临', '肉和菜在右边冷柜自己拿，一份两块；生菜、蘸料免费；走的时候给您出小票'));
  function checkout() {
    const left = S.grill.filter(Boolean).length; S.wasted += left; S.grill.forEach((pc, i) => {if (pc) {G.remove(pc.m); S.grill[i] = null;}});
    if (!S.tab.length) return;
    receipt(ctx, H, w, SHOP, S.tab, `吃了 ${S.ate} 块${S.wraps ? `（生菜包了 ${S.wraps} 块）` : ''}${S.burnt ? ` · 烤焦 ${S.burnt} 块` : ''}${S.wasted ? ` · 网上剩 ${S.wasted} 块没吃` : ''}${S.tray.length ? ` · 托盘里还有 ${S.tray.length} 块（已付，下次来接着烤）` : ''}`);
    S.tab = []; S.ate = 0; S.burnt = 0; S.wasted = 0; S.wraps = 0; S.paid++;
  }
  const door = doorWatch(ctx, F, w, toL, checkout);
  const TUT = foodTutorial(ctx, 'yakiniku', SHOP, [
    {t: '去冷柜取肉', x: '右边亮灯的冷柜，走过去按 F，选一份（两块）。按份当场付钱。', k: ['F', '1～8'], ok: () => S.took > 0},
    {t: '回桌边坐下', x: '走到前面那张炭炉桌旁，按 F 坐下，镜头会对着烤网。', k: ['F'], ok: () => S.seated || S.put > 0},
    {t: '把肉夹上烤网', x: '←→↑↓ 或 1～6 选一个格子（黄圈），Q / E 换托盘里的食材，按空格夹上去。', k: ['←→↑↓', 'Q', 'E', '空格'], ok: () => S.put > 0},
    {t: '等贴网那面熟了再翻面', x: '贴着网的那面先熟：变金黄、出烤网印。看顶上的提示「贴网那面熟了」，选中它按空格翻面。别等太久，会焦。', k: ['空格'], ok: () => S.flips > 0},
    {t: '两面都熟了就吃', x: '两面都熟（提示都是「熟了」），按 R 夹到碗里吃。生的不让吃，焦的苦、回体力少。', k: ['R'], ok: () => S.ateAll > 0},
    {t: '生菜包肉（可选）', x: '按 T 打开「生菜包着吃」，再按 R：用生菜包着吃，回的体力更多。', k: ['T', 'R'], ok: () => S.wrapsAll > 0, opt: true},
    {t: '吃完走出店门', x: '起身（F）走出店门，会自动结账，弹出小票。', k: ['F'], ok: () => S.paid > 0}],
    () => door.inside || S.seated);
  // ---------- 每帧：烤、滋滋声、油烟、炭火、夹子 ----------
  const hood = new T.Vector3(0, 0, 0);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .1);
    const inside = door.tick(S.seated); TUT.tick(dt);
    const n = S.grill.filter(Boolean).length;
    sizzle.set(inside && n ? Math.min(.09, .025 + n * .01 + S.kick * .06) : 0);
    if (!n && !S.anim && !S.seated && !SMK.any()) return;
    S.kick = Math.max(0, S.kick - dt * 1.5);
    let fat = 0;
    for (const pc of S.grill) if (pc) {pc.a += dt / pc.o.t; pc.b += dt / (pc.o.t * 7); paint(pc); if (pc.o.fat && pc.a > .3 && pc.a < 1.8) fat++;
      if (pc.flip > 0) {pc.flip -= dt; const k2 = (.3 - pc.flip) / .3; pc.m.position.y = GY + pc.o.y0 + Math.sin(k2 * PI) * .06; pc.m.rotation.x = k2 * PI * 2 * (pc.flip > 0 ? 1 : 0);} else pc.m.rotation.x = 0;}
    // 油烟：从烤着的格子往上冒，越往上越往排烟罩里收；焦的发灰
    if (n && Math.random() < dt * (3 + n * 1.2 + S.kick * 14)) {const ids = S.grill.map((p, j) => p ? j : -1).filter(j => j >= 0), s = ids[Math.floor(Math.random() * ids.length)], pc = S.grill[s], [x, z] = SLOTS[s], burn = Math.max(pc.a, pc.b) > 1.6;
      SMK.emit(x + (Math.random() - .5) * .08, GY + .06, z + (Math.random() - .5) * .05, {a: burn ? .32 : .16, color: burn ? '#6a625a' : '#efebe2', vy: .35, life: 2.4, to: hood});}
    SMK.tick(dt, ctx.camera);
    // 炭火：一闪一闪；肥肉滴油时炭火呼地一亮
    S.fl -= dt; if (fat && Math.random() < dt * fat * .6) {S.fl = .35; const ids = S.grill.map((p, j) => p && p.o.fat ? j : -1).filter(j => j >= 0), [x, z] = SLOTS[ids[Math.floor(Math.random() * ids.length)]]; flare.position.set(x, .7, z); S.kick = Math.max(S.kick, .6);}
    flare.material.opacity = Math.max(0, S.fl) * 2;
    {const fl = Math.sin(performance.now() / 260) * .15 + Math.random() * .1; coalM.emissiveIntensity = 1.6 + fl; heats[0].material.opacity = .85 + fl;}
    if (wrapLeaf.visible) {wrapLeaf.userData.t -= dt; wrapLeaf.position.y += dt * .3; if (wrapLeaf.userData.t <= 0) wrapLeaf.visible = false;}
    if (S.anim) {const a = S.anim; a.t += dt / .32; const t = Math.min(1, a.t), e = t < .5 ? t * 2 : 2 - t * 2; tongs.position.lerpVectors(a.from, a.to, e * e * (3 - 2 * e));
      if (a.t >= .5 && a.cb) {const cb = a.cb; a.cb = null; cb(); hudDraw();} if (a.t >= 1) {S.anim = null; tongs.position.copy(TONG0);}}
    if (S.seated) {const [x, z] = SLOTS[S.sel]; cur.position.set(x, GY + .055, z); cur.material.opacity = .65 + Math.sin(performance.now() / 160) * .25; hudDraw();}
  });
  hood.set(0, 1.6, 0);
  return {S, ITEMS, take, sitDown, stand, put, eat, checkout, F, TB, SLOTS, G, TUT};
}

// ======================= 火锅店 =======================
// 汤面：顶点按时间起伏（翻滚），片元里画漂着的油花、辣椒碎（红油）或葱花枸杞（清汤）、翻滚处的白沫；粗糙度低、挂环境图，有油亮的反光
export function soupMat(T, env, red, UT) {
  const U = {uT: UT, uRed: {value: red ? 1 : 0}, uBoil: {value: 1}, uSoup: {value: new T.Color(red ? '#a8200f' : '#e9dcb0')}, uOil: {value: new T.Color(red ? '#f0641a' : '#f6e6a8')}};
  const m = new T.MeshStandardMaterial({color: '#ffffff', roughness: .12, metalness: 0, envMap: env, envMapIntensity: 1.1});
  m.userData.toy = true; m.userData.noFinish = true; m.userData.U = U;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    const H21 = 'float sH21(vec2 p){return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);}';
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT, uBoil; varying vec2 vS;\n${H21}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vS = position.xz;
float sh0 = sin(position.x * 70. + uT * 7.) * sin(position.z * 63. - uT * 6.) * .0022;
for (int i = 0; i < 4; i++) {float fi = float(i); vec2 c = vec2(sin(uT * (.7 + fi * .3) + fi * 2.), cos(uT * (.6 + fi * .2) + fi)) * .09; float r = length(position.xz - c); sh0 += exp(-r * r * 900.) * (.006 + .004 * sin(uT * 9. + fi)) ;}
transformed.y += sh0 * uBoil;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform float uT, uRed, uBoil; uniform vec3 uSoup, uOil; varying vec2 vS;
${H21}
float sSpots(vec2 p, float cs, float r, float sp) {vec2 g = floor(p / cs), f = fract(p / cs); float m = 0.;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {vec2 o = vec2(float(i), float(j)); float h = sH21(g + o);
    vec2 c = o + .5 + .33 * vec2(sin(uT * sp + h * 6.3), cos(uT * sp * .8 + h * 4.1)); float rr = r * (.5 + h); m = max(m, 1. - smoothstep(rr * .55, rr, length(f - c)));}
  return m;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec3 sc = uSoup;
  float o1 = sSpots(vS, .04, .2, .5), o2 = sSpots(vS + 3., .07, .28, .35);
  sc = mix(sc, uOil, max(o1 * .7, o2) * (uRed > .5 ? .55 : .45));
  float fl = sSpots(vS + 7., .03, .12, .15);
  sc = mix(sc, uRed > .5 ? vec3(.38, .04, .02) : vec3(.28, .58, .16), fl * .55);
  float fz = sSpots(vS + 11., .013, .3, 3.) * uBoil;
  sc = mix(sc, vec3(1., .95, .86), fz * (uRed > .5 ? .18 : .45));
  diffuseColor.rgb = sc;`);
  };
  m.customProgramCacheKey = () => 'mallfood-soup';
  return m;
}
export function makeHotpot(ctx, H, F, w) {
  const {THREE: T, cvs, blk, ia, standP, sitP, say, buy, at, toL} = H;
  const KT = foodKit(T, ctx.renderer, cvs), {M, texM} = KT, PI = Math.PI;
  const k = w.k, hw = w.hw, D = w.D || 7.6, SHOP = w.name || '川味火锅';
  const BASES = [{id: 'yy', n: '鸳鸯锅', p: 48, sides: [1, 0], d: '一半红油、一半清汤'}, {id: 'red', n: '红油锅', p: 38, sides: [1, 1], d: '牛油红汤，麻辣'}, {id: 'clear', n: '清汤锅', p: 30, sides: [0, 0], d: '菌菇清汤，不辣'}];
  // t：煮熟要几秒；float：熟了浮起来多高（0～1）
  const ITEMS = [
    {id: 'feiniu', n: '肥牛', p: 22, t: 7, st: 6, r0: '#c23a44', r1: '#f3dcd6', c0: '#8c6a5a', c1: '#e4d2c4', geo: () => new T.CylinderGeometry(.016, .016, .06, 12).rotateZ(PI / 2), fl: .6},
    {id: 'yangrou', n: '羊肉卷', p: 20, t: 8, st: 6, r0: '#b84a4e', r1: '#f0e2da', c0: '#7c6052', c1: '#dbcaba', geo: () => new T.CylinderGeometry(.015, .015, .055, 12).rotateZ(PI / 2), fl: .6},
    {id: 'maodu', n: '毛肚', p: 25, t: 6, st: 5, r0: '#4a4a46', r1: '#6c6c64', c0: '#8a8676', c1: '#aaa492', geo: () => new T.BoxGeometry(.07, .005, .05), fl: .8},
    {id: 'xiahua', n: '虾滑', p: 18, t: 25, st: 5, r0: '#c4a4a6', r1: '#d6bebc', c0: '#f2c6b4', c1: '#fbe6dc', geo: () => new T.SphereGeometry(.02, 12, 8).scale(1.2, .8, 1), fl: .5},
    {id: 'yaxue', n: '鸭血', p: 10, t: 30, st: 4, r0: '#5a1414', r1: '#6c1e1a', c0: '#5c2c22', c1: '#6e3c30', geo: () => new T.BoxGeometry(.035, .03, .035), fl: .25},
    {id: 'doufu', n: '豆腐', p: 6, t: 35, st: 3, r0: '#f6f2e6', r1: '#ece6d6', c0: '#efdeb4', c1: '#e2cea0', geo: () => new T.BoxGeometry(.04, .03, .04), fl: .3},
    {id: 'tudou', n: '土豆片', p: 6, t: 40, st: 3, r0: '#efe2b0', r1: '#e4d49c', c0: '#e8c676', c1: '#d6ae5e', geo: () => new T.CylinderGeometry(.03, .03, .006, 18), fl: .45},
    {id: 'wawacai', n: '娃娃菜', p: 8, t: 22, st: 3, r0: '#b6d676', r1: '#f2f4e0', c0: '#7a9a3a', c1: '#d6daac', geo: () => new T.BoxGeometry(.08, .006, .04), fl: .7},
    {id: 'jinzhen', n: '金针菇', p: 8, t: 18, st: 3, r0: '#f4eed8', r1: '#e0d8be', c0: '#e0d0a6', c1: '#c8b888', geo: () => new T.CylinderGeometry(.012, .016, .07, 10).rotateZ(PI / 2), fl: .55},
    {id: 'yuwan', n: '鱼丸', p: 12, t: 35, st: 4, r0: '#f2f0ea', r1: '#e8e6de', c0: '#fbf8f0', c1: '#efe8dc', geo: () => new T.SphereGeometry(.017, 12, 8), fl: .6}];
  const byId = Object.fromEntries(ITEMS.map(o => [o.id, o]));
  for (const o of ITEMS) {o.g = deliCut(T,o.id,o.geo); o.g.computeBoundingBox(); o.h = o.g.boundingBox.max.y - o.g.boundingBox.min.y; o.pat = patTex(T, cvs, o.id); o.mk = 0; o.ch = 0; o.tint = '#ff8a5a';}
  // ---------- 装修：红色调、木格屏风、大理石台面 ----------
  const woodT = KT.wood('#4a2a1c', '#1e0e08', {r: .55}), woodL = KT.wood('#8a3a24', '#3a140a', {r: .45, coat: .6});
  const floorS = KT.stone('#3a3634', {rx: 4, ry: 4}), marble = KT.stone('#d8d2c8');
  const steel = KT.metal('#dfe2e5', .14, 1.2), copper = KT.metal('#d0844e', .2, 1.2), blackT = M('#1d1d20', {roughness: .5, emissiveIntensity: .05}), redM = M('#9c1c14', {emissiveIntensity: .2}), cream = KT.glaze('#f3ece0');
  const KIND = {feiniu: 'roll', yangrou: 'roll', maodu: 'tripe', xiahua: 'paste', yaxue: 'cube', doufu: 'cube', tudou: 'slice', wawacai: 'cabbage', jinzhen: 'enoki', yuwan: 'ball'}, KD = o => KIND[o.id] || 'meat';
  photoMenu(H, KT, F, hw, D, SHOP + ' · 锅底 + 自选菜品', [...BASES, ...ITEMS], '锅底 ¥30～48 · 菜品柜自取 · 一份三块 · 蘸料台免费 · 走时自动结账', 'hotpot', thumbsOf(T, KT, cvs, [...BASES, ...ITEMS], o => o.sides ? 'pot' : KD(o)), {bg: '#2a0e0a', board: '#5a1a14'});
  F.b(0, D / 2 + .1, 2 * hw - .3, .03, D - .2, 0, floorS);
  for (const sg of [-1, 1]) F.b(sg * (hw - .2), D / 2 + .1, .04, 1.1, D - .3, 0, woodL);
  // 侧墙红灯笼
  for (let i = 0; i < 3; i++) {F.c(-(hw - .5), 1.8 + i * 2, .16, .16, 2.1, 2.45, M('#d22a1a', {emissive: '#ff5030', emissiveIntensity: .6}), 14); F.c(-(hw - .5), 1.8 + i * 2, .1, .1, 2.45, 2.5, M('#e8b040'), 10);}
  // ---------- 桌子：大理石方桌，中间嵌锅（玩家桌不锈钢鸳鸯锅，后桌铜锅），上面吊灯 ----------
  const potM = (c, r) => KT.tag(new T.MeshStandardMaterial({color: c, metalness: .65, roughness: r, envMap: KT.env, envMapIntensity: 1.5, side: T.DoubleSide})), potS = potM('#eceef0', .2), potC = potM('#dc8a52', .24);
  const TB = [{u: -1.4, v: 2.6, m: potS}, {u: -1.4, v: 5.4, m: potC}], PR = .17, SY = .84, PY = .772, UT = {value: 0};
  const lathe = new T.LatheGeometry([[PR + .004, .1], [PR + .001, .05], [PR - .002, .012], [PR - .016, 0], [0, 0]].map(([x, y]) => new T.Vector2(x, y)), 48);   // 锅壁 10 厘米高
  const pots = [];
  for (const t of TB) {
    F.b(t.u, t.v, 1.1, .05, 1.0, .72, marble); F.b(t.u, t.v, .9, .72, .8, 0, blackT);
    for (const sv of [-1, 1]) {F.b(t.u, t.v + sv * .72, 1.0, .44, .36, 0, woodT); F.b(t.u, t.v + sv * .9, 1.0, .5, .06, .44, woodT);}
    blk(k, ...F.p(t.u, t.v), 1.2, 2.2, F.r);
    const LG = F.grp(t.u, t.v, 0, 0), pot = new T.Mesh(lathe, t.m); pot.position.y = PY; LG.add(pot);
    {const rim = new T.Mesh(new T.TorusGeometry(PR + .006, .007, 8, 56).rotateX(PI / 2), t.m); rim.position.y = PY + .1; LG.add(rim);   // 锅沿一圈加厚
      for (const sd of [-1, 1]) {const ear = new T.Mesh(new T.TorusGeometry(.022, .005, 6, 12, PI).rotateX(PI / 2), t.m); ear.position.set(0, PY + .085, sd * (PR + .025)); ear.rotation.y = sd > 0 ? 0 : PI; LG.add(ear);}   // 两边锅耳
      const ind = new T.Mesh(new T.CylinderGeometry(.27, .27, .006, 48), KT.tag(new T.MeshPhysicalMaterial({color: '#0c0c0e', roughness: .08, clearcoat: 1, clearcoatRoughness: .05, envMap: KT.env, envMapIntensity: 1.2}))); ind.position.y = .771; LG.add(ind);   // 桌面嵌的电磁炉（黑玻璃面板）
      const glowR = new T.Mesh(new T.RingGeometry(.2, .214, 48).rotateX(-PI / 2), KT.glow('#ff4a1a', .8)); glowR.position.y = .7745; LG.add(glowR);
      const knob = new T.Mesh(new T.CylinderGeometry(.018, .018, .012, 16), KT.metal('#c8ccd0', .2)); knob.position.set(0, .78, -.24); LG.add(knob);}
    {const dv = new T.Mesh(new T.BoxGeometry(.006, .095, PR * 2 + .004), t.m); dv.position.y = PY + .0505; LG.add(dv);}   // 鸳鸯隔板立起来，顶到锅沿   // 鸳鸯锅中间的隔板
    const sides = t === TB[0] ? [1, 0] : [1, 1], soups = [];
    for (let s = 0; s < 2; s++) {const g = new T.RingGeometry(.001, PR - .002, 40, 10, s ? PI / 2 : -PI / 2, PI).rotateX(-PI / 2); const sm = soupMat(T, KT.env, !!sides[s], UT); const me = new T.Mesh(g, sm); me.position.y = SY; LG.add(me); soups.push(me);}
    F.c(t.u, t.v, .02, .02, 1.75, 3.2, M('#222'), 6); F.c(t.u, t.v, .22, .05, 1.55, 1.75, M('#2a1a12', {roughness: .4}), 20);   // 吊灯
    F.c(t.u, t.v, .2, .2, 1.548, 1.552, M('#ffe2b0', {emissive: '#ffd08a', emissiveIntensity: 1.3}), 20);
    const pool = new T.Mesh(new T.PlaneGeometry(1.1, 1.0).rotateX(-PI / 2), KT.glow('#ffe0b0', .4)); pool.position.y = .772; pool.renderOrder = 3; LG.add(pool);
    pots.push({LG, soups, sides});
  }
  TB.forEach((t, i) => tableSet(H, KT, F, t.u, t.v, .77, {seats: i ? [-1, 1] : [1], dv: .36, du: [-.22, .22], end: -1, half: .45, drinks: ['tea', 'cola']}));
  // 后桌客人锅里漂着的菜（静态）
  {const G2 = pots[1].LG; ['feiniu', 'doufu', 'wawacai', 'yuwan', 'tudou'].forEach((id, j) => {const o = byId[id], m = cookMat(T, o, o.pat, KT.env); m.userData.U.uA.value = m.userData.U.uB.value = 1.2; m.userData.U.uTk.value = .5;
    const me = new T.Mesh(o.g, m), a = j * 1.3; me.position.set(Math.cos(a) * .09, SY - o.h * .2, Math.sin(a) * .09); me.rotation.y = a; G2.add(me);});}
  // 玩家桌：菜盘、蘸料碗、漏勺、碗筷
  const P0 = TB[0], G = pots[0].LG;
  F.c(P0.u - .32, P0.v - .3, .06, .045, .77, .82, cream, 16); F.c(P0.u - .14, P0.v - .32, .045, .035, .77, .79, cream, 16); F.c(P0.u - .14, P0.v - .32, .038, .038, .79, .792, M('#8a5a2a', {roughness: .2}), 16);
  const plates = new T.Group(); plates.position.set(.36, .775, 0); G.add(plates);                       // 菜盘（左手边），点了什么就摆什么
  const ladle = new T.Group(); {const b = new T.Mesh(new T.SphereGeometry(.035, 16, 8, 0, PI * 2, PI / 2, PI / 2), steel); b.material.side = T.DoubleSide; const h = new T.Mesh(new T.CylinderGeometry(.005, .005, .3, 6).rotateX(PI / 2).translate(0, .02, -.17), steel); ladle.add(b, h);}
  ladle.position.set(-.34, .8, -.26); G.add(ladle); const LAD0 = ladle.position.clone();
  // ---------- 菜品柜、蘸料台、收银台、人 ----------
  const CU = hw - .5, CV0 = 2.9, CV1 = 6.9;
  fridge(ctx, H, KT, F, k, CU, CV0, CV1, ITEMS, '菜 品 柜 · 一份三块', KD);
  sauceBar(H, KT, F, k, 1.0, D - .7, {base: woodL, top: marble});   // 蘸料台：八格调料、小勺、碗碟架
  F.b(hw - 1.3, 1.25, 1.4, 1.0, .6, 0, M('#3a1a14')); F.b(hw - 1.3, 1.25, 1.5, .05, .7, 1.0, marble); blk(k, ...F.p(hw - 1.3, 1.25), 1.6, .9, F.r);
  standP(k, F, hw - 1.3, 1.85, PI, 1, '#9c1c14'); standP(k, F, .4, 4.0, -PI / 2, 1, '#9c1c14');
  {const t = TB[1], Fa = at(...F.p(t.u, t.v - .72), F.r, F.y), Fb = at(...F.p(t.u, t.v + .72), F.r + PI, F.y); sitP(k, Fa, -.3, 0); sitP(k, Fa, .3, 0); sitP(k, Fb, 0, 0);}
  standP(k, F, 2.4, -1.1, -.4, 1);

  // ---------- 动态：汤翻滚、气泡、蒸汽、下锅的菜 ----------
  const STEAM = puffs(T, cvs, G, 36, '#ffffff', .09), STEAM2 = puffs(T, cvs, pots[1].LG, 14, '#ffffff', .09);
  const boil = noiseLoop(ctx, 'boil');
  const bub = new T.InstancedMesh(new T.SphereGeometry(.006, 8, 6, 0, PI * 2, 0, PI / 2), KT.glaze('#fff4dc'), 40), BUB = [], q = new T.Object3D();
  for (let i = 0; i < 40; i++) BUB.push({t: Math.random(), x: 0, z: 0, s: 1}); G.add(bub);
  const ring = new T.Mesh(new T.RingGeometry(PR - .012, PR - .002, 32, 1, -PI / 2, PI).rotateX(-PI / 2), new T.MeshBasicMaterial({color: '#ffd84a', transparent: true, opacity: .8, depthTest: false}));
  ring.renderOrder = 5; ring.visible = false; ring.position.y = SY + .01; G.add(ring);
  const S = {base: null, side: 0, plate: [], psel: 0, pot: [], seated: false, tab: [], ate: 0, old: 0, sauce: false, anim: null, took: 0, drops: 0, ateAll: 0, paid: 0};
  const sideX = s => s === 0 ? 1 : -1;   // 0 = 玩家左手边（组内 +x），1 = 右手边
  const mkPiece = o => {const m = cookMat(T, o, o.pat, KT.env), me = new T.Mesh(o.g, m); return {o, m: me, U: m.userData.U, d: 0};};
  const dishGeo=new T.LatheGeometry([[0,-.004],[.048,-.004],[.062,.008],[.059,.012],[.046,.004],[0,.004]].map(([x,y])=>new T.Vector2(x,y)),32);
  const plateDraw = () => {while (plates.children.length) plates.remove(plates.children[0]);
    const kinds = plateKinds(); kinds.slice(0, 6).forEach((kd, i) => {const pg = new T.Group(); pg.position.set((i % 2) * .13, 0, -.16 + Math.floor(i / 2) * .14); plates.add(pg);
      pg.add(new T.Mesh(dishGeo,cream)); for (let j = 0; j < Math.min(3, kd.n); j++) {const pc = mkPiece(byId[kd.id]); pc.m.position.set(0, .005 + pc.o.h / 2, (j - (Math.min(3,kd.n)-1)*.5) * .032); pc.m.rotation.y = (j-1)*.105; pg.add(pc.m);}});};
  const plateKinds = () => {const c = {}; for (const id of S.plate) c[id] = (c[id] || 0) + 1; return Object.keys(c).map(id => ({id, n: c[id]}));};
  const lvl = d => d < .4 ? '生' : d < 1 ? '快熟了' : d < 1.8 ? '熟了' : d < 2.6 ? '有点老' : '煮老了';
  const sideName = s => S.base ? (BASES.find(b => b.id === S.base).sides[s] ? '红油' : '清汤') : '';
  const hudDraw = () => {if (!S.seated) return; const pk = plateKinds(); if (S.psel >= pk.length) S.psel = 0;
    const inSide = S.pot.filter(p => p.side === S.side), best = pickBest(S.side);
    H.hud(`${SHOP} · ${S.base ? `${S.side ? '右边' : '左边'}${sideName(S.side)}：${inSide.length ? inSide.map(p => p.o.n + (p.d >= 1 ? '✓' : '')).join(' ') : '空'}${best ? ` · 能吃：${best.o.n}（${lvl(best.d)}）` : ''}` : '先点锅底'}${S.sauce ? ' · 蘸料已调' : ''}`,
      `菜盘：${pk.length ? pk.map((t, i) => (i === S.psel ? '【' : '') + byId[t.id].n + '×' + t.n + (i === S.psel ? '】' : '')).join(' ') : '空（去菜品柜取）'}　·　←→ 选左右锅　Q/E 换菜　空格 下锅　R 捞起来吃　F 起身`);};
  const pickBest = s => {let b = null; for (const p of S.pot) if (p.side === s && p.d >= 1 && (!b || Math.abs(p.d - 1.4) < Math.abs(b.d - 1.4))) b = p; return b;};
  const ladTo = (x, z, cb) => {S.anim = {t: 0, from: LAD0.clone(), to: new T.Vector3(x, SY + .03, z), cb};};
  const chooseBase = () => H.openMenu('点锅底', BASES.map(b => ({n: b.n, art:menuUrl('hotpot',b.id), sub: `¥${b.p} · ${b.d}`, act: () => {
    const r = buy({n: SHOP + '·' + b.n, p: b.p, where: w.where}); if (!r.ok) return; S.base = b.id; S.tab.push({n: b.n, p: b.p});
    b.sides.forEach((rd, i) => {const U = pots[0].soups[i].material.userData.U; U.uRed.value = rd; U.uSoup.value.set(rd ? '#a8200f' : '#e9dcb0'); U.uOil.value.set(rd ? '#f0641a' : '#f6e6a8');});
    say(`上锅：${b.n}`, '锅开了，菜品柜取菜，回来按空格下锅'); blip(ctx, 520); hudDraw();}})), '一桌一锅，锅底只点一次');
  const drop = () => {if (!S.base) {chooseBase(); return;} const pk = plateKinds(); if (!pk.length) {say('菜盘是空的', '去右边菜品柜取菜（按 F）'); return;}
    if (S.pot.length >= 18) {say('锅里满了', '先捞点吃'); return;}
    if (S.psel >= pk.length) S.psel = 0; const id = pk[S.psel].id, n = Math.min(3, pk[S.psel].n); for (let i = 0; i < n; i++) S.plate.splice(S.plate.indexOf(id), 1); plateDraw();
    const sx = sideX(S.side); ladTo(sx * .08, 0, () => {for (let i = 0; i < n; i++) {const pc = mkPiece(byId[id]); pc.side = S.side; pc.r = .04 + Math.random() * .09; pc.th = (Math.random() - .5) * 2.4; pc.ph = Math.random() * 6; pc.y = SY + .08 + i * .02; pc.vy = 0;
      pc.U.uTk.value = BASES.find(b => b.id === S.base).sides[S.side] ? .3 : 0; G.add(pc.m); S.pot.push(pc);}
      S.drops++; blip(ctx, 140, .05, .3, 'triangle'); say(`${byId[id].n}下锅（${sideName(S.side)}）`, byId[id].id === 'maodu' ? '毛肚讲究七上八下，十几秒就能捞' : '先沉下去，熟了会漂起来、变颜色');});};
  const eat = () => {const b = pickBest(S.side);
    if (!b) {const any = S.pot.find(p => p.side === S.side); say(any ? `${any.o.n}还没熟` : '这边锅里没东西', any ? '再等等，熟了会漂起来' : '换到另一边（←→）或者下点菜'); return;}
    ladTo(b.m.position.x, b.m.position.z, () => {G.remove(b.m); S.pot.splice(S.pot.indexOf(b), 1); let k2 = 1, m;
      if (b.d > 2.6) {k2 = .5; m = ['煮老了，嚼不动', '下次早点捞']; S.old++;} else if (b.d <= 1.8) {k2 = 1.2; m = ['刚刚好', sideName(b.side) === '红油' ? '又麻又辣，过瘾' : '清汤鲜甜']; } else m = ['熟透了', '再早一点更嫩'];
      if (S.sauce) {k2 += .15; m[1] += ' · 蘸了麻酱';}
      const r = buy({n: '火锅·' + b.o.n, p: 0, st: Math.round(b.o.st * k2), kind: 'food', id: 'hp_' + b.o.id, d: (w.where || '') + ' ' + SHOP + '，自己涮的'}); S.ate++; S.ateAll++;
      say(`捞了一块${b.o.n}`, m.join(' · ') + (r && r.gain ? ` · 体力 +${r.gain}` : '')); blip(ctx, 880);});};
  const keyFn = e => {const c = e.code;
    if (c === 'KeyF' || c === 'Escape') {stand(); return true;}
    if (S.anim) return true;
    if (c === 'ArrowLeft' || c === 'Digit1') S.side = 0; else if (c === 'ArrowRight' || c === 'Digit2') S.side = 1;
    else if (c === 'KeyQ') S.psel = Math.max(0, S.psel - 1); else if (c === 'KeyE') S.psel = S.psel + 1 >= plateKinds().length ? 0 : S.psel + 1;
    else if (c === 'Space') drop(); else if (c === 'KeyR') eat(); else if (/^(Key[WASD]|Arrow(Up|Down))$/.test(c)) return true; else return false;
    hudDraw(); return true;};
  function stand() {S.seated = false; ring.visible = false; H.setGame(null); H.getUp();}
  const sitDown = () => {const [lx, lz] = F.p(P0.u, P0.v - .56), [ox, oz] = F.p(P0.u + .9, P0.v - 1.0), [fx, fz] = [Math.sin(F.r), Math.cos(F.r)];
    H.seat(k, lx, lz, -.48, [fx, fz], [ox, oz], 'sit', {pitch: -.6}); S.seated = true; ring.visible = true; H.setGame({kind: 'hotpot', S, key: keyFn}); hudDraw();
    if (!S.base) chooseBase();};
  const take = o => {if (S.plate.length >= 18) {say('菜盘放不下了', '先下锅吃一些'); return;}
    const r = buy({n: SHOP + '·' + o.n, p: o.p, where: w.where}); if (!r.ok) return;
    S.plate.push(o.id, o.id, o.id); S.tab.push({n: o.n, p: o.p}); S.took++; plateDraw(); say(`取了一份${o.n}`, `¥${o.p} · 回桌子按 F 坐下涮`); blip(ctx, 740);};
  ia(k, F, CU - .9, (CV0 + CV1) / 2, 2.2, () => ['取菜', '菜品柜 · 一份三块 · 按份计价'],
    () => H.openMenu('菜品柜 · 选一份（三块）', ITEMS.map(o => ({n: o.n, art:menuUrl('hotpot',o.id), sub: `¥${o.p} / 份`, act: () => take(o)})), `菜盘里 ${S.plate.length} 块 · 钱当场付，走时出小票`));
  ia(k, F, P0.u + .35, P0.v - .95, 1.5, () => ['坐下涮火锅', S.base ? `${BASES.find(b => b.id === S.base).n} · 菜盘 ${S.plate.length} 块` : '先点锅底'], sitDown);
  ia(k, F, 1.0, D - 1.2, 1.4, () => ['调蘸料', '麻酱、香油蒜泥、小米辣、香菜……免费'], () => {S.sauce = true; say('调了一碗蘸料', '麻酱 + 香油蒜泥 + 香菜 + 小米辣，吃起来更香'); blip(ctx, 600);});
  ia(k, F, hw - 1.3, 1.9, 1.4, () => ['问问店员', '收银台'], () => say('店员：欢迎光临', '先坐下点锅底，菜在右边菜品柜自己拿，蘸料台免费，走的时候出小票'));
  function checkout() {
    const left = S.pot.length; S.pot.forEach(p => G.remove(p.m)); S.pot = [];
    if (!S.tab.length) return;
    receipt(ctx, H, w, SHOP, S.tab, `捞了 ${S.ate} 块${S.old ? ` · 煮老 ${S.old} 块` : ''}${left ? ` · 锅里剩 ${left} 块` : ''}${S.plate.length ? ` · 菜盘还有 ${S.plate.length} 块（已付，下次接着涮）` : ''}`);
    S.tab = []; S.ate = 0; S.old = 0; S.base = null; S.paid++;
  }
  const door = doorWatch(ctx, F, w, toL, checkout);
  const TUT = foodTutorial(ctx, 'hotpot', SHOP, [
    {t: '去菜品柜取菜', x: '右边亮灯的菜品柜，走过去按 F，选一份（三块）。按份当场付钱。', k: ['F', '1～9'], ok: () => S.took > 0},
    {t: '坐下点锅底', x: '走到前面那张嵌着锅的桌子按 F 坐下，选锅底：鸳鸯（一半红油一半清汤）、红油或清汤。', k: ['F', '1～3'], ok: () => !!S.base || S.drops > 0},
    {t: '选一边锅，下菜', x: '← → 选左边或右边的锅（黄色半圈），Q / E 换菜盘里的菜，按空格下锅。', k: ['←', '→', 'Q', 'E', '空格'], ok: () => S.drops > 0},
    {t: '等菜浮起来', x: '菜先沉下去，熟了会漂起来、变颜色。顶上提示「能吃：××」就是熟了。毛肚、肥牛几秒就熟，豆腐、土豆要久一点。', k: [], ok: () => S.pot.some(p => p.d >= 1) || S.ateAll > 0},
    {t: '捞起来吃', x: '按 R，用漏勺捞这边锅里最合适的一块吃。煮太久会老。', k: ['R'], ok: () => S.ateAll > 0},
    {t: '调一碗蘸料（可选）', x: '起身去后面的蘸料台按 F，免费调一碗，之后吃起来更香、回体力更多。', k: ['F'], ok: () => S.sauce, opt: true},
    {t: '吃完走出店门', x: '起身（F）走出店门，会自动结账，弹出小票。', k: ['F'], ok: () => S.paid > 0}],
    () => door.inside || S.seated);
  (ctx.onFrame = ctx.onFrame || []).push(dt => {
    dt = Math.min(dt, .1);
    const inside = door.tick(S.seated); TUT.tick(dt);
    boil.set(inside ? (S.seated ? .07 : .03) : 0);
    if (!inside && !S.seated) return;
    UT.value += dt;
    // 菜：先沉下去，熟到一定程度浮上来、随汤在自己那半边转；颜色跟熟度走
    for (const p of S.pot) {p.d += dt / p.o.t; p.U.uA.value = p.U.uB.value = p.d;
      const sink = SY - p.o.h * .9 - .01, top = SY - p.o.h * (1 - p.o.fl) + .002, want = p.d < .55 ? sink : SY - p.o.h / 2 + p.o.h * p.o.fl * .7 + Math.sin(UT.value * 3 + p.ph) * .003;
      p.vy += (want - p.y) * dt * 6; p.vy *= .9; p.y += p.vy * dt * 8;
      p.th += dt * (.25 + .15 * Math.sin(p.ph)); const a = sideX(p.side) > 0 ? Math.sin(p.th) * 1.3 : PI - Math.sin(p.th) * 1.3;
      p.m.position.set(Math.cos(a) * p.r * (sideX(p.side) > 0 ? 1 : 1), p.y, Math.sin(a) * p.r); if (p.m.position.x * sideX(p.side) < .015) p.m.position.x = .015 * sideX(p.side);
      p.m.rotation.y = p.th; const s = 1 - .12 * Math.min(1, p.d); p.m.scale.set(s, 1, s);}
    // 气泡：在锅里随机冒起、长大、破掉
    for (let i = 0; i < BUB.length; i++) {const b = BUB[i]; b.t += dt * (1.6 + (i % 5) * .3);
      if (b.t >= 1) {b.t = 0; const r = Math.sqrt(Math.random()) * (PR - .02), a = Math.random() * PI * 2; b.x = Math.cos(a) * r; b.z = Math.sin(a) * r; b.s = .6 + Math.random() * 1.2;}
      q.position.set(b.x, SY + .001, b.z); q.scale.setScalar(b.s * Math.sin(b.t * PI) + .001); q.updateMatrix(); bub.setMatrixAt(i, q.matrix);}
    bub.instanceMatrix.needsUpdate = true;
    if (Math.random() < dt * 4) STEAM.emit((Math.random() - .5) * .25, SY + .04, (Math.random() - .5) * .25, {a: .13, vy: .3, life: 2.6, grow: 3});
    if (Math.random() < dt * 4) STEAM2.emit((Math.random() - .5) * .25, SY + .02, (Math.random() - .5) * .25, {a: .2, vy: .3, life: 2.6, grow: 3});
    STEAM.tick(dt, ctx.camera); STEAM2.tick(dt, ctx.camera);
    if (S.anim) {const a = S.anim; a.t += dt / .45; const t = Math.min(1, a.t), e = t < .5 ? t * 2 : 2 - t * 2; ladle.position.lerpVectors(a.from, a.to, e * e * (3 - 2 * e));
      if (a.t >= .5 && a.cb) {const cb = a.cb; a.cb = null; cb(); hudDraw();} if (a.t >= 1) {S.anim = null; ladle.position.copy(LAD0);}}
    if (S.seated) {ring.rotation.y = S.side ? PI : 0; ring.material.opacity = .55 + Math.sin(performance.now() / 160) * .25; hudDraw();}
  });
  return {S, ITEMS, BASES, take, sitDown, stand, drop, eat, checkout, chooseBase, F, G, pots, TUT};
}
