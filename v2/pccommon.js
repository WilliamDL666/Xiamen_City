import {audioOut} from './sound_desk.js?v=1012';
// 电竞房电脑小游戏的公共部分（玩法设计）：最高分存档、HUD 小标签、统一的结算卡、简单的电子音
// 每个游戏的最高分分开存：localStorage xm.pc.<游戏 id>.best（别再出现投篮机那种共用存档）
export const FONT = '"Microsoft YaHei","PingFang SC",sans-serif';

export function bestStore(id) {
  const original = 'xm.pc.' + id + '.best';
  let k=original;
  return {
    select(mode) { k=mode===1 ? original : original+'.'+mode;return this.get(); },
    get() {try {return +localStorage.getItem(k) || 0;} catch (e) {return 0;}},
    // 返回是不是新纪录
    put(v) {v = Math.round(v); let b = 0; try {b = +localStorage.getItem(k) || 0;} catch (e) {} if (v > b) {try {localStorage.setItem(k, String(v));} catch (e) {} return true;} return false;},
  };
}

// 左上角的小标签
export function pill(g, x, y, w, t, col = '#fff') {
  g.fillStyle = 'rgba(10,14,30,.6)'; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, 26, 13) : g.rect(x, y, w, 26); g.fill();
  g.fillStyle = col; g.font = `bold 15px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(t, x + 10, y + 18);
}

// 描边大字
export function bigText(g, t, x, y, size = 30, fill = '#fff', stroke = '#000') {
  g.font = `bold ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.lineWidth = Math.max(3, size / 7); g.strokeStyle = stroke; g.strokeText(t, x, y); g.fillStyle = fill; g.fillText(t, x, y);
}

// ---------- 玩具风画布小件（UI设计）：和游戏界面 ui.css 白天那套同色——奶油厚边卡片、橙色标题胶囊、白色键帽 ----------
// 电脑屏幕是场景里的东西，不跟界面昼夜主题变，固定用白天配色
export const UIC = {cream: '#fff8ec', hi: '#fffdf8', cream2: '#fff2de', rim: '#f3dfc2', rim2: '#e6c9a2', ink: '#2b3242', dim: '#7d7466', text2: '#5d5446',
  orange: '#ff7a45', orange2: '#ff9a4d', orangeD: '#e8612d', mint: '#21b38e', mint2: '#3fd0a6', mintD: '#178a6d', chip: '#f6ead6', tag: '#ffeccc', key: '#f4ece0', keyB: '#e4d3bb', keyS: '#d6bf9f'};
export function rrect(g, x, y, w, h, r) {g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);}
// 厚边卡片：下面一层深色「厚度」+ 奶油渐变面 + 描边 + 上沿一道白高光
export function toyCard(g, x, y, w, h, r = 18, o = {}) {
  const c = UIC, d = o.depth ?? 4;
  if (o.shadow !== false) {g.save(); g.shadowColor = 'rgba(120,80,40,.22)'; g.shadowBlur = 16; g.shadowOffsetY = 6; g.fillStyle = o.rim2 || c.rim2; rrect(g, x, y + d, w, h, r); g.fill(); g.restore();}
  else {g.fillStyle = o.rim2 || c.rim2; rrect(g, x, y + d, w, h, r); g.fill();}
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, o.top || c.hi); gr.addColorStop(.55, o.mid || c.cream); gr.addColorStop(1, o.bot || c.cream2);
  g.fillStyle = gr; rrect(g, x, y, w, h, r); g.fill();
  g.lineWidth = o.lw || 2.5; g.strokeStyle = o.rim || c.rim; rrect(g, x + g.lineWidth / 2, y + g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth, r - 1); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + r, y + 4); g.lineTo(x + w - r, y + 4); g.stroke();
}
// 胶囊：col = [上色, 下色, 厚度色]，返回宽度
export function toyPill(g, t, cx, y, o = {}) {
  const size = o.size || 16, col = o.col || [UIC.orange2, UIC.orange, UIC.orangeD], padX = o.padX ?? size * .95, h = o.h || Math.round(size * 1.9);
  g.font = `900 ${size}px ${FONT}`; const w = Math.ceil(g.measureText(t).width + padX * 2), x = o.left ? cx : cx - w / 2;
  g.fillStyle = col[2]; rrect(g, x, y + (o.depth ?? 3), w, h, h / 2); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, col[0]); gr.addColorStop(1, col[1]); g.fillStyle = gr; rrect(g, x, y, w, h, h / 2); g.fill();
  if (o.stroke) {g.strokeStyle = o.stroke; g.lineWidth = 2; rrect(g, x + 1, y + 1, w - 2, h - 2, h / 2 - 1); g.stroke();}
  g.fillStyle = o.fg || '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 1); g.textBaseline = 'alphabetic';
  return w;
}
// 白色键帽，返回宽度
export function keycap(g, t, x, y, size = 13) {
  g.font = `900 ${size}px ${FONT}`; const h = Math.round(size * 1.85), w = Math.max(h, Math.ceil(g.measureText(t).width + size * 1.1));
  g.fillStyle = UIC.keyS; rrect(g, x, y + 3, w, h, 7); g.fill();
  const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#fff'); gr.addColorStop(1, UIC.key); g.fillStyle = gr; rrect(g, x, y, w, h, 7); g.fill();
  g.strokeStyle = UIC.keyB; g.lineWidth = 1.5; rrect(g, x + .75, y + .75, w - 1.5, h - 1.5, 6.5); g.stroke();
  g.fillStyle = UIC.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + h / 2 + 1); g.textBaseline = 'alphabetic';
  return w;
}
// 一行「键帽 + 说明」居中排开：items = [[键, 说明], …]
export function keyRow(g, items, cx, y, size = 13) {
  const gap = 18, parts = items.map(([k, t]) => {g.font = `900 ${size}px ${FONT}`; const kw = Math.max(size * 1.85, g.measureText(k).width + size * 1.1); g.font = `800 ${size}px ${FONT}`; return {k, t, kw, tw: g.measureText(t).width};});
  let x = cx - (parts.reduce((s, p) => s + p.kw + 6 + p.tw, 0) + gap * (parts.length - 1)) / 2;
  for (const p of parts) {keycap(g, p.k, x, y, size); x += p.kw + 6; g.font = `800 ${size}px ${FONT}`; g.fillStyle = UIC.text2; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(p.t, x, y + size * .95); g.textBaseline = 'alphabetic'; x += p.tw + gap;}
}

