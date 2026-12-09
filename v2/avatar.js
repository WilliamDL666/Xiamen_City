// ---------- 玩家自己的小人 + 步行第三人称镜头（单机一期：捏脸换装、第三人称） ----------
// · 小人用 toy.js 的 Q 版小人（look.av → avatar_parts.js 拼），走、跑、跳、站各有简单动作，和街上行人一个风格
// · 外观存档 xm.avatar（avatar_parts.js 的 look）；名字存 xm.profile.name；镜头存 xm.walkCam = {mode: 'third' | 'first', dist}
// · 步行按 V 切第一 / 第三人称；第三人称镜头在身后上方约 3.5 米、平滑跟随，滚轮调远近（2～8 米），碰墙往前收（用走路同一套碰撞 ctx.blocked）
// · 坐下、菜单、小游戏、开船、坐飞机、上下车动画这些时候自动回到第一人称（原来那套镜头照旧）；开车、骑车不受影响
// · 和 wear.js 同步：存好的形象会 ctx.wear.set(look)，骑手、上下车的小人、运动场的你跟着换
// 对外 ctx.avatar = {get(), set(look), mesh, snapshot(opts), profile(), setName(n), third(), setThird(on), hint(), tris(), walkCam(P, dt)}
//   snapshot({w = 300, h = 380, bg = '#d6ebf7', frame = 'bust', look, type}) → 正脸半身照 dataURL（身份证用；frame: 'bust' 半身 / 'face' 脸 / 'full' 全身；bg: null 透明底）
//   ctx.openCharCreate({first}) 打开捏脸换装界面（charcreate.js）；保存后发 ctx.emit('avatar', look)，改名发 ctx.emit('profile', profile)
import {makeToy} from './toy.js?v=677';
import {AV_DEFAULT, normLook, makeStage, countTris} from './avatar_parts.js?v=677';

