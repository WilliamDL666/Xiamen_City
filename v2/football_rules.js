// 105 × 68 米。x 沿球场长轴，z 朝近侧边线。比赛时钟和渲染帧率分离。
const limit = (x, r) => Math.max(-r, Math.min(r, x)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const formation = [
  [-50, 0],
  [-32, -24],
  [-36, -8],
  [-36, 8],
  [-32, 24],
  [-13, -19],
  [-17, 0],
  [-13, 19],
  [-5, -24],
  [-0.6, 0],
  [-5, 24],
];
export function footballResult(m,where){
  if(!m.end)return;
  const [a,b]=m.goals;
  return {id:'football',where,score:m.goals,scores:[a,b],win:a===b?null:a>b};
}
export function match() {
  const players = [],
    ball = { x: 0, z: 0, h: 0, vx: 0, vz: 0, vy: 0 };
  const m = {
    players,
    ball,
    time: 0,
    half: 1,
    goals: [0, 0],
    shots: [0, 0],bend:0,fastest:0,benders:0,
    cards: [0, 0],
    reds: [0, 0],
    owner: null,
    lastTeam:0,
    selected: null,
    restart: null,
    notice: '',
    until: 0,
    end: false,
    step,
    kick,
    place,
    tackle,
    switchPlayer,
    subCount: 0,
    subWindows: 0,
    pending: [],
    requestSub, passAim, celebration:null,
  };
  for (let team = 0; team < 2; team++)
    formation.forEach(([a, b], i) =>
      players.push({
        team,
        a,
        b,
        no: i + 1,
        keeper: i === 0,
        red: false,
        yellow: 0,
        energy: 1,
        run: 0,
        strike: 0,
        dive: 0,
        spread: 0,
        vx: 0,
        vz: 0,
        wait: 0,
      }),
    );
  const side = (t) => (t ? -1 : 1) * (m.half === 1 ? 1 : -1),
    active = (t) => players.filter((p) => !p.red && p.team === t);
  const nearest = (list, target) =>
    list.reduce((best, p) => (!best || dist(p, target) < dist(best, target) ? p : best), null);
  let last = null,
    offside = [],
    origin = null,
    passTo = null,
    flight = 0,
    immune = 0,
    nextChallenge = 0;
  const say = (text, s = 1.8) => {
    m.notice = text;
    m.until = m.time + s;
  };
  function possess(p) {
    m.owner = last = p;ball.spin=0;
    m.lastTeam=p.team;
    immune = 0.45;
    flight = 0;
    passTo = null;
    offside = [];
    origin = null;
    if (!p.team) m.selected = p;
  }
  // 控球中申请，下一次死球统一执行。中场换人不占用三次换人机会。
  function requestSub(p = m.selected) {
    if (m.end || p.red || p.team || !players.includes(p)) return;
    const index = m.pending.indexOf(p);
    if (index !== -1) {
      m.pending.splice(index, 1);
      say('取消换人');
      return;
    }
    if (m.subCount + m.pending.length >= 5) {
      say('已用完五个换人名额');
      return;
    }
    if (m.subWindows >= 3 && m.half === 2 && !m.restart?.subWindow) {
      say('已用完换人机会');
      return;
    }
    m.pending.push(p);
    if (m.restart) applySubs();
    else say(p.no + ' 号申请换人 · 下次死球执行');
  }
  function applySubs() {
    if (!m.pending.length) return;
    const pause = m.restart;
    if (!pause.interval && !pause.subWindow && m.subWindows >= 3) return;
    const eligible = m.pending.splice(0).filter((p) => !p.red);
    if (!eligible.length) return;
    if (!pause.interval && !pause.subWindow) {
      m.subWindows++;
      pause.subWindow = true;
    }
    let text = '';
    for (const p of eligible) {
      const fresh = 12 + m.subCount++;
      text += p.no + ' ↓ ' + fresh + ' ↑  ';
      Object.assign(p, { no: fresh, yellow: 0, energy: 1, wait: 0, dive: 0, strike: 0 });
    }
    say('主队换人 · ' + text);
  }
  function reset() {
    for (let p of players) {
      p.x = p.a * side(p.team);
      p.z = p.b * side(p.team);
      p.yaw = (side(p.team) * Math.PI) / 2;
      p.vx = p.vz = p.spread = p.strike = p.dive = p.wait = 0;
    }
  }
  function place(kind, team, x, z, msg = '') {
    m.celebration=null;
    for(const p of players){p.vx=p.vz=p.strike=p.dive=p.spread=p.jump=0;p.wall=false}
    if (kind === '开球') reset();
    const own = active(team),
      d = side(team),
      spot = { x, z },
      goalie = own.find((p) => p.keeper);
    const taker =
      kind === '球门球'
        ? goalie
        : nearest(
            own.filter((p) => !p.keeper),
            spot,
          );
    if (kind === '点球') {
      let n = 0;
      for (const p of players)
        if (p !== taker && !p.red) {
          if (p.keeper && p.team !== team) {
            p.x = d * 52.45;
            p.z = 0;
          } else if (!p.keeper) {
            p.x = d * (29 - 2 * (n % 2));
            p.z = -24 + n++ * 2.8;
          }
        }
    }
    for (const p of active(1 - team)) {
      const r = kind === '界外球' ? 2 : 9.15,
        ds = dist(p, spot);
      if (kind === '球门球' && p.x * d < -35 && Math.abs(p.z) < 21) p.x = -34 * d;
      else if (ds < r && kind !== '点球') {
        const a = ds ? Math.atan2(p.z - z, p.x - x) : 0;
        p.x = limit(x + Math.cos(a) * (r + 0.2), 52);
        p.z = limit(z + Math.sin(a) * (r + 0.2), 33);
        if (dist(p, spot) < r) {
          p.x = x - Math.sign(x || -d) * r;
          p.z = z;
        }
      }
    }
    if (kind === '任意球' || kind === '间接任意球') {
      const gx = 52.5 * d - x,
        gz = -z,
        gap = Math.hypot(gx, gz);
      if (gap > 10.5 && gap < 32) {
        const wall = active(1 - team)
          .filter((p) => !p.keeper)
          .sort((a, b) => dist(a, spot) - dist(b, spot))
          .slice(0, 4);
        wall.forEach((p, i) => {
          const along = 9.23 / gap,
            across = ((i - 1.5) * 0.86) / gap;
          p.x = x + along * gx - across * gz;
          p.z = z + along * gz + across * gx;
          p.yaw = Math.atan2(-gx, -gz);
          p.wall=true;
        });
      }
    }
    Object.assign(ball, { x, z, h: 0, vx: 0, vz: 0, vy: 0 });
    taker.x = x - d * 0.48;
    taker.z = z;
    taker.yaw = (d * Math.PI) / 2;
    possess(taker);
    if (team) switchPlayer();
    m.restart = { kind, team, at: m.time, interval: msg.includes('中场') };
    say(msg + kind + ' · ' + (team ? '客队' : '主队'), 2);
    applySubs();
  }
  function switchPlayer() {
    const options = active(0).filter((p) => !p.keeper && p !== m.selected);
    if (m.owner?.team === 0) return;
    m.selected = nearest(options, ball);
  }
  // 预览、方向选人和正式出球共用同一个落点，直塞多留一段跑动空间。
  function passAim(dx=0,dz=0,through=false){
    const p=m.owner;
    if(!p||m.celebration)return null;
    const t=p.team,d=side(t),size=Math.hypot(dx,dz),moving=size>.1;
    if(moving){dx/=size;dz/=size;}
    let target, best = -Infinity;
    for (const q of active(t)) {
      if (q === p) continue;
      const l = Math.max(.01,dist(q, p)),
        vx = q.x - p.x,
        vz = q.z - p.z;
      const safety = Math.min(7, dist(q, nearest(active(1 - t), q)));
      const score =
        (moving ? ((vx * dx + vz * dz) / l) * 34 : ((d * vx) / l) * 9) +
        safety * 1.3 -
        Math.abs(l - (through ? 24 : 13)) * 0.57 -
        (q.keeper ? 15 : 0);
      if (score > best) {
        target = q;
        best = score;
      }
    }
    const lead = through ? 7 : 0;
    const x = limit(target.x + lead * d + target.vx * 0.28, 51);
    const z = limit(target.z + target.vz * 0.28, 33);
    return {target,x,z};
  }
  function kick(type, dx = 0, dz = 0, power = 0.55) {
    const p = m.owner;
    if (!p || m.end || m.celebration || p.dive>0) return;
    const t = p.team,
      d = side(t),
      kind = m.restart?.kind;
    if (kind === '界外球' || kind === '间接任意球') type = 'pass';
    if (kind === '点球') type = 'shot';
    const shoot = type === 'shot',
      through = type === 'through';
    let ax, az, speed;
    if (shoot) {
      m.shots[t]++;
      ax = d * 52.7 - ball.x;
      az = (dz ? Math.sign(dz) * 2.92 : Math.sin(m.time * 4) * 2.55) - ball.z;
      speed = 19 + power * 15;
    } else {
      const aim = passAim(dx,dz,through);
      passTo = aim.target;
      ax = aim.x - ball.x;
      az = aim.z - ball.z;
      speed = Math.min(32, 14 + Math.hypot(ax, az) * 0.32);
      if (!t) m.selected = passTo;
    }
    // 越位以出球一刻倒数第二名对手和球的位置为准，接球才吹哨。
    const line = Math.max(
      0,
      ball.x * d,
      active(1 - t)
        .map((q) => q.x * d)
        .sort((a, b) => b - a)[1],
    );
    offside = ['界外球', '角球', '球门球'].includes(kind)
      ? []
      : active(t).filter((q) => q !== p && q.x * d > line + 0.03);
    const l = Math.hypot(ax, az) || 1;
    // 瞄准点仍指向门框；出脚时做反向预偏，飞行中受横向旋转加速度影响。
    const spin=shoot&&t===0&&kind!=='点球'?m.bend*10*(.6+.4*power):0;
    if(spin)m.benders++;
    if(shoot&&!t)m.fastest=Math.max(m.fastest,Math.round(speed*3.6));
    m.contact={t:m.time,x:ball.x,y:.23+ball.h,z:ball.z,shoot,speed:Math.round(speed*3.6),spin};
    Object.assign(ball, {
      spin,
      vx: (speed * ax) / l,
      vz: (speed * az) / l - spin*Math.min(1.05,l/speed)*.5,
      vy: shoot ? 1.3 + power * 5.4 : through ? 4 : kind === '界外球' ? 2 : 0,
      h: kind === '界外球' ? 1.8 : 0,
    });
    if(shoot&&kind==='任意球'){
      // 人墙约 0.12 秒后起跳，球到墙面时接近最高点。
      for(const q of players)if(q.wall)q.jump=.59;
    }
    p.action = kind === '界外球' ? 'throw' : type;
    p.strike = 0.32;
    p.power = power;
    p.yaw = Math.atan2(ax, az);
    p.wait = 0.28;
    origin = kind;
    last = p;
    m.owner = null;
    m.restart = null;
    flight = 0;
  }
  function tackle(p) {
    const q = m.owner;
    if (!q || q.team === p.team || m.restart || p.wait > 0 || immune > 0 || dist(p, q) > 2.15) return;
    p.action='tackle';
    p.strike = 0.66;
    p.yaw = Math.atan2(q.x-p.x,q.z-p.z);
    p.wait = 0.8;
    const behind = (p.x - q.x) * Math.sin(q.yaw) + (p.z - q.z) * Math.cos(q.yaw) < -0.55;
    if (behind && dist(p, ball) > 1.35) {
      const d = side(q.team),
        pen = q.x * d >= 36 && Math.abs(q.z) <= 20.16;
      // 禁区外背后放倒已经单刀的持球人，检查方向及还有没有补防队员。
      const denial =
        !pen &&
        q.x * d > 24 &&
        Math.abs(q.z) < 10 &&
        q.vx * d > 2 &&
        !active(p.team).some((a) => !a.keeper && a !== p && (a.x - q.x) * d > 0 && Math.abs(a.z - q.z) < 11);
      if (!denial) {
        p.yellow++;
        m.cards[p.team]++;
      }
      p.red = denial || p.yellow >= 2;
      if (p.red) {
        m.reds[p.team]++;
        if (active(p.team).length < 7) {
          m.end = true;
          say('场上人数不足', 10);
          return;
        }
        if (p.keeper) {
          const backup = active(p.team)[0];
          Object.assign(backup, { keeper: true, a: -50, b: 0, x: -side(p.team) * 50, z: 0 });
        }
        if (!p.team) switchPlayer();
      }

      place(
        pen ? '点球' : '任意球',
        q.team,
        pen ? d * 41.5 : q.x,
        pen ? 0 : q.z,
        denial ? '破坏明显进球机会 · 红牌 · ' : p.red ? '两黄变红 · ' : '黄牌 · ',
      );
      return;
    }
    if (dist(p, ball) < 1.65) {
      possess(p);
      // 抢断者起身前不能再次被自动铲抢，留一个短步把球带离脚下。
      immune = p.strike + 0.16;
      say('抢断', 0.68);
    }
  }
  function boundary() {
    if (Math.abs(ball.x) > 52.61) {
      const d = Math.sign(ball.x),
        attack = side(0) === d ? 0 : 1;
      if (
        Math.abs(ball.z) < 3.55 &&
        ball.h < 2.22 &&
        origin !== '界外球' &&
        origin !== '间接任意球' &&
        (!origin || last.team === attack)
      ) {
        m.goals[attack]++;
        // 立即登记中圈重开。短暂保留进球瞬间的坐标供转播镜头使用。
        const scorer = last.team===attack ? last : nearest(active(attack),ball);
        const ownGoal=last.team!==attack;
        const scene = { team:attack, index:players.indexOf(scorer), start:m.time,
          ball:{...ball,vx:0,vz:0}, players:players.map(p=>({...p})) };
        place('开球', 1 - attack, 0, 0);
        m.celebration=scene;
        m.restart.at+=1.85;
        say((attack?'海风':'鹭岛')+' · '+(ownGoal?'对手乌龙球！':scorer.no+' 号进球！'),1.85);
        return true;
      }
      if (last.team === attack) place('球门球', 1 - attack, d * 47, Math.sign(ball.z) * 6);
      else place('角球', attack, d * 52.3, Math.sign(ball.z || 1) * 33.8);
      return true;
    }
    if (Math.abs(ball.z) > 34.11) {
      place('界外球', 1 - last.team, limit(ball.x, 52), 34 * Math.sign(ball.z));
      return true;
    }
  }
  function step(dt, input = {}) {
    if (m.end) return;
    m.time = Math.min(300, m.time + dt);
    if (m.time >= 300) {
      m.end = true;
      return;
    }
    if (m.time >= 150 && m.half === 1) {
      m.half = 2;
      place('开球', 1, 0, 0, '中场换边 · ');
    }
    if(m.celebration){
      if(m.time<m.restart.at)return;
      m.celebration=null;
      say('开球 · '+(m.restart.team?'海风':'鹭岛'),1.05);
    }
    if (m.restart) {
      const age = m.time - m.restart.at;
      if (age > (m.restart.team ? 1.12 : 4)) kick(m.restart.kind === '点球' ? 'shot' : 'pass');
      return;
    }
    immune -= dt;
    nextChallenge -= dt;
    const own = m.owner,
      close = [0, 1].map((t) =>
        nearest(
          active(t).filter((p) => !p.keeper && p !== m.selected && p !== own),
          ball,
        ),
      );
    for (const p of players) {
      if (p.red) continue;
      const d = side(p.team),
        att = own?.team === p.team,
        r = dist(p, ball),
        near = close[p.team] === p;
      let x = limit(p.a * d + ball.x * 0.67 + (att ? 9 : -4) * d, 48),
        z = limit(p.b * 0.88 + ball.z * 0.35, 31),
        speed = 5.9;
      p.strike = Math.max(0, p.strike - dt);
      p.dive = Math.max(0, p.dive - dt);
      p.wait -= dt;
      p.spread = Math.max(0, p.spread - dt);
      if(p.jump>0){p.jump=Math.max(0,p.jump-dt);continue}
      if(p.dive>0){
        p.vx=p.vz=0;
        continue;
      }
      // 触地滑行再起身，保持铲抢方向，避免静止在地上却向侧面平移。
      if (p.action === 'tackle' && p.strike > 0) {
        const slide = Math.max(0, p.strike - .18) * 5.7;
        p.vx = Math.sin(p.yaw) * slide;
        p.vz = Math.cos(p.yaw) * slide;
        p.x = limit(p.x + p.vx * dt, 52.4);
        p.z = limit(p.z + p.vz * dt, 33.9);
        continue;
      }
      if (!p.keeper && p === m.selected && input.sprint && input.press && own?.team === 1) p.spread = 0.38;
      if (p === m.selected && !(p === passTo && !input.x && !input.z)) {
        let dx = input.x || 0,
          dz = input.z || 0;
        if (input.press && !att) {
          dx = ball.x - p.x;
          dz = ball.z - p.z;
        }
        const n = Math.hypot(dx, dz) || 1;
        x = p.x + (dx / n) * 3;
        z = p.z + (dz / n) * 3;
        const sprint = input.sprint && p.energy > 0;
        speed = sprint ? 9.9 : 7.15;
        p.energy = Math.max(0, Math.min(1, p.energy + dt * (sprint ? -0.12 : 0.068)));
      } else if (p === own) {
        const gap = 52.5 - d * p.x,
          obstacle = nearest(active(0), p);
        x = p.x + 5 * d;
        z = p.z * 0.78 + Math.sin(m.time * 2) * 1.85;
        speed = 6.6;
        if (immune <= 0) {
          if (gap < 18 && Math.abs(p.z) < 16) kick('shot', 0, Math.sin(m.time), 0.66);
          else if (p.keeper || dist(p, obstacle) < 2.7 || Math.abs(p.z) > 24 || gap < 5)
            kick('pass', d, -p.z * 0.06);
        }
      } else if (p.keeper) {
        x = -d * (51.5 - Math.max(0, 16 - (52.5 + ball.x * d)) * 0.34);
        z = limit(ball.z * 0.47, 3);
        if (!own && r < 6) {
          z = limit(ball.z+ball.vz*.09,3.42);
          speed = 6.8;
        }
      } else if (p === passTo || (!att && near && (!passTo || passTo.team !== p.team))) {
        x = ball.x + ball.vx * 0.2;
        z = ball.z + ball.vz * 0.2;
        speed = 7.8;
      }
      const dx = x - p.x,
        dz = z - p.z,
        n = Math.hypot(dx, dz),
        scale = Math.min(speed / Math.max(n, 0.01), 5);
      const response=1-Math.exp(-dt*(p===m.selected?17:11));
      p.vx += (dx * scale - p.vx)*response;
      p.vz += (dz * scale - p.vz)*response;
      p.x = limit(p.x + p.vx * dt, 52.4);
      p.z = limit(p.z + p.vz * dt, 33.9);
      if (p.strike <= 0 && n > 0.13 && !(p.spread > 0 && !own && r < 1.8)) p.yaw = Math.atan2(dx, dz);
      p.run += Math.hypot(p.vx, p.vz) * dt * 2.6;
      if (near && own && !att && r < 1.4 && nextChallenge <= 0 && immune <= 0) {
        tackle(p);
        nextChallenge = 0.95;
        if (m.restart) return;
      }
    }
    for (let i = 0; i < players.length; i++)
      for (let j = 0; j < i; j++) {
        const a = players[i],
          b = players[j];
        if (a.red || b.red || Math.abs(a.x - b.x) > 1) continue;
        const r = dist(a, b);
        if (r >= 0.93 || !r) continue;
        const s = ((0.93 - r) / r) * 0.5,
          dx = (a.x - b.x) * s,
          dz = (a.z - b.z) * s;
        a.x += dx;
        b.x -= dx;
        a.z += dz;
        b.z -= dz;
      }
    const q = m.owner;
    if (q) {
      const dive = q.dive>0 ? Math.sin(Math.PI*q.dive/.64) : 0;
      const lead = 0.65 + Math.sin(q.run) * 0.105;
      Object.assign(ball, {
        x: q.x + Math.sin(q.yaw) * lead,
        z: q.z + Math.cos(q.yaw) * lead + (q.diveDir||0)*dive*1.18,
        vx: 0,
        vz: 0,
        vy: 0,
        h: dive*.52,
      });
      boundary();
    } else {
      flight += dt;
      const oldX = ball.x,
        oldZ = ball.z,
        oldH = ball.h;
      if(ball.spin){
        ball.vz+=ball.spin*dt;
        ball.spin*=Math.exp(-dt*(ball.h>.03?.54:7));
        if(Math.abs(ball.spin)<.1)ball.spin=0;
      }
      ball.x += ball.vx * dt;
      ball.z += ball.vz * dt;
      ball.h += ball.vy * dt;
      ball.vy -= 9.81 * dt;
      // 在球穿过球门线的子帧求交点，避免蓄满力后跨过细门柱。
      if (Math.abs(oldX) < 52.5 && Math.abs(ball.x) >= 52.5) {
        const sign = Math.sign(ball.x),
          alpha = (sign * 52.5 - oldX) / (ball.x - oldX);
        const zHit = Math.abs(oldZ + (ball.z - oldZ) * alpha),
          hHit = 0.11 + oldH + (ball.h - oldH) * alpha;
        const bar = Math.abs(hHit - 2.44) <= 0.166 && zHit < 3.79;
        if (bar || (Math.abs(zHit - 3.66) <= 0.166 && hHit < 2.6)) {
          ball.x = 52.29 * sign;
          ball.vx *= -0.56;ball.spin=0;
          if (bar) ball.vy = -Math.abs(ball.vy) - 1;
          else ball.vz += Math.sign(ball.z) * (zHit < 3.66 ? -3 : 3);
          say(bar ? '击中横梁' : '击中门柱');
        }
      }
      if (ball.h < 0) {
        ball.h = 0;
        ball.vy = Math.abs(ball.vy) * 0.32;
      }
      const drag = Math.exp(-dt * (ball.h > 0.04 ? 0.13 : 0.61));
      ball.vx *= drag;
      ball.vz *= drag;
      if (boundary()) return;
      const receiver = nearest(
        players.filter(
          (p) =>
            !p.red &&
            !(p === last && flight < 0.32) &&
            dist(p, ball) <
              (p.keeper && p.x * side(p.team) < -36 && Math.abs(p.z) < 20.16 && p.team !== last.team
                ? 1.67
                : 1.02) &&
            ball.h <
              (p.keeper && p.x * side(p.team) < -36 && Math.abs(p.z) < 20.16 && p.team !== last.team
                ? 2.03
                : 1.33+(p.jump>0?.44*Math.sin(Math.PI*Math.min(1,p.jump/.47)):0)),
        ),
        ball,
      );
      if (receiver) {
        // 冲刺逼抢时张开的上臂才扩大防守范围；贴身手臂不判罚。
        if (receiver.spread > 0 && last.team !== receiver.team && !receiver.keeper) {
          const dx = ball.x - receiver.x,
            dz = ball.z - receiver.z;
          const lateral = Math.abs(dx * Math.cos(receiver.yaw) - dz * Math.sin(receiver.yaw));
          const forward = Math.abs(dx * Math.sin(receiver.yaw) + dz * Math.cos(receiver.yaw));
          const d = side(last.team);
          if (lateral > 0.4 && lateral < 0.83 && forward < 0.36 && Math.abs(ball.h + 0.11 - 1.22) < 0.206) {
            const pen = ball.x * d >= 36 && Math.abs(ball.z) <= 20.16;
            place(pen ? '点球' : '任意球', last.team, pen ? 41.5 * d : ball.x, pen ? 0 : ball.z, '手球 · ');
            return;
          }
        }
        if (receiver.spread > 0 && ball.h > 0.82 && dist(receiver, ball) > 0.405) return;
        if (offside.includes(receiver)) {
          place('间接任意球', 1 - receiver.team, receiver.x, receiver.z, '越位 · ');
          return;
        }
        if (receiver === last && origin) {
          place('间接任意球', 1 - receiver.team, receiver.x, receiver.z, '二次触球 · ');
          return;
        }
        if (
          receiver.keeper &&
          last.team !== receiver.team &&
          receiver.x * side(receiver.team) < -36 &&
          Math.abs(receiver.z) < 20.16
        ) {
          receiver.yaw = side(receiver.team)*Math.PI/2;
          receiver.diveDir = Math.sign(ball.z-receiver.z || ball.vz || 1);
          receiver.dive = 0.64;
          say('门将扑救');
        }
        const lost = !last.team && receiver.team;
        possess(receiver);
        if(receiver.dive>0)immune=.88;
        if (lost) switchPlayer();
      }
    }
  }
  place('开球', 0, 0, 0);
  return m;
}
