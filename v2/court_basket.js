import { courtMotion, setBase, speedTrail } from './court_motion.js?v=1012';
import { stage } from './court_stage.js?v=1012';
import { basketball } from './court_basket_rules.js?v=1012';

const { PI, sin, cos, hypot, min, max } = Math;
function deck(q, w, h) {
  const g = q.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#176177');
  g.addColorStop(0.55, '#248d99');
  g.addColorStop(1, '#19aca3');
  q.fillStyle = g;
  q.fillRect(0, 0, w, h);
  q.scale(w / 16, h / 15);
  q.translate(8, 2.075);
  q.fillStyle = '#fbaf69';
  q.fillRect(-2.45, -1.575, 4.9, 5.8);
  q.lineWidth = 0.055;
  q.strokeStyle = '#fff3d4';
  q.strokeRect(-7.5, -1.575, 15, 14);
  q.strokeRect(-2.45, -1.575, 4.9, 5.8);
  const arc = (x, z, r, start = 0, end = PI * 2) => {
    q.beginPath();
    q.arc(x, z, r, start, end);
    q.stroke();
  };
  arc(0, 4.225, 1.8);
  arc(0, 0, 1.25, 0, PI);
  arc(0, 12.425, 1.8, PI, 2 * PI);
  const k = Math.acos(6.6 / 6.75);
  q.beginPath();
  q.moveTo(6.6, -1.575);
  q.arc(0, 0, 6.75, k, PI - k);
  q.lineTo(-6.6, -1.575);
  q.stroke();
  // 斜向天窗光斑落在木质涂层上，线条保持高反差。
  for (let i = 0; i < 4; i++) {
    const x = i * 3.4 - 9;
    const light = q.createLinearGradient(x, 0, x + 2, 0);
    light.addColorStop(0, '#fff6c605');
    light.addColorStop(1, '#fff6c638');
    q.fillStyle = light;
    q.beginPath();
    q.moveTo(x, -2);
    q.lineTo(x + 2.4, -2);
    q.lineTo(x + 8.4, 13);
    q.lineTo(x + 6, 13);
    q.fill();
  }
  q.fillStyle = '#fff5dc';
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) q.fillRect(s * 2.45, 0.78 + i * 0.84, s * 0.18, 0.052);
  q.font = 'italic 900 .45px Arial';
  q.textAlign = 'center';
  q.fillText('XIAMEN   •   03', 0, 10.18);
  q.lineWidth = 0.012;
  for (let i = 0; i < 75; i++) {
    q.strokeStyle = i % 2 ? '#fff5de22' : '#09293428';
    q.beginPath();
    q.moveTo(-8, i * 0.2 - 2);
    q.lineTo(8, i * 0.2 - 2);
    q.stroke();
    for (let j = 0; j < 6; j++) q.fillRect(j * 3.2 - 8 + ((i * 23) % 37) * 0.085, i * 0.2 - 2, 0.003, 0.19);
  }
}
function surface(q, w, h) {
  q.fillStyle = '#f47822';
  q.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 5)
    for (let x = 0; x < w; x += 5) {
      q.fillStyle = '#ffb972';
      q.fillRect(x + (y % 2) * 2, y, 1.6, 1.6);
      q.fillStyle = '#a64220';
      q.fillRect(x + (y % 2) * 2, y + 2, 1.6, 1);
    }
  q.strokeStyle = '#341f27';
  q.lineWidth = 6;
  q.beginPath();
  for (let j = 0; j <= 4; j++) {
    q.moveTo((w * j) / 4, 0);
    q.lineTo((w * j) / 4, h);
  }
  for (let s of [-1, 0, 1])
    for (let x = 0; x <= w; x++) {
      const y = h * (0.5 + 0.29 * cos((x / w) * PI * 4) * s);
      if (!x) q.moveTo(0, y);
      else q.lineTo(x, y);
    }
  q.stroke();
}
// 网口固定在篮圈下方，球穿过时先拉长底部，再逐层回弹。
function basketNet(T, s) {
  const rows = 7,
    n = 15,
    positions = new T.BufferAttribute(new Float32Array(rows * n * 12), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', positions);
  const mat = new T.LineBasicMaterial({ color: 0xfffaf1, transparent: true, opacity: 0.88 });
  mat.userData.noToy = true;
  const net = new T.LineSegments(geometry, mat);
  net.frustumCulled = false;
  s.root.add(net);
  let last = -1;
  function update(f) {
    const age = f?.scored ? f.time - f.duration : -1;
    net.visible = age >= 0;
    if (age < 0 && last === 0) return;
    last = age < 0 ? 0 : 1;
    const impulse = age < 0 ? 0 : sin(age * 19) * Math.exp(-age * 5);
    let k = 0;
    function point(j, i) {
      const a = ((i + (j % 2) * 0.5) * PI * 2) / n,
        v = j / rows;
      const radius = 0.225 - 0.084 * v + 0.021 * v * v + 0.042 * impulse * v;
      positions.setXYZ(
        k++,
        sin(a) * radius + 0.044 * v * impulse,
        2.955 - 0.422 * v - 0.236 * v * v * impulse,
        cos(a) * radius,
      );
    }
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < n; i++) {
        point(j, i);
        point(j + 1, i);
        point(j, i);
        point(j + 1, i + (j % 2 ? 1 : -1));
      }
    positions.needsUpdate = true;
  }
  return {
    update,
    close() {
      geometry.dispose();
      mat.dispose();
      net.removeFromParent();
    },
  };
}
import {courtside,shotLine} from './bay_sport.js?v=1012';
export function makeBasket(ctx, h, mode) {
  const T = ctx.THREE,
    m = basketball(mode),
    s = stage(ctx, h, m);
  const bench=courtside(T,s,m),guide=shotLine(T,s);
  const court = s.panel(16, 15, 0, 0, 5.425, s.texture(1536, 1440, deck));
  court.rotation.x = -PI / 2;
  court.material.transparent = false;
  const ball = s.mesh(new T.SphereGeometry(0.151, 26, 16), s.material({ map: s.texture(512, 256, surface) }));
  const shadow = s.shade(0.54),
    palm = new T.Vector3();
  const hoops = s.mesh(new T.TorusGeometry(0.233, 0.026, 8, 36), 0xff580e, 0, 2.964, 0);
  hoops.rotation.x = PI / 2;
  let cx = 0,
    cz = 6.4;
  const { reach, local } = courtMotion(T, s.root),
    touch = new T.Vector3();
  const ribbon = speedTrail(T, s.root, 0.081, 0xff792b, 0.18),
    net = basketNet(T, s);
  function pose(a, b) {
    const r = b.u.rig,
      owner = a === m.holder;
    const f = m.flight?.a === a ? m.flight : null;
    const side = a.palm === 1 ? 1 : -1;
    if (!r) return;
    const lift = b.body.position.y;
    const angle = b.body.rotation.y,
      X = cos(angle),
      Z = -sin(angle);
    function grip(i, dx, dy, dz, amount = 1) {
      touch.copy(palm);
      touch.x += X * dx - Z * dz;
      touch.z += Z * dx + X * dz;
      touch.y += dy;
      reach(b, i, touch, amount);
    }
    if (a.raise > 0 || a.reach > 0) {
      const t = 1 - a.jump / a.jumpTime,
        high = sin(PI * t);
      const dunk = a.finish === 'dunk' && !a.reach;
      const lay = a.finish === 'layup' && !a.reach;
      r.spine.rotation.x = dunk ? 0.22 * high : -0.105 * high;
      r.spine.rotation.y = dunk ? -0.35 * high : 0.095 * high;
      r.head.rotation.x = -0.3 * high;
      const follow = T.MathUtils.smoothstep(t, 0.28, 0.66);
      const relax = 1 - T.MathUtils.smoothstep(t, 0.72, 1);
      for (let i = 0; i < 2; i++) {
        const dir = i ? 1 : -1;
        const free = (dunk || lay) && !i;
        r.arms[i].rotation.set((free ? -0.48 : -2.73 + 0.6 * follow) * relax, 0, dir * (free ? 1.03 : 0.18));
        r.elbows[i].rotation.set(free ? -0.6 : -0.17 - 0.22 * follow, 0, 0);
        r.hands[i].rotation.x = -0.9 * follow * relax;
        r.legs[i].rotation.set((i && (dunk || lay) ? -1.38 : i ? -0.37 : 0.23) * high, 0, dir * 0.12 * high);
        r.knees[i].rotation.x = (dunk || lay ? (i ? 1.07 : 0.83) : 0.33) * high;
        r.feet[i].rotation.x = 0.32 * high;
      }
      if (f && f.release) {
        const progress = T.MathUtils.smoothstep(f.time, 0, f.release);
        const hold = 1 - T.MathUtils.smoothstep(f.time, f.release, f.release + 0.115);
        const height = (1.29 + progress * (dunk ? 0.425 : 0.45)) * b.body.scale.y + lift;
        local(palm, b, 0.041 + 0.083 * progress, 0, 0.424 - 0.117 * progress);
        palm.y = height;
        if (dunk) {
          const seal = T.MathUtils.smoothstep(f.time, 0.275, f.release);
          palm.lerp(touch.set(0, 3.205, 0), seal);
          grip(1, 0.072, -0.078, -0.094, hold);
          if (f.time > f.release && t < 0.77) {
            touch.set(-sin(angle) * 0.222, 2.972, -cos(angle) * 0.222);
            reach(b, 1, touch, (1 - hold) * (1 - T.MathUtils.smoothstep(t, 0.63, 0.77)));
          }
        } else {
          grip(1, 0.051, -0.118, -0.052, hold);
          grip(0, -0.133, -0.04, 0, hold * (1 - follow));
          if (f.time <= f.release) {
            f.handX = palm.x;
            f.handY = palm.y;
            f.handZ = palm.z;
          }
        }
      }
    } else if (owner) {
      if (m.charge !== null) {
        const k = T.MathUtils.smoothstep(m.charge, 0, 0.58);
        setBase(r, 0.34 + 0.27 * k, 0.17);
        r.spine.rotation.x = 0.08 + 0.06 * k;
        r.head.rotation.x = -0.31;
        local(palm, b, 0.036, 1.03 + 0.31 * k, 0.513 - 0.074 * k);
        grip(1, 0.066, -0.118, -0.024);
        grip(0, -0.135, -0.022, -0.025);
      } else {
        const beat = Math.abs(sin(m.elapsed * 7.2)),
          height = beat * (2 - beat);
        const cross = a.fake > 0 ? 1 - 2 * T.MathUtils.smoothstep(a.fake, 0.29, 0.56) : 1;
        const dx = side * (0.44 + 0.038 * height) * cross;
        r.spine.rotation.x += 0.12;
        r.spine.rotation.z = -0.056 * side;
        r.head.rotation.x -= 0.07;
        local(palm, b, dx, 0.89 + 0.135 * height, 0.174 + 0.185 * (1 - Math.abs(cross)));
        const y = palm.y;
        palm.y = 0.151 + (y - 0.151) * height;
        const i = +(dx > 0);
        touch.copy(palm);
        touch.y = y + 0.11 - 0.135 * (1 - height);
        reach(b, i, touch);
        r.hands[i].rotation.x = -0.6 * height;
        r.arms[1 - i].rotation.set(-0.61, 0, -0.75 * (i ? 1 : -1));
        r.elbows[1 - i].rotation.x = -0.63;
      }
    } else if (a.pass > 0 || a.steal > 0) {
      for (let i = 0; i < 2; i++) {
        r.arms[i].rotation.set(-1.44, 0, (i ? 1 : -1) * 0.12);
        r.elbows[i].rotation.set(-0.14, 0, 0);
      }
    } else if (a.team !== +!m.attack) {
      if (hypot(a.vx, a.vz) < 0.55) setBase(r, 0.44, 0.27);
      r.spine.rotation.x = 0.14;
      for (let i = 0; i < 2; i++) {
        r.arms[i].rotation.set(-0.91, 0, (i ? 1 : -1) * 1.09);
        r.elbows[i].rotation.x = -0.61;
      }
    }
  }
  function draw(dt) {
    s.drawPlayers(dt, pose);
    const f = m.flight,
      a = m.holder || f?.a;
    if (a) {
      const b = s.players[a.i];
      if (!b.u.rig) palm.set(a.x, 1.3, a.z);
      if (!f) ball.position.copy(palm);
      else if (f.release && f.time <= f.release) ball.position.copy(palm);
      else ball.position.copy(f);
      shadow.position.set(ball.position.x, 0.02, ball.position.z);
    }
    ribbon.update(dt, ball.position, f && f.time > (f.release || 0) && !f.scored ? f : null);
    net.update(f);
    bench.update(dt,null,ball.position);guide.update(m);
    ball.rotation.x -= dt * (m.flight ? 12 : 4);
    const k = 1 - Math.exp(-dt * 5);
    const focus = m.holder || m.selected;
    const narrow = Math.min(1, ctx.camera.aspect / 1.45);
    cx += (focus.x * 0.72 + 1.2 - cx) * k;
    cz += (focus.z - cz) * k;
    const z = max(0, cz),
      offset = (1 - narrow) * 6;
    // 起跳到落地用连续变焦跟拍，出手前始终看全场，禁区结束立刻回到跟随镜头。
    const shot = f?.kind === 'dunk' && !f.a.team && narrow > 0.78;
    const zoom = shot ? min(1, f.time / 0.37, (0.95 - f.time) / 0.32) : 0;
    const t = zoom * zoom * (3 - 2 * zoom);
    const blend = (a, b) => a + (b - a) * t;
    const distance = 9.4 + z * 0.85 + offset;
    s.view(
      blend(cx, -3.14),
      blend(5.35 + offset * 0.7, 2.08),
      blend(distance, 2.56),
      blend(cx * 0.33, 0),
      blend(1, 2.38),
      blend(z * 0.57 + 1, 0.4),
      blend(53 + offset * 3, 43),
    );
    hoops.scale.setScalar(1 + (f?.scored ? 0.09 * sin(((f.time - f.duration) * PI) / 0.4) : 0));
  }
  return {
    m,
    draw,
    close() {
      bench.close();guide.close();
      ribbon.close();
      net.close();
      s.close();
    },
    stats() {
      const a = m.selected,
        free = mode === 'free',
        arc = mode === 'arc';
      const text = free ? '自由练习' : arc ? '五点三分' : mode === 'duel' ? h.friend?.name || '单挑' : '三对三';
      return {
        text,
        home: m.score[0],
        away: free || arc ? null : m.score[1],
        stamina: a.stamina,
        sub: free
          ? '不限时'
          : arc
            ? '命中 ' + m.made + ' / ' + m.shots
            : (m.attack ? '进攻 ' : '防守 ') + Math.ceil(m.shotClock) + ' 秒',
        help: arc
          ? '按住 K 蓄力，指针进入绿区松手投篮'
          : free
            ? '移动到篮下按 I 扣篮，远处按住 K 投篮'
            : m.clear
              ? '转换球权，先运出三分线'
              : m.attack
                ? 'J 传切　K 蓄力跳投　L 变向　I 扣篮'
                : 'J 抢断　K 盖帽 / 抢板　Q 换人',
        summary:
          '完美出手 '+m.perfect+'　最长连中 '+m.bestChain+'　命中 ' + m.made + ' / ' + m.shots + '　扣篮 ' + m.dunks + '　篮板 ' + m.boards + '　抢断 ' + m.steals,
        keys: arc
          ? ['', '', '跳投', '', '', '']
          : free
            ? ['冲刺', '变向', '投篮', '扣篮', '', '']
            : m.attack
              ? ['冲刺', '变向', '跳投', '扣篮', mode === 'three' ? '传球' : '', '']
              : ['冲刺', '', '盖帽', '抢板', '抢断', mode === 'three' ? '换人' : ''],
      };
    },
  };
}
