// ---------- 万达三层的玩法和入座（生图建模 12-24）----------
// 挂载脚本在 mountMall 之后调 setupWanda(ctx, M)：
//   餐饮店的菜改成“坐到店里的桌边吃”（主题商场的现成菜单不走入座，这里另接）；
//   大玩家（抓娃娃、节奏鼓、投篮机、兑奖柜台）、大歌星（开房唱歌）、丙州煎蟹（自己动手煎蟹）
// 价钱和进账对齐现有同类玩法：不发现金；唱歌达标的奖金走现成的 play_result
import {MENUS, sharedUI} from './mall_act.js?v=1012';
import {mallTable} from './mall_tables.js?v=1012';
import {chair} from './meal_seats.js?v=1012';
import {STYLED, dineTables, chairsOf, backOf, layoutOf} from './mall_style_wd3.js?v=1012';

const FONT = '"Microsoft YaHei", sans-serif';

// 一张店里所有座位：桌位和椅子摆法跟样式画的同一套（mall_style_wd3.js 的 dineTables / chairsOf），位置对得上
function seatsFor(kind, hw, D) {
  return dineTables(hw, D, backOf(kind), kind).flatMap(t => chairsOf(t).map(([dx, dz]) => ({...chair(t.u + dx, t.v + dz, Math.atan2(-dx, t.long ? 0 : -dz), t.sit?.[0] ?? .45, t.sit?.[1] ?? .76, .5), cx: t.u, cz: t.v})));
}

// ================= 通用小面板 =================
function makePanel(ctx) {
  let cur = null;
  const hold = () => {};                    // 占住镜头接管口：人不走动
  const close = () => {if (!cur) return; const c = cur; cur = null; removeEventListener('keydown', c.key, true); c.el.remove(); if (ctx.cutscene === hold) ctx.cutscene = null; c.onClose?.();};
  function open(title, W, H, {draw, press, buttons = [], onClose}) {
    close(); sharedUI(ctx).close(); document.exitPointerLock?.();
    const el = document.createElement('div');
    el.style.cssText = `position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:90;width:min(${W + 36}px,96vw);padding:14px 18px;border:3px solid #a8271f;border-radius:16px;background:#fff5df;color:#4c3426;box-shadow:0 8px 24px rgba(0,0,0,.35);font:14px/1.6 ${FONT};text-align:center`;
    const h = document.createElement('div'); h.style.cssText = 'font-size:18px;font-weight:800;margin-bottom:6px'; h.textContent = title; el.appendChild(h);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.cssText = 'max-width:100%;border-radius:10px'; el.appendChild(cv);
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:8px'; el.appendChild(bar);
    const g = cv.getContext('2d');
    const me = {el, bar, t: 0, onClose, draw: dt => {me.t += dt; draw(g, me.t, dt);},
      key: e => {if (e.code === 'Escape') {e.preventDefault(); e.stopImmediatePropagation(); close(); return;} if (press && press(e.code, e.repeat)) {e.preventDefault(); e.stopImmediatePropagation();}}};
    me.set = list => {bar.textContent = ''; for (const [label, fn] of [...list, ['不玩了（Esc）', close]]) {const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
      b.style.cssText = `padding:8px 14px;border:0;border-radius:10px;background:#d8392f;color:#fff0d2;font:700 14px ${FONT};cursor:pointer`; b.onclick = () => {b.blur(); fn();}; bar.appendChild(b);}};
    me.set(buttons); document.body.appendChild(el); addEventListener('keydown', me.key, true); ctx.cutscene = hold; cur = me; draw(g, 0, 0); return me;
  }
  (ctx.onFrame = ctx.onFrame || []).push(dt => {cur?.draw(dt);});
  return {open, close, get cur() {return cur;}};
}

