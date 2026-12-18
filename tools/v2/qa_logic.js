// 每帧逻辑拆账（地编 2026-12-18）：开车或走路沿一条路走一段，记每个模块每帧花多少毫秒（平均、最高），以及画面那一下多久
// const L = await import('/tools/v2/qa_logic.js'); L.wrap(); await L.drive('中山路', 40); await L.walk('中山路', 40); L.table('中山路·开车')
const V = () => window.__v2;
export const S = {};          // 当前一段的账：S[名字] = [次数, 总毫秒, 最高]
let frames = 0, cur = null;
const add = (k, d) => {const q = cur[k] || (cur[k] = [0, 0, 0]); q[0]++; q[1] += d; if (d > q[2]) q[2] = d;};
function wrapFn(obj, key, name) {
  const f = obj?.[key]; if (typeof f !== 'function' || f.__qaL) return;
  const g = function (...a) {const t = performance.now(); try {return f.apply(this, a);} finally {if (cur) add(name, performance.now() - t);}};
  g.__qaL = true; obj[key] = g;
}
// 主循环里能包到的大模块 + 每个 onFrame（用源码开头当名字，之后到文件里搜是谁）
export function wrap() {
  const v = V(), C = v.ctx;
  wrapFn(v.city, 'update', 'city.update'); wrapFn(v.marks, 'update', 'marks.update'); wrapFn(v.street, 'update', 'street.update');
  wrapFn(v.drive, 'update', 'drive.update'); wrapFn(v.drive, 'camera', 'drive.camera'); wrapFn(v.mini, 'update', 'mini.update');
  wrapFn(v.guide, 'update', 'guide.update'); wrapFn(v.station, 'update', 'station.update');
  const L = C.onFrame || [];
  for (let i = 0; i < L.length; i++) {const f = L[i]; if (f.__qaL) continue;
    const src = String(f.__qaSrc || f).replace(/\s+/g, ' ').slice(0, 90), name = 'onFrame: ' + src;
    const g = function (dt) {const t = performance.now(); try {return f(dt);} finally {if (cur) add(name, performance.now() - t);}};
    g.__qaL = true; g.__qaSrc = src; L[i] = g;}
}
const key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {code}));
function path(name, maxLen = 1400) {
  const N = V().ctx.W.names, it = Array.isArray(N) ? N : [...N];
  const p = it.filter(([n]) => n === name).map(([, p]) => p).sort((a, b) => b.length - a.length)[0];
  const pts = [p[0]]; let L = 0; for (let i = 1; i < p.length && L < maxLen; i++) {L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); pts.push(p[i]);}
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = d => {d = Math.max(0, Math.min(cum.at(-1), d)); let i = 0; while (i < pts.length - 2 && cum[i + 1] < d) i++; const t = (d - cum[i]) / ((cum[i + 1] - cum[i]) || 1); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t];};
  const proj = (x, z) => {let best = [1e9, 0]; for (let i = 0; i < pts.length - 1; i++) {const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z); if (d < best[0]) best = [d, cum[i] + t * Math.sqrt(L2)];} return best[1];};
  return {at, proj, len: cum.at(-1)};
}
// 一段：每帧 step + draw，量逻辑（step）和画面（draw + 等显卡画完）
async function run(label, sec, each) {
  const v = V(), R = v.ctx.renderer, gl = R.getContext(), px = new Uint8Array(4), n = Math.round(sec * 30);
  cur = S[label] = {}; const steps = [], draws = [], big = S[label].__big = [];
  for (let f = 0; f < n; f++) {
    each(f); const np = R.info.programs.length; UP.length = 0;
    const t0 = performance.now(); v.step(1 / 30); const t1 = performance.now(); v.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t2 = performance.now();
    steps.push(t1 - t0); draws.push(t2 - t1);
    if (t2 - t1 > 40 || R.info.programs.length > np) big.push({f, 逻辑: Math.round(t1 - t0), 画面: Math.round(t2 - t1), progs: R.info.programs.slice(np), ups: UP.slice()});
    if (f % 30 === 29) await new Promise(r => setTimeout(r, 0));
  }
  cur = null; const sum = steps.reduce((a, b) => a + b, 0); S[label].__avg = sum / n; const q = (l, p) => +[...l].sort((a, b) => a - b)[Math.floor(l.length * p)].toFixed(1);
  S[label].__ = {帧: n, 逻辑中位: q(steps, .5), 逻辑95: q(steps, .95), 逻辑最高: +Math.max(...steps).toFixed(0), 画面中位: q(draws, .5), 画面95: q(draws, .95), 画面最高: +Math.max(...draws).toFixed(0)};
  return S[label].__;
}
export async function drive(name, sec = 40, speed = 12) {
  const v = V(), D = v.drive, P = path(name), p0 = P.at(5), p1 = P.at(15);
  v.setMode('drive'); D.placeOnRoad?.(p0[0], p0[1]); D.S.yaw = Math.atan2(p1[0] - D.S.x, p1[1] - D.S.z); D.S.v = speed * .6;
  for (let i = 0; i < 30; i++) v.step(1 / 30);
  let down = false; const s0 = P.proj(D.S.x, D.S.z);
  const r = await run(name + '·开车', sec, () => {const s = P.proj(D.S.x, D.S.z), tg = P.at(s + 10), want = Math.atan2(tg[0] - D.S.x, tg[1] - D.S.z);
    D.S.yaw += Math.atan2(Math.sin(want - D.S.yaw), Math.cos(want - D.S.yaw)) * .5;
    const w = Math.abs(D.S.v) < speed; if (w !== down) {key('KeyW', w); down = w;}});
  key('KeyW', false); r.走了米 = Math.round(P.proj(D.S.x, D.S.z) - s0); return r;
}
export async function walk(name, sec = 40, from = 40) {
  const v = V(), Pl = v.P, P = path(name), p0 = P.at(from), p1 = P.at(from + 10);
  v.walk(p0[0], p0[1], Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) * 180 / Math.PI);
  for (let i = 0; i < 30; i++) v.step(1 / 30);
  const s0 = P.proj(Pl.x, Pl.z); key('KeyW', true); key('ShiftLeft', true);
  const r = await run(name + '·走路', sec, () => {const s = P.proj(Pl.x, Pl.z), tg = P.at(s + 8); Pl.yaw = Math.atan2(tg[0] - Pl.x, tg[1] - Pl.z);});
  key('KeyW', false); key('ShiftLeft', false); r.走了米 = Math.round(P.proj(Pl.x, Pl.z) - s0); return r;
}
// 第一次出现时的上传：钩住 texImage2D / texSubImage2D / texStorage2D，记下这一帧传了哪些图（尺寸 + 源对象，最后再对回是哪件东西的贴图）
const UP = []; let hooked = false;
export function hookGL() {if (hooked) return; hooked = true; const gl = V().ctx.renderer.getContext();
  for (const n of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D']) {const f = gl[n].bind(gl); gl[n] = (...a) => {const src = a.find(x => x && typeof x === 'object' && ('width' in x) && !(x instanceof ArrayBuffer) && !ArrayBuffer.isView(x)); const w = src ? src.width : a[3], h = src ? src.height : a[4]; if (w * h >= 256 * 256) UP.push({w, h, src, n}); return f(...a);};}}
// 把这一段里画面超过 40 毫秒、或新编了着色器的帧，对回是哪些东西
export function blame(label, lim = 30) {
  const C = V().ctx, R = C.renderer, tex = new Map(), prog = new Map();
  C.scene.traverse(o => {for (const m of [].concat(o.material || [])) {const pp = R.properties.get(m)?.currentProgram; if (pp && !prog.has(pp)) prog.set(pp, (o.name || o.parent?.name || o.type) + ' / ' + (m.name || m.type));
    for (const k in m) {const t = m[k]; if (t && t.isTexture && t.image && !tex.has(t.image)) tex.set(t.image, (t.name || k) + ' @ ' + (o.name || o.parent?.name || o.type) + ' / ' + (m.name || m.type));}
    for (const u of Object.values(m.uniforms || {})) {const t = u?.value; if (t && t.isTexture && t.image && !tex.has(t.image)) tex.set(t.image, (t.name || 'uniform') + ' @ ' + (o.name || o.parent?.name || o.type));}}});
  return S[label].__big.filter(b => b.画面 > 40 || b.progs.length).slice(0, lim).map(b => ({f: b.f, 逻辑: b.逻辑, 画面: b.画面, 新着色器: b.progs.map(p => prog.get(p) || p.name).slice(0, 6), 新着色器数: b.progs.length,
    传图: b.ups.map(u => u.w + 'x' + u.h + ' ' + (tex.get(u.src) || (u.src?.constructor?.name || u.n))).slice(0, 6), 传图数: b.ups.length}));
}
// 前十名：按每帧平均毫秒排（总毫秒 / 这一段的帧数）
export function table(label, top = 10) {
  const s = S[label], n = s.__.帧;
  const known = Object.entries(s).filter(([k]) => !k.startsWith('__')).reduce((a, [, q]) => a + q[1], 0) / n;
  return {总: {...s.__, 逻辑平均: +s.__avg.toFixed(2), 其中没包到的: +(s.__avg - known).toFixed(2)}, 前十: Object.entries(s).filter(([k]) => !k.startsWith('__')).map(([k, q]) => [k, +(q[1] / n).toFixed(2), +q[2].toFixed(1), q[0]]).sort((a, b) => b[1] - a[1]).slice(0, top)};
}
