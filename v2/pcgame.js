// 电竞房电脑里的小游戏：「环岛路狂飙」——伪 3D 公路赛车（原创）。
// 傍晚的环岛路：左边是海，右边是椰子树和路灯；超车、氮气加速，90 秒跑得越远分越高。
// ← → / A D 转向，↑ / W 油门，↓ / S 刹车，空格 氮气（3 罐）。没人玩的时候自己开（屏保画面）。
// 修过的老 bug（玩法设计）：① 距离按表盘车速算（满速 160 km/h ≈ 44 米/秒，原来按「每段 5 米」算成了约 300 米/秒）；② 中途离开电脑也记成绩
// 最高分改存 xm.pc.racer.best（旧的 xm_racer_best 是按错误距离算的，大了约 7 倍，不再沿用）
import {bestStore, resultCard} from './pccommon.js?v=1012';
export function makeRacer(W = 640, H = 360) {
  const store = bestStore('racer');
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const SEG = 200, RW = 2000, CAMH = 1000, DRAW = 140, LANES = 3, FOV = 100, CD = 1 / Math.tan(FOV / 2 * Math.PI / 180);
  const MAXV = SEG * 60, ACC = MAXV / 5, BRK = -MAXV, DEC = -MAXV / 5, OFFDEC = -MAXV / 2, OFFMAX = MAXV / 4, CENT = .3;
  // ---- 赛道：一段段弯道、坡 ----
  const segs = [];
  const ease = (a, b, t) => a + (b - a) * ((-Math.cos(t * Math.PI) / 2) + .5);
  const lastY = () => segs.length ? segs[segs.length - 1].p2.y : 0;
  function add(enter, hold, leave, curve, hill) {
    const y0 = lastY(), y1 = y0 + hill * SEG, n = enter + hold + leave;
    for (let i = 0; i < n; i++) {
      const c = i < enter ? ease(0, curve, i / enter) : i < enter + hold ? curve : ease(curve, 0, (i - enter - hold) / leave);
      const k = segs.length;
      segs.push({i: k, p1: {x: 0, y: lastY(), z: k * SEG}, p2: {x: 0, y: ease(y0, y1, (i + 1) / n), z: (k + 1) * SEG}, curve: c, spr: [], cars: [], dark: Math.floor(k / 3) % 2});
    }
  }
  let rs = 7; const rn = () => (rs = (rs * 16807) % 2147483647) / 2147483647;
  add(30, 30, 30, 0, 0);
  for (let k = 0; k < 18; k++) {const c = [0, 2, -2, 4, -3, 6, -5, 3][k % 8], h = [0, 20, -20, 40, -30, 0, 60, -50][(k * 3) % 8]; add(40 + (k % 3) * 20, 40 + (k % 4) * 25, 40, c, h);}
  add(60, 60, 60, 0, -lastY() / SEG);
  const N = segs.length, LEN = N * SEG;
  // 路边：右手椰子树、路灯；左手海边护栏的柱子
  for (let i = 10; i < N; i += 4) {segs[i].spr.push({o: 1.4 + rn() * .5, k: 'palm'}); if (i % 12 === 0) segs[i].spr.push({o: 1.15, k: 'lamp'});}
  for (let i = 6; i < N; i += 6) segs[i].spr.push({o: -1.15, k: 'post'});
  for (let i = 40; i < N; i += 160) segs[i].spr.push({o: 1.9, k: 'sign'});
  // ---- 车 ----
  const COLS = ['#f2786b', '#f6c94a', '#6fb6ec', '#a98be0', '#4fc3a1', '#f28a2e', '#f4f2ea'];
  let cars = [];
  function resetCars() {cars = []; for (const s of segs) s.cars = []; for (let k = 0; k < [22,34,49][S.mode]; k++) {const z = (300 + rn() * (N - 320)) * SEG, c = {off: [-.66, 0, .66][k % 3] + (rn() - .5) * .1, z, v: MAXV * (.25 + rn() * .3), col: COLS[k % COLS.length]}; cars.push(c); segAt(z).cars.push(c);}}
  const segAt = z => segs[Math.floor(z / SEG) % N];
  // ---- 状态 ----
  const S = {mode:1,pos: 0, x: 0, v: 0, t: 90, dist: 0, nitro: 3, boost: 0, crash: 0, playing: false, over: false, best: store.get(), isNew: false, msg: '', msgT: 0};
  function start() {Object.assign(S, {pos: 0, x: 0, v: 0, t: 90, dist: 0, nitro: 3, boost: 0, crash: 0, playing: true, over: false, isNew: false, msg: '出发！', msgT: 1.5}); resetCars();}
  // 一局结束（时间到，或者中途离开电脑 / 回桌面）：记成绩
  function finish(quit) {S.playing = false; S.over = !quit; const sc = Math.round(S.dist); S.isNew = sc > 0 && store.put(sc); S.best = store.get(); S.msg = quit ? '' : (S.isNew ? '新纪录！' : '时间到'); S.msgT = quit ? 0 : 1.2; return sc;}
  resetCars();
  const keys = {};
  function key(code, down) {
    const k = {ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'n', Enter: 'go'}[code];
    if (!k) return false;
    if (down && k === 'n' && S.playing && S.nitro > 0 && S.boost <= 0) {S.nitro--; S.boost = 2.2; S.msg = '氮气！'; S.msgT = 1;}
    if (down && k === 'go' && !S.playing) start();
    keys[k] = down; return true;
  }
  // ---- 更新 ----
  function update(dt, auto) {
    if (!S.playing && !auto) return;
    const seg = segAt(S.pos + CAMH * CD * 0 + 300), sp = S.v / MAXV;
    let L = keys.l, R = keys.r, U = keys.u, D = keys.d;
    if (auto) {const ahead = segAt(S.pos + SEG * 6); U = true; L = ahead.curve > 1 ? false : S.x > .3 || ahead.curve < -1; R = ahead.curve < -1 ? false : S.x < -.3 || ahead.curve > 1;
      for (const c of cars) {const dz = (c.z - S.pos + LEN) % LEN; if (dz < SEG * 12 && Math.abs(c.off - S.x) < .35) {if (S.x > c.off) R = true, L = false; else L = true, R = false;}}}
    S.pos = (S.pos + dt * S.v) % LEN; S.dist += dt * S.v / MAXV * 160 / 3.6;     // 按表盘车速算：MAXV = 160 km/h（氮气时到 232 km/h）
    const dx = dt * 2 * sp;
    if (L) S.x -= dx; else if (R) S.x += dx;
    S.x -= dx * sp * seg.curve * CENT * [.68,1,1.22][S.mode];
    const mx = MAXV * (S.boost > 0 ? 1.45 : 1);
    if (U) S.v += ACC * dt * (S.boost > 0 ? 2 : 1); else if (D) S.v += BRK * dt; else S.v += DEC * dt;
    if ((S.x < -1 || S.x > 1) && S.v > OFFMAX) S.v += OFFDEC * dt;
    S.x = Math.max(-2.2, Math.min(2.2, S.x)); S.v = Math.max(0, Math.min(mx, S.v));
    if (S.boost > 0) S.boost -= dt;
    if (S.crash > 0) S.crash -= dt;
    // 车流
    for (const c of cars) {
      const old = segAt(c.z); c.z = (c.z + dt * c.v) % LEN; const nw = segAt(c.z); if (old !== nw) {old.cars.splice(old.cars.indexOf(c), 1); nw.cars.push(c);}
      const dz = (c.z - S.pos + LEN) % LEN;
      if (dz < SEG * .9 + 300 && dz > 300 - SEG * .2 && Math.abs(c.off - S.x) < .32 && S.v > c.v) {S.v = c.v * .5; S.pos = (c.z - 300 - SEG * .3 + LEN) % LEN; S.crash = .6; if (!auto) {S.msg = '追尾了！'; S.msgT = .9;}}
    }
    if (S.playing && !auto) {S.t -= dt; if (S.t <= 0) {S.t = 0; finish(false);}}
    if (S.msgT > 0) S.msgT -= dt;
  }
  // ---- 画 ----
  const proj = (p, cx, cy, cz) => {const z = p.z - cz; const s = CD / Math.max(1e-3, z); return {X: Math.round(W / 2 + s * (p.x - cx) * W / 2), Y: Math.round(H / 2 - s * (p.y - cy) * H / 2), Wd: Math.round(s * RW * W / 2), s};};
  function quad(x1, y1, w1, x2, y2, w2, c) {g.fillStyle = c; g.beginPath(); g.moveTo(x1 - w1, y1); g.lineTo(x2 - w2, y2); g.lineTo(x2 + w2, y2); g.lineTo(x1 + w1, y1); g.closePath(); g.fill();}
  function bg(tt) {
    const sk = g.createLinearGradient(0, 0, 0, H * .6); sk.addColorStop(0, '#3a3f8f'); sk.addColorStop(.55, '#e98aa5'); sk.addColorStop(1, '#ffc98c'); g.fillStyle = sk; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,236,200,.9)'; g.beginPath(); g.arc(W * .3, H * .44, 22, 0, 7); g.fill();
    // 远山（往右手边）和海面（左手边）
    const off = (S.pos / LEN * 900) % W;
    g.fillStyle = '#6b5b8c'; g.beginPath(); g.moveTo(0, H * .5);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, H * .5 - 18 - Math.abs(Math.sin((x + off) * .013)) * 26 - Math.sin((x + off) * .041) * 8); g.lineTo(W, H * .5); g.fill();
    g.fillStyle = '#4b6fa8'; g.fillRect(0, H * .5, W, H * .5);
    for (let k = 0; k < 18; k++) {g.fillStyle = `rgba(255,220,190,${.15 + (k % 3) * .08})`; g.fillRect(((k * 97 + tt * 20) % W), H * .52 + (k % 6) * 9, 30 + (k % 4) * 10, 2);}
  }
  function sprite(k, X, Y, s, col) {
    const sc = s * W / 2 * 2.2;
    if (k === 'palm') {const h = 1600 * sc / 2.2 / W * 2 * W / 2 * .0012 * 1000; const hh = sc * 520, ww = sc * 60;
      g.fillStyle = '#7a5a3a'; g.fillRect(X - ww / 2, Y - hh, ww, hh);
      g.fillStyle = '#2e8b3e'; for (let a = 0; a < 7; a++) {const an = a / 7 * Math.PI * 2; g.beginPath(); g.ellipse(X + Math.cos(an) * sc * 120, Y - hh + Math.sin(an) * sc * 40, sc * 150, sc * 34, an, 0, 7); g.fill();}}
    else if (k === 'lamp') {const hh = sc * 640; g.fillStyle = '#d8dde2'; g.fillRect(X - sc * 12, Y - hh, sc * 24, hh); g.fillRect(X - sc * 150, Y - hh, sc * 150, sc * 18); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(X - sc * 150, Y - hh + sc * 22, sc * 26, 0, 7); g.fill();}
    else if (k === 'post') {g.fillStyle = '#e9e6de'; g.fillRect(X - sc * 14, Y - sc * 110, sc * 28, sc * 110); g.fillRect(X - sc * 300, Y - sc * 95, sc * 600, sc * 14);}
    else if (k === 'sign') {const hh = sc * 360; g.fillStyle = '#3a3d40'; g.fillRect(X - sc * 10, Y - hh, sc * 20, hh); g.fillStyle = '#1f6fd0'; g.fillRect(X - sc * 260, Y - hh - sc * 150, sc * 520, sc * 160); g.fillStyle = '#fff'; g.font = `bold ${Math.max(6, sc * 70)}px "Microsoft YaHei",sans-serif`; g.textAlign = 'center'; g.fillText('环岛路', X, Y - hh - sc * 55);}
    else if (k === 'car') {const w = sc * 420, h = sc * 200; g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X - w / 2, Y - sc * 12, w, sc * 16);
      g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(X - w / 2, Y - h * .62, w, h * .55, sc * 40) : g.rect(X - w / 2, Y - h * .62, w, h * .55); g.fill();
      g.beginPath(); g.roundRect ? g.roundRect(X - w * .34, Y - h, w * .68, h * .45, sc * 50) : g.rect(X - w * .34, Y - h, w * .68, h * .45); g.fill();
      g.fillStyle = '#20303c'; g.fillRect(X - w * .28, Y - h * .92, w * .56, h * .3); g.fillStyle = '#ff5048'; g.fillRect(X - w * .44, Y - h * .45, w * .14, h * .1); g.fillRect(X + w * .3, Y - h * .45, w * .14, h * .1);
      g.fillStyle = '#222'; g.fillRect(X - w * .42, Y - h * .1, w * .16, h * .14); g.fillRect(X + w * .26, Y - h * .1, w * .16, h * .14);}
  }
  function draw(tt, auto) {
    bg(tt);
    const base = segAt(S.pos), bp = (S.pos % SEG) / SEG, py = base.p1.y + (base.p2.y - base.p1.y) * bp + CAMH;
    let x = 0, dx = -base.curve * bp, maxY = H;
    const vis = [];
    for (let n = 0; n < DRAW; n++) {
      const s = segs[(base.i + n) % N], loop = s.i < base.i ? LEN : 0;
      const a = proj({x: -x, y: s.p1.y, z: s.p1.z + loop}, S.x * RW, py, S.pos), b = proj({x: -x - dx, y: s.p2.y, z: s.p2.z + loop}, S.x * RW, py, S.pos);
      x += dx; dx += s.curve;
      vis.push({s, a, b, clip: maxY});
      if (s.p1.z + loop - S.pos <= CD * 0 + 1 || b.Y >= maxY) continue;
      const fog = Math.min(1, n / DRAW);
      // 左边沙滩 → 海；右边草地
      g.fillStyle = s.dark ? '#d9c18e' : '#e3cc9a'; g.fillRect(0, b.Y, a.X - a.Wd * 1.25 > 0 ? (a.X + b.X) / 2 - (a.Wd + b.Wd) / 2 * 1.3 : 0, a.Y - b.Y);
      g.fillStyle = s.dark ? '#4f9a3e' : '#58a646'; g.fillRect((a.X + b.X) / 2 + (a.Wd + b.Wd) / 2 * 1.15, b.Y, W, a.Y - b.Y);
      quad(a.X, a.Y, a.Wd * 1.12, b.X, b.Y, b.Wd * 1.12, s.dark ? '#c9382e' : '#f2f2ee');      // 路肩红白
      quad(a.X, a.Y, a.Wd, b.X, b.Y, b.Wd, s.dark ? '#5a5d63' : '#62656b');
      if (s.dark) for (let l = 1; l < LANES; l++) {const t = -1 + 2 * l / LANES; quad(a.X + a.Wd * t, a.Y, a.Wd * .02, b.X + b.Wd * t, b.Y, b.Wd * .02, '#f2f2ee');}
      if (fog > .55) {g.fillStyle = `rgba(233,170,170,${(fog - .55) * 1.2})`; g.fillRect(0, b.Y, W, a.Y - b.Y);}
      maxY = b.Y;
    }
    for (let n = vis.length - 1; n > 0; n--) {
      const {s, a, clip} = vis[n];
      for (const sp of s.spr) {const X = a.X + a.s * sp.o * RW * W / 2, Y = a.Y; if (Y > clip + 2 && n > 2) continue; sprite(sp.k, X, Y, a.s);}
      for (const c of s.cars) {const t = ((c.z % SEG) / SEG), X = a.X + a.s * c.off * RW * W / 2, Y = a.Y; if (a.s <= 0) continue; sprite('car', X, Y, a.s, c.col);}
    }
    // 自己的车（薄荷绿，正后方视角）
    const bounce = (S.v > 0 ? Math.sin(tt * 30) * 1.2 : 0) + (S.crash > 0 ? Math.sin(tt * 80) * 4 : 0), cx = W / 2 + (keys.l ? -4 : keys.r ? 4 : 0), cy = H - 18 + bounce;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(cx - 62, cy - 6, 124, 10);
    if(S.boost>0){
      g.save(); g.strokeStyle='#b1faffac';g.lineWidth=2;
      for(let k=0;k<22;k++){
        const a=(tt*1.8+k*.618)%1,side=k%2?1:-1, z=1+a*2;
        const x=cx+side*z*(64+k*3),y=H*.47+z*(10+k%5*12);
        g.beginPath();g.moveTo(x,y);g.lineTo(x+side*52,y+16);g.stroke();
      }g.restore();
    }
    const paint=g.createLinearGradient(cx-60,0,cx+60,0);
    (S.medal?['#a64228','#ffbc4c','#ffe7ae','#fb9732','#ac401c']:['#126868','#50dacd','#b7f7e8','#54cecb','#138993']).forEach((c,i)=>paint.addColorStop(i/4,c));
    g.fillStyle = paint; g.beginPath(); g.roundRect ? g.roundRect(cx - 60, cy - 46, 120, 40, 14) : g.rect(cx - 60, cy - 46, 120, 40); g.fill();
    g.beginPath(); g.roundRect ? g.roundRect(cx - 40, cy - 74, 80, 34, 16) : g.rect(cx - 40, cy - 74, 80, 34); g.fill();
    g.fillStyle = '#20303c'; g.fillRect(cx - 32, cy - 68, 64, 20); g.fillStyle = '#ff5048'; g.fillRect(cx - 56, cy - 34, 18, 7); g.fillRect(cx + 38, cy - 34, 18, 7);
    g.fillStyle = '#222'; g.fillRect(cx - 54, cy - 10, 20, 10); g.fillRect(cx + 34, cy - 10, 20, 10);
    if (S.boost > 0) {for (let k = 0; k < 6; k++) {g.fillStyle = `rgba(${120 + k * 20},${200 - k * 10},255,${.7 - k * .1})`; g.beginPath(); g.arc(cx + (k % 2 ? 20 : -20), cy + 6 + k * 5, 9 - k, 0, 7); g.fill();}}
    g.fillStyle='#283849';g.fillRect(cx-32,cy-30,64,6);
    g.fillStyle='#f8eecc';g.fillRect(cx-16,cy-21,32,11);
    g.fillStyle='#273549';g.font='bold 9px sans-serif';g.textAlign='center';g.fillText('鹭岛 01',cx,cy-12);
    if(keys.d){g.fillStyle='#ffefd0';g.fillRect(cx-56,cy-32,18,3);g.fillRect(cx+38,cy-32,18,3);}
    // HUD
    g.font = 'bold 15px "Microsoft YaHei",sans-serif'; g.textAlign = 'left';
    const pill = (x, y, w, t, c = '#fff') => {g.fillStyle = 'rgba(10,14,30,.6)'; g.fillRect(x, y, w, 26); g.fillStyle = c; g.fillText(t, x + 8, y + 18);};
    if (auto) {g.textAlign = 'center'; g.font = 'bold 34px "Microsoft YaHei",sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#d0306a'; g.lineWidth = 6; g.strokeText('环岛路狂飙', W / 2, 70); g.fillText('环岛路狂飙', W / 2, 70);
      g.font = '15px "Microsoft YaHei",sans-serif'; if (Math.floor(tt * 2) % 2) g.fillText('按 回车 开始', W / 2, 100); g.fillText('最佳 ' + S.best + ' 米', W / 2, 124); return;}
    pill(10, 10, 120, `⏱ ${S.t.toFixed(1)} 秒`, S.t < 10 ? '#ff8080' : '#fff'); pill(140, 10, 150, `距离 ${Math.round(S.dist)} 米`); pill(300, 10, 110, `氮气 ${'◆'.repeat(S.nitro)}${'◇'.repeat(3 - S.nitro)}`, '#8fd8ff');
    g.textAlign = 'right'; g.font = 'bold 30px Consolas,monospace'; g.fillStyle = '#fff'; g.fillText(Math.round(S.v / MAXV * 160 * (S.boost > 0 ? 1.0 : 1)), W - 52, H - 18); g.font = '13px sans-serif'; g.fillText('km/h', W - 12, H - 18);
    if (S.msgT > 0 && S.msg) {g.textAlign = 'center'; g.font = 'bold 30px "Microsoft YaHei",sans-serif'; g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 4; g.strokeText(S.msg, W / 2, H * .38); g.fillText(S.msg, W / 2, H * .38);}
    if (S.over && S.msgT <= 0) resultCard(g, W, H, {title: '环岛路狂飙 · 时间到', score: Math.round(S.dist), unit: '米', best: S.best, isNew: S.isNew, lines: ['90 秒跑出的距离']});
  }
  let T = 0;
  return {
    id: 'racer', name: '环岛路狂飙', sub: '傍晚的环岛路赛车 · 90 秒跑得越远越好', unit: '米', canvas: cv, S, key, get best() {return S.best;},
    frame(dt, auto) {T += dt; if (auto && !S.playing) {if (S.v < MAXV * .7) S.v = MAXV * .7;} update(Math.min(dt, .05), auto && !S.playing); draw(T, auto && !S.playing);},
    setMode(mode,medal) {S.mode=mode;S.medal=medal;S.best=store.select(mode);},
    start, stop() {if (S.playing) finish(true); for (const k in keys) keys[k] = false;},   // 中途离开也记成绩
    help: '← → 转向 · ↑ 油门 · ↓ 刹车 · <b>空格</b> 氮气 · <b>回车</b> 再来一局',
  };
}
