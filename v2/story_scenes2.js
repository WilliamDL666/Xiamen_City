// 生图建模 12-17：主线第五到八章的小任务（开环岛路、系船、台风夜送饭、开张、博饼、画最后一张）和四个章末场面。story_scenes.js 加载，工具都从那边拿（k）
//   天色和天气只在演的时候换：不碰日期、不碰天气日历，演完还原
export const SPOT = {
  drive: {from: [1276, 1092], via: [[1790, 1218, '珍珠湾'], [2396, 1367, '曾厝垵外的海湾']], to: [2938, 1663]},     // 环岛路靠海那条车道：胡里山 → 曾厝垵
  road: [[2722, 1498], [2795, 1554], [2865, 1607], [2938, 1663], [3011, 1713], [3092, 1756]],                    // 章末那段车开过的路（离海最近的一段）
  boats: [[-688, 248.6], [-664, 206], [-735, 217]],                                                              // 三个系船的位置（驳岸上）
  hut: [-699, 262], home: [[-667, 261, '阿公', 1], [-740, 255, '林阿姨的妈妈', -1], [-643, 246, '画画的小妹', 1]],           // 粥锅和三户人家门口
  bob: [-552, 660], tower: [300, 748], shop: [-1482, -1504], fort: [1170, 1290], wall: [1100, 1335],
};
export function makeStoryScenes2(ctx, api, st, k) {
  const {THREE, scene, camera} = ctx, {SC} = st, {M, bx, cy, wipe, table, dish, lantern, doll, meDoll, warm, LOOK, limb, stride, G, clearOf, end, chain, tune, SONG, ease, esc, P} = k, PI = Math.PI, UP = new THREE.Vector3(0, 1, 0);
  Object.assign(LOOK, {
    qin: {shirt: '#e86d8a', pants: '#3b4252', hair: '#2a1b18', hairStyle: 'bob'}, min: {shirt: '#f2c14e', pants: '#42506b', hair: '#241a17'}, zhou: {shirt: '#e2703a', pants: '#2f3a52', hair: '#1f1b1a'},
    shen: {shirt: '#6a5a78', pants: '#3b3a44', hairStyle: 'elder', hair: '#8c8c88', age: 'elder'}, ma: {shirt: '#4f7f74', pants: '#3a3a3a', hairStyle: 'elder', hair: '#dedad2', age: 'elder'}, girl: {shirt: '#7fb4e6', pants: '#50607a', hair: '#2a1b18'},
  });
  const css = document.createElement('style');
  css.textContent = `#stDice{position:fixed;left:18px;top:76px;z-index:9;min-width:320px;padding:14px 20px;border-radius:20px;background:var(--ui-cream,#fff8ec);border:3px solid var(--ui-rim2,#f0d6b8);box-shadow:0 8px 24px rgba(30,40,70,.22);font:800 16px/1.5 var(--ui-font,"Microsoft YaHei",sans-serif);color:var(--ui-ink,#3a3f4b);text-align:center}
#stDice .d{display:flex;gap:8px;justify-content:center;margin:8px 0}#stDice .d i{width:40px;height:40px;border-radius:10px;background:#fff;box-shadow:inset 0 0 0 2px #e3d6bf,0 3px 0 #d9c8a8;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:6px;box-sizing:border-box}
#stDice .d b{border-radius:50%;width:8px;height:8px;place-self:center;background:#2d5fa8}#stDice .d .r b{background:#d8322a}#stDice .d .r1 b{width:15px;height:15px}
#stFrame{position:fixed;left:50%;top:44%;width:min(58vw,84vh);aspect-ratio:3/2;transform:translate(-50%,-50%);z-index:8;pointer-events:none;border:10px solid #fffaf0;border-radius:4px;box-shadow:0 0 0 2px rgba(60,50,40,.35),0 12px 40px rgba(0,0,0,.35)}
body:has(#stFrame) #stDo{z-index:9}#stFrame svg{position:absolute;inset:0;width:100%;height:100%}#stFrame path{fill:none;stroke:#fffaf0;stroke-width:.7;stroke-dasharray:2 1.4;opacity:.95}#stFrame.ok path{stroke:#7be0a2;stroke-dasharray:none}
#stFrame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:inset(0 100% 0 0);transition:clip-path 4.5s ease-in-out}#stFrame.draw img{clip-path:inset(0)}#stFrame.shot{animation:stShot .5s}@keyframes stShot{0%{background:#fff}100%{background:transparent}}
#stPhoto{position:fixed;right:7vw;top:50%;width:min(30vw,380px);transform:translateY(-50%) rotate(2.5deg);z-index:42;padding:12px 12px 40px;background:#fbf6ea;box-shadow:0 18px 50px rgba(0,0,0,.45);opacity:0;transition:opacity 1.2s}#stPhoto.on{opacity:1}#stPhoto img{display:block;width:100%}
@media (max-width:700px){#stPhoto{width:56vw;right:20vw;top:34%}#stFrame{width:min(92vw,62vh);top:38%}#stDice{min-width:0;left:10px;top:60px;padding:10px 12px}#stDice .d{gap:4px}#stDice .d i{width:30px;height:30px;padding:4px}#stDice .d b{width:6px;height:6px}}`;
  document.head.appendChild(css);

  // ---------------- 临时换天色、天气：慢慢变过去，收工时还原 ----------------
  function mood({tod, storm}) {
    const prev = ctx.getTod?.(), set = tod && prev !== tod && prev !== 'sand'; if (set) ctx.setTod(tod);
    const W = storm && ctx.weather, raw = W?.rawParams?.(), base = raw && {...raw}, kind = W?.get?.().kind;
    // 台风夜：雨大、云黑，但路要看得清——雾放远、天光留着，不用日常「暴雨」那一套
    const want = raw && {...W.params.storm, fn: .34, ff: .6, fl: .72, hemi: 1.12, exp: .92, dark: .9, rain: 1, wet: 1}; let u = 0, off = false;
    const put = v => {for (const q in want) raw[q] = base[q] + (want[q] - base[q]) * v; ctx.scenery?.setWeather?.(raw);};
    const f = dt => {if (off || !raw || (u >= 1 && raw.fn === want.fn && raw.rain === want.rain)) return; u = Math.min(1, u + dt / 3); put(u);};
    if (raw) ctx.onFrame.push(f);
    return () => {
      if (off) return; off = true;
      if (raw) {setTimeout(() => {const i = ctx.onFrame.indexOf(f); if (i >= 0) ctx.onFrame.splice(i, 1);}); Object.assign(raw, kind === W.get().kind ? base : W.params[W.get().kind]); ctx.scenery?.setWeather?.(raw);}
      if (set && ctx.getTod() === tod) ctx.setTod(prev);
    };
  }
  const man = (look, x, z, yaw = 0) => doll(LOOK[look], x, G(x, z), z, yaw);
  const face = (g, x, z) => {g.rotation.y = Math.atan2(x - g.position.x, z - g.position.z);};
  const bowl = (c = '#f5ecd2') => {const g = new THREE.Group(); cy(g, .2, .12, .13, '#4f86b8', 0, .06, 0, 20); cy(g, .2, .2, .02, '#e9f0f5', 0, .135, 0, 20); cy(g, .175, .175, .02, c, 0, .145, 0, 20); return g;};
  function basket(c) {   // 竹架花篮
    const g = new THREE.Group(); cy(g, .05, .07, .9, '#b98852', 0, .45, 0, 8);
    for (const a of [0, 2.1, 4.2]) {const l = cy(g, .025, .03, .8, '#b98852', Math.cos(a) * .2, .36, Math.sin(a) * .2, 6); l.rotation.set(-Math.sin(a) * .4, 0, Math.cos(a) * .4);}
    for (let i = 0; i < 22; i++) {const a = i * 2.4, r = .07 + .42 * Math.sqrt(i / 22), m = new THREE.Mesh(FLG, M(i % 5 === 4 ? '#4f9a58' : i % 3 ? c : '#ffe9a8')); m.position.set(Math.cos(a) * r, 1.15 + Math.sin(a) * r * .9, .1 - r * .12); m.scale.z = .7; m.castShadow = true; g.add(m);}
    bx(g, .16, .5, .02, '#d8322a', 0, .55, .12); return g;
  }
  const FLG = new THREE.SphereGeometry(.1, 8, 6);
  function stall() {   // 小店面：柜台、条纹雨篷、招牌（画三朵三角梅，不写字）、两盏灯笼
    const g = new THREE.Group(); bx(g, 3.2, .92, .8, '#c9824e', 0, .46, 0); bx(g, 3.4, .08, 1, '#fff3dc', 0, .96, 0); for (const x of [-1.6, 1.6]) bx(g, .1, 2.7, .1, '#8a5230', x, 1.35, -.45);
    for (let i = 0; i < 8; i++) {const b = bx(g, .44, .05, 1.5, i % 2 ? '#fff6e6' : '#e0554a', -1.54 + i * .44, 2.42, .1); b.rotation.x = .28;}
    bx(g, 2.6, .6, .08, '#fff3dc', 0, 2.98, -.42); bx(g, 2.74, .74, .05, '#8a5230', 0, 2.98, -.46);
    for (const x of [-.95, 0, .95]) for (let i = 0; i < 5; i++) {const a = i * 1.257, m = new THREE.Mesh(FLG, M('#e0487c')); m.position.set(x + Math.cos(a) * .1, 2.98 + Math.sin(a) * .1, -.37); m.scale.set(.7, .7, .3); g.add(m);}
    const L = [-1.75, 1.75].map(x => {const l = lantern(); l.position.set(x, 2, .5); g.add(l); return l;}); g.userData.lit = v => L.forEach(l => l.userData.lit(v)); return g;
  }
  const wet = (x, z) => {if (ctx.ground(x, z) > .3) return false; for (const s of ctx.surfaces || []) {const y = s(x, z, 4); if (y != null && y > .5 && y < 5) return false;} return true;};

  // =================== 第五章：黄昏开环岛路 ===================
  SC.scenes.coast_drive = {r: 60, drive: true, at: () => ({x: SPOT.drive.from[0], z: SPOT.drive.from[1], n: '胡里山 · 环岛路起点'}),
    start(a) {
      const WP = [...SPOT.drive.via.map(([x, z, n]) => ({x, z, n})), {x: SPOT.drive.to[0], z: SPOT.drive.to[1], n: '曾厝垵', last: true}], LINE = ['把窗摇下来，听到海没有？', '你阿嬷画这里的时候，路还是沙子铺的。'];
      const un = mood({tod: 'dusk'}), drv = () => api.getMode() === 'drive'; let i = 0, snd = null, went = false, d0 = 1e9;
      return {at: () => ({x: WP[i].x, z: WP[i].z, n: WP[i].n}), hint: () => drv() ? `沿着海边开，去${WP[i].n}` : went ? '上车接着开' : '按 3 叫车，上车出发',
        tick() {
          const p = drv() ? api.drive.S : P(); if (!p) return;
          if (drv() && !went) {went = true; snd = tune(...SONG.ride, {vol: .75}); st.say({who: 'chen', text: '这条路要慢慢开，开快了就浪费了。', ms: 5});}
          const d = Math.hypot(p.x - WP[i].x, p.z - WP[i].z); d0 = Math.min(d0, d);
          if (d < 120 && went) {if (WP[i].last) {a.finish(); return;} st.say({who: 'chen', text: LINE[i], ms: 5}); i++; d0 = 1e9; return;}
          if (d > d0 + 900) {ctx.toast?.('先不兜风了', '回到胡里山的环岛路边，可以重新出发'); a.quit();}
        }, stop() {snd?.stop(1.5); un();}};
    }};
  end('coast_drive', {title: '黄昏的环岛路', tod: 'dusk', tint: 'dusk', dur: 21, song: 'ride', songAt: 14, fov: 42, near: {x: SPOT.road[1][0], z: SPOT.road[1][1]}, subs: [[2, '她画的是沙路，我开的是柏油路。'], [11.5, '海还是同一片海。']],
    setup() {
      const c = new THREE.CatmullRomCurve3(SPOT.road.map(([x, z]) => new THREE.Vector3(x, 0, z))), L = c.getLength(), g = new THREE.Group(), q = new THREE.Vector3(), d = new THREE.Vector3(); let dead = false; scene.add(g);
      const GA = ctx.garage, id = GA?.byId?.(GA.G.cur)?.bike ? 'mint' : GA?.G.cur;   // 自己现在开的那台
      GA?.model?.(id).then(m => {if (dead) return; const o = m.group.clone(true); o.visible = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); g.add(o);}).catch(() => {});
      const go = t => {const u = Math.min(.98, (6 + t * 11) / L); c.getPointAt(u, q); c.getTangentAt(u, d); g.position.set(q.x, G(q.x, q.z), q.z); g.rotation.y = Math.atan2(d.x, d.z);};
      return {tick: go, camera(t, u, eye, look) {go(t); const v = ease(u), y = g.position.y, at = (f, r) => [q.x + d.x * f - d.z * r, q.z + d.z * f + d.x * r], e = at(-10 - v * 6, -4 - v), l = at(14 + v * 14, 2 + v * 13); eye.set(e[0], y + 2.6 + v * 2.2, e[1]); look.set(l[0], y + 1, l[1]);   /* 跟在车后左边，往海那侧看 */},
        stop() {dead = true; scene.remove(g);}};   // 车的几何体和车库共用，只拿走不释放
    }});

  // =================== 第六章：台风前系船 ===================
  const loadBoat = () => import('./tripo_veh.js?v=1012').then(m => m.loadVeh(ctx, 'veh_fishing_boat'));
  SC.scenes.tie_boats = {r: 22, at: () => ({x: SPOT.hut[0], z: SPOT.hut[1], n: '沙坡尾 · 海生伯'}),
    start(a) {
      const H = clearOf(...SPOT.hut, 10), un = mood({tod: 'night', storm: true});
      const post = (x, z) => {const g = new THREE.Group(); cy(g, .16, .2, .6, '#d9542c', 0, .3, 0, 12); cy(g, .25, .25, .1, '#ffcf6a', 0, .62, 0, 12); g.position.set(x, G(x, z), z); scene.add(g); return warm(g);};
      const rope = () => {const g = new THREE.Group(); for (let i = 0; i < 4; i++) {const t = new THREE.Mesh(new THREE.TorusGeometry(.2 - i * .012, .03, 6, 18), M('#d8b878')); t.rotation.x = PI / 2; t.position.y = i * .055 - .08; g.add(t);} return g;};
      return chain(a, {at: {x: H[0], z: H[1]}, setup() {
        const old = man('hai', H[0] + 1.2, H[1] + .6), lamp = lantern(), pole = new THREE.Group(), px = H[0] + 2.6, pz = H[1] + 1.5; lamp.userData.lit(1); cy(pole, .05, .07, 3.9, '#8a5230', 0, 1.95, 0, 10); bx(pole, .8, .06, .06, '#8a5230', -.36, 3.82, 0); pole.position.set(px, G(px, pz), pz); warm(pole); scene.add(pole); lamp.position.set(-.7, 3.2, 0); pole.add(lamp);   // 灯笼挂在竹竿上，高过镜头
        const w = {tied: 0, dead: false, boats: SPOT.boats.map(([x0, z0], i) => {
          const [x, z] = clearOf(x0, z0, 6); let nx = 0, nz = 1, hit = false;   // 船停在水那一侧：往四周找最近的水面
          for (let r = 2; r < 12 && !hit; r++) for (let q = 0; q < 24 && !hit; q++) {const c = Math.cos(q / 12 * PI), s = Math.sin(q / 12 * PI); if (wet(x + c * r, z + s * r) && wet(x + c * (r + 5), z + s * (r + 5))) {nx = c; nz = s; hit = true;}}
          const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.rotation.y = Math.atan2(-nz, nx); scene.add(g); loadBoat().then(m => {if (m && !w.dead) g.add(m);}).catch(() => {});
          const ln = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1, 6), M('#d8b878')); ln.visible = false; scene.add(ln);
          const lp = lantern(); lp.userData.lit(1); lp.position.set(0, 2.7, 0); g.add(lp); return {i, x, z, nx, nz, g, ln, lp, p: post(x, z), st: 0, ph: i * 2.1, off: 0};}),
        tick(dt, p) {
          face(old, p.x, p.z);
          for (const b of w.boats) {
            const tied = b.st === 3; b.off = tied ? .4 : 1.6 + 1.5 * Math.sin(w.t * .9 + b.ph); const d = 5.2 + b.off;
            b.g.position.set(b.x + b.nx * d, .35 + Math.sin(w.t * 1.7 + b.ph) * (tied ? .12 : .32), b.z + b.nz * d); b.g.rotation.z = Math.sin(w.t * 1.3 + b.ph) * (tied ? .04 : .12); b.g.rotation.x = Math.sin(w.t * 1.1 + b.ph) * .03;
            if (b.st) {const A = new THREE.Vector3(b.x, b.p.position.y + .55, b.z), E = new THREE.Vector3(b.g.position.x - b.nx * 1.6, b.g.position.y + 1.1, b.g.position.z - b.nz * 1.6), D = E.sub(A); b.ln.visible = true; b.ln.position.copy(A).addScaledVector(D, .5); b.ln.scale.set(1, D.length(), 1); b.ln.quaternion.setFromUnitVectors(UP, D.normalize());}
          }
        },
        stop() {w.dead = true; un(); wipe(old); wipe(pole); for (const b of w.boats) {wipe(b.p); wipe(b.lp); scene.remove(b.g); wipe(b.ln);}}}; return w;
      }, steps: [
        {hint: '找海生伯拿缆绳', opts: () => [{x: H[0] + 1.2, z: H[1] + .6, r: 3.4, t: '拿一捆缆绳', f(w) {w.carry(rope()); w.got = true; st.say({who: 'hai', text: '先套桩，再绕两圈。要等船晃过来的时候才拉得紧！', ms: 6});}}], done: w => w.got},
        {hint: w => `把三条船系牢（${w.tied} / 3）`, opts: w => w.boats.filter(b => b.st < 3).map(b => ({x: b.x, z: b.z, r: 3, n: `第 ${b.i + 1} 条船`, t: ['把绳头套上桩', '绕两圈', b.off < 1.1 ? '船靠过来了，拉紧！' : '等船晃过来……'][b.st], s: b.st === 2 ? '船离岸近的时候按 F' : '',
          f(w) {
            if (b.st < 2) {b.st++; return;} if (b.off >= 1.1) {st.say({who: 'me', text: '绳子滑了一截。等船靠过来再拉。', ms: 2.5}); return;}
            b.st = 3; w.tied++; st.say({who: 'hai', text: ['好！这条稳了。', '手脚真快，还有一条！', '都系牢了，快过来躲雨！'][w.tied - 1], ms: 3.5});
          }})), done: w => w.tied === 3},
        {hint: '回到海生伯那里，喝口姜茶', start: w => w.carry(null), opts: () => [{x: H[0] + 1.2, z: H[1] + .6, r: 3.6, t: '喝一碗姜茶', f(w) {w.drunk = true;}}], done: w => w.drunk},
      ]});
    }};

  // =================== 第六章：台风夜送三碗粥 ===================
  SC.scenes.storm_meals = {r: 22, at: () => ({x: SPOT.hut[0], z: SPOT.hut[1], n: '沙坡尾 · 阿财伯的粥锅'}),
    start(a) {
      const H = clearOf(...SPOT.hut, 10), un = mood({tod: 'night', storm: true}), FOLK = [['hai', '下这么大还跑来……快进来擦一擦。', '一碗咸粥', '#f0dcae'], ['ma', '是阿财的手艺，闻就知道了。', '一碗白粥', '#fbf6e8'], ['girl', '灯刚刚灭了，我正害怕呢。谢谢你！', '一碗加蛋的粥', '#ffd98a']];
      return chain(a, {at: {x: H[0], z: H[1]}, setup() {
        const cook = man('cai', H[0] + 1.1, H[1] + .7), pot = new THREE.Group(), lamp = lantern(), y = G(...H); cy(pot, .34, .3, .3, '#5a616c', 0, .95, 0, 18); bx(pot, 1.3, .8, .7, '#a8744a', 0, .4, 0); pot.position.set(H[0] + 1.9, y, H[1] - .2); scene.add(pot); lamp.userData.lit(1); lamp.position.set(H[0] + 1.9, y + 2.1, H[1] - .2); scene.add(lamp);
        const w = {sent: 0, hand: null, doors: SPOT.home.map(([x0, z0, n, w], i) => {const [x, z] = clearOf(x0, z0, 8), l = lantern(); l.position.set(x + w * .7, G(x, z) + 2.2, z - .6); l.userData.lit(.7); scene.add(l); const spot = [[0, -1.3], [0, 1.3], [-w * 1.3, 0]].map(([a, b]) => [x + a, z + b]).find(([X, Z]) => !ctx.blocked?.(X, Z, G(X, Z) + .5)) || [x, z]; return {i, x, z, n, l, spot, st: 0, g: null};}),
          tick(dt, p) {face(cook, p.x, p.z); for (const d of w.doors) {if (d.g) face(d.g, p.x, p.z); d.l.rotation.z = Math.sin(w.t * 3 + d.i) * .18;}},
          stop() {un(); wipe(cook); wipe(pot); wipe(lamp); for (const d of w.doors) {wipe(d.l); if (d.g) wipe(d.g);}}}; return w;
      }, steps: [
        {hint: w => w.hand ? `趁热送到${w.hand.n}家，门口挂着灯笼` : `回粥锅边端粥（送了 ${w.sent} / 3）`,
          opts: w => {
            if (!w.hand) return [{x: H[0] + 1.1, z: H[1] + .7, r: 3.4, t: '端' + FOLK[w.sent][2], s: '送给' + w.doors[w.sent].n, f(w) {w.hand = w.doors[w.sent]; w.carry(bowl(FOLK[w.sent][3])); if (!w.sent) st.say({who: 'cai', text: '三户都在坞边，门口我挂了灯笼。地滑，别跑太急。', ms: 5});}}];
            const d = w.hand; return [{x: d.x, z: d.z, r: 3, n: d.n + '家', t: d.st ? '把粥递过去' : '敲门', f(w) {
              if (!d.st) {d.st = 1; d.g = warm(man(FOLK[d.i][0], ...d.spot)); limb(d.g, 'arms', 0, -1.3); limb(d.g, 'arms', 1, -1.3); return;}
              w.carry(null); w.hand = null; w.sent++; d.l.userData.lit(1.3); limb(d.g, 'arms', 0, -.5); limb(d.g, 'arms', 1, -.5); st.say({who: 'me', text: `${d.n}：「${FOLK[d.i][1]}」`, ms: 4});}}];
          }, done: w => w.sent === 3},
        {hint: '跟阿财伯说一声，都送到了', opts: () => [{x: H[0] + 1.1, z: H[1] + .7, r: 3.6, t: '都送到了', f(w) {w.ok = true;}}], done: w => w.ok},
      ]});
    }};
  // 第六章末：天亮风停，从船舱里翻出来的旧照片
  end('after_storm', {title: '风停了', tod: 'dawn', dur: 22, song: 'isle', songAt: 34, fov: 44, near: {x: SPOT.wall[0], z: SPOT.wall[1]}, subs: [[2, '天亮了，海平得像没有来过风。'], [9.5, '照片上的阿嬷，比我现在还年轻。'], [16, '背面写着：等船的人，别怕风。']],
    setup() {
      const [x, z] = clearOf(...SPOT.wall, 12), y = G(x, z); let yaw = 0, bv = -1;   // 面朝最开阔的海
      for (let i = 0; i < 24; i++) {const a = i / 12 * PI; let v = 0; for (let d = 20; d < 620; d += 40) if (ctx.ground(x + Math.sin(a) * d, z + Math.cos(a) * d) < .2) v++; if (v > bv) {bv = v; yaw = a;}}
      const s = Math.sin(yaw), c = Math.cos(yaw), me = meDoll(x, y, z, yaw), old = man('hai', x + c * 1.1, z - s * 1.1, yaw), ph = document.createElement('div'); ph.id = 'stPhoto'; ph.innerHTML = '<img src="../assets/ui/story/old_photo.webp" alt="年轻时的阿嬷站在船边">'; document.body.appendChild(ph);
      return {tick(t) {limb(old, 'arms', 1, -1.25 * ease((t - 6) / 1.5)); limb(me, 'arms', 0, -1.25 * ease((t - 8) / 1.2)); ph.classList.toggle('on', t > 8.6 && t < 20.4);},
        camera(t, u, eye, look) {const q = ease(u), b = 4.6 + q * 5, o = 1.8 - q; eye.set(x - s * b - c * o, y + 1.9 + q * 3, z - c * b + s * o); look.set(x + s * 8 + c * .5, y + 1.5 + q * .9, z + c * 8 - s * .5);}, stop() {wipe(me); wipe(old); ph.remove();}};
    }});

  // =================== 第七章：开张那一天 ===================
  const shopAt = () => {const [x, z] = clearOf(...SPOT.shop, 10), A = SC.tuneARC, yaw = Math.atan2(A.b[0] - A.a[0], A.b[1] - A.a[1]); return {x, z, yaw, at: (f, r) => [x + Math.sin(yaw) * f + Math.cos(yaw) * r, z + Math.cos(yaw) * f - Math.sin(yaw) * r]};};
  const FLOWER = ['#f06a8a', '#ff9d4a', '#e0487c', '#ffcf4a', '#f2789f', '#ff7f5a'], WARE = ['沙茶面', '白灼虾', '馅饼'];
  SC.scenes.shop_opening = {r: 26, at() {const S = shopAt(); return {x: S.x, z: S.z, n: '中山路 · 新店门口'};},
    start(a) {
      const S = shopAt(), pile = S.at(2.4, 3.4), y = G(S.x, S.z), want = [1, 0, 2], WHO = [['lin', '林阿姨', '来一盘会跳的，海里的。'], ['chen', '老陈', '开了一夜车，要一碗热汤的。'], ['cai', '阿财伯', '牙口不好啦，给我一块甜的、酥的。']];
      return chain(a, {at: {x: S.x, z: S.z}, setup() {
        const shop = stall(), red = new THREE.Group(), heap = basket(FLOWER[0]); shop.position.set(S.x, y, S.z); shop.rotation.y = S.yaw; scene.add(shop); bx(red, 2.8, .84, .06, '#d8322a', 0, 0, 0); red.position.set(0, 2.98, -.3); shop.add(red);
        heap.position.set(pile[0], G(...pile), pile[1]); heap.rotation.y = S.yaw; scene.add(heap); WARE.forEach((n, i) => {const d = dish(i); d.position.set(-1 + i, 1, .1); shop.add(d);});
        const w = {put: 0, open: false, served: 0, hold: -1, fl: [], men: [], shop, heap, tick(dt) {
            if (w.open && red.parent) {red.position.y -= dt * 1.6; red.rotation.x += dt; if (red.position.y < .6) red.removeFromParent();}
            for (const g of w.men) {const q = g.to, b = g.g, d = Math.hypot(q[0] - b.position.x, q[1] - b.position.z);
              if (d > .15) {const v = Math.min(d, 2.2 * dt), x = b.position.x + (q[0] - b.position.x) / d * v, z = b.position.z + (q[1] - b.position.z) / d * v; b.position.set(x, G(x, z), z); face(b, ...q); stride(b, w.t, .9);}
              else {g.here = true; stride(b, 0, 0); face(b, S.x, S.z); if (g.fed) {const c = Math.sin(w.t * 9 + g.i) * .2; limb(b, 'arms', 0, -1.2 + c); limb(b, 'arms', 1, -1.2 - c);}}}
          }, stop() {wipe(shop); wipe(heap); w.fl.forEach(wipe); w.men.forEach(g => wipe(g.g));}}; return w;
      }, steps: [
        {hint: w => w.hold === 9 ? '摆到店门口的空位上' : `把街坊送的花篮搬到店门口（${w.put} / 3）`, opts: w => {
          if (w.hold !== 9) return [{x: pile[0], z: pile[1], t: '搬一个花篮', f(w) {const b = basket(FLOWER[w.put]), g = new THREE.Group(); b.scale.setScalar(.75); b.position.y = -.7; g.add(b); w.carry(g); w.hold = 9; if (w.put === 2) w.heap.visible = false;}}];
          const [x, z] = S.at(1.1, [-2.6, 2.6, -3.6][w.put]); return [{x, z, t: '摆在这里', f(w) {w.carry(null); w.hold = -1; const b = basket(FLOWER[w.put]); b.position.set(x, G(x, z), z); b.rotation.y = S.yaw; scene.add(b); w.fl.push(b); w.put++;}}];}, done: w => w.put === 3},
        {hint: '把招牌上的红布揭下来', opts: () => {const [x, z] = S.at(1.4, 0); return [{x, z, r: 2.8, t: '揭红布', f(w) {
          w.open = true; w.shop.userData.lit(1); WHO.forEach(([kk, n, say], i) => {const g = man(kk, ...clearOf(...S.at(15, -4 + i * 4), 6)); w.men.push({i, n, say, kk, g, to: S.at(2.9, -1.7 + i * 1.7)});}); st.say({who: 'cai', text: '开张大吉！街坊都来了，老板快招呼！', ms: 4});}}];}, done: w => w.open},
        {hint: w => {const g = w.men[w.served]; return !g ? '' : !g.ask ? `招呼${g.n}（${w.served} / 3）` : w.hold >= 0 ? `把${WARE[w.hold]}端给${g.n}` : g.miss ? `${g.n}要的是${WARE[want[g.i]]}，到柜台上端` : `到柜台上找${g.n}要的那一份`;}, opts: w => {
          const g = w.men[w.served]; if (!g) return []; const at = {x: g.g.position.x, z: g.g.position.z, r: 2.2, n: g.n};
          if (!g.ask) return g.here ? [{...at, t: '问问' + g.n + '要什么', f() {g.ask = true; st.say({who: g.kk, text: g.say, ms: 6});}}] : [];
          if (w.hold < 0) return WARE.map((n, i) => {const [x, z] = S.at(.95, -1.15 + i * 1.15); return {x, z, r: 1.5, n: '柜台', low: g.miss && i !== want[g.i] ? 900 : 0, t: '端' + n, f(w) {w.carry(dish(i)); w.hold = i;}};});
          return [{...at, t: '端给' + g.n, f(w) {
            w.carry(null); const h = w.hold; w.hold = -1; if (h !== want[w.served]) {g.miss = true; st.say({who: g.kk, text: '好像不是这个。' + g.say, ms: 5}); return;}
            g.fed = true; w.served++; st.say({who: g.kk, text: ['新鲜！以后我天天来。', '一口下去，精神了。', '甜而不腻，好手艺。'][g.i], ms: 3.5});}}];}, done: w => w.served === 3},
      ]});
    }};
  end('shop_opening', {title: '开张大吉', tod: 'dusk', dur: 21, song: 'street', songAt: 24, fov: 44, near: {x: SPOT.shop[0], z: SPOT.shop[1]}, subs: [[2, '花篮从店门口，一直排到巷口。'], [11, '阿嬷，招牌上是你的名字。']],
    setup() {
      const S = shopAt(), g = stall(), out = [g], y = G(S.x, S.z); g.position.set(S.x, y, S.z); g.rotation.y = S.yaw; g.userData.lit(1); scene.add(g); WARE.forEach((n, i) => {const d = dish(i); d.position.set(-1 + i, 1, .1); g.add(d);});
      for (let i = 0; i < 12; i++) {const [x, z] = S.at(1.2 + i * 1.9, (i % 2 ? 1 : -1) * (2.9 + (i % 3) * .15)), b = basket(FLOWER[i % 6]); b.position.set(x, G(x, z), z); b.rotation.y = S.yaw; scene.add(b); out.push(b);}
      const men = ['lin', 'chen', 'cai', 'hai', 'qin', 'min', 'zhou', 'shen'].map((n, i) => {const [x, z] = S.at(3 + (i % 3) * 1.2, -2.1 + (i % 4) * 1.4), m = man(n, x, z); face(m, S.x, S.z); out.push(m); return m;}), [mx, mz] = S.at(1, 0), me = meDoll(mx, G(mx, mz), mz, S.yaw); out.push(me);
      return {tick(t) {men.forEach((m, i) => {const c = Math.sin(t * 10 + i) * .22; limb(m, 'arms', 0, -1.2 + c); limb(m, 'arms', 1, -1.2 - c); m.position.y = G(m.position.x, m.position.z) + Math.max(0, Math.sin(t * 5 + i * 1.3)) * .06;}); limb(me, 'arms', 1, -2.7 + Math.sin(t * 6) * .3);},
        camera(t, u, eye, look) {const q = ease(u), [x, z] = S.at(7 + q * 15, 2.4 - q * 2.4); eye.set(x, y + 1.7 + q * 2.6, z); look.set(S.x, y + 1.7 - q * .2, S.z);}, stop() {out.forEach(wipe);}};
    }});

  // =================== 终章：请大家来博饼 ===================
  function rank(d) {
    const c = [0, 0, 0, 0, 0, 0, 0], x = [1, 2, 3, 5, 6]; d.forEach(v => c[v]++);
    if (c[4] === 4 && c[1] === 2) return [12, '状元插金花']; if (c[4] >= 5) return [10, '五红']; if (x.some(v => c[v] >= 5)) return [9, '五子登科']; if (c[4] === 4) return [8, '状元']; if (c.slice(1).every(v => v === 1)) return [6, '对堂'];
    if (c[4] === 3) return [5, '三红']; if (x.some(v => c[v] === 4)) return [4, '四进']; if (c[4] === 2) return [3, '二举']; if (c[4] === 1) return [2, '一秀']; return [0, '没有饼'];
  }
  const PIP = {1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9]}, die = v => `<i class="${v === 1 || v === 4 ? 'r' : ''}${v === 1 ? ' r1' : ''}">${PIP[v].map(n => `<b style="grid-area:${Math.ceil(n / 3)}/${(n - 1) % 3 + 1}"></b>`).join('')}</i>`;
  const rnd = () => Array.from({length: 6}, () => 1 + Math.floor(Math.random() * 6)), fair = () => {let d; do d = rnd(); while (rank(d)[0] >= 12); return d;};   // 状元插金花留给最后一把的林阿姨
  SC.scenes.bobing_home = {r: 24, at() {const [x, z] = clearOf(...SPOT.bob, 20); return {x, z, n: '双子塔下 · 博饼的圆桌'};},
    start(a) {
      const T = clearOf(...SPOT.bob, 20), un = mood({tod: 'dusk'}), CREW = [['hai', '海生伯'], ['cai', '阿财伯'], ['chen', '老陈'], ['lin', '林阿姨']];
      return chain(a, {at: {x: T[0], z: T[1]}, setup() {
        const y = G(...T), tb = table(); tb.scale.setScalar(1.25); tb.position.set(T[0], y, T[1]); cy(tb, .34, .2, .16, '#d8322a', 0, .86, 0, 28); cy(tb, .3, .3, .02, '#fff3dc', 0, .94, 0, 28); scene.add(tb);
        const lamps = [-1, 1].map(s => {const l = lantern(); l.position.set(T[0] + s * 2.4, y + 2.3, T[1]); l.userData.lit(1); scene.add(l); return l;}), cubes = Array.from({length: 6}, () => bx(tb, .07, .07, .07, '#ffffff', 0, .99, 0));
        const men = CREW.map(([kk, n], i) => {const q = PI / 4 + i * PI / 2 - .5, x = T[0] + Math.cos(q) * 2.1, z = T[1] + Math.sin(q) * 2.1, g = man(kk, x, z); face(g, ...T); return {kk, n, g};}), box = document.createElement('div'); box.id = 'stDice'; box.style.display = 'none'; document.body.appendChild(box);
        // turn：-1 轮到玩家，0～3 轮到哪位街坊；每一把先转 1.3 秒，停下来给看 2 秒
        const w = {round: 0, turn: -1, roll: 0, wait: 0, flip: 0, mine: null, over: false,
          show(who, d, txt) {box.style.display = ''; box.innerHTML = `${esc(who)}<div class="d">${d.map(die).join('')}</div>${esc(txt)}`;}, cast(who, d) {w.who = who; w.d = d; w.roll = 1.3;},
          tick(dt) {
            const on = w.roll > 0; cubes.forEach((c, i) => {const q = i * 1.05 + (on ? w.t * 9 : 0), r = on ? .16 : .1; c.position.set(Math.cos(q) * r, .99 + (on ? Math.abs(Math.sin(w.t * 13 + i)) * .16 : 0), Math.sin(q) * r); if (on) c.rotation.set(w.t * 11 + i, w.t * 8, w.t * 9 + i);});
            if (on) {
              w.roll -= dt; w.flip -= dt; if (w.flip <= 0) {w.flip = .1; w.show(w.who, rnd(), '骰子在碗里转……');} if (w.roll > 0) return;
              const r = rank(w.d); w.show(w.who, w.d, r[0] ? `博到「${r[1]}」` : '这一把没有饼'); w.wait = 2;
              if (w.turn < 0) {if (!w.mine || r[0] > w.mine[0]) w.mine = r; w.round++; w.turn = 0;} else {limb(men[w.turn].g, 'arms', 0, 0); if (w.round === 3 && w.turn === 3) w.end = true; w.turn = w.turn === 3 ? -1 : w.turn + 1;}
            } else if (w.wait > 0) {
              w.wait -= dt; if (w.wait > 0) return; if (w.end) {w.over = true; men.forEach(m => {limb(m.g, 'arms', 0, -2.4); limb(m.g, 'arms', 1, -2.4);}); return;}
              if (w.turn >= 0) {const m = men[w.turn]; limb(m.g, 'arms', 0, -1.4); w.cast(m.n, w.round === 3 && w.turn === 3 ? [4, 4, 4, 4, 1, 1] : fair());}
            }
          }, stop() {un(); box.remove(); wipe(tb); lamps.forEach(wipe); men.forEach(m => wipe(m.g));}}; return w;
      }, steps: [
        {hint: w => w.turn < 0 && !(w.roll > 0) && !w.end ? `轮到你了，抓起六颗骰子（第 ${Math.min(3, w.round + 1)} / 3 轮）` : '看看大家的手气', auto: w => w.over,
          opts: w => w.turn < 0 && !(w.roll > 0) && w.round < 3 ? [{x: T[0], z: T[1], r: 4.2, t: '博一把', s: w.mine ? '目前最好：' + w.mine[1] : '四点红的越多越好', f(w) {w.wait = 0; w.cast('我', fair());}}] : [], done: () => false},
        {hint: '给林阿姨道个喜', start: () => st.say({who: 'lin', text: '状元插金花！我卖了三十年船票，头一回！', ms: 5}), opts: () => [{x: T[0], z: T[1], r: 5, t: '恭喜林阿姨', f(w) {w.ok = true;}}], done: w => w.ok},
      ]});
    }};

  // =================== 终章：画完最后一张明信片 ===================
  const TW = () => {const t = ctx.W?.towers || {x: -638, z: 514}; return [t.x, t.z];}, HIT = .05, FOV = 36;
  SC.scenes.last_postcard = {r: 26, at: () => ({x: SPOT.tower[0], z: SPOT.tower[1], n: '阿嬷当年站的地方'}),
    start(a) {
      const T = clearOf(...SPOT.tower, 14), un = mood({tod: 'night'}), v = new THREE.Vector3(), f = new THREE.Vector3(); let fr = null;
      const aim = () => {const [x, z] = TW(); camera.getWorldDirection(f); v.set(x, 150, z).sub(camera.position); if (f.dot(v) <= 0) return f.x * v.z - f.z * v.x > 0 ? 9 : -9; v.set(x, 150, z).project(camera); return v.x;};   // 双子塔在画面里偏左还是偏右
      return chain(a, {at: {x: T[0], z: T[1]}, setup() {
        const mk = new THREE.Group(); cy(mk, .55, .55, .03, '#ffe9a8', 0, .03, 0, 28); for (const s of [-1, 1]) {const q = bx(mk, .16, .03, .34, '#c9824e', s * .13, .06, 0); q.rotation.y = s * .12;} mk.position.set(T[0], G(...T), T[1]); scene.add(mk);
        const AV = ctx.avatar, third = AV?.third?.(), fov = v => {if (camera.fov !== v) {camera.fov = v; camera.updateProjectionMatrix();}}; let zoom = false;   // 取景时换成第一人称、镜头拉近，拍完换回来
        const w = {ok: 0, x: 9, paint: 0, frame() {zoom = true; AV?.setThird?.(false); const [x, z] = TW(), p = P(); p.yaw = Math.atan2(x - T[0], z - T[1]) - Math.atan(Math.tan(FOV / 360 * PI) * camera.aspect * .5); p.pitch = .1;}, tick(dt) {if (zoom && api.getMode() === 'walk') fov(FOV);if (fr && w.ok === 1) {w.x = aim(); fr.classList.toggle('ok', Math.abs(w.x) < HIT);} if (w.ok === 2 && (w.paint += dt) > 6.5) w.ok = 3;}, stop() {un(); wipe(mk); fr?.remove(); if (zoom) {zoom = false; fov(70); if (third) AV?.setThird?.(true);}}}; return w;
      }, steps: [
        {hint: '站到地上那双脚印上', opts: () => [{x: T[0], z: T[1], r: 1.8, t: '站到这里', s: '阿嬷当年就站在这', f(w) {
          w.ok = 1; w.frame(); fr = document.createElement('div'); fr.id = 'stFrame'; fr.innerHTML = '<svg viewBox="0 0 96 64"><path d="M40.500 46C40 30 40.500 18 45 11 47 16 47.300 24 47.300 30V46M48.700 46V28C48.700 20 49.500 13.500 52 9.500 54.300 15 55 24 55 32V46M6 46H90"/></svg>'; document.body.appendChild(fr);
          st.say({who: 'me', text: '把画框对准双子塔，就是她空着的那一面。', ms: 3.5});}}], done: w => w.ok >= 1},
        {hint: w => Math.abs(w.x) < HIT ? '对准了，按 F 拍下来' : Math.abs(w.x) > 1 ? `往${w.x > 0 ? '右' : '左'}转，双子塔在那边` : w.x > 0 ? '镜头再往右一点' : '镜头再往左一点', opts: w => [{x: T[0], z: T[1], r: 5, t: Math.abs(w.x) < HIT ? '就是这个角度，拍' : w.x > 0 ? '往右转一点，对准双子塔' : '往左转一点，对准双子塔', s: '移动鼠标转镜头', f(w) {
          if (Math.abs(w.x) >= HIT) return; snap(fr); fr.classList.add('shot'); const im = new Image(); im.alt = '画好的第八张明信片'; im.src = '../assets/ui/story/card_c8.webp'; fr.querySelector('svg').remove(); fr.appendChild(im); setTimeout(() => fr?.classList.add('draw'), 700);
          w.ok = 2; st.say({who: 'me', text: '颜色一点一点填上去。第八张，画好了。', ms: 6});}}], done: w => w.ok >= 2},
        {hint: w => w.ok === 3 ? '在背面写上一句话' : '看着颜色填满', opts: w => w.ok === 3 ? [{x: T[0], z: T[1], r: 8, t: '写上一句话', f(w) {w.ok = 4;}}] : [], done: w => w.ok === 4},
      ]});
    }};
  function snap(fr) {   // 把画框里的这一面截下来，贴进「阿嬷的画」第八页
    try {
      const cv = ctx.canvas || document.querySelector('canvas'), r = cv.getBoundingClientRect(), f = fr.getBoundingClientRect(), q = cv.width / r.width, c = document.createElement('canvas'); c.width = 320; c.height = 213;
      c.getContext('2d').drawImage(cv, (f.left - r.left) * q, (f.top - r.top) * q, f.width * q, f.height * q, 0, 0, 320, 213); ctx.story?.album?.stick('c8', c.toDataURL('image/jpeg', .8));
    } catch (e) {console.warn('第八张没贴上', e);}
  }
  end('finale', {title: '我到了，也住下来了', tod: 'night', dur: 26, song: 'sea', songAt: 40, fov: 34, near: {x: SPOT.tower[0], z: SPOT.tower[1]}, subs: [[2, '阿嬷，厦门我替你看过了。'], [9, () => ctx.story?.ending?.().line || '街坊都记得你的名字。'], [17, '我到了，也住下来了。', 7]],
    setup() {
      const [x, z] = clearOf(...SPOT.tower, 14), [tx, tz] = TW(), yaw = Math.atan2(tx - x, tz - z), s = Math.sin(yaw), c = Math.cos(yaw), y = G(x, z), at = (f, r) => [x + s * f - c * r, z + c * f + s * r];
      const out = ['lin', 'hai', 'cai', 'me', 'chen', 'qin', 'shen'].map((n, i) => {const [X, Z] = at(1 - Math.abs(i - 3) * .12, (i - 3) * 1.05); return warm(n === 'me' ? meDoll(X, G(X, Z), Z, yaw) : man(n, X, Z, yaw));});
      return {tick(t) {out.forEach((g, i) => {if (i === 3) limb(g, 'arms', 1, -2.6 * ease((t - 12) / 1.5) + (t > 13.5 ? Math.sin(t * 5) * .25 : 0)); else if (t > 14 + i * .3) limb(g, 'arms', i % 2, -2.5 + Math.sin(t * 5 + i) * .25);});},
        camera(t, u, eye, look) {const q = ease(u), [ex, ez] = at(-12 - q * 10, 2.2 - q * 2.2); eye.set(ex, y + 1.8 + q * .7, ez); look.set(x + s * 120, y + 17 + q * 4, z + c * 120);}, stop() {out.forEach(wipe);}};
    }});
  Object.assign(SC, {mood, spot2: SPOT, rank});
}
