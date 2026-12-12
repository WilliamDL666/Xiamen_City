import { match } from './football_rules.js?v=847';
// 城市里的比赛只在开赛时建模，退出时销毁整组资源。
function teamView(ctx, t, m) {
  const T = ctx.THREE,
    root = new T.Group(),
    tmp = new T.Object3D(),
    color = new T.Color();
  root.position.set(t.cx, t.y + 0.09, t.cz);
  root.rotation.y = -Math.atan2(t.az, t.ax);
  ctx.scene.add(root);
  const material = new T.MeshStandardMaterial({ roughness: 0.76 });
  material.userData.noToy = true;
  function batch(g, n, mat = material) {
    const o = new T.InstancedMesh(g, mat, n);
    o.frustumCulled = false;
    root.add(o);
    o.count = 0;
    return o;
  }
  const shapes = batch(new T.SphereGeometry(1, 10, 8), 580);
  const dark = '#18253b',
    white = '#fffff3',
    gold = '#ffc22a';
  const flat = batch(
    new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
    25,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }),
  );
  const ring = batch(new T.RingGeometry(0.79, 0.94, 32).rotateX(-Math.PI / 2), 2, new T.MeshBasicMaterial());
  const mark = batch(new T.ConeGeometry(0.29, 0.44, 6).rotateZ(Math.PI), 1, ring.material);
  const ball = new T.Mesh(new T.SphereGeometry(0.22, 18, 14), new T.MeshBasicMaterial({ color: white }));
  root.add(ball);
  const patch = new T.InstancedMesh(new T.CircleGeometry(0.07, 5), new T.MeshBasicMaterial({ color: dark }), 12);
  const points = new T.IcosahedronGeometry(0.221, 0),
    used = new Set();
  patch.count = 0;
  for (let i = 0; i < points.attributes.position.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(points.attributes.position, i);
    if (used.has(v.toArray().join())) continue;
    used.add(v.toArray().join());
    tmp.position.copy(v);
    tmp.lookAt(v.multiplyScalar(2));
    tmp.updateMatrix();
    patch.setMatrixAt(patch.count++, tmp.matrix);
  }
  points.dispose();
  ball.add(patch);
  function part(o, c, x, y, z, w, h, l, yaw = 0, swing = 0) {
    tmp.position.set(x, y, z);
    tmp.scale.set(w, h, l);
    tmp.rotation.set(swing, yaw, 0, 'YXZ');
    tmp.updateMatrix();
    o.setMatrixAt(o.count, tmp.matrix);
    o.setColorAt(o.count++, color.set(c));
  }
  const meshes = [flat, shapes, ring, mark],
    eye = new T.Vector3(),
    target = new T.Vector3();
  let cx = 0,
    cz = 0;
  function draw(dt) {
    for (let o of meshes) o.count = 0;
    const b = m.ball;
    ball.position.set(b.x, b.h + 0.225, b.z);
    ball.rotation.x += b.vz * dt * 4;
    ball.rotation.z -= b.vx * dt * 4;
    part(flat, dark, b.x, 0.015, b.z, 0.22, 1, 0.22);
    for (const p of m.players) {
      if (p.red) continue;
      const yaw = p.yaw,
        cs = Math.cos(yaw),
        sn = Math.sin(yaw),
        skin = ['#db915f', '#f0b88c', '#ab6846'][p.no % 3];
      const shirt = p.keeper ? (p.team ? '#68f698' : gold) : p.team ? '#fd352c' : '#127bff',
        short = p.team ? dark : white;
      const stride = Math.min(1, Math.hypot(p.vx, p.vz) * 0.3) * Math.sin(p.run) * 0.62;
      const dip = Math.sin(p.dive * 6.28) * 0.65;
      const add = (c, x, y, z, w, h, l, s = 0) =>
        part(shapes, c, p.x + x * cs + z * sn, y * (1 - dip * 0.5), p.z + z * cs - x * sn, w, h, l, yaw, s);
      part(flat, dark, p.x, 0.008, p.z, 0.5, 1, 0.36, yaw);
      add(short, 0, 0.74, 0, 0.307, 0.24, 0.233);
      add(shirt, 0, 1.09, 0, 0.355, 0.436, 0.256);
      add(white, 0, 1.415, 0, 0.205, 0.045, 0.188);
      add(skin, 0, 1.69, 0.018, 0.315, 0.326, 0.307);
      add(p.no % 3 ? '#362322' : '#642e17', 0, 1.84, -0.05, 0.332, 0.23, 0.324);
      for (let sign of [-1, 1]) {
        const a = sign * stride + (sign > 0 ? Math.sin(p.strike * 9.8) * 1.14 : 0);
        add(shirt, sign * 0.337, 1.205, 0, 0.115, 0.194, 0.14, stride * sign);
        if (p.spread > 0) add(skin, sign * 0.521, 1.22, 0, 0.238, 0.095, 0.088);
        else
          add(
            skin,
            sign * (0.39 + dip * 0.59),
            0.993 + dip * 0.71,
            -stride * sign * 0.23,
            0.092,
            0.223,
            0.102,
            stride * sign,
          );
        add(skin, sign * 0.165, 0.525, 0.14 * Math.sin(a), 0.125, 0.207, 0.124, -a);
        add(shirt, sign * 0.165, 0.68 - 0.402 * Math.cos(a), 0.404 * Math.sin(a), 0.113, 0.21, 0.106, -a);
        add(dark, sign * 0.165, 0.68 - 0.584 * Math.cos(a), 0.584 * Math.sin(a) + 0.066, 0.122, 0.102, 0.199, -a);
      }
      if (p === m.selected) {
        part(ring, gold, p.x, 0.022, p.z, 1, 1, 1);
        part(mark, gold, p.x, 2.49, p.z, 1, 1, 1);
      }
    }
    for (const o of meshes) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
    const k = 1 - Math.exp(-dt * 6),
      tight = ctx.camera.aspect < 1;
    cx += (Math.max(-46, Math.min(46, b.x + b.vx * 0.2)) - cx) * k;
    cz += (Math.max(-28, Math.min(28, b.z)) - cz) * k;
    eye.set(cx, tight ? 31 : 19, cz + (tight ? 19 : 18));
    target.set(cx, 0, cz);
    root.localToWorld(eye);
    root.localToWorld(target);
    ctx.camera.position.copy(eye);
    ctx.camera.lookAt(target);
  }
  return {
    draw,
    close() {
      ctx.scene.remove(root);
      root.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
    },
  };
}
const layout = `<style>
:host{--ink:#232c43;--yellow:#ffaf59;--yellow-d:#ec7939;--bw:2px;--r-btn:16px;--lip:5px;--lift:2px;--glide:ease-out;--t-fast:120ms;--f-display:"Microsoft YaHei",sans-serif;--cream:#fff8e7;--cream-d:#eacaa1;position:fixed;inset:0;z-index:8000;color:var(--ink);font:700 14px var(--f-display);touch-action:none;user-select:none}
.btn,.rbtn,.choice,.tog{
  position:relative;border:var(--bw) solid var(--ink);
  transition:transform var(--t-fast) var(--glide),box-shadow var(--t-fast) var(--glide),filter var(--t-fast);
  user-select:none;-webkit-user-select:none;
}

/* Nút chữ */
.btn{
  --c:var(--yellow);--cd:var(--yellow-d);
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  min-height:44px;padding:8px 18px 11px;border-radius:var(--r-btn);
  background:var(--c);color:var(--ink);
  box-shadow:inset 0 calc(var(--lip)*-1) 0 var(--cd),0 var(--lift) 0 var(--ink);
  font-family:var(--f-display);font-weight:900;font-size:1rem;text-transform:uppercase;letter-spacing:.04em;
  overflow:hidden;
}
.btn::before,.rbtn::before{content:"";position:absolute;left:12%;right:12%;top:3px;height:30%;
  border-radius:99px;background:rgba(255,255,255,.4);pointer-events:none}
.btn>*,.rbtn>*{position:relative}
.btn:active:not(:disabled),.btn.is-down{
  transform:translateY(var(--lift));
  box-shadow:inset 0 calc(var(--lip)*-.5) 0 var(--cd),0 0 0 var(--ink)}

button{cursor:pointer;touch-action:none} .bar,.stat,.help,.call,.result,canvas{position:absolute;border:2px solid var(--ink);border-radius:17px;background:var(--cream);box-shadow:0 3px 0 #18253b90}
.bar{left:3%;top:3%;display:flex;align-items:center;overflow:hidden;gap:10px;padding:0 12px;height:46px}
b{font-size:18px} strong{background:var(--ink);color:white;padding:14px;font-size:19px} .home{color:#1263d0}.away{color:#c5302a}
.exit{position:absolute;right:3%;top:3%;--c:var(--cream);--cd:var(--cream-d)}
.stat{bottom:4%;left:3%;padding:9px 14px}i{display:block;height:5px;background:#18896f;border-radius:4px;margin-top:4px}
.help,.call,.result{left:50%;transform:translateX(-50%);padding:10px 16px;text-align:center}
.help{bottom:4%;max-width:56%;line-height:1.8;background:#18253be6;color:white}
.call{top:14%;background:var(--yellow);font-size:17px}.call:empty,[hidden]{display:none!important}
canvas{bottom:4%;right:3%;background:#183834ba}.result{top:36%;min-width:245px;line-height:2.2;padding:22px}.result b{font-size:27px}
.pad,.actions{display:none}
@media(pointer:coarse),(max-width:920px){
 .bar{font-size:12px;gap:5px;padding:0 6px}.bar b{font-size:13px}strong{font-size:16px;padding:14px 7px}
 .exit{padding-inline:11px;font-size:14px}
 .pad,.actions{display:flex;position:absolute;bottom:max(5%,env(safe-area-inset-bottom))}
 .pad{width:116px;height:116px;border:2px solid white;background:#172d4a65;border-radius:50%;left:4%;align-items:center;justify-content:center}.pad div{background:var(--cream);width:46px;height:46px;border:3px solid var(--ink);border-radius:50%;pointer-events:none}
 .actions{right:4%;gap:8px;display:grid;grid-template-columns:repeat(2,1fr)}.actions button{font-size:15px;padding-inline:12px;min-width:66px}
 .stat{bottom:auto;top:calc(3% + 56px);font-size:12px;padding:4px 9px}
 .help{display:none}canvas{right:50%;transform:translateX(50%);width:110px}.call{top:25%;font-size:14px;padding:6px 10px}
}
@media(max-width:550px){canvas{right:3%;top:calc(3% + 56px);transform:none;width:85px}.bar{left:2%}.exit{right:2%}}
</style><div class="bar"><b class="home">鹭岛</b><strong></strong><b class="away">海风</b><span></span></div>
<button class="exit btn">退出</button>
<div class="call"></div><div class="stat"><span></span><i></i></div>
<div class="help">WASD 移动　Shift 冲刺　J 传球 / 抢断　K 蓄力射门<br>I 直塞　Q 切人　K 逼抢　Z 换人</div>
<canvas width="154" height="100"></canvas><div class="pad"><div></div></div>
<div class="actions"><button class="btn" data-k="KeyQ">切人</button><button class="btn" data-k="ShiftLeft">冲刺</button><button class="btn" data-k="KeyJ">传球</button><button class="btn" data-k="KeyK">射门</button><button class="btn" data-k="KeyI">直塞</button><button class="btn" data-k="KeyZ">换人</button></div><div hidden class="result"></div>`;
export function football(ctx, pitch, done) {
  const m = match(),
    view = teamView(ctx, pitch, m),
    host = document.createElement('div'),
    r = host.attachShadow({ mode: 'open' });
  host.id = 'xm-match';
  r.innerHTML = layout;
  document.body.append(host);
  const find = (s) => r.querySelector(s),
    radar = find('canvas').getContext('2d'),
    keys = new Set(),
    abort = new AbortController();
  const input = { x: 0, z: 0 },
    stick = { x: 0, z: 0 };
  let charge = null,
    closed = false,
    prev = performance.now(),
    hudAt = -1;
  function read() {
    input.x =
      stick.x +
      Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    input.z =
      stick.z +
      Number(keys.has('KeyS') || keys.has('ArrowDown')) -
      Number(keys.has('KeyW') || keys.has('ArrowUp'));
    input.press = keys.has('KeyK');
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }
  function press(k, on) {
    if (k === 'Escape' && on) {
      exit();
      return;
    }
    if (m.end) return;
    if (on) keys.add(k);
    else keys.delete(k);
    read();
    if (k === 'KeyZ' && on) m.requestSub();
    if (k === 'KeyQ' && on) m.switchPlayer();
    if (k === 'KeyK') {
      if (on && m.owner?.team === 0) charge = m.time;
      if (!on && charge != null) {
        if (m.owner?.team === 0) m.kick('shot', input.x, input.z, Math.min(1, 0.2 + (m.time - charge) * 1.3));
        charge = null;
      }
    }
    if (on && (k === 'KeyJ' || k === 'KeyI')) {
      if (m.owner?.team === 0) m.kick(k === 'KeyJ' ? 'pass' : 'through', input.x, input.z);
      else m.tackle(m.selected);
    }
  }
  for (const ev of ['keydown', 'keyup'])
    window.addEventListener(
      ev,
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (ev === 'keydown' || keys.has(e.code)) {
          e.stopImmediatePropagation();
          e.preventDefault();
        }
        if (!e.repeat) press(e.code, ev === 'keydown');
      },
      { capture: true, signal: abort.signal },
    );
  window.addEventListener(
    'blur',
    () => {
      keys.clear();
      charge = null;
      stick.x = stick.z = 0;
      read();
    },
    { signal: abort.signal },
  );
  const pad = find('.pad');
  function move(e) {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const b = pad.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      z = e.clientY - b.y - b.height / 2,
      n = Math.max(32, Math.hypot(x, z));
    stick.x = x / n;
    stick.z = z / n;
    read();
    pad.firstChild.style.transform = 'translate(' + 32 * stick.x + 'px,' + 32 * stick.z + 'px)';
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    move(e);
  };
  pad.onpointermove = move;
  pad.onlostpointercapture = () => {
    stick.x = stick.z = 0;
    read();
    pad.firstChild.style.transform = 'none';
  };
  for (const b of r.querySelectorAll('[data-k]')) {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      press(b.dataset.k, true);
    };
    b.onlostpointercapture = () => press(b.dataset.k, false);
  }
  function exit() {
    if (closed) return;
    closed = true;
    abort.abort();
    view.close();
    host.remove();
    ctx.cutscene = null;
    delete ctx.sports.match;
    done(m);
  }
  find('.exit').onclick = exit;
  function update() {
    const player = m.selected,
      secs = Math.max(0, Math.ceil(150 * m.half - m.time)),
      attack = m.owner?.team === 0;
    const label = (s, v) => {
      const el = find(s);
      if (el.textContent !== v) el.textContent = v;
    };
    label('strong', m.goals.join(' : '));
    label(
      '.bar span',
      (m.half === 1 ? '上半场 → ' : '下半场 ← ') +
        Math.floor(secs / 60) +
        ':' +
        String(secs % 60).padStart(2, '0'),
    );
    label(
      '.stat span',
      player.no + (player.yellow ? ' 号 🟨 · ' : ' 号 · ') + (charge != null ? '蓄力' : attack ? '进攻' : '防守'),
    );
    find('i').style.width =
      100 * (charge != null ? Math.min(1, 0.2 + (m.time - charge) * 1.3) : player.energy) + '%';
    label('.call', m.until > m.time ? m.notice : '');
    label('[data-k=KeyJ]', attack ? '传球' : '抢断');
    label('[data-k=KeyK]', attack ? '射门' : '逼抢');
    radar.clearRect(0, 0, 154, 100);
    radar.strokeStyle = '#ffffffa0';
    radar.strokeRect(4, 4, 146, 92);
    radar.strokeRect(77, 4, 0, 92);
    for (const p of [...m.players, m.ball]) {
      if (p.red) continue;
      radar.fillStyle = p === player ? '#ffcf32' : p === m.ball ? 'white' : p.team ? '#ff6259' : '#4bbcfe';
      radar.beginPath();
      radar.arc(77 + p.x * 1.37, 50 + p.z * 1.33, p === player ? 3.7 : 2.55, 0, 7);
      radar.fill();
    }
  }
  document.exitPointerLock?.();
  ctx.sports.match = m;
  ctx.cutscene = () => {
    if (m.end) return;
    const now = performance.now(),
      delta = (now - prev) / 1000;
    prev = now;
    let dt = Math.min(delta, 0.5);
    if (delta > 0.5) m.time += delta - 0.5;
    while (dt > 0 && !m.end) {
      const h = Math.min(dt, 1 / 60);
      m.step(h, input);
      dt -= h;
    }
    view.draw(Math.min(delta, 0.2));
    if (m.time - hudAt > 0.075 || m.end) {
      update();
      hudAt = m.time;
    }
    if (m.end) {
      const panel = find('.result');
      panel.hidden = false;
      panel.innerHTML =
        '<b>全场结束</b><br>鹭岛　' +
        m.goals.join(' : ') +
        '　海风<br>射门　' +
        m.shots.join(' / ') +
        '　　黄牌　' +
        m.cards.join(' / ') +
        '　红牌　' +
        m.reds.join(' / ') +
        '<br><button class="btn">返回球场</button>';
      find('.result button').onclick = exit;
    }
  };
  view.draw(1);
  update();
}
