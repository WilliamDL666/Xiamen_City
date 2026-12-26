import {figureMaterial} from './street_twin.js?v=1012';
// ---------- 玩家自己的小人 + 步行第三人称镜头（单机一期：捏脸换装、第三人称） ----------
// · 小人用 toy.js 的 Q 版小人（look.av → avatar_parts.js 拼），走、跑、跳、站各有简单动作，和街上行人一个风格
// · 外观存档 xm.avatar（avatar_parts.js 的 look）；名字存 xm.profile.name；镜头存 xm.walkCam = {mode: 'third' | 'first', dist}
// · 步行按 V 切第一 / 第三人称；第三人称镜头在身后上方约 3.5 米、平滑跟随，滚轮调远近（2～8 米），碰墙往前收（用走路同一套碰撞 ctx.blocked）
// · 坐下、菜单、小游戏、开船、坐飞机、上下车动画这些时候自动回到第一人称（原来那套镜头照旧）；开车、骑车不受影响
// · 2026-12-10（地编，用户在屋里嫌人大门小）：底栏「视角」按钮（同 V 键）；进室内（新房子、商场、SM、双子塔……ctx.indoor / ctx.freeZones）自动第一人称，
//   出门恢复原来的设置；屋里手动切第三人称：镜头 1.8 米、低一点，后面被墙挡得太近就临时用第一人称，不贴后脑勺；夜里第三人称身边一盏很弱的跟随补光（3 米）
// · 和 wear.js 同步：存好的形象会 ctx.wear.set(look)，骑手、上下车的小人、运动场的你跟着换
// 对外 ctx.avatar = {get(), set(look), mesh, snapshot(opts), profile(), setName(n), third(), setThird(on), hint(), tris(), walkCam(P, dt)}
//   snapshot({w = 300, h = 380, bg = '#d6ebf7', frame = 'bust', look, type}) → 正脸半身照 dataURL（身份证用；frame: 'bust' 半身 / 'face' 脸 / 'full' 全身；bg: null 透明底）
//   ctx.openCharCreate({first}) 打开捏脸换装界面（charcreate.js）；保存后发 ctx.emit('avatar', look)，改名发 ctx.emit('profile', profile)
import {makeToy} from './toy.js?v=1012';
import {makeActorMoves} from './actor_moves.js?v=1012';
import {AV_DEFAULT, normLook, makeStage, countTris} from './avatar_parts.js?v=1012';

