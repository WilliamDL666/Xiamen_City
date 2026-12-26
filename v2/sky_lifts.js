// 两栋楼共用轿厢与镜头。轿厢沿临海外墙上升，窗外就是主场景，不复制城市或创建第二个渲染器。
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {liftCabin,deckStudio} from './finish_lift.js?v=1012';
function build(ctx, name) {
  const T = ctx.THREE, root = new T.Group(), batches = new Map();
  root.name = name;
  const add = (geo, color, kind = 'solid') => {
    const tint = new T.Color(color), v = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < v.length; i += 3) tint.toArray(v, i);
    geo.setAttribute('color', new T.BufferAttribute(v, 3));
    if (!batches.has(kind)) batches.set(kind, []);
    batches.get(kind).push(geo);
  };
  const box = (x, y, z, w, h, d, color, kind) =>
    add(new T.BoxGeometry(w, h, d).translate(x, y, z), color, kind);
  function sign(x, y, z, w, h, text, reversed = false) {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 144;
    const q = c.getContext('2d');
    q.fillStyle = '#142432'; q.fillRect(0, 0, 1024, 144);
    q.font = 'bold 74px "Microsoft YaHei", sans-serif'; q.textBaseline = 'middle'; q.textAlign = 'center';
    q.fillStyle = '#ffe2a7'; q.fillText(text, 512, 74, 970);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map, toneMapped: false}));
    panel.position.set(x, y, z); panel.rotation.y = reversed ? Math.PI : 0;
    root.add(panel);
  }
  function finish() {
    for (const [kind, parts] of batches) {
      const mat = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false,
        ...(kind === 'glass' ? {transparent: true, opacity: .085, depthWrite: false} : {})});
      root.add(new T.Mesh(mergeGeometries(parts), mat));
      parts.forEach(g => g.dispose());
    }
    root.visible = false; ctx.scene.add(root); return root;
  }
  return {add, box, sign, finish};
}

function cabin(ctx, motor) {
  const {box, finish} = build(ctx, motor ? '帝景苑 · 汽车升降机' : '海景观光梯');
  const w = motor ? 3.7 : 1.9, d = motor ? 5.9 : 1.65, h = motor ? 4.3 : 3.1;
  const brass = '#cd9c61', glow = '#fff1c5', dark = '#182738';
  box(0, -.1, 0, 2*w, .2, 2*d, dark);
  box(0, h, 0, 2*w, .12, 2*d, '#304251');
  if(!motor){
    box(0,.111,0,2*w-.22,.024,2*d-.22,'#bc9d75');
    box(0,.128,0,2*w-.44,.015,2*d-.44,'#406079');
    for(let i=-5;i<=5;i++)box(i*.255,.139,0,.244,.01,2*d-.83,i%2?'#947458':'#a2805e');
    for(const v of [-1,1])box(0,.151,v*(d-.45),2.86,.013,.043,'#e1bd73');
  }
  for (const s of [-1, 1]) {
    box(s*w, h/2, 0, .036, h, 2*d, '#c5eeff', 'glass');
    box(0, h/2, s*d, 2*w, h, .035, '#c5eeff', 'glass');
    box(s*(w-.06), 1, 0, .095, .07, 2*d, brass);
    box(s*(w-.12), h-.08, 0, .09, .05, 2*d, glow);
    box(s*(w-.12), .08, 0, .06, .05, 2*d, '#abf5f0');
    for (const z of [-d, 0, d]) {
      box(s*(w-.055), h/2, z, .12, h, .15, dark);
      box(s*(w-.12), h/2, z, .024, h, .068, brass);
    }
    box(0, .15, s*d, 2*w, .3, .1, dark);
    box(0, 1, s*(d-.12), 2*w, .07, .076, brass);
    box(0, 1.034, s*(d-.12), 2*w, .012, .076, glow);
    box(0, h-.14, s*d, 2*w, .21, .13, dark);
    box(0, h-.25, s*(d-.05), 2*w, .03, .1, glow);
    for (const f of [.68, .94]) box(s*w*f, h/2, d, .066, h, .08, '#8b704d');
    if (motor) {
      box(s*1.35, .007, 0, .075, .014, 2*d, glow);
      for (let i = -6; i <= 6; i++) box(s*2.35, .012, i*.78, .93, .02, .036, '#50616a');
    }
  }
  const cab=finish();
  liftCabin(cab,motor,w,h,d);
  return cab;
}

