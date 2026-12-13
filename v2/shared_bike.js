// 路边共享单车。每辆车只有一个车位记录，借出时跳过这个实例，归还时更新原记录。
// 沿用步行的地表和碰撞检测，不调用私人电动车的车库、耗电和传送逻辑。
export function makeSharedBike(ctx, spots) {
  const {THREE, scene} = ctx, frame = new THREE.Group(), handle = new THREE.Object3D();
  frame.name = '共享单车 · 骑行中';
  frame.visible = false;
  frame.userData.noFarCull = true;
  handle.position.set(0, 1.135, .34);
  frame.add(handle);
  scene.add(frame);
  const wheels = [], cranks = [];
  const crankY = .55, crankZ = -.079, radius = .118;
  let active = null, near = null, nearest = Infinity, speed = 0, phase = 0, turn = 0, safe = null;
  function install(model) {
    model.traverse(o => {
      if (!o.isMesh && /^wheel-/.test(o.name)) wheels.push(o);
      if (o.isMesh) {
        o.castShadow = true;
        o.material.userData.noToy = true;
        if (o.material.name === 'c_body') {
          o.material.color.set('#20b4ff');
          o.material.emissive.copy(o.material.color).multiplyScalar(.16);
        }
      }
    });
    // 停车实例保留脚撑。骑行模型去掉合在黑色网格底部的固定脚撑和脚踏。
    const part = model.getObjectByName('body__c_black');
    if (part) {
      const geo = part.geometry, pos = geo.attributes.position, idx = geo.index, keep = [];
      for (let i = 0; i < (idx?.count ?? pos.count); i += 3) {
        const a = idx ? idx.getX(i) : i;
        if (pos.getY(a) > .45) keep.push(a, idx ? idx.getX(i + 1) : i + 1, idx ? idx.getX(i + 2) : i + 2);
      }
      geo.setIndex(keep);
    }
    frame.add(model);
    const steel = new THREE.MeshStandardMaterial({color: 0x283a53, roughness: .45});
    const box = (parent, w, h, d, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel);
      o.position.set(x, y, z); parent.add(o); return o;
    };
    box(frame, .055, .24, .054, 0, crankY - .115, crankZ);
    box(frame, .215, .04, .04, 0, crankY, crankZ);
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * .1, crankY, crankZ);
      frame.add(arm);
      box(arm, .025, radius, .02, 0, radius / 2, 0);
      const pedal = box(arm, .133, .028, .105, side * .066, radius, 0);
      cranks.push({arm, pedal});
    }
  }

  const prompt = document.createElement('div');
  prompt.className = 'panel xprompt';
  prompt.style.display = 'none';
  document.body.appendChild(prompt);
  let label = '';
  function show(title, tip) {
    if (label === title) return;
    label = title;
    prompt.style.display = title ? 'flex' : 'none';
    if (title) prompt.innerHTML = '<kbd>F</kbd><div><span>' + title + '</span><small>' + tip + '</small></div>';
  }
  function begin() {near = null; nearest = 1.85 ** 2;}
  function offer(slot, y) {
    const p = ctx.__P;
    if (!p || active || Math.abs(y - p.y) > 1.1) return;
    const d = (slot[0] - p.x) ** 2 + (slot[1] - p.z) ** 2;
    if (d < nearest) {nearest = d; near = slot;}
  }
  function entrance(x, z) {
    for (const st of ctx.metro?.publicStations || []) for (const {stand} of st.ENTS || [])
      if ((x - stand[0]) ** 2 + (z - stand[1]) ** 2 < 2.5 ** 2) return true;
    return false;
  }
  function available() {
    const p = ctx.__P;
    return (active || near) && p && ctx.getMode() === 'walk' && !p.air && !p.jT &&
      !ctx._ferry?.ride && !ctx.avatar?.busy?.() && !ctx.bikeBusy() &&
      (active || ((p.x - near[0]) ** 2 + (p.z - near[1]) ** 2 <= 1.85 ** 2 && !entrance(p.x, p.z)));
  }

  // 车把、轮心和尾轮各采一点，避免并排停车时互相穿插。
  function clear(x, z, yaw, person = false) {
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    for (const other of spots) {
      if (other === active || Math.abs(other[0] - x) > 2 || Math.abs(other[1] - z) > 2) continue;
      const s = Math.sin(other[2]), c = Math.cos(other[2]);
      for (let i = person ? 0 : -1; i <= (person ? 0 : 1); i++) for (let j = -1; j <= 1; j++)
        if ((x - other[0] + .55 * (i * sin - j * s)) ** 2 +
            (z - other[1] + .55 * (i * cos - j * c)) ** 2 < .62 ** 2) return false;
    }
    return true;
  }
  function canPark({x, z, y, yaw}) {
    return !ctx.bikeHole(x, z) && !entrance(x, z) && !ctx.blocked(x, z, y) && clear(x, z, yaw);
  }
  function mount(p) {
    const [x, z, yaw] = near, y = ctx.bikeFloor(x, z, p.y);
    if (Math.abs(y - p.y) > .7 || ctx.blocked(x, z, y) || ctx.bikeHole(x, z)) {
      ctx.toast('这辆车旁边有障碍', '靠近旁边的单车再试试');
      return;
    }
    active = near; near = null;
    speed = phase = turn = 0;
    Object.assign(p, {x, y, z, yaw});
    frame.position.set(x, y, z); frame.rotation.y = yaw;
    frame.visible = true;
    ctx.toast('已解锁共享单车', '免费骑行 · W 加速 · A / D 转向 · S 或空格刹车');
  }
  function release(manual = false) {
    if (!active) return;
    const p = ctx.__P;
    if (manual) {
      if (speed > .65) return ctx.toast('请先停稳', '按住 S 或空格刹车');
      if (!canPark(p)) return ctx.toast('这里不方便停车', '请稍往前骑，避开车列和地铁入口');
      safe = [p.x, p.z, p.yaw, p.y];
      for (const angle of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
        const d = angle % Math.PI ? .96 : 1.4;
        const x = p.x + Math.sin(angle + p.yaw) * d, z = p.z + Math.cos(angle + p.yaw) * d;
        const y = ctx.bikeFloor(x, z, p.y);
        if (Math.abs(y - p.y) < .45 && !ctx.blocked(x, z, y) && !ctx.bikeHole(x, z) && clear(x, z, 0, true)) {
          Object.assign(p, {x, z, y});
          break;
        }
      }
      ctx.toast('已原地还车', '本次骑行免费');
    }
    // 切换模式或传送只用最后一个已确认的安全位置，找不到则回到原车位。
    if (safe) for (let i = 0; i < 4; i++) active[i] = safe[i];
    active = near = safe = null;
    speed = phase = turn = 0;
    frame.visible = false;
    show('');
  }
  (ctx.fTake ||= []).push(() => !!available());
  addEventListener('keydown', e => {
    if (e.code !== 'KeyF' || e.defaultPrevented || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) ||
        e.target?.isContentEditable || !available()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) active ? release(true) : mount(ctx.__P);
  }, true);
  (ctx.onFrame ||= []).push(() => {
    if (active && (ctx.getMode() !== 'walk' || ctx._ferry?.ride || ctx.cutscene)) release();
    if (!available()) return show('');
    if (active) show('停稳后还车 · ' + Math.round(speed * 3.6) + ' km/h', 'W 加速 · A / D 转向 · S / 空格刹车');
    else show('免费骑共享单车', '靠近单车按 F 解锁');
  });

  function motion(p, dt, keys) {
    const brake = keys.KeyS || keys.ArrowDown || keys.Space || ctx.bikeBusy();
    const drive = keys.KeyW || keys.ArrowUp;
    speed = Math.min(6.6, Math.max(0, speed + dt * (brake ? -7.5 : drive ? 3.1 : -1.25)));
    turn = +(!!(keys.KeyA || keys.ArrowLeft)) - +(!!(keys.KeyD || keys.ArrowRight));
    p.yaw += turn * dt * (1.45 + .55 * (1 - speed / 6.6));
    return speed * dt;
  }
  function sync(p, dt) {
    if (!active) return;
    const d = Math.hypot(p.x - frame.position.x, p.z - frame.position.z);
    if (d > 3 || Math.abs(p.y - frame.position.y) > 1.2) return release();
    if (dt && d < speed * dt * .2) speed = 0;
    frame.position.set(p.x, p.y, p.z);
    frame.rotation.y = p.yaw;
    for (const wheel of wheels) wheel.rotateX(d / .33);
    phase = (phase + d * 1.55) % (Math.PI * 2);
    for (let i = 0; i < cranks.length; i++) {
      const {arm, pedal} = cranks[i];
      arm.rotation.x = phase + i * Math.PI;
      pedal.rotation.x = -arm.rotation.x;
    }
    if (d && canPark(p)) safe = [p.x, p.z, p.yaw, p.y];
  }
  function pose(body, holder, p) {
    holder.rotation.y = p.yaw;
    holder.position.set(p.x - .24 * Math.sin(p.yaw), p.y + .50, p.z - .24 * Math.cos(p.yaw));
    body.position.y = 0;
    const u = body.userData;
    u.pose?.('bike', 0, turn * .15);
    for (let i = 0; i < 2; i++) {
      const leg = u.legs[i], angle = phase + Math.PI * i;
      leg.rotation.x = -.86 - .4 * Math.sin(angle) - .32 * Math.cos(angle);
      if (!u.pose) continue;
      const knee = leg.children[0];
      // 两节腿对准各自脚踏，鞋底保持水平。
      const down = leg.parent.position.y + .5 - (crankY + radius * Math.cos(angle) + .112);
      const forward = .24 + crankZ + radius * Math.sin(angle) - .046;
      const a = Math.abs(knee.position.y), b = Math.abs(knee.children[0].position.y);
      const cos = (down * down + forward * forward - a * a - b * b) / (2 * a * b);
      knee.rotation.x = Math.acos(Math.max(-1, Math.min(1, cos)));
      leg.rotation.z = (i ? 1 : -1) * .14;
      leg.rotation.x = -Math.atan2(forward, down) -
        Math.atan2(b * Math.sin(knee.rotation.x), a + b * Math.cos(knee.rotation.x));
      knee.children[0].rotation.x = -(leg.rotation.x + knee.rotation.x);
    }
    u.grip?.(handle, true, 0);
  }
  return {install, begin, offer, motion, sync, pose, release, spots, get active() {return active;}, get speed() {return speed;}};
}