export function makeAvatar(ctx) {
  const {THREE, scene, camera, renderer} = ctx, TOY = makeToy(THREE), PI = Math.PI;
  const groundWalk=!new URLSearchParams(globalThis.location?.search).has('oldpv976');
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
  let cur = LOOK, body = null, baseBody = null, swimming=false;
  function buildBody(expression) {
    const model = TOY.chibi(Object.assign({}, cur, expression?.eyes ? {jewel:null} : null, expression, {av: 1}));
    model.scale.set(cur.w || 1, cur.k || 1, cur.w || 1);
    const skin=model.userData.inner;
    if(skin?.isSkinnedMesh)skin.material=figureMaterial(ctx,skin.material);
    model.traverse(m => {if (m.isMesh) {m.castShadow = true; m.receiveShadow = true;}});
    return model;
  }
  function disposeBody(model) {
    if (model.userData.disposeRig) model.userData.disposeRig();
    else model.traverse(m => {if (m.isMesh && m.geometry) m.geometry.dispose();});
  }
  // 表情只替换场景中的模型，保留原装扮。结束后仅释放临时模型。
  function showExpression(expression) {
    const next = expression ? buildBody(expression) : baseBody;
    if (body === next) return;
    holder.remove(body);
    if (body !== baseBody) disposeBody(body);
    body = next;
    holder.add(body);
  }
  function rebuild() {
    const next = buildBody();
    if (body) {
      holder.remove(body);
      if (body !== baseBody) disposeBody(body);
      disposeBody(baseBody);
    }
    body = baseBody = next;
    holder.add(body);
  }
  rebuild();
  let soleShadow;
  if(groundWalk){
    const cv=document.createElement('canvas');cv.width=cv.height=64;
    const draw=cv.getContext('2d'),fade=draw.createRadialGradient(32,32,1,32,32,32);
    fade.addColorStop(0,'rgba(30,21,51,.41)');fade.addColorStop(1,'rgba(30,21,51,0)');
    draw.fillStyle=fade;draw.fillRect(0,0,64,64);
    const mat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false,toneMapped:false});
    mat.userData.noToy=true;
    soleShadow=new THREE.Mesh(new THREE.PlaneGeometry(.74,.93).rotateX(-PI/2),mat);
    soleShadow.position.set(0,.017,.037);holder.add(soleShadow);
  }
  // 和 wear.js 同步（它在 jobs.js 里晚一点才建好）：存好的形象套给骑手 / 上下车的小人；别处临时换装（运动服、泳衣）也照样显示在身上
  let wearSynced = false;
  const syncWear = () => {if (!ctx.wear || !ctx.wear.set) return false; wearSynced = true; try {ctx.wear.set(Object.assign({}, LOOK));} catch (e) {console.error('形象同步', e);} return true;};
  {let n = 0; const iv = setInterval(() => {if (syncWear() || ++n > 120) clearInterval(iv);}, 300);}
  if (ctx.on) ctx.on('wear', lk => {
    if (!wearSynced || !lk) return;
    moves.stop();
    cur = normLook(Object.assign({}, LOOK, lk));
    rebuild();
    ctx.drive?.dressDriver?.(cur);
  });

  function set(look, {silent = false} = {}) {
    moves.stop();
    LOOK = normLook(look); cur = LOOK; wr('xm.avatar', LOOK); wr('xm.avatarHint', false);
    rebuild(); syncWear(); if (!silent) emit('avatar', Object.assign({}, LOOK));
    return Object.assign({}, LOOK);
  }
  const profile = () => Object.assign({}, rd('xm.profile') || {});
  function setName(n) {const p = profile(); p.name = String(n || '').trim(); wr('xm.profile', p); emit('profile', p); return p;}

  // ---------------- 什么时候不用第三人称 ----------------
  // 坐着、菜单、小游戏、开船、坐飞机、运动、上下车动画、捏脸界面：这些地方原来的镜头由各自模块摆好，第三人称让开
  function busy() {
    if (ctx.cutscene || ctx._cable?.ride || ctx.photo?.handheld) return true;
    const ph = st(ctx.penthouse), mm = st(ctx.mallMore), tw = st(ctx.towerA), cr = st(ctx.cruiseTerm);
    if (ph && ph.st) return true;
    if (mm && (mm.sit || mm.menu || mm.game || (mm.film !== null && mm.film !== undefined))) return true;
    if ((tw && (tw.sit || tw.menu || tw.fx)) || (cr && (cr.sit || cr.fx))) return true;
    if (bz(ctx.myboat) || bz(ctx.sea) || bz(ctx.flight) || bz(ctx.sport)) return true;
    const b = document.body.classList; if (b.contains('xscene') || b.contains('xsea') || b.contains('xwear')) return true;
    if (window.xmUI && (xmUI.heldExcept?.('taxi') ?? xmUI.held?.())) return true;
    if (document.getElementById('xcc')) return true;
    return false;
  }

  // ---------------- 动作：走、跑、跳、站 ----------------
  let lastX = null, lastZ = 0, spd = 0, face = 0, faceT = 0, ph = 0, idleT = 0;
  const lerpA = (a, b, t) => {let d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return a + d * t;};
  let waveUntil=0;
  let faceCamera = false;
  const moves = makeActorMoves(ctx, {
    available: () => ctx.getMode?.() === 'walk' && !ctx.sharedBike?.active && !ctx.phoneUI?.open && titleGone() && !busy(),
    body: () => body, expression: showExpression,
    turn: () => {faceCamera = true; waveUntil = 0;},
  });
  const wave = () => {moves.stop(); waveUntil = performance.now()+1900;};
  const gestureArm=new THREE.Euler(),gestureElbow=new THREE.Euler();
  addEventListener('keydown', e => {
    if (e.code==='KeyU' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat && !busy() && ctx.getMode?.()==='walk' && !e.target.closest?.('input,textarea,[contenteditable]')) {
      e.preventDefault(); wave();
    }
  });
  function animate(P, dt) {
    if (lastX === null) {lastX = P.x; lastZ = P.z; face = faceT = P.yaw;}
    const dx = P.x - lastX, dz = P.z - lastZ; lastX = P.x; lastZ = P.z;
    let v = dt > 0 ? Math.hypot(dx, dz) / dt : 0; if (v > 25) {v = 0; face = faceT = P.yaw;}   // 传送：不算速度，直接面朝镜头方向
    spd += (v - spd) * Math.min(1, dt * 10);
    if (moves.active() && (v > .3 || P.air || P.jT > 0 || ctx.sharedBike?.active || ctx.phoneUI?.open)) moves.stop();
    if (faceCamera && moves.active()) faceT = P.yaw + PI;
    faceCamera = false;
    if (v > .3 && v < 25) faceT = Math.atan2(dx, dz);
    face = lerpA(face, faceT, Math.min(1, dt * 12));
    holder.position.set(P.x, P.y, P.z); holder.rotation.y = face;
    const water=ctx.hotelSwim?.active?ctx.hotelSwim:ctx.seaSwim;
    const inWater=!!water?.active;
    if(inWater!==swimming||(inWater&&body===baseBody)){
      // 临时换运动上衣、泳镜和泳裤，上岸恢复原装扮，不写人物存档。
      swimming=inWater;
      if(inWater)moves.stop();
      showExpression(inWater?{lining:null,top:'tee',topColor:'#fb592c',bottom:'sportshorts',bottomColor:'#152b4b',glasses:'goggles',bag:null,hat:null,acc:null,shoe:'sandal',shoeColor:'#0c3954'}:null);
    }
    if (!body) return;
    if(soleShadow)soleShadow.visible=!inWater&&!P.air&&!ctx.sharedBike?.active;
    if(inWater&&water.pose(body,holder,P))return;
    const U = body.userData, L = U.legs, A = U.arms; if (!L || !A) return;
    if (ctx.sharedBike?.active) {ctx.sharedBike.pose(body, holder, P); return;}
    const watch=ctx.jiannanHall?.seated;
    if(watch&&U.pose&&U.rig){
      // 坐垫面高 45 厘米，视线仍能独立转向舞台两侧。
      const r=U.rig,look=P.yaw-watch.yaw;
      moves.stop();spd=0;idleT+=dt;
      if(soleShadow)soleShadow.visible=false;
      holder.rotation.y=face=faceT=watch.yaw;
      U.pose('sit',idleT);
      r.head.rotation.y=THREE.MathUtils.clamp(Math.atan2(Math.sin(look),Math.cos(look)),-.86,.86)*.71;
      r.head.rotation.x=-.063-Math.min(.2,Math.max(-.184,P.pitch*.55))+.011*Math.sin(idleT*1.47);
      r.spine.rotation.x=-.042+.016*Math.sin(idleT*1.794);
      const dip=THREE.MathUtils.clamp((.524-.106)/body.scale.y-.309,.039,.203);
      const angle=Math.acos(dip/.321);
      body.position.y=.524-body.scale.y*r.hips.position.y;
      for(let i=0;i<2;i++){
        r.legs[i].rotation.x=-angle;
        r.knees[i].rotation.x=angle-.056;
        r.feet[i].rotation.x=.056;
        r.arms[i].rotation.x=-.24;
        r.elbows[i].rotation.x=-1.108;
      }
      return;
    }
    const run = spd > 4, moving = spd > .25, amp = moving ? Math.min(1, spd / 2.2) * (run ? .95 : .62) : 0;
    const gait=groundWalk&&U.rig?(run?.381:.194):0;
    if(moving)ph+=dt*(gait?v/(gait*body.scale.z):(run?13:8.5));
    const s = Math.sin(ph), k = 1 - Math.exp(-dt * 14), set = (o, key, val) => {o.rotation[key] += (val - o.rotation[key]) * k;};
    idleT += dt;
    if (U.pose) {
      const action = P.air ? 'jump' : ctx.phoneUI?.open ? 'phone' : performance.now()<waveUntil ? 'wave' :
        moving ? run ? 'run' : 'walk' : 'idle';
      if(moving&&U.rig&&(action==='wave'||action==='phone')){
        // 保留原来手势的上臂、肘部、手机和视线，脚步继续按路程推进。
        const r=U.rig;
        U.pose(action,idleT);
        gestureArm.copy(r.arms[1].rotation);gestureElbow.copy(r.elbows[1].rotation);
        const pitch=r.head.rotation.x;
        U.pose(run?'run':'walk',ph,0,gait);
        r.arms[1].rotation.copy(gestureArm);r.elbows[1].rotation.copy(gestureElbow);
        r.phone.visible=action==='phone';r.head.rotation.x=pitch;
      }else U.pose(action,action==='walk'||action==='run'?ph:idleT,0,gait);
      moves.tick(U,dt);
      body.position.y=P.jT>0?-.08:P.land>0?-Math.sin(P.land/.18*PI)*.07:moving?0:Math.sin(idleT*2.2)*.005;
      return;
    }
    let by = 0;
    if (P.air) {   // 空中：一条腿收、一条腿伸，手往两边张开
      set(L[0], 'x', -.7); set(L[1], 'x', .35); for (let i = 0; i < 2; i++) {set(A[i], 'x', -.3); set(A[i], 'z', (i ? 1 : -1) * 1.1);}
    } else {
      set(L[0], 'x', s * amp); set(L[1], 'x', -s * amp);
      set(A[0], 'x', -s * amp * .85); set(A[1], 'x', s * amp * .85);
      for (let i = 0; i < 2; i++) set(A[i], 'z', (i ? 1 : -1) * (run ? .14 : .07));   // 2026-12-10 收窄：胳膊贴着身子（原来 .3 / .18）
      by = moving ? Math.abs(Math.sin(ph)) * (run ? .07 : .04) : Math.sin(idleT * 2.2) * .008;   // 走路一颠一颠，站着轻轻呼吸
    }
    if (P.jT > 0) by -= .08;                                      // 起跳前蹲一下
    if (P.land > 0) by -= Math.sin(P.land / .18 * PI) * .07;      // 落地压一下
    body.position.y = by;
    if (U.head) U.head.rotation.z = moving ? 0 : Math.sin(idleT * .9) * .04;   // 站着时头轻轻歪一歪
  }

  // ---------------- 室内判断、当前视角 ----------------
  // 室内：ctx.indoor（新房子、帝景苑、双子塔、地铁、航站楼、万象城）或任一 ctx.freeZones（SM 一二期、连廊、体育馆、车厢……城市楼块碰撞让开的室内）；邮轮露天甲板除外
  let inside = false, inMode = null, inT = 9, tipN = rd('xm.viewTip') || 0;
  const isInside = P => {
    // 校园与三园在独立步行层，室外区域也登记了 freeZones。
    if (ctx.onCampusThreshold?.(P.x,P.z,P.y)) return true;
    if (ctx.firstSchool?.active || ctx.parks?.active()) return false;
    if (ctx._ferry?.ride?.follow) return true;
    const ind = st(ctx.indoor); if (ind && ind.on) return true;
    for (const id in ctx.homeFlats || {}) {try {if (ctx.homeFlats[id].inside(P)) return true;} catch (e) {}}
    if (shipOpen(P)) return false;   // 邮轮露天甲板：整艘船都在 freeZones 里，头顶没有上一层甲板的地方不算室内
    for (const fz of ctx.freeZones || []) {try {if (fz(P.x, P.z, P.y)) return true;} catch (e) {}}
    return false;
  };
  function shipOpen(P) {
    const S = ctx.cruiseShip; if (!S || !S.ready || !S.heights || !S.ship || P.y < 12) return false;
    const sh = S.ship, cf = Math.cos(sh.face), sf = Math.sin(sh.face), dx = P.x - sh.c[0], dz = P.z - sh.c[1];
    const X = dx * cf - dz * sf, Y = -(dx * sf + dz * cf); if (X < -140 || X > 140 || Math.abs(Y) > 22) return false;
    try {return !S.heights(X, Y).some(h => h > P.y + 1.9 && h < P.y + 12);} catch (e) {return false;}
  }
  const mode = () => inside ? (inMode || (ctx.hotelSwim?.active?'third':'first')) : WC.mode;
  let wasPool=false;
  function checkInside(P, dt) {
    if ((inT += dt) < .3) return; inT = 0;
    const now = isInside(P); if (now === inside) return;
    inside = now; inMode = null; tInit = false; fpHold = false; drawBtn();
    if (now && WC.mode === 'third' && tipN < 3 && !ctx.onCampusThreshold?.(P.x,P.z,P.y)) {tipN++; wr('xm.viewTip', tipN); ctx.toast && ctx.toast('进屋了：第一人称', '按 V 或底栏「视角」可以切第三人称；出门自动换回');}
  }

  // ---------------- 第三人称镜头（main.js 步行每帧最后调一次） ----------------
  const tgt = new THREE.Vector3(), f = new THREE.Vector3(), camSet = new THREE.Vector3();
  let tInit = false, curD = WC.dist, used = false, tickN = 0, tickAt = -9, fpHold = false;
  // 夜里第三人称：玩家身边一盏很弱的暖光，只照 3 米。一直挂在场景里（不用时强度 0，灯的个数不变，材质不用重编译）
  const glow = new THREE.PointLight('#ffe6c4', 0, 3, 2); glow.castShadow = false; glow.name = 'playerGlow'; glow.userData.metroKeep = true; scene.add(glow);
  const GLOW = 1.6;
  (ctx.onFrame = ctx.onFrame || []).push(() => {tickN++;});
  const camBlocked = (x, z, y, P, indoor) => {
    if (y < P.y + .25) return true;
    if (indoor) return !!(ctx.blocked && ctx.blocked(x, z, Math.max(P.y, y - .45), true));   // 屋里按镜头自己的高度查：墙挡，床、沙发、桌子这些矮家具不挡
    const g = ctx.ground ? ctx.ground(x, z) : -1e9; if (g > .45 && y < g + .25 && g < P.y + 3) return true;   // 地形（陆地）挡着：上坡、台阶后面
    return !!(ctx.blocked && ctx.blocked(x, z, Math.max(P.y, y - 1.2), true));   // 楼、墙、室内隔断（走路同一套）；矮栏杆、路灯、树不挡镜头
  };
  const mrc = new THREE.Raycaster(), md = new THREE.Vector3();
  const metroGrp = P => {   // 玩家在哪座地铁站的地下部分（站中心 140 米内、站中心地面往下）：返回这站的站体组
    const M = ctx.metro; if (!M || !M.stations) return null;
    for (const s of M.stations) if (s.grp && P.y < s.G - .3 && Math.hypot(P.x - s.x, P.z - s.z) < 140) return s.grp;
    return null;
  };
  let lastMirror=0;
  function poseForMirror(P,now) {
    if (!P || mode()==='third' || moves.active() || now===lastMirror) return;
    const dt=Math.min(.08,(now-lastMirror)/1000);
    lastMirror=now;
    animate(P,dt);
    holder.rotation.y=P.yaw;
  }
  function walkCam(P, dt) {
    const walking = !ctx.getMode || ctx.getMode() === 'walk';
    if (walking) checkInside(P, dt);
    const watch=walking&&ctx.jiannanHall?.seated;
    if(watch&&mode()==='first'&&!ctx.cutscene)camera.position.y=P.y+1.39;
    const pool=ctx.hotelSwim?.active;
    if(!!pool!==wasPool){wasPool=!!pool;tInit=false;drawBtn()}
    if ((mode() !== 'third' && !moves.active()) || busy() || !walking) {used = false; tInit = false; lastX = null; glow.intensity = 0; return;}
    animate(P, dt);
    const ind = st(ctx.indoor), indoor = inside || !!(ind && ind.on);
    const ocean=pool?ctx.hotelSwim.state:ctx.seaSwim?.active&&ctx.seaSwim.state;
    const k = cur.k || 1, ty = P.y + (watch?1.488:ocean?1.23:(indoor ? 1.12 : 1.25) * k);   // 屋里镜头低一点
    if (!tInit || Math.hypot(P.x - tgt.x, P.z - tgt.z) > 6 || Math.abs(ty - tgt.y) > 3) {tgt.set(P.x, ty, P.z); tInit = true; curD = WC.dist;}
    else {const a = 1 - Math.exp(-dt * 18), b = 1 - Math.exp(-dt * 9); tgt.x += (P.x - tgt.x) * a; tgt.z += (P.z - tgt.z) * a; tgt.y += (ty - tgt.y) * b;}
    const want = watch ? 1.642 : pool ? Math.min(3.32,Math.max(2.64,WC.dist)) : indoor ? 1.8 : ocean ? Math.min(WC.dist,3.14) : WC.dist;
    const pit = watch ? Math.max(-.58,Math.min(.126,P.pitch-.173)) : pool ? Math.max(-.85,Math.min(-.17,P.pitch-.324)) : ocean ? Math.max(-.89,Math.min(ocean.depth>.8?.48:-.13,P.pitch-.19)) : Math.max(-1.1, Math.min(.85, P.pitch)) - (indoor ? .1 : .2);
    f.set(Math.sin(P.yaw) * Math.cos(pit), Math.sin(pit), Math.cos(P.yaw) * Math.cos(pit));
    let hit = want;
    for (let s = .35; s <= want + .001; s += .2) {
      const x = tgt.x - f.x * s, y = tgt.y - f.y * s, z = tgt.z - f.z * s;
      let h = camBlocked(x, z, y, P, indoor);
      if (!h && indoor) for (const sf of ctx.surfaces || []) {const fy = sf(x, z, y + .35); if (fy !== null && fy !== undefined && fy > P.y + 1.9 && fy < y + .35) {h = true; break;}}   // 室内：楼上那层地板就是天花板
      if (h) {hit = Math.max(.3, s - .3); break;}
    }
    // 地编 12-10 地铁净空：站里、楼梯和出入口通道的顶板、楼板不在 blocked 里，下楼时身后 3.5 米的镜头会钻进站厅楼板、看到楼板里面
    // → 在站附近、地面以下时，从头顶目标点往镜头打一条射线，碰到这站的站体（含装修、出入口）就把镜头拉到碰点前 0.45 米
    const mg = metroGrp(P);
    if (mg && hit > .35) {
      mrc.set(tgt, md.copy(f).negate()); mrc.near = .2; mrc.far = hit + .45; mrc.camera = camera;
      for (const h of mrc.intersectObject(mg, true)) {if (!h.object.visible || h.object.isSprite || h.object.isPoints || h.object.isLine) continue; hit = Math.max(.3, Math.min(hit, h.distance - .45)); break;}
    }
    // 屋里（或地铁里）身后太窄（镜头要贴到后脑勺）：这一会儿用第一人称，退开一点再回第三人称（有一段回差，不来回闪）
    if (indoor || mg) {if (fpHold ? hit < 1.25 : hit < .9) {fpHold = true; used = false; tInit = false; lastX = null; glow.intensity = 0; return;} fpHold = false;}
    if (hit < curD) curD = hit; else curD += (hit - curD) * (1 - Math.exp(-dt * 5));
    {const n = ctx.U && ctx.U.uNight ? ctx.U.uNight.value : 0, a = Math.max(0, Math.min(1, (n - .45) / .4));   // 夜里跟随补光
      glow.intensity = GLOW * a * a * (3 - 2 * a); if (glow.intensity) glow.position.set(P.x - f.x * .9, P.y + 2.1 * k, P.z - f.z * .9);}   // 身后偏镜头一侧、头顶上方：脸和背都照到，头顶不过曝
    camera.position.set(tgt.x - f.x * curD, tgt.y - f.y * curD, tgt.z - f.z * curD);
    if(ocean)camera.position.y=Math.max(camera.position.y,ctx.ground(camera.position.x,camera.position.z)+.34);
    camera.rotation.set(pit, P.yaw + PI, 0, 'YXZ');
    ctx.transferView?.(camera,dt);
    camSet.copy(camera.position); used = true; tickAt = tickN;
  }
  // 画之前决定小人显不显示：这一帧走了第三人称、镜头没被别的模块接管（拍照、过场）、镜头没贴脸
  const prevOBR = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    holder.visible = used && tickAt === tickN - 1 && !ctx.cutscene && camera.position.distanceToSquared(camSet) < 1e-4 && curD > .7 && (!ctx.getMode || ctx.getMode() === 'walk');
    if (prevOBR) prevOBR.apply(this, a);
  };

  // ---------------- 按键、滚轮 ----------------
  // 室外：存档；屋里：只改这一趟（出门恢复存档里的）
  function setThird(on) {moves.stop(); const m = on ? 'third' : 'first'; if (inside) inMode = m; else {WC.mode = m; saveWC();} tInit = false; fpHold = false; drawBtn(); return on;}
  function toggle() {
    if (!ctx.getMode || ctx.getMode() !== 'walk' || busy()) {ctx.toast && ctx.toast('视角', '步行时才能切第一 / 第三人称'); return;}
    const on = setThird(mode() !== 'third');
    ctx.toast && ctx.toast(on ? '第三人称' : '第一人称', (on ? 'V 切回第一人称' + (inside ? '' : ' · 滚轮调远近') : 'V 切到第三人称，看得见自己') + (inside ? ' · 出门恢复原来的视角' : ''));
  }
  addEventListener('keydown', e => {
    if (e.code !== 'KeyV' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (!ctx.getMode || ctx.getMode() !== 'walk' || busy()) return;
    toggle();
  });
  // 底栏「视角」按钮（骑车后面）：图标 + 当前是第几人称，点一下切换（同 V）
  const ICON1 = '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><ellipse cx="20" cy="21" rx="15" ry="9.5" fill="#fff" stroke="#3b3a4a" stroke-width="2.6"/><circle cx="20" cy="21" r="6" fill="#4f8fd8" stroke="#3b3a4a" stroke-width="2.2"/><circle cx="20" cy="21" r="2.4" fill="#3b3a4a"/><circle cx="22.5" cy="18.6" r="1.4" fill="#fff"/></svg>';
  const ICON3 = '<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="24" cy="13" r="6.5" fill="#ffd9b8" stroke="#3b3a4a" stroke-width="2.4"/><path d="M15.5 35c0-6.5 3.8-11 8.5-11s8.5 4.5 8.5 11z" fill="#ff8a5c" stroke="#3b3a4a" stroke-width="2.4" stroke-linejoin="round"/><path d="M4 24l7-3.5v7z" fill="#4f8fd8" stroke="#3b3a4a" stroke-width="2.2" stroke-linejoin="round"/><rect x="2.5" y="19" width="6" height="10" rx="1.6" fill="#4f8fd8" stroke="#3b3a4a" stroke-width="2.2"/></svg>';
  let btn = null, btnM = '';
  function drawBtn() {
    if (!btn) return; const m = mode(); if (m === btnM) return; btnM = m;
    btn.innerHTML = (m === 'third' ? ICON3 : ICON1) + (m === 'third' ? '第三人称' : '第一人称') + '<kbd>V</kbd>';
    btn.title = '视角：现在是' + (m === 'third' ? '第三人称（看得见自己）' : '第一人称') + (inside ? '；在室内，出门恢复原来的视角' : '') + '。点一下或按 V 切换';
  }
  (function addBtn(n = 0) {
    const after = document.querySelector('#bar .grp [data-m="bike"]'); if (!after) {if (n < 60) setTimeout(() => addBtn(n + 1), 500); return;}
    if (document.querySelector('#bar [data-view]')) return;
    btn = document.createElement('button'); btn.dataset.view = '1'; after.after(btn); drawBtn();
    btn.addEventListener('click', e => {e.preventDefault(); toggle(); btn.blur();});
  })();
  setInterval(drawBtn, 500);
  renderer.domElement.addEventListener('wheel', e => {
    if (mode() !== 'third' || inside || !ctx.getMode || ctx.getMode() !== 'walk' || busy()) return;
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
  ctx.openCharCreate = (opts = {}) => import('./charcreate.js?v=1012').then(m => m.openCharCreate(ctx, opts)).catch(e => console.error('捏脸界面', e));
  const titleGone = () => !document.getElementById('load') && !document.getElementById('xtitle');
  {const iv = setInterval(() => {
    if (!titleGone()) return; clearInterval(iv);
    if (isNew && !rd('xm.avatar')) ctx.openCharCreate({first: true});   // 新玩家：开局先捏脸、起名字
    else if (rd('xm.avatarHint')) setTimeout(() => {const t = {title: '去捏个脸吧', text: '手机里新加了「形象」App：捏脸、换装、起名字都在里面', ms: 6000}; if (window.xmUI && xmUI.tip) xmUI.tip(t); else ctx.toast && ctx.toast(t.title, t.text);}, 4000);
  }, 400);}

  return ctx.avatar = {
    passenger:()=>buildBody(), releasePassenger:disposeBody,
    poseForMirror, wave, moves, get: () => Object.assign({}, LOOK), set, mesh: holder, snapshot, profile, setName, walkCam, busy,
    third: () => mode() === 'third', setThird, toggle, inside: () => inside, glow, hint: () => !!rd('xm.avatarHint'), tris: () => body ? countTris(body) : 0, isNew,
  };
}
