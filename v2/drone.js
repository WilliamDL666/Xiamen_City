import * as T from 'three';
import { studio } from './room_studio.js?v=1012';

// 机头朝局部 -Z。四片半透明旋翼合成一批，顶点按各自的轴心反向旋转。
export function quad(parent) {
  const { box, cyl, finish } = studio(parent),
    ivory = '#e9e7dc',
    dark = '#293240',
    orange = '#ff6827';
  box(0, 0.006, 0, 0.23, 0.115, 0.342, dark, 0.045);
  box(0, 0.05, 0, 0.218, 0.08, 0.37, ivory, 0.035);
  box(0, 0.09, 0.008, 0.105, 0.008, 0.18, '#abafb3', 0.004);
  box(0, 0.033, 0.177, 0.13, 0.022, 0.012, '#59ffd6');
  for (let i = -2; i <= 2; i++) box(0.024 * i, -0.006, 0.171, 0.011, 0.031, 0.01, '#090e18');
  box(0, -0.076, -0.138, 0.115, 0.094, 0.116, dark, 0.02);
  cyl(0, -0.076, -0.206, 0.041, 0.026, ivory, Math.PI / 2);
  cyl(0, -0.076, -0.222, 0.034, 0.013, '#142738', Math.PI / 2);
  const v = [],
    h = [];
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      const x = 0.262 * i,
        z = 0.214 * j;
      box(0.161 * i, 0.018, 0.123 * j, 0.33, 0.046, 0.055, ivory, 0.017, -i * j * 0.7);
      cyl(x, 0.049, z, 0.047, 0.068, dark);
      cyl(x, 0.082, z, 0.045, 0.014, j > 0 ? orange : '#7cfff2');
      cyl(x, 0.103, z, 0.02, 0.029, dark);
      box(x, -0.056, z, 0.035, 0.166, 0.041, ivory, 0.01);
      box(x, -0.137, z, 0.037, 0.016, 0.048, dark, 0.005);
      for (let k = 0; k < 32; k++)
        for (const a of [null, k, k + 1]) {
          const t = (a * Math.PI) / 16,
            r = a === null ? 0 : 0.189;
          v.push(x + r * Math.cos(t), 0.1, z + r * Math.sin(t));
          h.push(x, z, i * j);
        }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('hub', new T.Float32BufferAttribute(h, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'attribute vec3 hub; varying vec3 p;void main(){p=vec3(position.xz-hub.xy,hub.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 p; uniform float time;void main(){float r=length(p.xy);float b=abs(sin(atan(p.y,p.x)+time*p.z+2.*r));gl_FragColor=vec4(mix(vec3(.08,.12,.16),vec3(.99,.61,.2),smoothstep(.17,.18,r)),.14+.48*(1.-smoothstep(.05,.24,b))+.09*smoothstep(.17,.18,r));}',
  });
  const root = finish();
  root.add(new T.Mesh(g, mat));
  root.userData.noFarCull = true;
  root.name = '海风 · 四旋翼';
  return { root, spin: (t) => (mat.uniforms.time.value = t * 36) };
}
export function makeDrone(ctx, frame, close, shoot) {
  const { camera: c, scene, ground } = ctx,
    { controls: k } = window.__v2;
  const { root, spin } = quad(scene);
  root.visible = false;
  const keys = new Set(),
    way = [],
    pos = new T.Vector3(),
    dir = pos.clone(),
    vel = pos.clone(),
    want = pos.clone(),
    cam = pos.clone(),
    home = pos.clone();
  let back = null,
    t = 0,
    yaw = 0,
    pitch = 0,
    chase = true,
    returning = false,
    climb = false,
    alert = '',
    touchId = null,
    lastX,
    lastY;
  const hud = document.createElement('div'),
    ft = frame.querySelector('.ft');
  frame.append(hud);
  hud.style.cssText =
    'display:none;position:absolute;inset:0;color:#fff9ed;font:600 13px system-ui;touch-action:none';
  const pad =
    'background:#152235e8;border:1px solid #ffffff50;border-radius:18px;padding:9px 15px;box-shadow:0 3px 15px #1113';
  hud.innerHTML =
    '<div style="position:absolute;left:5%;top:6%;' +
    pad +
    '"><b style="color:#ffbb6a">航拍</b>　<span></span></div><div style="position:absolute;bottom:5%;left:50%;transform:translateX(-50%);width:max-content;max-width:87%;text-align:center;line-height:1.65;' +
    pad +
    '">WASD 平移　Q 降 E 升　Shift 加速　拖动 / 方向键转向　V 换镜　空格拍照　R 返航　Esc 收起</div>';
  const meter = hud.querySelector('span');
  if (navigator.maxTouchPoints) {
    hud.lastElementChild.textContent = '拖动转向 · 双指可同时控制升降和平移';
    for (const [code, label, x, y] of [
      ['W', '前', 1, 1],
      ['A', '左', 0, 0],
      ['S', '后', 1, 0],
      ['D', '右', 2, 0],
      ['Q', '降', -2, 0],
      ['E', '升', -1, 0],
      ['V', '视角', -3, 1],
      ['R', '返航', -2, 1],
      ['Shot', '拍照', -1, 1],
      ['Exit', '退出', -1, 2],
    ]) {
      const a = document.createElement('button');
      a.style.cssText =
        'position:absolute;pointer-events:auto;touch-action:none;color:white;width:46px;height:46px;' +
        (x < 0 ? 'right:' : 'left:') +
        (12 + 50 * (x < 0 ? -1 - x : x)) +
        'px;bottom:' +
        (75 + 50 * y) +
        'px;' +
        pad +
        ';padding:0';
      a.textContent = label;
      hud.append(a);
      a.onpointerdown = (e) => {
        e.preventDefault();
        a.setPointerCapture(e.pointerId);
        if (code === 'Exit') close();
        else if (code === 'Shot') shoot();
        else down('Key' + code);
      };
      a.onlostpointercapture = () => keys.delete('Key' + code);
    }
  }
  const reset = () => {
    keys.clear();
    touchId = null;
    vel.setScalar(0);
  };
  const blocked = (x, y, z) => ctx.camBlocked?.(x, z, y);
  const floor = (x, z) => Math.max(0, ground(x, z));
  function start(point, heading) {
    if (back) return;
    back = {
      p: c.position.clone(),
      q: c.quaternion.clone(),
      target: k.target.clone(),
      enabled: k.enabled,
      fov: c.fov,
      near: c.near,
    };
    k.enabled = false;
    c.fov = 64;
    c.updateProjectionMatrix();
    home.set(point.x, Math.max(point.y, floor(point.x, point.z)) + 1.85, point.z);
    pos.copy(home);
    way.length = 0;
    way.push(home.clone());
    reset();
    yaw = heading;
    pitch = -0.145;
    chase = true;
    returning = false;
    climb = true;
    hud.style.display = 'block';
    ft.style.display = 'none';
    tick(0);
  }
  function stop() {
    if (!back) return;
    reset();
    root.visible = false;
    hud.style.display = 'none';
    ft.style.display = '';
    k.enabled = back.enabled;
    k.target.copy(back.target);
    c.position.copy(back.p);
    c.quaternion.copy(back.q);
    c.fov = back.fov;
    c.near = back.near;
    c.updateProjectionMatrix();
    back = null;
    returning = false;
    way.length = 0;
  }
  const look = (x, y) => {
    yaw += x;
    pitch = T.MathUtils.clamp(pitch + y, -1.54, 1.19);
  };
  function down(code) {
    if (code === 'KeyV') chase = !chase;
    if (code === 'KeyR') {
      climb = false;
      returning = !returning;
      reset();
    }
    keys.add(code);
  }
  const input = (e) => {
    if (!back || !/^((Key[WASDQERV])|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) return false;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.type === 'keyup') keys.delete(e.code);
    else if (!e.repeat) down(e.code);
    return true;
  };
  addEventListener('keyup', input, true);
  addEventListener('blur', reset);
  const cv = ctx.renderer.domElement;
  cv.addEventListener('pointerdown', (e) => {
    if (back) {
      touchId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      cv.setPointerCapture(e.pointerId);
    }
  });
  cv.addEventListener('lostpointercapture', () => (touchId = null));
  cv.addEventListener('pointermove', (e) => {
    if (!back) return;
    if (document.pointerLockElement === cv) look(e.movementX * 0.003, -e.movementY * 0.003);
    else if (e.pointerId === touchId) {
      look((e.clientX - lastX) * 0.005, (lastY - e.clientY) * 0.005);
      lastX = e.clientX;
      lastY = e.clientY;
    }
  });
  addEventListener(
    'wheel',
    (e) => {
      if (!back) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      c.fov = T.MathUtils.clamp(c.fov + Math.sign(e.deltaY) * 4, 30, 82);
      c.updateProjectionMatrix();
    },
    { capture: true, passive: false },
  );
  const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
  // 按飞行轨迹倒放返航。每半米分段检查地形与建筑，转弯也记录，避免切角。
  function move(dt) {
    const dx = axis('KeyD', 'KeyA'),
      dz = axis('KeyW', 'KeyS'),
      dy = axis('KeyE', 'KeyQ'),
      speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 28 : 10;
    if (dy || pos.y > home.y + 5) climb = false;
    const s = Math.sin(yaw),
      co = Math.cos(yaw),
      f = speed / Math.max(1, Math.hypot(dx, dz));
    want.set((s * dz + co * dx) * f, climb ? 3.5 : dy * speed * 0.72, (s * dx - co * dz) * f);
    vel.lerp(want, 1 - Math.exp(-8 * dt));
    const n = Math.max(1, Math.ceil((vel.length() * dt) / 0.48)),
      B = ctx.camBounds || ctx.W.bounds;
    for (let j = 0; j < n; j++) {
      const step = dt / n,
        x = pos.x + vel.x * step,
        z = pos.z + vel.z * step,
        y = T.MathUtils.clamp(pos.y + vel.y * step, floor(pos.x, pos.z) + 1.4, home.y + 380);
      if (!blocked(pos.x, y, pos.z)) pos.y = y;
      else {
        climb = false;
        alert = '上方或下方有遮挡';
      }
      if (x < B[0] || z < B[1] || x > B[2] || z > B[3] || Math.hypot(x - home.x, z - home.z) > 1500)
        alert = '已到航程边缘';
      else if (pos.y < floor(x, z) + 1.39 || blocked(x, pos.y, z)) {
        alert = '前方有遮挡';
        vel.x = vel.z = 0;
      } else {
        pos.x = x;
        pos.z = z;
      }
      if (way.at(-1).distanceToSquared(pos) > 0.16) {
        way.push(pos.clone());
        if (way.length >= 24000) {
          returning = true;
          break;
        }
      }
    }
  }
  function tick(dt) {
    if (!back) return;
    dt = Math.min(dt, 0.1);
    t += dt;
    alert = '';
    look(axis('ArrowRight', 'ArrowLeft') * 1.65 * dt, axis('ArrowUp', 'ArrowDown') * 1.2 * dt);
    if (returning) {
      let step = dt * 28;
      while (way.length && step > 0) {
        const p = way.at(-1),
          d = p.distanceTo(pos);
        if (d > step) {
          pos.lerp(p, step / d);
          break;
        }
        pos.copy(way.pop());
        step -= d;
      }
      if (!way.length) {
        close();
        return;
      }
    } else move(dt);
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    root.position.copy(pos);
    root.position.y += 0.024 * Math.sin(t * 3);
    root.rotation.set(
      -0.008 * vel.dot(dir),
      -yaw,
      -0.009 * (vel.x * Math.cos(yaw) + vel.z * Math.sin(yaw)),
      'YXZ',
    );
    spin(t);
    c.position.copy(pos);
    root.visible = chase;
    if (chase) {
      for (let j = 1; j <= 8; j++) {
        cam.copy(pos).addScaledVector(dir, -j * 0.255);
        cam.y += 0.043 * j;
        if (cam.y < floor(cam.x, cam.z) + 0.36 || blocked(cam.x, cam.y, cam.z)) {
          if (j < 5) {
            c.position.copy(pos);
            root.visible = false;
          }
          break;
        }
        c.position.copy(cam);
      }
    }
    if (c.near !== 0.16) {
      c.near = 0.16;
      c.updateProjectionMatrix();
    }
    k.target.copy(c.position).addScaledVector(dir, 15);
    c.lookAt(k.target);
    const text =
      (returning ? '返航中 · R 取消' : alert || (climb ? '起飞' : root.visible ? '跟拍' : '机载')) +
      '　离地 ' +
      Math.round(pos.y - floor(pos.x, pos.z)) +
      ' m　距起点 ' +
      Math.round(pos.distanceTo(home)) +
      ' m';
    if (meter.textContent !== text) meter.textContent = text;
  }
  ctx.onFrame.push(tick);
  return {
    start,
    stop,
    input,
    get active() {
      return !!back;
    },
    get returning() {
      return returning;
    },
    position: pos,
  };
}
