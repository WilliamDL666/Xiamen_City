// ---------- 世茂商场 3F 餐饮店精修（生图建模 2026-12-12，总策划派活「商场内的店铺也要精修」）----------
// 第 ① 批：「炭火烤肉」（店单 mall_shops.js 的 yakiniku，k:2 北侧外圈；壳子、门头灯箱、门框由 buildShops 搭，这里搭店里的一切）
//   · 冷柜按 F 取肉和菜：每份两块，按份扣真钱（game.consume，¥8～28），钱不够直接提示、不让取
//   · 自己那张桌按 F 坐下：镜头看着烤网；←→↑↓ 或 1～6 选格子，Q / E 换托盘里的食材，空格 = 夹上烤网（格子里有就翻面），R = 夹到碗里吃，F / Esc 起身
//   · 每块两面各自算熟度：贴着网的那面在烤，翻面才烤另一面；生 → 熟（金黄）→ 焦（发黑），冒烟；生的不让吃，焦的苦、回得少，两面都刚好最多
//   · 走出店门自动结账：弹小票（取了什么、几份、一共多少钱，吃了几块、烤焦几块）
// 用 mall_more.js 递过来的小工具（同一套坐标、合并、挡人、交互点、坐下、菜单、计分条、小票卡）；静态零件走 mall_more 的合并，
//   跟整个商场室内一起交给 geo_sleep（离远了释放）；烤网上的肉块、烟是走近坐下时才有的小东西
export function makeMallFood(ctx, H) {
  const {THREE: T, SHOPF, LV, cvs, fit, FONT, blk, ia, standP, sitP, say, buy, at, root, toL, Y0} = H;
  // 材质一律标 toy：不让全局 toyfy 再提亮、加饱和（不标的话深色木头会被冲成一片橙色）；自发光压低，靠颜色分层次
  const MC = new Map(), M = (c, o = {}) => {const key = c + JSON.stringify(o); let m = MC.get(key); if (!m) {m = new T.MeshStandardMaterial(Object.assign({color: c, roughness: .6, emissive: c, emissiveIntensity: .05}, o)); m.userData.toy = true; MC.set(key, m);} return m;};
  const texM = (cv, e = .6) => {const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.MeshStandardMaterial({map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: e, roughness: .6}); m.userData.toy = true; return m;};
  const PI = Math.PI, out = {};

  // ======================= 炭火烤肉 =======================
  const YK = SHOPF.yakiniku;
  if (YK) {
    const F = YK.F, k = YK.w.k, hw = YK.w.hw, D = YK.w.D || 7.6;
    const ITEMS = [   // t：一面烤熟要几秒；raw / ck：生、熟的颜色；sz：块的大小（米）
      {id: 'pork', n: '五花肉', p: 18, raw: '#eaa3a0', ck: '#c47a42', t: 20, st: 6, sz: [.13, .022, .075]},
      {id: 'beef', n: '牛肋条', p: 28, raw: '#b8434a', ck: '#7a4a2c', t: 15, st: 8, sz: [.14, .025, .06]},
      {id: 'tongue', n: '牛舌', p: 26, raw: '#d98c90', ck: '#9a6a4c', t: 11, st: 6, sz: [.1, .014, .1]},
      {id: 'wing', n: '鸡翅', p: 16, raw: '#f0d2b2', ck: '#cf8c3c', t: 26, st: 6, sz: [.12, .04, .06]},
      {id: 'shrimp', n: '大虾', p: 22, raw: '#b8b5c6', ck: '#f07848', t: 13, st: 5, sz: [.12, .035, .045]},
      {id: 'mush', n: '香菇', p: 8, raw: '#b0926e', ck: '#6c4a30', t: 9, st: 3, sz: [.07, .035, .07]},
      {id: 'corn', n: '玉米', p: 8, raw: '#f2d35a', ck: '#e2a63a', t: 15, st: 3, sz: [.12, .05, .05]},
      {id: 'cake', n: '年糕', p: 10, raw: '#f4efe4', ck: '#e8c27a', t: 11, st: 4, sz: [.11, .03, .045]}];
    const byId = Object.fromEntries(ITEMS.map(o => [o.id, o]));
    // ---------- 装修：深色木地台、暖光、后墙菜单墙、侧墙灯箱 ----------
    const woodT = M('#5b3a26', {roughness: .7, emissiveIntensity: .12}), woodL = M('#9a6a42', {roughness: .6, emissiveIntensity: .15});
    const blackT = M('#1d1d20', {roughness: .5, emissiveIntensity: .05}), steel = M('#9aa0a6', {metalness: .7, roughness: .3, emissiveIntensity: .2});
    const coalM = new T.MeshStandardMaterial({color: '#3a1a0e', emissive: '#ff5a1a', emissiveIntensity: 1.2, roughness: .9}); coalM.userData.toy = true;
    const redM = M('#a8261c', {emissiveIntensity: .2}), cream = M('#efe2c8', {roughness: .7, emissiveIntensity: .15});
    const menuC = cvs(1600, 448, (q, W, Hh) => {
      q.fillStyle = '#231510'; q.fillRect(0, 0, W, Hh); q.strokeStyle = '#d9a441'; q.lineWidth = 8; q.strokeRect(14, 14, W - 28, Hh - 28);
      q.fillStyle = '#f4c66a'; q.textAlign = 'center'; fit(q, '炭火烤肉 · 自助取肉 · 按份计价', W * .8, 64, W / 2, 92);
      q.textAlign = 'left'; ITEMS.forEach((o, i) => {const c = i % 4, r = Math.floor(i / 4), x = 70 + c * 380, y = 200 + r * 130;
        q.fillStyle = o.raw; q.beginPath(); q.roundRect ? q.roundRect(x, y - 52, 70, 60, 12) : q.rect(x, y - 52, 70, 60); q.fill();
        q.fillStyle = '#fff3dc'; fit(q, o.n, 200, 48, x + 90, y); q.fillStyle = '#f4c66a'; fit(q, '¥' + o.p, 120, 40, x + 90, y + 46, '');});
      q.fillStyle = 'rgba(255,240,210,.6)'; q.textAlign = 'center'; fit(q, '冷柜自取 · 一份两块 · 走时自动结账', W * .7, 30, W / 2, Hh - 28, '');});
    F.pl(0, D - .07, Math.min(6.4, 2 * hw - 1.2), 1.8, 2.25, texM(menuC, .85), PI);
    F.b(0, D - .03, Math.min(6.6, 2 * hw - 1.0), 2.0, .04, 1.25, M('#3a2418', {emissiveIntensity: .1}));
    // 地台、墙裙（木）
    F.b(0, D / 2 + .1, 2 * hw - .3, .04, D - .2, 0, woodT);
    for (const sg of [-1, 1]) F.b(sg * (hw - .2), D / 2 + .1, .04, 1.0, D - .3, 0, woodL);
    // 左墙一排小灯箱（菜品照片）
    const picC = (o) => cvs(256, 256, (q, W) => {q.fillStyle = '#1e140f'; q.fillRect(0, 0, W, W); q.fillStyle = '#3a2a20'; q.beginPath(); q.ellipse(128, 140, 100, 70, 0, 0, 7); q.fill();
      q.fillStyle = o.ck; for (let i = 0; i < 5; i++) {q.save(); q.translate(80 + i * 24, 130 + (i % 2) * 18); q.rotate(-.3 + i * .15); q.fillRect(-26, -10, 52, 20); q.restore();}
      q.fillStyle = '#f4c66a'; q.font = `bold 34px ${FONT}`; q.textAlign = 'center'; q.fillText(o.n, 128, 236);});
    [ITEMS[0], ITEMS[1], ITEMS[3]].forEach((o, i) => F.pl(-(hw - .25), 1.8 + i * 2.0, 1.0, 1.0, 2.0, texM(picC(o), .7), PI / 2));
    // ---------- 桌子：两张（玩家那张在前，后面一张坐着客人），长条桌中间嵌长方形炭炉 + 烤网，上面一根排烟管 ----------
    const TB = [{u: -1.55, v: 2.55}, {u: -1.55, v: 5.45}];
    const GW = .5, GD = .3, GY = .8;   // 烤网宽、深、高（离地）
    for (const t of TB) {
      F.b(t.u, t.v, 1.7, .05, .86, .7, woodL); F.b(t.u, t.v, 1.5, .7, .6, 0, blackT);                 // 桌面 + 桌身
      for (const sv of [-1, 1]) {F.b(t.u, t.v + sv * .78, 1.6, .42, .38, 0, woodT); F.b(t.u, t.v + sv * .97, 1.6, .5, .06, .42, woodT);}   // 长凳 + 靠背
      F.b(t.u, t.v, GW + .1, .12, GD + .1, .66, steel);                                               // 炉体
      F.b(t.u, t.v, GW - .04, .02, GD - .04, .72, coalM);                                             // 炭（发红光）
      for (let i = 0; i <= 10; i++) F.b(t.u - GW / 2 + i * GW / 10, t.v, .006, .006, GD, GY - .006, blackT);   // 烤网铁条
      F.b(t.u, t.v, GW, .008, .006, GY - .006, blackT);
      F.c(t.u, t.v, .2, .14, 1.6, 1.75, steel, 14); F.c(t.u, t.v, .06, .06, 1.75, 3.2, steel, 10);  // 排烟罩 + 管
      blk(k, ...F.p(t.u, t.v), 1.7, 2.3, F.r);
    }
    // 碗、蘸碟、筷子（玩家桌）
    const P0 = TB[0];
    F.c(P0.u + .42, P0.v - .22, .06, .045, .75, .8, cream, 14); F.c(P0.u - .42, P0.v - .22, .05, .05, .75, .77, cream, 12); F.c(P0.u - .42, P0.v - .22, .04, .04, .77, .772, M('#5a2a12'), 12);
    F.b(P0.u + .6, P0.v - .25, .012, .012, .22, .76, woodL);
    // ---------- 冷柜（右墙，亮灯玻璃门，里面一格格肉和菜）----------
    const CU = hw - .5, CV0 = 2.9, CV1 = 6.9;
    {const VM = (CV0 + CV1) / 2, L = CV1 - CV0, body = M('#e9ecee', {roughness: .3, emissiveIntensity: .15}), inner = M('#f4fbff', {emissive: '#eaf6ff', emissiveIntensity: .55});
      F.b(CU + .3, VM, .12, 1.9, L, 0, inner);                                   // 背板（亮）
      F.b(CU, VM, .75, .3, L, 0, body); F.b(CU, VM, .75, .12, L, 1.78, body);     // 底座、顶板
      for (const e of [CV0, CV1]) F.b(CU, e, .75, 1.9, .06, 0, body);            // 两头
      for (let i = 1; i < 4; i++) F.b(CU - .36, CV0 + i * L / 4, .04, 1.48, .04, .3, body);   // 门框竖档
      for (let r = 0; r < 4; r++) {F.b(CU, VM, .6, .02, L - .1, .3 + r * .37, M('#cfd6db', {metalness: .5, roughness: .3}));   // 层板
        for (let i = 0; i < 6; i++) {const o = ITEMS[(r * 3 + i) % ITEMS.length], v = CV0 + .38 + i * (L - .5) / 5;
          F.b(CU - .05, v, .3, .03, .4, .32 + r * .37, M('#2a2b2f')); F.b(CU - .05, v, .26, .04, .34, .35 + r * .37, M(o.raw, {emissiveIntensity: .3}));}}   // 黑托盘 + 肉
      F.b(CU - .37, VM, .015, 1.46, L - .1, .31, M('#d8eef8', {transparent: true, opacity: .18, emissive: '#e6f6ff', emissiveIntensity: .4, depthWrite: false}));}
    F.b(CU, (CV0 + CV1) / 2, .78, .14, CV1 - CV0 + .04, 1.9, M('#2b1a14'));
    const cabC = cvs(1024, 128, (q, W, Hh) => {q.fillStyle = '#2b1a14'; q.fillRect(0, 0, W, Hh); q.fillStyle = '#f4c66a'; q.textAlign = 'center'; fit(q, '自 助 冷 柜 · 一份两块', W * .9, 74, W / 2, 92);});
    F.pl(CU - .4, (CV0 + CV1) / 2, CV1 - CV0, .14, 1.97, texM(cabC, .9), -PI / 2);
    blk(k, ...F.p(CU, (CV0 + CV1) / 2), .9, CV1 - CV0 + .1, F.r);
    // ---------- 收银台、服务员、客人、门口排队 ----------
    F.b(hw - 1.3, 1.25, 1.4, 1.0, .6, 0, M('#3a2418')); F.b(hw - 1.3, 1.25, 1.5, .05, .7, 1.0, woodL);
    F.b(hw - 1.6, 1.2, .3, .22, .25, 1.05, blackT); blk(k, ...F.p(hw - 1.3, 1.25), 1.6, .9, F.r);
    standP(k, F, hw - 1.3, 1.85, PI, 1, '#2b1a14');                  // 收银
    standP(k, F, .6, 4.1, -PI / 2, 1, '#a8261c');                    // 服务员（系红围裙那个）
    {const t = TB[1], Fa = at(...F.p(t.u, t.v - .78), F.r, F.y), Fb = at(...F.p(t.u, t.v + .78), F.r + PI, F.y);
      sitP(k, Fa, -.4, 0); sitP(k, Fa, .4, 0); sitP(k, Fb, 0, 0);}
    standP(k, F, -2.5, -1.0, .4, 1); standP(k, F, -3.2, -1.5, .5, 1);   // 门边排队等位（让开门口）
    // 门口等位的小凳子
    F.b(-1.7, -.85, 1.0, .4, .35, 0, redM); sitP(k, at(...F.p(-1.5, -.85), F.r + PI, F.y), 0, 0);

    // ---------- 烤网上的东西（动态） ----------
    const G = F.grp(P0.u, P0.v, 0, 0);                                // 组内 x = u、z = v（相对玩家桌中心）
    const SLOTS = []; for (const dz of [-.075, .075]) for (const dx of [-.16, 0, .16]) SLOTS.push([dx, dz]);
    const box = new T.BoxGeometry(1, 1, 1);
    const cur = new T.Mesh(new T.RingGeometry(.075, .085, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({color: '#ffd84a', transparent: true, opacity: .9, depthTest: false}));
    cur.renderOrder = 5; cur.visible = false; G.add(cur);
    const tongs = new T.Group(); for (const sx of [-1, 1]) {const a = new T.Mesh(new T.BoxGeometry(.012, .008, .26), M('#c9ced2', {metalness: .8, roughness: .25})); a.position.set(sx * .012, 0, -.13); a.rotation.y = sx * .05; tongs.add(a);}
    tongs.position.set(.36, .82, -.25); G.add(tongs); const TONG0 = tongs.position.clone();
    const plate = new T.Group(); plate.position.set(-.42, .76, .14); G.add(plate);
    plate.add(new T.Mesh(new T.CylinderGeometry(.12, .1, .015, 18), M('#f3efe6', {roughness: .3})));
    // 烟：一池小方片，从有肉的格子往上飘
    const puff = new T.CanvasTexture(cvs(64, 64, (q, W) => {const g = q.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.5, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, W, W);}));
    const smokeM = new T.MeshBasicMaterial({color: '#e8e4dc', map: puff, transparent: true, opacity: .35, depthWrite: false});
    const SMK = Array.from({length: 26}, () => {const m = new T.Mesh(new T.PlaneGeometry(.07, .07), smokeM.clone()); m.visible = false; G.add(m); return {m, t: 9};});
    const lerpC = (a, b, t) => new T.Color(a).lerp(new T.Color(b), Math.max(0, Math.min(1, t)));
    const doneCol = (o, d) => d < 1 ? lerpC(o.raw, o.ck, d) : d < 1.45 ? new T.Color(o.ck) : lerpC(o.ck, '#1c120c', (d - 1.45) / .75);
    const S = {tray: [], grill: Array(6).fill(null), sel: 0, tsel: 0, seated: false, tab: [], ate: 0, burnt: 0, wasted: 0, inside: false, anim: null, sizz: 0};
    const mkPiece = (o) => {const mT = new T.MeshStandardMaterial({roughness: .7}), mS = new T.MeshStandardMaterial({roughness: .7}); mT.userData.toy = mS.userData.toy = true;
      const m = new T.Mesh(box, [mS, mS, mT, mS, mS, mS]); m.scale.set(...o.sz); return {o, m, mT, mS, a: 0, b: 0};};   // a = 贴网那面，b = 朝上那面
    const paint = pc => {pc.mT.color.copy(doneCol(pc.o, pc.b)); pc.mS.color.copy(doneCol(pc.o, pc.a));};
    const trayDraw = () => {while (plate.children.length > 1) plate.remove(plate.children[1]);
      S.tray.slice(0, 8).forEach((id, i) => {const o = byId[id], pc = mkPiece(o); paint(pc); pc.m.position.set(-.05 + (i % 2) * .1, .015 + Math.floor(i / 2) * .03, 0); pc.m.rotation.y = .3 * (i % 3 - 1); plate.add(pc.m);});};
    const trayKinds = () => {const c = {}; for (const id of S.tray) c[id] = (c[id] || 0) + 1; return Object.keys(c).map(id => ({id, n: c[id]}));};
    const hudDraw = () => {if (!S.seated) return; const tk = trayKinds(); if (S.tsel >= tk.length) S.tsel = 0;
      const pc = S.grill[S.sel], st = pc ? `${pc.o.n}：朝上那面${lvl(pc.b)}、贴网那面${lvl(pc.a)}` : '空格子';
      H.hud(`炭火烤肉 · 第 ${S.sel + 1} 格：${st}`, `托盘：${tk.length ? tk.map((t, i) => (i === S.tsel ? '【' : '') + byId[t.id].n + '×' + t.n + (i === S.tsel ? '】' : '')).join(' ') : '空（去冷柜取）'}　·　←→↑↓/1~6 选格　Q/E 换食材　空格 夹上网/翻面　R 吃　F 起身`);};
    const lvl = d => d < .35 ? '生' : d < .85 ? '半生' : d < 1.5 ? '熟了' : d < 1.9 ? '有点焦' : '焦了';
    const tongTo = (s, cb) => {const [dx, dz] = SLOTS[s]; S.anim = {t: 0, from: TONG0.clone(), to: new T.Vector3(dx + .02, GY + .06, dz - .12), cb};};
    const ding = (f = 660) => {try {const A = ctx.__ac || (ctx.__ac = new (window.AudioContext || window.webkitAudioContext)()); const o = A.createOscillator(), g = A.createGain(); o.frequency.value = f; g.gain.value = .04; o.connect(g); g.connect(A.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + .25); o.stop(A.currentTime + .26);} catch (e) {}};
    const put = () => {const s = S.sel, pc = S.grill[s];
      if (pc) {tongTo(s, () => {[pc.a, pc.b] = [pc.b, pc.a]; paint(pc); pc.flip = .25; say(`翻面：${pc.o.n}`, `朝上那面${lvl(pc.b)}`);}); return;}
      const tk = trayKinds(); if (!tk.length) {say('托盘是空的', '去右边冷柜取肉和菜（按 F）'); return;}
      const id = tk[S.tsel].id; S.tray.splice(S.tray.indexOf(id), 1); trayDraw();
      tongTo(s, () => {const p = mkPiece(byId[id]); paint(p); const [dx, dz] = SLOTS[s]; p.m.position.set(dx, GY + p.o.sz[1] / 2, dz); p.m.rotation.y = (Math.random() - .5) * .3; G.add(p.m); S.grill[s] = p; S.sizz = .4; ding(320);});};
    const eat = () => {const s = S.sel, pc = S.grill[s]; if (!pc) {say('这格是空的', '选一格有肉的再按 R'); return;}
      const lo = Math.min(pc.a, pc.b), hi = Math.max(pc.a, pc.b);
      if (lo < .85) {say(`${pc.o.n}还没熟`, lo === pc.a ? '贴网那面还要烤一会儿' : '朝上那面还是生的，翻个面（空格）'); return;}
      tongTo(s, () => {G.remove(pc.m); S.grill[s] = null; let k2 = 1, w;
        if (hi > 1.9) {k2 = .3; w = ['烤焦了，有点苦', '下次早点翻面']; S.burnt++;} else if (lo >= 1 && hi <= 1.5) {k2 = 1.2; w = ['外焦里嫩，刚刚好', '蘸一口酱，香']; } else w = ['熟了，挺香', '再嫩一点更好'];
        const r = buy({n: '烤肉·' + pc.o.n, p: 0, st: Math.round(pc.o.st * k2), kind: 'food', id: 'yk_' + pc.o.id, d: '世茂 3F 炭火烤肉，自己烤的'}); S.ate++;
        say(`吃了一块${pc.o.n}`, w.join(' · ') + (r && r.gain ? ` · 体力 +${r.gain}` : '')); ding(880);});};
    const keyFn = e => {const c = e.code, m = /^(?:Digit|Numpad)([1-6])$/.exec(c);
      if (c === 'KeyF' || c === 'Escape') {stand(); return true;}
      if (S.anim) return true;
      if (m) S.sel = +m[1] - 1; else if (c === 'ArrowLeft') S.sel = S.sel % 3 ? S.sel - 1 : S.sel + 2; else if (c === 'ArrowRight') S.sel = S.sel % 3 < 2 ? S.sel + 1 : S.sel - 2;
      else if (c === 'ArrowUp' || c === 'ArrowDown') S.sel = (S.sel + 3) % 6;
      else if (c === 'KeyQ') S.tsel = Math.max(0, S.tsel - 1); else if (c === 'KeyE') S.tsel = S.tsel + 1 >= trayKinds().length ? 0 : S.tsel + 1;
      else if (c === 'Space') put(); else if (c === 'KeyR') eat(); else if (/^Key[WASD]$/.test(c)) return true; else return false;
      hudDraw(); return true;};
    function stand() {S.seated = false; cur.visible = false; H.setGame(null); H.getUp();}
    const sitDown = () => {const [lx, lz] = F.p(P0.u, P0.v - .78), [ox, oz] = F.p(P0.u + 1.15, P0.v - 1.05), [fx, fz] = [Math.sin(F.r), Math.cos(F.r)];
      H.seat(k, lx, lz, -.42, [fx, fz], [ox, oz], 'sit', {pitch: -.5}); S.seated = true; cur.visible = true; H.setGame({kind: 'yakiniku', key: keyFn}); hudDraw();
      if (!S.tray.length && !S.grill.some(Boolean)) say('先去冷柜取肉', '右边那排亮灯的冷柜，按 F');};
    // 冷柜：取一份（两块），扣钱
    const take = o => {if (S.tray.length >= 16) {say('托盘放不下了', '先烤一些吃掉'); return;}
      const r = buy({n: '炭火烤肉·' + o.n, p: o.p}); if (!r.ok) return;
      S.tray.push(o.id, o.id); S.tab.push({n: o.n, p: o.p}); trayDraw(); say(`取了一份${o.n}`, `¥${o.p} · 托盘里 ${S.tray.length} 块 · 回桌子按 F 坐下烤`); ding(740);};
    ia(k, F, CU - .9, (CV0 + CV1) / 2, 2.2, () => ['取肉和菜', '自助冷柜 · 一份两块 · 按份计价'],
      () => H.openMenu('自助冷柜 · 选一份（两块）', ITEMS.map(o => ({n: o.n, sub: `¥${o.p} / 份`, act: () => take(o)})), `托盘里 ${S.tray.length} 块 · 钱当场付，走时出小票`));
    ia(k, F, P0.u + .4, P0.v - 1.0, 1.6, () => ['坐下烤肉', S.tray.length ? `托盘里 ${S.tray.length} 块` : '先去冷柜取肉'], sitDown);
    ia(k, F, hw - 1.3, 1.9, 1.4, () => ['问问店员', '收银台'], () => say('店员：欢迎光临', '肉和菜在右边冷柜自己拿，一份两块，走的时候给您出小票'));
    // ---------- 每帧：烤、烟、夹子动画、出门结账 ----------
    const tmp = new T.Vector3();
    (ctx.onFrame = ctx.onFrame || []).push(dt => {
      dt = Math.min(dt, .1);
      const P = ctx.__P; if (!P) return;
      // 在不在店里（店里的小坐标：u 在 ±hw、v 在 0～D，同一层）
      const [lx, lz] = toL(P.x, P.z), [ax, az] = F.p(0, 0), dx = lx - ax, dz = lz - az, u = dx * Math.cos(F.r) - dz * Math.sin(F.r), v = dx * Math.sin(F.r) + dz * Math.cos(F.r);
      const sameFloor = Math.abs(P.y - (Y0 + LV[k])) < 2.2, inside = sameFloor && Math.abs(u) < hw && v > .15 && v < D;
      if (S.inside && !inside && !S.seated && v < 0) checkout();
      S.inside = inside;
      const busy = S.grill.some(Boolean); if (!busy && !S.anim && !S.seated) return;
      // 烤：贴网那面按食材速度熟，朝上那面慢慢跟着热
      for (const pc of S.grill) if (pc) {pc.a += dt / pc.o.t; pc.b += dt / (pc.o.t * 7); paint(pc);
        if (pc.flip > 0) {pc.flip -= dt; pc.m.position.y = GY + pc.o.sz[1] / 2 + Math.sin((.25 - pc.flip) / .25 * PI) * .05;}}
      // 烟
      S.sizz -= dt;
      for (const sm of SMK) {if (sm.t < 1.6) {sm.t += dt; sm.m.position.y += dt * .22; sm.m.position.x += Math.sin(sm.t * 3 + sm.ph) * dt * .03; sm.m.material.opacity = .28 * Math.sin(Math.min(1, sm.t / 1.6) * PI) * (sm.burn ? 1.7 : 1); sm.m.scale.setScalar(1 + sm.t * 2.2); if (ctx.camera) sm.m.lookAt(G.worldToLocal(tmp.copy(ctx.camera.position)));} else sm.m.visible = false;}
      if (busy && Math.random() < dt * 14) {const i = S.grill.map((p, j) => p ? j : -1).filter(j => j >= 0); const s = i[Math.floor(Math.random() * i.length)], pc = S.grill[s], sm = SMK.find(q => q.t >= 1.6);
        if (sm) {const [x, z] = SLOTS[s]; sm.t = 0; sm.ph = Math.random() * 6; sm.burn = Math.max(pc.a, pc.b) > 1.6; sm.m.material.color.set(sm.burn ? '#6a625a' : '#ece8e0'); sm.m.position.set(x + (Math.random() - .5) * .06, GY + .04, z + (Math.random() - .5) * .04); sm.m.visible = true;}}
      coalM.emissiveIntensity = 1.1 + Math.sin(performance.now() / 260) * .15 + Math.random() * .08;
      // 夹子
      if (S.anim) {const a = S.anim; a.t += dt / .32; const t = Math.min(1, a.t), e = t < .5 ? t * 2 : 2 - t * 2; tongs.position.lerpVectors(a.from, a.to, e * e * (3 - 2 * e));
        if (a.t >= .5 && a.cb) {const cb = a.cb; a.cb = null; cb(); hudDraw();} if (a.t >= 1) {S.anim = null; tongs.position.copy(TONG0);}}
      if (S.seated) {const [x, z] = SLOTS[S.sel]; cur.position.set(x, GY + .055, z); cur.material.opacity = .65 + Math.sin(performance.now() / 160) * .25; hudDraw();}
    });
    function checkout() {
      const left = S.grill.filter(Boolean).length; S.wasted += left; S.grill.forEach((pc, i) => {if (pc) {G.remove(pc.m); S.grill[i] = null;}});
      if (!S.tab.length) return;
      const agg = {}; for (const t of S.tab) {const a = agg[t.n] || (agg[t.n] = {n: t.n, p: t.p, c: 0}); a.c++;}
      const rows = Object.values(agg), sum = rows.reduce((s, r) => s + r.p * r.c, 0);
      const row = r => `<div style="display:flex;justify-content:space-between;gap:24px"><span>${r.n} × ${r.c}</span><span>¥${r.p * r.c}</span></div>`;
      const tm = (() => {try {const m = ((ctx.game?.clock?.() ?? 0) % 1440 + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60)).padStart(2, '0')}`;} catch (e) {return '';}})();
      H.showCard(`<div style="font-size:13px;letter-spacing:3px;opacity:.7">世茂商场 3F · 炭火烤肉 · 小票 ${tm}</div>
        <div style="margin:10px 0 6px;font:14px ${FONT};min-width:220px">${rows.map(row).join('')}</div>
        <div style="border-top:1px dashed rgba(255,255,255,.4);padding-top:6px;display:flex;justify-content:space-between;font:800 20px ${FONT}"><span>合计</span><span>¥${sum}</span></div>
        <div style="margin-top:8px;opacity:.8;font-size:13px">吃了 ${S.ate} 块${S.burnt ? ` · 烤焦 ${S.burnt} 块` : ''}${S.wasted ? ` · 网上剩 ${S.wasted} 块没吃` : ''}${S.tray.length ? ` · 托盘里还有 ${S.tray.length} 块（已付，下次来接着烤）` : ''} · 已付款，谢谢光临</div>`);
      S.tab = []; S.ate = 0; S.burnt = 0; S.wasted = 0;
    }
    out.yakiniku = {S, ITEMS, take, sitDown, stand, put, eat, checkout, F, TB, SLOTS};
  }
  ctx.mallFood = out;
  return out;
}
