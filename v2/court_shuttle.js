import { courtMotion, setBase, speedTrail } from './court_motion.js?v=1012';
import { stage } from './court_stage.js?v=1012';
import { badminton } from './court_shuttle_rules.js?v=1012';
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
import {courtside} from './bay_sport.js?v=1012';
export function makeShuttle(ctx, h, mode) {
  const m = badminton(mode),
    s = stage(ctx, h, m, true),
    T = ctx.THREE;
  const bench=courtside(T,s,m,true);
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
  const screen = s.mesh(
    new T.PlaneGeometry(6.24, 0.77, 30, 6),
    s.material({ map: net, transparent: true, side: T.DoubleSide }),
    0,
    1.15,
  );
  if(h.net)h.net.visible=false;
  const grid = screen.geometry.attributes.position;
  const kickNet = () => {
    const hit = m.netHit,
      t = hit ? m.elapsed - hit.t : 3;
    if (t > 1.6 && m.netRelaxed) return;
    for (let j = 0; j < grid.count; j++) {
      const x = grid.getX(j),
        dist = hit ? abs(hit.x - x) : 0;
      const pull = t < 1.6 ? hit.side * 0.15 * sin(t * 28 - dist * 2.2) * Math.exp(-t * 3.8 - dist * 1.06) : 0;
      grid.setZ(j, pull * (1 - (x / 3.12) ** 2));
    }
    grid.needsUpdate = true;
    m.netRelaxed = t > 1.6;
  };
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
  const feather=new T.SphereGeometry(.5,6,5),white=s.material({color:0xfff9e8});
  for(let i=0;i<14;i++){
    const u=i*PI/7,b=s.mesh(feather,white,.075*sin(u),.077,.075*cos(u),bird);
    b.scale.set(.046,.178,.018);b.rotation.set(.38,u,.095,'YXZ');
  }
  s.mesh(new T.TorusGeometry(.071,.005,5,16),0xe8dcaf,0,.06,0,bird).rotation.x=PI/2;
  s.mesh(new T.CylinderGeometry(0.054, 0.054, 0.028, 12), 0xdc520b, 0, -0.004, 0, bird);
  const dot = s.shade(0.38),
    target = s.mesh(new T.RingGeometry(0.305, 0.345, 48).rotateX(-PI / 2), 0xffdd49, 0, 0.02);
  const ribbon = Array.from({ length: 6 }, (_, i) =>
    s.mesh(new T.SphereGeometry(0.044 - 0.005 * i, 8, 6), 0xffd978),
  );
  const from = new T.Vector3(),
    to = new T.Vector3(),
    local = new T.Vector3();
  const { local: locate, reach } = courtMotion(T, s.root);
  const trail = speedTrail(T, s.root, 0.063, 0x00bde0, 0.142);
  const wrist = new T.Vector3(),
    contact = new T.Vector3();
  const down = new T.Vector3(0, -1, 0),
    axis = new T.Vector3(),
    align = new T.Quaternion();
  function pose(a, b) {
    const r = b.u.rig,
      arm = r.arms[1],
      elbow = r.elbows[1],
      bat = rackets[a.i],
      left = r.arms[0];
    const f = m.flight,
      power = a.type === 'smash',
      high = power || a.type === 'clear',
      flat = a.type === 'drive';
    const swing = a.swing > 0,
      stage = swing ? 1 - a.swing / (power ? 0.5 : 0.38) : 0;
    const load = f && a.team !== f.a.team && !m.waiting ? max(0, 1 - Math.hypot(a.x - f.x, a.z - f.z) / 2.8) : 0;
    const flightSide = f ? (f.x - a.x) * cos(b.body.rotation.y) - (f.z - a.z) * sin(b.body.rotation.y) : 0;
    const across = flightSide < -0.17;
    const speed = Math.hypot(a.vx, a.vz);
    if (!swing && speed < 0.45) setBase(r, 0.32 + 0.18 * load, 0.22);
    if (swing) {
      const snap = T.MathUtils.smoothstep(stage, 0, 0.69),
        settle = T.MathUtils.smoothstep(stage, 0.6, 1);
      r.spine.rotation.y = 0.28 - (flat ? 0.91 : 0.73) * snap + 0.42 * settle;
      r.spine.rotation.x = (power ? -0.19 : 0.12) + (power ? 0.65 : 0.24) * snap - 0.22 * settle;
      r.head.rotation.x = -r.spine.rotation.x - 0.07;
      r.spine.rotation.z = (power ? -0.25 : 0.1) * sin(PI * stage);
      left.rotation.set(-1.14 + 0.83 * snap, 0, -0.87 - 0.42 * snap);
      r.elbows[0].rotation.x = -0.52;
      if (power) {
        const hop = sin(PI * stage);
        r.legs[0].rotation.x = -0.78 * hop;
        r.knees[0].rotation.x = 1.08 * hop;
        r.legs[1].rotation.x = 0.38 * hop;
        r.knees[1].rotation.x = 0.67 * hop;
        r.feet[1].rotation.x = 0.41 * hop;
      }
      arm.rotation.set(
        (high ? -2.62 : flat ? -1.32 : -0.73) + (power ? 1.99 : high ? 1.42 : 0.18) * snap,
        -1.11 * snap + 0.72 * settle,
        0.41 - 0.55 * snap,
      );
      elbow.rotation.set(-0.23 - 0.53 * settle, 0, 0);
      bat.rotation.set(high ? -0.42 + 0.91 * snap : -0.29 - 0.32 * snap, 0, -0.47 * snap);
      if (f?.a === a && f.t < 0.15) {
        // 先让手臂靠近击球点，再转动拍柄使拍面中心触球。
        const weight = 1 - T.MathUtils.smoothstep(f.t, 0.03, 0.15);
        contact.set(f.sx, f.sy, f.sz);
        locate(wrist, b, 0.19, 1.11, 0);
        axis.copy(contact).sub(wrist);
        const d = axis.length();
        axis.normalize();
        wrist.addScaledVector(axis, T.MathUtils.clamp(d - 0.55, 0.12, 0.48));
        reach(b, 1, wrist, weight);
        bat.parent.updateWorldMatrix(true, false);
        s.root.localToWorld(contact);
        bat.parent.worldToLocal(contact);
        align.setFromUnitVectors(down, contact.normalize());
        bat.quaternion.slerp(align, weight);
      }
    } else {
      const prep = (f?.y > 1.48 ? 1 : 0.4) * load;
      r.spine.rotation.x = 0.16 + 0.09 * load;
      r.spine.rotation.y = (across ? -0.56 : 0.38) * load;
      r.head.rotation.x = f ? T.MathUtils.clamp((1.1 - f.y) * 0.19, -0.51, 0.19) : 0.06;
      arm.rotation.set(-0.52 - 1.01 * prep, across ? -0.67 * load : 0.19 * load, 0.39 + 0.55 * prep);
      elbow.rotation.x = -1.03 - 0.31 * prep;
      bat.rotation.set(-0.68 - 0.23 * prep, 0, 0.35);
      left.rotation.set(-0.42 - 0.75 * prep, 0, -0.65);
      r.elbows[0].rotation.x = -0.56;
      if (!f && a === m.server) {
        locate(contact, b, -0.165, 0.97, 0.42);
        reach(b, 0, contact);
        arm.rotation.set(-0.23, 0, 0.61);
        elbow.rotation.x = -0.48;
        bat.rotation.set(-0.58, 0, -0.8);
      }
    }
  }
  function draw(dt) {
    s.drawPlayers(dt, pose);
    kickNet();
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
      locate(bird.position, s.players[a.i], -0.17, 0.99, 0.465);
      bird.rotation.set(0, 0, 0);
      target.visible = false;
    }
    bench.update(dt,f&&f.t<.19?f:null,bird.position);
    target.material.color.set(!m.cue||m.cue.includes('黄圈')?0xffdd49:0x68ffdf);
    if(f)bird.rotateY(m.elapsed*15);
    trail.update(dt, bird.position, !m.waiting && f?.type === 'smash' ? f : null);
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
        '抢点重杀 '+m.flash+' 次　回击 ' + m.returns + ' 次　跳杀 ' + m.smashes + ' 次' + (training ? '' : '　最长 ' + m.longest + ' 拍'),
    };
  }
  return {
    m,
    draw,
    close() {
      bench.close();trail.close();
      s.close();
    },
    stats,
  };
}
