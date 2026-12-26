import {iconURL} from './ui_icons.js?v=1012';
import {soundPanel,audioDesk,groupFor} from './sound_desk.js?v=1012';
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
    buses,master,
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
    const speaker=button.querySelector('img');
    if(speaker)speaker.src=iconURL(on?'sound':'mute');
    button.setAttribute('aria-pressed', String(on));
    button.title = on ? '城市实录已开启 · 点击静音' : '点击开启街道、脚步和交通实录';
    button.title+=' · 右键分项调音';
    document.documentElement.dataset.citySound = on ? 'on' : 'off';
  }
  display();soundPanel(button);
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
      master = ac.createGain();master.gain.value=0;
      analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      buses=audioDesk(ac,master,analyser);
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
      src.connect(gain).connect(buses[groupFor(name)]);
      src.start();
    });
  }
  function room(name, level, rate = 1, pan = 0, hz = 18200) {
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
        let output=l.src.connect(l.g);
        // 环境实录原片为单声道，转头时使用相机的水平右向量计算左右声像。
        if (groupFor(name)==='env') {
          l.eq=ac.createBiquadFilter();
          l.eq.type='lowpass';l.eq.Q.value=-3;l.eq.frequency.value=l.hz;
          output=output.connect(l.eq);
          if (ac.createStereoPanner) {
            l.pan=ac.createStereoPanner();l.pan.pan.value=l.balance;
            output=output.connect(l.pan);
          }
        }
        output.connect(buses[groupFor(name)]);
        l.src.start(0, Math.random() * b.duration * 0.25);
      });
    }
    l.request = request;
    l.rate = rate;
    l.level = level;
    l.balance=pan;l.hz=hz;
    if (l.src) {
      l.g.gain.setTargetAtTime(level, ac.currentTime, 0.19);
      l.src.playbackRate.setTargetAtTime(rate, ac.currentTime, 0.16);
      l.pan?.pan.setTargetAtTime(pan,ac.currentTime,.21);
      l.eq?.frequency.setTargetAtTime(hz,ac.currentTime,.28);
    }
  }
  const parkZones=[[1422,-5496,165,165],[-982,-1983,270,270],[-380,-3630,276,165],[220,-4000,276,375],[940,-865,1060,670],[3620,-810,1550,1040],[300,395,654,480],[296,-1910,265,188],[-1670,-3680,325,460],[3410,-5030,164,156]];
  // 只在实际移动后重采样岸线。方向用世界坐标保存，转身不重复查地形。
  const shore={x:Infinity,z:Infinity,dx:0,dz:0,level:0};
  function coast(x,z){
    const edge=ctx.ground;
    if(!edge || Math.hypot(x-shore.x,z-shore.z)<2)return shore;
    let vx=0,vz=0,n=0,peak=0;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
      const k=edge(x+dx*15,z+dz*15)<.35?1:edge(x+dx*38,z+dz*38)<.35?.59:
        edge(x+dx*70,z+dz*70)<.35?.18:0;
      vx+=dx*k;vz+=dz*k;n+=k;peak=Math.max(peak,k);
    }
    const atSea=edge(x,z)<.35;
    Object.assign(shore,{x,z,dx:vx,dz:vz,level:atSea?1:Math.min(1,peak*.58+n*.12)});
    return shore;
  }
  function balance(dx,dz) {
    const m=ctx.camera?.matrixWorld?.elements;
    return m?.length ? .59*(dx*m[0]+dz*m[2])/Math.max(1,Math.hypot(dx,dz)) : 0;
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
    const boat=ctx.lagoonTrip?.state?.(),camp=ctx.learning?.inside?.();
    const liner=mode==='walk' && ctx.cruiseRide?.R?.onboard && P?.y>=10 ? ctx.cruiseRide.R : null;
    const deck=liner && ctx.cruiseShip?.W2S?.(P.x,P.z);
    const onShip=deck && Math.abs(deck[0])<140 && Math.abs(deck[1])<20;
    const cabin=onShip && deck[0]>=-25 && deck[0]<56 && Math.abs(deck[1])<12.9 && P.y<37;
    const night=document.documentElement.dataset.tod==='night';
    const rain=ctx.fieldRain||0;
    if (onShip) {
      const active=!!liner.seat, lounge=cabin && (P.y<19 || P.y>=25&&P.y<31);
      const speed=Math.min(1,Math.abs(liner.v||0)/9);
      scene=cabin?'cabin':'deck';
      room('surf',cabin?.069:.255+.102*speed,.91+.08*speed,0,cabin?1350:18200);
      room('market',lounge?(active?.065:.16):cabin?.018:.052,.97);
    } else if (boat?.aboard) {
      scene=boat.wet?'cabin':'yacht';
      const f=Math.min(1,Math.abs(boat.speed)/11);
      room('surf',boat.wet?.056:.25+.11*f,.86+.08*f);
      if(boat.driving)room('motor',.093+.18*f,.72+.34*f);
    } else if(camp) {
      scene='indoor';room('market',camp==='meal'||camp==='lunch'?.19:.024);
    } else if (express?.active) {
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
      room('street', 0.038, 1, 0, 1080);
    } else {
      const u = P?.x || 0,
        v = P?.z || 0;
      const coastLine=coast(u,v),beach=ctx.islandBeach?.seat();
      const surf=beach?1:coastLine.level;
      const sea=surf>.3;
      const plaza = Math.hypot(u+2032,v+1931)<91 && !!ctx.market?.open('veg') || ctx.islandBeach?.get()==='bar'||Math.abs(v + 1470 + 0.15 * (u + 1750)) < 42 && u < -970 && u > -2010;
      let park=0,parkPan=0;
      for(const [x,z,w,d] of parkZones){
        const reach=Math.min(1,Math.max(0,(1.22-Math.hypot((u-x)/w,(v-z)/d))*2.9));
        if(reach>park){park=reach;parkPan=.53*balance(x-u,z-v);}
      }
      const nearPark=park>.6;
      const byPool=Math.hypot(u+451,v+3596);
      if(Math.hypot(u-6621,v+136)<95&&!sea)room('surf',.19);
      if(byPool<84)room('surf',Math.max(0,(84-byPool)/84)*.123,1.19);
      if(ctx.sharedBike?.active&&ctx.islandBeach?.rental.active())room('motor',.07+.08*Math.min(1,ctx.sharedBike.speed/10),1.04);
      scene = plaza ? 'market' : sea ? 'surf' : nearPark ? 'park' : 'street';
      const street=(mode==='walk'?.31:.14)*(1-.69*Math.max(surf,park,plaza?1:0));
      room('street',street*(night?.61:1),night?.93:1,-balance(coastLine.dx,coastLine.dz)*.4,night?5600:16200);
      if (surf) room('surf', .32*surf,.98,balance(coastLine.dx,coastLine.dz));
      if (plaza) room('market', night?.25:.33);
      if(!night)room('park',(.054+park*.256)*Math.max(0,1-rain*1.8),1,parkPan);
    }
    room('rotor', rotor);
    rotor = 0;
    if (!express?.active && area !== 'metro' && !ride?.R.aboard)
      room('rain', rain * (area || inStation || camp || boat?.wet || cabin ? .11 : .31),
        .9+rain*.14,0,area||cabin||camp||boat?.wet?1700:ctx.inCabin?3300:16900);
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
      p.air || ctx.sharedBike?.active || ctx.lagoonTrip?.active() || ctx.islandBeach?.seat() || ctx.cutscene ||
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
      const hard = scene === 'market' || scene === 'indoor' || scene === 'cabin';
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
    shot,live,context:()=>live()?ac:null,bus:k=>buses[k],
    rotor: (n) => (rotor = Math.max(n, rotor)),
    state: () => {
      const a = new Float32Array(256);
      analyser?.getFloatTimeDomainData(a);
      return {
        enabled: on,
        context: ac?.state,
        scene,
        loops: [...loops.keys()],
        mix: Object.fromEntries([...loops].map(([id,l])=>[id,{level:l.level,pan:l.balance,cutoff:l.hz}])),
        peak: Math.max(...a.map(Math.abs)),
        gain: master?.gain.value,
        clips: clips.size,
      };
    },
  };
  if (navigator.userActivation?.hasBeenActive) unlock();
  return ctx.fieldAudio;
}
