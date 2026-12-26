import {colors,makeStreamers,petals,petalStyles} from './sky_petals.js?v=1012';
import {audioOut} from './sound_desk.js?v=1012';
// v2/skyshow.js · 夜空表演：烟花 + 无人机灯光秀
// -----------------------------------------------------------------------------
// 用法（游戏里由「玩法设计」接排期）：
//   import {makeSkyShow} from './skyshow.js';
//   const sky = makeSkyShow({THREE, scene, camera, listener});
//   sky.playFireworks(program, {x:0, y:0, z:0});   // program = shows.json 里 fireworks 的一场
//   sky.playDrones(program, {x:0, y:120, z:0});    // program = shows.json 里 drones 的一场
//   sky.update(dt);  sky.onEnd(()=>{...});  sky.stop();  sky.playing
//
// 节目单格式（照任务书 34 的 shows.json）：
//   fireworks 一场：{id, n, acts:[{name, style, secs}], ...}
//   drones  一场：{id, n, shapes:[{name, shape, color, secs}], ...}
//   也兼容 segments / shots / items 字段名，单独的 style/shape 也能放。
//
// 坐标约定：origin 是发射点/图案中心；无人机图案面向 +Z、图案中心在 origin，
//   默认起飞场在 origin 前方（+Z 方向）260 米的海面/岸边。可用 origin.launch 指定起飞场。
//
// 性能：烟花全部粒子放在一个 THREE.Points（同屏上限 6000），动画在顶点着色器里算；
//   无人机 1000 架也是一个 THREE.Points，每帧只改 position（1000 个点）。
// 只依赖 three（由调用方传入）和本模块旁边的 skyshow_shapes.js（无人机图案点阵）。
import {SHAPES, sampleShape} from './skyshow_shapes.js?v=1012';
import {animalPose} from './skyshow_animals.js?v=1012';

const MAX_PARTICLES = 6000;
const MAX_DRONES = 1600;   // 玩法设计 12-05：1000 → 1600（光点缩小以后亮度靠数量撑，「厦」这种笔画多的字也要点够）
const FIRE_STYLES = ['peony_red', 'peony_gold', 'peony_white', 'willow_gold', 'ring_blue',
  'heart_pink', 'crossette', 'crackle', 'fan', 'finale',...petalStyles];