export function skyLifts(ctx) {
  if (ctx.skyLifts) return ctx.skyLifts;
  const cabins = [], {camera} = ctx;
  // 原调度中车辆过场以 S 为视点。只在渲染此次升降的瞬间借用视点，控制和存档读取的车辆位置保持不变。
  const savedFocus = new ctx.THREE.Vector3();
  let pendingFocus = false;
  function restoreFocus() {
    if (!pendingFocus) return;
    pendingFocus = false;
    const S = ctx.drive.S;
    S.x = savedFocus.x; S.y = savedFocus.y; S.z = savedFocus.z;
  }
  (ctx.onFrame ||= []).unshift(restoreFocus);
  const style = document.createElement('style');
  style.textContent = '.in-sky-lift :is(#bar,#cross,#speed,#toast,.xprompt){visibility:hidden!important}';
  document.head.appendChild(style);
  const hud = document.createElement('div');
  hud.style.cssText = 'display:none;position:fixed;inset:0;z-index:65;pointer-events:auto;background:linear-gradient(180deg,#06192842,transparent 26%,transparent 74%,#06192855);font:600 14px "Microsoft YaHei",sans-serif;color:#fff7e7';
  hud.innerHTML = '<div style="display:flex;align-items:center;gap:16px;position:absolute;top:7%;left:50%;transform:translateX(-50%);padding:10px 18px;background:#11273be8;border:1px solid #f5ce87;border-radius:18px;white-space:nowrap"><b style="font:bold 25px monospace;color:#ffda95"></b><span></span><button style="font:inherit;color:#243846;background:#ffebc6;border:0;padding:7px 12px;border-radius:12px;cursor:pointer">跳过</button></div>';
  document.body.appendChild(hud);
  const indicator = hud.querySelector('b');
  let running = null;
  hud.querySelector('button').onclick = () => running?.finish();
  addEventListener('keydown', e => {
    if (!running || e.metaKey || e.altKey || e.ctrlKey) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (e.code === 'Escape') running.finish();
  }, true);
  function ride({name, at, theta, from, to, car, done, door}) {
    if (running || ctx.cutscene) return false;
    ctx.sharedBike?.release();
    document.exitPointerLock?.();
    const k = car ? 1 : 0, cage = cabins[k] ||= cabin(ctx, !!car);
    cage.visible = true; cage.rotation.y = theta;
    const [x,z] = at, duration = Math.max(2.2, Math.min(7, 2.1 + Math.abs(to.y - from.y)/49));
    const saved = camera.fov;
    document.body.classList.add('in-sky-lift');
    camera.fov = car ? 68 : 74; camera.updateProjectionMatrix();
    hud.querySelector('span').textContent = name + ' · ' + to.n;
    hud.style.display = 'block';
    const motor = car?.model;
    let time = 0;
    function finish() {
      if (!running) return;
      restoreFocus();
      document.body.classList.remove('in-sky-lift');
      running = null; ctx.cutscene = null; hud.style.display = 'none'; cage.visible = false;
      camera.fov = saved; camera.updateProjectionMatrix();
      door?.(0);done();
    }
    function tick(dt) {
      time += dt;
      if (time >= duration) {finish(); return;}
      const u = time / duration, s = u*u*(3-2*u), y = from.y + (to.y-from.y)*s;
      cage.position.set(x, y, z);
      if(door){
        const k=Math.max(0,1-Math.abs(y-(ctx.MALL.Y0+ctx.MALL.LV[0]))/.93);
        door(k*k*(3-2*k));
      }
      if (dt > 0) {
        const S = ctx.drive.S;
        if (!pendingFocus) savedFocus.set(S.x, S.y, S.z);
        pendingFocus = true; S.x = x; S.y = y; S.z = z;
      }
      indicator.textContent = (to.y > from.y ? '▲ ' : '▼ ') + Math.round(from.f + (to.f - from.f)*s) + 'F';
      cage.userData.setLevel?.(indicator.textContent);
      if (motor) {
        motor.position.set(x, y + .02, z);
        motor.rotation.set(0, theta + Math.PI, 0);
      }
      const ax = car ? -2.25 + s*.37 : .035, az = car ? -5.23 : -.99;
      camera.position.set(x + ax*Math.cos(theta) + az*Math.sin(theta), y + (car ? 2.05 : 1.71), z - ax*Math.sin(theta) + az*Math.cos(theta));
      camera.rotation.set(car ? -.14 : -.055 - .23*Math.min(1, Math.max(0,y)/130), theta + Math.PI + (car ? .41 : .025), 0, 'YXZ');
    }
    running = {name, finish};
    ctx.cutscene = tick; tick(0); return true;
  }
  return ctx.skyLifts = {ride, get busy() {return !!running;}, get name() {return running?.name;}};
}