export function makeAvatar(ctx) {
  const {THREE, scene, camera, renderer} = ctx, TOY = makeToy(THREE), PI = Math.PI;
  const rd = k => {try {return JSON.parse(localStorage.getItem(k));} catch (e) {return null;}};
  const wr = (k, v) => {try {localStorage.setItem(k, JSON.stringify(v));} catch (e) {}};
  const emit = (e, v) => {try {ctx.emit && ctx.emit(e, v);} catch (er) {console.error(er);}};
  const st = o => {try {return o && o.state ? o.state() : null;} catch (e) {return null;}};
  const bz = o => {try {return !!(o && o.busy && o.busy());} catch (e) {return false;}};

  // ---------------- 存档 ----------------
  const saved = rd('xm.avatar'), tut = rd('xm.tut');
  const isNew = !saved && (tut ? !tut.done && !tut.step : localStorage.getItem('xm.money') === null);   // 真正的新玩家：没有形象、教学还在第一步（tutorial.js 开局就写了 xm.tut）
  const oldLook = () => {const o = rd('xm.look'), r = {}; if (o) for (const k of ['hairStyle', 'hairColor', 'top', 'topColor', 'bottom', 'bottomColor', 'shoe', 'shoeColor', 'hat', 'hatColor', 'glasses', 'bag', 'bagColor']) if (o[k] !== undefined) r[k] = o[k]; return r;};
  let LOOK = normLook(saved || Object.assign({}, AV_DEFAULT, oldLook()));
  if (!saved && !isNew) {wr('xm.avatar', LOOK); if (rd('xm.avatarHint') === null) wr('xm.avatarHint', true);}   // 老存档：先给一个默认形象（衣帽间那身 + 默认五官），手机里提示去捏脸
  const WC = Object.assign({mode: 'third', dist: 3.5}, rd('xm.walkCam') || {});
  WC.dist = Math.max(2, Math.min(8, +WC.dist || 3.5));
  const saveWC = () => wr('xm.walkCam', WC);

  // ---------------- 场景里的小人 ----------------
  const holder = new THREE.Group(); holder.name = 'playerAvatar'; holder.visible = false; holder.userData.metroKeep = true; scene.add(holder);
  let cur = LOOK, body = null;
  function rebuild() {
    if (body) {holder.remove(body); body.traverse(m => {if (m.isMesh && m.geometry) m.geometry.dispose();});}
    body = TOY.chibi(Object.assign({}, cur, {av: 1}));
    body.scale.set(cur.w || 1, cur.k || 1, cur.w || 1);
    body.traverse(m => {if (m.isMesh) {m.castShadow = true; m.receiveShadow = true;}});
    holder.add(body);
  }
  rebuild();
  // 和 wear.js 同步（它在 jobs.js 里晚一点才建好）：存好的形象套给骑手 / 上下车的小人；别处临时换装（运动服、泳衣）也照样显示在身上
  let wearSynced = false;
  const syncWear = () => {if (!ctx.wear || !ctx.wear.set) return false; wearSynced = true; try {ctx.wear.set(Object.assign({}, LOOK));} catch (e) {console.error('形象同步', e);} return true;};
  {let n = 0; const iv = setInterval(() => {if (syncWear() || ++n > 120) clearInterval(iv);}, 300);}
  if (ctx.on) ctx.on('wear', lk => {if (!wearSynced || !lk) return; cur = normLook(Object.assign({}, LOOK, lk)); rebuild();});

  function set(look, {silent = false} = {}) {
    LOOK = normLook(look); cur = LOOK; wr('xm.avatar', LOOK); wr('xm.avatarHint', false);
    rebuild(); syncWear(); if (!silent) emit('avatar', Object.assign({}, LOOK));
    return Object.assign({}, LOOK);
  }
  const profile = () => Object.assign({}, rd('xm.profile') || {});
  function setName(n) {const p = profile(); p.name = String(n || '').trim(); wr('xm.profile', p); emit('profile', p); return p;}

  // ---------------- 什么时候不用第三人称 ----------------
  // 坐着、菜单、小游戏、开船、坐飞机、运动、上下车动画、捏脸界面：这些地方原来的镜头由各自模块摆好，第三人称让开
  function busy() {
    if (ctx.cutscene) return true;
    const ph = st(ctx.penthouse), mm = st(ctx.mallMore), tw = st(ctx.towerA), cr = st(ctx.cruiseTerm);
    if (ph && ph.st) return true;
    if (mm && (mm.sit || mm.menu || mm.game || (mm.film !== null && mm.film !== undefined))) return true;
    if ((tw && (tw.sit || tw.menu || tw.fx)) || (cr && (cr.sit || cr.fx))) return true;
    if (bz(ctx.myboat) || bz(ctx.sea) || bz(ctx.flight) || bz(ctx.sport)) return true;
    const b = document.body.classList; if (b.contains('xscene') || b.contains('xsea') || b.contains('xwear')) return true;
    if (window.xmUI && xmUI.held && xmUI.held()) return true;
    if (document.getElementById('xcc')) return true;
    return false;
  }

  // ---------------- 动作：走、跑、跳、站 ----------------
  let lastX = null, lastZ = 0, spd = 0, face = 0, faceT = 0, ph = 0, idleT = 0;
  const lerpA = (a, b, t) => {let d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return a + d * t;};
  function animate(P, dt) {
    if (lastX === null) {lastX = P.x; lastZ = P.z; face = faceT = P.yaw;}
    const dx = P.x - lastX, dz = P.z - lastZ; lastX = P.x; lastZ = P.z;
    let v = dt > 0 ? Math.hypot(dx, dz) / dt : 0; if (v > 25) {v = 0; face = faceT = P.yaw;}   // 传送：不算速度，直接面朝镜头方向
    spd += (v - spd) * Math.min(1, dt * 10);
    if (v > .3 && v < 25) faceT = Math.atan2(dx, dz);
    face = lerpA(face, faceT, Math.min(1, dt * 12));
    holder.position.set(P.x, P.y, P.z); holder.rotation.y = face;
    if (!body) return;
    const U = body.userData, L = U.legs, A = U.arms; if (!L || !A) return;
    const run = spd > 4, moving = spd > .25, amp = moving ? Math.min(1, spd / 2.2) * (run ? .95 : .62) : 0;
    ph += dt * (run ? 13 : 8.5) * (moving ? 1 : 0);
    const s = Math.sin(ph), k = 1 - Math.exp(-dt * 14), set = (o, key, val) => {o.rotation[key] += (val - o.rotation[key]) * k;};
    idleT += dt;
    let by = 0;
    if (P.air) {   // 空中：一条腿收、一条腿伸，手往两边张开
      set(L[0], 'x', -.7); set(L[1], 'x', .35); for (let i = 0; i < 2; i++) {set(A[i], 'x', -.3); set(A[i], 'z', (i ? 1 : -1) * 1.1);}
    } else {
      set(L[0], 'x', s * amp); set(L[1], 'x', -s * amp);
      set(A[0], 'x', -s * amp * .85); set(A[1], 'x', s * amp * .85);
      for (let i = 0; i < 2; i++) set(A[i], 'z', (i ? 1 : -1) * (run ? .3 : .18));
      by = moving ? Math.abs(Math.sin(ph)) * (run ? .07 : .04) : Math.sin(idleT * 2.2) * .008;   // 走路一颠一颠，站着轻轻呼吸
    }
    if (P.jT > 0) by -= .08;                                      // 起跳前蹲一下
    if (P.land > 0) by -= Math.sin(P.land / .18 * PI) * .07;      // 落地压一下
    body.position.y = by;
    if (U.head) U.head.rotation.z = moving ? 0 : Math.sin(idleT * .9) * .04;   // 站着时头轻轻歪一歪
  }

  // ---------------- 第三人称镜头（main.js 步行每帧最后调一次） ----------------
  const tgt = new THREE.Vector3(), f = new THREE.Vector3(), camSet = new THREE.Vector3();
  let tInit = false, curD = WC.dist, used = false, tickN = 0, tickAt = -9;
  (ctx.onFrame = ctx.onFrame || []).push(() => {tickN++;});
  const camBlocked = (x, z, y, P) => {
    if (y < P.y + .25) return true;
    const g = ctx.ground ? ctx.ground(x, z) : -1e9; if (g > .45 && y < g + .25 && g < P.y + 3) return true;   // 地形（陆地）挡着：上坡、台阶后面
    return !!(ctx.blocked && ctx.blocked(x, z, Math.max(P.y, y - 1.2), true));   // 楼、墙、室内隔断（走路同一套）；矮栏杆、路灯、树不挡镜头
  };
  function walkCam(P, dt) {
    if (WC.mode !== 'third' || busy() || (ctx.getMode && ctx.getMode() !== 'walk')) {used = false; tInit = false; lastX = null; return;}
    animate(P, dt);
    const k = cur.k || 1, ty = P.y + 1.25 * k;
    if (!tInit || Math.hypot(P.x - tgt.x, P.z - tgt.z) > 6 || Math.abs(ty - tgt.y) > 3) {tgt.set(P.x, ty, P.z); tInit = true; curD = WC.dist;}
    else {const a = 1 - Math.exp(-dt * 18), b = 1 - Math.exp(-dt * 9); tgt.x += (P.x - tgt.x) * a; tgt.z += (P.z - tgt.z) * a; tgt.y += (ty - tgt.y) * b;}
    const ind = st(ctx.indoor), indoor = !!(ind && ind.on);
    const want = indoor ? Math.min(WC.dist, 3.2) : WC.dist;
    const pit = Math.max(-1.1, Math.min(.85, P.pitch)) - .2;
    f.set(Math.sin(P.yaw) * Math.cos(pit), Math.sin(pit), Math.cos(P.yaw) * Math.cos(pit));
    let hit = want;
    for (let s = .35; s <= want + .001; s += .2) {
      const x = tgt.x - f.x * s, y = tgt.y - f.y * s, z = tgt.z - f.z * s;
      let h = camBlocked(x, z, y, P);
      if (!h && indoor) for (const sf of ctx.surfaces || []) {const fy = sf(x, z, y + .35); if (fy !== null && fy !== undefined && fy > P.y + 1.9 && fy < y + .35) {h = true; break;}}   // 室内：楼上那层地板就是天花板
      if (h) {hit = Math.max(.3, s - .3); break;}
    }
    if (hit < curD) curD = hit; else curD += (hit - curD) * (1 - Math.exp(-dt * 5));
    camera.position.set(tgt.x - f.x * curD, tgt.y - f.y * curD, tgt.z - f.z * curD);
    camera.rotation.set(pit, P.yaw + PI, 0, 'YXZ');
    camSet.copy(camera.position); used = true; tickAt = tickN;
  }
  // 画之前决定小人显不显示：这一帧走了第三人称、镜头没被别的模块接管（拍照、过场）、镜头没贴脸
  const prevOBR = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    holder.visible = used && tickAt === tickN - 1 && !ctx.cutscene && camera.position.distanceToSquared(camSet) < 1e-4 && curD > .7 && (!ctx.getMode || ctx.getMode() === 'walk');
    if (prevOBR) prevOBR.apply(this, a);
  };

  // ---------------- 按键、滚轮 ----------------
  function setThird(on) {WC.mode = on ? 'third' : 'first'; saveWC(); tInit = false; return on;}
  addEventListener('keydown', e => {
    if (e.code !== 'KeyV' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (!ctx.getMode || ctx.getMode() !== 'walk' || busy()) return;
    const on = setThird(WC.mode !== 'third');
    ctx.toast && ctx.toast(on ? '第三人称' : '第一人称', on ? 'V 切回第一人称 · 滚轮调远近' : 'V 切到第三人称，看得见自己');
  });
  renderer.domElement.addEventListener('wheel', e => {
    if (WC.mode !== 'third' || !ctx.getMode || ctx.getMode() !== 'walk' || busy()) return;
    const dy = e.deltaMode ? e.deltaY * 33 : e.deltaY; if (!dy) return;
    WC.dist = Math.max(2, Math.min(8, WC.dist * Math.pow(1.0012, dy))); saveWC(); e.preventDefault();
  }, {passive: false});

  // ---------------- 证件照 ----------------
  function snapshot(opts = {}) {
    const w = opts.w || 300, h = opts.h || 380, L = normLook(opts.look || LOOK);
    const stg = makeStage(THREE, {w, h, bg: opts.bg === undefined ? '#d6ebf7' : opts.bg, pr: 1});
    try {stg.setLook(L); stg.aim(opts.frame || 'bust', L.k, 1); stg.render(); return stg.renderer.domElement.toDataURL(opts.type || 'image/png', opts.quality || .92);}
    catch (e) {console.error('证件照', e); return null;}
    finally {stg.dispose();}
  }

  // ---------------- 捏脸界面入口 ----------------
  ctx.openCharCreate = (opts = {}) => import('./charcreate.js?v=677').then(m => m.openCharCreate(ctx, opts)).catch(e => console.error('捏脸界面', e));
  const titleGone = () => !document.getElementById('load') && !document.getElementById('xtitle');
  {const iv = setInterval(() => {
    if (!titleGone()) return; clearInterval(iv);
    if (isNew && !rd('xm.avatar')) ctx.openCharCreate({first: true});   // 新玩家：开局先捏脸、起名字
    else if (rd('xm.avatarHint')) setTimeout(() => {const t = {title: '去捏个脸吧', text: '手机里新加了「形象」App：捏脸、换装、起名字都在里面', ms: 6000}; if (window.xmUI && xmUI.tip) xmUI.tip(t); else ctx.toast && ctx.toast(t.title, t.text);}, 4000);
  }, 400);}

  return ctx.avatar = {
    get: () => Object.assign({}, LOOK), set, mesh: holder, snapshot, profile, setName, walkCam, busy,
    third: () => WC.mode === 'third', setThird, hint: () => !!rd('xm.avatarHint'), tris: () => body ? countTris(body) : 0, isNew,
  };
}
