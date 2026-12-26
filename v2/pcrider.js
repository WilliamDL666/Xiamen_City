// 电竞房电脑小游戏：「沙茶面快送」——俯视角骑电动车躲车（原创，玩法设计）
// 中山路骑楼街上送外卖：← → 换车道，↑ 加速，↓ 减速；躲开出租车、私家车、BRT 公交，沿路捡起沙茶面订单。
// 一局 90 秒，3 个餐盒（撞一次少一个，撞完提前结束）。得分 = 骑的米数 + 每碗 30 分。
import {FONT, bestStore, pill, bigText, resultCard, blip, rng} from './pccommon.js?v=1012';

export function makeRider(W = 640, H = 360) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), store = bestStore('rider');
  const ROAD = 270, RX = (W - ROAD) / 2, LW = ROAD / 3, PX = 16;   // PX：每米多少像素
  const laneX = l => RX + LW * (l + .5), PY = H - 70;
  const VMIN = 4, VMAX = 15;
  const S = {mode:1,playing: false, over: false, t: 90, dist: 0, v: 8, lane: 1, x: laneX(1), hearts: 3, inv: 0, bowls: 0, score: 0, best: store.get(), isNew: false, msg: '', msgT: 0};
  let obs = [], r = rng(5), spawnD = 0, scroll = 0, keys = {};
  const CARS = [
    {k: 'taxi', w: 30, h: 54, col: '#f5b02e', vo: [3, 6]},
    {k: 'car', w: 30, h: 52, col: '#e2503c', vo: [3, 7]},
    {k: 'car', w: 30, h: 52, col: '#4d7fd8', vo: [3, 7]},
    {k: 'bus', w: 36, h: 110, col: '#2fa36b', vo: [2, 4]},
    {k: 'trike', w: 24, h: 38, col: '#9a7bd0', vo: [1, 3]}];
  function start() {r = rng(Math.floor(performance.now()) % 9973 + 1); Object.assign(S, {playing: true, over: false, t: 90, dist: 0, v: 8, lane: 1, x: laneX(1), hearts: 3, inv: 0, bowls: 0, score: 0, isNew: false, msg: '出发送餐！', msgT: 1.4}); obs = []; spawnD = 20;}
  function finish(quit) {S.playing = false; S.over = !quit; S.score = Math.round(S.dist) + S.bowls * 30; S.isNew = S.score > 0 && store.put(S.score); S.best = store.get(); if (!quit) S.msg = S.hearts <= 0 ? '餐全洒了…' : '时间到';}
  function key(code, down) {
    const k = {ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Enter: 'go'}[code]; if (!k) return false;
    if (down && !keys[k]) {if (k === 'l' && S.lane > 0) S.lane--; if (k === 'r' && S.lane < 2) S.lane++; if (k === 'go' && !S.playing) start();}
    keys[k] = down; return true;
  }
  // 往前方（屏幕上方）放车和订单；离得太近的车道不重叠
  function spawn() {
    const lane = Math.floor(r() * 3), y = -130;
    if (obs.some(o => o.lane === lane && o.y < 40)) return;
    if (r() < .28) obs.push({k: 'bowl', lane, y, w: 24, h: 24, vo: 0});
    else {const c = CARS[Math.floor(r() * CARS.length)]; obs.push(Object.assign({}, c, {lane, y, vo: c.vo[0] + r() * (c.vo[1] - c.vo[0])}));}   // 车型在前、算好的速度在后（车型里的 vo 是区间）
  }
  function aiSteer() {     // 屏保：看前面有车就换道，看见订单就去捡
    const ahead = l => obs.filter(o => o.lane === l && o.y < PY && o.y > PY - 220);
    const bad = l => ahead(l).some(o => o.k !== 'bowl'), good = l => ahead(l).some(o => o.k === 'bowl');
    if (bad(S.lane)) {const c = [S.lane - 1, S.lane + 1].filter(l => l >= 0 && l < 3 && !bad(l)); if (c.length) S.lane = c[0];}
    else for (const l of [S.lane - 1, S.lane + 1]) if (l >= 0 && l < 3 && good(l) && !bad(l)) {S.lane = l; break;}
  }
  function update(dt, auto) {
    if (!S.playing && !auto) return;
    if (auto) aiSteer();
    const acc = auto ? 1 : keys.u ? 1 : keys.d ? -1.6 : -.15;
    S.v = Math.max(VMIN, Math.min(VMAX, S.v + acc * 4 * dt));
    S.x += (laneX(S.lane) - S.x) * Math.min(1, dt * 12);
    S.dist += S.v * dt; scroll = (scroll + S.v * PX * dt) % 80;
    spawnD -= S.v * dt; if (spawnD <= 0) {spawn(); spawnD = (10 + r() * 14 - Math.min(6, S.dist / 400))*[1.45,1,.78][S.mode];}
    for (const o of obs) o.y += (S.v - o.vo) * PX * dt;
    obs = obs.filter(o => o.y < H + 140 && o.y > -400);
    if (S.inv > 0) S.inv -= dt;
    // 碰撞：电动车 18×34
    for (const o of obs) {
      if (o.gone) continue;
      const ox = laneX(o.lane), hit = Math.abs(ox - S.x) < (o.w + 18) / 2 - 4 && Math.abs((o.y + o.h / 2) - PY) < (o.h + 34) / 2 - 4;
      if (!hit) continue;
      if (o.k === 'bowl') {o.gone = true; S.bowls++; if (!auto) {S.msg = '+1 碗沙茶面'; S.msgT = .8; blip(1200, .1, 'sine', .06);}}
      else if (S.inv <= 0) {S.inv = 1.6; S.v = VMIN; if (!auto) {S.hearts--; S.msg = '撞车了！餐盒 −1'; S.msgT = 1; blip(140, .3, 'sawtooth', .07); if (S.hearts <= 0) finish(false);}}
    }
    obs = obs.filter(o => !o.gone);
    if (S.playing && !auto) {S.t -= dt; if (S.t <= 0) {S.t = 0; finish(false);}}
    if (S.msgT > 0) S.msgT -= dt;
    if (auto && S.dist > 3000) {S.dist = 0; S.bowls = 0;}
  }
  // ---- 画面：中山路骑楼街（俯视）----
  function draw(tt, auto) {
    g.fillStyle = '#e9dcc4'; g.fillRect(0, 0, W, H);
    // 两边骑楼：一格格彩色屋顶 + 骑楼廊下
    for (const side of [0, 1]) {
      const x0 = side ? RX + ROAD + 26 : 0, w = side ? W - x0 : RX - 26;
      for (let y = -80 + scroll; y < H + 80; y += 80) {const c = ['#e9a26b', '#d97f6a', '#f2c46e', '#b9c98a', '#e8b7a4'][Math.abs(Math.floor((y - scroll) / 80 + (side ? 3 : 0) + Math.floor(S.dist / 6.4))) % 5];
        g.fillStyle = c; g.fillRect(x0, y, w, 76); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x0, y + 66, w, 10);}
      g.fillStyle = '#cdbb9c'; g.fillRect(side ? RX + ROAD : RX - 26, 0, 26, H);                       // 骑楼廊下人行道
      for (let y = -40 + scroll % 40; y < H; y += 40) {g.fillStyle = '#b8a584'; g.fillRect(side ? RX + ROAD + 4 : RX - 22, y, 18, 4);}
    }
    // 路面、车道线
    g.fillStyle = '#5d6168'; g.fillRect(RX, 0, ROAD, H);
    g.fillStyle = '#f2f2ee'; for (let l = 1; l < 3; l++) for (let y = -40 + scroll % 40; y < H; y += 40) g.fillRect(RX + LW * l - 2, y, 4, 22);
    g.fillStyle = '#f2c94c'; g.fillRect(RX + 2, 0, 3, H); g.fillRect(RX + ROAD - 5, 0, 3, H);
    // 车和订单
    for (const o of obs) {
      const x = laneX(o.lane);
      if (o.k === 'bowl') {g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, o.y + 15, 14, 5, 0, 0, 7); g.fill();
        g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(x, o.y + 8, 12, 0, Math.PI); g.fill(); g.fillStyle = '#c8622e'; g.beginPath(); g.ellipse(x, o.y + 8, 12, 5, 0, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = `bold 10px ${FONT}`; g.textAlign = 'center'; g.fillText('沙茶面', x, o.y - 8); continue;}
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - o.w / 2 + 3, o.y + 4, o.w, o.h);
      g.fillStyle = o.col; g.beginPath(); g.roundRect ? g.roundRect(x - o.w / 2, o.y, o.w, o.h, 7) : g.rect(x - o.w / 2, o.y, o.w, o.h); g.fill();
      g.fillStyle = 'rgba(30,45,60,.75)'; g.fillRect(x - o.w / 2 + 4, o.y + o.h - 18, o.w - 8, 10); g.fillRect(x - o.w / 2 + 4, o.y + 8, o.w - 8, 8);
      if (o.k === 'taxi') {g.fillStyle = '#fff'; g.font = `bold 9px ${FONT}`; g.textAlign = 'center'; g.fillText('的士', x, o.y + o.h / 2 + 3);}
      if (o.k === 'bus') {g.fillStyle = '#fff'; g.font = `bold 11px ${FONT}`; g.textAlign = 'center'; g.save(); g.translate(x, o.y + o.h / 2); g.rotate(-Math.PI / 2); g.fillText('BRT 快速公交', 0, 4); g.restore();}
    }
    // 预警只看当前车道前方正在接近的车。
    const risk=obs.find(o=>o.k!=='bowl'&&o.lane===S.lane&&o.vo<S.v&&o.y+o.h<PY&&PY-o.y-o.h<(S.v-o.vo)*PX*(S.mode===0?1.3:.72));
    if(risk && S.mode!==2 && !auto){
      const x=laneX(S.lane),y=risk.y+risk.h;
      const hazard=g.createLinearGradient(x,y,x,PY);hazard.addColorStop(0,'#ff6745cd');hazard.addColorStop(1,'#ff674500');g.fillStyle=hazard;g.fillRect(x-24,y,48,PY-y);
      g.fillStyle='#fff1c0';g.textAlign='center';g.font='bold 16px sans-serif';g.fillText('!',x,y+17);
    }
    // 自己：外卖电动车（橙色餐箱）
    if (!(S.inv > 0 && Math.floor(tt * 12) % 2)) {
      const x = S.x, y = PY;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 2, y + 34, 12, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#2b2a33'; g.fillRect(x - 3, y - 2, 6, 38);
      g.fillStyle = S.medal?'#138d94':'#f28a2e'; g.beginPath(); g.roundRect ? g.roundRect(x - 13, y + 12, 26, 22, 5) : g.rect(x - 13, y + 12, 26, 22); g.fill();
      g.fillStyle = '#fff'; g.font = `bold 9px ${FONT}`; g.textAlign = 'center'; g.fillText('外卖', x, y + 27);
      g.fillStyle='#362f37';g.fillRect(x-15,y-5,30,4);g.fillStyle='#ffe3b1';g.fillRect(x-13,y-4,5,5);g.fillRect(x+8,y-4,5,5);
      g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(x, y + 2, 9, 0, 7); g.fill();
      g.fillStyle='#feffcb';g.fillRect(x-2,y-7,4,17);g.fillStyle='#39556a';g.fillRect(x-7,y-6,14,4);
    }
    if (auto) {bigText(g, '沙茶面快送', W / 2, 64, 34, '#fff', '#c8622e'); g.font = `15px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; if (Math.floor(tt * 2) % 2) g.fillText('选这台电脑 · 回车开始', W / 2, 94); g.fillText('最高 ' + S.best + ' 分', W / 2, 118); return;}
    pill(g, 10, 10, 120, `⏱ ${S.t.toFixed(1)} 秒`, S.t < 10 ? '#ff8080' : '#fff');
    pill(g, 10, 42, 120, `${Math.round(S.dist)} 米`); pill(g, 10, 74, 120, `沙茶面 ${S.bowls} 碗`, '#ffd36a');
    pill(g, W - 130, 10, 120, `餐盒 ${'●'.repeat(Math.max(0, S.hearts))}${'○'.repeat(3 - Math.max(0, S.hearts))}`, '#ffb3a8');
    pill(g, W - 130, 42, 120, `${Math.round(S.v * 3.6)} km/h`);
    if (S.msgT > 0 && S.msg && !S.over) bigText(g, S.msg, W / 2, H * .38, 26);
    if (S.over) resultCard(g, W, H, {title: '沙茶面快送 · ' + (S.hearts <= 0 ? '餐全洒了' : '收工'), score: S.score, best: S.best, isNew: S.isNew, lines: [`骑了 ${Math.round(S.dist)} 米 · 送了 ${S.bowls} 碗沙茶面`]});
    else if (!S.playing) {bigText(g, '沙茶面快送', W / 2, H * .4, 32); g.font = `15px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText('回车开始', W / 2, H * .4 + 30);}
  }
  let T = 0;
  return {
    id: 'rider', name: '沙茶面快送', sub: '骑电动车穿过中山路 · 躲车捡订单', unit: '分', canvas: cv, S, key, get best() {return S.best;},
    get obs() {return obs;}, laneX,   // 调试 / 测试用（只读）
    help: '<b>← →</b> 换车道 · <b>↑</b> 加速 · <b>↓</b> 减速 · <b>回车</b> 再来一局',
    frame(dt, auto) {T += dt; dt = Math.min(dt, .05); update(dt, auto && !S.playing); draw(T, auto && !S.playing);},
    setMode(mode,medal) {S.mode=mode;S.medal=medal;S.best=store.select(mode);},
    start, stop() {if (S.playing) finish(true); keys = {};},
  };
}
