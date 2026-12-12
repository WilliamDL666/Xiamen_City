// 城市声场。单个音频上下文，各场景按需加载实录。来源见 assets/media/field/来源.md。
export function makeVehicleAudio(ctx, drive) {
  return (ctx.vehicleAudio ||= {
    state: () => ({ ...ctx.fieldAudio?.state(), type: 'recording', speed: drive.S.v }),
  });
}
export function installFieldAudio(ctx) {
  const button = document.getElementById('snd'),
    clips = new Map(),
    loops = new Map(),
    last = new Map();
  let ac,
    master,
    analyser,
    on = true,
    age = 1,
    request = 0,
    pace = 0,
    x,
    z,
    rotor = 0,
    step = 0,
    scene = 'street';
  const KEY = 'xm.citySound';
  try {
    on = localStorage.getItem(KEY) !== '0';
  } catch {}
  const live = () => on && !document.hidden;
  function display() {
    button.classList.toggle('on', on);
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? '城市实录已开启 · 点击静音' : '点击开启街道、脚步和交通实录';
    document.documentElement.dataset.citySound = on ? 'on' : 'off';
  }
  display();
  function buffer(name) {
    if (!clips.has(name))
      clips.set(
        name,
        fetch('../assets/media/field/' + name + '.ogg')
          .then((r) => {
            if (!r.ok) throw Error(name);
            return r.arrayBuffer();
          })
          .then((b) => ac.decodeAudioData(b))
          .catch((e) => {
            console.warn('实录未加载', name, e);
            clips.delete(name);
            return null;
          }),
      );
    return clips.get(name);
  }
  function unlock() {
    if (!live()) return;
    if (!ac) {
      if (!(window.AudioContext || window.webkitAudioContext)) return;
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      master.connect(analyser).connect(ac.destination);
      for (const name of ['click', 'step1', 'step2']) buffer(name);
    }
    if (ac.state === 'suspended' || ac.state === 'interrupted') ac.resume().catch(() => {});
    if (master.gain.value === 0) master.gain.value = 0.84;
    if (!loops.size) mix();
  }
  const hush = () => {
    if (!ac) return;
    master.gain.value = 0;
    ac.suspend().catch(() => {});
  };
  function sync() {
    display();
    if (live()) unlock();
    else hush();
    window.dispatchEvent(new Event('xm-audiochange'));
  }
  function shot(name, level = 0.5, rate = 1) {
    if (!ac || !live() || level <= 0.001) return;
    const now = performance.now();
    if (now - (last.get(name) ?? -Infinity) < (name === 'bell' ? 1400 : 65)) return;
    last.set(name, now);
    buffer(name).then((b) => {
      if (!b || !live() || performance.now() - now > 550) return;
      const src = ac.createBufferSource(),
        gain = ac.createGain();
      src.buffer = b;
      src.playbackRate.value = rate;
      gain.gain.value = level;
      src.connect(gain).connect(master);
      src.start();
    });
  }
  function room(name, level, rate = 1) {
    if (level < 0.003) return;
    let l = loops.get(name);
    if (!l) {
      l = {};
      loops.set(name, l);
      buffer(name).then((b) => {
        if (loops.get(name) !== l) return;
        if (!b) {
          loops.delete(name);
          return;
        }
        l.src = ac.createBufferSource();
        l.g = ac.createGain();
        l.src.buffer = b;
        l.src.loop = true;
        l.src.playbackRate.value = l.rate;
        l.g.gain.value = 0;
        l.g.gain.setTargetAtTime(l.level, ac.currentTime, 0.22);
        l.src.connect(l.g).connect(master);
        l.src.start(0, Math.random() * b.duration * 0.25);
      });
    }
    l.request = request;
    l.rate = rate;
    l.level = level;
    if (l.src) {
      l.g.gain.setTargetAtTime(level, ac.currentTime, 0.19);
      l.src.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.16);
    }
  }
  function mix() {
    if (!live() || !ac) return;
    request++;
    const mode = ctx.getMode?.(),
      P = mode === 'drive' ? ctx.drive?.S : mode === 'walk' ? ctx.__P : ctx.camera.position,
      ride = ctx.metroRide,
      area = ctx.indoor?.state()?.on,
      st = ctx.railStation,
      express = ctx.express?.state?.(),
      bus = ctx.cityBus?.riding,
      local = P && st ? st.W2L(P.x, P.z) : [Infinity, Infinity],
      inStation = Math.abs(local[0]) < 62 && Math.abs(local[1]) < 96;
    if (express?.active) {
      scene = express.moving ? 'express' : 'market';
      room('market', express.moving ? 0.055 : 0.26);
      room('express', express.moving ? 0.55 : 0.045);
    } else if (ride?.R.aboard) {
      scene = 'rail';
      const speed = Math.min(1, Math.abs(ride.ride.v || 0) / 15);
      room('rail', 0.1 + 0.42 * speed, 0.86 + 0.15 * speed);
      room('market', 0.1 - speed * 0.07);
    } else if (bus) {
      scene = 'bus';
      room('bus', 0.46);
      room('street', 0.11);
    } else if (mode === 'drive') {
      scene = 'motor';
      const speed = Math.min(1, Math.abs(P.v || 0) / 29);
      if (ctx.drive.vehicle === 'car' && ctx.drive.S.on) room('motor', 0.23 + 0.26 * speed, 0.9 + 0.43 * speed);
      room('street', 0.14 + 0.14 * speed);
    } else if (inStation || area === 'mall' || area === 'metro') {
      scene = 'market';
      room('market', area === 'mall' ? 0.31 : 0.23);
      if (inStation) room('express', st.SND.rumble * 0.52);
      if (area === 'metro' && ride?.state().drawn) room('rail', 0.135);
    } else if (area) {
      scene = 'indoor';
      room('street', 0.038);
    } else {
      const u = P?.x || 0,
        v = P?.z || 0,
        edge = ctx.ground;
      const sea =
        !!edge &&
        [
          [-36, 0],
          [36, 0],
          [0, 36],
          [0, -36],
          [0, 0],
        ].some(([a, b]) => edge(u + a, v + b) < 0.35);
      const plaza = Math.abs(v + 1470 + 0.15 * (u + 1750)) < 42 && u < -970 && u > -2010;
      const nearPark = Math.hypot(u - 1422, v + 5496) < 165 || Math.hypot(u + 982, v + 1983) < 270;
      scene = plaza ? 'market' : sea ? 'surf' : nearPark ? 'park' : 'street';
      room('street', sea || plaza || nearPark ? 0.1 : mode === 'walk' ? 0.31 : 0.14);
      if (sea) room('surf', 0.32);
      if (plaza) room('market', 0.33);
      if (document.documentElement.dataset.tod !== 'night' && !(ctx.fieldRain > 0.4))
        room('park', nearPark ? 0.31 : 0.065);
    }
    room('rotor', rotor);
    rotor = 0;
    if (!express?.active && area !== 'metro' && !ride?.R.aboard)
      room('rain', (ctx.fieldRain || 0) * (area || inStation ? 0.08 : 0.31));
    for (const [k, l] of loops)
      if (l.request !== request) {
        loops.delete(k);
        if (l.src) {
          l.g.gain.setTargetAtTime(0, ac.currentTime, 0.125);
          l.src.stop(ac.currentTime + 0.72);
        }
      }
  }
  function tick(dt) {
    if (!live() || !ac || ac.state !== 'running') return;
    const p = ctx.__P;
    if ((age += dt) > 0.16) {
      age = 0;
      mix();
    }
    if (!p) return;
    const d = Math.hypot(p.x - x, p.z - z);
    x = p.x;
    z = p.z;
    if (
      ctx.getMode?.() !== 'walk' ||
      p.air ||
      ctx.cityBus?.riding ||
      ctx.metroRide?.R.aboard ||
      ctx.express?.state?.().moving ||
      d > 2.4 ||
      !Number.isFinite(d)
    ) {
      pace = 0;
      return;
    }
    if (d > 0.004 && (pace += d) > 0.82) {
      pace %= 0.82;
      step++;
      const hard = scene === 'market' || scene === 'indoor';
      shot(hard ? 'tile' : step % 2 ? 'step1' : 'step2', hard ? 0.39 : 0.45, 0.96 + Math.random() * 0.09);
    }
  }
  button.addEventListener('click', () => {
    on = !on;
    try {
      localStorage.setItem(KEY, on ? '1' : '0');
    } catch {}
    sync();
    if (on) shot('click', 0.47);
  });
  addEventListener('keydown', unlock, true);
  addEventListener(
    'pointerdown',
    (e) => {
      if (e.target.closest?.('#snd')) return;
      unlock();
      if (e.target.closest?.('button')) shot('click', 0.26);
    },
    true,
  );
  document.addEventListener('visibilitychange', () => {
    if (!live()) hush();
    else if (ac) unlock();
  });
  addEventListener('pagehide', hush);
  addEventListener('pageshow', () => {
    if (ac) unlock();
  });
  (ctx.onFrame ||= []).push(tick);
  ctx.fieldAudio = {
    shot,
    rotor: (n) => (rotor = Math.max(n, rotor)),
    state: () => {
      const a = new Float32Array(256);
      analyser?.getFloatTimeDomainData(a);
      return {
        enabled: on,
        context: ac?.state,
        scene,
        loops: [...loops.keys()],
        peak: Math.max(...a.map(Math.abs)),
        gain: master?.gain.value,
        clips: clips.size,
      };
    },
  };
  if (navigator.userActivation?.hasBeenActive) unlock();
  return ctx.fieldAudio;
}
