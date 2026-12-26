import { entranceById } from './entrances.js?v=1012';

// 只推荐有车、同方向且确实经过码头的班次。避免用直线最近的反方向站台。
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const metres = (d) => Math.round(d) + ' 米';
const entry = entranceById('ferry_xiamen');
const goal = { x: entry.stand[0], z: entry.stand[1], n: '厦门轮渡码头' };
export function pierBus(bus, start) {
  let best = null;
  for (const route of bus?.routes || []) {
    if (!bus.fleet.some((b) => b.route === route)) continue;
    for (let j = 1; j < route.stops.length; j++) {
      const end = route.stops[j];
      if (!end.entry || dist(end.entry, goal) > 300) continue;
      for (const from of route.stops.slice(0, j)) {
        if (!from.entry) continue;
        const walk = dist(start, from.entry),
          last = dist(end.entry, goal);
        if (walk > 900 || walk + last >= dist(start, goal)) continue;
        const score = walk + last + (end.s - from.s) * 0.13;
        if (!best || best.score > score) best = { from, end, route, score, walk, last };
      }
    }
  }
  return best;
}

// 既有地面车道靠候船楼的一侧。仅提示下车位置，不创建停车场或改动路网。
function dropOff(ctx) {
  let near = null,
    d = Infinity;
  for (const l of ctx.street?.ST?.lanes || []) {
    for (const [x, z] of l.p) {
      if (Math.abs(x - goal.x) > 180 || Math.abs(z - goal.z) > 180) continue;
      const m = dist({ x, z }, goal);
      if (m < d && Math.abs(ctx.ground(x, z) - ctx.ground(goal.x, goal.z)) < 4) {
        near = { x, z, n: '鹭江道 · 码头附近下车点' };
        d = m;
      }
    }
  }
  return near;
}

