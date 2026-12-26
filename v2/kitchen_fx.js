import {audioOut} from './sound_desk.js?v=1012';
// v2/kitchen_fx.js
// 四个做饭小游戏（摇奶茶 / 沙茶面后厨 / 夜市烤串 / 功夫茶）公用的「厨房手感包」（外包任务书 31，第一、二、三阶段共用）。
// 这是四个面板之间唯一允许互相 import 的文件：只放公用的东西，不碰任何面板的判分逻辑。
//
// 用法：
//   import {makeKitchenFx} from './kitchen_fx.js';
//   const fx = makeKitchenFx(canvas, {unit: 1});        // unit：面板画布「1 逻辑像素」等于多少屏幕像素的倒数（功夫茶按 900×520 场景坐标画，传 1/sc）
//   fx.sfx('pour', .9)  /  fx.sfx('pour', 0)            // 持续音：音量 > 0 开始/调音量，<= 0 淡出停止
//   fx.perfect(x, y)  fx.coins(x0, y0, x1, y1, n)  fx.float('+¥3', x, y, '#ffd75e')  fx.shake(3)
//   fx.combo.hit(ok)  fx.tip(3)  fx.tipMul()  fx.countdown(剩余秒数)  fx.setHud({x,y,w,h})  fx.reset()
//   fx.update(dt)  fx.draw(ctx)  fx.destroy()
//
// 插画：一律先探 webp、再探 png（目录里有一张在就整目录按那个格式取），没有图就用代码画的替代，不会白屏、不产生 JS 报错。
// 音效：全部 WebAudio 合成，不用任何外部音频文件；总开关存 localStorage 的 xm.sfx（默认开），面板右下角有 🔊 小按钮。
// 清理：AudioContext、按钮、<style>、监听、屏震 transform 在 destroy() 里一次清干净。
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
const MINIGAME = '../assets/ui/minigame/';
// ===================== 插画探测（先 webp 再 png，没图就用代码画） =====================
// 每个目录探一张「哨兵图」：它在 → 这一目录有图，后面按探测到的扩展名取；它不在 → 整目录不再发请求，全部用代码画的替代。
const DIRS = {
  ui: {sentinel: 'ticket'},
  customers: {sentinel: 'cus_student_calm'},
  fx: {sentinel: 'fx_ice'},
  upgrade: {sentinel: 'up_sealer2'},
  milktea: {sentinel: 'done_milk'},
  cook: {sentinel: 'bowl_rice'},
  bbq: {sentinel: 'eggplant'},
  tea: {sentinel: 'pet_1'},
};
for (const k in DIRS) { DIRS[k].state = 0; DIRS[k].ext = 'webp'; }   // state：0 没探过 / 1 有图 / 2 没图 / 3 探测中
const IMG = Object.create(null), IMG_REQ = Object.create(null);
const imgUrl = (dir, name, ext) => new URL(MINIGAME + dir + '/' + name + '.' + ext, import.meta.url).href;
function probeDir(dir) {
  const d = DIRS[dir]; if (!d || d.state !== 0) return;
  d.state = 3;
  const tryExt = i => {
    if (i >= 2) { d.state = 2; return; }
    const ext = i === 0 ? 'webp' : 'png', im = new Image();
    im.onload = () => { d.ext = ext; d.state = 1; };
    im.onerror = () => tryExt(i + 1);
    try { im.src = imgUrl(dir, d.sentinel, ext); } catch (e) { d.state = 2; }
  };
  tryExt(0);
}
// 取一张插画：还没探过就顺手探一下（这一帧返回 null，下一帧起有图就返回 Image）
function imgOf(dir, name) {
  const d = DIRS[dir]; if (!d) return null;
  if (d.state === 0) { probeDir(dir); return null; }
  if (d.state !== 1) return null;
  const key = dir + '/' + name, got = IMG[key];
  if (got !== undefined) return got && got.complete && got.naturalWidth ? got : null;
  if (IMG_REQ[key]) return null;
  IMG_REQ[key] = 1;
  const im = new Image();
  im.onload = () => { IMG[key] = im; };
  im.onerror = () => { IMG[key] = null; };
  try { im.src = imgUrl(dir, name, d.ext); } catch (e) { IMG[key] = null; }
  return null;
}
// ===================== 音效（WebAudio 合成） =====================
const SFX_LS = 'xm.sfx';
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 存不了就这次会话有效 */ } };
let ac = null, master = null, nbuf = null, muted = false;
const loops = Object.create(null);
function ctxOn() {
  if (muted) return null;
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain(); master.gain.value = .72;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 20; comp.ratio.value = 3.5; comp.attack.value = .003; comp.release.value = .18;
      master.connect(comp); comp.connect(audioOut(ac,'ui'));
      const n = Math.floor(ac.sampleRate * 1.2);
      nbuf = ac.createBuffer(1, n, ac.sampleRate);
      const d = nbuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  } catch (e) { return null; }
}
// 一个音：从 f0 滑到 f1（f1 省略就是不变），dur 秒后收干净
function tone(f0, f1, dur, vol, type, delay) {
  const c = ctxOn(); if (!c) return;
  try {
    const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0003, vol), t + Math.min(.014, dur * .3));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .03);
  } catch (e) {}
}
// 一段噪声：做「哗、沙、滋、咔」这些摩擦声
function noiseHit(dur, vol, freq, type, q, delay) {
  const c = ctxOn(); if (!c) return;
  try {
    const t = c.currentTime + (delay || 0), s = c.createBufferSource(); s.buffer = nbuf;
    const f = c.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = freq || 2000; f.Q.value = q || 1;
    const g = c.createGain(); g.gain.setValueAtTime(Math.max(.0003, vol), t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .6); s.stop(t + dur + .03);
  } catch (e) {}
}
// 持续音（倒水 / 烤炉滋滋）：音量可随时调；关的时候淡出，不留残余
function loopOn(name, vol) {
  const c = ctxOn(); if (!c) return;
  const L = loops[name];
  if (L) { try { L.g.gain.setTargetAtTime(Math.max(.0001, vol), c.currentTime, .06); } catch (e) {} return; }
  try {
    const src = c.createBufferSource(); src.buffer = nbuf; src.loop = true;
    const f = c.createBiquadFilter(), g = c.createGain();
    if (name === 'pour') { f.type = 'bandpass'; f.frequency.value = 1050; f.Q.value = .9; }
    else { f.type = 'highpass'; f.frequency.value = 2400; }
    g.gain.value = .0001;
    src.connect(f); f.connect(g); g.connect(master); src.start();
    g.gain.setTargetAtTime(Math.max(.0001, vol), c.currentTime, .07);
    let lfo = null, lg = null;
    if (name === 'pour') {                                  // 倒水：水量忽大忽小的「哗——」
      lfo = c.createOscillator(); lfo.frequency.value = 8.5; lg = c.createGain(); lg.gain.value = Math.max(.02, vol * .25);
      lfo.connect(lg); lg.connect(g.gain); lfo.start();
    }
    loops[name] = {src: src, g: g, lfo: lfo};
  } catch (e) {}
}
function loopOff(name) {
  const L = loops[name]; if (!L) return;
  delete loops[name];
  try {
    if (ac) { const t = ac.currentTime; L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(.0001, t, .05); L.src.stop(t + .4); if (L.lfo) L.lfo.stop(t + .4); }
    else L.src.stop();
  } catch (e) {}
}
function sfx(name, vol) {
  if (muted) return;
  const v = vol == null ? 1 : Math.max(0, vol);
  if (v <= 0) { if (name === 'pour' || name === 'sizzle' || name === 'shake') loopOff(name); return; }
  switch (name) {
    case 'pour': loopOn('pour', .46 * v); return;                      // 倒水「哗——」（持续，start/stop）
    case 'sizzle': loopOn('sizzle', .30 * v); return;                  // 烤 / 下锅「滋——」（持续，音量随火候变）
    case 'sizzle_burst':                                               // 一下子的「滋啦」：翻面、刷酱、窜火
      noiseHit(.22, .13 * v, 2600, 'highpass', .8); tone(2400, 1500, .1, .03 * v, 'triangle'); return;
    case 'ice':                                                        // 冰块「叮当」两三下
      for (let i = 0; i < 3; i++) { const d = i * .085; tone(2350 + i * 260, 1950 + i * 220, .07, .085 * v, 'triangle', d); noiseHit(.05, .08 * v, 4200, 'highpass', .7, d); }
      return;
    case 'shake':                                                      // 摇杯「沙沙沙」
      for (let i = 0; i < 5; i++) noiseHit(.07, .11 * v, 1700 + (i % 2) * 520, 'bandpass', 1.3, i * .072);
      tone(230, 180, .34, .035 * v, 'triangle'); return;
    case 'seal':                                                       // 封口「咔嗒」
      tone(920, 700, .03, .10 * v, 'square'); tone(180, 118, .1, .12 * v, 'sine', .02); noiseHit(.06, .07 * v, 3000, 'highpass', .8, .02); return;
    case 'plop':                                                       // 东西掉进锅 / 杯里「扑通」
      tone(560, 88, .18, .15 * v, 'sine'); noiseHit(.14, .06 * v, 820, 'bandpass', 1.1, .02); return;
    case 'chop':                                                       // 切菜 / 码料「笃」
      tone(152, 64, .09, .17 * v, 'sine'); noiseHit(.05, .11 * v, 2500, 'highpass', 1.5); return;
    case 'bell':                                                       // 出餐铃「叮——」
      tone(1046, 1046, .5, .09 * v, 'sine'); tone(1568, 1568, .42, .05 * v, 'sine'); tone(2093, 2093, .3, .025 * v, 'sine'); return;
    case 'coin':                                                       // 收钱「哗啦」
      tone(1900, 1900, .06, .05 * v, 'square'); tone(2450, 2450, .05, .04 * v, 'square', .05); noiseHit(.16, .04 * v, 5200, 'highpass', .6, .02); return;
    case 'happy':                                                      // 客人满意：上扬两个音
      tone(659, 659, .11, .10 * v, 'triangle'); tone(988, 988, .17, .09 * v, 'triangle', .1); return;
    case 'meh':                                                        // 客人不满意：下沉一个音
      tone(392, 247, .24, .09 * v, 'sawtooth'); tone(196, 196, .1, .025 * v, 'sine', .12); return;
    case 'perfect':                                                    // 「完美」：清亮的上行三连音
      tone(880, 880, .1, .09 * v, 'triangle'); tone(1175, 1175, .1, .08 * v, 'triangle', .07); tone(1568, 1568, .2, .08 * v, 'triangle', .14);
      noiseHit(.2, .025 * v, 7200, 'highpass', .6); return;
    case 'combo':                                                      // 连击升档：比 perfect 更亮
      [988, 1319, 1568, 1976].forEach((f, i) => tone(f, f, .1, .06 * v, 'triangle', i * .055));
      noiseHit(.26, .03 * v, 8000, 'highpass', .6); return;
    case 'tick':                                                       // 倒计时最后 10 秒的滴答
      tone(1500, 1500, .028, .06 * v, 'square'); noiseHit(.02, .04 * v, 5200, 'highpass', 1.2); return;
    default: return;
  }
}
// ===================== 手感包本体 =====================
let SEQ = 0;
export function makeKitchenFx(canvas, opts = {}) {
  const cv = canvas, uid = 'xmfx' + (++SEQ);
  let unit = opts.unit > 0 ? +opts.unit : 1;             // 逻辑像素 → 绘制尺寸的换算（功夫茶的场景坐标用）
  const comboNote = typeof opts.comboNote === 'string' && opts.comboNote ? opts.comboNote : '小费 ×{m}';   // 连击加成那行字（功夫茶没有小费，换成「加成」）
  let closed = false, T = 0;
  let pulse = 0, shakeT = 0, shakeMag = 0, comboPop = 0, flash = 0;
  let hudRect = null, lastTick = 99, rushOn = false;
  const parts = [], floats = [], coinArr = [], rings = [];
  muted = lsGet(SFX_LS, '1') === '0';                    // 总开关：默认开，'0' 是关
  const cw = () => Math.max(1, cv.clientWidth || window.innerWidth || 1280) * unit;
  const ch = () => Math.max(1, cv.clientHeight || window.innerHeight || 720) * unit;
  // ---- 连击：连续满意加一档（3 / 6 / 10 连击升档），小费 ×1 / ×1.2 / ×1.5 / ×2；不满意或客人走掉归零 ----
  const combo = {
    n: 0, mul: 1, best: 0,
    hit(ok) {
      if (!ok) { this.miss(); return this.mul; }
      this.n++; if (this.n > this.best) this.best = this.n;
      const next = this.n >= 10 ? 2 : this.n >= 6 ? 1.5 : this.n >= 3 ? 1.2 : 1;
      if (next > this.mul) { comboPop = 1; sfx('combo', 1); float('连击 ×' + this.n, cw() * .5, ch() * .17, '#ffd75e', .85); }
      this.mul = next;
      return this.mul;
    },
    miss() {
      if (this.n >= 3) float('连击断了', cw() * .5, ch() * .17, '#ffb0a0', .75);
      this.n = 0; this.mul = 1;
      return this.mul;
    },
  };
  // ---- 飞金币：沿弧线飞向记分牌，落地时记分牌数字跳一下（fx.draw 里画，fx.pulse 给面板算缩放） ----
  function coins(fromX, fromY, toX, toY, n) {
    const cnt = clamp(Math.round(n || 1), 1, 8);
    for (let i = 0; i < cnt; i++) coinArr.push({x0: fromX + rnd(-6, 6) * unit, y0: fromY + rnd(-6, 6) * unit, x1: toX + rnd(-8, 8) * unit, y1: toY + rnd(-5, 5) * unit,
      t: -i * .05, dur: .46 + Math.random() * .14, spin: rnd(0, TAU), size: rnd(15, 20) * unit, im: imgOf('ui', 'coin')});
    sfx('coin', .95);
  }
  // ---- 飘字：加一点向上的速度，慢慢淡出 ----
  function float(text, x, y, color, life) {
    if (text == null) return;
    floats.push({text: String(text), x: x, y: y, color: color || '#ffe08a', t: 0, life: life > 0 ? life : .95});
    if (floats.length > 24) floats.shift();
  }
  // ---- 完美：星光一团 + 「完美！」往上飘 + 轻微屏震 ----
  function perfect(x, y, text) {
    sfx('perfect', 1); shake(2.6); spark(x, y);
    float(text || '完美！', x, y - 26 * unit, '#ffe9a8', 1.05);
  }
  function spark(x, y) {
    const im = imgOf('ui', 'sparkle');
    rings.push({x: x, y: y, t: 0, life: .3, r: 8 * unit});
    parts.push({kind: 'sfxstar', x: x, y: y, t: 0, life: .52, max: .52, im: im, rot: rnd(0, TAU), size: (94 + rnd(-12, 12)) * unit});
    for (let i = 0; i < 12; i++) {
      const a = rnd(0, TAU), sp = rnd(60, 210) * Math.max(.7, unit);
      parts.push({kind: 'ray', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50 * unit, g: 300 * unit, life: rnd(.26, .58), max: .58,
        size: rnd(1.6, 3.4) * unit, color: Math.random() < .5 ? '#fff3c0' : '#ffc94a'});
    }
    if (parts.length > 220) parts.splice(0, parts.length - 220);
  }
  function shake(strength) {
    shakeMag = clamp(strength > 0 ? strength : 3, .6, 6);
    shakeT = .16;
  }
  function update(dt) {
    if (closed) return;
    T += dt; dtLast = dt;
    if (shakeT > 0) {                                    // 屏震：直接挪画布（2~3 像素、0.15 秒），松手后回到原位
      shakeT = Math.max(0, shakeT - dt);
      const k = (shakeT / .16) * shakeMag;
      if (k > .05) cv.style.transform = 'translate(' + (Math.sin(T * 127) * k).toFixed(2) + 'px,' + (Math.cos(T * 93) * k).toFixed(2) + 'px)';
      else cv.style.transform = '';
    }
    pulse = Math.max(0, pulse - dt * 2.8);
    comboPop = Math.max(0, comboPop - dt * 3.2);
    flash = Math.max(0, flash - dt * 4);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.t += dt;
      if (p.kind !== 'sfxstar') { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
      if (p.t >= p.life) parts.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i]; r.t += dt; if (r.t >= r.life) rings.splice(i, 1); }
    for (let i = coinArr.length - 1; i >= 0; i--) {
      const c = coinArr[i]; c.t += dt;
      if (c.t >= c.dur) { coinArr.splice(i, 1); pulse = 1; }
    }
    for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.t += dt; if (f.t >= f.life) floats.splice(i, 1); }
    if (show) { show.t += dt; if (show.t >= SHOW_GROW + .15 + SHOW_FLY + .05) show = null; }
  }
  // ---- 画：星光 / 金币 / 飘字 / 连击标记（都画在面板画布的坐标系里） ----
  function draw(ctx) {
    if (closed) return;
    const u = unit;
    rings.forEach(r => {
      const k = r.t / r.life, a = 1 - k;
      ctx.save(); ctx.globalAlpha = a * .8; ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = Math.max(1.2, 3 * u * a);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r + k * 46 * u, 0, TAU); ctx.stroke(); ctx.restore();
    });
    parts.forEach(p => {
      const k = clamp(p.t / p.life, 0, 1), a = 1 - k;
      if (p.kind === 'sfxstar') {                        // 星光爆点（有插画用插画，没有就画四角星芒）
        ctx.save(); ctx.globalAlpha = a;
        if (p.im) { const s = p.size * (1 + k * .55); ctx.translate(p.x, p.y); ctx.rotate(p.rot + k * .8); ctx.drawImage(p.im, -s / 2, -s / 2, s, s); }
        else starShape(ctx, p.x, p.y, p.size * (1 + k * .55), a);
        ctx.restore(); return;
      }
      if (p.kind === 'ray') {
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.translate(p.x, p.y); ctx.rotate(p.t * 7);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 2.1); ctx.restore(); return;
      }
    });
    coinArr.forEach(c => {                               // 金币：从出餐口沿弧线飞进记分牌
      if (c.t < 0) return;
      const k = clamp(c.t / c.dur, 0, 1), e = 1 - Math.pow(1 - k, 2), x = c.x0 + (c.x1 - c.x0) * e;
      const y = c.y0 + (c.y1 - c.y0) * e - Math.sin(k * Math.PI) * 92 * u, s = c.size * (1 - k * .18);
      ctx.save(); ctx.globalAlpha = k > .85 ? (1 - k) / .15 : 1;
      if (c.im) { ctx.translate(x, y); ctx.rotate(c.spin + k * 9); ctx.drawImage(c.im, -s / 2, -s / 2, s, s); }
      else coinShape(ctx, x, y, s / 2, c.spin + k * 9);
      ctx.restore();
    });
    floats.forEach(f => {                                // 飘字
      const k = clamp(f.t / f.life, 0, 1), a = k < .7 ? 1 : (1 - k) / .3, y = f.y - 34 * u * k;
      const size = Math.max(10, 16 * u) * (1 + .12 * Math.sin(Math.min(1, k * 3) * Math.PI));
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, 3.2 * u); ctx.strokeStyle = 'rgba(60,32,8,.72)'; ctx.strokeText(f.text, f.x, y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, y); ctx.restore();
    });
    drawCombo(ctx);
    drawRushBanner(ctx);
    drawShowcase(ctx);
  }
  function starShape(ctx, x, y, s, a) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(255,242,190,' + (.95 * a) + ')';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const ang = i / 8 * TAU - Math.PI / 2, r = i % 2 ? s * .1 : s * .5; ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,235,' + (.9 * a) + ')'; ctx.beginPath(); ctx.arc(0, 0, s * .12, 0, TAU); ctx.fill(); ctx.restore();
  }
  function coinShape(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, .82);
    const g = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
    g.addColorStop(0, '#fff0b8'); g.addColorStop(.55, '#f6c53e'); g.addColorStop(1, '#c88a15');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(150,95,10,.85)'; ctx.lineWidth = Math.max(1, r * .12); ctx.stroke();
    ctx.fillStyle = 'rgba(160,100,12,.55)'; ctx.beginPath(); ctx.arc(0, 0, r * .42, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,200,.8)'; ctx.beginPath(); ctx.arc(-r * .38, -r * .45, r * .16, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // 连击标记：记分牌左边一团小火焰 + ×N；升档时放大一下
  function drawCombo(ctx) {
    if (combo.n < 2) return;
    const u = unit, w = cw(), h = ch();
    const cx = hudRect ? hudRect.x - 20 * u : w * .5;
    const cy = hudRect ? hudRect.y + hudRect.h * .5 : h * .075;
    const pop = 1 + comboPop * .45, R = 17 * u * pop, im = imgOf('ui', 'combo_flame');
    ctx.save(); ctx.globalAlpha = .96;
    if (im) { const s = R * 2.2; ctx.drawImage(im, cx - s / 2, cy - s / 2, s, s); }
    else {                                       // 代码画的火焰替身：两团橙色水滴叠起来
      ctx.translate(cx, cy);
      const g = ctx.createLinearGradient(0, -R, 0, R);
      g.addColorStop(0, '#ffe27a'); g.addColorStop(.5, '#ffab35'); g.addColorStop(1, '#e8571c');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -R * 1.15);
      ctx.quadraticCurveTo(R * 1.05, -R * .1, R * .55, R * .62); ctx.quadraticCurveTo(R * .2, R * 1.05, 0, R * .95);
      ctx.quadraticCurveTo(-R * .9, R * .8, -R * .62, R * .05); ctx.quadraticCurveTo(-R * .4, -R * .5, 0, -R * 1.15);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,248,205,.85)'; ctx.beginPath(); ctx.ellipse(-R * .08, R * .35, R * .3, R * .42, 0, 0, TAU); ctx.fill();
    }
    const size = Math.max(13, 17 * u) * pop;
    ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(2.2, 3.4 * u); ctx.strokeStyle = 'rgba(60,32,8,.8)'; ctx.strokeText('×' + combo.n, cx + R * 1.15, cy + size * .05);
    ctx.fillStyle = '#fff1c2'; ctx.fillText('×' + combo.n, cx + R * 1.15, cy + size * .05);
    if (combo.mul > 1) {
      const s2 = Math.max(9, 11 * u), noteText = comboNote.replace('{m}', String(combo.mul));
      ctx.font = '800 ' + s2 + 'px ' + FONT; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(60,32,8,.8)'; ctx.lineWidth = Math.max(1.8, 2.6 * u);
      ctx.strokeText(noteText, cx + R * .2, cy + R * 1.5 + s2 * .4);
      ctx.fillStyle = '#ffd75e'; ctx.fillText(noteText, cx + R * .2, cy + R * 1.5 + s2 * .4);
    }
    ctx.restore();
  }
  // ===================== 第二阶段：客人卡 / 高峰期 / 特殊订单 / 成品展示 =====================
  // ---- 16 位客人（和任务书 30 的 customers/ 目录一一对应；图没到就用代码画的 Q 版头像） ----
  const CUS = [
    {id: 'student', skin: '#f8dcc4', hair: '#3a2a20', style: 'tail', acc: 'headset', shirt: '#f2f2f0'},
    {id: 'office', skin: '#f4d3b6', hair: '#2f2a28', style: 'short', acc: 'glasses', shirt: '#a9c8e8'},
    {id: 'auntie', skin: '#f2cfae', hair: '#5a4038', style: 'perm', acc: 'none', shirt: '#e8b6b0'},
    {id: 'uncle', skin: '#e8c09b', hair: '#cfcfc8', style: 'buzz', acc: 'none', shirt: '#f6f4ee'},
    {id: 'kid', skin: '#f8dcc4', hair: '#2c211c', style: 'bowl', acc: 'none', shirt: '#f2d24e'},
    {id: 'tourist', skin: '#f3d0b2', hair: '#3a2f28', style: 'short', acc: 'bucket', shirt: '#e8e2d4'},
    {id: 'courier', skin: '#eec49e', hair: '#2c211c', style: 'short', acc: 'helmet', shirt: '#f2c63c'},
    {id: 'girl', skin: '#f8dcc4', hair: '#4a2f26', style: 'bob', acc: 'clip', shirt: '#f3dcd4'},
    {id: 'grandma', skin: '#ecc6a2', hair: '#e8e6e0', style: 'bun', acc: 'glasses', shirt: '#e0d6c8'},
    {id: 'runner', skin: '#eab98e', hair: '#2c211c', style: 'short', acc: 'band', shirt: '#8fd0c8'},
    {id: 'mom', skin: '#f6d7bb', hair: '#3a2a20', style: 'long', acc: 'none', shirt: '#f0e0d0'},
    {id: 'artist', skin: '#f6d7bb', hair: '#4a3328', style: 'curly', acc: 'beret', shirt: '#d8c8a8'},
    {id: 'fisher', skin: '#c9925f', hair: '#2c211c', style: 'buzz', acc: 'straw', shirt: '#5f7890'},
    {id: 'police', skin: '#f2cfae', hair: '#2c211c', style: 'short', acc: 'policecap', shirt: '#a8c4e0'},
    {id: 'couple_f', skin: '#f8dcc4', hair: '#2c211c', style: 'bun', acc: 'earring', shirt: '#f0c8c8'},
    {id: 'foreigner', skin: '#f0c8a0', hair: '#d9b25e', style: 'curly', acc: 'straw', shirt: '#c8d8e8'},
  ];
  const cusInfo = id => CUS.find(c => c.id === id) || CUS[0];
  const pickCustomer = () => CUS[(Math.random() * CUS.length) | 0].id;
  let regularId = null;
  // 老顾客：同一个客人每班都可能来（存 localStorage，跨班记住）
  function regular() {
    if (regularId) return regularId;
    regularId = lsGet('xm.kitchen.regular', '');
    if (!CUS.some(c => c.id === regularId)) { regularId = pickCustomer(); lsSet('xm.kitchen.regular', regularId); }
    return regularId;
  }
  // 代码画的 Q 版头像（插画没到的时候用）：大圆头、豆豆眼、圆鼻子、腮红，按 customer 的 id 换发型和配件
  function codeFace(ctx, r, info, mood) {
    const skin = info.skin, hair = info.hair, bc = mood === 'happy' ? '#e88a72' : 'rgba(232,138,114,.55)';
    ctx.fillStyle = info.shirt; ctx.beginPath(); ctx.ellipse(0, r * .98, r * .82, r * .46, 0, 0, TAU); ctx.fill();   // 肩
    ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, r * .06, r * .62, r * .66, 0, 0, TAU); ctx.fill();          // 头
    ctx.fillStyle = hair;                                                                                            // 头发
    const st = info.style;
    if (st === 'tail' || st === 'long') {
      ctx.beginPath(); ctx.ellipse(0, -r * .26, r * .66, r * .5, 0, Math.PI, TAU); ctx.fill();
      if (st === 'tail') { ctx.beginPath(); ctx.ellipse(r * .58, r * .18, r * .18, r * .3, -.3, 0, TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.ellipse(-r * .55, r * .2, r * .2, r * .42, .25, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(r * .55, r * .2, r * .2, r * .42, -.25, 0, TAU); ctx.fill(); }
    } else if (st === 'perm' || st === 'curly') {
      for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; ctx.beginPath(); ctx.arc(Math.cos(a) * r * .54, -r * .1 + Math.sin(a) * r * .5, r * .22, 0, TAU); ctx.fill(); }
    } else if (st === 'buzz') {
      ctx.beginPath(); ctx.ellipse(0, -r * .34, r * .58, r * .28, 0, Math.PI, TAU); ctx.fill();
    } else if (st === 'bowl') {
      ctx.beginPath(); ctx.ellipse(0, -r * .2, r * .68, r * .46, 0, Math.PI, TAU); ctx.fill();
      ctx.fillRect(-r * .68, -r * .2, r * 1.36, r * .12);
    } else if (st === 'bob') {
      ctx.beginPath(); ctx.ellipse(0, -r * .2, r * .66, r * .46, 0, Math.PI, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-r * .5, r * .05, r * .15, r * .26, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(r * .5, r * .05, r * .15, r * .26, 0, 0, TAU); ctx.fill();
    } else if (st === 'bun') {
      ctx.beginPath(); ctx.ellipse(0, -r * .2, r * .62, r * .42, 0, Math.PI, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * .62, r * .24, 0, TAU); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(0, -r * .26, r * .64, r * .44, 0, Math.PI, TAU); ctx.fill();
    }
    // 腮红、眼睛、鼻子、嘴
    ctx.fillStyle = bc; ctx.beginPath(); ctx.arc(-r * .34, r * .26, r * .12, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(r * .34, r * .26, r * .12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#3a2a20';
    if (mood === 'happy') {                       // 眯眼笑
      ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = Math.max(1.4, r * .07); ctx.lineCap = 'round';
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * r * .24, r * .04, r * .1, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, r * .24, r * .14, .2, Math.PI - .2); ctx.stroke();
      ctx.fillStyle = 'rgba(180,60,50,.5)'; ctx.beginPath(); ctx.ellipse(0, r * .3, r * .07, r * .04, 0, 0, TAU); ctx.fill();
    } else {
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sx * r * .24, r * .04, r * .075, r * .1, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(-r * .21, r * .01, r * .025, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(r * .27, r * .01, r * .025, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(214,140,110,.65)'; ctx.beginPath(); ctx.arc(0, r * .2, r * .06, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#7a3a2a'; ctx.lineWidth = Math.max(1.2, r * .055); ctx.lineCap = 'round';
      ctx.beginPath();
      if (mood === 'angry') { ctx.moveTo(-r * .16, r * .38); ctx.quadraticCurveTo(0, r * .3, r * .16, r * .38); }
      else { ctx.moveTo(-r * .14, r * .34); ctx.quadraticCurveTo(0, r * .4, r * .14, r * .34); }
      ctx.stroke();
      if (mood === 'angry') {                     // 头顶冒气
        ctx.fillStyle = 'rgba(220,110,80,.5)';
        ctx.beginPath(); ctx.ellipse(-r * .2, -r * .66, r * .13, r * .1, 0, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * .22, -r * .6, r * .1, r * .08, 0, 0, TAU); ctx.fill();
      }
    }
    // 配件
    const acc = info.acc;
    if (acc === 'glasses') {
      ctx.strokeStyle = 'rgba(40,36,34,.85)'; ctx.lineWidth = Math.max(1.2, r * .055);
      ctx.beginPath(); ctx.arc(-r * .24, r * .04, r * .16, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(r * .24, r * .04, r * .16, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * .08, r * .04); ctx.lineTo(r * .08, r * .04); ctx.stroke();
    } else if (acc === 'helmet') {
      ctx.fillStyle = '#f2c63c'; ctx.beginPath(); ctx.ellipse(0, -r * .3, r * .66, r * .46, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#e0b02c'; ctx.fillRect(-r * .66, -r * .32, r * 1.32, r * .1);
    } else if (acc === 'bucket') {
      ctx.fillStyle = '#d8cba8'; ctx.beginPath(); ctx.ellipse(0, -r * .34, r * .7, r * .18, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * .34, r * .62, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(30,28,26,.85)'; ctx.fillRect(-r * .5, r * .02, r * 1, r * .16);
    } else if (acc === 'headset') {
      ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = Math.max(1.6, r * .08);
      ctx.beginPath(); ctx.arc(0, -r * .02, r * .68, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.fillStyle = '#3a3a3a'; ctx.beginPath(); ctx.ellipse(-r * .64, r * .06, r * .12, r * .18, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * .64, r * .06, r * .12, r * .18, 0, 0, TAU); ctx.fill();
    } else if (acc === 'clip') {
      ctx.fillStyle = '#f2a0b8'; ctx.beginPath(); ctx.ellipse(-r * .34, -r * .34, r * .16, r * .09, -.4, 0, TAU); ctx.fill();
    } else if (acc === 'band') {
      ctx.fillStyle = '#e85a4a'; ctx.fillRect(-r * .62, -r * .34, r * 1.24, r * .12);
    } else if (acc === 'beret') {
      ctx.fillStyle = '#8a4a52'; ctx.beginPath(); ctx.ellipse(-r * .06, -r * .42, r * .6, r * .24, -.12, 0, TAU); ctx.fill();
      ctx.fillStyle = '#8a4a52'; ctx.beginPath(); ctx.arc(-r * .06, -r * .7, r * .08, 0, TAU); ctx.fill();
    } else if (acc === 'straw') {
      ctx.fillStyle = '#d9c48e'; ctx.beginPath(); ctx.ellipse(0, -r * .36, r * .75, r * .2, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -r * .36, r * .66, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#c8b078'; ctx.fillRect(-r * .55, -r * .34, r * 1.1, r * .07);
    } else if (acc === 'policecap') {
      ctx.fillStyle = '#f4f6f8'; ctx.beginPath(); ctx.ellipse(0, -r * .38, r * .62, r * .28, 0, Math.PI, TAU); ctx.fill();
      ctx.fillStyle = '#2c3a4a'; ctx.fillRect(-r * .62, -r * .38, r * 1.24, r * .1);
    } else if (acc === 'earring') {
      ctx.fillStyle = '#e8c65a'; ctx.beginPath(); ctx.arc(-r * .56, r * .22, r * .06, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(r * .56, r * .22, r * .06, 0, TAU); ctx.fill();
    }
  }
  // 客人卡头像 + 耐心环：patience 0~1，mood：happy 好；served 时弹一下
  function drawFace(ctx, cx, cy, r, o) {
    o = o || {};
    const id = o.id || CUS[0].id, info = cusInfo(id);
    const patience = clamp(o.patience == null ? 1 : o.patience, 0, 1);
    let mood = o.mood;
    if (!mood) mood = patience > .6 ? 'calm' : patience < .3 ? 'angry' : 'calm';
    const b = o.bounce > 0 ? 1 + Math.sin(clamp(o.bounce, 0, 1) * Math.PI) * .18 : 1;
    const ring = Math.max(2.2, r * .14);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(b, b);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = 'rgba(255,244,224,.96)'; ctx.fill();
    const im = imgOf('customers', 'cus_' + id + '_' + mood);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r * .97, 0, TAU); ctx.clip();
    if (im) ctx.drawImage(im, -r, -r, r * 2, r * 2);
    else codeFace(ctx, r, info, mood);
    ctx.restore();
    // 耐心环：绿 → 黄 → 红
    ctx.lineCap = 'round'; ctx.lineWidth = ring;
    ctx.beginPath(); ctx.arc(0, 0, r + ring * .55, 0, TAU); ctx.strokeStyle = 'rgba(90,58,29,.22)'; ctx.stroke();
    if (patience > .004) {
      ctx.beginPath(); ctx.arc(0, 0, r + ring * .55, -Math.PI / 2, -Math.PI / 2 + patience * TAU);
      ctx.strokeStyle = patience > .5 ? '#6dbb6a' : patience > .22 ? '#eeb14a' : '#e0674a'; ctx.stroke();
    }
    ctx.restore();
  }
  // 小票纸：有 ui/ticket 就用插画（锯齿纸），没有就代码画一张
  function drawTicket(ctx, x, y, w, h, sel) {
    const im = imgOf('ui', 'ticket'), u = unit;
    ctx.save();
    if (im) {
      ctx.shadowColor = 'rgba(40,20,4,.32)'; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 5 * u;
      ctx.drawImage(im, x, y, w, h); ctx.shadowColor = 'transparent';
      if (sel) { ctx.strokeStyle = 'rgba(240,165,42,.95)'; ctx.lineWidth = 2.6 * u; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); }
    } else {
      ctx.shadowColor = 'rgba(40,20,4,.32)'; ctx.shadowBlur = 14 * u; ctx.shadowOffsetY = 5 * u;
      const zb = Math.max(3, h * .05), n = 8;
      ctx.fillStyle = sel ? '#fffdf4' : '#fffaf0';
      ctx.beginPath(); ctx.moveTo(x, y + zb);
      for (let i = 0; i < n; i++) { ctx.lineTo(x + w * (i + .5) / n, y); ctx.lineTo(x + w * (i + 1) / n, y + zb); }   // 上边缘锯齿
      ctx.lineTo(x + w, y + h - zb);
      for (let i = n - 1; i >= 0; i--) { ctx.lineTo(x + w * (i + .5) / n, y + h); ctx.lineTo(x + w * i / n, y + h - zb); }   // 下边缘锯齿
      ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.strokeStyle = sel ? 'rgba(240,165,42,.95)' : 'rgba(150,110,70,.35)'; ctx.lineWidth = (sel ? 2.4 : 1.2) * u; ctx.stroke();
    }
    ctx.restore();
  }
  // ---- 特殊订单：每班随机 2~3 张，按「第几单」排好，面板出单时查一下 ----
  const SPEC_KINDS = ['delivery', 'regular', 'big'];
  let specialMap = Object.create(null);
  function planSpecials() {
    specialMap = Object.create(null);
    const n = 2 + (Math.random() < .5 ? 1 : 0);
    const ks = SPEC_KINDS.slice().sort(() => Math.random() - .5).slice(0, n);
    const slots = [2, 3, 4, 5, 6, 7].sort(() => Math.random() - .5).slice(0, ks.length);
    ks.forEach((k, i) => { specialMap[slots[i]] = k; });
    return specialMap;
  }
  const specialFor = id => specialMap[id] || null;
  // 特殊订单小图标（外卖 / 老顾客 / 大单），没有插画就画替代
  function drawSpecIcon(ctx, x, y, s, kind) {
    const u = unit, im = imgOf('ui', kind === 'delivery' ? 'icon_delivery' : kind === 'regular' ? 'icon_regular' : 'icon_bigorder');
    ctx.save(); ctx.translate(x, y);
    if (im) { ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore(); return; }
    ctx.shadowColor = 'rgba(60,30,8,.4)'; ctx.shadowBlur = 5 * u;
    if (kind === 'delivery') {                        // 外卖纸袋
      ctx.fillStyle = '#c99b62'; ctx.beginPath(); ctx.moveTo(-s * .32, s * .3); ctx.lineTo(-s * .24, -s * .18); ctx.lineTo(s * .24, -s * .18); ctx.lineTo(s * .32, s * .3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,210,.9)'; ctx.lineWidth = Math.max(1.2, s * .06); ctx.beginPath(); ctx.arc(0, -s * .18, s * .18, Math.PI, TAU); ctx.stroke();
    } else if (kind === 'regular') {                  // 小金冠
      ctx.fillStyle = '#f6c53e'; ctx.beginPath(); ctx.moveTo(-s * .34, s * .22); ctx.lineTo(-s * .34, -s * .16); ctx.lineTo(-s * .12, s * .02); ctx.lineTo(0, -s * .3); ctx.lineTo(s * .12, s * .02); ctx.lineTo(s * .34, -s * .16); ctx.lineTo(s * .34, s * .22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c88a15'; ctx.fillRect(-s * .34, s * .22, s * .68, s * .08);
    } else {                                          // 三只叠起来的打包盒
      for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#f6f0e2', '#efe6d2', '#f6f0e2'][i]; ctx.beginPath(); ctx.ellipse(0, s * .26 - i * s * .2, s * .3 - i * s * .02, s * .12, 0, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(120,84,52,.5)'; ctx.lineWidth = Math.max(1, s * .04); ctx.beginPath(); ctx.ellipse(0, s * .26 - s * .4, s * .24, s * .09, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }
  // 外卖单的 45 秒倒计时：沙漏图标 + 剩余秒数（rightSide = 字写在图标左边，给窄小票用）
  function drawDeliveryClock(ctx, x, y, s, left, rightSide) {
    const u = unit, im = imgOf('ui', 'icon_timer');
    const late = left <= 0;
    ctx.save(); ctx.translate(x, y);
    if (im) { ctx.drawImage(im, -s / 2, -s / 2, s, s); }
    else {
      ctx.fillStyle = 'rgba(246,197,62,.95)'; ctx.strokeStyle = 'rgba(120,84,30,.75)'; ctx.lineWidth = Math.max(1, s * .05);
      ctx.beginPath(); ctx.moveTo(-s * .26, -s * .32); ctx.lineTo(s * .26, -s * .32); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * .26, s * .32); ctx.lineTo(s * .26, s * .32); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b07a12'; ctx.beginPath(); ctx.arc(0, s * .13, s * .1, 0, TAU); ctx.fill();
    }
    ctx.font = '900 ' + Math.max(9, 11 * u) + 'px ' + FONT; ctx.textBaseline = 'middle';
    const txt = Math.max(0, Math.ceil(left)) + '秒', dir = rightSide ? -1 : 1;
    ctx.textAlign = rightSide ? 'right' : 'left';
    ctx.lineWidth = Math.max(2, 2.6 * u); ctx.strokeStyle = 'rgba(60,32,8,.8)'; ctx.strokeText(txt, dir * s * .62, 0);
    ctx.fillStyle = late ? '#ff9478' : '#ffe9a8'; ctx.fillText(txt, dir * s * .62, 0);
    ctx.restore();
  }
  // ---- 高峰期：一个班第 60~90 秒，顶部滑下横幅、来客更快、小费翻倍、节拍变快 ----
  let clockT = -1, dtLast = .016, rushK = 0, lastBeat = -99;
  function clock(sec) {
    if (closed) return;
    clockT = sec;
    const on = sec >= 60 && sec < 90;
    if (on !== rushOn) {
      rushOn = on;
      if (on) { float('高峰期！小费翻倍', cw() * .5, ch() * .2, '#ffd75e', 1.4); sfx('combo', .8); }
      else float('高峰期结束', cw() * .5, ch() * .2, '#ffe9a8', 1.1);
    }
    rushK = clamp(rushK + (on ? 1 : -1) * dtLast * 2.2, 0, 1);
    // 节拍：第 30 秒起一秒一下，高峰期 0.5 秒一下（最后 10 秒的滴答由 countdown 单独管，不重复）
    const gap = rushOn ? .5 : 1;
    if (sec >= 30 && sec < 90 && sec - lastBeat >= gap) { lastBeat = sec; sfx('tick', rushOn ? .3 : .16); }
  }
  function drawRushBanner(ctx) {
    if (rushK <= .01) return;
    const u = unit, W = cw(), e = 1 - Math.pow(1 - rushK, 3), h = 46 * u;
    const w = Math.min(W * .5, 620 * u), x = W / 2 - w / 2, y = 8 * u - (1 - e) * (h + 14 * u);
    const im = imgOf('ui', 'rush_bg');
    ctx.save();
    if (im) ctx.drawImage(im, x, y, w, h);
    else {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(214,74,32,.96)'); g.addColorStop(.5, 'rgba(246,140,40,.96)'); g.addColorStop(1, 'rgba(196,58,26,.96)');
      ctx.shadowColor = 'rgba(40,16,4,.45)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 5 * u;
      ctx.fillStyle = g; ctx.beginPath();
      const r = h * .36;
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,226,150,.28)'; ctx.fillRect(x + w * .05, y + h * .12, w * .9, h * .16);   // 飘带高光
    }
    const size = Math.max(14, 19 * u);
    ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(2.4, 3.4 * u); ctx.strokeStyle = 'rgba(80,26,6,.75)';
    ctx.strokeText('高峰期 · 小费翻倍', W / 2, y + h * .46);
    ctx.fillStyle = '#fff3cf'; ctx.fillText('高峰期 · 小费翻倍', W / 2, y + h * .46);
    ctx.font = '800 ' + Math.max(9, 11 * u) + 'px ' + FONT;
    ctx.strokeText('来客更快，抓紧出餐！', W / 2, y + h * .8);
    ctx.fillStyle = '#ffe0a0'; ctx.fillText('来客更快，抓紧出餐！', W / 2, y + h * .8);
    ctx.restore();
  }
  // ---- 成品展示：做好一份 → 屏幕中间放大半秒（星星 + 客人评语）→ 缩小飞向出餐口 ----
  let show = null;
  const SHOW_GROW = .5, SHOW_FLY = .42;
  function showcase(o) {
    if (closed || !o || typeof o.draw !== 'function') return;
    show = {t: 0, stars: clamp(Math.round(o.stars == null ? 2 : o.stars), 0, 3), comment: String(o.comment || ''),
      draw: o.draw, toX: o.toX || cw() * .5, toY: o.toY || ch() * .5};
    sfx('happy', .55);
  }
  function drawShowcase(ctx) {
    if (!show) return;
    const u = unit, t = show.t, W = cw(), H = ch();
    const grow = clamp(t / SHOW_GROW, 0, 1), fly = clamp((t - SHOW_GROW - .15) / SHOW_FLY, 0, 1);
    if (fly >= 1) return;
    const e = 1 - Math.pow(1 - grow, 3), maxW = Math.min(W * .3, H * .34);
    const size = maxW * lerp(e, .22, fly);
    const cx = W / 2 + (show.toX - W / 2) * fly, cy = H * .42 + (show.toY - H * .42) * fly;
    ctx.save();
    ctx.globalAlpha = 1 - fly * .15;
    const glow = ctx.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, maxW * 1.5);
    glow.addColorStop(0, 'rgba(255,216,130,' + (.34 * (1 - fly)) + ')'); glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    if (typeof show.draw === 'function') show.draw(ctx, cx, cy, size);
    if (fly < .35) {
      const a2 = 1 - fly / .35;
      ctx.globalAlpha = a2;
      drawStars(ctx, W / 2, H * .42 + maxW * .62, Math.max(12, maxW * .1), show.stars);
      if (show.comment) {
        const fs2 = Math.max(11, 15 * u);
        ctx.font = '800 ' + fs2 + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(2.2, 3 * u); ctx.strokeStyle = 'rgba(50,24,6,.8)';
        ctx.strokeText(show.comment, W / 2, H * .42 + maxW * .62 + Math.max(18, maxW * .18));
        ctx.fillStyle = '#fff1c8'; ctx.fillText(show.comment, W / 2, H * .42 + maxW * .62 + Math.max(18, maxW * .18));
      }
    }
    ctx.restore();
  }
  // 星星一排（star_on / star_off 插画，没有就画五角星）
  function drawStars(ctx, cx, cy, r, n) {
    const imOn = imgOf('ui', 'star_on'), imOff = imgOf('ui', 'star_off'), gap = r * 2.5;
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * gap, on = i < n, im = on ? imOn : imOff;
      if (im) { ctx.drawImage(im, x - r, cy - r, r * 2, r * 2); continue; }
      ctx.save(); ctx.translate(x, cy); ctx.beginPath();
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU - Math.PI / 2, rr = k % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -r, 0, r); g.addColorStop(0, on ? '#ffe27a' : '#e8e2d6'); g.addColorStop(1, on ? '#f0a52a' : '#c8c2b6');
      ctx.fillStyle = g; ctx.fill(); ctx.restore();
    }
  }
  // ---- 🔊 静音按钮（DOM，跟着面板一起生、一起删；不占 canvas 的点击） ----
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = uid;
  const styleEl = document.createElement('style');
  styleEl.textContent = '#' + uid + '{position:fixed;right:14px;bottom:12px;z-index:92;width:38px;height:38px;border-radius:50%;border:1px solid rgba(255,255,255,.34);' +
    'background:rgba(22,13,6,.58);color:#ffe9c2;font:16px/1 ' + FONT + ';cursor:pointer;display:grid;place-items:center;padding:0;' +
    'box-shadow:0 6px 18px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);opacity:.92;touch-action:manipulation}' +
    '#' + uid + ':hover{opacity:1;background:rgba(44,26,12,.76)} #' + uid + ':active{transform:scale(.94)}';
  const syncMute = () => { btn.textContent = muted ? '🔇' : '🔊'; btn.title = muted ? '音效：关（点一下开）' : '音效：开（点一下关）'; };
  syncMute();
  btn.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    if (closed) return;
    muted = !muted; lsSet(SFX_LS, muted ? '0' : '1');
    if (muted) { loopOff('pour'); loopOff('sizzle'); loopOff('shake'); } else { syncMute(); sfx('tick', 1); return; }
    syncMute();
  });
  document.head.appendChild(styleEl);
  document.body.appendChild(btn);
  // ---- 关闭：音频、DOM、监听、屏震都清干净 ----
  function destroy() {
    if (closed) return;
    closed = true;
    for (const k in loops) loopOff(k);
    try { if (ac && ac.state !== 'closed') ac.close(); } catch (e) {}
    ac = null; master = null; nbuf = null;
    try { if (btn.parentNode) btn.remove(); if (styleEl.parentNode) styleEl.remove(); } catch (e) {}
    try { cv.style.transform = ''; } catch (e) {}
    parts.length = 0; floats.length = 0; coinArr.length = 0; rings.length = 0;
  }
  const api = {
    sfx: sfx,
    perfect: perfect,
    coins: coins,
    shake: shake,
    float: float,
    combo: combo,
    update: update,
    draw: draw,
    destroy: destroy,
    // ---- 给面板用的小接口（都只加不改） ----
    setHud(rect) { hudRect = rect ? {x: rect.x, y: rect.y, w: rect.w, h: rect.h} : null; },   // 记分牌位置：连击标记画它左边
    tip(base) { return Math.max(0, Math.round((+base || 0) * combo.mul * (rushOn ? 2 : 1))); }, // 小费：连击加成 ×（高峰期再 ×2）
    tipMul() { return combo.mul * (rushOn ? 2 : 1); },
    countdown(left) {                                      // 倒计时最后 10 秒的滴答：面板每帧喂剩余秒数
      if (left > 10.15) { lastTick = 99; return; }
      if (left <= 0) return;
      const s = Math.ceil(left);
      if (s !== lastTick) { lastTick = s; sfx('tick', .9); }
    },
    reset() {                                              // 新一班：连击、滴答、飘字、特殊订单、成品展示都归零
      combo.n = 0; combo.mul = 1; combo.best = 0; comboPop = 0; lastTick = 99; pulse = 0;
      parts.length = 0; floats.length = 0; coinArr.length = 0; rings.length = 0;
      rushOn = false; rushK = 0; clockT = -1; lastBeat = -99; show = null;
      specialMap = Object.create(null);
    },
    unit(v) { if (v > 0) unit = +v; },
    get pulse() { return pulse; },                         // 记分牌数字跳一下的缩放量（0~1）
    get muted() { return muted; },
    get time() { return T; },
    get hud() { return hudRect; },
    // ---- 第二、三阶段给面板用的接口（都只加不改） ----
    art(dir, name) { return imgOf(dir, name); },          // 取一张插画（没到就是 null）
    customerIds: CUS.map(c => c.id),
    pickCustomer: pickCustomer,
    regular: regular,
    drawFace: drawFace,
    drawTicket: drawTicket,
    planSpecials: planSpecials,
    specialFor: specialFor,
    drawSpecIcon: drawSpecIcon,
    drawDeliveryClock: drawDeliveryClock,
    clock: clock,
    showcase: showcase,
    drawStars: drawStars,
    get rush() { return rushOn; },                        // 高峰期（第 60~90 秒）：来客间隔减半、小费翻倍
  };
  return api;
}
