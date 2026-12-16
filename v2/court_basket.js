import { stage } from './court_stage.js?v=969';
import { basketball } from './court_basket_rules.js?v=969';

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
export function makeBasket(ctx, h, mode) {
  const T = ctx.THREE,
    m = basketball(mode),
    s = stage(ctx, h, m);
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
  function pose(a, b) {
    const r = b.u.arms,
      e = b.forearm,
      owner = a === m.holder;
    if (a.raise > 0 || a.reach > 0) {
      const f = 1 - a.jump / a.jumpTime;
      b.spine.rotation.x = -0.1;
      for (let i = 0; i < 2; i++) {
        const out = a.finish === 'dunk' && !i && !a.reach;
        r[i].rotation.set(
          out ? -0.55 : -1.57 - min(1, f * 2.9) * (a.finish === 'dunk' ? 1.29 : 0.91),
          0,
          out ? 1.2 : i ? 0.14 : -0.14,
        );
        e[i].rotation.set(out ? -0.27 : -1.07 + min(1, f * 2.6) * 0.96, 0, 0);
      }
    } else if (owner) {
      if (m.charge !== null) {
        b.spine.rotation.x = 0.19;
        for (let i = 0; i < 2; i++) {
          r[i].rotation.set(-0.88 - m.charge * 0.24, 0, i ? -0.14 : 0.14);
          e[i].rotation.x = -1.35;
        }
      } else {
        const i = +(a.palm === 1),
          t = absBounce();
        r[i].rotation.set(-0.28 - 0.39 * t, 0, a.palm * 0.54);
        e[i].rotation.x = -0.1 - 0.69 * t;
      }
    } else if (a.pass > 0 || a.steal > 0) {
      for (let i = 0; i < 2; i++) {
        r[i].rotation.set(-1.45, 0, i ? 0.08 : -0.08);
        e[i].rotation.x = -0.1;
      }
    } else if (a.team !== +!m.attack) {
      for (let i = 0; i < 2; i++) {
        r[i].rotation.set(-0.7, 0, i ? 1.21 : -1.21);
        e[i].rotation.x = -0.3;
      }
    }
  }
  const absBounce = () => Math.abs(sin(m.elapsed * 7.2));
  function draw(dt) {
    s.drawPlayers(dt, pose);
    const f = m.flight,
      a = m.holder || f?.a;
    if (a) {
      const b = s.players[a.i],
        hand = b.hands[a.palm === 1 ? 1 : 0];
      if (hand) {
        hand.getWorldPosition(palm);
        s.root.worldToLocal(palm);
        palm.y += 0.018;
        palm.x += sin(b.body.rotation.y) * 0.12;
        palm.z += cos(b.body.rotation.y) * 0.12;
        if (m.holder && m.charge === null) palm.y = 0.15 + (palm.y - 0.15) * absBounce();
        if (m.charge !== null) {
          palm.x = a.x + sin(b.body.rotation.y) * 0.55;
          palm.z = a.z + cos(b.body.rotation.y) * 0.55;
        }
      } else palm.set(a.x, 1.3, a.z);
      ball.position.copy(palm);
      if (f) {
        const blend = f.release ? min(1, max(0, (f.time - f.release + 0.07) / 0.14)) : 1;
        ball.position.lerp(f, blend);
      }
      shadow.position.set(ball.position.x, 0.02, ball.position.z);
    }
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
    close: s.close,
    stats() {
      const a = m.selected,
        free = mode === 'free',
        arc = mode === 'arc';
      const text = free ? '自由练习' : arc ? '五点三分' : mode === 'duel' ? (h.friend?.name||'单挑') : '三对三';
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
          '命中 ' + m.made + ' / ' + m.shots + '　扣篮 ' + m.dunks + '　篮板 ' + m.boards + '　抢断 ' + m.steals,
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
