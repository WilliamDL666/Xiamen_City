// 半场单篮架，米 / 秒。篮筐在原点，+z 朝中线。飞球与持球互斥，出手后由飞球完成判定。
const { hypot, sin, cos, atan2, abs, max, min, PI } = Math;
const clamp = (v, l, h) => max(l, min(h, v));
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const range = (a) => hypot(a.x, a.z);
const outside = (a) => range(a) >= 6.75 || abs(a.x) >= 6.6;
const spots = [
  [-6.95, 0.65],
  [-5.15, 5.12],
  [0, 7.2],
  [5.15, 5.12],
  [6.95, 0.65],
];
const sizes = { three: 3, duel: 1, free: 0, arc: 0 };
export function basketball(mode, random = Math.random) {
  const count = sizes[mode],
    arc = mode === 'arc',
    free = mode === 'free';
  const actors = Array.from({ length: count * 2 || 1 }, (_, i) => ({
    i,
    team: +(i >= count && count > 0),
    number: [7, 11, 23, 5, 9, 15][i],
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    drive: 0,
    yaw: 0,
    stride: 0,
    stamina: 1,
    step: 0,
    cut: 0,
    fake: 0,
    jump: 0,
    jumpTime: 0,
    raise: 0,
    reach: 0,
    pass: 0,
    steal: 0,
    palm: 1,
  }));
  let flight,
    selected = actors[0],
    holder,
    possession,
    charge = 0,
    held = false,
    clock = 14;
  let reset = 0,
    cooldown = 0,
    reading = 0.7,
    entry = 0,
    arcIndex = 0,
    clearing = false,
    endAfter = false;
  const score = [0, 0];
  const game = {
    mode,
    actors,
    score,
    shots: 0,
    made: 0,
    threes: 0,
    dunks: 0, perfect:0, streak:0, bestChain:0,
    get window(){return tolerance(selected);},
    get line(){return outside(selected)?'三分线外':range(selected)<2.95?'篮下':'两分区';},
    boards: 0,
    steals: 0,
    blocks: 0,
    left: arc ? 60 : free ? Infinity : 180,
    elapsed: 0,
    end: false,
    get selected() {
      return selected;
    },
    get flight() {
      return flight;
    },
    get holder() {
      return holder;
    },
    get attack() {
      return !possession;
    },
    get shotClock() {
      return clock;
    },
    get clear() {
      return clearing;
    },
    cancel() {
      held = false;
      charge = 0;
    },
    get charge() {
      return held ? charge : null;
    },
    get sweet() {
      return best(selected);
    },
    get reset() {
      return reset;
    },
    input,
    step,
    message: '',
    until: 0,
  };
  function say(text, sec = 1) {
    game.message = text;
    game.until = game.elapsed + sec;
  }
  function take(a, clear = false) {
    if (a.team !== possession || !count) clock = 14;
    possession = a.team;
    holder = a;
    flight = null;
    cooldown = 0.32;
    held = false;
    charge = 0;
    clearing = clear && !outside(a);
    if (!possession) selected = a;
  }
  function check(team, timeout = 0) {
    held = false;
    charge = 0;
    clock = 14;
    reset = timeout;
    entry = 0;
    reading = 0.55;
    clearing = false;
    for (const a of actors) {
      const col = a.i % (count || 1),
        sign = col === 1 ? -1 : 1;
      a.x = col ? sign * (team === a.team ? 5 : 3.75) : 0;
      a.z = col ? (team === a.team ? 4 : 2.45) : team === a.team ? 7.55 : 5.35;
      a.yaw = team === a.team ? PI : 0;
      a.finish = '';
      a.vx = a.vz = a.jump = a.raise = a.cut = a.reach = a.fake = a.pass = a.steal = 0;
    }
    if (arc) [actors[0].x, actors[0].z] = spots[arcIndex % 5];
    selected = actors[0];
    take(actors[team * count]);
    if (!count) holder.yaw = atan2(-holder.x, -holder.z);
  }
  check(0);
  say(arc ? '五点轮换 · 每中一球得 3 分' : free ? '自由练习 · 冲刺到篮下扣篮' : '我方先攻 · 14 秒出手', 1.7);
  function nearest(a, team) {
    let result,
      d = 100;
    for (const b of actors)
      if (b !== a && b.team === team && dist(a, b) < d) {
        result = b;
        d = dist(a, b);
      }
    return result;
  }
  function tolerance(a){
    const mark=nearest(a,1-a.team),pressure=mark?clamp(1-dist(a,mark)/1.65,0,1):0;
    return (0.112-pressure*.066)*(1-.3*(1-a.stamina));
  }
  function best(a) {
    return clamp(0.5 + range(a) * 0.036 + (1 - a.stamina) * 0.13, 0.52, 0.89);
  }
  function face(a, b) {
    a.yaw = atan2(b.x - a.x, b.z - a.z);
  }
  function jump(a, h, t) {
    a.jumpTime = t;
    a.jump = t;
    a.height = h;
  }
  function send(a, b) {
    const t = clamp(dist(a, b) / 15, 0.2, 0.8);
    face(a, b);
    a.pass = 0.34;
    a.cut = 1.6;
    flight = { kind: 'pass', a, b, x: a.x, y: 1.1, z: a.z, sx: a.x, sz: a.z, time: 0, duration: t };
    holder = null;
    held = false;
    reading = 0.45;
    if (!a.team) selected = b;
  }
  function shoot(a, power, finish = false) {
    if (clearing) {
      say('转换球权 · 先运到三分线外');
      held = false;
      return;
    }
    const r = range(a),
      mark = nearest(a, 1 - a.team),
      d = mark ? dist(a, mark) : 20;
    const pressure = clamp(1 - d / 1.65, 0, 1),
      jumping = !!mark?.jump;
    const close = r < 2.95,
      dunk = finish && close && a.stamina >= 0.26 && r > 0.25;
    if (finish && !dunk && !close) {
      say('靠近篮筐再起跳');
      return;
    }
    const type = dunk ? 'dunk' : close ? 'layup' : 'shot';
    const error = abs(power - best(a));
    const blocked = d < 1.12 && jumping && mark.jump / mark.jumpTime > 0.16;
    const canScore = close
      ? !blocked && pressure < (dunk ? 0.8 : 0.66)
      : error < tolerance(a) && !blocked;
    const pts = outside(a) ? 3 : 2,
      dur = dunk ? 0.55 : close ? 0.77 : 0.81 + r * 0.053;
    a.yaw = atan2(-a.x, -a.z);
    a.stamina = max(0, a.stamina - (dunk ? 0.26 : 0.075));
    a.vx = a.vz = 0;
    jump(a, dunk ? 1.32 : close ? 0.74 : 0.44, dunk ? 1.08 : 0.71);
    a.raise = a.jumpTime;
    a.finish = type;
    flight = {
      kind: type,
      a,
      x: a.x,
      y: 1.25,
      z: a.z,
      sx: a.x,
      sz: a.z,
      time: 0,
      duration: dur,
      pts,
      canScore,perfect:!a.team&&!close&&canScore&&error<tolerance(a)*.32,
      blocked,
      angle: random() * PI * 2,
      release: dunk ? 0.52 : 0.26,
      feedback: power > best(a) ? '出手偏晚' : '出手偏早',
    };
    holder = null;
    held = false;
    if (!a.team) game.shots++;
    if (!a.team && !close)
      say(
        canScore && error < 0.04
          ? '完美出手'
          : pressure > 0.48
            ? '投篮受到干扰'
            : canScore
              ? '节奏不错'
              : flight.feedback,
        0.7,
      );
  }
  function input(key, on, dir) {
    if (game.end || reset > 0) return;
    const a = selected;
    if (key === 'KeyK' && !on) {
      if (held && holder === a) shoot(a, charge);
      held = false;
      return;
    }
    if (!on || a.jump > 0) return;
    if (key === 'KeyQ' && possession && count > 1) {
      selected = actors[(a.i + 1) % count];
      return;
    }
    if (holder === a) {
      if (key === 'KeyJ' && count > 1) {
        const options = actors.filter((b) => b.team === 0 && b !== a);
        const weight = (b) =>
          ((b.x - a.x) * dir.x + (b.z - a.z) * dir.z) / max(0.01, dist(b, a)) + 0.08 * dist(b, nearest(b, 1));
        send(a, options.sort((u, v) => weight(v) - weight(u))[0]);
      } else if (key === 'KeyK' && !held) {
        held = true;
        charge = 0;
      } else if (key === 'KeyI' && !arc) {
        shoot(a, best(a), true);
      } else if (key === 'KeyL' && !arc && a.fake <= 0 && a.stamina > 0.12) {
        a.palm *= -1;
        a.fake = 0.56;
        a.stamina -= 0.12;
        a.drive = dir.x || a.palm;
        say('变向突破', 0.35);
      }
    } else if (key === 'KeyK' || key === 'KeyI') {
      jump(a, 0.8, 0.72);
      a.reach = 0.72;
      a.stamina = max(0, a.stamina - 0.1);
      if (flight?.kind === 'shot' && flight.a.team && flight.time < 0.32 && dist(a, flight.a) < 1.22) {
        flight.canScore = false;
        flight.blocked = true;
      }
    } else if (key === 'KeyJ' && possession && holder && a.steal <= 0) {
      a.steal = 0.65;
      if (dist(a, holder) < 1.33 && cooldown <= 0 && holder.fake <= 0) {
        game.steals++;
        take(a, true);
        say(clearing ? '抢断成功 · 出三分线' : '抢断成功');
      } else say('再贴近一点', 0.45);
    }
  }
  function drive(a, x, z, speed, dt) {
    const len = hypot(x, z) || 1,
      k = min(1, dt * 13);
    a.vx += ((x / len) * speed - a.vx) * k;
    a.vz += ((z / len) * speed - a.vz) * k;
    a.x = clamp(a.x + a.vx * dt, -7.17, 7.17);
    a.z = clamp(a.z + a.vz * dt, -0.98, 11.92);
    a.stride += hypot(a.vx, a.vz) * dt * 2.5;
  }
  function chase(a, x, z, s, dt) {
    const d = hypot(x - a.x, z - a.z);
    drive(a, x - a.x, z - a.z, min(d * 5, s), dt);
  }
  function bot(a, dt) {
    if (a === holder) {
      if (!a.team) return;
      const rival = nearest(a, 0),
        d = dist(a, rival),
        r = range(a);
      if (clearing) {
        chase(a, a.x, 8.3, 5.5, dt);
        return;
      }
      const dir = sin(game.elapsed * 2 + a.i);
      chase(a, dir * (d < 1.7 ? 3.25 : 1.5), 1.1, 3.5, dt);
      if (reading <= 0 && (r < 2.75 || entry > 3.6 || clock < 2 || d < 1.7)) {
        const next = nearest(a, 1);
        if (next && d < 1.7 && clock > 4 && entry < 4 && random() < 0.67) send(a, next);
        else if (clock < 2 || r < 2.75 || d > 1.5 || entry > 4)
          shoot(a, best(a) + (random() - 0.5) * 0.32, r < 2.7 && random() < 0.43);
        else {
          a.fake = 0.4;
          reading = 0.48;
        }
      }
    } else if (flight?.kind === 'board') {
      chase(a, flight.tx, flight.tz, 4.4, dt);
      face(a, flight);
    } else if (a.team === possession) {
      const side = a.x < 0 ? -1 : 1;
      const cutting = a.cut > 0 || flight?.kind === 'shot' || (a.i % count === 1 && sin(game.elapsed * 0.95) > 0);
      const x = cutting ? side * 1.7 : side * 5.7,
        z = cutting ? 1.6 : 5.25 + sin(game.elapsed);
      if (flight?.b !== a) chase(a, x, z, 3.9, dt);
      face(a, holder || flight);
    } else {
      const mark = actors[(a.i + count) % actors.length],
        r = max(0.1, range(mark));
      const gap = mark === holder ? 1.23 : 0.95;
      chase(a, mark.x * (1 - gap / r), mark.z * (1 - gap / r), mark.fake > 0.2 ? 1.6 : 4.2, dt);
      face(a, mark);
      if (mark === holder && dist(a, mark) < 0.85 && cooldown <= 0 && mark.fake <= 0 && random() < dt * 0.4) {
        a.steal = 0.53;
        take(a, true);
        say(a.team ? '对方抢断' : '抢断 · 出三分线');
      }
      if (
        flight?.a === mark &&
        flight.time < 0.23 &&
        flight.kind !== 'pass' &&
        !a.jump &&
        dist(a, mark) < 1.45 &&
        random() < dt * 2.5
      ) {
        jump(a, 0.62, 0.65);
        a.reach = 0.65;
        if (dist(a, mark) < 0.92) {
          flight.canScore = false;
          flight.blocked = true;
        }
      }
    }
  }
  function next(team) {
    if (endAfter || game.left <= 0 || (count && max(...score) >= 21)) {
      game.end = true;
      return;
    }
    if (arc) arcIndex++;
    if (free) {
      const p = actors[0];
      if (range(p) < 0.7) p.z = 1.2;
      take(p);
      return;
    }
    check(count ? team : 0, 0.65);
  }
  function animateBall(dt) {
    const f = flight,
      u = min(1, (f.time += dt) / f.duration),
      a = f.a;
    if (f.kind === 'pass') {
      f.x = f.sx + (f.b.x - f.sx) * u;
      f.z = f.sz + (f.b.z - f.sz) * u;
      f.y = 1.16 + 0.3 * sin(PI * u);
      for (const b of actors)
        if (b.team !== possession && dist(b, f) < 0.65 && b.steal > 0.25) {
          take(b, true);
          say('传球被截');
          return;
        }
      if (u === 1) take(f.b);
      return;
    }
    if (f.kind === 'board') {
      f.x = f.tx * u;
      f.z = f.tz * u;
      f.y = 2.92 + 1.2 * u - 3.8 * u * u;
      for (const b of actors) {
        if (dist(f, b) < 0.95 && f.y < (b.reach > 0 ? 2.38 : 1.32)) {
          if (!b.team) game.boards++;
          take(b, b.team !== possession);
          clock = 14;
          say((b.team ? '对方' : '我方') + '篮板' + (clearing ? ' · 出三分线' : ''));
          return;
        }
      }
      if (u === 1) {
        const b = actors.reduce((p, q) => (dist(p, f) < dist(q, f) ? p : q));
        take(b, b.team !== possession);
        clock = 14;
      }
      return;
    }
    const dunk = f.kind === 'dunk';
    if (dunk || f.kind === 'layup') {
      const k = (dunk ? max(0, 1 - 0.49 / max(0.01, hypot(f.sx, f.sz))) : 0.52) * sin((min(1, u * 1.08) * PI) / 2);
      a.x = f.sx * (1 - k);
      a.z = f.sz * (1 - k);
      if (dunk && range(a) < 0.46) {
        const r = max(0.001, hypot(f.sx, f.sz));
        a.x = (f.sx * 0.46) / r;
        a.z = (f.sz * 0.46) / r;
      }
    }
    const v = clamp((f.time - f.release) / (f.duration - f.release), 0, 1);
    const h = dunk ? 3.205 : (f.handY ?? 2.3);
    const miss = f.canScore ? 0 : 0.219 * v;
    f.x = (dunk ? 0 : (f.handX ?? f.sx) * (1 - v)) + cos(f.angle) * miss;
    f.z = (dunk ? 0 : (f.handZ ?? f.sz) * (1 - v)) + sin(f.angle) * miss;
    f.y =
      h +
      (2.97 - h + (f.canScore ? 0 : 0.14)) * v +
      4 * v * (1 - v) * (dunk ? 0 : f.kind === 'layup' ? 0.75 : 1.55);
    if (f.time < f.duration) return;
    f.x = 0;
    f.z = 0;
    if (f.canScore) {
      if (!f.scored) {
        f.scored = true;
        score[a.team] += f.pts;
        if (!a.team) {
          game.made++;
          game.bestChain=max(game.bestChain,++game.streak);
          if(f.perfect)game.perfect++;
          game.threes += +(f.pts === 3);
          game.dunks += +dunk;
        }
        say(
          (a.team ? '对方 · ' : f.perfect?'完美出手 · ':'') +
            (dunk ? '扣篮！' : f.pts === 3 ? '三分命中！' : f.kind === 'layup' ? '上篮得分' : '空心入网') +
            ' +' +
            f.pts,
        );
      }
      f.y = 2.97 - (f.time - f.duration) * 4.85;
      if (f.time - f.duration > 0.4) next(1 - a.team);
    } else {
      if (!a.team)game.streak=0;
      if (f.blocked && a.team) game.blocks++;
      say(f.blocked ? '封盖！' : count ? '抢篮板！' : '打铁', 0.7);
      if (!count || endAfter) {
        next(1 - a.team);
        return;
      }
      flight = {
        a,
        kind: 'board',
        x: 0,
        y: 2.93,
        z: 0,
        time: 0,
        duration: 0.93,
        tx: cos(f.angle) * 2.5,
        tz: 1.75 + abs(sin(f.angle)) * 1.92,
      };
    }
  }
  function step(dt, dir) {
    if (game.end) return;
    game.elapsed += dt;
    game.left = max(0, game.left - dt);
    if (reset > 0) {
      reset -= dt;
      if (game.left <= 0) game.end = true;
      return;
    }
    if (game.left <= 0) {
      if (flight && flight.kind !== 'pass' && flight.kind !== 'board') endAfter = true;
      else {
        game.end = true;
        return;
      }
    }
    if (count && (holder || flight?.kind === 'pass')) {
      clock -= dt;
      if (clock <= 0) {
        say('14 秒违例 · 交换球权');
        next(1 - possession);
        return;
      }
    }
    if (held) {
      charge = min(1, charge + dt * 1.26);
      if (charge >= 1 && holder) shoot(holder, 1);
    }
    cooldown -= dt;
    reading -= dt;
    entry += dt;
    for (const a of actors) {
      for (const k of ['reach', 'jump', 'steal', 'fake', 'pass', 'cut', 'raise'])
        if (a[k] > 0) a[k] = max(0, a[k] - dt);
      if (a.jump > 0) continue;
      if (a === selected) {
        const run = dir.run && a.stamina > 0.05 && (dir.x || dir.z) && !arc;
        a.stamina = clamp(a.stamina + (run ? -0.17 : 0.104) * dt, 0, 1);
        if (!arc) drive(a, dir.x + (a.fake > 0.32 ? a.drive : 0), dir.z, held ? 1.25 : run ? 7 : 4.7, dt);
        if (a === holder) a.yaw = atan2(-a.x, -a.z);
        else if (holder || flight) face(a, holder || flight);
      } else bot(a, dt);
      if (a === holder && clearing && outside(a)) {
        clearing = false;
        say('已出线 · 可以进攻', 0.7);
      }
    }
    for (let i = 0; i < actors.length; i++)
      for (let j = 0; j < i; j++) {
        const a = actors[i],
          b = actors[j],
          d = dist(a, b);
        if (d >= 0.75 || d <= 0.0001 || a.jump || b.jump) continue;
        const k = ((0.75 - d) * 0.5) / d,
          x = (a.x - b.x) * k,
          z = (a.z - b.z) * k;
        a.x += x;
        a.z += z;
        b.x -= x;
        b.z -= z;
      }
    if (flight) animateBall(dt);
  }
  return game;
}