// ================= 主入口 =================
export function setupWanda(ctx, M) {
  if (M.wandaPlay) return M.wandaPlay;
  const say = (a, b = '') => ctx.toast && ctx.toast(a, b), ui = makePanel(ctx);
  const money = () => ctx.wallet?.money;
  const buy = it => {const g = ctx.game; if (!g || !g.consume) return true; const r = g.consume(it); if (!r.ok) say(r.msg || '买不了'); return r.ok;};
  const poor = p => {if (Number.isFinite(money()) && money() < p) {say('余额不足', '需要 ¥' + p); return true;} return false;};
  const store = (k, v) => {try {if (v === undefined) return +localStorage.getItem('xm.wd.' + k) || 0; localStorage.setItem('xm.wd.' + k, v);} catch (e) {} return v || 0;};
  let tickets = store('tickets');
  const addTickets = n => {tickets += n; store('tickets', tickets);};

  // ---------- 坐到桌边吃 ----------
  function dine(sp, it, info) {
    if (poor(it.p)) return;
    const id = it.id || ('wd_' + it.n), meal = {...it, kind: 'food', id, where: sp.shop.name}; delete meal.act;
    const pay = () => buy({n: it.n, p: it.p, st: it.st, kind: 'food', id, d: sp.shop.name + ' · ' + it.n, mins: 15, where: sp.shop.name});
    const table = mallTable(ctx, sp);
    if (ctx.tablePlay?.eat(meal, {seat: table?.seat, prepare: table?.prepare, pay, where: sp.shop.name})) sharedUI(ctx).close();
    else if (M.play?.serve) {sharedUI(ctx).close(); M.play.serve(info, it);}
  }

  // ---------- 大玩家：抓娃娃（¥10，抓到进背包；抓中机会不高于三分之一，同现成娃娃机） ----------
  const DOLLS = [['小白鹭', '#ffffff'], ['橘猫', '#f08a35'], ['小海龟', '#6fbf73'], ['沙茶面团子', '#e0a050'], ['鼓浪屿小熊', '#c8823a']];
  function claw() {
    if (poor(10) || !buy({n: '抓娃娃投币', p: 10, kind: 'fun', id: 'wd_claw_coin'})) return;
    addTickets(1);
    const spots = DOLLS.map((d, i) => ({d, x: 90 + i * 85 + Math.random() * 24 - 12})); let x = 60, dir = 1, st = 0, k = 0, got = null, grab = null;
    const p = ui.open('大玩家 · 抓娃娃（¥10 一次）', 520, 320, {press: (c, rep) => {if ((c === 'Space' || c === 'KeyF') && !rep) {drop(); return true;} return false;}, buttons: [['下爪（空格）', () => drop()]],
      draw: (g, t, dt) => {
        if (st === 0) {x += dir * 150 * dt; if (x > 470) dir = -1; if (x < 50) dir = 1;}
        else if (st < 4) {k += dt; if (st === 1 && k > .7) {st = 2; k = 0;} else if (st === 2 && k > .7) {st = 3; k = 0; finish();}}
        g.fillStyle = '#7a2448'; g.fillRect(0, 0, 520, 320); g.fillStyle = '#cfe6ee'; g.fillRect(20, 20, 480, 280);
        const y = st === 1 ? 60 + 160 * (k / .7) : st === 2 ? 220 - 160 * (k / .7) : 60;
        g.strokeStyle = '#8a929c'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 20); g.lineTo(x, y); g.stroke();
        g.strokeStyle = '#d8b26a'; g.lineWidth = 6; const o = st >= 2 ? 10 : 22; g.beginPath(); g.moveTo(x - o, y + 30); g.lineTo(x, y); g.lineTo(x + o, y + 30); g.stroke();
        for (const s of spots) {if (grab === s && st >= 2) continue; doll(g, s.x, 250, s.d[1]);}
        if (grab && st >= 2) doll(g, x, y + 36, grab.d[1]);
        g.fillStyle = '#4c3426'; g.font = `700 15px ${FONT}`; g.textAlign = 'center';
        g.fillText(st === 3 ? (got ? `抓到了「${got}」！进背包了` : '没抓到，爪子松了一下') + ' · 彩票 +1' : '爪子在走，对准了按空格', 260, 296);}});
    function drop() {if (st !== 0) return; st = 1; k = 0; const s = spots.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), err = Math.abs(s.x - x);
      if (err < 26 && Math.random() < .33) grab = s;}
    function finish() {if (grab) {got = grab.d[0]; buy({n: '娃娃·' + got, p: 0, kind: 'bag', id: 'wd_doll_' + got, d: '大玩家抓到的'}); ctx.emit?.('claw_result', {win: true, name: got, where: '湖里万达'});}
      p.set([['再来一次 ¥10', claw]]);}
  }
  function doll(g, x, y, c) {g.fillStyle = c; g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (const [dx, dy, r] of [[-12, -22, 7], [12, -22, 7], [0, -10, 17], [0, 14, 20]]) {g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); g.stroke();}
    g.fillStyle = '#2a2b2f'; for (const e of [-6, 6]) {g.beginPath(); g.arc(x + e, y - 12, 2.2, 0, 7); g.fill();}}

  // ---------- 大玩家：节奏鼓（¥5，12 拍，打中几拍给几张彩票） ----------
  function drum() {
    if (poor(5) || !buy({n: '节奏鼓投币', p: 5, kind: 'fun', id: 'wd_drum_coin'})) return;
    const BEAT = .72, N = 12, LEAD = 2.2, hit = new Set(); let T0 = 0, now = 0, flash = 0, done = false, last = '';
    const p = ui.open('大玩家 · 节奏鼓（¥5 一局）', 520, 240, {press: (c, rep) => {if ((c === 'Space' || c === 'KeyJ') && !rep) {tap(); return true;} return false;}, buttons: [['敲鼓（空格）', () => tap()]],
      draw: (g, t) => {now = t - T0;
        g.fillStyle = '#2a1a3a'; g.fillRect(0, 0, 520, 240);
        g.strokeStyle = '#ffc84f'; g.lineWidth = 5; g.beginPath(); g.arc(90, 110, 34, 0, 7); g.stroke();
        for (let i = 0; i < N; i++) {const x = 90 + (LEAD + i * BEAT - now) * 170; if (x < 40 || x > 540 || hit.has(i)) continue; g.fillStyle = i % 2 ? '#f08a35' : '#d8392f'; g.beginPath(); g.arc(x, 110, 24, 0, 7); g.fill(); g.strokeStyle = '#fff0d2'; g.lineWidth = 3; g.stroke();}
        if (flash > 0) {flash -= .05; g.fillStyle = `rgba(255,224,150,${Math.max(0, flash) * .6})`; g.beginPath(); g.arc(90, 110, 48, 0, 7); g.fill();}
        g.fillStyle = '#fff0d2'; g.font = `700 16px ${FONT}`; g.textAlign = 'center';
        g.fillText(done ? `打中 ${hit.size} / ${N} 拍，得 ${hit.size} 张彩票（现有 ${tickets} 张）` : `鼓点走到黄圈里再敲 · 已中 ${hit.size} ${last}`, 260, 210);
        if (!done && now > LEAD + (N - 1) * BEAT + .6) {done = true; addTickets(hit.size); p.set([['再来一局 ¥5', drum]]);}}});
    function tap() {if (done) return; flash = 1; const i = Math.round((now - LEAD) / BEAT), err = Math.abs(now - LEAD - i * BEAT); if (i >= 0 && i < N && err < .2 && !hit.has(i)) {hit.add(i); last = '· 漂亮！';} else last = '· 差一点';}
  }

  // ---------- 大玩家：兑奖柜台（彩票换小东西，进背包） ----------
  const PRIZES = [['凤凰花钥匙扣', 15], ['白鹭小公仔', 40], ['大抱熊', 120]];
  function prize() {
    const p = ui.open('大玩家 · 兑奖柜台', 460, 220, {press: () => false,
      draw: g => {g.fillStyle = '#f7e6c8'; g.fillRect(0, 0, 460, 220); g.textAlign = 'center'; g.fillStyle = '#96241f'; g.font = `800 22px ${FONT}`; g.fillText(`你有 ${tickets} 张彩票`, 230, 42);
        g.font = `700 16px ${FONT}`; g.fillStyle = '#4c3426'; for (const [i, [n, c]] of PRIZES.entries()) g.fillText(`${n} —— ${c} 张`, 230, 90 + i * 34);
        g.font = `12px ${FONT}`; g.fillText('节奏鼓打中几拍给几张，抓娃娃每次给 1 张', 230, 204);}});
    const btns = () => PRIZES.map(([n, c]) => [`换${n}`, () => {if (tickets < c) {say('彩票不够', `还差 ${c - tickets} 张`); return;} if (!buy({n, p: 0, kind: 'bag', id: 'wd_prize_' + n, d: '大玩家兑奖'})) return; addTickets(-c); say(`换到「${n}」`, '放进背包了');}]);
    p.set(btns());
  }

  // ---------- 大歌星：开房唱歌（房费 ¥68 唱三首；打拍子计分，奖金走现成的 play_result） ----------
  let songsLeft = 0, player = null, media = null, judge = null, playing = null;
  async function ktv() {
    if (!ctx.miniGames) {say('包厢设备还没准备好'); return;}
    if (!songsLeft) {if (poor(68) || !buy({n: '大歌星包厢（三首）', p: 68, kind: 'fun', id: 'wd_ktv_room'})) return; songsLeft = 3;}
    if (!media) {media = await import('./media.js?v=1012'); player = media.makePlayer(ctx.THREE, {near: 1e6, far: 2e6, idleText: 'KTV'});}
    const songs = media.MEDIA.songs; let sg = null, lyric = '', next = '';
    const stop = () => {judge?.close(); judge = null; if (sg) player.stop(true); sg = null; playing = null;};
    const p = ui.open('大歌星 · 包厢 8 号', 520, 290, {press: () => false, onClose: stop,
      draw: (g, t) => {const gr = g.createLinearGradient(0, 0, 520, 290); gr.addColorStop(0, '#3a0f4a'); gr.addColorStop(1, '#0b1a3a'); g.fillStyle = gr; g.fillRect(0, 0, 520, 290);
        for (let i = 0; i < 12; i++) {g.fillStyle = `hsla(${(i * 47 + t * 40) % 360},80%,65%,.16)`; g.beginPath(); g.arc((i * 73 + t * 20 * (i % 3 + 1)) % 560 - 20, 30 + (i * 53) % 230, 16 + (i % 4) * 6, 0, 7); g.fill();}
        g.textAlign = 'center'; g.fillStyle = '#ffe9a8';
        if (!sg) {g.font = `800 24px ${FONT}`; g.fillText(`点一首歌（还能唱 ${songsLeft} 首）`, 260, 120); g.font = `14px ${FONT}`; g.fillText('跟着亮点按 J 打拍子，24 拍后可以结算', 260, 160); return;}
        g.font = `800 22px ${FONT}`; g.fillText('《' + sg.title + '》', 260, 46);
        const L = sg.lyrics || [], now = player.time || 0; let i = -1; for (let k = 0; k < L.length; k++) if (now >= L[k][0]) i = k;
        g.font = `800 26px ${FONT}`; g.fillStyle = '#fff'; g.fillText(i >= 0 ? L[i][1] : '♪ 前奏 ♪', 260, 140, 500); g.font = `18px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.55)'; g.fillText(L[i + 1]?.[1] || '', 260, 185, 500);
        if (sg.credit || sg.by) {g.font = `11px ${FONT}`; g.fillText(sg.credit || sg.by, 260, 276, 500);}}});
    const list = () => p.set(songs.slice(0, 4).map(s => [s.title, () => sing(s)]));
    function sing(s) {
      if (!songsLeft || sg) return; songsLeft--; sg = s; playing = s; p.set([]);
      player.play(s, () => judge?.finish());
      judge = ctx.miniGames.ktvStart(s, () => player.time, score => {ctx.emit?.('play_result', {id: 'ktv', score}); judge = null; player.stop(true); sg = null;
        if (songsLeft) list(); else p.set([['续房 ¥68', ktv]]);});
    }
    list();
  }

  // ---------- 丙州煎蟹：挑蟹 → 下锅 → 看火翻面 → 装盘上桌 ----------
  const CRABS = [['三两公蟹', 58, 24], ['半斤红蟳', 88, 30], ['八两大青蟹', 128, 36]];
  function crab(sp, info) {
    let step = 0, pick = null, order = [], heat = 0, side = 0, scores = [], msg = '挑一只蟹';
    const p = ui.open('丙州煎蟹 · 自己动手', 520, 300, {press: (c, rep) => {if (c === 'Space' && !rep && step === 2) {flip(); return true;} return false;},
      draw: (g, t, dt) => {
        if (step === 2) {heat = Math.min(1.25, heat + dt * (.17 + pick[1] * -.0004 + .02)); if (heat >= 1.2) flip();}
        g.fillStyle = '#f7e6c8'; g.fillRect(0, 0, 520, 300);
        g.fillStyle = '#3a3330'; g.beginPath(); g.ellipse(260, 150, 150, 92, 0, 0, 7); g.fill(); g.fillStyle = '#5a504a'; g.beginPath(); g.ellipse(260, 146, 132, 78, 0, 0, 7); g.fill();
        if (order.includes('油')) {g.fillStyle = 'rgba(255,200,80,.45)'; g.beginPath(); g.ellipse(260, 148, 104, 58, 0, 0, 7); g.fill();}
        if (order.includes('姜')) {g.fillStyle = '#e8c870'; for (let i = 0; i < 9; i++) g.fillRect(180 + (i * 47) % 160, 112 + (i * 29) % 70, 18, 7);}
        if (step >= 2) {const q = Math.min(1, heat), col = step === 3 ? '#d9602a' : `rgb(${Math.round(110 + 110 * q)},${Math.round(130 - 40 * q)},${Math.round(110 - 70 * q)})`; crabShape(g, 260, 146, 30 + pick[2] * .5, col, side);}
        g.textAlign = 'center'; g.fillStyle = '#4c3426'; g.font = `800 17px ${FONT}`; g.fillText(msg, 260, 30);
        if (step === 2) {g.fillStyle = '#fff'; g.fillRect(90, 260, 340, 18); g.fillStyle = '#7ac06a'; g.fillRect(90 + 340 * .66, 260, 340 * .2, 18); g.fillStyle = '#d8392f'; g.fillRect(90 + 340 * Math.min(1, heat) - 3, 254, 6, 30);
          g.fillStyle = '#4c3426'; g.font = `12px ${FONT}`; g.fillText(`火候走到绿区按空格翻面（第 ${side + 1} 面）`, 260, 296);}}});
    function crabShape(g, x, y, r, col, s) {g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 7; for (const e of [-1, 1]) {for (let i = 0; i < 4; i++) {g.beginPath(); g.moveTo(x + e * r * .8, y - 14 + i * 11); g.lineTo(x + e * (r + 30), y - 26 + i * 20); g.stroke();}
        g.beginPath(); g.moveTo(x + e * r * .6, y - r * .5); g.lineTo(x + e * (r + 14), y - r - 12); g.stroke(); g.beginPath(); g.arc(x + e * (r + 18), y - r - 18, 12, 0, 7); g.fill();}
      g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, 7); g.fill(); g.fillStyle = s ? 'rgba(255,240,200,.35)' : 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y + 4, r * .62, r * .36, 0, 0, 7); g.fill();}
    function choose(c) {if (poor(c[1])) return; pick = c; step = 1; msg = '下锅：先放油，再下姜片'; p.set([['放油', () => add('油')], ['下姜片', () => add('姜')]]);}
    function add(what) {if (what === '姜' && !order.includes('油')) {msg = '锅还是干的，先放油'; return;} if (!order.includes(what)) order.push(what); if (order.length === 2) {step = 2; heat = 0; msg = '蟹下锅了，看火'; p.set([['翻面（空格）', flip]]);}}
    function flip() {if (step !== 2) return; const h = heat, s = h >= .66 && h <= .86 ? 50 : Math.max(5, 45 - Math.round(Math.abs(h - .76) * 90)); scores.push(s); msg = h < .66 ? '翻早了，还没熟透' : h > .86 ? '翻晚了，有点焦' : '火候正好！';
      if (scores.length < 2) {side = 1; heat = 0; return;} plate();}
    function plate() {step = 3; const score = scores[0] + scores[1], best = Math.max(score, store('crab')); store('crab', best); msg = `装盘！火候 ${score} 分 · 最好 ${best} 分`;
      p.set([[`付款 ¥${pick[1]} 坐下吃`, () => {const it = {n: '自己煎的' + pick[0], p: pick[1], st: pick[2] + (score >= 90 ? 4 : 0), dish: 'meal', m: {t: 'dish', k: 0, c: '#d9602a', top: '#e8c870'}, id: 'pj_wd_crab'}; ui.close(); dine(sp, it, info);}]]);}
    p.set(CRABS.map(c => [`${c[0]} ¥${c[1]}`, () => choose(c)]));
  }

  // ---------- 接到各店的菜单上 ----------
  const hooked = new Set();
  for (const [o, sp] of M.spotBy || []) {
    const menu = MENUS[sp.menu]; if (!menu || hooked.has(sp)) continue; hooked.add(sp);
    const F = sp.F, w = {mx: F.ox, mz: F.oz, tx: F.tx, tz: F.tz, nx: -F.nx, nz: -F.nz}, hw = sp.u1, D = sp.v1 - .14, f = w.nz * w.tx - w.nx * w.tz > 0 ? 1 : -1;
    const info = {name: o.name, cat: o.cat, key: o.lk, y: sp.y, fit: {w, hw, D: sp.v1}, goods: o.goods, get room() {return o.fit && o.fit.room;}};
    const act = (n, p, sub, m, fn) => ({n, p, d: sub, m, act: () => {sharedUI(ctx).close(); fn();}});
    if (sp.shop.kind === 'dine' || sp.shop.kind === 'cake' || sp.shop.kind === 'drink') {
      // 座位：样式画的桌子在哪，这里就登记在哪
      const at = (x, z, y = 0) => {const lx = w.mx + f * x * w.nz - z * w.nx, lz = w.mz - f * x * w.nx - z * w.nz, [X, Z] = M.toW(lx, lz); return [X, M.Y0 + sp.y + y, Z];};
      const st = STYLED[o.name]?.t || (sp.shop.kind === 'dine' ? 'wddine' : 'wdsweet'), kind = st === 'wddine' ? 'wddine:' + layoutOf(STYLED[o.name]?.v || 'snack') : st;
      (ctx.retailDining ??= {})[sp.shop.id] = {at, hw, D, seats: seatsFor(kind, hw, D)};
      menu.items = menu.items.map(it => it.kind === 'food' ? {...it, d: '入座享用', act: () => dine(sp, it, info)} : it);
    }
    // 电玩城和 KTV 的业态没有现成玩法，去掉按业态硬配的“动手”项，换上自己的
    if (/大玩家|开心电玩城|大歌星|星声/.test(o.name)) {menu.items = menu.items.filter(it => it.m?.t !== 'play'); const k = /大歌星|星声/.test(o.name); menu.title = k ? 'KTV · 开房' : '电玩城'; sp.icon = k ? '🎤' : '🎮'; sp.prompt = k ? '开房唱歌' : '玩一会儿';}
    // 摄影、积木桌、小电器、宠物店：业态归在“生活”里，现成的做蜡烛之类对不上，去掉
    if (/影像馆|积木桌|小电器|宠物屋/.test(o.name)) {menu.items = menu.items.filter(it => it.m?.t !== 'play'); menu.title = o.type; sp.icon = /影像/.test(o.name) ? '📷' : /积木/.test(o.name) ? '🧱' : /宠物/.test(o.name) ? '🐾' : '🔌';}
    if (/大玩家|开心电玩城/.test(o.name)) menu.items = [act('抓娃娃', 10, '¥10 一次', {t: 'toy', k: 0, c: '#f08ab0'}, claw), act('节奏鼓', 5, '¥5 一局', {t: 'play', g: '🥁', c: '#d8392f'}, drum),
      act('投篮机', 5, '¥5 一局', {t: 'play', g: '🏀', c: '#f08a35'}, () => {if (poor(5) || !buy({n: '投篮机投币', p: 5, kind: 'fun', id: 'wd_hoop_coin'})) return; M.play?.start('hoop', info);}), act('兑奖柜台', 0, '彩票换礼物', {t: 'play', g: '🎁', c: '#e2a84c'}, prize), ...menu.items];
    else if (/大歌星|星声/.test(o.name)) menu.items = [act('开房唱歌', 68, '¥68 唱三首', {t: 'play', g: '🎤', c: '#8a3ab0'}, ktv), ...menu.items];
    else if (/丙州煎蟹|海味煎蟹/.test(o.name)) menu.items = [act('自己动手煎蟹', 58, '挑蟹 · 看火 · 上桌', {t: 'play', g: '🦀', c: '#d9602a'}, () => crab(sp, info)), ...menu.items.filter(it => it.m?.t !== 'play')];
  }
  return M.wandaPlay = {claw, drum, prize, ktv, crab, dine, ui, hooked: hooked.size, get tickets() {return tickets;}};
}