const SHAPE_COLORS = {
  egret: '#ffffff', twin_towers: '#7fd3ff', rock: '#ffd27a', text_xiamen: '#ff9d5c',
  text_welcome: '#ffd36e', heart: '#ff6fa8', bowl: '#ffb35c', piano: '#f2f6ff',
  ferris: '#7fe0ff', wave: '#6fc9ff', star: '#ffe98a', flower: '#ff7fb0',
  plane: '#dfefff', fish: '#6fe0d0',
  dolphin: '#ffb9d0', heron: '#e8f7ff', turtle: '#75edbb', cat: '#ffcb88', butterfly: '#d9a5ff', whale: '#83d9ff',
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rand = (a, b) => a + Math.random() * (b - a);
const ease = t => t * t * (3 - 2 * t);
function hexRGB(h) {
  if (typeof h === 'string') {
    let s = h.replace('#', '').trim();
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    const v = parseInt(s, 16);
    if (!isFinite(v)) return [1, 1, 1];
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
  }
  return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
}
// 球面随机方向
function sphereDir() {
  const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2;
  const s = Math.sqrt(1 - u * u);
  return [s * Math.cos(th), u, s * Math.sin(th)];
}
// 给一个向量找两根垂直方向（十字分裂用）
function basis(v) {
  const ax = Math.abs(v[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  let a = [v[1] * ax[2] - v[2] * ax[1], v[2] * ax[0] - v[0] * ax[2], v[0] * ax[1] - v[1] * ax[0]];
  const la = Math.hypot(a[0], a[1], a[2]) || 1;
  a = [a[0] / la, a[1] / la, a[2] / la];
  const b = [v[1] * a[2] - v[2] * a[1], v[2] * a[0] - v[0] * a[2], v[0] * a[1] - v[1] * a[0]];
  return [a, b];
}
// 和顶点着色器一致的抛物线预测（十字分裂的子弹位置用）
function predict(p, v, age, drag, grav) {
  const k = Math.max(drag, 0.001), e = Math.exp(-k * age);
  return [p[0] + v[0] * (1 - e) / k,
    p[1] + v[1] * (1 - e) / k + -5.4 * grav * age * age * 0.5 * (0.5 + 0.5 * e),
    p[2] + v[2] * (1 - e) / k];
}
// ============================== 着色器 ==============================
// 烟花：每个点的位置、颜色、寿命全在 GPU 算，CPU 只在「炸开」时写一次缓冲。
const FX_VS = `
uniform float uTime;
uniform float uPixelRatio;
uniform float uGravity;
attribute vec3 aVel;
attribute vec3 aColor;
attribute vec4 aParam;   // x=出生时间 y=寿命 z=世界大小 w=拖尾强度
attribute float aTwinkle;
attribute vec2 aPhys;    // x=阻力 y=重力系数
varying vec3 vColor;
varying float vAlpha;
varying vec2 vDir;
varying float vTrail;
varying float vTw;
void main() {
  float age = uTime - aParam.x;
  if (age < 0.0 || age >= aParam.y) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    vAlpha = 0.0;
    vColor = vec3(0.0);
    vDir = vec2(1.0, 0.0);
    vTrail = 0.0;
    vTw = 1.0;
    return;
  }
  float k = max(aPhys.x, 0.001);
  float e = exp(-k * age);
  vec3 disp = aVel * (1.0 - e) / k;
  disp.y += uGravity * aPhys.y * age * age * 0.5 * (0.5 + 0.5 * e);
  vec4 mv = modelViewMatrix * vec4(position + disp, 1.0);
  gl_Position = projectionMatrix * mv;
  float lifeT = age / aParam.y;
  float fade = 1.0 - lifeT;
  vAlpha = smoothstep(0.0, 0.04, age) * pow(fade, 1.25);
  vColor = aColor;
  vTw = aTwinkle * (0.45 + 0.55 * sin(age * 46.0 + aTwinkle * 9.0));
  float m = 1.0 + aParam.w * 1.65;
  float px = aParam.z * uPixelRatio * (700.0 / max(1.0, -mv.z));
  gl_PointSize = clamp(px * m * 1.24, 1.24, 220.0);
  vTrail = aParam.w;
  vec3 tangent=aVel*e;
  tangent.y+=uGravity*aPhys.y*age*(.5+.5*e);
  vec4 vv = projectionMatrix * modelViewMatrix * vec4(tangent, 0.0);
  vDir = length(vv.xy) > 1e-5 ? normalize(vv.xy) : vec2(1.0, 0.0);
}`;

const FX_FS = `
varying vec3 vColor;
varying float vAlpha;
varying vec2 vDir;
varying float vTrail;
varying float vTw;
void main() {
  float m = 1.0 + vTrail * 1.65;
  vec2 c = gl_PointCoord - 0.5;
  c.y = -c.y;
  vec2 perp = vec2(-vDir.y, vDir.x);
  float along = dot(c, vDir);
  float across = dot(c, perp);
  float d = length(vec2(along / 0.5, across / (0.5 / m)));
  float body = 1.0-smoothstep(.035,1.,d);
  float core = exp(-dot(c, c) * 68.0 * m);
  float tw = .89+.11*clamp(vTw,0.,1.);
  float tail=smoothstep(-.51,.07,along);
  vec3 rim=mix(vColor,vec3(1.,.86,.62),.26*core);
  vec3 col = rim * (body * (.78+.22*tail) + core * 1.08) * vAlpha * tw;
  gl_FragColor = vec4(col, 1.0);
}`;
// 无人机：一个圆点 + 光晕 + 闪烁
const DR_VS = `
uniform float uTime;
uniform float uPixelRatio;
uniform float uLight;
uniform float uSize;
attribute vec3 aColor;
attribute float aPhase;
attribute float aAlpha;
varying vec3 vColor;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.78 + 0.22 * sin(uTime * 2.1 + aPhase * 6.2832);
  vColor = aColor * uLight * aAlpha * tw;
  float vary = 0.9 + 0.2 * fract(aPhase * 7.3);
  gl_PointSize = clamp(uSize * vary * uPixelRatio * (870.0 / max(1.0, -mv.z)), 1.8, 10.0);   // 字形沿用小光点，动物轮廓适度加亮，保留点与点之间的间隙
}`;

const DR_FS = `
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  float halo = exp(-d2 * 3.0);
  float core = exp(-d2 * 18.0);
  gl_FragColor = vec4(vColor * (halo * 0.44 + core * 1.86), 1.0);   // 光晕调弱（原 0.65 / 1.35），邻居不糊成一片
}`;
// 海面反光贴片：炸开时在海面上亮一下
const GLOW_VS = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const GLOW_FS = `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 q=2.*vUv-1.;
  float row=floor(q.y*71.);
  float noise=fract(sin(row*43.38)*7931.2);
  float x=q.x+.13*sin(row*1.82+uTime*1.4)+.03*sin(q.y*62.+uTime*3.);
  float spread=.19+.12*noise;
  float weight=exp(-x*x/(spread*spread))*max(0.,1.-q.y*q.y);
  float dashes=pow(max(0.,sin(12.*noise+uTime*3.2+q.x*8.)),3.);
  float glint=(.16+1.42*dashes)*(.47+.53*noise);
  gl_FragColor=vec4(uColor*uOpacity*weight*glint,1.);
}`;
// ============================== 模块 ==============================
export function makeSkyShow(opts) {
  const T = (opts && opts.THREE) || globalThis.THREE;
  if (!T) throw new Error('makeSkyShow 需要 THREE（请放在 {THREE, scene, camera} 里传进来）');
  const classic=!!opts.classic;let paused=false;
  const scene = opts.scene, camera = opts.camera, listener = opts.listener || null;
  if (!scene || !camera) throw new Error('makeSkyShow 需要 scene 和 camera');

  const pixelRatio = () => Math.min(globalThis.devicePixelRatio || 1, 2);
  const _v = new T.Vector3(), _v2 = new T.Vector3();
  function distTo(x, y, z) { return camera.position.distanceTo(_v.set(x, y, z)); }
  // ---------- 公共：结束回调 / 活跃状态 ----------
  const endHandlers = [];
  let endFired = false;
  function maybeEnd() {
    if (fx.active || dr.active) return;
    if ((!fx.done && !dr.done) || endFired) return;
    endFired = true;
    const info = {fireworks: fx.lastDone, drones: dr.lastDone};
    fx.done = false; dr.done = false;
    for (const fn of endHandlers) { try { fn(info); } catch (e) { console.warn('[skyshow] onEnd 回调出错', e); } }
  }
  function newShowDone() { endFired = false; }

  // ============================ 声音（WebAudio 合成） ============================
  let actx = null, amaster = null, noiseBuf = null, restoreTimer = 0;
  const liveNodes = new Set();
  let lastSound = null;
  function audioReady() {
    if(paused||fx.ambient||document.hidden||document.documentElement.dataset.citySound==='off')return null;
    if (!actx) {
      try {
        if (listener && listener.context) {
          actx = listener.context;
          amaster = actx.createGain();
          const input = listener.getInput ? listener.getInput() : listener.context.destination;
          amaster.connect(input);
        } else {
          const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!AC) return null;
          actx = new AC();
          amaster = actx.createGain();
          amaster.connect(audioOut(actx,'music'));
        }
        amaster.gain.value = 0.9;
        const rate = actx.sampleRate;
        const len = Math.floor(rate * 2);
        noiseBuf = actx.createBuffer(1, len, rate);
        const nd = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
      } catch (e) {
        actx = null; amaster = null;
        return null;
      }
    }
    if (actx.state === 'suspended') { try { actx.resume(); } catch (e) {} }
    return actx;
  }
  function panFor(x, y, z, dist) {
    if (!actx || !actx.createStereoPanner) return null;
    try {
      const p = actx.createStereoPanner();
      const right = _v2.setFromMatrixColumn(camera.matrixWorld, 0);
      const d = Math.max(dist || 0.001, 0.001);
      const dx = x - camera.position.x, dy = y - camera.position.y, dz = z - camera.position.z;
      p.pan.value = clamp((dx * right.x + dy * right.y + dz * right.z) / d, -1, 1) * 0.75;
      return p;
    } catch (e) { return null; }
  }
  function track(n) {
    liveNodes.add(n);
    try { n.onended = () => liveNodes.delete(n); } catch (e) {}
    return n;
  }
  function out(chain) {
    const os = [amaster].filter(Boolean);
    if (!os.length) return;
    chain[chain.length - 1].connect(os[0]);
  }
  function sndWhistle(x, y, z, dur) {
    const ctx = audioReady(); if (!ctx || !amaster) return;
    const dist = distTo(x, y, z);
    const when = ctx.currentTime + dist / 340;
    const vol = clamp(0.10 / (1 + dist / 420), 0.003, 0.10);
    try {
      const osc = ctx.createOscillator(); osc.type = 'sine';
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 1.6;
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(rand(1500, 2100), when);
      osc.frequency.exponentialRampToValueAtTime(rand(430, 620), when + dur);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.08);
      const chain = [osc, bp, g];
      const pan = panFor(x, y, z, dist);
      if (pan) chain.push(pan);
      for (let i = 0; i < chain.length - 1; i++) chain[i].connect(chain[i + 1]);
      out(chain);
      osc.start(when); osc.stop(when + dur + 0.12);
      track(osc);
      lastSound = {kind: '升空嘘声', dist: Math.round(dist), delay: +(dist / 340).toFixed(3), vol: +vol.toFixed(3)};
    } catch (e) {}
  }
  function sndBoom(x, y, z, power) {
    const ctx = audioReady(); if (!ctx || !amaster) return;
    const dist = distTo(x, y, z);
    const when = ctx.currentTime + dist / 340;
    const near = 1 / (1 + dist / 500);
    const vol = clamp(0.55 * power / (1 + dist / 240), 0.006, 0.6);
    const dur = 0.5 + power * 0.35;
    try {
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass';
      lp.frequency.value = 300 + 1600 * near;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      const chain = [src, lp, g];
      const pan = panFor(x, y, z, dist);
      if (pan) chain.push(pan);
      for (let i = 0; i < chain.length - 1; i++) chain[i].connect(chain[i + 1]);
      out(chain);
      src.start(when); src.stop(when + dur + 0.1); track(src);
      // 低频「嘭」
      const osc = ctx.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(78 + 46 * near, when);
      osc.frequency.exponentialRampToValueAtTime(34, when + 0.26);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, when);
      og.gain.exponentialRampToValueAtTime(vol * 0.85, when + 0.01);
      og.gain.exponentialRampToValueAtTime(0.0001, when + 0.32 + power * 0.12);
      osc.connect(og); out([osc, og]);
      osc.start(when); osc.stop(when + 0.6); track(osc);
      lastSound = {kind: '炸开嘭声', dist: Math.round(dist), delay: +(dist / 340).toFixed(3), vol: +vol.toFixed(3)};
    } catch (e) {}
  }
  function sndCrackle(x, y, z, count) {
    const ctx = audioReady(); if (!ctx || !amaster) return;
    const dist = distTo(x, y, z);
    const base = ctx.currentTime + dist / 340;
    const vol = clamp(0.09 / (1 + dist / 180), 0.0015, 0.09);
    try {
      for (let i = 0; i < count; i++) {
        const t = base + rand(0.05, 1.0);
        const src = ctx.createBufferSource(); src.buffer = noiseBuf;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2200;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol * rand(0.35, 1), t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + rand(0.02, 0.07));
        src.connect(hp); hp.connect(g); out([src, hp, g]);
        src.start(t); src.stop(t + 0.12); track(src);
      }
      lastSound = {kind: '噼啪声', dist: Math.round(dist), delay: +(dist / 340).toFixed(3), vol: +vol.toFixed(3)};
    } catch (e) {}
  }
  // 无人机嗡嗡声（远处听不见，近处很小声）
  let hum = null;
  function sndHumStart() {
    const ctx = audioReady(); if (!ctx || !amaster || hum) return;
    try {
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = 96;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 143;
      const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = 51;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 250; lp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0.0001;
      o1.connect(lp); o2.connect(lp); o3.connect(lp); lp.connect(g); out([g]);
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.012, ctx.currentTime + 1.5);
      o1.start(); o2.start(); o3.start();
      track(o1); track(o2); track(o3);
      hum = {g, o1, o2, o3};
    } catch (e) {}
  }
  function sndHumUpdate(dist) {
    if (!hum || !actx) return;
    try { hum.g.gain.setTargetAtTime(clamp(0.011 / (1 + dist / 260), 0.0002, 0.012), actx.currentTime, 0.25); } catch (e) {}
  }
  function sndHumStop() {
    if (!hum || !actx) { hum = null; return; }
    try {
      const now = actx.currentTime;
      hum.g.gain.cancelScheduledValues(now);
      hum.g.gain.setTargetAtTime(0.0001, now, 0.12);
      hum.o1.stop(now + 0.6); hum.o2.stop(now + 0.6); hum.o3.stop(now + 0.6);
    } catch (e) {}
    hum = null;
  }
  function audioSilence() {
    if (!actx) return;
    sndHumStop();
    try {
      amaster.gain.cancelScheduledValues(actx.currentTime);
      amaster.gain.setTargetAtTime(0.0001, actx.currentTime, 0.04);
    } catch (e) {}
    for (const n of liveNodes) { try { n.stop(actx.currentTime + 0.02); } catch (e) {} }
    liveNodes.clear();
    if (restoreTimer) clearTimeout(restoreTimer);
    restoreTimer = setTimeout(() => {
      try {
        amaster.gain.cancelScheduledValues(actx.currentTime);
        amaster.gain.setValueAtTime(0.9, actx.currentTime);
      } catch (e) {}
    }, 240);
  }

  // ============================ 烟花 ============================
  const fx = {
    active: false, done: false, lastDone: null, name: '', acts: [], actIndex: 0, actT: 0,
    nextSpawn: 0, clock: 0, total: 0, ending: false, endAt: 0,
    origin: {x: 0, y: 0, z: 0}, group: null, points: null, geo: null, mat: null, attrs: null,
    head: 0, shells: [], events: [], glows: [], clockDirty: false,
  };
  function fxInit() {
    if (fx.points) return;
    const geo = new T.BufferGeometry();
    const A = {
      pos: new Float32Array(MAX_PARTICLES * 3),
      vel: new Float32Array(MAX_PARTICLES * 3),
      col: new Float32Array(MAX_PARTICLES * 3),
      param: new Float32Array(MAX_PARTICLES * 4),
      tw: new Float32Array(MAX_PARTICLES),
      phys: new Float32Array(MAX_PARTICLES * 2),
    };
    for (let i = 0; i < MAX_PARTICLES; i++) {
      A.param[i * 4] = -9999;      // 出生时间：负得很多，一开始就看不见
      A.param[i * 4 + 1] = 1;
      A.param[i * 4 + 2] = 1;
      A.phys[i * 2] = 1;
      A.phys[i * 2 + 1] = 1;
    }
    const mk = (arr, n) => new T.BufferAttribute(arr, n).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', mk(A.pos, 3));
    geo.setAttribute('aVel', mk(A.vel, 3));
    geo.setAttribute('aColor', mk(A.col, 3));
    geo.setAttribute('aParam', mk(A.param, 4));
    geo.setAttribute('aTwinkle', mk(A.tw, 1));
    geo.setAttribute('aPhys', mk(A.phys, 2));
    geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const mat = new T.ShaderMaterial({
      uniforms: {uTime: {value: 0}, uPixelRatio: {value: pixelRatio()}, uGravity: {value: -5.4}},
      vertexShader: FX_VS, fragmentShader: FX_FS,
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: true,
    });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 20;
    const group = new T.Group(); group.name = 'skyshow_fireworks'; group.add(pts); group.userData.noFarCull = group.userData.metroKeep = true;   // 同上（玩法设计 12-05）
    scene.add(group);
    fx.streamers=classic?null:makeStreamers(T,group,mat.uniforms.uTime);
    fx.group = group; fx.points = pts; fx.geo = geo; fx.mat = mat; fx.attrs = A;
    // 海面反光贴片：3 块轮流用（每块都是一次大面片，少一点省填充率）
    fx.glows = [];
    for (let i = 0; i < 3; i++) {
      const gg = new T.PlaneGeometry(1, 1);
      const mm = new T.ShaderMaterial({
        uniforms: {uTime:mat.uniforms.uTime,uColor: {value: new T.Color(0xffc46a)}, uOpacity: {value: 0}},
        vertexShader: GLOW_VS, fragmentShader: GLOW_FS,
        transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: true, side: T.DoubleSide,
      });
      const mesh = new T.Mesh(gg, mm);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.6;
      mesh.renderOrder = 8;
      mesh.visible = false;
      group.add(mesh);
      fx.glows.push({mesh, mat: mm, life: 0, max: 1});
    }
  }

  function fxDispose() {
    if (fx.group) {
      fx.group.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); }
        }
      });
      scene.remove(fx.group);
    }
    fx.streamers=null;fx.ambient=false;
    fx.group = null; fx.points = null; fx.geo = null; fx.mat = null; fx.attrs = null;
    fx.shells = []; fx.events = []; fx.glows = []; fx.head = 0;
    fx.active = false;
  }
  function fxAdd(px, py, pz, vx, vy, vz, r, g, b, size, life, trail, twinkle, drag, grav) {
    if (!fx.attrs) return;
    const i = fx.head; fx.head = (fx.head + 1) % MAX_PARTICLES;
    if(fx.streamers&&life>1.65&&(trail>=1.1||i%(trail>=.8?4:13)===0)){
      fx.streamers.add(px,py,pz,vx,vy,vz,r,g,b,life,drag,grav,life>3.4?1.58:.87);
    }
    const A = fx.attrs, i3 = i * 3, i4 = i * 4, i2 = i * 2;
    A.pos[i3] = px; A.pos[i3 + 1] = py; A.pos[i3 + 2] = pz;
    A.vel[i3] = vx; A.vel[i3 + 1] = vy; A.vel[i3 + 2] = vz;
    A.col[i3] = r; A.col[i3 + 1] = g; A.col[i3 + 2] = b;
    A.param[i4] = fx.clock; A.param[i4 + 1] = life; A.param[i4 + 2] = size; A.param[i4 + 3] = trail;
    A.tw[i] = twinkle;
    A.phys[i2] = drag; A.phys[i2 + 1] = grav;
    fx.clockDirty = true;
  }
  function fxFlash(x, y, z, power) {
    // 短促的炸开闪光（不能太大太实，否则像一盏白球）
    fxAdd(x, y, z, 0, 0, 0, 1.15, 1.1, 1.0, 26 + 26 * power, 0.13, 0, 0, 2.5, 0);
    fxAdd(x, y, z, 0, 0, 0, 0.95, 0.9, 0.82, 62 + 38 * power, 0.18, 0, 0, 2.5, 0);
  }
  function fxGlow(x, z, radius,style) {
    if (!fx.glows.length) return;
    let slot = fx.glows[0];
    for (const s of fx.glows) if (s.life <= 0) { slot = s; break; }
    const col=colors[style]?.[0]||({peony_red:[1.2,.18,.25],heart_pink:[1.13,.26,.52],ring_blue:[.16,.58,1.27],peony_white:[.86,.91,1.]})[style]||[1.25,.63,.22];
    slot.mat.uniforms.uColor.value.setRGB(...col);
    // 反光朝岸边收窄。最亮的部分落在观景台和花心之间，岸上仰看也能看见碎光。
    const flow=fx.water*.44;
    slot.mesh.position.x=fx.origin.x+.54*(x-fx.origin.x)+fx.front*flow;
    slot.mesh.position.z=fx.origin.z+.54*(z-fx.origin.z)+fx.right*flow;
    slot.mesh.rotation.set(-Math.PI/2,fx.face,0,'YXZ');
    slot.mesh.scale.set(radius*.86,fx.water*.91,1);
    slot.mesh.visible = true;
    slot.life=slot.max=2.32;
    slot.mat.uniforms.uOpacity.value = 0.7;
  }

  // 炸开处一团柔光（假 bloom，让远处看也不是一撮小点）
  function burstGlow(x, y, z, c, radius, life) {
    fxAdd(x, y, z, 0, 0, 0, c[0] * 0.20, c[1] * 0.20, c[2] * 0.20, radius, life, 0, 0, 2.5, 0);
  }
  // ---- 10 种烟花的炸开 ----
  function burst(style, x, y, z, power) {
    power = power || 1;
    switch (style) {
      case 'orchid':case 'lagoon':case 'cascade':case 'orbit':case 'egret':{
        petals(style,x,y,z,power,fx.face,fxAdd,(wait,fn)=>fx.events.push({t:fx.clock+wait,fn}));
        burstGlow(x,y,z,colors[style][0],175,1.82);
        break;
      }
      case 'peony_red':
      case 'peony_gold':
      case 'peony_white': {
        const c = style === 'peony_red' ? [1.55, 0.38, 0.44] : style === 'peony_gold' ? [1.5, 0.98, 0.34] : [1.35, 1.42, 1.55];
        const n = Math.round(300 * power);
        for (let i = 0; i < n; i++) {
          const d = sphereDir();
          const sp = rand(65, 125) * (i % 9 === 0 ? 0.55 : 1);
          const b = rand(0.72, 1.22);
          fxAdd(x, y, z, d[0] * sp, d[1] * sp, d[2] * sp, c[0] * b, c[1] * b, c[2] * b,
            rand(5.0, 8.5), rand(2.2, 3.2), Math.random() < 0.25 ? 0.35 : 0, 0.1, 0.7, 1.0);
        }
        burstGlow(x, y, z, c, rand(100, 160), 1.5);
        break;
      }
      case 'willow_gold': {
        const n = Math.round(225 * power);
        for (let i = 0; i < n; i++) {
          const d = sphereDir();
          const sp = rand(48, 98);
          const b = rand(0.55, 1.0);
          // 金柳：先炸开一大圈，再靠重力长长地垂下来；拖尾拉成长条
          fxAdd(x, y, z, d[0] * sp, d[1] * sp * 0.5 + 8, d[2] * sp,
            1.6 * b, 1.02 * b, 0.22 * b, rand(3.8, 5.8), rand(3.8, 5.4), 1.0, 0.9, 0.85, 1.5);
        }
        for (let i = 0; i < 55; i++) {
          const d = sphereDir(); const sp = rand(18, 60);
          fxAdd(x, y, z, d[0] * sp, d[1] * sp, d[2] * sp, 1.5, 1.2, 0.6, 3.2, rand(2.8, 4.0), 0.8, 0.4, 1.3, 1.3);
        }
        burstGlow(x, y, z, [1.3, 0.95, 0.4], 110, 1.5);
        break;
      }
      case 'ring_blue': {
        const n = Math.round(270 * power);
        const tilt = rand(-0.45, 0.45);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rand(-0.02, 0.02);
          const dx = Math.cos(a), dy = Math.sin(a) * Math.cos(tilt), dz = Math.sin(a) * Math.sin(tilt);
          const sp = rand(62, 80);
          const b = rand(0.8, 1.2);
          fxAdd(x, y, z, (dx*fx.right+dz*fx.front)*sp, dy*sp,(dz*fx.right-dx*fx.front)*sp, 0.38 * b, 1.05 * b, 1.6 * b,
            rand(5.0, 7.0), rand(1.9, 2.4), 0.3, 0.12, 0.75, 0.55);
        }
        for (let i = 0; i < 50; i++) {
          const d = sphereDir(); const sp = rand(22, 44);
          fxAdd(x, y, z, d[0] * sp, d[1] * sp, d[2] * sp, 0.75, 1.15, 1.5, 3.6, 1.3, 0.2, 0.4, 0.9, 0.7);
        }
        burstGlow(x, y, z, [0.4, 0.9, 1.3], 100, 1.4);
        break;
      }
      case 'heart_pink': {
        const n = Math.round(300 * power);
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
          const sp = rand(55, 74);
          const b = rand(0.8, 1.15);
          const vx=(hx/16+rand(-.035,.035))*sp;
          fxAdd(x,y,z,vx*fx.right+rand(-3,3),(hy/16+rand(-.035,.035))*sp,-vx*fx.front+rand(-3,3),
            1.7 * b, (0.46 + Math.random() * 0.12) * b, (0.78 + Math.random() * 0.12) * b,
            rand(5.2, 7.4), rand(2.3, 2.9), 0.35, 0.1, 1.0, 0.75);
        }
        burstGlow(x, y, z, [1.2, 0.35, 0.6], 95, 1.4);
        break;
      }
      case 'crossette': {
        const n = Math.round(52 * power);
        const splitAt = 0.45;
        for (let i = 0; i < n; i++) {
          const d = sphereDir(); const sp = rand(52, 74);
          const gold = i % 2 === 0;
          const c = gold ? [1.5, 0.95, 0.32] : [1.5, 0.36, 0.42];
          const vx = d[0] * sp, vy = d[1] * sp, vz = d[2] * sp;
          fxAdd(x, y, z, vx, vy, vz, c[0], c[1], c[2], 5.0, splitAt, 0.2, 0.3, 0.7, 1);
          const pos = predict([x, y, z], [vx, vy, vz], splitAt, 0.7, 1);
          const [u, w] = basis([vx, vy, vz]);
          const dirs = [[u[0] + w[0], u[1] + w[1], u[2] + w[2]], [u[0] - w[0], u[1] - w[1], u[2] - w[2]],
            [-u[0] + w[0], -u[1] + w[1], -u[2] + w[2]], [-u[0] - w[0], -u[1] - w[1], -u[2] - w[2]]];
          const col = c;
          fx.events.push({t: fx.clock + splitAt, fn: () => {
            for (let k = 0; k < 4; k++) {
              const q = dirs[k], lq = Math.hypot(q[0], q[1], q[2]) || 1;
              const s2 = rand(26, 36);
              fxAdd(pos[0], pos[1], pos[2], q[0] / lq * s2, q[1] / lq * s2, q[2] / lq * s2,
                col[0], col[1], col[2], 4.0, rand(1.1, 1.5), 0.5, 0.5, 0.7, 1.1);
            }
            sndCrackle(pos[0], pos[1], pos[2], 2);
          }});
        }
        burstGlow(x, y, z, [1.4, 0.8, 0.4], 70, 1.0);
        break;
      }
      case 'crackle': {
        const n = Math.round(520 * power);
        for (let i = 0; i < n; i++) {
          const d = sphereDir(); const sp = rand(20, 88);
          const b = rand(0.75, 1.3);
          fxAdd(x, y, z, d[0] * sp, d[1] * sp, d[2] * sp, 1.7 * b, 1.45 * b, 1.0 * b,
            rand(3.2, 5.0), rand(0.8, 1.5), 0, rand(1.2, 2.0), 0.6, 0.6);
        }
        for (let k = 0; k < 5; k++) {
          const dx = x + rand(-90, 90), dy = y + rand(-70, 70), dz = z + rand(-90, 90);
          fx.events.push({t: fx.clock + rand(0.15, 0.9), fn: () => {
            for (let i = 0; i < 62; i++) {
              const d = sphereDir(); const sp = rand(8, 50);
              const b = rand(0.75, 1.25);
              fxAdd(dx, dy, dz, d[0] * sp, d[1] * sp, d[2] * sp, 1.7 * b, 1.45 * b, 1.0 * b,
                rand(2.6, 4.2), rand(0.5, 1.0), 0, rand(1.5, 2.0), 0.55, 0.45);
            }
          }});
        }
        burstGlow(x, y, z, [1.1, 0.9, 0.6], 90, 1.0);
        sndCrackle(x, y, z, 16);
        break;
      }
      case 'finale': {
        // 齐放：几种一起上
        const seq=classic?['peony_red', 'peony_gold', 'ring_blue', 'willow_gold', 'peony_white', 'crackle', 'heart_pink', 'crossette']:['orchid','orbit','peony_gold','lagoon','willow_gold','cascade'];
        for (let i = 0; i < seq.length; i++) {
          const u=(i%2?1:-1)*(45+Math.floor(i/2)*52);
          const px=x+u*fx.right,py=y+rand(-46,38),pz=z-u*fx.front;
          fx.events.push({t: fx.clock + 0.15 + i * 0.26, fn: () => burst(seq[i], px, py, pz, 0.8)});
        }
        fx.events.push({t: fx.clock + 2.7, fn: () => {
          burst('peony_white', x, y + 20, z, 1.5);
          burst('willow_gold',x-145*fx.right,y-20,z+145*fx.front,1.12);
          burst('crackle',x+145*fx.right,y+10,z-145*fx.front,1.12);
        }});
        break;
      }
      default: break;
    }
    fxFlash(x, y, z, power);
    fxGlow(x,z,117+57*power,style);
    sndBoom(x, y, z, power);
  }

  // ---- 升空 ----
  function launchShell(style, x, z, power, height) {
    if (!fx.active || !fx.points) return;
    const baseY = fx.origin.y;
    const h=height||(classic?rand(180,300):rand(115,197));
    const dur = 0.85 + h / 300;
    const shell = {
      style, power,x0: x, y0: baseY, z0: z,
      x1:x+rand(-15,15),y1:baseY+h,z1:z+rand(-13,13),
      t: 0, dur, emit: 0,
    };
    const geo = new T.BufferGeometry();
    const arr = new Float32Array(6);
    const carr = new Float32Array([0.18, 0.08, 0.03, 1.0, 0.55, 0.22]);   // 海面处暗、弹头亮
    geo.setAttribute('position', new T.BufferAttribute(arr, 3).setUsage(T.DynamicDrawUsage));
    geo.setAttribute('color', new T.BufferAttribute(carr, 3));
    const mat = new T.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.6,
      blending: T.AdditiveBlending, depthWrite: false,
    });
    const line = new T.Line(geo, mat);
    line.frustumCulled = false; line.renderOrder = 18;
    fx.group.add(line);
    shell.line = line; shell.arr = arr; shell.geo = geo; shell.mat = mat;
    fx.shells.push(shell);
    sndWhistle(x, baseY, z, dur);
  }
  function shellBurstStyle(style) {
    if (style === 'fan') return Math.random() < 0.5 ? 'peony_gold' : 'peony_red';
    return style;
  }
  function fxStart(program, origin) {
    fxDispose();
    fxInit();
    newShowDone();
    fx.ambient=!!program?.ambient;fx.water=origin?.water||292;
    fx.face=origin?.face||0;fx.right=Math.cos(fx.face);fx.front=Math.sin(fx.face);fx.beat=0;
    fx.active = true; fx.done = false; fx.lastDone = null;
    fx.name = (program && (program.n || program.name || program.id)) || '烟花表演';
    fx.acts = parseFireActs(program);
    fx.actIndex = 0; fx.actT = 0; fx.nextSpawn = 0.35; fx.clock = 0;
    fx.ending = false; fx.endAt = 0;
    fx.total = fx.acts.reduce((a, b) => a + b.secs, 0);
    fx.origin = {x: (origin && origin.x) || 0, y: (origin && origin.y) || 0, z: (origin && origin.z) || 0};
    // 清掉旧粒子的出生时间（避免重新开始后旧粒子又冒出来）
    const A = fx.attrs;
    for (let i = 0; i < MAX_PARTICLES; i++) { A.param[i * 4] = -9999; A.param[i * 4 + 1] = 1; }
    fx.head = 0;
    fx.mat.uniforms.uTime.value = 0;
    fx.geo.attributes.position.needsUpdate = true;
    fx.geo.attributes.aParam.needsUpdate = true;
    fx.geo.attributes.aVel.needsUpdate = true;
    fx.geo.attributes.aColor.needsUpdate = true;
    fx.geo.attributes.aTwinkle.needsUpdate = true;
    fx.geo.attributes.aPhys.needsUpdate = true;
    fx.clockDirty = false;
  }

  function fxPercent() {
    if (!fx.total) return 0;
    let done = 0;
    for (let i = 0; i < fx.actIndex && i < fx.acts.length; i++) done += fx.acts[i].secs;
    const act = fx.acts[fx.actIndex];
    return clamp((done + (act ? fx.actT : 0)) / fx.total, 0, 1);
  }
  function actInterval(style) {
    const base = {
      egret:2.72,orchid:1.79,lagoon:1.91,orbit:1.76,cascade:2.24,peony_red: 1.0, peony_gold: 1.0, peony_white: 1.0, willow_gold: 1.45, ring_blue: 1.2,
      heart_pink: 1.4, crossette: 1.65, crackle: 1.1, fan: 1.95, finale: 4.8,
    }[style] || 1.2;
    const pace = 1.4 - 0.6 * fxPercent();       // 越到后面越密
    return base * pace * rand(0.85, 1.15);
  }

  function fxSpawnAct(act) {
    const power = 0.8 + 0.5 * fxPercent();
    const o=fx.origin;
    if(!classic){
      const n=fx.beat++,side=n%2?-1:1;
      const shot=(style,u,h,delay=0)=>{
        const shell=()=>launchShell(style,o.x+fx.right*u,o.z-fx.front*u,power,h);
        if(delay>0)fx.events.push({t:fx.clock+delay,fn:shell});else shell();
      };
      if(act.style==='fan'){
        for(let j=-2;j<=2;j++)shot('fan',j*73,108+Math.abs(j)*26,(j+2)*.143);
      }else if(act.style==='finale')shot('finale',0,165);
      else{
        const style=!fx.ambient&&n%4===2?petalStyles[(n>>2)%petalStyles.length]:act.style;
        const u=n%3===0?0:side*rand(77,136);
        shot(style,u,u===0?rand(158,182):rand(109,154));
        if(u!==0&&n%3===1)shot(style==='cascade'?'lagoon':'cascade',-u,rand(122,159),.44);
      }
      return;
    }
    if (act.style === 'fan') {
      for (let i = 0; i < 7; i++) {
        const dx = (i - 3) * 58, dz = (i - 3) * 26;
        fx.events.push({t: fx.clock + 0.1 + i * 0.09, fn: () => launchShell('fan', o.x + dx, o.z + dz, power, 150 + Math.abs(i - 3) * 30)});
      }
    } else {
      launchShell(act.style, o.x + rand(-150, 150), o.z + rand(-110, 110), power);
      // 一半时间再补一发，天上同时有 2~4 朵
      if (Math.random() < 0.55) {
        fx.events.push({t: fx.clock + rand(0.18, 0.55), fn: () => launchShell(act.style, o.x + rand(-170, 170), o.z + rand(-120, 120), power)});
      }
    }
  }
  function fxEndNatural() {
    const o = {name: fx.name, kind: 'fireworks'};
    fxDispose();
    fx.done = true; fx.lastDone = o; fx.active = false;
    if (!dr.active) audioSilence();
    maybeEnd();
  }

  function fxUpdate(dt) {
    fx.clock+=dt;
    fx.mat.uniforms.uTime.value=fx.clock;
    // 定时事件（十字分裂、扇形、终场）
    for (let i = fx.events.length - 1; i >= 0; i--) {
      if (fx.events[i].t <= fx.clock) {
        const ev = fx.events.splice(i, 1)[0];
        try { ev.fn(); } catch (e) { console.warn('[skyshow] 烟花事件出错', e); }
      }
    }
    // 升空
    for (let i = fx.shells.length - 1; i >= 0; i--) {
      const s = fx.shells[i];
      s.t += dt;
      const p = clamp(s.t / s.dur, 0, 1);
      const e = 1-Math.pow(1-p,1.61);
      const cx = s.x0 + (s.x1 - s.x0) * e, cy = s.y0 + (s.y1 - s.y0) * e, cz = s.z0 + (s.z1 - s.z0) * e;
      const tail=classic?0:Math.max(0,e-.24-.43*(1.-p));
      s.arr[0]=s.x0+(s.x1-s.x0)*tail;s.arr[1]=s.y0+(s.y1-s.y0)*tail;s.arr[2]=s.z0+(s.z1-s.z0)*tail;
      s.arr[3] = cx; s.arr[4] = cy; s.arr[5] = cz;
      s.geo.attributes.position.needsUpdate = true;
      s.mat.opacity = 0.6 * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, p * 1.1)));
      s.emit += dt;
      if (s.emit > 0.055) {
        s.emit = 0;
        fxAdd(cx, cy, cz, rand(-3, 3), rand(-8, 1), rand(-3, 3), 1.3, .83, .34, 2.3, rand(.45,.8), .34, 0, 1.2, .9);
      }
      if (p >= 1) {
        fx.group.remove(s.line);
        s.geo.dispose(); s.mat.dispose();
        fx.shells.splice(i, 1);
        burst(shellBurstStyle(s.style), s.x1,s.y1,s.z1,s.power);
      }
    }
    // 节目推进
    if (!fx.ending) {
      const act = fx.acts[fx.actIndex];
      if (act) {
        fx.actT += dt;
        fx.nextSpawn -= dt;
        if (fx.nextSpawn <= 0) {
          fxSpawnAct(act);
          fx.nextSpawn = actInterval(act.style);
        }
        if (fx.actT >= act.secs) {
          fx.actIndex++;
          fx.actT = 0;
          fx.nextSpawn = 0.15;
          if (fx.actIndex >= fx.acts.length) {
            fx.ending = true;
            fx.endAt=fx.clock+(act.style==='finale'?8.6:6.14);      // 等最后一波粒子落下去
          }
        }
      } else {
        fx.ending = true;
        fx.endAt = fx.clock + 1.0;
      }
    } else if (fx.clock >= fx.endAt) {
      fxEndNatural();
      return;
    }
    // 海面反光衰减
    for (const g of fx.glows) {
      if (g.life > 0) {
        g.life -= dt;
        const a = clamp(g.life / g.max, 0, 1);
        g.mat.uniforms.uOpacity.value = 0.55 * a * a;
        if (g.life <= 0) g.mesh.visible = false;
      }
    }
    // 上传本帧新粒子
    if (fx.clockDirty) {
      const at = fx.geo.attributes;
      at.position.needsUpdate = true;
      at.aVel.needsUpdate = true;
      at.aColor.needsUpdate = true;
      at.aParam.needsUpdate = true;
      at.aTwinkle.needsUpdate = true;
      at.aPhys.needsUpdate = true;
      fx.clockDirty = false;
    }
    fx.streamers?.sync();
    fx.mat.uniforms.uPixelRatio.value = pixelRatio();
  }
  // 粒子数（同屏还剩多少颗没死，给测试页显示）
  function fxAlive() {
    if (!fx.attrs) return 0;
    let n = 0;
    const P = fx.attrs.param;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const age = fx.clock - P[i * 4];
      if (age >= 0 && age < P[i * 4 + 1]) n++;
    }
    return n;
  }

  // ============================ 无人机 ============================
  const dr = {
    active: false, done: false, lastDone: null, name: '', n: 0,
    origin: {x: 0, y: 0, z: 0}, launch: {x: 0, y: 0, z: 0, spread: 520},
    group: null, points: null, geo: null, mat: null,
    pos: null, from: null, goal: null, local: null, kind: null,
    aColor: null, colorFrom: null, colorTo: null, colorT: 0, colorDur: 1.3,
    phase: 'idle', t: 0, dur: 1, stagger: 0, arc: 0, delay: null,
    acts: [], actIndex: 0, shape: '', anim: 'none', pivot: [0, 0], halfW: 1, halfH: 1,
    clock: 0, colorDirty: false, depth: null, animal: false, cloud: null, flight: 'orbit',
  };
  function drInit(n) {
    drDispose();
    const geo = new T.BufferGeometry();
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const phase = new Float32Array(n);
    const alpha = new Float32Array(n);
    const mk = (arr, k) => new T.BufferAttribute(arr, k).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', mk(pos, 3));
    geo.setAttribute('aColor', mk(col, 3));
    geo.setAttribute('aPhase', mk(phase, 1));
    geo.setAttribute('aAlpha', mk(alpha, 1));
    geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    for (let i = 0; i < n; i++) { phase[i] = Math.random(); alpha[i] = 1; }
    const mat = new T.ShaderMaterial({
      uniforms: {uTime: {value: 0}, uPixelRatio: {value: pixelRatio()}, uLight: {value: 1}, uSize: {value: 2}},
      vertexShader: DR_VS, fragmentShader: DR_FS,
      transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: true,
    });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false; pts.renderOrder = 19;
    const group = new T.Group(); group.name = 'skyshow_drones'; group.add(pts); group.userData.noFarCull = group.userData.metroKeep = true;   // 玩法设计 12-05：别让游戏的远处剔除 / 室内隐藏按「点都在原点」的包围盒把它藏掉（stop 后马上再放就看不见）
    scene.add(group);
    dr.group = group; dr.points = pts; dr.geo = geo; dr.mat = mat;
    dr.n = n; dr.pos = pos; dr.aColor = col;
    dr.from = new Float32Array(n * 3);
    dr.alpha = alpha;
    dr.delay = new Float32Array(n);
  }

  function drDispose() {
    if (dr.group) {
      dr.group.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); }
        }
      });
      scene.remove(dr.group);
    }
    dr.group = null; dr.points = null; dr.geo = null; dr.mat = null;
    dr.pos = null; dr.from = null; dr.goal = null; dr.local = null; dr.kind = null;
    dr.depth = null; dr.cloud = null; dr.animal = false;
    dr.aColor = null; dr.colorFrom = null; dr.colorTo = null;
    dr.n = 0; dr.active = false;
  }
  // 起飞场：origin 前方（+Z）260 米的一排点
  function droneLaunchPositions(n) {
    const L = dr.launch;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0.5;
      arr[i * 3] = L.x + (f - 0.5) * L.spread;
      arr[i * 3 + 1] = L.y + 0.4;
      arr[i * 3 + 2] = L.z + rand(-7, 7);
    }
    return arr;
  }

  // 目标点配对：两边按 x+y 排序，第 k 架飞第 k 个点（少交叉、够快）
  function pairToGoal(fromArr, goalArr, n) {
    const A = new Uint32Array(n), B = new Uint32Array(n);
    const ka = new Float32Array(n), kb = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      A[i] = i; B[i] = i;
      ka[i] = fromArr[i * 3] + fromArr[i * 3 + 1] * 0.37;
      kb[i] = goalArr[i * 3] + goalArr[i * 3 + 1] * 0.37;
    }
    A.sort((a, b) => ka[a] - ka[b]);
    B.sort((a, b) => kb[a] - kb[b]);
    const map = new Uint32Array(n);
    for (let k = 0; k < n; k++) map[A[k]] = B[k];
    return map;
  }
  function drAssignShape(sample, colorHex) {
    const n = dr.n;
    const raw = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // 玩法设计 12-05：origin.face（图案正面朝向观众的方向角，0 = 朝 +Z）、origin.scale（放大倍数）；不给就照原来（XY 平面、朝 +Z）
      const sc = dr.scale || 1, px = sample.pts[i * 2] * sc, dz = sample.animal ? sample.depth[i]*sc : rand(-0.8, 0.8), cf = dr.face == null ? 1 : Math.cos(dr.face), sf = dr.face == null ? 0 : Math.sin(dr.face);
      raw[i * 3] = dr.origin.x + px * cf + dz * sf;
      raw[i * 3 + 1] = dr.origin.y + sample.pts[i * 2 + 1] * sc + (sample.animal ? Math.max(0,sample.halfH*sc+35-dr.origin.y) : 0);
      raw[i * 3 + 2] = dr.origin.z - px * sf + dz * cf;
    }
    const map = pairToGoal(dr.pos, raw, n);
    const goal = new Float32Array(n * 3);
    const local = new Float32Array(n * 2), depth = new Float32Array(n);
    const kind = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const j = map[i];
      goal[i * 3] = raw[j * 3]; goal[i * 3 + 1] = raw[j * 3 + 1]; goal[i * 3 + 2] = raw[j * 3 + 2];
      local[i * 2] = sample.pts[j * 2]; local[i * 2 + 1] = sample.pts[j * 2 + 1];
      kind[i] = sample.kind[j];
      depth[i] = sample.depth[j];
    }
    dr.goal = goal; dr.local = local; dr.kind = kind;
    dr.depth = depth; dr.animal = sample.animal;
    dr.mat.uniforms.uSize.value = sample.animal ? 3 : 2;
    dr.shape = sample.shape; dr.anim = sample.anim;
    dr.pivot = sample.pivot; dr.halfW = sample.halfW || 1; dr.halfH = sample.halfH || 1;
    dr.colorFrom = dr.aColor.slice();
    dr.colorTo = buildColors(colorHex, local, n);
    dr.colorT = 0; dr.colorDur = 1.3; dr.colorDirty = true;
  }

  function buildColors(hex, local, n) {
    const base = hexRGB(hex || '#ffffff');
    const out = new Float32Array(n * 3);
    const hh = dr.halfH || 1;
    for (let i = 0; i < n; i++) {
      const g = clamp((local[i * 2 + 1] + hh) / (2 * hh), 0, 1);   // 上亮下暗的渐变
      const k = (0.68 + 0.42 * g) * rand(0.86, 1.16);
      out[i * 3] = Math.min(1.5, base[0] * k);
      out[i * 3 + 1] = Math.min(1.5, base[1] * k);
      out[i * 3 + 2] = Math.min(1.5, base[2] * k);
    }
    return out;
  }
  function colorStep(dt) {
    if (!dr.aColor || dr.colorT >= dr.colorDur) return;
    dr.colorT += dt;
    const a = Math.min(1, dr.colorT / dr.colorDur);
    const A = dr.aColor, F = dr.colorFrom, To = dr.colorTo;
    for (let i = 0; i < A.length; i++) A[i] = F[i] + (To[i] - F[i]) * a;
    dr.colorDirty = true;
  }

  function drStartTransition(idx) {
    dr.from.set(dr.pos);
    dr.actIndex = idx;
    const act = dr.acts[idx];
    const sample = sampleShape(act.shape, dr.n);
    drAssignShape(sample, act.color);
    dr.phase = OLD_DRONES ? 'transition' : 'scatter';
    dr.t = 0; dr.dur = OLD_DRONES ? 2.4 : 2; dr.stagger = 0; dr.arc = 7;
    dr.flight = ['orbit','wave','meteor'][(idx-1)%3]; dr.cloud = new Float32Array(dr.n*3);
    const cf=Math.cos(dr.face||0),sf=Math.sin(dr.face||0),sc=dr.scale;
    for(let i=0;i<dr.n;i++){const f=i/dr.n,a=f*Math.PI*2*5,r=150+(i%8)*9;let x=Math.cos(a)*r,y=Math.sin(a)*65,z=((i%8)-3.5)*9;
      if(dr.flight==='wave'){x=(i%40-19.5)*10;y=(Math.floor(i/40)-19.5)*3.8;z=Math.sin(x*.018)*22;}
      else if(dr.flight==='meteor'){x=f*410-205;y=((i%6)-2.5)*21;z=Math.sin(a)*28;}
      dr.cloud[i*3]=dr.origin.x+(x*cf+z*sf)*sc;dr.cloud[i*3+1]=Math.max(45,dr.origin.y+30+y*sc);dr.cloud[i*3+2]=dr.origin.z+(-x*sf+z*cf)*sc;
    }
  }
  function drStartLand() {
    dr.from.set(dr.pos);
    const ground = droneLaunchPositions(dr.n);
    dr.goal = ground;
    dr.phase = 'land';
    dr.t = 0; dr.dur = 3.2; dr.stagger = 1.0; dr.arc = 6;
    dr.colorTo = dr.aColor.slice(0);   // 颜色不变
    dr.colorT = dr.colorDur;
  }

  function drEndNatural() {
    const o = {name: dr.name, kind: 'drones', shape: dr.shape};
    sndHumStop();
    drDispose();
    dr.done = true; dr.lastDone = o; dr.active = false;
    if (!fx.active) audioSilence();
    maybeEnd();
  }

  function drStart(program, origin) {
    drDispose();
    newShowDone();
    const acts = parseDroneActs(program);
    const n = clamp((program && (program.count || program.drones)) | 0 || MAX_DRONES, 200, MAX_DRONES);
    drInit(n);
    const o = origin || {x: 0, y: 120, z: 0};
    dr.origin = {x: o.x || 0, y: o.y || 0, z: o.z || 0};
    dr.face = o.face == null ? null : o.face; dr.scale = o.scale || 1;   // 玩法设计 12-05
    dr.launch = o.launch
      ? {x: o.launch.x || 0, y: o.launch.y || 0, z: o.launch.z || 0, spread: o.launch.spread || 520}
      : {x: dr.origin.x, y: 0, z: dr.origin.z + 260, spread: 520};
    dr.name = (program && (program.n || program.name || program.id)) || '无人机灯光秀';
    dr.acts = acts;
    dr.actIndex = 0;
    dr.phase = 'takeoff';
    dr.t = 0; dr.dur = 3; dr.stagger = 1.2; dr.arc = 30;
    dr.clock = 0;
    // 起飞位置
    const launch = droneLaunchPositions(n);
    const pos = dr.pos;
    for (let i = 0; i < n * 3; i++) pos[i] = launch[i];
    dr.from.set(launch);
    for (let i = 0; i < n; i++) dr.delay[i] = Math.random() * dr.stagger;
    const sample = sampleShape(acts[0].shape, n);
    drAssignShape(sample, acts[0].color);
    // 起飞时长按最远距离算
    let maxD = 0;
    for (let i = 0; i < n; i++) {
      const d = Math.hypot(dr.goal[i * 3] - launch[i * 3], dr.goal[i * 3 + 1] - launch[i * 3 + 1], dr.goal[i * 3 + 2] - launch[i * 3 + 2]);
      if (d > maxD) maxD = d;
    }
    dr.dur = clamp(maxD / 120, 2.0, 4.6);
    dr.arc = 30;
    sndHumStart();
    dr.mat.uniforms.uPixelRatio.value = pixelRatio();
    dr.active = true; dr.done = false;
  }

  // 图案动画：每帧算偏移，只动 1000 个点
  const animalOut = new Float32Array(3), OLD_DRONES = /[?&]olddroneshow(?:&|$)/.test(location.search);
  function drAnimStep() {
    const n = dr.n, pos = dr.pos, goal = dr.goal, local = dr.local, kind = dr.kind;
    const tt = dr.clock;
    const anim = dr.anim;
    const hw = dr.halfW, hh = dr.halfH;
    const px = dr.pivot[0], py = dr.pivot[1];
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, i2 = i * 2;
      const lx = local[i2], ly = local[i2 + 1];
      let dx = 0, dy = 0, dz = 0;
      dy += Math.sin(tt * 1.6 + (i % 97) * 0.7) * 0.45;         // 群体呼吸感
      if (dr.animal) {animalPose(anim,lx,ly,dr.depth[i],kind[i],tt,hw,hh,animalOut);dx=animalOut[0]-lx;dy=animalOut[1]-ly;dz=animalOut[2]-dr.depth[i];}
      else if (anim === 'flap' && kind[i] === 1) {
        const f = Math.min(1, Math.abs(lx) / (hw * 0.85));
        dy += Math.sin(tt * 3.8) * hh * 0.15 * f;                 // 白鹭扇翅
        dx += -Math.abs(Math.sin(tt * 3.8)) * hh * 0.02 * f * (lx > 0 ? 1 : -1);
      } else if (anim === 'spin' && kind[i] === 1) {
        const a = tt * 0.42;                                      // 摩天轮转
        const ca = Math.cos(a), sa = Math.sin(a);
        dx = (lx - px) * ca - (ly - py) * sa + px - lx;
        dy = (lx - px) * sa + (ly - py) * ca + py - ly;
      } else if (anim === 'wave') {                               // 海浪起伏
        dy += Math.sin(lx * 0.028 + tt * 1.7) * hh * 0.16 + Math.sin(lx * 0.055 - tt * 2.3) * hh * 0.06;
        dz += Math.cos(lx * 0.02 + tt * 1.2) * 6;
      } else if (anim === 'swim') {                               // 鱼游 + 摆尾
        dx += Math.sin(tt * 0.35) * hw * 0.30;
        dy += Math.sin(tt * 1.2) * 4;
        if (lx < -hw * 0.25) {
          const f = Math.min(1, (-hw * 0.25 - lx) / (hw * 0.75));
          dy += Math.sin(tt * 6.0 + lx * 0.05) * 12 * f;
        }
      } else if (anim === 'beat') {                               // 心形跳动
        const s = 1 + 0.045 * Math.sin(tt * 3.4) + 0.022 * Math.sin(tt * 6.8);
        dx = lx * (s - 1); dy += ly * (s - 1);
      } else if (anim === 'steam' && kind[i] === 2) {             // 沙茶面热气
        dx += Math.sin(tt * 1.1 + ly * 0.06) * 5;
        dy += Math.sin(tt * 1.7 + lx * 0.05) * 9 + 4;
      } else if (anim === 'bob') {                                // 飞机轻轻上下
        dy += Math.sin(tt * 1.25) * 5;
        dx += Math.sin(tt * 0.8) * 2;
      }
      const blend=OLD_DRONES?1:ease(Math.min(1,dr.t/1.3)),sc=dr.scale*blend,cf=Math.cos(dr.face||0),sf=Math.sin(dr.face||0);
      pos[i3] = goal[i3] + (dx*cf+dz*sf)*sc;
      pos[i3 + 1] = goal[i3 + 1] + dy*sc;
      pos[i3 + 2] = goal[i3 + 2] + (-dx*sf+dz*cf)*sc;
    }
  }

  function drUpdate(dt) {
    if (!dr.active || !dr.points) return;
    dr.clock += dt;
    const n = dr.n, pos = dr.pos, goal = dr.goal, from = dr.from;
    let moved = false;
    if (dr.phase === 'flight') {
      dr.t+=dt;const p=Math.min(1,dr.t/dr.dur),e=ease(p),env=Math.sin(Math.PI*p)**2,cf=Math.cos(dr.face||0),sf=Math.sin(dr.face||0);
      for(let i=0;i<n;i++){const j=i*3,b=dr.cloud,wx=b[j]-dr.origin.x,wz=b[j+2]-dr.origin.z;let x=wx*cf-wz*sf,z=wx*sf+wz*cf,y=b[j+1];
        if(dr.flight==='orbit'){const a=Math.PI*2*e,xx=x;x=xx*Math.cos(a)-z*Math.sin(a);z=xx*Math.sin(a)+z*Math.cos(a);}
        else if(dr.flight==='wave'){y+=Math.sin(x*.018-p*Math.PI*4)*18*env;z+=Math.cos(x*.018-p*Math.PI*4)*24*env;}
        else{x+=Math.sin(p*Math.PI*2)*90*env;y+=Math.sin(p*Math.PI*4+i/n*6)*25*env;z+=Math.sin(p*Math.PI*2)*35*env;}
        pos[j]=dr.origin.x+x*cf+z*sf;pos[j+1]=y;pos[j+2]=dr.origin.z-x*sf+z*cf;
      }
      if(p>=1){dr.from.set(pos);dr.phase='transition';dr.t=0;dr.dur=3;dr.arc=10;}moved=true;
    } else if (dr.phase === 'takeoff' || dr.phase === 'transition' || dr.phase === 'land' || dr.phase === 'scatter') {
      dr.t += dt;
      const isTakeoff = dr.phase === 'takeoff';
      for (let i = 0; i < n; i++) {
        const delay = isTakeoff ? dr.delay[i] : (dr.phase === 'land' ? dr.delay[i] * 0.8 : 0);
        let p = (dr.t - delay) / dr.dur;
        p = p < 0 ? 0 : p > 1 ? 1 : p;
        const e = ease(p);
        const i3 = i * 3;
        const target=dr.phase==='scatter'?dr.cloud:goal;
        pos[i3] = from[i3] + (target[i3] - from[i3]) * e;
        pos[i3 + 1] = from[i3 + 1] + (target[i3 + 1] - from[i3 + 1]) * e + Math.sin(Math.PI * e) * dr.arc;
        pos[i3 + 2] = from[i3 + 2] + (target[i3 + 2] - from[i3 + 2]) * e;
      }
      colorStep(dt);
      if (dr.t >= dr.dur + (isTakeoff ? dr.stagger : (dr.phase === 'land' ? dr.stagger : 0))) {
        if (dr.phase === 'scatter') {dr.phase='flight';dr.t=0;dr.dur=3;}
        else if (dr.phase === 'takeoff') { dr.phase = 'hold'; dr.t = 0; }
        else if (dr.phase === 'transition') { dr.phase = 'hold'; dr.t = 0; }
        else { drEndNatural(); return; }
      }
      moved = true;
    } else if (dr.phase === 'hold') {
      dr.t += dt;
      drAnimStep();
      colorStep(dt);
      moved = true;
      const act = dr.acts[dr.actIndex];
      if (act && dr.t >= act.secs) {
        if (dr.actIndex + 1 < dr.acts.length) drStartTransition(dr.actIndex + 1);
        else drStartLand();
      }
    }
    if (dr.phase === 'land') {
      // 降落最后一段灯慢慢灭
      const fade = clamp((dr.dur + dr.stagger - dr.t) / 1.0, 0, 1);
      dr.mat.uniforms.uLight.value = fade;
    } else {
      dr.mat.uniforms.uLight.value = 1;
    }
    if (moved) {
      dr.geo.attributes.position.needsUpdate = true;
      if (dr.colorDirty) { dr.geo.attributes.aColor.needsUpdate = true; dr.colorDirty = false; }
    }
    dr.mat.uniforms.uTime.value = dr.clock;
    dr.mat.uniforms.uPixelRatio.value = pixelRatio();
    sndHumUpdate(camera.position.distanceTo(_v.set(dr.origin.x, dr.origin.y, dr.origin.z)));
  }

  // ============================ 节目单解析 ============================
  function parseFireActs(program) {
    const arr = program && (program.acts || program.segments || program.shots || program.items);
    const list = Array.isArray(arr) && arr.length ? arr : [{style: 'peony_gold', secs: 6}];
    return list.map(a => ({
      style: FIRE_STYLES.indexOf(a && a.style) >= 0 ? a.style : 'peony_gold',
      secs: Math.max(1.5, Number(a && a.secs) || 6),
      name: (a && a.name) || '',
    }));
  }
  function parseDroneActs(program) {
    const arr = program && ((OLD_DRONES && program.legacyShapes) || program.shapes || program.acts || program.segments || program.items);
    const list = Array.isArray(arr) && arr.length ? arr : [{shape: 'egret', color: '#ffffff', secs: 10}];
    return list.map(a => {
      const shape = a && SHAPES[a.shape] ? a.shape : 'egret';
      return {
        shape,
        color: (a && typeof a.color === 'string') ? a.color : (SHAPE_COLORS[shape] || '#ffffff'),
        secs: Math.max(3, Number(a && a.secs) || 10),
        name: (a && a.name) || '',
      };
    });
  }

  // ============================ 对外接口 ============================
  const api = {
    playFireworks(program, origin) {
      try { fxStart(program, origin); } catch (e) { console.error('[skyshow] playFireworks 出错', e); }
    },
    playDrones(program, origin) {
      try { drStart(program, origin); } catch (e) { console.error('[skyshow] playDrones 出错', e); }
    },
    stop() {
      // 立刻清干净：场景里的物体、灯光、声音全停
      fxDispose();
      drDispose();
      sndHumStop();
      audioSilence();
      fx.done = false; dr.done = false; endFired = false;
      fx.lastDone = null; dr.lastDone = null;
    },
    pause(value){
      if(paused===value)return;paused=value;
      if(!listener&&actx&&actx.state!=='closed'){
        const op=value?actx.suspend():actx.resume();op?.catch(()=>{});
      }
    },
    update(dt) {
      if(paused)return;
      const d = clamp(Number(dt) || 0, 0, 0.1);
      if (fx.active) fxUpdate(d);
      if (dr.active) drUpdate(d);
    },
    onEnd(fn) { if (typeof fn === 'function') endHandlers.push(fn); },
    get playing() { return !!(fx.active || dr.active); },
    // 额外只读诊断（测试页/玩法设计排查用；不影响接口）
    debug() {
      return {
        playing: !!(fx.active || dr.active),
        particles: fxAlive(),
        maxParticles: MAX_PARTICLES,
        drones: dr.active ? dr.n : 0,
        fireworks: {
          active: fx.active, name: fx.name, ending: fx.ending,
          actIndex: fx.actIndex, actCount: fx.acts.length,
          style: (fx.acts[fx.actIndex] && fx.acts[fx.actIndex].style) || '',
          percent: +fxPercent().toFixed(3),
        },
        dronesInfo: {
          active: dr.active, name: dr.name, phase: dr.phase,
          actIndex: dr.actIndex, actCount: dr.acts.length, shape: dr.shape,
          flight: dr.flight, phaseTime: dr.t, phaseDuration: dr.dur,
          percent: dr.acts.length ? +(dr.actIndex / dr.acts.length).toFixed(3) : 0,
        },
        audio: {
          state: actx ? actx.state : 'none',
          sources: liveNodes.size,
          last: lastSound,
        },
        shapes: Object.keys(SHAPES),
      };
    },
  };
  return api;
}