function collectionRoom(ctx, floor) {
  const T = ctx.THREE, {add, box, sign, finish} = build(ctx, '帝景苑 · 空中车库');
  const ink = '#152331', bronze = '#c29663', white = '#fff2cf', led = '#9eece5';
  box(0, -.12, 0, 21, .24, 16, '#314453');
  box(0, 4.34, 0, 21, .18, 16, '#192831');
  for (let i = -10; i <= 10; i++) box(i, .003, 0, .015, .006, 16, '#192833');
  for (let i = -7; i <= 7; i++) box(0, .003, i, 21, .006, .015, '#192833');
  for (const s of [-1,1]) {
    box(s*10.4, 2, 0, .2, 4.6, 16, '#6c4834');
    box(0, 2, s*7.95, 21, 4.6, .1, ink);
    for (let i = -24; i <= 24; i++) box(s*10.26, 2, i*.32, .16, 4.6, .115, '#382c28');
    for (const y of [.15,4.08]) {
      box(s*10.1, y, 0, .065, .07, 16, white);
      box(0, y, s*7.77, 20.4, .06, .05, bronze);
    }
    for (let i = -3; i <= 3; i++) {
      box(i*3, 2, s*7.85, .055, 4, .06, bronze);
      box(i*3, 4.21, s*3.9, .055, .09, 7.7, '#74828c');
    }
    for (const x of [-6,0,6]) box(x,4.17,s*4.25,5.45,.08,.16,white);
    for (let i = 0; i < 3; i++) box(s*(4.4+i*.18), 2, 7.73, .06, 4, .1, i===1?led:bronze);
    box(s*1.16, 1.6, -7.68, 2.24, 3.2, .2, '#7c7168');
    box(s*2.39, 1.6, -7.61, .075, 3.2, .08, white);
  }
  for (const x of [0,-6.7,6.7]) {
    const c = x ? bronze : led;
    box(x, 2, 7.6, 5.65, 3.8, .28, '#243848');
    for (const d of [-1,1]) box(x+d*2.83,2,7.34,.04,3.8,.03,c);
    for (const y of [.25,3.8]) box(x,y,7.34,5.68,.03,.03,c);
    add(new T.CylinderGeometry(2.94, 3, .08, 72).translate(x,.05,1.45),ink);
    for (const y of [.095,4.15]) add(new T.TorusGeometry(2.79, .038, 5, 80).rotateX(Math.PI/2).translate(x,y,1.45),y===.095?c:white);
    sign(x,2.99,7.3,4.5,.63,x ? (x<0?'02   /   私人车位':'03   /   私人车位') : floor+'F   ·   帝景苑  /  01',true);
  }
  sign(0,3.58,-7.55,4.3,.6,'观 光 梯     ↑     顶 层');
  const room = finish();
  // 连续三面海湾剪影灯箱。共用一张画布，离开车库后随房间一起隐藏。
  const art = document.createElement('canvas'); art.width = 1536; art.height = 256;
  const q = art.getContext('2d'), sky = q.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#102844'); sky.addColorStop(.63,'#327884'); sky.addColorStop(.78,'#eda869'); sky.addColorStop(1,'#173458');
  q.fillStyle = sky; q.fillRect(0,0,1536,256);
  q.fillStyle = '#ffe7be'; q.beginPath(); q.arc(1183,140,31,0,7); q.fill();
  for(let i=0; i<120; i++) q.fillRect(i*179%1536, 17+i*27%97,1.5,1.5);
  for(let i=0; i<2; i++) {
    q.fillStyle = i?'#213956':'#42657b'; q.beginPath(); q.moveTo(0,220);
    for(let x=0; x<=1536; x+=12) q.lineTo(x,159+i*17+10*Math.sin(x*.02+i)+5*Math.cos(x*.072+i));
    q.lineTo(1536,220); q.fill();
  }
  q.fillStyle = '#142c47'; q.fillRect(0,200,1536,56);
  for(let i=0; i<90; i++) {
    const x = 17*i, h = 20+(i*79%51);
    if (x>540 && x<990) continue;
    q.fillStyle = '#142c47'; q.fillRect(x,200-h,15,h);
    for (let y=206-h; y<200; y+=7) {
      q.fillStyle = (y+i)%4===0?'#efb774':'#51858a'; q.fillRect(x+3,y,9,2);
    }
  }
  q.strokeStyle = '#ffdfa5'; q.lineWidth = 2.5;
  q.beginPath(); q.moveTo(500,181); q.lineTo(1010,181); q.moveTo(592,181); q.quadraticCurveTo(633,179,665,110);
  q.quadraticCurveTo(768,222,871,110); q.quadraticCurveTo(901,179,941,181); q.stroke();
  q.fillStyle = '#ffdca9'; for(const x of [665,871]) q.fillRect(x-2,100,5,101);
  for(let i=0; i<160; i++) {q.fillStyle = i%3?'#396073':'#c79561'; q.fillRect(31*i%1536,201+(19*i)%45,7+i%27,2);}
  const map = new T.CanvasTexture(art); map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(new T.PlaneGeometry(19.14,3.18),new T.MeshBasicMaterial({map,toneMapped:false}));
  panel.position.set(0,1.96,7.4); panel.rotation.y = Math.PI; room.add(panel);
  deckStudio(room);
  return room;
}

