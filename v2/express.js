import { expressSkin, trainIcon } from './express_skin.js?v=1012';
import { expressView } from './express_view.js?v=1012';

// 与城市共用车门状态、站台、检票口、钱包和声音。独立画面只在车上和北站站内使用。
export function makeExpress(ctx, station, keys) {
  if (!station?.TRAIN?.PM || new URLSearchParams(location.search).has('noexpress')) return;
  const T = station.TRAIN,
    H = station.holes.find((h) => h.p === T.PM),
    gate = station.holes.indexOf(H) + 1;
  if (!H) return;
  const P = ctx.__P,
    Z = H.p.zc,
    Y = station.root.position.y,
    platform = H.p.top,
    stop = T.zt + T.psd * 3.12;
  const door = T.doors.filter((d) => d.sd === T.psd && d.x > 8).sort((a, b) => a.x - b.x)[0];
  if (!door) return;
  const cost = 10,
    seconds = 52,
    key = 'xm.rail.v1',
    seats = ['A', 'C', 'D', 'F'];
  const css = document.createElement('style');
  css.textContent = expressSkin;
  document.head.appendChild(css);
  const ui = document.createElement('div');
  ui.id = 'xmRail';
  document.body.appendChild(ui);
  const $ = (q) => ui.querySelector(q),
    sound = (k, vol) => ctx.fieldAudio?.shot(k, vol);
  let ticket = null,
    mode = 'local',
    sheet = '',
    choice = 'F',
    status = '',
    hint = '',
    main = '',
    gfx = null,
    view = 0,
    t = 0,
    fast = false,
    drag = null,
    northTime = 0,
    approach = 0,
    alighted = false;
  const look = { x: 0, y: 0 },
    resetLook = () => {
      look.x = look.y = 0;
    };
  try {
    const r = JSON.parse(localStorage.getItem(key));
    if (seats.includes(r?.seat) && typeof r.back === 'boolean' && [0, cost].includes(r.paid)) {
      ticket = r;
      choice = r.seat;
      // 刷新时只恢复未使用的票或进行中的车程，避免二次购票。
      if (r.started) {
        mode = 'train';
        t = 0;
      } else if (r.back) mode = 'north';
    }
  } catch {}
  const save = () => {
    try {
      if (ticket) localStorage.setItem(key, JSON.stringify(ticket));
      else localStorage.removeItem(key);
    } catch {}
  };
  const city = () => mode === 'local',
    modal = () => !city() || !!sheet;
  const dir = () => (city() ? false : mode === 'north' ? true : !!ticket?.back);
  function place(x, z, h, dx, dz) {
    const [wx, wz] = station.L2W(x, z),
      [ax, az] = station.L2W(dx, dz);
    Object.assign(P, {
      x: wx,
      y: Y + h,
      z: wz,
      yaw: Math.atan2(ax - wx, az - wz),
      pitch: 0,
      vy: 0,
      jT: 0,
      air: false,
    });
  }
  const goGate = () => place(-15.7, Z - 1.35, 10, -8, Z - 1.35);
  const goPlatform = () => place(door.x - 0.55, stop + T.psd * 1.76, platform, door.x, T.zt);
  function northStation() {
    return ctx.metro?.stations?.find((st) => st.name === '厦门北站');
  }
  function fromMetro() {
    const st = northStation();
    if (!st || !city() || sheet || ctx.metroRide?.R?.aboard || Math.abs(P.y - st.HC) > 1.7) return;
    const [u, v] = st.W2L(P.x, P.z);
    if (Math.abs(u) < 26.47 || Math.abs(u) > 45 || Math.abs(v) > 18) return;
    if (ticket) {
      ctx.toast('持有厦门站车票', '可在厦门站检票，或打开客票退票。');
      open('pass');
      return;
    }
    mode = 'north';
    northTime = approach = 0;
    resetLook();
    render();
  }
  function toMetro() {
    const st = northStation();
    if (!st) {
      ctx.toast?.('地铁站载入中', '请稍候再试');
      return;
    }
    if (ticket) {
      open('pass');
      return;
    }
    const [x, z] = st.L2W(28.1, 0),
      [a, b] = st.L2W(21, 0);
    Object.assign(P, { x, y: st.HC, z, yaw: Math.atan2(a - x, b - z), pitch: 0, vy: 0, jT: 0, air: false });
    mode = 'local';
    sheet = '';
    release();
    render();
  }
  function release() {
    gfx?.dispose();
    gfx = null;
    T.expressHold = false;
    resetLook();
  }
  function enterTrain() {
    mode = 'train';
    sheet = '';
    fast = false;
    t = view = approach = 0;
    resetLook();
    ticket.started = true;
    T.expressHold = false;
    save();
    sound('door', 0.46);
    render();
  }
  function arrive() {
    if (mode !== 'train' || t < 1) return;
    const back = ticket.back;
    ticket = null;
    save();
    resetLook();
    if (back) {
      mode = 'local';
      T.t = 32;
      goPlatform();
      release();
      alighted = true;
    } else {
      mode = 'north';
      northTime = approach = 0;
    }
    render();
  }
  function open(k) {
    sheet = k;
    status = '';
    choice = ticket?.seat || 'F';
    render();
  }
  function close() {
    sheet = '';
    status = '';
    render();
  }
  const button = (action, title, cls = '') => `<button class="${cls}" data-rail="${action}">${title}</button>`;
  const f = (label) => '<kbd>F</kbd>' + label;
  function card() {
    const back = ticket?.back ?? dir(),
      start = back ? '厦门北站' : '厦门站',
      end = back ? '厦门站' : '厦门北站',
      sale = sheet === 'sale';
    const body = sale
      ? `<div class="row"><b>二等座 · 05 车 06 排</b><span class="hint">自选座位</span></div>
 <div class="seats">${seats.map((q) => `<button aria-pressed="${choice === q}" data-seat="${q}">${q}<small>${'AF'.includes(q) ? '靠窗' : '过道'}</small></button>`).join('')}</div>
 <div class="hint">游戏专列 · 约 52 秒，可快进 · 票价与时长为游戏设定</div>
 <div role="alert" class="err">${status}</div>`
      : `<div class="row"><b>电子客票 · ${ticket.checked ? '已检票' : '待检票'}</b><span>二等座</span></div>
 <div class="trip row"><b>05 车　06${choice}</b><b>${back ? '北站返程口' : gate + ' 号检票口'}</b></div>
 ${back ? '在站厅检票，沿连廊前往返程列车。' : ticket.checked ? '沿检票口后面的楼梯下至站台，找到 05 车。' : '从两侧扶梯上二楼，到 ' + gate + ' 号检票口按 F 检票。'}`;
    const footer = sale
      ? `<div><strong>¥${cost}</strong><div class="hint">余额 ${ctx.wallet?.infinite ? '∞' : '¥' + (ctx.wallet?.money ?? 0)}</div></div>${button('pay', '确认购票', 'action')}`
      : button('refund', ticket.paid ? '退票 ¥' + ticket.paid : '退票') +
        button('close', back ? '返回站厅' : '继续步行', 'teal');
    return `<div class="railShade"><div class="railCard" role="dialog" aria-modal="true" aria-label="高铁客票">
 <div class="cap"><strong>鹭岛号　·　${sale ? '高铁购票' : '我的车票'}</strong><button class="x" data-rail="close" aria-label="关闭">×</button></div>
 <div class="railRoute"><strong>${start}<small>${back ? 'XIAMEN NORTH' : 'XIAMEN'}</small></strong>${trainIcon}<strong>${end}<small>${back ? 'XIAMEN' : 'XIAMEN NORTH'}</small></strong></div>
 <div class="railPad">${body}</div><div class="railFoot row">${footer}</div>
 </div></div>`;
  }
  function interaction() {
    if (
      ctx.getMode?.() !== 'walk' ||
      ctx.cutscene ||
      ctx.phoneUI?.open ||
      ctx.ticketUI?.isOpen ||
      ctx.metroRide?.R?.aboard ||
      ctx.guide?.open === true
    )
      return null;
    if (Math.abs(P.x - station.root.position.x) > 173 || Math.abs(P.z - station.root.position.z) > 173) {
      alighted = false;
      return null;
    }
    const [x, z] = station.W2L(P.x, P.z),
      h = P.y - Y;
    if (Math.abs(z) > 94) alighted = false;
    if (Math.abs(x) > 65 || Math.abs(z) > 133 || h < -1.35 || h > 16) return null;
    const upper = h > 8.25 && Math.abs(z) < 64,
      inside = Math.abs(z) < 94,
      nearGate = upper && Math.abs(z - Z) < 3.06 && Math.abs(x + 11.2) < 5.1,
      below = Math.abs(h - platform) < 1.46 && Math.abs(z - Z) < 11.4;
    if (!ticket) {
      if (alighted && inside)
        return ['exit', '出站 · 南广场', upper ? '走两侧扶梯下楼，沿南门出站' : '厦门站 · 可沿站台扶梯上二楼'];
      if (Math.abs(z) > 94 && Math.abs(x) > 36) return null;
      if (!inside || upper || Math.abs(z) > 63 || below) return ['sale', '购买高铁票 · 厦门北站', ''];
      return null;
    }
    if (!ticket.checked) {
      if (nearGate) return ['check', '检票 · 05 车 06' + choice, ''];
      return [
        'guide',
        '前往 ' + gate + ' 号检票口',
        upper ? '同层候车 · 距闸机 ' + Math.round(Math.hypot(x + 11.2, z - Z)) + ' 米' : '可自行搭扶梯至二楼',
      ];
    }
    if (!below || x < 7) return ['down', '前往 ' + gate + ' 站台', '也可沿检票口楼梯下行'];
    const dist = Math.hypot(x - door.x, z - stop);
    const near = Math.abs(door.x - x) < 2.26 && Math.abs(z - stop) < 2.45;
    if (!near) return ['door', '去 05 车门口', '距车门 ' + Math.round(dist) + ' 米'];
    if (T.ph !== 2 || T.op < 0.96) return ['', '', '候车中 · 停稳开门后上车'];
    return ['board', '上车 · 05 车 06' + choice, ''];
  }
  function localBar() {
    const action = interaction();
    T.expressHold = !!(ticket?.checked && action);
    if (!action && !hint && !ui.firstChild) return;
    const next = action ? action.join('|') + '-' + !!ticket : '';
    if (hint === next && (action || !ui.firstChild)) return;
    hint = next;
    main = action?.[0] || '';
    if (!action) {
      ui.innerHTML = '';
      return;
    }
    const [key, label, note] = action;
    ui.innerHTML = `<div class="railBar local">${note ? `<span class="info wait">${note}</span>` : ''}${key ? button(key, f(label), 'action') : ''}${ticket ? button('pass', '客票') : ''}</div>`;
  }
  function render() {
    hint = main = '';
    drag = null;
    document.body.classList.toggle('xmRailView', !city());
    if (modal()) {
      document.exitPointerLock?.();
      for (let k of Object.keys(keys)) keys[k] = false;
    }
    if (!city() && !gfx) gfx = expressView(ctx);
    if (sheet) {
      ui.innerHTML = card();
      return;
    }
    if (city()) {
      localBar();
      return;
    }
    const pan = '<div class="pan"></div>';
    if (mode === 'north') {
      main = ticket ? 'northGate' : 'sale';
      ui.innerHTML =
        pan +
        `<div class="info journey"><div class="row"><strong>厦门北站</strong><b>${ticket ? '05 车 06' + choice : '到达 · 换乘层'}</b></div><small>${ticket ? '鹭岛号返程　·　检票后沿连廊上车' : '站内换乘　·　地铁 1 号线或高铁返程'}</small></div>
 <div class="railBar">${ticket ? button('pass', '客票') : button('metro', '换乘地铁 1 号线', 'teal')}${button(main, f(ticket ? '检票上车' : '购票回厦门站'), 'action')}</div>`;
      return;
    }
    main = t >= 1 ? 'arrive' : 'look';
    const back = ticket.back;
    ui.innerHTML =
      pan +
      `<div class="info journey">
 <div class="row"><strong>${back ? '厦门北站　→　厦门站' : '厦门站　→　厦门北站'}</strong><b>05 车　06${choice}</b></div>
 <div class="progress"><i></i></div><div class="row"><small data-scene></small><small data-left></small></div></div>
 <div class="railBar">${
   t >= 1
     ? button('arrive', f(back ? '下车 · 厦门站' : '下车 · 厦门北站'), 'action')
     : button('look', ['看窗外', '看车厢', '回座位'][view], 'dark') +
       button('rate', fast ? '恢复原速' : '快进 ×4', 'teal') +
       button('skip', '直接到站') +
       button('sound', document.getElementById('snd')?.classList.contains('on') ? '静音' : '开声音', 'dark')
 }</div>`;
    tripHud();
  }
  function tripHud() {
    let s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    const title =
      t >= 1
        ? '已停稳，请带好随身物品'
        : t < 0.11
          ? '列车出发'
          : t > 0.88
            ? '即将到站'
            : s < 0.334
              ? ticket.back
                ? '集美街景'
                : '岛内街景'
              : s < 0.666
                ? '跨海段 · 厦门海堤'
                : ticket.back
                  ? '岛内街景'
                  : '集美街景';
    $('.progress i').style.transform = 'scaleX(' + s + ')';
    $('[data-scene]').textContent = title;
    $('[data-left]').textContent =
      t >= 1 ? '已到站' : Math.ceil(((1 - t) * seconds) / (fast ? 4 : 1)) + ' 秒 · 拖动环视';
  }
  function act(k) {
    if (!k) return;
    if (sheet) {
      if (k === 'close') return close();
      if (k === 'pay' && sheet === 'sale' && !ticket) {
        const w = ctx.wallet,
          infinite = w?.infinite;
        if (!w?.spend(cost, '高铁 · 鹭岛号')) {
          status = '余额不足，请先补足车费。';
          render();
          return;
        }
        ticket = { back: dir(), seat: choice, paid: infinite ? 0 : cost, checked: false, started: false };
        save();
        sound('bell', 0.28);
        open('pass');
        return;
      }
      if (k === 'refund' && sheet === 'pass' && ticket && !ticket.started) {
        if (ticket.paid) ctx.wallet.add(ticket.paid);
        ticket = null;
        save();
        T.expressHold = false;
        close();
      }
      return;
    }
    if (mode === 'train') {
      if (k === 'arrive') return arrive();
      if (k === 'look') {
        view = (view + 1) % 3;
        resetLook();
      }
      if (k === 'rate') fast = !fast;
      if (k === 'skip') {
        t = 1;
        sound('bell', 0.26);
      }
      if (k === 'sound') document.getElementById('snd')?.click();
      render();
      return;
    }
    if (approach > 0) return;
    if (k === 'pass' && ticket) return open('pass');
    if (city() && interaction()?.[0] !== k) return;
    if (k === 'sale' && !ticket) return open('sale');
    if (mode === 'north') {
      if (k === 'metro') return toMetro();
      if (k === 'northGate' && ticket?.back) {
        sound('bell', 0.28);
        ticket.checked = true;
        approach = 0.001;
        resetLook();
        ui.innerHTML = '<div class="info journey">检票通过　·　正在登车</div>';
        main = '';
      }
      return;
    }
    if (k === 'exit' && alighted) {
      alighted = false;
      place(0, 113, 0.06, 0, 155);
      render();
      return;
    }
    if (!ticket || ticket.back) return;
    switch (k) {
      case 'guide':
        goGate();
        break;
      case 'check':
        ticket.checked = true;
        save();
        T.expressHold = true;
        sound('bell', 0.28);
        break;
      case 'down':
        place(10.9, Z - 0.91, platform, door.x, stop);
        break;
      case 'door':
        goPlatform();
        break;
      case 'board':
        enterTrain();
        return;
    }
    render();
  }
  ui.addEventListener('click', (e) => {
    const seat = e.target.closest('[data-seat]')?.dataset.seat;
    if (seats.includes(seat) && sheet === 'sale') {
      choice = seat;
      ui.querySelectorAll('[data-seat]').forEach((q) =>
        q.setAttribute('aria-pressed', q.dataset.seat === choice),
      );
      return;
    }
    if (e.target.classList.contains('railShade')) return close();
    act(e.target.closest('[data-rail]')?.dataset.rail);
  });
  ui.addEventListener('pointerdown', (e) => {
    if (!e.target.classList.contains('pan')) return;
    drag = [e.clientX, e.clientY, look.x, look.y];
    e.target.setPointerCapture(e.pointerId);
  });
  ui.addEventListener('pointermove', (e) => {
    if (!drag) return;
    look.x = drag[2] + (drag[0] - e.clientX) * 0.005;
    look.y = Math.max(-0.87, Math.min(0.79, drag[3] + (e.clientY - drag[1]) * 0.004));
  });
  for (let ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    ui.addEventListener(ev, () => (drag = null));
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.code === 'Tab') return;
      if (!modal() && (!main || e.code !== 'KeyF' || !interaction() || e.target.closest?.('input,textarea')))
        return;
      if (e.target.closest?.('#xmRail button') && ['Enter', 'Space'].includes(e.code)) {
        e.stopImmediatePropagation();
        return;
      }
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.repeat) return;
      if (sheet) {
        if (e.code === 'Escape') close();
        else if (e.code === 'Enter') act(sheet === 'sale' ? 'pay' : 'close');
        else if (e.code === 'KeyF' && sheet === 'pass') close();
        else if (sheet === 'sale' && /^Digit[1-4]$/.test(e.code))
          $('[data-seat="' + seats[+e.code.slice(-1) - 1] + '"]')?.click();
        return;
      }
      if (e.code === 'KeyF') act(main);
      else if (mode === 'train' && e.code === 'KeyV') act('look');
      else if (mode === 'train' && e.code === 'Space') act('rate');
      else if (mode === 'train' && e.code === 'Escape') act(t >= 1 ? 'arrive' : 'skip');
      else if (mode === 'north' && e.code === 'Escape') act(ticket ? 'pass' : 'metro');
    },
    true,
  );
  ctx.onFrame.push((dt) => {
    if (sheet || document.hidden) return;
    if (mode === 'local') {
      localBar();
      return;
    }
    if (mode === 'north') {
      northTime = Math.min(1, northTime + dt * 0.9);
      if (approach > 0) {
        approach += dt * 0.83;
        if (approach >= 1) enterTrain();
      }
      return;
    }
    if (t >= 1) return;
    t = Math.min(1, t + (dt * (fast ? 4 : 1)) / seconds);
    if (t === 1) {
      sound('bell', 0.26);
      render();
    } else tripHud();
  });
  ctx.express = {
    fromMetro,
    modal,
    draw() {
      if (city() || !gfx) return false;
      gfx.render(mode, mode === 'north' ? northTime : t, choice, view, ticket?.back, look, approach);
      return true;
    },
    state: () => ({
      active: !city(),
      moving: mode === 'train' && t < 1,
      mode,
      sheet,
      main,
      t,
      view,
      ticket: ticket && { ...ticket },
      gate,
    }),
  };
  render();
}
