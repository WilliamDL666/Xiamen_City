// 电竞房电脑小游戏：「鼓浪屿琴键」——节奏游戏（原创，玩法设计）
// 鼓浪屿是"钢琴之岛"：黄昏的海边，四条琴键轨道，音符落到判定线时按对应方向键（← ↓ ↑ →）。
// 曲子是五声音阶的原创旋律，按种子即时生成（不用任何现成曲目），每局约 74 秒。
// 判定：±0.07 秒「完美」+100，±0.15 秒「不错」+60，漏掉算「失误」；连击越高加成越多（最多 ×2）。
import {FONT, bestStore, pill, bigText, resultCard, pianoNote, rng} from './pccommon.js?v=1012';

export function makePiano(W = 640, H = 360) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), store = bestStore('piano');
  const LANE = 74, LX = W / 2 - LANE * 2, HITY = H - 62, SPEED = 190, LEAD = (HITY + 20) / SPEED;
  const KEYS = {ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3};
  const KEYN = ['←', '↓', '↑', '→'], LCOL = ['#ff8a7a', '#ffc65c', '#7cd6b8', '#7fb4ff'];
  // 五声音阶（宫商角徵羽），从 C5 往上两个八度
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1567.98, 1760];
  const BASS = [130.81, 146.83, 164.81, 196, 220];
  const BPM = 104, BEAT = 60 / BPM, BEATS = 128;

  // ---- 生成一首曲子：8 拍一个乐句，旋律在音阶上随机游走，乐句结尾落回主音；偶尔加八分音符和双音 ----
  function compose(seed) {
    const r = rng(seed), notes = []; let deg = 4;
    for (let b = 4; b < BEATS; b++) {
      const phraseEnd = b % 8 === 7, rest = !phraseEnd && r() < .12;
      if (rest) continue;
      deg = phraseEnd ? (r() < .5 ? 0 : 5) : Math.max(0, Math.min(SCALE.length - 1, deg + [-2, -1, -1, 1, 1, 2, 0][Math.floor(r() * 7)]));
      notes.push({t: b * BEAT, lane: deg % 4, f: SCALE[deg]});
      if (!phraseEnd && b > 16 && r() < .28) {const d2 = Math.max(0, Math.min(SCALE.length - 1, deg + (r() < .5 ? 1 : -1))); notes.push({t: (b + .5) * BEAT, lane: d2 % 4, f: SCALE[d2]});}
      if (b > 48 && b % 16 === 15 && r() < .7) {const l2 = (deg + 2) % 4; notes.push({t: b * BEAT, lane: l2, f: SCALE[Math.min(SCALE.length - 1, deg + 2)]});}
    }
    notes.sort((a, b) => a.t - b.t);
    for (const n of notes) {n.hit = 0; n.judged = false;}
    return notes;
  }

  const S = {mode:1,playing: false, over: false, t: 0, score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0, best: store.get(), isNew: false, msg: '', msgT: 0, bassI: 0};
  let notes = compose(11), flash = [0, 0, 0, 0], held = [false, false, false, false], seed = 11, demoT = 0, demoOn = false;
  function start() {demoOn = false; seed = (seed * 31 + 7) % 9973 || 3; notes = compose(seed); Object.assign(S, {playing: true, over: false, t: -1.5, score: 0, combo: 0, maxCombo: 0, perfect: 0, good: 0, miss: 0, isNew: false, msg: '准备', msgT: 1.4, bassI: 0});}
  function finish(quit) {S.playing = false; S.over = !quit; S.isNew = S.score > 0 && store.put(S.score); S.best = store.get();}
  const hitWindow=()=>[.2,.15,.115][S.mode];
  function judge(lane, now) {
    let best = null, bd = 1;
    for (const n of notes) {if (n.judged || n.lane !== lane) continue; const d = Math.abs(n.t - now); if (d < bd) {bd = d; best = n;} if (n.t - now > .3) break;}
    if (!best || bd > hitWindow()) return;
    best.judged = true; const perfect = bd <= [.105,.07,.05][S.mode]; best.hit = perfect ? 2 : 1;
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); if (perfect) S.perfect++; else S.good++;
    S.score += Math.round((perfect ? 100 : 60) * (1 + Math.min(S.combo, 50) / 50));
    S.msg = perfect ? '完美' : now<best.t?'稍早':'稍晚'; S.msgT = .45; flash[lane] = .25; pianoNote(best.f, .11);
  }
  function key(code, down) {
    if (code === 'Enter' && down && !S.playing) {start(); return true;}
    const l = KEYS[code]; if (l === undefined) return false;
    if (down && !held[l] && S.playing && S.t >= 0) judge(l, S.t);
    held[l] = down; return true;
  }
  function update(dt, auto) {
    if (auto) {if (!demoOn) {demoOn = true; demoT = 0; for (const n of notes) {n.judged = false; n.hit = 0;}}   // 真人玩过之后再放演示：音符状态重来
      demoT += dt; if (demoT > BEATS * BEAT + 2) demoT = -1;
      for (const n of notes) {if (!n.judged && demoT >= n.t) {n.judged = true; n.hit = 2; flash[n.lane] = .2;}} if (demoT < 0) for (const n of notes) {n.judged = false; n.hit = 0;}
      return;}
    if (!S.playing) return;
    S.t += dt;
    // 伴奏：每两拍一个低音，按乐句换根音（自动放，不算分）
    while (S.bassI * 2 * BEAT <= S.t && S.bassI * 2 < BEATS) {const root = [0, 3, 4, 2][Math.floor(S.bassI / 4) % 4]; if (S.bassI * 2 >= 4) pianoNote(BASS[root], .07, 1.4); S.bassI++;}
    for (const n of notes) if (!n.judged && S.t - n.t > hitWindow()) {n.judged = true; S.miss++; S.combo = 0; S.msg = '失误'; S.msgT = .4;}
    if (S.t > BEATS * BEAT + 1.5) finish(false);
    if (S.msgT > 0) S.msgT -= dt;
    for (let k = 0; k < 4; k++) flash[k] = Math.max(0, flash[k] - dt);
  }
  // ---- 画面：黄昏的海、鼓浪屿剪影（日光岩、八卦楼的圆顶）、四条琴键轨道 ----
  function bg(tt) {
    const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#2f3a7a'); sk.addColorStop(.5, '#d98aa6'); sk.addColorStop(.62, '#ffc38c'); sk.addColorStop(.63, '#3c5f99'); sk.addColorStop(1, '#22365e'); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,240,210,.9)'; g.beginPath(); g.arc(W * .82, H * .5, 20, 0, 7); g.fill();
    g.fillStyle = '#3b2f55'; g.beginPath(); g.moveTo(0, H * .63);
    g.lineTo(30, H * .56); g.lineTo(70, H * .5); g.lineTo(95, H * .38); g.lineTo(112, H * .36); g.lineTo(130, H * .45); g.lineTo(175, H * .52);   // 日光岩
    g.lineTo(200, H * .5); g.arc(222, H * .5, 22, Math.PI, 0); g.lineTo(260, H * .52); g.lineTo(300, H * .58); g.lineTo(W, H * .6); g.lineTo(W, H * .63); g.fill();   // 八卦楼圆顶
    for (let k = 0; k < 14; k++) {g.fillStyle = `rgba(255,220,190,${.12 + (k % 3) * .06})`; g.fillRect((k * 83 + tt * 14) % W, H * .66 + (k % 5) * 14, 26 + (k % 4) * 8, 2);}
  }
  function draw(tt, auto) {
    bg(tt);
    const now = auto ? demoT : S.t;
    // 轨道
    for (let l = 0; l < 4; l++) {
      const x = LX + l * LANE; g.fillStyle = l % 2 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.16)'; g.fillRect(x, 0, LANE - 2, H);
      if (flash[l] > 0) {g.fillStyle = `rgba(255,255,255,${flash[l] * 1.6})`; g.fillRect(x, 0, LANE - 2, HITY);}
    }
    // 节拍线：每拍一条淡线往下走，看得出节奏
    for (let b = Math.ceil(now / BEAT); b < now / BEAT + LEAD / BEAT + 1; b++) {const y = HITY - 16 - (b * BEAT - now) * SPEED; if (y < 0 || y > HITY - 16) continue; g.fillStyle = b % 4 ? 'rgba(255,255,255,.10)' : 'rgba(255,255,255,.22)'; g.fillRect(LX, y, LANE * 4 - 2, b % 4 ? 1 : 2);}
    // 判定线上的琴键
    for (let l = 0; l < 4; l++) {
      const x = LX + l * LANE + 4, on = held[l] || flash[l] > 0;
      g.fillStyle = on ? LCOL[l] : '#f6f1e6'; g.beginPath(); g.roundRect ? g.roundRect(x, HITY - 14, LANE - 10, 46, 10) : g.rect(x, HITY - 14, LANE - 10, 46); g.fill();
      g.fillStyle = on ? '#fff' : '#5d5446'; g.font = `bold 20px ${FONT}`; g.textAlign = 'center'; g.fillText(KEYN[l], x + (LANE - 10) / 2, HITY + 16);
    }
    g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(LX, HITY - 16, LANE * 4 - 2, 3);
    // 打中时琴键上冒一圈光
    for (let l = 0; l < 4; l++) if (flash[l] > 0) {const k = 1 - flash[l] / .25, cx = LX + l * LANE + LANE / 2 - 1; g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, HITY - 16, 14 + k * 26, 0, 7); g.stroke();}
    // 音符
    for (const n of notes) {
      const y = HITY - (n.t - now) * SPEED; if (y < -30 || y > H + 10) continue; if (n.judged && n.hit) continue;
      const x = LX + n.lane * LANE + 8;
      g.fillStyle = n.judged ? 'rgba(120,120,140,.5)' : LCOL[n.lane]; g.beginPath(); g.roundRect ? g.roundRect(x, y - 26, LANE - 18, 20, 8) : g.rect(x, y - 26, LANE - 18, 20); g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 6, y - 23, LANE - 30, 4);
      g.fillStyle='#27304b';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText(KEYN[n.lane],x+(LANE-18)/2,y-11);
      if(S.medal){g.fillStyle='#ffef90';g.fillText('✦',x+6,y-20);}
    }
    if (auto) {bigText(g, '鼓浪屿琴键', W / 2, 64, 34, '#fff', '#c0306a'); g.font = `15px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; if (Math.floor(tt * 2) % 2) g.fillText('选这台电脑 · 回车开始', W / 2, 94); g.fillText('最高 ' + S.best + ' 分', W / 2, 118); return;}
    pill(g, 10, 10, 130, `分数 ${S.score}`); pill(g, 10, 42, 130, `连击 ${S.combo}`, S.combo >= 10 ? '#ffd36a' : '#fff');
    const left = Math.max(0, BEATS * BEAT - Math.max(0, S.t)); pill(g, W - 120, 10, 110, `⏱ ${left.toFixed(0)} 秒`);
    if(!S.over){
      const hits=S.good+S.perfect+S.miss;
      pill(g,10,74,130,'准确率 '+(hits?Math.round((S.good+S.perfect)/hits*100)+'%':'—'),'#c8fff3');
    }
    if (S.t < 0) bigText(g, S.t < -.6 ? '准备' : '开始！', W / 2, H * .4, 34);
    else if (S.msgT > 0 && S.msg) bigText(g, S.msg, W / 2, H * .4, 28, S.msg === '完美' ? '#ffe27a' : S.msg === '失误' ? '#ff9a8a' : '#fff');
    if (S.over) resultCard(g, W, H, {title: '鼓浪屿琴键 · 一曲终了', score: S.score, best: S.best, isNew: S.isNew, lines: [`完美 ${S.perfect} · 不错 ${S.good} · 失误 ${S.miss}`, `最大连击 ${S.maxCombo}`]});
    else if (!S.playing) {bigText(g, '鼓浪屿琴键', W / 2, H * .4, 32); g.font = `15px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('回车开始', W / 2, H * .4 + 30);}
  }
  let T = 0;
  return {
    id: 'piano', name: '鼓浪屿琴键', sub: '钢琴之岛的节奏游戏 · 跟着音符按方向键', unit: '分', canvas: cv, S, key, get best() {return S.best;},
    get notes() {return notes;},   // 调试 / 测试用（只读）
    help: '<b>← ↓ ↑ →</b> 四个琴键 · 音符落到线上时按 · <b>回车</b> 再来一局',
    frame(dt, auto) {T += dt; dt = Math.min(dt, .05); update(dt, auto && !S.playing); draw(T, auto && !S.playing);},
    setMode(mode,medal) {S.mode=mode;S.medal=medal;S.best=store.select(mode);},
    start, stop() {if (S.playing) finish(true); held = [false, false, false, false];},
  };
}