export function makePierRoute(ctx, api, refresh) {
  const dialog = document.createElement('dialog');
  dialog.id = 'pierChoice';
  const css = document.createElement('style');
  css.textContent = `
 #pierChoice{margin:auto;box-sizing:border-box;width:min(435px,94vw);max-height:85vh;padding:22px;background:#fff9ed;color:#482f27;border:1px solid #e4c29f;border-radius:24px;font:15px system-ui;box-shadow:0 16px 46px #381e1333}
 #pierChoice::backdrop{background:#16263168}
 #pierChoice strong{display:block;font-size:22px;margin:4px 0 16px}
 #pierChoice small{display:block;color:#755849;margin-top:4px;font-weight:500;line-height:1.55}
 #pierChoice button,[data-pier-open]{font:700 14px system-ui;cursor:pointer;border:1px solid #e8d8bd;border-radius:14px;background:white;color:#493224;padding:10px}
 #pierChoice button{width:100%;text-align:left;margin-top:8px}
 #pierChoice button:is(:hover,:focus-visible){background:#fff0d8;border-color:#ea8a3c;outline:2px solid #ea8a3c}
 #pierChoice button:last-child{text-align:center;background:#f4e7d6}
 [data-pier-open]{padding:6px 10px;background:#ffddad;color:#673019;border:0}
 #qtrack .lb [data-pier-open]{margin-left:auto;margin-right:17px;padding:2px 8px;font-size:12px}
 @media(max-height:690px){body.xdrive #hudR #qtrack .nx{font-size:11px;line-height:1.25}}
 #qtrack.mini [data-pier-open]{display:none}
 `;
  dialog.addEventListener('keydown', (e) => e.stopPropagation());
  document.head.appendChild(css);
  document.body.appendChild(dialog);
  let plan = null,
    boarded = false,
    drove = false,
    saved = false;
  const button = '<button type="button" data-pier-open>选路线</button>';
  function choose(kind, car, bus) {
    plan = { kind, car, bus };
    boarded = false;
    drove = false;
    dialog.close();
    if (kind === 'bus') ctx.cityBus.selected = bus.route.id;
    if (kind === 'car' && api.getMode() === 'walk' && !ctx.garage.busy()) ctx.garage.pressDrive();
    ctx.quests.setTrack('main');
  }
  function open() {
    if (dialog.open || ctx.quests.Q.main !== 0) return;
    if (ctx.phoneUI?.open) ctx.phoneUI.toggle(false);
    const mode = api.getMode(),
      start = mode === 'drive' ? api.drive.S : api.P;
    if (!start || mode === 'fly') {
      ctx.toast?.('进入步行模式后再选路线', '按 2 步行');
      return;
    }
    const car = dropOff(ctx),
      bus = pierBus(ctx.cityBus, start);
    dialog.innerHTML =
      '<small>第一章　·　鹭江道 15 号</small><strong>去轮渡码头</strong><small>距离按直线估算，选择后跟随指引。</small>';
    const option = (title, detail, kind) => {
      const b = document.createElement('button'),
        sub = document.createElement('small');
      b.textContent = title;
      sub.textContent = detail;
      b.appendChild(sub);
      dialog.appendChild(b);
      b.onclick = () => choose(kind, car, bus);
    };
    option('步行　·　' + metres(dist(start, goal)), '沿鹭江道前往候船楼入口', 'walk');
    if (bus)
      option(
        '公交　·　' + bus.route.ref + ' 路　¥2',
        '步行 ' +
          metres(bus.walk) +
          ' 至' +
          bus.from.name +
          ' → ' +
          bus.end.name +
          '下车，再走 ' +
          metres(bus.last),
        'bus',
      );
    if (car)
      option(
        '开车　·　' + metres(dist(start, car)),
        '鹭江道近码头处停稳下车，再步行 ' + metres(dist(car, goal)) + ' 至入口',
        'car',
      );
    const cancel = document.createElement('button');
    cancel.textContent = '返回';
    cancel.onclick = () => dialog.close();
    dialog.appendChild(cancel);
    document.exitPointerLock?.();
    window.xmUI?.hold?.('pier');
    dialog.showModal();
  }
  dialog.onclose = () => window.xmUI?.release?.('pier');
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('[data-pier-open]')) {
        e.stopPropagation();
        open();
      }
    },
    true,
  );
  ctx.on('bus', (e) => {
    if (plan?.kind !== 'bus') return;
    if (e.type === 'board' && plan.bus.route.id === e.route && plan.bus.from.id === e.stop) boarded = true;
    if (e.type === 'alight') {
      if (boarded) plan.kind = 'walk';
      refresh();
    }
  });
  function next() {
    const driving = api.getMode() === 'drive';
    if (plan?.kind === 'car') {
      if (driving) drove = true;
      if (driving || !drove)
        return { at: plan.car, d: driving ? '靠边停稳，再下车步行' : '按 3 叫车，开到鹭江道' };
    }
    if (plan?.kind === 'bus') {
      const { from, end, route } = plan.bus;
      return {
        at: { ...from.entry, n: from.name },
        d: driving ? '停稳下车，再去公交站' : route.ref + ' 路 · ' + from.name + '上车，' + end.name + '下车',
      };
    }
    return { at: goal, d: driving ? '停稳后下车步行' : '步行至候船楼入口' };
  }
  function complete() {
    if (saved) return;
    saved = true;
    const title =
      boarded && plan?.bus
        ? plan.bus.route.ref + ' 路 · ' + plan.bus.from.name + ' → ' + plan.bus.end.name
        : drove
          ? '驾车 · 鹭江道 → 步行至候船楼'
          : '步行 · 鹭江道 → 候船楼';
    const day = api.game.S.stamps[goal.n] || api.game.day() + 1;
    // 相册模块也可能在加载中。印章由 game.js 的既有事件发放，不再奖励。
    import('./photo.js?v=1012')
      .then((m) => m.savePierCard(title, day))
      .then((ok) => {
        if (!ok) ctx.toast?.('相册已满', '路线卡未保存，已保留原有照片');
      })
      .catch((e) => {
        console.warn('路线卡未保存', e);
        ctx.toast?.('路线卡未保存', '请检查浏览器存储空间');
      });
  }
  return {
    button,
    open,
    next,
    complete,
    goal,
    get active() {
      return !!plan;
    },
  };
}