// 统一的结算卡（UI设计 · 玩具风）：{title, score, unit, best, isNew, lines: [...]}
// 奶油厚边卡片、橙色标题胶囊压在上沿、大分数、成绩小标签、新纪录金色徽章、底部键帽提示
export function resultCard(g, W, H, o) {
  const c = UIC, lines = o.lines || [], unit = o.unit || '分';
  g.fillStyle = 'rgba(43,50,66,.5)'; g.fillRect(0, 0, W, H);
  const cw = 372, ch = 206 + lines.length * 30, x = (W - cw) / 2, y = Math.max(30, (H - ch) / 2 + 8);
  toyCard(g, x, y, cw, ch, 26, {depth: 5, lw: 3});
  // 标题胶囊（压在卡片上沿）
  toyPill(g, o.title || '结束', W / 2, y - 18, {size: 18, depth: 4});
  // 大分数 + 单位
  g.textAlign = 'center'; g.fillStyle = c.ink; g.font = `900 52px ${FONT}`; g.fillText(String(o.score), W / 2, y + 86);
  g.font = `800 14px ${FONT}`; g.fillStyle = c.dim; g.fillText(unit, W / 2, y + 108);
  // 成绩小标签
  let yy = y + 122;
  for (const l of lines) {toyPill(g, l, W / 2, yy, {size: 13, h: 24, depth: 0, col: [c.chip, c.chip, c.chip], fg: c.text2, padX: 14}); yy += 30;}
  // 新纪录：金色徽章；否则显示最高分
  yy += 4;
  if (o.isNew) toyPill(g, '★ 新纪录！', W / 2, yy, {size: 15, h: 30, col: ['#ffe27a', '#ffb020', '#d98a00'], fg: '#7a4300'});
  else toyPill(g, `最高 ${o.best} ${unit}`, W / 2, yy, {size: 14, h: 28, depth: 0, col: [c.tag, c.tag, c.tag], fg: c.ink});
  // 分隔虚线 + 键帽提示
  const fy = y + ch - 44; g.save(); g.setLineDash([6, 5]); g.strokeStyle = c.rim; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 22, fy); g.lineTo(x + cw - 22, fy); g.stroke(); g.restore();
  keyRow(g, [['回车', '再来一局'], ['退格', '回桌面']], W / 2, fy + 10, 12);
}

// 简单的电子音（自己建 AudioContext；坐在电脑前按过键，浏览器允许出声）
let AC = null;
export function audio() {try{if(localStorage.getItem('xm.sfx')==='0')return null;}catch{} if (!AC) {try {AC = new (window.AudioContext || window.webkitAudioContext)();} catch (e) {}} if (AC && AC.state === 'suspended') AC.resume(); return AC;}
// 钢琴感的音：基频 + 两个泛音，快速起音、指数衰减
export function pianoNote(freq, vol = .12, dur = 1.1) {
  const a = audio(); if (!a) return; const t = a.currentTime, g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); g.connect(audioOut(a,'ui'));
  [[1, 1], [2, .35], [3, .12]].forEach(([m, v]) => {const o = a.createOscillator(), og = a.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = freq * m; og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + .05);});
}
export function blip(freq = 880, dur = .12, type = 'square', vol = .05) {
  const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(audioOut(a,'ui')); o.start(t); o.stop(t + dur + .02);
}
// 种子随机数（每局可复现）
export function rng(seed = 1) {let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647;}
