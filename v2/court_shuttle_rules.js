// 羽毛球每局 21 分。连续过网使用带水平阻力的轨迹，所有接球都检查实际距离和高度。
const { abs, max, min, hypot, atan2, PI } = Math;
const clamp = (x, l, h) => min(h, max(l, x));
const strokes = { KeyJ: 'clear', KeyI: 'drop', KeyL: 'drive', KeyK: 'smash' };
const label = { clear: '后场高远', drop: '网前轻吊', drive: '平抽', smash: '跳杀', serve: '发球' };
export function badminton(mode, rand = Math.random) {
  const practice = mode === 'feed',
    size = mode === 'double' ? 2 : 1,
    width = size === 2 ? 3.05 : 2.59;
  const actors = Array.from({ length: size * 2 }, (_, i) => ({
    i,
    team: +(i >= size),
    number: [7, 11, 13, 21][i],
    x: 0,
    z: 0,
    yaw: 0,
    vx: 0,
    vz: 0,
    jump: 0,
    stride: 0,
    stamina: 1,
    swing: 0,
    type: '',
    lane: i % size ? 1 : -1,
  }));
  let selected = actors[0],
    server = practice ? actors[1] : actors[0],
    flight = null,
    pending = null,
    ready = 0;
  const score = [0, 0],
    sign = (a) => (a.team ? -1 : 1);
  const m = {
    sport: 'shuttle',
    actors,
    mode,
    score,
    width,
    left: Infinity,
    end: false,
    elapsed: 0,
    until: 0,
    message: '',
    rally: 0,
    longest: 0,
    smashes: 0,flash:0,
    get cue(){
      if(!flight||flight.a.team===0||ready>0)return '';
      if(!reachable(selected))return '移动到黄圈';
      return flight.y>=1.48&&selected.stamina>.12?'高点跳杀 K':'低位接球 J / L';
    },
    returns: 0,
    feeds: 0,
    step,
    input,
    get selected() {
      return selected;
    },
    get flight() {
      return flight;
    },
    get server() {
      return server;
    },
    get waiting() {
      return ready > 0;
    },
    get charge() {
      return null;
    },
    get serving() {
      return !flight && ready <= 0;
    },
    cancel() {
      pending = null;
    },
  };
  function say(text, t = 0.89) {
    m.until = m.elapsed + t;
    m.message = text;
  }
  function setUp() {
    flight = null;
    pending = null;
    m.rally = 0;
    const right = score[server.team] % 2 === 0;
    const side = right ? 1 : -1;
    for (const a of actors) {
      const own = a.team === server.team,
        serves = a === server;
      if (own && size === 2) a.lane = serves ? side : -side;
      if (size === 1) a.lane = side;
      const receives = !own && a.lane === side;
      a.x = a.lane * sign(a) * 1.33;
      a.z = sign(a) * (serves ? 2.56 : receives ? 3.29 : 4.49);
      a.vx = a.vz = a.swing = a.jump = 0;
      a.yaw = a.team ? 0 : PI;
      a.stamina = min(1, a.stamina + 0.2);
      if ((serves || receives) && !a.team) selected = a;
    }
    if (practice) {
      selected.x = 0;
      selected.z = 3.6;
    }
  }
  setUp();
  function award(team, msg) {
    if (practice) {
      m.feeds++;
      score[0] = m.returns;
      if (m.feeds === 15) m.end = true;
      server = actors[1];
    } else {
      score[team]++;
      if (score[team] >= 30 || (score[team] >= 21 && score[team] - score[1 - team] >= 2)) m.end = true;
      if (server.team !== team) {
        const lane = score[team] % 2 === 0 ? 1 : -1;
        server = actors.find((a) => a.team === team && (size === 1 || a.lane === lane));
      }
    }
    if (!practice || !team) say(msg + (practice ? '' : ' · ' + (team ? '对手得分' : '我方得分')), 1.2);
    else say(msg + ' · 下一球', 0.9);
    ready = practice ? 0.86 : 1.3;
    pending = null;
  }
  function strike(a, type, x, z) {
    const ai = a !== selected,
      serve = type === 'serve',
      feed = practice && a.team;
    const side = sign(a),
      smash = type === 'smash',
      drop = type === 'drop',
      flat = type === 'drive';
    const from = flight
      ? { x: flight.x, y: flight.y, z: flight.z }
      : { x: a.x - 0.22 * side, y: 1.06, z: a.z - 0.48 * side };
    let tx, tz;
    if (feed) {
      tx = [0, -1.6, 1.8, -0.75, 0.5][m.feeds % 5];
      tz = [4.4, 5.7, 4.8, 1.65, 3.5][m.feeds % 5];
    } else if (serve) {
      tx = -Math.sign(a.x) * 1.35;
      tz = -side * (size === 2 ? 3 : 4.5);
    } else {
      const wobble = clamp((1 - a.stamina) * 0.7 + max(0, 1.22 - from.y) * 0.46, 0, 1);
      tx = ai ? (rand() - 0.5) * width * 1.65 : abs(x) > 0.16 ? clamp(x, -1, 1) * (width - 0.22) : -a.x * 0.63;
      tx += (rand() - 0.5) * wobble * 2;
      tz =
        -side * clamp((drop ? 1.1 : smash ? 3.2 : flat ? 4.3 : 5.8) - z * 0.56 + (rand() - 0.5) * wobble, 0.7, 7.1);
    }
    const timed=!ai&&smash&&from.y>1.91&&hypot(from.x-a.x,from.z-a.z)<1.04;
    if(timed)m.flash++;
    const length = hypot(tx - from.x, tz - from.z);
    const amp = feed ? 2.85 : serve ? 1.68 : smash ? 0.33 : drop ? 1.04 : flat ? 0.65 : 2.91;
    const duration = feed
      ? 1.78
      : serve
        ? 1.32
        : smash
          ? (0.39 + length * 0.034)*(timed?.84:1)
          : flat
            ? 0.48 + length * 0.046
            : drop
              ? 0.78 + length * 0.062
              : 1.15 + length * 0.064;
    // 击球点接近球网时，平抽和高远可主动挑高，杀球高度不足会触网。
    const cross = clamp(from.z / (from.z - tz), 0.05, 0.95);
    const lift = min(3.6, max(amp, ((smash ? 1.62 : 1.8) - from.y * (1 - cross)) / (4 * cross * (1 - cross))));
    flight = {
      ...from,
      sx: from.x,
      sy: from.y,
      sz: from.z,
      tx,
      tz,
      a,
      type,
      duration,timed,
      lift,
      t: 0,
      serve: serve && !feed,
      receiver: serve ? actors.find((b) => b.team !== a.team && b.lane === a.lane) : null,
    };
    a.type = type;
    a.swing = smash ? 0.5 : 0.38;
    a.yaw = atan2(tx - a.x, tz - a.z);
    if (smash) {
      a.jumpTime = 0.51;
      a.jump = a.jumpTime;
      a.height = 0.52;
    }
    a.stamina = max(0, a.stamina - (smash ? 0.19 : 0.042));
    if (!serve) {
      m.rally++;
      m.longest = max(m.longest, m.rally);
      if (!a.team) {
        m.returns++;
        if (smash) m.smashes++;
        say((timed?'抢点重杀':label[type]) + ' · ' + m.rally + ' 拍', 0.62);
      }
    }
    pending = null;
  }
  function input(k, on, d) {
    if (!on || m.end || ready > 0) return;
    if (k === 'KeyQ' && size === 2 && !flight?.serve && flight) {
      selected = actors[1 - selected.i];
      pending = null;
      return;
    }
    const hit = strokes[k];
    if (!hit) return;
    if (!flight) {
      if (server === selected) strike(selected, 'serve', 0, 0);
      return;
    }
    if (flight.a.team !== 1) return;
    pending = { hit, x: d.x, z: d.z, t: 0.3 };
  }
  function move(a, x, z, speed, dt) {
    const d = hypot(x, z) || 1;
    a.vx += ((x / d) * speed - a.vx) * min(1, dt * 20);
    a.vz += ((z / d) * speed - a.vz) * min(1, dt * 20);
    a.x = clamp(a.x + a.vx * dt, -3.65, 3.65);
    a.z = sign(a) * clamp(abs(a.z) + sign(a) * a.vz * dt, 0.38, 7);
    a.stride += hypot(a.vx, a.vz) * dt * 2.62;
  }
  function reachable(a) {
    return (
      flight?.a.team !== a.team &&
      flight &&
      sign(a) * flight.z > 0.08 &&
      flight.y > 0.21 &&
      flight.y < 2.84 &&
      (!flight.serve || flight.receiver === a) &&
      hypot(flight.x - a.x, flight.z - a.z) < (a === selected ? 1.62 : 1.13)
    );
  }
  function step(dt, dir) {
    if (m.end) return;
    m.elapsed += dt;
    for (const a of actors) {
      a.jump = max(0, a.jump - dt);
      a.swing = max(0, a.swing - dt);
    }
    if (ready > 0) {
      ready -= dt;
      if (ready <= 0) setUp();
      return;
    }
    if (!flight) {
      if (server.team && m.elapsed > m.until + 0.48) strike(server, 'serve', 0, 0);
      return;
    }
    const f = flight,
      oldZ = f.z;
    const time = min(1, (f.t += dt) / f.duration),
      u = time * (1.33 - 0.33 * time);
    f.x = f.sx + (f.tx - f.sx) * u;
    f.z = f.sz + (f.tz - f.sz) * u;
    f.y = (1 - u) * f.sy + 4 * u * (1 - u) * f.lift;
    if (oldZ * f.z <= 0 && !f.over) {
      f.over = true;
      if (f.y < 1.524) {
        m.netHit = { x: f.x, t: m.elapsed, side: Math.sign(f.tz) };
        m.netRelaxed = false;
        award(1 - f.a.team, '触网');
        return;
      }
    }
    if (time >= 1) {
      const out =
        abs(f.tx) > width || abs(f.tz) > 6.7 || (f.serve && (abs(f.tz) < 1.98 || (size === 2 && abs(f.tz) > 5.94)));
      award(out ? 1 - f.a.team : f.a.team, out ? '出界' : '落地');
      return;
    }
    const runner = f.serve
      ? f.receiver
      : actors
          .filter((a) => a.team !== f.a.team)
          .sort((a, b) => hypot(a.x - f.tx, a.z - f.tz) - hypot(b.x - f.tx, b.z - f.tz))[0];
    for (const a of actors) {
      if (a.swing < 0.03) a.yaw = atan2(f.x - a.x, sign(a) * min(-0.5, (f.z - a.z) * sign(a)));
      const run = a === selected && dir.run && a.stamina > 0.05 && hypot(dir.x, dir.z) > 0.1;
      a.stamina = clamp(a.stamina + dt * (run ? -0.24 : 0.078), 0, 1);
      if (a === selected) move(a, dir.x, dir.z, run ? 6.7 : 4.65, dt);
      else {
        let tx = size === 1 ? 0 : sign(a) * a.lane * 1.43,
          tz = sign(a) * 3.48;
        if (a === runner && f.t > 0.15) {
          tx = f.tx;
          tz = f.tz;
        } else if (a.team !== f.a.team) tz = sign(a) * (abs(f.tz) > 3.6 ? 1.9 : 4.7);
        const dx = tx - a.x,
          dz = tz - a.z;
        move(a, dx, dz, min(a.team ? 3.2 : 4.1, hypot(dx, dz) * 7), dt);
      }
    }
    if (pending && reachable(selected)) {
      const { hit, x, z } = pending;
      const high = f.y >= 1.48 && selected.stamina > 0.12;
      const actual = hit === 'smash' && !high ? 'drive' : hit;

      strike(selected, actual, x, z);
      return;
    }
    if (pending && (pending.t -= dt) <= 0) {
      pending = null;
      say('靠近落点，击球稍早', 0.47);
    }
    if (practice && f.a.team === 0) return;
    if (runner.team && f.type === 'smash') {
      if (f.block === undefined) f.block = rand() > 0.26 + 0.13 * abs(f.tx);
      if (!f.block || f.t < 0.38) return;
    }
    if (runner.team && f.type === 'drop' && f.t < 0.82) return;
    if (runner !== selected && reachable(runner) && time > 0.52 && f.y < 2.22) {
      const pick = rand(),
        type = pick < 0.24 && f.y > 1.9 ? 'smash' : pick < 0.48 ? 'drop' : pick < 0.92 ? 'clear' : 'drive';
      strike(runner, type, 0, 0);
    }
  }
  return m;
}
