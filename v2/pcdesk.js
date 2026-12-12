// 电竞房四台电脑（玩法设计）：每台一个「游戏桌面」，能选四个小游戏
// · 没人坐：每台放自己默认那个游戏的演示画面（1 号机赛车、2 号机琴键、3 号机快送、4 号机白鹭）
// · 坐下：先进桌面，方向键 / 数字键选游戏，回车开始；游戏里按退格回桌面（F / Esc 离开电脑由 penthouse.js 处理）
// · 四个游戏的实例四台电脑共用（同一时间只有一个人在玩）；某个游戏正被人玩时，别的电脑只显示画面、不重复推进
// 选游戏桌面、结算卡是玩具风（UI设计 v=362），画法小件在 pccommon.js（toyCard / toyPill / keycap / keyRow）
import {makeRacer} from './pcgame.js?v=804';
import {makePiano} from './pcpiano.js?v=804';
import {makeRider} from './pcrider.js?v=804';
import {makeEgret} from './pcegret.js?v=804';
import {FONT, bigText, blip, UIC, rrect, toyCard, toyPill, keycap, keyRow} from './pccommon.js?v=804';

export function makePCs(n = 4, W = 640, H = 360) {
  const games = [makeRacer(W, H), makePiano(W, H), makeRider(W, H), makeEgret(W, H)];
  const TILE = [
    {col: ['#ff8a5c', '#d0306a'], icon: 'car'},
    {col: ['#7fb4ff', '#5a4fc8'], icon: 'piano'},
    {col: ['#ffc65c', '#e2703c'], icon: 'bowl'},
    {col: ['#7cd6b8', '#2f7ab8'], icon: 'bird'}];
  const used = new Set();                 // 正在被人玩的游戏
  // 一局结束（时间到 / 撞光 / 中途回桌面或离开）报分：ARC.onScore = (游戏 id, 分数) => …（电竞房每日委托用）
  const wasOver = {}; let onScore = null;
  const scoreOf = gm => gm.id === 'racer' ? Math.round(gm.S.dist) : Math.round(gm.S.score || 0);
  const report = gm => {try {onScore && onScore(gm.id, scoreOf(gm));} catch (e) {console.error('电竞房报分', e);}};
  const DUMMY = {v: 0, boost: 0, crash: 0, playing: false};

  function icon(g, k, x, y, s) {          // 桌面图标：简单的小画
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 3;
    if (k === 'car') {g.beginPath(); g.roundRect ? g.roundRect(-22, -6, 44, 16, 6) : g.rect(-22, -6, 44, 16); g.fill(); g.beginPath(); g.roundRect ? g.roundRect(-13, -16, 26, 12, 6) : g.rect(-13, -16, 26, 12); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(-12, 11, 5, 0, 7); g.arc(12, 11, 5, 0, 7); g.fill();}
    else if (k === 'piano') {for (let i = 0; i < 5; i++) g.fillRect(-22 + i * 9, -16, 8, 32); g.fillStyle = 'rgba(30,30,60,.8)'; for (const i of [0, 1, 3]) g.fillRect(-16 + i * 9, -16, 6, 18);}
    else if (k === 'bowl') {g.beginPath(); g.arc(0, 0, 18, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(200,98,46,.9)'; g.beginPath(); g.ellipse(0, 0, 18, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-6, -4); g.lineTo(10, -22); g.moveTo(0, -4); g.lineTo(16, -20); g.stroke();}
    else if (k === 'bird') {g.beginPath(); g.ellipse(0, 4, 16, 7, -.1, 0, 7); g.fill(); g.beginPath(); g.moveTo(-4, 2); g.lineTo(-20, -16); g.lineTo(8, 0); g.fill(); g.beginPath(); g.moveTo(10, 0); g.quadraticCurveTo(18, -12, 24, -10); g.stroke(); g.fillStyle = '#f2b84a'; g.beginPath(); g.moveTo(24, -12); g.lineTo(34, -9); g.lineTo(24, -7); g.fill();}
    g.restore();
  }

  function makePC(idx) {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const def = idx % games.length;
    const P = {idx, def, mode: 'idle', sel: def, cur: null};
    // 选游戏桌面（UI设计 · 玩具风）：天蓝桌面 + 飘着的云，奶油厚边卡片当游戏图标，选中的那张橙色描边、抬起来、图标轻轻跳
    function drawDesk(tt) {
      const c = UIC;
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#4fb3f2'); bg.addColorStop(.62, '#a9dcfb'); bg.addColorStop(1, '#e4f4ff'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.75)';                              // 云：三个圆拼一朵，慢慢往右飘
      for (let k = 0; k < 5; k++) {const cx = ((k * 173 + tt * (6 + k * 2)) % (W + 160)) - 80, cy = 70 + (k * 61) % 220, s = .7 + (k % 3) * .25;
        g.beginPath(); g.arc(cx, cy, 18 * s, 0, 7); g.arc(cx + 20 * s, cy - 8 * s, 22 * s, 0, 7); g.arc(cx + 42 * s, cy, 16 * s, 0, 7); g.rect(cx, cy, 42 * s, 16 * s); g.fill();}
      // 顶栏：左边「鹭岛电竞」胶囊 + 机号，右边一句提示
      toyCard(g, 16, 12, 214, 38, 19, {depth: 3, shadow: false});
      g.fillStyle = c.orange; g.beginPath(); g.arc(37, 31, 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `900 12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('▶', 38, 31);
      g.fillStyle = c.ink; g.font = `900 18px ${FONT}`; g.textAlign = 'left'; g.fillText('鹭岛电竞', 54, 32); g.textBaseline = 'alphabetic';
      toyPill(g, `${idx + 1} 号机`, 148, 18, {left: true, size: 13, h: 25, depth: 2});
      g.fillStyle = 'rgba(255,255,255,.95)'; g.font = `900 14px ${FONT}`; g.textAlign = 'right'; g.fillText('选一个游戏', W - 20, 37);
      // 四张游戏卡
      const tw = 288, th = 112, gx = (W - tw * 2 - 14) / 2, gy = 62;
      games.forEach((gm, i) => {
        const on = i === P.sel, t = TILE[i], x = gx + (i % 2) * (tw + 14), y = gy + Math.floor(i / 2) * (th + 14) - (on ? 3 : 0);
        toyCard(g, x, y, tw, th, 20, on ? {rim: c.orange2, rim2: '#f2b27e', lw: 3.5, depth: 6} : {depth: 4});
        // 彩色图标块（带厚度），选中时轻轻跳
        const bx = x + 16, by = y + 18 - (on ? Math.abs(Math.sin(tt * 4)) * 4 : 0), bs = 76;
        g.fillStyle = 'rgba(0,0,0,.18)'; rrect(g, bx, by + 5, bs, bs, 20); g.fill();
        const gr = g.createLinearGradient(bx, by, bx + bs, by + bs); gr.addColorStop(0, t.col[0]); gr.addColorStop(1, t.col[1]); g.fillStyle = gr; rrect(g, bx, by, bs, bs, 20); g.fill();
        g.fillStyle = 'rgba(255,255,255,.28)'; rrect(g, bx + 6, by + 5, bs - 12, 16, 8); g.fill();
        icon(g, t.icon, bx + bs / 2, by + bs / 2 + 2, 1.1);
        // 文字：名字、两行简介、最高分小标签
        g.textAlign = 'left'; g.fillStyle = c.ink; g.font = `900 19px ${FONT}`; g.fillText(gm.name, x + 106, y + 36);
        const sub = gm.sub.split(' · '); g.font = `700 12px ${FONT}`; g.fillStyle = c.dim; g.fillText(sub[0], x + 106, y + 56); if (sub[1]) g.fillText(sub[1], x + 106, y + 72);
        if (gm.best) toyPill(g, `最高 ${gm.best} ${gm.unit}`, x + 106, y + 81, {left: true, size: 12, h: 22, depth: 0, col: [c.tag, c.tag, c.tag], fg: c.ink, padX: 10});
        else toyPill(g, '还没玩过', x + 106, y + 81, {left: true, size: 12, h: 22, depth: 0, col: [c.chip, c.chip, c.chip], fg: c.dim, padX: 10});
        // 右上角数字键帽（选中的那张变橙色）
        if (on) toyPill(g, String(i + 1), x + tw - 38, y + 12, {left: true, size: 13, h: 24, padX: 8, depth: 2});
        else keycap(g, String(i + 1), x + tw - 38, y + 12, 13);
      });
      // 底栏：键帽提示
      toyCard(g, 22, H - 44, W - 44, 34, 17, {depth: 3, shadow: false});
      keyRow(g, [['方向键', '选游戏'], ['1–4', '直接开'], ['回车', '开始'], ['退格', '回桌面'], ['F', '离开电脑']], W / 2, H - 40, 12);
    }
    function launch(i) {P.cur = games[i]; P.mode = 'game'; used.add(P.cur.id); P.cur.start(); blip(980, .1, 'sine', .05);}
    function toDesk() {if (P.cur) {const was = P.cur.S.playing; P.cur.stop(); used.delete(P.cur.id); if (was) report(P.cur);} P.cur = null; P.mode = 'desk';}
    // 用 defineProperties 保留 getter（Object.assign 会把 get game / S / help 当场求值成死值）
    Object.defineProperties(P, Object.getOwnPropertyDescriptors({
      canvas: cv,
      get game() {return P.mode === 'game' && P.cur ? P.cur : null;},
      get S() {return P.mode === 'game' && P.cur && P.cur.id === 'racer' ? P.cur.S : DUMMY;},    // 给赛车引擎声用
      get help() {return P.mode === 'game' && P.cur ? P.cur.help + ' · <b>退格</b> 回桌面 · <b>F</b> 离开电脑' : '方向键 / 数字键选游戏 · <b>回车</b> 开始 · <b>F</b> 离开电脑';},
      label() {const gm = games[def]; return `${idx + 1} 号机 · 《${gm.name}》${gm.best ? ' · 最高 ' + gm.best + ' ' + gm.unit : ''} · 四个游戏可选`;},
      start() {P.mode = 'desk'; P.sel = def;},                 // 坐下：进桌面，默认选中这台的游戏
      stop() {const gm = P.cur; if (P.mode === 'game') toDesk(); P.mode = 'idle'; return gm;},   // 离开：中途的成绩也会记下
      key(code, down) {
        if (P.mode === 'game') {if (code === 'Backspace') {if (down) toDesk(); return true;} return P.cur.key(code, down);}
        if (P.mode !== 'desk' || !down) return P.mode === 'desk';
        const m = /^(?:Digit|Numpad)([1-4])$/.exec(code);
        if (m) {P.sel = +m[1] - 1; launch(P.sel); return true;}
        if (code === 'ArrowLeft' || code === 'KeyA') P.sel = P.sel % 2 ? P.sel - 1 : P.sel;
        else if (code === 'ArrowRight' || code === 'KeyD') P.sel = P.sel % 2 ? P.sel : P.sel + 1;
        else if (code === 'ArrowUp' || code === 'KeyW') P.sel = P.sel >= 2 ? P.sel - 2 : P.sel;
        else if (code === 'ArrowDown' || code === 'KeyS') P.sel = P.sel < 2 ? P.sel + 2 : P.sel;
        else if (code === 'Enter' || code === 'Space') {launch(P.sel); return true;}
        else return false;
        blip(660, .05, 'square', .03); return true;
      },
      frame(dt, tt) {
        if (P.mode === 'game') {P.cur.frame(dt, false); g.drawImage(P.cur.canvas, 0, 0); const id = P.cur.id, ov = !!P.cur.S.over; if (ov && !wasOver[id]) report(P.cur); wasOver[id] = ov;}
        else if (P.mode === 'desk') drawDesk(tt);
        else {const gm = games[def]; if (!used.has(gm.id)) gm.frame(dt, true); g.drawImage(gm.canvas, 0, 0);
          g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(W - 92, H - 30, 86, 24); g.fillStyle = '#fff'; g.font = `bold 13px ${FONT}`; g.textAlign = 'center'; g.fillText(`${idx + 1} 号机`, W - 49, H - 13);}
      },
    }));
    return P;
  }
  const pcs = Array.from({length: n}, (_, i) => makePC(i));
  return {pcs, games, get busy() {return used.size > 0;}, set onScore(f) {onScore = f;}, get onScore() {return onScore;}};
}
