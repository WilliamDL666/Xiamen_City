// ---------- 建南大会堂演出的声音（生图建模 2026-12-11，总策划：每个节目一段短的合成音乐，跟着手机的声音开关走）----------
// 全用 WebAudio 现场合成，不放音频文件：
//   0 合唱：锯齿波过两个共振峰带通（像「啊——」），I–vi–IV–V 和弦慢慢换，带颤音
//   1 民族舞：五声音阶（宫商角徵羽）的拨弦旋律 + 鼓（低频咚 + 噪声嚓），每分钟 112 拍
//   2 南音：琵琶似的方波拨弦（快衰减、低通）+ 洞箫似的正弦带气声，慢板、稀疏
//   3 管弦乐：几把失谐锯齿波弦乐铺底 + 旋律 + 每小节一下定音鼓
//   落幕时一阵掌声（带通噪声 + 随机拍手）
// 音量：坐在观众厅里 0.16，门厅里隔着墙闷一点（低通 + 小声），出了礼堂就停；声音开关是 #snd 的 on（和 vehicle_audio、weather_fx 一样）
const NOTE = n => 261.63 * Math.pow(2, n / 12);           // n = 相对中央 C 的半音数
const PENTA = [0, 2, 4, 7, 9];                             // 五声音阶
export function makeShowMusic() {
  let AC = null, master = null, lp = null, noiseBuf = null, nextT = 0, step = 0, prog = -1, clapT = 0;
  const on = () => !!document.getElementById('snd')?.classList.contains('on');
  function ensure() {
    if (AC) {if (AC.state === 'suspended') AC.resume().catch(() => {}); return true;}
    try {AC = new (window.AudioContext || window.webkitAudioContext)();} catch (e) {return false;}
    lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 12000;
    master = AC.createGain(); master.gain.value = 0; master.connect(lp); lp.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  addEventListener('pointerdown', () => {if (AC && AC.state === 'suspended') AC.resume().catch(() => {});});
  addEventListener('keydown', () => {if (AC && AC.state === 'suspended') AC.resume().catch(() => {});});
  // ---- 乐器
  function env(g, t, a, d, peak, sus = 0, rel = .2) {g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, 1e-4), t + a + d); if (sus > 0) g.gain.exponentialRampToValueAtTime(1e-4, t + a + d + rel);}
  function tone(type, f, t, dur, vol, {a = .01, d = dur, sus = 0, cut = 0, q = 1, vib = 0, detune = 0} = {}) {
    const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; o.detune.value = detune;
    let last = o;
    if (cut) {const f2 = AC.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = cut; f2.Q.value = q; o.connect(f2); last = f2;}
    if (vib) {const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5.2; lg.gain.value = f * vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .5);}
    last.connect(g); g.connect(master); env(g, t, a, d, vol, sus, .3); o.start(t); o.stop(t + a + d + .5);
  }
  function voice(f, t, dur, vol) {          // 合唱「啊」：锯齿波 → 两个共振峰
    const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f;
    const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 5 + Math.random(); lg.gain.value = f * .012; l.connect(lg); lg.connect(o.frequency);
    for (const [ff, gg] of [[750, 1], [1180, .55]]) {const b = AC.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = ff; b.Q.value = 6; const bg = AC.createGain(); bg.gain.value = gg; o.connect(b); b.connect(bg); bg.connect(g);}
    g.connect(master); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .5); g.gain.setValueAtTime(vol, t + dur - .4); g.gain.linearRampToValueAtTime(0, t + dur);
    o.start(t); l.start(t); o.stop(t + dur + .1); l.stop(t + dur + .1);
  }
  function noise(t, dur, vol, type = 'bandpass', f = 2000, q = 1) {
    const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q;
    s.connect(b); b.connect(g); g.connect(master); env(g, t, .002, dur, vol); s.start(t, Math.random()); s.stop(t + dur + .1);
  }
  function drum(t, vol) {const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + .25); o.connect(g); g.connect(master); env(g, t, .003, .35, vol); o.start(t); o.stop(t + .5);}
  // ---- 每个节目：按十六分音符一步步排（step 从 0 数），返回这一步要响的
  const CH = [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]];   // C Am F G
  const MEL1 = [9, 7, 4, 7, 9, 12, 9, 7, 4, 2, 4, 7, 4, 2, 0, 2];
  const P = [
    {bpm: 72, play(s, t, sp) {if (s % 16 === 0) {const c = CH[(s >> 4) % 4]; for (const n of c) voice(NOTE(n - 12), t, sp * 16 + .3, .045); voice(NOTE(c[0] - 24), t, sp * 16 + .3, .05);}
      if (s % 4 === 0 && (s >> 2) % 8 < 6) voice(NOTE(MEL1[(s >> 2) % 16]), t, sp * 4 + .15, .035);}},
    {bpm: 112, play(s, t, sp) {if (s % 2 === 0) {const k = (s >> 1) % 16, n = PENTA[(k * 3 + (s >> 5)) % 5] + (k % 7 === 3 ? 12 : 0); if (k % 4 !== 3) tone('triangle', NOTE(n), t, .35, .07, {a: .004, d: .35});}
      if (s % 4 === 0) drum(t, s % 16 === 0 ? .32 : .18); if (s % 8 === 6) noise(t, .12, .05, 'highpass', 5000);
      if (s % 16 === 0) tone('sine', NOTE(PENTA[(s >> 4) % 5] - 12), t, sp * 16, .05, {a: .05, d: sp * 16});}},
    {bpm: 54, play(s, t, sp) {if (s % 4 === 0 && Math.sin(s * 1.7) > -.3) {const n = PENTA[(s * 7 >> 2) % 5] - (s % 16 === 0 ? 12 : 0); tone('square', NOTE(n), t, .5, .05, {a: .002, d: .55, cut: 1600, q: 2}); tone('square', NOTE(n), t + .06, .4, .025, {a: .002, d: .4, cut: 1200});}
      if (s % 32 === 8) {const n = PENTA[(s >> 5) % 5] + 12; tone('sine', NOTE(n), t, sp * 14, .05, {a: .35, d: sp * 14, vib: .006}); noise(t, sp * 10, .008, 'bandpass', 1800, 3);}}},
    {bpm: 92, play(s, t, sp) {if (s % 16 === 0) {const c = CH[(s >> 4) % 4]; for (const n of c) for (const dt of [-7, 7]) tone('sawtooth', NOTE(n - 12), t, sp * 16, .022, {a: .4, d: sp * 16, cut: 1400, detune: dt}); drum(t, .3);}
      if (s % 2 === 0) {const k = (s >> 1) % 16; if (k % 8 !== 7) tone('sawtooth', NOTE(MEL1[k] + (s >> 6) % 2 * 5), t, sp * 2.2, .04, {a: .03, d: sp * 2.2, cut: 2600, vib: .004});}}},
  ];
  // update：每帧调；want = {p 节目, playing 是否在演, closing 是否在落幕, vol 目标音量(0..1), muffle 门厅闷声}
  function update(dt, want) {
    const active = on() && want.vol > 0;
    if (!AC && !active) return;
    if (!ensure()) return;
    const t0 = AC.currentTime;
    master.gain.setTargetAtTime(active ? .16 * want.vol : 0, t0, .3);
    lp.frequency.setTargetAtTime(want.muffle ? 700 : 12000, t0, .2);
    if (!active || AC.state !== 'running') {nextT = 0; return;}
    if (want.closing) {clapT -= dt; if (clapT <= 0) {clapT = .03; for (let i = 0; i < 3; i++) noise(t0 + Math.random() * .03, .05, .05 + Math.random() * .05, 'bandpass', 1200 + Math.random() * 1800, 1.5);}}
    if (!want.playing) {nextT = 0; return;}
    if (want.p !== prog) {prog = want.p; step = 0; nextT = 0;}
    const pr = P[prog], sp = 60 / pr.bpm / 4;
    if (!nextT || nextT < t0) nextT = t0 + .05;
    while (nextT < t0 + .25) {pr.play(step, nextT, sp); step++; nextT += sp;}
  }
  return {update};
}
