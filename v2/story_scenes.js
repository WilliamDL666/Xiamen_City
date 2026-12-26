// 生图建模 12-17：主线专门的小任务（scenes）和章末场面（ends），由 story.js 加载。没写的 story.js 用占位，不会卡住
//   场面 15～25 秒：镜头慢慢走、一两句字幕，Esc 跳过，相册里能重看。天色只在演的时候换，演完还原，不动日期和天气
//   小任务：走、端、请、交，每步都有提示；中途走开 180 米就算先放下，回来按 F 重新开始
import {makeToy} from './toy.js?v=1012';
import {trim} from './sound_desk.js?v=1012';
import {makeStoryScenes2} from './story_scenes2.js?v=1012';

export function makeStoryScenes(ctx, api, st) {
  const {THREE, scene, camera} = ctx, {SC} = st, TOY = makeToy(THREE), PI = Math.PI, P = () => api.P || ctx.__P;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), ease = u => {u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u);};
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));
  const css = document.createElement('style');
  css.textContent = `#stFade{position:fixed;inset:0;z-index:40;background:#0d1322;opacity:0;pointer-events:none;transition:opacity .6s}#stFade.on{opacity:1}
#stFilm{position:fixed;inset:0;z-index:41;pointer-events:none;display:none}#stFilm.on{display:block}
#stFilm::before,#stFilm::after{content:'';position:absolute;left:0;right:0;height:8vh;background:#0d1322}#stFilm::before{top:0}#stFilm::after{bottom:0}
#stFilm i{position:absolute;inset:8vh 0;display:none}#stFilm[data-tint=dusk] i{display:block;background:linear-gradient(180deg,rgba(255,128,58,.3),rgba(255,172,84,.24) 45%,rgba(255,120,60,.06))}   /* 黄昏：叠一层晚霞色，不改天气 */
body.st-scene .xhint,body.st-scene #toast,body.st-scene #speed,body.st-scene #vehicleEnergy,body.st-scene #credit,body.st-scene #xmtut,body.st-scene #qdone,body.st-scene #gstamp{visibility:hidden!important}
#stFilm p{position:absolute;left:50%;bottom:calc(8vh + 22px);transform:translateX(-50%);margin:0;width:max-content;max-width:min(86vw,760px);text-align:center;color:#fff;font:800 22px/1.6 var(--ui-font,"Microsoft YaHei",sans-serif);text-shadow:0 2px 10px rgba(0,0,0,.75);opacity:0;transition:opacity .7s}#stFilm p.on{opacity:1}
#stFilm button{position:absolute;right:22px;top:calc(8vh + 16px);pointer-events:auto;border:0;border-radius:999px;padding:8px 16px;background:rgba(20,26,40,.6);color:#fff;font:800 13px var(--ui-font,"Microsoft YaHei",sans-serif);cursor:pointer}
@media (max-width:700px){#stFilm p{font-size:17px}}
body.st-task #nearbyShops,body.st-task #xent,body.st-task .xprompt:not(#stDo),body.st-task #gprompt,body.st-task .xhint,body.st-task .xfish-prompt{display:none!important}
#stSheet{position:fixed;left:16px;top:64px;z-index:9;width:220px;padding:12px;border-radius:18px;background:var(--ui-cream,#fff8ec);border:3px solid var(--ui-rim2,#f0d6b8);box-shadow:0 8px 24px rgba(30,40,70,.22);font:800 13px/1.5 var(--ui-font,"Microsoft YaHei",sans-serif);color:var(--ui-ink,#3a3f4b)}#stSheet canvas{display:block;width:100%;border-radius:10px;margin-top:6px}#stSheet>div+div:not(:empty){margin-top:10px}
@media (max-width:700px){#stSheet{width:130px;top:56px;left:8px;padding:8px;font-size:12px}}`;
  document.head.appendChild(css);
  const fade = document.createElement('div'); fade.id = 'stFade'; document.body.appendChild(fade);
  const film = document.createElement('div'); film.id = 'stFilm'; film.innerHTML = '<i></i><p></p><button type="button">Esc 跳过</button>'; document.body.appendChild(film);
  const sub = film.querySelector('p');

  // ---------------- 声音：用曲库里现有的曲子，跟着主音量；没开声音就安静地演 ----------------
  function tune(id, file, {at = 0, dur = 0, vol = .7} = {}) {
    const fa = ctx.fieldAudio, ac = fa?.context?.(); if (!ac) return {stop() {}, ok: false};
    const el = new Audio('../assets/media/' + file), g = ac.createGain(); let dead = false; g.gain.value = 0;
    ac.createMediaElementSource(el).connect(g).connect(fa.bus('music')); el.currentTime = at;
    el.play().then(() => {if (!dead) g.gain.setTargetAtTime(trim(id) * vol, ac.currentTime, .5);}).catch(() => {});
    const o = {ok: true, stop(s = .5) {if (dead) return; dead = true; g.gain.setTargetAtTime(0, ac.currentTime, s / 3); setTimeout(() => {el.pause(); el.removeAttribute('src'); g.disconnect();}, s * 1000 + 200);}};
    if (dur) setTimeout(() => o.stop(.8), dur * 1000); return o;
  }
  const SONG = {sea: ['lujiang', 'km-there-is-romance.mp3'], isle: ['gulangyu', 'km-island-meet-and-greet.mp3'], street: ['shacha', 'km-carefree.mp3'], ride: ['huandao', 'km-beachfront-celebration.mp3']};

  // ---------------- 放一段镜头 ----------------
  // o = {dur, tod, song, songAt, fov, near 镜头大概在哪（离玩家远要多等一会儿加载）, setup() → {tick(t, dt), camera(t, u, eye, look), stop()}, subs: [[秒, 句子]]}
  let playing = null, flying = null;
  // 俯瞰时主循环不走过场，这里自己走，把看的中心挪到镜头边上（城市按它加载），演完挪回去
  (ctx.onFrame = ctx.onFrame || []).push(dt => {if (!flying) return; if (ctx.cutscene !== flying.frame) {if (flying.t) api.controls.target.copy(flying.t); flying = null; return;} flying.frame(dt); if (api.controls && flying) {api.controls.target.copy(camera.position); api.controls.target.y = 0;}});
  let lastLoad = 0; try {new PerformanceObserver(() => {lastLoad = performance.now();}).observe({type: 'resource'});} catch (e) {}
  function shoot(o) {
    if (playing || ctx.cutscene) return false;
    const prev = {tod: ctx.getTod(), fov: camera.fov, p: camera.position.clone(), q: camera.quaternion.clone()}, eye = V(0, 0, 0), look = V(0, 0, 0);
    let t = -1, wait = 0, set = null, music = null, done = false, si = 0;
    const p = P(), far = o.near && p ? Math.hypot(p.x - o.near.x, p.z - o.near.z) : 0, hold = far > 900 ? 5 : far > 250 ? 3 : 1.2;
    const t0 = performance.now(), ready = h => {const n = performance.now(); return n - t0 > h * 1000 && (n - lastLoad > 900 || n - t0 > 7000);};   // 远处的街要现加载：等东西都下完再开拍，最多等 7 秒
    const end = () => {if (done) return; done = true; fade.classList.add('on'); music?.stop(1); setTimeout(close, 650);};
    function close() {
      removeEventListener('keydown', key, true); try {set?.stop?.();} catch (e) {console.error(e);}
      if (ctx.cutscene === frame) ctx.cutscene = null; camera.position.copy(prev.p); camera.quaternion.copy(prev.q); camera.fov = prev.fov; camera.updateProjectionMatrix();
      if (o.tod && ctx.getTod() === o.tod && prev.tod !== o.tod) ctx.setTod(prev.tod);
      film.classList.remove('on'); sub.classList.remove('on'); document.body.classList.remove('st-scene'); window.xmUI?.release?.('story'); playing = null; setTimeout(() => fade.classList.remove('on'), 120); o.then?.();
    }
    const key = e => {if (e.code === 'Escape') {e.preventDefault(); end();} e.stopImmediatePropagation();};
    function frame(dt) {
      if (t < 0) {wait += dt; if (wait < .65) return; if (!set) {try {if (o.tod && ctx.getTod() !== o.tod) ctx.setTod(o.tod); set = o.setup();} catch (e) {console.error('章末场面', e); close(); return;} camera.fov = o.fov || 42; camera.updateProjectionMatrix();}
        set.camera(0, 0, eye, look); camera.position.copy(eye); camera.lookAt(look); set.tick?.(0, dt); if (wait > .65 + hold && ready(hold)) {try {set.stop?.(); set = o.setup();} catch (e) {console.error('章末场面', e); close(); return;} set.camera(0, 0, eye, look); camera.position.copy(eye); camera.lookAt(look); t = 0; film.classList.add('on'); film.dataset.tint = o.tint || ''; fade.classList.remove('on'); if (o.song) music = tune(...SONG[o.song], {at: o.songAt || 0, vol: .8});} return;}
      t += dt; const u = Math.min(1, t / o.dur); set.tick?.(t, dt); set.camera(t, u, eye, look); camera.position.copy(eye); camera.lookAt(look);
      const s = o.subs[si]; if (s && t >= s[0]) {si++; sub.innerHTML = esc(typeof s[1] === 'function' ? s[1]() : s[1]); sub.classList.add('on'); frame.off = t + (s[2] || 5.5);} if (frame.off && t > frame.off) {frame.off = 0; sub.classList.remove('on');}
      if (u >= 1) end();
    }
    frame.focusCamera = true; addEventListener('keydown', key, true); film.querySelector('button').onclick = end;
    flying = api.getMode() === 'fly' ? {frame, t: api.controls?.target.clone()} : null;
    document.body.classList.add('st-scene'); window.xmUI?.hold?.('story'); fade.classList.add('on'); ctx.cutscene = frame; playing = {end}; return true;
  }

  // ---------------- 小道具 ----------------
  const mat = new Map(), M = (c, e = 0) => {const k = c + e; if (!mat.has(k)) mat.set(k, new THREE.MeshLambertMaterial(e ? {color: c, emissive: c, emissiveIntensity: e} : {color: c})); return mat.get(k);};
  const bx = (g, w, h, d, c, x, y, z) => {const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;};
  const cy = (g, r0, r1, h, c, x, y, z, n = 14) => {const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;};
  function wipe(o) {o.removeFromParent(); o.traverse(m => {if (m.geometry) m.geometry.dispose(); if (m.material && m.material.userData.own) {if (!m.material.userData.shared && m.material.map !== glowMap) m.material.map?.dispose(); m.material.dispose();}});}
  function table() {const g = new THREE.Group(); cy(g, .78, .78, .07, '#b5713f', 0, .74, 0, 24); cy(g, .09, .13, .7, '#8a5230', 0, .36, 0, 10); cy(g, .42, .46, .06, '#8a5230', 0, .03, 0, 14);
    for (let i = 0; i < 4; i++) {const a = i * PI / 2 + PI / 4, x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.25; cy(g, .2, .2, .05, '#e0554a', x, .45, z); for (const k of [-1, 1]) bx(g, .05, .43, .3, '#c5473d', x + k * .12, .22, z);} return g;}
  function dish(k) {
    const g = new THREE.Group();
    if (k === 0) {cy(g, .24, .15, .1, '#f7f3ea', 0, .05, 0, 20); cy(g, .21, .21, .03, '#d9752f', 0, .1, 0, 20); for (let i = 0; i < 4; i++) bx(g, .07, .04, .05, i % 2 ? '#ffd9a0' : '#f29a77', Math.cos(i * 1.7) * .1, .13, Math.sin(i * 1.7) * .1);}   // 沙茶面
    else if (k === 1) {cy(g, .25, .2, .04, '#e9f2f5', 0, .03, 0, 20); for (let i = 0; i < 6; i++) {const m = new THREE.Mesh(new THREE.TorusGeometry(.05, .022, 6, 10, 4.4), M('#f0764a')); m.position.set(Math.cos(i * 1.05) * .13, .08, Math.sin(i * 1.05) * .13); m.rotation.x = -PI / 2; m.rotation.z = i; g.add(m);}}   // 白灼虾
    else {cy(g, .22, .17, .05, '#fff5e2', 0, .03, 0, 20); for (let i = 0; i < 5; i++) {const a = i * 1.256; cy(g, .055, .06, .06, '#e9b45c', Math.cos(a) * .11, .085, Math.sin(a) * .11, 10);} cy(g, .055, .06, .06, '#f4cf7c', 0, .085, 0, 10);}   // 馅饼
    return g;
  }
  function lantern() {
    const g = new THREE.Group(), red = new THREE.MeshLambertMaterial({color: '#d8322a', emissive: '#ff5a2a', emissiveIntensity: 0}); red.userData.own = true;
    const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 20, 14), red); b.scale.y = .82; g.add(b); cy(g, .13, .13, .06, '#e8b64a', 0, .28, 0); cy(g, .13, .13, .06, '#e8b64a', 0, -.28, 0); cy(g, .012, .012, .34, '#8a5230', 0, .46, 0, 6); cy(g, .03, .06, .3, '#e8b64a', 0, -.46, 0, 8);
    const gm = new THREE.SpriteMaterial({map: glowTex(), color: '#ff9a4a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending}); gm.userData.own = true; const s = new THREE.Sprite(gm); s.scale.setScalar(2.6); g.add(s);
    let on = 0; const wp = new THREE.Vector3(); s.onBeforeRender = (r, sc, cam) => {const d = wp.setFromMatrixPosition(s.matrixWorld).distanceTo(cam.position), q = Math.min(1, Math.max(0, (d - 1.6) / 4)); gm.opacity = on * .75 * q * q * (3 - 2 * q);};   // 镜头贴近时光晕变淡，免得整个画面糊成橙色
    g.userData.lit = v => {red.emissiveIntensity = v * 1.1; on = v; gm.opacity = v * .75;}; return g;
  }
  let glowMap = null; const glowTex = () => glowMap ??= makeGlow();
  function makeGlow() {const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,220,170,.35)'); g.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);}
  // 场面里的小人：自己的样子跟着玩家现在的形象
  function doll(look, x, y, z, yaw) {const g = TOY.chibi(look); g.position.set(x, y, z); g.rotation.y = yaw; g.traverse(m => {if (m.isMesh) m.castShadow = true;}); scene.add(g); return g;}
  const meDoll = (x, y, z, yaw) => doll(Object.assign({}, ctx.avatar?.get?.() || {}, {av: 1}), x, y, z, yaw);
  // 晚上人像被街灯照着：把小人的底色提亮、带一点暖（不加真灯，免得全城材质重新编译）
  const warm = g => {g.traverse(m => {
    if (!m.isMesh || !m.material?.color) return; const M = m.material = m.material.clone(); M.userData = {own: true, shared: true}; M.color.multiplyScalar(1.25);
    if (M.vertexColors) {M.onBeforeCompile = s => {s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * vec3(.42, .36, .28);');}; M.customProgramCacheKey = () => 'stWarm';}   // 小人的颜色写在顶点上
    else if (M.emissive) {M.emissive.copy(M.color).multiplyScalar(.36); if (M.map) M.emissiveMap = M.map;}
  }); return g;};
  const LOOK = {hai: {shirt: '#35597c', pants: '#4a4436', hairStyle: 'elder', hair: '#e2e2de', age: 'elder'}, cai: {shirt: '#6f8a5a', pants: '#3a3a3a', hairStyle: 'elder', hair: '#cfcfcf', age: 'elder'}, chen: {shirt: '#3d6f9f', pants: '#2f3440', hair: '#2a2420'}, pian: {shirt: '#5b5348', pants: '#33302c', hairStyle: 'elder', hair: '#b9b6b0', age: 'elder'}, lin: {shirt: '#16a6a0', pants: '#39424f', hair: '#2a1f1c'}};
  const limb = (g, k, i, x) => {const a = g.userData[k]?.[i]; if (a) a.rotation.x = x;};
  const stride = (g, t, v = 1) => {const s = Math.sin(t * 8.2) * .5 * v; limb(g, 'legs', 0, s); limb(g, 'legs', 1, -s); limb(g, 'arms', 0, -s * .8); limb(g, 'arms', 1, s * .8);};
  const G = (x, z) => {let h = Math.max(ctx.ground(x, z), 0); for (const s of ctx.surfaces || []) {const y = s(x, z, h + 2); if (y != null && y > h && y < h + 2.2) h = y;} return h;};
  const clearOf = (x, z, r = 12) => {for (let d = 0; d <= r; d += 1.2) for (let a = 0; a < 12; a++) {const nx = x + Math.cos(a / 6 * PI) * d, nz = z + Math.sin(a / 6 * PI) * d, g = G(nx, nz); if (g > .3 && !ctx.blocked?.(nx, nz, g + .5)) return [nx, nz]; if (!d) break;} return [x, z];};

  // 从一点走直线能走到的 n 个地方，尽量远、尽量散开（街坊站这里，不会站到坞对岸去）
  function around(x, z, n, far) {
    const c = []; for (let a = 0; a < 36; a++) {const s = Math.sin(a / 18 * PI), k = Math.cos(a / 18 * PI); let d = 1; while (d < far && G(x + s * d, z + k * d) > .3 && !ctx.blocked?.(x + s * d, z + k * d, G(x + s * d, z + k * d) + .5)) d += .7; c.push([a, Math.max(3, d - 1.5)]);}
    const out = []; while (out.length < n) {let b = null, bv = -1; for (const [a, d] of c) {const gap = Math.min(18, ...out.map(o => {const q = Math.abs(o[0] - a); return Math.min(q, 36 - q);})), v = d * (.35 + gap / 18); if (gap > 0 && v > bv) {bv = v; b = [a, d];}} out.push(b);}
    return out.map(([a, d]) => [x + Math.sin(a / 18 * PI) * d, z + Math.cos(a / 18 * PI) * d]);
  }
  // =================== 章末场面 ===================
  const end = (id, o) => {SC.ends[id] = Object.assign({title: o.title, tod: o.tod}, {play: then => shoot(Object.assign({}, o, {then}))});};
  function boatLights(m) {
    // 船上挂灯：两边船舷、船篷下一串暖灯，船舱里透出光（船身约 34×8.7 米，船头朝 +x），演完拆掉
    const li = new THREE.Group(), tex = glowTex(), bulb = new THREE.MeshBasicMaterial({color: '#ffe0a0', fog: false}); bulb.userData.own = true;
    const geo = new THREE.SphereGeometry(.11, 8, 6), glow = (x, y, z, k, o, c = '#ffb45c') => {const sm = new THREE.SpriteMaterial({map: tex, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending}), q = new THREE.Sprite(sm); sm.userData.own = true; q.position.set(x, y, z); q.scale.setScalar(k); li.add(q);};
    for (const z of [-3.9, 3.9]) for (let x = -12; x <= 9; x += 1.5) {const b = new THREE.Mesh(geo, bulb); b.position.set(x, 5.1 - Math.sin((x + 12) / 1.5 * 1.57) ** 2 * .12, z); li.add(b); glow(x, 5.1, z, 1.5, .55);}
    for (let x = -10; x <= 7; x += 3.4) glow(x, 3.4, 0, 6.5, .42, '#ffa64a'); glow(1, 7.4, 0, 5, .35, '#ffcf8a'); glow(0, 12, 0, 1.6, .8, '#fff0c8'); for (let x = -12; x <= 12; x += 4) for (const z of [-5.4, 5.4]) glow(x, -.6, z, 5, .22, '#ff9a44');
    m.add(li); return li;
  }
  // 把一条闲着的渡轮调到「phase 从 a 变到 b」之前 lead 秒，返回还原的函数
  function cueBoat(a, b, lead) {
    const F = ctx._ferry, free = F?.boats?.find(o => o !== F.ride?.o); if (!free) throw new Error('没有渡轮');
    const ph0 = free.ph; let best = ph0; for (let k = 0; k < 4000; k++) {free.ph = ph0 + k * .5; if (F.phase(free) === a) {free.ph += .5; if (F.phase(free) === b) {best = free.ph - lead; break;}}} free.ph = best; return {free, undo() {free.ph = ph0;}};
  }
  // 第一章：入夜的渡轮亮着灯离岸
  end('night_ferry', {title: '入夜的渡轮', tod: 'night', dur: 21, song: 'sea', songAt: 10, fov: 40, near: {x: -2209, z: -1590}, subs: [[2, '第一天的晚上，最后几班船还在来回。'], [11.5, '阿嬷，我看到你画里的那条船了。']],
    setup() {
      const {free, undo} = cueBoat(0, 1, 0);   // 刚要开
      const m = free.m, li = boatLights(m); const m0 = m.position.clone(), h = m.rotation.y, f = [Math.cos(h), -Math.sin(h)], w = [f[1], -f[0]], sd = w[0] < 0 ? 1 : -1;   // f 船头方向，w 朝江心那一侧
      return {camera(t, u, eye, look) {const k = ease(u), a = 30 + k * 34, o = (30 - k * 8) * sd; eye.set(m0.x + f[0] * a + w[0] * o, 3.2 + k * 8, m0.z + f[1] * a + w[1] * o); look.set(m.position.x + f[0] * k * 6, 5 - k * 1, m.position.z + f[1] * k * 6);}, stop() {undo(); wipe(li);}};
    }});
  // 第二章：领到工钱，走过亮着灯的骑楼
  const ARC = {a: [-1500, -1502], b: [-1460, -1506.5]};   // 中山路步行街街心，骑楼和灯笼都在两边
  end('first_pay', {title: '第一笔工钱', tod: 'night', dur: 19, song: 'street', songAt: 9, fov: 44, near: {x: ARC.a[0], z: ARC.a[1]}, subs: [[2, '口袋里有了自己挣的钱，走路都轻一点。'], [10.5, '骑楼的灯，一盏接着一盏。']],
    setup() {
      const [ax, az] = ARC.a, [bx1, bz] = ARC.b, L = Math.hypot(bx1 - ax, bz - az), d = [(bx1 - ax) / L, (bz - az) / L], n = [-d[1], d[0]], yaw = Math.atan2(d[0], d[1]), me = warm(meDoll(ax, G(ax, az), az, yaw)), v = 1.35;
      return {tick(t) {const s = t * v, x = ax + d[0] * s, z = az + d[1] * s; me.position.set(x, G(x, z) + Math.abs(Math.sin(t * 8.2)) * .03, z); stride(me, t, .8);},
        camera(t, u, eye, look) {const s = t * v, x = ax + d[0] * s, z = az + d[1] * s, k = ease(u), f = 4 + k * 2.6; eye.set(x + d[0] * f + n[0] * (1.5 - k * 2.4), G(x, z) + 1.35 + k * .9, z + d[1] * f + n[1] * (1.5 - k * 2.4)); look.set(x, G(x, z) + 1.3 + k * .55, z);}, stop() {wipe(me);}};
    }});
  // 第三章：街坊送来的灯笼挂上、亮起
  const door = () => {const h = ctx.homes?.HOMES?.find(o => o.id === 'bnb')?.door || {x: -694.5, z: 260.3, yaw: 1.07}; return {x: h.x, z: h.z, nx: -Math.sin(h.yaw), nz: -Math.cos(h.yaw)};};   // n 朝街
  end('lantern', {title: '门口的灯笼', tod: 'dusk', dur: 20, song: 'isle', songAt: 10, fov: 42, near: {x: -694, z: 261}, subs: [[2, '阿财伯说，新家门口要有一盏亮的。'], [11.5, '灯一亮，这里就算有人住了。']],
    setup() {
      const D = door(), s = [-D.nz, D.nx], at = (f, r) => [D.x + D.nx * f + s[0] * r, D.z + D.nz * f + s[1] * r], y0 = G(D.x, D.z), face = Math.atan2(-D.nx, -D.nz), men = [];
      const add = (g, f, r, turn = 0) => {const [x, z] = at(f, r); g.position.set(x, G(x, z), z); g.rotation.y = face + turn; men.push(g); return g;};
      add(meDoll(0, 0, 0, 0), 2.3, -.5, .1); add(doll(LOOK.cai, 0, 0, 0, 0), 1.9, 1, -.35); add(doll(LOOK.hai, 0, 0, 0, 0), 3, 1.9, -.45); add(doll(LOOK.chen, 0, 0, 0, 0), 3, -1.7, .4);
      const lp = lantern(), [lx, lz] = at(.35, .9); scene.add(lp);
      return {tick(t) {const up = ease((t - 2.5) / 4.5); lp.position.set(lx, y0 + 1.25 + up * 1.35, lz); lp.rotation.z = Math.sin(t * 1.7) * .05 * (1 - up * .5); lp.userData.lit(ease((t - 8.4) / 1.4)); const ar = t < 7.2 ? -2.2 * ease((t - 2) / 1.5) : -2.2 * (1 - ease((t - 7.2) / 1)); limb(men[1], 'arms', 0, ar); limb(men[1], 'arms', 1, ar);
          if (t > 9) for (const i of [0, 2, 3]) {const c = Math.sin(t * 11 + i) * .22; limb(men[i], 'arms', 0, -1.15 + c); limb(men[i], 'arms', 1, -1.15 - c);}},
        camera(t, u, eye, look) {const k = ease(u), [x, z] = at(7.6 - k * 1.5, -3.6 + k * 4.2), [tx, tz] = at(.9, .2); eye.set(x, y0 + 1.9 + k * .5, z); look.set(tx, y0 + 1.5 + k * .45, tz);}, stop() {men.forEach(wipe); wipe(lp);}};
    }});
  // 第四章：黄昏的岛，琴声和归船
  end('island_dusk', {title: '黄昏的岛', tod: 'dusk', tint: 'dusk', dur: 22, song: 'sea', songAt: 30, fov: 46, near: {x: -2812, z: -180}, subs: [[2, '太阳下去的时候，岛上的琴声就近了。'], [12, '原来坐船的人，也都听见过这一段。']],
    setup() {
      const c = [-2812, -180], top = Math.max(60, G(...c) + 26), {free, undo} = cueBoat(1, 2, 30), m = free.m, li = boatLights(m); let a0 = null;
      return {camera(t, u, eye, look) {
        if (t < 10.5) {const k = ease(t / 10.5), a = 2.5 - k * .38; eye.set(c[0] + Math.cos(a) * (150 - k * 26), top + 8 + k * 10, c[1] + Math.sin(a) * (150 - k * 26)); look.set(c[0] + 60 - k * 20, 36 - k * 6, c[1] - 120 + k * 30); return;}   // 先看岛和日光岩
        if (!a0) {const h = m.rotation.y, f = [Math.cos(h), -Math.sin(h)]; a0 = {p: m.position.clone(), f, w: [f[1], -f[0]]};}                                   // 再看回岛的船：在船后侧面，船头朝着岛
        const k = ease((t - 10.5) / 11.5), b = -52 + k * 12, o = 30 - k * 12; eye.set(a0.p.x + a0.f[0] * b + a0.w[0] * o, 5 + k * 5, a0.p.z + a0.f[1] * b + a0.w[1] * o); look.set(m.position.x + a0.f[0] * 18, 6, m.position.z + a0.f[1] * 18);
      }, stop() {undo(); wipe(li);}};
    }});

  // =================== 小任务的底子：一串「走到哪、按 F 做什么」 ===================
  function chain(api2, {at, steps, setup}) {
    let i = 0, stopped = false; const w = setup(); document.body.classList.add('st-task');
    const cur = () => steps[i], pr = document.createElement('div'); pr.id = 'stDo'; pr.className = 'panel xprompt'; pr.style.display = 'none'; pr.innerHTML = '<kbd>F</kbd><div><span></span><small></small></div>'; document.body.appendChild(pr);
    let near = null, held = null;
    const opts = () => {const s = cur(); return s ? s.opts(w) : [];};
    const own = () => !stopped && api.getMode() === 'walk' && !ctx.phoneUI?.open && !ctx.cutscene && !ctx.photo?.on && !document.body.classList.contains('xhold');   // 小任务里走着路：F 只归主线，旁边买房、睡觉、上车的都不接
    const key = () => {if (!near || ctx.phoneUI?.open || ctx.cutscene) return false; const o = near; near = null; pr.style.display = 'none'; const s = cur(); o.f(w); if (s.done(w)) next(); return true;};
    function next() {cur()?.after?.(w); i++; if (i >= steps.length) api2.finish(); else cur().start?.(w);}
    st.takeF.unshift(key); st.takeF.push(own); const take = () => !!near || own(); (ctx.fTake = ctx.fTake || []).push(take); cur().start?.(w);
    // 手上端着的东西：跟在身前
    w.carry = o => {if (held) wipe(held); held = o || null; if (held) scene.add(held);};
    return {
      hint: () => {const s = cur(); return s ? typeof s.hint === 'function' ? s.hint(w) : s.hint : '';}, at: () => {const p = P(); let b = null, bd = 1e9; for (const o of opts()) {const d = Math.hypot(o.x - p.x, o.z - p.z) + (o.low || 0); if (d < bd) {bd = d; b = o;}} return b ? {x: b.x, z: b.z, n: b.n || b.t} : at;},
      tick(dt) {
        const p = P(); if (!p || stopped) return; w.t = (w.t || 0) + dt; w.tick?.(dt, p); if (cur()?.auto?.(w)) {next(); if (stopped) return;}
        if (held) {const s = Math.sin(p.yaw), c = Math.cos(p.yaw); held.position.set(p.x + s * .55, p.y + 1.05, p.z + c * .55); held.rotation.y = p.yaw;}
        near = null; let bd = 0; if (api.getMode() === 'walk' && !ctx.cutscene && !ctx.phoneUI?.open) for (const o of opts()) {const d = Math.hypot(o.x - p.x, o.z - p.z); if (d - (o.r || 2.6) < bd) {bd = d - (o.r || 2.6); near = o;}}
        pr.style.display = near ? 'flex' : 'none'; document.body.classList.toggle('st-near', !!near); if (near) {pr.querySelector('span').textContent = near.t; pr.querySelector('small').textContent = near.s || '';}
        if (Math.hypot(p.x - at.x, p.z - at.z) > 180) {ctx.toast?.('先放一放', '回来按 F 可以重新开始'); api2.quit();}
      },
      stop() {stopped = true; st.takeF.splice(st.takeF.indexOf(key), 1); st.takeF.splice(st.takeF.indexOf(own), 1); const k = ctx.fTake.indexOf(take); if (k >= 0) ctx.fTake.splice(k, 1); pr.remove(); document.body.classList.remove('st-near', 'st-task'); if (held) wipe(held); w.stop?.();},
    };
  }

  // =================== 第三章：请街坊认个门 ===================
  SC.scenes.housewarming = {r: 18, at() {const D = door(); return {x: D.x + D.nx * 2, z: D.z + D.nz * 2, n: '沙坡尾的家门口'};},
    start(a) {
      const D = door(), s = [-D.nz, D.nx], spot = (f, r) => clearOf(D.x + D.nx * f + s[0] * r, D.z + D.nz * f + s[1] * r, 10), T = spot(4.5, 3), H = [D.x + D.nx * .8, D.z + D.nz * .8];
      const guests = [['hai', '海生伯', '有口福了，我带两条鱼干来。'], ['chen', '老陈', '等我一下，车上有箱水，搬给你。'], ['cai', '阿财伯', '新家啊？那我回去拿盏灯笼。']], places = around(T[0], T[1], 3, 40);
      return chain(a, {at: {x: D.x, z: D.z}, setup() {
        const tb = table(); const w = {food: 0, got: 0, men: [], set: false, dishes: [], at: T,
          tick(dt, p) {for (const g of w.men) {if (g.state === 1) {const j = w.men.indexOf(g), tx = p.x - Math.sin(p.yaw) * (1.5 + j * 1.1), tz = p.z - Math.cos(p.yaw) * (1.5 + j * 1.1), d = Math.hypot(tx - g.g.position.x, tz - g.g.position.z);
              if (d > 40) g.g.position.set(tx, G(tx, tz), tz); else if (d > .35) {const v = Math.min(d, (d > 5 ? 6.5 : 3.6) * dt), x = g.g.position.x + (tx - g.g.position.x) / d * v, z = g.g.position.z + (tz - g.g.position.z) / d * v; g.g.position.set(x, G(x, z), z); g.g.rotation.y = Math.atan2(tx - g.g.position.x, tz - g.g.position.z); stride(g.g, w.t, 1);} else stride(g.g, 0, 0);}
            if (g.state === 0) {const b = Math.sin(w.t * 1.6 + g.x) * .06; limb(g.g, 'arms', 0, b); g.g.rotation.y = Math.atan2(p.x - g.x, p.z - g.z);}}},
          stop() {wipe(tb); w.dishes.forEach(wipe); w.men.forEach(g => wipe(g.g));}};
        for (const [i, [k, n, say]] of guests.entries()) {const [x, z] = places[i], g = doll(LOOK[k], x, G(x, z), z, 0); w.men.push({k, n, x, z, g, say, state: 0});} w.tb = tb; return w;
      }, steps: [
        {hint: '从门口把折叠桌搬出来', start: w => {w.phase = 0;}, opts: w => w.phase ? [{x: T[0], z: T[1], t: '把桌子摆在这里', f(w) {w.carry(null); w.tb.position.set(T[0], G(...T), T[1]); scene.add(w.tb); w.phase = 2;}}] : [{x: H[0], z: H[1], t: '搬折叠桌', f(w) {const g = new THREE.Group(); cy(g, .6, .6, .07, '#b5713f', 0, 0, 0, 20).rotation.x = PI / 2; w.carry(g); w.phase = 1;}}], done: w => w.phase === 2},
        {hint: w => w.hand ? '端到桌上' : `回门口端菜（${w.food} / 3）`, opts: w => w.hand ? [{x: T[0], z: T[1], r: 3, t: '放到桌上', f(w) {w.carry(null); w.hand = false; const d = dish(w.food), q = w.food * 2.09; d.position.set(T[0] + Math.cos(q) * .38, G(...T) + .78, T[1] + Math.sin(q) * .38); scene.add(d); w.dishes.push(d); w.food++;}}] : [{x: H[0], z: H[1], t: '端' + ['一碗沙茶面', '一盘白灼虾', '一碟馅饼'][w.food], f(w) {w.carry(dish(w.food)); w.hand = true;}}], done: w => w.food === 3},
        {hint: w => `去请街坊，走过去按 F（${w.got} / 3）`, opts: w => w.men.filter(g => !g.state).map(g => ({x: g.x, z: g.z, r: 3.2, n: g.n, t: '请' + g.n + '来家里坐', f(w) {g.state = 1; w.got++; st.say({who: g.k, text: g.say, ms: 3.4});}})), done: w => w.got === 3},
        {hint: '带大家回到桌边', opts: () => [{x: T[0], z: T[1], r: 4, t: '请大家入座', f(w) {w.men.forEach((g, i) => {g.state = 2; const q = i * PI / 2 + PI / 4, x = T[0] + Math.cos(q) * 1.7, z = T[1] + Math.sin(q) * 1.7; g.g.position.set(x, G(x, z), z); g.g.rotation.y = Math.atan2(T[0] - x, T[1] - z); stride(g.g, 0, 0); limb(g.g, 'arms', 1, -1.5);}); w.seat = true;}}], done: w => w.seat},
        {hint: '和大家碰个杯', opts: () => [{x: T[0], z: T[1], r: 4, t: '碰杯', f(w) {w.cheer = true; w.men.forEach(g => {limb(g.g, 'arms', 0, -2); limb(g.g, 'arms', 1, -2);});}}], done: w => w.cheer},
      ]});
    }};

  // =================== 第四章：听琴对谱 ===================
  const MARK = [[4, 2, 5, 3, 6, 5, 3, 1], [1, 3, 2, 4, 3, 5, 6, 4], [6, 6, 4, 5, 3, 4, 2, 2]];   // 三张谱子的音符高低，第一张是明信片背面那段
  const sheetPaint = m => {const c = document.createElement('canvas'); c.width = 256; c.height = 150; const x = c.getContext('2d'); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 150); x.strokeStyle = '#8c7f70'; x.lineWidth = 2; for (let i = 0; i < 5; i++) {x.beginPath(); x.moveTo(14, 42 + i * 16); x.lineTo(242, 42 + i * 16); x.stroke();}
    x.fillStyle = x.strokeStyle = '#33302c'; x.lineWidth = 3; m.forEach((v, i) => {const px = 30 + i * 28, py = 114 - v * 11; x.save(); x.translate(px, py); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, 8.5, 6, 0, 0, 7); x.fill(); x.restore(); x.beginPath(); if (v < 4) {x.moveTo(px + 7.5, py - 2); x.lineTo(px + 7.5, py - 38);} else {x.moveTo(px - 7.5, py + 2); x.lineTo(px - 7.5, py + 38);} x.stroke();}); return c;};
  // 钢琴摆在四十四桥桥头的海边平地，三个谱架顺着岸边往东散开（都在岸上，走得到）
  const GARDEN = {piano: [-2593, 178], sheets: [[-2590, 206], [-2580, 234], [-2567, 212]]};
  SC.scenes.piano_garden = {r: 40, at: () => ({x: GARDEN.piano[0], z: GARDEN.piano[1], n: '菽庄花园的琴声'}),
    start(a) {
      const PN = clearOf(...GARDEN.piano, 20), CLIP = [['sea', 12], ['isle', 12], ['street', 12]]; let box = null, snd = null;
      const beside = (c, t) => {const d = box.children[1]; d.replaceChildren(); if (c) {d.append(t, c);}};   // 正在看的那份，摆在明信片下面好对照
      const hear = i => {snd?.stop(.3); snd = tune(...SONG[CLIP[i][0]], {at: CLIP[i][1], dur: 9}); if (!snd.ok && !hear.told) {hear.told = true; ctx.toast?.('声音没开', '照着谱子上音符的高低对也行');}};
      return chain(a, {at: {x: PN[0], z: PN[1]}, setup() {
        const root = new THREE.Group(), py = G(...PN), up = new THREE.Group(); scene.add(root);
        bx(up, 1.5, .95, .45, '#3b2a22', 0, .62, 0); bx(up, 1.5, .08, .7, '#4a3529', 0, .72, .2); bx(up, 1.36, .03, .18, '#fbf6ea', 0, .775, .42); for (let i = 0; i < 20; i++) if (![2, 6, 9, 13, 16].includes(i)) bx(up, .035, .03, .11, '#1d1a1a', -.64 + i * .067, .8, .385); bx(up, 1.5, .1, .5, '#4a3529', 0, 1.14, 0); cy(up, .2, .2, .06, '#7a4a32', 0, .48, 1.05); cy(up, .05, .09, .46, '#33241c', 0, .23, 1.05);
        up.position.set(PN[0], py, PN[1]); root.add(up); const man = doll(LOOK.pian, PN[0], py + .12, PN[1] + 1, PI); limb(man, 'legs', 0, -1.45); limb(man, 'legs', 1, -1.45);
        const order = [[1, 0, 2], [2, 1, 0], [1, 2, 0]][Math.floor(Math.random() * 3)], stands = GARDEN.sheets.map(([x0, z0], i) => {const [x, z] = clearOf(x0, z0, 14), g = new THREE.Group(), k = order[i], tx = new THREE.CanvasTexture(sheetPaint(MARK[k])); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshLambertMaterial({map: tx, side: THREE.DoubleSide}); m.userData.own = true;
          cy(g, .02, .02, 1.1, '#5a4a3c', 0, .55, 0, 8); cy(g, .2, .22, .03, '#5a4a3c', 0, .02, 0, 12); const p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .37), m); p.position.set(0, 1.2, 0); p.rotation.x = -.35; g.add(p); g.position.set(x, G(x, z), z); root.add(g); return {x, z, g, k};});
        box = document.createElement('div'); box.id = 'stSheet'; box.innerHTML = '<div>明信片背面的谱子</div><div></div>'; box.children[0].appendChild(sheetPaint(MARK[0])); document.body.appendChild(box);
        const w = {stands, heard: new Set(), tick(dt, p) {const b = snd && w.t < (w.until || 0) ? 1 : .25; limb(man, 'arms', 0, -1.2 + Math.sin(w.t * 7) * .12 * b); limb(man, 'arms', 1, -1.2 + Math.cos(w.t * 6.3) * .12 * b); for (const q of stands) if (q.g.parent) q.g.rotation.y = Math.atan2(p.x - q.x, p.z - q.z);}, stop() {snd?.stop(.4); box?.remove(); wipe(root); wipe(man);}}; w.man = man; return w;
      }, steps: [
        {hint: '走到钢琴边，听老先生弹一遍', opts: () => [{x: PN[0] + 1.2, z: PN[1] + 1, r: 4, t: '听他弹一段', s: '记住音符的高低', f(w) {hear(0); w.until = w.t + 9; w.ok = 1; st.say({who: 'pian', text: '谱子让风吹散了，园子里有三份，你帮我找找是哪一份。', ms: 6});}}], done: w => w.ok === 1},
        {hint: w => w.pick ? '把谱子拿回钢琴边' : `看看园子里的谱架，找和明信片一样的（看过 ${w.heard.size} / 3）`,
          opts: w => w.pick ? [{x: PN[0] + 1.2, z: PN[1] + 1, r: 4, t: '把谱子放上去', f(w) {w.carry(null); if (w.pick.k === 0) {w.ok = 2; return;} st.say({who: 'pian', text: '好像不是这一段，再找找看。', ms: 4}); w.pick.g.visible = true; w.pick.bad = true; w.pick = null;}}]
            : w.stands.map((q, i) => ({x: q.x, z: q.z, r: 2.8, low: q.bad ? 900 : w.last !== q && w.heard.has(i) ? 300 : 0, n: `第 ${i + 1} 份谱子`, t: w.last === q ? '拿这一份回去' : '看谱、听一段', s: w.last === q ? '和明信片上的一样吗' : '', f(w) {if (w.last !== q) {w.last = q; w.heard.add(i); hear(q.k); beside(sheetPaint(MARK[q.k]), `第 ${i + 1} 份谱子`); return;} w.last = null; beside(null); w.pick = q; q.g.visible = false; const g = new THREE.Group(); bx(g, .42, .02, .3, '#fffaf0', 0, 0, 0); w.carry(g); snd?.stop(.3);}})), done: w => w.ok === 2},
        {hint: '坐在旁边，听完这一段', start: w => {hear(0); w.until = w.t + 9; w.t2 = w.t; st.say({who: 'pian', text: '对，就是这一段。你听。', ms: 4});}, opts: w => w.t - w.t2 > 8 ? [{x: PN[0] + 1.2, z: PN[1] + 1, r: 6, t: '谢谢老先生', f(w) {w.ok = 3;}}] : [], done: w => w.ok === 3},
      ]});
    }};
  makeStoryScenes2(ctx, api, st, {M, bx, cy, wipe, table, dish, lantern, doll, meDoll, warm, LOOK, limb, stride, G, clearOf, end, chain, tune, SONG, ease, esc, P});
  SC.door = door; SC.shoot = shoot; SC.tuneARC = ARC; SC.garden = GARDEN; SC.skip = () => playing?.end();
}