// 大堂与地面道路隔着裙楼广场。沿车道折线求最近投影，不能只取端点，否则可能相差一整条街。
function lanePoint(ctx, stand) {
  let best;
  for (const lane of ctx.street?.ST?.lanes || []) {
    for (let i = 1; i < lane.p.length; i++) {
      const [a,b] = lane.p[i-1], dx = lane.p[i][0]-a, dz = lane.p[i][1]-b;
      const t = Math.min(1,Math.max(0,((stand[0]-a)*dx+(stand[1]-b)*dz)/(dx*dx+dz*dz || 1)));
      const x = a + t*dx, z = b + t*dz, d = Math.hypot(x-stand[0],z-stand[1]);
      if (!best || d<best.d) best = {x,z,d,yaw:Math.atan2(dx,dz)};
    }
  }
  return best;
}

export function makeSkyGarage(ctx, {L2W, W2L, theta, stand, at, home, lobby, enterHome, enterLobby, nearLift}) {
  // 塔身玻璃的封顶面在住宅地板下 3 米，车库连顶灯一起置于封顶面以下。
  const lift = skyLifts(ctx), deck = {y:home.y - 7.65, f:home.f - 2, n:'空中车库'};
  const [cx,cz] = L2W(0,0), {drive} = ctx;
  let room, road, shown = [], current = '', loading = false;
  const zone = (x,z,y) => {
    if (Math.abs(y - deck.y) > 2.6 || Math.abs(x-cx)>15 || Math.abs(z-cz)>15) return false;
    const [a,b] = W2L(x,z); return Math.abs(a)<11 && Math.abs(b)<8.5;
  };
  const inside = () => {
    const p = ctx.__P;
    return ctx.getMode() === 'walk' && p && zone(p.x,p.z,p.y);
  };
  ctx.surfaces.push((x,z,y) => zone(x,z,y) ? deck.y : null);
  ctx.freeZones.push(zone);
  ctx.blockers.push((x,z,y) => {
    if (!zone(x,z,y)) return false;
    const [a,b] = W2L(x,z);
    return Math.abs(a)>9.77 || Math.abs(b)>7.15 || (b< -6.704 && Math.abs(a)>3.29) || shown.some((o,i) => o && Math.hypot(a-[0,-6.7,6.7][i], b-1.45) < 2.77);
  });

  const ids = () => ctx.garage.CAT.filter(c => ctx.garage.G.owned.includes(c.id) && !c.bike && !c.moto && !c.st?.moto).map(c => c.id);
  function display(id) {
    if (!room || (current===id && shown[0])) return;
    const all = ids(), idx = all.indexOf(id);
    current = id;
    shown.forEach(o => {if (o) room.remove(o);}); shown = [];
    for (let i = 0; i < Math.min(3,all.length); i++) {
      const pick = all[(idx+i)%all.length];
      ctx.garage.model(pick).then(m => {
        if (current!==id || !m || shown[i]) return;
        const copy = m.group.clone(true);
        copy.position.set([0,-6.7,6.7][i],.1,1.45);
        copy.rotation.y = Math.PI + [ .58,-.56,.56 ][i];
        room.add(copy); shown[i] = copy;
      }).catch(err => {console.warn('车库预览',err); if (i===0) ctx.toast('车辆预览未能载入','可以换一辆或返回住宅');});
    }
  }
  function arrive() {
    if (!room) {
      room = collectionRoom(ctx, deck.f);
      room.position.set(cx, deck.y, cz); room.rotation.y = theta;
    }
    const [x,z] = L2W(0,-6.05);
    Object.assign(ctx.__P,{x,z,y:deck.y,yaw:theta,pitch:-.04,air:false,vy:0,jT:0});
    room.visible = true;
    const id = ctx.garage.G.cur;
    display(ids().includes(id)?id:'mint');
  }
  function walk(from,to,done) {
    return lift.ride({name:'帝景苑观光梯',at,theta,from,to,done});
  }
  function select(id) {
    if (!inside() || loading || lift.busy) return false;
    if (!ids().includes(id)) {ctx.toast('汽车升降机仅供汽车使用','请选择已拥有的汽车'); return false;}
    display(id);
    return true;
  }
  async function motor(up) {
    const garage = ctx.garage;
    if (loading || lift.busy || garage.busy() || ctx.cutscene || ctx.vehicleEnergy?.busy()) return;
    const id = up ? drive.carModelId : current;
    if (!ids().includes(id) || (up && drive.vehicle !== 'car')) {ctx.toast('请驾驶自己的汽车进入'); return;}
    if (up && Math.abs(drive.S.v)>1.2) {ctx.toast('请先停车','停稳后按 P 进汽车梯');return;}
    if (garage.hasPassenger()) {ctx.toast('车上有乘客','先完成这次行程'); return;}
    loading = true;
    try {
      if (!up) {
        // 等待模型时允许返回，超时后不调用 equip，避免旧请求覆盖玩家新选择。
        await Promise.race([garage.model(id), new Promise((_,reject) => setTimeout(() => reject(new Error('车辆加载超时')),12000))]);
        if (!inside() || ctx.cutscene || current!==id || !await garage.equip(id,true)) return;
      }
      const model = drive.car;
      model.visible = true;
      lift.ride({name:'帝景苑汽车梯',at,theta,from:up?lobby:deck,to:up?deck:lobby,car:{model},done:() => {
        if (up) {
          garage.arriveByLift(stand,theta);
          arrive();
        } else {
          garage.departByLift(road,stand);
          ctx.toast('驶出帝景苑',garage.byId(id).n+' · 已停稳，可直接开走');
        }
      }});
    } catch (e) {console.warn('汽车升降机',e);ctx.toast('车辆未能就绪','请重试或选择其他车辆');}
    finally {loading = false;}
  }
  const bar = document.createElement('div');
  bar.style.cssText = 'display:none;position:fixed;bottom:clamp(138px,21vh,210px);left:50%;transform:translateX(-50%);max-width:94vw;width:max-content;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px;background:#fff9eef7;color:#3b3029;padding:7px 9px;border:1px solid #ffc179;box-shadow:0 4px 18px #21263852;border-radius:16px;font:600 14px "Microsoft YaHei",sans-serif;z-index:24';
  document.body.appendChild(bar);
  let page = '', signature = '';
  function action(code) {
    if (!page || lift.busy || ctx.cutscene || ctx.garage.open) return;
    if (page==='deck' && inside()) {
      const all = ids(), i = all.indexOf(current);
      if (code==='KeyC') ctx.garage.toggle(true);
      else if (code==='BracketLeft' || code==='BracketRight') select(all[(i+(code==='BracketLeft'?-1:1)+all.length)%all.length]);
      else if (code==='KeyF' || code==='Digit3') motor(false);
      else if (code==='KeyP') walk(deck,home,enterHome);
      else if (code==='Digit6') walk(deck,lobby,enterLobby);
      else return;
    } else if (code==='KeyP') {
      if (page==='drive') motor(true);
      else walk(page==='home'?home:lobby,deck,arrive);
    } else return;
    return true;
  }
  function label(text,code,accent) {
    const el = document.createElement(code?'button':'span');
    el.textContent = text;
    el.style.cssText='padding:8px 10px;border-radius:10px;border:0;font:inherit;color:inherit;'+(code?'cursor:pointer;background:#ffe7c5;':'')+(accent?'background:#ea702c;color:white;':'');
    if (code) el.onclick = () => action(code);
    bar.appendChild(el);
  }
  document.querySelector('#bar [data-m="drive"]')?.addEventListener('click',e => {
    if (!inside()) return;
    e.stopImmediatePropagation(); e.preventDefault(); action('Digit3');
  },true);
  addEventListener('keydown',e => {
    if (!page || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,[contenteditable]')) return;
    if (e.repeat) {
      if (page==='deck' && (e.code==='Digit3' || e.code==='KeyF')) {e.stopImmediatePropagation();e.preventDefault();}
      return;
    }
    if (action(e.code)) {e.stopImmediatePropagation();e.preventDefault();}
  },true);
  ctx.onFrame.push(() => {
    const inRoom = inside(), S = drive.S;
    if (room) room.visible = !!inRoom && !lift.busy;
    if (!road && ctx.street?.ST?.lanes?.length) road = lanePoint(ctx,stand);
    page = '';
    if (!ctx.cutscene && ctx.garage && !ctx.garage.open && !ctx.phoneUI?.open && !ctx.ticketUI?.isOpen) {
      if (inRoom) page = 'deck';
      else if (ctx.getMode()==='drive' && drive.vehicle==='car' && S.y < lobby.y + 10 &&
        (Math.hypot(S.x-stand[0],S.z-stand[1])<32 || (road && Math.hypot(S.x-road.x,S.z-road.z)<19))) page = 'drive';
      else if (ctx.getMode()==='walk') page = nearLift();
    }
    if (page==='deck' && !room) arrive();
    const tag = page + (page==='deck'?current + loading + ctx.garage.G.owned.length:'');
    if (tag===signature) return;
    signature = tag; bar.replaceChildren(); bar.style.display = page?'flex':'none';
    if (page==='deck') {
      const all = ids();
      if (all.length>1) label('‹','BracketLeft');
      label(loading?'车辆准备中…':ctx.garage.byId(current).n + ' · ' + (all.indexOf(current)+1)+'/'+all.length);
      if (all.length>1) label('›','BracketRight');
      label('C  选车','KeyC'); label('F  驾车下楼','KeyF',true); label('P  回住宅','KeyP'); label('6  到大堂','Digit6');
    } else if (page) label(page==='drive'?'P  停车乘汽车梯上楼':'P  '+deck.f+'F 空中车库','KeyP',true);
  });
  return ctx.skyGarage = {inside,select,deck,get road(){return road;},get selected(){return current;}};
}
