import { stage } from './court_stage.js?v=969';
import { badminton } from './court_shuttle_rules.js?v=969';
const { PI, cos, sin, min, max, abs } = Math;
function court(q, w, h) {
  q.scale(w / 10, h / 16);
  q.translate(5, 8);
  const light = q.createLinearGradient(-5, 0, 5, 9);
  light.addColorStop(0, '#095864');
  light.addColorStop(1, '#237589');
  q.fillStyle = light;
  q.fillRect(-5, -8, 10, 16);
  q.fillStyle = '#158560';
  q.fillRect(-3.05, -6.7, 6.1, 13.4);
  q.fillStyle = '#138e70';
  q.fillRect(-2.59, -5.94, 5.18, 11.88);
  q.lineWidth = 0.047;
  q.strokeStyle = '#fffbdf';
  q.strokeRect(-3.05, -6.7, 6.1, 13.4);
  q.strokeRect(-2.59, -6.7, 5.18, 13.4);
  for (const side of [-1, 1]) {
    q.beginPath();
    q.moveTo(0, 6.7 * side);
    q.lineTo(0, 1.98 * side);
    q.stroke();
    for (const z of [5.94, 1.98]) {
      q.beginPath();
      q.moveTo(-3.05, z * side);
      q.lineTo(3.05, z * side);
      q.stroke();
    }
  }
  for (let i = 0; i < 4; i++) {
    q.fillStyle = '#ffffd50d';
    q.beginPath();
    q.moveTo(i * 3 - 8, -8);
    q.lineTo(i * 3 - 6, -8);
    q.lineTo(i * 3 + 1, 8);
    q.lineTo(i * 3 - 1, 8);
    q.fill();
  }
  for (const side of [-1, 1]) {
    q.save();
    q.translate(3.7 * side, 0);
    q.rotate((-side * PI) / 2);
    q.textAlign = 'center';
    q.font = 'italic bold .31px Arial';
    q.fillStyle = '#fff6dc';
    q.fillText('XIAMEN    ·    BADMINTON', 0, 0);
    q.restore();
  }
}
export function makeShuttle(ctx, h, mode) {
  const m = badminton(mode),
    s = stage(ctx, h, m, true),
    T = ctx.THREE;
  const floor = s.panel(10, 16, 0, 0, 0, s.texture(960, 1536, court));
  floor.rotation.x = -PI / 2;
  floor.material.transparent = false;
  for (const sign of [-1, 1]) {
    s.mesh(new T.BoxGeometry(0.2, 0.1, 0.46), 0x152f53, sign * 3.12, 0.05);
    s.mesh(new T.CylinderGeometry(0.033, 0.05, 1.55, 10), 0xfba32c, sign * 3.12, 0.78);
  }
  const net = s.texture(1024, 128, (q, w, h) => {
    q.fillStyle = '#18213eaa';
    for (let x = 0; x < w; x += 8) q.fillRect(x, 0, 1.2, h);
    for (let y = 0; y < h; y += 8) q.fillRect(0, y, w, 1.2);
    q.fillStyle = '#fff9e3';
    q.fillRect(0, 0, w, 6);
    q.fillRect(0, h - 2, w, 2);
  });
  const screen = s.panel(6.24, 0.77, 0, 1.15, 0, net);
  screen.material.depthWrite = false;
  const strings = s.texture(96, 124, (q, w, h) => {
    q.beginPath();
    q.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, 2 * PI);
    q.clip();
    q.fillStyle = '#ffeccab0';
    for (let x = 0; x < w; x += 9) q.fillRect(x, 0, 1.8, h);
    for (let y = 0; y < h; y += 9) q.fillRect(0, y, w, 1.8);
  });
  const rackets = s.players.map((p, i) => {
    const g = new T.Group();
    (p.hands[1] || p.body).add(g);
    const tint = m.actors[i].team ? 0x1965de : 0xff7415;
    s.mesh(new T.CylinderGeometry(0.029, 0.025, 0.21, 8), 0x132c4a, 0, -0.064, 0, g);
    s.mesh(new T.CylinderGeometry(0.011, 0.012, 0.3, 8), tint, 0, -0.31, 0, g);
    const oval = s.mesh(new T.TorusGeometry(0.138, 0.014, 6, 24), tint, 0, -0.61, 0, g);
    oval.scale.y = 1.27;
    const cord = s.panel(0.265, 0.34, 0, -0.61, 0, strings, 0, g);
    cord.material.side = T.DoubleSide;
    return g;
  });
  const bird = new T.Group();
  s.root.add(bird);
  s.mesh(new T.SphereGeometry(0.058, 12, 9), 0xffe767, 0, -0.03, 0, bird);
  s.mesh(new T.CylinderGeometry(0.11, 0.043, 0.16, 12), 0xfffbea, 0, 0.063, 0, bird);
  s.mesh(new T.CylinderGeometry(0.054, 0.054, 0.028, 12), 0xdc520b, 0, -0.004, 0, bird);
  const dot = s.shade(0.38),
    target = s.mesh(new T.RingGeometry(0.305, 0.345, 48).rotateX(-PI / 2), 0xffdd49, 0, 0.02);
  const ribbon = Array.from({ length: 6 }, (_, i) =>
    s.mesh(new T.SphereGeometry(0.044 - 0.005 * i, 8, 6), 0xffd978),
  );
  const from = new T.Vector3(),
    to = new T.Vector3(),
    local = new T.Vector3();
  function pose(a, b) {
    const arm = b.u.arms[1],
      elbow = b.forearm[1],
      bat = rackets[a.i],
      power = a.type === 'smash';
    const progress = a.swing / (power ? 0.5 : 0.38),
      hit = a.swing > 0;
    const left = b.u.arms[0];
    if (hit) {
      const high = power || a.type === 'clear';
      arm.rotation.set(high ? -1.03 - 1.65 * progress : -0.52 - progress * 0.8, -0.8 * (1 - progress), 0.3);
      elbow.rotation.x = high ? -0.17 : -0.41;
      left.rotation.set(-0.52, 0, -1.1);
      b.spine.rotation.y = 0.58 * (0.5 - progress);
      b.spine.rotation.x = 0.46 * (1 - progress);
      bat.rotation.set(-0.12, 0, -0.18);
    } else {
      arm.rotation.set(-0.45, 0, 0.4);
      elbow.rotation.x = -1.19;
      bat.rotation.set(-0.54, 0, 0.66);
      b.spine.rotation.x = 0.16;
      left.rotation.set(-0.42, 0, -0.65);
    }
  }
  function draw(dt) {
    s.drawPlayers(dt, pose);
    const f = m.flight;
    if (f) {
      const a = f.a;
      bird.position.set(f.x, max(0.086, f.y), f.z);
      if (f.t < 0.165) {
        from.set(0, -0.61, 0);
        rackets[a.i].localToWorld(from);
        s.root.worldToLocal(from);
        bird.position.lerp(from, max(0, 1 - f.t / 0.165));
      }
      to.set(f.tx - f.sx, 4 * f.lift * (1 - (2 * f.t) / f.duration) - f.sy, f.tz - f.sz).normalize();
      bird.quaternion.setFromUnitVectors(local.set(0, -1, 0), to);
      target.visible = f.a.team === 1 && !m.waiting;
      target.position.set(f.tx, 0.023, f.tz);
      target.scale.setScalar(1 + 0.14 * sin(m.elapsed * 11));
    } else {
      const a = m.server;
      bird.position.set(a.x + (a.team ? 0.29 : -0.29), 1.02, a.z + (a.team ? 0.4 : -0.4));
      bird.rotation.set(0, 0, 0);
      target.visible = false;
    }
    dot.position.set(bird.position.x, 0.014, bird.position.z);
    for (let i = 0; i < ribbon.length; i++) {
      const b = ribbon[i];
      b.visible = !!f && !m.waiting && f.t > 0.13;
      if (b.visible) b.position.copy(bird.position).addScaledVector(to, -0.19 - 0.093 * i);
    }
    const ratio = ctx.camera.aspect,
      narrow = max(0, (1.25 - ratio) / 1.25);
    const close = f?.type === 'smash' && !f.a.team ? sin(PI * min(1, f.t / f.duration)) : 0;
    const wobble = close * (1 - narrow);
    s.view(
      m.selected.x * 0.35 + 0.75 + wobble * 1.2,
      5.45 - wobble * 0.85 + narrow * 2.7,
      11.5 - 0.8 * wobble,
      0.08 * m.selected.x,
      1.18 + wobble * 0.3,
      0.72,
      55 + narrow * 43,
    );
  }
  function stats() {
    const serving = m.serving && !m.waiting,
      training = mode === 'feed';
    const sub = serving
      ? m.server.team
        ? training
          ? '教练喂球'
          : '对方发球'
        : '按 J 发球'
      : training
        ? '第 ' + min(15, m.feeds + 1) + ' / 15 球'
        : m.rally + ' 拍';
    return {
      text: training ? '多球练习' : mode === 'double' ? '羽球双打' : '羽球单打',
      home: m.score[0],
      away: training ? null : m.score[1],
      sub,
      stamina: m.selected.stamina,
      help: 'J 高远　K 跳杀　I 吊球　L 平抽' + (mode === 'double' ? '　Q 换人' : ''),
      keys: [
        '冲刺',
        '平抽',
        '跳杀',
        '吊球',
        serving && !m.server.team ? '发球' : '高远',
        mode === 'double' ? '换人' : '',
      ],
      summary:
        '回击 ' + m.returns + ' 次　跳杀 ' + m.smashes + ' 次' + (training ? '' : '　最长 ' + m.longest + ' 拍'),
    };
  }
  return { m, draw, close: s.close, stats };
}
