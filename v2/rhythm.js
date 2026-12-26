import {audioOut} from './sound_desk.js?v=1012';
// v2/rhythm.js
// 体育运动 · 节奏操作条（外包任务书 29）：广场舞 dance、游泳 swim。
// 独立 Canvas 2D，不 import 项目里任何文件。只画屏幕下方约 22% 的一条，其余完全透明，好让玩家看见 3D 里的自己。
// 用法：const g = openRhythm({mode, song, bpm, length, onBeat, onEnd, toast, debug});
//   opts.mode 必填 'dance' | 'swim'；g.close() 静默关闭，不再回调 onEnd。
// 判定（秒）：广场舞 perfect ±0.06 / good ±0.13；游泳 perfect ±0.09 / good ±0.18，且必须左右交替。
// 谱面：广场舞按 bpm 自动生成（前 8 拍只出正拍，之后概率加半拍、连按两下，越往后越密）；
//       游泳按拍点铺节奏带，拍点从右往左滑，过中线时按左 / 右，左右必须轮流。
// 清理：canvas、<style>、监听、动画帧、AudioContext 在 close() 里一次清干净，不用定时器。
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
// 判定窗口：|误差| 小于 perfect 是完美，小于 good 是不错，再远或按错方向是失误
const WIN = {dance: {perfect: .06, good: .13}, swim: {perfect: .09, good: .18}};
// 方向键：索引 0 上、1 下、2 左、3 右
const DIRS = [{key: 'ArrowUp', glyph: '↑'}, {key: 'ArrowDown', glyph: '↓'}, {key: 'ArrowLeft', glyph: '←'}, {key: 'ArrowRight', glyph: '→'}];
const KEYMAP = {ArrowUp: 0, ArrowDown: 1, ArrowLeft: 2, ArrowRight: 3};
// 两种模式的配色：广场舞暖橙、游泳水蓝（半透明深色底条，圆润柔和明亮）
const THEMES = {
  dance: {bar: 'rgba(42,25,11,.64)', edge: 'rgba(255,186,100,.38)', main: '#ffb45c', hot: '#ffd9a0', deep: '#e8792f', text: '#ffe9c8', sub: 'rgba(255,233,200,.62)', ink: '#4a2a0e', glow: '255,184,96'},
  swim: {bar: 'rgba(6,24,34,.62)', edge: 'rgba(110,214,255,.36)', main: '#6ed6ff', hot: '#dcf6ff', deep: '#2597c8', text: '#e2f7ff', sub: 'rgba(226,247,255,.60)', ink: '#06303f', glow: '110,214,255'},
};
let SEQ = 0;
import {offerPractice} from './tutorial_lessons.js?v=1012';
export function openRhythm(opts = {}) {
  const lesson = opts.lesson, swim = opts.mode === 'swim';
  if (!('_native' in opts) && !/[?&]oldlesson\b/.test(location.search))
    return offerPractice(swim ? 'swim' : 'dance',swim ? '游泳' : '广场舞', practice =>
      openRhythm({...opts, _native:true, lesson:practice, ...(practice && {onBeat:null,onEnd:practice.quit,toast:null})}),
      () => opts.onEnd?.({training:true,quit:true}));
  // ---- 参数 ----
  const mode = opts.mode === 'swim' ? 'swim' : 'dance';
  const DEF = mode === 'swim' ? {bpm: 90, length: 40} : {bpm: 112, length: 90};
  const bpm = clamp(Math.round(Number(opts.bpm) || DEF.bpm), 40, 240);
  const length = clamp(Number(opts.length) || DEF.length, 4, 600);
  const beat = 60 / bpm;                // 一拍多少秒
  const countIn = 4;                    // 开场 4 拍准备
  const firstBeat = countIn * beat;     // 第一下判定拍
  const song = String(opts.song || (mode === 'dance' ? '厦门小夜曲' : ''));
  const onBeat = typeof opts.onBeat === 'function' ? opts.onBeat : null;
  const onEnd = typeof opts.onEnd === 'function' ? opts.onEnd : null;
  const toast = typeof opts.toast === 'function' ? opts.toast : null;
  const call = (fn, ...a) => { if (fn) { try { fn(...a); } catch (e) { /* 调用方的报错不能挡住游戏 */ } } };
  const THEME = THEMES[mode], win = WIN[mode];
  const uid = 'rhythm' + (++SEQ), ab = new AbortController(), signal = ab.signal;
  let closed = false, raf = 0, last = performance.now() / 1000, actx = null;
  // ---- 状态：判分、谱面、游泳速度 ----
  const S = {
    t: 0, dt: .016, ended: false, res: null,
    perfect: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, score: 0,
    notes: [], flash: [{}, {}, {}, {}], fx: [],
    nextTick: 0, audio: true,
    last: -1, speed: 1, dist: 0, target: mode === 'swim' ? Math.max(5, Math.round(length * 1.25)) : 0,
    time: 0, pressT: [0, 0], bandFlash: null,
  };
  // ---- 节点：全屏透明画布 + 只盖住底条的接收鼠标的透明层（底条以外不挡 3D 点击） ----
  const styleEl = document.createElement('style');
  styleEl.textContent = `#${uid}{position:fixed;inset:0;z-index:80;pointer-events:none;font-family:${FONT};user-select:none}
#${uid} canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
#${uid} .hit{position:absolute;pointer-events:auto;touch-action:none;cursor:default}`;
  document.head.appendChild(styleEl);
  const root = document.createElement('div');
  root.id = uid;
  root.innerHTML = '<canvas></canvas><div class="hit"></div>';
  (document.body || document.documentElement).appendChild(root);
  const cv = root.querySelector('canvas'), hitEl = root.querySelector('.hit'), ctx = cv.getContext('2d');
  const L = {px: 0, py: 0, dpr: 1}, LAY = {};
  // ---- 画图小工具 ----
  const rr = (x, y, w, h, r) => {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  };
  const txt = (s, x, y, size, color, align = 'left', weight = 800) => {
    ctx.font = weight + ' ' + size + 'px ' + FONT; ctx.fillStyle = color;
    ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  };
  const glyph = (s, x, y, size, color) => {
    ctx.font = '900 ' + size + 'px ' + FONT; ctx.fillStyle = color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
  };
  const inRect = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  const ptr = e => { const r = cv.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  const accuracy = () => { const n = S.perfect + S.good + S.miss; return n ? (S.perfect + S.good) / n : 0; };
  // 判定用的当前歌曲时间：S.t 只到上一帧，补上离上一帧过去的时间，按早了几毫秒也能判准
  const songNow = () => S.t + clamp(performance.now() / 1000 - last, 0, .05);
  // ---- 布局：底条高约屏幕 22%，左右留边，1280×800 / 1920×1080 都不裁 ----
  function fit() {
    const vw = Math.max(360, window.innerWidth || 1280), vh = Math.max(300, window.innerHeight || 720);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    L.px = vw; L.py = vh; L.dpr = dpr;
    lay();
    const b = LAY.bar;
    hitEl.style.left = (b.x - 6) + 'px'; hitEl.style.top = (b.y - 6) + 'px';
    hitEl.style.width = (b.w + 12) + 'px'; hitEl.style.height = (b.h + 12) + 'px';
  }
  function lay() {
    const W = L.px, H = L.py;
    const side = clamp(W * .022, 12, 40), bot = clamp(H * .018, 10, 24);
    const barH = clamp(H * .22, 104, 300);
    const bar = {x: side, y: H - barH - bot, w: W - side * 2, h: barH};
    LAY.bar = bar;
    const pad = barH * .095;
    LAY.pad = pad; LAY.u = clamp(barH / 176, .7, 2.2);
    LAY.radius = clamp(barH * .16, 14, 42);
    const infoW = clamp(bar.w * .235, 176, 360);
    LAY.info = {x: bar.x + pad, y: bar.y, w: infoW, h: barH};
    const pillH = barH * .145;
    LAY.audio = {x: LAY.info.x, y: bar.y + barH - pad - pillH, w: Math.min(infoW * .58, barH * 1.15), h: pillH};
    if (mode === 'dance') {
      const trackX = bar.x + pad + infoW + pad * .8, right = bar.x + bar.w - pad;
      const trackY = bar.y + pad, trackH = barH - pad * 2, laneH = trackH / 4;
      LAY.track = {x: trackX, y: trackY, w: right - trackX, h: trackH};
      LAY.sepX = bar.x + pad + infoW + pad * .35;
      LAY.laneH = laneH; LAY.ringR = laneH * .46; LAY.noteSize = laneH * .84;
      LAY.lanes = DIRS.map((d, i) => ({dir: i, cy: trackY + laneH * (i + .5), ringX: trackX + laneH * .5, right: right}));
    } else {
      const btnR = clamp(barH * .215, 20, 58), btnCy = bar.y + barH * .47;
      const xR = bar.x + bar.w - pad - btnR, xL = xR - btnR * 2.4;
      LAY.btnR = btnR; LAY.btns = [{cx: xL, cy: btnCy}, {cx: xR, cy: btnCy}];
      const bandX = bar.x + pad + infoW + pad * .8, bandR = xL - btnR - pad * 1.1;
      const bandY = bar.y + pad * .9, bandH = barH * .40;
      LAY.band = {x: bandX, y: bandY, w: bandR - bandX, h: bandH};
      LAY.bandMark = bandX + (bandR - bandX) * .40;
      LAY.sepX = bar.x + pad + infoW + pad * .35;
      const spY = bandY + bandH + barH * .10, spH = barH * .10;
      LAY.speed = {x: bandX, y: spY, w: bandR - bandX, h: spH};
    }
  }
  // ---- 广场舞谱面：前 8 拍只出正拍，之后概率加半拍 / 连按两下，越往后越密 ----
  function buildChart() {
    const end = length - .45;                          // 最后一个音留出判定时间
    const totalBeats = Math.floor((end - firstBeat) / beat);
    let prev = -1;
    const pick = () => { let d; do { d = (Math.random() * 4) | 0; } while (d === prev); return d; };
    for (let b = 0; b <= totalBeats; b++) {
      const bt = firstBeat + b * beat;
      if (bt > end) break;
      const intro = b < 8;
      const prog = clamp((b - 8) / Math.max(1, totalBeats - 8), 0, 1);   // 0 开头 → 1 结尾
      if (!intro && Math.random() < .05) { prev = -1; continue; }        // 偶尔空一拍喘口气
      const pPair = intro ? 0 : .06 + .34 * prog, pHalf = intro ? 0 : .04 + .10 * prog;
      const r = Math.random();
      if (!intro && r < pPair) {                    // 连按两下：正拍 + 半拍两个箭头
        const d1 = pick(); S.notes.push(note(bt, d1)); prev = d1;
        const d2 = pick(); S.notes.push(note(bt + beat / 2, d2)); prev = d2;
      } else if (!intro && r < pPair + pHalf) {     // 半拍：这一拍只在半拍上出一个箭头
        const d1 = pick(); S.notes.push(note(bt + beat / 2, d1)); prev = d1;
      } else {                                      // 正拍
        const d1 = pick(); S.notes.push(note(bt, d1)); prev = d1;
      }
    }
  }
  const note = (hit, dir) => ({hit: hit, dir: dir, done: false, result: ''});
  // ---- 声音：第一次按键 / 点按才创建 AudioContext，默认开，底条上有开关 ----
  function ensureAudio() {
    if (!actx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { actx = new AC(); } catch (e) { actx = null; return; }
    }
    if (actx.state === 'suspended') { try { actx.resume().catch(() => {}); } catch (e) {} }
  }
  function tickSound() {
    if (!S.audio || !actx || actx.state !== 'running') return;
    try {
      const t0 = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
      o.type = mode === 'swim' ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(mode === 'swim' ? 760 : 980, t0);
      o.frequency.exponentialRampToValueAtTime(mode === 'swim' ? 520 : 640, t0 + .05);
      g.gain.setValueAtTime(.0001, t0);
      g.gain.exponentialRampToValueAtTime(.035, t0 + .006);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + .075);
      o.connect(g); g.connect(audioOut(actx,'ui')); o.start(t0); o.stop(t0 + .09);
    } catch (e) { /* 声音失败不影响判定 */ }
  }
  // ---- 判分 ----
  function addFx(kind, dir, text) {
    S.fx.push({kind: kind, dir: dir || 0, life: .55, max: .55, text: text || (kind === 'perfect' ? '完美' : kind === 'good' ? '不错' : '失误')});
    if (S.fx.length > 10) S.fx.shift();
  }
  function hitLane(dir, kind) {
    S.flash[dir] = {kind: kind, life: .32, max: .32};
  }
  // 一轮四拍，错过的拍子延后重来，正式谱面、成绩与游泳距离保持独立。
  const pattern = swim ? [2,3,2,3] : [0,1,2,3];
  let cursor = 0, due = firstBeat;
  function trainBeat(dir, kind) {
    if (lesson.done) return;
    if (kind === 'miss' || dir !== pattern[cursor]) {
      lesson.retry(dir !== pattern[cursor] ? '方向不对' : '没赶上节拍');
      due = (Math.floor(S.t / beat) + 2) * beat;
    } else {
      addFx(kind,swim ? 0 : dir);
      if (++cursor === pattern.length) {lesson.pass(); return;}
      due += beat;
    }
    if (!swim) S.notes = [note(due,pattern[cursor])];
  }
  function judge(kind, dir, noteObj, text) {
    if (lesson) return trainBeat(dir,kind);
    if (kind === 'perfect') { S.perfect++; S.combo++; S.score += 1000; }
    else if (kind === 'good') { S.good++; S.combo++; S.score += 600; }
    else { S.miss++; S.combo = 0; }
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (noteObj) { noteObj.done = true; noteObj.result = kind; }
    hitLane(dir, kind); addFx(kind, dir, text);
    call(onBeat, kind);
  }
  function pressDance(dir) {   // 广场舞：方向键；找窗口内最近的同方向箭头
    if (S.ended) return;
    const t = songNow();
    let near = null, nearD = 1e9, wrong = null, wrongD = 1e9;
    for (const n of S.notes) {
      if (n.done) continue;
      const d = Math.abs(t - n.hit);
      if (d > win.good) continue;
      if (n.dir === dir) { if (d < nearD) { nearD = d; near = n; } }
      else if (d < wrongD) { wrongD = d; wrong = n; }
    }
    if (near) judge(nearD <= win.perfect ? 'perfect' : 'good', dir, near);
    else if (wrong) judge('miss', dir, wrong);        // 按错方向：这个箭头算失误
    else judge('miss', dir, null);                    // 空按 / 离拍太远：失误
  }
  function pressSwim(side) {   // 游泳：左右必须轮流，按在同拍点附近
    if (S.ended) return;
    const t = songNow();
    if (t < firstBeat - win.good) return;             // 准备阶段（离第一拍还远）不判
    S.pressT[side] = .18;
    let kind;
    if (S.last === side) kind = 'miss';               // 连按同一边
    else {
      const err = Math.abs(t - Math.round(t / beat) * beat);
      kind = err <= win.perfect ? 'perfect' : err <= win.good ? 'good' : 'miss';
    }
    if (lesson) return trainBeat(side+2,Math.abs(t-due) <= win.good ? kind : 'miss');
    S.last = side;
    if (kind === 'perfect') { S.perfect++; S.combo++; S.speed = clamp(S.speed + .16, .7, 2.4); }
    else if (kind === 'good') { S.good++; S.combo++; S.speed = clamp(S.speed + .05, .7, 2.4); }
    else { S.miss++; S.combo = 0; S.speed = clamp(S.speed - .30, .7, 2.4); }
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    S.bandFlash = {kind: kind, life: .3, max: .3};
    addFx(kind, 0);
    call(onBeat, kind);
  }
  // ---- 结束：每局只回调一次 onEnd ----
  function finish(quit) {
    if (S.ended) return;
    S.ended = true;
    S.fx.length = 0;                                 // 清掉飘字，结算画面干净
    for (const f of S.flash) f.life = 0;
    S.bandFlash = null;
    const total = S.perfect + S.good + S.miss;
    const acc = total ? (S.perfect + S.good) / total : 0;
    S.res = {
      mode: mode,
      score: mode === 'swim' ? Math.round(S.time * 100) / 100 : Math.round(S.score),
      accuracy: Math.round(acc * 1000) / 1000,
      maxCombo: S.maxCombo, perfect: S.perfect, good: S.good, miss: S.miss, quit: !!quit,
    };
    call(onEnd, S.res);
  }
  // ---- 每帧推进 ----
  function update(dt) {
    S.dt = dt;
    if (S.ended) return;
    if (lesson?.done) return;
    S.t += dt;
    while (S.t >= S.nextTick) { tickSound(); S.nextTick += beat; }   // 很轻的「嗒」节拍声
    for (let i = 0; i < 4; i++) { const f = S.flash[i]; if (f && f.life > 0) f.life = Math.max(0, f.life - dt); }
    if (S.bandFlash && S.bandFlash.life > 0) S.bandFlash.life = Math.max(0, S.bandFlash.life - dt);
    for (let i = 0; i < 2; i++) if (S.pressT[i] > 0) S.pressT[i] = Math.max(0, S.pressT[i] - dt);
    for (const f of S.fx) f.life -= dt;
    while (S.fx.length && S.fx[0].life <= 0) S.fx.shift();
    if (lesson) {
      if (lesson.done) return;
      const dir = pattern[cursor];
      if (S.t > due + win.good) {trainBeat(dir,'miss'); return;}
      const p = swim ? LAY.btns[dir-2] : LAY.lanes[dir], r = swim ? LAY.btnR : LAY.laneH/2;
      lesson.hint((cursor+1) + '/4 · ' + (swim ? '跟着节拍左右交替，按 ' : '箭头进圈时按 ') + DIRS[dir].glyph,
        {x:(p.cx ?? p.ringX)-r, y:p.cy-r, w:r*2, h:r*2},cursor);
      return;
    }
    if (mode === 'dance') updateDance(); else updateSwim(dt);
  }
  function updateDance() {
    for (const n of S.notes) {                       // 漏掉的箭头到时间就判失误
      if (!n.done && S.t > n.hit + win.good) { n.done = true; n.result = 'miss'; S.miss++; S.combo = 0; addFx('miss', n.dir, '漏了'); }
    }
    if (S.t >= length) finish(false);
  }
  function updateSwim(dt) {
    const sw = S.t - firstBeat;                      // 开游后的时间（准备阶段不计）
    if (sw <= 0) return;
    const d = Math.min(dt, sw);
    S.time += d;
    S.speed += (1 - S.speed) * (1 - Math.exp(-.8 * d));   // 速度慢慢回落到基础速度
    S.speed = clamp(S.speed, .7, 2.4);
    S.dist += S.speed * d;
    if (S.dist >= S.target) { S.dist = S.target; finish(false); }
  }
  // ---- 画面 ----
  function draw() {
    ctx.setTransform(L.dpr, 0, 0, L.dpr, 0, 0);
    ctx.clearRect(0, 0, L.px, L.py);                 // 底条以外完全透明
    const b = LAY.bar;
    ctx.save();
    rr(b.x, b.y, b.w, b.h, LAY.radius);
    ctx.clip();                                      // 所有内容都裁在圆角底条里
    drawBar(b);
    if (mode === 'dance') drawDance(b); else drawSwim(b);
    ctx.restore();
  }
  function drawBar(b) {
    rr(b.x, b.y, b.w, b.h, LAY.radius);
    ctx.fillStyle = THEME.bar; ctx.fill();
    const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, 'rgba(' + THEME.glow + ',.13)');
    g.addColorStop(.55, 'rgba(' + THEME.glow + ',.03)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = THEME.edge; ctx.lineWidth = Math.max(1, LAY.u * 1.5); ctx.stroke();
  }
  function drawSep(b) {                              // 信息块和玩法区之间的淡分隔线
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    ctx.fillRect(LAY.sepX, b.y + LAY.pad * .7, 1, b.h - LAY.pad * 1.4);
  }
  function drawAudioPill() {
    const a = LAY.audio;
    rr(a.x, a.y, a.w, a.h, a.h * .5);
    ctx.fillStyle = S.audio ? 'rgba(' + THEME.glow + ',.20)' : 'rgba(255,255,255,.06)'; ctx.fill();
    ctx.strokeStyle = S.audio ? 'rgba(' + THEME.glow + ',.55)' : 'rgba(255,255,255,.16)'; ctx.lineWidth = 1; ctx.stroke();
    txt('♪ 节拍声 ' + (S.audio ? '开' : '关'), a.x + a.w * .5, a.y + a.h * .5, a.h * .5, S.audio ? THEME.hot : THEME.sub, 'center', 700);
  }
  function drawArrowBadge(x, y, s, g, near) {
    ctx.save();
    if (near) { ctx.shadowColor = 'rgba(255,224,170,.9)'; ctx.shadowBlur = s * .35; }
    rr(x - s / 2, y - s / 2, s, s, s * .28);
    const lg = ctx.createLinearGradient(0, y - s / 2, 0, y + s / 2);
    lg.addColorStop(0, THEME.hot); lg.addColorStop(1, THEME.main);
    ctx.fillStyle = lg; ctx.fill();
    ctx.lineWidth = Math.max(1, s * .055); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke();
    ctx.restore();
    glyph(g, x, y + s * .01, s * .68, THEME.ink);
  }
  function drawLane(ln) {
    const x0 = ln.ringX + LAY.laneH * .46, h = Math.max(2.4, LAY.laneH * .10);
    rr(x0, ln.cy - h / 2, Math.max(4, ln.right - x0), h, h / 2);
    ctx.fillStyle = 'rgba(' + THEME.glow + ',.16)'; ctx.fill();
  }
  function drawRing(ln) {
    const r = LAY.ringR;
    ctx.beginPath(); ctx.arc(ln.ringX, ln.cy, r, 0, TAU);
    ctx.fillStyle = 'rgba(' + THEME.glow + ',.14)'; ctx.fill();
    ctx.lineWidth = Math.max(2, r * .2); ctx.strokeStyle = 'rgba(' + THEME.glow + ',.75)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(ln.ringX, ln.cy, r * .72, 0, TAU);
    ctx.lineWidth = Math.max(1, r * .06); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke();
    glyph(DIRS[ln.dir].glyph, ln.ringX, ln.cy, r * 1.05, 'rgba(255,236,205,.72)');
    const f = S.flash[ln.dir];
    if (f && f.life > 0) {
      const k = f.life / f.max;
      ctx.beginPath(); ctx.arc(ln.ringX, ln.cy, r * (1 + (1 - k) * .55), 0, TAU);
      ctx.lineWidth = Math.max(2, r * .24 * k);
      ctx.strokeStyle = f.kind === 'miss' ? 'rgba(255,120,110,' + (.7 * k) + ')' : 'rgba(' + THEME.glow + ',' + (.8 * k) + ')'; ctx.stroke();
      ctx.beginPath(); ctx.arc(ln.ringX, ln.cy, r * .9, 0, TAU);
      ctx.fillStyle = f.kind === 'miss' ? 'rgba(255,110,100,' + (.2 * k) + ')' : 'rgba(' + THEME.glow + ',' + (.24 * k) + ')'; ctx.fill();
    }
  }
  function drawFx(f) {
    const a = clamp(f.life / f.max, 0, 1);
    let x, y;
    if (mode === 'dance' && LAY.lanes) {
      const ln = LAY.lanes[f.dir];
      x = ln.ringX + LAY.laneH * 1.15; y = ln.cy - LAY.laneH * .5 - (1 - a) * LAY.laneH * .5;
    } else {
      x = LAY.bandMark; y = LAY.band.y - LAY.bar.h * .03 - (1 - a) * LAY.bar.h * .07;
    }
    ctx.save(); ctx.globalAlpha = a;
    txt(f.text, x, y, LAY.bar.h * .075, f.kind === 'perfect' ? THEME.hot : f.kind === 'good' ? THEME.main : '#ff9a8f', 'left', 900);
    ctx.restore();
  }
  function drawReady(cx, cy) {
    const n = clamp(Math.ceil((firstBeat - S.t) / beat), 1, countIn);
    const w = LAY.bar.h * .86, h = LAY.bar.h * .36;
    rr(cx - w / 2, cy - h / 2, w, h, h * .34);
    ctx.fillStyle = 'rgba(10,6,2,.46)'; ctx.fill();
    ctx.strokeStyle = 'rgba(' + THEME.glow + ',.28)'; ctx.lineWidth = 1; ctx.stroke();
    txt('准备 ' + n, cx, cy - h * .1, h * .5, THEME.hot, 'center', 900);
    txt(mode === 'dance' ? '跟着箭头按方向键' : '左右键交替按，跟着拍点', cx, cy + h * .3, h * .22, THEME.sub, 'center', 700);
  }
  function drawDance(b) {
    const barH = b.h, I = LAY.info;
    drawSep(b);
    txt(song || '广场舞', I.x, b.y + barH * .145, barH * .078, THEME.sub, 'left', 700);   // 曲名
    txt('分数', I.x, b.y + barH * .30, barH * .064, THEME.sub, 'left', 700);
    txt(String(S.score), I.x, b.y + barH * .445, barH * .20, THEME.text, 'left', 900);     // 分数
    txt('连击 ' + S.combo + ' · 准确率 ' + (accuracy() * 100).toFixed(1) + '%', I.x, b.y + barH * .645, barH * .076, S.combo >= 10 ? THEME.hot : THEME.sub, 'left', 700);
    drawAudioPill();
    txt('Esc 退出', I.x + I.w, b.y + barH * .885, barH * .066, THEME.sub, 'right', 700);
    const lanes = LAY.lanes, approach = Math.max(1.15, beat * 3), size = LAY.noteSize;
    // 轨道区一层很淡的暖色，让长条看着有层次
    const tg = ctx.createLinearGradient(LAY.track.x, 0, LAY.track.x + LAY.track.w, 0);
    tg.addColorStop(0, 'rgba(255,184,96,.10)');
    tg.addColorStop(.7, 'rgba(255,184,96,.025)');
    tg.addColorStop(1, 'rgba(255,184,96,0)');
    ctx.fillStyle = tg;
    ctx.fillRect(LAY.track.x - LAY.pad * .2, LAY.track.y - LAY.pad * .25, LAY.track.w + LAY.pad * .4, LAY.track.h + LAY.pad * .5);
    if (S.t < firstBeat) drawReady(LAY.track.x + LAY.track.w * .5, b.y + barH * .5);
    for (const ln of lanes) drawLane(ln);
    for (const n of S.notes) {                       // 箭头从右往左滑向判定圈
      if (n.done) continue;
      const dt = n.hit - S.t;
      if (dt > approach || dt < -win.good - .02) continue;
      const ln = lanes[n.dir];
      const x = Math.max(ln.ringX, ln.ringX + (dt / approach) * (ln.right - ln.ringX));
      if (x > ln.right + size) continue;
      drawArrowBadge(x, ln.cy, size, DIRS[n.dir].glyph, Math.abs(dt) <= win.good);
    }
    for (const ln of lanes) drawRing(ln);
    for (const f of S.fx) drawFx(f);
    if (S.ended) drawEndDance(b);
  }
  function drawEndDance(b) {
    const t = LAY.track, r = S.res, cx = t.x + t.w * .5, cy = t.y + t.h * .5;
    ctx.save();
    rr(t.x + t.w * .22, t.y + t.h * .1, t.w * .56, t.h * .8, b.h * .08);
    ctx.fillStyle = 'rgba(14,8,3,.8)'; ctx.fill();
    ctx.strokeStyle = THEME.edge; ctx.lineWidth = LAY.u; ctx.stroke();
    ctx.clip();
    txt((r.quit ? '提前结束' : '跳完啦') + ' · 分数 ' + r.score, cx, cy - b.h * .07, b.h * .085, THEME.hot, 'center', 900);
    txt('准确率 ' + (r.accuracy * 100).toFixed(1) + '% · 最高连击 ' + r.maxCombo, cx, cy + b.h * .07, b.h * .075, THEME.text, 'center', 700);
    ctx.restore();
  }
  function drawSwim(b) {
    const barH = b.h, I = LAY.info;
    drawSep(b);
    txt('游泳 · ' + S.target + ' 米', I.x, b.y + barH * .145, barH * .078, THEME.sub, 'left', 700);
    txt('已游', I.x, b.y + barH * .30, barH * .064, THEME.sub, 'left', 700);
    txt(S.dist.toFixed(1) + ' / ' + S.target + ' 米', I.x, b.y + barH * .47, barH * .165, THEME.text, 'left', 900);   // 距离
    txt('用时 ' + S.time.toFixed(1) + ' 秒 · 连击 ' + S.combo, I.x, b.y + barH * .645, barH * .076, S.combo >= 10 ? THEME.hot : THEME.sub, 'left', 700);
    drawAudioPill();
    txt('Esc 退出', I.x + I.w, b.y + barH * .885, barH * .066, THEME.sub, 'right', 700);
    drawBand();
    if (S.t < firstBeat) drawReady(b.x + b.w * .5, b.y + barH * .46);
    drawSpeed();
    drawSwimBtn(0); drawSwimBtn(1);
    for (const f of S.fx) drawFx(f);
    if (S.ended) drawEndSwim(b);
  }
  function drawBand() {
    const bd = LAY.band, cy = bd.y + bd.h / 2, mx = LAY.bandMark, approach = beat * 2.4, t = S.t;
    rr(bd.x, bd.y, bd.w, bd.h, bd.h * .45);
    ctx.fillStyle = 'rgba(3,16,24,.55)'; ctx.fill();
    ctx.strokeStyle = 'rgba(' + THEME.glow + ',.22)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx, bd.y + bd.h * .12); ctx.lineTo(mx, bd.y + bd.h * .88);
    ctx.strokeStyle = 'rgba(' + THEME.glow + ',.55)'; ctx.lineWidth = Math.max(1.5, bd.h * .045); ctx.stroke();
    const k0 = Math.max(countIn, Math.ceil((t - .3 * beat) / beat)), k1 = Math.ceil((t + approach) / beat);
    for (let k = k0; k <= k1; k++) {                 // 拍点从右往左滑
      const bt = k * beat;
      const x = mx + (bt - t) / approach * (bd.x + bd.w - mx);
      if (x < bd.x - 12 || x > bd.x + bd.w + 20) continue;
      const past = bt < t;
      const a = past ? clamp(1 - (mx - x) / (bd.w * .22), 0, 1) : 1;
      const r = bd.h * (k % 4 === 0 ? .195 : .145);
      ctx.beginPath(); ctx.arc(x, cy, r, 0, TAU);
      ctx.fillStyle = 'rgba(' + THEME.glow + ',' + (.85 * a) + ')'; ctx.fill();
      if (!past && bt - t <= beat * 1.05) {          // 最近的一个拍点加个圈
        ctx.beginPath(); ctx.arc(x, cy, r * 1.85, 0, TAU);
        ctx.strokeStyle = 'rgba(' + THEME.glow + ',' + (.3 + .3 * Math.sin(t * 8)) + ')';
        ctx.lineWidth = Math.max(1.4, bd.h * .035); ctx.stroke();
      }
    }
    const f = S.bandFlash;
    if (f && f.life > 0) {
      const k = f.life / f.max;
      ctx.beginPath(); ctx.arc(mx, cy, bd.h * (.34 + (1 - k) * .3), 0, TAU);
      ctx.lineWidth = Math.max(2, bd.h * .06 * k);
      ctx.strokeStyle = f.kind === 'miss' ? 'rgba(255,120,110,' + (.75 * k) + ')' : 'rgba(' + THEME.glow + ',' + (.85 * k) + ')'; ctx.stroke();
    }
  }
  function drawSpeed() {
    const sp = LAY.speed, cy = sp.y + sp.h / 2;
    txt('速度', sp.x, cy, sp.h * 1.02, THEME.sub, 'left', 700);
    const x0 = sp.x + sp.h * 2.3, x1 = sp.x + sp.w;
    const k = clamp((S.speed - .6) / 1.4, 0, 1);      // 0.6 ~ 2.0 米/秒
    rr(x0, sp.y, x1 - x0, sp.h, sp.h * .5);
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
    const w = Math.max(sp.h, (x1 - x0) * k);
    rr(x0, sp.y, w, sp.h, sp.h * .5);
    const lg = ctx.createLinearGradient(x0, 0, x1, 0);
    lg.addColorStop(0, 'rgba(110,214,255,.55)'); lg.addColorStop(1, 'rgba(160,238,255,.95)');
    ctx.fillStyle = lg; ctx.fill();
    txt(S.speed.toFixed(2) + ' 米/秒', x1 - sp.h * .35, cy, sp.h * .95, THEME.ink, 'right', 900);
  }
  function drawSwimBtn(i) {
    const btn = LAY.btns[i], r = LAY.btnR, t = S.t;
    const want = S.ended ? -1 : (S.last === -1 ? -1 : 1 - S.last);   // 下一步该按的一边
    ctx.beginPath(); ctx.arc(btn.cx, btn.cy, r, 0, TAU);
    const lg = ctx.createLinearGradient(0, btn.cy - r, 0, btn.cy + r);
    lg.addColorStop(0, THEME.hot); lg.addColorStop(1, THEME.main);
    ctx.fillStyle = lg; ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * .07); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke();
    if (S.pressT[i] > 0) {                          // 按下的高光
      const k = S.pressT[i] / .18;
      ctx.beginPath(); ctx.arc(btn.cx, btn.cy, r * (1 + (1 - k) * .18), 0, TAU);
      ctx.strokeStyle = 'rgba(' + THEME.glow + ',' + (.8 * k) + ')'; ctx.lineWidth = r * .1; ctx.stroke();
    }
    if (want === i) {                                // 该按的一边呼吸圈
      const ph = (Math.sin(t * 6) + 1) / 2;
      ctx.beginPath(); ctx.arc(btn.cx, btn.cy, r * (1.1 + ph * .09), 0, TAU);
      ctx.strokeStyle = 'rgba(' + THEME.glow + ',' + (.3 + ph * .35) + ')'; ctx.lineWidth = Math.max(1.5, r * .07); ctx.stroke();
    }
    glyph(i === 0 ? '←' : '→', btn.cx, btn.cy - r * .12, r * .84, THEME.ink);
    txt(i === 0 ? '左' : '右', btn.cx, btn.cy + r * .55, r * .32, 'rgba(6,48,63,.55)', 'center', 700);
  }
  function drawEndSwim(b) {
    const bd = LAY.band, r = S.res, cx = bd.x + bd.w * .5, cy = bd.y + bd.h * .5;
    ctx.save();
    rr(bd.x + bd.w * .12, bd.y + bd.h * .08, bd.w * .76, bd.h * .84, bd.h * .3);
    ctx.fillStyle = 'rgba(3,14,21,.82)'; ctx.fill();
    ctx.strokeStyle = THEME.edge; ctx.lineWidth = LAY.u; ctx.stroke();
    ctx.clip();
    txt((r.quit ? '提前结束' : '游完啦') + ' · 用时 ' + S.time.toFixed(1) + ' 秒', cx, cy - bd.h * .13, LAY.bar.h * .085, THEME.hot, 'center', 900);
    txt('准确率 ' + (r.accuracy * 100).toFixed(1) + '% · 最高连击 ' + r.maxCombo, cx, cy + bd.h * .22, LAY.bar.h * .07, THEME.text, 'center', 700);
    ctx.restore();
  }
  // ---- 输入：方向键（捕获阶段拦下，别让 3D 角色跟着走）、Esc、底条上的点按 ----
  window.addEventListener('keydown', e => {
    if (closed) return;
    ensureAudio();
    const key = e.key || e.code;
    if (key === 'Escape' || e.code === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!S.ended) finish(true); else close();
      return;
    }
    const dir = KEYMAP[key];
    if (dir == null) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat || S.ended) return;
    if (mode === 'dance') pressDance(dir);
    else if (dir === 2 || dir === 3) pressSwim(dir - 2);   // 游泳只用 ← →
  }, {capture: true, signal});
  hitEl.addEventListener('pointerdown', e => {
    if (closed) return;
    ensureAudio();
    const p = ptr(e);
    if (inRect(LAY.audio, p.x, p.y)) { S.audio = !S.audio; return; }   // 节拍声开关
    if (S.ended) return;
    if (mode === 'swim') {
      for (let i = 0; i < 2; i++) if (Math.hypot(p.x - LAY.btns[i].cx, p.y - LAY.btns[i].cy) <= LAY.btnR * 1.2) return pressSwim(i);
    } else if (p.x >= LAY.track.x) {
      for (let i = 0; i < 4; i++) if (Math.abs(p.y - LAY.lanes[i].cy) <= LAY.laneH * .5) return pressDance(i);
    }
  }, {signal});
  hitEl.addEventListener('contextmenu', e => e.preventDefault(), {signal});
  window.addEventListener('resize', () => { if (!closed) fit(); }, {signal});
  // ---- 关闭：节点、样式、监听、动画帧、声音一次清干净 ----
  function close() {
    if (closed) return;
    closed = true;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    ab.abort();
    if (root.parentNode) root.remove();
    if (styleEl.parentNode) styleEl.remove();
    if (actx) { try { actx.close().catch(() => {}); } catch (e) {} actx = null; }
    S.notes.length = 0; S.fx.length = 0;
    if (opts.debug) { try { if (window.__rhythmDbg && window.__rhythmDbg.S === S) delete window.__rhythmDbg; } catch (e) {} }
  }
  // ---- 开跑 ----
  fit();
  if (mode === 'dance') {if (lesson) S.notes = [note(due,pattern[0])]; else buildChart();}
  if (opts.debug) window.__rhythmDbg = {S: S, LAY: LAY, L: L, mode: mode, beat: beat, countIn: countIn, notes: S.notes, pressDance: pressDance, pressSwim: pressSwim, finish: finish};
  call(toast, mode === 'dance' ? '广场舞开始' : '游泳开始', mode === 'dance' ? ('曲目《' + song + '》· ' + bpm + ' 拍 · 跟着箭头按方向键') : ('左右键交替按，跟着拍点游 ' + S.target + ' 米'));
  const tick = now => {
    if (closed) return;
    const dt = clamp(now / 1000 - last, 0, .05);
    last = now / 1000;
    update(dt);
    if (!closed) draw();
    if (!closed) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return {close: close};
}
